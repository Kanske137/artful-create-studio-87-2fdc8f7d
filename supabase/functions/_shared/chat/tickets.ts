// Ärenden från kundchatten: kontroll av formuläret och mejlet till kundtjänsten.
// Rena funktioner (testas i vitest). Lagring och utskick sker i chat/index.ts.
//
// Shopifys kontaktformulär går inte att skicka från chatten (robotskyddet
// stoppar det), så ärendet sparas i databasen och mejlas via Resend när
// hemligheten RESEND_API_KEY finns. Bilder i formuläret följer bara med som
// bilagor i mejlet; de sparas inte i databasen.

import { clip, normalizeOrderNumber } from "./text.ts";

export const TICKET_TOPICS = ["damage", "custom_order", "order_change", "payment", "other"] as const;
export type TicketTopic = typeof TICKET_TOPICS[number];

/** Ärenden om en viss order; formuläret kräver ordernummer för dem (samma lista i widgeten). */
export const ORDER_TOPICS: readonly TicketTopic[] = ["damage", "order_change"];

/** Ärendetyper i mejlets ämnesrad (svenska, för kundtjänsten). */
export const TOPIC_LABELS: Record<TicketTopic, string> = {
  damage: "Skada eller reklamation",
  custom_order: "Skräddarsydd beställning",
  order_change: "Ändra eller avboka order",
  payment: "Betalning",
  other: "Fråga",
};

/** Bilder i formuläret. Widgeten förminskar dem; samma gränser finns i widgeten. */
export const MAX_TICKET_IMAGES = 5;
export const MAX_TICKET_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_TICKET_IMAGES_TOTAL_BYTES = 12 * 1024 * 1024;

export interface TicketImage {
  filename: string;
  contentType: string;
  /** Bildfilen som base64, skickas oförändrad som bilaga till Resend. */
  base64: string;
  bytes: number;
}

export interface TicketInput {
  name: string;
  email: string;
  topic: TicketTopic;
  message: string;
  includeTranscript: boolean;
  /** Normaliserat ordernummer (#1384) eller null. */
  orderNumber: string | null;
  images: TicketImage[];
}

export type TicketCheck = { ok: true; ticket: TicketInput } | { ok: false; code: "invalid" | "bad_image" };

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

function ascii(b: Uint8Array, from: number, to: number): string {
  return String.fromCharCode(...b.subarray(from, to));
}

/** Bildtypen enligt filens första byte (filnamn och angiven typ litar vi inte på). */
export function sniffImage(head: Uint8Array): { ext: string; type: string } | null {
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (head.length >= 8 && head[0] === 0x89 && ascii(head, 1, 4) === "PNG" && head[4] === 0x0d && head[5] === 0x0a && head[6] === 0x1a && head[7] === 0x0a) {
    return { ext: "png", type: "image/png" };
  }
  if (head.length >= 12 && ascii(head, 0, 4) === "RIFF" && ascii(head, 8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  if (head.length >= 12 && ascii(head, 4, 8) === "ftyp") {
    const brand = ascii(head, 8, 12);
    if (["heic", "heix", "hevc", "hevx"].includes(brand)) return { ext: "heic", type: "image/heic" };
    if (["mif1", "msf1", "heim", "heis"].includes(brand)) return { ext: "heif", type: "image/heif" };
    if (["avif", "avis"].includes(brand)) return { ext: "avif", type: "image/avif" };
  }
  return null;
}

function decodeHead(b64: string): Uint8Array {
  const bin = atob(b64.slice(0, 16));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Filnamn utan sökväg och specialtecken, med filändelse efter den riktiga bildtypen. */
export function safeImageName(name: unknown, index: number, ext: string): string {
  const base = String(name ?? "").split(/[\\/]/).pop()!
    .replace(/\.[A-Za-z0-9]{1,5}$/, "")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 _-]+/g, "").trim().replace(/\s+/g, "-").slice(0, 60);
  return `${base || `bild-${index + 1}`}.${ext}`;
}

/** Kontrollerar bilderna: högst 5, riktiga bildfiler, högst 4 MB styck och 12 MB totalt. */
export function checkTicketImages(raw: unknown): { ok: true; images: TicketImage[] } | { ok: false } {
  if (raw === undefined || raw === null) return { ok: true, images: [] };
  if (!Array.isArray(raw) || raw.length > MAX_TICKET_IMAGES) return { ok: false };
  const images: TicketImage[] = [];
  let total = 0;
  for (const [i, item] of raw.entries()) {
    const data = String((item as { data?: unknown })?.data ?? "");
    if (data.length < 16 || data.length % 4 !== 0 || !BASE64.test(data)) return { ok: false };
    const bytes = (data.length / 4) * 3 - (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0);
    total += bytes;
    if (bytes > MAX_TICKET_IMAGE_BYTES || total > MAX_TICKET_IMAGES_TOTAL_BYTES) return { ok: false };
    const kind = sniffImage(decodeHead(data));
    if (!kind) return { ok: false };
    images.push({
      filename: safeImageName((item as { name?: unknown })?.name, i, kind.ext),
      contentType: kind.type,
      base64: data,
      bytes,
    });
  }
  return { ok: true, images };
}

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
  const images = checkTicketImages(body.images);
  if (!images.ok) return { ok: false, code: "bad_image" };
  return {
    ok: true,
    ticket: {
      name, email, topic, message, includeTranscript: body.includeTranscript !== false,
      orderNumber: normalizeOrderNumber(body.orderNumber), images: images.images,
    },
  };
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
  const order = t.orderNumber ? ` ${t.orderNumber}` : "";
  const subject = clip(`Kundchatten: ${TOPIC_LABELS[t.topic]}${order} – ${t.name}`, 150);
  const parts = [
    t.message,
    "",
    `Namn: ${t.name}`,
    `Mejl: ${t.email} (svara på det här mejlet så går svaret till kunden)`,
    `Ärende: ${TOPIC_LABELS[t.topic]}`,
    ...(t.orderNumber ? [`Order: ${t.orderNumber}`] : ORDER_TOPICS.includes(t.topic) ? ["Order: ej angiven"] : []),
    `Språk och land: ${meta.locale} / ${meta.country}`,
  ];
  if (meta.page) parts.push(`Sida: ${meta.page}`);
  if (t.images.length) {
    parts.push(`Bilagor: ${t.images.length} ${t.images.length === 1 ? "bild" : "bilder"} (${t.images.map((i) => i.filename).join(", ")})`);
  }
  if (t.includeTranscript && meta.transcript) parts.push("", "--- Chatten ---", meta.transcript);
  return { subject, text: parts.join("\n") };
}
