import hashlib, json, re
from content import *
t = json.load(open('/home/claude/trafik/titlar.json'))
man = {}
ks = lambda x: sorted(re.findall(r"\]\(([pc]:[a-z0-9-]+)\)", x['p1'] + x['p2'] + x['p3']))
for h, c in CAT.items():
    for l in ["sv"] + LOCALES:
        b = page(c[l], l); p = f"/home/claude/ss-wt/kategorier/ut/{h}.{l}.html"
        open(p, "w", encoding="utf-8").write(b)
        man[h + '.' + l] = "sha256:" + hashlib.sha256(b.encode()).hexdigest() + ":" + p
        assert ks(c[l]) == ks(c['sv']), (h, l)
        assert '](' not in b and '**' not in b
        if len(b) < 2000: print('KORT', h, l, len(b))
json.dump(man, open('ut/manifest.json', 'w'), indent=0)
for k, v in man.items():
    if k.endswith('.sv'): print(k, v)
