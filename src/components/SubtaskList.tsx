import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { MAX_TEXT_LENGTH, type Subtask } from "../domain/types";

type Props = {
  id: string;
  subtasks: Subtask[];
  onAdd: (text: string) => void;
  onToggle: (id: number) => void;
  onRemove: (id: number) => void;
};

export default function SubtaskList({ id, subtasks, onAdd, onToggle, onRemove }: Props) {
  const [text, setText] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    onAdd(text);
    setText("");
  }

  return (
    <div id={id} className="mt-3 ml-2 sm:ml-12 flex flex-col gap-2">
      <ul className="flex flex-col gap-1">
        {subtasks.map((subtask) => (
          <li key={subtask.id} className="flex items-center gap-2">
            <label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-xs"
                checked={subtask.done}
                onChange={() => onToggle(subtask.id)}
              />
              <span className={`text-sm break-words min-w-0 ${subtask.done ? "line-through text-base-content/90" : ""}`}>
                {subtask.text}
              </span>
            </label>
            <button
              type="button"
              className="btn btn-xs btn-square btn-ghost"
              aria-label={`Supprimer la sous-tâche « ${subtask.text} »`}
              onClick={() => onRemove(subtask.id)}
            >
              <X className="w-3 h-3" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="flex gap-2">
        <input
          className="input input-sm flex-1 min-w-0"
          aria-label="Nouvelle sous-tâche"
          placeholder="Nouvelle sous-tâche"
          maxLength={MAX_TEXT_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="btn btn-sm" disabled={!text.trim()}>
          Ajouter
        </button>
      </form>
    </div>
  );
}
