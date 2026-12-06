// Admin → Fordonstest (2026-12-06): pilot för nya bil- och MC-tavlor. Samma
// fordonsfoto genom flera scenstilar och motorer i ett steg, utan frilägg-
// ning, så att vi kan välja en "flashigare" stil innan kundflödet ändras.
//
// Körningarna går via easel-swap-test (admin, allowlistade modeller) och
// bilderna sparas permanent i ai-references/generated/swaptest/fordon-*.
// Körningarnas index sparas i webbläsaren. Kunderna påverkas inte.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Car, ImagePlus, Loader2, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { uploadAiReferenceImage } from "@/lib/ai-reference-upload";
import {
  SYNTHETIC_VEHICLES,
  VEHICLE_ENGINES,
  VEHICLE_TEST_MAX_SEK,
  VEHICLE_SCENES,
  buildVehicleScenePrompt,
  vehicleEngineInput,
  type VehicleEngine,
  type VehicleKind,
} from "@/lib/vehicle-scenes";
import { toast } from "sonner";

interface TestVehicle {
  id: string;
  label: string;
  kind: VehicleKind;
  url: string;
}

type ItemStatus = "väntar" | "kör" | "klar" | "fel";

interface RunItem {
  key: string;
  vehicleId: string;
  vehicleLabel: string;
  vehicleKind: VehicleKind;
  vehicleUrl: string;
  sceneId: string;
  engine: VehicleEngine;
  status: ItemStatus;
  url?: string;
  error?: string;
  seconds?: number;
}

interface VehicleRun {
  id: string;
  createdAt: string;
  items: RunItem[];
}

const VEHICLES_KEY = "arthena-vehicle-test-vehicles";
const RUNS_KEY = "arthena-vehicle-test-runs";
const DEFAULT_SCENES = ["studio", "neon", "golden", "race"];
const DEFAULT_ENGINES: VehicleEngine[] = ["nbpro", "seedream"];
const POLL_MS = 4000;
const JOB_TIMEOUT_MS = 6 * 60 * 1000;

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* lagringen är bara en bekvämlighet; bilderna finns kvar i ai-references */
  }
}

const sceneLabel = (id: string) => VEHICLE_SCENES.find((s) => s.id === id)?.label ?? id;
const engineMeta = (id: VehicleEngine) => VEHICLE_ENGINES.find((e) => e.id === id)!;
const kindLabel = (k: VehicleKind) => (k === "car" ? "bil" : "MC");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function invokeTest(body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { data, error } = await supabase.functions.invoke("easel-swap-test", { body });
  if (error) throw new Error(error.message);
  const payload = (data ?? {}) as Record<string, unknown>;
  if (typeof payload.error === "string") throw new Error(payload.error);
  return payload;
}

/** Starta en prediction och polla tills bilden är uppladdad i ai-references. */
async function generate(engine: VehicleEngine, photoUrl: string, prompt: string, filename: string) {
  const started = Date.now();
  const start = await invokeTest({
    action: "start",
    model: engineMeta(engine).model,
    input: vehicleEngineInput(engine, photoUrl, prompt),
  });
  const predictionId = String(start.predictionId ?? "");
  if (!predictionId) throw new Error("ingen prediction startades");
  while (Date.now() - started < JOB_TIMEOUT_MS) {
    await sleep(POLL_MS);
    const res = await invokeTest({ action: "fetch", predictionId, filename });
    if (res.status === "succeeded" && typeof res.url === "string") {
      return { url: res.url, seconds: Math.round((Date.now() - started) / 1000) };
    }
    if (res.status === "failed" || res.status === "canceled") {
      throw new Error(String(res.error ?? res.status));
    }
  }
  throw new Error("tog för lång tid");
}

export default function VehicleTestPage() {
  const [vehicles, setVehicles] = useState<TestVehicle[]>(() => load<TestVehicle[]>(VEHICLES_KEY, []));
  const [selectedVehicles, setSelectedVehicles] = useState<Set<string>>(() => new Set(vehicles.map((v) => v.id)));
  const [selectedScenes, setSelectedScenes] = useState<Set<string>>(new Set(DEFAULT_SCENES));
  const [selectedEngines, setSelectedEngines] = useState<Set<VehicleEngine>>(new Set(DEFAULT_ENGINES));
  const [creating, setCreating] = useState(false);
  const [runs, setRuns] = useState<VehicleRun[]>(() => load<VehicleRun[]>(RUNS_KEY, []));
  const [selectedRun, setSelectedRun] = useState<string | null>(() => load<VehicleRun[]>(RUNS_KEY, [])[0]?.id ?? null);
  const [running, setRunning] = useState(false);
  const [uploadKind, setUploadKind] = useState<VehicleKind>("car");

  useEffect(() => save(VEHICLES_KEY, vehicles), [vehicles]);
  useEffect(() => save(RUNS_KEY, runs), [runs]);

  const toggle = <T,>(set: Set<T>, value: T): Set<T> => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  const createSyntheticVehicles = async () => {
    setCreating(true);
    try {
      for (const sv of SYNTHETIC_VEHICLES) {
        if (vehicles.some((v) => v.id === sv.id)) continue;
        try {
          const res = await invokeTest({
            action: "run",
            model: "google/nano-banana-2",
            input: { prompt: sv.prompt, resolution: "1K", aspect_ratio: "4:3", output_format: "jpg" },
            filename: `testfordon-${sv.id}`,
          });
          const url = String(res.url ?? "");
          if (!url) throw new Error("ingen bild");
          setVehicles((cur) => [...cur.filter((v) => v.id !== sv.id), { id: sv.id, label: sv.label, kind: sv.kind, url }]);
          setSelectedVehicles((cur) => new Set(cur).add(sv.id));
        } catch (e) {
          toast.error(`Testfordonet "${sv.label}" kunde inte skapas`, {
            description: e instanceof Error ? e.message : String(e),
          });
        }
      }
    } finally {
      setCreating(false);
    }
  };

  const uploadOwnPhoto = async (file: File) => {
    try {
      const url = await uploadAiReferenceImage(file);
      const id = `egen-${Date.now().toString(36)}`;
      const label = file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Eget foto";
      setVehicles((cur) => [...cur, { id, label, kind: uploadKind, url }]);
      setSelectedVehicles((cur) => new Set(cur).add(id));
    } catch (e) {
      toast.error("Uppladdningen misslyckades", { description: e instanceof Error ? e.message : String(e) });
    }
  };

  const removeVehicle = (id: string) => {
    setVehicles((cur) => cur.filter((v) => v.id !== id));
    setSelectedVehicles((cur) => {
      const next = new Set(cur);
      next.delete(id);
      return next;
    });
  };

  const engines = VEHICLE_ENGINES.map((e) => e.id).filter((id) => selectedEngines.has(id));
  const planned = useMemo(() => {
    const out: Array<{ vehicle: TestVehicle; sceneId: string; engine: VehicleEngine }> = [];
    for (const vehicle of vehicles) {
      if (!selectedVehicles.has(vehicle.id)) continue;
      for (const scene of VEHICLE_SCENES) {
        if (!selectedScenes.has(scene.id) || !scene.kinds.includes(vehicle.kind)) continue;
        for (const engine of engines) out.push({ vehicle, sceneId: scene.id, engine });
      }
    }
    return out;
  }, [vehicles, selectedVehicles, selectedScenes, engines]);
  const estimatedCost = planned.reduce((sum, p) => sum + engineMeta(p.engine).costSek, 0);

  const updateItem = (runId: string, key: string, patch: Partial<RunItem>) =>
    setRuns((cur) =>
      cur.map((r) => (r.id === runId ? { ...r, items: r.items.map((i) => (i.key === key ? { ...i, ...patch } : i)) } : r)),
    );

  const overBudget = estimatedCost > VEHICLE_TEST_MAX_SEK;

  const runTest = async () => {
    if (planned.length === 0 || overBudget) return;
    const runId = Date.now().toString(36);
    const items: RunItem[] = planned.map((p) => ({
      key: `fordon-${runId}-${p.vehicle.id}-${p.sceneId}-${p.engine}`.slice(0, 80),
      vehicleId: p.vehicle.id,
      vehicleLabel: p.vehicle.label,
      vehicleKind: p.vehicle.kind,
      vehicleUrl: p.vehicle.url,
      sceneId: p.sceneId,
      engine: p.engine,
      status: "väntar",
    }));
    setRuns((cur) => [{ id: runId, createdAt: new Date().toISOString(), items }, ...cur]);
    setSelectedRun(runId);
    setRunning(true);

    // Tre samtidiga jobb: Replicate stryper vid fler, och Nano Banana Pro tar
    // ofta 30–60 s per bild.
    let next = 0;
    const worker = async () => {
      while (next < items.length) {
        const item = items[next++];
        const scene = VEHICLE_SCENES.find((s) => s.id === item.sceneId)!;
        updateItem(runId, item.key, { status: "kör" });
        try {
          const prompt = buildVehicleScenePrompt(item.vehicleKind, scene);
          const res = await generate(item.engine, item.vehicleUrl, prompt, item.key);
          updateItem(runId, item.key, { status: "klar", url: res.url, seconds: res.seconds });
        } catch (e) {
          updateItem(runId, item.key, { status: "fel", error: e instanceof Error ? e.message : String(e) });
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setRunning(false);
    toast.success("Testkörningen är klar");
  };

  const currentRun = runs.find((r) => r.id === selectedRun) ?? runs[0] ?? null;
  const runScenes = currentRun ? VEHICLE_SCENES.filter((s) => currentRun.items.some((i) => i.sceneId === s.id)) : [];
  const runRows = useMemo(() => {
    if (!currentRun) return [];
    const rows: Array<{ vehicleId: string; label: string; kind: VehicleKind; photo: string; engine: VehicleEngine }> = [];
    for (const i of currentRun.items) {
      if (!rows.some((r) => r.vehicleId === i.vehicleId && r.engine === i.engine)) {
        rows.push({ vehicleId: i.vehicleId, label: i.vehicleLabel, kind: i.vehicleKind, photo: i.vehicleUrl, engine: i.engine });
      }
    }
    return rows;
  }, [currentRun]);
  const done = currentRun?.items.filter((i) => i.status === "klar" || i.status === "fel").length ?? 0;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-[1600px] space-y-8">
        <header>
          <Link to="/admin/portratt-test" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
            <ArrowLeft className="h-4 w-4" /> Porträttest
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">Fordonstest: nya stilar för bil och MC</h1>
          <p className="text-sm text-muted-foreground">
            Hela scener runt kundens eget fordon i ett steg, utan frilägg­ning. Bara för admin; kunderna påverkas inte.
          </p>
        </header>

        <section className="space-y-3 rounded-lg border p-4">
          <h2 className="font-semibold">1. Testfordon</h2>
          <p className="text-sm text-muted-foreground">
            Fiktiva fordon skapade med AI, eller egna foton. Vanliga mobilfoton med rörig bakgrund ger det mest
            rättvisa testet.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={createSyntheticVehicles} disabled={creating}>
              {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Car className="mr-2 h-4 w-4" />}
              Skapa {SYNTHETIC_VEHICLES.length} fiktiva testfordon (ca 2 kr)
            </Button>
            <select
              className="rounded-md border px-2 py-1.5 text-sm"
              value={uploadKind}
              onChange={(e) => setUploadKind(e.target.value as VehicleKind)}
              aria-label="Typ av fordon för eget foto"
            >
              <option value="car">Bil</option>
              <option value="mc">MC</option>
            </select>
            <label className="inline-flex cursor-pointer items-center rounded-md border px-3 py-1.5 text-sm hover:bg-muted">
              <ImagePlus className="mr-2 h-4 w-4" />
              Ladda upp eget foto
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadOwnPhoto(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            {vehicles.map((v) => (
              <div key={v.id} className={`w-40 overflow-hidden rounded-md border-2 ${selectedVehicles.has(v.id) ? "border-primary" : "border-transparent opacity-60"}`}>
                <button type="button" className="block w-full text-left" onClick={() => setSelectedVehicles((cur) => toggle(cur, v.id))}>
                  <img src={v.url} alt={v.label} className="h-28 w-40 object-cover" />
                  <div className="px-1 pt-0.5 text-xs">{v.label}</div>
                </button>
                <div className="flex items-center justify-between px-1 pb-0.5 text-[11px] text-muted-foreground">
                  {kindLabel(v.kind)}
                  <button type="button" onClick={() => removeVehicle(v.id)} aria-label={`Ta bort ${v.label}`} className="hover:text-red-700">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {vehicles.length === 0 && <p className="text-sm text-muted-foreground">Inga testfordon ännu.</p>}
          </div>
        </section>

        <section className="space-y-3 rounded-lg border p-4">
          <h2 className="font-semibold">2. Stilar och motorer</h2>
          <div className="flex flex-wrap gap-4 text-sm">
            {VEHICLE_SCENES.map((s) => (
              <label key={s.id} className="inline-flex items-center gap-2" title={buildVehicleScenePrompt(s.kinds[0], s)}>
                <input type="checkbox" checked={selectedScenes.has(s.id)} onChange={() => setSelectedScenes((cur) => toggle(cur, s.id))} />
                {s.label}
                {s.kinds.length === 1 ? ` (bara ${kindLabel(s.kinds[0])})` : ""}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            {VEHICLE_ENGINES.map((e) => (
              <label key={e.id} className="inline-flex items-center gap-2">
                <input type="checkbox" checked={selectedEngines.has(e.id)} onChange={() => setSelectedEngines((cur) => toggle(cur, e.id))} />
                {e.label} (ca {e.costSek.toLocaleString("sv-SE")} kr)
              </label>
            ))}
          </div>
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer">Visa promptarna</summary>
            <div className="mt-2 space-y-3">
              {VEHICLE_SCENES.map((s) => (
                <div key={s.id}>
                  <div className="font-medium text-foreground">{s.label}</div>
                  <pre className="whitespace-pre-wrap font-sans">{buildVehicleScenePrompt(s.kinds[0], s)}</pre>
                </div>
              ))}
            </div>
          </details>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={runTest} disabled={running || planned.length === 0 || overBudget}>
              {running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
              Kör {planned.length} bilder
            </Button>
            <span className="text-sm text-muted-foreground">
              Uppskattad kostnad ca {Math.round(estimatedCost)} kr
              {overBudget
                ? ` – över taket på ${VEHICLE_TEST_MAX_SEK} kr. Välj färre fordon, stilar eller motorer.`
                : ". Låt sidan vara öppen tills körningen är klar."}
            </span>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-semibold">3. Resultat</h2>
            {runs.length > 0 && (
              <select
                className="rounded-md border px-2 py-1 text-sm"
                value={currentRun?.id ?? ""}
                onChange={(e) => setSelectedRun(e.target.value)}
              >
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {new Date(r.createdAt).toLocaleString("sv-SE")} · {r.items.length} bilder
                  </option>
                ))}
              </select>
            )}
            {currentRun && (
              <span className="text-sm text-muted-foreground">
                {done} av {currentRun.items.length} klara
              </span>
            )}
          </div>

          {!currentRun && <p className="text-sm text-muted-foreground">Inga testkörningar ännu.</p>}

          {currentRun && (
            <div className="overflow-x-auto">
              <table className="border-separate border-spacing-2">
                <thead>
                  <tr>
                    <th className="w-36 text-left text-xs font-medium">Foto och motor</th>
                    {runScenes.map((s) => (
                      <th key={s.id} className="w-60 text-left text-xs font-medium">
                        {s.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {runRows.map((row) => (
                    <tr key={`${row.vehicleId}-${row.engine}`}>
                      <td className="align-top">
                        <a href={row.photo} target="_blank" rel="noreferrer">
                          <img src={row.photo} alt={row.label} className="w-36 rounded object-cover" />
                        </a>
                        <div className="mt-1 text-xs font-medium">{row.label}</div>
                        <div className="text-xs text-muted-foreground">{engineMeta(row.engine).label}</div>
                      </td>
                      {runScenes.map((s) => {
                        const item = currentRun.items.find(
                          (i) => i.vehicleId === row.vehicleId && i.engine === row.engine && i.sceneId === s.id,
                        );
                        if (!item) return <td key={s.id} />;
                        return (
                          <td key={s.id} className="align-top">
                            {item.status === "klar" && item.url ? (
                              <a href={item.url} target="_blank" rel="noreferrer">
                                <img src={item.url} alt={`${row.label}, ${sceneLabel(s.id)}`} className="w-60 rounded" />
                              </a>
                            ) : (
                              <div className="flex h-80 w-60 items-center justify-center rounded bg-muted p-2 text-center text-xs text-muted-foreground">
                                {item.status === "fel" ? `Fel: ${item.error ?? "okänt"}` : item.status === "kör" ? "Pågår…" : "Väntar"}
                              </div>
                            )}
                            {item.seconds ? <div className="text-[11px] text-muted-foreground">{item.seconds} s</div> : null}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
