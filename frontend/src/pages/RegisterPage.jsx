import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wifi, Mail, Lock, User, Briefcase, GraduationCap } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/api';
import './AuthPage.css';

export default function RegisterPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        name: '', email: '', password: '', confirmPassword: '',
        role: 'student', studentId: '', department: '',
    });
    const [busy, setBusy] = useState(false);

    const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.password !== form.confirmPassword) {
            return toast.error('Passwords do not match');
        }
        setBusy(true);
        try {
            await api.post('/auth/register', form);
            toast.success('Account created! Please sign in.');
            navigate('/login');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Registration failed');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="auth-root">
            <div className="auth-bg-orb orb-1" />
            <div className="auth-bg-orb orb-2" />

            <div className="auth-card auth-card-wide">
                <div className="auth-header">
                    <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                        <img src="/logo.png" alt="College Logo" style={{ maxHeight: '70px', objectFit: 'contain' }} />
                    </div>
                    <h1>Create Account</h1>
                    <p>Register for Campus WiFi access</p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    {/* Role selector */}
                    <div className="role-tabs">
                        {['student', 'faculty'].map(r => (
                            <button
                                key={r}
                                type="button"
                                id={`role-${r}`}
                                className={`role-tab ${form.role === r ? 'active' : ''}`}
                                onClick={() => setForm(f => ({ ...f, role: r }))}
                            >
                                {r === 'student' ? <GraduationCap size={18} /> : <Briefcase size={18} />}
                                {r.charAt(0).toUpperCase() + r.slice(1)}
                            </button>
                        ))}
                    </div>

                    <div className="grid-2">
                        <div className="form-group">
                            <label className="form-label">Full Name</label>
                            <div className="input-icon-wrap">
                                <User size={16} className="input-icon" />
                                <input id="reg-name" className="form-input with-icon" type="text" name="name"
                                    placeholder="Your full name" value={form.name} onChange={handleChange} required />
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label">{form.role === 'student' ? 'Roll Number' : 'Faculty ID'}</label>
                            <input id="reg-studentId" className="form-input" type="text" name="studentId"
                                placeholder={form.role === 'student' ? 'STU2024001' : 'FAC2024001'}
                                value={form.studentId} onChange={handleChange} />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <div className="input-icon-wrap">
                            <Mail size={16} className="input-icon" />
                            <input id="reg-email" className="form-input with-icon" type="email" name="email"
                                placeholder="you@campus.edu" value={form.email} onChange={handleChange} required />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Department</label>
                        <input id="reg-department" className="form-input" type="text" name="department"
                            placeholder="e.g. Computer Science" value={form.department} onChange={handleChange} />
                    </div>

                    <div className="grid-2">
                        <div className="form-group">
                            <label className="form-label">Password</label>
                            <div className="input-icon-wrap">
                                <Lock size={16} className="input-icon" />
                                <input id="reg-password" className="form-input with-icon" type="password" name="password"
                                    placeholder="Min 8 characters" value={form.password} onChange={handleChange}
                                    required minLength={8} />
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Confirm Password</label>
                            <div className="input-icon-wrap">
                                <Lock size={16} className="input-icon" />
                                <input id="reg-confirm" className="form-input with-icon" type="password" name="confirmPassword"
                                    placeholder="Repeat password" value={form.confirmPassword} onChange={handleChange} required />
                            </div>
                        </div>
                    </div>

                    {form.role === 'student' && (
                        <div className="alert alert-info">
                            <Wifi size={16} />
                            Students are limited to <strong>1 device</strong>. Logging in from a new device will invalidate your previous session.
                        </div>
                    )}
                    {form.role === 'faculty' && (
                        <div className="alert alert-info">
                            <Briefcase size={16} />
                            Faculty can register up to <strong>5 devices</strong> with higher priority access.
                        </div>
                    )}

                    <button id="reg-submit" type="submit" className="btn btn-primary btn-full btn-lg" disabled={busy}>
                        {busy ? 'Creating account…' : 'Create Account'}
                    </button>
                </form>

                <p className="auth-switch">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
            </div>
        </div>
    );
}
