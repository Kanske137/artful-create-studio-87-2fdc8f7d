# Bilden till guiden: listan i bruk på ett bord, med kryss, siffror och en penna.
import base64
from playwright.sync_api import sync_playwright
NAMN={'sv':'krysslista-faglar-vid-fagelbordet','da':'afkrydsningsliste-fugle-ved-foderbraettet','fi':'rastituslista-lintulaudan-linnut'}
ORT={'sv':('Elsa','Köket','29/1'),'da':('Ida','Køkkenet','29/1'),'fi':('Aino','Keittiö','30.1.')}
MARK='''([namn,ort,dag])=>{const m={0:6,1:4,2:9,3:1,4:2,6:2};const li=[...document.querySelectorAll('li')];
for(const k in m){const l=li[k],b=l.querySelector('.n i');b.style.position='relative';b.innerHTML='<svg viewBox="0 0 30 30" style="position:absolute;left:-1mm;top:-2.4mm;width:7.4mm;height:7.4mm;overflow:visible"><path d="M6 17 C8 19 11 23 12 25 C15 17 20 9 27 3" fill="none" stroke="#3a4a78" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const s=l.querySelector('.s span');s.style.position='relative';s.innerHTML='<b style="position:absolute;left:2.4mm;bottom:-1.1mm;font:700 21pt/1 Caveat;color:#3a4a78">'+m[k]+'</b>'}
const v=document.querySelectorAll('.v span');[namn,ort,dag].forEach((t,i)=>{v[i].style.position='relative';const b=document.createElement('b');b.textContent=t;b.style.cssText='position:absolute;bottom:-1.2mm;font:700 19pt/1 Caveat;color:#3a4a78;left:'+(v[i].firstChild? (()=>{const r=document.createRange();r.selectNodeContents(v[i].firstChild);return r.getBoundingClientRect().width+14})():40)+'px';v[i].appendChild(b)})}'''
PENNA='''<svg viewBox="0 0 640 60" style="position:absolute;left:972px;top:1118px;width:640px;height:60px;transform:rotate(38deg);transform-origin:0 50%;filter:drop-shadow(-9px 12px 8px rgba(60,40,20,.26))"><path d="M0 30 L62 8 L62 52 Z" fill="#ecd3ae"/><path d="M0 30 L22 22.2 L22 37.8 Z" fill="#33415f"/><path d="M62 8 L548 8 L548 23 L56 23 Z" fill="#e2664d"/><path d="M56 22 L548 22 L548 38 L56 38 Z" fill="#c5432d"/><path d="M56 37 L548 37 L548 52 L62 52 Z" fill="#a83725"/><rect x="548" y="7" width="34" height="46" fill="#c9ccd2"/><rect x="556" y="7" width="4" height="46" fill="#a4a9b3"/><rect x="568" y="7" width="4" height="46" fill="#a4a9b3"/><rect x="582" y="8" width="44" height="44" rx="10" fill="#efb3a6"/></svg>'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for L in NAMN:
        pg=b.new_page(viewport={'width':794,'height':1123},device_scale_factor=2); pg.set_content(open(f'lista-{L}.html',encoding='utf-8').read()); pg.evaluate('Promise.all([document.fonts.load("700 20pt Caveat","Elsa29/1"),document.fonts.ready])'); pg.evaluate(MARK,list(ORT[L])); pg.wait_for_timeout(300)
        ark=base64.b64encode(pg.screenshot(type='png')).decode(); pg.close()
        pg=b.new_page(viewport={'width':1200,'height':1500},device_scale_factor=1)
        pg.set_content(f'''<!doctype html><body style="margin:0;width:1200px;height:1500px;overflow:hidden;position:relative;background:radial-gradient(120% 90% at 30% 15%,#f3e6d3 0%,#ead8bf 60%,#dfc8a9 100%)"><img src="data:image/png;base64,{ark}" style="position:absolute;left:118px;top:70px;width:946px;transform:rotate(-1.6deg);box-shadow:0 2px 4px rgba(70,45,20,.18),0 26px 46px rgba(70,45,20,.26)">{PENNA}</body>'''); pg.wait_for_timeout(500)
        pg.screenshot(path=f'ut/{NAMN[L]}.jpg',type='jpeg',quality=88); pg.close()
    b.close()
