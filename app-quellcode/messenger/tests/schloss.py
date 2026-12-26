# Briefanger-Test: Passwort auf der Seite für Eingeladene (Browser, ohne David's APP). Server startet selber.
# Start: python3 tests/passwort.py   (SAFARI=1: Technik von Safari)
import os, sys, asyncio, tempfile
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testserver import Server, erste
SRV = Server(); URL = SRV.url; SAFARI = os.environ.get('SAFARI') == '1'; SHOTS = os.environ.get('SHOTS', '')
PW = 'Sonne-7-Berg'; NEU = 'Regen/8/Tal'; ok_n = 0; schlecht = []; fehler = []

def ok(b, t):
    global ok_n
    print(('✓ ' if b else '✗ ') + t, flush=True)
    if b: ok_n += 1
    else: schlecht.append(t)

# Alles, was im Speicher des Browsers liegt, als Text (Dateien inbegriffen)
ROH = """async()=>{const n=(await indexedDB.databases()).map(d=>d.name).filter(x=>x.startsWith('funkbox'))[0];
 const db=await new Promise((r,j)=>{const q=indexedDB.open(n);q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});let aus='',zahl=0,klar=[];
 const txt=async v=>{if(v==null)return '';if(v instanceof Blob)return await v.text();if(v instanceof CryptoKey)return '[KEY '+(v.extractable?'offen':'zu')+']';if(v instanceof ArrayBuffer)v=new Uint8Array(v);if(ArrayBuffer.isView(v))return new TextDecoder('latin1').decode(v);if(Array.isArray(v)){let s='';for(const x of v)s+=await txt(x)+'|';return s}if(typeof v==='object'){let s='';for(const k in v)s+=k+'='+await txt(v[k])+';';return s}return String(v)};
 for(const st of db.objectStoreNames){const [ks,vs]=await new Promise((r,j)=>{const t=db.transaction(st),a=t.objectStore(st).getAllKeys(),b=t.objectStore(st).getAll();t.oncomplete=()=>r([a.result,b.result]);t.onerror=()=>j(t.error)});
  for(let i=0;i<ks.length;i++){zahl++;if(st!=='out'&&!(st==='kv'&&(ks[i]==='schloss'||ks[i]==='tresor'))&&!(vs[i]&&vs[i].z===1))klar.push(st+'/'+ks[i]);aus+='\\n'+st+'/'+ks[i]+': '+await txt(vs[i])}}db.close();return {aus,zahl,klar}}"""

async def main():
    async with async_playwright() as p:
        br = None if SAFARI else await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        async def dev(n, dunkel=False):
            if SAFARI: c = await p.webkit.launch_persistent_context(tempfile.mkdtemp(prefix='briefanger_'), locale='de-CH', viewport={'width': 390, 'height': 800}); q = c.pages[0]
            else: c = await br.new_context(viewport={'width': 390, 'height': 800}, locale='de-CH', accept_downloads=True, color_scheme='dark' if dunkel else 'light'); q = await c.new_page()
            q.on('pageerror', lambda e: fehler.append(n + ': ' + str(e))); return q
        async def bild(q, n):
            if SHOTS: await q.wait_for_timeout(500); await q.screenshot(path=os.path.join(SHOTS, n + '.png'))
        async def zeilen(q, *werte):   # Eingabefenster nacheinander ausfüllen
            for w in werte:
                f = q.locator('.dlg input,.sheet input,dialog input').last; await f.wait_for(timeout=15000); await f.fill(w); await q.keyboard.press('Enter'); await q.wait_for_timeout(350)
        async def einstellungen(q):
            await q.evaluate("()=>{document.querySelectorAll('.page,.sheet').forEach(e=>e.remove());settings()}"); await q.wait_for_selector('[data-a=pwneu]', timeout=15000)
        A = await dev('A'); await erste(A, SRV, 'David'); inv = await A.evaluate('inviteUrl()'); await A.click('[data-x]')
        # 1. Beitreten mit Passwort: Tippfehler und zu kurz werden bemerkt
        B = await dev('B', True); await B.goto(inv); await B.wait_for_selector('#npw'); await bild(B, 'pw1_beitreten')
        await B.fill('#nm', 'Anna'); await B.fill('#npw', 'kurz'); await B.click('[data-a=join]'); await B.wait_for_timeout(500)
        ok(await B.evaluate("()=>!S.me && /6/.test(document.querySelector('#toast,.toast')?.textContent||'')"), 'Zu kurzes Passwort: Hinweis, nichts angelegt')
        await B.fill('#npw', PW); await B.click('[data-a=join]'); await zeilen(B, 'Sonne-7-Brg'); await B.wait_for_timeout(300)
        ok(await B.evaluate('()=>!S.me'), 'Zweimal verschieden getippt: noch nicht beigetreten')
        await B.click('[data-a=join]'); await B.wait_for_timeout(300); await bild(B, 'pw2_wiederholen'); await zeilen(B, PW); await B.wait_for_selector('#msgs:not(.hide)', timeout=30000)
        ok(await B.evaluate('()=>!!S.me && SCHLOSS.zu && !!TRESOR.key'), 'Beigetreten, Passwort gesetzt')
        await B.fill('#txt', 'Geheimwort Zitronenfalter'); await B.click('#btnSend')
        await A.wait_for_function("()=>[...document.querySelectorAll('#chatList .row')].some(e=>/Zitronenfalter/.test(e.textContent))", timeout=30000)
        await A.click('#chatList .row:has-text("Anna")'); await A.fill('#txt', 'Antwort Purpurschnecke'); await A.click('#btnSend')
        await B.wait_for_function("()=>/Purpurschnecke/.test(document.querySelector('#msgs').textContent)", timeout=30000)
        await B.evaluate("async()=>{await DB.put('files',new Blob(['Bildinhalt Mondscheinforelle'],{type:'image/jpeg'}),'probe1')}")
        await B.wait_for_timeout(1500); r = await B.evaluate(ROH)
        ok(r['zahl'] > 4 and not r['klar'] and not any(w in r['aus'] for w in ('Zitronenfalter', 'Purpurschnecke', 'Mondscheinforelle', 'David', 'Anna', PW)), f"Im Speicher des Browsers ist nichts lesbar ({r['zahl']} Einträge; offen: {r['klar']})")
        # 2. Neu öffnen: Sperrseite, falsches und richtiges Passwort
        await B.goto(URL); await B.wait_for_selector('#sperre #spw'); await bild(B, 'pw3_sperre')
        ok(await B.evaluate("()=>!S.me && !TRESOR.key && !/Zitronenfalter|David/.test(document.body.textContent)"), 'Nach dem Öffnen: gesperrt, nichts zu sehen')
        await B.fill('#spw', 'falsch-falsch'); await B.click('#sperre [data-a=auf]'); await B.wait_for_function("()=>/falsch/i.test(document.querySelector('#toast,.toast')?.textContent||'')", timeout=20000)
        ok(await B.evaluate("()=>!!document.querySelector('#sperre') && !S.me"), 'Falsches Passwort: bleibt zu')
        await A.fill('#txt', 'Kam waehrend gesperrt'); await A.click('#btnSend'); await A.wait_for_timeout(800)
        await B.fill('#spw', PW); await B.keyboard.press('Enter'); await B.wait_for_selector('#chatList .row', timeout=20000); await B.click('#chatList .row:has-text("David")')
        await B.wait_for_function("()=>/Zitronenfalter/.test(document.querySelector('#msgs').textContent)&&/Kam waehrend gesperrt/.test(document.querySelector('#msgs').textContent)", timeout=30000)
        ok(True, 'Richtiges Passwort: Chats da, neue Nachricht kommt'); ok(await B.evaluate("async()=>(await (await DB.get('files','probe1')).text())") == 'Bildinhalt Mondscheinforelle', 'Datei lesbar')
        # 3. Passwort ändern
        await einstellungen(B); await B.locator('[data-a=pwneu]').scroll_into_view_if_needed(); await bild(B, 'pw4_einstellungen')
        await B.click('[data-a=pwneu]'); await zeilen(B, 'nicht-das-alte'); ok(await B.evaluate("async o=>{try{await schlossOeffnen(await schlossLesen(),o);return true}catch(e){return false}}", PW), 'Falsches altes Passwort: nichts geändert')
        await B.click('[data-a=pwneu]'); await zeilen(B, PW, NEU, NEU); await B.wait_for_timeout(200)
        for _ in range(60):
            if await B.evaluate("async o=>{try{await schlossOeffnen(await schlossLesen(),o);return true}catch(e){return false}}", NEU): break
            await B.wait_for_timeout(250)
        ok(not await B.evaluate("async o=>{try{await schlossOeffnen(await schlossLesen(),o);return true}catch(e){return false}}", PW), 'Geändert: Das alte Passwort gilt nicht mehr')
        await B.goto(URL); await B.wait_for_selector('#spw'); await B.fill('#spw', NEU); await B.keyboard.press('Enter'); await B.wait_for_selector('#chatList .row', timeout=20000)
        ok(await B.evaluate("async()=>(await DB.all('msgs')).some(m=>/Zitronenfalter/.test(m.x||''))"), 'Mit dem neuen Passwort: alles da')
        # 4. Ausschalten und wieder einschalten
        await einstellungen(B); await B.click('[data-a=pwaus]'); await zeilen(B, NEU); await B.wait_for_function('()=>!SCHLOSS.zu', timeout=20000); await B.goto(URL); await B.wait_for_selector('#chatList .row', timeout=20000)
        ok(await B.evaluate("async()=>!document.querySelector('#sperre')&&(await DB.all('msgs')).some(m=>/Zitronenfalter/.test(m.x||''))"), 'Ausgeschaltet: öffnet ohne Frage, alles da')
        await einstellungen(B); await B.click('[data-a=pwneu]'); await zeilen(B, PW, PW); await B.wait_for_function('()=>SCHLOSS.zu', timeout=20000)
        await B.goto(URL); await B.wait_for_selector('#spw'); await B.fill('#spw', PW); await B.keyboard.press('Enter'); await B.wait_for_selector('#chatList .row', timeout=20000); ok(True, 'Wieder eingeschaltet')
        # 5. Lange weg: sperrt von selber
        await B.evaluate("()=>{SCHLOSS.weg=Date.now()-700000;document.dispatchEvent(new Event('visibilitychange'))}"); await B.wait_for_selector('#sperre', timeout=15000); ok(True, 'Nach zehn Minuten Pause: wieder gesperrt')
        # 6. Zwei Fenster, Passwort vergessen
        B2 = await B.context.new_page(); await B2.goto(URL); await B2.wait_for_selector('#spw')
        await B.click('[data-a=vergessen]'); await B.wait_for_timeout(500); await bild(B, 'pw5_vergessen'); await B.locator('.dlg .btn,.sheet .btn,dialog .btn').filter(has_text='Alles löschen').last.click()
        try: await B.wait_for_selector('#nm', timeout=12000); ok(True, 'Vergessen: alles gelöscht, Neuanfang (auch mit zweitem Fenster)')
        except Exception as e: ok(False, 'Vergessen: Neuanfang hängt, wenn ein zweites Fenster offen ist')
        await B2.close()
        # 7. Bisherige Chats ohne Passwort (Stand vor 2.34): bleiben, und lassen sich nachträglich schützen
        C = await dev('C'); await C.goto(inv); await C.fill('#nm', 'Clara'); await C.click('[data-a=join]'); await C.wait_for_selector('#msgs:not(.hide)', timeout=30000); await C.fill('#txt', 'Altbestand Haselnuss'); await C.click('#btnSend'); await C.wait_for_timeout(1500)
        r = await C.evaluate(ROH); ok('Haselnuss' in r['aus'], 'Ohne Passwort liegt es offen (wie bisher)')
        await einstellungen(C); await bild(C, 'pw6_einschalten'); await C.click('[data-a=pwneu]'); await zeilen(C, PW, PW); await C.wait_for_function('()=>SCHLOSS.zu', timeout=20000); await C.wait_for_timeout(2500)
        r = await C.evaluate(ROH); ok('Haselnuss' not in r['aus'] and not r['klar'], f"Nachträglich eingeschaltet: Bisheriges ist verschlüsselt (offen: {r['klar']})")
        await C.goto(URL); await C.wait_for_selector('#spw'); await C.fill('#spw', PW); await C.keyboard.press('Enter'); await C.wait_for_selector('#chatList .row', timeout=20000)
        ok(await C.evaluate("async()=>(await DB.all('msgs')).some(m=>/Haselnuss/.test(m.x||''))"), 'Danach mit Passwort wieder lesbar')
        # 8. Unterbrochener Umzug (Fenster zu, bevor alles verschlüsselt war)
        D = await dev('D'); await D.goto(inv); await D.fill('#nm', 'Dora'); await D.click('[data-a=join]'); await D.wait_for_selector('#msgs:not(.hide)', timeout=30000); await D.fill('#txt', 'Halbfertig Kastanie'); await D.click('#btnSend'); await D.wait_for_timeout(1500)
        await D.evaluate("async p=>{await schlossSetzen(p);location.reload()}", PW); await D.wait_for_selector('#spw', timeout=20000); await D.fill('#spw', PW); await D.keyboard.press('Enter'); await D.wait_for_selector('#chatList .row', timeout=20000); await D.wait_for_timeout(6500)
        r = await D.evaluate(ROH); ok('Kastanie' not in r['aus'] and not r['klar'] and await D.evaluate("async()=>(await DB.all('msgs')).some(m=>/Kastanie/.test(m.x||''))"), f"Unterbrochen: beim nächsten Öffnen fertig verschlüsselt, nichts verloren (offen: {r['klar']})")
        print('FEHLER:', fehler, '| schlecht:', schlecht, '|', ok_n, 'gut'); sys.exit(1 if fehler or schlecht else 0)
asyncio.run(main())
