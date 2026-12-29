import React from 'react';

export default function Input({
  label,
  id,
  type = 'text',
  className = '',
  error,
  leftIcon,
  rightAction,
  ...props
}) {
  const inputClasses = [
    'field__input',
    leftIcon ? 'field__input--left-icon' : '',
    rightAction ? 'field__input--right-action' : '',
    error ? 'field__input--error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`field ${className}`.trim()}>
      {label && (
        <label htmlFor={id} className="field__label">
          {label}
        </label>
      )}
      <div className="field__control">
        {leftIcon && <span className="field__left-icon">{leftIcon}</span>}
        <input id={id} type={type} className={inputClasses} {...props} />
        {rightAction && <span className="field__right-action">{rightAction}</span>}
      </div>
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}
