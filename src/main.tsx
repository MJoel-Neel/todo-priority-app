import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { emitAppEvent } from "./lib/appEvents";
import { installErrorReporting } from "./lib/errorLog";
import { appStore } from "./storage/appStore";
import "./index.css";

installErrorReporting();

const updateServiceWorker = registerSW({
  onOfflineReady: () => emitAppEvent({ type: "offline-ready" }),
  onNeedRefresh: () =>
    emitAppEvent({ type: "update-ready", apply: () => void updateServiceWorker(true) }),
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App store={appStore} />
    </ErrorBoundary>
  </StrictMode>,
);
