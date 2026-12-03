import { useEffect, useState } from 'react';
import { initializeStore, getCurrentUser, setCurrentUser, getUnreadCount, getAllUsers } from './utils/store';
import { type User } from './data/sampleData';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ShareEnergyPage from './pages/ShareEnergyPage';
import RequestEnergyPage from './pages/RequestEnergyPage';
import MarketplacePage from './pages/MarketplacePage';
import TransactionsPage from './pages/TransactionsPage';
import SolarCreditsPage from './pages/SolarCreditsPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import './SolarShare.css';

type Page = 'home' | 'dashboard' | 'share' | 'request' | 'marketplace' | 'transactions' | 'credits' | 'notifications' | 'profile' | 'admin';

export default function SolarShareApp() {
  const [page, setPage] = useState<Page>('home');
  const [user, setUser] = useState<User>(getCurrentUser());
  const [unread, setUnread] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    initializeStore();
  }, []);

  useEffect(() => {
    setUnread(getUnreadCount(user.id));
  }, [user.id, page]);

  const navigate = (p: Page) => {
    setPage(p);
    setMobileMenu(false);
  };

  const handleLogin = (selectedUser: User) => {
    setCurrentUser(selectedUser);
    setUser(selectedUser);
    setShowAuth(false);
  };

  const isProvider = user.role === 'provider' || user.role === 'both';
  const isConsumer = user.role === 'consumer' || user.role === 'both';

  const navItems: Array<{ page: Page; label: string; icon: string; show: boolean }> = [
    { page: 'home', label: 'Home', icon: '🏠', show: true },
    { page: 'dashboard', label: 'Dashboard', icon: '📊', show: isProvider },
    { page: 'share', label: 'Share Energy', icon: '☀️', show: isProvider },
    { page: 'request', label: 'Request Energy', icon: '⚡', show: isConsumer },
    { page: 'marketplace', label: 'Marketplace', icon: '🏪', show: true },
    { page: 'transactions', label: 'My Transactions', icon: '💳', show: true },
    { page: 'credits', label: 'Solar Credits', icon: '🪙', show: isProvider },
    { page: 'notifications', label: 'Notifications', icon: '🔔', show: true },
    { page: 'profile', label: 'Profile', icon: '👤', show: true },
  ];

  const renderPage = () => {
    switch (page) {
      case 'home': return <HomePage user={user} onNavigate={navigate} />;
      case 'dashboard': return <DashboardPage user={user} />;
      case 'share': return <ShareEnergyPage user={user} />;
      case 'request': return <RequestEnergyPage user={user} />;
      case 'marketplace': return <MarketplacePage user={user} />;
      case 'transactions': return <TransactionsPage user={user} />;
      case 'credits': return <SolarCreditsPage user={user} />;
      case 'notifications': return <NotificationsPage user={user} />;
      case 'profile': return <ProfilePage user={user} onUpdate={setUser} />;
      case 'admin': return <AdminPage />;
      default: return <HomePage user={user} onNavigate={navigate} />;
    }
  };

  return (
    <div className="ss-app">
      {/* Header */}
      <header className="ss-header">
        <div className="ss-header-inner">
          <div className="ss-logo" onClick={() => navigate('home')}>
            <span className="ss-logo-icon">☀️</span>
            <span className="ss-logo-text">Solar<span className="ss-logo-accent">Share</span></span>
          </div>

          <nav className="ss-nav">
            {navItems.filter(n => n.show).map(item => (
              <button
                key={item.page}
                className={`ss-nav-item ${page === item.page ? 'active' : ''}`}
                onClick={() => navigate(item.page)}
              >
                <span className="ss-nav-icon">{item.icon}</span>
                <span className="ss-nav-label">{item.label}</span>
                {item.page === 'notifications' && unread > 0 && (
                  <span className="ss-badge">{unread}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="ss-header-right">
            <button className="ss-user-btn" onClick={() => navigate('profile')}>
              <span className="ss-user-avatar">{user.fullName.charAt(0)}</span>
              <span className="ss-user-name">{user.fullName.split(' ')[0]}</span>
            </button>
            <button className="ss-mobile-menu-btn" onClick={() => setMobileMenu(!mobileMenu)}>
              {mobileMenu ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileMenu && (
        <div className="ss-mobile-menu">
          {navItems.filter(n => n.show).map(item => (
            <button
              key={item.page}
              className={`ss-mobile-item ${page === item.page ? 'active' : ''}`}
              onClick={() => navigate(item.page)}
            >
              <span className="ss-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.page === 'notifications' && unread > 0 && (
                <span className="ss-badge">{unread}</span>
              )}
            </button>
          ))}
          <hr className="ss-mobile-divider" />
          <button className="ss-mobile-item" onClick={() => setShowAuth(true)}>
            <span>🔄</span><span>Switch User</span>
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="ss-main">
        {renderPage()}
      </main>

      {/* Auth Modal */}
      {showAuth && (
        <div className="ss-modal-overlay" onClick={() => setShowAuth(false)}>
          <div className="ss-modal" onClick={e => e.stopPropagation()}>
            <div className="ss-modal-header">
              <h2>Switch User</h2>
              <button className="ss-modal-close" onClick={() => setShowAuth(false)}>✕</button>
            </div>
            <div className="ss-modal-body">
              <p className="ss-modal-subtitle">Select a user to explore SolarShare from different perspectives:</p>
              <div className="ss-user-grid">
                {getAllUsers().map(u => (
                  <button
                    key={u.id}
                    className={`ss-user-card ${u.id === user.id ? 'selected' : ''}`}
                    onClick={() => handleLogin(u)}
                  >
                    <div className="ss-user-card-avatar">{u.fullName.charAt(0)}</div>
                    <div className="ss-user-card-info">
                      <strong>{u.fullName}</strong>
                      <span className="ss-user-role-badge" data-role={u.role}>{u.role}</span>
                      <small>{u.address}</small>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="ss-footer">
        <div className="ss-footer-inner">
          <div className="ss-footer-brand">
            <span>☀️ SolarShare</span>
            <p className="ss-footer-tagline">Share the Sun. Power Your Neighbourhood.</p>
          </div>
          <div className="ss-footer-links">
            <span>© 2025 SolarShare</span>
            <button onClick={() => navigate('home')}>Home</button>
            <button onClick={() => navigate('marketplace')}>Marketplace</button>
            <button onClick={() => navigate('profile')}>Profile</button>
          </div>
        </div>
      </footer>
    </div>
  );
}