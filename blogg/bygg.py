"""Bygger bloggartiklarnas HTML på alla språk ur textfilerna i artiklar/.

En rad per block:
  ## rubrik          mellanrubrik
  - text             punkt i lista
  !nyckel | alt      bild (nyckel i BILD)
  >> mål | text      centrerad länk (mål = p:, c: eller a:handle)
  ? fråga | svar     fråga och svar
  # nyckel | alt | rubrik | text   liten bild till vänster, underrubrik och text till höger
  allt annat         stycke
Länkar i text: [text](p:handle), [text](c:handle), [text](a:handle), [text](https://...).
"""
import hashlib, html as H, json, re, sys
PREFIX = {"sv": "", "en": "/en-eu", "da": "/da-dk", "fi": "/fi-fi", "de": "/de-de", "fr": "/fr-fr"}
BAS = "https://www.arthena.se"
CDN = "https://cdn.shopify.com/s/files/1/0913/2356/4378/files/"
VAG = {"p": "/products/", "c": "/collections/", "a": "/blogs/news/"}


def url(mal, l):
    if mal.startswith("http"):
        return mal
    t, h = mal.split(":", 1)
    return BAS + PREFIX[l] + VAG[t] + h


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def rad(s, l):
    ut, i = "", 0
    for m in re.finditer(r"\[([^\]]+)\]\(([^)]+)\)", s):
        u = url(m[2], l)
        ext = ' target="_blank" rel="noopener"' if m[2].startswith("http") else ""
        ut += esc(s[i:m.start()]) + f'<a href="{H.escape(u)}"{ext}>{esc(m[1])}</a>'
        i = m.end()
    return ut + esc(s[i:])


def bygg(text, l, bild):
    ut, lista = [], []

    def tom():
        if lista:
            ut.append("<ul>\n" + "\n".join(f"<li>{x}</li>" for x in lista) + "\n</ul>")
            lista.clear()
    for r in [x.strip() for x in text.strip().split("\n") if x.strip()]:
        if r.startswith("- "):
            lista.append(rad(r[2:], l)); continue
        tom()
        if r.startswith("## "):
            ut.append(f"<h2>{esc(r[3:])}</h2>")
        elif r.startswith("# "):
            k, alt, h, t = [x.strip() for x in r[2:].split("|", 3)]
            fil = bild[k]; sep = "&amp;" if "?" in fil else "?"
            ut.append(f'<div style="overflow: hidden; margin: 0 0 1.5em;"><img src="{CDN}{fil}{sep}width=480" alt="{H.escape(alt)}" loading="lazy" '
                      f'style="float: left; width: 38%; max-width: 200px; height: auto; margin: 0 18px 8px 0;"><h3 style="margin-top: 0;">{esc(h)}</h3><p>{rad(t, l)}</p></div>')
        elif r.startswith("!"):
            k, alt = [x.strip() for x in r[1:].split("|", 1)]
            fil = bild[k]; sep = "&amp;" if "?" in fil else "?"
            bredd = 480 if k not in bild.get("_breda", []) else 640
            ut.append(f'<p><img src="{CDN}{fil}{sep}width=1200" alt="{H.escape(alt)}" loading="lazy" '
                      f'style="display: block; margin-left: auto; margin-right: auto; max-width: {bredd}px; width: 100%;"></p>')
        elif r.startswith(">> "):
            mal, t = [x.strip() for x in r[3:].split("|", 1)]
            ut.append(f'<p style="text-align: center;"><a href="{url(mal, l)}">{esc(t)} →</a></p>')
        elif r.startswith("? "):
            q, a = [x.strip() for x in r[2:].split("|", 1)]
            ut.append(f"<p>{esc(q)}<br>{rad(a, l)}</p>")
        else:
            ut.append(f"<p>{rad(r, l)}</p>")
    tom()
    html = "\n".join(ut)
    if l == "fr":  # nbsp i franskan, så att ? ! : ; inte hamnar ensamma på en ny rad
        html = re.sub(r" ([?!:;])", "\u00a0\\1", html)
    return html


def form(text):
    """Blockens ordning och länkmål, för att jämföra språken."""
    f = []
    text = text[:text.rfind("\n## ")]  # källorna sist får skilja sig mellan språken
    for r in [x.strip() for x in text.strip().split("\n") if x.strip()]:
        typ = next((t for t in ("## ", "# ", "- ", ">> ", "? ") if r.startswith(t)), "!" if r.startswith("!") else "p")
        mal = [m for m in re.findall(r"\]\(([^)]+)\)", r) if not m.startswith("http")]
        if typ in ("!", "# "):
            mal = [r[1:].split("|")[0].strip()]
        if typ == ">> ":
            mal = [r[3:].split("|")[0].strip()]
        f.append((typ, tuple(sorted(mal))))
    return f


def kontroll(a):
    fel = []
    for l in a["sprak"]:
        t = a[l]
        if form(t["text"]) != form(a["sv"]["text"]):
            x, y = form(a["sv"]["text"]), form(t["text"])
            i = next((i for i, (p, q) in enumerate(zip(x, y)) if p != q), min(len(x), len(y)))
            fel.append(f"{l}: blocken skiljer sig vid {i}: {x[i:i+1]} / {y[i:i+1]}")
        if len(t["seo"]) > 60: fel.append(f"{l}: seo {len(t['seo'])}")
        if len(t["meta"]) > 158: fel.append(f"{l}: meta {len(t['meta'])}")
        if re.search(r"gelato|\*\*|Akram", t["text"], re.I): fel.append(f"{l}: förbjudet ord")
        for f in ("titel", "seo", "meta", "ingress", "text"):
            if re.search(r"[ ]{2,}| ,| \.(?!\w)", t[f]): fel.append(f"{l}: dubbelt mellanslag eller lösryckt skiljetecken i {f}")
    return fel


def skriv(a, ut="/home/claude/ss-wt/blogg/ut"):
    import os
    os.makedirs(ut, exist_ok=True)
    man = {}
    for l in a["sprak"]:
        b = bygg(a[l]["text"], l, {**a["bild"], **a.get("bild_" + l, {})})  # bild_fi osv. byter bilder med text i
        p = f"{ut}/{a['handle']}.{l}.html"
        open(p, "w", encoding="utf-8").write(b)
        sha = hashlib.sha256(b.encode()).hexdigest()
        man[l] = dict(ref=f"sha256:{sha}:{p}", sha=sha, tecken=len(b), ord=len(re.sub(r"<[^>]+>", " ", b).split()))
    json.dump(man, open(f"{ut}/{a['handle']}.json", "w"), indent=0)
    return man


if __name__ == "__main__":
    import importlib
    for namn in sys.argv[1:]:
        a = importlib.import_module("artiklar." + namn).A
        print(namn, kontroll(a) or "alla språk har samma upplägg")
        for l, m in skriv(a).items():
            print(" ", l, m["ord"], "ord", m["tecken"], "tecken", "seo", len(a[l]["seo"]), "meta", len(a[l]["meta"]), m["ref"])
