import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wifi, Monitor, Clock, User, ChevronRight, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import './DashboardPage.css';

function formatDate(d) {
    return d ? new Date(d).toLocaleString() : '—';
}

export default function DashboardPage() {
    const { user } = useAuth();
    const [devices, setDevices] = useState([]);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.get('/devices'),
            api.get('/profile/logs'),
        ]).then(([dRes, lRes]) => {
            setDevices(dRes.data.data || []);
            setLogs(lRes.data.data?.slice(0, 6) || []);
        }).catch(() => toast.error('Failed to load dashboard data'))
            .finally(() => setLoading(false));
    }, []);

    const activeDevices = devices.filter(d => d.is_active).length;

    return (
        <div className="container page">
            {/* Welcome banner */}
            <div className="dash-banner">
                <div>
                    <h1 className="dash-welcome">Welcome back, <span>{user?.name?.split(' ')[0]}</span> 👋</h1>
                    <p className="text-secondary">You are connected to <strong>CampusNet</strong>. Internet access is active.</p>
                </div>
                <div className="flex gap-1">
                    <span className={`badge badge-${user?.role}`}>{user?.role}</span>
                    <span className="badge badge-active">● Online</span>
                </div>
            </div>

            {/* Stats */}
            <div className="grid-4 mt-3">
                {[
                    { label: 'Active Devices', value: activeDevices, icon: <Monitor size={20} />, color: '#818cf8' },
                    { label: 'Device Limit', value: user?.maxDevices || '—', icon: <Wifi size={20} />, color: '#38bdf8' },
                    { label: 'Total Devices', value: devices.length, icon: <Activity size={20} />, color: '#4ade80' },
                    { label: 'Recent Events', value: logs.length, icon: <Clock size={20} />, color: '#fbbf24' },
                ].map(({ label, value, icon, color }) => (
                    <div className="stat-card" key={label}>
                        <div className="stat-icon" style={{ color }}>{icon}</div>
                        <div className="stat-value">{loading ? '…' : value}</div>
                        <div className="stat-label">{label}</div>
                    </div>
                ))}
            </div>

            <div className="dash-grid mt-3">
                {/* Active devices summary */}
                <div className="card">
                    <div className="flex-between mb-2">
                        <h3>Current Devices</h3>
                        <Link to="/devices" className="btn btn-secondary btn-sm">
                            Manage <ChevronRight size={14} />
                        </Link>
                    </div>
                    {loading ? (
                        <div className="spinner" />
                    ) : devices.length === 0 ? (
                        <p className="text-muted text-center mt-2">No devices registered yet.</p>
                    ) : (
                        <div className="device-list">
                            {devices.slice(0, 4).map(d => (
                                <div className="device-row" key={d.id}>
                                    <Monitor size={16} style={{ color: d.is_active ? '#4ade80' : '#64748b' }} />
                                    <div className="device-info">
                                        <span className="device-name">{d.device_name || 'Unnamed Device'}</span>
                                        <span className="device-mac text-muted">{d.mac_address}</span>
                                    </div>
                                    <span className={`badge badge-${d.is_active ? 'active' : 'inactive'}`}>
                                        {d.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Recent activity */}
                <div className="card">
                    <div className="flex-between mb-2">
                        <h3>Recent Activity</h3>
                    </div>
                    {loading ? (
                        <div className="spinner" />
                    ) : logs.length === 0 ? (
                        <p className="text-muted text-center mt-2">No activity yet.</p>
                    ) : (
                        <div className="log-list">
                            {logs.map(l => (
                                <div className="log-row" key={l.id}>
                                    <span className={`log-action log-${l.action.toLowerCase()}`}>{l.action}</span>
                                    <span className="log-time text-muted">{formatDate(l.created_at)}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Account info */}
            <div className="card mt-3">
                <h3 className="mb-2">Account Information</h3>
                <div className="grid-3">
                    {[
                        { label: 'Name', value: user?.name },
                        { label: 'Email', value: user?.email },
                        { label: 'Role', value: user?.role },
                        { label: 'Department', value: user?.department || '—' },
                        { label: 'ID', value: user?.studentId || '—' },
                    ].map(({ label, value }) => (
                        <div key={label} className="info-item">
                            <span className="info-label">{label}</span>
                            <span className="info-value">{value}</span>
                        </div>
                    ))}
                    <Link to="/profile" className="btn btn-secondary btn-sm" style={{ alignSelf: 'center' }}>
                        <User size={14} /> Edit Profile
                    </Link>
                </div>
            </div>
        </div>
    );
}
