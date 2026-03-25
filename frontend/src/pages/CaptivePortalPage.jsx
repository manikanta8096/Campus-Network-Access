import { useNavigate } from 'react-router-dom';
import { Shield, Wifi } from 'lucide-react';
import './CaptivePortalPage.css';

export default function CaptivePortalPage() {
    const navigate = useNavigate();

    return (
        <div className="portal-root">
            {/* College name above the card */}
            <div className="portal-college-name">
                <h1>Sri Vasavi Engineering College</h1>
                <p>Department of Computer Science &amp; Engineering</p>
            </div>

            <div className="portal-card">
                {/* Blue header bar */}
                <div className="portal-card-header">Campus WiFi Authentication</div>

                <div className="portal-card-body">
                    {/* College logo */}
                    <div className="portal-logo">
                        <img src="/logo.png" alt="SVEC Logo" />
                    </div>

                    <p className="portal-title">SVEC Campus Internet</p>
                    <p className="portal-sub">
                        You are connected to <strong>CampusWiFi</strong> but not yet authenticated.<br />
                        Sign in with your campus credentials to access the internet.
                    </p>

                    <div className="portal-actions">
                        <button className="btn btn-primary" onClick={() => navigate('/login')}>
                            Sign In
                        </button>
                        <button className="btn btn-secondary" onClick={() => navigate('/register')}>
                            Create Account
                        </button>
                    </div>

                    <div className="portal-features">
                        <div className="portal-feature"><Shield size={15} /><span>Secured with JWT authentication</span></div>
                        <div className="portal-feature"><Wifi size={15} /><span>Students: 1 device | Faculty: 5 devices</span></div>
                    </div>

                    <p className="portal-footer">
                        Support: <a href="mailto:itsupport@sves.org.in">itsupport@sves.org.in</a>
                    </p>
                </div>
            </div>
        </div>
    );
}
