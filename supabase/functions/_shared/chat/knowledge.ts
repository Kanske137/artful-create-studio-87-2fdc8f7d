// Kunskapsbasen för kundchatten: datatyper och texten Claude får läsa.
// Rena funktioner (testas i vitest). Hämtningen från Shopify sker i chat/index.ts.

import { clip, formatMoney, scrubStoreText, type ChatLocale } from "./text.ts";

/** Höjs när innehållet ändras, så att funktionen bygger om kunskapsbasen direkt. */
export const KNOWLEDGE_VERSION = 2;

export interface KProduct {
  handle: string;
  title: string;
  type?: string;
  tags: string[];
  description: string;
  intro?: string;
  occasions?: string[];
  collections: string[];
}
export interface KCollection { handle: string; title: string; count?: number }
export interface KPage { handle: string; title: string; text: string }
export interface KPolicy { title: string; path: string; text: string }
export interface KArticle { handle: string; blog: string; title: string; excerpt: string }
export interface KDiscount { title: string; summary: string }

export interface StoreKnowledge {
  version: number;
  builtAt: string;
  products: KProduct[];
  collections: KCollection[];
  pages: KPage[];
  policies: KPolicy[];
  articles: KArticle[];
  discounts: KDiscount[];
  /** Produktnamn per språk: titles.de["karttavla"] = "Karte als Poster". */
  titles: Record<string, Record<string, string>>;
  /** Fraktpolicyn per språk (sv, en, de, ...), som text. */
  shipping?: Partial<Record<ChatLocale, string>>;
  /** Vilka delar som inte gick att läsa in (för felsökning). */
  missing: string[];
}

export interface PriceVariant {
  options: Record<string, string>;
  amount: string | number;
  currency: string;
  /** Ordinarie pris när varianten är nedsatt (Shopifys jämförpris). */
  compareAt?: string | number | null;
}

/** Hela kunskapsbasen som en text på svenska. Samma för alla kunder (cachas). */
export function buildKnowledgeText(k: StoreKnowledge): string {
  const out: string[] = [];

  out.push("# Produkter");
  out.push("Format: handle | namn | beskrivning | passar för | kollektioner. Länka aldrig själv till en produkt, visa den med verktyget show_products.");
  for (const p of k.products) {
    const desc = clip(stripDeliveryClaims(scrubStoreText(p.intro || p.description)), 260);
    const occ = p.occasions?.length ? p.occasions.join(", ") : "";
    out.push(`- ${p.handle} | ${p.title} | ${desc} | ${occ} | ${p.collections.join(", ")}`);
  }

  if (k.collections.length) {
    out.push("", "# Kollektioner (länk: {rot}/collections/<handle>)");
    for (const c of k.collections) {
      out.push(`- ${c.handle} | ${c.title}${c.count ? ` (${c.count} produkter)` : ""}`);
    }
  }

  if (k.discounts.length) {
    out.push("", "# Kampanjer just nu (nämn bara dessa, hitta aldrig på rabatter eller koder)");
    for (const d of k.discounts) out.push(`- ${d.title}: ${d.summary}`);
  } else {
    out.push("", "# Kampanjer just nu", "- Inga kända kampanjer. Hitta aldrig på rabatter eller rabattkoder.");
  }

  if (k.pages.length) {
    out.push("", "# Sidor i butiken (länk: {rot}/pages/<handle>)");
    for (const p of k.pages) {
      out.push(`## ${p.title} (handle: ${p.handle})`, clip(scrubStoreText(p.text), 1800));
    }
  }

  if (k.policies.length) {
    out.push("", "# Villkor och policyer (länk: {rot}<sökväg>)");
    for (const p of k.policies) {
      out.push(`## ${p.title} (sökväg: ${p.path})`, clip(scrubStoreText(p.text), 3500));
    }
  }

  if (k.articles.length) {
    out.push("", "# Guider och artiklar i bloggen (länk: {rot}/blogs/<blogg>/<handle>)");
    for (const a of k.articles) {
      out.push(`- ${a.blog}/${a.handle} | ${a.title} | ${clip(scrubStoreText(a.excerpt), 160)}`);
    }
  }

  return out.join("\n");
}

/**
 * Prislista för kundens marknad, grupperad per material och storlek.
 * Alla tavlor har samma prislista (kontrollerat 12 dec 2026), så den visas en gång.
 */
export function formatPriceTable(variants: PriceVariant[], locale: string): string {
  const byType = new Map<string, Map<string, string[]>>();
  for (const v of variants) {
    const type = v.options["Produkttyp"] ?? v.options["Product type"] ?? "";
    const size = v.options["Storlek"] ?? v.options["Size"] ?? "";
    const finish = v.options["Utförande"] ?? v.options["Finish"] ?? "";
    if (!type || !size) continue;
    if (!byType.has(type)) byType.set(type, new Map());
    const sizes = byType.get(type)!;
    if (!sizes.has(size)) sizes.set(size, []);
    const label = finish && finish !== "Standard" ? `${finish} ` : "";
    const ord = Number(v.compareAt) > Number(v.amount) ? ` (ord. ${formatMoney(v.compareAt!, v.currency, locale)})` : "";
    sizes.get(size)!.push(`${label}${formatMoney(v.amount, v.currency, locale)}${ord}`.trim());
  }
  const lines: string[] = [];
  for (const [type, sizes] of byType) {
    lines.push(`${type}:`);
    const ordered = [...sizes.entries()].sort((a, b) => area(a[0]) - area(b[0]));
    for (const [size, prices] of ordered) lines.push(`  ${size} cm: ${prices.join(" · ")}`);
  }
  return lines.join("\n");
}

/**
 * Produkttexter får inte ange egna leveranstider (t.ex. "levereras inom 3–7
 * arbetsdagar"), chatten ska bara använda de kanoniska tiderna i reglerna.
 */
export function stripDeliveryClaims(s: string): string {
  return s
    .replace(/[,—–-]?\s*(?:och\s+)?levereras\s+(?:inom|på)\s+\d+\s*[–-]\s*\d+\s+(?:arbets)?dagar\.?/gi, ".")
    .replace(/\s+\./g, ".")
    .replace(/\.{2,}/g, ".")
    .trim();
}

const OCCASIONS: Record<string, string> = {
  brollop: "bröllop", jubileum: "jubileum", inflyttning: "inflyttning", forlovning: "förlovning",
  examen: "examen/student", fodelsedag: "födelsedag", "mors fars dag": "mors dag/fars dag",
  pension: "pension", jul: "jul", dop: "dop", "alla hjartans dag": "alla hjärtans dag",
};

/** "Occasion Mors Fars Dag" → "mors dag/fars dag". */
export function occasionName(raw: unknown): string {
  const s = String(raw ?? "").replace(/^occasion\s+/i, "").trim();
  if (!s) return "";
  return OCCASIONS[s.toLowerCase()] ?? s.toLowerCase();
}

function area(size: string): number {
  const m = size.match(/(\d+)\s*x\s*(\d+)/i);
  return m ? Number(m[1]) * Number(m[2]) : 0;
}

/** Produktnamnen på kundens språk, för det osparade sammanhanget. */
export function formatLocalTitles(k: StoreKnowledge, locale: string): string {
  if (locale === "sv") return "";
  const t = k.titles[locale];
  if (!t) return "";
  const rows = k.products
    .map((p) => (t[p.handle] && t[p.handle] !== p.title ? `${p.handle} = ${t[p.handle]}` : ""))
    .filter(Boolean);
  return rows.length ? rows.join("; ") : "";
}

/** Är kunskapsbasen för gammal (eller saknas) så ska den läsas in igen. */
export function knowledgeIsStale(builtAt: string | null | undefined, now = Date.now()): boolean {
  if (!builtAt) return true;
  const t = Date.parse(builtAt);
  return !Number.isFinite(t) || now - t > 24 * 60 * 60 * 1000;
}

/** Fraktpolicyn på kundens språk, annars den svenska. Rensad från telefonnummer och leverantörsnamn. */
export function shippingFor(k: StoreKnowledge, locale: ChatLocale): string {
  const text = k.shipping?.[locale] || k.shipping?.sv || "";
  return text ? clip(scrubStoreText(text), 2000) : "";
}
