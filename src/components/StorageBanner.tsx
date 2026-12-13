import { downloadText } from "../lib/download";
import { LEGACY_KEY, type StorageIssue, type Store } from "../storage/store";

const MESSAGES: Record<StorageIssue["type"], string> = {
  recovered:
    "Certaines données enregistrées étaient illisibles. Une copie de secours a été conservée dans ce navigateur.",
  "legacy-unreadable":
    "Des tâches de l'ancienne version sont illisibles. L'original est conservé dans ce navigateur.",
  "read-only":
    "Les données enregistrées ne peuvent pas être modifiées sans risque (version plus récente ou stockage plein). " +
    "Vos changements ne seront pas conservés.",
  "write-failed":
    "Enregistrement impossible (stockage plein ou bloqué). Exportez vos tâches pour ne pas les perdre.",
  unavailable: "Le stockage du navigateur est indisponible : les tâches seront perdues à la fermeture.",
};

export default function StorageBanner({ issue, store }: { issue: StorageIssue; store: Store }) {
  const rawKey =
    issue.type === "recovered" ? issue.backupKey : issue.type === "legacy-unreadable" ? LEGACY_KEY : null;

  return (
    <div role="alert" className="alert alert-warning flex flex-wrap">
      <span className="flex-1 basis-60">{MESSAGES[issue.type]}</span>
      {rawKey && (
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => downloadText("todo-priority-app-secours.json", store.readRaw(rawKey) ?? "")}
        >
          Télécharger la copie
        </button>
      )}
      <button type="button" className="btn btn-sm btn-ghost" onClick={store.dismissIssue}>
        Fermer
      </button>
    </div>
  );
}
