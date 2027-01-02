#!/usr/bin/env python3
# Prüft die fertige App in einem unsichtbaren Chrome, so wie ein Mensch sie bedient:
#   python3 app-quellcode/tests/pruefen.py [App-Datei]        alles prüfen
#   python3 app-quellcode/tests/pruefen.py --nur backup       nur eine Prüfung
#   python3 app-quellcode/tests/pruefen.py --teil 1/3         jeder dritte Bereich (drei Teile nebeneinander brauchen einen Drittel der Zeit)
#   PRUEF_TAG=2027-01-02 python3 app-quellcode/tests/pruefen.py   alles so prüfen, als wäre es ein anderer Tag (Jahreswechsel, Quartalsende, Schalttag)
#   PRUEF_ZONE=Asia/Tokyo python3 app-quellcode/tests/pruefen.py    alles in einer anderen Zeitzone prüfen
# Braucht: pip install playwright und Google Chrome (oder «playwright install chromium»).
# GitHub führt das vor jeder neuen Version aus (.github/workflows/pruefen.yml). Schlägt etwas fehl, entsteht keine Version.
import asyncio, base64, datetime, functools, hashlib, http.server, json, os, re, shutil, subprocess, sys, tempfile, threading, time, unicodedata, urllib.parse, zipfile
from playwright.async_api import async_playwright

HIER = os.path.dirname(os.path.abspath(__file__))
ARG = [a for a in sys.argv[1:] if not a.startswith('--')]
NUR = sys.argv[sys.argv.index('--nur') + 1] if '--nur' in sys.argv else None
TEIL = [int(x) for x in sys.argv[sys.argv.index('--teil') + 1].split('/')] if '--teil' in sys.argv else None   # --teil 2/3: jeder dritte Bereich, damit drei Teile nebeneinander laufen können
if NUR in ARG: ARG.remove(NUR)
if TEIL: ARG.remove('%d/%d' % tuple(TEIL))
APP = os.path.abspath(ARG[0] if ARG else os.path.join(HIER, '..', 'www', 'index.html'))
BILDER = os.path.join(HIER, 'fehlerbilder')
BROWSER = os.environ.get('BROWSER', '')      # webkit: in der Technik von Safari prüfen (playwright install webkit)
PASSWORT = 'Demo-Pass1!'
class Fehler(Exception): pass
def soll(wahr, text):
    print(('    ✓ ' if wahr else '    ✗ ') + text, flush=True)
    if not wahr: raise Fehler(text)

# ---------- kleiner Webserver nur für diese Prüfung ----------
# Dazu ein kleiner Ersatz für sync.php (Abgleich über den Webspace): /sync1.php, /sync2.php … je ein eigener, leerer Server
SYNC, SCHLOSS = {}, threading.Lock()
class Ablage(http.server.SimpleHTTPRequestHandler):
    def sync(self, b=b''):
        u = urllib.parse.urlparse(self.path); q = dict(urllib.parse.parse_qsl(u.query)); a = q.get('a'); dev = self.headers.get('X-Dev', '')
        with SCHLOSS:
            r = SYNC.setdefault(u.path, {'P': [], 'T': {}, 'G': {}, 'stoer': 0, 'n': 0}); r['n'] += 1; g = r['G'].setdefault(dev, {}); g['zuletzt'] = jetzt_s()
            if r['stoer'] > 0 and a == 'get': r['stoer'] -= 1; self.close_connection = True; self.connection.close(); return
            if u.query.startswith('fb') and r.get('fb'):   # Messenger: nur, was die App selber fragt
                if a == 'join': r['J'] = r.get('J', []) + [('um' in q, self.headers.get('X-Admin', ''), b.decode())]
                j = {'ok': True, 'app': True, 'einl': r['fb'] - 1, 'eingerichtet': True, 'zeit': jetzt_s()}
            elif a == 'list': j = [p[0] for p in r['P'] if p[0]['seq'] > int(q.get('nach', 0))][:200]
            elif a == 'get': b = r['P'][int(q['seq']) - 1][1]; self.aus(200, 'application/octet-stream', b); return
            elif a == 'put':
                t = r['T'].setdefault(q['id'], {}); t[int(q['i'])] = b; j = {'ok': True, 'teil': int(q['i'])}
                if len(t) == int(q['n']):
                    d = b''.join(t[i] for i in range(len(t))); n = len(r['P']) + 1; r['P'].append(({'seq': n, 'dev': dev, 'size': len(d), 'at': jetzt_s()}, d)); j = {'ok': True, 'seq': n, 'size': len(d)}
            elif a == 'hallo': g['info'] = base64.b64encode(b).decode(); j = {'ok': True}
            elif a == 'kurs':   # Tageskurse: r['kurse'] = {'EUR-CHF': 0.93918}; r['kursaus'] = 'netz' (Quelle antwortet nicht). Ohne 'kurse' ist es eine ältere sync.php
                k = r.get('kurse', {}).get('%s-%s' % (q.get('von'), q.get('nach'))); r['kn'] = r.get('kn', []) + ['%s-%s %s' % (q.get('von'), q.get('nach'), q.get('tag'))]
                if 'kurse' not in r: self.aus(400, 'application/json', b'{"fehler":"anfrage","code":"anfrage"}'); return
                if r.get('kursaus') or not k: self.aus(502, 'application/json', json.dumps({'fehler': 'Antwort 503', 'code': 'kurs-netz' if r.get('kursaus') else 'kurs-keiner'}).encode()); return
                j = {'ok': True, 'von': q['von'], 'nach': q['nach'], 'kurs': k, 'quelle': 'Coinbase' if q['von'] in ('BTC', 'ETH', 'USDC', 'USDT', 'LTC', 'TRX', 'SOL') else 'BAZG' if q['nach'] == 'CHF' else 'EZB', 'tag': q['tag'], 'zeit': jetzt_s()}
            elif a == 'status': j = {'ok': True, 'version': 2, 'seq': len(r['P']), 'zeit': jetzt_s(), 'geraete': r['G'], 'pakete': [p[0] for p in r['P']]}
            else: j = {'ok': True, 'version': 2, 'sync': 7, 'seq': len(r['P']), 'zeit': jetzt_s()}
        self.aus(200, 'application/json', json.dumps(j).encode())
    def aus(self, st, typ, b): self.send_response(st); self.send_header('Content-Type', typ); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_POST(self): self.sync(self.rfile.read(int(self.headers.get('Content-Length', 0))))
    def do_GET(self):
        if self.path.startswith('/sync'): self.sync(); return
        if self.path.split('?')[0] != '/app.html': self.send_response(404); self.end_headers(); return
        with open(APP, 'rb') as f: b = f.read()
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers()
        try: self.wfile.write(b)
        except (BrokenPipeError, ConnectionResetError): pass
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Ablage); threading.Thread(target=server.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/app.html' % server.server_port

# ---------- Bedienung ----------
KLICK = "s=>{var e=[...document.querySelectorAll(s)].filter(x=>x.offsetParent)[0];if(!e)throw new Error('nicht sichtbar: '+s);e.scrollIntoView({block:'center'});e.click()}"
# Was einem Safari vor Version 16.4 fehlt (macOS 12, iPhone mit iOS 15), hier in Chrome weggenommen
ALTES_SAFARI = r"""(()=>{const R=RegExp,schau=a=>{if(/\(\?<[!=]/.test(String(a[0] instanceof R?a[0].source:a[0])))throw new SyntaxError('Invalid regular expression: invalid group specifier name')};
  window.RegExp=new Proxy(R,{construct(t,a,n){schau(a);return Reflect.construct(t,a,n)},apply(t,x,a){schau(a);return t(...a)}});
  for(const n of ['arrayBuffer','text','stream'])delete Blob.prototype[n];
  for(const n of ['CompressionStream','DecompressionStream','OffscreenCanvas','requestIdleCallback','cancelIdleCallback','structuredClone','BroadcastChannel','showDirectoryPicker','showSaveFilePicker','showOpenFilePicker'])try{delete window[n]}catch(e){}
  for(const [o,L] of [[Array.prototype,['at','findLast','findLastIndex','toSorted','toReversed','toSpliced','with']],[String.prototype,['at','isWellFormed','toWellFormed']],[Object,['hasOwn','groupBy']],[Promise,['withResolvers','try']],[AbortSignal,['timeout','any']],[Intl.Locale.prototype,['getWeekInfo']],[Crypto.prototype,['randomUUID']]])for(const k of L)try{delete o[k]}catch(e){}
  try{Object.defineProperty(Navigator.prototype,'locks',{get(){},configurable:true})}catch(e){}  WebAssembly.validate=()=>false})()"""
# Der geschützte Ordner der App (Windows, Mac: src-tauri/src/kopie_kern.rs), hier nachgebaut
def ordner_befehl(basis, name, a):
    o = lambda x: os.path.join(basis, 'zweitkopie', *x.split('/'))
    if name == 'kp_version': return 1
    if name == 'kp_schreib': os.makedirs(os.path.dirname(o(a['pfad'])), exist_ok=True); f = open(o(a['pfad']), 'ab' if a['an'] else 'wb'); f.write(base64.b64decode(a['daten'])); f.close(); return None
    if name == 'kp_lies':
        if not os.path.isfile(o(a['pfad'])): return None
        with open(o(a['pfad']), 'rb') as f: f.seek(a['ab']); return base64.b64encode(f.read(a['n'])).decode()
    if name == 'kp_liste': return {n: os.path.getsize(os.path.join(o(a['ordner']), n)) for n in os.listdir(o(a['ordner'])) if os.path.isfile(os.path.join(o(a['ordner']), n))} if os.path.isdir(o(a['ordner'])) else {}
    if name == 'kp_weg': os.path.isfile(o(a['pfad'])) and os.remove(o(a['pfad'])); return None
    if name == 'kp_leeren': shutil.rmtree(os.path.join(basis, 'zweitkopie'), ignore_errors=True); return None
ORDNER_JS = "window.__TAURI_INTERNALS__={invoke:(n,a)=>n.startsWith('kp_')?window.__ordner(n,a||{}):Promise.reject(new Error('Befehl '+n+' fehlt'))};"
EINGERICHTET = "()=>{if(typeof EZ==='undefined')return;var s=settings();s.branchen=['multimedia'];s.preiseOk=1;s.zeitOk=1;saveSettings(s);refreshView()}"
FIRMA_DA = "()=>{var s=settings();s.firma='Muster Service GmbH';s.kStrasse='Bahnhofstrasse';s.kHausnr='12';s.kPlz='8400';s.kOrt='Winterthur';s.adresse='Bahnhofstrasse 12, 8400 Winterthur';saveSettings(s);refreshView()}"
class Geraet:
    """Ein Handy mit leerer App. Jede Prüfung bekommt eigene Geräte."""
    ordnerApp = None     # Pfad: Die App hat einen geschützten Ordner wie unter Windows und Mac
    hinweis = False      # True: Das Fenster «App für andere Geräte» darf von selbst erscheinen
    still = True         # False: Das Startbild sprüht sich beim Anmelden auf, sonst steht es gleich fertig da (schneller)
    alt = False          # True: ein älteres Safari nachstellen
    sprache = 'de-CH'    # Sprache von Gerät und Browser: Auf en-US nehmen Zahlenfelder kein Komma an, auf de-DE ist es das Dezimalzeichen
    def __init__(self, p, ordner): self.p, self.ordner, self.fehler, self.dateien = p, ordner, [], {}
    async def an(self, breite=412):
        o = dict(args=['--no-sandbox', '--disable-features=PasswordLeakDetection'], viewport={'width': breite, 'height': 900}, locale=self.sprache, timezone_id=PRUEF_ZONE, accept_downloads=True)
        if self.sprache != 'de-CH': o['args'].append('--lang=' + self.sprache); o['env'] = {**os.environ, 'LANGUAGE': self.sprache[:2], 'LANG': self.sprache.replace('-', '_') + '.UTF-8'}
        if BROWSER in ('webkit', 'firefox'): o.pop('args'); self.ctx = await getattr(self.p, BROWSER).launch_persistent_context(self.ordner, **o)
        else:
            try: self.ctx = await self.p.chromium.launch_persistent_context(self.ordner, channel='chrome', **o)
            except Exception: self.ctx = await self.p.chromium.launch_persistent_context(self.ordner, **o)
        await self.ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'), lambda r: r.abort())      # nichts geht ins Internet
        if not self.hinweis: await self.ctx.add_init_script("try{localStorage.setItem('servicemappe.geraete','{\"nie\":1}')}catch(e){}")
        await self.ctx.add_init_script("window.__loeschSek=0")  # 2.38: Lösch-Rad in den Tests ohne Wartezeit
        if self.still: await self.ctx.add_init_script("window.__still=1")
        if PRUEF_TAG: await self.ctx.add_init_script(UHR % (pruef_versatz(), pruef_versatz()))   # zum Ausprobieren an einem anderen Tag, siehe PRUEF_TAG
        if self.alt: await self.ctx.add_init_script(ALTES_SAFARI)
        if self.ordnerApp: await self.ctx.expose_function('__ordner', lambda n, a: ordner_befehl(self.ordnerApp, n, a)); await self.ctx.add_init_script(ORDNER_JS)
        self.pg = self.ctx.pages[0]
        self.pg.on('pageerror', lambda e: self.fehler.append((str(e) + ' @ ' + ' < '.join(re.findall(r'at (?:async )?([\w.$]+)', getattr(e, 'stack', '') or '')[:4]))[:300]))
        self.pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        self.pg.on('download', lambda d: asyncio.ensure_future(self._datei(d)))
        await self.pg.goto(URL); await self.pg.wait_for_selector('#sprOk, #lgName, [data-act="oeff-neu-team"]', timeout=90000)
        if await self.pg.locator('#sprOk').count():
            await self.pg.click('[data-spr="de"]'); await self.pg.click('#sprOk'); await self.pg.wait_for_selector('[data-act="oeff-neu-team"]', timeout=60000)
        return self
    async def _datei(self, d):
        z = os.path.join(self.ordner, 'dl_%d_%s' % (len(self.dateien), d.suggested_filename)); await d.save_as(z); self.dateien[d.suggested_filename] = z
    async def aus(self): await self.ctx.close()
    async def js(self, code, arg=None): return await self.pg.evaluate(code, arg) if arg is not None else await self.pg.evaluate(code)
    async def warte(self, bedingung, sekunden=60): await self.pg.wait_for_function(bedingung, timeout=sekunden * 1000)
    async def tippe(self, sel):
        await self.pg.wait_for_function("s=>{var L=[...document.querySelectorAll(s)];if(L.length&&!L.some(x=>x.offsetParent)&&typeof faltZeigen==='function')faltZeigen(L[0]);return L.some(x=>x.offsetParent)}", arg=sel, timeout=30000); await self.pg.evaluate(KLICK, sel); await self.pg.wait_for_timeout(250)   # zugeklappte Kästchen zuerst aufklappen
    async def text(self): return re.sub(r'\s+', ' ', await self.js("(document.querySelector('#scrim')||document.body).innerText"))
    async def fach(self, id):   # kurzes Formular: diesen Kasten öffnen (obj, zeit, arb, mat, foto, ende, sig)
        await self.warte("!!document.querySelector('[data-krf=\"%s\"]')" % id, 30); await self.js("id=>{var d=document.querySelector('[data-krf=\"'+id+'\"]');if(!d.open)d.querySelector(':scope>summary').click();d.scrollIntoView({block:'start'})}", id); await self.pg.wait_for_timeout(250)
    async def firma_gruenden(self, offen=True):
        await self.tippe('[data-act="oeff-neu-team"]'); await self.pg.wait_for_selector('#mkVor')
        for f, w in (('#mkVor', 'Petra'), ('#mkNach', 'Muster'), ('#mkPw', PASSWORT), ('#mkPw2', PASSWORT)): await self.pg.fill(f, w)
        await self.tippe('[data-act="mk-ok2"]'); await self.pg.wait_for_selector('#rcOk', timeout=90000)
        self.code = await self.js("(document.querySelector('#scrim').innerText.match(/[A-Z0-9]{4}(-[A-Z0-9]{4}){4}/)||[''])[0]")
        await self.tippe('#rcOk'); await self.pg.wait_for_timeout(600); await self.js("()=>{if(document.querySelector('#scrim'))closeDialog()}")
        if offen: await self.js(EINGERICHTET)   # Branche, Preise und Arbeitszeit stehen schon; was ohne sie gesperrt ist, prüft der Bereich «einrichten»
    async def anmelden(self, pw=PASSWORT):
        await self.pg.wait_for_selector('#pw')
        if await self.js("document.querySelector('#lgName').tagName") == 'SELECT': await self.pg.select_option('#lgName', index=1 if await self.js("document.querySelector('#lgName').options[0].value===''") else 0)
        elif not await self.pg.input_value('#lgName'): await self.pg.fill('#lgName', 'Admin')
        await self.pg.fill('#pw', pw); await self.pg.press('#pw', 'Enter'); await self.warte("typeof Auth!=='undefined'&&Auth.unlocked&&!!document.querySelector('[data-act=\"nav\"]')", 120); await self.pg.wait_for_timeout(500)
    async def beispiele(self): await self.js("probeLaden()"); await self.warte("recs('auftrag').length>=4"); await self.pg.wait_for_timeout(800); await self.js("()=>{if(document.querySelector('#scrim'))closeDialog()}")
STAND = """()=>({kunden:recs('kunde').length,auftraege:recs('auftrag').length,servicegaenge:recs('einsatz').length,firma:settings().firma,iban:settings().iban,
  rechnungen:recs('auftrag').filter(a=>a.rechnung).map(a=>[a.rechnung.nr,totals(a.rechnung).total,(a.rechnung.positionen||[]).length,!!a.rechnung.bezahltAt]).sort((x,y)=>String(x[0]).localeCompare(String(y[0]))),
  namen:recs('kunde').map(k=>[k.vorname,k.nachname,k.firma].filter(Boolean).join(' ')).sort()})"""

# ---------- Prüfungen ----------
async def rechnung(neu):
    'Neue Firma, erste Rechnung ohne Auftrag, PDF, verschickt, bezahlt'
    g = await neu(); await g.firma_gruenden(); soll(re.fullmatch(r'([A-Z0-9]{4}-){4}[A-Z0-9]{4}', g.code), 'Der Wiederherstellungscode erscheint beim Einrichten')
    soll(await g.js("S.tab") == 'dash', 'Die App beginnt auf «Heute»')
    await g.js("()=>{var s=settings();s.firma='Muster Service GmbH';s.adresse='Bahnhofstrasse 12, 8400 Winterthur';s.kStrasse='Bahnhofstrasse';s.kHausnr='12';s.kPlz='8400';s.kOrt='Winterthur';s.iban='CH4431999123000889012';saveSettings(s);newDialog()}")
    await g.tippe('#scrim [data-act="nf-rechnung"]')
    feld = """([k,v])=>{var e=[...document.querySelectorAll('#scrim input')].filter(x=>x.dataset.nk===k)[0];e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}"""
    for k, v in (('vorname', 'Anna'), ('nachname', 'Beispiel'), ('strasse', 'Dorfstrasse 5'), ('plz', '8400'), ('ort', 'Winterthur')): await g.js(feld, [k, v])
    await g.tippe('[data-act="nk-save"]'); await g.warte("S.view==='auftrag'&&!!document.querySelector('.dirpos [data-rf=\"text\"]')")
    pos = """([i,k,v])=>{var e=document.querySelectorAll('.dirpos [data-rf="'+k+'"]')[i];e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}"""
    for i, k, v in ((0, 'text', 'Hecke schneiden'), (0, 'menge', '3,5'), (0, 'preis', '85')): await g.js(pos, [i, k, v])
    await g.tippe('[data-act="rp-add"]')
    for i, k, v in ((1, 'text', 'Grünabfuhr'), (1, 'menge', '1'), (1, 'preis', '60')): await g.js(pos, [i, k, v])
    t = await g.js("()=>{var t=totals(A().rechnung);return [t.total,Math.round(t.mwstTotal*100)/100]}"); soll(t == [357.5, 26.79], 'Total CHF 357.50, darin MWST 26.79 (%s)' % t)
    n = await g.js("""async()=>{var d=await docCreateV180(A(),'rechnung',null,false),b=await docBytes(d);return [String.fromCharCode(...b.slice(0,5)),b.length,(new TextDecoder('latin1').decode(b).match(/\\/Type\\s*\\/Page[^s]/g)||[]).length]}""")
    soll(n[0] == '%PDF-' and n[1] > 20000, 'Das PDF entsteht (%d KB)' % (n[1] // 1000))
    await g.js("()=>{var a=A(),r=a.rechnung;r.versandt=1;r.versandAt=Date.now();r.versandLog=[{at:Date.now(),stufe:0,via:'Per Post'}];touch(a,{now:true});navTo('rech')}"); await g.pg.wait_for_timeout(500)
    soll(await g.js("dashData().zahlung.length") == 1 and 'Beispiel' in await g.text(), 'Die offene Zahlung steht in der Liste')
    await g.js("()=>{var a=recs('auftrag')[0];a.rechnung.bezahltAt=Date.now();a.rechnung.bezahltAm=todayISO();touch(a,{now:true});navTo('rech')}"); soll(await g.js("dashData().zahlung.length") == 0, 'Nach der Zahlung ist nichts mehr offen')

async def backup(neu):
    'Handy verloren: Backup-Datei und Code genügen auf einem neuen Gerät'
    g = await neu(); await g.firma_gruenden(); await g.beispiele(); await g.js("()=>{var s=settings();s.firma='Muster Service GmbH';saveSettings(s)}"); ist = await g.js(STAND)
    await g.js("exportJson()"); await g.pg.wait_for_selector('#bkcIn'); await g.pg.fill('#bkcIn', 'ABCD-EFGH-JKLM-NPQR-STUV'); await g.tippe('#bkcGo'); await g.pg.wait_for_timeout(1500); soll('stimmt nicht' in await g.text(), 'Ein falscher Code wird beim Einrichten gemeldet')
    await g.pg.fill('#bkcIn', g.code); await g.tippe('#bkcGo')
    for _ in range(60):
        if any(n.startswith('Backup_') for n in g.dateien): break
        await g.pg.wait_for_timeout(500)
    datei = [z for n, z in g.dateien.items() if n.startswith('Backup_')]; soll(bool(datei), 'Die Backup-Datei ist da'); roh = open(datei[0], encoding='utf-8').read()
    soll(g.code not in roh and 'Muster Service' not in roh, 'Weder Code noch Daten stehen lesbar in der Datei'); code = g.code; await g.aus()
    h = await neu(); await h.tippe('[data-act="add-used"]')
    halb = datei[0] + '.halb.json'; open(halb, 'wb').write(open(datei[0], 'rb').read()[:os.path.getsize(datei[0]) // 2]); await h.pg.set_input_files('#updBk', halb); await h.pg.wait_for_timeout(900)
    soll('beschädigt' in await h.js("(document.querySelector('#updErr')||{}).innerText||''"), 'Ein nur halb angekommenes Backup wird als beschädigt gemeldet (nicht als fremde Datei)')
    await h.pg.set_input_files('#updBk', datei[0]); await h.pg.wait_for_timeout(600)
    await h.pg.fill('#updRc', 'ABCD-EFGH-JKLM-NPQR-STUV'); await h.tippe('[data-act="upd-go"]'); await h.warte("/passt nicht/.test((document.querySelector('#updErr')||{}).innerText||'')"); soll(True, 'Ein falscher Code öffnet nichts')
    await h.pg.fill('#updRc', code); await h.tippe('[data-act="upd-go"]'); await h.warte("/Backup eingespielt/.test(document.body.innerText)"); await h.anmelden(); soll(await h.js(STAND) == ist, 'Auf dem neuen Gerät ist alles da: %d Kunden, %d Aufträge, %d Rechnungen' % (ist['kunden'], ist['auftraege'], len(ist['rechnungen'])))

async def altes_safari(neu):
    'Ältere Browser (nachgestellt: Safari vor 16.4, Handys mit altem System-WebView): Die App startet, schreibt Rechnungen und tauscht Backups mit neuen Geräten'
    app = open(APP, encoding='utf-8').read(); soll('(?<!' not in app and '(?<=' not in app, 'Kein Suchmuster, an dem ein älteres Safari das ganze Programm ablehnt (siehe _rx)'); del app
    g = await neu(alt=True); await g.firma_gruenden(); soll(await g.js("(()=>{try{new RegExp('(?<!a)b');return 0}catch(e){return typeof CompressionStream+typeof structuredClone}})()") == 'undefinedundefined', 'Die App startet und eine Firma lässt sich gründen'); await g.beispiele()
    n = await g.js("async()=>{var a=recs('auftrag').filter(x=>x.rechnung&&(x.rechnung.positionen||[]).length)[0],b=await docBytes(await docCreateV180(a,'rechnung',null,false));return [String.fromCharCode(...b.slice(0,5)),b.length]}"); soll(n[0] == '%PDF-' and n[1] > 20000, 'Rechnung als PDF')
    async def sichern(x):
        await x.js("exportJson()"); await x.pg.wait_for_selector('#bkcIn'); await x.pg.fill('#bkcIn', x.code); await x.tippe('#bkcGo')
        for _ in range(120):
            if any(k.startswith('Backup_') for k in x.dateien): break
            await x.pg.wait_for_timeout(500)
        return [z for k, z in x.dateien.items() if k.startswith('Backup_')][0]
    async def holen(datei, code, alt):
        h = await neu(alt=alt); await h.tippe('[data-act="add-used"]'); await h.pg.set_input_files('#updBk', datei); await h.pg.wait_for_timeout(600); await h.pg.fill('#updRc', code); await h.tippe('[data-act="upd-go"]'); await h.warte("/Backup eingespielt/.test(document.body.innerText)"); await h.anmelden(); s = await h.js(STAND); await h.aus(); return s
    ist = await g.js(STAND); d = await sichern(g); await g.aus(); soll(await holen(d, g.code, False) == ist, 'Sein Backup öffnet sich auf einem neuen Gerät')
    k = await neu(); await k.firma_gruenden(); await k.beispiele(); ist = await k.js(STAND); d = await sichern(k); await k.aus(); soll(await holen(d, k.code, True) == ist, 'Und umgekehrt: Backup eines neuen Geräts im älteren Safari')

async def alte_daten(neu):
    'Ein Backup aus Version 2.26 öffnet sich mit denselben Zahlen'
    d = os.path.join(HIER, 'daten', 'backup_2.26'); s = json.load(open(d + '_soll.json', encoding='utf-8'))
    g = await neu(); await g.tippe('[data-act="add-used"]'); await g.pg.set_input_files('#updBk', d + '.json'); await g.pg.wait_for_timeout(600); soll('16 Ziffern' in await g.js("document.querySelector('#updRcLab').innerText"), 'Die App erkennt, welchen Schlüssel dieses Backup braucht')
    await g.pg.fill('#updRc', s['schluessel']); await g.tippe('[data-act="upd-go"]'); await g.warte("/Backup eingespielt/.test(document.body.innerText)"); await g.anmelden(s['passwort']); ist = await g.js(STAND)
    for k in ist: soll(ist[k] == s[k], '%s stimmt (%s)' % (k, ist[k] if not isinstance(ist[k], list) else len(ist[k])))

async def einstellungen(neu):
    'Eine Firmenangabe ändern lässt alle anderen Einstellungen stehen'
    g = await neu(); await g.firma_gruenden()
    extra = {'land': 'AT', 'waehrung': 'EUR', 'iban': 'AT611904300234573201', 'zahlungsfrist': 14, 'pruefungA': {'x': [1, 2]}, 'pruefungB': 'bleibt'}
    await g.js("x=>{var s=settings();Object.assign(s,x);saveSettings(s)}", extra); await g.js("()=>{navTo('admin')}"); await g.pg.wait_for_timeout(400)
    await g.js("()=>{navTo('admin',{admSub:'firma',admDir:'fin'})}"); await g.pg.wait_for_function("!!document.querySelector('[data-set=\"firma\"]')", timeout=20000)
    await g.js("()=>{var e=document.querySelector('[data-set=\"firma\"]');e.value='Neuer Name GmbH';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}"); await g.pg.wait_for_timeout(600)
    s = await g.js("settings()"); soll(s['firma'] == 'Neuer Name GmbH', 'Der neue Firmenname ist gespeichert')
    for k, v in extra.items(): soll(s.get(k) == v, '%s ist geblieben' % k)
    await g.js("()=>{FD=null;firmaDialog()}"); await g.pg.fill('[data-fd="firma"]', 'Zweiter Name GmbH'); await g.pg.fill('[data-fd="strasse"]', 'Dorfweg'); await g.pg.fill('[data-fd="plz"]', '4020'); await g.pg.fill('[data-fd="ort"]', 'Linz'); await g.tippe('[data-act="fd-mw"][data-v="1"]')
    if not await g.pg.input_value('[data-fd="satz"]'): await g.pg.fill('[data-fd="satz"]', '20')
    await g.tippe('[data-act="fd-ok"]'); await g.warte("!document.querySelector('#scrim')", 20); s = await g.js("settings()"); soll(s['firma'] == 'Zweiter Name GmbH' and s['kOrt'] == 'Linz', 'Fenster «Deine Firma»: Name und Adresse gespeichert')
    for k, v in extra.items(): soll(s.get(k) == v, '%s ist geblieben' % k)

# Bewusst abgelöst: Der spätere Baustein ersetzt den früheren
ABGELOEST = set('anfBestZeile anfHintHTML anfImport anfOrte anfOrteCardHTML anfPausch kvAnfPausch kvAnfPauschHTML anlB64 anlLaden anlLg anlMB anlMenuHTML anlName anlOpen anlText CRC_T'.split())
async def namen(neu):
    'Kein Name doppelt: Zwei Bausteine mit demselben Funktionsnamen würden sich gegenseitig überschreiben'
    t = open(APP, encoding='utf-8').read(); teile = [t[m.end():t.find('</script>', m.end())] for m in re.finditer(r'<script\b[^>]*>', t)]; haupt = max(teile, key=len); n = {}
    for m in re.finditer(r'(?m)^(?:(?:async )?function|var|let|const) (\w+)', haupt): n[m.group(1)] = n.get(m.group(1), 0) + 1
    doppelt = sorted(k for k, v in n.items() if v > 1 and k not in ABGELOEST); soll(len(n) > 3000 and not doppelt, '%d Namen, keiner doppelt' % len(n) if not doppelt else 'Doppelt: ' + ', '.join(doppelt))

async def buchhaltung(neu):
    'Buchhaltung: Vorschläge, QR-Rechnung vom Foto, E-Rechnung und Bankauszug; die Bilanz geht auf'
    h = heute_tag(); iso, wort = h.isoformat(), 'Pruefung Schluesselwort 2026'; g = await neu(); await g.firma_gruenden(); await g.js("w=>bilSetup(w,w,'')", wort)
    total = await g.js("""iso=>{var s=settings();Object.assign(s,{firma:'Muster AG',mwst:8.1,steuerMethode:'vereinbart',iban:'CH9300762011623852957',kStrasse:'Hauptstrasse 1',kPlz:'8000',kOrt:'Zürich',uid:'CHE-106.017.086 MWST'});saveSettings(s);
      var k=newRec('kunde',{vorname:'Eva',nachname:'Beispiel',strasse:'Weg 1',plz:'8000',ort:'Zürich'}),a=newRec('auftrag',{kundeId:k.id,art:'service',status:'offen',nr:'A-1',docs:[]});window.PA=a.id;
      a.rechnung={status:'verrechnet',versandt:1,versandAt:Date.now(),verrechnetAt:Date.now(),positionen:[{text:'Beratung',menge:2,einheit:'Std.',preis:140,mw:'leist',kat:'d'}],rabatt:0,datum:iso,nr:'2026-0001'};touch(a,{now:true});
      BIL.tab='vorschlag';S.stack=[];S.view='home';S.tab='admin';S.admSub='bilanz';render();return totals(a.rechnung).total}""", iso)
    zeilen = "x=>x.z.map(l=>l.k+(l.s?' S':' H')+(+(l.s||l.h)).toFixed(2)).join(' | ')"; letzte = "()=>(%s)(bilRecs('buchung').sort((a,b)=>b.createdAt-a.createdAt)[0])" % zeilen
    v = await g.js("()=>{BU.P=null;return buVorschlaege().map(p=>[bilZPruefen(p.z),(%s)(p)])}" % zeilen); soll(len(v) == 1 and v[0][0] == '' and v[0][1].startswith('1100 S%.2f' % total), 'Die Rechnung wird zur Buchung vorgeschlagen: %s' % v[0][1])
    await g.tippe('[data-act="bu-buchen"]'); await g.warte("bilRecs('buchung').length===1"); soll(await g.js("bilModell(bilGjOf(todayISO())).diff") == 0, 'Gebucht, die Bilanz geht auf')
    # Foto einer QR-Rechnung: etwas schief und verrauscht, mit Schweizerkreuz in der Mitte
    spc = '\n'.join(['SPC', '0200', '1', 'CH4431999123000889012', 'S', 'Elektromaterial Müller AG', 'Industriestrasse', '12', '8005', 'Zürich', 'CH', '', '', '', '', '', '', '', '1351.25', 'CHF', 'S', 'Muster AG', 'Weg', '1', '8000', 'Zürich', 'CH', 'QRR', '210000000003139471430009017', 'Auftrag 4711', 'EPD', '//S1/10/X.66711\\/8824/11/%s/30/106017086/32/8.1/40/0:30' % h.strftime('%y%m%d')])
    await g.js("""async t=>{var c=document.createElement('canvas');c.width=1240;c.height=1754;var x=c.getContext('2d');x.fillStyle='#fdfcf8';x.fillRect(0,0,1240,1754);x.fillStyle='#222';x.font='22px sans-serif';for(var i=0;i<18;i++)x.fillText('Zeile '+i+' mit Text und Betrag 12.50',90,120+i*34);
      var q=qrcode(0,'M');q.addData(unescape(encodeURIComponent(t)));q.make();var n=q.getModuleCount(),m=n*2,k=n*0.3;x.translate(700,1250);x.rotate(0.035);x.fillStyle='#fff';x.fillRect(-16,-16,(n+8)*4,(n+8)*4);x.fillStyle='#000';for(var r=0;r<n;r++)for(var s=0;s<n;s++)if(q.isDark(r,s))x.fillRect(s*4,r*4,4.3,4.3);
      x.fillStyle='#fff';x.fillRect(m-k-3,m-k-3,2*k+6,2*k+6);x.fillStyle='#000';x.fillRect(m-k,m-k,2*k,2*k);x.fillStyle='#fff';x.fillRect(m-k*0.2,m-k*0.65,k*0.4,k*1.3);x.fillRect(m-k*0.65,m-k*0.2,k*1.3,k*0.4);
      var d=x.getImageData(0,0,1240,1754);for(var j=0;j<d.data.length;j+=4){var z=(j*7919%41)-30;d.data[j]+=z;d.data[j+1]+=z;d.data[j+2]+=z}x.putImageData(d,0,0);await buDatei(new File([await new Promise(r=>c.toBlob(r,'image/jpeg',0.8))],'foto.jpg',{type:'image/jpeg'}))}""", spc)
    feld = "()=>['#bbName','#bbNr','#bbDat','#bbBez'].map(s=>(document.querySelector(s)||{}).value).concat([...document.querySelectorAll('[data-bb=\"b\"],[data-bb=\"mw\"],[data-bb=\"k\"]')].map(e=>e.value))"
    f = await g.js(feld); soll(f[:4] == ['Elektromaterial Müller AG', 'X.66711/8824', iso, 'offen'] and '1351.25' in f and '8.1' in f and '4000' in f, 'QR-Rechnung vom Foto gelesen, Konto vorgeschlagen: %s' % f)
    await g.tippe('[data-act="bb-ok"]'); await g.warte("bilRecs('buchung').length===2"); z = await g.js(letzte); soll(z == '4000 S1250.00 | 1170 S101.25 | 2000 H1351.25', 'Aufwand, Vorsteuer und offene Rechnung: %s' % z)
    x = await g.js("()=>{var a=rec(PA),u=sbUbl(a,sbParts(a)[0]);return u.xml||u}"); await g.js("async t=>{await buDatei(new File([t],'rechnung.xml'))}", x); f = await g.js(feld); soll(f[0] == 'Muster AG' and '%.2f' % total in f, 'E-Rechnung (XML) gelesen: %s' % f); await g.js("closeDialog()")
    eintrag = lambda cd, betrag, wer, wem, zweck: '<Ntry><NtryRef>%s</NtryRef><Amt Ccy="CHF">%.2f</Amt><CdtDbtInd>%s</CdtDbtInd><Sts>BOOK</Sts><BookgDt><Dt>%s</Dt></BookgDt><NtryDtls><TxDtls><RltdPties><%s><Nm>%s</Nm></%s></RltdPties><RmtInf>%s</RmtInf></TxDtls></NtryDtls></Ntry>' % (wer, betrag, cd, iso, wer, wem, wer, zweck)
    camt = '<?xml version="1.0" encoding="UTF-8"?><Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.04"><BkToCstmrStmt><Stmt><Id>1</Id><Acct><Id><IBAN>CH9300762011623852957</IBAN></Id><Ccy>CHF</Ccy></Acct><Bal><Tp><CdOrPrtry><Cd>CLBD</Cd></CdOrPrtry></Tp><Amt Ccy="CHF">%.2f</Amt><CdtDbtInd>DBIT</CdtDbtInd><Dt><Dt>%s</Dt></Dt></Bal>' % (1351.25 - total, iso)
    camt += eintrag('CRDT', total, 'Dbtr', 'Eva Beispiel', '<Ustrd>Rechnung 2026-0001</Ustrd>') + eintrag('DBIT', 1351.25, 'Cdtr', 'Elektromaterial Mueller AG', '<Strd><CdtrRefInf><Ref>210000000003139471430009017</Ref></CdtrRefInf></Strd>') + '</Stmt></BkToCstmrStmt></Document>'
    await g.js("async t=>{await buDatei(new File([t],'camt053.xml'))}", camt); soll(await g.js("reBezahlt(rec(PA).rechnung)"), 'Bankauszug gelesen, die Kundenrechnung gilt als bezahlt')
    await g.js("()=>{closeDialog();BU.P=null;stay()}"); await g.tippe('[data-act="bu-buchen"]'); await g.warte("bilRecs('buchung').length===4")
    s = await g.js("()=>[bilModell(bilGjOf(todayISO())).diff,buOffeneLief().filter(x=>x.c>0).length,buSaldo('1020',todayISO())/100,buVorschlaege().length]"); soll(s[:2] == [0, 0] and abs(s[2] - total + 1351.25) < 0.006 and s[3] == 0, 'Beide Zahlungen gebucht, nichts mehr offen, Bank CHF %.2f' % s[2])
    await g.js("bilFlush()"); await g.pg.wait_for_timeout(600); await g.pg.reload(); await g.anmelden(); await g.js("w=>bilUnlock(w)", wort); soll(await g.js("bilRecs('buchung').length") == 4 and await g.js("async()=>{var r=bilRecs('buchung').filter(r=>r.bb)[0],o=await buBelegHolen(r.bb);return !!o&&o.data.length>1000}"), 'Nach dem Neustart sind Buchungen und Beleg da'); soll(await g.js("()=>[BILC.bad,bkZu()]") == [0, 0], 'Nichts bleibt verschlossen')

async def andere_geraete(neu):
    'Fenster «App für andere Geräte»: erscheint von selbst, führt zu den Downloads und bleibt auf Wunsch weg'
    g = await neu(hinweis=True); await g.firma_gruenden(); await g.beispiele(); await g.js("()=>{lsSet('servicemappe.remindDay',isoOf(Date.now()));lsSet('davidsapp.start',String(Date.now()-9*864e5))}")      # in den ersten Tagen bleibt es weg
    async def kommt():
        await g.pg.reload(); await g.anmelden()
        for _ in range(30):
            await g.pg.wait_for_timeout(1000)
            if await g.js("!!document.querySelector('#scrim .gwl')"): return True
            if await g.js("!!document.querySelector('#scrim')"): await g.js("closeDialog()")
            elif not await g.js("gwFaellig()"): return False
        return False
    soll(await kommt(), 'Nach dem Anmelden erscheint das Fenster'); L = await g.js("[...document.querySelectorAll('#scrim .gwl a')].map(a=>a.href)"); soll([x.split('/aktuell/')[-1] for x in L] == ['Davids-APP.apk', 'Davids-APP-Setup.exe', 'Davids-APP-Mac.dmg'], 'Direkte Downloads für Android, Windows und Mac')
    await g.tippe('#scrim .foot [data-act="dlg-close"]'); soll(not await kommt(), '«Jetzt nicht»: beim nächsten Mal bleibt es weg'); await g.js("gwMerken({bis:1})"); soll(await kommt(), 'Nach der Pause kommt es wieder')
    await g.tippe('[data-act="gw-nie"]'); soll(not await kommt(), '«Nicht mehr anzeigen» gilt für immer')

async def tempo(neu):
    '2000 Aufträge: Listen und Suche bleiben schnell'
    g = await neu(); await g.firma_gruenden()
    await g.js("""async()=>{for(var i=0;i<1000;i++){var k=newRec('kunde',{anrede:'Frau',vorname:'Anna'+i,nachname:'Beispiel'+i,strasse:'Dorfstrasse '+i,plz:'8400',ort:'Winterthur',kundenNr:'K-'+(1000+i)});
      for(var j=0;j<2;j++){var a=newRec('auftrag',{kundeId:k.id,art:j?'werkstatt':'reparatur',nr:String(10000+2*i+j),status:'offen'});for(var e=1;e<3;e++)newRec('einsatz',{auftragId:a.id,type:j?'WR':'SR',lauf:e,status:'geplant'})}
      if(i%200===199)await new Promise(r=>setTimeout(r,0))}await Local.flushAll()}""")
    M = """async t=>{var a=performance.now();navTo(t);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return Math.round(performance.now()-a)}"""
    for t, n in (('alle', 'Aufträge'), ('kunden', 'Kunden'), ('dash', 'Heute')): ms = await g.js(M, t); soll(ms < 2500, '%s öffnet in %d ms (Grenze 2500)' % (n, ms))
    await g.js("navTo('alle')"); ms = await g.js("""async()=>{var e=document.getElementById('q'),a=performance.now();e.value='Beispiel77';e.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,0));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return Math.round(performance.now()-a)}"""); soll(ms < 2500, 'Suche antwortet in %d ms (Grenze 2500)' % ms)
    await g.pg.wait_for_timeout(700); n = await g.js("document.querySelectorAll('#homeBody .orow').length"); soll(n >= 22, 'Die Suche findet die richtigen Aufträge (%d)' % n)

async def laden(neu):
    'Verkauf im Laden: bezahlt heisst überall bezahlt, der Beleg ist eine Seite ohne Einzahlungsschein'
    g = await neu(); await g.firma_gruenden()
    await g.js("""()=>{var s=settings();s.firma='Muster Laden';s.iban='CH4431999123000889012';saveSettings(s);var a=vkCreate(vkAnonKunde().id);[['Kopfhörer',149],['Ladekabel',19.9]].forEach(x=>{var r={vkName:x[0],menge:'1',liste:x[1],rab:0,mw:'inkl'};vkRowCalc(r);a.bestellung.rows.push(r)});touch(a);render()}""")
    beleg = """async()=>{var d=makeDoc(A(),'rechnung',null,{stufe:0}),b=await docBytes(d);return [d.snap.brief.betreff,!!d.snap.qr,(await PDFLib.PDFDocument.load(b)).getPageCount(),d.snap.totals.total]}"""
    b = await g.js(beleg); soll('Kopfhörer' in b[0] and b[1] and b[3] == 168.9, 'Offen: Die Rechnung nennt die Artikel und hat einen Einzahlungsschein')
    await g.tippe('[data-act="vk-za"][data-v="karte"]'); await g.tippe('[data-act="vk-pay"]'); b = await g.js(beleg); soll(not b[1] and b[2] == 1, 'Bezahlt: eine Seite, kein Einzahlungsschein')
    soll(await g.js("reBezahlt(A().rechnung)&&!bestellOffen().length&&!offenePunkte(A()).length"), 'Die Rechnung gilt als bezahlt, nichts ist zu bestellen')
    await g.js("()=>{document.getElementById('vkAddN').value='Adapter';document.getElementById('vkAddP').value='10'}"); await g.tippe('[data-act="vk-add"]'); b = await g.js(beleg); soll(b[3] == 178.9 and not await g.js("reBezahlt(A().rechnung)"), 'Ein Artikel dazu: 10 Franken sind wieder offen')
    await g.js("()=>document.querySelectorAll('[data-act=\"vk-rowdel\"]')[2].click()"); await g.pg.wait_for_timeout(300); await g.js("()=>document.getElementById('wegJa').click()"); await g.pg.wait_for_timeout(300); b = await g.js(beleg); soll(b[3] == 168.9 and await g.js("reBezahlt(A().rechnung)"), 'Artikel wieder entfernt: Der Beleg stimmt, alles ist bezahlt')
    soll(await g.js("A().status") == 'abgeschlossen' and await g.js("auftragStatus(A())") == 'bezahlt' and await g.js("dashData().rech.length+dashData().zahlung.length") == 0, 'Von selbst abgeschlossen und bezahlt, nichts bleibt in den Listen')

async def senden(neu):
    'Rechnung direkt über das angemeldete E-Mail-Konto senden'
    g = await neu(); await g.firma_gruenden(); fertig = "!!document.querySelector('#kvmShare')&&!document.querySelector('#kvmShare').disabled"
    # Das Konto und der Versand sind hier nachgestellt; geprüft wird, was die App sendet und was sie sich danach merkt
    await g.js("""()=>{var s=settings();s.firma='Muster Service';s.kStrasse='Dorfstrasse';s.kHausnr='1';s.kPlz='8400';s.kOrt='Winterthur';s.adresse='Dorfstrasse 1, 8400 Winterthur';s.iban='CH4431999123000889012';s.mailRechnung='rechnung@example.com';
      s.mailKonten=[{id:'ich',adresse:'petra@example.com',name:'Petra',inh:Auth.user.id,geprueft:1},{id:'re',adresse:'rechnung@example.com',name:'Rechnungen',inh:'team',geprueft:1}];saveSettings(s);lsSet('servicemappe.textmaske','0');
      var k=newRec('kunde',{anrede:'Frau',vorname:'Laura',nachname:'Beispiel',strasse:'Musterweg 3',plz:'8400',ort:'Winterthur',email:'laura@example.com'});NF={kind:'rechnung',kundeId:k.id};nfDetails();A().rechnung.positionen=[{key:'x1',text:'Hecke schneiden',menge:4,einheit:'h',preis:85,mw:'inkl'}];touch(A(),{now:true});render();
      window.GESENDET=[];window.AUF=()=>recs('auftrag').filter(a=>a.rechnung)[0];e2Status=k=>window.KONTO&&k?'direkt':'mailapp';mnDirekt=()=>!!window.KONTO;ekRuf=async(a,o)=>{if(a!=='a=mail-senden')return {liste:[]};if(window.KAPUTT)throw egFehler('netz','Keine Verbindung.');GESENDET.push(o.body);return {ok:1,msgid:'<g'+GESENDET.length+'@example.com>'}}}""")
    auf = "()=>{closeDialog();docMailDialog(AUF(),'rechnung')}"; await g.js(auf); await g.warte(fertig); soll(not await g.js("!!document.querySelector('#dsVon')||/Outlook senden/.test(document.querySelector('#scrim').innerText)"), 'Ohne angemeldetes Konto: über die Mail-App')
    await g.js("()=>{window.KONTO=1}"); await g.js(auf); await g.warte(fertig); soll(await g.js("document.querySelector('#dsVon').value") == 're', 'Vorgeschlagen ist das Konto, das auf der Rechnung steht'); await g.tippe('[data-act="ds-senden"]'); await g.warte("!document.querySelector('#kvmTo')")
    r = await g.js("()=>{var m=GESENDET[0],a=AUF();return [GESENDET.length,m.konto,m.an.join(),atob(m.anhaenge[0].b64).slice(0,5),reVersandt(a.rechnung)>0,rec(a.mails.slice(-1)[0].id).msgid,m.betreff.split(' · ')[1]]}"); soll(r == [1, 're', 'laura@example.com', '%PDF-', True, '<g1@example.com>', 'Hecke schneiden'], 'Gesendet mit PDF und passendem Betreff, die Rechnung gilt als verschickt')
    soll(await g.js("()=>{newRec('mailin',{id:'antw',konto:'re',inh:'team',betreff:'AW: Danke',text:'Danke!',von:{a:'andere@example.com'},an:[],cc:[],irt:'<g1@example.com>',refs:[],datum:Date.now(),am:Date.now()});MZ.done={};mzAuto();return rec('antw').auftragId===AUF().id}"), 'Die Antwort darauf steht beim Auftrag')
    await g.js("()=>{window.KAPUTT=1}"); await g.js(auf); await g.warte(fertig); n = await g.js("AUF().mails.length"); await g.tippe('[data-act="ds-senden"]'); await g.pg.wait_for_timeout(900); soll(await g.js("!!document.querySelector('#kvmTo')&&!document.querySelector('[data-act=\"ds-senden\"]').disabled&&AUF().mails.length") == n, 'Keine Verbindung: Das Fenster bleibt offen, nichts ist vermerkt')

async def zeit(neu):
    'Zeiterfassung: Montag bis Freitag, Stunden zählen erst ab dem ersten Eintrag'
    g = await neu(); await g.firma_gruenden(); soll(await g.js("zeTage()") == [1, 2, 3, 4, 5], 'Neue Firma in der Schweiz: Montag bis Freitag'); soll(await g.js("landTage('SA').indexOf(5)") < 0, 'Andere Länder, andere Woche: Freitag ist in Saudi-Arabien frei')
    await g.js("()=>{ZE_NEU_AB='2000-01-01'}"); soll(await g.js("zeMonth(Auth.user.id,curMonat()).fehlend.length") == 0, 'Ohne Eintrag fehlt nichts')
    s = await g.js("""()=>{var y=curMonat(),r=zeRec(Auth.user.id,y)||newRec('zeiterf',{id:zeId(Auth.user.id,y),userId:Auth.user.id,ym:y,days:{}}),F={},n=0,h=todayISO();r.days[y+'-01']={beginn:'08:00',ende:'12:00'};touch(r,{now:true});(feiertageRec().items||[]).forEach(x=>F[x.date]=1);
      for(var d=2;d<=31;d++){var i=y+'-'+pad2(d);if(i>=h)break;var w=new Date(i+'T12:00:00').getDay();if(w>0&&w<6&&!F[i])n++}return [zeMonth(Auth.user.id,y).fehlend.length,n]}"""); soll(s[0] == s[1], 'Ab dem ersten Eintrag fehlen nur die Arbeitstage bis gestern (%d)' % s[0])

async def neustart(neu):
    'Nach einem Neustart ist alles noch da, auch empfangene E-Mails'
    g = await neu(); await g.firma_gruenden()
    fehlt = await g.js("""()=>{var o={};document.querySelectorAll('script').forEach(s=>{var m,r=/newRec\\('(\\w+)'/g;while((m=r.exec(s.textContent)))o[m[1]]=1});return Object.keys(o).filter(k=>!KINDS[k])}"""); soll(not fehlt, 'Jede Art von Daten ist eingetragen' if not fehlt else 'Nicht in KINDS eingetragen, verschwindet nach dem Neustart: ' + ', '.join(fehlt))
    await g.js("()=>{newRec('mailin',{id:'mi-pruef',betreff:'Anfrage',text:'Guten Tag',von:{n:'Eva',a:'eva@example.com'},datum:Date.now(),am:Date.now(),gelesen:true});newRec('kunde',{nachname:'Bleibt'});return Local.flushAll()}")
    await g.pg.reload(); await g.anmelden(); soll(await g.js("[recs('mailin').length,recs('kunde').length,Hold.size()]") == [1, 1, 0], 'E-Mail und Kunde sind wieder da')
    s = await g.js("""()=>{var A=Auth.user,L=newRec('benutzer',{name:'Luca',role:'mitarbeiter'}),K=(id,inh)=>({id:id,adresse:id+'@example.com',name:id,inh:inh}),S=()=>peAlle().map(m=>m.id).filter(i=>/^t/.test(i)).sort().join(),als=u=>{Auth.user=u;try{return S()}finally{Auth.user=A}};
      var st=settings();st.mailKonten=[K('team','team'),K('petra',A.id)];saveSettings(st);[['t1','team'],['t2','petra']].forEach(x=>newRec('mailin',{id:x[0],konto:x[1],betreff:'x',von:{a:'e@example.com'},datum:1,am:1}));var r=[als(A),als(L)];
      ekSpeichern(s=>{s.mailKonten=[];s.mailKontenWeg={team:'team',petra:A.id}});return r.concat(als(A),als(L))}"""); soll(s == ['t1,t2', 't1', 't1,t2', 't1'], 'Persönliche E-Mails sieht nur die Person, auch wenn das Konto entfernt ist')

SEITEN = ['dash', 'kal', 'alle', 'kunden', 'rech', 'docs', 'mail', 'spesen', 'zeit', 'katalog', 'einst', 'admin']
# Alle sichtbaren Texte einer Seite. Hinweise mit «?» sind nur auf Deutsch in zwei Teile geteilt: beide gelten als ein Text
TEXTE = """()=>{var o=[],W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n,z=x=>x.replace(/\\s+/g,' ').trim();while((n=W.nextNode())){var p=n.parentElement;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)||p.closest('.notr,[contenteditable="true"]')||(!p.offsetParent&&!p.closest('details,select')))continue;
    var t=z(n.nodeValue),q=n.nextSibling;if(t.length>1)o.push([t,q&&q.dataset&&q.dataset.qh?t+' '+z(q.dataset.qh):''])}
  document.querySelectorAll('[placeholder],td[data-l],[data-qh]').forEach(e=>['placeholder','data-l','data-qh'].forEach(a=>{var v=e.getAttribute(a),v0=e.previousSibling;if(v)o.push([z(v),a==='data-qh'&&v0&&v0.nodeType===3?z(v0.nodeValue)+' '+z(v):''])}));return o}"""
AUFTRAG = """([i,s])=>{closeDialog();S.stack=[];S.view='auftrag';S.id=i;S.asec=s;render()}"""
ADMIN = ['ablage', 'auswertung', 'benutzer', 'bestellliste', 'codes', 'daten', 'finanzen', 'firma', 'geraete', 'grafik', 'kontrolle', 'kundeninfo', 'loeschen', 'mailcfg', 'mitarbeiter', 'newsletter', 'offene', 'personen', 'preise', 'produkte', 'protokoll', 'rechnungswesen', 'schulung', 'sprache', 'teamanlegen', 'umstieg', 'umzug']
# Wörter, die auf Englisch gleich heissen wie auf Deutsch. Steht dort sonst noch etwas auf Deutsch, fehlt die Übersetzung in allen Sprachen
GLEICH = set('Messenger|Admin|Service|Installation|Digital|Smart|Name|Sand|Aluminium|Rosé|Apricot|App|Code|Codes|Total|Status|Start|Newsletter|Post|Logo|Link|Person|Text|Goodwill|Reminder|Backup|Bank 2|https://…/{betrag}|April|August|September|November|Nov|sync.php|WooCommerce|Shopify|David’s APP'.split('|'))
MARKEN = {'sync.php', 'WooCommerce', 'Shopify', 'David’s APP', 'https://…/{betrag}'}
async def sprachen(neu):
    'Alle 33 Sprachen: jede Seite baut sich auf, keine deutschen Reste'
    g = await neu(); await g.firma_gruenden(); await g.beispiele(); wo, ganz, en = {}, {}, {}
    async def runde(sammeln, voll=True):
        async def nimm(ort):
            if sammeln == 'en': en.update(dict.fromkeys(x for x, y in await g.js(TEXTE.replace(",'data-qh'", ''))))   # das «?» übersetzt seinen Text erst beim Antippen
            elif sammeln:
                for x, y in await g.js(TEXTE): wo.setdefault(x, ort); ganz[x] = ganz.get(x) or y
        for t in SEITEN: await g.js("t=>{closeDialog();navTo(t)}", t); await g.pg.wait_for_timeout(60); await nimm(t)
        for i in await g.js("recs('auftrag').map(a=>a.id)"):
            for s in ('ueb', 'termine', 'arbeit', 'docs', 'rech', 'verlauf'): await g.js(AUFTRAG, [i, s]); await nimm('Auftrag ' + s)
        for f in ('newDialog', 'nfbDialog', 'ordnerBackupDialog'): await g.js("f=>{closeDialog();window[f]()}", f); await nimm(f)
        if voll:
            for x in ADMIN: await g.js("s=>{closeDialog();S.stack=[];S.view='home';S.tab='admin';S.admDir=null;S.admSub=s;render()}", x); await g.pg.wait_for_timeout(60); await nimm('Admin ' + x)
            for x in ('ueb', 'vorschlag', 'journal', 'konten', 'abschluss', 'bilanz', 'erfolg'): await g.js("t=>{closeDialog();BIL.tab=t;S.stack=[];S.view='home';S.tab='admin';S.admDir='fin';S.admSub='bilanz';render()}", x); await g.pg.wait_for_timeout(100); await nimm('Bilanz ' + x)
        await g.js("()=>{closeDialog();S.stack=[];S.view='home';S.tab='dash';render()}")
    await g.js("async()=>{await bilSetup('ein langes schluesselwort 1','ein langes schluesselwort 1','')}"); await runde(True); soll(len(wo) > 1000, '%d deutsche Texte gesammelt' % len(wo))
    daten = await g.js("JSON.stringify(allLive())+JSON.stringify(settings())")
    await g.js("()=>{lsSet('davidsapp.uilang','en');uiRefresh()}"); await runde('en'); ohne = lambda t: re.sub(r'\b(CHF|EUR|Standard|Installation|Partner|Plus|Still|Update-PIN)\b', '', t)   # heisst auf Englisch gleich
    L = [[t, ganz[t]] for t in wo if re.search('[A-Za-zÄÖÜäöüß]{3}', t) and json.dumps(t, ensure_ascii=False)[1:-1] not in daten and not re.search(r', \d{4} [A-ZÄÖÜ]', t)]
    r = await g.js("""L=>{var S=APP_LANGS.map(x=>x[0]).filter(l=>l!=='de'),u=(t,l)=>{try{return !t||uiText(t,l)==null}catch(e){return true}};return {n:S.length+1,o:L.map(x=>[x[0],S.filter(l=>u(x[0],l)&&u(x[1],l)&&!/^\\S+ \\d+$/.test(x[0]))]).filter(x=>x[1].length)}}""", L)
    deutsch = re.compile(r'[äöüß]|\b(der|die|das|und|ist|nicht|dein|mit|für|oder|wird|eine?|bitte|noch|kein|von|zum|zur|Rechnung|Auftrag|Kunde|Gerät|Datum|Seite|Betrag)\b', re.I); fehlt = [x for x in r['o'] if (len(x[1]) < 25 or deutsch.search(x[0])) and ('en' not in x[1] or x[0] in en) and x[0] not in MARKEN and not (x[1] == ['en'] and x[0] in GLEICH)]   # was auf Englisch schon anders dasteht, übersetzt die Seite selbst
    soll(r['n'] == 33, '33 Sprachen sind da')
    for t, l in fehlt[:40]: print('::warning::Ohne Übersetzung (%s): «%s» in %s' % (wo[t], t[:120], 'allen Sprachen' if len(l) > 30 else ', '.join(l)))
    soll(len(fehlt) < 40, 'Fast alles ist übersetzt (offen: %d von %d Texten)' % (len(fehlt), len(L)))
    # Was auf Englisch noch genau gleich dasteht: Namen, Beträge und Dateinamen sind in Ordnung, der Rest ist vergessen gegangen
    gleich = [t for t in wo if t in en and t not in GLEICH and re.search('[A-Za-zÄÖÜäöüß]{3}', ohne(t)) and json.dumps(t, ensure_ascii=False)[1:-1] not in daten and not re.search(r', \d{4} [A-ZÄÖÜ]|^\d{4} [A-ZÄÖÜ]|\.(json|pdf|zip)$|^[A-Z]{2,4}\d*$|\([A-Z]{3,4}\)$|bexio|https?:|BSP|@|_|\d\d\.\d\d\.\)?$|^(Beat|Petra|Anna|Paul|Muster) |^(Jan|Apr|Aug|Sep|Nov|April|August|September|November)( \d{4})?$', t)]   # Monate, die auf Englisch gleich heissen, sind kein Rest
    for t in gleich[:40]: print('::warning::Steht auf Englisch noch auf Deutsch (%s): «%s»' % (wo[t], t[:120]))
    soll(len(gleich) < 4, 'Auf Englisch steht nichts mehr auf Deutsch (%d mit %d Texten verglichen, offen: %d)' % (len(en), len(wo), len(gleich)))
    # Sätze mit Werten («Die Zahlung ist seit @ Tagen überfällig.») aus dem Programm, auch solche, die gerade auf keiner Seite stehen
    z = await g.js("""()=>UI_SAETZE.filter(g=>{var r=g.replace(/¦/g,'');/* Bruchstücke aus dem Programm, die nie auf dem Bildschirm stehen */if(/^(a=|alle\\||[a-z]+-?@$|@\\/|[A-Za-z]+\\/@$|servicemappe\\.)/.test(r))return false;try{return uiText(r.replace(/@/g,'3'),'en')==null}catch(e){return true}})""")
    n = await g.js("UI_SAETZE.length"); soll(n > 1000 and len(z) < n * 0.04, 'Zusammengesetzte Sätze: %d von %d sind übersetzt' % (n - len(z), n))
    if len(z) > n * 0.037: [print('::warning::Satz ohne Übersetzung: «%s»' % x.replace('¦', '')[:140]) for x in z[:60]]
    # Chinesisch ist die traditionelle Schrift: vereinfachte Zeichen (in Big5 nicht vorhanden) stammen aus einer falschen Übersetzung
    def kurz(t):
        try: t.encode('big5'); return False
        except UnicodeEncodeError: return any('\u4e00' <= c <= '\u9fff' and not c.encode('big5', 'ignore') for c in t)
    z = [k for k, v in (await g.js("()=>Object.entries(uiDict('zh')).filter(x=>typeof x[1]==='string')")) if kurz(v)]
    for k in z[:20]: print('::warning::Vereinfachte Schriftzeichen in der chinesischen Fassung von «%s»' % k[:120])
    soll(not z, 'Chinesisch steht durchwegs in traditioneller Schrift%s' % (' (falsch: %d)' % len(z) if z else ''))
    for l in ('ar', 'ja', 'xh'): await g.js("l=>{lsSet('davidsapp.uilang',l);uiRefresh()}", l); await runde(False); u = await g.js("UI_FEHLER"); soll(not g.fehler and not u, 'Alle Seiten auf «%s» ohne Fehler%s' % (l, ': ' + ' | '.join(u[:3]) if u else ''))
    soll(await g.js("()=>{lsSet('davidsapp.uilang','ar');uiRefresh();return document.documentElement.dir}") == 'rtl', 'Arabisch läuft von rechts nach links')
    z = await g.js("async()=>{var o=[],w=ms=>new Promise(r=>setTimeout(r,ms));for(var l of ['fr','xh','de','ar']){lsSet('davidsapp.uilang',l);uiRefresh();oeffCodesHinweis();await w(250);o.push((document.querySelector('#cdBar .lz-t b')||{}).textContent)}return o}")
    soll(z[2] == 'Noch keine eigenen Codes.' and len(set(z)) == 4 and None not in z and re.search('[\u0600-\u06ff]', z[3]) and not re.search('[\u0600-\u06ff]', ''.join(z[:3])), 'Der Balken über der Seite wechselt die Sprache mit %s' % z)
    # Telefonnummern und Beträge: Die Ziffern stehen auf dem Bildschirm von links nach rechts, auch mitten in arabischem Text
    z = await g.js("""async()=>{var W=["1'351.25",'079 456 78 90','-12.50','00041-I'],d=document.createElement('div');d.innerHTML=W.concat(W.map(x=>'الرصيد '+x)).map(x=>'<p>'+x+'</p>').join('');document.body.appendChild(d);await new Promise(r=>setTimeout(r,250));
      var o=[...d.children].map((e,j)=>{var n=e.firstChild,t=n.nodeValue,L=[],R=document.createRange();for(var i=0;i<t.length;i++){if(!/[0-9A-Z.' -]/.test(t[i]))continue;R.setStart(n,i);R.setEnd(n,i+1);L.push([R.getBoundingClientRect().left,t[i]])}return L.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('').trim()===W[j%W.length]});d.remove();return o}""")
    soll(all(z) and len(z) == 8, 'Arabisch: Telefonnummern und Beträge stehen richtig herum')

INTERN = """async([l,alles])=>{lsSet('davidsapp.uilang',l);uiRefresh();var T=window.__T={ein:{},pdf:{},xl:{},txt:[],n:0},u=Auth.user.id,ym=todayISO().slice(0,7),a=recs('auftrag').filter(x=>x.rechnung)[0],o1=inT,z1=PDFLib.PDFPage.prototype.drawText,s1=saveFile,x1=xlsxBytesV229;
  inT=function(s,g){if((g||PDF_UI)&&typeof s==='string'&&s.indexOf(ROH)<0)T.ein[s.trim()]=1;return o1.apply(this,arguments)};
  PDFLib.PDFPage.prototype.drawText=function(t){T.pdf[String(t).trim()]=1;return z1.apply(this,arguments)};
  xlsxBytesV229=function(B){B.forEach(b=>{T.xl[b.name]=1;b.rows.slice(0,3).forEach(r=>r.forEach(v=>{if(typeof v==='string')T.xl[v]=1}))});return x1.apply(this,arguments)};
  saveFile=async function(n,b){T.n++;if(/\\.(csv|txt)$/.test(n))T.txt.push(b instanceof Blob?await b.text():String(b));return true};
  try{if(!a.geraete||!a.geraete.length){a.geraete=[{id:'g1',name:'X200',sn:'S1',farbe:'Rot',st:'bestellt',kommtAm:todayISO()},{id:'g2',name:'X300',st:'eingetroffen',eingetroffenAm:todayISO()}];touch(a,{now:true})}
    if(!spesenVon(u,ym).length)newRec('spese',{userId:u,userName:userName(),datum:todayISO(),monat:ym,kategorie:SP_KAT[0][0],text:'Q7',betrag:12.5,fotos:[]});
    await zeitPdf(u,ym);await spesenPdf(u,ym);await bilPdfBytes(+ym.slice(0,4));await vgListePdf(a);await vgEtikPdf(a);await vgBestellPdf();await saLeerPdf();if(typeof buildQuartalPdf==='function')await buildQuartalPdf({jahr:+ym.slice(0,4),q:[1,2,3,4],liste:'alle'});
    if(alles){await sicherheitsPdf();await grMusterBrief(settings(),'rechnung');await grMusterBericht(settings(),'intern');await exportCsv();await steuerExport();await steuerOffenePosten();T.txt.push(inExportText({stamp:'1',tag:'2',kunden:1,auftraege:2,docs:3,anl:4,offen:5,summe:6,fails:[]}),inOrdnerText({info:{bak:1,nf:1,app:1,bil:1},lesbar:true,bilanz:true,stamp:'1',dateien:2,bytes:3,fails:[]}))}
    return {ein:Object.keys(T.ein),pdf:Object.keys(T.pdf),xl:Object.keys(T.xl),txt:T.txt,n:T.n}}
  finally{inT=o1;PDFLib.PDFPage.prototype.drawText=z1;saveFile=s1;xlsxBytesV229=x1}}"""
async def intern(neu):
    'Interne PDFs und Dateien (Zeiterfassung, Spesen, Bilanz, Lager, Export) in der Sprache der App'
    g = await neu(); await g.firma_gruenden(); await g.beispiele(); await g.js("async()=>{await bilSetup('ein langes schluesselwort 1','ein langes schluesselwort 1','')}")
    r = await g.js(INTERN, ['en', True]); soll(r['n'] >= 10, '%d Dateien auf Englisch erstellt' % r['n']); daten = await g.js("JSON.stringify(allLive())+JSON.stringify(settings())")
    deutsch = re.compile(r'\b(der|die|das|und|ist|nicht|dein|mit|für|oder|wird|eine?|bitte|noch|kein|von|zum|zur|Rechnung(en)?|Auftrag|Aufträge|Kunden?|Geräte?|Datum|Seite|Betrag|Erstellt|Monat|Woche|Pause|Offen|Stand|Anzahl|Bezeichnung)\b')
    zeilen = r['pdf'] + r['xl'] + [z for t in r['txt'] for z in t.split('\n')]; soll(len(zeilen) > 500, '%d Texte gelesen' % len(zeilen))
    rest = [z for z in zeilen if deutsch.search(z) and json.dumps(z, ensure_ascii=False)[1:-1] not in daten and not re.search(r'^- (Kunden|Restposten)|BSP|Kunden/|Muster|_|;', z)]
    for z in rest[:20]: print('::warning::Interne Datei auf Englisch noch deutsch: «%s»' % z[:140])
    soll(len(rest) < 3, 'Auf Englisch steht nichts mehr auf Deutsch (offen: %d)' % len(rest))
    fehlt = await g.js("""L=>{var S=APP_LANGS.map(x=>x[0]).filter(l=>l!=='de');return L.filter(t=>/[A-Za-zÄÖÜäöü]{3}/.test(t)).map(t=>[t,S.filter(l=>{try{return uiText(t,l)==null&&inGross(t,l)==null}catch(e){return true}})]).filter(x=>x[1].length)}""", [t for t in r['ein'] if json.dumps(t, ensure_ascii=False)[1:-1] not in daten])
    fehlt = [x for x in fehlt if len(x[1]) < 25 or deutsch.search(x[0])]
    for t, l in fehlt[:20]: print('::warning::Interne Datei ohne Übersetzung: «%s» in %s' % (t[:120], ', '.join(l)))
    soll(len(fehlt) < 6, 'In allen 31 Sprachen übersetzt (offen: %d)' % len(fehlt))
    for l in ('ar', 'ja', 'xh'): r = await g.js(INTERN, [l, False]); soll(r['n'] >= 6, '%d Dateien auf «%s»' % (r['n'], l))
    # Eine auf Englisch gespeicherte Artikelliste lässt sich wieder einlesen
    z = await g.js("""async()=>{lsSet('davidsapp.uilang','fr');uiRefresh();saveKatalog([{id:'k1',kat:'Kabel',name:'Kabel 5 m',artnr:'K-5',preis:12.5,q:'import'},{id:'k2',kat:'Kabel',name:'Einbau',artnr:'D-1',preis:90,art:'dienst',einheit:'Pauschal',q:'import'}]);var t=lstTable('katalog'),b=await xlsxBytes([{name:t.sheet,rows:t.rows}]),A=await xlsxReadFirstSheet(b.buffer||b);
      var kopf=A[0].slice();A[1]=A[1].map(v=>String(v)==='12.5'?'15':v);var typ=A[2].join('|'),K=clone(katalog());K.forEach(x=>{delete x.art;x.einheit=''});saveKatalog(K);var r=lstApply('katalog',A);return [kopf.join('|')+' '+typ,katalog().filter(x=>/^(K-5|D-1)$/.test(x.artnr)).map(x=>[x.name,x.preis,x.art||'',x.einheit||'']),r&&r.up]}""")
    soll('Bezeichnung' not in z[0] and 'Dienstleistung' not in z[0] and z[1] == [['Kabel 5 m', 15, '', ''], ['Einbau', 90, 'dienst', 'Pauschal']], 'Artikelliste auf Französisch speichern und wieder einlesen %s' % z)

async def briefe(neu):
    'Briefe, Mahnungen und E-Mails an Kunden in allen Sprachen'
    g = await neu(); await g.firma_gruenden(); await g.beispiele()
    r = await g.js("""()=>{var st=settings(),a=recs('auftrag').filter(a=>a.rechnung)[0],k=rec(a.kundeId),re=a.rechnung,P0=JSON.stringify(re.positionen),e=einsaetzeOf(a).slice(-1)[0],alt=DOCLG,R=[];
      APP_LANGS.map(x=>x[0]).forEach(l=>{k.sprache=l;touch(k,{now:true});a.lang='';DOCLG=l;var t0=n=>{try{return String(n())}catch(x){return '!! '+x}};
        [0,1].forEach(m=>{re.positionen=JSON.parse(P0);if(!m)re.positionen=re.positionen.filter(x=>posKat(x)==='d');re.mahnAt={1:Date.now()-2e9,2:Date.now()-1e9};a.geraete=m?[{name:'X200'}]:[];e.f.datum=m?'2026-12-23':'';var t=totals(re),o=[];
          o.push(t0(()=>briefVorschlag(a,re,t,st)));e.f.ergebnis_behoben=true;o.push(t0(()=>briefVorschlag(a,re,t,st)));e.f.ergebnis_behoben=false;o.push(t0(()=>leistPhrase(leistContext(a),l==='en').pruef));
          [1,2,3].forEach(s=>{o.push(t0(()=>mahnVorschlag(a,re,t,st,s,'2027-01-15')))});[0,1,2,3].forEach(s=>{o.push(t0(()=>rechnungMailText(a,s)))});
          o.push(t0(()=>brGutschrift('R-1')));R.push([l,m,o])})});re.positionen=JSON.parse(P0);DOCLG=alt;return R}""")
    soll(len(r) == 66, 'Je zwei Fälle in 33 Sprachen')
    platz = [(l, x[:120]) for l, m, o in r for x in o if re.search(r'[{}\[\]|]|undefined|NaN|^!! ', x)]; soll(not platz, 'Keine Platzhalter übrig %s' % platz[:2])
    de = re.compile(r'\b(insgesamt|und|der|die|das|wurde|ist|sind|von|Rechnung|Rechnungen|Mahnung|Gutschrift|Zahlung|Restbetrag|Ihre?|Ihnen|wir|Wir|nicht|bitte)\b')
    rest = [(l, de.search(x).group(0), x[max(0, de.search(x).start() - 40):de.search(x).end() + 40]) for l, m, o in r if l not in ('de', 'nl', 'af') for x in o if de.search(x) and not (l in ('sv', 'nb', 'en') and de.search(x).group(0) in ('die',))]
    soll(not rest, 'Kein Deutsch in Briefen und E-Mails der anderen Sprachen %s' % rest[:3])
    t = await g.js("()=>{DOCLG='it';var t=[tagLang('2026-12-15'),datumLang('2026-12-15','de')];DOCLG='de';return t}"); soll(t == ['Dienstag, 15. Dezember 2026', '15. Dezember 2026'], 'Das Datum in der App bleibt deutsch, auch nach einem italienischen Dokument %s' % t)

async def boese_eingaben(neu):
    'Fremder Text (Name, Betreff, Webseite) führt nichts aus'
    g = await neu(); await g.firma_gruenden(); P = """<img src=x onerror="window.__xss=1">"'><svg onload="window.__xss=1">"""
    await g.js("""p=>{var k=newRec('kunde',{anrede:'Frau',vorname:p,nachname:p,firma:p,strasse:p,plz:p,ort:p,email:'a@b.ch'+p,mobil:p,kundenNr:p});NF={kind:'rechnung',kundeId:k.id};nfDetails();var a=A(),r=a.rechnung;a.titel=p;r.nr=p;r.positionen[0].text=p;r.positionen[0].einheit=p;r.bemerkung=p;touch(a,{now:true});stay();
      try{egSpeichern({id:'pruef-1',am:Date.now()/1000},{art:'formular',seite:p,felder:{name:p,firma:p,email:'a@b.ch'+p,telefon:p,anliegen:p}})}catch(e){}}""", P)
    async def rein(w): await g.pg.wait_for_timeout(250); soll(not await g.js("window.__xss||document.querySelectorAll('img[src=\"x\"],svg[onload]').length"), w + ' bleibt harmlos')
    await rein('Rechnung')
    for t in ('dash', 'alle', 'kunden', 'rech', 'mail'): await g.js("t=>navTo(t)", t); await rein('Seite ' + t)
    await g.js("()=>{S.stack=[];S.view='kunde';S.id=recs('kunde')[0].id;render()}"); await rein('Kundenseite')
    # Orte von Backup und Code, Vorlagen, Verträge, Firmendaten
    await g.js("""p=>{var s=settings();s.nfbOrt=p;s.firma=p;s.uid=p;s.adresse=p;s.kmTpl={de:{termin:{b:p,t:p+' {'+p+'} {datum}'}}};saveSettings(s);var k=recs('kunde')[0],v=newRec('vertrag',{kundeId:k.id,bezeichnung:p,geraet:p,intervall:'jahr',betrag:10,start:todayISO(),aktiv:true});touch(v,{now:true});var w=newRec('wvwunsch',{kundeId:k.id,am:Date.now(),von:p});if(w)touch(w,{now:true})}""", P)
    for sub in ('vertraege', 'daten', 'firma', 'steuern', 'mitarbeiter'): await g.js("t=>{S.stack=[];S.view='home';S.tab='admin';S.admSub=t;render()}", sub); await rein('Admin ' + sub)
    await g.js("()=>{try{if(typeof nfbDialog==='function')nfbDialog()}catch(e){}}"); await rein('Notfall-Blatt'); await g.js("()=>{if(document.querySelector('#scrim'))closeDialog()}")
    # zweite Sperre: Selbst wenn einmal etwas Fremdes in die Seite käme, führt es nichts aus
    await g.js("""()=>{window.__xss=0;var d=document.createElement('div');d.id='fremd';d.innerHTML='<img src="data:," onerror="window.__xss=1"><a href="javascript:window.__xss=2">x</a>';document.body.appendChild(d);d.querySelector('a').click();var s=document.createElement('script');s.textContent='window.__xss=3';document.body.appendChild(s)}"""); await g.pg.wait_for_timeout(600)
    soll(await g.js("window.__xss") == 0, 'Die Sperre hält auch dann, wenn fremder Programmtext in der Seite steht'); await g.js("()=>document.querySelector('#fremd').remove()")

async def betraege(neu):
    'Beträge: Komma und Punkt gelten auf jedem Gerät gleich, in welcher Sprache es auch eingestellt ist'
    for sprache in ('de-CH', 'en-US', 'de-DE'):
        g = await neu(sprache=sprache); await g.firma_gruenden()
        await g.js("()=>document.body.insertAdjacentHTML('beforeend','<div style=\"position:fixed;z-index:99999;top:0;left:0;background:#fff\"><input id=zz type=number step=0.05 inputmode=decimal><input id=yy></div>')")
        f = []
        for x, w in (('12,50', 12.5), ('12.50', 12.5), ("1'234.50", 1234.5), ('1.234,50', 1234.5), ('0,5', .5), ('45', 45), ('-3,2', -3.2)):
            await g.pg.fill('#zz', ''); await g.pg.click('#zz'); await g.pg.keyboard.type(x); await g.pg.click('#yy'); v = await g.pg.input_value('#zz')
            if not v or abs(float(v) - w) > 1e-9: f.append((x, v))
        soll(not f, '%s: getippte Beträge stimmen %s' % (sprache, f))

PDFTEXT = """window.pdfText=async function(b){var l=await PDFV.load(),d=await l.getDocument({data:b.slice()}).promise,T=[];for(var i=1;i<=d.numPages;i++)T.push((await (await d.getPage(i)).getTextContent()).items.map(x=>x.str).join(' '));return T}"""
async def fremde_namen(neu):
    'PDFs: Namen aus aller Welt, lange Adressen, Rechnung über null Franken'
    g = await neu(); await g.firma_gruenden(); await g.beispiele(); await g.js("()=>{" + PDFTEXT + ";var s=settings();s.iban='CH9300762011623852957';saveSettings(s)}")
    mach = """async([k0,pos,l])=>{var a=recs('auftrag').filter(a=>a.rechnung)[0],k=rec(a.kundeId),re=a.rechnung;Object.assign(k,k0);k.sprache=l||'de';touch(k,{now:true});window.P0=window.P0||clone(re.positionen[0]);re.positionen=pos.map(p=>({...clone(P0),id:newId(),kat:'d',text:p[0],menge:1,preis:p[1]}));DOCLG=l||'de';var d=makeDoc(a,'rechnung'),T=await pdfText(await docBytes(d));DOCLG='de';return T}"""
    for vor, nach, ort in (('Željka', 'Kovačević', 'Čakovec'), ('Gülşen', 'Şahin-Yılmaz', 'Eskişehir'), ('Łukasz', 'Wiśniewski', 'Łódź'), ('Ωμέγα', 'Παπαδόπουλος', 'Αθήνα'), ('Лариса', 'Щукина', 'Київ'), ('Nguyễn', 'Đặng', 'Huế')):
        T = ' '.join(await g.js(mach, [{'vorname': vor, 'nachname': nach, 'firma': '', 'strasse': 'Weg 1', 'plz': '8000', 'ort': ort}, [['Arbeit für ' + nach, 100]], '']))
        T = re.sub(r'\s+', '', unicodedata.normalize('NFC', T)); soll(nach in T and ort in T,   # im PDF wechselt mitten im Wort die Schrift
              '%s aus %s steht richtig im PDF' % (nach, ort))
    lang = 'Wohnbaugenossenschaft für gemeinnütziges und altersgerechtes Wohnen in der Region Zürcher Oberland und Umgebung'
    T = await g.js(mach, [{'vorname': '', 'nachname': '', 'firma': lang, 'strasse': 'Untere Hauptstrasse am alten Bahnhofplatz hinter der Kirche 123a', 'plz': '8000', 'ort': 'Zürich'}, [['Beratung', 100]], '']); flach = re.sub(r'\s+', ' ', ' '.join(T))
    soll('Oberland und Umgebung' in flach and '123a' in flach, 'Langer Firmenname und lange Strasse stehen ganz da'); soll('Zahlteil' in flach and 'Empfangsschein' in flach, 'Mit Betrag: Zahlteil ist da')
    T = await g.js(mach, [{'firma': 'Muster AG'}, [['Garantie', 0]], '']); soll('Zahlteil' not in ' '.join(T), 'Null Franken: kein Einzahlungsschein')

async def mwst_datei(neu):
    'MWST-Abrechnung als Datei fürs Steuerportal: Ziffern und Steuer stimmen'
    g = await neu(); await g.firma_gruenden()
    await g.js("""()=>{var s=settings();s.firma='Muster AG';s.adresse='Weg 1, 8000 Zürich';s.uid='CHE-116.281.271 MWST';s.mwst=8.1;s.steuerMethode='vereinbart';saveSettings(s);var K=newRec('kunde',{nachname:'Muster'});touch(K,{now:true});var T=d=>new Date(d+'T10:00:00').getTime(),n=0;
      function A(d,pos){n++;var a=newRec('auftrag',{kundeId:K.id,art:'installation',status:'abgeschlossen',nr:'A-'+n,docs:[]});a.rechnung={nr:'R-'+n,datum:d,positionen:pos.map(p=>({text:'x',menge:1,preis:p[0],mw:'exkl',kat:'p',vs:p[1]})),status:'verrechnet',versandt:1,verrechnetAt:T(d),versandAt:T(d)};touch(a,{now:true})}
      A('2026-10-05',[[1000,8.1]]);A('2026-11-01',[[200,8.1],[100,2.6]]);A('2026-09-30',[[5000,8.1]]);S.stack=[];S.view='home';S.tab='admin';S.admSub='steuern';S.admDir='rw';render();mwdOeffnen()}""")
    await g.pg.select_option('[data-mwdw=per]', '2026-Q4'); await g.pg.wait_for_timeout(400)
    W = await g.js("(()=>{var W=MWD.W;return {z200:W.z200/100,z299:W.z299/100,z399:W.z399/100,zahl:W.zahl/100,f:mwdFehler(W)}})()"); steuer = round(1200 * .081 + 100 * .026, 2)
    soll(abs(W['z299'] - 1300) < .01 and not W['f'], 'Umsatz des Quartals CHF 1300, ohne die Rechnung vom September'); soll(abs(W['z399'] - steuer) < .02, 'Geschuldete Steuer %.2f' % steuer)
    await g.js("()=>{window.__x=[];saveFile=async function(n,b){__x.push([n,await b.text()]);return true}}"); await g.tippe('[data-act=mwd-datei]'); await g.pg.wait_for_timeout(700); x = await g.js("__x")
    soll(len(x) == 1 and 'VATDeclaration' in x[0][1], 'Die Datei entsteht: %s' % (x[0][0] if x else '')); m = re.search(r'payableTax>([\d.]+)<', x[0][1]); soll(m and abs(float(m[1]) - steuer) < .02, 'In der Datei steht derselbe Betrag (%s)' % (m and m[1]))

ZETTEL = """Z=>{window.malZettel=async function(Z){var c=document.createElement('canvas');c.width=1500;c.height=2000;var x=c.getContext('2d');x.fillStyle='#6b5238';x.fillRect(0,0,1500,2000);x.translate(760,1000);x.rotate(-0.06);var h=Z.length*62+150;
  x.shadowColor='#0008';x.shadowBlur=30;x.shadowOffsetX=14;x.shadowOffsetY=18;x.fillStyle='#f3f0ea';x.fillRect(-470,-h/2,940,h);x.shadowColor='transparent';x.fillStyle='#262626';x.textBaseline='alphabetic';
  Z.forEach(function(z,i){var y=-h/2+110+i*62;x.font=(z[2]?'bold 46px ':'36px ')+'"DejaVu Sans","Liberation Sans",Arial,sans-serif';if(z[1]===null){x.textAlign='center';x.fillText(z[0],0,y)}else{x.textAlign='left';x.fillText(z[0],-410,y);x.textAlign='right';x.fillText(z[1],410,y)}});
  x.setTransform(1,0,0,1,0,0);var g=x.createLinearGradient(0,0,1500,2000);g.addColorStop(0,'#0000');g.addColorStop(1,'#0007');x.fillStyle=g;x.fillRect(0,0,1500,2000);
  var d=x.getImageData(0,0,1500,2000);for(var j=0;j<d.data.length;j+=4){var n=(j*7919%31)-15;d.data[j]+=n;d.data[j+1]+=n;d.data[j+2]+=n}x.putImageData(d,0,0);return new File([await new Promise(r=>c.toBlob(r,'image/jpeg',0.82))],'zettel.jpg',{type:'image/jpeg'})}}"""
async def texterkennung(neu):
    'Texterkennung: fotografierte Kassenzettel, gelesen auf dem Gerät, ohne KI und ohne Internet'
    h = heute_tag() - datetime.timedelta(days=2); g = await neu(); await g.firma_gruenden(); await g.js("w=>bilSetup(w,w,'')", 'Pruefung Schluesselwort 2026'); await g.js("()=>{var s=settings();s.firma='Muster AG';s.mwst=8.1;saveSettings(s)}"); await g.js(ZETTEL, 0)
    soll(await g.js("ocrGeht()"), 'Die Texterkennung läuft in diesem Browser')
    feld = "()=>['#bbName','#bbNr','#bbDat','#bbBez'].map(s=>(document.querySelector(s)||{}).value).concat([...document.querySelectorAll('[data-bb=\"b\"],[data-bb=\"mw\"]')].map(e=>e.value))"
    async def lies(zeilen): await g.js("async z=>{await buDatei(await malZettel(z))}", zeilen); f = await g.js(feld); t = await g.text(); await g.js("closeDialog()"); return f, t
    f, t = await lies([['Dorfladen Huber', None, 1], ['Hauptstrasse 12, 8400 Winterthur', None], ['CHE-123.456.788 MWST', None], ['', ''], [h.strftime('%d.%m.%Y') + '  14:32', ''], ['Beleg-Nr.', '004711'], ['Kabelbinder 100 Stk.', '26.50'], ['Isolierband schwarz', '4.50'], ['Mineralwasser', '5.40'], ['TOTAL CHF', '36.40', 1], ['Karte', '36.40'], ['MWST 8.1%  31.00', '2.32'], ['MWST 2.6%  5.40', '0.14']])
    soll(f == ['Dorfladen Huber', '004711', h.isoformat(), 'karte', '31.00', '8.1', '5.40', '2.6'], 'Schweizer Kassenzettel: Geschäft, Nummer, Datum, Karte, zwei MWST-Sätze: %s' % f); soll('Mit der Texterkennung gelesen' in t, 'Die App bittet um Kontrolle')
    f, t = await lies([['Werkzeug Krause GmbH', None, 1], ['79618 Rheinfelden', None], ['', ''], [h.strftime('%d.%m.%y') + '  09:14  Bon 8842', ''], ['Bohrer HSS 6 mm', '8,95'], ['Schrauben 4x40', '12,99'], ['SUMME', '21,94', 1], ['Gegeben Bar', '50,00'], ['Rückgeld', '28,06']])
    soll(f[0] == 'Werkzeug Krause GmbH' and f[2:5] == [h.isoformat(), 'kasse', '21.94'], 'Bar bezahlt: Total statt Gegeben oder Rückgeld: %s' % f)
    f, t = await lies([['ООО «Инструмент»', None, 1], ['г. Москва, ул. Лесная, 5', None], ['КАССОВЫЙ ЧЕК', None], [h.strftime('%d.%m.%Y') + ' 13:27', ''], ['Дрель аккумуляторная', '5490.00'], ['Свёрла, набор', '890.00'], ['ИТОГО', '6380.00', 1], ['Наличными', '6380.00']])
    soll('Инструмент' in f[0] and f[2] == h.isoformat() and f[4] == '6380.00', 'Andere Schrift von selbst erkannt (Kyrillisch bei deutscher App): %s' % f)
    f, t = await lies([['', None]]); soll('zu wenig lesbar' in t and f[4] == '', 'Leerer Zettel: keine erfundenen Zahlen')

async def unterschreiben(g):
    await g.tippe('[data-act="sign"]'); await g.pg.wait_for_selector('#sigOverlay canvas'); await g.pg.wait_for_timeout(500); x, y, w, h = await g.js("(()=>{var r=document.querySelector('#sigOverlay canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    m = g.pg.mouse; await m.move(x + w * .4, y + h * .3); await m.down()
    for i in range(12): await m.move(x + w * (.4 + .02 * (i % 3)), y + h * (.3 + .035 * i))
    await m.up(); await g.pg.click('[data-sig="ok"]'); await g.pg.wait_for_timeout(500)

async def entsperren(neu):
    'Schnell entsperren: Nach der automatischen Sperre genügt der PIN, nach fünf Fehlern gilt das Passwort'
    g = await neu(); await g.firma_gruenden(); await g.beispiele(); await g.js("switchTab('einst')"); await g.tippe('[data-act="pin-neu"]'); await g.pg.wait_for_selector('#pinPw')
    async def setze(pw, a, b):
        for f, w in (('#pinPw', pw), ('#pin1', a), ('#pin2', b)): await g.pg.fill(f, w)
        await g.pg.click('#pinOk'); await g.pg.wait_for_function("()=>{var e=document.querySelector('#pinErr'),b=document.querySelector('#pinOk');return !e||(e.textContent&&!b.disabled)}", timeout=60000); return await g.js("(document.querySelector('#pinErr')||{textContent:''}).textContent")
    a, b = await setze(PASSWORT, '1234', '1234'), await setze('falsch', '4711', '4711'); soll(a and b and a != b, 'Zu einfacher PIN und falsches Passwort werden abgelehnt'); soll(await setze(PASSWORT, '4711', '4711') == '', 'PIN festgelegt')
    ort = await g.js("()=>{var i=recs('auftrag')[1].id;S.view='auftrag';S.id=i;S.stack=[];render();return i}")
    async def sperren(): await g.js("lockApp('Automatisch gesperrt')"); await g.pg.wait_for_selector('#pinEin', timeout=30000)
    async def pin(z): await g.pg.type('#pinEin', z); await g.pg.wait_for_function("()=>{var e=document.querySelector('#pinEin');return !e||(!e.value&&!document.querySelector('#lockBtn').disabled)}", timeout=60000)
    await sperren(); soll(await g.js("!Auth.unlocked&&Sec.teamRaw==null"), 'Gesperrt: Der Schlüssel der Firma ist aus dem Speicher'); await pin('4712'); soll(await g.js("!Auth.unlocked"), 'Falscher PIN öffnet nicht')
    await pin('4711'); await g.warte("Auth.unlocked&&S.view==='auftrag'"); soll(await g.js("S.id") == ort, 'Richtiger PIN: weiter am gleichen Ort'); await g.pg.wait_for_timeout(600); await sperren()
    for i in range(5): await pin('90%02d' % i)
    soll(await g.js("!Auth.unlocked&&!!document.querySelector('#pw')&&!document.querySelector('#pinEin')&&SCHN.mem===null"), 'Nach fünf Fehlern gilt nur noch das Passwort'); await g.anmelden()
    await g.js("lockApp()"); await g.pg.wait_for_selector('#pw', timeout=30000); soll(await g.js("!document.querySelector('#pinEin')&&document.activeElement.id==='pw'"), '«Jetzt sperren» verlangt das Passwort, und man kann gleich tippen')
    # 2.41.1: Fingerabdruck oder Bildschirmsperre (Android, hier nachgestellt). Bisher stand der Knopf zuoberst mit «oder mit Passwort», egal welcher Name gewählt war:
    # Wer «Admin» wählte und den Knopf antippte, war als die Person angemeldet, die das schnelle Entsperren eingerichtet hat
    await g.anmelden()
    f = await g.js(r"""async()=>{window.SCHLOSS=[];capNativ=function(){return true};var hatV=capHat;capHat=function(n){return n==='Schloss'||hatV.apply(this,arguments)};var rufV=capRufen;
 capRufen=async function(p,m,a){if(p!=='Schloss')return rufV.apply(this,arguments);SCHLOSS.push(m);if(m==='stand')return {geht:true,art:'finger'};if(m==='merken')return {iv:'iv',ct:btoa(unescape(encodeURIComponent(a.daten)))};
   if(m==='holen')return {daten:decodeURIComponent(escape(atob(a.ct)))};return {}};
 SCHN.stand=null;var ok=await fingerEin(true),ich=Auth.user.id,name=Auth.user.name;
 await DB.write([{store:'meta',put:{k:'user:u-luca',id:'u-luca',name:'Luca',role:'ma',ok:true,pwAt:7}}]);
 return {ok:ok,ich:ich,name:name,slot:(await DB.get('meta','finger')).u}}""")
    soll(f['ok'] and f['slot'] == f['ich'], 'Schnelles Entsperren für die angemeldete Person eingeschaltet')
    await g.js("()=>{SCHN.auto=false;lockApp()}"); await g.pg.wait_for_selector('#pw', timeout=30000); await g.pg.wait_for_selector('#fingerBtn', state='attached', timeout=30000)
    lage = """()=>{var k=document.querySelector('#fingerBtn'),b=document.querySelector('#lockBtn'),n=document.querySelector('#lgName');
 return {tag:n.tagName,wahl:n.value,sicht:!!(k&&k.offsetParent),unten:!!(k&&b&&(b.compareDocumentPosition(k)&4)),oder:!!document.querySelector('.fingeroder'),haupt:b.classList.contains('primary')&&!k.classList.contains('primary')}}"""
    l1 = await g.js(lage); soll(l1['tag'] == 'SELECT' and l1['wahl'] == f['name'] and l1['sicht'] and l1['unten'] and not l1['oder'] and l1['haupt'], 'Gewählt ist die Person mit dem schnellen Entsperren: Der Knopf steht unten als Möglichkeit, «Anmelden» bleibt der Hauptknopf, kein «oder» %s' % l1)
    # 2.42.1: Am Handy öffnete der Fokus im Passwortfeld die Tastatur, und die verdeckte den Knopf
    # 2.43: Über der Karte steht das Startbild; der Knopf darf trotzdem nicht unter den Rand rutschen
    alt, L = g.pg.viewport_size, []
    for b, h in ((360, 640), (360, 740), (390, 844), (740, 360), (1280, 800)):
        await g.pg.set_viewport_size({'width': b, 'height': h}); await g.pg.wait_for_timeout(400); L.append([b, h] + await g.js("()=>{var k=document.querySelector('#fingerBtn').getBoundingClientRect(),c=document.querySelector('.stgraf');return [Math.round(k.bottom)<=innerHeight,!!c&&c.getBoundingClientRect().width>=150,Math.round(scrollY)]}"))
    await g.pg.set_viewport_size(alt); soll(all(x[2] and x[3] and not x[4] for x in L), 'Auf kleinen und grossen Handys, hoch und quer: Der Knopf ist ohne Schieben zu sehen, das Graffiti bleibt da %s' % L)
    soll(await g.js("document.activeElement.id!=='pw'"), 'Mit dem Knopf zum schnellen Entsperren bleibt das Passwortfeld ohne Fokus, die Tastatur bleibt zu')
    # 2.44: Nach dem Neustart baut sich die Seite zweimal kurz hintereinander auf; das Passwortfeld nahm dabei den Fokus, und die Tastatur ging auf (gefunden auf Android 10, 14 und 16)
    z = [await g.js("async ms=>{var a=renderLock();if(ms>=0)await new Promise(r=>setTimeout(r,ms));var b=renderLock();await a;await b;await new Promise(r=>setTimeout(r,150));return document.activeElement.id||'-'}", ms) for ms in (-1, 0, 2, 5, 10, 20, 40, 80)]
    soll('pw' not in z, 'Auch wenn sich die Seite zweimal kurz hintereinander aufbaut, bleibt die Tastatur zu: %s' % z)
    await g.js("async()=>{window.LL=lsGet('servicemappe.lastLogin');lsSet('servicemappe.lastLogin','Luca');await renderLock()}"); l3 = await g.js(lage); soll(l3['wahl'] == 'Luca' and not l3['sicht'] and await g.js("document.activeElement.id==='pw'"), 'Vorgewählt ist eine andere Person: kein Knopf, dafür gleich das Passwortfeld %s' % l3); await g.js("async n=>{lsSet('servicemappe.lastLogin',LL||n);await renderLock()}", f['name']); await g.pg.wait_for_selector('#fingerBtn', state='attached', timeout=30000)
    await g.pg.select_option('#lgName', 'Luca'); l2 = await g.js(lage); soll(l2['wahl'] == 'Luca' and not l2['sicht'], 'Andere Person gewählt: kein Knopf zum schnellen Entsperren')
    n0 = await g.js("SCHLOSS.filter(function(m){return m==='holen'}).length"); await g.js("fingerAuf()"); await g.pg.wait_for_timeout(500)
    soll(await g.js("!Auth.unlocked") and await g.js("SCHLOSS.filter(function(m){return m==='holen'}).length") == n0, 'Andere Person gewählt: Auch ein direkter Aufruf fragt nicht nach dem Fingerabdruck und meldet niemanden an')
    # Der abgelegte Zugang gehört einer anderen Person als der Vermerk: nicht anmelden, schnelles Entsperren entfernen
    await g.js("async()=>{var x=await DB.get('meta','finger');x.u='u-luca';x.at=7;await DB.write([{store:'meta',put:x}]);await renderLock()}"); await g.pg.wait_for_selector('#fingerBtn', state='attached', timeout=30000)
    l3 = await g.js(lage); soll(l3['wahl'] != 'Luca' and not l3['sicht'], 'Gehört das schnelle Entsperren Luca, sieht es bei «%s» niemand' % l3['wahl'])
    await g.pg.select_option('#lgName', 'Luca'); l4 = await g.js(lage); soll(l4['sicht'], 'Bei Luca steht der Knopf'); await g.tippe('#fingerBtn'); await g.pg.wait_for_timeout(1500)
    soll(await g.js("!Auth.unlocked") and await g.js("async()=>!(await DB.get('meta','finger'))"), 'Passt der abgelegte Zugang nicht zur Person, wird niemand angemeldet und das schnelle Entsperren entfernt')
    # Der gewöhnliche Fall: eingerichtet, gesperrt, gewählt, entsperrt
    await g.pg.wait_for_selector('#pw'); await g.pg.select_option('#lgName', f['name']); await g.pg.fill('#pw', PASSWORT); await g.pg.press('#pw', 'Enter'); await g.warte("Auth.unlocked&&!!document.querySelector('[data-act=\"nav\"]')", 120); await g.pg.wait_for_timeout(500)
    await g.js("async()=>{SCHN.stand=null;await fingerEin(true);SCHN.auto=false;await lockApp()}"); await g.pg.wait_for_selector('#fingerBtn', state='attached', timeout=30000)
    await g.pg.select_option('#lgName', f['name']); await g.tippe('#fingerBtn'); await g.warte("Auth.unlocked"); soll(await g.js("Auth.user.id") == f['ich'], 'Die gewählte Person entsperrt mit dem Fingerabdruck und ist als sie selbst angemeldet')
    # 2.41.1: Nach dem Sperren kommt der Startbildschirm; das Gerät fragt nicht von selbst (auch nicht beim Zurückkommen aus dem Hintergrund)
    await g.js("async()=>{SCHN.stand=null;await fingerEin(true);SCHN.auto=true;SCHN.zuletzt=0;window.N0=SCHLOSS.filter(function(m){return m==='holen'}).length;await lockApp('Automatisch gesperrt')}"); await g.pg.wait_for_selector('#fingerBtn', state='attached', timeout=30000)
    await g.pg.wait_for_timeout(1200); await g.js("()=>{document.dispatchEvent(new Event('visibilitychange'))}"); await g.pg.wait_for_timeout(1200)
    l5 = await g.js(lage); soll(await g.js("!Auth.unlocked&&SCHLOSS.filter(function(m){return m==='holen'}).length===N0") and l5['sicht'] and l5['wahl'] == f['name'], 'Gesperrt nach Zeitablauf: Es kommt der Startbildschirm, das Gerät fragt nicht von selbst; der Knopf steht bereit')
    await g.pg.select_option('#lgName', 'Luca'); soll(await g.js("!Auth.unlocked&&!document.querySelector('#fingerBtn').offsetParent"), 'So lässt sich eine andere Person wählen, ohne die App zu schliessen')
    await g.pg.select_option('#lgName', f['name']); await g.tippe('#fingerBtn'); await g.warte("Auth.unlocked")

async def belege(neu):
    'Belege unterwegs: fotografieren, ablegen, später buchen; Paket für den Treuhänder'
    h = heute_tag() - datetime.timedelta(days=2); g = await neu(); await g.firma_gruenden(); await g.js("()=>{var s=settings();s.firma='Muster AG';s.mwst=8.1;saveSettings(s)}"); await g.js(ZETTEL, 0)
    await g.js("newDialog()"); await g.pg.wait_for_timeout(300); soll(await g.js("!!document.querySelector('#scrim [data-act=\"zt-start\"]')"), '«Beleg» steht beim Plus'); await g.js("()=>{closeDialog();navTo('belege')}")
    Z = [['Dorfladen Huber', None, 1], ['Hauptstrasse 12, 8400 Winterthur', None], ['CHE-123.456.788 MWST', None], ['', ''], [h.strftime('%d.%m.%Y') + '  14:32', ''], ['Kabelbinder 100 Stk.', '26.50'], ['Isolierband schwarz', '4.50'], ['TOTAL CHF', '31.00', 1], ['Karte', '31.00'], ['MWST 8.1%  31.00', '2.32']]
    async def nimm(): await g.js("async z=>{zettelDateien([await malZettel(z)])}", Z); await g.pg.wait_for_selector('#ztName', timeout=90000); return await g.js("()=>['ztName','ztBetrag','ztDat','ztBez'].map(i=>document.getElementById(i).value)")
    f = await nimm(); soll(f[0] == 'Dorfladen Huber' and float(f[1].replace(',', '.')) == 31 and f[2:] == [h.isoformat(), 'karte'], 'Gelesen: %s' % f); await g.tippe('[data-act="zt-ok"]'); await g.warte("recs('zettel').length===1")
    await nimm(); soll('gibt es vermutlich schon' in await g.text(), 'Derselbe Beleg ein zweites Mal fällt auf'); await g.js("()=>{closeDialog();S.stack=[];navTo('belege')}"); await g.tippe('[data-act="zt-paket"]')
    for _ in range(40):
        z = [v for k, v in g.dateien.items() if k.endswith('.zip')]
        if z: break
        await g.pg.wait_for_timeout(250)
    n = zipfile.ZipFile(z[0]).namelist(); soll(any(x.endswith('.xlsx') for x in n) and any(x.endswith('.jpg') for x in n), 'Für den Treuhänder: Liste und Bild: %s' % n)
    await g.js("w=>bilSetup(w,w,'')", 'Pruefung Schluesselwort 2026'); await g.js("()=>{BIL.tab='vorschlag';S.stack=[];S.view='home';S.tab='admin';S.admDir='fin';S.admSub='bilanz';render()}"); await g.tippe('.ztbuch [data-act="zt-buchen"]'); await g.pg.wait_for_selector('#bbName', timeout=30000)
    await g.js("()=>{document.querySelectorAll('[data-bb=\"k\"]').forEach(s=>{if(!s.value)s.value='6500'});buBelegStand()}"); await g.tippe('[data-act="bb-ok"]'); await g.warte("bilRecs('buchung').length===1"); soll(await g.js("recs('zettel').length") == 0 and await g.js("bilModell(bilGjOf(todayISO())).diff") == 0, 'Gebucht: Die Ablage ist leer, die Bilanz geht auf')

async def kurzrapport(neu):
    'Kurz-Rapport: Arbeiten, Zeit, Material und Unterschrift auf einer Seite, danach die Rechnung'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{var s=settings();s.firma='Muster Service GmbH';s.mwst=8.1;s.iban='CH4431999123000889012';s.preiseOk=1;saveSettings(s)}")
    await g.js("""()=>{var k=newRec('kunde',{anrede:'Frau',vorname:'Anna',nachname:'Beispiel',strasse:'Dorfstrasse 5',plz:'8400',ort:'Winterthur'}),a=newRec('auftrag',{nr:'',kundeId:k.id,art:'reparatur',status:'offen',docs:[]}),e=neuerEinsatz(a,'SF',{datum:todayISO(),zeit:'09:30'},'geplant');touch(e,{now:true,keepStatus:true});go('einsatz',{eid:e.id,section:'kunde'})}""")
    zu = await g.js("()=>[[...document.querySelectorAll('.krf')].map(d=>d.dataset.krf),document.querySelectorAll('.krf[open]').length]"); soll(zu[0] == ['obj', 'zeit', 'arb', 'mat', 'foto', 'ende', 'sig'] and zu[1] == 1, 'Kurzes Formular: sieben Kästen, einer ist offen %s' % zu)
    await g.fach('zeit'); await g.tippe('[data-act="t-start"]'); await g.pg.wait_for_timeout(600); await g.fach('arb'); await g.pg.fill('[data-k="sa_a1"]', 'Storenband ersetzt'); await g.fach('mat'); await g.tippe('[data-krf="mat"] [data-act="addrow"]'); await g.pg.keyboard.type('Storenband 14 mm'); await g.pg.fill('[data-col="menge"]', '6'); await g.pg.fill('[data-col="preis"]', '4.50'); await g.pg.press('[data-col="preis"]', 'Tab'); await g.pg.wait_for_timeout(300)
    zu = await g.js("()=>[document.querySelectorAll('.krf[open]').length,document.querySelector('[data-krf=\"arb\"]').classList.contains('ok'),document.querySelector('[data-krf=\"mat\"]>summary .ddsum').textContent]"); soll(zu[0] == 1 and zu[1] and '1' in zu[2], 'Immer nur ein Kasten offen; Arbeiten sind abgehakt, beim Material steht die Anzahl %s' % zu)
    await g.tippe('[data-act="kr-ok"]'); soll(await g.js("!!document.querySelector('#scrim [data-act=\"kr-stopp\"]')&&laeuft(E())"), 'Die Uhr läuft noch: Die App fragt nach'); await g.js("closeDialog()"); await g.js("()=>{var e=E();e.zeit.segs=[{start:Date.now()-60*6e4,stop:Date.now()}];touch(e);render()}")
    await g.fach('ende'); await g.tippe('[data-act="kr-fertig"][data-v="ja"]'); await g.fach('sig'); await unterschreiben(g); soll(await g.js("!!(E().sig||{}).kunde"), 'Der Kunde hat unterschrieben'); await g.tippe('[data-act="kr-ok"]'); await g.warte("!!document.querySelector('#scrim [data-act=\"open-rech\"]')", 60)
    d = await g.js("()=>{var a=recs('auftrag')[0];return [recs('einsatz')[0].status,a.status,(a.docs||[]).length]}"); soll(d == ['erledigt', 'abgeschlossen', 1], 'Servicegang und Auftrag abgeschlossen, Rapport abgelegt: %s' % d)
    await g.tippe('[data-act="open-rech"]'); await g.pg.wait_for_timeout(800); r = await g.js("()=>{var a=A();return [a.rechnung.nr,(a.rechnung.positionen||[]).map(p=>[p.text,+p.menge,+p.preis])]}"); soll(any('Storenband' in p[0] and p[1:] == [6, 4.5] for p in r[1]) and any(p[1] == 1 for p in r[1]), 'Die Rechnung hat Arbeit und Material: %s' % r)

async def einfacher(neu):
    'Einfügen statt abtippen, Suche für alles, «Noch einrichten», Firma ohne MWST'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{NF={kind:'telefon',kundeId:null};nfKunde()}"); await g.tippe('[data-act="ef-text"]'); await g.pg.wait_for_timeout(300)
    await g.js("t=>{var e=document.querySelector('#efTa');e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))}", 'Hallo, hier Anna Beispiel. Bei mir klemmt der Storen im Wohnzimmer. Dorfstrasse 5, 8400 Winterthur, 079 123 45 67. Gruss Anna'); await g.pg.wait_for_timeout(500)
    f = await g.js("()=>['vorname','nachname','strasse','plz','ort'].map(f=>NF.nk[f]||'').concat([String(NF.nk.mobil||'').replace(/\\D/g,'').slice(-9)])"); soll(f == ['Anna', 'Beispiel', 'Dorfstrasse 5', '8400', 'Winterthur', '791234567'], 'Aus der Nachricht wird ein Kunde: %s' % f)
    await g.tippe('[data-act="nk-save"]'); await g.pg.wait_for_timeout(500); soll('Storen' in await g.js("(document.querySelector('#nfText')||{value:''}).value"), 'Der übrige Text steht beim Auftrag'); await g.js("()=>{closeDialog();S.stack=[];navTo('dash')}")
    for q, w in (('Mahnung', 'Mahn'), ('Backup', 'Backup'), ('Treuhänder', '')): t = await g.js("q=>suTreffer(q).map(x=>x.t)", q); soll(t and any(w in x for x in t), 'Suche «%s»: %s' % (q, ' · '.join(t[:3])))
    soll(await g.js("suAnlTreffer('Mahnung').length>0"), 'Die Suche findet auch Stellen der Anleitung')
    await g.js("()=>{ansSpeichern({allein:true,arbeit:['service'],aus:[]});var s=settings();s.firma='Anna Muster Gartenpflege';s.kStrasse='Weg';s.kHausnr='1';s.kPlz='8000';s.kOrt='Zürich';s.adresse='Weg 1, 8000 Zürich';s.mwst=0;s.uid='';s.preiseOk=0;saveSettings(s);newRec('auftrag',{nr:naechsteNr(),kundeId:recs('kunde')[0].id,art:'reparatur',status:'offen',docs:[]});S.stack=[];navTo('dash')}"); await g.pg.wait_for_timeout(300)
    L = await g.js("einrListe().map(x=>x.k)"); soll('iban' in L and 'preise' in L and 'firma' not in L and await g.js("!!document.querySelector('#einr')"), '«Noch einrichten» nennt, was fehlt: %s' % L)
    d = await g.js("""async()=>{var k=recs('kunde')[0],a=direktNeu(k.id);a.rechnung.positionen=[{text:'Hecke schneiden',menge:3,einheit:'Std.',preis:85,mw:'leist',src:'manuell'}];touch(a);var d=makeDoc(a,'rechnung'),b=await docBytes(d),l=await (await PDFV.load()).getDocument({data:b}).promise,o='';for(var i=1;i<=l.numPages;i++)o+=(await (await l.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+' ';return [d.snap.totals.total,o]}"""); soll(d[0] == 255 and 'Hecke' in d[1] and 'MWST' not in d[1], 'Firma ohne MWST: Die Rechnung nennt keine MWST')
    r = await g.js("""()=>{var k=recs('kunde')[0],ich=Auth.user.id;[1,2].forEach(function(n){var a=newRec('auftrag',{nr:'T-'+n,kundeId:k.id,art:'reparatur',status:'offen',docs:[]});touch(a);var e=neuerEinsatz(a,'SF',{datum:isoOf(Date.now()+n*864e5),zeit:'10:00'},'geplant');e.zugewiesen=ich;touch(e,{now:true,keepStatus:true})});
      var T=function(){S.stack=[];navTo('dash');return [].map.call(document.querySelectorAll('.main .dk>h2,.main .dsec>h2'),function(x){return faltTitel(x)})},eins=T(),m=[].filter.call(document.querySelectorAll('.main .dk'),function(x){return faltTitel(x.querySelector('h2'))==='Meine Termine im Kalender'})[0],o=[eins,!!m,m?m.querySelectorAll('[data-act="termin-waehlen"]').length:0];
      var e=recs('einsatz').filter(function(x){return x.status==='geplant'})[0];e.zugewiesen='jemand';touch(e,{now:true,keepStatus:true});o.push(T());return o}""")
    i = lambda L, w: L.index(w) if w in L else -1
    soll(0 <= i(r[0], 'Morgen') < i(r[0], 'Nächste Tage') < i(r[0], 'Meine Termine im Kalender') and i(r[0], 'Im Büro erledigen') < 0 and r[1] and r[2] == 2, '«Heute» zeigt zuerst die Termine, dann die eigene Liste; das Büro hat seinen Knopf oben: %s' % ' · '.join(r[0])); await g.pg.wait_for_timeout(400); offen = await g.js("()=>[document.querySelectorAll('.main .dk.falt').length,document.querySelectorAll('.main .dk.falt:not(.zu)').length]"); soll(offen[0] >= 3 and offen[1] <= 1, 'Jede Gruppe ist eine Kachel, höchstens eine steht offen %s' % offen)
    soll(0 <= i(r[3], 'Meine Termine im Kalender') < i(r[3], 'Morgen'), 'Sind auch andere im Einsatz, steht die eigene Liste oben')

async def sichern(g):
    'Backup erstellen; gibt den Pfad der Datei zurück'
    g.dateien = {}; await g.js("exportJson()")
    try: await g.pg.wait_for_selector('#bkcIn', timeout=4000); await g.pg.fill('#bkcIn', g.code); await g.tippe('#bkcGo')
    except Exception: pass
    for _ in range(200):
        d = [z for n, z in g.dateien.items() if n.startswith('Backup_')]
        if d: break
        await g.pg.wait_for_timeout(250)
    await g.js("()=>{if(document.querySelector('#scrim'))closeDialog()}"); return d[-1]
async def aus_backup(neu, datei, code):
    h = await neu(); await h.tippe('[data-act="add-used"]'); await h.pg.set_input_files('#updBk', datei); await h.pg.wait_for_timeout(500); await h.pg.fill('#updRc', code); await h.tippe('[data-act="upd-go"]')
    await h.warte("/Backup eingespielt/.test(document.body.innerText)", 120); await h.anmelden(); h.code = code; await h.js("()=>{if(document.querySelector('#scrim'))closeDialog()}"); return h
# n Fotos zu 150 KB in Aufträgen F-0, F-5 …; das Ergebnis ist eine Prüfsumme über alle Inhalte
FOTOS = """async n=>{var F=[],i,o;for(var f=0;f<n;f++){var b=new Uint8Array(150000);for(o=0;o<b.length;o+=65536)crypto.getRandomValues(b.subarray(o,Math.min(o+65536,b.length)));F.push('data:image/jpeg;base64,'+b64e(b))}
  var k=newRec('kunde',{anrede:'Frau',nachname:'Foto',ort:'Zürich'});for(i=0;i<n;i+=5)newRec('auftrag',{nr:'F-'+i,kundeId:k.id,art:'reparatur',status:'offen',docs:[],titel:'Reparatur',anlagen:F.slice(i,i+5).map(function(x,j){return {id:newId(),name:'Foto '+j,type:'image/jpeg',at:Date.now(),data:x}})});
  await Local.q;var h=0;for(var x of F)h=(h*31+crc32(new TextEncoder().encode(x)))>>>0;return [h,n]}"""
FOTOSUMME = """async()=>{var h=0,n=0,L=[];recs('auftrag').filter(a=>/^F-/.test(a.nr)).sort((a,b)=>(+a.nr.slice(2))-(+b.nr.slice(2))).forEach(a=>(a.anlagen||[]).forEach(x=>L.push(x.data)));for(var x of L){var s=await datHolen(x);if(s)n++;h=(h*31+crc32(new TextEncoder().encode(s)))>>>0}return [h,n]}"""
# Zum Ausprobieren: PRUEF_TAG=2027-01-02 lässt alle Geräte glauben, es sei dieser Tag um 10 Uhr (Jahreswechsel, Quartalsende, Schalttag).
# Prüfungen, die die Uhr selber auf einen festen Tag stellen, taugen damit nicht; gedacht ist es für einzelne Prüfungen mit --nur.
PRUEF_TAG = os.environ.get('PRUEF_TAG') or ''
# PRUEF_ZONE=Asia/Tokyo lässt alle Geräte in einer anderen Zeitzone laufen (die App geht auch nach Nigeria, Südafrika, Japan). Ohne Angabe: Europe/Zurich.
PRUEF_ZONE = os.environ.get('PRUEF_ZONE') or 'Europe/Zurich'
PRUEF_MS = 0   # einmal gerechnet: Alle Geräte und der Prüf-Server gehen gleich vor oder nach
if PRUEF_TAG:
    import zoneinfo; _pj, _pm, _pt = map(int, PRUEF_TAG.split('-')); PRUEF_MS = int((datetime.datetime(_pj, _pm, _pt, 10, 0, tzinfo=zoneinfo.ZoneInfo(PRUEF_ZONE)).timestamp() - time.time()) * 1000)
def pruef_versatz(): return PRUEF_MS
def heute_tag():
    import zoneinfo; return (datetime.datetime.now(zoneinfo.ZoneInfo(PRUEF_ZONE)) + datetime.timedelta(milliseconds=PRUEF_MS)).date()
def jetzt_s(): return int(time.time() + PRUEF_MS / 1000)
UHR = """(()=>{const D=Date;class X extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+%d)}static now(){return D.now()+%d}}window.Date=X})()"""
async def mehrere_geraete(neu):
    'Abgleich zwischen Geräten: Nichts geht verloren (gleichzeitig geändert, falsche Uhr, Abbruch, Fotos, neuer Server)'
    if shutil.which('node'):
        r = subprocess.run(['node', os.path.join(HIER, 'mischen.mjs'), '-', '6000'], capture_output=True, text=True); soll(r.returncode == 0, 'Zusammenführen mit Zufall: ' + (r.stdout.strip().split('\n') or [''])[-1])
    a = await neu(); await a.firma_gruenden(); weg = '/sync1.php'; SYNC.pop(weg, None)
    await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s)}", URL.replace('/app.html', weg)); d = await sichern(a); b = await aus_backup(neu, d, a.code); ab = lambda g: g.js("srvAbgleich(false)")
    P = lambda: [p[0]['size'] for p in SYNC[weg]['P']]
    for g in (a, b, a): await ab(g)
    n = len(P()); await ab(a); await ab(b); await ab(a); soll(len(P()) == n, 'Ohne Änderung geht nichts zum Server')
    i = await a.js("()=>{var k=newRec('kunde',{anrede:'Frau',nachname:'Probe',mobil:'079 111 11 11'});return [k.id,newRec('auftrag',{nr:'A-1',kundeId:k.id,art:'reparatur',status:'offen',docs:[]}).id]}"); await ab(a); await ab(b)
    await a.js("i=>{var x=rec(i);x.notizen=[{id:'n1',at:Date.now(),text:'Büro'}];touch(x,{now:true})}", i[1]); await b.js("i=>{var x=rec(i);x.anlagen=[{id:'f1',name:'Foto',type:'image/jpeg',at:Date.now(),data:'data:image/jpeg;base64,AAAA'}];x.titel='Storen';touch(x,{now:true})}", i[1])
    for g in (a, b, a, b): await ab(g)
    z = [await g.js("i=>{var x=rec(i);return [(x.notizen||[]).length,(x.anlagen||[]).length,x.titel]}", i[1]) for g in (a, b)]; soll(z == [[1, 1, 'Storen']] * 2, 'Notiz im Büro und Foto unterwegs, gleichzeitig: beides da %s' % z)
    await a.js("i=>{var k=rec(i);k.mobil='079 222 22 22';kTelSync(k);touch(k,{now:true})}", i[0]); await b.pg.wait_for_timeout(30); await b.js("i=>{var k=rec(i);k.mobil='079 333 33 33';kTelSync(k);touch(k,{now:true})}", i[0])
    for g in (a, b, a, b): await ab(g)
    z = [await g.js("i=>[rec(i).mobil,rec(i).tel,Store.cases.get('protokoll').items.filter(x=>/Gleichzeitig/.test(x.t)&&/079 222/.test(x.t)).length]", i[0]) for g in (a, b)]; soll(z == [['079 333 33 33', '079 333 33 33', 1]] * 2, 'Dieselbe Angabe geändert: die spätere gilt, die andere steht im Protokoll %s' % z)
    # Uhr des ersten Geräts geht 5 Minuten vor
    await a.ctx.add_init_script(UHR % (300000, 300000)); await a.pg.reload(); await a.anmelden(); await a.js("()=>{newRec('kunde',{anrede:'Frau',nachname:'Vor'})}")
    for g in (a, b, b): await ab(g)
    k = await b.js("()=>newRec('kunde',{anrede:'Frau',nachname:'Nach'}).id"); await ab(b); await ab(a); soll(await a.js("i=>!!rec(i)", k), 'Uhren gehen verschieden: Neues kommt trotzdem an')
    k = []
    for x in range(3): k.append(await b.js("n=>newRec('kunde',{anrede:'Frau',nachname:'P'+n}).id", x)); await ab(b)
    SYNC[weg]['stoer'] = 2; await ab(a); await ab(a); await ab(a); soll(await a.js("L=>L.every(i=>!!rec(i))", k), 'Verbindung bricht ab: Der nächste Abgleich holt alles nach')
    s = await a.js(FOTOS, 40); n = len(P()); await ab(a); await ab(b); soll(await b.js(FOTOSUMME) == s, '40 Fotos kommen an, Byte für Byte gleich (%d Pakete)' % (len(P()) - n))
    n = len(P()); await b.js("()=>{var x=recs('auftrag').filter(a=>/^F-/.test(a.nr))[0];x.titel='neu';touch(x,{now:true})}"); await ab(b); await ab(a); soll(sum(P()[n:]) < 30000, 'Eine kleine Änderung schickt die Fotos nicht nochmals (%d Bytes)' % sum(P()[n:]))
    # Foto kommt, während der Abgleich den Auftrag ersetzt
    await a.js("i=>{window.halt=rec(i)}", i[1]); await b.js("i=>{var x=rec(i);x.titel='vom Büro';touch(x,{now:true})}", i[1]); await ab(b); await ab(a); await a.js("()=>{halt.anlagen.push({id:'f2',name:'spät',type:'image/jpeg',at:1,data:'x'});touch(halt,{now:true})}"); await ab(a); await ab(b)
    z = [await g.js("i=>[rec(i).titel,rec(i).anlagen.length]", i[1]) for g in (a, b)]; soll(z == [['vom Büro', 2]] * 2, 'Foto gemacht, während der Abgleich lief: bleibt %s' % z)
    SYNC[weg] = {'P': [], 'T': {}, 'G': {}, 'stoer': 0, 'n': 0}; k = await b.js("()=>newRec('kunde',{anrede:'Frau',nachname:'Danach'}).id"); [await g.js("()=>localStorage.removeItem('servicemappe.srvPr')") for g in (a, b)]
    for g in (b, a, b, a): await ab(g)
    soll(await a.js("i=>!!rec(i)", k) and await a.js(FOTOSUMME) == s and len(P()) >= 2, 'Server geleert: Die Geräte merken es und senden alles neu')
    st = [await g.js("()=>{var o={};Store.cases.forEach(c=>{if(/^(kunde|auftrag|einsatz|settings)$/.test(c.kind))o[c.id]=c.deleted?'weg':miText(miSicht(c))});return miText(o)}") for g in (a, b)]; soll(st[0] == st[1], 'Beide Geräte haben am Schluss denselben Stand')

async def viel_auf_einmal(neu):
    'Zwei Geräte, viel auf einmal: nichts geht verloren und nichts wird doppelt (grosser Auftrag, Lager, Anfrage von der Webseite)'
    a = await neu(); await a.firma_gruenden(); weg = '/sync9.php'; SYNC.pop(weg, None)
    await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s)}", URL.replace('/app.html', weg)); d = await sichern(a); b = await aus_backup(neu, d, a.code); ab = lambda g: g.js("srvAbgleich(false)")
    async def hin(n=2):
        for _ in range(n): await ab(a); await ab(b)
    await ab(a); await hin()
    # 1) Grosser Auftrag: Der Monteur trägt an einem Tag 150 Fotos und Notizen ein, das Büro in der Zeit eine Notiz
    i = await a.js("async()=>{var k=newRec('kunde',{anrede:'Frau',nachname:'Gross',ort:'Bern'}),x=newRec('auftrag',{nr:'G-1',kundeId:k.id,art:'installation',status:'offen',docs:[],notizen:[],anlagen:[]});await Local.flushAll();return x.id}"); await hin()
    await b.js("""async i=>{var x=rec(i);for(var j=0;j<150;j++){if(j%3===2)x.notizen=(x.notizen||[]).concat([{id:newId(),at:Date.now(),by:'m',type:'notiz',text:'Monteur '+j}]);else x.anlagen=(x.anlagen||[]).concat([{id:newId(),name:'Foto '+j,type:'image/jpeg',at:Date.now(),data:'data:image/jpeg;base64,'+btoa('f'+j+'xxxxxxxxxxxxxxxxxxxx')}]);touch(x,{now:true});if(j%10===9)await Local.flushAll()}await Local.flushAll()}""", i)
    await a.pg.wait_for_timeout(700); await a.js("async i=>{var x=rec(i);x.notizen=(x.notizen||[]).concat([{id:newId(),at:Date.now(),by:'b',type:'notiz',text:'Büro'}]);touch(x,{now:true});await Local.flushAll()}", i); await ab(b); await hin()
    z = [await g.js("i=>{var x=rec(i);return [(x.anlagen||[]).length,(x.notizen||[]).length]}", i) for g in (a, b)]; soll(z == [[100, 51]] * 2, '150 Einträge unterwegs und eine Notiz im Büro: alles ist auf beiden Geräten %s' % z)
    # 2) Lager mit 60 Artikeln: Der Laden verkauft von jedem eines, unterwegs wird Material gebraucht
    await a.js("async()=>{for(var j=0;j<60;j++)lagerBuchen('T'+j,1000,'Start');await Local.flushAll()}"); await hin()
    await a.js("async()=>{for(var j=0;j<60;j++){lagerBuchen('T'+j,-1,'Verkauf');if(j%10===9)await Local.flushAll()}await Local.flushAll()}"); await b.pg.wait_for_timeout(50); await b.js("async()=>{lagerBuchen('T0',-5,'Material');await Local.flushAll()}"); await hin(3)
    z = [await g.js("()=>{var f=[];for(var j=0;j<60;j++)if(lagerZahl('T'+j)!==(j?999:994))f.push(j+':'+lagerZahl('T'+j));return f}") for g in (a, b)]; soll(z == [[], []], 'Lager: 61 Buchungen auf zwei Geräten, jeder Bestand stimmt %s' % [x[:4] for x in z])
    # 3) Gleich nach dem Abgleich weitergearbeitet, während die App noch speichert: Was vom anderen Gerät kam, gilt nicht als eigene Änderung
    m = await a.js("""async i=>{var l=rec(i),d=JSON.parse(JSON.stringify(l));d.notizen=d.notizen.concat([{id:'nFremd',at:Date.now(),by:'x',type:'notiz',text:'vom anderen Gerät'}]);d.updatedAt=l.updatedAt+5;d.dataChangedAt=d.updatedAt;d._v=miSpur(JSON.parse(JSON.stringify(l)),d,'dFremdesGeraet');
      Local.q=Local.q.then(function(){return new Promise(function(r){setTimeout(r,400)})});await mergeIncoming(d);var x=rec(i);x.titel='gleich danach';touch(x,{now:true});await Local.flushAll();x=rec(i);return [x.titel,String(x._v.f['notizen#nFremd']||'').slice(8),String(x._v.f['titel']||'').slice(8)===Dev.id()]}""", i)
    soll(m == ['gleich danach', 'dFremdesGeraet', True], 'Nach dem Zusammenführen sofort geändert: Die fremde Notiz behält ihre Marke %s' % m)
    # 4) Beide übernehmen dieselbe Anfrage von der Webseite und bestätigen denselben Online-Termin
    await a.js("""async()=>{[['web1','Vera Neu',''],['web2','Paul Termin','2027-01-12 09:00']].forEach(function(q,n){var d={art:'formular',seite:'kontakt',felder:{name:q[1],email:'x'+n+'@example.org',telefon:'079 555 11 2'+n,anliegen:'Bitte Rückruf'}};if(q[2]){d.felder.slot=q[2];d.felder.dauer=60}newRec('eingang',{id:'fe'+q[0],sid:q[0],art:'formular',am:Date.now(),d:d,status:'neu'})});await Local.flushAll()}"""); await hin()
    for g in (a, b):
        await g.js("async()=>{await egAlsAuftrag(rec('feweb1'));await Local.flushAll();try{closeDialog()}catch(e){}}"); await g.pg.wait_for_timeout(200); await g.js("async()=>{await tmBestaetigen(rec('feweb2'),true);await Local.flushAll()}"); await g.pg.wait_for_timeout(400); await g.js("()=>{try{closeDialog()}catch(e){}}")
    await hin(3)
    z = [await g.js("()=>['Neu','Termin'].map(function(n){var K=recs('kunde').filter(function(k){return k.nachname===n}),A=recs('auftrag').filter(function(x){return K.some(function(k){return k.id===x.kundeId})});return [K.length,A.length,recs('einsatz').filter(function(e){return A.some(function(x){return x.id===e.auftragId})}).length]})") for g in (a, b)]
    soll(z == [[[1, 1, 0], [1, 1, 1]]] * 2, 'Dieselbe Anfrage auf zwei Geräten übernommen: ein Kunde, ein Auftrag, ein Servicegang %s' % z)
    # 5) Beide schliessen denselben Servicegang ab: Das Material wird nur einmal abgebucht
    e = await a.js("async()=>{lagerBuchen('P1',10,'Start');var x=recs('auftrag')[0],e=newRec('einsatz',{auftragId:x.id,type:'SF',lauf:1,status:'laufend',termin:{datum:todayISO(),zeit:'08:00'},f:{},rows:[{bezeichnung:'Netzteil',artnr:'P1',menge:'2'}],sig:{}});touch(e,{now:true,keepStatus:true});await Local.flushAll();return e.id}"); await hin()
    for g in (a, b): await g.js("async i=>{var e=rec(i);e.status='erledigt';e.erledigtAt=Date.now();lagerAbbuchen(e);touch(e,{now:true,keepStatus:true,meta:true});await Local.flushAll()}", e); await g.pg.wait_for_timeout(30)
    await hin(4); z = [await g.js("()=>[lagerZahl('P1'),Store.cases.get('protokoll').items.filter(function(x){return /Gleichzeitig/.test(x.t)&&/Servicegang/.test(x.t)}).length]") for g in (a, b)]; soll(z == [[8, 0]] * 2, 'Servicegang auf zwei Geräten abgeschlossen: 2 Netzteile abgebucht, nicht 4 %s' % z)
    # 6) Beide tun dasselbe, bevor sie sich abgeglichen haben: Pendenz → Auftrag, Erste Übersicht → Auftrag, E-Mail → Kunde und Auftrag, Lieferauftrag, Testgerät behalten, Vorauszahlung aus der Bankdatei
    I = await a.js("""async()=>{var k=newRec('kunde',{anrede:'Herr',vorname:'Karl',nachname:'Zwei',strasse:'Weg 3',plz:'8000',ort:'Zürich'}),v=newRec('vorgang',{kundeId:k.id,kanal:'telefon',typ:'rueckruf',text:'Bitte anrufen',status:'offen'}),h=euNew(k.id,'reparatur');
      newRec('mailin',{id:'mtest1',konto:'k1',inh:'team',von:{n:'Max Mailer',a:'max.mailer@example.org'},an:[],betreff:'Anfrage',text:'Bitte um eine Offerte.',datum:Date.now(),anh:[]});
      var s=newRec('auftrag',{nr:'V-1',kundeId:k.id,art:'verkauf',status:'offen',docs:[],bestellung:{rows:[]},verkauf:{zahlArt:[],heim:false,teil:false,rabatt:0,zahlungen:[],links:[],notiz:''}}),
       t=newRec('auftrag',{nr:'A-1',kundeId:k.id,art:'installation',status:'offen',docs:[],testgeraete:[{id:'tg1',name:'Lautsprecher',preis:500,status:'test'}]}),
       p=newRec('auftrag',{nr:'A-2',kundeId:k.id,art:'installation',status:'offen',docs:[],vz:{pct:50,zahlungen:[]},kv:{befund:'',positionen:[{text:'Anlage',menge:1,preis:1000,mw:'inkl'}]}});
      [k,v,h,s,t,p].forEach(function(x){touch(x,{now:true})});await Local.flushAll();return {v:v.id,h:h.id,s:s.id,t:t.id,p:p.id}}"""); await hin()
    for g in (a, b):
        await g.js("""async I=>{vgAuftragErstellen(rec(I.v),'reparatur');euConvert(rec(I.h),false);await peAlsAuftrag('mtest1');vkLieferung(rec(I.s));S.id=I.t;tgAct('tg-keep',{dataset:{id:'tg1',m:'separat'}});
          zahlAnwenden([{status:'passt',x:{a:{id:I.p},vz:true,nr:'A-2'},e:{id:'CAMT|REF123',betrag:500,dt:todayISO(),ref:'',typ:'camt.054'}}]);try{closeDialog()}catch(e){}await Local.flushAll()}""", I); await g.pg.wait_for_timeout(300)
    await hin(3)
    z = [await g.js("""I=>{var A=recs('auftrag'),tg=A.filter(function(x){return x.vonTestgeraet===I.t});return [A.filter(function(x){return x.quelleVg===I.v}).length,A.filter(function(x){return x.quelleEu===I.h}).length,A.filter(function(x){return (x.anfrage||{}).quelle==='E-Mail'}).length,
      recs('kunde').filter(function(k){return k.email==='max.mailer@example.org'}).length,A.filter(function(x){return x.vonVerkauf===I.s}).length,tg.length,tg.map(function(x){return x.bestellung.rows.length}).join(),vzBezahlt(rec(I.p))]}""", I) for g in (a, b)]
    soll(z == [[1, 1, 1, 1, 1, 1, '1', 500]] * 2, 'Dasselbe auf zwei Geräten getan (Pendenz, Erste Übersicht, E-Mail, Lieferauftrag, Testgerät, Vorauszahlung): alles nur einmal %s' % z)
    # 7) Das Büro führt Kunden und Aufträge zusammen, das andere Gerät arbeitet in der Zeit noch am alten Kunden und am alten Auftrag: Alles zieht nach
    M = await a.js("""async()=>{var t=newRec('kunde',{anrede:'Frau',vorname:'Eva',nachname:'Behalten',ort:'Bern',kundenNr:'K-0003'}),s=newRec('kunde',{anrede:'Frau',vorname:'Eva',nachname:'Doppelt',ort:'Bern'}),k=newRec('kunde',{anrede:'Herr',nachname:'Auftrag',ort:'Thun'}),
      T=newRec('auftrag',{nr:'M-2',kundeId:k.id,art:'installation',status:'offen',docs:[]}),S0=newRec('auftrag',{nr:'M-1',kundeId:k.id,art:'installation',status:'offen',docs:[]}),
      e=neuerEinsatz(T,'IA',{datum:'2027-01-12',zeit:'09:00'},'geplant');e.f=e.f||{};e.f.netze=[{ssid:'Haus'}];[t,s,k,T,S0].forEach(function(x){touch(x,{now:true})});touch(e,{now:true,keepStatus:true});await Local.flushAll();return {t:t.id,s:s.id,T:T.id,S:S0.id,e:e.id}}"""); await hin()
    await a.js("""async I=>{var s=rec(I.s),t=rec(I.t);recs('auftrag').concat(recs('uebersicht'),recs('vorgang')).forEach(function(x){if(x.kundeId===s.id){x.kundeId=t.id;touch(x,{meta:true})}});mergeKunde(t,s);await adminDel(s);
      if(!amGrund(rec(I.S),rec(I.T)))auftraegeZusammen(rec(I.S),rec(I.T));var e=rec(I.e);e.f.netze[0].pw='geheim1';touch(e,{keepStatus:true});await Local.flushAll()}""", M)
    N = await b.js("""async I=>{var o=newRec('auftrag',{nr:'M-9',kundeId:I.s,art:'reparatur',status:'offen',docs:[]}),S0=rec(I.S);S0.arbeiten=(S0.arbeiten||[]).concat([{id:'arb_B1',t:'Kabel gezogen',art:'nachtraeglich',min:45,datum:todayISO()}]);
      vzV(S0).zahlungen.push({id:'vzB',chf:150,datum:todayISO(),at:Date.now(),von:'B'});var e=rec(I.e);e.f.netze.push({ssid:'Gast'});[o,S0].forEach(function(x){touch(x,{now:true})});touch(e,{keepStatus:true});await Local.flushAll();return o.id}""", M)
    await hin(2); await a.pg.wait_for_timeout(2600); await b.pg.wait_for_timeout(600); await hin(2); await a.pg.wait_for_timeout(2600); await hin(3)
    z = [await g.js("""([I,o])=>{var T=rec(I.T),S0=rec(I.S);return [(rec(o)||{}).kundeId===I.t,!rec(I.s),(T.arbeiten||[]).map(function(x){return x.id}).join(),vzBezahlt(T),(S0.arbeiten||[]).length+'/'+vzBezahlt(S0),(rec(I.e).f.netze||[]).map(function(n){return (n.ssid||'')+':'+(n.pw||'')}).sort().join(' ')]}""", [M, N]) for g in (a, b)]
    soll(z == [[True, True, 'arb_B1', 150, '0/0', 'Gast: Haus:geheim1']] * 2, 'Zusammengeführt, während ein anderes Gerät weiterarbeitet: Auftrag, Arbeit und Vorauszahlung ziehen nach; beide Netzwerk-Einträge bleiben %s' % z)
    # 8) Schritt 8: Tippen in einer Liste, während vom anderen Gerät eine Zeile dazukommt: Der Text landet in der richtigen Zeile (Material im Servicegang, Geräteliste im Auftrag)
    Z = await a.js("""async()=>{var k=newRec('kunde',{anrede:'Herr',nachname:'Zeile',ort:'Bern'}),x=newRec('auftrag',{nr:'Z-7',kundeId:k.id,art:'installation',status:'offen',docs:[],geraete:[{id:'g1',name:'Fernseher',sn:'',bem:''},{id:'g2',name:'Soundbar',sn:'',bem:''}]}),
      e=neuerEinsatz(x,'SR',{datum:'2027-01-12',zeit:'09:00'},'geplant');e.rows=[{bezeichnung:'Netzteil',menge:'1'},{bezeichnung:'Kabel',menge:'1'},{bezeichnung:'Stecker',menge:'1'}];[k,x].forEach(function(r){touch(r,{now:true})});touch(e,{now:true,keepStatus:true});await Local.flushAll();return {a:x.id,e:e.id}}"""); await hin()
    await a.js("I=>{S.stack=[];go('einsatz',{eid:I.e,section:'material'})}", Z); await a.pg.wait_for_timeout(700); await a.pg.click('.mat[data-i="1"]>summary'); await a.pg.wait_for_timeout(250); await a.pg.click('[data-row="1"][data-col="menge"]'); await a.pg.keyboard.press('Control+a'); await a.pg.keyboard.type('5'); await a.pg.wait_for_timeout(300)
    await b.js("async i=>{var e=rec(i);e.rows.unshift({bezeichnung:'Schraube',menge:'9'});touch(e,{now:true,keepStatus:true});await Local.flushAll()}", Z['e']); await ab(b); await ab(a); await a.pg.wait_for_timeout(600); await a.pg.keyboard.type('7'); await a.pg.wait_for_timeout(400)
    await a.js("async()=>{try{document.activeElement.blur()}catch(e){}await Local.flushAll()}")
    await a.js("I=>{S.stack=[];go('auftrag',{id:I.a,asec:'vorb'})}", Z); await a.pg.wait_for_timeout(700); f = a.pg.locator('[data-vg="1"][data-f="sn"],[data-gi="1"][data-gf="sn"]').first; await f.click(); await a.pg.keyboard.type('SN1'); await a.pg.wait_for_timeout(300)
    await b.js("async i=>{var x=rec(i);x.geraete.unshift({id:'g0',name:'Receiver',sn:'',bem:''});touch(x,{now:true});await Local.flushAll()}", Z['a']); await ab(b); await ab(a); await a.pg.wait_for_timeout(600); await a.pg.keyboard.type('23'); await a.pg.wait_for_timeout(400)
    await a.js("async()=>{try{document.activeElement.blur()}catch(e){}await Local.flushAll()}"); await hin(2)
    z = [await g.js("I=>[rec(I.e).rows.map(function(r){return r.bezeichnung+'='+r.menge}).join(' '),rec(I.a).geraete.map(function(g){return g.name+'='+(g.sn||'')}).join(' ')]", Z) for g in (a, b)]
    soll(z == [['Schraube=9 Netzteil=1 Kabel=57 Stecker=1', 'Receiver= Fernseher= Soundbar=SN123']] * 2, 'Getippt, während vom anderen Gerät eine Zeile dazukam: Menge steht beim Kabel, Seriennummer bei der Soundbar %s' % z)
    st = [await g.js("()=>{var o={};Store.cases.forEach(c=>{if(/^(kunde|auftrag|einsatz|lager|eingang)$/.test(c.kind))o[c.id]=c.deleted?'weg':miText(miSicht(c))});return miText(o)}") for g in (a, b)]; soll(st[0] == st[1], 'Beide Geräte haben am Schluss denselben Stand')

async def zusammenfuehren(neu):
    'Kunden und Aufträge zusammenführen: Nichts bleibt am alten hängen, kein Geld und keine Arbeit geht verloren'
    g = await neu(); await g.firma_gruenden()
    I = await g.js("""async()=>{var t=newRec('kunde',{anrede:'Herr',vorname:'Hans',nachname:'Alt',strasse:'Hauptweg 1',plz:'3000',ort:'Bern',mobil:'079 111 11 11',kundenNr:'K-0007'});await new Promise(function(r){setTimeout(r,20)});
      var s=newRec('kunde',{anrede:'Herr',vorname:'Hans',nachname:'Alt',ort:'Bern',festnetz:'031 222 22 22',kundenNr:'K-0031',sprache:'fr',piva:'IT123',adressen:[{id:'ad1',bez:'Ferienhaus',strasse:'Seeweg 2',plz:'3800',ort:'Interlaken'}]});kTelSync(t);kTelSync(s);
      var L={auftrag:newRec('auftrag',{nr:'Z-1',kundeId:s.id,art:'reparatur',status:'offen',docs:[]}),vertrag:newRec('vertrag',{kundeId:s.id,titel:'Wartung',intervall:12,naechste:'2027-06-01',preis:200}),kaleintrag:newRec('kaleintrag',{kundeId:s.id,text:'Besuch',datum:'2027-01-10',zeit:'09:00'}),
        mailin:newRec('mailin',{id:'mz1',konto:'k1',inh:'team',kundeId:s.id,von:{n:'Hans Alt',a:'alt2@example.org'},an:[],betreff:'Frage',text:'Hallo',datum:Date.now(),anh:[]}),kdatei:newRec('kdatei',{kundeId:s.id,name:'Plan.pdf',typ:'application/pdf'})},o={};
      [t,s].concat(Object.keys(L).map(function(k){o[k]=L[k].id;return L[k]})).forEach(function(x){touch(x,{now:true})});await Local.flushAll();return {t:t.id,s:s.id,L:o}}""")
    await g.js("""I=>{S.stack=[];S.view='kunde';S.id=I.s;render();var b=document.createElement('button');b.dataset.act='k-merge';b.dataset.id=I.t;b.style.cssText='position:fixed;left:0;top:0;z-index:99999';document.body.appendChild(b);b.click();b.remove()}""", I); await g.pg.wait_for_timeout(400)
    await g.js("()=>{var b=[].slice.call(document.querySelectorAll('#scrim button')).filter(function(x){return /Zusammenführen/.test(x.textContent)})[0];if(b)b.click()}"); await g.pg.wait_for_timeout(700)
    z = await g.js("""I=>{var t=rec(I.t);return [!rec(I.s),Object.keys(I.L).filter(function(k){return (rec(I.L[k])||{}).kundeId!==I.t}).join(),t.kundenNr,t.sprache||'',t.piva||'',(t.adressen||[]).length]}""", I)
    soll(z == [True, '', 'K-0007', 'fr', 'IT123', 1], 'Kunden zusammengeführt: Auftrag, Wartungsvertrag, Kalender, E-Mail und Datei hängen am behaltenen Kunden; die ältere Kunden-Nr. bleibt; Fehlendes ist ergänzt %s' % z)
    PAAR = """async([sx,tx])=>{var k=recs('kunde')[0],n=recs('auftrag').length,t=newRec('auftrag',Object.assign({nr:'T-'+n,kundeId:k.id,art:'installation',status:'offen',docs:[]},tx)),s=newRec('auftrag',Object.assign({nr:'S-'+n,kundeId:k.id,art:'installation',status:'offen',docs:[]},sx));
      var m=newRec('mailin',{id:'mo'+n,konto:'k1',inh:'team',kundeId:k.id,auftragId:s.id,von:{n:'x',a:'x@example.org'},an:[],betreff:'x',text:'x',datum:Date.now(),anh:[]});[t,s,m].forEach(function(x){touch(x,{now:true})});await Local.flushAll();var g=amGrund(s,t);if(!g)auftraegeZusammen(s,t);await Local.flushAll();
      return [g,(t.rechnung||{}).anzahlung||0,vzBezahlt(t),teilSumme(t),((t.rechnung||{}).zahlungen||[]).map(function(z){return z.id}).join(),(t.arbeiten||[]).map(function(z){return z.id}).join(),(t.testgeraete||[]).length,t.notiz||'',m.auftragId===t.id,(s.arbeiten||[]).length+'/'+(s.teilrechnungen||[]).length+'/'+vzBezahlt(s)]}"""
    re_ = lambda extra: {**dict(positionen=[dict(text='Arbeit', menge=1, preis=1000, mw='inkl')], nr='', zahlungen=[]), **extra}
    z = await g.js(PAAR, [{'rechnung': re_({'anzahlung': 100, 'anzahlungAm': '2026-12-01'})}, {'rechnung': re_({'anzahlung': 50, 'anzahlungAm': '2026-12-10'})}]); soll(z[0] == '' and z[1] == 150, 'Aufträge zusammengeführt, beide mit Anzahlung: 100 + 50 = 150 %s' % z[:3])
    z = await g.js(PAAR, [{'vz': {'pct': 50, 'zahlungen': [{'id': 'vzS', 'chf': 300, 'datum': '2026-12-20', 'at': 1, 'von': 'Admin'}]}}, {'rechnung': re_({'anzahlung': 50, 'anzahlungAm': '2026-12-10'})}]); soll(z[0] == '' and z[1:3] == [350, 350], 'Vorauszahlung 300 des alten Auftrags zählt beim neuen mit (zusammen 350) %s' % z[:3])
    z = await g.js(PAAR, [{'rechnung': re_({'zahlungen': [{'id': 'z1', 'dt': '2026-12-20', 'betrag': 80, 'ref': ''}]}), 'arbeiten': [{'id': 'arb_1', 't': 'Montage', 'art': 'nachtraeglich', 'min': 90, 'datum': '2026-12-20'}], 'teilrechnungen': [{'id': 'tr1', 'betrag': 200, 'nr': 'R-1-T1', 'datum': '2026-12-15'}],
        'testgeraete': [{'id': 'tg1', 'name': 'Lautsprecher', 'preis': 500, 'status': 'test'}], 'notiz': 'Schlüssel beim Nachbarn'}, {'rechnung': re_({})}])
    soll(z[0] == '' and z[3:] == [200, 'z1', 'arb_1', 1, 'Schlüssel beim Nachbarn', True, '0/0/0'], 'Erfasste Arbeit, Teilrechnung, Zahlung, Testgerät, Notiz und zugeordnete E-Mail ziehen mit %s' % z)

async def kunde_loeschen(neu):
    'Kunde löschen: Es bleibt nichts Unsichtbares zurück (von Hand: seine Dateien; nach Ablauf der Frist: auch E-Mails und Kalender)'
    g = await neu(); await g.firma_gruenden()
    I = await g.js("""async()=>{var alt=Date.now()-21*365.25*864e5,roh=function(o){o.createdAt=alt;o.updatedAt=alt;o.dataChangedAt=alt;Store.cases.set(o.id,o);Local.put(o);return o};
      var k1=newRec('kunde',{anrede:'Herr',nachname:'Hand',ort:'Bern'}),f1=newRec('kdatei',{kundeId:k1.id,name:'Plan.pdf',typ:'application/pdf'}),m1=newRec('mailin',{id:'ml1',konto:'k1',inh:'team',kundeId:k1.id,von:{n:'x',a:'x@example.org'},an:[],betreff:'bleibt',text:'x',datum:Date.now(),anh:[]});
      roh({id:'kalt1',kind:'kunde',anrede:'Frau',nachname:'Frist',ort:'Chur'});roh({id:'aalt1',kind:'auftrag',nr:'A-0001',kundeId:'kalt1',art:'reparatur',status:'abgeschlossen',closedAt:alt,docs:[]});
      var L=[roh({id:'malt1',kind:'mailin',konto:'k1',inh:'team',kundeId:'kalt1',von:{n:'y',a:'y@example.org'},an:[],betreff:'alt',text:'y',datum:alt,anh:[]}),roh({id:'kealt1',kind:'kaleintrag',kundeId:'kalt1',text:'Besuch',datum:'2005-01-10'}),
        roh({id:'kdalt1',kind:'kdatei',kundeId:'kalt1',name:'Alt.pdf'}),roh({id:'moalt1',kind:'mailout',kundeId:'kalt1',auftragId:'aalt1',an:'y@example.org',betreff:'alt',at:alt}),roh({id:'tealt1',kind:'terminereignis',auftragId:'aalt1',typ:'verschoben',at:alt})];
      var sp=newRec('spese',{datum:todayISO(),betrag:10,text:'bleibt',fotos:[]});[k1,f1,m1,sp].forEach(function(x){touch(x,{now:true})});await Local.flushAll();
      return {k1:k1.id,f1:f1.id,m1:m1.id,sp:sp.id,alt:['kalt1','aalt1'].concat(L.map(function(x){return x.id})),kand:loeschKandidaten().map(function(x){return x.k.id})}}""")
    await g.js("""I=>{S.stack=[];S.view='kunde';S.id=I.k1;render();var b=document.createElement('button');b.dataset.act='k-del';b.dataset.id=I.k1;b.style.cssText='position:fixed;left:0;top:0;z-index:99999';document.body.appendChild(b);b.click();b.remove()}""", I); await g.pg.wait_for_timeout(400)
    await g.js("()=>{var b=[].slice.call(document.querySelectorAll('#scrim button')).filter(function(x){return /^Entfernen$/.test(x.textContent.trim())})[0];if(b)b.click()}"); await g.pg.wait_for_timeout(800)
    z = await g.js("I=>[!rec(I.k1),!rec(I.f1),!!rec(I.m1),!!rec(I.sp)]", I); soll(z == [True, True, True, True], 'Von Hand gelöscht: Der Kunde und seine Datei sind weg, die E-Mail und Fremdes bleiben %s' % z)
    await g.js("async()=>{await loeschAusfuehren();await Local.flushAll()}"); await g.pg.wait_for_timeout(800); r = await g.js("I=>I.alt.filter(function(id){return !!rec(id)})", I)
    soll(I['kand'] == ['kalt1'] and not r and await g.js("I=>!!rec(I.m1)&&!!rec(I.sp)", I), 'Löschung nach Ablauf der Frist: Kunde, Auftrag, E-Mails, Kalender, Datei und Terminereignis sind weg, Fremdes bleibt (übrig: %s)' % r)

async def geld_abschluss(neu):
    'Rechnungen kommen zum Abschluss: ein Teil gratis oder Gutschrift → eine Rechnung; alles vorausbezahlt → bezahlt; «Offene Forderungen» zeigt, was wirklich offen ist'
    g = await neu(); await g.firma_gruenden()
    z = await g.js("""async()=>{var s=settings();s.iban='CH9300762011623852957';s.firma='Test AG';s.kStrasse='Weg';s.kHausnr='1';s.kPlz='8000';s.kOrt='Zürich';s.mwst=8.1;s.reTeilen=true;saveSettings(s);   /* ab 2.39 ist «eine Rechnung» der Normalfall: hier wird das Trennen geprüft */
      var k=newRec('kunde',{anrede:'Herr',vorname:'Hans',nachname:'Geld',strasse:'Hauptweg 1',plz:'9490',ort:'Vaduz'}),out={},n=0,alt=Date.now()-60*864e5,altISO=isoOf(alt);
      var mk=function(pos,extra,auf){n++;var re=Object.assign({nr:'R-'+(50000+n),datum:todayISO(),positionen:pos,zahlungen:[]},extra||{});var au=newRec('auftrag',Object.assign({nr:String(50000+n),kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:re},auf||{}));touch(au,{now:true});S.id=au.id;return au};
      var raus=function(o){return Object.assign({versandt:1,versandAt:alt,verrechnetAt:alt,status:'verrechnet',versandLog:[{at:alt,stufe:0,via:'Post',to:''}],datum:altISO},o||{})};
      var zahle=function(au){var st=[];zrEintraege(rec(au.id)).filter(function(x){return !x.bezahlt&&x.offen>0&&!x.teil}).slice(0,1).forEach(function(x){var r=zahlAbgleich([{id:'B'+au.nr,dt:todayISO(),betrag:x.offen,cd:'CRDT',ccy:'',ref:x.ref,text:'',typ:'camt.054'}],zahlRechnungen());st.push(r[0].status);zahlAnwenden(r)});return st};
      /* 1. ein Teil ohne Betrag oder negativ */
      var F={gratis:[{text:'Anfahrt (Kulanz)',menge:1,preis:0,mw:'leist'},{text:'Kabel',menge:1,preis:50,mw:'inkl'}],gutschrift:[{text:'Montage',menge:1,preis:100,mw:'leist'},{text:'Gutschrift Altgerät',menge:1,preis:-20,mw:'inkl'}],
        kv:[{key:'kv:fee',text:'Gebühr Kostenvoranschlag',menge:1,preis:50,mw:'leist'},{key:'kv:anrech',text:'Anrechnung',menge:1,preis:-50,mw:'leist'},{text:'Netzteil',menge:1,preis:80,mw:'inkl'}],
        offen:[{text:'Montage',menge:1,preis:100,mw:'leist'},{text:'Ersatzteil',menge:1,preis:0,mw:'inkl',unbekannt:true}],beide:[{text:'Montage',menge:1,preis:100,mw:'leist'},{text:'Gerät',menge:1,preis:60,mw:'inkl'}]};
      out.teile={};for(var name in F){var au=mk(F[name],raus({datum:todayISO()})),re=au.rechnung,d=makeDoc(au,'rechnung',null,{stufe:0}),b=await docBytes(d);
        out.teile[name]={total:totals(re).total,nrs:reNrListe(au,re).length,split:mahnSplit(au,re),pdf:reSplitNoetig(d.snap),qr:d.snap.qr?d.snap.qr.amount:null,land:d.snap.qr&&d.snap.qr.db?d.snap.qr.db.land:'',seiten:(await PDFLib.PDFDocument.load(b)).getPageCount(),zahlbar:zrEintraege(au).filter(function(x){return x.offen>0}).length,st:name==='beide'?[]:zahle(au),bez:!!reBezahlt(rec(au.id).rechnung)}}
      /* 2. schon ganz bezahlt: gilt beim Verschicken als bezahlt */
      var P=function(){return [{text:'Kabel',menge:3,preis:50,mw:'inkl'}]},send=function(au){S.id=au.id;reMarkSent(au,{via:'Post'});var r=rec(au.id).rechnung;return [!!reBezahlt(r),r.bezahltAm||'']};out.voll={};
      var a1=mk(P(),{status:'entwurf',anzahlung:150,anzahlungAm:'2026-12-20'});out.voll.anzahlung=send(a1);
      var a2=mk(P(),{status:'entwurf',anzahlung:50,anzahlungAm:'2026-12-20'});out.voll.teilweise=send(a2);
      var a3=mk(P(),{status:'entwurf'},{art:'bestellung'});vzV(a3).pct=100;vzV(a3).zahlungen.push({id:'vzT1',chf:150,datum:'2026-12-18',at:Date.now(),von:'Test'});vzSyncRe(a3);touch(a3,{now:true});out.voll.voraus=send(a3);
      var a4=mk([{text:'Garantiearbeit',menge:1,preis:0,mw:'leist'}],{status:'entwurf'});out.voll.null_=send(a4)[0];
      var a5=mk(P(),{status:'entwurf'},{teilrechnungen:[{id:'tA',betrag:100,datum:'2026-12-10',bezahltAm:'2026-12-15'},{id:'tB',betrag:50,datum:'2026-12-12'}]});out.voll.teilOffen=send(a5);
      var x=zrEintraege(rec(a5.id)).filter(function(q){return q.tr&&!q.bezahlt})[0];zahlAnwenden(zahlAbgleich([{id:'BTR',dt:'2026-12-27',betrag:x.offen,cd:'CRDT',ccy:'',ref:x.ref,text:'',typ:'camt.054'}],zahlRechnungen()));out.voll.teilBank=[!!reBezahlt(rec(a5.id).rechnung),rec(a5.id).rechnung.bezahltAm||''];
      var a6=mk([{text:'Gerät',menge:1,preis:400,mw:'inkl'}],{status:'entwurf',anzahlung:500,anzahlungAm:'2026-12-20'}),t6=totals(a6.rechnung),g6=reGuthaben(a6,a6.rechnung,t6),s6=reGuthabenSatz('de',g6),d6=makeDoc(a6,'rechnung',null,{stufe:0});
      out.gut=[g6,briefVorschlag(a6,a6.rechnung,t6,settings()).indexOf(s6)>=0,d6.snap.guthaben||0,s6,(await PDFLib.PDFDocument.load(await docBytes(d6))).getPageCount()];
      /* 3. offene Forderungen */
      var vor=kennzahlen();mk(P(),raus({anzahlung:50,anzahlungAm:altISO}));mk(F.beide,raus({teilBezahlt:{d:altISO}}));mk(P(),raus(),{teilrechnungen:[{id:'q1',betrag:100,datum:altISO,bezahltAm:altISO}]});mk(P(),raus());
      var alt5=mk(P(),raus({anzahlung:150,anzahlungAm:'2026-10-20'})),nach=kennzahlen();out.offen=r2(nach.offen-vor.offen);out.geheilt=tbHeilen();out.alt=[!!reBezahlt(rec(alt5.id).rechnung),rec(alt5.id).rechnung.bezahltAm||''];
      await Local.flushAll();return out}""")
    T = z['teile']
    for name in ('gratis', 'gutschrift', 'kv', 'offen'):
        x = T[name]; soll(x['nrs'] == 1 and not x['split'] and not x['pdf'] and x['zahlbar'] == 1 and abs((x['qr'] or 0) - x['total']) < 0.005, 'Ein Teil ohne Betrag (%s): eine Rechnung, Zahlteil über das Total %.2f' % (name, x['total']))
        soll(x['st'] == ['passt'] and x['bez'], 'Nach der Zahlung gilt sie als bezahlt (%s)' % name)
    soll(abs(T['gutschrift']['total'] - 80) < 0.005 and T['gutschrift']['land'] == 'LI', 'Gutschrift wird abgezogen (80.00); Kunde in Vaduz trägt im Zahlteil das Land LI')
    soll(T['beide']['nrs'] == 2 and T['beide']['split'] and T['beide']['pdf'] and T['beide']['zahlbar'] == 3, 'Haben beide Teile einen Betrag, bleibt es bei zwei Teilen')
    V = z['voll']
    soll(V['anzahlung'] == [True, '2026-12-20'] and V['voraus'] == [True, '2026-12-18'] and V['null_'], 'Anzahlung oder Vorauszahlung deckt alles, oder Rechnung über 0.–: gilt beim Verschicken als bezahlt %s %s' % (V['anzahlung'], V['voraus']))
    soll(V['teilweise'] == [False, ''] and V['teilOffen'] == [False, ''], 'Bleibt etwas offen (Rest oder eine Teilrechnung), bleibt die Rechnung offen')
    soll(V['teilBank'] == [True, '2026-12-27'], 'Letzte Teilrechnung über die Bankdatei bezahlt: Die gedeckte Schlussrechnung gilt als bezahlt')
    soll(z['gut'][0] == 100 and z['gut'][1] and z['gut'][2] == 100 and z['gut'][4] >= 1, 'Anzahlung grösser als die Rechnung: Das Guthaben steht im Brief und auf der Rechnung («%s»)' % z['gut'][3])
    soll(abs(z['offen'] - 360) < 0.005, '«Offene Forderungen» zählt, was wirklich offen ist: 100 + 60 + 50 + 150 + 0 = 360.00 (zeigt %.2f)' % z['offen'])
    soll(z['geheilt'] == 1 and z['alt'] == [True, '2026-10-20'], 'Früher verschickte, ganz gedeckte Rechnung wird einmal nachgezogen %s %s' % (z['geheilt'], z['alt']))
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

async def sicher_speichern(neu):
    'Speichern und Backup: voller Speicher, Abbruch, viele Fotos, angefangener Text'
    g = await neu(); await g.firma_gruenden(); aid = await g.js("()=>{var k=newRec('kunde',{anrede:'Frau',nachname:'X'});return newRec('auftrag',{nr:'S-1',kundeId:k.id,art:'reparatur',status:'offen',docs:[],titel:'alt'}).id}"); await g.js("Local.q")
    await g.js("i=>{DB.idb.close();var a=rec(i);a.titel='nach Abbruch';touch(a,{now:true});return Local.q}", aid); await g.pg.reload(); await g.anmelden(); soll(await g.js("i=>rec(i).titel", aid) == 'nach Abbruch', 'Verbindung zur Datenbank weg: neu verbunden und gespeichert')
    await g.js("()=>{window.__put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('voll','QuotaExceededError')}}"); await g.js("i=>{var a=rec(i);a.titel='voll';touch(a,{now:true});return Local.q}", aid); await g.pg.wait_for_timeout(1200)
    soll('noch nicht gespeichert' in await g.js("(document.getElementById('spBalken')||{}).innerText||''"), 'Speicher voll: Die App sagt es'); await g.js("()=>{IDBObjectStore.prototype.put=window.__put}"); await g.warte("!document.getElementById('spBalken')&&!Local.offen.size", 60); await g.pg.reload(); await g.anmelden(); soll(await g.js("i=>rec(i).titel", aid) == 'voll', 'Platz geschaffen: von selbst nachgeholt')
    s = await g.js(FOTOS, 60); z = await g.js("async()=>{var m=0;(await DB.all('cases')).forEach(r=>{m=Math.max(m,r.ct.length)});return m}"); soll(z < 100000 and await g.js(FOTOSUMME) == s, 'Fotos liegen einzeln, die Datensätze bleiben klein (%d Zeichen)' % z)
    await g.js('()=>{BK_KLEIN=0}'); d = await sichern(g); L = open(d, encoding='utf-8').read().split('\n'); soll(json.loads(L[0]).get('dateien') == 60 and json.loads(L[-2]) == {'ende': 60}, 'Backup enthält alle 60 Fotos'); h = await aus_backup(neu, d, g.code); soll(await h.js(FOTOSUMME) == s, 'Aus dem Backup kommen alle Fotos unverändert zurück')
    await g.js("i=>noteAdd(i,null,'notiz')", aid); await g.pg.wait_for_timeout(400); await g.pg.type('#scrim textarea', 'Schlüssel beim Nachbarn holen, vorher anrufen.'); await g.js("lockApp('Automatisch gesperrt')"); await g.anmelden(); await g.warte("!!document.querySelector('#entw0')", 20); soll('Nachbarn' in await g.pg.input_value('#entw0'), 'Mitten im Schreiben gesperrt: Der Text ist wieder da')

async def zweite_kopie(neu):
    'Fast voller Speicher: Das System löscht die Datenbank, die App holt alles zurück'
    LEER = "async()=>{var f=n=>new Promise((j,k)=>{var q=indexedDB.deleteDatabase(n);q.onsuccess=j;q.onerror=q.onblocked=k});await f('servicemappe-faelle');await f('servicemappe-dateien');await DB.lauf(()=>{});return true}"
    g = await neu(ordner=True); await g.firma_gruenden(); s = await g.js(FOTOS, 20); await g.js("()=>{newRec('kunde',{vorname:'Anna',nachname:'Äöü 日本 😀',ort:'Bern'})}"); FERTIG = "KOP.stand==='an'&&!KOP.warte.length&&DAT.an&&DAT.da.size===20&&[...DAT.da.values()].every(m=>m.o)"; await g.warte(FERTIG, 60)
    ST = "()=>JSON.stringify([...Store.cases.values()].filter(c=>c.id!=='protokoll').map(c=>[c.id,c.updatedAt,JSON.stringify(c).length]).sort())"; vor = await g.js(ST); o = os.path.join(g.ordnerApp, 'zweitkopie'); soll(len(os.listdir(os.path.join(o, 'dat'))) == 20, 'Zweite Kopie im Ordner der App, auch die 20 Fotos')
    alles = ''.join(open(os.path.join(o, n), encoding='utf-8').read() for n in os.listdir(o) if n.startswith('k')); soll('Anna' not in alles and 'Reparatur' not in alles, 'Kunden und Aufträge stehen dort nur verschlüsselt')
    await g.js(LEER); await g.warte('LEER.n===1&&!LEER.p', 30); await g.pg.wait_for_timeout(300); soll('Speicher fast voll' in await g.text(), 'Mitten in der Arbeit geleert: Die App sagt es'); await g.js('()=>closeDialog()'); await g.pg.reload(); await g.anmelden(); soll(await g.js(ST) == vor and await g.js(FOTOSUMME) == s, '… und hat alles zurückgeholt, auch die Fotos'); await g.warte(FERTIG, 60)
    await g.js("()=>lockApp('Automatisch gesperrt')"); await g.pg.wait_for_timeout(500); await g.js(LEER); await g.warte('LEER.n===1&&!LEER.p', 30); await g.pg.reload(); await g.anmelden(); soll(await g.js(ST) == vor and await g.js(FOTOSUMME) == s, 'Gesperrt geleert: alles zurück'); await g.pg.wait_for_timeout(1800); await g.js("()=>{if(document.querySelector('#scrim'))closeDialog()}")
    await g.warte(FERTIG, 60); await g.js("async()=>{DAT.da.forEach(m=>{m.t-=2*864e5;m.o=1});await KOD.lauf();DAT.merk.clear();DAT.mn=0}"); soll(await g.js(FOTOSUMME) == s and await g.js("async()=>DAT.lauf(i=>dbAnfrage(i.transaction('d').objectStore('d').count()))") == 0, 'Nach einem Tag liegen die Fotos nur noch im Ordner und lassen sich öffnen')
    d = await sichern(g); h = await aus_backup(neu, d, g.code); soll(await h.js(FOTOSUMME) == s, 'Backup enthält sie trotzdem'); await h.js(LEER); await h.warte('LEER.n===1&&!LEER.p', 30); await h.pg.reload(); await h.anmelden(); soll(await h.js("recs('auftrag').length") == await g.js("recs('auftrag').length") and await h.js("recs('kunde').length") > 1, 'Im Browser ohne Ordner: Die Datensätze schreibt die App neu, solange sie offen ist')
    await g.js("()=>DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])"); soll(not os.path.isdir(o) or not [n for n in os.listdir(o) if n.startswith('k')], 'Gerät zurückgesetzt: Die Kopie ist auch weg'); await g.pg.reload(); await g.pg.wait_for_selector('[data-act="oeff-neu-team"]', timeout=30000)

async def rechnung_folgt(neu):
    'Rechnung folgt dem Auftrag: Material gelöscht, später dazu, zwei Personen am selben Servicegang; Zahlungen aus der Bankdatei'
    a = await neu(); await a.firma_gruenden(); weg = '/sync3.php'; SYNC.pop(weg, None)
    await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;s.iban='CH9300762011623852957';s.kStrasse='Dorfstrasse';s.kHausnr='1';s.kPlz='8000';s.kOrt='Zürich';s.firma='Test AG';s.reTeilen=true;saveSettings(s)}", URL.replace('/app.html', weg)); d = await sichern(a); b = await aus_backup(neu, d, a.code); ab = lambda g: g.js("srvAbgleich(false)")
    await a.js("()=>{var k=newRec('kunde',{anrede:'Frau',nachname:'Muster',strasse:'Weg 1',plz:'8000',ort:'Zürich'}),x=newRec('auftrag',{nr:'A-00077',kundeId:k.id,art:'reparatur',status:'offen',docs:[]}),e=neuerEinsatz(x,'SF',null,'laufend');e.rows=[{bezeichnung:'Kabel',menge:'1',preis:'10',mw:'inkl'},{bezeichnung:'Stecker',menge:'2',preis:'20',mw:'inkl'},{bezeichnung:'Dose',menge:'1',preis:'30',mw:'inkl'}];touch(e);ensureRechnung(x);touch(x)}")
    for g in (a, b, a): await ab(g)
    POS = "()=>{go('auftrag',{id:recs('auftrag')[0].id,asec:'rech'});return recs('auftrag')[0].rechnung.positionen.filter(p=>/:m/.test(p.key||'')).map(p=>p.text+' '+p.menge+'x'+p.preis).sort()}"
    await a.js("()=>{var e=recs('einsatz')[0];e.rows.splice(0,1);touch(e,{now:true});e.zeit.segs=[{start:1000,stop:5000,uid:'a'}];touch(e,{now:true})}"); await b.pg.wait_for_timeout(30); await b.js("()=>{var e=recs('einsatz')[0];e.rows.push({bezeichnung:'Lampe',menge:'1',preis:'99',mw:'inkl'});e.zeit.segs=[{start:2000,stop:7000,uid:'b'}];touch(e,{now:true})}")
    for g in (a, b, a, b): await ab(g)
    z = [await g.js(POS) for g in (a, b)]; soll(z[0] == z[1] == ['Dose 1x30', 'Lampe 1x99', 'Stecker 2x20'], 'Gelöschtes weg, Neues drauf, nichts doppelt: %s' % z[0]); soll(await a.js("recs('einsatz')[0].zeit.segs.length") == 2, 'Beide Zeitmessungen sind da')
    await a.js("()=>document.querySelector('[data-act=\"rp-del\"][data-i=\"'+recs('auftrag')[0].rechnung.positionen.findIndex(p=>/Lampe/.test(p.text))+'\"]').click()"); await a.pg.wait_for_timeout(250); await a.js("()=>document.getElementById('wegJa').click()"); await a.pg.wait_for_timeout(200); soll(not any('Lampe' in x for x in await a.js(POS)), 'Auf der Rechnung gelöscht: bleibt weg')
    r = await a.js("""async()=>{var x=recs('auftrag')[0],e=recs('einsatz')[0];e.zeit.segs=[{start:0,stop:3600000,uid:'a'}];e.zeit.ansatz=100;touch(e);x.status='abgeschlossen';touch(x);var q=[],alt=QRB.payload;QRB.payload=function(d){q.push({ref:d.ref,betrag:d.amount});return alt.call(QRB,d)};var d=await docCreate(x,'rechnung',null,false,{silent:true,noMask:true});if(!q.length)await docBytes(d);QRB.payload=alt;
      var g={};q=q.filter(y=>{if(g[y.ref])return false;g[y.ref]=1;return true});var E=q.map((y,i)=>({id:'b'+i,dt:todayISO(),betrag:y.betrag,cd:'CRDT',ccy:'CHF',ref:zahlNormRef(y.ref),text:'',typ:'camt.054'})),L=zahlAbgleich(E,zahlRechnungen());zahlAnwenden(L);return [q.length,L.map(y=>y.status),!!x.rechnung.bezahltAt,x.docs.slice(-1)[0].snap.rechnung.positionen.length]}""")
    soll(r[0] == 2 and set(r[1]) == {'passt'} and r[2], 'Rechnung mit Arbeit und Material: Beide Zahlungen aus der Bankdatei gefunden, bezahlt %s' % r)

async def nacht_und_monat(neu):
    'Zeiterfassung: Schicht über Mitternacht, Saldo geht in den nächsten Monat mit'
    def uhr(j, m, t, h, mi): import zoneinfo; return int((datetime.datetime(j, m, t, h, mi, tzinfo=zoneinfo.ZoneInfo(PRUEF_ZONE)).timestamp() - time.time()) * 1000) - (pruef_versatz() if PRUEF_TAG else 0)
    g = await neu(); u = uhr(2027, 1, 6, 0, 40); await g.ctx.add_init_script(UHR % (u, u)); await g.pg.reload(); await g.firma_gruenden()
    i = await g.js("""()=>{var u=newRec('benutzer',{name:'Max',role:'mitarbeiter'});Auth.user={id:u.id,name:'Max',role:'mitarbeiter'};var r=zeEnsure(u.id,'2026-12','Max'),d;for(d=1;d<=31;d++){var x='2026-12-'+pad2(d);if(zePersonArbeitstag(x,u.id))r.days[x]={beginn:'08:00',ende:'17:30',pausen:[{von:'12:00',bis:'12:45'}]}}touch(r);
      r=zeEnsure(u.id,'2027-01','Max');r.days['2027-01-05']={beginn:'20:00',pausen:[{von:'23:50',bis:'00:10'}]};touch(r);S.stack=[];S.view='home';S.tab='zeit';render();return u.id}"""); await g.pg.wait_for_timeout(300)
    soll(await g.js("()=>[].some.call(document.querySelectorAll('[data-act=\"ze-punch\"][data-p=\"ende\"]'),b=>b.dataset.d==='2027-01-05')"), 'Nach Mitternacht lässt sich die Schicht von gestern beenden'); await g.js("()=>document.querySelector('[data-act=\"ze-punch\"][data-p=\"ende\"]').click()"); await g.pg.wait_for_timeout(200)
    r = await g.js("u=>[zeArbeitMin(zeDay(zeRec(u,'2027-01'),'2027-01-05')),zeMonth(u,'2026-12').neu,zeMonth(u,'2027-01').vor,zeArbeitMin({beginn:'08:00',ende:'07:00',pausen:[]})]", i); soll(r[0] == 260 and r[1] == r[2] and r[1] > 0 and r[3] == 0, '20:00 bis 00:40 mit Pause sind 4:20 Stunden; der Saldo vom Dezember steht im Januar %s' % r)

async def eigene_codes(neu):
    'Backup mit eigenen Codes: auf einem leeren Gerät sind auch die Fotos da'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{CD={inh:null,bil:null,dep:false,neu:cdErzeugen()};cdSchritt3()}"); c = await g.js("CD.neu"); await g.pg.fill('#cdGs2', c['gs']); await g.pg.fill('#cdWk2', c['wk']); await g.pg.click('#cdGo'); await g.warte("/Codes geändert/.test(document.body.innerText)", 60); await g.js("()=>closeDialog()"); await g.js("async c=>{if(!nfBereit())await inhEinrichten(c)}", c['wk'])
    s = await g.js(FOTOS, 10); await g.js("()=>{exportJson()}")
    for _ in range(120):
        d = [z for n, z in g.dateien.items() if n.startswith('Backup_')]
        if d: break
        await g.pg.wait_for_timeout(250)
    h = await neu(); await h.tippe('[data-act="add-used"]'); await h.pg.set_input_files('#updBk', d[-1]); await h.pg.wait_for_timeout(600); await h.pg.fill('#updRc', c['wk']); await h.tippe('[data-act="upd-go"]'); await h.warte("/Backup eingespielt/.test(document.body.innerText)", 120); await h.anmelden(); soll(await h.js(FOTOSUMME) == s, 'Alle Fotos zurück')

async def mahnungen(neu):
    'Mahnungen in allen Sprachen: kein deutscher Rest, keine Gebühr und kein Zins, die niemand eingetragen hat'
    g = await neu(); await g.firma_gruenden(); await g.beispiele(); w = await g.js("(()=>{var s=settings();return [s.mahnGebuehr,s.eurKurs,s.kvGebAnsatzA,s.kvGebWerkstatt,s.kvGebBestellung].map(Number)})()"); soll(not any(w), 'Neue Firma: keine Gebühr und kein Euro-Kurs von Haus aus')
    R = await g.js("""()=>{var A=recs('auftrag').filter(a=>a.rechnung&&(a.rechnung.positionen||[]).length)[0],re=A.rechnung,out=[],alt=DOCLG,k=kundeOf(A);re.datum='2025-06-01';re.status='offen';delete re.bezahltAt;re.mahnAt={1:Date.parse('2025-08-01'),2:Date.parse('2025-09-01')};
      for(const land of ['CH','DE'])for(const [geb,zins] of [[0,5],[40,0]]){var s=settings();s.land=land;s.mahnGebuehr=geb;s.verzugPct=zins;saveSettings(s);settings();
        for(const l of ['de','en'].concat(Object.keys(DOC_I18N).filter(l=>l!=='en')))for(const st of [2,3]){DOCLG=l;if(k)k.sprache=l;A.sprache=l;re.mahnstufe=st;var s2=settings(),tt=totals(re),en=l==='en',b=en?mahnVorschlagEn(A,re,tt,s2,st,'2026-12-31'):mahnVorschlag(A,re,tt,s2,st,'2026-12-31'),r=en?mahnRechtEn(st,'2026-12-31'):mahnRecht(st,'2026-12-31');
          if(!en&&l!=='de'){b=docTxtL(b);r=docTxtL(r)}out.push([land+' '+l+' '+st+'. Mahnung, Gebühr '+geb+', Zins '+zins,l,geb,b+' | '+r+' | '+rechnungMailText(A,st)])}}DOCLG=alt;return out}""")
    schlecht = [n + ': ' + x[:120] for n, l, geb, x in R if re.search(r'undefined|NaN|\[object|CHF 0\.00|\b0 ?%|%0\b', x) or l not in ('de', 'af') and re.search(r'\b(und|der|die|das|wir|nicht|Mahnung|Zahlung|Mahngebühr|Verzugszins|offen|bitte|Rechnung|damit)\b', x) or not geb and l in ('de', 'en') and re.search('Mahngebühr|reminder fee', x)]
    soll(len(R) == 264 and not schlecht, '%d Mahnungen in 33 Sprachen stimmen%s' % (len(R), '' if not schlecht else ', auffällig: ' + ' · '.join(schlecht[:3])))
async def doppelt(neu):
    'Zweimal schnell angetippt: Das zweite Mal trifft nichts Neues, Ziffern und Kästchen gehen wie immer'
    g = await neu(); await g.firma_gruenden(); await g.beispiele(); await g.js("()=>{window.__d=0;saveFile=async()=>{__d++;return true}}")
    async def zweimal(sel, pause):
        l = g.pg.locator(sel).first; await l.scroll_into_view_if_needed(); await g.pg.wait_for_timeout(150); b = await l.bounding_box(); x, y = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
        await g.pg.mouse.click(x, y); await g.pg.wait_for_timeout(pause); await g.pg.mouse.click(x, y); await g.pg.wait_for_timeout(500)
    await g.js("()=>{S.stack=[];navTo('mehr')}"); await g.pg.wait_for_timeout(300); await g.js(KACHEL_AUF, '.mrow[data-act="sync"]'); await g.pg.wait_for_timeout(600); await zweimal('.mrow[data-act="sync"]', 90); soll(await g.js("__d===0&&!!document.querySelector('#scrim')"), 'Fenster geht auf, der Knopf darunter wird nicht getroffen')
    zahl = "recs('einsatz').length+recs('auftrag').length"; v = await g.js("(()=>{closeDialog();S.stack=[];go('auftrag',{id:recs('auftrag').filter(x=>x.status!=='abgeschlossen')[0].id});S.asec='termine';render();return %s})()" % zahl); await g.pg.wait_for_timeout(300)
    await g.js(KACHEL_AUF, '[data-act="sg-wahl"]'); await g.pg.wait_for_timeout(600); await zweimal('[data-act="sg-wahl"]', 90); soll(await g.js(zahl) == v, 'Neuer Servicegang: nichts aus Versehen angelegt'); await g.js("()=>{if(document.querySelector('#scrim'))closeDialog();wrOeffnen('')}"); await g.pg.wait_for_timeout(300)
    await zweimal('.wrk[data-k="1"]', 80); soll(await g.js("WR.ausdruck") == '11', 'Rechner nimmt dieselbe Ziffer zweimal'); await g.js("()=>{closeDialog();openDialog('<h2>T</h2><label id=\"l1\"><input type=\"checkbox\" id=\"c1\"> Innen</label>')}"); await g.pg.wait_for_timeout(600); await g.pg.click('#l1'); soll(await g.js("document.querySelector('#c1').checked"), 'Kästchen über den Titel anhaken')
    await g.js("()=>{closeDialog();openDialog('<h2>T</h2><input id=\"f1\"><input id=\"f2\" type=\"password\"><button id=\"b1\">Weiter</button>');b1.onclick=()=>setTimeout(()=>f1.focus(),60);setTimeout(()=>f1.focus(),700)}"); await g.pg.wait_for_timeout(500); await g.pg.click('#f2'); await g.pg.keyboard.type('geheim', delay=90); soll(await g.js("f1.value+'|'+f2.value") == '|geheim', 'Der Cursor springt beim Tippen nicht in ein anderes Feld')
    await g.pg.click('#b1'); await g.pg.wait_for_timeout(250); soll(await g.js("document.activeElement===f1"), 'Nach einem Knopf darf er springen')
async def allein(neu):
    'Allein im Betrieb: eigene Zeiterfassung ohne Mitarbeitende'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{S.stack=[];navTo('zeit')}"); await g.pg.wait_for_timeout(500); t = await g.text(); soll('Keine Mitarbeiter' not in t and await g.js("!!document.querySelector('[data-act^=\"ze-\"],[data-act^=\"stempel\"],[data-act^=\"zs-\"]')"), 'Die eigene Karte ist da: ' + t[:120])

async def ausland(neu):
    'Firmen im Ausland: Rundung auf 5 Rappen nur in Franken, ganze Beträge ohne Kommastellen, Bankverbindung ohne IBAN, Zeile unter dem Firmennamen, lange Wörter, Brief zur Anzahlung in allen Sprachen'
    g = await neu(); await g.firma_gruenden()
    TXT = "const TXT=async b=>{let x='';const lib=await PDFV.load();const doc=await lib.getDocument({data:b.slice()}).promise;for(let p=1;p<=doc.numPages;p++){const pg=await doc.getPage(p),tc=await pg.getTextContent();x+=tc.items.map(q=>q.str).join(' ')+' ¶ '}return x.replace(/\\s+/g,' ')};"
    # 1. Rundung und ganze Beträge
    z = await g.js("""async()=>{var o={},W={CHF:['CH',8.1],NGN:['NG',7.5],ZAR:['ZA',15],EUR:['DE',19],JPY:['JP',10],XOF:['NE',19]};
      for(var c in W){var s=settings();s.land=W[c][0];s.waehrung=c;s.mwst=W[c][1];saveSettings(s);CURC.v=null;CURC.at=0;var fd=curFD(c),e=Math.pow(10,fd),x=7+c.charCodeAt(0),r=function(m){x=(x*1103515245+12345)%2147483648;return Math.floor(x/2147483648*m)},bad=0,rund=0,n5=0;
        for(var n=0;n<120;n++){var pos=[],np=1+r(4);for(var i=0;i<np;i++)pos.push({text:'P',menge:[1,2,0.5,1.25,7][r(5)],preis:fd?(1+r(999999))/100:1+r(99999),mw:['inkl','exkl','leist'][r(3)]});
          var t=totals({positionen:pos,rabatt:[0,0,5,10][r(4)]});['total','totalRaw','mwstTotal','nettoTotal','exkl','leist'].forEach(function(k){if(Math.abs(t[k]*e-Math.round(t[k]*e))>1e-6)bad++});
          if(Math.abs(r2(t.nettoTotal+t.mwstTotal)-t.totalRaw)>1e-6)bad++;if(Math.abs(t.rundung)>1e-9)rund++;if(Math.round(t.total*100)%5===0)n5++}
        o[c]=[fd,bad,rund,n5,vzRund(61.725),vkR05(61.725)]}
      var s0=settings();s0.land='CH';s0.waehrung='CHF';s0.mwst=8.1;saveSettings(s0);CURC.v=null;CURC.at=0;return o}""")
    soll(z['CHF'][1] == 0 and z['CHF'][3] == 120 and z['CHF'][2] > 40 and z['CHF'][4:] == [61.7, 61.75], 'Franken: jedes Total auf 5 Rappen abgerundet; die Vorauszahlung in Prozent wird seit 2.41 ab- statt aufgerundet %s' % z['CHF'])
    soll(all(z[c][1] == 0 and z[c][2] == 0 and z[c][3] < 90 and z[c][4] == 61.73 for c in ('NGN', 'ZAR', 'EUR')), 'Naira, Rand, Euro: Total auf den Rappen genau, keine Rundungszeile %s' % [z[c] for c in ('NGN', 'ZAR', 'EUR')])
    soll(all(z[c][0] == 0 and z[c][1] == 0 and z[c][2] == 0 and z[c][4:] == [61, 62] for c in ('JPY', 'XOF')), 'Yen und CFA-Franc: ganze Beträge (Vorauszahlung seit 2.41 abgerundet) %s' % [z[c] for c in ('JPY', 'XOF')])
    # 2. Bankverbindung als Text, Zeile unter dem Firmennamen, Dokumente von früher
    z = await g.js("async()=>{" + TXT + """var o={};o.frei=[bankFrei('GTBank 0123456789','NG'),bankFrei('0123456789','NG'),bankFrei('DE89 3704 0044 0532 0130 01','DE'),bankFrei('DE89 3','DE'),bankFrei('GTBank 0123456789','CH'),bankFrei('abc','NG')];
      FD=fdNeu();firmaDialog();await new Promise(r=>setTimeout(r,300));var sel=document.querySelector('#scrim [data-fd="land"]');sel.value='NG';sel.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,400));o.vorwahl=FD.mw;document.querySelector('#scrim [data-act="fd-mw"][data-v="1"]').click();await new Promise(r=>setTimeout(r,300));o.landSatz=[num(document.querySelector('#scrim [data-fd="satz"]').value),LAND_SATZ.NG];
      o.lab=[].slice.call(document.querySelectorAll('#scrim .fld')).filter(l=>l.querySelector('[data-fd="iban"]')).map(l=>l.querySelector('.lab').textContent)[0];
      var F={firma:'Adeyemi Repairs Ltd',strasse:'Market Road',nr:'12',plz:'100001',ort:'Lagos',iban:'GTBank, Acct 0123456789',satz:'7.5'};for(var k in F){var e=document.querySelector('#scrim [data-fd="'+k+'"]');e.value=F[k];e.dispatchEvent(new Event('input',{bubbles:true}))}
      document.querySelector('#scrim [data-act="fd-ok"]').click();await new Promise(r=>setTimeout(r,700));o.offen=!!document.querySelector('#scrim [data-fd="firma"]');var s=settings();s.waehrung='NGN';saveSettings(s);CURC.v=null;CURC.at=0;
      o.st=[s.iban,s.firmaZeile,LAND(),CUR()];
      var ku=newRec('kunde',{anrede:'Herr',vorname:'Chidi',nachname:'Okafor',strasse:'Allen Avenue 5',plz:'100271',ort:'Ikeja',sprache:'en'}),au=newRec('auftrag',{nr:'88201',kundeId:ku.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:{nr:'R-88201',datum:todayISO(),status:'entwurf',positionen:[{text:'Power supply',menge:1,einheit:'Stk.',preis:1500.03,mw:'exkl'}],zahlungen:[]}});touch(au,{now:true});S.id=au.id;
      var d=makeDoc(au,'rechnung',null,{stufe:0}),alt=JSON.parse(JSON.stringify(d));delete alt.snap.r5;delete alt.snap.zs;o.pdf=await TXT(await docBytes(d));o.pdfAlt=await TXT(await docBytes(alt));o.r5=[d.snap.r5,R5ALT,totals(au.rechnung).total];
      var ubl='';try{sbParts(au).forEach(p=>{var u=sbUbl(au,p);ubl+=typeof u==='string'?u:(u.xml||JSON.stringify(u))})}catch(x){ubl='F '+x.message}o.ubl=/GTBANK/i.test(ubl)&&/PayeeFinancialAccount/.test(ubl);
      go('auftrag',{id:au.id,asec:'rech'});await new Promise(r=>setTimeout(r,800));var app=document.querySelector('#app');o.hin=[].slice.call(app.querySelectorAll('p.hint')).map(p=>p.textContent).filter(t=>/QR-Zahlteil/.test(t)).length;o.dl=[].slice.call(app.querySelectorAll('.rpz .lab')).map(e=>e.textContent.trim()).filter(t=>/CHF|NGN/.test(t));
      closeDialog();S.stack=[];S.view='home';S.tab='admin';S.admDir='fin';S.admSub='firma';render();await new Promise(r=>setTimeout(r,500));o.feld=!!document.querySelector('#app [data-set="firmaZeile"]');
      var i=document.createElement('input');i.dataset.set='firmaZeile';i.value='Phone & Laptop Repairs';setField(i);o.sig=mailSignatur().join(' | ');o.pdf2=await TXT(await docBytes(makeDoc(au,'rechnung',null,{stufe:0})));
      var s2=settings();s2.firmaZeile=DEFAULT_SETTINGS.firmaZeile;saveSettings(s2);o.heil=[zeileHeilen()];lsSet('davidsapp.uilang','en');uiRefresh();o.heil.push(zeileHeilen(),settings().firmaZeile);lsSet('davidsapp.uilang','de');uiRefresh();return o}""")
    soll(z['frei'] == [True, True, False, False, False, False], 'Freier Text gilt nur im Ausland und nie für eine (halb getippte) IBAN %s' % z['frei'])
    soll(z['lab'] == 'IBAN oder Bankverbindung (für Zahlungen)' and not z['offen'] and z['st'] == ['GTBank, Acct 0123456789', '', 'NG', 'NGN'], 'Firma in Nigeria: Bankverbindung als Text gespeichert, keine Vorgabe-Zeile unter dem Namen %s' % z['st'])
    soll(z['vorwahl'] is None and z['landSatz'][0] == z['landSatz'][1] and z['landSatz'][0] > 0, 'Mit oder ohne MWST ist nicht vorgewählt; nach «Ja» steht der Steuersatz des Landes da %s %s' % (z['vorwahl'], z['landSatz']))
    soll("Total NGN 1,612.53" in z['pdf'] and '– 0.03' not in z['pdf'] and 'GTBank, Acct 0123456789.' in z['pdf'] and 'IBAN' not in z['pdf'] and 'Verkauf' not in z['pdf'], 'Rechnung in Naira: genaues Total, Bankverbindung wie eingetragen %s' % z['pdf'][-200:])
    soll("Total NGN 1'612.50" in z['pdfAlt'] and '– 0.03' in z['pdfAlt'] and z['r5'] == [0, 0, 1612.53], 'Ein Dokument von vor dem Update sieht aus wie damals (auf 0.05 gerundet, Schweizer Schreibweise) %s' % z['r5'])
    soll(not z['ubl'] and z['hin'] == 0 and z['dl'] and all('NGN' in x for x in z['dl']), 'E-Rechnung ohne Text als Konto, kein Hinweis auf den QR-Zahlteil, «Preis NGN» am Handy %s' % z['dl'][:2])
    soll(z['feld'] and 'Phone & Laptop Repairs' in z['sig'] and 'Phone & Laptop Repairs' in z['pdf2'], 'Zeile unter dem Firmennamen: Feld unter Admin › Firma, steht auf Rechnung und in der E-Mail-Signatur')
    soll(z['heil'] == [0, 1, ''], 'Die deutsche Vorgabe-Zeile verschwindet im Ausland von selbst, sobald die App nicht deutsch eingestellt ist %s' % z['heil'])
    # 3. Brief zur Anzahlung beim Verkauf in allen Sprachen
    z = await g.js("async()=>{" + TXT + """var o={};for(const l of APP_LANGS.map(x=>x[0])){var k=newRec('kunde',{anrede:'Frau',vorname:'Ngozi',nachname:'Eze',strasse:'Allen Avenue 5',plz:'100271',ort:'Ikeja',sprache:l});touch(k,{now:true});
      var a=newRec('auftrag',{kundeId:k.id,art:'verkauf',status:'offen',nr:'V-'+l,docs:[],bestellung:{rows:[{text:'Inverter',menge:'1',preis:180000.35,mw:'inkl'}],status:'ausstehend'},verkauf:{zahlArt:[],heim:true,teil:false,rabatt:0,zahlungen:[],links:[],notiz:''}});touch(a,{now:true});
      try{o[l]=await TXT(await vkBriefPdf(a))}catch(e){o[l]='!! '+e.message}}return o}""")
    de = re.compile(r'\b(und|ist|nicht|mit|für|oder|wird|bitte|Bitte|Ihre?[nrms]?|Ihnen|wir|Wir|uns|Anzahlung|Restbetrag|Kaufpreis|Vermerk|Lieferung|Zahlung|Grüsse|geehrte)\b')
    rest = [(l, de.search(t).group(0)) for l, t in z.items() if l != 'de' and de.search(t)] + [(l, 'Bank fehlt') for l, t in z.items() if 'GTBank, Acct 0123456789' not in t or t.startswith('!!')]
    soll(len(z) == 33 and not rest and 'Zahlung an: Adeyemi Repairs Ltd, GTBank, Acct 0123456789, Vermerk V-de.' in z['de'] and 'also NGN 90' in z['de'], 'Brief zur Anzahlung in 32 Sprachen, ohne deutschen Rest, mit Bankverbindung %s' % rest[:3])
    # 4. Lange Wörter: untere Leiste und Reiter
    for br in (360, 412):
        h = await neu(breite=br); await h.firma_gruenden(); await h.beispiele()
        z = await h.js("""async()=>{var o={},L=APP_LANGS.map(x=>x[0]);for(const l of L){lsSet('davidsapp.uilang',l);uiRefresh();await new Promise(r=>setTimeout(r,150));navFit();
          var R=[].slice.call(document.querySelectorAll('.bnav button')).filter(e=>e.offsetParent).map(e=>e.querySelector('span')).filter(Boolean).map(sp=>({t:sp.textContent,r:sp.getBoundingClientRect(),b:sp.parentNode.getBoundingClientRect(),k:sp.scrollWidth>sp.clientWidth+1,f:parseFloat(getComputedStyle(sp).fontSize)})),bad=[];
          R.forEach((x,i)=>{var st=false;R.forEach((y,j)=>{if(i!==j&&x.r.left<y.r.right-0.5&&y.r.left<x.r.right-0.5)st=true});if(st||x.k||x.r.width-x.b.width>0.5||x.f<9)bad.push(x.t+' '+x.f)});if(bad.length)o[l]=bad}
          lsSet('davidsapp.uilang','de');uiRefresh();await new Promise(r=>setTimeout(r,150));navFit();o._de=[].slice.call(document.querySelectorAll('.bnav button span')).filter(e=>e.offsetParent).map(e=>parseFloat(getComputedStyle(e).fontSize));return o}""")
        de_fs = z.pop('_de'); soll(not z and de_fs and min(de_fs) == 12.5, 'Untere Leiste bei %d Punkten Breite: in allen Sprachen hat jede Beschriftung Platz (%s), Deutsch unverändert' % (br, json.dumps(z, ensure_ascii=False)[:200]))
        aid = await h.js("()=>recs('auftrag').filter(x=>x.rechnung)[0].id"); bad = []
        for l in ('zu', 'fi', 'xh'):
            await h.js("l=>{lsSet('davidsapp.uilang',l);uiRefresh()}", l); await h.pg.wait_for_timeout(200)
            for sec in ('rech', 'verlauf'):
                await h.js("([i,s])=>{closeDialog();go('auftrag',{id:i,asec:s})}", [aid, sec]); await h.pg.wait_for_timeout(1500)
                m = await h.js("""()=>{var st=document.querySelector('.subtabs'),c=st&&st.querySelector('[aria-current="page"]');if(!c)return null;var a=st.getBoundingClientRect(),b=c.getBoundingClientRect();return b.left>=a.left-1&&b.right<=a.right+1}""")
                if not m: bad.append(l + '/' + sec)
        await h.js("()=>{lsSet('davidsapp.uilang','de');uiRefresh()}")
        soll(not bad, 'Breite %d: der gewählte Reiter des Auftrags ist ganz sichtbar (isiZulu, Finnisch, isiXhosa) %s' % (br, bad)); soll(not h.fehler, 'keine Programmfehler %s' % h.fehler[:2])
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])


async def landesart(neu):
    'Anderes Land, Zahlen nach Landesart, Fenster mit «Speichern» bei zwei Geräten, gemahnte Zahlung aus der Bankdatei, schmale Bildschirme, schneller Start'
    g = await neu(); await g.firma_gruenden()
    TXT = "const TXT=async b=>{let x='';const lib=await PDFV.load();const doc=await lib.getDocument({data:b.slice()}).promise;for(let p=1;p<=doc.numPages;p++){const pg=await doc.getPage(p),tc=await pg.getTextContent();x+=tc.items.map(q=>q.str).join(' ')+' ¶ '}return x.replace(/\\s+/g,' ')};"
    # 1. Zahlen nach Landesart und getippte Zahlen
    z = await g.js("""()=>{var o={},setz=function(l,c,st){var s=settings();s.land=l;s.waehrung=c;if(st)s.zahlStil=st;else delete s.zahlStil;saveSettings(s);CURC.v=null;CURC.at=0},zeig=function(){return [zahlStilFirma(),chf(60375.53),rateTxt(7.5),String(1.5).replace('.',DZ())]};
      setz('CH','CHF');o.ch=zeig();setz('NG','NGN');o.ng=zeig();setz('DE','EUR');o.de=zeig();setz('FR','EUR');o.fr=zeig();setz('JP','JPY');o.jp=chf(1234567);setz('CH','CHF','a');o.hand=zeig();setz('CH','CHF');
      o.tipp=[zahlTipp('1,500','a'),zahlTipp('12,500.75','a'),zahlTipp('1,5','a'),zahlTipp('0,125','a'),zahlTipp('1.500','b'),zahlTipp('1.500,5','b'),zahlTipp('12.50','b'),zahlTipp('1.500','d'),zahlTipp('1,500','c')];
      o.lesen=[num("1'234.50"),num('1,234.50'),num('1.234,50'),num('1\\u00a0234,50'),num('7,5'),num('7.5')];return o}""")
    soll(z['ch'] in (['d', "60'375.53", '7,5', '1,5'], ['d', '60’375.53', '7,5', '1,5']), 'Schweiz: Zahlen wie bisher %s' % z['ch'])
    soll(z['ng'] == ['a', '60,375.53', '7.5', '1.5'] and z['de'] == ['b', '60.375,53', '7,5', '1,5'] and z['fr'] == ['c', '60\u00a0375,53', '7,5', '1,5'] and z['jp'] == '1,234,567', 'Nigeria 60,375.53 · Deutschland 60.375,53 · Frankreich 60 375,53 · Japan 1,234,567')
    soll(z['hand'][:2] == z['ch'][:2], 'Die Schreibweise folgt immer dem Land; ein früher von Hand gewählter Stil gilt nicht mehr %s' % z['hand'][:2])
    soll(z['tipp'] == ['1500', '12500.75', '1,5', '0,125', '1500', '1500,5', '12.50', '1.500', '1,500'], 'Getippt: Das Tausenderzeichen des Landes wird erkannt, alles andere bleibt %s' % z['tipp'])
    soll(z['lesen'] == [1234.5, 1234.5, 1234.5, 1234.5, 7.5, 7.5], 'Jede Schreibweise wird richtig gelesen %s' % z['lesen'])
    # 2. Anderes Land: Vorschlag beim ersten Start, Firma, Telefon, Rechnung
    z = await g.js("async()=>{" + TXT + """var o={},als=function(l){Object.defineProperty(navigator,'language',{get:function(){return l},configurable:true});var f=fdNeu();return [f.land,f.satz]};
      var s9=settings();delete s9.land;delete s9.zahlStil;saveSettings(s9);
      o.vor=[als('en-ET'),als('fr-SN'),als('en-KE'),als('en-NG'),als('de-CH')];als('en-ET');FD=fdNeu();firmaDialog();await new Promise(r=>setTimeout(r,300));
      var O=[].slice.call(document.querySelectorAll('#scrim [data-fd="land"] option'));o.liste=[O.length,O[O.length-1].value,O[O.length-1].textContent,document.querySelector('#scrim [data-fd="land"]').value];document.querySelector('#scrim [data-act="fd-mw"][data-v="1"]').click();await new Promise(r=>setTimeout(r,300));
      var F={firma:'Kato Electrics',strasse:'Kampala Road',nr:'14',plz:'',ort:'Kampala',telefon:'0772 123456',iban:'Stanbic Bank, A/C 9030012345678',satz:'18'};for(var k in F){var e=document.querySelector('#scrim [data-fd="'+k+'"]');if(e){e.value=F[k];e.dispatchEvent(new Event('input',{bubbles:true}))}}
      document.querySelector('#scrim [data-act="fd-ok"]').click();await new Promise(r=>setTimeout(r,700));o.offen=!!document.querySelector('#scrim [data-fd="firma"]');if(o.offen){FD=null;closeDialog()}als('de-CH');
      var s=settings();o.st=[s.land,s.telcc,s.mwst,s.iban,landCH(),zahlStilFirma()];o.tel=[telNat('0772 123456'),telHref('0772 123456'),telCheck('0772 123456').ok,telCheck('12345').ok,telNat('+256 772 123456')];
      s.waehrung='UGX';saveSettings(s);CURC.v=null;CURC.at=0;var k=newRec('kunde',{anrede:'Herr',vorname:'Moses',nachname:'Okello',strasse:'Jinja Road 3',plz:'',ort:'Kampala',sprache:'en'});touch(k,{now:true});
      var au=newRec('auftrag',{nr:'31001',kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:{nr:'R-31001',datum:todayISO(),status:'entwurf',positionen:[{text:'Inverter repair',menge:1.5,einheit:'h',preis:80000,mw:'exkl'}],zahlungen:[]}});touch(au,{now:true});S.id=au.id;
      var d=makeDoc(au,'rechnung',null,{stufe:0});o.pdf=await TXT(await docBytes(d));o.snap=[d.snap.cur,d.snap.zs];var alt=JSON.parse(JSON.stringify(d));delete alt.snap.zs;o.alt=await TXT(await docBytes(alt));o.danach=chf(1234.5);
      o.en=[uiText('Anderes Land','en'),uiText('Zahlen schreiben','fr'),uiText('Mit Mahngebühr und Verzugszins: CHF '+chf(23.85),'en')];
      var s2=settings();s2.land='CH';s2.telcc='41';s2.waehrung='CHF';s2.mwst=8.1;s2.iban='CH9300762011623852957';s2.mahnGebuehr=20;saveSettings(s2);CURC.v=null;CURC.at=0;return o}""")
    soll(z['vor'] == [['XX', ''], ['XX', ''], ['KE', 16], ['NG', 7.5], ['CH', 8.1]], 'Erster Start: Fehlt das Land des Geräts in der Liste (Äthiopien, Senegal), schlägt die App «Anderes Land» vor, ohne Schweizer Steuersatz %s' % z['vor'])
    soll(z['liste'][1:] == ['XX', 'Anderes Land', 'XX'] and not z['offen'] and z['st'] == ['XX', 'x', 18, 'Stanbic Bank, A/C 9030012345678', False, 'a'], '«Anderes Land» steht am Ende der Liste; Firma gespeichert mit eigenem Steuersatz und Bankverbindung %s' % z['st'])
    soll(z['tel'] == ['0772123456', 'tel:0772123456', True, False, '+256772123456'], 'Telefonnummern bleiben, wie sie getippt sind %s' % z['tel'])
    soll('Total UGX 141,600' in z['pdf'] and 'Stanbic Bank, A/C 9030012345678' in z['pdf'] and 'XX' not in z['pdf'] and z['snap'] == ['UGX', 'a'], 'Rechnung in Uganda-Schilling: 141,600, Bankverbindung, kein Kürzel «XX» %s' % z['pdf'][-160:])
    soll(("141'600" in z['alt'] or '141’600' in z['alt']) and z['danach'] == '1,235', 'Ein Dokument von vor dem Update bleibt in der alten Schreibweise; danach gilt wieder die Landesart %s' % z['danach'])
    soll(z['en'][0] == 'Other country' and z['en'][1] and 'Zahlen' not in z['en'][1] and z['en'][2] and 'Mahngebühr' not in z['en'][2], 'Die neuen Texte sind übersetzt %s' % z['en'])
    # 3. Gemahnte Rechnung: Zahlung mit Gebühr und Zins aus der Bankdatei
    z = await g.js("""async()=>{var o={},T=86400000,now=Date.now(),k=newRec('kunde',{anrede:'Herr',vorname:'Urs',nachname:'Meier',strasse:'Weg 1',plz:'3000',ort:'Bern'});touch(k,{now:true});
      var mk=function(nr){var re={nr:'R-'+nr,datum:isoOf(now-70*T),status:'verrechnet',positionen:[{text:'Reparatur',menge:4,einheit:'h',preis:250,mw:'leist'}],zahlungen:[],versandt:3,versandAt:now-70*T,verrechnetAt:now-70*T,mahnstufe:2,mahnAt:{1:now-30*T,2:now-12*T},versandLog:[{at:now-70*T,stufe:0,via:'Post',to:''},{at:now-30*T,stufe:1,via:'Post',to:''},{at:now-12*T,stufe:2,via:'Post',to:''}]};
        var au=newRec('auftrag',{nr:String(nr),kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:re});touch(au,{now:true});return au};
      var A=mk(51001),B=mk(51002),C=mk(51003),re=rec(A.id).rechnung,g=mahnGesamt(rec(A.id),re,totals(re),settings(),2,mahnDatum(re,2));o.g=[g.P,g.gebuehr,g.zins,g.total];
      var R=zahlRechnungen(),x=function(au){return R.filter(function(q){return q.a.id===au.id&&!q.teil})[0]},e=function(id,xx,b){return {id:id,dt:todayISO(),betrag:b,cd:'CRDT',ccy:'',ref:xx.ref,text:xx.ref?'':'Zahlung '+xx.nr,typ:'camt.054'}};
      var E=[e('B1',x(A),g.total),e('B2',x(B),x(B).offen),e('B3',x(C),r2(x(C).offen+5))],res=zahlAbgleich(E,R);o.status=res.map(function(q){return q.status});o.hin=res.map(function(q){return zahlMahnHinweis(q).replace(/<[^>]+>/g,'')});
      ZAHL={typ:'camt.054',datei:'test.xml',eintraege:E,res:res};zahlAnwenden(res);var za=rec(A.id).rechnung;o.A=[za.bezahltAm||'',za.zahlungen.map(function(q){return [q.betrag,q.mahn,q.mgeb,q.mzins]})];o.C=rec(C.id).rechnung.bezahltAm||'';
      o.log=(rec(A.id).log||[]).slice(-2).map(function(q){return q.t});o.bu=buVorschlaege().filter(function(q){return q.aid===A.id&&/^mg:/.test(q.k)}).map(function(q){return q.z.map(function(l){return [l.k,l.s,l.h]})});
      o.zwei=zahlAnwenden(zahlAbgleich(E,zahlRechnungen())).n;return o}""")
    gb = z['g']; mehr = round(gb[3] - gb[0], 2)
    soll(z['status'] == ['passt', 'passt', 'abweichend'] and 'Mit Mahngebühr und Verzugszins: CHF' in z['hin'][0] and not z['hin'][1], 'Bankdatei: Rechnung plus Mahngebühr und Zins passt; ein anderer Betrag bleibt «abweichend» %s' % z['status'])
    soll(z['A'][0] and z['A'][1] == [[gb[0], mehr, gb[1], round(mehr - gb[1], 2)]] and not z['C'] and any('Mahngebühr und Verzugszins erhalten' in t for t in z['log']), 'Die Rechnung ist bezahlt; als Zahlung zählt der Rechnungsbetrag, Gebühr und Zins stehen daneben %s' % z['A'][1])
    soll(len(z['bu']) == 1 and sorted(z['bu'][0]) == sorted([['1020', mehr, 0], ['3600', 0, gb[1]], ['6950', 0, round(mehr - gb[1], 2)]]) and z['zwei'] == 0, 'Buchungsvorschlag für Gebühr und Zins; dieselbe Datei ein zweites Mal bucht nichts doppelt %s' % z['bu'])
    # 4. Wartung: Ist schon etwas geplant, fragt die App nach
    z = await g.js("""async()=>{var k=recs('kunde')[0],v=newRec('vertrag',{kundeId:k.id,bezeichnung:'Heizung',intervall:12,naechste:'2027-02-01',aktiv:true,erinnern:30,verlauf:[]});touch(v,{now:true});var u=recs('benutzer')[0].id,o=[];
      var form=function(d){var x=document.querySelector('#vtTest');if(x)x.remove();x=document.createElement('div');x.id='vtTest';x.innerHTML=vertraegeHTML();document.querySelector('#app').appendChild(x);document.querySelector('#vtVertrag').value=v.id;document.querySelector('#vtMitarbeiter').value=u;document.querySelector('#vtDatum').value=d},
          n=function(){return recs('auftrag').filter(function(q){return q.vertragId===v.id&&!q.deleted}).length},w=function(){return new Promise(function(r){setTimeout(r,400)})};
      form('2027-02-01');document.querySelector('[data-act="vertrag-termin"]').click();await w();o.push(n(),!!document.querySelector('#dlgOk'));
      form('2027-02-03');document.querySelector('[data-act="vertrag-termin"]').click();await w();o.push(n(),!!document.querySelector('#dlgOk'));document.querySelector('#dlgOk').click();await w();o.push(n());return o}""")
    soll(z == [1, False, 1, True, 2], 'Wartung: Beim zweiten «Termin vergeben» für denselben Vertrag fragt die App nach %s' % z)
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])
    # 5. Zwei Geräte: Das Fenster ist offen, das andere Gerät ändert denselben Eintrag
    a = await neu(); await a.firma_gruenden(); weg = '/sync237.php'; SYNC.pop(weg, None)
    await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s)}", URL.replace('/app.html', weg)); d = await sichern(a); b = await aus_backup(neu, d, a.code); ab = lambda x: x.js("srvAbgleich(false)")
    I = await a.js("""()=>{var ke=newRec('kaleintrag',{datum:'2027-01-12',zeit:'09:00',ca:false,text:'Besuch',ort:anfBasen()[0]||'',fuer:'',erledigt:false});touch(ke,{now:true});var kt=newRec('kontakt',{firma:'Lieferant AG',name:'Frau Test',rolle:'',email:'',tel:'031 111 11 11',notiz:''});touch(kt,{now:true});return {ke:ke.id,kt:kt.id}}""")
    await a.pg.wait_for_timeout(600); await ab(a); await ab(b); await a.pg.wait_for_timeout(300)
    await a.js("I=>{keDialog(rec(I.ke))}", I); await a.pg.wait_for_timeout(300)
    await b.js("I=>{var r=rec(I.ke);r.zeit='14:30';touch(r,{now:true});var c=rec(I.kt);c.tel='031 999 99 99';touch(c,{now:true})}", I); await b.pg.wait_for_timeout(600); await ab(b); await ab(a); await a.pg.wait_for_timeout(400)
    offen = await a.js("()=>!!document.querySelector('#keText')")
    await a.js("""I=>{if(!document.querySelector('#keText'))keDialog(rec(I.ke));var e=document.querySelector('#keText');e.value='Besuch mit Chef';var k=keSpeichern(I.ke);closeDialog()}""", I)
    await a.pg.wait_for_timeout(600); await ab(a); await ab(b); await ab(a); await a.pg.wait_for_timeout(300)
    z = [await x.js("I=>[rec(I.ke).text,rec(I.ke).zeit,rec(I.kt).tel]", I) for x in (a, b)]
    soll(offen and z[0] == z[1] == ['Besuch mit Chef', '14:30', '031 999 99 99'], 'Kalendereintrag: Der Text vom einen und die Zeit vom anderen Gerät bleiben beide %s' % z)
    soll(not a.fehler and not b.fehler, 'keine Programmfehler %s %s' % (a.fehler[:2], b.fehler[:2]))
    # 6. Schmaler Bildschirm (320 Punkte): Monat im Kalender steht nicht unter «Heute»; Start: Name der App statt leerem Bildschirm
    h = await neu(breite=320); await h.firma_gruenden(); bad = []
    for l in ('de', 'fr', 'ru', 'zu', 'fi', 'ar'):
        await h.js("l=>{lsSet('davidsapp.uilang',l);uiRefresh();navTo('kal')}", l); await h.pg.wait_for_timeout(450)
        m = await h.js("""()=>{var t=document.querySelector('.calhead h2'),b=document.querySelector('.calhead .btn');if(!t||!b)return 'fehlt';var g=document.createRange();g.selectNodeContents(t);var q=g.getBoundingClientRect(),r=b.getBoundingClientRect();return (Math.min(q.right,r.right)-Math.max(q.left,r.left)>2&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>2)?t.textContent:''}""")
        if m: bad.append(l + ' ' + m)
    await h.js("()=>{lsSet('davidsapp.uilang','de');uiRefresh()}")
    soll(not bad, 'Kalender bei 320 Punkten Breite: Der Monat hat neben «Heute» Platz %s' % bad)
    z = await h.js("""()=>({lg:document.querySelectorAll('script[type="text/plain"][id^="lg_"]').length,ui:!!document.getElementById('lg_ui'),fn:typeof LG==='function'})""")
    roh = open(APP, encoding='utf-8').read(); i = roh.find('<div class="startbild"'); k = roh.find('"use strict";\n/* ---------- Hilfen')
    soll(z['lg'] > 50 and z['ui'] and z['fn'] and 0 < roh.find('<script type="text/plain" id="lg_ui">') < k, 'Schneller Start: Schriften, Formulare und Wörterbuch liegen als stille Textblöcke vor dem Programm (%d Blöcke)' % z['lg'])
    soll(0 < i < k and '.js .startbild{display:flex' in roh[:i], 'Beim Start steht sofort der Name der App mit einem laufenden Balken da (kein leerer Bildschirm)')
    soll(not h.fehler, 'keine Programmfehler %s' % h.fehler[:2])


async def haerte(neu):
    'Grosse Beträge am Handy, Ruhe im Hintergrund (Akku), Eintrag inzwischen gelöscht, Datei nur halb angekommen, Felder mit Namen'
    # 1. Der Betrag einer Zeile hat am Handy immer Platz (auch Millionen in Naira), nichts muss seitlich geschoben werden
    for br in (360, 320):
        h = await neu(breite=br); await h.firma_gruenden()
        ids = await h.js("""()=>{var k=newRec('kunde',{anrede:'Herr',vorname:'O',nachname:'Adebayo',ort:'Ikeja'});touch(k,{now:true});var mk=function(nr,P,M){var au=newRec('auftrag',{nr:nr,kundeId:k.id,art:'installation',status:'abgeschlossen',docs:[],rechnung:{nr:'R-'+nr,datum:todayISO(),status:'entwurf',positionen:[{text:'Gerät',menge:M,einheit:'Stk.',preis:P,mw:'exkl'},{text:'Arbeit',menge:2.5,einheit:'h',preis:120,mw:'leist'}],zahlungen:[]}});touch(au,{now:true});return au.id};
          return [mk('7001',48,1),mk('7002',12500,1),mk('7003',185000.5,12),mk('7004',12500000.75,12)]}""")
        bad = []; lang = []
        for i in ids:
            await h.js("i=>{closeDialog();go('auftrag',{id:i,asec:'rech'})}", i); await h.pg.wait_for_timeout(900)
            z = await h.js("""()=>{var L=[...document.querySelectorAll('#app .rpz')],A=L.map(d=>d.querySelector(':scope>summary .rkb'));return {n:L.length,ueber:document.documentElement.scrollWidth>innerWidth+1,eng:A.filter(x=>x.scrollWidth>x.clientWidth+1||x.getBoundingClientRect().right>x.closest('.card').getBoundingClientRect().right-8).map(x=>x.textContent),name:L.map(d=>d.querySelector('.rkn').clientWidth)}}""")
            if z['n'] != 2 or z['ueber'] or z['eng']: bad.append(z)
            lang.append(min(z['name'] or [0]))
        soll(not bad and min(lang) >= 60, 'Breite %d: Der Betrag jeder Zeile ist ganz sichtbar, auch Millionen; daneben bleibt Platz für den Namen %s %s' % (br, lang, bad[:1]))
        soll(not h.fehler, 'keine Programmfehler %s' % h.fehler[:2])
    # 2. Ruhe: Solange Briefanger nicht zu sehen ist, läuft darin nichts, das den Rechner beschäftigt
    g = await neu(); await g.firma_gruenden()
    for _ in range(30):
        if await g.js("()=>!!(typeof FBX!=='undefined'&&FBX.frame&&FBX.frame.contentDocument&&FBX.frame.contentDocument.body&&FBX.frame.contentDocument.body.children.length)"): break
        await g.pg.wait_for_timeout(500)
    await g.pg.wait_for_timeout(5500)
    L = "()=>{try{var d=FBX.frame.contentDocument;return d.getAnimations().filter(function(a){return a.playState==='running'}).length}catch(e){return -1}}"
    r0 = await g.js(L); await g.js("()=>navTo('msg')"); await g.pg.wait_for_timeout(1200); r1 = await g.js(L); await g.js("()=>navTo('dash')"); await g.pg.wait_for_timeout(5000); r2 = await g.js(L)
    soll(r0 == 0 and r2 == 0 and r1 >= 0, 'Briefanger im Hintergrund ruht (laufende Bewegungen: unsichtbar %s, sichtbar %s, wieder unsichtbar %s)' % (r0, r1, r2))
    # 3. Kontakt und Spese werden gelöscht, während ihr Fenster offen ist: «Speichern» geht trotzdem
    z = await g.js("""async()=>{var o={},w=function(ms){return new Promise(function(r){setTimeout(r,ms)})};var kt=newRec('kontakt',{firma:'Lieferant AG',name:'Frau Test',rolle:'',email:'',tel:'031 111 11 11',notiz:''});touch(kt,{now:true});
      var sp=newRec('spese',{userId:'u-fremd',userName:'Petra',datum:todayISO(),monat:todayISO().slice(0,7),kategorie:'material',betrag:12.5,auftragNr:'',text:'Kabel',fotos:[]});touch(sp,{now:true});
      navTo('kontakte');await w(400);document.querySelector('[data-act="kt-edit"][data-id="'+kt.id+'"]').click();await w(400);delRec(kt);document.querySelector('#ktNotiz').value='geändert';document.querySelector('#scrim .btn.primary').click();await w(500);
      o.kt=[recs('kontakt').length,recs('kontakt').map(function(x){return x.notiz}).join(),!!document.querySelector('#scrim')];
      navTo('spesen');await w(400);speseDialog(sp);await w(400);delRec(sp);document.querySelector('#spText').value='Kabel 5 m';document.querySelector('#scrim .btn.primary').click();await w(500);
      o.sp=recs('spese').map(function(x){return [x.text,x.userName,x.betrag]});o.dlg=!!document.querySelector('#scrim');return o}""")
    soll(z['kt'] == [1, 'geändert', False] and z['sp'] == [['Kabel 5 m', 'Petra', 12.5]] and not z['dlg'], 'Kontakt und Spese inzwischen gelöscht: «Speichern» behält, was im Fenster steht (ohne Programmfehler) %s %s' % (z['kt'], z['sp']))
    # 4. Datei nur halb angekommen: klare Meldung statt «Browser zu alt»
    roh = open(APP, encoding='utf-8').read()
    z = await g.js("""async()=>{var o={da:!!window.__smEnde,vor:!!document.querySelector('#startHinweis')};window.__smEnde=0;window.dispatchEvent(new Event('load'));await new Promise(function(r){setTimeout(r,200)});var u=document.querySelector('#startHinweis');o.txt=u?u.textContent:'';if(u)u.remove();window.__smEnde=1;return o}""")
    soll(roh.rstrip().endswith('<script>window.__smEnde=1</script>\n</body>\n</html>') and z['da'] and not z['vor'] and 'Datei unvollständig' in z['txt'] and 'did not arrive completely' in z['txt'], 'Vollständige Datei: keine Meldung. Fehlt das Ende der Datei, steht «Datei unvollständig» da')
    # 5. Felder haben einen Namen (Vorleseprogramme)
    await g.beispiele(); aid = await g.js("()=>recs('auftrag').filter(function(x){return x.rechnung})[0].id")
    await g.js("i=>{closeDialog();go('auftrag',{id:i,asec:'rech'})}", aid); await g.pg.wait_for_timeout(900)
    z = await g.js("""()=>[].slice.call(document.querySelectorAll('#app input:not([type=hidden]),#app select,#app textarea')).filter(function(e){var l=e.closest('label');return !((l&&l.textContent.trim())||e.getAttribute('aria-label')||e.getAttribute('title')||e.getAttribute('placeholder')||(e.closest('td[data-l]')&&e.closest('td[data-l]').getAttribute('data-l')))}).map(function(e){return e.id||JSON.stringify(e.dataset)})""")
    soll(not z, 'Rechnung: jedes Feld hat einen Namen %s' % z[:4])
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])


async def alltag(neu):
    'Alltag (2.39): eine Rechnung statt zwei, Arbeit steht auf der Rechnung, Anfahrt und Runden ab Werk, Mitarbeiter ändert Kundendaten, Rechte, Unterschriftsdatum, Umzug vormerken'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js("""async()=>{var o={},s=settings();o.werk=[s.rundungArbeit,s.steuerMethode,s.reTeilen,(s.anfahrtOrte||[]).map(function(x){return x.chf}).join(',')];
      s.firma='Muster AG';s.kStrasse='Weg';s.kHausnr='1';s.kPlz='8000';s.kOrt='Zürich';s.adresse='Weg 1, 8000 Zürich';s.iban='CH9300762011623852957';s.mwst=8.1;s.uid='CHE-116.281.271 MWST';s.land='CH';saveSettings(s);
      var k=newRec('kunde',{anrede:'Frau',vorname:'Ruth',nachname:'Meier',strasse:'Bahnhofstrasse 12',plz:'8610',ort:'Uster'});touch(k,{now:true});
      var P=function(){return [{key:null,text:'Arbeit am Hahn',menge:1,einheit:'h',preis:100,mw:'leist',src:'manuell',edited:true},{key:null,text:'Kartusche',menge:1,einheit:'Stk.',preis:50,mw:'inkl',src:'manuell',edited:true}]};
      var mk=function(nr){var a=newRec('auftrag',{nr:String(nr),kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:{nr:'R-'+nr,datum:todayISO(),positionen:P(),zahlungen:[]}});touch(a,{now:true});S.id=a.id;return a};
      /* 1. eine Rechnung, eine Nummer, ein Zahlteil; MWST-Nr. auf der Seite mit Zahlteil */
      var a=mk(60001),d=makeDoc(a,'rechnung'),T=await pdfText(await docBytes(d));
      o.eine=[reNrListe(a,a.rechnung).join('+'),reSplitNoetig(d.snap),!!a.rechnung.ungeteilt,T.length,T.join(' ').split('Zahlteil').length-1>=1,/R-60001-[A-Z]/.test(T.join(' ')),T[T.length-1].indexOf('CHE-116.281.271')>=0,mahnSplit(a,a.rechnung)];
      /* 2. Wer trennen will, stellt es ein: zwei Rechnungen wie früher; die erste bleibt, wie sie verschickt wurde */
      s=settings();s.reTeilen=true;saveSettings(s);var a2=mk(60002),d2=makeDoc(a2,'rechnung');
      o.zwei=[reNrListe(a2,a2.rechnung).join('+'),reSplitNoetig(d2.snap),reNrListe(a,a.rechnung).join('+'),reSplitNoetig(d.snap)];
      s=settings();s.reTeilen=false;saveSettings(s);o.bleibt=[reNrListe(a2,a2.rechnung).join('+'),reSplitNoetig(d2.snap)];
      /* 3. Änderungsvermerk erst nach dem Versand */
      var a3=mk(60003);a3.rechnung.firstExportAt=Date.now();rechnungChanged(a3);var v1=!!a3.rechnung.showChangeNote;a3.rechnung.versandt=1;a3.rechnung.versandAt=Date.now();rechnungChanged(a3);o.vermerk=[v1,!!a3.rechnung.showChangeNote];
      /* 4. Hinweis mit Nummer wird nicht bei «Kunden-Nr.» abgeschnitten */
      o.satz=satzTeilen('Der neue Kunde wird in der Kundendatenbank (Register „Kunden“) gespeichert und erhält die Kunden-Nr. K-0001. Ist er schon erfasst, erscheint beim Tippen ein Hinweis.')[0].slice(-7);
      /* 5. Arbeit eines Servicegangs: gewöhnliche Position mit dem, was gemacht wurde; Pauschale 0 = keine Anfahrt; je 15 Minuten */
      var a5=newRec('auftrag',{nr:'60005',kundeId:k.id,art:'reparatur',status:'offen',docs:[]}),e5=newRec('einsatz',{auftragId:a5.id,type:'SF',lauf:1,status:'offen',f:{arbeiten:'Kartusche ersetzt\\nFehler gesucht und behoben'},rows:[],zeit:{korr:40,ansatz:100,anf:{ort:'Uster',chf:0,basis:'Hauptsitz',rest:true}}});
      touch(a5,{now:true});touch(e5,{now:true});var z5=arbeitZeilen(a5)[0]||{},kz=kostenZeilen(e5);
      o.arbeit=[arbeitMin(e5),z5.grp,z5.text,z5.menge,/vorgängig/.test(z5.det||''),kz.some(function(x){return /anfahrt$/.test(x.key)})];
      await Local.flushAll();return o}""")
    soll(z['werk'] == [15, 'vereinbart', False, '0'], 'Neue Firma ab Werk: je 15 Minuten, MWST nach Rechnung, eine Rechnung, keine versteckte Anfahrt-Pauschale %s' % z['werk'])
    soll(z['eine'] == ['R-60001', False, True, 2, True, False, True, False], 'Arbeit und Material: EINE Rechnung R-60001 mit einem Zahlteil, ohne Buchstaben-Zusatz, MWST-Nr. auf der Seite mit Zahlteil %s' % z['eine'])
    soll(z['zwei'][0] == 'R-60002-D+R-60002-P' and z['zwei'][1] is True and z['zwei'][2:] == ['R-60001', False], 'Mit dem Schalter «getrennt» zwei Rechnungen; die schon erstellte bleibt eine %s' % z['zwei'])
    soll(z['bleibt'] == ['R-60002-D+R-60002-P', True], 'Schalter wieder aus: die getrennt erstellte Rechnung bleibt getrennt %s' % z['bleibt'])
    soll(z['vermerk'] == [False, True], 'Änderungsvermerk erst, wenn eine Fassung verschickt war %s' % z['vermerk'])
    soll(z['satz'] == 'K-0001.', 'Hinweis endet nach der Nummer, nicht bei «Kunden-Nr.»: %s' % z['satz'])
    soll(z['arbeit'][0] == 40 and z['arbeit'][1] == '' and z['arbeit'][2] == 'Kartusche ersetzt, Fehler gesucht und behoben' and abs(z['arbeit'][3] - 0.75) < 1e-9 and z['arbeit'][4] is False and z['arbeit'][5] is False,
         'Arbeit steht als gewöhnliche Position mit den erledigten Arbeiten, 0:40 h = 0,75 h, ohne «vorgängig», Pauschale 0 ergibt keine Anfahrt %s' % z['arbeit'])
    # Mitarbeiter (nicht Admin): Kundendaten ändern geht, firmenweite Werte nicht
    z = await g.js("""async()=>{var o={},k=recs('kunde')[0],ia=isAdmin;S.stack=[];go('kunde',{id:k.id});await new Promise(function(r){setTimeout(r,400)});
      isAdmin=function(){return false};
      try{var f=document.querySelector('[data-kd="strasse"]');f.value='Neue Gasse 5';f.dispatchEvent(new Event('input',{bubbles:true}));o.kunde=rec(k.id).strasse;
        var v=settings().zahlungsfrist;setField({dataset:{set:'zahlungsfrist'},value:'5',type:'number'});o.frist=[v,settings().zahlungsfrist]}finally{isAdmin=ia}
      /* Unterschrift: Datum ist der Tag der Unterschrift */
      var e=recs('einsatz')[0];e.signer={name:'Ruth Meier',datum:'2020-01-01'};touch(e,{now:true});
      await Local.flushAll();return o}""")
    soll(z['kunde'] == 'Neue Gasse 5', 'Ein Mitarbeiter ändert die Adresse eines Kunden, und sie ist gespeichert: %s' % z['kunde'])
    soll(z['frist'][0] == z['frist'][1], 'Firmenweite Werte (Zahlungsfrist) ändert nur der Admin %s' % z['frist'])
    # Umzug: Stichtag in der Zukunft wird vorgemerkt; am Stichtag ausgeführt; neue Adresse auf dem Dokument; alter Auftrag zeigt das alte Muster
    z = await g.js("""async()=>{var o={},mor=isoOf(Date.now()+864e5),alt=recs('auftrag').filter(function(a){return a.nr==='60001'})[0];
      var opt={stichtag:mor,mode:'auslaufen',auslaufBis:'',dokAbsender:'alt',label:'Muster AG · CHF',neu:{land:'DE',waehrung:'EUR',firma:'Muster GmbH',kStrasse:'Hafenweg',kHausnr:'7',kPlz:'78462',kOrt:'Konstanz',adresse:'Hafenweg 7, 78462 Konstanz',iban:'DE89370400440532013000',uid:'DE123456789',mwst:19}};
      var s=settingsVorMus();s.umzugGeplant=opt;saveSettings(s);umzugFaellig();o.vor=[CUR(),settings().kOrt,recs('muster').length];
      s=settingsVorMus();s.umzugGeplant.stichtag=todayISO();saveSettings(s);
      /* der alte Auftrag liegt vor dem Stichtag */
      alt.createdAt=Date.now()-3*864e5;alt.rechnung.datum=isoOf(alt.createdAt);touch(alt,{now:true});
      umzugFaellig();o.nach=[settings().waehrung,settings().kOrt,settings().kStrasse,recs('muster').length,!settingsVorMus().umzugGeplant];
      S.stack=[];go('auftrag',{id:alt.id});await new Promise(function(r){setTimeout(r,500)});o.altSicht=[CUR(),settings().mwst,settings().kOrt];
      var s2=settings();s2.zahlungsfrist=21;saveSettings(s2);
      S.stack=[];S.view='home';S.tab='dash';render();await new Promise(function(r){setTimeout(r,300)});o.neuSicht=[CUR(),settings().mwst,settings().kOrt,settings().zahlungsfrist];
      var k=recs('kunde')[0],a=newRec('auftrag',{nr:'60009',kundeId:k.id,art:'bestellung',direkt:1,status:'abgeschlossen',docs:[],rechnung:{nr:'R-60009',direkt:1,datum:todayISO(),positionen:[{key:null,text:'Montage',menge:1,einheit:'Std.',preis:100,mw:'leist',src:'manuell',edited:true}],zahlungen:[]}});touch(a,{now:true});
      var T=(await pdfText(await docBytes(makeDoc(a,'rechnung')))).join(' ');o.dok=[T.indexOf('Hafenweg 7')>=0,T.indexOf('Konstanz')>=0,T.indexOf('EUR')>=0,T.indexOf('8000 Zürich')<0];
      var T2=(await pdfText(await docBytes(makeDoc(alt,'rechnung')))).join(' ');o.altDok=[T2.indexOf('8000 Zürich')>=0,T2.indexOf('CHF')>=0,T2.indexOf('Konstanz')<0];
      await Local.flushAll();return o}""")
    soll(z['vor'] == ['CHF', 'Zürich', 0], 'Umzug mit Stichtag morgen: nur vorgemerkt, heute bleibt alles wie bisher %s' % z['vor'])
    soll(z['nach'] == ['EUR', 'Konstanz', 'Hafenweg', 1, True], 'Am Stichtag ausgeführt: neue Währung und neue Adresse (Strasse, Ort), altes Muster gesichert %s' % z['nach'])
    soll(z['altSicht'] == ['CHF', 8.1, 'Zürich'], 'Alter Auftrag offen: der Bildschirm rechnet mit dem alten Muster %s' % z['altSicht'])
    soll(z['neuSicht'] == ['EUR', 19, 'Konstanz', 21], 'Zurück auf «Heute»: neues Muster; eine Änderung bei offenem altem Auftrag landet in den heutigen Angaben %s' % z['neuSicht'])
    soll(all(z['dok']), 'Neue Rechnung nach dem Umzug: neue Adresse und EUR auf dem Dokument %s' % z['dok'])
    soll(all(z['altDok']), 'Alte Rechnung nach dem Umzug: alte Adresse und CHF auf dem Dokument %s' % z['altDok'])
async def zweite_rechnung(neu):
    'Bezahlt ist bezahlt (2.39): Ware verrechnet und bezahlt, Installation danach kommt auf eine zweite Rechnung; getrennt verrechnen je Rechnung; zwei Aufträge, eine Rechnung'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js("""async()=>{var o={},s=settings();s.firma='Muster AG';s.kStrasse='Weg';s.kHausnr='1';s.kPlz='8000';s.kOrt='Zürich';s.adresse='Weg 1, 8000 Zürich';s.iban='CH9300762011623852957';s.mwst=8.1;s.land='CH';s.preiseOk=1;saveSettings(s);
      var k=newRec('kunde',{anrede:'Frau',vorname:'Anna',nachname:'Keller',strasse:'Seeweg 3',plz:'8610',ort:'Uster'});touch(k,{now:true});
      /* 1. Ware verrechnet, verschickt, bezahlt; danach die Installation im selben Auftrag */
      var a=newRec('auftrag',{nr:'A-70001',kundeId:k.id,art:'bestellung',status:'offen',docs:[],bestellung:{rows:[{text:'Fernseher',menge:'1',preis:2490,mw:'inkl'}],status:'ausstehend',pauschale:{preis:'0'}}});touch(a,{now:true});S.id=a.id;
      var re=ensureRechnung(a);makeDoc(a,'rechnung');reMarkSent(a,{via:'Post'});re.bezahltAt=Date.now();re.bezahltAm=todayISO();touch(a,{now:true});
      a.art='installation';var e=neuerEinsatz(a,'IA',{datum:todayISO(),zeit:'13:30'},'geplant');e.f=e.f||{};e.f.arbeiten='Fernseher montiert';e.zeit=e.zeit||{};e.zeit.korr=120;e.zeit.ansatz=120;e.status='erledigt';touch(e,{now:true,keepStatus:true});touch(a,{now:true});
      var n=syncPositionen(a,false),n2=syncPositionen(a,true);o.fest=[n,n2,re.positionen.length,totals(re).total,reBezahlt(re)];
      var N=reNeues(a);o.neu=[N.length,N[0]&&N[0].text,reNeuTotal(a,N),naechsteSchritte(a).indexOf('Noch nicht verrechnet')>=0,rzListe().map(function(x){return x.a.nr}).join(','),rzHeute().indexOf('Keller')>=0];
      /* 2. zweite Rechnung: eigene Nummer, nur das Neue; die erste bleibt */
      var b=reZweite(a),rb=b.rechnung;o.zwei=[b.nr,rb.nr,rb.positionen.length,totals(rb).total,!!b.direkt,b.teilVon===a.id,reNeues(a).length,re.positionen.length,totals(re).total,reBezahlt(re),rzListe().length];
      /* der Entwurf folgt dem Auftrag: Zeit korrigiert */
      e.zeit.korr=180;touch(e,{now:true,keepStatus:true});rechSecHTML(b);o.folgt=totals(rb).total;
      /* später kommt Material dazu: auf denselben Entwurf; nach dem PDF gibt es eine weitere Rechnung */
      e.rows=[{bezeichnung:'Kabel',menge:'1',preis:'30',mw:'inkl'}];touch(e,{now:true,keepStatus:true});var b2=reZweite(a);o.dazu=[b2&&b2.id===b.id,rb.positionen.length,reNeues(a).length];
      var db=makeDoc(b,'rechnung'),T=(await pdfText(await docBytes(db))).join(' ');o.pdf=[T.indexOf('R-70001-2')>=0,T.indexOf('Fernseher montiert')>=0,T.indexOf('2\u2019490')<0&&T.indexOf("2'490")<0,db.snap.auftrag.nr==='A-70001',T.indexOf('70001-2')===T.lastIndexOf('70001-2')||T.split('70001-2').length-1===T.split('R-70001-2').length-1];rb.firstExportAt=Date.now();touch(b,{now:true});
      e.rows.push({bezeichnung:'Halter',menge:'1',preis:'20',mw:'inkl'});touch(e,{now:true,keepStatus:true});var b3=reZweite(a);o.dritte=[b3.nr,b3.rechnung.nr,b3.rechnung.positionen.length,reNeues(a).length];
      /* auf der weiteren Rechnung gelöscht: bleibt weg */
      S.stack=[];go('auftrag',{id:b3.id});await new Promise(function(r){setTimeout(r,500)});var x=document.querySelector('[data-act="rp-del"]');o.seite=[!!x,document.body.innerText.indexOf('70001')>=0];if(x)x.click();await new Promise(function(r){setTimeout(r,300)});x=document.getElementById('wegJa');if(x)x.click();await new Promise(function(r){setTimeout(r,300)});
      o.weg=[b3.rechnung.positionen.filter(function(p){return p.ukey}).length,reNeues(a).length,Object.keys(re.weg||{}).length];
      /* 3. verschickt, noch nicht bezahlt: Neues kommt nicht von selbst dazu, erst mit «Auf diese Rechnung nehmen» */
      var a2=newRec('auftrag',{nr:'A-70002',kundeId:k.id,art:'reparatur',status:'offen',docs:[]}),e2=neuerEinsatz(a2,'SF',{datum:todayISO(),zeit:'09:00'},'geplant');e2.f=e2.f||{};e2.f.arbeiten='Hahn ersetzt';e2.zeit=e2.zeit||{};e2.zeit.korr=60;e2.zeit.ansatz=120;e2.status='erledigt';touch(e2,{now:true,keepStatus:true});touch(a2,{now:true});
      var r2x=ensureRechnung(a2);makeDoc(a2,'rechnung');r2x.firstExportAt=Date.now();reMarkSent(a2,{via:'Post'});var sc=arbSummeChf(a2);
      e2.rows=[{bezeichnung:'Dichtung',menge:'1',preis:'12',mw:'inkl'}];touch(e2,{now:true,keepStatus:true});
      var m1=syncPositionen(a2,false),l1=r2x.positionen.length,q1=reNeues(a2).length,m2=syncPositionen(a2,true);if(m2)rechnungChanged(a2);
      o.offen=[m1,l1,q1,m2>0,r2x.positionen.length,reNeues(a2).length,!!r2x.showChangeNote,sc.v,sc.n];
      /* 4. getrennt verrechnen, je Rechnung umgestellt */
      var a3=newRec('auftrag',{nr:'A-70003',kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:{nr:'R-70003',datum:todayISO(),positionen:[{key:null,text:'Arbeit am Hahn',menge:1,einheit:'h',preis:100,mw:'leist',src:'manuell',edited:true},{key:null,text:'Kartusche',menge:1,einheit:'Stk.',preis:50,mw:'inkl',src:'manuell',edited:true}],zahlungen:[]}});touch(a3,{now:true});
      S.stack=[];go('auftrag',{id:a3.id,asec:'rech'});await new Promise(function(r){setTimeout(r,500)});var t1=document.querySelector('[data-act="rz-teil"][data-v="1"]');o.teil=[!!t1,reNrListe(a3,a3.rechnung).join('+')];
      if(t1)t1.click();await new Promise(function(r){setTimeout(r,300)});var d3=makeDoc(a3,'rechnung');o.teil.push(reNrListe(a3,a3.rechnung).join('+'),reSplitNoetig(d3.snap));
      var t0=document.querySelector('[data-act="rz-teil"][data-v="0"]');if(t0)t0.click();await new Promise(function(r){setTimeout(r,300)});o.teil.push(reNrListe(a3,a3.rechnung).join('+'));
      /* 5. zwei Aufträge desselben Kunden, eine Rechnung am Schluss */
      var a4=newRec('auftrag',{nr:'A-70004',kundeId:k.id,art:'bestellung',status:'offen',docs:[],bestellung:{rows:[{text:'Soundbar',menge:'1',preis:890,mw:'inkl'}],status:'ausstehend',pauschale:{preis:'0'}}});touch(a4,{now:true});
      var a5=newRec('auftrag',{nr:'A-70005',kundeId:k.id,art:'installation',status:'offen',docs:[]}),e5=neuerEinsatz(a5,'IA',{datum:todayISO(),zeit:'10:00'},'geplant');e5.f=e5.f||{};e5.f.arbeiten='Soundbar montiert';e5.zeit=e5.zeit||{};e5.zeit.korr=60;e5.zeit.ansatz=120;e5.status='erledigt';touch(e5,{now:true,keepStatus:true});touch(a5,{now:true});
      o.grund=amGrund(a5,a4);auftraegeZusammen(a5,a4);var r4=ensureRechnung(a4);syncPositionen(a4,false);var d4=makeDoc(a4,'rechnung');
      o.eine=[r4.positionen.map(function(p){return p.text}).sort().join('|'),totals(r4).total,reNrListe(a4,r4).join('+'),reSplitNoetig(d4.snap),!!rec(a5.id).mergedInto,einsaetzeOf(a4).length];
      await Local.flushAll();return o}""")
    soll(z['fest'] == [0, 0, 1, 2490, True], 'Bezahlte Rechnung: Neues im Auftrag ändert sie nicht mehr, auch nicht mit «übernehmen» %s' % z['fest'])
    soll(z['neu'] == [1, 'Fernseher montiert', 240, True, 'A-70001', True], 'Die Arbeit steht als «Noch nicht verrechnet» da: Rechnung, nächster Schritt, «Heute» %s' % z['neu'])
    soll(z['zwei'] == ['70001-2', 'R-70001-2', 1, 240, True, True, 0, 1, 2490, True, 0], 'Zweite Rechnung R-70001-2 nur mit der Arbeit; die erste bleibt bezahlt und unverändert %s' % z['zwei'])
    soll(z['folgt'] == 360, 'Der Entwurf der zweiten Rechnung folgt dem Auftrag (3 h statt 2 h): %s' % z['folgt'])
    soll(z['dazu'] == [True, 2, 0], 'Später erfasstes Material kommt auf denselben Entwurf %s' % z['dazu'])
    soll(all(z['pdf']), 'PDF der zweiten Rechnung: eigene Nummer, die Arbeit, nicht der Fernseher; als Auftrag steht der eigentliche Auftrag %s' % z['pdf'])
    soll(z['dritte'] == ['70001-3', 'R-70001-3', 1, 0], 'Ist die zweite Rechnung erstellt, kommt weiteres Neues auf eine nächste (R-70001-3) %s' % z['dritte'])
    soll(z['seite'] == [True, True] and z['weg'] == [0, 0, 1], 'Auf der weiteren Rechnung gelöscht: bleibt weg, kommt nicht als «Noch nicht verrechnet» zurück %s %s' % (z['seite'], z['weg']))
    soll(z['offen'][:7] == [0, 1, 1, True, 2, 0, True], 'Verschickt, nicht bezahlt: Neues kommt erst mit «Auf diese Rechnung nehmen» dazu, mit Änderungsvermerk %s' % z['offen'])
    soll(z['offen'][7] == 120 and z['offen'][8] == 0, 'Aufwand: Franken der Arbeit stehen bei der Vorarbeit, wo auch die Stunden stehen %s' % z['offen'][7:])
    soll(z['teil'] == [True, 'R-70003', 'R-70003-D+R-70003-P', True, 'R-70003'], 'Getrennt verrechnen je Rechnung: ein, zwei Rechnungen mit -D und -P, wieder aus %s' % z['teil'])
    soll(z['grund'] == '' and z['eine'] == ['Soundbar|Soundbar montiert', 1010, 'R-70004', False, True, 1], 'Zwei Aufträge zusammengeführt: EINE Rechnung mit Ware und Arbeit %s %s' % (z['grund'], z['eine']))
async def eine_wahrheit(neu):
    'Ein Betrag, eine Rechenstelle (2.40): Total, offen, Zahlteil, Brief, E-Mail, Listen, «Heute» und Bank-Zuordnung nennen dieselben Zahlen; die Zeilen ergeben das Total; alte Rechnungen ändern sich nicht mit dem MWST-Satz'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js(r"""async()=>{
      var s=settings();Object.assign(s,{iban:'CH9300762011623852957',firma:'Test AG',kStrasse:'Weg',kHausnr:'1',kPlz:'8000',kOrt:'Zürich',mwst:8.1,preiseOk:1,reTeilen:false});saveSettings(s);
      var k=newRec('kunde',{anrede:'Herr',vorname:'Hans',nachname:'Geld',strasse:'Hauptweg 1',plz:'8400',ort:'Winterthur',email:'hans@example.com'});touch(k,{now:true});
      var n=0,alt=Date.now()-5*864e5,uralt=Date.now()-70*864e5,OUT={},kz0=kennzahlen().offen;
      function mk(pos,extra,auf){n++;var re=Object.assign({nr:'R-'+(60000+n),datum:todayISO(),positionen:pos,zahlungen:[]},extra||{});var au=newRec('auftrag',Object.assign({nr:String(60000+n),kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:re,abr:{art:'rechnung',gewaehlt:true,kvEnt:'nein'}},auf||{}));touch(au,{now:true});return au}
      function raus(o,wann){wann=wann||alt;return Object.assign({versandt:1,versandAt:wann,verrechnetAt:wann,status:'verrechnet',versandLog:[{at:wann,stufe:0,via:'Post',to:''}],datum:isoOf(wann)},o||{})}
      function P(){return [{text:'Kabel',menge:3,preis:50,mw:'inkl'},{text:'Montage',menge:2,preis:120,mw:'leist',einheit:'h'}]}
      function zahl(x){return String(x).replace(/[’'\s\u00a0\u202f]/g,'')}
      function drin(text,betrag){return zahl(text).indexOf('CHF'+zahl(chf(betrag)))>=0}
      async function sicht(au,name,stufe){var a=rec(au.id),re=a.rechnung,o={},G=reGeld(a);S.id=a.id;o.total=G.total;o.offen=G.offen;o.zahlbar=G.zahlbar;o.split=G.split;
        var Z=zrEintraege(a);o.zrRE=r2(Z.filter(function(x){return !x.tr&&!x.vz&&!x.storno&&!x.teil&&!x.bezahlt}).reduce(function(q,x){return q+x.offen},0));
        o.zrTR=r2(Z.filter(function(x){return x.tr&&!x.bezahlt}).reduce(function(q,x){return q+x.offen},0));o.zrVZ=r2(Z.filter(function(x){return x.vz&&!x.bezahlt}).reduce(function(q,x){return q+x.offen},0));
        o.zrT=Z.filter(function(x){return x.teil}).map(function(x){return [x.teil,x.offen,!!x.bezahlt]});
        var d=makeDoc(a,'rechnung',null,{stufe:stufe||0,noMask:true});if(stufe){d.stufe=stufe;if(d.snap)d.snap.stufe=stufe}o.qr=d.snap&&d.snap.qr?d.snap.qr.amount:null;
        var T=await pdfText(await docBytes(d));o.briefTotal=drin(T[0],G.total);o.briefZahlbar=drin(T[0],G.zahlbar);o.pdfZahlbar=drin(T.slice(1).join(' '),G.zahlbar);o.seiten=T.length;
        var m=rechnungMailText(a,stufe||0);o.mailTotal=drin(m,G.total);o.mailZahlbar=drin(m,G.zahlbar);
        var h=rechnungenHTML(),i=h.indexOf('data-id="'+a.id+'"'),zeile=i<0?'':h.slice(i,h.indexOf('</button>',i)).replace(/<[^>]+>/g,' ');o.listeOffen=drin(zeile,G.offen);
        o.karte=drin(zahlKarte136(Object.assign({},a,{art:'bestellung'})).replace(/<[^>]+>/g,' '),G.offen);o.seite=drin(rechnungHTML(a).replace(/<[^>]+>/g,' '),G.offen);
        OUT[name]=o;return a}
      var a1=mk(P(),raus());await sicht(a1,'schlicht');
      var a2=mk(P(),raus({anzahlung:100,anzahlungAm:isoOf(alt)}));await sicht(a2,'anzahlung');
      /* Vorauszahlung 50 %, danach wächst der Auftrag */
      var a3=mk(P(),{status:'entwurf'},{art:'bestellung'});vzV(a3).pct=50;var soll3=vzSoll(a3);vzV(a3).zahlungen.push({id:'vzT1',chf:soll3,datum:isoOf(alt),at:alt,von:'Admin'});touch(a3,{now:true});vzSyncRe(a3);
      a3=rec(a3.id);a3.rechnung.positionen.push({text:'Zusatzarbeit',menge:1,preis:120,mw:'leist',einheit:'h'});touch(a3,{now:true});var vzVor=[vzSoll(a3),vzOffen(a3)];Object.assign(a3.rechnung,raus());touch(a3,{now:true});
      await sicht(a3,'voraus');OUT.voraus.vz=[soll3,vzVor[0],vzVor[1],vzSoll(rec(a3.id)),vzOffen(rec(a3.id))];OUT.voraus.karte2=vzCardHTML(rec(a3.id)).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
      var a4=mk(P(),raus(),{teilrechnungen:[{id:'tA',betrag:100,datum:isoOf(alt),bezahltAm:isoOf(alt)},{id:'tB',betrag:50,datum:isoOf(alt)}]});await sicht(a4,'teil');
      var a6=mk(P(),raus({rabatt:10,aufschlagAn:true,aufschlagPct:5,anzahlung:50,anzahlungAm:isoOf(alt)}));await sicht(a6,'rabatt');
      var a7=mk(P(),raus({anzahlung:100,anzahlungAm:isoOf(uralt),mahnstufe:1,mahnAt:{1:Date.now()-864e5}},uralt));await sicht(a7,'mahnung',1);
      /* getrennt: krumme Preise, und ein Teil bezahlt */
      s=settings();s.reTeilen=true;saveSettings(s);
      var a9=mk([{text:'A',menge:1,preis:149.97,mw:'inkl'},{text:'C',menge:3,preis:7.33,mw:'inkl'},{text:'E',menge:1.5,preis:95.33,mw:'leist',einheit:'h'}],raus());await sicht(a9,'getrennt');OUT.getrennt.teile=[zrTotal(rec(a9.id).rechnung,'d'),zrTotal(rec(a9.id).rechnung,'p'),totals(rec(a9.id).rechnung).total];
      var a5=mk(P(),raus({teilBezahlt:{p:isoOf(alt)}}));await sicht(a5,'getrenntBezahlt');s=settings();s.reTeilen=false;saveSettings(s);
      /* Preise als Text */
      var a10=mk([{text:'Kabel',menge:'2',preis:'19,90',mw:'inkl'},{text:'Arbeit',menge:'1,5',preis:'120',mw:'leist',einheit:'h'}],raus());await sicht(a10,'text');
      var kz1=kennzahlen().offen;navTo('dash');await new Promise(function(r){setTimeout(r,400)});
      var heute=(function(){broDialog();uiTextFix(document.querySelector('#scrim'));var L=[].map.call(document.querySelectorAll('#scrim .zlz'),function(b){return b.innerText.replace(/\s+/g,' ')});closeDialog();return L})().filter(function(x){return /Zahlung offen/.test(x)})[0]||'';
      var sum=0;Object.keys(OUT).forEach(function(q){sum+=OUT[q].offen});
      var R={OUT:OUT,kz:r2(kz1-kz0),sum:r2(sum),heute:drin(heute,r2(sum)),heuteText:heute};
      /* MWST-Satz ändert: was draussen ist, bleibt; der Entwurf folgt */
      var b1=mk([{text:'Netto-Ware',menge:1,preis:100,mw:'exkl'},{text:'Arbeit',menge:1,preis:100,mw:'leist',einheit:'h'}],raus()),b2=mk([{text:'Netto-Ware',menge:1,preis:100,mw:'exkl'}],{status:'entwurf'});
      var v1=totals(rec(b1.id).rechnung),s1=reSteuer(rec(b1.id).rechnung),va=totals(rec(a1.id).rechnung).mwstTotal;s=settings();s.mwst=7.7;saveSettings(s);
      var n1=totals(rec(b1.id).rechnung),sn=reSteuer(rec(b1.id).rechnung);R.satz={vor:[v1.total,v1.mwstTotal,s1.mwst],nach:[n1.total,n1.mwstTotal,sn.mwst],a1:[va,totals(rec(a1.id).rechnung).mwstTotal],entwurf:totals(rec(b2.id).rechnung).total,teile:r2(zrTotal(rec(b1.id).rechnung,'d')+zrTotal(rec(b1.id).rechnung,'p'))};
      s=settings();s.mwst=8.1;saveSettings(s);
      /* Kette: Zeilen → Rabatt → Aufschlag → MWST → Rundung → Total */
      var seed=20261230;function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff}
      var MW=['inkl','inkl','inkl','exkl','leist','leist'],bad=[],pdfBad=[],np=0;
      for(var i=0;i<300;i++){var nn=1+Math.floor(rnd()*6),pos=[];
        for(var j=0;j<nn;j++){var m=MW[Math.floor(rnd()*MW.length)];pos.push({text:'Pos '+(j+1),menge:rnd()<0.6?1+Math.floor(rnd()*4):Math.round((0.25+rnd()*5)*100)/100,preis:Math.round((0.5+rnd()*(rnd()<0.3?1500:120))*100)/100,mw:m,einheit:m==='leist'?'h':'Stk.'});if(rnd()<0.12)pos[j].vs=rnd()<0.5?2.6:3.8}
        var re={nr:'R-'+(70000+i),datum:todayISO(),positionen:pos,zahlungen:[],rabatt:rnd()<0.25?[5,10,12.5][Math.floor(rnd()*3)]:0,aufschlagAn:rnd()<0.15,aufschlagPct:5};
        var t=totals(re),K=t.k,sv=K.V.reduce(function(q,x){return q+x.v},0),links=r2(K.S-K.rabArb-K.R+K.A+sv+(t.rundung||0)),zs=r2(pos.reduce(function(q,p){return q+zAnz(p,t.rate).amt},0));
        if(Math.abs(links-t.total)>0.0051||Math.abs(zs-K.S)>0.0051||K.R<-0.0051)bad.push([i,links,t.total,K.S,zs]);
        if(i%30===0){var au=newRec('auftrag',{nr:String(70000+i),kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:re});touch(au,{now:true});
          var d=makeDoc(au,'rechnung',null,{stufe:0,noMask:true}),T=zahl((await pdfText(await docBytes(d))).slice(1).join(' ')),fehlt=[];np++;
          pos.forEach(function(p){var w=zahl(chf(zAnz(p,t.rate).amt));if(T.indexOf(w)<0)fehlt.push('Zeile '+w)});
          [['Total',t.total]].concat(K.V.map(function(x){return ['MWST',x.v]})).concat(K.R>0.004?[['Rabatt',K.R]]:[]).forEach(function(x){if(T.indexOf(zahl(chf(x[1])))<0)fehlt.push(x[0]+' '+x[1])});
          var folgt=K.A>0.004||K.V.some(function(x){return Math.abs(x.v)>0.004})||Math.abs(t.rundung||0)>0.001,sollZw=K.R>0.004||(pos.length>1&&folgt),hatZw=T.indexOf('Zwischensumme'+zahl(chf(r2(K.S-K.rabArb))))>=0;
          if(sollZw&&!hatZw)fehlt.push('Zwischensumme fehlt');if(!sollZw&&T.indexOf('Zwischensumme')>=0)fehlt.push('Zwischensumme zu viel');
          if(d.snap.qr&&Math.abs(d.snap.qr.amount-t.total)>0.005)fehlt.push('QR '+d.snap.qr.amount);if(fehlt.length)pdfBad.push([i,fehlt])}}
      R.kette=[bad.length,bad.slice(0,3),np,pdfBad.slice(0,3)];
      /* Zwischensumme: steht da, sobald nach mehreren Zeilen noch etwas dazukommt oder weggeht */
      var zwN=0;async function zw(pos){zwN++;var au=newRec('auftrag',{nr:String(71000+zwN),kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:{nr:'R-'+(71000+zwN),datum:todayISO(),positionen:pos,zahlungen:[]}});touch(au,{now:true});
        var a2=rec(au.id),Tz=zahl((await pdfText(await docBytes(makeDoc(a2,'rechnung',null,{stufe:0,noMask:true})))).slice(1).join(' ')),m=/Zwischensumme([\d.]+?\.\d\d)/.exec(Tz),h=zahl(totHTML(totals(a2.rechnung),{}).replace(/<[^>]+>/g,' ')),m2=/Zwischensumme([\d.]+?\.\d\d)/.exec(h);return [m?m[1]:'',m2?m2[1]:'']}
      try{R.zw=[await zw([{text:'Messer',menge:1,preis:42,mw:'exkl'},{text:'Anfahrt',menge:0.25,preis:50,mw:'leist',einheit:'h'},{text:'Arbeit',menge:1.5,preis:120,mw:'leist',einheit:'h'}]),
        await zw([{text:'Kabel',menge:3,preis:50,mw:'inkl'},{text:'Montage',menge:2,preis:120,mw:'leist',einheit:'h'}]),
        await zw([{text:'Netzteil',menge:1,preis:100,mw:'exkl'}]),
        await zw([{text:'A',menge:1,preis:149.97,mw:'inkl'},{text:'C',menge:3,preis:7.33,mw:'inkl'}])]}catch(e){R.zw=['ERR '+e.message]}
      /* Ganz gedeckt: zählt sofort nicht mehr als «Zahlung offen» (bisher einige Sekunden lang «Zahlung offen CHF 0.00») */
      try{var wz=Date.now()-3*864e5,az=newRec('auftrag',{nr:'72001',kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],abr:{art:'rechnung',gewaehlt:true,kvEnt:'nein'},rechnung:{nr:'R-72001',datum:isoOf(wz),positionen:[{text:'Kabel',menge:2,preis:50,mw:'inkl'}],zahlungen:[],versandt:1,versandAt:wz,verrechnetAt:wz,status:'verrechnet',versandLog:[{at:wz,stufe:0,via:'Post',to:''}]}});touch(az,{now:true});
        var drin0=dashData().zahlung.some(function(x){return x.id===az.id}),a3=rec(az.id);a3.rechnung.anzahlung=60;touch(a3,{now:true});var drin1=dashData().zahlung.some(function(x){return x.id===az.id}),off1=reGeld(rec(az.id)).offen;
        a3=rec(az.id);a3.rechnung.anzahlung=100;a3.rechnung.anzahlungAm=todayISO();touch(a3,{now:true});
        R.gedeckt=[drin0,drin1,off1,dashData().zahlung.some(function(x){return x.id===az.id}),reGeld(rec(az.id)).offen];delRec(rec(az.id))}catch(e){R.gedeckt=['ERR '+e.message]}
      /* … und wenn eine bezahlte Teilrechnung alles deckt: nicht mehr offen, und die App trägt «bezahlt» selber nach */
      try{var wt=Date.now()-3*864e5,at=newRec('auftrag',{nr:'72002',kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],abr:{art:'rechnung',gewaehlt:true,kvEnt:'nein'},teilrechnungen:[{id:'t1',betrag:100,datum:isoOf(wt)}],rechnung:{nr:'R-72002',datum:isoOf(wt),positionen:[{text:'Kabel',menge:2,preis:50,mw:'inkl'}],zahlungen:[],versandt:1,versandAt:wt,verrechnetAt:wt,status:'verrechnet',versandLog:[{at:wt,stufe:0,via:'Post',to:''}]}});touch(at,{now:true});
        var t0=[dashData().zahlung.some(function(x){return x.id===at.id}),reGeld(rec(at.id)).offen],a4=rec(at.id);a4.teilrechnungen[0].bezahltAm=todayISO();touch(a4,{now:true});
        var t1=dashData().zahlung.some(function(x){return x.id===at.id}),nh=tbHeilen(),r4=rec(at.id).rechnung;
        R.gedeckt2=[t0[0],t0[1],t1,nh>=1,reBezahlt(r4),r4.bezahltAm===todayISO(),tbHeilen()];delRec(rec(at.id))}catch(e){R.gedeckt2=['ERR '+e.message]}
      /* Dokumente von früher behalten ihr Aussehen; Quittung im Laden */
      var c1=mk([{text:'Lampe',menge:1,preis:149,mw:'inkl'},{text:'Kabel',menge:1,preis:19.9,mw:'inkl'}],raus()),dn=makeDoc(rec(c1.id),'rechnung',null,{stufe:0,noMask:true}),da=clone(dn);delete da.snap.zl;delete da.snap.rg;
      var Tn=(await pdfText(await docBytes(dn))).join(' '),Ta=(await pdfText(await docBytes(da))).join(' ');
      R.alt=[/Nettopreis/.test(Ta),/137\.83/.test(Ta),/Nettopreis/.test(Tn),/149\.00/.test(Tn)&&/19\.90/.test(Tn),/Betrag ohne MWST/.test(Tn)];
      var anon=vkAnonKunde(),av=newRec('auftrag',{nr:'V-TEST',kundeId:anon.id,art:'verkauf',status:'offen',docs:[],bestellung:{rows:[{text:'Kopfhörer',menge:1,preis:149,mw:'inkl'},{text:'Ladekabel',menge:1,preis:19.9,mw:'inkl'}]},verkauf:{zahlArt:['karte'],heim:false,teil:false,rabatt:0,zahlungen:[{id:'z1',chf:168.9,datum:todayISO(),art:'karte',at:Date.now()}],links:[],notiz:''}});touch(av,{now:true});
      try{vkSyncRe(av);var dv=makeDoc(rec(av.id),'rechnung',null,{stufe:0,noMask:true}),Tv=(await pdfText(await docBytes(dv))).join(' '),Tq=Tv.replace(/\s+/g,'');
        R.quittung=[/QUITTUNG/i.test(Tq)&&!/RECHNUNGR-/i.test(Tq),/149\.00/.test(Tv)&&/168\.90/.test(Tv),/Laufkunde/.test(Tv),/137\.83/.test(Tv),/12\.66/.test(Tv)&&/156\.24/.test(Tv)]}catch(e){R.quittung=['ERR '+e.message]}
      await Local.flushAll();return R}""")
    O = z['OUT']
    for name in ('schlicht', 'anzahlung', 'voraus', 'teil', 'rabatt', 'text'):
        o = O[name]; ab = o['total'] - o['zahlbar'] > 0.004
        soll(abs((o['qr'] or 0) - o['zahlbar']) < 0.005 and abs(o['zrRE'] - o['zahlbar']) < 0.005 and abs(o['zrRE'] + o['zrTR'] - o['offen']) < 0.005,
             '%s: Zahlteil, Bank-Zuordnung und offener Betrag stimmen überein (Total %.2f, Zahlteil %.2f, offen %.2f)' % (name, o['total'], o['zahlbar'], o['offen']))
        soll(o['briefTotal'] and o['mailTotal'] and (not ab or (o['briefZahlbar'] and o['mailZahlbar'] and o['pdfZahlbar'])), '%s: Brief und E-Mail nennen das Total%s' % (name, ' und den Restbetrag' if ab else ''))
        soll(o['listeOffen'] and o['karte'] and o['seite'], '%s: Seite «Rechnungen», Karte «Zahlung» und Rechnungsseite zeigen den offenen Betrag' % name)
    soll(abs(O['text']['total'] - 219.8) < 0.005, 'Preis als Text «19,90» zählt in der Summe (219.80, zeigt %.2f)' % O['text']['total'])
    m = O['mahnung']; soll(abs(m['qr'] - m['zahlbar']) < 0.005 and m['briefZahlbar'] and m['mailZahlbar'] and m['listeOffen'], 'Mahnung nach einer Anzahlung: überall der Restbetrag (%.2f)' % m['zahlbar'])
    v = O['voraus']['vz']; soll(v[0] == v[1] == v[3] and v[2] == 0 and v[4] == 0 and O['voraus']['zrVZ'] == 0, 'Vorauszahlung bleibt beim vereinbarten Betrag, auch wenn der Auftrag wächst; nichts mehr «offen» %s' % v)
    soll('abgezogen' in O['voraus']['karte2'] and 'Noch offen' not in O['voraus']['karte2'] and 'Admin' not in O['voraus']['karte2'], 'Karte «Vorauszahlung» nach der Schlussrechnung: nur noch, was eingegangen ist («%s»)' % O['voraus']['karte2'][:90])
    t = O['getrennt']; soll(t['split'] and abs(t['teile'][0] + t['teile'][1] - t['total']) < 0.005 and t['briefTotal'] and t['mailTotal'] and t['listeOffen'] and t['seite'],
                             'Getrennte Rechnung: Brief, E-Mail und Listen nennen die Summe der zwei Teile (%.2f + %.2f = %.2f; als Ganzes gerundet wären es %.2f)' % (t['teile'][0], t['teile'][1], t['total'], t['teile'][2]))
    b = O['getrenntBezahlt']; soll(b['split'] and abs(b['offen'] - 240) < 0.005 and b['listeOffen'] and b['karte'], 'Getrennt, ein Teil bezahlt: offen ist der andere Teil (%.2f)' % b['offen'])
    soll(abs(z['kz'] - z['sum']) < 0.005 and z['heute'], '«Heute», die Kennzahl «offen» und die Summe der Rechnungen stimmen überein: %.2f (%s)' % (z['sum'], z['heuteText'][:60]))
    s = z['satz']; soll(s['vor'] == s['nach'] and s['a1'][0] == s['a1'][1] and abs(s['teile'] - s['vor'][0]) < 0.06, 'MWST-Satz der Firma geändert: Rechnungen, die draussen sind, behalten Total und MWST %s → %s' % (s['vor'], s['nach']))
    soll(abs(s['entwurf'] - 107.7) < 0.005, 'Der Entwurf rechnet mit dem neuen Satz (107.70, zeigt %.2f)' % s['entwurf'])
    kk = z['kette']; soll(kk[0] == 0 and kk[2] >= 10 and not kk[3], '300 Zufallsrechnungen: Zeilen, Rabatt, Aufschlag, MWST und Rundung ergeben genau das Total; im PDF stehen dieselben Zahlen %s %s' % (kk[1], kk[3]))
    zw = z.get('zw') or []; soll(zw == [['234.50', '234.50'], ['', ''], ['', ''], ['171.96', '171.96']], 'Zwischensumme steht auf dem Papier und in der App, sobald nach mehreren Zeilen noch etwas dazukommt oder weggeht (MWST, Rundung); sonst nicht %s' % zw)
    gd = z.get('gedeckt') or []; soll(gd == [True, True, 40, False, 0], 'Deckt die Anzahlung die ganze Rechnung, zählt sie sofort nicht mehr als «Zahlung offen» (bisher einige Sekunden «CHF 0.00»); teilweise angezahlt bleibt sie drin %s' % gd)
    g2 = z.get('gedeckt2') or []; soll(g2 == [True, 100, False, True, True, True, 0], 'Teilrechnung deckt alles und wird erst nach der Schlussrechnung bezahlt: nicht mehr offen, und die App trägt «bezahlt» mit dem Datum der Zahlung nach (bisher blieb «Zahlung offen CHF 0.00») %s' % g2)
    soll(z['alt'] == [True, True, False, True, True], 'Dokumente von früher sehen aus wie bisher; neue zeigen die Preise, wie sie eingegeben sind %s' % z['alt'])
    q = z['quittung']; soll(len(q) > 4 and q[0] and q[1] and not q[2] and not q[3] and q[4], 'Verkauf im Laden, bezahlt: «Quittung» mit Ladenpreisen und enthaltener MWST (12.66 von 168.90), ohne «Laufkunde» %s' % q[:5])
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

async def umzug(neu):
    'Umzug in ein anderes Land mit neuer Währung (2.40): Alte Aufträge rechnen und drucken weiter wie vorher, jede Zeile zeigt ihre Währung, Summen mischen nie, «Umsatz & Steuern» rechnet je Muster'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js(r"""async()=>{
      var s=settingsVorMus();Object.assign(s,{iban:'CH9300762011623852957',firma:'Test AG',kStrasse:'Weg',kHausnr:'1',kPlz:'8000',kOrt:'Zürich',mwst:8.1,preiseOk:1,reTeilen:false});delete s.waehrung;delete s.land;saveSettings(s);
      var k=newRec('kunde',{anrede:'Herr',vorname:'Hans',nachname:'Altkunde',strasse:'Hauptweg 1',plz:'8400',ort:'Winterthur',email:'hans@example.com'});touch(k,{now:true});
      var alt=Date.now()-20*864e5,J=new Date().getFullYear(),JA=new Date(alt).getFullYear(),R={w0:settingsVorMus().waehrung||null};
      function mk(nr,pos,wann,extra){var re=Object.assign({nr:'R-'+nr,datum:isoOf(wann),positionen:pos,zahlungen:[],versandt:1,versandAt:wann,verrechnetAt:wann,status:'verrechnet',versandLog:[{at:wann,stufe:0,via:'Post',to:''}]},extra||{});
        var au=newRec('auftrag',{nr:String(nr),kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:re,createdAt:wann,datum:isoOf(wann),abr:{art:'rechnung',gewaehlt:true,kvEnt:'nein'}});au.createdAt=wann;touch(au,{now:true});return au}
      var a1=mk(70001,[{text:'Netto-Ware',menge:2,preis:49.9,mw:'exkl'},{text:'Arbeit',menge:1.5,preis:95,mw:'leist',einheit:'h'}],alt);
      var a2=mk(70002,[{text:'Kabel',menge:3,preis:50,mw:'inkl'},{text:'Montage',menge:2,preis:120,mw:'leist',einheit:'h'}],alt,{anzahlung:100,anzahlungAm:isoOf(alt)});
      var a3=mk(70003,[{text:'Lampe',menge:1,preis:189,mw:'inkl'}],alt);a3.rechnung.bezahltAm=isoOf(alt+864e5);a3.rechnung.bezahltAt=alt+864e5;touch(a3,{now:true});
      function kurz(d){return [d.total,d.netto,d.mwst,d.n,Object.keys(d.saetze).join('+')]}
      R.vor={t1:totals(rec(a1.id).rechnung).total,st:kurz(steuerDaten(JA,'vereinbart')),kz:kennzahlen().offen};
      umzugDurchfuehren({stichtag:todayISO(),mode:'auslaufen',neu:{land:'DE',waehrung:'EUR',mwst:19,iban:'DE89370400440532013000',firma:'Test GmbH',kStrasse:'Allee',kHausnr:'2',kPlz:'10115',kOrt:'Berlin'}});
      /* sofort, ohne zu warten */
      var m=musterOf(rec(a1.id));R.muster=m?[m.s.waehrung,m.s.land,m.s.mwst]:null;R.heute=[CUR(),LAND(),settings().mwst,settingsVorMus().waehrung];
      R.sofort=[totals(rec(a1.id).rechnung).total,reGeld(rec(a2.id)).offen,mitMuster(rec(a1.id),function(){return [CUR(),LAND(),settings().mwst].join('/')})];
      /* neue Aufträge: heute angelegt (nicht «vor einer Stunde»: kurz nach Mitternacht wäre das gestern und damit noch das alte Muster) */
      var b1=mk(70011,[{text:'Kabel',menge:2,preis:59.5,mw:'inkl'},{text:'Montage',menge:1,preis:119,mw:'leist',einheit:'h'}],Date.now()-1000);
      var b2=mk(70012,[{text:'Router',menge:1,preis:238,mw:'inkl'}],Date.now()-1000);b2.rechnung.bezahltAm=todayISO();b2.rechnung.bezahltAt=Date.now();touch(b2,{now:true});
      R.neu=[totals(rec(b1.id).rechnung).total,totals(rec(b1.id).rechnung).mwstTotal,auftragCur(rec(b1.id)),auftragCur(rec(a1.id))];
      /* Dokumente */
      async function pdf(a){var d=makeDoc(rec(a.id),'rechnung',null,{stufe:0,noMask:true});return (await pdfText(await docBytes(d))).join(' ')}
      var Pa=await pdf(a2),Pn=await pdf(b1);
      R.pdfAlt=[/CHF 390\.00/.test(Pa),/CHF 290\.00/.test(Pa),/EUR/.test(Pa),/Test AG/.test(Pa)&&!/Test GmbH/.test(Pa),/8,1 %/.test(Pa),/Zahlteil/.test(Pa)];
      R.pdfNeu=[/EUR 238,00/.test(Pn),/CHF/.test(Pn),/Test GmbH/.test(Pn),/19 %/.test(Pn)];
      /* Summen und Listen */
      R.kzHeute=kennzahlen().offen;R.stHeute=kurz(steuerDaten(J,'vereinbart'));R.bu=buVorschlaege().map(function(x){return String(x.text||x.t||'')}).join(' | ');
      navTo('dash');await new Promise(function(r){setTimeout(r,700)});
      R.heuteZeile=(function(){broDialog();uiTextFix(document.querySelector('#scrim'));var L=[].map.call(document.querySelectorAll('#scrim .zlz'),function(b){return b.innerText.replace(/\s+/g,' ')});closeDialog();return L})().filter(function(x){return /Zahlung offen/.test(x)})[0]||'';
      navTo('rech');await new Promise(function(r){setTimeout(r,900)});
      function zeile(a){var e=document.querySelector('.main [data-id="'+a.id+'"]');return e?e.innerText.replace(/\s+/g,' '):''}
      R.zeilen=[zeile(a1),zeile(a2),zeile(b1),zeile(a3),zeile(b2)];
      /* Umsatz & Steuern: heute und früheres Muster */
      S.stack=[];S.view='home';S.tab='admin';S.admDir='fin';S.admSub='finanzen';render();await new Promise(function(r){setTimeout(r,900)});
      var kn=[].slice.call(document.querySelectorAll('[data-act="sicht"]'));R.wahl=kn.map(function(b){return b.textContent.trim()+'|'+b.getAttribute('aria-pressed')});
      function karte(){var e=[].slice.call(document.querySelectorAll('.main .card')).filter(function(c){return /Umsatz und Übersicht/.test(c.innerText)})[0];return e?e.innerText.replace(/\s+/g,' '):''}
      R.finHeute=karte();if(kn[1])kn[1].click();await new Promise(function(r){setTimeout(r,1100)});
      R.finAlt=karte();R.altHeuer=new Date(alt).getFullYear()===J;R.ctxAlt=[CUR(),LAND(),settings().mwst].join('/');R.stAlt=kurz(steuerDaten(JA,'vereinbart'));R.kzAlt=kennzahlen().offen;
      R.methAus=[].slice.call(document.querySelectorAll('[data-act="steuer-meth"]')).every(function(b){return b.disabled});
      navTo('dash');await new Promise(function(r){setTimeout(r,500)});R.ctxDanach=[CUR(),LAND(),settings().mwst].join('/');R.kzDanach=kennzahlen().offen;
      /* alter Auftrag offen: seine Angaben; Brief und E-Mail in seiner Währung */
      go('auftrag',{id:a2.id,asec:'rech'});await new Promise(function(r){setTimeout(r,1900)});
      var seite=document.querySelector('.main').innerText.replace(/\s+/g,' ');R.seiteAlt=[/Total CHF 390\.00/.test(seite),/Noch offen CHF 290\.00/.test(seite),/EUR/.test(seite.replace(/Test GmbH/g,''))];
      var ml=rechnungMailText(rec(a2.id),0);R.mailAlt=[/CHF 390\.00/.test(ml),/CHF 290\.00/.test(ml)];
      /* Auswertung: je Sicht, nie Franken und Euro in einer Säule */
      try{recs('auftrag').forEach(function(a){if(!a.closedAt){a.closedAt=a.createdAt||Date.now();touch(a,{now:true})}});
        S.view='home';S.tab='admin';S.admSub='auswertung';SICHT.key=null;render();await new Promise(function(r){setTimeout(r,500)});
        function awS(){var it=awDaten().items;return [it.length,r2(it.reduce(function(q,x){return q+x.um},0))]}
        function awT(){var e=[].slice.call(document.querySelectorAll('.main .viz-root')).filter(function(x){return x.id!=='agGewinn'})[0]||document.querySelector('.main');return ((e?e.textContent:'').match(/(EUR|CHF)\s?[\d'.,]+/g)||[]).slice(0,1).join('')}
        function awG(){var k=document.querySelector('#agGewinn .hint'),D=gewinnJahr(+todayISO().slice(0,4));return [k?k.textContent.replace(/\s+/g,' ').split('· ').pop():'',D.j.um,D.j.ag]}
        var kw=[].slice.call(document.querySelectorAll('[data-act="sicht"]'));var t0=todayISO(),frueher=isoMonate(t0,-1,3).slice(0,4)===t0.slice(0,4)?isoMonate(t0,-1,3):t0.slice(0,4)+'-01-01';newRec('ausgabe',{t:'Alt',betrag:77,tag:t0.slice(0,4)+'-01-01',rh:'',bez:{},cur:'CHF'});newRec('ausgabe',{t:'Neu',betrag:55,tag:t0,rh:'',bez:{},cur:'EUR'});render();await new Promise(function(r){setTimeout(r,300)});kw=[].slice.call(document.querySelectorAll('[data-act="sicht"]'));
        R.aw=[kw.length,awS(),awT(),recs('auftrag').filter(function(a){return a.closedAt&&a.status==='abgeschlossen'}).length];R.gew=[awG()];
        if(kw[1]){kw[1].click();await new Promise(function(r){setTimeout(r,600)});R.aw.push(awS());R.aw.push(awT());R.gew.push(awG())}}catch(e){R.aw=['ERR '+e.message]}
      navTo('dash');await Local.flushAll();return R}""")
    soll(z['w0'] is None, 'Ausgangslage wie bei den meisten Firmen: Die Währung steht nicht in den Firmenangaben (kommt vom Gerät)')
    soll(z['muster'] == ['CHF', 'CH', 8.1] and z['heute'] == ['EUR', 'DE', 19, 'EUR'], 'Der Umzug schreibt Währung und Land ins alte Muster und in die neuen Angaben %s %s' % (z['muster'], z['heute']))
    soll(abs(z['vor']['t1'] - 250.35) < 0.005 and abs(z['sofort'][0] - 250.35) < 0.005 and abs(z['sofort'][1] - 290) < 0.005 and z['sofort'][2] == 'CHF/CH/8.1',
         'Sofort nach dem Umzug: Der alte Auftrag rechnet wie vorher (CHF 250.35 auf 5 Rappen, offen 290.00, 8.1 %%) %s' % z['sofort'])
    soll(abs(z['neu'][0] - 238) < 0.005 and abs(z['neu'][1] - 38) < 0.005 and z['neu'][2:] == ['EUR', 'CHF'], 'Der neue Auftrag rechnet in Euro mit 19 %% (238.00, MWST 38.00) %s' % z['neu'])
    soll(z['pdfAlt'] == [True, True, False, True, True, True], 'Rechnung zum alten Auftrag, nach dem Umzug gedruckt: Franken, alte Adresse, 8,1 %%, QR-Zahlteil %s' % z['pdfAlt'])
    soll(z['pdfNeu'] == [True, False, True, True], 'Rechnung zum neuen Auftrag: Euro, neue Adresse, 19 %% %s' % z['pdfNeu'])
    soll(abs(z['vor']['kz'] - 540.35) < 0.005 and abs(z['kzHeute'] - 238) < 0.005 and z['stHeute'][:4] == [476, 400, 76, 2],
         'Summen von heute zählen nur Euro: offen 238.00, Umsatz 476.00, MWST 76.00 (vorher mit Franken vermischt) %s %s' % (z['kzHeute'], z['stHeute']))
    hz = z['heuteZeile'].replace('\u00a0', ' '); soll('EUR 238,00' in hz and 'CHF 540.35' in hz, '«Heute» nennt die offenen Beträge je Währung: «%s»' % hz[-60:])
    Z = z['zeilen']; soll('CHF' in Z[0] and 'EUR' not in Z[0] and 'CHF' in Z[1] and '290.00' in Z[1] and 'EUR 238,00' in Z[2] and 'CHF' in Z[3] and 'EUR' in Z[4],
                          'Seite «Rechnungen»: Jede Zeile zeigt ihre eigene Währung und Zahlenart %s' % [x[-40:] for x in Z[:3]])
    soll('Test GmbH' not in z['bu'].replace('R-7001', '') and 'R-70011' in z['bu'] and 'R-70001' not in z['bu'] and 'R-70002' not in z['bu'], 'Die Buchhaltung schlägt nur Rechnungen in der Währung von heute vor')
    soll(len(z['wahl']) == 2 and z['wahl'][0].startswith('Test GmbH · EUR') and z['wahl'][1].startswith('Test AG · CHF'), '«Umsatz & Steuern»: Wahl zwischen heute und dem früheren Muster %s' % z['wahl'])
    # «Verrechnet <Jahr>» nennt das laufende Jahr: In den ersten Januartagen liegen die alten Rechnungen (20 Tage alt) im Vorjahr, dann steht dort 0.00
    soll('EUR 238,00' in z['finHeute'].replace('\u00a0', ' ') and 'CHF 540.35' in z['finAlt'].replace('\u00a0', ' ') and ('CHF 829.35' in z['finAlt'].replace('\u00a0', ' ')) == z['altHeuer'] and 'EUR' not in z['finAlt'],
         'Früheres Muster gewählt: Die Karte zeigt die Franken-Zahlen (verrechnet %s, offen 540.35)' % ('829.35' if z['altHeuer'] else 'im laufenden Jahr noch nichts'))
    soll(z['ctxAlt'] == 'CHF/CH/8.1' and z['stAlt'] == z['vor']['st'] and abs(z['kzAlt'] - 540.35) < 0.005 and z['methAus'], 'Die MWST-Zahlen des früheren Musters sind dieselben wie vor dem Umzug %s' % z['stAlt'])
    aw = z.get('aw') or []; soll(len(aw) == 6 and aw[0] == 2 and aw[1] == [2, 400] and 'EUR' in aw[2] and aw[4][0] == 3 and abs(aw[4][1] - z['vor']['st'][1]) < 0.005 and 'CHF' in aw[5] and aw[1][0] + aw[4][0] == aw[3], 'Auswertung nach dem Umzug: je Sicht, nie Franken und Euro in einer Säule (bisher «EUR» über alles); Umsatz netto wie in «Umsatz & Steuern» %s' % aw[:6])
    gw = z.get('gew') or []; soll(len(gw) == 2 and gw[0][0] == 'EUR' and gw[0][2] == 5500 and gw[1][0] == 'CHF' and gw[1][2] == 7700 and gw[0][1] != gw[1][1], 'Gewinn nach dem Umzug: Umsatz und Ausgaben je Währung getrennt %s' % gw)
    soll(z['ctxDanach'] == 'EUR/DE/19' and abs(z['kzDanach'] - 238) < 0.005, 'Nach dem Verlassen der Seite gilt wieder das Muster von heute')
    soll(z['seiteAlt'] == [True, True, False] and z['mailAlt'] == [True, True], 'Alter Auftrag geöffnet: Seite, Brief und E-Mail in Franken %s %s' % (z['seiteAlt'], z['mailAlt']))
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

KOMBI_JS = r'''async(prof)=>{
  __PDFTEXT__;
  var s=settings();Object.assign(s,{iban:'CH9300762011623852957',firma:'Test AG',kStrasse:'Weg',kHausnr:'1',kPlz:'8000',kOrt:'Zürich',mwst:8.1,preiseOk:1,reTeilen:false,mahnGebuehr:20},prof.s||{});saveSettings(s);try{CURC.v=null;ZSC.v=null;W_FD={}}catch(e){}
  var k=newRec('kunde',{anrede:'Herr',vorname:'Hans',nachname:'Geld',strasse:'Hauptweg 1',plz:'8400',ort:'Winterthur',email:'hans@example.com'});touch(k,{now:true});
  var QL=[],qrV=qrDaten;qrDaten=function(){var q=qrV.apply(this,arguments);QL.push(q&&q.amount!=null?q.amount:null);return q};
  var n=0,alt=Date.now()-5*864e5,uralt=Date.now()-70*864e5,BAD={},NCHK=0,NPDF=0,MAL=prof.mal||1,FEHL=[],NST=0;
  function mk(pos,extra,auf,wann){n++;var re=Object.assign({nr:'R-'+(60000+n),datum:todayISO(),positionen:pos,zahlungen:[]},extra||{});var o=Object.assign({nr:String(60000+n),kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:re,abr:{art:'rechnung',gewaehlt:true,kvEnt:'nein'}},auf||{});
    if(wann){o.createdAt=wann;o.datum=isoOf(wann)}var au=newRec('auftrag',o);if(wann)au.createdAt=wann;touch(au,{now:true});return au}
  function raus(o,wann){wann=wann||alt;return Object.assign({versandt:1,versandAt:wann,verrechnetAt:wann,status:'verrechnet',versandLog:[{at:wann,stufe:0,via:'Post',to:''}],datum:isoOf(wann)},o||{})}
  function m(x){return Math.round(x*MAL*100)/100}
  var POS={
    misch:function(){return [{text:'Kabel',menge:3,preis:m(50),mw:'inkl'},{text:'Montage',menge:2,preis:m(120),mw:'leist',einheit:'h'}]},
    netto:function(){return [{text:'Netto-Ware',menge:2,preis:m(49.9),mw:'exkl'},{text:'Arbeit',menge:1.5,preis:m(95),mw:'leist',einheit:'h'}]},
    krumm:function(){return [{text:'A',menge:1,preis:m(149.97),mw:'inkl'},{text:'C',menge:3,preis:m(7.33),mw:'inkl'},{text:'E',menge:1.5,preis:m(95.33),mw:'leist',einheit:'h'}]},
    saetze:function(){return [{text:'Buch',menge:2,preis:m(24.5),mw:'inkl',vs:2.6},{text:'Lampe',menge:1,preis:m(189),mw:'inkl'},{text:'Montage',menge:1,preis:m(120),mw:'leist',einheit:'h'}]}
  };
  function zahl(x){return String(x).replace(/[’'\s\u00a0\u202f]/g,'')}
  function sum(L,f){return r2(L.filter(f).reduce(function(q,x){return q+(+x.offen||0)},0))}
  function gl(x,y){return Math.abs((+x||0)-(+y||0))<0.0051}
  async function pruef(au,name,stufe){var a=rec(au.id),re=a.rechnung,E=[];S.id=a.id;NCHK++;
    function nein(was,ist){E.push(was+(ist!==undefined?' ['+ist+']':''))}
    function W(b){return mitMuster(a,function(){return zahl(CUR()+chf(b))})}
    function hat(text,b){var z=zahl(text);return z.indexOf(W(b))>=0||z.indexOf(mitMuster(a,function(){return zahl('CHF'+chf(b))}))>=0}
    try{
    var G=reGeld(a),t=mitMuster(a,function(){return totals(re)});
    if(!gl(G.offen,reOffenBetrag(a)))nein('offen≠reOffenBetrag',G.offen+'/'+reOffenBetrag(a));
    if(!G.split&&!gl(G.total,t.total))nein('reGeld.total≠totals',G.total+'/'+t.total);
    if(G.split&&!gl(G.total,mitMuster(a,function(){return r2(zrTotal(re,'d')+zrTotal(re,'p'))})))nein('getrennt: Total≠Summe der Teile',G.total);
    /* Kette */
    var K=t.k,sv=K.V.reduce(function(q,x){return q+x.v},0),links=r2(K.S-K.rabArb-K.R+K.A+sv+(t.rundung||0));if(!gl(links,t.total))nein('Kette ergibt nicht das Total',links+'/'+t.total);
    /* Bank-Zuordnung */
    var Z=zrEintraege(a),zRE=sum(Z,function(x){return !x.tr&&!x.vz&&!x.storno&&!x.teil&&!x.bezahlt}),zTR=sum(Z,function(x){return x.tr&&!x.bezahlt}),zT=sum(Z,function(x){return x.teil&&!x.bezahlt}),zVZ=sum(Z,function(x){return x.vz&&!x.bezahlt});
    if(G.split){if(!gl(zT,G.offen))nein('Bank: offene Teile≠offen',zT+'/'+G.offen)}
    else{if(!gl(zRE,G.zahlbar))nein('Bank: Rechnung≠Zahlteil',zRE+'/'+G.zahlbar);if(!gl(zRE+zTR,G.offen))nein('Bank: Rechnung+Teilrechnungen≠offen',(zRE+zTR)+'/'+G.offen)}
    if(zVZ>0.004)nein('Bank: Vorauszahlung noch offen, obwohl die Rechnung draussen ist',zVZ);
    /* Dokument */
    var d=makeDoc(a,'rechnung',null,{stufe:stufe||0,noMask:true});if(stufe){d.stufe=stufe;if(d.snap)d.snap.stufe=stufe}
    QL.length=0;var T=await pdfText(await docBytes(d)),q0=d.snap&&d.snap.qr?d.snap.qr.amount:null,qrs=QL.filter(function(x){return x!=null});NPDF++;
    var alles=T.join(' '),brief=T[0]||'';S.view='auftrag';S.id=a.id;try{MUS_V.t=0}catch(e9){}var mail=rechnungMailText(a,stufe||0),karteH=zahlKarte136(Object.assign({},a,{art:'bestellung'})).replace(/<[^>]+>/g,' '),seiteH=rechnungHTML(a).replace(/<[^>]+>/g,' ');S.view='home';try{MUS_V.t=0}catch(e9){}
    var zahlen=[];  /* was der Kunde jetzt zahlen soll */
    if(G.offen>0.004){
      if(stufe>=2){var mg=mitMuster(a,function(){return mahnGesamt(a,re,totals(re),settings(),stufe,todayISO())});
        if(mg.teile)Object.keys(mg.teile).forEach(function(kk){zahlen.push(mg.teile[kk].total)});else zahlen.push(mg.total);
        if(!hat(brief,mg.total))nein('Mahnbrief nennt den Gesamtbetrag nicht',mg.total);if(!hat(mail,mg.total))nein('Mahn-E-Mail nennt den Gesamtbetrag nicht',mg.total)}
      else if(G.split){var tb=re.teilBezahlt||{};mitMuster(a,function(){['d','p'].forEach(function(kk){if(!tb[kk])zahlen.push(zrTotal(re,kk))})})}
      else zahlen.push(G.zahlbar)}
    if(prof.qr&&mitMuster(a,function(){return /^(CH|LI)/.test(String(settings().iban||''))})){
      var ist=(qrs.length?qrs:(q0!=null?[q0]:[])).map(function(x){return r2(x)}).sort(),sollq=zahlen.filter(function(x){return x>0.004}).map(function(x){return r2(x)}).sort();
      var uniq=ist.filter(function(x,i){return ist.indexOf(x)===i});
      if(JSON.stringify(uniq)!==JSON.stringify(sollq.filter(function(x,i){return sollq.indexOf(x)===i})))nein('Zahlteil',JSON.stringify(uniq)+' statt '+JSON.stringify(sollq));
      if(!sollq.length&&/Zahlteil/.test(alles))nein('Zahlteil gedruckt, obwohl nichts offen ist')}
    if(G.offen>0.004&&!(stufe>=2)){var summe=r2(zahlen.reduce(function(q,x){return q+x},0));
      if(!G.split&&G.weg>0.004){if(!stufe&&!hat(brief,G.total))nein('Brief ohne Total',G.total);if(!hat(brief,G.zahlbar))nein('Brief ohne Restbetrag',G.zahlbar);if(!hat(mail,G.zahlbar))nein('E-Mail ohne Restbetrag',G.zahlbar);if(!hat(T.slice(1).join(' '),G.zahlbar))nein('Rechnung ohne Restbetrag',G.zahlbar)}
      else{if(!hat(brief,summe))nein('Brief nennt den offenen Betrag nicht',summe);if(!hat(mail,summe))nein('E-Mail nennt den offenen Betrag nicht',summe)}}
    if(!G.split&&!hat(T.slice(1).join(' ')||alles,G.total))nein('Rechnung (PDF) ohne Total',G.total);
    /* Listen und Karten */
    if(G.offen>0.004){
      var h=rechnungenHTML(),i=h.indexOf('data-id="'+a.id+'"'),zeile=i<0?'':h.slice(i,h.indexOf('</button>',i)).replace(/<[^>]+>/g,' ');
      if(i<0)nein('nicht in der Liste «Rechnungen»');else if(!hat(zeile,G.offen))nein('Liste «Rechnungen» zeigt den offenen Betrag nicht',zahl(zeile).slice(-60));
      if(!hat(karteH,G.offen))nein('Karte «Zahlung» zeigt den offenen Betrag nicht');
      if(!hat(seiteH,G.offen))nein('Rechnungsseite zeigt den offenen Betrag nicht')}
    /* MWST-Datei und Buchhaltung */
    var M=mitMuster(a,function(){return mwdTeile(a,re)}),B=mitMuster(a,function(){return buTeile(a,re)});
    if(M){var su=0;Object.keys(M.s).forEach(function(r){su+=M.s[r].n+M.s[r].v});if(su!==M.T)nein('MWST-Datei: Sätze ergeben nicht das Total',su+'/'+M.T);
      if(!gl(M.T/100,mitMuster(a,function(){return bc(G.total)/100})))nein('MWST-Datei: Total≠Rechnung',M.T/100+'/'+G.total)}
    if(B&&M&&B.T!==M.T)nein('Buchhaltung≠MWST-Datei',B.T+'/'+M.T);
    if(B&&M&&!buBrutto()){var mv=0;Object.keys(M.s).forEach(function(r){mv+=M.s[r].v});if(B.V!==mv)nein('Buchhaltung: MWST≠MWST-Datei',B.V+'/'+mv)}
    }catch(e){nein('FEHLER '+e.message+' '+String(e.stack||'').split('\n')[1])}
    if(E.length)BAD[name]=E;return a}
  /* Zustände */
  var PAY=['nichts','anz','vz','teil','voll','ueber'],SPL=[false,true],STF=[0,1,2],RAB=[[0,false],[10,true]],LISTE=[];
  Object.keys(POS).forEach(function(pk){PAY.forEach(function(pay){SPL.forEach(function(spl){STF.forEach(function(stf){RAB.forEach(function(rb){
    if(stf>0&&(pay==='voll'||pay==='ueber'))return;LISTE.push([pk,pay,spl,stf,rb])})})})})});
  if(prof.schritt)LISTE=LISTE.filter(function(x,i){return i%prof.schritt===(prof.rest||0)});
  var kz0=kennzahlen().offen,umz=false,halb=Math.floor(LISTE.length/2),SUMME=0,KZ=[],IDS=[],GES=0,heute='';
  for(var li=0;li<LISTE.length;li++){var c=LISTE[li],pk=c[0],pay=c[1],spl=c[2],stf=c[3],rb=c[4],name=[pk,pay,spl?'getrennt':'eine',stf?'Mahnung'+stf:'',rb[0]?'Rabatt':'' ].filter(Boolean).join(' ');
    if(prof.umzug&&!umz&&li===halb){umz=true;umzugDurchfuehren({stichtag:todayISO(),mode:'auslaufen',neu:prof.umzug});try{CURC.v=null;ZSC.v=null;W_FD={}}catch(e){}
      for(var ai=0;ai<IDS.length;ai++){var vorher=reGeld(rec(IDS[ai][0])).offen;if(!gl(vorher,IDS[ai][3]))BAD[IDS[ai][1]+' (alter Auftrag nach dem Umzug)']=['offen war '+IDS[ai][3]+', nach dem Umzug '+vorher];else await pruef(rec(IDS[ai][0]),IDS[ai][1]+' (alter Auftrag, nach dem Umzug geprüft)',IDS[ai][2])}}
    if(umz)name+=' (nach Umzug)';
    s=settings();if(!!s.reTeilen!==spl){s.reTeilen=spl;saveSettings(s)}
    var wann=stf?uralt:alt,vor=prof.umzug&&!umz?Date.now()-30*864e5:null,ex=raus({rabatt:rb[0],aufschlagAn:rb[1],aufschlagPct:5},wann),auf={},au;
    if(stf){ex.mahnstufe=stf;ex.mahnAt=stf===2?{1:Date.now()-20*864e5,2:Date.now()-864e5}:{1:Date.now()-864e5}}
    try{
    if(pay==='vz'){au=mk(POS[pk](),{status:'entwurf',rabatt:rb[0],aufschlagAn:rb[1],aufschlagPct:5},{art:'bestellung'},vor);vzV(au).pct=50;var so=vzSoll(au);vzV(au).zahlungen.push({id:'vz'+n,chf:so,datum:isoOf(wann),at:wann,von:'Test'});touch(au,{now:true});vzSyncRe(au);au=rec(au.id);Object.assign(au.rechnung,ex);touch(au,{now:true})}
    else{if(pay==='teil')auf.teilrechnungen=[{id:'tA'+n,betrag:m(100),datum:isoOf(wann),bezahltAm:isoOf(wann)},{id:'tB'+n,betrag:m(50),datum:isoOf(wann)}];
      au=mk(POS[pk](),ex,auf,vor);
      if(pay==='anz'){au.rechnung.anzahlung=m(100);au.rechnung.anzahlungAm=isoOf(wann);touch(au,{now:true})}
      if(pay==='voll'||pay==='ueber'){var tt=mitMuster(au,function(){return totals(au.rechnung).total});au.rechnung.anzahlung=r2(tt+(pay==='ueber'?m(50):0));au.rechnung.anzahlungAm=isoOf(wann);touch(au,{now:true})}}
    await pruef(au,name,stf);
    if(pay==='nichts'&&stf===0){var a9=rec(au.id),G9=reGeld(a9),S9=reSummen(a9),b0=kennzahlen().bezJ;a9.rechnung.bezahltAm=todayISO();a9.rechnung.bezahltAt=Date.now();touch(a9,{now:true});
      var b1=kennzahlen().bezJ;if(!gl(b1-b0,G9.total))BAD[name+' · bezahlt']=['Kennzahl «bezahlt» steigt um '+r2(b1-b0)+' statt '+G9.total];
      reStorno(a9,'Test');var x9=(rec(au.id).rechnungStorniert||[])[0];if(!x9||!gl(x9.total,G9.total)||!gl(x9.mwstTotal,S9.mwst))BAD[name+' · Storno']=['Gutschrift '+(x9&&x9.total)+' / MWST '+(x9&&x9.mwstTotal)+' statt '+G9.total+' / '+S9.mwst];
      var st9=reSteuer(rec(au.id).rechnung);NST++}
    var off1=reGeld(rec(au.id)).offen;IDS.push([au.id,name,stf,off1]);SUMME=r2(SUMME+off1)
    }catch(e){FEHL.push(name+': '+e.message)}
    if(li%24===23||li===LISTE.length-1){
      var jeW={},erst={};IDS.forEach(function(q){var x=rec(q[0]),c=auftragCur(x);if(!reVersandt(x.rechnung)||reBezahlt(x.rechnung))return;jeW[c]=r2((jeW[c]||0)+reGeld(x).offen);if(!erst[c])erst[c]=x});
      var kz=r2(kennzahlen().offen-kz0),sollKz=r2(jeW[CUR()]||0);KZ.push([li,kz,sollKz,Object.keys(jeW).join('+')]);
      if(!gl(kz,sollKz))BAD['Kennzahl nach '+(li+1)]=['Kennzahl «offen» '+kz+' ≠ Summe '+sollKz+' ('+CUR()+')'];
      S.view='home';S.stack=[];navTo('dash');await new Promise(function(r){setTimeout(r,350)});
      heute=(function(){broDialog();uiTextFix(document.querySelector('#scrim'));var L=[].map.call(document.querySelectorAll('#scrim .zlz'),function(b){return b.innerText.replace(/\s+/g,' ')});closeDialog();return L})().filter(function(x){return /Zahlung offen/.test(x)})[0]||'';
      Object.keys(jeW).forEach(function(c){var w=mitMuster(erst[c],function(){return zahl(c+chf(jeW[c]))});if(jeW[c]>0.004&&zahl(heute).indexOf(w)<0)BAD['Heute nach '+(li+1)+' '+c]=['«Heute» zeigt '+w+' nicht: '+heute]});
      IDS.forEach(function(q){var x=rec(q[0]);if(x)delRec(x)});IDS=[];GES=r2(GES+SUMME);SUMME=0;var kzn=r2(kennzahlen().offen-kz0);if(!gl(kzn,0))BAD['Nach dem Löschen '+(li+1)]=['Kennzahl «offen» bleibt bei '+kzn]}
  }
  await Local.flushAll();return {n:NCHK,pdf:NPDF,nst:NST,bad:BAD,fehl:FEHL,summe:GES,heute:heute,cur:CUR(),kz:KZ.slice(-2)}}'''
KOMBI_PROFILE = [
    ('Schweiz, Franken', {'s': {}, 'qr': 1, 'schritt': 7}),
    ('Deutschland, Euro', {'s': {'land': 'DE', 'waehrung': 'EUR', 'mwst': 19, 'iban': 'DE89370400440532013000', 'kPlz': '10115', 'kOrt': 'Berlin'}, 'qr': 0, 'schritt': 8}),
    ('Japan, Yen ohne Rappen', {'s': {'land': 'JP', 'waehrung': 'JPY', 'mwst': 10, 'iban': '', 'kPlz': '100-0001', 'kOrt': 'Tokyo'}, 'qr': 0, 'mal': 100, 'schritt': 6}),
    ('Firma ohne MWST', {'s': {'mwst': 0, 'mwstSaetze': []}, 'qr': 1, 'schritt': 7, 'rest': 1}),
    ('Umzug Schweiz → Deutschland mitten in der Arbeit', {'s': {}, 'qr': 1, 'schritt': 5, 'rest': 2, 'umzug': {'land': 'DE', 'waehrung': 'EUR', 'mwst': 19, 'iban': 'DE89370400440532013000', 'kPlz': '10115', 'kOrt': 'Berlin', 'firma': 'Test GmbH', 'kStrasse': 'Allee', 'kHausnr': '2'}}),
]
async def konstellationen(neu):
    'Viele Konstellationen, eine Wahrheit (2.40): Anzahlung, Vorauszahlung, Teilrechnung, getrennt, Mahnung, Rabatt und Aufschlag in fünf Arten von Firmen; jede Rechnung an jeder Stelle abgelesen'
    js = KOMBI_JS.replace('__PDFTEXT__', PDFTEXT)
    for name, prof in KOMBI_PROFILE:
        g = await neu(); await g.firma_gruenden()
        r = await g.js(js, prof)
        arten = sorted(set(e.split(' [')[0] for E in r['bad'].values() for e in E))
        soll(r['n'] >= 25 and r['pdf'] >= 25 and (r.get('nst') or 0) >= 3 and not r['bad'] and not r['fehl'],
             '%s: %d Rechnungen, %d Dokumente, %d Storni; Listen, Karten, Brief, E-Mail, Zahlteil, Bank-Zuordnung, Kennzahl, «Heute», MWST-Datei und Buchhaltung nennen dieselben Beträge %s %s' % (name, r['n'], r['pdf'], r.get('nst') or 0, arten[:4], r['fehl'][:2]))
        soll(not g.fehler, '%s: keine Programmfehler %s' % (name, g.fehler[:2]))

async def lieferung(neu):
    'Bestellung mit Montage (2.40): «Wir bringen sie mit» als dritter Weg; nach dem Servicegang gilt die Ware als geliefert; Anfahrt ohne «von Hauptsitz aus» bei einem Standort'
    g = await neu(); await g.firma_gruenden()
    z = await g.js(r"""async()=>{var s=settings();Object.assign(s,{iban:'CH9300762011623852957',mwst:8.1,preiseOk:1});saveSettings(s);
      var k=newRec('kunde',{anrede:'Herr',vorname:'Hans',nachname:'Liefer',strasse:'Hauptweg 1',plz:'8400',ort:'Winterthur'});touch(k,{now:true});
      var a=newRec('auftrag',{nr:'90001',kundeId:k.id,art:'bestellung',status:'offen',docs:[],bestellung:{rows:[{text:'Fernseher',menge:1,preis:1890,mw:'inkl',status:'geliefert'}],status:'geliefert'}});touch(a,{now:true});
      var o={stand0:liefStandText(a),schritt0:liefSchritt(a).t};
      go('auftrag',{id:a.id,asec:'bestell'});await new Promise(function(r){setTimeout(r,900)});
      o.knoepfe=[].slice.call(document.querySelectorAll('[data-act="lf-art"]')).map(function(b){return b.textContent.trim()});
      var b=document.querySelector('[data-act="lf-art"][data-v="mit"]');if(b)b.click();await new Promise(function(r){setTimeout(r,700)});
      a=rec(a.id);o.art=a.lieferung&&a.lieferung.art;o.stand1=liefStandText(a);o.schritt1=liefSchritt(a).t;
      var t0=Date.now()-3600e3,e=neuerEinsatz(a,'SF',{datum:isoOf(t0),zeit:'10:00'},'laufend');e.zeit=Object.assign(e.zeit||{},{segs:[{start:t0,stop:t0+50*6e4}],korr:0,ansatz:120});e.status='erledigt';e.erledigtAt=t0+50*6e4;touch(e,{now:true,keepStatus:true});
      a=rec(a.id);o.nach=[!!(a.lieferung&&a.lieferung.erledigtAt),liefStandText(a),liefCls(a)];
      go('auftrag',{id:a.id,asec:'bestell'});await new Promise(function(r){setTimeout(r,900)});o.karte=(document.querySelector('#liefCard')||{textContent:''}).textContent.replace(/\s+/g,' ');
      var c=newRec('auftrag',{nr:'90002',kundeId:k.id,art:'bestellung',status:'abgeschlossen',docs:[],bestellung:{rows:[{text:'Radio',menge:1,preis:99,mw:'inkl',status:'geliefert'}],status:'geliefert'}});touch(c,{now:true});
      o.zu=[liefStandText(c),liefCls(c)];
      /* Ware noch nicht da: Der Servicegang liefert nichts aus */
      var d=newRec('auftrag',{nr:'90003',kundeId:k.id,art:'bestellung',status:'offen',docs:[],lieferung:{art:'mit'},bestellung:{rows:[{text:'Lampe',menge:1,preis:99,mw:'inkl',status:'bestellt'}],status:'bestellt'}});touch(d,{now:true});
      var e2=neuerEinsatz(d,'SF',{datum:isoOf(t0),zeit:'10:00'},'laufend');e2.status='erledigt';e2.erledigtAt=t0;touch(e2,{now:true,keepStatus:true});o.frueh=[!!rec(d.id).lieferung.erledigtAt,liefStandText(rec(d.id))];
      o.anf=[anfBasen().length,anfText({rest:false,ort:'Winterthur',basis:'Hauptsitz'}),anfText({rest:true,basis:'Hauptsitz'}),anfKlammer('Hauptsitz')];
      var f0=montageForm();lsSet('servicemappe.sgIA','1');var f1=montageForm();lsSet('servicemappe.sgIA','0');var m=newRec('auftrag',{nr:'90004',kundeId:k.id,art:'bestellung',status:'offen',docs:[]});montageLieferung(m);o.mont=[f0,f1,m.lieferung&&m.lieferung.art];
      navTo('dash');await Local.flushAll();return o}""")
    soll(z['knoepfe'] == ['Abholen im Laden', 'Per Post', 'Wir bringen sie mit'] and z['schritt0'].endswith('Wie kommt sie zum Kunden?'), 'Lieferung: drei Wege zur Wahl %s' % z['knoepfe'])
    soll(z['art'] == 'mit' and z['stand1'] == 'Bereit zum Mitbringen' and 'zum Termin mit' in z['schritt1'], '«Wir bringen sie mit» gewählt: «%s»' % z['stand1'])
    soll(z['nach'] == [True, 'Geliefert', 'ok'] and 'Geliefert am' in z['karte'] and 'Abgeholt' not in z['karte'], 'Servicegang erledigt: Die Ware gilt als geliefert, die Karte sagt es')
    soll(z['zu'] == ['Geliefert', 'ok'], 'Abgeschlossener Auftrag ohne gewählten Weg: nicht mehr «Im Lager, Lieferung offen» %s' % z['zu'])
    soll(z['frueh'][0] is False, 'Ist die Ware noch nicht eingetroffen, liefert ein Servicegang nichts aus %s' % z['frueh'])
    soll(z['anf'] == [1, 'Pauschale Winterthur', 'Pauschale', '(Pauschale)'], 'Anfahrt-Pauschale ohne «von Hauptsitz aus», wenn es nur einen Standort gibt %s' % z['anf'])
    soll(z['mont'] == ['SF', 'IA', 'mit'], 'Bestellung mit Montage: kurzer Rapport statt Installationsformular (ausser es wurde gewählt), Ware «Wir bringen sie mit» %s' % z['mont'])
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

async def zeitkonto(neu):
    'Zeit und Aufwand (2.40): Wer nie gestempelt hat, hat kein Soll; der Aufwand im Auftrag sagt, wie viele Stunden verrechnet werden'
    g = await neu(); await g.firma_gruenden()
    z = await g.js(r"""async()=>{var s=settings();Object.assign(s,{mwst:8.1,preiseOk:1});saveSettings(s);
      var u=newRec('user',{name:'Luca Test',vorname:'Luca',nachname:'Test',role:'mitarbeiter'});touch(u,{now:true});
      var ym=curMonat(),iso=todayISO(),o={kind0:zeDayKind(iso,null,u.id)},m=zeMonth(u.id,ym);o.m0=[m.ist,m.sollBis,m.saldoBis,m.fehlend.length];
      var ich=Auth.user;try{Auth.user={id:u.id,name:u.name,role:'mitarbeiter'};o.knopf=/data-act="ze-punch"/.test(konto42PunchHTML(iso,null))}catch(x){o.knopf='ERR '+x.message}finally{Auth.user=ich}
      var r=zeEnsure(u.id,ym,'Luca Test');r.days=r.days||{};r.days[iso]={beginn:'08:00',ende:'12:00'};touch(r,{now:true});
      var m1=zeMonth(u.id,ym);o.m1=[m1.ist,m1.sollBis,m1.saldoBis,zeSollMinU(u.id)];o.wd=zeIsWorkday(iso);
      r=zeRec(u.id,ym);r.days[iso]={beginn:'08:00'};touch(r,{now:true});var m2=zeMonth(u.id,ym);o.m2=[m2.ist,m2.sollBis,m2.saldoBis,zeState(zeDay(zeRec(u.id,ym),iso))];
      r=zeRec(u.id,ym);r.days[iso]={beginn:'08:00',ende:'12:00'};touch(r,{now:true});var m3=zeMonth(u.id,ym);o.m3=[m3.ist,m3.sollBis,m3.saldoBis];
      /* Aufwand: zwei Servicegänge, 72 und 63 Minuten, je auf 15 Minuten aufgerundet */
      var k=newRec('kunde',{anrede:'Herr',vorname:'Hans',nachname:'Zeit',strasse:'Hauptweg 1',plz:'8400',ort:'Winterthur'});touch(k,{now:true});
      var a=newRec('auftrag',{nr:'80001',kundeId:k.id,art:'reparatur',status:'offen',docs:[]});touch(a,{now:true});
      var t0=new Date();t0.setDate(t0.getDate()-1);t0.setHours(9,0,0,0);t0=t0.getTime();
      function eins(segs,korr){var e=neuerEinsatz(a,'SF',{datum:isoOf(segs[0][0]),zeit:'09:00'},'laufend');e.zeit=Object.assign(e.zeit||{},{segs:segs.map(function(q){return {start:q[0],stop:q[1]}}),korr:korr||0,ansatz:120});e.status='erledigt';e.erledigtAt=segs[segs.length-1][1];touch(e,{now:true,keepStatus:true});return e}
      eins([[t0,t0+67*6e4]],5);eins([[t0+3*36e5,t0+3*36e5+25*6e4],[t0+4*36e5,t0+4*36e5+38*6e4]],0);touch(a,{now:true});try{vzWeg()}catch(x){}
      a=rec(a.id);o.summe=[arbSumme(a).t,arbSummeChf(a).t];o.karte=arbeitFormHTML(a).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
      var e3=newRec('auftrag',{nr:'80002',kundeId:k.id,art:'reparatur',status:'offen',docs:[]});touch(e3,{now:true});a=e3;eins([[t0,t0+60*6e4]],0);o.glatt=arbCardHTML(rec(e3.id)).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
      o.klein=[kleinPreis()];var s2=settings();s2.kleinmaterial=4.5;saveSettings(s2);o.klein.push(kleinPreis());
      await Local.flushAll();return o}""")
    soll(z['m0'] == [0, 0, 0, 0] and (z['kind0'] == 'arbeit' or not z['wd']) and (z['knopf'] or not z['wd']), 'Nie gestempelt: kein Soll, kein Minus (vorher jeden Arbeitstag −8:24); der Knopf «Kommen» steht da %s %s' % (z['m0'], z['kind0']))
    soll(z['m1'][0] == 240 and (z['m1'][1] == z['m1'][3] or not z['wd']) and z['m1'][2] == 240 - z['m1'][1], 'Ab dem ersten Stempeln zählt das Soll %s' % z['m1'])
    soll(z['m2'] == [0, 0, 0, 'arbeit'] and z['m3'] == z['m1'][:3], 'Der laufende Tag zählt erst mit dem Feierabend: tagsüber kein Minus (bisher −8:24 bis zum Abend), danach wie gehabt %s %s' % (z['m2'], z['m3']))
    soll(z['summe'] == [135, 300] and 'Verrechnet werden 2,5 h' in z['karte'] and '15 Minuten' in z['karte'], 'Aufwand: gemessen 2:15 h, verrechnet 2,5 h für CHF 300.00; die Seite «Aufwand» erklärt es («%s»)' % z['karte'][:110])
    soll('Verrechnet werden' not in z['glatt'], 'Stimmen gemessene und verrechnete Zeit überein, steht kein Hinweis')
    soll(z['klein'] == ['', '4.5'], 'Kleinmaterial: ohne Einstellung «Preis folgt» wie bisher, mit Einstellung der feste Preis %s' % z['klein'])
    # Monatsblatt (2.41): im laufenden Monat «bis heute», in abgeschlossenen Monaten der ganze Monat
    await g.js("()=>{" + PDFTEXT + "}")
    p = await g.js(r"""async()=>{ZE_NEU_AB='2000-01-01';var u=Auth.user.id,y=curMonat(),r=zeRec(u,y)||newRec('zeiterf',{id:zeId(u,y),userId:u,ym:y,days:{}});r.days[y+'-01']={beginn:'08:00',ende:'12:00'};touch(r,{now:true});
      var dd=new Date(y+'-15T12:00:00');dd.setMonth(dd.getMonth()-1);var pm=dd.getFullYear()+'-'+pad2(dd.getMonth()+1),r2_=zeRec(u,pm)||newRec('zeiterf',{id:zeId(u,pm),userId:u,ym:pm,days:{}});r2_.days[pm+'-03']={beginn:'08:00',ende:'12:00'};touch(r2_,{now:true});
      var m=zeMonth(u,y),hm=function(v){var a=Math.abs(v);return Math.floor(a/60)+':'+pad2(a%60)},T=(await pdfText(await buildZeitPdf(u,y))).join(' '),T2=(await pdfText(await buildZeitPdf(u,pm))).join(' ');
      return {lauf:[/Soll bis heute/.test(T),/Saldo bis heute/.test(T),/Soll Monat/.test(T)],alt:[/Soll Monat/.test(T2),/Saldo Monat/.test(T2),/bis heute/.test(T2)],soll:[m.soll,m.sollBis,T.indexOf(hm(m.sollBis))>=0,T.indexOf(hm(m.saldoBis))>=0]}}""")
    soll(p['lauf'] == [True, True, False] and p['soll'][2] and p['soll'][3], 'Monatsblatt im laufenden Monat: «Soll bis heute» und «Saldo bis heute» statt des Solls für den ganzen Monat %s' % p['soll'][:2])
    soll(p['alt'] == [True, True, False], 'Monatsblatt eines abgeschlossenen Monats: Soll und Saldo des ganzen Monats wie bisher')
    # Der Titel «Übersicht <Monat>» ist in jedem Monat und in jeder Sprache übersetzt (bisher nur für den Dezember: ab dem 1. Januar wäre er deutsch geblieben)
    u = await g.js(r"""()=>{var uid=Auth.user.id,H=zeOverviewHTML(uid,curMonat()),d=document.createElement('div');d.innerHTML=H;var sp=[].slice.call(d.querySelectorAll('h2 span')).map(function(x){return x.textContent});
 var M=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],F=[],n=0;
 APP_LANGS.map(function(x){return x[0]}).filter(function(l){return l!=='de'}).forEach(function(l){n++;var r=null;try{r=uiText('Übersicht',l)}catch(e){}if(r==null)F.push(l+': Übersicht');
   M.forEach(function(m){var r=null;try{r=uiText(m+' 2027',l)}catch(e){}if(r==null)F.push(l+': '+m)})});
 return {sp:sp,lab:monatLabel(curMonat()),h2:d.querySelector('h2').textContent,n:n,F:F}}""")
    soll(u['sp'][:2] == ['Übersicht', u['lab']] and u['h2'] == 'Übersicht ' + u['lab'], 'Zeiterfassung: Der Titel besteht aus «Übersicht» und dem Monat (%s)' % u['h2'])
    soll(u['n'] >= 31 and u['F'] == [], '«Übersicht» und alle zwölf Monate sind in %d Sprachen übersetzt %s' % (u['n'], u['F'][:4]))
    # 2.41.1: Auf «Heute» läuft die Arbeitszeit sichtbar mit. Bisher stand während der Arbeit nur «Beginn … · noch offen», und die drei Zahlen ändern sich erst mit dem Feierabend
    k = await g.js(r"""()=>{var uid=Auth.user.id,y=curMonat(),iso=todayISO(),r=zeRec(uid,y)||newRec('zeiterf',{id:zeId(uid,y),userId:uid,ym:y,days:{}}),n=t2m(nowT()),vor=Math.min(25,n),istAdmin=isAdmin;
 var gestern=isoOf(Date.now()-86400000);if(gestern.slice(0,7)===y)r.days[gestern]={beginn:'08:00',ende:'12:00'};   /* damit es für heute ein Soll gibt (wer nie gestempelt hat, hat keines) */
 r.days[iso]={beginn:m2t(n-vor)};touch(r,{now:true});isAdmin=function(){return false};
 try{var d=document.createElement('div');d.id='k42Probe';UHK.auf=true;d.innerHTML=kuKarte();document.body.appendChild(d);
   var x=q=>(d.querySelector(q)||{textContent:''}).textContent.replace(/\s+/g,' ').trim(),live=d.querySelector('#k42Live'),o={da:!!live,zeit:x('#k42Live'),soll:hms(zeLiveSek(r.days[iso])),vor:vor,text:x('.ku-i'),stand:x('.ku-s'),monat:[].map.call(d.querySelectorAll('.ku-m'),e=>e.textContent.replace(/\s+/g,' ').trim()).filter(t=>/^Diese Woche/.test(t)).join(),mitSoll:zeDaySoll(iso,r.days[iso],uid)>0};
   r.days[iso]={beginn:m2t(n-vor),pausen:[]};var frueher=Math.min(70,n);r.days[iso].beginn=m2t(n-frueher);k42Tick();o.nachTick=live?live.textContent:'';o.sollTick=hms(zeLiveSek(r.days[iso]));
   r.days[iso].ende=nowT();d.innerHTML=kuKarte();o.zu=[x('.ku-z'),x('h2'),x('.ku-i')];
   d.remove();return o}finally{isAdmin=istAdmin;UHK.auf=false}}""")
    sek = lambda s: sum(int(x) * f for x, f in zip(s.split(':'), (3600, 60, 1)))
    soll(k['da'] and re.fullmatch(r'\d+:\d\d:\d\d', k['zeit']) and abs(sek(k['zeit']) - sek(k['soll'])) <= 2 and k['stand'] == 'läuft' and k['text'].startswith('seit '), 'Auf «Heute» steht während der Arbeit gross die Zeit von heute, in Sekunden: %s, «%s»' % (k['zeit'], k['text']))
    soll(abs(sek(k['nachTick']) - sek(k['sollTick'])) <= 2 and k['nachTick'] != k['zeit'] if k['vor'] >= 25 else True, 'Die Zeit läuft mit (%s, danach %s)' % (k['zeit'], k['nachTick']))
    soll(('Soll' in k['text']) == k['mitSoll'] and re.search(r'^Diese Woche.*(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)', k['monat']) and 'Saldo' in k['monat'], 'Woche und Monat stehen getrennt darunter, mit ihrem Namen: «%s»' % k['monat'])
    soll(re.fullmatch(r'\d+:\d\d', k['zu'][0]) and k['zu'][1] == 'Arbeitszeit heute' and '–' in k['zu'][2], 'Nach «Stopp» stehen das Total, Beginn und Ende da: %s' % k['zu'])
    # 2.41.1: Der laufende Tag zeigt weder Minus noch Plus (Kalender, Tagesliste, Stempelkarte); beides kommt mit dem Feierabend
    q = await g.js(r"""()=>{var uid=Auth.user.id,y=curMonat(),iso=todayISO(),r=zeRec(uid,y),n=t2m(nowT());var artAlt=zeDayKind;zeDayKind=function(){return 'arbeit'};r.days[iso]={beginn:m2t(n-Math.min(25,n))};touch(r,{now:true});
 function lage(){var d=document.createElement('div');d.innerHTML=zeKalHTML(uid,y)+zeDaysListHTML(uid,y)+zeStempelHTML(iso);var k=d.querySelector('.zkal [data-d="'+iso+'"]')||d.querySelector('.zkal .heute'),
   zeile=[].slice.call(d.querySelectorAll('.ze-row')).filter(function(x){return x.querySelector('[data-d="'+iso+'"]')})[0];
   return {saldo:zeTagSaldo(uid,iso,r.days[iso]).t,kal:k?[/\bneg\b|\bpos\b/.test(k.className),k.querySelector('i').textContent]:null,liste:zeile?zeile.querySelector('.ze-s').textContent:null,live:/[+−-]\d+:\d\d/.test((d.querySelector('#kUhr .ku-i')||{textContent:''}).textContent),erfasst:!!d.querySelector('#k42Live')}}
 var offen=lage();r.days[iso].ende=nowT();var zu=lage();delete r.days[iso].ende;zeDayKind=artAlt;return {offen:offen,zu:zu}}""")
    soll(q['offen']['saldo'] == 'offen' and q['offen']['kal'] == [False, ''] and q['offen']['liste'] == '–' and not q['offen']['live'] and q['offen']['erfasst'], 'Solange der Tag läuft: kein Minus und kein Plus im Kalender, in der Tagesliste und auf der Stempelkarte %s' % q['offen'])
    soll(q['zu']['saldo'] == 'saldo' and q['zu']['kal'][0] and q['zu']['kal'][1] != '' and q['zu']['liste'] not in ('–', '') and q['zu']['live'], 'Nach dem Feierabend steht der Saldo des Tages da %s' % q['zu'])
    # 2.41.1: Mitarbeitende sehen und ändern höchstens einen Monat zurück, und nie vor dem Monat, in dem ihr Profil angelegt wurde. Der Admin sieht alles
    m = await g.js(r"""()=>{var uid=Auth.user.id,u=rec(uid),d=new Date(),ym=function(k){var x=new Date(d.getFullYear(),d.getMonth()+k,1);return x.getFullYear()+'-'+pad2(x.getMonth()+1)},istAdmin=isAdmin,alt=u.createdAt,ich=Auth.user;
 function monate(id){var e=document.createElement('select');e.innerHTML=zeMonateOpt(id||uid,curMonat());return [].slice.call(e.options).map(function(o){return o.value})}
 var o={admin:[monate().indexOf(ym(-2))>=0,zeEditable(ym(-5)+'-10')]};isAdmin=function(){return false};
 try{u.createdAt=Date.now()-400*86400000;var leer=!recs('zeiterf').some(function(r){return r.userId===uid&&r.ym===ym(-2)&&Object.keys(r.days||{}).length});
   o.lang=[monate().indexOf(ym(-1))>=0,leer?monate().indexOf(ym(-2))<0:true,zeEditable(ym(-1)+'-01'),zeEditable(ym(-2)+'-28'),zeEditable(todayISO()),zeAbMonat(uid)===ym(-1)];
   var r3=zeEnsure(uid,ym(-3),u.name);r3.days[ym(-3)+'-10']={beginn:'08:00',ende:'12:00'};o.alt=[monate().indexOf(ym(-3))>=0,zeEditable(ym(-3)+'-10')];delete r3.days[ym(-3)+'-10'];
   var n=newRec('benutzer',{name:'Neu Dabei',role:'user'});Auth.user={id:n.id,name:n.name,role:'user'};var M=monate(n.id);
   o.neu=[M.indexOf(ym(-1))<0,M.indexOf(ym(-2))<0,M.indexOf(ym(0))>=0,zeEditable(ym(-1)+'-15'),zeEditable(todayISO()),zeAbMonat(n.id)===ym(0)]}finally{isAdmin=istAdmin;u.createdAt=alt;Auth.user=ich}
 return o}""")
    soll(m['admin'] == [True, True], 'Der Admin sieht und ändert weiter alle Monate')
    soll(m['lang'] == [True, True, True, False, True, True], 'Mitarbeitende: laufender Monat und Vormonat, älter nicht %s' % m['lang'])
    soll(m['alt'] == [True, False], 'Ein älterer Monat mit eigenen Einträgen bleibt zum Ansehen da, ändern lässt er sich nicht %s' % m['alt'])
    soll(m['neu'] == [True, True, True, False, True, True], 'Neues Profil: keine leeren Monate vor dem Monat, in dem es angelegt wurde %s' % m['neu'])
    # 2.42: Gearbeitet an einem Feiertag, dazu Kompensation, Krankheit und Bemerkung: Liste, Kalender, Monatsblatt und Total nennen dieselben Stunden
    await g.js("()=>{" + PDFTEXT + "}")
    f = await g.js(r"""async()=>{var uid=Auth.user.id,d=new Date(),v=new Date(d.getFullYear(),d.getMonth()-1,1),ym=v.getFullYear()+'-'+pad2(v.getMonth()+1),r=zeEnsure(uid,ym,Auth.user.name),alt=r.days,ft=feiertageEnsure(),neu=[],o={};
 var frei=zeMonthDays(ym).filter(function(i){return !feiertag(i)&&zeIsWorkday(i)}),F=frei[3],G=frei[8];
 [F,G].forEach(function(i){var x={date:i,name:'Testfeiertag'};ft.items.push(x);neu.push(x)});touch(ft,{now:true});
 r.days={};frei.forEach(function(i,n){r.days[i]={beginn:'08:00',ende:'16:'+pad2(n*2)}});
 r.days[F]={beginn:'08:00',ende:'10:30',bemerkung:'Notfall Meier'};r.days[G]={code:'K'};r.days[frei[1]]={code:'KO'};r.days[frei[2]]={code:'F'};touch(r,{now:true});
 var m=zeMonth(uid,ym),k=document.createElement('div');k.innerHTML=zeKalHTML(uid,ym)+zeDaysListHTML(uid,ym);
 var zeile=function(i){return [].slice.call(k.querySelectorAll('.ze-row')).filter(function(x){return x.querySelector('.ze-d')&&x.querySelector('.ze-d').textContent.indexOf(fmtDate(i).slice(0,5))===0})[0]};
 var z=zeile(F);o.liste=z?[z.querySelector('.ze-i').textContent,z.querySelector('.ze-a').textContent,z.querySelector('.ze-s').textContent]:null;
 z=zeile(G);o.krank=z?[z.querySelector('.ze-i').textContent,z.querySelector('.ze-s').textContent]:null;
 var c=[].slice.call(k.querySelectorAll('.zkal .zk-d')).filter(function(x){return x.querySelector('b').textContent===String(+F.slice(8))})[0];o.kal=c?c.querySelector('i').textContent:null;
 var min=function(t){var p=String(t).split(':');return (+p[0])*60+(+p[1])},T=(await pdfText(await buildZeitPdf(uid,ym))).join(' '),kw=0;(T.match(/KW \d+: \d+:\d\d/g)||[]).forEach(function(x){kw+=min(x.replace(/^KW \d+: /,''))});
 var li=0;[].slice.call(k.querySelectorAll('.ze-row .ze-a')).forEach(function(x){if(/^\d+:\d\d$/.test(x.textContent))li+=min(x.textContent)});
 o.summe=[m.ist,kw,li];var tag=T.slice(T.indexOf(fmtDate(F).slice(0,6)));o.blatt=tag.slice(0,90);o.krankBlatt=T.slice(T.indexOf(fmtDate(G).slice(0,6))).slice(0,50);
 r.days=alt||{};touch(r,{now:true});ft.items=ft.items.filter(function(x){return neu.indexOf(x)<0});touch(ft,{now:true});return o}""")
    soll(f['liste'] and '08:00–10:30' in f['liste'][0] and 'Testfeiertag' in f['liste'][0] and f['liste'][1:] == ['2:30', '+2:30'] and f['kal'] == '+150', 'Gearbeitet an einem Feiertag: Die Liste zeigt Zeiten und Plus wie der Kalender %s %s' % (f['liste'], f['kal']))
    soll('08:00' in f['blatt'] and '10:30' in f['blatt'] and '+2:30' in f['blatt'] and 'FT' in f['blatt'] and 'Notfall Meier' in f['blatt'], 'Dasselbe steht auf dem Monatsblatt zum Unterschreiben «%s»' % f['blatt'])
    soll(f['krank'] and 'K' in f['krank'][0] and f['krank'][1] == '–' and ' K ' in f['krankBlatt'], 'Krank an einem Feiertag bleibt krank %s «%s»' % (f['krank'], f['krankBlatt']))
    soll(f['summe'][0] == f['summe'][1] == f['summe'][2] and f['summe'][0] > 0, 'Total des Monats = Summe der Wochen auf dem Blatt = Summe der Liste %s' % f['summe'])
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

async def verkaeufe(neu):
    'Verkauf im Laden (2.40): 60 Verkäufe mit Zufallspreisen, Rabatt und einer oder zwei Zahlungen; Quittung, Kennzahl «bezahlt», MWST-Seite, Auswertung und Buchung nennen dieselben Beträge'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js(r"""async()=>{var s=settings();Object.assign(s,{iban:'CH9300762011623852957',firma:'Test AG',kStrasse:'Weg',kHausnr:'1',kPlz:'8000',kOrt:'Zürich',mwst:8.1,preiseOk:1,reTeilen:false});saveSettings(s);
 var seed=20261230;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 function gl(a,b){return Math.abs((+a||0)-(+b||0))<0.0051}
 function zahl(x){return String(x).replace(/[’'\s\u00a0\u202f]/g,'')}
 var anon=vkAnonKunde(),BAD=[],N=0,SUM=0,SUMV=0,kz0=kennzahlen(),J=new Date().getFullYear(),st0=steuerDaten(J,'vereinbart'),stv0=steuerDaten(J,'vereinnahmt'),npdf=0;
 for(var i=0;i<60;i++){try{
   var nn=1+Math.floor(rnd()*4),rows=[];for(var j=0;j<nn;j++){var p=rnd()<0.5?Math.round((0.5+rnd()*900)*20)/20:Math.round((0.5+rnd()*300)*100)/100;rows.push({text:'Artikel '+(j+1),menge:1+Math.floor(rnd()*3),preis:p,mw:'inkl'})}
   var rab=rnd()<0.7?0:(rnd()<0.5?5:10);
   var av=newRec('auftrag',{nr:'V-'+(9000+i),kundeId:anon.id,art:'verkauf',status:'offen',docs:[],bestellung:{rows:rows},verkauf:{zahlArt:['bar'],heim:false,teil:false,rabatt:rab,zahlungen:[],links:[],notiz:''}});touch(av,{now:true});
   var a=rec(av.id),t=vkTotals(a),T=t.total;
   var zwei=rnd()<0.3,z1=zwei?Math.round(T*0.4*20)/20:T;a.verkauf.zahlungen=[{id:'z1',chf:z1,datum:todayISO(),art:'bar',at:Date.now()}];if(zwei){a.verkauf.teil=true;a.verkauf.zahlungen.push({id:'z2',chf:r2(T-z1),datum:todayISO(),art:'karte',at:Date.now()})}
   a.status='abgeschlossen';a.closedAt=Date.now();touch(a,{now:true});vkSyncRe(rec(av.id));a=rec(av.id);
   var name='Verkauf '+i+' ('+nn+' Zeilen'+(rab?', Rabatt '+rab:'')+(zwei?', 2 Zahlungen':'')+')',f=[],g=reGeld(a),re=a.rechnung,st=re?reSteuer(re):null,tr=re?totals(re):null;
   if(!re)f.push('keine Rechnung');
   else{if(!gl(tr.total,T))f.push('totals '+tr.total+' ≠ vkTotals '+T);if(!gl(g.total,T))f.push('reGeld.total '+g.total+' ≠ '+T);if(g.offen>0.004)f.push('offen '+g.offen);
     if(!gl(st.total,T)||!gl(st.mwst,t.mwstTotal))f.push('reSteuer '+st.total+'/'+st.mwst+' ≠ '+T+'/'+t.mwstTotal);
     var um=awUmsatz(a);if(!gl(um,r2(T-t.mwstTotal)))f.push('Auswertung '+um+' ≠ '+r2(T-t.mwstTotal));
     try{var b=buTeile(a,re);if(b&&(!gl(b.T/100,T)||!gl(b.V/100,t.mwstTotal)))f.push('Buchung '+b.T/100+'/'+b.V/100+' ≠ '+T+'/'+t.mwstTotal)}catch(e){f.push('buTeile '+e.message)}
     if(!reBezahlt(re))f.push('nicht als bezahlt markiert');
     if(i%6===0){var d=makeDoc(a,'rechnung',null,{stufe:0,noMask:true}),Tx=zahl((await pdfText(await docBytes(d))).join(' '));npdf++;if(Tx.indexOf(zahl(chf(T)))<0)f.push('PDF ohne '+chf(T));if(!/QUITTUNG/i.test(Tx))f.push('PDF nicht «Quittung»');if(Tx.indexOf(zahl(chf(t.mwstTotal)))<0)f.push('PDF ohne MWST '+chf(t.mwstTotal))}}
   if(f.length)BAD.push([name,f]);N++;SUM=r2(SUM+T);SUMV=r2(SUMV+t.mwstTotal)}catch(e){BAD.push(['Verkauf '+i,['FEHLER '+e.message]])}}
 var kz1=kennzahlen(),st1=steuerDaten(J,'vereinbart'),stv1=steuerDaten(J,'vereinnahmt'),o={n:N,pdf:npdf,summe:SUM,mwst:SUMV,bad:BAD.slice(0,6),nbad:BAD.length};
 o.kz=[r2((kz1.bezJ||0)-(kz0.bezJ||0)),r2((kz1.offen||0)-(kz0.offen||0))];o.steuer=[r2(st1.total-st0.total),r2(st1.mwst-st0.mwst),r2(st1.netto-st0.netto)];o.steuerV=[r2(stv1.total-stv0.total),r2(stv1.mwst-stv0.mwst)];
 var aw=awDaten().items.filter(function(x){return x.a.art==='verkauf'});o.aw=[aw.length,r2(aw.reduce(function(q,x){return q+x.um},0)),r2(SUM-SUMV)];
 return o}""")
    soll(z['n'] == 60 and z['nbad'] == 0, '60 Verkäufe: Total, Quittung, MWST, Auswertung und Buchung stimmen bei jedem überein, alle gelten als bezahlt %s' % z['bad'][:2])
    soll(abs(z['kz'][0] - z['summe']) < 0.005 and abs(z['kz'][1]) < 0.005, 'Kennzahl «bezahlt» steigt genau um die Summe der Verkäufe (%.2f), nichts bleibt offen' % z['summe'])
    soll(abs(z['steuer'][0] - z['summe']) < 0.005 and abs(z['steuer'][1] - z['mwst']) < 0.005 and z['steuer'][:2] == z['steuerV'], 'MWST-Seite, vereinbart und vereinnahmt: Umsatz %.2f, MWST %.2f' % (z['summe'], z['mwst']))
    soll(z['aw'][0] == 60 and abs(z['aw'][1] - z['aw'][2]) < 0.005 and abs(z['aw'][1] - z['steuer'][2]) < 0.005, 'Auswertung: Umsatz netto %.2f, derselbe Betrag wie auf der MWST-Seite' % z['aw'][1])
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

# ---------- 2.41: neue Prüfungen ----------
GOLD_240 = [[2091.9,156.74,1935.16,2091.9],[1720.25,128.9,1591.39,1688.7],[1090.35,81.7,1008.65,1090.35],[60,4.5,55.5,60],[37.6,2.81,34.8,37.6],[1600.65,119.94,1480.71,1600.65],[3668.1,274.86,3393.26,3531],[305.65,22.9,282.76,305.65],[3675.15,275.38,3399.79,3675.15],[211.05,15.81,195.25,211.05],[1850.45,138.66,1711.82,1850.45],[2353.35,176.33,2177.04,2353.35],[697.55,52.26,645.29,697.55],[2851.4,213.66,2637.78,2851.4],[308.85,23.14,285.74,245.75],[398.45,29.86,368.62,398.45],[760.3,56.97,703.36,760.3],[2448.4,183.46,2264.94,2448.4],[1488.3,111.52,1376.81,1488.3],[2823.75,211.58,2612.21,2635.3],[82.5,6.18,76.32,0],[4365.6,327.11,4038.49,4365.6],[1976.1,148.07,1828.06,1859.7],[2657.4,199.12,2458.28,2642.85],[2388.15,178.95,2209.23,2388.15],[3163.65,237.05,2926.62,3163.65],[71.25,5.34,65.91,71.25],[1717.8,128.72,1589.08,1717.8],[1530.15,114.66,1415.49,1530.15],[2060.6,154.4,1906.21,2060.6],[272.8,20.44,252.39,272.8],[2248.05,168.45,2079.64,2248.05],[919.7,68.91,850.79,871.4],[1804.25,135.19,1669.07,1804.25],[1973.6,147.88,1825.73,1973.6],[1318.35,98.79,1219.57,1318.35],[1850.05,138.62,1711.45,1850.05],[2419.2,181.27,2237.97,2419.2],[333.9,25.02,308.9,313.35],[1005.6,75.35,930.28,989.2]]
ALT_GEN = r"""function gen(seed0){var seed=seed0;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
  var L=[];for(var i=0;i<40;i++){var nn=1+Math.floor(rnd()*4),pos=[];
    for(var j=0;j<nn;j++){var mw=['inkl','exkl','leist'][Math.floor(rnd()*3)],mg=mw==='leist'?[0.25,0.5,0.75,1,1.5,2.25][Math.floor(rnd()*6)]:1+Math.floor(rnd()*4),pr=mw==='leist'?[95,120,140,165][Math.floor(rnd()*4)]:Math.round((1+rnd()*600)*100)/100;
      pos.push({text:'P'+j,menge:mg,preis:pr,mw:mw,einheit:mw==='leist'?'h':''})}
    L.push({pos:pos,rabatt:rnd()<0.3?[5,7.5,10,12.5][Math.floor(rnd()*4)]:0,anz:rnd()<0.2?Math.round(rnd()*200*20)/20:0})}
  return L}"""
FIRMA_JS = "var s=settings();Object.assign(s,{iban:'CH9300762011623852957',firma:'Test AG',kStrasse:'Weg',kHausnr:'1',kPlz:'8000',kOrt:'Zürich',mwst:8.1,preiseOk:1,reTeilen:false});saveSettings(s);"

async def rundung(neu):
    'Rundung (2.41): Nur das Total wird abgerundet, MWST, Rabatt und Zeilen sind genau; verschickte Rechnungen bleiben; Eingetragenes wird nie gerundet'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js(r"""async()=>{""" + FIRMA_JS + r"""
 var seed=4711;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 function rr(x){return Math.round((Math.abs(x)*100).toPrecision(12))/100*(x<0?-1:1)}
 function gl(a,b){return Math.abs((+a||0)-(+b||0))<0.0051}
 var BAD=[],n=0,mitRund=0,mitRab=0,R=0.081;
 for(var i=0;i<800;i++){
   var art=i%5,nn=1+Math.floor(rnd()*4),pos=[];
   for(var j=0;j<nn;j++){var mw=art===0?'inkl':art===1?'exkl':art===2?'leist':art===3?(j%2?'leist':'inkl'):['inkl','exkl','leist'][Math.floor(rnd()*3)];
     var mg=mw==='leist'?[0.25,0.5,0.75,1,1.5,2.25][Math.floor(rnd()*6)]:(rnd()<0.8?1+Math.floor(rnd()*4):Math.round(rnd()*300)/100+0.01),pr=Math.round((0.5+rnd()*400)*100)/100;
     pos.push({text:'P'+j,menge:mg,preis:pr,mw:mw,einheit:mw==='leist'?'h':'Stk.'})}
   var rab=rnd()<0.6?0:[5,7.5,10,12][Math.floor(rnd()*4)],auf=rnd()<0.15&&art!==2,re={positionen:pos,rabatt:rab,aufschlagAn:auf,aufschlagPct:auf?5:0};
   var t=totals(re),k=t.k,f=[];n++;if(rab)mitRab++;if(Math.abs(t.rundung)>0.001)mitRund++;
   var S=0;pos.forEach(function(p){var zz=zAnz(p,t.rate),soll=rr(p.menge*p.preis);S+=zz.amt;if(!gl(zz.amt,soll))f.push('Zeile '+p.menge+'×'+p.preis+'='+zz.amt+' statt '+soll)});S=rr(S);
   if(!gl(k.S,S))f.push('Zwischensumme '+k.S+'≠'+S);
   var Rs=rab?rr((k.S-k.rabArb)*rab/100):0;if(!gl(k.R,Rs))f.push('Rabatt '+k.R+' statt '+Rs);
   var Vs=0;k.V.forEach(function(x){var soll=rr((x.n+x.a)*x.rate/100);Vs+=x.v;if(!gl(x.v,soll))f.push('MWST '+x.v+' statt '+soll+' auf '+(x.n+x.a))});
   var raw=rr(k.S-k.rabArb-k.R+k.A+Vs);if(!gl(raw,t.totalRaw))f.push('Kette '+raw+'≠'+t.totalRaw);
   var tot=Math.floor(Math.round(raw*100)/5)*5/100;if(!gl(tot,t.total))f.push('Total '+t.total+' statt '+tot);if(t.rundung>0.0001||t.rundung<-0.0401)f.push('Rundung '+t.rundung);
   if(!k.nNet&&!auf){var ms=rr(t.totalRaw-t.totalRaw/(1+R));if(!gl(t.mwstTotal,ms))f.push('enthaltene MWST '+t.mwstTotal+' statt '+ms)}
   if(!k.nBru){var ms2=rr((k.S-k.R+k.A)*R);if(!gl(t.mwstTotal,ms2))f.push('MWST netto '+t.mwstTotal+' statt '+ms2)}
   if(!gl(t.nettoTotal+t.mwstTotal,t.totalRaw))f.push('Netto+MWST');if(t.rg!==2)f.push('Regel '+t.rg);
   if(f.length)BAD.push([i,JSON.stringify(pos.map(function(p){return [p.menge,p.preis,p.mw]})),rab,f])}
 return {n:n,mitRabatt:mitRab,mitRundung:mitRund,nbad:BAD.length,bad:BAD.slice(0,3)}}""")
    soll(z['n'] == 800 and z['nbad'] == 0 and z['mitRundung'] > 300 and z['mitRabatt'] > 200, '800 neue Rechnungen nachgerechnet wie ein Kunde: Zeile, Rabatt, MWST und Kette stimmen, nur das Total ist abgerundet (%d mit Rundung) %s' % (z['mitRundung'], z['bad'][:1]))
    # Verschicktes von früher: dieselben Beträge wie in Version 2.40 (dort aufgezeichnet)
    alt = await g.js(r"""()=>{""" + ALT_GEN + r"""
 var k=newRec('kunde',{anrede:'Herr',vorname:'A',nachname:'Alt',strasse:'Weg 1',plz:'8000',ort:'Zürich'});touch(k,{now:true});var w=Date.now()-9*86400000,o=[],neu=[],rg=[];
 gen(41).forEach(function(x,i){var re={nr:'R-'+(81000+i),datum:isoOf(w),positionen:x.pos,rabatt:x.rabatt,zahlungen:[],versandt:1,versandAt:w,verrechnetAt:w,status:'verrechnet',versandLog:[{at:w,stufe:0,via:'Per Post'}]};if(x.anz){re.anzahlung=x.anz;re.anzahlungAm=isoOf(w)}
   var a=newRec('auftrag',{nr:String(81000+i),kundeId:k.id,art:'reparatur',status:'abgeschlossen',closedAt:w,docs:[],rechnung:re});delete a.rv;touch(a,{now:true});a=rec(a.id);var t=totals(a.rechnung),g=reGeld(a);o.push([t.total,t.mwstTotal,t.nettoTotal,g.offen]);rg.push(auftragRegel(a));
   var t2=totals({positionen:JSON.parse(JSON.stringify(x.pos)),rabatt:x.rabatt});neu.push([t2.total,t2.mwstTotal])});
 return {alt:o,rg:rg.filter(function(x){return x!==1}).length,anders:o.filter(function(x,i){return Math.abs(x[0]-neu[i][0])>0.004||Math.abs(x[1]-neu[i][1])>0.004}).length}}""")
    soll(alt['alt'] == GOLD_240 and alt['rg'] == 0, '40 verschickte Rechnungen von früher: Total, MWST, Netto und offener Betrag wie in Version 2.40')
    soll(alt['anders'] >= 5, 'Dieselben Positionen als neue Rechnung rechnen nach der neuen Regel (%d von 40 weichen um Rappen ab)' % alt['anders'])
    # Neuer Auftrag: Regel 2 bleibt auch nach dem Versand; Dokument von heute und Nachdruck sind gleich
    d = await g.js(r"""async()=>{var k=recs('kunde')[0],P=[{text:'Netzteil',menge:3,preis:33.33,mw:'exkl'},{text:'Kabel',menge:3,preis:7.35,mw:'inkl'},{text:'Arbeit',menge:1.5,preis:95,mw:'leist',einheit:'h'}];
 var a=newRec('auftrag',{nr:'82001',kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:{nr:'R-82001',datum:todayISO(),positionen:P,rabatt:7.5,zahlungen:[]}});touch(a,{now:true});a=rec(a.id);
 var t0=totals(a.rechnung),doc=makeDoc(a,'rechnung',null,{stufe:0,noMask:true}),T1=(await pdfText(await docBytes(doc))).join(' ').replace(/[’'\s\u00a0\u202f]/g,'');
 var r=a.rechnung;r.versandt=1;r.versandAt=Date.now();r.verrechnetAt=Date.now();r.status='verrechnet';r.versandLog=[{at:Date.now(),stufe:0,via:'Per Post'}];touch(a,{now:true});a=rec(a.id);
 var t1=totals(a.rechnung),T2=(await pdfText(await docBytes(doc))).join(' ').replace(/[’'\s\u00a0\u202f]/g,'');
 return {rv:[a.rv,auftragRegel(a),doc.snap.rg],gleich:[t0.total===t1.total,t0.mwstTotal===t1.mwstTotal,T1===T2],hat:[T1.indexOf(chf(t0.total).replace(/[’'\s]/g,''))>=0,T1.indexOf(chf(t0.mwstTotal).replace(/[’'\s]/g,''))>=0],mwst:t0.mwstTotal,total:t0.total,roh:t0.totalRaw}}""")
    soll(d['rv'] == [2, 2, 2] and d['gleich'] == [True, True, True] and d['hat'] == [True, True], 'Neuer Auftrag: neue Regel vor und nach dem Versand, Rechnung und Nachdruck sind gleich (Total %.2f, MWST %.2f)' % (d['total'], d['mwst']))
    # Gemischte Versionen: Das neuste Rechnungs-Dokument kam von einem Gerät mit älterer Version (ohne Vermerk der Regel): Dann gilt die alte Regel
    x = await g.js(r"""()=>{var k=recs('kunde')[0],P=null,T=Date.now();
 for(var s=1;s<400&&!P;s++){var C=[{text:'Netzteil',menge:1+s%4,preis:Math.round(((13.37*s)%97+0.03)*100)/100,mw:'exkl'},{text:'Kabel',menge:3,preis:Math.round(((7.77*s)%31+0.5)*100)/100,mw:'inkl'},{text:'Arbeit',menge:1.25,preis:95,mw:'leist',einheit:'h'}];
  var r1=mitRegel(1,function(){return totals({positionen:JSON.parse(JSON.stringify(C)),rabatt:7.5})}),r2=mitRegel(2,function(){return totals({positionen:JSON.parse(JSON.stringify(C)),rabatt:7.5})});
  if(r1.mwstTotal!==r2.mwstTotal&&r1.total!==r2.total)P=C}
 if(!P)return {fehlt:1};
 function neuA(nr){var a=newRec('auftrag',{nr:nr,kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],rechnung:{nr:'R-'+nr,datum:todayISO(),positionen:JSON.parse(JSON.stringify(P)),rabatt:7.5,zahlungen:[]}});touch(a,{now:true});return rec(a.id)}
 function dok(a,D){a.docs=D;touch(a,{now:true});a=rec(a.id);var t=totals(a.rechnung);return [a.rv,auftragRegel(a),t.rg,t.total,t.mwstTotal]}
 var a=neuA('82002'),neu=totals(a.rechnung),vor=[a.rv,auftragRegel(a),neu.rg],soll=mitRegel(1,function(){return totals({positionen:JSON.parse(JSON.stringify(P)),rabatt:7.5})});
 var eigen=dok(a,[{id:'d0',typ:'rechnung',createdAt:T-9000,snap:{nr:'R-82002',rg:2}}]);
 var kvAlt=dok(rec(a.id),[{id:'d0',typ:'rechnung',createdAt:T-9000,snap:{nr:'R-82002',rg:2}},{id:'d1',typ:'kv',createdAt:T-5000,snap:{nr:'82002'}}]);
 var reAlt=dok(rec(a.id),[{id:'d0',typ:'rechnung',createdAt:T-9000,snap:{nr:'R-82002',rg:2}},{id:'d1',typ:'kv',createdAt:T-5000,snap:{nr:'82002'}},{id:'d2',typ:'rechnung',createdAt:T-1000,snap:{nr:'R-82002'}}]);
 var b=neuA('82003'),nurKv=dok(b,[{id:'d1',typ:'kv',createdAt:T-5000,snap:{nr:'82003'}}]);
 var c=neuA('82004'),rap=dok(c,[{id:'d1',typ:'servicerapport',createdAt:T-5000,snap:{input:{}}}]);
 return {vor:vor,eigen:eigen.slice(0,3),kvAlt:kvAlt.slice(0,3),reAlt:reAlt.slice(0,3),nurKv:nurKv.slice(0,3),rap:rap.slice(0,3),gleich:[reAlt[3]===soll.total,reAlt[4]===soll.mwstTotal,eigen[3]===neu.total,eigen[4]===neu.mwstTotal],
  anders:soll.mwstTotal!==neu.mwstTotal||soll.total!==neu.total}}""")
    soll(not x.get('fehlt'), 'Es gibt Positionen, bei denen alte und neue Regel um Rappen auseinanderliegen')
    soll(x['vor'] == [2, 2, 2] and x['eigen'] == [2, 2, 2] and x['kvAlt'] == [2, 2, 2] and x['rap'] == [2, 2, 2] and x['anders'],
         'Neuer Auftrag: neue Regel; ein eigenes Dokument, ein fremder Kostenvoranschlag nach der Rechnung oder ein Rapport ändern daran nichts %s' % [x['vor'], x['eigen'], x['kvAlt'], x['rap']])
    soll(x['reAlt'] == [1, 1, 1] and x['nurKv'] == [1, 1, 1] and x['gleich'] == [True] * 4,
         'Neuste Rechnung von einem Gerät mit älterer Version: Der Auftrag rechnet weiter wie auf dem Papier %s' % [x['reAlt'], x['nurKv'], x['gleich']])
    # Mahnung: Zins auf den Rappen, abgerundet wird nur das Total, die Rundung steht als Zeile da
    m = await g.js(r"""async()=>{var s=settings();s.mahnGebuehr2=20;s.verzugszins=5;saveSettings(s);var L=[],bad=[];
 for(var P=100.05;P<2600;P+=83.35){var c=mahnCalc(P,2,47,settings(),true);L.push(c);
   if(Math.abs(r2(c.P+c.gebuehr+c.zins+c.zus+c.rund)-c.total)>0.0001||Math.abs(Math.round(c.total*20)-c.total*20)>1e-6||c.rund>0.0001||c.rund<-0.0401)bad.push([P,c])}
 return {n:L.length,bad:bad.slice(0,2),nbad:bad.length,mitZins:L.filter(function(c){return c.zins>0}).length,ungerade:L.filter(function(c){return Math.abs(Math.round(c.zins*20)-c.zins*20)>1e-6}).length,mitRund:L.filter(function(c){return c.rund<-0.004}).length}}""")
    soll(m['nbad'] == 0 and m['n'] == 30, 'Mahnung: Betrag + Gebühr + Zins + Rundung = Total, das Total steht auf 5 Rappen %s' % m['bad'])
    if m['mitZins']: soll(m['ungerade'] > 0 and m['mitRund'] > 0, 'Der Verzugszins ist auf den Rappen genau (%d von %d nicht auf 5 Rappen), die Rundung ist eine eigene Zeile' % (m['ungerade'], m['mitZins']))
    # Eingetragenes bleibt: Zahlung im Laden, Anzahlung, Teilrechnung
    e = await g.js(r"""()=>[betragGenau(61.73),betragGenau(0.01),betragGenau(1999.99),rund2(12.345),runde5ab(61.73)]""")
    soll(e[:3] == [61.73, 0.01, 1999.99] and e[4] == 61.7, 'Eingetragene Beträge bleiben auf den Rappen stehen, abgerundet wird nur ein Total: %s' % e)
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

async def lieferanten(neu):
    'Lieferanten (2.41): Rechnungen von Lieferanten und Spesen werden nie gerundet, die Vorsteuer stimmt auf den Rappen'
    h = heute_tag(); iso, wort = h.isoformat(), 'Pruefung Schluesselwort 2026'; g = await neu(); await g.firma_gruenden(); await g.js("w=>bilSetup(w,w,'')", wort)
    await g.js("""()=>{var s=settings();Object.assign(s,{firma:'Muster AG',mwst:8.1,steuerMethode:'vereinbart',iban:'CH9300762011623852957',kStrasse:'Hauptstrasse 1',kPlz:'8000',kOrt:'Zürich',uid:'CHE-106.017.086 MWST'});saveSettings(s);BIL.tab='vorschlag';S.stack=[];S.view='home';S.tab='admin';S.admSub='bilanz';render()}""")
    zeilen = "x=>x.z.map(l=>l.k+(l.s?' S':' H')+(+(l.s||l.h)).toFixed(2)).join(' | ')"; letzte = "()=>(%s)(bilRecs('buchung').sort((a,b)=>b.createdAt-a.createdAt)[0])" % zeilen
    n = 0
    for betrag, erwartet in (('1351.27', '4000 S1250.02 | 1170 S101.25 | 2000 H1351.27'), ('87.03', '4000 S80.51 | 1170 S6.52 | 2000 H87.03'), ('0.99', '4000 S0.92 | 1170 S0.07 | 2000 H0.99')):
        spc = '\n'.join(['SPC', '0200', '1', 'CH4431999123000889012', 'S', 'Elektromaterial Müller AG', 'Industriestrasse', '12', '8005', 'Zürich', 'CH', '', '', '', '', '', '', '', betrag, 'CHF', 'S', 'Muster AG', 'Weg', '1', '8000', 'Zürich', 'CH', 'QRR', '21000000000313947143000901%d' % (7 if n == 0 else n), 'Auftrag 47%d' % n, 'EPD', '//S1/10/X.6671%d/11/%s/30/106017086/32/8.1/40/0:30' % (n, h.strftime('%y%m%d'))])
        await g.js("""async t=>{var c=document.createElement('canvas');c.width=900;c.height=900;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,900,900);
          var q=qrcode(0,'M');q.addData(unescape(encodeURIComponent(t)));q.make();var n=q.getModuleCount(),m=n*3,k=n*0.45;x.translate(120,120);x.fillStyle='#000';for(var r=0;r<n;r++)for(var s=0;s<n;s++)if(q.isDark(r,s))x.fillRect(s*6,r*6,6.3,6.3);
          x.fillStyle='#fff';x.fillRect(m-k-4,m-k-4,2*k+8,2*k+8);x.fillStyle='#000';x.fillRect(m-k,m-k,2*k,2*k);x.fillStyle='#fff';x.fillRect(m-k*0.2,m-k*0.65,k*0.4,k*1.3);x.fillRect(m-k*0.65,m-k*0.2,k*1.3,k*0.4);
          await buDatei(new File([await new Promise(r=>c.toBlob(r,'image/png'))],'foto.png',{type:'image/png'}))}""", spc)
        await g.warte("!!document.querySelector('[data-act=\"bb-ok\"]')"); f = await g.js("()=>[...document.querySelectorAll('[data-bb=\"b\"]')].map(e=>e.value)")
        soll(betrag in f, 'Lieferantenrechnung über %s gelesen: der Betrag steht unverändert im Feld %s' % (betrag, f)); n += 1
        await g.tippe('[data-act="bb-ok"]'); await g.warte("bilRecs('buchung').length===%d" % n); z = await g.js(letzte); soll(z == erwartet, 'Gebucht ohne Rundung, Vorsteuer auf den Rappen: %s' % z)
    s = await g.js("()=>[bilModell(bilGjOf(todayISO())).diff,buOffeneLief().reduce((q,x)=>q+x.c,0)]"); soll(s[0] == 0 and s[1] == 135127 + 8703 + 99, 'Die Bilanz geht auf, offen bei Lieferanten sind genau CHF %.2f' % (s[1] / 100))
    sp = await g.js("""()=>{var L=[12.37,0.99,148.03].map(function(b,i){var r=newRec('spese',{userId:Auth.user.id,datum:todayISO(),betrag:b,kategorie:'material',text:'Beleg '+i});touch(r,{now:true});return r.id});
      return [recs('spese').reduce(function(s,x){return r2(s+(+x.betrag||0))},0),L.map(function(i){return rec(i).betrag})]}""")
    soll(sp[0] == 161.39 and sp[1] == [12.37, 0.99, 148.03], 'Spesen bleiben auf den Rappen, wie eingetragen: %s' % sp[1])

SZEN_JS = r"""var k=newRec('kunde',{anrede:'Herr',vorname:'T',nachname:'Teil',strasse:'Weg 1',plz:'8000',ort:'Zürich'});touch(k,{now:true});var T=86400000,now=Date.now(),n=0,O={};
 function mk(name,pos,extra,auf,vor){n++;var w=now-(vor||20)*T,re=Object.assign({nr:'R-'+(71000+n),datum:isoOf(w),positionen:pos,zahlungen:[]},extra||{});
   var a=newRec('auftrag',Object.assign({nr:String(71000+n),kundeId:k.id,art:'reparatur',status:'abgeschlossen',closedAt:w,docs:[],rechnung:re},auf||{}));touch(a,{now:true});O[name]=a.id;return a}
 function raus(w){w=now-(w||20)*T;return {versandt:1,versandAt:w,verrechnetAt:w,status:'verrechnet',versandLog:[{at:w,stufe:0,via:'Per Post'}]}}
 var P=function(){return [{text:'Anlage',menge:1,preis:1145.37,mw:'inkl'},{text:'Arbeit',menge:2.5,einheit:'h',preis:140,mw:'leist'}]};
 mk('entwurf',P(),{},null,6);
 mk('offen',P(),raus(4),null,4);
 mk('ueber',P(),raus(60),null,60);
 mk('bezahlt',P(),Object.assign(raus(40),{bezahltAt:now-5*T,bezahltAm:isoOf(now-5*T)}),null,40);
 mk('anz_offen',P(),Object.assign(raus(3),{anzahlung:300,anzahlungAm:isoOf(now-15*T)}),null,3);
 mk('anz_entwurf',P(),{anzahlung:300,anzahlungAm:isoOf(now-15*T)},{status:'offen'});
 var a=mk('tr_offen',P(),{},{status:'offen'});a.teilrechnungen=[{id:'t0',n:1,betrag:890,grund:'Ware',datum:isoOf(now-12*T),at:now-12*T,by:'x'}];touch(a,{now:true});
 a=mk('tr_bez',P(),{},{status:'offen'});a.teilrechnungen=[{id:'t1',n:1,betrag:890,grund:'Ware',datum:isoOf(now-12*T),at:now-12*T,by:'x',bezahltAm:isoOf(now-3*T)}];a.rechnung.zahlungen=[{id:'hand-1',dt:isoOf(now-3*T),betrag:890,ref:'',quelle:'von Hand',at:now,tr:'t1'}];touch(a,{now:true});
 a=mk('tr_schluss',P(),raus(2),null,2);a.teilrechnungen=[{id:'t2',n:1,betrag:890,grund:'Ware',datum:isoOf(now-12*T),at:now-12*T,by:'x',bezahltAm:isoOf(now-9*T)}];a.rechnung.zahlungen=[{id:'bank-2',dt:isoOf(now-9*T),betrag:890,ref:'',quelle:'camt.054',at:now,tr:'t2'}];touch(a,{now:true});
 mk('exkl',[{text:'Teil',menge:3,preis:19.99,mw:'exkl'}],raus(5),null,5);
 mk('hand2',[{text:'Montage',menge:3,einheit:'h',preis:150,mw:'leist'}],Object.assign(raus(30),{bezahltAt:now-12*T,bezahltAm:isoOf(now-12*T)}),null,30);
 window.O=O;"""

async def kontrolle(neu):
    'Kontrolle (2.41): zuoberst, was nicht stimmt; Bankdatei mit passenden, abweichenden und fremden Zahlungen; laufende Zahlen, Quartale und PDF nennen dieselben Beträge'
    g = await neu(breite=1100); heute = heute_tag()
    await g.firma_gruenden(); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js(r"""()=>{""" + FIRMA_JS + SZEN_JS + r"""
 var A=ktrBasis(),bad=[],su=0;Object.keys(O).forEach(function(nm){var a=rec(O[nm]),d=reGeld(a).draussen,x=A[a.id]||{off:0};su=r2(su+d);if(Math.abs(x.off/100-d)>0.005)bad.push([nm,x.off/100,d])});
 var Z=ktrZahlen(),J=ktrJahr(new Date().getFullYear()),J2=ktrJahr(new Date(Date.now()-20*86400000).getFullYear()),F=ktrFunde(),dd=dashData(),sd=0;dd.zahlung.forEach(function(a){sd=r2(sd+reGeld(a).draussen)});
 var qs=0,qo=0,qe=0;J.q.forEach(function(q){qo=r2(qo+q.offen)});J2.q.forEach(function(q){qs=r2(qs+q.ver);qe=r2(qe+q.ein)});
 var jz=new Date().getFullYear(),jv=new Date(Date.now()-20*86400000).getFullYear(),qz=J2.alt.offen;(jz===jv?[J2]:[J2,J]).forEach(function(x){x.q.forEach(function(q){qz=r2(qz+q.offen)})});   /* Anfang Januar liegen die offenen Rechnungen noch im alten Jahr */
 return {bad:bad,offen:[Z.offen,su,sd,r2(qo+J.alt.offen),Z.offenN,dd.zahlung.length,qz],ver:[J2.j.ver,qs,J2.j.ein,qe],ueber:[Z.ueber,Z.ueberN],G:F.G.map(function(x){return x.k+':'+x.n+':'+x.c}),n:F.n,liste:J.liste.length,tage:J.tage,gw:J.gw}}""")
    soll(not z['bad'], 'Zwei Rechenwege, ein Ergebnis: «heute offen» aus den Ereignissen und aus der Liste stimmen bei jedem Auftrag %s' % z['bad'][:2])
    o = z['offen']; soll(o[0] == o[1] == o[2] == o[3] == o[6] and o[4] == o[5] and o[0] > 0, 'Heute offen: CHF %.2f auf der Seite «Kontrolle», in der Liste und auf «Heute» (%d Rechnungen)' % (o[0], o[4]))
    soll(z['ver'][0] == z['ver'][1] and z['ver'][2] == z['ver'][3] and z['ver'][0] > 0, 'Die Quartale ergeben zusammen das Jahr: verrechnet %.2f, eingegangen %.2f' % (z['ver'][0], z['ver'][2]))
    soll(z['G'] == ['ueber:1:1495.35', 'nichtver:1:1495.35'] and z['ueber'] == [1495.35, 1], 'Ohne Bankdatei steht da: 1 überfällige Rechnung und 1 erledigter Auftrag ohne Rechnung %s' % z['G'])
    # Teilrechnung von Hand bezahlen: steht danach als Zahlung da und zählt am selben Tag als eingegangen
    await g.js("()=>{S.stack=[];S.view='auftrag';S.id=O.tr_offen;S.asec='rech';render()}"); await g.pg.wait_for_timeout(400); await g.tippe('[data-act="teil-paid"]'); await g.pg.wait_for_timeout(300)
    soll(await g.js("()=>[document.querySelector('#scrim h2').textContent,[...document.querySelectorAll('[data-act=\"gm-ok\"]')].map(function(x){return x.dataset.v}).slice(0,4).join(),!!rec(O.tr_offen).teilrechnungen[0].bezahltAm]") == ['Wie wurde bezahlt?', 'bank,karte,twint,bar', False], 'Vor dem Eintragen fragt die App, wie bezahlt wurde'); await g.tippe('[data-act="gm-ok"][data-v="bank"]'); await g.pg.wait_for_timeout(500)
    t = await g.js(r"""()=>{var a=rec(O.tr_offen),x=a.teilrechnungen[0],Z=a.rechnung.zahlungen||[],e=0;KTR.b=null;ktrEv('vereinnahmt').forEach(function(v){if(v.aid===a.id&&v.d===todayISO())e+=ktrSum(v).c});
 return [x.bezahltAm===todayISO(),Z.length,Z[0]&&Z[0].betrag,Z[0]&&Z[0].tr===x.id,e/100,reGeld(a).draussen,(a.docs||[]).length]}""")
    soll(t == [True, 1, 890, True, 890, 0, 0], '«Als bezahlt markieren» bei der Teilrechnung: Zahlung von CHF 890.00 eingetragen, zählt heute als eingegangen, nichts mehr offen %s' % t)
    await g.tippe('[data-act="teil-unpaid"]'); await g.pg.wait_for_timeout(400); soll(await g.js("()=>{var a=rec(O.tr_offen);return [a.teilrechnungen[0].bezahltAm||'',(a.rechnung.zahlungen||[]).length,reGeld(a).draussen]}") == ['', 0, 890], '«Zahlung zurücksetzen»: Die Teilrechnung ist wieder offen, die Zahlung ist entfernt')
    # Bankdatei: passend, abweichend, ohne Angabe, fremd, Bestätigung einer von Hand bezahlten Rechnung
    nr = await g.js("()=>['offen','ueber','bezahlt'].map(function(n){return rec(O[n]).rechnung.nr}).concat([reGeld(rec(O.offen)).offen,reGeld(rec(O.bezahlt)).total])")
    tag = lambda d: (heute - datetime.timedelta(days=d)).isoformat()
    ntry = lambda i, cd, betrag, d, text: '<Ntry><NtryRef>K%d</NtryRef><Amt Ccy="CHF">%.2f</Amt><CdtDbtInd>%s</CdtDbtInd><Sts>BOOK</Sts><BookgDt><Dt>%s</Dt></BookgDt><NtryDtls><TxDtls><RmtInf><Ustrd>%s</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry>' % (i, betrag, cd, tag(d), text)
    camt = '<?xml version="1.0" encoding="UTF-8"?><Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.04"><BkToCstmrStmt><Stmt><Id>1</Id><Acct><Id><IBAN>CH9300762011623852957</IBAN></Id><Ccy>CHF</Ccy></Acct>'
    camt += ntry(1, 'CRDT', nr[3], 2, 'Rechnung ' + nr[0]) + ntry(2, 'CRDT', 1400, 3, 'Rechnung ' + nr[1]) + ntry(3, 'CRDT', 64.8, 4, 'Gutschrift Meier ohne Angabe') + ntry(4, 'CRDT', 777.77, 5, 'Einzahlung am Schalter') + ntry(5, 'CRDT', nr[4], 5, 'Rechnung ' + nr[2]) + ntry(6, 'DBIT', 120, 28, 'Miete') + ntry(7, 'DBIT', 50, 0, 'Porto') + '</Stmt></BkToCstmrStmt></Document>'
    await g.js("()=>{closeDialog();S.stack=[];S.view='home';S.tab='admin';S.admDir='rw';S.admSub='rechnungswesen';render()}"); await g.pg.wait_for_timeout(400)
    await g.pg.set_input_files('#zahlFile', {'name': 'bank.xml', 'mimeType': 'text/xml', 'buffer': camt.encode('utf-8')}); await g.warte("!!(ZAHL&&ZAHL.res)")
    b = await g.js("()=>{KTR.c=null;var F=ktrFunde();return {st:ZAHL.res.map(function(r){return r.status}),rest:recs('bankrest').map(function(x){return x.st+':'+x.c}).sort(),zeit:ktrZeit().length,G:F.G.map(function(x){return x.k+':'+x.n+':'+x.c})}}")
    soll(b['st'] == ['passt', 'abweichend', 'unbekannt', 'unbekannt', 'bezahlt', 'ausgang', 'ausgang'], 'Die Bankdatei ist eingelesen: %s' % b['st'])
    soll(b['rest'] == ['abweichend:1400', 'bezahlt:1495.35', 'unbekannt:64.8', 'unbekannt:777.77'] and b['zeit'] == 1, 'Was nicht passt, bleibt stehen (4 Zeilen), dazu der Zeitraum des Auszugs')
    soll(b['G'] == ['ueber:1:1495.35', 'nichtver:1:1495.35', 'passt:1:1495.35', 'bankabw:1:1400', 'bankohne:2:842.57', 'hand:1:450'], 'Kontrolle nach dem Einlesen: nicht übernommen, Betrag weicht ab, Geld ohne Rechnung, von Hand bezahlt und nicht im Auszug %s' % b['G'])
    await g.tippe('[data-act="zahl-apply"]'); await g.pg.wait_for_timeout(500)
    b = await g.js("()=>{KTR.c=null;return [reBezahlt(rec(O.offen).rechnung),ktrFunde().G.map(function(x){return x.k+':'+x.n})]}"); soll(b[0] and 'passt:1' not in b[1] and 'bankabw:1' in b[1], '«Übernehmen»: Die passende Zahlung ist verbucht, der Hinweis ist weg %s' % b[1])
    await g.js("()=>{navTo('dash')}"); await g.pg.wait_for_timeout(400); await g.tippe('[data-act="bu-auf"]'); await g.pg.wait_for_timeout(500); kachel = await g.js("()=>{var t=document.querySelector('#scrim [data-act=\"ktr-auf\"]');return t?[t.querySelector('.zl-w').textContent,!!t.querySelector('.bur')]:null}"); soll(kachel == ['6', True], '«Im Büro erledigen» zeigt dem Inhaber die Zeile «Kontrolle» mit 6 Punkten: %s' % kachel)
    await g.tippe('[data-act="ktr-auf"]'); await g.pg.wait_for_timeout(600)
    s = await g.js("()=>[S.tab,S.admSub,document.querySelectorAll('details.ktrg').length,document.querySelectorAll('.ktrr').length,document.querySelectorAll('[data-act=\"ktr-zu\"]').length,document.querySelectorAll('[data-act=\"ktr-ok\"]').length,!!document.querySelector('.awchart svg'),document.querySelectorAll('.ktrtab').length]")
    soll(s == ['admin', 'kontrolle', 5, 6, 1, 4, True, 3], 'Die Seite «Kontrolle»: 5 Gruppen, 6 Zeilen, ein Vorschlag zum Zuordnen, Grafik, zwei Tabellen und «Was kommt» %s' % s)
    await g.tippe('[data-act="ktr-zu"]'); await g.pg.wait_for_timeout(600)
    s = await g.js("()=>{var re=rec(O.exkl).rechnung;KTR.c=null;return [reBezahlt(re),(re.zahlungen||[]).map(function(z){return z.betrag+':'+z.quelle.slice(0,8)}),ktrFunde().G.map(function(x){return x.k+':'+x.n+':'+x.c})]}")
    soll(s[0] and s[1] == ['64.8:camt.053'] and 'bankohne:1:777.77' in s[2], '«Zuordnen»: Die Zahlung ohne Angabe gehört jetzt zur Rechnung mit demselben Betrag, diese ist bezahlt %s' % s[1])
    # Abhaken: von Hand bezahlt (bar) und die fremde Einzahlung
    for wahl in ("[data-act='ktr-ok'][data-key^='hand:']", "details[data-k='bankohne'] [data-act='ktr-ok']"):
        await g.tippe(wahl.replace("'", '"')); await g.pg.wait_for_selector('#dlgOk'); await g.tippe('#dlgOk'); await g.pg.wait_for_timeout(500)
    s = await g.js("()=>{KTR.c=null;return [ktrFunde().G.map(function(x){return x.k+':'+x.n}),recs('kontrollok').length,recs('bankrest').filter(function(b){return b.ok}).length]}")
    soll(s == [['ueber:1', 'nichtver:1', 'bankabw:1'], 1, 1], '«Abhaken»: Geklärtes verschwindet aus der Liste und bleibt vermerkt %s' % s)
    # Live: Eine Änderung von aussen (anderes Gerät) erscheint ohne Zutun
    await g.pg.wait_for_timeout(9000)   # erst Ruhe: Nachläufer früherer Änderungen (bis 8 s) bauen die Seite sonst zufällig neu auf
    await g.js("()=>{var a=rec(O.ueber),r=a.rechnung;r.bezahltAt=Date.now();r.bezahltAm=todayISO();touch(a,{now:true})}"); await g.warte("document.querySelectorAll('details.ktrg').length===2", 6)
    soll(await g.js("()=>[...document.querySelectorAll('details.ktrg')].map(d=>d.dataset.k)") == ['nichtver', 'bankabw'], 'Live: Wird die überfällige Rechnung bezahlt, verschwindet sie nach wenigen Sekunden von selbst')
    # PDF: dieselben Zahlen, Auswahl der Quartale und der Liste
    p = await g.js(r"""async()=>{var y=new Date(Date.now()-20*86400000).getFullYear(),J=ktrJahr(y),q=quartal(new Date(Date.now()-20*86400000).getMonth()),zahl=function(x){return String(x).replace(/[’'\s\u00a0\u202f]/g,'')};
 var A=await buildQuartalPdf({jahr:y,q:[1,2,3,4],liste:'alle'}),TA=zahl((await pdfText(A)).join(' ')),B=await buildQuartalPdf({jahr:y,q:[q],liste:'keine'}),TB=zahl((await pdfText(B)).join(' ')),C=await buildQuartalPdf({jahr:y,q:[1,2,3,4],liste:'offen'}),TC=zahl((await pdfText(C)).join(' '));
 return {kopf:/QUARTALSÜBERSICHT/.test(TA),zahlen:[J.j.ver,J.j.ein,J.j.offen].map(function(v){return TA.indexOf(zahl(chf(v)))>=0}),liste:[/Rechnungsliste/.test(TA),/Rechnungsliste|OffeneRechnungen/.test(TB),/OffeneRechnungen/.test(TC)],
   zeilen:[(TA.match(/BezahltamBezahltam|Bezahltam/g)||[]).length,J.liste.filter(function(x){return x.off<=0&&x.c>0}).length,J.liste.filter(function(x){return x.off>0}).length],q:[/Q1,Q2,Q3,Q4/.test(TA),TB.indexOf('Q'+q)>=0&&!/Q1,Q2/.test(TB)],gross:[A.length,B.length]}}""")
    soll(p['kopf'] and p['zahlen'] == [True, True, True], 'Quartalsübersicht als PDF: verrechnet, eingegangen und offen wie auf der Seite')
    soll(p['liste'] == [True, False, True] and p['q'] == [True, True] and p['gross'][0] > p['gross'][1] > 3000, 'Einstellbar: Quartale und Rechnungsliste (alle, nur offene, keine) %s' % p['liste'])
    soll(p['zeilen'][0] == p['zeilen'][1] and p['zeilen'][1] > 0, 'Die Rechnungsliste nennt bei jeder bezahlten Rechnung den Tag der Zahlung (%d Zeilen)' % p['zeilen'][1])
    # Beträge als Text: Unverschicktes heilt beim Laden, Verschicktes bleibt und steht in der Kontrolle
    x = await g.js(r"""()=>{var a=rec(O.entwurf),b=rec(O.anz_offen);a.rechnung.anzahlung='200,50';a.rechnung.rabatt='7,5';b.rechnung.anzahlung='300,00';Store.cases.set(a.id,a);Store.cases.set(b.id,b);KTR.c=null;
 return [typeof a.rechnung.anzahlung,a.rechnung.anzahlung,a.rechnung.rabatt,typeof b.rechnung.anzahlung,ktrFunde().G.filter(function(g){return g.k==='text'}).map(function(g){return g.n})]}""")
    soll(x == ['number', 200.5, 7.5, 'string', [1]], 'Betrag als Text («200,50»): beim Entwurf richtig eingelesen, bei der verschickten Rechnung unverändert und in der Kontrolle genannt %s' % x)
    # Der grösste Betrag steht zuoberst: Eine grosse Einzahlung ohne Rechnung rückt ihre Gruppe an die Spitze (in der festen Reihenfolge stünde sie weit unten)
    o = await g.js(r"""()=>{ktrBankMerk([{status:'unbekannt',e:{id:'T-gross',dt:todayISO(),cd:'CRDT',ccy:CUR(),betrag:98765.4,text:'Grosse Einzahlung',ref:'',typ:'camt'}}],{});KTR.c=null;var G=ktrFunde().G;
 return {k:G.map(function(x){return x.k}),c:G.map(function(x){return x.c}),i:G.map(function(x){return x.i}),zeilen:G.every(function(x){return x.items.every(function(y,j){return !j||(x.items[j-1].c||0)>=(y.c||0)})})}}""")
    soll(len(o['c']) >= 3 and o['k'][0] == 'bankohne' and o['c'] == sorted(o['c'], reverse=True) and o['zeilen'], 'Der grösste Betrag steht zuoberst: Gruppen und Zeilen sind nach Betrag geordnet %s' % o['k'])
    soll(o['i'] != sorted(o['i']), 'Die Probe taugt: In der festen Reihenfolge stünde die Gruppe nicht zuoberst %s' % o['i'])
    # MWST und Umsatz derselben Zeit: Eine Teilrechnung von 2026 zählt für die MWST erst mit der Schlussrechnung. Dann steht die Erklärung direkt bei der MWST (Seite und PDF); 2031 nicht
    w = await g.js(r"""async()=>{var k=recs('kunde')[0];
 function trA(nr,datum){var a=newRec('auftrag',{nr:nr,kundeId:k.id,art:'reparatur',status:'offen',docs:[],rechnung:{nr:'R-'+nr,datum:datum,positionen:[{text:'Anlage',menge:1,preis:2000,mw:'inkl'}],zahlungen:[]}});
   a.teilrechnungen=[{id:'tx'+nr,n:1,betrag:500,grund:'Ware',datum:datum,at:Date.parse(datum+'T10:00:00'),by:'x'}];touch(a,{now:true});return a}
 function reA(nr,datum){var w=Date.parse(datum+'T10:00:00'),a=newRec('auftrag',{nr:nr,kundeId:k.id,art:'reparatur',status:'abgeschlossen',closedAt:w,docs:[],rechnung:{nr:'R-'+nr,datum:datum,positionen:[{text:'Arbeit',menge:2,einheit:'h',preis:140,mw:'leist'}],zahlungen:[],
   versandt:1,versandAt:w,verrechnetAt:w,status:'verrechnet',versandLog:[{at:w,stufe:0,via:'Per Post'}]}});touch(a,{now:true});return a}
 trA('83001','2026-11-10');trA('83002','2031-03-10');reA('83003','2026-10-05');KTR.c=null;   /* die gewöhnliche Rechnung von 2026 sorgt dafür, dass es für 2026 an jedem Prüftag eine MWST laut Abrechnung gibt */
 var m=steuerMethode(),ev=function(L,J){var s=0;L.forEach(function(e){if(String(e.d).slice(0,4)===J)s+=ktrSum(e).c});return s},leer=function(x){return String(x).replace(/\s+/g,' ')};
 var j26=ktrJahr(2026),j31=ktrJahr(2031);KTR.jahr=2026;var h26=ktrQuartalHTML();KTR.jahr=2031;var h31=ktrQuartalHTML();KTR.jahr=null;
 var A=leer((await pdfText(await buildQuartalPdf({jahr:2026,q:[1,2,3,4],liste:'keine'}))).join(' ')),B=leer((await pdfText(await buildQuartalPdf({jahr:2031,q:[1,2,3,4],liste:'keine'}))).join(' '));
 return {t:[ktrTeilAbw(2026,m),ktrTeilAbw(2031,m)],e26:[ev(mwdEreignisse(m),'2026'),ev(ktrEv(m),'2026')],e31:[ev(mwdEreignisse(m),'2031'),ev(ktrEv(m),'2031')],s:[!!(j26.steuer&&j26.steuer.teil),!!(j31.steuer&&j31.steuer.teil)],
  h:[/ktrteil/.test(h26),/ktrteil/.test(h31)],p:[/erst mit der Schlussrechnung/.test(A),/nicht immer zum Umsatz derselben Zeit/.test(A),/erst mit der Schlussrechnung/.test(B),/laut Abrechnung/.test(B)],fuss:[/Eingegangen zählt am Tag der Zahlung/.test(A),/Eingegangen zählt am Tag der Zahlung/.test(B)]}}""")
    soll(w['e26'][0] != w['e26'][1] and w['e31'][0] == w['e31'][1] > 0, 'Teilrechnung von 2026: Die MWST-Abrechnung zählt sie noch nicht, der Betrieb schon; ab 2027 zählen beide gleich %s' % [w['e26'], w['e31']])
    soll(w['t'] == [True, False] and w['s'] == [True, False] and w['h'] == [True, False], 'Die Erklärung dazu steht auf der Seite direkt bei der MWST, und nur wenn es so ist %s' % [w['t'], w['s'], w['h']])
    soll(w['p'] == [True, True, False, True] and w['fuss'] == [True, True], 'Im PDF steht sie unter «MWST laut Abrechnung», und unter der Tabelle steht, was nach welchem Datum zählt %s' % [w['p'], w['fuss']])
    # Erste Tage im Januar: Das neue Jahr ist noch leer. Die Seite zeigt zuerst das letzte Jahr mit Rechnungen; mit der ersten Rechnung des neuen Jahres dann dieses
    import zoneinfo; jn = heute_tag().year + 1; h = await neu(breite=1100)
    _u = int((datetime.datetime(jn, 1, 2, 10, 0, tzinfo=zoneinfo.ZoneInfo(PRUEF_ZONE)).timestamp() - time.time()) * 1000) - (pruef_versatz() if PRUEF_TAG else 0); await h.ctx.add_init_script(UHR % (_u, _u)); await h.pg.reload(); await h.firma_gruenden()
    v = await h.js(r"""()=>{""" + FIRMA_JS + r""" var k=newRec('kunde',{anrede:'Herr',nachname:'Januar'});touch(k,{now:true});var T=86400000,now=Date.now();
 function re(nr,vor){var w=now-vor*T,a=newRec('auftrag',{nr:nr,kundeId:k.id,art:'reparatur',status:'abgeschlossen',closedAt:w,docs:[],rechnung:{nr:'R-'+nr,datum:isoOf(w),positionen:[{text:'Arbeit',menge:2,einheit:'h',preis:140,mw:'leist'}],zahlungen:[],
   versandt:1,versandAt:w,verrechnetAt:w,status:'verrechnet',versandLog:[{at:w,stufe:0,via:'Per Post'}]}});touch(a,{now:true});return a}
 var y0=new Date().getFullYear();KTR.c=null;KTR.jahr=null;var h0=ktrQuartalHTML(),j0=KTR.jahr;
 re('84001',13);KTR.c=null;KTR.jahr=null;var h1=ktrQuartalHTML(),j1=KTR.jahr;
 re('84002',0);KTR.c=null;KTR.jahr=null;var h2=ktrQuartalHTML(),j2=KTR.jahr;
 return {y0:y0,j:[j0,j1,j2],g:[/awchart/.test(h1),/awchart/.test(h2)],tag:isoOf(now)}}""")
    soll(v['tag'] == '%d-01-02' % jn and v['j'] == [jn, jn - 1, jn] and v['g'] == [True, True], 'Am 2. Januar zeigt die Seite zuerst das letzte Jahr mit Rechnungen, nach der ersten Rechnung des neuen Jahres dieses %s' % v['j'])
    soll(not h.fehler, 'keine Programmfehler am 2. Januar %s' % h.fehler[:2])
    # Zeilen und Protokoll-Einträge, die nur mit passenden Daten erscheinen, sind in allen Sprachen übersetzt (bisher blieb «verlangt CHF …» deutsch)
    u = await g.js(r"""()=>{var T=["verlangt CHF 1'495.35","überwiesen CHF 1'400.00","seit 30 Tagen überfällig","seit 1 Tag überfällig","seit 6 Tagen abgeschlossen","seit 1 Tag abgeschlossen","Kontrolle: Punkt abgehakt",
 "Kontrolle: Zahlung vom 12.12.2026 der Rechnung R-71011 zugeordnet","Zahlung zurückgesetzt, Teilrechnung R-71003-T1 wieder offen","Teilrechnung R-71003-T1 als bezahlt markiert"],F=[],n=0;
 APP_LANGS.map(function(x){return x[0]}).filter(function(l){return l!=='de'}).forEach(function(l){n++;T.forEach(function(t){var r=null;try{r=uiText(t,l)}catch(e){}
   if(r==null||r===t||/Punkt abgehakt|Zahlung vom|verlangt|zugeordnet|wieder offen|überfällig|abgeschlossen/.test(r))F.push(l+': '+t)})});return {n:n,F:F}}""")
    soll(u['n'] >= 31 and u['F'] == [], 'Zeilen und Protokoll-Einträge, die nur mit passenden Daten erscheinen, sind in allen %d Sprachen übersetzt %s' % (u['n'], u['F'][:4]))
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

async def abgleichfenster(neu):
    'Fenster «Abgleich & Backup» (2.41.1): «Dieses Gerät» zuoberst als eigenes Kästchen, der Abgleich von Hand zuunterst in einer eigenen Schachtel, keine veralteten Wörter'
    g = await neu(); await g.firma_gruenden()
    o = await g.js(r"""async()=>{QRS.open();await new Promise(function(r){setTimeout(r,800)});var d=document.querySelector('#qrsDlg'),K=[].slice.call(d.children),ge=d.querySelector('#qrsGeraet'),h=d.querySelector('#qrsHand'),s=d.querySelector('#srvSetup'),T=d.textContent;
 return {reihe:[K[0].tagName,K.indexOf(ge),s?K.indexOf(s):-1,K.indexOf(h),K.length],geraet:[!!ge.querySelector('[data-act="dev-rename"]'),ge.textContent.indexOf(Dev.label())>=0,getComputedStyle(ge).backgroundColor!=='rgba(0, 0, 0, 0)'],
  hand:[h.tagName,h.open,!!h.querySelector('#qrsFileOut'),!!h.querySelector('#qrsFileIn'),!!h.querySelector('.qshelp'),/Nur die/.test(h.textContent)],nach:K.slice(K.indexOf(h)+1).map(function(e){return e.id||e.className||e.tagName}),
  alt:[/QR-Code/.test(h.textContent),/oder Bluetooth\)/.test(T),/2 · Backup/.test(T),/Empfohlen: über Datei/.test(T)],text:/Jeder Weg geht/.test(h.textContent)}}""")
    soll(o['reihe'][0] == 'H2' and o['reihe'][1] == 1 and o['reihe'][2] > 1 and o['geraet'] == [True, True, True], '«Dieses Gerät» steht zuoberst in einem eigenen Kästchen, vor dem Server, mit dem Knopf «Name / Nr. ändern» %s' % o['reihe'])
    soll(o['hand'] == ['DETAILS', False, True, True, True, True] and o['reihe'][3] > o['reihe'][2] and all('foot' in x or 'qrsFileInput' in x for x in o['nach']), 'Der Abgleich von Hand steht zuunterst in einer eigenen, zugeklappten Schachtel, samt Erklärung und Hilfe %s' % o['nach'])
    soll(o['alt'] == [False, False, False, False] and o['text'], 'Die Texte stimmen: kein QR-Code mehr, keine Vorgabe für den Versand, keine Nummer vor «Backup»')
    await g.js("()=>{var h=document.querySelector('#qrsHand');h.open=true}"); await g.pg.wait_for_timeout(300)
    soll(await g.js("!!document.querySelector('#qrsFileOut').offsetParent&&typeof document.querySelector('#qrsFileOut').onclick==='function'&&typeof document.querySelector('#qrsFileIn').onclick==='function'"), 'Aufgeklappt sind «Datei senden» und «Datei laden» da und arbeiten')
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

ALS = """()=>{window.ADM=Auth.user;window.ISTA=isAdmin;window.als=function(u){Auth.user=u||ADM;isAdmin=u?function(){return false}:ISTA};
 window.TAG=function(k){var d=new Date();d.setDate(d.getDate()-k);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())};window.LUCA={id:'u-luca',name:'Luca',role:'user'}}"""
async def zeitkorrektur(neu):
    'Zeit-Korrekturen (2.41.1): Gestempelt gilt sofort, von Hand Eingetragenes erst nach der Genehmigung des Admins; die Antwort kommt mit dem Abgleich zurück'
    a = await neu(); await a.firma_gruenden(); weg = '/sync7.php'; SYNC.pop(weg, None)
    await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s)}", URL.replace('/app.html', weg)); d = await sichern(a); b = await aus_backup(neu, d, a.code); ab = lambda g: g.js("srvAbgleich(false)")
    for g in (a, b, a): await ab(g)
    for g in (a, b): await g.js(ALS)
    await b.js("()=>{als(LUCA)}")
    # Ein gestempelter Tag von gestern; die Person korrigiert ihn im kleinen Kalender von Hand
    o = await b.js(r"""async()=>{var d1=TAG(1),ym=d1.slice(0,7),r=zeEnsure(LUCA.id,ym,'Luca');r.days[d1]={beginn:'08:00',ende:'17:00',pausen:[{von:'12:00',bis:'12:45'}]};touch(r,{now:true});
 var vor=JSON.stringify(zeMonth(LUCA.id,ym));zeEditDialog(d1);var o={hin:!!document.querySelector('#scrim .zkhin'),knopf:document.querySelector('[data-act="ze-day-save"]').textContent};
 document.querySelector('#zeBeginn').value='07:00';document.querySelector('[data-act="ze-day-save"]').click();await new Promise(function(r){setTimeout(r,300)});
 var t=r.days[d1];o.gilt=[t.beginn,t.ende];o.kor=JSON.stringify(t.kor&&t.kor.v);o.zahlen=JSON.stringify(zeMonth(LUCA.id,ym))===vor;o.toast=(document.querySelector('.toast')||{}).textContent||'';
 o.kal=/class="zk-d[^"]* kor/.test(zeKalHTML(LUCA.id,ym));o.liste=/Korrektur wartet/.test(zeDaysListHTML(LUCA.id,ym));o.meine=/Korrektur wartet/.test(zkMeineHTML());
 zePunch('kommen',todayISO());var h=zeRec(LUCA.id,curMonat()).days[todayISO()];o.stempel=[!!h.beginn,!h.kor];return o}""")
    soll(o['hin'] and o['knopf'] == 'Korrektur beantragen', 'Im Fenster des Tages steht für Mitarbeitende «Korrektur beantragen», die Erklärung direkt darunter')
    soll(o['gilt'] == ['08:00', '17:00'] and o['kor'] == '{"beginn":"07:00"}' and o['zahlen'], 'Von Hand geändert: Es gilt weiter die alte Zeit, die Zahlen des Monats bleiben; gemerkt ist nur, was sich ändert %s' % o['kor'])
    soll('genehmigt' in o['toast'] and o['kal'] and o['liste'] and o['meine'], 'Die Person sieht, dass die Korrektur wartet (Meldung, Kalender, Tagesliste, Karte)')
    soll(o['stempel'] == [True, True], 'Gestempelt gilt sofort, ohne Genehmigung')
    await ab(b); await ab(a)
    # Admin: sieht alt → neu mit der Differenz; währenddessen stempelt die Person weiter
    await a.js("()=>{navTo('dash')}"); await a.pg.wait_for_timeout(500)
    c = await a.js(r"""()=>{var k=document.querySelector('#zkAdmin');return {offen:zkOffen().length,karte:k?k.textContent.replace(/\s+/g,' '):'',pm:k&&k.querySelector('.zkpm')?k.querySelector('.zkpm').textContent:'',hin:k?/Genehmigt gilt die neue Zeit/.test(k.textContent):false,
 notif:admNotifs().some(function(n){return /Zeit-Korrekturen warten/.test(n.t)})}}""")
    soll(c['offen'] == 1 and '08:00–17:00' in c['karte'] and '07:00–17:00' in c['karte'] and c['pm'] == '+1:00' and 'Luca' in c['karte'], 'Beim Admin steht nach dem Abgleich alt → neu mit der Differenz %s' % c['pm'])
    soll(c['hin'] and c['notif'], 'Die Erklärung steht direkt unter den Knöpfen, und unter «Benachrichtigungen» steht ein Hinweis')
    await b.js("()=>{zePunch('pause',todayISO())}")
    await a.tippe('#zkAdmin [data-act="zk-ok"]'); await a.pg.wait_for_timeout(400)
    for g in (a, b, a, b): await ab(g)
    z = [await g.js(r"""()=>{var d1=TAG(1),r=zeRec('u-luca',d1.slice(0,7)),t=r.days[d1],h=zeRec('u-luca',curMonat()).days[todayISO()];return [t.beginn,t.ende,t.ke?t.ke.ok:null,!!t.kor,!!h.beginn,(h.pausen||[]).length]}""") for g in (a, b)]
    soll(z == [['07:00', '17:00', 1, False, True, 1]] * 2, 'Genehmigt: Auf beiden Geräten gilt die neue Zeit, und was die Person inzwischen gestempelt hat, ist noch da %s' % z)
    await b.js("()=>{navTo('dash')}"); await b.pg.wait_for_timeout(500)
    m = await b.js("()=>{var k=document.querySelector('#zkMeine');return k?k.textContent.replace(/\\s+/g,' '):''}")
    soll('Genehmigt' in m and '07:00–17:00' in m, 'Die Person bekommt nach dem Abgleich die Antwort «Genehmigt» %s' % m[:80])
    await b.tippe('#zkMeine [data-act="zk-gesehen"]'); await b.pg.wait_for_timeout(300)
    soll(await b.js("()=>{var d1=TAG(1),t=zeRec('u-luca',d1.slice(0,7)).days[d1];return t.ke.ges===1&&!zkMeineHTML()}"), '«Gesehen» räumt die Antwort weg')
    # Leerer Tag: Antrag, Ablehnung, danach ist der Tag wieder leer
    o = await b.js(r"""async()=>{var d2=TAG(2),ym=d2.slice(0,7),ist=zeMonth(LUCA.id,ym).ist;zeEditDialog(d2);document.querySelector('#zeBeginn').value='08:00';document.querySelector('#zeEnde').value='12:00';
 document.querySelector('[data-act="ze-day-save"]').click();await new Promise(function(r){setTimeout(r,300)});var t=zeRec(LUCA.id,ym).days[d2];return [!!(t&&t.kor),zeHasEntry(t),zeMonth(LUCA.id,ym).ist===ist]}""")
    soll(o == [True, False, True], 'Ein nachgetragener Tag zählt nicht, bevor er genehmigt ist %s' % o)
    await ab(b); await ab(a); await a.js("()=>{navTo('dash')}"); await a.pg.wait_for_timeout(400); await a.tippe('#zkAdmin [data-act="zk-nein"]'); await a.pg.wait_for_timeout(300)
    for g in (a, b, a, b): await ab(g)
    await b.js("()=>{navTo('dash')}"); await b.pg.wait_for_timeout(400)
    m = await b.js("()=>{var k=document.querySelector('#zkMeine');return [k?k.textContent.replace(/\\s+/g,' '):'',zeHasEntry(zeRec('u-luca',TAG(2).slice(0,7)).days[TAG(2)])]}")
    soll('Abgelehnt' in m[0] and not m[1], 'Abgelehnt: Die Person sieht es, und der Tag bleibt, wie er war')
    await b.tippe('#zkMeine [data-act="zk-gesehen"]'); await b.pg.wait_for_timeout(300)
    soll(await b.js("()=>zeRec('u-luca',TAG(2).slice(0,7)).days[TAG(2)]===undefined"), 'Nach «Gesehen» ist vom abgelehnten Tag nichts mehr übrig')
    # Zurückziehen
    o = await b.js(r"""async()=>{var d3=TAG(3),ym=d3.slice(0,7);zeEditDialog(d3);document.querySelector('#zeBeginn').value='09:00';document.querySelector('#zeEnde').value='10:00';document.querySelector('[data-act="ze-day-save"]').click();
 await new Promise(function(r){setTimeout(r,300)});var da=!!zeRec(LUCA.id,ym).days[d3].kor;zeEditDialog(d3);var vor=document.querySelector('#zeBeginn').value,zk=document.querySelector('#scrim [data-act="zk-zurueck"]');zk.click();
 await new Promise(function(r){setTimeout(r,300)});return [da,vor,zeRec(LUCA.id,ym).days[d3]===undefined]}""")
    soll(o == [True, '09:00', True], 'Eine wartende Korrektur lässt sich öffnen (mit den beantragten Werten) und zurückziehen %s' % o)
    # Der Admin ändert den Tag von Hand, während ein Antrag wartet: Das ist der Entscheid
    await b.js(r"""async()=>{var d1=TAG(1);zeEditDialog(d1);document.querySelector('#zeEnde').value='18:00';document.querySelector('[data-act="ze-day-save"]').click();await new Promise(function(r){setTimeout(r,300)})}""")
    await ab(b); await ab(a)
    o = await a.js(r"""async()=>{var d1=TAG(1);zeEditDialog(d1,'u-luca');var box=!!document.querySelector('#scrim .zkwart [data-act="zk-ok"]'),kn=document.querySelector('[data-act="ze-day-save"]').textContent;
 document.querySelector('#zeEnde').value='17:30';document.querySelector('[data-act="ze-day-save"]').click();await new Promise(function(r){setTimeout(r,300)});var t=zeRec('u-luca',d1.slice(0,7)).days[d1];return [box,kn,t.ende,t.ke&&t.ke.ok,!!t.kor]}""")
    soll(o == [True, 'Speichern', '17:30', 0, False], 'Ändert der Admin den Tag selber, gilt seine Zeit, und der Antrag ist damit entschieden %s' % o)
    for g in (a, b, a, b): await ab(g)
    m = await b.js("()=>zkMeineHTML().replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ')")
    soll('Abgelehnt' in m and '07:00–17:30' in m, 'Die Person sieht, was jetzt gilt %s' % m[:90])
    st = [await g.js("()=>{var o={};Store.cases.forEach(c=>{if(c.kind==='zeiterf')o[c.id]=c.deleted?'weg':miText(miSicht(c))});return miText(o)}") for g in (a, b)]; soll(st[0] == st[1], 'Beide Geräte haben am Schluss dieselben Zeiten')
    # Viele Anträge: «Alle genehmigen»
    await b.js(r"""async()=>{for(var k=4;k<=6;k++){zeEditDialog(TAG(k));document.querySelector('#zeBeginn').value='08:00';document.querySelector('#zeEnde').value='1'+k+':00';document.querySelector('[data-act="ze-day-save"]').click();await new Promise(function(r){setTimeout(r,250)})}}""")
    await ab(b); await ab(a); await a.js("()=>{navTo('dash')}"); await a.pg.wait_for_timeout(400)
    soll(await a.js("zkOffen().length") == 3 and await a.js("!!document.querySelector('#zkAdmin [data-act=\"zk-alle\"]')"), 'Ab drei Anträgen gibt es «Alle genehmigen»')
    await a.tippe('#zkAdmin [data-act="zk-alle"]'); await a.pg.wait_for_timeout(400)
    soll(await a.js("()=>zkOffen().length===0&&[4,5,6].every(function(k){var t=zeRec('u-luca',TAG(k).slice(0,7)).days[TAG(k)];return t.beginn==='08:00'&&t.ende==='1'+k+':00'&&t.ke&&t.ke.ok===1})"), '«Alle genehmigen» übernimmt alle drei')
    for g in (a, b, a, b): await ab(g)
    # ältere Tage bleiben zu
    o = await b.js("()=>{var d=new Date();d.setMonth(d.getMonth()-3);var iso=d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-10';closeDialog();zeEditDialog(iso);return !document.querySelector('#scrim')}")
    soll(o, 'Tage, die mehr als einen Monat zurückliegen, lassen sich auch nicht beantragen')
    soll(not a.fehler and not b.fehler, 'keine Programmfehler %s' % (a.fehler + b.fehler)[:2])

async def spesen_monat(neu):
    'Spesen (2.41.1): Mitarbeitende tragen nur im laufenden Monat ein und ändern nur dort; ein vergangener Monat ist abgeschlossen. Die Erklärung steht direkt unter der Funktion'
    g = await neu(); await g.firma_gruenden(); await g.js(ALS)
    o = await g.js(r"""async()=>{var d=new Date(),v=new Date(d.getFullYear(),d.getMonth()-1,15),vm=v.getFullYear()+'-'+pad2(v.getMonth()+1),o={};
 var alt=newRec('spese',{userId:LUCA.id,userName:'Luca',datum:vm+'-15',monat:vm,kategorie:'auftrag',betrag:12.5,text:'Parkgebühr',fotos:[]});touch(alt,{now:true});
 als(LUCA);SP_VIEW.monat=null;var h=spesenTabHTML();o.jetzt=[/data-act="sp-new"/.test(h),/Spesen – wenn vereinbart – werden im Folgemonat abgerechnet und müssen vor Ablauf des laufenden Monats eingetragen sein\./.test(h),h.indexOf('sp-erkl')>h.indexOf('sp-new')];
 SP_VIEW.monat=vm;h=spesenTabHTML();o.alt=[/data-act="sp-new"/.test(h),/data-act="sp-edit"/.test(h),/Dieser Monat ist abgeschlossen/.test(h),/Parkgebühr/.test(h)];
 speseDialog(alt);o.zu=[!document.querySelector('#scrim'),(document.querySelector('.toast')||{}).textContent||''];
 var n=spesen().length;speseDialog(null,curMonat());var dt=document.querySelector('#spDatum');o.rand=[dt.min.slice(0,7)===curMonat(),dt.max.slice(0,7)===curMonat(),dt.min.slice(8)==='01'];
 dt.value=vm+'-20';document.querySelector('#spBetrag').value='5';speseSave();o.falsch=[document.querySelector('#spErr').textContent,spesen().length===n,!!document.querySelector('#scrim')];
 dt.value=todayISO();speseSave();o.gut=[spesen().length===n+1,!document.querySelector('#scrim')];
 var neu=spesen().filter(function(s){return s.datum===todayISO()})[0];speseDialog(neu);o.heute=!!document.querySelector('#spDatum');closeDialog();
 als(null);SP_VIEW.user=LUCA.id;SP_VIEW.monat=vm;h=spesenTabHTML();speseDialog(alt);o.admin=[/data-act="sp-edit"/.test(h),!!document.querySelector('#spDatum'),document.querySelector('#spDatum').min===''];closeDialog();return o}""")
    soll(o['jetzt'] == [True, True, True], 'Im laufenden Monat: «Spese erfassen», und dein Satz steht direkt darunter %s' % o['jetzt'])
    soll(o['alt'] == [False, False, True, True], 'Vergangener Monat: sichtbar, aber weder «Spese erfassen» noch «Bearbeiten» %s' % o['alt'])
    soll(o['zu'][0] and 'abgeschlossen' in o['zu'][1], 'Eine alte Spese lässt sich nicht mehr öffnen')
    soll(o['rand'] == [True, True, True] and 'laufenden Monat' in o['falsch'][0] and o['falsch'][1:] == [True, True], 'Ein Datum im Vormonat nimmt die App nicht an %s' % o['falsch'])
    soll(o['gut'] == [True, True] and o['heute'], 'Mit einem Datum im laufenden Monat wird gespeichert, und die Spese lässt sich diesen Monat noch ändern')
    soll(o['admin'] == [True, True, True], 'Der Admin kann weiterhin berichtigen %s' % o['admin'])
    # Auch ein privat ausgelegter Beleg (Plus › «Beleg») kommt nicht in einen abgeschlossenen Monat
    # zettelOk läuft asynchron und braucht einen offenen Beleg (ZT): ohne beides passiert gar nichts, und die Prüfung prüft nichts
    z = await g.js(r"""async()=>{var d=new Date(),v=new Date(d.getFullYear(),d.getMonth()-1,15),vm=v.getFullYear()+'-'+pad2(v.getMonth()+1),n=spesen().length,S0=zettelStand,B0=ztBetragSetzen,D0=zettelDialog,Z0=ZT,o={};
 als(LUCA);try{ztBetragSetzen=function(){return ''};zettelDialog=function(f){window.ZDF=f||''};
   window.ZDF=null;zettelStand=function(){return {datum:vm+'-20',betrag:5,bez:'priv',name:'Kiosk',txt:'',bilder:[]}};ZT={id:null,reihe:[]};await zettelOk();o.alt=[String(ZDF),spesen().length===n];
   window.ZDF=null;zettelStand=function(){return {datum:todayISO(),betrag:5,bez:'priv',name:'Kiosk',txt:'',bilder:[]}};ZT={id:null,reihe:[]};try{await zettelOk()}catch(e){o.f=String(e)}o.neu=[ZDF,spesen().length===n+1]}
 finally{zettelStand=S0;ztBetragSetzen=B0;zettelDialog=D0;ZT=Z0;als(null)}return o}""")
    soll('laufenden Monat' in z['alt'][0] and z['alt'][1] and z['neu'][1], 'Ein privat ausgelegter Beleg mit Datum im Vormonat wird nicht zur Spese; mit heutigem Datum schon %s' % z)
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

async def produkteliste(neu):
    'Produkteliste (2.41.1): frühere Stände 14 Tage lang, Lager bleibt unberührt, Standardkatalog nur auf diesem Gerät, neue Einträge nur durch den Admin, Meldung unter 5 Stück'
    a = await neu(); await a.firma_gruenden(); weg = '/sync8.php'; SYNC.pop(weg, None)
    await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s)}", URL.replace('/app.html', weg)); d = await sichern(a); b = await aus_backup(neu, d, a.code); ab = lambda g: g.js("srvAbgleich(false)")
    for g in (a, b, a): await ab(g)
    P = "[{id:'p1',name:'Eins',kat:'A',artnr:'100',preis:10},{id:'p2',name:'Zwei',kat:'A',artnr:'200',preis:20}]"
    o = await a.js("""()=>{saveKatalog(%s);var S=katStaende(),o={erst:[S.length,S[0]&&S[0].items.length]};lagerSet({artnr:'100',id:'p1'},7);
 var s=S[0];s.tag=katTag(Date.now()-86400000);s.at-=86400000;touch(s,{now:true});
 saveKatalog([{id:'p1',name:'Eins',kat:'A',artnr:'100',preis:99}]);S=katStaende();o.tag=[S.length,S[0].items.length,S[0].tag===katTag(),S[0].items[0].preis];
 saveKatalog([{id:'p1',name:'Eins',kat:'A',artnr:'100',preis:5}]);S=katStaende();o.gleich=[S.length,S[0].items.length,S[0].items[0].preis];o.lager=lagerRec().items['a:100'];return o}""" % P)
    soll(o['erst'] == [1, 0], 'Erste Liste: gemerkt ist der Stand davor (leer) %s' % o['erst'])
    soll(o['tag'] == [1, 2, True, 10] and o['gleich'] == [1, 2, 10], 'Vor der ersten Änderung eines Tages merkt sich die App die Liste; weitere Änderungen am selben Tag ändern den gemerkten Stand nicht %s %s' % (o['tag'], o['gleich']))
    await ab(a); await ab(b)
    await b.js("()=>{katStaendeDialog()}"); await b.pg.wait_for_timeout(300)
    t = await b.text(); soll('Produkte: 2' in t and 'anders als heute: 1' in t and 'heute nicht mehr da: 1' in t and 'Lagerbestände bleiben' in t, 'Das andere Gerät zeigt den früheren Stand mit dem Unterschied zu heute, die Erklärung direkt darunter %s' % t[:120])
    await b.tippe('#scrim [data-act="kst-holen"]'); await b.pg.wait_for_timeout(300); await b.tippe('#dlgOk'); await b.pg.wait_for_timeout(500)
    for g in (b, a, b): await ab(g)
    z = [await g.js("()=>[katalog().map(function(x){return x.id+':'+x.preis}).join(),lagerRec().items['a:100'],katStaende().filter(function(s){return s.vr}).map(function(s){return s.items.length+'/'+s.items[0].preis}).join()]") for g in (a, b)]
    soll(z == [['p1:10,p2:20', 7, '1/5']] * 2, 'Wiederhergestellt auf allen Geräten; der Lagerbestand ist unberührt, und der Stand direkt davor ist auch gemerkt %s' % z)
    soll(await a.js("()=>{var n=katStaende().length;Store.cases.forEach(function(r){if(r.kst)r.at=Date.now()-15*86400000});var m=katStaende().length;Store.cases.forEach(function(r){if(r.kst)r.at=Date.now()});return n>=2&&m===0}"), 'Stände, die älter als 14 Tage sind, zeigt die App nicht mehr')
    # Standardkatalog: nur auf diesem Gerät
    await b.js("()=>{katLokalFragen()}"); await b.pg.wait_for_timeout(300); await b.tippe('#dlgOk'); await b.pg.wait_for_timeout(400)
    o = await b.js("""()=>{var o={an:katLokalAn(),liste:katalog().length,team:katTeamRec().items.length};saveKatalog([{id:'x',name:'Falsch',kat:'A',preis:1}]);o.team2=katTeamRec().items.length;
 var h=katalogPageHTML();o.seite=[/id="katLokal"/.test(h),/Liste des Teams wieder verwenden/.test(h),/id="katNeuName"/.test(h)];return o}""")
    soll(o['an'] and o['liste'] == 0 and o['team'] == 2 and o['team2'] == 2 and o['seite'] == [True, True, False], 'Standardkatalog gewählt: Dieses Gerät zeigt ihn, die Liste des Teams bleibt, und ändern lässt sich hier nichts %s' % o)
    for g in (b, a, b): await ab(g)
    soll(await a.js("()=>katalog().length===2&&!katLokalAn()"), 'Das andere Gerät merkt davon nichts: kein Abgleich')
    await a.js("()=>{katVerteilen()}"); await a.pg.wait_for_timeout(300); await a.tippe('#dlgOk'); await a.pg.wait_for_timeout(300)
    await ab(a); await ab(b)
    soll(await b.js("()=>!katLokalAn()&&katalog().length===2"), 'Verteilt der Admin die Liste, gilt sie auch auf dem Gerät mit Standardkatalog wieder')
    await b.js("()=>{katLokalFragen()}"); await b.pg.wait_for_timeout(300); await b.tippe('#dlgOk'); await b.pg.wait_for_timeout(300)
    soll(await b.js("()=>{var an=katLokalAn();lstApply('katalog',[['Art.-Nr.','Kategorie','Bezeichnung','Preis CHF'],['300','A','Drei','30']]);return an&&!katLokalAn()&&katTeamRec().items.length===3&&katalog().length===3}"), 'Eine hochgeladene Liste kommt in die Liste des Teams, und das Gerät zeigt sie wieder')
    # neue Einträge nur durch den Admin
    await b.js(ALS)
    o = await b.js("""()=>{als(LUCA);var h=katalogPageHTML(),o={seite:[/id="katNeuName"/.test(h),/id="katNurAdmin"/.test(h),/data-act="lst-add"/.test(h),/id="dlNeu"/.test(dlNeuHTML()),/data-act="kat-reset"/.test(h)],darf:katDarfNeu(),toast:(document.querySelector('.toast')||{}).textContent};
 als(null);navTo('katalog');h=katalogPageHTML();o.admin=[/data-act="kp-neu" data-v="p"|data-v="p"[^>]*data-act="kp-neu"|data-act="kp-neu"[^>]*data-v="p"/.test(h),/data-act="kp-neu"[^>]*data-v="d"/.test(h),/data-act="kk-auf"/.test(h)];kpNeuDialog('l');var W=document.querySelector('#scrim').innerHTML;o.admin.push(/data-act="kst-liste"/.test(W),/data-act="kat-verteilen"/.test(W));closeDialog();kpNeuDialog('p');o.admin.push(!!document.querySelector('#scrim #katNeuName'));closeDialog();return o}""")
    soll(o['seite'] == [False, False, False, False, False] and o['darf'] is False and 'Admin' in (o['toast'] or ''), 'Mitarbeitende: im Katalog gibt es nichts zum Erfassen und keine Vorgabe, die App sagt beim Versuch, wer es macht %s' % o['seite'])
    soll(o['admin'] == [True] * 6, 'Admin: alles da, neue Einträge und Kategorien auf der Seite, im Fenster der Liste auch «Frühere Stände» und «An alle Geräte verteilen» %s' % o['admin'])
    # Lager: unter 5 Stück kommt die Meldung
    o = await b.js("""()=>{var o={min:ET_MIN};lagerSet({artnr:'100',id:'p1'},5);o.f=[lagerTief().length,admNotifs().some(function(n){return /Bitte nachbestellen/.test(n.t)})];
 lagerSet({artnr:'100',id:'p1'},4);var t=document.querySelector('.toast');o.v=[lagerTief().length,admNotifs().filter(function(n){return /Bestand unter 5 Stück\\. Bitte nachbestellen\\./.test(n.t)}).length,admNotifs().some(function(n){return /Lager: Eins – noch 4 Stück/.test(n.t)}),!!(t&&t.querySelector('.tz')),t?t.textContent:''];return o}""")
    soll(o['min'] == 4 and o['f'] == [0, False], 'Bei 5 Stück kommt noch keine Meldung')
    soll(o['v'][:4] == [1, 1, True, True] and 'nur noch 4 an Lager' in o['v'][4] and 'nachbestellen' in o['v'][4], 'Bei 4 Stück: Meldung beim Buchen und beim Admin, mit «Bitte nachbestellen.» %s' % o['v'])
    soll(not a.fehler and not b.fehler, 'keine Programmfehler %s' % (a.fehler + b.fehler)[:2])

async def kleines2411(neu):
    'Kleines aus 2.41.1: Uhr zurückgestellt, Erstkontakt beim Mitarbeiter, «Bestandsaufnahme vor Ort», Zeit-Karte ohne «Fortsetzen», Techniker aus den Benutzern, «Dieses Gerät»'
    g = await neu(); await g.firma_gruenden(); await g.js(ALS)
    o = await g.js(r"""async()=>{var o={},u=newRec('benutzer',{name:'Luca',role:'user'});touch(u,{now:true});var L={id:u.id,name:'Luca',role:'user'};
 /* Uhr */
 als(L);zePunch('kommen',todayISO());var r=zeRec(u.id,curMonat());o.normal=!!(r&&r.days[todayISO()]&&r.days[todayISO()].beginn);delete r.days[todayISO()];
 lsSet('servicemappe.uhrMax',String(Date.now()+3600000));zePunch('kommen',todayISO());var dl=(document.querySelector('#scrim')||{}).textContent||'';o.zu=[uhrZurueck(),!r.days[todayISO()],/zurückgestellt/.test(dl)&&/gibt der Admin dieses Gerät frei/.test(dl)];
 zeEditDialog(todayISO());document.querySelector('#zeBeginn').value='06:00';zeDaySave();o.zu.push(!r.days[todayISO()]);closeDialog();
 als(null);navTo('dash');await new Promise(function(x){setTimeout(x,400)});var k=document.querySelector('#uhrKarte');o.karte=!!k;if(k)k.querySelector('[data-act="zk-uhr-ok"]').click();await new Promise(function(x){setTimeout(x,300)});
 o.frei=[uhrZurueck(),!!document.querySelector('#uhrKarte')];als(L);zePunch('kommen',todayISO());o.wieder=!!(r.days[todayISO()]&&r.days[todayISO()].beginn);
 lsSet('servicemappe.uhrMax',String(Date.now()+5*60000));o.toleranz=uhrZurueck();lsSet('servicemappe.uhrMax',String(Date.now()));
 /* Erstkontakt */
 var kd=newRec('kunde',{anrede:'Frau',nachname:'Erstkontakt',ort:'Uster'}),kt=newRec('kontakt',{firma:'Lieferant AG',name:'Meier'});o.von=[kd.createdBy===u.id,kt.createdBy===u.id];
 als(null);newRec('kunde',{anrede:'Herr',nachname:'VomChef'});userDialog(rec(u.id));var e=document.querySelector('#scrim #erstKontakte');
 o.erst=e?[e.querySelector('.cnt').textContent,/Erstkontakt/.test(e.textContent),/Lieferant AG/.test(e.textContent),/VomChef/.test(e.textContent),/wer den ersten Kontakt hergestellt hat/.test(e.textContent)]:null;closeDialog();
 /* Techniker */
 o.tech=[staffPool().indexOf('Luca')>=0];u.bereiche=['buero'];o.tech.push(staffPool().indexOf('Luca')<0);u.bereiche=['service'];o.tech.push(staffPool().indexOf('Luca')>=0);
 /* Schritte */
 function tt(t){return SCHEMA[t].sections.filter(function(s){return s.id==='bestand'})[0].t}var v=visibleSections({type:'SR',f:{}}).map(function(s){return s.id});
 o.best=[tt('SR'),tt('WR'),v.indexOf('bestand')>=0&&v.indexOf('bestand')<v.indexOf('plattform')];
 var jetzt=Date.now(),t1=timerHTML({id:'t1',type:'SR',zeit:{segs:[{start:jetzt-60000,stop:jetzt-50000}]}}),t0=timerHTML({id:'t0',type:'SR',zeit:{segs:[]}}),t2=timerHTML({id:'t2',type:'SR',zeit:{segs:[{start:jetzt-60000}]}});
 o.uhr=[/t-start/.test(t1),/Fortsetzen/.test(t1),/w-zeit/.test(t1)&&/t-reset/.test(t1),/t-start/.test(t0),/t-stop/.test(t2)];
 var dd=document.createElement('div');dd.innerHTML=itemHTML({type:'SR',f:{}},{type:'ddins',l:'Vorschläge',target:'bemerkungen',list:BEM_SR});document.querySelector('.main').appendChild(dd);await new Promise(function(x){setTimeout(x,500)});var dk=dd.querySelector('.ddm-btn');if(dk)dk.click();await new Promise(function(x){setTimeout(x,250)});var dO=[].slice.call(dd.querySelectorAll('.ddm-opt'));o.strich=[dO.length,dO.length>1&&dO[0].offsetHeight>0&&dO.slice(1).every(function(x){var c=getComputedStyle(x);return parseFloat(c.borderTopWidth)>=1&&c.borderTopStyle==='solid'&&!/rgba\(0, 0, 0, 0\)|transparent/.test(c.borderTopColor)}),BEM_SR.length];dd.remove();
 /* Dieses Gerät */
 try{localStorage.removeItem('servicemappe.devName')}catch(x){}(AB.mehr=1,QRS.open());await new Promise(function(x){setTimeout(x,700)});o.ger=[!!document.querySelector('#qrsGeraet .gb-fehlt')];closeDialog();
 Dev.setName('Büro-PC');AB.mehr=1;QRS.open();await new Promise(function(x){setTimeout(x,700)});o.ger.push(!document.querySelector('#qrsGeraet .gb-fehlt'),/Büro-PC/.test(document.querySelector('#qrsGeraet').textContent));closeDialog();return o}""")
    soll(o['normal'] and o['zu'] == [True, True, True, True], 'Uhr zurückgestellt: Mitarbeitende können weder stempeln noch von Hand eintragen, und die App sagt warum %s' % o['zu'])
    soll(o['karte'] and o['frei'] == [False, False] and o['wieder'] and o['toleranz'] is False, 'Der Admin sieht es auf «Heute» und gibt das Gerät frei; ein paar Minuten Abweichung sperren nichts %s' % o['frei'])
    soll(o['von'] == [True, True] and o['erst'] == ['2', True, True, False, True], 'Neue Kunden und Kontakte stehen beim Admin unter dem Namen dessen, der sie erfasst hat %s' % o['erst'])
    soll(o['tech'] == [True, True, True], 'Als Techniker vorgeschlagen werden Benutzer mit dem Bereich «Service», nicht jemand mit nur «Büro» %s' % o['tech'])
    soll(o['best'] == ['Bestandsaufnahme vor Ort', 'Bestandsaufnahme', True], 'Der Schritt heisst im Servicegang «Bestandsaufnahme vor Ort», in der Werkstatt «Bestandsaufnahme», die Reihenfolge bleibt %s' % o['best'])
    soll(o['uhr'] == [False, False, True, True, True], 'Zeit im Servicegang: gestoppt gibt es kein «Fortsetzen» mehr (Start und Stopp sind oben), «Start» und «Stopp» bleiben sonst %s' % o['uhr'])
    soll(o['strich'][0] == o['strich'][2] and o['strich'][1] is True, 'Vorschläge zum Einfügen: ein sichtbarer Strich zwischen den Einträgen der aufgeklappten Liste %s' % o['strich'])
    soll(o['ger'] == [True, True, True], '«Dieses Gerät» sagt, wenn noch kein eigener Name gesetzt ist %s' % o['ger'])
    # Der Server bestätigt die Uhr: Das Gerät wird von selbst frei
    weg = '/sync9.php'; SYNC.pop(weg, None)
    await g.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s)}", URL.replace('/app.html', weg)); await g.js("srvAbgleich(false)")
    soll(await g.js("async()=>{lsSet('servicemappe.uhrMax',String(Date.now()+3600000));var vor=uhrZurueck();UHRF.am=0;await uhrPruefen();return vor&&!uhrZurueck()}"), 'Meldet der Server dieselbe Zeit wie das Gerät, wird es von selbst frei')
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2])

async def ausgaben(neu):
    'Ausgaben, was kommt, Gewinn: jede Ausgabe zählt genau einmal, wiederkehrende am richtigen Tag, Überfälliges ist nicht «sicher», das Konto stimmt'
    g = await neu(); await g.firma_gruenden()
    z = await g.js(r"""async()=>{var o={},h=todayISO(),w=ms=>new Promise(r=>setTimeout(r,ms));
      /* Fälligkeiten: 31. eines Monats, Schaltjahr, letztes Datum, einmalig */
      o.m31=agTermine({tag:'2027-01-31',rh:'m'},'2027-01-01','2027-06-30');o.schalt=agTermine({tag:'2027-11-30',rh:'q'},'2027-11-01','2028-08-31');o.ende=agTermine({tag:'2027-01-15',rh:'m',bis:'2027-03-15'},'2027-01-01','2027-12-31');
      o.jahr=agTermine({tag:'2024-02-29',rh:'j'},'2024-01-01','2028-12-31');o.halb=agTermine({tag:'2026-08-31',rh:'h'},'2026-08-01','2027-12-31');o.ein=agTermine({tag:'2027-05-05',rh:''},'2027-05-06','2027-12-31').length;
      /* Firma mit MWST (effektiv): 1 bezahlte Rechnung, 1 offene (fällig in 20 Tagen), 1 überfällige */
      var s=settings();s.firma='Test AG';s.mwst=8.1;s.steuerMethode='vereinbart';s.zahlungsfrist=20;s.iban='CH9300762011623852957';saveSettings(s);var k=newRec('kunde',{nachname:'Test',ort:'Bern'});
      function re(b,tage,bez){var a=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:'reparatur',status:'abgeschlossen',docs:[],closedAt:Date.now()}),r=ensureRechnung(a);r.positionen=[{id:newId(),text:'Arbeit',menge:1,preis:b,mw:'inkl'}];r.datum=ktrIsoPlus(h,tage);r.versandt=1;r.versandAt=Date.now()+tage*864e5;r.status='verrechnet';if(bez){r.bezahltAt=Date.now();r.bezahltAm=h}touch(a,{now:true});return a}
      var A=[re(1081,0,true),re(540.5,0,false),re(216.2,-60,false)];o.pr0=(function(){var P=prognose(30);return [P.sEin,P.unsicher,P.sAus]})();
      /* Ausgaben über das Fenster erfassen */
      ausgabeDialog(null);var F=(i,v)=>{var e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};document.querySelector('[data-act="ag-ok"]').click();o.leer=document.querySelector('#agErr').textContent;
      F('agT','Miete');F('agB',"1'200.50");F('agD',ktrIsoPlus(h,10));F('agR','m');o.sicht=[document.querySelector('#agBisW').hidden,document.querySelector('#agZW').hidden];document.querySelector('[data-act="ag-ok"]').click();await w(300);
      newRec('ausgabe',{t:'Werkzeug',betrag:108.1,mw:8.1,tag:h,rh:'',bez:{},cur:CUR()});newRec('ausgabe',{t:'Alt',betrag:50,tag:ktrIsoPlus(h,-5),rh:'',bez:{},cur:CUR()});newRec('zettel',{name:'Lieferant AG',betrag:324.3,datum:h,fael:ktrIsoPlus(h,15),bez:'offen',L:[{b:324.3,mw:8.1}]});
      function pr(t){var P=prognose(t);return [P.sEin,P.sAus,P.rueck,P.saldo]}o.p30=pr(30);o.p60=pr(60);
      var r={id:'ag-konto',kind:'ausgabe',createdAt:Date.now(),updatedAt:Date.now(),stand:1000,am:h};Store.cases.set(r.id,r);var P=prognose(30);o.konto=[P.konto.c,P.kurve[P.kurve.length-1].c,P.tief.c,P.kurve[0].c];
      /* Antippen heisst bezahlt */
      S.stack=[];S.view='home';S.tab='admin';S.admDir='rw';S.admSub='ausgaben';AGS.f='offen';render();await w(400);var x=recs('ausgabe').filter(a=>a.t==='Werkzeug')[0],c=document.querySelector('[data-agbez="'+x.id+'"]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));await w(600);o.bez=[agBez(rec(x.id),h)===h,!document.querySelector('[data-agbez="'+x.id+'"]')];o.p30b=pr(30);
      /* Gewinn: Umsatz ohne MWST minus Ausgaben ohne Vorsteuer; alles im Monat, zu dem es gehört */
      var J=+h.slice(0,4),G=gewinnJahr(J);o.gew=[G.j.um,G.j.ag,G.j.gew];o.summe=G.m.reduce((s,m)=>s+m.gew,0)===G.j.gew;o.kum=ktrJahr(J).q.reduce((s,q)=>s+q.netto,0);
      s=settings();s.mwstDatei=Object.assign({},s.mwstDatei||{},{art:'saldo'});saveSettings(s);o.saldo=gewinnJahr(J).j.ag;s.mwstDatei.art='eff';saveSettings(s);
      /* Beleg gebucht: zählt danach nur noch als Buchung */
      await bilSetup('Tresor-Wort1!','Tresor-Wort1!',null);await bilCacheSync();o.vor=agEreignisse('2000-01-01','2100-01-01').filter(e=>/Lieferant AG/.test(e.t)).map(e=>e.art+' '+e.c);
      o.alle=agEreignisse('2000-01-01',ktrIsoPlus(h,400)).length;o.txt=[...document.querySelectorAll('.agz')].length;return o}""")
    soll(z['m31'] == ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31', '2027-06-30'] and z['schalt'] == ['2027-11-30', '2028-02-29', '2028-05-30', '2028-08-30'] and z['jahr'][1] == '2025-02-28' and z['jahr'][4] == '2028-02-29' and z['halb'] == ['2026-08-31', '2027-02-28', '2027-08-31'], 'Wiederkehrend: Monatsende bleibt Monatsende, auch im Februar und im Schaltjahr %s' % z['jahr'])
    soll(len(z['ende']) == 3 and z['ein'] == 0, 'Letztmals am: danach keine Fälligkeit mehr'); soll(z['pr0'] == [54050, 21620, 0], 'Was kommt: Fälliges zählt, Überfälliges steht als unsicher daneben %s' % z['pr0'])
    soll('wofür' in z['leer'] and z['sicht'] == [False, True], 'Erfassen: Pflichtfeld gemeldet; bei Wiederholung erscheint «Letztmals am», «Bezahlt am» nicht')
    soll(z['p30'] == [54050, 120050 + 10810 + 5000 + 32430, 5000, 54050 - 168290], '30 Tage: Miete einmal, Werkzeug, die überfällige und der offene Beleg %s' % z['p30']); soll(z['p60'][1] in (z['p30'][1] + 120050,), '60 Tage: die Miete zweimal %s' % z['p60'])
    soll(z['konto'][0] == 100000 and z['konto'][1] == 100000 + z['p30'][3] and z['konto'][3] == 100000 - 10810 - 5000 and z['konto'][2] <= min(z['konto'][1], z['konto'][3]), 'Konto heute und am Ende, tiefster Stand dazwischen %s' % z['konto'])
    soll(z['bez'] == [True, True] and z['p30b'][1] == z['p30'][1] - 10810, 'Kästchen antippen: bezahlt mit heutigem Datum, fällt aus «Was kommt» %s' % z['p30b']); soll(z['summe'] and z['gew'][0] == round(z['kum'] * 100), 'Gewinn: der Umsatz ist derselbe wie bei den Quartalen %s' % (z['gew'] + [z['kum'], z['summe']]))
    soll(z['gew'][2] == z['gew'][0] - z['gew'][1] and z['saldo'] > z['gew'][1], 'Vorsteuer: effektiv ohne, beim Saldosteuersatz mit MWST %s %s' % (z['gew'][1], z['saldo'])); soll(z['vor'] == ['zettel 32430'], 'Der Beleg zählt genau einmal %s' % z['vor'])
    # Zwei Geräte haken offline verschiedene Fälligkeiten ab: beide bleiben
    weg = '/sync11.php'; SYNC.pop(weg, None); await g.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s)}", URL.replace('/app.html', weg)); d = await sichern(g); b = await aus_backup(neu, d, g.code); ab = lambda x: x.js("srvAbgleich(false)")
    for x in (g, b, g): await ab(x)
    M = "(t)=>{var a=recs('ausgabe').filter(x=>x.t==='Miete')[0];a.bez=Object.assign({},a.bez||{});a.bez[t]=todayISO();touch(a,{now:true})}"
    await g.js(M, '2027-01-10'); await b.pg.wait_for_timeout(40); await b.js(M, '2027-02-10')
    for x in (g, b, g, b): await ab(x)
    r = [await x.js("()=>Object.keys(recs('ausgabe').filter(x=>x.t==='Miete')[0].bez).sort()") for x in (g, b)]; soll(r[0] == r[1] == ['2027-01-10', '2027-02-10'], 'Zwei Geräte haken verschiedene Monate ab: beide bleiben %s' % r[0])

async def personal(neu):
    'Lohn und Personalangaben: doppelt verschlüsselt, richtig gerechnet, Ablage, Datenblatt, Kosten neben Umsatz; Mitarbeitende sehen nichts davon'
    g = await neu(); await g.firma_gruenden()
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),h=todayISO(),J=h.slice(0,4);var u=newRec('benutzer',{name:'Luca Testmann',role:'user'});touch(u,{now:true});
      perOeffnen(u.id);for(var i=0;i<40&&!document.querySelector('#scrim .kfach');i++)await w(150);o.ohne=[bilEntsperrt(),!!(bilKeyRec()||{}).adm,!/Schlüsselwort/.test((document.querySelector('#scrim')||{}).textContent||'')];closeDialog();
      perOeffnen(u.id);await w(200);o.fach=[...document.querySelectorAll('#scrim .kfach')].map(d=>d.dataset.kf).join();var f=document.querySelector('[data-per="geb"]');f.value='1990-04-12';f.dispatchEvent(new Event('change',{bubbles:true}));
      document.querySelector('[data-act="per-lohn"]').click();await w(100);document.querySelector('[data-act="per-lohn-ok"]').click();o.err=document.querySelector('#lwErr').textContent;document.querySelector('#lwAb').value='2026-03';document.querySelector('#lwB').value="6'200";document.querySelector('#lwZus').value='10';document.querySelector('[data-act="per-lohn-ok"]').click();await w(300);
      var p=perRec(u.id);o.da=[p.P.geb,p.L.length,p.L[0].betrag,p.L[0].zus,p.L[0].d13];
      /* Rechnen: Eintritt am 16. März, Lohnwechsel, 13. Monatslohn, Austritt am 15. September */
      perSichern(u.id,q=>{q.P.ein='2026-03-16';q.P.aus='2027-09-15';q.L[0].tag=25;q.L.push({id:newId(),ab:'2026-11',art:'monat',betrag:6600,tag:28,zus:10,d13:true})});p=perRec(u.id);function m(y){var x=lohnMonat(p,y);return [x.brutto,x.d13,x.ag,x.total]}
      o.m02=m('2026-02');o.m03=m('2026-03');o.m10=m('2026-10');o.m11=m('2026-11');o.a12=lohnAuszahlung(p,'2026-12');o.s13=[3,4,5,6,7,8,9,10,11,12].reduce((s,i)=>s+lohnMonat(p,'2026-'+pad2(i)).d13,0);o.m0927=m('2027-09');o.a0927=lohnAuszahlung(p,'2027-09');o.m1027=m('2027-10');
      o.tag=lohnEreignisse('2026-10-01','2026-11-30').map(e=>e.d);o.summe=[2026].map(j=>{var a=0,b=0;for(var i=1;i<=12;i++){a+=lohnMonat(p,j+'-'+pad2(i)).total;b+=lohnAuszahlung(p,j+'-'+pad2(i))}return Math.abs(a-b)})[0];
      /* Stundenlohn */ var st={uid:u.id,P:{},L:[{ab:'2026-01',art:'stunde',betrag:30,fer:8.33,fei:3,zus:0}]},alt=lohnStunden;window.lohnStunden=function(){return 100};o.std=lohnMonat(st,'2026-05').brutto;window.lohnStunden=alt;
      /* Ablage */ await perDateiNeu(new File([new Uint8Array(2000).fill(65)],'Vertrag Luca.pdf',{type:'application/pdf'}));await w(200);p=perRec(u.id);o.datei=[p.D.length,p.D[0]&&p.D[0].titel];var s=Store.cases.get(p.D[0].id),x=await bilOpenObj(s);o.inhalt=b64ToBytes(x.data).length;
      await fiRuhe();o.roh=[...Store.cases.values()].filter(r=>r.kind==='personal'||r.kind==='perdatei').map(r=>JSON.stringify(r)).join(' ');o.klar=/6200|1990|Testmann|Vertrag/.test(o.roh);o.arten=[...Store.cases.values()].filter(r=>r.kind==='personal'||r.kind==='perdatei').every(r=>!!r.sealed);o.roh=o.roh.length>200;
      /* Datenblatt */ perSichern('__firma',q=>{q.P.bur='A1'});var b=await perDatenblatt(u.id),d=await PDFLib.PDFDocument.load(b);o.pdf=[d.getPageCount(),b.length>3000];
      /* Notfallkontakt beim Benutzer, ohne Schlüssel */ userDialog(u);await w(200);var n=document.querySelector('[data-nux="n"]');n.value='Eva';n.dispatchEvent(new Event('change',{bubbles:true}));o.notf=(rec(u.id).notf||{}).n;o.zeile=!!document.querySelector('#scrim [data-act="per-auf"]');closeDialog();
      /* Verschlossen: Löhne fehlen, und die Seite sagt es */ var J1=gewinnJahr(2026).j.lohn;bilKeyClick('bil-lock');await w(200);o.zu=[J1>0,gewinnJahr(2026).j.lohn,lohnGesperrt()];S.stack=[];S.view='home';S.tab='admin';S.admDir=null;S.admSub='auswertung';render();await w(300);o.satz=/verschlossen/.test((document.querySelector('#agGewinn')||{}).textContent||'');
      perOeffnen(u.id);await w(150);document.querySelector('#bilP').value='falsch';document.querySelector('[data-act="bil-pw-go"]').click();await w(2500);o.falsch=[bilEntsperrt(),(document.querySelector('#bilLErr')||{}).textContent];document.querySelector('#bilP').value=PW;document.querySelector('[data-act="bil-pw-go"]').click();for(var i=0;i<60&&!document.querySelector('[data-kf="per-lohn"]');i++)await w(150);o.auf=[bilEntsperrt(),!!document.querySelector('[data-kf="per-lohn"]')];closeDialog();return o}""".replace('=PW;', '=%s;' % json.dumps(PASSWORT)))
    soll(z['ohne'] == [True, True, True], 'Der Admin ist angemeldet: Löhne öffnen ohne eigenes Schlüsselwort, der Schlüssel entsteht von selbst %s' % z['ohne']); soll('per-abz' in z['fach'] and z['fach'].replace('per-abz,', '') == 'per-lohn,per-person,per-anst,per-ende,per-dat,per-firma', 'Ein Fenster mit Fächern: Lohn, Abzüge, Person, Anstellung, Austritt, Ablage, Firma'); soll('Betrag' in z['err'] and z['da'] == ['1990-04-12', 1, 6200, 10, True], 'Angaben und Lohn gespeichert %s' % z['da'])
    soll(z['m02'] == [0, 0, 0, 0] and z['m03'][0] == 320000 and z['m10'] == [620000, 51667, 67167, 738834] and z['m11'][0] == 660000, 'Lohn: Eintritt mitten im Monat nach Tagen, neuer Lohn ab November %s %s' % (z['m03'], z['m10']))
    soll(abs(z['a12'] - round(660000 * 1.1 + z['s13'] * 1.1)) <= 12 and z['summe'] <= 12, '13. Monatslohn: im Dezember ausbezahlt, übers Jahr gleich viel wie die monatlichen Anteile %s' % z['a12']); soll(z['m0927'][0] == 330000 and z['m1027'][0] == 0 and z['a0927'] > 330000 * 1.1, 'Austritt am 15.: halber Monat, der Rest des 13. kommt dann, danach nichts mehr')
    soll(z['tag'] == ['2026-10-25', '2026-11-28'], 'Zahltag je Lohn %s' % z['tag']); soll(z['std'] == round(300000 * 1.1133), 'Stundenlohn mit Ferien- und Feiertagszuschlag %s' % z['std'])
    soll(z['datei'] == [1, 'Vertrag Luca'] and z['inhalt'] == 2000, 'Ablage: PDF abgelegt und unverändert zu öffnen'); soll(z['roh'] and z['arten'] and not z['klar'], 'Im Speicher steht nichts davon lesbar'); soll(z['pdf'][0] == 1 and z['pdf'][1], 'Datenblatt als PDF auf einer Seite %s' % z['pdf'])
    soll(z['notf'] == 'Eva' and z['zeile'], 'Notfallkontakt beim Benutzer, dazu die Zeile «Lohn und Personalangaben»'); soll(z['zu'] == [True, 0, True] and z['satz'], 'Verschlossen: Die Seite sagt, dass die Löhne fehlen'); soll(z['falsch'][0] is False and z['falsch'][1] and z['auf'] == [True, True], 'Von Hand gesperrt: Ein falsches Passwort öffnet nichts, das richtige schon %s' % z['falsch'])
    # Umsatz geteilt nach Stunden; Kosten daneben, nichts verrechnet
    k = await g.js(r"""()=>{var u=recs('benutzer').filter(x=>x.name==='Luca Testmann')[0],ad=Auth.user.id,k=newRec('kunde',{nachname:'Geteilt',ort:'Bern'}),a=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:'reparatur',status:'offen',docs:[]}),e=neuerEinsatz(a,'SR',null,'laufend'),t=Date.now()-5*36e5;e.zeit.segs=[{start:t,stop:t+3*36e5,uid:u.id},{start:t,stop:t+36e5,uid:ad}];touch(e,{now:true});var r=ensureRechnung(a);r.positionen=[{id:newId(),text:'x',menge:1,preis:400,mw:'inkl'}];a.status='abgeschlossen';a.closedAt=Date.now();touch(a,{now:true});
      var h=todayISO(),U=perUmsatz(h.slice(0,8)+'01',h.slice(0,8)+'31'),s=awUmsatz(a);S.stack=[];S.view='home';S.tab='admin';S.admDir='ma';S.admSub='personen';render();var c=document.querySelector('#perKosten');return {l:U[u.id]&&r2(U[u.id].um),a:U[ad]&&r2(U[ad].um),s:s,t:c?c.textContent:''}}""")
    soll(abs(k['l'] - k['s'] * 0.75) < 0.01 and abs(k['a'] - k['s'] * 0.25) < 0.01, 'Zwei Personen an einem Auftrag: Der Umsatz teilt sich nach Stunden %s' % [k['l'], k['a'], k['s']]); soll('Lohn mit Beiträgen' in k['t'] and 'nichts wird verrechnet' in k['t'], 'Kosten und Umsatz stehen nebeneinander')
    # Mitarbeiter: kein Weg dorthin
    m = await g.js(r"""()=>{var u=recs('benutzer').filter(x=>x.name==='Luca Testmann')[0],A=Auth.user;Auth.user={id:u.id,name:u.name,role:'user'};try{var h=typeof agAlle==='function'&&S?1:0;S.stack=[];S.view='home';S.tab='admin';S.admSub='ausgaben';try{render()}catch(e){}var t=(document.querySelector('.main')||{}).textContent||'';perOeffnen;var b=document.createElement('button');b.dataset.act='per-auf';b.dataset.id=u.id;document.body.appendChild(b);b.click();var d=!!document.querySelector('#scrim');b.dataset.act='ag-neu';b.click();var d2=!!document.querySelector('#scrim');b.remove();return [/Ausgabe erfassen|Umsatz netto/.test(t),d,d2]}finally{Auth.user=A;S.tab='dash';render()}}""")
    soll(m == [False, False, False], 'Mitarbeitende kommen weder zu Löhnen noch zu Ausgaben %s' % m)

async def mehrere_firmen(neu):
    'Mehrere Firmen auf einem Gerät: jede hat ihren eigenen Speicher, keine kommt der anderen in die Quere (Prüfsummen von aussen gelesen)'
    # Der Speicher wird an der App vorbei gelesen: ein leerer Rahmen hat eigene, unveränderte Zugänge
    ROH = r"""async vor=>{const f=document.createElement('iframe');document.body.appendChild(f);await new Promise(r=>setTimeout(r,30));const w=f.contentWindow,L=w.localStorage,o={ls:{},db:{}},h=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
      const mein=n=>vor?n.startsWith(vor):!/^f[2-5]:/.test(n);for(let i=0;i<L.length;i++){const k=L.key(i);if(k!=='davidsapp.firmen'&&mein(k)&&/(servicemappe|davidsapp)\./.test(k))o.ls[k]=await h(L.getItem(k))}
      for(const d of await w.indexedDB.databases()){if(!mein(d.name)||/servicemappe-update$/.test(d.name))continue;const db=await new Promise((j,n)=>{const q=w.indexedDB.open(d.name);q.onsuccess=()=>j(q.result);q.onerror=()=>n(q.error)});o.db[d.name]={};
        for(const s of db.objectStoreNames){const t=db.transaction(s).objectStore(s),g=q=>new Promise((j,n)=>{q.onsuccess=()=>j(q.result);q.onerror=()=>n(q.error)});const K=await g(t.getAllKeys()),V=await g(db.transaction(s).objectStore(s).getAll());o.db[d.name][s]=[K.length,await h(JSON.stringify([K,V],(k,v)=>v instanceof ArrayBuffer?[...new Uint8Array(v)].join():v))]}db.close()}
      f.remove();return JSON.stringify(o)}"""
    def ordner(o, f):
        L = {}
        for n in (('zweitkopie', 'zweitkopie/dat') if f == 1 else ('zweitkopie/f%d' % f, 'zweitkopie/f%ddat' % f)):
            p = os.path.join(o, n)
            for x in (sorted(os.listdir(p)) if os.path.isdir(p) else []):
                if os.path.isfile(os.path.join(p, x)): L[n + '/' + x] = hashlib.sha256(open(os.path.join(p, x), 'rb').read()).hexdigest()[:16]
        return L
    def anders(x, y):   # was sich geändert hat; der Messenger hat je Person eine eigene Datenbank mit einmaliger Kennung, neue Personen zählen nicht als Änderung
        x, y = json.loads(x), json.loads(y); return [k for k in set(x['ls']) | set(y['ls']) if x['ls'].get(k) != y['ls'].get(k)] + [k for k in set(x['db']) | set(y['db']) if x['db'].get(k) != y['db'].get(k) and not (k not in x['db'] and k.startswith('funkbox-'))]
    async def fertig(g): await g.warte("typeof KOP!=='undefined'&&KOP.stand==='an'&&!KOP.warte.length&&!Local.offen.size&&(!DAT.an||[...DAT.da.values()].every(m=>m.o))", 60); await g.pg.wait_for_timeout(900)
    async def zu(g, i):
        async with g.pg.expect_navigation(timeout=60000): await g.js("i=>{firmaOeffnen(i)}", i)
        await g.pg.wait_for_selector('#lgName, #pw, [data-act="oeff-neu-team"]', timeout=90000)
    async def dazu(g, name):
        async with g.pg.expect_navigation(timeout=60000): await g.js("n=>{firmaAnlegen(n)}", name)
        await g.pg.wait_for_selector('[data-act="oeff-neu-team"]', timeout=90000)
    DATEN = r"""async n=>{var s=settings();s.firma=n;s.iban='CH9300762011623852957';saveSettings(s);var k=newRec('kunde',{vorname:'Kundin',nachname:'von '+n,ort:'Bern'}),a=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:'reparatur',status:'offen',docs:[]}),e=neuerEinsatz(a,'SF',null,'laufend');e.rows=[{bezeichnung:'Kabel '+n,menge:'1',preis:'10',mw:'inkl'}];touch(e,{now:true});ensureRechnung(a);touch(a,{now:true});await fiRuhe();return a.nr}"""
    g = await neu(ordner=True); await g.firma_gruenden(); soll(await g.js("()=>!FIRMA.an&&FIRMA.lesen()===null&&Object.getOwnPropertyDescriptor(Storage.prototype,'getItem').value.toString().includes('native')&&indexedDB.open.toString().includes('native')&&!document.querySelector('.fi-lock')"), 'Mit einer Firma bleibt die Trennung ganz aus, nichts ändert sich'); s = await g.js(FOTOS, 3); await g.js(DATEN, 'Alpha AG'); await fertig(g); aO = ordner(g.ordnerApp, 1); aN = await g.js("recs('auftrag').length")
    await g.js("()=>{navTo('einst')}"); await g.pg.wait_for_timeout(300); soll(not await g.js("!!document.querySelector('#fiKarte')"), 'Einstellungen: nichts von anderen Firmen'); await g.js("()=>{admSeite('fa','firmen')}"); await g.pg.wait_for_timeout(500); soll(await g.js("()=>{var k=document.querySelector('#fiKarte');return !!k&&/Alpha AG/.test(k.textContent)&&!!k.querySelector('[data-act=\"fi-neu\"]')}"), 'Admin › Firma › Firmen auf diesem Gerät: die offene Firma und «Weitere Firma»')
    await dazu(g, 'Beta GmbH'); soll(await g.js("()=>FIRMA.n===2&&FIRMA.an&&Store.cases.size===0&&lsGet('davidsapp.uilang')==='de'"), 'Neue Firma: Die App startet leer, in derselben Sprache'); a0 = await g.js(ROH, ''); aO = ordner(g.ordnerApp, 1)
    soll(await g.js("()=>{var k=document.querySelector('.fi-lock');return !!k&&/Beta GmbH/.test(k.textContent)&&k.querySelectorAll('[data-act=\"fi-auf\"]').length===2}"), 'Anmeldeseite: Die Firma ist wählbar')
    # In Beta alles tun, was Speicher anfasst: gründen, Daten, Fotos, Backup, Kopie, Zurücksetzen, nochmals gründen
    await g.firma_gruenden(); soll(await g.js("settings().firma") == 'Beta GmbH', 'Der Name der neuen Firma steht schon in ihren Einstellungen'); await g.js(FOTOS, 2); await g.js(DATEN, 'Beta GmbH'); await fertig(g); d = await sichern(g); soll(any(n.startswith('Backup_F2-') for n in g.dateien), 'Das Backup der zweiten Firma heisst anders: %s' % [n for n in g.dateien][-1:]); soll(len(ordner(g.ordnerApp, 2)) >= 4, 'Zweite Kopie der Firma Beta in ihrem eigenen Ordner')
    soll(not anders(a0, await g.js(ROH, '')) and ordner(g.ordnerApp, 1) == aO, 'In Beta gearbeitet: Alpha ist Bit für Bit unverändert (Gerätespeicher, Datenbanken, Ordner) %s' % anders(a0, await g.js(ROH, '')))
    soll(await g.js("()=>Object.keys(localStorage).length>3&&Object.keys(localStorage).every(k=>!/^f\\d:/.test(k)&&k!=='davidsapp.firmen')&&'servicemappe.devId' in localStorage&&!('gibt.es.nicht' in localStorage)&&localStorage.length===Object.keys(localStorage).length"), 'Auch beim Aufzählen sieht die App nur die eigenen Kennungen')
    await g.js("()=>DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])"); await g.pg.wait_for_timeout(900); await g.js("()=>{Object.keys(localStorage).forEach(k=>localStorage.removeItem(k));localStorage.clear()}"); soll(not anders(a0, await g.js(ROH, '')) and ordner(g.ordnerApp, 1) == aO, 'Beta zurückgesetzt und ihren Speicher geleert: Alpha unverändert')
    await g.pg.reload(); await g.pg.wait_for_selector('#sprOk, [data-act="oeff-neu-team"]', timeout=60000)
    if await g.pg.locator('#sprOk').count(): await g.pg.click('[data-spr="de"]'); await g.pg.click('#sprOk'); await g.pg.wait_for_selector('[data-act="oeff-neu-team"]', timeout=60000)
    await g.firma_gruenden(); await g.js(DATEN, 'Beta GmbH'); await fertig(g); bN = await g.js("recs('auftrag').length"); bU = await g.js("'funkbox-'+Auth.user.id")
    await zu(g, 1); b0 = await g.js(ROH, 'f2:'); bO = ordner(g.ordnerApp, 2); await g.anmelden(); soll(await g.js("()=>[recs('auftrag').length,settings().firma]") == [aN, 'Alpha AG'] and await g.js(FOTOSUMME) == s, 'Zurück bei Alpha: alles da, auch die Fotos')
    soll(await g.js("()=>{navTo('dash');var k=document.querySelector('.fi-kopf');return k&&k.textContent}") == 'Alpha AG', 'Die Leiste zeigt, welche Firma offen ist'); await g.js(DATEN, 'Alpha AG'); await fertig(g); soll(await g.js(ROH, 'f2:') == b0 and ordner(g.ordnerApp, 2) == bO, 'In Alpha gearbeitet: Beta ist Bit für Bit unverändert')
    # Fünf Firmen, die sechste geht nicht
    for n in ('Gamma', 'Delta', 'Epsilon'): await dazu(g, n)
    soll(await g.js("()=>[FIRMA.n,FIRMA.lesen().L.map(x=>x.i).join()]") == [5, '1,2,3,4,5'], 'Fünf Firmen nebeneinander'); await g.firma_gruenden(); await g.js("n=>{firmaAnlegen(n)}", 'Zeta'); await g.pg.wait_for_timeout(500); soll(await g.js("()=>FIRMA.lesen().L.length") == 5, 'Die sechste lehnt die App ab')
    # Entfernen: nur diese eine Firma
    await g.js("()=>firmaEntfernen(2)"); r = json.loads(await g.js(ROH, 'f2:')); soll(r == {'ls': {}, 'db': {}} and not ordner(g.ordnerApp, 2) and bU not in json.loads(await g.js(ROH, ''))['db'], 'Beta entfernt: kein Rest im Gerätespeicher, in den Datenbanken und im Ordner'); a1 = await g.js("()=>FIRMA.lesen().L.map(x=>x.i).join()"); soll(a1 == '1,3,4,5', 'Die andern bleiben in der Liste: %s' % a1)
    await zu(g, 1); await g.anmelden(); soll(await g.js("recs('auftrag').length") == aN + 1 and await g.js(FOTOSUMME) == s, 'Alpha ist danach vollständig')
    # Der ganze Gerätespeicher geht verloren: Alle Firmen kommen aus dem Ordner zurück
    await dazu(g, 'Beta GmbH'); await g.firma_gruenden(); await g.js(DATEN, 'Beta GmbH'); await fertig(g); await zu(g, 1); await g.anmelden(); await g.js("()=>{KOP.stand='neu';KOP.neuPlanen(10)}"); await g.pg.wait_for_timeout(500); await fertig(g)
    await g.js("""async()=>{const f=document.createElement('iframe');document.body.appendChild(f);const w=f.contentWindow;for(const d of await w.indexedDB.databases())w.indexedDB.deleteDatabase(d.name);w.localStorage.clear()}"""); await g.pg.reload(); await g.pg.wait_for_selector('#pw', timeout=90000); await g.anmelden()
    soll(await g.js("()=>[recs('auftrag').length,(FIRMA.lesen()||{L:[]}).L.length]") == [aN + 1, 5], 'Ganzer Gerätespeicher weg: Alpha und die Liste der Firmen sind zurück'); await zu(g, 2); await g.anmelden(); soll(await g.js("()=>[recs('auftrag').length,settings().firma]") == [bN, 'Beta GmbH'], '… und Beta auch'); await g.aus()
    # Ein Gerät, das die Speicher nicht trennen kann: nie in die falsche Firma schreiben
    h = await neu(); await h.firma_gruenden(); await h.js("()=>{localStorage.setItem('davidsapp.firmen',JSON.stringify({akt:2,L:[{i:1,n:'Alpha'},{i:2,n:'Beta'}]}))}"); await h.ctx.add_init_script("(()=>{var l=window.localStorage;Object.defineProperty(window,'localStorage',{configurable:false,get:()=>l})})()"); await h.pg.reload(); await h.anmelden()
    soll(await h.js("()=>FIRMA.fehler&&FIRMA.n===1&&!document.querySelector('#fiKarte')&&Object.keys(localStorage).every(k=>!/^f2:/.test(k))"), 'Kann ein Gerät nicht trennen, bleibt es bei der ersten Firma und schreibt nichts Fremdes')

FREIE = r"""()=>{function sicht(e){if(!e.isConnected||e.style.display==='none')return false;var d=e.closest('details:not([open])');return !!(e.offsetParent||d)}
  return {frei:[...document.querySelectorAll('.seg')].filter(s=>!s.closest('.ddbody')&&sicht(s)).map(s=>{var b=s.querySelector('button');return (b&&b.dataset.act||'-')+'['+[...s.children].map(c=>c.textContent.trim().slice(0,14)).slice(0,3).join('|')+']'}),
    ohne:[...document.querySelectorAll('.awz')].filter(d=>{var l=d.querySelector(':scope>summary>.lab');return !l||!l.textContent.trim()}).length,n:document.querySelectorAll('.awz').length}}"""
ROHFELD = r"""()=>{var o={};document.querySelectorAll('input,select,textarea,button').forEach(function(e){if(/hidden|file|checkbox|radio|range|color/.test(e.type)||e.closest('.ddm'))return;var c=getComputedStyle(e),w=e.tagName==='BUTTON'?c.backgroundColor==='rgb(239, 239, 239)'||c.borderTopStyle==='outset':c.borderTopStyle==='inset'||((parseFloat(c.borderTopWidth)||0)>0&&(parseFloat(c.borderTopLeftRadius)||0)<6);
 if(w)o[(e.tagName+' '+(e.id||e.dataset.act||Object.keys(e.dataset).join('/')||'')+' in .'+(e.parentElement.className||'')).toLowerCase()]=1});return Object.keys(o)}"""

async def auswahl(neu):
    'Auswahl: überall eine Zeile in einer Schachtel (Wort links, Wert rechts), nie frei stehende Knöpfe; jede Admin-Seite sagt, wo man ist'
    g = await neu(390); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); frei, ohne, zahl, titel, roh = {}, [], 0, {}, {}
    async def nimm(ort):
        nonlocal zahl
        await g.pg.wait_for_timeout(60); r = await g.js(FREIE); zahl += r['n']
        for x in r['frei']: frei.setdefault(x, ort)
        if r['ohne']: ohne.append(ort)
        for x in await g.js(ROHFELD): roh.setdefault(x, ort)
    for t in ('dash', 'kal', 'alle', 'kunden', 'mail', 'spesen', 'zeit', 'katalog', 'einst', 'mehr'): await g.js("t=>{try{closeDialog()}catch(e){}S.stack=[];navTo(t)}", t); await nimm(t)
    for v in ('eu', 'pend', 'pak'): await g.js("v=>{navTo('alle');S.aview=v;renderHomeBody()}", v); await nimm('alle/' + v)
    for d in ('fa', 'ma', 'auf', 'kun', 'rw', 'fin', 'dat', None):
        zu = "d=>{S.stack=[];S.view='home';S.tab='admin';S.admDir=d;S.admSub=null;render()}"; await g.js(zu, d); await nimm('admin/%s' % d)
        for i in range(await g.js("document.querySelectorAll('.main [data-act=\"adm-tile\"]:not(.mld)').length")):
            await g.js(zu, d); W = await g.js("i=>{var b=document.querySelectorAll('.main [data-act=\"adm-tile\"]:not(.mld)')[i],h=b.querySelector('b,h3,strong')||b;var s=h.textContent.trim();b.click();return s}", i); await nimm('admin/%s/%s' % (d, W))
            T = await g.js("()=>{closeDialog();var b=document.querySelector('#app .topbar .title b');return b?b.textContent.trim():''}"); titel[W] = T
    I = await g.js("()=>{var o={};recs('auftrag').forEach(a=>{var t=auftragArt(a);if(!o[t])o[t]=a.id});return o}")
    for a, i in I.items():
        for s in ('ueb', 'termine', 'arbeit', 'docs', 'rech', 'verlauf', 'best', 'vk'): await g.js("([i,s])=>{S.stack=[];go('auftrag',{id:i,asec:s})}", [i, s]); await nimm('auftrag/%s/%s' % (a, s))
    for typ in ('SR', 'IA', 'WR'):
        L = await g.js("t=>{var a=recs('auftrag').filter(x=>x.kundeId)[0],e=neuerEinsatz(a,t,null,'laufend');go('einsatz',{eid:e.id});return visibleSections(e).map(s=>s.id)}", typ)
        for s in L: await g.js("s=>{S.section=s;renderEinsatz()}", s); await nimm('einsatz/%s/%s' % (typ, s))
    F = {'neu': "newDialog()", 'kunde': "(NF={kind:'kunde-only'},nfKunde())", 'telefon': "(NF={kind:'telefon',kundeId:recs('kunde')[0].id},nfDetails())", 'SR': "(NF={kind:'SR',kundeId:recs('kunde')[0].id},nfDetails())", 'laden': "(NF={kind:'laden',kundeId:recs('kunde')[0].id},nfDetails())", 'benutzer': "userDialog(null)", 'kontakt': "kontaktDialog()", 'spese': "speseDialog(null)", 'mail': "kmCompose({})"}
    for n, js in F.items(): await g.js("()=>{try{closeDialog()}catch(e){}S.stack=[];navTo('dash')}"); await g.js("()=>{" + js + "}"); await nimm('Fenster ' + n)
    await g.js("()=>{closeDialog();var s=settings();s.branchen=['auto'];saveSettings(s);S.stack=[];S.view='home';S.tab='admin';S.admDir=null;S.admSub='sgcfg';render()}"); await nimm('admin/sgcfg Garage'); n = await g.js("document.querySelectorAll('.kdz input').length"); await g.js("()=>{var s=settings();s.branchen=['multimedia'];saveSettings(s)}")
    soll(n >= 5 and not roh, 'Kein Feld und kein Knopf sieht aus wie vom Browser statt von der App (%d Felder der Garage dabei) %s' % (n, dict(list(roh.items())[:5]) if roh else ''))
    soll(zahl > 60 and not frei, 'Keine frei stehende Knopfreihe auf 60 Seiten und Fenstern (%d Zeilen gezählt) %s' % (zahl, dict(list(frei.items())[:5]) if frei else '')); soll(not ohne, 'Jede Zeile hat links ein Wort %s' % ohne[:5]); T = {k: v for k, v in titel.items() if (not v or v[:8] != k[:8]) and k not in ('E-Mail-Einstellungen', 'Öffnen')}; soll(len(titel) > 20 and not T, 'Admin: Jede der %d Seiten trägt oben den Namen der Kachel, die man angetippt hat %s' % (len(titel), T))
    z = await g.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o={};closeDialog();S.stack=[];navTo('alle');await w(150);var L=[...document.querySelectorAll('.awz')].filter(d=>d.offsetParent&&!d.classList.contains('awz-m')&&d.querySelectorAll('.ddbody .seg button').length>1&&!/mult/.test(d.className)),d=L[0],k=d.dataset.k;
      o.zu=!d.open;d.querySelector('summary').click();await w(60);o.auf=document.querySelector('.awz[data-k="'+k+'"]').open;d=document.querySelector('.awz[data-k="'+k+'"]');var B=[...d.querySelectorAll('.ddbody .seg button')],b=B.filter(x=>x.getAttribute('aria-pressed')!=='true')[0],t=b.textContent.trim();b.click();await w(250);
      d=document.querySelector('.awz[data-k="'+k+'"]');o.wert=d?d.querySelector(':scope>summary>.ddsum').textContent.replace(/\s+/g,' ').trim():'';o.t=t;o.wieder=d?!d.open:null;return o}""")
    soll(z['zu'] and z['auf'] and z['wert'] and z['wert'][:6] == z['t'][:6] and z['wieder'], 'Antippen öffnet die Zeile, die Wahl steht danach rechts, und die Zeile ist wieder zu %s' % z)

async def fensterlage(neu):
    'Fenster: nach einer Wahl bleibt die Stelle, ein geöffnetes Fach am unteren Rand wird sichtbar, die Knöpfe unten sind immer zu sehen; nach dem Passwort geht es beim Lohn weiter'
    g = await neu(390); await g.firma_gruenden()
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),D=()=>document.querySelector('#scrim .dialog'),B='<div style="height:1800px"></div><details class="ddgrp kfach" id="xf"><summary><span class="lab">Fach</span></summary><div class="ddbody"><div style="height:300px">Inhalt</div></div></details><div style="height:900px"></div><div class="foot"><button class="btn">Fertig</button></div>';
      openDialog('<h2>Probe</h2>'+B);D().scrollTop=700;openDialog('<h2>Probe</h2>'+B);o.gleich=D().scrollTop;openDialog('<h2>Anderes</h2>'+B);o.anders=D().scrollTop;
      var x=document.querySelector('#xf');D().scrollTop=x.offsetTop-D().clientHeight+140;await w(50);x.querySelector('summary').click();await w(900);var r=x.getBoundingClientRect(),f=D().querySelector('.foot').getBoundingClientRect();o.fach=[Math.round(r.bottom),Math.round(f.top),x.open];
      openDialog('<div id="abrDlg"><h2>Huelle</h2><div style="height:1500px"></div><div class="foot"><button class="btn">Fertig</button></div></div>');await w(50);o.fuss=[Math.round(D().querySelector('.foot').getBoundingClientRect().bottom),innerHeight];closeDialog();
      var P=wheel('Rad',[{items:[0,1,2,3].map(i=>({v:i,l:i+' h'})),value:0}]);await w(80);document.querySelector('.wheel div[data-i="2"]').click();await w(200);document.querySelector('#wOk').click();o.rad=await P;closeDialog();
      var u=newRec('benutzer',{name:'Luca Testmann',role:'user'});touch(u,{now:true});perOeffnen(u.id);for(var i=0;i<40&&!bilEntsperrt();i++)await w(150);closeDialog();await bilKeyClick('bil-lock');await w(200);perOeffnen(u.id);await w(200);o.frage=!!document.querySelector('#scrim #bilP');document.querySelector('#bilP').value=PW;document.querySelector('[data-act="bil-pw-go"]').click();
      for(var i=0;i<80&&!/Personalangaben/.test((D()||{}).textContent||'');i++)await w(250);o.lohn=(D()||{innerText:''}).innerText.replace(/\s+/g,' ').slice(0,60);return o}""".replace('=PW;', '=%s;' % json.dumps(PASSWORT)))
    soll(z['gleich'] == 700 and z['anders'] == 0, 'Dasselbe Fenster neu gezeichnet bleibt an der Stelle, ein anderes beginnt oben %s' % [z['gleich'], z['anders']]); soll(z['fach'][2] and z['fach'][0] <= z['fach'][1] + 2, 'Ein Fach am unteren Rand rückt hinauf, bis man alles sieht %s' % z['fach'])
    soll(z['rad'] == [2], 'Zeit-Rad: ein Tippen auf den Wert wählt ihn %s' % z['rad'])
    soll(z['fuss'][0] <= z['fuss'][1] + 1, 'Die Knöpfe bleiben auch in Fenstern mit einer Hülle sichtbar %s' % z['fuss']); soll(z['frage'] and 'Luca Testmann' in z['lohn'], 'Passwort eingegeben: Es geht beim Lohn dieser Person weiter %s' % [z['frage'], z['lohn']])

async def kontakte_neu(neu):
    'Kunden, Lieferanten und Partner: mehrere E-Mail-Adressen (auch von zwei Geräten), Nummern nach eigenem Muster, Verschieben ohne Verlust, Wartungsvertrag nur beim Admin'
    a = await neu(); await a.firma_gruenden(); weg = '/sync1.php'; SYNC.pop(weg, None)
    z = await a.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),ev=(e,t)=>e.dispatchEvent(new Event(t,{bubbles:true}));settings();var s=settings();s.bedarf={wartung:true};saveSettings(s);
      var k=newRec('kunde',{nachname:'Adressreich',vorname:'Ada',email:'eins@example.com',mobil:'079 000 00 01',strasse:'Testweg 1',plz:'3000',ort:'Bern'});kTelSync(k);touch(k,{now:true});window.KID=k.id;go('kunde',{id:k.id});await w(200);
      window.mxNeu=async function(adr,wort){document.querySelector('[data-act="mx-neu"][data-pfx="kd"]').click();await w(40);var L=[...document.querySelectorAll('.mxz')],z=L[L.length-1],id=z.dataset.mxid,i=z.querySelector('[data-mx="a"]'),s=z.querySelector('[data-mx="w"]');i.value=adr;ev(i,'input');if(!wort)return;var fest=[...s.options].some(x=>x.value===wort);s.value=fest?wort:'*';ev(s,'change');await w(40);if(!fest){i=document.querySelector('[data-mxid="'+id+'"] input[data-mx="w"]');i.value=wort;ev(i,'input');ev(i,'change')}};
      o.alt=mailsVon(rec(k.id)).map(m=>m.a);o.leer=[document.querySelector('[data-kd="email"]').closest('.fld').querySelector('.lab').textContent,document.querySelectorAll('.mxz').length];await mxNeu('zwei@example.com','Rechnungen');await mxNeu('drei@example.com','Hauswart');await w(60);o.drei=mailsVon(rec(k.id)).map(m=>m.a+'|'+m.w);o.titel=document.querySelector('[data-kd="email"]').closest('.fld').querySelector('.lab').textContent;o.wahl=[mxAnA(rec(k.id),'rechnung'),mxAnA(rec(k.id),'bestellung'),mxAnA({email:'x@example.com',mails:[{id:'1',a:'y@example.com',w:'Buchhaltung'}]},'rechnung')];document.querySelector('[data-act="mx-haupt"]').click();await w(60);k=rec(k.id);o.haupt=[k.email,mailsVon(k).length,mailsVon(k).map(m=>m.a).sort().join()];
      /* eine E-Mail von der weiteren Adresse findet den Kunden, eine vom Lieferanten den Lieferanten */
      var c=newRec('kontakt',{firma:'Grosshandel Test',rolle:'Lieferant',email:'info@gross.example',mails:[{id:'m1',a:'bestellung@gross.example',w:'Bestellungen'}]});touch(c,{now:true});
      ['drei@example.com','bestellung@gross.example','fremd@example.org'].forEach((x,i)=>newRec('mailin',{id:'mk'+i,konto:'k1',inh:'team',von:{n:'x',a:x},an:[],betreff:'Hallo',text:'Hallo',datum:Date.now(),am:Date.now(),anh:[]}));MZ.done={};mzAuto();o.post=[rec('mk0').kundeId===k.id,rec('mk1').kontaktId===c.id,!rec('mk2').kundeId&&!rec('mk2').kontaktId];
      /* Nummern: eigenes Muster, führende Nullen, nie doppelt */ s=settings();s.knrStart='K-0007';saveSettings(s);o.nr=[naechsteKundenNr()];newRec('kunde',{nachname:'N1',kundenNr:'K-0009'});newRec('kunde',{nachname:'N2',kundenNr:'X-9999'});o.nr.push(naechsteKundenNr());newRec('kunde',{nachname:'N3',kundenNr:'K-9999'});o.nr.push(naechsteKundenNr());return o}""")
    soll(z['alt'] == ['eins@example.com'] and z['drei'] == ['eins@example.com|', 'zwei@example.com|Rechnungen', 'drei@example.com|Hauswart'], 'Alte Einträge mit einer Adresse gehen weiter, zwei weitere kommen dazu, eine davon mit eigenem Stichwort %s' % z['drei'])
    soll(z['leer'] == ['E-Mail', 0] and z['titel'] == 'Haupt-E-Mail' and z['wahl'] == ['zwei@example.com', 'eins@example.com', 'y@example.com'], 'Eine Adresse heisst «E-Mail», ab zwei «Haupt-E-Mail», nie ein leeres zweites Feld; Rechnungen gehen an die Adresse dafür, auch mit dem alten Stichwort «Buchhaltung» %s' % [z['leer'], z['titel'], z['wahl']])
    soll(z['haupt'] == ['zwei@example.com', 3, 'drei@example.com,eins@example.com,zwei@example.com'], 'Hauptadresse tauschen: keine geht verloren %s' % z['haupt']); soll(z['post'] == [True, True, True], 'E-Mail von einer weiteren Adresse findet Kunde und Lieferant, eine fremde niemanden %s' % z['post']); soll(z['nr'] == ['K-0007', 'K-0010', 'K-10000'], 'Nächste Kunden-Nr. nach eigenem Muster %s' % z['nr'])
    # zwei Geräte ergänzen gleichzeitig je eine Adresse
    await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s)}", URL.replace('/app.html', weg)); d = await sichern(a); b = await aus_backup(neu, d, a.code); ab = lambda g: g.js("srvAbgleich(false)"); kid = await a.js("KID")
    for g in (a, b, a): await ab(g)
    for g, x in ((a, 'a4@example.com'), (b, 'b5@example.com')): await g.js("([i,x])=>{var k=rec(i);k.mails=(k.mails||[]).concat([{id:newId(),a:x,w:''}]);touch(k,{now:true})}", [kid, x])
    for g in (a, b, a, b): await ab(g)
    z = [await g.js("i=>mailsVon(rec(i)).map(m=>m.a).sort().join()", kid) for g in (a, b)]; soll(z[0] == z[1] and 'a4@' in z[0] and 'b5@' in z[0] and z[0].count('@') == 5, 'Zwei Geräte ergänzen gleichzeitig: beide Adressen bleiben %s' % z)
    # Endkunde wird Lieferant: alles zieht mit
    z = await a.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),k=newRec('kunde',{firma:'Holz Muster AG',nachname:'Holz',mobil:'079 555 00 00',email:'h@example.com',mails:[{id:'q1',a:'b@example.com',w:'Buchhaltung'}],strasse:'Sägeweg 3',plz:'8000',ort:'Zürich',notiz:'Rampe hinten'});touch(k,{now:true});var n=kontakte().length;kZuLief(k);await w(150);[...document.querySelectorAll('#scrim button')].filter(b=>/^Verschieben$/.test(b.textContent.trim()))[0].click();await w(300);
      var c=kontakte().filter(x=>x.firma==='Holz Muster AG')[0];closeDialog();S.stack=[];navTo('kunden');await w(100);document.querySelector('[data-act="k-art"][data-v="lief"]').click();await w(200);var t=document.querySelector('.main').innerText;document.querySelector('[data-act="k-art"][data-v="kunde"]').click();await w(150);var t2=document.querySelector('.main').innerText;
      return [!rec(k.id),kontakte().length-n,c&&c.rolle,c&&mailsVon(c).map(m=>m.a).join(),c&&/555/.test(c.tel||''),c&&/Sägeweg 3/.test(ktAddr(c)),/Holz Muster/.test(t),/Holz Muster/.test(t2)]}""")
    soll(z == [True, 1, 'Lieferant', 'h@example.com,b@example.com', True, True, True, False], 'Zu den Lieferanten verschoben: Name, Adresse, Telefon und beide E-Mail-Adressen ziehen mit %s' % z)
    # Wartungsvertrag: Admin ja, Mitarbeiter nur eine Notiz
    z = await a.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o={},A=Auth.user,u=newRec('benutzer',{name:'Luca Testmann',role:'user'});touch(u,{now:true});go('kunde',{id:KID});await w(200);var such=()=>[...document.querySelectorAll('.main [data-act]')].map(b=>b.dataset.act).filter(x=>/^wv-|vertrag/.test(x)).join();o.admin=such();
      Auth.user={id:u.id,name:u.name,role:'user'};try{render();await w(200);o.ma=such();o.text=/Wartungsvertrag/.test(document.querySelector('.main').innerText)}finally{Auth.user=A;render()}return o}""")
    soll(z['admin'] and z['admin'] != z['ma'] and not re.search(r'neu|edit|save', z['ma']), 'Wartungsvertrag erfassen und ändern: nur beim Admin %s' % z)

async def branchen(neu):
    'Branchen: über 50 Berufe mit eigenen Vorlagen in jeder Sprache; Multimedia bleibt, wie es war; die Garage fragt nach dem Fahrzeug, auch im PDF; wer keine Servicegänge ausführt, kann keinen starten'
    g = await neu(); await g.firma_gruenden()
    z = await g.js(r"""()=>{var o={},S0=APP_LANGS.map(x=>x[0]).filter(l=>l!=='de');o.n=BR242.length;o.leer=BR242.filter(b=>b[0]!=='andere'&&b[0]!=='multimedia'&&((BEF_PRESET[b[0]]||[]).length<3||(ARB_PRESET[b[0]]||[]).length<3)).map(b=>b[0]);o.doppelt=BR242.filter(b=>new Set(BEF_PRESET[b[0]]).size!==BEF_PRESET[b[0]].length||new Set(ARB_PRESET[b[0]]).size!==ARB_PRESET[b[0]].length).map(b=>b[0]);
      var T=[];BR242.forEach(b=>T=T.concat([b[1]],BEF_PRESET[b[0]],ARB_PRESET[b[0]]));T=[...new Set(T)];o.t=T.length;o.fehlt={};S0.forEach(l=>{var f=T.filter(t=>{var r=uiText(t,l);return r==null||r===t&&t.indexOf(': ')>0&&l!=='nl'&&l!=='af'&&l!=='nb'&&l!=='sv'});if(f.length)o.fehlt[l]=[f.length,f[0]]});return o}""")
    soll(z['n'] > 50 and not z['leer'] and not z['doppelt'], '%d Berufe, jeder mit eigenen Vorlagen für Befund und Arbeiten, keine doppelt %s %s' % (z['n'], z['leer'][:4], z['doppelt'][:4])); soll(not z['fehlt'], '%d Vorlagen und Namen in 31 Sprachen %s' % (z['t'], dict(list(z['fehlt'].items())[:4])))
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),k=newRec('kunde',{nachname:'Wagen',mobil:'079 000 00 02',strasse:'Weg 1',plz:'3000',ort:'Bern'});function sr(){var a=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:'reparatur',status:'offen',docs:[]});return neuerEinsatz(a,'SR',null,'laufend')}
      var e0=sr();o.ohne=[!!sgProfil(e0),visibleSections(e0).map(s=>s.id).join()];var s=settings();s.branchen=['multimedia'];saveSettings(s);o.st=arbSt().br.join();var e1=sr();o.mm=[!!sgProfil(e1),visibleSections(e1).map(s=>s.id).join()];
      s=settings();s.branchen=['auto'];saveSettings(s);var e=sr(),p=sgProfil(e);window.EID=e.id;o.auto=[p&&p.f,visibleSections(e).map(s=>s.id).join()];go('einsatz',{eid:e.id});o.T={};for(var x of visibleSections(e)){S.section=x.id;renderEinsatz();await w(40);o.T[x.id]=(document.querySelector('#app')||document.body).innerText.replace(/\s+/g,' ')}
      o.alt=visibleSections(e1).map(s=>s.id).join();return o}""")
    soll(z['ohne'][0] is False and z['mm'][0] is False and z['ohne'][1] == z['mm'][1] == z['alt'], 'Ohne Angabe und mit Multimedia: Der Servicegang hat dieselben Schritte wie bisher %s' % z['mm'][1])
    alles = ' '.join(z['T'].values()); soll(z['auto'][0] == 'fahrzeug' and re.search(r'Kennzeichen|Kontrollschild|Nummernschild', alles) and 'Chassisnummer' in alles and 'Kilometerstand' in alles, 'Garage: Der Servicegang fragt nach Kennzeichen, Chassisnummer und Kilometerstand %s' % z['auto']); soll('Multiroom' not in alles and 'EN 50' not in alles, 'Garage: nichts von Multiroom und keine Sicherheitsprüfung nach EN')
    await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js(r"""async()=>{var e=rec(EID),p=sgProfil(e);p.L.forEach((x,i)=>{e.f[x.k]=x.t==='datum'?'2020-05-04':/ilometer/.test(x.l)?'84200':x.l==='Chassisnummer'?'TESTVIN0000000001':'Wert'+i});e.f.bestand_text='Bremsbeläge: abgenutzt';e.f.arbeiten='Bremsbeläge: ersetzt';touch(e,{now:true});await Local.flushAll();var d=makeDoc(auftragOf(e),'servicerapport',e),T=await pdfText(await docBytes(d));return {n:T.length,t:T.join(' '),titel:d.title}}""")
    soll('TESTVIN0000000001' in z['t'].replace(' ', '') and 'abgenutzt' in z['t'] and 'ersetzt' in z['t'] and 'Multiroom' not in z['t'] and z['n'] == 1, 'Garage: Der Rapport als PDF zeigt auf einer Seite Fahrzeug, Befund und Arbeiten, nichts von Multiroom %s' % [z['n'], z['titel'], z['t'][:300]])
    z = await g.js(r"""async()=>{var o={},e=rec(EID),a=auftragOf(e),k=kundeOf(a),n=t=>String(t).replace(/\\s+/g,'').toLowerCase();k.sprache='fr';touch(k,{now:true});e.ohneSig={at:Date.now()};e.status='erledigt';e.zeit.segs=[{start:Date.now()-36e5,stop:Date.now()-18e5}];e.zeit.ansatz=120;touch(e,{now:true,keepStatus:true});
      a.status='abgeschlossen';a.closedAt=Date.now();a.abr={art:'rechnung',gewaehlt:true,kvEnt:'nein'};ensureRechnung(a);touch(a,{now:true});setDocLg('fr');var soll=n(uiText('Bremsbeläge: ersetzt','fr')),R=n((await pdfText(await docBytes(makeDoc(a,'servicerapport',e)))).join(' ')),B=n((await pdfText(await docBytes(makeDoc(a,'rechnung',null,{stufe:0,noMask:true})))).join(' '));
      o.soll=soll;o.rapport=R.indexOf(soll)>=0;o.rechnung=B.indexOf(soll)>=0;o.deutsch=/ersetzt|vermerkt|unterschrift/.test(R+B);setDocLg('de');k.sprache='de';touch(k,{now:true});return o}""")
    soll(z['rapport'] and z['rechnung'] and not z['deutsch'], 'Kunde auf Französisch: Arbeiten aus den Vorlagen stehen auf Rapport und Rechnung in seiner Sprache %s' % z)
    z = await g.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o={},A=Auth.user,u=newRec('benutzer',{name:'Bea Büro',role:'user'});u.bereiche=['buero'];touch(u,{now:true});var t=newRec('benutzer',{name:'Toni Technik',role:'user'});t.bereiche=['service'];touch(t,{now:true});
      function probe(x){Auth.user={id:x.id,name:x.name,role:'user'};try{var a=rec(rec(EID).auftragId),e=neuerEinsatz(a,'SR',null,'laufend'),n=(e.zeit.segs||[]).length,m=recs('einsatz').length;startTimer(e);var lauf=(e.zeit.segs||[]).length>n;var b=document.createElement('button');b.dataset.act='nf-kind';b.dataset.k='SR';document.body.appendChild(b);b.click();b.remove();var neu=!!document.querySelector('#scrim');closeDialog();
        newDialog();var t=(document.querySelector('#scrim [data-act="nf-sg"]')||{textContent:''}).textContent;closeDialog();return [sgDarf(),lauf,neu,/planen/.test(t)]}finally{Auth.user=A}}o.b=probe(u);o.t=probe(t);o.a=sgDarf();return o}""")
    soll(z['b'] == [False, False, False, True] and z['t'][:3] == [True, True, True] and z['a'], 'Wer nur Büroarbeit macht, kann Servicegänge planen, aber keinen starten; Techniker und Admin schon %s' % z)
    # Was die Firma braucht: ausblenden, nie löschen
    z = await g.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o={},v=newRec('vertrag',{kundeId:recs('kunde')[0].id,titel:'Wartung',intervall:12,naechste:'2027-06-01',preis:200});touch(v,{now:true});function da(){S.stack=[];navTo('admin');S.admDir='auf';S.admSub=null;render();return /Wartungsvertr/.test(document.querySelector('.main').innerText)}
      var s=settings();s.bedarf={wartung:true};saveSettings(s);await w(80);o.an=da();s=settings();s.bedarf={wartung:false};saveSettings(s);await w(80);o.aus=da();o.daten=!!rec(v.id);S.stack=[];S.view='home';S.tab='admin';S.admDir='fa';S.admSub='bedarf';render();await w(200);o.zahl=(document.querySelector('#bedarfKarte')||{innerText:''}).innerText.replace(/\s+/g,' ');s=settings();s.bedarf={wartung:true};saveSettings(s);await w(80);o.wieder=da();return o}""")
    soll(z['an'] and not z['aus'] and z['daten'] and z['wieder'], 'Wartungsverträge ausgeschaltet: nicht mehr sichtbar, aber noch da; eingeschaltet kommen sie zurück %s' % {k: v for k, v in z.items() if k != 'zahl'}); soll('Ausgeblendet, bleibt gespeichert' in z['zahl'], 'Die Seite sagt, was ausgeblendet und noch gespeichert ist')

async def branchenweg(neu):
    'Firma ohne Geräte, hier eine Garage: Suche nach «Garage», kurzes Formular mit Fahrzeug, Reihenfolge in der Werkstatt, Fahrzeug auf der Rechnung, kein falscher Hinweis auf ein Gerät'
    g = await neu(); await g.firma_gruenden(); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms));brDialog([],'firma');await w(80);var i=document.querySelector('#brQ');function such(q){i.value=q;i.dispatchEvent(new Event('input',{bubbles:true}));return [].filter.call(document.querySelectorAll('.brl button'),b=>!b.hidden).map(b=>b.dataset.v)}
      o.garage=such('Garage');o.elektriker=such('elektriker');o.pool=such('Pool');o.sanitar=such('sanitar');o.car=such('car');o.nichts=such('qwxyz');o.alle=such('').length;closeDialog();return o}""")
    soll('auto' in z['garage'] and 'elektriker' in z['elektriker'] and 'pool' in z['pool'] and 'sanitaer' in z['sanitar'] and 'auto' in z['car'] and z['nichts'] == ['andere'] and z['alle'] > 50, 'Branche suchen mit Alltagswörtern: Garage, Elektriker, Pool; ohne Treffer bleibt «Etwas anderes» %s' % z)
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),s=settings();s.branchen=['auto'];s.bedarf={werkstatt:true,laden:false,bestell:false,katalog:false,wartung:false,pend:true};s.iban='CH9300762011623852957';saveSettings(s);
      var k=newRec('kunde',{anrede:'Herr',vorname:'Peter',nachname:'Wagen',mobil:'079 000 00 02',strasse:'Weg 1',plz:'3000',ort:'Bern'});touch(k,{now:true});
      function auf(typ){var a=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:typ==='WR'?'werkstatt':'reparatur',status:'offen',docs:[],abr:{art:'rechnung',gewaehlt:true,kvEnt:'nein'}});touch(a,{now:true});return neuerEinsatz(a,typ,null,'laufend')}
      var e=auf('WR');o.wr=visibleSections(e).map(x=>x.id);Object.assign(e.f,{obj_marke:'VW',obj_modell:'Golf',obj_kz:'ZH 123 456',obj_km:'84200',arbeiten:'Bremsbeläge ersetzt'});e.zeit.segs=[{start:Date.now()-36e5,stop:Date.now()-18e5}];e.zeit.ansatz=120;
      go('einsatz',{eid:e.id});o.T='';for(var x of visibleSections(e)){S.section=x.id;renderEinsatz();await w(40);o.T+=' '+document.querySelector('#content').innerText;document.querySelectorAll('#content [placeholder]').forEach(q=>o.T+=' '+q.placeholder)}
      e.status='erledigt';touch(e,{now:true,keepStatus:true});var a=auftragOf(e);a.status='abgeschlossen';a.closedAt=Date.now();ensureRechnung(a);touch(a,{now:true});o.betreff=briefDaten(a,a.rechnung,totals(a.rechnung),settings()).betreff;o.offen=offenePunkte(a).join(' | ');
      o.re=(await pdfText(await docBytes(makeDoc(a,'rechnung',null,{stufe:0,noMask:true})))).join(' ').replace(/\s+/g,' ');S.stack=[];go('auftrag',{id:a.id,asec:'ueb'});await w(250);o.tabs=[].map.call(document.querySelectorAll('.subtabs [data-act="asec"]'),b=>b.dataset.v);o.dazu=(document.querySelector('.dazu')||{textContent:''}).textContent.replace(/\s+/g,' ');
      S.stack=[];go('kunde',{id:k.id});await w(250);o.kunde=(document.querySelector('#kObjCard')||{textContent:''}).textContent.replace(/\s+/g,' ');
      var f=auf('SF');S.stack=[];go('einsatz',{eid:f.id});await w(300);var c=document.querySelector('[data-krf="obj"]');o.felder=c?[].map.call(c.querySelectorAll('input'),x=>x.dataset.k):[];if(c)c.querySelector('[data-act="obj-alt"]').click();await w(250);o.nach=[f.f.obj_marke,f.f.obj_kz,f.f.obj_km||''];
      /* Kurz → Ausführlich → Kurz: Arbeiten, Bemerkung und Fahrzeug gehen mit, der Befund kommt auf den kurzen Rapport */
      function modus(v){var b=document.querySelector('[data-act="kr-modus"][data-v="'+v+'"]');if(b)b.click();return !!b}Object.assign(f.f,{sa_a1:'Öl gewechselt',sa_a1_x:true,sa_a2:'Licht prüfen',sa_a2_x:false,sa_besp_text:'Bitte Reifen beobachten'});touch(f);renderSection(true);await w(150);
      o.t1=[modus('0')];await w(300);o.t1=o.t1.concat([f.type,f.f.arbeiten,f.f.bemerkungen,visibleSections(f).map(x=>x.id).join()]);f.f.arbeiten+='\nProbefahrt gemacht';f.f.bestand_text='Batterie: schwach';touch(f);renderEinsatz();await w(200);o.t2=[modus('1')];await w(300);o.t2=o.t2.concat([f.type,saZeilen(f).a.map(x=>x.t+(x.x?'+':'-')).join(' | '),f.f.sa_besp_text,f.f.obj_kz]);
      o.sf=(await pdfText(await docBytes(makeDoc(auftragOf(f),'servicerapport',f)))).join(' ').replace(/\s+/g,' ');S.stack=[];navTo('dash');newDialog();await w(60);o.laden=(document.querySelector('#scrim [data-nfg="auftrag"]')||{innerText:''}).innerText.replace(/\s+/g,' ');closeDialog();sgWahlDialog();await w(60);o.wahl=document.querySelector('#scrim .sgwahl').innerText.replace(/\s+/g,' ');closeDialog();return o}""")
    n = z['wr'].index; soll(n('auftrag') < n('objekt') < n('leistung') < n('bestand') < n('material') < n('arbeiten') < n('rueckgabe') < n('unterschrift'), 'Werkstatt: annehmen, Fahrzeug, Anliegen, Befund, Material, Arbeiten, Rückgabe, Unterschrift %s' % z['wr'])
    soll(not re.search('Fernbedienung|Multiroom|Lautsprecher|Gerätekatalog|Das Gerät|Paket', z['T']), 'Kein Schritt der Garage redet von Geräten, Fernbedienung oder Paketen %s' % re.findall('.{20}(?:Fernbedienung|Multiroom|Lautsprecher|Gerätekatalog|Das Gerät|Paket).{10}', z['T'])[:3])
    soll('VW Golf, ZH 123 456' in z['betreff'] and 'Fahrzeug: VW Golf, ZH 123 456' in z['re'] and 'Gerät' not in z['offen'], 'Rechnung: Fahrzeug im Betreff und auf dem Blatt, kein Hinweis auf eine fehlende Gerätebezeichnung %s' % [z['betreff'], z['offen'], z['re'][:260]])
    soll('vorb' not in z['tabs'] and not re.search('Paket|Testgerät|Geräte', z['dazu']) and 'VW Golf, ZH 123 456' in z['kunde'], 'Auftrag ohne Reiter «Geräte»; beim Kunden steht das Fahrzeug %s' % [z['tabs'], z['dazu'], z['kunde']])
    soll('obj_kz' in z['felder'] and z['nach'] == ['VW', 'ZH 123 456', ''], 'Kurzes Formular: Felder des Fahrzeugs, schon erfasstes mit einem Tippen, Kilometerstand jedes Mal neu %s' % [z['felder'], z['nach']]); soll(z['t1'][:4] == [True, 'SR', 'Öl gewechselt', 'Bitte Reifen beobachten\nNoch offen: Licht prüfen'] and 'objekt' in z['t1'][4] and z['t2'][:3] == [True, 'SF', 'Öl gewechselt+ | Licht prüfen- | Probefahrt gemacht+'] and z['t2'][3:] == ['Bitte Reifen beobachten', 'ZH 123 456'], 'Kurz und ausführlich: beim Wechsel geht alles mit, hin und zurück %s' % [z['t1'], z['t2']]); soll('ZH 123 456' in z['sf'] and 'FAHRZEUG' in z['sf'].upper().replace(' ', '') and 'schwach' in z['sf'], 'Der kurze Rapport zeigt das Fahrzeug %s' % z['sf'][:200])
    soll('Verkauf' not in z['laden'] and 'Werkstattreparatur' in z['laden'] and 'Gerät' not in z['laden'] and 'Fehlersuche' not in z['wahl'] and 'Fahrzeug' in z['wahl'] and 'Installation' not in z['wahl'], '«Neu erfassen» und «Servicegang» in den Worten der Garage %s' % [z['laden'], z['wahl']])

async def aufwand_gruppen(neu):
    'Aufwand: Hauptarbeitsaufgaben und Zusätzliche Arbeiten bis zur Rechnung; alte Einträge stehen richtig, kein Betrag ändert sich'
    g = await neu(); await g.firma_gruenden()
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),k=newRec('kunde',{nachname:'Aufwand',mobil:'079 000 00 03',strasse:'Weg 1',plz:'3000',ort:'Bern'});
      function bau(alt){var t0,a=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:'reparatur',status:'offen',docs:[]}),e=neuerEinsatz(a,'SR',null,'laufend');t0=Date.now()-(alt?4:8)*36e5;e.zeit.segs=[{start:t0,stop:t0+90*6e4,uid:Auth.user.id}];e.status='erledigt';if(alt)e.zeit.art='nachtraeglich';touch(e,{now:true});a.arbeiten=[{id:'z1',t:'Gerät vorbereitet',min:45,datum:todayISO(),wer:Auth.user.name}];if(alt)a.arbeiten[0].art='vorgaengig';touch(a,{now:true});return a}
      var A=[bau(false),bau(true)];for(var i=0;i<2;i++){S.stack=[];go('auftrag',{id:A[i].id,asec:'arbeit'});await w(250);o['s'+i]=[].map.call(document.querySelectorAll('.main .card'),x=>x.textContent).join(' ').replace(/\s+/g,' ')}
      o.re=A.map(x=>{var a=rec(x.id),re=ensureRechnung(a);touch(a,{now:true});return [r2(totals(re).total),(re.positionen||[]).length,(re.positionen||[]).map(p=>p.text).join(' / ')]});return o}""")
    for i in (0, 1):
        t = z['s%d' % i]; h = t.find('Hauptarbeitsaufgaben'); u = t.find('Gesamt', h); d = t.find('Zusätzliche Arbeiten', u); k = t.find('Servicegang %d' % (i + 1), u); soll(0 <= h < t.find('Zusätzliche Arbeiten', h) < u < k < d and 'Gerät vorbereitet' in t[d:] and 'Servicegang %d' % (i + 1) not in t[d:], '%s: Oben die Summen beider Gruppen und das Total, darunter der Servicegang als Kachel und das von Hand Erfasste unter «Zusätzliche Arbeiten»' % ('Neuer Auftrag' if not i else 'Alter Eintrag mit «Vorarbeit» und «Nacharbeit»') ); soll('Nacharbeit' not in t and 'Vorarbeit' not in t, 'Die alten Wörter kommen nicht mehr vor')
    soll(z['re'][0][0] == z['re'][1][0] > 0 and z['re'][0][1] == z['re'][1][1], 'Dieselbe Arbeit gibt dieselbe Rechnung, ob alt oder neu erfasst %s' % z['re']); soll(not re.search('Vorarbeit|Nacharbeit', z['re'][0][2] + z['re'][1][2]), 'Auf der Rechnung steht nirgends «Vorarbeit» oder «Nacharbeit» %s' % z['re'][1][2])

async def wegweiser(neu):
    'E-Mail ohne Server: «Ohne Anmeldung schreiben» steht hervorgehoben zuoberst, die Anmeldung ist ein Dropdown; Einstellungen für E-Mail stehen nicht bei den Kunden'
    g = await neu(); await g.firma_gruenden()
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms));navTo('mail');await w(300);var m=document.querySelector('.main'),t=m.innerText.replace(/\s+/g,' ');o.vorn=t.indexOf('Ohne Anmeldung schreiben');o.an=t.indexOf('E-Mail-Konto anmelden');var d=[...m.querySelectorAll('details')].filter(x=>/E-Mail-Konto anmelden/.test(x.querySelector('summary').textContent))[0];o.zu=!!d&&!d.open;if(d){d.querySelector('summary').click();await w(100);d=document.querySelector('#yxFach');o.felder=!!d&&d.open&&d.innerText.length>60}
      o.wo={};for(var x of ['fa','kun','dat','auf','ma','rw','fin']){S.stack=[];S.view='home';S.tab='admin';S.admDir=x;S.admSub=null;render();await w(60);o.wo[x]=/E-Mail-Einstellungen|E-Mail einrichten|E-Mail-Konten/.test(document.querySelector('.main').innerText)}return o}""")
    soll(0 <= z['vorn'] < z['an'] and z['zu'] and z['felder'], 'Ohne Server: zuerst «Ohne Anmeldung schreiben», dann die Anmeldung als Dropdown %s' % {k: v for k, v in z.items() if k != 'wo'}); soll(z['wo']['kun'] is False and sum(z['wo'].values()) == 1, 'Die Einstellungen für E-Mail stehen an genau einem Ort, nicht bei den Kunden %s' % z['wo'])

async def einrichten(neu):
    'Neue Firma: Was von einer Einstellung abhängt, ist gesperrt, bis sie steht; ein Tipp führt hin und danach dorthin zurück; keine Branche als Vorgabe, Texte gehören genau einer Branche'
    g = await neu(); await g.firma_gruenden(offen=False)
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms));o.fehlt=Object.keys(EZ).filter(k=>EZ[k].fehlt()).sort().join();o.leer=[saVorschlaege().length,arbListe().length,vorlagen('befund_service').length,vorlagen('arbeiten_werkstatt').length,vorlagen('befund_werkstatt').length,vorlagen('kv').length];o.mm=brMulti();
      navTo('dash');await w(80);o.heute=/Multimedia|Multiroom|TV\b/.test(document.querySelector('.main').innerText);newDialog();await w(80);o.zu=[].map.call(document.querySelectorAll('#scrim .gesp'),b=>b.dataset.act+(b.dataset.k?':'+b.dataset.k:'')+' '+b.querySelector('.gesp-t').textContent.replace(/\s+/g,' '));o.offen=!document.querySelector('#scrim [data-act="nf-auftrag"].gesp');return o}""")
    soll(z['fehlt'] == 'branche,firma,preise,zeit' and z['leer'] == [0] * 6 and not z['mm'] and not z['heute'], 'Neue Firma: nichts vorgegeben, keine Texte von Multimedia %s' % [z['fehlt'], z['leer'], z['mm']])
    t = ' | '.join(z['zu']); soll(re.search('nf-rechnung zuerst: Firma, Preise', t) and re.search('nf-sg zuerst: Branche, Firma, Preise', t) and z['offen'], 'Beim Plus steht am gesperrten Knopf, was zuerst kommt; Auftrag und Kunde sind frei %s' % z['zu'])
    # Rechnung: Firma, dann Preise, dann von selbst weiter zur Rechnung
    await g.tippe('#scrim [data-act="nf-rechnung"]'); t = await g.text(); soll('Zuerst einrichten' in t and 'Firma eintragen' in t and 'Preise' in t and 'Branche' not in t, 'Tippen auf «Rechnung»: Die App sagt, was es dafür braucht')
    await g.tippe('#scrim .foot [data-act="ez-auf"]'); await g.js("()=>{Object.assign(FD,{firma:'Muster Garage',strasse:'Testweg',nr:'1',plz:'8400',ort:'Winterthur',mw:true,satz:'8.1'});firmaDialog()}"); await g.tippe('#scrim [data-act="fd-ok"]'); await g.pg.wait_for_timeout(300)
    t = await g.text(); soll('Zuerst einrichten' in t and 'erledigt' in t, 'Nach der Firma kommt die nächste offene Angabe'); await g.tippe('#scrim .foot [data-act="ez-auf"]'); await g.pg.fill('#pdA', '130'); await g.tippe('#scrim [data-act="er-preise"]'); await g.pg.wait_for_timeout(400)
    soll(await g.js("!!document.querySelector('#scrim [data-nk=\"nachname\"],#scrim [data-act=\"nf-alt\"],#scrim #nfSuch,#scrim [data-act=\"nf-neu\"]')||/Rechnung/.test((document.querySelector('#scrim h2')||{textContent:''}).textContent)"), 'Danach geht es von selbst mit der Rechnung weiter: %s' % (await g.text())[:80]); await g.js("closeDialog()")
    # Servicegang: nur noch die Branche fehlt
    await g.js("newDialog()"); await g.tippe('#scrim [data-act="nf-sg"]'); soll('Branche wählen' in await g.text(), 'Servicegang: Es fehlt nur noch die Branche'); await g.tippe('#scrim .foot [data-act="ez-auf"]'); await g.js("()=>{document.querySelector('#scrim [data-act=\"br-w\"][data-v=\"auto\"]').click()}"); await g.tippe('#scrim [data-act="br-ok"]'); await g.pg.wait_for_timeout(400)
    z = await g.js("()=>({br:brFirma().join(),wahl:!!document.querySelector('#scrim .sgwahl,#scrim [data-act=\"nf-kind\"]'),t:(document.querySelector('#scrim h2')||{textContent:''}).textContent})"); soll(z['br'] == 'auto' and z['wahl'], 'Branche gewählt: weiter zum Servicegang %s' % z)
    # Texte: je Branche eigene, im Servicegang nur die seiner Branche
    z = await g.js(r"""async()=>{closeDialog();var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),W=txWoher(),nur=(L,b)=>L.length>2&&L.every(t=>(W[txKlein(t)]||{})[b]||/Kein Fehler feststellbar|Ersatzteile nicht/.test(t)),k=newRec('kunde',{nachname:'Beispiel'});touch(k,{now:true});function sg(){var a=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:'reparatur',status:'offen',docs:[]});touch(a,{now:true});var e=neuerEinsatz(a,'SR',null,'laufend');S.stack=[];go('einsatz',{eid:e.id});return e}
      var s=settings();s.branchen=['auto','maler'];saveSettings(s);var e1=sg();await w(60);o.auto=nur(vorlagen('befund_service'),'auto')&&nur(vorlagen('arbeiten_service'),'auto')&&nur(arbListe(),'auto');sgPf(e1,'maler');touch(e1);o.coif=nur(vorlagen('arbeiten_service'),'maler')&&!vorlagen('arbeiten_service').some(t=>(W[txKlein(t)]||{}).auto&&!(W[txKlein(t)]||{}).maler);
      S.stack=[];admSeite('fa','branche');await w(120);o.karten=[].map.call(document.querySelectorAll('[data-txbr]'),x=>x.dataset.txbr).join();return o}""")
    soll(z['auto'] and z['coif'], 'Servicegang der Garage: nur Texte der Garage; beim Maler nur die des Malers %s' % z); soll(z['karten'] == 'auto,maler', 'Admin › Firma › Branche und Texte: je Branche ein eigenes Kästchen %s' % z['karten'])
    await g.js("()=>{var c=document.querySelector('[data-txbr=\"auto\"]'),k=c&&(c.classList.contains('zu')?c:c.closest('.card.zu'));if(k)k.querySelector(':scope>h2').click()}"); await g.pg.wait_for_timeout(200); await g.tippe('[data-txbr="auto"] [data-act="tx-auf"][data-t="arbeiten"]'); await g.pg.fill('#txNeu', 'Scheibe poliert'); await g.pg.press('#txNeu', 'Enter'); await g.pg.wait_for_timeout(200); await g.tippe('#scrim [data-act="tx-weg"][data-i="1"]'); await g.pg.wait_for_timeout(250); await g.js("()=>{var j=document.querySelector('#wegJa');if(j)j.click()}"); await g.pg.wait_for_timeout(250); await g.tippe('#scrim [data-act="tx-zu"]')
    z = await g.js("()=>({a:txListe('auto','arbeiten')[0],n:txListe('auto','arbeiten').length,d:txDef('auto','arbeiten').length,c:txListe('maler','arbeiten').indexOf('Scheibe poliert'),cn:txListe('maler','arbeiten').length===txDef('maler','arbeiten').length})"); soll(z['a'] == 'Scheibe poliert' and z['n'] == z['d'] and z['c'] < 0 and z['cn'], 'Eigener Satz und gestrichener Satz gelten nur in der Branche, in der sie geändert wurden %s' % z)
    # Team in der neuen Firma: gesperrt mit Hinweis auf den Admin; in einer Firma, die schon arbeitet: frei, aber ohne fremde Texte
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),A=Auth.user,u=newRec('benutzer',{name:'Luca Testmann',role:'user'});touch(u,{now:true});window.zeDayKind=function(){return 'arbeit'};function tipp(x){var b=document.querySelector(x);if(!b)return 'fehlt '+x;b.click();var d=document.querySelector('#scrim .dialog');return d?d.innerText.replace(/\s+/g,' '):''}
      o.einr=!!settings().einrAb;Auth.user={id:u.id,name:u.name,role:'user'};try{S.stack=[];navTo('dash');await w(150);o.kommen=tipp('.k-punch [data-act="ze-punch"]');o.link=!!document.querySelector('#scrim [data-act="ez-auf"]');o.gest=!!(zeRec(u.id,curMonat())||{days:{}}).days[todayISO()];closeDialog();
        var s=settings();s.branchen=[];delete s.einrAb;saveSettings(s);S.stack=[];navTo('dash');await w(150);newDialog();await w(60);o.frei=!document.querySelector('#scrim .gesp');closeDialog();var a=recs('auftrag')[0],e=neuerEinsatz(a,'SR',null,'laufend');S.stack=[];go('einsatz',{eid:e.id});await w(80);o.neutral=[vorlagen('befund_service').length,arbListe().length,!!(e.pf&&e.pf.nl),visibleSections(e).some(x=>/multiroom|netz/i.test(x.id))]}finally{Auth.user=A;render()}
      newDialog();await w(60);o.admin=(document.querySelector('#scrim [data-act="nf-sg"] .gesp-t')||{textContent:''}).textContent;closeDialog();return o}""")
    soll(z['einr'] and 'Noch gesperrt' in z['kommen'] and 'Der Admin legt das zuerst fest' in z['kommen'] and 'Arbeitszeit' in z['kommen'] and not z['link'] and not z['gest'], 'Mitarbeitende: «Arbeit starten» sagt, dass der Admin zuerst die Arbeitszeit festlegt, und stempelt nicht %s' % z['kommen'][:120])
    soll(z['frei'] and z['neutral'] == [0, 0, True, False] and 'Branche' in z['admin'], 'Firma, die schon mit der App arbeitet: Das Team arbeitet ohne fremde Texte weiter, nur der Admin wird gefragt %s' % [z['frei'], z['neutral'], z['admin']])
    # Branche nachholen: angefangene Servicegänge bekommen sie gleich
    z = await g.js("()=>{brUebernehmen(['auto']);var e=recs('einsatz').filter(x=>x.status!=='erledigt').slice(-1)[0];return recs('einsatz').filter(x=>x.pf&&x.pf.nl).length}"); soll(z == 0, 'Branche nachgeholt: Angefangene Servicegänge übernehmen sie')

SCHALTER_SEITEN = r"""(K,A)=>{var P=['dash','mehr','kunden','alle','kal','einst','rech','belege','docs','zeit','spesen','mail','katalog'].map(t=>[t,()=>navTo(t)]);P.push(['kunde',()=>{S.stack=[];go('kunde',{id:K})}]);
  ['ueb','termine','vorb','bestell','rech','kv','arbeit','docs','verlauf'].forEach(x=>P.push(['auftrag/'+x,()=>{S.stack=[];go('auftrag',{id:A,asec:x})}]));P.push(['neu',()=>newDialog()],['laden',()=>ladenDialog()],['kneu',()=>{NF={kind:'kunde-only'};nfKunde()}],['nauftrag',()=>{NF={kind:'telefon',kundeId:K};nfKunde()}],['amenu',()=>{S.stack=[];go('auftrag',{id:A,asec:'ueb'});auftragMenu()}]);
  function adm(d,s){return ()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir=d;S.admSub=s;render()}}S.view='home';S.tab='admin';S.admDir=null;S.admSub=null;adminHTML();SU.T.forEach(x=>{if(!/^(bedarf|schulung|protokoll)$/.test(x.id))P.push(['admin/'+x.id,adm(x.dir||null,x.id)])});[null,'fa','ma','kun','auf','rw','fin','dat'].forEach(d=>P.push(['ordner/'+(d||'admin'),adm(d,null)]));return P}"""
SCHALTER_LESEN = r"""(R)=>{var W=document.querySelector('#scrim')||document.querySelector('#app')||document.body,L=[];document.querySelectorAll('#app details:not([open]),#scrim details:not([open])').forEach(d=>d.open=true);document.querySelectorAll('#app .falt.zu').forEach(c=>c.classList.remove('zu'));
  var tw=document.createTreeWalker(W,NodeFilter.SHOW_TEXT),n;while(n=tw.nextNode()){var t=n.nodeValue.replace(/\s+/g,' ').trim(),e=n.parentElement;if(!t||!R.test(t)||!e||e.closest('script,style,.mehraus,[hidden]')||!e.offsetParent&&e.tagName!=='OPTION')continue;var b=e.closest('[data-act]');L.push((b?b.dataset.act+(b.dataset.v?':'+b.dataset.v:'')+' ':'')+t.slice(0,80))}
  [].forEach.call(W.querySelectorAll('[placeholder],[aria-label],[title],[data-qh]'),x=>['placeholder','aria-label','title','data-qh'].forEach(q=>{var v=x.getAttribute(q);if(v&&R.test(v)&&x.offsetParent)L.push(q+' '+v.slice(0,80))}));return [...new Set(L)]}"""

async def schalter(neu):
    '«Das braucht die Firma»: Jeder Schalter wirkt überall, ausgeschaltet kommt der Bereich auf keiner Seite mehr vor, eingeschaltet ist alles wieder da; ohne Service, Montage und Werkstatt gibt es nirgends einen Servicegang'
    g = await neu(427); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele()
    await g.js("()=>{var s=settings();s.srvUrl='https://server.example/sync.php';s.srvToken='x'.repeat(30);s.srvAuto=false;saveSettings(s)}")   # Messenger, Shop und Webseite gibt es nur mit eigenem Server (David, 1.1.2027)
    z = await g.js(r"""async([seiten,lesen])=>{var o={n:BEDARF.length,weg:{},zurueck:{},reste:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),SE=eval(seiten),LE=eval(lesen);bedarfSetzen(b=>{BEDARF.forEach(x=>b[x[0]]=true)});
      var K=recs('kunde')[0].id,A=recs('auftrag').filter(x=>x.art==='reparatur')[0].id;recs('spese').forEach(x=>delRec(x));
      async function sicht(){var s={};s.menu=navList().map(x=>x[0]);navTo('mehr');s.mehr=[].map.call(document.querySelectorAll('.main .mrow'),x=>x.dataset.t||x.dataset.act);S.admDir=null;S.admSub=null;adminHTML();s.admin=SU.T.map(x=>x.id);newDialog();s.plus=[].filter.call(document.querySelectorAll('#scrim .tile'),x=>x.offsetParent).map(x=>x.dataset.act+(x.dataset.k||''));ladenDialog();s.laden=[].filter.call(document.querySelectorAll('#scrim .tile'),x=>x.offsetParent).map(x=>x.dataset.k||x.dataset.act);sgWahlDialog();s.sg=[].filter.call(document.querySelectorAll('#scrim .tile'),x=>x.offsetParent).map(x=>x.dataset.k||x.dataset.act);closeDialog();navTo('alle');s.listen=[].filter.call(document.querySelectorAll('[data-act="aview"]'),x=>x.offsetParent).map(x=>x.dataset.v);S.view='home';S.tab='admin';S.admDir=null;S.admSub='schnitt';render();s.schnitt=[].map.call(document.querySelectorAll('.shseite .card'),x=>x.id);S.admSub=null;return s}
      function weg(X,Y){var L=[];Object.keys(X).forEach(k=>X[k].forEach(v=>{if(Y[k].indexOf(v)<0)L.push(k+':'+v)}));return L}
      var R={laden:/Verkauf|verkauf/,bestell:/Bestell|bestell|\bPaket/,werkstatt:/Werkstatt/,montage:/Montage|Installation|installier(?!en$)/,wartung:/Wartungsvertr/,katalog:/Katalog/,eu:/Erste Übersicht/,pend:/Pendenz|Reklamation|Rückruf/,zeit:/Zeiterfassung|gestempelt|Überstunden/,spesen:/Spesen/,news:/Newsletter|Rundschreiben/,msg:/Briefanger|Messenger/,bil:/Bilanz|Buchhaltung(?!s)|Buchung|Kontenplan/,mail:/Posteingang|E-Mail-Konto|E-Mail-Einstell/,shop:/Webshop|Onlineshop|WooCommerce|Shopify|Kontaktformular|Online-Termin/,belege:/Belege? (fotograf|erfass)|Belegliste/},
        OK=/Neue Version|Neue Versionen|aus Excel, Outlook, bexio|Kassen-, Buchhaltungs|^Reparatur \(Werkstatt\)$/,A0=await sicht(),P=SE(K,A);
      for(var x of BEDARF){var k=x[0];bedarfSetzen(b=>{b[k]=false});o.weg[k]=weg(A0,await sicht());if(R[k])for(var p of P){if(p[0]===k||(k==='bestell'&&p[0]==='admin/schnitt')||(k==='shop'&&p[0]==='admin/umstieg')||BD_KACHEL[p[0].split('/')[1]||'']===k)continue;closeDialog();p[1]();var L=LE(R[k]).filter(t=>!OK.test(t)&&!/^open-|^\d\d\.\d\d\.|Wartung durchgeführt/.test(t)&&!/BSP-/.test(t));if(L.length){o.reste[k]=o.reste[k]||{};o.reste[k][p[0]]=L.slice(0,4)}await w(0)}
        closeDialog();bedarfSetzen(b=>{b[k]=true});var Z=weg(A0,await sicht());if(Z.length)o.zurueck[k]=Z}return o}""", [SCHALTER_SEITEN, SCHALTER_LESEN])
    erw = {'service': 'sg:SF', 'montage': 'sg:IA', 'wartung': 'admin:vertraege', 'werkstatt': 'laden:WR', 'laden': 'laden:verkauf', 'bestell': 'laden:bestellung', 'katalog': 'mehr:katalog', 'eu': 'listen:eu', 'pend': 'listen:pend', 'zeit': 'mehr:zeit', 'spesen': 'mehr:spesen', 'news': 'admin:newsletter', 'msg': 'mehr:msg', 'bil': 'admin:bilanz', 'docs': 'mehr:docs', 'mail': 'admin:mailcfg', 'belege': 'mehr:belege', 'shop': 'schnitt:shShop', 'kasse': 'mehr:kasse', 'geld': 'mehr:geld'}
    f = {k: z['weg'].get(k) for k, v in erw.items() if v not in z['weg'].get(k, [])}; soll(z['n'] == len(erw) + 1 and not f,   # «Teamleitung» steht im eigenen Bereich leitung247
         'Jeder der %d Schalter nimmt seinen Bereich weg %s' % (z['n'], f)); soll(not z['zurueck'], 'Eingeschaltet ist alles wieder da %s' % z['zurueck'])
    soll(not z['reste'], 'Ausgeschaltet: Der Bereich kommt auf keiner Seite mehr vor, auch nicht als Filter, Zeile oder Wort %s' % json.dumps(z['reste'], ensure_ascii=False)[:2500])
    # Ohne Servicegänge: jede Seite und jedes Fenster, als Admin und als Mitarbeiterin
    h = await neu(427); await h.firma_gruenden(); await h.js(FIRMA_DA); await h.js("()=>{" + PDFTEXT + "}")
    z = await h.js(r"""async([seiten,lesen])=>{var o={reste:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),SE=eval(seiten),LE=eval(lesen);window.print=function(){};window.open=function(){return null};var s=settings();s.branchen=[];s.firmaZeile='';saveSettings(s);
      var k=newRec('kunde',{anrede:'Frau',vorname:'Anna',nachname:'Beispiel',strasse:'Dorfstrasse 5',plz:'8400',ort:'Winterthur',mobil:'079 000 00 01'});touch(k,{now:true});var a=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:'reparatur',status:'offen',docs:[]});a.arbeiten=[{id:'z1',t:'Entwurf gezeichnet',min:90,datum:todayISO(),wer:'Petra',art:'nachtraeglich'}];touch(a,{now:true});var u=newRec('benutzer',{name:'Luca Testmann',role:'user'});touch(u,{now:true});
      bedarfSetzen(b=>{['service','montage','werkstatt','wartung'].forEach(x=>b[x]=false)});var R=/Servicegang|Servicegäng|Service-|Serviceeinsatz|Servicerapport|Techniker|Werkstatt|Installation|Montage|Rapport|Einsatz|Einsätze|Befund|Anfahrt|Reparatur|Multiroom|undefined|\bNaN\b|\[object /,OK=/Neue Version/,
        NIE=/lock|logout|abmeld|sperr|export|-x-|pdf|print|druck|reload|^fi-|sync|download|mic|cam|foto|datei|upload|tel:|share|teilen|install|lang|spr|backup|probe|delete|-del|weg$|lizenz|gh-|web|srv|ber-tog/i,ges={},A=Auth.user;o.seiten=0;o.fenster=0;
      for(var rolle of ['admin','user']){if(rolle==='user')Auth.user={id:u.id,name:u.name,role:'user'};try{for(var p of SE(k.id,a.id)){if(rolle==='user'&&/^(admin|ordner)/.test(p[0]))continue;closeDialog();p[1]();await w(10);o.seiten++;var L=LE(R).filter(t=>!OK.test(t));if(L.length)o.reste[rolle+' '+p[0]]=L.slice(0,5);
          var B=[...new Set([].filter.call(document.querySelectorAll('#app [data-act]'),b=>b.offsetParent&&!b.disabled).map(b=>b.dataset.act))].filter(x=>!NIE.test(x)&&!ges[rolle+x]);
          for(var x of B){ges[rolle+x]=1;closeDialog();p[1]();await w(4);LE(/^$/);var b=[].filter.call(document.querySelectorAll('#app [data-act="'+x+'"]'),q=>q.offsetParent)[0];if(!b)continue;try{b.click()}catch(e){}await w(30);if(!document.querySelector('#scrim'))continue;o.fenster++;var M=LE(R).filter(t=>!OK.test(t));if(M.length)o.reste[rolle+' '+p[0]+' › '+x]=M.slice(0,5);if(rolle==='user')Auth.user={id:u.id,name:u.name,role:'user'}}}
        }finally{Auth.user=A}}closeDialog();
      var a2=newRec('auftrag',{nr:naechsteNr(),kundeId:k.id,art:'reparatur',status:'offen',docs:[],kv:{befund:'Entwurf und Druck',positionen:[{text:'Entwurf',menge:1,einheit:'Pauschal',preis:200,mw:'leist'}]}});a2.arbeiten=[{id:'z2',t:'Entwurf gezeichnet',min:90,datum:todayISO(),wer:'Petra',art:'nachtraeglich'}];touch(a2,{now:true});o.pdf=[];
      var T=[(await pdfText(await docBytes(makeDoc(a2,'kv',null,{noMask:true})))).join(' ')];ensureRechnung(a2);a2.status='abgeschlossen';a2.closedAt=Date.now();touch(a2,{now:true});T.push((await pdfText(await docBytes(makeDoc(a2,'rechnung',null,{stufe:0,noMask:true})))).join(' '));T.forEach((x,i)=>{var m=x.replace(/\s+/g,' ').match(new RegExp('.{0,30}(?:'+R.source+').{0,30}'));o.pdf.push(m?m[0]:x.length>200)});
      o.art=ART.reparatur;S.stack=[];go('auftrag',{id:a.id,asec:'ueb'});await w(60);o.reiter=[].map.call(document.querySelectorAll('.subtabs [data-act="asec"]'),b=>b.dataset.v);
      /* Ein alter Auftrag mit Servicegang zeigt ihn weiter */ var e=neuerEinsatz(a,'SR',null,'laufend');e.status='erledigt';touch(e,{now:true,keepStatus:true});go('auftrag',{id:a.id,asec:'termine'});await w(60);o.alt=S.asec+' '+/Servicegang/.test(document.querySelector('.main').innerText);return o}""", [SCHALTER_SEITEN, SCHALTER_LESEN])
    soll(not z['reste'] and z['seiten'] > 60 and z['fenster'] > 60, 'Ohne Service, Montage und Werkstatt: auf %d Seiten und in %d Fenstern kein Servicegang, keine Anfahrt, kein Rapport %s' % (z['seiten'], z['fenster'], json.dumps(z['reste'], ensure_ascii=False)[:700]))
    soll(z['pdf'] == [True, True], 'Kostenvoranschlag und Rechnung als PDF reden auch nicht davon %s' % z['pdf'])
    soll(z['art'] == 'Auftrag' and z['reiter'] == ['ueb', 'vorb', 'verlauf'] and z['alt'] == 'termine true', 'Ein Auftrag heisst dann «Auftrag»; ein alter Auftrag mit Servicegang zeigt ihn weiter %s' % [z['art'], z['reiter'], z['alt']])

# 2.46: Karten sind Kacheln, offen ist höchstens eine. Die Kachel öffnen, in der etwas steht (wie jemand, der auf ihren Titel tippt)
KACHEL_AUF = "s=>{var e=document.querySelector(s),c=e&&e.closest('.card.zu'),d;if(c)c.querySelector(':scope>h2').click();e=document.querySelector(s);d=e&&e.closest('details:not([open])');if(d)d.open=true;return !!e}"

async def uhr(neu):
    'Arbeitszeit auf «Heute» (2.46): morgens gross und gelb mit «Arbeit starten», während der Arbeit ein schmaler Balken, der in Sekunden läuft, in der Pause steht die Arbeitszeit, nach «Stopp» ist die ganze Übersicht da; jeden Tag von vorn, Woche und Monat mit Namen; dieselbe Karte in der Zeiterfassung, auch beim Admin'
    g = await neu(); await g.firma_gruenden()
    sek = lambda s: sum(int(x) * f for x, f in zip(s.split(':'), (3600, 60, 1))) if re.fullmatch(r'\d+:\d\d:\d\d', s or '') else -1
    LIES = r"""()=>{var q=s=>{var e=document.querySelector('#kUhr '+s);return e?e.innerText.replace(/\s+/g,' ').trim():''},k=document.querySelector('#kUhr');return {da:!!k,art:k?((k.className.match(/ku-(neu|an|pause|fertig|frei|schule|code)/)||[])[1]||''):'',eng:!!k&&k.classList.contains('ku-eng'),z:q('#k42Live'),tot:q('.ku-z'),pause:q('#k42Pause'),stand:q('.ku-s'),i:q('.ku-i'),m:k?[].map.call(k.querySelectorAll('.ku-m'),e=>e.innerText.replace(/\s+/g,' ').trim()).filter(t=>/^Diese Woche/.test(t)).join():'',h:k?Math.round(k.getBoundingClientRect().height):0,kn:k?[].map.call(k.querySelectorAll('.k-punch button'),b=>b.innerText.trim()).join():'',tag:k?k.dataset.tag:''}}"""
    # Gestern ein ganzer Tag, heute noch nichts: gross, keine Zahl vom letzten Tag
    await g.js(r"""()=>{var uid=Auth.user.id,t=isoOf(Date.now()-864e5),r=zeEnsure(uid,t.slice(0,7));r.days[t]={beginn:'08:00',ende:'17:00',pausen:[{von:'12:00',bis:'13:00'}]};touch(r,{now:true});window.zeDayKind=function(){return 'arbeit'};S.stack=[];navTo('dash')}"""); await g.pg.wait_for_timeout(300)   # zeDayKind: Die Prüfung läuft auch am Wochenende
    n0 = z = await g.js(LIES); soll(z['da'] and await g.js("isAdmin()") and z['art'] == 'neu' and 'noch nicht gestempelt' in z['i'] and z['kn'] == 'Arbeit starten' and not z['z'] and not z['tot'] and not z['eng'] and 'Diese Woche' in z['m'], 'Vor dem Start steht die Karte gross da, auch beim Admin, ohne Zahl vom letzten Tag %s' % [z['art'], z['i'], z['kn'], z['m']])
    await g.tippe('#kUhr [data-p="kommen"]'); await g.pg.wait_for_timeout(1000); a = await g.js(LIES); await g.pg.wait_for_timeout(2300); b = await g.js(LIES)
    soll(a['stand'] == 'läuft' and a['art'] == 'an' and 0 <= sek(a['z']) <= 4 and 2 <= sek(b['z']) - sek(a['z']) <= 4, '«Arbeit starten»: Die Uhr läuft sofort: %s, gut zwei Sekunden später %s' % (a['z'], b['z']))
    soll(a['eng'] and a['h'] * 1.5 < n0['h'] and a['kn'] == 'Pause,Stopp' and not a['m'], 'Während der Arbeit ist sie schmal: nur Uhr, «Pause» und «Stopp» (%d statt %d hoch)' % (a['h'], n0['h']))
    # drei Stunden und fünf Minuten später, aufgeklappt
    await g.js("()=>{var d=zeHeute(Auth.user.id).day,n=t2m(nowT()),h=Math.min(185,Math.max(0,n-1));window.VOR=h;d.t0-=h*6e4;d.beginn=pad2(new Date(d.t0).getHours())+':'+pad2(new Date(d.t0).getMinutes());render()}"); await g.pg.wait_for_timeout(200); v = await g.js("VOR"); await g.tippe('#kUhr .ku-kopf'); await g.pg.wait_for_timeout(200); a = await g.js(LIES)
    soll(abs(sek(a['z']) - v * 60) <= 12 and a['i'].startswith('seit ') and not a['eng'] and 'Diese Woche' in a['m'], 'Der Pfeil öffnet den Rest: Stunden, Minuten und Sekunden seit dem Beginn, Woche und Monat: %s, «%s»' % (a['z'], a['i']))
    await g.tippe('#kUhr [data-p="pause"]'); await g.pg.wait_for_timeout(600); a = await g.js(LIES); await g.pg.wait_for_timeout(2200); b = await g.js(LIES)
    soll(a['art'] == 'pause' and a['stand'] == 'Pause' and not a['z'] and a['i'] == b['i'] and 'Arbeitszeit heute' in a['i'] and sek(b['pause']) - sek(a['pause']) >= 1 and a['kn'] == 'Weiter arbeiten,Stopp', 'In der Pause steht die Arbeitszeit still, die Pause läuft: «%s», Pause %s → %s' % (b['i'], a['pause'], b['pause']))
    await g.tippe('#kUhr [data-p="weiter"]'); await g.pg.wait_for_timeout(1400); a = await g.js(LIES); await g.js("()=>navTo('zeit')"); await g.pg.wait_for_timeout(1300); n = await g.js(LIES)
    soll(a['stand'] == 'läuft' and abs(sek(a['z']) - v * 60) <= 20 and n['art'] == 'an' and 0 <= sek(n['z']) - sek(a['z']) <= 4 and await g.js("()=>document.querySelectorAll('#kUhr').length") == 1, 'Nach der Pause läuft sie weiter; in der Zeiterfassung steht dieselbe Karte, einmal (%s, %s)' % (a['z'], n['z']))
    z = await g.js("()=>{var n=Date.now(),f=t=>{var d=new Date(t);return pad2(d.getHours())+':'+pad2(d.getMinutes())},a=n-180*6e4,p=n-100*6e4,q=n-70*6e4;return zeLiveSek({beginn:f(a),t0:a,pausen:[{von:f(p),bis:f(q),t0:p,t1:q}]})}"); soll(abs(z - 150 * 60) <= 2, 'Drei Stunden da, eine halbe Stunde Pause: Die Uhr zeigt zweieinhalb Stunden (%d Minuten)' % round(z / 60))
    await g.js("()=>navTo('dash')"); await g.tippe('#kUhr [data-p="ende"]'); await g.pg.wait_for_timeout(300); a = await g.js(LIES); mon = await g.js("AW_MONL[+curMonat().slice(5,7)-1]")
    soll(a['art'] == 'fertig' and re.fullmatch(r'\d+:\d\d', a['tot']) and '–' in a['i'] and a['m'].startswith('Diese Woche') and mon in a['m'] and 'Saldo' in a['m'] and not a['eng'], 'Nach «Stopp» steht die ganze Übersicht da: Total, von und bis, Woche und Monat mit Namen: %s' % [a['tot'], a['i'], a['m']])
    # Die App bleibt über Nacht offen: Am neuen Tag beginnt die Karte von selbst von vorn
    await g.js(r"""()=>{var uid=Auth.user.id,r=zeRec(uid,curMonat()),h=todayISO(),v=isoOf(Date.now()-864e5),d=r.days[h];delete r.days[h];var q=zeEnsure(uid,v.slice(0,7));q.days[v]=d;touch(q,{now:true});document.querySelector('#kUhr').dataset.tag=v+'|'+v;k42Tick()}"""); await g.pg.wait_for_timeout(150); z = await g.js(LIES)
    soll(z['art'] == 'neu' and z['tag'].startswith(await g.js("todayISO()")) and not z['tot'], 'Neuer Tag bei offener App: Die Karte beginnt von selbst von vorn %s' % [z['art'], z['tag']])
    # Von Hand geändert: Es gilt die Uhrzeit
    z = await g.js("()=>{var t=new Date(Date.now()-90*6e4),d={beginn:pad2(t.getHours())+':'+pad2(t.getMinutes()),t0:Date.now()-5e3,pausen:[]};return zeLiveSek(d)}"); soll(90 * 60 <= z < 91 * 60, 'Beginn von Hand geändert: Es zählt die eingetragene Uhrzeit (%d Minuten)' % (z // 60))
    await g.js("()=>{window.zeDayKind=function(){return 'frei'};S.stack=[];navTo('dash')}"); await g.pg.wait_for_timeout(200); z = await g.js(LIES); await g.tippe('#kUhr [data-act="px-start"]'); await g.pg.wait_for_timeout(1500); a = await g.js(LIES)
    soll(z['art'] == 'frei' and z['i'] == 'Heute nicht frei?' and z['kn'] == 'Arbeit starten' and a['tag'].startswith('px:') and await g.js("()=>!!pxLauf(Auth.user.id)&&!(zeRec(Auth.user.id,curMonat())||{days:{}}).days[todayISO()]"), 'An einem freien Tag fragt die Karte «Heute nicht frei?»; wer doch arbeitet, hat Extrastunden, die Sollzeit bleibt unberührt %s' % [z['i'], a['tag'][:6]])

async def nummern(neu):
    'Nummern: jede Art auf einer Seite mit Beispiel; was davor und dahinter steht, ist frei; vergebene Nummern bleiben, die Zahl zählt weiter, nichts gibt es doppelt'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js("()=>{" + PDFTEXT + ";var s=settings();s.iban='CH9300762011623852957';s.mwst=8.1;saveSettings(s);window.KD=newRec('kunde',{anrede:'Frau',vorname:'Anna',nachname:'Beispiel',strasse:'Dorfstrasse 5',plz:'8400',ort:'Winterthur'});touch(KD,{now:true});window.AUF=function(typ){var a=newRec('auftrag',{nr:naechsteNr(),kundeId:KD.id,art:typ||'reparatur',status:'offen',docs:[]});touch(a,{now:true});return a};window.RE=function(a){var r=ensureRechnung(a);r.positionen=[{id:newId(),text:'Arbeit',menge:1,preis:100,mw:'inkl'}];touch(a,{now:true});return r}}")
    SEITE = "()=>{admSeite('fa','nummern');var o={};document.querySelectorAll('#nrKarte [data-act=\"nr-art\"]').forEach(b=>o[b.dataset.k]=b.querySelector('.zl-w').textContent);return o}"
    j = heute_tag().strftime('%y'); z = await g.js(SEITE)
    soll([z.get(k) for k in ('auftrag', 'eu', 'kv', 'rechnung', 'teil', 'vz', 'gez', 'gutschrift', 'mahnung')] == ['00001', 'Ü-00001', 'K-00001', 'R-00001', 'R-00001-T1', 'Z-00001', 'GEZ-00001', 'G-00001', 'M-R-00001'] and z['buchung'].startswith('B') and len(z) == 12, 'Alle zwölf Arten mit der nächsten Nummer als Beispiel %s' % z)
    # Eine Rechnung und ein Kostenvoranschlag sind schon draussen
    await g.js("()=>{window.A1=AUF();A1.kv={befund:'x',positionen:[{text:'P',menge:1,einheit:'Stk.',preis:50,mw:'inkl'}]};A1.docs.push(makeDoc(A1,'kv',null,{noMask:true}));RE(A1);A1.docs.push(makeDoc(A1,'rechnung',null,{stufe:0,noMask:true}));reMarkSent(A1,{via:'Post'});touch(A1,{now:true})}")
    async def aendern(art, v=None, h=None, start=None):
        await g.js("()=>admSeite('fa','nummern')"); await g.tippe('#nrKarte [data-act="nr-art"][data-k="%s"]' % art)
        for f, w in (('#nrV', v), ('#nrH', h), ('#nrS', start)):
            if w is not None: await g.pg.fill(f, w)
        b = await g.js("document.querySelector('#nrBsp').textContent"); await g.tippe('#scrim [data-act="nr-ok"]'); return b, await g.js("()=>{var e=document.querySelector('#scrim #nrErr');return e?e.textContent:''}")
    b, e = await aendern('rechnung', 're', '2026'); soll(b == 'RE-00002-2026' and not e, 'Das Beispiel ändert sich beim Schreiben: %s' % b)
    b, e = await aendern('auftrag', 'AB', 'ZH'); soll(b == 'AB-00002-ZH' and not e, 'Auch der Auftrag bekommt Zeichen davor und dahinter: %s' % b)
    z = await g.js(r"""async()=>{var o={},a=AUF(),r=RE(a);o.neu=[a.nr,r.nr];var d=makeDoc(a,'rechnung',null,{stufe:0,noMask:true}),t=(await pdfText(await docBytes(d))).join(' ');o.pdf=[t.indexOf(r.nr)>=0,/RF\d\d/.test(t.replace(/\s/g,''))||/Referenz|Zahlteil/.test(t)];o.alt=[A1.nr,A1.rechnung.nr,docNrVon(A1,'kv','docNr',''),(await pdfText(await docBytes(A1.docs.filter(x=>x.typ==='rechnung')[0]))).join(' ').indexOf('R-00001')>=0];
      o.weiter=AUF().nr;o.such=[nrZiffern({nr:'AB-00002-ZH'}),nrZiffern({nr:'00001'}),normNr('12')];
      o.kv=docNummer('kv',a.nr,'');o.mahn=docNummer('mahnung',r.nr);o.teil=r.nr+'-'+nrTeil('teil').h+'1';return o}""")
    soll(z['neu'] == ['AB-00002-ZH', 'RE-00002-2026'] and z['weiter'] == 'AB-00003-ZH', 'Neue Aufträge und Rechnungen tragen die neuen Zeichen, die Zahl läuft weiter %s' % [z['neu'], z['weiter']]); soll(all(z['pdf']), 'Die Rechnung als PDF mit Zahlteil trägt die neue Nummer')
    soll(z['alt'] == ['00001', 'R-00001', 'K-00001', True], 'Was schon eine Nummer hatte, behält sie: %s' % z['alt'][:3]); soll(z['such'] == ['00002', '00001', 'AB-00012-ZH'] and z['kv'] == 'K-00002' and z['mahn'] == 'M-RE-00002-2026', 'Die Auftragszahl bleibt überall erkennbar: %s, %s; aus 12 wird %s' % (z['kv'], z['mahn'], z['such'][2]))
    # Zurück und nochmals anders: Alte Zeichen erkennt die App weiterhin
    await aendern('auftrag', '', ''); z = await g.js("()=>[AUF().nr,nrZiffern({nr:'AB-00002-ZH'}),nrBasis('AB-00002-ZH')]"); soll(z == ['00004', '00002', '00002'], 'Zeichen wieder weg: Es zählt weiter, frühere Nummern bleiben erkannt %s' % z)
    # Was nicht geht, sagt die App
    b, e = await aendern('gutschrift', 'RE', '2026'); soll('Gleich wie bei einer anderen Art' in e, 'Zwei Arten mit denselben Zeichen: %s' % e); await g.js("closeDialog()"); b, e = await aendern('teil', None, 'K'); soll('K steht schon' in e, 'Der Buchstabe K ist vergeben: %s' % e); await g.js("closeDialog()"); b, e = await aendern('auftrag', None, '2'); soll('Ein bis zwei Ziffern' in e, 'Auftrag mit einer Ziffer dahinter: %s' % e[:60]); await g.js("closeDialog()")
    # Buchstabe für den Inhalt: aus, ein, wieder aus
    z = await g.js(r"""async()=>{var o=[],w=ms=>new Promise(r=>setTimeout(r,ms));function inst(){var a=AUF('installation'),e=neuerEinsatz(a,'IA',null,'laufend');e.zeit.segs=[{start:Date.now()-36e5,stop:Date.now()-18e5,uid:Auth.user.id}];e.zeit.ansatz=120;e.status='erledigt';touch(e,{now:true,keepStatus:true});var r=ensureRechnung(a);touch(a,{now:true});return reNrMitKennung(r)}
      o.push(inst());admSeite('fa','nummern');await w(80);document.querySelector('[data-nrinh]').click();await w(120);o.push(inst());admSeite('fa','nummern');await w(80);document.querySelector('[data-nrinh]').click();await w(120);o.push(inst());return o}""")
    soll(re.fullmatch(r'RE-\d{5}-2026', z[0]) and re.fullmatch(r'RE-\d{5}-2026-I', z[1]) and re.fullmatch(r'RE-\d{5}-2026', z[2]), 'Der Buchstabe für den Inhalt steht nur, wenn er eingeschaltet ist %s' % z)
    # Zwei Geräte, dieselbe Zahl: Der jüngere Auftrag bekommt eine neue, seine Rechnung zieht mit
    z = await g.js("()=>{var a=AUF(),b=AUF();b.nr=a.nr;b.createdAt=a.createdAt+5;RE(a);RE(b);var v=[a.nr,a.rechnung.nr,b.nr,b.rechnung.nr];nrOrdnen();return [v,[a.nr,a.rechnung.nr,b.nr,b.rechnung.nr]]}"); n = z[1]
    soll(z[0][0] == z[0][2] and n[:2] == z[0][:2] and n[2] != n[0] and n[2] in n[3] and re.fullmatch(r'RE-\d{5}-2026', n[3]), 'Dieselbe Nummer auf zwei Geräten: Der jüngere Auftrag und seine Rechnung bekommen zusammen eine neue %s' % n[2:])
    # Zweite Rechnung zum selben Auftrag: so, wie es die Seite zeigt
    z = await g.js(r"""async()=>{var a=AUF(),r=RE(a);r.bezahltAt=Date.now();r.bezahltAm=todayISO();reMarkSent(a,{via:'Post'});a.arbeiten=[{id:'n1',t:'Nachtrag',min:60,datum:todayISO(),wer:'Petra',art:'nachtraeglich'}];touch(a,{now:true});var b=reZweite(a),z=nrZiffern(a);admSeite('fa','nummern');await new Promise(r=>setTimeout(r,100));var n=nrZiffern({nr:naechsteNr()}),t=document.querySelector('#nrSelbst .zl-w').textContent;return [b&&b.rechnung&&b.rechnung.nr,t.replace(n,z)]}"""); soll(z[0] and z[0] == z[1], 'Die zweite Rechnung zum selben Auftrag heisst, wie es die Seite zeigt: %s' % z)
    # Mitarbeitende kommen nicht hin
    z = await g.js("async()=>{var A=Auth.user;Auth.user={id:'x',name:'Luca',role:'user'};try{admSeite('fa','nummern');await new Promise(r=>setTimeout(r,100));return !!document.querySelector('#nrKarte')}finally{Auth.user=A;render()}}"); soll(not z, 'Nur der Admin ändert Nummern')

async def tresor(neu):
    'Bilanz, Löhne, Inhaberprotokoll und neue Codes: Es genügt das Admin-Konto, kein eigenes Schlüsselwort; Mitarbeitende können nichts davon öffnen; zwei Geräte gleichzeitig; Altes geht genau einmal mit dem alten Schlüssel'
    a = await neu(); await a.firma_gruenden(); await a.js(FIRMA_DA); weg = '/sync1.php'; SYNC.pop(weg, None); ab = lambda g: g.js("srvAbgleich(false)")
    await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s)}", URL.replace('/app.html', weg)); b = await aus_backup(neu, await sichern(a), a.code)
    GEH = "()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir='fin';S.admSub='bilanz';render()}"; KARTE = "()=>(document.querySelector('#bilCard,.bilwrap,.main')||{innerText:''}).innerText.replace(/\\s+/g,' ')"
    BUCH = "async t=>{bilBuchungErzeugen({datum:todayISO(),text:t,z:[{k:'6000',s:50000,h:0},{k:'1020',s:0,h:50000}]});await bilFlush();return bilRecs('buchung').length}"
    # Zwei Geräte richten gleichzeitig ein, ohne Verbindung
    soll(not await a.js("!!bilKeyRec()"), 'Neue Firma: Noch kein Schlüssel')
    for g, t in ((a, 'Miete Büro'), (b, 'Miete Lager')):
        await g.js(GEH); await g.warte("!!BILK.k1", 30); await g.pg.wait_for_timeout(400); x = await g.js(KARTE); soll('Schlüsselwort' not in x, 'Bilanz öffnen: keine Frage nach einem Schlüsselwort'); await g.js(BUCH, t)
    k = [await g.js("BILK.kid") for g in (a, b)]
    for g in (a, b, a, b, a, b): await ab(g); await g.pg.wait_for_timeout(500)
    z = [await g.js("async()=>{await bilCacheSync();return [bilRecs('buchung').map(r=>r.text).sort().join('|'),bilKeyRec().kid,!!bilKeyRec().adm,BILC.bad||0]}") for g in (a, b)]
    soll(k[0] != k[1] and z[0][:1] == z[1][:1] == ['Miete Büro|Miete Lager'] and z[0][1] == z[1][1] and z[0][2] and not z[0][3] and not z[1][3], 'Beide Geräte hatten einen eigenen Schlüssel: Nach dem Abgleich gilt einer, beide Buchungen sind auf beiden lesbar %s' % z)
    roh = await a.js("async()=>{await fiRuhe();return [...Store.cases.values()].filter(r=>BIL_KINDS[r.kind]).map(r=>JSON.stringify(r)).join(' ')}"); soll(len(roh) > 500 and 'Miete' not in roh, 'Im Speicher steht nichts davon lesbar')
    # Neustart: Anmelden genügt
    await a.pg.reload(); await a.anmelden(); await a.warte("!!BILK.k1", 30); soll(await a.js("bilRecs('buchung').length") == 2, 'Nach dem Neustart öffnet die Bilanz mit der Anmeldung')
    # Von Hand sperren: Passwort
    await a.js("bilKeyClick('bil-lock')"); await a.js(GEH); await a.pg.wait_for_timeout(300); await a.pg.fill('#bilP', 'falsch'); await a.tippe('[data-act="bil-pw-go"]'); await a.pg.wait_for_timeout(1500); x = await a.js("(document.querySelector('#bilLErr')||{}).textContent")
    await a.pg.fill('#bilP', PASSWORT); await a.tippe('[data-act="bil-pw-go"]'); await a.warte("!!BILK.k1", 30); soll('stimmt nicht' in x, 'Von Hand gesperrt: Ein falsches Passwort öffnet nicht, das Admin-Passwort schon')
    # Mitarbeiter: eigenes Konto auf demselben Gerät
    await a.js("()=>userDialog(null)"); await a.pg.fill('#nuVor', 'Luca'); await a.pg.fill('#nuNach', 'Testmann'); await a.pg.fill('#nuPw', 'Luca-Pass1!'); await a.tippe('[data-act="nu-save"]'); await a.warte("recs('benutzer').some(u=>u.name==='Luca Testmann')", 60); await a.pg.wait_for_timeout(1500)
    await a.js("()=>{if(document.querySelector('#scrim'))closeDialog();lockApp?lockApp():0}"); await a.pg.wait_for_selector('#pw', timeout=30000)
    if await a.js("document.querySelector('#lgName').tagName") == 'SELECT': await a.js("()=>{var s=document.querySelector('#lgName');s.value=[...s.options].filter(o=>/Luca/.test(o.textContent))[0].value;s.dispatchEvent(new Event('change',{bubbles:true}))}")
    else: await a.pg.fill('#lgName', 'Luca Testmann')
    await a.pg.fill('#pw', 'Luca-Pass1!'); await a.pg.press('#pw', 'Enter'); await a.pg.wait_for_selector('#pwN1', timeout=60000)
    await a.pg.fill('#pwN1', 'Luca-Pass2!'); await a.js("()=>{var i=document.querySelector('#pwN2');if(i){i.value='Luca-Pass2!';i.dispatchEvent(new Event('input',{bubbles:true}))}}"); await a.js("()=>{var b=document.querySelector('#pwN1').closest('.dialog,.lock,form,body').querySelector('.btn.primary');b.click()}"); await a.warte("Auth.unlocked&&!!document.querySelector('[data-act=\"nav\"]')", 90); await a.pg.wait_for_timeout(1500)
    z = await a.js("async()=>{var o=[isAdmin(),!!ASig.privJwk,!!BILK.k1];o.push(await bilOeffnen(null,true).catch(()=>'zu'));o.push(await admPriv('Demo-Pass1!'));o.push(await admPriv('Luca-Pass2!'));o.push(bilRecs('buchung').length);var auf='nichts';try{await admAuf(bilKeyRec().adm);auf='offen'}catch(e){}o.push(auf);return o}")
    soll(z == [False, False, False, 'zu', None, None, 0, 'nichts'], 'Mitarbeiter auf demselben Gerät: Schlüssel und Buchungen bleiben zu, auch mit seinem Passwort %s' % z); await a.js("()=>{if(document.querySelector('#scrim'))closeDialog();lockApp()}")
    # Gerät b: Inhaberprotokoll mit dem Passwort
    await b.js("()=>admSeite('dat','inhaber')"); await b.tippe('[data-act="inh-open"]'); await b.pg.fill('#inhPw', PASSWORT); await b.tippe('[data-act="inh-ok"]'); await b.warte("inhAn()&&!document.querySelector('#scrim')", 30); await b.js("()=>inhLog('Probe','Eintrag 1')"); b.dateien = {}
    await b.js("()=>admSeite('dat','inhaber')"); await b.tippe('[data-act="inh-open"]'); await b.pg.fill('#inhPw', 'falsch'); await b.tippe('[data-act="inh-ok"]'); await b.pg.wait_for_timeout(1200); x = await b.js("document.querySelector('#inhErr').textContent"); await b.pg.fill('#inhPw', PASSWORT); await b.tippe('[data-act="inh-ok"]')
    for _ in range(40):
        d = [v for n, v in b.dateien.items() if n.startswith('INH_')]
        if d: break
        await b.pg.wait_for_timeout(200)
    c = open(d[0], encoding='utf-8-sig').read(); soll('stimmt nicht' in x and 'Eintrag 1' in c, 'Inhaberprotokoll: mit dem Admin-Passwort heruntergeladen, ohne 16-stelligen Code'); soll('Eintrag 1' not in await b.js("JSON.stringify(recs('inhlog'))"), 'Im Speicher ist es verschlossen')
    # Alte Firma: Bilanz mit eigenem Schlüsselwort. Einmal eingeben, danach nie mehr
    await b.js("""async()=>{var kr=bilKeyRec(),raw=BILK.raw,salt=b64e(rnd(16));kr.salt=salt;kr.wrap=await Sec.wrap(await bilKek('Altes-Wort 2025',salt,kr.iter),raw);delete kr.adm;touch(kr,{now:true});await bilKeyClick('bil-lock');BIL_ZU=false}"""); await b.js(GEH); await b.pg.wait_for_timeout(400); x = await b.js(KARTE)
    r = await b.js("bilUnlock('Altes-Wort 2025')"); await b.js("async()=>{await bilKeyClick('bil-lock');BIL_ZU=false}"); await b.js(GEH); await b.warte("!!BILK.k1", 30); soll('Noch ein letztes Mal' in x and r['ok'] and await b.js("!!bilKeyRec().adm&&bilRecs('buchung').length===2"), 'Firma mit altem Schlüsselwort: einmal eingeben, danach öffnet das Admin-Konto')
    # Neues Passwort: Der Schlüssel zieht mit
    z = await b.js("""async p=>{var u=await DB.get('meta','user:'+Auth.user.id),v=u.apk&&u.apk.ct||JSON.stringify(u.apk);return [!!v,(await admPriv(p))!==null]}""", PASSWORT); soll(z == [True, True], 'Der private Schlüssel liegt mit dem Passwort verschlossen im Admin-Konto')
    # Neue Codes: Der bisherige Generalschlüssel und das Admin-Passwort genügen
    async def fertig_codes():
        c = await b.js("CD.neu"); await b.js("cdSchritt3()"); await b.pg.fill('#cdGs2', c['gs']); await b.pg.fill('#cdWk2', c['wk']); await b.pg.click('#cdGo'); await b.warte("/Codes geändert/.test(document.body.innerText)", 60); await b.js("closeDialog()"); return c
    await b.js("()=>{CD={inh:null,bil:null,dep:false,neu:cdErzeugen()}}"); c1 = await fertig_codes()
    async def weiter(gs, pw):
        await b.js("cdSchritt1()"); x = await b.js("document.querySelector('#scrim').innerText"); await b.pg.fill('#cdGs', gs); await b.pg.fill('#cdPw', pw); await b.pg.click('#cdGo')
        for _ in range(60):
            await b.pg.wait_for_timeout(250); e = await b.js("[(document.querySelector('#cdErr')||{textContent:''}).textContent,/Schritt 2 von 3/.test((document.querySelector('#scrim')||{innerText:''}).innerText)]")
            if e[0] or e[1]: break
        return x, e
    x, e = await weiter(c1['gs'], 'falsch'); soll('Wiederherstellungsschlüssel' not in x and 'Passwort stimmt nicht' in e[0], 'Neue Codes: gefragt sind nur Generalschlüssel und Passwort; ein falsches Passwort geht nicht'); x, e = await weiter(c1['gs'], PASSWORT); soll(e == ['', True], 'Mit dem richtigen Passwort kommen die neuen Codes %s' % e)
    c2 = await fertig_codes(); x, e = await weiter(c1['gs'], PASSWORT); soll(c2['gs'] != c1['gs'] and e[0] and not e[1], 'Der alte Generalschlüssel gilt danach nicht mehr: «%s»' % e[0]); await b.js("closeDialog()")
    await b.js("async()=>{await bilKeyClick('bil-lock');BIL_ZU=false}"); await b.js(GEH); await b.warte("!!BILK.k1", 30); z = await b.js("async p=>{var k=await admPriv(p),r=await inhLesenAdm(k,'');return [bilRecs('buchung').length,r.L.some(x=>/Eintrag 1/.test(x.text||'')),r.fremd]}", PASSWORT); soll(z == [2, True, 0], 'Nach dem Wechsel der Codes: Bilanz und Inhaberprotokoll öffnen wie vorher %s' % z)

async def buchwechsel(neu):
    'Nach einem Währungswechsel hat jede Währung ihre eigene Buchhaltung: nichts wird vermischt, Bestände ziehen mit einem Kurs um, alte Rechnungen laufen in der alten aus, beide schliessen getrennt ab'
    g = await neu(900); await g.firma_gruenden(); await g.js(FIRMA_DA)
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms));window.tag=n=>{var d=new Date();d.setDate(d.getDate()+n);return isoOf(d.getTime())};
      var s=settings();s.mwst=8.1;s.waehrung='CHF';s.land='CH';s.firma='Alt AG';s.mwstMeth='vereinbart';saveSettings(s);window.KD=newRec('kunde',{nachname:'Test',strasse:'A 1',plz:'8000',ort:'Zürich'});touch(KD,{now:true});
      window.auftrag=function(nr,d,preis){var a=newRec('auftrag',{nr:nr,kundeId:KD.id,art:'bestellung',status:'abgeschlossen',docs:[],datum:d,createdAt:Date.parse(d+'T10:00:00')});a.rechnung={nr:'R-'+nr,datum:d,positionen:[{text:'Ware',menge:1,preis:preis,mw:'inkl'}],zahlungen:[],versandt:1,versandAt:Date.parse(d+'T11:00:00'),versandLog:[{at:Date.parse(d+'T11:00:00'),stufe:0,via:'E-Mail',to:''}]};touch(a,{now:true});return a};
      await bilOeffnen(null,true);var alt=tag(-40);window.STICH=tag(-10);o.vorId=buGjId(bilGjOf(alt));BIL.gj=bilGjOf(alt);var e=bilGjEnsure(BIL.gj);e.eroeff={'1020':1000000,'1500':300000,'2800':-1300000};bilSave(e);
      bilBuchungErzeugen({datum:alt,text:'Miete',z:[{k:'6000',s:500,h:0},{k:'1020',s:0,h:500}]});window.A1=auftrag('10001',tag(-30),108.1);await w(30);BIL.tab='vorschlag';BU.P=null;buVorschlaege().forEach(p=>{BU.an[p.k]=1});buBuchen();await w(60);o.nr=bilRecs('buchung').map(r=>r.nr);o.getrennt=buGetrennt();
      umzugDurchfuehren({stichtag:STICH,neu:{land:'DE',waehrung:'EUR',mwst:19,firma:'Neu GmbH'}});MUS_C.L=null;MUSL.v=null;await w(900);window.A2=auftrag('10002',tag(-5),119);BU.P=null;
      o.b=buBuecher().map(b=>b.c).join();o.eur=[bilRecs('buchung').length,CUR()];o.chf=buIm('CHF',()=>bilRecs('buchung').map(r=>r.nr));
      window.geh=async function(tab){S.stack=[];S.view='home';S.tab='admin';S.admDir='fin';S.admSub='bilanz';BIL.tab=tab||'uebersicht';render();await w(250);return document.querySelector('#bilCard').innerText.replace(/\s+/g,' ')};o.seite=await geh();return o}""")
    soll(not z['getrennt'] and z['vorId'].count('-') == 1 and len(z['nr']) >= 2, 'Ohne Währungswechsel bleibt alles, wie es war (eine Buchhaltung, %d Buchungen)' % len(z['nr']))
    soll(z['b'] == 'EUR,CHF' and z['eur'] == [0, 'EUR'] and z['chf'] == z['nr'], 'Nach dem Umzug: Euro beginnt leer, die Buchungen in Franken bleiben mit ihren Nummern in ihrer eigenen Buchhaltung'); soll('noch nicht übernommen' in z['seite'], 'Die Seite sagt, dass die Bestände noch fehlen')
    # Bestände mit Kurs übernehmen
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms));window.BIL_=function(c){return buIm(c,()=>{var j=bilGjOf(bilJetzt()),m=bilModellFuer(j);return [m.aktiva,m.passiva,m.diff]})};window.SA=function(c,k){return buIm(c,()=>buSaldo(k,bilJetzt()))};
      o.vor=[SA('CHF','1020'),SA('CHF','1500')];buUebOeffnen();await w(80);var k=document.querySelector('#buUeK');k.value='1.05';k.dispatchEvent(new Event('input',{bubbles:true}));o.live=document.querySelector('#buUeS').innerText.replace(/\s+/g,' ');document.querySelector('[data-act="bw-ueb-ok"]').click();await w(200);o.err=(document.querySelector('#bilErr')||{textContent:''}).textContent;
      o.chf=[SA('CHF','1020'),SA('CHF','1500'),SA('CHF','2269'),BIL_('CHF')[2]];o.eur=[SA('EUR','1020'),SA('EUR','1500'),SA('EUR','2269'),BIL_('EUR')[2]];o.hin=/noch nicht übernommen/.test(await geh());return o}""")
    soll(not z['err'] and z['vor'][0] == 950000 and z['chf'][:2] == [0, 0] and z['eur'][:2] == [997500, 315000] and z['chf'][3] == z['eur'][3] == 0 and not z['hin'], 'Bestände übernommen (Kurs 1.05): Bank CHF 9’500.00 wird EUR 9’975.00, beide Bilanzen gehen auf %s' % [z['chf'], z['eur']])
    # Stornieren betrifft beide Seiten
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),u=buUebertraege()[0];bilStornoDialog?bilStornoDialog(u.id):0;await w(120);var g=document.querySelector('#bilSGrund');if(g)g.value='Probe';var b=document.querySelector('#scrim .foot .btn.danger,#scrim .foot .btn.primary,#scrim .foot .danger-fill');b.click();await w(250);if(document.querySelector('#scrim'))closeDialog();o.nach=[SA('CHF','1020'),SA('EUR','1020'),BIL_('CHF')[2],BIL_('EUR')[2]];
      /* nochmals, jetzt alle Konten mit dem richtigen Kurs, die Bank mit einem anderen: bleibt eine Kursdifferenz */
      async function ueb(kurs,nur){buUebOeffnen();await w(80);var k=document.querySelector('#buUeK');k.value=kurs;k.dispatchEvent(new Event('input',{bubbles:true}));document.querySelectorAll('[data-ue]').forEach(i=>{var x=BUUE.L.filter(l=>l.k===i.dataset.ue)[0];i.value=nur(i.dataset.ue)?buIm('CHF',()=>gFest(Math.abs(x.c)/gT())):'';i.dispatchEvent(new Event('input',{bubbles:true}))});document.querySelector('[data-act="bw-ueb-ok"]').click();await w(200);var e=(document.querySelector('#bilErr')||{textContent:''}).textContent;if(document.querySelector('#scrim'))closeDialog();return e}
      o.e1=await ueb('1.10',k=>k==='1020');o.e2=await ueb('1.05',k=>k!=='1020'&&!BU_LAUFEND.test(k));o.r=[SA('CHF','2269'),SA('EUR','2269')];BU.P=null;o.kd=buVorschlaege().filter(p=>p.art==='kurs').map(p=>[p.t,p.z.map(l=>l.k).sort().join()]);return o}""")
    soll(z['nach'] == [950000, 0, 0, 0], 'Übertrag storniert: Beide Seiten sind zurück %s' % z['nach']); soll(not z['e1'] and not z['e2'] and z['r'][1] != 0, 'Zwei Überträge mit verschiedenen Kursen gehen %s' % [z['e1'], z['e2'], z['r']])
    # Eine alte Rechnung wird nach dem Wechsel bezahlt: gehört in die alte Buchhaltung
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms));A1.rechnung.bezahltAt=Date.now();A1.rechnung.bezahltAm=todayISO();touch(A1,{now:true});BU.P=null;o.eur=buVorschlaege().filter(p=>/10001/.test(p.b+p.t)).length;o.eur2=buVorschlaege().filter(p=>/10002/.test(p.b+p.t)).length;o.L=buVorschlaege().map(p=>[p.k,p.b,p.t,p.d]);await geh();o.hin=(document.querySelector('.buhin')||{innerText:''}).innerText.replace(/\s+/g,' ');
      buWaehle('CHF');BIL.tab='vorschlag';render();await w(250);o.cur=CUR();o.firma=settings().firma;o.chf=buVorschlaege().filter(p=>/10001/.test(p.b+p.t)).length;buVorschlaege().forEach(p=>{BU.an[p.k]=1});buBuchen();await w(120);o.ford=SA('CHF','1100');o.diff=BIL_('CHF')[2];
      o.journal=String.fromCharCode.apply(null,(await buFest(()=>bilJournalBytes(BIL.gj))).slice(0,2));var J=[...new Set([bilGjOf(tag(-40)),bilGjOf(STICH),bilGjOf(todayISO())])],alle=()=>J.map(j=>thCsv(j).split('\r\n').slice(1).join(' ')).join(' ');/* über den Jahreswechsel liegen die Buchungen in zwei Jahren */o.csv=alle();buWaehle('EUR');await geh();o.csvE=alle();navTo('dash');await w(80);o.cur2=[CUR(),settings().firma];return o}""")
    soll(z['eur'] == 0 and z['eur2'] > 0 and z['chf'] > 0 and 'CHF' in z['hin'], 'Zahlung einer alten Rechnung: kein Vorschlag bei Euro, einer bei Franken, und die Seite weist darauf hin: «%s» %s' % (z['hin'], [z['eur'], z['eur2'], z['chf'], z['L']]))
    soll(z['cur'] == 'CHF' and z['firma'] == 'Alt AG' and z['ford'] == 0 and z['diff'] == 0 and z['cur2'] == ['EUR', 'Neu GmbH'], 'In der alten Buchhaltung gelten Firma und Währung von damals; ausserhalb gilt sofort wieder das Heutige %s' % [z['cur'], z['firma'], z['cur2']]); soll(z['journal'] == 'PK' and ';EUR;' not in z['csv'] and ';CHF;' in z['csv'] and ';CHF;' not in z['csvE'] and ';EUR;' in z['csvE'] and 'Miete' in z['csv'] and 'Miete' not in z['csvE'], 'Journal und Treuhänder-Datei enthalten nur ihre Buchhaltung, jede in ihrer Währung')
    # Abschliessen: jede für sich
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms));buWaehle('CHF');await geh('abschluss');var j=bilGjOf(tag(-40));BIL.gj=j;o.pr=buIm('CHF',()=>bilAbsPruefung(j,bilModellFuer(j)));await buFest(()=>bilAbschlussGo(j)).catch(e=>o.f=String(e));await w(500);if(document.querySelector('#scrim'))closeDialog();o.zu=[buIm('CHF',()=>{var r=bilGjRec(j);return !!(r&&r.closed)}),buIm('EUR',()=>{var r=bilGjRec(bilGjOf(STICH));return !!(r&&r.closed)})];
      buWaehle('EUR');await geh();o.neu=!!buIm('EUR',()=>bilBuchungErzeugen({datum:todayISO(),text:'Porto',z:[{k:'6513',s:5,h:0},{k:'1020',s:0,h:5}]}));var n0=buIm('CHF',()=>bilRecs('buchung').length);o.alt=n0;o.diff=[BIL_('CHF')[2],BIL_('EUR')[2]];
      o.jahre=[];buWaehle('EUR');await geh();document.querySelectorAll('[data-bil="gj"] option,[data-act="bil-gj"]').forEach(x=>o.jahre.push(x.value||x.dataset.v));o.von=bilGjOf(STICH);navTo('dash');return o}""")
    soll(z['zu'] == [True, False] and z['neu'] and z['diff'] == [0, 0], 'Franken abgeschlossen, Euro läuft weiter; beide Bilanzen gehen auf %s' % [z['zu'], z['diff']])
    soll(all(int(x) >= z['von'] for x in z['jahre'] if str(x).isdigit()), 'Die neue Buchhaltung bietet keine Jahre vor ihrem Beginn an %s' % [z['jahre'], z['von']])
    # Nach einem Neustart ist alles noch da
    n = await g.js("()=>['CHF','EUR'].map(c=>buIm(c,()=>bilRecs('buchung').length))"); await g.js("bilFlush()"); await g.pg.wait_for_timeout(600); await g.pg.reload(); await g.anmelden(); await g.warte("!!BILK.k1", 30); await g.pg.wait_for_timeout(500); soll(await g.js("()=>['CHF','EUR'].map(c=>buIm(c,()=>bilRecs('buchung').length))") == n, 'Nach dem Neustart sind beide Buchhaltungen vollständig %s' % n)

async def dinar(neu):
    'Dinar und Rial haben drei Nachkommastellen: Eingabe, Summe, MWST, Zahlung, Buchhaltung, PDF und Dateien; ältere Rechnungen bleiben, wie sie auf dem Papier stehen, und Franken bleiben bei zwei'
    g = await neu(900); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms));o.chf=[chf(1.2345),r2(1.2345),bc(1.234),gS(),bilFmt(12345)];
      var s=settings();s.land='OM';s.waehrung='OMR';s.mwst=5;s.mwstNr='OM123';s.firma='Rial Test';saveSettings(s);CURC.v=null;s=settings();await w(50);
      window.KU=newRec('kunde',{nachname:'Test',strasse:'A 1',plz:'100',ort:'Maskat',email:'a@example.com'});touch(KU,{now:true});
      var v=new Date(Date.now()-20*864e5);window.AR=newRec('auftrag',{nr:'00071',kundeId:KU.id,art:'bestellung',status:'offen',docs:[],datum:isoOf(v.getTime()),createdAt:v.getTime()});touch(AR,{now:true});
      o.g=[CUR(),chf(1.25),chf(1234.5),r2(0.0005),bc(1.234),bilFmt(12345),bilNum('1,234.500'),bilNum('1.234'),zfRein('1.234'),zfRein('OMR 1,234.500'),bbZahl('1,234.500'),thAmt(1234)];return o}""")
    soll(z['chf'] == ['1.23', 1.23, 123, 2, '123.45'], 'In Franken bleibt alles bei zwei Stellen %s' % z['chf'])
    soll(z['g'][0] == 'OMR' and z['g'][1] == '1.250' and re.fullmatch(r'1.?234\.500', z['g'][2]) and z['g'][3:] == [0.001, 1234, '12.345', 1234.5, 1.234, 1.234, 1234.5, 1234.5, '1.234'], 'Omanischer Rial: drei Stellen in Anzeige, Rundung, Buchhaltung und beim Lesen %s' % z['g'])
    # Mit Hand eingeben: 3 × 1.125 = 3.375, MWST 5 % darin 0.161
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),re=ensureRechnung(AR);re.datum=todayISO();re.positionen=[{text:'Kabel',menge:3,preis:0,mw:'inkl'}];touch(AR,{now:true});S.stack=[];go('auftrag',{id:AR.id,asec:'rech'});await w(300);
      document.querySelectorAll('.main details:not([open])').forEach(d=>d.open=true);document.querySelectorAll('.main .falt.zu').forEach(d=>d.classList.remove('zu'));var f=[].slice.call(document.querySelectorAll('.main input,.main textarea')).filter(e=>Object.values(e.dataset).some(v=>/preis/.test(v))&&!e.disabled)[0];o.feld=!!f;if(f){f.focus();f.value='1.125';f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}));f.blur()}else{re.positionen[0].preis=1.125;touch(AR,{now:true});render()}await w(300);
      var t=totals(rec(AR.id).rechnung);o.t=[+rec(AR.id).rechnung.positionen[0].preis,t.total,t.mwstTotal,t.nettoTotal];o.txt=(document.querySelector('.main').innerText.match(/OMR\s?\d[\d.,'’]*/g)||[]);return o}""")
    soll(z['t'] == [1.125, 3.375, 0.161, 3.214], 'Eingegeben 3 × 1.125 (%s): Total 3.375, MWST 0.161, netto 3.214 %s' % ('im Feld' if z['feld'] else 'direkt', z['t'])); soll(any('3.375' in t for t in z['txt']) and all(re.search(r'\.\d{3}$', t.rstrip('.,')) for t in z['txt'] if '.' in t), 'Auf der Seite stehen alle Beträge mit drei Stellen %s' % z['txt'][:8])
    # Rechnung als PDF, dazu eine ältere mit zwei Stellen
    z = await g.js(r"""async()=>{var o={},a=rec(AR.id);a.status='abgeschlossen';a.rechnung.nr='R-00071';a.rechnung.versandt=1;a.rechnung.versandAt=Date.now();a.rechnung.versandLog=[{at:Date.now(),stufe:0,via:'E-Mail',to:'x'}];var d=makeDoc(a,'rechnung',null,{stufe:0,noMask:true});a.docs.push(d);touch(a,{now:true});o.snap=d.snap.g3;o.neu=(await pdfText(await docBytes(d))).join(' ');
      var b=newRec('auftrag',{nr:'00072',kundeId:KU.id,art:'bestellung',status:'abgeschlossen',docs:[],rechnung:{nr:'R-00072',datum:todayISO(),positionen:[{text:'Kabel',menge:3,preis:1.125,mw:'inkl'}],zahlungen:[]}});delete b.g3;b.rv=2;b.rechnung.firstExportAt=Date.now();b.rechnung.versandt=1;b.rechnung.versandAt=Date.now();touch(b,{now:true});g3Auftrag(b);var e=makeDoc(b,'rechnung',null,{stufe:0,noMask:true});delete e.snap.g3;b.docs=[e];touch(b,{now:true});o.alt=[g3Auftrag(b),totals(b.rechnung).total];o.altp=(await pdfText(await docBytes(e))).join(' ');return o}""")
    n = re.findall(r'(?<![\d.])\d+\.\d+(?![\d.])', re.sub(r'\d\d?\.\d\d?\.\d{4}', '', z['neu'])); soll(z['snap'] == 1 and '3.375' in z['neu'] and '0.161' in z['neu'] and '1.125' in z['neu'], 'Rechnung als PDF: 1.125, 3.375 und MWST 0.161 %s' % n[:9])
    soll(z['alt'][0] is False and z['alt'][1] == 3.39 and '3.39' in z['altp'] and '3.375' not in z['altp'], 'Eine früher mit zwei Stellen verschickte Rechnung behält ihr Total 3.39 (3 × 1.13), auch auf dem PDF %s' % z['alt'])
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),a=rec(AR.id);await bilOeffnen(null,true);var j=bilGjOf(todayISO());BIL.gj=j;bilGjEnsure(j);BU.P=null;o.v=buVorschlaege().filter(p=>/00071/.test(p.b)).map(p=>p.z.map(l=>[l.k,l.s||0,l.h||0]));
      a.rechnung.zahlungen=[{id:'z1',dt:todayISO(),betrag:3.375,quelle:'bank'}];a.rechnung.bezahltAt=Date.now();a.rechnung.bezahltAm=todayISO();touch(a,{now:true});BU.P=null;BU.an={};buVorschlaege().forEach(p=>{BU.an[p.wegk||p.k]=/00071/.test(p.b)?1:0});buBuchen();await w(80);o.bank=buSaldo('1020',todayISO());o.deb=buSaldo('1100',todayISO());o.diff=bilModellFuer(j).diff;o.csv=thCsv(j).split('\r\n').filter(x=>/00071/.test(x)).map(x=>x.split(';').slice(-3,-1).join(';'));navTo('dash');return o}""")
    soll(z['v'] and round(sum(l[1] for l in z['v'][0]), 3) == 3.375 and sorted(l[2] for l in z['v'][0] if l[2]) == [0.161, 3.214], 'Buchungsvorschlag 3.375 = 3.214 Erlös und 0.161 MWST %s' % z['v'][:1]); soll(z['bank'] == 3375 and z['deb'] == 0 and z['diff'] == 0, 'Zahlung gebucht: Bank 3.375, nichts mehr offen, die Bilanz geht auf %s' % [z['bank'], z['deb'], z['diff']]); soll(z['csv'] and all(re.fullmatch(r'\d+\.\d{3};OMR', x) for x in z['csv']), 'Treuhänder-Datei mit drei Stellen und OMR %s' % z['csv'][:3])
    # Jede Seite absuchen: nirgends ein Betrag mit nur zwei Stellen, kein Feld mit «0.00»
    r = await g.js(r"""async(seiten)=>{var o={n:0,F:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),SE=eval(seiten);for(var p of SE(KU.id,AR.id)){closeDialog();p[1]();await w(12);o.n++;document.querySelectorAll('.main details:not([open])').forEach(d=>d.open=true);document.querySelectorAll('.main .falt.zu').forEach(d=>d.classList.remove('zu'));var t=document.querySelector('.main').innerText.split('\n').filter(x=>!/00072/.test(x)).join('\n'),L=t.match(/OMR\s?[-−]?\d[\d'’,]*\.\d\d(?!\d)/g)||[];
        document.querySelectorAll('.main input[placeholder="0.00"]').forEach(e=>{if(e.offsetParent)L.push('Feld 0.00 '+(e.id||JSON.stringify(e.dataset)))});if(/NaN|undefined/.test(t))L.push('NaN/undefined');L.forEach(x=>{(o.F[x]=o.F[x]||[]).push(p[0])})}return o}""", SCHALTER_SEITEN)
    soll(r['n'] > 60 and not r['F'], 'Alle %d Seiten: kein Betrag und kein Feld mit nur zwei Stellen %s' % (r['n'], json.dumps(r['F'], ensure_ascii=False)[:900]))
    # Umzug nach Franken: neue Aufträge zwei Stellen, die alten bleiben bei drei
    z = await g.js(r"""async()=>{var o={},w=ms=>new Promise(r=>setTimeout(r,ms)),B=()=>(document.querySelector('.main').innerText.match(/(OMR|CHF)\s?\d[\d.,'’]*/g)||[]).slice(0,8);umzugDurchfuehren({stichtag:todayISO(),neu:{land:'CH',waehrung:'CHF',mwst:8.1,firma:'Franken Test'}});MUS_C.L=null;MUSL.v=null;await w(900);o.cur=[CUR(),gS(),chf(1.2345)];S.stack=[];go('auftrag',{id:AR.id,asec:'rech'});await w(300);o.alt=B();
      var c=newRec('auftrag',{nr:'00073',kundeId:KU.id,art:'bestellung',status:'offen',docs:[],rechnung:{datum:todayISO(),positionen:[{text:'Kabel',menge:3,preis:1.1,mw:'inkl'}],zahlungen:[]}});touch(c,{now:true});o.neu=totals(c.rechnung).total;S.stack=[];go('auftrag',{id:c.id,asec:'rech'});await w(300);o.neuT=B();navTo('dash');return o}""")
    soll(z['cur'] == ['CHF', 2, '1.23'] and any('3.375' in x and 'OMR' in x for x in z['alt']) and not any('CHF' in x and '3.37' in x for x in z['alt']), 'Nach dem Umzug in die Schweiz bleibt der alte Auftrag bei OMR 3.375 %s' % z['alt']); soll(z['neu'] == 3.3 and any('CHF' in x and '3.30' in x and '3.300' not in x for x in z['neuT']), 'Ein neuer Auftrag rechnet in Franken mit zwei Stellen %s' % z['neuT'])

async def startbild(neu):
    'Startbild: Beim Anmelden sprüht sich das Graffiti auf die Mauer, die Mauer bleibt beim Schieben stehen, hoch, quer und am Computer ist alles erreichbar, im Admin lässt es sich ausschalten'
    LAGE = "()=>{var l=document.querySelector('#app .lock'),r=e=>{var q=e&&e.getBoundingClientRect();return q?[Math.round(q.left),Math.round(q.top),Math.round(q.right),Math.round(q.bottom)]:null},b=document.querySelector('#stBild');return {k:l.className,karte:r(l.querySelector('.lock-card')),graf:b?r(b.querySelector('.stgraf')):null,pw:r(document.querySelector('#pw')),vg:r(document.querySelector('[data-act=\"forgot\"]')||document.querySelector('#lockBtn')),b:innerWidth,h:innerHeight,quer:document.documentElement.scrollWidth}}"
    SPRUNG = "()=>{window.LAGEN=[];var t0=performance.now();(function f(){var c=document.querySelector('.lock-card');if(c)LAGEN.push(Math.round(c.getBoundingClientRect().top));if(performance.now()-t0<2600)requestAnimationFrame(f)})();lockApp()}"
    for nm, br, ho, art in (('Handy hoch', 390, 844, 'wh'), ('Handy quer', 844, 390, 'wq'), ('Computer', 1280, 800, 'wb'), ('kleines Handy', 360, 640, 'wh')):
        g = await neu(br, still=False); await g.pg.set_viewport_size({'width': br, 'height': ho}); await g.pg.wait_for_timeout(200)
        soll(await g.js("()=>!!document.querySelector('#stBild canvas')&&!!document.querySelector('#app .lock.wand')"), '%s: Mauer steht schon beim allerersten Start' % nm); await g.firma_gruenden(); await g.pg.wait_for_timeout(700); soll(await g.js("()=>!document.querySelector('.stbild')&&!document.body.classList.contains('mitwand')&&!WAND.sp"), '%s: Nach dem Anmelden ist sie ganz weg' % nm)
        await g.js("lockApp()"); await g.warte("!!(document.querySelector('#pw')&&WAND.sp)"); z = await g.js(LAGE); await g.pg.wait_for_timeout(400)
        g_h = z['graf'][3] - z['graf'][1]; neben = z['karte'][0] >= z['graf'][2] - 12 if art != 'wh' else z['karte'][1] == 14 and z['karte'][3] > z['graf'][1] and abs((z['graf'][1] + z['graf'][3]) - z['h']) <= 4 and z['graf'][2] - z['graf'][0] >= min(z['b'], z['h'] / 2) - 2 and z['vg'][3] <= z['h']
        soll(art in z['k'].split() and neben and z['graf'][0] >= -2 and z['graf'][2] <= z['b'] + 2 and z['quer'] <= z['b'] and z['karte'][2] <= z['b'], '%s: %s %s' % (nm, 'Das Graffiti ist Hintergrund in der Mitte, die Anmeldung liegt oben darüber, und alles zum Anmelden ist ohne Schieben zu sehen' if art == 'wh' else 'Graffiti ganz im Bild, die Anmeldung daneben', z))
        await g.pg.locator('#pw').scroll_into_view_if_needed(); await g.pg.fill('#pw', PASSWORT); soll(await g.js("()=>{var b=document.querySelector('#lockBtn');b.scrollIntoView({block:'nearest'});var r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.bottom<=innerHeight+1&&b.contains(e)}"), '%s: Passwort und Knopf lassen sich erreichen' % nm)
        v = await g.js("()=>document.querySelector('.stgraf').getBoundingClientRect().top"); await g.js("()=>{var l=document.querySelector('.lock.wand');l.scrollTop=9999;document.scrollingElement.scrollTop=9999}"); await g.pg.wait_for_timeout(120); n = await g.js("()=>[document.querySelector('.stgraf').getBoundingClientRect().top,document.querySelector('.lock-card').getBoundingClientRect().top]"); soll(n[0] == v and (art == 'wb' or z['karte'][3] <= z['h'] or n[1] < z['karte'][1]), '%s: Beim Schieben bleibt die Mauer stehen, die Anmeldung wandert darüber %s' % (nm, [v, n]))
        await g.anmelden(); await g.pg.wait_for_timeout(600); soll(await g.js("()=>Auth.unlocked&&!document.querySelector('.stbild')"), '%s: angemeldet' % nm)
        if art == 'wh': await g.js(SPRUNG); await g.warte("!!document.querySelector('#pw')"); await g.pg.wait_for_timeout(2700); l = await g.js("()=>[...new Set(LAGEN)]"); soll(l == [14], '%s: Beim nächsten Mal steht die Karte sofort am selben Ort, nichts springt %s' % (nm, l))
        if art == 'wh':   # Tastatur offen: «Anmelden» bleibt zu sehen. Auf jeder anderen Seite liegt die Karte am selben Ort
            await g.pg.focus('#pw'); await g.pg.set_viewport_size({'width': br, 'height': int(ho * .57)}); await g.pg.wait_for_timeout(300); k = await g.js("()=>[document.querySelector('.lock-card').getBoundingClientRect().top,Math.round(document.querySelector('#lockBtn').getBoundingClientRect().bottom),innerHeight]"); await g.pg.set_viewport_size({'width': br, 'height': ho}); await g.pg.wait_for_timeout(300); o = {}
            for s in ('mehr', 'weg', 'update', 'team'): await g.js("s=>anmSeite(s)", s); await g.pg.wait_for_timeout(150); o[s] = await g.js("()=>Math.round(document.querySelector('.lock-card').getBoundingClientRect().top)")
            await g.js("()=>{LOCK.page=LOCK.vor=null;renderLock()}"); await g.pg.wait_for_selector('#pw'); soll(k[0] == 14 and k[1] <= k[2] and set(o.values()) == {14}, '%s: Mit offener Tastatur ist «Anmelden» zu sehen, und alle Seiten liegen am selben Ort %s' % (nm, [k, o])); await g.anmelden()
        await g.aus() if nm != 'Handy hoch' else None
        if nm == 'Handy hoch': h = g
    g = h
    # Mehrere Firmen: Die Zeile zum Wählen klebt nicht am Namen, und der Firmenname steht ganz da
    await g.js("()=>{window.FL=[fiListe,fiName];fiListe=function(){return [{i:1,name:'Beispiel Haustechnik und Söhne GmbH'},{i:2,name:'Muster Gartenbau'}]};fiName=function(x){return x.name}}"); M = []
    for b, h in ((360, 640), (390, 844), (844, 390), (1280, 800)):
        await g.pg.set_viewport_size({'width': b, 'height': h}); await g.js("lockApp()"); await g.warte("!!(document.querySelector('.fi-lock .ddsum')&&document.querySelector('#pw')&&WAND.sp)"); await g.pg.wait_for_timeout(500)
        M.append(await g.js("()=>{var r=q=>document.querySelector(q).getBoundingClientRect(),d=document.querySelector('.fi-lock .ddsum'),f=r('.fi-lock');return [innerWidth,Math.round(f.top-Math.max(r('.lock-brand').bottom,r('.lockvers').bottom)),d.scrollHeight<=d.clientHeight+3&&d.scrollWidth<=d.clientWidth+1,Math.round(r('#lockBtn').bottom)<=innerHeight]}")); await g.anmelden(); await g.pg.wait_for_timeout(400)
    soll(all(m[1] >= 5 and m[2] and m[3] for m in M), 'Mehrere Firmen: Die Zeile steht mit Abstand unter dem Logo, der Name ist ganz zu lesen, «Anmelden» ist zu sehen %s' % M); await g.js("()=>{fiListe=FL[0];fiName=FL[1]}"); await g.pg.set_viewport_size({'width': 390, 'height': 844}); await g.pg.wait_for_timeout(300)
    # Es sprüht sich selbst auf: zuerst leer, dann mehr, am Schluss vollständig; Antippen der Mauer sprüht nochmals
    await g.js("lockApp()"); await g.warte("!!(document.querySelector('#pw')&&WAND.sp)"); DECK = "()=>{var c=document.querySelector('#stBild canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,n=0;for(var i=3;i<d.length;i+=164)if(d[i]>150)n++;return n}"
    M = [];
    for t in (300, 1600, 4200, 7400): await g.js("t=>WAND.sp.stand(t)", t); M.append(await g.js(DECK))
    await g.js("()=>WAND.sp.ganz()"); M.append(await g.js(DECK)); soll(M[0] < M[1] * .3 and M[1] < M[2] < M[3] and M[4] * .9 < M[3] < M[4] * 1.12, 'Das Graffiti wächst beim Sprühen %s' % M)
    await g.js("()=>{document.querySelector('.lock.wand').scrollTop=0}"); await g.pg.mouse.click(200, 760); await g.pg.wait_for_timeout(500); soll(await g.js("()=>document.querySelector('#stBild canvas').dataset.stand") == 'laeuft', 'Ein Tipp auf die Mauer sprüht nochmals'); await g.warte("document.querySelector('#stBild canvas').dataset.stand==='fertig'", 40); soll(True, 'Danach steht es fertig da und braucht nichts mehr')
    # 5 Sekunden halten: Das Menü geht weg. Loslassen ändert nichts, der nächste Tipp holt es zurück und löst sonst nichts aus
    WEG = "()=>{var l=document.querySelector('#app .lock.wand');return !!l&&getComputedStyle(l).visibility==='hidden'}"; ORT = "q=>{var r=document.querySelector(q).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}"; mehr = await g.js(ORT, '[data-act="anm-mehr"]')
    await g.pg.mouse.move(200, 760); await g.pg.mouse.down(); await g.pg.wait_for_timeout(4400); a = await g.js(WEG); await g.pg.wait_for_timeout(1300); b = await g.js(WEG); s = await g.js("()=>document.querySelector('#stBild canvas').dataset.stand"); await g.pg.mouse.up(); await g.pg.wait_for_timeout(500); c = await g.js(WEG); soll([a, b, c, s] == [False, True, True, 'laeuft'], '5 Sekunden auf der Mauer halten: Das Menü geht weg, das Graffiti sprüht sich neu, Loslassen ändert nichts %s' % [a, b, c, s])
    await g.pg.mouse.click(*mehr); await g.pg.wait_for_timeout(600); soll(not await g.js(WEG) and await g.js("()=>document.querySelector('.lock h1').textContent==='Anmelden'&&!LOCK.page"), 'Antippen holt das Menü zurück, der Knopf darunter löst nicht aus'); 
    x = await g.js("async()=>{SCHAU.ms=300;var l=document.querySelector('.lock.wand'),e=(z,t)=>z.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,clientX:200,clientY:760,button:0,pointerType:'touch'}));e(l,'pointerdown');await new Promise(r=>setTimeout(r,600));e(l,'pointerup');var da=SCHAU.an;e(document.body,'pointerdown');e(document.body,'pointerup');document.querySelector('[data-act=\"anm-mehr\"]').click();await new Promise(r=>setTimeout(r,900));SCHAU.ms=5000;return [da,SCHAU.an,LOCK.page||'']}"); soll(x == [True, False, ''], 'Mit dem Finger auch nicht: Der Klick, der dem Tipp folgt, zählt nicht %s' % x)
    await g.pg.mouse.click(*mehr); await g.pg.wait_for_timeout(500); soll(await g.js("()=>document.querySelector('.lock h1').textContent") == 'Mehr', 'Danach gehen die Knöpfe wieder'); await g.js("()=>{SCHAU.ms=500;SCHAU.lang=1500}")
    await g.pg.mouse.move(*(await g.js(ORT, '[data-act="reset-ask"]'))); await g.pg.mouse.down(); await g.pg.wait_for_timeout(900); a = await g.js(WEG); await g.pg.mouse.move(200, 780); await g.pg.mouse.up(); await g.pg.mouse.down(); await g.pg.wait_for_timeout(200); await g.pg.mouse.move(200, 730); await g.pg.wait_for_timeout(700); b = await g.js(WEG); await g.pg.mouse.up(); soll([a, b] == [False, False], 'Auf einem Knopf oder beim Wischen geschieht nichts %s' % [a, b])
    hold = "async()=>{var l=document.querySelector('.lock.wand'),e=(t,x)=>l.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,clientX:200,clientY:x||760,button:0,pointerType:'touch'}));e('pointerdown');await new Promise(r=>setTimeout(r,800));e('pointerup');return document.body.classList.contains('schau')}"
    a = await g.js(hold); await g.pg.wait_for_timeout(1900); b = await g.js(WEG); c = await g.js(hold); await g.pg.keyboard.press('Escape'); await g.pg.wait_for_timeout(500); d = [await g.js(WEG), await g.js("()=>document.querySelector('.lock h1').textContent")]; e = await g.js(hold); f = await g.js("()=>zrSchritt()"); await g.pg.wait_for_timeout(500); h = await g.js(WEG); soll([a, b, c, d, e, f, h] == [True, False, True, [False, 'Mehr'], True, True, False], 'Es kommt auch von selbst, mit einer Taste und mit «Zurück» wieder %s' % [a, b, c, d, e, f, h])
    await g.js("()=>{LOCK.page=LOCK.vor=null;renderLock()}"); await g.pg.wait_for_selector('#pw'); await g.anmelden(); await g.pg.wait_for_timeout(600); await g.pg.mouse.move(200, 600); a = await g.js("async()=>{var m=document.querySelector('.main'),e=t=>m.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,clientX:200,clientY:600,button:0,pointerType:'touch'}));e('pointerdown');await new Promise(r=>setTimeout(r,900));e('pointerup');return document.body.classList.contains('schau')||SCHAU.an}"); soll(a is False, 'In der App selbst geschieht beim Halten nichts'); await g.js("()=>{SCHAU.ms=5000;SCHAU.lang=20000;lockApp()}"); await g.warte("!!(document.querySelector('#pw')&&WAND.sp)")
    # Tastatur: Das Bild wird niedriger, die Mauer springt nicht
    v = await g.js("()=>document.querySelector('.stgraf').getBoundingClientRect().width"); await g.pg.focus('#pw'); await g.pg.set_viewport_size({'width': 390, 'height': 480}); await g.pg.wait_for_timeout(300); soll(await g.js("()=>document.querySelector('.stgraf').getBoundingClientRect().width") == v, 'Geht die Tastatur auf, bleibt die Mauer, wie sie ist'); await g.pg.set_viewport_size({'width': 390, 'height': 844}); await g.anmelden()
    # Admin: still, aus, wieder an; gilt vor der Anmeldung und auf dem zweiten Gerät
    ADM = "()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir='fa';S.admSub='grafik';render()}"; await g.js(FIRMA_DA); await g.js(ADM); await g.pg.wait_for_timeout(300); soll(await g.js("()=>[].map.call(document.querySelectorAll('#stbKarte [data-act=\"stb-wahl\"]'),b=>b.textContent+(b.getAttribute('aria-pressed')==='true'?'*':'')).join()") == 'Bewegt*,Still,Aus', 'Admin › Firma › Grafische Elemente › Startbild: bewegt, still oder aus')
    await g.js("()=>document.querySelector('[data-act=\"stb-zeig\"]').click()"); await g.pg.wait_for_timeout(900); a = await g.js("()=>!!document.querySelector('.stbild.zeig canvas')"); await g.pg.mouse.click(200, 400); await g.pg.wait_for_timeout(150); soll(a and await g.js("()=>!document.querySelector('.stbild')&&S.admSub==='grafik'"), '«Ansehen» zeigt es, Antippen schliesst')
    for w, erw in (('still', 'fertig'), ('aus', None), ('bewegt', 'laeuft')):
        await g.js(ADM); await g.js("w=>document.querySelector('[data-act=\"stb-wahl\"][data-v=\"'+w+'\"]').click()", w); await g.js("lockApp()"); await g.warte("!!document.querySelector('#pw')"); await g.pg.wait_for_timeout(500); await g.pg.reload(); await g.warte("!!document.querySelector('#pw')"); await g.pg.wait_for_timeout(900)
        soll(await g.js("()=>{var c=document.querySelector('#stBild canvas');return c?c.dataset.stand||'':null}") == erw and (erw is not None or await g.js("()=>document.querySelector('.lock').className==='lock'")), '«%s» gilt auch nach einem Neustart, vor der Anmeldung' % w); await g.anmelden()
    soll(await g.js("()=>{var a=Auth.user;try{Auth.user={id:'x',name:'M',role:'user'};return stbWahl()==='bewegt'&&!/stb-wahl/.test(einstHTML())}finally{Auth.user=a}}"), 'Mitarbeitende sehen das Bild, die Wahl hat nur der Admin')
    await g.pg.emulate_media(reduced_motion='reduce'); await g.js("lockApp()"); await g.warte("!!(document.querySelector('#pw')&&WAND.sp)"); await g.pg.wait_for_timeout(300); soll(await g.js("()=>document.querySelector('#stBild canvas').dataset.stand") == 'fertig', 'Wer am Gerät Bewegungen ausgeschaltet hat, sieht das fertige Bild')
    # Jede Sprache hat ihren eigenen Spruch, und alles davon liegt im Bild
    z = await g.js("""()=>{var o=[];APP_LANGS.forEach(function(x){var l=x[0],s=STB_TXT.L[l];if(!s){o.push(l+' fehlt');return}var q=stbSatz(l),n=0,aus=0;s.b.forEach(function(b){if(b.length<4)return;n++;[[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]]].forEach(function(p){p=q.px(p[0],p[1]);if(p[0]<30||p[0]>1170||p[1]<30||p[1]>1312)aus++})});var e=q.px(s.e[0],s.e[1]);if(s.w.length!==4||n<9||aus||!(s.g[4].length>=15)||!s.s.length||e[0]<30||e[0]>1170||e[1]>1290)o.push([l,s.w.length,n,aus,s.g[4].length,e].join(' '))});return [APP_LANGS.length,new Set(APP_LANGS.map(x=>JSON.stringify([(STB_TXT.L[x[0]]||{}).w,(STB_TXT.L[x[0]]||{}).g]))).size,o]}"""); soll(z[0] == 33 and z[1] == 33 and not z[2], 'Alle 33 Sprachen haben ihren eigenen Spruch, ganz im Bild %s' % z)
    # Andere Sprache: Der Spruch kommt in dieser Sprache neu; auch von rechts nach links steht nichts übereinander
    await g.pg.set_viewport_size({'width': 844, 'height': 390})
    for l in ('en', 'ar', 'ja', 'de'):
        await g.js("l=>{lsSet('davidsapp.uilang',l);document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';return renderLock()}", l); await g.warte("(document.querySelector('#stBild canvas')||{dataset:{}}).dataset.spruch==='%s'" % l, 10); await g.pg.wait_for_timeout(400); z = await g.js(LAGE); frei = z['karte'][0] >= z['graf'][2] - 12 or z['karte'][2] <= z['graf'][0] + 12; soll(frei and z['karte'][2] <= z['b'] and z['karte'][0] >= 0, 'Sprache «%s»: eigener Spruch, quer steht die Anmeldung daneben %s' % (l, z))
    k = await neu(390, still=False); await k.js("()=>{localStorage.removeItem('davidsapp.uilang')}"); await k.pg.reload(); await k.pg.wait_for_selector('#sprOk', timeout=60000); L = []
    for l in ('fr', 'pl'): await k.pg.click('.sprgrid [data-spr="%s"], button[data-spr="%s"]' % (l, l)); await k.pg.wait_for_timeout(900); L.append(await k.js("()=>document.querySelector('#stBild canvas').dataset.spruch"))
    soll(L == ['fr', 'pl'], 'Beim allerersten Start: Sprache angetippt, und die Mauer spricht sie %s' % L)

async def hintergrund(neu):
    'Farben und Hintergrund: hell oder dunkel, Farbe und Hintergrund stehen zusammen; eigenes Bild nur, wenn der Admin es erlaubt, und es bleibt auf dem Gerät'
    def foto(p, b, h, f):
        import struct, zlib
        z = b''.join((b'\0' + b''.join(bytes(((f[0] + i * 47 + j * 31) % 256, (f[1] + i * 29 + j * 83) % 256, (f[2] + i * 71 + j * 13) % 256)) * 60 for i in range(b // 60))) * 60 for j in range(h // 60)); c = lambda n, d: struct.pack('>I', len(d)) + n + d + struct.pack('>I', zlib.crc32(n + d)); open(p, 'wb').write(b'\x89PNG\r\n\x1a\n' + c(b'IHDR', struct.pack('>IIBBBBB', b, h, 8, 2, 0, 0, 0)) + c(b'IDAT', zlib.compress(z, 6)) + c(b'IEND', b'')); return p
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); rot = foto(os.path.join(g.ordner, 'rot.png'), 2400, 3180, (190, 60, 50)); gruen = foto(os.path.join(g.ordner, 'gruen.png'), 1200, 900, (40, 140, 70)); kaputt = os.path.join(g.ordner, 'kaputt.jpg'); open(kaputt, 'w').write('kein Bild')
    await g.js("()=>navTo('einst')"); await g.pg.wait_for_timeout(300); z = await g.js("()=>{var k=document.querySelector('#farbKarte'),t=[].map.call(k.querySelectorAll('.lab'),x=>x.textContent);return [k.querySelector('h2').textContent.trim(),t,[].map.call(k.querySelectorAll('[data-act=\"theme\"]'),x=>x.textContent).join(),k.querySelectorAll('.bgsw').length,[].map.call(document.querySelectorAll('.main h2'),x=>x.textContent.trim()).filter(x=>/Darstellung|Sperre|sperren/.test(x)).join()]}")
    soll(z == ['Farben und Hintergrund', ['Bildmodus', 'Farbe', 'Hintergrund beim Anmelden'], 'Hell,Dunkel,Regenbogen,Wie Gerät', 8, 'Automatisch sperren'], 'Einstellungen: ein Kästchen für Bildmodus, Farbe und Hintergrund, das Sperren steht für sich %s' % z)
    WAHL = "()=>[].map.call(document.querySelectorAll('#hgWahl .hgz'),b=>b.querySelector('.zl-t>span').textContent+(b.getAttribute('aria-pressed')==='true'?'*':'')).join()"; soll(await g.js(WAHL) == 'Wie die Firma*,Graffiti,Eigenes Bild,Kein Bild', 'Am Anfang gilt, was die Firma zeigt')
    async def waehle(datei, akt='[data-act="hg-wahl"][data-v="bild"]'):
        async with g.pg.expect_file_chooser() as f: await g.js("s=>document.querySelector('#hgWahl '+s).click()", akt)
        await (await f.value).set_files(datei); await g.pg.wait_for_timeout(900)
    await waehle(kaputt); soll(await g.js(WAHL) == 'Wie die Firma*,Graffiti,Eigenes Bild,Kein Bild' and not await g.js("hgBild()"), 'Eine kaputte Datei ändert nichts')
    await waehle(rot); z = await g.js("()=>[hgBild().length,hgEigen(),stbWahl()]"); soll(await g.js(WAHL) == 'Wie die Firma,Graffiti,Eigenes Bild*,Kein Bild' and 2000 < z[0] < 1000000 and z[1:] == ['bild', 'bild'], 'Eigenes Bild gewählt, verkleinert abgelegt %s' % z)
    # Das Bild bleibt auf dem Gerät: nicht in den Daten, nicht im Backup, nicht in der zweiten Kopie
    soll(await g.js("async()=>{var k=hgBild().slice(4000,4300),d=JSON.stringify(Array.from(Store.cases.values()));return d.indexOf(k)<0&&JSON.stringify(kopMerker()).indexOf(k)<0&&JSON.stringify(await DB.all('meta')).indexOf(k)<0&&JSON.stringify(allLive()).indexOf(k)<0}"), 'Es steht in keinem Datensatz, in keinem Backup und in keiner Kopie')
    # hinter den Seiten, blass
    soll(not await g.js("!!document.querySelector('#eigBild')"), 'Hinter den Seiten zeigt es sich erst auf Wunsch'); await g.js("()=>document.querySelector('[data-hgseiten]').click()"); z = await g.js("()=>{var e=document.querySelector('#eigBild'),c=getComputedStyle(e);return [+c.opacity,c.pointerEvents,c.zIndex,c.backgroundImage.length>2000]}"); soll(z[0] <= .25 and z[1:] == ['none', '-1', True], 'Dann liegt es ganz blass hinter allem %s' % z)
    # Anmeldung: hoch, quer, Computer, auch nach einem Neustart
    await g.js("lockApp()"); await g.warte("!!document.querySelector('#pw')")
    for nm, b, h in (('hoch', 390, 844), ('quer', 844, 390), ('Computer', 1280, 800)):
        await g.pg.set_viewport_size({'width': b, 'height': h}); await g.pg.reload(); await g.warte("!!document.querySelector('#pw')"); await g.pg.wait_for_timeout(500)
        z = await g.js("()=>{var d=document.querySelector('#stBild'),l=document.querySelector('.lock'),k=l.querySelector('.lock-card').getBoundingClientRect(),b=document.querySelector('#lockBtn');b.scrollIntoView({block:'nearest'});var r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return [d.classList.contains('foto'),!!d.querySelector('canvas'),l.classList.contains('foto'),k.left>=0&&k.right<=innerWidth,b.contains(e),!!document.querySelector('#eigBild'),document.documentElement.scrollWidth<=innerWidth]}"); soll(z == [True, False, True, True, True, False, True], '%s: das eigene Bild steht hinter der Anmeldung, alles ist erreichbar %s' % (nm, z))
    await g.pg.set_viewport_size({'width': 412, 'height': 900}); await g.anmelden(); soll(await g.js("!!document.querySelector('#eigBild')&&!document.querySelector('.stbild')"), 'Nach dem Anmelden ist es wieder blass hinter den Seiten')
    # Mitarbeitende: nur, wenn der Admin es erlaubt. Der Schalter ist am Anfang aus
    MIT = "async f=>{var a=Auth.user;try{Auth.user={id:'u-x1',name:'Mia',role:'user'};return await eval('('+f+')')()}finally{Auth.user=a}}"; z = await g.js(MIT, "()=>{lsSet(hgK('bild'),lsGet('servicemappe.hgbild.'+settingsUid));lsSet(hgK('wahl'),'bild');return [/hgWahl/.test(einstHTML()),stbWahl()]}".replace('settingsUid', "'%s'" % await g.js("Auth.user.id"))); soll(z == [False, 'bewegt'], 'Ohne Erlaubnis sehen Mitarbeitende keine Wahl, und es gilt das Bild der Firma %s' % z)
    await g.js("()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir='fa';S.admSub='grafik';render()}"); await g.pg.wait_for_timeout(300); soll(await g.js("()=>document.querySelector('[data-hgfrei]').checked") is False, 'Admin › Firma › Grafische Elemente › Startbild: Der Schalter ist am Anfang aus'); await g.js("()=>document.querySelector('[data-hgfrei]').click()"); z = await g.js(MIT, "()=>[/hgWahl/.test(einstHTML()),stbWahl()]"); soll(z == [True, 'bild'], 'Mit Erlaubnis wählen sie selbst %s' % z)
    await g.js("()=>document.querySelector('[data-hgfrei]').click()"); soll(await g.js(MIT, "()=>stbWahl()") == 'bewegt', 'Nimmt der Admin sie zurück, gilt wieder die Firma')
    # anderes Bild, löschen, kein Bild
    await g.js("()=>navTo('einst')"); await g.pg.wait_for_timeout(300); v = await g.js("hgBild().length"); await waehle(gruen, '[data-act="hg-bild"]'); soll(await g.js("hgBild().length") != v, 'Anderes Bild gewählt'); await g.js("()=>document.querySelector('[data-act=\"hg-weg\"]').click()"); await g.pg.wait_for_timeout(250); await g.js("()=>document.getElementById('wegJa').click()"); await g.pg.wait_for_timeout(250); soll(await g.js(WAHL) == 'Wie die Firma*,Graffiti,Eigenes Bild,Kein Bild' and await g.js("()=>!hgBild()&&!document.querySelector('#eigBild')&&lsGet('servicemappe.startbild')==='bewegt'"), 'Gelöscht: Es ist ganz weg, wieder wie die Firma')
    await g.js("()=>document.querySelector('[data-act=\"hg-wahl\"][data-v=\"aus\"]').click()"); await g.js("lockApp()"); await g.warte("!!document.querySelector('#pw')"); soll(await g.js("()=>!document.querySelector('.stbild')&&document.querySelector('.lock').className==='lock'"), '«Kein Bild»: die ruhige Seite'); await g.anmelden()
    # Gerät leeren nimmt auch das Bild mit
    await g.js("()=>navTo('einst')"); await g.pg.wait_for_timeout(300); await waehle(rot); await g.js("()=>{geraetLeeren()}"); await g.pg.wait_for_timeout(2500); await g.warte("!!document.querySelector('[data-act=\"oeff-neu-team\"], #sprOk')", 60); soll(await g.js("()=>!Object.keys(localStorage).some(k=>/hgbild|hgwahl|hgseiten/.test(k))&&!document.querySelector('.stbild.foto')"), 'Gerät leeren: Das eigene Bild ist mit weg')

async def schnittstellen(neu):
    'Shop & Schnittstellen: eigene Kachel, jede Verbindung eine Zeile mit ihrem Stand; Bestellungen aus dem Shop übersichtlich, auf Wunsch gleich als Auftrag und ab Lager; ausschaltbar; Umsteigen steht für sich'
    g = await neu(427); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js('()=>{pfServer=function(){return true}}'); OBEN = "()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir=null;S.admSub=null;render()}"; SEITE = "()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir=null;S.admSub='schnitt';render()}"
    KACHEL = "()=>{var b=document.querySelector('.main [data-act=\"adm-tile\"][data-t=\"schnitt\"]');return b?b.innerText.replace(/\\s+/g,' ').trim():''}"; ZEILEN = "()=>{var o={};document.querySelectorAll('.shseite .zlz').forEach(b=>{if(b.closest('.shbsp'))return;var w=b.querySelector('.zl-w');o[b.querySelector('.zl-t>span').textContent.trim()]=[b.dataset.act||(b.querySelector('input')?'schalter':'-'),w?w.textContent.trim():'',!!b.disabled]});return o}"
    await g.js(OBEN); await g.pg.wait_for_timeout(200); k = await g.js(KACHEL); soll(k.startswith('Shop & Schnittstellen') and 'Onlineshop' in k, 'Admin: eigene Kachel «%s»' % k); await g.js("()=>document.querySelector('.main [data-act=\"adm-tile\"][data-t=\"schnitt\"]').click()"); await g.pg.wait_for_timeout(300); z = await g.js(ZEILEN)
    erw = {'WooCommerce': ['eg-shop', 'nicht verbunden', False], 'Shopify': ['eg-shop', 'nicht verbunden', False], 'Kontaktformular': ['eg-form', 'aus', False], 'Online-Termine': ['tm-dlg', 'aus', True], 'Bestellungen gleich als Auftrag übernehmen': ['schalter', '', False], 'Lager gleich abbuchen': ['schalter', '', False], 'Zahlungen einlesen': ['sh-zu', '', False], 'E-Rechnung': ['sh-zu', 'UBL', False], 'Für den Treuhänder': ['sh-zu', '', False], 'Termine als Kalenderdatei': ['um-x', 'ICS', False], 'Kunden als Adressbuch': ['um-x', 'vCard', False], 'Eigener Webspace': ['sh-zu', 'nicht eingerichtet', False]}
    f = {x: z.get(x) for x, y in erw.items() if z.get(x) != y}; soll(not f, 'Jede Verbindung ist eine Zeile, rechts steht ihr Stand %s' % f)
    # Beispiel: nur zum Anschauen
    await g.js("()=>document.querySelector('.shseite [data-act=\"sh-bsp\"]').click()"); await g.pg.wait_for_timeout(200); t = await g.text(); await g.js("()=>closeDialog()"); soll('Beispiel' in t and 'Anna Muster' in t and '119' in t and await g.js("()=>!recs('eingang').length&&!recs('kunde').some(k=>k.nachname==='Muster'&&k.vorname==='Anna')&&document.querySelector('.shbsp').innerText.indexOf('Beispiel')>=0"), 'Ohne Shop zeigt ein Beispiel, wie Bestellungen aussehen; gespeichert wird nichts')
    # Ohne Webspace: Die App führt zuerst dorthin
    await g.js("()=>document.querySelector('.shseite [data-act=\"eg-shop\"][data-typ=\"woo\"]').click()"); await g.pg.wait_for_timeout(200); t = await g.text(); await g.js("()=>document.querySelector('#scrim [data-act=\"sh-zu\"]').click()"); await g.pg.wait_for_timeout(700); soll('Zuerst der eigene Webspace' in t and await g.js("()=>S.admSub") == 'geraete', 'Ohne eigenen Webspace führt «WooCommerce» zuerst dorthin')
    for v, wo in (('zahl', 'rechnungswesen'), ('ubl', 'rechnungswesen'), ('th', 'bilanz')):
        await g.js(SEITE); await g.js("v=>document.querySelector('.shseite [data-act=\"sh-zu\"][data-v=\"'+v+'\"]').click()", v); await g.pg.wait_for_timeout(500); soll(await g.js("()=>S.admSub") == wo, '«%s» öffnet %s' % (v, wo))
    # Verbunden: Stand, Zahlen, Liste
    await g.js("()=>{egSetzen(s=>{s.shops={woo:{url:'https://shop.example.org',api:1,am:Date.now()}};s.eingang={aktiv:true,priv:'p',kid:'k'}})}"); B = "(n,x)=>{var d=Object.assign({art:'bestellung',shop:'woo',id:String(n),nr:'#'+n,quelle:'shop.example.org',am:new Date().toISOString(),waehrung:'CHF',total:119,bezahlt:true,zahlart:'Karte',kunde:{vorname:'Vera',nachname:'Neu'+n,strasse:'Weg 3',plz:'8000',ort:'Zürich',land:'CH',email:'v'+n+'@example.org'},pos:[{name:'Kabel',sku:'A-100',menge:2,preis:45,total:90},{name:'Halter',sku:'B-200',menge:1,preis:29,total:29}]},x||{});return egSpeichern({id:'e'+n,am:Math.floor(Date.now()/1000)},d)}"
    soll(await g.js("async()=>{var ok=(%s)(1001);await shAuto();return ok}" % B), 'Eine Bestellung kommt herein'); await g.js(SEITE); await g.pg.wait_for_timeout(200); z = await g.js(ZEILEN); soll(z['WooCommerce'][1] == 'verbunden' and z['Shopify'][1] == 'nicht verbunden' and z['Kontaktformular'][1] == 'eingeschaltet' and [z['Neu'][1], z['In Arbeit'][1], z['Erledigt'][1]] == ['1', '0', '0'] and '119.00' in z['Dieser Monat'][1] and not await g.js("!!document.querySelector('.shbsp')"), 'Verbunden: Der Stand stimmt, die Bestellung zählt unter «Neu» %s' % {x: z[x][1] for x in ('WooCommerce', 'Shopify', 'Neu', 'In Arbeit', 'Erledigt', 'Dieser Monat')})
    await g.js(OBEN); await g.pg.wait_for_timeout(150); k = await g.js(KACHEL); soll('Verbunden: WooCommerce' in k and '1' in k, 'Die Kachel zeigt, was verbunden ist und wie viele warten «%s»' % k)
    await g.js(SEITE); await g.js("()=>document.querySelector('.shseite [data-act=\"sh-liste\"][data-v=\"neu\"]').click()"); await g.pg.wait_for_timeout(200); t = await g.text(); await g.js("()=>closeDialog()"); soll('Aus dem Shop: Neu' in t and '#1001' in t, 'Antippen öffnet die Liste')
    # Gleich übernehmen und ab Lager: genau einmal; Testbestellungen nie
    await g.js("()=>{lagerBuchen('A-100',10,'Start');['auto','lager'].forEach(k=>document.querySelector('[data-shopt=\"'+k+'\"]').click())}"); n = await g.js("()=>recs('auftrag').length"); z = await g.js("async()=>{(%s)(1002);(%s)(1003,{test:true});await shAuto();await shAuto();await Local.flushAll();var r=recs('eingang').filter(x=>x.d.nr==='#1002')[0],a=rec(r.auftragId),t=recs('eingang').filter(x=>x.d.nr==='#1003')[0];return [recs('auftrag').length,!!a,r.status!=='neu',lagerZahl('A-100'),lagerZahl('B-200'),shLager(r),lagerZahl('A-100'),t.status,shStand(r)]}" % (B, B))
    soll(z == [n + 1, True, True, 8, None, 0, 8, 'neu', 'arbeit'], 'Mit Schalter: Die Bestellung ist gleich ein Auftrag, 2 Stück sind vom Lager, nichts doppelt; eine Testbestellung bleibt liegen %s' % z)
    await g.js(SEITE); z = await g.js(ZEILEN); soll([z['Neu'][1], z['In Arbeit'][1]] == ['2', '1'], 'Danach steht sie unter «In Arbeit» %s' % [z['Neu'], z['In Arbeit']]); await g.js("()=>{var r=recs('eingang').filter(x=>x.d.nr==='#1002')[0],a=rec(r.auftragId);a.status='abgeschlossen';a.closedAt=Date.now();touch(a,{now:true});stay()}"); z = await g.js(ZEILEN); soll([z['In Arbeit'][1], z['Erledigt'][1]] == ['0', '1'], 'Ist der Auftrag abgeschlossen, steht sie unter «Erledigt»')
    # Ausschalten: nicht, solange etwas verbunden ist
    BED = "()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir='fa';S.admSub='bedarf';render()}"; AUS = "()=>{var c=document.querySelector('[data-bedarf=\"shop\"]');c.click();return [document.querySelector('[data-bedarf=\"shop\"]').checked,braucht('shop')]}"; await g.js(BED); z = await g.js(AUS); soll(z == [True, True], 'Solange ein Shop verbunden ist, lässt sich der Bereich nicht ausschalten %s' % z)
    await g.js("()=>egSetzen(s=>{s.shops={};s.eingang={}})"); await g.js(BED); z = await g.js(AUS); await g.js(OBEN); await g.pg.wait_for_timeout(150); k = await g.js(KACHEL); await g.js(SEITE); c = await g.js("()=>[].map.call(document.querySelectorAll('.shseite .card'),x=>x.id).join()"); soll(z == [False, False] and k.startswith('Schnittstellen') and c == 'shBank,shKal' and await g.js("()=>egNeuZahl()===0&&egListeHTML()===''"), 'Ausgeschaltet: Shop und Webseite sind weg, Bank, Kasse und Kalender bleiben «%s» %s' % (k, c))
    await g.js("()=>bedarfSetzen(b=>{b.shop=true})")
    # Umsteigen steht für sich; Mitarbeitende haben beides nicht
    await g.js("()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir='dat';S.admSub=null;render()}"); await g.pg.wait_for_timeout(150); z = await g.js("()=>{var b=document.querySelector('.main [data-act=\"adm-tile\"][data-t=\"umstieg\"]');return b?b.innerText.replace(/\\s+/g,' ').trim():''}"); await g.js("()=>document.querySelector('.main [data-act=\"adm-tile\"][data-t=\"umstieg\"]').click()"); await g.pg.wait_for_timeout(200); soll(z.startswith('Umsteigen') and 'Schnittstellen' not in z and await g.js("()=>!document.querySelector('.main .shseite')&&!!document.querySelector('.main [data-act=\"adm-tile\"][data-t=\"schnitt\"]')"), 'Umsteigen steht für sich bei «Daten & Archiv» und verweist auf die Schnittstellen «%s»' % z)
    soll(await g.js("()=>{var a=Auth.user;try{Auth.user={id:'x',name:'M',role:'user'};return egVerbindenHTML()===''}finally{Auth.user=a}}"), 'Mitarbeitende haben die Seite nicht')

ABGESCHNITTEN = r"""()=>{var o=[],W=[].slice.call(document.querySelectorAll('#scrim,#scrim *'));if(!W.length)W=[].slice.call(document.querySelectorAll('#app *'));
 function n(e){return e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')}
 W.forEach(function(e){var c=getComputedStyle(e);if(!/hidden|clip/.test(c.overflowY)||e.clientHeight<6||e.scrollHeight<=e.clientHeight+8||c.webkitLineClamp!=='none'||c.textOverflow==='ellipsis'||/^(svg|canvas|textarea)$/i.test(e.tagName)||e.closest('svg'))return;
  var r=e.getBoundingClientRect(),K=[].slice.call(e.querySelectorAll('button,input,select,textarea,a,label,summary,p,td,li')).filter(function(k){if(!k.offsetParent)return false;var q=k.getBoundingClientRect();if(q.height<4||q.width<4||q.top<r.bottom-3)return false;var p=k.parentElement;while(p&&p!==e){if(/auto|scroll/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+2)return false;p=p.parentElement}return true});
  if(K.length)o.push(n(e)+' verdeckt '+K.length+' z.B. «'+(K[K.length-1].textContent||K[K.length-1].id||'').trim().slice(0,30)+'»')});
 var d=document.querySelector('#scrim .dialog');if(d){var R=d.getBoundingClientRect();[].forEach.call(d.querySelectorAll('button,input,select,textarea'),function(k){if(!k.offsetParent)return;var q=k.getBoundingClientRect();if(q.width<4)return;if(q.right>R.right+2||q.left<R.left-2){var p=k.parentElement;while(p&&p!==d){if(/auto|scroll/.test(getComputedStyle(p).overflowX)&&p.scrollWidth>p.clientWidth+2)return;p=p.parentElement}o.push('seitlich hinaus: '+n(k)+' '+(k.textContent||'').trim().slice(0,24))}});
  if(R.bottom>innerHeight+2||R.top<-2)o.push('Fenster ragt hinaus '+Math.round(R.top)+'–'+Math.round(R.bottom));if(R.height<110&&d.scrollHeight>R.height+40)o.push('Fenster zu klein '+Math.round(R.height))}
 var t=(d||document.querySelector('.main')||document.body).innerText;var m=t.match(/.{0,20}(undefined|NaN|\[object |Infinity).{0,20}/);if(m)o.push('Text «'+m[0].replace(/\s+/g,' ')+'»');return o}"""
TIPPEN = r"""async seiten=>{/* In jedes Feld tippen: Liegt es im sichtbaren Streifen frei, oder verdeckt es etwas? */
 var P=eval(seiten)(recs('kunde')[0].id,recs('auftrag')[0].id),w=ms=>new Promise(r=>setTimeout(r,ms)),o={n:0,F:{}};
 var E=recs('einsatz')[0];if(E)P.push(['servicegang',()=>{S.stack=[];go('auftrag',{id:E.auftragId});go('einsatz',{eid:E.id,id:E.auftragId})}]);
 for(var p of P){try{closeDialog()}catch(e){}try{p[1]()}catch(e){continue}await w(50);document.querySelectorAll('.main .falt.zu').forEach(d=>d.classList.remove('zu'));document.querySelectorAll('.main details:not([open])').forEach(d=>d.open=true);await w(20);
  var R=document.querySelector('#scrim .dialog')||document,L=[].filter.call(R.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color]):not([type=range]),textarea'),e=>e.offsetParent&&e.offsetHeight>10&&!e.disabled).slice(0,4);
  for(var e of L){for(var d=e.closest('details:not([open])');d;d=d.parentElement.closest('details:not([open])'))d.open=true;await w(20);e.focus({preventScroll:true});e.scrollIntoView({block:'nearest'});await w(12);if(!e.offsetParent)continue;
   var r=e.getBoundingClientRect(),m=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0)),h=document.elementFromPoint(r.left+Math.min(40,r.width/2),Math.max(r.top,0)+m/2);o.n++;
   if(r.width<Math.min(110,innerWidth*.12)&&e.type!=='number'&&!e.closest('table,.grid,[style*="width"]')||m<Math.min(r.height,40)*.6||!(h===e||h&&h.contains(e)&&h.tagName==='LABEL'))(o.F[p[0]]=o.F[p[0]]||[]).push((e.id||e.dataset.k||e.dataset.nk||e.placeholder||e.type)+' '+Math.round(r.top)+'–'+Math.round(r.bottom)+' unter '+(h?h.tagName+'.'+String(h.className).slice(0,20):'–'))}}
 try{closeDialog()}catch(e){}return o}"""
async def wischen(neu):
    'Mit dem Finger: Fenster, Listen und Seiten lassen sich hoch und quer bis ans Ende schieben; in keinem Fenster ist etwas abgeschnitten oder ragt hinaus; nirgends steht «undefined»'
    if BROWSER in ('webkit', 'firefox'): soll(True, 'Echte Fingerbewegungen prüft nur Chromium'); return
    g = await neu(390); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); c = await g.ctx.new_cdp_session(g.pg); await c.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 5})
    LAGE = "()=>{var d=document.querySelector('#scrim .dialog'),m=d||document.querySelector('.main');if(!m)return null;var q=m.getBoundingClientRect(),r=e=>/auto|scroll/.test(getComputedStyle(e).overflowY);if(!r(m))m=document.scrollingElement;return {x:q.left+q.width/2,o:Math.max(q.top,60),u:Math.min(q.bottom,innerHeight-(d?0:80)),rest:Math.round(m.scrollHeight-m.clientHeight-m.scrollTop),ganz:m.scrollHeight-m.clientHeight}}"
    async def bisans():
        alt = None; nix = 0
        for i in range(60):
            v = await g.js(LAGE)
            if not v: return 'kein Fenster'
            if v['rest'] <= 12: return ''
            nix = nix + 1 if v['rest'] == alt else 0
            if nix > 5: return 'bleibt stehen, %d Punkte fehlen' % v['rest']
            alt = v['rest']; h = v['u'] - v['o']; x = v['x'] * (1 if nix % 2 == 0 else .3); y0, y1 = v['o'] + h * .8, v['o'] + h * .2
            await c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y0}]})
            for j in range(1, 7): await c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y0 + (y1 - y0) * j / 6}]})
            await c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await g.pg.wait_for_timeout(110)
        return 'kein Ende'
    A = "recs('auftrag').filter(x=>x.art==='reparatur')[0]"; FE = [('Branche', "brDialog([],'firma')"), ('Neu', 'newDialog()'), ('Mahnwesen und Texte', 'mwdOeffnen()'), ('Feiertage', 'feiertageDialog()'), ('Benutzer', 'userDialog()'), ('Personalblatt', 'perOeffnen(Auth.user.id)'), ('Kunde', 'kontaktDialog(recs(\'kunde\')[0])'), ('Preise', 'preiseDialog()'), ('Online-Termine', 'tmDialog()'), ('Kontaktformular', 'egFormDialog()')]
    SE = [('Heute', "navTo('dash')"), ('Einstellungen', "navTo('einst')"), ('Mehr', "navTo('mehr')"), ('Das braucht die Firma', "S.view='home';S.tab='admin';S.admDir='fa';S.admSub='bedarf';render()"), ('Nummern', "S.view='home';S.tab='admin';S.admDir='auf';S.admSub='nummern';render()"), ('Shop', "S.view='home';S.tab='admin';S.admDir=null;S.admSub='schnitt';render()"), ('Auftrag', "go('auftrag',{id:%s.id,asec:'ueb'})" % A)]
    for nm, b, h in (('hoch', 390, 844), ('quer', 844, 390)):
        await g.pg.set_viewport_size({'width': b, 'height': h}); F = []; n = 0; lang = 0
        for art, L in (('Fenster', FE), ('Seite', SE)):
            for w, js in L:
                await g.js("()=>{try{closeDialog()}catch(e){}S.stack=[]}"); await g.js("()=>{%s}" % js); await g.pg.wait_for_timeout(260); await g.js("()=>{document.querySelectorAll('.main .falt.zu').forEach(d=>d.classList.remove('zu'));var r=document.querySelector('#scrim')||document.querySelector('.main');r.querySelectorAll('details:not([open])').forEach(d=>d.open=true)}")
                v = await g.js(LAGE); n += 1; lang += 1 if v and v['ganz'] > 12 else 0; r = await bisans()
                if r: F.append('%s %s: %s' % (art, w, r))
        soll(not F and lang > 8, '%s: %d Fenster und Seiten mit dem Finger bis ans Ende geschoben, %d davon sind länger als der Bildschirm %s' % (nm, n, lang, F))
        # jedes Fenster der App einmal öffnen: nichts abgeschnitten, nichts ragt hinaus
        z = await g.js(r"""async sch=>{var AB=eval(sch),o={n:0,F:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),a=recs('auftrag')[0],k=recs('kunde')[0],N=Object.keys(window).filter(k=>{try{return typeof window[k]==='function'&&/(Dialog|Dlg|Oeffnen|Fenster)$/.test(k)&&!/^(open|close|confirm)Dialog/.test(k)}catch(e){return false}}),alt=window.confirm;window.confirm=()=>false;
          for(var f of N){for(var arg of [[],[null],[a.id],[k.id],[a],[k],[[],'firma']]){try{closeDialog()}catch(e){}S.stack=[];S.view='home';S.tab='dash';S.cur=null;try{S.id=a.id;S.view='auftrag';S.asec='ueb';var r=window[f].apply(null,arg);if(r&&r.catch)r.catch(()=>{})}catch(e){}await w(12);if(!document.querySelector('#scrim'))continue;
              o.n++;document.querySelectorAll('#scrim details:not([open])').forEach(d=>d.open=true);await w(8);var L=AB().filter(x=>x.indexOf('Text «')!==0);/* hier ohne echte Angaben geöffnet; «undefined» suchen «schalter» und die Seiten */if(L.length)o.F[f]=L.slice(0,3);break}}
          try{closeDialog()}catch(e){}window.confirm=alt;S.view='home';S.tab='dash';render();return o}""", ABGESCHNITTEN)
        soll(z['n'] > 60 and not z['F'], '%s: %d Fenster geöffnet, nirgends ist etwas abgeschnitten oder ragt hinaus %s' % (nm, z['n'], json.dumps(z['F'], ensure_ascii=False)[:1500]))
        S_ = await g.js(r"""async([sch,seiten])=>{var AB=eval(sch),o={n:0,F:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),P=eval(seiten)(recs('kunde')[0].id,recs('auftrag')[0].id);for(var p of P){if(/^(neu|laden|kneu|nauftrag|amenu)$/.test(p[0]))continue;try{closeDialog()}catch(e){}p[1]();await w(25);document.querySelectorAll('.main .falt.zu').forEach(d=>d.classList.remove('zu'));document.querySelectorAll('.main details:not([open])').forEach(d=>d.open=true);await w(10);o.n++;var L=AB(),m=document.querySelector('.main');if(document.documentElement.scrollWidth>innerWidth+1||m&&m.scrollWidth>m.clientWidth+1)L.push('breiter als der Bildschirm');if(L.length)o.F[p[0]]=L.slice(0,3)}return o}""", [ABGESCHNITTEN, SCHALTER_SEITEN])
        soll(S_['n'] > 60 and not S_['F'], '%s: %d Seiten ganz aufgeklappt, nichts abgeschnitten, nichts breiter als der Bildschirm %s' % (nm, S_['n'], json.dumps(S_['F'], ensure_ascii=False)[:1500]))
    # Quer mit offener Tastatur bleiben gut 100 Pixel: Das Feld, in das man tippt, liegt darin frei
    for b, h in ((870, 125), (740, 105)):
        await g.pg.set_viewport_size({'width': b, 'height': h}); await g.js("()=>{try{closeDialog()}catch(e){}S.stack=[];navTo('dash')}"); await g.pg.wait_for_timeout(200)
        z = await g.js(TIPPEN, SCHALTER_SEITEN); soll(z['n'] > 50 and not z['F'], 'Quer mit offener Tastatur (%d × %d): %d Felder, jedes ist beim Tippen zu sehen %s' % (b, h, z['n'], json.dumps(z['F'], ensure_ascii=False)[:1500]))
    # Auf langsamen Handys schiebt das System die Seite nach der Tastatur nochmals weg: Die App holt das Feld zurück, ausser man schiebt selbst
    for selbst in (False, True):
        await g.pg.set_viewport_size({'width': 870, 'height': 360}); await g.js("lockApp()"); await g.pg.wait_for_selector('#pw'); await g.pg.wait_for_timeout(700); await g.pg.focus('#pw'); await g.pg.set_viewport_size({'width': 870, 'height': 125}); await g.pg.wait_for_timeout(300)
        x = await g.js("async selbst=>{var s=[document.scrollingElement,document.querySelector('.lock')].filter(e=>e.scrollHeight>e.clientHeight+20)[0];if(!s)return 'nichts zu schieben';if(selbst)window.dispatchEvent(new Event('touchmove'));s.scrollTop=0;var lage=()=>{var r=document.querySelector('#pw').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight},a=lage();await new Promise(r=>setTimeout(r,900));return [a,lage()]}", selbst)
        soll(x == [False, not selbst], ('Selber geschoben: Die Seite bleibt, wo man sie haben will %s' if selbst else 'Rutscht das Passwortfeld nach der Tastatur weg, kommt es von selbst zurück %s') % x); await g.pg.set_viewport_size({'width': 870, 'height': 360}); await g.anmelden()
    await g.pg.set_viewport_size({'width': 870, 'height': 360}); await g.js("()=>{S.stack=[];navTo('dash')}"); await g.pg.wait_for_timeout(200); soll(await g.js("()=>!!document.querySelector('.topbar').offsetHeight&&!!document.querySelector('.bnav').offsetHeight"), 'Tastatur zu: Kopf und Menü sind wieder da')

KNOPFSTAPEL = r"""()=>{var o=[],W=document.querySelector('#scrim')||document.querySelector('.main')||document.body,G=new Map();[].forEach.call(W.querySelectorAll('button.btn,a.btn,label.btn,button.zlz,.menu>button'),function(b){if(!b.offsetParent||b.closest('.sticky,.topbar,.bnav,.wz-foot'))return;var p=b.parentElement;if(!G.has(p))G.set(p,[]);G.get(p).push(b)});
 /* Eine Wahl («dasselbe, anderer Wert») gehört in eine Zeile zum Aufklappen, nicht als lose Knöpfe nebeneinander. Ausgenommen sind Knöpfe, die gleich etwas tun */
 G.forEach(function(B,p){if(p.closest('.awz,.seg'))return;var A={};B.forEach(function(b){if(b.classList.contains('btn')&&b.dataset.act&&b.dataset.v!=null&&!/^(zu-inst|kv-antw|ft-fill|aufschlag-step)$/.test(b.dataset.act))(A[b.dataset.act]=A[b.dataset.act]||[]).push(b)});Object.keys(A).forEach(function(k){if(A[k].length>1)o.push('lose Auswahl '+k+' ['+A[k].map(function(b){return b.textContent.trim().slice(0,22)}).join(' | ')+']')})});
 G.forEach(function(B,p){if(B.length<2)return;var y={},w={};B.forEach(function(b){var r=b.getBoundingClientRect();y[Math.round(r.top/6)]=1;(w[Math.round(r.width/4)]=w[Math.round(r.width/4)]||[]).push(b)});var K=Object.keys(w).map(Number);if(Object.keys(y).length<2||K.length<2||Math.max.apply(null,K)-Math.min.apply(null,K)<2)return;
   /* Gewollt: der wichtigste Knopf über die ganze Breite, darunter zwei halbe */
   var breit=Math.max.apply(null,K),halb=K.filter(function(k){return k<breit-1});if(halb.length&&halb.every(function(k){return Math.abs(k*2-breit)<=5}))return;
   o.push((typeof p.className==='string'?p.className:'')+' ['+B.map(function(b){return (b.textContent||'').replace(/\s+/g,' ').trim().slice(0,26)+' '+Math.round(b.getBoundingClientRect().width)}).join(' | ')+']')});return o}"""
async def knopflisten(neu):
    'Ruhiges Bild: Knöpfe untereinander sind überall gleich breit, immer nur ein Fach ist offen, die angetippte Zeile bleibt am Platz, jede Kachel hat ein Zeichen'
    for nm, b, h in (('Handy', 390, 844), ('Computer', 1280, 800)):
        g = await neu(b); await g.pg.set_viewport_size({'width': b, 'height': h}); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele()
        z = await g.js(r"""async([st,seiten])=>{var AB=eval(st),o={s:0,f:0,F:{},auf:[]},w=ms=>new Promise(r=>setTimeout(r,ms)),K=recs('kunde')[0].id,a=recs('auftrag')[0],P=eval(seiten)(K,a.id);function merk(x){AB().forEach(q=>{o.F[q]=o.F[q]||x})}
          for(var p of P){try{closeDialog()}catch(e){}p[1]();await w(30);merk(p[0]);document.querySelectorAll('.main .falt.zu').forEach(d=>d.classList.remove('zu'));document.querySelectorAll('.main details:not([open]),#scrim details:not([open])').forEach(d=>d.open=true);await w(15);merk(p[0]);o.s++}
          /* jeder Auftrag: Kostenvoranschlag und Rechnung */o.kv=0;var ks=settings();ks.kvGebAnsatzA=90;ks.kvGebAnsatzB=120;ks.kvGebWerkstatt=60;ks.preiseOk=1;saveSettings(ks);for(var x of recs('auftrag'))for(var q of ['kv','rech']){try{closeDialog()}catch(e){}S.stack=[];S.id=x.id;S.view='auftrag';S.asec=q;render();await w(20);if(document.querySelector('[data-act="kv-fee"],[data-act="kv-geb"]'))o.kv++;merk('auftrag '+x.nr+' '+q)}
          var N=Object.keys(window).filter(k=>{try{return typeof window[k]==='function'&&/(Dialog|Dlg|Oeffnen|Fenster)$/.test(k)&&!/^(open|close|confirm)Dialog/.test(k)}catch(e){return false}}),alt=window.confirm;window.confirm=()=>false;
          for(var f of N)for(var arg of [[],[null],[a.id],[K],[a],[rec(K)],[[],'firma']]){try{closeDialog()}catch(e){}KF_AUF={};S.stack=[];go('auftrag',{id:a.id,asec:'ueb'});try{var r=window[f].apply(null,arg);if(r&&r.catch)r.catch(()=>{})}catch(e){}await w(14);if(!document.querySelector('#scrim'))continue;o.f++;merk('Fenster '+f);var auf=[].filter.call(document.querySelectorAll('#scrim details[open]'),d=>d.offsetParent&&!d.parentElement.closest('details')&&!d.closest('[data-allesoffen]')).length;if(auf>1&&innerWidth<900&&f!=='mwdDialog')o.auf.push(f+' '+auf);document.querySelectorAll('#scrim details:not([open])').forEach(d=>d.open=true);await w(10);merk('Fenster '+f);break}
          try{closeDialog()}catch(e){}window.confirm=alt;return o}""", [KNOPFSTAPEL, SCHALTER_SEITEN])
        soll(z['s'] > 60 and z['f'] > 90 and z['kv'] > 0 and not z['F'], '%s: auf %d Seiten und in %d Fenstern sind Knöpfe untereinander gleich breit, und jede Wahl ist eine Zeile %s' % (nm, z['s'], z['f'], json.dumps(z['F'], ensure_ascii=False)[:1800]))
        soll(not z['auf'], '%s: Kein Fenster öffnet sich mit mehreren offenen Fächern %s' % (nm, z['auf']))
        # Kacheln im Admin: jede mit Zeichen, keine Fragezeichen, keine Zeile doppelt
        z = await g.js(r"""()=>{var o={n:0,ohne:[],frage:[],doppelt:[]};[null,'fa','ma','kun','auf','rw','fin','dat'].forEach(d=>{S.stack=[];S.view='home';S.tab='admin';S.admDir=d;S.admSub=null;render();var T={};document.querySelectorAll('.main [data-act="adm-tile"]').forEach(b=>{o.n++;var t=(b.querySelector('b,h3,strong,.zl-t>span')||b).textContent.trim();if(!b.classList.contains('mld')&&!b.querySelector('svg'))o.ohne.push(t);if(!b.classList.contains('mld')){if(T[t])o.doppelt.push(t);T[t]=1}if(/undefined/.test(b.innerHTML))o.ohne.push('undefined '+t)});if(document.querySelector('.main .qh:not([hidden])')&&[].some.call(document.querySelectorAll('.main .qh'),q=>q.offsetParent))o.frage.push(d||'admin')});return o}""")
        soll(z['n'] > 30 and not z['ohne'] and not z['frage'] and not z['doppelt'], '%s: %d Kacheln im Admin, jede mit Zeichen, keine doppelt, keine Fragezeichen auf den Übersichten %s' % (nm, z['n'], [z['ohne'], z['frage'], z['doppelt']]))
        # Immer nur ein Fach offen; die angetippte Zeile bleibt am Platz
        z = await g.js(r"""async()=>{var o=[],w=ms=>new Promise(r=>setTimeout(r,ms)),S0=[['Einstellungen',()=>navTo('einst')],['Grafische Elemente',()=>{S.view='home';S.tab='admin';S.admDir='fa';S.admSub='grafik';render()}],['Rechnungswesen',()=>{S.view='home';S.tab='admin';S.admDir='rw';S.admSub='rechnungswesen';render()}]];
          for(var s of S0){try{closeDialog()}catch(e){}S.stack=[];s[1]();await w(250);var K=[].filter.call(document.querySelectorAll('.main .falt'),c=>c.offsetParent);if(K.length<2){o.push([s[0],'nur '+K.length]);continue}
            for(var c of [K[K.length-1],K[0],K[Math.floor(K.length/2)]]){if(!c.classList.contains('zu'))continue;var h=c.firstElementChild;h.scrollIntoView({block:'center'});await w(60);var y=h.getBoundingClientRect().top;(h.querySelector('button,.faltp')||h).click();await w(700);var offen=[].filter.call(document.querySelectorAll('.main .falt'),x=>x.offsetParent&&!x.classList.contains('zu')).length,dy=Math.round(h.getBoundingClientRect().top-y);if(offen!==1||c.classList.contains('zu')||Math.abs(dy)>4&&document.querySelector('.main').scrollTop>4)o.push([s[0],faltTitel(h),offen,dy])}}
          return o}"""); soll(not z, '%s: Öffnet man ein Kästchen, geht das andere zu, und die Zeile bleibt, wo sie ist %s' % (nm, z))
        z = await g.js(r"""async()=>{var o=[],n=0,w=ms=>new Promise(r=>setTimeout(r,ms)),a=recs('auftrag')[0];KF_AUF={};for(var f of [()=>mwdOeffnen(),()=>kvMailDialog(a),()=>newDialog(),()=>brDialog([],'firma'),()=>perOeffnen(Auth.user.id)]){try{closeDialog()}catch(e){}f();await w(250);var D=[].filter.call(document.querySelectorAll('#scrim details'),d=>!d.parentElement.closest('details')&&d.offsetParent&&!d.closest('[data-allesoffen]')&&!(innerWidth>=900&&d.classList.contains('kfach')));/* am Computer stehen die Teile eines Formulars nebeneinander, alle offen */if(D.length<2)continue;n++;
            D[0].open||D[0].querySelector('summary').click();await w(60);var s=D[1].querySelector('summary');s.scrollIntoView({block:'center'});await w(40);var y=s.getBoundingClientRect().top;D[1].open||s.click();await w(120);var q=[].filter.call(document.querySelectorAll('#scrim details[open]'),d=>!d.parentElement.closest('details')).length;/* ganz oben im Fenster kann nichts nachrutschen */if(q!==1||!D[1].open||Math.abs(s.getBoundingClientRect().top-y)>4&&rollt(s).scrollTop>4&&/* ist der Inhalt höher als der Platz darunter, rollt das Fenster hinauf, damit er zu sehen ist */D[1].offsetHeight<rollt(s).getBoundingClientRect().bottom-y-80)o.push([String(f).slice(4,24),q,Math.round(s.getBoundingClientRect().top-y)])}try{closeDialog()}catch(e){}return [n,o]}""")
        soll(z[0] >= 1 and not z[1], '%s: Auch in Fenstern ist nur ein Fach offen %s' % (nm, z))

KONTRAST = r"""()=>{
 function z(s){var m=String(s).match(/rgba?\(([^)]+)\)/);if(!m)return null;var p=m[1].split(/[,\/ ]+/).filter(Boolean).map(Number);return [p[0],p[1],p[2],p.length>3?p[3]:1]}
 function ueber(o,u){var a=o[3];return [o[0]*a+u[0]*(1-a),o[1]*a+u[1]*(1-a),o[2]*a+u[2]*(1-a),1]}
 function L(c){var f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*f[0]+.7152*f[1]+.0722*f[2]}
 function K(a,b){var x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
 /* Alle Farben, die hinter einem Text liegen können: bei einem Verlauf jede seiner Farben. Der orange Balken «Noch keine eigenen Codes» ist in jedem Bildmodus gleich und zählt hier nicht */
 function grund(e){var lagen=[];for(var n=e;n;n=n.parentElement){var c=getComputedStyle(n),bi=c.backgroundImage,bc=z(c.backgroundColor);
   if(bi&&bi!=='none'){if(/url\(/.test(bi))return null;var g=[],t=0,st0=0;for(var i=0;i<bi.length;i++){if(bi[i]==='('){if(!t)st0=i;t++}else if(bi[i]===')'){t--;if(!t)g.push(bi.slice(st0,i+1))}}
     var st=(g[0]||'').match(/rgba?\([^)]+\)/g)||[];if(st.length&&!/7px/.test(c.backgroundSize.split(',')[0])){/* Beim grossen Knopf steht die Schrift in der Mitte; dort ist der helle Schimmer von oben noch halb so stark */var hf=n.matches('.btn.primary')&&!document.documentElement.hasAttribute('data-bunt')?.5:1;lagen.push(st.map(z).map(x=>[x[0],x[1],x[2],x[3]*hf]));if(st.every(x=>z(x)[3]===1))break}}
   if(bc&&bc[3]>0){lagen.push([bc]);if(bc[3]===1)break}}
  var H=[[255,255,255,1]];for(var k=lagen.length-1;k>=0;k--){var N=[];lagen[k].forEach(o=>H.forEach(u=>N.push(ueber(o,u))));H=N.slice(0,60)}return H}
 var aus=[],zahl=0,w=document.createTreeWalker(document.querySelector('#scrim .dialog')||document.body,NodeFilter.SHOW_TEXT),n;while(n=w.nextNode()){var t=n.textContent.trim();if(!t)continue;var e=n.parentElement;if(!e||/^(SCRIPT|STYLE|TITLE|OPTION)$/.test(e.tagName))continue;var r=e.getBoundingClientRect();if(r.width<2||r.height<2||!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
   var c=getComputedStyle(e),op=1;for(var p=e;p;p=p.parentElement)op*=+getComputedStyle(p).opacity;if(op<.75||e.closest(':disabled,[aria-hidden=true],.vh,.pv-nav,.bgsw,.cdbar'))continue;/* Schrift aus einem Verlauf: jede Farbe des Verlaufs muss lesbar sein */var farbig=/text/.test(c.webkitBackgroundClip||c.backgroundClip||''),f=farbig?(c.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(z):[z(c.color)].filter(Boolean),B=f.length&&grund(farbig?e.parentElement:e);if(!B)continue;zahl++;var k=Math.min.apply(null,B.map(b=>Math.min.apply(null,f.map(x=>K(ueber(x,b),b))))),gr=parseFloat(c.fontSize)>=24||(parseFloat(c.fontSize)>=18.66&&+c.fontWeight>=700);if(k<(gr?3:4.5)-.005)aus.push(k.toFixed(2)+' «'+t.slice(0,30)+'» '+e.tagName+'.'+String(e.className).slice(0,24))}
 return [zahl,aus]}"""

async def bildmodus(neu):
    'Bildmodus Regenbogen: alles bunt, bei hell und dunkel genau gleich, jeder Text bleibt lesbar, auch in den Fenstern; zurück ist wieder alles wie vorher'
    import hashlib
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); LAGE = "()=>{var d=document.documentElement;return [d.getAttribute('data-theme'),d.hasAttribute('data-bunt'),themeNow()]}"
    await g.js("()=>navTo('einst')"); await g.pg.wait_for_timeout(300); GEW = "()=>[].map.call(document.querySelectorAll('#modusWahl .mdz'),b=>b.querySelector('.zl-t').textContent+(b.getAttribute('aria-pressed')==='true'?'*':'')+(getComputedStyle(b.querySelector('.hgh')).visibility==='visible'?'!':'')).join()"
    vor = await g.js("()=>{var o={};['--bg','--surface','--ink','--btn'].forEach(k=>o[k]=getComputedStyle(document.documentElement).getPropertyValue(k).trim());return o}"); soll(await g.js(GEW) == 'Hell*!,Dunkel,Regenbogen,Wie Gerät', 'Vier Bildmodi, am Anfang «Hell», der Haken steht nur dort')
    await g.js("()=>document.querySelector('#modusWahl [data-v=\"bunt\"]').click()"); await g.pg.wait_for_timeout(200)
    for _ in range(20):   # der Haken wandert weich; auf langsamen Rechnern dauert das etwas
        if await g.js(GEW) == 'Hell,Dunkel,Regenbogen*!,Wie Gerät': break
        await g.pg.wait_for_timeout(150)
    z = [await g.js(LAGE), await g.js(GEW), await g.js("()=>[(document.querySelector('#farbKarte').classList.remove('zu'),getComputedStyle(document.querySelector('#farbWahl')).display),Store.cases.get('praef_'+Auth.user.id).theme,(getComputedStyle(document.body).backgroundImage.match(/rgb/g)||[]).length]")]
    soll(z == [['light', True, 'bunt'], 'Hell,Dunkel,Regenbogen*!,Wie Gerät', ['none', 'bunt', 7]], 'Regenbogen gewählt: gilt sofort, steht bei der Person, die Farbwahl ist so lange weg %s' % z)
    # Logo: Zeichen der App, Firmenname und Karteireiter
    LOGO = r"""async()=>{var l=document.querySelector('link[rel~="icon"]'),n=document.querySelector('.side-brand'),b=n&&n.querySelector('b'),v=n&&getComputedStyle(n.querySelector('span'),'::before');
      var im=new Image();im.src=l.href;await im.decode();var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');x.drawImage(im,0,0,64,64);var d=x.getImageData(0,0,64,64).data,H=new Array(12).fill(0),z=0;
      for(var i=0;i<d.length;i+=4){if(d[i+3]<200)continue;var M=Math.max(d[i],d[i+1],d[i+2]),m=Math.min(d[i],d[i+1],d[i+2]),q=M-m;if(M<110||q/M<.45)continue;var h=M===d[i]?((d[i+1]-d[i+2])/q+6)%6:M===d[i+1]?(d[i+2]-d[i])/q+2:(d[i]-d[i+1])/q+4;H[Math.floor(h*2)%12]++;z++}
      return [H.filter(y=>y/z>=.015).length>=6,!!v&&/svg|webp/.test(v.backgroundImage)&&parseFloat(v.width)>=24,!!b&&(getComputedStyle(b).backgroundImage.match(/rgb/g)||[]).length,!!n&&n.getBoundingClientRect().width>0]}"""
    await g.pg.set_viewport_size({'width': 1280, 'height': 800}); await g.js("()=>navTo('dash')"); await g.pg.wait_for_timeout(200); z = await g.js(LOGO); soll(z == [True, True, 7, True], 'Logo: das bunte Zeichen im Menü und im Karteireiter, dazu der Firmenname in allen Farben %s' % z); await g.pg.set_viewport_size({'width': 412, 'height': 900})
    # bei hell und dunkel genau gleich: Bild für Bild verglichen
    B = {}; await g.pg.add_style_tag(content='.toast,#toast{display:none!important}')
    for sch in ('light', 'dark'):
        await g.pg.emulate_media(color_scheme=sch, reduced_motion='reduce')
        for b, h in ((412, 900), (1280, 800)):
            await g.pg.set_viewport_size({'width': b, 'height': h})
            for n, js in (('Heute', "navTo('dash')"), ('Kalender', "navTo('kal')"), ('Aufträge', "navTo('alle')"), ('Einstellungen', "navTo('einst')"), ('Auftrag', "S.stack=[];go('auftrag',{id:recs('auftrag')[0].id,asec:'ueb'})"), ('Neu erfassen', "navTo('dash');newDialog()")):
                await g.js("()=>{try{closeDialog()}catch(e){}%s}" % js); await g.pg.wait_for_timeout(450); B.setdefault((n, b), []).append(hashlib.md5(await g.pg.screenshot(animations='disabled', mask=[g.pg.locator('[data-uhr],.uhrz,.k-uhr,time')])).hexdigest())
    un = [k for k, v in B.items() if len(v) != 2 or v[0] != v[1]]; soll(len(B) == 12 and not un, 'Sechs Seiten, Handy und Computer: Gerät hell oder dunkel ergibt genau dasselbe Bild %s' % un)
    # lesbar: jede Seite, jedes Fenster
    for b, h in ((412, 900), (1280, 860)):
        await g.pg.set_viewport_size({'width': b, 'height': h})
        z = await g.js(r"""async([kon,seiten])=>{var K=eval(kon),o={n:0,t:0,F:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),P=eval(seiten)(recs('kunde')[0].id,recs('auftrag')[0].id);try{closeDialog()}catch(e){}for(var p of P){try{closeDialog()}catch(e){}p[1]();await w(30);document.querySelectorAll('.main .falt.zu').forEach(d=>d.classList.remove('zu'));document.querySelectorAll('.main details:not([open])').forEach(d=>d.open=true);await w(12);var r=K();o.n++;o.t+=r[0];if(r[1].length)o.F[p[0]]=r[1].slice(0,3)}return o}""", [KONTRAST, SCHALTER_SEITEN])
        soll(z['n'] > 60 and z['t'] > 1500 and not z['F'], '%d breit: %d Seiten, %d Texte, überall genug Abstand zwischen Schrift und Grund (mindestens 4.5) %s' % (b, z['n'], z['t'], json.dumps(z['F'], ensure_ascii=False)[:1500]))
    await g.pg.set_viewport_size({'width': 412, 'height': 900})
    z = await g.js(r"""async kon=>{var K=eval(kon),o={n:0,t:0,F:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),a=recs('auftrag')[0],k=recs('kunde')[0],N=Object.keys(window).filter(k=>{try{return typeof window[k]==='function'&&/(Dialog|Dlg|Oeffnen|Fenster)$/.test(k)&&!/^(open|close|confirm)Dialog/.test(k)}catch(e){return false}}),alt=window.confirm;window.confirm=()=>false;
      for(var f of N){for(var arg of [[],[null],[a.id],[k.id],[a],[k],[[],'firma']]){try{closeDialog()}catch(e){}S.stack=[];S.view='home';S.tab='dash';S.cur=null;try{S.id=a.id;S.view='auftrag';S.asec='ueb';var r=window[f].apply(null,arg);if(r&&r.catch)r.catch(()=>{})}catch(e){}await w(12);if(!document.querySelector('#scrim'))continue;
          o.n++;document.querySelectorAll('#scrim details:not([open])').forEach(d=>d.open=true);await w(8);var q=K();o.t+=q[0];if(q[1].length)o.F[f]=q[1].slice(0,3);break}}
      try{closeDialog()}catch(e){}window.confirm=alt;S.view='home';S.tab='dash';render();return o}""", KONTRAST)
    soll(z['n'] > 60 and not z['F'], '%d Fenster, %d Texte: überall gut lesbar %s' % (z['n'], z['t'], json.dumps(z['F'], ensure_ascii=False)[:1500]))
    # Briefanger hat ein eigenes Fenster und bekommt die Farben dazu
    await g.js("()=>navTo('msg')"); await g.warte("!!(FBX.frame&&FBX.frame.contentDocument&&FBX.frame.contentDocument.querySelector('.onb,.app,#app,body>*'))"); await g.pg.wait_for_timeout(700); soll(await g.js("()=>!!FBX.frame.contentDocument.getElementById('bunt')&&/#FFF3FA/i.test(FBX.frame.contentWindow.getComputedStyle(FBX.frame.contentDocument.documentElement).getPropertyValue('--bg'))"), 'Auch Briefanger ist bunt')
    # Neustart: Schon vor dem Anmelden bunt, noch bevor die App läuft
    await g.pg.emulate_media(color_scheme='dark'); await g.pg.reload(wait_until='commit'); await g.pg.wait_for_function("()=>document.body&&document.documentElement.hasAttribute('data-theme')"); soll((await g.js("()=>{var d=document.documentElement;return [d.getAttribute('data-theme'),d.hasAttribute('data-bunt')]}")) == ['light', True], 'Nach einem Neustart sofort bunt, auch wenn das Gerät auf dunkel steht'); await g.warte("!!document.querySelector('#pw')")
    FARBEN = r"""()=>{var c=document.querySelector('.stgraf canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,H=new Array(12).fill(0),n=0;for(var i=0;i<d.length;i+=16){if(d[i+3]<120)continue;var r=d[i],g=d[i+1],b=d[i+2],M=Math.max(r,g,b),m=Math.min(r,g,b),x=M-m;if(M<110||x/M<.4)continue;var h=M===r?((g-b)/x+6)%6:M===g?(b-r)/x+2:(r-g)/x+4;H[Math.floor(h*2)%12]++;n++}return H.map(v=>Math.round(v/n*100))}"""
    await g.warte("(document.querySelector('.stgraf canvas')||{dataset:{}}).dataset.stand==='fertig'"); H = await g.js(FARBEN); lb = await g.js("()=>{var b=document.querySelector('.lock-brand b'),v=getComputedStyle(b,'::before');return [/svg|webp/.test(v.backgroundImage),(getComputedStyle(b).backgroundImage.match(/rgb/g)||[]).length]}")
    soll(sum(1 for x in H if x >= 4) >= 6 and lb == [True, 7], 'Beim Anmelden: Das Graffiti hat alle Farben, das Logo steht bunt neben dem Namen %s' % [H, lb])
    await g.anmelden(); soll(await g.js(LAGE) == ['light', True, 'bunt'], 'Nach dem Anmelden bleibt es dabei')
    # und wieder zurück
    for v, erw in (('dark', ['dark', False, 'dark']), ('auto', [None, False, 'auto']), ('bunt', ['light', True, 'bunt']), ('light', ['light', False, 'light'])):
        await g.js("()=>navTo('einst')"); await g.pg.wait_for_timeout(200); await g.js("v=>document.querySelector('#modusWahl [data-v=\"'+v+'\"]').click()", v); await g.pg.wait_for_timeout(120); z = await g.js(LAGE); soll(z == erw, '«%s» gewählt: %s' % (v, z))
    nach = await g.js("()=>{var o={};['--bg','--surface','--ink','--btn'].forEach(k=>o[k]=getComputedStyle(document.documentElement).getPropertyValue(k).trim());document.querySelector('#farbKarte').classList.remove('zu');return [o,getComputedStyle(document.body).backgroundImage,getComputedStyle(document.querySelector('#farbWahl')).display!=='none',!!(FBX.frame&&FBX.frame.contentDocument.getElementById('bunt'))]}"); soll(nach == [vor, 'none', True, False], 'Zurück auf «Hell»: alle Farben wie vorher, die Farbwahl ist wieder da %s' % (nach,))
    await g.pg.set_viewport_size({'width': 1280, 'height': 800}); await g.js("()=>navTo('dash')"); await g.pg.wait_for_timeout(200); z = await g.js(LOGO); await g.js("()=>lockApp()"); await g.warte("(document.querySelector('.stgraf canvas')||{dataset:{}}).dataset.stand==='fertig'"); H2 = await g.js(FARBEN)
    soll(z == [True, True, 0, True] and sum(1 for x in H2 if x >= 4) <= 4 and H2[6] + H2[7] > 40, 'In «Hell» steht dasselbe Logo im Menü, der Firmenname ist wieder normal und das Graffiti blau %s' % [z, H2])
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2]); await g.aus()

WEGE_KARTE = r"""()=>{var G={},rein=t=>String(t||'').replace(/\s+/g,' ').trim();
 function worte(html){var d=document.createElement('div');d.innerHTML=html||'';d.querySelectorAll('.cnt,.faltp,.agic,.faltpunkt,svg').forEach(x=>x.remove());return [...d.querySelectorAll('h2,h3,.lab,.zl-t>span,.zl-w,button,button>div,summary,b')].map(x=>rein(x.firstChild&&x.firstChild.nodeType===3&&x.children.length?x.firstChild.nodeValue:x.textContent)).filter(x=>x.length>2)}
 S.view='home';S.tab='admin';S.admDir=null;S.admSub=null;adminHTML();Object.values(ADM_DIRS).forEach(d=>G['Admin › '+rein(d.t)]=[]);
 /* Solange die Firma leer ist, steht «Umsteigen» zuoberst im Admin */G['Admin › Umsteigen']=[];
 SU.T.map(x=>[x.id,x.dir||null]).forEach(q=>{S.admDir=q[1];S.admSub=q[0];adminHTML();var x=SU.T.find(y=>y.id===q[0]);if(!x)return;var o=x.dir&&ADM_DIRS[x.dir]?'Admin › '+rein(ADM_DIRS[x.dir].t):'',W=worte(x.html);G[(o||'Admin')+' › '+rein(x.t)]=W;if(o)G[o]=G[o].concat(W)});S.admDir=S.admSub=null;
 ['user','admin'].forEach(r=>{Auth.user.role=r;var d=document.createElement('div');d.innerHTML=einstHTML();d.querySelectorAll('.setgrid>.card,.zl.einfa .zlz').forEach(c=>{var t=c.querySelector('h2,.zl-t>span');if(t)G['Einstellungen › '+rein(t.textContent)]=worte(c.innerHTML).concat(worte(versionKarteHTML()))})});return G}"""
# Orte in fremden Programmen und Texte, die in der App nirgends mehr erscheinen
WEGE_FREMD = r"""/^Einstellungen › (Kamera, und|Website|Benachrichtigungen|Erweitert|Apps ›|«?Email clients)|^Admin › Abgleich & Geräte › „Neuer Mitarbeiter einrichten“ und sendest|^Einstellungen › Arbeiten zum Antippen|^Admin › Benutzer$|^Admin › Mitarbeiter › Benutzer › Konto sperren/"""
WEGE_PRUEF = r"""([G,TX])=>{var P=Object.keys(G).sort((a,b)=>b.length-a.length),X=[],F=@@FREMD@@,rein=t=>String(t||'').replace(/\s+/g,' ').replace(/ → /g,' › ').replace(/&amp;/g,'&').trim();
 TX.forEach(t=>{t=rein(t);var re=/(Admin|Einstellungen) › /g,m;while(m=re.exec(t)){if(/[-\wäöü]$/.test(t.slice(0,m.index)))continue;var r=t.slice(m.index);if(F.test(r)||/(E-Mail|Mail|Shopify-Admin:?|Yandex Mail) › ?$/.test(t.slice(0,m.index)))continue;var p=P.find(q=>r.startsWith(q)&&!/^[-\wäöüÄÖÜ]/.test(r.slice(q.length)));
  if(!p){X.push(r.slice(0,110));continue}var rest=r.slice(p.length);if(rest.startsWith(' › ')){var z=rest.slice(3).replace(/^[«„“"\[(]+/,'');if(!G[p].some(x=>z.startsWith(x)))X.push(r.slice(0,130)+' (dort nicht zu finden)')}}});return [...new Set(X)]}""".replace('@@FREMD@@', WEGE_FREMD)

async def wege(neu):
    'Jeder Ort, den ein Text nennt («Admin › Firma › Nummern»), gibt es so in der App: auf allen Seiten, in allen Fenstern, bei der Anmeldung und in den kurzen Meldungen; ein falscher Ort fällt auf'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); await g.js('()=>{pfServer=function(){return true}}'); K = await g.js(WEGE_KARTE)
    # Die Liste der Benutzer entsteht erst auf der Seite selbst; was dort steht («Einladung»), gehört auch zum Ort
    await g.js("()=>admSeite('ma','benutzer')"); await g.warte("!!document.querySelector('#admUserList .einlz')"); L = await g.js("()=>[...document.querySelectorAll('#admUserList .zl-t>span,#admUserList button')].map(x=>(x.firstChild&&x.firstChild.nodeType===3?x.firstChild.nodeValue:x.textContent).replace(/\\s+/g,' ').trim()).filter(x=>x.length>2)")
    soll('Einladung' in L, 'Bei jeder Person in der Liste: %s' % sorted(set(L))); K['Admin › Mitarbeiter › Benutzer'] += L
    soll(len(K) > 50 and 'Admin › Firma › Nummern' in K and 'Einstellungen › Farben und Hintergrund' in K, '%d Orte bekannt' % len(K))
    z = await g.js(WEGE_PRUEF, [K, ['Ändern: Admin › Firma › Nummern.', 'Stehen unter Admin › Bilanz & Firma › Umzug.', 'Siehe Einstellungen › Farben und Hintergrund.', 'Unter Admin › Daten & Archiv › «Backup einpflegen» laden']])
    soll(z == ['Admin › Bilanz & Firma › Umzug.'], 'Ein falscher Ort fällt auf %s' % z)
    LES = r"""()=>{var o=[];document.querySelectorAll('#app p,#app li,#app span,#app small,#app .hint,#app .note,#scrim p,#scrim li,#scrim span,#scrim small,#scrim .hint,#scrim .note').forEach(e=>{if(e.children.length>6)return;var t=e.textContent.replace(/\s+/g,' ').trim();if(t.length<700&&/(Admin|Einstellungen) [›→] /.test(t)&&![...e.children].some(c=>/(Admin|Einstellungen) [›→] /.test(c.textContent)))o.push(t)});document.querySelectorAll('[data-qh]').forEach(e=>o.push(e.dataset.qh));return o}"""
    # Oben links steht, wohin es zurückgeht, und keine Seite schickt auf sich selbst
    z = await g.js(r"""async()=>{var o=[],w=ms=>new Promise(r=>setTimeout(r,ms)),n=0;for(var x of Object.keys(ADM_ORT).map(id=>[ADM_ORT[id],id]).concat([[null,'geraete'],[null,'codes'],[null,'update'],[null,'schnitt']])){admSeite(x[0],x[1]);await w(90);for(var i=0;i<25;i++){var hh=document.querySelector('.main .admcrumb h2');if(hh&&!(x[0]&&hh.textContent.trim()===ADM_DIRS[x[0]].t))break;await w(60)}var b=document.querySelector('.main .admback'),h=document.querySelector('.main .admcrumb h2');if(!h){o.push(x[1]+': keine Seite');continue}n++;
      var soll=x[1]==='umstieg'?[ADM_DIRS.dat.t,'Admin']:[S.admDir?ADM_DIRS[S.admDir].t:'Admin'],t=h.textContent.trim();if(x[0]&&S.admDir!==x[0]&&x[1]!=='umstieg')o.push(x[1]+': falscher Ort '+S.admDir);if(!b||soll.indexOf(b.textContent.trim())<0)o.push(t+': zurück heisst «'+(b?b.textContent.trim():'')+'» statt «'+soll+'»');
      document.querySelectorAll('.main details').forEach(d=>d.open=true);document.querySelectorAll('.main .zu').forEach(d=>d.classList.remove('zu'));var P='Admin › '+(S.admDir?ADM_DIRS[S.admDir].t+' › ':'')+t;document.querySelectorAll('.main p,.main li,.main span,.main small').forEach(e=>{var q=e.textContent.replace(/\s+/g,' ');if(q.length<500&&!e.children.length&&q.indexOf(P)>=0)o.push(t+': schickt auf sich selbst «'+q.trim().slice(0,120)+'»')})}return [n,o]}"""); soll(z[0] > 28 and not z[1], '%d Seiten im Admin: «Zurück» nennt den richtigen Ort, und keine schickt auf sich selbst %s' % (z[0], z[1][:4]))
    A = {}
    async def nimm(wo):
        for x in await g.js(LES): A.setdefault(x, wo)
    n = 0
    for rolle in ('admin', 'user'):
        await g.js("r=>{Auth.user.role=r;S.stack=[];S.view='home';S.tab='dash';render()}", rolle)
        N = await g.js("se=>eval(se)(recs('kunde')[0].id,recs('auftrag')[0].id).map(p=>p[0])", SCHALTER_SEITEN)
        for i, nm in enumerate(N):
            try: await g.js("async([se,i])=>{try{closeDialog()}catch(e){}var P=eval(se)(recs('kunde')[0].id,recs('auftrag')[0].id);P[i][1]();await new Promise(r=>setTimeout(r,20))}", [SCHALTER_SEITEN, i])
            except Exception: continue
            n += 1; await nimm(rolle + ' ' + nm)
        F = await g.js("()=>Object.keys(window).filter(k=>{try{return typeof window[k]==='function'&&/(Dialog|Dlg|Oeffnen|Fenster)$/.test(k)&&!/^(open|close|confirm)Dialog/.test(k)}catch(e){return false}})")
        for f in F:
            if await g.js(r"""async f=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),a=recs('auftrag')[0],k=recs('kunde')[0];window.confirm=()=>false;for(var arg of [[],[null],[a.id],[k.id],[a],[k]]){try{closeDialog()}catch(e){}try{var r=window[f].apply(null,arg);if(r&&r.then)await Promise.race([r.catch(()=>0),w(60)])}catch(e){}await w(5);if(document.querySelector('#scrim'))return true}return false}""", f): n += 1; await nimm(rolle + ' ' + f)
    await g.js("()=>{try{closeDialog()}catch(e){}Auth.user.role='admin';S.stack=[];S.view='home';S.tab='dash';render();lockApp()}"); await g.warte("!!document.querySelector('#pw')"); await nimm('Anmeldung')
    z = await g.js(WEGE_PRUEF, [K, list(A)]); soll(n > 200 and len(A) > 12 and not z, 'Seiten und Fenster: %d Ansichten, %d Texte mit einem Ort, alle stimmen %s' % (n, len(A), [(x, [A[t] for t in A if x[:40].replace(' (dort nicht zu finden)', '') in t.replace(' → ', ' › ')][:2]) for x in z][:8]))
    T = await g.js(r"""()=>{var Q=[...document.scripts].filter(s=>!s.type||/javascript/.test(s.type)).map(s=>s.textContent).join('\n'),o=[],m,re=/(['"`])((?:(?!\1)[^\\\n]|\\.)*?(?:Admin|Einstellungen) (?:›|→) (?:(?!\1)[^\\\n]|\\.)*)\1/g;while(m=re.exec(Q)){if(/\\"\s*[:,]\s*\\"/.test(m[2])||m[2].length>2500||/¦|@ @/.test(m[2]))continue;o.push(m[2].replace(/<[^>]+>/g,' ').replace(/\\'/g,"'"))}return [...new Set(o)]}""")
    z = await g.js(WEGE_PRUEF, [K, T]); soll(len(T) > 70 and not z, 'Auch in Meldungen und seltenen Texten: %d Sätze, alle Orte stimmen %s' % (len(T), z[:10]))
    # «IBAN eintragen» bei der Rechnung führt zum Feld der IBAN; wer nicht Admin ist, bekommt keinen Knopf
    await g.anmelden(); z = await g.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o={},s=settings(),a=recs('auftrag').find(x=>x.rechnung)||recs('auftrag')[0];s.iban='';saveSettings(s);function hin(){return [...document.querySelectorAll('.main p.hint')].filter(x=>/IBAN|wohin er/.test(x.innerText)).map(x=>x.innerText.trim())}
      S.stack=[];go('auftrag',{id:a.id,asec:'rech'});await w(300);o.text=hin();var b=document.querySelector('.main [data-act="settings"]');o.zeile=b?b.innerText.replace(/\s+/g,' ').trim():'';if(b)b.click();await w(500);var f=document.activeElement;o.ziel=[S.tab,S.admDir,S.admSub,f&&f.dataset.set||'',!!(f&&f.offsetParent)];Auth.user.role='user';S.stack=[];S.view='home';go('auftrag',{id:a.id,asec:'rech'});await w(300);o.ma=[hin(),!!document.querySelector('.main [data-act="settings"]')];Auth.user.role='admin';return o}""")
    soll(z['text'] == [] and z['zeile'] == 'IBAN eintragen Ohne IBAN fehlt auf der Rechnung der QR-Zahlteil.' and z['ziel'] == ['admin', 'fa', 'firma', 'iban', True] and z['ma'] == [['Noch keine IBAN: Rechnungen entstehen ohne QR-Zahlteil.'], False], 'Fehlt die IBAN, führt «IBAN eintragen» zum Feld; Mitarbeitende sehen nur den Hinweis %s' % z)
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2]); await g.aus()
async def ansichtalt(neu):
    'Update von 2.42: Hatte der Admin für sich Bereiche ausgeblendet und arbeitet er allein, gilt das jetzt für die Firma; mit Mitarbeitenden bleibt die Firma, wie sie ist. Mitarbeitende blenden für sich nur aus, was die Firma eingeschaltet hat'
    g = await neu(); await g.firma_gruenden()
    ALT = "async()=>{var s=settings();delete s.bedarf;saveSettings(s);await Local.flushAll();localStorage.setItem('davidsapp.ansicht.'+ansUid(),JSON.stringify({allein:true,arbeit:['service'],aus:['spesen','katalog'],at:1}));lockApp()}"
    BED = "()=>{var b=settings().bedarf||{},o={};['service','werkstatt','montage','laden','bestell','spesen','katalog','zeit','team'].forEach(k=>o[k]=k==='team'?b.team!==false:braucht(k));return [o,localStorage.getItem('davidsapp.ansicht.'+ansUid())]}"
    await g.js(ALT); await g.warte("!!document.querySelector('#pw')"); await g.anmelden(); z = await g.js(BED)
    soll(z == [{'service': True, 'werkstatt': False, 'montage': False, 'laden': False, 'bestell': False, 'spesen': False, 'katalog': False, 'zeit': True, 'team': False}, None], 'Allein: Was der Admin für sich ausgeblendet hatte, gilt jetzt für die Firma %s' % z)
    z = await g.js("async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));S.stack=[];S.view='home';S.tab='admin';S.admDir='fa';S.admSub='bedarf';render();await w(150);var h=k=>{var c=document.querySelector('[data-bedarf=\"'+k+'\"]');return c&&c.checked};return [h('service'),h('laden'),h('spesen'),(document.querySelector('[data-act=\"bd-team\"][aria-pressed=\"true\"]')||{dataset:{}}).dataset.v,navList().some(x=>x[0]==='spesen')]}")
    soll(z == [True, False, False, 'ja', False], '«Das braucht die Firma» zeigt es so, und das Menü richtet sich danach %s' % z)
    z = await g.js("async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),c=document.querySelector('[data-bedarf=\"laden\"]');c.click();await w(120);return braucht('laden')}"); soll(z is True, 'Ein Tippen schaltet es wieder ein')
    # mit einer zweiten Person: Die Firma bleibt, wie sie ist
    await g.js("()=>{var u=newRec('benutzer',{name:'Bea Büro',role:'user'});touch(u,{now:true})}"); await g.js(ALT); await g.warte("!!document.querySelector('#pw')"); await g.anmelden(); z = await g.js(BED)
    soll(all(z[0].values()) and z[1] is None, 'Mit Mitarbeitenden ändert sich für die Firma nichts, der alte Eintrag ist weg %s' % z)
    # Mitarbeitende: eigene Ansicht nur aus dem, was die Firma hat
    z = await g.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o={},A=Auth.user,u=benutzer().filter(x=>x.role==='user')[0];bedarfSetzen(b=>{b.laden=false;b.bestell=false});Auth.user={id:u.id,name:u.name,role:'user'};try{S.stack=[];navTo('einst');await w(200);var k=document.querySelector('#ansKarte');k&&k.classList.remove('zu');
      o.karte=!!k;o.wahl=[...new Set([].map.call(document.querySelectorAll('#ansKarte [data-act="ans-arbeit"]'),b=>b.dataset.v))].sort();o.allein=!!document.querySelector('#ansKarte [data-act="ans-allein"]');var vor=navList().map(x=>x[0]);ansSpeichern({allein:null,arbeit:['service'],aus:['spesen']});render();o.weg=vor.filter(t=>navList().map(x=>x[0]).indexOf(t)<0);o.firma=braucht('spesen')}finally{Auth.user=A}o.admin=navList().some(x=>x[0]==='spesen');return o}""")
    soll(z['karte'] and z['wahl'] == ['montage', 'service', 'werkstatt'] and not z['allein'] and z['weg'] == ['spesen'] and z['firma'] and z['admin'], 'Mitarbeitende wählen nur aus dem, was die Firma eingeschaltet hat, und es gilt nur für sie %s' % z)
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2]); await g.aus()
async def textmaske(neu):
    'Texte vor jedem PDF prüfen: Der Schalter steht in den Einstellungen, das Fenster zeigt alle Sätze, eine Änderung steht im PDF; ausgeschaltet kommt kein Fenster'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); await g.js("()=>{" + PDFTEXT + "}")
    z = await g.js("async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o=[];for(var r of ['user','lehrling','admin']){Auth.user.role=r;S.stack=[];navTo('einst');await w(150);o.push(!!document.querySelector('#maskeAn'))}var c=document.querySelector('#maskeAn');o.push(c.checked,txmAn());c.click();await w(60);o.push(c.checked,txmAn());return o}")
    soll(z == [True, False, True, False, False, True, True], 'Schalter bei allen, die PDFs verschicken; am Anfang aus %s' % z)
    RE = "recs('auftrag').find(x=>x.rechnung)"
    z = await g.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o={},a=@@RE@@;window.__P=docCreate(a,'rechnung',null,false,{stufe:0});for(var i=0;i<100&&!document.querySelector('#txmOk');i++)await w(50);o.titel=(document.querySelector('#scrim h2')||{innerText:''}).innerText;var T=[...document.querySelectorAll('#scrim textarea[id^="txm"],#scrim input[id^="txm"]')].filter(x=>/^txm\d+$/.test(x.id));o.n=T.length;
      var t=T.find(x=>x.value.length>20&&!/\d{4,}/.test(x.value));o.alt=t.value;t.value='Von Hand geaendert 4711';t.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#txmOk').click();var d=await window.__P;o.typ=d&&d.typ;var b=await docBytes(makeDoc(a,'rechnung',null,{stufe:0,noMask:true}));o.pdf=(await pdfText(b)).join(' ').indexOf('Von Hand geaendert 4711')>=0;return o}""".replace('@@RE@@', RE))
    soll(z['titel'] and z['n'] > 15 and z['typ'] == 'rechnung', 'Vor dem PDF kommt das Fenster mit allen Sätzen %s' % z); soll(z['pdf'], 'Was von Hand geändert ist, steht im PDF')
    z = await g.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o={},a=@@RE@@;S.stack=[];navTo('einst');await w(150);document.querySelector('#maskeAn').click();await w(60);o.an=txmAn();var P=docCreate(a,'rechnung',null,false,{stufe:0});await w(400);o.fenster=!!document.querySelector('#txmOk');var d=await P;o.typ=d&&d.typ;return o}""".replace('@@RE@@', RE)); soll(z == {'an': False, 'fenster': False, 'typ': 'rechnung'}, 'Ausgeschaltet entsteht das PDF ohne Fenster %s' % z)
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2]); await g.aus()
ALLE_LESBAR = r"""async([kon,seiten])=>{var K=eval(kon),o={n:0,w:0,t:0,F:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),a=recs('auftrag')[0],k=recs('kunde')[0],P=eval(seiten)(k.id,a.id),nimm=(ort)=>{var r=K();o.t+=r[0];if(r[1].length)o.F[ort]=r[1].slice(0,3)};
  for(var p of P){try{closeDialog()}catch(e){}p[1]();await w(30);document.querySelectorAll('.main .falt.zu').forEach(d=>d.classList.remove('zu'));document.querySelectorAll('.main details:not([open])').forEach(d=>d.open=true);await w(12);o.n++;nimm(p[0])}
  var N=Object.keys(window).filter(k=>{try{return typeof window[k]==='function'&&/(Dialog|Dlg|Oeffnen|Fenster)$/.test(k)&&!/^(open|close|confirm)Dialog/.test(k)}catch(e){return false}}),alt=window.confirm;window.confirm=()=>false;
  for(var f of N){for(var arg of [[],[null],[a.id],[k.id],[a],[k],[[],'firma']]){try{closeDialog()}catch(e){}S.stack=[];S.view='home';S.tab='dash';S.cur=null;try{S.id=a.id;S.view='auftrag';S.asec='ueb';var r=window[f].apply(null,arg);if(r&&r.catch)r.catch(()=>{})}catch(e){}await w(12);if(!document.querySelector('#scrim'))continue;
      o.w++;document.querySelectorAll('#scrim details:not([open])').forEach(d=>d.open=true);await w(8);nimm(f);break}}
  try{closeDialog()}catch(e){}window.confirm=alt;S.view='home';S.tab='dash';render();return o}"""
async def farbwahl(neu):
    'Farben: Jede der acht Farben sieht aus wie ihr Knopf, keine zwei sind gleich, alle sind bei Hell und Dunkel lesbar; alte Daten zeigen dieselbe Farbe wie bisher'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); await g.js("()=>navTo('einst')"); await g.pg.wait_for_timeout(300)
    WERT = "()=>[bgNow(),getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toUpperCase(),[].map.call(document.querySelectorAll('.bgsw[aria-pressed=\"true\"]'),b=>b.dataset.v).join()]"
    soll(await g.js(WERT) == ['petrol', '#D5E7E8', 'petrol'], 'Am Anfang gilt «Petrol», und so sieht es auch aus %s' % await g.js(WERT))
    z = await g.js(r"""async()=>{var o=[];for(var b of [...document.querySelectorAll('.bgsw')]){b.click();await new Promise(r=>setTimeout(r,60));var r=Store.cases.get('praef_'+Auth.user.id);o.push([b.textContent.trim(),b.style.getPropertyValue('--sw').trim().toUpperCase(),getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toUpperCase(),b.getAttribute('aria-pressed')==='true'&&document.querySelectorAll('.bgsw[aria-pressed="true"]').length===1,r.bg===b.dataset.v])}return o}""")
    falsch = [x for x in z if x[1] != x[2] or not x[3] or not x[4]]; soll(len(z) == 8 and not falsch and len({x[2] for x in z}) == 8, 'Acht Farben: jede wie ihr Knopf, jede anders, gemerkt bei der Person %s' % falsch)
    z = await g.js(r"""async kon=>{var K=eval(kon),F={},n=0,t=0,w=ms=>new Promise(r=>setTimeout(r,ms));for(var m of ['light','dark'])for(var f of BG_FAMILIES){setTheme(m);setBg(f.k);for(var s of ['dash','alle','kunden','rech','einst','admin']){S.stack=[];navTo(s);await w(45);var r=K();n++;t+=r[0];if(r[1].length)F[m+' '+f.n+' '+s]=r[1].slice(0,3)}}setTheme('light');return {n:n,t:t,F:F}}""", KONTRAST)
    soll(z['n'] == 96 and z['t'] > 2000 and not z['F'], 'Alle acht bei Hell und Dunkel auf sechs Seiten (%d Texte): überall gut lesbar %s' % (z['t'], json.dumps(z['F'], ensure_ascii=False)[:1200]))
    # Jede Seite und jedes Fenster, hell und dunkel (in der Grundfarbe)
    await g.js("()=>setBg('petrol')")
    for m, nm in (('light', 'Hell'), ('dark', 'Dunkel')):
        await g.js("m=>setTheme(m)", m); z = await g.js(ALLE_LESBAR, [KONTRAST, SCHALTER_SEITEN]); soll(z['n'] > 60 and z['w'] > 60 and not z['F'], '%s: %d Seiten und %d Fenster mit %d Texten, überall gut lesbar %s' % (nm, z['n'], z['w'], z['t'], json.dumps(z['F'], ensure_ascii=False)[:1200]))
    await g.js("()=>{setTheme('light');navTo('einst')}")
    # Neustart: Schon vor dem Anmelden in der gewählten Farbe
    await g.js("()=>{setBg('blau');prefSave()}"); await g.pg.wait_for_timeout(700); await g.pg.reload(wait_until='commit'); await g.pg.wait_for_function("()=>document.body&&document.documentElement.hasAttribute('data-theme')"); v = await g.js("document.documentElement.getAttribute('data-bg')"); await g.warte("!!document.querySelector('#pw')"); await g.anmelden(); soll([v, (await g.js(WERT))[:2]] == ['blau', ['blau', '#D9E7F5']], 'Nach dem Neustart sofort wieder «Blau», auch nach dem Anmelden')
    # Alte Daten: «blue» hiess die Grundfarbe
    z = await g.js("async()=>{var r=Store.cases.get('praef_'+Auth.user.id);r.bg='blue';lsSet('servicemappe.bg','blue');prefApply();navTo('einst');await new Promise(x=>setTimeout(x,200));return (%s)()}" % WERT); soll(z == ['petrol', '#D5E7E8', 'petrol'], 'Wer bisher nichts gewählt hatte, sieht dieselbe Farbe wie vorher, und sie heisst richtig: Petrol %s' % z)
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2]); await g.aus()
PASST = r"""()=>{/* Ragt Schrift über den Rand ihres Kästchens? Ist ein Kästchen auf zwei Spalten zerrissen? */
 var aus=[],W=document.querySelector('#scrim .dialog')||document.querySelector('#app')||document.body,tw=document.createTreeWalker(W,NodeFilter.SHOW_TEXT),n,R=document.createRange(),zahl=0;
 var kasten=(c)=>{var r=c.borderRadius!=='0px'||c.boxShadow!=='none',b=['Top','Right','Bottom','Left'].filter(s=>parseFloat(c['border'+s+'Width'])>0&&!/, 0\)$|transparent/.test(c['border'+s+'Color'])).length>=3,h=!/, 0\)$|transparent/.test(c.backgroundColor);return b||(r&&h)};
 while(n=tw.nextNode()){var t=n.nodeValue.trim();if(!t)continue;var e=n.parentElement;if(!e||/^(SCRIPT|STYLE|TITLE|OPTION|TEXTAREA)$/.test(e.tagName)||e.closest('.vh,[aria-hidden=true],svg,canvas,.pv,iframe'))continue;if(!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
   R.selectNodeContents(n);var L=[...R.getClientRects()].filter(r=>r.width>1&&r.height>1);if(!L.length)continue;zahl++;
   for(var a=e,s=0;a&&a!==W.parentElement&&s<9;a=a.parentElement,s++){var c=getComputedStyle(a);if(/auto|scroll|hidden|clip/.test(c.overflowX))break;if(c.position==='fixed')break;if(!kasten(c))continue;var b=a.getBoundingClientRect(),z=L.filter(r=>r.right>b.right+1.5||r.left<b.left-1.5||r.bottom>b.bottom+2.5||r.top<b.top-2.5);if(z.length&&a.getClientRects().length===1){aus.push('«'+t.slice(0,34)+'» ragt '+Math.round(Math.max(z[0].right-b.right,b.left-z[0].left,z[0].bottom-b.bottom,b.top-z[0].top))+' px aus '+a.tagName+'.'+String(a.className).slice(0,26));break}if(c.position==='absolute')break}}
 W.querySelectorAll('.card,.zl,.zlz,.tile,.note,.grp').forEach(k=>{if(k.getClientRects().length>1&&getComputedStyle(k).display!=='inline')aus.push('zerrissen: '+(k.id||k.className)+' «'+k.textContent.trim().slice(0,30)+'»')});
 var tb=document.querySelector('.topbar .title b'),nb=document.querySelector('.topbar .newbtn');if(tb&&tb.offsetParent&&!document.querySelector('#scrim')&&(tb.scrollHeight>tb.clientHeight+3||tb.scrollWidth>tb.clientWidth+1))aus.push('Titel abgeschnitten «'+tb.textContent.trim()+'»');if(nb&&nb.offsetParent&&innerWidth<700&&Math.abs(nb.offsetWidth-nb.offsetHeight)>2)aus.push('Plus-Knopf ist nicht rund: '+nb.offsetWidth+' × '+nb.offsetHeight);
 /* Knöpfe, Zahlen und Felder bleiben in ihrem Kästchen */
 W.querySelectorAll('.card button,.card .cnt,.card .pill,.card input,.card select').forEach(e=>{if(!e.offsetParent)return;var k=e.closest('.card'),r=e.getBoundingClientRect(),b=k.getBoundingClientRect();if(r.width<2||k.getClientRects().length>1||r.right<=b.right+1.5&&r.left>=b.left-1.5)return;for(var a=e.parentElement;a&&a!==k;a=a.parentElement)if(/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX))return;aus.push('ragt aus dem Kästchen: '+e.tagName+'.'+String(e.className).slice(0,24)+' «'+(e.textContent.trim()||k.textContent.trim()).slice(0,30)+'»')});
 /* Zwei Angaben nebeneinander kleben nicht aneinander */
 W.querySelectorAll('div,li,summary,p,h2,h3').forEach(k=>{if(!k.offsetParent||k.children.length<2||!/flex|grid/.test(getComputedStyle(k).display))return;var T=[...k.children].map(x=>{var t=x.textContent.trim();if(!t||t.length>48||x.querySelectorAll('*').length>3||!x.offsetParent||x.closest('.vh')||x.offsetWidth<3||x.offsetHeight<9||/absolute|fixed/.test(getComputedStyle(x).position))return null;var q=document.createRange();q.selectNodeContents(x);var L=[...q.getClientRects()].filter(r=>r.width>1&&r.height>6);if(!L.length)return null;var bx=x.getBoundingClientRect(),zu=[x,...x.querySelectorAll('*')].some(y=>getComputedStyle(y).textOverflow==='ellipsis');return [x,Math.max(zu?bx.left:-1e9,Math.min(...L.map(r=>r.left))),Math.min(zu?bx.right:1e9,Math.max(...L.map(r=>r.right))),Math.min(...L.map(r=>r.top)),Math.max(...L.map(r=>r.bottom)),x.getBoundingClientRect()]}).filter(Boolean);
   for(var i=1;i<T.length;i++){var u=T[i-1],v=T[i];if(Math.min(u[4],v[4])-Math.max(u[3],v[3])<8)continue;var l=u[1]<v[1]?u:v,r=l===u?v:u;if(r[1]-l[2]<2.5&&r[1]>l[1]+4)aus.push('klebt: «'+l[0].textContent.trim().slice(0,28)+'» an «'+r[0].textContent.trim().slice(0,20)+'»')}});
 W.querySelectorAll('.ddsum,.zl-w,.rkb').forEach(e=>{if(!e.offsetParent||!e.clientHeight||!(e.scrollHeight>e.clientHeight+4||e.scrollWidth>e.clientWidth+2))return;var c=getComputedStyle(e);if(e.matches('.ddgrp:not(.awz)>summary>.ddsum')&&c.textOverflow==='ellipsis'&&c.whiteSpace==='nowrap'&&e.clientWidth>60)return;aus.push('Angabe abgeschnitten «'+e.textContent.trim().slice(0,44)+'»')});   /* Vorschau auf einem Kasten zum Aufklappen: darf mit «…» enden. Eine Wahl, ein Wert und ein Betrag stehen ganz da */
 return [zahl,[...new Set(aus)]]}"""
PASST_SEITEN = r"""async([kon,seiten])=>{var K=eval(kon),o={n:0,t:0,F:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),P=eval(seiten)(recs('kunde')[0].id,recs('auftrag')[0].id);try{closeDialog()}catch(e){}for(var p of P){try{closeDialog()}catch(e){}p[1]();await w(30);document.querySelectorAll('.main .falt.zu').forEach(d=>d.classList.remove('zu'));document.querySelectorAll('.main details:not([open])').forEach(d=>d.open=true);await w(15);var r=K();o.n++;o.t+=r[0];if(r[1].length)o.F[p[0]]=r[1].slice(0,4)}return o}"""
async def passt(neu):
    'Alles passt in sein Kästchen: keine Schrift ragt über den Rand, kein Kästchen ist auf zwei Spalten zerrissen, auf jeder Seite und in jedem Fenster, vom kleinen Handy bis zum breiten Bildschirm'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); await g.pg.add_style_tag(content='.toast,#toast{display:none!important}')
    for b, h in ((360, 740), (412, 900), (820, 1100), (1100, 800), (1280, 860), (1700, 1000)):
        await g.pg.set_viewport_size({'width': b, 'height': h})
        z = await g.js(PASST_SEITEN, [PASST, SCHALTER_SEITEN])
        soll(z['n'] > 60 and z['t'] > 1500 and not z['F'], '%d breit: %d Seiten mit %d Texten, alles in seinem Kästchen %s' % (b, z['n'], z['t'], json.dumps(z['F'], ensure_ascii=False)[:2500]))
    for b, h in ((360, 740), (1280, 860)):
        await g.pg.set_viewport_size({'width': b, 'height': h})
        z = await g.js(r"""async kon=>{var K=eval(kon),o={n:0,t:0,F:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),a=recs('auftrag')[0],k=recs('kunde')[0],N=Object.keys(window).filter(k=>{try{return typeof window[k]==='function'&&/(Dialog|Dlg|Oeffnen|Fenster)$/.test(k)&&!/^(open|close|confirm)Dialog/.test(k)}catch(e){return false}}),alt=window.confirm;window.confirm=()=>false;
      for(var f of N){for(var arg of [[],[null],[a.id],[k.id],[a],[k],[[],'firma']]){try{closeDialog()}catch(e){}S.stack=[];S.view='home';S.tab='dash';S.cur=null;try{S.id=a.id;S.view='auftrag';S.asec='ueb';var r=window[f].apply(null,arg);if(r&&r.catch)r.catch(()=>{})}catch(e){}await w(12);if(!document.querySelector('#scrim'))continue;
          o.n++;document.querySelectorAll('#scrim details:not([open])').forEach(d=>d.open=true);await w(8);var q=K();o.t+=q[0];if(q[1].length)o.F[f]=q[1].slice(0,3);break}}
      try{closeDialog()}catch(e){}window.confirm=alt;S.view='home';S.tab='dash';render();return o}""", PASST)
        soll(z['n'] > 60 and not z['F'], '%d breit: %d Fenster mit %d Texten, alles in seinem Kästchen %s' % (b, z['n'], z['t'], json.dumps(z['F'], ensure_ascii=False)[:2500]))
    # Sprachen mit langen Wörtern
    for l in ('ru', 'zu', 'es'):
        await g.js("l=>{lsSet('davidsapp.uilang',l);uiRefresh()}", l); await g.pg.wait_for_timeout(700)
        for b, h in ((360, 740), (1280, 860)):
            await g.pg.set_viewport_size({'width': b, 'height': h}); z = await g.js(PASST_SEITEN, [PASST, SCHALTER_SEITEN]); soll(z['n'] > 60 and not z['F'], '%s, %d breit: %d Seiten mit %d Texten, alles in seinem Kästchen %s' % (l, b, z['n'], z['t'], json.dumps(z['F'], ensure_ascii=False)[:2500]))
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2]); await g.aus()

ALT_MESS = r"""async([seiten,merk])=>{/* Lage aller sichtbaren Teile auf jeder Seite; beim zweiten Mal: Was steht anderswo? */
 var w=ms=>new Promise(r=>setTimeout(r,ms)),P=eval(seiten)(recs('kunde')[0].id,recs('auftrag')[0].id),o={n:0,t:0,F:{}},M=window.__LAGE=window.__LAGE||{},l=document.documentElement.lang;
 var mess=()=>[].map.call(document.querySelectorAll('body *'),e=>{if(/^(SCRIPT|STYLE)$/.test(e.tagName))return 0;var r=e.getBoundingClientRect();return r.width<1||r.height<1?0:[e.tagName.toLowerCase()+'.'+(typeof e.className==='string'?e.className:'').slice(0,34),r.left,r.top,r.width,r.height]}).filter(Boolean);
 for(var p of P.concat([['sperre',()=>lockApp('')]])){try{closeDialog()}catch(e){}p[1]();await w(p[0]==='sperre'?900:60);/* Die Karte auf der Anmeldeseite rechnet ihre Lage aus ihrer Höhe; auf einem langsamen Gerät kommen die übersetzten Regeln erst danach */if(p[0]==='sperre'){if(ALT.an)altHat();wandPlatz();await w(60)}var L=mess(),k=l+'/'+p[0];o.n++;o.t+=L.length;if(merk){M[k]=L;continue}
   var A=M[k]||[],D=[];if(A.length!==L.length)D.push(A.length+' statt '+L.length+' Teile');else L.forEach((x,i)=>{if(x[0]!==A[i][0]||[1,2,3,4].some(j=>Math.abs(x[j]-A[i][j])>1.5))D.push(x[0]+' '+x.slice(1).map(Math.round)+' statt '+A[i].slice(1).map(Math.round))});if(D.length)o.F[k]=[D.length].concat(D.slice(0,3))}
 return o}"""
async def altes_android(neu):
    'Handy, dessen «Android System WebView» nie erneuert wurde: Die Gestaltung wird in die alte Schreibweise übersetzt, keine Regel geht verloren, alles steht am gleichen Ort; auf einem aktuellen Gerät geschieht nichts'
    if BROWSER in ('webkit', 'firefox'): soll(True, 'Das alte WebView ist immer Chromium'); return
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); await g.pg.set_viewport_size({'width': 390, 'height': 800})
    z = await g.js("()=>[ALT.an,Object.keys(ALT.kann).length,Object.values(ALT.kann).every(Boolean),[...document.querySelectorAll('style')].some(e=>e.altNeu!==undefined)]"); soll(z == [False, 9, True, False], 'Auf einem aktuellen Gerät ist nichts übersetzt %s' % z)
    NEIN = "ALT.kann={inset:false,is:false,nicht:false,has:false,dvh:false,min:false,inline:false,ecke:false,cont:false}"
    z = await g.js(r"""()=>{var K={},rest={},o={blaetter:0,alt:0,neu:0};Object.keys(ALT.kann).forEach(k=>K[k]=false);
      var zahl=t=>{var e=document.createElement('style');e.media='not all';e.textContent=t;document.head.appendChild(e);var f=R=>[].reduce.call(R,(n,r)=>n+(r.type===1?1:r.cssRules&&r.type!==7?f(r.cssRules):0),0),n=f(e.sheet.cssRules);e.remove();return n};
      document.querySelectorAll('style').forEach(e=>{var t=e.textContent;if(t.length>4e5&&/@font-face/.test(t))return;[false,true].forEach(r=>{var u=altStil(t,K,r);if(!r){o.blaetter++;o.alt+=zahl(t);o.neu+=zahl(u)}
        (u.match(/(?:^|[;{\s])inset(?:-inline)?(?:-start|-end)?\s*:|:is\(|:where\(|:has\(|:not\([^()]*,|\d[dsl]v[hw]\b|[^\w-](?:min|max|clamp)\(|@container|(?:margin|padding)-inline\s*:|border-(?:start|end)-(?:start|end)/g)||[]).forEach(x=>rest[x.trim()]=1+(rest[x.trim()]||0))})});
      o.rest=rest;o.hat=ALT.hat.length;ALT.hat=[];return o}""")
    soll(z['blaetter'] > 40 and z['alt'] > 3000 and z['neu'] == z['alt'] and not z['rest'] and z['hat'] > 15, 'Alle Regeln übersetzt, keine neue Schreibweise übrig %s' % z)
    await g.pg.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}.toast,#toast{display:none!important}')
    ZU = "p=>{document.querySelector('#pw').value=p;document.querySelector('[data-act=\"unlock\"]').click()}"
    async def runde(l, merk):
        await g.js("l=>{lsSet('davidsapp.uilang',l);uiRefresh()}", l); await g.pg.wait_for_timeout(500); z = await g.js(ALT_MESS, [SCHALTER_SEITEN, merk]); await g.js(ZU, PASSWORT); await g.warte("Auth.unlocked"); await g.pg.wait_for_timeout(700); return z
    for l in ('ar', 'ar', 'de'): await runde(l, True)   # zweimal, denn beim ersten Besuch entsteht auf einzelnen Seiten noch etwas
    await g.js("()=>{" + NEIN + ";altEin()}"); await g.pg.wait_for_timeout(300)
    for l in ('de', 'ar'):
        z = await runde(l, False); soll(z['n'] > 60 and z['t'] > 5000 and not z['F'], 'Übersetzt, %s: %d Seiten mit %d Teilen, alles am gleichen Ort %s' % (l, z['n'], z['t'], json.dumps(z['F'], ensure_ascii=False)[:2500]))
    z = await g.js(r"""async()=>{var o=[],n=0,w=ms=>new Promise(r=>setTimeout(r,ms));for(var t of ['dash','kunden','rech','katalog','einst','admin','zu']){if(t==='zu')await lockApp();else{S.stack=[];navTo(t)}await w(500);ALT.hat.forEach(function(h,i){var q=h.x.split(',').map(x=>h.b+':has('+x.trim()+')').join(','),a=[];try{a=[].slice.call(document.querySelectorAll(q))}catch(e){o.push('geht nicht: '+q);return}var b=[].slice.call(document.querySelectorAll('[data-hat'+i+']'));n+=a.length;if(a.length!==b.length||a.some(e=>b.indexOf(e)<0))o.push(t+': '+q+' '+a.length+'/'+b.length)})}return [n,o.length,o.slice(0,4)]}""")
    soll(z[0] > 5 and not z[1], 'Was alte Handys selbst suchen müssen (:has), finden sie genau wie neue: %s' % z)
    soll(not g.fehler, 'keine Programmfehler %s' % g.fehler[:2]); await g.aus()

UMBRUCH = r"""()=>{var o=[],W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n,m,R=/\d{2}\.\d{2}\.\d{4}(, \d{2}:\d{2})?|\d{2}:\d{2}(–\d{2}:\d{2})?|[A-Z0-9]{4,5}(-[A-Z0-9]{4,5})+|(Luca|Noah|Eva) (Testmann|Muster)|Mia Probe|Petra Muster/g;
  while((n=W.nextNode())){var p=n.parentElement;if(!p||!p.offsetParent||/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(p.tagName)||p.closest('.protpage'))continue;R.lastIndex=0;while((m=R.exec(n.nodeValue))){var r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);var t=[...new Set([...r.getClientRects()].filter(q=>q.width>1).map(q=>Math.round(q.top)))];if(t.length>1){var z=p.closest('[class]');o.push(m[0]+' ('+(z?z.className:p.tagName)+')')}}}return o}"""
UMBR = {}
async def merk(g, T):   # merkt sich, was gerade auf dem Bildschirm steht (für alle_sprachen), und schaut auf die Umbrüche
    for x, y in await g.js(TEXTE): T.setdefault(x, y)
    for x in await g.js(UMBRUCH): UMBR.setdefault(id(T), []).append(x)
async def alle_sprachen(g, T, wo):
    soll(not UMBR.get(id(T)), '%s: Namen, Daten und Codes bleiben am Stück %s' % (wo, UMBR.get(id(T), [])[:5]))
    daten = await g.js("JSON.stringify([Auth.unlocked?allLive():[],Dev.label(),FIRMA.lesen()])"); L = [[t, y] for t, y in T.items() if re.search('[A-Za-zÄÖÜäöüß]{3}', t) and t not in MARKEN and not re.fullmatch(r'\(?\w+_…\.\w+\)?\.?|(https?://|www\.)\S+|[X-]+|PIN|[A-Z0-9]{4,5}(-[A-Z0-9]{4,5})+|(Luca|Noah|Eva) (Testmann|Muster)|Mia Probe|Petra Muster', t) and json.dumps(re.sub(' · [A-ZÄÖÜ]{1,3}$', '', t), ensure_ascii=False)[1:-1] not in daten]   # Dateinamen, Beispiele in Feldern und Zufallscodes sind überall gleich
    r = await g.js("""L=>{var S=APP_LANGS.map(x=>x[0]).filter(l=>l!=='de'),u=(t,l)=>{try{return !t||uiText(t,l)==null}catch(e){return true}};return L.map(x=>[x[0],S.filter(l=>u(x[0],l)&&u(x[1],l))]).filter(x=>x[1].length)}""", L)
    for t, l in r[:20]: print('::warning::Ohne Übersetzung (%s): «%s» in %s' % (wo, t[:140], 'allen Sprachen' if len(l) > 30 else ', '.join(l)))
    soll(len(L) > 25 and not r, '%s: %d Texte, alle in den 31 anderen Sprachen da (offen: %d)' % (wo, len(L), len(r)))
async def fernwartung(neu):
    'Fernwartung: Der Admin sperrt ein Gerät, gibt es wieder frei und blendet Firmen auf der Anmeldeseite aus. Ohne seine Unterschrift geht nichts davon, verloren geht nichts'
    OFFEN = "Auth.unlocked&&!GERF.tor&&!!document.querySelector('[data-act=\"nav\"]')"; ZU = "!Auth.unlocked&&!SCHN.sperrt&&!!document.querySelector('#gerZu')&&!document.querySelector('#lockBtn').disabled"; weg = '/sync1.php'
    async def als(g, wer, pw):
        await g.pg.wait_for_selector('#pw', timeout=60000)
        if await g.js("document.querySelector('#lgName').tagName") == 'SELECT': await g.js("n=>{var s=document.querySelector('#lgName');s.value=[...s.options].filter(o=>o.textContent.indexOf(n)>=0)[0].value;s.dispatchEvent(new Event('change',{bubbles:true}))}", wer)
        else: await g.pg.fill('#lgName', wer)
        await g.pg.fill('#pw', pw); await g.pg.press('#pw', 'Enter')
    async def ab(g): await g.js("async()=>{await gerWarten();await srvAbgleich(false)}")
    zeilen = lambda g: g.js("()=>[...document.querySelectorAll('#gerAndere .zlz')].map(x=>x.innerText.replace(/\\s+/g,' ').trim())")
    async def liste(g): await g.js("()=>{if(document.querySelector('#scrim'))closeDialog();admSeite('dat','geraete')}"); await g.pg.wait_for_timeout(400); await merk(g, T); return await zeilen(g)
    async def schalter(g, was, an):   # Gerät antippen, Schalter umlegen, Rückfrage bestätigen
        await liste(g); await g.tippe('[data-act="ger-auf"]'); s = '#scrim input[data-ger="%s"]' % was; await merk(g, T); soll(await g.js("s=>document.querySelector(s).checked", s) != an, 'Schalter «%s» steht richtig' % was); await g.pg.click(s)
        if was == 'zu' and an: await g.pg.wait_for_selector('#dlgOk'); await merk(g, T); await g.pg.click('#dlgOk')
        await g.warte("()=>!!document.querySelector('#gerWann')&&document.querySelector('%s').checked===%s" % (s, str(an).lower()), 20); await g.js("GERQ"); await merk(g, T); return await g.js("document.querySelector('#gerWann').innerText")
    async def anmeldeseite(g): await g.pg.wait_for_selector('#pw, [data-act="oeff-neu-team"]', timeout=90000); await g.pg.wait_for_timeout(500); await merk(g, T); return await g.js("()=>document.querySelector('.lock-card').innerText.replace(/\\s+/g,' ')")
    # ---- Einrichten: a ist der Admin im Büro, b das Handy von Luca
    T = {}; a = await neu(); await a.firma_gruenden(); await a.js(FIRMA_DA); await a.js("()=>gerMelden()"); SYNC.pop(weg, None)
    soll(not await a.js("!!gerInfo(Dev.id())") and 'Noch kein anderes Gerät' in str(await a.js("()=>{admSeite('dat','geraete');return document.querySelector('#gerAndere').innerText}")), 'Ein Gerät allein: nichts wird gemeldet, die Liste ist leer')
    await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s);newRec('kunde',{anrede:'Frau',nachname:'Geheimrat',ort:'Bern'})}", URL.replace('/app.html', weg))
    b = await aus_backup(neu, await sichern(a), a.code); await b.js("()=>{Dev.setName('Handy Luca');userDialog(null)}"); [await b.pg.fill(s, w) for s, w in (('#nuVor', 'Luca'), ('#nuNach', 'Testmann'), ('#nuPw', 'Luca-Pass1!'))]; await b.tippe('[data-act="nu-save"]')
    await b.warte("recs('benutzer').some(u=>u.name==='Luca Testmann')", 60); await b.pg.wait_for_timeout(1200); await b.js("lockApp()"); await als(b, 'Luca', 'Luca-Pass1!'); await b.pg.wait_for_selector('#pwN1', timeout=60000); await b.pg.fill('#pwN1', 'Luca-Pass2!'); await b.pg.fill('#pwN2', 'Luca-Pass2!'); await b.js("document.querySelector('#pwN1').closest('.dialog').querySelector('.btn.primary').click()"); await b.warte(OFFEN, 90)
    await b.warte("!!gerInfo(Dev.id())&&gerInfo(Dev.id()).wer==='Luca Testmann'", 20); await b.js("()=>{if(document.querySelector('#scrim'))closeDialog()}"); await ab(b); await ab(a); z = await liste(a)
    if int(await a.js("+APP_BUILD_NR")) < 387: [await g.js("()=>{GERF_AB=0}") for g in (a, b)]
    soll(len(z) == 1 and z[0].startswith('Handy Luca') and 'Luca Testmann' in z[0] and 'abgeglichen' in z[0], 'Admin › Abgleich & Geräte › Geräte: das andere Gerät mit Name, Person und letztem Abgleich %s' % z)
    ID = await b.js("Dev.id()"); z = await b.js("async i=>{var h=geraeteKarteHTML();return [h.indexOf('gerAndere')<0,await gerSetzen(i,{zu:1}),!!gerRegel(i)]}", await a.js("Dev.id()")); soll(z == [True, False, False], 'Mitarbeiter: keine Liste, keine Regel %s' % z)
    # ---- Sperren, während Luca arbeitet: ein neuer Kunde ist noch nicht abgeglichen, in einem Fenster steht angefangener Text
    await b.js("()=>{newRec('kunde',{anrede:'Frau',nachname:'Unterwegs',ort:'Thun'});openDialog('<h2>Notiz</h2><div class=\"fld\"><label class=\"lab\" for=\"probeT\">Notiz</label><textarea id=\"probeT\"></textarea></div>')}"); await b.pg.click('#probeT'); await b.pg.keyboard.type('Dieser angefangene Text darf nicht verloren gehen.')
    w = await schalter(a, 'zu', True); await a.js("gerWarten()"); z = await liste(a); soll('Unterwegs' in w and 'wird gesperrt' in z[0], 'Gesperrt: Es steht da, dass die Sperre noch unterwegs ist %s' % z)
    await b.js("()=>{window.ORD=[];var s=srvNurSenden,l=lockApp;srvNurSenden=async function(){ORD.push('senden');var r=await s.apply(this,arguments);ORD.push('gesendet');return r};lockApp=async function(){ORD.push('zu');return l.apply(this,arguments)}}")
    await ab(b); await b.warte(ZU, 40); x = await b.js("()=>{var k=document.querySelector('.lock-card').innerText;return [/Dieses Gerät ist gesperrt/.test(k),/Petra Muster/.test(k),!!document.querySelector('#scrim')]}"); await merk(b, T); soll(x == [True, True, False], 'Beim nächsten Abgleich geht die App dort zu und sagt, wer gesperrt hat %s' % x); x = await b.js("ORD.join()"); soll(x == 'senden,gesendet,zu', 'Bevor die App zugeht, sendet sie, was noch fehlt %s' % x)
    # auch auf älteren Handys, die «text-wrap» nicht kennen
    gr, y = b.pg.viewport_size, []; await b.js("()=>{var s=document.createElement('style');s.id='ohneTW';s.textContent='*{text-wrap:wrap!important}';document.head.appendChild(s)}")
    for br in range(250, 372, 10): await b.pg.set_viewport_size({'width': br, 'height': 860}); await b.pg.wait_for_timeout(120); y += await b.js(UMBRUCH)
    await b.pg.set_viewport_size(gr); await b.js("()=>document.getElementById('ohneTW').remove()"); soll(not y, 'Auch auf schmalen und älteren Handys bleiben Name, Datum und Zeit am Stück %s' % y[:3])
    await ab(a); z = await liste(a); soll('gesperrt' in z[0] and 'wird' not in z[0] and await a.js("recs('kunde').some(k=>k.nachname==='Unterwegs')"), 'Der Admin sieht, dass die Sperre angekommen ist; was Luca noch nicht abgeglichen hatte, ist da %s' % z)
    # ---- Luca kommt nicht mehr hinein und sieht nichts: gleich, nach einem Neustart, ohne Merker, ohne Verbindung
    SPION = "()=>{window.GES=[];new MutationObserver(function(){var t=document.body.innerText;if(/Geheimrat|Unterwegs|Kalender|Aufträge/.test(t))GES.push(t.slice(0,80))}).observe(document.body,{subtree:true,childList:true,characterData:true})}"
    await b.js(SPION); await als(b, 'Luca', 'Luca-Pass2!'); await b.pg.wait_for_timeout(300); await b.warte(ZU, 60); z1 = await b.js("GES"); await b.pg.reload(); await b.js("()=>localStorage.removeItem('servicemappe.gerZu')"); await b.js(SPION); await als(b, 'Luca', 'Luca-Pass2!'); await b.pg.wait_for_timeout(1500); await b.warte(ZU, 60); z2 = await b.js("GES")
    await b.ctx.route('**/sync1.php*', lambda r: r.abort()); await als(b, 'Luca', 'Luca-Pass2!'); await b.pg.wait_for_timeout(1500); await b.warte(ZU, 60); z3 = await b.js("GES"); await b.ctx.unroute('**/sync1.php*'); soll(z1 == z2 == z3 == [], 'Mitarbeiter mit richtigem Passwort: bleibt zu, nichts vom Inhalt erscheint (auch nach Neustart und ohne Verbindung) %s' % [z1, z2, z3])
    # ---- Der Admin am gesperrten Gerät: gesperrt lassen, nur für sich öffnen
    await als(b, 'Admin', PASSWORT); await b.pg.wait_for_selector('[data-act="ger-frei"]', timeout=60000); await merk(b, T); x = await b.js("()=>{render();navTo('kunden');render();openDialog('<h2>Etwas</h2>');return [!!document.querySelector('[data-act=\"ger-frei\"]'),!document.querySelector('.main'),!document.querySelector('#scrim')]}"); soll(x == [True, True, True], 'Solange die Frage dasteht, erscheint nichts vom Inhalt, auch wenn die App eine Seite zeigen will %s' % x); await b.tippe('[data-act="ger-bleibt"]'); await b.warte(ZU, 60); z = [await b.js("gerRegel===undefined||!Auth.unlocked")]
    await als(b, 'Admin', PASSWORT); await b.pg.wait_for_selector('[data-act="ger-ich"]', timeout=60000); await b.tippe('[data-act="ger-ich"]'); await b.warte(OFFEN, 60); z.append(await b.js("isAdmin()&&!!gerRegel(Dev.id()).zu")); await b.js("lockApp()"); await b.warte(ZU, 30); await als(b, 'Luca', 'Luca-Pass2!'); await b.pg.wait_for_timeout(1500); await b.warte(ZU, 60); z.append(True); soll(z == [True] * 3, 'Der Admin meldet sich dort an: Er kann es gesperrt lassen oder nur für sich öffnen; Luca bleibt draussen')
    # ---- Sperrt sich die App, während die Frage dasteht, geht es danach normal weiter
    await als(b, 'Admin', PASSWORT); await b.pg.wait_for_selector('[data-act="ger-frei"]', timeout=60000); await b.js("lockApp('Automatisch gesperrt')"); await b.warte(ZU, 30); await b.pg.wait_for_timeout(300); soll(await b.js("!GERF.tor&&!GERF.ja"), 'Automatische Sperre, während die Frage dasteht: Nichts bleibt hängen')
    # ---- Freigeben aus der Ferne: Luca kommt hinein, sein angefangener Text ist da
    w = await schalter(a, 'zu', False); await a.js("gerWarten()"); await als(b, 'Luca', 'Luca-Pass2!'); await b.warte(OFFEN, 60); await b.pg.wait_for_function("/Dein angefangener Text/.test((document.querySelector('#scrim')||{innerText:''}).innerText)", timeout=20000); t = await b.js("document.querySelector('#scrim textarea').value"); await b.js("closeDialog()"); await ab(b); await ab(a); z = await liste(a)
    soll('Unterwegs' in w and t == 'Dieser angefangene Text darf nicht verloren gehen.' and 'gesperrt' not in z[0] and not await b.js("!!gerZu()"), 'Aus der Ferne freigegeben: Beim nächsten Anmelden fragt das Gerät nach und öffnet sich; der angefangene Text ist da %s' % z)
    x = await b.js("async()=>{lsSet('servicemappe.entwurf',JSON.stringify(await Sec.enc(Sec.key,JSON.stringify({u:Auth.user.id,at:Date.now(),h:'Notiz',F:[{l:'Notiz',t:'Noch ein angefangener Text'}]}))));GERF.tor=true;await entwZeigen();var r=[!!lsGet('servicemappe.entwurf'),!document.getElementById('scrim')];GERF.tor=false;localStorage.removeItem('servicemappe.entwurf');return r}"); soll(x == [True, True], 'Solange die Sperre geprüft wird, bleibt ein angefangener Text aufgehoben %s' % x)
    # ---- Fälschen: ohne Unterschrift, alte Regel als neue, Löschen ohne Unterschrift
    z = await a.js("""async i=>{var r=gerRegel(i),o=[],n=Alarm.list().length,K=x=>JSON.parse(JSON.stringify(x)),jetzt=Date.now();function neu(x){MERGE_CTX={bad:0,dev:'x'};return mergeIncoming(x)}
      var f=K(r);f.zu=1;f.at=jetzt+5;f.updatedAt=jetzt+1000;o.push(await neu(f));var alt=K(r);alt.zu=1;alt.at=r.at-1000;alt.asig=await ASig.sign(canonGer(alt));alt.updatedAt=jetzt+2000;o.push(await neu(alt));
      o.push(await neu({id:r.id,kind:'geraetregel',deleted:true,updatedAt:jetzt+3000}));var g=K(r);g.id='gr_anders';g.updatedAt=jetzt+4000;o.push(await neu(g));var h={id:r.id,kind:'kunde',nachname:'x',createdAt:1,updatedAt:jetzt+5000};o.push(await neu(h));o.push(await neu({id:'gi_'+i,kind:'geraetinfo',dev:'jemand',n:'Falsch',updatedAt:jetzt+6000}));
      o.push(gerRegel(i).zu,gerRegel(i).asig===r.asig,Alarm.list().length-n);Alarm.clear();return o}""", ID)
    soll(z == [False] * 6 + [0, True, 4], 'Ohne Unterschrift des Admins: keine Regel, keine alte als neue, kein Löschen, und der Admin wird gewarnt %s' % z)
    # ---- Firma ausblenden: Das Gerät hat nur diese eine Firma. Es bestätigt die Regel gleich, zu sehen ist nichts anderes
    w = await schalter(a, 'aus', True); await a.js("gerWarten()"); await ab(b); await b.pg.wait_for_timeout(1300); await ab(b); await ab(a); z = await liste(a); x = await b.js("()=>[FIRMA.lesen(),Auth.unlocked,gerInfo(Dev.id()).aus]"); soll('ausgeblendet' in z[0] and x == [None, True, 1], 'Firma ausgeblendet auf einem Gerät mit nur einer Firma: angekommen, die App bleibt offen, von anderen Firmen erfährt der Admin nichts %s %s' % (z, x))
    # ---- Zweite Firma auf diesem Gerät: Auf der Anmeldeseite steht nur sie
    async with b.pg.expect_navigation(timeout=60000): await b.js("n=>{firmaAnlegen(n)}", 'Beta GmbH')
    await b.pg.wait_for_selector('[data-act="oeff-neu-team"]', timeout=90000); await b.firma_gruenden()
    async with b.pg.expect_navigation(timeout=60000): await b.js("()=>{lockApp().then(()=>firmaOeffnen(1))}")
    await als(b, 'Luca', 'Luca-Pass2!'); await b.warte(OFFEN, 60); await b.warte("fiHier().aus===1", 20)
    async with b.pg.expect_navigation(timeout=60000): await b.js("()=>{lockApp()}")
    k = await anmeldeseite(b); z = await b.js("FIRMA.n"); f = await b.js("!!document.querySelector('.fi-lock')"); await b.tippe('[data-act="anm-mehr"]'); await b.pg.wait_for_selector('[data-act="fi-andere"]', timeout=10000); m = await b.js("document.querySelector('.lock').innerText"); soll(z == 2 and not f and 'Muster Service' not in k + m and 'Andere Firma öffnen' in m, 'Nach dem Sperren steht die andere Firma da; die ausgeblendete ist nirgends genannt, unter «Mehr» steht «Andere Firma öffnen» «%s»' % ' '.join(m.split())[:150])
    await b.pg.reload(); await anmeldeseite(b); soll(await b.js("FIRMA.n") == 2, 'Auch nach einem Neustart'); await b.tippe('[data-act="anm-mehr"]'); await b.pg.wait_for_timeout(300)
    # ---- Mit ihrem Namen lässt sie sich öffnen
    await b.tippe('[data-act="fi-andere"]'); await b.pg.fill('#fiA', 'Muster'); await b.tippe('[data-act="fi-andere-ok"]'); e = await b.js("document.querySelector('#fiErr').textContent"); await merk(b, T); await b.pg.fill('#fiA', '  muster  SERVICE gmbh ')
    async with b.pg.expect_navigation(timeout=60000): await b.pg.press('#fiA', 'Enter')
    k = await anmeldeseite(b); soll(e == 'Diese Firma gibt es auf diesem Gerät nicht.' and await b.js("FIRMA.n") == 1 and 'Muster Service GmbH' in k, '«Andere Firma öffnen»: mit einem Teil des Namens nicht, mit dem ganzen schon (Gross und Klein egal)')
    # ---- Aus der Ferne wieder zeigen
    w = await schalter(a, 'aus', False); await a.js("gerWarten()"); await als(b, 'Luca', 'Luca-Pass2!'); await b.warte(OFFEN, 60); await ab(b); await b.warte("fiHier().aus===0", 20); await b.js("lockApp()"); await anmeldeseite(b); z = await b.js("()=>[FIRMA.n,[...document.querySelectorAll('.fi-lock [data-act=\"fi-auf\"]')].map(x=>x.textContent).join('|'),!!document.querySelector('[data-act=\"fi-andere\"]')]"); soll(z == [1, 'Muster Service GmbH|Beta GmbH', False], 'Aus der Ferne wieder gezeigt: Beide stehen zur Wahl %s' % z)
    # ---- Eigenes Gerät: Admin › Firma › Firmen auf diesem Gerät, für jede Firma ein Schalter; alle ausgeblendet geht auch
    await als(b, 'Admin', PASSWORT); await b.warte(OFFEN, 60); await b.js("()=>admSeite('fa','firmen')"); await b.pg.wait_for_timeout(400); await b.pg.click('#fiKarte [data-act="fi-wahl"] >> nth=1'); x = await b.js("()=>[!!document.querySelector('#scrim [data-act=\"fi-weg\"]'),document.querySelector('#scrim h2').textContent]"); await merk(b, T); await b.pg.click('#scrim input[data-fiaus]'); await b.warte("fiListe()[1].aus===1", 10); await b.js("closeDialog()"); await b.pg.wait_for_timeout(300)
    await b.pg.click('#fiKarte [data-act="fi-wahl"] >> nth=0'); x.append(await b.js("!!document.querySelector('#scrim [data-act=\"fi-weg\"]')")); await b.pg.click('#scrim input[data-fiaus]'); await b.warte("fiListe()[0].aus===1&&gerRegel(Dev.id()).aus===1", 10); await b.js("closeDialog()"); k = await b.js("document.querySelector('#fiKarte').innerText.replace(/\\s+/g,' ')"); await merk(b, T); soll(x == [True, 'Beta GmbH', False] and k.count('ausgeblendet') == 2, 'Eigenes Gerät: Jede Firma lässt sich ausblenden, entfernen nur eine andere %s' % x)
    await b.js("lockApp()"); k = await anmeldeseite(b); await b.tippe('[data-act="anm-mehr"]'); await b.pg.wait_for_timeout(300); m = await b.js("document.querySelector('.lock').innerText"); await merk(b, T); soll('Beta' not in k + m and 'Muster Service' not in k + m and 'Andere Firma öffnen' in m and await b.js("FIRMA.n") == 1, 'Alle ausgeblendet: Es steht kein Name da, nur die Anmeldung der zuletzt geöffneten'); await b.js("zrSchritt()"); await b.pg.wait_for_timeout(300)
    # ---- Dieses Gerät sperren: Der Admin kommt ohne Frage hinein, Luca nicht
    await als(b, 'Admin', PASSWORT); await b.warte(OFFEN, 60); await b.js("()=>{fiZeigen(1,false);admSeite('dat','geraete')}"); await b.pg.wait_for_timeout(500); await b.tippe('input[data-ger="hier"]'); await b.warte("!!(gerRegel(Dev.id())||{}).zu&&GERF.ich", 10); z = [await b.js("Auth.unlocked")]; await b.js("()=>{lockApp()}"); await b.warte(ZU, 60); await als(b, 'Luca', 'Luca-Pass2!'); await b.pg.wait_for_timeout(1500); await b.warte(ZU, 60); await als(b, 'Admin', PASSWORT); await b.warte(OFFEN, 60); z.append(await b.js("isAdmin()"))
    await b.js("()=>admSeite('dat','geraete')"); await b.pg.wait_for_timeout(500); await b.tippe('input[data-ger="hier"]'); await b.warte("!(gerRegel(Dev.id())||{}).zu", 10); await b.js("GERQ"); await b.js("()=>{lockApp()}"); await b.pg.wait_for_timeout(800); await als(b, 'Luca', 'Luca-Pass2!'); await b.warte(OFFEN, 60); z.append(True); soll(z == [True] * 3, '«Dieses Gerät sperren»: nur der Admin kommt hinein, ohne Frage; danach wieder frei')
    # ---- Aus der Liste nehmen: weg, bis sich das Gerät wieder meldet
    await ab(b); await ab(a); await liste(a); await a.tippe('[data-act="ger-auf"]'); await a.tippe('[data-act="ger-weg"]'); await a.pg.wait_for_selector('#dlgOk'); await merk(a, T); await a.pg.click('#dlgOk'); await a.warte("!document.querySelector('#gerAndere [data-act=\"ger-auf\"]')", 20); await ab(a); await ab(b); await b.js("gerMelden()"); await ab(b); await ab(a); z = await liste(a); soll(len(z) == 1 and z[0].startswith('Handy Luca'), 'Aus der Liste genommen: Meldet es sich wieder, steht es wieder da %s' % z)
    # ---- Ohne Server, mit Datei: Die Sperre wirkt, sobald das ganze Paket gelesen ist
    for g in (a, b): await g.js("()=>{var s=settings();srvConfAlt=srvConf;srvConf=srvConfV246=function(){return {url:'',token:''}}}")
    w = await schalter(a, 'zu', True); await a.js("()=>{for(var i=0;i<60;i++)newRec('kunde',{anrede:'Frau',nachname:'Datei '+i})}"); d = await a.js("async()=>{await Local.flushAll();var p=await QRS.pack(''),s='';p.bytes.forEach(function(x){s+=String.fromCharCode(x)});return btoa(s)}")
    z = await b.js("async d=>{var s=atob(d),b=new Uint8Array(s.length);for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i);await QRS.unpack(b);return [recs('kunde').filter(k=>/^Datei /.test(k.nachname)).length,Auth.unlocked]}", d); await b.warte(ZU, 30); soll('die Datei senden' in w and z == [60, True], 'Ohne Server: Die Sperre kommt mit der Datei; zuerst ist alles eingelesen %s' % z)
    x = [await g.js("()=>Alarm.list().map(x=>x.t)") for g in (a, b)]; soll(x == [[], []], 'Keine falschen Warnungen %s' % x)
    # ---- Im Protokoll steht, was der Admin getan hat; alles ist in jeder Sprache da
    await a.js("()=>{if(document.querySelector('#scrim'))closeDialog();S.stack=[];S.view='home';S.tab='admin';S.admDir=null;S.admSub='protokoll';render()}"); await a.pg.wait_for_timeout(900); t = await a.js("document.querySelector('.main').innerText"); await merk(a, T); soll('Gerät gesperrt: Handy Luca' in t and 'Gerät freigegeben: Handy Luca' in t and 'Firma auf der Anmeldeseite ausgeblendet: Handy Luca' in t, 'Das Protokoll nennt jede Sperre'); await alle_sprachen(a, T, 'Geräte und Firmen')

async def startseite(neu):
    'Startseite: überall dieselbe Form, jede Zeile führt an ihren Ort, Zurück geht eine Seite zurück. Löschen und Ersetzen nur mit Admin-Passwort oder Generalschlüssel; danach ist auch der Name der Firma weg'
    ZEILEN = "()=>[...document.querySelectorAll('.lock .zlz')].map(z=>z.querySelector('.zl-t>span').textContent.trim())"; OFFEN = "Auth.unlocked&&!!document.querySelector('[data-act=\"nav\"]')"
    TITEL = "()=>document.querySelector('.lock h1').textContent.trim()"
    async def tipp(g, akt): await g.tippe('[data-act="%s"]' % akt); await g.pg.wait_for_timeout(350); await merk(g, T); return await g.js(TITEL)
    async def fenster(g): t = await g.js("(document.querySelector('#scrim h2')||{textContent:''}).textContent"); await merk(g, T); await g.js("()=>{if(document.querySelector('#scrim'))closeDialog()}"); return t
    async def zurueck(g): r = await g.js("zrSchritt()"); await g.pg.wait_for_timeout(350); return [r, await g.js(TITEL)]
    async def bereit(g): await g.pg.wait_for_selector('#pw, [data-act="oeff-neu-team"]', timeout=90000); await g.pg.wait_for_timeout(500)
    async def loeschen(g, wort):   # Mehr › Gerät zurücksetzen (oder Firma löschen) › Passwort; gibt die Meldung zurück, leer = gelöscht
        if await g.js("!document.querySelector('[data-act=\"reset-ask\"]')"): await tipp(g, 'anm-mehr')
        await g.tippe('[data-act="reset-ask"]'); await g.pg.wait_for_selector('#rsPw', timeout=10000); await g.pg.fill('#rsPw', wort); await g.pg.click('#rsGo')
        await g.pg.wait_for_function("()=>{var e=document.querySelector('#rsErr');return !e||e.textContent||/gelöscht/.test(document.querySelector('#rsGo').textContent)}", timeout=60000); e = await g.js("(document.querySelector('#rsErr')||{textContent:''}).textContent")
        await merk(g, T)
        if e: await g.js("closeDialog()")
        else: await g.pg.wait_for_selector('#rsDone', timeout=90000)
        return e
    async def codes(g): c = await g.js("()=>{CD={inh:null,bil:null,dep:true,neu:cdErzeugen()};return CD.neu}"); await g.js("cdSchritt3()"); await g.pg.fill('#cdGs2', c['gs']); await g.pg.fill('#cdWk2', c['wk']); await g.pg.click('#cdGo'); await g.warte("/Codes geändert/.test(document.body.innerText)", 60); await g.js("closeDialog()"); await g.pg.wait_for_timeout(300); return c
    async def firma_dazu(g, name):
        async with g.pg.expect_navigation(timeout=60000): await g.js("n=>{firmaAnlegen(n)}", name)
        await g.pg.wait_for_selector('[data-act="oeff-neu-team"]', timeout=90000)
    async def zu(g, i):
        async with g.pg.expect_navigation(timeout=60000): await g.js("i=>{firmaOeffnen(i)}", i)
        await bereit(g)
    # ---- Leeres Gerät
    T = {}; a = await neu(); await merk(a, T); z = await a.js(ZEILEN); soll(await a.js(TITEL) == 'Willkommen' and z == ['Neu anfangen', 'Zu einem bestehenden Team', 'Aus Backup wiederherstellen', 'Notfall: Was tun, wenn …', 'Sprache'], 'Leeres Gerät: eine Frage, drei Antworten, dazu Notfall und Sprache %s' % z)
    await tipp(a, 'anm-team'); await merk(a, T); await zurueck(a); await tipp(a, 'add-used'); await merk(a, T); await zurueck(a); await a.tippe('[data-act="oeff-neu-team"]'); await a.pg.wait_for_selector('#mkUmstieg'); await merk(a, T); await a.js("closeDialog()")
    x = [await tipp(a, 'anm-team'), await a.js(ZEILEN), await zurueck(a), await tipp(a, 'add-used'), await tipp(a, 'add-back')]; soll(x == ['Zu einem bestehenden Team', ['QR-Code vom Admin-Gerät als Bild', 'Einladung vom Admin-Gerät'], [True, 'Willkommen'], 'Aus Backup wiederherstellen', 'Willkommen'], 'Team und Backup sind eigene Seiten; Zurück (Taste und Knopf) führt auf die erste %s' % x)
    await a.tippe('[data-act="anm-notfall"]'); t = await fenster(a); await a.tippe('[data-act="anm-spr"]'); await a.pg.wait_for_selector('#sprOk'); await a.pg.click('[data-spr="en"]'); await a.pg.click('#sprOk'); await a.pg.wait_for_timeout(700); e = await a.js("document.querySelector('.lock').innerText"); await a.js("()=>{localStorage.setItem('davidsapp.uilang','de');location.reload()}"); await bereit(a); soll(t == 'Notfall: Was tun, wenn …' and 'Neu anfangen' not in e and 'English' in e, 'Notfall-Hilfe geht ohne Anmeldung, die Sprache wechselt sofort')
    # ---- Sprache und Währung sind zwei Dinge: Beim Wechsel der Sprache steht nirgends eine Währung, und sie bleibt, wie sie ist
    w0 = await a.js("localStorage.getItem('davidsapp.waehrung')"); x = [await a.js("[...document.querySelectorAll('.lock .zlz')].filter(z=>/Sprache/.test(z.textContent))[0].innerText.replace(/\\s+/g,' ')")]; await a.tippe('[data-act="anm-spr"]'); await a.pg.wait_for_selector('#sprOk'); await a.pg.click('[data-spr="it"]'); y = await zurueck(a); soll(y == [True, 'Willkommen'], 'Von der Seite mit den Sprachen führt Zurück auf die vorige, ohne etwas zu ändern %s' % y); await a.tippe('[data-act="anm-spr"]'); await a.pg.wait_for_selector('#sprOk'); await a.pg.click('[data-spr="tr"]'); await a.pg.wait_for_timeout(300); x += await a.js("()=>[/CHF|TRY|EUR|USD/.test(document.querySelector('.lock').innerText),!!document.querySelector('#sprCur,#sprW')]"); await a.pg.click('#sprOk'); await a.pg.wait_for_timeout(700); x.append(await a.js("localStorage.getItem('davidsapp.waehrung')") == w0); await a.js("()=>{localStorage.setItem('davidsapp.uilang','de');location.reload()}"); await bereit(a); soll(x == ['Sprache Deutsch', False, False, True], 'Sprache wechseln: keine Währung zu sehen, sie bleibt %s %s' % (w0, x))
    e = await neu(); await e.js("()=>{localStorage.removeItem('davidsapp.uilang');localStorage.removeItem('davidsapp.waehrung');location.reload()}"); await e.pg.wait_for_selector('#sprOk', timeout=60000); await e.pg.click('[data-spr="de"]'); await e.pg.wait_for_timeout(300); x = [await e.js("document.querySelector('#sprW').innerText.replace(/\\s+/g,' ').trim()")]; await e.pg.click('[data-spr="fr"]'); await e.pg.wait_for_timeout(300); x.append(await e.js("document.querySelector('#sprW').innerText.replace(/\\s+/g,' ').trim()")); await e.pg.click('[data-spr="de"]'); await e.pg.wait_for_timeout(200); pf = await e.js("document.querySelector('.lock').innerText.indexOf('→')>=0"); await e.pg.click('#sprOk'); await bereit(e); soll(x[0].startswith('Währung: ') and 'Deutsch' not in x[0] and ':' in x[1] and not x[1].startswith('Währung') and not pf and await e.js("!!localStorage.getItem('davidsapp.waehrung')"), 'Beim allerersten Start steht die Währung für sich, mit ihrem Namen %s' % x); await e.aus()
    # ---- Eingerichtetes Gerät
    await a.firma_gruenden(); await a.js(FIRMA_DA); await a.js("()=>{newRec('kunde',{anrede:'Frau',nachname:'Bleibt',ort:'Bern'})}"); ca = await codes(a); await a.js("lockApp()"); await bereit(a); z = await a.js(ZEILEN); soll(z == ['Passwort vergessen?', 'Mehr'] and not await a.js("!!document.querySelector('.lockopts,.lockwahl,#sprLink')"), 'Anmelden: Name, Passwort und zwei Zeilen')
    x = [await tipp(a, 'anm-mehr'), await a.js(ZEILEN), await a.js("[...document.querySelectorAll('.lock .sub3')].map(x=>x.textContent)")]; soll(x == ['Mehr', ['Neuer Mitarbeiter', 'Aus Backup wiederherstellen', 'Gerät zurücksetzen', 'Notfall: Was tun, wenn …', 'Sprache'], ['Personen', 'Daten auf diesem Gerät', 'Hilfe und Sprache']], 'Mehr: geordnet nach Personen, Daten, Hilfe %s' % x[1])
    await a.tippe('[data-act="an-start"]'); t = await fenster(a); x = [await tipp(a, 'add-used-login'), await zurueck(a), await zurueck(a)]; soll(t == 'Neuer Mitarbeiter' and x == ['Aus Backup wiederherstellen', [True, 'Mehr'], [True, 'Anmelden']], 'Aus der Tiefe Seite um Seite zurück bis zur Anmeldung %s' % x); soll(await a.js("zrSchritt()") is False, 'Auf der ersten Seite geht Zurück nicht weiter')
    x = [await tipp(a, 'forgot'), await a.js(ZEILEN)]; await a.tippe('[data-act="rc-form"]'); t1 = await a.js("[!!document.querySelector('#rcCode'),!document.querySelector('.lastresort')]"); await fenster(a); await a.tippe('[data-act="master-recover"]'); t2 = await fenster(a); soll(x[1] == ['Mit dem Wiederherstellungscode', 'Der Admin setzt es zurück', 'Notfall mit Generalschlüssel'] and t1 == [True, True] and t2 == 'Notfall mit Generalschlüssel', 'Passwort vergessen: drei Wege, jeder führt an seinen Ort %s' % x[1])
    # ---- Ein vergessenes Passwort neu setzen geht auf diesem Weg
    await a.tippe('[data-act="rc-form"]'); await a.pg.fill('#rcCode', a.code); await a.pg.fill('#rcPw1', PASSWORT); await a.pg.fill('#rcPw2', PASSWORT); await a.tippe('[data-act="recover-go"]'); await a.warte(OFFEN, 60); await a.pg.wait_for_selector('#rcOk', timeout=30000); a.code = await a.js("(document.querySelector('#scrim').innerText.match(/[A-Z0-9]{4}(-[A-Z0-9]{4}){4}/)||[''])[0]"); await a.tippe('#rcOk'); await a.pg.wait_for_timeout(400); await a.js("()=>{if(document.querySelector('#scrim'))closeDialog();lockApp()}"); await bereit(a); soll(await a.js(TITEL) == 'Anmelden', 'Neues Passwort mit dem Code gesetzt; danach steht wieder die Anmeldung da, nicht die Unterseite')
    # ---- Löschen: falsches Passwort, Name allein, Passwort eines Mitarbeiters reichen nicht
    await a.js("""async()=>{var u={k:'user:u-luca',id:'u-luca',name:'Luca',role:'user',ok:true,pwAt:7};Object.assign(u,await Sec.newCred('Luca-Pass1!',crypto.getRandomValues(new Uint8Array(32))));await DB.write([{store:'meta',put:u}])}""")
    x = [await loeschen(a, 'falsch'), await loeschen(a, 'Luca-Pass1!')]; await a.js("localStorage.removeItem('servicemappe.authFail')"); soll(all('stimmt nicht' in y for y in x) and await a.js("async()=>!!(await DB.get('meta','auth2'))"), 'Falsches Passwort oder das eines Mitarbeiters: nichts wird gelöscht')
    for _ in range(6): x.append(await loeschen(a, 'nochmals falsch'))
    soll('Zu viele Fehlversuche' in x[-1], 'Nach mehreren Fehlversuchen muss man warten: «%s»' % x[-1]); y = await loeschen(a, PASSWORT); soll('Zu viele' in y, 'Auch das richtige Passwort wartet dann'); await a.js("async()=>{localStorage.removeItem('servicemappe.authFail');await DB.write([{store:'meta',del:'user:u-luca'}])}")
    # ---- Zweite Firma: Löschen trifft nur sie, ihr Name verschwindet, die erste ist unverändert
    await a.pg.reload(); await a.anmelden(); await firma_dazu(a, 'Beta GmbH'); z = await a.js(ZEILEN); soll('Diese Firma aus der Liste nehmen' in z, 'Eine leere Firma lässt sich aus der Liste nehmen %s' % z); await a.firma_gruenden(); cb = await codes(a); await a.js("lockApp()"); await bereit(a); await tipp(a, 'anm-mehr'); z = await a.js(ZEILEN); f = await a.js("(document.querySelector('.anmfi')||{textContent:''}).textContent"); soll('Firma von diesem Gerät löschen' in z and 'Gerät zurücksetzen' not in z and f == 'Beta GmbH' and not await a.js("!!document.querySelector('.fi-lock')"), 'Mehrere Firmen: Es steht da, welche gelöscht wird %s' % f)
    y = [await loeschen(a, PASSWORT + 'x'), await loeschen(a, ca['gs'])]; soll(all('stimmt nicht' in q for q in y), 'Der Generalschlüssel der anderen Firma gilt nicht'); await a.js("localStorage.removeItem('servicemappe.authFail')"); y = await loeschen(a, cb['gs'].lower()); z = await a.js("()=>[FIRMA.n,FIRMA.lesen(),document.querySelector('#rsDone').textContent,!!document.querySelector('.fi-lock')]"); soll(y == '' and z == [1, None, 'Die Firma ist von diesem Gerät gelöscht.', False], 'Mit ihrem Generalschlüssel gelöscht: Der Name ist weg, die erste Firma steht da %s' % z)
    await a.pg.wait_for_timeout(1500); z = await a.js("async()=>[Object.keys(FIRMA.roh).concat((await indexedDB.databases()).map(d=>d.name)).filter(k=>/^f2:/.test(k)||/firmen/.test(k))]"); await a.anmelden(); soll(z == [[]] and await a.js("recs('kunde').some(k=>k.nachname==='Bleibt')"), 'Von der gelöschten Firma bleibt kein Rest, die erste ist vollständig %s' % z)
    # ---- Namen, die nach dem Zurücksetzen mit einer älteren Version stehen geblieben sind (fiNachReset gab es dort nicht)
    LISTE = "()=>[FIRMA.n,(FIRMA.lesen()||{L:[]}).L.map(x=>x.n).join('|'),document.querySelector('.lock h1').textContent]"
    await firma_dazu(a, 'Beta GmbH'); await a.firma_gruenden(); await a.js("lockApp()"); await bereit(a); await a.js("()=>{fiNachReset=function(){}}"); await tipp(a, 'anm-mehr'); await a.tippe('[data-act="reset-ask"]'); await a.pg.wait_for_selector('#rsPw'); await a.pg.fill('#rsPw', PASSWORT)
    async with a.pg.expect_navigation(timeout=60000): await a.pg.click('#rsGo')
    await a.pg.wait_for_selector('#pw', timeout=90000); await bereit(a); z = await a.js(LISTE); soll(z == [1, '', 'Anmelden'], 'Name von früher noch da, die andere Firma hat Daten: Beim Start verschwindet er, ihre Anmeldung steht da %s' % z)
    await a.anmelden(); await firma_dazu(a, 'Beta GmbH'); await a.pg.reload(); await bereit(a); z = await a.js(LISTE); soll(z[0] == 2 and z[2] == 'Willkommen' and z[1].endswith('|Beta GmbH'), 'Eben erst angelegt und noch leer: bleibt auch nach einem Neustart in der Liste %s' % z)
    async with a.pg.expect_navigation(timeout=60000): await a.tippe('[data-act="fi-raus"]')
    await bereit(a); z = await a.js(LISTE); soll(z == [1, '', 'Anmelden'], '«Diese Firma aus der Liste nehmen» %s' % z)
    y = await loeschen(a, PASSWORT); soll(y == '' and await a.js(TITEL) == 'Willkommen', 'Die letzte Firma gelöscht: ganz leerer Start')
    ROH = "o=>{FIRMA.roh.setItem('davidsapp.firmen',JSON.stringify({akt:2,L:[{i:1,n:'Alpha AG'},{i:2,n:'Beta GmbH'}]}));FIRMA.roh.setItem('f2:davidsapp.uilang','de');FIRMA.roh.setItem('f2:servicemappe.compatSelfBuild','386');if(o)FIRMA.roh.setItem('f2:servicemappe.hb','Chrome');else FIRMA.roh.removeItem('f2:servicemappe.hb');location.reload()}"
    for verloren in (False, True):
        async with a.pg.expect_navigation(timeout=60000): await a.js(ROH, verloren)
        await bereit(a); await a.pg.wait_for_timeout(1200); await bereit(a); z = await a.js(LISTE); t = await a.js("document.querySelector('.lock').innerText")
        await merk(a, T); soll(z == [2, 'Beta GmbH', 'Willkommen'] and 'Keine Daten gefunden' in t and 'Daten zurückholen' in t and 'Browser' not in t if verloren else z == [1, '', 'Willkommen'] and 'Alpha' not in t and 'Beta' not in t, 'Sind die Daten auf dem Gerät verloren, bleibt die Firma mit einer Warnung stehen %s' % z if verloren else 'Alles mit einer älteren Version zurückgesetzt: ganz leerer Start, kein Name steht mehr da %s' % z)
    await a.aus()
    # ---- Ein Backup einer anderen Firma ersetzt nur mit dem Admin-Passwort der jetzigen; das eigene mit seinem Code
    b = await neu(); await b.firma_gruenden(); await b.js("()=>{var s=settings();s.firma='Fremd AG';saveSettings(s)}"); fremd = await sichern(b); fcode = b.code
    c = await neu(); await c.firma_gruenden(); await c.js(FIRMA_DA); eigen = await sichern(c); await c.js("lockApp()"); await bereit(c)
    async def einlesen(datei, code): await tipp(c, 'anm-mehr'); await tipp(c, 'add-used-login'); await c.pg.set_input_files('#updBk', datei); await c.pg.wait_for_timeout(500); await c.pg.fill('#updRc', code); await c.pg.click('#lockBtn')
    await einlesen(fremd, fcode); await c.pg.wait_for_selector('#updAdm', timeout=60000); await merk(c, T); team = await c.js("async()=>(await DB.get('meta','auth2')).team"); await c.pg.fill('#updAdm', 'falsch'); await c.pg.click('#lockBtn'); await c.pg.wait_for_function("()=>/stimmt nicht/.test(document.querySelector('#updErr').textContent)", timeout=60000); soll(await c.js("async()=>(await DB.get('meta','auth2')).team") == team, 'Backup einer anderen Firma: ohne das Admin-Passwort der jetzigen wird nichts ersetzt')
    await c.pg.fill('#updAdm', PASSWORT); await c.pg.click('#lockBtn'); await c.warte("/Backup eingespielt/.test(document.body.innerText)", 120); await c.anmelden(); soll(await c.js("settings().firma") == 'Fremd AG', 'Mit dem Admin-Passwort schon'); await c.js("()=>{if(document.querySelector('#scrim'))closeDialog();lockApp()}"); await bereit(c)
    await einlesen(fremd, fcode); await c.warte("/Backup eingespielt/.test(document.body.innerText)", 120); soll(not await c.js("!!document.querySelector('#updAdm')"), 'Backup derselben Firma: Der Code genügt')
    # ---- Schein-Löschcode bei Zwang und Löschcode gelten auch hier; danach ist das Gerät leer
    await c.anmelden(); cc = await codes(c); await c.js("()=>{if(document.querySelector('#scrim'))closeDialog();lockApp()}"); await bereit(c); y = await loeschen(c, cc['lc']); z = await c.js("()=>[document.querySelector('.lock h1').textContent,document.querySelector('#rsDone').textContent]"); soll(y == '' and z == ['Willkommen', 'Gerät zurückgesetzt. Alles auf diesem Gerät ist gelöscht.'], 'Der Löschcode löscht auch hier %s' % z)
    # ---- Seite mit den Sprachen: Am PC steht der Balken mit «Weiter» genau unter der Karte, auf Arabisch zeigt der Pfeil zurück nach rechts
    g = await neu(1280)
    for w, h, l in ((1280, 800, 'de'), (1280, 800, 'ar'), (846, 412, 'fa')):
        await g.pg.set_viewport_size({'width': w, 'height': h}); await g.js("l=>{localStorage.setItem('davidsapp.uilang',l);location.reload()}", l); await g.pg.wait_for_timeout(800); await bereit(g); await g.tippe('[data-act="anm-spr"]'); await g.pg.wait_for_selector('#sprOk'); await g.pg.wait_for_timeout(500)
        z = await g.js("()=>{var k=document.querySelector('.lock-card').getBoundingClientRect(),f=document.querySelector('.sprfuss').getBoundingClientRect(),b=document.querySelector('.lock [data-act=\"add-back\"] svg');return [Math.abs(k.left-f.left)<1.5&&Math.abs(k.right-f.right)<1.5,getComputedStyle(b).transform]}"); soll(z == [True, 'none' if l == 'de' else 'matrix(-1, 0, 0, 1, 0, 0)'], 'Sprachen bei %d Punkten Breite (%s): Balken unter der Karte, Pfeil zeigt richtig %s' % (w, l, z))
    # ---- Mit PIN gesperrt: dieselbe Form, der andere Weg ist eine Zeile
    await g.pg.set_viewport_size({'width': 412, 'height': 900}); await g.js("()=>{localStorage.setItem('davidsapp.uilang','de');location.reload()}"); await g.pg.wait_for_timeout(800); await bereit(g); await g.firma_gruenden(); await g.js("()=>{switchTab('einst')}"); await g.tippe('[data-act="pin-neu"]'); await g.pg.wait_for_selector('#pinPw')
    for f, w in (('#pinPw', PASSWORT), ('#pin1', '4711'), ('#pin2', '4711')): await g.pg.fill(f, w)
    await g.pg.click('#pinOk'); await g.pg.wait_for_function("()=>!document.querySelector('#pinPw')", timeout=60000); await g.pg.wait_for_timeout(400); await g.js("lockApp('Automatisch gesperrt')"); await g.pg.wait_for_selector('#pinEin', timeout=60000); await g.pg.wait_for_timeout(300); await merk(g, T); z = [await g.js("()=>[...document.querySelectorAll('.lock .zlz')].map(x=>x.textContent.trim())"), await g.js("!document.querySelector('.lock .linkbtn:not([data-act=impressum])')")]
    await g.tippe('[data-act="pin-pw"]'); await g.pg.wait_for_selector('#pw', timeout=20000); soll(z == [['Mit Passwort anmelden'], True], 'Mit PIN gesperrt: «Mit Passwort anmelden» ist eine Zeile und führt zum Passwort %s' % z); await g.aus()
    # ---- Technisches wie «Jeder Browser hat eigene Daten» steht nirgends mehr, auch nicht hinter einem «?»
    BR = "()=>{var o=[],W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while((n=W.nextNode())){var p=n.parentElement;if(p&&!/^(SCRIPT|STYLE)$/.test(p.tagName)&&(p.offsetParent||p.closest('details'))&&/browser|chrome|firefox|safari/i.test(n.nodeValue))o.push(n.nodeValue.trim().slice(0,90))}document.querySelectorAll('[data-qh]').forEach(e=>{if(/browser|chrome|firefox|safari/i.test(e.dataset.qh))o.push('? '+e.dataset.qh.slice(0,90))});return o}"
    z = await c.js(BR)
    for x in ('team', 'update'): await c.js("x=>anmSeite(x)", x); await c.pg.wait_for_timeout(250); z += await c.js(BR)
    await c.js("anmSeite(null)"); await c.pg.wait_for_timeout(250); await c.firma_gruenden(); await c.beispiele()
    for x in SEITEN: await c.js("t=>{closeDialog();navTo(t)}", x); await c.pg.wait_for_timeout(60); z += await c.js(BR)
    for x in ADMIN + ['update', 'schnitt']: await c.js("s=>{closeDialog();S.stack=[];S.view='home';S.tab='admin';S.admDir=null;S.admSub=s;render()}", x); await c.pg.wait_for_timeout(60); z += await c.js(BR)
    await c.js("()=>{closeDialog();lockApp()}"); await bereit(c)
    for x in ('mehr', 'weg'): await c.js("x=>anmSeite(x)", x); await c.pg.wait_for_timeout(250); z += await c.js(BR)
    await c.js("resetDialog()"); z += await c.js(BR); await c.js("closeDialog()"); soll(z == [], 'Nirgends steht ein Hinweis zum Browser %s' % z)
    await alle_sprachen(c, T, 'Startseite')

async def einladung(neu):
    'Einladung für ein neues Gerät: je Person, ohne Admin-Passwort, 2 Stunden gültig. Offen ist die App dort erst nach dem ersten Abgleich, sonst wird das Gerät wieder leer'
    T = {}; weg = '/sync2.php'; SYNC.pop(weg, None); STD = 3600000; OFFEN = "Auth.unlocked&&!EINL.tor&&!!document.querySelector('[data-act=\"nav\"]')"; TOR = "Auth.unlocked&&EINL.tor&&!!document.querySelector('#eaStand')"
    UHR = "ms=>{window.__D=window.__D||Date.now.bind(Date);Date.now=()=>__D()+ms}"; TITEL = "()=>document.querySelector('.lock h1').textContent.trim()"; NEIN = "()=>(document.querySelector('#einlNein')||{textContent:''}).textContent"; LEER = "()=>!document.querySelector('[data-act=\"nav\"]')&&!document.querySelector('.main')"
    async def leer(): g = await neu(); await g.pg.wait_for_selector('[data-act="anm-team"]', timeout=90000); await g.tippe('[data-act="anm-team"]'); await g.pg.wait_for_selector('[data-act="invite-scan"]', timeout=20000); return g
    async def lies(g, c): r = await g.js("c=>applyInviteText(c)", c); await g.pg.wait_for_timeout(500); return [r, await g.js(TITEL), await g.js(NEIN)]
    async def pw(g, w): await g.pg.fill('#pw', w); await g.pg.press('#pw', 'Enter')
    async def fehler(g): await g.pg.wait_for_function("()=>{var e=document.querySelector('#lockErr');return !!(e&&e.textContent)||!!document.querySelector('#einlNein')}", timeout=60000); return await g.js("()=>((document.querySelector('#lockErr')||{textContent:''}).textContent+(document.querySelector('#einlNein')||{textContent:''}).textContent).trim()")
    async def code(g, uid=None): c = await g.js("async u=>{EINL.code='';return await inviteCode(u||Auth.user.id)}", uid); return c
    async def eigenes(g, w): await g.pg.wait_for_selector('#pwN1', timeout=60000); await g.pg.fill('#pwN1', w); await g.pg.fill('#pwN2', w); await g.js("document.querySelector('#pwN1').closest('.dialog').querySelector('.btn.primary').click()"); await g.pg.wait_for_function("()=>!document.querySelector('#pwN1')", timeout=60000)
    # ---- Beim Admin: gleich nach dem Anlegen steht bei jeder Person «Einladung», danach kommt die Liste mit den Startpasswörtern wieder
    a = await neu(); await a.firma_gruenden(); await a.js(FIRMA_DA); await a.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='Zugang'.repeat(6);s.srvAuto=false;s.teamVorwahl=[{id:'t1',vor:'Luca',nach:'Testmann',rolle:'user'},{id:'t2',vor:'Mia',nach:'Probe',rolle:'lehrling'}];saveSettings(s);newRec('kunde',{anrede:'Frau',nachname:'Drüben',ort:'Bern'})}", URL.replace('/app.html', weg)); await a.js("srvAbgleich(false)")
    await a.js("()=>admSeite('ma','teamanlegen')"); await a.tippe('[data-act="tv-anlegen"]'); await a.pg.wait_for_selector('.teamout', timeout=90000); await merk(a, T); x = await a.js("[...document.querySelectorAll('.teamorow')].map(z=>z.querySelectorAll('[data-act=\"einl-hier\"]').length)"); await a.pg.click('.teamorow [data-act="einl-hier"]'); await a.pg.wait_for_selector('#qrBox canvas', timeout=30000); await a.pg.wait_for_timeout(500); await merk(a, T)
    z = await a.js("()=>[document.querySelector('#einlZeit').innerText,einlHM(EINL.an),einlHM(EINL.an+7200000),EINL.code,EINL.pw[EINL.uid],document.querySelector('#scrim').innerText]"); kod, sp = z[3], z[4]; roh = json.loads(kod[5:]); ap = await a.js("async()=>{var u=await DB.get('meta','user:'+Auth.user.id);return [u.wrap,u.apk]}")
    soll(x == [1, 1] and 'Luca Testmann' in z[5] and sp in z[5] and re.fullmatch('[A-Z2-9]{5}-[A-Z2-9]{5}', sp), 'Nach dem Anlegen: je Person eine Einladung, mit Namen und Startpasswort'); await a.pg.click('#scrim .foot .btn'); await a.pg.wait_for_timeout(300); y = []
    for br in (412, 320, 270): await a.pg.set_viewport_size({'width': br, 'height': 860}); await a.pg.wait_for_timeout(250); y += await a.js("()=>[...document.querySelectorAll('.teamorow')].map(z=>{var b=z.getBoundingClientRect(),L=[...z.querySelectorAll('.einla')],r=L.map(x=>x.getBoundingClientRect()),w=L.map(x=>x.querySelector('code').getBoundingClientRect());return [L.length,r[1].top>=r[0].bottom-1,w.every(q=>q.left>=b.left+8&&q.right<=b.right-8),L[0].querySelector('code').textContent.length,z.scrollWidth<=z.clientWidth]})")
    await a.pg.set_viewport_size({'width': 412, 'height': 860}); soll(all(v == [2, True, True, 11, True] for v in y) and len(y) == 6, 'Je Person ein Kasten: Startpasswort (11 Zeichen) und Code auf eigenen Zeilen, auch auf schmalen Handys läuft nichts hinaus %s' % y[:2]); await a.pg.click('.teamorow [data-act="einl-hier"]'); await a.pg.wait_for_selector('#qrBox canvas', timeout=30000); await a.pg.wait_for_timeout(300); soll('2 Stunden' in z[0] and z[1] + '–' + z[2] in z[0], 'Unter dem Code steht, wie lange er gilt «%s»' % z[0])
    soll('Zugang' not in kod and 'sync2' not in kod and all((json.dumps(y, separators=(',', ':'))[1:-1] if isinstance(y, dict) else y) not in kod for y in ap) and 'apk' not in roh['u'] and roh['u']['role'] == 'user' and len(kod) < 900, 'Im Code steckt weder das Admin-Konto noch der Zugang zum Server (%d Zeichen)' % len(kod))
    bild = os.path.join(tempfile.mkdtemp(prefix='einl_'), 'qr.png'); await (await a.pg.query_selector('#qrBox canvas')).screenshot(path=bild); await a.pg.click('#scrim .foot .btn'); await a.pg.wait_for_timeout(300); x = [await a.js("document.querySelectorAll('#scrim').length"), sp in await a.js("document.querySelector('#scrim').innerText")]; await a.js("closeDialog()"); soll(x == [1, True] and not await a.js("!!document.querySelector('#scrim')"), '«Fertig» führt zurück zur Liste mit den Startpasswörtern %s' % x)
    # ---- unter Benutzer und bei «QR-Code zeigen»
    await a.js("()=>admSeite('ma','benutzer')"); await a.warte("document.querySelectorAll('#admUserList .urow .einlz').length===3"); await a.pg.wait_for_timeout(300); await merk(a, T); x = await a.js("[...document.querySelectorAll('#admUserList .urow')].map(z=>[...z.querySelectorAll('.einlz .zlz')].map(y=>y.dataset.act).join())"); soll(x == ['einl-hier,u-edit,u-reset,u-del'] * 2 + ['einl-hier'] and not await a.js("!!document.querySelector('#admUserList .urow .btn')"), 'Benutzer: bei jeder Person dieselben Zeilen, keine Knöpfe in verschiedener Breite %s' % x)
    await a.js("inviteDialog()"); await a.pg.wait_for_timeout(400); await merk(a, T); x = await a.js("[...document.querySelectorAll('#scrim .zlz')].map(z=>z.innerText.replace(/\\s+/g,' ').trim())"); soll(x == ['Luca Testmann', 'Mia Probe Lehrling', 'Petra Muster Admin'], '«QR-Code zeigen» fragt zuerst, für wen %s' % x); await a.js("closeDialog()")
    # ---- Neues Gerät: Bild des Codes, falsches Passwort, Startpasswort (klein und ohne Striche getippt)
    b = await leer(); await merk(b, T); await b.js("()=>{Scan.start=function(){}}"); await b.tippe('[data-act="invite-scan"]'); await b.pg.wait_for_selector('#scanOverlay.open', timeout=20000); await b.pg.set_input_files('#scanFile', bild); await b.pg.wait_for_function("()=>/Einladung/.test(document.querySelector('.lock h1').textContent)", timeout=60000); await b.pg.wait_for_timeout(400); await merk(b, T)
    t = await b.js("document.querySelector('.lock').innerText"); soll('Luca Testmann' in t and 'Startpasswort' in t and 'Admin' not in t, 'Code vom Bild gelesen: Name und Startpasswort, vom Admin-Passwort steht nichts'); soll(await b.js("()=>!document.querySelector('.lock .linkbtn:not([data-act=impressum])')&&!!document.querySelector('.lock .anmz[data-act=\"invite-cancel\"]')"), 'Zurück steht oben wie auf den anderen Seiten')
    await pw(b, PASSWORT); x = await fehler(b); soll('Passwort falsch' in x, 'Das Admin-Passwort öffnet die Einladung einer Mitarbeiterin nicht «%s»' % x)
    # ---- Erster Abgleich: Solange der Server nicht antwortet, ist nichts zu sehen; auch nicht nach einem Neustart
    await b.js("()=>{window.__s=srvAbgleich;srvAbgleich=async function(){SRV.fehler='Der Server ist nicht erreichbar.';return false}}"); await pw(b, sp.lower().replace('-', ' ')); await b.warte(TOR, 60); await b.warte("/nicht erreichbar/.test(document.querySelector('.lock').innerText)", 20); await merk(b, T); await b.js("()=>{render();navTo('kunden');openDialog('<h2>Etwas</h2>')}"); t = await b.js("document.querySelector('.lock').innerText")
    soll(await b.js(LEER) and not await b.js("!!document.querySelector('#scrim')") and 'nicht erreichbar' in t and z[2] in t, 'Angemeldet, aber noch ohne Abgleich: nur die Seite «Erster Abgleich» mit der Frist'); await b.pg.reload(); await b.pg.wait_for_selector('#pw', timeout=90000); await b.pg.wait_for_timeout(500)
    await b.js("()=>{window.__s=srvAbgleich;srvAbgleich=async function(){SRV.fehler='';return true}}"); await pw(b, sp); await b.warte(TOR, 60); await b.pg.wait_for_timeout(1500); await merk(b, T); t = await b.js("document.querySelector('.lock').innerText"); soll(await b.js(LEER) and 'Noch nichts da' in t, 'App neu gestartet: Der Abgleich fehlt weiterhin, es steht da, was hilft'); x = await b.js("()=>{var i=Auth.user.id,o=[];[Dev.id(),'anderes-geraet'].forEach(function(d){Store.cases.set(i,{id:i,kind:'benutzer',role:'user',name:'Luca',createdOn:d});o.push(einlDa())});Store.cases.delete(i);o.push(einlDa());return o}"); soll(x == [False, True, False], 'Ein Konto, das auf diesem Gerät selbst entstand, zählt nicht als Abgleich %s' % x); await b.js("lockApp('Automatisch gesperrt')"); await b.pg.wait_for_selector('#pw', timeout=30000); await b.pg.wait_for_timeout(600); soll(not await b.js("Auth.unlocked||EINL.tor||!!EINL.ja"), 'Automatische Sperre dazwischen: Die Anmeldung steht da')
    await pw(b, sp); await b.warte(TOR, 60); await b.js("()=>{srvAbgleich=window.__s}"); await b.tippe('[data-act="ea-los"]'); await b.warte(OFFEN, 90); await eigenes(b, 'Luca-Pass2!'); x = await b.js("async()=>[recs('kunde').some(k=>k.nachname==='Drüben'),isAdmin(),(await DB.get('meta','auth2')).vorl||0,document.querySelectorAll('.anscard,.probecard').length,Dev.name()]"); soll(x[:4] == [True, False, 0, 0] and x[4].endswith(' Luca'), 'Nach dem Abgleich offen: eigenes Passwort gesetzt, die Daten sind da, das Gerät heisst «%s» %s' % (x[4], x))
    await b.js("srvAbgleich(false)"); await a.js("srvAbgleich(false)"); x = await a.js("gerListe().map(o=>[o.n,o.wer])"); soll(x == [[await b.js("Dev.label()"), 'Luca Testmann']], 'Der Admin sieht das neue Gerät in der Liste %s' % x); await b.pg.reload(); await b.pg.wait_for_selector('#pw', timeout=90000); await b.pg.wait_for_timeout(400); await pw(b, 'Luca-Pass2!'); await b.warte(OFFEN, 60); soll(True, 'Danach ganz gewöhnlich anmelden')
    # ---- Zweites Gerät derselben Person: ihr eigenes Passwort, keine Aufforderung mehr
    uid = roh['u']['id']; c2 = await code(a, uid); c = await leer(); x = await lies(c, c2); await merk(c, T); t = await c.js("document.querySelector('.lock').innerText"); await pw(c, 'Luca-Pass2!'); await c.warte(OFFEN, 90); await c.pg.wait_for_timeout(1500); soll(x[0] is True and 'eigenen Passwort' in t and not await c.js("!!document.querySelector('#pwN1')") and await c.js("userName()") == 'Luca Testmann', 'Zweites Gerät: mit dem eigenen Passwort'); await c.aus()
    # ---- Eigenes Gerät des Admins: sein Passwort, danach mit allen Rechten. Die Fragen der Ersteinrichtung kommen nicht nochmals
    c = await leer(); await lies(c, await code(a)); await pw(c, PASSWORT); await c.warte(OFFEN, 90); await c.pg.wait_for_timeout(700); await merk(c, T); x = await c.js("()=>[isAdmin(),!!ASig.priv,document.querySelectorAll('.anscard,.probecard').length]"); soll(x == [True, True, 0], 'Weiteres Gerät des Admins: alle Rechte, keine Fragen der Ersteinrichtung %s' % x); await c.aus()
    # ---- Zeit: kurz vor Ablauf ja, danach nein; auch wenn zwischen Lesen und Passwort zu viel Zeit vergeht
    c = await leer(); kod = await code(a, uid); await c.js(UHR, 2 * STD + 60000); x = await lies(c, kod); await merk(c, T); soll(x[0] is False and x[1] == 'Zu einem bestehenden Team' and 'abgelaufen' in x[2] and '2 Stunden' in x[2] and await c.js("!LOCK.invite"), 'Nach 2 Stunden abgelaufen: Es steht da, was zu tun ist «%s»' % x[2])
    await c.js(UHR, 2 * STD - 120000); x = await lies(c, kod); soll(x == [True, 'Einladung', ''], 'Kurz davor gilt sie noch, die Meldung ist weg %s' % x); await c.js(UHR, 2 * STD + 60000); await c.js("()=>{window.WR=0;if(!DB.write.wr){var w=DB.write;DB.write=function(L){try{if(JSON.stringify(L).indexOf('auth2')>=0)WR++}catch(e){}return w.apply(this,arguments)};DB.write.wr=1}}"); await pw(c, 'Luca-Pass2!'); x = await fehler(c); soll(await c.js("typeof WR==='number'&&WR===0") and 'abgelaufen' in x and not await c.js("Auth.unlocked") and await c.js("async()=>!(await DB.get('meta','auth2'))"), 'Vor Ablauf gelesen, danach das Passwort eingegeben: abgelehnt, auf dem Gerät bleibt nichts')
    # ---- Kein Abgleich innert der Frist: Das Gerät wird wieder leer, auch wenn die App inzwischen zu war
    await c.js(UHR, 0); await lies(c, kod); await c.js("()=>{srvAbgleich=async function(){return false}}"); await pw(c, 'Luca-Pass2!'); await c.warte(TOR, 60)
    async with c.pg.expect_navigation(timeout=60000): await c.js(UHR, 2 * STD + 1000)
    await c.pg.wait_for_selector('#einlNein', timeout=90000); x = [await c.js(TITEL), await c.js(NEIN), await c.js("async()=>[!!(await DB.get('meta','auth2')),(await DB.all('cases')).length,lsGet('servicemappe.srvLokal'),(document.querySelector('.lock').innerText.match(/zurückgesetzt/)||[]).length]")]; soll(x[0] == 'Zu einem bestehenden Team' and 'abgelaufen' in x[1] and x[2] == [False, 0, None, 0], 'Frist vorbei ohne Abgleich: Das Gerät ist wieder leer, der Grund steht da %s' % x)
    await lies(c, kod); await c.js("()=>{srvAbgleich=async function(){return false}}"); await pw(c, 'Luca-Pass2!'); await c.warte(TOR, 60); await c.js("async()=>{var a=await DB.get('meta','auth2');a.vorl=Date.now()-1000;clearTimeout(EINL.tt);EINL.ja=null;await DB.write([{store:'meta',put:a}])}"); await c.pg.reload(); await c.pg.wait_for_selector('#einlNein', timeout=90000); soll(await c.js("async()=>!(await DB.get('meta','auth2'))"), 'App war zu, die Frist lief ab: Beim nächsten Start ist das Gerät leer')
    await lies(c, kod); await c.js("()=>{srvAbgleich=async function(){return false}}"); await pw(c, 'Luca-Pass2!'); await c.warte(TOR, 60)
    async with c.pg.expect_navigation(timeout=60000): await c.tippe('[data-act="ea-weg"]')
    await c.pg.wait_for_selector('[data-act="anm-team"]', timeout=90000); await c.pg.wait_for_timeout(500); soll(await c.js(TITEL) == 'Willkommen' and not await c.js("!!document.querySelector('#rsDone,#einlNein,.note')") and await c.js("async()=>!(await DB.get('meta','auth2'))"), '«Abbrechen»: leeres Gerät, die Startseite steht da'); await c.tippe('[data-act="anm-team"]')
    # ---- Datei: derselbe Code, solange er auf dem Bildschirm steht. «Neu erzeugen» gibt einen neuen, beide gelten
    await a.js("u=>inviteDialog(u)", uid); await a.pg.wait_for_selector('#qrBox canvas'); await a.pg.wait_for_timeout(300); k1 = await a.js("EINL.code"); d = os.path.join(os.path.dirname(bild), 'Einladung_Probe.txt'); t = await a.js("async()=>{var t='',o=saveFile;saveFile=async function(n,b){t=[n,typeof b==='string'?b:await new Response(b).text()];return true};try{await inviteSaveFile()}finally{saveFile=o}return t}"); open(d, 'w', encoding='utf-8').write(t[1] + '\n'); soll(t[0].startswith('Einladung_') and t[1] == k1, 'Die Datei enthält denselben Code (%s)' % t[0])
    await a.pg.wait_for_timeout(1100); await a.tippe('[data-act="einl-neu"]'); await a.pg.wait_for_function("c=>EINL.code&&EINL.code!==c&&!!document.querySelector('#qrBox canvas')", arg=k1, timeout=20000); k2 = await a.js("EINL.code"); await a.js("closeDialog()"); x = [await lies(c, k) for k in (k1, k2)]; soll([y[0] for y in x] == [True, True], '«Neu erzeugen»: ein neuer Code, der alte gilt bis zu seinem Ablauf weiter'); await c.tippe('[data-act="invite-cancel"]'); await c.pg.wait_for_timeout(300); await c.js(UHR, 3 * STD)
    async with c.pg.expect_file_chooser() as fc: await c.tippe('[data-act="invite-file"]')
    await (await fc.value).set_files(d); await c.pg.wait_for_function("()=>/abgelaufen/.test((document.querySelector('#einlNein')||{textContent:''}).textContent)", timeout=20000); await c.js(UHR, 0)
    async with c.pg.expect_file_chooser() as fc: await c.tippe('[data-act="invite-file"]')
    await (await fc.value).set_files(d); await c.pg.wait_for_function("()=>document.querySelector('.lock h1').textContent==='Einladung'", timeout=20000); soll(True, 'Dasselbe mit der Datei: nach 3 Stunden nein, vorher ja'); await c.tippe('[data-act="invite-cancel"]'); await c.pg.wait_for_timeout(300)
    # ---- Verändert: Zeit neu gesetzt, damit ein alter Code wieder gilt; ein Zeichen im verschlüsselten Teil; Mitarbeiter gibt sich als Admin aus
    f = await c.js("c=>{var o=JSON.parse(c.slice(5));o.ab=Date.now()+3*86400000;return 'SMPI2'+JSON.stringify(o)}", kod); await c.js(UHR, 72 * STD); x = [await lies(c, f)]; await pw(c, 'Luca-Pass2!'); x.append(await fehler(c)); soll(x[0][0] is True and 'passt nicht' in x[1] and not await c.js("Auth.unlocked"), 'Die Zeit im Code geändert: abgelehnt «%s»' % x[1]); await c.js(UHR, 0)
    for was, f in (('Ein Zeichen im verschlüsselten Teil', "o.z=o.z.slice(0,40)+(o.z[40]==='A'?'B':'A')+o.z.slice(41)"), ('Die Rolle', "o.u.role='lehrling'"), ('Der Name', "o.u.name='Mia Probe'")): await lies(c, await c.js("c=>{var o=JSON.parse(c.slice(5));%s;return 'SMPI2'+JSON.stringify(o)}" % f, kod)); await pw(c, 'Luca-Pass2!'); x = await fehler(c); soll('passt nicht' in x, was + ' geändert: abgelehnt')
    # ---- Uhr des neuen Geräts geht nach; ältere Version; etwas ganz anderes
    await c.js("()=>anmSeite('team')"); await c.js(UHR, -5 * STD); x = await lies(c, kod); await merk(c, T); await c.js(UHR, 0); soll(x[0] is False and 'Uhr' in x[2], 'Die Uhr des neuen Geräts geht nach: Hinweis auf die Uhr «%s»' % x[2])
    x = await lies(c, 'SMPI1' + base64.urlsafe_b64encode(json.dumps({'v': 2, 't': 'x', 'p': 'y', 'u': {'wrap': 'w', 'salt': 's'}}).encode()).decode().rstrip('=')); await merk(c, T); soll(x[0] is False and 'älteren Version' in x[2], 'Code aus einer älteren Version, ohne Zeit: gilt nicht mehr «%s»' % x[2]); x = await lies(c, 'irgendetwas'); soll(x == [False, 'Zu einem bestehenden Team', x[2]], 'Etwas anderes: bleibt auf der Seite')
    # ---- Das neue Gerät stellt die Uhr zurück: Der Server weiss es besser
    await a.js(UHR, -3 * STD); alt = await a.js("async u=>{UHRF.d=0;EINL.code='';return await inviteCode(u)}", uid); await a.js(UHR, 0); await c.js(UHR, -2 * STD); x = await lies(c, alt); await c.js("()=>{window.WR=0;if(!DB.write.wr){var w=DB.write;DB.write=function(L){try{if(JSON.stringify(L).indexOf('auth2')>=0)WR++}catch(e){}return w.apply(this,arguments)};DB.write.wr=1}}"); await pw(c, 'Luca-Pass2!'); y = await fehler(c); soll(x[0] is True and await c.js("typeof WR==='number'&&WR===0") and 'abgelaufen' in y and not await c.js("Auth.unlocked"), 'Uhr am neuen Gerät zurückgestellt: Der Server kennt die richtige Zeit, abgelehnt'); await c.js(UHR, 0)
    # ---- Geht die Uhr des Admin-Geräts falsch und die App weiss es vom Server, stimmt die Zeit im Code trotzdem
    await a.js(UHR, -4 * STD); x = await a.js("async()=>{UHRF.d=-4*3600000;EINL.code='';var c=await inviteCode();return Math.abs(JSON.parse(c.slice(5)).ab-__D())<5000}"); await a.js(UHR, 0); await a.js("()=>{UHRF.d=0}"); soll(x, 'Die Uhr des Admin-Geräts geht vier Stunden nach: Der Code trägt die Zeit des Servers')
    # ---- Startpasswort vergessen: ein neues, der Wiederherstellungscode bleibt. Gesperrt: Das Fenster mit den Passwörtern ist weg
    m = await a.js("()=>benutzer().filter(u=>u.name==='Mia Probe')[0].id"); await a.js("()=>{EINL.pw={}}"); await a.js("u=>inviteDialog(u)", m); await a.pg.wait_for_selector('[data-act="einl-pw"]', timeout=20000); await merk(a, T); v = await a.js("u=>rec(u).cred.rwrap", m); await a.tippe('[data-act="einl-pw"]'); await a.pg.wait_for_selector('#scrim .einlk .einla', timeout=30000); await merk(a, T); x = [await a.js("u=>EINL.pw[u]", m), await a.js("EINL.code")]; soll(re.fullmatch('[A-Z2-9]{5}-[A-Z2-9]{5}', x[0]) and v == await a.js("u=>rec(u).cred.rwrap", m), 'Startpasswort vergessen: ein neues steht gleich da, der Wiederherstellungscode bleibt')
    await a.js("srvAbgleich(false)"); e = await leer(); await lies(e, x[1]); await pw(e, x[0]); await e.warte(OFFEN, 90); await eigenes(e, 'Mia-Pass1!'); soll(await e.js("Auth.user.role") == 'lehrling', 'Damit kommt auch die Lernende hinein, mit ihren Rechten'); await e.aus()
    await a.js("()=>{closeDialog();teamErgebnis([{name:'Mia Probe',kz:'MP',pw:'AAAAA-BBBBB',rc:'X',rolle:'lehrling'}])}"); await a.pg.click('.teamorow [data-act="einl-hier"]'); await a.pg.wait_for_selector('#qrBox canvas'); await a.js("lockApp()"); await a.pg.wait_for_selector('#pw', timeout=30000); await a.pg.wait_for_timeout(500); soll(not await a.js("!!document.querySelector('#scrim')||Object.keys(EINL.pw).length>0||!!EINL.alt") and 'AAAAA' not in await a.js("document.body.innerText"), 'App gesperrt: kein Fenster und kein Startpasswort mehr da'); await a.js("()=>{var s=document.querySelector('#lgName');s.value=[...s.options].filter(o=>/Admin|Petra/.test(o.value+o.textContent))[0].value;s.dispatchEvent(new Event('change',{bubbles:true}))}"); await pw(a, PASSWORT); await a.warte(OFFEN, 90)
    # ---- Gesperrtes Konto: keine Einladung; mit einer alten kommt niemand hinein
    kod = await code(a, uid); await a.js("async u=>{var r=rec(u);r.disabled=true;await signUser(r);touch(r,{now:true});await usersToMeta();await srvAbgleich(false)}", uid); x = await a.js("async u=>{EINL.code='';try{await inviteCode(u);return 'ja'}catch(e){return einlPersonen().map(p=>p.id).indexOf(u)}}", uid); await lies(c, kod); await pw(c, 'Luca-Pass2!'); await c.pg.wait_for_function("()=>!Auth.unlocked&&!EINL.tor&&!!document.querySelector('.lock #pw')&&!LOCK.invite", timeout=90000); soll(x == -1 and await c.js(LEER), 'Konto gesperrt: keine neue Einladung, mit der alten bleibt die App zu'); await c.aus()
    # ---- Ohne Server: Die Daten kommen als Datei von einem anderen Gerät des Teams
    n = await neu(); await n.firma_gruenden(); await n.js(FIRMA_DA); await n.js("async()=>{newRec('kunde',{anrede:'Frau',nachname:'Von Hand',ort:'Thun'});var s=settings();s.teamVorwahl=[{id:'t1',vor:'Noah',nach:'Muster',rolle:'user'}];saveSettings(s);admSeite('ma','teamanlegen')}"); await n.tippe('[data-act="tv-anlegen"]'); await n.pg.wait_for_selector('.teamout', timeout=90000); x = await n.js("async()=>{var u=benutzer().filter(u=>u.name==='Noah Muster')[0];return [await inviteCode(u.id),EINL.pw[u.id]]}"); d = await n.js("async()=>{await Local.flushAll();var p=await QRS.pack(''),s='';p.bytes.forEach(function(x){s+=String.fromCharCode(x)});return btoa(s)}")
    e = await leer(); await lies(e, x[0]); await pw(e, x[1]); await e.warte(TOR, 60); await e.pg.wait_for_timeout(500); await merk(e, T); t = await e.js("document.querySelector('.lock').innerText"); y = await e.js("[...document.querySelectorAll('.lock .zlz')].map(z=>z.dataset.act)"); await e.tippe('[data-act="ea-hand"]'); await e.pg.wait_for_selector('#scrim [data-act="ab-laden"]', timeout=20000); await e.js("async d=>{var s=atob(d),b=new Uint8Array(s.length);for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i);await QRS.unpack(b)}", d); await e.warte(OFFEN, 60); await eigenes(e, 'Noah-Pass1!')
    soll('anderen Gerät' in t and y == ['ea-hand', 'ea-weg'] and await e.js("recs('kunde').some(k=>k.nachname==='Von Hand')"), 'Ohne Server: Datei von einem anderen Gerät geladen, danach offen %s' % y); await e.aus()
    # ---- Einzeln angelegt: Das Startpasswort steht schon da, danach Startpasswort, Code und Einladung in einem Kasten. Dasselbe beim Zurücksetzen
    ZL = "()=>[[...document.querySelectorAll('#scrim .einl1 .einla')].map(z=>z.innerText.replace(/\\s+/g,' ').trim()),document.querySelectorAll('#scrim .einl1 [data-act=\"einl-hier\"]').length]"; await n.js("()=>{admSeite('ma','benutzer');userDialog(null)}"); await n.pg.wait_for_selector('#nuPw'); v = await n.js("()=>[$('#nuPw').value,$('#nuPw').type,document.querySelectorAll('#nuRules li.ok').length]"); await merk(n, T); await n.pg.fill('#nuVor', 'Eva'); await n.pg.fill('#nuNach', 'Muster'); await n.tippe('[data-act="nu-save"]'); await n.pg.wait_for_selector('#scrim .einl1', timeout=60000); await merk(n, T); y = await n.js(ZL)
    soll(re.fullmatch('[A-Z2-9]{5}-[A-Z2-9]{5}', v[0]) and v[1:] == ['text', 3] and y[0][0] == 'Startpasswort ' + v[0] and re.fullmatch('Code ([A-Z0-9]{4}-){4}[A-Z0-9]{4}', y[0][1]) and y[1] == 1, 'Einzeln angelegt: Das Startpasswort steht bereit, danach alles in einem Kasten %s' % v); await n.js("()=>{closeDialog();userResetDialog(benutzer().filter(u=>u.name==='Eva Muster')[0])}"); await n.pg.wait_for_selector('#rsPw'); w = await n.js("()=>$('#rsPw').value"); await n.tippe('[data-act="u-reset-ok"]'); await n.pg.wait_for_selector('#scrim .einl1', timeout=60000); y = await n.js(ZL); soll(w != v[0] and y[0][0] == 'Startpasswort ' + w and y[1] == 1, 'Passwort zurückgesetzt: ein neues Startpasswort, derselbe Kasten'); await n.aus()
    # ---- Bleibt das Fenster offen, erscheint nach 2 Stunden von selbst ein neuer Code
    await a.js("()=>{EINL.ms=62000;inviteDialog(Auth.user.id)}"); await a.pg.wait_for_selector('#qrBox canvas'); x = await a.js("EINL.code"); await a.pg.wait_for_function("c=>EINL.code&&EINL.code!==c&&!!document.querySelector('#qrBox canvas')", arg=x, timeout=20000); await a.js("()=>{EINL.ms=7200000;clearTimeout(EINL.t);closeDialog()}"); soll(await a.js("Auth.unlocked"), 'Bleibt das Fenster offen, steht rechtzeitig ein neuer Code da')
    # ---- Messenger: In früheren Einladungen steht der Beitritts-Code. Sobald der Server Einladungen mit Ablauf ausstellt, wechselt die App ihn, genau einmal
    um = "async()=>{FBXUM.am=0;return await fbxUmstellen()}"; fb = lambda: a.js("()=>{var f=settings().fbx;return [f.join,f.e2||0]}"); von_vorn = "()=>{FBXUM={am:Date.now(),url:fbxServer()};var s=settings();s.fbx={admin:'a'.repeat(48),join:'b'.repeat(48),am:1};saveSettings(s)}"
    SYNC[weg]['fb'] = 1; await a.js(von_vorn); x = await a.js(um); soll(x is False and await fb() == ['b' * 48, 0] and 'J' not in SYNC[weg], 'Messenger mit älterer sync.php: Der Beitritts-Code bleibt'); SYNC[weg]['fb'] = 2; await a.js("()=>{window.__ia=isAdmin;isAdmin=function(){return false}}"); x = await a.js(um); await a.js("()=>{isAdmin=__ia}"); soll(x is False and 'J' not in SYNC[weg], 'Mitarbeitende wechseln ihn nicht')
    x = await a.js(um); y = await fb(); soll(x is True and y[1] == 1 and re.fullmatch('[0-9a-f]{64}', y[0]) and SYNC[weg]['J'] == [(True, 'a' * 48, y[0])], 'Messenger mit neuer sync.php: Der Admin wechselt ihn, frühere Einladungen gelten nicht mehr'); await a.js(von_vorn); await a.js(um); soll(await fb() == y and SYNC[weg]['J'][1:] == SYNC[weg]['J'][:1], 'Ein zweites Gerät des Admins kommt auf denselben Code'); x = await a.js(um); soll(x is False and len(SYNC[weg]['J']) == 2, 'Danach bleibt er'); await a.js("()=>{var s=settings();delete s.fbx;saveSettings(s)}"); SYNC[weg]['fb'] = 0
    await a.js("()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir=null;S.admSub='protokoll';render()}"); await a.pg.wait_for_timeout(900); await merk(a, T); soll('Einladung erzeugt: Luca Testmann' in await a.js("document.querySelector('.main').innerText"), 'Das Protokoll nennt, für wen eine Einladung erzeugt wurde'); await alle_sprachen(a, T, 'Einladung')

# ---------- 2.45: Servicegang-Formular, Material, Rechnung, Folgerechnung, Händler, PLZ, Verkauf und Lager ----------
WELT245 = """o=>{o=o||{};var s=settings();s.branchen=o.br||['multimedia'];s.preiseOk=1;s.ansaetze=[120];s.iban='CH9300762011623852957';saveSettings(s);ansSpeichern({allein:false,arbeit:o.arb||['service','laden','bestellung','werkstatt'],aus:[]});Auth.user.name='Nina Probe';
  var k=newRec('kunde',{anrede:'Herr',nachname:'Beispiel',vorname:'Daniel',strasse:'Dorfstrasse 5',plz:'8400',ort:'Winterthur',email:'d@beispiel.example',mobil:'+41 79 000 00 00',kundenNr:'K-0001'});window.__k=k.id;var K=clone(katalog());K.push({id:'uT1',kat:'Eigene Produkte',name:'Pumpe X',artnr:'P-100',preis:80,q:'eigen'});saveKatalog(K);lagerSet({artnr:'P-100'},5);
  window.__sg=function(nr,f,z){var a=newRec('auftrag',{nr:nr,kundeId:k.id,art:'reparatur',status:'offen',docs:[]}),e=neuerEinsatz(a,'SF');e.zeit={segs:[{start:Date.now()-18e5,stop:Date.now()}],ansatz:120,anf:{chf:50,ort:'Winterthur'}};e.rows=[{zid:'r1',mw:'inkl',bezeichnung:'Steuerplatine',menge:'1',preis:'240'}];if(f)f(a,e);touch(e);touch(a);return [a,e]};
  window.__lage=function(){var d=document.querySelector('#scrim .dialog h2');return d?d.innerText.trim():''};closeDialog();""" + PDFTEXT + "}"
DRUECK = "s=>{var L=[...document.querySelectorAll(s)],b=L.filter(x=>x.offsetParent)[0]||L[0];if(!b)throw new Error('fehlt: '+s);b.click();return b.innerText.replace(/\\s+/g,' ').trim()}"
KAPUTT = r"""()=>{/* nichts Kaputtes sichtbar: [object Object], undefined, NaN, leere Platzhalter */var t=(document.querySelector('#scrim .dialog')||document.querySelector('#app')).innerText;return [...new Set(t.match(/.{0,24}(\[object [A-Z]\w+\]|\bundefined\b|\bNaN\b|\bnull\b|@ @).{0,24}/g)||[])]}"""
async def formular245(neu):
    'Servicegang (2.45): «Kurz» und «Ausführlich» zuoberst, Preis aus dem Katalog, Kunde nur über «Bearbeiten», Techniker von selbst; offene Kosten stehen auf dem unterschriebenen Rapport und als «Abr. offen» in der Liste'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['heizung']}); pg = g.pg
    await g.js("()=>{var x=__sg('00001',(a,e)=>{e.zeit.ansatz=null;e.rows=[]});window.__a=x[0].id;window.__e=x[1].id;S.stack=[];go('einsatz',{eid:__e,section:'kunde'})}"); await pg.wait_for_timeout(500)
    OBEN = "()=>{var s=document.querySelector('[data-act=\"kr-modus\"]').closest('.seg,.krseg').getBoundingClientRect(),L=[...document.querySelectorAll('#content h1,#content h2,#content input,#content .krf,#content .kfach,#content p')].filter(x=>x.offsetParent&&!x.closest('.krseg')).map(x=>x.getBoundingClientRect().top);return Math.min(...L)-s.top}"
    o = [await g.js(OBEN)]; await g.js(DRUECK, '[data-act="kr-modus"][data-v="0"]'); await pg.wait_for_timeout(500); await g.js("()=>go('einsatz',{eid:__e,section:'kunde'})"); await pg.wait_for_timeout(300); o.append(await g.js(OBEN)); art = await g.js("()=>krAn(E())"); soll(all(x > 20 for x in o) and not art, '«Kurz» und «Ausführlich» stehen in beiden Formularen zuoberst, der Wechsel geht %s' % o)
    z = [await g.js("()=>document.querySelectorAll('#content [data-kd]').length")]; await g.js(DRUECK, '[data-act="ks-edit"]'); await pg.wait_for_timeout(250); z.append(await g.js("()=>document.querySelectorAll('#content [data-kd]').length")); await g.js(DRUECK, '[data-act="ks-zu"]'); await pg.wait_for_timeout(250); z.append(await g.js("()=>document.querySelectorAll('#content [data-kd]').length")); soll(z[0] == 0 and z[1] >= 6 and z[2] == 0 and await g.js(KAPUTT) == [], 'Kunde: nur lesen, Felder erst nach «Bearbeiten» %s %s' % (z, await g.js(KAPUTT)))
    await g.js("()=>{var e=rec(__e);e.rows=[{zid:'r1',mw:'inkl',bezeichnung:'',menge:'1',preis:''}];touch(e);MAT.auf={e:e.id,i:0};go('einsatz',{eid:__e,section:'material'})}"); await pg.wait_for_timeout(400); await pg.fill('.mat input[data-col="bezeichnung"]', 'pumpe x'); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(400)
    r = await g.js("()=>{var r=rec(__e).rows[0];return [r.artnr,+r.preis]}"); soll(r == ['P-100', 80], 'Material von Hand getippt: Steht der Artikel im Katalog, kommen Nummer und Preis von dort %s' % r)
    await g.js("()=>go('einsatz',{eid:__e,section:'zeit'})"); await pg.wait_for_timeout(400); await g.js(DRUECK, '#kfSig [data-act="k-alle"][data-v="0"]'); await pg.wait_for_timeout(300); z = [await g.js("()=>kostenOffen(rec(__e))")]; await g.js(DRUECK, '#kfSig [data-act="k-alle"][data-v="1"]'); await pg.wait_for_timeout(250); z.append(await g.js("()=>kostenOffen(rec(__e))")); await g.js(DRUECK, '#kfSig [data-act="k-alle"][data-v="0"]'); await pg.wait_for_timeout(250); z.append(await g.js("()=>kostenOffen(rec(__e))")); soll(z == [True, False, True], '«Alle Kosten erfasst?»: «Nein, folgt noch» und «Ja» gehen hin und her %s' % z)
    await g.js("()=>{sgWeg(rec(__e),true);abschlussDialog()}"); await pg.wait_for_timeout(300); await g.js(DRUECK, '[data-act="abschluss-ok"]'); await g.warte("rec(__e).status==='erledigt'", 30); await pg.wait_for_timeout(600)
    z = await g.js(r"""async()=>{closeDialog();var e=rec(__e),a=rec(__a),t=(await pdfText(await docBytes(makeDoc(a,'servicerapport',e)))).join(' ').replace(/\s+/g,' ');return {tech:e.f.techniker,ans:+e.zeit.ansatz,satz:/Die Kosten wurden noch nicht im Total abgerechnet und werden nachträglich korrigiert/.test(t),punkte:offenePunkte(a).join(' | ')}}""")
    soll(z['tech'] == 'Nina Probe' and z['ans'] == 120, 'Abgeschlossen: Techniker und Stundenansatz kommen von selbst %s' % z); soll(z['satz'] and 'nicht alle Kostenpunkte erfasst' in z['punkte'], 'Auf dem unterschriebenen Rapport steht, dass die Kosten noch nicht im Total sind; unter «Noch offen» steht es auch %s' % z)
    # Die Abrechnung selbst fehlt noch (Garantie ohne Kaufdatum): abschliessen geht, der Auftrag erinnert daran
    await g.js("()=>{var x=__sg('00002',(a,e)=>{e.rows=[];abrSet(a,{art:'garantie',gewaehlt:true})});window.__a2=x[0].id;window.__e2=x[1].id;sgWeg(x[1],true);S.stack=[];go('einsatz',{eid:__e2,section:'unterschrift'});abschlussDialog()}"); await pg.wait_for_timeout(400); z = [await g.js("()=>{var d=document.querySelector('#scrim #abPf');return d?d.innerText.replace(/\\s+/g,' '):''}")]; await g.js(DRUECK, '[data-act="abschluss-ok"]'); await g.warte("rec(__e2).status==='erledigt'", 30); await pg.wait_for_timeout(600)
    z += await g.js(r"""async()=>{closeDialog();var e=rec(__e2),a=rec(__a2),t=(await pdfText(await docBytes(makeDoc(a,'servicerapport',e)))).join(' ').replace(/\s+/g,' ');S.stack=[];go('auftrag',{id:__a2,asec:'ueb'});await new Promise(r=>setTimeout(r,300));return [offenePunkte(a)[0]||'',(document.querySelector('.sb-abr')||{innerText:''}).innerText,/Die Kosten wurden noch nicht im Total abgerechnet/.test(t)]}""")
    soll('Abrechnung noch nicht ausgefüllt' in z[0] and z[1].startswith('Abrechnung ausfüllen') and z[2] == 'Abr. offen' and z[3], 'Fehlt die Abrechnung noch, geht das Abschliessen trotzdem; oben steht «Abr. offen», unter «Noch offen», was fehlt, und auf dem Rapport der Satz dazu %s' % z)
    # Nachgetragen: geht vom Lager ab, und zurück
    z = [await g.js("()=>lagerZahl('P-100')")]; await g.js("()=>{var a=rec(__a);ntDialog(a,{text:'Pumpe X',artnr:'P-100',preis:'80',menge:'2'});ntSpeichern()}"); await pg.wait_for_timeout(250); z.append(await g.js("()=>lagerZahl('P-100')")); await g.js("()=>{var a=rec(__a),x=clone(ntListe(a)[0]);x.menge='1';ntDialog(a,x);ntSpeichern()}"); await pg.wait_for_timeout(200); z.append(await g.js("()=>lagerZahl('P-100')")); z.append(await g.js("()=>quellZeilen(rec(__a)).filter(p=>/^Pumpe X/.test(p.text)).map(p=>[+p.menge,+p.preis])"))
    await g.js("()=>{var a=rec(__a);ntDialog(a,clone(ntListe(a)[0]));document.querySelector('[data-act=\"nt-weg\"]').click()}"); await pg.wait_for_timeout(250); await g.js("()=>document.getElementById('wegJa').click()"); await pg.wait_for_timeout(250); z.append(await g.js("()=>lagerZahl('P-100')")); soll(z == [4, 2, 3, [[1, 80]], 4], 'Später nachgetragen: steht auf der Rechnung und geht vom Lager ab, auch nach dem Ändern und Entfernen stimmt der Bestand %s' % z)
async def als_person(g, wer, pw):
    await g.pg.wait_for_selector('#pw', timeout=60000)
    if await g.js("document.querySelector('#lgName').tagName") == 'SELECT': await g.js("n=>{var s=document.querySelector('#lgName');s.value=[...s.options].filter(o=>o.textContent.indexOf(n)>=0)[0].value;s.dispatchEvent(new Event('change',{bubbles:true}))}", wer)
    else: await g.pg.fill('#lgName', wer)
    await g.pg.fill('#pw', pw); await g.pg.press('#pw', 'Enter')
async def vorschlag245(neu):
    'Material (2.45): Was nicht im Katalog steht, schlägt ein Mitarbeiter dem Admin vor; der nimmt es mit Preis auf oder lehnt ab. Mitarbeitende ändern den Katalog nie selbst'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); adm = await g.js("()=>Auth.user.name"); await g.js(WELT245, {'br': ['heizung']}); await g.js("n=>{Auth.user.name=n;var x=__sg('00001',(a,e)=>{e.rows=[]});window.__e=x[1].id}", adm); pg = g.pg; eid = await g.js("()=>__e")
    await g.js("()=>userDialog(null)"); await pg.fill('#nuVor', 'Luca'); await pg.fill('#nuNach', 'Testmann'); await pg.fill('#nuPw', 'Luca-Pass1!'); await g.tippe('[data-act="nu-save"]'); await g.warte("recs('benutzer').some(u=>u.name==='Luca Testmann')", 60); await pg.wait_for_timeout(1000)
    await g.js("lockApp()"); await als_person(g, 'Luca', 'Luca-Pass1!'); await pg.wait_for_selector('#pwN1', timeout=60000); await pg.fill('#pwN1', 'Luca-Pass2!'); await pg.fill('#pwN2', 'Luca-Pass2!'); await pg.press('#pwN2', 'Enter'); await g.warte("Auth.unlocked&&Auth.user.name==='Luca Testmann'", 60); await pg.wait_for_timeout(600)
    await g.js("e=>{var x=rec(e);S.stack=[];go('einsatz',{id:x.auftragId,eid:e,section:'kunde'})}", eid); await g.fach('mat'); T = []
    for name in ('Filter Z9', 'Dichtung Q4'):
        await g.js(DRUECK, '[data-krf="mat"] [data-act="addrow"]'); await pg.wait_for_timeout(350); await g.js("v=>{var L=document.querySelectorAll('[data-krf=\"mat\"] .mat'),b=L[L.length-1],i=b.querySelector('[data-col=\"bezeichnung\"]');b.open=true;i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}", name); await pg.wait_for_timeout(400)
        T.append(await g.js("()=>{var L=document.querySelectorAll('[data-krf=\"mat\"] .mat'),b=L[L.length-1].querySelector('[data-act=\"mat-kat\"]'),t=b.innerText.replace(/\\s+/g,' ');b.click();return t}")); await pg.wait_for_timeout(300)
    n = await g.js("()=>[katalog().filter(x=>/Filter Z9|Dichtung Q4/.test(x.name)).length,kwListe().map(w=>w.name+'|'+w.von).join()]"); soll(all('Für den Katalog vorschlagen' in t for t in T) and n == [0, 'Filter Z9|Luca Testmann,Dichtung Q4|Luca Testmann'], 'Mitarbeiter: nur «Für den Katalog vorschlagen», der Katalog bleibt, wie er ist %s' % n)
    await g.js("lockApp()"); await als_person(g, adm, PASSWORT); await g.warte("Auth.unlocked&&isAdmin()", 60); await pg.wait_for_timeout(600); h = await g.js("()=>ADM_NOTIF.map(f=>{try{return f()}catch(e){return []}}).flat().filter(x=>/^kw-/.test((x||{}).act||'')).length"); await g.js("()=>kwListeDialog()"); await pg.wait_for_timeout(300)
    await g.js(DRUECK, '#scrim [data-act="kw-ja"]'); await pg.wait_for_timeout(300); await pg.fill('#kwPreis', '12.50'); await g.js(DRUECK, '#scrim [data-act="kw-ok"]'); await pg.wait_for_timeout(400); await g.js(DRUECK, '#scrim [data-act="kw-weg"]'); await pg.wait_for_timeout(300)
    z = await g.js("()=>[katalog().filter(x=>/Filter Z9|Dichtung Q4/.test(x.name)).map(x=>x.name+' '+(+x.preis)),kwListe().length]"); soll(h == 1 and z == [['Filter Z9 12.5'], 0], 'Der Admin bekommt einen Hinweis, nimmt einen Artikel mit Preis auf und lehnt den andern ab %s' % z)
async def haendler245(neu):
    'Garantie (2.45): «Rechnung an Händler» legt einen zweiten, verknüpften Auftrag an, mit Positionen, Fotos und Gerät; Kunde ist dort der Händler. Der erste bleibt, wie er ist, der Kostenvoranschlag ist ausgeblendet und bleibt gespeichert; weiterleiten ans Büro'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['heizung']}); pg = g.pg
    await g.js("()=>{var x=__sg('00001',(a,e)=>{e.f.obj_marke='Muster';e.f.obj_modell='Thermo 24';e.f.obj_snr='SN-4711';a.anlagen=[{id:'f1',name:'Foto1.jpg',type:'image/jpeg',at:1,data:'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q=='}];a.kv={gebuehr:120,positionen:[{text:'Test',menge:1,preis:50}]}});window.__a=x[0].id;S.stack=[];go('auftrag',{id:__a,asec:'rech'})}"); await pg.wait_for_timeout(400)
    vor = await g.js("()=>quellZeilen(rec(__a)).map(z=>z.text+'|'+z.menge+'|'+z.preis)"); await g.js("()=>abrMenu(rec(__a))"); await pg.wait_for_timeout(200); await g.js(DRUECK, '[data-act="abr-art"][data-v="garantie"]'); await pg.wait_for_timeout(300)
    await g.js("()=>{[['g.kauf','2026-03-01'],['g.fall','Steuerplatine defekt']].forEach(x=>{var i=document.querySelector('[data-abrf=\"'+x[0]+'\"]');i.value=x[1];i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})}"); await g.js(DRUECK, '#abrDlg [data-act="vka-neu"]'); await pg.wait_for_timeout(300); await g.js(DRUECK, '[data-act="vka-kt"]'); await pg.wait_for_timeout(300)
    await g.js("()=>{var v={firma:'Muster Heiztechnik AG',name:'Anna Garantie',strasse:'Werkstrasse 1',plz:'8600',ort:'Dübendorf',email:'garantie@muster.example'};for(var k in v){var i=document.querySelector('#scrim [data-kt=\"'+k+'\"]');if(i){i.value=v[k];i.dispatchEvent(new Event('input',{bubbles:true}))}}document.querySelector('#scrim [data-act=\"kt-save\"]').click()}"); await pg.wait_for_timeout(500); await g.js(DRUECK, '[data-act="vka-ok"]'); await pg.wait_for_timeout(600)
    z = await g.js(r"""async()=>{var b=A(),a=rec(__a),o={};window.__b=b.id;o.b=[b.id!==__a,kName(kundeOf(b)),(b.anlagen||[]).length,b.vonAuftrag===__a,(a.verkn||[]).length,abrOf(b).art];o.pos=b.rechnung.positionen.map(p=>p.text+'|'+p.menge+'|'+p.preis);o.tot=totals(b.rechnung).total;o.bem=b.rechnung.bemerkung||'';o.pdf=(await pdfText(await docBytes(makeDoc(b,'rechnung')))).join(' ').replace(/\s+/g,' ');
      o.a=[abrOf(a).art,kName(kundeOf(a)),!!a.kv.gebuehr];go('auftrag',{id:__a,asec:'ueb'});await new Promise(r=>setTimeout(r,300));o.tabs=[...document.querySelectorAll('#app [data-act="asec"]')].map(x=>x.dataset.v);o.zeig=/Verknüpft\s*Auftrag 00002 · [^·]*Muster Heiztechnik/.test(document.querySelector('#app').textContent);return o}""")
    soll(z['b'][0] and 'Muster Heiztechnik AG' in z['b'][1] and z['b'][2:] == [1, True, 1, 'rechnung'] and [(x.split('|')[0].split(' · ')[0], x.split('|')[1:]) for x in z['pos']] == [(x.split('|')[0].split(' · ')[0], x.split('|')[1:]) for x in vor] and z['tot'] == 350, 'Zweiter Auftrag: Kunde ist der Händler, Fotos und dieselben Positionen mit normalen Preisen, auf Rechnung %s %s' % (z['b'], z['pos']))
    soll(all(x in z['bem'] and x.split(': ')[1] in z['pdf'] for x in ('Garantiefall: Steuerplatine defekt', 'Seriennummer: SN-4711', 'Kaufdatum: 01.03.2026')) and 'Werkstrasse 1' in z['pdf'], 'Auf seiner Rechnung stehen Gerät, Seriennummer, Kaufdatum und der Garantiefall %s' % z['bem'])
    soll(z['a'][0] == 'garantie' and 'Beispiel' in z['a'][1] and z['a'][2] and 'kv' not in z['tabs'] and z['zeig'], 'Der erste Auftrag bleibt beim Kunden auf Garantie und zeigt die Verknüpfung; «KV» ist ausgeblendet, die Angaben bleiben %s %s' % (z['a'], z['tabs']))
    await g.js(DRUECK, '#app [data-act="iw-neu"]'); await pg.wait_for_timeout(250); await pg.fill('#iwText', 'Bitte Garantie prüfen'); await g.js(DRUECK, '[data-act="iw-ok"]'); await pg.wait_for_timeout(300); v = await g.js("()=>recs('vorgang').map(v=>[v.status,/Bitte Garantie prüfen/.test(v.text),JSON.stringify(v).indexOf(__a)>=0])"); soll(len(v) == 1 and v[0][1:] == [True, True], 'Ans Büro weitergeleitet: eine Pendenz mit dem Text, am Auftrag %s' % v)
    z = await g.js("()=>{var T=['Aus Auftrag 00001 erstellt: Rechnung an Händler','Rechnung an Händler: Auftrag 00002 erstellt','Weitergeleitet an Luca Testmann','Position geändert: Pumpe X','Folgerechnung erstellt: R-00001-2'],F=[];APP_LANGS.map(x=>x[0]).filter(l=>l!=='de').forEach(l=>T.forEach(t=>{var r=uiText(t,l);if(!r||r===t||/Auftrag|Händler|Weitergeleitet|geändert|erstellt/.test(r))F.push(l+': '+t)}));return F}"); soll(not z, 'Der Verlauf ist in allen Sprachen zu lesen %s' % z[:4])
async def folge245(neu):
    'Folgerechnung (2.45): eigener Punkt für Admin und Büro; Positionen wählen, Einleitung und Bemerkung schreiben, eigene Nummer; die erste Rechnung ändert sich nicht, nichts wird doppelt verrechnet. «Wie wurde bezahlt?» bucht aufs richtige Konto'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['heizung']}); pg = g.pg
    await g.js("()=>{var x=__sg('00001'),a=x[0],e=x[1];window.__a=a.id;ensureRechnung(a);a.rechnung.versandt=1;a.rechnung.versandAt=Date.now();touch(a);e.rows.push({zid:'r2',mw:'inkl',bezeichnung:'Dichtung',menge:'2',preis:'8'});touch(e);S.stack=[];go('auftrag',{id:a.id,asec:'rech'})}"); await pg.wait_for_timeout(500)
    vor = await g.js("()=>[rec(__a).rechnung.nr,totals(rec(__a).rechnung).total,rec(__a).rechnung.positionen.length]"); await g.js(DRUECK, '.rzneu [data-act="fr-neu"]'); await pg.wait_for_timeout(300); await pg.fill('#fr_bem', 'Zahlbar innert 10 Tagen. Danke.'); await g.js(DRUECK, '[data-act="fr-ok"]'); await pg.wait_for_timeout(500)
    await g.js(DRUECK, '#app [data-act="rp-add"]'); await pg.wait_for_timeout(300); await pg.keyboard.type('Montage'); await g.js("()=>{var p=document.querySelector('.rpz[open] [data-rf=\"preis\"]');p.value='90';p.dispatchEvent(new Event('input',{bubbles:true}));p.dispatchEvent(new Event('change',{bubbles:true}))}"); await pg.wait_for_timeout(300)
    z = await g.js(r"""async()=>{var b=A();window.__b=b.id;return {nr:b.rechnung.nr,pos:b.rechnung.positionen.map(p=>p.text+'|'+p.menge+'|'+p.preis),tot:totals(b.rechnung).total,erste:[rec(__a).rechnung.nr,totals(rec(__a).rechnung).total,rec(__a).rechnung.positionen.length],rest:reNeues(rec(__a)).length,pdf:(await pdfText(await docBytes(makeDoc(b,'rechnung')))).join(' ').replace(/\s+/g,' ')}}""")
    soll(z['erste'] == vor and z['nr'] != vor[0] and z['pos'] == ['Dichtung|2|8', 'Montage|1|90'] and z['tot'] == 106 and z['rest'] == 0, 'Folgerechnung mit eigener Nummer: das Neue und eine eigene Position; die erste Rechnung bleibt, nichts ist doppelt %s' % [z['nr'], z['pos'], z['tot'], z['erste']]); soll('Zahlbar innert 10 Tagen. Danke.' in z['pdf'] and vor[0] in z['pdf'], 'Auf dem Blatt stehen die eigene Bemerkung und die Nummer der ersten Rechnung')
    # Wie wurde bezahlt?
    await g.js(DRUECK, '#app [data-act="r-paid"]'); await pg.wait_for_timeout(300); w = await g.js("()=>[...document.querySelectorAll('#scrim [data-act=\"bz-ok\"]')].map(b=>b.dataset.v)"); await g.js(DRUECK, '#scrim [data-act="bz-ok"][data-v="bar"]'); await pg.wait_for_timeout(400)
    z = await g.js("async w=>{await bilSetup(w,w,'');var b=rec(__b),V=buVorschlaege(),n=k=>V.filter(p=>p.z.some(l=>l.k===k&&Math.abs(l.s-106)<.005)).length;return [b.rechnung.bezahltMit,n('1000'),n('1020')]}", 'Pruefung Schluesselwort 2026'); soll(len(w) >= 4 and z == ['bar', 1, 0], '«Wie wurde bezahlt?»: bar geht in die Kasse, nicht auf die Bank %s %s' % (w, z))
    z = await g.js("()=>{var U=Auth.user,u=newRec('benutzer',{name:'Luca Testmann',role:'user',bereiche:['service']});Auth.user={id:u.id,name:u.name,role:'user'};try{S.stack=[];go('auftrag',{id:__a,asec:'rech'});newDialog();var a=!!document.querySelector('#scrim [data-act=\"fr-menu\"]');closeDialog();return [a,!!document.querySelector('#app [data-act=\"fr-neu\"]')]}finally{Auth.user=U;render()}}"); soll(z == [False, False], 'Mitarbeitende ohne Büro-Recht sehen die Folgerechnung nicht %s' % z)
async def plz245(neu):
    'Postleitzahl und Ort (2.45): schlagen sich gegenseitig vor, bei Kunden, Lieferanten und Partnern, nach dem amtlichen Verzeichnis; nur für die Schweiz und Liechtenstein; das Land steht bei jeder Adresse und zieht beim Umzug der Firma mit'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg
    z = await g.js("()=>{var f=(k,q)=>plzSuchen(k,q).map(x=>x.z+' '+x.o);return {a:f('plz','8400'),b:f('ort','sankt gallen').slice(0,3),c:f('ort','genf').length,d:f('ort','vaduz'),e:f('ort','bienne').length,land:['CH','D','Deutschland','Germany','Österreich','Allemagne','Italia','FL','xx'].map(landCodeVon).join()}}")
    soll(z['a'] and z['a'][0] == '8400 Winterthur' and any('St. Gallen' in x for x in z['b']) and z['c'] and z['e'] and z['d'] == ['9490 Vaduz'] and z['land'] == 'CH,DE,DE,DE,AT,DE,IT,LI,', 'Suche nach Nummer und Name, auch «Sankt Gallen», «Genf» und «Bienne»; Länder in vielen Schreibweisen %s' % z)
    await g.js("()=>{NF={kind:'kunde-only',nk:{}};nfKunde()}"); await pg.wait_for_timeout(300); await g.js("()=>{document.querySelector('[data-nk=\"ort\"]').closest('details').open=true}"); await pg.wait_for_timeout(200); S3 = "()=>[NF.nk.plz||'',NF.nk.ort||'',NF.nk.land||'']"
    await pg.click('[data-nk="ort"]'); await pg.keyboard.type('winterth'); await pg.wait_for_timeout(250); await pg.click('.plzl [data-plzz="8408"]'); await pg.wait_for_timeout(200); o = [await g.js(S3)]
    await pg.fill('[data-nk="plz"]', ''); await pg.click('[data-nk="plz"]'); await pg.keyboard.type('9490'); await pg.wait_for_timeout(300); o.append(await g.js(S3))
    soll(o == [['8408', 'Winterthur', ''], ['9490', 'Vaduz', 'LI']], 'Ort getippt: die Nummer kommt dazu; Nummer getippt: der Ort kommt dazu, Liechtenstein von selbst %s' % o)
    await pg.select_option('[data-nk="land"]', 'DE'); await pg.fill('[data-nk="plz"]', ''); await pg.fill('[data-nk="ort"]', ''); await pg.click('[data-nk="plz"]'); await pg.keyboard.type('79098'); await pg.click('[data-nk="ort"]'); await pg.keyboard.type('Freiburg'); await pg.wait_for_timeout(300); z = [await g.js(S3), await g.js("()=>document.querySelectorAll('.plzl,.plzw').length")]; soll(z == [['79098', 'Freiburg', 'DE'], 0], 'Anderes Land: die App schlägt nichts vor und ändert nichts %s' % z)
    await pg.fill('[data-nk="nachname"]', 'Muster'); await pg.fill('[data-nk="strasse"]', 'Hauptstrasse 1'); await g.js(DRUECK, '[data-act="nk-save"]'); await pg.wait_for_timeout(500)
    await g.js("()=>{closeDialog();kontaktDialog(null,null,'lief');document.querySelector('#ktPlz').closest('details').open=true}"); await pg.wait_for_timeout(300); await pg.fill('#ktFirma', 'Händler AG'); await pg.click('#ktPlz'); await pg.keyboard.type('5033'); await pg.wait_for_timeout(300); await g.js(DRUECK, '[data-act="kt-save"]'); await pg.wait_for_timeout(300)
    z = await g.js("()=>{var k=recs('kunde').filter(x=>x.nachname==='Muster')[0],c=recs('kontakt')[0],o={k:adresseZeilen(k).join(' / '),qr:[adrQrLand(k),adrQrLand({plz:'9490'}),adrQrLand({plz:'8400'})],c:[c.plz,c.ort]},k2=newRec('kunde',{nachname:'Inland',plz:'8400',ort:'Winterthur'});umzugDurchfuehren({stichtag:todayISO(),neu:{land:'DE',kPlz:'79098',kOrt:'Freiburg'}});o.zug=[LAND(),rec(k.id).land||'',k2.land];return o}")
    soll('DEUTSCHLAND' in z['k'] and z['qr'] == ['DE', 'LI', 'CH'] and z['c'] == ['5033', 'Buchs AG'] and z['zug'] == ['DE', '', 'CH'], 'Das Land steht auf der Adresse und im Zahlteil; der Lieferant bekommt den Ort; nach dem Umzug der Firma bleiben Kunden in ihrem Land %s' % z)
    h = await neu(); await h.firma_gruenden(); await h.js(FIRMA_DA); pg = h.pg; await h.js("()=>{NF={kind:'kunde-only',kundeId:null,nk:{}};nfKunde();efVerarbeiten('Max Muster\\nHauptstrasse 5\\n80331 München\\nDeutschland')}"); await pg.wait_for_timeout(300); z = [await h.js("()=>['plz','ort','land'].map(f=>document.querySelector('#scrim [data-nk=\"'+f+'\"]').value).concat([NF.nk.land])")]
    z.append(await h.js("()=>['Anna Muster\\nRing 3\\nA-1010 Wien','Anna Muster, Bahnhofstrasse 5, 8400 Winterthur','Muster AG\\nIm Land 3\\n9490 Vaduz'].map(t=>{var o=adrLesen(t);return [o.plz,o.ort,o.land||''].join(' ').trim()})")); soll(z == [['80331', 'München', 'DE', 'DE'], ['1010 Wien AT', '8400 Winterthur', '9490 Vaduz']], 'Adresse einfügen: Das Land wird erkannt %s' % z)
    await h.js("()=>{closeDialog();kImportDialog()}"); await h.js("()=>kImportRead(new File(['Nachname;Strasse;PLZ;Ort;Land;Kundennummer\\nWeber;Ring 1;1010;Wien;Österreich;K-0100\\nKeller;Gasse 2;8400;Winterthur;Schweiz;K-0101\\nFrick;Weg 3;9490;Vaduz;FL;K-0102\\n'],'liste.csv',{type:'text/csv'}))"); await pg.wait_for_selector('[data-act="kimp-go"]', timeout=20000); await h.js("()=>document.querySelector('[data-act=\"kimp-go\"]').click()"); await h.warte("recs('kunde').length>=3", 30)
    await h.js("()=>{closeDialog();kImportDialog()}"); await h.js("()=>kImportRead(new File(['BEGIN:VCARD\\nVERSION:3.0\\nN:Dupont;Jean;;;\\nADR;TYPE=WORK:;;12 rue de la Paix;Paris;;75002;France\\nEND:VCARD\\n'],'k.vcf',{type:'text/vcard'}))"); await pg.wait_for_selector('[data-act="kimp-vgo"]', timeout=20000); await h.js("()=>document.querySelector('[data-act=\"kimp-vgo\"]').click()"); await h.warte("recs('kunde').length>=4", 30)
    z = await h.js("()=>recs('kunde').map(k=>[k.nachname,k.plz,k.land||'','_land' in k].join(' ')).sort()"); u = await h.js("()=>{var m=umKundeNorm({nachname:'X',plz:'1010',_land:'AT'});return [m.land,'_land' in m]}"); soll(z == ['Dupont 75002 FR false', 'Frick 9490 LI false', 'Keller 8400  false', 'Weber 1010 AT false'] and u == ['AT', False], 'Kundenliste und Visitenkarte einlesen: Das Land kommt mit %s' % [z, u])
    z = await h.js("()=>{var a=newRec('kunde',{anrede:'Herr',nachname:'Alt',plz:'1010',ort:'Wien',land:'AT',kundenNr:'K-0200'}),b=newRec('kunde',{anrede:'Herr',nachname:'Alt',plz:'8400',ort:'Winterthur',kundenNr:'K-0201'});b.createdAt+=5;mergeKunde(a,b);var r=[a.plz,a.land||'',a.kundenNr].join(' ');mergeKunde(a,{nachname:'Alt',plz:'75002',ort:'Paris',land:'FR',kundenNr:'K-0999'});return [r,[a.plz,a.land,a.kundenNr].join(' ')]}"); soll(z == ['8400  K-0200', '75002 FR K-0200'], 'Zusammenführen und aktualisieren: Adresse und Land passen zusammen, die Nummer des bestehenden Kunden bleibt %s' % z)
async def nummer245(neu):
    'Nummern (2.45): «übernehmen» setzt die Nummer fest, ohne Eingabefeld und Tastatur; geändert wird nur über «Bearbeiten»; bei Kunde und Auftrag'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245); pg = g.pg
    ZEILE = "()=>document.querySelector('#app .nrz').innerText.replace(/\\s+/g,' ').trim()"; FOK = "()=>/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)"
    await g.js("()=>{var k=rec(__k);k.kundenNr='';touch(k);S.stack=[];go('kunde',{id:__k})}"); await pg.wait_for_timeout(400); AUF = "()=>{var n=document.querySelector('#app .nrf'),c=n&&n.closest('.card.zu'),d;if(c)c.querySelector(':scope>h2').click();n=document.querySelector('#app .nrf');d=n&&n.closest('details:not([open])');if(d)d.open=true}"; await g.js(AUF); z = [await g.js(ZEILE)]; await g.js(DRUECK, '#app [data-act="knr-next"]'); await pg.wait_for_timeout(200); z += [await g.js(ZEILE), await g.js("()=>rec(__k).kundenNr"), await g.js(FOK)]
    soll('übernehmen' in z[0] and z[1] == z[2] + ' Bearbeiten' and z[2] and not z[3], 'Kunde: «übernehmen» setzt die Nummer, kein Cursor im Feld %s' % z)
    await g.js(DRUECK, '#app .nrf [data-act="nrf-edit"]'); await pg.wait_for_timeout(200); f = await g.js(FOK); await pg.keyboard.press('Control+A'); await pg.keyboard.type('K-77'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(250); z = [f, await g.js(ZEILE), await g.js("()=>rec(__k).kundenNr")]; soll(z == [True, 'K-77 Bearbeiten', 'K-77'], '«Bearbeiten» öffnet das Feld, Enter setzt die Nummer wieder fest %s' % z)
    await g.js("()=>{var a=newRec('auftrag',{nr:'',kundeId:__k,art:'reparatur',status:'offen',docs:[]});window.__b=a.id;S.stack=[];go('auftrag',{id:a.id,asec:'ueb'})}"); await pg.wait_for_timeout(400); await g.js(AUF); await pg.wait_for_timeout(200); await g.js(DRUECK, '#app [data-act="an-next"]'); await pg.wait_for_timeout(300); z = [await g.js(ZEILE), await g.js("()=>rec(__b).nr"), await g.js(FOK)]; soll(z[1] and z[0] == z[1] + ' Bearbeiten' and not z[2], 'Auftrag: gleich %s' % z)
    m = []
    for b in (360, 412, 820, 1100, 1400):
        await pg.set_viewport_size({'width': b, 'height': 900}); await pg.wait_for_timeout(250); m += await g.js("()=>{var b=document.querySelector('#app .nrz b'),r=document.createRange();r.selectNodeContents(b);var w=document.querySelector('#app .nrz .zl-w');return [r.getClientRects().length===1&&w.scrollWidth<=w.clientWidth+1]}")
    soll(all(m), 'Auf jeder Breite steht die Nummer auf einer Zeile, daneben «Bearbeiten» %s' % m)
async def sprache245(neu):
    'Sprache (2.45): Was auf ein Dokument kommt, steht in der Sprache des Kunden, nicht in der Sprache der App; neue Kunden bekommen die Sprache, die bei den Kunden üblich ist, sonst die der App'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['heizung']}); pg = g.pg
    await g.js("()=>{delRec(rec(__k));lsSet('davidsapp.uilang','fr');uiRefresh()}"); await pg.wait_for_timeout(500); await g.js("()=>{NF={kind:'kunde-only'};nfKunde()}"); await pg.wait_for_timeout(300); v = await g.js("()=>[...document.querySelectorAll('[data-act=\"sprache\"][data-pfx=\"nk\"][aria-pressed=\"true\"]')].map(b=>b.dataset.v)"); await pg.fill('[data-nk="nachname"]', 'Exemple'); await g.js(DRUECK, '[data-act="nk-save"]'); await pg.wait_for_timeout(400)
    z = await g.js("()=>{closeDialog();var o=[recs('kunde').map(k=>k.nachname+' '+kLang(k)).join()];o.push(newRec('kunde',{nachname:'Import'}).sprache);['A','B','C'].forEach(n=>newRec('kunde',{nachname:n,sprache:'de'}));o.push(spracheNeu());lsSet('davidsapp.uilang','de');uiRefresh();recs('kunde').forEach(k=>{k.sprache='it'});o.push(spracheNeu());return o}"); soll(v == ['fr'] and z == ['Exemple fr', 'fr', 'de', 'it'], 'Neuer Kunde: in einer französischen Firma steht Französisch schon da, auch nach einem Import; sonst die Sprache der meisten Kunden %s' % [v, z]); await pg.wait_for_timeout(300)
    F = {}
    for ui, doc in (('en', 'de'), ('de', 'en'), ('fr', 'it'), ('de', 'ja')):
        await g.js("l=>{lsSet('davidsapp.uilang',l);uiRefresh()}", ui); await pg.wait_for_timeout(300)
        F[ui + '/' + doc] = await g.js(r"""async l=>{var k=newRec('kunde',{anrede:'Herr',vorname:'Daniel',nachname:'Beispiel',strasse:'Dorfstrasse 5',plz:'8400',ort:'Winterthur',sprache:l}),a=newRec('auftrag',{nr:'',kundeId:k.id,art:'reparatur',status:'offen',docs:[]}),e=neuerEinsatz(a,'SF');e.f.obj_snr='SN-1';e.rows=[{zid:'r1',mw:'inkl',bezeichnung:'Teil',menge:'1',preis:'240'}];touch(e);ensureRechnung(a);a.rechnung.versandt=1;touch(a);
          abrSet(a,{art:'garantie',gewaehlt:true,g:{kauf:'2026-03-01',fall:'X1'}});var b=vkaBezug(a,l),f=frVorschlag(a),p=kostenOffen(e);return {b:b,f:f,pdf:(await pdfText(await docBytes(makeDoc(a,'rechnung')))).join(' ').length>100}}""", doc)
    de = F['en/de']; an = [F[x] for x in F if x != 'en/de']; soll('Garantiefall: X1' in de['b'] and 'Kaufdatum: 01.03.2026' in de['b'] and de['f'].startswith('Folgerechnung zu Rechnung') and not any(re.search('Garantiefall|Endkunde|Kaufdatum|Folgerechnung|Rechnung|Unser', x['b'] + x['f']) for x in an) and len({x['f'] for x in F.values()}) == 4, 'Angaben für den Händler und die Einleitung der Folgerechnung: immer in der Sprache des Dokuments %s' % {k: [v['b'].split(chr(10))[0], v['f']] for k, v in F.items()})
async def plus245(neu):
    'Plus (2.45): «Neu erfassen» in Gruppen Auftrag, Kunde, Abrechnung; jede Zeile öffnet das Richtige; die Startkarte ist nur noch zum Einrichten da und verschwindet nicht, bevor alles steht'
    g = await neu(); await g.firma_gruenden(offen=False); pg = g.pg
    await g.js("()=>document.querySelector('.main [data-act=\"ans-allein\"][data-v=\"1\"],.main [data-act=\"ans-allein\"]').click()"); await pg.wait_for_timeout(150); await g.js("()=>[...document.querySelectorAll('.main [data-act=\"ans-arb\"],.main [data-act=\"ans-arbeit\"]')].filter(b=>/service|laden/.test(b.dataset.v||b.dataset.k||'')).forEach(b=>b.click())"); await pg.wait_for_timeout(150); await g.js(DRUECK, '.main [data-act="ans-ok"]'); await pg.wait_for_timeout(700); k = await g.js("()=>{var c=document.querySelector('#startCard');return c?c.innerText.replace(/\\s+/g,' '):''}"); soll('App einrichten' in k and 'Branche' in k and 'Firma' in k and not re.search('Rechnung schreiben|Kunde erfassen|Auftrag erfassen', k), 'Startkarte: nur einrichten %s' % k[:160])
    await g.js(EINGERICHTET); await g.js(FIRMA_DA); await g.js(WELT245); await g.js("()=>{var s=settings();s.bedarf={};saveSettings(s);var x=__sg('00001');ensureRechnung(x[0]);x[0].rechnung.versandt=1;touch(x[0]);newDialog()}"); await pg.wait_for_timeout(300)
    z = await g.js("()=>[[...document.querySelectorAll('#scrim .nfg')].map(d=>d.dataset.nfg),document.querySelectorAll('#scrim .nfg[open]').length]"); soll(z == [['auftrag', 'kunde', 'abr', 'vorl'], 1], 'Vier Gruppen, eine ist offen %s' % z); F = {}; await g.js("()=>{window.__datei=0;var k=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type==='file'){window.__datei++;return}return k.apply(this,arguments)}}")
    for sel, will in (('[data-act="nf-sg"]', 'Servicegang'), ('[data-k="telefon"]', 'Kunde'), ('[data-k="verkauf"]', 'Verkauf'), ('[data-k="bestellung"]', 'Bestellung'), ('[data-k="WR"]', 'Werkstatt'), ('[data-k="eu"]', 'Übersicht'), ('[data-act="new-kunde"]', 'Kunde'), ('[data-act="nf-kt"][data-v="lief"]', 'Lieferant'), ('[data-act="nf-kt"][data-v="part"]', 'Partner'), ('[data-act="nf-rechnung"]', 'Rechnung'), ('[data-act="fr-menu"]', 'Folgerechnung'), ('[data-act="zt-start"]', 'Datei gewählt'), ('[data-act="nf-kal"]', 'Kalender')):
        await g.js("()=>{closeDialog();S.stack=[];S.view='home';navTo('dash');newDialog()}"); await pg.wait_for_timeout(80); await g.js(DRUECK, '.nfneu ' + sel); await pg.wait_for_timeout(260); t = await g.js("()=>{var d=window.__datei;window.__datei=0;return d?'Datei gewählt':((document.querySelector('#scrim .dialog')||document.querySelector('#app')).innerText||'').replace(/\\s+/g,' ').slice(0,420)}")
        if will not in t: F[sel] = t[:120]
    await g.js("()=>closeDialog()"); soll(not F, 'Alle 13 Zeilen führen an ihren Ort %s' % F)
    z = await g.js("()=>{var s=settings();s.bedarf={laden:false,bestell:false,werkstatt:false};saveSettings(s);newDialog();var t=[...document.querySelectorAll('#scrim .nfneu [data-k]')].map(b=>b.dataset.k).join();closeDialog();s=settings();s.bedarf={};saveSettings(s);return t}"); soll(z == 'telefon,eu', 'Was die Firma nicht braucht, steht nicht im Menü %s' % z)
async def lager245(neu):
    'Verkauf, Bestellung und Lager (2.45): Ein Verkauf bucht vom Lager ab und schliesst sich nach der Zahlung selbst ab; eine Bestellung nimmt ab Lager, was da ist; Heimlieferung bleibt offen, bis geliefert ist; zwei Verkäufe in derselben Minute haben zwei Nummern'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245); pg = g.pg
    ST = "()=>{var a=A();return [a.status,vkOffen(a),lagerZahl('P-100')]}"; NEU = "()=>{document.querySelector('#app [data-act=\"pk-add\"]').click()}"
    async def zahle(art): await g.js("v=>{var b=document.querySelector('[data-act=\"vk-za\"][data-v=\"'+v+'\"]');if(b.getAttribute('aria-pressed')!=='true')b.click()}", art); await pg.wait_for_timeout(150); await g.js(DRUECK, '[data-act="vk-pay"]'); await pg.wait_for_timeout(400)
    await g.js("()=>vkCreate(__k)"); await pg.wait_for_timeout(300); await g.js(NEU); await pg.wait_for_timeout(300); z = [await g.js(ST)]; await zahle('bar'); z.append(await g.js(ST)); await g.js(NEU); await pg.wait_for_timeout(300); z.append(await g.js(ST)); await zahle('bar'); z.append(await g.js(ST)); await g.js("()=>{reopenAuftrag(A());render()}"); z.append(await g.js(ST))
    soll([x[0] != 'abgeschlossen' for x in z] == [True, False, True, False, True] and [x[2] for x in z] == [5, 4, 4, 3, 3], 'Verkauf: bezahlt ist abgeschlossen und vom Lager weg; noch ein Artikel dazu öffnet ihn wieder, nichts geht doppelt ab %s' % z)
    z = await g.js("()=>{vkCreate(__k);var a=A().nr;vkCreate(__k);var b=A().nr;vkCreate(null);return [a,b,A().nr]}"); soll(len(set(z)) == 3, 'Drei Verkäufe in derselben Minute: drei Nummern %s' % z)
    # Heimlieferung: bezahlt, aber erst nach der Lieferung fertig
    await g.js("()=>vkCreate(__k)"); await pg.wait_for_timeout(250); await g.js(NEU); await pg.wait_for_timeout(250); await g.js("()=>{vkV(A()).heim=true;touch(A());vkRefresh()}"); await zahle('karte'); z = await g.js("()=>[A().status!=='abgeschlossen',vkOffen(A()),bestellOffen().some(a=>a.id===A().id)||laVerkaufOffen().some(a=>a.id===A().id)]"); await g.js("()=>go('auftrag',{id:A().id,asec:'ueb'})"); await pg.wait_for_timeout(250); z.append(await g.js("()=>document.querySelector('.card.next').innerText.replace(/\\s+/g,' ')")); soll(z[:3] == [True, 0, True] and 'Liefer' in z[3], 'Heimlieferung: bleibt offen, der nächste Schritt ist der Lieferauftrag %s' % z)
    # Bestellung: was an Lager ist, wird nicht bestellt
    await g.js("()=>lagerSet({artnr:'P-100'},3)"); await g.js("()=>{NF={kind:'bestellung',kundeId:__k,addTo:null,foto:null};nfDetails()}"); await pg.wait_for_timeout(300); await g.js(DRUECK, '#scrim [data-act="pk-add"]'); await pg.wait_for_timeout(250); await g.js(DRUECK, '#scrim [data-act="nf-create"]'); await pg.wait_for_timeout(400); await g.js("()=>{window.__o=A().id;go('auftrag',{id:__o,asec:'ueb'})}"); await pg.wait_for_timeout(300)
    t = await g.js("()=>document.querySelector('.step2').innerText.replace(/\\s+/g,' ')"); BST = "()=>[lagerZahl('P-100'),rec(__o).bestellung.rows.map(r=>r.st||'').join()]"; await g.js(DRUECK, '#app .step2 [data-act="b-lager"]'); await pg.wait_for_timeout(300); z = [await g.js(BST)]; await g.js("()=>go('auftrag',{id:__o,asec:'vorb'})"); await pg.wait_for_timeout(300); await g.js(DRUECK, '#app [data-act="b-lager"]'); await pg.wait_for_timeout(300); z.append(await g.js(BST)); await g.js(DRUECK, '#app [data-act="b-lager"]'); await pg.wait_for_timeout(300)
    await g.js(DRUECK, '#app [data-act="lf-art"][data-v="abholen"]'); await pg.wait_for_timeout(200); await g.js(DRUECK, '#app [data-act="lf-done"]'); await pg.wait_for_timeout(300); z.append(await g.js(BST)); await g.js(DRUECK, '#app [data-act="lf-undo"]'); await pg.wait_for_timeout(300); z.append(await g.js(BST))
    soll('an Lager' in t and [x[0] for x in z] == [2, 3, 2, 2] and z[0][1] == 'eingetroffen' and z[2][1] == 'uebergeben' and z[3][1] == 'eingetroffen', 'Bestellung: ab Lager genommen, zurückgelegt, abgeholt und doch nicht: Bestand und Stand stimmen jedes Mal %s %s' % (t[:70], z))
    z = await g.js("()=>{S.stack=[];S.view='home';navTo('dash');return broZeilen().map(b=>b.n+' '+b.t+' '+b.s).join(' | ')}"); soll('Offene Verkäufe' in z and 'ohne Termin' not in z, 'Im Büro stehen Verkäufe und Bestellungen nicht unter «Anfragen ohne Termin» %s' % z)
    await g.js("()=>{var v=vkCreate(__k);window.__v=v.id;var r={vkName:'Kopfhörer',artnr:'',menge:'1',liste:149,rab:0,mw:'inkl'};vkRowCalc(r);v.bestellung.rows.push(r);touch(v);window.__w=newRec('auftrag',{nr:'00066',kundeId:__k,art:'werkstatt',status:'offen',docs:[]}).id;window.__o=newRec('auftrag',{nr:'00067',kundeId:__k,art:'bestellung',status:'offen',docs:[],bestellung:{status:'offen',rows:[{zid:'b1',text:'Pumpe X',artnr:'',menge:'1',preis:'80',mw:'inkl',st:'offen'}]}}).id;window.__a=__sg('00068')[0].id;closeDialog();S.stack=[];go('auftrag',{id:v.id,asec:'vk'})}"); await pg.wait_for_timeout(300); await g.js("()=>document.querySelector('#app [data-vkset=\"heim\"]').click()"); await pg.wait_for_timeout(200); await zahle('bar')
    tot, n = {}, 0
    for w in ('__v', '__o', '__a', '__w'):
        for r in ('ueb', 'termine', 'arbeit', 'vorb', 'docs', 'rech', 'verlauf', 'vk', 'kv'):
            await g.js("([n,s])=>{closeDialog();S.stack=[];go('auftrag',{id:window[n],asec:s})}", [w, r]); war = await g.js("S.asec")
            for v in await g.js("()=>[...new Set([...document.querySelectorAll('#app .page [data-act=\"asec\"]')].map(x=>x.dataset.v+'|'+x.innerText.trim()))]"):
                await g.js("([n,s])=>{S.stack=[];go('auftrag',{id:window[n],asec:s})}", [w, r]); await g.js("v=>[...document.querySelectorAll('#app .page [data-act=\"asec\"]')].filter(x=>x.dataset.v+'|'+x.innerText.trim()===v)[0].click()", v); n += 1
                if await g.js("S.asec") == war: tot.setdefault(w + ' ' + war, []).append(v)
    soll(not tot and n > 5, 'Jeder Knopf, der zu einem anderen Reiter führt, kommt dort an (%d), auch «Bestellung ansehen» im Verkauf %s' % (n, tot))
async def werkstatt245(neu):
    'Werkstatt (2.45): Gerät annehmen beginnt beim Gerät, die Schritte stehen in der Reihenfolge der Arbeit; der eigene Name steht grau da und muss nicht getippt werden'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245); pg = g.pg
    await g.js("()=>newDialog()"); await pg.wait_for_timeout(200); await g.js(DRUECK, '.nfneu [data-k="WR"]'); await pg.wait_for_timeout(300); await g.js("()=>{NF.kundeId=__k;nfAfterPick()}"); await pg.wait_for_timeout(400); await g.js("()=>document.querySelector('#scrim .foot .primary').click()"); await pg.wait_for_timeout(600)
    z = await g.js("()=>{var e=E();return [S.view,S.section,visibleSections(e).map(s=>s.id)]}"); R = z[2]; f = ['kunde', 'geraet', 'auftrag', 'leistung', 'bestand', 'arbeiten', 'material', 'rueckgabe', 'unterschrift']; p = [R.index(x) for x in f if x in R]; soll(z[:2] == ['einsatz', 'geraet'] and p == sorted(p) and len(p) >= 8, 'Beginnt beim Gerät; Reihenfolge Kunde, Gerät, Annahme, Leistungen, Bestand, Arbeiten, Material, Rückgabe, Unterschrift %s' % z)
    z = await g.js("()=>{go('einsatz',{eid:E().id,section:'auftrag'});return [...document.querySelectorAll('#content input[data-k]')].map(i=>i.placeholder).filter(x=>/Nina Probe/.test(x)).length}"); soll(z == 1, 'Techniker: der eigene Name steht als Vorschlag da %s' % z)
    F = await g.js("async f=>{var o=[],K=eval(f);for(var s of visibleSections(E())){go('einsatz',{eid:E().id,section:s.id});await new Promise(r=>setTimeout(r,60));document.querySelectorAll('#content details:not([open])').forEach(d=>d.open=true);o=o.concat(K().map(x=>s.id+': '+x))}return o}", KAPUTT); soll(not F, 'In keinem Schritt steht etwas Kaputtes %s' % F[:4])
async def codes245(neu):
    'Codes sichern (2.45): Auf Wunsch per E-Mail als verschlossene Datei; sie geht nur mit dem eigenen Passwort auf, in der E-Mail und in der Datei steht kein Code offen, die App merkt sich das Passwort nicht'
    g = await neu(); await g.firma_gruenden(); pg = g.pg; await g.js("()=>{var s=settings();s.mail='info@beispiel.example';saveSettings(s);CD={inh:null,bil:null,dep:false,neu:cdErzeugen()};cdSchritt2()}"); await pg.wait_for_timeout(300); await g.js(DRUECK, '[data-act="cdf-auf"]'); await pg.wait_for_timeout(250)
    ok = "()=>document.querySelector('[data-act=\"cdf-ok\"]').click()"; err = "()=>document.getElementById('cdfErr').textContent.trim()"; F = []; pw = 'Blaue Berge 2027 ünd Tee'
    for feld, wert in (('#cdfPw', 'kurz'), ('#cdfAn', 'nichts')):
        await pg.fill('#cdfPw', 'Demo-Pass1!-xx'); await pg.fill('#cdfAn', 'chef@beispiel.example'); await pg.fill(feld, wert); await g.js(ok); await pg.wait_for_timeout(150); F.append(await g.js(err))
    await pg.fill('#cdfAn', 'chef@beispiel.example'); await g.js("()=>{document.getElementById('cdfPw').value='xx'+cdGrp(CD.neu.gs)}"); await g.js(ok); await pg.wait_for_timeout(200); F.append(await g.js(err)); soll(all(F) and len(set(F)) == 3, 'Zu kurzes Passwort, falsche Adresse und ein Code als Passwort: klare Meldung %s' % F)
    await pg.fill('#cdfPw', pw); await g.js(ok); await g.warte("!!document.getElementById('kmTo')", 30); await pg.wait_for_timeout(300)
    z = await g.js(r"""async pw=>{var C=[CD.neu.gs,CD.neu.wk,CD.neu.lc,CD.neu.sl,CD.neu.sd].filter(Boolean),o={n:C.length,an:document.getElementById('kmTo').value},t=['kmTo','kmSubj','kmBody'].map(i=>document.getElementById(i).value).join(' ')+document.getElementById('kmAnh').innerText,f=KM.dateien[0],u=new Uint8Array(await f.arrayBuffer()),r='';for(var i=0;i<u.length;i+=8192)r+=String.fromCharCode.apply(null,u.subarray(i,i+8192));
      function drin(x){return C.some(c=>x.indexOf(c)>=0||x.indexOf(cdGrp(c))>=0)}o.mail=drin(t)||t.indexOf(pw)>=0;o.datei=drin(r)||!/\/Encrypt/.test(r);var lib=await PDFV.load();async function lies(p){try{var d=await lib.getDocument({data:u.slice(),password:p}).promise,x='';for(var i=1;i<=d.numPages;i++)x+=(await(await d.getPage(i)).getTextContent()).items.map(q=>q.str).join(' ');return x}catch(e){return 'zu: '+e.name}}
      o.ohne=await lies('');o.falsch=await lies('Blaue Berge 2027');var x=(await lies(pw)).replace(/\s+/g,' ');o.mit=[cdGrp(CD.neu.gs),cdGrp(CD.neu.wk)].every(c=>x.replace(/ /g,'').indexOf(c.replace(/ /g,''))>=0);o.rest=JSON.stringify(localStorage).indexOf(pw)>=0||JSON.stringify(settings()).indexOf(pw)>=0;return o}""", pw)
    soll(z['an'] == 'chef@beispiel.example' and z['n'] >= 2 and not z['mail'] and not z['datei'], 'In der E-Mail und in der rohen Datei steht kein Code und kein Passwort %s' % z['n']); soll(z['ohne'].startswith('zu: Password') and z['falsch'].startswith('zu: Password') and z['mit'] and not z['rest'], 'Ohne oder mit falschem Passwort bleibt sie zu, mit dem richtigen stehen die Codes darin; das Passwort wird nirgends gespeichert %s' % [z['ohne'], z['falsch'], z['mit'], z['rest']])
async def rueckfrage245(neu):
    '«Vorgabe zurückholen» (2.45): überall zuerst die Frage «Bist du sicher?»; «Nein» ändert nichts und lässt das Fenster dahinter offen, «Ja» holt die Vorgabe zurück'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245); pg = g.pg
    await g.js("()=>{window.__n=0;document.body.insertAdjacentHTML('beforeend','<div id=\"prf\"></div>');SICHER.T.forEach((t,i)=>{var b=document.createElement('button');if(t[0][0]==='#')b.id=t[0].slice(1);else b.dataset.act=t[0].match(/\"([^\"]+)\"/)[1];if(b.dataset.act==='vl-reset'){b.dataset.typ='arbeiten';vorlagenSave('arbeiten',['Eigener Text'])}b.dataset.prf=i;b.textContent='x';b.addEventListener('click',()=>{window.__n++});document.getElementById('prf').appendChild(b)})}"); F = []
    for i in range(await g.js("()=>SICHER.T.length")):
        await g.js("i=>{window.__n=0;document.querySelector('[data-prf=\"'+i+'\"]').click()}", i); await pg.wait_for_timeout(60); a = [await g.js("()=>__lage()"), await g.js("()=>__n")]; await g.js("()=>{var b=document.querySelector('#scrim .foot [data-act=\"dlg-close\"]');if(b)b.click()}"); await pg.wait_for_timeout(60); a += [await g.js("()=>__lage()"), await g.js("()=>__n")]
        if a != ['Bist du sicher?', 0, '', 0]: F.append([i, a])
    v = await g.js("()=>vorlagen('arbeiten').join()"); soll(not F and v == 'Eigener Text', 'Jeder dieser Knöpfe fragt zuerst; «Nein» ändert nichts %s %s' % (F[:3], v)); await g.js("()=>document.getElementById('prf').remove()")
    # echt: Nummernmuster zurücksetzen, und ein Fenster dahinter bleibt offen
    await g.js("()=>{openDialog('<h2>Dahinter</h2><input id=\"dah\" value=\"halb getippt\"><button id=\"txmReset\">x</button>');document.getElementById('txmReset').addEventListener('click',()=>{window.__n=7})}"); await pg.wait_for_timeout(80); await g.js("()=>{window.__n=0;document.getElementById('txmReset').click()}"); await pg.wait_for_timeout(100); a = [await g.js("()=>__lage()")]; await g.js("()=>document.querySelector('#scrim .foot [data-act=\"dlg-close\"]').click()"); await pg.wait_for_timeout(100); a += [await g.js("()=>__lage()"), await g.js("()=>(document.getElementById('dah')||{}).value||''"), await g.js("()=>__n")]
    await g.js("()=>document.getElementById('txmReset').click()"); await pg.wait_for_timeout(100); await g.js("()=>document.getElementById('sfJa').click()"); await pg.wait_for_timeout(100); a.append(await g.js("()=>__n")); soll(a == ['Bist du sicher?', 'Dahinter', 'halb getippt', 0, 7], 'Liegt ein Fenster dahinter, bleibt es mit allem Getippten offen; «Ja» führt es aus %s' % a)
async def rechseite245(neu):
    'Seite «Rechnung» (2.45): oben Total und der nächste Schritt, in jedem Zustand richtig; Positionen als Zeilen, Nachträge gleich dort; fehlen noch Kosten, fragt die App vor dem Versand'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['heizung']}); pg = g.pg
    L = [('Entwurf', 'a=>{}'), ('verschickt', "a=>{a.rechnung.versandt=1;a.rechnung.versandAt=Date.now();a.rechnung.status='versandt'}"), ('bezahlt', "a=>{a.rechnung.versandt=1;a.rechnung.versandAt=Date.now();a.rechnung.bezahltAt=Date.now();a.rechnung.bezahltAm=todayISO();a.rechnung.bezahltMit='twint'}"), ('überfällig', "a=>{var t=Date.now()-60*864e5;a.rechnung.datum=isoOf(t);a.rechnung.versandt=1;a.rechnung.versandAt=t}"), ('gemahnt', "a=>{var t=Date.now()-60*864e5;a.rechnung.datum=isoOf(t);a.rechnung.versandt=1;a.rechnung.versandAt=t;a.rechnung.mahnstufe=1;a.rechnung.mahnAt=Date.now()-864e5}"), ('Garantie', "a=>{abrSet(a,{art:'garantie',kaufdatum:'2026-05-02'})}"), ('Kulanz', "a=>{abrSet(a,{art:'kulanz',grund:'knapp vorbei',von:'Nina Probe'})}"), ('offener Servicegang', "a=>{var e=einsaetzeOf(a)[0];e.status='laufend';touch(e)}")]; F = {}; T = {}
    for i, (n, f) in enumerate(L):
        T[n] = await g.js("([nr,f,k])=>{var x=__sg(nr,(a,e)=>{e.status='erledigt';e.erledigtAt=Date.now()}),a=x[0];ensureRechnung(a);eval('('+f+')')(a);touch(a);S.stack=[];go('auftrag',{id:a.id,asec:'rech'});return ''}", ['100%d' % i, f, '']); await pg.wait_for_timeout(300)
        z = await g.js("k=>{document.querySelectorAll('#app details:not([open])').forEach(d=>d.open=true);var t=document.querySelector('#app').innerText.replace(/\\s+/g,' '),c=document.querySelector('.rkkopf');return [eval(k)(),!!c,c?c.innerText.replace(/\\s+/g,' '):t.slice(0,200),document.documentElement.scrollWidth<=innerWidth+1]}", KAPUTT); T[n] = z[2][:90]
        if z[0] or not z[1] or not z[3]: F[n] = z
    soll(not F, 'Acht Zustände der Seite: oben immer der Kopf mit dem Stand, nichts Kaputtes, nichts ragt hinaus %s' % F); soll('350' in T['Entwurf'] and 'Bezahlt' in T['bezahlt'] and len(set(T.values())) >= 6, 'Der Kopf sagt jedes Mal etwas anderes %s' % T)
    # Nachtrag direkt auf der Rechnung
    await g.js("()=>{var a=recs('auftrag').filter(x=>x.nr==='1000')[0];window.__a=a.id;S.stack=[];go('auftrag',{id:a.id,asec:'rech'})}"); await pg.wait_for_timeout(300); v = await g.js("()=>totals(rec(__a).rechnung).total"); await g.js(DRUECK, '#app [data-act="nt-suche"][data-v="kat"]'); await pg.wait_for_timeout(300); await pg.fill('#scrim input[type=search],#scrim #katq,#scrim input', 'Pumpe X'); await pg.wait_for_timeout(300); await g.js("()=>{var b=[...document.querySelectorAll('#scrim #katres [data-act]')].filter(x=>/Pumpe X/.test(x.innerText))[0];b.click()}"); await pg.wait_for_timeout(400); await g.js("()=>{var b=document.querySelector('#scrim [data-act=\"nt-ok\"]');if(b)b.click()}"); await pg.wait_for_timeout(400)
    z = await g.js("()=>{var a=rec(__a);return [Math.round(totals(a.rechnung).total*100)/100,ntListe(a).map(x=>x.text+'|'+x.menge+'|'+(+x.preis))]}"); soll(abs(z[0] - v - 80) < .01 and z[1] == ['Pumpe X|1|80'], 'Position nachtragen: aus dem Katalog mit einem Tippen, das Total stimmt %s → %s' % (v, z))
    # Frage vor dem Versand
    await g.js("()=>{var x=__sg('2000',(a,e)=>{e.kosten={alle:false,notiz:'Ersatzteil fehlt'};e.status='erledigt';e.erledigtAt=Date.now()});ensureRechnung(x[0]);touch(x[0]);window.__a=x[0].id;S.stack=[];go('auftrag',{id:__a,asec:'rech'})}"); await pg.wait_for_timeout(400); R = []
    for knopf in ('kl-neu', 'abr-nein', 'kl-ok'):
        await g.js(DRUECK, '#app [data-act="r-mail"]'); await pg.wait_for_timeout(350); a = await g.js("()=>__lage()"); await g.js(DRUECK, '#scrim [data-act="%s"]' % knopf); await pg.wait_for_timeout(500); R.append([a, await g.js("()=>einsaetzeOf(rec(__a))[0].kosten.alle")]); await g.js("()=>closeDialog()"); await g.js("()=>{S.stack=[];go('auftrag',{id:__a,asec:'rech'})}"); await pg.wait_for_timeout(250)
    await g.js(DRUECK, '#app [data-act="r-mail"]'); await pg.wait_for_timeout(600); a = await g.js("()=>__lage()"); soll([x[0] for x in R] == ['Noch nicht alle Kosten erfasst'] * 3 and R[2][1] is True and a != 'Noch nicht alle Kosten erfasst', 'Fehlen noch Kosten, fragt die App vor dem Versand: nachtragen, trotzdem senden oder «Jetzt ist alles erfasst»; danach fragt sie nicht mehr %s %s' % (R, a))
WORTBRUCH = r"""()=>{/* 1. Ist ein Wort mitten drin getrennt? 2. Steht der Wert doppelt im Titel eines offenen Kastens? 3. Steht ein Wert auf mehr als zwei Zeilen? 4. Etwas Kaputtes oder «Browser», «entfällt», «SMS» und «Firmware nachher» im Text */
 var o=[],W=document.createTreeWalker(document.querySelector('#scrim .dialog')||document.body,NodeFilter.SHOW_TEXT),n,z=0,m,R=/[^\s\u00ad\u200b\-–—\/·@.:,;()«»„“_&+]{4,}/g;
 while((n=W.nextNode())){var p=n.parentElement;if(!p||!p.offsetParent||/^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(p.tagName)||p.closest('.protpage,.pv-nav,svg,[aria-hidden="true"]')||p.getBoundingClientRect().width<=2)continue;var t=n.nodeValue;if(!t.trim())continue;z++;
   if(!window.__ohneArg&&/\[object |\bundefined\b|\bNaN\b|@ @/.test(t)||/\bBrowsers?\b|entfällt|\bSMS\b|Firmware nachher/.test(t)&&!p.closest('.notr'))o.push('Text «'+t.trim().slice(0,60)+'»');
   if(/@|:\/\/|www\.|\.(pdf|php|html|csv|xml)\b/.test(t))continue;if(getComputedStyle(p).hyphens==='auto')continue;R.lastIndex=0;
   while((m=R.exec(t))){var r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);var q=[...r.getClientRects()].filter(x=>x.width>1&&x.left<innerWidth),y=[...new Set(q.map(x=>Math.round(x.top)))];if(y.length>1){var g=p.closest('[class]');o.push('Wort «'+m[0].slice(0,30)+'» in '+(g?g.tagName.toLowerCase()+'.'+String(g.className).slice(0,26):p.tagName))}}}
 document.querySelectorAll('details[open]>summary>.ddsum').forEach(s=>{if(s.offsetParent&&s.textContent.trim()&&getComputedStyle(s).visibility!=='hidden'&&!s.closest('[data-allesoffen],.mat')&&s.getBoundingClientRect().width>2)o.push('doppelt «'+s.textContent.trim().slice(0,30)+'»')});
 document.querySelectorAll('summary .ddsum,.ddgrp .ddv,.zl-w').forEach(s=>{if(!s.offsetParent)return;var c=getComputedStyle(s),lh=parseFloat(c.lineHeight)||parseFloat(c.fontSize)*1.4;if(s.getBoundingClientRect().height>lh*(s.matches('.fi-lock .ddsum')?3.3:2.4))o.push('mehrzeilig «'+s.textContent.trim().slice(0,30)+'» '+s.className)});
 return [z,[...new Set(o)]]}"""
FENSTER_ALLE = r"""async kon=>{var K=eval(kon),o={n:0,t:0,F:{}},w=ms=>new Promise(r=>setTimeout(r,ms)),a=recs('auftrag')[0],k=recs('kunde')[0],N=Object.keys(window).filter(k=>{try{return typeof window[k]==='function'&&/(Dialog|Dlg|Oeffnen|Fenster)$/.test(k)&&!/^(open|close|confirm)Dialog/.test(k)}catch(e){return false}}),alt=window.confirm;window.confirm=()=>false;window.__ohneArg=1;   /* hier ohne passende Angaben geöffnet */
      for(var f of N){for(var arg of [[],[null],[a.id],[k.id],[a],[k],[[],'firma']]){try{closeDialog()}catch(e){}S.stack=[];S.view='home';S.tab='dash';S.cur=null;try{S.id=a.id;S.view='auftrag';S.asec='ueb';var r=window[f].apply(null,arg);if(r&&r.catch)r.catch(()=>{})}catch(e){}await w(12);if(!document.querySelector('#scrim'))continue;
          o.n++;document.querySelectorAll('#scrim details:not([open])').forEach(d=>d.open=true);await w(8);var q=K();o.t+=q[0];if(q[1].length)o.F[f]=q[1].slice(0,3);break}}
      try{closeDialog()}catch(e){}window.confirm=alt;window.__ohneArg=0;S.view='home';S.tab='dash';render();return o}"""
VERDECKT = r"""(()=>{return ()=>{var F=[],n=0,d=document.querySelector('#scrim .dialog')||document.querySelector('#scrim');if(!d)return [0,F];[...d.querySelectorAll('input,textarea,select')].filter(e=>e.offsetParent&&!/^(checkbox|radio|file|hidden)$/.test(e.type)).forEach(e=>{e.focus();e.scrollIntoView({block:'nearest'});var r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.height>80?r.top+20:r.top+r.height/2,t=document.elementFromPoint(x,y);n++;if(!t||!(t===e||e.contains(t)||t.contains(e)||(t.closest('label')&&t.closest('label')===e.closest('label'))))F.push((e.id||e.dataset.f||e.placeholder||e.type)+' verdeckt von '+(t?t.tagName+'.'+t.className:'–'))});
  d.scrollTop=0;var f=d.querySelector('.foot');if(f&&f.offsetParent){var b=[...f.children].filter(x=>x.offsetParent).map(x=>x.getBoundingClientRect()),h=d.getBoundingClientRect();if(b.length<3&&b.some(x=>x.bottom>h.bottom+1&&x.top<h.bottom-1))F.push('Knopf angeschnitten')}return [n,F]}})()"""
async def texte245(neu):
    'Texte (2.45): Auf jeder Seite, in jedem Fenster und in jedem Schritt des Servicegangs, vom kleinen Handy bis zum Computer: kein Wort ist mitten drin getrennt, kein Wert steht doppelt, nichts redet vom Browser, nirgends steht etwas Kaputtes'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); pg = g.pg; await pg.add_style_tag(content='.toast,#toast{display:none!important}')
    for b, h in ((360, 740), (412, 900), (820, 900), (1100, 860), (1280, 860)):
        await pg.set_viewport_size({'width': b, 'height': h}); z = await g.js(PASST_SEITEN, [WORTBRUCH, SCHALTER_SEITEN]); soll(z['n'] > 60 and z['t'] > 1500 and not z['F'], '%d breit: %d Seiten mit %d Texten %s' % (b, z['n'], z['t'], z['F']))
    for b, h in ((360, 740), (1100, 860)):
        await pg.set_viewport_size({'width': b, 'height': h}); z = await g.js(FENSTER_ALLE, WORTBRUCH); soll(z['n'] > 90 and not z['F'], '%d breit: %d Fenster mit %d Texten %s' % (b, z['n'], z['t'], z['F']))
    for b, h in ((360, 445), (411, 500), (411, 540)):
        await pg.set_viewport_size({'width': b, 'height': h}); z = await g.js(FENSTER_ALLE, VERDECKT); soll(z['n'] > 90 and z['t'] > 300 and not z['F'], '%d × %d (Tastatur offen): %d Fenster mit %d Feldern; jedes Feld ist beim Tippen zu sehen, kein Knopf ist angeschnitten %s' % (b, h, z['n'], z['t'], z['F']))
    await g.js("()=>{recs('kunde').forEach(k=>{k.email='d@beispiel.example';k.mails=[{id:'m1',a:'rechnung@beispiel.example',w:'Rechnungen'}];touch(k,{meta:true})});var a=recs('auftrag').filter(x=>x.kundeId)[0];['SF','SR','WR','IA'].forEach(t=>{var e=neuerEinsatz(a,t);e.rows=[{zid:'z'+t,mw:'inkl',bezeichnung:'Steuerplatine mit langem Namen für die Übersicht',menge:'1',preis:'240'}];touch(e)})}"); await pg.set_viewport_size({'width': 360, 'height': 740})
    z = await g.js(r"""async kon=>{var K=eval(kon),F={},n=0,w=ms=>new Promise(r=>setTimeout(r,ms));for(var e of recs('einsatz')){for(var s of SCHEMA[e.type].sections){S.stack=[];S.view='home';go('einsatz',{eid:e.id,section:s.id});await w(25);document.querySelectorAll('#app details:not([open])').forEach(d=>d.open=true);await w(10);var q=K();n++;if(q[1].length)F[e.type+'/'+s.id]=q[1].slice(0,3)}}return [n,F]}""", WORTBRUCH); soll(z[0] > 40 and not z[1], 'Servicegang, Werkstatt und Installation: %d Schritte %s' % (z[0], z[1]))
    T = await g.js(r"""()=>{var Q=[...document.scripts].filter(s=>!s.type||/javascript/.test(s.type)).map(s=>s.textContent).join('\n'),o=[],m,re=/(['"`])((?:(?!\1)[^\\\n]|\\.){0,1200}?)\1/g;while(m=re.exec(Q)){var t=m[2];if(!/\bBrowsers?\b/.test(t)||!/ /.test(t)||/[¦@]|\\n|[{;=]/.test(t))continue;o.push(t.replace(/<[^>]+>/g,' ').slice(0,90))}return [...new Set(o)]}"""); soll(not T, 'Auch in seltenen Meldungen steht nichts mehr vom Browser %s' % T[:5])
KNOEPFE = r"""async O=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),N={},z=k=>{N[k]=(N[k]||0)+1},tot=[],ges={},n=0;
  window.open=()=>{z('open');return {closed:false,close(){},focus(){},document:{write(){},close(){}},location:{}}};window.print=()=>z('print');var c=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type==='file'){z('datei');return}return c.apply(this,arguments)};HTMLAnchorElement.prototype.click=()=>z('link');
  document.addEventListener('click',e=>{var l=e.target.closest&&e.target.closest('a[href]');if(l&&!/^#/.test(l.getAttribute('href'))){z('link');e.preventDefault()}},true);try{Object.defineProperty(navigator,'share',{value:()=>{z('teilen');return Promise.resolve()},configurable:true});Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>{z('kopie');return Promise.resolve()},readText:()=>{z('lesen');return Promise.resolve('')},write:()=>{z('kopie');return Promise.resolve()}},configurable:true})}catch(e){}
  var SN=JSON.stringify([...Store.cases]),AUS=/^(nav|back|lock|abmelden|logout|lock-now|reset|firma-neu|invite-save-file)$/,key=x=>[x.dataset.act,x.dataset.v||'',x.dataset.k||'',x.dataset.t||'',x.dataset.f||'',x.innerText.replace(/\s+/g,' ').replace(/[\d.:,]+/g,'#').trim().slice(0,34)].join('|'),
  L=()=>[...document.querySelectorAll('#app [data-act],#scrim [data-act]')].filter(x=>x.offsetParent&&!x.disabled&&!x.closest('[inert]')&&x.id!=='scrim'&&!AUS.test(x.dataset.act)),
  da=x=>x.getAttribute('aria-pressed')==='true'||x.getAttribute('aria-current')||x.getAttribute('aria-checked')==='true'||x.getAttribute('aria-selected')==='true'||x.classList.contains('on'),
  fp=()=>[S.view,S.tab,S.id,S.asec,S.section,S.admSub,S.admDir,S.eid,document.querySelector('#app').innerHTML.replace(/\d+:\d\d(:\d\d)?/g,''),(document.querySelector('#scrim')||{innerHTML:''}).innerHTML,[...document.querySelectorAll('.toast,#toast')].map(x=>x.innerText).join(),JSON.stringify(N),[...document.querySelectorAll('body>:not(script):not(.toast):not(#toast)')].map(x=>x.id+x.className+getComputedStyle(x).display).join(),[...document.querySelectorAll('input,select,textarea')].map(x=>x.value+x.checked).join(),[...document.querySelectorAll('details')].map(d=>d.open?1:0).join(''),[...document.querySelectorAll('.main,.content,#app')].map(x=>Math.round(x.scrollTop)).join(),document.activeElement?document.activeElement.tagName+document.activeElement.id:''].join('\u0001'),
  hin=async s=>{Store.cases.clear();JSON.parse(SN).forEach(([k,v])=>Store.cases.set(k,v));try{closeDialog()}catch(e){}var vp=document.getElementById('vlpick');if(vp)vp.remove();document.querySelectorAll('.toast,#toast').forEach(x=>{x.textContent=''});S.stack=[];s();await w(25)};
  var P=[];O.tabs.forEach(t=>P.push([t,()=>navTo(t)]));O.adm.forEach(a=>P.push(['admin '+a,()=>{S.view='home';S.tab='admin';S.admDir=null;S.admSub=a;render()}]));O.auf.forEach(i=>['ueb','termine','arbeit','vorb','docs','rech','verlauf','vk','kv'].forEach(s=>P.push([rec(i).art+' '+s,()=>go('auftrag',{id:i,asec:s})])));
  O.ein.forEach(i=>SCHEMA[rec(i).type].sections.forEach(q=>P.push([rec(i).type+' '+q.id,()=>go('einsatz',{eid:i,section:q.id})])));P.push(['Kunde',()=>go('kunde',{id:O.kunde})],['Neu erfassen',()=>{navTo('dash');newDialog()}],['Neuer Kunde',()=>{navTo('dash');NF={kind:'kunde-only',nk:{}};nfKunde()}],['Lieferant',()=>{navTo('dash');kontaktDialog(null,null,'lief')}]);
  for(var [name,s] of P.slice(O.von||0,O.bis||999)){await hin(s);for(var k of L().filter(x=>!da(x)).map(key)){if(ges[k])continue;ges[k]=1;await hin(s);var b=L().filter(x=>key(x)===k&&!da(x))[0];if(!b)continue;n++;var v=fp(),ok=false;b.click();for(var t of [10,40,120,300,900,1500]){await w(t);if(fp()!==v){ok=true;break}}if(!ok)tot.push(name+': '+k);if(!Auth.unlocked)return [n,tot.concat('gesperrt nach '+name+': '+k)]}}
  Store.cases.clear();JSON.parse(SN).forEach(([k,v])=>Store.cases.set(k,v));return [n,tot]}"""
async def knoepfe245(neu):
    'Kein Knopf bleibt stumm (2.45): Auf jeder Seite wird jeder Knopf einmal gedrückt; jedes Mal passiert etwas. Kamera: abgelehnt zeigt die App den Weg zu den Einstellungen'
    g = await neu(still=False); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); await g.js(WELT245); pg = g.pg; await pg.set_viewport_size({'width': 412, 'height': 1000})
    O = await g.js("()=>{var x=__sg('00101');ensureRechnung(x[0]);x[0].rechnung.versandt=1;touch(x[0]);var y=__sg('00102');var v=vkCreate(__k),r={vkName:'Kopfhörer',artnr:'',menge:'1',liste:149,rab:0,mw:'inkl'};vkRowCalc(r);v.bestellung.rows.push(r);touch(v);var o=newRec('auftrag',{nr:'00167',kundeId:__k,art:'bestellung',status:'offen',docs:[],bestellung:{status:'offen',rows:[{zid:'b1',text:'Pumpe X',artnr:'P-100',menge:'1',preis:'80',mw:'inkl',st:'offen'}]}}),w=newRec('auftrag',{nr:'00166',kundeId:__k,art:'werkstatt',status:'offen',docs:[]});neuerEinsatz(w,'WR');newRec('kontakt',{firma:'Händler AG',rolle:'Lieferant',plz:'8600',ort:'Dübendorf',email:'h@muster.example'});closeDialog();S.stack=[];navTo('dash');var G={};return {auf:[x[0].id,y[0].id,v.id,o.id,w.id],ein:recs('einsatz').filter(e=>!G[e.type]&&(G[e.type]=1)).map(e=>e.id),kunde:__k,tabs:['dash','kal','alle','kunden','rech','docs','mail','spesen','zeit','katalog','einst','admin','kontakte','mehr']}}"); O['adm'] = ADMIN; await pg.wait_for_timeout(800)
    n, tot = await g.js(KNOEPFE, O); soll(n > 400 and not tot, '%d verschiedene Knöpfe gedrückt, keiner blieb stumm %s' % (n, tot[:12]))
    z = await g.js(r"""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o=[],darf=false,N=capNativ,H=capHat,P=capPlugin,R=capRufen,cb=null,da=()=>!!document.querySelector('#scrim [data-act="cam-einst"]');closeDialog();capNativ=()=>true;capHat=n=>/^(App|Ablage)$/.test(n);capPlugin=()=>({addListener:(e,f)=>{if(e==='resume')cb=f}});capRufen=async(p,m)=>m==='kamera'?{erlaubt:darf}:{};CAMW.reg=0;
      camWacht();o.push(typeof cb);if(cb)cb();await w(900);o.push(da());closeDialog();darf=true;camWacht();if(cb)cb();await w(900);o.push(da());darf=false;if(cb)cb();await w(900);o.push(da());capNativ=N;capHat=H;capPlugin=P;capRufen=R;return o}""")
    soll(z == ['function', True, False, False], 'Kamera am Handy abgelehnt: Danach steht der Weg zu den Einstellungen da, auch auf älteren Handys, auf denen die Seite keinen Fokus meldet; erlaubt oder nicht gefragt: kein Hinweis %s' % z)
def camt(iban, tag, saldo, buch, ccy='CHF'):
    """Ein Kontoauszug der Bank (camt.053). buch: [(Betrag, 'C' Eingang oder 'D' Ausgang, Name, IBAN, Text)]"""
    n = ''
    for i, (b, cd, name, ib, text) in enumerate(buch):
        w = 'Cdtr' if cd == 'D' else 'Dbtr'; kn = '<RltdPties><%s><Nm>%s</Nm></%s>%s</RltdPties>' % (w, name, w, '<%sAcct><Id><IBAN>%s</IBAN></Id></%sAcct>' % (w, ib, w) if ib else '')
        n += '<Ntry><NtryRef>%s-%d-%s</NtryRef><Amt Ccy="%s">%.2f</Amt><CdtDbtInd>%s</CdtDbtInd><Sts>BOOK</Sts><BookgDt><Dt>%s</Dt></BookgDt><NtryDtls><TxDtls>%s<RmtInf><Ustrd>%s</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry>' % (iban[-4:], i, tag, ccy, b, 'DBIT' if cd == 'D' else 'CRDT', tag, kn, text)
    return '<?xml version="1.0" encoding="UTF-8"?><Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.04"><BkToCstmrStmt><Stmt><Id>S1</Id><Acct><Id><IBAN>%s</IBAN></Id></Acct><Bal><Tp><CdOrPrtry><Cd>CLBD</Cd></CdOrPrtry></Tp><Amt Ccy="%s">%.2f</Amt><CdtDbtInd>%s</CdtDbtInd><Dt><Dt>%s</Dt></Dt></Bal>%s</Stmt></BkToCstmrStmt></Document>' % (iban, ccy, abs(saldo), 'DBIT' if saldo < 0 else 'CRDT', tag, n)
WARTWORT = 'Pruefung Schluesselwort 2026'
ZEILEN = "e=>e.z.map(l=>l.k+(bc(l.s)?' S':' H')+((+l.s||0)+(+l.h||0)).toFixed(2)).join(' ')"
NEUE_RE = "([betrag,name])=>{var ku=recs('kunde').filter(k=>k.nachname===(name||'Muster'))[0]||newRec('kunde',{anrede:'Frau',vorname:'Eva',nachname:name||'Muster',strasse:'Testweg',hausnr:'1',plz:'8000',ort:'Zürich'}),a=newRec('auftrag',{kundeId:ku.id,art:'service',status:'offen',nr:'A-'+(10001+recs('auftrag').length),docs:[]});ensureRechnung(a);a.rechnung.positionen=[{text:'Arbeit',menge:1,einheit:'Stk.',preis:betrag,mw:'inkl'}];touch(a,{now:true});reMarkSent(a);return a.id}"
async def kasse246(neu):
    'Kasse (2.46): Was bar bezahlt wird, steht von selbst da, aus dem Laden, von Rechnungen und Belegen; einlegen, entnehmen, zählen mit Unterschied; Buchhaltung und Kassenbuch nennen dieselben Zahlen'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; await g.js("w=>bilSetup(w,w,'')", WARTWORT); ST = "()=>(kasStand().c/100).toFixed(2)"; HIN = "()=>{S.view='home';S.stack=[];S.tab='kasse';render()}"
    async def tipp(sel, warte=250): await g.js(DRUECK, sel); await pg.wait_for_timeout(warte)
    async def bar(aid): await g.js("id=>go('auftrag',{id:id,asec:'rech'})", aid); await pg.wait_for_timeout(250); await tipp('[data-act="r-paid"]'); await tipp('[data-act="bz-ok"][data-v="bar"]', 350)
    # Eröffnen: Was vorher schon bar kam, steckt im gezählten Geld
    a0 = await g.js(NEUE_RE, [80, '']); await bar(a0); await g.js(HIN); await pg.fill('#kasStartC', "1'200.50"); await tipp('[data-act="kas-start"]'); z = [await g.js(ST)]
    a1 = await g.js(NEUE_RE, [200, '']); await bar(a1); z.append(await g.js(ST))
    await g.js("()=>{var a=newRec('auftrag',{kundeId:null,art:'verkauf',status:'offen',nr:vkNr(),docs:[],bestellung:{rows:[{vkName:'Kabel',menge:'1',liste:49.9,rab:0,mw:'inkl'}]},verkauf:{zahlArt:['bar'],zahlungen:[],links:[]}});a.bestellung.rows.forEach(vkRowCalc);touch(a,{now:true});vkSyncRe(a);go('auftrag',{id:a.id,asec:'vk'})}"); await pg.wait_for_timeout(300); await tipp('[data-act="vk-pay"]', 400); z.append(await g.js(ST))
    await g.js("()=>{newRec('zettel',{bez:'kasse',betrag:12.5,datum:todayISO(),name:'Papeterie',cur:CUR()});newRec('zettel',{bez:'karte',betrag:99,datum:todayISO(),name:'Hotel',cur:CUR()})}"); z.append(await g.js(ST))
    soll(z == ['1200.50', '1400.50', '1450.40', '1437.90'], 'Eröffnen mit gezähltem Geld; Rechnung, Verkauf und Beleg «Bar aus der Kasse» kommen von selbst dazu: %s' % z)
    await g.js(HIN); await tipp('[data-act="kas-hin"][data-v="einlage"]'); await pg.fill('#kasBetrag', '300'); await tipp('[data-act="kas-ok"]')
    await tipp('[data-act="kas-hin"][data-v="entnahme"]'); await g.js("()=>document.querySelector('[data-act=\"kas-q\"][data-v=\"privat\"]').click()"); await pg.fill('#kasBetrag', '37.9'); await tipp('[data-act="kas-ok"]')
    await tipp('[data-act="kas-hin"][data-v="ausgabe"]'); await pg.fill('#kasBetrag', '10'); await tipp('[data-act="kas-ok"]'); f = await g.js("()=>document.querySelector('#kasErr').textContent"); await pg.fill('#kasText', 'Porto'); await tipp('[data-act="kas-ok"]')
    await g.js("()=>kbDialog(todayISO())"); t = await g.text(); await g.js("()=>closeDialog()"); z = [await g.js(ST), f, '1’690.00' in t or "1'690.00" in t, 'Bank' in t and 'Privat' in t and 'Porto' in t]; soll(z == ['1690.00', 'Bitte kurz eintragen, wofür.', True, True], 'Einlegen, entnehmen und etwas bar bezahlen: Bestand und Liste stimmen: %s' % z)
    # Zählen: ein Betrag, der Unterschied steht sofort da
    await tipp('[data-act="kas-tag"]'); n = await g.js("()=>document.querySelectorAll('#scrim input').length"); await pg.fill('#kasIst', "1'685.50"); await pg.wait_for_timeout(150)
    z = [n, await g.js("()=>document.querySelector('#kasDiff').innerText.replace(/\\s+/g,' ').trim()")]; await pg.fill('#kasNotiz', 'Wechselgeld'); await tipp('[data-act="kas-tag-ok"]')
    z += [await g.js(ST), await g.js("()=>{var s=kasStand();return [s.offen.length,s.letzte.diff,s.letzte.soll]}")]; soll(z[0] == 2 and 'Es fehlen CHF 4.50' in z[1] and z[2:] == ['1685.50', [0, -450, 169000]], 'Gezählt: ein Betrag und eine Bemerkung; «Es fehlen CHF 4.50», danach gilt das gezählte Geld: %s' % z)
    # nach dem Abschluss geändert
    await g.js("id=>{var a=rec(id);delete a.rechnung.bezahltAt;delete a.rechnung.bezahltAm;delete a.rechnung.bezahltMit;touch(a,{now:true})}", a1); await g.js(HIN); t = await g.text(); z = [await g.js(ST), 'Nach dem letzten Zählen geändert' in t and 'Zahlung entfernt' in t]; await bar(a1); z.append(await g.js(ST)); soll(z == ['1485.50', True, '1685.50'], 'Eine Zahlung verschwindet nach dem Abschluss: Der Bestand zieht nach und es steht da; kommt sie wieder, stimmt es wieder: %s' % z)
    z = await g.js("()=>{var b=recs('zettel').filter(x=>x.bez==='kasse')[0],o=[];b.betrag=20;touch(b,{now:true});S.view='home';S.stack=[];S.tab='kasse';render();o.push(/Betrag geändert/.test(document.querySelector('#app').innerText),(kasStand().c/100).toFixed(2));b.betrag=12.5;touch(b,{now:true});render();o.push(/Nach dem letzten Zählen geändert/.test(document.querySelector('#app').innerText),(kasStand().c/100).toFixed(2));return o}"); soll(z == [True, '1678.00', False, '1685.50'], 'Nach dem Zählen ein Betrag geändert: Es steht da, und der Bestand stimmt: %s' % z)
    # Buchhaltung: dieselben Zahlen, jedes nur einmal; ein gebuchter Beleg bleibt in der Kasse
    await g.js("()=>{var D=bbLeer(),z=recs('zettel').filter(x=>x.bez==='kasse')[0];D.name=z.name;D.datum=z.datum;D.bez='kasse';D.zettel=z.id;D.L=[{b:12.5,mw:8.1,k:'6500'}];buBelegOeffnen(D)}"); await pg.wait_for_timeout(300); await tipp('[data-act="bb-ok"]', 500)
    v = await g.js("()=>buVorschlaege().filter(e=>/^(ka|za):/.test(e.k)).map(e=>e.t.split(' · ')[0]+': '+(%s)(e))" % ZEILEN); z = [await g.js(ST), any(x == 'Geld eingelegt: 1000 S300.00 1020 H300.00' for x in v), any(x == 'Geld entnommen: 1000 H37.90 2260 S37.90' for x in v), any(x == 'Bar bezahlt: 1000 H10.00 6510 S10.00' for x in v), any(x == 'Kassendifferenz: 6700 S4.50 1000 H4.50' for x in v), sum('1000' in x for x in v)]
    soll(z == ['1685.50', True, True, True, True, 7], 'Buchhaltung: Einlage, Entnahme, Porto und Differenz werden vorgeschlagen; der gebuchte Beleg zählt in der Kasse genau einmal: %s %s' % (z, v))
    z = await g.js("async()=>{var n=buVorschlaege().filter(buAn);n.forEach(buBuche);var s=buSaldo('1000',todayISO())/100,b=buAktiv().filter(x=>/Papeterie/.test(x.text))[0];bilStornoErzeugen(b,todayISO(),'Test');await new Promise(r=>setTimeout(r,120));return [s,(kasStand().c/100).toFixed(2),buVorschlaege().length]}"); soll(abs(z[0] - (1685.5 - 1200.5 + 80)) < .005 and z[1:] == ['1698.00', 0], 'Alles gebucht: Konto 1000 = Kasse ohne das Geld der Eröffnung; wird der Beleg storniert, kommt das Geld zurück: %s' % z)
    z = await g.js("()=>{S.view='home';S.stack=[];S.tab='kasse';render();var x=document.querySelector('#homeBody').textContent;return [/anderen Kasse|andere Kasse/.test(x),[typeof kasFremdIst,typeof kasTabelle,typeof kasBuchDialog].join(),/Kassenbuch speichern/.test(x)]}"); soll(z == [False, 'undefined,undefined,undefined', False], 'Es gibt nur eine Kasse, keine zweite zum Eintragen %s' % z)
    # Kassenbuch: Anfang + Eingang − Ausgang = Bestand
    b = await g.js("()=>{var m=curMonat(),o=kasBuch(m+'-01',isoMonate(m+'-01',0,31));return [o.start,o.ein,o.aus,o.ende,kasStand().c,o.L.every((e,i)=>e.stand===(i?o.L[i-1].stand:o.start)+e.c)]}"); await g.js(HIN)
    soll(b[0] + b[1] - b[2] == b[3] == b[4] and b[5], 'Anfang, Eingang, Ausgang und Bestand gehen auf: %s' % b)
    # Rechte: Laden und Büro ja, Service und Lernende nein; nur der Admin nimmt einen Abschluss zurück
    R = await g.js("()=>{var o=[];[['mitarbeiter','laden'],['mitarbeiter','buero'],['mitarbeiter','service'],['lehrling','laden']].forEach(x=>{var u=newRec('benutzer',{name:'T',kz:'TT',role:x[0],bereiche:[x[1]]}),alt=Auth.user;Auth.user=Object.assign({},u);try{o.push([kasDarf(),navList().some(n=>n[0]==='kasse'),navList().some(n=>n[0]==='geld')].join())}finally{Auth.user=alt;delRec(u)}});return o}"); await g.js("()=>{S.view='home';S.tab='kasse';render();kasAbDialog(kasStand().letzte)}"); await pg.wait_for_timeout(200); await tipp('[data-act="kas-ab-weg"]'); await pg.click('#scrim .btn.primary, #scrim .btn.danger'); await pg.wait_for_timeout(300)
    z = await g.js("()=>{var s=kasStand();return [s.letzte.art,(s.c/100).toFixed(2)]}"); soll(R == ['true,true,false', 'true,true,false', 'false,false,false', 'false,false,false'] and z == ['start', '1702.50'], 'Kasse für Laden und Büro, nicht für Service und Lernende; der Admin nimmt den letzten Abschluss zurück: %s %s' % (R, z))
    # «Wie wurde bezahlt?» auch bei Teilrechnung, Vorauszahlung und alten offenen Rechnungen
    a = await g.js(NEUE_RE, [1000, '']); await g.js("id=>{var a=rec(id);a.teilrechnungen=[{id:'t1',betrag:300,datum:todayISO(),at:Date.now()}];touch(a,{now:true});go('auftrag',{id:id,asec:'rech'})}", a); await pg.wait_for_timeout(300); await tipp('[data-act="teil-paid"]'); await tipp('[data-act="gm-ok"][data-v="bar"]', 350); z = [await g.js(ST)]
    a = await g.js(NEUE_RE, [400, '']); await g.js("id=>{var a=rec(id);vzSetPct(a,50);go('auftrag',{id:id});vzZahlDialog(a)}", a); await pg.wait_for_timeout(250); await pg.fill('#vzChf', '150'); await pg.select_option('#vzMit', 'bar'); await tipp('[data-act="vz-zok"]', 350); z.append(await g.js(ST))
    await g.js("()=>{var r=newRec('altop',{nr:'ALT-7',kunde:'Muster AG',offen:80,datum:'2026-11-02',zahlungen:[]});umOpBezahlt(r.id)}"); await pg.wait_for_timeout(200); await pg.select_option('#umOpM', 'bar'); await tipp('[data-act="um-op-bez-ok"]', 350); z.append(await g.js(ST)); soll(z == ['2002.50', '2152.50', '2232.50'], 'Teilrechnung, Vorauszahlung und alte offene Rechnung bar bezahlt: alles in der Kasse: %s' % z)
    z = await g.js("()=>{var s=settings();s.waehrung='EUR';saveSettings(s);lsSet('davidsapp.waehrung','EUR');CURC.v=null;S.view='home';S.stack=[];S.tab='kasse';render();return [!!kasStand().neu,document.querySelector('#kasStart h2').textContent]}"); soll(z == [True, 'Kasse in der neuen Währung eröffnen'], 'Rechnet die Firma neu in einer anderen Währung, wird die Kasse neu eröffnet: %s' % z)
async def geld246(neu):
    'Mehrere Bankkonten und die Seite «Geld» (2.46): Wer ein Konto hat, sieht nichts davon; die App wählt das Konto nach dem Zweck; Kontoauszüge von zwei Konten, eine Umbuchung nur einmal; der Unterschied zur Bank steht sofort da; nur der Admin kann die Stände lesen'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; A, B = 'CH9300762011623852957', 'CH5604835012345678009'; h = await g.js("()=>todayISO()"); P = "x=>x==null?null:(x/100).toFixed(2)"
    async def tipp(sel, warte=250): await g.js(DRUECK, sel); await pg.wait_for_timeout(warte)
    await g.js("i=>{var s=settings();s.iban=i;saveSettings(s)}", A); await g.js("w=>bilSetup(w,w,'')", WARTWORT); z = [await g.js("()=>[gdMehr(),gdKonten().length,navList().some(x=>x[0]==='geld'),buKonten(bilKMap()).bankL]")]; await g.js("()=>{admSeite('fa','firma')}"); await pg.wait_for_timeout(300); t = await g.js("()=>document.querySelector('#fiBank').textContent"); soll(z == [[False, 1, False, '1020']] and 'Bankkonto hinzufügen' in t, 'Ein Konto: keine neue Seite, nur eine Zeile bei den Firmenangaben: %s' % z)
    await tipp('[data-act="gd-neu"]'); await pg.fill('#gdN', 'Lohnkonto'); await pg.fill('#gdI', 'CH56 0483 5012 3456 7800 1'); await pg.check('[data-gdz="lohn"]'); await tipp('[data-act="gd-form-ok"]'); f = await g.js("()=>document.querySelector('#kasErr').textContent"); await pg.fill('#gdI', 'CH56 0483 5012 3456 7800 9'); await tipp('[data-act="gd-form-ok"]', 400)
    z = await g.js("()=>[gdKonten().map(k=>[k.n,k.iban,k.z.join('+'),k.cur].join(' ')),settings().iban,navList().some(x=>x[0]==='geld'),(function(o){return [o.bank,o.bankL,o.bankP,o.bankS].join()})(buKonten(bilKMap())),bilKMap()['1021'].name]"); soll(f == 'Die IBAN stimmt nicht. Bitte prüfen oder leer lassen.' and z == [['Geschäftskonto %s ein+lief+steuer CHF' % A, 'Lohnkonto %s lohn CHF' % B], A, True, '1020,1020,1021,1020', 'Bank · Lohnkonto'], 'Zweites Konto für Löhne: falsche IBAN abgelehnt, jeder Zweck genau einmal, eigene Kontonummer in der Buchhaltung: %s' % z)
    # Stand von Hand, was danach kommt, zählt dazu
    await g.js("()=>{S.view='home';S.stack=[];S.tab='geld';render()}"); await pg.wait_for_timeout(400); await g.js("id=>{gdStandDialog(id)}", 'k1'); await pg.fill('#gdC', '10000'); await g.js("()=>{document.querySelector('#gdD').value=ktrIsoPlus(todayISO(),-3)}"); await tipp('[data-act="gd-stand-ok"]'); await g.js("()=>closeDialog()"); S1 = "()=>['k1',gdKonten()[1].id,'karte'].map(i=>(%s)((gdStand(i)||{}).c))" % P
    a1 = await g.js(NEUE_RE, [500, '']); await g.js("id=>{go('auftrag',{id:id,asec:'rech'})}", a1); await pg.wait_for_timeout(250); await tipp('[data-act="r-paid"]'); await tipp('[data-act="bz-ok"][data-v="bank"]', 350); await g.js("()=>{var h=todayISO();newRec('zettel',{bez:'bank',betrag:120.5,datum:h,name:'Papeterie',cur:CUR()});newRec('ausgabe',{t:'Miete',kat:'Miete',betrag:800,tag:h,rh:'',bez:{[h]:h}});newRec('spese',{betrag:33,datum:h,kategorie:'x'})}"); z = [await g.js(S1)]
    await g.js("()=>{gdUmDialog('k1')}"); await pg.wait_for_timeout(200); await pg.fill('#gdC', '1500'); await tipp('[data-act="gd-um-ok"]'); z.append(await g.js(S1)); await g.js("()=>gdStandNeu(gdKonten()[1].id,ktrIsoPlus(todayISO(),-3),200000,'hand')"); z.append(await g.js(S1)); soll(z == [['9579.50', None, None], ['8079.50', None, None], ['8079.50', '3500.00', None]], 'Stand der Bank plus Kundenzahlung, Beleg, Ausgabe und Umbuchung, auf dem richtigen Konto: %s' % z)
    z = await g.js("()=>{var m=isoMonate(todayISO().slice(0,8)+'01',-2,1).slice(0,7);newRec('spese',{monat:m,betrag:33,datum:m+'-05',kategorie:'x'});gdStandNeu('k1',ktrIsoPlus(todayISO(),-90),100,'hand');return gdKoBew().filter(b=>/^lo:sp-/.test(b.k)).map(b=>[gdName(b.ko),b.c])}"); soll(z == [['Lohnkonto', -3300]], 'Löhne und Spesen gehen vom Lohnkonto weg: %s' % z)
    z = await g.js("()=>{var x=gdStandNeu('k1',todayISO(),gdStand('k1').c-1250,'hand');return [x.erw,x.diff,gdStand('k1').c,agKonto().c]}"); await g.js("()=>{S.view='home';S.tab='geld';render();gdKontoDialog('k1')}"); await pg.wait_for_timeout(250); t = await g.text(); soll(z == [807950, -1250, 806700, 806700 + 350000] and 'Unterschied an diesem Tag' in t and '− 12.50' in t, 'Der Unterschied zur Bank steht sofort da; «Was kommt» rechnet mit allen Konten: %s' % z)
    # Kontoauszüge: Kundenzahlung, Umbuchung auf beiden Auszügen, Auszahlung der Karte, Einzahlung aus der Kasse, Gebühr
    k = await neu(); await k.firma_gruenden(); await k.js(FIRMA_DA); pg = k.pg; await k.js("w=>bilSetup(w,w,'')", WARTWORT)
    await k.js("([a,b])=>{var s=settings();s.iban=a;s.geld={k:[{id:'k1',n:'Geschäftskonto',iban:a,z:['ein','lief','steuer'],cur:'CHF'},{id:'k2',n:'Lohnkonto',iban:b,z:['lohn'],lk:'1021',cur:'CHF'}]};saveSettings(s);S.view='home';S.tab='kasse';render();document.getElementById('kasStartC').value='500';kasStart();kasNeu({art:'entnahme',betrag:300,q:'bank',ko:'k1'});gdNeu({art:'um',von:'karte',nach:'k1',c:10000,geb:150,d:todayISO(),cur:'CHF'});S.tab='geld';render()}", [A, B]); aid = await k.js(NEUE_RE, [540.5, 'Meier']); nr = await k.js("id=>reNrMitKennung(rec(id).rechnung)", aid)
    fa = camt(A, h, 9999.9, [(540.5, 'C', 'Eva Meier', '', 'Rechnung ' + nr), (2000, 'D', 'Muster Service GmbH', B, 'Uebertrag'), (300, 'C', 'Einzahlung', '', 'Bargeld'), (98.5, 'C', 'TWINT AG', '', 'Auszahlung'), (12.5, 'D', 'Bank', '', 'Gebuehr Kontofuehrung')]); fb = camt(B, h, 2000, [(2000, 'C', 'Muster Service GmbH', A, 'Uebertrag')]); z = []
    async def lies(t): await k.js("()=>{S.view='home';S.tab='geld';render()}"); await k.js("t=>gdDateiLesen(new File([t],'auszug.xml',{type:'text/xml'}))", t); await pg.wait_for_timeout(700); return await k.js("()=>[(%s)((gdStand('k1')||{}).c),(%s)((gdStand('k2')||{}).c),buVorschlaege().map(e=>(%s)(e)).sort()]" % (P, P, ZEILEN))
    for f in (fa, fb, fa): z.append(await lies(f))
    V = ['1000 H300.00 1020 S300.00', '1020 S540.50 1100 H540.50', '1020 S98.50 6940 S1.50 1045 H100.00', '1021 S2000.00 1020 H2000.00', '1100 S540.50 3200 H500.00 2200 H40.50', '6940 S12.50 1020 H12.50']; soll([x[0] for x in z] == ['9999.90'] * 3 and [x[1] for x in z] == [None, '2000.00', '2000.00'] and z[1][2] == z[2][2] == sorted(V), 'Zwei Kontoauszüge: Die Umbuchung steht auf beiden und zählt einmal; Auszahlung, Kassengeld und Gebühr erkannt; dieselbe Datei nochmals ändert nichts: %s' % z[2])
    z = await k.js("async()=>{buVorschlaege().forEach(buBuche);await bilFlush();return [buVorschlaege().length,buSaldo('1021',todayISO())/100,buSaldo('1045',todayISO())/100,rec('%s').rechnung.zahlungen[0].ko]}" % aid); z.append((await lies(fb))[2]); soll(z == [0, 2000, -100, 'k1', []], 'Gebucht bleibt gebucht: Der Auszug des zweiten Kontos schlägt nach dem Buchen nichts mehr vor: %s' % z)
    await k.js("t=>gdDateiLesen(new File([t],'x.xml',{type:'text/xml'}))", camt('CH3181239000001245689', h, 77.7, [])); await pg.wait_for_timeout(900); t = await k.text(); await k.js(DRUECK, '[data-act="gd-gehoert"][data-id=""]'); await pg.wait_for_timeout(250); z = ['Von welchem Konto ist die Datei?' in t, (await pg.input_value('#gdI')).replace(' ', '')]; await k.js("()=>closeDialog()"); soll(z == [True, 'CH3181239000001245689'], 'Datei eines fremden Kontos: Die App fragt und legt es auf Wunsch gleich an: %s' % z)
    # verschlüsselt: im Speicher steht kein Betrag, und ohne Admin gibt es die Seite nicht
    z = await k.js("async()=>{await bilFlush();var r=[...Store.cases.values()].filter(x=>x.kind==='geld'&&!x.deleted),s=JSON.stringify(r);BIL_ZU=true;BILK.clear();S.view='home';S.tab='geld';render();var t=document.querySelector('#app').innerText;return [r.length>2,r.every(x=>x.sealed),/999990|stand/.test(s),gdRecs().length,/9.999.90/.test(t),/Öffnen/.test(t)]}"); soll(z == [True, True, False, 0, False, True], 'Stände und Umbuchungen liegen verschlüsselt; gesperrt zeigt die Seite keinen Betrag: %s' % z)
    z = await k.js("()=>{var alt=Auth.user,u=newRec('benutzer',{name:'T',kz:'TT',role:'mitarbeiter',bereiche:['buero']});Auth.user=Object.assign({},u);try{S.tab='geld';render();return [navList().some(x=>x[0]==='geld'),document.querySelector('#app').innerText.indexOf('Nur für den Admin')>=0]}finally{Auth.user=alt;delRec(u)}}"); soll(z == [False, True], 'Mitarbeitende sehen die Seite «Geld» nicht: %s' % z)
    z = await k.js("()=>{var s=settings(),K=[];for(var i=0;i<10;i++)K.push({id:'n'+i,n:'K'+i,iban:'',z:i?[]:['ein'],lk:i?String(1020+i):'',cur:'CHF'});s.geld={k:K};saveSettings(s);S.tab='home';render();closeDialog();gdForm('');return [!!document.querySelector('#gdN'),new Set(gdKonten().map(gdLk)).size]}"); soll(z == [False, 10], 'Höchstens 10 Konten, jedes mit eigener Nummer in der Buchhaltung: %s' % z)
async def kurse246(neu):
    'Tageskurse und Krypto (2.46): Krypto nur mit eigenem Server, unter «Karte»; Währung, Menge, Kurs, Quelle, Tag und Uhrzeit stehen fest; kommt kein Kurs, steht der Grund da; von Hand eingetragen bleibt sichtbar; Liste für die Steuererklärung; Belege in Euro umgerechnet'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; weg = '/sync246.php'; SYNC.pop(weg, None); await g.js("w=>bilSetup(w,w,'')", WARTWORT); bank = []
    async def tipp(sel, warte=250): await g.js(DRUECK, sel); await pg.wait_for_timeout(warte)
    async def frank(r): bank.append(r.request.url.split('/rate/')[1]); await (r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body='{"date":"2026-12-31","base":"EUR","quote":"CHF","rate":0.9412}') if len(bank) < 3 else r.abort())
    await g.ctx.route('https://api.frankfurter.dev/**', frank); KU = "()=>(document.querySelector('#kryK')||document.querySelector('#bbKu')).innerText.replace(/\\s+/g,' ').trim()"
    # ohne Server: Krypto gesperrt mit Grund; Währungen kommen von den Zentralbanken
    a1 = await g.js(NEUE_RE, [540.5, '']); await g.js("id=>go('auftrag',{id:id,asec:'rech'})", a1); await pg.wait_for_timeout(250); await tipp('[data-act="r-paid"]'); z = await g.js("()=>[...document.querySelectorAll('#scrim .zlz')].map(b=>b.querySelector('.zl-t>span').textContent+(b.disabled?' (zu)':''))"); t = await g.text(); await g.js("()=>closeDialog()"); soll(z == ['Bank', 'Karte', 'TWINT', 'Bar'] and 'Krypto' not in t, 'Ohne Server: «Krypto» ist nicht zu sehen: %s' % z)
    z = await g.js("async()=>{var o=[];for(var x of [['EUR','2026-12-30'],['BTC',todayISO()],['EUR','2026-12-30'],['USD','2026-12-30'],['GBP','2026-12-30']])try{var r=await kuHolen(x[0],'CHF',x[1]);o.push(r.k+' '+kuQuelle(r))}catch(e){o.push(e.kuArt)}return o}"); soll(z == ['0.9412 Zentralbanken (frankfurter.dev)', 'server', '0.9412 Zentralbanken (frankfurter.dev)', '0.9412 Zentralbanken (frankfurter.dev)', 'bank'] and bank == ['eur/chf?date=2026-12-30', 'usd/chf?date=2026-12-30', 'gbp/chf?date=2026-12-30'], 'Ohne Server: Euro von den Zentralbanken und nur einmal geholt, Krypto nicht, ohne Internet der Grund: %s %s' % (z, bank))
    # mit Server
    SYNC[weg] = {'P': [], 'T': {}, 'G': {}, 'stoer': 0, 'n': 0, 'kurse': {'BTC-CHF': 80123.45, 'ETH-CHF': 2501.11, 'EUR-CHF': .93918}, 'kursaus': 'netz'}; await g.js("u=>{var s=settings();s.srvUrl=u;s.srvToken='T'.repeat(30);s.srvAuto=false;saveSettings(s);lsSet('davidsapp.krypto','BTC')}", URL.replace('/app.html', weg))
    await tipp('[data-act="r-paid"]'); await tipp('[data-act="kry-re"]', 600); z = [await g.js(KU), await g.js("()=>document.querySelector('#kryOk').disabled")]; SYNC[weg]['kursaus'] = ''; await tipp('#kryK [data-act="ku-neu"]', 600); z += [await g.js(KU), await pg.input_value('#kryMi'), await g.js("()=>document.querySelector('#kryOk').disabled")]
    soll('Der Kurs liess sich nicht holen.' in z[0] and 'Nochmals versuchen' in z[0] and z[1] is True and 'Coinbase' in z[2] and '123.45' in z[2] and z[3:] == ['0.00674584', False], 'Kein Kurs: Der Grund steht da und «Bezahlt» ist gesperrt; «Nochmals versuchen» holt ihn: %s' % z)
    await tipp('[data-act="kry-ok"]', 400); z = await g.js("id=>{var r=rec(id).rechnung,k=r.krypto;return [r.bezahltMit,k.c,k.m,k.k,k.cur,k.wert,k.q,k.tag===todayISO(),Math.abs(Date.now()-k.zeit)<60000,k.hand,reStatusText(r).split(' · ').pop()]}", a1); soll(z == ['krypto', 'BTC', .00674584, 80123.45, 'CHF', 540.5, 'Coinbase', True, True, 0, 'Krypto BTC'], 'Rechnung mit Krypto bezahlt: Währung, Menge, Kurs, Wert, Quelle, Tag und Uhrzeit gespeichert: %s' % z)
    # Verkauf im Laden, Kurs von Hand; danach nicht mehr änderbar
    v = await g.js("()=>{var a=newRec('auftrag',{kundeId:null,art:'verkauf',status:'offen',nr:vkNr(),docs:[],bestellung:{rows:[{vkName:'Kabel',menge:'1',liste:250,rab:0,mw:'inkl'}]},verkauf:{zahlArt:['krypto'],zahlungen:[],links:[]}});a.bestellung.rows.forEach(vkRowCalc);touch(a,{now:true});vkSyncRe(a);go('auftrag',{id:a.id,asec:'vk'});return a.id}"); await pg.wait_for_timeout(300); await tipp('[data-act="vk-pay"]', 500); await pg.select_option('#kryC', 'ETH'); await pg.wait_for_timeout(500); await tipp('#kryK [data-act="ku-hand"]'); await pg.fill('[data-kuh]', '2500'); await pg.wait_for_timeout(150); m = await pg.input_value('#kryMi'); await tipp('[data-act="kry-ok"]', 500)
    z = await g.js("id=>{var a=rec(id),z=a.verkauf.zahlungen[0];return [a.status,z.art,z.chf,z.kry.c,z.kry.m,z.kry.k,z.kry.hand,z.kry.q,!!document.querySelector('[data-vkpay]')]}", v); t = await g.js("()=>document.querySelector('#app').textContent"); soll(m == '0.1' and z == ['abgeschlossen', 'krypto', 250, 'ETH', .1, 2500, 1, '', False] and 'Von Hand eingetragen' in t, 'Verkauf mit Ethereum, Kurs von Hand: bezahlt, abgeschlossen, als «von Hand eingetragen» sichtbar und nicht mehr änderbar: %s' % z)
    # Buchhaltung, Kasse und Seite «Geld»
    z = await g.js("()=>[buVorschlaege().filter(e=>/^za:/.test(e.k)).map(%s),JSON.stringify(kryBestand()),kasOhne(todayISO()).krypto.length,navList().some(x=>x[0]==='geld')]" % ZEILEN); soll(z == [['1065 S540.50 1100 H540.50', '1065 S250.00 1100 H250.00'], '{"BTC":0.00674584,"ETH":0.1}', 2, True], 'Eigenes Konto «Kryptowährungen», Bestand je Währung, in der Kasse unter «Ohne Bargeld bezahlt»: %s' % z)
    await g.js("()=>{S.view='home';S.stack=[];S.tab='geld';render()}"); await g.warte("(document.querySelector('[data-act=\"kry-auf\"]')||{innerText:''}).innerText.indexOf('CHF')>=0", 20); t = await g.js("()=>document.querySelector('[data-act=\"kry-auf\"]').innerText"); SYNC[weg]['kursaus'] = 'netz'; await g.js("()=>{KUH={};render()}"); await pg.wait_for_timeout(700); t2 = await g.js("()=>document.querySelector('[data-act=\"kry-auf\"]').innerText"); SYNC[weg]['kursaus'] = ''; soll('790.61' in t and 'Der Kurs liess sich nicht holen.' in t2 and 'CHF' not in t2, 'Seite «Geld»: Krypto zum Kurs von heute; ohne Kurs kein alter Betrag: %s | %s' % (t.replace('\n', ' '), t2.replace('\n', ' ')))
    # Gewechselt: Der Admin trägt den neuen Bestand ein; auch eine Zahlung lässt sich von Hand ändern, der Auftrag hält es fest
    await g.js("()=>kryStandDialog()"); await pg.select_option('#ksC', 'ETH'); await pg.fill('#ksM', '0,05'); await tipp('[data-act="kry-stand-ok"]', 500); z = [await g.js("()=>JSON.stringify(kryBestand())")]
    await g.js("id=>{closeDialog();kryZahlDialog(id,rec(id).verkauf.zahlungen[0].id)}", v); await pg.fill('#kzM', '0.11'); await pg.wait_for_timeout(120); z.append(await g.js("()=>document.querySelector('#kzW').innerText.replace(/\\s+/g,' ').trim()")); await tipp('[data-act="kry-zahl-ok"]', 500); z += [await g.js("id=>{closeDialog();var a=rec(id),x=a.verkauf.zahlungen[0];return [x.kry.m,x.chf,a.log.some(l=>/0.1 ETH/.test(l.t)&&/0.11 ETH/.test(l.t))]}", v)]
    await g.js("()=>kryAuf()"); await pg.wait_for_timeout(300); z.append(await g.js("()=>{var t=document.querySelector('#scrim .dialog').innerText;closeDialog();return /umtauschen|QR/i.test(t)}")); soll(json.loads(z[0]) == {'BTC': .00674584, 'ETH': .05} and '275.00' in z[1] and z[2] == [.11, 250, True] and z[3] is False, 'Nach dem Wechseln trägt der Admin den Bestand ein; Menge und Kurs einer Zahlung ändert er von Hand, der Betrag der Rechnung bleibt: %s' % z)
    await g.js("()=>kryHilfe()"); await pg.wait_for_timeout(300); z = await g.js("()=>{var D=[...document.querySelectorAll('#scrim .kryh details')];var o=[D.length,D.filter(d=>d.open).length,/Franken/.test(document.querySelector('#scrim').textContent)];closeDialog();return o}"); soll(z == [6, 1, True], '«?» erklärt Krypto einfach, sechs Punkte, einer offen %s' % z)
    # Liste für die Steuererklärung
    await g.js("()=>{kryListeDialog(todayISO().slice(0,4))}"); await pg.wait_for_timeout(800); t = await g.text()
    for x in ('pdf', 'xls'):
        if x == 'xls': await g.js("()=>{kryListeDialog(todayISO().slice(0,4))}"); await pg.wait_for_timeout(800)
        await tipp('[data-act="kry-datei"][data-v="%s"]' % x, 900)
    z = await g.js("()=>{KRY.jahr=todayISO().slice(0,4);var d=kryDaten();return [d.B.length,d.ein,d.B.filter(b=>b.hand).length,kuQuelle(d.B.filter(b=>b.hand)[0])]}"); D = sorted(x for x in g.dateien if x.startswith('Krypto')); soll(z == [2, 81550, 1, 'Von Hand eingetragen'] and 'Bestand am' in t and len(D) == 2 and all(os.path.getsize(g.dateien[x]) > 1500 for x in D), 'Liste für die Steuererklärung mit allen Zahlungen, auch «von Hand eingetragen», als PDF und Excel: %s %s' % (z, D))
    # Beleg in Euro: gleich umgerechnet, der Kurs steht in der Buchung; ohne Kurs bleibt das Feld leer
    await g.js("()=>{var D=bbLeer();D.name='Hotel Muster';D.datum=todayISO();D.cur='EUR';D.art='text';D.L=[{b:119,mw:null},{b:12.5,mw:null}];buBelegOeffnen(D)}"); await pg.wait_for_timeout(700); z = [await g.js("()=>[...document.querySelectorAll('[data-bb=\"b\"]')].map(x=>x.value)"), await g.js(KU)]; await g.js("()=>{document.querySelectorAll('[data-bb=\"k\"]').forEach(x=>{x.value='5820'})}"); await tipp('[data-act="bb-ok"]', 600); z.append(await g.js("()=>buAktiv().filter(r=>/Hotel/.test(r.text)).map(r=>r.text)"))
    soll(z[0] == ['111.76', '11.74'] and 'Bundesamt für Zoll (BAZG)' in z[1] and z[2] == ['Hotel Muster · EUR 131.50 × 0.93918'], 'Beleg in Euro: Beträge in Franken stehen schon da, Kurs und Quelle dabei: %s' % z)
    SYNC[weg]['kursaus'] = 'netz'; await g.js("()=>{var D=bbLeer();D.name='Hotel Zwei';D.datum=ktrIsoPlus(todayISO(),-1);D.cur='EUR';D.L=[{b:50,mw:null}];buBelegOeffnen(D)}"); await pg.wait_for_timeout(900); z = [await pg.input_value('[data-bb="b"]'), 'Der Kurs liess sich nicht holen.' in await g.js(KU)]; await tipp('#bbKu [data-act="ku-hand"]'); await pg.fill('[data-kuh]', '0,95'); await pg.wait_for_timeout(150); z.append(await pg.input_value('[data-bb="b"]')); await g.js("()=>closeDialog()"); soll(z == ['', True, '47.50'], 'Kein Kurs: nichts wird still umgerechnet, von Hand geht es: %s' % z)
    # Währungsrechner: nennt den Grund und das Datum des alten Kurses
    await g.js("()=>{wrKursSet('CHF','GBP',0.89,'12.11.2026','online');wrLs('von','CHF');wrLs('nach','GBP');wrOeffnen('100')}"); await pg.wait_for_timeout(900); t = await g.js("()=>document.querySelector('#wrQ').innerText.replace(/\\s+/g,' ')"); await g.js("()=>closeDialog()"); soll('Der Kurs liess sich nicht holen.' in t and '12.11.2026' in t, 'Währungsrechner: nie still ein alter Kurs: %s' % t)
    del SYNC[weg]['kurse']; z = await g.js("async()=>{try{await kuHolen('BTC','CHF',todayISO());return ''}catch(e){return [e.kuArt,e.kuText]}}"); soll(z and z[0] == 'alt' and 'ältere sync.php' in z[1], 'Ältere sync.php auf dem Server: Die App sagt es: %s' % z)
SGW = """()=>{/* Text des Kastens bei der Unterschrift und Zahl der Häkchen */var k=document.querySelector('#content .statk'),v=document.querySelector('#sgVor'),T=x=>x&&x.getClientRects().length?x.innerText.replace(/\\s+/g,' ').trim():'';return [T(k),[...document.querySelectorAll('#sgVor .check')].filter(b=>b.getClientRects().length).map(b=>T(b)+(b.getAttribute('aria-pressed')==='true'?' ✓':'')),(document.querySelector('#content').innerText.match(/[Zz]um Unterschreiben schicken|Link zum Unterschreiben/g)||[]).length]}"""
RAPPORT = r"""async id=>{var e=rec(id),T=await pdfText(await docBytes(makeDoc(auftragOf(e),'servicerapport',e)));return T.map(t=>t.replace(/\s+/g,' '))}"""
async def gang246(neu):
    'Servicegang (2.46): vor Ort kein Kostenvoranschlag; Satz und AGB bei der Unterschrift und auf dem Rapport; ein Häkchen «weiterführende Arbeiten», mehrere Tage, «Kunde nicht vor Ort»'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['heizung'], 'arb': ['service', 'werkstatt', 'installation', 'bestellung', 'laden']}); pg = g.pg
    # Kostenvoranschlag: vor Ort nicht, in der Werkstatt schon; was schon ausgefüllt ist, bleibt sichtbar
    z = await g.js("""()=>{var x=__sg('00001'),w=newRec('auftrag',{nr:'00002',kundeId:__k,art:'werkstatt',status:'offen',docs:[]}),y=__sg('00003',a=>{a.kv={positionen:[{id:'p1',text:'Pumpe',menge:1,preis:80,mw:'inkl'}]}}),T=a=>abrTabsFor(a).some(t=>t[0]==='kv');abrAuto(w);touch(w);window.__a=x[0].id;window.__e=x[1].id;window.__w=w.id;return [T(x[0]),T(w),T(y[0]),kvFehlt(x[0]),kvFehlt(w),abrOf(x[0]).art]}""")
    soll(z == [False, True, True, False, True, 'rechnung'], 'Kostenvoranschlag: beim Servicegang vor Ort nicht dabei, in der Werkstatt ja, schon ausgefüllte bleiben %s' % z)
    KVT = "()=>[...document.querySelectorAll('#app [data-act=\"asec\"][data-v=\"kv\"]')].filter(x=>x.getClientRects().length).length"
    await g.js("()=>{S.stack=[];go('auftrag',{id:__a,asec:'rech'})}"); await pg.wait_for_timeout(500); z = [await g.js(KVT)]; await g.js("()=>{S.stack=[];go('auftrag',{id:__w,asec:'ueb'})}"); await pg.wait_for_timeout(500); z += [await g.js(KVT) > 0, await g.js("()=>/Zur Reparatur gehört ein Kostenvoranschlag/.test(document.querySelector('#app').innerText)")]
    soll(z == [0, True, True], 'Reiter «KV» fehlt vor Ort und steht in der Werkstatt, dort sagt der nächste Schritt «Kostenvoranschlag schreiben» %s' % z)
    z = await g.js("()=>{var x=__sg('00004');kvFehlt(x[0]);S.stack=[];go('auftrag',{id:x[0].id,asec:'rech'});return x[0].id}"); await pg.wait_for_timeout(500); await g.js("id=>{var d=document.createElement('div');d.innerHTML=abrDetHTML(rec(id));document.body.appendChild(d);d.querySelector('[data-act=\"kv-doch\"]').click();d.remove()}", z); await pg.wait_for_timeout(500)
    soll(await g.js(KVT) > 0 and await g.js("S.asec") == 'kv', '«Kostenvoranschlag doch nötig» holt ihn zurück')
    # Satz bei der Unterschrift, AGB hinterlegen (Admin), ansehen auch im Vollbild
    await g.js("()=>{S.stack=[];go('einsatz',{eid:__e});KRF.auf[__e]='sig';renderSection(true)}"); await pg.wait_for_timeout(500); z = [await g.js(SGW)]; await g.js(DRUECK, '#content .statk [data-act="stat-hin"]'); await pg.wait_for_timeout(500)
    await g.js(DRUECK, '#statKarte [data-act="stat-text"]'); await pg.wait_for_timeout(250); await pg.fill('#statTx', '1. Geltung\nDiese Bestimmungen gelten für alle Servicegänge.\n\n2. Zahlung\nZahlbar innert 30 Tagen.'); await g.js(DRUECK, '#scrim [data-act="stat-ok"]'); await pg.wait_for_timeout(400); z.append(await g.js("()=>[!!statRec(),document.querySelector('#statKarte').innerText.includes('AGB ansehen')]"))
    await g.js("()=>{S.stack=[];go('einsatz',{eid:__e});KRF.auf[__e]='sig';renderSection(true)}"); await pg.wait_for_timeout(500); z.append(await g.js(SGW)); soll(z[0] == ['Der Kunde anerkennt die geltenden AGB. AGB hinterlegen', ['Der Kunde anerkennt weiterführende Arbeiten'], 0] and z[1] == [True, True] and z[2][0] == 'Der Kunde anerkennt die geltenden AGB. AGB ansehen', 'Bei der Unterschrift: der Satz, «AGB ansehen» und nur ein Häkchen; nichts zum Verschicken %s' % z)
    await g.js(DRUECK, '#content [data-act="sign"]'); await pg.wait_for_selector('#sigOverlay canvas'); await pg.wait_for_timeout(400); z = [await g.js("()=>{var b=document.querySelector('#sigStat'),p=document.querySelector('#sigPad').getBoundingClientRect(),r=b.getBoundingClientRect();return [b.innerText.replace(/\\s+/g,' ').trim(),r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1,parseFloat(getComputedStyle(b).fontSize)>=14]}")]; await pg.click('#sigStat [data-act="stat-zeig"]'); await pg.wait_for_selector('#pdfViewer', timeout=15000); await pg.wait_for_timeout(700); z.append(await g.js("()=>{var v=document.querySelector('#pdfViewer').getBoundingClientRect(),x=document.elementFromPoint(innerWidth/2,innerHeight/2);return [!!(x&&x.closest('#pdfViewer'))]}")); await g.js("()=>infoPdfClose()"); await g.js("()=>Sig.close()"); await pg.wait_for_timeout(300)
    soll(z == [['Der Kunde anerkennt die geltenden AGB. AGB ansehen', True, True], [True]], 'Im Vollbild steht der Satz im Feld, «AGB ansehen» öffnet sie darüber %s' % z)
    # Ohne Unterschrift abschliessen: nur mit Angabe
    await g.js("()=>krFertigDialog()"); await pg.wait_for_timeout(350); z = await g.js("()=>{var d=document.querySelector('#scrim .dialog');return [/Der Kunde hat noch nicht unterschrieben/.test(d.innerText),[...d.querySelectorAll('[data-act^=\"sgf-\"]')].map(b=>b.innerText.trim()),[...d.querySelectorAll('[data-act=\"kr-trotzdem\"]')].filter(b=>!b.disabled).length]}"); await g.js("()=>closeDialog()"); soll(z == [True, ['Jetzt unterschreiben', 'Kunde nicht vor Ort'], 0], 'Abschliessen ohne Unterschrift fragt nach: unterschreiben oder «Kunde nicht vor Ort» %s' % z)
    # Häkchen: «Dauert länger» mit dem nächsten Arbeitstag, ein Fragezeichen weniger: Datum steht schon da
    await g.js("()=>{var e=rec(__e);e.termin={datum:todayISO(),zeit:'08:00'};Object.assign(e.f,{sa_a1:'Fehler gesucht',sa_a1_x:true,sa_a2:'Platine einbauen'});touch(e);renderSection(true)}"); await g.js(DRUECK, '#sgVor [data-v="an"]'); await pg.wait_for_timeout(350); z = [(await g.js(SGW))[1], await g.js("()=>[E().f.sa_folge_datum===sgNaechsterTag(todayISO()),E().f.sa_folge_zeit,E().f.sa_fertig_nein]")]; await g.js(DRUECK, '#sgVor [data-v="w"]'); await pg.wait_for_timeout(250); z.append([(await g.js(SGW))[1][2], await g.js("()=>(E().ohneSig||{}).g")]); await g.js(DRUECK, '#sgVor [data-v="w"]'); await pg.wait_for_timeout(250); z.append(await g.js("()=>!!E().ohneSig"))
    z.append(await g.js("()=>['2027-01-01','2027-01-02','2027-01-04'].map(sgNaechsterTag)")); soll(z == [['Der Kunde anerkennt weiterführende Arbeiten ✓', 'Dauert länger ✓', 'Kunde nicht vor Ort'], [True, '08:00', True], ['Kunde nicht vor Ort ✓', 'weg'], False, ['2027-01-04', '2027-01-04', '2027-01-05']], 'Ein Häkchen, zwei Gründe; der nächste Arbeitstag ist schon eingetragen %s' % z)
    # Der nächste Tag steht nur an einer Stelle zum Ausfüllen: hier die Angabe, ein Tipp führt zu «Ist die Arbeit fertig?»
    z = await g.js("()=>{var s=document.querySelector('#sgVor'),b=s.querySelector('[data-act=\"sgv-tag\"]');return [s.querySelectorAll('input').length,b?b.innerText.replace(/\\s+/g,' ').trim():'',fmtDate(E().f.sa_folge_datum)+', '+E().f.sa_folge_zeit]}"); await g.js(DRUECK, '#sgVor [data-act="sgv-tag"]'); await pg.wait_for_timeout(400); z += await g.js("()=>{var i=[...document.querySelectorAll('#content [data-k=\"sa_folge_datum\"]')].filter(x=>x.offsetHeight),r=[KRF.auf[E().id],i.length,i.length?i[0].value===E().f.sa_folge_datum:false];KRF.auf[E().id]='sig';renderSection(true);return r}"); await pg.wait_for_timeout(300)
    soll(z[0] == 0 and z[1] == 'Weiter am ' + z[2] and z[3:] == ['ende', 1, True], 'Datum und Zeit des nächsten Tages gibt es nur einmal zum Ausfüllen; der Tipp führt dorthin %s' % z)
    await unterschreiben(g); await pg.wait_for_timeout(300); z = await g.js("()=>{var k=E().sig.kunde;return [k.vor&&k.vor.l,k.stat===statCfg().id,k.satzS,(k.st||{}).a]}"); soll(z == [1, True, 'Der Kunde anerkennt die geltenden AGB.', ['Fehler gesucht']], 'Mit der Unterschrift ist festgehalten, was galt: Satz, Fassung der AGB und der Stand der Arbeiten %s' % z)
    await g.js("()=>krFertigDialog()"); await pg.wait_for_timeout(300)
    if await g.js("()=>!!document.querySelector('#scrim [data-act=\"kr-trotzdem\"]')"): await g.js(DRUECK, '#scrim [data-act="kr-trotzdem"]')
    await g.warte("rec(__e).status==='erledigt'", 40); await pg.wait_for_timeout(1200); await g.js("()=>closeDialog()")
    z = await g.js("()=>{var L=einsaetzeOf(rec(__a)).sort((x,y)=>(x.mtNr||1)-(y.mtNr||1)),n=L[1];window.__e2=n&&n.id;return [L.length,rec(__a).status!=='abgeschlossen',n&&n.termin.datum===sgNaechsterTag(todayISO()),n&&n.f.sa_a1,n&&(n.ohneSig||{}).g]}"); soll(z == [2, True, True, 'Platine einbauen', 'vor'], 'Nach dem ersten Tag steht der nächste Servicegang da, mit den offenen Arbeiten; der Auftrag bleibt offen %s' % z)
    T = await g.js(RAPPORT, await g.js("()=>__e")); t = ' '.join(T); soll(all(x in t for x in ('Der Kunde anerkennt die geltenden AGB.', 'Der Kunde anerkennt weiterführende Arbeiten.', 'Grund: Dauert länger', 'Der Kunde bestätigt die Arbeiten und die Zeit bis zur Unterschrift.')) and 'Zahlbar innert 30 Tagen.' in T[-1] and 'Ohne Unterschrift' not in t, 'Auf dem Rapport stehen Satz, Häkchen und Grund, hinten hängen die AGB an')
    # Zweiter Tag: Text statt Unterschrift, nichts widerspricht sich
    await g.js("()=>{var e=rec(__e2);e.zeit={segs:[{start:Date.now()-36e5,stop:Date.now()}],ansatz:120};touch(e);S.stack=[];go('einsatz',{eid:__e2});KRF.auf[__e2]='sig';renderSection(true)}"); await pg.wait_for_timeout(500); z = [await g.js("()=>{var x=document.querySelector('#content .sgvu');return x?x.innerText.replace(/\\s+/g,' ').trim():''}"), await g.js("()=>'Vorunterschrieben am '+fmtDate(todayISO())"), await g.js("()=>document.querySelectorAll('#content .sig-preview').length")]
    await g.js("()=>krFertigDialog()"); await pg.wait_for_timeout(300); z.append(await g.js("()=>document.querySelectorAll('#scrim [data-act^=\"sgf-\"]').length"))
    if await g.js("()=>!!document.querySelector('#scrim [data-act=\"kr-trotzdem\"]')"): await g.js(DRUECK, '#scrim [data-act="kr-trotzdem"]')
    await g.warte("rec(__e2).status==='erledigt'", 40); await pg.wait_for_timeout(900); await g.js("()=>closeDialog()"); T = await g.js(RAPPORT, await g.js("()=>__e2")); t = ' '.join(T); soll(z[0] == z[1] and z[2] == 0 and z[3] == 0 and z[1] in t and 'Der Kunde bestätigt' not in t and 'Ohne Unterschrift' not in t, 'Am zweiten Tag steht «Vorunterschrieben am …» statt der Unterschrift, in der App und auf dem Rapport %s' % z)
    # Neue Fassung als PDF: Unterschriebenes behält die alte; fremde und gesperrte Dateien werden abgelehnt
    await g.js("""async()=>{var P=PDFLib,d=await P.PDFDocument.create(),f=await d.embedFont('Helvetica');[1,2].forEach(i=>d.addPage([420,595]).drawText('Fassung zwei, Blatt '+i,{x:40,y:500,size:14,font:f}));window.__pdf=await d.save({useObjectStreams:false});var t='';for(var i=0;i<__pdf.length;i++)t+=String.fromCharCode(__pdf[i]);t=t.replace('trailer\\n<<','trailer\\n<<\\n/Encrypt 1 0 R');window.__zu=Uint8Array.from([...t].map(c=>c.charCodeAt(0)));window.__toast=[];var a=toast;toast=function(x){__toast.push(String(x));return a.apply(this,arguments)}}""")
    await g.js("()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir='auf';S.admSub='sgcfg';render()}"); await pg.wait_for_timeout(400); z = []
    for nm, mime, feld in (('bild.pdf', 'image/png', None), ('zu.pdf', 'application/pdf', '__zu'), ('statuten.pdf', 'application/pdf', '__pdf')):
        b = bytes(await g.js("f=>Array.from(window[f])", feld)) if feld else b'\x89PNG\r\n\x1a\nkein PDF'
        async with pg.expect_file_chooser() as fc: await g.js(DRUECK, '#statKarte [data-act="stat-pdf"]')
        await (await fc.value).set_files({'name': nm if feld else 'bild.png', 'mimeType': mime, 'buffer': b}); await pg.wait_for_timeout(900); z.append(await g.js("()=>[!!(statRec().datei),__toast.slice(-1)[0]||'']"))
    soll(not z[0][0] and not z[1][0] and 'Passwort' in z[1][1] and z[2][0], 'AGB als PDF: ein Bild und ein PDF mit Passwort lehnt die App ab, ein richtiges nimmt sie %s' % z)
    z = [len(await g.js(RAPPORT, await g.js("()=>__e"))), 'Zahlbar innert 30 Tagen.' in (await g.js(RAPPORT, await g.js("()=>__e")))[-1]]; n = await g.js("()=>{var x=__sg('00005');window.__e5=x[1].id;return x[1].id}"); T = await g.js(RAPPORT, n); z += [T[-2:], ]; soll(z[1] and [x.strip() for x in z[2]] == ['Fassung zwei, Blatt 1', 'Fassung zwei, Blatt 2'], 'Neue Fassung: schon Unterschriebenes behält die alte, Neues hat die neue %s' % z)
    # Kunde nicht vor Ort, langes Formular
    await g.js("()=>{S.stack=[];go('einsatz',{eid:__e5})}"); await pg.wait_for_timeout(300); await g.js(DRUECK, '[data-act="kr-modus"][data-v="0"]'); await pg.wait_for_timeout(300); await g.js("()=>{S.stack=[];go('einsatz',{eid:__e5,section:'unterschrift'});abschlussDialog()}"); await pg.wait_for_timeout(450); z = [await g.js("()=>document.querySelector('#scrim [data-act=\"abschluss-ok\"]').disabled")]; await g.js(DRUECK, '#scrim [data-act="sgf-weg"]'); await pg.wait_for_timeout(500); z.append(await g.js("()=>{var b=document.querySelector('#scrim [data-act=\"abschluss-ok\"],#scrim [data-act=\"kr-trotzdem\"]');return !!b&&!b.disabled}"))
    await g.js("()=>document.querySelector('#scrim [data-act=\"abschluss-ok\"],#scrim [data-act=\"kr-trotzdem\"]').click()"); await g.warte("rec(__e5).status==='erledigt'", 40); await pg.wait_for_timeout(900); await g.js("()=>closeDialog()"); t = ' '.join(await g.js(RAPPORT, n)); z += ['Kunde nicht vor Ort' in t, 'Der Kunde bestätigt' in t]; soll(z == [True, True, True, False], '«Kunde nicht vor Ort»: danach geht das Abschliessen, auf dem Rapport steht es und keine Bestätigung des Kunden %s' % z)
    # Vor 2.46 unterschrieben: Der Satz stand damals nicht da, also steht er auch heute nicht darauf
    z = await g.js("()=>{var x=__sg('00007',(a,e)=>{e.sig={kunde:{png:rec(__e).sig.kunde.png,at:Date.now()-9e8}};e.status='erledigt'});window.__e7=x[1].id;S.stack=[];go('einsatz',{eid:__e7,section:'unterschrift'});return x[1].id}"); await pg.wait_for_timeout(400); T = await g.js(RAPPORT, z); t = ' '.join(T); z = ['geltenden AGB' in t, 'Fassung zwei' in t, (await g.js(SGW))[0]]; soll(z == [False, False, ''], 'Früher Unterschriebenes bleibt, wie es war: kein Satz, keine AGB %s' % z)
    # Eigener Satz und kein Satz
    await g.js("()=>{S.stack=[];S.view='home';S.tab='admin';S.admDir='auf';S.admSub='sgcfg';render()}"); await pg.wait_for_timeout(300); await pg.fill('#statSatz', 'Es gelten unsere AGB.'); await pg.press('#statSatz', 'Tab'); await pg.wait_for_timeout(250); n = await g.js("()=>{var x=__sg('00006');return x[1].id}"); t = ' '.join(await g.js(RAPPORT, n)); z = ['Es gelten unsere AGB.' in t, 'geltenden AGB' in t]
    await pg.fill('#statSatz', ''); await pg.press('#statSatz', 'Tab'); await pg.wait_for_timeout(250); T = await g.js(RAPPORT, n); z += ['AGB' in ' '.join(T), 'Fassung zwei' in ' '.join(T), ' '.join(await g.js(RAPPORT, await g.js("()=>__e"))).count('Der Kunde anerkennt die geltenden AGB.') > 0]; await g.js("id=>{S.stack=[];go('einsatz',{eid:id});KRF.auf[id]='sig';renderSection(true)}", n); await pg.wait_for_timeout(400); z.append((await g.js(SGW))[0]); soll(z == [True, False, False, False, True, ''], 'Der Satz lässt sich ändern oder leeren; leer heisst: kein Satz und keine Beilage, Unterschriebenes bleibt %s' % z)
async def kv246(neu):
    'Kostenvoranschlag (2.46): Was im Auftrag steht, steht von selbst darin; dieselben Werkzeuge wie auf der Rechnung; nach «Ausführung» liegen die Teile beim Material, nichts ein zweites Mal'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['multimedia'], 'arb': ['service', 'werkstatt', 'laden', 'bestellung']}); pg = g.pg
    await g.js("""()=>{saveKatalog([{id:'k1',kat:'Ersatzteile',name:'Lüfter 80 mm',artnr:'L80',preis:35}]);var a=newRec('auftrag',{nr:'00001',kundeId:__k,art:'werkstatt',status:'offen',docs:[]});abrAuto(a);touch(a);var e=neuerEinsatz(a,'WR',null,'laufend');e.zeit={segs:[{start:Date.now()-75*6e4,stop:Date.now()}]};e.rows=[{zid:'mr1',mw:'inkl',bezeichnung:'Netzteil',menge:'2',preis:'45'}];touch(e);window.__a=a.id;window.__e=e.id;S.stack=[];go('auftrag',{id:a.id,asec:'kv'})}"""); await pg.wait_for_timeout(600)
    POS = "()=>kvPos(rec(__a)).map(p=>[String(p.name||p.text).trim(),+String(p.menge).replace(',','.'),+p.preis])"; TX = "()=>document.querySelector('#app').innerText.replace(/\\s+/g,' ')"
    z = [await g.js("()=>document.querySelectorAll('#kvCard input,#kvCard textarea').length"), 'Voraussichtlich CHF 90.00' in await g.js(TX)]; await g.js(DRUECK, '[data-act="kv-an"]'); await pg.wait_for_timeout(450); z += [await g.js(POS), await g.js("()=>kvTotals(rec(__a)).total")]; soll(z == [0, True, [['Netzteil', 2, 45]], 90], 'Material aus dem Auftrag steht von selbst im Kostenvoranschlag, es gibt dort keine zweiten Felder dafür %s' % z)
    await g.js(DRUECK, '[data-act="kv-suche"][data-v="kat"]'); await pg.wait_for_timeout(400); await g.js(DRUECK, '#scrim [data-act="kat-pick"], #scrim [data-id="k1"]'); await pg.wait_for_timeout(350); z = [await g.js("()=>[document.querySelector('[data-nt=\"text\"]').value,document.querySelector('[data-nt=\"preis\"]').value]")]; await g.js(DRUECK, '#scrim [data-act="nt-ok"]'); await pg.wait_for_timeout(350)
    await g.js(DRUECK, '[data-act="kv-zeit"]'); await pg.wait_for_timeout(350); await pg.fill('[data-nt="menge"]', '3'); await g.js(DRUECK, '#scrim [data-act="nt-ok"]'); await pg.wait_for_timeout(350); z += [await g.js(POS), await g.js("()=>kvTotals(rec(__a)).total")]; soll(z[0] == ['Lüfter 80 mm', '35.00'] and [x[1:] for x in z[1]] == [[2, 45], [1, 35], [3, 120]] and z[2] == 485, 'Aus dem Katalog und «Arbeitszeit schätzen»: dasselbe Fenster wie auf der Rechnung, Total stimmt %s' % z)
    # Im Auftrag geändert: der Entwurf zieht nach; im Entwurf entfernt: kommt nicht wieder
    await g.js("()=>{var e=rec(__e);e.rows[0].menge='3';e.rows.push({zid:'mr2',mw:'inkl',bezeichnung:'Sicherung',menge:'1',preis:'5'});touch(e);render()}"); await pg.wait_for_timeout(400); z = [await g.js("()=>kvTotals(rec(__a)).total")]; await g.js("()=>{var h=rec(__a),i=kvPos(h).findIndex(p=>/Sicherung/.test(p.text)),p=kvPos(h)[i];(h.kv.weg=h.kv.weg||{})[p.src]=1;h.kv.positionen.splice(i,1);touch(h);render()}"); await pg.wait_for_timeout(350); z.append(await g.js("()=>kvTotals(rec(__a)).total")); soll(z == [535, 530], 'Im Auftrag geändert: Der Kostenvoranschlag zieht nach; was man darin entfernt, kommt nicht wieder %s' % z)
    T = ' '.join((await g.js(r"""async()=>(await pdfText(await docBytes(makeDoc(rec(__a),'kv')))).map(t=>t.replace(/\s+/g,' '))"""))); soll(all(x in T for x in ('Netzteil', 'Lüfter 80 mm', '530.00')) and 'Sicherung' not in T, 'Auf dem PDF steht dasselbe')
    # Ausführung: Teile ins Material, genau einmal; zurückgenommen wieder weg
    await g.js(DRUECK, '[data-act="kv-antw"][data-v="ausfuehrung"]'); await pg.wait_for_timeout(700); R = "()=>rec(__e).rows.map(r=>[r.bezeichnung,+r.menge,+r.preis])"; z = [await g.js(R), len(await g.js(POS))]; await g.js("()=>{render();kvMit(rec(__a))}"); await pg.wait_for_timeout(300); z += [len(await g.js(R)), len(await g.js(POS)), await g.js("()=>quellZeilen(rec(__a)).filter(p=>/Lüfter/.test(p.text)).length")]
    soll(z == [[['Netzteil', 3, 45], ['Sicherung', 1, 5], ['Lüfter 80 mm', 1, 35]], 3, 3, 3, 1], 'Nach «Ausführung» liegt das Teil beim Material und steht auf der Rechnung genau einmal %s' % z); await g.js(DRUECK, '[data-act="kv-antw"][data-v=""]'); await pg.wait_for_timeout(500); z = [[x[0] for x in await g.js(R)], [x[0] for x in await g.js(POS)][:2]]; soll(z[0] == ['Netzteil', 'Sicherung'] and z[1] == ['Netzteil', 'Lüfter 80 mm'], 'Zurückgesetzt: Das Teil ist wieder nur im Kostenvoranschlag %s' % z)
    # Aus einer älteren Version: von Hand doppelt Eingetragenes wird zur selben Zeile
    z = await g.js("""()=>{var a=newRec('auftrag',{nr:'00002',kundeId:__k,art:'werkstatt',status:'offen',docs:[]}),e;a.kv={positionen:[{id:'x1',text:'netzteil ',menge:2,preis:45,mw:'inkl'},{id:'x2',text:'Prüfung',menge:1,preis:60,mw:'leist'}]};touch(a);e=neuerEinsatz(a,'WR',null,'laufend');e.rows=[{zid:'r1',mw:'inkl',bezeichnung:'Netzteil',menge:'2',preis:'45'}];touch(e);kvMit(a);kvMit(a);return [kvPos(a).length,kvTotals(a).total]}"""); soll(z == [2, 150], 'Älterer Entwurf: Was im Auftrag und im Kostenvoranschlag von Hand stand, zählt nur einmal %s' % z)
    # Verschickt: nichts ändert sich mehr von selbst
    z = await g.js("()=>{var a=rec(__a),v=kvTotals(a).total,e=rec(__e);a.kv.gesendetAt=Date.now();touch(a);e.rows[0].menge='9';touch(e);kvMit(a);render();return [v,kvTotals(a).total]}"); soll(z[0] == z[1], 'Verschickt: Der Kostenvoranschlag bleibt, wie ihn der Kunde bekommen hat %s' % z)
    # Die Gebühr ist der erste Kostenpunkt; gewählt wird sie dort, unter «Weitere Angaben» steht sie nicht
    G = "()=>{var R=[...document.querySelectorAll('#kvCard .rkl>*')],e=R[0];return [R.length,!!e&&e.classList.contains('kvgeb'),e?e.innerText.replace(/\\s+/g,' ').trim():'',document.querySelectorAll('.main [data-act=\"kv-fee\"]').length]}"
    a = await g.js("()=>{var s=settings();s.kvGebWerkstatt=80;saveSettings(s);var a=newRec('auftrag',{nr:'G-1',kundeId:recs('kunde')[0].id,art:'werkstatt',status:'offen',docs:[]});a.kv={an:1,positionen:[{text:'Netzteil',menge:1,preis:200,einheit:'Stk.',mw:'inkl'}]};touch(a,{now:true});S.stack=[];go('auftrag',{id:a.id,asec:'kv'});return a.id}"); await g.pg.wait_for_timeout(400); z = [await g.js(G)]
    await g.js(DRUECK, '[data-act="kv-geb"]'); await g.pg.wait_for_timeout(300); z.append(await g.js("()=>[...document.querySelectorAll('#scrim [data-act=\"kv-fee\"]')].map(b=>b.dataset.v)")); await g.js(DRUECK, '#scrim [data-act="kv-fee"][data-v="0"]'); await g.pg.wait_for_timeout(400); z += [await g.js(G), await g.js("i=>[rec(i).kv.gebuehr,!!document.querySelector('#scrim .dialog')]", a)]
    soll(z[0] == [2, True, 'Gebühr für den Kostenvoranschlag Nicht im Total. Wird bei Ausführung angerechnet. 80.00', 0] and z[1] == ['std', '0'] and z[2] == [2, True, 'Gebühr für den Kostenvoranschlag Ohne Gebühr –', 0] and z[3] == [0, False], 'Die Gebühr steht als erster Kostenpunkt oben, antippen ändert sie %s' % z)
    await g.js("()=>{var s=settings();s.kvGebWerkstatt=0;saveSettings(s)}"); await g.js("i=>{var a=rec(i);delete a.kv.gebuehr;touch(a,{now:true});render()}", a); await g.pg.wait_for_timeout(300); z = [await g.js(G)]; await g.js(DRUECK, '[data-act="kv-geb"]'); await g.pg.wait_for_timeout(300); z.append(await g.js("()=>!!document.querySelector('#scrim [data-act=\"kv-geb-adm\"]')")); await g.js("()=>closeDialog()"); soll(z[0][1] and 'Ohne Gebühr' in z[0][2] and z[1], 'Ohne festgelegte Gebühr steht die Zeile auch da und führt den Admin zu den Beträgen %s' % z)
ZWEI_KONTEN = "()=>{var s=settings();s.iban='CH9300762011623852957';s.geld={k:[{id:'k1',n:'Hauptkonto',iban:s.iban,z:['ein','lohn','steuer'],cur:'CHF'},{id:'k2',n:'Lieferanten',iban:'CH5604835012345678009',z:['lief'],cur:'CHF'}]};saveSettings(s)}"
async def rechte246(neu):
    'Rechte (2.46): Kasse und Konten je Mitarbeiter getrennt, nur der Admin legt sie fest und unterschreibt sie; gefälschte und veraltete gelten nicht'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['heizung'], 'arb': ['service', 'laden']}); pg = g.pg; await g.js(ZWEI_KONTEN); await g.js("w=>bilSetup(w,w,'')", WARTWORT); await g.js("()=>{gdStandNeu('k1',ktrIsoPlus(todayISO(),-5),1000000,'hand');gdStandNeu('k2',ktrIsoPlus(todayISO(),-5),250000,'hand')}")
    await g.js("()=>userDialog(null)"); await pg.fill('#nuVor', 'Luca'); await pg.fill('#nuNach', 'Testmann'); await pg.fill('#nuPw', 'Luca-Pass1!'); z = await g.js("()=>['rgKas','rgKon'].map(i=>{var x=document.querySelector('#'+i+' summary');return x?x.innerText.replace(/\\s+/g,' ').trim():''})"); await g.tippe('[data-act="nu-save"]'); await g.warte("recs('benutzer').some(u=>u.name==='Luca Testmann')", 60); await pg.wait_for_timeout(900); await g.js("()=>{closeDialog();window.__u=recs('benutzer').filter(u=>u.name==='Luca Testmann')[0]}")
    soll(z == ['Kasse Kasse führen', 'Bankkonten Gesperrt'], 'Neue Person: führt die Kasse wie bisher, sieht keine Konten %s' % z)
    # Der Text unter den E-Mails steht nur noch bei den E-Mails; was jemand dort hat, bleibt beim Speichern der Person stehen
    z = await g.js("()=>{userDialog(null);var t=document.querySelector('#scrim .dialog').textContent,o=[/Signatur/.test(t),!!document.getElementById('nuSig')];closeDialog();S.view='home';S.stack=[];S.tab='mail';S.kmSeite='konten';render();var F=document.querySelectorAll('textarea[data-kmprof=\"signatur\"]');o.push(F.length,/Text unter deinen E-Mails/.test(document.querySelector('#app').textContent));__u.signatur='Gruss aus der Werkstatt';touch(__u,{now:true});return o}")
    await g.js("()=>userDialog(__u)"); await pg.wait_for_timeout(300); await g.js("()=>document.querySelector('#scrim [data-act=\"nu-save\"]').click()"); await pg.wait_for_timeout(900); z.append(await g.js("()=>{closeDialog();return rec(__u.id).signatur}"))
    soll(z == [False, False, 1, True, 'Gruss aus der Werkstatt'], 'Keine «Signatur» mehr bei der Person; der Text steht einmal unter E-Mail › Einstellungen und bleibt beim Speichern %s' % z)
    await g.js("()=>userDialog(__u)"); await pg.wait_for_timeout(400); await g.js("()=>{document.querySelector('[data-act=\"rg-kas\"][data-v=\"aus\"]').click();document.querySelector('[data-act=\"rg-kon\"][data-v=\"x\"]').click()}"); await pg.wait_for_timeout(300); await g.js("()=>document.querySelector('[data-rgko=\"k2\"]').click()"); await g.js("()=>document.querySelector('#scrim [data-act=\"nu-save\"]').click()"); await pg.wait_for_timeout(1500); await g.js("()=>closeDialog()")
    z = await g.js("async()=>{var r=rgRec(__u.id),c=clone(r),d=clone(r),x=clone(r);c.k='voll';c.at=Date.now()+5;d.at=r.at-10;d.asig=await ASig.sign(canonRg(d));x.o=['*'];x.at=Date.now()+9;delete x.asig;return [rgKasse(__u.id),rgKonten(__u.id),await ASig.verify(canonRg(r),r.asig),await secCheck(c,r),await secCheck(d,r),await secCheck(x,r),await secCheck(clone(r),r)]}")
    soll(z[:3] == ['aus', ['k2'], True] and z[3:] == [False, False, False, True], 'Kasse gesperrt, nur ein Konto frei, vom Admin unterschrieben; verändert, ohne Unterschrift oder veraltet gilt es nicht %s' % z)
    # Die Person selbst: keine Kasse, kein Bargeld, nur das freie Konto; Betrag ja, ändern nein
    await g.js("()=>{window.__alt=Auth.user;Auth.user=__u;S.stack=[];S.view='home';S.tab='dash';render()}"); await pg.wait_for_timeout(500)
    z = await g.js("()=>{var N=navList().map(x=>x[0]);return [isAdmin(),N.includes('kasse'),N.includes('geld'),kasDarf(),bzListe().map(x=>x[0]).includes('bar'),vkZaListe().map(x=>x[0]).includes('bar')]}"); soll(z == [False, False, True, False, False, False], 'Ohne Recht auf die Kasse: kein Reiter «Kasse», «Bar» steht nirgends zur Wahl %s' % z)
    await g.js("()=>{S.tab='geld';render()}"); await pg.wait_for_timeout(500); z = [await g.js("()=>document.querySelector('#homeBody').innerText.replace(/\\s+/g,' ')")]; await g.js("()=>{S.tab='kasse';render()}"); await pg.wait_for_timeout(300); z.append(await g.js("()=>/In der Kasse|Kasse zählen/.test(document.querySelector('#app').innerText)")); soll('Lieferanten' in z[0] and 'Hauptkonto' not in z[0] and "10'000" not in z[0] and not z[1], 'Auf der Seite «Geld» steht nur das freigegebene Konto, die Kasse bleibt zu %s' % z)
    z = await g.js("()=>{var v=settings().geld.k.length;try{gdKontoDialog('k1')}catch(e){}try{konDialog&&konDialog('k1')}catch(e){}var d=document.querySelector('#scrim .dialog'),o=!!(d&&d.offsetHeight&&/Hauptkonto|CH93/.test(d.innerText+[...d.querySelectorAll('input')].map(i=>i.value).join(' ')));closeDialog();return [o,settings().geld.k.length===v]}"); soll(z == [False, True], 'Ein gesperrtes Konto lässt sich auch nicht direkt öffnen %s' % z)
    await g.js("()=>{S.tab='geld';render()}"); await pg.wait_for_timeout(300); await g.js(DRUECK, '[data-act="gd-konto"]'); await pg.wait_for_timeout(300); await g.js(DRUECK, '#scrim [data-act="gd-stand"]'); await pg.wait_for_timeout(300); await g.js("()=>{var i=[...document.querySelectorAll('#scrim input')].filter(x=>x.type!=='date')[0];i.value='1500.25';i.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#scrim [data-act=\"gd-stand-ok\"]').click()}"); await pg.wait_for_timeout(700); z = [await g.js("()=>recs('kontoein').map(r=>[r.ko,r.c])")]
    await g.js("()=>{closeDialog();Auth.user=__alt;S.tab='dash';render()}"); await g.js("async()=>{await bilOeffnen(null,true);gkAbgleichen()}"); await g.warte("recs('kontoein').length===0", 20); z.append(await g.js("()=>{var s=gdStaende('k2').sort((a,b)=>a.d<b.d?-1:1).pop();return [s.c,s.von]}")); soll(z == [[['k2', 150025]], [150025, 'Luca Testmann']], 'Was die Person beim Konto einträgt, übernimmt das Gerät des Admins, mit ihrem Namen %s' % z)
async def tage246(neu):
    'Kasse und Karte (2.46): Jeder Kassentag wird von selbst abgelegt und bleibt; «Karte und TWINT» rechnet die App selbst und erkennt die Auszahlung im Kontoauszug'
    A = 'CH9300762011623852957'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; h = await g.js("()=>todayISO()"); await g.js("i=>{var s=settings();s.iban=i;saveSettings(s)}", A); await g.js("w=>bilSetup(w,w,'')", WARTWORT); await g.js("()=>gdStandNeu('k1',ktrIsoPlus(todayISO(),-5),1000000,'hand')")
    for b in (100, 250):
        a = await g.js(NEUE_RE, [b, '']); await g.js("id=>{go('auftrag',{id:id,asec:'rech'})}", a); await pg.wait_for_timeout(250); await g.js(DRUECK, '[data-act="r-paid"]'); await pg.wait_for_timeout(300); await g.js(DRUECK, '[data-act="bz-ok"][data-v="karte"]'); await pg.wait_for_timeout(400)
    z = [await g.js("()=>gdStand('karte').c")]; await g.js("()=>gdKontoDialog('karte')"); await pg.wait_for_timeout(300); z.append(await g.js("()=>document.querySelectorAll('#scrim input').length")); await g.js("()=>closeDialog()"); soll(z == [35000, 0], '«Karte und TWINT»: 350 unterwegs, von der App gerechnet, nichts einzutragen %s' % z)
    fa = camt(A, h, 10343.7, [(343.7, 'C', 'Worldline Schweiz AG', '', 'Auszahlung Karten')])
    for _ in range(2): await g.js("t=>gdDateiLesen(new File([t],'auszug.xml',{type:'text/xml'}))", fa); await pg.wait_for_timeout(1000)
    z = await g.js("()=>{var U=gdRecs().filter(r=>r.art==='um');return [gdStand('karte').c,gdStand('k1').c,U.map(r=>[r.von,r.nach,r.c,r.geb])]}"); soll(z == [0, 1034370, [['karte', 'k1', 35000, 630]]], 'Auszahlung im Kontoauszug erkannt: 343.70 aufs Konto, 6.30 Gebühr; zweimal eingelesen zählt einmal %s' % z)
    # Kassentage
    await g.js("()=>{closeDialog();S.stack=[];S.view='home';S.tab='kasse';render();var h=todayISO();kasNeu({art:'start',datum:ktrIsoPlus(h,-5),ist:50000,soll:50000,diff:0});kasNeu({art:'einlage',datum:ktrIsoPlus(h,-4),betrag:100,q:'bank',text:''});kasNeu({art:'ausgabe',datum:ktrIsoPlus(h,-2),betrag:12.5,text:'Porto'})}")
    BL = "()=>recs('kasse').filter(r=>r.art==='blatt').sort((a,b)=>a.id<b.id?-1:1).map(r=>[r.datum===undefined?0:(Date.parse(todayISO())-Date.parse(r.datum))/864e5,r.v.a,r.v.e,r.v.g,r.v.z])"
    await g.js("()=>kbNachholen()"); z = [await g.js(BL)]; await g.js("()=>kbNachholen()"); z.append(len(await g.js(BL))); soll([x[1:] for x in z[0]] == [[50000, 0, 0, 50000], [50000, 10000, 0, 60000], [60000, 0, 1250, 58750]] and z[1] == 3, 'Jeder Tag mit Bewegung ist abgelegt: Anfang, eingenommen, ausgegeben, Schluss; heute noch nicht, nichts doppelt %s' % z)
    await g.js("()=>{kasNeu({art:'ausgabe',datum:ktrIsoPlus(todayISO(),-2),betrag:5,text:'Nachtrag'});kbNachholen();render();kbDialog(ktrIsoPlus(todayISO(),-2))}"); await pg.wait_for_timeout(450); z = [(await g.js(BL))[-1][1:], await g.js("()=>{var t=document.querySelector('#scrim .dialog').innerText.replace(/\\s+/g,' ');return [/Danach geändert/.test(t),/Nachtrag/.test(t),/CHF 587.50/.test(t)]}"), await g.js("()=>kasStand().c")]; await g.js("()=>closeDialog()"); soll(z == [[60000, 0, 1250, 58750], [True, True, True], 58250], 'Später Nachgetragenes ändert das abgelegte Blatt nicht, es steht darunter als «Danach geändert» %s' % z)
    z = await g.js("()=>{S.tab='kasse';render();var t=document.querySelector('#homeBody').innerText;return [/Alle Tage/.test(t),(t.match(/Keine Bewegung\\n|Keine Bewegung$/gm)||[]).length>=2,!(kbRec(todayISO())||{}).fertig]}"); soll(z == [True, True, True], 'Liste «Alle Tage»: auch Tage ohne Bewegung; heute ist noch nicht abgelegt %s' % z)
    # Ein Tag, alles zusammen: nie «Keine Bewegung» neben einer Kartenzahlung, und die Zahlen gehen auf
    z = await g.js(r"""()=>{S.tab='kasse';render();var W=x=>x.innerText.replace(/\s+/g,' ').trim(),R=[...document.querySelectorAll('#kbKarte [data-act="kb-auf"]')].map(W),o=[R[0],document.querySelectorAll('#homeBody [data-act="kas-nav"],#homeBody [data-act="kas-ohne"]').length,(document.querySelector('#homeBody').innerText.match(/Heute/g)||[]).length];
      kasNeu({art:'ausgabe',betrag:7.3,text:'Kaffee'});var F=0;[0,-2,-4].forEach(n=>{var v=kbWert(ktrIsoPlus(todayISO(),n)),s=v.a;v.L.forEach(e=>{s+=e.c;if(e.s!==s)F++});if(s!==v.z)F++});o.push(F);kbDialog(todayISO());var t=W(document.querySelector('#scrim .dialog'));o.push(/Karte .*350|Karte .*\+ 100.00/.test(t)&&/Kaffee/.test(t)&&!/Keine Bewegung/.test(t));closeDialog();return o}"""); soll(z[0] == 'Heute Karte + 350.00' and z[1:] == [0, 1, 0, True], 'Heute steht einmal da, bar und Karte zusammen; Anfang, Bewegungen und Schluss gehen auf %s' % z)
    T = ' '.join(await g.js("async()=>{" + PDFTEXT + ";var alt=saveFile,b=null;saveFile=async function(n,x){b=new Uint8Array(await x.arrayBuffer())};try{await kbPdf(ktrIsoPlus(todayISO(),-2))}finally{saveFile=alt}return (await pdfText(b)).map(t=>t.replace(/\\s+/g,' '))}")); soll(all(x in T for x in ('587.50', '12.50', 'Porto')), 'Ein Tag als PDF: Zahlen und Bewegungen stehen darauf %s' % T[:160])
    # Abgleich: Ein fertiges Blatt wird nicht überschrieben und nicht gelöscht; legen zwei Geräte denselben Tag ab, gilt das frühere
    z = await g.js("""async()=>{var d=ktrIsoPlus(todayISO(),-2),r=clone(kbRec(d)),Z=()=>{var b=kbRec(d);return b?b.v.z:0},o=[],n=Date.now();async function m(x){var c=Object.assign(clone(r),x);delete c._v;c.updatedAt=n+=5e4;await mergeIncoming(c)}
      await m({at:r.at+6e4,v:Object.assign(clone(r.v),{z:1})});o.push(Z());await m({deleted:true});o.push(Z());await m({fertig:0,at:r.at-6e4,v:Object.assign(clone(r.v),{z:2})});o.push(Z());await m({at:Date.parse(d+'T12:00:00'),v:Object.assign(clone(r.v),{z:3})});o.push(Z());await m({at:r.at-6e4,v:Object.assign(clone(r.v),{z:58700})});o.push(Z());return o}""")
    soll(z == [58750, 58750, 58750, 58750, 58700], 'Beim Abgleich bleibt das abgelegte Blatt: nicht überschrieben, nicht gelöscht; von zweien gilt das frühere %s' % z)
async def sperre246(neu):
    'Kassentag ist zu (2.46): Eine Änderung an einem abgelegten Tag wird nur vorgemerkt und erst wirksam, wenn der Admin sie bestätigt'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['heizung'], 'arb': ['service', 'laden']}); pg = g.pg
    await g.js("()=>userDialog(null)"); await pg.fill('#nuVor', 'Luca'); await pg.fill('#nuNach', 'Testmann'); await pg.fill('#nuPw', 'Luca-Pass1!'); await g.tippe('[data-act="nu-save"]'); await g.warte("recs('benutzer').some(u=>u.name==='Luca Testmann')", 60); await pg.wait_for_timeout(900)
    re1 = await g.js(NEUE_RE, [120, 'Bar']); re2 = await g.js(NEUE_RE, [80, 'Zurueck'])
    # Ausgangslage: Kasse seit sechs Tagen offen, an «vor drei Tagen» von allem etwas
    await g.js("""([a2])=>{closeDialog();window.__u=recs('benutzer').filter(u=>u.name==='Luca Testmann')[0];window.__a=Auth.user;var h=todayISO();window.TAGX=ktrIsoPlus(h,-3);kasNeu({art:'start',datum:ktrIsoPlus(h,-6),ist:50000,soll:50000,diff:0});
      window.EINA=kasNeu({art:'ausgabe',datum:TAGX,betrag:12.5,text:'Porto'}).id;window.EINB=kasNeu({art:'einlage',datum:TAGX,betrag:100,q:'bank',text:''}).id;
      var r=rec(a2);r.rechnung.bezahltAt=new Date(TAGX+'T12:00:00').getTime();r.rechnung.bezahltAm=TAGX;r.rechnung.bezahltMit='bar';touch(r,{now:true});
      var z=newRec('zettel',{name:'Papeterie',datum:TAGX,betrag:20,bez:'kasse',L:[{b:20,mw:null}]});touch(z,{now:true});window.ZETT=z.id;var k=vkAnonKunde(),v=newRec('auftrag',{nr:'V-1',kundeId:k.id,art:'verkauf',status:'offen',docs:[],bestellung:{rows:[{text:'Kabel',menge:1,preis:30,mw:'inkl'}]},verkauf:{zahlArt:['bar'],heim:false,teil:false,rabatt:0,zahlungen:[{id:'zv1',chf:30,datum:TAGX,art:'bar',at:Date.now()}],links:[],notiz:''}});touch(v,{now:true});window.VERK=v.id;
      kbNachholen();window.BLATT=()=>JSON.stringify(kbRec(TAGX).v);window.BLA0=BLATT();window.LUCA=j=>{Auth.user=j?__u:__a;closeDialog();S.stack=[];S.view='home';S.tab='kasse';render()}}""", [re2])
    STAND = "()=>[kasStand().c,BLATT()===BLA0,kbBitten().length]"
    z = [await g.js(STAND)]; soll(z[0][1:] == [True, 0] and z[0][0] == 50000 - 1250 + 10000 + 8000 - 2000 + 3000, 'Der Tag ist abgelegt: Einlage, Ausgabe, Rechnung, Beleg und Verkauf zusammen %s' % z)
    SENDEN = "g=>{var i=document.getElementById('kbG');if(i)i.value=g;document.querySelector('#scrim [data-act=\"kb-halt-ok\"]').click();var e=document.getElementById('kasErr');return e?e.textContent:''}"
    # 1. Mitarbeiter trägt am abgelegten Tag etwas ein: nur vorgemerkt
    await g.js("()=>LUCA(1)"); await g.js("()=>kasDialog('entnahme',null,TAGX)"); await pg.fill('#kasBetrag', '40'); await pg.fill('#kasText', 'Blumen'); await g.js(DRUECK, '#scrim [data-act="kas-ok"]'); await pg.wait_for_timeout(300)
    z = [await g.js("()=>document.querySelector('#scrim .dialog').innerText.replace(/\\s+/g,' ')"), await g.js(SENDEN, '')]; await g.js(SENDEN, 'Ging am Abend vergessen'); await pg.wait_for_timeout(500); z += [await g.js(STAND), await g.js("()=>[document.querySelector('#kbBitten').innerText.replace(/\\s+/g,' '),document.querySelectorAll('#kbBitten [data-act=\"kb-bitte\"]').length]")]
    soll('abgelegt' in z[0] and 'Geld entnommen: CHF 40.00, Blumen' in z[0] and 'erst wirksam' in z[0] and z[1] and z[2] == [75000 - 7250, True, 1] and 'Änderungen warten' in z[3][0] and 'erst wirksam' in z[3][0] and z[3][1] == 0, 'Eine Person ohne Adminrecht merkt nur vor: Grund ist Pflicht, der Bestand bleibt, entscheiden kann sie nicht %s' % z)
    z = await g.js("()=>{var r=kbBitten()[0];kbEntscheid(r,true);return [kasStand().c,!!r.erl]}"); soll(z == [67750, False], 'Auch über Umwege kann sie nicht selbst bestätigen %s' % z)
    # 2. Admin: sieht es auf «Heute» und «Kasse», bestätigt
    await g.js("()=>LUCA(0)"); await pg.wait_for_timeout(300); z = [await g.js("()=>admNotifs().filter(x=>/Änderung bestätigen/.test(x.t)).map(x=>x.t)")]; await g.js(DRUECK, '#kbBitten [data-act="kb-bitte"]'); await pg.wait_for_timeout(350); z.append(await g.js("()=>document.querySelector('#scrim .dialog').innerText.replace(/\\s+/g,' ')")); await g.js(DRUECK, '#scrim [data-act="kb-ja"]'); await pg.wait_for_timeout(500); z.append(await g.js(STAND)); await g.js("()=>kbDialog(TAGX)"); await pg.wait_for_timeout(300); z.append(await g.js("()=>{var t=document.querySelector('#scrim .dialog').innerText.replace(/\\s+/g,' ');closeDialog();return t}"))
    soll(len(z[0]) == 1 and 'Geld entnommen: CHF 40.00, Blumen' in z[0][0] and 'Ging am Abend vergessen' in z[1] and 'Luca Testmann' in z[1] and z[2] == [63750, True, 0] and 'Danach geändert' in z[3] and 'Luca Testmann, bestätigt von' in z[3], 'Der Admin bestätigt: Erst jetzt ändert sich der Bestand; das Blatt bleibt, darunter stehen beide Namen %s' % z)
    # 3. Ablehnen
    await g.js("()=>LUCA(1)"); await g.js("()=>kasDialog('ausgabe',EINA)"); await pg.wait_for_timeout(200); await g.js(DRUECK, '#scrim [data-act="kas-weg"]'); await pg.wait_for_timeout(300); await g.js(SENDEN, 'Doppelt'); await pg.wait_for_timeout(400); await g.js("()=>LUCA(0)"); z = [await g.js(STAND)]; await g.js("()=>kbBitteDialog(kbBitten()[0])"); await pg.wait_for_timeout(200); await g.js(DRUECK, '#scrim [data-act="kb-nein"]'); await pg.wait_for_timeout(400); z += [await g.js(STAND), await g.js("()=>{kbDialog(TAGX);var t=document.querySelector('#scrim .dialog').innerText.replace(/\\s+/g,' ');closeDialog();return [/Änderungen warten/.test(t),/Löschen: Bar bezahlt, CHF 12.50, Porto/.test(t),/Abgelehnt/.test(t),!!rec(EINA)]}")]
    soll(z == [[63750, True, 1], [63750, True, 0], [True, True, True, True]], 'Abgelehnt: Nichts ändert sich, beim Tag steht es als abgelehnt %s' % z)
    # 4. Alle Wege, auf denen sich Bargeld eines vergangenen Tages ändern liesse: vorgemerkt, dann bestätigt
    W = [('Rechnung bar bezahlt', "()=>{go('auftrag',{id:'%s',asec:'rech'});bzDialog(rec('%s'));document.getElementById('bzDatum').value=TAGX;document.querySelector('#scrim [data-act=\"bz-ok\"][data-v=\"bar\"]').click()}" % (re1, re1), 12000),
         ('Zahlung zurückgesetzt', "()=>{go('auftrag',{id:'%s',asec:'rech'});var b=document.createElement('button');b.dataset.act='r-unpaid';document.querySelector('#app').appendChild(b);b.click()}" % re2, -8000),
         ('Betrag im Verkauf geändert', "()=>{go('auftrag',{id:VERK});S.asec='vk';render();var i=document.createElement('input');i.dataset.vkpay='zv1';i.value='25';document.querySelector('#app').appendChild(i);i.dispatchEvent(new Event('change',{bubbles:true}))}", -500),
         ('Zahlung im Verkauf entfernt', "()=>{go('auftrag',{id:VERK});S.asec='vk';render();var b=document.createElement('button');b.dataset.act='vk-paydel';b.dataset.id='zv1';document.querySelector('#app').appendChild(b);b.click()}", -2500),
         ('Vorauszahlung bar', "()=>{go('auftrag',{id:'%s',asec:'rech'});vzZahlDialog(rec('%s'));document.getElementById('vzDat').value=TAGX;document.getElementById('vzChf').value='60';document.getElementById('vzMit').value='bar';document.querySelector('#scrim [data-act=\"vz-zok\"]').click()}" % (re2, re2), 6000),
         ('Beleg geändert', "()=>{zettelOeffnen(zettelD(rec(ZETT)),ZETT)}", 300), ('Beleg gelöscht', "()=>{zettelOeffnen(zettelD(rec(ZETT)),ZETT)}", 1700),
         ('Eintrag geändert', "()=>{kasDialog('einlage',EINB)}", 5000)]
    aus = []; c = 63750
    for n, tun, diff in W:
        await g.js("()=>LUCA(1)"); await g.js(tun); await pg.wait_for_timeout(350)
        if n == 'Beleg geändert': await pg.fill('#ztBetrag', '17'); await g.js(DRUECK, '#scrim [data-act="zt-ok"]')
        if n == 'Beleg gelöscht': await g.js(DRUECK, '#scrim [data-act="zt-weg"]')
        if n == 'Eintrag geändert': await pg.fill('#kasBetrag', '150'); await g.js(DRUECK, '#scrim [data-act="kas-ok"]')
        await pg.wait_for_timeout(300); t = await g.js("()=>(document.getElementById('kbWas')||{}).innerText||''"); 
        if not await g.js("()=>!!document.getElementById('kbG')"): aus.append([n, 'nicht angehalten', await g.js("()=>((document.querySelector('#scrim .dialog')||{}).innerText||'').replace(/\\s+/g,' ').slice(0,200)"), await g.js("()=>S.view+'/'+S.asec+'/'+(Auth.user||{}).name")]); await g.js("()=>LUCA(0)"); continue
        await g.js(SENDEN, 'Test'); await pg.wait_for_timeout(350); v = await g.js(STAND)
        await g.js("()=>LUCA(0)"); await g.js("()=>kbBitteDialog(kbBitten()[0])"); await pg.wait_for_timeout(150); await g.js("()=>{var b=document.querySelector('#scrim [data-act=\"kb-ja\"]');if(b)b.click()}"); await pg.wait_for_timeout(350); d = await g.js(STAND)
        if not t or v != [c, True, 1] or d != [c + diff, True, 0]: aus.append([n, t, v, d, c, diff])
        c = d[0]
    soll(not aus, 'Rechnung, Verkauf, Vorauszahlung, Beleg und Eintrag: überall erst vorgemerkt, nach dem Bestätigen stimmt der Bestand, das Blatt bleibt %s' % aus)
    # 5. Der Admin selbst bestätigt auch zuerst; heute geht alles ohne Umweg
    await g.js("()=>LUCA(0)"); await g.js("()=>kasDialog('einlage',EINB)"); await pg.fill('#kasBetrag', '160'); await g.js(DRUECK, '#scrim [data-act="kas-ok"]'); await pg.wait_for_timeout(300); z = [await g.js(STAND), await g.js("()=>document.querySelector('#scrim h2').textContent")]; await g.js(DRUECK, '#scrim [data-act="kb-halt-ok"]'); await pg.wait_for_timeout(300); z.append(await g.js(STAND))
    await g.js("()=>LUCA(1)"); await g.js("()=>kasDialog('einlage')"); await pg.fill('#kasBetrag', '10'); await g.js(DRUECK, '#scrim [data-act="kas-ok"]'); await pg.wait_for_timeout(300); z.append(await g.js(STAND)); await g.js("()=>LUCA(0)")
    soll(z == [[c, True, 0], 'Änderung bestätigen', [c + 1000, True, 0], [c + 2000, True, 0]], 'Der Admin bestätigt auch bei sich selbst; am heutigen Tag braucht es keine Bestätigung %s' % z)
    # 6. Zweimal dasselbe: nur die letzte zählt; ist der Eintrag inzwischen weg, geschieht nichts
    z = await g.js("()=>{LUCA(1);[[170],[180]].forEach(x=>{kbHalt(TAGX,{w:'kalt',id:EINB,f:{art:'einlage',betrag:x[0],datum:TAGX,text:'',q:'bank'}});document.getElementById('kbG').value='x';kbHaltOk()});var n=kbBitten().length,t=kbOpText(kbBitten()[0].op);delRec(rec(EINB));LUCA(0);var c=kasStand().c;kbBitteDialog(kbBitten()[0]);var d=document.querySelector('#scrim .dialog').innerText,o=[n,/180.00/.test(t),/inzwischen geändert/.test(d),!document.querySelector('#scrim [data-act=\"kb-ja\"]')];kbEntscheid(kbBitten()[0],true);o.push(kasStand().c===c,kbBitten().length);return o}")
    soll(z == [1, True, True, True, True, 0], 'Zweimal vorgemerkt zählt einmal; was es nicht mehr gibt, lässt sich nicht bestätigen %s' % z)
async def prozent246(neu):
    'Teilzahlung (2.46): Der Prozentsatz ist frei wählbar und gilt überall gleich: Knopf, Zahlungsbrief, Vorauszahlung, Text für den Kunden'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['multimedia'], 'arb': ['service', 'laden', 'bestellung']}); pg = g.pg
    await g.js("()=>{var a=vkCreate(__k);a.bestellung.rows=[vkRowNorm({vkName:'Lautsprecher',text:'Lautsprecher',menge:'1',liste:'1000',preis:'1000',mw:'inkl'})];a.verkauf.heim=true;touch(a);window.__v=a.id;render()}"); await pg.wait_for_timeout(500)
    await g.js("()=>[...document.querySelectorAll('#app input[type=checkbox]')].filter(x=>/Teilzahlung/.test((x.closest('label')||{textContent:''}).textContent))[0].click()"); await pg.wait_for_timeout(400); await g.js(KACHEL_AUF, '[data-vkpz]'); await pg.wait_for_timeout(300); z = [await g.js("()=>document.querySelector('[data-vkpz]').value")]
    for w in ('30', '0', '150', 'abc', '30'):
        await pg.fill('[data-vkpz]', w); await pg.press('[data-vkpz]', 'Tab'); await pg.wait_for_timeout(300); z.append(await g.js("()=>vkPz(rec(__v))"))
    t = await g.js("()=>document.querySelector('#app').innerText.replace(/\\s+/g,' ')"); soll(z[0] == '50' and z[1] == 30 and all(1 <= x <= 99 for x in z[2:5]) and z[5] == 30 and 'Teilzahlung 30 %' in t and 'Anzahlung 30 %' in t and '50 %' not in t, 'Frei wählbar von 1 bis 99, Vorgabe 50; alles auf der Seite rechnet mit dem gewählten Wert %s' % z)
    z = await g.js("""async()=>{""" + PDFTEXT + """;var a=rec(__v),F=[],n=0,S0=a.lang;for(var l of ['de'].concat(Object.keys(DOC_I18N||{}))){a.lang=l;try{var t=(await pdfText(await vkBriefPdf(a))).join(' ').replace(/\\s+/g,' ');n++;if((t.match(/(^|[^\\d.,'])30([^\\d.,'0]|$)/g)||[]).length<2||!/300[.,]00/.test(t)||/(^|[^\\d.,'])50 ?%/.test(t))F.push(l+': '+t.slice(300,620))}catch(e){F.push(l+' '+e)}}a.lang=S0;return [n,F]}"""); soll(z[0] >= 1 and not z[1], 'Zahlungsbrief in %d Sprachen: 30 %% und CHF 300.00, nirgends 50 %% %s' % (z[0], z[1][:3]))
async def impressum246(neu):
    'Impressum (2.46): auf der Startseite und auf «Heute», mit dem Weg direkt zu GitHub'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.js(WELT245, {'br': ['multimedia'], 'arb': ['service', 'werkstatt', 'laden', 'bestellung', 'installation']}); pg = g.pg
    IM = "()=>[...document.querySelectorAll('#scrim a')].map(a=>[a.innerText.split('\\n')[0].trim(),a.href])"
    await g.js("()=>{S.view='home';S.stack=[];S.tab='dash';render()}"); await pg.wait_for_timeout(400); z = [await g.js("()=>document.querySelectorAll('.copyright [data-act=\"impressum\"]').length")]; await g.js("()=>lockApp()"); await pg.wait_for_selector('#pw', timeout=60000); await pg.wait_for_timeout(500); await g.js(DRUECK, '[data-act="impressum"]'); await pg.wait_for_timeout(450); z += [await g.js("()=>Auth.unlocked"), await g.js(IM), await g.js("()=>document.querySelector('#scrim .dialog').innerText.replace(/\\s+/g,' ')")]
    soll(z[0] == 1 and not z[1] and z[2][0] == ['GitHub', 'https://github.com/Seededshee/servicemappe'] and len(z[2]) == 3 and all(u.startswith('https://github.com/Seededshee/servicemappe') for _, u in z[2]) and 'Ohne Gewähr' in z[3], 'Impressum auch ohne Anmeldung, GitHub zuoberst %s' % z[:3])
    soll(not re.search(r'\b\d{4} [A-ZÄÖÜ][a-zäöü]+|@[a-z]+\.', z[3]), 'Im Impressum steht keine private Adresse'); await g.js("()=>closeDialog()");
async def firma246(neu):
    'Firmenangaben (2.46): «Sprache & Währung» nur noch Sprache und Währung; Land, Vorwahl und alle MWST-Angaben stehen genau einmal bei den Firmenangaben; Zahlen und Datum nach dem Land; Steuern fremder Länder ausgeblendet'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); pg = g.pg; await pg.set_viewport_size({'width': 400, 'height': 900})
    AD = "s=>{closeDialog();S.view='home';S.stack=[];S.tab='admin';S.admDir=null;S.admSub=s;render()}"
    FE = "()=>[...document.querySelectorAll('.main [data-set],.main [data-sprw]')].map(x=>x.dataset.set||x.dataset.sprw)"
    await g.js(AD, 'sprache'); await pg.wait_for_timeout(300); z = [await g.js(FE), await g.js("()=>[...document.querySelectorAll('.main .card h2')].filter(h=>h.offsetHeight).map(h=>h.textContent)")]; soll(z == [['lang', 'cur'], []], 'Sprache & Währung: nur diese zwei Felder, der Titel steht nicht doppelt %s' % z)
    await g.js(AD, 'firma'); await pg.wait_for_timeout(400); KA = "()=>[...document.querySelectorAll('.main .card')].map(c=>[c.querySelector('h2').firstChild.nodeValue,!c.classList.contains('zu'),(c.querySelector('.fiw')||{innerText:''}).innerText.trim()])"
    z = await g.js(KA); soll([x[0] for x in z] == ['Name und Adresse', 'Telefon, E-Mail, Webseite', 'Öffnungszeiten', 'MWST', 'Bankkonten', 'Online bezahlen'] and [x[1] for x in z] == [True, False, False, False, False, False] and z[3][2] == '8,1 %' and z[4][2] == 'IBAN fehlt', 'Firmenangaben: sechs Kästen, einer offen, zugeklappt steht der Wert da %s' % z)
    await g.js("()=>document.querySelector('#fiMw>h2').click()"); await pg.wait_for_timeout(600); z = await g.js(KA); soll([x[1] for x in z] == [False, False, False, True, False, False], 'Ein Kasten geht auf, der andere zu %s' % [x[1] for x in z])
    # jede Angabe genau einmal in der ganzen App (ausser beim ersten Einrichten)
    N = {}
    for s in ('firma', 'sprache', 'steuern', 'preise', 'fristen', 'rechnungswesen', 'finanzen', 'schnitt', 'nummern', 'daten'):
        await g.js(AD, s); await pg.wait_for_timeout(150)
        for x in await g.js(FE): N.setdefault(x, []).append(s)
    for t in ('einst', 'profil'):
        await g.js("t=>{S.view='home';S.stack=[];S.tab=t;S.admSub=null;render()}", t); await pg.wait_for_timeout(150)
        for x in await g.js(FE): N.setdefault(x, []).append(t)
    W = ['mwst', 'saetze', 'uid', 'land', 'telcc', 'iban', 'firma', 'kStrasse', 'kPlz', 'telefon']; soll(all(N.get(x) == ['firma'] for x in W) and not any(x in N for x in ('zahl', 'zahldok', 'datum', 'datumdok')), 'MWST, Land, Vorwahl, IBAN und Adresse stehen genau an einer Stelle; Zahlen und Datum haben keine Einstellung mehr %s' % {x: N.get(x) for x in W + ['zahl', 'datum']})
    # eintragen und speichern wie bisher
    await g.js(AD, 'firma'); await pg.wait_for_timeout(300); await g.js("()=>{var s=(q,v)=>{var e=document.querySelector(q);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};s('[data-set=\"kStrasse\"]','Neuweg');s('[data-sprw=\"saetze\"]','2,6; 3,8')}"); await pg.wait_for_timeout(500); z = await g.js("()=>{var s=settings();return [s.kStrasse,mwSaetze().join()]}"); soll(z == ['Neuweg', '3.8,2.6'], 'Strasse und weitere MWST-Sätze gespeichert %s' % z)
    # Zahlen und Datum nach dem Land, auch wenn früher etwas anderes eingestellt war; Vorwahl zieht mit
    LA = "l=>{var s=settings();s.zahlStil='a';s.datStil='iso';saveSettings(s);S.view='home';S.stack=[];S.tab='admin';S.admSub='firma';render();var e=document.querySelector('[data-sprw=\"land\"]');e.value=l;e.dispatchEvent(new Event('change',{bubbles:true}));ZSC.v=null;return [LAND(),chf(60375.5),fmtDate('2026-12-28'),TELCC()]}"
    z = [await g.js(LA, l) for l in ('DE', 'US', 'FR', 'CH')]; soll([re.sub(r'[\u00a0\u202f]', ' ', '|'.join(x)) for x in z] == ['DE|60.375,50|28.12.2026|49', 'US|60,375.50|12/28/2026|1', 'FR|60 375,50|28/12/2026|33', "CH|60'375.50|28.12.2026|41"], 'Zahlen, Datum und Vorwahl richten sich nach dem Land %s' % z)
    # Steuern anderer Länder bleiben weg
    async def worte(l):
        await g.js("l=>{var s=settings();s.land=l;s.waehrung=l==='CH'?'CHF':'EUR';saveSettings(s);CURC.v=null;ZSC.v=null}", l); o = ''
        for s in ('firma', 'sprache', 'fristen', 'rechnungswesen', 'finanzen', 'umstieg'):
            await g.js(AD, s); await pg.wait_for_timeout(120); o += await g.js("()=>{var c=document.querySelector('.main');return c.textContent+[...c.querySelectorAll('[data-qh]')].map(x=>x.dataset.qh).join(' ')}")
        o += await g.js("()=>{return BIL_TEMPL.map(t=>ohneESTV(t[1])+ohneESTV(t[4])).join()+bilKList().map(k=>k.name).join()}")
        return [x for x in ('DSFinV', 'ESTV', 'TSE', 'RKSV', 'FatturaPA', 'Verifactu', 'Verzugszins (%') if x in o]
    z = [await worte(l) for l in ('CH', 'DE', 'AT', 'IT', 'ES', 'FR')]; soll(z == [['ESTV'], ['DSFinV', 'TSE', 'Verzugszins (%'], ['RKSV', 'Verzugszins (%'], ['FatturaPA', 'Verzugszins (%'], ['Verifactu', 'Verzugszins (%'], ['Verzugszins (%']], 'Jedes Land sieht nur seine eigenen Vorschriften %s' % z)
async def seiten246(neu):
    'Lange Seiten (2.46): am Handy nur offen, was man braucht; passende Überschriften, nichts doppelt, am zweiten Ort ein Verweis; Erinnerungen sind weg, Mahnungen bleiben'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); pg = g.pg; await pg.set_viewport_size({'width': 400, 'height': 900})
    await g.js("()=>{var a=recs('auftrag').filter(x=>x.kundeId&&x.status!=='abgeschlossen')[0]||recs('auftrag').filter(x=>x.kundeId)[0];window.__a=a.id;window.__k=a.kundeId;var k=rec(a.kundeId);k.email='eva@kunde.example';k.mails=[];touch(k,{now:true});['SF','SR','WR'].forEach(t=>touch(neuerEinsatz(a,t)))}")
    ZU = "()=>[...document.querySelectorAll('.main .card.falt')].filter(c=>c.offsetHeight&&!c.parentNode.closest('.card')).sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).map(c=>[faltTitel(c.firstElementChild),!c.classList.contains('zu')])"
    await g.js("()=>{S.stack=[];go('kunde',{id:__k})}"); await pg.wait_for_timeout(500); z = await g.js(ZU); auf = [x[0] for x in z if x[1]]; w = await g.js("()=>{var R=[...document.querySelectorAll('.main button')].filter(b=>b.offsetHeight),l=document.querySelector('[data-act=\"k-del\"]');return [R.sort((a,b)=>a.getBoundingClientRect().bottom-b.getBoundingClientRect().bottom).pop()===l,document.querySelectorAll('.main [data-act=\"k-del\"]').length,[...document.querySelectorAll('.main h2')].some(h=>faltTitel(h)==='Admin'),(document.querySelector('.main').textContent.match(/Hauptadresse/g)||[]).length]}")
    soll(auf == ['Kontakt'] and len(z) >= 6 and w == [True, 1, False, 0], 'Kunde: offen ist nur «Kontakt»; «Kunden entfernen» steht ganz unten, die Hauptadresse nur einmal %s %s' % (z, w))
    await g.js("()=>[...document.querySelectorAll('.main .card.falt.zu>h2')].filter(h=>faltTitel(h)==='Kundendaten')[0].click()"); await pg.wait_for_timeout(500); await g.js("()=>{S.stack=[];go('kunde',{id:__k})}"); await pg.wait_for_timeout(400); z = [x[0] for x in await g.js(ZU) if x[1]]; soll('Kundendaten' in z, 'Was jemand aufklappt, bleibt beim nächsten Mal offen %s' % z)
    await g.js("()=>document.querySelector('.contact button.tlink[data-act=\"mail-new\"]').click()"); await pg.wait_for_timeout(500); z = [await g.js("()=>!!document.querySelector('#scrim [data-act^=\"km-\"],#scrim #kmB,#scrim textarea')"), await g.js("()=>{closeDialog();return [...document.querySelectorAll('.main .btn')].filter(b=>/E-Mail schreiben/.test(b.textContent)).length}")]; soll(z == [True, 0], 'E-Mail schreibt man bei «Kontakt», es gibt keinen zweiten Knopf %s' % z)
    await g.js("()=>{S.stack=[];go('auftrag',{id:__a,asec:'ueb'})}"); await pg.wait_for_timeout(500); z = await g.js(ZU); n = await g.js("()=>[document.querySelectorAll('.card.next .zlz').length,document.querySelectorAll('.card.next .btn').length,document.querySelectorAll('.main [data-act=\"asec\"][data-v=\"arbeit\"]').length,/Hauptarbeitsaufgaben/.test(document.querySelector('.main').textContent)]")
    soll(sum(x[1] for x in z) == 1 and z[0] == ['Nächster Schritt', True] and n[0] >= 3 and n[2] == 1 and not n[3], 'Auftrag: offen ist nur «Nächster Schritt»; die Schritte sind Zeilen, der Aufwand ist ein Verweis %s %s' % (z, n))
    await g.js("()=>document.querySelector('.card.next .zlz[data-act=\"open-e\"]').click()"); await pg.wait_for_timeout(400); z = await g.js("()=>S.view"); soll(z == 'einsatz', 'Die Zeile öffnet den Servicegang %s' % z)
    await g.js("()=>{S.stack=[];go('auftrag',{id:__a,asec:'arbeit'})}"); await pg.wait_for_timeout(400); Z = "()=>[...document.querySelectorAll('.card.arbk')].map(c=>!c.classList.contains('zu'))"; z = [await g.js(Z)]
    await g.js("()=>document.querySelectorAll('.card.arbk>h2')[1].click()"); await pg.wait_for_timeout(400); await g.js("()=>document.querySelectorAll('.card.arbk>h2')[2].click()"); await pg.wait_for_timeout(400); z.append(await g.js(Z)); await g.js("()=>render()"); await pg.wait_for_timeout(200); z.append(await g.js(Z)); d = await g.js("()=>[...document.querySelectorAll('.card.arbk')].filter(c=>{var t=c.querySelector('h2>span').textContent.trim();return t&&(c.querySelector('.arbd')||{textContent:''}).textContent.trim().indexOf(t)===0}).length")
    soll(len(z[0]) >= 3 and sum(z[0]) <= 1 and [i for i, x in enumerate(z[1]) if x] == [2] and z[2] == z[1] and d == 0, 'Aufwand: je Servicegang eine Kachel, nur eine offen, sie bleibt beim Speichern offen; der Name steht einmal %s %s' % (z, d))
    await g.js("()=>{S.stack=[];go('auftrag',{id:__a,asec:'docs'})}"); await pg.wait_for_timeout(500); z = await g.js(ZU); soll(z[0][0].startswith('Dokumente') and z[0][1] and z[-1][0] in ('Administrativ', 'Unterlagen und Auftragsblätter') and sum(x[1] for x in z) == 1, 'Dokumente zuoberst und offen, Seltenes unten und zu %s' % z)
    # Höhe der Seiten und doppelte Titel
    H = {}
    for n, js in {'kunde': "()=>{S.stack=[];go('kunde',{id:__k})}", 'ueb': "()=>{S.stack=[];go('auftrag',{id:__a,asec:'ueb'})}", 'arbeit': "()=>{S.stack=[];go('auftrag',{id:__a,asec:'arbeit'})}", 'katalog': "()=>navTo('katalog')", 'schnitt': "()=>{S.view='home';S.stack=[];S.tab='admin';S.admDir=null;S.admSub='schnitt';render()}"}.items():
        await g.js(js); await pg.wait_for_timeout(350); H[n] = await g.js("()=>{var m=document.querySelector('.main'),t=m.getBoundingClientRect().top;return Math.round(Math.max(...[...m.children].map(x=>x.getBoundingClientRect().bottom-t+m.scrollTop)))}")
    soll(all(v <= (2300 if k == 'kunde' else 1700) for k, v in H.items()), 'Die langen Seiten sind kurz geworden %s' % H)
    z = await g.js(r"""async seiten=>{var P=eval(seiten)(__k,__a),w=ms=>new Promise(r=>setTimeout(r,ms)),o=[];for(var p of P){if(!/^admin/.test(p[0]))continue;try{closeDialog()}catch(e){}S.stack=[];S.kmSeite='';try{p[1]()}catch(e){continue}await w(90);var m=document.querySelector('.main'),T=document.querySelector('.topbar .title b');if(!m||!T)continue;[...m.querySelectorAll('.card>h2')].filter(h=>h.offsetHeight&&h===h.parentNode.firstElementChild&&!h.querySelector('button:not(.faltp)')).forEach(h=>{if(seitenGleich(faltTitel(h),faltTitel(T)))o.push(p[0])})}return o}""", SCHALTER_SEITEN); soll(z == [], 'Im Admin wiederholt keine Überschrift den Titel der Seite %s' % z)
    # Erinnerungen: nirgends mehr, auch wenn sie früher eingeschaltet waren; Mahnungen bleiben
    await g.js("""()=>{var s=settings();s.firma='Muster AG';s.mailKonten=[{id:'k1',adresse:'service@muster.example',name:'Service',inh:'team',geprueft:1}];saveSettings(s);window.POST=[];e2Status=()=>'direkt';mnDirekt=()=>true;ekRuf=async function(a,o){if(a!=='a=mail-senden')return {liste:[]};POST.push(o.body);return {ok:1,msgid:'<1@x>'}};taSetze({an:1,geraet:''});
      var d=new Date();d.setDate(d.getDate()+1);var k=newRec('kunde',{anrede:'Frau',nachname:'Beispiel',strasse:'Weg 1',plz:'8000',ort:'Zürich',email:'a@kunde.example'}),a=newRec('auftrag',{nr:'1',kundeId:k.id,art:'service',status:'offen',docs:[]}),e=neuerEinsatz(a,'SR',{datum:isoOf(d.getTime()),zeit:'09:30'},'geplant');touch(e,{now:true,keepStatus:true});window.__k2=k.id}""")
    z = [await g.js("async()=>[await taLauf(),POST.length]")]; T = ''
    for js in ("()=>navTo('dash')", "()=>navTo('mail',{kmSeite:'einst'})", "()=>{S.stack=[];go('kunde',{id:__k2})}"): await g.js(js); await pg.wait_for_timeout(400); T += await g.js("()=>document.querySelector('.main').textContent")
    z += [[x for x in ('Zu benachrichtigen', 'Terminerinnerungen', 'Erinnerung hinzufügen', 'Keine offenen Erinnerungen') if x in T], await g.js("()=>[!!KM_TPL.erinnerung,!!KM_TPL.termin,typeof mahnVorschlag]")]; soll(z == [[0, 0], [], [False, True, 'function']], 'Erinnerungen: nichts geht hinaus, nichts steht mehr da; Termine bestätigen und Mahnungen bleiben %s' % z)
KATL246 = """()=>{var L=[],n=0;function p(k,N,a){N.forEach(x=>L.push(Object.assign({id:'t'+(++n),kat:k,name:x[0],artnr:String(5000+n),preis:x[1],q:'eigen'},a||{})))}
 p('Lautsprecher',[['Standlautsprecher S1',1290],['Regallautsprecher R2',490],['Soundbar B3',890],['Subwoofer W4',690]]);p('Kabel und Kleinteile',Array.from({length:34},(_,i)=>['Kabel '+(i+1)+' m',12.5+i]));p('Fernbedienungen',[['Fernbedienung F1',290],['Fernbedienung F2',null]]);
 p('Arbeitszeit',[['Techniker, Stunde',145],['Lernende, Stunde',75]],{art:'dienst',einheit:'h'});p('Anfahrt',[['Anfahrt bis 10 km',60]],{art:'dienst',einheit:'Pauschal'});saveKatalog(L);
 saveErsatzteile(Array.from({length:30},(_,i)=>({id:'e'+i,artnr:String(700+i),bez:'Ersatzteil '+(i+1),preis:String(5+i),hersteller:['Muster AG','Beispiel GmbH','Probe SA'][i%3],modell:'M'+(i%5),plattform:'',src:'app'})))}"""
TEXT246 = "s=>{var x=document.querySelector(s);return x?x.innerText.replace(/\\s+/g,' ').trim():null}"
async def katalog246(neu):
    'Katalog (2.46): zuerst Produkte, Dienstleistungen und Ersatzteile, darin Kategorien mit Anzahl; die Kategorien legt nur der Admin fest; das Suchfeld versteht Preise und Tippfehler; Löschen fragt'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; await g.js(KATL246); Z = "()=>[...document.querySelectorAll('#katTab .zlz')].map(x=>x.innerText.replace(/\\s+/g,' ').trim())"
    async def klick(sel, warte=350): await g.js(DRUECK, sel); await pg.wait_for_timeout(warte)
    await g.js("()=>{S.view='home';S.stack=[];navTo('katalog')}"); await pg.wait_for_timeout(350); z = await g.js(Z); soll(z[:3] == ['Produkte 40', 'Dienstleistungen 3', 'Ersatzteile 30'], 'Zuoberst stehen nur die drei Gruppen mit ihrer Anzahl: %s' % z[:4])
    await klick('[data-act="kp-a"][data-v="p"]'); z = await g.js(Z); soll(z == ['Lautsprecher 4', 'Kabel und Kleinteile 34', 'Fernbedienungen 2'], 'Darin die Kategorien: %s' % z)
    await klick('[data-act="kp-k"]'); z = await g.js(Z); t = await g.js(TEXT246, '#katTab'); soll(len(z) == 4 and 'S1' in z[0] and '1’290' in z[0].replace("'", '’') and 'Plattform' not in t, 'Darin die Artikel, ohne «Plattform»: %s' % z[:2])
    SU = "q=>{var R=ksSuche(q,ksAlles());return [R.nah,R.L.map(x=>x[0].name||x[0].bez)]}"; S_ = {}
    for q in ('lautsprecher bis 700', 'ab 1000', '800-1000', 'ohne preis', 'lautsprcher', 'ersatzteil bis 7', '5001', 'xyzabc', "1'290", 'muster ag'): S_[q] = await g.js(SU, q)
    soll(sorted(S_['lautsprecher bis 700'][1]) == ['Regallautsprecher R2', 'Subwoofer W4'] and S_['ab 1000'][1] == ['Standlautsprecher S1'] and S_['800-1000'][1] == ['Soundbar B3'] and S_['ohne preis'][1] == ['Fernbedienung F2'], 'Die Suche versteht Kategorie und Preis: %s' % {k: S_[k] for k in ('lautsprecher bis 700', 'ab 1000', '800-1000', 'ohne preis')})
    soll(S_['lautsprcher'][0] and len(S_['lautsprcher'][1]) >= 3 and len(S_['ersatzteil bis 7'][1]) == 3 and S_['5001'][1][0] == 'Standlautsprecher S1' and not S_['xyzabc'][1] and S_["1'290"][1][0] == 'Standlautsprecher S1' and len(S_['muster ag'][1]) == 10, 'Tippfehler, Ersatzteile, Nummer, Hersteller: %s' % {k: (v[0], len(v[1])) for k, v in S_.items()})
    await g.js("()=>{navTo('dash');navTo('katalog')}"); await klick('[data-act="kk-auf"]'); await klick('#scrim [data-act="kk-eins"][data-k="Lautsprecher"]'); await pg.fill('#kkN', 'Boxen'); await klick('#scrim [data-act="kk-ok"]')
    z = await g.js("()=>[katalog().filter(x=>x.kat==='Boxen').length,katalog().filter(x=>x.kat==='Lautsprecher').length,kkListe('p')]"); soll(z == [4, 0, ['Boxen', 'Kabel und Kleinteile', 'Fernbedienungen']], 'Umbenannt: alle Artikel gehen mit: %s' % z)
    await klick('#scrim [data-act="kk-eins"][data-k=""]'); await pg.fill('#kkN', 'boxen'); await klick('#scrim [data-act="kk-ok"]'); f = await g.js("()=>document.querySelector('#kkErr').textContent")
    await g.js("()=>{closeDialog();kkDialog()}"); await klick('#scrim [data-act="kk-eins"][data-k="Fernbedienungen"]'); await klick('#scrim [data-act="kk-weg"]'); z = [bool(f), await g.js("()=>!!document.getElementById('wegJa')")]; await klick('#scrim [data-act="dlg-close"]'); z.append(await g.js("()=>kkListe('p').length"))
    await g.js("()=>{closeDialog();kkDialog()}"); await klick('#scrim [data-act="kk-eins"][data-k="Fernbedienungen"]'); await klick('#scrim [data-act="kk-weg"]'); await klick('#wegJa'); z += [await g.js("()=>[kkListe('p').length,katalog().filter(x=>!x.kat).length]")]
    soll(z == [True, True, 3, [2, 2]], 'Gleicher Name abgelehnt; Löschen fragt, «Nein» ändert nichts, nach «Ja» bleiben die Artikel: %s' % z)
    z = await g.js("()=>{closeDialog();var A=Auth.user,u=newRec('benutzer',{name:'Luca Probe',role:'mitarbeiter',bereiche:['laden']});Auth.user={id:u.id,name:u.name,role:'mitarbeiter'};try{navTo('dash');navTo('katalog');return [!!document.querySelector('[data-act=\"kk-auf\"]'),!!document.querySelector('[data-act=\"kp-neu\"][data-v=\"p\"]'),katDarfNeu()]}finally{Auth.user=A;navTo('dash')}}"); soll(z == [False, False, False], 'Mitarbeitende legen keine Kategorien an: %s' % z); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
async def foto246(neu):
    'Fotos und Schemas (2.46): ein Kasten, jedes Foto mit Beschriftung; gleiche Namen bekommen eine Nummer, der Dateiname trägt Auftrag und Datum; ein Schema steht auch beim Kunden; Löschen fragt'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg
    await g.js("""()=>{var k=newRec('kunde',{anrede:'Frau',vorname:'Eva',nachname:'Muster',ort:'Zürich',kundenNr:'K-101'}),c=document.createElement('canvas');c.width=c.height=40;var b=c.toDataURL('image/jpeg',.8),t=new Date('2026-12-05T10:00:00').getTime();function f(i,o){return Object.assign({id:i,name:'U_'+i,type:'image/jpeg',at:t,data:b},o||{})}
      var a=newRec('auftrag',{kundeId:k.id,art:'service',status:'offen',nr:'A-10001',docs:[],anlagen:[f('f1'),f('f2'),f('f3',{sn:1,geraet:'Verstärker'}),{id:'p1',name:'Lieferschein',type:'application/pdf',at:t,data:'data:application/pdf;base64,JVBERi0='}]}),d=newRec('auftrag',{kundeId:k.id,art:'service',status:'offen',nr:'A-10002',docs:[],anlagen:[]});window.__a=a.id;window.__d=d.id;window.__k=k.id;S.stack=[];go('auftrag',{id:a.id,asec:'docs'})}"""); await pg.wait_for_timeout(500)
    async def klick(sel, warte=450): await g.js(DRUECK, sel); await pg.wait_for_timeout(warte)
    z = await g.js("()=>[document.querySelectorAll('.fbg button').length,[...document.querySelectorAll('#app .card>h2')].map(h=>faltTitel(h)).filter(x=>/Foto|Schema/.test(x))]"); soll(z[0] == 3 and z[1] == ['Fotos und Schemas'], 'Ein Kasten für alle Bilder, das PDF steht nicht darin: %s' % z)
    for i in ('f1', 'f2'): await klick('.fbg [data-id="%s"]' % i); await klick('[data-act="fb-lab"][data-v="raum"]'); await pg.fill('#fbZus', 'Wohnzimmer' if i == 'f1' else 'wohnzimmer'); await klick('#scrim [data-act="dlg-close"]', 700)
    z = await g.js("()=>{var a=rec(__a);return a.anlagen.slice(0,3).map(x=>fbDatei(a,x))}"); soll(z == ['A-10001_Raum_Wohnzimmer_2026-12-05.jpg', 'A-10001_Raum_wohnzimmer_2_2026-12-05.jpg', z[2]] and len(set(z)) == 3, 'Dateinamen mit Auftrag und Datum, die zweite gleiche Beschriftung mit Nummer: %s' % z)
    await klick('.fbg [data-id="f1"]'); await klick('[data-act="fb-lab"][data-v="schema"]'); await pg.fill('#fbZus', 'Erdgeschoss'); await klick('#scrim [data-act="dlg-close"]', 700)
    z = await g.js("()=>{var k=rec(__k),d=document.createElement('div');d.innerHTML=fotosHTML(rec(__d));return [fbSchemas(k).length,/Erdgeschoss/.test(d.textContent),/Erdgeschoss/.test(kSchemaCardHTML(k))]}"); soll(z == [1, True, True], 'Das Schema steht beim Kunden und in seinem anderen Auftrag: %s' % z)
    await klick('.fbg [data-id="f2"]'); await klick('#scrim [data-act="fb-weg"]'); z = [await g.js("()=>rec(__a).anlagen.length"), await g.js("()=>!!document.getElementById('dlgOk')")]; await g.js("()=>{window.__loeschSek=0}"); await pg.wait_for_timeout(300); await klick('#dlgOk', 700); z.append(await g.js("()=>rec(__a).anlagen.length")); soll(z == [4, True, 3], 'Löschen fragt zuerst: %s' % z); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
async def uhr246(neu):
    'Arbeitszeit auf «Heute» (2.46): morgens gross und gelb, bei der Arbeit schmal und grün, in der Pause grau, danach die ganze Übersicht; Monate ausgeben als eine Datei'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; await pg.set_viewport_size({'width': 400, 'height': 900})
    await g.js("()=>{var s=settings();s.bedarf=Object.assign({},s.bedarf||{},{zeit:true});saveSettings(s);newRec('kunde',{nachname:'Muster'});feiertag=function(){return ''};var k=zeDayKind;zeDayKind=function(i,d,u){return i===todayISO()?'arbeit':k(i,d,u)};S.view='home';S.stack=[];S.tab='dash';render()}"); await pg.wait_for_timeout(400)
    U = "()=>{var k=document.getElementById('kUhr');if(!k)return null;var a=/ku-(neu|an|pause|fertig)/.exec(k.className);return [a&&a[1],/ku-eng/.test(k.className),[...k.querySelectorAll('.k-punch button')].map(b=>b.innerText.trim()),Math.round(k.getBoundingClientRect().height),k.parentNode.firstElementChild===k]}"
    async def klick(sel, warte=500): await g.js(DRUECK, sel); await pg.wait_for_timeout(warte)
    a = await g.js(U); await klick('#kUhr [data-p="kommen"]'); b = await g.js(U); await klick('#kUhr [data-p="pause"]'); c = await g.js(U); await klick('#kUhr [data-p="weiter"]'); d = await g.js(U); await klick('#kUhr [data-p="ende"]'); e = await g.js(U)
    soll(a[:3] == ['neu', False, ['Arbeit starten']] and a[4], 'Morgens: gross, zuoberst, «Arbeit starten»: %s' % a); soll(b[:3] == ['an', True, ['Pause', 'Stopp']] and b[3] < a[3], 'Bei der Arbeit: schmal, «Pause» und «Stopp»: %s' % b)
    soll(c[:3] == ['pause', True, ['Weiter arbeiten', 'Stopp']] and d[0] == 'an' and e[0] == 'fertig' and not e[1], 'Pause, weiter, fertig: %s %s %s' % (c, d, e)); z = await g.js("()=>document.getElementById('kUhr').innerText"); soll('Diese Woche' in z and 'Saldo' in z and 'Woche 5' not in z, 'Nach Feierabend stehen Woche und Monat da: %s' % z.replace('\n', ' ')[:160])
    # Monate ausgeben: zwei vergangene Monate einer Person in einer Datei; Mitarbeitende nur für sich
    z = await g.js("""async()=>{var s=settings(),u=newRec('benutzer',{name:'Luca Beispiel',role:'mitarbeiter',active:true}),c=curMonat(),m=n=>isoMonate(c+'-01',n).slice(0,7);window.__u=u.id;[-3,-2].forEach(n=>{var r=zeEnsure(u.id,m(n),u.name);zeMonthDays(m(n)).slice(0,20).forEach(d=>{var w=new Date(d+'T12:00:00').getDay();if(w>0&&w<6)r.days[d]={beginn:'07:30',ende:'16:45',pausen:[{von:'12:00',bis:'12:45'}],code:''}});touch(r)});
      zaDialog(u.id,m(-2));var vor=zaListe();document.querySelector('[data-act="za-monat"][data-v="'+m(-3)+'"]')||[...document.querySelectorAll('[data-act="za-jahr"][data-v="-1"]')].forEach(b=>b.click());var b=document.querySelector('[data-act="za-monat"][data-v="'+m(-3)+'"]');b.click();var leer=document.querySelector('[data-act="za-monat"][data-v="'+m(-4)+'"]'),L=zaListe(),by=await zaBytes(ZA.uid,L),d=await PDFLib.PDFDocument.load(by);closeDialog();
      return [vor.length,L.length,d.getPageCount()>=2,zaName(ZA.uid,L)==='ZE_'+fnPerson('Luca Beispiel')+'_'+m(-3)+'_bis_'+m(-2)+'.pdf',!leer||leer.disabled]}"""); soll(z == [1, 2, True, True, True], 'Zwei Monate gewählt, eine Datei mit beiden; ein Monat ohne Einträge ist gesperrt: %s' % z)
    z = await g.js("()=>{newRec('benutzer',{name:'Mia Probe',role:'mitarbeiter',active:true});var A=Auth.user;Auth.user={id:__u,name:'Luca Beispiel',role:'mitarbeiter'};try{zaDialog(__u,'');return [!!document.getElementById('zaWer')]}finally{Auth.user=A;closeDialog()}}"); soll(z == [False], 'Mitarbeitende wählen keine andere Person'); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
async def oeffnung246(neu):
    'Öffnungszeiten und Feiertage (2.46): auch über Mitternacht, der Kassentag endet erst nach dem Schliessen; ein Feiertag kommt jedes Jahr wieder, auch mit Ostern; die App schickt nichts an Google, sie erinnert nur'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg
    async def klick(sel, warte=350): await g.js(DRUECK, sel); await pg.wait_for_timeout(warte)
    await g.js("()=>ozDialog('')"); await pg.fill('#oz00', '08:00'); await pg.fill('#oz01', '12:00'); await pg.fill('#oz10', '11:00'); await pg.fill('#oz11', '18:30'); await klick('[data-act="oz-ein"]'); f = await g.js("()=>document.getElementById('ozErr').textContent"); await pg.fill('#oz10', '13:30'); await klick('[data-act="oz-ein"]')
    for d in ('5', '6'): await klick('.ozt [data-v="%s"]' % d, 150)
    await pg.fill('#oz00', '17:00'); await pg.fill('#oz01', '02:00'); await pg.fill('#oz10', ''); await pg.fill('#oz11', ''); await klick('[data-act="oz-ein"]'); await klick('#scrim [data-act="oz-ok"]'); t = await g.js(TEXT246, '#scrim')
    z = await g.js("()=>{var v=ozAm(todayISO());return [ozText(v.z[1]),ozText(v.z[5]),ozText(v.z[0])]}"); soll(bool(f) and z == ['08:00–12:00, 13:30–18:30', '17:00–02:00', ''] and 'nichts an Google' in t, 'Zeiten gespeichert, überlappende abgelehnt, danach der Hinweis zu Google: %s %s' % (z, f))
    z = await g.js("""()=>{closeDialog();var s=settings();s.oeffnung.v[0].ab='2026-06-01';saveSettings(s);var t=(d,h)=>ozTag(d,new Date(d+'T'+h+':00').getTime());return [t('2026-08-15','01:30'),t('2026-08-15','04:59'),t('2026-08-15','05:01'),t('2026-08-12','00:30'),t('2026-05-16','01:30')]}"""); soll(z == ['2026-08-14', '2026-08-14', '2026-08-15', '2026-08-12', '2026-05-16'], 'Kassentag: Samstag 01:30 gehört zum Freitag, drei Stunden nach dem Schliessen ist Schluss; vor der ersten Eintragung bleibt alles: %s' % z)
    z = await g.js("""async()=>{var y=+todayISO().slice(0,4)+1;feiertageDialog();ftTagDialog('');document.getElementById('ftN').value='Firmenfeier';document.getElementById('ftD').value=y+'-09-10';ftOk();var I=feiertageRec().items,F=I.filter(x=>x.name==='Firmenfeier').map(x=>x.date),K=I.filter(x=>x.name==='Karfreitag'&&x.date>=todayISO()).map(x=>x.date),o=[...new Set(K)];closeDialog();return [F.includes(y+'-09-10')&&F.includes((y+1)+'-09-10'),o.length>=2,o.every(d=>ktrIsoPlus(d,2)===ftPlus(osterSonntag(+d.slice(0,4)),0)),feiertag(y+'-09-10')]}"""); soll(z == [True, True, True, 'Firmenfeier'], 'Einmal eingetragen, jedes Jahr da; Karfreitag wandert mit Ostern: %s' % z)
    z = await g.js("""()=>{var r=feiertageRec(),d=ktrIsoPlus(todayISO(),4),w=()=>new Date(d+'T12:00:00').getDay();while(w()===0||feiertag(d))d=ktrIsoPlus(d,1);r.items.push({date:d,name:'Testtag'});r.items.sort((a,b)=>a.date<b.date?-1:1);touch(r);var vor=ftGoogle().map(x=>x.name),b=broZeilen().filter(x=>x.act==='ft-hin').length,h=/Testtag|Feiertag/.test(dashHTML());ftErledigt();return [vor.includes('Testtag'),b,h,ftGoogle().length]}"""); soll(z == [True, 1, False, 0], 'Eine Woche vorher steht es unter «Im Büro erledigen», nicht auf «Heute»; nach «Erledigt» ist es weg: %s' % z)
    z = await g.js("()=>{var A=Auth.user,u=newRec('benutzer',{name:'Luca Probe',role:'mitarbeiter'});Auth.user={id:u.id,name:u.name,role:'mitarbeiter'};try{ozDialog('1');feiertageDialog();return !!document.getElementById('scrim')}finally{Auth.user=A;closeDialog()}}"); soll(z is False, 'Öffnungszeiten und Feiertage ändert nur der Admin'); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
PX246 = "()=>pxZeiten(__u).map(r=>[r.a,r.von,r.bis||'',r.st||'',r.weg?1:0].join(' ').trim())"
async def pikett246(neu):
    'Extrastunden und Pikett (2.46): eigener Wert für Kunde und Mitarbeiter, Pikett mit Datum und Uhrzeit, Warnung am Tag davor; Extrastunden zählen erst nach der Genehmigung; ändern geht auch, während die Uhr läuft, und der andere erfährt es'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; await pg.set_viewport_size({'width': 400, 'height': 1000})
    async def klick(sel, warte=450): await g.js(DRUECK, sel); await pg.wait_for_timeout(warte)
    async def als(wer, sub=''): await g.js("([w,s])=>{Auth.user=w==='ich'?__ich:{id:__u,name:'Luca Beispiel',role:'mitarbeiter'};closeDialog();S.stack=[];S.view='home';S.tab='dash';if(s)navTo('admin',{admSub:s});else render()}", [wer, sub]); await pg.wait_for_timeout(450)
    await g.js("()=>{var s=settings();s.bedarf=Object.assign({},s.bedarf||{},{zeit:true});s.ansaetze=[120,150];s.zeitOk=1;saveSettings(s);feiertag=()=>'';window.__ich=Auth.user;window.__u=newRec('benutzer',{name:'Luca Beispiel',role:'mitarbeiter',active:true,arbeitstage:[0,1,2,3,4,5,6]}).id;window.__loeschSek=0}"); await als('ich', 'pikett')
    await klick('[data-act="pk-neu"]'); await g.js("()=>{var h=todayISO();document.getElementById('pkU').value=__u;document.getElementById('pkVD').value=ktrIsoPlus(h,1);document.getElementById('pkBD').value=ktrIsoPlus(h,4);pkTip()}"); await klick('#scrim [data-act="pk-ok"]')
    await g.js("()=>zgsDialog('pikett')"); await pg.select_option('#zgskA', 'pct'); await pg.fill('#zgskW', '50'); await pg.select_option('#zgsmA', 'pct'); await pg.fill('#zgsmW', '25'); await pg.select_option('#zgsbA', 'tag'); await pg.fill('#zgsbW', '50'); await klick('#scrim [data-act="zgs-ok"]')
    z = await g.js("()=>{var v=zgsSet('pikett');return [v.k.a,v.k.w,v.m.w,v.b.a,v.b.w,pkDienste(__u).length]}"); await als('u'); h = await g.js("()=>[...document.querySelectorAll('.pkh')].map(x=>x.innerText.replace(/\\s+/g,' ')).join(' ')"); soll(z == ['pct', 50, 25, 'tag', 50, 1] and 'Pikett' in h, 'Kunde zahlt 50 %% mehr, der Mitarbeiter bekommt 25 %%; er sieht es am Tag davor: %s «%s»' % (z, h[:120]))
    # Extrastunden von Hand: zählen erst nach der Genehmigung; der Admin lehnt das Löschen ab
    NEU = "()=>pxDialog(null,__u,curMonat())"; M = "()=>{var o=pxMonat(__u,curMonat());return [Object.values(o.min).reduce((a,b)=>a+b,0),o.wart?1:0]}"
    await g.js(NEU); await pg.wait_for_timeout(350); await g.js("()=>{document.getElementById('pxV').value='00:05';document.getElementById('pxB').value='00:35'}"); await klick('#scrim [data-act="px-ok"]'); a = [await g.js(PX246), await g.js(M)]; await als('ich', 'pikett'); b = await g.js("()=>broZeilen().filter(x=>x.act==='px-warten').length"); await klick('#pxWarten [data-act="px-auf"]'); await klick('#scrim [data-act="px-ok"]'); c = [await g.js(PX246), await g.js(M)]
    soll(a == [['extra 00:05 00:35 wart 0'], [0, 1]] and b == 1 and c[1] == [30, 0], 'Von Hand eingetragen wartet es und steht beim Admin im Büro; erst danach zählen 30 Minuten: %s %s %s' % (a, b, c))
    await als('u'); await g.js("()=>pxDialog(pxZeiten(__u)[0])"); await pg.wait_for_timeout(350); await klick('#scrim [data-act="px-weg"]'); await pg.wait_for_timeout(300); await klick('#dlgOk'); a = [await g.js(PX246), await g.js(M)]; await als('ich', 'pikett'); await klick('#pxWarten [data-act="px-auf"]'); await klick('#scrim [data-act="px-nein"]'); c = [await g.js(PX246), await g.js(M)]; soll(a[0][0].endswith(' 1') and a[1][0] == 30 and c[0][0].endswith(' 0') and c[1][0] == 30, 'Löschen schlägt der Mitarbeiter nur vor; bis zum Entscheid gilt der alte Stand: %s %s' % (a, c))
    # Während die Uhr läuft ändert der Admin den Beginn; der Mitarbeiter sieht es und bestätigt «Gesehen»
    await als('u'); z = await g.js("()=>{zePunch('kommen',todayISO());var d=new Date(Date.now()-5*6e4),v=pad2(d.getHours())+':'+pad2(d.getMinutes());return isoOf(d.getTime())===todayISO()?v:''}")
    if z:
        await als('ich'); await g.js("()=>zeEditDialog(todayISO(),__u)"); await pg.wait_for_timeout(350); await pg.fill('#zeBeginn', z); await klick('#scrim [data-act="ze-day-save"]', 600); await als('u'); t = await g.js("()=>[...document.querySelectorAll('.aek')].map(x=>x.innerText.replace(/\\s+/g,' ')).join(' ')"); y = await g.js("()=>[zeDay(zeRec(__u,curMonat()),todayISO()).beginn,zeHeute(__u).st]"); await klick('.aek [data-act="zk-gesehen"]'); soll(y == [z, 'arbeit'] and z in t and not await g.js("()=>document.querySelectorAll('.aek').length"), 'Der Admin ändert, während die Uhr läuft; sie läuft weiter, und der Mitarbeiter sieht es: %s «%s»' % (y, t[:120]))
    # Rechnung: Zuschlag als eigene Zeile, Pauschale, eigener Ansatz; Garantie bleibt gratis
    z = await g.js("""()=>{var k=newRec('kunde',{nachname:'Muster'}),a=newRec('auftrag',{kundeId:k.id,art:'service',status:'offen',nr:'A-10001',docs:[]}),t=Date.now(),e=newRec('einsatz',{auftragId:a.id,type:'SF',status:'erledigt',nr:1,f:{},termin:{datum:todayISO(),zeit:'19:00'},zeit:{segs:[{start:t-54e5,stop:t,uid:__u}],ansatz:120}});
      function P(){return quellZeilen(a).map(x=>[x.text.replace(/^.* · /,''),x.menge,x.preis].join('|'))}var o=[P().length];e.zus={a:'pikett'};o.push(P());e.zus={a:'pikett',k:{a:'pau',w:180,i:1}};o.push(P());e.zus={a:'extra',k:{a:'satz',w:160}};o.push(P());return o}"""); soll(len(z[1]) == z[0] + 1 and 'Zuschlag Pikett 50 %|1.5|60' in z[1] and 'Pauschale Pikett|1|180' in z[2] and len(z[2]) == z[0] and any(x.endswith('|1.5|160') for x in z[3]), 'Auf der Rechnung: Zuschlag als eigene Zeile, Pauschale statt Stunden, eigener Ansatz: %s' % z); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
LOHN246 = """()=>{var s=settings(),c=curMonat(),m=lbPlus(c,-1);s.land='CH';s.bedarf=Object.assign({},s.bedarf||{},{zeit:true});saveSettings(s);feiertag=()=>'';var u=newRec('benutzer',{name:'Luca Beispiel',role:'mitarbeiter',active:true}),v=newRec('benutzer',{name:'Mia Muster',role:'mitarbeiter',active:true});window.__u=u.id;window.__v=v.id;window.__m=m;
  perSichern(u.id,p=>{p.P={geb:'1992-05-14',ahv:'756.0000.0000.02',ein:'2024-03-01',funk:'Servicetechniker',std:'42',lo_nbu:'1,2',lo_bvg:'285',lo_kz:'215'};p.L=[{id:'a',ab:'2024-03',art:'monat',betrag:6000,tag:25,d13:false}]});perSichern(v.id,p=>{p.P={geb:'1988-02-02',ein:'2024-06-01'};p.L=[{id:'b',ab:'2024-06',art:'stunde',betrag:34,tag:25,fer:8.33,d13:false}]});
  newRec('pikett',{art:'zeit',userId:u.id,d:m+'-04',a:'extra',von:'18:00',bis:'20:00',n:'',st:''});newRec('pikett',{art:'zeit',userId:u.id,d:m+'-05',a:'extra',von:'18:00',bis:'20:00',n:'',st:'wart',hand:1});
  newRec('spese',{userId:u.id,userName:u.name,datum:m+'-03',monat:m,kategorie:'verpflegung',betrag:24.5,text:'Mittagessen'});newRec('spese',{userId:u.id,userName:u.name,datum:m+'-12',monat:m,kategorie:'fahrt',betrag:38,text:'Fahrt'});
  var z=newRec('zeiterf',{id:zeId(v.id,m),userId:v.id,ym:m,days:{}});['02','03'].forEach(d=>{z.days[m+'-'+d]={beginn:'08:00',ende:'12:00'}});touch(z,{now:true})}"""
async def lohn246(neu):
    'Lohnblatt (2.46): Lohn, Extrastunden, Zuschlag und Spesen kommen aus der App, die Abzüge rechnet sie; was fehlt, trägt der Admin von Hand ein; abgeschlossen ändert sich nichts mehr; Mitarbeitende sehen nichts davon'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; await g.js("w=>bilSetup(w,w,'')", WARTWORT); await g.js(LOHN246)
    async def klick(sel, warte=450): await g.js(DRUECK, sel); await pg.wait_for_timeout(warte)
    r = lambda x: round(x * 100 + 1e-9) / 100; satz = 6000 * 12 / 52 / 42; L = r(6000 + r(2 * satz) + r(2 * satz * .25)); ab = [r(L * .053), r(L * .011), r(L * .012), 285]; br = r(L + 215); net = r(br - sum(ab)); aus = r(net + 62.5)
    z = await g.js("()=>{var B=lbRechne(__u,__m),b=k=>(B.Z.filter(z=>z.k.split(':')[0]===k)[0]||{}).b;return [b('lohn'),b('x'),b('z'),b('ahv'),b('alv'),b('nbu'),b('bvg'),b('kz'),b('sp'),B.S.brutto,B.S.netto,B.S.aus]}")
    soll(z == [6000, r(2 * satz), r(2 * satz * .25)] + ab + [215, 62.5, br, net, aus], 'Gleich von Hand nachgerechnet; nicht genehmigte Extrastunden fehlen: %s' % z)
    z = await g.js("()=>{var B=lbRechne(__v,__m),b=k=>(B.Z.filter(z=>z.k.split(':')[0]===k)[0]||{}).b;return [b('std'),b('fer')]}"); soll(z == [272, 22.66], 'Stundenlohn: 8 Stunden zu 34.00 und 8,33 %% Ferienzuschlag: %s' % z)
    # Seite und Blatt: eine Zeile von Hand, ein Bonus, abschliessen
    await g.js("()=>{S.stack=[];S.view='home';LB.ym=__m;navTo('admin',{admSub:'lohn'})}"); await pg.wait_for_timeout(450); await klick('[data-act="lb-auf"][data-u]'); await klick('[data-act="lb-zeile"][data-k="kz"]'); await pg.fill('#lbB', '230'); await klick('[data-act="lb-zok"]'); await klick('[data-act="lb-neu"]'); await pg.fill('#lbB', '500'); await klick('[data-act="lb-nok"]')
    z = await g.js("()=>{var B=lbRechne(__u,__m);return [B.S.brutto,B.Z.filter(z=>z.k==='kz').map(z=>[z.b,z.h])]}"); soll(z == [r(br + 15 + 500), [[230, 1]]], 'Von Hand geändert und ein Bonus dazu: %s' % z); await klick('[data-act="lb-fest"]', 700); v = await g.js("()=>[lbRec(__u,__m).st,lbRechne(__u,__m).S.aus]")
    z = await g.js("()=>{newRec('spese',{userId:__u,datum:__m+'-28',monat:__m,kategorie:'fahrt',betrag:99,text:'später'});perSichern(__u,p=>{p.L[0].betrag=7000});var n=lbRechne(__u,lbPlus(__m,1)).Z.map(z=>z.k.split(':')[0]);return [lbRechne(__u,__m).S.aus,lbRechne(__u,__m).fest]}"); soll(v[0] == 'fest' and z == [v[1], 1], 'Abgeschlossen: neuer Lohn und neue Spesen ändern das Blatt nicht: %s %s' % (v, z))
    # versiegelt gespeichert, nur der Admin; PDF für Monat, Jahr und Firma
    z = await g.js("""async()=>{var R=[];for(var f of [()=>lbPdf(__u,__m),()=>lbPdfJahr(__u,+__m.slice(0,4)),()=>lbPdfFirma(+__m.slice(0,4)),()=>buildZeitPdf(__u,__m)]){var d=await PDFLib.PDFDocument.load(await f());R.push(d.getPageCount()>0)}return [R,recs('lohnblatt').every(r=>!r.Z&&!r.S&&!r.H)]}"""); soll(z == [[True] * 4, True], 'PDF für Monat, Jahr, Firma und Stundenblatt; die Beträge liegen nicht offen in den Daten: %s' % z)
    z = await g.js("()=>{var A=Auth.user;closeDialog();Auth.user={id:__u,name:'Luca Beispiel',role:'mitarbeiter'};try{lbDialog(__u,__m);return [!!document.getElementById('lbIn'),lbSeiteHTML()]}finally{Auth.user=A}}"); soll(z == [False, ''], 'Mitarbeitende öffnen kein Lohnblatt: %s' % z); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
async def laender246(neu):
    'Ostafrika (2.46): Tansania, Sansibar, Kenia, Uganda, Ruanda, Burundi und DR Kongo mit Währung, Steuersätzen, Lohnabzügen und Steuerquittung auf der Rechnung; Dokumente auf Suaheli'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; await g.js("w=>bilSetup(w,w,'')", WARTWORT)
    await g.js("()=>{window.__u=newRec('benutzer',{name:'Amina Mfano',role:'mitarbeiter',active:true}).id;perSichern(__u,p=>{p.P={geb:'1995-03-03',ein:'2024-01-01',std:'45'};p.L=[{id:'a',ab:'2024-01',art:'monat',betrag:1500000,tag:28,d13:false}]})}"); R = {}
    for l in ('TZ', 'XZ', 'KE', 'UG', 'RW', 'BI', 'CD'): R[l] = await g.js("l=>{var s=settings();s.land=l;s.waehrung=LAND_CUR[l];s.mwst=LAND_SATZ[l];delete s.mwstSaetze;saveSettings(s);CURC.at=0;ZSC.v=null;var B=lbRechne(__u,'2027-01');return [CUR(),+s.mwst,curFD(CUR()),B.Z.filter(z=>z.g==='A').map(z=>[z.k,z.b]),B.S.netto,twGibt(l)?1:0]}", l)
    soll([R[l][:2] for l in R] == [['TZS', 18], ['TZS', 15], ['KES', 16], ['UGX', 18], ['RWF', 18], ['BIF', 18], ['CDF', 16]], 'Währung und Steuersatz: %s' % {l: R[l][:3] for l in R})
    soll(R['TZ'][3] == [['nssf', 150000], ['paye', 233000]] and R['TZ'][4] == 1117000 and dict(R['KE'][3])['nssf'] == 6480 and abs(dict(R['KE'][3])['paye'] - 460302.85) < .01 and dict(R['RW'][3])['paye'] == 414000, 'Abzüge wie von Hand gerechnet: TZ %s, KE %s, RW %s' % (R['TZ'][3], R['KE'][3], R['RW'][3]))
    await g.js("""()=>{var s=settings();s.land='TZ';s.waehrung='TZS';s.mwst=18;s.telcc='255';saveSettings(s);CURC.at=0;ZSC.v=null;var k=newRec('kunde',{anrede:'Frau',vorname:'Eva',nachname:'Muster',ort:'Arusha',sprache:'sw'}),a=newRec('auftrag',{kundeId:k.id,art:'service',status:'abgeschlossen',nr:'A-10001',docs:[]}),t=Date.now();newRec('einsatz',{auftragId:a.id,type:'SF',status:'erledigt',nr:1,f:{},termin:{datum:todayISO(),zeit:'09:00'},zeit:{segs:[{start:t-54e5,stop:t}],ansatz:90000}});window.__a=a.id;ensureRechnung(a);a.rechnung.versandtAt=Date.now();a.rechnung.versandt=Date.now();touch(a,{now:true});S.stack=[];go('auftrag',{id:a.id,asec:'rech'})}"""); await pg.wait_for_timeout(600)
    z = await g.js("()=>[!!document.getElementById('stqKarte'),stqFehlt().length,['https://verify.tra.go.tz/AB12CD34_102030','12345-ABC'].map(stqAusQr).map(o=>o.nr)]"); await g.js(DRUECK, '[data-act="stq-auf"]'); await pg.wait_for_timeout(400); await pg.fill('#stqN', '03TZ123456'); await pg.fill('#stqC', 'A7K9'); await g.js(DRUECK, '[data-act="stq-ok"]'); await pg.wait_for_timeout(500)
    y = await g.js("async()=>{var a=rec(__a),t=[];var alt=PDFLib.PDFPage.prototype.drawText;PDFLib.PDFPage.prototype.drawText=function(x){t.push(String(x));return alt.apply(this,arguments)};try{await exRechnungBytes(a,kundeOf(a))}finally{PDFLib.PDFPage.prototype.drawText=alt}t=t.join(' ');return [stqFehlt().length,/03TZ123456/.test(t),/Ankara|ANKARA/.test(t),/Rechnung/.test(t),anredeZeile(kundeOf(a),'sw'),datumLang('2027-03-08','sw')]}")
    soll(z[:2] == [True, 1] and z[2][0].startswith('AB12CD34') and y == [0, True, True, False, 'Mpendwa Bi. Muster', '8 Machi 2027'], 'Steuerquittung fehlt, wird eingetragen und steht auf der Rechnung, diese ganz auf Suaheli: %s %s' % (z, y))
    z = await g.js("()=>{var s=settings();s.land='CH';s.waehrung='CHF';s.mwst=8.1;saveSettings(s);CURC.at=0;ZSC.v=null;S.stack=[];go('auftrag',{id:__a,asec:'rech'});return [!!document.getElementById('stqKarte'),stqFehlt().length]}"); soll(z == [False, 0], 'In der Schweiz steht nichts davon: %s' % z); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
SENDE246 = "async()=>{closeDialog();__F=[];await QRS.sendFile(abgZiel());var o=[];for(var f of __F)o.push(...await Promise.all(f.map(async x=>[x.name,await x.text()])));return o}"
LADE246 = "async F=>{await QRS.loadFiles(F.map(x=>new File([x[1]],x[0],{type:'text/plain'})));var t=(document.querySelector('#scrim')||{innerText:''}).innerText.replace(/\\s+/g,' ');closeDialog();await Local.flushAll();return t}"
STAND246 = "()=>{var o={};Store.cases.forEach(c=>{if(/^(kunde|auftrag|einsatz|pikett|benutzer)$/.test(c.kind))o[c.id]=c.deleted?'weg':miText(miSicht(c))});return miText(o)}"
async def hand246(neu):
    'Abgleich ohne Server (2.46): die goldene Zeile sagt, wann zuletzt und wie viel wartet; eine Datei für alle; drei Geräte senden gleichzeitig, Dateien gehen verloren, kommen doppelt oder beschädigt; am Ende haben alle dasselbe; Entscheide stehen gleich nach dem Empfangen da'
    a = await neu(); await a.firma_gruenden(); await a.js(FIRMA_DA); await a.js("()=>{var k=newRec('kunde',{nachname:'Muster',ort:'Bern'});newRec('auftrag',{nr:'A-1',kundeId:k.id,art:'service',status:'offen',docs:[],notizen:[]});newRec('benutzer',{name:'Luca Testmann',role:'mitarbeiter'})}"); d = await sichern(a); G = [a] + [await aus_backup(neu, d, a.code) for _ in range(2)]
    for i, g in enumerate(G): await g.js("n=>{lsSet('servicemappe.devName','Gerät '+n);closeDialog();window.__F=[];navigator.canShare=()=>true;navigator.share=async o=>{__F.push(o.files)};S.view='home';S.stack=[];S.tab='dash';render()}", 'ABC'[i])
    async def arbeit(g, i, r): await g.js("async([i,r])=>{var a=recs('auftrag').filter(x=>x.nr==='A-1')[0];a.notizen=(a.notizen||[]).concat([{id:'n'+i+r,at:Date.now(),by:'g'+i,type:'notiz',text:'Notiz '+i+'-'+r}]);a['feld'+i]='r'+r;touch(a,{now:true});newRec('kunde',{nachname:'K'+i+'-'+r});await Local.flushAll()}", [i, r])
    for i, g in enumerate(G): await arbeit(g, i, 0)
    await a.pg.wait_for_timeout(500); z = await a.js("()=>{abSetzen();var z=document.getElementById('abZ');return z?[z.dataset.s!=='',z.innerText.replace(/\\s+/g,' '),getComputedStyle(z).borderTopWidth,!!z.querySelector('[data-act=\"ab-senden\"]')]:null}"); soll(z and z[0] and 'neu' in z[1] and z[2] == '2px' and z[3], 'Goldene Zeile mit Anzahl und «Senden»: %s' % z)
    z = await a.js("()=>{var u=recs('benutzer').filter(x=>x.name==='Luca Testmann')[0];newRec('kaleintrag',{datum:todayISO(),zeit:'',text:'Ersatzteile abholen',fuer:u.id,erledigt:false});abSetzen();var z=document.getElementById('abZ');return [z.dataset.s,z.innerText.replace(/\\s+/g,' ')]}"); soll(z[0] == 'auf' and 'für Luca Testmann' in z[1], 'Ein Kalendereintrag für Luca: die Zeile nennt ihn: %s' % z)
    P = [await g.js(SENDE246) for g in G]; await a.js(LADE246, P[1] + P[1] + P[2]); await G[1].js(LADE246, P[2]); await G[2].js(LADE246, P[1])   # die Datei von A geht bei B und C verloren, bei A kommt eine doppelt
    for i, g in enumerate(G): await arbeit(g, i, 1)
    P = [await g.js(SENDE246) for g in G]; q = P[2][0]; halb = [q[0].replace('.txt', '_halb.txt'), q[1][:len(q[1]) // 2]]; fremd = [q[0].replace('.txt', '_kaputt.txt'), re.sub(r'Versand: \S+', 'Versand: fremd1', halb[1])]; t = await a.js(LADE246, [halb, fremd] + P[1] + P[2]); da = await a.js("()=>recs('kunde').filter(k=>/^K[12]-1$/.test(k.nachname)).length"); soll(da == 2 and '_kaputt' in t and '_halb' not in t, 'Halb geladen und nochmals ganz: die ganze zählt. Eine beschädigte hält die anderen nicht auf und wird mit Namen genannt: %s «%s»' % (da, t[:150])); await G[1].js(LADE246, P[0] + P[2]); await G[2].js(LADE246, P[0] + P[1])
    for n in range(4):
        S_ = [await g.js(STAND246) for g in G]
        if len(set(S_)) == 1 and n: break
        P = [await g.js(SENDE246) for g in G]
        for j, g in enumerate(G): await g.js(LADE246, [f for i in range(3) if i != j for f in P[i]])
    z = await a.js("()=>{var a=recs('auftrag').filter(x=>x.nr==='A-1')[0];return [a.notizen.length,a.feld0,a.feld1,a.feld2,recs('kunde').filter(k=>/^K/.test(k.nachname)).length]}"); soll(len(set(S_)) == 1 and z == [6, 'r1', 'r1', 'r1', 6], 'Alle drei haben dasselbe, nichts ging verloren: %s' % z)
    P = [await g.js(SENDE246) for g in G]
    for j, g in enumerate(G): await g.js(LADE246, [f for i in range(3) if i != j for f in P[i]])
    z = [await g.js("()=>[abNeu().n,Math.max(...abgPeers().map(e=>abOffenFuer(e.id)))]") for g in G]; soll(all(x == [0, 0] for x in z), 'Danach wartet nirgends mehr etwas: %s' % z)
    # Der Mitarbeiter trägt Extrastunden ein; beim Admin stehen sie gleich im Fenster «Empfangen» zum Entscheiden
    await G[1].js("async()=>{var u=recs('benutzer').filter(x=>x.name==='Luca Testmann')[0];newRec('pikett',{art:'zeit',userId:u.id,d:todayISO(),a:'extra',von:'00:05',bis:'00:35',st:'wart',hand:1});await Local.flushAll()}"); F = await G[1].js(SENDE246)
    z = await a.js("async F=>{await QRS.loadFiles(F.map(x=>new File([x[1]],x[0],{type:'text/plain'})));var b=document.querySelector('#abE [data-act=\"ab-ja\"]');if(!b)return [0];b.click();await new Promise(r=>setTimeout(r,500));return [1,recs('pikett').filter(r=>r.art==='zeit').map(r=>r.st).join(),document.querySelectorAll('#abE [data-act=\"ab-ja\"]').length]}", F); soll(z[0] == 1 and z[1] in ('ok', '') and z[2] == 0, 'Gleich nach dem Empfangen genehmigt: %s' % z); soll(not any(g.fehler for g in G), 'Keine Programmfehler: %s' % [g.fehler[:2] for g in G])
async def postfach246(neu):
    'Abgleich über ein E-Mail-Postfach (2.46): einmal Adresse und Passwort, danach gleichen sich alle Geräte von selbst ab; im Postfach liegt nur Verschlüsseltes; falsches Passwort klar gemeldet; ausgeschaltet geht es wieder von Hand'
    from postfach import Postfach, Leitung
    a = await neu(); await a.firma_gruenden(); await a.js(FIRMA_DA); pg = a.pg; P = await Postfach(grenze=4).start(); await Leitung(P).an(pg)
    await a.js("()=>{window.__k=newRec('kunde',{nachname:'Geheimrat',ort:'Bern'}).id;for(var i=0;i<20;i++)newRec('kunde',{nachname:'Kunde '+i});newRec('benutzer',{name:'Luca Testmann',role:'mitarbeiter'})}"); d = await sichern(a); await a.js("()=>{S.stack=[];admSeite('dat','geraete')}"); await pg.wait_for_timeout(600)
    await a.js("p=>{pfSuche=async()=>[{h:'127.0.0.1',o:p,s:'keine'}];PF_PAUSE=150;var c=document.querySelector('#pfCard');if(c.classList.contains('zu'))c.querySelector('h2').click()}", P.port); await pg.wait_for_timeout(500); await pg.fill('#pfA', P.adresse); await pg.fill('#pfP', 'falsch'); await a.js(DRUECK, '[data-act="pf-ok"]'); await pg.wait_for_function("()=>document.querySelector('#pfErr')&&document.querySelector('#pfErr').textContent", timeout=20000); t = await a.js("()=>document.querySelector('#pfErr').textContent"); soll('Passwort' in t and not P.groesse(), 'Falsches Passwort: klare Meldung, nichts abgelegt: %s' % t)
    await pg.fill('#pfP', P.passwort); await a.js(DRUECK, '[data-act="pf-ok"]'); await pg.wait_for_function("()=>pfBereit()&&!SRV.busy&&+lsGet('servicemappe.srvLast')>0", timeout=60000); z = await a.js("()=>[abgAuto(),SRV.fehler||'',document.body.classList.contains('abohne')]"); roh = b''.join(m['roh'] for o in P.ordner.values() for m in o['m'].values()); soll(z == [True, '', False] and len(P.ordner) == 2 and len(roh) > 2000 and b'Geheimrat' not in roh and base64.b64encode(b'Geheimrat')[:10] not in roh, 'Eingerichtet, eigener Ordner im Postfach, kein Name darin lesbar: %s %s' % (z, sorted(P.ordner)))
    B = []
    for n in 'BC': g = await aus_backup(neu, d, a.code); await Leitung(P).an(g.pg); await g.js("([n,p])=>{PF_PAUSE=150;lsSet('servicemappe.devName','Gerät '+n);closeDialog();PF.lok=p}", [n, await a.js("()=>pfFuerEinladung()")]); B.append(g)
    await B[0].js("()=>{newRec('kunde',{nachname:'Von B'})}"); await a.js("()=>{var k=rec(__k);k.ort='Basel';touch(k,{now:true})}"); AB = "async()=>{var t=Date.now();while(SRV.busy&&Date.now()-t<60000)await warteMs(60);await srvAbgleich(true);return SRV.fehler||''}"; f = [await g.js(AB) for g in (a, *B, a, *B, a)]
    z = [await g.js("()=>[recs('kunde').filter(k=>k.nachname==='Von B').length,recs('kunde').filter(k=>k.nachname==='Geheimrat')[0].ort,!!settings().postfach]") for g in (a, *B)]; soll(not any(f) and all(x == [1, 'Basel', True] for x in z), 'Drei Geräte haben dasselbe; der Zugang kommt beim ersten Mal mit: %s %s' % (z, f))
    z = await a.js("async()=>{var s=settings();s.postfach={aus:Date.now()};saveSettings(s);PF.lok=null;pfSchluss();abSetzen();return [abgAuto(),document.body.classList.contains('abohne')]}"); soll(z == [False, True], 'Ausgeschaltet: wieder von Hand, mit der goldenen Zeile: %s' % z); soll(not any(g.fehler for g in (a, *B)), 'Keine Programmfehler: %s' % [g.fehler[:2] for g in (a, *B)])
async def ohneserver246(neu):
    'Ohne Server (2.46): Messenger, Webshop, Online-Termine und Kryptowährungen erscheinen nirgends; beim Server steht kurz, was er übernimmt und was neu dazukommt; ist er eingerichtet, sind sie da'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg
    W = r"""async seiten=>{var SE=eval(seiten),w=ms=>new Promise(r=>setTimeout(r,ms)),R=/Webshop|Onlineshop|WooCommerce|Shopify|Kontaktformular|Online-Termin|Messenger|Briefanger|Kryptow|Bitcoin/,o={},k=newRec('kunde',{nachname:'Beispiel',ort:'Bern'}),a=newRec('auftrag',{nr:'A-1',kundeId:k.id,art:'reparatur',status:'offen',docs:[]});
       for(var p of SE(k.id,a.id)){closeDialog();S.stack=[];p[1]();await w(25);document.querySelectorAll('#app .falt.zu').forEach(c=>c.classList.remove('zu'));document.querySelectorAll('#app details').forEach(d=>d.open=true);var t=(document.querySelector('#app').innerText.split('\n').filter(x=>R.test(x)).slice(0,3));if(t.length)o[p[0]]=t}delRec(a);delRec(k);return [o,navList().map(x=>x[0]).filter(x=>/^(msg|shop)$/.test(x))]}"""
    z = await g.js(W, SCHALTER_SEITEN); rest = {k: v for k, v in z[0].items() if not k.startswith('admin')}; soll(not rest and not z[1], 'Ausserhalb von Admin steht nirgends etwas, das einen Server braucht: %s %s' % (rest, z[1]))
    await g.js("()=>{closeDialog();S.stack=[];admSeite('dat','geraete')}"); await pg.wait_for_timeout(500); t = await g.js("()=>{var c=document.querySelector('#srvCard');c.classList.remove('zu');return c.innerText.replace(/\\s+/g,' ')}"); soll('Das übernimmt der Server' in t and 'Das kommt neu dazu' in t and 'Messenger' in t and 'Webshop' in t and await g.js("()=>!document.querySelector('#fbxCard')"), 'Kurze Zusammenfassung beim Server: %s' % t[:200])
    z = await g.js("()=>{pfServer=()=>true;var o=[braucht('msg'),srvFehltFuer('shop')];return o}"); soll(z == [True, False], 'Mit Server sind sie da: %s' % z); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
# Papierkorb-Knöpfe, die ihre Frage selber stellen (am 1.1.2027 einzeln nachgesehen). Ein neuer gehört in WEG.T (Baustein weg246) oder, mit eigener Frage, hierher
WEG_EIGENE = 'abg-geraet-weg ag-weg anf-clear anlage-del arb-del arch-del boot-remove doc-del e-delete ea-weg eg-loeschen ek-weg et-clear et-del eu-del fb-weg fi-raus fi-weg fi-weg-ok ft-weg gd-um-weg gd-weg gen-wipe k-del kadr-del kas-ab-weg kas-weg kat-del kd-del ke-del kg-del kk-weg kt-del loesch-ausfuehren mk-leeren note-del pak-del per-dat-weg pk-weg probe-weg px-weg rescue-fresh-go reset-ask reset-go rs-go schul-del sp-del stat-weg termin-loeschen u-del unsign vg-del vg-unbezug vk-paydel vz-zdel wipe wipe-ask zt-weg'
async def weg246(neu):
    'Löschen (2.46): Jeder Papierkorb fragt zuerst; «Nein» ändert nichts; nur eine leere Zeile geht ohne Frage weg'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); pg = g.pg; await g.js("w=>bilSetup(w,w,'')", WARTWORT); await g.js(KATL246)
    z = await g.js(r"""async seiten=>{var SE=eval(seiten),w=ms=>new Promise(r=>setTimeout(r,ms)),a=recs('auftrag').filter(x=>x.kundeId)[0],q=document.createElement('div'),M,ohne=[],mit={},T='',tA=toast;toast=function(x){T=String(x);return tA.apply(this,arguments)};q.innerHTML=I.trash;M=q.querySelector('path').getAttribute('d');neuerEinsatz(a,'SF');
       function L(){return [...document.querySelectorAll('#app button[data-act],#scrim button[data-act]')].filter(b=>!b.disabled&&[...b.querySelectorAll('path')].some(p=>p.getAttribute('d')===M))}function auf(){document.querySelectorAll('#app .falt.zu').forEach(c=>c.classList.remove('zu'));document.querySelectorAll('#app details').forEach(d=>d.open=true)}
       var P=SE(a.kundeId,a.id).concat([['kdialog',()=>{navTo('kunden');editKunde(rec(a.kundeId))}],['benutzer',()=>{navTo('admin');userDialog(recs('benutzer')[0])}],['ftag',()=>{navTo('dash');feiertageDialog()}],['kat',()=>{navTo('dash');kkDialog();kkEins('p','Lautsprecher')}],['artikel',()=>{navTo('katalog');kpArtDialog('t1')}]]);
       for(var p of P){async function hin(){try{closeDialog()}catch(e){}S.stack=[];try{p[1]()}catch(e){return false}await w(50);auf();return true}if(!await hin())continue;
         for(var x of [...new Set(L().map(b=>b.dataset.act))]){if(mit[x]||x==='adm-tile')continue;await hin();T='';var b=L().filter(y=>y.dataset.act===x)[0];if(!b)continue;var leer=WEG.T.includes(x)&&wegInhalt(b).leer;b.click();await w(90);var s=document.getElementById('scrim'),ok=!!(s&&(s.querySelector('#wegJa,#dlgOk,input[type=password]')||/\?/.test((s.querySelector('h2')||{textContent:''}).textContent)));if(ok)mit[x]=p[0];else if(!leer&&!/Nur möglich|nicht möglich|geht nicht|zuerst|Zuerst|noch/.test(T))ohne.push(p[0]+' '+x+' '+T)}}
       toast=tA;closeDialog();return [Object.keys(mit),ohne]}""", SCHALTER_SEITEN); soll(len(z[0]) >= 6 and not z[1], 'Jeder Papierkorb, der auf einer Seite steht, fragt (%d Arten): ohne Frage %s' % (len(z[0]), z[1]))
    z = await g.js(r"""L=>{var t=[...document.scripts].map(s=>s.textContent).join('\n'),A=new Set(),m,r=/data-act="([a-z0-9\-]+)"(?:[^<>]|'\+[^<>]*\+')*>'\+I\.trash/g;while(m=r.exec(t))A.add(m[1]);r=/\{act:'([a-z0-9\-]+)'[^{}]*?(?:d:\{[^{}]*\})?[^{}]*?ic:I\.trash/g;while(m=r.exec(t))A.add(m[1]);return [A.size,[...A].filter(a=>!WEG.T.includes(a)&&!L.split(' ').includes(a))]}""", WEG_EIGENE); soll(z[0] > 60 and not z[1], 'Im ganzen Programm gibt es keinen Papierkorb ohne Frage (%d Arten): %s' % (z[0], z[1]))
    z = await g.js("""async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms)),o=[],n=()=>ersatzteile().length;navTo('katalog');o.push(n());var d=document.createElement('button');d.dataset.act='probe';editEt=0;KPF={a:'',k:null};document.querySelector('[data-act="et-all"]').click();await w(400);var k=document.querySelector('[data-act="kp-de"]');if(k){k.click();await w(400)}document.querySelector('#scrim [data-act="et-del"]').click();await w(300);document.querySelector('#scrim [data-act="dlg-close"]').click();await w(300);o.push(n());document.querySelector('#scrim [data-act="et-del"]').click();await w(300);document.getElementById('wegJa').click();await w(400);o.push(n());closeDialog();return o}"""); soll(z == [30, 30, 29], '«Nein» lässt alles stehen, «Ja» löscht genau eines: %s' % z); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
async def kacheln246(neu):
    'Kacheln (2.46): Auf jeder Seite ist nur ein Kasten offen; öffnet man einen anderen, geht der erste zu; die App merkt sich den letzten'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); await g.beispiele(); pg = g.pg; await pg.set_viewport_size({'width': 400, 'height': 900})
    z = await g.js(r"""async seiten=>{var SE=eval(seiten),w=ms=>new Promise(r=>setTimeout(r,ms)),a=recs('auftrag').filter(x=>x.kundeId)[0],viel=[],um=[],n=0;function G(){var M=new Map();document.querySelectorAll('.main .falt').forEach(c=>{if(!c.getClientRects().length)return;var o=kaOrt(c);if(!M.has(o))M.set(o,[]);M.get(o).push(c)});return [...M.values()].filter(L=>L.length>1)}
       for(var p of SE(a.kundeId,a.id)){try{closeDialog()}catch(e){}S.stack=[];p[1]();await w(130);var A=G();if(!A.length)continue;n++;A.forEach(L=>{if(L.filter(c=>!c.classList.contains('zu')).length>1)viel.push(p[0])});
         var L=A[0],zu=L.filter(c=>c.classList.contains('zu'))[0];if(!zu)continue;zu.firstElementChild.click();await w(90);var of=L.filter(c=>c.isConnected&&!c.classList.contains('zu'));if(zu.isConnected&&(of.length!==1||of[0]!==zu))um.push(p[0]+' '+of.length)}return [n,viel,um]}""", SCHALTER_SEITEN)
    soll(z[0] >= 6 and not z[1] and not z[2], 'Auf %d Seiten geprüft; mehr als einer offen: %s; nach dem Öffnen eines anderen: %s' % (z[0], z[1], z[2])); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:3])
async def zahlen247(neu):
    'Noch zu bezahlen und Mit der Bank abgleichen: Rechnungen, Löhne, Spesen und MWST stehen getrennt von den Ständen; abgehakt ist gebucht und weg; ein Kalendereintrag für jemanden steht nur bei dieser Person und beim Admin'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; await g.js("()=>bilOeffnen(null,true)"); await pg.wait_for_timeout(900); await g.js("()=>{try{closeDialog()}catch(e){}}")
    z = await g.js("""()=>{var s=settings(),h=todayISO(),vm=ktrIsoPlus(curMonat()+'-01',-1).slice(0,7),C={k:buKonten(bilKMap())};s.mwst=8.1;s.bedarf=Object.assign({},s.bedarf||{},{geld:true,spesen:true,zeit:true});s.iban='CH9300762011623852957';s.geld={k:[{id:'k1',n:'Geschäftskonto',iban:s.iban,z:['ein','lief']},{id:'k2',n:'Lohnkonto',iban:'CH5604835012345678009',z:['lohn','steuer'],lk:'1021'}]};saveSettings(s);
      var d=new Date(),u=newRec('benutzer',{name:'Luca Beispiel',role:'user',active:true}),w=newRec('benutzer',{name:'Mia Muster',role:'user',active:true}),q=isoOf(new Date(d.getFullYear(),Math.floor(d.getMonth()/3)*3,0,12).getTime()),z1=[],z2=[];
      buZ(z1,'4200',100000,'s');buZ(z1,'1170',8100,'s');buZ(z1,C.k.kred,108100,'h');bilBuchungErzeugen({datum:q,text:'Ware',beleg:'R-77',z:z1,kred:{name:'Muster Grosshandel AG',nr:'R-77',fael:ktrIsoPlus(h,10)}});buZ(z2,'1100',216200,'s');buZ(z2,'3400',200000,'h');buZ(z2,'2200',16200,'h');bilBuchungErzeugen({datum:q,text:'Rechnung',beleg:'1',z:z2});
      newRec('spese',{userId:w.id,userName:w.name,datum:vm+'-05',monat:vm,kategorie:'verpflegung',betrag:24.5,text:'Mittag'});newRec('spese',{userId:u.id,userName:u.name,datum:vm+'-05',monat:vm,kategorie:'verpflegung',betrag:60,text:'Im Lohnblatt'});bilSave(bilNew('lohnblatt',{uid:u.id,name:u.name,ym:vm,st:'fest',H:{},N:[],S:{brutto:5000,netto:4300,sp:60,x:0,aus:4360},cur:CUR()}));
      newRec('kaleintrag',{datum:h,zeit:'',text:'Nur für Luca',fuer:u.id,erledigt:false});newRec('kaleintrag',{datum:h,zeit:'10:00',text:'Für alle',erledigt:false});window.__u=u.id;window.__w=w.id;return [zbListe().map(x=>[x.a,x.c]),gdKonten().map(k=>gdStand(k.id))]}""")
    soll(z[0] == [['l', 108100], ['w', 436000], ['s', 2450], ['m', 8100]], 'Lieferant, Lohn samt Spesen, Spesen ohne Lohnblatt, MWST bis zum letzten Quartal: %s' % z[0]); await g.js("()=>{S.stack=[];navTo('geld')}"); await pg.wait_for_timeout(500); t = await g.js(TEXT246, '#zbKarte'); soll('5’546.50' in t.replace("'", '’') and 'Zählt nicht zu den Ständen' in t, 'Eigener Kasten, klar getrennt: «%s»' % t[:120])
    await g.js("()=>zbDialog('l')"); await pg.wait_for_timeout(250); a = await g.js("()=>document.querySelector('#scrim [data-act=\"zb-ok\"]').disabled"); await g.js("()=>document.querySelectorAll('#scrim [data-zb]').forEach((x,i)=>{if(i!==2)x.click()})"); b = await g.js("()=>document.querySelector('#scrim [data-act=\"zb-ok\"]').innerText"); await g.js(DRUECK, '#scrim [data-act="zb-ok"]'); await pg.wait_for_timeout(700)
    z = await g.js("()=>[zbListe().map(x=>x.a),buAktiv().slice(-3).map(r=>(r.z||[]).map(l=>l.k+(l.s?'S'+l.s:'H'+l.h)).join('/')),buOffeneLief().length]"); soll(a and '5’522.00' in b.replace("'", '’') and z == [['s'], ['2000S1081/1020H1081', '5000S4300/2210S60/1021H4360', '2201S81/1021H81'], 0], 'Abgehakt ist gebucht, vom richtigen Konto; nur was nicht abgehakt ist, bleibt: %s «%s»' % (z, b))
    H = "()=>{var h=kalHeuteHTML();return [/Nur für Luca/.test(h),/Für alle/.test(h),(h.match(/ke-fertig/g)||[]).length]}"; z = [await g.js(H)]
    for i in ('__u', '__w'): z.append(await g.js("i=>{var a=Auth.user;Auth.user=rec(window[i]);try{return (%s)()}finally{Auth.user=a}}" % H, i))
    soll(z == [[True, True, 2], [True, True, 2], [False, True, 1]], 'Kalendereintrag für Luca: beim Admin und bei ihm, nicht bei Mia: %s' % z); await g.js("()=>{S.stack=[];navTo('dash')}"); await pg.wait_for_timeout(300); await g.js(DRUECK, '.main [data-act="ke-fertig"]'); await pg.wait_for_timeout(300); soll(await g.js("()=>recs('kaleintrag').filter(k=>k.erledigt).length") == 1, '«Erledigt» mit einem Tipp'); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:2]); await g.aus()

async def ruecknahme247(neu):
    'Rücknahme im Laden nur mit gültigem Garantiebeleg, unter Vorbehalt: Auftrag, Entscheid später, E-Mail mit Standardtext, Rückzahlung bei «Noch zu bezahlen», Lager im Auftrag; Annahmeschein per E-Mail; Vorlagen in 33 Sprachen'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg
    async def kl(s, w=350): await g.js(DRUECK, s); await pg.wait_for_timeout(w)
    await g.js("""()=>{var s=settings();s.mwst=8.1;s.bedarf=Object.assign({},s.bedarf||{},{laden:true,werkstatt:true,geld:true,mail:true});saveSettings(s);var k=newRec('kunde',{anrede:'Frau',vorname:'Laura',nachname:'Beispiel',strasse:'Musterweg 3',plz:'8400',ort:'Winterthur',email:'laura@firma.example'});newRec('auftrag',{nr:'V-77',kundeId:k.id,art:'verkauf',status:'offen',docs:[],rechnung:{nr:'R-77',positionen:[{text:'Funklautsprecher F1',artnr:'4711',menge:1,einheit:'Stk.',preis:290,mw:'inkl'},{text:'Anfahrt',menge:1,einheit:'Pauschal',preis:60,mw:'inkl'}]}});
      var w=newRec('auftrag',{nr:'A-78',kundeId:k.id,art:'reparatur',status:'offen',docs:[],geraete:[{name:'Verstärker V2',sn:'V2-4711'}],anfrage:{text:'Geht nach zehn Minuten aus.',at:Date.now(),von:'Admin'}}),e=neuerEinsatz(w,'WR',{datum:todayISO(),zeit:''},'laufend');e.f.eingang_gebracht=true;e.f.zubehoer='Fernbedienung';touch(e);window.__w=w.id;S.stack=[];navTo('dash');newDialog()}"""); await pg.wait_for_timeout(400); await kl('#scrim [data-act="rn-neu"]'); await pg.fill('#rnQ', 'laura funk'); await pg.wait_for_timeout(200); await kl('#scrim [data-act="rn-wahl"]')
    z = await g.js("()=>[document.getElementById('rnA').value,document.getElementById('rnB').value]"); await pg.select_option('#rnG', 'Transportschaden'); await pg.wait_for_timeout(200); t = await g.js("()=>document.getElementById('rnT').innerText"); await kl('#scrim [data-act="rn-ok"]'); f = await g.js("()=>[document.getElementById('rnErr').textContent,recs('auftrag').filter(a=>a.rn).length]"); soll(z == ['Funklautsprecher F1', '290.00'] and 'selbst direkt der Post' in t and 'Garantiebeleg' in f[0] and f[1] == 0, 'Kauf gefunden, Hinweis zum Transportschaden, ohne Garantiebeleg geht nichts: %s %s' % (z, f))
    await pg.check('#rnC'); await kl('#scrim [data-act="rn-ok"]', 700); z = await g.js("()=>{var a=recs('auftrag').filter(a=>a.rn)[0];window.__r=a.id;return [S.view,a.rn.st,a.rn.c,a.rn.nr,a.rn.g,zbListe().length,document.querySelector('.main').innerText.indexOf('Wird der Kaufpreis zurückbezahlt?')>0]}"); soll(z == ['auftrag', 'offen', 29000, '4711', 'Transportschaden', 0, True], 'Auftrag unter Vorbehalt, der Entscheid steht noch aus: %s' % z)
    await kl('.main [data-act="rn-ja"]', 1100); z = await g.js("()=>[document.getElementById('kmTo').value,document.getElementById('kmBody').value]"); soll(z[0] == 'laura@firma.example' and 'CHF 290.00' in z[1] and 'IBAN' in z[1] and 'Musterweg 3, 8400 Winterthur' in z[1] and '8 Tage' in z[1] and '{' not in z[1], 'E-Mail fragt nach Konto und Adresse, mit der Frist der Post: «%s»' % z[1][:160].replace('\n', ' '))
    await g.js("()=>{try{closeDialog()}catch(e){}bilOeffnen(null,true)}"); await pg.wait_for_timeout(900); await g.js("()=>{try{closeDialog()}catch(e){}S.stack=[];navTo('geld');zbDialog('r');document.querySelectorAll('#scrim [data-zb]').forEach(x=>x.click());zbOk()}"); await pg.wait_for_timeout(600); z = await g.js("()=>{var a=rec(__r),b=buAktiv().slice(-1)[0],v=lagerZahl('4711')||0;S.stack=[];go('auftrag',{id:__r,asec:'ueb'});return [a.rn.bez===todayISO(),(b.z||[]).map(l=>l.k+(l.s?'S'+l.s:'H'+l.h)).join('/'),zbListe().length,v]}"); await pg.wait_for_timeout(500); await kl('.main [data-act="rn-lager"]'); z.append(await g.js("()=>lagerZahl('4711')")); soll(z == [True, '3200S268.27/2200S21.73/1020H290', 0, 0, 1], 'Abgehakt: Rückzahlung mit MWST gebucht, danach an Lager: %s' % z)
    z = await g.js("""()=>{var a=rec(__r),F=[],n=0;a.rn.st='ja';Object.keys(KM_SP).concat(['de']).filter((x,i,L)=>L.indexOf(x)===i).forEach(l=>{['annahme','rn_annahme','rn_ja','rn_nein'].forEach(k=>{var t=KM_TPL[k][l];if(!t){F.push(l+' '+k);return}n++;var b=kmFuellen(t[1],{auftragId:a.id,kundeId:a.kundeId},l);if(/[{}]/.test(b)||(k!=='annahme'&&b.indexOf('Funklautsprecher F1')<0)||(k==='rn_ja'&&b.indexOf('290')<0))F.push(l+' '+k+': '+b.slice(0,60))})});return [n,F.slice(0,4)]}"""); soll(z[0] == 132 and not z[1], 'Vier Vorlagen in 33 Sprachen, alle Angaben eingesetzt: %s' % z)
    await g.js("()=>{" + PDFTEXT + "}"); d = await g.js("async()=>{var b=await anPdf(rec(__w));return (await pdfText(b)).join(' ')}"); soll(all(x in d for x in ('A-78', 'Verstärker V2', 'V2-4711', 'Fernbedienung', 'Vom Kunden gebracht', 'Geht nach zehn Minuten aus')), 'Annahmeschein mit Gerät, Nummer, Zubehör und Auftrag: «%s»' % d[:140]); await g.js("()=>{S.stack=[];go('auftrag',{id:__w,asec:'ueb'})}"); await pg.wait_for_timeout(400); await kl('.main [data-act="an-auf"]'); await kl('#scrim [data-act="an-mail"]', 2200); z = await g.js("()=>[document.getElementById('kmBody').value.indexOf('Annahmeschein')>0,/Annahmeschein_A-78\\.pdf/.test(document.querySelector('#scrim').innerText)]"); soll(z == [True, True], 'Geht per E-Mail, mit dem PDF daran: %s' % z); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:2]); await g.aus()

async def leitung247(neu):
    'Teamleitung: ab Werk aus, nur der Admin vergibt sie; teilt Pikett ein und genehmigt Zeiten und Extrastunden der anderen, nie die eigenen; Zuschläge, Löhne und Konten bleiben zu'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg
    z = await g.js("""()=>{var s=settings(),h=todayISO();s.bedarf=Object.assign({},s.bedarf||{},{zeit:true});saveSettings(s);var l=newRec('benutzer',{name:'Mia Muster',role:'user',active:true}),u=newRec('benutzer',{name:'Luca Beispiel',role:'user',active:true});window.__l=l.id;window.__u=u.id;window.__a=Auth.user;
      [l,u].forEach(x=>{newRec('pikett',{art:'zeit',userId:x.id,d:h,a:'extra',von:'18:00',bis:'19:30',n:'Anlage fertig',st:'wart'});var r=newRec('zeiterf',{id:zeId(x.id,h.slice(0,7)),userId:x.id,userName:x.name,ym:h.slice(0,7),days:{}});r.days=r.days||{};r.days[h]={kor:{v:{von:'07:00',bis:'16:00'},at:Date.now()}};touch(r,{now:true})});userDialog(u);var a=!!document.getElementById('ltAn');closeDialog();s.bedarf.leit=true;saveSettings(s);userDialog(l);document.getElementById('ltAn').click();closeDialog();return [a,rec(l.id).leit,pxWart().length,zkOffen().length]}""")
    soll(z == [False, 1, 2, 2], 'Schalter erst da, wenn die Firma die Stufe einschaltet; der Admin sieht alles: %s' % z)
    async def als(i): await g.js("i=>{Auth.user=i?rec(window[i]):__a;S.stack=[];S.view='home';S.tab='zeit';render()}", i); await pg.wait_for_timeout(450)
    await als('__l'); z = await g.js("()=>[isAdmin(),isLeit(),pxWart().map(r=>r.userId===__u),zkOffen().map(r=>r.uid===__u),!!document.getElementById('pkPlan'),!!document.getElementById('zgsKarte'),broZeilen().map(x=>x.act+x.n),navList().some(x=>x[0]==='admin'||x[0]==='geld')]"); soll(z == [False, True, [True], [True], True, False, ['px-warten1', 'lt-zeit1'], False], 'Die Leitung sieht, was von anderen wartet, und Pikett; keine Zuschläge, kein Admin: %s' % z)
    z = await g.js("()=>{var F=x=>{pxDialog(pxZeiten().filter(r=>r.userId===x)[0]);return [...document.querySelectorAll('#scrim .foot button')].map(b=>b.dataset.act)},e=F(__l),n;closeDialog();n=F(__u);document.querySelector('#scrim [data-act=\"px-ok\"]').click();pkDialog(null);var p=!!document.getElementById('pkU');closeDialog();return [zkEntscheid(__l,todayISO(),true),pxZeiten().filter(r=>r.userId===__l)[0].st,pxZeiten().filter(r=>r.userId===__u)[0].st,p,zkEntscheid(__u,todayISO(),true)!==false]}"); soll(z == [False, 'wart', '', True, True], 'Eigene Stunden genehmigt sie nie, die von Luca schon; Pikett eintragen geht: %s' % z)
    await als('__u'); z = [await g.js("()=>[isLeit(),pxWart().length,!!document.getElementById('ltSeite'),(pkDialog(null),!!document.getElementById('pkU'))]")]; await g.js("()=>{var s=settings();s.bedarf.leit=false;saveSettings(s)}"); await als('__l'); z.append(await g.js("()=>[isLeit(),!!document.getElementById('ltSeite')]")); soll(z == [[False, 0, False, False], [False, False]], 'Mitarbeiter können es nicht; ausgeschaltet kann es auch die Leitung nicht: %s' % z); await als(''); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:2]); await g.aus()

async def anmelden247(neu):
    'Anmeldeseite: Zeichnet sie sich nochmals, geht nichts Getipptes verloren, auch nicht, was man genau dann tippt; nach dem Sperren und auf einer anderen Seite steht nichts mehr da'
    g = await neu(); await g.firma_gruenden(); await g.js(FIRMA_DA); pg = g.pg; await g.js("()=>lockApp('Gesperrt')"); await pg.wait_for_selector('#pw'); soll(await g.js("()=>document.getElementById('pw').value") == '', 'Nach dem Sperren ist das Feld leer')
    T = "w=>{var f=document.getElementById('pw');f.focus();f.value=w;f.dispatchEvent(new Event('input',{bubbles:true}))}"; z = await g.js("async w=>{var alt=document.getElementById('pw'),r=renderLock();(%s)(w);await r;var f=document.getElementById('pw');return [f!==alt,f.value===w]}" % T, PASSWORT); soll(z == [True, True], 'Getippt, während die Seite neu entsteht: steht im neuen Feld: %s' % z)
    await g.js("()=>document.getElementById('lockBtn').click()"); await pg.wait_for_function("Auth.unlocked", timeout=30000); await g.js("()=>lockApp('Gesperrt')"); await pg.wait_for_selector('#pw'); z = await g.js("async()=>{await renderLock();return [document.getElementById('pw').value,ANMW]}"); soll(z == ['', None], 'Angemeldet, wieder gesperrt: leer, auch nach nochmaligem Zeichnen: %s' % z)
    await g.js(T, PASSWORT); z = await g.js("async()=>{LOCK.page='mehr';await renderLock();LOCK.page=null;await renderLock();return document.getElementById('pw').value}"); soll(z == '', 'Über eine andere Seite zurück: leer'); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:2]); await g.aus()

async def play247(neu):
    'Version aus dem Google Play Store: Nichts führt am Play Store vorbei (Downloads, APK, neue Version), der Link im Impressum zeigt auf den Quellcode; ohne diese Angabe bleibt alles wie bisher'
    PL = """(()=>{const q=Document.prototype.querySelector;Document.prototype.querySelector=function(s){return s==='meta[name="davidsapp-quelle"][content="play"]'?document.createElement('meta'):q.apply(this,arguments)}})()"""
    LESEN = r"""async()=>{var o={},L=[],w=ms=>new Promise(r=>setTimeout(r,ms)),A=()=>[...document.querySelectorAll('#scrim a[href]')].map(a=>a.getAttribute('href'));o.play=PLAY;o.store=STORE.an;
      var h=gwHier;gwHier=function(){return 'android'};gwDialog(false);await w(150);o.gw=A();o.gwText=document.querySelector('#scrim').innerText;closeDialog();gwHier=h;impressumDialog();await w(150);o.imp=A();closeDialog();
      merkblattSpezial({need:function(){},text:function(){},y:0,L:0,R:0,ink:0},function(){},function(){},function(x){L=L.concat(x)});o.blatt=L.join('\n');o.not=NFB_TEILE.map(t=>t[1].join('\n')).join('\n');o.en=uiText('Neue Versionen kommen von selbst aus dem Google Play Store.','en');o.fr=uiText('Neue Versionen kommen von selbst aus dem Google Play Store.','fr');return o}"""
    g = await neu(); await g.ctx.add_init_script(PL); await g.pg.reload(); await g.firma_gruenden(); z = await g.js(LESEN); soll(z['play'] and z['store'], 'Die App weiss, dass sie aus dem Play Store kommt')
    soll(not [u for u in z['gw'] if u.endswith('/releases') or u.endswith('.apk')] and 'Windows' in z['gwText'] and 'Mac' in z['gwText'], 'Andere Geräte: nur Windows und Mac, keine Seite mit der APK %s' % z['gw'])
    soll(any(u.endswith('/tree/main/app-quellcode') for u in z['imp']) and not any(u.rstrip('/').endswith('/servicemappe') for u in z['imp']) and any(u.endswith('DATENSCHUTZ.md') for u in z['imp']), 'Impressum: Quellcode und Datenschutz, nicht die Seite mit den Downloads %s' % z['imp'])
    soll('APK' not in z['blatt'] and 'aus dieser Quelle' not in z['blatt'] and z['blatt'].count('Google Play Store') == 1 and 'github' not in z['not'] and 'Google Play Store' in z['not'], 'Merkblatt und Notfallblatt: neue Versionen nur aus dem Play Store')
    soll('Google Play Store' in (z['en'] or '') and 'New' in z['en'] and 'Google Play Store' in (z['fr'] or ''), 'Der Satz ist übersetzt: %s | %s' % (z['en'], z['fr'])); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:2]); await g.aus()
    h = await neu(); await h.firma_gruenden(); z = await h.js(LESEN); soll(not z['play'] and any(u.endswith('/releases') for u in z['gw']) and any(u.endswith('/servicemappe') for u in z['imp']) and 'APK' in z['blatt'] and 'github' in z['not'], 'Überall sonst bleibt es wie bisher'); await h.aus()

async def messenger247(neu):
    'Messenger: Die App sagt ihm, wer Admin ist. Dorthin gehen die Meldungen; nach einem Wechsel der Rolle stimmt es wieder'
    g = await neu(); await g.firma_gruenden()
    z = await g.js(r"""()=>{var k=(n,r)=>{var u=newRec('benutzer',{name:n,kuerzel:n.slice(0,2),role:r||'user'});touch(u,{now:true});return u},karte=u=>{var id='fbxk_'+u.id,now=Date.now(),r={id:id,kind:'fbxkarte',uid:u.id,name:u.name,card:{b:'B'+u.id,w:'w',p:'p',s:'https://firma.example/sync.php?fb',n:u.name},createdAt:now,updatedAt:now,dataChangedAt:now};Store.cases.set(id,r)},
      luca=k('Luca Beispiel'),mia=k('Mia Muster'),chef=rec(meId());[luca,mia,chef].forEach(karte);var ich=Auth.user,T=()=>fbxTeam().map(c=>[c.n,c.chef||0]).sort(),o={};o.admin=T();Auth.user={id:luca.id,name:'Luca Beispiel',role:'user'};o.luca=T();mia.role='admin';o.wechsel=T().filter(x=>x[1]).length;mia.role='user';mia.deleted=true;o.weg=T().length;Auth.user=ich;return o}""")
    soll(len(z['admin']) == 2 and not any(x[1] for x in z['admin']), 'Der Admin sieht seine Leute, niemand davon ist Admin: %s' % z['admin']); soll(len(z['luca']) == 2 and [x[1] for x in z['luca'] if x[0] != 'Mia Muster'] == [1] and [x[1] for x in z['luca'] if x[0] == 'Mia Muster'] == [0], 'Bei Luca ist nur der Admin als Admin vermerkt: %s' % z['luca'])
    soll(z['wechsel'] == 2 and z['weg'] == 1, 'Neue Rolle und gelöschte Person: %s %s' % (z['wechsel'], z['weg'])); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:2]); await g.aus()

async def karte247(neu):
    'Anmeldeseite: Die Karte steht vom ersten Bild an fertig da. Beim Start und nach dem Sperren bewegt sie sich nicht, wird nicht kleiner, und die Schrift wechselt nicht'
    # Jedes gezeichnete Bild wird gemessen: Lage und Grösse der Karte, dazu Lage und Textbreite von Titel, Feldern und Knöpfen
    LOG = r"""(()=>{window.__k=[];let alt='';(function f(){try{const c=document.querySelector('#app .lock-card');if(c){const r=c.getBoundingClientRect(),s=[r.left,r.top,r.width,r.height].map(Math.round).join(',')+' '+[...c.querySelectorAll('h1,label,button')].filter(e=>e.offsetHeight).map(e=>{const k=document.createRange();k.selectNodeContents(e);return e.tagName[0]+Math.round(e.getBoundingClientRect().top)+'/'+Math.round(k.getBoundingClientRect().width)}).join(' ');if(s!==alt){alt=s;window.__k.push(s)}}else alt=''}catch(e){}requestAnimationFrame(f)})()})()"""
    FINGER = """(()=>{const i=setInterval(()=>{if(typeof capRufen!=='function'||typeof capHat!=='function'||window.SCHLOSS)return;clearInterval(i);window.SCHLOSS=1;capNativ=function(){return true};var h=capHat;capHat=function(n){return n==='Schloss'||h.apply(this,arguments)};var r=capRufen;capRufen=async function(p,m,a){if(p!=='Schloss')return r.apply(this,arguments);return m==='stand'?{geht:true,art:'finger'}:m==='merken'?{iv:'iv',ct:btoa(unescape(encodeURIComponent(a.daten)))}:m==='holen'?{daten:decodeURIComponent(escape(atob(a.ct)))}:{}};SCHN.stand=null},1)})()"""
    for name, mehr in (('allein', False), ('mit Team, zwei Firmen und Fingerabdruck', True)):
        g = await neu(breite=393); pg = g.pg; await g.firma_gruenden(); await g.js(FIRMA_DA)
        if mehr:
            await g.js("async()=>{for(const [i,n] of [['u-luca','Luca'],['u-mia','Mia']])await DB.write([{store:'meta',put:{k:'user:'+i,id:i,name:n,role:'user',ok:true,pwAt:7}}]);localStorage.setItem('davidsapp.firmen',JSON.stringify({akt:1,L:[{i:1,n:'Muster Service GmbH'},{i:2,n:'Beta AG'}]}))}")
            await g.js(FINGER); await pg.wait_for_timeout(200); await g.js("()=>fingerEin(true)"); await g.ctx.add_init_script(FINGER)
        await g.ctx.add_init_script(LOG)
        if BROWSER not in ('webkit', 'firefox'): await (await g.ctx.new_cdp_session(pg)).send('Emulation.setCPUThrottlingRate', {'rate': 4})      # so langsam wie ein Handy: Nur dann wird gezeichnet, was kurz dazwischen steht
        await pg.reload(); await pg.wait_for_selector('#pw', timeout=90000); await pg.wait_for_timeout(3500); z = await g.js("()=>window.__k.splice(0)")
        soll(len(z) == 1 and ('B' in z[0]) and await g.js("m=>!!(document.querySelector('#fingerBtn')||{}).offsetParent===m&&!!document.querySelector('.fi-lock')===m", mehr), 'Start %s: ein einziger Stand, nichts bewegt sich %s' % (name, z if len(z) != 1 else z[0][:60]))
        await pg.fill('#pw', PASSWORT); await g.js("()=>document.getElementById('lockBtn').click()"); await pg.wait_for_function("Auth.unlocked", timeout=90000); await pg.wait_for_function("!document.querySelector('#app .lock-card')", timeout=30000); await pg.wait_for_timeout(300); a = await g.js("()=>window.__k.splice(0)")
        await g.js("()=>lockApp('Gesperrt')"); await pg.wait_for_selector('#pw', timeout=60000); await pg.wait_for_timeout(2500); b = await g.js("()=>window.__k.splice(0)")
        soll(len(a) <= 1 and b == z, 'Anmelden und Sperren %s: wieder derselbe Stand, nichts bewegt sich %s' % (name, [x[:80] for x in a + b] if b != z else '')); soll(not g.fehler, 'Keine Programmfehler: %s' % g.fehler[:2]); await g.aus()
PRUEFUNGEN = [namen, rechnung, briefe, mahnungen, doppelt, allein, intern, senden, laden, zeit, buchhaltung, texterkennung, entsperren, belege, kurzrapport, einfacher, backup, mehrere_geraete, viel_auf_einmal, zusammenfuehren, kunde_loeschen, geld_abschluss, ausland, landesart, haerte, sicher_speichern, zweite_kopie, rechnung_folgt, nacht_und_monat, eigene_codes, neustart, altes_safari, alte_daten, einstellungen, andere_geraete, tempo, sprachen, betraege, fremde_namen, mwst_datei, boese_eingaben, alltag, zweite_rechnung, eine_wahrheit, umzug, konstellationen, lieferung, zeitkonto, verkaeufe, rundung, lieferanten, kontrolle, abgleichfenster, zeitkorrektur, spesen_monat, produkteliste, kleines2411, ausgaben, personal, mehrere_firmen, auswahl, fensterlage, kontakte_neu, branchen, branchenweg, aufwand_gruppen, wegweiser, einrichten, schalter, uhr, nummern, tresor, buchwechsel, dinar, startbild, hintergrund, schnittstellen, wischen, knopflisten, bildmodus, wege, ansichtalt, textmaske, farbwahl, passt, altes_android, fernwartung, startseite, einladung, formular245, vorschlag245, haendler245, folge245, sprache245, plz245, nummer245, plus245, lager245, werkstatt245, codes245, rueckfrage245, rechseite245, texte245, knoepfe245, kasse246, geld246, kurse246, gang246, kv246, rechte246, tage246, prozent246, impressum246, sperre246, firma246, seiten246, katalog246, foto246, uhr246, oeffnung246, pikett246, lohn246, laender246, hand246, postfach246, ohneserver246, weg246, kacheln246, zahlen247, ruecknahme247, leitung247, anmelden247, play247, messenger247, karte247]
async def main():
    schlecht, t0 = [], time.time(); TEIL is None and shutil.rmtree(BILDER, ignore_errors=True); print('Geprüft wird', APP, '\n')
    if NUR and NUR not in [f.__name__ for f in PRUEFUNGEN]: print('✗ Diesen Bereich gibt es nicht: ' + NUR); return 1
    async with async_playwright() as p:
        for f in (PRUEFUNGEN[TEIL[0] - 1::TEIL[1]] if TEIL else PRUEFUNGEN):
            if NUR and f.__name__ != NUR: continue
            for versuch in ((1,) if os.environ.get('EINMAL') else (1, 2)):   # ein zweiter Versuch, falls der Rechner gerade langsam war (EINMAL=1: für die Gegenprobe)
                print('■ %s%s' % (f.__doc__, '' if versuch == 1 else ' (zweiter Versuch)'), flush=True); geraete, basis = [], tempfile.mkdtemp(prefix='pruefung_'); t = time.time()
                async def neu(breite=412, hinweis=False, alt=False, ordner=False, sprache='de-CH', still=True): g = Geraet(p, os.path.join(basis, 'g%d' % len(geraete))); g.still = still; g.hinweis, g.alt, g.sprache, g.ordnerApp = hinweis, alt, sprache, ordner and tempfile.mkdtemp(dir=basis); geraete.append(g); return await g.an(breite)
                try:
                    await f(neu); js = [x for g in geraete for x in g.fehler]; soll(not js, 'Keine Programmfehler' if not js else 'Programmfehler: ' + ' | '.join(js[:3])); gut = True
                except Exception as e:
                    gut = False; print('    ✗ %s' % (str(e).split('\n')[0][:400])); os.makedirs(BILDER, exist_ok=True)
                    for i, g in enumerate(geraete):
                        try: await g.pg.screenshot(path=os.path.join(BILDER, '%s_%d_%d.png' % (f.__name__, versuch, i)))
                        except Exception: pass
                for g in geraete:
                    try: await g.aus()
                    except Exception: pass
                shutil.rmtree(basis, ignore_errors=True); print('    %.0f s\n' % (time.time() - t), flush=True)
                if gut: break
            if not gut: schlecht.append(f.__doc__); print('::error::Prüfung fehlgeschlagen: ' + f.__doc__)
    print('%s nach %.0f s' % ('Alles in Ordnung' if not schlecht else 'FEHLGESCHLAGEN: ' + ' · '.join(schlecht), time.time() - t0)); return 1 if schlecht else 0
if __name__ == '__main__': sys.exit(asyncio.run(main()))
