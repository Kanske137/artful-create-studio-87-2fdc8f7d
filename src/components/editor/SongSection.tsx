// Låttavlans kundpanel ("Låt"): sök låt i katalogen (eller ange den själv),
// välj läge (ljudvåg/låttext), justera titel/artist på tavlan och granska
// låttexten. Låten bor i songStore; textlagren med defaults.songField hålls i
// synk av useSongTextSync (lib/song/editor-actions, körs från EditorPage).
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AudioWaveform, Disc3, Loader2, Music, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { normalizeTimeInput } from "@/lib/race/format";
import { useEditorStore } from "@/stores/editorStore";
import { useShopContextStore } from "@/stores/shopContextStore";
import { songDisplayTitle, useSongStore } from "@/stores/songStore";
import { loadLyricsForCurrentSong, switchSongMode } from "@/lib/song/editor-actions";
import { searchSongs } from "@/lib/song/api";
import { formatSongDuration, parseSongDuration } from "@/lib/song/lyrics";
import { layoutIdsForMode, songModeOfLayout } from "@/lib/song/products";
import { SONG_ACCENTS, SONG_BACKGROUNDS } from "@/lib/song/colors";
import type { SongHit, SongMode } from "@/lib/song/types";
import type { TemplateLayer } from "@/lib/template-schema";

const SEARCH_DEBOUNCE_MS = 350;
const MAX_RESULTS = 8;

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{children}</h3>;
}

function SongCover({ url, className }: { url?: string; className?: string }) {
  return (
    <div className={cn("shrink-0 rounded-md bg-muted overflow-hidden flex items-center justify-center", className)}>
      {url ? (
        <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" />
      ) : (
        <Music className="h-4 w-4 text-muted-foreground" />
      )}
    </div>
  );
}

function SongSearch({ onPicked }: { onPicked: () => void }) {
  const { t } = useTranslation();
  const country = useShopContextStore((s) => s.country);
  const setSong = useSongStore((s) => s.setSong);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SongHit[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const reqId = useRef(0);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      reqId.current++;
      setHits([]);
      setStatus("idle");
      return;
    }
    const id = ++reqId.current;
    setStatus("loading");
    const timer = setTimeout(() => {
      searchSongs(q, country)
        .then((res) => {
          if (id !== reqId.current) return;
          setHits(res.slice(0, MAX_RESULTS));
          setStatus("done");
        })
        .catch((err) => {
          if (id !== reqId.current) return;
          console.warn("[song] search failed", err);
          setHits([]);
          setStatus("error");
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, country]);

  const pick = (hit: SongHit) => {
    setSong(hit);
    void loadLyricsForCurrentSong();
    setQuery("");
    onPicked();
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("song.searchPlaceholder")}
          aria-label={t("song.searchPlaceholder")}
          className="pl-9"
          autoComplete="off"
          enterKeyHint="search"
        />
        {status === "loading" && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>
      {status === "error" && <p className="text-[12px] text-destructive">{t("song.searchError")}</p>}
      {status === "done" && hits.length === 0 && (
        <p className="text-[12px] text-muted-foreground">{t("song.noResults")}</p>
      )}
      {hits.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
          {hits.map((h) => (
            <li key={`${h.source}:${h.id}`}>
              <button
                type="button"
                onClick={() => pick(h)}
                className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-muted/60 transition"
              >
                <SongCover url={h.artworkUrl} className="h-10 w-10" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium truncate">{songDisplayTitle(h)}</span>
                  <span className="block text-[11px] text-muted-foreground truncate">
                    {[h.artist, h.year, formatSongDuration(h.durationSec)].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ManualSongForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const prev = useSongStore((s) => s.song);
  const setManual = useSongStore((s) => s.setManual);
  const [title, setTitle] = useState(prev?.source === "manual" ? prev.title : "");
  const [artist, setArtist] = useState(prev?.source === "manual" ? prev.artist : "");
  const [length, setLength] = useState(prev?.source === "manual" ? formatSongDuration(prev.durationSec) : "");
  const lengthInvalid = length.trim() !== "" && parseSongDuration(length) === null;

  const save = () => {
    if (!title.trim() || lengthInvalid) return;
    setManual({ title: title.trim(), artist: artist.trim(), durationSec: parseSongDuration(length) });
    if (artist.trim() && !useSongStore.getState().lyricsEdited) void loadLyricsForCurrentSong();
    onDone();
  };

  return (
    <div className="space-y-3 rounded-xl border border-border p-3">
      <div className="space-y-1.5">
        <Label htmlFor="song-manual-title" className="text-[12px]">{t("song.manualTitle")}</Label>
        <Input id="song-manual-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="song-manual-artist" className="text-[12px]">{t("song.manualArtist")}</Label>
        <Input id="song-manual-artist" value={artist} onChange={(e) => setArtist(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="song-manual-length" className="text-[12px]">{t("song.manualLength")}</Label>
        <Input
          id="song-manual-length"
          value={length}
          onChange={(e) => setLength(normalizeTimeInput(e.target.value))}
          placeholder="3:45"
          inputMode="decimal"
          aria-invalid={lengthInvalid}
        />
        {lengthInvalid && <p className="text-[11px] text-destructive">{t("song.manualLengthInvalid")}</p>}
      </div>
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={save} disabled={!title.trim() || lengthInvalid}>
          {t("song.manualSave")}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          {t("song.cancel")}
        </Button>
      </div>
    </div>
  );
}

function ModeToggle() {
  const { t } = useTranslation();
  const template = useEditorStore((s) => s.template);
  const productType = useEditorStore((s) => s.config?.product_type);
  const layoutId = useEditorStore((s) => s.layoutId);
  const storeMode = useSongStore((s) => s.mode);
  if (!template) return null;
  const mode = songModeOfLayout(template, productType, layoutId) ?? storeMode;
  const available = (["wave", "lyrics"] as SongMode[]).filter(
    (m) => layoutIdsForMode(template, productType, m).length > 0,
  );
  if (available.length < 2) return null;
  const options: Array<{ id: SongMode; label: string; icon: typeof Music }> = [
    { id: "wave", label: t("song.modeWave"), icon: AudioWaveform },
    { id: "lyrics", label: t("song.modeLyrics"), icon: Disc3 },
  ];
  return (
    <div className="space-y-2">
      <SectionHeading>{t("song.modeHeading")}</SectionHeading>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("song.modeHeading")}>
        {options.map((o) => {
          const active = mode === o.id;
          const Icon = o.icon;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => switchSongMode(o.id)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[13px] font-medium transition",
                active ? "ring-2 ring-primary border-transparent bg-background" : "border-border hover:border-foreground/30",
              )}
            >
              <Icon className="h-4 w-4" /> {o.label}
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-muted-foreground">{t("song.modeHint")}</p>
    </div>
  );
}

function SongLabels({ layers }: { layers: TemplateLayer[] }) {
  const { t } = useTranslation();
  const song = useSongStore((s) => s.song);
  const labelTitle = useSongStore((s) => s.labelTitle);
  const labelArtist = useSongStore((s) => s.labelArtist);
  const setLabel = useSongStore((s) => s.setLabel);
  if (!song) return null;
  const fields = new Set(
    layers.flatMap((l) => (l.type === "text" && l.defaults.songField ? [l.defaults.songField] : [])),
  );
  if (!fields.has("title") && !fields.has("artist")) return null;
  return (
    <div className="space-y-3">
      <SectionHeading>{t("song.labelsHeading")}</SectionHeading>
      {fields.has("title") && (
        <div className="space-y-1.5">
          <Label htmlFor="song-label-title" className="text-[12px]">{t("song.labelTitle")}</Label>
          <Input
            id="song-label-title"
            value={labelTitle ?? songDisplayTitle(song)}
            onChange={(e) => setLabel("title", e.target.value)}
          />
        </div>
      )}
      {fields.has("artist") && (
        <div className="space-y-1.5">
          <Label htmlFor="song-label-artist" className="text-[12px]">{t("song.labelArtist")}</Label>
          <Input
            id="song-label-artist"
            value={labelArtist ?? song.artist}
            onChange={(e) => setLabel("artist", e.target.value)}
          />
        </div>
      )}
      {(labelTitle !== null || labelArtist !== null) && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-[11px]"
          onClick={() => {
            setLabel("title", null);
            setLabel("artist", null);
          }}
        >
          <RotateCcw className="h-3 w-3 mr-1" /> {t("song.labelsReset")}
        </Button>
      )}
    </div>
  );
}

function LyricsEditor() {
  const { t } = useTranslation();
  const song = useSongStore((s) => s.song);
  const lyrics = useSongStore((s) => s.lyrics);
  const status = useSongStore((s) => s.lyricsStatus);
  const setLyrics = useSongStore((s) => s.setLyrics);
  const confirmed = useSongStore((s) => s.lyricsConfirmed);
  const setConfirmed = useSongStore((s) => s.setLyricsConfirmed);
  const canRefetch = !!song && !!song.title.trim() && !!song.artist.trim();

  const refetch = () => {
    // Kunden ber uttryckligen om låtens text ⇒ den får skriva över egna ändringar.
    useSongStore.setState({ lyricsEdited: false });
    void loadLyricsForCurrentSong();
  };

  return (
    <div className="space-y-2">
      <SectionHeading>{t("song.lyricsHeading")}</SectionHeading>
      {status === "loading" && (
        <p className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t("song.lyricsLoading")}
        </p>
      )}
      {status === "missing" && <p className="text-[12px] text-muted-foreground">{t("song.lyricsMissing")}</p>}
      {status === "error" && <p className="text-[12px] text-destructive">{t("song.lyricsError")}</p>}
      <Textarea
        value={lyrics}
        onChange={(e) => setLyrics(e.target.value)}
        placeholder={t("song.lyricsPlaceholder")}
        aria-label={t("song.lyricsHeading")}
        rows={8}
        className="text-[13px] leading-relaxed"
      />
      <p className="text-[11px] text-muted-foreground">{t("song.lyricsReview")}</p>
      {lyrics.trim() && (
        <label className="flex items-start gap-2 rounded-lg border border-border p-2.5 cursor-pointer">
          <Checkbox
            checked={confirmed}
            onCheckedChange={(v) => setConfirmed(v === true)}
            className="mt-0.5"
            aria-label={t("song.lyricsConfirm")}
          />
          <span className="text-[12px] leading-snug">{t("song.lyricsConfirm")}</span>
        </label>
      )}
      {canRefetch && status !== "loading" && (
        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={refetch}>
          <RotateCcw className="h-3 w-3 mr-1" /> {t("song.lyricsRefetch")}
        </Button>
      )}
    </div>
  );
}


function Swatch({
  color,
  selected,
  label,
  onClick,
}: {
  color: string;
  selected: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={selected}
      className={cn(
        "h-8 w-8 rounded-full transition border",
        selected ? "ring-2 ring-primary ring-offset-2 ring-offset-card border-transparent" : "border-border",
      )}
      style={{ background: color }}
    />
  );
}

function CustomColor({ value, label, onChange }: { value: string; label: string; onChange: (hex: string) => void }) {
  return (
    <label
      className="h-8 w-8 rounded-full border border-dashed border-border flex items-center justify-center cursor-pointer relative overflow-hidden"
      title={label}
    >
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 opacity-0 cursor-pointer"
        aria-label={label}
      />
      <span className="text-[10px] text-muted-foreground">+</span>
    </label>
  );
}

/** Bakgrund och motivfärg. Texterna hålls läsbara automatiskt (useSongColorSync). */
function SongColors({ layers }: { layers: TemplateLayer[] }) {
  const { t } = useTranslation();
  const accent = useSongStore((s) => s.accent);
  const background = useSongStore((s) => s.background);
  const setAccent = useSongStore((s) => s.setAccent);
  const setBackground = useSongStore((s) => s.setBackground);
  const posterBgColor = useEditorStore((s) => s.posterBgColor);
  const templateColors = useEditorStore((s) => s.template?.productOptions.songOptions?.colors ?? []);
  const accents = templateColors.length > 0 ? templateColors : [...SONG_ACCENTS];

  const lyricsLayer = layers.find((l) => l.type === "lyrics");
  const accentLabel = lyricsLayer
    ? lyricsLayer.type === "lyrics" && lyricsLayer.defaults.style === "spiral"
      ? t("song.colorDisc")
      : t("song.colorText")
    : t("song.colorWave");
  const bg = (background ?? posterBgColor).toLowerCase();

  return (
    <div className="space-y-4">
      <SectionHeading>{t("song.colorsHeading")}</SectionHeading>
      <div className="space-y-2">
        <Label className="text-[12px]">{t("song.background")}</Label>
        <div className="flex flex-wrap gap-2 items-center">
          {SONG_BACKGROUNDS.map((c) => (
            <Swatch
              key={c}
              color={c}
              label={c}
              selected={bg === c.toLowerCase()}
              onClick={() => setBackground(c)}
            />
          ))}
          <CustomColor value={background ?? posterBgColor} label={t("song.colorCustom")} onChange={setBackground} />
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-[12px]">{accentLabel}</Label>
        <div className="flex flex-wrap gap-2 items-center">
          <button
            type="button"
            onClick={() => setAccent(null)}
            aria-pressed={accent === null}
            className={cn(
              "h-8 px-3 rounded-full border text-[11px] transition",
              accent === null ? "ring-2 ring-primary ring-offset-2 ring-offset-card border-transparent" : "border-border",
            )}
          >
            {t("song.colorDefault")}
          </button>
          {accents.map((c) => (
            <Swatch
              key={c}
              color={c}
              label={c}
              selected={accent?.toLowerCase() === c.toLowerCase()}
              onClick={() => setAccent(c)}
            />
          ))}
          <CustomColor value={accent ?? "#1E1E1E"} label={t("song.colorCustom")} onChange={setAccent} />
        </div>
      </div>
    </div>
  );
}

export function SongSection() {
  const { t } = useTranslation();
  const song = useSongStore((s) => s.song);
  const template = useEditorStore((s) => s.template);
  const productType = useEditorStore((s) => s.config?.product_type);
  const layoutId = useEditorStore((s) => s.layoutId);
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const storeMode = useSongStore((s) => s.mode);
  const [view, setView] = useState<"search" | "manual" | "chosen">(song ? "chosen" : "search");

  useEffect(() => {
    if (!song && view === "chosen") setView("search");
  }, [song, view]);

  const mode = template ? songModeOfLayout(template, productType, layoutId) ?? storeMode : storeMode;
  const layers = templateLayers();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <SectionHeading>{t("song.heading")}</SectionHeading>
        {view === "chosen" && song ? (
          <div className="flex items-center gap-3 rounded-xl border border-border p-3">
            <SongCover url={song.artworkUrl} className="h-12 w-12" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium truncate">{songDisplayTitle(song)}</p>
              <p className="text-[11px] text-muted-foreground truncate">
                {[song.artist, formatSongDuration(song.durationSec)].filter(Boolean).join(" · ")}
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => setView("search")}>
              {t("song.change")}
            </Button>
          </div>
        ) : view === "manual" ? (
          <ManualSongForm onDone={() => setView(useSongStore.getState().song ? "chosen" : "search")} />
        ) : (
          <>
            <SongSearch onPicked={() => setView("chosen")} />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setView("manual")}
                className="text-[12px] underline underline-offset-2 text-muted-foreground hover:text-foreground"
              >
                {t("song.manualLink")}
              </button>
              {song && (
                <button
                  type="button"
                  onClick={() => setView("chosen")}
                  className="text-[12px] underline underline-offset-2 text-muted-foreground hover:text-foreground"
                >
                  {t("song.cancel")}
                </button>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">{t("song.searchHint")}</p>
          </>
        )}
      </div>

      <ModeToggle />
      <SongColors layers={layers} />
      <SongLabels layers={layers} />
      {mode === "lyrics" && <LyricsEditor />}
    </div>
  );
}
