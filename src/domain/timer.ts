import type { Timer } from "./types";

export function createTimer(duration: number): Timer | null {
  return duration > 0 ? { duration, remaining: duration, endsAt: null } : null;
}

/** Secondes restantes, calculées à partir de l'heure réelle et non d'un compteur. */
export function remainingSeconds(timer: Timer, now: number): number {
  if (timer.endsAt === null) return timer.remaining;
  const left = Math.ceil((timer.endsAt - now) / 1000);
  return Math.min(timer.remaining, Math.max(0, left));
}

export function startTimer(timer: Timer, now: number): Timer {
  const remaining = timer.remaining > 0 ? timer.remaining : timer.duration;
  return { ...timer, remaining, endsAt: now + remaining * 1000 };
}

export function pauseTimer(timer: Timer, now: number): Timer {
  return { ...timer, remaining: remainingSeconds(timer, now), endsAt: null };
}

export function resetTimer(timer: Timer): Timer {
  return { ...timer, remaining: timer.duration, endsAt: null };
}

export function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
