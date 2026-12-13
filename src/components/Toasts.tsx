import { X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Toast } from "../hooks/useToasts";

const DURATION = 10_000;

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused || toast.sticky;

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => onDismiss(toast.id), DURATION);
    return () => window.clearTimeout(id);
  }, [paused, toast.id, onDismiss]);

  return (
    <div
      className="alert shadow-lg flex items-center gap-2 pointer-events-auto shrink-0"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <span className="flex-1 text-sm break-words min-w-0">{toast.message}</span>
      {toast.onAction && (
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => {
            toast.onAction?.();
            onDismiss(toast.id);
          }}
        >
          {toast.actionLabel}
        </button>
      )}
      <button
        type="button"
        className="btn btn-sm btn-ghost btn-square"
        aria-label="Fermer la notification"
        onClick={() => onDismiss(toast.id)}
      >
        <X className="w-4 h-4" aria-hidden />
      </button>
    </div>
  );
}

export default function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  // La région reste présente pour que les lecteurs d'écran annoncent les nouveaux messages.
  return (
    <div
      role="status"
      className="fixed bottom-4 inset-x-4 sm:left-auto sm:w-96 max-h-[50vh] overflow-y-auto z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
