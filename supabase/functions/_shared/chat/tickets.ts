// Ärenden från kundchatten: kontroll av formuläret och mejlet till kundtjänsten.
// Rena funktioner (testas i vitest). Lagring och utskick sker i chat/index.ts.
//
// Shopifys kontaktformulär går inte att skicka från chatten (robotskyddet
// stoppar det), så ärendet sparas i databasen och mejlas via Resend när
// hemligheten RESEND_API_KEY finns.

import { clip } from "./text.ts";

export const TICKET_TOPICS = ["damage", "custom_order", "order_change", "payment", "other"] as const;
export type TicketTopic = typeof TICKET_TOPICS[number];

/** Ärendetyper i mejlets ämnesrad (svenska, för kundtjänsten). */
export const TOPIC_LABELS: Record<TicketTopic, string> = {
  damage: "Skada eller reklamation",
  custom_order: "Skräddarsydd beställning",
  order_change: "Ändra eller avboka order",
  payment: "Betalning",
  other: "Fråga",
};

export interface TicketInput {
  name: string;
  email: string;
  topic: TicketTopic;
  message: string;
  includeTranscript: boolean;
}

export type TicketCheck = { ok: true; ticket: TicketInput } | { ok: false; code: "invalid" };

const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[A-Za-z]{2,24}$/;

/** Kontrollerar formuläret. Namn 1–100 tecken, giltig mejladress, meddelande 1–2000 tecken. */
export function checkTicket(body: Record<string, unknown>): TicketCheck {
  const name = String(body.name ?? "").replace(/\s+/g, " ").trim();
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();
  const topic = (TICKET_TOPICS as readonly string[]).includes(String(body.topic))
    ? String(body.topic) as TicketTopic : "other";
  if (!name || name.length > 100) return { ok: false, code: "invalid" };
  if (email.length > 254 || !EMAIL.test(email)) return { ok: false, code: "invalid" };
  if (!message || message.length > 2000) return { ok: false, code: "invalid" };
  return { ok: true, ticket: { name, email, topic, message, includeTranscript: body.includeTranscript !== false } };
}

export interface TranscriptLine { role: string; content: string }

/** Chatten som text till mejlet (Kund / Anders), högst ca 6000 tecken. */
export function ticketTranscript(lines: TranscriptLine[], max = 6000): string {
  const out = lines
    .filter((l) => l.content?.trim())
    .map((l) => `${l.role === "user" ? "Kund" : "Anders (AI)"}: ${l.content.replace(/\s+/g, " ").trim()}`)
    .join("\n");
  return out.length <= max ? out : `…\n${out.slice(out.length - max)}`;
}

export interface TicketEmail {
  subject: string;
  text: string;
}

/** Mejlet till info@arthena.se. Svar går direkt till kunden (reply-to). */
export function ticketEmail(
  t: TicketInput,
  meta: { locale: string; country: string; page: string | null; transcript: string },
): TicketEmail {
  const subject = clip(`Kundchatten: ${TOPIC_LABELS[t.topic]} – ${t.name}`, 150);
  const parts = [
    t.message,
    "",
    `Namn: ${t.name}`,
    `Mejl: ${t.email} (svara på det här mejlet så går svaret till kunden)`,
    `Ärende: ${TOPIC_LABELS[t.topic]}`,
    `Språk och land: ${meta.locale} / ${meta.country}`,
  ];
  if (meta.page) parts.push(`Sida: ${meta.page}`);
  if (t.includeTranscript && meta.transcript) parts.push("", "--- Chatten ---", meta.transcript);
  return { subject, text: parts.join("\n") };
}
