# Bildschirmfotos für die Breo-Anleitung, je Sprache: python3 shots.py de [en …]
import asyncio, os, sys, subprocess, shutil, json, base64
from playwright.async_api import async_playwright
ALLE='de en fr it es nl fi hr tr ru ar hi ha yo ig pl tl zh fa sv nb is cs sk sl mk ja th af zu st xh'.split()
B = os.path.dirname(os.path.abspath(__file__)) + '/'
CAMJS = """(()=>{let c=null;const img=new Image();img.src='data:image/jpeg;base64,__B__';
function an(){if(c)return;c=document.createElement('canvas');c.width=720;c.height=1280;const g=c.getContext('2d');
const draw=()=>{g.fillStyle='#8cc';g.fillRect(0,0,720,1280);if(img.complete)g.drawImage(img,-480,0,1860,1280)};draw();setInterval(draw,200)}
navigator.mediaDevices.getUserMedia=async(o)=>{let s=new MediaStream();if(o&&o.video){an();s=c.captureStream(10)}if(o&&o.audio){try{const ac=new AudioContext();const d=ac.createMediaStreamDestination();const os=ac.createOscillator();const gn=ac.createGain();gn.gain.value=0.05;os.connect(gn);gn.connect(d);os.start();s.addTrack(d.stream.getAudioTracks()[0])}catch(e){}}return s};})()"""
CAMJS = CAMJS.replace('__B__', base64.b64encode(open(B + 'berg.jpg', 'rb').read()).decode())
async def eine(br, L):
    PORT = 8390 + ALLE.index(L); OUT = B + f'img/{L}/'; os.makedirs(OUT, exist_ok=True)
    CH = json.load(open(B + 'chat.json', encoding='utf-8'))[L]
    SRV = f'/tmp/fbdoc_srv_{L}'; shutil.rmtree(SRV, ignore_errors=True); os.makedirs(SRV); shutil.copy(B + '../../breo.php', SRV + '/breo.php')
    proc = subprocess.Popen(['php', '-S', f'127.0.0.1:{PORT}'], cwd=SRV, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    URL = f'http://localhost:{PORT}/breo.php'
    INIT = "try{localStorage.setItem('breo-lang','%s');localStorage.setItem('funkbox-lang','%s')}catch(e){}" % (L, L)
    F = []; CS = []
    async def dev(ua=None):
        kw = dict(viewport={'width': 390, 'height': 800}, device_scale_factor=2, permissions=['microphone', 'camera'], locale='de-CH', has_touch=True, is_mobile=True, color_scheme='light')
        if ua: kw['user_agent'] = ua
        c = await br.new_context(**kw); CS.append(c); await c.add_init_script(INIT); await c.add_init_script(CAMJS)
        pg = await c.new_page(); pg.on('pageerror', lambda e: F.append(str(e))); return pg
    async def shot(pg, n): await pg.wait_for_timeout(600); await pg.screenshot(path=OUT + n + '.png')
    zu = "(()=>{const o=OV[OV.length-1];if(o)ovClose(o,false)})()"
    try:
        A = await dev(); await A.goto(URL); await A.wait_for_selector('[data-a=admin]', timeout=20000)
        await A.fill('#nm', 'David'); await A.evaluate("document.activeElement.blur()"); await shot(A, 'a_setup')
        await A.locator('.deck [data-a=admin]').click(); await A.wait_for_selector('#qrHere canvas', timeout=20000); await shot(A, 'a_qr')
        inv = await A.evaluate('inviteUrl()'); await A.click('[data-x]')
        I = await dev('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
        await I.goto(URL); await I.wait_for_timeout(1500); await shot(I, 'b_ios')
        B = await dev(); await B.goto(URL); await B.wait_for_timeout(1000)
        await B.fill('#nm', 'Anna'); await B.evaluate("document.activeElement.blur()"); await shot(B, 'b_name')
        await B.goto(inv); await B.reload(); await B.wait_for_selector('#nm'); await B.fill('#nm', 'Anna')
        await B.locator('[data-a=join]').last.click(); await B.wait_for_selector('#msgs:not(.hide)', timeout=20000)
        await A.wait_for_function("()=>document.querySelector('#chatList').innerText.includes('Anna')", timeout=30000)
        await B.fill('#txt', CH[0]); await B.click('#btnSend')
        await A.wait_for_timeout(500); await A.screenshot(path='/tmp/w33/breo_vor.png'); await A.evaluate("document.querySelector('#chatList .row').click()"); await A.wait_for_function("()=>[...document.querySelectorAll('#msgs .m')].length>=1", timeout=30000)
        await A.fill('#txt', CH[1]); await A.click('#btnSend')
        await B.wait_for_function("()=>document.querySelector('#msgs').innerText.includes(%s)" % json.dumps(CH[1][:8]), timeout=30000)
        await B.set_input_files('#photoPick', files=[B + 'berg.jpg'])
        await B.fill('#svCap', CH[2]); await B.click('#sendv [data-send]')
        await A.wait_for_function("()=>document.querySelector('#msgs').innerText.includes(%s)" % json.dumps(CH[2][:6]), timeout=40000)
        await A.click('#btnMic'); await A.wait_for_timeout(4300); await shot(A, 'c_voice'); await A.click('#recSend')
        await B.wait_for_selector('#msgs .voice', timeout=40000)
        await B.fill('#txt', CH[3]); await B.click('#btnSend')
        await A.wait_for_function("()=>document.querySelector('#msgs').innerText.includes(%s)" % json.dumps(CH[3][:5]), timeout=30000)
        await B.wait_for_timeout(3500); await B.evaluate("document.activeElement.blur()"); await shot(B, 'b_chat')
        await B.click('#btnCam'); await B.wait_for_function("()=>{const v=document.querySelector('#cam video');return v&&v.videoWidth>0}", timeout=15000); await shot(B, 'c_cam')
        await B.keyboard.press('Escape'); await B.evaluate("(()=>{const o=OV[OV.length-1];if(o)ovClose(o,false);try{camStop()}catch(e){}})()")
        await B.click('#btnAttach'); await shot(B, 'c_attach'); await B.click('#btnAttach')
        await A.evaluate("document.activeElement.blur()")
        await A.evaluate("closeChat()"); await A.click('#btnNew'); await shot(A, 'd_new'); await A.mouse.click(195, 8); await A.wait_for_timeout(400)
        await A.evaluate("contactPage([...S.contacts.keys()][0])"); await A.wait_for_timeout(800); await shot(A, 'd_safety'); await A.locator('.full [data-close]').last.click(); await A.wait_for_timeout(300)
        await A.click('#btnMenu'); await A.wait_for_timeout(900)
        await A.evaluate("(()=>{const ps=document.querySelectorAll('.full');const p=ps[ps.length-1];const b=p&&p.querySelector('[data-a=export]');const sc=p&&(p.querySelector('.scroll')||p);if(b&&sc)sc.scrollTop=b.closest('.card').offsetTop-150;})()")
        await shot(A, 'e_settings')
        print(L, 'ok', F, flush=True)
    except Exception as e:
        for i,c in enumerate(CS):
            try: await c.pages[0].screenshot(path=f'/tmp/w33/breo_fehl{i}.png',timeout=8000)
            except Exception as x: print('kein Bild',i,repr(x)[:80])
        print(L, 'FEHLER', repr(e)[:300], F, flush=True)
    finally:
        for c in CS: await c.close()
        proc.terminate()
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-background-networking', '--disable-component-update'])
        for L in sys.argv[1:] or ['de']: await eine(br, L)
        await br.close()
asyncio.run(main())
