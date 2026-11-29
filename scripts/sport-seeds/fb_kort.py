"""Fotbollskort: kundens foto som ett spelarkort. Fyra layouter (A förvald):
klassiskt kort, stor siffra, retro samlarbild och tidningsomslaget."""
from __future__ import annotations

from fbkit import ANTON, CREAM, INK, MONO, WHITE, FLayout, build_template, common_assets

P, R, C = "Spelaren", "Betyg", "Omslaget"

STATS = [("Fart", "91"), ("Skott", "86"), ("Passning", "82"), ("Dribbling", "89"), ("Försvar", "64"), ("Fysik", "78")]

ORDER = (["fk-name", "fk-number", "fk-position", "fk-team", "fk-season", "fk-born", "fk-height", "fk-custom", "fk-from",
          "fk-rating"] + [f"fk-{k}{i}" for i in range(1, 7) for k in ("l", "v")] +
         ["fk-issue", "fk-headline", "fk-sub", "fk-sub2", "fk-big", "fk-bigl", "fk-quote"])

FIELDS = {
    "fk-name": ("Namn", "Alva Lindqvist", P, {}),
    "fk-number": ("Nummer", "9", P, {"half": True}),
    "fk-position": ("Position", "Anfallare", P, {"half": True}),
    "fk-team": ("Lag", "Björkvallens IF", P, {}),
    "fk-season": ("Säsong", "Säsongen 2026", P, {}),
    "fk-born": ("Född", "Född 2015", P, {"half": True}),
    "fk-height": ("Längd", "148 cm", P, {"half": True}),
    "fk-custom": ("Egen rad", "Världens bästa anfallare", P, {"toggle": True}),
    "fk-from": ("Hälsning", "Från farmor och farfar", P, {"toggle": True}),
    "fk-rating": ("Totalbetyg", "87", R, {}),
    **{f"fk-l{i + 1}": (f"Egenskap {i + 1}", lab, R, {"half": True}) for i, (lab, _v) in enumerate(STATS)},
    **{f"fk-v{i + 1}": (f"Betyg {i + 1}", val, R, {"half": True}) for i, (_l, val) in enumerate(STATS)},
    "fk-issue": ("Tidningens nummer", "NR 12\nDEC 2026", C, {}),
    "fk-headline": ("Rubrik", "Årets genombrott", C, {}),
    "fk-sub": ("Ingress", "Alva, 11, om hattricket borta mot Ekhagen", C, {}),
    "fk-sub2": ("Andra puffen", "Hemligheten bakom vänsterfoten", C, {}),
    "fk-big": ("Siffran", "27", C, {"half": True}),
    "fk-bigl": ("Siffrans text", "MÅL I SERIEN", C, {"half": True}),
    "fk-quote": ("Citat", "Tränaren: \"Omöjlig att stoppa\"", C, {}),
}


def f(L: FLayout, id, x, y, w, h, **st):
    name, txt, group, extra = FIELDS[id]
    return L.t(id, name, x, y, w, h, txt, group=group, half=extra.get("half", False),
               toggle=extra.get("toggle", False), **st)


def layout_a() -> FLayout:
    L = FLayout("fk-a", "#B3202A", ORDER)
    L.fill("fk-paint", 0, 0, 600, 800, "p", z=0)
    L.frame("fk-a-frame", 36, 36, 528, 728, 3, WHITE, kind="frame-rounded", z=2)
    f(L, "fk-rating", 66, 62, 150, 84, px=76, font=ANTON, role="acct", align="left")
    f(L, "fk-position", 66, 146, 150, 22, px=13, font=MONO, color=WHITE, align="left", ls=0.12, upper=True)
    L.hline("fk-a-short", 66, 182, 48, 2, WHITE)
    f(L, "fk-team", 66, 194, 150, 44, px=14, color=WHITE, bold=True, align="left", valign="top", fit=False)
    f(L, "fk-season", 66, 240, 150, 20, px=11, font=MONO, color=WHITE, align="left", ls=0.1, upper=True)
    L.photo("fk-photo", "Foto", 226, 120, 236, 362)
    L.fill("fk-a-chip", 474, 120, 60, 56, "band", z=4)
    f(L, "fk-number", 474, 120, 60, 56, px=38, font=ANTON, role="inkp", z=11)
    L.fill("fk-a-band", 38, 494, 524, 66, "band", z=4)
    f(L, "fk-name", 54, 496, 492, 62, px=46, font=ANTON, color=INK, upper=True, ls=0.02, z=11)
    for i in range(6):
        col, row = i % 3, i // 3
        x = 66 + col * 160
        y = 586 + row * 48
        f(L, f"fk-l{i + 1}", x, y, 92, 30, px=13, color=WHITE, bold=True, align="left")
        f(L, f"fk-v{i + 1}", x + 92, y, 48, 30, px=20, font=MONO, color=WHITE, align="right")
        L.hline(f"fk-a-rule{i}", x, y + 34, 140, 1, "#FFFFFF", z=6)
    f(L, "fk-custom", 66, 696, 468, 34, px=15, color=WHITE)
    return L


def layout_b() -> FLayout:
    L = FLayout("fk-b", CREAM, ORDER)
    f(L, "fk-team", 40, 40, 220, 20, px=12, font=MONO, align="left", ls=0.14, upper=True)
    f(L, "fk-position", 260, 40, 160, 20, px=12, font=MONO, align="center", ls=0.14, upper=True)
    f(L, "fk-season", 420, 40, 140, 20, px=12, font=MONO, align="right", ls=0.14, upper=True)
    L.hline("fk-b-top", 40, 66, 520, 2, INK)
    f(L, "fk-number", 24, 80, 330, 360, px=330, font=ANTON, role="inkp", align="left", fit=True, z=2)
    L.photo("fk-photo", "Foto", 286, 96, 274, 340, z=4)
    f(L, "fk-name", 40, 446, 520, 74, px=66, font=ANTON, align="left", upper=True, ls=0.01)
    L.hline("fk-b-mid", 40, 530, 520, 2, INK)
    for i in range(6):
        col, row = i % 2, i // 2
        x = 40 + col * 276
        y = 546 + row * 40
        f(L, f"fk-l{i + 1}", x, y, 160, 28, px=15, bold=True, align="left")
        f(L, f"fk-v{i + 1}", x + 160, y, 84, 28, px=20, font=MONO, align="right")
        L.hline(f"fk-b-rule{i}", x, y + 32, 244, 1, "#BDB6A8", z=6)
    f(L, "fk-custom", 40, 676, 520, 26, px=15, color="#3D3A34", align="left")
    return L


def layout_c() -> FLayout:
    L = FLayout("fk-c", "#E9E1D1", ORDER)
    f(L, "fk-season", 56, 44, 340, 44, px=34, font=ANTON, align="left", upper=True, ls=0.03)
    L.t("fk-c-lbl", "Etikett", 400, 56, 144, 22, "SAMLARBILD", px=13, font=MONO, align="right", ls=0.14)
    L.solid("fk-c-card", 56, 104, 488, 572, WHITE)
    L.photo("fk-photo", "Foto", 70, 118, 460, 452)
    L.solid("fk-c-circle", 86, 134, 64, 64, WHITE, z=5, shape="circle")
    f(L, "fk-number", 86, 134, 64, 64, px=34, font=ANTON, role="inkp", z=11)
    L.fill("fk-c-band", 70, 570, 460, 92, "p", z=4)
    f(L, "fk-name", 88, 580, 300, 46, px=40, font=ANTON, color=WHITE, align="left", upper=True, ls=0.02, z=11)
    f(L, "fk-position", 88, 628, 300, 22, px=13, color=WHITE, align="left", z=11)
    f(L, "fk-born", 390, 586, 122, 22, px=12, font=MONO, color=WHITE, align="right", upper=True, z=11)
    f(L, "fk-height", 390, 610, 122, 22, px=12, font=MONO, color=WHITE, align="right", upper=True, z=11)
    f(L, "fk-custom", 56, 694, 240, 40, px=13, color="#3D3A34", align="left")
    f(L, "fk-from", 304, 694, 240, 40, px=13, color="#3D3A34", align="right")
    return L


def layout_d() -> FLayout:
    L = FLayout("fk-d", "#B3202A", ORDER)
    L.fill("fk-paint", 0, 0, 600, 800, "p", z=0)
    L.t("fk-d-mast", "Etikett", 28, 18, 400, 120, "SÄSONG", px=112, font=ANTON, role="acct", align="left",
        upper=True, ls=-0.01)
    f(L, "fk-issue", 440, 40, 132, 52, px=11, font=MONO, color=WHITE, align="right", ls=0.12, upper=True)
    L.t("fk-d-price", "Etikett", 400, 94, 172, 20, "PRIS: OVÄRDERLIG", px=11, font=MONO, color=WHITE,
        align="right", ls=0.12)
    L.photo("fk-photo", "Foto", 236, 146, 336, 524)
    f(L, "fk-headline", 28, 156, 196, 110, px=30, font=ANTON, color=WHITE, align="left", valign="top",
      upper=True, fit=False)
    f(L, "fk-sub", 28, 270, 196, 60, px=14, color=WHITE, align="left", valign="top", fit=False)
    L.t("fk-d-excl", "Etikett", 28, 350, 196, 28, "EXKLUSIVT", px=22, font=ANTON, role="acct", align="left")
    f(L, "fk-sub2", 28, 380, 196, 60, px=14, color=WHITE, align="left", valign="top", fit=False)
    f(L, "fk-big", 28, 500, 196, 76, px=72, font=ANTON, color=WHITE, align="left")
    f(L, "fk-bigl", 28, 578, 196, 22, px=12, color=WHITE, bold=True, align="left", ls=0.08, upper=True)
    L.solid("fk-d-band", 0, 690, 600, 110, WHITE, z=4)
    f(L, "fk-name", 28, 712, 300, 52, px=36, font=ANTON, align="left", upper=True, z=11)
    f(L, "fk-quote", 330, 710, 242, 24, px=13, align="right", z=11)
    f(L, "fk-team", 330, 736, 242, 24, px=13, align="right", z=11)
    return L


STRINGS = {
    # Layouter, grupper och variantetikett
    "Klassiskt kort": ("Classic card", "Klassisk kort", "Klassinen kortti"),
    "Stor siffra": ("Big number", "Stort nummer", "Iso numero"),
    "Retro samlarbild": ("Retro sticker", "Retro samlebillede", "Retro keräilykuva"),
    "Tidningsomslaget": ("Magazine cover", "Magasinforsiden", "Lehden kansi"),
    "Spelaren": ("The player", "Spilleren", "Pelaaja"),
    "Betyg": ("Ratings", "Ratings", "Arvosanat"),
    "Omslaget": ("The cover", "Forsiden", "Kansi"),
    # Fältnamn
    "Namn": ("Name", "Navn", "Nimi"),
    "Nummer": ("Number", "Nummer", "Numero"),
    "Position": ("Position", "Position", "Pelipaikka"),
    "Lag": ("Team", "Hold", "Joukkue"),
    "Säsong": ("Season", "Sæson", "Kausi"),
    "Född": ("Born", "Født", "Syntynyt"),
    "Längd": ("Height", "Højde", "Pituus"),
    "Egen rad": ("Your own line", "Egen linje", "Oma rivi"),
    "Hälsning": ("Greeting", "Hilsen", "Tervehdys"),
    "Totalbetyg": ("Overall rating", "Samlet rating", "Kokonaisarvosana"),
    **{f"Egenskap {i}": (f"Skill {i}", f"Egenskab {i}", f"Ominaisuus {i}") for i in range(1, 7)},
    **{f"Betyg {i}": (f"Rating {i}", f"Rating {i}", f"Arvosana {i}") for i in range(1, 7)},
    "Tidningens nummer": ("Issue", "Udgave", "Numero ja kuukausi"),
    "Rubrik": ("Headline", "Overskrift", "Otsikko"),
    "Ingress": ("Standfirst", "Underrubrik", "Ingressi"),
    "Andra puffen": ("Second cover line", "Anden forsidehenvisning", "Toinen nosto"),
    "Siffran": ("The number", "Tallet", "Luku"),
    "Siffrans text": ("Number caption", "Tallets tekst", "Luvun teksti"),
    "Citat": ("Quote", "Citat", "Lainaus"),
    # Exempeltexter
    "Alva Lindqvist": ("Alva Lindqvist",) * 3,
    "9": ("9",) * 3,
    "Anfallare": ("Striker", "Angriber", "Hyökkääjä"),
    "Björkvallens IF": ("Björkvallens IF",) * 3,
    "Säsongen 2026": ("Season 2026", "Sæsonen 2026", "Kausi 2026"),
    "Född 2015": ("Born 2015", "Født 2015", "Syntynyt 2015"),
    "148 cm": ("148 cm",) * 3,
    "Världens bästa anfallare": ("The best striker in the world", "Verdens bedste angriber", "Maailman paras hyökkääjä"),
    "Från farmor och farfar": ("Love from Grandma and Grandpa", "Fra farmor og farfar", "Mummilta ja papalta"),
    "87": ("87",) * 3,
    "Fart": ("Pace", "Fart", "Nopeus"),
    "Skott": ("Shooting", "Skud", "Laukaus"),
    "Passning": ("Passing", "Aflevering", "Syöttö"),
    "Dribbling": ("Dribbling", "Dribling", "Kuljetus"),
    "Försvar": ("Defending", "Forsvar", "Puolustus"),
    "Fysik": ("Physical", "Fysik", "Fysiikka"),
    **{v: (v,) * 3 for _l, v in STATS},
    "NR 12\nDEC 2026": ("NO 12\nDEC 2026", "NR 12\nDEC 2026", "NRO 12\nJOULU 2026"),
    "Årets genombrott": ("Breakthrough of the year", "Årets gennembrud", "Vuoden läpimurto"),
    "Alva, 11, om hattricket borta mot Ekhagen": ("Alva, 11, on her hat-trick away at Ekhagen",
                                                  "Alva, 11, om hattricket ude mod Ekhagen",
                                                  "Alva, 11, hattrickistä vieraissa Ekhagenia vastaan"),
    "Hemligheten bakom vänsterfoten": ("The secret behind that left foot", "Hemmeligheden bag venstrebenet",
                                       "Vasemman jalan salaisuus"),
    "27": ("27",) * 3,
    "MÅL I SERIEN": ("LEAGUE GOALS", "MÅL I SERIEN", "SARJAMAALIA"),
    "Tränaren: \"Omöjlig att stoppa\"": ("The coach: \"Impossible to stop\"", "Træneren: \"Umulig at stoppe\"",
                                         "Valmentaja: \"Mahdoton pysäyttää\""),
    # Fasta etiketter
    "SAMLARBILD": ("COLLECTOR CARD", "SAMLEBILLEDE", "KERÄILYKUVA"),
    "SÄSONG": ("SEASON", "SÆSON", "KAUSI"),
    "PRIS: OVÄRDERLIG": ("PRICE: PRICELESS", "PRIS: UVURDERLIG", "HINTA: KORVAAMATON"),
    "EXKLUSIVT": ("EXCLUSIVE", "EKSKLUSIVT", "YKSINOIKEUDELLA"),
}


LAYOUTS = [("standard", "Klassiskt kort", layout_a), ("fk-b", "Stor siffra", layout_b),
           ("fk-c", "Retro samlarbild", layout_c), ("fk-d", "Tidningsomslaget", layout_d)]


def build() -> dict:
    return build_template([(lid, name, fn()) for lid, name, fn in LAYOUTS], STRINGS)


def assets() -> dict[str, str]:
    return common_assets({WHITE})
