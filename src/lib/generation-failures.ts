// Uppföljning av misslyckade AI-genereringar per mall (7 dec 2026). Visas på
// adminens analyssida så att problem, t.ex. att en motor nekar många foton i en
// mall, syns inom en vecka. Testkörningar från adminens testsidor räknas inte.
export interface FailureSourceRow {
  handle: string | null;
  status: string;
  error: string | null;
  created_at: string;
  session_key: string | null;
}

export interface TemplateFailureSummary {
  handle: string;
  total: number;
  failed: number;
  /** Andel misslyckade, 0–100, avrundad. */
  failedPct: number;
  /** De vanligaste felen, kortade, med antal. */
  topErrors: Array<{ error: string; count: number }>;
}

const TEST_SESSIONS = new Set(["portrait-test"]);

/** Normalisera felet så att samma fel med olika id:n räknas ihop. */
export function normalizeError(error: string | null): string {
  if (!error) return "okänt fel";
  return error
    .replace(/[0-9a-f]{8,}/gi, "…")
    .replace(/\d+/g, "#")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90);
}

export function failuresByTemplate(rows: FailureSourceRow[], sinceMs: number): TemplateFailureSummary[] {
  const byHandle = new Map<string, { total: number; failed: number; errors: Map<string, number> }>();
  for (const r of rows) {
    if (r.session_key && TEST_SESSIONS.has(r.session_key)) continue;
    if (new Date(r.created_at).getTime() < sinceMs) continue;
    if (r.status !== "succeeded" && r.status !== "failed") continue;
    const key = r.handle || "okänd mall";
    const agg = byHandle.get(key) ?? { total: 0, failed: 0, errors: new Map<string, number>() };
    agg.total++;
    if (r.status === "failed") {
      agg.failed++;
      const e = normalizeError(r.error);
      agg.errors.set(e, (agg.errors.get(e) ?? 0) + 1);
    }
    byHandle.set(key, agg);
  }
  return [...byHandle.entries()]
    .filter(([, a]) => a.failed > 0)
    .map(([handle, a]) => ({
      handle,
      total: a.total,
      failed: a.failed,
      failedPct: Math.round((a.failed / a.total) * 100),
      topErrors: [...a.errors.entries()]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 3)
        .map(([error, count]) => ({ error, count })),
    }))
    .sort((x, y) => y.failed - x.failed || y.failedPct - x.failedPct);
}
