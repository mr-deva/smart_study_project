const mongoose = require('mongoose');

const examSchema = mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        name: {
            type: String,
            required: [true, 'Please add an exam name'],
        },
        examDate: {
            type: Date,
            required: [true, 'Please add an exam date'],
        },
        subjects: [
            {
                name: {
                    type: String,
                    required: true,
                },
                totalChapters: {
                    type: Number,
                    required: true,
                },
                examDate: {
                    type: Date,
                },
                completedChapters: {
                    type: Number,
                    default: 0,
                },
                revisionCount: {
                    type: Number,
                    default: 0,
                },
                revisionTargetCount: {
                    type: Number,
                    default: 3,
                },
                priorityTopics: [{
                    type: String,
                }],
            }
        ],
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Exam', examSchema);
