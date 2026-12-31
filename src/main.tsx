import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { installPreviewNavigationGuardInPreview } from "./lib/previewNavigationGuard";
import { hydrateSharedSession } from "./lib/sharedSession";

installPreviewNavigationGuardInPreview();

// Start with what another open tab of this browser already holds, then render.
void hydrateSharedSession().finally(() => createRoot(document.getElementById("root")!).render(<App />));
