const {WORD_BANK} = require('./wordBank');

const AVATAR_COLORS = [
  '#F48FB1',
  '#81D4FA',
  '#A5D6A7',
  '#CE93D8',
  '#FFCC80',
  '#80CBC4',
  '#90CAF9',
  '#FFE082',
  '#EF9A9A',
  '#B39DDB',
];

function letterCounts(str) {
  const counts = {};
  for (const ch of str.toUpperCase()) {
    counts[ch] = (counts[ch] || 0) + 1;
  }
  return counts;
}

function canFormWord(word, availableCounts) {
  const needed = letterCounts(word);
  return Object.entries(needed).every(
    ([ch, count]) => (availableCounts[ch] || 0) >= count,
  );
}

function findWordsFromLetters(letters, minLen = 3, maxLen = 6) {
  const counts = letterCounts(letters.join(''));
  return WORD_BANK.filter(word => {
    if (word.length < minLen || word.length > maxLen) {
      return false;
    }
    if (word.length > letters.length) {
      return false;
    }
    return canFormWord(word, counts);
  }).sort((a, b) => b.length - a.length || a.localeCompare(b));
}

function pickSeedLetters(levelNumber) {
  const seeds = [
    'PLAY',
    'WORD',
    'GAME',
    'STAR',
    'FIRE',
    'COLD',
    'RAIN',
    'TREE',
    'FISH',
    'BIRD',
    'MOON',
    'LAND',
    'SHIP',
    'GOLD',
    'WIND',
    'LAKE',
    'ROSE',
    'CAKE',
    'JUMP',
    'HOPE',
    'DREAM',
    'LIGHT',
    'HEART',
    'WORLD',
    'MUSIC',
    'PLANT',
    'OCEAN',
    'SMILE',
    'PEACE',
    'STONE',
    'CLOUD',
    'BRAVE',
    'MAGIC',
    'POWER',
    'HAPPY',
    'GREEN',
    'FRESH',
    'SMART',
    'QUICK',
    'BRIGHT',
    'GARDEN',
    'PLANET',
    'FRIEND',
    'SUMMER',
    'WINTER',
    'ORANGE',
    'PURPLE',
    'SILVER',
    'GOLDEN',
    'FOREST',
  ];

  const seed = seeds[(levelNumber - 1) % seeds.length];
  const letters = [...new Set(seed.split(''))];

  // Add filler letters for variety on higher levels
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const extrasNeeded = Math.min(2 + Math.floor((levelNumber - 1) / 10), 4);
  let extras = 0;
  let offset = levelNumber;

  while (extras < extrasNeeded && letters.length < 8) {
    const ch = alphabet[offset % alphabet.length];
    if (!letters.includes(ch)) {
      letters.push(ch);
      extras += 1;
    }
    offset += 7;
  }

  return {seed, letters};
}

function difficultyForLevel(levelNumber) {
  if (levelNumber <= 15) {
    return 'easy';
  }
  if (levelNumber <= 40) {
    return 'medium';
  }
  return 'hard';
}

function coinRewardForLevel(levelNumber) {
  return 40 + Math.min(levelNumber * 2, 80);
}

/**
 * Build a simple crossword-style grid from the longest primary words.
 * Cells are letters or empty string.
 */
function buildGrid(primaryWords) {
  if (!primaryWords.length) {
    return [];
  }

  const horizontal = primaryWords[0];
  const vertical = primaryWords[1] || null;
  const rows = Math.max(horizontal.length, vertical ? vertical.length : 0, 4);
  const cols = Math.max(horizontal.length, 4);
  const grid = Array.from({length: rows}, () => Array(cols).fill(''));

  // Place first word horizontally near the top
  const hRow = 0;
  for (let i = 0; i < horizontal.length; i += 1) {
    grid[hRow][i] = horizontal[i];
  }

  if (vertical) {
    // Find an overlapping letter if possible
    let overlapH = -1;
    let overlapV = -1;
    for (let i = 0; i < horizontal.length; i += 1) {
      const idx = vertical.indexOf(horizontal[i]);
      if (idx !== -1) {
        overlapH = i;
        overlapV = idx;
        break;
      }
    }

    if (overlapH === -1) {
      overlapH = 0;
      overlapV = 0;
    }

    for (let i = 0; i < vertical.length; i += 1) {
      const r = i;
      const c = overlapH;
      if (r < rows && c < cols) {
        grid[r][c] = vertical[i];
      }
    }

    // Re-place horizontal to keep overlap consistent
    for (let i = 0; i < horizontal.length; i += 1) {
      if (hRow < rows && i < cols) {
        grid[hRow][i] = horizontal[i];
      }
    }
    if (overlapV < rows && overlapH < cols) {
      grid[overlapV][overlapH] = horizontal[overlapH];
    }
  }

  return grid;
}

function generateLevel(levelNumber) {
  const difficulty = difficultyForLevel(levelNumber);
  const minWords = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const maxWordLen = difficulty === 'easy' ? 5 : 6;

  let best = null;

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const {seed, letters} = pickSeedLetters(levelNumber + attempt);
    const words = findWordsFromLetters(letters, 3, maxWordLen);

    if (words.length >= minWords) {
      const primaryWords = words.filter(w => w.length >= 4).slice(0, 2);
      if (primaryWords.length === 0 && words.length) {
        primaryWords.push(words[0]);
      }
      if (
        primaryWords.length &&
        !primaryWords.includes(seed) &&
        words.includes(seed)
      ) {
        primaryWords[0] = seed;
      }

      best = {
        levelNumber,
        letters: shuffle([...letters]),
        words,
        primaryWords,
        grid: buildGrid(primaryWords),
        difficulty,
        coinReward: coinRewardForLevel(levelNumber),
        generated: true,
      };
      break;
    }
  }

  if (!best) {
    // Guaranteed fallback level
    const letters = ['P', 'L', 'A', 'Y', 'W', 'O', 'R', 'D'];
    const words = findWordsFromLetters(letters, 3, 4);
    best = {
      levelNumber,
      letters: shuffle(letters),
      words: words.length ? words : ['PLAY', 'WORD', 'PAY', 'LAY', 'LAP', 'PAL'],
      primaryWords: ['WORD', 'PLAY'],
      grid: buildGrid(['WORD', 'PLAY']),
      difficulty,
      coinReward: coinRewardForLevel(levelNumber),
      generated: true,
    };
  }

  return best;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateLevels(count = 50) {
  return Array.from({length: count}, (_, i) => generateLevel(i + 1));
}

function randomAvatarColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

module.exports = {
  generateLevel,
  generateLevels,
  findWordsFromLetters,
  randomAvatarColor,
  WORD_BANK,
};
