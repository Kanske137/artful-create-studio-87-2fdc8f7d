#!/bin/bash
# Bygger butikens tryckrenderare för födelsetavlan och barnmotiven till barn.cjs. Kräver huvudgrenen och /home/claude/bygg (npm install av dess package.json).
R=/home/claude/artful-create-studio-87-2fdc8f7d; cd /home/claude/film3d/dop
NODE_PATH=/home/claude/bygg/node_modules /home/claude/bygg/node_modules/.bin/esbuild entry.ts --bundle --platform=node --format=cjs --alias:@=$R/src --alias:mapbox-gl=./stub-mapbox.js --alias:@/lib/mapbox=./stub-mapbox.js --alias:@/lib/load-mapbox=./stub-mapbox.js --alias:@/integrations/supabase/client=./stub-supabase.js --alias:@supabase/supabase-js=./stub-supabase.js --loader:.png=dataurl --loader:.jpg=dataurl --loader:.svg=dataurl --loader:.css=empty --define:import.meta.env='{}' --outfile=barn.cjs --log-level=warning
