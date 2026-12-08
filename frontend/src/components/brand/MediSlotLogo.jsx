import React from 'react';

export function MediSlotLogo({ compact = false }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="medislotGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="55%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="10" fill="url(#medislotGrad)" />
        <path
          d="M18 9V27M9 18H27"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="26.5" cy="9.5" r="3" fill="#FFFFFF" fillOpacity="0.92" />
      </svg>
      {!compact && (
        <span
          style={{
            display: 'inline-flex',
            flexDirection: 'column',
            lineHeight: 1.1,
          }}
        >
          <span
            style={{
              fontWeight: 700,
              fontSize: '1.05rem',
              letterSpacing: '-0.02em',
              color: '#0F172A',
            }}
          >
            MediSlot
          </span>
          <span
            style={{
              fontSize: '0.6875rem',
              fontWeight: 500,
              color: '#64748B',
              letterSpacing: '0.02em',
            }}
          >
            Clinic Care OS
          </span>
        </span>
      )}
    </span>
  );
}

export default MediSlotLogo;
