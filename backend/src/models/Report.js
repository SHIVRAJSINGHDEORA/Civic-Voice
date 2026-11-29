const mongoose = require('mongoose');

const CATEGORIES = [
  'road-infrastructure',
  'water-supply',
  'drainage',
  'electricity',
  'garbage',
  'public-safety',
  'street-lighting',
  'traffic',
  'public-property',
  'other',
];

const reportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
  },
  transcript: {
    type: String,
  },
  voiceLanguage: {
    type: String,
    default: 'en',
  },
  category: {
    type: String,
    enum: CATEGORIES,
    default: 'other',
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number],
      required: [true, 'Location coordinates are required'],
    },
  },
  locationDescription: {
    type: String,
  },
  images: {
    type: [String],
    default: [],
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  keywords: {
    type: [String],
    default: [],
  },
  masterIssueId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MasterIssue',
  },
  aiExtracted: {
    type: Boolean,
    default: false,
  },
  demoId: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

reportSchema.index({ location: '2dsphere' });
reportSchema.index({ userId: 1 });
reportSchema.index({ masterIssueId: 1 });
reportSchema.index({ category: 1 });
reportSchema.index({ demoId: 1 }, { sparse: true, unique: true });

module.exports = mongoose.model('Report', reportSchema);
module.exports.CATEGORIES = CATEGORIES;
