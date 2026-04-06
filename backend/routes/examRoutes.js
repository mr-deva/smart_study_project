const express = require('express');
const router = express.Router();
const {
    getExams,
    createExam,
    updateExam,
    updateExamProgress,
    deleteExam
} = require('../controllers/examController');
const { protect } = require('../middlewares/auth');

router.route('/').get(protect, getExams).post(protect, createExam);
router.route('/:id').put(protect, updateExam).delete(protect, deleteExam);
router.route('/:id/progress').put(protect, updateExamProgress);

module.exports = router;
