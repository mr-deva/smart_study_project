const StudySession = require('../models/StudySession');
const StudyGoal = require('../models/StudyGoal');
const Exam = require('../models/Exam');
const Note = require('../models/Note');
const { generateGuidance } = require('../utils/guidance');
const {
    buildExamInsights,
    buildGoalInsights,
    buildSubjectInsights,
    buildWeeklyTrend,
    generateAdaptivePlan,
    minutesFromSession,
    startOfDay,
} = require('../utils/studyIntelligence');

// @desc    Get progress analytics and guidance
// @route   GET /api/analytics
// @access  Private
const getAnalytics = async (req, res) => {
    try {
        const [sessions, goals, exams, notes] = await Promise.all([
            StudySession.find({ user: req.user.id }).populate('goal'),
            StudyGoal.find({ user: req.user.id }),
            Exam.find({ user: req.user.id }),
            Note.find({ user: req.user.id }),
        ]);

        const totalMinutes = sessions.reduce((total, session) => total + minutesFromSession(session), 0);
        const totalHours = (totalMinutes / 60).toFixed(2);

        const subjectStats = {};
        sessions.forEach((session) => {
            if (!session.subject) {
                return;
            }

            subjectStats[session.subject] = (subjectStats[session.subject] || 0) + minutesFromSession(session);
        });

        const goalInsights = buildGoalInsights(goals, sessions);
        const examInsights = buildExamInsights(exams);
        const subjectInsights = buildSubjectInsights(goalInsights, sessions);
        const studyPlan = generateAdaptivePlan({
            goals,
            exams,
            sessions,
            preferences: req.user.preferences,
        });
        const weeklyTrend = buildWeeklyTrend(sessions);

        const goalStats = {
            total: goalInsights.length,
            completed: goalInsights.filter((goal) => goal.status === 'completed').length,
            inProgress: goalInsights.filter((goal) => goal.status === 'in-progress').length,
            atRisk: goalInsights.filter((goal) => goal.riskLevel === 'at-risk').length,
            behind: goalInsights.filter((goal) => goal.riskLevel === 'behind').length,
        };

        const last7Days = new Date();
        last7Days.setDate(last7Days.getDate() - 7);
        const weeklySessions = sessions.filter((session) => new Date(session.date || session.startTime || session.createdAt) >= last7Days);
        const uniqueDaysStudied = new Set(
            weeklySessions.map((session) => new Date(session.date || session.startTime || session.createdAt).toDateString()),
        ).size;
        const weeklyConsistency = (uniqueDaysStudied / 7) * 100;

        const todayStart = startOfDay(new Date());
        const dailyMinutes = sessions
            .filter((session) => {
                const sessionDate = session.date || session.startTime || session.createdAt;
                return sessionDate && new Date(sessionDate) >= todayStart;
            })
            .reduce((total, session) => total + minutesFromSession(session), 0);

        const approachingDeadlinesCount = goalInsights.filter(
            (goal) => goal.status === 'in-progress' && goal.daysLeft !== null && goal.daysLeft >= 0 && goal.daysLeft <= 2,
        ).length;

        const examAlerts = examInsights
            .filter((exam) => exam.riskLevel === 'at-risk' || exam.riskLevel === 'behind' || ((exam.daysLeft ?? 99) <= 7))
            .slice(0, 4)
            .map((exam) => ({
                examId: exam._id,
                type: exam.riskLevel,
                message: exam.daysLeft !== null && exam.daysLeft <= 7
                    ? `${exam.name} is ${exam.daysLeft} day(s) away. Prioritize ${exam.todayMustDo.map((item) => item.subject).join(', ')}.`
                    : `${exam.name} needs ${exam.dailyTargetChapters} chapter(s) per day to stay on pace.`,
            }));

        const baseGuidance = generateGuidance(
            {
                weeklyConsistency,
                streak: req.user.streak.current,
                dailyHours: dailyMinutes / 60,
                missedGoalsCount: goalInsights.filter((goal) => goal.status === 'missed').length,
                approachingDeadlinesCount,
            },
            req.user.preferences,
        );

        const additionalGuidance = [];
        const topRiskGoal = goalInsights.find((goal) => goal.riskLevel === 'behind' || goal.riskLevel === 'at-risk');
        if (topRiskGoal) {
            additionalGuidance.push({
                type: topRiskGoal.riskLevel === 'behind' ? 'warning' : 'tip',
                message: `${topRiskGoal.subject}: ${topRiskGoal.topic} needs about ${topRiskGoal.requiredDailyHours}h per day to stay on track.`,
            });
        }

        if (subjectInsights.neglectedSubjects.length) {
            additionalGuidance.push({
                type: 'adjustment',
                message: `Under-focused subjects: ${subjectInsights.neglectedSubjects.map((subject) => subject.subject).join(', ')}. Add one short block for each this week.`,
            });
        }

        if (subjectInsights.bestWindowLabel) {
            additionalGuidance.push({
                type: 'success',
                message: `Your strongest focus window looks like ${subjectInsights.bestWindowLabel}. Use that slot for difficult work.`,
            });
        }

        examAlerts.slice(0, 2).forEach((alert) => {
            additionalGuidance.push({
                type: alert.type === 'behind' ? 'warning' : 'tip',
                message: alert.message,
            });
        });

        const guidance = [...baseGuidance, ...additionalGuidance].slice(0, 6);

        const noteInsights = {
            total: notes.length,
            revisionReadySubjects: [...new Set(notes.map((note) => note.subject).filter(Boolean))].slice(0, 6),
            flashcardCount: notes.reduce((total, note) => total + ((note.flashcards || []).length), 0),
            quizCount: notes.reduce((total, note) => total + ((note.quizQuestions || []).length), 0),
        };

        const forecast = goalInsights.slice(0, 4).map((goal) => ({
            goalId: goal._id,
            subject: goal.subject,
            topic: goal.topic,
            riskLevel: goal.riskLevel,
            daysLeft: goal.daysLeft,
            projectedOutcome: goal.riskLevel === 'ahead'
                ? 'Ahead of schedule'
                : goal.riskLevel === 'on-track'
                    ? 'On pace'
                    : goal.riskLevel === 'at-risk'
                        ? 'Needs daily protection'
                        : 'Deadline likely to slip',
        }));

        res.status(200).json({
            success: true,
            data: {
                totalHours,
                totalMinutes,
                subjectStats,
                goalStats,
                consistency: {
                    weeklyPercentage: weeklyConsistency.toFixed(2),
                    streak: req.user.streak.current,
                    habitScore: req.user.habitScore,
                },
                guidance,
                studyPlan,
                goalInsights,
                subjectInsights,
                examInsights,
                examAlerts,
                noteInsights,
                weeklyTrend,
                forecast,
            },
        });
    } catch (error) {
        res.status(500);
        throw new Error('Analytics processing failed');
    }
};

module.exports = { getAnalytics };
