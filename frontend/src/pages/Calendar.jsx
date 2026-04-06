import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Calendar as CalendarIcon, ChevronLeft, ChevronRight, ClipboardCheck, GraduationCap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import { useLanguage } from '../hooks/useLanguage';
import { examService, goalService } from '../services/api';
import { formatDate, parseDateValue } from '../utils/formatters';

const toDayKey = (value) => {
    const parsed = parseDateValue(value);

    if (!parsed) {
        return '';
    }

    return `${parsed.getFullYear()}-${parsed.getMonth()}-${parsed.getDate()}`;
};

const CalendarPage = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [goals, setGoals] = useState([]);
    const [exams, setExams] = useState([]);
    const todayKey = toDayKey(new Date());

    useEffect(() => {
        const fetchCalendarData = async () => {
            try {
                const [goalData, examData] = await Promise.all([
                    goalService.getGoals(),
                    examService.getExams(),
                ]);
                setGoals(Array.isArray(goalData) ? goalData : []);
                setExams(Array.isArray(examData) ? examData : []);
            } catch (err) {
                console.error(err);
            }
        };

        fetchCalendarData();
    }, []);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthName = currentDate.toLocaleString('default', { month: 'long' });

    const normalizedEvents = useMemo(() => {
        const goalEvents = goals
            .filter((goal) => goal.deadline)
            .map((goal) => ({
                id: `goal-${goal._id}`,
                type: 'goal',
                date: goal.deadline,
                dayKey: toDayKey(goal.deadline),
                label: goal.subject || 'Goal',
                title: goal.topic || 'Goal deadline',
                subtitle: 'Goal deadline',
            }));

        const examEvents = exams.flatMap((exam) => {
            const subjectEntries = Array.isArray(exam.subjectPlans) && exam.subjectPlans.length
                ? exam.subjectPlans
                : exam.subjects || [];

            if (!subjectEntries.length && exam.examDate) {
                return [{
                    id: `exam-${exam._id}`,
                    type: 'exam',
                    date: exam.examDate,
                    dayKey: toDayKey(exam.examDate),
                    label: exam.name,
                    title: 'Main exam day',
                    subtitle: 'Exam day',
                }];
            }

            return subjectEntries
                .filter((subject) => subject.examDate || exam.examDate)
                .map((subject) => ({
                    id: `exam-${exam._id}-${subject._id || subject.name}`,
                    type: 'exam',
                    date: subject.examDate || exam.examDate,
                    dayKey: toDayKey(subject.examDate || exam.examDate),
                    label: subject.name || exam.name,
                    title: exam.name,
                    subtitle: 'Exam paper',
                }));
        });

        return [...goalEvents, ...examEvents]
            .filter((event) => event.dayKey)
            .sort((left, right) => parseDateValue(left.date) - parseDateValue(right.date));
    }, [exams, goals]);

    const monthEvents = useMemo(() => normalizedEvents.filter((event) => {
        const parsed = parseDateValue(event.date);
        return parsed && parsed.getFullYear() === year && parsed.getMonth() === month;
    }), [month, normalizedEvents, year]);

    const eventsByDay = useMemo(() => monthEvents.reduce((accumulator, event) => {
        if (!accumulator[event.dayKey]) {
            accumulator[event.dayKey] = [];
        }

        accumulator[event.dayKey].push(event);
        return accumulator;
    }, {}), [monthEvents]);

    const monthExamEvents = monthEvents.filter((event) => event.type === 'exam');
    const monthGoalEvents = monthEvents.filter((event) => event.type === 'goal');

    const daysInMonth = (targetYear, targetMonth) => new Date(targetYear, targetMonth + 1, 0).getDate();
    const firstDayOfMonth = (targetYear, targetMonth) => new Date(targetYear, targetMonth, 1).getDay();
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));

    const days = [];
    const totalDays = daysInMonth(year, month);
    const startDay = firstDayOfMonth(year, month);

    for (let i = 0; i < startDay; i += 1) {
        days.push(<div key={`empty-${i}`} className="min-h-[5rem] border-b-2 border-r-2 border-black dark:border-dark-border sm:min-h-[8rem]" />);
    }

    for (let day = 1; day <= totalDays; day += 1) {
        const cellDate = new Date(year, month, day);
        const cellKey = toDayKey(cellDate);
        const isToday = cellKey === todayKey;
        const dayOfWeek = cellDate.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const dayEvents = eventsByDay[cellKey] || [];

        days.push(
            <div
                key={day}
                className={`flex min-h-[5rem] flex-col items-start border-b-2 border-r-2 border-black p-2 transition-colors hover:bg-slate-50 dark:border-dark-border dark:hover:bg-dark-card/50 sm:min-h-[8rem] ${isToday ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : ''}`}
            >
                <span className={`mb-1 flex h-7 w-7 items-center justify-center text-sm font-bold ${isToday ? 'rounded-full bg-indigo-500 text-white shadow-md' : isWeekend ? 'text-red-500' : 'text-slate-800 dark:text-slate-200'}`}>
                    {day}
                </span>
                <div className="scrollbar-none w-full space-y-1 overflow-y-auto max-h-[4.6rem]">
                    {dayEvents.slice(0, 3).map((event) => (
                        <div
                            key={event.id}
                            className={`rounded-md border p-1 text-[10px] font-bold leading-tight sm:text-xs ${event.type === 'exam'
                                ? 'border-rose-200 bg-rose-100 text-rose-700 dark:border-rose-900/40 dark:bg-rose-900/30 dark:text-rose-200'
                                : 'border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/30 dark:text-emerald-200'
                                }`}
                            title={`${event.label} - ${event.title}`}
                        >
                            <p className="truncate">{event.label}</p>
                            <p className="truncate opacity-80">{event.title}</p>
                        </div>
                    ))}
                    {dayEvents.length > 3 && (
                        <div className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                            +{dayEvents.length - 3} more
                        </div>
                    )}
                </div>
            </div>,
        );
    }

    const weekDays = [
        { name: 'Sunday', isWeekend: true },
        { name: 'Monday', isWeekend: false },
        { name: 'Tuesday', isWeekend: false },
        { name: 'Wednesday', isWeekend: false },
        { name: 'Thursday', isWeekend: false },
        { name: 'Friday', isWeekend: false },
        { name: 'Saturday', isWeekend: true },
    ];

    return (
        <div className="space-y-8">
            <PageHeader
                eyebrow={t('calendar')}
                title={`${t('calendar')} ${monthName} ${year}`}
                description="Review goal deadlines and the full exam timetable in one month view."
                actions={(
                    <button onClick={() => navigate(-1)} className="app-button-secondary" type="button">
                        <ArrowLeft size={16} />
                        <span>Back</span>
                    </button>
                )}
            />

            <div className="app-card overflow-hidden">
                <div className="flex flex-col items-center justify-between border-b-2 border-black bg-slate-50 p-8 dark:border-dark-border dark:bg-indigo-900/5 md:flex-row">
                    <div className="mb-4 flex items-center space-x-4 md:mb-0">
                        <div className="rounded-2xl bg-indigo-500 p-4 text-white shadow-lg ring-4 ring-indigo-100 dark:ring-indigo-900/20">
                            <CalendarIcon size={32} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black uppercase tracking-tight text-slate-800 dark:text-white">
                                {monthName} {year}
                            </h1>
                            <p className="text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-dark-muted">Academic Calendar</p>
                        </div>
                    </div>

                    <div className="flex items-center space-x-3 rounded-2xl border-2 border-black bg-white p-2 shadow-sm dark:border-dark-border dark:bg-gray-800">
                        <button type="button" onClick={prevMonth} className="rounded-xl p-3 text-slate-400 transition-all hover:bg-slate-50 active:scale-90 dark:hover:bg-gray-700">
                            <ChevronLeft size={24} />
                        </button>
                        <div className="mx-2 h-8 w-px bg-black dark:bg-gray-700" />
                        <button type="button" onClick={nextMonth} className="rounded-xl p-3 text-slate-400 transition-all hover:bg-slate-50 active:scale-90 dark:hover:bg-gray-700">
                            <ChevronRight size={24} />
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap gap-3 border-b-2 border-black px-6 py-4 dark:border-dark-border">
                    <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-100 px-3 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-rose-700 dark:border-rose-900/40 dark:bg-rose-900/30 dark:text-rose-200">
                        <GraduationCap size={14} />
                        Exam timetable
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-100 px-3 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/30 dark:text-emerald-200">
                        <ClipboardCheck size={14} />
                        Goal deadlines
                    </span>
                </div>

                <div className="grid grid-cols-7 border-b-2 border-black bg-slate-100 dark:border-dark-border dark:bg-dark-card/50">
                    {weekDays.map((day) => (
                        <div key={day.name} className={`border-r-2 border-black py-4 text-center text-[10px] font-black uppercase tracking-widest dark:border-dark-border sm:text-xs ${day.isWeekend ? 'text-red-500' : 'text-slate-400 dark:text-slate-500'} last:border-0`}>
                            {day.name.substring(0, 3)}
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-7 border-l-2 border-black dark:border-dark-border">
                    {days}
                </div>

                <div className="grid gap-6 border-t-2 border-black p-6 dark:border-dark-border lg:grid-cols-2">
                    <div className="app-card-soft p-5">
                        <div className="flex items-center gap-3">
                            <div className="rounded-2xl bg-rose-100 p-3 text-rose-700 dark:bg-rose-900/30 dark:text-rose-200">
                                <GraduationCap size={18} />
                            </div>
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">This month</p>
                                <h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">Exam timetable</h2>
                            </div>
                        </div>
                        <div className="mt-5 space-y-3">
                            {monthExamEvents.length ? monthExamEvents.map((event) => (
                                <div key={event.id} className="rounded-[1.25rem] border border-rose-200 bg-rose-50 px-4 py-3 dark:border-rose-900/40 dark:bg-rose-900/20">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="font-black text-rose-700 dark:text-rose-200">{event.label}</p>
                                            <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">{event.title}</p>
                                        </div>
                                        <span className="rounded-full bg-white px-3 py-1 text-xs font-black uppercase tracking-[0.16em] text-rose-700 dark:bg-slate-900 dark:text-rose-200">
                                            {formatDate(event.date)}
                                        </span>
                                    </div>
                                </div>
                            )) : <p className="text-sm font-medium text-slate-600 dark:text-slate-300">No exam papers scheduled for this month yet.</p>}
                        </div>
                    </div>

                    <div className="app-card-soft p-5">
                        <div className="flex items-center gap-3">
                            <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200">
                                <ClipboardCheck size={18} />
                            </div>
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">This month</p>
                                <h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">Goal deadlines</h2>
                            </div>
                        </div>
                        <div className="mt-5 space-y-3">
                            {monthGoalEvents.length ? monthGoalEvents.map((event) => (
                                <div key={event.id} className="rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-900/40 dark:bg-emerald-900/20">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="font-black text-emerald-700 dark:text-emerald-200">{event.label}</p>
                                            <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">{event.title}</p>
                                        </div>
                                        <span className="rounded-full bg-white px-3 py-1 text-xs font-black uppercase tracking-[0.16em] text-emerald-700 dark:bg-slate-900 dark:text-emerald-200">
                                            {formatDate(event.date)}
                                        </span>
                                    </div>
                                </div>
                            )) : <p className="text-sm font-medium text-slate-600 dark:text-slate-300">No goal deadlines scheduled for this month yet.</p>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CalendarPage;
