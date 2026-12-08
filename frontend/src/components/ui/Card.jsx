import React from 'react';

export function Card({
  title,
  subtitle,
  action,
  children,
  className = '',
  style,
}) {
  return (
    <section className={`ms-card ${className}`.trim()} style={style}>
      {(title || subtitle || action) && (
        <header className="ms-card-header">
          <div>
            {title && <h3 className="ms-card-title">{title}</h3>}
            {subtitle && <p className="ms-card-subtitle">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </header>
      )}
      <div>{children}</div>
    </section>
  );
}

export default Card;
