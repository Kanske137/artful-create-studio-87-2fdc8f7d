import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { setLanguage } from "./i18n";
import { startLocale } from "./hooks/useShopContextBootstrap";
import { reloadOnStaleChunk } from "./lib/stale-chunk";

reloadOnStaleChunk();

// Startvyn i index.html syns tills kundens språk är inläst.
void setLanguage(startLocale()).then(() => createRoot(document.getElementById("root")!).render(<App />));
