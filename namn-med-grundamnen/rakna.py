import json,re
E=json.load(open('/home/claude/utat/namn/amnen.json')); S={e['symbol'].lower():e for e in E}
def alla(n):
    n=re.sub(r'[\s\-]','',n.lower()); out=[]
    def f(i,a):
        if i==len(n): out.append(a); return
        for k in (2,1):
            t=n[i:i+k]
            if len(t)==k and t in S: f(i+k,a+[S[t]['symbol']])
    f(0,[]); out.sort(key=len); return out
def vikt(a): return sum((S[x.lower()].get('massNumber') or S[x.lower()]['weight']) for x in a)
