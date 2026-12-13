import { useCallback, useRef, useState } from "react";

export type Toast = {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Reste affichée jusqu'à fermeture manuelle. */
  sticky?: boolean;
};

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((toast: Omit<Toast, "id">) => {
    const id = ++nextId.current;
    setToasts((list) => {
      // Une notification qui propose une action n'est jamais évincée.
      const keep = list.filter((t) => t.sticky || t.onAction);
      const info = list.filter((t) => !t.sticky && !t.onAction).slice(-2);
      return [...keep, ...info, { ...toast, id }].sort((a, b) => a.id - b.id);
    });
  }, []);

  return { toasts, notify, dismiss };
}
