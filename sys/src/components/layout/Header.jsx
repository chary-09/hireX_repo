import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Menu, ChevronRight, AlertTriangle } from 'lucide-react';
import { ROUTES } from '../../utils/constants.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useAppData } from '../../hooks/useAppData.js';
import SearchBar from '../common/SearchBar.jsx';
import Badge from '../common/Badge.jsx';

const PAGE_META = {
  '/dashboard': { title: 'Dashboard', crumb: 'Overview' },
  '/sensors': { title: 'Sensors', crumb: 'Sensor Monitoring' },
  '/analytics': { title: 'Analytics', crumb: 'Statistical Analysis' },
  '/alerts': { title: 'Alerts & Incidents', crumb: 'Incident Center' },
  '/reports': { title: 'Reports', crumb: 'Generate & Export' },
  '/audit-logs': { title: 'Audit Logs', crumb: 'System Activity' },
  '/users': { title: 'User Management', crumb: 'Roles & Access' },
  '/settings': { title: 'Settings', crumb: 'System Preferences' },
  '/profile': { title: 'My Profile', crumb: 'Account' },
};

export default function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { alerts, globalSearch, setGlobalSearch, setMobileMenuOpen } = useAppData();
  const [notifOpen, setNotifOpen] = useState(false);

  const meta = useMemo(() => {
    if (pathname.startsWith('/sensors/')) {
      const id = pathname.split('/')[2];
      return { title: `Sensor ${id}`, crumb: `Sensors / ${id}` };
    }
    return PAGE_META[pathname] || { title: 'IoT Monitor', crumb: 'Dashboard' };
  }, [pathname]);

  const activeAlerts = alerts.filter((a) => a.status === 'active').slice(0, 4);
  const activeCount = alerts.filter((a) => a.status === 'active').length;
  const initials = (user?.name || 'BP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="topbar__menu-btn"
        >
          <Menu size={18} />
        </button>

        <div>
          <div className="topbar__crumb">
            <Link to={ROUTES.DASHBOARD}>IoT Monitor</Link>
            <ChevronRight size={12} />
            <span className="topbar__crumb-active">{meta.crumb}</span>
          </div>
          <h1 className="topbar__title">{meta.title}</h1>
        </div>
      </div>

      <div className="topbar__right">
        <div className="topbar__search">
          <SearchBar
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search sensor, alerts..."
          />
        </div>

        <div className="notif-wrapper">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Toggle notifications"
            className="topbar__icon-btn"
          >
            <Bell size={16} />
            {activeCount > 0 && <span className="topbar__notif-dot">{activeCount}</span>}
          </button>

          {notifOpen && (
            <>
              <div
                className="notif-backdrop"
                onClick={() => setNotifOpen(false)}
                aria-hidden="true"
              />
              <div className="notif-popover">
                <div className="notif-popover__head">
                  <span>Active Alerts ({activeCount})</span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate(ROUTES.ALERTS);
                    }}
                  >
                    View all
                  </button>
                </div>
                <div className="notif-popover__list">
                  {activeAlerts.length === 0 ? (
                    <p style={{ padding: 16, fontSize: 12, color: '#94A3B8', textAlign: 'center' }}>
                      No active alerts.
                    </p>
                  ) : (
                    activeAlerts.map((alert) => (
                      <button
                        key={alert.id}
                        type="button"
                        className="notif-item"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(ROUTES.ALERTS);
                        }}
                      >
                        <AlertTriangle
                          size={15}
                          className={alert.severity === 'critical' ? 'text-critical' : 'text-warning'}
                        />
                        <div className="notif-item__body">
                          <div className="notif-item__title">
                            {alert.sensorId} • {alert.issue}
                          </div>
                          <div className="notif-item__meta">
                            <Badge variant={alert.severity}>{alert.severity}</Badge>
                            <span>{alert.time}</span>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <Link to={ROUTES.PROFILE} title={user?.name || 'Profile'} className="avatar avatar--md">
          {initials}
        </Link>
      </div>
    </header>
  );
}
