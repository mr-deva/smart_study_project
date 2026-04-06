import React, { useCallback, useEffect, useState } from 'react';
import { profileService } from '../services/api';
import { AuthContext } from './auth-context';

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [token, setToken] = useState(localStorage.getItem('token'));

    const clearSession = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userName');
        localStorage.removeItem('userEmail');
        setToken(null);
        setUser(null);
    };

    const fetchUser = useCallback(async () => {
        try {
            const profile = await profileService.getProfile();

            if (profile) {
                setUser(profile);
                localStorage.setItem('userName', profile.name);
                localStorage.setItem('userEmail', profile.email);
            }
        } catch (err) {
            console.error('Failed to fetch user profile:', err);

            if (err?.status === 401 || err?.message === 'Not authorized') {
                clearSession();
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (token) {
            setLoading(true);
            fetchUser();
        } else {
            setLoading(false);
        }

        const handleStorageSync = () => {
            const newToken = localStorage.getItem('token');

            if (newToken !== token) {
                setToken(newToken);
            }
        };

        const handleUserRefresh = () => {
            fetchUser();
        };

        window.addEventListener('storage', handleStorageSync);
        window.addEventListener('user:updated', handleUserRefresh);

        return () => {
            window.removeEventListener('storage', handleStorageSync);
            window.removeEventListener('user:updated', handleUserRefresh);
        };
    }, [token, fetchUser]);

    const login = (newToken) => {
        localStorage.setItem('token', newToken);
        setToken(newToken);
        setLoading(true);
    };

    const logout = () => {
        clearSession();
        window.location.href = '/login';
    };

    return (
        <AuthContext.Provider value={{ user, loading, token, login, logout, refreshUser: fetchUser }}>
            {children}
        </AuthContext.Provider>
    );
};
