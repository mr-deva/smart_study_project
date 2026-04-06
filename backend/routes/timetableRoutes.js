const express = require('express');
const router = express.Router();
const { generate, reportMissed } = require('../controllers/timetableController');

router.post('/generate', generate);
router.post('/missed', reportMissed);

module.exports = router;
