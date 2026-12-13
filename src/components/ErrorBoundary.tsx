import { Component, type ReactNode } from "react";
import { downloadText } from "../lib/download";
import { readErrorLog, reportError } from "../lib/errorLog";
import { STORAGE_KEY } from "../storage/store";

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    reportError(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="max-w-lg mx-auto p-6 flex flex-col gap-3">
        <h1 className="text-2xl font-bold">Une erreur est survenue</h1>
        <p>Vos tâches restent enregistrées dans ce navigateur.</p>
        <button type="button" className="btn btn-primary" onClick={() => location.reload()}>
          Recharger
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => downloadText("mes-taches.json", localStorage.getItem(STORAGE_KEY) ?? "")}
        >
          Télécharger mes données
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => downloadText("journal-erreurs.json", JSON.stringify(readErrorLog(), null, 2))}
        >
          Télécharger le journal d'erreurs
        </button>
      </main>
    );
  }
}
