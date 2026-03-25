import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Wifi, LayoutDashboard, Monitor, User, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './Navbar.css';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const isActive = (path) => location.pathname === path;

    const handleLogout = async () => {
        await logout();
        toast.success('Logged out successfully');
        navigate('/');
    };

    const navLinks = [
        { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
        { to: '/devices', label: 'Devices', icon: <Monitor size={16} /> },
        { to: '/profile', label: 'Profile', icon: <User size={16} /> },
        ...(user?.role === 'admin' || user?.role === 'faculty'
            ? [{ to: '/admin', label: 'Admin', icon: <ShieldCheck size={16} /> }]
            : []),
    ];

    return (
        <nav className="navbar">
            <div className="container navbar-inner">
                <Link to="/dashboard" className="navbar-brand">
                    <Wifi size={22} />
                    <span>Campus WiFi</span>
                </Link>

                <div className="navbar-links">
                    {navLinks.map(({ to, label, icon }) => (
                        <Link key={to} to={to} className={`nav-link ${isActive(to) ? 'active' : ''}`}>
                            {icon} {label}
                        </Link>
                    ))}
                </div>

                <div className="navbar-right">
                    <span className={`badge badge-${user?.role}`}>{user?.role}</span>
                    <span className="nav-username">{user?.name}</span>
                    <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                        <LogOut size={15} /> Logout
                    </button>
                </div>
            </div>
        </nav>
    );
}
