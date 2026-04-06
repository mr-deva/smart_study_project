import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Lock, Mail, User } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import { authService } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';

const Register = () => {
    const navigate = useNavigate();
    const { login } = useAuth();
    const { t } = useLanguage();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (formData.password !== formData.confirmPassword) {
            setError(t('passwords_dont_match'));
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await authService.register(formData);
            login(response.token);
            navigate('/');
        } catch (err) {
            setError(err.message || t('registration_failed'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title={t('join_us')}
            description={t('register_header')}
            footer={(
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {t('already_have_account')}{' '}
                    <Link to="/login" className="font-black text-learning hover:underline">
                        {t('sign_in')}
                    </Link>
                </p>
            )}
        >
            <form className="space-y-5" onSubmit={handleSubmit}>
                {error && (
                    <div className="rounded-[1.4rem] border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
                        {error}
                    </div>
                )}

                <div className="space-y-2">
                    <label className="text-sm font-black text-slate-700 dark:text-slate-200">{t('full_name')}</label>
                    <div className="relative">
                        <User size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
                            placeholder="A focused learner"
                            className="app-input pl-11"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-black text-slate-700 dark:text-slate-200">{t('email_address')}</label>
                    <div className="relative">
                        <Mail size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="email"
                            required
                            value={formData.email}
                            onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))}
                            placeholder="name@example.com"
                            className="app-input pl-11"
                        />
                    </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                        <label className="text-sm font-black text-slate-700 dark:text-slate-200">{t('password')}</label>
                        <div className="relative">
                            <Lock size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="password"
                                required
                                value={formData.password}
                                onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))}
                                placeholder="Create password"
                                className="app-input pl-11"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-black text-slate-700 dark:text-slate-200">{t('confirm_password')}</label>
                        <div className="relative">
                            <Lock size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="password"
                                required
                                value={formData.confirmPassword}
                                onChange={(event) => setFormData((current) => ({ ...current, confirmPassword: event.target.value }))}
                                placeholder="Confirm password"
                                className="app-input pl-11"
                            />
                        </div>
                    </div>
                </div>

                <div className="rounded-[1.4rem] border border-slate-200/80 bg-slate-50/80 px-4 py-4 text-sm font-medium leading-6 text-slate-600 dark:border-dark-border dark:bg-slate-900/50 dark:text-slate-300">
                    {t('auth_register_tip')}
                </div>

                <button type="submit" disabled={loading} className="app-button-primary w-full justify-center py-4 text-base">
                    {loading ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
                    <span>{t('create_account')}</span>
                </button>
            </form>
        </AuthLayout>
    );
};

export default Register;
