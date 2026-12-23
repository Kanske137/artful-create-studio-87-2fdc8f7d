# Översättningar (en, da, fi, de) för Örebro tavla: produkttexter, intro-metafält och FAQ, ett anrop per språk.
# Digester hämtas med translatableResourcesByIds (digests.json). Franska saknas med flit (se content.py).
#   python3 build_tr.py <locale>  -> tr-<locale>.json (variabler) till translationsRegister, frågan i tr.q.txt
import json, sys
from build_payloads import FAQ_IDS, PID
from content import FAQ, M, PRODUCT_TYPE, rich
INTRO = "gid://shopify/Metafield/81415103578458"
dg = json.load(open("digests.json"))
loc = sys.argv[1]
c = M[loc]
rows = [(PID, {"title": c["title"], "body_html": c["body"], "product_type": PRODUCT_TYPE[loc], "meta_title": c["meta_title"], "meta_description": c["meta_description"]}), (INTRO, {"value": c["intro"]})]
rows += [(f"gid://shopify/Metaobject/{FAQ_IDS[h]}", {"question": t[loc][0], "answer": rich(t[loc][1])}) for h, t in FAQ]
n = len(rows)
open("tr.q.txt", "w").write("mutation(" + ",".join(f"$r{i}:ID!,$t{i}:[TranslationInput!]!" for i in range(n)) + "){" + " ".join(f"a{i}:translationsRegister(resourceId:$r{i},translations:$t{i}){{userErrors{{field message}} translations{{key}}}}" for i in range(n)) + "}")
v = {}
for i, (rid, kv) in enumerate(rows):
    v[f"r{i}"] = rid
    v[f"t{i}"] = [{"key": k, "value": x, "locale": loc, "translatableContentDigest": dg[rid][k]} for k, x in kv.items()]
json.dump(v, open(f"tr-{loc}.json", "w"), ensure_ascii=False)
