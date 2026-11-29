"""Lagtavla: laget och säsongen. Fyra layouter (A förvald): säsongen med
lagbild och trupp, min första cup, truppen i tolv porträtt och
resultattavlan (LED)."""
from __future__ import annotations

from fbkit import ANTON, BAR, CREAM, INK, MONO, PAPER, SERIF, WHITE, FLayout, build_template, common_assets, svg

L_, C_, T_, S_ = "Laget", "Cupen", "Truppen", "Tabellen"
GREY = "#6B665C"
LED_BG = "#111111"
LED_PANEL = "#1A1A1A"

SQUAD = ["Wilma", "Ebba", "Liam", "Hugo", "Saga", "Nils", "Alva", "Elsa", "Oskar", "Noah", "Maja", "Vera"]
R1 = "1  Wilma\n3  Ebba\n4  Liam\n5  Hugo\n2  Saga\n8  Nils"
R2 = "6  Alva\n10  Elsa\n11  Oskar\n9  Noah\n7  Maja\n12  Vera"
CUP = [("Matcher", "4"), ("Mål", "3"), ("Medalj", "Ja!")]
TABLE = [("lt-w", "Vinster", "14"), ("lt-dr", "Oavgjorda", "3"), ("lt-lo", "Förluster", "2"), ("lt-gf", "Mål", "48–17")]

ORDER = (["lt-team", "lt-season", "lt-coach", "lt-custom", "lt-title", "lt-event", "lt-name"] +
         [f"lt-{k}{i}" for i in range(1, 4) for k in ("l", "v")] +
         [f"lt-n{i}" for i in range(1, 13)] + [t[0] for t in TABLE])

FIELDS = {
    "lt-team": ("Lagets namn", "Björkvallens IF F12", L_, {}),
    "lt-season": ("Säsong", "Säsongen 2026", L_, {"half": True}),
    "lt-coach": ("Tränare", "Tränare: Johan & Sara", L_, {"half": True, "toggle": True}),
    "lt-custom": ("Egen rad", "Bästa laget, bästa kompisarna", L_, {"toggle": True}),
    "lt-title": ("Rubrik", "Min första cup", C_, {}),
    "lt-event": ("Cupen", "Björkvallen Cup · juni 2026", C_, {}),
    "lt-name": ("Namn", "Alva, 7 år", C_, {}),
    **{f"lt-l{i + 1}": (f"Etikett {i + 1}", lab, C_, {"half": True}) for i, (lab, _v) in enumerate(CUP)},
    **{f"lt-v{i + 1}": (f"Värde {i + 1}", val, C_, {"half": True}) for i, (_l, val) in enumerate(CUP)},
    **{f"lt-n{i + 1}": (f"Spelare {i + 1}", n, T_, {"half": True}) for i, n in enumerate(SQUAD)},
    **{tid: (lab, val, S_, {"half": True}) for tid, lab, val in TABLE},
}


def f(L: FLayout, id, x, y, w, h, txt=None, **st):
    name, default, group, extra = FIELDS[id]
    return L.t(id, name, x, y, w, h, txt or default, group=group, half=extra.get("half", False),
               toggle=extra.get("toggle", False), **st)


def led_grid() -> str:
    dots = "".join(f'<circle cx="{x + 4}" cy="{y + 4}" r="1.6" fill="#2A2A2A"/>'
                   for y in range(0, 160, 8) for x in range(0, 160, 8))
    return svg(160, 160, f'<rect width="160" height="160" fill="{LED_PANEL}"/>{dots}')


def layout_a() -> FLayout:
    L = FLayout("lt-a", PAPER, ORDER)
    L.photo("lt-photo", "Foto", 40, 40, 520, 380)
    L.fill("lt-a-bar", 40, 438, 64, 8, "p")
    f(L, "lt-team", 40, 454, 520, 74, px=62, font=ANTON, align="left", upper=True)
    f(L, "lt-season", 40, 530, 260, 24, px=13, font=MONO, color=GREY, align="left", ls=0.14, upper=True)
    f(L, "lt-coach", 300, 530, 260, 24, px=15, bold=True, align="right")
    L.hline("lt-a-rule", 40, 566, 520, 1, INK)
    L.t("lt-r1", "Textruta", 40, 580, 250, 150, R1, px=16, align="left", valign="top", area=True, fit=False)
    L.t("lt-r2", "Textruta", 310, 580, 250, 150, R2, px=16, align="left", valign="top", area=True, fit=False)
    f(L, "lt-custom", 40, 738, 520, 34, px=20, font=SERIF, italic=True, align="left")
    return L


def layout_b() -> FLayout:
    L = FLayout("lt-b", "#B3202A", ORDER)
    L.fill("lt-paint", 0, 0, 600, 800, "p", z=0)
    f(L, "lt-title", 40, 40, 520, 84, px=74, font=ANTON, role="acct", upper=True)
    f(L, "lt-event", 40, 126, 520, 24, px=13, font=MONO, color=WHITE, ls=0.16, upper=True)
    L.solid("lt-b-polaroid", 100, 170, 400, 446, WHITE, z=2)
    L.photo("lt-photo", "Foto", 118, 188, 364, 364)
    f(L, "lt-name", 118, 560, 364, 46, px=32, font=SERIF, italic=True, color=INK)
    for i in range(3):
        x = 40 + i * 176
        f(L, f"lt-l{i + 1}", x, 642, 168, 20, px=12, font=MONO, color=WHITE, ls=0.16, upper=True)
        f(L, f"lt-v{i + 1}", x, 662, 168, 52, px=46, font=ANTON, color=WHITE)
    f(L, "lt-custom", 40, 730, 520, 36, px=20, font=SERIF, italic=True, color=WHITE)
    return L


def layout_c() -> FLayout:
    L = FLayout("lt-c", CREAM, ORDER)
    f(L, "lt-team", 40, 34, 520, 64, px=54, font=ANTON, upper=True)
    f(L, "lt-season", 40, 98, 520, 22, px=13, font=MONO, color=GREY, ls=0.16, upper=True)
    for i in range(12):
        col, row = i % 4, i // 4
        x = 40 + col * 130
        y = 140 + row * 182
        L.photo(f"lt-p{i + 1}", f"Foto {i + 1}", x + 10, y, 110, 110, shape="circle")
        f(L, f"lt-n{i + 1}", x, y + 116, 130, 24, px=15, bold=True)
    L.hline("lt-c-rule", 270, 690, 60, 2, INK)
    f(L, "lt-coach", 40, 702, 520, 24, px=15, bold=True)
    f(L, "lt-custom", 40, 732, 520, 34, px=20, font=SERIF, italic=True)
    return L


def layout_d() -> FLayout:
    L = FLayout("lt-d", LED_BG, ORDER)
    f(L, "lt-team", 40, 36, 520, 64, px=54, font=ANTON, color=WHITE, upper=True)
    f(L, "lt-season", 40, 100, 520, 22, px=13, font=MONO, color="#9A9A9A", ls=0.16, upper=True)
    L.image("lt-d-panel", "Grafik", 40, 140, 520, 556, "fb-led-grid.svg", fit="cover", z=1)
    for i, (tid, lab, _v) in enumerate(TABLE):
        y = 150 + i * 136
        L.t(f"lt-d-l{i}", "Etikett", 64, y, 220, 120, lab, px=16, font=MONO, color=WHITE, align="left", ls=0.2,
            upper=True)
        f(L, tid, 250, y, 286, 120, px=96, font=MONO, role="neon", align="right", bold=True)
        if i < 3:
            L.hline(f"lt-d-rule{i}", 64, y + 128, 472, 1, "#2E2E2E")
    f(L, "lt-custom", 40, 724, 520, 36, px=20, font=SERIF, italic=True, color=WHITE)
    return L


STRINGS = {
    "Säsongen": ("The season", "Sæsonen", "Kausi"),
    "Min första cup": ("My first cup", "Min første cup", "Ensimmäinen turnaukseni"),
    "Truppen": ("The squad", "Truppen", "Joukkue"),
    "Resultattavlan": ("The scoreboard", "Resultattavlen", "Tulostaulu"),
    "Laget": ("The team", "Holdet", "Joukkue"),
    "Cupen": ("The cup", "Cuppen", "Turnaus"),
    "Tabellen": ("The table", "Tabellen", "Sarjataulukko"),
    "Lagets namn": ("Team name", "Holdets navn", "Joukkueen nimi"),
    "Säsong": ("Season", "Sæson", "Kausi"),
    "Tränare": ("Coach", "Træner", "Valmentaja"),
    "Egen rad": ("Your own line", "Egen linje", "Oma rivi"),
    "Rubrik": ("Heading", "Overskrift", "Otsikko"),
    "Namn": ("Name", "Navn", "Nimi"),
    **{f"Etikett {i}": (f"Label {i}", f"Etiket {i}", f"Tunniste {i}") for i in range(1, 4)},
    **{f"Värde {i}": (f"Value {i}", f"Værdi {i}", f"Arvo {i}") for i in range(1, 4)},
    **{f"Spelare {i}": (f"Player {i}", f"Spiller {i}", f"Pelaaja {i}") for i in range(1, 13)},
    **{f"Foto {i}": (f"Photo {i}", f"Foto {i}", f"Kuva {i}") for i in range(1, 13)},
    "Vinster": ("Wins", "Sejre", "Voitot"),
    "Oavgjorda": ("Draws", "Uafgjorte", "Tasapelit"),
    "Förluster": ("Losses", "Nederlag", "Tappiot"),
    "Mål": ("Goals", "Mål", "Maalit"),
    # Exempeltexter
    "Björkvallens IF F12": ("Björkvallens IF U14 girls", "Björkvallens IF U14 piger", "Björkvallens IF T14"),
    "Säsongen 2026": ("Season 2026", "Sæsonen 2026", "Kausi 2026"),
    "Tränare: Johan & Sara": ("Coaches: Johan & Sara", "Trænere: Johan & Sara", "Valmentajat: Johan & Sara"),
    "Bästa laget, bästa kompisarna": ("Best team, best friends", "Bedste hold, bedste venner",
                                      "Paras joukkue, parhaat kaverit"),
    "Björkvallen Cup · juni 2026": ("Björkvallen Cup · June 2026", "Björkvallen Cup · juni 2026",
                                    "Björkvallen Cup · kesäkuu 2026"),
    "Alva, 7 år": ("Alva, age 7", "Alva, 7 år", "Alva, 7 v"),
    "Matcher": ("Matches", "Kampe", "Ottelut"),
    "4": ("4",) * 3,
    "3": ("3",) * 3,
    "Medalj": ("Medal", "Medalje", "Mitali"),
    "Ja!": ("Yes!", "Ja!", "Kyllä!"),
    "14": ("14",) * 3,
    "2": ("2",) * 3,
    "48–17": ("48–17",) * 3,
    R1: (R1,) * 3,
    R2: (R2,) * 3,
    **{n: (n,) * 3 for n in SQUAD},
}


LAYOUTS = [("standard", "Säsongen", layout_a), ("lt-b", "Min första cup", layout_b),
           ("lt-c", "Truppen", layout_c), ("lt-d", "Resultattavlan", layout_d)]


def build() -> dict:
    return build_template([(lid, name, fn()) for lid, name, fn in LAYOUTS], STRINGS)


def assets() -> dict[str, str]:
    out = common_assets({WHITE})
    out["fb-led-grid.svg"] = led_grid()
    return out
