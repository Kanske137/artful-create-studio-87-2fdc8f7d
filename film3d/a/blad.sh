#!/bin/bash
# Figurblad för en maskot: bash blad.sh petra|goran   -> figur/<namn>-helkropp-0001.jpg och figur/<namn>-miner.jpg
cd /home/claude/film3d/a; . ../venv/bin/activate; export OM=1; v=$1; K=${K:-1}
W=$((1600*K/2)) H=$((1100*K/2)) SPP=${SPP:-10} python figurblad.py $v helkropp figur 2>&1 | grep -E "^bild|Error"
for i in 0 1 2 3; do MIN=$i W=$((900*K/2)) H=$((900*K/2)) SPP=${SPP:-10} python figurblad.py $v ansikte figur 2>&1 | grep -E "Error"; mv figur/$v-ansikte-0001.jpg figur/$v-min$i.jpg; done; python ark.py figur/$v-miner.jpg 2 figur/$v-min?.jpg
