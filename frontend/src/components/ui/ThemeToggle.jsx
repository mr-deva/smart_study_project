import React from 'react';
import { Moon, SunMedium } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { cn } from '../../utils/cn';

const ThemeToggle = ({ className, compact = false }) => {
    const { theme, toggleTheme } = useTheme();
    const isDark = theme === 'dark';

    return (
        <button
            type="button"
            onClick={toggleTheme}
            className={cn(
                'inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:border-learning/40 hover:text-learning dark:border-dark-border dark:bg-dark-card/80 dark:text-slate-200',
                compact && 'px-2.5 py-2',
                className,
            )}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
            {isDark ? <SunMedium size={16} /> : <Moon size={16} />}
            {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
        </button>
    );
};

export default ThemeToggle;
