import hashlib, json, re
from content import page, rich, LOCALES
from gava_mors_fars import GAVA
from gava_faq import GFAQ
ALLA = ["sv"] + LOCALES
ut = "/home/claude/ss-wt/kategorier/ut"
strip = lambda b: re.sub(r"<[^>]+>|<!--.*?-->", " ", b)
man = {}
ks = lambda x: sorted(re.findall(r"\]\(([pc]:[a-z0-9-]+)\)", x['p1'] + x['p2'] + x['p3']))
for h, c in GAVA.items():
    for l in ALLA:
        b = page(c[l], l); p = f"{ut}/{h}.{l}.html"
        open(p, "w", encoding="utf-8").write(b)
        man[h + '.' + l] = "sha256:" + hashlib.sha256(b.encode()).hexdigest() + ":" + p
        assert ks(c[l]) == ks(c['sv']), (h, l, set(ks(c['sv'])) ^ set(ks(c[l])))
        assert '](' not in b and '**' not in b and 'elato' not in b
        n = len(strip(b).split())
        print(h, l, 'ord', n, 'seo', len(c[l]['seo']), 'meta', len(c[l]['meta']), '!!' if len(c[l]['seo']) > 60 or len(c[l]['meta']) > 160 else '')
for k, v in GFAQ.items():
    assert set(v) == set(ALLA), k
    for l in ALLA: assert len(v[l]) == 2 and v[l][0].endswith('?'), (k, l)
json.dump(man, open(f'{ut}/manifest_gavor.json', 'w'), indent=0)
json.dump({k: {l: [v[l][0], rich(v[l][1])] for l in v} for k, v in GFAQ.items()}, open(f'{ut}/faq_gavor.json', 'w'), ensure_ascii=False)
