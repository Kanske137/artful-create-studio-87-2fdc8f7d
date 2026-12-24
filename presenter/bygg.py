"""Presenter-sidans nya innehåll på sex språk. Kör: python3 bygg.py -> ut/<språk>.html
Sparas i butiken först vid lanseringen, eftersom tre av korten går till kategorier som är dolda till dess."""
import json, hashlib, html, re, os
D = json.load(open("/home/claude/trafik/presenter.json"))
LANG = ["sv", "en", "da", "fi", "de", "fr"]
PRE = dict(sv="", en="/en-eu", da="/da-dk", fi="/fi-fi", de="/de-de", fr="/fr-fr")
gammal = {"sv": D["page"]["body"], **{l: [x for x in D["translatableResource"][l] if x["key"] == "body_html"][0]["value"] for l in LANG[1:]}}
MT = {k: ["", *v] for k, v in json.load(open("/home/claude/trafik/menutr.json")).items()}
ns = {}; src = open("/home/claude/trafik/nymenytr.py").read(); src = src[:src.index("\n}") + 2]; exec(src, ns); MT.update({k: ["", *v] for k, v in ns["NY"].items()})
KORT = r'<a href="([^"]+)" style="display: block[^>]*>.*?</a>'
def kort_ur(l): return {re.search(r'collections/([\w-]+)', m.group(1)).group(1): m.group(0) for m in re.finditer(KORT, gammal[l], re.S)}
NYA = {
 "alla-hjartans-dag": dict(
  sv=("Alla hjärtans dag", "Natthimlen, kartan eller låten ni delar.", "Utforska alla hjärtans dag"),
  en=("Valentine's Day", "The night sky, the map or the song you share.", "Explore Valentine's gifts"),
  da=("Valentinsdag", "Nattehimlen, kortet eller sangen, I deler.", "Udforsk valentinsgaver"),
  fi=("Ystävänpäivä", "Yhteinen tähtitaivas, kartta tai kappale.", "Tutustu ystävänpäivälahjoihin"),
  de=("Valentinstag", "Der Nachthimmel, die Karte oder euer Lied.", "Valentinsgeschenke entdecken"),
  fr=("Saint-Valentin", "Le ciel, la carte ou la chanson que vous partagez.", "Découvrir les cadeaux de Saint-Valentin")),
 "barnrumstavlor": dict(
  sv=("Till barnrummet", "Bokstavsposters, namntavlor och alfabetet med barnets namn.", "Utforska barnrumstavlor"),
  en=("For the kids' room", "Letter posters, name posters and the alphabet with the child's name.", "Explore kids' room prints"),
  da=("Til børneværelset", "Bogstavplakater, navneplakater og alfabetet med barnets navn.", "Udforsk plakater til børneværelset"),
  fi=("Lastenhuoneeseen", "Kirjainjulisteet, nimijulisteet ja aakkoset lapsen nimellä.", "Tutustu lastenhuoneen julisteisiin"),
  de=("Fürs Kinderzimmer", "Buchstabenposter, Namensposter und das Alphabet mit dem Namen des Kindes.", "Kinderzimmerbilder entdecken"),
  fr=("Pour la chambre d’enfant", "Affiches initiale, affiches prénom et alphabet au prénom de l’enfant.", "Découvrir les affiches enfants")),
 "examenspresent": dict(
  sv=("Examenspresent", "Tavlor med namn, titel och datum för den som tagit examen.", "Utforska examenspresenter"),
  en=("University graduation gift", "Prints with name, degree and date for a new graduate.", "Explore graduation gifts"),
  da=("Eksamensgave", "Plakater med navn, titel og dato til den nyuddannede.", "Udforsk eksamensgaver"),
  fi=("Valmistujaislahja", "Julisteita nimellä, tutkinnolla ja päivämäärällä vastavalmistuneelle.", "Tutustu valmistujaislahjoihin"),
  de=("Geschenk zum Studienabschluss", "Bilder mit Name, Abschluss und Datum zum bestandenen Studium.", "Abschlussgeschenke entdecken"),
  fr=("Cadeau de fin d’études", "Affiches avec nom, diplôme et date pour une personne diplômée.", "Découvrir les cadeaux de fin d’études")),
 "present-till-sjukskoterska": dict(
  sv=("Sjuksköterskan & läkaren", "Anatomiska planscher och hjärtslag med namn och titel.", "Utforska presenter till vården"),
  en=("Nurses & doctors", "Anatomy prints and heartbeats with name and title.", "Explore gifts for nurses & doctors"),
  da=("Sygeplejersken & lægen", "Anatomiske plakater og hjerteslag med navn og titel.", "Udforsk gaver til sundhedsfaget"),
  fi=("Sairaanhoitajalle & lääkärille", "Anatomisia julisteita ja sydämenlyöntejä nimellä ja nimikkeellä.", "Tutustu lahjoihin hoitoalalle"),
  de=("Krankenschwester & Arzt", "Anatomie-Poster und Herzschläge mit Name und Titel.", "Geschenke für den Beruf entdecken"),
  fr=("Infirmières et médecins", "Planches anatomiques et battements de cœur avec nom et titre.", "Découvrir les cadeaux pour soignants")),
}
ORDNING = ["alla-hjartans-dag", "fodelsedagspresent", "brollopstavlor", "inflyttningspresenter", "fodelse-och-barn", "barnrumstavlor", "jubileumsposters", "examenspresent", "present-till-sjukskoterska"]
FLER = [("Mors dag-present", "mors-dag-present"), ("Fars dag-present", "fars-dag-present"), ("Förlovningspresent", "forlovningspresent"), ("Morgongåva", "morgongava"),
        ("Årsdagspresent", "arsdagspresent"), ("Doppresent", "doppresent"), ("Studentpresent", "studentpresent"), ("Konfirmationspresent", "konfirmationspresent"), ("Personliga julklappar", "personliga-julklappar")]
TILL = [("Den du älskar", "karlekstavlor"), ("Hundägaren", "present-till-hundagare"), ("Kattägaren", "present-till-kattagare"), ("Löparen", "lopartavlor"), ("Fotbollsälskaren", "fotbollstavlor")]
R1 = dict(sv="Fler tillfällen", en="More occasions", da="Flere anledninger", fi="Lisää tilaisuuksia", de="Weitere Anlässe", fr="Autres occasions")
E = lambda s: html.escape(s, quote=False)
def titel(sv, l): return sv if l == "sv" else MT[sv][LANG.index(l)]
def nytt_kort(h, l):
    a, b, c = NYA[h][l]
    return (f'<a href="{PRE[l]}/collections/{h}" style="display: block; padding: 2rem 1.5rem; border: 1px solid #e5e5e5; border-radius: 12px; text-decoration: none; color: inherit; transition: all 0.2s;">\n'
            f'      <h3 style="margin-top: 0; font-size: 1.4rem;">{E(a)}</h3>\n      <p style="color: #666; margin-bottom: 0.5rem;">{E(b)}</p>\n      <strong>{E(c)} →</strong>\n    </a>')
def lista(rub, rader, l):
    li = "\n".join(f'        <li style="margin: 0 0 0.6rem; padding: 0;"><a href="{PRE[l]}/collections/{h}">{E(titel(t, l))}</a></li>' for t, h in rader)
    return f'    <div>\n      <h3 style="margin-top: 0; font-size: 1.4rem;">{E(rub)}</h3>\n      <ul style="list-style: none; padding: 0; margin: 0;">\n{li}\n      </ul>\n    </div>'
def bygg(l):
    g = gammal[l]; k = kort_ur(l); assert len(k) == 6, (l, list(k))
    i = g.index("<a href=", g.index("display: grid")); j = max(m.end() for m in re.finditer(KORT, g, re.S))
    slut = g.index("</div>", j) + 6
    grid = "\n\n    ".join(k[h] if h in k else nytt_kort(h, l) for h in ORDNING)
    fler = ('\n\n  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 2rem; margin: 3rem 0 0;">\n'
            + lista(R1[l], FLER, l) + "\n" + lista(titel("Present till", l), TILL, l) + "\n  </div>")
    # background: none tar bort temats länkunderstrykning, som annars blir ett streck tvärs över varje kort
    grid = grid.replace('style="display: block; padding: 2rem', 'style="display: block; background: none; padding: 2rem'); assert grid.count("background: none") == 9
    return g[:i] + grid + "\n\n  </div>" + fler + g[slut:]
os.makedirs("ut", exist_ok=True); res = {}
for l in LANG:
    b = bygg(l); open(f"ut/{l}.html", "w").write(b); res[l] = hashlib.sha256(b.encode()).hexdigest()
    hs = re.findall(r'href="([^"]+)"', b); assert len(hs) == 24 and len(set(hs)) == 24 and all(h.startswith(PRE[l] + "/collections/") for h in hs), (l, len(hs))
    assert b.count("<div") == b.count("</div>") and b.count("<a ") == b.count("</a>")
    print(l, len(b), res[l]); print("  ", re.findall(r"<h3[^>]*>(.*?)</h3>", b)); print("  ", re.findall(r"<li[^>]*><a[^>]*>(.*?)</a>", b))
json.dump(res, open("ut/sha.json", "w"), indent=1)
