import { MAX_DATE, type Recurrence } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isValidISODate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  return year >= 1970 && value <= MAX_DATE && toISODate(parseISODate(value)) === value;
}

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addInterval(date: Date, recurrence: Recurrence, monthDay: number): Date {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  if (recurrence === "daily") return new Date(year, month, day + 1);
  if (recurrence === "weekly") return new Date(year, month, day + 7);
  const lastDay = new Date(year, month + 2, 0).getDate();
  return new Date(year, month + 1, Math.min(monthDay, lastDay));
}

/** Prochaine échéance : au moins un intervalle plus tard, et jamais dans le passé. */
export function nextDueDate(
  dueDate: string,
  recurrence: Recurrence,
  today: string,
  monthDay: number | null = null,
): string {
  if (recurrence === "none") return dueDate;
  let date = parseISODate(dueDate);
  const anchor = monthDay && monthDay >= 1 && monthDay <= 31 ? monthDay : date.getDate();
  do {
    date = addInterval(date, recurrence, anchor);
  } while (toISODate(date) < today);
  return toISODate(date);
}

export function formatDueDate(dueDate: string, today: string): string {
  if (dueDate === today) return "Aujourd'hui";
  const tomorrow = nextDueDate(today, "daily", today);
  if (dueDate === tomorrow) return "Demain";
  const date = parseISODate(dueDate);
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === parseISODate(today).getFullYear() ? undefined : "numeric",
  });
}
