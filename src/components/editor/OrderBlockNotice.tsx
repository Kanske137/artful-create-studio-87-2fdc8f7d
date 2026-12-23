// "Innan du kan beställa": visas överst i panelen efter att kunden tryckt på
// den gråa beställ-knappen. Säger vad som saknas och listar exakt vilka fält
// som behöver ändras; ett tryck på ett fält öppnar rätt flik och markerar det.
// Rutan försvinner av sig själv när spärren är löst.
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, X } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import { useOrderBlockStore } from "@/stores/orderBlockStore";
import { useResultActionsStore } from "@/stores/resultActionsStore";
import { useRaceStore } from "@/stores/raceStore";
import { useSongStore } from "@/stores/songStore";
import { useBirthStore } from "@/stores/birthStore";
import { track } from "@/lib/analytics";
import {
  canConfirmOrderBlock,
  highlightOrderBlockTargets,
  orderBlockHintKey,
  orderBlockListKey,
  type OrderBlockTarget,
} from "@/lib/order-block";

const MAX_LISTED = 8;

export function OrderBlockNotice() {
  const { t } = useTranslation();
  const notice = useOrderBlockStore((s) => s.notice);
  const nonce = useOrderBlockStore((s) => s.nonce);
  const clear = useOrderBlockStore((s) => s.clear);
  const openSection = useResultActionsStore((s) => s.openSection);
  // Räkna om spärren när kunden ändrar något, så rutan försvinner direkt.
  useEditorStore((s) => s.layerValues);
  useEditorStore((s) => s.photoSources);
  useEditorStore((s) => s.aiPhotoResults);
  useEditorStore((s) => s.hiddenLayerIds);
  useEditorStore((s) => s.layerTransforms);
  useEditorStore((s) => s.posterBgColor);
  useRaceStore((s) => s.route);
  useRaceStore((s) => s.autoSelected);
  useSongStore((s) => s.song);
  useSongStore((s) => s.lyrics);
  useSongStore((s) => s.lyricsConfirmed);
  useBirthStore((s) => s.children);
  useBirthStore((s) => s.placement);
  useEditorStore((s) => s.size);
  useEditorStore((s) => s.confirmedExamples);
  const confirmExamples = useEditorStore((s) => s.confirmExamples);
  const current = useEditorStore((s) => s.orderBlockDetails)();
  const stillBlocked = !!notice && !!current;

  useEffect(() => {
    if (notice && !current) clear();
  }, [notice, current, clear]);

  // Markera fälten i den öppnade fliken vid varje tryck på knappen.
  useEffect(() => {
    if (!notice || !current) return;
    const ids = current.targets.filter((x) => x.section === current.section).map((x) => x.layerId);
    highlightOrderBlockTargets(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  if (!stillBlocked) return null;

  const details = current!;
  const listKey = orderBlockListKey(details.reason);
  const listed = details.targets.slice(0, MAX_LISTED);
  const more = details.targets.length - listed.length;

  // Två fält med samma namn (två stjärnhimlar) får ett nummer.
  const labelOf = (x: OrderBlockTarget) => (x.labelKey ? t(x.labelKey) : x.label);
  const labels = details.targets.map(labelOf);
  const numbered = (i: number) =>
    labels.filter((l) => l === labels[i]).length > 1
      ? `${labels[i]} ${labels.slice(0, i + 1).filter((l) => l === labels[i]).length}`
      : labels[i];

  const goTo = (target: OrderBlockTarget) => {
    openSection(target.section);
    highlightOrderBlockTargets([target.layerId]);
  };
  // En hund kan heta Bella: kunden kan svara att exemplen stämmer.
  const confirm = () => {
    track("order_examples_confirmed", { reason: details.reason, fields: details.targets.length });
    confirmExamples();
  };

  return (
    <div
      role="alert"
      className="relative rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
      data-testid="order-block-notice"
    >
      <button
        type="button"
        onClick={clear}
        aria-label={t("common.close", { defaultValue: "Stäng" })}
        className="absolute right-2 top-2 rounded-md p-1 text-amber-900/70 hover:bg-amber-100"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-start gap-2 pr-6">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
        <div className="space-y-2 min-w-0">
          <p className="font-semibold leading-snug">{t("cartAdd.blockedTitle")}</p>
          <p className="leading-snug">{t(orderBlockHintKey(details.reason))}</p>
          {listKey && listed.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-amber-900/80">{t(listKey)}</p>
              <ul className="flex flex-wrap gap-1.5">
                {listed.map((x, i) => (
                  <li key={x.layerId}>
                    <button
                      type="button"
                      onClick={() => goTo(x)}
                      className="rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-xs font-medium text-amber-950 hover:bg-amber-100"
                    >
                      {numbered(i)}
                    </button>
                  </li>
                ))}
                {more > 0 && (
                  <li className="px-1 py-0.5 text-xs text-amber-900/70">{t("cartAdd.listMore", { count: more })}</li>
                )}
              </ul>
            </div>
          )}
          {canConfirmOrderBlock(details) && (
            <button
              type="button"
              onClick={confirm}
              data-testid="order-block-confirm"
              className="text-left text-xs font-medium underline underline-offset-2 hover:no-underline"
            >
              {t("cartAdd.confirmExamples")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
