import axios from 'axios';

/**
 * Centralized API Service
 * -----------------------
 * This module manages all communication between the React frontend 
 * and the Express backend. Using a centralized Axios instance ensures 
 * consistent headers and error handling.
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const ASSET_BASE_URL = API_URL.replace(/\/api\/?$/, '');

const unwrapPayload = (payload) => {
    if (
        payload &&
        typeof payload === 'object' &&
        !Array.isArray(payload) &&
        Object.prototype.hasOwnProperty.call(payload, 'success') &&
        Object.prototype.hasOwnProperty.call(payload, 'data')
    ) {
        return payload.data;
    }

    return payload;
};

const api = axios.create({
    baseURL: API_URL,
});

/**
 * Request Interceptor
 * ------------------
 * Logic: Every time an API call is made, this interceptor automatically 
 * attaches the JWT (JSON Web Token) from localStorage to the request headers.
 * This is how the backend verifies that the user is authenticated.
 */
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');

    if (token) {
        config.headers = config.headers ?? {};
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

/**
 * Response Interceptor
 * -------------------
 * Logic: Handles standardizing the response data and centralizing 
 * error messages from the backend for easier use in UI components.
 */
api.interceptors.response.use(
    (response) => {
        return unwrapPayload(response.data);
    },
    (error) => {
        const message = error.response?.data?.message || 'Connection to server failed. Please try again later.';
        const normalizedError = new Error(message);

        normalizedError.status = error.response?.status;
        normalizedError.data = error.response?.data;

        return Promise.reject(normalizedError);
    }
);

// Modular services for different project features

export const authService = {
    login: (credentials) => api.post('auth/login', credentials),
    register: (userData) => api.post('auth/register', userData),
};

export const profileService = {
    getProfile: () => api.get('profile'),
    updateProfile: (data) => api.put('profile', data),
};

export const goalService = {
    getGoals: () => api.get('goals'),
    createGoal: (goalData) => api.post('goals', goalData),
    updateGoal: (id, goalData) => api.put(`goals/${id}`, goalData),
    deleteGoal: (id) => api.delete(`goals/${id}`),
};

export const sessionService = {
    getSessions: () => api.get('sessions'),
    startSession: (subject, options = {}) => api.post('sessions/start', { subject, ...options }),
    pauseSession: (id) => api.post(`sessions/pause/${id}`),
    resumeSession: (id) => api.post(`sessions/resume/${id}`),
    endSession: (id, data = {}) => api.post(`sessions/end/${id}`, data),
    logSession: (sessionData) => api.post('sessions/log', sessionData),
};

export const pomodoroService = {
    complete: (data) => api.post('pomodoro/complete', data),
};

export const aiService = {
    getTimetable: () => api.post('ai/timetable'),
    chat: (message) => api.post('ai/chat', { message }, { timeout: 35000 }),
};

export const reportService = {
    weeklyPDF: (userId) => api.get(`reports/weekly/pdf?userId=${userId}`),
    weeklyExcel: (userId) => api.get(`reports/weekly/excel?userId=${userId}`),
};

export const timetableService = {
    generate: (data) => api.post('timetable/generate', data),
    reportMissed: (data) => api.post('timetable/missed', data),
};

export const examService = {
    getExams: () => api.get('exams'),
    createExam: (data) => api.post('exams', data),
    updateExam: (id, data) => api.put(`exams/${id}`, data),
    updateProgress: (id, data) => api.put(`exams/${id}/progress`, data),
    deleteExam: (id) => api.delete(`exams/${id}`),
};

export const analyticsService = {
    getAnalytics: () => api.get('analytics'),
};

export const noteService = {
    getNotes: () => api.get('notes'),
    uploadNote: (data) => api.post('notes/upload', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
    regenerateStudyKit: (id) => api.post(`notes/${id}/study-kit`),
    deleteNote: (id) => api.delete(`notes/${id}`),
    updateNote: (id, data) => api.put(`notes/${id}`, data)
};

export default api;
