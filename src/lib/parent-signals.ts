// Små signaler till butikens sida (temat) när editorn ligger i en iframe.
//  - EDITOR_CTA: var beställraden ligger, så att chattknappen kan väja för den.
//    Chatten kan fråga om läget med EDITOR_CTA_REQUEST.
//  - EDITOR_ACTIVE: kunden designar, så att nyhetsbrevsrutan inte kommer mitt i.
// Temat klarar sig utan dem, och editorn klarar sig utan temat.

const inIframe = () => typeof window !== "undefined" && window.self !== window.top;

let last = "";

/** Beställradens läge i editorns egna koordinater. Skickas bara när det ändrats. */
export function postOrderBar(): void {
  if (!inIframe()) return;
  const el = document.querySelector<HTMLElement>("[data-order-bar]");
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.height === 0) return;
  const top = Math.round(r.top + window.scrollY);
  const height = Math.round(r.height);
  const key = `${top}:${height}`;
  if (key === last) return;
  last = key;
  window.parent.postMessage({ type: "EDITOR_CTA", top, height }, "*");
}

const ACTIVE_EVERY_MS = 15_000;

/** Säger till temat när kunden gör något i editorn (högst var femtonde sekund)
 *  och svarar när chatten frågar var beställraden ligger. */
export function startParentSignals(): () => void {
  if (!inIframe()) return () => {};
  let sent = 0;
  const onAction = () => {
    const now = Date.now();
    if (now - sent < ACTIVE_EVERY_MS) return;
    sent = now;
    window.parent.postMessage({ type: "EDITOR_ACTIVE" }, "*");
  };
  const onMessage = (e: MessageEvent) => {
    if ((e.data as { type?: string } | null)?.type !== "EDITOR_CTA_REQUEST") return;
    last = "";
    postOrderBar();
  };
  window.addEventListener("pointerdown", onAction, true);
  window.addEventListener("keydown", onAction, true);
  window.addEventListener("message", onMessage);
  return () => {
    window.removeEventListener("pointerdown", onAction, true);
    window.removeEventListener("keydown", onAction, true);
    window.removeEventListener("message", onMessage);
  };
}
