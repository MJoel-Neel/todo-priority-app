import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDays, GripVertical, ListChecks, Pencil, Repeat, RotateCcw, Trash } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { TimerCommand } from "../domain/actions";
import { formatDueDate } from "../domain/dates";
import { RECURRENCE_LABELS, type Priority, type Todo, type TodoDraft } from "../domain/types";
import EditTodoForm from "./EditTodoForm";
import SubtaskList from "./SubtaskList";
import TimerControl from "./TimerControl";

export type TodoHandlers = {
  onToggleSelect: (id: number) => void;
  onDelete: (id: number) => void;
  onReopen: (id: number) => void;
  onSave: (id: number, changes: Partial<TodoDraft>) => void;
  onTimer: (id: number, command: TimerCommand) => void;
  onAddSubtask: (id: number, text: string) => void;
  onToggleSubtask: (id: number, subtaskId: number) => void;
  onRemoveSubtask: (id: number, subtaskId: number) => void;
};

type Props = TodoHandlers & {
  todo: Todo;
  categories: string[];
  today: string;
  isSelected: boolean;
  sortable: boolean;
};

const PRIORITY_BADGE: Record<Priority, string> = {
  Urgente: "badge-error",
  Moyenne: "badge-warning",
  Basse: "badge-success",
};

export default function TodoItem({ todo, categories, today, isSelected, sortable, ...on }: Props) {
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const subtasksId = useId();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: todo.id, disabled: !sortable || editing });

  const done = todo.completedAt !== null;
  const overdue = !done && todo.dueDate !== null && todo.dueDate < today;
  const doneSubtasks = todo.subtasks.filter((s) => s.done).length;

  function closeEditor() {
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`p-3 md:p-4 ${isDragging ? "relative z-10 bg-base-200 shadow-lg" : ""} ${
        isSelected ? "bg-primary/10" : ""
      }`}
    >
      {editing ? (
        <EditTodoForm
          todo={todo}
          categories={categories}
          onSave={(draft) => {
            on.onSave(todo.id, draft);
            closeEditor();
          }}
          onCancel={closeEditor}
        />
      ) : (
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 md:gap-3">
          {sortable && (
            <button
              type="button"
              ref={setActivatorNodeRef}
              className="btn btn-xs btn-square btn-ghost touch-none cursor-grab active:cursor-grabbing"
              {...attributes}
              {...listeners}
              aria-label={`Réorganiser « ${todo.text} »`}
            >
              <GripVertical className="w-4 h-4" aria-hidden />
            </button>
          )}
          {done ? (
            <button
              type="button"
              className="btn btn-xs btn-square btn-soft"
              aria-label={`Restaurer « ${todo.text} »`}
              title="Restaurer"
              onClick={() => on.onReopen(todo.id)}
            >
              <RotateCcw className="w-3 h-3" aria-hidden />
            </button>
          ) : (
            <input
              type="checkbox"
              className="checkbox checkbox-primary checkbox-sm shrink-0"
              aria-label={`Sélectionner « ${todo.text} »`}
              checked={isSelected}
              onChange={() => on.onToggleSelect(todo.id)}
            />
          )}

          <div className="flex flex-col min-w-0 flex-1 basis-40">
            <span
              className={`text-sm md:text-base font-medium break-words ${
                done ? "line-through text-base-content/90" : ""
              }`}
            >
              {todo.text}
            </span>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className={`badge badge-sm badge-soft ${PRIORITY_BADGE[todo.priority]}`}>
                {todo.priority}
              </span>
              <span className="badge badge-sm badge-outline">{todo.category}</span>
              {todo.dueDate && (
                <span className={`badge badge-sm gap-1 ${overdue ? "badge-error" : "badge-ghost"}`}>
                  <CalendarDays className="w-3 h-3" aria-hidden />
                  {overdue && "En retard · "}
                  {formatDueDate(todo.dueDate, today)}
                </span>
              )}
              {todo.recurrence !== "none" && (
                <span className="badge badge-sm badge-ghost gap-1">
                  <Repeat className="w-3 h-3" aria-hidden />
                  {RECURRENCE_LABELS[todo.recurrence]}
                </span>
              )}
              {todo.timer && !done && (
                <TimerControl
                  timer={todo.timer}
                  label={todo.text}
                  onCommand={(command) => on.onTimer(todo.id, command)}
                />
              )}
            </div>
          </div>

          <div className="flex gap-1 ml-auto">
            <button
              type="button"
              className="btn btn-sm btn-ghost px-2 gap-1"
              aria-label={
                // Le nom accessible commence par le texte visible (le compteur).
                todo.subtasks.length
                  ? `${doneSubtasks}/${todo.subtasks.length} sous-tâches de « ${todo.text} »`
                  : `Sous-tâches de « ${todo.text} »`
              }
              aria-expanded={expanded}
              aria-controls={expanded ? subtasksId : undefined}
              onClick={() => setExpanded(!expanded)}
            >
              <ListChecks className="w-4 h-4" aria-hidden />
              {todo.subtasks.length > 0 && (
                <span className="text-xs">
                  {doneSubtasks}/{todo.subtasks.length}
                </span>
              )}
            </button>
            {!done && (
              <button
                type="button"
                ref={editButton}
                className="btn btn-sm btn-ghost btn-square"
                aria-label={`Modifier « ${todo.text} »`}
                onClick={() => setEditing(true)}
              >
                <Pencil className="w-4 h-4" aria-hidden />
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-error btn-soft btn-square"
              aria-label={`Supprimer « ${todo.text} »`}
              onClick={() => on.onDelete(todo.id)}
            >
              <Trash className="w-4 h-4" aria-hidden />
            </button>
          </div>
        </div>
      )}
      {expanded && !editing && (
        <SubtaskList
          id={subtasksId}
          subtasks={todo.subtasks}
          onAdd={(text) => on.onAddSubtask(todo.id, text)}
          onToggle={(subtaskId) => on.onToggleSubtask(todo.id, subtaskId)}
          onRemove={(subtaskId) => on.onRemoveSubtask(todo.id, subtaskId)}
        />
      )}
    </li>
  );
}
