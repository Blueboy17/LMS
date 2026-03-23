import { useNavigate, useLocation } from 'react-router-dom';

export default function Header({ userName, role }) {
  const navigate = useNavigate();
  const location = useLocation();

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const handleLogout = async () => {
    try {
      await fetch('http://localhost:8000/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (e) {
      console.error('Logout failed', e);
    }
    localStorage.removeItem('userName');
    navigate('/');
  };

  const tabs = [
    { label: 'Apply For Leaves', path: '/apply-leave' },
    { label: "Download Parent's Consent Form", path: '#' },
    { label: 'Leaves Status', path: '/leaves-status' },
  ];
  if (role === 'admin') {
    tabs.push({ label: 'Admin Dashboard', path: '/admin' });
  }

  return (
    <header className="portal-header">
      {/* Top Bar – logo + title */}
      <div className="header-top">
        <div className="header-left">
          <img src="/bits-logo.svg" alt="BITS Pilani" className="header-logo" />
          <div className="header-title">
            <span className="campus-name">BITS Pilani</span>
            <span className="campus-sub">Pilani Campus</span>
          </div>
        </div>
        <div className="header-right">
          <span className="swd-label">Student Welfare Division (SWD)</span>
        </div>
      </div>

      {/* Multi-colour accent stripe */}
      <div className="color-stripe">
        <span className="stripe-red"></span>
        <span className="stripe-blue"></span>
        <span className="stripe-yellow"></span>
        <span className="stripe-green"></span>
      </div>

      {/* Navigation Tabs */}
      <nav className="header-nav">
        {tabs.map((tab) => (
          <button
            key={tab.label}
            className={`nav-tab ${location.pathname === tab.path ? 'active' : ''}`}
            onClick={() => tab.path !== '#' && navigate(tab.path)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Info Bar */}
      <div className="header-info-bar">
        <span className="welcome-text">Welcome, {userName || 'User'}</span>
        <span className="info-right">
          {today}
          <span className="separator">|</span>
          <button className="logout-link" onClick={handleLogout}>
            Logout
          </button>
        </span>
      </div>
    </header>
  );
}
