#!/bin/bash
# Klipper ihop filmen med text och ljud och gör filen lagom stor. bash bygg-film.sh <mapp> <ut.mp4> [Mbit/s]
cd /home/claude/film3d/stjarna; M=$1; BILD=$M UT=$M-tyst.mp4 node ../satt.cjs plan.cjs 2>&1 | grep -v "this sandbox"; python3 ljud.py $M-tyst.mp4 $M.mp4; ffmpeg -y -loglevel error -i $M.mp4 -c:v libx264 -preset medium -b:v ${3:-5}M -maxrate 14M -bufsize 24M -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a copy -movflags +faststart "$2" 2>&1 | grep -v sandbox; ffprobe -v error -show_entries format=duration,size -of compact "$2"
