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
  // Prefer unique letters for the wheel (WOW style)
  const letters = [...new Set(seed.split(''))];

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const extrasNeeded = Math.min(1 + Math.floor((levelNumber - 1) / 12), 3);
  let extras = 0;
  let offset = levelNumber * 3;

  while (extras < extrasNeeded && letters.length < 7) {
    const ch = alphabet[offset % alphabet.length];
    if (!letters.includes(ch)) {
      // Only add if it creates at least one more valid word
      const trial = [...letters, ch];
      const before = findWordsFromLetters(letters, 3, 6).length;
      const after = findWordsFromLetters(trial, 3, 6).length;
      if (after > before) {
        letters.push(ch);
        extras += 1;
      }
    }
    offset += 5;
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

function key(r, c) {
  return `${r},${c}`;
}

/**
 * WOW-style crossword placer.
 * Places words so they intersect on shared letters with clean alignment.
 */
function buildCrossword(candidateWords) {
  const unique = [...new Set(candidateWords.map(w => w.toUpperCase()))].sort(
    (a, b) => b.length - a.length || a.localeCompare(b),
  );

  if (!unique.length) {
    return {grid: [], answers: [], placements: []};
  }

  /** @type {Map<string, string>} */
  const board = new Map();
  /** @type {Array<{word:string, cells:Array<{r:number,c:number}>, direction:'across'|'down'}>} */
  const placements = [];

  function get(r, c) {
    return board.get(key(r, c));
  }

  function canPlace(word, r, c, direction) {
    const cells = [];
    let crosses = 0;

    for (let i = 0; i < word.length; i += 1) {
      const rr = direction === 'across' ? r : r + i;
      const cc = direction === 'across' ? c + i : c;
      const existing = get(rr, cc);

      if (existing && existing !== word[i]) {
        return null;
      }
      if (existing && existing === word[i]) {
        crosses += 1;
      }

      // Avoid parallel adjacency conflicts (simple WOW-like spacing)
      if (!existing) {
        if (direction === 'across') {
          if (get(rr - 1, cc) || get(rr + 1, cc)) {
            // Allow only if this is intentional cross — already handled by existing
            // Block stacking above/below empty target cells of another across word
            // Soft rule: if neighbor exists and isn't part of this word, reject
            // (skip for first word / intersections)
          }
        }
      }

      cells.push({r: rr, c: cc, letter: word[i]});
    }

    // Check cells before/after word are empty (word boundary)
    if (direction === 'across') {
      if (get(r, c - 1) || get(r, c + word.length)) {
        return null;
      }
    } else if (get(r - 1, c) || get(r + word.length, c)) {
      return null;
    }

    // First word can place freely; later words must cross at least once
    if (placements.length > 0 && crosses === 0) {
      return null;
    }

    return cells;
  }

  function place(word, r, c, direction) {
    const cells = canPlace(word, r, c, direction);
    if (!cells) {
      return false;
    }
    for (const cell of cells) {
      board.set(key(cell.r, cell.c), cell.letter);
    }
    placements.push({
      word,
      direction,
      cells: cells.map(({r: rr, c: cc}) => ({r: rr, c: cc})),
    });
    return true;
  }

  // Place longest word across at origin
  place(unique[0], 0, 0, 'across');

  for (let i = 1; i < unique.length; i += 1) {
    const word = unique[i];
    let placed = false;

    // Prefer alternating orientation
    const preferDown = placements.length % 2 === 1;

    const tryDirections = preferDown
      ? ['down', 'across']
      : ['across', 'down'];

    outer: for (const direction of tryDirections) {
      for (let wi = 0; wi < word.length; wi += 1) {
        for (const [k, letter] of board.entries()) {
          if (letter !== word[wi]) {
            continue;
          }
          const [br, bc] = k.split(',').map(Number);
          const startR = direction === 'across' ? br : br - wi;
          const startC = direction === 'across' ? bc - wi : bc;
          if (place(word, startR, startC, direction)) {
            placed = true;
            break outer;
          }
        }
      }
    }

    // If not placed, skip — bonus-only word
    if (!placed) {
      continue;
    }
  }

  // Compact to dense grid
  let minR = Infinity;
  let maxR = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;
  for (const k of board.keys()) {
    const [r, c] = k.split(',').map(Number);
    minR = Math.min(minR, r);
    maxR = Math.max(maxR, r);
    minC = Math.min(minC, c);
    maxC = Math.max(maxC, c);
  }

  if (!Number.isFinite(minR)) {
    return {grid: [], answers: [], placements: []};
  }

  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;
  const grid = Array.from({length: rows}, () => Array(cols).fill(''));

  for (const [k, letter] of board.entries()) {
    const [r, c] = k.split(',').map(Number);
    grid[r - minR][c - minC] = letter;
  }

  const normalizedPlacements = placements.map(p => ({
    word: p.word,
    direction: p.direction,
    cells: p.cells.map(cell => ({
      r: cell.r - minR,
      c: cell.c - minC,
    })),
  }));

  return {
    grid,
    answers: normalizedPlacements.map(p => p.word),
    placements: normalizedPlacements,
  };
}

function generateLevel(levelNumber) {
  const difficulty = difficultyForLevel(levelNumber);
  const minWords = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const maxWordLen = difficulty === 'easy' ? 5 : 6;
  const targetAnswers =
    difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5;

  let best = null;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const {seed, letters} = pickSeedLetters(levelNumber + attempt * 2);
    const words = findWordsFromLetters(letters, 3, maxWordLen);

    if (words.length < minWords) {
      continue;
    }

    // Prefer seed + other long words for the crossword
    const placeCandidates = [];
    if (words.includes(seed)) {
      placeCandidates.push(seed);
    }
    for (const w of words) {
      if (w.length >= 4 && !placeCandidates.includes(w)) {
        placeCandidates.push(w);
      }
      if (placeCandidates.length >= targetAnswers + 2) {
        break;
      }
    }
    // Fill with shorter words if needed
    for (const w of words) {
      if (!placeCandidates.includes(w)) {
        placeCandidates.push(w);
      }
      if (placeCandidates.length >= targetAnswers + 4) {
        break;
      }
    }

    // Keep boards compact like WOW (few crossword slots per level)
    const crossword = buildCrossword(
      placeCandidates.slice(0, Math.max(targetAnswers, 3)),
    );
    if (crossword.answers.length < 2) {
      continue;
    }

    best = {
      levelNumber,
      letters: shuffle([...letters]),
      words,
      primaryWords: crossword.answers,
      answers: crossword.answers,
      placements: crossword.placements,
      grid: crossword.grid,
      difficulty,
      coinReward: coinRewardForLevel(levelNumber),
      generated: true,
    };
    break;
  }

  if (!best) {
    const letters = ['P', 'L', 'A', 'Y'];
    const words = findWordsFromLetters(letters, 3, 4);
    const crossword = buildCrossword(['PLAY', 'PAY', 'LAY', 'LAP', 'PAL']);
    best = {
      levelNumber,
      letters: shuffle(letters),
      words: words.length ? words : ['PLAY', 'PAY', 'LAY', 'LAP', 'PAL', 'PLY'],
      primaryWords: crossword.answers,
      answers: crossword.answers,
      placements: crossword.placements,
      grid: crossword.grid,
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
  buildCrossword,
  randomAvatarColor,
  WORD_BANK,
};
