import React from 'react';

export default function Badge({ children, variant = 'default', dot = false, className = '' }) {
  const key = String(variant).toLowerCase();
  return (
    <span className={`badge badge--${key} ${className}`.trim()}>
      {dot && <span className="badge__dot" />}
      {children}
    </span>
  );
}
