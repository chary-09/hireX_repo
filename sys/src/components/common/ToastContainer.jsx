import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useAppData } from '../../hooks/useAppData.js';

export default function ToastContainer() {
  const { toasts, dismissToast } = useAppData();

  if (!toasts.length) return null;

  return (
    <div className="toast-stack">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'error'
            ? AlertTriangle
            : toast.type === 'info'
            ? Info
            : CheckCircle2;
        const iconClass =
          toast.type === 'error'
            ? 'text-critical'
            : toast.type === 'info'
            ? 'text-cyan'
            : 'text-accent';

        return (
          <div key={toast.id} role="status" className={`toast toast--${toast.type || 'success'}`}>
            <Icon size={16} className={iconClass} />
            <span className="toast__msg">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="toast__close"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
