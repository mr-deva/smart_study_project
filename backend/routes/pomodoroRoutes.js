const express = require('express');
const router = express.Router();
const { completePomodoro } = require('../controllers/pomodoroController');
const { protect } = require('../middlewares/auth');

router.post('/complete', protect, completePomodoro);

module.exports = router;
