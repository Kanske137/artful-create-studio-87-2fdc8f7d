"""Gemensamma byggstenar för fotbollstavlorna (Fotbollskort, Matchtavla,
Fotbollströja, Drömelvan, Arenatavla, Lagtavla).

Lagfärgerna är innehållsvarianter: varje variant byter grafikfilerna (en
SVG per layout och färgpar) och färgen på de textlager som följer laget.
Ett textlager har samma färgroll i alla layouter där det finns, eftersom
variantens färg gäller lager-id:t i hela mallen.
"""
from __future__ import annotations

import copy
import math

from lib import H, W, Layout, asset, locks, rect

ANTON = "Anton"
BAR = "Barlow"
MONO = "JetBrains Mono"
SERIF = "Cormorant Garamond"

INK = "#171717"
WHITE = "#FFFFFF"
PAPER = "#F4F1EA"
CREAM = "#F2EEE6"

# Lagfärger: p = huvudfärg (vit text ska gå att läsa på den), s = andrafärg,
# band = ljust band med mörk text, acct = accenttext på huvudfärgen,
# inkp = huvudfärgen som text på ljust papper, neon = ljus färg på mörk botten.
SCHEMES: list[tuple[str, tuple[str, str, str, str], dict]] = [
    ("rod-vit", ("Rött och vitt", "Red and white", "Rødt og hvidt", "Punainen ja valkoinen"),
     dict(p="#B3202A", s=WHITE, band=WHITE, acct=WHITE, inkp="#B3202A", neon="#FF6B5A")),
    ("bla-gul", ("Blått och gult", "Blue and yellow", "Blåt og gult", "Sininen ja keltainen"),
     dict(p="#1D3B8F", s="#F2C230", band="#F2C230", acct="#F2C230", inkp="#1D3B8F", neon="#F2C230")),
    ("gron-vit", ("Grönt och vitt", "Green and white", "Grønt og hvidt", "Vihreä ja valkoinen"),
     dict(p="#0E5A3A", s=WHITE, band=WHITE, acct=WHITE, inkp="#0E5A3A", neon="#7CE38B")),
    ("svart-vit", ("Svart och vitt", "Black and white", "Sort og hvidt", "Musta ja valkoinen"),
     dict(p="#1E1E1E", s=WHITE, band=WHITE, acct=WHITE, inkp=INK, neon="#FFBE50")),
    ("bla-vit", ("Blått och vitt", "Blue and white", "Blåt og hvidt", "Sininen ja valkoinen"),
     dict(p="#1D3B8F", s=WHITE, band=WHITE, acct=WHITE, inkp="#1D3B8F", neon="#8DB8FF")),
    ("rod-svart", ("Rött och svart", "Red and black", "Rødt og sort", "Punainen ja musta"),
     dict(p="#B3202A", s=INK, band=WHITE, acct=WHITE, inkp="#B3202A", neon="#FF6B5A")),
    ("svart-gul", ("Svart och gult", "Black and yellow", "Sort og gult", "Musta ja keltainen"),
     dict(p="#1E1E1E", s="#F2C230", band="#F2C230", acct="#F2C230", inkp=INK, neon="#F2C230")),
    ("himmelsbla", ("Himmelsblått och vitt", "Sky blue and white", "Himmelblåt og hvidt", "Taivaansininen ja valkoinen"),
     dict(p="#2C76B8", s=WHITE, band=WHITE, acct=WHITE, inkp="#2C76B8", neon="#9BD3F5")),
]
DEFAULT_SCHEME = SCHEMES[0][0]
SCHEME = {sid: c for sid, _n, c in SCHEMES}


def svg(w: float, h: float, body: str) -> str:
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w:g}" height="{h:g}" '
            f'viewBox="0 0 {w:g} {h:g}">{body}</svg>')


def swatch(c: dict) -> str:
    return svg(64, 64, f'<circle cx="32" cy="32" r="30" fill="{c["p"]}"/>'
                       f'<path d="M32 2 A30 30 0 0 1 32 62 Z" fill="{c["s"]}"/>'
                       f'<circle cx="32" cy="32" r="30" fill="none" stroke="#BDB6A8" stroke-width="2"/>')


JERSEY = "M112 22 L150 10 Q180 38 210 10 L248 22 L340 72 L308 152 L270 134 L270 392 L90 392 L90 134 L52 152 L20 72 Z"


class FLayout(Layout):
    """Layout med färgroller, kundtextrutor utan formulärgrupp, foto, karta
    och stjärnhimmel."""

    def __init__(self, key: str, bg: str, field_order: list[str]):
        super().__init__(bg, field_order)
        self.key = key
        self.roles: dict[str, str] = {}
        self.scheme_images: dict[str, str] = {}

    def t(self, id, name, x, y, w, h, txt, *, px, color=INK, role=None, group=None, half=False,
          toggle=False, area=False, fit=True, **style):
        """Kundfält (group) eller textruta (area) eller fast etikett."""
        if role:
            self.roles[id] = role
            color = SCHEME[DEFAULT_SCHEME][role]
        style.setdefault("font", BAR)
        if group:
            return self.text(id, name, x, y, w, h, txt, px=px, color=color, fit=fit,
                             field={"group": group, "half": half, "toggle": toggle, "fit": fit}, **style)
        layer = self.text(id, name, x, y, w, h, txt, px=px, color=color, fit=fit, **style)
        if area:
            layer["locks"] = locks(visibility=not toggle)
            layer["defaults"].pop("fitWidth", None)
        return layer

    def photo(self, id, name, x, y, w, h, shape="rect", z=3):
        return self._add({
            "id": id, "name": name, "type": "photo", **rect(x, y, w, h), "rotation": 0, "zIndex": z,
            "locks": locks(content=False),
            "defaults": {"shape": shape, "fit": "cover"},
        })

    def map(self, id, name, x, y, w, h, center, zoom, style="skandinavisk", z=3):
        return self._add({
            "id": id, "name": name, "type": "map", **rect(x, y, w, h), "rotation": 0, "zIndex": z,
            "locks": locks(content=False),
            "defaults": {"shape": "rect", "styleId": style, "center": list(center), "zoom": zoom, "showLabels": False},
        })

    def starmap(self, id, name, x, y, w, h, date, time, center, place, z=3):
        return self._add({
            "id": id, "name": name, "type": "starmap", **rect(x, y, w, h), "rotation": 0, "zIndex": z,
            "locks": locks(content=False),
            "defaults": {"dateISO": date, "timeHHMM": time, "center": list(center), "placeName": place,
                         "bgColor": "#0F1A2E", "starColor": "#F4EBD0", "lineColor": "#8A9BB8",
                         "showConstellations": True, "showGrid": False, "shape": "circle"},
        })

    def simage(self, id, name, x, y, w, h, prefix, fit="contain", z=2, shape="rect"):
        """Bildlager som byter fil med lagfärgen (<prefix>-<lagfärg>.svg)."""
        self.scheme_images[id] = prefix
        layer = self.image(id, name, x, y, w, h, f"{prefix}-{DEFAULT_SCHEME}.svg", fit=fit, z=z)
        layer["defaults"]["shape"] = shape
        return layer

    def fill(self, id, x, y, w, h, role, z=2, shape="rect"):
        """Färgyta i lagets färg (sträcks till rutan). shape="circle" ger en
        inskriven cirkel som håller formen när formatet ändras."""
        return self.simage(id, "Färgyta", x, y, w, h, f"fb-fill-{role}", fit="cover", z=z, shape=shape)

    def solid(self, id, x, y, w, h, color, z=2, shape="rect"):
        """Färgyta i fast färg."""
        layer = self.image(id, "Färgyta", x, y, w, h, f"fb-solid-{color.lstrip('#').lower()}.svg", fit="cover", z=z)
        layer["defaults"]["shape"] = shape
        return layer


    # --- Säkerhetsmarginal -------------------------------------------------
    # Layouterna ritas fritt på 600 x 800. Vid export skalas hela layouten
    # likformigt kring mitten så att all text hamnar innanför 8 % (samma krav
    # som övriga sporttavlor, för ram och canvaskant). Lager som når kanten
    # (bakgrundsytor, band) förlängs ut till kanten igen.
    SAFE_X, SAFE_Y = 0.08 * W, 0.08 * H

    def safe_scale(self) -> float:
        cx, cy = W / 2, H / 2
        s = 1.0
        for l in self.layers:
            if l["type"] != "text":
                continue
            x0, y0 = l["xPct"] * W / 100, l["yPct"] * H / 100
            x1, y1 = x0 + l["wPct"] * W / 100, y0 + l["hPct"] * H / 100
            if x0 < self.SAFE_X:
                s = min(s, (cx - self.SAFE_X) / (cx - x0))
            if x1 > W - self.SAFE_X:
                s = min(s, (cx - self.SAFE_X) / (x1 - cx))
            if y0 < self.SAFE_Y:
                s = min(s, (cy - self.SAFE_Y) / (cy - y0))
            if y1 > H - self.SAFE_Y:
                s = min(s, (cy - self.SAFE_Y) / (y1 - cy))
        return math.floor(s * 1000) / 1000

    def ordered(self) -> list[dict]:
        s = self.safe_scale()
        if s >= 1:
            return super().ordered()
        cx, cy = W / 2, H / 2
        out = []
        for l in super().ordered():
            l = copy.deepcopy(l)
            x0, y0 = l["xPct"] * W / 100, l["yPct"] * H / 100
            x1, y1 = x0 + l["wPct"] * W / 100, y0 + l["hPct"] * H / 100
            bleed = l["type"] != "text"
            nx0, nx1 = cx + (x0 - cx) * s, cx + (x1 - cx) * s
            ny0, ny1 = cy + (y0 - cy) * s, cy + (y1 - cy) * s
            if bleed:
                nx0 = 0 if x0 <= 0.5 else nx0
                ny0 = 0 if y0 <= 0.5 else ny0
                nx1 = W if x1 >= W - 0.5 else nx1
                ny1 = H if y1 >= H - 0.5 else ny1
            l.update(rect(nx0, ny0, nx1 - nx0, ny1 - ny0))
            d = l["defaults"]
            if l["type"] == "text":
                d["fontSizePt"] = round(d["fontSizePt"] * s, 2)
            elif l["type"] == "shape":
                d["strokeMm"] = round(d["strokeMm"] * s, 4)
            out.append(l)
        return out


def product_variants(layouts: list[FLayout]) -> list[dict]:
    """En variant per lagfärg: alla layouters grafik + färgrollerna."""
    roles: dict[str, str] = {}
    for L in layouts:
        for lid, role in L.roles.items():
            assert roles.get(lid, role) == role, f"{lid} har olika färgroller i olika layouter"
            roles[lid] = role
    # Lager med roll i en layout får samma färg i alla layouter: kontrollera
    # att id:t inte finns utan roll någon annanstans.
    for L in layouts:
        for layer in L.layers:
            if layer["type"] == "text" and layer["id"] in roles:
                assert layer["id"] in L.roles, f"{layer['id']} saknar färgroll i {L.key}"
    images: dict[str, str] = {}
    for L in layouts:
        for lid, pre in L.scheme_images.items():
            assert images.get(lid, pre) == pre, f"{lid} har olika grafik i olika layouter"
            images[lid] = pre
    out = []
    for sid, names, c in SCHEMES:
        ov: dict[str, dict] = {}
        for lid, pre in images.items():
            ov[lid] = {"imageUrl": asset(f"{pre}-{sid}.svg")}
        for lid, role in roles.items():
            ov[lid] = {"color": c[role]}
        out.append({"id": sid, "name": names[0], "thumbnailUrl": asset(f"fb-swatch-{sid}.svg"), "overrides": ov})
    return out


def scheme_strings() -> dict[str, tuple[str, str, str]]:
    return {names[0]: names[1:] for _sid, names, _c in SCHEMES}


def swatch_assets() -> dict[str, str]:
    return {f"fb-swatch-{sid}.svg": swatch(c) for sid, _n, c in SCHEMES}


def per_scheme(prefix: str, draw) -> dict[str, str]:
    """draw(c) -> svg-text för en lagfärg."""
    return {f"{prefix}-{sid}.svg": draw(c) for sid, _n, c in SCHEMES}


FILL_ROLES = ("p", "s", "band", "neon", "inkp", "acct")


def common_assets(solids: set[str]) -> dict[str, str]:
    """Färgrutor per lagfärg och roll, fasta färgrutor och färgprover."""
    out = swatch_assets()
    for role in FILL_ROLES:
        out.update(per_scheme(f"fb-fill-{role}", lambda c, r=role: svg(8, 8, f'<rect width="8" height="8" fill="{c[r]}"/>')))
    for col in solids:
        out[f"fb-solid-{col.lstrip('#').lower()}.svg"] = svg(8, 8, f'<rect width="8" height="8" fill="{col}"/>')
    return out


COMMON_STRINGS: dict[str, tuple[str, str, str]] = {
    "Lagfärger": ("Team colours", "Holdfarver", "Joukkueen värit"),
    "Etikett": ("Label", "Etiket", "Tunniste"),
    "Grafik": ("Graphics", "Grafik", "Grafiikka"),
    "Färgyta": ("Colour block", "Farvefelt", "Väripinta"),
    "Linje": ("Line", "Linje", "Viiva"),
    "Ram": ("Frame", "Ramme", "Kehys"),
    "Foto": ("Photo", "Foto", "Kuva"),
    "Karta": ("Map", "Kort", "Kartta"),
    "Stjärnhimmel": ("Star map", "Stjernehimmel", "Tähtitaivas"),
    "Textruta": ("Text box", "Tekstboks", "Tekstiruutu"),
}


def build_template(layouts: list[tuple[str, str, FLayout]], strings: dict[str, tuple[str, str, str]]) -> dict:
    """Mall med lagfärgsvarianter och översättningar. Kontrollerar att varje
    synlig svensk text (lagernamn, exempeltext, formulärgrupp, layout- och
    variantnamn) har en översättning."""
    from lib import template

    allstr = {**COMMON_STRINGS, **scheme_strings(), **strings}
    for sv, tr in allstr.items():
        assert len(tr) == 3 and all(isinstance(x, str) and x for x in tr), f"ofullständig översättning: {sv!r}"
    variants = product_variants([L for _i, _n, L in layouts])
    need: set[str] = {"Lagfärger"} | {v["name"] for v in variants}
    for _lid, name, L in layouts:
        need.add(name)
        for layer in L.layers:
            need.add(layer["name"])
            d = layer["defaults"]
            if layer["type"] == "text":
                need.add(d["text"])
                if "formGroup" in d:
                    need.add(d["formGroup"])
    missing = sorted(s for s in need if s not in allstr)
    assert not missing, f"saknar översättning: {missing}"
    i18n = {lang: {sv: t[i] for sv, t in allstr.items() if sv in need} for i, lang in enumerate(("en", "da", "fi"))}
    return template(layouts, variants, "Lagfärger", DEFAULT_SCHEME, i18n)
