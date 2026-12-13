import type { AppData, Priority, Todo } from "./types";

const SAMPLES: [string, Priority, string, number][] = [
  ["Réunion d'équipe", "Urgente", "Travail", 300],
  ["Faire les courses", "Moyenne", "Courses", 0],
  ["Répondre aux emails", "Moyenne", "Travail", 0],
  ["Séance de sport", "Basse", "Personnel", 0],
  ["Appeler maman", "Urgente", "Personnel", 0],
];

export function createDefaultTodos(now: number): AppData {
  const todos = SAMPLES.map(([text, priority, category, seconds], index): Todo => ({
    id: now + index,
    text,
    priority,
    category,
    createdAt: now,
    completedAt: null,
    dueDate: null,
    recurrence: "none",
    monthDay: null,
    nextId: null,
    timer: seconds ? { duration: seconds, remaining: seconds, endsAt: null } : null,
    subtasks: [],
  }));
  return { todos, categories: ["Travail", "Personnel", "Courses"] };
}
