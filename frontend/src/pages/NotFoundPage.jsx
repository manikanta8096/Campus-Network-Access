import { useNavigate } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function NotFoundPage() {
    const navigate = useNavigate();
    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            <div style={{ fontSize: '6rem', fontWeight: 800, background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>404</div>
            <h2>Page Not Found</h2>
            <p style={{ color: 'var(--text-secondary)' }}>The page you're looking for doesn't exist.</p>
            <button className="btn btn-primary" onClick={() => navigate('/')}><Home size={16} /> Go Home</button>
        </div>
    );
}
