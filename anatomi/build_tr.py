# Översättningar (en, da, fi, de, fr) för de sju anatomiprodukterna: produkttexter, intro-metafält och FAQ.
# Digester hämtas från Shopify med translatableResourcesByIds (sparade i digests.json).
import json, sys
from content import P, FAQ, PRODUCT_TYPE, rich
ids = json.load(open("ids.json")); mf = json.load(open("mf-ids.json")); faq = json.load(open("faq-ids.json"))
dg = json.load(open("digests.json"))
loc = sys.argv[1]
res = []
for p in P:
    h = p["handle"]; rid = ids[h]; c = p["M"][loc]; d = dg[rid]
    tr = [{"key": "title", "value": c["title"]}, {"key": "body_html", "value": c["body"]},
          {"key": "product_type", "value": PRODUCT_TYPE[loc]}, {"key": "meta_title", "value": c["meta_title"]},
          {"key": "meta_description", "value": c["meta_description"]}]
    assert len(c["meta_title"]) <= 70 and len(c["meta_description"]) <= 165, (h, loc)
    res.append((rid, [dict(t, locale=loc, translatableContentDigest=d[t["key"]]) for t in tr]))
    mid = "gid://shopify/Metafield/" + mf[h]
    res.append((mid, [{"key": "value", "value": c["intro"], "locale": loc, "translatableContentDigest": dg[mid]["value"]}]))
for h, t in FAQ.items():
    rid = "gid://shopify/Metaobject/" + faq[h]; q, a = t[loc]
    res.append((rid, [{"key": "question", "value": q, "locale": loc, "translatableContentDigest": dg[rid]["question"]},
                      {"key": "answer", "value": rich(a), "locale": loc, "translatableContentDigest": dg[rid]["answer"]}]))
# två anrop per språk: produkter+intro och FAQ
parts = [res[:14], res[14:]]
for k, part in enumerate(parts):
    n = len(part)
    q = "mutation(" + ",".join(f"$r{i}:ID!,$t{i}:[TranslationInput!]!" for i in range(n)) + "){" + " ".join(f"a{i}:translationsRegister(resourceId:$r{i},translations:$t{i}){{userErrors{{field message}}}}" for i in range(n)) + "}"
    v = {}
    for i, (rid, tr) in enumerate(part):
        v[f"r{i}"] = rid; v[f"t{i}"] = tr
    open(f"tr-{loc}-{k}.q.txt", "w").write(q)
    open(f"tr-{loc}-{k}.json", "w").write(json.dumps(v, ensure_ascii=False))
    print(loc, k, n, len(q), len(json.dumps(v, ensure_ascii=False)))
