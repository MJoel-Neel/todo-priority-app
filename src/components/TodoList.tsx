import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Todo } from "../domain/types";
import TodoItem, { type TodoHandlers } from "./TodoItem";

type Props = TodoHandlers & {
  todos: Todo[];
  categories: string[];
  today: string;
  selected: ReadonlySet<number>;
  sortable: boolean;
  onMove: (activeId: number, overId: number) => void;
};

export default function TodoList({ todos, categories, today, selected, sortable, onMove, ...handlers }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const name = (id: UniqueIdentifier) => todos.find((t) => t.id === id)?.text ?? "";
  const position = (id: UniqueIdentifier) => todos.findIndex((t) => t.id === id) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Tâche « ${name(active.id)} » saisie.`,
    onDragOver: ({ active, over }) =>
      over ? `« ${name(active.id)} » en position ${position(over.id)} sur ${todos.length}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `« ${name(active.id)} » déposée en position ${position(over.id)}.` : undefined,
    onDragCancel: ({ active }) => `Déplacement de « ${name(active.id)} » annulé.`,
  };

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) onMove(Number(active.id), Number(over.id));
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "Appuyez sur Espace pour saisir la tâche, utilisez les flèches pour la déplacer, " +
            "Espace pour la déposer ou Échap pour annuler.",
        },
      }}
    >
      <SortableContext items={todos.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul className="divide-y divide-primary/20 bg-base-100 border border-base-content/10 rounded-xl shadow-sm">
          {todos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              categories={categories}
              today={today}
              isSelected={selected.has(todo.id)}
              sortable={sortable}
              {...handlers}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
