export const PRIORITIES = ["Urgente", "Moyenne", "Basse"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const RECURRENCES = ["none", "daily", "weekly", "monthly"] as const;
export type Recurrence = (typeof RECURRENCES)[number];
export const RECURRENCE_LABELS: Record<Recurrence, string> = {
  none: "Aucune",
  daily: "Chaque jour",
  weekly: "Chaque semaine",
  monthly: "Chaque mois",
};

export const DEFAULT_CATEGORIES = ["Travail", "Personnel", "Courses"];
export const TIMER_OPTIONS = [60, 300, 600, 900, 1800];
export const MAX_TEXT_LENGTH = 500;
export const MAX_CATEGORY_LENGTH = 30;
/** Limite de lecture, plus large que la saisie : l'ancienne version n'en avait pas. */
export const MAX_STORED_TEXT_LENGTH = 10_000;
export const MAX_TIMER_SECONDS = 86_400;
export const MAX_ID = 1e15;
export const MAX_DATE = "9000-12-31";
export const SCHEMA_VERSION = 2;

/** Minuteur d'une tâche. Il tourne quand `endsAt` (horodatage en ms) est renseigné. */
export type Timer = {
  duration: number;
  remaining: number;
  endsAt: number | null;
};

export type Subtask = { id: number; text: string; done: boolean };

export type Todo = {
  id: number;
  text: string;
  priority: Priority;
  category: string;
  createdAt: number;
  completedAt: number | null;
  /** Date locale au format AAAA-MM-JJ. */
  dueDate: string | null;
  recurrence: Recurrence;
  /** Jour du mois visé par une récurrence mensuelle (évite la dérive après février). */
  monthDay: number | null;
  /** Identifiant de l'occurrence suivante déjà créée, pour ne pas la dupliquer. */
  nextId: number | null;
  timer: Timer | null;
  subtasks: Subtask[];
};

export type AppData = { todos: Todo[]; categories: string[] };

export type TodoDraft = {
  text: string;
  priority: Priority;
  category: string;
  dueDate: string | null;
  recurrence: Recurrence;
  timerDuration: number;
};
