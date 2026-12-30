#!/bin/bash
cd /home/claude/film3d/nyar; while ! grep -q KLART utkast-js.log; do sleep 2; done; W=360 H=640 SPP=6 bash rakna.sh utkast "r v b" > utkast-rvb.log 2>&1
