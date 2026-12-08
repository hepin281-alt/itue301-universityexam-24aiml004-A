import React from 'react';

export function LoadingSpinner({ label = 'Loading...', size = 'md' }) {
  return (
    <div className="ms-spinner-wrap" role="status" aria-live="polite">
      <span
        className={`ms-spinner ${size === 'lg' ? 'ms-spinner-lg' : ''}`.trim()}
        aria-hidden="true"
      />
      {label && <span>{label}</span>}
    </div>
  );
}

export default LoadingSpinner;
