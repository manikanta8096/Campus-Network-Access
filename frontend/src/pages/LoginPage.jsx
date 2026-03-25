import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wifi, Mail, Lock, Monitor, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import './AuthPage.css';

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [view, setView] = useState('login'); // 'login' or 'forgot'
    const [form, setForm] = useState({ email: '', password: '', macAddress: '', studentId: '' });
    const [busy, setBusy] = useState(false);
    const [showPw, setShowPw] = useState(false);

    const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setBusy(true);

        if (view === 'forgot') {
            try {
                const res = await api.post('/auth/forgot-password', { email: form.email, studentId: form.studentId });
                toast.success(res.data.message || 'Request submitted successfully.');
                setView('login');
            } catch (err) {
                toast.error(err.response?.data?.message || 'Failed to submit reset request.');
            } finally {
                setBusy(false);
            }
            return;
        }

        try {
            await login(form.email, form.password, form.macAddress || undefined);
            toast.success('Welcome back! Access granted.');
            navigate('/dashboard');
        } catch (err) {
            const msg = err.response?.data?.message || 'Login failed';
            toast.error(msg);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="auth-root">
            <div className="auth-bg-orb orb-1" />
            <div className="auth-bg-orb orb-2" />

            <div className="auth-card">
                <div className="auth-header">
                    <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                        <img src="/logo.png" alt="College Logo" style={{ maxHeight: '70px', objectFit: 'contain' }} />
                    </div>
                    <h1>{view === 'login' ? 'Sign In' : 'Reset Password'}</h1>
                    <p>{view === 'login' ? 'Access Campus WiFi with your credentials' : 'Submit a password reset request to the Admin'}</p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <div className="input-icon-wrap">
                            <Mail size={16} className="input-icon" />
                            <input
                                id="login-email"
                                className="form-input with-icon"
                                type="email"
                                name="email"
                                placeholder="you@campus.edu"
                                value={form.email}
                                onChange={handleChange}
                                required
                                autoFocus
                            />
                        </div>
                    </div>

                    {view === 'login' ? (
                        <>
                            <div className="form-group">
                                <label className="form-label">Password</label>
                                <div className="input-icon-wrap">
                                    <Lock size={16} className="input-icon" />
                                    <input
                                        id="login-password"
                                        className="form-input with-icon with-icon-right"
                                        type={showPw ? 'text' : 'password'}
                                        name="password"
                                        placeholder="••••••••"
                                        value={form.password}
                                        onChange={handleChange}
                                        required
                                    />
                                    <button type="button" className="input-icon-btn" onClick={() => setShowPw(v => !v)}>
                                        {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">
                                    MAC Address <span className="text-muted">(optional – auto-detected on portal)</span>
                                </label>
                                <div className="input-icon-wrap">
                                    <Monitor size={16} className="input-icon" />
                                    <input
                                        id="login-mac"
                                        className="form-input with-icon"
                                        type="text"
                                        name="macAddress"
                                        placeholder="AA:BB:CC:DD:EE:FF"
                                        value={form.macAddress}
                                        onChange={handleChange}
                                        pattern="^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$"
                                        title="Format: AA:BB:CC:DD:EE:FF"
                                    />
                                </div>
                                <span className="form-hint">
                                    Leave blank to use server-detected MAC (captive portal mode)
                                </span>
                            </div>
                        </>
                    ) : (
                        <div className="form-group">
                            <label className="form-label">Roll Number</label>
                            <input
                                className="form-input"
                                type="text"
                                name="studentId"
                                placeholder="E.g. 23A81A0512"
                                value={form.studentId}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    )}

                    <button id="login-submit" type="submit" className="btn btn-primary btn-full btn-lg" disabled={busy}>
                        {busy ? <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Processing…</> : (view === 'login' ? 'Sign In' : 'Submit Request')}
                    </button>
                </form>

                <p className="auth-switch" style={{ marginTop: 20 }}>
                    {view === 'login' ? (
                        <a href="#!" onClick={(e) => { e.preventDefault(); setView('forgot'); }}>Forgot Password?</a>
                    ) : (
                        <a href="#!" onClick={(e) => { e.preventDefault(); setView('login'); }}>Back to Login</a>
                    )}
                </p>

                <p className="auth-switch" style={{ marginTop: 10 }}>
                    Don't have an account? <Link to="/register">Create one</Link>
                </p>
            </div>
        </div>
    );
}
