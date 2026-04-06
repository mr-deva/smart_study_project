const express = require('express');
const router = express.Router();
const { weeklyPDF, weeklyExcel } = require('../controllers/reportController');

router.get('/weekly/pdf', weeklyPDF);
router.get('/weekly/excel', weeklyExcel);

module.exports = router;
