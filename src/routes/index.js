const express = require('express');
const userRoutes = require('./userRoutes');
const levelRoutes = require('./levelRoutes');
const gameRoutes = require('./gameRoutes');
const leaderboardRoutes = require('./leaderboardRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({success: true, message: 'Word Puzzle API is running'});
});

router.use('/users', userRoutes);
router.use('/levels', levelRoutes);
router.use('/game', gameRoutes);
router.use('/leaderboard', leaderboardRoutes);

module.exports = router;
