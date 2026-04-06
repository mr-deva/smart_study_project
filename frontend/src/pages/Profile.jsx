import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileService } from '../services/api';
import { User, GraduationCap, Clock, Sun, Moon, Coffee, Save, Loader2, CheckCircle, Globe, Palette, Mail, LogOut } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { useTheme } from '../hooks/useTheme';

import { useAuth } from '../hooks/useAuth';

const Profile = () => {
    const { user, loading: authLoading, refreshUser, logout } = useAuth();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');
    const { t, language, changeLanguage } = useLanguage();
    const { theme, toggleTheme } = useTheme();

    useEffect(() => {
        if (user) {
            setProfile({
                ...user,
                academicDetails: user?.academicDetails || { course: '', semester: '' },
                preferences: user?.preferences || { dailyStudyHours: 4, preferredTime: 'morning' }
            });
            setLoading(false);
        } else if (!authLoading) {
            fetchProfile();
        }
    }, [user, authLoading]);

    const fetchProfile = async () => {
        try {
            const data = await profileService.getProfile();
            setProfile(data);
        } catch (err) {
            console.error('Profile fetch error:', err);
            setError(typeof err === 'string' ? err : (err.message || 'Failed to fetch profile'));
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        setSaving(true);
        setSuccess(false);
        setError('');

        const payload = {
            academicDetails: {
                course: profile?.academicDetails?.course || '',
                semester: profile?.academicDetails?.semester || '',
                subjects: profile?.academicDetails?.subjects || []
            },
            preferences: {
                dailyStudyHours: Number(profile?.preferences?.dailyStudyHours) || 4,
                preferredTime: profile?.preferences?.preferredTime || 'morning'
            }
        };

        console.log('Sending Profile Update:', payload);

        try {
            await profileService.updateProfile(payload);
            await refreshUser(); // Update global auth context
            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
        } catch (err) {
            console.error('Profile update error:', err);
            setError(typeof err === 'string' ? err : (err.message || 'Failed to update settings'));
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-learning" size={48} /></div>;

    return (
        <div className="max-w-5xl mx-auto px-4 py-12 font-display transition-colors duration-300">
            <header className="mb-12 text-center md:text-left">
                <h1 className="text-5xl font-black text-gray-900 dark:text-white mb-4 italic tracking-tight">
                    Settings & Profile
                </h1>
                <p className="text-gray-500 dark:text-dark-muted text-lg font-medium max-w-2xl">
                    Manage your account settings, dark mode and academic profile.
                </p>
            </header>

            <form onSubmit={handleUpdate} className="space-y-10">
                {/* User Info Header Card */}
                <section className="bg-white dark:bg-dark-card rounded-[2.5rem] p-10 border border-gray-100 dark:border-dark-border shadow-2xl transition-all">
                    <div className="flex flex-col md:flex-row items-center space-y-6 md:space-y-0 md:space-x-10">
                        <div className="relative group">
                            <div className="w-40 h-40 rounded-full bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center border-4 border-indigo-100 dark:border-indigo-800 shadow-xl overflow-hidden group-hover:scale-105 transition-transform duration-500">
                                <User size={80} className="text-learning/40" />
                                <div className="absolute inset-0 bg-learning/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <div className="absolute bottom-2 right-2 bg-green-500 border-4 border-white dark:border-dark-card w-10 h-10 rounded-full shadow-lg flex items-center justify-center">
                                <span className="text-white text-xs font-bold">✔</span>
                            </div>
                        </div>
                        <div className="text-center md:text-left flex-1">
                            <div className="flex items-center justify-center md:justify-start space-x-3 mb-2">
                                <h2 className="text-4xl font-black text-gray-900 dark:text-white uppercase tracking-tight">{profile?.name}</h2>
                                <div className="flex items-center bg-green-600 text-white px-3 py-1 rounded-full text-sm font-black shadow-lg">
                                    Verified <span className="ml-1">✔</span>
                                </div>
                            </div>
                            <div className="flex flex-col space-y-1">
                                <span className="flex items-center justify-center md:justify-start text-gray-500 dark:text-dark-muted font-bold text-lg lowercase">
                                    <Mail size={18} className="mr-2 text-learning" />
                                    {profile?.email}
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <div className="space-y-10">
                        {/* App Settings Section */}
                        <section className="bg-white dark:bg-dark-card p-8 rounded-[2.5rem] border border-gray-100 dark:border-dark-border shadow-sm hover:shadow-xl transition-all">
                            <h2 className="text-2xl font-black mb-8 flex items-center space-x-3 text-gray-900 dark:text-white italic">
                                <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl">
                                    <Palette className="text-learning" size={24} />
                                </div>
                                <span>{t('app_preferences')}</span>
                            </h2>
                            <div className="space-y-8">
                                <div>
                                    <label className="block text-sm font-black text-gray-700 dark:text-gray-300 mb-4 uppercase tracking-wider">{t('dark_mode')}</label>
                                    <button
                                        type="button"
                                        onClick={toggleTheme}
                                        className={`flex items-center justify-between w-full p-5 rounded-2xl border-2 transition-all ${theme === 'dark'
                                            ? 'border-learning bg-learning/5 text-learning shadow-lg shadow-indigo-500/10'
                                            : 'border-gray-100 dark:border-dark-border bg-gray-50 dark:bg-gray-800 text-gray-500 hover:border-gray-200'
                                            }`}
                                    >
                                        <div className="flex items-center space-x-4">
                                            {theme === 'dark' ? <Moon size={24} /> : <Sun size={24} />}
                                            <span className="font-black text-lg">
                                                {theme === 'dark' ? t('dark_mode_enabled') : t('light_mode_enabled')}
                                            </span>
                                        </div>
                                        <div className={`w-12 h-6 rounded-full relative transition-colors ${theme === 'dark' ? 'bg-learning' : 'bg-gray-300'}`}>
                                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${theme === 'dark' ? 'left-7' : 'left-1'}`} />
                                        </div>
                                    </button>
                                </div>
                                <div>
                                    <label className="block text-sm font-black text-gray-700 dark:text-gray-300 mb-4 uppercase tracking-wider">{t('language')}</label>
                                    <div className="relative group">
                                        <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-learning transition-colors">
                                            <Globe size={24} />
                                        </div>
                                        <select
                                            value={language}
                                            onChange={(e) => changeLanguage(e.target.value)}
                                            className="w-full pl-14 pr-6 py-5 rounded-2xl border-2 border-gray-100 dark:border-dark-border bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white font-black text-lg appearance-none outline-none focus:border-learning transition-all shadow-inner"
                                        >
                                            <option value="en">English</option>
                                            <option value="ta">Tamil (தமிழ்)</option>
                                            <option value="hi">Hindi (हिन्दी)</option>
                                            <option value="ml">Malayalam (മലയാളം)</option>
                                        </select>
                                        <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                            <Coffee size={20} className="transform rotate-12" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Academic Details */}
                        <section className="bg-white dark:bg-dark-card p-8 rounded-[2.5rem] border border-gray-100 dark:border-dark-border shadow-sm hover:shadow-xl transition-all">
                            <h2 className="text-2xl font-black mb-8 flex items-center space-x-3 text-gray-900 dark:text-white italic">
                                <div className="p-2 bg-green-50 dark:bg-green-900/30 rounded-xl">
                                    <GraduationCap className="text-green-500" size={24} />
                                </div>
                                <span>{t('academic_details')}</span>
                            </h2>
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-black text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wider">{t('course')}</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. B.Tech Computer Science"
                                        className="w-full border-2 border-gray-100 dark:border-dark-border rounded-2xl p-5 outline-none focus:border-learning bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white font-bold text-lg transition-all"
                                        value={profile?.academicDetails?.course || ''}
                                        onChange={e => setProfile(prev => ({
                                            ...prev,
                                            academicDetails: { ...(prev?.academicDetails || {}), course: e.target.value }
                                        }))}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-black text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wider">{t('semester')}</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Semester 4"
                                        className="w-full border-2 border-gray-100 dark:border-dark-border rounded-2xl p-5 outline-none focus:border-learning bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white font-bold text-lg transition-all"
                                        value={profile?.academicDetails?.semester || ''}
                                        onChange={e => setProfile(prev => ({
                                            ...prev,
                                            academicDetails: { ...(prev?.academicDetails || {}), semester: e.target.value }
                                        }))}
                                    />
                                </div>
                            </div>
                        </section>
                    </div>

                    {/* Study Preferences Section */}
                    <div className="space-y-10">
                        <section className="bg-white dark:bg-dark-card p-8 rounded-[2.5rem] border border-gray-100 dark:border-dark-border shadow-sm hover:shadow-xl transition-all">
                            <h2 className="text-2xl font-black mb-10 flex items-center space-x-3 text-gray-900 dark:text-white italic">
                                <div className="p-2 bg-orange-50 dark:bg-orange-900/30 rounded-xl">
                                    <Clock className="text-orange-500" size={24} />
                                </div>
                                <span>{t('study_preferences')}</span>
                            </h2>
                            <div className="space-y-12">
                                <div>
                                    <div className="flex justify-between items-center mb-6">
                                        <label className="text-sm font-black text-gray-700 dark:text-gray-300 uppercase tracking-wider">{t('daily_target')}</label>
                                        <span className="bg-learning text-white px-4 py-1 rounded-full font-black text-xl shadow-lg ring-4 ring-indigo-50 dark:ring-indigo-900/20">{profile?.preferences?.dailyStudyHours || 4}h</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="1"
                                        max="12"
                                        className="w-full h-4 bg-gray-100 dark:bg-gray-800 rounded-full appearance-none cursor-pointer accent-learning hover:accent-learning-dark transition-all"
                                        value={profile?.preferences?.dailyStudyHours || 4}
                                        onChange={e => setProfile(prev => ({
                                            ...prev,
                                            preferences: { ...(prev?.preferences || {}), dailyStudyHours: parseInt(e.target.value) }
                                        }))}
                                    />
                                    <div className="flex justify-between mt-3 text-xs font-black text-gray-400 dark:text-dark-muted uppercase tracking-tighter">
                                        <span>1 hour</span>
                                        <span>6 hours</span>
                                        <span>12 hours</span>
                                    </div>
                                </div>

                                <div className="pt-4">
                                    <label className="block text-sm font-black text-gray-700 dark:text-gray-300 mb-6 uppercase tracking-wider">{t('preferred_time')}</label>
                                    <div className="grid grid-cols-1 gap-4">
                                        {[
                                            { value: 'morning', icon: <Sun size={28} />, label: t('morning'), color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
                                            { value: 'evening', icon: <Coffee size={28} />, label: t('evening'), color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' },
                                            { value: 'night', icon: <Moon size={28} />, label: t('night'), color: 'text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
                                        ].map(opt => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() => setProfile(prev => ({
                                                    ...prev,
                                                    preferences: { ...(prev?.preferences || {}), preferredTime: opt.value }
                                                }))}
                                                className={`flex items-center space-x-6 p-6 rounded-3xl border-2 transition-all group ${profile?.preferences?.preferredTime === opt.value
                                                    ? 'border-learning bg-learning/5 shadow-inner'
                                                    : 'border-gray-50 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/50 grayscale hover:grayscale-0'
                                                    }`}
                                            >
                                                <div className={`p-4 rounded-2xl ${opt.bg} ${opt.color} group-hover:scale-110 transition-transform`}>
                                                    {opt.icon}
                                                </div>
                                                <div className="text-left">
                                                    <span className={`block text-xl font-black ${profile?.preferences?.preferredTime === opt.value ? 'text-gray-900 dark:text-white' : 'text-gray-400'}`}>{opt.label}</span>
                                                    <span className="text-xs font-bold text-gray-400 dark:text-dark-muted uppercase tracking-widest">{profile?.preferences?.preferredTime === opt.value ? 'Active Preference' : 'Click to select'}</span>
                                                </div>
                                                {profile?.preferences?.preferredTime === opt.value && (
                                                    <div className="ml-auto">
                                                        <CheckCircle size={28} className="text-learning" />
                                                    </div>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </section>

                        <div className="flex flex-col md:flex-row items-center justify-end pt-4 space-y-4 md:space-y-0 md:space-x-4">
                            {success && (
                                <div className="flex items-center text-green-600 dark:text-green-400 font-black text-lg">
                                    <CheckCircle size={28} className="mr-3" />
                                    <span>Settings saved successfully!</span>
                                </div>
                            )}
                            {error && (
                                <div className="text-red-500 font-bold">
                                    {typeof error === 'string' ? error : (error.message || 'An error occurred')}
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={() => { logout(); navigate('/login'); }}
                                className="flex items-center justify-center space-x-3 w-full md:w-auto bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-8 py-5 rounded-2xl font-black text-xl hover:bg-red-100 dark:hover:bg-red-900/40 transition-all active:scale-95"
                            >
                                <LogOut size={28} />
                                <span className="uppercase tracking-widest">{t('logout') || 'Logout'}</span>
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex items-center justify-center space-x-3 w-full md:w-auto bg-learning text-white px-12 py-5 rounded-2xl font-black text-xl hover:bg-learning-dark transition-all shadow-2xl shadow-indigo-500/40 active:scale-95 disabled:opacity-50"
                            >
                                {saving ? <Loader2 className="animate-spin" size={28} /> : <Save size={28} />}
                                <span className="uppercase tracking-widest">{t('save_settings')}</span>
                            </button>
                        </div>
                    </div>
                </div>

            </form>
        </div>
    );
};

export default Profile;
