import base64, io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
F=[('talgoxe','Talgoxe','Gul mage med svart slips'),('blames','Blåmes','Blå mössa och gul mage'),('pilfink','Pilfink','Brun mössa, svart prick på kinden'),('koltrast','Koltrast','Svart med gul näbb. Honan är brun.'),
('domherre','Domherre','Röd mage. Honans är gråbrun.'),('gulsparv','Gulsparv','Gult huvud och brun rygg'),('skata','Skata','Svart och vit, lång stjärt'),('gronfink','Grönfink','Grön med gul kant på vingen'),
('kaja','Kaja','Grå nacke och ljusa ögon'),('grasparv','Gråsparv','Grå mössa och svart haklapp'),('steglits','Steglits','Rött ansikte, gult på vingen'),('stjartmes','Stjärtmes','Vitt huvud, jättelång stjärt'),
('notvacka','Nötväcka','Klättrar nedåt med näbben först'),('rodhake','Rödhake','Orange ansikte och bröst'),('sidensvans','Sidensvans','Tofs på huvudet')]
def bild(i):
    im=Image.open(f'faglar/{i}.png'); b=im.getbbox(); im=im.crop((min(195,b[0]-6),140,max(1270,b[2]+6),842)); im.thumbnail((760,760),Image.LANCZOS); v=Image.new('RGB',im.size,'#ffffff'); v.paste(im,(0,0),im); o=io.BytesIO(); v.save(o,'JPEG',quality=90,subsampling=0); return base64.b64encode(o.getvalue()).decode()
rutor=''.join(f'<li><img src="data:image/jpeg;base64,{bild(i)}" alt=""><div class="n"><i></i><h2>{n}</h2></div><p>{t}</p><div class="s">Flest på en gång<span></span></div></li>' for i,n,t in F)
H=f'''<!doctype html><html lang="sv"><head><meta charset="utf-8"><title>Krysslista: fåglarna vid fågelbordet</title><style>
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
<h1>Vem är vid fågelbordet?</h1>
<p class="r">Kryssa när du har sett fågeln. Räkna hur många du ser på en gång och skriv siffran på raden. Ser du fler senare byter du till den större siffran.</p>
<div class="v"><span>Jag som räknar</span><span>Plats</span><span>Datum</span></div>
<ul>{rutor}<li class="egen"><div class="y">Kom det någon annan?<br>Rita den här.</div><div class="n"><i></i><b></b></div><p></p><div class="s">Flest på en gång<span></span></div></li></ul>
<div class="f"><p>Sista helgen i januari är det fågelräkning i hela landet, Vinterfåglar inpå knuten.<br>Skicka in dina siffror till BirdLife Sverige på <b>vinterfaglar.se</b>.</p><p class="l">arthena.se</p></div>
</body></html>'''
open('lista.html','w',encoding='utf-8').write(H)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_page(viewport={'width':794,'height':1123},device_scale_factor=2)
    pg.set_content(H); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400)
    print(pg.evaluate('''()=>{const u=document.querySelector('ul').getBoundingClientRect(),f=document.querySelector('.f').getBoundingClientRect();return {ulBottom:u.bottom,fTop:f.top,fBottom:f.bottom,h:document.documentElement.scrollHeight,over:[...document.querySelectorAll('li')].filter(l=>l.scrollHeight>l.clientHeight+1||l.scrollWidth>l.clientWidth+1).map(l=>l.innerText.slice(0,20))}}'''))
    pg.pdf(path='krysslista.pdf',format='A4',print_background=True,prefer_css_page_size=True); b.close()
