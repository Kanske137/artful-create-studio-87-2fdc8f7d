# Fasta priser i DK/FI/DE/FR för Faktaplanschens varianter (samma som övriga sortimentet).
# variants.txt: "<variant-id>\t<titel>" per rad. Priser per varianttitel i kemi-shop/prices.tsv.
import json, os
os.chdir("/home/claude/blommor-shop")
LISTS = [("DKK", "gid://shopify/PriceList/31981502810", 1, "DKK"), ("EUR_FI", "gid://shopify/PriceList/31981535578", 2, "EUR"),
         ("EUR_DE", "gid://shopify/PriceList/32003031386", 3, "EUR"), ("EUR_FR", "gid://shopify/PriceList/32003064154", 4, "EUR")]
prices = {}
for line in open("/home/claude/kemi-shop/prices.tsv", encoding="utf-8"):
    cols = line.rstrip("\n").split("\t")
    prices[cols[0]] = cols
variants = [l.rstrip("\n").split("\t") for l in open("variants.txt", encoding="utf-8") if l.strip()]
for name, pl, col, cur in LISTS:
    out = [{"variantId": f"gid://shopify/ProductVariant/{vid}", "price": {"amount": prices[title][col], "currencyCode": cur}} for vid, title in variants]
    json.dump({"priceListId": pl, "prices": out}, open(f"pl-{name}.json", "w"), ensure_ascii=False)
    print(name, len(out))
