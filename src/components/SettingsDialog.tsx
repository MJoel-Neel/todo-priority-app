import { Download, Trash, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { MAX_CATEGORY_LENGTH } from "../domain/types";
import { notificationPermission, requestNotifications, unlockAudio, beep } from "../lib/alerts";
import { MAX_IMPORT_BYTES, parseImport, type ImportMode } from "../storage/transfer";
import type { AppData } from "../domain/types";
import type { ThemeChoice } from "../hooks/usePreferences";

type Props = {
  open: boolean;
  onClose: () => void;
  categories: string[];
  theme: ThemeChoice;
  onTheme: (theme: ThemeChoice) => void;
  sound: boolean;
  onSound: (enabled: boolean) => void;
  onAddCategory: (name: string) => boolean;
  onRenameCategory: (from: string, to: string) => boolean;
  onRemoveCategory: (name: string) => () => void;
  onExport: () => void;
  onImport: (data: AppData, mode: ImportMode, skipped: number) => void;
};

function CategoryRow({ name, removable, onRename, onRemove }: {
  name: string;
  removable: boolean;
  onRename: (to: string) => boolean;
  onRemove: () => void;
}) {
  const [value, setValue] = useState(name);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (value.trim() !== name && !onRename(value)) setValue(name);
  }

  return (
    <li>
      <form onSubmit={submit} className="flex gap-2">
        <input
          className="input input-sm flex-1 min-w-0"
          aria-label={`Nom de la catégorie ${name}`}
          maxLength={MAX_CATEGORY_LENGTH}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button type="submit" className="btn btn-sm" disabled={!value.trim() || value.trim() === name}>
          Renommer
        </button>
        <button
          type="button"
          className="btn btn-sm btn-square btn-error btn-soft"
          aria-label={`Supprimer la catégorie ${name}`}
          disabled={!removable}
          onClick={onRemove}
        >
          <Trash className="w-4 h-4" aria-hidden />
        </button>
      </form>
    </li>
  );
}

export default function SettingsDialog(props: Props) {
  const { open, onClose, categories } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [newCategory, setNewCategory] = useState("");
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState<{ name: string; undo: () => void } | null>(null);
  const categoryList = useRef<HTMLUListElement>(null);
  const [mode, setMode] = useState<ImportMode>("merge");
  const [permission, setPermission] = useState(notificationPermission);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);

  function addCategory(event: FormEvent) {
    event.preventDefault();
    if (props.onAddCategory(newCategory)) {
      setNewCategory("");
      setError("");
    } else {
      setError("Cette catégorie existe déjà.");
    }
  }

  function focusCategory(name: string) {
    requestAnimationFrame(() => {
      const inputs = categoryList.current?.querySelectorAll<HTMLInputElement>("input") ?? [];
      [...inputs].find((input) => input.value === name)?.focus();
    });
  }

  function close() {
    setRemoved(null);
    onClose();
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      if (file.size > MAX_IMPORT_BYTES) throw new Error("Fichier trop volumineux (5 Mo maximum).");
      const { data, skipped } = parseImport(await file.text());
      setError("");
      props.onImport(data, mode, skipped);
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import impossible.");
    }
  }

  return (
    <dialog ref={dialog} className="modal modal-bottom sm:modal-middle" aria-labelledby="settings-title" onClose={close}>
      {open && (
        <div className="modal-box flex flex-col gap-5">
          <div className="flex justify-between items-center">
            <h2 id="settings-title" className="text-lg font-bold">
              Réglages et données
            </h2>
            <button type="button" className="btn btn-sm btn-ghost btn-square" aria-label="Fermer les réglages" onClick={close}>
              <X className="w-4 h-4" aria-hidden />
            </button>
          </div>

          {error && (
            <p role="alert" className="alert alert-error text-sm">
              {error}
            </p>
          )}

          <section className="flex flex-col gap-2">
            <h3 className="font-semibold">Apparence</h3>
            <select
              className="select select-sm w-full"
              aria-label="Thème"
              value={props.theme}
              onChange={(e) => props.onTheme(e.target.value as ThemeChoice)}
            >
              <option value="dark">Sombre</option>
              <option value="light">Clair</option>
              <option value="system">Comme le système</option>
            </select>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="font-semibold">Fin de minuteur</h3>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="toggle toggle-sm"
                checked={props.sound}
                onChange={(e) => {
                  props.onSound(e.target.checked);
                  if (e.target.checked) {
                    unlockAudio();
                    window.setTimeout(beep, 100);
                  }
                }}
              />
              <span className="text-sm">Signal sonore</span>
            </label>
            {permission === "default" && (
              <button type="button" className="btn btn-sm" onClick={async () => setPermission(await requestNotifications())}>
                Activer les notifications
              </button>
            )}
            <p className="text-xs text-base-content/90">
              {permission === "granted" && "Notifications activées. "}
              {permission === "denied" && "Notifications bloquées dans les réglages du navigateur. "}
              {permission === "unsupported" && "Ce navigateur ne propose pas de notifications ici. "}
              L'application doit rester ouverte pour vous alerter.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="font-semibold">Catégories</h3>
            <ul ref={categoryList} className="flex flex-col gap-2">
              {categories.map((name) => (
                <CategoryRow
                  key={name}
                  name={name}
                  removable={categories.length > 1}
                  onRename={(to) => {
                    const ok = props.onRenameCategory(name, to);
                    setError(ok ? "" : "Cette catégorie existe déjà.");
                    if (ok) {
                      setRemoved(null);
                      focusCategory(to.trim());
                    }
                    return ok;
                  }}
                  onRemove={() => setRemoved({ name, undo: props.onRemoveCategory(name) })}
                />
              ))}
            </ul>
            {removed && (
              <p role="status" className="alert flex justify-between text-sm">
                <span className="min-w-0 break-words">Catégorie « {removed.name} » supprimée.</span>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  autoFocus
                  onClick={() => {
                    removed.undo();
                    focusCategory(removed.name);
                    setRemoved(null);
                  }}
                >
                  Annuler
                </button>
              </p>
            )}
            <form onSubmit={addCategory} className="flex gap-2">
              <input
                className="input input-sm flex-1 min-w-0"
                aria-label="Nouvelle catégorie"
                placeholder="Nouvelle catégorie"
                maxLength={MAX_CATEGORY_LENGTH}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              />
              <button type="submit" className="btn btn-sm" disabled={!newCategory.trim()}>
                Ajouter
              </button>
            </form>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="font-semibold">Sauvegarde</h3>
            <button type="button" className="btn btn-sm" onClick={props.onExport}>
              <Download className="w-4 h-4" aria-hidden /> Exporter mes tâches
            </button>
            <div className="flex gap-2">
              <select
                className="select select-sm flex-1 min-w-0"
                aria-label="Mode d'import"
                value={mode}
                onChange={(e) => setMode(e.target.value as ImportMode)}
              >
                <option value="merge">Ajouter à mes tâches</option>
                <option value="replace">Remplacer mes tâches</option>
              </select>
              <button type="button" className="btn btn-sm" onClick={() => fileInput.current?.click()}>
                <Upload className="w-4 h-4" aria-hidden /> Importer
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                className="hidden"
                data-testid="import-file"
                onChange={importFile}
              />
            </div>
          </section>
        </div>
      )}
    </dialog>
  );
}
