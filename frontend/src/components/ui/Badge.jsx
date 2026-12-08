import React from 'react';

export function Badge({ children, variant = 'blue', icon = null, className = '' }) {
  return (
    <span className={`ms-badge ms-badge-${variant} ${className}`.trim()}>
      {icon && <span aria-hidden="true" style={{ display: 'inline-flex' }}>{icon}</span>}
      <span>{children}</span>
    </span>
  );
}

export default Badge;
