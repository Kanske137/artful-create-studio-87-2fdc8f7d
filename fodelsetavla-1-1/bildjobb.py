# Affischerna till produktbilderna (tryckrenderaren, 50x70)
import json
D="/home/claude/fodelse-nytt/bilder"
def k(name, date, time, w, l, **look): return dict(name=name, dateISO=date, time=time, weightG=w, lengthCm=l, look=look)
J=[]
def j(f, style, kids, **o): J.append(dict(file=f"{D}/{f}.jpg", style=style, kids=kids, **o))
C=dict(v="under",h="center")
alva=("Alva","2026-12-18","07:45",3480,51)
# 1 huvudbild
j("huvud","Linje – vit",[k(*alva,pose="sover")],place="Örebro")
# 2 stilar
j("s1","Akvarell – hudton",[k("Elis","2026-11-04","02:12",3210,50,pose="gosar",gaze="right",detail="mossa",detailColor="dimbla")],place="Uppsala")
j("s2","En linje – sand",[k("Ines","2026-10-05","11:30",2980,48,pose="sover")],place="Lund",placement=C)
j("s3","Akvarell – salvia",[k("Viggo","2026-08-21","05:18",3650,52,pose="sover",gaze="right",hair="kalufs")],place="Göteborg")
j("s4","Skiss – vit",[k("Saga","2026-03-12","04:12",3050,49,pose="stracker",hair="lockigt")],place="Umeå",placement=C)
j("s5","Natthimmel – linje",[k("Nils","2026-12-01","23:51",3420,51,pose="gosar")],place="Falun")
j("s6","Siluett – sand",[k("Maja","2026-07-14","09:06",3300,50,pose="sover",gaze="right",detail="rosett")],place="Malmö",placement=C)
# 3 tvillingar hand i hand
j("tvilling","Linje – sand",[k("Saga","2026-03-12","04:12",2650,47,pose="handihand",gaze="right"),k("Nils","2026-03-12","04:31",2810,48,pose="handihand",gaze="left",hair="lock")],place="Lund",placement=C)
# 4 ställningar och detaljer
j("p1","Akvarell – hudton",[k("Alva","2026-12-18","07:45",3480,51,pose="sover",detail="bjornmossa",detailColor="senap")],placement=C)
j("p2","Akvarell – hudton",[k("Noah","2026-09-02","14:20",3560,51,pose="gosar",gaze="right",hair="lockigt",wash="s4")],placement=C)
j("p3","Akvarell – hudton",[k("Ines","2026-10-05","11:30",2980,49,pose="inlindad",cloth="rosa",detail="ingen")],placement=C)
j("p4","Akvarell – hudton",[k("Leo","2026-06-23","21:08",3390,50,pose="stracker",gaze="right",detail="napp",detailColor="salvia",hair="tofs",wash="s2")],placement=C)
# 5 akvarell i ram, 6 liggande
j("akvarell","Akvarell – rosa",[k("Ella","2026-05-06","06:40",3270,50,pose="gosar",gaze="right")],place="Kalmar")
j("liggande","Linje – dimblå",[k("Viggo","2026-08-21","05:18",3650,52,pose="sover")],o="landscape",place="Göteborg")
json.dump(J, open("/home/claude/fodelse-nytt/bildjobb.json","w"), ensure_ascii=False)
