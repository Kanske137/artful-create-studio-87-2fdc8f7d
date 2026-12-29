import sys
sys.path.insert(0,'/home/claude/blogg'); sys.path.insert(0,'/home/claude/kemi-shop')
import omslag as o
T='/tmp/seed-omslag-'
tavlor=[(T+'Liam-50x70-Periodiska-Laboratorium-portrait.jpg','vit',610,338),
        (T+'Oliver-50x70-Periodiska-Klassisk-portrait.jpg','vit',610,1582),
        (T+'Alice-50x70-Periodiska-Skolplansch-landscape.jpg','ek',640,960)]
o.scen('/home/claude/utat/namn/omslag-skriv-ditt-namn-med-grundamnen.jpg',tavlor,top=(233,238,240),bottom=(221,228,231))
