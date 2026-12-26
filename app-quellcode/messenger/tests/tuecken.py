# Briefanger-Test: Tücken im Alltag (Entwürfe, zwei Fenster, Löschen beim Hochladen, schneller Chatwechsel, unbekannte Absender, hängende Verbindung, lange Chats).
# Start: python3 tests/tuecken.py   (Server startet selber; SAFARI=1: Technik von Safari)
import os, sys, asyncio, tempfile, time
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testserver import Server, erste
SRV = Server(); URL = SRV.url; SAFARI = os.environ.get('SAFARI') == '1'; SHOTS = os.environ.get('SHOTS', ''); ok_n = 0; schlecht = []; fehler = []

def ok(b, t):
    global ok_n
    print(('✓ ' if b else '✗ ') + t, flush=True)
    if b: ok_n += 1
    else: schlecht.append(t)

async def main():
    async with async_playwright() as p:
        br = None if SAFARI else await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        async def dev(n):
            if SAFARI: c = await p.webkit.launch_persistent_context(tempfile.mkdtemp(prefix='briefanger_'), locale='de-CH', viewport={'width': 390, 'height': 800}, service_workers='block'); q = c.pages[0]
            else: c = await br.new_context(viewport={'width': 390, 'height': 800}, locale='de-CH', color_scheme='dark', service_workers='block'); q = await c.new_page()
            q.on('pageerror', lambda e: fehler.append(n + ': ' + str(e))); return q
        async def bild(q, n):
            if SHOTS: await q.wait_for_timeout(500); await q.screenshot(path=os.path.join(SHOTS, n + '.png'))
        async def warte(q, js, t=30000, arg=None):   # auch für Bedingungen, die selber warten (async)
            ende = time.time() + t / 1000
            while True:
                try:
                    if await q.evaluate(js, arg): return
                except Exception as e:
                    if 'context' not in str(e) and 'navigation' not in str(e): raise   # die Seite lädt gerade neu
                if time.time() > ende: raise TimeoutError(js[:160])
                await asyncio.sleep(.15)
        async def auf(q, name): await q.evaluate("n=>openChat([...S.chats.values()].find(c=>chatTitle(c)===n).id)", name); await warte(q, "n=>S.cur&&chatTitle(S.chats.get(S.cur))===n&&S.drawn&&S.drawn.chat===S.cur", arg=name)
        A = await dev('A'); await erste(A, SRV, 'David', qr=False); inv = await A.evaluate('inviteUrl()')
        async def bei(n):
            q = await dev(n); await q.goto(inv); await q.fill('#nm', n); await q.click('[data-a=join]'); await q.wait_for_selector('#msgs:not(.hide)', timeout=30000); return q
        B = await bei('Boris'); C = await bei('Clara'); await warte(A, "()=>S.contacts.size===2")
        # 1. Angefangener Text bleibt beim Chat, in dem er getippt wurde
        await auf(A, 'Boris'); await A.fill('#txt', 'Nur fuer Boris gedacht'); await A.click('#btnBack'); await A.wait_for_timeout(200)
        ok('Entwurf' in await A.inner_text('#chatList .row:has-text("Boris")'), 'Entwurf steht in der Liste'); await bild(A, 'tk1_entwurf')
        await auf(A, 'Clara'); ok(await A.input_value('#txt') == '', 'Anderer Chat: Feld ist leer'); await A.fill('#txt', 'Fuer Clara'); await A.click('#btnSend')
        await warte(C, "()=>/Fuer Clara/.test(document.querySelector('#msgs').textContent)"); await auf(A, 'Boris'); ok(await A.input_value('#txt') == 'Nur fuer Boris gedacht', 'Zurück bei Boris: Entwurf ist wieder da')
        await A.wait_for_timeout(1200); await A.goto(URL); await A.wait_for_selector('#chatList .row'); await auf(A, 'Boris'); ok(await A.input_value('#txt') == 'Nur fuer Boris gedacht', 'Neu geöffnet: Entwurf ist noch da')
        await A.click('#btnSend'); await warte(B, "()=>/Nur fuer Boris/.test(document.querySelector('#msgs').textContent)"); await A.click('#btnBack'); await A.wait_for_timeout(200)
        ok('Entwurf' not in await A.inner_text('#chatList') and not await C.evaluate("()=>/Nur fuer Boris/.test(document.querySelector('#msgs').textContent)"), 'Gesendet an Boris, Entwurf weg, Clara hat nichts davon')
        # 2. Zwei Nachrichten kurz nacheinander gehen sofort raus (nicht erst beim nächsten Abholen)
        await auf(A, 'Boris'); await A.evaluate("()=>{window.__poll=poll;lastPoll=Date.now()+60000}"); t = time.time()
        for x in ('eins', 'zwei', 'drei'): await A.fill('#txt', 'Schnell ' + x); await A.click('#btnSend')
        await warte(A, "async()=>(await DB.all('out')).length===0&&(await DB.all('msgs')).filter(m=>/^Schnell/.test(m.x)&&m.st>=1).length===3", 8000); d = time.time() - t; ok(d < 4, f'Drei Nachrichten nacheinander sind nach {d:.1f} s draussen'); await A.evaluate("()=>{lastPoll=0}")
        # 3. Schneller Chatwechsel: Es erscheinen nie Nachrichten des anderen Chats
        await A.evaluate("""async()=>{const v=DB.byChat.bind(DB);DB.byChat=async id=>{const r=await v(id);if(/^c:/.test(id)&&chatTitle(S.chats.get(id))==='Boris')await sleep(900);return r}}""")
        await A.evaluate("()=>{const id=n=>[...S.chats.values()].find(c=>chatTitle(c)===n).id;S.cur=null;S.drawn=null;openChat(id('Boris'));setTimeout(()=>openChat(id('Clara')),120)}"); await A.wait_for_timeout(1800)
        z = await A.evaluate("()=>[document.querySelector('#chatName').textContent,document.querySelector('#msgs').textContent]"); ok(z[0] == 'Clara' and 'Fuer Clara' in z[1] and 'Schnell' not in z[1], 'Schneller Wechsel: nur Claras Nachrichten unter Claras Namen')
        # 4. Foto während des Hochladens gelöscht: geht nicht raus, taucht nicht wieder auf
        await A.goto(URL); await A.wait_for_selector('#chatList .row'); await auf(A, 'Boris')
        await A.evaluate("()=>{const a=api;api=async(n,o)=>{if(n==='bput')await sleep(1200);return a(n,o)}}")
        await A.evaluate("()=>{const f=new File([new Uint8Array(3500000)],'Falsches Bild.pdf',{type:'application/pdf'});sendFiles(S.chats.get(S.cur),[f],'Versehen')}"); await warte(A, "()=>S.uploading.size===1")
        await A.evaluate("async()=>{const m=(await DB.all('msgs')).find(m=>m.x==='Versehen');window.__id=m.id;await wipeMsg(m,true);sendObj(recipients(S.chats.get(m.chat)),{t:'del',id:m.id})}"); await warte(A, "()=>S.uploading.size===0"); await A.wait_for_timeout(5000)
        z = await A.evaluate("async()=>{const m=await DB.get('msgs',window.__id);return [m&&m.del,m&&m.x,m&&m.f,(await DB.keys('files')).length]}"); ok(z == [True, '', None, 0] and not await B.evaluate("async()=>(await DB.all('msgs')).some(m=>/Versehen/.test(m.x)||m.f)"), f'Beim Hochladen gelöscht: bleibt gelöscht, Boris bekommt nichts {z}')
        # 5. Hochladen bricht ab und macht beim nächsten Mal dort weiter
        await A.evaluate("()=>{window.__n=[];const a=api;let k=0;api=async(n,o)=>{if(n==='bput'){const i=+/&i=(\\d+)/.exec(o.q)[1];window.__n.push(i);if(i===2&&!k++)throw new Error('weg')}return a(n,o)}}")
        await A.evaluate("()=>{const u=new Uint8Array(4300000);for(let i=0;i<u.length;i+=65536)crypto.getRandomValues(u.subarray(i,Math.min(u.length,i+65536)));window.__f=new File([u],'Plan.pdf',{type:'application/pdf'});sendFiles(S.chats.get(S.cur),[window.__f],'Mit Unterbruch')}")
        await warte(B, "async()=>(await DB.all('msgs')).some(m=>/Mit Unterbruch/.test(m.x))", 40000); n = await A.evaluate('window.__n'); ok(n == [0, 1, 2, 2, 3, 4], f'Nach dem Unterbruch geht es bei Stück 3 weiter, nicht von vorne {n}')
        await B.evaluate("async()=>{const m=(await DB.all('msgs')).find(m=>/Mit Unterbruch/.test(m.x));await fetchFile(m,m.f[0])}"); h = "async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))].join()"
        ok(await B.evaluate("async()=>{const m=(await DB.all('msgs')).find(m=>/Mit Unterbruch/.test(m.x));return (%s)(await DB.get('files',m.f[0].b))}" % h) == await A.evaluate("()=>(%s)(window.__f)" % h), 'Die Datei kommt unverändert an')
        # 6. Hängende Verbindung: Abholen gibt auf und versucht es wieder
        await A.goto(URL); await A.wait_for_selector('#chatList .row'); haengt = [0]
        async def stau(route):
            haengt[0] += 1
            if haengt[0] == 1: return   # keine Antwort, nie
            await route.continue_()
        await A.evaluate("()=>{const a=api;api=(n,o)=>a(n,n==='poll'?Object.assign({},o,{frist:2500}):o)}"); await A.route('**/*a=poll*', stau)
        for _ in range(200):                # erst senden, wenn wirklich eine Anfrage hängt
            if haengt[0]: break
            await A.wait_for_timeout(100)
        await B.fill('#txt', 'Trotz Stau'); await B.click('#btnSend')
        await warte(A, "async()=>(await DB.all('msgs')).some(m=>/Trotz Stau/.test(m.x))", 25000); ok(haengt[0] > 1, 'Hängende Anfrage: nach der Zeitgrenze geht es weiter'); await A.unroute('**/*a=poll*')
        # 7. Neues Gruppenmitglied schreibt, bevor seine Vorstellung da ist: Nachricht wird nachgereicht
        await A.evaluate("async()=>{const id=n=>[...S.contacts.values()].find(c=>c.name===n).id;const b=id('Boris'),q=queue;window.__spaeter=[];window.__sperr=true;queue=(c,o,m)=>c.id===b&&window.__sperr?void window.__spaeter.push([c,o,m]):q(c,o,m);await createGroup('Baustelle',[b,id('Clara')])}")
        await warte(C, "()=>[...S.chats.values()].some(c=>c.name==='Baustelle')"); await C.evaluate("()=>sendText([...S.chats.values()].find(c=>c.name==='Baustelle'),'Clara war schneller')"); await warte(C, "async()=>(await DB.all('out')).length===0")
        await warte(B, "async()=>((await DB.get('kv','fremd'))||{l:[]}).l.length===1"); ok(not await B.evaluate("()=>[...S.chats.values()].some(c=>c.name==='Baustelle')"), 'Boris kennt weder Gruppe noch Clara: Paket wird aufgehoben')
        await A.evaluate("async()=>{window.__sperr=false;for(const x of window.__spaeter)await queue(...x);kickOut()}"); await warte(B, "async()=>(await DB.all('msgs')).some(m=>m.x==='Clara war schneller'&&m.chat[0]==='g')"); ok(await B.evaluate("async()=>(await DB.get('kv','fremd')).l.length") == 0, 'Sobald die Gruppe da ist, erscheint auch Claras Nachricht')
        # 8. Bestätigungen gleichzeitig: keine geht verloren
        z = await A.evaluate("async()=>{const ch=S.chats.get([...S.chats.keys()].find(k=>k[0]==='g'));const m=await newMsg(ch,{x:'Stand'});const ids=ch.members.filter(b=>b!==S.me.box);await Promise.all([msgSent(m.id),msgSent(m.id),...ids.map(i=>onAck(S.contacts.get(i),[m.id],2)),...ids.map(i=>onReact(S.contacts.get(i),{id:m.id,e:'👍'})),...ids.map(i=>onAck(S.contacts.get(i),[m.id],3))]);const n=await DB.get('msgs',m.id);return [n.pend,n.st,n.dl.length,n.rd.length,Object.keys(n.re).length]}"); ok(z == [0, 3, 2, 2, 2], f'Sechs Rückmeldungen im gleichen Moment: alle gezählt {z}')
        # 9. Lange Chats: frühere Nachrichten erreichbar, Leeren geht schnell
        await A.evaluate("async()=>{const ch=[...S.chats.values()].find(c=>chatTitle(c)==='Clara'),t0=Date.now()-1300*60000;for(let i=0;i<1300;i++)await DB.put('msgs',{id:rid(12),chat:ch.id,ts:t0+i*60000,from:i%2?'me':ch.id.slice(2),x:'Nr '+i,r:null,f:null,v:null,st:3,pend:0,n:1,dl:[],rd:[],re:{},exp:0,seen:1})}")
        await auf(A, 'Clara'); await A.wait_for_timeout(500); z = await A.evaluate("()=>{const b=document.querySelector('#msgs');return [b.querySelectorAll('[data-id]').length,!!b.querySelector('[data-frueher]'),Math.round(b.scrollHeight-b.scrollTop-b.clientHeight)]}"); ok(z[0] == 500 and z[1] and z[2] < 5, f'Die letzten 500 sind da, zuunterst {z}')
        await A.evaluate("()=>{document.querySelector('#msgs').scrollTop=0}"); await bild(A, 'tk2_frueher'); vor = await A.evaluate("()=>{const e=document.querySelector('#msgs .m');return [e.dataset.id,Math.round(e.getBoundingClientRect().top)]}")
        await A.click('[data-frueher]'); await warte(A, "()=>document.querySelectorAll('#msgs [data-id]').length===1000"); nach = await A.evaluate("id=>Math.round(document.querySelector(`.m[data-id=\"${id}\"]`).getBoundingClientRect().top)", vor[0]); ok(abs(nach - vor[1]) < 90, f'Frühere dazu: Die Stelle bleibt stehen (vorher {vor[1]}, nachher {nach})')
        await A.evaluate("()=>{document.querySelector('#msgs').scrollTop=0}"); await A.click('[data-frueher]'); await warte(A, "()=>document.querySelectorAll('#msgs [data-id]').length>1290&&!document.querySelector('[data-frueher]')"); ok(await A.evaluate("()=>!!document.querySelector('.sys.schutz')"), 'Ganz oben: alle Nachrichten und der Hinweis zur Verschlüsselung')
        t = time.time(); await A.evaluate("()=>chatMenu()"); await A.click('[data-a=clear]'); await A.locator('.sheet [data-ok]').last.click(); await warte(A, "async()=>(await DB.byChat(S.cur)).length===0", 60000); d = time.time() - t; ok(d < 15, f'1300 Nachrichten geleert in {d:.1f} s')
        # 10. Zwei Fenster: Nur das neuere arbeitet, das andere ruht und übernimmt wieder
        hat = await A.evaluate("()=>!!navigator.locks")
        if hat:
            await A.wait_for_timeout(1000); A2 = await A.context.new_page(); A2.on('pageerror', lambda e: fehler.append('A2: ' + str(e))); await A2.goto(URL); await A2.wait_for_selector('#chatList .row', timeout=20000)
            await A.wait_for_selector('#ruht', timeout=15000); await bild(A, 'tk3_ruht'); ok(await A.evaluate('()=>S.ruht'), 'Zweites Fenster offen: das erste ruht')
            D = await dev('Dora'); await D.goto(await A2.evaluate('inviteUrl()')); await D.fill('#nm', 'Dora'); await D.click('[data-a=join]'); await D.wait_for_selector('#msgs:not(.hide)', timeout=30000); await D.fill('#txt', 'Hier ist Dora'); await D.click('#btnSend')
            await warte(A2, "async()=>(await DB.all('msgs')).some(m=>/Hier ist Dora/.test(m.x))"); ok(True, 'Neuer Kontakt und Nachricht kommen im zweiten Fenster an')
            await A.bring_to_front(); await A.click('[data-a=hier]'); await A.wait_for_selector('#chatList .row', timeout=20000); await A2.wait_for_selector('#ruht', timeout=15000)
            ok(await A.evaluate("async()=>[...S.contacts.values()].some(c=>c.name==='Dora')&&(await DB.all('msgs')).some(m=>/Hier ist Dora/.test(m.x))"), '«Hier weitermachen»: erstes Fenster mit allem Neuen, das zweite ruht')
            await A.close(); await warte(A2, "()=>!document.querySelector('#ruht')&&!!document.querySelector('#chatList .row')&&!S.ruht", 30000); ok(True, 'Erstes Fenster zu: das zweite macht von selber weiter')
        else: print('– Fenster-Regel: dieser Browser kennt Web Locks hier nicht')
        print('FEHLER:', fehler, '| schlecht:', schlecht, '|', ok_n, 'gut'); sys.exit(1 if fehler or schlecht else 0)
asyncio.run(main())
