# Die Namen der Knöpfe und Menüs, die in den Anleitungen vorkommen, aus den Texten der App holen und als Auszug ablegen (ui_anleitung.json).
#   python3 woerter.py                      Texte aus ../bausteine/texte/oberflaeche (eine Datei je Sprache)
#   python3 woerter.py /pfad/alle.json      Texte aus einer Datei {Sprache: {deutsch: übersetzt}}
import glob, html, json, os, re, sys
ROOT = os.path.dirname(os.path.abspath(__file__)); Q = sys.argv[1] if len(sys.argv) > 1 else ROOT + '/../bausteine/texte/oberflaeche'
if os.path.isdir(Q): d = {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in glob.glob(Q + '/[a-z]*.json')}
else: j = json.load(open(Q, encoding='utf-8')); d = j.get('d', j)
W = set()
for f in glob.glob(ROOT + '/??.py') + glob.glob(ROOT + '/zus*.py'):
    s = open(f, encoding='utf-8').read()
    for a, b, c in re.findall(r'\[\[(.+?)\]\]|\[\((.+?)\)\]|\{\{(.+?)\}\}', s):
        for x in (c.split(' › ') if c else [a or b]): W.add(html.unescape(x).replace("\\'", "'"))
alt = ROOT + '/ui_anleitung.json'; k = {}
if os.path.exists(alt): k = json.load(open(alt, encoding='utf-8')); k = k.get('d', k); W |= {x for l in k.values() for x in l}
# Was in der App nur mit einer Zahl dahinter vorkommt («Ausgewählte buchen (3)»), bleibt aus dem bisherigen Auszug
aus = {l: {w: d[l].get(w) or k.get(l, {}).get(w) for w in sorted(W) if d[l].get(w) or k.get(l, {}).get(w)} for l in d}
json.dump({'d': aus}, open(alt, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
print(len(aus), 'Sprachen,', sorted({len(x) for x in aus.values()}), 'Namen')
