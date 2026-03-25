import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try { return JSON.parse(localStorage.getItem('wifi_user') || 'null'); }
        catch { return null; }
    });
    const [token, setToken] = useState(() => localStorage.getItem('wifi_token') || null);
    const [loading, setLoading] = useState(false);

    const isAuthenticated = !!token && !!user;

    // Keep axios default header in sync
    useEffect(() => {
        if (token) {
            api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        } else {
            delete api.defaults.headers.common['Authorization'];
        }
    }, [token]);

    const login = useCallback(async (email, password, macAddress) => {
        setLoading(true);
        try {
            const res = await api.post('/auth/login', { email, password, macAddress });
            const { accessToken, refreshToken, user: userData } = res.data.data;

            localStorage.setItem('wifi_token', accessToken);
            localStorage.setItem('wifi_refresh', refreshToken);
            localStorage.setItem('wifi_user', JSON.stringify(userData));

            setToken(accessToken);
            setUser(userData);
            api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
            return { success: true };
        } finally {
            setLoading(false);
        }
    }, []);

    const logout = useCallback(async () => {
        try {
            if (token) await api.post('/auth/logout');
        } catch { /* swallow */ }
        localStorage.removeItem('wifi_token');
        localStorage.removeItem('wifi_refresh');
        localStorage.removeItem('wifi_user');
        setToken(null);
        setUser(null);
        delete api.defaults.headers.common['Authorization'];
    }, [token]);

    const refreshUser = useCallback(async () => {
        try {
            const res = await api.get('/auth/me');
            const userData = res.data.data;
            setUser(userData);
            localStorage.setItem('wifi_user', JSON.stringify(userData));
        } catch { /* ignore */ }
    }, []);

    return (
        <AuthContext.Provider value={{ user, token, loading, isAuthenticated, login, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
}
