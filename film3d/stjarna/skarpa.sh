#!/bin/bash
# lägger tavlan i full skärpa: bash skarpa.sh <in> <ut>. Resten av bilderna kopieras orörda.
cd /home/claude/film3d/stjarna; mkdir -p $2; for q in d e; do python3 skarp.py $1 $2 $q & done; wait; echo KLART
