// Interna mejl till kundtjänsten (info@arthena.se) via Resend.
//
// Hemligheter: RESEND_API_KEY (krävs för att skicka), TICKET_FROM och TICKET_TO (valfria).
// Utan verifierad domän får Resends testavsändare bara skicka till kontots egen
// adress, som är info@arthena.se.

export function mailFrom(): string {
  return Deno.env.get("TICKET_FROM") || "Arthena kundchatt <onboarding@resend.dev>";
}

export function mailTo(): string {
  return Deno.env.get("TICKET_TO") || "info@arthena.se";
}

export type MailStatus = "sent" | "failed" | "skipped";

/** Skickar ett textmejl till kundtjänsten. Kastar aldrig. */
export async function sendInternalMail(
  subject: string,
  text: string,
  replyTo?: string | null,
): Promise<{ status: MailStatus; error?: string }> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return { status: "skipped" };
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: mailFrom(),
        to: [mailTo()],
        ...(replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo) ? { reply_to: replyTo } : {}),
        subject: subject.slice(0, 200),
        text,
      }),
    });
    if (r.ok) return { status: "sent" };
    return { status: "failed", error: `${r.status}: ${(await r.text()).slice(0, 200)}` };
  } catch (e) {
    return { status: "failed", error: (e as Error).message.slice(0, 200) };
  }
}
