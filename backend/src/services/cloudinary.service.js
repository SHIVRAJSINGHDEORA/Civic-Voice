const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/env');

let cloudinary = null;
let configured = false;

if (config.CLOUDINARY_CLOUD_NAME && config.CLOUDINARY_API_KEY && config.CLOUDINARY_API_SECRET) {
  cloudinary = require('cloudinary').v2;
  cloudinary.config({
    cloud_name: config.CLOUDINARY_CLOUD_NAME,
    api_key: config.CLOUDINARY_API_KEY,
    api_secret: config.CLOUDINARY_API_SECRET,
  });
  configured = true;
  console.log('[Cloudinary] Configured and ready');
} else {
  console.warn('[Cloudinary] Not configured. Images will be saved locally to uploads/ directory.');
}

/**
 * Upload an image buffer.
 * If Cloudinary is configured, uploads there. Otherwise saves locally.
 * @param {Buffer} buffer - Image file buffer
 * @param {string} folder - Folder name for organization
 * @returns {Promise<string>} URL of the uploaded image
 */
async function uploadImage(buffer, folder = 'civic-voice') {
  if (configured && cloudinary) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (error, result) => {
          if (error) {
            reject(new Error(`Cloudinary upload failed: ${error.message}`));
          } else {
            resolve(result.secure_url);
          }
        }
      );
      uploadStream.end(buffer);
    });
  }

  // Local storage fallback
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const filename = `${uuidv4()}.jpg`;
  const filepath = path.join(uploadsDir, filename);
  fs.writeFileSync(filepath, buffer);

  return `/uploads/${filename}`;
}

/**
 * Check if Cloudinary is configured.
 * @returns {boolean}
 */
function isConfigured() {
  return configured;
}

module.exports = { uploadImage, isConfigured };
