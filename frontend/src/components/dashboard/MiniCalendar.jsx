import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, MousePointer2 } from 'lucide-react';
import { examService, goalService } from '../../services/api';
import { parseDateValue } from '../../utils/formatters';

const MiniCalendar = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [goals, setGoals] = useState([]);
    const [exams, setExams] = useState([]);
    const today = new Date();

    const matchesCalendarDay = (value, year, month, day) => {
        const parsed = parseDateValue(value);

        if (!parsed) {
            return false;
        }

        return parsed.getDate() === day && parsed.getMonth() === month && parsed.getFullYear() === year;
    };

    useEffect(() => {
        const fetch = async () => {
            try {
                const [goalData, examData] = await Promise.all([
                    goalService.getGoals(),
                    examService.getExams(),
                ]);
                setGoals(Array.isArray(goalData) ? goalData : []);
                setExams(Array.isArray(examData) ? examData : []);
            } catch (e) {
                console.error(e);
            }
        };
        fetch();
    }, []);

    const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const prevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthName = currentDate.toLocaleString('default', { month: 'long' });

    const days = [];
    const totalDays = daysInMonth(year, month);
    const startDay = firstDayOfMonth(year, month);

    // Add empty slots for the beginning of the month
    for (let i = 0; i < startDay; i++) {
        days.push(<div key={`empty-${i}`} className="h-8 w-8" />);
    }

    // Add actual days
    for (let d = 1; d <= totalDays; d++) {
        const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
        const hasGoal = goals.some((goal) => matchesCalendarDay(goal.deadline, year, month, d));
        const hasExam = exams.some((exam) => {
            const subjectEntries = Array.isArray(exam.subjectPlans) && exam.subjectPlans.length
                ? exam.subjectPlans
                : exam.subjects || [];

            if (!subjectEntries.length) {
                return matchesCalendarDay(exam.examDate, year, month, d);
            }

            return subjectEntries.some((subject) => matchesCalendarDay(subject.examDate || exam.examDate, year, month, d));
        });

        days.push(
            <div
                key={d}
                className={`h-8 w-8 flex flex-col items-center justify-center rounded-lg text-sm font-bold transition-all relative
                    ${isToday
                        ? 'bg-indigo-500 text-white shadow-lg'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}`}
            >
                {d}
                {(hasGoal || hasExam) && (
                    <div className="mt-0.5 flex items-center gap-0.5">
                        {hasGoal && <div className={`h-1 w-1 rounded-full ${isToday ? 'bg-white' : 'bg-indigo-500'}`} />}
                        {hasExam && <div className={`h-1 w-1 rounded-full ${isToday ? 'bg-amber-200' : 'bg-rose-500'}`} />}
                    </div>
                )}
            </div>
        );
    }

    const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

    return (
        <div className="bg-white dark:bg-dark-card p-4 rounded-3xl border-2 border-indigo-500 shadow-sm w-full max-w-[260px]">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-1">
                        <CalendarIcon size={18} className="text-indigo-500" />
                        <MousePointer2 size={14} className="text-indigo-400 transform rotate-12" />
                    </div>
                    <span className="font-black text-slate-800 dark:text-white uppercase tracking-tighter text-sm">
                        {monthName} {year}
                    </span>
                </div>
                <div className="flex space-x-1">
                    <button
                        onClick={prevMonth}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-400"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <button
                        onClick={nextMonth}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-400"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {weekDays.map((day, idx) => (
                    <div key={idx} className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {days}
            </div>
        </div>
    );
};

export default MiniCalendar;
