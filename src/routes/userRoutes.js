const express = require('express');
const {
  registerOrLogin,
  getUserByUsername,
  updateUser,
} = require('../controllers/userController');

const router = express.Router();

router.post('/register', registerOrLogin);
router.get('/:username', getUserByUsername);
router.patch('/:username', updateUser);

module.exports = router;
