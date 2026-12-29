#!/bin/bash
# Räknar fram stjärnfilmen och sedan dopfilmen i full kvalitet. Kan startas om, färdiga bilder hoppas över.
export W=720 H=1280 SPP=10
bash /home/claude/film3d/stjarna/rakna.sh bilder "k d e" >> /home/claude/film3d/stjarna/full.log 2>&1
bash /home/claude/film3d/dop/rakna.sh bilder >> /home/claude/film3d/dop/full.log 2>&1
echo ALLTKLART >> /home/claude/film3d/dop/full.log
