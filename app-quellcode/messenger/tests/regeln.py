# Regeln, Blockieren, Melden: drei Personen gegen einen echten PHP-Server (startet selber, siehe testserver.py).
# Start: python3 tests/regeln.py
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testserver import Server, erste, REGELN
REGELN['zeigen'] = True; SRV = Server(); fehler = []
JA = '#regeln [data-a=ja]'

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        async def handy(name):
            c = await br.new_context(viewport={'width': 390, 'height': 800}, locale='de-CH'); q = await c.new_page()
            q.on('pageerror', lambda e: fehler.append(f'{name}: {e}')); return q
        async def steht(q, sel, text, t=20000): await q.wait_for_function('([s,t])=>[...document.querySelectorAll(s)].some(e=>e.textContent.includes(t))', arg=[sel, text], timeout=t)
        async def da(q, f, arg=None, t=25):   # fragt die Datenbank ab, bis es stimmt
            for _ in range(t * 5):
                if await q.evaluate(f, arg): return
                await q.wait_for_timeout(200)
            raise AssertionError('Kommt nicht an: ' + str(arg or f))
        async def schreibt(q, text): await q.fill('#txt', text); await q.click('#btnSend'); await da(q, "t=>DB.all('msgs').then(l=>l.some(m=>m.x===t&&m.st>0))", text)
        oben = "s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!x&&(x===e||e.contains(x))}"
        kennung = "n=>[...S.contacts.values()].find(c=>c.name===n).id"
        alles = "()=>DB.all('msgs').then(l=>l.map(m=>m.x).join(' | '))"

        # 1. Regeln: vor der ersten Nachricht, lassen sich nicht wegdrücken, danach nie wieder; in den Einstellungen nachlesen
        A, B, C = await handy('A'), await handy('B'), await handy('C')
        await erste(A, SRV, qr=False); await A.wait_for_selector(JA); assert await A.evaluate(oben, JA)
        ein = await A.evaluate('inviteUrl()'); await B.goto(ein); await B.fill('#nm', 'Anna'); await B.click('[data-a=join]'); await B.wait_for_selector(JA)
        assert 'Beleidigungen' in await B.inner_text('#regeln') and 'melde sie' in await B.inner_text('#regeln')
        await B.wait_for_selector('#msgs:not(.hide)', state='attached'); assert not await B.evaluate(oben, '#txt'), 'Schreiben geht schon vor dem Bestätigen'
        await B.keyboard.press('Escape'); await B.reload(); await B.wait_for_selector(JA); print('Regeln stehen auch nach dem Neuladen zuerst da: ok')
        await B.click(JA); assert await B.locator('#regeln').count() == 0; await B.wait_for_timeout(400); await B.reload(); await B.wait_for_selector('#chatList .row'); await B.wait_for_timeout(600); assert await B.locator('#regeln').count() == 0
        await A.click(JA); await B.evaluate('settings()'); await B.click('[data-a=regeln]'); await steht(B, '.sheet', 'Beleidigungen'); await B.mouse.click(5, 5); await B.evaluate("()=>document.querySelectorAll('.full,.ov').forEach(e=>e.remove())"); print('Einmal bestätigt, in den Einstellungen nachzulesen: ok')

        # 2. Melden: aus einer Gruppe an die Person, die eingeladen hat; mit Text, Ort und Grund
        ein2 = await B.evaluate('inviteUrl()'); await C.goto(ein2); await C.fill('#nm', 'Chris'); await C.click('[data-a=join]'); await C.wait_for_selector(JA); await C.click(JA); await steht(B, '#chatList .row', 'Chris')
        await B.evaluate("(async()=>createGroup('Testgruppe',[...S.contacts.values()].map(c=>c.id)))()"); await steht(C, '#chatList .row', 'Testgruppe'); await steht(A, '#chatList .row', 'Testgruppe')
        await A.click('#chatList .row:has-text("Testgruppe")'); await schreibt(A, 'Etwas Gemeines'); await C.click('#btnBack'); await C.click('#chatList .row:has-text("Testgruppe")'); await steht(C, '#msgs .m', 'Etwas Gemeines')
        mid = await C.evaluate("()=>DB.all('msgs').then(l=>l.find(m=>m.x==='Etwas Gemeines').id)")
        await C.evaluate("id=>msgMenu(document.querySelector('.m[data-id=\"'+id+'\"]'),60,300)", mid); await C.click('.ctx [data-a=melden]'); t = await C.inner_text('.sheet'); assert 'David' in t and 'geht an Anna' in t, t
        await C.fill('#mw', 'Das war nicht nett'); await C.click('.sheet [data-ok]')
        await da(B, "()=>DB.all('msgs').then(l=>l.some(m=>/Meldung über David/.test(m.x||'')))"); x = await B.evaluate("()=>DB.all('msgs').then(l=>l.find(m=>/Meldung über David/.test(m.x||'')).x)")
        assert 'Etwas Gemeines' in x and 'Testgruppe' in x and 'Das war nicht nett' in x, x; assert 'Meldung über' not in await A.evaluate(alles), 'Die gemeldete Person darf nichts davon sehen'; print('Meldung kommt bei der einladenden Person an, sonst nirgends: ok')
        await B.evaluate("n=>{const c=[...S.contacts.values()].find(c=>c.name===n);melden(c)}", 'David'); assert 'keinen Admin' in await B.inner_text('.sheet') and await B.locator('.sheet [data-ok]').count() == 0; await B.evaluate("()=>document.querySelectorAll('.ov').forEach(e=>e.remove())"); print('Ist die gemeldete Person selber die oberste: sagt es, Blockieren bleibt: ok')
        # eigene Nachrichten haben kein «Melden»
        await A.evaluate("()=>{const e=[...document.querySelectorAll('.m.me')].pop();msgMenu(e,60,300)}"); await A.wait_for_selector('.ctx'); assert await A.locator('.ctx [data-a=melden]').count() == 0; await A.evaluate("()=>document.querySelectorAll('.ctx').forEach(e=>e.remove())")

        # 3. Blockieren: allein und in der Gruppe kommt nichts mehr an; die andere Seite merkt nichts
        david = await C.evaluate(kennung, 'David'); await C.evaluate('id=>contactPage(id)', david); await C.click('.full [data-a=block]'); assert 'David' in await C.inner_text('.sheet'); await C.click('.sheet [data-no]'); assert not await C.evaluate("id=>S.contacts.get(id).block", david), 'Abbrechen blockiert trotzdem'
        await C.click('.full [data-a=block]'); await C.click('.sheet [data-ok]'); await C.wait_for_function("id=>S.contacts.get(id).block===1", arg=david); await steht(C, '.full [data-a=block]', 'aufheben'); await C.evaluate("()=>document.querySelectorAll('.full').forEach(e=>e.remove())")
        await schreibt(A, 'Nach dem Blockieren, Gruppe'); await da(B, "()=>DB.all('msgs').then(l=>l.some(m=>m.x==='Nach dem Blockieren, Gruppe'))"); await C.wait_for_timeout(5000); assert 'Nach dem Blockieren' not in await C.evaluate(alles), 'Blockiert, kommt aber in der Gruppe an'
        await schreibt(B, 'Von Anna') if await B.is_visible('#txt') else await B.evaluate("(async()=>{openChat([...S.chats.values()].find(c=>c.name==='Testgruppe').id)})()"); await schreibt(B, 'Von Anna an alle'); await steht(C, '#msgs .m', 'Von Anna an alle'); print('Gruppe: die blockierte Person fehlt, alle anderen kommen an: ok')
        # direkt: Chat öffnen, kein Eingabefeld, «Blockiert» steht oben; Nachricht von dort kommt nicht an
        chris = await A.evaluate("()=>[...S.contacts.values()].find(c=>c.name==='Chris').id"); await A.evaluate("id=>ensureChat('c:'+id).then(()=>openChat('c:'+id))", chris); await schreibt(A, 'Direkt nach dem Blockieren'); await C.wait_for_timeout(5000); assert 'Direkt nach dem' not in await C.evaluate(alles), 'Blockiert, kommt aber direkt an'
        assert await A.locator('.m.fehl').count() == 0, 'Die andere Seite merkt etwas'
        await C.evaluate("id=>ensureChat('c:'+id).then(()=>openChat('c:'+id))", david); await steht(C, '#chatSub', 'Blockiert'); assert not await C.is_visible('#txt'); print('Direkt: nichts kommt an, kein Eingabefeld, die andere Seite merkt nichts: ok')
        # eine neue Gruppe der blockierten Person erscheint nicht; in der Auswahl für Gruppen fehlt sie
        await A.evaluate("id=>createGroup('Fangnetz',[id])", chris); await C.wait_for_timeout(4000); assert not await C.evaluate("()=>[...S.chats.values()].some(c=>c.name==='Fangnetz')"), 'Blockierte Person zieht einen in eine neue Gruppe'
        # löschen hebt die Blockierung nicht auf; sie steht in den Einstellungen und lässt sich dort aufheben
        await C.evaluate("async()=>{for(const c of [...S.chats.values()])if(c.type==='g')await deleteChat(c.id)}")   # keine gemeinsame Gruppe mehr: sonst bliebe der Kontakt ohnehin stehen
        await C.evaluate('id=>kontaktLoeschen(id)', david); assert await C.evaluate("id=>!!(S.contacts.get(id)||{}).block", david), 'Nach dem Löschen nicht mehr blockiert'
        await C.reload(); await C.wait_for_selector('#chatList .row'); await C.evaluate('settings()'); await steht(C, '.full [data-a=blockierte]', '(1)'); await C.click('.full [data-a=blockierte]'); await C.click('.sheet [data-b]'); await C.click('.full [data-a=block]'); await C.wait_for_function("id=>!S.contacts.get(id).block", arg=david); await C.evaluate("()=>document.querySelectorAll('.full').forEach(e=>e.remove())")
        await A.evaluate("id=>openChat('c:'+id)", chris); await schreibt(A, 'Wieder da'); await da(C, "()=>DB.all('msgs').then(l=>l.some(m=>m.x==='Wieder da'))"); assert 'Direkt nach dem' not in await C.evaluate(alles); print('Bleibt nach dem Löschen und Neuladen, lässt sich aufheben: ok')

        # 4. In der App: Die Meldung geht an den Admin der Firma; was auf einem Gerät blockiert ist, ist es auf allen eigenen
        from eltern import Geraet, abgleich, ruhe
        from geraete import vorladen
        REGELN['zeigen'] = False; srv = Server(); g = lambda *a, **k: Geraet(br, srv, *a, fehler=fehler, chef='u1', **k)
        david, anna, chris = g('u1', 'David Muster', 'Handy', 'pw-david'), g('u2', 'Anna Beispiel', 'Handy', 'pw-anna'), g('u3', 'Chris Exempel', 'Handy', 'pw-chris')
        for d in (david, anna, chris): await (await d.auf()).bereit()
        await abgleich(david, anna, chris); await ruhe(david, anna, chris); bd, ba, bc = await david.box(), await anna.box(), await chris.box()
        await chris.senden('c:' + ba, 'Ganz gemein'); await ruhe(chris, anna)
        await anna.ev("async b=>{const m=(await DB.byChat('c:'+b)).find(m=>m.x==='Ganz gemein');melden(S.contacts.get(b),m)}", bc); t = await anna.fr.inner_text('.sheet'); assert 'geht an David Muster' in t, t
        await anna.fr.click('.sheet [data-ok]'); await ruhe(anna, david, chris); t = ' | '.join(await david.texte('c:' + ba)); assert 'Meldung über Chris Exempel' in t and 'Ganz gemein' in t, t; assert 'Meldung' not in ' '.join(await chris.texte('c:' + ba))
        await david.ev("b=>melden(S.contacts.get(b))", bc); assert 'keinen Admin' in await david.fr.inner_text('.sheet'); print('In der App geht die Meldung an den Admin: ok')
        tab = g('u2', 'Anna Beispiel', 'Tablet', 'pw-anna', breite=820); recs = await anna.pg.evaluate('()=>REC'); tab.vor = recs; await vorladen(tab, recs); await tab.auf(); await tab.fr.click('.onb [data-a=ja]', timeout=20000); await tab.bereit2()
        for _ in range(3): await abgleich(anna, tab, david, chris); await ruhe(anna, tab, n=4)
        assert await tab.box() == ba, 'Das zweite Gerät ist nicht verbunden'
        await anna.ev("b=>blockieren(S.contacts.get(b),true)", bc); await ruhe(anna, tab, n=4); assert await tab.ev("b=>S.contacts.get(b).block", bc) == 1, 'Auf dem zweiten Gerät nicht blockiert'
        await chris.senden('c:' + ba, 'Nochmals'); await ruhe(chris, anna, tab, n=4); x = [' '.join(await d.texte('c:' + bc)) for d in (anna, tab)]; assert all('Nochmals' not in t for t in x), 'Kommt auf einem eigenen Gerät trotzdem an'
        await tab.ev("b=>blockieren(S.contacts.get(b),false)", bc); await ruhe(tab, anna, n=4); assert not await anna.ev("b=>S.contacts.get(b).block", bc); await chris.senden('c:' + ba, 'Wieder gut'); await ruhe(chris, anna, tab, n=4)
        x = [' '.join(await d.texte('c:' + bc)) for d in (anna, tab)]; assert all('Wieder gut' in t for t in x), 'Nach dem Aufheben fehlt die Nachricht'; srv.zu(); print('Blockieren und Aufheben gelten auf allen eigenen Geräten: ok')
        assert not fehler, fehler; print('Alles in Ordnung')
try: asyncio.run(main())
finally: SRV.zu()
