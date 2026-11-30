require('dotenv').config();
const mongoose = require('mongoose');
const db = require('./src/config/db');
const User = require('./src/models/User');
const Report = require('./src/models/Report');
const MasterIssue = require('./src/models/MasterIssue');
const { calculatePriority } = require('./src/services/ranking.service');

const DEMO_USERS = [
  {
    name: 'Civic Admin',
    email: 'admin@civicvoice.in',
    password: 'admin123',
    role: 'admin',
    preferredLanguage: 'en',
  },
  {
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    password: 'citizen123',
    role: 'citizen',
    preferredLanguage: 'en',
  },
  {
    name: 'Priya Patel',
    email: 'priya@example.com',
    password: 'citizen123',
    role: 'citizen',
    preferredLanguage: 'hi',
  },
  {
    name: 'Amit Kumar',
    email: 'amit@example.com',
    password: 'citizen123',
    role: 'citizen',
    preferredLanguage: 'en',
  },
];

const DEMO_ISSUES = [
  {
    demoId: 'demo-pothole-mi-road',
    title: 'Large pothole on MI Road near Panch Batti',
    category: 'road-infrastructure',
    coordinates: [75.7873, 26.9124],
    locationDescription: 'MI Road near Panch Batti crossing, Jaipur',
    severity: 'high',
    status: 'reported',
    verificationStatus: 'verified',
    daysAgo: 5,
    description:
      'Multiple citizens have reported a large pothole on MI Road near Panch Batti crossing. The pothole is approximately 2 feet wide and 1 foot deep, causing danger to two-wheeler riders and pedestrians.',
    sampleReports: [
      'Huge pothole right in the middle of MI Road near Panch Batti signal, almost fell off my scooter.',
      'Road has a big dangerous crater near Panch Batti market area, traffic slowing down badly.',
      'Deep road hole outside Panch Batti shops needs immediate repair before monsoon.',
    ],
  },
  {
    demoId: 'demo-garbage-johari',
    title: 'Garbage accumulation near Johari Bazaar',
    category: 'garbage',
    coordinates: [75.8235, 26.9229],
    locationDescription: 'Johari Bazaar main gate, Jaipur',
    severity: 'medium',
    status: 'acknowledged',
    verificationStatus: 'verified',
    daysAgo: 8,
    description:
      'Uncollected garbage piling up near the entrance of Johari Bazaar. The waste has been accumulating for over a week and is causing foul smell.',
    sampleReports: [
      'Overflowing garbage bins near Johari Bazaar entrance, foul smell everywhere.',
      'Trash has not been picked up in Johari Bazaar lane for 5 days.',
    ],
  },
  {
    demoId: 'demo-streetlight-c-scheme',
    title: 'Broken streetlights on C-Scheme main road',
    category: 'street-lighting',
    coordinates: [75.7870, 26.9100],
    locationDescription: 'Ashok Marg, C-Scheme, Jaipur',
    severity: 'high',
    status: 'reported',
    verificationStatus: 'unverified',
    daysAgo: 4,
    description:
      'Four consecutive streetlights on C-Scheme main road are not functioning, making the stretch dangerous for pedestrians at night.',
    sampleReports: [
      'Four street lamps are completely dark on Ashok Marg in C-Scheme after sunset.',
      'Streetlight poles broken near C-Scheme park, very unsafe at night.',
    ],
  },
  {
    demoId: 'demo-water-malviya',
    title: 'Water pipeline leakage in Malviya Nagar',
    category: 'water-supply',
    coordinates: [75.8085, 26.8558],
    locationDescription: 'D-Block, Malviya Nagar, Jaipur',
    severity: 'critical',
    status: 'in-progress',
    verificationStatus: 'verified',
    daysAgo: 3,
    description:
      'Major water pipeline leak near Malviya Nagar D-block. Clean water is being wasted and the road has become waterlogged and slippery.',
    sampleReports: [
      'Main water pipe burst near Malviya Nagar D-block, thousands of liters leaking onto the street.',
      'Continuous clean water leakage flooding the corner road in Malviya Nagar.',
      'Low water pressure in houses because main pipeline is leaking outside D-block.',
    ],
  },
  {
    demoId: 'demo-drainage-mansarovar',
    title: 'Blocked drainage causing waterlogging in Mansarovar',
    category: 'drainage',
    coordinates: [75.7598, 26.8676],
    locationDescription: 'Sector 7, Mansarovar, Jaipur',
    severity: 'high',
    status: 'reported',
    verificationStatus: 'verified',
    daysAgo: 10,
    description:
      'Storm drains in Mansarovar Sector 7 are completely blocked. During recent rains, the entire colony was flooded with dirty water entering homes.',
    sampleReports: [
      'Stormwater drain completely clogged with plastic in Mansarovar Sector 7.',
      'Waterlogging on main lane in Sector 7 Mansarovar due to blocked drainage.',
    ],
  },
  {
    demoId: 'demo-road-tonk',
    title: 'Damaged road surface on Tonk Road',
    category: 'road-infrastructure',
    coordinates: [75.7988, 26.8810],
    locationDescription: 'Tonk Road near Durgapura flyover, Jaipur',
    severity: 'medium',
    status: 'reported',
    verificationStatus: 'unverified',
    daysAgo: 12,
    description:
      'The road surface on Tonk Road near Durgapura has deteriorated significantly with multiple cracks and uneven patches causing discomfort to commuters.',
    sampleReports: [
      'Asphalt peeled off on Tonk Road near Durgapura, very bumpy commute.',
    ],
  },
  {
    demoId: 'demo-electricity-vaishali',
    title: 'Exposed electrical wires in Vaishali Nagar',
    category: 'electricity',
    coordinates: [75.7365, 26.9127],
    locationDescription: 'Amrapali Marg, Vaishali Nagar, Jaipur',
    severity: 'critical',
    status: 'reported',
    verificationStatus: 'verified',
    daysAgo: 2,
    description:
      'Dangerously exposed high-voltage electrical wires hanging low near the Vaishali Nagar market. This poses an immediate threat to public safety, especially during monsoon.',
    sampleReports: [
      'Live electrical cables hanging very low near Vaishali Nagar market, sparking yesterday.',
      'Open junction box and exposed wires on Amrapali Marg pedestrian path.',
    ],
  },
  {
    demoId: 'demo-traffic-ajmeri',
    title: 'Non-functional traffic signal at Ajmeri Gate',
    category: 'traffic',
    coordinates: [75.7937, 26.9256],
    locationDescription: 'Ajmeri Gate circle, Jaipur',
    severity: 'high',
    status: 'acknowledged',
    verificationStatus: 'verified',
    daysAgo: 6,
    description:
      'Traffic signal at Ajmeri Gate crossing has been non-functional for 3 days. The intersection is extremely busy and lack of signal is causing frequent near-miss accidents.',
    sampleReports: [
      'Traffic lights are dead at Ajmeri Gate intersection, huge jams every evening.',
      'Signal outage at Ajmeri Gate circle causing chaos for commuters.',
    ],
  },
  {
    demoId: 'demo-garbage-raja-park',
    title: 'Open garbage dump in Raja Park residential area',
    category: 'garbage',
    coordinates: [75.8107, 26.9036],
    locationDescription: 'Gali No. 4, Raja Park, Jaipur',
    severity: 'medium',
    status: 'reported',
    verificationStatus: 'unverified',
    daysAgo: 9,
    description:
      'An unauthorized open garbage dump has formed in Raja Park near the community park. Stray animals scatter the waste, creating unhygienic conditions.',
    sampleReports: [
      'Garbage dumped openly outside community park in Raja Park.',
    ],
  },
  {
    demoId: 'demo-water-jagatpura',
    title: 'No water supply in Jagatpura for 3 days',
    category: 'water-supply',
    coordinates: [75.8486, 26.8365],
    locationDescription: 'Sector 10, Jagatpura, Jaipur',
    severity: 'critical',
    status: 'reported',
    verificationStatus: 'unverified',
    daysAgo: 3,
    description:
      'Residents of Jagatpura Sector 10 have not received municipal water supply for 3 consecutive days. Families are forced to buy water tankers at high costs.',
    sampleReports: [
      'No tap water in Jagatpura Sector 10 since Tuesday morning.',
      'Municipal water supply completely cut off in Jagatpura block B.',
    ],
  },
  {
    demoId: 'demo-pothole-amer',
    title: 'Series of potholes on Amer Road',
    category: 'road-infrastructure',
    coordinates: [75.8513, 26.9530],
    locationDescription: 'Amer Road near Jal Mahal, Jaipur',
    severity: 'medium',
    status: 'reported',
    verificationStatus: 'unverified',
    daysAgo: 14,
    description:
      'Multiple potholes have formed on Amer Road near Jal Mahal. The tourist route is in poor condition and several vehicles have been damaged.',
    sampleReports: [
      'Deep potholes along Amer Road opposite Jal Mahal promenade.',
    ],
  },
  {
    demoId: 'demo-safety-nahargarh',
    title: 'Missing safety railings at Nahargarh Fort road',
    category: 'public-safety',
    coordinates: [75.8155, 26.9377],
    locationDescription: 'Nahargarh Fort Ghat Road, Jaipur',
    severity: 'critical',
    status: 'reported',
    verificationStatus: 'verified',
    daysAgo: 7,
    description:
      'Safety railings along the steep Nahargarh Fort road are missing at several points. Vehicles, especially two-wheelers, are at high risk of falling off the cliff.',
    sampleReports: [
      'Broken guardrails on sharp curve of Nahargarh road, very dangerous drop.',
      'Missing roadside barrier near Nahargarh viewpoint bend.',
    ],
  },
  {
    demoId: 'demo-drain-sodala',
    title: 'Overflowing sewage drain in Sodala',
    category: 'drainage',
    coordinates: [75.7705, 26.9070],
    locationDescription: 'Hawa Sadak, Sodala, Jaipur',
    severity: 'high',
    status: 'reported',
    verificationStatus: 'unverified',
    daysAgo: 5,
    description:
      'The main sewage drain in Sodala area is overflowing, spilling waste water onto the road. The stench is unbearable and poses serious health hazards.',
    sampleReports: [
      'Sewage water overflowing onto Hawa Sadak in Sodala near metro pillar.',
    ],
  },
  {
    demoId: 'demo-property-central-park',
    title: 'Damaged benches and broken fountain at Central Park',
    category: 'public-property',
    coordinates: [75.8023, 26.9025],
    locationDescription: 'Central Park, Prithviraj Road, Jaipur',
    severity: 'low',
    status: 'resolved',
    verificationStatus: 'verified',
    daysAgo: 20,
    description:
      'Several park benches at Central Park are broken and the main fountain has not been functional for months. The park needs maintenance.',
    sampleReports: [
      'Broken stone benches along the walking track in Central Park.',
    ],
  },
  {
    demoId: 'demo-streetlight-sitapura',
    title: 'No street lighting in Sitapura Industrial Area',
    category: 'street-lighting',
    coordinates: [75.8362, 26.8192],
    locationDescription: 'RIICO Main Road, Sitapura, Jaipur',
    severity: 'high',
    status: 'reported',
    verificationStatus: 'unverified',
    daysAgo: 11,
    description:
      'The entire stretch of Sitapura Industrial Area main road lacks functional street lighting. Workers leaving late shifts are at risk.',
    sampleReports: [
      'Pitch dark on Sitapura RIICO main road after 7 PM, all streetlights dead.',
    ],
  },
];

async function seed() {
  try {
    await db.connect();
    console.log('[Seed] Starting idempotent database seeding...');

    // 1. Ensure demo users exist
    const userMap = {};
    for (const userData of DEMO_USERS) {
      let user = await User.findOne({ email: userData.email });
      if (!user) {
        user = new User(userData);
        await user.save();
        console.log(`[Seed] Created user: ${user.email} (${user.role})`);
      } else if (userData.preferredLanguage && user.preferredLanguage !== userData.preferredLanguage) {
        user.preferredLanguage = userData.preferredLanguage;
        await user.save();
      }
      userMap[userData.email] = user;
    }

    const citizens = [
      userMap['rahul@example.com'],
      userMap['priya@example.com'],
      userMap['amit@example.com'],
    ];

    // 2. Ensure demo master issues & reports exist
    let createdIssues = 0;
    let skippedIssues = 0;

    for (const item of DEMO_ISSUES) {
      const existingIssue = await MasterIssue.findOne({ demoId: item.demoId });
      if (existingIssue) {
        // Ensure priority score is up to date without overwriting user changes
        skippedIssues++;
        continue;
      }

      const createdAt = new Date(Date.now() - item.daysAgo * 24 * 60 * 60 * 1000);
      const reportIds = [];
      const supporterIds = [];

      // Create master issue first so we have its _id
      const masterIssue = new MasterIssue({
        demoId: item.demoId,
        title: item.title,
        description: item.description,
        category: item.category,
        location: {
          type: 'Point',
          coordinates: item.coordinates,
        },
        locationDescription: item.locationDescription,
        severity: item.severity,
        status: item.status,
        verificationStatus: item.verificationStatus || 'unverified',
        resolvedAt: item.status === 'resolved' ? new Date() : undefined,
        createdAt,
        updatedAt: createdAt,
      });
      await masterIssue.save();

      // Create associated reports idempotently
      for (let idx = 0; idx < item.sampleReports.length; idx++) {
        const reportDemoId = `demo-report-${item.demoId}-${idx + 1}`;
        const citizen = citizens[idx % citizens.length];
        let report = await Report.findOne({ demoId: reportDemoId });

        if (!report) {
          report = new Report({
            demoId: reportDemoId,
            userId: citizen._id,
            description: item.sampleReports[idx],
            transcript: item.sampleReports[idx],
            voiceLanguage: 'en',
            category: item.category,
            location: {
              type: 'Point',
              coordinates: [
                item.coordinates[0] + idx * 0.0001,
                item.coordinates[1] + idx * 0.0001,
              ],
            },
            locationDescription: item.locationDescription,
            severity: item.severity,
            keywords: item.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3),
            masterIssueId: masterIssue._id,
            aiExtracted: true,
            createdAt: new Date(createdAt.getTime() + idx * 3600 * 1000),
          });
          await report.save();
        }

        reportIds.push(report._id);
        if (!supporterIds.some((id) => id.toString() === citizen._id.toString())) {
          supporterIds.push(citizen._id);
        }
      }

      masterIssue.reports = reportIds;
      masterIssue.uniqueSupporters = supporterIds;
      masterIssue.priorityScore = calculatePriority(masterIssue);
      await masterIssue.save();
      createdIssues++;
    }

    console.log(`[Seed] Complete: ${createdIssues} issues created, ${skippedIssues} already existed.`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Error:', err.message);
    process.exit(1);
  }
}

seed();
