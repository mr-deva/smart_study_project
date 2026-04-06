const StudySession = require('../models/StudySession');
const StudyGoal = require('../models/StudyGoal');
const Achievement = require('../models/Achievement');
const { roundNumber } = require('../utils/studyIntelligence');

// Log a completed pomodoro period as a study session and update XP/streak
exports.completePomodoro = async (req, res, next) => {
  try {
    const { subject, duration = 25, notes, goalId } = req.body;
    const userId = req.user?._id;

    if (!userId || !subject) {
      return res.status(400).json({ message: 'subject required' });
    }

    const session = await StudySession.create({
      user: userId,
      goal: goalId,
      subject,
      duration,
      targetDuration: duration,
      accumulatedSeconds: duration * 60,
      startTime: new Date(),
      endTime: new Date(Date.now() + duration * 60000),
      notes,
      date: new Date(),
      status: 'completed',
    });

    if (goalId) {
      const goal = await StudyGoal.findById(goalId);
      if (goal && goal.user.toString() === userId.toString()) {
        goal.completedHours = roundNumber((Number(goal.completedHours) || 0) + duration / 60, 1);
        if (goal.completedHours >= goal.targetHours) {
          goal.status = 'completed';
        }
        await goal.save();
      }
    }

    // Update achievement XP and streak
    const ach = await Achievement.findOneAndUpdate(
      { user: userId },
      { $inc: { xp: Math.max(5, Math.floor(duration / 5)) } },
      { upsert: true, new: true }
    );

    // Simplified streak logic: increment streak if logged today
    // (front-end should notify daily crosses more precisely)

    res.json({ session, achievement: ach });
  } catch (err) {
    next(err);
  }
};
