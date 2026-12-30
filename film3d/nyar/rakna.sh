#!/bin/bash
# Räknar fram 3D-bilderna till nyårsfilmen. Litet utkast: W=360 H=640 SPP=6 bash rakna.sh utkast    Full kvalitet: W=720 H=1280 SPP=10 bash rakna.sh bilder
cd /home/claude/film3d/nyar; . ../venv/bin/activate; M=${1:-bilder}
for q in ${2:-r v b j s}; do case $q in r|b) SCEN=$q python soffa.py film $M;; v) python vy.py film $M;; j) python jakt.py film $M;; s) python skylt.py film $M;; esac 2>&1 | grep --line-buffered -E "^bild|Error"; done; echo KLART
