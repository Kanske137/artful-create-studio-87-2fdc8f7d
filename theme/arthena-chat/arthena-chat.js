// Arthena kundchatt – widget för butikens tema.
//
// Källkod: editor-repot theme/arthena-chat/arthena-chat.js (testas i
// src/test/arthena-chat-widget.test.ts). Kopieras oförändrad till temats
// assets/arthena-chat.js och laddas av snippets/arthena-chat.liquid som ett
// vanligt skript (inte modul), så att det fungerar även från Shopifys CDN-domän.
//
// Principer:
// - Laddas efter sidan och ritar bara en liten knapp tills kunden öppnar chatten.
// - Inget sparas i webbläsaren förrän kunden skickar sitt första meddelande. Undantag:
//   att hjälpbubblan har visats, i sessionStorage och bara om besökaren godkänt
//   inställningscookies (annars kan bubblan visas en gång per sida).
// - Allt i Shadow DOM, så temats CSS och chattens CSS påverkar inte varandra.
// - Länkar i svar tillåts bara som relativa sökvägar i butiken (servern
//   kontrollerar dem också). Produkter visas som kort från servern.
// - Avbokning: Anders kan bara visa en ruta (cancel_offer). Ordern avbokas först när
//   kunden själv trycker på knappen, och servern kontrollerar då ordern igen.

(function () {
  "use strict";

  const STRINGS = {
    sv: {
      launcher: "Chatta med Anders, Arthenas AI-assistent", title: "Anders", subtitle: "AI-assistent på Arthena",
      greeting: "Hej! Jag heter Anders och är Arthenas AI-assistent. Jag hjälper dig hitta rätt tavla eller present, svarar på frågor om material, priser och leverans, och kollar status på din order.",
      disclaimer: "Du chattar med en AI. Svaren kan ibland bli fel. Vid viktiga ärenden hjälper vår kundtjänst dig via mejl.",
      chips: ["Hjälp mig hitta en present", "Var är min order?", "Hur lång är leveranstiden?"],
      placeholder: "Skriv ditt meddelande…", send: "Skicka", close: "Stäng chatten", clear: "Rensa chatten",
      clearConfirm: "Vill du rensa chatten? Det går inte att ångra.", clearYes: "Rensa", cancel: "Avbryt",
      typing: "Anders skriver", privacy: "Chatten sparas i 90 dagar.", privacyLink: "Integritetspolicy",
      from: "Från", view: "Visa", order: "Order",
      stages: { received: "Mottagen", production: "I tryck", shipped: "Skickad", delivered: "Levererad", cancelled: "Avbruten" },
      track: "Spåra paketet", trackingNo: "Spårningsnummer",
      formTitle: "Skicka till kundtjänst", name: "Namn", email: "Mejl", message: "Meddelande",
      attach: "Skicka med chatten, så ser vi vad vi har pratat om", submit: "Skicka", sending: "Skickar…",
      sent: "Tack! Vi svarar via mejl, vanligtvis inom 1–2 arbetsdagar.",
      formError: "Formuläret gick inte att skicka. Mejla oss i stället på info@arthena.se.",
      mailApp: "Öppna i mejlappen",
      formReopen: "Öppna formuläret till kundtjänst",
      formInvalid: "Fyll i namn, en giltig mejladress och ett meddelande.",
      addImages: "Bifoga bilder", removeImage: "Ta bort",
      imagesHint: "Valfritt. Högst 5 bilder, till exempel en skiss eller ett foto.",
      imgMax: "Du kan bifoga högst 5 bilder.", imgTooBig: "En av bilderna är för stor. Välj en mindre bild.",
      imgType: "Det går bara att bifoga bilder (JPG, PNG, WebP eller HEIC).", imgMail: "Bifoga bilderna i mejlet.",
      sentNoImages: "Tack! Vi har fått ditt ärende, men bilderna kom inte med. Skicka dem som svar på vårt mejl.",
      orderLabel: "Ordernummer", orderOptional: "Ordernummer (om du har ett)",
      orderHint: "Står i orderbekräftelsen, till exempel #1384.",
      orderInvalid: "Fyll i ordernumret, till exempel #1384.",
      nudge: "Behöver du hjälp? Fråga Anders", nudgeClose: "Stäng",
      cancelTitle: "Avboka order {name}?",
      cancelText: "Ordern har inte gått till tryck än och kan avbokas. Du får tillbaka hela beloppet till samma betalsätt. Avbokningen går inte att ångra.",
      cancelYes: "Ja, avboka ordern", cancelNo: "Nej, behåll den", cancelWorking: "Avbokar…",
      cancelOutcome: {
        cancelled: "Order {name} är avbokad. Hela beloppet betalas tillbaka till samma betalsätt, och du får en bekräftelse via mejl.",
        pending: "Vi har tagit emot din avbokning av order {name}. Kundtjänsten slutför den och mejlar dig.",
        too_late: "Order {name} hann gå till tryck och kan inte avbokas längre.",
        already_cancelled: "Order {name} är redan avbokad.",
        expired: "Tiden för att bekräfta gick ut, och ordern är inte avbokad. Skriv till Anders igen om du vill avboka.",
        kept: "Okej, order {name} ligger kvar.",
        error: "Det gick inte att avboka just nu, och ordern är inte avbokad. Försök igen om en stund eller skicka ett ärende till kundtjänsten.",
      },
      errRate: "Du har skickat många meddelanden i dag. Försök igen i morgon eller mejla info@arthena.se.",
      errLong: "Meddelandet är för långt. Korta ner det till högst 800 tecken.",
      errDown: "Chatten är inte tillgänglig just nu. Mejla oss på info@arthena.se så hjälper vi dig.",
      errNet: "Kunde inte nå chatten. Kontrollera uppkopplingen och försök igen.",
      topics: { damage: "Skada eller reklamation", custom_order: "Skräddarsydd beställning", order_change: "Ändra eller avboka order", payment: "Betalning", other: "Fråga" },
      subject: "Kundchatten", you: "Kund", bot: "Anders (AI)",
    },
    en: {
      launcher: "Chat with Anders, Arthena's AI assistant", title: "Anders", subtitle: "AI assistant at Arthena",
      greeting: "Hi! I'm Anders, Arthena's AI assistant. I can help you find the right print or gift, answer questions about materials, prices and delivery, and check the status of your order.",
      disclaimer: "You are chatting with an AI. Answers can sometimes be wrong. For important matters, our customer service will help you by email.",
      chips: ["Help me find a gift", "Where is my order?", "How long is delivery?"],
      placeholder: "Write your message…", send: "Send", close: "Close chat", clear: "Clear chat",
      clearConfirm: "Clear the chat? This can't be undone.", clearYes: "Clear", cancel: "Cancel",
      typing: "Anders is typing", privacy: "Chats are stored for 90 days.", privacyLink: "Privacy policy",
      from: "From", view: "View", order: "Order",
      stages: { received: "Received", production: "Printing", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" },
      track: "Track parcel", trackingNo: "Tracking number",
      formTitle: "Send to customer service", name: "Name", email: "Email", message: "Message",
      attach: "Include the chat so we can see what we talked about", submit: "Send", sending: "Sending…",
      sent: "Thank you! We'll reply by email, usually within 1–2 working days.",
      formError: "The form could not be sent. Please email us at info@arthena.se instead.",
      mailApp: "Open in your email app",
      formReopen: "Open the customer service form",
      formInvalid: "Please enter your name, a valid email address and a message.",
      addImages: "Add images", removeImage: "Remove",
      imagesHint: "Optional. Up to 5 images, such as a sketch or a photo.",
      imgMax: "You can attach up to 5 images.", imgTooBig: "One of the images is too large. Please choose a smaller one.",
      imgType: "Only images can be attached (JPG, PNG, WebP or HEIC).", imgMail: "Attach the images to the email.",
      sentNoImages: "Thank you! We've received your request, but the images didn't come through. Please send them in reply to our email.",
      orderLabel: "Order number", orderOptional: "Order number (if you have one)",
      orderHint: "It's in your order confirmation, e.g. #1384.",
      orderInvalid: "Please enter your order number, e.g. #1384.",
      nudge: "Need help? Ask Anders", nudgeClose: "Close",
      cancelTitle: "Cancel order {name}?",
      cancelText: "Your order hasn't gone to print yet and can be cancelled. You'll get the full amount back to the same payment method. A cancellation can't be undone.",
      cancelYes: "Yes, cancel the order", cancelNo: "No, keep it", cancelWorking: "Cancelling…",
      cancelOutcome: {
        cancelled: "Order {name} is cancelled. The full amount will be refunded to the same payment method, and you'll get a confirmation by email.",
        pending: "We've received your cancellation of order {name}. Our customer service will complete it and email you.",
        too_late: "Order {name} has already gone to print and can no longer be cancelled.",
        already_cancelled: "Order {name} is already cancelled.",
        expired: "The time to confirm ran out, and the order has not been cancelled. Write to Anders again if you want to cancel.",
        kept: "OK, order {name} stays as it is.",
        error: "The order couldn't be cancelled right now and has not been cancelled. Please try again shortly or send a request to customer service.",
      },
      errRate: "You have sent many messages today. Please try again tomorrow or email info@arthena.se.",
      errLong: "Your message is too long. Please keep it under 800 characters.",
      errDown: "The chat isn't available right now. Email us at info@arthena.se and we'll help you.",
      errNet: "Couldn't reach the chat. Check your connection and try again.",
      topics: { damage: "Damage or complaint", custom_order: "Custom order", order_change: "Change or cancel order", payment: "Payment", other: "Question" },
      subject: "Customer chat", you: "Customer", bot: "Anders (AI)",
    },
    da: {
      launcher: "Chat med Anders, Arthenas AI-assistent", title: "Anders", subtitle: "AI-assistent hos Arthena",
      greeting: "Hej! Jeg hedder Anders og er Arthenas AI-assistent. Jeg hjælper dig med at finde det rigtige billede eller den rigtige gave, svarer på spørgsmål om materialer, priser og levering og tjekker status på din ordre.",
      disclaimer: "Du chatter med en AI. Svarene kan nogle gange være forkerte. Ved vigtige sager hjælper vores kundeservice dig via e-mail.",
      chips: ["Hjælp mig med at finde en gave", "Hvor er min ordre?", "Hvor lang er leveringstiden?"],
      placeholder: "Skriv din besked…", send: "Send", close: "Luk chatten", clear: "Ryd chatten",
      clearConfirm: "Vil du rydde chatten? Det kan ikke fortrydes.", clearYes: "Ryd", cancel: "Annuller",
      typing: "Anders skriver", privacy: "Chatten gemmes i 90 dage.", privacyLink: "Privatlivspolitik",
      from: "Fra", view: "Se", order: "Ordre",
      stages: { received: "Modtaget", production: "Trykkes", shipped: "Afsendt", delivered: "Leveret", cancelled: "Annulleret" },
      track: "Følg pakken", trackingNo: "Trackingnummer",
      formTitle: "Send til kundeservice", name: "Navn", email: "E-mail", message: "Besked",
      attach: "Send chatten med, så vi kan se, hvad vi har talt om", submit: "Send", sending: "Sender…",
      sent: "Tak! Vi svarer via e-mail, normalt inden for 1–2 hverdage.",
      formError: "Formularen kunne ikke sendes. Skriv i stedet til info@arthena.se.",
      mailApp: "Åbn i din mailapp",
      formReopen: "Åbn formularen til kundeservice",
      formInvalid: "Udfyld navn, en gyldig e-mailadresse og en besked.",
      addImages: "Vedhæft billeder", removeImage: "Fjern",
      imagesHint: "Valgfrit. Op til 5 billeder, for eksempel en skitse eller et foto.",
      imgMax: "Du kan vedhæfte op til 5 billeder.", imgTooBig: "Et af billederne er for stort. Vælg et mindre billede.",
      imgType: "Du kan kun vedhæfte billeder (JPG, PNG, WebP eller HEIC).", imgMail: "Vedhæft billederne i e-mailen.",
      sentNoImages: "Tak! Vi har modtaget din henvendelse, men billederne kom ikke med. Send dem som svar på vores e-mail.",
      orderLabel: "Ordrenummer", orderOptional: "Ordrenummer (hvis du har et)",
      orderHint: "Det står i ordrebekræftelsen, for eksempel #1384.",
      orderInvalid: "Udfyld ordrenummeret, for eksempel #1384.",
      nudge: "Brug for hjælp? Spørg Anders", nudgeClose: "Luk",
      cancelTitle: "Annuller ordre {name}?",
      cancelText: "Ordren er ikke gået til tryk endnu og kan annulleres. Du får hele beløbet tilbage via samme betalingsmetode. En annullering kan ikke fortrydes.",
      cancelYes: "Ja, annuller ordren", cancelNo: "Nej, behold den", cancelWorking: "Annullerer…",
      cancelOutcome: {
        cancelled: "Ordre {name} er annulleret. Hele beløbet bliver betalt tilbage via samme betalingsmetode, og du får en bekræftelse på e-mail.",
        pending: "Vi har modtaget din annullering af ordre {name}. Vores kundeservice gør den færdig og skriver til dig på e-mail.",
        too_late: "Ordre {name} er allerede gået til tryk og kan ikke længere annulleres.",
        already_cancelled: "Ordre {name} er allerede annulleret.",
        expired: "Tiden til at bekræfte er gået, og ordren er ikke annulleret. Skriv til Anders igen, hvis du vil annullere.",
        kept: "Okay, ordre {name} er uændret.",
        error: "Ordren kunne ikke annulleres lige nu og er ikke annulleret. Prøv igen om lidt, eller send en henvendelse til kundeservice.",
      },
      errRate: "Du har sendt mange beskeder i dag. Prøv igen i morgen, eller skriv til info@arthena.se.",
      errLong: "Beskeden er for lang. Gør den kortere end 800 tegn.",
      errDown: "Chatten er ikke tilgængelig lige nu. Skriv til info@arthena.se, så hjælper vi dig.",
      errNet: "Kunne ikke få forbindelse til chatten. Tjek din forbindelse, og prøv igen.",
      topics: { damage: "Skade eller reklamation", custom_order: "Specialbestilling", order_change: "Ændre eller annullere ordre", payment: "Betaling", other: "Spørgsmål" },
      subject: "Kundechat", you: "Kunde", bot: "Anders (AI)",
    },
    fi: {
      launcher: "Keskustele Andersin, Arthenan tekoälyavustajan, kanssa", title: "Anders", subtitle: "Arthenan tekoälyavustaja",
      greeting: "Hei! Olen Anders, Arthenan tekoälyavustaja. Autan sinua löytämään sopivan taulun tai lahjan, vastaan kysymyksiin materiaaleista, hinnoista ja toimituksesta sekä tarkistan tilauksesi tilan.",
      disclaimer: "Keskustelet tekoälyn kanssa. Vastaukset voivat joskus olla virheellisiä. Tärkeissä asioissa asiakaspalvelumme auttaa sinua sähköpostitse.",
      chips: ["Auta minua löytämään lahja", "Missä tilaukseni on?", "Kuinka kauan toimitus kestää?"],
      placeholder: "Kirjoita viestisi…", send: "Lähetä", close: "Sulje chat", clear: "Tyhjennä chat",
      clearConfirm: "Haluatko tyhjentää chatin? Tätä ei voi perua.", clearYes: "Tyhjennä", cancel: "Peruuta",
      typing: "Anders kirjoittaa", privacy: "Chat säilytetään 90 päivää.", privacyLink: "Tietosuojakäytäntö",
      from: "Alkaen", view: "Näytä", order: "Tilaus",
      stages: { received: "Vastaanotettu", production: "Painossa", shipped: "Lähetetty", delivered: "Toimitettu", cancelled: "Peruttu" },
      track: "Seuraa pakettia", trackingNo: "Seurantanumero",
      formTitle: "Lähetä asiakaspalveluun", name: "Nimi", email: "Sähköposti", message: "Viesti",
      attach: "Liitä chat mukaan, niin näemme, mistä puhuimme", submit: "Lähetä", sending: "Lähetetään…",
      sent: "Kiitos! Vastaamme sähköpostitse, yleensä 1–2 arkipäivän kuluessa.",
      formError: "Lomaketta ei voitu lähettää. Kirjoita meille osoitteeseen info@arthena.se.",
      mailApp: "Avaa sähköpostisovelluksessa",
      formReopen: "Avaa asiakaspalvelun lomake",
      formInvalid: "Täytä nimi, kelvollinen sähköpostiosoite ja viesti.",
      addImages: "Liitä kuvia", removeImage: "Poista",
      imagesHint: "Vapaaehtoinen. Enintään 5 kuvaa, esimerkiksi luonnos tai valokuva.",
      imgMax: "Voit liittää enintään 5 kuvaa.", imgTooBig: "Yksi kuvista on liian suuri. Valitse pienempi kuva.",
      imgType: "Voit liittää vain kuvia (JPG, PNG, WebP tai HEIC).", imgMail: "Liitä kuvat sähköpostiin.",
      sentNoImages: "Kiitos! Saimme viestisi, mutta kuvat eivät tulleet perille. Lähetä ne vastauksena sähköpostiimme.",
      orderLabel: "Tilausnumero", orderOptional: "Tilausnumero (jos sinulla on)",
      orderHint: "Löytyy tilausvahvistuksesta, esimerkiksi #1384.",
      orderInvalid: "Täytä tilausnumero, esimerkiksi #1384.",
      nudge: "Tarvitsetko apua? Kysy Andersilta", nudgeClose: "Sulje",
      cancelTitle: "Perutaanko tilaus {name}?",
      cancelText: "Tilaus ei ole vielä mennyt painoon, joten sen voi perua. Saat koko summan takaisin samalle maksutavalle. Peruutusta ei voi jälkikäteen kumota.",
      cancelYes: "Kyllä, peru tilaus", cancelNo: "Ei, pidä tilaus", cancelWorking: "Perutaan…",
      cancelOutcome: {
        cancelled: "Tilaus {name} on peruttu. Koko summa palautetaan samalle maksutavalle, ja saat vahvistuksen sähköpostiisi.",
        pending: "Olemme vastaanottaneet tilauksen {name} peruutuksen. Asiakaspalvelumme viimeistelee sen ja ilmoittaa sinulle sähköpostitse.",
        too_late: "Tilaus {name} on jo mennyt painoon, eikä sitä voi enää perua.",
        already_cancelled: "Tilaus {name} on jo peruttu.",
        expired: "Vahvistusaika päättyi, eikä tilausta ole peruttu. Kirjoita Andersille uudelleen, jos haluat perua tilauksen.",
        kept: "Selvä, tilaus {name} pysyy ennallaan.",
        error: "Tilausta ei voitu perua juuri nyt, eikä sitä ole peruttu. Yritä hetken päästä uudelleen tai lähetä viesti asiakaspalveluun.",
      },
      errRate: "Olet lähettänyt tänään paljon viestejä. Yritä huomenna uudelleen tai kirjoita osoitteeseen info@arthena.se.",
      errLong: "Viesti on liian pitkä. Lyhennä se alle 800 merkkiin.",
      errDown: "Chat ei ole juuri nyt käytettävissä. Kirjoita osoitteeseen info@arthena.se, niin autamme.",
      errNet: "Chattiin ei saatu yhteyttä. Tarkista yhteys ja yritä uudelleen.",
      topics: { damage: "Vaurio tai reklamaatio", custom_order: "Erikoistilaus", order_change: "Tilauksen muutos tai peruutus", payment: "Maksu", other: "Kysymys" },
      subject: "Asiakaschat", you: "Asiakas", bot: "Anders (tekoäly)",
    },
    de: {
      launcher: "Mit Anders chatten, dem KI-Assistenten von Arthena", title: "Anders", subtitle: "KI-Assistent bei Arthena",
      greeting: "Hallo! Ich bin Anders, der KI-Assistent von Arthena. Ich helfe dir, das passende Bild oder Geschenk zu finden, beantworte Fragen zu Materialien, Preisen und Lieferung und prüfe den Status deiner Bestellung.",
      disclaimer: "Du chattest mit einer KI. Antworten können manchmal falsch sein. Bei wichtigen Anliegen hilft dir unser Kundenservice per E-Mail.",
      chips: ["Hilf mir, ein Geschenk zu finden", "Wo ist meine Bestellung?", "Wie lange dauert die Lieferung?"],
      placeholder: "Schreib deine Nachricht…", send: "Senden", close: "Chat schließen", clear: "Chat löschen",
      clearConfirm: "Chat löschen? Das lässt sich nicht rückgängig machen.", clearYes: "Löschen", cancel: "Abbrechen",
      typing: "Anders schreibt", privacy: "Chats werden 90 Tage gespeichert.", privacyLink: "Datenschutzerklärung",
      from: "Ab", view: "Ansehen", order: "Bestellung",
      stages: { received: "Eingegangen", production: "Im Druck", shipped: "Versendet", delivered: "Zugestellt", cancelled: "Storniert" },
      track: "Sendung verfolgen", trackingNo: "Sendungsnummer",
      formTitle: "An den Kundenservice senden", name: "Name", email: "E-Mail", message: "Nachricht",
      attach: "Chat mitsenden, damit wir sehen, worüber wir gesprochen haben", submit: "Senden", sending: "Wird gesendet…",
      sent: "Danke! Wir antworten per E-Mail, meist innerhalb von 1–2 Werktagen.",
      formError: "Das Formular konnte nicht gesendet werden. Schreib uns bitte an info@arthena.se.",
      mailApp: "In deiner Mail-App öffnen",
      formReopen: "Formular an den Kundenservice öffnen",
      formInvalid: "Bitte gib deinen Namen, eine gültige E-Mail-Adresse und eine Nachricht ein.",
      addImages: "Bilder anhängen", removeImage: "Entfernen",
      imagesHint: "Optional. Bis zu 5 Bilder, zum Beispiel eine Skizze oder ein Foto.",
      imgMax: "Du kannst bis zu 5 Bilder anhängen.", imgTooBig: "Eines der Bilder ist zu groß. Wähl bitte ein kleineres Bild.",
      imgType: "Du kannst nur Bilder anhängen (JPG, PNG, WebP oder HEIC).", imgMail: "Häng die Bilder an die E-Mail an.",
      sentNoImages: "Danke! Wir haben deine Anfrage erhalten, aber die Bilder sind nicht angekommen. Schick sie bitte als Antwort auf unsere E-Mail.",
      orderLabel: "Bestellnummer", orderOptional: "Bestellnummer (falls vorhanden)",
      orderHint: "Steht in deiner Bestellbestätigung, zum Beispiel #1384.",
      orderInvalid: "Bitte gib deine Bestellnummer ein, zum Beispiel #1384.",
      nudge: "Brauchst du Hilfe? Frag Anders", nudgeClose: "Schließen",
      cancelTitle: "Bestellung {name} stornieren?",
      cancelText: "Deine Bestellung ist noch nicht im Druck und kann storniert werden. Du bekommst den vollen Betrag über dieselbe Zahlungsart zurück. Eine Stornierung lässt sich nicht rückgängig machen.",
      cancelYes: "Ja, Bestellung stornieren", cancelNo: "Nein, behalten", cancelWorking: "Wird storniert…",
      cancelOutcome: {
        cancelled: "Bestellung {name} ist storniert. Der volle Betrag wird über dieselbe Zahlungsart erstattet, und du bekommst eine Bestätigung per E-Mail.",
        pending: "Wir haben deine Stornierung der Bestellung {name} erhalten. Unser Kundenservice schließt sie ab und meldet sich per E-Mail.",
        too_late: "Bestellung {name} ist schon im Druck und kann nicht mehr storniert werden.",
        already_cancelled: "Bestellung {name} ist bereits storniert.",
        expired: "Die Zeit zum Bestätigen ist abgelaufen, und die Bestellung ist nicht storniert. Schreib Anders noch einmal, wenn du stornieren möchtest.",
        kept: "Alles klar, Bestellung {name} bleibt bestehen.",
        error: "Die Bestellung konnte gerade nicht storniert werden und ist nicht storniert. Versuch es gleich noch einmal oder schick eine Anfrage an den Kundenservice.",
      },
      errRate: "Du hast heute viele Nachrichten gesendet. Versuch es morgen wieder oder schreib an info@arthena.se.",
      errLong: "Die Nachricht ist zu lang. Bitte kürze sie auf höchstens 800 Zeichen.",
      errDown: "Der Chat ist gerade nicht verfügbar. Schreib uns an info@arthena.se, wir helfen dir gern.",
      errNet: "Der Chat ist nicht erreichbar. Prüf deine Verbindung und versuch es erneut.",
      topics: { damage: "Schaden oder Reklamation", custom_order: "Sonderanfertigung", order_change: "Bestellung ändern oder stornieren", payment: "Zahlung", other: "Frage" },
      subject: "Kundenchat", you: "Kunde", bot: "Anders (KI)",
    },
    fr: {
      launcher: "Discuter avec Anders, l'assistant IA d'Arthena", title: "Anders", subtitle: "Assistant IA chez Arthena",
      greeting: "Bonjour ! Je m'appelle Anders, l'assistant IA d'Arthena. Je vous aide à trouver le tableau ou le cadeau idéal, je réponds à vos questions sur les matériaux, les prix et la livraison, et je vérifie le statut de votre commande.",
      disclaimer: "Vous échangez avec une IA. Les réponses peuvent parfois être erronées. Pour les demandes importantes, notre service client vous aide par e-mail.",
      chips: ["Aidez-moi à trouver un cadeau", "Où est ma commande ?", "Quel est le délai de livraison ?"],
      placeholder: "Écrivez votre message…", send: "Envoyer", close: "Fermer le chat", clear: "Effacer le chat",
      clearConfirm: "Effacer le chat ? Cette action est définitive.", clearYes: "Effacer", cancel: "Annuler",
      typing: "Anders écrit", privacy: "Les échanges sont conservés 90 jours.", privacyLink: "Politique de confidentialité",
      from: "À partir de", view: "Voir", order: "Commande",
      stages: { received: "Reçue", production: "En impression", shipped: "Expédiée", delivered: "Livrée", cancelled: "Annulée" },
      track: "Suivre le colis", trackingNo: "Numéro de suivi",
      formTitle: "Envoyer au service client", name: "Nom", email: "E-mail", message: "Message",
      attach: "Joindre le chat pour que nous voyions notre échange", submit: "Envoyer", sending: "Envoi…",
      sent: "Merci ! Nous vous répondrons par e-mail, généralement sous 1 à 2 jours ouvrés.",
      formError: "Le formulaire n'a pas pu être envoyé. Écrivez-nous plutôt à info@arthena.se.",
      mailApp: "Ouvrir dans votre messagerie",
      formReopen: "Ouvrir le formulaire du service client",
      formInvalid: "Veuillez saisir votre nom, une adresse e-mail valide et un message.",
      addImages: "Joindre des images", removeImage: "Supprimer",
      imagesHint: "Facultatif. Jusqu'à 5 images, par exemple un croquis ou une photo.",
      imgMax: "Vous pouvez joindre jusqu'à 5 images.", imgTooBig: "L'une des images est trop lourde. Choisissez-en une plus petite.",
      imgType: "Seules les images peuvent être jointes (JPG, PNG, WebP ou HEIC).", imgMail: "Joignez les images à l'e-mail.",
      sentNoImages: "Merci ! Nous avons bien reçu votre demande, mais les images ne sont pas arrivées. Envoyez-les en réponse à notre e-mail.",
      orderLabel: "Numéro de commande", orderOptional: "Numéro de commande (si vous en avez un)",
      orderHint: "Il figure dans votre confirmation de commande, par exemple #1384.",
      orderInvalid: "Veuillez saisir votre numéro de commande, par exemple #1384.",
      nudge: "Besoin d'aide ? Demandez à Anders", nudgeClose: "Fermer",
      cancelTitle: "Annuler la commande {name} ?",
      cancelText: "Votre commande n'est pas encore partie à l'impression et peut être annulée. Le montant total vous sera remboursé sur le même moyen de paiement. Une annulation est définitive.",
      cancelYes: "Oui, annuler la commande", cancelNo: "Non, la conserver", cancelWorking: "Annulation…",
      cancelOutcome: {
        cancelled: "La commande {name} est annulée. Le montant total sera remboursé sur le même moyen de paiement, et vous recevrez une confirmation par e-mail.",
        pending: "Nous avons bien reçu l'annulation de la commande {name}. Notre service client la finalise et vous écrira par e-mail.",
        too_late: "La commande {name} est déjà partie à l'impression et ne peut plus être annulée.",
        already_cancelled: "La commande {name} est déjà annulée.",
        expired: "Le délai de confirmation a expiré et la commande n'est pas annulée. Écrivez à nouveau à Anders si vous souhaitez annuler.",
        kept: "Entendu, la commande {name} est maintenue.",
        error: "La commande n'a pas pu être annulée pour le moment et n'est pas annulée. Réessayez dans un instant ou envoyez une demande au service client.",
      },
      errRate: "Vous avez envoyé beaucoup de messages aujourd'hui. Réessayez demain ou écrivez à info@arthena.se.",
      errLong: "Votre message est trop long. Limitez-le à 800 caractères.",
      errDown: "Le chat n'est pas disponible pour le moment. Écrivez-nous à info@arthena.se, nous vous aiderons.",
      errNet: "Impossible de joindre le chat. Vérifiez votre connexion et réessayez.",
      topics: { damage: "Dommage ou réclamation", custom_order: "Commande sur mesure", order_change: "Modifier ou annuler une commande", payment: "Paiement", other: "Question" },
      subject: "Chat client", you: "Client", bot: "Anders (IA)",
    },
  };

  const KEY_STORE = "arthena_chat_key";
  const CONV_STORE = "arthena_chat_conv";
  const MAX_CHARS = 800;
  const STAGES = ["received", "production", "shipped", "delivered"];
  // Bilder i ärendeformuläret (servern har samma gränser i _shared/chat/tickets.ts).
  const MAX_IMAGES = 5;
  const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
  const MAX_IMAGE_SIDE = 2000;
  // Ärenden om en viss order kräver ordernummer (servern läser samma lista i tickets.ts).
  const ORDER_TOPICS = ["damage", "order_change"];
  // Liten bubbla vid den stängda knappen efter en stund på sidan.
  const NUDGE_STORE = "arthena_chat_nudged";
  const NUDGE_DEFAULT_SECONDS = 45;
  const NUDGE_SHOW_MS = 15000;

  /** "1384", "#1384" eller "Order 1384" blir "#1384" (samma regel som servern, _shared/chat/text.ts). */
  function normalizeOrderNumber(v) {
    const s = String(v || "").trim();
    if (s.length > 30) return null;
    const m = s.match(/(\d{3,7})/);
    return m ? `#${m[1]}` : null;
  }

  /** Har besökaren godkänt cookies för inställningar i Shopifys cookiebanner? */
  function preferencesAllowed() {
    try {
      const cp = window.Shopify && window.Shopify.customerPrivacy;
      return !!(cp && typeof cp.preferencesProcessingAllowed === "function" && cp.preferencesProcessingAllowed());
    } catch {
      return false;
    }
  }

  function sessionGet(k) {
    try { return window.sessionStorage.getItem(k); } catch { return null; }
  }

  function sessionSet(k, v) {
    try { window.sessionStorage.setItem(k, v); } catch { /* privat läge */ }
  }

  function isImageFile(f) {
    const type = String(f.type || "").toLowerCase();
    if (type === "image/svg+xml") return false;
    if (type.startsWith("image/")) return true;
    // HEIC-bilder saknar ibland filtyp i webbläsaren.
    return /\.(jpe?g|png|webp|heic|heif)$/i.test(String(f.name || ""));
  }

  function toBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ""));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  /**
   * Förminskar bilden till högst 2000 px och sparar den som JPEG, vilket också tar bort
   * platsdata i bildfilen. Klarar webbläsaren inte bilden (t.ex. HEIC i Chrome) skickas
   * originalet om det är högst 4 MB.
   */
  async function prepareImage(file) {
    const base = String(file.name || "").replace(/\.[A-Za-z0-9]{1,5}$/, "") || "bild";
    try {
      if (typeof createImageBitmap === "function" && typeof document !== "undefined") {
        const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
        const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bmp.width, bmp.height));
        const w = Math.max(1, Math.round(bmp.width * scale));
        const h = Math.max(1, Math.round(bmp.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(bmp, 0, 0, w, h);
          if (bmp.close) bmp.close();
          const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
          if (blob && blob.size > 0 && blob.size <= MAX_IMAGE_BYTES) {
            return { name: `${base}.jpg`, data: await toBase64(blob) };
          }
        }
      }
    } catch { /* originalet nedan */ }
    if (file.size > MAX_IMAGE_BYTES) throw new Error("too_large");
    return { name: String(file.name || "bild"), data: await toBase64(file) };
  }

  function strings(locale) {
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

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  /** Säker liten markdown: radbrytningar, punktlistor och länkar inom butiken. */
  function renderText(text) {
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
  :host { all: initial; font-family: inherit; color: #171717;
    --ink: #171717; --muted: #6b6b6b; --line: rgba(23, 23, 23, .09); --bubble: #f4f2ee; --soft: #fafaf9; }
  * { box-sizing: border-box; font-family: inherit; }
  button { font: inherit; }
  .launcher { position: fixed; right: 16px; bottom: var(--ac-bottom, 16px); z-index: 9000; width: 48px; height: 48px; border-radius: 50%;
    border: 1px solid var(--line); background: #fff; color: var(--ink); cursor: pointer; display: grid; place-items: center; padding: 0;
    box-shadow: 0 2px 10px rgba(0, 0, 0, .08); transition: box-shadow .2s ease, transform .2s ease, translate .18s ease; translate: 0 var(--ac-shift, 0px); }
  .launcher:hover { box-shadow: 0 6px 18px rgba(0, 0, 0, .13); transform: translateY(-1px); }
  .launcher svg { width: 22px; height: 22px; }
  .launcher .x { display: none; }
  .launcher[aria-expanded="true"] .c { display: none; }
  .launcher[aria-expanded="true"] .x { display: block; }
  .launcher:focus-visible, button:focus-visible, a:focus-visible, textarea:focus-visible, input:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
  .dot { position: absolute; top: 3px; right: 3px; width: 9px; height: 9px; border-radius: 50%; background: #16a34a; border: 2px solid #fff; }
  .panel { position: fixed; right: 16px; bottom: calc(var(--ac-bottom, 16px) + 60px); z-index: 9001; width: 384px; height: min(620px, calc(100vh - 110px));
    background: #fff; border: 1px solid var(--line); border-radius: 18px; box-shadow: 0 18px 50px rgba(0, 0, 0, .16);
    display: flex; flex-direction: column; overflow: hidden; font-size: 14px; line-height: 1.5;
    transform-origin: bottom right; animation: ac-in .18s ease-out; }
  .panel[hidden] { display: none; }
  @keyframes ac-in { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: none; } }
  @media (max-width: 640px) {
    .launcher { right: 12px; bottom: var(--ac-bottom-m, 12px); width: 46px; height: 46px; }
    .panel { inset: 0; width: 100%; height: 100%; height: 100dvh; border-radius: 0; border: 0; bottom: 0; right: 0; animation: none; }
    header { padding-top: calc(12px + env(safe-area-inset-top)); }
  }
  header { display: flex; align-items: center; gap: 10px; padding: 12px 10px 12px 14px; border-bottom: 1px solid var(--line); background: #fff; }
  .avatar { position: relative; width: 38px; height: 38px; border-radius: 50%; background: var(--ink); color: #fff; display: grid; place-items: center; flex: 0 0 auto; }
  .avatar svg { width: 18px; height: 18px; }
  .avatar em { position: absolute; right: -3px; bottom: -3px; font-style: normal; font-size: 9px; font-weight: 700; letter-spacing: .02em;
    background: #fff; color: var(--ink); border: 1px solid var(--line); border-radius: 999px; padding: 1px 4px; line-height: 1.2; }
  header .t { flex: 1; min-width: 0; }
  header .t b { display: block; font-size: 15px; font-weight: 600; letter-spacing: -.01em; }
  header .t span { display: block; font-size: 12px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .icon { border: 0; background: transparent; width: 36px; height: 36px; border-radius: 10px; cursor: pointer; color: var(--ink); display: grid; place-items: center; padding: 0; }
  .icon:hover { background: var(--soft); }
  .icon svg { width: 18px; height: 18px; }
  .confirm { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: var(--soft); border-bottom: 1px solid var(--line); font-size: 13px; }
  .confirm[hidden] { display: none; }
  .confirm span { flex: 1; }
  .list { flex: 1; overflow-y: auto; padding: 18px 14px; display: flex; flex-direction: column; gap: 8px; overscroll-behavior: contain; scroll-behavior: smooth; }
  .list > * { animation: ac-msg .16s ease-out; flex-shrink: 0; }
  @keyframes ac-msg { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  .msg { max-width: 86%; padding: 9px 13px; border-radius: 16px; overflow-wrap: anywhere; }
  .msg p { margin: 0 0 6px; } .msg p:last-child { margin: 0; }
  .msg ul { margin: 4px 0; padding-left: 18px; } .msg li { margin: 2px 0; }
  .msg a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
  .bot { align-self: flex-start; background: var(--bubble); border-bottom-left-radius: 6px; }
  .user { align-self: flex-end; background: var(--ink); color: #fff; border-bottom-right-radius: 6px; }
  .note { align-self: stretch; font-size: 11.5px; color: var(--muted); text-align: center; padding: 2px 12px 6px; }
  .err { align-self: stretch; font-size: 13px; color: #9f1239; background: #fff1f2; border-radius: 12px; padding: 9px 12px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
  .chip { border: 1px solid var(--line); background: #fff; border-radius: 999px; padding: 7px 12px; font-size: 13px; cursor: pointer; color: var(--ink); transition: background .15s ease; }
  .chip:hover { background: var(--soft); }
  .typing { align-self: flex-start; background: var(--bubble); border-radius: 16px; border-bottom-left-radius: 6px; padding: 12px 14px; display: flex; gap: 4px; }
  .typing i { width: 6px; height: 6px; border-radius: 50%; background: #a8a29e; animation: ac-dot 1.1s infinite ease-in-out; }
  .typing i:nth-child(2) { animation-delay: .15s; } .typing i:nth-child(3) { animation-delay: .3s; }
  @keyframes ac-dot { 0%, 80%, 100% { transform: translateY(0); opacity: .5; } 40% { transform: translateY(-3px); opacity: 1; } }
  .cards { display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 6px; margin: 0 -2px; align-self: stretch; scroll-snap-type: x mandatory; scrollbar-width: thin; scrollbar-color: #dcd8d2 transparent; }
  .cards::-webkit-scrollbar { height: 4px; }
  .cards::-webkit-scrollbar-track { background: transparent; }
  .cards::-webkit-scrollbar-thumb { background: #dcd8d2; border-radius: 4px; }
  .card { flex: 0 0 148px; scroll-snap-align: start; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; text-decoration: none; color: var(--ink);
    background: #fff; display: flex; flex-direction: column; transition: box-shadow .15s ease, transform .15s ease; }
  .card:hover { box-shadow: 0 6px 16px rgba(0, 0, 0, .08); transform: translateY(-1px); }
  .card img, .card .ph { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; background: var(--bubble); display: block; }
  .card .b { padding: 9px 10px 10px; display: flex; flex-direction: column; gap: 2px; flex: 1; }
  .card .n { font-size: 13px; font-weight: 600; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .card .p { font-size: 12px; color: var(--muted); }
  .card .v { margin-top: auto; padding-top: 6px; font-size: 12px; font-weight: 600; }
  .box { align-self: stretch; border: 1px solid var(--line); border-radius: 14px; padding: 14px; background: #fff; }
  .box h4 { margin: 0 0 8px; font-size: 14px; font-weight: 600; }
  .steps { display: flex; gap: 4px; margin: 8px 0 12px; }
  .step { flex: 1; text-align: center; font-size: 11px; color: #a1a1aa; }
  .step i { display: block; height: 4px; border-radius: 2px; background: #e7e5e4; margin-bottom: 5px; }
  .step.on { color: var(--ink); } .step.on i { background: var(--ink); }
  .btn { display: inline-block; border: 0; background: var(--ink); color: #fff; border-radius: 10px; padding: 9px 14px; font-size: 13px; font-weight: 600; cursor: pointer; text-decoration: none; }
  .btn[disabled] { opacity: .5; cursor: default; }
  .btn.ghost { background: #fff; color: var(--ink); border: 1px solid var(--line); }
  .btn.mail { margin-top: 8px; }
  .btn.reopen { align-self: flex-start; }
  .small { font-size: 12px; color: #52525b; margin-top: 6px; }
  form label { display: block; font-size: 12px; color: #52525b; margin: 10px 0 4px; }
  form input[type=text], form input[type=email], form textarea { width: 100%; border: 1px solid #e4e4e7; border-radius: 10px; padding: 9px 11px; font-size: 16px; background: #fff; color: var(--ink); }
  form textarea { min-height: 96px; resize: vertical; }
  form .chk { display: flex; gap: 8px; align-items: flex-start; margin: 12px 0; font-size: 12px; color: #3f3f46; }
  form .chk input { margin-top: 2px; }
  .files { margin-top: 10px; }
  .files .hint { font-size: 12px; color: #52525b; margin-top: 6px; }
  .files ul { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .files li { display: flex; align-items: center; gap: 8px; font-size: 12px; background: var(--bubble); border-radius: 8px; padding: 5px 6px 5px 8px; }
  .files li img { width: 28px; height: 28px; object-fit: cover; border-radius: 4px; flex: 0 0 auto; }
  .files li span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .files li button { border: 0; background: transparent; color: var(--muted); cursor: pointer; width: 26px; height: 26px; display: grid; place-items: center; padding: 0; border-radius: 6px; flex: 0 0 auto; }
  .files li button svg { width: 14px; height: 14px; }
  .btn.sm { padding: 7px 12px; font-size: 12px; }
  form .hint { font-size: 12px; color: #52525b; margin-top: 4px; }
  .box .lead { margin: 0; font-size: 13px; color: #3f3f46; }
  .box .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .box .actions + .small { margin-top: 8px; }
  .nudge { position: fixed; right: 72px; bottom: calc(var(--ac-bottom, 16px) + 6px); z-index: 9000; translate: 0 var(--ac-shift, 0px); transition: translate .18s ease; display: flex; align-items: center; gap: 2px;
    max-width: min(270px, calc(100vw - 96px)); background: #fff; color: var(--ink); border: 1px solid var(--line); border-radius: 18px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, .10); padding: 2px 3px 2px 13px; animation: ac-in .25s ease; }
  .nudge .nt { border: 0; background: transparent; color: inherit; cursor: pointer; font-size: 13px; line-height: 1.3; padding: 8px 2px; text-align: left; }
  .nudge .nx { border: 0; background: transparent; color: var(--muted); cursor: pointer; width: 28px; height: 28px; display: grid; place-items: center; padding: 0; border-radius: 50%; flex: 0 0 auto; }
  .nudge .nx svg { width: 13px; height: 13px; }
  /* Efter grundregeln, annars gäller datorns läge även på telefonen. */
  @media (max-width: 640px) { .nudge { right: 66px; bottom: calc(var(--ac-bottom-m, 12px) + 5px); } }
  .composer { border-top: 1px solid var(--line); padding: 10px 12px calc(10px + env(safe-area-inset-bottom)); background: #fff; }
  .row { display: flex; gap: 6px; align-items: flex-end; border: 1px solid #e4e4e7; border-radius: 22px; padding: 4px 4px 4px 14px; background: #fff; transition: border-color .15s ease; }
  .row:focus-within { border-color: #a8a29e; }
  .row textarea { flex: 1; resize: none; border: 0; outline: none; padding: 7px 0; font-size: 16px; line-height: 1.4; max-height: 120px; min-height: 22px; color: var(--ink); background: transparent; }
  .send { width: 36px; height: 36px; border-radius: 50%; border: 0; background: var(--ink); color: #fff; cursor: pointer; display: grid; place-items: center; padding: 0; flex: 0 0 auto; transition: opacity .15s ease; }
  .send[disabled] { opacity: .35; cursor: default; }
  .send svg { width: 16px; height: 16px; }
  .foot { margin-top: 7px; font-size: 11px; color: #8a8a8a; text-align: center; }
  .foot a { color: inherit; }
  @media (min-width: 641px) { .row textarea, form input[type=text], form input[type=email], form textarea { font-size: 14px; } }
  @media (prefers-reduced-motion: reduce) { .panel, .list > *, .typing i, .nudge { animation: none; } .launcher, .card { transition: none; } }
  `;

  const ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  const ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
  const ICON_SPARK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9L12 2.5zM19 15l.9 2.1 2.1.9-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/></svg>';
  const ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /**
   * Monterar chatten i host-elementet. config: { endpoint, locale, country, root, product, template }.
   * Returnerar ett litet API (används av testerna).
   */
  function mount(host, config, deps = {}) {
    const fetchFn = deps.fetch || ((...a) => window.fetch(...a));
    const t = strings(config.locale);
    const root = (config.root || "").replace(/\/$/, "");
    // Teman döljer ofta tomma div:ar (div:empty { display: none }). Innehållet
    // ligger i Shadow DOM och räknas inte, så behållaren måste tvingas synlig.
    host.style.setProperty("display", "block", "important");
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
      // Avbokningar (id) som redan har ett resultat i chatten.
      cancelAnswered: new Set(),
    };

    const launcher = el("button", { class: "launcher", type: "button", "aria-label": t.launcher, "aria-expanded": "false" });
    launcher.innerHTML = `<span class="c">${ICON_CHAT}</span><span class="x">${ICON_X}</span>`;
    const dot = el("span", { class: "dot", hidden: "" });
    launcher.appendChild(dot);
    if (state.key) dot.hidden = false;
    shadow.appendChild(launcher);

    // Väj för editorns beställrad, så att chattknappen aldrig täcker Beställ.
    // Editorn (iframe) säger var raden ligger (EDITOR_CTA) och läget räknas om
    // till fönstret när besökaren rullar.
    const bar = { frame: null, top: 0, height: 0, raf: 0, asked: 0 };
    function dodge() {
      bar.raf = 0;
      let shift = 0;
      if (bar.frame && bar.height && !state.open) {
        const low = window.innerHeight - (parseFloat(getComputedStyle(launcher).bottom) || 0);
        const high = low - launcher.offsetHeight;
        const top = bar.frame.getBoundingClientRect().top + bar.top;
        if (top + bar.height > high - 8 && top < low + 8) shift = Math.max(0, Math.min(low + 10 - top, high - 8));
      }
      host.style.setProperty("--ac-shift", `${-Math.round(shift)}px`);
    }
    function scheduleDodge() {
      if (!bar.raf && bar.height) bar.raf = requestAnimationFrame(dodge);
    }
    function askForBar() {
      if (bar.height || bar.asked >= 6) return;
      bar.asked += 1;
      const f = bar.frame || document.querySelector('iframe[src*="/editor?"]');
      if (!f) return;
      bar.frame = f;
      if (f.contentWindow) f.contentWindow.postMessage({ type: "EDITOR_CTA_REQUEST" }, "*");
      setTimeout(askForBar, 1500 * bar.asked);
    }
    window.addEventListener("message", (e) => {
      const d = e.data;
      if (!d || d.type !== "EDITOR_CTA" || !(d.height > 0)) return;
      const f = bar.frame || document.querySelector('iframe[src*="/editor?"]');
      if (!f || e.source !== f.contentWindow) return;
      bar.frame = f;
      bar.top = Number(d.top) || 0;
      bar.height = Number(d.height);
      scheduleDodge();
    });
    window.addEventListener("scroll", scheduleDodge, { passive: true });
    window.addEventListener("resize", scheduleDodge);
    askForBar();

    // Bubbla "Behöver du hjälp?" vid den stängda knappen, en gång per sida (per besök om
    // besökaren godkänt inställningscookies). Visas inte för den som redan har chattat.
    let nudgeEl = null, nudgeHideTimer = null, nudgeTick = null;
    function hideNudge() {
      if (nudgeHideTimer) { clearTimeout(nudgeHideTimer); nudgeHideTimer = null; }
      if (nudgeEl) { nudgeEl.remove(); nudgeEl = null; }
    }
    function showNudge() {
      if (nudgeEl || state.open || state.key) return;
      nudgeEl = el("div", { class: "nudge" });
      const text = el("button", { class: "nt", type: "button" }, t.nudge);
      const close = el("button", { class: "nx", type: "button", "aria-label": t.nudgeClose });
      close.innerHTML = ICON_X;
      text.addEventListener("click", () => { hideNudge(); setOpen(true); });
      close.addEventListener("click", hideNudge);
      nudgeEl.append(text, close);
      shadow.appendChild(nudgeEl);
      if (preferencesAllowed()) sessionSet(NUDGE_STORE, "1");
      nudgeHideTimer = setTimeout(hideNudge, NUDGE_SHOW_MS);
    }
    function scheduleNudge() {
      const raw = config.nudgeAfter;
      const secs = raw == null || raw === "" ? NUDGE_DEFAULT_SECONDS : Number(raw);
      if (!(secs > 0) || state.key || sessionGet(NUDGE_STORE) === "1") return;
      // Räknar bara tid då fliken syns.
      let visibleMs = 0, last = Date.now();
      nudgeTick = setInterval(() => {
        const now = Date.now();
        if (document.visibilityState !== "hidden") visibleMs += now - last;
        last = now;
        if (state.open || state.key) { clearInterval(nudgeTick); nudgeTick = null; return; }
        if (visibleMs >= secs * 1000) { clearInterval(nudgeTick); nudgeTick = null; showNudge(); }
      }, 1000);
    }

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
      const avatar = el("div", { class: "avatar", "aria-hidden": "true" });
      avatar.innerHTML = `${ICON_SPARK}<em>AI</em>`;
      const title = el("div", { class: "t" });
      title.appendChild(el("b", {}, t.title));
      title.appendChild(el("span", {}, t.subtitle));
      const clearBtn = el("button", { class: "icon", type: "button", "aria-label": t.clear, title: t.clear });
      clearBtn.innerHTML = ICON_TRASH;
      const closeBtn = el("button", { class: "icon", type: "button", "aria-label": t.close, title: t.close });
      closeBtn.innerHTML = ICON_X;
      header.append(avatar, title, clearBtn, closeBtn);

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
      if (open) {
        hideNudge();
        if (nudgeTick) { clearInterval(nudgeTick); nudgeTick = null; }
      }
      if (open && !panel) buildPanel();
      state.open = open;
      launcher.setAttribute("aria-expanded", String(open));
      scheduleDodge();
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
          // Avbokningar som redan är avgjorda visas bara med sitt resultat.
          for (const m of r.messages) {
            for (const p of m.parts || []) if (p.type === "cancel_result" && p.id) state.cancelAnswered.add(p.id);
          }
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
        } else if (p.type === "cancel_offer") {
          if (p.id && !state.cancelAnswered.has(p.id)) list.appendChild(cancelOffer(p));
        } else if (p.type === "cancel_result") {
          list.appendChild(cancelResult(p));
        } else if (p.type === "contact_form") {
          if (live) {
            list.appendChild(contactForm(p));
          } else {
            // Efter sidbyte visas formuläret som en knapp, så att kunden kan fylla i det om det inte blev skickat.
            const b = el("button", { class: "btn ghost reopen", type: "button" }, t.formReopen);
            b.addEventListener("click", () => { b.replaceWith(contactForm(p)); scrollDown(); });
            list.appendChild(b);
          }
        }
      }
      scrollDown();
    }

    function shortTitle(title) {
      const full = String(title || "");
      const head = full.split(/\s[—–]\s/)[0].trim();
      return head.length >= 4 ? head : full;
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
        b.append(el("span", { class: "n", title: it.title || "" }, shortTitle(it.title)), el("span", { class: "p" }, `${t.from} ${it.price}`), el("span", { class: "v" }, t.view));
        a.appendChild(b);
        row.appendChild(a);
      }
      return row;
    }

    function orderBox(o) {
      if (o.name) state.lastOrder = String(o.name);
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

    function fillName(text, name) {
      return String(text).replace("{name}", String(name || ""));
    }

    /**
     * Rutan där kunden själv bekräftar en avbokning (från verktyget cancel_order).
     * Inget avbokas förrän kunden trycker på knappen; servern kontrollerar ordern igen.
     */
    function cancelOffer(p) {
      const box = el("div", { class: "box" });
      box.appendChild(el("h4", {}, fillName(t.cancelTitle, p.name)));
      const expired = !(Date.parse(p.expiresAt) > Date.now());
      if (expired) {
        box.appendChild(el("p", { class: "lead" }, fillName(t.cancelOutcome.expired, p.name)));
        return box;
      }
      box.appendChild(el("p", { class: "lead" }, t.cancelText));
      const actions = el("div", { class: "actions" });
      const yes = el("button", { class: "btn", type: "button" }, t.cancelYes);
      const no = el("button", { class: "btn ghost", type: "button" }, t.cancelNo);
      actions.append(yes, no);
      box.appendChild(actions);
      const status = el("div", { class: "small", role: "status" });
      box.appendChild(status);

      async function decide(decline) {
        yes.disabled = true;
        no.disabled = true;
        status.textContent = decline ? "" : t.cancelWorking;
        try {
          const r = await api({
            action: "cancel", key: state.key, conversationId: state.conversationId, cancellationId: p.id,
            ...(decline ? { decline: true } : {}),
          });
          if (r && r.ok && r.part) {
            state.cancelAnswered.add(p.id);
            actions.remove();
            status.remove();
            box.after(cancelResult(r.part));
          } else if (r && r.code === "busy") {
            status.textContent = t.cancelWorking;
          } else {
            yes.disabled = false;
            no.disabled = false;
            status.textContent = fillName(t.cancelOutcome.error, p.name);
          }
        } catch {
          yes.disabled = false;
          no.disabled = false;
          status.textContent = t.errNet;
        }
        scrollDown();
      }
      yes.addEventListener("click", () => decide(false));
      no.addEventListener("click", () => decide(true));
      return box;
    }

    /** Resultatet av en avbokning, som ett svar från Anders. */
    function cancelResult(p) {
      const outcome = t.cancelOutcome[p.outcome] ? p.outcome : "error";
      const text = fillName(t.cancelOutcome[outcome], p.name);
      const wrap = el("div", { class: "msg bot" }, text);
      state.transcript.push(`${t.bot}: ${text}`);
      if (outcome !== "error") return wrap;
      // Gick det inte: erbjud formuläret till kundtjänsten med ordernumret ifyllt.
      const frag = document.createDocumentFragment();
      const b = el("button", { class: "btn ghost reopen", type: "button" }, t.formReopen);
      b.addEventListener("click", () => {
        b.replaceWith(contactForm({ topic: "order_change", summary: "", orderNumber: p.name }));
        scrollDown();
      });
      frag.append(wrap, b);
      return frag;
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
      // Ordernummer: obligatoriskt vid skada och ändring av order, frivilligt vid betalning.
      const needsOrder = ORDER_TOPICS.includes(p.topic);
      let order = null;
      if (needsOrder || p.topic === "payment") {
        order = field(needsOrder ? t.orderLabel : t.orderOptional, "input", {
          type: "text", name: "order", autocomplete: "off", maxlength: "30", placeholder: "#1384",
        });
        order.value = p.orderNumber || state.lastOrder || "";
        form.appendChild(el("div", { class: "hint" }, t.orderHint));
      }
      const msg = field(t.message, "textarea", { name: "message", maxlength: "2000" });
      msg.value = p.summary || "";

      // Bilder (valfritt): förminskas i webbläsaren och följer med ärendet som bilagor i mejlet.
      const files = [];
      let thumbUrls = [];
      const filesWrap = el("div", { class: "files" });
      const picker = el("input", { type: "file", name: "images", accept: "image/*", multiple: "", hidden: "" });
      const addBtn = el("button", { class: "btn ghost sm", type: "button" }, t.addImages);
      const fileList = el("ul");
      filesWrap.append(picker, addBtn, el("div", { class: "hint" }, t.imagesHint), fileList);
      form.appendChild(filesWrap);

      const chkWrap = el("label", { class: "chk" });
      const chk = el("input", { type: "checkbox", name: "attach", checked: "" });
      chkWrap.append(chk, document.createTextNode(t.attach));
      form.appendChild(chkWrap);
      const status = el("div", { class: "small", role: "status" });
      const btn = el("button", { class: "btn", type: "submit" }, t.submit);
      form.append(btn, status);
      box.appendChild(form);

      const renderFiles = () => {
        for (const u of thumbUrls) URL.revokeObjectURL(u);
        thumbUrls = [];
        fileList.textContent = "";
        files.forEach((f, i) => {
          const li = el("li");
          if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
            const url = URL.createObjectURL(f);
            thumbUrls.push(url);
            const th = el("img", { src: url, alt: "" });
            th.addEventListener("error", () => th.remove());
            li.appendChild(th);
          }
          li.appendChild(el("span", { title: f.name }, f.name));
          const rm = el("button", { type: "button", "aria-label": `${t.removeImage} ${f.name}` });
          rm.innerHTML = ICON_X;
          rm.addEventListener("click", () => { files.splice(i, 1); status.textContent = ""; renderFiles(); });
          li.appendChild(rm);
          fileList.appendChild(li);
        });
        addBtn.hidden = files.length >= MAX_IMAGES;
      };
      addBtn.addEventListener("click", () => picker.click());
      picker.addEventListener("change", () => {
        status.textContent = "";
        for (const f of Array.from(picker.files || [])) {
          if (!isImageFile(f)) { status.textContent = t.imgType; continue; }
          if (files.length >= MAX_IMAGES) { status.textContent = t.imgMax; break; }
          files.push(f);
        }
        picker.value = "";
        renderFiles();
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const n = name.value.trim(), em = email.value.trim(), m = msg.value.trim();
        if (!n || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) || !m) { status.textContent = t.formInvalid; return; }
        let orderNo = null;
        if (order) {
          orderNo = normalizeOrderNumber(order.value);
          if ((needsOrder && !orderNo) || (order.value.trim() && !orderNo)) {
            status.textContent = t.orderInvalid;
            order.focus();
            return;
          }
          if (orderNo) order.value = orderNo;
        }
        btn.disabled = true; btn.textContent = t.sending; status.textContent = "";
        const topic = t.topics[p.topic] || t.topics.other;
        let images = [];
        try {
          images = await Promise.all(files.map((f) => prepareImage(f)));
        } catch {
          btn.disabled = false; btn.textContent = t.submit;
          status.textContent = t.imgTooBig;
          return;
        }
        // Ärendet går via chattens server (sparas och mejlas till kundtjänsten).
        let ok = false, delivered = true, imagesDelivered = true;
        if (state.key) {
          try {
            const r = await api({
              action: "ticket", key: state.key, conversationId: state.conversationId || "",
              name: n, email: em, topic: p.topic || "other", message: m, includeTranscript: chk.checked,
              locale: config.locale, country: config.country,
              ...(orderNo ? { orderNumber: orderNo } : {}),
              ...(images.length ? { images } : {}),
            });
            ok = !!(r && r.ok);
            delivered = !(r && r.delivered === false);
            imagesDelivered = !(r && r.imagesDelivered === false);
          } catch {
            ok = false;
          }
        }
        if (ok) {
          for (const u of thumbUrls) URL.revokeObjectURL(u);
          form.remove();
          box.querySelector("a.mail")?.remove();
          box.appendChild(el("div", { class: "small" }, images.length && !(delivered && imagesDelivered) ? t.sentNoImages : t.sent));
        } else {
          btn.disabled = false; btn.textContent = t.submit;
          status.textContent = files.length ? `${t.formError} ${t.imgMail}` : t.formError;
          const body = chk.checked && state.transcript.length
            ? `${m}\n\n--- ${t.subject} ---\n${state.transcript.join("\n")}`
            : m;
          const orderLine = orderNo ? `\n${t.orderLabel}: ${orderNo}` : "";
          const mailBody = clipText(`${body}\n\n${t.name}: ${n}\n${t.email}: ${em}${orderLine}`, 1500);
          const href = `mailto:info@arthena.se?subject=${encodeURIComponent(`${t.subject}: ${topic}`)}&body=${encodeURIComponent(mailBody)}`;
          box.querySelector("a.mail")?.remove();
          box.appendChild(el("a", { class: "btn mail", href }, t.mailApp));
        }
      });
      return box;
    }

    function clipText(text, max) {
      return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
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
      const typing = el("div", { class: "typing", role: "status", "aria-label": t.typing });
      typing.innerHTML = "<i></i><i></i><i></i>";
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
      state.lastOrder = null;
      state.cancelAnswered = new Set();
      dot.hidden = true;
      list.textContent = "";
      greet();
    }

    launcher.addEventListener("click", () => setOpen(!state.open));
    scheduleNudge();

    return {
      shadow,
      open: () => setOpen(true),
      close: () => setOpen(false),
      send: (text) => submit(text),
      state,
    };
  }

  /** Startar chatten när sidan har laddat klart (påverkar inte sidans laddning). */
  function autoStart() {
    const host = document.getElementById("arthena-chat-root");
    if (!host || host.shadowRoot) return;
    const d = host.dataset;
    if (!d.endpoint) return;
    const config = {
      endpoint: d.endpoint, locale: d.locale || "sv", country: d.country || "SE",
      root: d.root || "/", product: d.product || null, template: d.template || "",
      nudgeAfter: d.nudge,
    };
    // Produktsidor med fast köpknapp längst ned: lyft chattknappen på mobil.
    if (d.bottom) host.style.setProperty("--ac-bottom", `${Number(d.bottom) || 16}px`);
    if (d.bottomMobile) host.style.setProperty("--ac-bottom-m", `${Number(d.bottomMobile) || 12}px`);
    mount(host, config);
  }

  // Testerna läser funktionerna härifrån.
  if (typeof window !== "undefined") {
    window.ArthenaChat = { mount, autoStart, renderText, escapeHtml, strings };
  }

  if (typeof window !== "undefined" && !window.__arthenaChatTest) {
    // Vänta inte på sidans load-händelse (den kan dröja länge av externa skript).
    // Starta när webbläsaren har en ledig stund, men senast efter 2 sekunder.
    const idle = (fn) => (window.requestIdleCallback
      ? window.requestIdleCallback(fn, { timeout: 2000 })
      : setTimeout(fn, 300));
    const start = () => idle(() => autoStart());
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
    else start();
  }
})();
