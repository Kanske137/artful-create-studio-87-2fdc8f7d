// "Vad ska det stå på tavlan?" – visas när kunden trycker på Beställ och bara
// mallens exempeltexter eller himlens datum återstår (lib/order-sheet). Kunden
// skriver sina rader och tavlan läggs i varukorgen i samma steg.
//
// Rutan ligger högt upp i den del av editorn som syns i kundens fönster
// (SHOP_VIEWPORT från temat), så att telefonens tangentbord inte täcker fälten.
import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useTranslation } from "react-i18next";
import { ShoppingCart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useParentViewport } from "@/hooks/useParentViewport";
import { missingDates, type OrderSheet, type OrderSheetAnswers } from "@/lib/order-sheet";
import { cn } from "@/lib/utils";

interface Props {
  /** Det som ska fyllas i. Läses när rutan öppnas och ligger kvar medan den är öppen. */
  sheet: OrderSheet | null;
  open: boolean;
  price: string;
  maxChars: number;
  onSubmit: (answers: OrderSheetAnswers) => void;
  onClose: () => void;
  /** Stjärnhimmel: byt plats eller klockslag i sin egen flik. */
  onEditSky: () => void;
}

const EMPTY: OrderSheetAnswers = { texts: {}, dates: {} };

/** Höjden på butikens fasta sidhuvud (temat), som täcker överkanten av det synliga. */
const SHOP_HEADER = 92;

export function OrderSheetDialog({ sheet, open, price, maxChars, onSubmit, onClose, onEditSky }: Props) {
  const { t } = useTranslation();
  const { visibleTop, visibleHeight } = useParentViewport();
  const [shown, setShown] = useState<OrderSheet | null>(null);
  const [answers, setAnswers] = useState<OrderSheetAnswers>(EMPTY);
  const [missing, setMissing] = useState<string[]>([]);
  const cardRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setShown(sheet);
    setAnswers(EMPTY);
    setMissing([]);
    // Frågorna är de som gällde när kunden tryckte på Beställ.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Följ med när kunden rullar sidan, men stå stilla medan hon skriver:
  // tangentbordet flyttar fönstret och rutan skulle hoppa.
  const active = typeof document === "undefined" ? null : document.activeElement;
  const typing = !!active && active.tagName !== "BUTTON" && !!cardRef.current?.contains(active) && active !== cardRef.current;
  // Har kunden rullat förbi editorns överkant ligger butikens fasta sidhuvud över
  // den översta delen av det som syns. Då börjar rutan under det.
  const gap = visibleTop > 0 ? SHOP_HEADER + 12 : Math.min(56, visibleHeight * 0.08);
  const top = typing && topRef.current !== null ? topRef.current : Math.round(visibleTop + gap);
  topRef.current = open ? top : null;

  if (!shown) return null;

  const filled = shown.texts.filter((x) => (answers.texts[x.layerId] ?? "").trim()).length;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const miss = missingDates(shown, answers);
    if (miss.length > 0) {
      setMissing(miss);
      cardRef.current?.querySelector<HTMLInputElement>(`#order-${CSS.escape(miss[0]!)}`)?.focus();
      return;
    }
    onSubmit(answers);
  };
  const setText = (id: string, v: string) => setAnswers((a) => ({ ...a, texts: { ...a.texts, [id]: v } }));
  const setDate = (id: string, v: string) => {
    setAnswers((a) => ({ ...a, dates: { ...a.dates, [id]: v } }));
    setMissing((m) => m.filter((x) => x !== id));
  };
  const onlyDate = shown.texts.length === 0;
  // Enter (telefonens "nästa") går till nästa fält. Först i det sista läggs tavlan i varukorgen.
  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement)) return;
    const fields = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("input, textarea"));
    const next = fields[fields.indexOf(e.target) + 1];
    if (!next) return;
    e.preventDefault();
    next.focus();
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/60 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          ref={cardRef}
          data-testid="order-sheet"
          aria-describedby="order-sheet-body"
          onPointerDownOutside={(e) => e.preventDefault()}
          className="fixed inset-x-3 z-[71] mx-auto max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-background p-5 shadow-xl focus:outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4"
          style={{ top, maxHeight: visibleHeight > 0 ? Math.max(260, Math.round(visibleHeight - gap - 16)) : undefined }}
        >
          <div className="flex items-start justify-between gap-3">
            <DialogPrimitive.Title className="font-serif-display text-2xl font-semibold leading-tight">
              {t(onlyDate ? "orderSheet.titleDate" : "orderSheet.title")}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close className="-mr-2 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-accent" aria-label={t("common.close")}>
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>
          <p id="order-sheet-body" className="mt-1 text-sm leading-snug text-muted-foreground">
            {t(onlyDate ? "orderSheet.bodyDate" : "orderSheet.body")}
          </p>
          <form onSubmit={submit} onKeyDown={onKeyDown} className="mt-4 space-y-3.5" noValidate>
            {shown.dates.map((d) => {
              const bad = missing.includes(d.layerId);
              return (
                <div key={d.layerId} className="space-y-1.5">
                  <Label htmlFor={`order-${d.layerId}`} className="text-xs font-medium">
                    {shown.dates.length > 1 ? d.label : t("orderSheet.date")}
                  </Label>
                  <Input
                    id={`order-${d.layerId}`}
                    type="date"
                    value={answers.dates[d.layerId] ?? ""}
                    onChange={(e) => setDate(d.layerId, e.target.value)}
                    min="1900-01-01"
                    max="2099-12-31"
                    aria-invalid={bad || undefined}
                    className={cn("h-11 rounded-xl text-base", bad && "border-destructive ring-1 ring-destructive")}
                  />
                  {bad && <p className="text-xs text-destructive">{t("orderSheet.dateMissing")}</p>}
                  {d.place && (
                    <p className="text-xs text-muted-foreground">
                      {t("orderSheet.sky", { place: d.place, time: d.time })}{" "}
                      <button type="button" onClick={onEditSky} className="font-medium text-foreground underline underline-offset-2">
                        {t("orderSheet.skyEdit")}
                      </button>
                    </p>
                  )}
                </div>
              );
            })}
            {shown.texts.map((x) => {
              const common = {
                id: `order-${x.layerId}`,
                value: answers.texts[x.layerId] ?? "",
                placeholder: t("orderSheet.example", { text: x.example.replace(/\s*\n\s*/g, " · ") }),
                maxLength: Math.max(maxChars, x.example.length),
                autoComplete: "off",
              };
              return (
                <div key={x.layerId} className="space-y-1.5">
                  <Label htmlFor={common.id} className="text-xs font-medium">
                    {x.label}
                  </Label>
                  {x.multiline ? (
                    <Textarea {...common} rows={2} onChange={(e) => setText(x.layerId, e.target.value)} className="rounded-xl text-base" />
                  ) : (
                    <Input {...common} onChange={(e) => setText(x.layerId, e.target.value)} enterKeyHint="next" className="h-11 rounded-xl text-base" />
                  )}
                </div>
              );
            })}
            {/* Långa språk och höga priser får gå ner på en andra rad i stället för att rinna ut ur knappen. */}
            <Button type="submit" className="h-auto min-h-12 w-full gap-2 whitespace-normal rounded-3xl px-4 py-2 text-base font-semibold leading-tight">
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span className="text-balance">
                {t(!onlyDate && filled === 0 ? "orderSheet.submitNoText" : "orderSheet.submit")}{" "}
                <span className="whitespace-nowrap font-normal opacity-80">· {price}</span>
              </span>
            </Button>
            <button type="button" onClick={onClose} className="block w-full py-1 text-center text-sm font-medium text-muted-foreground underline-offset-4 hover:underline">
              {t("orderSheet.keepDesigning")}
            </button>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
