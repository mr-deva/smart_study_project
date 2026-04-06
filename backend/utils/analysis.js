const calculateStreak = (lastStudyDate, currentStreak) => {
    if (!lastStudyDate) return 1;

    const today = new Date();
    const lastDate = new Date(lastStudyDate);

    // Calculate difference in days
    const diffTime = Math.abs(today - lastDate);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
        return currentStreak + 1;
    } else if (diffDays === 0) {
        return currentStreak;
    } else {
        return 1;
    }
};

const calculateHabitScore = (sessions, user) => {
    // Simple logic: weighted average of consistency and streak
    // (Days studied in last 7 days / 7) * 70 + (Streak factor) * 30

    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);

    const relevantSessions = sessions.filter(s => new Date(s.date) >= last7Days);
    const uniqueDaysStudied = new Set(relevantSessions.map(s => new Date(s.date).toDateString())).size;

    const consistencyScore = (uniqueDaysStudied / 7) * 70;
    const streakFactor = Math.min(user.streak.current / 10, 1) * 30; // Max streak bonus at 10 days

    return Math.round(consistencyScore + streakFactor);
};

module.exports = { calculateStreak, calculateHabitScore };
