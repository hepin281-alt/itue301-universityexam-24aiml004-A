import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarPlus,
  ClipboardList,
  Stethoscope,
  ShieldCheck,
  LogIn,
} from 'lucide-react';
import Badge from '../ui/Badge';
import { useAuth } from '../../context/AuthContext';

export function Sidebar({ isOpen, onClose }) {
  const { pathname } = useLocation();
  const { token, role } = useAuth();

  const sidebarItems = token
    ? [
        ...(role === 'patient'
          ? [
              { to: '/dashboard', label: 'Patient Dashboard', icon: LayoutDashboard },
              { to: '/book', label: 'Book Appointment', icon: CalendarPlus },
              { to: '/my-appointments', label: 'My Appointments', icon: ClipboardList },
            ]
          : []),
        ...(role === 'doctor'
          ? [{ to: '/doctor', label: 'Doctor Console', icon: Stethoscope }]
          : []),
        ...(role === 'admin'
          ? [{ to: '/admin', label: 'Admin Console', icon: ShieldCheck }]
          : []),
      ]
    : [{ to: '/', label: 'Sign In / Register', icon: LogIn }];

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'is-open' : ''}`.trim()}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="clinic-sidebar"
        className={`app-sidebar ${isOpen ? 'is-open' : ''}`.trim()}
        aria-label="Clinic workspace navigation"
      >
        <div>
          <p className="sidebar-section-label">MediSlot Workspace</p>
          <nav aria-label="Sidebar">
            <ul className="sidebar-nav-list">
              {sidebarItems.map(({ to, label, icon: Icon }) => {
                const isCurrent = pathname === to;
                return (
                  <li key={to}>
                    <Link
                      to={to}
                      className="sidebar-link"
                      aria-current={isCurrent ? 'page' : undefined}
                      onClick={onClose}
                    >
                      <Icon size={18} aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="sidebar-footer-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <ShieldCheck size={18} color="#2563EB" aria-hidden="true" />
            <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>MediSlot Clinic</span>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginBottom: '10px' }}>
            Book verified specialist slots with instant fee preview and clash protection.
          </p>
          <Badge variant="purple">
            {token ? `Role: ${role}` : 'Sign in required'}
          </Badge>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
