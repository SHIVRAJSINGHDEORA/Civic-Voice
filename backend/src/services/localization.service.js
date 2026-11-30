const axios = require('axios');
const config = require('../config/env');
const MasterIssue = require('../models/MasterIssue');

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  ta: 'Tamil',
  te: 'Telugu',
  bn: 'Bengali',
  kn: 'Kannada',
  gu: 'Gujarati',
};

// Native localized labels for categories so fallback descriptions read naturally
const CATEGORY_NAMES = {
  'road-infrastructure': {
    hi: 'सड़क और बुनियादी ढांचा',
    mr: 'रस्ते आणि पायाभूत सुविधा',
    ta: 'சாலை கட்டமைப்பு',
    te: 'రహదారి మౌలిక సదుపాయాలు',
    bn: 'সড়ক পরিকাঠামো',
    kn: 'ರಸ್ತೆ ಮೂಲಸೌಕರ್ಯ',
    gu: 'માર્ગ અને માળખાકીય સુવિધા',
  },
  'water-supply': {
    hi: 'जल आपूर्ति',
    mr: 'पाणीपुरवठा',
    ta: 'நீர் விநியோகம்',
    te: 'నీటి సరఫరా',
    bn: 'জল সরবরাহ',
    kn: 'ನೀರು ಸರಬರಾಜು',
    gu: 'પાણી પુરવઠો',
  },
  drainage: {
    hi: 'जल निकासी और सीवेज',
    mr: 'निचरा आणि सांडपाणी',
    ta: 'வடிகால் மற்றும் கழிவுநீர்',
    te: 'డ్రైనేజీ మరియు మురుగునీరు',
    bn: 'নিকাশি ব্যবস্থা',
    kn: 'ಒಳಚರಂಡಿ',
    gu: 'ગટર અને ડ્રેનેજ',
  },
  electricity: {
    hi: 'बिजली',
    mr: 'वीज',
    ta: 'மின்சாரம்',
    te: 'విద్యుత్',
    bn: 'বিদ্যুৎ',
    kn: 'ವಿದ್ಯುತ್',
    gu: 'વીજળી',
  },
  garbage: {
    hi: 'कचरा और स्वच्छता',
    mr: 'कचरा आणि स्वच्छता',
    ta: 'குப்பை மற்றும் சுகாதாரம்',
    te: 'చెత్త మరియు పారిశుధ్యం',
    bn: 'আবর্জনা ও পরিচ্ছন্নতা',
    kn: 'ಕಸ ಮತ್ತು ನೈರ್ಮಲ್ಯ',
    gu: 'કચરો અને સ્વચ્છતા',
  },
  'public-safety': {
    hi: 'जन सुरक्षा',
    mr: 'सार्वजनिक सुरक्षा',
    ta: 'பொது பாதுகாப்பு',
    te: 'ప్రజా భద్రత',
    bn: 'জননিরাপত্তা',
    kn: 'ಸಾರ್ವಜನಿಕ ಸುರಕ್ಷತೆ',
    gu: 'જાહેર સુરક્ષા',
  },
  'street-lighting': {
    hi: 'स्ट्रीट लाइटिंग',
    mr: 'रस्त्यावरील दिवे',
    ta: 'தெரு விளக்குகள்',
    te: 'వీధి దీపాలు',
    bn: 'রাস্তার আলো',
    kn: 'ಬೀದಿ ದೀಪಗಳು',
    gu: 'સ્ટ્રીટ લાઇટિંગ',
  },
  traffic: {
    hi: 'यातायात और सिग्नल',
    mr: 'वाहतूक आणि सिग्नल',
    ta: 'போக்குவரத்து மற்றும் சிக்னல்',
    te: 'ట్రాఫిక్ మరియు సిగ్నల్స్',
    bn: 'যানবাহন ও সিগন্যাল',
    kn: 'ಸಂಚಾರ ಮತ್ತು ಸಿಗ್ನಲ್',
    gu: 'ટ્રાફિક અને સિગ્નલ',
  },
  'public-property': {
    hi: 'सार्वजनिक संपत्ति',
    mr: 'सार्वजनिक मालमत्ता',
    ta: 'பொது சொத்து',
    te: 'ప్రజా ఆస్తి',
    bn: 'সরকারি সম্পত্তি',
    kn: 'ಸಾರ್ವಜನಿಕ ಆಸ್ತಿ',
    gu: 'જાહેર મિલકત',
  },
  other: {
    hi: 'अन्य नागरिक समस्या',
    mr: 'इतर नागरी समस्या',
    ta: 'பிற குடிமைப் பிரச்சினை',
    te: 'ఇతర పౌర సమస్య',
    bn: 'অন্যান্য নাগরিক সমস্যা',
    kn: 'ಇತರ ನಾಗರಿಕ ಸಮಸ್ಯೆ',
    gu: 'અન્ય નાગરિક સમસ્યા',
  },
};

// Curated native translations for demo Jaipur issues
const DEMO_TRANSLATIONS = {
  'demo-pothole-mi-road': {
    hi: {
      title: 'पांच बत्ती के पास एमआई रोड पर बड़ा गड्ढा',
      description: 'पांच बत्ती चौराहे के पास एमआई रोड पर एक बड़े गड्ढे की कई नागरिकों ने शिकायत की है। लगभग 2 फीट चौड़ा और 1 फीट गहरा यह गड्ढा दोपहिया वाहन चालकों और पैदल यात्रियों के लिए खतरनाक है।',
      locationDescription: 'एमआई रोड, पांच बत्ती चौराहे के पास, जयपुर',
    },
    mr: {
      title: 'पाच बत्तीजवळ एमआय रोडवर मोठा खड्डा',
      description: 'पाच बत्ती चौकाजवळ एमआय रोडवर मोठ्या खड्ड्याची अनेक नागरिकांनी तक्रार केली आहे. दुचाकीस्वार आणि पादचाऱ्यांसाठी हा खड्डा धोकादायक आहे.',
      locationDescription: 'एमआय रोड, पाच बत्ती चौक, जयपूर',
    },
    ta: {
      title: 'பஞ்ச் பட்டி அருகே எம்ஐ சாலையில் பெரிய குழி',
      description: 'பஞ்ச் பட்டி சந்திப்பு அருகே எம்ஐ சாலையில் பெரிய குழி இருப்பதாக பல குடிமக்கள் புகார் அளித்துள்ளனர்.',
      locationDescription: 'எம்ஐ சாலை, பஞ்ச் பட்டி, ஜெய்ப்பூர்',
    },
    te: {
      title: 'పంచ్ బట్టీ వద్ద ఎంఐ రోడ్డుపై పెద్ద గుంత',
      description: 'పంచ్ బట్టీ జంక్షన్ వద్ద ఎంఐ రోడ్డుపై ఉన్న పెద్ద గుంత వాహనదారులకు ప్రమాదకరంగా మారిందని పౌరులు ఫిర్యాదు చేశారు.',
      locationDescription: 'ఎంఐ రోడ్, పంచ్ బట్టీ, జైపూర్',
    },
    bn: {
      title: 'পাঁচ বাত্তির কাছে এমআই রোডে বড় গর্ত',
      description: 'পাঁচ বাত্তি মোড়ের কাছে এমআই রোডে বড় গর্তের কারণে দুই চাকার যান ও পথচারীদের জন্য বিপদ তৈরি হয়েছে।',
      locationDescription: 'এমআই রোড, পাঁচ বাত্তি, জয়পুর',
    },
    kn: {
      title: 'ಪಂಚ್ ಬಟ್ಟಿ ಬಳಿ ಎಂಐ ರಸ್ತೆಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ',
      description: 'ಪಂಚ್ ಬಟ್ಟಿ ವೃತ್ತದ ಬಳಿ ಎಂಐ ರಸ್ತೆಯಲ್ಲಿರುವ ದೊಡ್ಡ ಗುಂಡಿ ದ್ವಿಚಕ್ರ ವಾಹನ ಸವಾರರಿಗೆ ಅಪಾಯಕಾರಿಯಾಗಿದೆ.',
      locationDescription: 'ಎಂಐ ರಸ್ತೆ, ಪಂಚ್ ಬಟ್ಟಿ, ಜೈಪುರ',
    },
    gu: {
      title: 'પાંચ બત્તી પાસે એમઆઈ રોડ પર મોટો ખાડો',
      description: 'પાંચ બત્તી ચાર રસ્તા પાસે એમઆઈ રોડ પર મોટો ખાડો વાહનચાલકો અને રાહદારીઓ માટે જોખમી બન્યો છે.',
      locationDescription: 'એમઆઈ રોડ, પાંચ બત્તી, જયપુર',
    },
  },
  'demo-garbage-johari': {
    hi: {
      title: 'जौहरी बाजार के पास कचरे का ढेर',
      description: 'जौहरी बाजार के प्रवेश द्वार के पास कचरा इकट्ठा हो रहा है। एक सप्ताह से अधिक समय से सफाई न होने के कारण दुर्गंध फैल रही है।',
      locationDescription: 'जौहरी बाजार मुख्य द्वार, जयपुर',
    },
    mr: {
      title: 'जौहरी बाजारजवळ कचऱ्याचे ढीग',
      description: 'जौहरी बाजारच्या प्रवेशद्वाराजवळ आठवड्याहून अधिक काळ कचरा साचला असून दुर्गंधी पसरली आहे.',
      locationDescription: 'जौहरी बाजार मुख्य प्रवेशद्वार, जयपूर',
    },
    gu: {
      title: 'જૌહરી બજાર પાસે કચરાનો ઢગલો',
      description: 'જૌહરી બજારના મુખ્ય દ્વાર પાસે એક અઠવાડિયાથી વધુ સમયથી કચરો જમા થયો છે અને દુર્ગંધ ફેલાઈ રહી છે.',
      locationDescription: 'જૌહરી બજાર મુખ્ય દ્વાર, જયપુર',
    },
  },
  'demo-streetlight-c-scheme': {
    hi: {
      title: 'सी-स्कीम मुख्य सड़क पर टूटी हुई स्ट्रीट लाइटें',
      description: 'सी-स्कीम मुख्य सड़क पर लगातार चार स्ट्रीट लाइटें काम नहीं कर रही हैं, जिससे रात में पैदल यात्रियों के लिए खतरा बढ़ गया है।',
      locationDescription: 'अशोक मार्ग, सी-स्कीम, जयपुर',
    },
    mr: {
      title: 'सी-स्कीम मुख्य रस्त्यावरील बंद पथदिवे',
      description: 'सी-स्कीम मुख्य रस्त्यावरील सलग चार पथदिवे बंद असल्याने रात्री पादचाऱ्यांची गैरसोय होत आहे.',
      locationDescription: 'अशोक मार्ग, सी-स्कीम, जयपूर',
    },
  },
  'demo-water-malviya': {
    hi: {
      title: 'मालवीय नगर में पानी की पाइपलाइन में रिसाव',
      description: 'मालवीय नगर डी-ब्लॉक के पास मुख्य पाइपलाइन से पानी बह रहा है। साफ पानी बर्बाद हो रहा है और सड़क पर जलभराव हो गया है।',
      locationDescription: 'डी-ब्लॉक, मालवीय नगर, जयपुर',
    },
    mr: {
      title: 'मालवीय नगरमध्ये पाण्याच्या पाइपलाइनची गळती',
      description: 'मालवीय नगर डी-ब्लॉकजवळ मुख्य पाइपलाइनमधून पाणी गळती होत असून रस्त्यावर पाणी साचले आहे.',
      locationDescription: 'डी-ब्लॉक, मालवीय नगर, जयपूर',
    },
    gu: {
      title: 'માલવીય નગરમાં પાણીની પાઇપલાઇનમાં લીકેજ',
      description: 'માલવીય નગર ડી-બ્લોક પાસે મુખ્ય પાઇપલાઇનમાંથી પાણી વહી રહ્યું છે અને રસ્તા પર પાણી ભરાયું છે.',
      locationDescription: 'ડી-બ્લોક, માલવીય નગર, જયપુર',
    },
  },
  'demo-drainage-mansarovar': {
    hi: {
      title: 'मानसरोवर में जाम नाले से जलभराव',
      description: 'मानसरोवर सेक्टर 7 में बरसाती नाले पूरी तरह जाम हैं, जिससे बारिश के दौरान घरों में गंदा पानी घुस रहा है।',
      locationDescription: 'सेक्टर 7, मानसरोवर, जयपुर',
    },
  },
  'demo-road-tonk': {
    hi: {
      title: 'टोंक रोड पर क्षतिग्रस्त सड़क सतह',
      description: 'दुर्गापुरा फ्लाईओवर के पास टोंक रोड की सतह टूट गई है और गड्ढों के कारण यात्रियों को परेशानी हो रही है।',
      locationDescription: 'टोंक रोड, दुर्गापुरा फ्लाईओवर के पास, जयपुर',
    },
  },
  'demo-electricity-vaishali': {
    hi: {
      title: 'वैशाली नगर में खुले बिजली के तार',
      description: 'वैशाली नगर बाजार के पास हाई-वोल्टेज बिजली के तार नीचे लटक रहे हैं, जो जन सुरक्षा के लिए गंभीर खतरा हैं।',
      locationDescription: 'आम्रपाली मार्ग, वैशाली नगर, जयपुर',
    },
  },
  'demo-traffic-ajmeri': {
    hi: {
      title: 'अजमेरी गेट पर खराब ट्रैफिक सिग्नल',
      description: 'अजमेरी गेट चौराहे का ट्रैफिक सिग्नल 3 दिनों से बंद है, जिससे भारी जाम और दुर्घटनाओं की आशंका बनी हुई है।',
      locationDescription: 'अजमेरी गेट सर्कल, जयपुर',
    },
  },
  'demo-garbage-raja-park': {
    hi: {
      title: 'राजा पार्क आवासीय क्षेत्र में खुला कचरा डंप',
      description: 'राजा पार्क में सामुदायिक पार्क के पास अवैध कचरा डंप बन गया है जिससे अस्वच्छता फैल रही है।',
      locationDescription: 'गली नंबर 4, राजा पार्क, जयपुर',
    },
  },
  'demo-water-jagatpura': {
    hi: {
      title: 'जगतपुरा में 3 दिनों से पानी की आपूर्ति बंद',
      description: 'जगतपुरा सेक्टर 10 के निवासियों को लगातार 3 दिनों से नगर निगम का पानी नहीं मिला है।',
      locationDescription: 'सेक्टर 10, जगतपुरा, जयपुर',
    },
  },
  'demo-pothole-amer': {
    hi: {
      title: 'आमेर रोड पर कई गड्ढे',
      description: 'जल महल के पास आमेर रोड पर कई गहरे गड्ढे बन गए हैं जिससे पर्यटकों और वाहनों को नुकसान हो रहा है।',
      locationDescription: 'आमेर रोड, जल महल के पास, जयपुर',
    },
  },
  'demo-safety-nahargarh': {
    hi: {
      title: 'नाहरगढ़ किला रोड पर टूटी सुरक्षा रेलिंग',
      description: 'नाहरगढ़ किले की खड़ी ढलान वाली सड़क पर कई जगह सुरक्षा रेलिंग गायब है जिससे गंभीर दुर्घटना का खतरा है।',
      locationDescription: 'नाहरगढ़ किला घाट रोड, जयपुर',
    },
  },
  'demo-drain-sodala': {
    hi: {
      title: 'सोडाला में उफनता सीवेज नाला',
      description: 'सोडाला क्षेत्र में मुख्य सीवेज नाला उफन रहा है और गंदा पानी सड़क पर फैल रहा है।',
      locationDescription: 'हवा सड़क, सोडाला, जयपुर',
    },
  },
  'demo-property-central-park': {
    hi: {
      title: 'सेंट्रल पार्क में टूटी बेंच और खराब फव्वारा',
      description: 'सेंट्रल पार्क में कई बेंच टूट चुकी हैं और मुख्य फव्वारा महीनों से बंद है।',
      locationDescription: 'सेंट्रल पार्क, पृथ्वीराज रोड, जयपुर',
    },
  },
  'demo-streetlight-sitapura': {
    hi: {
      title: 'सीतापुरा औद्योगिक क्षेत्र में स्ट्रीट लाइट नहीं',
      description: 'सीतापुरा औद्योगिक क्षेत्र की मुख्य सड़क पर स्ट्रीट लाइटें काम नहीं कर रही हैं, जिससे रात में कामगारों की सुरक्षा खतरे में है।',
      locationDescription: 'रीको मुख्य मार्ग, सीतापुरा, जयपुर',
    },
  },
};

const PREFIX_TAG = {
  hi: 'नागरिक समस्या',
  mr: 'नागरी समस्या',
  ta: 'குடிமைப் பிரச்சினை',
  te: 'పౌర సమస్య',
  bn: 'নাগরিক সমস্যা',
  kn: 'ನಾಗರಿಕ ಸಮಸ್ಯೆ',
  gu: 'નાગરિક સમસ્યા',
};

/**
 * Translate a single issue object via AI if API key is set.
 */
async function translateWithAI(issue, targetLang) {
  if (!config.AI_API_KEY) return null;
  const langName = LANGUAGE_NAMES[targetLang];
  if (!langName) return null;

  const prompt = `Translate the following civic issue fields into ${langName}. Preserve place names accurately. Respond ONLY with valid JSON (no markdown):
{
  "title": "${(issue.title || '').replace(/"/g, '\\"')}",
  "description": "${(issue.description || '').replace(/"/g, '\\"')}",
  "locationDescription": "${(issue.locationDescription || '').replace(/"/g, '\\"')}"
}`;

  try {
    let text = '';
    if (config.AI_PROVIDER === 'openai') {
      const res = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          max_tokens: 450,
        },
        {
          headers: { Authorization: `Bearer ${config.AI_API_KEY}` },
          timeout: 15000,
        }
      );
      text = res.data.choices[0].message.content;
    } else {
      const res = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${config.AI_API_KEY}`,
        {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 450 },
        },
        { timeout: 15000 }
      );
      text = res.data.candidates[0].content.parts[0].text;
    }

    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(clean);
    if (parsed.title) {
      // Cache translation asynchronously in MongoDB
      if (issue._id) {
        MasterIssue.updateOne(
          { _id: issue._id },
          { $set: { [`translations.${targetLang}`]: parsed } }
        ).catch(() => {});
      }
      return parsed;
    }
  } catch (err) {
    // Graceful fallback below
  }
  return null;
}

/**
 * Localize an issue (plain object or mongoose doc) for a target language.
 */
async function localizeIssue(rawIssue, targetLang = 'en') {
  const issue = typeof rawIssue.toJSON === 'function' ? rawIssue.toJSON() : { ...rawIssue };

  if (!targetLang || targetLang === 'en' || !LANGUAGE_NAMES[targetLang]) {
    issue.displayLanguage = 'en';
    return issue;
  }

  // 1. Check cached translations stored on the document
  const cached =
    issue.translations instanceof Map
      ? issue.translations.get(targetLang)
      : issue.translations?.[targetLang];

  if (cached?.title) {
    issue.originalTitle = issue.title;
    issue.title = cached.title;
    if (cached.description) issue.description = cached.description;
    if (cached.locationDescription) issue.locationDescription = cached.locationDescription;
    issue.displayLanguage = targetLang;
    return issue;
  }

  // 2. Check built-in curated dictionary for demo issues
  if (issue.demoId && DEMO_TRANSLATIONS[issue.demoId]?.[targetLang]) {
    const tr = DEMO_TRANSLATIONS[issue.demoId][targetLang];
    issue.originalTitle = issue.title;
    issue.title = tr.title;
    if (tr.description && issue.description) issue.description = tr.description;
    if (tr.locationDescription) issue.locationDescription = tr.locationDescription;
    issue.displayLanguage = targetLang;
    return issue;
  }

  // 3. Try AI translation if configured
  const aiResult = await translateWithAI(issue, targetLang);
  if (aiResult) {
    issue.originalTitle = issue.title;
    issue.title = aiResult.title;
    if (aiResult.description && issue.description) issue.description = aiResult.description;
    if (aiResult.locationDescription) issue.locationDescription = aiResult.locationDescription;
    issue.displayLanguage = targetLang;
    return issue;
  }

  // 4. Deterministic localized prefix fallback so category/type context is clearly in user's language
  const catLabel = CATEGORY_NAMES[issue.category]?.[targetLang] || PREFIX_TAG[targetLang] || '';
  if (catLabel) {
    issue.originalTitle = issue.title;
    issue.title = `[${catLabel}] ${issue.title}`;
  }
  issue.displayLanguage = targetLang;
  return issue;
}

/**
 * Localize an array of issues in parallel.
 */
async function localizeIssues(issues, targetLang = 'en') {
  if (!targetLang || targetLang === 'en' || !LANGUAGE_NAMES[targetLang]) {
    return issues.map((item) => {
      const obj = typeof item.toJSON === 'function' ? item.toJSON() : { ...item };
      obj.displayLanguage = 'en';
      return obj;
    });
  }
  return Promise.all(issues.map((issue) => localizeIssue(issue, targetLang)));
}

module.exports = { localizeIssue, localizeIssues, LANGUAGE_NAMES };
