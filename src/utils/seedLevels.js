require('dotenv').config();

const {connectDB} = require('../config/db');
const Level = require('../models/Level');
const Word = require('../models/Word');
const {generateLevels, WORD_BANK} = require('../services/wordGenerator');

async function seed() {
  try {
    await connectDB();

    const count = Number(process.argv[2]) || 50;
    console.log(`Generating ${count} levels automatically...`);

    await Level.deleteMany({});
    const levels = generateLevels(count);
    await Level.insertMany(levels);

    await Word.deleteMany({});
    await Word.insertMany(
      WORD_BANK.map(word => ({
        word,
        length: word.length,
        difficulty:
          word.length <= 3 ? 'easy' : word.length <= 5 ? 'medium' : 'hard',
      })),
    );

    console.log(`Seeded ${levels.length} levels and ${WORD_BANK.length} words`);
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
}

seed();
