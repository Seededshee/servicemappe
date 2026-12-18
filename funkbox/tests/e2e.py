# Funkbox-Test mit mehreren «Handys» (getrennte Browser-Profile) gegen einen echten PHP-Server.
# Start: im Funkbox-Ordner «php -S 127.0.0.1:8080», dann «python3 tests/e2e.py».
# Vorher den Ordner funkbox-daten löschen (frischer Server). Braucht: pip install playwright pillow; playwright install chromium
import os
import asyncio, sys, io, base64
from playwright.async_api import async_playwright
from PIL import Image

URL = os.environ.get('FUNKBOX_URL', 'http://localhost:8080/funkbox.php')
SHOTS = os.path.join(os.path.dirname(__file__), 'bilder') + '/'
errors = []

def jpeg_bytes():
    im = Image.new('RGB', (2400, 1600), (40, 120, 200))
    for x in range(0, 2400, 100):
        for y in range(0, 1600, 100):
            if (x // 100 + y // 100) % 2: im.paste((240, 200, 60), (x, y, x + 100, y + 100))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=95); return b.getvalue()

async def newdev(br, name, mobile=True):
    ctx = await br.new_context(viewport={'width': 390, 'height': 800} if mobile else {'width': 1200, 'height': 800}, permissions=['microphone', 'camera'], locale='de-CH')
    pg = await ctx.new_page()
    pg.on('console', lambda m: m.type in ('error', 'warning') and errors.append(f'{name}: {m.text}'))
    pg.on('pageerror', lambda e: errors.append(f'{name} PAGEERROR: {e}'))
    return ctx, pg

async def wait_text(pg, sel, text, t=20000):
    await pg.wait_for_function('([s,t]) => [...document.querySelectorAll(s)].some(e => e.textContent.includes(t))', arg=[sel, text], timeout=t)

async def main():
    os.makedirs(SHOTS, exist_ok=True)
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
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
        # Häkchen: B hat Chat offen -> gelesen
        await A.wait_for_selector('.m.me .tick.rd', timeout=20000); print('Gelesen-Häkchen bei A')
        # Foto in Originalgrösse
        jb = jpeg_bytes()
        await A.set_input_files('#photoPick', files=[{'name': 'foto.jpg', 'mimeType': 'image/jpeg', 'buffer': jb}])
        await A.fill('#svCap', 'Originalfoto'); await A.click('[data-send]')
        await wait_text(B, '#msgs .m', 'Originalfoto', 30000)
        await B.wait_for_function("() => { const i=[...document.querySelectorAll('#msgs img[data-fid]')].pop(); return i && i.src.startsWith('blob:'); }", timeout=30000)
        size = await B.evaluate("(async()=>{const ms=await DB.all('msgs');const m=ms.find(x=>x.f);const b=await DB.get('files',m.f[0].b);return [b.size,m.f[0].w,m.f[0].h]})()")
        print('Foto bei B:', size, 'Original', len(jb), 'Bytes')
        assert size[0] == len(jb) and size[1] == 2400, 'Foto nicht in Originalgrösse!'
        # Video mit der Kamera (Auslöser halten)
        await A.click('#btnCam'); await A.wait_for_function("()=>{const v=document.querySelector('#cam video');return v&&v.videoWidth>0}", timeout=15000)
        bb = await (await A.query_selector('#shutter')).bounding_box(); await A.mouse.move(bb['x'] + 40, bb['y'] + 40); await A.mouse.down(); await A.wait_for_timeout(2600); await A.mouse.up()
        await A.wait_for_selector('#sendv video', timeout=15000); await A.click('[data-send]')
        await B.wait_for_selector('#msgs [data-vid]', timeout=30000)
        vsize = await B.evaluate("(async()=>{for(let k=0;k<40;k++){const ms=await DB.all('msgs');const m=ms.find(x=>x.f&&x.f[0].mt.startsWith('video/'));if(m){const b=await DB.get('files',m.f[0].b);if(b)return [b.size,m.f[0].s,m.f[0].mt,m.f[0].d];}await sleep(500)}return null})()")
        print('Video bei B:', vsize)
        assert vsize and vsize[0] == vsize[1], 'Video nicht vollständig angekommen!'
        # Sprachnotiz (künstliches Mikrofon)
        await A.evaluate("(async()=>{S.micOk=true; await recStart(); await sleep(2500); await recStop(true);})()")
        await B.wait_for_selector('#msgs .voice', timeout=30000)
        vinfo = await B.evaluate("(async()=>{const ms=await DB.all('msgs');const m=ms.find(x=>x.v);await sleep(3000);const b=await DB.get('files',m.v.b);return [m.v.mt, m.v.d, b&&b.size]})()")
        print('Sprachnotiz bei B:', vinfo)
        # Antworten + Reaktion
        await B.evaluate("(async()=>{const ms=await DB.byChat(S.cur);const m=ms.filter(x=>x.from!=='me'&&x.x).pop();setReply(m);})()")
        await B.fill('#txt', 'Antwort mit Zitat'); await B.click('#btnSend')
        await wait_text(A, '#msgs .quote', 'Originalfoto')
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
        # Server darf nichts Lesbares haben
        await A.wait_for_timeout(4000)
        print('FEHLER:', errors[:15])
        await br.close()

asyncio.run(main())
