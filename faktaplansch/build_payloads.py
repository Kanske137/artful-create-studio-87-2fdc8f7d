# Bygger Shopify-anropen för Faktaplansch när utkastet finns.
#   python3 build_payloads.py faq                 -> faq-create.q.txt/.json (fem nya FAQ-metaobjekt)
#   python3 build_payloads.py update <PID> <FAQ-id x5>  -> product-update.json (+ media.json)
import json, sys
from content import M, FAQ, rich

BASE = "https://raw.githubusercontent.com/Kanske137/artful-create-studio-87-2fdc8f7d/product-images-fakta"
IMAGES = [
    ("faktaplansch-1-huvudbild.jpg", "Faktaplansch med igelkott i ekram – personlig tavla med fakta om arten"),
    ("faktaplansch-3-arter.jpg", "Faktaplanscher med rödräv, kattuggla, ekorre, blåmes, älg, vitsippa, citronfjäril, gädda och igelkott"),
    ("faktaplansch-2-stilar.jpg", "Faktaplanschens åtta stilar: Faktaplansch, Skolplansch, Fältguide, Minimal, Naturlig storlek, Favoritdjuret, Linjeteckning och Herbarieark"),
    ("faktaplansch-4-favoritdjuret.jpg", "Barntavlan Favoritdjuret med rödräv i vit ram – djurtavla med fakta till barnrummet"),
    ("faktaplansch-5-skolplansch.jpg", "Skolplansch med påfågelöga i svart ram"),
    ("faktaplansch-6-herbarieark.jpg", "Herbarieark med pressad blåklint och etikett i ekram"),
    ("faktaplansch-7-detalj.jpg", "Detalj av Fältguide med gullviva, måttstreck och faktarutor"),
    ("faktaplansch-stil-faktaplansch.jpg", "Stilen Faktaplansch med igelkott"),
    ("faktaplansch-stil-skolplansch.jpg", "Stilen Skolplansch med påfågelöga"),
    ("faktaplansch-stil-faltguide.jpg", "Stilen Fältguide med gullviva"),
    ("faktaplansch-stil-minimal.jpg", "Stilen Minimal med gädda"),
    ("faktaplansch-stil-naturlig-storlek.jpg", "Stilen Naturlig storlek med talgoxe i verklig storlek"),
    ("faktaplansch-stil-favoritdjuret.jpg", "Stilen Favoritdjuret med igelkott"),
    ("faktaplansch-stil-linjeteckning.jpg", "Stilen Linjeteckning med påfågelöga"),
    ("faktaplansch-stil-herbarieark.jpg", "Stilen Herbarieark med blåklint"),
]
COLLECTIONS = [
    "gid://shopify/Collection/677473124698",  # personliga-tavlor
    "gid://shopify/Collection/677473091930",  # canvastavlor
    "gid://shopify/Collection/677027905882",  # personliga-julklappar
    "gid://shopify/Collection/677027971418",  # fodelsedagspresent
    "gid://shopify/Collection/677027938650",  # doppresent
]
GIFT = ["gid://shopify/Metaobject/341704900954", "gid://shopify/Metaobject/481715945818", "gid://shopify/Metaobject/494502904154", "gid://shopify/Metaobject/494502936922"]
GENERIC_FAQ = ["gid://shopify/Metaobject/341704311130", "gid://shopify/Metaobject/481713619290", "gid://shopify/Metaobject/341704704346"]
TAGS = ["faktaplansch", "multi", "personalized", "print-on-demand", "natur", "djur", "faglar", "blommor", "insekter", "fiskar", "plansch", "present", "barn"]

cmd = sys.argv[1]
if cmd == "faq":
    sv = [(h, t["sv"]) for h, t in FAQ]
    n = len(sv)
    q = "mutation(" + ", ".join(f"$m{i}: MetaobjectCreateInput!" for i in range(n)) + ") { " + " ".join(f"f{i}: metaobjectCreate(metaobject: $m{i}) {{ metaobject {{ id handle }} userErrors {{ field message code }} }}" for i in range(n)) + " }"
    v = {f"m{i}": {"type": "faq_item", "handle": h, "fields": [{"key": "question", "value": qa[0]}, {"key": "answer", "value": rich(qa[1])}]} for i, (h, qa) in enumerate(sv)}
    open("faq-create.q.txt", "w").write(q)
    open("faq-create.json", "w").write(json.dumps(v, ensure_ascii=False))
    print("faq", n, len(q), len(json.dumps(v, ensure_ascii=False)))
elif cmd == "update":
    pid, faqs = sys.argv[2], sys.argv[3:8]
    num = pid.rsplit("/", 1)[-1]
    c = M["sv"]
    p = {
        "id": pid,
        "title": c["title"],
        "descriptionHtml": c["body"],
        "seo": {"title": c["meta_title"], "description": c["meta_description"]},
        "tags": TAGS,
        "templateSuffix": "personlig-karta",
        "collectionsToJoin": COLLECTIONS,
        "metafields": [
            {"namespace": "seo", "key": "intro_short", "type": "single_line_text_field", "value": c["intro"]},
            {"namespace": "seo", "key": "primary_keyword", "type": "single_line_text_field", "value": c["keyword"]},
            {"namespace": "seo", "key": "faq", "type": "list.metaobject_reference", "value": json.dumps(list(faqs) + GENERIC_FAQ)},
            {"namespace": "marketing", "key": "gift_occasions", "type": "list.metaobject_reference", "value": json.dumps(GIFT)},
            {"namespace": "custom", "key": "breadcrumb_collection", "type": "collection_reference", "value": COLLECTIONS[0]},
            {"namespace": "custom", "key": "mpn", "type": "single_line_text_field", "value": f"ART-{num}"},
        ],
    }
    media = [{"originalSource": f"{BASE}/{f}", "alt": alt, "mediaContentType": "IMAGE"} for f, alt in IMAGES]
    json.dump({"p": p, "media": media}, open("product-update.json", "w"), ensure_ascii=False)
    print("update", pid, len(json.dumps(p, ensure_ascii=False)), len(media))
