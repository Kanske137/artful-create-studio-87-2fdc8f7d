import { useEffect, useState } from "react";
import { Loader2, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface Props {
  price: string;
  /** Ordinarie pris (formaterat) när varianten är på rea — visas överstruket
   *  bredvid reapriset tillsammans med REA-badgen. */
  compareAtPrice?: string | null;
  /** Rabatten i procent (från pris och jämförpris), visas i REA-märket. */
  salePercent?: number | null;
  summary?: string;
  loading?: boolean;
  disabled?: boolean;
  /** Förklaring som visas när knappen är inaktiverad — talar om VAD kunden
   *  behöver göra innan beställning (t.ex. ladda upp bild / trycka Skapa). */
  disabledHint?: string;
  onAdd: () => void;
  /** Tryck på den gråa knappen: visa vad som saknas i stället för att inget
   *  händer. Utan den är knappen helt inaktiverad som förut. */
  onBlockedClick?: () => void;
  /** Show a pulsing "Är du nöjd?"-badge above the cart button (mobile only). */
  showCartHint?: boolean;
  /** Redigerar en rad från kundvagnen: knappen uppdaterar raden. */
  isUpdate?: boolean;
  /** Text under priset medan tryckfilen tas fram ("Förbereder din tavla för
   *  tryck…"), så att väntan på mobil inte bara är en snurra. */
  loadingText?: string;
  className?: string;
}

export function StickyCta({ price, compareAtPrice, salePercent, summary, loading, disabled, disabledHint, onAdd, onBlockedClick, showCartHint, isUpdate, loadingText, className }: Props) {
  const { t } = useTranslation();
  const hintVisible = !!showCartHint && !loading && !disabled;
  // Kort markering av hinten efter ett tryck på den gråa knappen.
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(0), 2400);
    return () => window.clearTimeout(id);
  }, [flash]);
  const blocked = !!disabled && !!onBlockedClick;
  const onClick = () => {
    if (blocked) {
      setFlash((n) => n + 1);
      onBlockedClick!();
      return;
    }
    onAdd();
  };
  return (
    <div
      className={cn(
        "relative w-full bg-foreground text-background border-t border-foreground/20",
        "flex items-center gap-3 px-4 py-3",
        className,
      )}
    >
      {hintVisible && (
        <span
          aria-hidden
          className="md:hidden pointer-events-none absolute right-6 -top-3 z-10 whitespace-nowrap rounded-sm bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground shadow-md origin-center animate-pulse-scale"
        >
          {t("cart.readyHint")}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {summary && (
          <div className="text-[10px] uppercase tracking-wider opacity-60 truncate">{summary}</div>
        )}
        {compareAtPrice && salePercent ? (
          <div className="flex items-center gap-2 leading-tight flex-wrap">
            <span className="text-base md:text-lg font-semibold text-red-400">{price}</span>
            <span className="text-xs md:text-sm line-through opacity-60">{compareAtPrice}</span>
            <span className="rounded-sm bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              {t("sale.badge", { pct: salePercent })}
            </span>
          </div>
        ) : (
          <div className="text-base md:text-lg font-semibold leading-tight">{price}</div>
        )}
        {loading && loadingText && (
          <div className="text-[11px] leading-tight mt-0.5 opacity-85" role="status" aria-live="polite" data-testid="cta-loading-text">
            {loadingText}
          </div>
        )}
        {disabled && !loading && disabledHint && (
          <div
            className={cn(
              "text-[11px] leading-tight mt-0.5 transition-colors",
              flash ? "text-amber-300 font-semibold opacity-100" : "opacity-85",
            )}
            data-testid="cta-block-hint"
          >
            {disabledHint}
          </div>
        )}
      </div>
      <Button
        onClick={onClick}
        disabled={loading || (disabled && !blocked)}
        aria-disabled={disabled || undefined}
        aria-label={t(isUpdate ? "cart.update" : "common.addToCart")}
        title={blocked ? disabledHint : undefined}
        className={cn(
          "h-12 md:h-12 rounded-full bg-background text-foreground hover:bg-background/90 px-5 md:px-7 font-semibold disabled:opacity-50",
          blocked && "opacity-50 hover:bg-background",
        )}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <span className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            <span>{isUpdate ? t("cart.update") : t("cart.order", { defaultValue: "Order" })}</span>
          </span>
        )}
      </Button>
    </div>
  );
}
