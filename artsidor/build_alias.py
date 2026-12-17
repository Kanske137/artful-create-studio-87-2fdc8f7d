# Artsidor: payloads till Shopify.
#   python3 build_alias.py update <art-id> <produkt-gid>  -> upd-<art-id>.json  {"p":..., "media":[...]}
#   python3 build_alias.py tr <art-id> <produkt-gid> <intro-metafält-gid> -> tr-<art-id>.json (alla fem språk)
import json, sys, hashlib
from alias_content import SP, content, LANGS
BASE = "https://raw.githubusercontent.com/Kanske137/artful-create-studio-87-2fdc8f7d/product-images-fakta"
MANUAL = ["gid://shopify/Collection/677473124698", "gid://shopify/Collection/677473091930", "gid://shopify/Collection/677027905882",
          "gid://shopify/Collection/677027971418", "gid://shopify/Collection/677027938650"]
FAQ = ["gid://shopify/Metaobject/497952784730", "gid://shopify/Metaobject/497952817498", "gid://shopify/Metaobject/497952850266",
       "gid://shopify/Metaobject/497952883034", "gid://shopify/Metaobject/497952915802", "gid://shopify/Metaobject/341704311130",
       "gid://shopify/Metaobject/481713619290", "gid://shopify/Metaobject/341704704346"]
GIFT_STD = ["gid://shopify/Metaobject/341704900954", "gid://shopify/Metaobject/481715945818", "gid://shopify/Metaobject/494502904154", "gid://shopify/Metaobject/494502936922"]
GIFT_FISH = ["gid://shopify/Metaobject/341704900954", "gid://shopify/Metaobject/481715945818", "gid://shopify/Metaobject/341704966490"]
GTAG = {"mammal": "djur", "bird": "faglar", "fish": "fiskar", "insect": "insekter"}
FRAME = {"rav": "ek", "alg": "svart", "kattuggla": "ek", "radjur": "vit", "igelkott": "ek", "pafageloga": "vit", "gadda": "svart", "ekorre": "ek"}
FW = {"ek": "ekram", "svart": "svart ram", "vit": "vit ram"}
PT = {"sv": "Personlig poster", "en": "Personal poster", "da": "Personlig plakat", "fi": "Personoitu juliste", "de": "Personalisiertes Poster", "fr": "Affiche personnalisée"}


def sha(s):
    return hashlib.sha256(s.encode()).hexdigest()


def update(i, pid):
    sp = SP[i]; w = sp["sv"]; c = content(i, "sv")
    num = pid.rsplit("/", 1)[-1]
    slug = sp["slug"]
    off = w["subj"][0].lower() + w["subj"][1:]
    fr2 = "svart" if FRAME[i] != "svart" else "ek"
    imgs = [
        (f"{slug}-tavla-1-huvudbild.jpg", f"Tavla med {w['term']}: faktaplansch med {off} i {FW[FRAME[i]]} – personlig tavla med fakta"),
        (f"{slug}-tavla-2-favoritdjuret.jpg", f"Barntavlan Favoritdjuret med {off} i vit ram – tavla med {w['term']} till barnrummet"),
        (f"{slug}-tavla-3-skolplansch.jpg", f"Skolplansch med {off} i {FW[fr2]}"),
        (f"{slug}-tavla-4-naturlig-storlek.jpg", f"{w['subj']} i stilen Naturlig storlek med linjal och skala"),
        ("faktaplansch-2-stilar.jpg", "Faktaplanschens stilar: Faktaplansch, Skolplansch, Fältguide, Minimal, Naturlig storlek, Favoritdjuret, Linjeteckning och Herbarieark"),
        ("faktaplansch-3-arter.jpg", "Faktaplanscher med nio av de 40 arterna: rödräv, kattuggla, ekorre, blåmes, älg, vitsippa, citronfjäril, gädda och igelkott"),
    ]
    p = {
        "id": pid,
        "handle": f"{slug}-tavla",
        "title": c["title"],
        "descriptionHtml": c["body"],
        "seo": {"title": c["meta_title"], "description": c["meta_description"]},
        "tags": ["faktaplansch", "artsida", "multi", "personalized", "print-on-demand", "natur", GTAG[sp["grp"]], "present"],
        "templateSuffix": "personlig-karta",
        "collectionsToLeave": MANUAL,
        "metafields": [
            {"namespace": "seo", "key": "intro_short", "type": "single_line_text_field", "value": c["intro"]},
            {"namespace": "seo", "key": "primary_keyword", "type": "single_line_text_field", "value": f"{w['term']} tavla"},
            {"namespace": "seo", "key": "faq", "type": "list.metaobject_reference", "value": json.dumps(FAQ)},
            {"namespace": "marketing", "key": "gift_occasions", "type": "list.metaobject_reference", "value": json.dumps(GIFT_FISH if sp["grp"] == "fish" else GIFT_STD)},
            {"namespace": "custom", "key": "mpn", "type": "single_line_text_field", "value": f"ART-{num}"},
            {"namespace": "custom", "key": "species", "type": "single_line_text_field", "value": i},
            {"namespace": "custom", "key": "template_slug", "type": "single_line_text_field", "value": "faktaplansch"},
        ],
    }
    media = [{"originalSource": f"{BASE}/{f}", "alt": alt, "mediaContentType": "IMAGE"} for f, alt in imgs]
    return {"p": p, "media": media}


def translations(i, pid, intro_id):
    sv = content(i, "sv")
    out = []
    for l in LANGS[1:]:
        c = content(i, l)
        out.append({"r": pid, "t": [
            {"key": "title", "value": c["title"], "locale": l, "translatableContentDigest": sha(sv["title"])},
            {"key": "body_html", "value": c["body"], "locale": l, "translatableContentDigest": sha(sv["body"])},
            {"key": "product_type", "value": PT[l], "locale": l, "translatableContentDigest": sha(PT["sv"])},
            {"key": "meta_title", "value": c["meta_title"], "locale": l, "translatableContentDigest": sha(sv["meta_title"])},
            {"key": "meta_description", "value": c["meta_description"], "locale": l, "translatableContentDigest": sha(sv["meta_description"])},
        ]})
        out.append({"r": intro_id, "t": [{"key": "value", "value": c["intro"], "locale": l, "translatableContentDigest": sha(sv["intro"])}]})
    return out


if __name__ == "__main__":
    cmd, i = sys.argv[1], sys.argv[2]
    if cmd == "update":
        json.dump(update(i, sys.argv[3]), open(f"upd-{i}.json", "w"), ensure_ascii=False)
    elif cmd == "tr":
        json.dump(translations(i, sys.argv[3], sys.argv[4]), open(f"tr-{i}.json", "w"), ensure_ascii=False)
    elif cmd == "digests":
        sv = content(i, "sv")
        print({k: sha(sv[k]) for k in ["title", "body", "meta_title", "meta_description", "intro"]})
