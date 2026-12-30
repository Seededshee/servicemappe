#!/usr/bin/env python3
# Gegenstück zu bauen.py: zerlegt eine fertige App-Datei wieder in Bausteine.
#   python3 app-quellcode/bausteine/zerlegen.py Davids-APP_v….html
# Nur nötig, wenn jemand direkt in der fertigen HTML-Datei gearbeitet hat. Danach mit bauen.py prüfen, ob wieder dasselbe entsteht.
import base64, hashlib, json, os, re, shutil, struct, sys, zlib
SRC = sys.argv[1]
ZIEL = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(__file__))
REPO = os.path.abspath(os.path.join(ZIEL, '..', '..'))
s = open(SRC, encoding='utf-8', newline='').read()
for n in ('js', 'texte', 'formulare', 'schriften', 'anleitung', 'bilder', 'bibliotheken', 'daten', 'stil', 'texterkennung'): shutil.rmtree(os.path.join(ZIEL, n), ignore_errors=True)
def schreib(pfad, inhalt):
    p = os.path.join(ZIEL, pfad); os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb') as f: f.write(inhalt if isinstance(inhalt, bytes) else inhalt.encode())
def tabelle(d): return json.dumps(d, ensure_ascii=False, indent=0, separators=(',', ': ')) + '\n'
def packen(b):
    c = zlib.compressobj(9, zlib.DEFLATED, -15); return base64.b64encode(c.compress(b) + c.flush()).decode()
def entpacken(t): return zlib.decompress(base64.b64decode(t), -15)
def jstext(t): return json.dumps(t, ensure_ascii=False).replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
# Was es im Repo schon gibt (Messenger, seine Anleitungen, Bilder), wird nur verwiesen
VORHANDEN = {}
for w, _, fs in os.walk(REPO):
    if '.git' in w.split(os.sep) or 'node_modules' in w or os.path.abspath(w).startswith(ZIEL): continue
    for f in fs:
        if f.lower().endswith(('.pdf', '.jpg', '.png')):
            p = os.path.join(w, f); VORHANDEN.setdefault(hashlib.sha256(open(p, 'rb').read()).hexdigest(), os.path.relpath(p, ZIEL).replace(os.sep, '/'))
marken = []                                             # (von, bis, Marke)
def frei(a, b): return all(b <= x or a >= y for x, y, _ in marken)
# 1) Oberfläche: je Sprache eine Datei «deutscher Text → Übersetzung»
m = re.search(r'\{"k": "[A-Za-z0-9+/=]+", "v": \{', s); a, e = m.start(), s.index('}}', m.end()) + 2; U = json.loads(s[a:e])
K = json.loads(entpacken(U['k'])); assert K == sorted(K)
for l, z in U['v'].items(): schreib('texte/oberflaeche/%s.json' % l, tabelle({k: v for k, v in zip(K, json.loads(entpacken(z))) if v is not None}))
schreib('texte/oberflaeche/_reihenfolge.json', json.dumps(list(U['v'])) + '\n'); marken.append((a, e, '⟦gepackt texte/oberflaeche⟧'))
a = s.index('var UI_SAETZE=') + 14; S, n = json.JSONDecoder().raw_decode(s[a:a+4000000]); schreib('texte/oberflaeche/_saetze.json', json.dumps(S, ensure_ascii=False, indent=0) + '\n')
marken.append((a, a + n, '⟦saetze texte/oberflaeche/_saetze.json⟧'))
# 2) Kundendokumente (PDF, E-Mail): ebenso
a = s.index('var DOC_I18N=') + 13; D, n = json.JSONDecoder().raw_decode(s[a:a+6000000]); assert json.dumps(D, ensure_ascii=False) == s[a:a+n]
for l in D: schreib('texte/dokumente/%s.json' % l, tabelle(D[l]))
schreib('texte/dokumente/_reihenfolge.json', json.dumps(list(D)) + '\n'); marken.append((a, a + n, '⟦sprachen texte/dokumente⟧'))
# 3) Messenger und sync.php (Quelle: app-quellcode/messenger/)
for p in ('messenger/dist/briefanger-embed.html', 'messenger/dist/sync-davidsapp.php'):
    t = jstext(open(os.path.join(REPO, 'app-quellcode', p), encoding='utf-8', newline='').read()); a = s.find(t)
    if a >= 0: marken.append((a, a + len(t), '⟦jstext ../%s⟧' % p))
    else: print('Hinweis: %s ist nicht dieselbe Fassung wie in der App; sie bleibt im JavaScript.' % p)
# 4) Schriften, Formulare, PDF, Bilder
def schriftname(b):
    try:
        T = {b[12+16*i:16+16*i]: struct.unpack('>II', b[20+16*i:28+16*i]) for i in range(struct.unpack('>H', b[4:6])[0])}
        o = T[b'name'][0]; anz, so = struct.unpack('>HH', b[o+2:o+6])
        for i in range(anz):
            pl, _, _, nid, ln, off = struct.unpack('>6H', b[o+6+12*i:o+18+12*i])
            if nid == 4: return re.sub(r'[^\w-]+', '-', b[o+so+off:o+so+off+ln].decode('utf-16-be' if pl != 1 else 'latin1')).strip('-')
    except Exception: pass
kopf = s.index('"use strict";\n/* ---------- Hilfen'); schluss = s.rfind('<script>/* @pdf-lib/fontkit'); zahl = {}
for m in re.finditer(r'[A-Za-z0-9+/]{12000,}={0,2}', s):
    a, b = m.span(); t = m.group(0); vor = s[max(0, a-90):a]; x = re.search(r'id="(?:lg_)?(\w+)">$', vor)   # lg_…: grosse Daten, die vor dem Hauptskript liegen (ab 2.37, schnellerer Start)
    if not frei(a, b) or a > schluss > 0: continue        # schluss: ab hier fremde Bibliothek
    try: roh = base64.b64decode(t, validate=True)
    except Exception: continue
    if base64.b64encode(roh).decode() != t: continue
    bekannt = re.match(rb'%PDF|\x89PNG|\xff\xd8|\x00\x01\x00\x00|OTTO|wOF2|true', roh[:4]); art = 'b64'
    if a < kopf and not bekannt and not x: continue     # Teil einer fremden Bibliothek
    if not bekannt:
        try:
            ent = entpacken(t)
            if packen(ent) == t: roh, art = ent, 'z64'
        except Exception: pass
    x = x or re.search(r'TEMPLATE_B64\.(\w+)="$', vor) or re.search(r'"([\w.]+)"\s*:\s*"$', vor) or re.search(r'(\w+)\s*[:=]\s*[\'"`](?:Z1:|data:[\w/+.-]+;base64,)?$', vor)
    n = x.group(1) if x else 'daten'; k = roh[:4]
    n = {'zxingJs': 'zxing-reader', 'zxingWasm': 'zxing_reader', 'ocr_kern': 'tesseract-kern', 'ocr_wasm': 'tesseract_kern'}.get(n, n); netz = n.startswith('ocr_')     # Schriften der Texterkennung
    if netz: n = n[4:]
    e_ = '.traineddata' if netz else '.js' if n.startswith('pdfjs') or n in ('zxing-reader', 'tesseract-kern') else '.wasm' if k == b'\0asm' else '' if n.endswith(('.jpg', '.png')) else '.pdf' if k == b'%PDF' else '.png' if k == b'\x89PNG' else '.jpg' if k[:2] == b'\xff\xd8' else '.woff2' if k == b'wOF2' else '.ttf' if k in (b'\0\1\0\0', b'true') else '.bin'
    if n in ('SR', 'IA'): n += '_DE'
    if e_ in ('.ttf', '.woff2'): n = (e_ == '.ttf' and schriftname(roh)) or ('oberflaeche' if e_ == '.woff2' else n)
    o = 'texterkennung' if netz else 'formulare' if re.match(r'(SR|IA)_[A-Z]{2}$', n) else 'schriften' if e_ in ('.ttf', '.woff2') else 'anleitung' if n.startswith('anl') or re.match(r'p\w\d*_\d|icon', n) else 'bibliotheken' if n.startswith(('pdfjs', 'zxing', 'tesseract')) else 'bilder' if e_ in ('.png', '.jpg') else 'daten'
    v = VORHANDEN.get(hashlib.sha256(roh).hexdigest())
    if not v:
        z = zahl[(o, n)] = zahl.get((o, n), 0) + 1; v = '%s/%s%s%s' % (o, n, '' if z == 1 else '_%d' % z, e_); schreib(v, roh)
    marken.append((a, b, '⟦%s %s⟧' % (art, v)))
marken.sort(); aus, pos = [], 0
for a, b, mk in marken: aus += [s[pos:a], mk]; pos = b
t = ''.join(aus) + s[pos:]
# 5) Hauptskript: je Baustein eine Datei, der alte Kern nach Überschriften in Stücke von höchstens etwa 60 KB
def slug(x):
    x = re.sub(r'\([^)]*\)?|[«»„“]', ' ', x).lower().replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue').replace('ß', 'ss')
    w = re.sub(r'[^a-z0-9]+', '-', x).strip('-').split('-'); r = ''
    for y in w[:6]:
        if len(r) + len(y) > 40: break
        r += ('-' if r else '') + y
    return re.sub(r'-(und|von|der|die|das|fuer|zu|im|ab|vor|mit|in|ohne|aus|den|auf)$', '', r) or 'teil'
i = t.index('"use strict";\n/* ---------- Hilfen'); e = re.compile(r'^</script>', re.M).search(t, i).start(); H = t[i:e]
UEB = re.compile(r'^/\* ?(?:-{5,}|={3,})', re.M); MOD = re.compile(r'^/\* ⟪Baustein ([\w.-]+)⟫ \*/$', re.M)
mods = {m.start(): m.group(1) for m in MOD.finditer(H)}; ende_kern = min(mods) if mods else len(H)
def titel(p):
    z = H[p:p+500].split('\n'); x = re.sub(r'[-=]+ ?\*/.*$|\*/.*$', '', re.sub(r'^/\* ?[-=]+ ?', '', z[0])).strip(' -=')
    if len(x) < 3 and len(z) > 1: x = z[1].strip(' */-=')
    return re.sub(r'^(ab )?\d+\.\d+(\.\d+)?\s*[:–-]?\s*', '', x)
NAMEN = {'apkupd': 'Neue Version direkt aus der APK', 'hrfix': 'Kroatisch: Sätze in Dokumenten', 'trfix': 'Türkisch: Sätze in Dokumenten', 'dl': 'Schriften für alle Sprachen in PDF', 'mailsp': 'E-Mail-Vorlagen in allen Sprachen'}
gr = [0]
for m in UEB.finditer(H, 1, ende_kern):
    n = UEB.search(H, m.end(), ende_kern); naechste = n.start() if n else ende_kern
    if naechste - gr[-1] > 60000 and m.start() - gr[-1] > 12000: gr.append(m.start())
gr += sorted(mods); js, inhalt = [], []
for n, (a, b) in enumerate(zip(gr, gr[1:] + [len(H)])):
    ue = [titel(m.start()) for m in UEB.finditer(H, a, b)]; ti = NAMEN.get(mods.get(a)) or (ue[0] if ue else mods.get(a, 'Hilfen'))
    p = 'js/%03d_%s.js' % (n + 1, slug(ti)); schreib(p, H[a:b]); js.append('⟦text %s⟧' % p); inhalt.append((p, b - a, ue or [ti]))
t = t[:i] + ''.join(js) + t[e:]
# 6) Rest der Seite: Stil, fremde Bibliotheken und Bildlagen als eigene Dateien
def raus(t):
    aus, pos, erste = [], 0, True
    for m in re.finditer(r'<(script|style)([^>]*)>', t):
        if m.start() < pos: continue
        z = t.find('</%s>' % m.group(1), m.end()); inh = t[m.end():z]; x = re.search(r'id="(\w+)"', m.group(2))
        if len(inh) < 4000 or '⟦text js/' in inh[:200] or re.fullmatch(r'⟦[^⟧]*⟧', inh): continue
        if m.group(1) == 'style': n = 'stil/stil.css'
        elif x: n = {'anlLage': 'anleitung/bildlage.json', 'anlBild': 'anleitung/bilder.json', 'smFonts': 'schriften/kundendokumente.json'}.get(x.group(1), 'anleitung/suche_%s.json' % x.group(1)[5:] if x.group(1).startswith('anlS_') else 'daten/%s.json' % x.group(1))
        else: n = 'bibliotheken/' + ('fontkit.js' if 'fontkit' in inh[:200] else 'firmen.js' if 'Baustein firma0' in inh[:200] else 'start.js' if erste or 'Start-Lader' in inh[:200] else 'pdf-lib.js' if 'PDFDocument' in inh else 'qr-lesen.js' if 'jsQR' in inh else 'qr-schreiben.js')
        if m.group(1) == 'script' and not x: erste = False
        if os.path.exists(os.path.join(ZIEL, n)): n = n.replace('.', '_2.', 1)
        schreib(n, inh); aus += [t[pos:m.end()], '⟦text %s⟧' % n]; pos = z
    return ''.join(aus) + t[pos:]
t = raus(t); schreib('gerippe.html', t)
md = ['# Was steht wo?', '', 'Alle Dateien in `js/` ergeben hintereinander das Programm. Die Reihenfolge zählt: Spätere Dateien ergänzen oder ersetzen Funktionen aus früheren.', '']
for p, n, ue in inhalt:
    md.append('- **`%s`** (%d KB)%s' % (p[3:], max(1, round(n / 1000)), ': ' + ' · '.join(dict.fromkeys(x for x in ue if x)) if ue else ''))
schreib('js/INHALT.md', '\n'.join(md) + '\n')
print('Bausteine:', len(js), 'JavaScript-Dateien,', len(marken), 'eingebettete Dateien, Gerippe %d KB' % (len(t) / 1000))
