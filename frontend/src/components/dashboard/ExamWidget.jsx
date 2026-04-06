import React, { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, Loader2, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { examService } from '../../services/api';
import { clampPercentage, formatDate, formatDateForApi, formatRiskLabel } from '../../utils/formatters';

let draftSubjectCounter = 0;

const createDraftSubjectId = () => {
    if (globalThis.crypto?.randomUUID) {
        return globalThis.crypto.randomUUID();
    }

    draftSubjectCounter += 1;
    return `draft-subject-${draftSubjectCounter}`;
};

const createEmptySubject = () => ({
    id: createDraftSubjectId(),
    name: '',
    totalChapters: '',
    examDate: '',
    priorityTopics: '',
});

const formatExamDate = (value) => {
    return value ? formatDate(value) : 'Date not set';
};

const normalizeDateForRequest = (value) => {
    const trimmedValue = typeof value === 'string' ? value.trim() : value;

    if (!trimmedValue) {
        return undefined;
    }

    return formatDateForApi(trimmedValue) || trimmedValue;
};

const ExamWidget = () => {
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [saving, setSaving] = useState(false);
    const [examName, setExamName] = useState('');
    const [examDate, setExamDate] = useState('');
    const [subjects, setSubjects] = useState(() => [createEmptySubject()]);

    const fetchExams = async () => {
        try {
            setLoading(true);
            const data = await examService.getExams();
            setExams(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExams();
    }, []);

    const nearestExam = exams[0] || null;

    const updateDraftSubjectField = (draftId, field, value) => {
        setSubjects((current) => current.map((subject) => (
            subject.id === draftId
                ? { ...subject, [field]: value }
                : subject
        )));
    };

    const handleCreateExam = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            const normalizedExamDate = normalizeDateForRequest(examDate);
            const normalizedExamName = examName.trim();
            await examService.createExam({
                name: normalizedExamName,
                examDate: normalizedExamDate,
                subjects: subjects.map((subject, index) => {
                    const normalizedSubjectDate = normalizeDateForRequest(subject.examDate);

                    return {
                        name: subject.name.trim() || (subjects.length === 1 ? normalizedExamName : `${normalizedExamName} - Subject ${index + 1}`),
                        totalChapters: Number(subject.totalChapters) || 5, // Default to 5 chapters if blank
                        examDate: normalizedSubjectDate !== undefined ? normalizedSubjectDate : normalizedExamDate,
                        priorityTopics: subject.priorityTopics ? subject.priorityTopics.split(',').map((item) => item.trim()).filter(Boolean) : [],
                    };
                }),
            });

            setExamName('');
            setExamDate('');
            setSubjects([createEmptySubject()]);
            setShowModal(false);
            await fetchExams();
        } catch (error) {
            console.error(error);
        } finally {
            setSaving(false);
        }
    };

    const updateExamSubject = async (subjectId, payload) => {
        if (!nearestExam) return;

        try {
            const updated = await examService.updateProgress(nearestExam._id, { subjectId, ...payload });
            setExams((current) => current.map((exam) => (exam._id === updated._id ? updated : exam)));
        } catch (error) {
            console.error(error);
            fetchExams();
        }
    };

    const handleDeleteExam = async (id) => {
        if (!window.confirm('Are you sure you want to delete this exam tracker?')) return;

        try {
            await examService.deleteExam(id);
            await fetchExams();
        } catch (error) {
            console.error(error);
        }
    };

    if (loading) {
        return <div className="app-card h-[420px] animate-pulse" />;
    }

    return (
        <div className="app-card flex h-full flex-col p-6 sm:p-7">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <span className="app-pill">Exam planner</span>
                    <h3 className="mt-4 font-display text-2xl font-black text-slate-950 dark:text-white">Reverse plan your next exam</h3>
                </div>
                <div className="flex gap-2">
                    <button type="button" className="app-button-secondary" onClick={fetchExams}><RefreshCw size={16} /></button>
                    <button type="button" className="app-button-primary" onClick={() => setShowModal(true)}><Plus size={16} /><span>{nearestExam ? 'Add exam' : 'Setup exam'}</span></button>
                </div>
            </div>

            {!nearestExam ? (
                <div className="flex flex-1 flex-col items-center justify-center space-y-4 text-center">
                    <div className="rounded-full bg-learning/10 p-5 text-learning"><BookOpen size={36} /></div>
                    <p className="max-w-sm text-sm font-medium text-slate-600 dark:text-slate-300">Track one exam and this panel will calculate daily chapter targets, revision rounds, and today&apos;s must-finish work.</p>
                </div>
            ) : (
                <div className="mt-6 space-y-5">
                    <div className="rounded-[1.8rem] bg-gradient-to-br from-learning to-sky-500 p-5 text-white">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-sm font-bold uppercase tracking-[0.18em] opacity-80">{nearestExam.name}</p>
                                <p className="mt-2 text-sm font-semibold opacity-80">Earliest paper on {formatExamDate(nearestExam.examDate)}</p>
                                <p className="mt-3 font-display text-5xl font-black">{nearestExam.daysLeft ?? 0}</p>
                                <p className="text-sm font-semibold opacity-80">days left</p>
                            </div>
                            <button type="button" onClick={() => handleDeleteExam(nearestExam._id)} className="rounded-full bg-white/15 p-3 hover:bg-white/20">
                                <Trash2 size={16} />
                            </button>
                        </div>
                        <div className="mt-5 grid gap-4 sm:grid-cols-3">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.18em] opacity-70">Daily chapters</p>
                                <p className="mt-2 text-2xl font-black">{nearestExam.dailyTargetChapters}</p>
                            </div>
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.18em] opacity-70">Phase</p>
                                <p className="mt-2 text-2xl font-black">{nearestExam.phase}</p>
                            </div>
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.18em] opacity-70">Risk</p>
                                <p className="mt-2 text-2xl font-black">{formatRiskLabel(nearestExam.riskLevel)}</p>
                            </div>
                        </div>
                        {nearestExam.riskLevel !== 'ahead' && (
                            <div className="mt-4 flex items-center gap-2 rounded-[1rem] bg-white/15 px-4 py-3 text-sm font-semibold">
                                <AlertTriangle size={16} />
                                <span>{nearestExam.phase === 'final-revision' ? 'Stay on revision rounds and high-yield topics.' : 'Protect today&apos;s chapter targets to avoid a deadline crunch.'}</span>
                            </div>
                        )}
                    </div>

                    <div className="app-card-soft p-4">
                        <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Today&apos;s must-do</p>
                        <div className="mt-3 space-y-3">
                            {nearestExam.todayMustDo?.length ? nearestExam.todayMustDo.map((item) => (
                                <div key={item.subjectId} className="flex items-center justify-between gap-4 rounded-[1rem] bg-white/70 px-4 py-3 dark:bg-slate-900/40">
                                    <div>
                                        <p className="font-semibold text-slate-800 dark:text-slate-100">{item.subject}</p>
                                        <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">{item.chaptersToday} chapter(s) today {item.revisionToday ? '/ 1 revision round' : ''}</p>
                                        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">Exam on {formatExamDate(item.examDate)}{item.daysLeft !== null && item.daysLeft !== undefined ? ` | ${item.daysLeft} day(s) left` : ''}</p>
                                    </div>
                                    <span className="app-pill">{formatRiskLabel(item.riskLevel)}</span>
                                </div>
                            )) : <p className="text-sm font-medium text-slate-600 dark:text-slate-300">No urgent checklist items yet.</p>}
                        </div>
                    </div>

                    <div className="space-y-3">
                        {nearestExam.subjectPlans?.map((subject) => (
                            <div key={subject._id} className="app-card-soft p-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="font-display text-xl font-black text-slate-950 dark:text-white">{subject.name}</p>
                                            <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{formatRiskLabel(subject.riskLevel)}</span>
                                        </div>
                                        <p className="mt-2 text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Exam date: {formatExamDate(subject.examDate || nearestExam.examDate)}{subject.daysLeft !== null && subject.daysLeft !== undefined ? ` | ${subject.daysLeft} day(s) left` : ''}</p>
                                        <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{subject.completedChapters}/{subject.totalChapters} chapters done / {subject.revisionCount}/{subject.revisionTargetCount} revision rounds</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button type="button" className="app-button-secondary" disabled={subject.completedChapters >= subject.totalChapters} onClick={() => updateExamSubject(subject._id, { completedChapters: subject.completedChapters + 1 })}>
                                            <Plus size={16} />
                                            <span>Chapter</span>
                                        </button>
                                        <button type="button" className="app-button-secondary" onClick={() => updateExamSubject(subject._id, { revisionCount: subject.revisionCount + 1 })}>
                                            <CheckCircle2 size={16} />
                                            <span>Revision</span>
                                        </button>
                                    </div>
                                </div>
                                <div className="mt-4 h-3 rounded-full bg-slate-100 dark:bg-slate-800">
                                    <div className="h-3 rounded-full bg-gradient-to-r from-learning to-sky-500" style={{ width: `${clampPercentage(subject.progressPercentage)}%` }} />
                                </div>
                                {subject.priorityTopics?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{subject.priorityTopics.map((topic) => <span key={topic} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{topic}</span>)}</div>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="app-card w-full max-w-3xl p-6 sm:p-8">
                        <div className="flex items-center justify-between gap-4">
                            <h3 className="font-display text-3xl font-black text-slate-950 dark:text-white">Setup exam plan</h3>
                            <button type="button" onClick={() => setShowModal(false)} className="rounded-full border border-slate-200 p-3 text-slate-500 dark:border-dark-border dark:text-slate-300"><X size={18} /></button>
                        </div>
                        <form className="mt-8 space-y-5" onSubmit={handleCreateExam}>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Exam name</p>
                                    <input type="text" required autoComplete="off" placeholder="Exam name" value={examName} onChange={(event) => setExamName(event.target.value)} className="app-input" />
                                </div>
                                <div className="space-y-2">
                                    <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Overall exam date (DD/MM/YYYY)</p>
                                    <input type="text" inputMode="numeric" autoComplete="off" placeholder="DD/MM/YYYY" value={examDate} onChange={(event) => setExamDate(event.target.value)} className="app-input" />
                                </div>
                            </div>
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Add names for each subject. If name is left blank, it defaults to the exam name. Dates are optional.</p>
                            <div className="space-y-4">
                                {subjects.map((subject, index) => (
                                    <div key={subject.id} className="rounded-[1.5rem] border border-slate-200/80 p-4 dark:border-dark-border">
                                        <div className="mb-4 flex items-center justify-between gap-4">
                                            <p className="text-sm font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Subject {index + 1}</p>
                                            {subjects.length > 1 && <button type="button" className="app-button-secondary" onClick={() => setSubjects((current) => current.filter((item) => item.id !== subject.id))}><Trash2 size={16} /></button>}
                                        </div>
                                        <div className="grid gap-3">
                                            <input type="text" autoComplete="off" placeholder="Subject name (optional)" value={subject.name} onChange={(event) => updateDraftSubjectField(subject.id, 'name', event.target.value)} className="app-input text-left" />
                                            <div className="grid gap-3 sm:grid-cols-[minmax(0,140px)_minmax(0,220px)]">
                                                <input type="number" min="1" placeholder="Chapters" value={subject.totalChapters} onChange={(event) => updateDraftSubjectField(subject.id, 'totalChapters', event.target.value)} className="app-input text-left" />
                                                <input type="text" inputMode="numeric" autoComplete="off" placeholder="DD/MM/YYYY" value={subject.examDate} onChange={(event) => updateDraftSubjectField(subject.id, 'examDate', event.target.value)} className="app-input text-left" />
                                            </div>
                                            <input type="text" autoComplete="off" placeholder="Priority topics (optional)" value={subject.priorityTopics} onChange={(event) => updateDraftSubjectField(subject.id, 'priorityTopics', event.target.value)} className="app-input text-left" />
                                        </div>
                                    </div>
                                ))}
                                <button type="button" className="app-button-secondary" onClick={() => setSubjects((current) => [...current, createEmptySubject()])}><Plus size={16} /><span>Add subject</span></button>
                            </div>
                            <div className="flex justify-end gap-3">
                                <button type="button" className="app-button-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" disabled={saving} className="app-button-primary">{saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}<span>Create plan</span></button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ExamWidget;
