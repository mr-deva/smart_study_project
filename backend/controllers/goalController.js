const StudyGoal = require('../models/StudyGoal');
const StudySession = require('../models/StudySession');
const { buildGoalInsights, createDefaultMilestones, normalizeMilestones } = require('../utils/studyIntelligence');

const sanitizeMilestones = (milestones, goalData) => {
    const source = Array.isArray(milestones) && milestones.length
        ? milestones
        : createDefaultMilestones(goalData);

    return normalizeMilestones({ ...goalData, milestones: source }).map((milestone) => ({
        title: milestone.title,
        targetHours: milestone.targetHours,
        completedHours: milestone.completedHours,
        targetDate: milestone.targetDate,
        status: milestone.status,
    }));
};

// @desc    Get all goals for user
// @route   GET /api/goals
// @access  Private
const getGoals = async (req, res) => {
    const [goals, sessions] = await Promise.all([
        StudyGoal.find({ user: req.user.id }).sort({ deadline: 1 }),
        StudySession.find({ user: req.user.id, status: { $ne: 'active' } }),
    ]);

    const enrichedGoals = buildGoalInsights(goals, sessions);

    res.status(200).json({
        success: true,
        data: enrichedGoals,
    });
};

// @desc    Create study goal
// @route   POST /api/goals
// @access  Private
const createGoal = async (req, res, next) => {
    const {
        subject,
        topic,
        targetHours,
        deadline,
        priority = 'medium',
        milestones = [],
    } = req.body;

    if (!subject || !topic || !targetHours || !deadline) {
        res.status(400);
        return next(new Error('Please add all required fields'));
    }

    const goalData = {
        user: req.user.id,
        subject,
        topic,
        targetHours: Number(targetHours),
        deadline,
        priority,
    };

    const goal = await StudyGoal.create({
        ...goalData,
        milestones: sanitizeMilestones(milestones, goalData),
    });

    const [createdGoal] = buildGoalInsights([goal], []);

    res.status(201).json({
        success: true,
        data: createdGoal,
    });
};

// @desc    Update goal
// @route   PUT /api/goals/:id
// @access  Private
const updateGoal = async (req, res, next) => {
    const goal = await StudyGoal.findById(req.params.id);

    if (!goal) {
        res.status(404);
        return next(new Error('Goal not found'));
    }

    if (goal.user.toString() !== req.user.id) {
        res.status(401);
        return next(new Error('User not authorized'));
    }

    const allowedFields = ['subject', 'topic', 'targetHours', 'completedHours', 'deadline', 'priority', 'status'];
    allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
            goal[field] = field === 'targetHours' || field === 'completedHours'
                ? Number(req.body[field])
                : req.body[field];
        }
    });

    if (req.body.milestones !== undefined) {
        goal.milestones = sanitizeMilestones(req.body.milestones, {
            topic: goal.topic,
            targetHours: goal.targetHours,
            deadline: goal.deadline,
        });
    }

    if ((Number(goal.completedHours) || 0) >= (Number(goal.targetHours) || 0)) {
        goal.status = 'completed';
    } else if (goal.deadline && new Date(goal.deadline) < new Date()) {
        goal.status = 'missed';
    } else {
        goal.status = 'in-progress';
    }

    const updatedGoal = await goal.save();
    const linkedSessions = await StudySession.find({ user: req.user.id, goal: updatedGoal._id });
    const [enrichedGoal] = buildGoalInsights([updatedGoal], linkedSessions);

    res.status(200).json({
        success: true,
        data: enrichedGoal,
    });
};

// @desc    Delete goal
// @route   DELETE /api/goals/:id
// @access  Private
const deleteGoal = async (req, res, next) => {
    const goal = await StudyGoal.findById(req.params.id);

    if (!goal) {
        res.status(404);
        return next(new Error('Goal not found'));
    }

    if (goal.user.toString() !== req.user.id) {
        res.status(401);
        return next(new Error('User not authorized'));
    }

    await goal.deleteOne();
    res.status(200).json({
        success: true,
        data: { id: req.params.id },
    });
};

module.exports = {
    getGoals,
    createGoal,
    updateGoal,
    deleteGoal,
};
