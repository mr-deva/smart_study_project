const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subject: { type: String, required: true },
    text: { type: String, required: true },
    imageUrl: { type: String },
    // Legacy fields (kept for existing notes)
    importantTopics: [{ type: String }],
    keywords: [{ type: String }],
    suggestedSchedule: { type: String },
    motivation: { type: String },
    studyTips: [{ type: String }],
    // New enhanced AI analysis fields
    keyPoints: [{ type: String }],         // 5-8 important study points
    examQuestions: [{ type: String }],     // 5 exam-oriented questions
    importantQuestions: [{ type: String }],
    studyPlan: { type: String },           // structured 90-min study plan
    lessonTimetable: [{
        dayLabel: { type: String },
        title: { type: String },
        durationMinutes: { type: Number },
        objective: { type: String },
    }],
    summary: { type: String },
    flashcards: [{
        question: { type: String },
        answer: { type: String },
    }],
    quizQuestions: [{
        question: { type: String },
        options: [{ type: String }],
        answer: { type: String },
    }],
    actionItems: [{ type: String }],
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Note", noteSchema);
