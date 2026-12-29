import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Cpu,
  LineChart,
  BellRing,
  FileBarChart2,
  ScrollText,
  Users,
  Settings,
  UserCircle,
  LogOut,
  X,
} from 'lucide-react';
import { ROUTES } from '../../utils/constants.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useAppData } from '../../hooks/useAppData.js';

const navItems = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: LayoutDashboard },
  { label: 'Sensors', to: ROUTES.SENSORS, icon: Cpu },
  { label: 'Analytics', to: ROUTES.ANALYTICS, icon: LineChart },
  { label: 'Alerts', to: ROUTES.ALERTS, icon: BellRing, showBadge: true },
  { label: 'Reports', to: ROUTES.REPORTS, icon: FileBarChart2 },
  { label: 'Audit Logs', to: ROUTES.AUDIT_LOGS, icon: ScrollText },
  { label: 'Users', to: ROUTES.USERS, icon: Users },
  { label: 'Settings', to: ROUTES.SETTINGS, icon: Settings },
  { label: 'Profile', to: ROUTES.PROFILE, icon: UserCircle },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { alerts, mobileMenuOpen, setMobileMenuOpen, addToast } = useAppData();

  const activeAlertsCount = alerts.filter((a) => a.status === 'active').length;
  const initials = (user?.name || 'BP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function handleLogout() {
    await logout();
    addToast('Signed out', 'info');
    setMobileMenuOpen(false);
    navigate(ROUTES.LOGIN);
  }

  return (
    <>
      {mobileMenuOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Main navigation"
        className={`sidebar ${mobileMenuOpen ? 'sidebar--open' : ''}`.trim()}
      >
        <div className="sidebar__brand-bar">
          <NavLink
            to={ROUTES.DASHBOARD}
            onClick={() => setMobileMenuOpen(false)}
            className="sidebar__brand"
          >
            <img src="/favicon.svg" alt="IoT Monitor" className="sidebar__logo-img" />
            <div>
              <div className="sidebar__brand-title">IoT Monitor</div>
              <div className="sidebar__brand-sub">Anomaly Platform</div>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar"
            className="sidebar__close-btn"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar__nav">
          {navItems.map(({ label, to, icon: Icon, showBadge }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`.trim()
              }
            >
              <span className="sidebar__link-left">
                <Icon size={16} />
                <span>{label}</span>
              </span>
              {showBadge && activeAlertsCount > 0 && (
                <span className="sidebar__badge">{activeAlertsCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__footer">
          <NavLink
            to={ROUTES.PROFILE}
            onClick={() => setMobileMenuOpen(false)}
            className="sidebar__user"
          >
            <div className="avatar">{initials}</div>
            <div className="sidebar__user-meta">
              <div className="sidebar__user-name">
                {user?.name?.split(' ').slice(0, 2).join(' ') || 'Bhanu Prasad'}
              </div>
              <div className="sidebar__user-role">{user?.role || 'Admin'}</div>
            </div>
          </NavLink>

          <button type="button" onClick={handleLogout} className="sidebar__logout">
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
