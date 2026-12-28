#!/bin/bash
# Gör filmverktygen klara i en ny arbetsyta. Kör: bash setup.sh   (lägg till "realistisk" för den realistiska stilen)
set -e
H=$(cd "$(dirname "$0")" && pwd); mkdir -p /home/claude
for d in film3d insta; do [ -e /home/claude/$d ] || ln -s "$H/$d" /home/claude/$d; done
# typsnitt som skripten letar efter på fasta platser
P=/usr/share/fonts/truetype/google-fonts; I=/usr/share/fonts/opentype/inter
[ -f $P/Poppins-Bold.ttf ] || { mkdir -p $P; cp "$H"/typsnitt/poppins/* $P/; }
[ -f $I/Inter-Bold.otf ] || { mkdir -p $I; cp "$H"/typsnitt/inter/* $I/; }
cd "$H" && npm install --silent --no-audit --no-fund
for d in film3d/tavla film3d/b insta; do [ -e "$H/$d/node_modules" ] || ln -s "$H/node_modules" "$H/$d/node_modules"; done
[ -d "$H/film3d/venv" ] || python3 -m venv "$H/film3d/venv"
"$H/film3d/venv/bin/pip" install -q bpy==5.3.1 numpy scipy pillow soundfile
if [ "$1" = realistisk ]; then
  mkdir -p "$H/film3d/hamtat/mocap" /home/claude/makehumancommunity
  [ -d /home/claude/makehumancommunity/makehuman ] || GIT_LFS_SKIP_SMUDGE=1 git clone -q --depth 1 https://github.com/makehumancommunity/makehuman /home/claude/makehumancommunity/makehuman
  for f in 009/09_01 009/09_02 009/09_03 009/09_05 009/09_06; do curl -sSf -o "$H/film3d/hamtat/mocap/$(basename $f).bvh" https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/$f.bvh; done
fi
"$H/film3d/venv/bin/python" -c "import bpy; print('Blender', bpy.app.version_string, 'fungerar')"
node -e "require('$H/node_modules/@napi-rs/canvas'); console.log('Ritverktyget fungerar')"
echo "Klart. Läs README.md."
