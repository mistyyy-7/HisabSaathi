import { createRoot } from "react-dom/client";
import App from "./Workspace";
import "./index.css";
import "./workspace.css";
import "./reference.css";
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() => window.dispatchEvent(new Event("offline-unavailable")));
