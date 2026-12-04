const User = require('../models/User');
const Level = require('../models/Level');
const {
  generateLevel,
  SPIN_PRIZES,
  spinPrize,
} = require('../services/wordGenerator');

const SPIN_COST = 40;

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
  };
}

async function completeLevel(req, res) {
  try {
    const username = String(req.body.username || '').trim();
    const levelNumber = Number(req.body.level);
    const scoreEarned = Math.max(0, Number(req.body.score) || 0);
    const foundWords = Array.isArray(req.body.foundWords)
      ? req.body.foundWords.map(w => String(w).toUpperCase())
      : [];

    if (!username) {
      return res.status(400).json({success: false, message: 'Username required'});
    }
    if (!Number.isFinite(levelNumber) || levelNumber < 1) {
      return res.status(400).json({success: false, message: 'Invalid level'});
    }

    const user = await User.findOne({
      username: new RegExp(`^${username}$`, 'i'),
    });

    if (!user) {
      return res.status(404).json({success: false, message: 'User not found'});
    }

    let level = await Level.findOne({levelNumber});
    if (!level) {
      level = await Level.create(generateLevel(levelNumber));
    }

    const coinsEarned = level.coinReward || 50;
    const alreadyCompleted = user.completedLevels.includes(levelNumber);

    if (!alreadyCompleted) {
      user.completedLevels.push(levelNumber);
      user.coins += coinsEarned;
      user.score += scoreEarned;
      user.level = Math.max(user.level, levelNumber + 1);
      user.progress = Math.min(1, (user.completedLevels.length % 5) / 5);
    } else {
      user.score += Math.floor(scoreEarned * 0.25);
      user.coins += Math.floor(coinsEarned * 0.25);
    }

    user.lastPlayedAt = new Date();
    await user.save();

    return res.json({
      success: true,
      alreadyCompleted,
      coinsEarned: alreadyCompleted
        ? Math.floor(coinsEarned * 0.25)
        : coinsEarned,
      foundWords,
      user: formatUser(user),
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

async function validateWord(req, res) {
  try {
    const levelNumber = Number(req.body.level);
    const word = String(req.body.word || '')
      .trim()
      .toUpperCase();

    if (!word) {
      return res.status(400).json({success: false, message: 'Word required'});
    }

    let level = await Level.findOne({levelNumber});
    if (!level) {
      level = await Level.create(generateLevel(levelNumber));
    }

    const answers =
      level.answers?.length > 0 ? level.answers : level.primaryWords || [];
    const isAnswer = answers.includes(word);
    const valid = isAnswer || level.words.includes(word);
    return res.json({
      success: true,
      valid,
      isAnswer,
      isBonus: valid && !isAnswer,
      word,
      points: isAnswer ? word.length * 50 : valid ? word.length * 25 : 0,
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

async function getSpinConfig(_req, res) {
  return res.json({
    success: true,
    cost: SPIN_COST,
    prizes: SPIN_PRIZES.map(p => ({
      id: p.id,
      label: p.label,
      type: p.type,
      amount: p.amount,
      color: p.color,
    })),
  });
}

async function spinWheel(req, res) {
  try {
    const username = String(req.body.username || '').trim();
    if (!username) {
      return res.status(400).json({success: false, message: 'Username required'});
    }

    const user = await User.findOne({
      username: new RegExp(`^${username}$`, 'i'),
    });
    if (!user) {
      return res.status(404).json({success: false, message: 'User not found'});
    }

    if (user.coins < SPIN_COST) {
      return res.status(400).json({
        success: false,
        message: `Need ${SPIN_COST} coins to spin`,
      });
    }

    user.coins -= SPIN_COST;
    const prize = spinPrize();

    if (prize.type === 'coins') {
      user.coins += prize.amount;
    } else if (prize.type === 'hint') {
      user.freeHints = (user.freeHints || 0) + prize.amount;
    }

    user.lastSpinAt = new Date();
    await user.save();

    const prizeIndex = SPIN_PRIZES.findIndex(p => p.id === prize.id);

    return res.json({
      success: true,
      cost: SPIN_COST,
      prize: {
        id: prize.id,
        label: prize.label,
        type: prize.type,
        amount: prize.amount,
        color: prize.color,
      },
      prizeIndex,
      user: formatUser(user),
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

module.exports = {
  completeLevel,
  validateWord,
  getSpinConfig,
  spinWheel,
};
