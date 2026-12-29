import base64, io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()

IDS=['talgoxe','blames','pilfink','koltrast','domherre','gulsparv','skata','gronfink','kaja','grasparv','steglits','stjartmes','notvacka','rodhake','sidensvans']
SPR={
'sv':dict(h='Vem är vid fågelbordet?',doc='Krysslista: fåglarna vid fågelbordet',
 r='Kryssa när du har sett fågeln. Räkna hur många du ser på en gång och skriv siffran på raden. Ser du fler senare byter du till den större siffran.',
 v=('Jag som räknar','Plats','Datum'),s='Flest på en gång',y='Kom det någon annan?<br>Rita den här.',
 f='Sista helgen i januari är det fågelräkning i hela landet, Vinterfåglar inpå knuten.<br>Skicka in dina siffror till BirdLife Sverige på <b>vinterfaglar.se</b>.',
 n=[('Talgoxe','Gul mage med svart slips'),('Blåmes','Blå mössa och gul mage'),('Pilfink','Brun mössa, svart prick på kinden'),('Koltrast','Svart med gul näbb. Honan är brun.'),('Domherre','Röd mage. Honans är gråbrun.'),('Gulsparv','Gult huvud och brun rygg'),('Skata','Svart och vit, lång stjärt'),('Grönfink','Grön med gul kant på vingen'),('Kaja','Grå nacke och ljusa ögon'),('Gråsparv','Grå mössa och svart haklapp'),('Steglits','Rött ansikte, gult på vingen'),('Stjärtmes','Vitt huvud, jättelång stjärt'),('Nötväcka','Klättrar nedåt med näbben först'),('Rödhake','Orange ansikte och bröst'),('Sidensvans','Tofs på huvudet')]),
'da':dict(h='Hvem er ved foderbrættet?',doc='Afkrydsningsliste: fuglene ved foderbrættet',
 r='Sæt kryds, når du har set fuglen. Tæl, hvor mange du ser på én gang, og skriv tallet på linjen. Ser du flere senere, skriver du det højere tal i stedet.',
 v=('Navn','Sted','Dato'),s='Flest på én gang',y='Kom der en anden?<br>Tegn den her.',
 f='Skriv altid det højeste antal, du ser på samme tid.<br>Så bliver ingen fugl talt to gange.',
 n=[('Musvit','Gul bug med sort slips'),('Blåmejse','Blå hue og gul bug'),('Skovspurv','Brun isse, sort plet på kinden'),('Solsort','Sort med gult næb. Hunnen er brun.'),('Dompap','Rød bug. Hunnens er gråbrun.'),('Gulspurv','Gult hoved og brun ryg'),('Husskade','Sort og hvid, lang hale'),('Grønirisk','Grøn med gul kant på vingen'),('Allike','Grå nakke og lyse øjne'),('Gråspurv','Grå isse og sort hagesmæk'),('Stillits','Rødt ansigt, gult på vingen'),('Halemejse','Lille og rund, kæmpelang hale'),('Spætmejse','Klatrer nedad med næbbet først'),('Rødhals','Orange ansigt og bryst'),('Silkehale','Fjertop på hovedet')]),
'fi':dict(h='Kuka käy lintulaudalla?',doc='Rastituslista: lintulaudan linnut',
 r='Rastita, kun olet nähnyt linnun. Laske, montako näet yhtä aikaa, ja kirjoita luku viivalle. Jos näet myöhemmin enemmän, vaihda tilalle suurempi luku.',
 v=('Laskija','Paikka','Päivä'),s='Eniten yhtä aikaa',y='Tuliko joku muu?<br>Piirrä se tähän.',
 f='Pihabongaus järjestetään tammikuun viimeisenä viikonloppuna.<br>Ilmoita lintusi osoitteessa <b>pihabongaus.fi</b>.',
 n=[('Talitiainen','Keltainen vatsa ja musta solmio'),('Sinitiainen','Sininen lakki ja keltainen vatsa'),('Pikkuvarpunen','Ruskea lakki, musta täplä poskessa'),('Mustarastas','Musta, nokka keltainen. Naaras on ruskea.'),('Punatulkku','Punainen vatsa, naaraalla harmaanruskea'),('Keltasirkku','Keltainen pää ja ruskea selkä'),('Harakka','Mustavalkoinen, pitkä pyrstö'),('Viherpeippo','Vihreä, siivessä keltainen reuna'),('Naakka','Harmaa niska ja vaaleat silmät'),('Varpunen','Harmaa lakki ja musta leukalappu'),('Tikli','Punaiset kasvot, siivessä keltaista'),('Pyrstötiainen','Valkoinen pää, valtavan pitkä pyrstö'),('Pähkinänakkeli','Kiipeää alaspäin nokka edellä'),('Punarinta','Oranssi naama ja rinta'),('Tilhi','Töyhtö päässä')]),
}
L=sys.argv[1] if len(sys.argv)>1 else 'sv'; t=SPR[L]; F=[(i,)+x for i,x in zip(IDS,t['n'])]; NAMN={'sv':'krysslista-faglar-vid-fagelbordet','da':'afkrydsningsliste-fugle-ved-foderbraettet','fi':'rastituslista-lintulaudan-linnut'}[L]
def bild(i):
    im=Image.open(f'faglar/{i}.png'); b=im.getbbox(); im=im.crop((min(195,b[0]-6),140,max(1270,b[2]+6),842)); im.thumbnail((760,760),Image.LANCZOS); v=Image.new('RGB',im.size,'#ffffff'); v.paste(im,(0,0),im); o=io.BytesIO(); v.save(o,'JPEG',quality=90,subsampling=0); return base64.b64encode(o.getvalue()).decode()
rutor=''.join(f'<li><img src="data:image/jpeg;base64,{bild(i)}" alt=""><div class="n"><i></i><h2>{n}</h2></div><p>{p}</p><div class="s">{t['s']}<span></span></div></li>' for i,n,p in F)
H=f'''<!doctype html><html lang="{L}"><head><meta charset="utf-8"><title>{t['doc']}</title><style>
@font-face{{font-family:CG;src:url(data:font/ttf;base64,{b64('/home/claude/insta/typsnitt/cg-600.ttf')});font-weight:600}}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{width:210mm;height:297mm}}body{{background:#fff;color:#1b2740;font-family:Montserrat,sans-serif;font-weight:500;position:relative;padding:11mm 12mm 0;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
h1{{font:600 37pt/1 CG,serif;letter-spacing:-.01em}}
.r{{font-size:10pt;line-height:1.45;margin-top:2.6mm;max-width:150mm}}
.v{{display:flex;gap:7mm;margin-top:4.6mm;font-size:9pt;font-weight:600}}.v span{{flex:1;display:flex;align-items:flex-end;gap:2mm}}.v span::after{{content:"";flex:1;border-bottom:.3mm solid #1b2740}}.v span:nth-child(3){{flex:.7}}
ul{{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin-top:5mm;border-top:.3mm solid #b9c0cd;border-left:.3mm solid #b9c0cd}}
li{{height:56.2mm;border-right:.3mm solid #b9c0cd;border-bottom:.3mm solid #b9c0cd;padding:2.2mm 2.6mm 2mm;display:flex;flex-direction:column}}
li img{{width:100%;height:28mm;object-fit:contain;object-position:50% 100%}}
.n{{display:flex;align-items:center;gap:1.8mm;margin-top:1.5mm}}.n i{{width:4.2mm;height:4.2mm;border:.4mm solid #1b2740;border-radius:.6mm;flex:none}}h2{{font:600 15.5pt/1 CG,serif}}
li p{{font-size:7.6pt;line-height:1.3;margin-top:1.1mm;color:#3a4560;min-height:7mm}}
.s{{margin-top:auto;font-size:7.6pt;font-weight:600;display:flex;align-items:flex-end;gap:1.5mm}}.s span{{flex:1;border-bottom:.3mm solid #1b2740;height:4.6mm}}
.egen .y{{flex:none;height:28mm;border:.35mm dashed #8c96aa;border-radius:1.5mm;display:grid;place-items:center;font-size:8.6pt;color:#54607a;text-align:center;line-height:1.35}}.egen .n b{{flex:1;border-bottom:.3mm solid #1b2740;height:4.6mm}}
.f{{position:absolute;left:12mm;right:12mm;bottom:8.5mm;display:flex;justify-content:space-between;align-items:flex-end;gap:10mm;font-size:8.4pt;line-height:1.45}}.f b{{font-weight:600}}.f .l{{font:600 14pt/1 CG,serif;white-space:nowrap}}
</style></head><body>
<h1>{t['h']}</h1>
<p class="r">{t['r']}</p>
<div class="v"><span>{t['v'][0]}</span><span>{t['v'][1]}</span><span>{t['v'][2]}</span></div>
<ul>{rutor}<li class="egen"><div class="y">{t['y']}</div><div class="n"><i></i><b></b></div><p></p><div class="s">{t['s']}<span></span></div></li></ul>
<div class="f"><p>{t['f']}</p><p class="l">arthena.se</p></div>
</body></html>'''
open(f'lista-{L}.html','w',encoding='utf-8').write(H)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_page(viewport={'width':794,'height':1123},device_scale_factor=2)
    pg.set_content(H); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400)
    print(pg.evaluate('''()=>{const u=document.querySelector('ul').getBoundingClientRect(),f=document.querySelector('.f').getBoundingClientRect();return {ulBottom:u.bottom,fTop:f.top,fBottom:f.bottom,h:document.documentElement.scrollHeight,over:[...document.querySelectorAll('li')].filter(l=>l.scrollHeight>l.clientHeight+1||l.scrollWidth>l.clientWidth+1).map(l=>l.innerText.slice(0,20))}}'''))
    pg.pdf(path=f'ut/{NAMN}.pdf',format='A4',print_background=True,prefer_css_page_size=True); b.close()
