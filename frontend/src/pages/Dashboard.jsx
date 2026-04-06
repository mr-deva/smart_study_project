import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowRight,
    Brain,
    ChartSpline,
    Clock3,
    Flame,
    Play,
    Sparkles,
    Target,
    Trophy,
    TriangleAlert,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import ISTClock from '../components/dashboard/ISTClock';
import MiniCalendar from '../components/dashboard/MiniCalendar';
import ExamWidget from '../components/dashboard/ExamWidget';
import { analyticsService } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import {
    clampPercentage,
    formatHourValue,
    formatHours,
    formatMinutes,
    formatRiskLabel,
    formatTime,
} from '../utils/formatters';

const Dashboard = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { t } = useLanguage();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                setLoading(true);
                setError('');
                const analytics = await analyticsService.getAnalytics();
                setData(analytics);
            } catch (err) {
                setError(err.message || t('dashboard_load_failed'));
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, [t]);

    const topSubject = useMemo(() => {
        const [subjectName = t('no_subject_focus'), minutes = 0] = Object.entries(data?.subjectStats || {}).sort(([, left], [, right]) => right - left)[0] || [];

        return {
            subject: subjectName,
            hours: formatHours((Number(minutes) || 0) / 60),
        };
    }, [data?.subjectStats, t]);

    const goalCompletion = useMemo(() => {
        const total = data?.goalStats?.total || 0;
        const completed = data?.goalStats?.completed || 0;
        return total ? clampPercentage((completed / total) * 100) : 0;
    }, [data?.goalStats]);

    const planBlocks = data?.studyPlan?.blocks || [];
    const goalInsights = data?.goalInsights?.slice(0, 3) || [];
    const weeklyTrend = data?.weeklyTrend || [];
    const neglectedSubjects = data?.subjectInsights?.neglectedSubjects || [];
    const examAlerts = data?.examAlerts || [];

    const statCards = [
        {
            label: t('hours'),
            value: formatHours(data?.totalHours),
            detail: t('dashboard_weekly_hours_detail'),
            icon: <Clock3 size={18} />,
            tone: 'from-sky-500/20 to-sky-500/5 text-sky-700 dark:text-sky-300',
        },
        {
            label: t('streak'),
            value: `${data?.consistency?.streak || 0} ${t('days')}`,
            detail: t('dashboard_streak_detail'),
            icon: <Flame size={18} />,
            tone: 'from-amber-500/20 to-amber-500/5 text-amber-700 dark:text-amber-300',
        },
        {
            label: t('habit_score'),
            value: `${clampPercentage(data?.consistency?.habitScore)}%`,
            detail: t('dashboard_habit_detail'),
            icon: <Trophy size={18} />,
            tone: 'from-emerald-500/20 to-emerald-500/5 text-emerald-700 dark:text-emerald-300',
        },
        {
            label: 'Goals at risk',
            value: data?.goalStats?.atRisk || 0,
            detail: 'Targets that need a protected study block today.',
            icon: <Target size={18} />,
            tone: 'from-rose-500/20 to-rose-500/5 text-rose-700 dark:text-rose-300',
        },
    ];

    const startPlannedBlock = (block) => {
        const params = new URLSearchParams();
        if (block.goalId) {
            params.set('goalId', block.goalId);
        }
        if (block.subject) {
            params.set('subject', block.subject);
        }
        if (block.duration) {
            params.set('duration', String(block.duration));
        }

        navigate(`/session${params.toString() ? `?${params.toString()}` : ''}`);
    };

    if (loading) {
        return (
            <div className="grid gap-6">
                <div className="app-card h-48 animate-pulse" />
                <div className="grid gap-6 xl:grid-cols-4">
                    {[1, 2, 3, 4].map((card) => (
                        <div key={card} className="app-card h-36 animate-pulse" />
                    ))}
                </div>
                <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                    <div className="app-card h-[420px] animate-pulse" />
                    <div className="app-card h-[420px] animate-pulse" />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <PageHeader
                eyebrow={t('focus_dashboard_eyebrow')}
                title={`${t('focus_dashboard_title')}, ${user?.name || t('focus_student')}`}
                description={t('focus_dashboard_description')}
                actions={(
                    <>
                        <button type="button" className="app-button-secondary" onClick={() => navigate('/goals')}>
                            <Target size={16} />
                            <span>{t('update_goals')}</span>
                        </button>
                        <button type="button" className="app-button-primary" onClick={() => navigate('/session')}>
                            <Sparkles size={16} />
                            <span>{t('focus_mode')}</span>
                        </button>
                    </>
                )}
            />

            {error && (
                <div className="app-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div className="flex items-start gap-3 text-red-600 dark:text-red-300">
                        <TriangleAlert size={18} className="mt-0.5" />
                        <div>
                            <p className="font-black">{t('dashboard_problem_title')}</p>
                            <p className="text-sm font-medium">{error}</p>
                        </div>
                    </div>
                    <button type="button" className="app-button-secondary" onClick={() => window.location.reload()}>
                        <span>{t('retry_action')}</span>
                    </button>
                </div>
            )}

            <section className="app-card overflow-hidden p-6 sm:p-8">
                <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr] xl:items-start">
                    <div className="space-y-6">
                        <div className="space-y-4">
                            <span className="app-pill">Adaptive coach</span>
                            <div className="space-y-3">
                                <h2 className="font-display text-3xl font-black tracking-tight text-slate-950 dark:text-white sm:text-4xl">
                                    Today&apos;s plan is built from your deadlines, weak spots, and study rhythm.
                                </h2>
                                <p className="max-w-2xl text-base font-medium leading-7 text-slate-600 dark:text-slate-300">
                                    Start with the smartest next block, then let the dashboard keep rebalancing what matters most.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="app-card-soft p-5">
                                <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">Today studied</p>
                                <p className="mt-3 font-display text-2xl font-black text-slate-950 dark:text-white">
                                    {formatMinutes(data?.studyPlan?.studiedMinutes || 0)}
                                </p>
                                <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                                    Against a target of {formatMinutes(data?.studyPlan?.targetMinutes || 0)}.
                                </p>
                            </div>

                            <div className="app-card-soft p-5">
                                <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">Next best subject</p>
                                <p className="mt-3 font-display text-2xl font-black text-slate-950 dark:text-white">
                                    {topSubject.subject}
                                </p>
                                <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                                    {topSubject.hours} already invested recently.
                                </p>
                            </div>

                            <div className="app-card-soft p-5">
                                <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">Goal completion</p>
                                <p className="mt-3 font-display text-2xl font-black text-slate-950 dark:text-white">
                                    {goalCompletion}%
                                </p>
                                <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                                    Finished goals across your active target list.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="button"
                                className="app-button-primary"
                                onClick={() => (planBlocks[0] ? startPlannedBlock(planBlocks[0]) : navigate('/session'))}
                            >
                                <ArrowRight size={16} />
                                <span>{planBlocks[0] ? 'Start my next planned block' : t('dashboard_start_focus_cta')}</span>
                            </button>
                            <button type="button" className="app-button-secondary" onClick={() => navigate('/analytics')}>
                                <ChartSpline size={16} />
                                <span>{t('dashboard_review_progress_cta')}</span>
                            </button>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                        <div className="app-card-soft flex items-center justify-between gap-4 p-5">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                                    {t('dashboard_live_clock')}
                                </p>
                                <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                                    {t('dashboard_live_clock_detail')}
                                </p>
                            </div>
                            <ISTClock />
                        </div>
                        <div className="app-card-soft p-4">
                            <MiniCalendar />
                        </div>
                    </div>
                </div>
            </section>

            <section className="grid gap-5 xl:grid-cols-4">
                {statCards.map((card) => (
                    <article key={card.label} className="app-card glass-shine p-6">
                        <div className={`inline-flex rounded-2xl bg-gradient-to-br p-3 ${card.tone}`}>
                            {card.icon}
                        </div>
                        <div className="mt-5 space-y-2">
                            <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                                {card.label}
                            </p>
                            <p className="font-display text-3xl font-black tracking-tight text-slate-950 dark:text-white">
                                {card.value}
                            </p>
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                {card.detail}
                            </p>
                        </div>
                    </article>
                ))}
            </section>

            <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                <article className="app-card p-6 sm:p-7">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-learning/10 p-3 text-learning">
                            <Brain size={18} />
                        </div>
                        <div>
                            <h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">Adaptive study plan</h2>
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                Deadline pressure, goal risk, and study history decide what lands here.
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 space-y-4">
                        {planBlocks.length === 0 ? (
                            <div className="app-card-soft p-8 text-center">
                                <p className="font-display text-2xl font-black text-slate-950 dark:text-white">No urgent plan blocks right now</p>
                                <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                                    You&apos;re close to today&apos;s target. Add a new goal or open Focus Mode for a custom block.
                                </p>
                            </div>
                        ) : (
                            planBlocks.map((block, index) => (
                                <div key={`${block.subject}-${index}`} className="app-card-soft p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-4">
                                        <div className="space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="app-pill">{block.subject}</span>
                                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                    {block.type}
                                                </span>
                                            </div>
                                            <h3 className="font-display text-2xl font-black text-slate-950 dark:text-white">{block.title}</h3>
                                            <p className="text-sm font-medium leading-6 text-slate-600 dark:text-slate-300">{block.reason}</p>
                                        </div>
                                        <button type="button" className="app-button-primary" onClick={() => startPlannedBlock(block)}>
                                            <Play size={16} />
                                            <span>{index === 0 ? 'Start now' : 'Queue this'}</span>
                                        </button>
                                    </div>
                                    <div className="mt-5 flex flex-wrap gap-3 text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                                        <span>{formatTime(block.startTime)} - {formatTime(block.endTime)}</span>
                                        <span>{formatMinutes(block.duration)}</span>
                                        {block.urgency && <span>{formatRiskLabel(block.urgency)}</span>}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </article>

                <div className="space-y-6">
                    <article className="app-card p-6 sm:p-7">
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <span className="app-pill">Goal risk board</span>
                                <h2 className="mt-4 font-display text-2xl font-black text-slate-950 dark:text-white">What needs protection next</h2>
                            </div>
                            <div className="rounded-3xl bg-learning/10 p-4 text-learning">
                                <Target size={20} />
                            </div>
                        </div>

                        <div className="mt-6 space-y-4">
                            {goalInsights.length === 0 ? (
                                <div className="app-card-soft p-6 text-sm font-medium text-slate-600 dark:text-slate-300">
                                    Create a goal and this board will start highlighting daily targets, risk, and milestone pressure.
                                </div>
                            ) : (
                                goalInsights.map((goal) => (
                                    <div key={goal._id} className="app-card-soft p-4">
                                        <div className="flex items-start justify-between gap-4">
                                            <div>
                                                <p className="text-xs font-black uppercase tracking-[0.22em] text-learning">{goal.subject}</p>
                                                <p className="mt-2 font-display text-xl font-black text-slate-950 dark:text-white">{goal.topic}</p>
                                            </div>
                                            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                                {formatRiskLabel(goal.riskLevel)}
                                            </span>
                                        </div>
                                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                            <div>
                                                <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Daily target</p>
                                                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                    {formatHourValue(goal.requiredDailyHours)}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Next milestone</p>
                                                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                    {goal.nextMilestone?.title || 'All milestones complete'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </article>

                    <article className="app-card p-6 sm:p-7">
                        <h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">Pattern insights</h2>
                        <div className="mt-5 grid gap-4">
                            <div className="app-card-soft p-4">
                                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Best focus window</p>
                                <p className="mt-2 font-display text-2xl font-black text-slate-950 dark:text-white">
                                    {data?.subjectInsights?.bestWindowLabel || 'Still learning your rhythm'}
                                </p>
                            </div>

                            <div className="app-card-soft p-4">
                                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Under-focused subjects</p>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {neglectedSubjects.length ? neglectedSubjects.map((subject) => (
                                        <span key={subject.subject} className="app-pill">
                                            {subject.subject}
                                        </span>
                                    )) : (
                                        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">No clear blind spots right now.</span>
                                    )}
                                </div>
                            </div>

                            <div className="app-card-soft p-4">
                                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">7-day cadence</p>
                                <div className="mt-4 flex items-end gap-3">
                                    {weeklyTrend.map((day) => (
                                        <div key={day.label} className="flex flex-1 flex-col items-center gap-2">
                                            <div className="flex h-24 w-full items-end rounded-full bg-slate-100 px-1 py-1 dark:bg-slate-800">
                                                <div
                                                    className="w-full rounded-full bg-gradient-to-t from-learning to-sky-500"
                                                    style={{ height: `${Math.max(12, clampPercentage((day.minutes / 180) * 100))}%` }}
                                                />
                                            </div>
                                            <span className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">{day.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </article>
                </div>
            </section>

            <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                <div className="space-y-6">
                    <div className="app-card p-6 sm:p-7">
                        <div className="flex items-center gap-3">
                            <div className="rounded-2xl bg-learning/10 p-3 text-learning">
                                <Sparkles size={18} />
                            </div>
                            <div>
                                <h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">
                                    {t('study_guidance')}
                                </h2>
                                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                    Suggestions generated from recent sessions, goal pressure, and exam timing.
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 space-y-3">
                            {(data?.guidance?.length ? data.guidance : [{ type: 'tip', message: t('dashboard_guidance_empty') }]).map((tip, index) => (
                                <div
                                    key={`${tip.message}-${index}`}
                                    className={`rounded-[1.5rem] border px-4 py-4 ${
                                        tip.type === 'warning'
                                            ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300'
                                            : tip.type === 'success'
                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300'
                                                : 'border-learning/20 bg-learning/10 text-slate-700 dark:border-learning/20 dark:bg-learning/10 dark:text-slate-100'
                                    }`}
                                >
                                    <p className="text-sm font-semibold leading-7">{tip.message}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="app-card p-6 sm:p-7">
                        <h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">Exam urgency</h2>
                        <div className="mt-5 space-y-3">
                            {examAlerts.length ? examAlerts.map((alert, index) => (
                                <div key={`${alert.examId}-${index}`} className="app-card-soft p-4">
                                    <p className="text-sm font-semibold leading-6 text-slate-700 dark:text-slate-200">{alert.message}</p>
                                </div>
                            )) : (
                                <div className="app-card-soft p-4 text-sm font-medium text-slate-600 dark:text-slate-300">
                                    No urgent exam alerts right now. Use the tracker to set up your next reverse plan.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <ExamWidget />
            </section>
        </div>
    );
};

export default Dashboard;
