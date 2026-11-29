"""Matchtavla: en match man vill minnas. Fyra layouter (A förvald):
typografisk, stjärnhimmel över arenan, biljetten och målen i tur och ordning."""
from __future__ import annotations

from fbkit import ANTON, CREAM, INK, MONO, PAPER, WHITE, FLayout, build_template, common_assets

M, G, T = "Matchen", "Målen", "Biljetten"
GREY = "#6B665C"
TICKET_BG = "#D9D3C7"

EVENTS = ["12'  Alva Lindqvist  1–0", "23'  Noah Berg  1–1", "38'  Alva Lindqvist  2–1",
          "51'  Elsa Holm  3–1", "77'  Liam Ek  3–2", "90+2'  Slutsignal"]

ORDER = (["mt-kicker", "mt-home", "mt-away", "mt-score", "mt-date", "mt-time", "mt-venue", "mt-crowd", "mt-coords",
          "mt-custom"] + [f"mt-e{i}" for i in range(1, 7)] + ["mt-sec", "mt-row", "mt-seat", "mt-gate"])

FIELDS = {
    "mt-kicker": ("Rubrik", "En dag att minnas", M, {}),
    "mt-home": ("Hemmalag", "Björkvallens IF", M, {}),
    "mt-away": ("Bortalag", "IK Ekhagen", M, {}),
    "mt-score": ("Resultat", "3–2", M, {}),
    "mt-date": ("Datum", "14 juni 2026", M, {"half": True}),
    "mt-time": ("Avspark", "15.00", M, {"half": True}),
    "mt-venue": ("Arena", "Björkvallen", M, {"half": True}),
    "mt-crowd": ("Publik", "Publik: 212", M, {"half": True}),
    "mt-coords": ("Koordinater", "59.3293° N, 18.0686° E", M, {"toggle": True}),
    "mt-custom": ("Egen rad", "Första matchen med pappa på läktaren", M, {"toggle": True}),
    **{f"mt-e{i + 1}": (f"Händelse {i + 1}", e, G, {"toggle": i >= 4}) for i, e in enumerate(EVENTS)},
    "mt-sec": ("Sektion", "B", T, {"half": True}),
    "mt-row": ("Rad", "7", T, {"half": True}),
    "mt-seat": ("Plats", "14", T, {"half": True}),
    "mt-gate": ("Ingång", "3", T, {"half": True}),
}

HG = "Alva Lindqvist 12', 38'\nElsa Holm 51'"
AG = "Noah Berg 23'\nLiam Ek 77'"


def f(L: FLayout, id, x, y, w, h, **st):
    name, txt, group, extra = FIELDS[id]
    return L.t(id, name, x, y, w, h, txt, group=group, half=extra.get("half", False),
               toggle=extra.get("toggle", False), **st)


def layout_a() -> FLayout:
    L = FLayout("mt-a", PAPER, ORDER)
    L.fill("mt-a-bar", 40, 40, 520, 12, "p")
    f(L, "mt-kicker", 40, 70, 520, 24, px=13, font=MONO, align="center", ls=0.2, upper=True)
    f(L, "mt-home", 40, 112, 520, 84, px=66, font=ANTON, upper=True)
    L.t("mt-a-vs", "Etikett", 40, 198, 520, 24, "mot", px=24, font=SERIF_I, italic=True, color=GREY)
    f(L, "mt-away", 40, 224, 520, 84, px=66, font=ANTON, upper=True)
    f(L, "mt-score", 40, 316, 520, 230, px=230, font=ANTON, role="inkp")
    L.hline("mt-a-rule1", 40, 560, 520, 2, INK)
    f(L, "mt-date", 40, 574, 260, 24, px=13, font=MONO, align="left", ls=0.1, upper=True)
    f(L, "mt-venue", 300, 574, 260, 24, px=13, font=MONO, align="right", ls=0.1, upper=True)
    f(L, "mt-time", 40, 600, 260, 24, px=13, font=MONO, align="left", ls=0.1, upper=True)
    f(L, "mt-crowd", 300, 600, 260, 24, px=13, font=MONO, align="right", ls=0.1, upper=True)
    L.t("mt-hg", "Textruta", 40, 640, 250, 84, HG, px=15, align="left", valign="top", area=True, fit=False)
    L.t("mt-ag", "Textruta", 310, 640, 250, 84, AG, px=15, align="right", valign="top", area=True, fit=False)
    L.hline("mt-a-rule2", 40, 732, 520, 1, INK)
    f(L, "mt-custom", 40, 740, 520, 34, px=20, font=SERIF_I, italic=True)
    return L


def layout_b() -> FLayout:
    L = FLayout("mt-b", CREAM, ORDER)
    f(L, "mt-kicker", 40, 44, 520, 22, px=13, font=MONO, ls=0.2, upper=True)
    L.starmap("mt-sky", "Stjärnhimmel", 110, 80, 380, 380, "2026-06-14", "15:00", (18.0686, 59.3293), "Björkvallen")
    f(L, "mt-home", 40, 476, 520, 46, px=34, font=ANTON, upper=True)
    f(L, "mt-score", 40, 522, 520, 92, px=84, font=ANTON, role="inkp")
    f(L, "mt-away", 40, 614, 520, 46, px=34, font=ANTON, upper=True)
    L.hline("mt-b-rule", 270, 672, 60, 2, INK)
    f(L, "mt-date", 40, 684, 520, 24, px=14, font=MONO, ls=0.12, upper=True)
    f(L, "mt-venue", 40, 710, 520, 24, px=14, font=MONO, ls=0.12, upper=True)
    f(L, "mt-coords", 40, 740, 520, 22, px=11, font=MONO, color=GREY, ls=0.12)
    return L


def layout_c() -> FLayout:
    L = FLayout("mt-c", TICKET_BG, ORDER)
    L.solid("mt-c-body", 90, 56, 420, 688, WHITE)
    L.fill("mt-c-head", 90, 56, 420, 112, "p", z=3)
    L.t("mt-c-label", "Etikett", 110, 72, 380, 40, "Inträdesbiljett", px=32, font=ANTON, role="acct", upper=True,
        ls=0.04)
    f(L, "mt-date", 110, 116, 380, 30, px=14, font=MONO, color=WHITE, ls=0.14, upper=True, z=11)
    f(L, "mt-home", 110, 188, 380, 58, px=42, font=ANTON, upper=True)
    L.t("mt-c-vs", "Etikett", 110, 246, 380, 22, "mot", px=22, font=SERIF_I, italic=True, color=GREY)
    f(L, "mt-away", 110, 268, 380, 58, px=42, font=ANTON, upper=True)
    f(L, "mt-score", 110, 330, 380, 124, px=112, font=ANTON, role="inkp")
    f(L, "mt-venue", 110, 462, 380, 26, px=17, bold=True)
    L.t("mt-c-kick", "Etikett", 110, 494, 190, 22, "Avspark", px=12, font=MONO, color=GREY, align="left", ls=0.14,
        upper=True)
    f(L, "mt-time", 300, 494, 190, 22, px=14, font=MONO, align="right", ls=0.1)
    f(L, "mt-crowd", 110, 520, 380, 22, px=12, font=MONO, color=GREY, align="left", ls=0.14, upper=True)
    L.hline("mt-c-perf", 90, 566, 420, 2, "#BDB6A8")
    L.solid("mt-c-notch1", 72, 549, 36, 36, TICKET_BG, z=4, shape="circle")
    L.solid("mt-c-notch2", 492, 549, 36, 36, TICKET_BG, z=4, shape="circle")
    for i, (fid, lab) in enumerate((("mt-sec", "Sektion"), ("mt-row", "Rad"), ("mt-seat", "Plats"),
                                     ("mt-gate", "Ingång"))):
        x = 110 + i * 95
        L.t(f"mt-c-l{i}", "Etikett", x, 590, 95, 20, lab, px=11, font=MONO, color=GREY, ls=0.14, upper=True)
        f(L, fid, x, 612, 95, 48, px=36, font=ANTON)
    f(L, "mt-custom", 110, 676, 380, 52, px=19, font=SERIF_I, italic=True, fit=False)
    return L


def layout_d() -> FLayout:
    L = FLayout("mt-d", "#B3202A", ORDER)
    L.fill("mt-paint", 0, 0, 600, 800, "p", z=0)
    f(L, "mt-kicker", 40, 44, 520, 22, px=13, font=MONO, color=WHITE, ls=0.2, upper=True)
    f(L, "mt-home", 40, 84, 190, 84, px=30, font=ANTON, color=WHITE, align="right", upper=True, fit=False)
    L.fill("mt-d-chip", 244, 84, 112, 84, "band", z=4)
    f(L, "mt-score", 244, 84, 112, 84, px=50, font=ANTON, role="inkp")
    f(L, "mt-away", 370, 84, 190, 84, px=30, font=ANTON, color=WHITE, align="left", upper=True, fit=False)
    L.vline("mt-d-axis", 299, 196, 484, 2, WHITE)
    for i in range(6):
        y = 206 + i * 78
        left = i % 2 == 0
        x = 40 if left else 316
        f(L, f"mt-e{i + 1}", x, y, 244, 32, px=17, color=WHITE, align="right" if left else "left", bold=True)
        L.solid(f"mt-d-dot{i}", 291, y + 8, 18, 18, WHITE, z=7, shape="circle")
    L.hline("mt-d-rule", 40, 700, 520, 1, WHITE)
    f(L, "mt-date", 40, 712, 260, 24, px=13, font=MONO, color=WHITE, align="left", ls=0.1, upper=True)
    f(L, "mt-venue", 300, 712, 260, 24, px=13, font=MONO, color=WHITE, align="right", ls=0.1, upper=True)
    f(L, "mt-custom", 40, 740, 520, 34, px=20, font=SERIF_I, italic=True, color=WHITE)
    return L


SERIF_I = "Cormorant Garamond"

STRINGS = {
    "Typografisk": ("Typographic", "Typografisk", "Typografinen"),
    "Stjärnhimmel över arenan": ("Stars over the ground", "Stjernehimlen over stadion", "Tähtitaivas kentän yllä"),
    "Biljetten": ("The ticket", "Billetten", "Lippu"),
    "Målen i tur och ordning": ("Goal by goal", "Målene i rækkefølge", "Maalit järjestyksessä"),
    "Matchen": ("The match", "Kampen", "Ottelu"),
    "Målen": ("The goals", "Målene", "Maalit"),
    "Rubrik": ("Heading", "Overskrift", "Otsikko"),
    "Hemmalag": ("Home team", "Hjemmehold", "Kotijoukkue"),
    "Bortalag": ("Away team", "Udehold", "Vierasjoukkue"),
    "Resultat": ("Score", "Resultat", "Tulos"),
    "Datum": ("Date", "Dato", "Päivämäärä"),
    "Avspark": ("Kick-off", "Kampstart", "Aloitus"),
    "Arena": ("Ground", "Stadion", "Kenttä"),
    "Publik": ("Attendance", "Tilskuere", "Yleisö"),
    "Koordinater": ("Coordinates", "Koordinater", "Koordinaatit"),
    "Egen rad": ("Your own line", "Egen linje", "Oma rivi"),
    **{f"Händelse {i}": (f"Event {i}", f"Hændelse {i}", f"Tapahtuma {i}") for i in range(1, 7)},
    "Sektion": ("Section", "Sektion", "Katsomo"),
    "Rad": ("Row", "Række", "Rivi"),
    "Plats": ("Seat", "Plads", "Paikka"),
    "Ingång": ("Gate", "Indgang", "Portti"),
    # Exempeltexter
    "En dag att minnas": ("A day to remember", "En dag at huske", "Päivä, jota ei unohda"),
    "Björkvallens IF": ("Björkvallens IF",) * 3,
    "IK Ekhagen": ("IK Ekhagen",) * 3,
    "3–2": ("3–2",) * 3,
    "14 juni 2026": ("14 June 2026", "14. juni 2026", "14. kesäkuuta 2026"),
    "15.00": ("3 pm", "15.00", "15.00"),
    "Björkvallen": ("Björkvallen",) * 3,
    "Publik: 212": ("Attendance: 212", "Tilskuere: 212", "Yleisö: 212"),
    "59.3293° N, 18.0686° E": ("59.3293° N, 18.0686° E",) * 3,
    "Första matchen med pappa på läktaren": ("First match with Dad in the stands",
                                             "Første kamp med far på lægterne",
                                             "Ensimmäinen ottelu isän kanssa katsomossa"),
    "12'  Alva Lindqvist  1–0": ("12'  Alva Lindqvist  1–0",) * 3,
    "23'  Noah Berg  1–1": ("23'  Noah Berg  1–1",) * 3,
    "38'  Alva Lindqvist  2–1": ("38'  Alva Lindqvist  2–1",) * 3,
    "51'  Elsa Holm  3–1": ("51'  Elsa Holm  3–1",) * 3,
    "77'  Liam Ek  3–2": ("77'  Liam Ek  3–2",) * 3,
    "90+2'  Slutsignal": ("90+2'  Full time", "90+2'  Slutfløjt", "90+2'  Loppuvihellys"),
    "B": ("B",) * 3,
    "7": ("7",) * 3,
    "14": ("14",) * 3,
    "3": ("3",) * 3,
    HG: (HG,) * 3,
    AG: (AG,) * 3,
    # Fasta etiketter
    "mot": ("vs", "mod", "vastaan"),
    "Inträdesbiljett": ("Admission ticket", "Adgangsbillet", "Pääsylippu"),
}


LAYOUTS = [("standard", "Typografisk", layout_a), ("mt-b", "Stjärnhimmel över arenan", layout_b),
           ("mt-c", "Biljetten", layout_c), ("mt-d", "Målen i tur och ordning", layout_d)]


def build() -> dict:
    return build_template([(lid, name, fn()) for lid, name, fn in LAYOUTS], STRINGS)


def assets() -> dict[str, str]:
    return common_assets({WHITE, TICKET_BG})
