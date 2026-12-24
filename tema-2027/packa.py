"""Plockar ut filer ur ett sparat theme_bash-resultat (raderna '@@@FIL sökväg')."""
import sys, json, os
p, out = sys.argv[1], sys.argv[2]
t = open(p, encoding="utf-8").read()
# JSON-delen innehåller stdout exakt
i = t.rindex('{"stdout"') if '{"stdout"' in t else -1
s = json.JSONDecoder().raw_decode(t[i:])[0]["stdout"]
parts = s.split("@@@FIL ")
if parts[0].strip(): print("ÖVRIGT:", parts[0][:3000])
for x in parts[1:]:
    n, _, b = x.partition("\n")
    f = os.path.join(out, n.strip()); os.makedirs(os.path.dirname(f), exist_ok=True)
    open(f, "w", encoding="utf-8").write(b[:-1] if b.endswith("\n") else b)
    print(n.strip(), len(b))
