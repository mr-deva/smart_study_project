import React, { useState, useEffect } from 'react';
import { aiService } from '../../services/api';
import { Sparkles, Calendar, Clock, AlertCircle } from 'lucide-react';

const AiTimetable = () => {
    const [timetable, setTimetable] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchTimetable();
    }, []);

    const fetchTimetable = async () => {
        try {
            setLoading(true);
            const data = await aiService.getTimetable();
            setTimetable(Array.isArray(data) ? data : []);
            setError(null);
        } catch {
            setError('Could not generate plan.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return (
        <div className="bg-white dark:bg-dark-card p-6 rounded-3xl border border-gray-100 dark:border-dark-border shadow-sm animate-pulse h-64">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4"></div>
            <div className="space-y-3">
                {[1, 2, 3].map(i => (
                    <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800 rounded-xl"></div>
                ))}
            </div>
        </div>
    );

    return (
        <section className="bg-white dark:bg-dark-card p-6 md:p-8 rounded-3xl border border-gray-100 dark:border-dark-border shadow-sm h-full">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-2">
                    <Sparkles className="text-purple-500" size={24} />
                    <h2 className="text-xl font-display font-bold text-gray-800 dark:text-white">AI Daily Plan</h2>
                </div>
                <button
                    onClick={fetchTimetable}
                    className="text-sm text-purple-600 dark:text-purple-400 font-bold hover:underline"
                >
                    Regenerate
                </button>
            </div>

            {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/10 text-red-600 rounded-xl flex items-center gap-2">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            {!loading && !error && timetable.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                    <Calendar size={48} className="mx-auto mb-2 opacity-50" />
                    <p>No active goals found. Set new goals to generate a plan!</p>
                </div>
            )}

            <div className="space-y-4">
                {timetable.map((slot, idx) => (
                    <div
                        key={idx}
                        className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-500/30 transition-all cursor-default group"
                    >
                        <div className="flex items-center gap-4">
                            <div className="bg-white dark:bg-slate-700 px-3 py-2 rounded-lg text-slate-900 dark:text-white font-bold text-sm shadow-sm border border-slate-100 dark:border-slate-600 min-w-[80px] text-center">
                                {new Date(slot.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                            <div>
                                <h4 className="font-bold text-gray-900 dark:text-white">{slot.subject}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{slot.topic} • {slot.duration}m</p>
                            </div>
                        </div>
                        <div className="text-purple-500 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Clock size={18} />
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};

export default AiTimetable;
