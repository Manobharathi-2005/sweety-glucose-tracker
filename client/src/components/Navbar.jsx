import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

function formatDisplayName(name) {
  if (!name || typeof name !== 'string') {
    return '';
  }
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const displayName = formatDisplayName(user?.name);
  const userInitial = displayName.charAt(0) || 'U';

  return (
    <>
      {/* Desktop frosted sidebar + compact mobile top header */}
      <aside className="sidebar" aria-label="Application sidebar">
        <div className="sidebar-top">
          <Link to="/dashboard" className="brand-link" aria-label="Sweety Home">
            <BrandLogo variant="default" showTagline />
          </Link>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-section-label">Workspace</p>
          <nav className="sidebar-nav" aria-label="Main navigation">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                isActive ? 'sidebar-link active' : 'sidebar-link'
              }
            >
              <span className="sidebar-icon" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="7" height="9" x="3" y="3" rx="2" />
                  <rect width="7" height="5" x="14" y="3" rx="2" />
                  <rect width="7" height="9" x="14" y="12" rx="2" />
                  <rect width="7" height="5" x="3" y="16" rx="2" />
                </svg>
              </span>
              <span>Dashboard</span>
            </NavLink>

            <NavLink
              to="/reports"
              className={({ isActive }) =>
                isActive ? 'sidebar-link active' : 'sidebar-link'
              }
            >
              <span className="sidebar-icon" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3v18h18" />
                  <path d="m7 14 4-4 4 3 5-6" />
                </svg>
              </span>
              <span>Reports</span>
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-profile" title={user.email}>
              <span className="user-avatar" aria-hidden="true">
                {userInitial}
              </span>
              <span className="user-meta">
                <span className="nav-user-name">{displayName}</span>
                <span className="nav-user-email">{user.email}</span>
              </span>
            </div>
          )}

          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
            aria-label="Log out"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" x2="9" y1="12" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile bottom tab bar */}
      <nav className="mobile-tabbar" aria-label="Mobile navigation">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            isActive ? 'mobile-tab active' : 'mobile-tab'
          }
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="7" height="9" x="3" y="3" rx="2" />
            <rect width="7" height="5" x="14" y="3" rx="2" />
            <rect width="7" height="9" x="14" y="12" rx="2" />
            <rect width="7" height="5" x="3" y="16" rx="2" />
          </svg>
          <span>Dashboard</span>
        </NavLink>

        <NavLink
          to="/reports"
          className={({ isActive }) =>
            isActive ? 'mobile-tab active' : 'mobile-tab'
          }
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 3v18h18" />
            <path d="m7 14 4-4 4 3 5-6" />
          </svg>
          <span>Reports</span>
        </NavLink>
      </nav>
    </>
  );
}
