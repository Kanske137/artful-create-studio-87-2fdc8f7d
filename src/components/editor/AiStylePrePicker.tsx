// Stilväljare som visas FÖRE uppladdningen i fotomallar med AI-stilar.
// Valet sparas och stilen skapas automatiskt när fotot är uppladdat
// (AiStyleSection). "Originalfoto" betyder ingen AI-stil.
import { useTranslation } from "react-i18next";
import { ImageIcon, Sparkles } from "lucide-react";
import type { AiStylePreset } from "@/lib/template-schema";
import { cn } from "@/lib/utils";
import { usePendingAiStyleStore } from "@/stores/pendingAiStyleStore";

export function AiStylePrePicker({ presets, layerId }: { presets: AiStylePreset[]; layerId: string }) {
  const { t } = useTranslation();
  const pending = usePendingAiStyleStore((s) => s.byLayer[layerId] ?? null);
  const setPending = usePendingAiStyleStore((s) => s.setPending);
  const visible = presets.filter((p) => p.enabled !== false);
  if (visible.length < 2) return null;

  const tile = "group relative aspect-square rounded-xl overflow-hidden ring-1 ring-border bg-muted transition";
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setPending(layerId, null)}
          aria-pressed={pending === null}
          className={cn(tile, pending === null && "ring-2 ring-primary")}
        >
          <div className="w-full h-full flex items-center justify-center">
            <ImageIcon className="h-5 w-5 text-muted-foreground" />
          </div>
          <span className="absolute bottom-0 inset-x-0 bg-background/85 backdrop-blur-sm text-[10px] py-1 text-center font-medium">
            {t("aiStyle.original")}
          </span>
        </button>
        {visible.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPending(layerId, p.id)}
            aria-pressed={pending === p.id}
            className={cn(tile, pending === p.id && "ring-2 ring-primary")}
          >
            {p.thumbnailUrl ? (
              <img src={p.thumbnailUrl} alt={p.label} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-muted-foreground" />
              </div>
            )}
            <span className="absolute bottom-0 inset-x-0 bg-background/85 backdrop-blur-sm text-[10px] py-1 text-center font-medium">
              {p.label}
            </span>
          </button>
        ))}
      </div>
      <p className="text-[10px] text-muted-foreground">
        {pending ? t("aiStyle.preHintChosen") : t("aiStyle.preHint")}
      </p>
    </div>
  );
}
