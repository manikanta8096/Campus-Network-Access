import axios from 'axios';

const api = axios.create({
    // Use relative /api path — goes through Vite proxy to backend.
    // Do NOT use http://10.42.0.1:5000 directly: firewall blocks port 5000
    // for unauthenticated devices. Port 80 → 5173 (Vite) is always open.
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
});

// Attach stored token on every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('wifi_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
    (res) => res,
    async (err) => {
        const original = err.config;
        if (err.response?.status === 401 && !original._retry) {
            original._retry = true;
            const refresh = localStorage.getItem('wifi_refresh');
            if (refresh) {
                try {
                    const mac = localStorage.getItem('wifi_mac') || undefined;
                    const { data } = await api.post('/auth/refresh', { refreshToken: refresh, macAddress: mac });
                    const newToken = data.data.accessToken;
                    localStorage.setItem('wifi_token', newToken);
                    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
                    original.headers['Authorization'] = `Bearer ${newToken}`;
                    return api(original);
                } catch {
                    localStorage.removeItem('wifi_token');
                    localStorage.removeItem('wifi_refresh');
                    localStorage.removeItem('wifi_user');
                    window.location.href = '/login';
                }
            }
        }
        return Promise.reject(err);
    },
);

export default api;
