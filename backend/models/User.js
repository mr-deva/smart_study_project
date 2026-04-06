const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Schema: Educational Context
 * -------------------------------
 * This schema defines the structure for a student user.
 * It stores Authentication details, Academic background, and Study Preferences.
 * It also tracks behavioral data like 'streak' and 'habitScore' for analytics.
 */

const userSchema = mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Please add a name'],
        },
        email: {
            type: String,
            required: [true, 'Please add an email'],
            unique: true,
            match: [
                /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
                'Please add a valid email',
            ],
        },
        password: {
            type: String,
            required: [true, 'Please add a password'],
            minlength: 6,
            select: false, // Prevents password from being returned in API responses by default
        },
        role: {
            type: String,
            enum: ['student'],
            default: 'student',
        },
        academicDetails: {
            course: String,
            semester: String,
            subjects: [String],
        },
        preferences: {
            dailyStudyHours: {
                type: Number,
                default: 4,
            },
            preferredTime: {
                type: String,
                enum: ['morning', 'evening', 'night'],
                default: 'morning',
            },
        },
        // Streak logic: tracks consecutive days of study
        streak: {
            current: { type: Number, default: 0 },
            lastStudyDate: { type: Date },
        },
        // Habit Score: A proprietary metric (0-100) based on regularity
        habitScore: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },
    },
    {
        timestamps: true, // Automatically adds createdAt and updatedAt fields
    }
);

/**
 * Mongoose Middleware: Password Hashing
 * ------------------------------------
 * Before saving a user, we use 'bcrypt' to hash the password.
 * This is a critical security step (Storing passwords in plain text is a security risk).
 */
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Schema Method: Password Verification
 * ------------------------------------
 * Used during login to compare the entered plain-text password 
 * with the hashed password stored in MongoDB.
 */
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
