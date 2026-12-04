const Level = require('../models/Level');
const Word = require('../models/Word');
const {
  generateLevel,
  generateLevels,
  WORD_BANK,
} = require('../services/wordGenerator');

async function ensureLevelsExist(count = 50) {
  const existing = await Level.countDocuments();
  if (existing >= count) {
    return existing;
  }

  const levels = generateLevels(count);
  for (const level of levels) {
    await Level.updateOne(
      {levelNumber: level.levelNumber},
      {$setOnInsert: level},
      {upsert: true},
    );
  }

  // Seed word bank collection once
  const wordCount = await Word.countDocuments();
  if (wordCount === 0) {
    const docs = WORD_BANK.map(word => ({
      word,
      length: word.length,
      difficulty:
        word.length <= 3 ? 'easy' : word.length <= 5 ? 'medium' : 'hard',
    }));
    await Word.insertMany(docs, {ordered: false}).catch(() => {});
  }

  return Level.countDocuments();
}

async function listLevels(req, res) {
  try {
    await ensureLevelsExist();
    const levels = await Level.find()
      .sort({levelNumber: 1})
      .select('-__v')
      .lean();

    return res.json({success: true, count: levels.length, levels});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

async function getLevel(req, res) {
  try {
    await ensureLevelsExist();
    const levelNumber = Number(req.params.levelNumber);

    if (!Number.isFinite(levelNumber) || levelNumber < 1) {
      return res.status(400).json({success: false, message: 'Invalid level'});
    }

    let level = await Level.findOne({levelNumber}).lean();

    if (!level) {
      const generated = generateLevel(levelNumber);
      level = (await Level.create(generated)).toObject();
    }

    const answers =
      level.answers?.length > 0
        ? level.answers
        : level.primaryWords || [];

    const placements = (level.placements || []).map(p => ({
      word: p.word,
      direction: p.direction,
      cells: (p.cells || []).map(cell => ({
        r: cell.r,
        c: cell.c,
      })),
    }));

    return res.json({
      success: true,
      level: {
        level: level.levelNumber,
        letters: level.letters,
        words: level.words,
        primaryWords: answers,
        answers,
        placements,
        grid: level.grid,
        difficulty: level.difficulty,
        coinReward: level.coinReward,
      },
    });

  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

async function regenerateLevels(req, res) {
  try {
    const count = Math.min(Number(req.body.count) || 50, 200);
    await Level.deleteMany({});
    const levels = generateLevels(count);
    await Level.insertMany(levels);

    return res.json({
      success: true,
      message: `Generated ${levels.length} levels automatically`,
      count: levels.length,
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

module.exports = {
  ensureLevelsExist,
  listLevels,
  getLevel,
  regenerateLevels,
};
