import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
    CalendarDays,
    Flag,
    Loader2,
    Plus,
    Play,
    Target,
    Trash2,
    X,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { goalService } from '../services/api';
import { useLanguage } from '../hooks/useLanguage';
import { clampPercentage, formatDate, formatHourValue, formatRiskLabel, getDaysUntil } from '../utils/formatters';

const emptyGoal = {
    subject: '',
    topic: '',
    targetHours: '',
    deadline: '',
    priority: 'medium',
};

const riskWeight = {
    behind: 4,
    'at-risk': 3,
    'on-track': 2,
    ahead: 1,
};

const Goals = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [searchParams] = useSearchParams();
    const [goals, setGoals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showAdd, setShowAdd] = useState(false);
    const [newGoal, setNewGoal] = useState(emptyGoal);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadGoals = async () => {
            try {
                setLoading(true);
                setError('');
                const data = await goalService.getGoals();
                setGoals(Array.isArray(data) ? data : []);
            } catch (err) {
                setError(err.message || t('goals_load_failed'));
            } finally {
                setLoading(false);
            }
        };

        loadGoals();
    }, [t]);

    useEffect(() => {
        if (searchParams.get('add') === 'true') {
            setShowAdd(true);
        }
    }, [searchParams]);

    const stats = useMemo(() => {
        const total = goals.length;
        const completed = goals.filter((goal) => goal.status === 'completed').length;
        const inProgress = goals.filter((goal) => goal.status !== 'completed').length;
        const dueSoon = goals.filter((goal) => {
            const daysRemaining = getDaysUntil(goal.deadline);
            return daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 3 && goal.status !== 'completed';
        }).length;
        const atRisk = goals.filter((goal) => goal.riskLevel === 'at-risk' || goal.riskLevel === 'behind').length;

        return { total, completed, inProgress, dueSoon, atRisk };
    }, [goals]);

    const sortedGoals = useMemo(
        () => [...goals].sort((left, right) => {
            if ((riskWeight[right.riskLevel] || 0) !== (riskWeight[left.riskLevel] || 0)) {
                return (riskWeight[right.riskLevel] || 0) - (riskWeight[left.riskLevel] || 0);
            }

            return new Date(left.deadline) - new Date(right.deadline);
        }),
        [goals],
    );

    const closeModal = () => {
        setShowAdd(false);
        setNewGoal(emptyGoal);
    };

    const handleAddGoal = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');

        try {
            const createdGoal = await goalService.createGoal({
                ...newGoal,
                targetHours: Number(newGoal.targetHours),
            });

            setGoals((current) => [...current, createdGoal]);
            closeModal();
        } catch (err) {
            setError(err.message || t('goals_create_failed'));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await goalService.deleteGoal(id);
            setGoals((current) => current.filter((goal) => goal._id !== id));
        } catch (err) {
            setError(err.message || t('goals_delete_failed'));
        }
    };

    const startGoalBlock = (goal) => {
        const params = new URLSearchParams({
            goalId: goal._id,
            subject: goal.subject,
            duration: String(goal.suggestedSessionMinutes || 45),
        });

        navigate(`/session?${params.toString()}`);
    };

    return (
        <div className="space-y-8">
            <PageHeader
                eyebrow={t('goals_eyebrow')}
                title="Turn every goal into a plan you can actually finish"
                description="See deadline risk early, break work into milestones, and jump straight into the next focus block."
                actions={(
                    <button type="button" className="app-button-primary" onClick={() => setShowAdd(true)}>
                        <Plus size={16} />
                        <span>{t('add_goal')}</span>
                    </button>
                )}
            />

            {error && (
                <div className="app-card rounded-[1.6rem] border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
                    {error}
                </div>
            )}

            <section className="grid gap-5 lg:grid-cols-4">
                {[
                    { label: t('goals_total_label'), value: stats.total, detail: t('goals_total_detail') },
                    { label: t('goals_in_progress_label'), value: stats.inProgress, detail: 'Targets still moving and needing study time.' },
                    { label: 'At risk', value: stats.atRisk, detail: 'Goals that need a protected daily block.' },
                    { label: t('goals_due_soon_label'), value: stats.dueSoon, detail: t('goals_due_soon_detail') },
                ].map((card) => (
                    <article key={card.label} className="app-card p-6">
                        <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">{card.label}</p>
                        <p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">{card.value}</p>
                        <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{card.detail}</p>
                    </article>
                ))}
            </section>

            {loading ? (
                <div className="app-card flex justify-center p-20">
                    <Loader2 size={42} className="animate-spin text-learning" />
                </div>
            ) : sortedGoals.length === 0 ? (
                <div className="app-card px-6 py-14 text-center">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-learning/10 text-learning">
                        <Target size={32} />
                    </div>
                    <h2 className="mt-6 font-display text-3xl font-black text-slate-950 dark:text-white">
                        {t('no_goals')}
                    </h2>
                    <p className="mx-auto mt-3 max-w-xl text-base font-medium text-slate-600 dark:text-slate-300">
                        {t('goals_empty_description')}
                    </p>
                    <button type="button" className="app-button-primary mt-6" onClick={() => setShowAdd(true)}>
                        <Plus size={16} />
                        <span>{t('create_first_goal')}</span>
                    </button>
                </div>
            ) : (
                <section className="grid gap-6 xl:grid-cols-2">
                    {sortedGoals.map((goal) => {
                        const completedHours = Number(goal.completedHours || 0);
                        const targetHours = Number(goal.targetHours || 0);
                        const progress = targetHours ? clampPercentage((completedHours / targetHours) * 100) : 0;
                        const daysRemaining = getDaysUntil(goal.deadline);

                        return (
                            <article key={goal._id} className="app-card glass-shine p-6 sm:p-7">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap gap-2">
                                            <span className="app-pill">{goal.subject}</span>
                                            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                                {goal.priority}
                                            </span>
                                            <span className="rounded-full bg-learning/10 px-3 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-learning">
                                                {formatRiskLabel(goal.riskLevel)}
                                            </span>
                                        </div>
                                        <div>
                                            <h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">
                                                {goal.topic}
                                            </h2>
                                            <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                                                {targetHours} total hours with {formatHourValue(goal.requiredDailyHours)} needed per day.
                                            </p>
                                        </div>
                                    </div>

                                    <button type="button" className="app-button-primary" onClick={() => startGoalBlock(goal)}>
                                        <Play size={16} />
                                        <span>Start block</span>
                                    </button>
                                </div>

                                <div className="mt-7 grid gap-4 sm:grid-cols-3">
                                    <div className="app-card-soft p-4">
                                        <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                                            {t('goals_progress_label')}
                                        </p>
                                        <p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">
                                            {progress}%
                                        </p>
                                        <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                                            {completedHours} / {targetHours}h
                                        </p>
                                    </div>
                                    <div className="app-card-soft p-4">
                                        <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                                            Expected
                                        </p>
                                        <p className="mt-3 font-display text-3xl font-black text-slate-950 dark:text-white">
                                            {goal.expectedProgress || 0}%
                                        </p>
                                        <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                                            Where this goal should be by now.
                                        </p>
                                    </div>
                                    <div className="app-card-soft p-4">
                                        <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                                            {t('deadline')}
                                        </p>
                                        <p className="mt-3 font-display text-2xl font-black text-slate-950 dark:text-white">
                                            {formatDate(goal.deadline)}
                                        </p>
                                        <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                                            {daysRemaining === null
                                                ? t('goals_deadline_unknown')
                                                : daysRemaining < 0
                                                    ? t('goals_deadline_passed')
                                                    : t('goals_days_left', { days: daysRemaining })}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-600 dark:text-slate-300">
                                        <span>{t('goals_completion_bar_label')}</span>
                                        <span>{progress}%</span>
                                    </div>
                                    <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800">
                                        <div
                                            className="h-3 rounded-full bg-gradient-to-r from-learning to-sky-500 transition-all"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="mt-6 rounded-[1.6rem] border border-slate-200/70 p-4 dark:border-dark-border">
                                    <div className="flex items-center gap-2">
                                        <Flag size={16} className="text-learning" />
                                        <p className="text-sm font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300">Milestones</p>
                                    </div>
                                    <div className="mt-4 space-y-3">
                                        {(goal.milestones || []).slice(0, 4).map((milestone, index) => (
                                            <div key={`${milestone.title}-${index}`} className="app-card-soft p-4">
                                                <div className="flex items-start justify-between gap-4">
                                                    <div>
                                                        <p className="font-semibold text-slate-800 dark:text-slate-100">{milestone.title}</p>
                                                        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                                                            {formatDate(milestone.targetDate)} • {milestone.completedHours}/{milestone.targetHours}h
                                                        </p>
                                                    </div>
                                                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                        {milestone.status}
                                                    </span>
                                                </div>
                                                <div className="mt-3 h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                                                    <div
                                                        className="h-2 rounded-full bg-gradient-to-r from-learning to-sky-500"
                                                        style={{ width: `${clampPercentage(milestone.progressPercentage)}%` }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-5 dark:border-dark-border">
                                    <div className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                                        <CalendarDays size={16} />
                                        <span>{goal.nextMilestone?.title || t('goals_keep_momentum')}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(goal._id)}
                                        className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-600 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
                                    >
                                        <Trash2 size={16} />
                                        <span>{t('goals_delete_action')}</span>
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </section>
            )}

            <AnimatePresence>
                {showAdd && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                        <div className="app-card w-full max-w-2xl p-6 sm:p-8">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <p className="text-xs font-black uppercase tracking-[0.24em] text-learning">{t('goals_modal_eyebrow')}</p>
                                    <h2 className="mt-2 font-display text-3xl font-black text-slate-950 dark:text-white">
                                        {t('new_goal')}
                                    </h2>
                                    <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                                        New goals automatically get milestones and risk tracking from day one.
                                    </p>
                                </div>

                                <button type="button" onClick={closeModal} className="rounded-full border border-slate-200 p-3 text-slate-500 dark:border-dark-border dark:text-slate-300">
                                    <X size={18} />
                                </button>
                            </div>

                            <form className="mt-8 space-y-5" onSubmit={handleAddGoal}>
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 dark:text-slate-200">{t('subject')}</label>
                                        <input
                                            type="text"
                                            required
                                            value={newGoal.subject}
                                            onChange={(event) => setNewGoal((current) => ({ ...current, subject: event.target.value }))}
                                            placeholder={t('goals_subject_placeholder')}
                                            className="app-input"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 dark:text-slate-200">{t('topic')}</label>
                                        <input
                                            type="text"
                                            required
                                            value={newGoal.topic}
                                            onChange={(event) => setNewGoal((current) => ({ ...current, topic: event.target.value }))}
                                            placeholder={t('goals_topic_placeholder')}
                                            className="app-input"
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-5 sm:grid-cols-3">
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 dark:text-slate-200">{t('target_hours')}</label>
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={newGoal.targetHours}
                                            onChange={(event) => setNewGoal((current) => ({ ...current, targetHours: event.target.value }))}
                                            placeholder="12"
                                            className="app-input"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 dark:text-slate-200">{t('deadline')}</label>
                                        <input
                                            type="date"
                                            required
                                            value={newGoal.deadline}
                                            onChange={(event) => setNewGoal((current) => ({ ...current, deadline: event.target.value }))}
                                            className="app-input"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 dark:text-slate-200">Priority</label>
                                        <select
                                            value={newGoal.priority}
                                            onChange={(event) => setNewGoal((current) => ({ ...current, priority: event.target.value }))}
                                            className="app-input"
                                        >
                                            <option value="low">Low</option>
                                            <option value="medium">Medium</option>
                                            <option value="high">High</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="flex flex-wrap justify-end gap-3 pt-2">
                                    <button type="button" className="app-button-secondary" onClick={closeModal}>
                                        <span>{t('cancel_action')}</span>
                                    </button>
                                    <button type="submit" disabled={saving} className="app-button-primary">
                                        {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                                        <span>{t('create_goal')}</span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Goals;
