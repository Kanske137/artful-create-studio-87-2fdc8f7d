// Admin → Avhopp: var i editorn besökarna slutar, per sort av tavla, mall,
// enhet och språk. Inga personuppgifter visas. Logiken: lib/editor-dropoff.
// Svenska — adminytan är intern.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchDropoffData, type DropoffData } from "@/lib/admin-analytics";
import {
  blockRows,
  buildVisits,
  gateStats,
  groupFunnel,
  funnelRow,
  KIND_LABEL,
  kindsByHandle,
  lastSteps,
  onlyClicked,
  quantile,
  reloadRows,
  type FunnelRow,
} from "@/lib/editor-dropoff";

const pct = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)} %` : "–");

function FunnelTable({ rows, first }: { rows: FunnelRow[]; first: string }) {
  const head = [first, "Besökare", "Bara klick", "Laddade upp", "Fick AI-bild", "Ändrade", "Stoppades", "Varukorg", "Köpte", "Tid (min)"];
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr>{head.map((h) => <th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t">
              <td className="px-3 py-2 font-medium">{r.label}</td>
              <td className="px-3 py-2">{r.visits}</td>
              <td className="px-3 py-2">{r.onlyClicked} ({pct(r.onlyClicked, r.visits)})</td>
              <td className="px-3 py-2">{r.uploaded} ({pct(r.uploaded, r.visits)})</td>
              <td className="px-3 py-2">{r.gotImage} ({pct(r.gotImage, r.visits)})</td>
              <td className="px-3 py-2">{r.edited} ({pct(r.edited, r.visits)})</td>
              <td className="px-3 py-2">{r.blocked} ({pct(r.blocked, r.visits)})</td>
              <td className="px-3 py-2">{r.cart} ({pct(r.cart, r.visits)})</td>
              <td className="px-3 py-2">{r.ordered} ({pct(r.ordered, r.visits)})</td>
              <td className="px-3 py-2">{r.medianMin}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DropoffPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<DropoffData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchDropoffData(new Date(Date.now() - days * 86_400_000).toISOString()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Okänt fel");
    } finally {
      setLoading(false);
    }
  }, [days]);
  useEffect(() => {
    void load();
  }, [load]);

  const r = useMemo(() => {
    if (!data) return null;
    const visits = buildVisits(data.sessions, data.events, data.generations);
    const kinds = kindsByHandle(visits, data.events);
    const secs = visits.flatMap((v) => v.genSec);
    const fails = visits.reduce((n, v) => n + v.gensFail, 0);
    const pickerNoUpload = visits.filter((v) => v.picker > 0 && v.uploads === 0);
    return {
      visits,
      all: funnelRow("Alla", visits),
      byKind: groupFunnel(visits, (v) => KIND_LABEL[kinds.get(v.handle) ?? "text"]),
      byHandle: groupFunnel(visits, (v) => v.handle),
      byDevice: groupFunnel(visits, (v) => v.device),
      byLocale: groupFunnel(visits, (v) => v.locale),
      byBrowser: groupFunnel(visits, (v) => v.browser),
      reloads: [...reloadRows(visits, (v) => v.device), ...reloadRows(visits, (v) => v.browser)],
      aiNoImage: visits.filter((v) => kinds.get(v.handle) === "ai" && v.uploads > 0 && v.gensOk + v.gensFail === 0).length,
      aiUploads: visits.filter((v) => kinds.get(v.handle) === "ai" && v.uploads > 0).length,
      last: lastSteps(visits),
      blocks: blockRows(visits),
      gate: gateStats(visits),
      gens: { ok: secs.length, median: quantile(secs, 0.5), p90: quantile(secs, 0.9), fails },
      pickerNoUpload: {
        n: pickerNoUpload.length,
        mobile: pickerNoUpload.filter((v) => v.device === "mobil").length,
        all: visits.filter((v) => v.picker > 0).length,
      },
      noCart: visits.filter((v) => v.carts === 0 && v.orders === 0),
    };
  }, [data]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">Avhopp i editorn</h1>
            <p className="text-sm text-muted-foreground">Bara besökare som gjort något. Robotar räknas inte.</p>
          </div>
          <div className="flex items-center gap-2">
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period" className="h-9 rounded-md border bg-background px-2 text-sm">
              {[7, 30, 60, 90].map((d) => <option key={d} value={d}>{d} dagar</option>)}
            </select>
            <Button variant="outline" onClick={() => void load()} disabled={loading} aria-label="Uppdatera">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
            <Button variant="outline" asChild><Link to="/admin/analytics">Analytics</Link></Button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-8">
        {error && <p className="text-sm text-destructive">Kunde inte läsa händelserna: {error}</p>}
        {r && (
          <>
            <section className="space-y-2">
              <h2 className="font-semibold">Per sort av tavla</h2>
              <FunnelTable first="Sort" rows={[r.all, ...r.byKind]} />
            </section>
            <section className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <h2 className="font-semibold">Det sista de gjorde utan att handla</h2>
                <ul className="rounded-lg border bg-card p-4 text-sm space-y-1">
                  {r.last.map((l) => <li key={l.last}>{l.last}: {l.n}</li>)}
                </ul>
              </div>
              <div className="space-y-2">
                <h2 className="font-semibold">Tryckte Beställ men stoppades</h2>
                <ul className="rounded-lg border bg-card p-4 text-sm space-y-1">
                  {r.blocks.map((b) => <li key={b.reason}>{b.reason}: {b.visits} besökare, {b.solved} lade sedan i varukorgen</li>)}
                  {r.blocks.length === 0 && <li>Ingen</li>}
                </ul>
                <h2 className="font-semibold pt-2">AI-bilder och bildväljaren</h2>
                <ul className="rounded-lg border bg-card p-4 text-sm space-y-1">
                  <li>AI-bilder: {r.gens.ok} klara, {r.gens.fails} misslyckade, väntan {Math.round(r.gens.median)} s i mitten och {Math.round(r.gens.p90)} s för var tionde.</li>
                  <li>Laddade upp ett foto som ska bli konst men skapade aldrig bilden: {r.aiNoImage} av {r.aiUploads}.</li>
                  <li>Nådde tre gratisbilder: {r.gate.reached}. Angav e-post: {r.gate.gaveEmail}, varav {r.gate.gaveEmailCart} lade i varukorgen. Utan e-post: {r.gate.noEmailCart} lade i varukorgen och {r.gate.noEmailLeft} gjorde det inte.</li>
                  <li>En eller två bilder: {r.gate.fewImages}, varav {r.gate.fewImagesCart} lade i varukorgen.</li>
                  <li>Öppnade bildväljaren utan att ladda upp: {r.pickerNoUpload.n} av {r.pickerNoUpload.all}, varav {r.pickerNoUpload.mobile} på mobil.</li>
                </ul>
              </div>
            </section>
            <section className="space-y-2">
              <h2 className="font-semibold">Sidan laddades om under fotouppladdningen</h2>
              <ul className="rounded-lg border bg-card p-4 text-sm space-y-1">
                {r.reloads.map((x) => (
                  <li key={x.label}>
                    {x.label}: {x.reloaded} av {x.photoVisits} ({pct(x.reloaded, x.photoVisits)}). Varukorg: {x.reloadedCart} av dem ({pct(x.reloadedCart, x.reloaded)}), {x.keptCart} av övriga ({pct(x.keptCart, x.photoVisits - x.reloaded)}).
                  </li>
                ))}
              </ul>
            </section>
            <section className="space-y-2">
              <h2 className="font-semibold">Per enhet, webbläsare och språk</h2>
              <FunnelTable first="Grupp" rows={[...r.byDevice, ...r.byBrowser, ...r.byLocale]} />
            </section>
            <section className="space-y-2">
              <h2 className="font-semibold">Per mall</h2>
              <FunnelTable first="Mall" rows={r.byHandle} />
            </section>
            <section className="space-y-2">
              <h2 className="font-semibold">De senaste besöken utan varukorg</h2>
              <ol className="rounded-lg border bg-card p-4 text-xs space-y-1.5">
                {r.noCart.filter((v) => !onlyClicked(v)).slice(0, 120).map((v) => (
                  <li key={v.key}>{new Date(v.start).toLocaleDateString("sv-SE")} · {v.device} · {v.locale} · {v.handle}: {v.trace}</li>
                ))}
              </ol>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
