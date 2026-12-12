import { describe, expect, it } from "vitest";
import { checkTicket, ticketEmail, ticketTranscript } from "../../supabase/functions/_shared/chat/tickets.ts";

describe("kundchatt: ärenden", () => {
  it("godkänner ett ifyllt formulär och okänd ärendetyp blir fråga", () => {
    const r = checkTicket({ name: "  Anna  Svensson ", email: "anna@example.com", topic: "hack", message: "Hej" });
    expect(r).toEqual({
      ok: true,
      ticket: { name: "Anna Svensson", email: "anna@example.com", topic: "other", message: "Hej", includeTranscript: true },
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
});
