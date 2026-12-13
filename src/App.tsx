import { Construction, ListTodo, RotateCcw, Settings } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import FilterBar from "./components/FilterBar";
import SettingsDialog from "./components/SettingsDialog";
import StorageBanner from "./components/StorageBanner";
import TodoForm from "./components/TodoForm";
import TodoList from "./components/TodoList";
import Toasts from "./components/Toasts";
import { toISODate } from "./domain/dates";
import { DEFAULT_QUERY, selectTodos, type Query } from "./domain/query";
import { createDefaultTodos } from "./domain/samples";
import type { Todo } from "./domain/types";
import { useAppData } from "./hooks/useAppData";
import { useNow } from "./hooks/useNow";
import { useSound, useTheme } from "./hooks/usePreferences";
import { useTimerAlerts } from "./hooks/useTimerAlerts";
import { useToasts } from "./hooks/useToasts";
import { useTodoActions } from "./hooks/useTodoActions";
import { beep, showNotification, unlockAudio } from "./lib/alerts";
import { onAppEvent } from "./lib/appEvents";
import type { Store } from "./storage/store";

export default function App({ store }: { store: Store }) {
  const { data, issue } = useAppData(store);
  const [query, setQuery] = useState<Query>(DEFAULT_QUERY);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useTheme();
  const [sound, setSound] = useSound();
  const { toasts, notify, dismiss } = useToasts();
  // Rafraîchit « Aujourd'hui » et « En retard » après minuit.
  const today = toISODate(new Date(useNow(true, 60_000)));

  const category = data.categories.includes(query.category) ? query.category : "";
  const activeQuery = { ...query, category };
  const visible = selectTodos(data.todos, activeQuery);
  // Une action groupée ne touche que les tâches réellement affichées (BUG-02).
  const visibleSelected = new Set(visible.filter((t) => selected.has(t.id)).map((t) => t.id));

  const changeQuery = useCallback((patch: Partial<Query>) => {
    setQuery((q) => ({ ...q, ...patch }));
    setSelected(new Set());
  }, []);

  const actions = useTodoActions({
    store,
    query: activeQuery,
    notify,
    resetFilters: () => changeQuery({ ...DEFAULT_QUERY, sort: query.sort }),
  });

  const onTimersFinished = useCallback(
    (finished: Todo[], missed: boolean) => {
      const names = finished.map((t) => `« ${t.text} »`).join(", ");
      const message = missed
        ? `Minuteur terminé pendant votre absence : ${names}`
        : `Minuteur terminé : ${names}`;
      notify({ message, sticky: true });
      if (!missed) {
        if (sound) beep();
        void showNotification("Minuteur terminé", names);
      }
    },
    [notify, sound],
  );
  useTimerAlerts(store, data.todos, onTimersFinished);

  // Le premier geste autorise le son, y compris pour un minuteur lancé avant un rechargement.
  useEffect(() => {
    const events = ["pointerdown", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, unlockAudio, { once: true }));
    return () => events.forEach((e) => window.removeEventListener(e, unlockAudio));
  }, []);

  useEffect(
    () =>
      onAppEvent((event) =>
        notify(
          event.type === "offline-ready"
            ? { message: "L'application est prête à fonctionner hors ligne." }
            : {
                message: "Une nouvelle version est disponible.",
                actionLabel: "Recharger",
                onAction: event.apply,
                sticky: true,
              },
        ),
      ),
    [notify],
  );

  /** L'élément qui avait le focus disparaît : on le replace sur le titre de la liste. */
  const focusList = () =>
    requestAnimationFrame(() => document.getElementById("list-title")?.focus());

  function toggleSelect(id: number) {
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const filtered = activeQuery.priority !== "Tous" || category !== "" || query.search.trim() !== "";
  const emptyMessage = data.todos.length === 0
    ? "Aucune tâche pour le moment."
    : filtered
      ? "Aucune tâche ne correspond à ces filtres."
      : query.view === "done"
        ? "Aucune tâche terminée."
        : "Tout est fait, bravo !";

  return (
    <div className="flex justify-center p-2 sm:p-4">
      <main className="w-full max-w-4xl flex flex-col gap-4 my-4 md:my-12 bg-base-300 p-3 sm:p-4 md:p-6 rounded-2xl shadow-xl">
        <header className="flex items-center justify-between gap-2">
          <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
            <ListTodo className="w-6 h-6 text-primary" aria-hidden />
            Mes tâches prioritaires
          </h1>
          <button type="button" className="btn btn-sm btn-ghost" aria-label="Réglages" onClick={() => setSettingsOpen(true)}>
            <Settings className="w-4 h-4" aria-hidden />
            <span className="hidden sm:inline">Réglages</span>
          </button>
        </header>

        {issue && <StorageBanner issue={issue} store={store} />}

        <TodoForm categories={data.categories} onAdd={actions.add} />

        <section aria-labelledby="list-title" className="flex flex-col gap-4 mt-2">
          <h2 id="list-title" tabIndex={-1} className="sr-only">
            Liste des tâches
          </h2>
          <FilterBar todos={data.todos} categories={data.categories} query={activeQuery} onChange={changeQuery} />

          {query.view === "active" ? (
            <button
              type="button"
              className="btn btn-primary btn-sm md:btn-md sm:self-end"
              disabled={visibleSelected.size === 0}
              onClick={() => {
                actions.complete(visibleSelected);
                setSelected(new Set());
                focusList();
              }}
            >
              Terminer la sélection ({visibleSelected.size})
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-error btn-soft btn-sm sm:self-end"
              disabled={visible.length === 0}
              onClick={() => {
                actions.remove(new Set(visible.map((t) => t.id)));
                focusList();
              }}
            >
              Supprimer les tâches affichées ({visible.length})
            </button>
          )}

          {query.view === "active" && query.sort !== "manual" && visible.length > 1 && (
            <p className="text-xs text-base-content/90">
              Repassez en « Tri manuel » pour réorganiser les tâches.
            </p>
          )}

          {visible.length > 0 ? (
            <TodoList
              todos={visible}
              categories={data.categories}
              today={today}
              selected={visibleSelected}
              sortable={query.view === "active" && query.sort === "manual"}
              onToggleSelect={toggleSelect}
              onDelete={(id) => {
                actions.remove(new Set([id]));
                focusList();
              }}
              onReopen={(id) => {
                actions.reopen(id);
                focusList();
              }}
              onSave={actions.save}
              onTimer={actions.timer}
              onMove={actions.move}
              onAddSubtask={actions.addSubtask}
              onToggleSubtask={actions.toggleSubtask}
              onRemoveSubtask={actions.removeSubtask}
            />
          ) : (
            <div className="flex justify-center items-center flex-col p-10 text-center bg-base-100 rounded-xl border border-base-content/10 shadow-sm">
              <Construction strokeWidth={1} className="w-24 h-24 text-primary/50" aria-hidden />
              <p className="text-sm text-base-content/90 my-4">{emptyMessage}</p>
              {data.todos.length === 0 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm gap-2"
                  onClick={() => actions.loadSamples(createDefaultTodos(Date.now()))}
                >
                  <RotateCcw className="w-4 h-4" aria-hidden />
                  Charger les 5 tâches d'exemple
                </button>
              )}
            </div>
          )}
        </section>
      </main>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        categories={data.categories}
        theme={theme}
        onTheme={setTheme}
        sound={sound}
        onSound={setSound}
        onAddCategory={actions.addCategory}
        onRenameCategory={actions.renameCategory}
        onRemoveCategory={actions.removeCategory}
        onExport={actions.exportData}
        onImport={actions.importData}
      />
      <Toasts toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
