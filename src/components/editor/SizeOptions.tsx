// Storlekarna som knappar med hela priset, så att kunden ser vad tavlan kostar i
// varje storlek utan att öppna en lista och räkna ut skillnaden själv.
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export interface SizeOption {
  size: string;
  /** Hela priset med valt utförande, i kundens valuta. null = inte känt än. */
  price: string | null;
  popular?: boolean;
  /** Varför storleken inte går att välja (visas i stället för priset). */
  blocked?: string;
}

interface Props {
  options: SizeOption[];
  value: string | null;
  label: string;
  onChange: (size: string) => void;
}

export function SizeOptions({ options, value, label, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-3 gap-x-2 gap-y-3">
      {options.map((o) => {
        const active = o.size === value;
        const disabled = !!o.blocked && !active;
        return (
          <button
            key={o.size}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(o.size)}
            className={cn(
              "relative flex min-h-[60px] flex-col items-center justify-center rounded-2xl px-1 py-2 text-center transition",
              active ? "bg-card ring-2 ring-primary shadow-[0_4px_12px_rgba(0,0,0,0.08)]" : "bg-card/60 ring-1 ring-border hover:ring-foreground/30",
              disabled && "cursor-not-allowed opacity-50 hover:ring-border",
            )}
          >
            {o.popular && (
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium leading-tight text-amber-900">
                {t("format.popular")}
              </span>
            )}
            <span className="text-sm font-semibold leading-tight">{o.size.replace(/x/i, "×")}</span>
            <span className="mt-0.5 text-xs leading-tight text-muted-foreground">{o.blocked ?? o.price ?? "…"}</span>
          </button>
        );
      })}
    </div>
  );
}
