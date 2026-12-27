// Mäter bilden bakom texterna i förhandsvisningen och väljer läsbar textfärg
// (readable-ink.ts). Körs när kunden har slutat ändra: bild, utsnitt, text, storlek.
import { useEffect, type RefObject } from "react";
import type { TemplateLayer } from "@/lib/template-schema";
import { liesOnPhoto, luminance, planInks, type Inks, type TextOnPhoto } from "@/lib/readable-ink";
import { useInkStore } from "@/stores/inkStore";

const loaded = new Map<string, Promise<HTMLImageElement | null>>();

/** Bilden laddad så att den går att mäta. Null när den inte får läsas. */
function readable(src: string): Promise<HTMLImageElement | null> {
  let p = loaded.get(src);
  if (!p) {
    if (loaded.size > 12) loaded.clear();
    p = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    loaded.set(src, p);
  }
  return p;
}

const union = (rects: DOMRect[]) => {
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  return new DOMRect(left, top, Math.max(...rects.map((r) => r.right)) - left, Math.max(...rects.map((r) => r.bottom)) - top);
};

/** Luminansen i ett rutnät bakom `box`, där bildelementet `el` ligger på `paper`. */
function lumaBehind(img: HTMLImageElement, el: HTMLImageElement, box: DOMRect, paper: string): number[] {
  const r = el.getBoundingClientRect();
  const { naturalWidth: nw, naturalHeight: nh } = img;
  if (!nw || !nh || !r.width || !r.height || !box.width || !box.height) return [];
  const fit = getComputedStyle(el).objectFit;
  const scale = fit === "contain" ? Math.min(r.width / nw, r.height / nh) : fit === "cover" ? Math.max(r.width / nw, r.height / nh) : 0;
  const w = scale ? nw * scale : r.width;
  const h = scale ? nh * scale : r.height;
  const left = r.left + (r.width - w) / 2;
  const top = r.top + (r.height - h) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = 40;
  canvas.height = Math.min(24, Math.max(6, Math.round((40 * box.height) / box.width)));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  try {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, ((box.left - left) / w) * nw, ((box.top - top) / h) * nh, (box.width / w) * nw, (box.height / h) * nh, 0, 0, canvas.width, canvas.height);
    const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const out: number[] = [];
    for (let i = 0; i < px.length; i += 4) out.push(luminance(px[i], px[i + 1], px[i + 2]));
    return out;
  } catch {
    return [];
  }
}

export function useReadableInks(frame: RefObject<HTMLElement>, layers: TemplateLayer[], scope: string, enabled: boolean, paper: string): void {
  useEffect(() => {
    const photos = layers.filter((l) => l.type === "photo" || l.type === "aiPhoto");
    const pairs = !enabled
      ? []
      : layers.flatMap((l) =>
          l.type === "text" && (l.defaults.backgroundColor ?? "transparent") === "transparent"
            ? photos.filter((p) => liesOnPhoto(layers, l.id, p.id)).map((p) => ({ text: l.id, color: l.defaults.color, photo: p.id }))
            : [],
        );
    const { setInks } = useInkStore.getState();
    if (!pairs.length) {
      setInks(scope, {});
      return;
    }
    let alive = true;
    const timer = window.setTimeout(async () => {
      const find = <E extends HTMLElement>(attr: string, id: string) => frame.current?.querySelector<E>(`[${attr}="${CSS.escape(id)}"]`) ?? null;
      const shown = pairs.map((p) => ({ ...p, el: find<HTMLImageElement>("data-photo-image", p.photo) })).filter((p) => p.el?.src);
      const images = new Map(await Promise.all([...new Set(shown.map((p) => p.el!.src))].map(async (src) => [src, await readable(src)] as const)));
      // Förhandsvisningen lägger bilden på plats när den har laddats.
      await new Promise((r) => window.setTimeout(r, 60));
      if (!alive) return;
      const onPhoto = new Map<string, TextOnPhoto[]>();
      for (const { text, color, photo, el } of shown) {
        const img = el?.isConnected ? images.get(el.src) : null;
        const lines = [...(find("data-text-layer", text)?.querySelectorAll("[data-text-line]") ?? [])].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0);
        const view = el?.parentElement?.getBoundingClientRect();
        if (!img || !el || !view || !lines.length) continue;
        const box = union(lines);
        const overlap = Math.max(0, Math.min(box.right, view.right) - Math.max(box.left, view.left)) * Math.max(0, Math.min(box.bottom, view.bottom) - Math.max(box.top, view.top));
        if (overlap < 0.8 * box.width * box.height) continue;
        const measured = { id: text, color, under: lumaBehind(img, el, box, paper), low: (box.top + box.bottom) / 2 > view.top + 0.66 * view.height };
        onPhoto.set(photo, [...(onPhoto.get(photo) ?? []), measured]);
      }
      const plans = [...onPhoto].map(([photo, texts]) => planInks(photo, texts));
      const inks: Inks = {};
      for (const p of plans) {
        if (p.color) inks.color = { ...inks.color, ...p.color };
        if (p.halo) inks.halo = { ...inks.halo, ...p.halo };
        if (p.tone) inks.tone = [...(inks.tone ?? []), ...p.tone];
      }
      setInks(scope, inks);
    }, 150);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  });
}
