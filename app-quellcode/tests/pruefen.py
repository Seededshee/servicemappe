#!/usr/bin/env python3
# Prüft die fertige App in einem unsichtbaren Chrome, so wie ein Mensch sie bedient:
#   python3 app-quellcode/tests/pruefen.py [App-Datei]        alles prüfen
#   python3 app-quellcode/tests/pruefen.py --nur backup       nur eine Prüfung
# Braucht: pip install playwright und Google Chrome (oder «playwright install chromium»).
# GitHub führt das vor jeder neuen Version aus (.github/workflows/pruefen.yml). Schlägt etwas fehl, entsteht keine Version.
import asyncio, datetime, functools, http.server, json, os, re, shutil, sys, tempfile, threading, time
from playwright.async_api import async_playwright

HIER = os.path.dirname(os.path.abspath(__file__))
ARG = [a for a in sys.argv[1:] if not a.startswith('--')]
NUR = sys.argv[sys.argv.index('--nur') + 1] if '--nur' in sys.argv else None
if NUR in ARG: ARG.remove(NUR)
APP = os.path.abspath(ARG[0] if ARG else os.path.join(HIER, '..', 'www', 'index.html'))
BILDER = os.path.join(HIER, 'fehlerbilder')
PASSWORT = 'Demo-Pass1!'
class Fehler(Exception): pass
def soll(wahr, text):
    print(('    ✓ ' if wahr else '    ✗ ') + text, flush=True)
    if not wahr: raise Fehler(text)

# ---------- kleiner Webserver nur für diese Prüfung ----------
class Ablage(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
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
class Geraet:
    """Ein Handy mit leerer App. Jede Prüfung bekommt eigene Geräte."""
    hinweis = False      # True: Das Fenster «App für andere Geräte» darf von selbst erscheinen
    def __init__(self, p, ordner): self.p, self.ordner, self.fehler, self.dateien = p, ordner, [], {}
    async def an(self, breite=412):
        o = dict(args=['--no-sandbox', '--disable-features=PasswordLeakDetection'], viewport={'width': breite, 'height': 900}, locale='de-CH', timezone_id='Europe/Zurich', accept_downloads=True)
        try: self.ctx = await self.p.chromium.launch_persistent_context(self.ordner, channel='chrome', **o)
        except Exception: self.ctx = await self.p.chromium.launch_persistent_context(self.ordner, **o)
        await self.ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'), lambda r: r.abort())      # nichts geht ins Internet
        if not self.hinweis: await self.ctx.add_init_script("try{localStorage.setItem('servicemappe.geraete','{\"nie\":1}')}catch(e){}")
        self.pg = self.ctx.pages[0]
        self.pg.on('pageerror', lambda e: self.fehler.append(str(e)[:300]))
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
        await self.pg.wait_for_function("s=>[...document.querySelectorAll(s)].some(x=>x.offsetParent)", arg=sel, timeout=30000); await self.pg.evaluate(KLICK, sel); await self.pg.wait_for_timeout(250)
    async def text(self): return re.sub(r'\s+', ' ', await self.js("(document.querySelector('#scrim')||document.body).innerText"))
    async def firma_gruenden(self):
        await self.tippe('[data-act="oeff-neu-team"]'); await self.pg.wait_for_selector('#mkVor')
        for f, w in (('#mkVor', 'Petra'), ('#mkNach', 'Muster'), ('#mkPw', PASSWORT), ('#mkPw2', PASSWORT)): await self.pg.fill(f, w)
        await self.tippe('[data-act="mk-ok2"]'); await self.pg.wait_for_selector('#rcOk', timeout=90000)
        self.code = await self.js("(document.querySelector('#scrim').innerText.match(/[A-Z0-9]{4}(-[A-Z0-9]{4}){4}/)||[''])[0]")
        await self.tippe('#rcOk'); await self.pg.wait_for_timeout(600); await self.js("()=>{if(document.querySelector('#scrim'))closeDialog()}")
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
    await g.js("()=>{var s=settings();s.firma='Muster Service GmbH';s.adresse='Bahnhofstrasse 12, 8400 Winterthur';s.iban='CH4431999123000889012';saveSettings(s);newDialog()}")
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
    h = await neu(); await h.tippe('[data-act="add-used"]'); await h.pg.set_input_files('#updBk', datei[0]); await h.pg.wait_for_timeout(600)
    await h.pg.fill('#updRc', 'ABCD-EFGH-JKLM-NPQR-STUV'); await h.tippe('[data-act="upd-go"]'); await h.warte("/passt nicht/.test((document.querySelector('#updErr')||{}).innerText||'')"); soll(True, 'Ein falscher Code öffnet nichts')
    await h.pg.fill('#updRc', code); await h.tippe('[data-act="upd-go"]'); await h.warte("/Backup eingespielt/.test(document.body.innerText)"); await h.anmelden(); soll(await h.js(STAND) == ist, 'Auf dem neuen Gerät ist alles da: %d Kunden, %d Aufträge, %d Rechnungen' % (ist['kunden'], ist['auftraege'], len(ist['rechnungen'])))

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
    await g.js("()=>{var b=document.querySelector('[data-act=um-firma]');if(b)b.click()}"); await g.pg.wait_for_function("!!document.querySelector('[data-set=\"firma\"]')", timeout=20000)
    await g.js("()=>{var e=document.querySelector('[data-set=\"firma\"]');e.value='Neuer Name GmbH';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}"); await g.pg.wait_for_timeout(600)
    s = await g.js("settings()"); soll(s['firma'] == 'Neuer Name GmbH', 'Der neue Firmenname ist gespeichert')
    for k, v in extra.items(): soll(s.get(k) == v, '%s ist geblieben' % k)

async def buchhaltung(neu):
    'Buchhaltung: Vorschläge, QR-Rechnung vom Foto, E-Rechnung und Bankauszug; die Bilanz geht auf'
    h = datetime.date.today(); iso, wort = h.isoformat(), 'Pruefung Schluesselwort 2026'; g = await neu(); await g.firma_gruenden(); await g.js("w=>bilSetup(w,w,'')", wort)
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
    await g.js("bilFlush()"); await g.pg.wait_for_timeout(600); await g.pg.reload(); await g.anmelden(); await g.js("w=>bilUnlock(w)", wort); soll(await g.js("bilRecs('buchung').length") == 4 and await g.js("async()=>{var r=bilRecs('buchung').filter(r=>r.bb)[0],o=await buBelegHolen(r.bb);return !!o&&o.data.length>1000}"), 'Nach dem Neustart sind Buchungen und Beleg da')

async def andere_geraete(neu):
    'Fenster «App für andere Geräte»: erscheint von selbst, führt zu den Downloads und bleibt auf Wunsch weg'
    g = await neu(hinweis=True); await g.firma_gruenden(); await g.beispiele(); await g.js("()=>{lsSet('servicemappe.remindDay',isoOf(Date.now()))}")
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
    await g.js("()=>document.querySelectorAll('[data-act=\"vk-rowdel\"]')[2].click()"); await g.pg.wait_for_timeout(300); b = await g.js(beleg); soll(b[3] == 168.9 and await g.js("reBezahlt(A().rechnung)"), 'Artikel wieder entfernt: Der Beleg stimmt, alles ist bezahlt')
    await g.tippe('[data-act="a-close"]'); soll(await g.js("auftragStatus(A())") == 'bezahlt' and await g.js("dashData().rech.length+dashData().zahlung.length") == 0, 'Abgeschlossen und bezahlt, nichts bleibt in den Listen')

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
ADMIN = ['ablage', 'auswertung', 'benutzer', 'bestellliste', 'codes', 'daten', 'finanzen', 'firma', 'geraete', 'grafik', 'kundeninfo', 'loeschen', 'mailcfg', 'mitarbeiter', 'newsletter', 'offene', 'personen', 'preise', 'produkte', 'protokoll', 'rechnungswesen', 'schulung', 'sprache', 'teamanlegen', 'umstieg']
# Wörter, die auf Englisch gleich heissen wie auf Deutsch. Steht dort sonst noch etwas auf Deutsch, fehlt die Übersetzung in allen Sprachen
GLEICH = set('Messenger|Admin|Service|Installation|Digital|Smart|Name|Sand|Aluminium|Rosé|Apricot|App|Code|Codes|Total|Status|Start|Newsletter|Post|Logo|Link|Person|Text|Goodwill|Reminder|Backup|Bank 2|https://…/{betrag}|April|August|September|November|Nov|sync.php|WooCommerce|Shopify|David’s APP'.split('|'))
MARKEN = {'sync.php', 'WooCommerce', 'Shopify', 'David’s APP', 'https://…/{betrag}'}
async def sprachen(neu):
    'Alle 32 Sprachen: jede Seite baut sich auf, keine deutschen Reste'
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
    await g.js("()=>{lsSet('davidsapp.uilang','en');uiRefresh()}"); await runde('en'); ohne = lambda t: re.sub(r'\b(CHF|EUR|Standard)\b', '', t)
    L = [[t, ganz[t]] for t in wo if re.search('[A-Za-zÄÖÜäöüß]{3}', t) and json.dumps(t, ensure_ascii=False)[1:-1] not in daten and not re.search(r', \d{4} [A-ZÄÖÜ]', t)]
    r = await g.js("""L=>{var S=APP_LANGS.map(x=>x[0]).filter(l=>l!=='de'),u=(t,l)=>{try{return !t||uiText(t,l)==null}catch(e){return true}};return {n:S.length+1,o:L.map(x=>[x[0],S.filter(l=>u(x[0],l)&&u(x[1],l)&&!/^\\S+ \\d+$/.test(x[0]))]).filter(x=>x[1].length)}}""", L)
    deutsch = re.compile(r'[äöüß]|\b(der|die|das|und|ist|nicht|dein|mit|für|oder|wird|eine?|bitte|noch|kein|von|zum|zur|Rechnung|Auftrag|Kunde|Gerät|Datum|Seite|Betrag)\b', re.I); fehlt = [x for x in r['o'] if (len(x[1]) < 25 or deutsch.search(x[0])) and ('en' not in x[1] or x[0] in en) and x[0] not in MARKEN and not (x[1] == ['en'] and x[0] in GLEICH)]   # was auf Englisch schon anders dasteht, übersetzt die Seite selbst
    soll(r['n'] == 32, '32 Sprachen sind da')
    for t, l in fehlt[:40]: print('::warning::Ohne Übersetzung (%s): «%s» in %s' % (wo[t], t[:120], 'allen Sprachen' if len(l) > 30 else ', '.join(l)))
    soll(len(fehlt) < 40, 'Fast alles ist übersetzt (offen: %d von %d Texten)' % (len(fehlt), len(L)))
    # Was auf Englisch noch genau gleich dasteht: Namen, Beträge und Dateinamen sind in Ordnung, der Rest ist vergessen gegangen
    gleich = [t for t in wo if t in en and t not in GLEICH and re.search('[A-Za-zÄÖÜäöüß]{3}', ohne(t)) and json.dumps(t, ensure_ascii=False)[1:-1] not in daten and not re.search(r', \d{4} [A-ZÄÖÜ]|\.(json|pdf|zip)$|^[A-Z]{2,4}\d*$|\([A-Z]{3,4}\)$|bexio|https?:|BSP|@|_|\d\d\.\d\d\.\)?$|^(Beat|Petra|Anna|Paul|Muster) ', t)]
    for t in gleich[:40]: print('::warning::Steht auf Englisch noch auf Deutsch (%s): «%s»' % (wo[t], t[:120]))
    soll(len(gleich) < 4, 'Auf Englisch steht nichts mehr auf Deutsch (%d mit %d Texten verglichen, offen: %d)' % (len(en), len(wo), len(gleich)))
    # Sätze mit Werten («Die Zahlung ist seit @ Tagen überfällig.») aus dem Programm, auch solche, die gerade auf keiner Seite stehen
    z = await g.js("""()=>UI_SAETZE.filter(g=>{var t=g.replace(/¦/g,'').replace(/@/g,'3');try{return uiText(t,'en')==null}catch(e){return true}})""")
    n = await g.js("UI_SAETZE.length"); soll(n > 1000 and len(z) < n * 0.04, 'Zusammengesetzte Sätze: %d von %d sind übersetzt' % (n - len(z), n))
    if len(z) > n * 0.037: [print('::warning::Satz ohne Übersetzung: «%s»' % x.replace('¦', '')[:140]) for x in z[:60]]
    for l in ('ar', 'ja', 'xh'): await g.js("l=>{lsSet('davidsapp.uilang',l);uiRefresh()}", l); await runde(False); u = await g.js("UI_FEHLER"); soll(not g.fehler and not u, 'Alle Seiten auf «%s» ohne Fehler%s' % (l, ': ' + ' | '.join(u[:3]) if u else ''))
    soll(await g.js("()=>{lsSet('davidsapp.uilang','ar');uiRefresh();return document.documentElement.dir}") == 'rtl', 'Arabisch läuft von rechts nach links')
    # Telefonnummern und Beträge: Die Ziffern stehen auf dem Bildschirm von links nach rechts, auch mitten in arabischem Text
    z = await g.js("""async()=>{var W=["1'351.25",'079 456 78 90','-12.50','00041-I'],d=document.createElement('div');d.innerHTML=W.concat(W.map(x=>'الرصيد '+x)).map(x=>'<p>'+x+'</p>').join('');document.body.appendChild(d);await new Promise(r=>setTimeout(r,250));
      var o=[...d.children].map((e,j)=>{var n=e.firstChild,t=n.nodeValue,L=[],R=document.createRange();for(var i=0;i<t.length;i++){if(!/[0-9A-Z.' -]/.test(t[i]))continue;R.setStart(n,i);R.setEnd(n,i+1);L.push([R.getBoundingClientRect().left,t[i]])}return L.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('').trim()===W[j%W.length]});d.remove();return o}""")
    soll(all(z) and len(z) == 8, 'Arabisch: Telefonnummern und Beträge stehen richtig herum')

async def briefe(neu):
    'Briefe, Mahnungen und E-Mails an Kunden in allen Sprachen'
    g = await neu(); await g.firma_gruenden(); await g.beispiele()
    r = await g.js("""()=>{var st=settings(),a=recs('auftrag').filter(a=>a.rechnung)[0],k=rec(a.kundeId),re=a.rechnung,P0=JSON.stringify(re.positionen),e=einsaetzeOf(a).slice(-1)[0],alt=DOCLG,R=[];
      APP_LANGS.map(x=>x[0]).forEach(l=>{k.sprache=l;touch(k,{now:true});a.lang='';DOCLG=l;var t0=n=>{try{return String(n())}catch(x){return '!! '+x}};
        [0,1].forEach(m=>{re.positionen=JSON.parse(P0);if(!m)re.positionen=re.positionen.filter(x=>posKat(x)==='d');re.mahnAt={1:Date.now()-2e9,2:Date.now()-1e9};a.geraete=m?[{name:'X200'}]:[];e.f.datum=m?'2026-12-23':'';var t=totals(re),o=[];
          o.push(t0(()=>briefVorschlag(a,re,t,st)));e.f.ergebnis_behoben=true;o.push(t0(()=>briefVorschlag(a,re,t,st)));e.f.ergebnis_behoben=false;o.push(t0(()=>leistPhrase(leistContext(a),l==='en').pruef));
          [1,2,3].forEach(s=>{o.push(t0(()=>mahnVorschlag(a,re,t,st,s,'2027-01-15')))});[0,1,2,3].forEach(s=>{o.push(t0(()=>rechnungMailText(a,s)))});
          o.push(t0(()=>brGutschrift('R-1')));R.push([l,m,o])})});re.positionen=JSON.parse(P0);DOCLG=alt;return R}""")
    soll(len(r) == 64, 'Je zwei Fälle in 32 Sprachen')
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

PRUEFUNGEN = [rechnung, briefe, senden, laden, zeit, buchhaltung, backup, neustart, alte_daten, einstellungen, andere_geraete, tempo, sprachen, boese_eingaben]
async def main():
    schlecht, t0 = [], time.time(); shutil.rmtree(BILDER, ignore_errors=True); print('Geprüft wird', APP, '\n')
    async with async_playwright() as p:
        for f in PRUEFUNGEN:
            if NUR and f.__name__ != NUR: continue
            for versuch in (1, 2):                       # ein zweiter Versuch, falls der Rechner gerade langsam war
                print('■ %s%s' % (f.__doc__, '' if versuch == 1 else ' (zweiter Versuch)'), flush=True); geraete, basis = [], tempfile.mkdtemp(prefix='pruefung_'); t = time.time()
                async def neu(breite=412, hinweis=False): g = Geraet(p, os.path.join(basis, 'g%d' % len(geraete))); g.hinweis = hinweis; geraete.append(g); return await g.an(breite)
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
