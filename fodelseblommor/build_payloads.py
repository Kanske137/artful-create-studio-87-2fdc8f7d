# Bygger Shopify-anropen för Tavla med födelseblommor.
#   python3 build_payloads.py faq                       -> faq-create.q.txt/.json (fem nya FAQ-metaobjekt)
#   python3 build_payloads.py update <PID> <FAQ-id x5>  -> product-update.json (produkt + media)
import json, sys
from content import M, FAQ, rich

BASE = "https://raw.githubusercontent.com/Kanske137/artful-create-studio-87-2fdc8f7d/product-images-blommor"
IMAGES = [
    ("fodelseblommor-1-huvudbild.jpg", "Tavla med födelseblommor i ekram – familjens bukett med fem namn"),
    ("fodelseblommor-2-stilar.jpg", "Födelseblommornas åtta stilar: Buketten, Rad med namn, Kransen, En blomma, Vasen, Herbarium, Linjeteckning och Pressade blommor"),
    ("fodelseblommor-3-manader.jpg", "Födelseblommor månad för månad: snödroppe, viol, påsklilja, tusensköna, liljekonvalj, ros, riddarsporre, vallmo, aster, ringblomma, krysantemum och järnek"),
    ("fodelseblommor-4-vasen.jpg", "Mammas bukett – födelseblommor i vas i vit ram, present till mors dag"),
    ("fodelseblommor-5-kransen.jpg", "Krans med födelseblommor runt efternamnet i svart ram"),
    ("fodelseblommor-6-en-blomma.jpg", "En blomma – liljekonvalj för ett barn fött i maj, med namn, i vit ram"),
    ("fodelseblommor-7-pressade-blommor.jpg", "Pressade blommor med handskrivna lappar för fyra personer i ekram"),
    ("fodelseblommor-8-detalj.jpg", "Detalj av buketten med vallmo, ros, tusensköna, viol och liljekonvalj i akvarell och tusch"),
    ("fodelseblommor-stil-buketten.jpg", "Stilen Buketten"),
    ("fodelseblommor-stil-rad-med-namn.jpg", "Stilen Rad med namn"),
    ("fodelseblommor-stil-kransen.jpg", "Stilen Kransen"),
    ("fodelseblommor-stil-en-blomma.jpg", "Stilen En blomma"),
    ("fodelseblommor-stil-vasen.jpg", "Stilen Vasen"),
    ("fodelseblommor-stil-herbarium.jpg", "Stilen Herbarium"),
    ("fodelseblommor-stil-linjeteckning.jpg", "Stilen Linjeteckning"),
    ("fodelseblommor-stil-pressade-blommor.jpg", "Stilen Pressade blommor"),
]
COLLECTIONS = [
    "gid://shopify/Collection/677473124698",  # personliga-tavlor (brödsmula tills Skolplanscher finns)
    "gid://shopify/Collection/677473091930",  # canvastavlor
    "gid://shopify/Collection/677027905882",  # personliga-julklappar
    "gid://shopify/Collection/677027971418",  # fodelsedagspresent
    "gid://shopify/Collection/677027840346",  # mors-dag-present
    "gid://shopify/Collection/677025972570",  # karlekstavlor
]
GIFT = ["gid://shopify/Metaobject/341704966490", "gid://shopify/Metaobject/341704900954", "gid://shopify/Metaobject/481715945818", "gid://shopify/Metaobject/494502936922"]
GENERIC_FAQ = ["gid://shopify/Metaobject/341704311130", "gid://shopify/Metaobject/481713619290", "gid://shopify/Metaobject/341704704346"]
TAGS = ["fodelseblommor", "multi", "personalized", "print-on-demand", "natur", "blommor", "plansch", "present", "nyfodd"]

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
        "handle": "fodelseblommor",
        "title": c["title"],
        "descriptionHtml": c["body"],
        "seo": {"title": c["meta_title"], "description": c["meta_description"]},
        "tags": TAGS,
        "templateSuffix": "personlig-karta",
        "collectionsToJoin": COLLECTIONS,
        "metafields": [
            {"namespace": "custom", "key": "template_slug", "type": "single_line_text_field", "value": "fodelseblommor"},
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
