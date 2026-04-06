// Custom asyncHandler implementation to avoid dependency issues
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

const StudyGoal = require('../models/StudyGoal');
const StudySession = require('../models/StudySession');
const Exam = require('../models/Exam');
const { generateAIResponse } = require('../services/ollamaService');
const { generateAdaptivePlan } = require('../utils/studyIntelligence');

// Helper to generate a rule-based study plan from user data
const generateStudyPlan = async (userId) => {
    try {
        const [goals, sessions, exams] = await Promise.all([
            StudyGoal.find({ user: userId }),
            StudySession.find({ user: userId }).populate('goal'),
            Exam.find({ user: userId }),
        ]);

        if (!goals.length && !exams.length) {
            return { plan: [], reason: 'no_goals' };
        }

        const { blocks, availableMinutes } = generateAdaptivePlan({
            goals,
            sessions,
            exams,
            preferences: {},
        });

        if (availableMinutes < 30) {
            return { plan: [], reason: 'low_availability', availableMinutes };
        }

        return { plan: blocks, reason: 'success', availableMinutes };
    } catch (error) {
        console.error('Error generating study plan:', error);
        return { plan: [], reason: 'error' };
    }
};

// @desc    Generate AI Timetable (rule-based, no LLM needed)
// @route   POST /api/ai/timetable
// @access  Private
const getAiTimetable = asyncHandler(async (req, res) => {
    const { plan } = await generateStudyPlan(req.user._id);
    res.status(200).json(plan || []);
});

// @desc    Chat with AI Assistant (powered by local Ollama)
// @route   POST /api/ai/chat
// @access  Private
const chatWithAi = asyncHandler(async (req, res) => {
    const { message } = req.body;
    if (!message) {
        res.status(400);
        throw new Error('Please provide a message');
    }

    console.log(`[AI Chat] Request from user ${req.user._id}: "${message}"`);

    const lowerMsg = message.toLowerCase();
    let responseText = "I'm not sure how to help with that yet. Try asking 'plan my study', 'motivate me', or 'how to improve'.";
    let type = 'text';
    let data = null;

    try {
        // Intent: Plan Study → use algorithmic plan generator (fast, no LLM)
        if (lowerMsg.includes('plan') || lowerMsg.includes('schedule') || lowerMsg.includes('study today')) {
            const { plan, reason, availableMinutes } = await generateStudyPlan(req.user._id);

            if (reason === 'no_goals') {
                responseText = "You don't have any active goals! Set some goals first, and I'll create a plan.";
            } else if (reason === 'low_availability') {
                responseText = `You've studied nicely today! You only have about ${Math.round(availableMinutes)} minutes left in your target. Maybe do a quick review?`;
            } else if (reason === 'error') {
                responseText = 'I encountered an issue generating your plan. Please check your goals and try again.';
            } else if (plan.length === 0) {
                responseText = "I couldn't fit any goals into your schedule right now. Try adjusting your goal targets.";
            } else {
                responseText = `I've generated a study plan for you. Focus on ${plan.map(p => p.subject).join(', ')}. Check your dashboard for the detailed timeline!`;
                type = 'plan_generated';
                data = plan;
            }
        } else {
            // General AI Chat → powered by local Ollama
            const goals = await StudyGoal.find({ user: req.user._id });
            const subjects = [...new Set(goals.map(g => g.subject))].filter(Boolean).join(', ');

            const prompt = `You are a smart study assistant. Give concise, actionable advice in under 100 words.
Context: Student's active subjects are: ${subjects || 'none set yet'}.
User: ${message}`;

            responseText = await generateAIResponse(prompt);
        }
    } catch (error) {
        console.error('[AI Chat] Error:', error);
        responseText = "I'm having a little trouble processing that right now. Please try again in a moment.";
    }

    res.status(200).json({ reply: responseText, type, data });
});

module.exports = { getAiTimetable, chatWithAi };
