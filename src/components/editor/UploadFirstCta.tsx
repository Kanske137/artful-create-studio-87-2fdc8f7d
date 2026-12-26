// Steg 1-CTA: stor "Ladda upp ditt foto"-knapp OVANPÅ förhandsvisningen tills
// kunden laddat upp något. Bakgrund (tratt-data 2026-08-02): bara 21 % av
// editoröppningarna ledde till en uppladdning, men ALLA som väl öppnade
// fotoväljaren laddade upp — flaskhalsen är att hitta dit, särskilt på mobil
// (59 % av sessionerna). Panelfliken räcker alltså inte som enda ingång.
//
// Beteende:
//  - Singelfoto (photo-lager eller aiPhoto utan multiface): öppnar fil-
//    väljaren DIREKT (ett tryck), och öppnar sedan rätt panelflik. AI-bilden
//    skapas direkt (lib/auto-create).
//  - Multiface (par/grupp): öppnar Förvandling-fliken där varje slot har sin
//    egen uppladdningsruta (flera filer behövs — ingen enskild direktväljare).
//  - Döljs permanent så fort NÅGOT foto/porträtt/resultat finns i sessionen.
//  - Ligger i ÖVERKANTEN av tavlan (4 dec 2026). I botten hamnade knappen
//    nedanför skärmkanten: editorn börjar ~585 px ned på produktsidan och
//    tavlan är ~820 px hög på dator, så kunden såg den först efter att ha
//    scrollat förbi hela tavlan. Nu syns den så fort tavlans topp syns.
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Upload } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import { useResultActionsStore } from "@/stores/resultActionsStore";
import { track } from "@/lib/analytics";
import { queueAutoCreate } from "@/lib/auto-create";
import type { TemplateLayer } from "@/lib/template-schema";
import { StartButton } from "./StartButton";

type AiPhotoLayer = Extract<TemplateLayer, { type: "aiPhoto" }>;
type PhotoLayer = Extract<TemplateLayer, { type: "photo" }>;

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic";

export function UploadFirstCta() {
  const { t } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const photoSources = useEditorStore((s) => s.photoSources);
  const aiPhotoSources = useEditorStore((s) => s.aiPhotoSources);
  const aiPhotoResults = useEditorStore((s) => s.aiPhotoResults);
  const multiFacePortraits = useEditorStore((s) => s.multiFacePortraits);
  // Löpartavlor: kunden börjar med att välja lopp, fotot är ett valfritt tillägg.
  const isRaceTemplate = useEditorStore((s) => !!s.productOptions?.raceOptions?.enabled);
  const setAiPhotoSource = useEditorStore((s) => s.setAiPhotoSource);
  const setPhotoSourceFor = useEditorStore((s) => s.setPhotoSourceFor);
  const openSection = useResultActionsStore((s) => s.openSection);
  const inputRef = useRef<HTMLInputElement>(null);

  const layers = templateLayers();
  const aiLayer = layers.find((l): l is AiPhotoLayer => l.type === "aiPhoto");
  const photoLayer = layers.find((l): l is PhotoLayer => l.type === "photo");
  if (!aiLayer && !photoLayer) return null; // ren kart/text-produkt — inget foto att kräva
  if (isRaceTemplate) return null;

  const isMulti = (aiLayer?.defaults.multiFaceSwap?.slots?.length ?? 0) >= 2;

  const hasAnyUpload =
    Object.keys(photoSources).length > 0 ||
    Object.keys(aiPhotoSources).length > 0 ||
    Object.values(aiPhotoResults).some(Boolean) ||
    Object.values(multiFacePortraits).some(
      (slots) => slots && Object.keys(slots).length > 0,
    );
  if (hasAnyUpload) return null;

  const targetSection = aiLayer ? "forvandling" : "bild";

  const onClick = () => {
    track("photo_picker_opened", { source: "preview_cta" });
    if (isMulti) {
      openSection(targetSection);
      return;
    }
    inputRef.current?.click();
  };

  const onFile = (file: File | null) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (aiLayer && !isMulti) {
      queueAutoCreate(file);
      setAiPhotoSource(aiLayer.id, file, url);
    } else if (photoLayer) setPhotoSourceFor(photoLayer.id, file, url);
    // Öppna panelfliken: där skapas AI-bilden, eller justeras fotot.
    openSection(targetSection);
  };

  return (
    <StartButton
      icon={<Upload className="h-4 w-4" />}
      title={isMulti ? t("editor.uploadFirstCtaMulti") : t("editor.uploadFirstCta")}
      hint={t("editor.uploadFirstHint")}
      onClick={onClick}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          onFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
    </StartButton>
  );
}
