const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

const Exam = require('../models/Exam');
const { buildExamInsights, enrichExam } = require('../utils/studyIntelligence');

const hasDateValue = (value) => value !== undefined && value !== null && String(value).trim() !== '';

const buildDateFromParts = (year, month, day) => {
    const parsed = new Date(year, month - 1, day);

    if (
        Number.isNaN(parsed.getTime())
        || parsed.getFullYear() !== year
        || parsed.getMonth() !== month - 1
        || parsed.getDate() !== day
    ) {
        return null;
    }

    parsed.setHours(0, 0, 0, 0);
    return parsed;
};

const parseExamDateValue = (value) => {
    if (!hasDateValue(value)) {
        return null;
    }

    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) {
            return null;
        }

        const parsedDate = new Date(value.getTime());
        parsedDate.setHours(0, 0, 0, 0);
        return parsedDate;
    }

    if (typeof value === 'string') {
        const trimmedValue = value.trim();
        const isoDateMatch = trimmedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        const displayDateMatch = trimmedValue.match(/^(\d{1,2})([\/.-])(\d{1,2})\2(\d{4})$/);

        if (isoDateMatch) {
            const [, year, month, day] = isoDateMatch;
            return buildDateFromParts(Number(year), Number(month), Number(day));
        }

        if (displayDateMatch) {
            const [, day, , month, year] = displayDateMatch;
            return buildDateFromParts(Number(year), Number(month), Number(day));
        }
    }

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return null;
    }

    parsed.setHours(0, 0, 0, 0);
    return parsed;
};

const resolveExamDate = (subjects = [], fallbackDate) => {
    const subjectDates = subjects
        .map((subject) => subject.examDate)
        .filter(Boolean)
        .map((value) => parseExamDateValue(value))
        .filter(Boolean);

    const fallback = parseExamDateValue(fallbackDate);

    if (!subjectDates.length) {
        return fallback;
    }

    const earliestSubjectDate = new Date(Math.min(...subjectDates.map((value) => value.getTime())));

    if (!fallback) {
        return earliestSubjectDate;
    }

    return new Date(Math.min(earliestSubjectDate.getTime(), fallback.getTime()));
};

const normalizeSubjects = (subjects = []) => {
    const invalidDateIndexes = [];

    const normalizedSubjects = subjects.map((subject, index) => {
        const parsedExamDate = parseExamDateValue(subject.examDate);

        if (hasDateValue(subject.examDate) && !parsedExamDate) {
            invalidDateIndexes.push(index + 1);
        }

        return {
            name: subject.name,
            totalChapters: Number(subject.totalChapters),
            examDate: parsedExamDate || undefined,
            completedChapters: Number(subject.completedChapters || 0),
            revisionCount: Number(subject.revisionCount || 0),
            revisionTargetCount: Number(subject.revisionTargetCount || 3),
            priorityTopics: Array.isArray(subject.priorityTopics) ? subject.priorityTopics.filter(Boolean) : [],
        };
    });

    return { normalizedSubjects, invalidDateIndexes };
};

// @desc    Get user exams
// @route   GET /api/exams
// @access  Private
const getExams = asyncHandler(async (req, res) => {
    const exams = await Exam.find({ user: req.user._id }).sort({ examDate: 1 });
    res.status(200).json(buildExamInsights(exams));
});

// @desc    Create new exam
// @route   POST /api/exams
// @access  Private
const createExam = asyncHandler(async (req, res) => {
    const { name, examDate, subjects } = req.body;

    if (!name || !Array.isArray(subjects) || !subjects.length) {
        res.status(400);
        throw new Error('Please include all fields');
    }

    const parsedExamDate = parseExamDateValue(examDate);
    const { normalizedSubjects, invalidDateIndexes } = normalizeSubjects(subjects);

    if ((hasDateValue(examDate) && !parsedExamDate) || invalidDateIndexes.length) {
        res.status(400);
        throw new Error(`Please use DD/MM/YYYY for exam dates${invalidDateIndexes.length ? ` (check subject ${invalidDateIndexes.join(', ')})` : ''}`);
    }

    const resolvedExamDate = resolveExamDate(normalizedSubjects, parsedExamDate);

    if (!resolvedExamDate) {
        res.status(400);
        throw new Error('Please include an exam date');
    }

    const exam = await Exam.create({
        user: req.user._id,
        name,
        examDate: resolvedExamDate,
        subjects: normalizedSubjects,
    });

    res.status(201).json(enrichExam(exam));
});

// @desc    Update exam
// @route   PUT /api/exams/:id
// @access  Private
const updateExam = asyncHandler(async (req, res) => {
    const exam = await Exam.findById(req.params.id);

    if (!exam) {
        res.status(404);
        throw new Error('Exam not found');
    }

    if (exam.user.toString() !== req.user.id) {
        res.status(401);
        throw new Error('User not authorized');
    }

    if (req.body.name !== undefined) {
        exam.name = req.body.name;
    }
    if (req.body.examDate !== undefined) {
        const parsedExamDate = parseExamDateValue(req.body.examDate);

        if (hasDateValue(req.body.examDate) && !parsedExamDate) {
            res.status(400);
            throw new Error('Please use DD/MM/YYYY for the exam date');
        }

        exam.examDate = parsedExamDate || undefined;
    }
    if (req.body.subjects !== undefined) {
        const { normalizedSubjects, invalidDateIndexes } = normalizeSubjects(req.body.subjects);

        if (invalidDateIndexes.length) {
            res.status(400);
            throw new Error(`Please use DD/MM/YYYY for subject exam dates (check subject ${invalidDateIndexes.join(', ')})`);
        }

        exam.subjects = normalizedSubjects;
        exam.examDate = resolveExamDate(exam.subjects, exam.examDate);
    }

    await exam.save();
    res.status(200).json(enrichExam(exam));
});

// @desc    Update completed chapters or revision progress for a subject
// @route   PUT /api/exams/:id/progress
// @access  Private
const updateExamProgress = asyncHandler(async (req, res) => {
    const { subjectId, completedChapters, revisionCount, revisionTargetCount, priorityTopics, examDate } = req.body;
    const exam = await Exam.findById(req.params.id);

    if (!exam) {
        res.status(404);
        throw new Error('Exam not found');
    }

    if (exam.user.toString() !== req.user.id) {
        res.status(401);
        throw new Error('User not authorized');
    }

    const subjectIndex = exam.subjects.findIndex((subject) => subject._id.toString() === subjectId);

    if (subjectIndex === -1) {
        res.status(404);
        throw new Error('Subject not found in this exam');
    }

    const subject = exam.subjects[subjectIndex];

    if (completedChapters !== undefined) {
        subject.completedChapters = Math.min(subject.totalChapters, Math.max(0, Number(completedChapters)));
    }
    if (revisionCount !== undefined) {
        subject.revisionCount = Math.max(0, Number(revisionCount));
    }
    if (revisionTargetCount !== undefined) {
        subject.revisionTargetCount = Math.max(1, Number(revisionTargetCount));
    }
    if (priorityTopics !== undefined) {
        subject.priorityTopics = Array.isArray(priorityTopics) ? priorityTopics.filter(Boolean) : [];
    }
    if (examDate !== undefined) {
        const parsedExamDate = parseExamDateValue(examDate);

        if (hasDateValue(examDate) && !parsedExamDate) {
            res.status(400);
            throw new Error('Please use DD/MM/YYYY for the subject exam date');
        }

        subject.examDate = parsedExamDate || undefined;
        exam.examDate = resolveExamDate(exam.subjects, exam.examDate);
    }

    await exam.save();
    res.status(200).json(enrichExam(exam));
});

// @desc    Delete exam
// @route   DELETE /api/exams/:id
// @access  Private
const deleteExam = asyncHandler(async (req, res) => {
    const exam = await Exam.findById(req.params.id);

    if (!exam) {
        res.status(404);
        throw new Error('Exam not found');
    }

    if (exam.user.toString() !== req.user.id) {
        res.status(401);
        throw new Error('User not authorized');
    }

    await exam.deleteOne();
    res.status(200).json({ id: req.params.id });
});

module.exports = {
    getExams,
    createExam,
    updateExam,
    updateExamProgress,
    deleteExam,
};
