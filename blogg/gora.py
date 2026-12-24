"""Skriver ut anropen som skapar en artikel (articleCreate) och dess översättningar.
Kör: python3 gora.py <modul> skapa | oversatt <artikel-id>"""
import importlib, json, sys, hashlib, html as H
import bygg
PID = json.load(open("produkt_id.json"))
q = lambda s: json.dumps(s, ensure_ascii=False)
BILD = "https://raw.githubusercontent.com/Kanske137/artful-create-studio-87-2fdc8f7d/product-images-blogg/omslag-"
if __name__ == "__main__":
    namn, vad = sys.argv[1], sys.argv[2]
    a = importlib.import_module("artiklar." + namn).A
    fel = bygg.kontroll(a)
    if fel: sys.exit("\n".join(fel))
    man = bygg.skriv(a); sv = a["sv"]
    if vad == "skapa":
        pub = len(sys.argv) > 3 and sys.argv[3] == "boka"
        mf = [("global", "title_tag", "single_line_text_field", sv["seo"]), ("global", "description_tag", "single_line_text_field", sv["meta"]),
              ("custom", "top_product", "product_reference", PID[a["top"]]),
              ("custom", "related_products", "list.product_reference", json.dumps([PID[x] for x in a["relaterade"]])),
              ("custom", "sprak", "list.single_line_text_field", json.dumps(a["sprak"]))]
        m = ", ".join("{namespace: %s, key: %s, type: %s, value: %s}" % tuple(map(q, x)) for x in mf)
        print('mutation Skapa($body: HTML!) { articleCreate(article: { blogId: "gid://shopify/Blog/114485002586", title: %s, handle: %s, author: {name: "Arthena"}, body: $body, summary: %s, tags: %s, %s, image: {url: %s, altText: %s}, metafields: [%s] }) { article { id handle isPublished publishedAt image { url } } userErrors { field message } } }' % (
            q(sv["titel"]), q(a["handle"]), q(f"<p>{bygg.esc(sv['ingress'])}</p>"), q(a["taggar"]),
            f'isPublished: false, publishDate: {q(a["datum"])}' if pub else "isPublished: false", q(BILD + a["omslag"]["fil"]), q(a["omslag"]["sv"]), m))
        print("\nBODY", man["sv"]["ref"])
    if vad == "oversatt":
        gid = sys.argv[3]
        d = lambda s: hashlib.sha256(s.encode()).hexdigest()
        dig = dict(title=d(sv["titel"]), summary_html=d(f"<p>{bygg.esc(sv['ingress'])}</p>"), body_html=man["sv"]["sha"], meta_title=d(sv["seo"]), meta_description=d(sv["meta"]))
        delar, vs = [], []
        for l in a["sprak"][1:]:
            t = a[l]
            falt = [("title", q(t["titel"])), ("summary_html", q(f"<p>{bygg.esc(t['ingress'])}</p>")), ("body_html", "$body_" + l), ("meta_title", q(t["seo"])), ("meta_description", q(t["meta"]))]
            delar.append('%s: translationsRegister(resourceId: "%s", translations: [%s]) { translations { key } userErrors { field message } }' % (
                l, gid, ", ".join('{locale: "%s", key: "%s", value: %s, translatableContentDigest: "%s"}' % (l, k, v, dig[k]) for k, v in falt)))
            vs.append(f"$body_{l}: String!")
        print("mutation Oversatt(%s) { %s }" % (", ".join(vs), " ".join(delar)))
        print()
        for l in a["sprak"][1:]: print("body_" + l, man[l]["ref"])
