# Kleine Nachbildung von David's APP: eine Seite, die den Messenger einbettet und die Datensätze des Abgleichs hält.
# Damit lässt sich prüfen, wie sich mehrere Geräte derselben Person verhalten, ohne jedes Mal die ganze App zu starten.
import json, os, secrets, shutil, tempfile
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SAFARI = os.environ.get('BROWSER') == 'webkit'   # in der Technik von iPhone und Mac; sie speichert Fotos nur in einem festen Profil
async def kontext(br, breite):
    o = dict(viewport={'width': breite, 'height': 800}, locale='de-CH')
    return await (br.webkit.launch_persistent_context(tempfile.mkdtemp(prefix='briefanger_'), **o) if SAFARI else br.new_context(**o, permissions=['microphone', 'camera']))
SEITE = r'''<!doctype html><html><head><meta charset="utf-8"><title>Eltern</title></head><body style="margin:0"><script>
const P=new URLSearchParams(location.search),uid=P.get('uid'),NAME=P.get('name'),LABEL=P.get('label'),TEAM=P.get('team')||'team';
const te=new TextEncoder();let REC=JSON.parse(localStorage.rec||'{}');window.PW=localStorage.pw!==undefined?localStorage.pw:(P.get('pw')||'');window.TIPPT='';window.GEFRAGT=0;window.MELDUNG=[];window.UNGELESEN=0;
const halten=()=>{localStorage.rec=JSON.stringify(REC);localStorage.pw=PW};
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hm(w,t){const k=await crypto.subtle.importKey('raw',te.encode(w),'PBKDF2',false,['deriveKey']);const h=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:te.encode(TEAM+'/'+uid),iterations:1000},k,{name:'HMAC',hash:'SHA-256',length:256},false,['sign']);return hex(await crypto.subtle.sign('HMAC',h,te.encode(t)))}
function setz(id,o){const a=REC[id],x=y=>JSON.stringify(Object.assign({},y,{t:0}));o.t=Date.now();if(a&&x(a)===x(o))return;REC[id]=o;halten()}
const team=()=>Object.values(REC).filter(r=>r.k==='k'&&r.uid!==uid).map(r=>Object.assign({},r.card,{n:r.name},P.get('chef')===r.uid?{chef:1}:{},P.get('alt')==='1'?{}:Object.assign({u:r.uid},Object.values(REC).some(x=>x.k==='g'&&x.uid===r.uid)?{v:1}:{}),r.alt?{alt:r.alt}:{}));
const geraete=()=>Object.values(REC).filter(r=>r.k==='g'&&r.uid===uid&&r.st!=='weg').map(r=>r.g);
const meine=()=>(REC['k_'+uid]||{}).card||null;
const roh=crypto.subtle.importKey('raw',te.encode('geraeteschluessel-32-zeichen-lang'.slice(0,32)),'HKDF',false,['deriveKey']).then(k=>crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(0),info:te.encode('x/'+uid)},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']));
window.FBX_EMBED={lang:P.get('lang')||'de',db:uid,key:roh,name:NAME,server:P.get('server'),join:P.get('join'),admin:'',team:team(),hidden:()=>false,theme:()=>'',guide:{text:'Anleitung',open(){}},
 onCard(c,alt){const r={k:'k',uid,name:NAME,card:c};if(alt&&alt.length)r.alt=alt;setz('k_'+uid,r)},onJoin(){},onUnread(n){UNGELESEN=n},onNotify(t,x){MELDUNG.push(t+': '+x)},saveFile(f){window.DATEI=f}};
if(P.get('alt')!=='1')Object.assign(window.FBX_EMBED,{geraet:LABEL,geraete:geraete(),get meine(){return meine()},onGeraet(g){setz('g_'+uid+'_'+g.dev,{k:'g',uid,g,st:'da'})},geraetWeg(d){const r=REC['g_'+uid+'_'+d];if(r)setz('g_'+uid+'_'+d,Object.assign({},r,{st:'weg'}))},
 async beweis(t){return PW&&!window.SPAET?hm(PW,t):''},async pruefen(t,m){return PW?(await hm(PW,t))===m:null},async passwort(){GEFRAGT++;if(TIPPT!==P.get('richtig'))return false;PW=TIPPT;halten();return true},abgleichen(){}});
function uebernimm(r){REC=r;halten();const w=F.contentWindow;if(w.funkboxGeraete&&P.get('alt')!=='1')w.funkboxGeraete(geraete());w.funkboxTeam&&w.funkboxTeam(team());window.FBX_EMBED.team=team();if(P.get('alt')!=='1')window.FBX_EMBED.geraete=geraete()}
const F=document.createElement('iframe');F.name='bf';F.setAttribute('allow','camera; microphone; clipboard-write');F.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0';
fetch(P.get('html')).then(r=>r.text()).then(h=>{F.srcdoc=h;document.body.appendChild(F)});
</script></body></html>'''

class Geraet:
    def __init__(s, br, srv, uid, name, label, pw='geheim-' , html='embed.html', breite=390, fehler=None, team='team', **kw):
        s.br, s.srv, s.uid, s.name, s.label, s.pw, s.html, s.breite, s.team, s.kw = br, srv, uid, name, label, pw, html, breite, team, kw; s.fehler = fehler if fehler is not None else []; s.log = []
        open(os.path.join(srv.ordner, 'eltern.html'), 'w', encoding='utf-8').write(SEITE)
        shutil.copy(os.path.join(H, 'dist', 'briefanger-embed.html'), os.path.join(srv.ordner, 'embed.html'))
    async def auf(s, html=None, kennt=True):
        from urllib.parse import urlencode
        if html: s.html = html
        if not getattr(s, 'ctx', None):
            s.ctx = await kontext(s.br, s.breite)
        if getattr(s, 'pg', None): await s.pg.close()
        s.pg = await s.ctx.new_page(); s.pg.set_default_timeout(20000)
        if os.environ.get('LANGSAM') and not SAFARI: await (await s.ctx.new_cdp_session(s.pg)).send('Emulation.setCPUThrottlingRate', {'rate': float(os.environ['LANGSAM'])})   # wie auf einem langsamen Gerät
        s.pg.on('pageerror', lambda e: s.fehler.append(f'{s.label} PAGEERROR: {e} {(e.stack or "")[:500]}'))
        s.pg.on('console', lambda m: (s.log.append(m.text), m.type == 'error' and 'Failed to load resource' not in m.text and s.fehler.append(f'{s.label}: {m.text[:300]}')))
        q = dict(uid=s.uid, name=s.name, label=s.label, pw=s.pw if kennt else '', richtig=s.pw, server=s.srv.url + '?fb', join=s.srv.join, html=s.html, team=s.team, **s.kw)
        if s.html != 'embed.html': q['alt'] = '1'
        await s.pg.goto(s.srv.url.replace('sync.php', 'eltern.html') + '?' + urlencode(q)); await s.pg.wait_for_function("()=>document.querySelector('iframe')&&F.contentDocument&&F.contentDocument.readyState==='complete'&&F.contentWindow.FUNKBOX_EMBED!==undefined")
        s.fr = s.pg.frame(name='bf'); await s.fr.wait_for_function("()=>typeof S==='object'")
        return s
    async def zu(s):
        if s.pg: await s.pg.close(); s.pg = None
    def ev(s, js, arg=None): return s.fr.evaluate(js, arg)
    stoer = 0
    async def bereit(s): await s.fr.wait_for_function("()=>S.me&&S.me.box&&S.byHint&&!document.querySelector('.onb')"); await s.pg.wait_for_function("()=>!!REC['k_'+uid]"); await s.stoeren(s.stoer); return s
    async def stoeren(s, anteil):
        """Schlechtes Netz: So viele Anfragen gehen verloren, die Hälfte davon erst auf dem Rückweg, nachdem der Server sie ausgeführt hat"""
        s.stoer = anteil
        if anteil or getattr(s, 'gestoert', None) is s.fr: s.gestoert = s.fr; await s.ev("p=>{if(!window.__api)window.__api=api;const a0=window.__api,weg=()=>{throw new TypeError('Failed to fetch')};api=p?async(a,o)=>{const z=Math.random();if(z<p/2)weg();const r=await a0(a,o);if(z<p)weg();return r}:a0}", anteil)
    async def bereit2(s): await s.fr.wait_for_function("()=>S.me&&S.me.box&&S.byHint&&!document.querySelector('.onb')"); return s   # wartet noch auf das andere Gerät, hat also keine Karte
    async def holen(s, n=1):
        for i in range(n): await s.ev("async()=>{while(polling)await sleep(20);await poll();if(typeof arbeiten==='function')await arbeiten();await kickOut();while(outBusy)await sleep(20);}")
    async def box(s): return await s.ev('()=>S.me.box')
    async def senden(s, chat, text): return await s.ev("async([c,t])=>{const ch=S.chats.get(c);await sendText(ch,t);const l=(await DB.byChat(c)).filter(m=>m.x===t);return l[l.length-1].id}", [chat, text])
    async def lesen(s, chat): await s.ev("async c=>{await openChat(c);await sleep(150);await flushReceipts();closeChat()}", chat)
    async def texte(s, chat): return await s.ev("async c=>(await DB.byChat(c)).filter(m=>!m.sys&&!m.del).map(m=>(m.from==='me'?'>':'<')+(m.x||(m.f?'[Datei]':m.v?'[Ton]':'')))", chat)
    async def chats(s): return await s.ev("()=>[...S.chats.values()].map(c=>({id:c.id,t:chatTitle(c),u:c.unread||0,h:!!c.hidden})).sort((a,b)=>a.t<b.t?-1:1)")
    async def kasten(s): return await s.ev("()=>{const e=document.querySelector('#gerBox');return e?e.innerText.trim():''}")
    async def seite(s): return await s.ev("()=>(document.querySelector('.onb')||{}).innerText||''")
    async def sichern(s, pw='sicher-12345'):
        """Briefanger-Sicherung erstellen, wie über die Einstellungen"""
        await s.ev('()=>{exportBackup()}'); await s.fr.fill('.sheet [data-v]', pw); await s.fr.click('.sheet [data-ok]'); await s.fr.wait_for_function("()=>/Fotos mitsichern/.test(document.body.innerText)"); await s.fr.click('.sheet [data-ok]'); await s.pg.wait_for_function('()=>!!window.DATEI', timeout=60000)
        return await s.pg.evaluate("async()=>{const b=new Uint8Array(await DATEI.arrayBuffer());let t='';for(let i=0;i<b.length;i+=8192)t+=String.fromCharCode.apply(null,b.subarray(i,i+8192));DATEI=null;return btoa(t)}")
    async def zurueck(s, b64, pw='sicher-12345'):
        alt = await s.ev('()=>S.me&&S.me.dev'); await s.ev("b=>{importBackup(new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],'x.briefanger'))}", b64); await s.fr.fill('.sheet [data-v]', pw); await s.fr.click('.sheet [data-ok]')
        await s.fr.wait_for_function("()=>/Wiederherstellen\\?/.test(document.body.innerText)"); await s.fr.click('.sheet [data-ok]')
        import asyncio, time; e = time.time() + 30
        while time.time() < e:
            try:
                if await s.ev("a=>!!(typeof S==='object'&&S.me&&S.byHint&&S.byHint.size&&S.me.dev!==a&&!S.ruht)", alt): break
            except Exception: pass
            await asyncio.sleep(.2)
        await asyncio.sleep(.5)
    async def bild(s, datei): await s.pg.screenshot(path=datei)

async def abgleich(*ds):
    """Der Abgleich der App: Alle Geräte haben danach dieselben Datensätze, der neuere gilt."""
    alle = {}
    for d in ds:
        for k, v in (await d.pg.evaluate('()=>REC')).items():
            if k not in alle or v['t'] > alle[k]['t']: alle[k] = v
    for d in ds: await d.pg.evaluate('r=>uebernimm(r)', alle)
    return alle
async def ruhe(*ds, n=3):
    for i in range(n):
        for d in ds: await d.holen()
