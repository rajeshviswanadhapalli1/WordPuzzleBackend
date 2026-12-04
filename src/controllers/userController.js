const User = require('../models/User');
const {randomAvatarColor} = require('../services/wordGenerator');

function sanitizeUsername(raw) {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 24);
}

/** Create user if new, otherwise return existing — keyed by username. */
async function registerOrLogin(req, res) {
  try {
    const username = sanitizeUsername(req.body.username);

    if (!username || username.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Username must be at least 2 characters',
      });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return res.status(400).json({
        success: false,
        message: 'Username can only contain letters, numbers, and underscores',
      });
    }

    let user = await User.findOne({username: new RegExp(`^${username}$`, 'i')});
    let isNew = false;

    if (!user) {
      user = await User.create({
        username,
        avatarColor: randomAvatarColor(),
        coins: 100,
        level: 1,
        score: 0,
        progress: 0,
      });
      isNew = true;
    } else {
      user.lastPlayedAt = new Date();
      await user.save();
    }

    return res.status(isNew ? 201 : 200).json({
      success: true,
      isNew,
      user: formatUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      const user = await User.findOne({
        username: sanitizeUsername(req.body.username),
      });
      return res.json({success: true, isNew: false, user: formatUser(user)});
    }
    return res.status(500).json({success: false, message: error.message});
  }
}

async function getUserByUsername(req, res) {
  try {
    const username = sanitizeUsername(req.params.username);
    const user = await User.findOne({username: new RegExp(`^${username}$`, 'i')});

    if (!user) {
      return res.status(404).json({success: false, message: 'User not found'});
    }

    return res.json({success: true, user: formatUser(user)});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

async function updateUser(req, res) {
  try {
    const username = sanitizeUsername(req.params.username);
    const user = await User.findOne({username: new RegExp(`^${username}$`, 'i')});

    if (!user) {
      return res.status(404).json({success: false, message: 'User not found'});
    }

    const {coins, level, score, progress, completedLevels} = req.body;

    if (coins !== undefined) {
      user.coins = Math.max(0, Number(coins));
    }
    if (level !== undefined) {
      user.level = Math.max(1, Number(level));
    }
    if (score !== undefined) {
      user.score = Math.max(0, Number(score));
    }
    if (progress !== undefined) {
      user.progress = Math.min(1, Math.max(0, Number(progress)));
    }
    if (Array.isArray(completedLevels)) {
      user.completedLevels = [...new Set(completedLevels.map(Number))];
    }

    user.lastPlayedAt = new Date();
    await user.save();

    return res.json({success: true, user: formatUser(user)});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

function formatUser(user) {
  return {
    id: user._id,
    username: user.username,
    coins: user.coins,
    level: user.level,
    score: user.score,
    progress: user.progress,
    completedLevels: user.completedLevels,
    avatarColor: user.avatarColor,
    freeHints: user.freeHints || 0,
    lastSpinAt: user.lastSpinAt || null,
    lastPlayedAt: user.lastPlayedAt,
    createdAt: user.createdAt,
  };
}

module.exports = {
  registerOrLogin,
  getUserByUsername,
  updateUser,
};
