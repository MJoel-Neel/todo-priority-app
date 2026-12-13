import { useEffect } from "react";
import { finishExpiredTimers } from "../domain/actions";
import type { Todo } from "../domain/types";
import type { Store } from "../storage/store";

/** Au-delà de ce retard, la fin du minuteur s'est produite hors de la vue de l'utilisateur. */
const MISSED_AFTER_MS = 5000;

export function useTimerAlerts(
  store: Store,
  todos: Todo[],
  onFinished: (todos: Todo[], missed: boolean) => void,
) {
  useEffect(() => {
    const running = todos.flatMap((t) => (t.timer?.endsAt ? [t.timer.endsAt] : []));
    if (running.length === 0) return;

    const check = () => {
      let finished: Todo[] = [];
      store.update((data) => {
        const result = finishExpiredTimers(data, Date.now());
        finished = result.finished;
        return result.data;
      });
      if (finished.length === 0) return;
      const latest = Math.max(...finished.map((t) => t.timer!.endsAt!));
      onFinished(finished, Date.now() - latest > MISSED_AFTER_MS);
    };

    const delay = Math.max(0, Math.min(...running) - Date.now());
    const timeout = window.setTimeout(check, Math.min(delay, 2 ** 31 - 1));
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", check);
    };
  }, [store, todos, onFinished]);
}
