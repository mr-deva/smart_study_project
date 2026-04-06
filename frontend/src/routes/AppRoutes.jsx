import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import Dashboard from '../pages/Dashboard';
import Goals from '../pages/Goals';
import SessionTracker from '../pages/SessionTracker';
import Analytics from '../pages/Analytics';
import Profile from '../pages/Profile';
import Login from '../pages/Login';
import Register from '../pages/Register';
import CalendarPage from '../pages/Calendar';
import Notes from '../pages/Notes';

import { useAuth } from '../hooks/useAuth';
import { Loader2 } from 'lucide-react';

const PrivateRoute = ({ children }) => {
    const { token, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-transparent">
                <Loader2 className="animate-spin text-learning" size={48} />
            </div>
        );
    }

    return token ? (
        <AppShell>{children}</AppShell>
    ) : (
        <Navigate to="/login" />
    );
};

const AppRoutes = () => {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/goals" element={<PrivateRoute><Goals /></PrivateRoute>} />
            <Route path="/session" element={<PrivateRoute><SessionTracker /></PrivateRoute>} />
            <Route path="/analytics" element={<PrivateRoute><Analytics /></PrivateRoute>} />
            <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
            <Route path="/calendar" element={<PrivateRoute><CalendarPage /></PrivateRoute>} />
            <Route path="/notes" element={<PrivateRoute><Notes /></PrivateRoute>} />

            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
};

export default AppRoutes;
