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

  // Hjälpbubblan är avstängd här och testas för sig längre ned.
  const config = { endpoint: "https://example.supabase.co/functions/v1/chat", locale: "de", country: "DE", root: "/de-de", product: "karttavla", nudgeAfter: "0" };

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

    const card = w.shadow.querySelector("a.card")!;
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

  it("ärendeformuläret skickas till chattens server med namn, mejl och ärendetyp", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c2",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "damage", summary: "Rahmen beschädigt" }] },
      }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, delivered: true }));
    const w = W.mount(host, config, { fetch: fetchMock });
    await w.open();
    await w.send("Mein Bild ist kaputt angekommen");
    await flush();

    const form = w.shadow.querySelector("form")!;
    const name = form.querySelector('input[name="name"]')!;
    const email = form.querySelector('input[name="email"]')!;
    expect(form.querySelector("textarea")!.value).toBe("Rahmen beschädigt");

    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    expect(w.shadow.querySelector('[role="status"]')!.textContent).toMatch(/Namen/);

    name.value = "Anna";
    email.value = "anna@example.com";
    // Vid skada krävs ordernumret.
    const order = form.querySelector('input[name="order"]') as HTMLInputElement;
    expect(form.querySelector(`label[for="${order.id}"]`)!.textContent).toBe("Bestellnummer");
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    expect(w.shadow.querySelector('[role="status"]')!.textContent).toMatch(/Bestellnummer ein/);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    order.value = "1384";
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    await flush();

    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe(config.endpoint);
    expect(JSON.parse(init.body)).toMatchObject({
      action: "ticket", conversationId: "c2", name: "Anna", email: "anna@example.com",
      topic: "damage", message: "Rahmen beschädigt", includeTranscript: true, locale: "de", country: "DE",
      orderNumber: "#1384",
    });
    expect(w.shadow.textContent).toContain("Danke!");
    expect(w.shadow.querySelector("form")).toBeNull();
    // Shopifys kontaktformulär används inte (robotskyddet stoppar det).
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("/contact"))).toBe(false);
  });

  it("går ärendet inte att skicka kan kunden öppna mejlappen med allt ifyllt", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c6",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "custom_order", summary: "Hochzeitsschild" }] },
      }))
      .mockResolvedValueOnce(jsonResponse({ ok: false, code: "rate_limited" }));
    const w = W.mount(host, config, { fetch: fetchMock });
    await w.open();
    await w.send("Ich brauche ein Schild für unsere Hochzeit");
    await flush();
    const form = w.shadow.querySelector("form")!;
    form.querySelector('input[name="name"]')!.value = "Anna";
    form.querySelector('input[name="email"]')!.value = "anna@example.com";
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    await flush();

    expect(w.shadow.querySelector('[role="status"]')!.textContent).toContain("info@arthena.se");
    const mail = w.shadow.querySelector("a.mail")!;
    const href = mail.getAttribute("href")!;
    expect(href.startsWith("mailto:info@arthena.se?subject=")).toBe(true);
    expect(decodeURIComponent(href)).toContain("Hochzeitsschild");
    expect(decodeURIComponent(href)).toContain("anna@example.com");
    expect(mail.textContent).toContain("Mail-App");
    // Inget ärende markeras som skickat när formuläret stoppades.
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  async function openCustomForm(w: { open: () => Promise<void>; send: (t: string) => Promise<void>; shadow: ShadowRoot }) {
    await w.open();
    await w.send("Ich möchte ein eigenes Hochzeitsschild bestellen");
    await flush();
    const form = w.shadow.querySelector("form")!;
    (form.querySelector('input[name="name"]') as HTMLInputElement).value = "Anna";
    (form.querySelector('input[name="email"]') as HTMLInputElement).value = "anna@example.com";
    return form;
  }

  function pick(form: HTMLFormElement, files: File[]) {
    const picker = form.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(picker, "files", { value: files, configurable: true });
    picker.dispatchEvent(new Event("change"));
  }

  const jpeg = (name: string) => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])], name, { type: "image/jpeg" });

  it("kunden kan bifoga bilder, som skickas med ärendet", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c8",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "custom_order", summary: "Hochzeitsschild mit unseren Namen" }] },
      }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, delivered: true }));
    const w = W.mount(host, config, { fetch: fetchMock });
    const form = await openCustomForm(w);
    expect(form.querySelector(".files button")!.textContent).toBe("Bilder anhängen");

    pick(form, [jpeg("skiss.jpg"), new File(["hej"], "anteckning.txt", { type: "text/plain" })]);
    expect(Array.from(form.querySelectorAll(".files li span")).map((s) => s.textContent)).toEqual(["skiss.jpg"]);
    expect(w.shadow.querySelector('[role="status"]')!.textContent).toMatch(/nur Bilder/);

    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const sent = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(sent).toMatchObject({ action: "ticket", topic: "custom_order", message: "Hochzeitsschild mit unseren Namen" });
    expect(sent.images).toEqual([{ name: "skiss.jpg", data: btoa(String.fromCharCode(0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4)) }]);
    await vi.waitFor(() => expect(w.shadow.textContent).toContain("Danke!"));
    expect(w.shadow.textContent).not.toContain("nicht angekommen");
  });

  it("högst 5 bilder, och kom bilderna inte fram får kunden veta det", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c9",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "damage", summary: "Glas gesprungen" }] },
      }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, delivered: false }));
    const w = W.mount(host, config, { fetch: fetchMock });
    const form = await openCustomForm(w);
    (form.querySelector('input[name="order"]') as HTMLInputElement).value = "#1400";
    pick(form, Array.from({ length: 6 }, (_, i) => jpeg(`bild${i + 1}.jpg`)));
    expect(form.querySelectorAll(".files li")).toHaveLength(5);
    expect(w.shadow.querySelector('[role="status"]')!.textContent).toMatch(/bis zu 5 Bilder/);
    expect((form.querySelector(".files > button") as HTMLButtonElement).hidden).toBe(true);

    // Ta bort en bild.
    (form.querySelector(".files li button") as HTMLButtonElement).click();
    expect(form.querySelectorAll(".files li")).toHaveLength(4);
    expect((form.querySelector(".files > button") as HTMLButtonElement).hidden).toBe(false);

    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).images).toHaveLength(4);
    await vi.waitFor(() => expect(w.shadow.textContent).toContain("Bilder sind nicht angekommen"));
  });

  it("skickades ärendet utan bilagorna får kunden skicka bilderna som svar", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c10",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "custom_order", summary: "Skylt" }] },
      }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, delivered: true, imagesDelivered: false }));
    const w = W.mount(host, config, { fetch: fetchMock });
    const form = await openCustomForm(w);
    pick(form, [jpeg("skiss.jpg")]);
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await vi.waitFor(() => expect(w.shadow.textContent).toContain("Bilder sind nicht angekommen"));
  });

  it("ordernumret fylls i från chatten och är frivilligt vid betalning", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c11",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "order_change", summary: "Adresse ändern", orderNumber: "#1402" }] },
      }))
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c11",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "payment", summary: "Zahlung" }] },
      }))
      .mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c11",
        message: { role: "assistant", parts: [{ type: "contact_form", topic: "custom_order", summary: "Schild" }] },
      }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, delivered: true }));
    const w = W.mount(host, config, { fetch: fetchMock });
    await w.open();
    await w.send("Ich möchte meine Adresse ändern");
    await w.send("Frage zur Zahlung");
    await w.send("Eigenes Schild");
    await flush();
    const forms = Array.from(w.shadow.querySelectorAll("form") as NodeListOf<HTMLFormElement>);
    expect((forms[0].querySelector('input[name="order"]') as HTMLInputElement).value).toBe("#1402");
    const payOrder = forms[1].querySelector('input[name="order"]') as HTMLInputElement;
    expect(forms[1].querySelector(`label[for="${payOrder.id}"]`)!.textContent).toBe("Bestellnummer (falls vorhanden)");
    expect(forms[2].querySelector('input[name="order"]')).toBeNull();

    // Betalning utan ordernummer går att skicka.
    (forms[1].querySelector('input[name="name"]') as HTMLInputElement).value = "Anna";
    (forms[1].querySelector('input[name="email"]') as HTMLInputElement).value = "anna@example.com";
    forms[1].dispatchEvent(new Event("submit", { cancelable: true }));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));
    const sent = JSON.parse(fetchMock.mock.calls[3][1].body);
    expect(sent.topic).toBe("payment");
    expect(sent.orderNumber).toBeUndefined();
  });

  describe("hjälpbubblan", () => {
    const nudgeConfig = { ...config, nudgeAfter: "45" };
    afterEach(() => {
      vi.useRealTimers();
      sessionStorage.clear();
      delete (window as unknown as { Shopify?: unknown }).Shopify;
    });

    it("visas efter 45 sekunder, öppnar chatten och försvinner av sig själv", () => {
      vi.useFakeTimers();
      const w = W.mount(host, nudgeConfig, { fetch: fetchMock });
      vi.advanceTimersByTime(44_000);
      expect(w.shadow.querySelector(".nudge")).toBeNull();
      vi.advanceTimersByTime(2_000);
      const nudge = w.shadow.querySelector(".nudge")!;
      expect(nudge.textContent).toContain("Brauchst du Hilfe? Frag Anders");
      // Inget sparas utan samtycke till inställningscookies.
      expect(sessionStorage.length).toBe(0);
      (nudge.querySelector(".nt") as HTMLButtonElement).click();
      expect(w.shadow.querySelector(".nudge")).toBeNull();
      expect((w.shadow.querySelector(".panel") as HTMLElement).hidden).toBe(false);

      const w2Host = document.createElement("div");
      document.body.appendChild(w2Host);
      const w2 = W.mount(w2Host, nudgeConfig, { fetch: fetchMock });
      vi.advanceTimersByTime(46_000);
      expect(w2.shadow.querySelector(".nudge")).not.toBeNull();
      vi.advanceTimersByTime(15_000);
      expect(w2.shadow.querySelector(".nudge")).toBeNull();
      w2Host.remove();
    });

    it("visas inte för den som redan chattat, inte när den är avstängd och bara en gång per besök med samtycke", () => {
      vi.useFakeTimers();
      localStorage.setItem("arthena_chat_key", "abcdefghijklmnopqrstuvwx");
      const chatted = W.mount(host, nudgeConfig, { fetch: fetchMock });
      vi.advanceTimersByTime(60_000);
      expect(chatted.shadow.querySelector(".nudge")).toBeNull();
      localStorage.clear();

      const offHost = document.createElement("div");
      document.body.appendChild(offHost);
      const off = W.mount(offHost, { ...nudgeConfig, nudgeAfter: "0" }, { fetch: fetchMock });
      vi.advanceTimersByTime(60_000);
      expect(off.shadow.querySelector(".nudge")).toBeNull();
      offHost.remove();

      (window as unknown as { Shopify: unknown }).Shopify = { customerPrivacy: { preferencesProcessingAllowed: () => true } };
      const aHost = document.createElement("div");
      document.body.appendChild(aHost);
      const a = W.mount(aHost, nudgeConfig, { fetch: fetchMock });
      vi.advanceTimersByTime(46_000);
      const nudge = a.shadow.querySelector(".nudge")!;
      expect(nudge).not.toBeNull();
      (nudge.querySelector(".nx") as HTMLButtonElement).click();
      expect(a.shadow.querySelector(".nudge")).toBeNull();
      expect(sessionStorage.getItem("arthena_chat_nudged")).toBe("1");
      aHost.remove();

      const bHost = document.createElement("div");
      document.body.appendChild(bHost);
      const b = W.mount(bHost, nudgeConfig, { fetch: fetchMock });
      vi.advanceTimersByTime(60_000);
      expect(b.shadow.querySelector(".nudge")).toBeNull();
      bHost.remove();
    });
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
    const btn = w.shadow.querySelector("button.reopen")!;
    expect(btn.textContent).toContain("Kundenservice");
    btn.click();
    expect(w.shadow.querySelector("form textarea")!.value).toBe("Mein Rahmen ist kaputt.");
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
    const track = w.shadow.querySelector('a.btn[target="_blank"]')!;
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
  describe("avbokning", () => {
    const sv = { ...config, locale: "sv", root: "/" };
    const future = () => new Date(Date.now() + 10 * 60_000).toISOString();
    const offerReply = (expiresAt = future()) => jsonResponse({
      ok: true, conversationId: "c9",
      message: { role: "assistant", parts: [
        { type: "text", text: "Ordern har inte gått till tryck. Bekräfta i rutan." },
        { type: "cancel_offer", id: "11111111-2222-4333-8444-555555555555", name: "#1384", expiresAt },
      ] },
    });

    it("rutan avbokar först när kunden trycker på knappen", async () => {
      fetchMock
        .mockResolvedValueOnce(offerReply())
        .mockResolvedValueOnce(jsonResponse({ ok: true, outcome: "cancelled", part: { type: "cancel_result", id: "11111111-2222-4333-8444-555555555555", name: "#1384", outcome: "cancelled" } }));
      const w = W.mount(host, sv, { fetch: fetchMock });
      await w.open();
      await w.send("Jag vill avboka #1384, anna@example.com");
      await flush();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const box = [...w.shadow.querySelectorAll(".box")].find((b) => b.textContent!.includes("Avboka order #1384?"))!;
      expect(box.textContent).toContain("hela beloppet");
      expect(box.textContent).toContain("går inte att ångra");
      // Rutan ligger efter Anders text.
      expect(w.shadow.querySelector(".list")!.lastElementChild).toBe(box);

      const [yes] = [...box.querySelectorAll("button")] as HTMLButtonElement[];
      expect(yes.textContent).toBe("Ja, avboka ordern");
      yes.click();
      await flush();
      await flush();
      const body = JSON.parse(fetchMock.mock.calls[1][1].body);
      expect(body).toMatchObject({ action: "cancel", conversationId: "c9", cancellationId: "11111111-2222-4333-8444-555555555555" });
      expect(body.decline).toBeUndefined();
      expect(box.querySelector("button")).toBeNull();
      expect(w.shadow.querySelector(".list")!.textContent).toContain("Order #1384 är avbokad.");
    });

    it("Nej behåller ordern och säger det till servern", async () => {
      fetchMock
        .mockResolvedValueOnce(offerReply())
        .mockResolvedValueOnce(jsonResponse({ ok: true, outcome: "kept", part: { type: "cancel_result", id: "11111111-2222-4333-8444-555555555555", name: "#1384", outcome: "kept" } }));
      const w = W.mount(host, sv, { fetch: fetchMock });
      await w.open();
      await w.send("Avboka #1384");
      await flush();
      const no = [...w.shadow.querySelectorAll(".box button")].find((b) => b.textContent === "Nej, behåll den") as HTMLButtonElement;
      no.click();
      await flush();
      await flush();
      expect(JSON.parse(fetchMock.mock.calls[1][1].body).decline).toBe(true);
      expect(w.shadow.querySelector(".list")!.textContent).toContain("order #1384 ligger kvar");
    });

    it("fel: ordern är inte avbokad, knapparna går att trycka igen", async () => {
      fetchMock
        .mockResolvedValueOnce(offerReply())
        .mockResolvedValueOnce(jsonResponse({ ok: false, code: "error" }));
      const w = W.mount(host, sv, { fetch: fetchMock });
      await w.open();
      await w.send("Avboka #1384");
      await flush();
      const yes = w.shadow.querySelector(".box .actions .btn") as HTMLButtonElement;
      yes.click();
      await flush();
      await flush();
      expect(yes.disabled).toBe(false);
      expect(w.shadow.querySelector(".box [role=status]")!.textContent).toContain("inte avbokad");
    });

    it("för sent och tekniskt fel visas på kundens språk, med formuläret vid fel", async () => {
      fetchMock
        .mockResolvedValueOnce(offerReply())
        .mockResolvedValueOnce(jsonResponse({ ok: true, outcome: "error", part: { type: "cancel_result", id: "11111111-2222-4333-8444-555555555555", name: "#1384", outcome: "error" } }));
      const w = W.mount(host, config, { fetch: fetchMock });
      await w.open();
      await w.send("Bestellung #1384 stornieren");
      await flush();
      expect(w.shadow.querySelector(".box h4")!.textContent).toBe("Bestellung #1384 stornieren?");
      (w.shadow.querySelector(".box .actions .btn") as HTMLButtonElement).click();
      await flush();
      await flush();
      expect(w.shadow.querySelector(".list")!.textContent).toContain("ist nicht storniert");
      const reopen = w.shadow.querySelector("button.reopen") as HTMLButtonElement;
      reopen.click();
      const order = w.shadow.querySelector('form input[name="order"]') as HTMLInputElement;
      expect(order.value).toBe("#1384");
    });

    it("efter sidbyte: avgjorda rutor visar bara resultatet och utgångna rutor saknar knappar", async () => {
      localStorage.setItem("arthena_chat_key", "abcdefghijklmnopqrstuvwx");
      fetchMock.mockResolvedValueOnce(jsonResponse({
        ok: true, conversationId: "c9",
        messages: [
          { role: "assistant", parts: [{ type: "cancel_offer", id: "aaaaaaaa-2222-4333-8444-555555555555", name: "#1384", expiresAt: future() }] },
          { role: "assistant", parts: [{ type: "cancel_result", id: "aaaaaaaa-2222-4333-8444-555555555555", name: "#1384", outcome: "too_late" }] },
          { role: "assistant", parts: [{ type: "cancel_offer", id: "bbbbbbbb-2222-4333-8444-555555555555", name: "#1390", expiresAt: new Date(Date.now() - 1000).toISOString() }] },
        ],
      }));
      const w = W.mount(host, sv, { fetch: fetchMock });
      await w.open();
      await flush();
      const text = w.shadow.querySelector(".list")!.textContent!;
      expect(text).not.toContain("Avboka order #1384?");
      expect(text).toContain("Order #1384 hann gå till tryck");
      expect(text).toContain("Avboka order #1390?");
      expect(text).toContain("Tiden för att bekräfta gick ut");
      expect(w.shadow.querySelector(".box .actions")).toBeNull();
    });
  });
});
