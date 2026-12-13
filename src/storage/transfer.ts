import { createId, removeTodos, type Removed, pickTodos } from "../domain/actions";
import { SCHEMA_VERSION, type AppData, type Todo } from "../domain/types";
import { isRecord, readAppData } from "./validate";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export function serializeExport(data: AppData, now = new Date()): string {
  return JSON.stringify(
    { app: "todo-priority-app", version: SCHEMA_VERSION, exportedAt: now.toISOString(), ...data },
    null,
    2,
  );
}

/** Lit un export (version 2) ou l'ancienne liste brute (version 1). */
export function parseImport(text: string): { data: AppData; skipped: number } {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Ce fichier n'est pas un JSON valide.");
  }
  if (isRecord(value) && typeof value.version === "number" && value.version > SCHEMA_VERSION) {
    throw new Error("Ce fichier vient d'une version plus récente de l'application.");
  }
  const todos = Array.isArray(value) ? value : isRecord(value) ? value.todos : undefined;
  if (!Array.isArray(todos)) throw new Error("Ce fichier ne contient pas de liste de tâches.");
  const result = readAppData(todos, isRecord(value) ? value.categories : undefined);
  if (todos.length > 0 && result.data.todos.length === 0) {
    throw new Error("Aucune tâche lisible dans ce fichier.");
  }
  // Un minuteur importé ne doit pas se mettre à courir tout seul.
  result.data.todos = result.data.todos.map((t) =>
    t.timer ? { ...t, timer: { ...t.timer, endsAt: null } } : t,
  );
  return result;
}

export type ImportMode = "merge" | "replace";

/** Contenu d'une tâche, hors identifiants et avancement d'un minuteur en cours. */
const signature = ({ id: _id, nextId: _next, timer, subtasks, ...t }: Todo) =>
  JSON.stringify([
    t.text, t.priority, t.category, t.createdAt, t.completedAt, t.dueDate, t.recurrence,
    timer?.duration ?? null,
    subtasks.map((s) => [s.text, s.done]),
  ]);

export function importData(
  current: AppData,
  incoming: AppData,
  mode: ImportMode,
): { data: AppData; added: number[]; removed: Removed[] } {
  const removed =
    mode === "replace" ? pickTodos(current, new Set(current.todos.map((t) => t.id))) : [];
  const base = mode === "replace" ? removeTodos(current, new Set(current.todos.map((t) => t.id))) : current;

  const used = new Set([...current.todos, ...incoming.todos].map((t) => t.id));
  const existing = new Set(base.todos.map(signature));
  const added: Todo[] = [];
  const renamed = new Map<number, number>();
  for (const todo of incoming.todos) {
    if (existing.has(signature(todo))) continue; // déjà présente
    // En remplacement, un nouvel identifiant évite de confondre l'ancienne et la nouvelle tâche.
    const clash = current.todos.some((t) => t.id === todo.id);
    const id = clash ? createId(used) : todo.id;
    used.add(id);
    renamed.set(todo.id, id);
    added.push({ ...todo, id });
  }
  const todos = added.map((t) =>
    t.nextId !== null && renamed.has(t.nextId) ? { ...t, nextId: renamed.get(t.nextId)! } : t,
  );
  const categories = [...new Set([...base.categories, ...incoming.categories])];
  return { data: { todos: [...base.todos, ...todos], categories }, added: todos.map((t) => t.id), removed };
}
