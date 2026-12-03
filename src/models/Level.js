const mongoose = require('mongoose');

const levelSchema = new mongoose.Schema(
  {
    levelNumber: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    letters: {
      type: [String],
      required: true,
    },
    words: {
      type: [String],
      required: true,
    },
    primaryWords: {
      type: [String],
      default: [],
    },
    grid: {
      type: [[String]],
      default: [],
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'easy',
    },
    coinReward: {
      type: Number,
      default: 50,
    },
    generated: {
      type: Boolean,
      default: true,
    },
  },
  {timestamps: true},
);

module.exports = mongoose.model('Level', levelSchema);
