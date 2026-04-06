const StudyGoal = require('../models/StudyGoal');
const StudySession = require('../models/StudySession');
const User = require('../models/User');
const { calculateStreak, calculateHabitScore } = require('../utils/analysis');
const { roundNumber } = require('../utils/studyIntelligence');

const ensureSessionOwnership = (session, userId, next, res) => {
    if (!session) {
        res.status(404);
        next(new Error('Session not found'));
        return false;
    }

    if (session.user.toString() !== userId) {
        res.status(401);
        next(new Error('User not authorized'));
        return false;
    }

    return true;
};

const getElapsedSeconds = (session, now = Date.now()) => {
    const accumulatedSeconds = Number(session.accumulatedSeconds || 0);

    if (session.status === 'active') {
        const reference = session.lastResumedAt || session.startTime;
        if (reference) {
            return accumulatedSeconds + Math.max(0, Math.floor((new Date(now).getTime() - new Date(reference).getTime()) / 1000));
        }
    }

    return accumulatedSeconds;
};

const syncGoalProgress = async (goalId, durationMinutes) => {
    if (!goalId || !durationMinutes) {
        return null;
    }

    const goal = await StudyGoal.findById(goalId);

    if (!goal) {
        return null;
    }

    const updatedCompletedHours = roundNumber((Number(goal.completedHours) || 0) + (Number(durationMinutes) || 0) / 60, 1);
    goal.completedHours = updatedCompletedHours;

    if (Array.isArray(goal.milestones) && goal.milestones.length) {
        let remainingHours = updatedCompletedHours;

        goal.milestones = goal.milestones.map((milestone) => {
            const milestoneObject = milestone.toObject ? milestone.toObject() : milestone;
            const targetHours = Math.max(0.5, Number(milestone.targetHours) || 0.5);
            const completedHours = roundNumber(Math.min(targetHours, remainingHours), 1);
            remainingHours = Math.max(0, remainingHours - targetHours);

            let status = milestone.status || 'pending';
            if (completedHours >= targetHours) {
                status = 'completed';
            } else if (completedHours > 0) {
                status = 'in-progress';
            } else if (milestone.targetDate && new Date(milestone.targetDate) < new Date()) {
                status = 'behind';
            } else {
                status = 'pending';
            }

            return {
                ...milestoneObject,
                completedHours,
                status,
            };
        });
    }

    if (updatedCompletedHours >= (Number(goal.targetHours) || 0)) {
        goal.status = 'completed';
    } else if (goal.deadline && new Date(goal.deadline) < new Date()) {
        goal.status = 'missed';
    } else {
        goal.status = 'in-progress';
    }

    await goal.save();
    return goal;
};

const updateUserStudyStats = async (userId) => {
    const user = await User.findById(userId);

    if (!user) {
        return null;
    }

    const newStreak = calculateStreak(user.streak.lastStudyDate, user.streak.current);
    user.streak.current = newStreak;
    user.streak.lastStudyDate = Date.now();

    const allSessions = await StudySession.find({ user: userId, status: 'completed' });
    user.habitScore = calculateHabitScore(allSessions, user);
    await user.save();

    return user;
};

// @desc    Get all sessions for user
// @route   GET /api/sessions
// @access  Private
const getSessions = async (req, res) => {
    const sessions = await StudySession.find({ user: req.user.id })
        .populate('goal')
        .sort({ date: -1, createdAt: -1 });

    res.status(200).json({
        success: true,
        data: sessions,
    });
};

// @desc    Start a study session
// @route   POST /api/sessions/start
// @access  Private
const startSession = async (req, res, next) => {
    const { subject, targetDuration, goalId } = req.body;

    const existingUnfinished = await StudySession.findOne({
        user: req.user.id,
        status: { $in: ['active', 'paused'] },
    });

    if (existingUnfinished) {
        res.status(400);
        return next(new Error('You already have an active or paused session. Finish it before starting a new one.'));
    }

    let resolvedSubject = subject;
    let linkedGoal = null;

    if (goalId) {
        linkedGoal = await StudyGoal.findById(goalId);

        if (!linkedGoal || linkedGoal.user.toString() !== req.user.id) {
            res.status(404);
            return next(new Error('Linked goal not found'));
        }

        resolvedSubject = resolvedSubject || linkedGoal.subject;
    }

    if (!resolvedSubject) {
        res.status(400);
        return next(new Error('Please add a subject'));
    }

    const now = new Date();
    const session = await StudySession.create({
        user: req.user.id,
        goal: linkedGoal?._id,
        subject: resolvedSubject,
        targetDuration: targetDuration ? Number(targetDuration) : undefined,
        startTime: now,
        lastResumedAt: now,
        status: 'active',
    });

    const populatedSession = await StudySession.findById(session._id).populate('goal');

    res.status(201).json({
        success: true,
        data: populatedSession,
    });
};

// @desc    Pause a study session
// @route   POST /api/sessions/pause/:id
// @access  Private
const pauseSession = async (req, res, next) => {
    const session = await StudySession.findById(req.params.id).populate('goal');

    if (!ensureSessionOwnership(session, req.user.id, next, res)) {
        return;
    }

    if (session.status !== 'active') {
        res.status(400);
        return next(new Error('Only active sessions can be paused'));
    }

    session.accumulatedSeconds = getElapsedSeconds(session);
    session.pausedAt = new Date();
    session.lastResumedAt = null;
    session.status = 'paused';

    await session.save();

    res.status(200).json({
        success: true,
        data: session,
    });
};

// @desc    Resume a paused study session
// @route   POST /api/sessions/resume/:id
// @access  Private
const resumeSession = async (req, res, next) => {
    const activeSession = await StudySession.findOne({
        user: req.user.id,
        status: 'active',
        _id: { $ne: req.params.id },
    });

    if (activeSession) {
        res.status(400);
        return next(new Error('Another active session is already running'));
    }

    const session = await StudySession.findById(req.params.id).populate('goal');

    if (!ensureSessionOwnership(session, req.user.id, next, res)) {
        return;
    }

    if (session.status !== 'paused') {
        res.status(400);
        return next(new Error('Only paused sessions can be resumed'));
    }

    session.lastResumedAt = new Date();
    session.pausedAt = null;
    session.status = 'active';

    await session.save();

    res.status(200).json({
        success: true,
        data: session,
    });
};

// @desc    End a study session
// @route   POST /api/sessions/end/:id
// @access  Private
const endSession = async (req, res, next) => {
    const session = await StudySession.findById(req.params.id).populate('goal');

    if (!ensureSessionOwnership(session, req.user.id, next, res)) {
        return;
    }

    if (session.status === 'completed') {
        res.status(400);
        return next(new Error('This session has already been completed'));
    }

    const { notes, outcome, nextAction, energyLevel } = req.body || {};
    const totalSeconds = getElapsedSeconds(session);
    const durationInMinutes = Math.max(1, Math.round(totalSeconds / 60));

    session.endTime = new Date();
    session.duration = durationInMinutes;
    session.accumulatedSeconds = totalSeconds;
    session.status = 'completed';
    session.date = new Date();
    session.lastResumedAt = null;
    session.pausedAt = null;

    if (notes !== undefined) {
        session.notes = notes;
    }
    if (outcome) {
        session.outcome = outcome;
    }
    if (nextAction !== undefined) {
        session.nextAction = nextAction;
    }
    if (energyLevel !== undefined) {
        session.energyLevel = energyLevel;
    }

    await session.save();
    await syncGoalProgress(session.goal?._id || session.goal, durationInMinutes);

    const user = await updateUserStudyStats(req.user.id);
    const populatedSession = await StudySession.findById(session._id).populate('goal');

    res.status(200).json({
        success: true,
        data: {
            session: populatedSession,
            streak: user?.streak.current || 0,
            habitScore: user?.habitScore || 0,
        },
    });
};

// @desc    Log a study session manually or update reflection
// @route   POST /api/sessions/log
// @access  Private
const logSession = async (req, res, next) => {
    const { sessionId, subject, duration, date, notes, goalId, outcome, nextAction, energyLevel } = req.body;

    if (sessionId) {
        const session = await StudySession.findById(sessionId).populate('goal');

        if (!ensureSessionOwnership(session, req.user.id, next, res)) {
            return;
        }

        if (notes !== undefined) {
            session.notes = notes;
        }
        if (outcome) {
            session.outcome = outcome;
        }
        if (nextAction !== undefined) {
            session.nextAction = nextAction;
        }
        if (energyLevel !== undefined) {
            session.energyLevel = energyLevel;
        }

        await session.save();

        return res.status(200).json({
            success: true,
            data: session,
        });
    }

    if (!subject || !duration) {
        res.status(400);
        return next(new Error('Please add subject and duration'));
    }

    let linkedGoal = null;
    if (goalId) {
        linkedGoal = await StudyGoal.findById(goalId);

        if (!linkedGoal || linkedGoal.user.toString() !== req.user.id) {
            res.status(404);
            return next(new Error('Linked goal not found'));
        }
    }

    const session = await StudySession.create({
        user: req.user.id,
        goal: linkedGoal?._id,
        subject,
        duration: Number(duration),
        targetDuration: Number(duration),
        accumulatedSeconds: Number(duration) * 60,
        startTime: date || Date.now(),
        endTime: date || Date.now(),
        date: date || Date.now(),
        notes,
        outcome: outcome || 'completed',
        nextAction,
        energyLevel,
        status: 'completed',
    });

    await syncGoalProgress(linkedGoal?._id, Number(duration));
    const user = await updateUserStudyStats(req.user.id);
    const populatedSession = await StudySession.findById(session._id).populate('goal');

    res.status(201).json({
        success: true,
        data: {
            session: populatedSession,
            streak: user?.streak.current || 0,
            habitScore: user?.habitScore || 0,
        },
    });
};

module.exports = {
    getSessions,
    startSession,
    pauseSession,
    resumeSession,
    endSession,
    logSession,
};
