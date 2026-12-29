#!/bin/bash
# Räknar fram 3D-bilderna till stjärnfilmen. Litet utkast: W=360 H=640 SPP=6 bash rakna.sh utkast    Full kvalitet: W=720 H=1280 SPP=10 bash rakna.sh bilder
cd /home/claude/film3d/stjarna; . ../venv/bin/activate; M=${1:-bilder}
for q in ${2:-k d e}; do case $q in k) python kvall.py film $M;; d|e) SCEN=$q python hemma.py film $M;; esac 2>&1 | grep --line-buffered -E "^bild|Error"; done; echo KLART
