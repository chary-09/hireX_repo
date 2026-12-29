import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Loading({ message = 'Loading telemetry...' }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <Loader2 size={24} className="spin text-accent" />
      <span>{message}</span>
    </div>
  );
}
