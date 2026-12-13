import { createId } from "../domain/actions";
import { isValidISODate } from "../domain/dates";
import {
  DEFAULT_CATEGORIES,
  MAX_CATEGORY_LENGTH,
  MAX_ID,
  MAX_STORED_TEXT_LENGTH,
  MAX_TIMER_SECONDS,
  PRIORITIES,
  RECURRENCES,
  type AppData,
  type Subtask,
  type Timer,
  type Todo,
} from "../domain/types";

type Raw = Record<string, unknown>;

const isRecord = (value: unknown): value is Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const isId = (value: unknown): value is number =>
  isCount(value) && Number.isInteger(value) && value <= MAX_ID;
const isDuration = (value: unknown): value is number =>
  isCount(value) && value <= MAX_TIMER_SECONDS;
const cleanText = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

function readTimer(raw: Raw): Timer | null {
  // Ancien format (version 1) : seul le nombre de secondes restantes était conservé.
  if (raw.timer === undefined && isDuration(raw.timeLeft)) {
    const seconds = Math.floor(raw.timeLeft);
    return { duration: seconds || 60, remaining: seconds, endsAt: null };
  }
  const timer = raw.timer;
  if (!isRecord(timer) || !isDuration(timer.duration) || timer.duration <= 0) return null;
  const remaining = isCount(timer.remaining)
    ? Math.min(timer.remaining, timer.duration)
    : timer.duration;
  return {
    duration: timer.duration,
    remaining,
    endsAt: isId(Math.floor(Number(timer.endsAt))) && isCount(timer.endsAt) ? timer.endsAt : null,
  };
}

function readSubtasks(value: unknown): Subtask[] {
  if (!Array.isArray(value)) return [];
  const result: Subtask[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const text = cleanText(item.text, MAX_STORED_TEXT_LENGTH);
    if (!text) continue;
    const used = result.map((s) => s.id);
    const id = isId(item.id) && !used.includes(item.id) ? item.id : createId(used, 1);
    result.push({ id, text, done: item.done === true });
  }
  return result;
}

function readTodo(value: unknown): Todo | null {
  if (!isRecord(value) || !isCount(value.id)) return null;
  const text = cleanText(value.text, MAX_STORED_TEXT_LENGTH);
  if (!text) return null;
  // -1 : identifiant inutilisable, remplacé ensuite par readAppData.
  const id = isId(value.id) ? value.id : -1;
  const priority = PRIORITIES.find((p) => p === value.priority) ?? "Moyenne";
  const dueDate = isValidISODate(value.dueDate) ? value.dueDate : null;
  const recurrence = dueDate
    ? (RECURRENCES.find((r) => r === value.recurrence) ?? "none")
    : "none";
  return {
    id,
    text,
    priority,
    category: cleanText(value.category, MAX_CATEGORY_LENGTH) || DEFAULT_CATEGORIES[0],
    createdAt: isId(value.createdAt) ? value.createdAt : Math.max(id, 0),
    completedAt: isId(value.completedAt) ? value.completedAt : null,
    dueDate,
    recurrence,
    monthDay:
      isId(value.monthDay) && value.monthDay >= 1 && value.monthDay <= 31 ? value.monthDay : null,
    nextId: isId(value.nextId) ? value.nextId : null,
    timer: readTimer(value),
    subtasks: readSubtasks(value.subtasks),
  };
}

/** Valide une liste de tâches et de catégories ; `skipped` compte les entrées rejetées. */
export function readAppData(
  rawTodos: unknown[],
  rawCategories: unknown,
): { data: AppData; skipped: number } {
  const todos: Todo[] = [];
  const used = new Set<number>();
  let skipped = 0;
  for (const item of rawTodos) {
    let todo = readTodo(item);
    if (!todo) {
      skipped++;
      continue;
    }
    if (todo.id < 0 || used.has(todo.id)) todo = { ...todo, id: createId(used, Math.max(todo.id, 1)) };
    used.add(todo.id);
    todos.push(todo);
  }

  const source = Array.isArray(rawCategories) ? rawCategories : DEFAULT_CATEGORIES;
  const categories: string[] = [];
  for (const name of [...source, ...todos.map((t) => t.category)]) {
    const value = cleanText(name, MAX_CATEGORY_LENGTH);
    if (value && !categories.includes(value)) categories.push(value);
  }
  return { data: { todos, categories: categories.length ? categories : [...DEFAULT_CATEGORIES] }, skipped };
}

export { isRecord };
