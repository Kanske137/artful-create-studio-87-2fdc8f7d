# Bygger Shopify-anropen för Tavla med landskapsblomma.
#   python3 build_payloads.py faq                       -> faq-create.q.txt/.json (fem nya FAQ-metaobjekt)
#   python3 build_payloads.py update <PID> <FAQ-id x5>  -> product-update.json (produkt + media)
import json, sys
from content import M, FAQ, rich

BASE = "https://raw.githubusercontent.com/Kanske137/artful-create-studio-87-2fdc8f7d/product-images-landskap"
P = "landskapsblommor-tavla"
IMAGES = [
    (f"{P}-1-huvudbild.jpg", "Tavla med landskapsblomma i ekram – prästkrage för Skåne med texten Familjen Lind, Malmö"),
    (f"{P}-2-stilar.jpg", "Landskapsblommornas sex stilar: Landskapsblomman, Skolplansch, Två landskap, Linjeteckning, Hembygden och Våra rötter"),
    (f"{P}-3-alla-landskap.jpg", "Sveriges 25 landskapsblommor, från ek för Blekinge till blåklint för Östergötland"),
    (f"{P}-4-skolplansch.jpg", "Skolplansch med kungsängslilja för Uppland, latinskt namn, landskapsdjur och landskapsfågel, i ekram"),
    (f"{P}-5-tva-landskap.jpg", "Två landskap – prästkrage för Skåne och blåklocka för Dalarna med namnen Anna och Erik, i vit ram"),
    (f"{P}-6-linjeteckning.jpg", "Linjeteckning av blåklocka för Dalarna i tusch, i svart ram"),
    (f"{P}-7-vara-rotter.jpg", "Våra rötter – skogsstjärna, linnea och gullviva för Värmland, Småland och Närke med tre namn, i ekram"),
    (f"{P}-8-hembygden.jpg", "Hembygden – blåklint för Östergötland med orten Linköping och koordinater, i vit ram"),
    (f"{P}-9-detalj.jpg", "Detalj av kungsängsliljan i akvarell och tusch"),
    (f"{P}-stil-landskapsblomman.jpg", "Stilen Landskapsblomman"),
    (f"{P}-stil-skolplansch.jpg", "Stilen Skolplansch"),
    (f"{P}-stil-tva-landskap.jpg", "Stilen Två landskap"),
    (f"{P}-stil-linjeteckning.jpg", "Stilen Linjeteckning"),
    (f"{P}-stil-hembygden.jpg", "Stilen Hembygden"),
    (f"{P}-stil-vara-rotter.jpg", "Stilen Våra rötter"),
]
COLLECTIONS = [
    "gid://shopify/Collection/677473124698",  # personliga-tavlor (brödsmula tills Skolplanscher finns)
    "gid://shopify/Collection/677473091930",  # canvastavlor
    "gid://shopify/Collection/677027905882",  # personliga-julklappar
    "gid://shopify/Collection/677027971418",  # fodelsedagspresent
]
LEAVE = ["gid://shopify/Collection/677027938650"]  # doppresent (följer med från Faktaplansch)
# Presenttillfällen: inflyttning, födelsedag, jul, mors/fars dag.
GIFT = ["gid://shopify/Metaobject/341704802650", "gid://shopify/Metaobject/341704900954", "gid://shopify/Metaobject/481715945818", "gid://shopify/Metaobject/341704966490"]
GENERIC_FAQ = ["gid://shopify/Metaobject/341704311130", "gid://shopify/Metaobject/481713619290", "gid://shopify/Metaobject/341704704346"]
# "inflyttning" ger den smarta kollektionen Inflyttningspresenter.
TAGS = ["landskapsblomma", "landskap", "multi", "personalized", "print-on-demand", "natur", "blommor", "plansch", "present", "inflyttning"]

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
    assert len(faqs) == 5
    num = pid.rsplit("/", 1)[-1]
    c = M["sv"]
    p = {
        "id": pid,
        "handle": P,
        "title": c["title"],
        "descriptionHtml": c["body"],
        "seo": {"title": c["meta_title"], "description": c["meta_description"]},
        "tags": TAGS,
        "templateSuffix": "personlig-karta",
        "collectionsToJoin": COLLECTIONS,
        "collectionsToLeave": LEAVE,
        "metafields": [
            {"namespace": "custom", "key": "template_slug", "type": "single_line_text_field", "value": P},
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
