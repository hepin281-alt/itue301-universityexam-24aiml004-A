import React from 'react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  loadingText = 'Please wait...',
  disabled = false,
  className = '',
  icon = null,
  ...rest
}) {
  const sizeClass = size === 'sm' ? 'ms-btn-sm' : size === 'lg' ? 'ms-btn-lg' : '';
  const variantClass = `ms-btn-${variant}`;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`ms-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {loading ? (
        <span className="ms-btn-spinner" aria-hidden="true" />
      ) : (
        icon && <span aria-hidden="true" style={{ display: 'inline-flex' }}>{icon}</span>
      )}
      <span>{loading ? loadingText : children}</span>
    </button>
  );
}

export default Button;
