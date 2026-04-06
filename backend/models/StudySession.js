const mongoose = require('mongoose');

const studySessionSchema = mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        goal: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'StudyGoal',
        },
        subject: {
            type: String,
            required: [true, 'Please add a subject'],
        },
        duration: {
            type: Number, // in minutes
        },
        targetDuration: {
            type: Number, // in minutes
        },
        startTime: {
            type: Date,
            default: Date.now,
        },
        endTime: {
            type: Date,
        },
        status: {
            type: String,
            enum: ['active', 'paused', 'completed'],
            default: 'active',
        },
        lastResumedAt: {
            type: Date,
        },
        pausedAt: {
            type: Date,
        },
        accumulatedSeconds: {
            type: Number,
            default: 0,
        },
        outcome: {
            type: String,
            enum: ['completed', 'partial', 'stuck'],
            default: 'completed',
        },
        nextAction: {
            type: String,
            trim: true,
        },
        energyLevel: {
            type: Number,
            min: 1,
            max: 5,
        },
        date: {
            type: Date,
            default: Date.now,
        },
        notes: String,
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('StudySession', studySessionSchema);
