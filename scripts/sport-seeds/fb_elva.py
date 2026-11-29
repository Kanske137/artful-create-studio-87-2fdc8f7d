"""Drömelvan: en startelva med egna namn. Fyra layouter (A förvald):
4-3-3 på lagfärgad plan, 7-manna 2-3-1, bröllopselvan 4-4-2 och 5-manna
som linjeskiss. Spelarprickarna är bildlager (håller formen när formatet
ändras), namn och nummer är textfält."""
from __future__ import annotations

from fbkit import ANTON, BAR, CREAM, INK, MONO, PAPER, SERIF, WHITE, FLayout, build_template, common_assets, per_scheme, svg

L_, C_ = "Laget", "Spelarna"
GREY = "#6B665C"
GOLD = "#A8864E"
BOARD = "#1F2A24"

NAMES = ["Wilma", "Ebba", "Liam", "Hugo", "Saga", "Nils", "Alva", "Elsa", "Oskar", "Noah", "Maja"]
NUMS = ["1", "3", "4", "5", "2", "8", "6", "10", "11", "9", "7"]

PW, PH = 520, 600  # planens ruta (3:4-layouten)


def pitch_lines(stroke: str, sw: float = 3, opacity: float = 1.0, small: bool = False) -> str:
    """Planens linjer i rutan 520 x 600, sidlinjer inskjutna så att
    beskärningen i andra format bara tar gräs."""
    x0, x1, y0, y1 = 40, 480, 30, 570
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    bw, bd = (264, 100) if not small else (200, 80)
    gw, gd = (120, 36) if not small else (0, 0)
    g = [f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}"/>',
         f'<line x1="{x0}" y1="{cy}" x2="{x1}" y2="{cy}"/>',
         f'<circle cx="{cx}" cy="{cy}" r="{60 if not small else 46}"/>']
    for top in (True, False):
        y = y0 if top else y1
        d = 1 if top else -1
        g.append(f'<path d="M{cx - bw / 2} {y} L{cx - bw / 2} {y + d * bd} L{cx + bw / 2} {y + d * bd} L{cx + bw / 2} {y}"/>')
        if gw:
            g.append(f'<path d="M{cx - gw / 2} {y} L{cx - gw / 2} {y + d * gd} L{cx + gw / 2} {y + d * gd} L{cx + gw / 2} {y}"/>')
            g.append(f'<path d="M{cx - 44} {y + d * bd} A 58 58 0 0 {0 if top else 1} {cx + 44} {y + d * bd}"/>')
        g.append(f'<rect x="{cx - 28}" y="{y - (14 if top else 0)}" width="56" height="14"/>')
    dots = f'<circle cx="{cx}" cy="{cy}" r="4" fill="{stroke}" stroke="none"/>'
    return (f'<g fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-opacity="{opacity}" '
            f'stroke-linejoin="round">{"".join(g)}{dots}</g>')


def grass(c: dict) -> str:
    stripes = "".join(f'<rect x="0" y="{y}" width="{PW}" height="30" fill="#000" opacity="0.07"/>'
                      for y in range(0, PH, 60))
    return svg(PW, PH, f'<rect width="{PW}" height="{PH}" fill="{c["p"]}"/>{stripes}'
                       f'{pitch_lines("#FFFFFF", 3, 0.85)}')


def dot(c: dict) -> str:
    return svg(60, 60, f'<circle cx="30" cy="30" r="27" fill="{c["band"]}" stroke="{c["p"]}" stroke-width="5"/>')


ORDER = (["de-kicker", "de-title", "de-coach", "de-subs"] +
         [f"de-{k}{i}" for i in range(1, 12) for k in ("p", "n")])

FIELDS = {
    "de-kicker": ("Underrubrik", "Björkvallens IF · Säsongen 2026", L_, {}),
    "de-title": ("Rubrik", "Drömelvan", L_, {}),
    "de-coach": ("Tränare", "Tränare: Johan Lindqvist", L_, {"toggle": True}),
    "de-subs": ("Avbytare", "Avbytare: Vera, Ali, Moa", L_, {"toggle": True}),
    **{f"de-p{i + 1}": (f"Spelare {i + 1}", n, C_, {"half": True}) for i, n in enumerate(NAMES)},
    **{f"de-n{i + 1}": (f"Nummer {i + 1}", n, C_, {"half": True}) for i, n in enumerate(NUMS)},
}


def f(L: FLayout, id, x, y, w, h, txt=None, **st):
    name, default, group, extra = FIELDS[id]
    return L.t(id, name, x, y, w, h, txt or default, group=group, half=extra.get("half", False),
               toggle=extra.get("toggle", False), **st)


def players(L: FLayout, spots, *, size=48, name_color=WHITE, name_font=BAR, name_px=15, bold=True):
    """Prickar med nummer och namn under. Målvakten (första platsen) har namnet
    till höger, så att det inte hamnar på målområdets linjer."""
    for i, (x, y) in enumerate(spots):
        L.simage(f"de-dot{i + 1}", "Grafik", x - size / 2, y - size / 2, size, size, "fb-dot", z=5)
        f(L, f"de-n{i + 1}", x - size / 2, y - size / 2, size, size, px=size * 0.46, font=ANTON, role="inkp", z=11)
        if i == 0:
            f(L, "de-p1", x + size / 2 + 6, y - 12, 150, 24, px=name_px, font=name_font, color=name_color, bold=bold,
              align="left", z=11)
        else:
            f(L, f"de-p{i + 1}", x - 80, y + size / 2 + 2, 160, 24, px=name_px, font=name_font, color=name_color,
              bold=bold, z=11)


# Planens linjer i 3:4 (y): mållinjer 142/682, straffområden 242/582, målområden
# 178/646, mittlinjen 412, mittcirkeln 352–472. Namnraderna ligger mellan linjerna.
F433 = [(300, 630), (110, 508), (230, 520), (370, 520), (490, 508), (160, 392), (300, 400), (440, 392),
        (130, 288), (300, 270), (470, 288)]
F231 = [(300, 628), (200, 515), (400, 515), (120, 390), (300, 395), (480, 390), (300, 270)]
F442 = [(300, 632), (110, 510), (230, 522), (370, 522), (490, 510), (120, 392), (215, 400), (385, 400),
        (480, 392), (220, 280), (380, 280)]
F22 = [(300, 630), (190, 500), (410, 500), (190, 320), (410, 320)]


def layout_a() -> FLayout:
    L = FLayout("de-a", PAPER, ORDER)
    f(L, "de-kicker", 40, 28, 520, 22, px=13, font=MONO, color=GREY, ls=0.18, upper=True)
    f(L, "de-title", 40, 58, 520, 52, px=46, font=ANTON, upper=True, ls=0.02)
    L.simage("de-pitch", "Grafik", 40, 112, PW, PH, "fb-pitch", fit="cover", z=1)
    players(L, F433)
    f(L, "de-coach", 40, 722, 520, 24, px=15, bold=True)
    f(L, "de-subs", 40, 748, 520, 24, px=14, color=GREY)
    return L


def layout_b() -> FLayout:
    L = FLayout("de-b", CREAM, ORDER)
    f(L, "de-kicker", 40, 28, 520, 22, px=13, font=MONO, color=GREY, ls=0.18, upper=True)
    f(L, "de-title", 40, 58, 520, 52, px=46, font=ANTON, upper=True, ls=0.02)
    L.image("de-lines", "Grafik", 40, 112, PW, PH, "fb-pitch-ink.svg", fit="cover", z=1)
    players(L, F231, size=58, name_color=INK, name_px=17)
    f(L, "de-coach", 40, 722, 520, 24, px=15, bold=True)
    f(L, "de-subs", 40, 748, 520, 24, px=14, color=GREY)
    return L


def layout_c() -> FLayout:
    L = FLayout("de-c", CREAM, ORDER)
    f(L, "de-kicker", 40, 34, 520, 24, px=14, font=MONO, color=GOLD, ls=0.18,
      upper=True)
    f(L, "de-title", 40, 56, 520, 56, px=48, font=SERIF, italic=True)
    L.image("de-lines", "Grafik", 40, 112, PW, PH, "fb-pitch-gold.svg", fit="cover", z=1)
    players(L, F442, size=44, name_color=INK, name_font=SERIF, name_px=19, bold=True)
    f(L, "de-coach", 40, 724, 520, 26, px=18, font=SERIF, italic=True)
    return L


def layout_d() -> FLayout:
    L = FLayout("de-d", BOARD, ORDER)
    f(L, "de-kicker", 40, 28, 520, 22, px=13, font=MONO, color="#B9C2BC", ls=0.18, upper=True)
    f(L, "de-title", 40, 58, 520, 52, px=46, font=ANTON, color=WHITE, upper=True, ls=0.02)
    L.image("de-chalk", "Grafik", 40, 112, PW, PH, "fb-pitch-chalk.svg", fit="cover", z=1)
    players(L, F22, size=64, name_color=WHITE, name_px=18)
    f(L, "de-coach", 40, 722, 520, 24, px=15, color=WHITE, bold=True)
    f(L, "de-subs", 40, 748, 520, 24, px=14, color="#B9C2BC")
    return L


STRINGS = {
    "4-3-3": ("4-3-3",) * 3,
    "7-manna 2-3-1": ("7-a-side 2-3-1", "7-mands 2-3-1", "7 v 7 2-3-1"),
    "Bröllopselvan 4-4-2": ("Wedding XI 4-4-2", "Bryllupsholdet 4-4-2", "Hääkokoonpano 4-4-2"),
    "5-manna linjeskiss": ("5-a-side chalkboard", "5-mands taktiktavle", "5 v 5 taktiikkataulu"),
    "Laget": ("The team", "Holdet", "Joukkue"),
    "Spelarna": ("The players", "Spillerne", "Pelaajat"),
    "Underrubrik": ("Subheading", "Underoverskrift", "Alaotsikko"),
    "Rubrik": ("Heading", "Overskrift", "Otsikko"),
    "Tränare": ("Coach", "Træner", "Valmentaja"),
    "Avbytare": ("Substitutes", "Udskiftere", "Vaihtopelaajat"),
    **{f"Spelare {i}": (f"Player {i}", f"Spiller {i}", f"Pelaaja {i}") for i in range(1, 12)},
    **{f"Nummer {i}": (f"Number {i}", f"Nummer {i}", f"Numero {i}") for i in range(1, 12)},
    # Exempeltexter
    "Björkvallens IF · Säsongen 2026": ("Björkvallens IF · Season 2026", "Björkvallens IF · Sæsonen 2026",
                                        "Björkvallens IF · Kausi 2026"),
    "Drömelvan": ("Dream team", "Drømmeholdet", "Unelmajoukkue"),
    "Tränare: Johan Lindqvist": ("Coach: Johan Lindqvist", "Træner: Johan Lindqvist", "Valmentaja: Johan Lindqvist"),
    "Avbytare: Vera, Ali, Moa": ("Subs: Vera, Ali, Moa", "Udskiftere: Vera, Ali, Moa",
                                 "Vaihdot: Vera, Ali, Moa"),
    **{n: (n,) * 3 for n in NAMES},
    **{n: (n,) * 3 for n in NUMS},
}


LAYOUTS = [("standard", "4-3-3", layout_a), ("de-b", "7-manna 2-3-1", layout_b),
           ("de-c", "Bröllopselvan 4-4-2", layout_c), ("de-d", "5-manna linjeskiss", layout_d)]


def build() -> dict:
    return build_template([(lid, name, fn()) for lid, name, fn in LAYOUTS], STRINGS)


def assets() -> dict[str, str]:
    out = common_assets(set())
    out.update(per_scheme("fb-pitch", grass))
    out.update(per_scheme("fb-dot", dot))
    out["fb-pitch-ink.svg"] = svg(PW, PH, pitch_lines(INK, 2.5, 0.9))
    out["fb-pitch-gold.svg"] = svg(PW, PH, pitch_lines(GOLD, 1.6, 1.0))
    out["fb-pitch-chalk.svg"] = svg(PW, PH, pitch_lines("#E9EFEA", 3.5, 0.75, small=True))
    return out
