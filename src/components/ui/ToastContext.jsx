import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

const TONE_STYLES = {
  success: {
    container: 'bg-surface-container-lowest border-success/30 text-on-surface',
    iconBg: 'bg-success-container text-success',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'bg-surface-container-lowest border-warning/30 text-on-surface',
    iconBg: 'bg-warning-container text-warning',
    Icon: AlertTriangle,
  },
  error: {
    container: 'bg-surface-container-lowest border-error/30 text-on-surface',
    iconBg: 'bg-error-container text-error',
    Icon: AlertCircle,
  },
  info: {
    container: 'bg-surface-container-lowest border-accent/30 text-on-surface',
    iconBg: 'bg-accent-soft text-accent',
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description = '', tone = 'success', duration = 3200 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);

      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
      return id;
    },
    [dismissToast]
  );

  const value = useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="no-print fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((toast) => {
          const style = TONE_STYLES[toast.tone] || TONE_STYLES.info;
          const IconComponent = style.Icon;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto rounded-2xl border p-3.5 shadow-[0_12px_32px_-8px_rgba(44,30,24,0.18)] flex items-start gap-3 transition-all duration-150 ${style.container}`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg}`}
              >
                <IconComponent className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="title-sm text-on-surface leading-tight">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="body-sm text-on-surface-variant mt-0.5">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      showToast: () => {},
      dismissToast: () => {},
    };
  }
  return ctx;
}
