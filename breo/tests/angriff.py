# Breo-Test: Was passiert, wenn ein Kontakt eigens gebaute Nachrichten schickt? Start wie e2e.py (frischer Server).
import os, asyncio
from playwright.async_api import async_playwright
URL = os.environ.get('FUNKBOX_URL', 'http://localhost:8080/breo.php')
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        fremd = []; fehler = []
        async def dev(n):
            c = await br.new_context(viewport={'width': 390, 'height': 800}, locale='de-CH'); q = await c.new_page()
            q.on('pageerror', lambda e: fehler.append(n + ': ' + str(e))); q.on('request', lambda r: fremd.append(r.url) if 'boese' in r.url else None)
            await q.add_init_script("window.__x=0"); return q
        async def warte(q, js, t=25000): await q.wait_for_function(js, timeout=t)
        A = await dev('A'); await A.goto(URL); await A.fill('#nm', 'David'); await A.click('[data-a=admin]'); await A.wait_for_selector('#qrHere canvas'); inv = await A.evaluate('inviteUrl()'); await A.click('[data-x]')
        async def bei(n):
            q = await dev(n); await q.goto(inv); await q.fill('#nm', n); await q.click('[data-a=join]'); await q.wait_for_selector('#msgs:not(.hide)', timeout=20000); return q
        B = await bei('Boris'); C = await bei('Clara')
        await warte(A, "()=>[...S.contacts.values()].length===2"); vor = await A.evaluate("[...S.contacts.values()].map(c=>[c.name,c.p,c.s,c.w]).sort()")
        senden = "async o=>{const c=[...S.contacts.values()].find(x=>x.name==='David');await sendObj([c],o)}"
        X = '"><img src=x onerror="window.__x=1;parent.__x=1"><b x="'
        # 1. eingeschleuster Code in Kennung, Bildmassen, Vorschaubild, Dateiname, Reaktion, Zitat
        await B.evaluate(senden, {'t': 'm', 'id': 'abc' + X, 'ts': 1, 'x': 'Kennung'})
        sv = await B.evaluate('S.me.server'); bid = 'A' * 24; k = 'B' * 43
        await B.evaluate(senden, {'t': 'm', 'id': 'boeseMassen01', 'ts': 2, 'x': 'Masse', 'f': [{'b': bid, 'k': k, 's': '9' + X, 'mt': 'image/jpeg', 'n': X + '/../x.jpg', 'w': '1' + X, 'h': '2' + X, 'th': 'https://boese.example/spion.gif', 'sv': sv}, {'b': bid, 'k': k, 's': 5, 'mt': 'text/html', 'n': 'a\u202egpj.html', 'sv': 'https://boese.example/x?fb'}]})
        await B.evaluate(senden, {'t': 'm', 'id': 'normal000001', 'ts': 3, 'x': '<img src=x onerror="window.__x=1"> https://ok.example/"onmouseover="x', 'r': {'id': X, 'x': X, 'a': X}, 'e': 1})
        await warte(A, "()=>[...document.querySelectorAll('#chatList .row')].some(e=>/onerror/.test(e.textContent))"); await A.click('#chatList .row:has-text("Boris")'); await A.wait_for_timeout(1500)
        await B.evaluate(senden, {'t': 're', 'id': 'normal000001', 'e': '<b>x</b>'}); await A.wait_for_timeout(4500)
        z = await A.evaluate("""async()=>{const ms=(await DB.all('msgs')).filter(m=>m.from!=='sys');return {x:window.__x,ids:ms.map(m=>m.id),f:ms.filter(m=>m.f).map(m=>m.f),exp:[...S.chats.values()].map(c=>c.exp),bad:document.querySelectorAll('#msgs img[onerror],#msgs b[x],#msgs .reacts b').length,r:ms.filter(m=>m.r).map(m=>m.r)}}""")
        print(z); assert z['x'] == 0 and z['bad'] == 0 and all('<' not in i for i in z['ids']) and not any(z['exp'])
        f = z['f'][0]; assert len(z['f']) == 1 and len(f) == 1 and 'th' not in f[0] and 'w' not in f[0] and '/' not in f[0]['n'] and f[0]['s'] == 0
        assert not fremd, fremd; print('1 eingeschleuster Code: bleibt Text, nichts von fremden Servern geladen')
        # 2. Boris gibt sich als Clara aus (ihre Kennung, sein Schlüssel) und will ihre Nachrichten auf seinen Server lenken
        await B.evaluate("""async cl=>{const c=[...S.contacts.values()].find(x=>x.name==='David');const pkt=await sealHello(cardOf(c),{t:'hello',c:{n:'Clara',b:cl[0],w:S.me.wk,p:S.me.pub,s:S.me.server}});await api('put',{method:'POST',server:c.s,h:{'X-Box':c.id,'X-Write':c.w},body:pkt});
          const p2=await sealHello(cardOf(c),{t:'hello',c:{n:'Klara',b:cl[0],w:cl[1],p:cl[2],s:'https://boese.example/x?fb'}});await api('put',{method:'POST',server:c.s,h:{'X-Box':c.id,'X-Write':c.w},body:p2})}""", await C.evaluate("[S.me.box,S.me.wk,S.me.pub]"))
        await warte(A, "async()=>(await DB.all('msgs')).some(m=>m.sys&&/auszugeben/.test(m.x))")
        await A.wait_for_timeout(3500); nach = await A.evaluate("[...S.contacts.values()].map(c=>[c.name,c.p,c.s,c.w]).sort()"); assert nach == vor, (vor, nach); print('2 Verstellen als andere Person: abgewiesen und gemeldet')
        # 3. Fremder in einer Gruppe: Frist setzen, schreiben, übernehmen
        await C.evaluate("(async()=>{await createGroup('Clara und David',[...S.contacts.values()].map(c=>c.id))})()"); await warte(A, "()=>[...S.chats.values()].some(c=>c.type==='g')")
        gid = await A.evaluate("[...S.chats.values()].find(c=>c.type==='g').id.slice(2)")
        await B.evaluate(senden, {'t': 'set', 'g': gid, 'e': 3600}); await B.evaluate(senden, {'t': 'm', 'id': 'gruppe000001', 'ts': 5, 'g': gid, 'x': 'drin?'}); await B.evaluate(senden, {'t': 'gi', 'g': {'id': gid, 'n': 'Übernommen', 'a': 'x', 'm': []}}); await B.evaluate(senden, {'t': 'm', 'id': 'ende00000001', 'ts': 6, 'x': 'fertig'})
        await warte(A, "async()=>!!(await DB.get('msgs','ende00000001'))"); g = await A.evaluate("(async()=>{const c=[...S.chats.values()].find(c=>c.type==='g');return [c.name,c.exp,!!(await DB.get('msgs','gruppe000001')),c.members.length]})()")
        assert g == ['Clara und David', 0, False, 2], g; print('3 Gruppe: Aussenstehende können nichts ändern')
        # 4. Kein Speicherplatz: Die Nachricht wartet auf dem Server und kommt später
        await A.evaluate("(()=>{window._put=DB.put.bind(DB);DB.put=(st,v,k)=>st==='msgs'?Promise.reject(new DOMException('voll','QuotaExceededError')):window._put(st,v,k)})()")
        await C.evaluate("(async()=>{const c=[...S.contacts.values()].find(x=>x.name==='David');await sendText(await ensureChat('c:'+c.id),'Bei vollem Speicher')})()"); await A.wait_for_timeout(6000)
        if os.environ.get('LAUT'): print(await A.evaluate("(async()=>[$('#netStatus').className,$('#netStatus').textContent,(await DB.all('msgs')).map(m=>m.x).slice(-4),S.me.lastSeq,DB.put===window._put])()"))
        assert await A.is_visible('#paneChat .netst') and 'Speicherplatz' in await A.inner_text('#paneChat .netst') and not await A.evaluate("(async()=>(await DB.all('msgs')).some(m=>m.x==='Bei vollem Speicher'))()")
        await A.evaluate("(()=>{DB.put=window._put})()"); await warte(A, "async()=>(await DB.all('msgs')).some(m=>m.x==='Bei vollem Speicher')"); await A.wait_for_timeout(3500); assert not await A.is_visible('#paneChat .netst'); print('4 Voller Speicher: nichts verloren')
        # 5. Gelöscht oder abgelaufen heisst überall weg: im Chat, in der Liste, in der Datenbank
        await B.evaluate("(async()=>{const c=[...S.contacts.values()].find(x=>x.name==='David');const ch=await ensureChat('c:'+c.id);await sendText(ch,'Der Code ist 4711')})()")
        liste = "()=>document.querySelector('#chatList').textContent"; await warte(A, "()=>document.querySelector('#chatList').textContent.includes('4711')")
        await B.evaluate("(async()=>{const m=(await DB.all('msgs')).find(m=>m.x==='Der Code ist 4711');const ch=S.chats.get(m.chat);await wipeMsg(m,true);await vorschauNeu(m.chat);await sendObj(recipients(ch),{t:'del',id:m.id})})()")
        await warte(A, "()=>!document.querySelector('#chatList').textContent.includes('4711')"); assert '4711' not in await A.evaluate("(async()=>JSON.stringify([await DB.all('msgs'),await DB.all('chats')]))()")
        await B.evaluate(senden, {'t': 'm', 'id': 'kurz00000001', 'ts': 9, 'x': 'Nur kurz 0815', 'e': 1}); await warte(A, "()=>document.querySelector('#chatList').textContent.includes('0815')")
        await A.evaluate("(async()=>{const m=await DB.get('msgs','kurz00000001');m.exp=Date.now()-10;await DB.put('msgs',m);S.chats.get(m.chat).hadExp=true;await cleanup()})()")
        assert '0815' not in await A.evaluate(liste) and '0815' not in await A.evaluate("(async()=>JSON.stringify([await DB.all('msgs'),await DB.all('chats')]))()"); print('5 Gelöscht oder abgelaufen: auch aus der Liste weg')
        print('FEHLER:', fehler); assert not fehler; await br.close()
asyncio.run(main())
