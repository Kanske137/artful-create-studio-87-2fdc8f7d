# Bygger Shopify-anropen för Fisktavla med din fångst (Fångsttavlan).
#   python3 build_payloads.py faq                       -> faq-create.q.txt/.json (fem nya FAQ-metaobjekt)
#   python3 build_payloads.py update <PID> <FAQ-id x5>  -> product-update.json (produkt + media)
import json, sys
from content import M, FAQ, rich

BASE = "https://raw.githubusercontent.com/Kanske137/artful-create-studio-87-2fdc8f7d/product-images-fangst"
P = "fangsttavla"
HANDLE = "fisktavla"
IMAGES = [
    (f"{P}-1-huvudbild.jpg", "Fisktavla i ekram – Eriks gädda från Vänern med vikt, längd och datum"),
    (f"{P}-2-stilar.jpg", "Fisktavlans fem stilar: Fångsten, Måttbandet, Skolplansch, Säsongens fångster och Linjeteckning"),
    (f"{P}-3-alla-fiskar.jpg", "Tretton fiskar att välja mellan: gädda, abborre, gös, öring, havsöring, regnbåge, lax, röding, harr, karp, mal, torsk och makrill"),
    (f"{P}-4-mattbandet.jpg", "Måttbandet – abborre på 46 cm på en linjal i rätt skala, i vit ram"),
    (f"{P}-5-skolplansch.jpg", "Skolplansch – fångstbevis med öring från Mörrumsån, i ekram"),
    (f"{P}-6-sasongens-fangster.jpg", "Säsongens fångster – gädda, gös och abborre med en rad under varje, i svart ram"),
    (f"{P}-7-linjeteckning.jpg", "Linjeteckning – öring i tusch med rubriken Fångad och släppt, i svart ram"),
    (f"{P}-8-karp.jpg", "Morfars karp från Bolmen med vikt, längd och datum, i vit ram"),
    (f"{P}-9-detalj.jpg", "Detalj av öringen i akvarell och tusch"),
    (f"{P}-stil-fangsten.jpg", "Stilen Fångsten"),
    (f"{P}-stil-mattbandet.jpg", "Stilen Måttbandet"),
    (f"{P}-stil-skolplansch.jpg", "Stilen Skolplansch"),
    (f"{P}-stil-sasongens-fangster.jpg", "Stilen Säsongens fångster"),
    (f"{P}-stil-linjeteckning.jpg", "Stilen Linjeteckning"),
]
COLLECTIONS = [
    "gid://shopify/Collection/682862313818",  # sporttavlor (brödsmula: Sport → Fiske)
    "gid://shopify/Collection/677473124698",  # personliga-tavlor
    "gid://shopify/Collection/677473091930",  # canvastavlor
    "gid://shopify/Collection/677027905882",  # personliga-julklappar
    "gid://shopify/Collection/677027971418",  # fodelsedagspresent
    "gid://shopify/Collection/677001888090",  # fars-dag-present
]
LEAVE = ["gid://shopify/Collection/677027938650"]  # doppresent (följer med från Faktaplansch)
# Presenttillfällen: mors/fars dag, födelsedag, jul.
GIFT = ["gid://shopify/Metaobject/341704966490", "gid://shopify/Metaobject/341704900954", "gid://shopify/Metaobject/481715945818"]
GENERIC_FAQ = ["gid://shopify/Metaobject/341704311130", "gid://shopify/Metaobject/481713619290", "gid://shopify/Metaobject/341704704346"]
TAGS = ["fangsttavla", "fisk", "fiske", "multi", "personalized", "print-on-demand", "natur", "plansch", "present"]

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
        "handle": HANDLE,
        "title": c["title"],
        "descriptionHtml": c["body"],
        "seo": {"title": c["meta_title"], "description": c["meta_description"]},
        "tags": TAGS,
        "templateSuffix": "personlig-karta",
        "collectionsToJoin": COLLECTIONS,
        "collectionsToLeave": LEAVE,
        "metafields": [
            {"namespace": "custom", "key": "template_slug", "type": "single_line_text_field", "value": HANDLE},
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
