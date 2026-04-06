import React from 'react';
import { cn } from '../../utils/cn';

const PageHeader = ({ eyebrow, title, description, actions, className }) => {
    return (
        <header className={cn('flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between', className)}>
            <div className="max-w-3xl space-y-3">
                {eyebrow && (
                    <p className="text-xs font-black uppercase tracking-[0.24em] text-learning">
                        {eyebrow}
                    </p>
                )}
                <div className="space-y-2">
                    <h1 className="font-display text-4xl font-black tracking-tight text-slate-950 dark:text-white sm:text-5xl">
                        {title}
                    </h1>
                    {description && (
                        <p className="max-w-2xl text-base font-medium leading-7 text-slate-600 dark:text-slate-300 sm:text-lg">
                            {description}
                        </p>
                    )}
                </div>
            </div>

            {actions && (
                <div className="flex flex-wrap items-center gap-3">
                    {actions}
                </div>
            )}
        </header>
    );
};

export default PageHeader;
