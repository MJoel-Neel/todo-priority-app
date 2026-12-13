import { PRIORITIES } from "../domain/types";
import { scopeTodos, type Query, type SortMode, type View } from "../domain/query";
import type { Todo } from "../domain/types";

type Props = {
  todos: Todo[];
  categories: string[];
  query: Query;
  onChange: (patch: Partial<Query>) => void;
};

const VIEWS: { value: View; label: string }[] = [
  { value: "active", label: "À faire" },
  { value: "done", label: "Terminées" },
];

export default function FilterBar({ todos, categories, query, onChange }: Props) {
  const scoped = scopeTodos(todos, query);
  const filters = ["Tous", ...PRIORITIES] as const;

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Vue" className="join">
        {VIEWS.map((view) => (
          <button
            key={view.value}
            type="button"
            className={`btn btn-sm join-item flex-1 ${query.view === view.value ? "btn-primary" : ""}`}
            aria-pressed={query.view === view.value}
            onClick={() => onChange({ view: view.value })}
          >
            {view.label} (
            {todos.filter((t) => (t.completedAt !== null) === (view.value === "done")).length})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <input
          type="search"
          className="input input-sm w-full col-span-2"
          placeholder="Rechercher"
          aria-label="Rechercher une tâche"
          value={query.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
        <select
          className="select select-sm w-full"
          aria-label="Filtrer par catégorie"
          value={query.category}
          onChange={(e) => onChange({ category: e.target.value })}
        >
          <option value="">Toutes catégories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          className="select select-sm w-full"
          aria-label="Trier les tâches"
          value={query.sort}
          onChange={(e) => onChange({ sort: e.target.value as SortMode })}
        >
          <option value="manual">Tri manuel</option>
          <option value="dueDate">Par échéance</option>
          <option value="priority">Par priorité</option>
        </select>
      </div>

      <div role="group" aria-label="Filtrer par priorité" className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            className={`btn btn-sm ${query.priority === filter ? "btn-primary" : "btn-soft"}`}
            aria-pressed={query.priority === filter}
            onClick={() => onChange({ priority: filter })}
          >
            {filter} (
            {filter === "Tous" ? scoped.length : scoped.filter((t) => t.priority === filter).length})
          </button>
        ))}
      </div>
    </div>
  );
}
