import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { installPreviewNavigationGuardInPreview } from "./lib/previewNavigationGuard";

installPreviewNavigationGuardInPreview();

createRoot(document.getElementById("root")!).render(<App />);
