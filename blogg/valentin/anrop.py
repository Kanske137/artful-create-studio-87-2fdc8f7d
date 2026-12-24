"""Skriver ut anropen för 5 januari: articleUpdate och translationsRegister. Kör bygg_valentin.py först.
Kontrollera innan att artikelns body_html-digest fortfarande är den i bas.json (_digest)."""
import hashlib, json, os
HAR = os.path.dirname(os.path.abspath(__file__)); M = json.load(open(os.path.join(HAR, "ut", "valentin.json")))
GID = "gid://shopify/Article/616311357786"; q = lambda s: json.dumps(s, ensure_ascii=False); d = lambda s: hashlib.sha256(s.encode()).hexdigest()
P = ["10942371299674", "11115958108506", "11126511141210", "11090229952858"]  # Natten vi träffades, Vi har kemi, Hjärtslag, Vår låt
sv = M["sv"]
print('mutation Uppdatera($body: HTML!) { articleUpdate(id: "%s", article: { title: %s, body: $body, summary: %s, metafields: [{namespace: "global", key: "title_tag", type: "single_line_text_field", value: %s}, {namespace: "global", key: "description_tag", type: "single_line_text_field", value: %s}, {namespace: "custom", key: "related_products", type: "list.product_reference", value: %s}] }) { article { id handle isPublished } userErrors { field message } } }' % (
    GID, q(sv["titel"]), q(sv["ingress"]), q(sv["seo"]), q(sv["meta"]), q(json.dumps([f"gid://shopify/Product/{x}" for x in P]))))
print("\nbody", f'sha256:{sv["sha"]}:{sv["fil"]}\n')
dig = dict(title=d(sv["titel"]), summary_html=d(sv["ingress"]), body_html=sv["sha"], meta_title=d(sv["seo"]), meta_description=d(sv["meta"]))
delar, vs = [], []
for l in ("en", "da", "fi", "de", "fr"):
    t = M[l]
    f = [("title", q(t["titel"])), ("summary_html", q(t["ingress"])), ("body_html", "$body_" + l), ("meta_title", q(t["seo"])), ("meta_description", q(t["meta"]))]
    delar.append('%s: translationsRegister(resourceId: "%s", translations: [%s]) { translations { key } userErrors { field message } }' % (l, GID, ", ".join('{locale: "%s", key: "%s", value: %s, translatableContentDigest: "%s"}' % (l, k, v, dig[k]) for k, v in f)))
    vs.append(f"$body_{l}: String!")
print("mutation Oversatt(%s) { %s }\n" % (", ".join(vs), " ".join(delar)))
for l in ("en", "da", "fi", "de", "fr"): print("body_" + l, f'sha256:{M[l]["sha"]}:{M[l]["fil"]}')
