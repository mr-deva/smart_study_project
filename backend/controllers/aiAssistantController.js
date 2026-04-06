const StudySession = require('../models/StudySession');
const StudyGoal = require('../models/StudyGoal');

// Provide simple AI-driven suggestions based on analytics
exports.suggestions = async (req, res, next) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ message: 'userId required' });

    // Gather sessions and goals
    const sessions = await StudySession.find({ user: userId });
    const goals = await StudyGoal.find({ user: userId });

    // Determine weak subjects (least time spent among goal subjects)
    const subjectTotals = {};
    sessions.forEach(s => { subjectTotals[s.subject] = (subjectTotals[s.subject] || 0) + s.duration; });

    const goalSubjects = goals.map(g => g.subject || g.title).filter(Boolean);
    const subjectAnalysis = goalSubjects.map(sub => ({ subject: sub, minutes: subjectTotals[sub] || 0 }));
    subjectAnalysis.sort((a,b)=>a.minutes - b.minutes);

    const weakSubjects = subjectAnalysis.slice(0,3).map(s=>s.subject);

    // Missed goals simple heuristic
    const missedGoals = goals.filter(g => g.progress && g.progress < 0.8).slice(0,5);

    // Daily patterns
    const byHour = {};
    sessions.forEach(s => {
      const hr = new Date(s.startTime || s.date).getHours();
      byHour[hr] = (byHour[hr] || 0) + s.duration;
    });
    const productiveHour = Object.keys(byHour).reduce((a,b)=> byHour[a] > byHour[b] ? a : b, Object.keys(byHour)[0] || 0);

    const suggestions = [];
    if (weakSubjects.length) suggestions.push({ type: 'Focus', message: `Consider prioritizing ${weakSubjects.join(', ')} this week.` });
    if (missedGoals.length) suggestions.push({ type: 'Goals', message: `You have ${missedGoals.length} goals behind schedule. Break them into smaller sessions.` });
    suggestions.push({ type: 'Schedule', message: `Your most productive hour appears to be around ${productiveHour}:00. Schedule deep work then.` });

    res.json({ weakSubjects, missedGoals, productiveHour, suggestions });
  } catch (err) {
    next(err);
  }
};
