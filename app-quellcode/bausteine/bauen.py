#!/usr/bin/env python3
# Setzt die App aus den Bausteinen zusammen: python3 app-quellcode/bausteine/bauen.py
# Ergebnis: app-quellcode/www/index.html (eine einzige Datei, alles eingebettet). Braucht nur Python 3.8 oder neuer.
#
# gerippe.html ist das Grundgerüst. Darin stehen Marken, an deren Stelle eine Datei kommt:
#   ⟦text PFAD⟧       Datei unverändert einsetzen (HTML, CSS, JavaScript); darf selbst wieder Marken enthalten
#   ⟦b64 PFAD⟧        Datei als Base64 einsetzen (Bilder, PDF)
#   ⟦z64 PFAD⟧        Datei gepackt als Base64 einsetzen (Schriften; die App entpackt sie beim Gebrauch)
#   ⟦jstext PFAD⟧     Datei als JavaScript-Text einsetzen (Messenger, sync.php)
#   ⟦gepackt ORDNER⟧  Oberflächentexte: je Sprache eine Datei «deutscher Text → Übersetzung», gepackt
#   ⟦sprachen ORDNER⟧ Texte der Kundendokumente: je Sprache eine Datei
#   ⟦saetze DATEI⟧    Sätze, die das Programm aus Stücken zusammensetzt (für die Übersetzung). Die Liste entsteht hier
#                     aus dem Programm selbst, wenn Node installiert ist; sonst gilt die gespeicherte.
import base64, json, os, re, shutil, subprocess, sys, tempfile, zlib
HIER = os.path.dirname(os.path.abspath(__file__))
MARKE = re.compile('⟦(text|b64|z64|jstext|gepackt|sprachen) ([^⟧]+)⟧')

def packen(b):
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    return base64.b64encode(c.compress(b) + c.flush()).decode()

def lies(pfad, art='rb'):
    p = os.path.normpath(os.path.join(HIER, pfad))
    if art == 'rb':
        with open(p, 'rb') as f: return f.read()
    with open(p, encoding='utf-8', newline='') as f: return f.read()

def einsetzen(art, pfad):
    if art == 'text': return aufloesen(lies(pfad, 't'))
    if art == 'b64': return base64.b64encode(lies(pfad)).decode()
    if art == 'z64': return packen(lies(pfad))
    if art == 'jstext': return json.dumps(lies(pfad, 't'), ensure_ascii=False).replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
    S = json.loads(lies(pfad + '/_reihenfolge.json', 't'))
    W = {l: json.loads(lies('%s/%s.json' % (pfad, l), 't')) for l in S}
    if art == 'sprachen': return json.dumps(W, ensure_ascii=False)
    K = sorted(set().union(*W.values()))
    z = lambda x: packen(json.dumps(x, ensure_ascii=False, separators=(',', ':')).encode())
    return json.dumps({'k': z(K), 'v': {l: z([W[l].get(k) for k in K]) for l in S}})

def aufloesen(t):
    return MARKE.sub(lambda m: einsetzen(m.group(1), m.group(2)), t)

def saetze(app):
    m = re.search('⟦saetze ([^⟧]+)⟧', app); datei = os.path.join(HIER, m.group(1)); alt = json.loads(lies(m.group(1), 't')); neu = None
    if shutil.which('node'):
        a = app.rindex('<script>', 0, m.start()) + 8; p = tempfile.mkdtemp()
        with open(p + '/programm.js', 'w', encoding='utf-8', newline='') as f: f.write((app[a:m.start()] + '[]' + app[m.end():app.index('</script>', m.end())]))
        r = subprocess.run(['node', '--max-old-space-size=6000', '--stack-size=4000', os.path.join(HIER, 'werkzeug', 'saetze.js'), p + '/programm.js', p + '/saetze.json'], capture_output=True, encoding='utf-8', errors='replace')
        if r.returncode == 0: neu = json.load(open(p + '/saetze.json', encoding='utf-8'))
        else: print('Hinweis: Die Liste der Sätze bleibt, wie sie ist (%s)' % r.stderr.strip()[-200:])
        shutil.rmtree(p, ignore_errors=True)
    if neu and neu != alt:
        with open(datei, 'w', encoding='utf-8', newline='') as f: f.write(json.dumps(neu, ensure_ascii=False, indent=0) + '\n')
        print('Sätze: %d (vorher %d), Liste erneuert' % (len(neu), len(alt)))
    return app[:m.start()] + json.dumps(neu or alt, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + app[m.end():]

if __name__ == '__main__':
    ziel = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, '..', 'www', 'index.html')
    app = saetze(aufloesen(lies('gerippe.html', 't')))
    os.makedirs(os.path.dirname(os.path.abspath(ziel)), exist_ok=True)
    with open(ziel, 'w', encoding='utf-8', newline='') as f: f.write(app)
    v = re.search(r'name="servicemappe-version" content="([^"]*)"', app)
    print('Gebaut: Version %s, %.1f MB' % (v.group(1) if v else '?', len(app.encode()) / 1e6))
