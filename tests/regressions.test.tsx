// Défauts trouvés par l'audit de l'archive.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "../src/App";
import * as act from "../src/domain/actions";
import { nextDueDate } from "../src/domain/dates";
import { LEGACY_KEY, STORAGE_KEY, BACKUP_PREFIX, createStore } from "../src/storage/store";
import { importData, parseImport, serializeExport } from "../src/storage/transfer";
import { draft, empty } from "./helpers";

const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!);
const add = (store: ReturnType<typeof createStore>, text: string, id: number) =>
  store.update((data) => act.addTodo(data, draft({ text }), id, id));
const read = (todo: object) => parseImport(JSON.stringify([todo])).data.todos[0];

describe("fichiers hostiles", () => {
  it("remplace un identifiant démesuré", () => {
    let data = parseImport('[{"id":1e308,"text":"x"}]').data;
    for (const text of ["a", "b"]) {
      const id = act.createId(data.todos.map((t) => t.id), 1000);
      data = act.addTodo(data, draft({ text }), id, 1000);
    }
    expect(new Set(data.todos.map((t) => t.id)).size).toBe(3);
  });

  it("rejette un jour de mois ou une date qui feraient boucler la récurrence", () => {
    const base = { id: 1, text: "x", recurrence: "monthly" };
    expect(read({ ...base, dueDate: "2026-01-15", monthDay: 0 }).monthDay).toBeNull();
    expect(read({ ...base, dueDate: "9999-12-15" }).dueDate).toBeNull();
    expect(nextDueDate("2026-01-15", "monthly", "2026-12-13", 0)).toBe("2026-12-15");
  });

  it("borne la durée d'un minuteur", () => {
    expect(read({ id: 1, text: "x", timer: { duration: 1e308 } }).timer).toBeNull();
  });
});

describe("stockage", () => {
  it("ne perd rien des autres onglets après un échec d'écriture", () => {
    const a = createStore(localStorage);
    const b = createStore(localStorage);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
      throw new DOMException("plein", "QuotaExceededError");
    });
    add(a, "A1", 1);
    add(b, "B1", 2);
    add(b, "B2", 3);
    add(a, "A2", 4);
    spy.mockRestore();
    expect(saved().todos.map((t: { text: string }) => t.text).sort()).toEqual(["A1", "A2", "B1", "B2"]);
  });

  it("ne multiplie pas les copies de secours", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, todos: [{ id: 1, text: "ok" }, null] }));
    for (let i = 0; i < 5; i++) createStore(localStorage);
    expect(Object.keys(localStorage).filter((k) => k.startsWith(BACKUP_PREFIX))).toHaveLength(1);
  });

  it("ne tronque pas un long texte de l'ancienne version", () => {
    localStorage.setItem(LEGACY_KEY, JSON.stringify([{ id: 1, text: "a".repeat(900), priority: "Basse" }]));
    const store = createStore(localStorage);
    store.update((data) => act.updateTodo(data, 1, { priority: "Urgente" }, 1));
    expect(store.getSnapshot().data.todos[0].text).toHaveLength(900);
  });

  it("signale l'échec d'écriture pendant la migration", () => {
    localStorage.setItem(LEGACY_KEY, JSON.stringify([{ id: 1, text: "v", priority: "Basse" }]));
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("plein");
    });
    expect(createStore(localStorage).getSnapshot().issue?.type).toBe("write-failed");
    spy.mockRestore();
  });
});

describe("cohérence", () => {
  it("importe une version différente d'une même tâche, mais pas un doublon exact", () => {
    const data = act.addTodo(empty(), draft({ text: "A", timerDuration: 60 }), 1, 1);
    const running = act.controlTimer(data, 1, "start", 1);
    expect(importData(running, parseImport(serializeExport(running)).data, "merge").added).toHaveLength(0);
    const done = act.completeTodos(data, new Set([1]), 5).data;
    expect(importData(data, done, "merge").added).toHaveLength(1);
  });

  it("n'écrase pas les champs non modifiés par une édition", () => {
    let data = act.addTodo(empty(), draft({ text: "A" }), 1, 1);
    data = act.updateTodo(data, 1, { priority: "Urgente" }, 1);
    data = act.updateTodo(data, 1, { text: "B" }, 1);
    expect(data.todos[0]).toMatchObject({ text: "B", priority: "Urgente" });
  });

  it("accepte une catégorie nommée « Toutes » sans la confondre avec le filtre", () => {
    render(<App store={createStore(localStorage)} />);
    expect((screen.getByLabelText("Filtrer par catégorie") as HTMLSelectElement).value).toBe("");
  });
});

describe("annulation et focus", () => {
  const setup = () => {
    const user = userEvent.setup();
    render(<App store={createStore(localStorage)} />);
    return user;
  };
  const addTask = (user: ReturnType<typeof userEvent.setup>, text: string) =>
    user.type(screen.getByLabelText("Nouvelle tâche"), `${text}{Enter}`);

  it("garde toutes les annulations", async () => {
    const user = setup();
    for (const text of ["a", "b", "c", "d"]) await addTask(user, text);
    for (const text of ["a", "b", "c", "d"]) {
      await user.click(screen.getByRole("button", { name: `Supprimer « ${text} »` }));
    }
    expect(screen.getAllByRole("button", { name: "Annuler" })).toHaveLength(4);
  });

  it("propose l'annulation d'une catégorie dans la boîte de réglages, à sa place d'origine", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Réglages" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Supprimer la catégorie Travail" }));
    await user.click(within(dialog).getByRole("button", { name: "Annuler" }));
    expect(saved().categories).toEqual(["Travail", "Personnel", "Courses"]);
  });

  it("garde le focus clavier après une suppression", async () => {
    const user = setup();
    await addTask(user, "a");
    await user.click(screen.getByRole("button", { name: "Supprimer « a »" }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.activeElement).not.toBe(document.body);
  });
});
