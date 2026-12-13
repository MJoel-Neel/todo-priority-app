import { useId } from "react";
import {
  MAX_DATE,
  PRIORITIES,
  RECURRENCES,
  RECURRENCE_LABELS,
  TIMER_OPTIONS,
  type Priority,
  type Recurrence,
  type TodoDraft,
} from "../domain/types";

type Props = {
  draft: TodoDraft;
  categories: string[];
  onChange: (patch: Partial<TodoDraft>) => void;
};

export default function TaskFields({ draft, categories, onChange }: Props) {
  const id = useId();
  const durations = TIMER_OPTIONS.includes(draft.timerDuration)
    ? TIMER_OPTIONS
    : [...TIMER_OPTIONS, draft.timerDuration].filter((d) => d > 0).sort((a, b) => a - b);

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
      <label className="flex flex-col gap-1 min-w-0" htmlFor={`${id}-priority`}>
        <span className="text-xs text-base-content/90">Priorité</span>
        <select
          id={`${id}-priority`}
          className="select w-full"
          value={draft.priority}
          onChange={(e) => onChange({ priority: e.target.value as Priority })}
        >
          {PRIORITIES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 min-w-0" htmlFor={`${id}-category`}>
        <span className="text-xs text-base-content/90">Catégorie</span>
        <select
          id={`${id}-category`}
          className="select w-full"
          value={draft.category}
          onChange={(e) => onChange({ category: e.target.value })}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 min-w-0" htmlFor={`${id}-timer`}>
        <span className="text-xs text-base-content/90">Minuteur</span>
        <select
          id={`${id}-timer`}
          className="select w-full"
          value={draft.timerDuration}
          onChange={(e) => onChange({ timerDuration: Number(e.target.value) })}
        >
          <option value={0}>Aucun</option>
          {durations.map((d) => (
            <option key={d} value={d}>
              {d % 60 === 0 ? `${d / 60} min` : `${d} s`}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 min-w-0" htmlFor={`${id}-due`}>
        <span className="text-xs text-base-content/90">Échéance</span>
        <input
          id={`${id}-due`}
          type="date"
          max={MAX_DATE}
          className="input w-full min-w-0"
          value={draft.dueDate ?? ""}
          onChange={(e) => onChange({ dueDate: e.target.value || null })}
        />
      </label>

      <label className="flex flex-col gap-1 min-w-0 col-span-2 md:col-span-1" htmlFor={`${id}-repeat`}>
        <span className="text-xs text-base-content/90">Répétition</span>
        <select
          id={`${id}-repeat`}
          className="select w-full"
          value={draft.recurrence}
          onChange={(e) => onChange({ recurrence: e.target.value as Recurrence })}
        >
          {RECURRENCES.map((r) => (
            <option key={r} value={r}>
              {RECURRENCE_LABELS[r]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
