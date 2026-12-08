import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  CalendarPlus,
  ClipboardList,
  Stethoscope,
  LayoutDashboard,
  LogIn,
  LogOut,
} from 'lucide-react';
import MediSlotLogo from '../brand/MediSlotLogo';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { useAuth } from '../../context/AuthContext';

export function NavBar({ sidebarOpen, onToggleSidebar }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, token, role, logout } = useAuth();

  const navItems = token
    ? [
        ...(role === 'patient'
          ? [
              { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { to: '/book', label: 'Book Appointment', icon: CalendarPlus },
              { to: '/my-appointments', label: 'My Appointments', icon: ClipboardList },
            ]
          : []),
        ...(role === 'doctor'
          ? [{ to: '/doctor', label: 'Doctor Panel', icon: Stethoscope }]
          : []),
      ]
    : [{ to: '/', label: 'Sign In', icon: LogIn }];

  function handleLogout() {
    logout();
    navigate('/');
  }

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
          {token ? (
            <>
              <Badge variant={role === 'doctor' ? 'purple' : 'teal'}>
                {user?.name || role}
              </Badge>
              <Button
                variant="secondary"
                size="sm"
                icon={<LogOut size={14} />}
                onClick={handleLogout}
              >
                Logout
              </Button>
            </>
          ) : (
            <Badge variant="blue">Guest</Badge>
          )}
        </div>
      </div>
    </header>
  );
}

export default NavBar;
