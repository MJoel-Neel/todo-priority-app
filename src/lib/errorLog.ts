const LOG_KEY = "todo-priority-app:errors";
const MAX_ENTRIES = 20;

export type ErrorEntry = { time: string; message: string; stack?: string; version: string };

export function readErrorLog(): ErrorEntry[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(LOG_KEY) ?? "[]");
    return Array.isArray(value) ? (value as ErrorEntry[]) : [];
  } catch {
    return [];
  }
}

/**
 * Journal local, et envoi facultatif vers VITE_ERROR_REPORT_URL.
 * Le contenu des tâches n'est jamais joint.
 */
export function reportError(error: unknown) {
  const entry: ErrorEntry = {
    time: new Date().toISOString(),
    message: (error instanceof Error ? error.message : String(error)).slice(0, 500),
    stack: error instanceof Error ? error.stack?.slice(0, 2000) : undefined,
    version: __APP_VERSION__,
  };
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify([...readErrorLog(), entry].slice(-MAX_ENTRIES)));
  } catch {
    // Stockage indisponible : l'envoi distant reste possible.
  }
  const endpoint = import.meta.env.VITE_ERROR_REPORT_URL;
  if (endpoint) navigator.sendBeacon?.(endpoint, JSON.stringify(entry));
}

export function installErrorReporting() {
  window.addEventListener("error", (event) => reportError(event.error ?? event.message));
  window.addEventListener("unhandledrejection", (event) => reportError(event.reason));
}
