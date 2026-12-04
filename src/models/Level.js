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
    /** Words placed on the crossword that must be found to clear the level */
    answers: {
      type: [String],
      default: [],
    },
    /** Exact cell positions for each answer (WOW-style fill) */
    placements: {
      type: [
        {
          word: String,
          direction: {type: String, enum: ['across', 'down']},
          cells: [{r: Number, c: Number}],
        },
      ],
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
