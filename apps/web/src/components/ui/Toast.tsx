'use client';

import React, { useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToast, type Toast, type ToastType } from '@/stores/useToast';

const ICONS: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />,
  error: <XCircle className="w-4 h-4 text-red-500 shrink-0" />,
  warning: <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />,
  info: <Info className="w-4 h-4 text-rail-blue shrink-0" />,
};

const BG: Record<ToastType, string> = {
  success: 'bg-white border-emerald-200',
  error: 'bg-white border-red-200',
  warning: 'bg-white border-amber-200',
  info: 'bg-white border-rail-blue/25',
};

const ToastItem: React.FC<{ toast: Toast }> = ({ toast }) => {
  const removeToast = useToast((s) => s.removeToast);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    });
  }, []);

  return (
    <div
      ref={ref}
      className={`flex items-start gap-3 px-4 py-3 rounded-2xl border shadow-floating text-sm transition-all duration-300 min-w-[280px] max-w-[360px] ${BG[toast.type]}`}
      style={{ opacity: 0, transform: 'translateY(8px)' }}
      role="alert"
      aria-live="polite"
    >
      {ICONS[toast.type]}
      <span className="flex-1 text-slate-800 font-medium leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={() => removeToast(toast.id)}
        className="text-slate-400 hover:text-slate-600 p-0.5 rounded-full transition-colors shrink-0"
        aria-label="Dismiss notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const toasts = useToast((s) => s.toasts);

  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-6 right-4 sm:right-6 z-[9999] flex flex-col gap-2 items-end pointer-events-none"
      aria-label="Notifications"
    >
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} />
        </div>
      ))}
    </div>
  );
};
