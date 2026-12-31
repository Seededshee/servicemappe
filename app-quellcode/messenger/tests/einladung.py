# Briefanger-Test: Einladungen gelten 2 Stunden. Der Server stellt sie aus, und nur seine Uhr zählt. Start: python3 tests/einladung.py
# Mit der alten Fassung prüfen: PHP10=…/sync-davidsapp.php HTML10=…/briefanger-embed.html (beide mit Version 10, App 2.35 bis 2.43)
import asyncio, base64, hashlib, hmac, json, os, re, secrets, sys, time, urllib.error, urllib.request
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testserver import Server, erste
from eltern import Geraet
ALTPHP, ALTHTML = os.environ.get('PHP10', ''), os.environ.get('HTML10', ''); GUT = 0; FEHL = []; KONSOLE = []
def ok(name, gut, zeig=''):
    global GUT
    if gut: GUT += 1; print('  ✓', name)
    else: FEHL.append(name); print('  ✗', name, str(zeig)[:600])
sha = lambda t: hashlib.sha256(t.encode()).hexdigest()
def ruf(srv, a, kopf=None, body=None, methode=None):
    r = urllib.request.Request(f'http://127.0.0.1:{srv.port}/sync.php?fb&a={a}', data=body if body is not None else (b'' if methode == 'POST' else None), headers=kopf or {}, method=methode or ('POST' if body is not None else 'GET'))
    try:
        with urllib.request.urlopen(r, timeout=20) as x: return x.status, json.loads(x.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
def neu(srv, code):   # ein Postfach anlegen
    b, rk, wk = secrets.token_urlsafe(18), secrets.token_urlsafe(32), secrets.token_urlsafe(32); s, j = ruf(srv, 'reg', {'X-Join': code}, json.dumps({'id': b, 'rh': sha(rk), 'wh': sha(wk)}).encode()); return s, {'X-Box': b, 'X-Key': rk}
def schein(srv, box, code=None): return ruf(srv, 'einl', dict(box, **({'X-Join': code} if code else {})), methode='POST')
def meta(srv, box): return json.load(open(os.path.join(srv.ordner, 'funkbox-daten', 'boxen', box['X-Box'], 'meta.json')))

def server():
    print('Server'); srv = Server(); s, p = ruf(srv, 'ping'); ok('er meldet, dass er Einladungen ausstellt', s == 200 and p.get('einl') == 1, p)
    s, a = neu(srv, srv.join); ok('ein Gerät des Teams meldet sich wie bisher mit dem Beitritts-Code an', s == 200, s)
    s, e = schein(srv, a); ok('es stellt ohne den Code eine Einladung aus', s == 200 and re.fullmatch(r'2\.\d{10}\.[0-9a-f]{64}', e.get('j', '')) is not None, e); ok('sie gilt genau 2 Stunden', e['bis'] - e['zeit'] == 7200 and abs(e['zeit'] - time.time()) < 5 and e['j'].split('.')[1] == str(e['bis']), e)
    ok('der Beitritts-Code steht nicht darin', srv.join not in e['j'] and sha(srv.join) not in e['j'])
    s, b = neu(srv, e['j']); ok('eine neue Person kommt mit der Einladung herein', s == 200, s); s, _ = neu(srv, e['j']); ok('eine zweite mit derselben auch', s == 200, s)
    s, e2 = schein(srv, b); ok('wer so dazukam, darf auch einladen', s == 200 and neu(srv, e2['j'])[0] == 200, s)
    f = '2.%d.' % (e['bis'] + 3600); ok('verlängert: abgewiesen', neu(srv, f + e['j'].split('.')[2])[0] == 403)
    lang = str(int(time.time()) + 9000); echt = hmac.new(sha(srv.join).encode(), ('einladung|' + lang).encode(), 'sha256').hexdigest(); ok('selber gerechnet mit mehr als 2 Stunden: abgewiesen', neu(srv, f'2.{lang}.{echt}')[0] == 403)
    x = e['j'][:-1] + ('0' if e['j'][-1] != '0' else '1'); ok('verändert: abgewiesen', neu(srv, x)[0] == 403); ok('ohne Einladung: abgewiesen', neu(srv, '')[0] == 403 and neu(srv, 'x' * 40)[0] == 403)
    ok('fremdes Postfach, falscher Schlüssel: keine Einladung', schein(srv, dict(a, **{'X-Key': 'falsch'}), srv.join)[0] == 403 and schein(srv, {'X-Box': 'gibtesnicht0000000', 'X-Key': 'y'}, srv.join)[0] == 403)
    # Der Admin setzt selber einen neuen Code: Nur wer ihn hat, lädt noch ein
    alt = srv.join; j3 = secrets.token_urlsafe(24); ruf(srv, 'join', {'X-Admin': srv.admin}, j3.encode())
    ok('«Neue Leute nur noch über mich»: alte Einladung und alter Code gelten nicht mehr', neu(srv, e['j'])[0] == 403 and neu(srv, alt)[0] == 403); ok('… und wer früher dazukam, lädt niemanden mehr ein, auch nicht mit dem alten Code', schein(srv, b)[0] == 403 and schein(srv, a, alt)[0] == 403)
    s, e = schein(srv, a, j3); ok('… mit dem neuen Code schon, danach auch ohne', s == 200 and schein(srv, a)[0] == 200 and neu(srv, e['j'])[0] == 200, s); srv.zu()
    # Die App wechselt einmal den Code, weil der bisherige in früheren Einladungen steht
    print('Wechsel durch die App'); srv = Server(); s, a = neu(srv, srv.join); s, g = neu(srv, srv.join); m = meta(srv, g); m.pop('jg'); open(os.path.join(srv.ordner, 'funkbox-daten', 'boxen', g['X-Box'], 'meta.json'), 'w').write(json.dumps(m))   # g: ein Postfach von früher
    s, e = schein(srv, a); s, c = neu(srv, e['j']); j2 = secrets.token_urlsafe(24); ok('nur der Admin', ruf(srv, 'join&um=1', {'X-Admin': 'x' * 30}, j2.encode())[0] == 403); s, _ = ruf(srv, 'join&um=1', {'X-Admin': srv.admin}, j2.encode()); ok('gewechselt', s == 200)
    ok('frühere Einladungen mit dem alten Code: abgewiesen', neu(srv, srv.join)[0] == 403); ok('Geräte des Teams mit dem neuen Code: herein', neu(srv, j2)[0] == 200)
    ok('ein Postfach von früher ohne Code: keine Einladung', schein(srv, g)[0] == 403); s, e = schein(srv, g, srv.join); ok('… mit dem Code von früher: Einladung, die gilt', s == 200 and neu(srv, e['j'])[0] == 200, s); ok('… danach ohne', schein(srv, g)[0] == 200)
    ok('wer mit einer Einladung dazukam, darf weiterhin einladen', schein(srv, c)[0] == 200); s1 = ruf(srv, 'join&um=1', {'X-Admin': srv.admin}, j2.encode())[0]; s, d = neu(srv, j2); ok('derselbe Wechsel nochmals (zweites Gerät des Admins): ändert nichts', s1 == 200 and s == 200 and schein(srv, a)[0] == 200)
    ruf(srv, 'join', {'X-Admin': srv.admin}, secrets.token_urlsafe(24).encode()); ok('danach «Neue Leute nur noch über mich»: der Code von früher hilft nicht mehr', schein(srv, g, srv.join)[0] == 403 and schein(srv, a)[0] == 403); srv.zu()
    print('Ablauf'); srv = Server(); srv.neu(ersetze=[('$EINLADUNG_GILT = 7200;', '$EINLADUNG_GILT = 3;')]); time.sleep(2.2); s, a = neu(srv, srv.join); s, e = schein(srv, a); ok('gilt sofort', neu(srv, e['j'])[0] == 200, e); time.sleep(3.3); ok('nach dem Ablauf: abgewiesen', neu(srv, e['j'])[0] == 403); srv.zu()

karte = "u=>JSON.parse(td.decode(b64u.dec(u.split('#i=')[1])))"
gilt = "()=>{const e=document.querySelector('#qrGilt');return e&&!e.classList.contains('hide')?e.textContent:''}"
async def seite(br, name='x'):
    c = await br.new_context(viewport={'width': 390, 'height': 800}, locale='de-CH'); q = await c.new_page(); q.on('pageerror', lambda e: KONSOLE.append(f'{name}: {e}')); return q
async def rein(br, url, name):
    q = await seite(br, name); await q.goto(url); await q.fill('#nm', name); await q.click('[data-a=join]'); await q.wait_for_selector('#msgs:not(.hide)', timeout=20000); return q
async def meldung(q, text): await q.wait_for_function("t=>[...document.querySelectorAll('.toast,#toast,[role=status],[role=alert]')].some(e=>e.textContent.includes(t))||document.body.innerText.includes(t)", arg=text, timeout=15000)

async def handys(br):
    print('Handys'); srv = Server(); A = await seite(br, 'A'); await erste(A, srv, qr=False); await A.evaluate('()=>{showMyQr()}'); await A.wait_for_selector('#qrHere canvas'); t = await A.evaluate(gilt)
    uhr = await A.evaluate("()=>new Date(Date.now()+72e5).toLocaleTimeString('de-CH',{hour:'2-digit',minute:'2-digit'})"); vor = await A.evaluate("()=>new Date(Date.now()+72e5-6e4).toLocaleTimeString('de-CH',{hour:'2-digit',minute:'2-digit'})"); ok('«Mein QR-Code» zeigt, bis wann er gilt', t in ('Gültig bis ' + uhr, 'Gültig bis ' + vor), [t, uhr])
    url = await A.evaluate('inviteUrl()'); k = await A.evaluate(karte, url); ok('im Link steht kein Beitritts-Code', k['j'].startswith('2.') and srv.join not in json.dumps(k), k); await A.click('[data-x]')
    B = await rein(br, url, 'Anna'); ok('Anna kommt mit dem Link herein', await B.evaluate("()=>S.me.join") == '' and await B.evaluate("()=>[...S.contacts.values()].map(c=>c.name)") == ['David']); C = await rein(br, await B.evaluate('inviteUrl()'), 'Chris'); ok('Anna lädt Chris ein', await C.evaluate("()=>[...S.contacts.values()].map(c=>c.name)") == ['Anna'])
    # Wer schon dabei ist, scannt den Code einer anderen Person
    await C.evaluate("async u=>{await acceptInvite(parseInvite(u),true)}", await A.evaluate('inviteUrl()')); ok('Chris fügt David mit dessen Code hinzu', sorted(await C.evaluate("()=>[...S.contacts.values()].map(c=>c.name)")) == ['Anna', 'David'])
    # Gerade kein Netz: Bestätigen geht, einladen nicht; danach kommt der Code von selbst
    await A.context.set_offline(True); await A.evaluate('()=>{showMyQr()}'); await A.wait_for_selector('#qrHere canvas', timeout=20000); ok('ohne Netz: Hinweis, kein Link zum Verschicken', await A.evaluate(gilt) == 'Keine Antwort vom Server.' and await A.evaluate("()=>document.querySelector('[data-share]').disabled"), await A.evaluate(gilt))
    await A.context.set_offline(False); await A.wait_for_function("()=>/^Gültig bis/.test(document.querySelector('#qrGilt').textContent)&&!document.querySelector('[data-share]').disabled", timeout=20000); ok('mit Netz kommt der Code von selbst', True)
    # Lange offen: nach 10 Minuten ein neuer Code
    vorher = await A.evaluate("()=>{window.__u=[];const a=karteUrl;karteUrl=j=>{__u.push(j);return a(j)};window.__n=Date.now;const d=Date.now;Date.now=()=>d()+6e5+9e3;return 0}"); await A.wait_for_function('()=>__u.length>0', timeout=15000); ok('nach 10 Minuten steht ein neuer Code da', (await A.evaluate('()=>__u[0]')).startswith('2.')); await A.evaluate('()=>{Date.now=__n}'); await A.click('[data-x]')
    # «Neue Leute nur noch über mich»
    await A.evaluate("async a=>{const j=rid(24);await api('join',{method:'POST',h:{'X-Admin':a},body:j});S.me.join=j}", srv.admin); await B.evaluate('()=>{showMyQr()}'); await B.wait_for_selector('#qrHere canvas'); ok('danach lädt Anna niemanden mehr ein und sieht warum', await B.evaluate(gilt) == 'Neue Leute lädt nur noch der Admin ein.' and await B.evaluate("()=>document.querySelector('[data-share]').disabled"), await B.evaluate(gilt)); await B.click('[data-x]')
    await C.evaluate("()=>{for(const c of [...S.contacts.values()])if(c.name==='Anna'){S.contacts.delete(c.id)}}"); await C.evaluate("async u=>{await acceptInvite(parseInvite(u),true)}", await B.evaluate('inviteUrl()')); ok('ihr Code taugt noch, um sich zu bestätigen', 'Anna' in await C.evaluate("()=>[...S.contacts.values()].map(c=>c.name)")); ok('David lädt weiter ein', bool(await rein(br, await A.evaluate('inviteUrl()'), 'Dora')))
    # Abgelaufen: gleich beim Öffnen gesagt, und beim Beitreten nochmals geprüft
    srv.neu(ersetze=[('$EINLADUNG_GILT = 7200;', '$EINLADUNG_GILT = 4;')]); await asyncio.sleep(2.2); url = await A.evaluate('inviteUrl()'); E = await seite(br, 'E'); await E.goto(url); await E.wait_for_selector('[data-a=join]'); await E.fill('#nm', 'Eva'); await asyncio.sleep(4.5); await E.click('[data-a=join]'); await meldung(E, 'Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.'); ok('abgelaufen beim Beitreten: Meldung, kein Postfach', await E.evaluate('()=>!S.me'))
    F = await seite(br, 'F'); await F.goto(url); await meldung(F, 'Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.'); await F.wait_for_selector('[data-a=scan]'); ok('abgelaufener Link: gleich gesagt, danach kann man einen neuen scannen', await F.evaluate("()=>!/Einladung von/.test(document.body.innerText)&&!S.me")); await C.evaluate("async u=>{for(const c of [...S.contacts.values()])if(c.name==='David')S.contacts.delete(c.id);await acceptInvite(parseInvite(u),true)}", url); ok('auch wer dabei ist, fügt damit niemanden mehr hinzu', 'David' not in await C.evaluate("()=>[...S.contacts.values()].map(c=>c.name)")); await meldung(C, 'Die Einladung gilt nicht mehr.')
    # Link von früher mit dem Beitritts-Code darin
    k = await A.evaluate(karte, url); k['j'] = await A.evaluate('()=>S.me.join'); frueher = srv.url + '#i=' + base64.urlsafe_b64encode(json.dumps(k).encode()).decode().rstrip('='); G = await seite(br, 'G'); await G.goto(frueher); await meldung(G, 'Die Einladung gilt nicht mehr. Bitte um einen neuen QR-Code.'); ok('Link von früher: gilt nicht mehr', await G.evaluate('()=>!S.me'))
    await G.fill('#nm', 'Gina'); await G.evaluate("async u=>{const b=document.createElement('button');await join('Gina',parseInvite(u),b)}", frueher); ok('… auch nicht über «Scannen»', await G.evaluate('()=>!S.me')); srv.zu()

async def in_der_app(br):
    """In David's APP: neue und alte Fassung der App mit neuem und altem Server"""
    print("David's APP"); srv = Server(); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k); a = await (await g('u1', 'David Muster', 'Handy', 'pw-david').auf()).bereit(); url = await a.ev('()=>inviteUrl()'); k = await a.ev(karte, url); ok('neue App, neuer Server: Einladung mit Ablauf', k['j'].startswith('2.'), k); B = await rein(br, url, 'Anna'); ok('Anna kommt herein', await B.evaluate('()=>!!S.me'))
    if not ALTPHP: print('  alte Fassungen: übersprungen (PHP10=… HTML10=… angeben)'); srv.zu(); return
    import shutil; shutil.copy(ALTHTML, os.path.join(srv.ordner, 'embed_alt.html')); o = await (await g('u3', 'Otto Alt', 'Handy alt', 'pw-otto').auf('embed_alt.html')).bereit(); ok('alte App, neuer Server: meldet sich an', await o.ev('()=>!!S.me')); k = await o.ev(karte, await o.ev('()=>inviteUrl()')); ok('… ihr Code hat keinen Ablauf', not k['j'].startswith('2.')); q = await seite(br); await q.goto(await o.ev('()=>inviteUrl()')); await meldung(q, 'Die Einladung gilt nicht mehr.'); ok('… darum nimmt ihn der neue Server nicht an', True)
    await a.ev("async u=>{await acceptInvite(parseInvite(u),true)}", await o.ev('()=>inviteUrl()')); ok('… aber wer dabei ist, kann sich damit hinzufügen', 'Otto Alt' in str(await a.chats()), await a.chats()); srv.zu()
    srv = Server(ALTPHP); a = await (await g('u1', 'David Muster', 'Handy', 'pw-david').auf()).bereit(); k = await a.ev(karte, await a.ev('()=>inviteUrl()')); ok('neue App, alter Server: wie bisher', k['j'] == srv.join, k); await a.ev('()=>{showMyQr()}'); await a.fr.wait_for_selector('#qrHere canvas'); t1 = await a.ev(gilt); await a.ev("()=>{parent.FBX_EMBED.admin='x';document.querySelector('[data-x]').click();showMyQr()}"); await a.fr.wait_for_selector('#qrHere canvas'); t2 = await a.ev(gilt); ok('nur der Admin liest, dass die sync.php alt ist', t1 == '' and 'ältere sync.php' in t2, [t1, t2])
    B = await rein(br, await a.ev('()=>inviteUrl()'), 'Anna'); ok('Anna kommt wie bisher herein', await B.evaluate('()=>!!S.me&&S.me.join.length>20')); srv.neu(); await asyncio.sleep(2.2); await B.reload(); await B.wait_for_function('()=>window.S?S.me:typeof S==="object"&&!!S.me'); u = await B.evaluate('inviteUrl()'); k = await B.evaluate(karte, u); ok('neue sync.php hochgeladen: Anna lädt mit Ablauf ein', k['j'].startswith('2.'), k); ok('… und der Eingeladene kommt herein', bool(await rein(br, u, 'Nino'))); srv.zu()

async def main():
    server()
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        for t in (handys, in_der_app):
            try: await t(br)
            except Exception as e: import traceback; traceback.print_exc(); FEHL.append(f'{t.__name__}: {e}')
        await br.close()
    for x in dict.fromkeys(KONSOLE): print('  Konsole:', x)
    print(f'{GUT} gut, {len(FEHL)} schlecht'); sys.exit(1 if FEHL or KONSOLE else 0)
asyncio.run(main())
