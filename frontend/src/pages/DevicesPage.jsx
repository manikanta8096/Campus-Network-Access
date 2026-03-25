import { useEffect, useState } from 'react';
import { Monitor, Plus, Trash2, Wifi } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';

function formatDate(d) { return d ? new Date(d).toLocaleString() : '—'; }

export default function DevicesPage() {
    const { user } = useAuth();
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ macAddress: '', deviceName: '' });
    const [busy, setBusy] = useState(false);

    const load = () => {
        setLoading(true);
        api.get('/devices')
            .then(r => setDevices(r.data.data || []))
            .catch(() => toast.error('Failed to load devices'))
            .finally(() => setLoading(false));
    };

    useEffect(load, []);

    const activeCount = devices.filter(d => d.is_active).length;
    const atLimit = activeCount >= (user?.maxDevices || 1);

    const handleAdd = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            await api.post('/devices', form);
            toast.success('Device registered!');
            setForm({ macAddress: '', deviceName: '' });
            setShowForm(false);
            load();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to add device');
        } finally { setBusy(false); }
    };

    const handleRemove = async (id, mac) => {
        if (!confirm(`Remove device ${mac}? This will invalidate its active session.`)) return;
        try {
            await api.delete(`/devices/${id}`);
            toast.success('Device removed');
            load();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to remove device');
        }
    };

    return (
        <div className="container page">
            <div className="flex-between mb-3">
                <div>
                    <h2>My Devices</h2>
                    <p className="text-secondary" style={{ marginTop: 4 }}>
                        {activeCount} / {user?.maxDevices} devices in use
                    </p>
                </div>
                <button
                    id="add-device-btn"
                    className="btn btn-primary"
                    onClick={() => setShowForm(v => !v)}
                    disabled={atLimit}
                    title={atLimit ? `Device limit of ${user?.maxDevices} reached` : 'Add new device'}
                >
                    <Plus size={16} /> Add Device
                </button>
            </div>

            {atLimit && user?.role === 'student' && (
                <div className="alert alert-warning mb-3">
                    <Wifi size={16} />
                    Students can only register <strong>1 device</strong>. Remove the existing device to add a new one.
                </div>
            )}

            {showForm && (
                <div className="card mb-3">
                    <h3 className="mb-2">Register New Device</h3>
                    <form onSubmit={handleAdd} className="auth-form" style={{ gap: 16 }}>
                        <div className="grid-2">
                            <div className="form-group">
                                <label className="form-label">MAC Address *</label>
                                <input id="mac-input" className="form-input" type="text" placeholder="AA:BB:CC:DD:EE:FF"
                                    pattern="^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$"
                                    value={form.macAddress} onChange={e => setForm(f => ({ ...f, macAddress: e.target.value }))}
                                    required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Device Name</label>
                                <input id="devicename-input" className="form-input" type="text" placeholder="My Laptop"
                                    value={form.deviceName} onChange={e => setForm(f => ({ ...f, deviceName: e.target.value }))} />
                            </div>
                        </div>
                        <div className="flex gap-1">
                            <button id="save-device-btn" type="submit" className="btn btn-primary" disabled={busy}>
                                {busy ? 'Saving…' : 'Save Device'}
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="card">
                {loading ? (
                    <div className="spinner" style={{ margin: '40px auto' }} />
                ) : devices.length === 0 ? (
                    <div className="text-center" style={{ padding: '48px 0' }}>
                        <Monitor size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
                        <p className="text-secondary">No devices registered yet.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Device</th><th>MAC Address</th><th>IP Address</th>
                                    <th>Registered</th><th>Last Seen</th><th>Status</th><th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {devices.map(d => (
                                    <tr key={d.id}>
                                        <td><strong>{d.device_name || 'Unnamed'}</strong></td>
                                        <td><code style={{ fontSize: '0.8rem' }}>{d.mac_address}</code></td>
                                        <td>{d.ip_address || '—'}</td>
                                        <td style={{ fontSize: '0.8rem' }}>{formatDate(d.registered_at)}</td>
                                        <td style={{ fontSize: '0.8rem' }}>{formatDate(d.last_seen)}</td>
                                        <td><span className={`badge badge-${d.is_active ? 'active' : 'inactive'}`}>{d.is_active ? 'Active' : 'Inactive'}</span></td>
                                        <td>
                                            <button className="btn btn-danger btn-sm" onClick={() => handleRemove(d.id, d.mac_address)}>
                                                <Trash2 size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
