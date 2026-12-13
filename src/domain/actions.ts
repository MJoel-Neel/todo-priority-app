import { isValidISODate, nextDueDate, parseISODate, toISODate } from "./dates";
import { createTimer, pauseTimer, resetTimer, startTimer } from "./timer";
import {
  MAX_CATEGORY_LENGTH,
  MAX_TEXT_LENGTH,
  type AppData,
  type Todo,
  type TodoDraft,
} from "./types";

/** Toutes les actions sont pures : elles reçoivent les données les plus récentes. */

export function createId(used: Iterable<number>, now = Date.now()): number {
  let id = now;
  for (const value of used) if (value >= id) id = value + 1;
  return id;
}

const ids = (todos: Todo[]) => todos.map((t) => t.id);

function patchTodo(data: AppData, id: number, patch: (todo: Todo) => Todo): AppData {
  return { ...data, todos: data.todos.map((t) => (t.id === id ? patch(t) : t)) };
}

function recurrenceFields(draft: TodoDraft, now: number) {
  const recurring = draft.recurrence !== "none";
  const chosen = isValidISODate(draft.dueDate) ? draft.dueDate : null;
  const dueDate = chosen ?? (recurring ? toISODate(new Date(now)) : null);
  return {
    dueDate,
    recurrence: draft.recurrence,
    monthDay:
      draft.recurrence === "monthly" && dueDate ? parseISODate(dueDate).getDate() : null,
  };
}

export function addTodo(data: AppData, draft: TodoDraft, id: number, now: number): AppData {
  const text = draft.text.trim().slice(0, MAX_TEXT_LENGTH);
  if (!text) return data;
  const todo: Todo = {
    id,
    text,
    priority: draft.priority,
    category: data.categories.includes(draft.category) ? draft.category : data.categories[0],
    createdAt: now,
    completedAt: null,
    ...recurrenceFields(draft, now),
    nextId: null,
    timer: createTimer(draft.timerDuration),
    subtasks: [],
  };
  return { ...data, todos: [todo, ...data.todos] };
}

const toDraft = (todo: Todo): TodoDraft => ({
  text: todo.text,
  priority: todo.priority,
  category: todo.category,
  dueDate: todo.dueDate,
  recurrence: todo.recurrence,
  timerDuration: todo.timer?.duration ?? 0,
});

/** Seuls les champs modifiés sont appliqués : un autre onglet a pu changer les autres. */
export function updateTodo(
  data: AppData,
  id: number,
  changes: Partial<TodoDraft>,
  now: number,
): AppData {
  if (changes.text !== undefined && !changes.text.trim()) return data;
  return patchTodo(data, id, (todo) => {
    const draft = { ...toDraft(todo), ...changes };
    const text =
      changes.text === undefined ? todo.text : changes.text.trim().slice(0, MAX_TEXT_LENGTH);
    const fields = recurrenceFields(draft, now);
    const unchangedSchedule =
      fields.dueDate === todo.dueDate && fields.recurrence === todo.recurrence;
    return {
      ...todo,
      text,
      priority: draft.priority,
      category: data.categories.includes(draft.category) ? draft.category : todo.category,
      ...fields,
      monthDay: unchangedSchedule ? todo.monthDay : fields.monthDay,
      timer:
        draft.timerDuration === (todo.timer?.duration ?? 0)
          ? todo.timer
          : createTimer(draft.timerDuration),
    };
  });
}

export type Removed = { todo: Todo; index: number };

export function pickTodos(data: AppData, targets: ReadonlySet<number>): Removed[] {
  return data.todos.flatMap((todo, index) => (targets.has(todo.id) ? [{ todo, index }] : []));
}

export function removeTodos(data: AppData, targets: ReadonlySet<number>): AppData {
  return { ...data, todos: data.todos.filter((t) => !targets.has(t.id)) };
}

/** Annule une suppression sans écraser ce qui a été fait entre-temps. */
export function restoreTodos(data: AppData, removed: Removed[]): AppData {
  const todos = [...data.todos];
  const present = new Set(ids(todos));
  for (const { todo, index } of removed) {
    if (!present.has(todo.id)) todos.splice(Math.min(index, todos.length), 0, todo);
  }
  const categories = [...data.categories];
  for (const { todo } of removed) {
    if (!categories.includes(todo.category)) categories.push(todo.category);
  }
  return { todos, categories };
}

export function completeTodos(
  data: AppData,
  targets: ReadonlySet<number>,
  now: number,
): { data: AppData; completed: number[]; spawned: number[] } {
  const today = toISODate(new Date(now));
  const used = new Set(ids(data.todos));
  const completed: number[] = [];
  const spawned: number[] = [];
  const todos = data.todos.flatMap((todo): Todo[] => {
    if (!targets.has(todo.id) || todo.completedAt !== null) return [todo];
    completed.push(todo.id);
    const done: Todo = {
      ...todo,
      completedAt: now,
      timer: todo.timer ? pauseTimer(todo.timer, now) : null,
    };
    const nextExists = todo.nextId !== null && used.has(todo.nextId);
    if (todo.recurrence === "none" || !todo.dueDate || nextExists) return [done];

    const id = createId(used, now);
    used.add(id);
    spawned.push(id);
    const next: Todo = {
      ...todo,
      id,
      createdAt: now,
      dueDate: nextDueDate(todo.dueDate, todo.recurrence, today, todo.monthDay),
      nextId: null,
      timer: todo.timer ? resetTimer(todo.timer) : null,
      subtasks: todo.subtasks.map((s) => ({ ...s, done: false })),
    };
    return [next, { ...done, nextId: id }];
  });
  return { data: { ...data, todos }, completed, spawned };
}

export function reopenTodo(data: AppData, id: number): AppData {
  return patchTodo(data, id, (todo) => ({ ...todo, completedAt: null }));
}

export function undoComplete(data: AppData, completed: number[], spawned: number[]): AppData {
  const created = new Set(spawned);
  return {
    ...data,
    todos: data.todos
      .filter((t) => !created.has(t.id))
      .map((t) =>
        completed.includes(t.id)
          ? { ...t, completedAt: null, nextId: created.has(t.nextId ?? -1) ? null : t.nextId }
          : t,
      ),
  };
}

export function moveTodo(data: AppData, activeId: number, overId: number): AppData {
  const from = data.todos.findIndex((t) => t.id === activeId);
  const to = data.todos.findIndex((t) => t.id === overId);
  if (from < 0 || to < 0 || from === to) return data;
  const todos = [...data.todos];
  const [moved] = todos.splice(from, 1);
  todos.splice(to, 0, moved);
  return { ...data, todos };
}

export function addSubtask(data: AppData, id: number, text: string, now: number): AppData {
  const value = text.trim().slice(0, MAX_TEXT_LENGTH);
  if (!value) return data;
  return patchTodo(data, id, (todo) => ({
    ...todo,
    subtasks: [
      ...todo.subtasks,
      { id: createId(todo.subtasks.map((s) => s.id), now), text: value, done: false },
    ],
  }));
}

export function toggleSubtask(data: AppData, id: number, subtaskId: number): AppData {
  return patchTodo(data, id, (todo) => ({
    ...todo,
    subtasks: todo.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
  }));
}

export function removeSubtask(data: AppData, id: number, subtaskId: number): AppData {
  return patchTodo(data, id, (todo) => ({
    ...todo,
    subtasks: todo.subtasks.filter((s) => s.id !== subtaskId),
  }));
}

export type TimerCommand = "start" | "pause" | "reset";

export function controlTimer(
  data: AppData,
  id: number,
  command: TimerCommand,
  now: number,
): AppData {
  return patchTodo(data, id, (todo) => {
    if (!todo.timer) return todo;
    const timer =
      command === "start"
        ? startTimer(todo.timer, now)
        : command === "pause"
          ? pauseTimer(todo.timer, now)
          : resetTimer(todo.timer);
    return { ...todo, timer };
  });
}

/** Arrête les minuteurs arrivés à échéance et les renvoie (avec leur `endsAt` d'origine). */
export function finishExpiredTimers(
  data: AppData,
  now: number,
): { data: AppData; finished: Todo[] } {
  const finished = data.todos.filter(
    (t) => t.timer && t.timer.endsAt !== null && t.timer.endsAt <= now,
  );
  if (finished.length === 0) return { data, finished };
  const done = new Set(ids(finished));
  return {
    finished,
    data: {
      ...data,
      todos: data.todos.map((t) =>
        done.has(t.id) && t.timer ? { ...t, timer: { ...t.timer, remaining: 0, endsAt: null } } : t,
      ),
    },
  };
}

export const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("fr");

function cleanCategory(data: AppData, name: string, ignore?: string): string | null {
  const value = name.trim().slice(0, MAX_CATEGORY_LENGTH);
  const taken = data.categories.some((c) => c !== ignore && normalize(c) === normalize(value));
  return value && !taken ? value : null;
}

export function addCategory(data: AppData, name: string): AppData {
  const value = cleanCategory(data, name);
  return value ? { ...data, categories: [...data.categories, value] } : data;
}

export function renameCategory(data: AppData, from: string, to: string): AppData {
  const value = cleanCategory(data, to, from);
  if (!value || !data.categories.includes(from)) return data;
  return {
    categories: data.categories.map((c) => (c === from ? value : c)),
    todos: data.todos.map((t) => (t.category === from ? { ...t, category: value } : t)),
  };
}

/** Supprime une catégorie ; ses tâches passent dans la première catégorie restante. */
export function removeCategory(data: AppData, name: string): AppData {
  const categories = data.categories.filter((c) => c !== name);
  if (categories.length === 0 || categories.length === data.categories.length) return data;
  return {
    categories,
    todos: data.todos.map((t) => (t.category === name ? { ...t, category: categories[0] } : t)),
  };
}
