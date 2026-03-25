import { useState, useEffect } from 'react';
import {
    PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
    AreaChart, Area, XAxis, YAxis, CartesianGrid,
    BarChart, Bar
} from 'recharts';
import api from '../api/api';
import toast from 'react-hot-toast';

const COLORS = ['#6366f1', '#0ea5e9', '#8b5cf6', '#22c55e', '#f59e0b', '#ec4899'];

export default function AnalyticsDashboard() {
    const [overview, setOverview] = useState({ totalQueries: 0, activeUsers: 0, topDomains: [] });
    const [activity, setActivity] = useState([]);
    const [topUsers, setTopUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const [overviewRes, activityRes, usersRes] = await Promise.all([
                    api.get('/admin/analytics/overview'),
                    api.get('/admin/analytics/activity'),
                    api.get('/admin/analytics/users')
                ]);
                setOverview(overviewRes.data.data);

                // Format activity data
                const formattedActivity = activityRes.data.data.map(d => ({
                    time: `${d.hour}:00`,
                    requests: d.queries
                }));
                // Fill missing hours if needed
                setActivity(formattedActivity);

                setTopUsers(usersRes.data.data);
            } catch (err) {
                toast.error('Failed to load analytics data');
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();
        const interval = setInterval(fetchAnalytics, 30000); // refresh every 30s
        return () => clearInterval(interval);
    }, []);

    if (loading) return <div className="spinner" style={{ margin: '60px auto' }} />;

    return (
        <div className="analytics-dashboard">
            {/* KPI Cards */}
            <div className="grid-3 mb-3">
                <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(99,102,241,0.02) 100%)', borderColor: 'rgba(99,102,241,0.2)' }}>
                    <span className="stat-label text-primary">Total DNS Requests Today</span>
                    <span className="stat-value">{overview.totalQueries.toLocaleString()}</span>
                </div>
                <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(14,165,233,0.1) 0%, rgba(14,165,233,0.02) 100%)', borderColor: 'rgba(14,165,233,0.2)' }}>
                    <span className="stat-label text-info">Active Users Today</span>
                    <span className="stat-value">{overview.activeUsers}</span>
                </div>
                <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(34,197,94,0.1) 0%, rgba(34,197,94,0.02) 100%)', borderColor: 'rgba(34,197,94,0.2)' }}>
                    <span className="stat-label text-success">Most Visited Domain</span>
                    <span className="stat-value" style={{ fontSize: '1.2rem', marginTop: 10, wordBreak: 'break-all' }}>
                        {overview.topDomains[0]?.domain || 'N/A'}
                    </span>
                    <span className="stat-sub">{overview.topDomains[0]?.hits || 0} hits</span>
                </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid-2 mb-3">
                {/* Network Activity Area Chart */}
                <div className="card" style={{ padding: 20 }}>
                    <h3 className="mb-2" style={{ fontSize: '1.1rem' }}>Network Activity (Today)</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <AreaChart data={activity} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorReq" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                <XAxis dataKey="time" stroke="#64748b" fontSize={12} tickLine={false} />
                                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip
                                    contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff' }}
                                    itemStyle={{ color: '#fff' }}
                                />
                                <Area type="monotone" dataKey="requests" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorReq)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Top Domains Pie Chart */}
                <div className="card" style={{ padding: 20 }}>
                    <h3 className="mb-2" style={{ fontSize: '1.1rem' }}>Top Visited Domains</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie
                                    data={overview.topDomains}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={70}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="hits"
                                    nameKey="domain"
                                >
                                    {overview.topDomains.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff' }}
                                    formatter={(value) => [`${value} hits`, 'Requests']}
                                />
                                <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '0.8rem', color: '#cbd5e1' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="card mb-3" style={{ padding: 20 }}>
                <h3 className="mb-2" style={{ fontSize: '1.1rem' }}>Most Active Users</h3>
                <div style={{ width: '100%', height: 350 }}>
                    <ResponsiveContainer>
                        <BarChart data={topUsers} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                            <XAxis
                                dataKey="name"
                                stroke="#64748b"
                                fontSize={12}
                                tickLine={false}
                                angle={-45}
                                textAnchor="end"
                            />
                            <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                            <Tooltip
                                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff' }}
                                formatter={(value) => [`${value} queries`, 'Total Usage']}
                            />
                            <Bar dataKey="total_queries" fill="#0ea5e9" radius={[4, 4, 0, 0]}>
                                {topUsers.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <p className="text-muted" style={{ fontSize: '0.8rem', textAlign: 'center' }}>
                Analytics data is collected anonymously via DNS queries and correlates to authenticated 10.42.0.x IPs.
            </p>
        </div>
    );
}
