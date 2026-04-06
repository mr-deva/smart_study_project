import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
    BookOpen,
    CalendarDays,
    ChartNoAxesColumn,
    LayoutDashboard,
    LogOut,
    Menu,
    NotebookPen,
    Settings2,
    Target,
    Timer,
    X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { cn } from '../../utils/cn';
import LanguageSelect from '../ui/LanguageSelect';
import ThemeToggle from '../ui/ThemeToggle';

const AppShell = ({ children }) => {
    const { pathname } = useLocation();
    const { logout, user } = useAuth();
    const { t } = useLanguage();
    const [menuOpen, setMenuOpen] = useState(false);

    const navItems = [
        { label: t('dashboard'), path: '/', icon: <LayoutDashboard size={18} /> },
        { label: t('session'), path: '/session', icon: <Timer size={18} /> },
        { label: t('goals'), path: '/goals', icon: <Target size={18} /> },
        { label: t('analytics'), path: '/analytics', icon: <ChartNoAxesColumn size={18} /> },
        { label: t('calendar'), path: '/calendar', icon: <CalendarDays size={18} /> },
        { label: t('notes_label'), path: '/notes', icon: <NotebookPen size={18} /> },
        { label: t('settings'), path: '/profile', icon: <Settings2 size={18} /> },
    ];

    return (
        <div className="min-h-screen bg-transparent">
            <div className="lg:hidden">
                <div className="sticky top-0 z-40 border-b border-white/70 bg-white/80 px-4 py-4 backdrop-blur-xl dark:border-dark-border dark:bg-dark-bg/80">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
                        <button
                            type="button"
                            onClick={() => setMenuOpen(true)}
                            className="inline-flex rounded-2xl border border-slate-200/80 bg-white/90 p-3 text-slate-700 shadow-sm dark:border-dark-border dark:bg-dark-card dark:text-white"
                            aria-label="Open navigation"
                        >
                            <Menu size={18} />
                        </button>

                        <Link to="/" className="inline-flex items-center gap-3">
                            <div className="rounded-2xl bg-learning p-3 text-white shadow-lg shadow-learning/25">
                                <BookOpen size={18} />
                            </div>
                            <div>
                                <p className="font-display text-lg font-black tracking-tight text-slate-900 dark:text-white">SmartStudy</p>
                                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                                    {t('app_shell_badge')}
                                </p>
                            </div>
                        </Link>

                        <div className="flex items-center gap-2">
                            <ThemeToggle compact />
                            <LanguageSelect compact />
                        </div>
                    </div>
                </div>
            </div>

            <div className="mx-auto flex min-h-screen max-w-[1600px]">
                <aside className="sticky top-0 hidden h-screen w-[300px] shrink-0 border-r border-white/70 bg-white/75 px-6 py-6 backdrop-blur-xl dark:border-dark-border dark:bg-dark-card/75 lg:flex lg:flex-col">
                    <Link to="/" className="inline-flex items-center gap-4 rounded-[2rem] border border-slate-200/70 bg-white/80 px-5 py-4 shadow-sm dark:border-dark-border dark:bg-slate-900/40">
                        <div className="rounded-2xl bg-learning p-4 text-white shadow-lg shadow-learning/25">
                            <BookOpen size={20} />
                        </div>
                        <div>
                            <p className="font-display text-2xl font-black tracking-tight text-slate-950 dark:text-white">SmartStudy</p>
                            <p className="text-xs font-black uppercase tracking-[0.26em] text-slate-500 dark:text-slate-400">
                                {t('app_shell_badge')}
                            </p>
                        </div>
                    </Link>

                    <nav className="mt-8 flex-1 space-y-2">
                        {navItems.map(({ label, path, icon }) => {
                            const active = pathname === path;

                            return (
                                <Link
                                    key={path}
                                    to={path}
                                    className={cn(
                                        'flex items-center gap-4 rounded-[1.5rem] px-4 py-3.5 text-sm font-bold transition',
                                        active
                                            ? 'bg-learning text-white shadow-lg shadow-learning/25'
                                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white',
                                    )}
                                >
                                    <span className={cn(
                                        'inline-flex rounded-2xl p-2.5',
                                        active ? 'bg-white/20' : 'bg-slate-100 text-learning dark:bg-slate-800/80',
                                    )}>
                                        {icon}
                                    </span>
                                    <span>{label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="space-y-4">
                        <div className="rounded-[1.75rem] border border-slate-200/70 bg-white/80 p-4 shadow-sm dark:border-dark-border dark:bg-slate-900/40">
                            <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
                                {t('signed_in_as')}
                            </p>
                            <p className="mt-3 font-display text-xl font-black text-slate-950 dark:text-white">
                                {user?.name || t('focus_student')}
                            </p>
                            <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                                {user?.email || t('demo_ready_companion')}
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <ThemeToggle className="flex-1 justify-center" />
                            <LanguageSelect className="flex-1 justify-center" />
                        </div>

                        <button
                            type="button"
                            onClick={logout}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-[1.5rem] border border-red-200 bg-red-50 px-4 py-3 font-bold text-red-600 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
                        >
                            <LogOut size={16} />
                            <span>{t('logout')}</span>
                        </button>
                    </div>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <main className="app-page flex-1">{children}</main>
                </div>
            </div>

            {menuOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <button
                        type="button"
                        className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
                        onClick={() => setMenuOpen(false)}
                        aria-label="Close navigation overlay"
                    />
                    <div className="relative h-full w-[86vw] max-w-sm border-r border-slate-200/80 bg-white p-5 shadow-2xl dark:border-dark-border dark:bg-dark-card">
                        <div className="flex items-center justify-between">
                            <Link to="/" className="inline-flex items-center gap-3" onClick={() => setMenuOpen(false)}>
                                <div className="rounded-2xl bg-learning p-3 text-white shadow-lg shadow-learning/25">
                                    <BookOpen size={18} />
                                </div>
                                <div>
                                    <p className="font-display text-xl font-black tracking-tight text-slate-950 dark:text-white">SmartStudy</p>
                                    <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                                        {t('app_shell_badge')}
                                    </p>
                                </div>
                            </Link>

                            <button
                                type="button"
                                onClick={() => setMenuOpen(false)}
                                className="rounded-2xl border border-slate-200/80 bg-white p-3 text-slate-700 shadow-sm dark:border-dark-border dark:bg-dark-card dark:text-white"
                                aria-label="Close navigation"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <nav className="mt-8 space-y-2">
                            {navItems.map(({ label, path, icon }) => {
                                const active = pathname === path;

                                return (
                                    <Link
                                        key={path}
                                        to={path}
                                        onClick={() => setMenuOpen(false)}
                                        className={cn(
                                            'flex items-center gap-4 rounded-[1.4rem] px-4 py-3.5 text-sm font-bold transition',
                                            active
                                                ? 'bg-learning text-white shadow-lg shadow-learning/20'
                                                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                                        )}
                                    >
                                        {icon}
                                        <span>{label}</span>
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="mt-8 space-y-4 rounded-[1.7rem] border border-slate-200/70 bg-slate-50 p-4 dark:border-dark-border dark:bg-slate-900/50">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
                                    {t('signed_in_as')}
                                </p>
                                <p className="mt-2 font-display text-xl font-black text-slate-950 dark:text-white">{user?.name || t('focus_student')}</p>
                            </div>
                            <div className="flex gap-3">
                                <ThemeToggle className="flex-1 justify-center" />
                                <LanguageSelect className="flex-1 justify-center" />
                            </div>
                            <button
                                type="button"
                                onClick={logout}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-[1.3rem] border border-red-200 bg-red-50 px-4 py-3 font-bold text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
                            >
                                <LogOut size={16} />
                                <span>{t('logout')}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AppShell;
