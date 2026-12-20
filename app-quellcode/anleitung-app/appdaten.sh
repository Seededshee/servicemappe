#!/bin/bash
# Daten für die App: PDF ohne Bilder (verdichtet), Lage der Bilder, Bilder einmal
cd "$(dirname "$0")"; rm -rf app; mkdir -p app/img
for f in ANLT_*.pdf; do qpdf --object-streams=generate --recompress-flate --compression-level=9 "$f" "app/$f"; done
cp ANLT_*.json app/
python3 - <<'PY'
import json,glob,shutil
n=set()
for f in glob.glob('app/ANLT_*.json'): n|={x['n'] for x in json.load(open(f))}
for x in sorted(n): shutil.copy('img/'+x,'app/img/'+x)
print('Bilder',len(n),sorted(n))
PY
du -sb app app/img | cat
