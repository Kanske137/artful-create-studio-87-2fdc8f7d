// Canvas för editorns ritade lager (låttavlan, födelsetavlan): följer
// lagrets storlek och skärmens pixeltäthet och ritar om när beroendena ändras.
import { useEffect, useRef } from "react";

/** Framsidans del av lagrets ruta (andelar 0–1) när rutan är förlängd ut i canvasens vikta kant. */
export interface LayerFront {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Framsidan i ritytans px. */
export const frontRectOf = (front: LayerFront | undefined, w: number, h: number) =>
  front ? { x: front.x * w, y: front.y * h, w: front.w * w, h: front.h * h } : { x: 0, y: 0, w, h };

/** Läser in ett enstaka typsnitt (CSS, t.ex. `500 20px "Inter"`). */
export const loadFont = (css: string): Promise<unknown> => (typeof document !== "undefined" && document.fonts ? document.fonts.load(css) : Promise.resolve());

/** Så länge väntar vi på typsnittet innan motivet visas ändå (ms). */
const FONT_PATIENCE_MS = 300;

/**
 * Ritar ett lager och ritar om det när beroendena eller storleken ändras.
 * fonts: läser in lagrets typsnitt. På en långsam uppkoppling visas motivet
 * efter en kort stund med reservtypsnitt, i stället för en tom ruta, och ritas
 * om när typsnittet har kommit. En ritning som blivit inaktuell under tiden
 * (kunden har bytt stil eller mönster) kastas, så att den inte hamnar över den nya.
 */
export function useLayerCanvas(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, scale: number) => void | Promise<void>,
  deps: unknown[],
  fonts?: () => Promise<unknown>,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let cancelled = false;
    let turn = 0;
    let timer: number | undefined;
    const paint = () => {
      if (cancelled) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      const ctx = el.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      void draw(ctx, w, h, w / rect.width);
    };
    const run = () => {
      if (!fonts) {
        paint();
        return;
      }
      const mine = ++turn;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (mine === turn) paint();
      }, FONT_PATIENCE_MS);
      const ready = () => {
        if (mine !== turn) return;
        window.clearTimeout(timer);
        paint();
      };
      fonts().then(ready, ready);
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(el);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return canvasRef;
}
