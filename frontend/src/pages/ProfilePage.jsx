import { useEffect, useState } from 'react';
import { User, Lock, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';

export default function ProfilePage() {
    const { user, refreshUser } = useAuth();
    const [profile, setProfile] = useState({ name: '', department: '', studentId: '' });
    const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
    const [busy, setBusy] = useState(false);
    const [pwBusy, setPwBusy] = useState(false);
    const [tab, setTab] = useState('info');

    useEffect(() => {
        api.get('/profile').then(r => {
            const d = r.data.data;
            setProfile({ name: d.name, department: d.department || '', studentId: d.student_id || '' });
        });
    }, []);

    const handleProfileSave = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            await api.put('/profile', profile);
            await refreshUser();
            toast.success('Profile updated!');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Update failed');
        } finally { setBusy(false); }
    };

    const handlePwSave = async (e) => {
        e.preventDefault();
        if (pwForm.newPassword !== pwForm.confirm) return toast.error('Passwords do not match');
        setPwBusy(true);
        try {
            await api.put('/profile/password', { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
            toast.success('Password changed!');
            setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to change password');
        } finally { setPwBusy(false); }
    };

    return (
        <div className="container page" style={{ maxWidth: 640 }}>
            <h2 className="mb-3">My Profile</h2>

            <div className="flex gap-1 mb-3">
                {['info', 'password'].map(t => (
                    <button key={t} id={`tab-${t}`}
                        className={`btn ${tab === t ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                        onClick={() => setTab(t)}>
                        {t === 'info' ? <><User size={14} /> Info</> : <><Lock size={14} /> Password</>}
                    </button>
                ))}
            </div>

            {tab === 'info' && (
                <div className="card">
                    <form onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <div className="form-group">
                            <label className="form-label">Full Name</label>
                            <input id="profile-name" className="form-input" value={profile.name}
                                onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Email</label>
                            <input className="form-input" value={user?.email || ''} disabled style={{ opacity: 0.5 }} />
                            <span className="form-hint">Email cannot be changed</span>
                        </div>
                        <div className="form-group">
                            <label className="form-label">{user?.role === 'student' ? 'Roll Number' : 'Faculty ID'}</label>
                            <input id="profile-studentId" className="form-input" value={profile.studentId}
                                onChange={e => setProfile(p => ({ ...p, studentId: e.target.value }))} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Department</label>
                            <input id="profile-department" className="form-input" value={profile.department}
                                onChange={e => setProfile(p => ({ ...p, department: e.target.value }))} placeholder="e.g. Computer Science" />
                        </div>
                        <button id="profile-save-btn" type="submit" className="btn btn-primary" disabled={busy}>
                            <Save size={16} /> {busy ? 'Saving…' : 'Save Changes'}
                        </button>
                    </form>
                </div>
            )}

            {tab === 'password' && (
                <div className="card">
                    <form onSubmit={handlePwSave} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <div className="form-group">
                            <label className="form-label">Current Password</label>
                            <input id="pw-current" className="form-input" type="password" value={pwForm.currentPassword}
                                onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">New Password</label>
                            <input id="pw-new" className="form-input" type="password" value={pwForm.newPassword}
                                onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))} required minLength={8} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Confirm New Password</label>
                            <input id="pw-confirm" className="form-input" type="password" value={pwForm.confirm}
                                onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))} required />
                        </div>
                        <button id="pw-save-btn" type="submit" className="btn btn-primary" disabled={pwBusy}>
                            <Lock size={16} /> {pwBusy ? 'Changing…' : 'Change Password'}
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}
