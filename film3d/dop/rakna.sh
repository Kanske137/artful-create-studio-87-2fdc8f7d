#!/bin/bash
# Räknar fram alla bilder till dopfilmen. Litet utkast: W=360 H=640 SPP=5 bash rakna.sh utkast    Full kvalitet: W=720 H=1280 SPP=10 bash rakna.sh bilder
cd /home/claude/film3d/dop; . ../venv/bin/activate; M=${1:-bilder}
for q in ${2:-b c d e f g}; do case $q in b|c|e) SCEN=$q python hem.py film $M;; d) python mobilen.py film $M;; f) python dopet.py film $M;; g) python barnrum.py film $M;; esac 2>&1 | grep --line-buffered -E "^bild|Error"; done; echo KLART
