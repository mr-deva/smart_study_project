import React from 'react';
import { Globe2 } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../../constants/languages';
import { useLanguage } from '../../hooks/useLanguage';
import { cn } from '../../utils/cn';

const LanguageSelect = ({ className, compact = false }) => {
    const { language, changeLanguage } = useLanguage();

    return (
        <label
            className={cn(
                'inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:border-learning/40 dark:border-dark-border dark:bg-dark-card/80 dark:text-slate-200',
                compact && 'px-2.5 py-2',
                className,
            )}
        >
            <Globe2 size={16} className="shrink-0 text-learning" />
            <select
                value={language}
                onChange={(event) => changeLanguage(event.target.value)}
                className="bg-transparent text-sm font-semibold outline-none"
                aria-label="Select language"
            >
                {LANGUAGE_OPTIONS.map((option) => (
                    <option key={option.code} value={option.code} className="bg-white text-slate-900 dark:bg-dark-card dark:text-white">
                        {option.name}
                    </option>
                ))}
            </select>
        </label>
    );
};

export default LanguageSelect;
