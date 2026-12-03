const express = require('express');
const {
  listLevels,
  getLevel,
  regenerateLevels,
} = require('../controllers/levelController');

const router = express.Router();

router.get('/', listLevels);
router.get('/:levelNumber', getLevel);
router.post('/regenerate', regenerateLevels);

module.exports = router;
