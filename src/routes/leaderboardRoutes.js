const express = require('express');
const {
  getLeaderboard,
  getStats,
} = require('../controllers/leaderboardController');

const router = express.Router();

router.get('/', getLeaderboard);
router.get('/stats', getStats);

module.exports = router;
