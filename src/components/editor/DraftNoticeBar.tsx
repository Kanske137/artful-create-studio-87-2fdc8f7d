// Raden överst i editorn: "Fortsätt där du slutade?" när det finns en påbörjad
// tavla, och "Din påbörjade tavla är kvar" när den redan har öppnats.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { History, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DraftNotice } from "@/hooks/useDesignDraft";
import { savedWhen } from "@/lib/saved-when";

interface Props {
  notice: DraftNotice;
  onResume: () => void;
  onStartOver: () => void;
  onDismiss: () => void;
}

export function DraftNoticeBar({ notice, onResume, onStartOver, onDismiss }: Props) {
  const { t, i18n } = useTranslation();
  const [thumb, setThumb] = useState<string | null>(null);
  useEffect(() => {
    if (!notice.photo) return setThumb(null);
    const url = URL.createObjectURL(notice.photo);
    setThumb(url);
    return () => URL.revokeObjectURL(url);
  }, [notice.photo]);

  if (notice.mode === "resumed") {
    return (
      <div role="status" className="flex items-center gap-2 border-b border-border bg-card px-4 py-2 text-sm">
        <span className="min-w-0 flex-1">{t("draft.resumed")}</span>
        <button type="button" onClick={onStartOver} className="shrink-0 rounded-full px-3 py-1.5 text-sm font-medium underline underline-offset-4 hover:bg-muted">
          {t("draft.startOver")}
        </button>
        <button type="button" onClick={onDismiss} aria-label={t("common.close")} className="shrink-0 rounded-full p-2 hover:bg-muted">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-card px-4 py-3">
      {thumb ? (
        <img src={thumb} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
      ) : (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-muted">
          <History className="h-5 w-5" />
        </span>
      )}
      <div className="min-w-0 flex-1 basis-44">
        <p className="text-sm font-semibold">{t("draft.title")}</p>
        <p className="text-xs text-muted-foreground">{t("draft.when", { when: savedWhen(notice.savedAt, i18n.language) })}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button type="button" size="sm" className="rounded-full px-4" onClick={onResume}>
          {t("draft.resume")}
        </Button>
        <Button type="button" size="sm" variant="ghost" className="rounded-full px-3" onClick={onStartOver}>
          {t("draft.startOver")}
        </Button>
      </div>
    </div>
  );
}
