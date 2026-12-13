import { useState, type FormEvent } from "react";
import { MAX_TEXT_LENGTH, type Todo, type TodoDraft } from "../domain/types";
import TaskFields from "./TaskFields";

type Props = {
  todo: Todo;
  categories: string[];
  onSave: (changes: Partial<TodoDraft>) => void;
  onCancel: () => void;
};

export default function EditTodoForm({ todo, categories, onSave, onCancel }: Props) {
  const [initial] = useState<TodoDraft>(() => ({
    text: todo.text,
    priority: todo.priority,
    category: todo.category,
    dueDate: todo.dueDate,
    recurrence: todo.recurrence,
    timerDuration: todo.timer?.duration ?? 0,
  }));
  const [draft, setDraft] = useState(initial);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.text.trim()) return;
    const changed = (Object.keys(draft) as (keyof TodoDraft)[]).filter((k) => draft[k] !== initial[k]);
    onSave(Object.fromEntries(changed.map((k) => [k, draft[k]])));
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      className="flex flex-col gap-3"
      aria-label={`Modifier « ${todo.text} »`}
    >
      <input
        className="input w-full"
        aria-label="Texte de la tâche"
        maxLength={MAX_TEXT_LENGTH}
        required
        autoFocus
        value={draft.text}
        onChange={(e) => setDraft({ ...draft, text: e.target.value })}
      />
      <TaskFields
        draft={draft}
        categories={categories}
        onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
      />
      <div className="flex gap-2 justify-end">
        <button type="button" className="btn btn-sm btn-ghost" onClick={onCancel}>
          Annuler
        </button>
        <button type="submit" className="btn btn-sm btn-primary" disabled={!draft.text.trim()}>
          Enregistrer
        </button>
      </div>
    </form>
  );
}
