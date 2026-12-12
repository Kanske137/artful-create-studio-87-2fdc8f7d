import { describe, expect, it } from "vitest";
import {
  checkTicket, checkTicketImages, safeImageName, sniffImage, ticketEmail, ticketTranscript,
} from "../../supabase/functions/_shared/chat/tickets.ts";

const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d];
const HEIC = [0x00, 0x00, 0x00, 0x18, ...Buffer.from("ftypheic")];
const b64 = (head: number[], size = 64) => {
  const buf = Buffer.alloc(size, 7);
  buf.set(head);
  return buf.toString("base64");
};

describe("kundchatt: ärenden", () => {
  it("godkänner ett ifyllt formulär och okänd ärendetyp blir fråga", () => {
    const r = checkTicket({ name: "  Anna  Svensson ", email: "anna@example.com", topic: "hack", message: "Hej" });
    expect(r).toEqual({
      ok: true,
      ticket: {
        name: "Anna Svensson", email: "anna@example.com", topic: "other", message: "Hej",
        includeTranscript: true, orderNumber: null, images: [],
      },
    });
    const noChat = checkTicket({ name: "A", email: "a@b.se", topic: "damage", message: "x", includeTranscript: false });
    expect(noChat.ok && noChat.ticket.includeTranscript).toBe(false);
  });

  it("stoppar tomma fält, felaktig mejl och för långa texter", () => {
    expect(checkTicket({ name: "", email: "a@b.se", message: "x" }).ok).toBe(false);
    expect(checkTicket({ name: "A", email: "inte-en-mejl", message: "x" }).ok).toBe(false);
    expect(checkTicket({ name: "A", email: "a@b.se", message: "" }).ok).toBe(false);
    expect(checkTicket({ name: "A", email: "a@b.se", message: "x".repeat(2001) }).ok).toBe(false);
    expect(checkTicket({ name: "A".repeat(101), email: "a@b.se", message: "x" }).ok).toBe(false);
  });

  it("mejlet till kundtjänsten har ärendet, kunden och chatten", () => {
    const check = checkTicket({ name: "Anna", email: "anna@example.com", topic: "custom_order", message: "Vi vill ha en skylt." });
    if (!check.ok) throw new Error("ogiltigt");
    const transcript = ticketTranscript([
      { role: "user", content: "Vi gifter oss i juni." },
      { role: "assistant", content: "Grattis!\n\nJag öppnar formuläret." },
      { role: "assistant", content: "  " },
    ]);
    expect(transcript).toBe("Kund: Vi gifter oss i juni.\nAnders (AI): Grattis! Jag öppnar formuläret.");
    const mail = ticketEmail(check.ticket, { locale: "sv", country: "SE", page: "/products/brollopstavla", transcript });
    expect(mail.subject).toBe("Kundchatten: Skräddarsydd beställning – Anna");
    expect(mail.text).toContain("Vi vill ha en skylt.");
    expect(mail.text).toContain("Mejl: anna@example.com");
    expect(mail.text).toContain("Sida: /products/brollopstavla");
    expect(mail.text).toContain("--- Chatten ---\nKund: Vi gifter oss i juni.");
  });

  it("utan chatten följer inget samtal med, och långa samtal kortas från början", () => {
    const check = checkTicket({ name: "A", email: "a@b.se", message: "x", includeTranscript: false });
    if (!check.ok) throw new Error("ogiltigt");
    expect(ticketEmail(check.ticket, { locale: "sv", country: "SE", page: null, transcript: "Kund: hej" }).text)
      .not.toContain("Chatten");
    const long = ticketTranscript(Array.from({ length: 200 }, (_, i) => ({ role: "user", content: `Fråga ${i}` })), 200);
    expect(long.startsWith("…\n")).toBe(true);
    expect(long).toContain("Fråga 199");
  });

  it("tar emot riktiga bilder och ger dem säkra filnamn efter den riktiga bildtypen", () => {
    const r = checkTicketImages([
      { name: "../../Bröllopsskiss 1.PNG", data: b64(PNG) },
      { name: "IMG_0001.HEIC", data: b64(HEIC) },
      { name: "", data: b64(JPEG) },
    ]);
    if (!r.ok) throw new Error("avvisad");
    expect(r.images.map((i) => [i.filename, i.contentType, i.bytes])).toEqual([
      ["Brollopsskiss-1.png", "image/png", 64],
      ["IMG_0001.heic", "image/heic", 64],
      ["bild-3.jpg", "image/jpeg", 64],
    ]);
    expect(r.images[0].base64).toBe(b64(PNG));
    expect(sniffImage(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'>"))).toBeNull();
    expect(safeImageName("skiss.exe.jpg", 0, "png")).toBe("skissexe.png");
  });

  it("avvisar annat än bilder, fler än 5 bilder och för stora bilder", () => {
    expect(checkTicketImages(undefined)).toEqual({ ok: true, images: [] });
    expect(checkTicketImages("inte en lista").ok).toBe(false);
    expect(checkTicketImages([{ name: "x.svg", data: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>").toString("base64") }]).ok).toBe(false);
    expect(checkTicketImages([{ name: "x.jpg", data: "inte base64!" }]).ok).toBe(false);
    expect(checkTicketImages(Array.from({ length: 6 }, () => ({ name: "a.jpg", data: b64(JPEG) }))).ok).toBe(false);
    expect(checkTicketImages([{ name: "stor.jpg", data: b64(JPEG, 4 * 1024 * 1024 + 3) }]).ok).toBe(false);
    expect(checkTicketImages(Array.from({ length: 4 }, () => ({ name: "a.jpg", data: b64(JPEG, 3_300_000) }))).ok).toBe(false);
    const bad = checkTicket({ name: "A", email: "a@b.se", message: "x", images: [{ name: "x.txt", data: Buffer.from("hej hej hej hej hej").toString("base64") }] });
    expect(bad).toEqual({ ok: false, code: "bad_image" });
  });

  it("mejlet listar bilagorna", () => {
    const check = checkTicket({
      name: "Anna", email: "anna@example.com", topic: "custom_order", message: "Skiss bifogad.",
      images: [{ name: "skiss.jpg", data: b64(JPEG) }, { name: "logga.png", data: b64(PNG) }],
    });
    if (!check.ok) throw new Error("ogiltigt");
    const mail = ticketEmail(check.ticket, { locale: "sv", country: "SE", page: null, transcript: "" });
    expect(mail.text).toContain("Bilagor: 2 bilder (skiss.jpg, logga.png)");
  });

  it("ordernumret normaliseras och står i ämnesraden och mejlet", () => {
    const damage = checkTicket({ name: "Anna", email: "anna@example.com", topic: "damage", message: "Glaset är trasigt.", orderNumber: "Order 1384" });
    if (!damage.ok) throw new Error("ogiltigt");
    expect(damage.ticket.orderNumber).toBe("#1384");
    const mail = ticketEmail(damage.ticket, { locale: "sv", country: "SE", page: null, transcript: "" });
    expect(mail.subject).toBe("Kundchatten: Skada eller reklamation #1384 – Anna");
    expect(mail.text).toContain("Order: #1384");

    const noOrder = checkTicket({ name: "Anna", email: "anna@example.com", topic: "damage", message: "Trasig.", orderNumber: "vet ej" });
    if (!noOrder.ok) throw new Error("ogiltigt");
    expect(noOrder.ticket.orderNumber).toBeNull();
    expect(ticketEmail(noOrder.ticket, { locale: "sv", country: "SE", page: null, transcript: "" }).text).toContain("Order: ej angiven");

    const custom = checkTicket({ name: "Anna", email: "anna@example.com", topic: "custom_order", message: "Skylt." });
    if (!custom.ok) throw new Error("ogiltigt");
    expect(ticketEmail(custom.ticket, { locale: "sv", country: "SE", page: null, transcript: "" }).text).not.toContain("Order:");
  });
});
