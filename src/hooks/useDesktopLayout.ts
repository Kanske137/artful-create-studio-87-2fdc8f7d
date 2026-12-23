// Editorns datorlayout (panelen bredvid tavlan) visas från Tailwinds lg, 1 024 px.
// Mobilens bottenlåda får inte öppnas där: den är dold, men dess osynliga
// överdrag fångar kundens första klick.
import { useEffect, useState } from "react";

const QUERY = "(min-width: 1024px)";

const matches = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches;

export function useDesktopLayout(): boolean {
  const [desktop, setDesktop] = useState(matches);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(QUERY);
    const onChange = () => setDesktop(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return desktop;
}
