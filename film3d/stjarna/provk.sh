#!/bin/bash
# snabbprov av förgrunden på enfärgad natthimmel: bash provk.sh 27,82
cd /home/claude/film3d/stjarna; . ../venv/bin/activate; W=${W:-540} H=${H:-960} SPP=${SPP:-8} OM=1 timeout 118 python kvall.py $1 prov 2>&1 | grep -E "^bild|kyss|munh|Error|line [0-9]"
python3 -c "
from PIL import Image
b=[int(q) for q in '$1'.split(',')]; a=[Image.open(f'prov/k{f:04d}.png') for f in b]; w,h=a[0].size; o=Image.new('RGB',(w*len(a),h),(28,40,90)); [o.paste(q,(i*w,0),q) for i,q in enumerate(a)]; o.save('prov/k.jpg',quality=92)"
