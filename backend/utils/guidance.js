/**
 * Simple Rule-Based AI Guidance Logic Layer
 * -----------------------------------------
 * This module encapsulates the logic for generating intelligent, context-aware 
 * motivational advice and adjustments based on user's study behavior.
 * 
 * Modular Design: This logic is intentionally kept separate so it can be 
 * easily replaced with a real Large Language Model (LLM) API (like OpenAI or Gemini)
 * in the future without changing the rest of the application.
 */

const generateGuidance = (stats, userPreferences) => {
    const guidance = [];

    // 1. Consistency & Streak Check
    // Logic: Encourage users when they have a streak, or warn them if they drop below a threshold.
    if (stats.weeklyConsistency < 50) {
        guidance.push({
            type: 'warning',
            message: "Your consistency has dropped below 50% this week. Don't lose momentum! Try to dedicate at least 30 minutes today to stay on track.",
        });
    } else if (stats.streak > 3) {
        guidance.push({
            type: 'success',
            message: `Amazing work! You're on a ${stats.streak}-day streak. Consistency is the key to mastery!`,
        });
    }

    // 2. Overstudy & Burnout Prevention
    // Logic: Detect if study time exceeds 150% of the daily target to suggest healthy breaks.
    if (stats.dailyHours > userPreferences.dailyStudyHours * 1.5) {
        guidance.push({
            type: 'tip',
            message: "You've studied significantly more than your target today. Research shows that frequent breaks improve long-term retention. Take 15 minutes to rest.",
        });
    }

    // 3. Goal Adjustment & Deadline Urgency
    // Logic: Check if goals are missed or if deadlines are approaching within the next 48 hours.
    if (stats.missedGoalsCount > 0) {
        guidance.push({
            type: 'adjustment',
            message: "It looks like some goals were missed recently. Consider breaking your topics into smaller, 25-minute Pomodoro sessions to make them more manageable.",
        });
    }

    // New: Deadline Urgency Check (Logic triggered from controller)
    if (stats.approachingDeadlinesCount > 0) {
        guidance.push({
            type: 'warning',
            message: `You have ${stats.approachingDeadlinesCount} goal(s) reaching their deadline in the next 2 days. Prioritize these subjects today!`,
        });
    }

    // Default motivational advice if nothing specific is triggered
    if (guidance.length === 0) {
        guidance.push({
            type: 'info',
            message: "Every small step counts. 'The secret of getting ahead is getting started.' - Mark Twain",
        });
    }

    return guidance;
};

module.exports = { generateGuidance };
