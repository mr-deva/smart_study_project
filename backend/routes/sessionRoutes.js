const express = require('express');
const router = express.Router();
const {
    getSessions,
    startSession,
    pauseSession,
    resumeSession,
    endSession,
    logSession,
} = require('../controllers/sessionController');
const { protect } = require('../middlewares/auth');

router.route('/').get(protect, getSessions);
router.post('/start', protect, startSession);
router.post('/pause/:id', protect, pauseSession);
router.post('/resume/:id', protect, resumeSession);
router.post('/end/:id', protect, endSession);
router.post('/log', protect, logSession);

module.exports = router;
