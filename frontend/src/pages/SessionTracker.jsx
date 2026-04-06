import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    CheckCircle2,
    Clock3,
    Loader2,
    Pause,
    PencilLine,
    Play,
    Repeat,
    RotateCcw,
    Sparkles,
    Square,
    Target,
    Timer,
    X,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { ASSET_BASE_URL, goalService, noteService, pomodoroService, sessionService } from '../services/api';
import { useLanguage } from '../hooks/useLanguage';
import {
    clampPercentage,
    formatClockTime,
    formatDate,
    formatMinutes,
    formatPomodoroTime,
    formatRiskLabel,
    formatTime,
} from '../utils/formatters';

const emptyManual = { subject: '', goalId: '', duration: '', notes: '', outcome: 'completed', nextAction: '', energyLevel: '3' };
const emptyReview = { notes: '', outcome: 'completed', nextAction: '', energyLevel: '3' };
const riskWeight = { behind: 4, 'at-risk': 3, 'on-track': 2, ahead: 1 };

const getTrackedSeconds = (session) => {
    if (!session) return 0;
    const accumulated = Number(session.accumulatedSeconds || 0);
    if (session.status === 'active' && session.lastResumedAt) {
        return accumulated + Math.max(0, Math.floor((Date.now() - new Date(session.lastResumedAt).getTime()) / 1000));
    }
    if (Number(session.duration) > 0) return Number(session.duration) * 60;
    return accumulated;
};

const getDurationMinutes = (session) => {
    if (Number(session?.duration) > 0) return Number(session.duration);
    return Math.round(getTrackedSeconds(session) / 60);
};

const SessionTracker = () => {
    const { t } = useLanguage();
    const [searchParams, setSearchParams] = useSearchParams();
    const timerRef = useRef(null);
    const pomodoroRef = useRef(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [sessions, setSessions] = useState([]);
    const [goals, setGoals] = useState([]);
    const [activeSession, setActiveSession] = useState(null);
    const [selectedGoalId, setSelectedGoalId] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    const [targetMinutes, setTargetMinutes] = useState('');
    const [elapsedTime, setElapsedTime] = useState(0);
    const [subjectNotes, setSubjectNotes] = useState([]);

    const [pomodoroMode, setPomodoroMode] = useState('focus');
    const [pomodoroRunning, setPomodoroRunning] = useState(false);
    const [pomodoroRemaining, setPomodoroRemaining] = useState(25 * 60);

    const [manualEntryOpen, setManualEntryOpen] = useState(false);
    const [manualEntry, setManualEntry] = useState(emptyManual);
    const [savingManualEntry, setSavingManualEntry] = useState(false);

    const [reviewOpen, setReviewOpen] = useState(false);
    const [reviewMode, setReviewMode] = useState('edit');
    const [reviewSession, setReviewSession] = useState(null);
    const [reviewForm, setReviewForm] = useState(emptyReview);
    const [savingReview, setSavingReview] = useState(false);

    const sortedGoals = useMemo(
        () => [...goals].sort((a, b) => ((riskWeight[b.riskLevel] || 0) - (riskWeight[a.riskLevel] || 0)) || (new Date(a.deadline) - new Date(b.deadline))),
        [goals],
    );
    const currentGoal = useMemo(() => sortedGoals.find((goal) => goal._id === selectedGoalId) || null, [selectedGoalId, sortedGoals]);
    const currentStudySubject = activeSession?.subject || selectedSubject;

    const startTimer = useCallback(() => {
        clearInterval(timerRef.current);
        timerRef.current = setInterval(() => setElapsedTime((value) => value + 1), 1000);
    }, []);
    const stopTimer = useCallback(() => clearInterval(timerRef.current), []);

    const applyQueryDefaults = useCallback((goalData) => {
        const goalId = searchParams.get('goalId');
        const subject = searchParams.get('subject');
        const duration = searchParams.get('duration');
        if (goalId) {
            const linkedGoal = goalData.find((goal) => goal._id === goalId);
            if (linkedGoal) {
                setSelectedGoalId(goalId);
                setSelectedSubject(linkedGoal.subject);
            }
        } else if (subject) {
            setSelectedSubject(subject);
        }
        if (duration) setTargetMinutes(duration);
    }, [searchParams]);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const [sessionData, goalData] = await Promise.all([sessionService.getSessions(), goalService.getGoals()]);
            const nextSessions = Array.isArray(sessionData) ? sessionData : [];
            const nextGoals = Array.isArray(goalData) ? goalData : [];
            const openSession = nextSessions.find((session) => session.status === 'active') || nextSessions.find((session) => session.status === 'paused') || null;

            setSessions(nextSessions);
            setGoals(nextGoals);
            setActiveSession(openSession);

            if (openSession) {
                setSelectedGoalId(openSession.goal?._id || openSession.goal || '');
                setSelectedSubject(openSession.subject);
                setTargetMinutes(openSession.targetDuration ? String(openSession.targetDuration) : '');
                setElapsedTime(getTrackedSeconds(openSession));
                if (openSession.status === 'active') startTimer();
                else stopTimer();
            } else {
                stopTimer();
                setElapsedTime(0);
                applyQueryDefaults(nextGoals);
            }
        } catch (err) {
            setError(err.message || t('session_load_failed'));
        } finally {
            setLoading(false);
        }
    }, [applyQueryDefaults, startTimer, stopTimer, t]);

    const loadNotes = useCallback(async () => {
        if (!currentStudySubject) return setSubjectNotes([]);
        try {
            const notes = await noteService.getNotes();
            setSubjectNotes(Array.isArray(notes) ? notes.filter((note) => note.subject === currentStudySubject).slice(0, 3) : []);
        } catch {
            setSubjectNotes([]);
        }
    }, [currentStudySubject]);

    useEffect(() => {
        loadData();
        return () => {
            clearInterval(timerRef.current);
            clearInterval(pomodoroRef.current);
        };
    }, [loadData]);

    useEffect(() => {
        loadNotes();
    }, [loadNotes]);

    useEffect(() => {
        clearInterval(pomodoroRef.current);
        if (!pomodoroRunning) return undefined;
        pomodoroRef.current = setInterval(() => setPomodoroRemaining((value) => Math.max(0, value - 1)), 1000);
        return () => clearInterval(pomodoroRef.current);
    }, [pomodoroRunning]);

    useEffect(() => {
        if (!pomodoroRunning || pomodoroRemaining > 0) return;
        const finishPomodoro = async () => {
            try {
                if (pomodoroMode === 'focus' && currentStudySubject) {
                    await pomodoroService.complete({
                        subject: currentStudySubject,
                        duration: 25,
                        goalId: selectedGoalId || activeSession?.goal?._id || activeSession?.goal || undefined,
                    });
                }
            } catch (err) {
                setError(err.message || t('pomodoro_complete_failed'));
            } finally {
                await loadData();
            }
            const nextMode = pomodoroMode === 'focus' ? 'break' : 'focus';
            setPomodoroMode(nextMode);
            setPomodoroRemaining(nextMode === 'focus' ? 25 * 60 : 5 * 60);
        };
        finishPomodoro();
    }, [activeSession, currentStudySubject, loadData, pomodoroMode, pomodoroRemaining, pomodoroRunning, selectedGoalId, t]);

    useEffect(() => {
        if (currentGoal && !activeSession) {
            setSelectedSubject(currentGoal.subject || '');
            if (!targetMinutes) setTargetMinutes(String(currentGoal.suggestedSessionMinutes || 45));
        }
    }, [activeSession, currentGoal, targetMinutes]);

    const openManualLog = () => {
        setManualEntry({ ...emptyManual, goalId: selectedGoalId, subject: selectedSubject || currentGoal?.subject || '' });
        setManualEntryOpen(true);
    };

    const openReview = (session, mode = 'edit') => {
        setReviewSession(session);
        setReviewMode(mode);
        setReviewForm({
            notes: session?.notes || '',
            outcome: session?.outcome || 'completed',
            nextAction: session?.nextAction || '',
            energyLevel: String(session?.energyLevel || 3),
        });
        setReviewOpen(true);
    };

    const startSessionBlock = async () => {
        try {
            const created = await sessionService.startSession(selectedSubject, {
                targetDuration: targetMinutes ? Number(targetMinutes) : undefined,
                goalId: selectedGoalId || undefined,
            });
            setActiveSession(created);
            setSessions((current) => [created, ...current]);
            setElapsedTime(0);
            startTimer();
            if (searchParams.toString()) setSearchParams({});
        } catch (err) {
            setError(err.message || t('session_start_failed'));
        }
    };

    const pauseBlock = async () => {
        if (!activeSession) return;
        try {
            const paused = await sessionService.pauseSession(activeSession._id);
            setActiveSession(paused);
            setSessions((current) => current.map((session) => (session._id === paused._id ? paused : session)));
            setElapsedTime(getTrackedSeconds(paused));
            stopTimer();
        } catch (err) {
            setError(err.message || 'We could not pause the session.');
        }
    };

    const resumeBlock = async () => {
        if (!activeSession) return;
        try {
            const resumed = await sessionService.resumeSession(activeSession._id);
            setActiveSession(resumed);
            setSessions((current) => current.map((session) => (session._id === resumed._id ? resumed : session)));
            setElapsedTime(getTrackedSeconds(resumed));
            startTimer();
        } catch (err) {
            setError(err.message || 'We could not resume the session.');
        }
    };

    const repeatBlock = async (session) => {
        try {
            const created = await sessionService.startSession(session.subject, {
                targetDuration: session.targetDuration || session.duration || 45,
                goalId: session.goal?._id || session.goal || undefined,
            });
            setSelectedGoalId(session.goal?._id || session.goal || '');
            setSelectedSubject(session.subject);
            setTargetMinutes(String(session.targetDuration || session.duration || 45));
            setActiveSession(created);
            setSessions((current) => [created, ...current]);
            setElapsedTime(0);
            startTimer();
        } catch (err) {
            setError(err.message || t('session_start_failed'));
        }
    };

    const restartBlock = async () => {
        if (!activeSession) return;
        try {
            await sessionService.endSession(activeSession._id, { outcome: 'partial', nextAction: 'Restart this focus block.' });
            await repeatBlock(activeSession);
            await loadData();
        } catch (err) {
            setError(err.message || t('session_restart_failed'));
        }
    };

    const saveManualEntry = async (event) => {
        event.preventDefault();
        setSavingManualEntry(true);
        try {
            await sessionService.logSession({
                subject: manualEntry.subject,
                duration: Number(manualEntry.duration),
                goalId: manualEntry.goalId || undefined,
                notes: manualEntry.notes,
                outcome: manualEntry.outcome,
                nextAction: manualEntry.nextAction,
                energyLevel: Number(manualEntry.energyLevel),
            });
            setManualEntryOpen(false);
            setManualEntry(emptyManual);
            await loadData();
        } catch (err) {
            setError(err.message || t('session_manual_failed'));
        } finally {
            setSavingManualEntry(false);
        }
    };

    const saveReview = async (event) => {
        event.preventDefault();
        if (!reviewSession) return;
        setSavingReview(true);
        try {
            if (reviewMode === 'complete') {
                await sessionService.endSession(reviewSession._id, {
                    notes: reviewForm.notes,
                    outcome: reviewForm.outcome,
                    nextAction: reviewForm.nextAction,
                    energyLevel: Number(reviewForm.energyLevel),
                });
            } else {
                await sessionService.logSession({
                    sessionId: reviewSession._id,
                    notes: reviewForm.notes,
                    outcome: reviewForm.outcome,
                    nextAction: reviewForm.nextAction,
                    energyLevel: Number(reviewForm.energyLevel),
                });
            }
            setReviewOpen(false);
            setReviewSession(null);
            setReviewForm(emptyReview);
            await loadData();
        } catch (err) {
            setError(err.message || (reviewMode === 'complete' ? t('session_stop_failed') : t('session_reflection_failed')));
        } finally {
            setSavingReview(false);
        }
    };

    const todaysSessions = sessions.filter((session) => new Date(session.date || session.startTime).toDateString() === new Date().toDateString());
    const totalMinutesToday = todaysSessions.reduce((sum, session) => sum + getDurationMinutes(session), 0);
    const focusScore = clampPercentage((totalMinutesToday / 180) * 55 + (todaysSessions.filter((session) => session.outcome === 'completed').length * 12) - (todaysSessions.filter((session) => session.outcome === 'stuck').length * 6));
    const progressPercent = activeSession?.targetDuration ? clampPercentage((elapsedTime / (Number(activeSession.targetDuration) * 60)) * 100) : 0;

    if (loading) return <div className="app-card flex justify-center p-20"><Loader2 size={44} className="animate-spin text-learning" /></div>;

    return (
        <div className="space-y-8">
            <PageHeader
                eyebrow={t('session_eyebrow')}
                title="Goal-linked focus blocks"
                description="Start, pause, finish, and review sessions in a way that automatically updates your goals."
                actions={(
                    <>
                        <button type="button" className="app-button-secondary gap-3 px-6 py-3.5 text-[15px]" onClick={openManualLog}><PencilLine size={18} className="shrink-0" /><span>{t('session_manual_cta')}</span></button>
                        <button type="button" className="app-button-primary" onClick={() => { setPomodoroMode('focus'); setPomodoroRemaining(25 * 60); setPomodoroRunning(true); }}><Timer size={16} /><span>{t('session_quick_pomodoro')}</span></button>
                    </>
                )}
            />

            {error && <div className="app-card rounded-[1.6rem] border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">{error}</div>}

            <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                <article className="app-card p-6 sm:p-8">
                    <div className="grid gap-8 xl:grid-cols-[0.85fr_1.15fr] xl:items-center">
                        <div className="flex items-center justify-center">
                            <div className="relative flex h-64 w-64 items-center justify-center rounded-full border-[12px] border-slate-100 dark:border-slate-800">
                                <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 256 256">
                                    <circle cx="128" cy="128" r="108" fill="none" stroke="currentColor" strokeWidth="12" className="text-learning/20" />
                                    <circle cx="128" cy="128" r="108" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeDasharray={679} strokeDashoffset={679 - (679 * progressPercent) / 100} className="text-learning" />
                                </svg>
                                <div className="text-center">
                                    <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">{activeSession ? (activeSession.status === 'paused' ? 'Paused block' : t('session_active_now')) : t('session_ready')}</p>
                                    <p className="mt-4 font-display text-5xl font-black text-slate-950 dark:text-white">{formatClockTime(elapsedTime)}</p>
                                    <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">{activeSession?.subject || t('session_pick_subject_prompt')}</p>
                                    {activeSession?.goal?.topic && <p className="mt-2 text-xs font-black uppercase tracking-[0.18em] text-learning">{activeSession.goal.topic}</p>}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6">
                            {!activeSession ? (
                                <>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <select value={selectedGoalId} onChange={(event) => {
                                            const goalId = event.target.value;
                                            const linkedGoal = sortedGoals.find((goal) => goal._id === goalId);
                                            setSelectedGoalId(goalId);
                                            if (linkedGoal) {
                                                setSelectedSubject(linkedGoal.subject);
                                                setTargetMinutes(String(linkedGoal.suggestedSessionMinutes || 45));
                                            }
                                        }} className="app-input">
                                            <option value="">Choose a goal</option>
                                            {sortedGoals.filter((goal) => goal.status !== 'completed').map((goal) => <option key={goal._id} value={goal._id}>{goal.subject} - {goal.topic}</option>)}
                                        </select>
                                        <input type="text" value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)} placeholder={t('choose_subject')} className="app-input" />
                                        <input type="number" min="10" step="5" value={targetMinutes} onChange={(event) => setTargetMinutes(event.target.value)} placeholder={t('session_optional_target')} className="app-input" />
                                        <div className="app-card-soft flex items-center justify-between p-4">
                                            <div>
                                                <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Goal risk</p>
                                                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{currentGoal ? formatRiskLabel(currentGoal.riskLevel) : 'Unlinked block'}</p>
                                            </div>
                                            {currentGoal && <span className="app-pill">{formatMinutes(currentGoal.suggestedSessionMinutes || 45)}</span>}
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-3">
                                        <button type="button" className="app-button-primary gap-3 px-6 py-3.5 text-[15px]" disabled={!selectedSubject} onClick={startSessionBlock}><Play size={18} className="shrink-0" /><span>{t('start_session')}</span></button>
                                        <button type="button" className="app-button-secondary gap-3 px-6 py-3.5 text-[15px]" onClick={openManualLog}><PencilLine size={18} className="shrink-0" /><span>{t('session_manual_cta')}</span></button>
                                    </div>
                                    <div className="grid gap-3 sm:grid-cols-3">
                                        {sortedGoals.filter((goal) => goal.status !== 'completed').slice(0, 3).map((goal) => (
                                            <button key={goal._id} type="button" onClick={() => { setSelectedGoalId(goal._id); setSelectedSubject(goal.subject); setTargetMinutes(String(goal.suggestedSessionMinutes || 45)); }} className="app-card-soft p-4 text-left transition hover:-translate-y-0.5">
                                                <p className="text-xs font-black uppercase tracking-[0.2em] text-learning">{goal.subject}</p>
                                                <p className="mt-2 font-display text-xl font-black text-slate-950 dark:text-white">{goal.topic}</p>
                                                <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{formatRiskLabel(goal.riskLevel)} / {formatMinutes(goal.suggestedSessionMinutes || 45)}</p>
                                            </button>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="grid gap-4 sm:grid-cols-3">
                                        <div className="app-card-soft p-4"><p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">{t('session_progress_label')}</p><p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">{progressPercent}%</p></div>
                                        <div className="app-card-soft p-4"><p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">{t('session_today_total')}</p><p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">{formatMinutes(totalMinutesToday)}</p></div>
                                        <div className="app-card-soft p-4"><p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">{t('session_focus_score')}</p><p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">{focusScore}%</p></div>
                                    </div>
                                    <div className="flex flex-wrap gap-3">
                                        {activeSession.status === 'active'
                                            ? <button type="button" className="app-button-secondary gap-3 px-6 py-3.5 text-[15px]" onClick={pauseBlock}><Pause size={18} className="shrink-0" /><span>Pause block</span></button>
                                            : <button type="button" className="app-button-secondary gap-3 px-6 py-3.5 text-[15px]" onClick={resumeBlock}><Play size={18} className="shrink-0" /><span>Resume block</span></button>}
                                        <button type="button" className="app-button-primary gap-3 px-6 py-3.5 text-[15px] bg-red-500 shadow-red-500/20 hover:bg-red-600" onClick={() => openReview(activeSession, 'complete')}><Square size={18} className="shrink-0" /><span>{t('stop_session')}</span></button>
                                        <button type="button" className="app-button-secondary" onClick={restartBlock}><Repeat size={16} /><span>{t('session_restart')}</span></button>
                                        <button type="button" className="app-button-secondary gap-3 px-6 py-3.5 text-[15px]" onClick={() => openReview(activeSession, 'edit')}><PencilLine size={18} className="shrink-0" /><span>{t('session_add_reflection')}</span></button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </article>

                <div className="space-y-6">
                    <article className="app-card p-6 sm:p-7">
                        <div className="flex items-center justify-between gap-4">
                            <div><span className="app-pill">{t('session_pomodoro_badge')}</span><h2 className="mt-4 font-display text-2xl font-black text-slate-950 dark:text-white">{t('session_pomodoro_title')}</h2></div>
                            <div className="rounded-full bg-learning/10 px-3 py-1.5 text-xs font-black uppercase tracking-[0.22em] text-learning">{pomodoroMode === 'focus' ? t('session_pomodoro_focus') : t('session_pomodoro_break')}</div>
                        </div>
                        <div className="mt-6 app-card-soft flex items-center justify-between p-5">
                            <div><p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">{t('session_timer_label')}</p><p className="mt-3 font-display text-5xl font-black text-slate-950 dark:text-white">{formatPomodoroTime(pomodoroRemaining)}</p></div>
                            <div className="rounded-3xl bg-slate-100 p-4 text-learning dark:bg-slate-900/60"><Timer size={22} /></div>
                        </div>
                        <div className="mt-5 flex flex-wrap gap-3">
                            {!pomodoroRunning ? <button type="button" className="app-button-primary" onClick={() => setPomodoroRunning(true)}><Play size={16} /><span>{t('session_pomodoro_start')}</span></button> : <button type="button" className="app-button-secondary" onClick={() => setPomodoroRunning(false)}><Pause size={16} /><span>{t('session_pomodoro_pause')}</span></button>}
                            <button type="button" className="app-button-secondary" onClick={() => { setPomodoroRunning(false); setPomodoroMode('focus'); setPomodoroRemaining(25 * 60); }}><RotateCcw size={16} /><span>{t('session_pomodoro_reset')}</span></button>
                        </div>
                    </article>

                    <article className="app-card p-6 sm:p-7">
                        <div className="flex items-center justify-between gap-4">
                            <div><span className="app-pill">{t('session_today_summary_badge')}</span><h2 className="mt-4 font-display text-2xl font-black text-slate-950 dark:text-white">{t('session_today_summary')}</h2></div>
                            <div className="rounded-3xl bg-learning/10 p-4 text-learning"><Clock3 size={20} /></div>
                        </div>
                        <div className="mt-6 grid gap-4 sm:grid-cols-2">
                            <div className="app-card-soft p-4"><p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">{t('session_today_total')}</p><p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">{formatMinutes(totalMinutesToday)}</p></div>
                            <div className="app-card-soft p-4"><p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">{t('session_today_sessions')}</p><p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">{todaysSessions.length}</p></div>
                            <div className="app-card-soft p-4"><p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">Finished</p><p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">{todaysSessions.filter((session) => session.outcome === 'completed').length}</p></div>
                            <div className="app-card-soft p-4"><p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">Blocked</p><p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">{todaysSessions.filter((session) => session.outcome === 'stuck').length}</p></div>
                        </div>
                    </article>
                </div>
            </section>

            <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                <article className="app-card p-6 sm:p-7">
                    <div className="flex items-center gap-3"><div className="rounded-2xl bg-learning/10 p-3 text-learning"><Sparkles size={18} /></div><div><h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">{t('session_activity_title')}</h2><p className="text-sm font-medium text-slate-600 dark:text-slate-300">{t('session_activity_description')}</p></div></div>
                    <div className="mt-6 space-y-4">
                        {todaysSessions.length === 0 ? <div className="app-card-soft p-10 text-center"><p className="font-display text-2xl font-black text-slate-950 dark:text-white">{t('session_activity_empty_title')}</p><p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">{t('session_activity_empty_body')}</p></div> : todaysSessions.map((session) => (
                            <div key={session._id} className="app-card-soft p-5">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-xs font-black uppercase tracking-[0.22em] text-learning">{session.subject}</p>
                                            {session.goal?.topic && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{session.goal.topic}</span>}
                                            {session.outcome && <span className="rounded-full bg-learning/10 px-2.5 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-learning">{session.outcome}</span>}
                                        </div>
                                        <p className="mt-2 font-display text-2xl font-black text-slate-950 dark:text-white">{formatMinutes(getDurationMinutes(session))}</p>
                                        <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{formatTime(session.startTime || session.date)} {session.endTime ? `- ${formatTime(session.endTime)}` : ''}</p>
                                        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">{formatDate(session.date || session.startTime)}</p>
                                        {session.nextAction && <p className="mt-3 rounded-[1rem] bg-white/70 px-3 py-2 text-sm font-medium text-slate-700 dark:bg-slate-900/40 dark:text-slate-200">Next: {session.nextAction}</p>}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {!activeSession && session.status === 'completed' && <button type="button" className="app-button-secondary" onClick={() => repeatBlock(session)}><Repeat size={16} /><span>{t('session_repeat')}</span></button>}
                                        <button type="button" className="app-button-secondary" onClick={() => openReview(session, 'edit')}><PencilLine size={16} /><span>{session.notes ? t('session_edit_reflection') : t('session_add_reflection')}</span></button>
                                    </div>
                                </div>
                                {session.notes && <div className="mt-4 rounded-[1.2rem] border border-learning/20 bg-learning/10 px-4 py-3 text-sm font-medium leading-6 text-slate-700 dark:border-learning/20 dark:bg-learning/10 dark:text-slate-200">{session.notes}</div>}
                            </div>
                        ))}
                    </div>
                </article>

                <article className="app-card p-6 sm:p-7">
                    <div className="flex items-center justify-between gap-4">
                        <div><h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">{t('session_notes_title')}</h2><p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{currentStudySubject ? t('session_notes_description', { subject: currentStudySubject }) : t('session_notes_empty_prompt')}</p></div>
                        {currentGoal && <div className="rounded-3xl bg-learning/10 p-4 text-learning"><Target size={20} /></div>}
                    </div>
                    {currentGoal && <div className="app-card-soft mt-5 p-4"><p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Linked goal</p><p className="mt-2 font-display text-2xl font-black text-slate-950 dark:text-white">{currentGoal.topic}</p><p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{formatRiskLabel(currentGoal.riskLevel)} / {formatMinutes(currentGoal.suggestedSessionMinutes || 45)} / {currentGoal.requiredDailyHours}h per day</p></div>}
                    {subjectNotes.length ? <div className="mt-6 space-y-4">{subjectNotes.map((note) => (
                        <div key={note._id} className="app-card-soft overflow-hidden p-4">
                            <p className="text-xs font-black uppercase tracking-[0.22em] text-learning">{note.subject}</p>
                            <p className="mt-3 font-semibold text-slate-800 dark:text-slate-100">{note.summary || note.text}</p>
                            {note.actionItems?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{note.actionItems.slice(0, 3).map((item) => <span key={item} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{item}</span>)}</div>}
                            {note.imageUrl && <img src={`${ASSET_BASE_URL}${note.imageUrl}`} alt="Study note preview" className="mt-4 h-28 w-full rounded-[1rem] object-cover" />}
                        </div>
                    ))}</div> : <div className="app-card-soft mt-6 p-8 text-center"><p className="font-display text-2xl font-black text-slate-950 dark:text-white">{t('session_notes_empty_title')}</p><p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">{t('session_notes_empty_body')}</p></div>}
                </article>
            </section>

            {manualEntryOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="app-card w-full max-w-2xl p-6 sm:p-8">
                        <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.24em] text-learning">{t('session_manual_badge')}</p><h2 className="mt-2 font-display text-3xl font-black text-slate-950 dark:text-white">{t('session_manual_title')}</h2></div><button type="button" className="rounded-full border border-slate-200 p-3 text-slate-500 dark:border-dark-border dark:text-slate-300" onClick={() => setManualEntryOpen(false)}><X size={18} /></button></div>
                        <form className="mt-8 space-y-5" onSubmit={saveManualEntry}>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <select value={manualEntry.goalId} onChange={(event) => { const goalId = event.target.value; const linkedGoal = sortedGoals.find((goal) => goal._id === goalId); setManualEntry((current) => ({ ...current, goalId, subject: linkedGoal?.subject || current.subject })); }} className="app-input"><option value="">Link to a goal (optional)</option>{sortedGoals.filter((goal) => goal.status !== 'completed').map((goal) => <option key={goal._id} value={goal._id}>{goal.subject} - {goal.topic}</option>)}</select>
                                <input type="text" required value={manualEntry.subject} onChange={(event) => setManualEntry((current) => ({ ...current, subject: event.target.value }))} placeholder={t('choose_subject')} className="app-input" />
                            </div>
                            <div className="grid gap-5 sm:grid-cols-3">
                                <input type="number" min="5" step="5" required value={manualEntry.duration} onChange={(event) => setManualEntry((current) => ({ ...current, duration: event.target.value }))} placeholder={t('session_manual_duration')} className="app-input" />
                                <select value={manualEntry.outcome} onChange={(event) => setManualEntry((current) => ({ ...current, outcome: event.target.value }))} className="app-input"><option value="completed">Completed</option><option value="partial">Partial</option><option value="stuck">Stuck</option></select>
                                <select value={manualEntry.energyLevel} onChange={(event) => setManualEntry((current) => ({ ...current, energyLevel: event.target.value }))} className="app-input"><option value="1">Energy 1/5</option><option value="2">Energy 2/5</option><option value="3">Energy 3/5</option><option value="4">Energy 4/5</option><option value="5">Energy 5/5</option></select>
                            </div>
                            <input value={manualEntry.nextAction} onChange={(event) => setManualEntry((current) => ({ ...current, nextAction: event.target.value }))} className="app-input" placeholder="Next action for your next block" />
                            <textarea value={manualEntry.notes} onChange={(event) => setManualEntry((current) => ({ ...current, notes: event.target.value }))} className="app-textarea" placeholder={t('session_manual_notes_placeholder')} />
                            <div className="flex flex-wrap justify-end gap-3"><button type="button" className="app-button-secondary" onClick={() => setManualEntryOpen(false)}><span>{t('cancel_action')}</span></button><button type="submit" disabled={savingManualEntry} className="app-button-primary">{savingManualEntry ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}<span>{t('session_manual_save')}</span></button></div>
                        </form>
                    </div>
                </div>
            )}

            {reviewOpen && reviewSession && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="app-card w-full max-w-2xl p-6 sm:p-8">
                        <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.24em] text-learning">{reviewMode === 'complete' ? 'Session finish' : t('session_reflection_badge')}</p><h2 className="mt-2 font-display text-3xl font-black text-slate-950 dark:text-white">{reviewMode === 'complete' ? 'How did this block go?' : t('session_reflection_title')}</h2></div><button type="button" className="rounded-full border border-slate-200 p-3 text-slate-500 dark:border-dark-border dark:text-slate-300" onClick={() => setReviewOpen(false)}><X size={18} /></button></div>
                        <form className="mt-8 space-y-5" onSubmit={saveReview}>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <select value={reviewForm.outcome} onChange={(event) => setReviewForm((current) => ({ ...current, outcome: event.target.value }))} className="app-input"><option value="completed">Completed</option><option value="partial">Partial</option><option value="stuck">Stuck</option></select>
                                <select value={reviewForm.energyLevel} onChange={(event) => setReviewForm((current) => ({ ...current, energyLevel: event.target.value }))} className="app-input"><option value="1">Energy 1/5</option><option value="2">Energy 2/5</option><option value="3">Energy 3/5</option><option value="4">Energy 4/5</option><option value="5">Energy 5/5</option></select>
                            </div>
                            <input value={reviewForm.nextAction} onChange={(event) => setReviewForm((current) => ({ ...current, nextAction: event.target.value }))} className="app-input" placeholder="What should happen in the next block?" />
                            <textarea value={reviewForm.notes} onChange={(event) => setReviewForm((current) => ({ ...current, notes: event.target.value }))} className="app-textarea" placeholder={t('session_reflection_placeholder')} />
                            <div className="flex flex-wrap justify-end gap-3"><button type="button" className="app-button-secondary" onClick={() => setReviewOpen(false)}><span>{t('cancel_action')}</span></button><button type="submit" disabled={savingReview} className="app-button-primary">{savingReview ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}<span>{reviewMode === 'complete' ? 'Save and finish' : t('session_reflection_save')}</span></button></div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SessionTracker;
