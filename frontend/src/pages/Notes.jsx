import React, { useEffect, useMemo, useState } from 'react';
import {
    Check,
    Edit2,
    FileText,
    Image as ImageIcon,
    Loader2,
    RefreshCw,
    Search,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { ASSET_BASE_URL, goalService, noteService } from '../services/api';
import { formatDate } from '../utils/formatters';

const isPdfAsset = (value = '') => value.toLowerCase().endsWith('.pdf');

const Notes = () => {
    const [notes, setNotes] = useState([]);
    const [subjects, setSubjects] = useState(['General']);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('All');
    const [file, setFile] = useState(null);
    const [uploadSubject, setUploadSubject] = useState('General');
    const [editingNote, setEditingNote] = useState(null);
    const [editForm, setEditForm] = useState({ text: '', subject: '' });
    const [revealedQuizAnswers, setRevealedQuizAnswers] = useState({});
    const [refreshingNoteId, setRefreshingNoteId] = useState('');

    useEffect(() => {
        const loadPageData = async () => {
            try {
                setLoading(true);
                const [data, goals] = await Promise.all([noteService.getNotes(), goalService.getGoals()]);
                setNotes(Array.isArray(data) ? data : []);
                const uniqueSubjects = [...new Set((Array.isArray(goals) ? goals : []).map((goal) => goal.subject).filter(Boolean))];
                setSubjects(['General', ...uniqueSubjects.filter((subject) => subject !== 'General')]);
            } catch (error) {
                console.error('Error loading notes page:', error);
            } finally {
                setLoading(false);
            }
        };

        loadPageData();
    }, []);

    const uniqueExistingSubjects = useMemo(() => ['All', ...new Set(notes.map((note) => note.subject))], [notes]);

    const filteredNotes = useMemo(() => notes.filter((note) => {
        const matchesSearch = note.text.toLowerCase().includes(searchTerm.toLowerCase()) || note.subject.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesSubject = selectedSubjectFilter === 'All' || note.subject === selectedSubjectFilter;
        return matchesSearch && matchesSubject;
    }), [notes, searchTerm, selectedSubjectFilter]);

    const handleUpload = async (event) => {
        event.preventDefault();
        if (!file) {
            setUploadError('Please select a file to upload.');
            return;
        }

        setUploading(true);
        setUploadError('');
        const formData = new FormData();
        formData.append('notesFile', file);
        formData.append('subject', uploadSubject);

        try {
            const result = await noteService.uploadNote(formData);
            setNotes((current) => [result.note, ...current]);
            setFile(null);
            setUploadSubject('General');
            const input = document.getElementById('file-upload');
            if (input) input.value = '';
        } catch (error) {
            setUploadError(error.message || 'Failed to upload and process note.');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this note?')) return;
        try {
            await noteService.deleteNote(id);
            setNotes((current) => current.filter((note) => note._id !== id));
        } catch (error) {
            console.error('Delete error:', error);
        }
    };

    const handleEditSubmit = async (id) => {
        try {
            const result = await noteService.updateNote(id, editForm);
            setNotes((current) => current.map((note) => (note._id === id ? result.note : note)));
            setEditingNote(null);
        } catch (error) {
            console.error('Edit error:', error);
        }
    };

    const handleRefreshStudyKit = async (id) => {
        try {
            setRefreshingNoteId(id);
            const result = await noteService.regenerateStudyKit(id);
            setNotes((current) => current.map((note) => (note._id === id ? result.note : note)));
        } catch (error) {
            console.error('Refresh error:', error);
        } finally {
            setRefreshingNoteId('');
        }
    };

    return (
        <div className="space-y-8">
            <PageHeader
                eyebrow="Study kit"
                title="Turn every note into revision material"
                description="Upload handwritten notes or PDFs, then get lesson summary, important questions, and a crack-the-lesson timetable in one place."
            />

            <section className="app-card p-6 sm:p-8">
                <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-learning/10 p-3 text-learning"><Upload size={18} /></div>
                    <div><h2 className="font-display text-2xl font-black text-slate-950 dark:text-white">Upload and analyze a lesson PDF</h2><p className="text-sm font-medium text-slate-600 dark:text-slate-300">Each upload becomes a summary, important-question bank, flashcard set, quiz, and lesson timetable.</p></div>
                </div>
                <form className="mt-6 grid gap-5 md:grid-cols-[1.2fr_0.7fr_0.5fr]" onSubmit={handleUpload}>
                    <label className="app-card-soft relative flex cursor-pointer items-center justify-center gap-3 rounded-[1.5rem] border-2 border-dashed border-slate-200 px-5 py-6 text-sm font-semibold text-slate-600 dark:border-dark-border dark:text-slate-300">
                        <input id="file-upload" type="file" accept="image/*,.pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} className="absolute inset-0 opacity-0" />
                        <ImageIcon size={18} />
                        <span>{file ? file.name : 'Choose image or PDF'}</span>
                    </label>
                    <select value={uploadSubject} onChange={(event) => setUploadSubject(event.target.value)} className="app-input">
                        {subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
                    </select>
                    <button type="submit" disabled={uploading} className="app-button-primary justify-center">
                        {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                        <span>{uploading ? 'Processing...' : 'Upload'}</span>
                    </button>
                </form>
                {uploadError && <p className="mt-3 text-sm font-semibold text-red-600 dark:text-red-300">{uploadError}</p>}
            </section>

            <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="relative w-full md:max-w-sm">
                    <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search notes or subjects..." className="app-input pl-11" />
                </div>
                <select value={selectedSubjectFilter} onChange={(event) => setSelectedSubjectFilter(event.target.value)} className="app-input w-full md:w-64">
                    {uniqueExistingSubjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
                </select>
            </section>

            {loading ? (
                <div className="app-card flex justify-center p-20"><Loader2 size={44} className="animate-spin text-learning" /></div>
            ) : filteredNotes.length === 0 ? (
                <div className="app-card px-6 py-14 text-center">
                    <FileText size={42} className="mx-auto text-slate-400" />
                    <h2 className="mt-4 font-display text-3xl font-black text-slate-950 dark:text-white">No notes found</h2>
                    <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">Upload a note to generate your first revision kit.</p>
                </div>
            ) : (
                <section className="grid gap-6 lg:grid-cols-2">
                    {filteredNotes.map((note) => (
                        <article key={note._id} className="app-card overflow-hidden p-6">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="app-pill">{note.subject}</span>
                                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                            {formatDate(note.createdAt)}
                                        </span>
                                    </div>
                                    <h2 className="mt-4 font-display text-2xl font-black text-slate-950 dark:text-white">{note.summary || 'Study note'}</h2>
                                </div>
                                <div className="flex gap-2">
                                    <button type="button" className="app-button-secondary" onClick={() => { setEditingNote(note._id); setEditForm({ text: note.text, subject: note.subject }); }}><Edit2 size={16} /></button>
                                    <button type="button" className="app-button-secondary" onClick={() => handleRefreshStudyKit(note._id)}>{refreshingNoteId === note._id ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}</button>
                                    <button type="button" className="app-button-secondary text-red-600 dark:text-red-300" onClick={() => handleDelete(note._id)}><Trash2 size={16} /></button>
                                </div>
                            </div>

                            {editingNote === note._id ? (
                                <div className="mt-6 space-y-4">
                                    <select value={editForm.subject} onChange={(event) => setEditForm((current) => ({ ...current, subject: event.target.value }))} className="app-input">
                                        {subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
                                    </select>
                                    <textarea value={editForm.text} onChange={(event) => setEditForm((current) => ({ ...current, text: event.target.value }))} className="app-textarea h-40" />
                                    <div className="flex justify-end gap-2">
                                        <button type="button" className="app-button-secondary" onClick={() => setEditingNote(null)}><X size={16} /></button>
                                        <button type="button" className="app-button-primary" onClick={() => handleEditSubmit(note._id)}><Check size={16} /><span>Save</span></button>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-6 space-y-5">
                                    {note.imageUrl && (
                                        isPdfAsset(note.imageUrl) ? (
                                            <a
                                                href={`${ASSET_BASE_URL}${note.imageUrl}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="app-card-soft flex h-44 w-full flex-col items-center justify-center rounded-[1.5rem] text-center"
                                            >
                                                <FileText size={40} className="text-learning" />
                                                <p className="mt-3 font-display text-2xl font-black text-slate-950 dark:text-white">PDF analyzed</p>
                                                <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">Open original PDF</p>
                                            </a>
                                        ) : (
                                            <img src={`${ASSET_BASE_URL}${note.imageUrl}`} alt="Uploaded note" className="h-44 w-full rounded-[1.5rem] object-cover" />
                                        )
                                    )}
                                    <div className="app-card-soft p-4">
                                        <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Summary</p>
                                        <p className="mt-3 text-sm font-medium leading-6 text-slate-700 dark:text-slate-200">{note.summary || note.text}</p>
                                    </div>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="app-card-soft p-4">
                                            <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Key points</p>
                                            <div className="mt-3 space-y-2">
                                                {(note.keyPoints || []).slice(0, 4).map((point) => <p key={point} className="text-sm font-medium text-slate-700 dark:text-slate-200">{point}</p>)}
                                            </div>
                                        </div>
                                        <div className="app-card-soft p-4">
                                            <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Action prompts</p>
                                            <div className="mt-3 flex flex-wrap gap-2">
                                                {(note.actionItems || []).slice(0, 4).map((item) => <span key={item} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{item}</span>)}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="app-card-soft p-4">
                                        <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Important questions from the lesson</p>
                                        <div className="mt-3 space-y-3">
                                            {(note.importantQuestions || note.examQuestions || []).slice(0, 5).map((question, index) => (
                                                <div key={`${question}-${index}`} className="rounded-[1rem] border border-slate-200/70 bg-white/80 px-4 py-3 text-sm font-semibold leading-6 text-slate-700 dark:border-dark-border dark:bg-slate-900/40 dark:text-slate-200">
                                                    {index + 1}. {question}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="app-card-soft p-4">
                                        <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Flashcards</p>
                                        <div className="mt-3 grid gap-3">
                                            {(note.flashcards || []).slice(0, 3).map((card, index) => (
                                                <div key={`${card.question}-${index}`} className="rounded-[1rem] border border-slate-200/70 bg-white/80 p-3 dark:border-dark-border dark:bg-slate-900/40">
                                                    <p className="text-sm font-black text-slate-800 dark:text-slate-100">{card.question}</p>
                                                    <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{card.answer}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="app-card-soft p-4">
                                        <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Quick quiz</p>
                                        <div className="mt-3 space-y-3">
                                            {(note.quizQuestions || []).slice(0, 2).map((question, index) => {
                                                const revealKey = `${note._id}-${index}`;
                                                const isRevealed = Boolean(revealedQuizAnswers[revealKey]);
                                                return (
                                                    <div key={revealKey} className="rounded-[1rem] border border-slate-200/70 bg-white/80 p-3 dark:border-dark-border dark:bg-slate-900/40">
                                                        <p className="text-sm font-black text-slate-800 dark:text-slate-100">{question.question}</p>
                                                        <div className="mt-2 space-y-2">
                                                            {(question.options || []).map((option) => (
                                                                <div key={option} className={`rounded-lg px-3 py-2 text-sm font-medium ${isRevealed && option === question.answer ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                                                                    {option}
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <button type="button" className="mt-3 app-button-secondary" onClick={() => setRevealedQuizAnswers((current) => ({ ...current, [revealKey]: !current[revealKey] }))}>
                                                            <span>{isRevealed ? 'Hide answer' : 'Reveal answer'}</span>
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    <div className="app-card-soft p-4">
                                        <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Crack-the-lesson timetable</p>
                                        <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{note.lessonTimetable?.length || 0}-day chapter plan generated from your uploaded material.</p>
                                        <div className="mt-3 space-y-3">
                                            {(note.lessonTimetable || []).map((slot, index) => (
                                                <div key={`${slot.title}-${index}`} className="rounded-[1rem] border border-slate-200/70 bg-white/80 p-4 dark:border-dark-border dark:bg-slate-900/40">
                                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="app-pill">{slot.dayLabel || `Day ${index + 1}`}</span>
                                                            <p className="font-display text-xl font-black text-slate-950 dark:text-white">{slot.title}</p>
                                                        </div>
                                                        <span className="app-pill">{slot.durationMinutes} min</span>
                                                    </div>
                                                    <p className="mt-3 text-sm font-medium leading-6 text-slate-700 dark:text-slate-200">{slot.objective}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </article>
                    ))}
                </section>
            )}
        </div>
    );
};

export default Notes;
