# Breo-Test mit mehreren «Handys» (getrennte Browser-Profile) gegen einen echten PHP-Server.
# Start: im Breo-Ordner «php -S 127.0.0.1:8080», dann «python3 tests/e2e.py».
# Vorher den Ordner funkbox-daten löschen (frischer Server). Braucht: pip install playwright pillow; playwright install chromium
import os
import asyncio, sys, io, base64, tempfile
from playwright.async_api import async_playwright
from PIL import Image

URL = os.environ.get('FUNKBOX_URL', 'http://localhost:8080/breo.php')
SHOTS = os.path.join(os.path.dirname(__file__), 'bilder') + '/'
SAFARI = os.environ.get('BROWSER') == 'webkit'      # in der Technik von iPhone und Mac prüfen (playwright install webkit); dort gibt es keine künstliche Kamera
errors = []

def jpeg_bytes():
    im = Image.new('RGB', (2400, 1600), (40, 120, 200))
    for x in range(0, 2400, 100):
        for y in range(0, 1600, 100):
            if (x // 100 + y // 100) % 2: im.paste((240, 200, 60), (x, y, x + 100, y + 100))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=95); return b.getvalue()

async def newdev(br, name, mobile=True):
    if SAFARI:
        i = br.devices['iPhone 14']; ctx = await br.webkit.launch_persistent_context(tempfile.mkdtemp(prefix='breo_'), user_agent=i['user_agent'], viewport=i['viewport'], device_scale_factor=2, is_mobile=True, has_touch=True, locale='de-CH')
        await ctx.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})")      # wie vom Home-Bildschirm geöffnet
    else: ctx = await br.new_context(viewport={'width': 390, 'height': 800} if mobile else {'width': 1200, 'height': 800}, permissions=['microphone', 'camera'], locale='de-CH')
    pg = ctx.pages[0] if SAFARI else await ctx.new_page()
    pg.on('console', lambda m: m.type in ('error', 'warning') and errors.append(f'{name}: {m.text}'))
    pg.on('pageerror', lambda e: errors.append(f'{name} PAGEERROR: {e}'))
    return ctx, pg

async def wait_text(pg, sel, text, t=20000):
    await pg.wait_for_function('([s,t]) => [...document.querySelectorAll(s)].some(e => e.textContent.includes(t))', arg=[sel, text], timeout=t)

async def main():
    os.makedirs(SHOTS, exist_ok=True)
    async with async_playwright() as p:
        br = p if SAFARI else await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
        # Admin
        ca, A = await newdev(br, 'A')
        await A.goto(URL); await A.fill('#nm', 'David')
        await A.click('[data-a=admin]')
        await A.wait_for_selector('#qrHere canvas', timeout=15000)
        await A.screenshot(path=SHOTS + '01_admin_qr.png')
        inv = await A.evaluate('inviteUrl()')
        print('Einladung', len(inv), 'Zeichen')
        await A.click('[data-x]')
        # B tritt über Link bei
        cb, B = await newdev(br, 'B')
        await B.goto(inv); await B.wait_for_selector('#nm')
        await B.screenshot(path=SHOTS + '02_onboarding_invite.png')
        await B.fill('#nm', 'Anna'); await B.click('[data-a=join]')
        await B.wait_for_selector('#msgs:not(.hide)', timeout=15000)
        # A bekommt Hallo
        await wait_text(A, '#chatList .row', 'Anna'); print('A sieht Anna')
        # B schreibt
        await B.fill('#txt', 'Hoi David, funktioniert das? 🔒'); await B.click('#btnSend')
        await A.click('#chatList .row'); await wait_text(A, '#msgs .m', 'funktioniert das')
        print('Text angekommen')
        await A.fill('#txt', 'Ja! Ende-zu-Ende 👍 https://example.org'); await A.click('#btnSend')
        await wait_text(B, '#msgs .m', 'Ende-zu-Ende')
        # Stand in Worten: B hat den Chat offen -> gelesen
        await A.wait_for_selector('.m.me .stand.s3', timeout=20000); print('Gelesen bei A:', await A.inner_text('.m.me.last .meta'))
        # Foto in Originalgrösse
        jb = jpeg_bytes()
        await A.set_input_files('#photoPick', files=[{'name': 'foto.jpg', 'mimeType': 'image/jpeg', 'buffer': jb}])
        await A.fill('#svCap', 'Originalfoto'); await A.click('[data-send]')
        await wait_text(B, '#msgs .m', 'Originalfoto', 30000)
        await B.wait_for_function("() => { const i=[...document.querySelectorAll('#msgs img[data-fid]')].pop(); return i && i.src.startsWith('blob:'); }", timeout=30000)
        size = await B.evaluate("(async()=>{const ms=await DB.all('msgs');const m=ms.find(x=>x.f);const b=await DB.get('files',m.f[0].b);return [b.size,m.f[0].w,m.f[0].h]})()")
        print('Foto bei B:', size, 'Original', len(jb), 'Bytes')
        assert size[0] == len(jb) and size[1] == 2400, 'Foto nicht in Originalgrösse!'
        if not SAFARI:
            # Video mit der Kamera (Auslöser halten)
            await A.click('#btnCam'); await A.wait_for_function("()=>{const v=document.querySelector('#cam video');return v&&v.videoWidth>0}", timeout=15000)
            bb = await (await A.query_selector('#shutter')).bounding_box(); await A.mouse.move(bb['x'] + 40, bb['y'] + 40); await A.mouse.down(); await A.wait_for_timeout(2600); await A.mouse.up()
            await A.wait_for_selector('#sendv video', timeout=15000); await A.click('[data-send]')
            await B.wait_for_selector('#msgs [data-vid]', timeout=30000)
            vsize = await B.evaluate("(async()=>{for(let k=0;k<40;k++){const ms=await DB.all('msgs');const m=ms.find(x=>x.f&&x.f[0].mt.startsWith('video/'));if(m){const b=await DB.get('files',m.f[0].b);if(b)return [b.size,m.f[0].s,m.f[0].mt,m.f[0].d];}await sleep(500)}return null})()")
            print('Video bei B:', vsize)
            assert vsize and vsize[0] == vsize[1], 'Video nicht vollständig angekommen!'
            # Sprachnotiz (künstliches Mikrofon)
            await A.click('#btnMic'); await A.wait_for_timeout(2500); assert await A.is_visible('#recBar') and await A.evaluate("document.querySelectorAll('#recWave i').length")>8; await A.click('#recSend')
            await B.wait_for_selector('#msgs .voice', timeout=30000)
            vinfo = await B.evaluate("(async()=>{const ms=await DB.all('msgs');const m=ms.find(x=>x.v);await sleep(3000);const b=await DB.get('files',m.v.b);return [m.v.mt, m.v.d, b&&b.size]})()")
            print('Sprachnotiz bei B:', vinfo); assert vinfo[2]
            # Aufnahme verwerfen: nichts geht raus; Chat verlassen während der Aufnahme: auch nichts
            n0 = await A.evaluate("DB.all('msgs').then(x=>x.length)"); await A.click('#btnMic'); await A.wait_for_timeout(1200); await A.click('#recCancel'); await A.wait_for_timeout(300)
            await A.click('#btnMic'); await A.wait_for_timeout(1200); await A.click('#btnBack'); await A.wait_for_timeout(600); assert not await A.evaluate("rec.on") and await A.evaluate("rec.stream.getTracks().every(t=>t.readyState==='ended')")
            assert await A.evaluate("DB.all('msgs').then(x=>x.length)") == n0; await A.click('#chatList .row'); print('Verwerfen: ok')
        # Kein Netz: «wartet», danach von selbst; abgelehnt: «Nicht gesendet, nochmals?» lässt sich antippen
        await ca.set_offline(True); await A.fill('#txt', 'Ohne Netz geschrieben'); await A.click('#btnSend'); await A.wait_for_timeout(1500); assert await A.locator('.m.me.last .stand.s0').count() == 1
        await ca.set_offline(False); await wait_text(B, '#msgs .m', 'Ohne Netz geschrieben', 40000); print('Ohne Netz geschrieben, danach angekommen')
        await A.evaluate("()=>{const f=window.fetch;window.fetch=(u,o)=>/a=put/.test(String(u))?Promise.resolve(new Response('{\"fehler\":\"Kein Zugang.\",\"code\":\"zugang\"}',{status:403,headers:{'content-type':'application/json'}})):f(u,o);window.__zurueck=()=>{window.fetch=f}}")
        await A.fill('#txt', 'Zuerst abgelehnt'); await A.click('#btnSend'); await A.wait_for_selector('.m.fehl .stand.sf', timeout=15000); await A.evaluate('window.__zurueck()'); await A.click('.m.fehl .stand.sf')
        await wait_text(B, '#msgs .m', 'Zuerst abgelehnt', 30000); assert await A.locator('.m.fehl').count() == 0; print('Nochmals gesendet: ok')
        # Antworten + Reaktion
        await B.evaluate("(async()=>{const ms=await DB.byChat(S.cur);const m=ms.filter(x=>x.from!=='me'&&x.x).pop();setReply(m);})()")
        await B.fill('#txt', 'Antwort mit Zitat'); await B.click('#btnSend')
        await wait_text(A, '#msgs .quote', 'Zuerst abgelehnt')
        print('Zitat angekommen')
        await A.screenshot(path=SHOTS + '03_chat_A.png'); await B.screenshot(path=SHOTS + '04_chat_B.png')
        # C tritt über B bei (alle dürfen einladen)
        invB = await B.evaluate('inviteUrl()')
        cc, C = await newdev(br, 'C')
        await C.goto(invB); await C.fill('#nm', 'Chris'); await C.click('[data-a=join]')
        await C.wait_for_selector('#msgs:not(.hide)', timeout=15000)
        await wait_text(B, '#chatList .row', 'Chris'); print('C über B beigetreten')
        # B macht Gruppe mit David und Chris (David und Chris kennen sich nicht)
        await B.evaluate("(async()=>{const ids=[...S.contacts.values()].map(c=>c.id); await createGroup('Testgruppe', ids);})()")
        await wait_text(C, '#chatList .row', 'Testgruppe'); await wait_text(A, '#chatList .row', 'Testgruppe')
        print('Gruppe bei A und C')
        await C.evaluate("(async()=>{const g=[...S.chats.values()].find(c=>c.type==='g'); await openChat(g.id); await sendText(g,'Hallo Gruppe von Chris');})()")
        await A.evaluate("(async()=>{const g=[...S.chats.values()].find(c=>c.type==='g'); await openChat(g.id);})()")
        await wait_text(A, '#msgs .m', 'Hallo Gruppe von Chris'); await wait_text(B, '#chatList .row', 'Hallo Gruppe')
        print('Gruppennachricht C -> A und B')
        await A.screenshot(path=SHOTS + '05_gruppe_A.png')
        await A.evaluate("history.back()"); await A.wait_for_timeout(500); await A.screenshot(path=SHOTS + '06_liste_A.png')
        # Ein fremder Server, der nicht antwortet, hält die Nachrichten an die anderen nicht auf
        await A.evaluate("""async()=>{const c=[...S.contacts.values()].find(x=>/Chris/.test(x.name));c.s0=c.s;c.s='https://127.0.0.1:9/weg.php?fb';await DB.put('contacts',c);const k=await ensureChat('c:'+c.id);await sendText(k,'An Chris, Server weg');await sleep(300);const b=[...S.contacts.values()].find(x=>/Anna/.test(x.name));await sendText(await ensureChat('c:'+b.id),'An Anna trotzdem')}""")
        await wait_text(B, '#chatList .row, #msgs .m', 'An Anna trotzdem', 25000); w = await A.evaluate("DB.all('out').then(x=>x.map(o=>(S.contacts.get(o.to)||{}).name))"); assert w and set(w) == {'Chris'}, w; print('Fremder Server weg: die anderen Nachrichten gehen trotzdem')
        await A.evaluate("(async()=>{const c=[...S.contacts.values()].find(x=>x.s0);c.s=c.s0;await DB.put('contacts',c);kickOut()})()"); await wait_text(C, '#chatList .row, #msgs .m', 'An Chris, Server weg', 40000); print('… und die wartende danach auch')
        # Server darf nichts Lesbares haben
        await A.wait_for_timeout(4000)
        print('FEHLER:', errors[:15])
        assert not [e for e in errors if 'PAGEERROR' in e], 'Programmfehler'
        if not SAFARI: await br.close()

asyncio.run(main())
