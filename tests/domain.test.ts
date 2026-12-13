import { describe, expect, it } from "vitest";
import * as act from "../src/domain/actions";
import { nextDueDate } from "../src/domain/dates";
import { DEFAULT_QUERY, selectTodos } from "../src/domain/query";
import { parseQuickAdd } from "../src/domain/quickAdd";
import { formatTime, remainingSeconds } from "../src/domain/timer";
import { draft, empty } from "./helpers";

const NOW = new Date(2026, 11, 12, 12, 0).getTime();

describe("minuteur (BUG-03)", () => {
  const start = act.controlTimer(act.addTodo(empty(), draft({ timerDuration: 300 }), 1, NOW), 1, "start", NOW);

  it("ne démarre pas tout seul", () => {
    const data = act.addTodo(empty(), draft({ timerDuration: 300 }), 1, NOW);
    expect(data.todos[0].timer?.endsAt).toBeNull();
  });

  it("suit l'heure réelle, même après une veille ou une fermeture", () => {
    expect(remainingSeconds(start.todos[0].timer!, NOW + 120_000)).toBe(180);
    expect(remainingSeconds(start.todos[0].timer!, NOW + 600_000)).toBe(0);
  });

  it("se met en pause, reprend et se réinitialise", () => {
    let data = act.controlTimer(start, 1, "pause", NOW + 100_000);
    expect(remainingSeconds(data.todos[0].timer!, NOW + 999_000)).toBe(200);
    data = act.controlTimer(data, 1, "start", NOW + 500_000);
    expect(data.todos[0].timer?.endsAt).toBe(NOW + 700_000);
    data = act.controlTimer(data, 1, "reset", NOW + 500_000);
    expect(data.todos[0].timer).toEqual({ duration: 300, remaining: 300, endsAt: null });
  });

  it("signale une seule fois un minuteur arrivé à échéance", () => {
    const first = act.finishExpiredTimers(start, NOW + 300_000);
    expect(first.finished).toHaveLength(1);
    expect(act.finishExpiredTimers(first.data, NOW + 301_000).finished).toHaveLength(0);
  });

  it("affiche minutes et secondes", () => expect(formatTime(65)).toBe("1:05"));
});

describe("récurrence et échéances", () => {
  it("avance au moins d'un intervalle et jamais dans le passé", () => {
    expect(nextDueDate("2026-12-12", "daily", "2026-12-12")).toBe("2026-12-13");
    expect(nextDueDate("2026-11-30", "weekly", "2026-12-12")).toBe("2026-12-14");
  });

  it("conserve le jour du mois après février", () => {
    const february = nextDueDate("2027-01-31", "monthly", "2027-01-31", 31);
    expect(february).toBe("2027-02-28");
    expect(nextDueDate(february, "monthly", "2027-02-28", 31)).toBe("2027-03-31");
  });

  it("crée une seule occurrence suivante, même après restauration", () => {
    const data = act.addTodo(empty(), draft({ recurrence: "daily" }), 1, NOW);
    const first = act.completeTodos(data, new Set([1]), NOW);
    expect(first.data.todos).toHaveLength(2);
    expect(first.data.todos.find((t) => t.completedAt === null)?.dueDate).toBe("2026-12-13");
    const again = act.completeTodos(act.reopenTodo(first.data, 1), new Set([1]), NOW);
    expect(again.data.todos).toHaveLength(2);
  });

  it("annule une complétion et son occurrence", () => {
    const data = act.addTodo(empty(), draft({ recurrence: "weekly" }), 1, NOW);
    const result = act.completeTodos(data, new Set([1]), NOW);
    const undone = act.undoComplete(result.data, result.completed, result.spawned);
    expect(undone.todos).toEqual(data.todos);
  });
});

describe("actions", () => {
  const three = [1, 2, 3].reduce((d, id) => act.addTodo(d, draft({ text: `T${id}` }), id, NOW), empty());

  it("restaure à la bonne place sans écraser les ajouts faits entre-temps", () => {
    const removed = act.pickTodos(three, new Set([2]));
    let data = act.removeTodos(three, new Set([2]));
    data = act.addTodo(data, draft({ text: "nouvelle" }), 4, NOW);
    expect(act.restoreTodos(data, removed).todos.map((t) => t.id)).toEqual([4, 2, 3, 1]);
  });

  it("réorganise", () => {
    expect(act.moveTodo(three, 3, 1).todos.map((t) => t.id)).toEqual([2, 1, 3]);
  });

  it("gère les sous-tâches", () => {
    let data = act.addSubtask(three, 1, " étape ", NOW);
    const sub = data.todos.find((t) => t.id === 1)!.subtasks[0];
    expect(sub.text).toBe("étape");
    data = act.toggleSubtask(data, 1, sub.id);
    expect(data.todos.find((t) => t.id === 1)!.subtasks[0].done).toBe(true);
    data = act.removeSubtask(data, 1, sub.id);
    expect(data.todos.find((t) => t.id === 1)!.subtasks).toHaveLength(0);
  });

  it("renomme et supprime une catégorie sans perdre de tâche", () => {
    const renamed = act.renameCategory(three, "Travail", "Bureau");
    expect(renamed.todos.every((t) => t.category === "Bureau")).toBe(true);
    const removed = act.removeCategory(renamed, "Bureau");
    expect(removed.todos).toHaveLength(3);
    expect(removed.todos.every((t) => t.category === "Personnel")).toBe(true);
    expect(act.addCategory(three, "  travail ")).toBe(three);
  });

  it("trie par échéance et recherche sans tenir compte des accents", () => {
    let data = act.addTodo(empty(), draft({ text: "Réunion", dueDate: "2026-12-20" }), 1, NOW);
    data = act.addTodo(data, draft({ text: "Courses" }), 2, NOW);
    data = act.addTodo(data, draft({ text: "Appel", dueDate: "2026-12-13" }), 3, NOW);
    expect(selectTodos(data.todos, { ...DEFAULT_QUERY, sort: "dueDate" }).map((t) => t.id)).toEqual([3, 1, 2]);
    expect(selectTodos(data.todos, { ...DEFAULT_QUERY, search: "reunion" })).toHaveLength(1);
  });
});

describe("saisie rapide", () => {
  const categories = ["Travail", "Courses"];
  it("reconnaît catégorie et priorité", () => {
    expect(parseQuickAdd("Lait #courses !urgent", categories)).toEqual({
      text: "Lait",
      category: "Courses",
      priority: "Urgente",
    });
  });
  it("laisse intact ce qu'elle ne reconnaît pas", () => {
    expect(parseQuickAdd("Corriger C# ticket #42 !vite !constructor", categories).text).toBe(
      "Corriger C# ticket #42 !vite !constructor",
    );
  });
});
