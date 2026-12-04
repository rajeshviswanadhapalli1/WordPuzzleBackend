const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 24,
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
    },
    coins: {
      type: Number,
      default: 100,
      min: 0,
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
    },
    score: {
      type: Number,
      default: 0,
      min: 0,
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
    },
    completedLevels: {
      type: [Number],
      default: [],
    },
    avatarColor: {
      type: String,
      default: '#FFE082',
    },
    lastPlayedAt: {
      type: Date,
      default: Date.now,
    },
    lastSpinAt: {
      type: Date,
      default: null,
    },
    freeHints: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {timestamps: true},
);

userSchema.index({score: -1});

module.exports = mongoose.model('User', userSchema);
