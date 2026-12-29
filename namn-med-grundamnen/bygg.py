# Bygger sidans innehåll (body.html) och en provsida (prov.html).
import sys, html, re, json
sys.path.insert(0,'/home/claude/utat/namn')
from text import *
KOM=[x.strip() for x in open('/home/claude/utat/namn/kommuner.txt',encoding='utf-8').read().split(',')]
KOMOK=[k for k in KOM if alla(k)]
OK=[n for n in TESTADE if alla(n)]
e=html.escape
def mini(namn):
    """Namnet i små rutor, med streckad ruta för en bokstav som blir över."""
    b=list(namn); n=len(b); best=[None]*(n+1); best[n]=(0,0,[])
    for i in range(n-1,-1,-1):
        val=[]
        if i+1<n and (b[i]+b[i+1]).lower() in S: r=best[i+2]; val.append((r[0],r[1]+1,[S[(b[i]+b[i+1]).lower()]]+r[2]))
        if b[i].lower() in S: r=best[i+1]; val.append((r[0],r[1]+1,[S[b[i].lower()]]+r[2]))
        else: r=best[i+1]; val.append((r[0]+1,r[1]+1,[b[i].lower()]+r[2]))
        best[i]=min(val,key=lambda v:(v[0],v[1]))
    over,_,rutor=best[0]
    ut=''.join(f'<span class="ng-mini ng-mini--tom">{e(x)}</span>' if isinstance(x,str) else f'<span class="ng-mini ng-{KAT[x["category"]]}">{x["symbol"]}</span>' for x in rutor)
    return over,ut
def topp(rubrik,namn):
    rader=[]
    for i,n in enumerate(namn,1):
        over,ut=mini(n)
        rader.append(f'<tr{"" if over else " class=\"ng-gar\""}><td>{i}</td><td>{e(n)}{"" if over else " <span aria-hidden=\"true\">✓</span><span class=\"ng-dolt\"> går att skriva</span>"}</td><td>{ut}</td></tr>')
    return f'<table><caption>{rubrik}</caption><tbody>{"".join(rader)}</tbody></table>'
def lista(namn): return '<div class="not-rte"><ul class="ng-namn">'+''.join(f'<li><a href="#namn-med-grundamnen" data-ng="{e(n)}">{e(n)}</a></li>' for n in namn)+'</ul></div>'
def ruta(sym):
    a=S[sym.lower()]
    return (f'<div class="ng__ruta ng-{KAT[a["category"]]}"><span class="ng__nr">{a["z"]}</span><span class="ng__te">{a["symbol"]}</span>'
            f'<span class="ng__na">{a["names"]["sv"].capitalize()}</span><span class="ng__ma">{massa(a).replace(".",",")}</span></div>')
css=open('verktyg.css',encoding='utf-8').read().strip()
js=open('verktyg.js',encoding='utf-8').read().replace('__AMNEN__',AMNEN)
# kommentarer och indrag bort
js=re.sub(r'^\s*//.*\n','',js,flags=re.M); js=re.sub(r'\s*/\*.*?\*/\s*',' ',js); js=re.sub(r'^\s+','',js,flags=re.M).strip()
css=css.replace('\n','')
PLANSCH='/products/periodiska-systemet-tavla'
BILD='https://cdn.shopify.com/s/files/1/0913/2356/4378/files/periodiska-systemet-tavla-3-stilar.jpg?v=1797501754'
verktyg=f'''<div class="ng not-rte" id="namn-med-grundamnen">
<form autocomplete="off"><label class="ng__label" for="ng-falt">Skriv ett namn eller ett ord</label>
<div class="ng__rad"><input class="ng__falt" id="ng-falt" name="ord" type="text" value="Namn" maxlength="30" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="ng__rensa" type="button" aria-label="Töm fältet" hidden>×</button></div></form>
<div class="ng__rutor"><div class="ng__ord">{ruta("Na")}{ruta("Mn")}</div></div>
<p class="ng__svar" aria-live="polite"><strong>Ja!</strong> Namn går att skriva med två grundämnen.</p>
<p class="ng__fakta">Natrium och mangan. 36 protoner, molmassa 77,9 g/mol.</p>
<div class="ng__knappar"><a class="ng__gor" href="{PLANSCH}" data-till="{PLANSCH}">Gör en tavla av ditt namn</a><button class="ng__annan" type="button" hidden>Annan stavning</button><button class="ng__dela" type="button" hidden>Dela</button></div>
</div>'''
KRC='https://www.krc.su.se/polopoly_fs/1.455157.1569247003!/menu/standard/file/Skriv%20ditt%20namn%20p%C3%A5%20kemiska.pdf'
assert len(OK)*4>=len(TESTADE) and len(TESTADE)>600 and len(KOMOK)==31 and len(KOM)==290
body=f'''<style>{css}</style>
<p>Går ditt namn att skriva med grundämnen? Skriv det i rutan så ser du svaret direkt. Själva ordet namn går faktiskt: natrium (Na) och mangan (Mn).</p>
{verktyg}
<h2>Topplistan 2025: fyra av tjugo namn går</h2>
<p>Bland de tio vanligaste flicknamnen och de tio vanligaste pojknamnen på barn födda 2025 går Alice, Alba, Liam och Oliver att skriva hela vägen. I de andra blir minst en bokstav över, och den har fått en streckad ruta.</p>
<div class="ng-toppar not-rte">{topp("Flicknamn",FLICKOR)}{topp("Pojknamn",POJKAR)}</div>
<p>Topplistan kommer från Skatteverket. Listan för 2026 publiceras i januari 2027.</p>
<h2>Namn som går att skriva med grundämnen</h2>
<p>Vi testade drygt 600 förnamn som är vanliga i Sverige, och vart fjärde går att skriva helt med kemiska tecken. Här är {len(VISAS)} av dem. Tryck på ett namn så visas det i rutorna.</p>
{lista(VISAS)}
<p>Ibland hänger det på stavningen. Erica, Monica, Rebecca och Veronica går, men inte Erika, Monika, Rebecka och Veronika. Ca är kalcium, medan Ka inte finns. Tyngst av alla namn vi testade är Ulrik, som börjar med uran och lawrencium. Lättast är Bo.</p>
<h2>Efternamn, orter och länder</h2>
<p>Heter du Eriksson, Persson, Fransson, Berg, Lind, Lindberg, Lundberg, Nyberg, Lundin eller Wallin går efternamnet också. Andersson, Johansson, Karlsson och Nilsson gör det inte.</p>
<p>Av Sveriges 290 kommuner går {len(KOMOK)} att skriva med grundämnen. Längst är Skinnskatteberg, som behöver tio.</p>
{lista(KOMOK)}
<p>Sverige går med svavel, vanadin, erbium, jod och germanium. Det gör Finland och Island också, men inte Norge och Danmark.</p>
<h2>Så fungerar det</h2>
<ul>
<li>Det finns 118 grundämnen, och varje grundämne har ett tecken med en eller två bokstäver.</li>
<li>Fjorton bokstäver är egna grundämnen: B, C, F, H, I, K, N, O, P, S, U, V, W och Y.</li>
<li>A, D, E, G, L, M, R, T, X och Z finns bara ihop med en annan bokstav, som i Al, Er och Ti.</li>
<li>J, Q, Å, Ä och Ö finns inte i något kemiskt tecken.</li>
<li>Första bokstaven är stor och den andra liten. Co är kobolt, men CO är kolmonoxid.</li>
</ul>
<h2>Tips till kemilektionen</h2>
<p>Låt klassen skriva sina namn med grundämnen och räkna ut molmassan genom att lägga ihop atommassorna. Den som har det tyngsta namnet vinner. Verktyget högst upp ger facit och räknar protonerna också. Upplägget finns som <a href="{KRC}" rel="noopener" target="_blank">färdig övning</a> hos Kemilärarnas resurscentrum vid Stockholms universitet.</p>
<ul>
<li>Vilka i klassen har ett namn som går hela vägen?</li>
<li>Går namnet att skriva på flera sätt, och vilket är tyngst?</li>
<li>Vilket är det längsta ordet ni kan skriva?</li>
<li>Går det att skriva en hel mening?</li>
</ul>
<h2>Gör en tavla av namnet</h2>
<p>På <a href="{PLANSCH}">Periodiska systemet med namn</a> skriver du namnet, så hittar editorn grundämnena åt dig. Välj hela systemet med namnet markerat, eller låt namnet ta hela platsen. En bokstav som saknas får en egen ruta i samma stil.</p>
<p><a href="{PLANSCH}"><img src="{BILD}" alt="Fyra stilar av tavlan med namnet i grundämnen: Atomer, Laboratorium, Skolplansch och Familjen" width="2000" height="2000" loading="lazy"></a></p>
<p>Är ni två? I <a href="/products/vi-har-kemi">Vi har kemi</a> blir paret en egen molekyl. Fler motiv i samma stil finns bland våra <a href="/collections/skolplanscher">skolplanscher</a>.</p>
<h2>Vanliga frågor</h2>
<h3>Vilka bokstäver finns inte i periodiska systemet?</h3>
<p>J och Q finns inte i något kemiskt tecken. Det gör inte Å, Ä och Ö heller.</p>
<h3>Kan samma namn skrivas på flera sätt?</h3>
<p>Ja, ibland. Nina blir antingen nickel och natrium eller kväve, jod och natrium. Nicolas går på fyra sätt.</p>
<h3>Hur räknar man ut molmassan för ett namn?</h3>
<p>Slå upp atommassan för varje grundämne och lägg ihop dem. Alice blir 26,98 + 126,90 + 140,12 = 294,00 g/mol. Radioaktiva ämnen som americium har ingen bestämd atommassa, så där används masstalet, 243.</p>
<script>{js}</script>'''
open('body.html','w',encoding='utf-8').write(body)
print(len(body),'tecken, varav skript',len(js),'stil',len(css)); ord_=re.sub(r'<style>.*?</style>|<script>.*?</script>','',body,flags=re.S); ord_=re.sub(r'<[^>]+>',' ',ord_); print(len(ord_.split()),'ord')
prov=f'''<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{{margin:0;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.6;color:#171717}}main{{max-width:913px;margin:0 auto;padding:20px 16px}}img{{max-width:100%;height:auto}}h2{{font-size:28px;line-height:1.2}}a{{color:inherit}}</style></head><body><main class="rte"><h1>Skriv ditt namn med grundämnen</h1>{body}</main></body></html>'''
open('prov.html','w',encoding='utf-8').write(prov)
