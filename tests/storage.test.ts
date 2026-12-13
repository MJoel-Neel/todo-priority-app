import { describe, expect, it, vi } from "vitest";
import { addTodo } from "../src/domain/actions";
import { BACKUP_PREFIX, LEGACY_KEY, STORAGE_KEY, createStore } from "../src/storage/store";
import { importData, parseImport, serializeExport } from "../src/storage/transfer";
import { draft, empty } from "./helpers";

const add = (store: ReturnType<typeof createStore>, text: string, id: number) =>
  store.update((data) => addTodo(data, draft({ text }), id, id));
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!);
const backups = () => Object.keys(localStorage).filter((k) => k.startsWith(BACKUP_PREFIX));

describe("stockage", () => {
  it("migre les tâches de la version 1 sans toucher à l'original", () => {
    const legacy = JSON.stringify([
      { id: 1, text: "Ancienne", priority: "Urgente", category: "Travail", timeLeft: 120 },
      { id: 2, text: "Finie", priority: "Basse", category: "Courses", timeLeft: 0 },
    ]);
    localStorage.setItem(LEGACY_KEY, legacy);
    const { todos } = createStore(localStorage).getSnapshot().data;
    expect(todos[0].timer).toEqual({ duration: 120, remaining: 120, endsAt: null });
    expect(todos[1].timer?.remaining).toBe(0);
    expect(localStorage.getItem(LEGACY_KEY)).toBe(legacy);
    expect(saved().version).toBe(2);
  });

  it.each(['{"a":1}', "null", "[null]", '"abc"', "pas du json"])(
    "survit à une valeur invalide %s et la met de côté (BUG-04)",
    (raw) => {
      localStorage.setItem(STORAGE_KEY, raw);
      const state = createStore(localStorage).getSnapshot();
      expect(state.data.todos).toEqual([]);
      expect(state.issue?.type).toBe("recovered");
      expect(localStorage.getItem(backups()[0])).toBe(raw);
    },
  );

  it.each(['{"a":1}', "null", "[null]", "pas du json"])("ignore une ancienne valeur invalide %s", (raw) => {
    localStorage.setItem(LEGACY_KEY, raw);
    expect(createStore(localStorage).getSnapshot().data.todos).toEqual([]);
    expect(localStorage.getItem(LEGACY_KEY)).toBe(raw);
  });

  it("garde les entrées lisibles et sauvegarde le reste", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 2, todos: [{ id: 1, text: "ok" }, null, { id: 2 }] }),
    );
    const state = createStore(localStorage).getSnapshot();
    expect(state.data.todos.map((t) => t.text)).toEqual(["ok"]);
    expect(backups()).toHaveLength(1);
  });

  it("n'écrase jamais les données d'une version plus récente", () => {
    const raw = JSON.stringify({ version: 99, todos: [] });
    localStorage.setItem(STORAGE_KEY, raw);
    const store = createStore(localStorage);
    add(store, "x", 1);
    expect(store.getSnapshot().issue?.type).toBe("read-only");
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });

  it("deux onglets ne s'écrasent pas, même sans événement storage (BUG-01)", () => {
    const a = createStore(localStorage);
    const b = createStore(localStorage);
    add(a, "depuis A", 1);
    add(b, "depuis B", 2);
    expect(saved().todos.map((t: { text: string }) => t.text)).toEqual(["depuis B", "depuis A"]);
  });

  it("rafraîchit l'affichage quand un autre onglet écrit", () => {
    const a = createStore(localStorage);
    const listener = vi.fn();
    const unsubscribe = a.subscribe(listener);
    add(createStore(localStorage), "ailleurs", 1);
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
    expect(listener).toHaveBeenCalled();
    expect(a.getSnapshot().data.todos).toHaveLength(1);
    unsubscribe();
  });

  it("garde les changements en mémoire quand le stockage est plein, puis les enregistre", () => {
    const store = createStore(localStorage);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("plein", "QuotaExceededError");
    });
    add(store, "un", 1);
    add(store, "deux", 2);
    expect(store.getSnapshot().data.todos).toHaveLength(2);
    expect(store.getSnapshot().issue?.type).toBe("write-failed");
    spy.mockRestore();
    add(store, "trois", 3);
    expect(store.getSnapshot().issue).toBeNull();
    expect(saved().todos).toHaveLength(3);
  });

  it("fonctionne sans stockage", () => {
    const store = createStore(null);
    add(store, "un", 1);
    expect(store.getSnapshot().data.todos).toHaveLength(1);
    expect(store.getSnapshot().issue?.type).toBe("unavailable");
  });
});

describe("export et import", () => {
  const data = addTodo(empty(), draft({ text: "A", timerDuration: 60 }), 1, 1);

  it("restitue les mêmes tâches", () => {
    expect(parseImport(serializeExport(data)).data.todos).toEqual(data.todos);
  });

  it("n'ajoute pas de doublon et renumérote les conflits", () => {
    expect(importData(data, data, "merge").added).toHaveLength(0);
    const other = addTodo(empty(), draft({ text: "B" }), 1, 1);
    const merged = importData(data, other, "merge").data.todos;
    expect(merged).toHaveLength(2);
    expect(new Set(merged.map((t) => t.id)).size).toBe(2);
  });

  it("remplace et permet de retrouver l'ancien contenu", () => {
    const other = addTodo(empty(), draft({ text: "B" }), 2, 2);
    const result = importData(data, other, "replace");
    expect(result.data.todos.map((t) => t.text)).toEqual(["B"]);
    expect(result.removed.map((r) => r.todo.text)).toEqual(["A"]);
  });

  it.each(["{", '{"todos":1}', "[null]", '{"version":3,"todos":[]}'])("refuse %s", (text) => {
    expect(() => parseImport(text)).toThrow();
  });
});
