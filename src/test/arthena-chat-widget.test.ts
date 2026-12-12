import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Widgeten startar sig själv på riktiga sidor; i testerna monteras den manuellt.
(window as unknown as { __arthenaChatTest: boolean }).__arthenaChatTest = true;

// Widgeten är ett vanligt skript som lägger sina funktioner på window.ArthenaChat.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let W: any;

beforeAll(async () => {
  await import("../../theme/arthena-chat/arthena-chat.js");
  W = (window as unknown as { ArthenaChat: unknown }).ArthenaChat;
});

const flush = () => new Promise((r) => setTimeout(r, 0));

function jsonResponse(body: unknown) {
  return { ok: true, url: "", redirected: false, json: async () => body } as unknown as Response;
}

describe("kundchatt-widgeten", () => {
  let host: HTMLDivElement;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    host = document.createElement("div");
    document.body.appendChild(host);
    fetchMock = vi.fn();
  });
  afterEach(() => host.remove());

  const config = { endpoint: "https://example.supabase.co/functions/v1/chat", locale: "de", country: "DE", root: "/de-de", product: "karttavla" };

  it("visar bara en diskret knapp tills kunden öppnar, och sparar inget i webbläsaren", async () => {
    const w = W.mount(host, config, { fetch: fetchMock });
    const launcher = w.shadow.querySelector(".launcher")!;
    // Temats div:empty { display: none } får inte dölja chatten.
    expect(host.style.getPropertyValue("display")).toBe("block");
    expect(host.style.getPropertyPriority("display")).toBe("important");
    expect(launcher.getAttribute("aria-label")).toContain("Anders");
    expect(w.shadow.querySelector(".panel")).toBeNull();

    await w.open();
    const text = w.shadow.querySelector(".list")!.textContent!;
    expect(text).toContain("Anders");
    expect(text).toContain("KI");
    expect(w.shadow.querySelector("header")!.textContent).toContain("Anders");
    expect(localStorage.getItem("arthena_chat_key")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("skickar meddelandet med språk och marknad och visar svar med produktkort", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      ok: true,
      conversationId: "c1",
      message: {
        role: "assistant",
        parts: [
          { type: "text", text: "Hier sind zwei Ideen. Mehr findest du [hier](/de-de/collections/karttavlor)." },
          { type: "products", items: [{ handle: "karttavla", title: "Karte als Poster", image: "https://cdn.shopify.com/a.jpg", imageAlt: "", price: "24,95 €", url: "/de-de/products/karttavla" }] },
        ],
      },
    }));
    const w = W.mount(host, config, { fetch: fetchMock });
    await w.open();
    await w.send("Ein Geschenk für meine Mutter");
    await flush();

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.action).toBe("send");
    expect(body.ctx).toMatchObject({ locale: "de", country: "DE", root: "/de-de", product: "karttavla" });
    expect(body.key).toMatch(/^[A-Za-z0-9_-]{20,}$/);
    expect(localStorage.getItem("arthena_chat_key")).toBe(body.key);
    expect(localStorage.getItem("arthena_chat_conv")).toBe("c1");

    const card = w.shadow.querySelector<HTMLAnchorElement>("a.card")!;
    expect(card.getAttribute("href")).toBe("/de-de/products/karttavla");
    expect(card.textContent).toContain("Ab 24,95 €");
    expect(w.shadow.querySelector('a[href="/de-de/collections/karttavlor"]')).not.toBeNull();
  });

  it("korten visar produktens namn utan SEO-undertiteln", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      ok: true, conversationId: "c5",
      message: { role: "assistant", parts: [{ type: "products", items: [
        { handle: "natten-vi-traffades", title: "Die Nacht, in der wir uns trafen – personalisierte Sternenkarte", image: "", price: "10,95 €", url: "/de-de/products/natten-vi-traffades" },
        { handle: "ab", title: "AB — kort", image: "", price: "10,95 €", url: "/de-de/products/ab" },
      ] }] },
    }));
    const w = W.mount(host, config, { fetch: fetchMock });
    await w.open();
    await w.send("Sternenhimmel");
    await flush();
    const names = [...w.shadow.querySelectorAll(".card .n")] as HTMLElement[];
    expect(names[0].textContent).toBe("Die Nacht, in der wir uns trafen");
    expect(names[0].getAttribute("title")).toContain("personalisierte Sternenkarte");
    expect(names[1].textContent).toBe("AB — kort");
  });

  it("visar aldrig farliga länkar eller HTML från svaret", () => {
    const html = W.renderText('<img src=x onerror=alert(1)> [a](javascript:alert(1)) [b](https://evil.example) [c](/pages/kundtjanst)');
    expect(html).not.toContain("<img");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("evil.example");
    expect(html).toContain('<a href="/pages/kundtjanst">c</a>');
  });

  it("ärendeformuläret skickas via butikens kontaktformulär", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c2",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "damage", summary: "Rahmen beschädigt" }] },
      }))
      .mockResolvedValueOnce({ ok: true, url: "https://www.arthena.se/de-de/contact?contact_posted=true", redirected: true, json: async () => ({}) })
      .mockResolvedValueOnce(jsonResponse({ ok: true }));
    const w = W.mount(host, config, { fetch: fetchMock });
    await w.open();
    await w.send("Mein Bild ist kaputt angekommen");
    await flush();

    const form = w.shadow.querySelector("form")!;
    const name = form.querySelector<HTMLInputElement>('input[name="name"]')!;
    const email = form.querySelector<HTMLInputElement>('input[name="email"]')!;
    expect(form.querySelector<HTMLTextAreaElement>("textarea")!.value).toBe("Rahmen beschädigt");

    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    expect(w.shadow.querySelector('[role="status"]')!.textContent).toMatch(/Namen/);

    name.value = "Anna";
    email.value = "anna@example.com";
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    await flush();

    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe("/de-de/contact");
    const sent = new URLSearchParams(init.body);
    expect(sent.get("form_type")).toBe("contact");
    expect(sent.get("contact[email]")).toBe("anna@example.com");
    expect(sent.get("contact[body]")).toContain("Mein Bild ist kaputt angekommen");
    expect(w.shadow.textContent).toContain("Danke!");
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toMatchObject({ action: "escalated", conversationId: "c2" });
  });

  it("stoppas formuläret (t.ex. robotskydd) kan kunden öppna mejlappen med allt ifyllt", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c6",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "custom_order", summary: "Hochzeitsschild" }] },
      }))
      .mockResolvedValueOnce({ ok: true, url: "https://www.arthena.se/challenge", redirected: true, json: async () => ({}) });
    const w = W.mount(host, config, { fetch: fetchMock });
    await w.open();
    await w.send("Ich brauche ein Schild für unsere Hochzeit");
    await flush();
    const form = w.shadow.querySelector("form")!;
    form.querySelector<HTMLInputElement>('input[name="name"]')!.value = "Anna";
    form.querySelector<HTMLInputElement>('input[name="email"]')!.value = "anna@example.com";
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    await flush();

    expect(w.shadow.querySelector('[role="status"]')!.textContent).toContain("info@arthena.se");
    const mail = w.shadow.querySelector<HTMLAnchorElement>("a.mail")!;
    const href = mail.getAttribute("href")!;
    expect(href.startsWith("mailto:info@arthena.se?subject=")).toBe(true);
    expect(decodeURIComponent(href)).toContain("Hochzeitsschild");
    expect(decodeURIComponent(href)).toContain("anna@example.com");
    expect(mail.textContent).toContain("Mail-App");
    // Inget ärende markeras som skickat när formuläret stoppades.
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("efter sidbyte kan kunden öppna kundtjänstformuläret igen från historiken", async () => {
    localStorage.setItem("arthena_chat_key", "abcdefghijklmnopqrstuvwx");
    fetchMock.mockResolvedValueOnce(jsonResponse({
      ok: true, conversationId: "c7",
      messages: [
        { role: "user", parts: [{ type: "text", text: "Rahmen kaputt" }] },
        { role: "assistant", parts: [
          { type: "text", text: "Das tut mir leid." },
          { type: "contact_form", topic: "damage", summary: "Mein Rahmen ist kaputt." },
        ] },
      ],
    }));
    const w = W.mount(host, config, { fetch: fetchMock });
    await w.open();
    await flush();
    expect(w.shadow.querySelector("form")).toBeNull();
    const btn = w.shadow.querySelector<HTMLButtonElement>("button.reopen")!;
    expect(btn.textContent).toContain("Kundenservice");
    btn.click();
    expect(w.shadow.querySelector<HTMLTextAreaElement>("form textarea")!.value).toBe("Mein Rahmen ist kaputt.");
    expect(w.shadow.querySelector("button.reopen")).toBeNull();
  });

  it("visar orderstatus med steg och spårningslänk", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      ok: true, conversationId: "c3",
      message: { role: "assistant", parts: [
        { type: "text", text: "Deine Bestellung ist unterwegs." },
        { type: "order", name: "#1384", stage: "shipped", tracking: { url: "https://track.example/1", number: "X1", carrier: "DHL" } },
      ] },
    }));
    const w = W.mount(host, config, { fetch: fetchMock });
    await w.open();
    await w.send("Bestellung #1384, anna@example.com");
    await flush();
    const on = [...w.shadow.querySelectorAll(".step.on")].map((s) => s.textContent);
    expect(on).toEqual(["Eingegangen", "Im Druck", "Versendet"]);
    const track = w.shadow.querySelector<HTMLAnchorElement>('a.btn[target="_blank"]')!;
    expect(track.href).toBe("https://track.example/1");
    expect(track.rel).toContain("noopener");
  });

  it("felkoder visas som begripliga meddelanden", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ ok: false, code: "rate_limited" }));
    const w = W.mount(host, { ...config, locale: "sv", root: "/" }, { fetch: fetchMock });
    await w.open();
    await w.send("Hej");
    await flush();
    expect(w.shadow.querySelector(".err")!.textContent).toContain("många meddelanden");
  });

  it("rensa chatten tar bort nyckeln och börjar om", async () => {
    localStorage.setItem("arthena_chat_key", "abcdefghijklmnopqrstuvwx");
    fetchMock.mockResolvedValue(jsonResponse({ ok: true, conversationId: null, messages: [] }));
    const w = W.mount(host, { ...config, locale: "sv", root: "/" }, { fetch: fetchMock });
    await w.open();
    await flush();
    (w.shadow.querySelector('.confirm .btn:not(.ghost)') as HTMLButtonElement).click();
    await flush();
    expect(localStorage.getItem("arthena_chat_key")).toBeNull();
    expect(w.shadow.querySelector(".list")!.textContent).toContain("Hej! Jag heter Anders");
    expect(fetchMock.mock.calls.some((c) => JSON.parse(c[1].body).action === "clear")).toBe(true);
  });
});
