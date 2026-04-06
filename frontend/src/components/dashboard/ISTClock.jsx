import React, { useState, useEffect } from 'react';
import { formatDate } from '../../utils/formatters';

const ISTClock = () => {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const dateString = formatDate(time);

    const timeStringWithSeconds = time.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    });

    return (
        <div className="flex items-center bg-indigo-50 dark:bg-indigo-900/10 border-2 border-indigo-500/20 px-4 py-2 rounded-xl shadow-sm hover:border-indigo-500 transition-all">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse mr-3" />
            <div className="flex flex-col items-start leading-tight">
                <div className="text-[10px] font-black text-slate-900 dark:text-slate-100 uppercase tracking-widest">
                    {dateString}
                </div>
                <div className="text-base md:text-lg font-mono font-black text-indigo-600 dark:text-indigo-400 tracking-tighter whitespace-nowrap">
                    {timeStringWithSeconds}
                </div>
            </div>
        </div>
    );
};

export default ISTClock;
