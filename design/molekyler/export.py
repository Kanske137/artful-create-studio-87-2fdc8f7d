# Exporterar 2D-koordinater för molekylerna (RDKit, BSD) till TypeScript.
import json, math, sys
from rdkit import Chem
from rdkit.Chem import rdDepictor, Descriptors, rdMolDescriptors
rdDepictor.SetPreferCoordGen(True)

MOLS = [
  # id, svenska namn, SMILES
  ("koffein", "Koffein", "Cn1cnc2c1c(=O)n(C)c(=O)n2C"),
  ("teobromin", "Teobromin", "Cn1cnc2c1c(=O)[nH]c(=O)n2C"),
  ("dopamin", "Dopamin", "NCCc1ccc(O)c(O)c1"),
  ("serotonin", "Serotonin", "NCCc1c[nH]c2ccc(O)cc12"),
  ("oxytocin", "Oxytocin", "CCC(C)C1C(=O)NC(C(=O)NC(C(=O)NC(CSSCC(C(=O)NC(C(=O)N1)CC2=CC=C(C=C2)O)N)C(=O)N3CCCC3C(=O)NC(CC(C)C)C(=O)NCC(=O)N)CC(=O)N)CCC(=O)N"),
  ("adrenalin", "Adrenalin", "CNCC(O)c1ccc(O)c(O)c1"),
  ("noradrenalin", "Noradrenalin", "NCC(O)c1ccc(O)c(O)c1"),
  ("melatonin", "Melatonin", "CC(=O)NCCc1c[nH]c2ccc(OC)cc12"),
  ("fenyletylamin", "Fenyletylamin", "NCCc1ccccc1"),
  ("vanillin", "Vanillin", "COc1cc(C=O)ccc1O"),
  ("kapsaicin", "Kapsaicin", "COc1cc(CNC(=O)CCCC/C=C/C(C)C)ccc1O"),
  ("glukos", "Glukos", "OCC1OC(O)C(O)C(O)C1O"),
  ("sukros", "Sukros", "OCC1OC(OC2(CO)OC(CO)C(O)C2O)C(O)C(O)C1O"),
  ("vatten", "Vatten", "[H]O[H]"),
  ("kanelaldehyd", "Kanelaldehyd", "O=C/C=C/c1ccccc1"),
  ("mentol", "Mentol", "CC(C)C1CCC(C)CC1O"),
  ("limonen", "Limonen", "CC1=CCC(CC1)C(=C)C"),
  ("linalool", "Linalool", "CC(C)=CCCC(C)(O)C=C"),
  ("geraniol", "Geraniol", "CC(C)=CCC/C(C)=C/CO"),
  ("eugenol", "Eugenol", "COc1cc(CC=C)ccc1O"),
  ("askorbinsyra", "C-vitamin", "OCC(O)C1OC(=O)C(O)=C1O"),
  ("citronsyra", "Citronsyra", "OC(=O)CC(O)(CC(=O)O)C(=O)O"),
  ("teanin", "L-teanin", "CCNC(=O)CCC(N)C(=O)O"),
  ("piperin", "Piperin", "O=C(/C=C/C=C/c1ccc2OCOc2c1)N1CCCCC1"),
  ("gaba", "GABA", "NCCCC(=O)O"),
  ("tryptofan", "Tryptofan", "NC(Cc1c[nH]c2ccccc12)C(=O)O"),
]

def subscript_formula(mol):
    return rdMolDescriptors.CalcMolFormula(mol)

def export(mol, with_h=False):
    m = Chem.AddHs(mol) if with_h else Chem.Mol(mol)
    Chem.Kekulize(m, clearAromaticFlags=True)
    rdDepictor.Compute2DCoords(m)
    try:
        rdDepictor.StraightenDepiction(m)
    except Exception:
        pass
    conf = m.GetConformer()
    pts = [conf.GetAtomPosition(i) for i in range(m.GetNumAtoms())]
    # bindningslängd 1
    lens = [ (pts[b.GetBeginAtomIdx()] - pts[b.GetEndAtomIdx()]).Length() for b in m.GetBonds() ]
    L = sorted(lens)[len(lens)//2] if lens else 1.0
    cx = sum(p.x for p in pts)/len(pts); cy = sum(p.y for p in pts)/len(pts)
    # vrid så att molekylens längsta axel ligger vågrätt
    xs=[(p.x-cx)/L for p in pts]; ys=[-(p.y-cy)/L for p in pts]
    # huvudaxel via kovarians
    sxx=sum(x*x for x in xs); syy=sum(y*y for y in ys); sxy=sum(x*y for x,y in zip(xs,ys))
    ang=0.5*math.atan2(2*sxy, sxx-syy)
    # runda vinkeln till närmaste 30° så att bindningarna fortsatt ser raka ut
    step=math.pi/6
    ang=round(ang/step)*step
    ca,sa=math.cos(-ang),math.sin(-ang)
    X=[x*ca - y*sa for x,y in zip(xs,ys)]; Y=[x*sa + y*ca for x,y in zip(xs,ys)]
    ri = m.GetRingInfo()
    rings = [list(r) for r in ri.AtomRings()]
    atoms=[]
    for a in m.GetAtoms():
        i=a.GetIdx()
        atoms.append({"el": a.GetSymbol(), "x": round(X[i],3), "y": round(Y[i],3), "h": a.GetTotalNumHs() if not with_h else 0, "q": a.GetFormalCharge()})
    bonds=[]
    for b in m.GetBonds():
        i,j=b.GetBeginAtomIdx(), b.GetEndAtomIdx()
        order = int(b.GetBondTypeAsDouble())
        ring=None
        if order==2:
            cand=[r for r in rings if i in r and j in r]
            if cand:
                r=min(cand,key=len)
                ring=[round(sum(X[k] for k in r)/len(r),3), round(sum(Y[k] for k in r)/len(r),3)]
        e={"a":i,"b":j,"o":order}
        if ring: e["c"]=ring
        bonds.append(e)
    return {"atoms":atoms,"bonds":bonds}

out=[]
for mid, name, smi in MOLS:
    mol=Chem.MolFromSmiles(smi)
    assert mol is not None, mid
    formula=subscript_formula(mol)
    mw=Descriptors.MolWt(mol)
    rec={"id":mid,"name":name,"formula":formula,"mw":round(mw,2),"skeletal":export(mol)}
    if mol.GetNumHeavyAtoms() <= 16:
        rec["full"]=export(mol, with_h=True)
    out.append(rec)
    print(f"{mid:14s} {formula:14s} {mw:8.2f} atoms={mol.GetNumHeavyAtoms()}", file=sys.stderr)
json.dump(out, open(sys.argv[1],"w"), ensure_ascii=False)
