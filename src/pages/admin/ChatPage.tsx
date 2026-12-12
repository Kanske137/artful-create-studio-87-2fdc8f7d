// Admin → Kundchatt (Anders): dagliga och veckovisa rapporter om vad kunderna
// frågar, siffror för senaste veckan och alla samtal de senaste 30 dagarna.
// Rapporterna byggs automatiskt av edge-funktionen chat (se reports.ts).
// Svenska — adminytan är intern.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Bot, ChevronDown, ChevronRight, Loader2, LogOut, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import {
  CANCEL_STATUS,
  fetchChatCancellations,
  fetchChatConversations,
  fetchChatMessages,
  fetchChatReports,
  fetchChatTickets,
  recentTotals,
  type ChatCancellation,
  type ChatConversation,
  type ChatMessage,
  type ChatReport,
  type ChatTicket,
} from "@/lib/admin-chat";

const LANGUAGE: Record<string, string> = { sv: "svenska", en: "engelska", da: "danska", fi: "finska", de: "tyska", fr: "franska" };

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm", weekday: "short", day: "numeric", month: "short" });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function reportTitle(r: ChatReport): string {
  if (r.kind === "daily") return formatDay(r.periodStart);
  const lastDay = new Date(new Date(r.periodEnd).getTime() - 12 * 3_600_000).toISOString();
  return `Vecka ${formatDay(r.periodStart)} – ${formatDay(lastDay)}`;
}

function ReportCard({ r }: { r: ChatReport }) {
  const s = r.stats;
  const langs = Object.entries(s.locales).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${LANGUAGE[k] ?? k} ${v}`);
  return (
    <div className="rounded-lg border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-semibold capitalize">{reportTitle(r)}</h3>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">{s.conversations} samtal</Badge>
          <Badge variant="secondary">{s.customerMessages} kundmeddelanden</Badge>
          {s.orderLookups > 0 && <Badge variant="secondary">{s.orderLookups} ordersökningar</Badge>}
          {s.escalations > 0 && <Badge>{s.escalations} till kundtjänst</Badge>}
        </div>
      </div>
      {(langs.length > 0 || s.topProducts.length > 0) && (
        <div className="text-xs text-muted-foreground space-y-1">
          {langs.length > 0 && <div>Språk: {langs.join(" · ")}</div>}
          {s.topProducts.length > 0 && (
            <div>Visade produkter: {s.topProducts.slice(0, 6).map(([h, n]) => `${h} (${n})`).join(", ")}</div>
          )}
        </div>
      )}
      <p className="text-sm whitespace-pre-wrap leading-relaxed">{r.report}</p>
    </div>
  );
}

const TOPIC: Record<string, string> = {
  damage: "Skada eller reklamation",
  custom_order: "Skräddarsydd beställning",
  order_change: "Ändra eller avboka order",
  payment: "Betalning",
  other: "Fråga",
};

const MAIL_STATUS: Record<ChatTicket["emailStatus"], string> = {
  sent: "Mejlat till info@",
  skipped: "Inte mejlat (Resend saknas)",
  failed: "Mejlet misslyckades",
  pending: "Skickas",
};

function TicketCard({ t }: { t: ChatTicket }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border bg-card p-4 space-y-2">
      <div className="flex items-center gap-2 flex-wrap text-sm">
        <span className="font-medium">{formatTime(t.createdAt)}</span>
        <Badge>{TOPIC[t.topic] ?? t.topic}</Badge>
        {t.orderNumber && <Badge variant="outline">{t.orderNumber}</Badge>}
        <Badge variant={t.emailStatus === "sent" ? "secondary" : "outline"} title={t.emailError ?? undefined}>
          {MAIL_STATUS[t.emailStatus]}
        </Badge>
        {t.locale && <Badge variant="outline">{t.locale}{t.country ? ` · ${t.country}` : ""}</Badge>}
      </div>
      <div className="text-sm">
        {t.name} · <a className="underline" href={`mailto:${t.email}`}>{t.email}</a>
      </div>
      <p className="text-sm whitespace-pre-wrap">{t.message}</p>
      {t.transcript && (
        <div>
          <button type="button" className="text-xs text-muted-foreground underline" onClick={() => setOpen(!open)}>
            {open ? "Dölj chatten" : "Visa chatten"}
          </button>
          {open && <pre className="mt-2 text-xs whitespace-pre-wrap bg-muted rounded-md p-3">{t.transcript}</pre>}
        </div>
      )}
    </div>
  );
}

function ConversationRow({ c }: { c: ChatConversation }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && !messages) {
      try {
        setMessages(await fetchChatMessages(c.id));
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    }
  };

  return (
    <div className="rounded-lg border bg-card">
      <button type="button" onClick={() => void toggle()} className="w-full text-left p-3 flex items-start gap-2 hover:bg-muted/40">
        {open ? <ChevronDown className="h-4 w-4 mt-0.5 shrink-0" /> : <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap text-sm">
            <span className="font-medium">{formatTime(c.lastMessageAt)}</span>
            <Badge variant="outline">{c.locale}{c.country ? ` · ${c.country}` : ""}</Badge>
            <span className="text-muted-foreground">{Math.ceil(c.messageCount / 2)} frågor</span>
            {c.escalated && <Badge>Till kundtjänst</Badge>}
            {c.orderLookups > 0 && <Badge variant="secondary">Ordersökning</Badge>}
            {c.productsShown.length > 0 && <Badge variant="secondary">{c.productsShown.length} produkter visade</Badge>}
            {c.cleared && <Badge variant="outline">Rensad av kunden</Badge>}
          </div>
          {c.pagePath && <div className="text-xs text-muted-foreground truncate mt-0.5">Startade på {c.pagePath}</div>}
        </div>
      </button>
      {open && (
        <div className="border-t p-3 space-y-2">
          {error && <div className="text-sm text-destructive">{error}</div>}
          {!messages && !error && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          {messages?.map((m) => (
            <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm whitespace-pre-wrap ${m.role === "user" ? "bg-foreground text-background" : "bg-muted"}`}>
                {m.content || (m.cards.length ? "" : "…")}
                {m.cards.map((card, i) => (
                  <div key={i} className="mt-1 text-xs opacity-70">{card.label}</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CancellationCard({ c }: { c: ChatCancellation }) {
  const attention = c.status === "pending" || c.status === "error" || c.status === "processing";
  return (
    <div className="rounded-lg border bg-card p-4 space-y-1.5">
      <div className="flex items-center gap-2 flex-wrap text-sm">
        <span className="font-medium">{formatTime(c.createdAt)}</span>
        <Badge variant="outline">{c.orderName}</Badge>
        <Badge variant={attention ? "destructive" : c.status === "cancelled" ? "default" : "secondary"}>
          {CANCEL_STATUS[c.status] ?? c.status}
        </Badge>
      </div>
      <div className="text-xs text-muted-foreground space-y-0.5">
        {c.gelatoStatus && <div>Gelato när kunden frågade: {c.gelatoStatus}</div>}
        {c.gelatoResult && <div>Gelato: {c.gelatoResult}</div>}
        {c.shopifyResult && <div>Shopify: {c.shopifyResult}</div>}
        {c.error && <div>Fel: {c.error}</div>}
      </div>
    </div>
  );
}

export default function ChatPage() {
  const [reports, setReports] = useState<ChatReport[]>([]);
  const [tickets, setTickets] = useState<ChatTicket[]>([]);
  const [cancellations, setCancellations] = useState<ChatCancellation[]>([]);
  const [convs, setConvs] = useState<ChatConversation[]>([]);
  const [kind, setKind] = useState<"daily" | "weekly">("daily");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [r, c] = await Promise.all([fetchChatReports(), fetchChatConversations()]);
      setReports(r);
      setConvs(c);
      // Ärendetabellen kan saknas tills migrationen är körd; resten av sidan ska fungera ändå.
      setTickets(await fetchChatTickets().catch(() => []));
      setCancellations(await fetchChatCancellations().catch(() => []));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const week = useMemo(() => recentTotals(convs, 7), [convs]);
  const shown = reports.filter((r) => r.kind === kind);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Bot className="h-5 w-5" />
              Kundchatt
            </h1>
            <p className="text-sm text-muted-foreground">Anders: vad kunderna frågar, rapporter och samtal</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link to="/admin/analytics">
                <BarChart3 className="h-4 w-4 mr-2" />
                Analytics
              </Link>
            </Button>
            <Button variant="outline" onClick={() => void load()} disabled={loading} aria-label="Uppdatera">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" onClick={() => void supabase.auth.signOut()} title="Logga ut">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-8">
        {error && <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">{error}</div>}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: "Samtal (7 d)", value: String(week.conversations) },
            { label: "Kundfrågor (7 d)", value: String(week.customerMessages) },
            { label: "Ordersökningar (7 d)", value: String(week.orderLookups) },
            { label: "Till kundtjänst (7 d)", value: String(week.escalations) },
            {
              label: "Språk (7 d)",
              value: week.locales.length ? week.locales.slice(0, 3).map(([k, v]) => `${k} ${v}`).join(" · ") : "–",
            },
          ].map((c) => (
            <div key={c.label} className="rounded-lg border bg-card p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">{c.label}</div>
              <div className="text-xl font-semibold mt-1">{c.value}</div>
            </div>
          ))}
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Ärenden från chatten</h2>
          {!loading && tickets.length === 0 && (
            <p className="text-sm text-muted-foreground">Inga ärenden ännu. De mejlas också till info@arthena.se när Resend är inkopplat.</p>
          )}
          <div className="space-y-3">
            {tickets.slice(0, 20).map((t) => <TicketCard key={t.id} t={t} />)}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Avbokningar från chatten</h2>
          <p className="text-sm text-muted-foreground">
            Kunden avbokar själv en order som inte har gått till tryck. Gelato avbokas först, sedan Shopify med full återbetalning.
          </p>
          {!loading && cancellations.length === 0 && <p className="text-sm text-muted-foreground">Inga avbokningar ännu.</p>}
          <div className="space-y-3">
            {cancellations.slice(0, 20).map((c) => <CancellationCard key={c.id} c={c} />)}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-lg font-semibold">Rapporter</h2>
            <Tabs value={kind} onValueChange={(v) => setKind(v === "weekly" ? "weekly" : "daily")}>
              <TabsList>
                <TabsTrigger value="daily">Dagliga</TabsTrigger>
                <TabsTrigger value="weekly">Veckovisa</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {!loading && shown.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {kind === "daily"
                ? "Ingen rapport ännu. Gårdagens rapport skapas automatiskt när någon chattar efter midnatt."
                : "Ingen veckorapport ännu. Den skapas automatiskt på måndagar för veckan före."}
            </p>
          )}
          <div className="space-y-3">
            {shown.slice(0, kind === "daily" ? 14 : 8).map((r) => <ReportCard key={r.id} r={r} />)}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Samtal senaste 30 dagarna</h2>
          {!loading && convs.length === 0 && <p className="text-sm text-muted-foreground">Inga samtal ännu.</p>}
          <div className="space-y-2">
            {convs.slice(0, 100).map((c) => <ConversationRow key={c.id} c={c} />)}
          </div>
          {convs.length > 100 && (
            <p className="text-xs text-muted-foreground">Visar de 100 senaste av {convs.length} samtal.</p>
          )}
        </section>
      </main>
    </div>
  );
}
