import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutGrid,
  CalendarPlus,
  ClipboardList,
  Stethoscope,
  ShieldCheck,
} from 'lucide-react';
import Badge from '../ui/Badge';

const SIDEBAR_ITEMS = [
  { to: '/', label: 'Design System', icon: LayoutGrid },
  { to: '/book', label: 'Book Appointment', icon: CalendarPlus },
  { to: '/my-appointments', label: 'My Appointments', icon: ClipboardList },
  { to: '/doctor', label: 'Doctor Console', icon: Stethoscope },
];

export function Sidebar({ isOpen, onClose }) {
  const { pathname } = useLocation();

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
              {SIDEBAR_ITEMS.map(({ to, label, icon: Icon }) => {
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
            <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Phase 01 Foundation</span>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginBottom: '10px' }}>
            Healthcare UI tokens, layout shell, and accessible primitives ready.
          </p>
          <Badge variant="purple">Multi-Speciality</Badge>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
