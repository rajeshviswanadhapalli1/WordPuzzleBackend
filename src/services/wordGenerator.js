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

function pickSeedLetters(levelNumber, difficulty) {
  const seeds = [
    'PLAY', 'WORD', 'GAME', 'STAR', 'FIRE', 'COLD', 'RAIN', 'TREE',
    'FISH', 'BIRD', 'MOON', 'LAND', 'SHIP', 'GOLD', 'WIND', 'LAKE',
    'ROSE', 'CAKE', 'JUMP', 'HOPE', 'DREAM', 'LIGHT', 'HEART', 'WORLD',
    'MUSIC', 'PLANT', 'OCEAN', 'SMILE', 'PEACE', 'STONE', 'CLOUD', 'BRAVE',
    'MAGIC', 'POWER', 'HAPPY', 'GREEN', 'FRESH', 'SMART', 'QUICK', 'BRIGHT',
    'GARDEN', 'PLANET', 'FRIEND', 'SUMMER', 'WINTER', 'ORANGE', 'PURPLE',
    'SILVER', 'GOLDEN', 'FOREST',
  ];

  const seed = seeds[(levelNumber - 1) % seeds.length];
  const letters = [...new Set(seed.split(''))];

  const maxLetters =
    difficulty === 'hard' ? 7 : difficulty === 'medium' ? 6 : 5;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let offset = levelNumber * 5;
  let guard = 0;

  while (letters.length < maxLetters && guard < 80) {
    const ch = alphabet[offset % alphabet.length];
    if (!letters.includes(ch)) {
      const trial = [...letters, ch];
      const before = findWordsFromLetters(letters, 3, 6).length;
      const after = findWordsFromLetters(trial, 3, 6).length;
      if (after >= before + 1) {
        letters.push(ch);
      }
    }
    offset += 3;
    guard += 1;
  }

  return {seed, letters};
}

/** Levels 5, 10, 15, 20... are hard */
function difficultyForLevel(levelNumber) {
  if (levelNumber % 5 === 0) {
    return 'hard';
  }
  if (levelNumber % 5 === 3 || levelNumber % 5 === 4) {
    return 'medium';
  }
  return 'easy';
}

function coinRewardForLevel(levelNumber, difficulty) {
  const base = 40 + Math.min(levelNumber * 2, 80);
  if (difficulty === 'hard') {
    return base + 30;
  }
  if (difficulty === 'medium') {
    return base + 10;
  }
  return base;
}

function key(r, c) {
  return `${r},${c}`;
}

/**
 * Strict WOW crossword builder.
 * Every across/down slot is a real intersecting word.
 * No orphan cells; row+column letters must form valid answers.
 */
function buildCrossword(candidateWords, maxAnswers = 4) {
  const unique = [...new Set(candidateWords.map(w => w.toUpperCase()))].sort(
    (a, b) => b.length - a.length || a.localeCompare(b),
  );

  if (!unique.length) {
    return {grid: [], answers: [], placements: []};
  }

  const board = new Map();
  const placements = [];

  const get = (r, c) => board.get(key(r, c));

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
      if (existing) {
        crosses += 1;
      } else {
        // New cell: block unintended perpendicular adjacency
        if (direction === 'across') {
          if (get(rr - 1, cc) || get(rr + 1, cc)) {
            return null;
          }
        } else if (get(rr, cc - 1) || get(rr, cc + 1)) {
          return null;
        }
      }

      cells.push({r: rr, c: cc, letter: word[i]});
    }

    // Open ends must be empty (word boundary)
    if (direction === 'across') {
      if (get(r, c - 1) || get(r, c + word.length)) {
        return null;
      }
    } else if (get(r - 1, c) || get(r + word.length, c)) {
      return null;
    }

    if (placements.length > 0 && crosses === 0) {
      return null;
    }

    // Prefer real intersections for later words
    if (placements.length > 0 && crosses < 1) {
      return null;
    }

    return cells;
  }

  function place(word, r, c, direction) {
    if (placements.some(p => p.word === word)) {
      return false;
    }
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

  // Anchor longest word across
  place(unique[0], 0, 0, 'across');

  for (let i = 1; i < unique.length && placements.length < maxAnswers; i += 1) {
    const word = unique[i];
    let placed = false;
    const dirs = placements.length % 2 === 1 ? ['down', 'across'] : ['across', 'down'];

    outer: for (const direction of dirs) {
      for (let wi = 0; wi < word.length; wi += 1) {
        for (const [k, letter] of board.entries()) {
          if (letter !== word[wi]) {
            continue;
          }
          const [br, bc] = k.split(',').map(Number);
          const startR = direction === 'down' ? br - wi : br;
          const startC = direction === 'across' ? bc - wi : bc;
          if (place(word, startR, startC, direction)) {
            placed = true;
            break outer;
          }
        }
      }
    }
    if (!placed) {
      continue;
    }
  }

  if (placements.length < 2) {
    return {grid: [], answers: [], placements: []};
  }

  // Verify every placement still spells correctly
  for (const p of placements) {
    const spelled = p.cells.map(cell => get(cell.r, cell.c)).join('');
    if (spelled !== p.word) {
      return {grid: [], answers: [], placements: []};
    }
  }

  // Compact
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

  // Final sanity: each answer reads from grid
  for (const p of normalizedPlacements) {
    const spelled = p.cells.map(({r, c}) => grid[r][c]).join('');
    if (spelled !== p.word) {
      return {grid: [], answers: [], placements: []};
    }
  }

  return {
    grid,
    answers: normalizedPlacements.map(p => p.word),
    placements: normalizedPlacements,
  };
}

function generateLevel(levelNumber) {
  const difficulty = difficultyForLevel(levelNumber);
  const minWords = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const maxWordLen = difficulty === 'hard' ? 6 : difficulty === 'medium' ? 5 : 5;
  const targetAnswers =
    difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5;

  let best = null;

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const {seed, letters} = pickSeedLetters(levelNumber + attempt, difficulty);
    const words = findWordsFromLetters(letters, 3, maxWordLen);
    if (words.length < minWords) {
      continue;
    }

    const placeCandidates = [];
    if (words.includes(seed)) {
      placeCandidates.push(seed);
    }
    for (const w of words) {
      if (w.length >= 4 && !placeCandidates.includes(w)) {
        placeCandidates.push(w);
      }
    }
    for (const w of words) {
      if (!placeCandidates.includes(w)) {
        placeCandidates.push(w);
      }
    }

    const crossword = buildCrossword(
      placeCandidates.slice(0, targetAnswers + 3),
      targetAnswers,
    );

    if (crossword.answers.length < 2) {
      continue;
    }

    // Prefer boards where seed is an answer when possible
    const score =
      crossword.answers.length * 10 +
      (crossword.answers.includes(seed) ? 5 : 0) +
      crossword.answers.reduce((s, w) => s + w.length, 0);

    if (!best || score > best._score) {
      best = {
        _score: score,
        levelNumber,
        letters: shuffle([...letters]),
        words,
        primaryWords: crossword.answers,
        answers: crossword.answers,
        placements: crossword.placements,
        grid: crossword.grid,
        difficulty,
        coinReward: coinRewardForLevel(levelNumber, difficulty),
        generated: true,
      };
    }

    if (crossword.answers.length >= targetAnswers && crossword.answers.includes(seed)) {
      break;
    }
  }

  if (!best) {
    const letters = ['S', 'T', 'O', 'R', 'E'];
    const words = findWordsFromLetters(letters, 3, 5);
    const crossword = buildCrossword(
      ['STORE', 'REST', 'SORT', 'TORE', 'ROSE', 'SET'],
      4,
    );
    best = {
      levelNumber,
      letters: shuffle(letters),
      words: words.length ? words : ['STORE', 'REST', 'SORT', 'ROSE', 'TORE', 'SET'],
      primaryWords: crossword.answers.length
        ? crossword.answers
        : ['STORE', 'REST'],
      answers: crossword.answers.length ? crossword.answers : ['STORE', 'REST'],
      placements: crossword.placements,
      grid: crossword.grid.length
        ? crossword.grid
        : [
            ['S', 'T', 'O', 'R', 'E'],
            ['', '', '', 'E', ''],
            ['', '', '', 'S', ''],
            ['', '', '', 'T', ''],
          ],
      difficulty,
      coinReward: coinRewardForLevel(levelNumber, difficulty),
      generated: true,
    };
  }

  delete best._score;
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

/** Spin wheel prize table */
const SPIN_PRIZES = [
  {id: 'coins10', label: '10 Coins', type: 'coins', amount: 10, weight: 28, color: '#42A5F5'},
  {id: 'coins25', label: '25 Coins', type: 'coins', amount: 25, weight: 22, color: '#66BB6A'},
  {id: 'coins50', label: '50 Coins', type: 'coins', amount: 50, weight: 16, color: '#FFA726'},
  {id: 'coins100', label: '100 Coins', type: 'coins', amount: 100, weight: 8, color: '#AB47BC'},
  {id: 'coins200', label: '200 Coins', type: 'coins', amount: 200, weight: 3, color: '#EF5350'},
  {id: 'hint', label: 'Free Hint', type: 'hint', amount: 1, weight: 12, color: '#FFD54F'},
  {id: 'again', label: 'Try Again', type: 'none', amount: 0, weight: 11, color: '#90A4AE'},
];

function spinPrize() {
  const total = SPIN_PRIZES.reduce((s, p) => s + p.weight, 0);
  let roll = Math.random() * total;
  for (const prize of SPIN_PRIZES) {
    roll -= prize.weight;
    if (roll <= 0) {
      return prize;
    }
  }
  return SPIN_PRIZES[0];
}

module.exports = {
  generateLevel,
  generateLevels,
  findWordsFromLetters,
  buildCrossword,
  randomAvatarColor,
  difficultyForLevel,
  SPIN_PRIZES,
  spinPrize,
  WORD_BANK,
};
