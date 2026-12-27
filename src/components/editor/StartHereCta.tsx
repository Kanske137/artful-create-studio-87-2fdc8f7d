// Startknappen på mallar utan foto: karta (välj plats), stjärnhimmel (välj datum
// och plats) och lopptavla (välj lopp). Den öppnar rätt flik, ställer markören i
// första fältet och försvinner när kunden har valt något eget.
import { useTranslation } from "react-i18next";
import { MapPin, Route, Star } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import { useRaceStore } from "@/stores/raceStore";
import { useResultActionsStore } from "@/stores/resultActionsStore";
import { track } from "@/lib/analytics";
import { startKindFor, titleAtTop } from "@/lib/start-here";
import { StartButton } from "./StartButton";

const TARGET = {
  map: { section: "karta", icon: MapPin, key: "startMap" },
  starmap: { section: "stjarnhimmel", icon: Star, key: "startStarmap" },
  race: { section: "lopp", icon: Route, key: "startRace" },
} as const;

export function StartHereCta() {
  const { t } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const layerValues = useEditorStore((s) => s.layerValues);
  const confirmed = useEditorStore((s) => s.confirmedExamples);
  const raceEnabled = useEditorStore((s) => !!s.productOptions?.raceOptions?.enabled);
  useEditorStore((s) => s.layoutId);
  useEditorStore((s) => s.orientation);
  const raceChosen = useRaceStore((s) => !!s.route && !s.autoSelected);
  const openSection = useResultActionsStore((s) => s.openSection);

  const layers = templateLayers();
  const kind = startKindFor(layers, layerValues, { enabled: raceEnabled, chosen: raceChosen });
  // Den som bor på exempelorten har bekräftat att den stämmer.
  if (!kind || confirmed.design) return null;
  const { section, icon: Icon, key } = TARGET[kind];

  return (
    <StartButton
      icon={<Icon className="h-4 w-4" />}
      title={t(`editor.${key}`)}
      hint={t(`editor.${key}Hint`)}
      low={kind === "race" || titleAtTop(layers)}
      onClick={() => {
        track("start_here", { kind });
        openSection(section);
        // Lådan (mobil) eller fliken (dator) hinner öppnas först.
        window.setTimeout(() => document.querySelector<HTMLElement>(`[data-start-field="${kind}"]`)?.focus(), 350);
      }}
    />
  );
}
