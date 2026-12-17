# Översättningar (en/da/fi/de/fr) för Fågelplansch med svenska fåglar. Läser digests.json:
# {"PID": ..., "PD": {title, body_html, product_type, meta_title, meta_description}, "INTRO": [id, digest], "FAQD": [[id, dq, da], ...]}
import json, sys
from content import M, FAQ, PRODUCT_TYPE, rich
D = json.load(open("digests.json"))
loc = sys.argv[1]
c = M[loc]
res = []
tr = [("title", c["title"]), ("body_html", c["body"]), ("product_type", PRODUCT_TYPE[loc]), ("meta_title", c["meta_title"]), ("meta_description", c["meta_description"])]
res.append((D["PID"], [{"key": k, "value": v, "locale": loc, "translatableContentDigest": D["PD"][k]} for k, v in tr]))
res.append((D["INTRO"][0], [{"key": "value", "value": c["intro"], "locale": loc, "translatableContentDigest": D["INTRO"][1]}]))
for (rid, dq, da), (h, t) in zip(D["FAQD"], FAQ):
    q, a = t[loc]
    res.append((rid, [{"key": "question", "value": q, "locale": loc, "translatableContentDigest": dq},
                      {"key": "answer", "value": rich(a), "locale": loc, "translatableContentDigest": da}]))
n = len(res)
q = "mutation(" + ", ".join(f"$r{i}: ID!, $t{i}: [TranslationInput!]!" for i in range(n)) + ") { " + " ".join(f"a{i}: translationsRegister(resourceId: $r{i}, translations: $t{i}) {{ userErrors {{ field message }} }}" for i in range(n)) + " }"
v = {}
for i, (rid, t) in enumerate(res):
    v[f"r{i}"] = rid
    v[f"t{i}"] = t
open(f"tr-{loc}.q.txt", "w").write(q)
open(f"tr-{loc}.json", "w").write(json.dumps(v, ensure_ascii=False))
print(loc, n, len(json.dumps(v, ensure_ascii=False)))
