const mongoose = require('mongoose');

const studyGoalSchema = mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        subject: {
            type: String,
            required: [true, 'Please add a subject'],
        },
        topic: {
            type: String,
            required: [true, 'Please add a topic'],
        },
        targetHours: {
            type: Number,
            required: [true, 'Please add target hours'],
        },
        priority: {
            type: String,
            enum: ['low', 'medium', 'high'],
            default: 'medium',
        },
        completedHours: {
            type: Number,
            default: 0,
        },
        milestones: [
            {
                title: {
                    type: String,
                    required: true,
                },
                targetHours: {
                    type: Number,
                    required: true,
                },
                completedHours: {
                    type: Number,
                    default: 0,
                },
                targetDate: {
                    type: Date,
                },
                status: {
                    type: String,
                    enum: ['pending', 'in-progress', 'completed', 'behind'],
                    default: 'pending',
                },
            },
        ],
        deadline: {
            type: Date,
            required: [true, 'Please add a deadline'],
        },
        status: {
            type: String,
            enum: ['in-progress', 'completed', 'missed'],
            default: 'in-progress',
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('StudyGoal', studyGoalSchema);
