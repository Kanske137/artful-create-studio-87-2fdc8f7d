R=/home/claude/artful-create-studio-87-2fdc8f7d
cd /home/claude/insta && $R/node_modules/.bin/esbuild src/entry.ts --bundle --platform=node --format=cjs --alias:@=$R/src --loader:.png=dataurl --loader:.jpg=dataurl --loader:.svg=dataurl --define:import.meta.env='{}' --outfile=lib.cjs --log-level=warning
