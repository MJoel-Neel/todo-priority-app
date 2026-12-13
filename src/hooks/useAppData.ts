import { useSyncExternalStore } from "react";
import type { Store } from "../storage/store";

export function useAppData(store: Store) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
