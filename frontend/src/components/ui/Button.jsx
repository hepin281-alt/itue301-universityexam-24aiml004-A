import React from 'react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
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
      className={`ms-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {icon && <span aria-hidden="true" style={{ display: 'inline-flex' }}>{icon}</span>}
      <span>{loading ? 'Please wait...' : children}</span>
    </button>
  );
}

export default Button;
