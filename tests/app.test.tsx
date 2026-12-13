import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { STORAGE_KEY, createStore } from "../src/storage/store";

function setup() {
  const user = userEvent.setup();
  render(
    <StrictMode>
      <App store={createStore(localStorage)} />
    </StrictMode>,
  );
  return user;
}
type User = ReturnType<typeof userEvent.setup>;
const addTask = (user: User, text: string) => user.type(screen.getByLabelText("Nouvelle tâche"), `${text}{Enter}`);
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!).todos;
const button = (name: string | RegExp) => screen.getByRole("button", { name });

afterEach(() => vi.useRealTimers());

describe("parcours utilisateur", () => {
  it("ajoute une tâche et refuse une saisie vide", async () => {
    const user = setup();
    await user.click(button("Ajouter"));
    expect(screen.getByText("Saisissez le texte de la tâche.")).toBeTruthy();
    await addTask(user, "Lait #courses !urgent");
    expect(stored()[0]).toMatchObject({ text: "Lait", category: "Courses", priority: "Urgente" });
  });

  it("charge les exemples", async () => {
    const user = setup();
    await user.click(button(/Charger les 5/));
    expect(stored()).toHaveLength(5);
  });

  it("ne termine pas les tâches masquées par un filtre (BUG-02)", async () => {
    const user = setup();
    await addTask(user, "cachée !basse");
    await user.click(screen.getByLabelText("Sélectionner « cachée »"));
    await user.click(button(/^Urgente \(/));
    expect((button("Terminer la sélection (0)") as HTMLButtonElement).disabled).toBe(true);
    expect(stored()[0].completedAt).toBeNull();
  });

  it("réinitialise les filtres si la nouvelle tâche serait invisible (BUG-05)", async () => {
    const user = setup();
    await user.click(button(/^Urgente \(/));
    await addTask(user, "moyenne");
    expect(screen.getByText("moyenne")).toBeTruthy();
    expect(screen.getByText(/Filtres réinitialisés/)).toBeTruthy();
  });

  it("termine, liste puis restaure une tâche (UX-02)", async () => {
    const user = setup();
    await addTask(user, "à finir");
    await user.click(screen.getByLabelText("Sélectionner « à finir »"));
    await user.click(button("Terminer la sélection (1)"));
    expect(stored()[0].completedAt).not.toBeNull();
    await user.click(button("Terminées (1)"));
    await user.click(button("Restaurer « à finir »"));
    expect(stored()[0].completedAt).toBeNull();
  });

  it("annule une suppression (UX-01)", async () => {
    const user = setup();
    await addTask(user, "précieuse");
    await user.click(button("Supprimer « précieuse »"));
    expect(stored()).toHaveLength(0);
    await user.click(button("Annuler"));
    expect(stored()[0].text).toBe("précieuse");
  });

  it("modifie une tâche (UX-04)", async () => {
    const user = setup();
    await addTask(user, "fote");
    await user.click(button("Modifier « fote »"));
    const input = screen.getByLabelText("Texte de la tâche");
    await user.clear(input);
    await user.type(input, "faute{Enter}");
    expect(stored()[0].text).toBe("faute");
  });

  it("ajoute une sous-tâche", async () => {
    const user = setup();
    await addTask(user, "projet");
    await user.click(button(/^Sous-tâches de « projet »/));
    await user.type(screen.getByLabelText("Nouvelle sous-tâche"), "étape 1{Enter}");
    expect(stored()[0].subtasks[0].text).toBe("étape 1");
  });

  it("gère les catégories et importe un fichier", async () => {
    const user = setup();
    await user.click(button("Réglages"));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Nouvelle catégorie"), "Santé{Enter}");
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).categories).toContain("Santé");

    const file = new File([JSON.stringify([{ id: 7, text: "importée" }])], "t.json", { type: "application/json" });
    await user.upload(within(dialog).getByTestId("import-file"), file);
    expect(await screen.findByText("importée")).toBeTruthy();
  });

  it("alerte à la fin d'un minuteur", () => {
    vi.useFakeTimers();
    render(<App store={createStore(localStorage)} />);
    const input = screen.getByLabelText("Nouvelle tâche");
    fireEvent.change(screen.getByLabelText("Minuteur"), { target: { value: "60" } });
    fireEvent.change(input, { target: { value: "thé" } });
    fireEvent.submit(input.closest("form")!);
    fireEvent.click(button("Démarrer le minuteur de « thé »"));
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByRole("timer").textContent).toBe("0:30");
    act(() => vi.advanceTimersByTime(31_000));
    expect(screen.getByRole("timer").textContent).toBe("Terminé !");
    expect(screen.getByText("Minuteur terminé : « thé »")).toBeTruthy();
  });
});
