import React from 'react';
import { BookOpen, Sparkles, Target, TimerReset } from 'lucide-react';
import LanguageSelect from '../ui/LanguageSelect';
import ThemeToggle from '../ui/ThemeToggle';
import { useLanguage } from '../../hooks/useLanguage';

const AuthLayout = ({ title, description, children, footer }) => {
    const { t } = useLanguage();

    const highlights = [
        {
            icon: <Target size={18} />,
            title: t('auth_highlight_focus_title'),
            body: t('auth_highlight_focus_body'),
        },
        {
            icon: <TimerReset size={18} />,
            title: t('auth_highlight_rhythm_title'),
            body: t('auth_highlight_rhythm_body'),
        },
        {
            icon: <Sparkles size={18} />,
            title: t('auth_highlight_guidance_title'),
            body: t('auth_highlight_guidance_body'),
        },
    ];

    return (
        <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(79,70,229,0.18),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.16),_transparent_28%)] px-4 py-6 dark:bg-[radial-gradient(circle_at_top_left,_rgba(79,70,229,0.22),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.18),_transparent_28%),linear-gradient(180deg,_#0f172a,_#111827)] sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl justify-end gap-3">
                <ThemeToggle />
                <LanguageSelect />
            </div>

            <div className="mx-auto mt-6 grid min-h-[calc(100vh-7rem)] max-w-7xl gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
                <section className="app-card relative overflow-hidden px-7 py-8 sm:px-10 sm:py-12 lg:min-h-[680px] lg:px-12">
                    <div className="absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle_at_top,_rgba(79,70,229,0.18),_transparent_65%)] dark:bg-[radial-gradient(circle_at_top,_rgba(125,211,252,0.14),_transparent_60%)]" />

                    <div className="relative flex h-full flex-col justify-between gap-10">
                        <div className="space-y-8">
                            <div className="inline-flex items-center gap-3 rounded-full border border-learning/20 bg-learning/10 px-4 py-2 text-sm font-black uppercase tracking-[0.2em] text-learning">
                                <BookOpen size={16} />
                                <span>SmartStudy</span>
                            </div>

                            <div className="space-y-5">
                                <p className="text-sm font-black uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
                                    {t('auth_eyebrow')}
                                </p>
                                <h1 className="max-w-2xl font-display text-4xl font-black tracking-tight text-slate-950 dark:text-white sm:text-5xl lg:text-6xl">
                                    {t('auth_hero_title')}
                                </h1>
                                <p className="max-w-xl text-base font-medium leading-8 text-slate-600 dark:text-slate-300 sm:text-lg">
                                    {t('auth_hero_body')}
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            {highlights.map((highlight) => (
                                <div key={highlight.title} className="rounded-[1.75rem] border border-slate-200/70 bg-white/80 p-5 shadow-sm dark:border-dark-border dark:bg-slate-900/40">
                                    <div className="mb-4 inline-flex rounded-2xl bg-learning/10 p-3 text-learning">
                                        {highlight.icon}
                                    </div>
                                    <h2 className="font-display text-lg font-black text-slate-900 dark:text-white">
                                        {highlight.title}
                                    </h2>
                                    <p className="mt-2 text-sm font-medium leading-6 text-slate-600 dark:text-slate-300">
                                        {highlight.body}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="app-card px-6 py-8 sm:px-8 sm:py-10 lg:px-10">
                    <div className="mx-auto max-w-lg">
                        <div className="space-y-3">
                            <p className="text-xs font-black uppercase tracking-[0.24em] text-learning">
                                {t('auth_form_eyebrow')}
                            </p>
                            <h2 className="font-display text-3xl font-black tracking-tight text-slate-950 dark:text-white sm:text-4xl">
                                {title}
                            </h2>
                            <p className="text-base font-medium leading-7 text-slate-600 dark:text-slate-300">
                                {description}
                            </p>
                        </div>

                        <div className="mt-8">{children}</div>
                        {footer && <div className="mt-8 border-t border-slate-200/70 pt-6 dark:border-dark-border">{footer}</div>}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default AuthLayout;
