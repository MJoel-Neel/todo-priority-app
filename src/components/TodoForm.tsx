import { useState, type FormEvent } from "react";
import { parseQuickAdd } from "../domain/quickAdd";
import { MAX_TEXT_LENGTH, type TodoDraft } from "../domain/types";
import TaskFields from "./TaskFields";

const emptyDraft = (category: string): TodoDraft => ({
  text: "",
  priority: "Moyenne",
  category,
  dueDate: null,
  recurrence: "none",
  timerDuration: 0,
});

type Props = { categories: string[]; onAdd: (draft: TodoDraft) => void };

export default function TodoForm({ categories, onAdd }: Props) {
  const [draft, setDraft] = useState(() => emptyDraft(categories[0]));
  const [error, setError] = useState("");
  // La catégorie choisie peut avoir été renommée ou supprimée.
  const category = categories.includes(draft.category) ? draft.category : categories[0];

  function submit(event: FormEvent) {
    event.preventDefault();
    const quick = parseQuickAdd(draft.text, categories);
    if (!quick.text) {
      setError("Saisissez le texte de la tâche.");
      return;
    }
    onAdd({
      ...draft,
      text: quick.text,
      priority: quick.priority ?? draft.priority,
      category: quick.category ?? category,
    });
    setDraft(emptyDraft(categories[0]));
    setError("");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="new-task" className="sr-only">
          Nouvelle tâche
        </label>
        <input
          id="new-task"
          type="text"
          className={`input w-full sm:flex-1 ${error ? "input-error" : ""}`}
          placeholder="Ajoutez une tâche"
          maxLength={MAX_TEXT_LENGTH}
          autoComplete="off"
          aria-describedby={error ? "new-task-error new-task-help" : "new-task-help"}
          aria-invalid={error ? true : undefined}
          value={draft.text}
          onChange={(e) => {
            setDraft({ ...draft, text: e.target.value });
            setError("");
          }}
        />
        <button type="submit" className="btn btn-primary">
          Ajouter
        </button>
      </div>
      {error && (
        <p id="new-task-error" role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      <p id="new-task-help" className="text-xs text-base-content/90">
        Saisie rapide : <kbd>#courses</kbd> pour la catégorie, <kbd>!urgent</kbd> pour la priorité.
      </p>
      <TaskFields
        draft={{ ...draft, category }}
        categories={categories}
        onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
      />
    </form>
  );
}
