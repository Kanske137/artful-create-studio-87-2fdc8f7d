#!/bin/bash
# Räknar fram alla bilder. Exempel: W=270 H=480 SPP=5 bash rakna.sh utkast    eller    W=720 H=1280 SPP=10 bash rakna.sh bilder
cd /home/claude/film3d/a; . ../venv/bin/activate; M=${1:-bilder}
for q in ${2:-verklighet mal lopp hemma}; do python $q.py film $M 2>&1 | grep -E "^bild|Error" ; done; echo KLART
