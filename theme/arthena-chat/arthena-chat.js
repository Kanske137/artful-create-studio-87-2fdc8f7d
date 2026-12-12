// Arthena kundchatt – widget för butikens tema.
//
// Källkod: editor-repot theme/arthena-chat/arthena-chat.js (testas i
// src/test/arthena-chat-widget.test.ts). Kopieras oförändrad till temats
// assets/arthena-chat.js och laddas av snippets/arthena-chat.liquid.
//
// Principer:
// - Laddas efter sidan och ritar bara en liten knapp tills kunden öppnar chatten.
// - Inget sparas i webbläsaren förrän kunden skickar sitt första meddelande.
// - Allt i Shadow DOM, så temats CSS och chattens CSS påverkar inte varandra.
// - Länkar i svar tillåts bara som relativa sökvägar i butiken (servern
//   kontrollerar dem också). Produkter visas som kort från servern.

const STRINGS = {
  sv: {
    launcher: "Öppna chatten", title: "Arthena kundtjänst", subtitle: "AI-assistent",
    greeting: "Hej! Jag är Arthenas AI-assistent. Jag hjälper dig hitta rätt tavla eller present, svarar på frågor om material, priser och leverans, och kollar status på din order.",
    disclaimer: "Du chattar med en AI. Svaren kan ibland bli fel. Vid viktiga ärenden hjälper vår kundtjänst dig via mejl.",
    chips: ["Hjälp mig hitta en present", "Var är min order?", "Hur lång är leveranstiden?"],
    placeholder: "Skriv ditt meddelande…", send: "Skicka", close: "Stäng chatten", clear: "Rensa chatten",
    clearConfirm: "Vill du rensa chatten? Det går inte att ångra.", clearYes: "Rensa", cancel: "Avbryt",
    typing: "Skriver…", privacy: "Chatten sparas i 90 dagar.", privacyLink: "Integritetspolicy",
    from: "Från", view: "Visa", order: "Order",
    stages: { received: "Mottagen", production: "I tryck", shipped: "Skickad", delivered: "Levererad", cancelled: "Avbruten" },
    track: "Spåra paketet", trackingNo: "Spårningsnummer",
    formTitle: "Skicka till kundtjänst", name: "Namn", email: "Mejl", message: "Meddelande",
    attach: "Skicka med chatten, så ser vi vad vi har pratat om", submit: "Skicka", sending: "Skickar…",
    sent: "Tack! Vi svarar via mejl, vanligtvis inom 1–2 arbetsdagar.",
    formError: "Formuläret gick inte att skicka. Mejla oss i stället på info@arthena.se.",
    formInvalid: "Fyll i namn, en giltig mejladress och ett meddelande.",
    errRate: "Du har skickat många meddelanden i dag. Försök igen i morgon eller mejla info@arthena.se.",
    errLong: "Meddelandet är för långt. Korta ner det till högst 800 tecken.",
    errDown: "Chatten är inte tillgänglig just nu. Mejla oss på info@arthena.se så hjälper vi dig.",
    errNet: "Kunde inte nå chatten. Kontrollera uppkopplingen och försök igen.",
    topics: { damage: "Skada eller reklamation", custom_order: "Skräddarsydd beställning", order_change: "Ändra eller avboka order", payment: "Betalning", other: "Fråga" },
    subject: "Kundchatten", you: "Kund", bot: "Assistent",
  },
  en: {
    launcher: "Open chat", title: "Arthena customer service", subtitle: "AI assistant",
    greeting: "Hi! I'm Arthena's AI assistant. I can help you find the right print or gift, answer questions about materials, prices and delivery, and check the status of your order.",
    disclaimer: "You are chatting with an AI. Answers can sometimes be wrong. For important matters, our customer service will help you by email.",
    chips: ["Help me find a gift", "Where is my order?", "How long is delivery?"],
    placeholder: "Write your message…", send: "Send", close: "Close chat", clear: "Clear chat",
    clearConfirm: "Clear the chat? This can't be undone.", clearYes: "Clear", cancel: "Cancel",
    typing: "Typing…", privacy: "Chats are stored for 90 days.", privacyLink: "Privacy policy",
    from: "From", view: "View", order: "Order",
    stages: { received: "Received", production: "Printing", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" },
    track: "Track parcel", trackingNo: "Tracking number",
    formTitle: "Send to customer service", name: "Name", email: "Email", message: "Message",
    attach: "Include the chat so we can see what we talked about", submit: "Send", sending: "Sending…",
    sent: "Thank you! We'll reply by email, usually within 1–2 working days.",
    formError: "The form could not be sent. Please email us at info@arthena.se instead.",
    formInvalid: "Please enter your name, a valid email address and a message.",
    errRate: "You have sent many messages today. Please try again tomorrow or email info@arthena.se.",
    errLong: "Your message is too long. Please keep it under 800 characters.",
    errDown: "The chat isn't available right now. Email us at info@arthena.se and we'll help you.",
    errNet: "Couldn't reach the chat. Check your connection and try again.",
    topics: { damage: "Damage or complaint", custom_order: "Custom order", order_change: "Change or cancel order", payment: "Payment", other: "Question" },
    subject: "Customer chat", you: "Customer", bot: "Assistant",
  },
  da: {
    launcher: "Åbn chatten", title: "Arthena kundeservice", subtitle: "AI-assistent",
    greeting: "Hej! Jeg er Arthenas AI-assistent. Jeg hjælper dig med at finde det rigtige billede eller den rigtige gave, svarer på spørgsmål om materialer, priser og levering og tjekker status på din ordre.",
    disclaimer: "Du chatter med en AI. Svarene kan nogle gange være forkerte. Ved vigtige sager hjælper vores kundeservice dig via e-mail.",
    chips: ["Hjælp mig med at finde en gave", "Hvor er min ordre?", "Hvor lang er leveringstiden?"],
    placeholder: "Skriv din besked…", send: "Send", close: "Luk chatten", clear: "Ryd chatten",
    clearConfirm: "Vil du rydde chatten? Det kan ikke fortrydes.", clearYes: "Ryd", cancel: "Annuller",
    typing: "Skriver…", privacy: "Chatten gemmes i 90 dage.", privacyLink: "Privatlivspolitik",
    from: "Fra", view: "Se", order: "Ordre",
    stages: { received: "Modtaget", production: "Trykkes", shipped: "Afsendt", delivered: "Leveret", cancelled: "Annulleret" },
    track: "Følg pakken", trackingNo: "Trackingnummer",
    formTitle: "Send til kundeservice", name: "Navn", email: "E-mail", message: "Besked",
    attach: "Send chatten med, så vi kan se, hvad vi har talt om", submit: "Send", sending: "Sender…",
    sent: "Tak! Vi svarer via e-mail, normalt inden for 1–2 hverdage.",
    formError: "Formularen kunne ikke sendes. Skriv i stedet til info@arthena.se.",
    formInvalid: "Udfyld navn, en gyldig e-mailadresse og en besked.",
    errRate: "Du har sendt mange beskeder i dag. Prøv igen i morgen, eller skriv til info@arthena.se.",
    errLong: "Beskeden er for lang. Gør den kortere end 800 tegn.",
    errDown: "Chatten er ikke tilgængelig lige nu. Skriv til info@arthena.se, så hjælper vi dig.",
    errNet: "Kunne ikke få forbindelse til chatten. Tjek din forbindelse, og prøv igen.",
    topics: { damage: "Skade eller reklamation", custom_order: "Specialbestilling", order_change: "Ændre eller annullere ordre", payment: "Betaling", other: "Spørgsmål" },
    subject: "Kundechat", you: "Kunde", bot: "Assistent",
  },
  fi: {
    launcher: "Avaa chat", title: "Arthena asiakaspalvelu", subtitle: "Tekoälyavustaja",
    greeting: "Hei! Olen Arthenan tekoälyavustaja. Autan sinua löytämään sopivan taulun tai lahjan, vastaan kysymyksiin materiaaleista, hinnoista ja toimituksesta sekä tarkistan tilauksesi tilan.",
    disclaimer: "Keskustelet tekoälyn kanssa. Vastaukset voivat joskus olla virheellisiä. Tärkeissä asioissa asiakaspalvelumme auttaa sinua sähköpostitse.",
    chips: ["Auta minua löytämään lahja", "Missä tilaukseni on?", "Kuinka kauan toimitus kestää?"],
    placeholder: "Kirjoita viestisi…", send: "Lähetä", close: "Sulje chat", clear: "Tyhjennä chat",
    clearConfirm: "Haluatko tyhjentää chatin? Tätä ei voi perua.", clearYes: "Tyhjennä", cancel: "Peruuta",
    typing: "Kirjoittaa…", privacy: "Chat säilytetään 90 päivää.", privacyLink: "Tietosuojakäytäntö",
    from: "Alkaen", view: "Näytä", order: "Tilaus",
    stages: { received: "Vastaanotettu", production: "Painossa", shipped: "Lähetetty", delivered: "Toimitettu", cancelled: "Peruttu" },
    track: "Seuraa pakettia", trackingNo: "Seurantanumero",
    formTitle: "Lähetä asiakaspalveluun", name: "Nimi", email: "Sähköposti", message: "Viesti",
    attach: "Liitä chat mukaan, niin näemme, mistä puhuimme", submit: "Lähetä", sending: "Lähetetään…",
    sent: "Kiitos! Vastaamme sähköpostitse, yleensä 1–2 arkipäivän kuluessa.",
    formError: "Lomaketta ei voitu lähettää. Kirjoita meille osoitteeseen info@arthena.se.",
    formInvalid: "Täytä nimi, kelvollinen sähköpostiosoite ja viesti.",
    errRate: "Olet lähettänyt tänään paljon viestejä. Yritä huomenna uudelleen tai kirjoita osoitteeseen info@arthena.se.",
    errLong: "Viesti on liian pitkä. Lyhennä se alle 800 merkkiin.",
    errDown: "Chat ei ole juuri nyt käytettävissä. Kirjoita osoitteeseen info@arthena.se, niin autamme.",
    errNet: "Chattiin ei saatu yhteyttä. Tarkista yhteys ja yritä uudelleen.",
    topics: { damage: "Vaurio tai reklamaatio", custom_order: "Erikoistilaus", order_change: "Tilauksen muutos tai peruutus", payment: "Maksu", other: "Kysymys" },
    subject: "Asiakaschat", you: "Asiakas", bot: "Avustaja",
  },
  de: {
    launcher: "Chat öffnen", title: "Arthena Kundenservice", subtitle: "KI-Assistent",
    greeting: "Hallo! Ich bin der KI-Assistent von Arthena. Ich helfe dir, das passende Bild oder Geschenk zu finden, beantworte Fragen zu Materialien, Preisen und Lieferung und prüfe den Status deiner Bestellung.",
    disclaimer: "Du chattest mit einer KI. Antworten können manchmal falsch sein. Bei wichtigen Anliegen hilft dir unser Kundenservice per E-Mail.",
    chips: ["Hilf mir, ein Geschenk zu finden", "Wo ist meine Bestellung?", "Wie lange dauert die Lieferung?"],
    placeholder: "Schreib deine Nachricht…", send: "Senden", close: "Chat schließen", clear: "Chat löschen",
    clearConfirm: "Chat löschen? Das lässt sich nicht rückgängig machen.", clearYes: "Löschen", cancel: "Abbrechen",
    typing: "Schreibt…", privacy: "Chats werden 90 Tage gespeichert.", privacyLink: "Datenschutzerklärung",
    from: "Ab", view: "Ansehen", order: "Bestellung",
    stages: { received: "Eingegangen", production: "Im Druck", shipped: "Versendet", delivered: "Zugestellt", cancelled: "Storniert" },
    track: "Sendung verfolgen", trackingNo: "Sendungsnummer",
    formTitle: "An den Kundenservice senden", name: "Name", email: "E-Mail", message: "Nachricht",
    attach: "Chat mitsenden, damit wir sehen, worüber wir gesprochen haben", submit: "Senden", sending: "Wird gesendet…",
    sent: "Danke! Wir antworten per E-Mail, meist innerhalb von 1–2 Werktagen.",
    formError: "Das Formular konnte nicht gesendet werden. Schreib uns bitte an info@arthena.se.",
    formInvalid: "Bitte gib deinen Namen, eine gültige E-Mail-Adresse und eine Nachricht ein.",
    errRate: "Du hast heute viele Nachrichten gesendet. Versuch es morgen wieder oder schreib an info@arthena.se.",
    errLong: "Die Nachricht ist zu lang. Bitte kürze sie auf höchstens 800 Zeichen.",
    errDown: "Der Chat ist gerade nicht verfügbar. Schreib uns an info@arthena.se, wir helfen dir gern.",
    errNet: "Der Chat ist nicht erreichbar. Prüf deine Verbindung und versuch es erneut.",
    topics: { damage: "Schaden oder Reklamation", custom_order: "Sonderanfertigung", order_change: "Bestellung ändern oder stornieren", payment: "Zahlung", other: "Frage" },
    subject: "Kundenchat", you: "Kunde", bot: "Assistent",
  },
  fr: {
    launcher: "Ouvrir le chat", title: "Service client Arthena", subtitle: "Assistant IA",
    greeting: "Bonjour ! Je suis l'assistant IA d'Arthena. Je vous aide à trouver le tableau ou le cadeau idéal, je réponds à vos questions sur les matériaux, les prix et la livraison, et je vérifie le statut de votre commande.",
    disclaimer: "Vous échangez avec une IA. Les réponses peuvent parfois être erronées. Pour les demandes importantes, notre service client vous aide par e-mail.",
    chips: ["Aidez-moi à trouver un cadeau", "Où est ma commande ?", "Quel est le délai de livraison ?"],
    placeholder: "Écrivez votre message…", send: "Envoyer", close: "Fermer le chat", clear: "Effacer le chat",
    clearConfirm: "Effacer le chat ? Cette action est définitive.", clearYes: "Effacer", cancel: "Annuler",
    typing: "Rédaction…", privacy: "Les échanges sont conservés 90 jours.", privacyLink: "Politique de confidentialité",
    from: "À partir de", view: "Voir", order: "Commande",
    stages: { received: "Reçue", production: "En impression", shipped: "Expédiée", delivered: "Livrée", cancelled: "Annulée" },
    track: "Suivre le colis", trackingNo: "Numéro de suivi",
    formTitle: "Envoyer au service client", name: "Nom", email: "E-mail", message: "Message",
    attach: "Joindre le chat pour que nous voyions notre échange", submit: "Envoyer", sending: "Envoi…",
    sent: "Merci ! Nous vous répondrons par e-mail, généralement sous 1 à 2 jours ouvrés.",
    formError: "Le formulaire n'a pas pu être envoyé. Écrivez-nous plutôt à info@arthena.se.",
    formInvalid: "Veuillez saisir votre nom, une adresse e-mail valide et un message.",
    errRate: "Vous avez envoyé beaucoup de messages aujourd'hui. Réessayez demain ou écrivez à info@arthena.se.",
    errLong: "Votre message est trop long. Limitez-le à 800 caractères.",
    errDown: "Le chat n'est pas disponible pour le moment. Écrivez-nous à info@arthena.se, nous vous aiderons.",
    errNet: "Impossible de joindre le chat. Vérifiez votre connexion et réessayez.",
    topics: { damage: "Dommage ou réclamation", custom_order: "Commande sur mesure", order_change: "Modifier ou annuler une commande", payment: "Paiement", other: "Question" },
    subject: "Chat client", you: "Client", bot: "Assistant",
  },
};

const KEY_STORE = "arthena_chat_key";
const CONV_STORE = "arthena_chat_conv";
const MAX_CHARS = 800;
const STAGES = ["received", "production", "shipped", "delivered"];

export function strings(locale) {
  const l = String(locale || "sv").toLowerCase().slice(0, 2);
  return STRINGS[l] || STRINGS.en;
}

function storageGet(k) {
  try { return window.localStorage.getItem(k); } catch { return null; }
}
function storageSet(k, v) {
  try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch { /* privat läge */ }
}

function newKey() {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Säker liten markdown: radbrytningar, punktlistor och länkar inom butiken. */
export function renderText(text) {
  const lines = escapeHtml(String(text ?? "").replace(/\*\*(.+?)\*\*/g, "$1")).split("\n");
  const out = [];
  let list = [];
  const flush = () => { if (list.length) { out.push(`<ul>${list.map((l) => `<li>${l}</li>`).join("")}</ul>`); list = []; } };
  for (const raw of lines) {
    const line = linkify(raw);
    const m = line.match(/^\s*[-•]\s+(.*)$/);
    if (m) list.push(m[1]);
    else { flush(); if (line.trim()) out.push(`<p>${line}</p>`); }
  }
  flush();
  return out.join("");
}

function linkify(escapedLine) {
  return escapedLine.replace(/\[([^\]]{1,120})\]\(([^)\s]{1,300})\)/g, (m, label, href) => {
    const h = href.replace(/&amp;/g, "&");
    if (/^\/(?!\/)[A-Za-z0-9/_\-.?=&%]*$/.test(h)) return `<a href="${escapeHtml(h)}">${label}</a>`;
    if (/^mailto:info@arthena\.se$/i.test(h)) return `<a href="mailto:info@arthena.se">${label}</a>`;
    return label;
  });
}

const CSS = `
:host { all: initial; font-family: inherit; color: #171717; }
* { box-sizing: border-box; font-family: inherit; }
.launcher { position: fixed; right: 16px; bottom: var(--ac-bottom, 16px); z-index: 9000; width: 54px; height: 54px; border-radius: 50%;
  border: 0; background: #171717; color: #fff; cursor: pointer; display: grid; place-items: center;
  box-shadow: 0 6px 20px rgba(0,0,0,.18); transition: transform .15s ease; padding: 0; }
.launcher:hover { transform: translateY(-1px); }
.launcher:focus-visible, button:focus-visible, a:focus-visible, textarea:focus-visible, input:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
.launcher svg { width: 24px; height: 24px; }
.dot { position: absolute; top: 6px; right: 6px; width: 10px; height: 10px; border-radius: 50%; background: #22c55e; border: 2px solid #171717; }
.panel { position: fixed; right: 16px; bottom: calc(var(--ac-bottom, 16px) + 66px); z-index: 9001; width: 380px; height: min(640px, calc(100vh - 120px));
  background: #fff; border-radius: 16px; box-shadow: 0 12px 40px rgba(0,0,0,.22); display: flex; flex-direction: column; overflow: hidden; font-size: 14px; line-height: 1.45; }
.panel[hidden] { display: none; }
@media (max-width: 640px) {
  .panel { inset: 0; width: 100%; height: 100%; height: 100dvh; border-radius: 0; bottom: 0; right: 0; }
}
header { display: flex; align-items: center; gap: 10px; padding: 12px 12px 12px 16px; border-bottom: 1px solid #eee; }
header .t { flex: 1; min-width: 0; }
header .t b { display: block; font-size: 15px; font-weight: 600; }
header .t span { font-size: 12px; color: #6b6b6b; }
.icon { border: 0; background: transparent; width: 36px; height: 36px; border-radius: 8px; cursor: pointer; color: #171717; display: grid; place-items: center; padding: 0; }
.icon:hover { background: #f4f4f5; }
.icon svg { width: 18px; height: 18px; }
.confirm { display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #fafafa; border-bottom: 1px solid #eee; font-size: 13px; }
.confirm[hidden] { display: none; }
.confirm span { flex: 1; }
.list { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px; overscroll-behavior: contain; }
.msg { max-width: 88%; padding: 9px 12px; border-radius: 14px; word-wrap: break-word; }
.msg p { margin: 0 0 6px; } .msg p:last-child { margin: 0; }
.msg ul { margin: 4px 0; padding-left: 18px; }
.msg a { color: inherit; text-decoration: underline; }
.bot { align-self: flex-start; background: #f4f4f5; border-bottom-left-radius: 4px; }
.user { align-self: flex-end; background: #171717; color: #fff; border-bottom-right-radius: 4px; }
.note { align-self: stretch; font-size: 12px; color: #6b6b6b; text-align: center; }
.err { align-self: stretch; font-size: 13px; color: #9f1239; background: #fff1f2; border-radius: 10px; padding: 8px 10px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { border: 1px solid #d4d4d8; background: #fff; border-radius: 999px; padding: 6px 12px; font-size: 13px; cursor: pointer; color: #171717; }
.chip:hover { background: #f4f4f5; }
.typing { align-self: flex-start; font-size: 12px; color: #6b6b6b; padding: 0 4px; }
.cards { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; align-self: stretch; scroll-snap-type: x mandatory; }
.card { flex: 0 0 150px; scroll-snap-align: start; border: 1px solid #e4e4e7; border-radius: 12px; overflow: hidden; text-decoration: none; color: #171717; background: #fff; display: flex; flex-direction: column; }
.card img { width: 100%; aspect-ratio: 1; object-fit: cover; background: #f4f4f5; display: block; }
.card .ph { width: 100%; aspect-ratio: 1; background: #f4f4f5; }
.card .b { padding: 8px; display: flex; flex-direction: column; gap: 2px; flex: 1; }
.card .n { font-size: 13px; font-weight: 600; line-height: 1.3; }
.card .p { font-size: 12px; color: #52525b; }
.card .v { margin-top: auto; font-size: 12px; font-weight: 600; text-decoration: underline; padding-top: 4px; }
.box { align-self: stretch; border: 1px solid #e4e4e7; border-radius: 12px; padding: 12px; background: #fff; }
.box h4 { margin: 0 0 8px; font-size: 14px; font-weight: 600; }
.steps { display: flex; gap: 4px; margin: 6px 0 10px; }
.step { flex: 1; text-align: center; font-size: 11px; color: #a1a1aa; }
.step i { display: block; height: 4px; border-radius: 2px; background: #e4e4e7; margin-bottom: 4px; }
.step.on { color: #171717; } .step.on i { background: #171717; }
.btn { display: inline-block; border: 0; background: #171717; color: #fff; border-radius: 10px; padding: 9px 14px; font-size: 13px; font-weight: 600; cursor: pointer; text-decoration: none; }
.btn[disabled] { opacity: .6; cursor: default; }
.btn.ghost { background: #fff; color: #171717; border: 1px solid #d4d4d8; }
.small { font-size: 12px; color: #52525b; }
form label { display: block; font-size: 12px; color: #52525b; margin: 8px 0 3px; }
form input[type=text], form input[type=email], form textarea { width: 100%; border: 1px solid #d4d4d8; border-radius: 8px; padding: 8px 10px; font-size: 14px; background: #fff; color: #171717; }
form textarea { min-height: 90px; resize: vertical; }
form .chk { display: flex; gap: 8px; align-items: flex-start; margin: 10px 0; font-size: 12px; color: #3f3f46; }
form .chk input { margin-top: 2px; }
.composer { border-top: 1px solid #eee; padding: 10px 12px calc(10px + env(safe-area-inset-bottom)); }
.row { display: flex; gap: 8px; align-items: flex-end; }
.row textarea { flex: 1; resize: none; border: 1px solid #d4d4d8; border-radius: 12px; padding: 9px 12px; font-size: 16px; max-height: 120px; min-height: 42px; color: #171717; background: #fff; }
@media (min-width: 641px) { .row textarea { font-size: 14px; } }
.send { width: 42px; height: 42px; border-radius: 12px; border: 0; background: #171717; color: #fff; cursor: pointer; display: grid; place-items: center; padding: 0; flex: 0 0 auto; }
.send[disabled] { opacity: .5; cursor: default; }
.send svg { width: 18px; height: 18px; }
.foot { margin-top: 6px; font-size: 11px; color: #71717a; }
.foot a { color: inherit; }
`;

const ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
const ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
const ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

/**
 * Monterar chatten i host-elementet. config: { endpoint, locale, country, root, product, template }.
 * Returnerar ett litet API (används av testerna).
 */
export function mount(host, config, deps = {}) {
  const fetchFn = deps.fetch || ((...a) => window.fetch(...a));
  const t = strings(config.locale);
  const root = (config.root || "").replace(/\/$/, "");
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = CSS;
  shadow.appendChild(style);

  const state = {
    open: false,
    loaded: false,
    busy: false,
    key: storageGet(KEY_STORE),
    conversationId: storageGet(CONV_STORE),
    transcript: [],
  };

  const launcher = el("button", { class: "launcher", type: "button", "aria-label": t.launcher, "aria-expanded": "false" });
  launcher.innerHTML = ICON_CHAT;
  const dot = el("span", { class: "dot", hidden: "" });
  launcher.appendChild(dot);
  if (state.key) dot.hidden = false;
  shadow.appendChild(launcher);

  let panel, list, input, sendBtn, confirmBar;

  function el(tag, attrs = {}, text) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text != null) n.textContent = text;
    return n;
  }

  function buildPanel() {
    panel = el("div", { class: "panel", role: "dialog", "aria-label": t.title, hidden: "" });
    const header = el("header");
    const title = el("div", { class: "t" });
    title.appendChild(el("b", {}, t.title));
    title.appendChild(el("span", {}, t.subtitle));
    const clearBtn = el("button", { class: "icon", type: "button", "aria-label": t.clear, title: t.clear });
    clearBtn.innerHTML = ICON_TRASH;
    const closeBtn = el("button", { class: "icon", type: "button", "aria-label": t.close, title: t.close });
    closeBtn.innerHTML = ICON_X;
    header.append(title, clearBtn, closeBtn);

    confirmBar = el("div", { class: "confirm", hidden: "" });
    const yes = el("button", { class: "btn", type: "button" }, t.clearYes);
    const no = el("button", { class: "btn ghost", type: "button" }, t.cancel);
    confirmBar.append(el("span", {}, t.clearConfirm), no, yes);

    list = el("div", { class: "list", "aria-live": "polite" });

    const composer = el("div", { class: "composer" });
    const row = el("div", { class: "row" });
    input = el("textarea", { rows: "1", maxlength: String(MAX_CHARS), placeholder: t.placeholder, "aria-label": t.placeholder });
    sendBtn = el("button", { class: "send", type: "button", "aria-label": t.send });
    sendBtn.innerHTML = ICON_SEND;
    row.append(input, sendBtn);
    const foot = el("div", { class: "foot" });
    foot.append(document.createTextNode(`${t.privacy} `));
    const pl = el("a", { href: `${root}/policies/privacy-policy` }, t.privacyLink);
    foot.appendChild(pl);
    composer.append(row, foot);

    panel.append(header, confirmBar, list, composer);
    shadow.appendChild(panel);

    closeBtn.addEventListener("click", () => setOpen(false));
    clearBtn.addEventListener("click", () => { confirmBar.hidden = false; no.focus(); });
    no.addEventListener("click", () => { confirmBar.hidden = true; });
    yes.addEventListener("click", clearChat);
    sendBtn.addEventListener("click", () => submit());
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
    });
    input.addEventListener("input", autosize);
    panel.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  }

  function autosize() {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  }

  function scrollDown() { list.scrollTop = list.scrollHeight; }

  function greet() {
    const m = el("div", { class: "msg bot" });
    m.innerHTML = renderText(t.greeting);
    list.appendChild(m);
    list.appendChild(el("div", { class: "note" }, t.disclaimer));
    const chips = el("div", { class: "chips" });
    for (const c of t.chips) {
      const b = el("button", { class: "chip", type: "button" }, c);
      b.addEventListener("click", () => { chips.remove(); submit(c); });
      chips.appendChild(b);
    }
    list.appendChild(chips);
  }

  async function setOpen(open) {
    if (open && !panel) buildPanel();
    state.open = open;
    launcher.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
    const small = !!(window.matchMedia && window.matchMedia("(max-width: 640px)").matches);
    const docStyle = document.documentElement.style;
    if (open && small) { state.prevOverflow = docStyle.overflow; docStyle.overflow = "hidden"; }
    else if (!open && state.prevOverflow !== undefined) { docStyle.overflow = state.prevOverflow; state.prevOverflow = undefined; }
    if (open) {
      if (!state.loaded) {
        state.loaded = true;
        greet();
        if (state.key) await loadHistory();
      }
      scrollDown();
      if (!small) input.focus();
    } else {
      launcher.focus();
    }
  }

  async function api(body) {
    const res = await fetchFn(config.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.json();
  }

  async function loadHistory() {
    try {
      const r = await api({ action: "history", key: state.key });
      if (!r.ok) return;
      if (r.conversationId) {
        state.conversationId = r.conversationId;
        storageSet(CONV_STORE, r.conversationId);
      }
      if (r.messages?.length) {
        list.querySelector(".chips")?.remove();
        for (const m of r.messages) renderMessage(m.role, m.parts, false);
      }
    } catch { /* tyst, chatten fungerar ändå */ }
  }

  function renderMessage(role, parts, live = true) {
    for (const p of parts || []) {
      if (p.type === "text") {
        const m = el("div", { class: `msg ${role === "user" ? "user" : "bot"}` });
        if (role === "user") m.textContent = p.text; else m.innerHTML = renderText(p.text);
        list.appendChild(m);
        state.transcript.push(`${role === "user" ? t.you : t.bot}: ${p.text}`);
      } else if (p.type === "products") {
        list.appendChild(productCards(p.items || []));
      } else if (p.type === "order") {
        list.appendChild(orderBox(p));
      } else if (p.type === "contact_form") {
        if (live) list.appendChild(contactForm(p));
        else list.appendChild(el("div", { class: "note" }, t.formTitle));
      }
    }
    scrollDown();
  }

  function productCards(items) {
    const row = el("div", { class: "cards" });
    for (const it of items) {
      if (!/^\/(?!\/)/.test(String(it.url || ""))) continue;
      const a = el("a", { class: "card", href: it.url });
      if (it.image && /^https:\/\//.test(it.image)) {
        a.appendChild(el("img", { src: it.image, alt: it.imageAlt || it.title || "", loading: "lazy" }));
      } else {
        a.appendChild(el("div", { class: "ph" }));
      }
      const b = el("div", { class: "b" });
      b.append(el("span", { class: "n" }, it.title), el("span", { class: "p" }, `${t.from} ${it.price}`), el("span", { class: "v" }, t.view));
      a.appendChild(b);
      row.appendChild(a);
    }
    return row;
  }

  function orderBox(o) {
    const box = el("div", { class: "box" });
    box.appendChild(el("h4", {}, `${t.order} ${o.name}`));
    if (o.stage === "cancelled") {
      box.appendChild(el("div", { class: "small" }, t.stages.cancelled));
      return box;
    }
    const steps = el("div", { class: "steps" });
    const at = STAGES.indexOf(o.stage);
    STAGES.forEach((s, i) => {
      const st = el("div", { class: `step${i <= at ? " on" : ""}` });
      st.appendChild(el("i"));
      st.appendChild(document.createTextNode(t.stages[s]));
      steps.appendChild(st);
    });
    box.appendChild(steps);
    if (o.tracking?.url && /^https?:\/\//.test(o.tracking.url)) {
      const a = el("a", { class: "btn", href: o.tracking.url, target: "_blank", rel: "noopener noreferrer" }, t.track);
      box.appendChild(a);
    } else if (o.tracking?.number) {
      box.appendChild(el("div", { class: "small" }, `${t.trackingNo}: ${o.tracking.number}`));
    }
    return box;
  }

  function contactForm(p) {
    const box = el("div", { class: "box" });
    box.appendChild(el("h4", {}, `${t.formTitle}: ${t.topics[p.topic] || t.topics.other}`));
    const form = el("form", { novalidate: "" });
    const id = Math.random().toString(36).slice(2, 8);
    const field = (label, tag, attrs) => {
      const l = el("label", { for: `${attrs.name}-${id}` }, label);
      const f = el(tag, { ...attrs, id: `${attrs.name}-${id}` });
      form.append(l, f);
      return f;
    };
    const name = field(t.name, "input", { type: "text", name: "name", autocomplete: "name", maxlength: "100" });
    const email = field(t.email, "input", { type: "email", name: "email", autocomplete: "email", maxlength: "200" });
    const msg = field(t.message, "textarea", { name: "message", maxlength: "2000" });
    msg.value = p.summary || "";
    const chkWrap = el("label", { class: "chk" });
    const chk = el("input", { type: "checkbox", name: "attach", checked: "" });
    chkWrap.append(chk, document.createTextNode(t.attach));
    form.appendChild(chkWrap);
    const status = el("div", { class: "small", role: "status" });
    const btn = el("button", { class: "btn", type: "submit" }, t.submit);
    form.append(btn, status);
    box.appendChild(form);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const n = name.value.trim(), em = email.value.trim(), m = msg.value.trim();
      if (!n || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) || !m) { status.textContent = t.formInvalid; return; }
      btn.disabled = true; btn.textContent = t.sending; status.textContent = "";
      const topic = t.topics[p.topic] || t.topics.other;
      const body = chk.checked && state.transcript.length
        ? `${m}\n\n--- ${t.subject} ---\n${state.transcript.join("\n")}`
        : m;
      const ok = await postContact({ name: n, email: em, subject: `${t.subject}: ${topic}`, body });
      if (ok) {
        form.remove();
        box.appendChild(el("div", { class: "small" }, t.sent));
        if (state.key && state.conversationId) {
          api({ action: "escalated", key: state.key, conversationId: state.conversationId }).catch(() => {});
        }
      } else {
        btn.disabled = false; btn.textContent = t.submit;
        status.textContent = t.formError;
      }
    });
    return box;
  }

  async function postContact({ name, email, subject, body }) {
    try {
      const fd = new URLSearchParams();
      fd.set("form_type", "contact");
      fd.set("utf8", "✓");
      fd.set(`contact[${t.name}]`, name);
      fd.set("contact[email]", email);
      fd.set(`contact[${t.subject}]`, subject);
      fd.set("contact[body]", body);
      const res = await fetchFn(`${root}/contact`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: fd.toString(),
        credentials: "same-origin",
        redirect: "follow",
      });
      const url = String(res.url || "");
      return res.ok && !/challenge/.test(url) && /contact_posted=true/.test(url);
    } catch {
      return false;
    }
  }

  function showError(code) {
    const text = code === "rate_limited" ? t.errRate
      : code === "too_long" ? t.errLong
      : code === "unavailable" ? t.errDown
      : t.errNet;
    list.appendChild(el("div", { class: "err", role: "alert" }, text));
    if (code === "unavailable") list.appendChild(contactForm({ topic: "other", summary: "" }));
    scrollDown();
  }

  async function submit(textArg) {
    const text = String(textArg ?? input.value).trim();
    if (!text || state.busy) return;
    if (text.length > MAX_CHARS) { showError("too_long"); return; }
    list.querySelector(".chips")?.remove();
    if (!state.key) {
      state.key = newKey();
      storageSet(KEY_STORE, state.key);
    }
    dot.hidden = false;
    input.value = "";
    autosize();
    renderMessage("user", [{ type: "text", text }]);
    state.busy = true;
    sendBtn.disabled = true;
    const typing = el("div", { class: "typing" }, t.typing);
    list.appendChild(typing);
    scrollDown();
    try {
      const r = await api({
        action: "send",
        key: state.key,
        conversationId: state.conversationId,
        message: text,
        ctx: {
          locale: config.locale, country: config.country, root: config.root,
          path: window.location.pathname, product: config.product || null,
        },
      });
      typing.remove();
      if (!r.ok) { showError(r.code); return; }
      if (r.conversationId) {
        state.conversationId = r.conversationId;
        storageSet(CONV_STORE, r.conversationId);
      }
      renderMessage("assistant", r.message?.parts || []);
    } catch {
      typing.remove();
      showError("network");
    } finally {
      state.busy = false;
      sendBtn.disabled = false;
      if (!(window.matchMedia && window.matchMedia("(max-width: 640px)").matches)) input.focus();
    }
  }

  async function clearChat() {
    confirmBar.hidden = true;
    if (state.key) api({ action: "clear", key: state.key }).catch(() => {});
    storageSet(KEY_STORE, null);
    storageSet(CONV_STORE, null);
    state.key = null;
    state.conversationId = null;
    state.transcript = [];
    dot.hidden = true;
    list.textContent = "";
    greet();
  }

  launcher.addEventListener("click", () => setOpen(!state.open));

  return {
    shadow,
    open: () => setOpen(true),
    close: () => setOpen(false),
    send: (text) => submit(text),
    state,
  };
}

/** Startar chatten när sidan har laddat klart (påverkar inte sidans laddning). */
export function autoStart() {
  const host = document.getElementById("arthena-chat-root");
  if (!host || host.shadowRoot) return;
  const d = host.dataset;
  if (!d.endpoint) return;
  const config = {
    endpoint: d.endpoint, locale: d.locale || "sv", country: d.country || "SE",
    root: d.root || "/", product: d.product || null, template: d.template || "",
  };
  if (d.bottom) host.style.setProperty("--ac-bottom", `${Number(d.bottom) || 16}px`);
  mount(host, config);
}

if (typeof window !== "undefined" && !window.__arthenaChatTest) {
  const start = () => {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
    idle(() => autoStart());
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
