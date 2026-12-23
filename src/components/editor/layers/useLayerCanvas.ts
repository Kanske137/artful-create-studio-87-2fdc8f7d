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

export function useLayerCanvas(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, scale: number) => void | Promise<void>,
  deps: unknown[],
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let cancelled = false;
    const run = () => {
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
      if (!ctx || cancelled) return;
      ctx.clearRect(0, 0, w, h);
      void draw(ctx, w, h, w / rect.width);
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(el);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return canvasRef;
}
