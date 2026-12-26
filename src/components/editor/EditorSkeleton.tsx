// Startvyn medan mallen läses in. Samma markup och klasser som i index.html
// (där den visas innan koden har laddats), så att bytet inte syns.
import { useTranslation } from "react-i18next";

export function EditorSkeleton() {
  const { t } = useTranslation();
  return (
    <div className="boot" role="status">
      <div className="boot-stage">
        <div className="boot-sheet">
          <p className="boot-text">{t("common.preparing")}</p>
        </div>
      </div>
      <div className="boot-tabs" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
