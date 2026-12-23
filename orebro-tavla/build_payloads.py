# Örebro tavla (produkt 11128093049178), dubblerad från Faktaplanschen 23 dec 2026.
#   python3 build_payloads.py update  -> upd.json (productUpdate: texter, SEO, taggar, kollektioner, metafält, bilder)
#   python3 build_payloads.py prices  -> pl.q.txt + pl.json (fasta priser DK, FI och DE; inte FR, platser säljs inte där)
# FAQ-metaobjekten finns i FAQ_IDS. Priserna kommer från ../faktaplansch/prices.tsv.
import json, os, sys
from content import COL, FAQ, GENERIC_FAQ, GIFT, HANDLE, IMAGES, KEYWORD, M, TAGS

PID = "gid://shopify/Product/11128093049178"
FAQ_IDS = {"faq-orebro-platser": "500305723738", "faq-orebro-ritade": "500305756506", "faq-orebro-fakta": "500305789274", "faq-orebro-texter": "500305822042"}
BASE = "https://raw.githubusercontent.com/Kanske137/artful-create-studio-87-2fdc8f7d/product-images-platser"
PRICES = next(p for p in ("../faktaplansch/prices.tsv", "/home/claude/shop/ss/faktaplansch/prices.tsv") if os.path.exists(p))


def update():
    c = M["sv"]
    num = PID.rsplit("/", 1)[-1]
    faqs = [f"gid://shopify/Metaobject/{FAQ_IDS[h]}" for h, _ in FAQ] + GENERIC_FAQ
    mf = lambda ns, k, t, v: {"namespace": ns, "key": k, "type": t, "value": v}
    product = {
        "id": PID, "handle": HANDLE, "title": c["title"], "descriptionHtml": c["body"],
        "seo": {"title": c["meta_title"], "description": c["meta_description"]},
        "tags": TAGS, "templateSuffix": "personlig-karta",
        "collectionsToLeave": [f"gid://shopify/Collection/{COL['doppresent']}"],
        "metafields": [
            mf("custom", "template_slug", "single_line_text_field", HANDLE),
            mf("seo", "intro_short", "single_line_text_field", c["intro"]),
            mf("seo", "primary_keyword", "single_line_text_field", KEYWORD),
            mf("seo", "faq", "list.metaobject_reference", json.dumps(faqs)),
            mf("marketing", "gift_occasions", "list.metaobject_reference", json.dumps([f"gid://shopify/Metaobject/{g}" for g in GIFT.values()])),
            mf("custom", "breadcrumb_collection", "collection_reference", f"gid://shopify/Collection/{COL['personliga-tavlor']}"),
            mf("custom", "mpn", "single_line_text_field", f"ART-{num}"),
        ],
    }
    media = [{"originalSource": f"{BASE}/{HANDLE}-{n}.jpg", "alt": alt, "mediaContentType": "IMAGE"} for n, alt in IMAGES]
    json.dump({"product": product, "media": media}, open("upd.json", "w"), ensure_ascii=False)
    print(len(media), "bilder")


def prices():
    vs = json.load(open("variants.json"))
    pr = {c[0]: c for c in (line.rstrip("\n").split("\t") for line in open(PRICES, encoding="utf-8"))}
    lists = [("dk", "gid://shopify/PriceList/31981502810", 1, "DKK"), ("fi", "gid://shopify/PriceList/31981535578", 2, "EUR"), ("de", "gid://shopify/PriceList/32003031386", 3, "EUR")]
    money = {}
    for _, _, col, cur in lists:
        for v in vs:
            money.setdefault((pr[v["title"]][col], cur), f"m{len(money)}")
    decl = ",".join([f"$v{i}:ID!" for i in range(len(vs))] + [f"${m}:MoneyInput!" for m in money.values()])
    parts = []
    for name, pl, col, cur in lists:
        entries = ",".join("{variantId:$v%d,price:$%s}" % (i, money[(pr[v["title"]][col], cur)]) for i, v in enumerate(vs))
        parts.append(f'{name}:priceListFixedPricesAdd(priceListId:"{pl}",prices:[{entries}]){{userErrors{{field message code}}}}')
    q = f"mutation({decl}){{{' '.join(parts)}}}"
    assert len(q) <= 16384, len(q)
    var = {m: {"amount": a, "currencyCode": c} for (a, c), m in money.items()}
    var.update({f"v{i}": v["id"] for i, v in enumerate(vs)})
    open("pl.q.txt", "w").write(q)
    json.dump(var, open("pl.json", "w"), separators=(",", ":"))
    print(len(vs), "varianter", len(q), "tecken", len(money), "priser")


if __name__ == "__main__":
    {"update": update, "prices": prices}[sys.argv[1]]()
