import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, CalendarPlus, ClipboardList, Stethoscope, LayoutDashboard } from 'lucide-react';
import MediSlotLogo from '../brand/MediSlotLogo';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { useAuth } from '../../context/AuthContext';

export function NavBar({ sidebarOpen, onToggleSidebar }) {
  const { pathname } = useLocation();
  const { role, switchPreviewRole } = useAuth();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/book', label: 'Book Appointment', icon: CalendarPlus },
    { to: '/my-appointments', label: 'My Appointments', icon: ClipboardList },
    ...(role === 'doctor'
      ? [{ to: '/doctor', label: 'Doctor Panel', icon: Stethoscope }]
      : []),
  ];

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
            {navItems.map(({ to, label, icon: Icon }) => {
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
          <Badge variant={role === 'doctor' ? 'purple' : 'teal'}>
            Role: {role || 'guest'}
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => switchPreviewRole(role === 'doctor' ? 'patient' : 'doctor')}
          >
            Switch to {role === 'doctor' ? 'Patient' : 'Doctor'}
          </Button>
        </div>
      </div>
    </header>
  );
}

export default NavBar;
