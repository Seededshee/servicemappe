# Bildschirmfotos für die Funkbox-Anleitung, je Sprache: python3 shots.py de
import asyncio, os, sys, subprocess, shutil, json
from playwright.async_api import async_playwright
L = sys.argv[1]; PORT = 8090 + 'de en fr it es nl fi hr tr ru ar hi ha yo ig pl tl zh fa sv nb is cs sk sl mk ja th af zu st xh'.split().index(L)
OUT = f'/home/claude/fbdoc/img/{L}/'; os.makedirs(OUT, exist_ok=True)
CH = json.load(open('/home/claude/fbdoc/chat.json', encoding='utf-8'))[L]
SRV = f'/tmp/fbdoc_srv_{L}'
shutil.rmtree(SRV, ignore_errors=True); os.makedirs(SRV)
shutil.copy('/home/claude/fb/v4/funkbox.php', SRV + '/funkbox.php')
proc = subprocess.Popen(['php', '-S', f'127.0.0.1:{PORT}'], cwd=SRV, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
URL = f'http://localhost:{PORT}/funkbox.php'
INIT = "try{localStorage.setItem('funkbox-lang','%s')}catch(e){}" % L
CAMJS = """(()=>{const c=document.createElement('canvas');c.width=720;c.height=1280;const g=c.getContext('2d');
const img=new Image();img.src='data:image/jpeg;base64,__B__';
function draw(){g.fillStyle='#8cc';g.fillRect(0,0,720,1280);if(img.complete)g.drawImage(img,-480,0,1860,1280);requestAnimationFrame(draw)}draw();
navigator.mediaDevices.getUserMedia=async(o)=>{let s=new MediaStream();if(o&&o.video)s=c.captureStream(30);if(o&&o.audio){try{const ac=new AudioContext();const d=ac.createMediaStreamDestination();const os=ac.createOscillator();const gn=ac.createGain();gn.gain.value=0.05;os.connect(gn);gn.connect(d);os.start();s.addTrack(d.stream.getAudioTracks()[0])}catch(e){}}return s};})()"""
import base64
CAMJS = CAMJS.replace('__B__', base64.b64encode(open('/home/claude/fbdoc/berg.jpg', 'rb').read()).decode())

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
        async def dev(ua=None):
            kw = dict(viewport={'width': 390, 'height': 800}, device_scale_factor=2, permissions=['microphone', 'camera'], locale='de-CH', has_touch=True, is_mobile=True)
            if ua: kw['user_agent'] = ua
            c = await br.new_context(**kw); await c.add_init_script(INIT); await c.add_init_script(CAMJS)
            pg = await c.new_page(); pg.on('pageerror', lambda e: print('PAGEERROR', e)); return pg
        async def shot(pg, n): await pg.wait_for_timeout(600); await pg.screenshot(path=OUT + n + '.png'); print('shot', n)
        # Admin
        A = await dev(); await A.goto(URL); await A.wait_for_selector('[data-a=admin]', timeout=15000)
        await A.fill('#nm', 'David'); await A.evaluate("document.activeElement.blur()"); await shot(A, 'a_setup')
        await A.click('[data-a=admin]'); await A.wait_for_selector('#qrHere canvas', timeout=15000); await shot(A, 'a_qr')
        inv = await A.evaluate('inviteUrl()'); await A.click('[data-x]')
        # iPhone im Browser
        I = await dev('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
        await I.goto(URL); await I.wait_for_timeout(1500); await shot(I, 'b_ios')
        # Anna tritt bei
        B = await dev(); await B.goto(URL); await B.wait_for_timeout(1000)
        await B.fill('#nm', 'Anna'); await B.evaluate("document.activeElement.blur()"); await shot(B, 'b_name')
        await B.goto(inv); await B.reload(); await B.wait_for_selector('#nm'); await B.fill('#nm', 'Anna')
        await B.click('[data-a=join]'); await B.wait_for_selector('#msgs:not(.hide)', timeout=15000)
        await A.wait_for_function("()=>document.querySelector('#chatList').innerText.includes('Anna')", timeout=20000)
        await B.fill('#txt', CH[0]); await B.click('#btnSend')
        await A.click('#chatList .row'); await A.wait_for_function("()=>[...document.querySelectorAll('#msgs .m')].length>=1", timeout=20000)
        await A.fill('#txt', CH[1]); await A.click('#btnSend')
        await B.wait_for_function("()=>document.querySelector('#msgs').innerText.includes(%s)" % json.dumps(CH[1][:8]), timeout=20000)
        await B.set_input_files('#photoPick', files=['/home/claude/fbdoc/berg.jpg'])
        await B.fill('#svCap', CH[2]); await B.click('[data-send]')
        await A.wait_for_function("()=>document.querySelector('#msgs').innerText.includes(%s)" % json.dumps(CH[2][:6]), timeout=30000)
        await A.evaluate("(async()=>{S.micOk=true; await recStart(); await sleep(4200); await recStop(true);})()")
        await B.wait_for_selector('#msgs .voice', timeout=30000)
        await B.fill('#txt', CH[3]); await B.click('#btnSend')
        await A.wait_for_function("()=>document.querySelector('#msgs').innerText.includes(%s)" % json.dumps(CH[3][:5]), timeout=20000)
        await B.wait_for_timeout(2500); await B.evaluate("document.querySelectorAll('#msgs img[data-fid]').length"); await shot(B, 'b_chat')
        # Kamera, Anhängen (Anna)
        await B.click('#btnCam'); await B.wait_for_function("()=>{const v=document.querySelector('#cam video');return v&&v.videoWidth>0}", timeout=15000); await shot(B, 'c_cam')
        await B.evaluate("funkboxBack ? 0 : 0"); await B.keyboard.press('Escape'); await B.evaluate("(()=>{const o=OV[OV.length-1];if(o)ovClose(o,false);try{camStop()}catch(e){}})()")
        await B.click('#btnAttach'); await shot(B, 'c_attach'); await B.evaluate("(()=>{const o=OV[OV.length-1];if(o)ovClose(o,false)})()")
        # David: Chat, Neu, Kontakt, Einstellungen
        await A.evaluate("document.activeElement.blur()"); await shot(A, 'c_voice')
        await A.evaluate("closeChat()"); await A.evaluate("newSheet()"); await shot(A, 'd_new'); await A.evaluate("(()=>{document.querySelectorAll('.ov').forEach(e=>e.remove());OV.length=0})()")
        await A.evaluate("contactPage([...S.contacts.keys()][0])"); await A.wait_for_timeout(800); await shot(A, 'd_safety'); await A.evaluate("(()=>{const o=OV[OV.length-1];if(o)ovClose(o,false)})()")
        await A.evaluate("settings()"); await A.wait_for_timeout(800)
        await A.evaluate("(()=>{const ps=document.querySelectorAll('.full');const p=ps[ps.length-1];const b=p.querySelector('[data-a=export]');const sc=p.querySelector('.scroll');if(b&&sc)sc.scrollTop=b.closest('.card').offsetTop-150;})()")
        await shot(A, 'e_settings')
        await br.close()
    proc.terminate()
asyncio.run(main())
