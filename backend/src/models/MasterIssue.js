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

const masterIssueSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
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
  reports: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
    },
  ],
  uniqueSupporters: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  priorityScore: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['reported', 'acknowledged', 'in-progress', 'resolved', 'closed'],
    default: 'reported',
  },
  verificationStatus: {
    type: String,
    enum: ['unverified', 'verified', 'rejected'],
    default: 'unverified',
  },
  images: {
    type: [String],
    default: [],
  },
  resolvedAt: {
    type: Date,
  },
  needsReview: {
    type: Boolean,
    default: false,
  },
  demoId: {
    type: String,
  },
  translations: {
    type: Map,
    of: new mongoose.Schema(
      {
        title: String,
        description: String,
        locationDescription: String,
      },
      { _id: false }
    ),
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

masterIssueSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

masterIssueSchema.index({ location: '2dsphere' });
masterIssueSchema.index({ category: 1, status: 1 });
masterIssueSchema.index({ priorityScore: -1 });
masterIssueSchema.index({ demoId: 1 }, { sparse: true, unique: true });

masterIssueSchema.virtual('supporterCount').get(function () {
  return this.uniqueSupporters ? this.uniqueSupporters.length : 0;
});

masterIssueSchema.virtual('reportCount').get(function () {
  return this.reports ? this.reports.length : 0;
});

masterIssueSchema.virtual('imageCount').get(function () {
  return this.images ? this.images.length : 0;
});

masterIssueSchema.set('toJSON', { virtuals: true });
masterIssueSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('MasterIssue', masterIssueSchema);
module.exports.CATEGORIES = CATEGORIES;
