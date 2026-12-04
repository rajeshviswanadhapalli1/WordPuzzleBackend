const express = require('express');
const {
  completeLevel,
  validateWord,
  getSpinConfig,
  spinWheel,
} = require('../controllers/gameController');

const router = express.Router();

router.post('/complete', completeLevel);
router.post('/validate-word', validateWord);
router.get('/spin', getSpinConfig);
router.post('/spin', spinWheel);

module.exports = router;
