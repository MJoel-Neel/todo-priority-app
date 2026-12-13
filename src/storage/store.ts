import { DEFAULT_CATEGORIES, SCHEMA_VERSION, type AppData } from "../domain/types";
import { isRecord, readAppData } from "./validate";

export const STORAGE_KEY = "todo-priority-app:data";
export const BACKUP_PREFIX = "todo-priority-app:backup:";
export const LEGACY_KEY = "todos";

export type StorageIssue =
  | { type: "recovered"; backupKey: string }
  | { type: "legacy-unreadable" }
  | { type: "read-only" }
  | { type: "write-failed" }
  | { type: "unavailable" };

export type StoreState = { data: AppData; issue: StorageIssue | null };

const emptyData = (): AppData => ({ todos: [], categories: [...DEFAULT_CATEGORIES] });

function parseJSON(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/**
 * Source unique des données. Chaque modification repart de la dernière version
 * enregistrée, ce qui empêche un onglet d'écraser le travail d'un autre.
 */
export function createStore(storage: Storage | null) {
  const listeners = new Set<() => void>();
  let state: StoreState = { data: emptyData(), issue: null };
  let lastRaw: string | null = null;
  /** Modifications qui n'ont pas encore pu être enregistrées, à rejouer au prochain essai. */
  let pending: ((data: AppData) => AppData)[] = [];
  let readOnly = false;

  function write(data: AppData): boolean {
    if (!storage || readOnly) return false;
    const raw = JSON.stringify({ version: SCHEMA_VERSION, ...data });
    try {
      storage.setItem(STORAGE_KEY, raw);
      lastRaw = raw;
      return true;
    } catch {
      return false;
    }
  }

  function backup(raw: string): StorageIssue {
    try {
      for (let i = 0; i < storage!.length; i++) {
        const key = storage!.key(i);
        if (key?.startsWith(BACKUP_PREFIX) && storage!.getItem(key) === raw) {
          return { type: "recovered", backupKey: key };
        }
      }
      const backupKey = `${BACKUP_PREFIX}${Date.now()}`;
      storage!.setItem(backupKey, raw);
      return { type: "recovered", backupKey };
    } catch {
      // Sans copie de secours, on refuse d'écraser l'original.
      readOnly = true;
      return { type: "read-only" };
    }
  }

  /** Après la copie de secours, enregistre la version nettoyée pour ne pas recommencer. */
  function recover(raw: string, data: AppData): StoreState {
    const issue = backup(raw);
    write(data);
    return { data, issue };
  }

  function parse(raw: string): StoreState {
    const value = parseJSON(raw);
    if (isRecord(value) && typeof value.version === "number" && value.version > SCHEMA_VERSION) {
      readOnly = true;
      return { data: emptyData(), issue: { type: "read-only" } };
    }
    readOnly = false;
    if (!isRecord(value) || !Array.isArray(value.todos)) {
      return recover(raw, emptyData());
    }
    const { data, skipped } = readAppData(value.todos, value.categories);
    return skipped > 0 ? recover(raw, data) : { data, issue: null };
  }

  /** Reprend les tâches de la version 1, sans modifier l'ancienne clé. */
  function migrate(save = true): StoreState {
    const legacy = storage!.getItem(LEGACY_KEY);
    if (legacy === null) return { data: emptyData(), issue: null };
    const value = parseJSON(legacy);
    if (!Array.isArray(value)) return { data: emptyData(), issue: { type: "legacy-unreadable" } };
    const { data, skipped } = readAppData(value, undefined);
    const unsaved = save && !write(data);
    if (unsaved) pending.push((current) => current);
    const issue: StorageIssue | null = unsaved
      ? { type: "write-failed" }
      : skipped > 0
        ? { type: "legacy-unreadable" }
        : null;
    return { data, issue };
  }

  const replay = (data: AppData) => pending.reduce((current, change) => change(current), data);

  /** Données enregistrées (ou migrées) sur lesquelles rejouer les changements en attente. */
  function readStored(): AppData {
    try {
      const raw = storage!.getItem(STORAGE_KEY);
      lastRaw = raw;
      return raw === null ? migrate(false).data : parse(raw).data;
    } catch {
      return state.data;
    }
  }

  function sync(): boolean {
    if (!storage || pending.length > 0) return false;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw === lastRaw) return false;
      lastRaw = raw;
      state = raw === null ? { data: emptyData(), issue: null } : parse(raw);
      return true;
    } catch {
      state = { ...state, issue: { type: "unavailable" } };
      return true;
    }
  }

  function load() {
    if (!storage) {
      state = { data: emptyData(), issue: { type: "unavailable" } };
      return;
    }
    try {
      lastRaw = storage.getItem(STORAGE_KEY);
      state = lastRaw === null ? migrate() : parse(lastRaw);
    } catch {
      state = { data: emptyData(), issue: { type: "unavailable" } };
    }
  }

  const emit = () => listeners.forEach((listener) => listener());

  function onStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    if (pending.length > 0 && !readOnly) {
      state = { ...state, data: replay(readStored()) };
      emit();
    } else if (sync()) emit();
  }

  load();

  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) {
      if (listeners.size === 0) {
        window.addEventListener("storage", onStorage);
        sync();
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
    update(change: (data: AppData) => AppData) {
      const synced = sync();
      const retrying = pending.length > 0 && !readOnly && storage !== null;
      // Après un échec, on repart de ce que les autres onglets ont enregistré entre-temps.
      const base = retrying ? replay(readStored()) : state.data;
      const data = change(base);
      if (data === base && !retrying) {
        if (synced) emit();
        return;
      }
      let issue = state.issue;
      if (write(data)) {
        pending = [];
        if (issue?.type === "write-failed") issue = null;
      } else if (!readOnly) {
        if (data !== base) pending.push(change);
        issue = { type: storage ? "write-failed" : "unavailable" };
      }
      // En lecture seule, les changements restent en mémoire pour la session.
      state = { data, issue };
      emit();
    },
    dismissIssue() {
      state = { ...state, issue: null };
      emit();
    },
    readRaw(key: string): string | null {
      try {
        return storage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
  };
}

export type Store = ReturnType<typeof createStore>;

export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
