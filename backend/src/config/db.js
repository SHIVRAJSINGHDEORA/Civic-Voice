const mongoose = require('mongoose');
const config = require('./env');

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

async function connect(retries = MAX_RETRIES) {
  let uri = config.MONGODB_URI;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      console.log(`[DB] Attempting MongoDB connection (attempt ${attempt}/${retries})...`);
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, family: 4 });
      console.log('[DB] MongoDB connected successfully');

      // Create 2dsphere indexes
      const db = mongoose.connection.db;
      try {
        const collections = await db.listCollections().toArray();
        const collectionNames = collections.map((c) => c.name);

        if (collectionNames.includes('reports')) {
          await db.collection('reports').createIndex({ location: '2dsphere' }).catch(() => {});
        }
        if (collectionNames.includes('masterissues')) {
          await db.collection('masterissues').createIndex({ location: '2dsphere' }).catch(() => {});
        }
        console.log('[DB] 2dsphere indexes ensured');
      } catch (indexErr) {
        console.warn('[DB] Could not create 2dsphere indexes (collections may not exist yet):', indexErr.message);
      }

      // Connection event listeners
      mongoose.connection.on('error', (err) => {
        console.error('[DB] MongoDB connection error:', err.message);
      });

      mongoose.connection.on('disconnected', () => {
        console.warn('[DB] MongoDB disconnected');
      });

      return mongoose.connection;
    } catch (err) {
      console.error(`[DB] Connection attempt ${attempt} failed:`, err.message);
      if (err.message.includes('ENOTFOUND mongodb') && uri.includes('mongodb://mongodb')) {
        uri = uri.replace('mongodb://mongodb', 'mongodb://127.0.0.1');
        console.log('[DB] Hostname "mongodb" not resolved (local mode); switching to 127.0.0.1...');
        continue;
      }
      if (attempt < retries) {
        console.log(`[DB] Retrying in ${RETRY_DELAY_MS / 1000} seconds...`);
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      } else {
        console.error('[DB] All connection attempts exhausted. Exiting.');
        throw err;
      }
    }
  }
}

module.exports = { connect };
