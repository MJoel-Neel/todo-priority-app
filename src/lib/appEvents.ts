/** Relais entre l'enregistrement du service worker (main.tsx) et l'interface. */
export type AppEvent = { type: "offline-ready" } | { type: "update-ready"; apply: () => void };

let pending: AppEvent | null = null;
let listener: ((event: AppEvent) => void) | null = null;

export function emitAppEvent(event: AppEvent) {
  if (listener) listener(event);
  else pending = event;
}

export function onAppEvent(next: (event: AppEvent) => void) {
  listener = next;
  if (pending) next(pending);
  pending = null;
  return () => {
    listener = null;
  };
}
