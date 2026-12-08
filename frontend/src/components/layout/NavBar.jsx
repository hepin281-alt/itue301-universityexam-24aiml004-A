import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, CalendarPlus, ClipboardList, Stethoscope, LayoutDashboard } from 'lucide-react';
import MediSlotLogo from '../brand/MediSlotLogo';
import Badge from '../ui/Badge';

const TOP_NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/book', label: 'Book Appointment', icon: CalendarPlus },
  { to: '/my-appointments', label: 'My Appointments', icon: ClipboardList },
  { to: '/doctor', label: 'Doctor Panel', icon: Stethoscope },
];

export function NavBar({ sidebarOpen, onToggleSidebar }) {
  const { pathname } = useLocation();

  return (
    <header className="site-header">
      <div className="navbar-inner">
        <div className="navbar-left">
          <button
            type="button"
            className="menu-toggle"
            aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={sidebarOpen}
            aria-controls="clinic-sidebar"
            onClick={onToggleSidebar}
          >
            {sidebarOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>

          <Link to="/" aria-label="MediSlot Home">
            <MediSlotLogo />
          </Link>
        </div>

        <nav aria-label="Primary">
          <ul className="navbar-links">
            {TOP_NAV_ITEMS.map(({ to, label, icon: Icon }) => {
              const isCurrent = pathname === to;
              return (
                <li key={to}>
                  <Link
                    to={to}
                    className="nav-link"
                    aria-current={isCurrent ? 'page' : undefined}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="navbar-actions">
          <Badge variant="teal">Clinic Online</Badge>
        </div>
      </div>
    </header>
  );
}

export default NavBar;
