# Bygger Shopify-anropen för Fågelplansch med svenska fåglar.
#   python3 build_payloads.py faq                       -> faq-create.q.txt/.json (fem nya FAQ-metaobjekt)
#   python3 build_payloads.py update <PID> <FAQ-id x5>  -> product-update.json (produkt + media)
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content import M, FAQ, rich

BASE = "https://raw.githubusercontent.com/Kanske137/artful-create-studio-87-2fdc8f7d/product-images-fagel"
P = "fagelplansch"
HANDLE = "fagelplansch"
IMAGES = [
    (f"{P}-1-huvudbild.jpg", "Fågelplansch i ekram – Fåglarna vid Lindgården med talgoxe, blåmes, domherre och rödhake"),
    (f"{P}-2-stilar.jpg", "Fågelplanschens tre stilar: Fåglarna vid vårt hus, Familjen på grenen och Skolplansch"),
    (f"{P}-3-alla-faglar.jpg", "Tjugo fåglar att välja mellan: blåmes, bofink, domherre, gråsparv, grönfink, gulsparv, gärdsmyg, koltrast, kungsfågel, nötväcka, pilfink, rödhake, sidensvans, skata, stare, steglits, stjärtmes, svartmes, talgoxe och tofsmes"),
    (f"{P}-4-familjen-pa-grenen.jpg", "Familjen på grenen – domherre, talgoxe, blåmes och rödhake med namnen Erik, Anna, Elsa och Noah, i vit ram"),
    (f"{P}-5-skolplansch.jpg", "Skolplansch – Svenska fåglar med nummer, namn och latin, i ekram"),
    (f"{P}-6-sex-faglar.jpg", "Fåglarna vid sommarstugan – gråsparv, pilfink, steglits, nötväcka, stjärtmes och grönfink, i svart ram"),
    (f"{P}-7-familj-med-fem.jpg", "Familjen Berg på grenen – koltrast, bofink, steglits, gärdsmyg och kungsfågel med namnen under, i vit ram"),
    (f"{P}-8-detalj.jpg", "Detalj av talgoxen i akvarell och tusch med namn och latin"),
    (f"{P}-stil-faglarna-vid-vart-hus.jpg", "Stilen Fåglarna vid vårt hus"),
    (f"{P}-stil-familjen-pa-grenen.jpg", "Stilen Familjen på grenen"),
    (f"{P}-stil-skolplansch.jpg", "Stilen Skolplansch"),
]
COLLECTIONS = [
    "gid://shopify/Collection/677473124698",  # personliga-tavlor (brödsmula tills Skolplanscher finns)
    "gid://shopify/Collection/677473091930",  # canvastavlor
    "gid://shopify/Collection/677027905882",  # personliga-julklappar
    "gid://shopify/Collection/677027971418",  # fodelsedagspresent
    "gid://shopify/Collection/677027840346",  # mors-dag-present
    "gid://shopify/Collection/677001888090",  # fars-dag-present
]
LEAVE = ["gid://shopify/Collection/677027938650"]  # doppresent (följer med från Faktaplansch)
# Presenttillfällen: inflyttning, födelsedag, mors/fars dag, jul.
GIFT = ["gid://shopify/Metaobject/341704802650", "gid://shopify/Metaobject/341704900954", "gid://shopify/Metaobject/341704966490", "gid://shopify/Metaobject/481715945818"]
GENERIC_FAQ = ["gid://shopify/Metaobject/341704311130", "gid://shopify/Metaobject/481713619290", "gid://shopify/Metaobject/341704704346"]
# inflyttning ger den smarta kollektionen Inflyttningspresenter.
TAGS = ["fagelplansch", "faglar", "multi", "personalized", "print-on-demand", "natur", "plansch", "present", "inflyttning"]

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
