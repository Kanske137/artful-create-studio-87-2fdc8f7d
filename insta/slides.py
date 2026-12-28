# -*- coding: utf-8 -*-
"""Karusellernas bilder: samma uppmärkning blir både artboards och färdiga JPG-filer."""
import json, os
NATT='#1B2740'; LJUS='#FFF7EA'
SERIF="'Cormorant Garamond', Georgia, serif"; SANS="'Montserrat', 'Helvetica Neue', Arial, sans-serif"
PIL='<svg aria-hidden="true" width="{w}" height="{h}" viewBox="0 0 64 28" fill="none" stroke="{c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 14h58M48 3l12 11-12 11"></path></svg>'
def st(**k): return '; '.join(f"{a.replace('_','-')}: {b}" for a,b in k.items())
def rubrik(t, top=78, size=146, color=NATT, left=72, width=936, lh=0.93, tag='h1', italic=False, align='left', weight=600):
    return f'<{tag} style="{st(position="absolute", left=f"{left}px", top=f"{top}px", width=f"{width}px", margin="0", font_family=SERIF, font_variant_numeric="lining-nums", font_weight=weight, font_style="italic" if italic else "normal", font_size=f"{size}px", line_height=lh, letter_spacing="-0.01em", text_wrap="balance", color=color, text_align=align)}">{t}</{tag}>'
def text(t, top, size=38, color=NATT, left=72, width=936, weight=500, lh=1.35, align='left', ls='0', fam=SANS, italic=False):
    return f'<p style="{st(position="absolute", left=f"{left}px", top=f"{top}px", width=f"{width}px", margin="0", font_family=fam, font_variant_numeric="lining-nums", font_weight=weight, font_style="italic" if italic else "normal", font_size=f"{size}px", line_height=lh, letter_spacing=ls, color=color, text_align=align)}">{t}</p>'
def svep(t, top, color=NATT, size=38):
    return f'<p style="{st(position="absolute", left="72px", top=f"{top}px", margin="0", display="flex", align_items="center", gap="20px", font_family=SANS, font_weight=600, font_size=f"{size}px", line_height=1.3, color=color)}"><span>{t}</span>{PIL.format(w=64,h=28,c=color)}</p>'
def nere(t, color=NATT, size=36): return text(t, 1262, size, color, weight=600)
S=[]   # (fil, inlägg, titel, bakgrund, bakgrundsfärg, alt, [element])
def ny(fil, post, titel, bg, alt, *el): S.append(dict(fil=fil, post=post, titel=titel, bg=bg, alt=alt, el=list(el)))

# ---------------------------------------------------------------- 02 födelseblommor
ny('02-00','02','Omslag','02-omslag.jpg','En stor bukett med ros, vallmo, riddarsporre, tusensköna, aster, ringblomma, snödroppe och liljekonvalj mot rosa bakgrund.',
   rubrik('Vilken är din födelse&shy;blomma?', 74, 152), svep('Svep till din månad', 382))
MAN=[('Januari','Snödroppe','Står för hopp','#D3DFE6'),('Februari','Viol','Står för trohet','#E7E1F1'),('Mars','Påsklilja','Står för en ny början','#F6EBC6'),('April','Tusensköna','Står för oskuld','#E3ECDD'),
('Maj','Liljekonvalj','Står för lyckan som kommer tillbaka','#D6E7DA'),('Juni','Ros','Står för kärlek','#F7DDDC'),('Juli','Riddarsporre','Står för ett lätt sinne','#DCE6F3'),('Augusti','Vallmo','Står för tröst','#F8E2D4'),
('September','Aster','Står för tålamod','#E9E3F2'),('Oktober','Ringblomma','Blommar ända till frosten','#F9E6C4'),('November','Krysantemum','Står för vänskap','#F3DFD0'),('December','Järnek','Står för lycka i hemmet','#DDE8DE')]
for i,(m,b,s,_) in enumerate(MAN,1):
    ny(f'02-{i:02d}','02',m,f'02-{i:02d}.jpg',f'Ritad {b.lower()}, födelseblomman för {m.lower()}.',
       rubrik(m, 62, 156), text(b, 230, 68, fam=SERIF, italic=True, weight=600, lh=1.15), text(s, 322, 37))
ny('02-13','02','Alla i en bukett','02-13.jpg','Inramad tavla med en bukett av fem födelseblommor och texten Familjen Lind.',
   rubrik('Hela familjen i samma bukett', 74, 124), text('Skriv namn och månad, så ritas rätt blomma. arthena.se', 318, 33, width=936))

# ---------------------------------------------------------------- 04 landskap
ny('04-00','04','Omslag','04-0.jpg','Ritade landskapsblommor på rad: prästkrage, gullviva, blåklint, blåklocka, kungsängslilja, linnea och skogsstjärna.',
   rubrik('Ditt landskap har en blomma', 74, 156), svep('Vet du vilken?', 388))
et=json.load(open('art/04.json')); REG={'04-1':'Götaland','04-2':'Götaland','04-3':'Svealand','04-4':'Norrland','04-5':'Norrland'}
for k,(fil,namn) in enumerate(REG.items(),1):
    el=[rubrik(namn, 58, 128)]
    for e in et[fil]:
        b=min(e['bredd'],420); x=e['x']-b/2
        el.append(text(e['landskap'], round(e['y']+14), 33, left=round(x), width=round(b), weight=600, align='center', lh=1.2))
        el.append(text(e['blomma'], round(e['y']+53), 42, left=round(x), width=round(b), weight=600, align='center', lh=1.15, fam=SERIF, italic=True))
    ny(f'04-{k:02d}','04',namn+(' 2' if fil in('04-2','04-5') else ''),fil+'.jpg',f'{namn}: '+', '.join(f"{e['landskap']} {e['blomma'].lower()}" for e in et[fil])+'.',*el)
ny('04-06','04','Två landskap','04-6.jpg','Inramad tavla med prästkrage och blåklocka i kors och texten Anna och Erik, Skåne och Dalarna.',
   rubrik('Två landskap i samma bukett', 74, 124), text('Skåne och Dalarna, för Anna och Erik. arthena.se', 318, 33))

# ---------------------------------------------------------------- 08 molekyler
f8=json.load(open('art/08.json'))
ny('08-00','08','Omslag','08-0.jpg','Koffeinmolekylen ritad i vitt mot röd bakgrund.', rubrik('Vilken molekyl är du?', 74, 164, LJUS), svep('Svep och hitta dig själv', 408, LJUS))
MOL=[('Koffein','Finns i kaffe, te och cola','Pratar inte före första koppen.'),('Teobromin','Finns i kakao','Har alltid en chokladbit i väskan.'),('Kapsaicin','Ger chilin dess hetta','Säger att det inte är särskilt starkt.'),
('Melatonin','Kroppens signal om att det är natt','Somnar innan filmen har börjat.'),('Dopamin','Hjärnans signal för belöning','Har redan planerat nästa resa.'),('Oxytocin','Kallas ibland kramhormonet','Släpper aldrig först i en kram.')]
for i,(n,f,s) in enumerate(MOL,1):
    fo=f8[f'08-{i}']['formel']
    ny(f'08-{i:02d}','08',n,f'08-{i}.jpg',f'Strukturformeln för {n.lower()} ritad i vitt mot färgad bakgrund.',
       rubrik(n, 62, 156, LJUS), text(f, 226, 37, LJUS), text(fo, 276, 34, LJUS, weight=500), rubrik(s, 1010, 108, LJUS, lh=0.98, tag='p'))
ny('08-07','08','Vi har kemi','08-7.jpg','Inramad tavla med dopamin och serotonin bredvid varandra och rubriken Vi har kemi.',
   rubrik('Ni två på<br>samma tavla', 74, 128), text('Välj en molekyl var och skriv namnen under. arthena.se', 322, 33))

# ---------------------------------------------------------------- 09 hjärtat
q=json.load(open('art/09.json'))
def markor(e, fx, fy, r=33, fs=34, farg=NATT):
    return (f'<line x1="{fx}" y1="{fy}" x2="{e["x"]}" y2="{e["y"]}" stroke="{farg}" stroke-width="2.6"></line><circle cx="{e["x"]}" cy="{e["y"]}" r="7" fill="#FFFFFF" stroke="{farg}" stroke-width="2.6"></circle>'
            f'<circle cx="{fx}" cy="{fy}" r="{r}" fill="{farg}"></circle><text x="{fx}" y="{fy+fs*0.36:.0f}" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-weight="600" font-size="{fs}" fill="#FFFFFF">{e["nr"]}</text>')
ny('09-00','09','Omslag','09-0.jpg','Ett ritat hjärta med aorta, hålvener och kranskärl mot rosa bakgrund.', rubrik('Kan du hjärtats delar?', 74, 172))
def tavla(fil, pos, r, fs, label): 
    return f'<svg role="img" aria-label="{label}" width="1080" height="1350" viewBox="0 0 1080 1350" style="position: absolute; left: 0; top: 0">'+''.join(markor(e,*pos[e['nr']],r=r,fs=fs) for e in q[fil])+'</svg>'
P1={1:(905,430),2:(150,470),3:(930,610),4:(120,900),5:(880,1235),6:(955,1010),7:(150,1130),8:(720,1290)}
P1={1:(880,470),2:(165,470),3:(945,720),4:(110,870),5:(190,1235),6:(975,1040),7:(110,1055),8:(930,1255)}
ny('09-01','09','Frågorna','09-1.jpg','Hjärtat med åtta numrerade delar att namnge.', rubrik('Vad heter de här åtta?', 62, 112), text('Facit kommer på nästa bild', 184, 37), tavla('09-1',P1,36,36,'Åtta numrerade delar av hjärtat'))
def krymp(p):  # samma uppställning runt det mindre hjärtat
    k=3.25/4.75; return (round(540+(p[0]-540)*k), round(455+(p[1]-780)*k))
P2={n:krymp(p) for n,p in P1.items()}
fac=[tavla('09-2',P2,27,28,'Åtta numrerade delar av hjärtat')]
for i,e in enumerate(q['09-2']):
    kx=72 if i<4 else 580; ky=868+(i%4)*112
    fac.append(text(f'{e["nr"]}', ky, 60, left=kx, width=56, weight=600, fam=SERIF, lh=1.05)); fac.append(text(e['sv'], ky, 36, left=kx+58, width=440, weight=600, lh=1.2)); fac.append(text(e['la'], ky+43, 38, left=kx+58, width=440, weight=600, fam=SERIF, italic=True, lh=1.15))
ny('09-02','09','Facit','09-2.jpg','Facit: '+', '.join(f'{e["nr"]} {e["sv"].lower()} ({e["la"]})' for e in q['09-2'])+'.', rubrik('Facit', 44, 92), *fac)
ny('09-03','09','När tentan är klar','09-3.jpg','Inramad anatomisk plansch med hjärtat, namnet Anna Lindgren och orten Göteborg.', rubrik('Och när tentan är klar', 74, 128), text('Hjärtat med alla delar, och ditt namn under. arthena.se', 322, 33))

# ---------------------------------------------------------------- 11 fåglar
ny('11-00','11','Omslag','11-0.jpg','Fyra fåglar på två grenar mot gul bakgrund, två i färg och två som mörka siluetter.', rubrik('Fem vinterfåglar.<br>Hur många kan du?', 74, 120))
FAG=[('Domherre','Pyrrhula pyrrhula','Svart hätta och kraftig näbb. Hanen har rött bröst.','Honan har samma hätta men gråbrunt bröst.'),
('Blåmes','Cyanistes caeruleus','Blå hjässa och ett svart streck genom ögat.','Talgoxen är större och har svart huvud.'),
('Nötväcka','Sitta europaea','Klättrar nedför stammen med huvudet först.','Blågrå rygg och ett svart streck genom ögat.'),
('Stjärtmes','Aegithalos caudatus','Stjärten är längre än kroppen. Kommer i flock.','Liten och rund, som en boll med skaft.'),
('Sidensvans','Bombycilla garrulus','Har tofs på huvudet och äter rönnbär och äpplen.','Känns också igen på den gula stjärtspetsen.')]
for i,(n,la,led,sv) in enumerate(FAG,1):
    ny(f'11-{2*i-1:02d}','11',f'Fråga {i}',f'11-{i}-fraga.jpg',f'Siluett av en fågel på en gren. Ledtråd: {led}', text(f'{i} av 5', 70, 38, weight=600), rubrik(led, 128, 96, lh=1.0))
    ny(f'11-{2*i:02d}','11',f'Svar {i}',f'11-{i}-svar.jpg',f'Ritad {n.lower()} på en gren.', rubrik(n, 62, 168), text(la, 230, 56, fam=SERIF, italic=True, weight=600, lh=1.15), text(sv, 312, 37))
ny('11-11','11','Räkna själv','11-6.jpg','Inramad tavla med talgoxe, blåmes, domherre och rödhake och rubriken Fåglarna vid Lindgården.', rubrik('Räkna dina egna<br>29 januari–1 februari', 74, 104), text('Vinterfåglar inpå knuten, på vinterfaglar.se', 296, 36))

# ---------------------------------------------------------------- 12 tre sätt
siff=lambda n,x: f'<p style="{st(position="absolute", left=f"{x-45}px", top="1150px", width="90px", margin="0", font_family=SERIF, font_variant_numeric="lining-nums", font_weight=600, font_size="104px", line_height=1, color=NATT, text_align="center")}">{n}</p>'
ny('12-00','12','Omslag','12-0.jpg','Tre inramade tavlor på en hylla: en stjärnhimmel, två molekyler och två landskapsblommor.', rubrik('Hur började ni?', 78, 144), text('Tre sätt att minnas det. Vilken väljer du?', 250, 38), siff(1,193), siff(2,540), siff(3,887))
for i,(r,t) in enumerate([('1. Natten','Himlen över platsen, på rätt datum och klockslag.'),('2. Kemin','En molekyl var, med namnen under.'),('3. Rötterna','Blommorna från era landskap i samma bukett.')],1):
    alt=['Inramad stjärnhimmel med namnen Anna och Erik.','Inramad tavla med dopamin och serotonin och rubriken Vi har kemi.','Inramad tavla med prästkrage och blåklocka och namnen Anna och Erik.'][i-1]
    ny(f'12-{i:02d}','12',r,f'12-{i}.jpg',alt, rubrik(r, 74, 156), text(t, 244, 37))

if __name__=='__main__':
    os.makedirs('slides/html',exist_ok=True)
    for s in S:
        open(f"slides/html/{s['fil']}.html",'w').write(f'<!doctype html><html lang="sv"><meta charset="utf-8"><style>body{{margin:0}}</style><body><div style="position: relative; width: 1080px; height: 1350px; overflow: hidden"><img src="../../art/{s["bg"]}" style="position: absolute; left: 0; top: 0; width: 1080px; height: 1350px">'+'\n'.join(s['el'])+'</div></body></html>')
    json.dump(S,open('slides/slides.json','w'),ensure_ascii=False,indent=1); print(len(S),'bilder')
