const PRIORITY_WEIGHT = {
    high: 3,
    medium: 2,
    low: 1,
};

const RISK_WEIGHT = {
    behind: 4,
    'at-risk': 3,
    'on-track': 2,
    ahead: 1,
};

const roundNumber = (value, digits = 1) => {
    const numeric = Number(value) || 0;
    const factor = 10 ** digits;

    return Math.round(numeric * factor) / factor;
};

const clampNumber = (value, min, max) => Math.min(max, Math.max(min, value));

const startOfDay = (value = new Date()) => {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return date;
};

const endOfDay = (value = new Date()) => {
    const date = new Date(value);
    date.setHours(23, 59, 59, 999);
    return date;
};

const getDaysUntil = (value, now = new Date()) => {
    if (!value) {
        return null;
    }

    const target = startOfDay(value);
    const today = startOfDay(now);

    return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const getDaysBetween = (start, end) => {
    if (!start || !end) {
        return 0;
    }

    return Math.max(0, Math.round((startOfDay(end).getTime() - startOfDay(start).getTime()) / (1000 * 60 * 60 * 24)));
};

const getExamPhase = (daysLeft) => {
    if (daysLeft !== null && daysLeft <= 7) {
        return 'final-revision';
    }

    if (daysLeft !== null && daysLeft <= 21) {
        return 'consolidation';
    }

    return 'coverage';
};

const minutesFromSession = (session, now = Date.now()) => {
    if (!session) {
        return 0;
    }

    if (Number.isFinite(Number(session.duration)) && Number(session.duration) > 0) {
        return Number(session.duration);
    }

    const accumulatedSeconds = Number(session.accumulatedSeconds || 0);

    if (session.status === 'active' && session.lastResumedAt) {
        const activeSeconds = Math.max(0, Math.floor((new Date(now).getTime() - new Date(session.lastResumedAt).getTime()) / 1000));
        return Math.round((accumulatedSeconds + activeSeconds) / 60);
    }

    return Math.round(accumulatedSeconds / 60);
};

const sentenceSplit = (text = '') => {
    return text
        .replace(/\r/g, '\n')
        .split(/[\n.!?]+/)
        .map((line) => line.trim())
        .filter((line) => line.length > 20);
};

const uniqueItems = (values = []) => {
    const seen = new Set();

    return values.filter((value) => {
        const normalized = String(value).trim().toLowerCase();

        if (!normalized || seen.has(normalized)) {
            return false;
        }

        seen.add(normalized);
        return true;
    });
};

const takeKeywordsFromText = (text = '') => {
    const words = text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length >= 5 && !['about', 'which', 'their', 'there', 'these', 'those', 'because', 'where', 'while', 'after', 'before', 'could', 'should', 'would'].includes(word));

    return uniqueItems(words).slice(0, 12);
};

const buildLessonTimetable = ({ subject, topics = [], keyPoints = [] }) => {
    const focusTopics = topics.slice(0, 4);
    const fallbackTopic = subject || 'this lesson';
    const objectiveSource = [...focusTopics, ...keyPoints.slice(0, 4)];

    const slots = [
        {
            dayLabel: 'Day 1',
            title: 'Scan and map the lesson',
            durationMinutes: 25,
            objective: `Read the full lesson once and mark the big ideas in ${focusTopics[0] || fallbackTopic}.`,
        },
        {
            dayLabel: 'Day 2',
            title: 'Learn the core concepts',
            durationMinutes: 45,
            objective: `Break down ${focusTopics.slice(0, 2).join(' and ') || fallbackTopic} into simple notes and examples.`,
        },
        {
            dayLabel: 'Day 3',
            title: 'Important questions practice',
            durationMinutes: 35,
            objective: `Answer key questions from ${focusTopics[2] || fallbackTopic} without looking at the PDF.`,
        },
        {
            dayLabel: 'Day 4',
            title: 'Revision and recall',
            durationMinutes: 20,
            objective: `Review ${objectiveSource[0] || fallbackTopic} and write a one-page recall sheet from memory.`,
        },
    ];

    return slots.map((slot) => ({
        ...slot,
        objective: slot.objective.replace(/\s+/g, ' ').trim(),
    }));
};

const createDefaultMilestones = ({ topic, targetHours, deadline }) => {
    const totalHours = Math.max(1, Number(targetHours) || 1);
    const daysLeft = Math.max(0, getDaysUntil(deadline));
    const milestoneCount = totalHours >= 18 ? 4 : totalHours >= 8 ? 3 : 2;
    const chunkHours = totalHours / milestoneCount;

    return Array.from({ length: milestoneCount }, (_, index) => {
        const milestoneTargetDate = new Date(deadline || Date.now());
        const daysOffset = Math.max(0, Math.round(((milestoneCount - index - 1) / milestoneCount) * daysLeft));
        milestoneTargetDate.setDate(milestoneTargetDate.getDate() - daysOffset);

        return {
            title: `${topic || 'Study target'} - milestone ${index + 1}`,
            targetHours: roundNumber(chunkHours, 1),
            completedHours: 0,
            targetDate: milestoneTargetDate,
            status: 'pending',
        };
    });
};

const normalizeMilestones = (goal) => {
    const milestones = Array.isArray(goal?.milestones) && goal.milestones.length
        ? goal.milestones
        : createDefaultMilestones(goal || {});

    return milestones.map((milestone) => {
        const targetHours = Math.max(0.5, Number(milestone.targetHours) || 0.5);
        const completedHours = Math.max(0, Number(milestone.completedHours) || 0);
        const progressPercentage = clampNumber(Math.round((completedHours / targetHours) * 100), 0, 100);

        let status = milestone.status;

        if (progressPercentage >= 100) {
            status = 'completed';
        } else if (milestone.targetDate && getDaysUntil(milestone.targetDate) < 0) {
            status = 'behind';
        } else {
            status = status || 'pending';
        }

        return {
            title: milestone.title,
            targetHours,
            completedHours: roundNumber(completedHours, 1),
            targetDate: milestone.targetDate,
            status,
            progressPercentage,
        };
    });
};

const enrichGoal = (goal, sessions = [], now = new Date()) => {
    const goalObject = goal.toObject ? goal.toObject() : goal;
    const targetHours = Math.max(0, Number(goal.targetHours) || 0);
    const linkedMinutes = sessions
        .filter((session) => String(session.goal || '') === String(goal._id || ''))
        .reduce((total, session) => total + minutesFromSession(session, now), 0);

    const completedHours = roundNumber(Math.max(Number(goal.completedHours) || 0, linkedMinutes / 60), 1);
    const progressPercentage = targetHours ? clampNumber(Math.round((completedHours / targetHours) * 100), 0, 100) : 0;
    const daysLeft = getDaysUntil(goal.deadline, now);
    const remainingHours = roundNumber(Math.max(0, targetHours - completedHours), 1);
    const totalTimelineDays = Math.max(1, getDaysBetween(goal.createdAt || now, goal.deadline || now) + 1);
    const elapsedDays = Math.max(0, totalTimelineDays - Math.max((daysLeft ?? 0) + 1, 0));
    const expectedProgress = clampNumber(Math.round((elapsedDays / totalTimelineDays) * 100), 0, 100);
    const requiredDailyHours = daysLeft === null
        ? remainingHours
        : roundNumber(remainingHours / Math.max(1, daysLeft + 1), 1);
    const priority = goal.priority || 'medium';
    const milestones = normalizeMilestones(goal);

    let derivedStatus = goal.status || 'in-progress';
    if (progressPercentage >= 100) {
        derivedStatus = 'completed';
    } else if (daysLeft !== null && daysLeft < 0) {
        derivedStatus = 'missed';
    } else {
        derivedStatus = 'in-progress';
    }

    let riskLevel = 'on-track';
    if (derivedStatus === 'completed' || progressPercentage >= expectedProgress + 10) {
        riskLevel = 'ahead';
    } else if (daysLeft !== null && daysLeft < 0) {
        riskLevel = 'behind';
    } else if ((expectedProgress - progressPercentage) > 15 || requiredDailyHours > (priority === 'high' ? 3 : 2)) {
        riskLevel = daysLeft !== null && daysLeft <= 2 ? 'behind' : 'at-risk';
    }

    const suggestedSessionMinutes = clampNumber(
        Math.ceil(((requiredDailyHours || Math.max(0.5, remainingHours)) * 60) / 5) * 5,
        25,
        90,
    );

    const nextMilestone = milestones.find((milestone) => milestone.status !== 'completed') || null;

    return {
        ...goalObject,
        completedHours,
        progressPercentage,
        remainingHours,
        daysLeft,
        expectedProgress,
        requiredDailyHours,
        riskLevel,
        priority,
        suggestedSessionMinutes,
        milestones,
        nextMilestone,
        status: derivedStatus,
    };
};

const buildGoalInsights = (goals = [], sessions = [], now = new Date()) => {
    return goals
        .map((goal) => enrichGoal(goal, sessions, now))
        .sort((left, right) => {
            if (RISK_WEIGHT[right.riskLevel] !== RISK_WEIGHT[left.riskLevel]) {
                return RISK_WEIGHT[right.riskLevel] - RISK_WEIGHT[left.riskLevel];
            }

            if (PRIORITY_WEIGHT[right.priority] !== PRIORITY_WEIGHT[left.priority]) {
                return PRIORITY_WEIGHT[right.priority] - PRIORITY_WEIGHT[left.priority];
            }

            return new Date(left.deadline || 0) - new Date(right.deadline || 0);
        });
};

const enrichExam = (exam, now = new Date()) => {
    const examObject = exam.toObject ? exam.toObject() : exam;
    const daysLeft = getDaysUntil(examObject.examDate, now);
    const subjectPlans = (examObject.subjects || []).map((subject) => {
        const subjectExamDate = subject.examDate || examObject.examDate || null;
        const subjectDaysLeft = getDaysUntil(subjectExamDate, now);
        const subjectPhase = getExamPhase(subjectDaysLeft);
        const totalChapters = Math.max(1, Number(subject.totalChapters) || 1);
        const completedChapters = Math.max(0, Number(subject.completedChapters) || 0);
        const remainingChapters = Math.max(0, totalChapters - completedChapters);
        const revisionTargetCount = Math.max(1, Number(subject.revisionTargetCount) || 3);
        const revisionCount = Math.max(0, Number(subject.revisionCount) || 0);
        const revisionRemaining = Math.max(0, revisionTargetCount - revisionCount);
        const dailyTargetChapters = subjectDaysLeft === null
            ? remainingChapters
            : roundNumber(remainingChapters / Math.max(1, subjectDaysLeft + 1), 1);
        const progressPercentage = clampNumber(Math.round((completedChapters / totalChapters) * 100), 0, 100);

        let riskLevel = 'on-track';
        if (remainingChapters === 0 && revisionRemaining === 0) {
            riskLevel = 'ahead';
        } else if (subjectDaysLeft !== null && subjectDaysLeft < 0) {
            riskLevel = 'behind';
        } else if (dailyTargetChapters > 2 || (subjectDaysLeft !== null && subjectDaysLeft <= 5 && revisionRemaining > 1)) {
            riskLevel = subjectDaysLeft !== null && subjectDaysLeft <= 2 ? 'behind' : 'at-risk';
        }

        return {
            ...subject,
            examDate: subjectExamDate,
            daysLeft: subjectDaysLeft,
            phase: subjectPhase,
            progressPercentage,
            remainingChapters,
            revisionTargetCount,
            revisionRemaining,
            dailyTargetChapters,
            riskLevel,
        };
    });

    const totalChapters = subjectPlans.reduce((total, subject) => total + subject.totalChapters, 0);
    const totalCompletedChapters = subjectPlans.reduce((total, subject) => total + subject.completedChapters, 0);
    const totalRemainingChapters = subjectPlans.reduce((total, subject) => total + subject.remainingChapters, 0);
    const dailyTargetChapters = roundNumber(
        subjectPlans.reduce((total, subject) => total + (Number(subject.dailyTargetChapters) || 0), 0),
        1,
    );
    const progressPercentage = totalChapters
        ? clampNumber(Math.round((totalCompletedChapters / totalChapters) * 100), 0, 100)
        : 0;
    const phase = getExamPhase(daysLeft);

    let riskLevel = 'on-track';
    if (progressPercentage >= 100 && subjectPlans.every((subject) => subject.revisionRemaining === 0)) {
        riskLevel = 'ahead';
    } else if (daysLeft !== null && daysLeft < 0 && totalRemainingChapters > 0) {
        riskLevel = 'behind';
    } else if (subjectPlans.some((subject) => subject.riskLevel === 'behind')) {
        riskLevel = 'behind';
    } else if (subjectPlans.some((subject) => subject.riskLevel === 'at-risk')) {
        riskLevel = 'at-risk';
    }

    const todayMustDo = subjectPlans
        .filter((subject) => subject.remainingChapters > 0 || subject.revisionRemaining > 0)
        .sort((left, right) => {
            if (RISK_WEIGHT[right.riskLevel] !== RISK_WEIGHT[left.riskLevel]) {
                return RISK_WEIGHT[right.riskLevel] - RISK_WEIGHT[left.riskLevel];
            }

            if ((left.daysLeft ?? Number.MAX_SAFE_INTEGER) !== (right.daysLeft ?? Number.MAX_SAFE_INTEGER)) {
                return (left.daysLeft ?? Number.MAX_SAFE_INTEGER) - (right.daysLeft ?? Number.MAX_SAFE_INTEGER);
            }

            return right.remainingChapters - left.remainingChapters;
        })
        .slice(0, 3)
        .map((subject) => ({
            subjectId: subject._id,
            subject: subject.name,
            examDate: subject.examDate,
            daysLeft: subject.daysLeft,
            chaptersToday: Math.max(1, Math.ceil(subject.dailyTargetChapters || 1)),
            revisionToday: subject.phase !== 'coverage' && subject.revisionRemaining > 0 ? 1 : 0,
            riskLevel: subject.riskLevel,
        }));

    return {
        ...examObject,
        daysLeft,
        phase,
        progressPercentage,
        totalRemainingChapters,
        dailyTargetChapters,
        riskLevel,
        subjectPlans,
        todayMustDo,
    };
};

const buildExamInsights = (exams = [], now = new Date()) => {
    return exams
        .map((exam) => enrichExam(exam, now))
        .sort((left, right) => new Date(left.examDate || 0) - new Date(right.examDate || 0));
};

const getBestHour = (sessions = []) => {
    const hourMap = {};

    sessions.forEach((session) => {
        const sourceTime = session.startTime || session.date || session.createdAt;
        if (!sourceTime) {
            return;
        }

        const hour = new Date(sourceTime).getHours();
        hourMap[hour] = (hourMap[hour] || 0) + minutesFromSession(session);
    });

    const bestHour = Object.entries(hourMap).sort(([, left], [, right]) => right - left)[0]?.[0];

    return bestHour === undefined ? null : Number(bestHour);
};

const buildSubjectInsights = (goals = [], sessions = [], now = new Date()) => {
    const subjectMinutes = {};

    sessions.forEach((session) => {
        if (!session.subject) {
            return;
        }

        subjectMinutes[session.subject] = (subjectMinutes[session.subject] || 0) + minutesFromSession(session, now);
    });

    const goalSubjects = uniqueItems(goals.map((goal) => goal.subject).filter(Boolean));
    const allSubjects = uniqueItems([...goalSubjects, ...Object.keys(subjectMinutes)]);

    const distribution = allSubjects
        .map((subject) => ({
            subject,
            minutes: subjectMinutes[subject] || 0,
        }))
        .sort((left, right) => right.minutes - left.minutes);

    const strongestSubject = distribution[0] || null;
    const neglectedSubjects = distribution
        .filter((entry) => goalSubjects.includes(entry.subject) && entry.minutes < 90)
        .slice(0, 3);

    const bestHour = getBestHour(sessions);
    const bestWindowLabel = bestHour === null
        ? null
        : `${String(bestHour).padStart(2, '0')}:00 - ${String((bestHour + 1) % 24).padStart(2, '0')}:00`;

    return {
        strongestSubject,
        neglectedSubjects,
        bestHour,
        bestWindowLabel,
        distribution,
    };
};

const getPreferredStart = (preferences = {}, sessions = [], now = new Date()) => {
    const preferredTime = preferences?.preferredTime || 'evening';
    const preferredHourByTime = {
        morning: 8,
        evening: 17,
        night: 20,
    };

    const bestHour = getBestHour(sessions);
    const suggestedHour = bestHour ?? preferredHourByTime[preferredTime] ?? 17;
    const proposed = new Date(now);
    proposed.setSeconds(0, 0);

    if (proposed.getHours() < suggestedHour) {
        proposed.setHours(suggestedHour, 0, 0, 0);
    } else {
        const nextMinutes = Math.ceil(proposed.getMinutes() / 15) * 15;
        proposed.setMinutes(nextMinutes === 60 ? 0 : nextMinutes, 0, 0);
        if (nextMinutes === 60) {
            proposed.setHours(proposed.getHours() + 1, 0, 0, 0);
        }
    }

    return proposed;
};

const generateAdaptivePlan = ({ goals = [], exams = [], sessions = [], preferences = {}, now = new Date() }) => {
    const goalInsights = buildGoalInsights(goals, sessions, now);
    const examInsights = buildExamInsights(exams, now);
    const todaysSessions = sessions.filter((session) => {
        const sessionDate = session.date || session.startTime || session.createdAt;
        return sessionDate && new Date(sessionDate) >= startOfDay(now) && new Date(sessionDate) <= endOfDay(now);
    });
    const studiedMinutesToday = todaysSessions.reduce((total, session) => total + minutesFromSession(session, now), 0);
    const dailyTargetMinutes = Math.max(60, (Number(preferences?.dailyStudyHours) || 4) * 60);
    const availableMinutes = Math.max(0, dailyTargetMinutes - studiedMinutesToday);
    const activeSession = sessions.find((session) => session.status === 'active' || session.status === 'paused') || null;
    const tasks = [];

    if (activeSession) {
        tasks.push({
            type: activeSession.status === 'paused' ? 'resume' : 'active',
            score: 100,
            subject: activeSession.subject,
            title: activeSession.goal?.topic || activeSession.subject,
            duration: Math.max(25, Number(activeSession.targetDuration) || 30),
            goalId: activeSession.goal?._id || activeSession.goal || null,
            reason: activeSession.status === 'paused'
                ? 'Resume the study block you already started.'
                : 'Finish the session you have in progress before opening a new focus block.',
        });
    }

    goalInsights
        .filter((goal) => goal.status !== 'completed')
        .slice(0, 5)
        .forEach((goal) => {
            tasks.push({
                type: 'goal',
                score: (RISK_WEIGHT[goal.riskLevel] * 10) + (PRIORITY_WEIGHT[goal.priority] * 4) + Math.max(0, 7 - Math.max(goal.daysLeft ?? 7, 0)),
                subject: goal.subject,
                title: goal.topic,
                duration: goal.suggestedSessionMinutes,
                goalId: goal._id,
                reason: goal.riskLevel === 'ahead'
                    ? 'Keep momentum while this topic is already moving well.'
                    : goal.riskLevel === 'on-track'
                        ? 'A short block keeps this goal comfortably on schedule.'
                        : `This goal needs ${goal.requiredDailyHours}h per day to land on time.`,
                urgency: goal.riskLevel,
            });
        });

    examInsights
        .slice(0, 2)
        .forEach((exam) => {
            exam.todayMustDo.forEach((subjectPlan) => {
                tasks.push({
                    type: 'exam',
                    score: (RISK_WEIGHT[subjectPlan.riskLevel] * 10) + Math.max(0, 10 - Math.max(subjectPlan.daysLeft ?? exam.daysLeft ?? 10, 0)),
                    subject: subjectPlan.subject,
                    title: `${exam.name} preparation`,
                    duration: clampNumber(subjectPlan.chaptersToday * 25, 25, 75),
                    examId: exam._id,
                    reason: subjectPlan.revisionToday
                        ? `Complete ${subjectPlan.chaptersToday} chapter(s) and one revision pass for ${exam.name}.`
                        : `Cover ${subjectPlan.chaptersToday} chapter(s) today to stay on pace for ${exam.name}.`,
                    urgency: subjectPlan.riskLevel,
                });
            });
        });

    const selectedTasks = [];
    const seenSignatures = new Set();
    let remainingMinutes = availableMinutes;

    tasks
        .sort((left, right) => right.score - left.score)
        .forEach((task) => {
            if (remainingMinutes < 25) {
                return;
            }

            const signature = `${task.type}:${task.goalId || task.examId || task.subject}`;
            if (seenSignatures.has(signature)) {
                return;
            }

            seenSignatures.add(signature);
            const duration = clampNumber(Math.min(task.duration, remainingMinutes), 25, 90);
            selectedTasks.push({ ...task, duration });
            remainingMinutes -= duration;

            if (remainingMinutes >= 10) {
                remainingMinutes -= 10;
            }
        });

    const planStart = getPreferredStart(preferences, sessions, now);
    const blocks = [];
    let cursor = new Date(planStart);

    selectedTasks.forEach((task) => {
        const startTime = new Date(cursor);
        const endTime = new Date(cursor.getTime() + task.duration * 60000);

        blocks.push({
            ...task,
            startTime,
            endTime,
        });

        cursor = new Date(endTime.getTime() + 10 * 60000);
    });

    return {
        targetMinutes: dailyTargetMinutes,
        studiedMinutes: studiedMinutesToday,
        availableMinutes,
        remainingMinutes,
        blocks,
    };
};

const buildWeeklyTrend = (sessions = [], now = new Date()) => {
    return Array.from({ length: 7 }, (_, index) => {
        const date = startOfDay(new Date(now.getTime() - (6 - index) * 24 * 60 * 60 * 1000));
        const label = date.toLocaleDateString('en-IN', { weekday: 'short' });
        const minutes = sessions
            .filter((session) => {
                const sessionDate = session.date || session.startTime || session.createdAt;
                return sessionDate && startOfDay(sessionDate).getTime() === date.getTime();
            })
            .reduce((total, session) => total + minutesFromSession(session, now), 0);

        return { label, minutes };
    });
};

const buildNoteStudyKit = ({ subject, text, importantTopics = [], keywords = [] }) => {
    const cleanedText = String(text || '').replace(/\s+/g, ' ').trim();
    const sentences = sentenceSplit(cleanedText);
    const derivedKeywords = uniqueItems([...(keywords || []), ...takeKeywordsFromText(cleanedText)]).slice(0, 8);
    const topics = uniqueItems([...(importantTopics || []), ...derivedKeywords]).slice(0, 6);
    const summary = sentences.slice(0, 2).join('. ') || cleanedText.slice(0, 280) || `Review your ${subject || 'study'} notes.`;
    const keyPoints = uniqueItems([
        ...topics.map((topic) => `${topic} is a key revision area for ${subject || 'this subject'}.`),
        ...sentences.slice(0, 6),
    ]).slice(0, 6);

    const flashcards = keyPoints.slice(0, 5).map((point, index) => ({
        question: topics[index]
            ? `What should you remember about ${topics[index]}?`
            : `What is one key idea from your ${subject || 'study'} notes?`,
        answer: point,
    }));

    const quizQuestions = flashcards.slice(0, 4).map((card, index) => {
        const distractors = uniqueItems(
            keyPoints
                .filter((point) => point !== card.answer)
                .slice(0, 3),
        );
        const options = uniqueItems([card.answer, ...distractors]).slice(0, 4);

        return {
            question: `Quick check ${index + 1}: ${card.question}`,
            options,
            answer: card.answer,
        };
    });

    const examQuestions = topics.slice(0, 4).map((topic) => `Explain ${topic} in your own words and connect it to a recent example.`);
    const importantQuestions = uniqueItems([
        ...topics.map((topic) => `What are the most important ideas, formulas, or steps inside ${topic}?`),
        ...topics.slice(0, 3).map((topic) => `Why is ${topic} important, and where would a teacher likely ask it in an exam?`),
        ...topics.slice(0, 2).map((topic) => `Write a short answer question and a long answer question for ${topic}.`),
    ]).slice(0, 6);
    const actionItems = uniqueItems([
        topics[0] ? `Review ${topics[0]} for 20 focused minutes.` : '',
        topics[1] ? `Teach ${topics[1]} aloud without looking at the note.` : '',
        topics[2] ? `Create one past-paper style answer for ${topics[2]}.` : '',
        `Use these notes to prepare one 45-minute revision block for ${subject || 'this subject'}.`,
    ]).slice(0, 4);
    const lessonTimetable = buildLessonTimetable({ subject, topics, keyPoints });
    const studyPlan = lessonTimetable.map((slot) => `${slot.title}: ${slot.objective}`).join(' ');

    return {
        summary,
        keyPoints,
        flashcards,
        quizQuestions,
        examQuestions,
        importantQuestions,
        actionItems,
        lessonTimetable,
        studyPlan,
        keywords: derivedKeywords,
        importantTopics: topics,
    };
};

module.exports = {
    buildExamInsights,
    buildGoalInsights,
    buildNoteStudyKit,
    buildSubjectInsights,
    buildWeeklyTrend,
    createDefaultMilestones,
    endOfDay,
    enrichExam,
    enrichGoal,
    generateAdaptivePlan,
    getDaysUntil,
    minutesFromSession,
    normalizeMilestones,
    roundNumber,
    startOfDay,
};
