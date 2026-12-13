import { browserStorage, createStore } from "./store";

export const appStore = createStore(browserStorage());
