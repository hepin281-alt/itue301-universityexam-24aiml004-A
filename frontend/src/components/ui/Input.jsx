import React, { useId } from 'react';

export function Input({
  label,
  id,
  name,
  type = 'text',
  hint,
  error,
  icon = null,
  required = false,
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`ms-field ${className}`.trim()}>
      {label && (
        <label className="ms-label" htmlFor={inputId}>
          {label}
          {required && (
            <span aria-hidden="true" style={{ color: 'var(--color-danger)', marginLeft: '4px' }}>
              *
            </span>
          )}
        </label>
      )}
      <div className="ms-input-wrap">
        {icon && <span className="ms-input-icon">{icon}</span>}
        <input
          id={inputId}
          name={name || inputId}
          type={type}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`ms-input ${icon ? 'has-icon' : ''}`.trim()}
          {...rest}
        />
      </div>
      {hint && !error && (
        <span id={hintId} className="ms-field-hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="ms-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export default Input;
