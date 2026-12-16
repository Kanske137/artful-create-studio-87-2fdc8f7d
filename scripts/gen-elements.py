#!/usr/bin/env python3
"""Genererar src/lib/elements/data.ts (grundämnen till periodiska-systemet-lagret).

Källor:
- Namn på sv, en, da, fi, de, fr: Wikidata (etiketter, hämtade 16 dec 2026) i
  scripts/data/wikidata-elements.txt.
- Atomvikt, grupp, period, serie och isotoper: Python-paketet mendeleev.

Kör: pip install mendeleev && python3 scripts/gen-elements.py
"""
import json
import math
from pathlib import Path

from mendeleev import element as md_element
from mendeleev.fetch import fetch_table

ROOT = Path(__file__).resolve().parent.parent
LANGS = ["sv", "en", "da", "fi", "de", "fr"]

# Medvetna avvikelser från Wikidata.
OVERRIDES = {
    # Danska: Wikidata säger "carbon" men listan har annars de traditionella
    # namnen brint, kvælstof och ilt. Kulstof är det vanliga i samma serie.
    (6, "da"): "kulstof",
}

SERIES = {
    1: "nonmetal", 2: "noble", 3: "alkali", 4: "alkaline", 5: "metalloid",
    6: "halogen", 7: "post", 8: "transition", 9: "lanthanide", 10: "actinide",
}

# Supertunga ämnen där isotopdatan skiljer sig från de vanliga tabellerna:
# använd samma masstal som de flesta periodiska system (t.ex. Wikipedia).
CONVENTIONAL_MASS = {109: 278, 110: 281, 114: 289, 118: 294}

# Grundämnen utan standardatomvikt: visas som [masstal för längstlivade isotopen].
BRACKET = {43, 61} | set(range(84, 90)) | set(range(93, 119))

Y = 31557600.0
UNIT_S = {
    "ysec": 1e-24, "zsec": 1e-21, "asec": 1e-18, "psec": 1e-12, "nsec": 1e-9,
    "usec": 1e-6, "msec": 1e-3, "sec": 1.0, "minute": 60.0, "hour": 3600.0,
    "day": 86400.0, "year": Y, "kyear": Y * 1e3, "Myear": Y * 1e6, "Gyear": Y * 1e9,
    "Tyear": Y * 1e12, "Pyear": Y * 1e15, "Eyear": Y * 1e18, "Zyear": Y * 1e21,
    "Yyear": Y * 1e24,
}


def most_stable_mass_number(iso, z, fallback):
    rows = iso[iso.atomic_number == z]
    best, best_s = None, -1.0
    for _, r in rows.iterrows():
        hl, unit = r.get("half_life"), r.get("half_life_unit")
        if hl is None or (isinstance(hl, float) and math.isnan(hl)):
            continue
        sec = float(hl) * UNIT_S.get(str(unit), 0)
        if sec > best_s:
            best, best_s = int(r.mass_number), sec
    return best if best is not None else int(round(fallback))


def main():
    names = {}
    for line in (ROOT / "scripts/data/wikidata-elements.txt").read_text(encoding="utf-8").splitlines():
        parts = line.split("|")
        z = int(parts[0])
        names[z] = {"symbol": parts[1], **dict(zip(LANGS, parts[2:]))}
    for (z, lang), value in OVERRIDES.items():
        names[z][lang] = value

    el = fetch_table("elements").set_index("atomic_number")
    iso = fetch_table("isotopes")

    out = []
    for z in range(1, 119):
        e = el.loc[z]
        n = names[z]
        assert n["symbol"] == e.symbol, (z, n["symbol"], e.symbol)
        if 57 <= z <= 71:
            row, col = 9, 3 + (z - 57)
        elif 89 <= z <= 103:
            row, col = 10, 3 + (z - 89)
        else:
            row, col = int(e.period), int(e.group_id)
        category = "unknown" if z >= 109 else SERIES[int(e.series_id)]
        item = {
            "z": z,
            "symbol": n["symbol"],
            "names": {lang: n[lang] for lang in LANGS},
            "weight": round(float(e.atomic_weight), 4),
            "category": category,
            "row": row,
            "col": col,
        }
        item["shells"] = list(md_element(z).ec.electrons_per_shell().values())
        if z in BRACKET:
            item["massNumber"] = CONVENTIONAL_MASS.get(z) or most_stable_mass_number(iso, z, e.atomic_weight)
        out.append(item)

    lines = [
        "// GENERERAD av scripts/gen-elements.py — ändra inte för hand.",
        "// Namn: Wikidata (16 dec 2026). Atomvikter och plats i systemet: mendeleev.",
        "",
        'export type ElementLang = "sv" | "en" | "da" | "fi" | "de" | "fr";',
        "export type ElementCategory =",
        '  | "alkali" | "alkaline" | "transition" | "post" | "metalloid" | "nonmetal"',
        '  | "halogen" | "noble" | "lanthanide" | "actinide" | "unknown";',
        "",
        "export interface ElementData {",
        "  /** Atomnummer. */",
        "  z: number;",
        "  symbol: string;",
        "  /** Namn med gemen begynnelsebokstav (tyska med versal), som i källan. */",
        "  names: Record<ElementLang, string>;",
        "  /** Standardatomvikt (u). */",
        "  weight: number;",
        "  /** Satt när ämnet saknar standardatomvikt: visas som [masstal]. */",
        "  massNumber?: number;",
        "  category: ElementCategory;",
        "  /** Rad 1–7 i systemet, 9 = lantanoider, 10 = aktinoider. */",
        "  row: number;",
        "  /** Kolumn 1–18. */",
        "  col: number;",
        "  /** Elektroner per skal, inifrån och ut (K, L, M …). */",
        "  shells: number[];",
        "}",
        "",
        "export const ELEMENTS: readonly ElementData[] = [",
    ]
    for item in out:
        lines.append("  " + json.dumps(item, ensure_ascii=False) + ",")
    lines.append("];")
    lines.append("")
    (ROOT / "src/lib/elements/data.ts").write_text("\n".join(lines), encoding="utf-8")
    print("skrev", len(out), "grundämnen")
    print({z: next(i for i in out if i["z"] == z).get("massNumber") for z in sorted(BRACKET)})


if __name__ == "__main__":
    main()
