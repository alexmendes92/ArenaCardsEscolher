import { X } from 'lucide-react';
import type { ToastState } from './useToast';

export interface ToastViewProps {
  toast: ToastState;
  dismissToast: () => void;
  pauseToast: () => void;
  resumeToast: () => void;
  className?: string;
}

export function ToastView({
  toast,
  dismissToast,
  pauseToast,
  resumeToast,
  className = '',
}: ToastViewProps) {
  return (
    <div className={className ? 'toast-wrap ' + className : 'toast-wrap'}>
      <div
        className="toast"
        onPointerEnter={pauseToast}
        onPointerLeave={resumeToast}
        onFocus={pauseToast}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) resumeToast();
        }}
      >
        <span className="toast-msg">{toast.message}</span>
        <div className="toast-actions">
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                const action = toast.onAction;
                dismissToast();
                action?.();
              }}
            >
              {toast.actionLabel}
            </button>
          )}
          <button type="button" className="toast-close" aria-label="Fechar aviso" onClick={dismissToast}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
