const express = require('express');
const {completeLevel, validateWord} = require('../controllers/gameController');

const router = express.Router();

router.post('/complete', completeLevel);
router.post('/validate-word', validateWord);

module.exports = router;
