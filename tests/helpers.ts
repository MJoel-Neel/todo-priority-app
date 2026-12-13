import type { AppData, TodoDraft } from "../src/domain/types";

export const draft = (patch: Partial<TodoDraft> = {}): TodoDraft => ({
  text: "Tâche",
  priority: "Moyenne",
  category: "Travail",
  dueDate: null,
  recurrence: "none",
  timerDuration: 0,
  ...patch,
});

export const empty = (): AppData => ({ todos: [], categories: ["Travail", "Personnel", "Courses"] });
