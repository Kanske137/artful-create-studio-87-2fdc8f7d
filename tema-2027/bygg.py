"""Bygger de nya temafilerna i ny/ ur originalen i org/."""
import json, re, os, sys, unicodedata
sys.path.insert(0, "/home/claude/trafik")
from nymenytr import NY
O, N = "org/", "ny/"
def las(p): return open(O + p, encoding="utf-8").read()
def skriv(p, s):
    os.makedirs(os.path.dirname(N + p), exist_ok=True); open(N + p, "w", encoding="utf-8").write(s); print(p, len(s))
def dela(s):
    m = re.match(r"^\s*/\*.*?\*/\s*", s, flags=re.S); return (m.group(0) if m else ""), json.loads(s[m.end():] if m else s)

# ---------- 1. menytitlar på butikens språk
def handle(t):
    t = unicodedata.normalize("NFKD", t.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-").replace("-", "_")
gamla = json.load(open("/home/claude/trafik/menutr.json"))
meny = json.load(open("/home/claude/trafik/nymeny.json"))
titlar = []
def ga(x):
    titlar.append(x["title"])
    for y in x.get("items") or []: ga(y)
for x in meny["items"]: ga(x)
titlar = list(dict.fromkeys(titlar))
LOC = ["en", "da", "fi", "de", "fr"]
tab = {l: {} for l in LOC}
for t in titlar:
    v = NY.get(t) or gamla.get(t); v = v if isinstance(v, list) else [v[l] for l in LOC]
    for l, x in zip(LOC, v): tab[l][handle(t)] = x if x and x != "None" else t
assert all(len(tab[l]) == len(titlar) for l in LOC), {l: len(tab[l]) for l in LOC}
for l in LOC:
    p = f"locales/{'en.default' if l == 'en' else l}.json"
    h, d = dela(las(p)); assert "arthena_meny" not in d
    d["arthena_meny"] = tab[l]; skriv(p, h + json.dumps(d, ensure_ascii=False, indent=2) + "\n")
skriv("snippets/arthena-menytitel.liquid", '''{%- doc -%}
  Skriver ut en menytitel på butikens språk. Översättningarna ligger i locales/*.json under
  arthena_meny, med den svenska titelns handle som nyckel (bindestreck blir understreck).
  Saknas nyckeln skrivs menyns egen titel ut, så nya menyrader fungerar direkt.

  @param {string} title - Titeln som den står i menyn i Shopify

  @example
  {% render 'arthena-menytitel', title: link.title %}
{%- enddoc -%}
{%- liquid
  assign menytitel = title
  unless request.locale.primary
    assign nyckel = title | handle | replace: '-', '_'
    assign sokvag = 'arthena_meny.' | append: nyckel
    assign oversatt = sokvag | t
    if oversatt != blank
      unless oversatt contains 'arthena_meny.'
        assign menytitel = oversatt
      endunless
    endif
  endunless
  comment
    escape_once: t-filtret har redan gjort om & till &amp;
  endcomment
  echo menytitel | escape_once
-%}
''')
R = lambda v: "{%- render 'arthena-menytitel', title: " + v + ".title -%}"
def byt(s, a, b, n):
    assert s.count(a) == n, (s.count(a), a); return s.replace(a, b)
s = las("snippets/header-nav-desktop.liquid")
s = byt(s, "echo link.title", "render 'arthena-menytitel', title: link.title", 4)
s = byt(s, "{{ grandchildlink.title }}", R("grandchildlink"), 1)
s = byt(s, "{{ childlink.title }}", R("childlink"), 2)
s = byt(s, "{{ link.title }}", R("link"), 2)
skriv("snippets/header-nav-desktop.liquid", s)
s = las("snippets/header-nav-mega.liquid")
s = byt(s, "{{- grandchildlink.title | escape -}}", R("grandchildlink"), 1)
s = byt(s, "{{- childlink.title | escape -}}", R("childlink"), 1)
skriv("snippets/header-nav-mega.liquid", s)
s = las("snippets/header-nav-drawer.liquid")
s = byt(s, "{{- link.title | escape -}}", R("link"), 1)
s = byt(s, "{{ link.title | escape }}", R("link"), 1)
s = byt(s, "echo childlink.title | escape", "render 'arthena-menytitel', title: childlink.title", 1)
s = byt(s, "{{ childlink.title | escape }}", R("childlink"), 2)
s = byt(s, "{{ grandchildlink.title | escape }}", R("grandchildlink"), 1)
skriv("snippets/header-nav-drawer.liquid", s)
# Länkar till produkter som inte säljs i kundens marknad (Örebro tavla i Frankrike, Vasalopps- och
# Klassikertavlan i Tyskland) göms i stället för att ge en 404. Produkterna har taggen ej-alla-marknader;
# om de säljs i marknaden avgör Shopify (all_products svarar tomt när produkten inte är publicerad där).
GOM = """{%- for grandchildlink in childlink.links -%}
                        {%- if grandchildlink.type == 'product_link' and grandchildlink.object.tags contains 'ej-alla-marknader' -%}
                          {%- assign marknadshandtag = grandchildlink.object.handle -%}
                          {%- if all_products[marknadshandtag] == blank -%}{%- continue -%}{%- endif -%}
                        {%- endif -%}"""
for fil in ("snippets/header-nav-mega.liquid", "snippets/header-nav-drawer.liquid"):
    s = open("/home/claude/tema/ny/" + fil).read()
    assert s.count("{%- for grandchildlink in childlink.links -%}") == 1, fil
    s = s.replace("{%- for grandchildlink in childlink.links -%}", GOM)
    open("/home/claude/tema/ny/" + fil, "w").write(s)

s = las("snippets/header-drawer.liquid")
s = byt(s, "{{ link.title | escape }}", R("link"), 1)
skriv("snippets/header-drawer.liquid", s)

# ---------- 2. sidhuvudet: ny meny och två nya megamenyblock
h, d = dela(las("sections/header-group.json"))
H = d["sections"]["header"]; H["settings"]["menu"] = H["settings"]["menu_mobile"] = "arthena-meny-2027"
mall = H["blocks"]["mega_sport"]["settings"]
def block(titel, knapp, lank, kort):
    st = {k: (v if not re.match(r"promo_(image|heading|subtext|link|tag)", k) and k not in ("menu_title", "button_label", "button_link") else "") for k, v in mall.items()}
    st.update(menu_title=titel, button_label=knapp, button_link=lank)
    for i, (bild, rub, under, l, tagg) in enumerate(kort, 1):
        st.update({f"promo_image_{i}": "shopify://shop_images/" + bild, f"promo_image_ratio_{i}": "portrait", f"promo_heading_{i}": rub, f"promo_subtext_{i}": under, f"promo_link_{i}": l, f"promo_tag_{i}": tagg})
    for i in range(1, 6): st.setdefault(f"promo_image_ratio_{i}", mall.get(f"promo_image_ratio_{i}", "adapt"))
    for k, v in mall.items():
        if re.match(r"promo_image_ratio_[3-5]$", k): st[k] = v
    # Tomma textfält måste skrivas ut, annars visar temat sina standardtexter ("Button label").
    return {"type": "mega_menu", "settings": {k: v for k, v in st.items() if v != "" or not re.match(r"promo_(image|link)_", k)}}
H["blocks"]["mega_barn"] = block("Barn", "", "shopify://collections/barnrumstavlor", [
    ("meny-bokstavsposter.jpg", "Bokstavsposter", "Barnets bokstav, djur och namn", "shopify://products/bokstavsposter", "Nyhet"),
    ("abc-tavla-stil-havet.jpg", "ABC-tavla", "Namnets bokstäver i alfabetet", "shopify://products/abc-tavla", "Nyhet")])
H["blocks"]["mega_natur"] = block("Natur & vetenskap", "Allt inom natur & vetenskap", "shopify://collections/natur-och-vetenskap", [
    ("rav-tavla-1-huvudbild.jpg", "Djurtavlor", "Räv, älg, uggla och fler", "shopify://collections/djurtavlor", "Nyhet"),
    ("anatomisk-plansch-1-huvudbild.jpg", "Anatomiska planscher", "Med namn, till vården och studierna", "shopify://products/anatomisk-plansch", "Nyhet")])
i = H["block_order"].index("mega_sport"); H["block_order"][i:i] = ["mega_barn", "mega_natur"]
p = H["blocks"]["mega_presenter"]["settings"]
p.update(promo_image_1="shopify://shop_images/vi-har-kemi-1-huvudbild.jpg", promo_heading_1="Alla hjärtans dag", promo_subtext_1="Tavlor som handlar om er två", promo_link_1="shopify://collections/alla-hjartans-dag", promo_tag_1="14 februari")
skriv("sections/header-group.json", h + json.dumps(d, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(H["blocks"]["mega_barn"]["settings"], ensure_ascii=False)[:900])

# ---------- 3. startsidan
h, d = dela(las("templates/index.json")); S = d["sections"]
S["rich-text-intro"]["settings"]["button_link"] = "shopify://collections/personliga-tavlor"
sl = S["slideshow"]; jul = sl["blocks"]["image_f6nHgM"]; jul["disabled"] = True
sl["blocks"]["slide-nyheter"] = {"type": "image", "settings": {**jul["settings"], "image": "shopify://shop_images/startsida-nya-tavlor.jpg", "image_mobile": "shopify://shop_images/startsida-nya-tavlor-mobil.jpg",
    "heading": "Nya tavlor med ditt namn", "heading_size": "title-md", "button_label": "Se nyheterna", "button_link": "shopify://collections/nyheter"}}
sl["block_order"].insert(0, "slide-nyheter")
k = S["kategori-grid"]; bas = k["blocks"]["cat-sport"]["settings"]
def kort(kol, titel, txt, bild=None, op=30):
    st = {**bas, "collection": kol, "title": titel, "description": txt, "overlay_opacity": op}
    st.pop("image", None)
    if bild: st["image"] = "shopify://shop_images/" + bild
    return {"type": "collection", "settings": st}
k["blocks"]["cat-jul"]["disabled"] = True
k["blocks"]["cat-barn"] = kort("barnrumstavlor", "Barn", "Bokstäver, djur och namn till barnrummet", "bokstavsposter-1-huvudbild.jpg")
k["blocks"]["cat-natur"] = kort("natur-och-vetenskap", "Natur & vetenskap", "Djur, fåglar, kemi och anatomi", "fagelplansch-1-huvudbild.jpg")
k["blocks"]["cat-hjartans"] = kort("alla-hjartans-dag", "Alla hjärtans dag", "Natthimlen, kartan eller låten ni delar")
k["blocks"]["cat-lat"] = kort("lattavlor", "Låttavlor", "Er låt som ljudvåg eller vinylskiva", "lattext-tavla-1-huvudbild.jpg")
k["block_order"] = ["cat-portratt", "cat-husdjur", "cat-karta", "cat-foto", "cat-barn", "cat-natur", "cat-sport", "cat-hjartans", "cat-lat", "cat-jul"]
b = S["bastsaljare"]
def flik(titel, prod): return {"type": "collection", "settings": {"collection": "", "products": prod, "title": titel}}
S["nyheter"] = {"type": "featured-collections", "blocks": {
    "ny-barn": flik("Barn", ["bokstavsposter", "abc-tavla", "namntavla-barn", "fodelseblommor"]),
    "ny-natur": flik("Djur & natur", ["rav-tavla", "fagelplansch", "faktaplansch", "fisktavla"]),
    "ny-vetenskap": flik("Vetenskap", ["anatomisk-plansch", "periodiska-systemet-tavla", "molekyltavla", "rontgentavla"]),
    "ny-familj": flik("Par & familj", ["hjartslag-tavla", "vi-har-kemi", "iristavla", "mammas-hjarta-pappas-hjarna"])},
    "block_order": ["ny-barn", "ny-natur", "ny-vetenskap", "ny-familj"],
    "settings": {**b["settings"], "heading": "<em>Nyheter</em>", "padding_top": 0}}
for x in ("name",):
    if x in b: S["nyheter"][x] = b[x]
d["order"].insert(d["order"].index("kategori-grid") + 1, "nyheter")
g = S["presenttillfallen"]; g["blocks"]["p-jul"]["disabled"] = True
g["blocks"]["p-hjartans"] = {"type": "collection", "settings": {**g["blocks"]["p-fodelsedag"]["settings"], "collection": "alla-hjartans-dag", "title": "Alla hjärtans dag", "description": "Tavlor som handlar om er två"}}
g["block_order"].insert(0, "p-hjartans")
f = S["seo-content-footer"]
f["blocks"]["text-nytt"] = {"type": "text", "settings": {**f["blocks"]["text-vad"]["settings"], "text": "<p>Till barnrummet finns <a href=\"/collections/barnrumstavlor\">bokstavsposters och namntavlor</a>, och den nyfikna hittar <a href=\"/collections/djurtavlor\">djurtavlor</a>, <a href=\"/collections/skolplanscher\">skolplanscher</a> och <a href=\"/products/anatomisk-plansch\">anatomiska planscher</a> med eget namn. Till den som tar examen finns en <a href=\"/collections/examenspresent\">personlig examenspresent</a>.</p>"}}
f["block_order"].insert(f["block_order"].index("text-vad") + 1, "text-nytt")
skriv("templates/index.json", h + json.dumps(d, ensure_ascii=False, indent=2) + "\n")
print(d["order"]); print(sl["block_order"], g["block_order"], f["block_order"])

# ---------- 4. länkar som öppnar rätt motiv i editorn
s = las("sections/personlig-karta-editor.liquid")
a = "      if (a && !e) src += '&art=' + encodeURIComponent(a);\n"; assert s.count(a) == 1
s = s.replace(a, a + """      // Natur-, anatomi- och platstavlor: länkar från guiderna öppnar editorn med valet gjort,
      // t.ex. ?landskap=skane, ?fisk=gadda, ?fagel=domherre, ?motiv=hjarna och ?plats=svampen.
      ['landskap', 'fisk', 'fagel', 'motiv', 'plats'].forEach(function(namn){
        var v = new URLSearchParams(window.location.search).get(namn);
        if (v && !e && /^[a-z0-9-]{2,64}$/.test(v)) src += '&' + namn + '=' + encodeURIComponent(v);
      });
""")
skriv("sections/personlig-karta-editor.liquid", s)
