// Ögonfärgen på iristavlan: fem färdiga färger eller en egen. Den egna ställs
// in i en palett (vanliga ögonfärger, färgfält och nyans) eller hämtas med en
// pipett från ett foto på ögat. Fotot lämnar aldrig kundens enhet.
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Minus, Pipette, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";
import type { AnatomyPerson } from "@/lib/template-schema";
import type { SpeciesLang } from "@/lib/nature/species";
import { EYE_COLOR_NAMES, EYE_COLORS } from "@/lib/anatomy/labels";
import { drawIris, EYE_PALETTES } from "@/lib/anatomy/draw/iris";
import { EYE_TONES, eyeLabel, hexToHsv, hsvToHex, irisPalette, nearestEyeColor, sampleColor, type Hsv } from "@/lib/anatomy/eye-color";
import { useLayerCanvas } from "./layers/useLayerCanvas";

const chip = (on: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted"}`;

/** Ögat i den valda färgen, ritat av samma kod som tavlan. */
function IrisThumb({ hex, className }: { hex: string; className?: string }) {
  const ref = useLayerCanvas(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      drawIris(ctx, { cx: w / 2, cy: h / 2, r: Math.min(w, h) * 0.47, palette: irisPalette(hex), seed: 11, pupil: 0.3 });
    },
    [hex],
  );
  return <canvas ref={ref} className={cn("block", className)} aria-hidden="true" />;
}

/** Färgfältet: mättnad i sidled, ljushet i höjdled. */
function ToneField({ hsv, onChange, label }: { hsv: Hsv; onChange: (v: Hsv) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const pick = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r?.width) return;
    const s = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const v = 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    onChange([hsv[0], s, v]);
  };
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(hsv[2] * 100)}
      aria-valuetext={hsvToHex(hsv)}
      className="relative h-32 w-full touch-none cursor-crosshair rounded-lg border border-border"
      style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv[0]} 100% 50%))` }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pick(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons) pick(e);
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 0.1 : 0.02;
        const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
        const m = d[e.key];
        if (!m) return;
        e.preventDefault();
        onChange([hsv[0], Math.max(0, Math.min(1, hsv[1] + m[0])), Math.max(0, Math.min(1, hsv[2] + m[1]))]);
      }}
    >
      <span
        className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
        style={{ left: `${hsv[1] * 100}%`, top: `${(1 - hsv[2]) * 100}%`, background: hsvToHex(hsv) }}
      />
    </div>
  );
}

const MAX_SIDE = 1600;
const LOUPE = 84;

/** Pipetten: kundens foto med ett förstoringsglas som visar exakt var färgen tas. */
function PhotoPipette({ file, onPick, onError }: { file: File; onPick: (hex: string) => void; onError: () => void }) {
  const { t } = useTranslation();
  const view = useRef<HTMLCanvasElement>(null);
  const loupe = useRef<HTMLCanvasElement>(null);
  const src = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  /** Punkten i fotot (andelar 0–1). */
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    let dead = false;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (dead) return;
      const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext("2d", { willReadFrequently: true });
      if (!g) return onError();
      g.drawImage(img, 0, 0, c.width, c.height);
      src.current = c;
      setZoom(1);
      setAt(null);
      setSize({ w: c.width, h: c.height });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (!dead) onError();
    };
    img.src = url;
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  /** Utsnittet av fotot som syns (px i fotot), centrerat kring punkten. */
  const crop = useCallback(() => {
    if (!size) return null;
    const w = size.w / zoom;
    const h = size.h / zoom;
    const cx = (at?.x ?? 0.5) * size.w;
    const cy = (at?.y ?? 0.5) * size.h;
    return { x: Math.max(0, Math.min(size.w - w, cx - w / 2)), y: Math.max(0, Math.min(size.h - h, cy - h / 2)), w, h };
  }, [size, zoom, at]);
  // Utsnittet står stilla medan kunden drar; det flyttas först vid nästa zoomning.
  const [win, setWin] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useEffect(() => {
    setWin(crop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, zoom]);

  useEffect(() => {
    const c = view.current;
    if (!c || !win || !src.current) return;
    const k = Math.min(1, 900 / Math.max(win.w, win.h)) * (zoom > 1 ? 1.5 : 1);
    c.width = Math.round(win.w * k);
    c.height = Math.round(win.h * k);
    c.getContext("2d")?.drawImage(src.current, win.x, win.y, win.w, win.h, 0, 0, c.width, c.height);
  }, [win, zoom]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || !win || !size || !src.current) return;
    const px = win.x + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * win.w;
    const py = win.y + Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * win.h;
    setAt({ x: px / size.w, y: py / size.h });
    const g = src.current.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    // Ett par millimeter på skärmen, så att en ensam pixel inte bestämmer färgen.
    const rad = Math.max(1.5, (win.w / r.width) * 3);
    const box = Math.ceil(rad) + 1;
    const x0 = Math.max(0, Math.floor(px) - box);
    const y0 = Math.max(0, Math.floor(py) - box);
    const w = Math.min(size.w - x0, box * 2 + 1);
    const h = Math.min(size.h - y0, box * 2 + 1);
    const hex = sampleColor(g.getImageData(x0, y0, w, h).data, w, h, px - x0, py - y0, rad);
    if (hex) onPick(hex);
    const l = loupe.current?.getContext("2d");
    if (l) {
      const span = (win.w / r.width) * 22;
      l.imageSmoothingEnabled = false;
      l.fillStyle = "#fff";
      l.fillRect(0, 0, LOUPE * 2, LOUPE * 2);
      l.drawImage(src.current, px - span / 2, py - span / 2, span, span, 0, 0, LOUPE * 2, LOUPE * 2);
    }
  };

  if (!size) return <div className="h-40 animate-pulse rounded-lg bg-muted" />;
  const mark = at && win ? { x: ((at.x * size.w - win.x) / win.w) * 100, y: ((at.y * size.h - win.y) / win.h) * 100 } : null;
  const visible = mark && mark.x >= 0 && mark.x <= 100 && mark.y >= 0 && mark.y <= 100;
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-muted-foreground">{t("anatomy.eyePhotoHint")}</p>
      <div className="relative">
        <div className="overflow-hidden rounded-lg border border-border bg-muted">
          <canvas
            ref={view}
            data-testid="eye-photo"
            className="block w-full touch-none cursor-crosshair"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setHolding(true);
              point(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons) point(e);
            }}
            onPointerUp={() => setHolding(false)}
            onPointerCancel={() => setHolding(false)}
          />
        </div>
        {visible && (
          <span
            className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.6)]"
            style={{ left: `${mark.x}%`, top: `${mark.y}%` }}
          />
        )}
        <span
          className={cn(
            "pointer-events-none absolute z-10 overflow-hidden rounded-full border-[3px] border-white bg-background shadow-lg transition-opacity",
            holding && visible ? "opacity-100" : "opacity-0",
          )}
          style={{ width: LOUPE, height: LOUPE, left: `clamp(0px, calc(${mark?.x ?? 50}% - ${LOUPE / 2}px), calc(100% - ${LOUPE}px))`, top: `calc(${mark?.y ?? 50}% - ${LOUPE + 26}px)` }}
        >
          <canvas ref={loupe} width={LOUPE * 2} height={LOUPE * 2} className="h-full w-full" />
          <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.7)]" />
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        {(
          [
            ["anatomy.eyeZoomOut", Minus, 0.5],
            ["anatomy.eyeZoomIn", Plus, 2],
          ] as const
        ).map(([key, Icon, k]) => (
          <button
            key={key}
            type="button"
            className="rounded-md border border-border p-2 hover:bg-muted disabled:opacity-40"
            aria-label={t(key)}
            disabled={k < 1 ? zoom <= 1 : zoom >= 8}
            onClick={() => setZoom((z) => Math.max(1, Math.min(8, z * k)))}
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>
    </div>
  );
}

interface Props {
  person: AnatomyPerson;
  lang: SpeciesLang;
  /** Stilen skriver färgens namn under ögat. */
  named: boolean;
  onChange: (patch: Partial<AnatomyPerson>) => void;
}

export function EyeColorPicker({ person, lang, named, onChange }: Props) {
  const { t } = useTranslation();
  const own = person.eyeHex;
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState(false);
  // Fältets läge sparas här, så att nyansen finns kvar även när färgen är grå eller svart.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(own ?? EYE_PALETTES[person.eye ?? "blue"].base));
  const [shown, setShown] = useState(own ?? "");
  // Tavlan ritas om högst var 90:e millisekund medan kunden drar.
  const timer = useRef<number>();
  const latest = useRef(onChange);
  latest.current = onChange;
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const send = (hex: string) => {
    setShown(hex);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => latest.current({ eyeHex: hex, eye: nearestEyeColor(hex) }), 90);
  };
  const setFromHex = (hex: string) => {
    setHsv(hexToHsv(hex));
    send(hex);
  };
  const setFromField = (v: Hsv) => {
    setHsv(v);
    send(hsvToHex(v));
  };
  const current = own ? shown || own : "";

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        <span className="block text-xs text-muted-foreground">{t("anatomy.eye")}</span>
        <div className="flex flex-wrap gap-1.5">
          {EYE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={!own && (person.eye ?? "blue") === c}
              className={chip(!own && (person.eye ?? "blue") === c)}
              onClick={() => {
                window.clearTimeout(timer.current);
                setFile(null);
                onChange({ eye: c, eyeHex: undefined, eyeName: undefined });
              }}
            >
              <span className="h-3 w-3 rounded-full border border-black/15" style={{ background: EYE_PALETTES[c].base }} />
              {EYE_COLOR_NAMES[c][lang]}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={!!own}
            className={chip(!!own)}
            onClick={() => {
              if (own) return;
              const hex = EYE_PALETTES[person.eye ?? "blue"].base;
              setHsv(hexToHsv(hex));
              setShown(hex);
              onChange({ eyeHex: hex });
              track("eye_color_custom");
            }}
          >
            <span
              className="h-3 w-3 rounded-full border border-black/15"
              style={{ background: own ? current : "conic-gradient(#5B8DB4, #6A8A4C, #B98A45, #553018, #5B8DB4)" }}
            />
            {t("anatomy.eyeCustom")}
          </button>
        </div>
      </div>

      {own && (
        <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3">
          <div className="flex items-center gap-3">
            <IrisThumb hex={current} className="h-16 w-16 shrink-0" />
            <button
              type="button"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-medium hover:bg-muted"
              onClick={() => input.current?.click()}
            >
              <Pipette className="h-4 w-4 shrink-0" />
              {t(file ? "anatomy.eyePhotoSwap" : "anatomy.eyePhoto")}
            </button>
            <input
              ref={input}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label={t("anatomy.eyePhoto")}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                setError(false);
                setFile(f);
                track("eye_color_photo");
              }}
            />
          </div>
          {error && <p className="text-xs text-destructive">{t("anatomy.eyePhotoError")}</p>}
          {file && (
            <PhotoPipette
              file={file}
              onPick={setFromHex}
              onError={() => {
                setFile(null);
                setError(true);
              }}
            />
          )}
          <div className="space-y-1.5">
            <span className="block text-xs text-muted-foreground">{t("anatomy.eyeTones")}</span>
            <div className="grid grid-cols-8 gap-1.5">
              {EYE_TONES.map((h) => (
                <button
                  key={h}
                  type="button"
                  aria-label={h}
                  aria-pressed={current === h}
                  className={cn("aspect-square w-full rounded-full border border-black/15", current === h && "ring-2 ring-primary ring-offset-2 ring-offset-background")}
                  style={{ background: h }}
                  onClick={() => setFromHex(h)}
                />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <span className="block text-xs text-muted-foreground">{t("anatomy.eyeField")}</span>
            <ToneField hsv={hsv} onChange={setFromField} label={t("anatomy.eyeField")} />
            <input
              type="range"
              min={0}
              max={359}
              value={Math.round(hsv[0])}
              aria-label={t("anatomy.eyeHue")}
              className="h-3 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-foreground [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-foreground [&::-webkit-slider-thumb]:shadow"
              style={{ background: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
              onChange={(e) => setFromField([Number(e.target.value), Math.max(hsv[1], 0.04), Math.max(hsv[2], 0.04)])}
            />
          </div>
          {named && (
            <label className="block text-xs text-muted-foreground">
              {t("anatomy.eyeName")}
              <input
                className="mt-1 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                value={person.eyeName ?? ""}
                maxLength={24}
                placeholder={eyeLabel({ eyeHex: current }, lang)}
                onChange={(e) => onChange({ eyeName: e.target.value || undefined })}
              />
            </label>
          )}
        </div>
      )}
    </div>
  );
}
