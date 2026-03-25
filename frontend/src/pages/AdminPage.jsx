import { useEffect, useState } from 'react';
import { Users, Monitor, Activity, BanIcon, CheckCircle, BarChart2, Inbox, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import AnalyticsDashboard from '../components/AnalyticsDashboard';

function formatDate(d) { return d ? new Date(d).toLocaleString() : '—'; }

export default function AdminPage() {
    const { user } = useAuth();
    const [tab, setTab] = useState('analytics');
    const [users, setUsers] = useState([]);
    const [logs, setLogs] = useState([]);
    const [devices, setDevices] = useState([]);
    const [requests, setRequests] = useState([]);
    const [searchRoll, setSearchRoll] = useState('');
    const [loading, setLoading] = useState(false);

    const loadUsers = () => { setLoading(true); api.get('/admin/users').then(r => setUsers(r.data.data || [])).catch(e => toast.error(e.response?.data?.message || `Users: ${e.message}`)).finally(() => setLoading(false)); };
    const loadLogs = () => { setLoading(true); api.get('/admin/logs').then(r => setLogs(r.data.data || [])).catch(e => toast.error(e.response?.data?.message || `Logs: ${e.message}`)).finally(() => setLoading(false)); };
    const loadDevices = () => { setLoading(true); api.get('/admin/devices').then(r => setDevices(r.data.data || [])).catch(e => toast.error(e.response?.data?.message || `Devices: ${e.message}`)).finally(() => setLoading(false)); };
    const loadRequests = () => { setLoading(true); api.get('/admin/reset-requests').then(r => setRequests(r.data.data || [])).catch(e => toast.error(e.response?.data?.message || `Requests: ${e.message}`)).finally(() => setLoading(false)); };

    useEffect(() => {
        if (tab === 'users') loadUsers();
        if (tab === 'logs') loadLogs();
        if (tab === 'devices') loadDevices();
        if (tab === 'requests') loadRequests();
    }, [tab]);

    const toggleUser = async (id, isActive) => {
        try {
            await api.patch(`/admin/users/${id}/status`, { isActive: !isActive });
            toast.success(`User ${isActive ? 'deactivated' : 'activated'}`);
            loadUsers();
        } catch (err) { toast.error(err.response?.data?.message || 'Action failed'); }
    };

    const invalidateSessions = async (userId) => {
        if (!confirm('Invalidate all sessions for this user?')) return;
        try {
            await api.delete(`/admin/sessions/${userId}`);
            toast.success('Sessions invalidated');
        } catch (err) { toast.error(err.response?.data?.message || 'Action failed'); }
    };

    const handleRequestAction = async (id, action) => {
        if (action === 'approve' && !confirm('This will reset the user\'s password to Reset@1234 and kill their active sessions. Proceed?')) return;
        try {
            await api.post(`/admin/reset-requests/${id}/${action}`);
            toast.success(`Request ${action}d successfully`);
            loadRequests();
        } catch (err) { toast.error(err.response?.data?.message || 'Action failed'); }
    };

    const tabs = [
        { id: 'analytics', label: 'Analytics', icon: <BarChart2 size={15} />, show: true },
        { id: 'requests', label: 'Requests', icon: <Inbox size={15} />, show: user?.role === 'admin' },
        { id: 'users', label: 'Users', icon: <Users size={15} />, show: user?.role === 'admin' },
        { id: 'logs', label: 'Logs', icon: <Activity size={15} />, show: true },
        { id: 'devices', label: 'Devices', icon: <Monitor size={15} />, show: true },
    ].filter(t => t.show);

    return (
        <div className="container page">
            <h2 className="mb-3">Admin Panel</h2>

            <div className="flex gap-1 mb-3" style={{ overflowX: 'auto', paddingBottom: '4px' }}>
                {tabs.map(t => (
                    <button key={t.id} id={`admin-tab-${t.id}`}
                        className={`btn ${tab === t.id ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                        onClick={() => setTab(t.id)}>
                        {t.icon} {t.label}
                    </button>
                ))}
            </div>

            {/* Analytics Dashboard */}
            {tab === 'analytics' && <AnalyticsDashboard />}

            {/* Requests tab */}
            {tab === 'requests' && (
                <div className="card">
                    <div style={{ marginBottom: 15 }}>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="🔍 Search Roll Number..."
                            value={searchRoll}
                            onChange={(e) => setSearchRoll(e.target.value)}
                            style={{ maxWidth: 300 }}
                        />
                    </div>
                    {loading ? <div className="spinner" style={{ margin: '40px auto' }} /> : (
                        <div className="table-wrap">
                            <table>
                                <thead><tr><th>Time</th><th>Name</th><th>Roll Number</th><th>Email</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {requests
                                        .filter(r => !searchRoll || (r.student_id && r.student_id.toLowerCase().includes(searchRoll.toLowerCase())))
                                        .map(r => (
                                            <tr key={r.id}>
                                                <td style={{ fontSize: '0.8rem' }}>{formatDate(r.created_at)}</td>
                                                <td><strong>{r.name}</strong></td>
                                                <td style={{ fontFamily: 'monospace', color: 'var(--primary-color)' }}>{r.student_id || '—'}</td>
                                                <td style={{ fontSize: '0.8rem' }}>{r.email}</td>
                                                <td style={{ display: 'flex', gap: 6 }}>
                                                    <button className="btn btn-primary btn-sm" onClick={() => handleRequestAction(r.id, 'approve')} title="Approve & Reset Password">
                                                        <Check size={14} /> Accept
                                                    </button>
                                                    <button className="btn btn-danger btn-sm" onClick={() => handleRequestAction(r.id, 'reject')} title="Reject Request">
                                                        <X size={14} /> Reject
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    {requests.length === 0 && (
                                        <tr><td colSpan="5" style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>No pending requests</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Users table */}
            {tab === 'users' && (
                <div className="card">
                    {loading ? <div className="spinner" style={{ margin: '40px auto' }} /> : (
                        <div className="table-wrap">
                            <table>
                                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Dept</th><th>Devices</th><th>Status</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {users.map(u => (
                                        <tr key={u.id}>
                                            <td><strong>{u.name}</strong></td>
                                            <td style={{ fontSize: '0.8rem' }}>{u.email}</td>
                                            <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                                            <td style={{ fontSize: '0.8rem' }}>{u.department || '—'}</td>
                                            <td>{u.max_devices}</td>
                                            <td><span className={`badge badge-${u.is_active ? 'active' : 'inactive'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                                            <td style={{ display: 'flex', gap: 6 }}>
                                                <button className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-secondary'}`}
                                                    onClick={() => toggleUser(u.id, u.is_active)} title={u.is_active ? 'Deactivate' : 'Activate'}>
                                                    {u.is_active ? <BanIcon size={13} /> : <CheckCircle size={13} />}
                                                </button>
                                                <button className="btn btn-secondary btn-sm" onClick={() => invalidateSessions(u.id)} title="Kill Sessions">✕</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Logs table */}
            {tab === 'logs' && (
                <div className="card">
                    {loading ? <div className="spinner" style={{ margin: '40px auto' }} /> : (
                        <div className="table-wrap">
                            <table>
                                <thead><tr><th>Time</th><th>User</th><th>Action</th><th>IP</th><th>MAC</th></tr></thead>
                                <tbody>
                                    {logs.map(l => (
                                        <tr key={l.id}>
                                            <td style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{formatDate(l.created_at)}</td>
                                            <td style={{ fontSize: '0.8rem' }}>{l.user_name || '—'}<br /><span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{l.email}</span></td>
                                            <td><span className={`badge badge-${l.action === 'LOGIN' ? 'active' : l.action === 'LOGOUT' ? 'inactive' : 'online'}`}>{l.action}</span></td>
                                            <td style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>{l.ip_address || '—'}</td>
                                            <td style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>{l.mac_address || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Devices table */}
            {tab === 'devices' && (
                <div className="card">
                    {loading ? <div className="spinner" style={{ margin: '40px auto' }} /> : (
                        <div className="table-wrap">
                            <table>
                                <thead><tr><th>Device</th><th>MAC</th><th>User</th><th>Role</th><th>IP</th><th>Registered</th><th>Status</th></tr></thead>
                                <tbody>
                                    {devices.map(d => (
                                        <tr key={d.id}>
                                            <td><strong>{d.device_name || 'Unnamed'}</strong></td>
                                            <td style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{d.mac_address}</td>
                                            <td style={{ fontSize: '0.8rem' }}>{d.user_name}</td>
                                            <td><span className={`badge badge-${d.role}`}>{d.role}</span></td>
                                            <td style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{d.ip_address || '—'}</td>
                                            <td style={{ fontSize: '0.78rem' }}>{formatDate(d.registered_at)}</td>
                                            <td><span className={`badge badge-${d.is_active ? 'active' : 'inactive'}`}>{d.is_active ? 'Active' : 'Inactive'}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
