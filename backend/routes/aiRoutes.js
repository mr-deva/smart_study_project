const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/auth');
const { getAiTimetable, chatWithAi } = require('../controllers/aiController.js');

router.post('/timetable', protect, getAiTimetable);
router.post('/chat', protect, chatWithAi);

module.exports = router;
