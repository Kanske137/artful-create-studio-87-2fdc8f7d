"""Arenatavla: hemmaplanen, en planritning, groundhopping-listan och
bortaresorna. Fyra layouter (A förvald). Kartlagren är vanliga kartor som
kunden flyttar till sin egen plan."""
from __future__ import annotations

from fbkit import ANTON, BAR, CREAM, INK, MONO, PAPER, SERIF, WHITE, FLayout, build_template, common_assets, svg

A_, F_, G_ = "Arenan", "Fakta", "Arenorna"
GREY = "#6B665C"

HOME = (18.0686, 59.3293)
SWEDEN = (15.6, 61.4)

GROUNDS = [("Björkvallen", "1–0 · 2019"), ("Ekhagens IP", "2–2 · 2019"), ("Sjövallen", "3–1 · 2020"),
           ("Furuvik IP", "0–1 · 2021"), ("Lindängen", "4–2 · 2021"), ("Strandvallen", "1–1 · 2022"),
           ("Hagaparkens IP", "2–0 · 2022"), ("Norrvallen", "0–0 · 2023"), ("Kvarnvallen", "3–3 · 2024"),
           ("Tallbacken", "2–1 · 2024"), ("Älvvallen", "1–2 · 2025"), ("Solvallens IP", "5–0 · 2026")]

SPECS = [("Kapacitet", "2 400"), ("Invigd", "1952"), ("Underlag", "Gräs"), ("Mått", "105 × 68 m")]

LIST1 = "Ekhagens IP  2–1\nSjövallen  0–0\nFuruvik IP  3–3\nLindängen  1–2"
LIST2 = "Norrvallen  4–0\nTallbacken  2–2\nÄlvvallen  1–0\nKvarnvallen  2–3"

ORDER = (["at-title", "at-sub", "at-name", "at-club", "at-since", "at-coords", "at-custom"] +
         [f"at-{k}{i}" for i in range(1, 5) for k in ("l", "v")] +
         [f"at-{k}{i}" for i in range(1, 13) for k in ("g", "d")])

FIELDS = {
    "at-title": ("Rubrik", "Mina arenor", A_, {}),
    "at-sub": ("Underrubrik", "Groundhopping 2019–2026", A_, {}),
    "at-name": ("Arenans namn", "Björkvallen", A_, {}),
    "at-club": ("Klubb", "Björkvallens IF", A_, {"half": True}),
    "at-since": ("Sedan", "Hemmaplan sedan 1952", A_, {"half": True}),
    "at-coords": ("Koordinater", "59.3293° N, 18.0686° E", A_, {"toggle": True}),
    "at-custom": ("Egen rad", "Där vi står varannan söndag", A_, {"toggle": True}),
    **{f"at-l{i + 1}": (f"Etikett {i + 1}", lab, F_, {"half": True}) for i, (lab, _v) in enumerate(SPECS)},
    **{f"at-v{i + 1}": (f"Värde {i + 1}", val, F_, {"half": True}) for i, (_l, val) in enumerate(SPECS)},
    **{f"at-g{i + 1}": (f"Arena {i + 1}", g, G_, {"half": True}) for i, (g, _d) in enumerate(GROUNDS)},
    **{f"at-d{i + 1}": (f"Resultat och år {i + 1}", d, G_, {"half": True}) for i, (_g, d) in enumerate(GROUNDS)},
}


def f(L: FLayout, id, x, y, w, h, txt=None, **st):
    name, default, group, extra = FIELDS[id]
    return L.t(id, name, x, y, w, h, txt or default, group=group, half=extra.get("half", False),
               toggle=extra.get("toggle", False), **st)


def stadium_plan() -> str:
    """Planritning ovanifrån: läktare runt planen, vita linjer."""
    w, h = 460, 420
    o = '<g fill="none" stroke="#FFFFFF" stroke-width="2">'
    o += f'<rect x="10" y="10" width="{w - 20}" height="{h - 20}" rx="38"/>'
    o += f'<rect x="58" y="58" width="{w - 116}" height="{h - 116}" rx="6"/>'
    # Planen med linjer.
    px0, py0, px1, py1 = 90, 86, w - 90, h - 86
    cx, cy = w / 2, h / 2
    o += f'<rect x="{px0}" y="{py0}" width="{px1 - px0}" height="{py1 - py0}"/>'
    o += f'<line x1="{cx}" y1="{py0}" x2="{cx}" y2="{py1}"/><circle cx="{cx}" cy="{cy}" r="30"/>'
    for left in (True, False):
        x = px0 if left else px1
        d = 1 if left else -1
        o += f'<path d="M{x} {cy - 66} L{x + d * 50} {cy - 66} L{x + d * 50} {cy + 66} L{x} {cy + 66}"/>'
        o += f'<path d="M{x} {cy - 28} L{x + d * 18} {cy - 28} L{x + d * 18} {cy + 28} L{x} {cy + 28}"/>'
    o += "</g>"
    # Läktarrader (tunna linjer) på de fyra sidorna.
    rows = '<g stroke="#FFFFFF" stroke-width="1" opacity="0.55">'
    for i in range(1, 5):
        k = 10 + i * 9.6
        rows += f'<line x1="{58}" y1="{k}" x2="{w - 58}" y2="{k}"/><line x1="{58}" y1="{h - k}" x2="{w - 58}" y2="{h - k}"/>'
        rows += f'<line x1="{k}" y1="{58}" x2="{k}" y2="{h - 58}"/><line x1="{w - k}" y1="{58}" x2="{w - k}" y2="{h - 58}"/>'
    rows += "</g>"
    # Måttpilar under ritningen.
    dims = ('<g stroke="#FFFFFF" stroke-width="1.5">'
            f'<line x1="{px0}" y1="{h - 2}" x2="{px1}" y2="{h - 2}" stroke-dasharray="4 4"/></g>')
    return svg(w, h, o + rows + dims)


def layout_a() -> FLayout:
    L = FLayout("at-a", PAPER, ORDER)
    L.map("at-map", "Karta", 40, 40, 520, 520, HOME, 15.2)
    L.fill("at-a-bar", 40, 578, 64, 8, "p")
    f(L, "at-name", 40, 596, 520, 82, px=74, font=ANTON, align="left", upper=True, ls=0.01)
    f(L, "at-club", 40, 682, 300, 26, px=18, bold=True, align="left")
    f(L, "at-since", 340, 682, 220, 26, px=12, font=MONO, color=GREY, align="right", ls=0.12, upper=True)
    L.hline("at-a-rule", 40, 718, 520, 1, INK)
    f(L, "at-coords", 40, 728, 260, 24, px=12, font=MONO, color=GREY, align="left", ls=0.1)
    f(L, "at-custom", 300, 726, 260, 30, px=19, font=SERIF, italic=True, align="right")
    return L


def layout_b() -> FLayout:
    L = FLayout("at-b", "#1D3B8F", ORDER)
    L.fill("at-paint", 0, 0, 600, 800, "p", z=0)
    L.frame("at-b-frame", 30, 30, 540, 740, 1.5, WHITE)
    L.t("at-b-kicker", "Etikett", 50, 50, 250, 22, "Planritning", px=12, font=MONO, color=WHITE, align="left",
        ls=0.2, upper=True)
    f(L, "at-since", 300, 50, 250, 22, px=12, font=MONO, color=WHITE, align="right", ls=0.12, upper=True)
    L.image("at-b-plan", "Grafik", 70, 96, 460, 420, "fb-stadium-plan.svg")
    f(L, "at-name", 50, 536, 500, 76, px=66, font=ANTON, color=WHITE, align="left", upper=True)
    f(L, "at-club", 50, 612, 500, 26, px=17, color=WHITE, bold=True, align="left")
    L.hline("at-b-rule", 50, 652, 500, 1, WHITE)
    for i in range(4):
        x = 50 + (i % 2) * 260
        y = 664 + (i // 2) * 50
        f(L, f"at-l{i + 1}", x, y, 240, 18, px=11, font=MONO, color=WHITE, align="left", ls=0.18, upper=True)
        f(L, f"at-v{i + 1}", x, y + 18, 240, 30, px=26, font=ANTON, color=WHITE, align="left")
    return L


def layout_c() -> FLayout:
    L = FLayout("at-c", CREAM, ORDER)
    f(L, "at-title", 40, 36, 520, 66, px=58, font=ANTON, upper=True, ls=0.02)
    f(L, "at-sub", 40, 104, 520, 22, px=13, font=MONO, color=GREY, ls=0.18, upper=True)
    for i in range(12):
        col, row = i % 3, i // 3
        x = 40 + col * 174
        y = 148 + row * 152
        L.fill(f"at-c-dot{i + 1}", x + 57, y + 8, 60, 60, "p", z=4, shape="circle")
        L.t(f"at-c-num{i + 1}", "Etikett", x + 57, y + 8, 60, 60, f"{i + 1:02d}", px=26, font=ANTON, role="acct")
        f(L, f"at-g{i + 1}", x, y + 76, 174, 26, px=16, bold=True)
        f(L, f"at-d{i + 1}", x, y + 102, 174, 20, px=12, font=MONO, color=GREY, ls=0.08)
    return L


def layout_d() -> FLayout:
    L = FLayout("at-d", PAPER, ORDER)
    f(L, "at-sub", 40, 32, 520, 22, px=13, font=MONO, color=GREY, ls=0.18,
      upper=True)
    f(L, "at-title", 40, 56, 520, 62, px=54, font=ANTON, upper=True, ls=0.02)
    L.map("at-map", "Karta", 40, 128, 520, 420, SWEDEN, 4.1)
    L.fill("at-d-bar", 40, 566, 64, 8, "p")
    L.t("at-list1", "Textruta", 40, 588, 250, 140, LIST1, px=17, align="left", valign="top", area=True, fit=False)
    L.t("at-list2", "Textruta", 310, 588, 250, 140, LIST2, px=17, align="left", valign="top", area=True, fit=False)
    f(L, "at-custom", 40, 738, 520, 32, px=20, font=SERIF, italic=True, align="left")
    return L


STRINGS = {
    "Hemmaplanen": ("The home ground", "Hjemmebanen", "Kotikenttä"),
    "Planritningen": ("The blueprint", "Plantegningen", "Pohjapiirros"),
    "Mina arenor": ("My grounds", "Mine stadioner", "Minun kenttäni"),
    "Bortaresorna": ("The away days", "Udebaneturene", "Vierasmatkat"),
    "Arenan": ("The ground", "Stadion", "Kenttä"),
    "Fakta": ("Facts", "Fakta", "Faktat"),
    "Arenorna": ("The grounds", "Stadionerne", "Kentät"),
    "Rubrik": ("Heading", "Overskrift", "Otsikko"),
    "Underrubrik": ("Subheading", "Underoverskrift", "Alaotsikko"),
    "Arenans namn": ("Ground name", "Stadionets navn", "Kentän nimi"),
    "Klubb": ("Club", "Klub", "Seura"),
    "Sedan": ("Since", "Siden", "Vuodesta"),
    "Koordinater": ("Coordinates", "Koordinater", "Koordinaatit"),
    "Egen rad": ("Your own line", "Egen linje", "Oma rivi"),
    **{f"Etikett {i}": (f"Label {i}", f"Etiket {i}", f"Tunniste {i}") for i in range(1, 5)},
    **{f"Värde {i}": (f"Value {i}", f"Værdi {i}", f"Arvo {i}") for i in range(1, 5)},
    **{f"Arena {i}": (f"Ground {i}", f"Stadion {i}", f"Kenttä {i}") for i in range(1, 13)},
    **{f"Resultat och år {i}": (f"Score and year {i}", f"Resultat og år {i}", f"Tulos ja vuosi {i}")
       for i in range(1, 13)},
    # Exempeltexter
    "Groundhopping 2019–2026": ("Groundhopping 2019–2026",) * 3,
    "Björkvallen": ("Björkvallen",) * 3,
    "Björkvallens IF": ("Björkvallens IF",) * 3,
    "Hemmaplan sedan 1952": ("Home since 1952", "Hjemmebane siden 1952", "Kotikenttä vuodesta 1952"),
    "59.3293° N, 18.0686° E": ("59.3293° N, 18.0686° E",) * 3,
    "Där vi står varannan söndag": ("Where we stand every other Sunday", "Hvor vi står hver anden søndag",
                                    "Siellä seisomme joka toinen sunnuntai"),
    "Kapacitet": ("Capacity", "Kapacitet", "Kapasiteetti"),
    "2 400": ("2,400", "2.400", "2 400"),
    "Invigd": ("Opened", "Indviet", "Avattu"),
    "1952": ("1952",) * 3,
    "Underlag": ("Surface", "Underlag", "Alusta"),
    "Gräs": ("Grass", "Græs", "Nurmi"),
    "Mått": ("Dimensions", "Mål", "Mitat"),
    "105 × 68 m": ("105 × 68 m",) * 3,
    **{g: (g,) * 3 for g, _d in GROUNDS},
    **{d: (d,) * 3 for _g, d in GROUNDS},
    **{f"{i:02d}": (f"{i:02d}",) * 3 for i in range(1, 13)},
    LIST1: (LIST1,) * 3,
    LIST2: (LIST2,) * 3,
    "Planritning": ("Blueprint", "Plantegning", "Pohjapiirros"),
}


LAYOUTS = [("standard", "Hemmaplanen", layout_a), ("at-b", "Planritningen", layout_b),
           ("at-c", "Mina arenor", layout_c), ("at-d", "Bortaresorna", layout_d)]


def build() -> dict:
    return build_template([(lid, name, fn()) for lid, name, fn in LAYOUTS], STRINGS)


def assets() -> dict[str, str]:
    out = common_assets(set())
    out["fb-stadium-plan.svg"] = stadium_plan()
    return out
