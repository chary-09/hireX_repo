import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Cpu, LineChart, BellRing, Settings } from 'lucide-react';
import { ROUTES } from '../../utils/constants.js';

const items = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: LayoutDashboard },
  { label: 'Sensors', to: ROUTES.SENSORS, icon: Cpu },
  { label: 'Analytics', to: ROUTES.ANALYTICS, icon: LineChart },
  { label: 'Alerts', to: ROUTES.ALERTS, icon: BellRing },
  { label: 'Settings', to: ROUTES.SETTINGS, icon: Settings },
];

export default function MobileNav() {
  return (
    <nav aria-label="Mobile navigation" className="mobile-nav">
      {items.map(({ label, to, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `mobile-nav__item ${isActive ? 'mobile-nav__item--active' : ''}`.trim()
          }
        >
          <Icon size={17} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
