# Anatomispåret: sju produkter dubblerade från Faktaplanschen 22 dec 2026 (id i ids.json).
#   python3 build_payloads.py update  -> upd-<handle>.json (productUpdate: texter, SEO, taggar, kollektioner, metafält, bilder)
#   python3 build_payloads.py prices  -> pl2.q.txt + pl2-<handle>.json (fasta priser DK/FI/DE/FR, en mutation per produkt)
# FAQ-metaobjekten (28 st) finns i faq-ids.json, intro-metafälten i mf-ids.json.
# Priserna kommer från ../faktaplansch/prices.tsv (titel, DKK, EUR FI, EUR DE, EUR FR), samma som resten av sortimentet.
import json, sys
from content import P, COL, GIFT_ID, GENERIC_FAQ, INHERITED
PIDS = json.load(open("ids.json")); FAQ_IDS = json.load(open("faq-ids.json"))
BASE = "https://raw.githubusercontent.com/Kanske137/artful-create-studio-87-2fdc8f7d/product-images-anatomi"

def update():
    for p in P:
        h = p["handle"]; pid = PIDS[h]; num = pid.rsplit("/", 1)[-1]; c = p["M"]["sv"]
        join = [f"gid://shopify/Collection/{COL[x]}" for x in p["collections"] if x not in INHERITED]
        leave = [f"gid://shopify/Collection/{COL[x]}" for x in INHERITED if x not in p["collections"]]
        faqs = [f"gid://shopify/Metaobject/{FAQ_IDS[f]}" for f in p["faq"]] + GENERIC_FAQ
        pi = {"id": pid, "handle": h, "title": c["title"], "descriptionHtml": c["body"],
              "seo": {"title": c["meta_title"], "description": c["meta_description"]},
              "tags": p["tags"], "templateSuffix": "personlig-karta", "collectionsToJoin": join, "collectionsToLeave": leave,
              "metafields": [
                  {"namespace": "custom", "key": "template_slug", "type": "single_line_text_field", "value": h},
                  {"namespace": "seo", "key": "intro_short", "type": "single_line_text_field", "value": c["intro"]},
                  {"namespace": "seo", "key": "primary_keyword", "type": "single_line_text_field", "value": p["keyword"]},
                  {"namespace": "seo", "key": "faq", "type": "list.metaobject_reference", "value": json.dumps(faqs)},
                  {"namespace": "marketing", "key": "gift_occasions", "type": "list.metaobject_reference",
                   "value": json.dumps([f"gid://shopify/Metaobject/{GIFT_ID[g]}" for g in p["gift"]])},
                  {"namespace": "custom", "key": "breadcrumb_collection", "type": "collection_reference", "value": "gid://shopify/Collection/677473124698"},
                  {"namespace": "custom", "key": "mpn", "type": "single_line_text_field", "value": f"ART-{num}"},
              ]}
        media = []
        for name, alt in p["images"]:
            fname = f"{h}-{name}.jpg"
            if h == "disputationstavla" and name.startswith("stil-"):
                fname = f"examenstavla-{name}.jpg"  # samma stilbilder som Examenstavlan
            media.append({"originalSource": f"{BASE}/{fname}", "alt": alt, "mediaContentType": "IMAGE"})
        json.dump({"product": pi, "media": media}, open(f"upd-{h}.json", "w"), ensure_ascii=False)
        print(h, len(media))

def prices():
    # variants.json: {handle: [{id, title}]} hämtad med product.variants(first: 100)
    allv = json.load(open("variants.json"))
    pr = {}
    for line in open("../faktaplansch/prices.tsv", encoding="utf-8"):
        c = line.rstrip("\n").split("\t"); pr[c[0]] = c
    LISTS = [("dk", "gid://shopify/PriceList/31981502810", 1, "DKK"), ("fi", "gid://shopify/PriceList/31981535578", 2, "EUR"),
             ("de", "gid://shopify/PriceList/32003031386", 3, "EUR"), ("fr", "gid://shopify/PriceList/32003064154", 4, "EUR")]
    titles = [v["title"] for v in next(iter(allv.values()))]
    money = {}
    for _, _, col, cur in LISTS:
        for t in titles:
            money.setdefault((pr[t][col], cur), f"m{len(money)}")
    # Dokumentet får vara högst 16 384 tecken: priserna går som variabler ($m), varianterna som $v.
    decl = ",".join([f"$v{i}:ID!" for i in range(len(titles))] + [f"${m}:MoneyInput!" for m in money.values()])
    parts = []
    for name, pl, col, cur in LISTS:
        entries = ",".join("{variantId:$v%d,price:$%s}" % (i, money[(pr[t][col], cur)]) for i, t in enumerate(titles))
        parts.append(f'{name}:priceListFixedPricesAdd(priceListId:"{pl}",prices:[{entries}]){{userErrors{{field message code}}}}')
    open("pl2.q.txt", "w").write(f"mutation({decl}){{{' '.join(parts)}}}")
    mv = {m: {"amount": a, "currencyCode": c} for (a, c), m in money.items()}
    for h, vs in allv.items():
        assert [v["title"] for v in vs] == titles, h
        v = dict(mv); v.update({f"v{i}": x["id"] for i, x in enumerate(vs)})
        json.dump(v, open(f"pl2-{h}.json", "w"), separators=(",", ":"))

if __name__ == "__main__":
    {"update": update, "prices": prices}[sys.argv[1]]()
