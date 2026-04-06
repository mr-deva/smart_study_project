import React, { useEffect, useMemo, useState } from 'react';
import { Bar, Pie } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    ArcElement,
    BarElement,
    CategoryScale,
    Legend,
    LinearScale,
    Title,
    Tooltip,
} from 'chart.js';
import { AlertTriangle, BookOpenText, ChartSpline, Lightbulb, Loader2, Sparkles, Target, Trophy } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { analyticsService } from '../services/api';
import { useLanguage } from '../hooks/useLanguage';
import { useTheme } from '../hooks/useTheme';
import { clampPercentage, formatHourValue, formatHours, formatRiskLabel } from '../utils/formatters';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const Analytics = () => {
    const { t } = useLanguage();
    const { theme } = useTheme();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadAnalytics = async () => {
            try {
                setLoading(true);
                setError('');
                const analytics = await analyticsService.getAnalytics();
                setData(analytics);
            } catch (err) {
                setError(err.message || t('analytics_load_failed'));
            } finally {
                setLoading(false);
            }
        };

        loadAnalytics();
    }, [t]);

    const isDark = theme === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.16)';
    const distribution = data?.subjectInsights?.distribution || [];
    const weeklyTrend = data?.weeklyTrend || [];
    const examAlerts = data?.examAlerts || [];
    const neglectedSubjects = data?.subjectInsights?.neglectedSubjects || [];

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: textColor,
                    font: { family: 'Manrope', weight: 700 },
                },
            },
        },
        scales: {
            x: {
                grid: { color: gridColor },
                ticks: { color: textColor, font: { family: 'Manrope', weight: 700 } },
            },
            y: {
                grid: { color: gridColor },
                ticks: { color: textColor, font: { family: 'Manrope', weight: 700 }, beginAtZero: true },
            },
        },
    };

    const pieData = {
        labels: distribution.map((entry) => entry.subject),
        datasets: [{
            label: t('analytics_subject_minutes'),
            data: distribution.map((entry) => entry.minutes),
            backgroundColor: ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#f97316', '#ef4444'],
            borderColor: isDark ? '#1e293b' : '#ffffff',
            borderWidth: 2,
        }],
    };

    const trendData = {
        labels: weeklyTrend.map((day) => day.label),
        datasets: [{
            label: 'Minutes',
            data: weeklyTrend.map((day) => day.minutes),
            backgroundColor: '#4f46e5',
            borderRadius: 999,
            barThickness: 26,
        }],
    };

    const goalStatusData = {
        labels: ['Completed', 'In progress', 'At risk', 'Behind'],
        datasets: [{
            data: [
                data?.goalStats?.completed || 0,
                data?.goalStats?.inProgress || 0,
                data?.goalStats?.atRisk || 0,
                data?.goalStats?.behind || 0,
            ],
            backgroundColor: ['#10b981', '#4f46e5', '#f59e0b', '#ef4444'],
            borderRadius: 999,
            barThickness: 22,
        }],
    };

    const insightCards = useMemo(() => ([
        { label: t('hours'), value: formatHours(data?.totalHours), detail: 'Total study time captured across sessions.', icon: <ChartSpline size={18} /> },
        { label: t('streak'), value: `${data?.consistency?.streak || 0} ${t('days')}`, detail: 'How long your current rhythm has lasted.', icon: <Trophy size={18} /> },
        { label: t('habit_score'), value: `${clampPercentage(data?.consistency?.habitScore)}%`, detail: 'A quick signal of consistency and follow-through.', icon: <Sparkles size={18} /> },
        { label: 'Forecast', value: data?.forecast?.[0]?.projectedOutcome || 'No forecast yet', detail: 'The leading prediction for your top priority goal.', icon: <Target size={18} /> },
    ]), [data, t]);

    if (loading) return <div className="app-card flex justify-center p-20"><Loader2 size={44} className="animate-spin text-learning" /></div>;

    return (
        <div className="space-y-8">
            <PageHeader eyebrow={t('analytics_eyebrow')} title="Read the signals behind your study effort" description="Use risk, forecast, and focus-pattern data to decide what to protect next." />

            {error && <div className="app-card rounded-[1.6rem] border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">{error}</div>}

            <section className="grid gap-5 xl:grid-cols-4">
                {insightCards.map((card) => (
                    <article key={card.label} className="app-card p-6">
                        <div className="inline-flex rounded-2xl bg-learning/10 p-3 text-learning">{card.icon}</div>
                        <p className="mt-5 text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">{card.label}</p>
                        <p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">{card.value}</p>
                        <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{card.detail}</p>
                    </article>
                ))}
            </section>

            <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
                <article className="app-card p-6 sm:p-7">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600 dark:text-sky-300"><ChartSpline size={18} /></div>
                        <div><h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">{t('subject_distribution')}</h2><p className="text-sm font-medium text-slate-600 dark:text-slate-300">See where your time is actually going right now.</p></div>
                    </div>
                    <div className="mt-6 h-[320px]">
                        {distribution.length ? <Pie data={pieData} options={chartOptions} /> : <div className="app-card-soft flex h-full flex-col items-center justify-center p-8 text-center"><BookOpenText size={40} className="text-slate-400" /><h3 className="mt-4 font-display text-2xl font-black text-slate-950 dark:text-white">{t('analytics_no_sessions_title')}</h3><p className="mt-3 max-w-md text-sm font-medium leading-6 text-slate-600 dark:text-slate-300">{t('analytics_no_sessions_body')}</p></div>}
                    </div>
                </article>

                <article className="app-card p-6 sm:p-7">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-learning/10 p-3 text-learning"><Sparkles size={18} /></div>
                        <div><h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">7-day cadence</h2><p className="text-sm font-medium text-slate-600 dark:text-slate-300">A cleaner view of how often you actually showed up.</p></div>
                    </div>
                    <div className="mt-6 h-[320px]">
                        {weeklyTrend.length ? <Bar data={trendData} options={{ ...chartOptions, plugins: { ...chartOptions.plugins, legend: { display: false } } }} /> : <div className="app-card-soft flex h-full items-center justify-center text-sm font-medium text-slate-600 dark:text-slate-300">Log more sessions to unlock a weekly trend.</div>}
                    </div>
                </article>
            </section>

            <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
                <article className="app-card p-6 sm:p-7">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-300"><Target size={18} /></div>
                        <div><h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">Goal forecast</h2><p className="text-sm font-medium text-slate-600 dark:text-slate-300">Predictions and daily pressure for your most important targets.</p></div>
                    </div>
                    <div className="mt-6 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
                        <div className="h-[280px]">
                            {data?.goalStats?.total ? <Bar data={goalStatusData} options={{ ...chartOptions, plugins: { ...chartOptions.plugins, legend: { display: false } } }} /> : <div className="app-card-soft flex h-full items-center justify-center text-sm font-medium text-slate-600 dark:text-slate-300">{t('analytics_no_goals_body')}</div>}
                        </div>
                        <div className="space-y-4">
                            {(data?.forecast || []).length ? data.forecast.map((goal) => (
                                <div key={goal.goalId} className="app-card-soft p-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <p className="text-xs font-black uppercase tracking-[0.18em] text-learning">{goal.subject}</p>
                                            <p className="mt-2 font-display text-xl font-black text-slate-950 dark:text-white">{goal.topic}</p>
                                        </div>
                                        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] text-slate-700 dark:bg-slate-800 dark:text-slate-300">{formatRiskLabel(goal.riskLevel)}</span>
                                    </div>
                                    <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">{goal.projectedOutcome}</p>
                                    <p className="mt-1 text-xs font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">{goal.daysLeft ?? 'No'} days left</p>
                                </div>
                            )) : <div className="app-card-soft p-4 text-sm font-medium text-slate-600 dark:text-slate-300">Create goals to start seeing forecasts.</div>}
                        </div>
                    </div>
                </article>

                <article className="app-card p-6 sm:p-7">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600 dark:text-amber-300"><Lightbulb size={18} /></div>
                        <div><h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">Smart signals</h2><p className="text-sm font-medium text-slate-600 dark:text-slate-300">The most useful patterns to act on before your next session.</p></div>
                    </div>
                    <div className="mt-6 space-y-4">
                        <div className="app-card-soft p-4">
                            <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Best focus window</p>
                            <p className="mt-2 font-display text-2xl font-black text-slate-950 dark:text-white">{data?.subjectInsights?.bestWindowLabel || 'Still learning your best hour'}</p>
                        </div>
                        <div className="app-card-soft p-4">
                            <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Under-focused subjects</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                                {neglectedSubjects.length ? neglectedSubjects.map((subject) => <span key={subject.subject} className="app-pill">{subject.subject}</span>) : <span className="text-sm font-medium text-slate-600 dark:text-slate-300">No obvious blind spot right now.</span>}
                            </div>
                        </div>
                        <div className="app-card-soft p-4">
                            <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Revision readiness</p>
                            <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{data?.noteInsights?.flashcardCount || 0} flashcards / {data?.noteInsights?.quizCount || 0} quiz checks generated from your notes.</p>
                        </div>
                    </div>
                </article>
            </section>

            <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
                <article className="app-card p-6 sm:p-7">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-rose-500/10 p-3 text-rose-600 dark:text-rose-300"><AlertTriangle size={18} /></div>
                        <div><h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">Exam urgency</h2><p className="text-sm font-medium text-slate-600 dark:text-slate-300">Reverse-planned exam alerts that need attention now.</p></div>
                    </div>
                    <div className="mt-6 space-y-4">
                        {examAlerts.length ? examAlerts.map((alert, index) => <div key={`${alert.examId}-${index}`} className="app-card-soft p-4"><p className="text-sm font-semibold leading-6 text-slate-700 dark:text-slate-200">{alert.message}</p></div>) : <div className="app-card-soft p-4 text-sm font-medium text-slate-600 dark:text-slate-300">No urgent exam alerts right now.</div>}
                    </div>
                </article>

                <article className="app-card p-6 sm:p-7">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-learning/10 p-3 text-learning"><Sparkles size={18} /></div>
                        <div><h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">{t('study_guidance')}</h2><p className="text-sm font-medium text-slate-600 dark:text-slate-300">Actionable prompts based on streaks, goals, exams, and subject balance.</p></div>
                    </div>
                    <div className="mt-6 space-y-3">
                        {(data?.guidance?.length ? data.guidance : [{ message: t('analytics_guidance_empty'), type: 'tip' }]).map((tip, index) => (
                            <div key={`${tip.message}-${index}`} className="app-card-soft p-4">
                                <p className="text-sm font-semibold leading-6 text-slate-700 dark:text-slate-200">{tip.message}</p>
                            </div>
                        ))}
                    </div>
                    {data?.goalInsights?.[0] && <div className="app-card-soft mt-6 p-4"><p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Top daily pressure</p><p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{data.goalInsights[0].topic} needs about {formatHourValue(data.goalInsights[0].requiredDailyHours)} per day.</p></div>}
                </article>
            </section>
        </div>
    );
};

export default Analytics;
