"""Fotbollströja med namn: en tecknad matchtröja med kundens namn och
nummer. Fyra layouter (A förvald): tröjan, familjens tröjor, museiexemplaret
och karriärnumret. Tröjan är en enfärgad tröja med detaljer i andrafärgen
(inga ränder, så att namn och nummer alltid går att läsa)."""
from __future__ import annotations

from fbkit import ANTON, CREAM, INK, MONO, PAPER, SERIF, WHITE, FLayout, build_template, common_assets, per_scheme, svg

J, F, S = "Tröjan", "Familjen", "Statistik"
GREY = "#6B665C"

# Tröjan ritas i en ruta 320 x 382 (bredd/höjd). Kroppen x 50–230, axlarna y 0–60.
JW, JH = 320, 382
BODY = "M92 12 L130 0 Q160 28 190 0 L228 12 L320 62 L288 142 L250 124 L250 382 L70 382 L70 124 L32 142 L0 62 Z"


def jersey(c: dict, sash: bool = False) -> str:
    p, s = c["p"], c["s"]
    shade = "#000000"
    parts = [
        f'<path d="{BODY}" fill="{p}"/>',
        # Ärmslut och nederkant i andrafärgen.
        f'<path d="M320 62 L288 142 L276 136 L307 57 Z" fill="{s}"/>',
        f'<path d="M0 62 L32 142 L44 136 L13 57 Z" fill="{s}"/>',
    ]
    if sash:
        parts.append(f'<clipPath id="b"><path d="{BODY}"/></clipPath>'
                     f'<path clip-path="url(#b)" d="M92 0 L150 0 L280 382 L222 382 Z" fill="{s}"/>')
    parts += [
        f'<path d="M130 0 Q160 28 190 0" fill="none" stroke="{s}" stroke-width="9" stroke-linecap="round"/>',
        f'<rect x="70" y="370" width="180" height="12" fill="{s}" opacity="0.9"/>',
        # Lätta veck så att tröjan inte ser platt ut.
        f'<path d="M70 124 Q86 250 78 382 L70 382 Z" fill="{shade}" opacity="0.08"/>',
        f'<path d="M250 124 Q234 250 242 382 L250 382 Z" fill="{shade}" opacity="0.08"/>',
        f'<path d="{BODY}" fill="none" stroke="{shade}" stroke-opacity="0.18" stroke-width="2"/>',
    ]
    return svg(JW, JH, "".join(parts))


HANGER = svg(120, 70, '<path d="M60 6 a8 8 0 1 1 8 8 L68 22 L114 60 L6 60 L52 22" fill="none" stroke="#3D3A34" '
                      'stroke-width="4" stroke-linejoin="round"/>')

ORDER = (["ft-name", "ft-number", "ft-title", "ft-sub", "ft-years", "ft-clubs", "ft-custom",
          "ft-family", "ft-familysub"] + [f"ft-{k}{i}" for i in range(1, 4) for k in ("n", "num")] +
         [f"ft-{k}{i}" for i in range(1, 4) for k in ("l", "v")])

FIELDS = {
    "ft-name": ("Namn på tröjan", "Pappa", J, {"half": True}),
    "ft-number": ("Nummer", "1", J, {"half": True}),
    "ft-title": ("Rubrik", "Världens bästa pappa", J, {}),
    "ft-sub": ("Underrad", "Sedan 2015", J, {}),
    "ft-years": ("År", "1998–2026", J, {"half": True}),
    "ft-clubs": ("Klubbar", "Björkvallens IF · IK Ekhagen", J, {}),
    "ft-custom": ("Egen rad", "Tack för alla skjutsar till träningen", J, {"toggle": True}),
    "ft-family": ("Familjens namn", "Familjen Lindqvist", F, {}),
    "ft-familysub": ("Underrad", "Startelvan sedan 2015", F, {}),
    "ft-n1": ("Namn 1", "Mamma", F, {"half": True}),
    "ft-num1": ("Nummer 1", "10", F, {"half": True}),
    "ft-n2": ("Namn 2", "Alva", F, {"half": True}),
    "ft-num2": ("Nummer 2", "9", F, {"half": True}),
    "ft-n3": ("Namn 3", "Pappa", F, {"half": True}),
    "ft-num3": ("Nummer 3", "1", F, {"half": True}),
    "ft-l1": ("Etikett 1", "Matcher", S, {"half": True}),
    "ft-v1": ("Värde 1", "212", S, {"half": True}),
    "ft-l2": ("Etikett 2", "Mål", S, {"half": True}),
    "ft-v2": ("Värde 2", "87", S, {"half": True}),
    "ft-l3": ("Etikett 3", "Säsonger", S, {"half": True}),
    "ft-v3": ("Värde 3", "14", S, {"half": True}),
}


def f(L: FLayout, id, x, y, w, h, **st):
    name, txt, group, extra = FIELDS[id]
    return L.t(id, name, x, y, w, h, txt, group=group, half=extra.get("half", False),
               toggle=extra.get("toggle", False), **st)


def on_jersey(L: FLayout, jid, name_id, num_id, x, y, w, prefix="fb-jersey"):
    """Tröja i rutan (x, y, bredd w) med namn över axlarna och nummer på ryggen."""
    k = w / JW
    L.simage(jid, "Grafik", x, y, w, JH * k, prefix)
    f(L, name_id, x + 58 * k, y + 34 * k, 204 * k, 40 * k, px=34 * k, font=ANTON, role="acct", upper=True,
      ls=0.06, z=11)
    f(L, num_id, x + 76 * k, y + 92 * k, 168 * k, 190 * k, px=170 * k, font=ANTON, role="acct", z=11)


def layout_a() -> FLayout:
    L = FLayout("ft-a", PAPER, ORDER)
    on_jersey(L, "ft-jersey", "ft-name", "ft-number", 100, 56, 400)
    f(L, "ft-title", 40, 566, 520, 62, px=48, font=ANTON, upper=True)
    f(L, "ft-sub", 40, 632, 520, 26, px=14, font=MONO, color=GREY, ls=0.2, upper=True)
    L.hline("ft-a-rule", 270, 680, 60, 2, INK)
    f(L, "ft-custom", 40, 700, 520, 40, px=21, font=SERIF, italic=True)
    return L


def layout_b() -> FLayout:
    L = FLayout("ft-b", CREAM, ORDER)
    on_jersey(L, "ft-j1", "ft-n1", "ft-num1", 20, 96, 240)
    on_jersey(L, "ft-j3", "ft-n3", "ft-num3", 340, 96, 240)
    # Barnets tröja framför de vuxnas.
    k = 180 / JW
    L.simage("ft-j2", "Grafik", 210, 290, 180, JH * k, "fb-jersey", z=4)
    f(L, "ft-n2", 210 + 58 * k, 290 + 34 * k, 204 * k, 40 * k, px=34 * k, font=ANTON, role="acct", upper=True,
      ls=0.06, z=12)
    f(L, "ft-num2", 210 + 76 * k, 290 + 92 * k, 168 * k, 190 * k, px=170 * k, font=ANTON, role="acct", z=12)
    f(L, "ft-family", 40, 560, 520, 64, px=50, font=ANTON, upper=True)
    f(L, "ft-familysub", 40, 628, 520, 26, px=14, font=MONO, color=GREY, ls=0.2, upper=True)
    L.hline("ft-b-rule", 270, 676, 60, 2, INK)
    f(L, "ft-custom", 40, 696, 520, 40, px=21, font=SERIF, italic=True)
    return L


def layout_c() -> FLayout:
    L = FLayout("ft-c", CREAM, ORDER)
    L.image("ft-c-hanger", "Grafik", 240, 40, 120, 70, "fb-hanger.svg")
    L.simage("ft-sash", "Grafik", 134, 96, 332, 332 * JH / JW, "fb-jersey-sash")
    f(L, "ft-title", 40, 504, 520, 26, px=13, font=MONO, color=GREY, ls=0.2, upper=True)
    L.fill("ft-c-card", 110, 540, 380, 200, "p", z=3)
    f(L, "ft-name", 134, 556, 332, 56, px=46, font=ANTON, role="acct", align="left", upper=True, ls=0.06)
    f(L, "ft-sub", 134, 614, 332, 24, px=13, font=MONO, color=WHITE, align="left", ls=0.14, upper=True)
    f(L, "ft-clubs", 134, 640, 332, 26, px=16, color=WHITE, align="left", bold=True)
    f(L, "ft-custom", 134, 672, 332, 52, px=19, font=SERIF, italic=True, color=WHITE, align="left", valign="top",
      fit=False)
    return L


def layout_d() -> FLayout:
    L = FLayout("ft-d", "#B3202A", ORDER)
    L.fill("ft-paint", 0, 0, 600, 800, "p", z=0)
    f(L, "ft-title", 40, 44, 520, 24, px=13, font=MONO, color=WHITE, ls=0.2, upper=True)
    # Siffran börjar under rubriken: Antons siffror är högre än rutan vid 420 px.
    f(L, "ft-number", 40, 96, 520, 386, px=340, font=ANTON, role="acct")
    f(L, "ft-name", 40, 486, 520, 76, px=68, font=ANTON, role="acct", upper=True, ls=0.04)
    f(L, "ft-years", 40, 566, 520, 24, px=14, font=MONO, color=WHITE, ls=0.2, upper=True)
    f(L, "ft-clubs", 40, 592, 520, 26, px=16, color=WHITE, bold=True)
    L.hline("ft-d-rule", 40, 636, 520, 1, WHITE)
    for i in range(3):
        x = 40 + i * 176
        f(L, f"ft-l{i + 1}", x, 650, 168, 22, px=12, font=MONO, color=WHITE, ls=0.16, upper=True)
        f(L, f"ft-v{i + 1}", x, 672, 168, 56, px=48, font=ANTON, color=WHITE)
    f(L, "ft-custom", 40, 738, 520, 36, px=20, font=SERIF, italic=True, color=WHITE)
    return L


STRINGS = {
    "Tröjan": ("The shirt", "Trøjen", "Pelipaita"),
    "Familjens tröjor": ("The family shirts", "Familiens trøjer", "Perheen pelipaidat"),
    "Museiexemplaret": ("The museum piece", "Museumseksemplaret", "Museokappale"),
    "Karriärnumret": ("The career number", "Karrierenummeret", "Uran numero"),
    "Familjen": ("The family", "Familien", "Perhe"),
    "Statistik": ("Stats", "Statistik", "Tilastot"),
    "Namn på tröjan": ("Name on the shirt", "Navn på trøjen", "Nimi paidassa"),
    "Nummer": ("Number", "Nummer", "Numero"),
    "Rubrik": ("Heading", "Overskrift", "Otsikko"),
    "Underrad": ("Subline", "Underlinje", "Alarivi"),
    "År": ("Years", "År", "Vuodet"),
    "Klubbar": ("Clubs", "Klubber", "Seurat"),
    "Egen rad": ("Your own line", "Egen linje", "Oma rivi"),
    "Familjens namn": ("Family name", "Familiens navn", "Perheen nimi"),
    **{f"Namn {i}": (f"Name {i}", f"Navn {i}", f"Nimi {i}") for i in range(1, 4)},
    **{f"Nummer {i}": (f"Number {i}", f"Nummer {i}", f"Numero {i}") for i in range(1, 4)},
    **{f"Etikett {i}": (f"Label {i}", f"Etiket {i}", f"Tunniste {i}") for i in range(1, 4)},
    **{f"Värde {i}": (f"Value {i}", f"Værdi {i}", f"Arvo {i}") for i in range(1, 4)},
    # Exempeltexter
    "Pappa": ("Dad", "Far", "Isä"),
    "Mamma": ("Mum", "Mor", "Äiti"),
    "Alva": ("Alva",) * 3,
    "1": ("1",) * 3,
    "9": ("9",) * 3,
    "10": ("10",) * 3,
    "Världens bästa pappa": ("World's best dad", "Verdens bedste far", "Maailman paras isä"),
    "Sedan 2015": ("Since 2015", "Siden 2015", "Vuodesta 2015"),
    "1998–2026": ("1998–2026",) * 3,
    "Björkvallens IF · IK Ekhagen": ("Björkvallens IF · IK Ekhagen",) * 3,
    "Tack för alla skjutsar till träningen": ("Thanks for every lift to training", "Tak for alle turene til træning",
                                              "Kiitos jokaisesta kyydistä treeneihin"),
    "Familjen Lindqvist": ("The Lindqvists", "Familien Lindqvist", "Perhe Lindqvist"),
    "Startelvan sedan 2015": ("Starting line-up since 2015", "Startopstillingen siden 2015",
                              "Avauskokoonpano vuodesta 2015"),
    "Matcher": ("Matches", "Kampe", "Ottelut"),
    "212": ("212",) * 3,
    "Mål": ("Goals", "Mål", "Maalit"),
    "87": ("87",) * 3,
    "Säsonger": ("Seasons", "Sæsoner", "Kaudet"),
    "14": ("14",) * 3,
}


LAYOUTS = [("standard", "Tröjan", layout_a), ("ft-b", "Familjens tröjor", layout_b),
           ("ft-c", "Museiexemplaret", layout_c), ("ft-d", "Karriärnumret", layout_d)]


def build() -> dict:
    return build_template([(lid, name, fn()) for lid, name, fn in LAYOUTS], STRINGS)


def assets() -> dict[str, str]:
    out = common_assets(set())
    out.update(per_scheme("fb-jersey", jersey))
    out.update(per_scheme("fb-jersey-sash", lambda c: jersey(c, sash=True)))
    out["fb-hanger.svg"] = HANGER
    return out
