import { normalize } from "./actions";
import { PRIORITIES, type Priority, type Todo } from "./types";

export type View = "active" | "done";
export type SortMode = "manual" | "dueDate" | "priority";

export type Query = {
  view: View;
  priority: Priority | "Tous";
  /** Chaîne vide : toutes les catégories. */
  category: string;
  search: string;
  sort: SortMode;
};

export const DEFAULT_QUERY: Query = {
  view: "active",
  priority: "Tous",
  category: "",
  search: "",
  sort: "manual",
};

const rank = (todo: Todo) => PRIORITIES.indexOf(todo.priority);
const due = (todo: Todo) => todo.dueDate ?? "9999-99-99";

/** Tâches de la vue courante, avant le filtre de priorité (sert aussi aux compteurs). */
export function scopeTodos(todos: Todo[], query: Query): Todo[] {
  const search = normalize(query.search.trim());
  return todos.filter(
    (t) =>
      (t.completedAt !== null) === (query.view === "done") &&
      (!query.category || t.category === query.category) &&
      (!search ||
        normalize(t.text).includes(search) ||
        t.subtasks.some((s) => normalize(s.text).includes(search))),
  );
}

export function selectTodos(todos: Todo[], query: Query): Todo[] {
  const result = scopeTodos(todos, query).filter(
    (t) => query.priority === "Tous" || t.priority === query.priority,
  );
  if (query.sort === "dueDate") {
    return result.sort((a, b) => due(a).localeCompare(due(b)) || rank(a) - rank(b));
  }
  if (query.sort === "priority") {
    return result.sort((a, b) => rank(a) - rank(b) || due(a).localeCompare(due(b)));
  }
  if (query.view === "done") {
    return result.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  }
  return result;
}
