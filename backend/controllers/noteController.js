const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const Tesseract = require('tesseract.js');

const Note = require('../models/Note');
const { buildNoteStudyKit } = require('../utils/studyIntelligence');

const { PDFParse } = pdfParse;

const extractTextFromUpload = async (file) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimetype = file.mimetype;

    if (ext === '.pdf' || mimetype === 'application/pdf') {
        const dataBuffer = fs.readFileSync(file.path);
        const parser = new PDFParse({ data: dataBuffer });

        try {
            const pdfData = await parser.getText();
            return pdfData?.text || '';
        } finally {
            await parser.destroy();
        }
    }

    const result = await Tesseract.recognize(file.path, 'eng');
    return result.data.text || '';
};

const deriveNoteFields = ({ subject, text, note = {} }) => {
    const studyKit = buildNoteStudyKit({
        subject,
        text,
        importantTopics: note.importantTopics || [],
        keywords: note.keywords || [],
    });

    return {
        importantTopics: studyKit.importantTopics,
        keywords: studyKit.keywords,
        keyPoints: studyKit.keyPoints,
        examQuestions: studyKit.examQuestions,
        importantQuestions: studyKit.importantQuestions,
        studyPlan: studyKit.studyPlan,
        lessonTimetable: studyKit.lessonTimetable,
        summary: studyKit.summary,
        flashcards: studyKit.flashcards,
        quizQuestions: studyKit.quizQuestions,
        actionItems: studyKit.actionItems,
        suggestedSchedule: note.suggestedSchedule || studyKit.studyPlan,
        motivation: note.motivation || `Small, consistent wins in ${subject || 'this subject'} compound faster than last-minute cramming.`,
        studyTips: Array.isArray(note.studyTips) && note.studyTips.length
            ? note.studyTips
            : studyKit.actionItems,
    };
};

exports.uploadNote = async (req, res, next) => {
    try {
        const { subject } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: 'Please upload an image or PDF file.' });
        }

        let text = '';

        try {
            text = await extractTextFromUpload(req.file);
        } catch (error) {
            console.error('OCR/Parsing Error:', error);
            const isPdf = path.extname(req.file.originalname).toLowerCase() === '.pdf' || req.file.mimetype === 'application/pdf';
            const message = isPdf
                ? 'Failed to read this PDF. Try a text-based PDF or a clearer exported file.'
                : 'Failed to process this image. Try a clearer image or PDF.';
            return res.status(500).json({ message });
        }

        if (!text || text.trim().length < 50) {
            text = '(Could not extract sufficient text. Please try a clearer image or a text-based PDF.)';
        }

        const imageUrl = `/uploads/${req.file.filename}`;
        const derivedFields = deriveNoteFields({
            subject: subject || 'General',
            text,
        });

        const note = new Note({
            user: req.user.id,
            subject: subject || 'General',
            text,
            imageUrl,
            ...derivedFields,
        });

        await note.save();
        res.status(201).json({ message: 'Note uploaded and processed into a study kit!', note });
    } catch (error) {
        next(error);
    }
};

exports.getNotes = async (req, res, next) => {
    try {
        const notes = await Note.find({ user: req.user.id }).sort({ createdAt: -1 });
        res.json(notes);
    } catch (error) {
        next(error);
    }
};

exports.deleteNote = async (req, res, next) => {
    try {
        const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user.id });
        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }

        if (note.imageUrl) {
            const relativeAssetPath = note.imageUrl.replace(/^\//, '');
            const filePath = path.join(__dirname, '..', relativeAssetPath);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        res.json({ message: 'Note deleted successfully' });
    } catch (error) {
        next(error);
    }
};

exports.updateNote = async (req, res, next) => {
    try {
        const { text, subject } = req.body;
        const note = await Note.findOne({ _id: req.params.id, user: req.user.id });

        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }

        note.text = text ?? note.text;
        note.subject = subject ?? note.subject;

        const derivedFields = deriveNoteFields({
            subject: note.subject,
            text: note.text,
            note,
        });

        Object.assign(note, derivedFields);
        await note.save();

        res.json({ message: 'Note updated successfully', note });
    } catch (error) {
        next(error);
    }
};

exports.regenerateStudyKit = async (req, res, next) => {
    try {
        const note = await Note.findOne({ _id: req.params.id, user: req.user.id });

        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }

        Object.assign(note, deriveNoteFields({
            subject: note.subject,
            text: note.text,
            note,
        }));

        await note.save();

        res.json({ message: 'Study kit refreshed successfully', note });
    } catch (error) {
        next(error);
    }
};
