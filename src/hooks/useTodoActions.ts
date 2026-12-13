import * as act from "../domain/actions";
import { selectTodos, type Query } from "../domain/query";
import type { AppData, TodoDraft } from "../domain/types";
import { unlockAudio } from "../lib/alerts";
import { downloadText } from "../lib/download";
import type { Store } from "../storage/store";
import { importData, serializeExport, type ImportMode } from "../storage/transfer";
import type { Toast } from "./useToasts";

type Options = {
  store: Store;
  query: Query;
  notify: (toast: Omit<Toast, "id">) => void;
  resetFilters: () => void;
};

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

/** Relie les gestes de l'interface aux actions métier, avec les messages d'annulation. */
export function useTodoActions({ store, query, notify, resetFilters }: Options) {
  const current = () => store.getSnapshot().data;
  const undoable = (message: string, undo: (data: AppData) => AppData) =>
    notify({ message, actionLabel: "Annuler", onAction: () => store.update(undo) });

  /** Exécute une modification de catégorie et indique si elle a été acceptée. */
  function tryUpdate(change: (data: AppData) => AppData): boolean {
    let accepted = false;
    store.update((data) => {
      const next = change(data);
      accepted = next !== data;
      return next;
    });
    return accepted;
  }

  return {
    add(draft: TodoDraft) {
      const now = Date.now();
      let id = now;
      store.update((data) => {
        id = act.createId(data.todos.map((t) => t.id), now);
        return act.addTodo(data, draft, id, now);
      });
      // Une nouvelle tâche ne doit jamais sembler avoir disparu (BUG-05).
      if (!selectTodos(current().todos, query).some((t) => t.id === id)) {
        resetFilters();
        notify({ message: "Filtres réinitialisés pour afficher la nouvelle tâche." });
      }
    },
    remove(targets: ReadonlySet<number>) {
      let removed: act.Removed[] = [];
      store.update((data) => {
        removed = act.pickTodos(data, targets);
        return act.removeTodos(data, targets);
      });
      if (removed.length === 0) return;
      undoable(
        removed.length === 1 ? "Tâche supprimée." : `${plural(removed.length, "tâche")} supprimées.`,
        (data) => act.restoreTodos(data, removed),
      );
    },
    complete(targets: ReadonlySet<number>) {
      let completed: number[] = [];
      let spawned: number[] = [];
      const now = Date.now();
      store.update((data) => {
        const result = act.completeTodos(data, targets, now);
        ({ completed, spawned } = result);
        return result.data;
      });
      if (completed.length === 0) return;
      const next = spawned.length ? " Prochaine occurrence créée." : "";
      undoable(
        (completed.length === 1 ? "Tâche terminée." : `${plural(completed.length, "tâche")} terminées.`) + next,
        (data) => act.undoComplete(data, completed, spawned),
      );
    },
    reopen: (id: number) => store.update((data) => act.reopenTodo(data, id)),
    save(id: number, changes: Partial<TodoDraft>) {
      const now = Date.now();
      store.update((data) => act.updateTodo(data, id, changes, now));
    },
    move: (activeId: number, overId: number) =>
      store.update((data) => act.moveTodo(data, activeId, overId)),
    timer(id: number, command: act.TimerCommand) {
      if (command === "start") unlockAudio();
      const now = Date.now();
      store.update((data) => act.controlTimer(data, id, command, now));
    },
    addSubtask(id: number, text: string) {
      const now = Date.now();
      store.update((data) => act.addSubtask(data, id, text, now));
    },
    toggleSubtask: (id: number, subtaskId: number) =>
      store.update((data) => act.toggleSubtask(data, id, subtaskId)),
    removeSubtask: (id: number, subtaskId: number) =>
      store.update((data) => act.removeSubtask(data, id, subtaskId)),
    addCategory: (name: string) => tryUpdate((data) => act.addCategory(data, name)),
    renameCategory: (from: string, to: string) =>
      tryUpdate((data) => act.renameCategory(data, from, to)),
    /** Renvoie la fonction d'annulation, affichée dans la boîte de réglages. */
    removeCategory(name: string) {
      let moved: number[] = [];
      let position = 0;
      store.update((data) => {
        moved = data.todos.filter((t) => t.category === name).map((t) => t.id);
        position = data.categories.indexOf(name);
        return act.removeCategory(data, name);
      });
      return () =>
        store.update((data) => {
          if (data.categories.includes(name)) return data;
          const categories = [...data.categories];
          categories.splice(position, 0, name);
          return {
            categories,
            todos: data.todos.map((t) => (moved.includes(t.id) ? { ...t, category: name } : t)),
          };
        });
    },
    loadSamples: (samples: AppData) =>
      store.update((data) => (data.todos.length ? data : importData(data, samples, "merge").data)),
    exportData() {
      const date = new Date().toISOString().slice(0, 10);
      downloadText(`taches-${date}.json`, serializeExport(current()));
    },
    importData(incoming: AppData, mode: ImportMode, skipped: number) {
      let added: number[] = [];
      let removed: act.Removed[] = [];
      store.update((data) => {
        const result = importData(data, incoming, mode);
        ({ added, removed } = result);
        return result.data;
      });
      resetFilters();
      const ignored = skipped ? ` ${plural(skipped, "entrée")} illisible(s) ignorée(s).` : "";
      undoable(`${plural(added.length, "tâche")} importée(s).${ignored}`, (data) =>
        act.restoreTodos(act.removeTodos(data, new Set(added)), removed),
      );
    },
  };
}
