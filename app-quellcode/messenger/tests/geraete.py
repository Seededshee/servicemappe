# Briefanger auf mehreren Geräten derselben Person: verbinden, gleicher Stand überall, Kollegen sehen die Person einmal.
# Start: python3 tests/geraete.py [Teil …]
import asyncio, os, shutil, sys, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.async_api import async_playwright
from testserver import Server
from eltern import Geraet, abgleich, ruhe, kontext, H, SAFARI
FEHL = []; GUT = 0; KONSOLE = []
def ok(name, gut, zeig=''):
    global GUT
    if gut: GUT += 1; print('  ✓', name)
    else: FEHL.append(name); print('  ✗', name, str(zeig)[:600])
async def bis(f, t=15):
    e = time.time() + t
    while time.time() < e:
        if await f(): return True
        await asyncio.sleep(.15)
    return False

async def neu(br):
    """Ein zweites Gerät kommt dazu und übernimmt alles vom ersten"""
    print('neues Gerät'); srv = Server(); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k)
    handy, anna = g('u1', 'David Muster', 'Handy', 'pw-david'), g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna')
    await (await handy.auf()).bereit(); await (await anna.auf()).bereit(); await abgleich(handy, anna); await ruhe(handy, anna)
    a, d = await anna.box(), await handy.box(); ca, cd = 'c:' + a, 'c:' + d
    ok('Team sieht sich', [c['t'] for c in await handy.chats()] == ['Anna Beispiel'] and [c['t'] for c in await anna.chats()] == ['David Muster'], [await handy.chats(), await anna.chats()])
    for i in range(3): await handy.senden(ca, f'hin {i}'); await anna.senden(cd, f'her {i}')
    await ruhe(handy, anna)
    gid = await handy.ev("async b=>{await createGroup('Baustelle',[b]);return S.cur}", a); await handy.ev('()=>closeChat()'); await ruhe(handy, anna); await handy.senden(gid, 'Gruppe eins'); await anna.senden(gid, 'Gruppe zwei'); await ruhe(handy, anna)
    await handy.lesen(ca); await ruhe(handy, anna)
    pc = g('u1', 'David Muster', 'Computer', 'pw-david', breite=1100)
    # Der Computer hat die Datensätze schon vom Abgleich, bevor Briefanger startet
    recs = await handy.pg.evaluate('()=>REC'); pc.vor = recs; await vorladen(pc, recs); await pc.auf()
    await pc.fr.wait_for_selector('.onb'); t = await pc.seite(); ok('Frage «auch hier?»', 'Deine Nachrichten auch hier?' in t and 'Handy' in t and 'Ja, auch hier' in t, t)
    await pc.fr.click('.onb [data-a=ja]'); await pc.bereit(); await bis(lambda: ist(pc, "()=>!!S.me.will"))
    ok('wartet, keine eigene Karte', await pc.pg.evaluate("()=>meine().b") == d != await pc.box())
    await bis(lambda: enthaelt(pc, 'Öffne die App')); t = await pc.kasten(); ok('Hinweis: App auf dem Handy öffnen', 'Öffne die App jetzt auch auf dem anderen Gerät: Handy' in t, t)
    await abgleich(handy, pc, anna); await ruhe(handy, pc, anna, n=4)
    ok('gleiches Postfach', await pc.box() == d and await handy.box() == d, [await pc.box(), d]); ok('beide Geräte bekannt', await ist(handy, "()=>Object.keys(S.me.ger).length===2") and await ist(pc, "()=>Object.keys(S.me.ger).length===2"))
    await quitt(handy, 'Computer'); ok('Kasten weg', await pc.kasten() == '' and await handy.kasten() == '', [await pc.kasten(), await handy.kasten()])
    x, y = await handy.texte(ca), await pc.texte(ca); ok('Verlauf ist da', x == y and len(y) == 6, [x, y]); x, y = await handy.texte(gid), await pc.texte(gid); ok('Gruppe mit Verlauf ist da', x == y and len(y) == 2, [x, y])
    x, y = await handy.chats(), await pc.chats(); ok('gleiche Liste mit gleich viel Ungelesenem', x == y, [x, y])
    ok('Anna sieht David einmal', [c['t'] for c in await anna.chats()] == ['Baustelle', 'David Muster'], await anna.chats())
    # weiter schreiben, von beiden Geräten
    await pc.senden(ca, 'vom Computer'); await ruhe(pc, anna, handy); await anna.senden(cd, 'an beide'); await ruhe(anna, handy, pc)
    x, y, z = await handy.texte(ca), await pc.texte(ca), await anna.texte(cd); ok('Neues steht überall', x == y and x[-2:] == ['>vom Computer', '<an beide'] and z[-2:] == ['<vom Computer', '>an beide'], [x, y, z])
    st = "async c=>{const l=(await DB.byChat(c)).filter(m=>m.x==='vom Computer')[0];return [l.st,(l.dl||[]).length,(l.rd||[]).length]}"
    await anna.lesen(cd); await ruhe(anna, handy, pc); x, y = await handy.ev(st, ca), await pc.ev(st, ca); ok('Häkchen «gelesen» auf beiden', x == y == [3, 1, 1], [x, y])
    u = [c for c in await handy.chats() if c['id'] == ca][0]['u'], [c for c in await pc.chats() if c['id'] == ca][0]['u']; await handy.lesen(ca); await ruhe(handy, pc)
    v = [c for c in await handy.chats() if c['id'] == ca][0]['u'], [c for c in await pc.chats() if c['id'] == ca][0]['u']; ok('auf dem Handy gelesen, auf dem Computer auch', u == (1, 1) and v == (0, 0), [u, v])
    # Löschen, Reaktion, Frist, Gruppe
    mid = await pc.senden(ca, 'kommt weg'); await ruhe(pc, handy, anna); await pc.ev("async i=>{const m=await DB.get('msgs',i);S.cur=m.chat;const o={t:'del',id:i};await wipeMsg(m,true);await vorschauNeu(m.chat);await anMich({k:'del',id:i});await anAlle(S.chats.get(m.chat),o);S.cur=null}", mid); await ruhe(pc, handy, anna)
    ok('für alle gelöscht, auch auf dem Handy', all('kommt weg' not in ' '.join(t) for t in [await handy.texte(ca), await pc.texte(ca), await anna.texte(cd)]))
    g2 = await pc.ev("async b=>{await createGroup('Vom Computer',[b]);const i=S.cur;closeChat();return i}", a); await ruhe(pc, handy, anna); await handy.senden(g2, 'vom Handy in die neue Gruppe'); await ruhe(handy, pc, anna)
    ok('neue Gruppe überall', await handy.texte(g2) == ['>vom Handy in die neue Gruppe'] == await pc.texte(g2) and await anna.texte(g2) == ['<vom Handy in die neue Gruppe'], [await handy.texte(g2), await pc.texte(g2), await anna.texte(g2)])
    # Dateien
    await handy.ev("async c=>{await sendFiles(S.chats.get(c),[new File([new Uint8Array(70000).map((_,i)=>i%251)],'plan.bin',{type:'application/octet-stream'})])}", ca)
    dat = "async c=>{const m=(await DB.byChat(c)).filter(m=>m.f).pop();if(!m)return null;const b=await DB.get('files',m.f[0].b);return [m.f[0].b,m.st,b?b.size:0,m.f[0].err||'']}"
    await ruhe(handy, pc, anna, n=4); x, y, z = await handy.ev(dat, ca), await pc.ev(dat, ca), await anna.ev(dat, cd); ok('Datei kommt bei Anna und auf dem Computer an', x and y and z and x[0] == y[0] == z[0], [x, y, z])
    b = z[0]; laden = "async([c,b])=>{const m=(await DB.byChat(c)).find(m=>m.f&&m.f[0].b===b);await fetchFile(m,m.f[0]);const f=await DB.get('files',b);return f?f.size:0}"
    n1 = await anna.ev(laden, [cd, b]); ok('Anna lädt sie, sie bleibt für den Computer liegen', n1 == 70000 and await blob_da(srv, b), [n1, await blob_da(srv, b)])
    n2 = await pc.ev(laden, [ca, b]); await asyncio.sleep(.5); ok('der Computer lädt sie, danach löscht der Server sie', n2 == 70000 and not await blob_da(srv, b), [n2, await blob_da(srv, b)])
    await anna.ev("async c=>{await sendFiles(S.chats.get(c),[new File([new Uint8Array(50000).fill(7)],'von-anna.bin',{type:'application/octet-stream'})])}", cd); await ruhe(anna, handy, pc)
    b = (await handy.ev(dat, ca))[0]; n1 = await handy.ev(laden, [ca, b]); await asyncio.sleep(.4); d1 = await blob_da(srv, b); n2 = await pc.ev(laden, [ca, b]); await asyncio.sleep(.5); ok('Datei von Anna: beide Geräte bekommen sie, dann ist sie weg', n1 == n2 == 50000 and d1 and not await blob_da(srv, b), [n1, n2, d1, await blob_da(srv, b)])
    # nach einem Neustart geht alles weiter
    await pc.auf(); await pc.bereit(); await handy.auf(); await handy.bereit(); await anna.senden(cd, 'nach dem Neustart'); await ruhe(anna, handy, pc); x, y = await handy.texte(ca), await pc.texte(ca); ok('nach Neustart weiter gleich', x == y and x[-1] == '<nach dem Neustart', [x[-3:], y[-3:]])
    await ruhe(anna, handy, pc); n = [d for d in os.listdir(os.path.join(srv.ordner, [x for x in os.listdir(srv.ordner) if os.path.isdir(os.path.join(srv.ordner, x, 'boxen'))][0], 'boxen'))]; n = [x for x in n if '.' not in x]; ok('das vorläufige Postfach des Computers ist aufgelöst', len(n) == 2, n)
    ok('Server hat nichts mehr liegen', await post_da(srv) == 0, await post_da(srv))
    await br_ende(handy, pc, anna); srv.zu()

async def blob_da(srv, b):
    return any(b in f for _, _, fs in os.walk(srv.ordner) for f in fs)
def postfaecher(srv):
    import glob, json; return {f.split('boxen/')[1].split('/')[0]: [len(glob.glob(os.path.dirname(f) + '/*.bin')), {k: v for k, v in json.load(open(f)).items() if k in ('n', 'g', 'gw')}] for f in glob.glob(os.path.join(srv.ordner, '**', 'boxen', '*', 'meta.json'), recursive=True)}
async def post_da(srv):
    """Wie viele Pakete liegen noch in den Postfächern?"""
    import glob; return len(glob.glob(os.path.join(srv.ordner, '**', 'boxen', '*', '*.bin'), recursive=True))

STOERUNG = float(os.environ.get('NETZ') or 0)   # Anteil der Anfragen, die unterwegs verloren gehen: vor dem Server oder erst die Antwort
ALTPHP = os.environ.get('ALTPHP') or ''   # sync.php einer älteren Version
ALT = os.environ.get('ALT') or ''   # Messenger-Seite einer älteren Version (dist/briefanger-embed.html von damals), zum Mischen
def alt_bereit(srv):
    if ALT: shutil.copy(ALT, os.path.join(srv.ordner, 'embed_alt.html'))
    return bool(ALT)

async def doppelt(br):
    """Bis 2.34 hatte jedes Gerät ein eigenes Postfach. Beide Geräte haben schon eigene Chats, die Kollegen sehen die Person doppelt"""
    if not ALT: return print('doppelt: übersprungen (ALT=… angeben)')
    print('schon doppelt'); srv = Server(); alt_bereit(srv); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k)
    handy, pc, anna, ben = g('u1', 'David Muster', 'Handy', 'pw-david', html='embed_alt.html'), g('u1', 'David Muster', 'Computer', 'pw-david', html='embed_alt.html', breite=1100), g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna', html='embed_alt.html'), g('u3', 'Ben Alt', 'Bens Handy', 'pw-ben', html='embed_alt.html')
    alle = [handy, pc, anna, ben]; await (await anna.auf()).bereit(); await (await ben.auf()).bereit(); await (await handy.auf()).bereit(); await abgleich(handy, anna, ben); await ruhe(handy, anna, ben)
    await (await pc.auf()).bereit(); recs = await pc.pg.evaluate('()=>REC'); await abgleich(*alle); await ruhe(*alle)
    a, b, h, c = [await x.box() for x in (anna, ben, handy, pc)]; ok('vorher: zwei Postfächer, Anna sieht David doppelt', h != c and [x['t'] for x in await anna.chats()].count('David Muster') == 2, await anna.chats())
    for i in range(2): await handy.senden('c:' + a, f'Handy an Anna {i}'); await pc.senden('c:' + a, f'PC an Anna {i}'); await anna.senden('c:' + h, f'Anna ans Handy {i}'); await anna.senden('c:' + c, f'Anna an PC {i}'); await ben.senden('c:' + h, f'Ben ans Handy {i}'); await ben.senden('c:' + c, f'Ben an PC {i}'); await ruhe(*alle)
    g1 = await handy.ev("async b=>{await createGroup('Vom Handy',b);const i=S.cur;closeChat();return i}", [a, b]); g2 = await pc.ev("async b=>{await createGroup('Vom PC',b);const i=S.cur;closeChat();return i}", [a, b]); g3 = await anna.ev("async b=>{await createGroup('Von Anna',b);const i=S.cur;closeChat();return i}", [h, c, b]); await ruhe(*alle)
    await handy.senden(g1, 'g1 Handy'); await pc.senden(g2, 'g2 PC'); await anna.senden(g3, 'g3 Anna'); await ruhe(*alle)
    # Handy, Computer und Anna bekommen die neue Version, Ben bleibt bei der alten
    for x in (handy, pc, anna): await x.auf('embed.html'); await x.bereit()
    await abgleich(*alle); await ruhe(*alle)
    k1, k2 = await handy.kasten(), await pc.kasten(); ok('beide Geräte fragen', 'anderen Gerät: Computer' in k1 and 'anderen Gerät: Handy' in k2 and 'Ja, verbinden' in k1, [k1, k2]); ok('nichts passiert von selber', await handy.box() == h and await pc.box() == c)
    await pc.fr.click('#gerBox [data-g=ja]'); await bis(lambda: ist(pc, "()=>!!S.me.will")); await abgleich(*alle); await ruhe(*alle, n=5); await abgleich(*alle); await ruhe(*alle, n=4)
    haupt = await handy.box(); ok('beide haben dieselbe Hauptkennung und die andere dazu', haupt == await pc.box() == h and await handy.ev("()=>S.me.alias.map(k=>k.box)") == [c] == await pc.ev("()=>S.me.alias.map(k=>k.box)"), [haupt, h, c])
    await quitt(handy, 'Computer'); ok('Kasten weg', await pc.kasten() == '' and await handy.kasten() == '', [await pc.kasten(), await handy.kasten()])
    x, y = sorted(await handy.texte('c:' + a)), sorted(await pc.texte('c:' + a)); ok('Chat mit Anna: beide Verläufe auf beiden Geräten', x == y and len(x) == 8, [x, y])
    for q in (g1, g2, g3): x, y = await handy.texte(q), await pc.texte(q); ok('Gruppe auf beiden: ' + q[-4:], x == y and len(x) == 1, [x, y])
    l = await anna.chats(); ok('Anna (neu) sieht David einmal, mit allen Nachrichten', [z['t'] for z in l].count('David Muster') == 1 and len(await anna.texte('c:' + h)) == 8, [l, await anna.texte('c:' + h)])
    s = await anna.ev("async()=>(await DB.all('msgs')).filter(m=>m.sys&&/neues Gerät/.test(m.x)).length"); ok('ohne falsche Warnung vor einem neuen Schlüssel', s == 0, s)
    ok('Ben (alt) behält seine beiden Einträge', [z['t'] for z in await ben.chats()].count('David Muster') == 2, await ben.chats())
    # Ben schreibt an beide alten Einträge: kommt auf beiden Geräten an, die Antwort geht dorthin, wo er zuletzt schrieb
    await ben.senden('c:' + c, 'Ben nochmals an PC'); await ruhe(*alle); await alias_holen(handy, pc); await ruhe(*alle); x, y = await handy.texte('c:' + b), await pc.texte('c:' + b); ok('Ben an das zweite Postfach: auf beiden Geräten', x[-1] == '<Ben nochmals an PC' == y[-1], [x, y])
    await handy.senden('c:' + b, 'Antwort vom Handy'); await ruhe(*alle); ok('Antwort landet bei Ben im gleichen Chat', (await ben.texte('c:' + c))[-1] == '<Antwort vom Handy', [await ben.texte('c:' + c), await ben.texte('c:' + h)])
    await ben.senden('c:' + h, 'Ben ans Handy zuletzt'); await ruhe(*alle); await pc.senden('c:' + b, 'Antwort vom PC'); await ruhe(*alle); ok('und beim anderen Eintrag ebenso', (await ben.texte('c:' + h))[-1] == '<Antwort vom PC', [await ben.texte('c:' + c), await ben.texte('c:' + h)])
    # Gruppen: Jede Gruppe kennt David unter der Kennung, mit der er drin ist
    for q, w in ((g1, 'g1 vom PC'), (g2, 'g2 vom PC'), (g3, 'g3 vom PC')): await pc.senden(q, w)
    for q, w in ((g1, 'g1 vom Handy'), (g2, 'g2 vom Handy'), (g3, 'g3 vom Handy')): await handy.senden(q, w)
    await ruhe(*alle); await alias_holen(handy, pc); await ruhe(*alle)
    for q in (g1, g2, g3):
        w = [sorted(z[1:] for z in await d.texte(q)) for d in alle]; ok('Gruppe ' + q[-4:] + ': alle vier haben dasselbe', w[0] == w[1] == w[2] == w[3] and len(w[0]) == 3, w)
    await anna.senden(g3, 'Anna in ihre Gruppe'); await ben.senden(g1, 'Ben in g1'); await ben.senden(g2, 'Ben in g2'); await ruhe(*alle); await alias_holen(handy, pc); await ruhe(*alle)
    w = [[(await d.texte(q))[-1][1:] for q in (g3, g1, g2)] for d in alle]; ok('Gruppen in die andere Richtung', all(z == ['Anna in ihre Gruppe', 'Ben in g1', 'Ben in g2'] for z in w), w)
    n = await anna.ev("i=>recipients(S.chats.get(i)).length", g3); ok('Anna schickt an David nur einmal', n == 2, n); ok('Mitglieder: jede Person einmal', await anna.ev("i=>mitglieder(S.chats.get(i)).length", g3) == 3 and await handy.ev("i=>mitglieder(S.chats.get(i)).length", g3) == 3, [await anna.ev("i=>mitglieder(S.chats.get(i)).length", g3), await handy.ev("i=>mitglieder(S.chats.get(i)).length", g3)])
    # Haken: Ben (alt) liest
    await ben.lesen('c:' + c); await ben.lesen('c:' + h); await ruhe(*alle); await alias_holen(handy, pc); await ruhe(*alle)
    s = "async c=>(await DB.byChat(c)).filter(m=>m.from==='me').map(m=>[m.x,m.st])"; x, y = await handy.ev(s, 'c:' + b), await pc.ev(s, 'c:' + b); ok('Ben hat gelesen: Haken auf beiden Geräten', x == y and all(z[1] == 3 for z in x), [x, y])
    await handy.lesen('c:' + b); await ruhe(*alle); await alias_holen(handy, pc); await ruhe(*alle); x = await ben.ev(s, 'c:' + c); y = await ben.ev(s, 'c:' + h); ok('Ben sieht seine Nachrichten als gelesen', all(z[1] == 3 for z in x + y), [x, y])
    ok('Server leer', await post_da(srv) == 0, await post_da(srv))
    # Ben bekommt die neue Version erst jetzt: Auch er hat danach einen Eintrag mit allen Nachrichten
    n = len(await ben.texte('c:' + c)) + len(await ben.texte('c:' + h)); await ben.auf('embed.html'); await ben.bereit(); await abgleich(*alle); await ruhe(*alle, n=5); l = [z['t'] for z in await ben.chats()]; ok('Ben nach dem Update: ein Eintrag, alle Nachrichten', l.count('David Muster') == 1 and len(await ben.texte('c:' + h)) == n, [l, n, len(await ben.texte('c:' + h))])
    ok('bestätigt, nichts mehr vorgemerkt', not await ist(pc, "()=>[...S.contacts.values()].some(c=>c.sag&&c.sag.length)") and not await ist(handy, "()=>[...S.contacts.values()].some(c=>c.sag&&c.sag.length)"), await pc.ev("()=>[...S.contacts.values()].map(c=>[c.name,c.sag,c.sagN,c.v])")); await br_ende(*alle); srv.zu()

async def paar(br, srv, **kw):
    """Handy und Computer von David verbunden, dazu Anna"""
    g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k); handy, anna, pc = g('u1', 'David Muster', 'Handy', 'pw-david'), g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna'), g('u1', 'David Muster', 'Computer', 'pw-david', breite=1100)
    await (await handy.auf()).bereit(); await (await anna.auf()).bereit(); await abgleich(handy, anna); await ruhe(handy, anna); ca, cd = 'c:' + await anna.box(), 'c:' + await handy.box()
    if kw.get('vorher'): await kw['vorher'](handy, anna, ca, cd)
    await vorladen(pc, await handy.pg.evaluate('()=>REC')); await pc.auf(); await pc.fr.wait_for_selector('.onb [data-a=ja]'); await pc.fr.click('.onb [data-a=ja]'); await pc.bereit(); await bis(lambda: ist(pc, "()=>!!S.me.will"))
    if kw.get('nur'): return handy, pc, anna, ca, cd
    await abgleich(handy, pc, anna); await ruhe(handy, pc, anna, n=4); assert await pc.box() == await handy.box(), 'nicht verbunden'; await quitt(handy, 'Computer'); return handy, pc, anna, ca, cd

async def dateien(br):
    """Alte Fotos und Sprachnotizen liegen nicht mehr auf dem Server: Das andere Gerät schickt sie auf Anfrage"""
    print('Dateien vom anderen Gerät'); srv = Server()
    async def vorher(handy, anna, ca, cd):
        for i in range(7): await anna.ev("async([c,i])=>{const k=document.createElement('canvas');k.width=k.height=300;const x=k.getContext('2d');x.fillStyle='hsl('+i*40+',80%,50%)';x.fillRect(0,0,300,300);const b=await new Promise(r=>k.toBlob(r,'image/jpeg'));await sendFiles(S.chats.get(c),[new File([b],'bild'+i+'.jpg',{type:'image/jpeg'})])}", [cd, i]); await ruhe(anna, handy)
        await handy.ev("async c=>{await sendFiles(S.chats.get(c),[new File([new Uint8Array(90000).fill(3)],'gross.bin',{type:'application/octet-stream'})])}", ca); await ruhe(handy, anna, n=4)
        l = "async c=>{const m=(await DB.byChat(c)).filter(m=>m.f).pop();await fetchFile(m,m.f[0]);return !!(await DB.get('files',m.f[0].b))}"; ok('Anna hat die Datei', await anna.ev(l, cd)); await asyncio.sleep(.6)
        alle = await handy.ev("async c=>{const r=[];for(const m of await DB.byChat(c))for(const f of m.f||[])r.push([f.n,f.b,!!(await DB.get('files',f.b))]);return r}", ca); weg = [not await blob_da(srv, b) for _, b, _ in alle]; ok('Handy hat alle acht, der Server keine mehr', len(alle) == 8 and all(x[2] for x in alle) and all(weg), [alle, weg])
    handy, pc, anna, ca, cd = await paar(br, srv, vorher=vorher)
    da = "async c=>{let n=0;for(const m of await DB.byChat(c))for(const f of m.f||[])if(await DB.da('files',f.b))n++;return n}"
    for i in range(12):
        await ruhe(pc, handy, n=1); await asyncio.sleep(.2)
        if await pc.ev(da, ca) >= 7: break
    ok('Bilder kommen von selber nach', await pc.ev(da, ca) == 7, await pc.ev(da, ca)); ok('Wunschliste leer', await pc.ev("async()=>(await wuensche()).length") == 0, await pc.ev("async()=>(await wuensche())"))
    m = "async c=>{const m=(await DB.byChat(c)).find(m=>m.f&&/gross/.test(m.f[0].n));return [m.f[0].b,!!(await DB.da('files',m.f[0].b)),m.f[0].err||'',S.holt.has(m.f[0].b)]}"
    await pc.ev("async c=>{const m=(await DB.byChat(c)).find(m=>m.f&&/gross/.test(m.f[0].n));await fetchFile(m,m.f[0])}", ca); x = await pc.ev(m, ca); ok('grosse Datei angetippt: wird beim Handy geholt', x[3] and not x[1], x); await ruhe(pc, handy, n=4); await asyncio.sleep(.5); x = await pc.ev(m, ca); ok('und ist dann da', x[1] and not x[3] and not x[2], x)
    # Das Handy hat sie auch nicht mehr
    await handy.ev("async c=>{for(const m of await DB.byChat(c))for(const f of m.f||[])if(f.n==='bild2.jpg')await DB.del('files',f.b)}", ca); await pc.ev("async c=>{for(const m of await DB.byChat(c))for(const f of m.f||[])if(f.n==='bild2.jpg'){await DB.del('files',f.b);await fetchFile(m,f)}}", ca); await ruhe(pc, handy, n=4)
    x = await pc.ev("async c=>{const m=(await DB.byChat(c)).find(m=>m.f&&m.f[0].n==='bild2.jpg');return [m.f[0].err||'',S.holt.size]}", ca); ok('nirgends mehr da: klare Meldung', 'nicht mehr auf dem Server' in x[0] and x[1] == 0, x)
    await asyncio.sleep(.5); await ruhe(pc, handy, anna); n = sum(len(f) for w, _, f in os.walk(srv.ordner) if '/blobs' in w); ok('Server hat keine Dateien mehr', n == 0, n); await br_ende(handy, pc, anna); srv.zu()

async def dateien2(br):
    """Ein neues Gerät holt ein Foto, das für andere noch auf dem Server liegt: Wer später kommt, bekommt es trotzdem"""
    print('Dateien, auf die andere noch warten'); srv = Server(); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k); handy, anna, ben, pc = g('u1', 'David Muster', 'Handy', 'pw-david'), g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna'), g('u3', 'Ben Muster', 'Bens Handy', 'pw-ben'), g('u1', 'David Muster', 'Computer', 'pw-david', breite=1100)
    for d in (handy, anna, ben): await (await d.auf()).bereit()
    await abgleich(handy, anna, ben); await ruhe(handy, anna, ben); a, b, h = await anna.box(), await ben.box(), await handy.box(); gid = await handy.ev("async b=>{await createGroup('Baustelle',b);const i=S.cur;closeChat();return i}", [a, b]); await ruhe(handy, anna, ben); await ben.zu()
    bild = "async([c,n])=>{const k=document.createElement('canvas');k.width=k.height=200;k.getContext('2d').fillRect(0,0,100,200);const b=await new Promise(r=>k.toBlob(r,'image/jpeg'));await sendFiles(S.chats.get(c),[new File([b],n+'.jpg',{type:'image/jpeg'}),new File([new Uint8Array(60000).fill(9)],n+'.bin',{type:'application/octet-stream'})])}"
    await handy.ev(bild, [gid, 'handy']); await ruhe(handy, anna, n=4); await anna.ev(bild, [gid, 'anna']); await ruhe(anna, handy, n=4); lade = "async c=>{for(const m of await DB.byChat(c))for(const f of m.f||[])await fetchFile(m,f);let n=0;for(const m of await DB.byChat(c))for(const f of m.f||[])if(await DB.da('files',f.b))n++;return n}"
    ok('Anna und das Handy haben alle vier', [await anna.ev(lade, gid), await handy.ev(lade, gid)] == [4, 4]); await asyncio.sleep(.6)
    await vorladen(pc, await handy.pg.evaluate('()=>REC')); await pc.auf(); await pc.fr.wait_for_selector('.onb [data-a=ja]'); await pc.fr.click('.onb [data-a=ja]'); await pc.bereit2(); await bis(lambda: ist(pc, "()=>!!S.me.will")); await abgleich(handy, pc, anna); await ruhe(handy, pc, anna, n=8); n = await pc.ev(lade, gid); await ruhe(pc, handy, n=6); n = await pc.ev(lade, gid); await asyncio.sleep(.8); ok('der neue Computer hat sie auch', n == 4, n)
    await ben.auf(); await ben.bereit(); await ruhe(ben, anna, handy, n=4); n = await ben.ev(lade, gid); ok('Ben kommt als Letzter und bekommt alle vier', n == 4, [n, await ben.ev("async c=>(await DB.byChat(c)).filter(m=>m.f).map(m=>m.f.map(f=>[f.n,f.err||'']))", gid)]); await br_ende(handy, anna, ben, pc); srv.zu()

async def fremd(br):
    """Niemand ausser der Person selber darf ein Gerät dazunehmen"""
    print('Angriffe'); srv = Server(); handy, pc, anna, ca, cd = await paar(br, srv); d = await handy.box()
    eve = Geraet(br, srv, 'u4', 'Eve', 'Eves Gerät', 'pw-eve', fehler=KONSOLE); await (await eve.auf()).bereit(); await abgleich(handy, pc, anna, eve); await ruhe(handy, pc, anna, eve); e = await eve.box()
    # Eve legt im Abgleich einen Eintrag ab, als wäre ihr Gerät eines von David (jede Person im Team kann Datensätze schreiben)
    for mac in ('', 'falsch', None):
        g = await eve.ev("async mac=>{const g={dev:'gEVEEVEEVE1',n:'Davids Tablet',card:karteVon(S.me),seit:1,st:'will',am:Date.now()};g.mac=mac===null?await EMB.beweis(geraetText(g)):mac;return g}", mac); await eve.pg.evaluate("g=>setz('g_u1_'+g.dev,{k:'g',uid:'u1',g,st:'da'})", g)
        await abgleich(handy, pc, anna, eve); await ruhe(handy, pc, eve)
        ok(f'Eintrag mit Nachweis «{mac}»: kein Zugang', await eve.box() == e and not await ist(handy, "()=>!!S.me.ger.gEVEEVEEVE1") and not await ist(eve, "()=>!!(S.me.alias||[]).length"))
        k = await handy.kasten(); ok('David wird gefragt, statt dass etwas passiert', 'Davids Tablet' in k and 'Bist du das' in k, k)
        await handy.ev("async g=>{S.fraglich=null;S.andere=[];await onWunsch({g});geraetZeigen()}", g); ok('auch der direkte Wunsch bewirkt nichts, nicht einmal eine Frage', not await ist(handy, "()=>!!S.me.ger.gEVEEVEEVE1") and await handy.kasten() == '', await handy.kasten())
    # Das richtige Passwort ändert nichts am falschen Nachweis
    await abgleich(handy, pc, anna, eve); await bis(lambda: enthaelt(handy, 'Bist du das'))
    await handy.pg.evaluate("()=>{TIPPT='pw-david'}"); await handy.fr.click('#gerBox [data-g=pw]'); await asyncio.sleep(1); await ruhe(handy, eve); ok('David gibt sogar sein Passwort ein: Eve kommt nicht hinein', not await ist(handy, "()=>!!S.me.ger.gEVEEVEEVE1") and await eve.box() == e)
    await handy.fr.click('#gerBox [data-g=fremd]'); await asyncio.sleep(.3); ok('«Das bin ich nicht» räumt den Hinweis weg', await handy.kasten() == '', await handy.kasten())
    # Eve schickt Davids Geräten ein Bündel mit ihrer eigenen Kennung
    await pc.ev("async()=>{S.me.will=Date.now();await saveMe()}")
    for mit in ('falscher Nachweis', 'eigener Nachweis'):
        await eve.ev("async([c,mit,dev])=>{const ids=[await kennungRaus(S.me)];ids[0].created=1;const o={t:'bund',d:'gEVEEVEEVE1',an:dev,am:Date.now(),ids,ger:{}};o.mac=mit[0]==='f'?'00':await EMB.beweis(await bundText(o));const k=EMB.team.find(x=>x.b===c);await DB.put('out',{id:rid(9),to:c,ziel:{id:k.b,w:k.w,s:k.s},pkt:await sealHello(k,o),msg:null,at:Date.now()});await outLeeren()}", [d, mit, await pc.ev('()=>S.me.dev')])
        await ruhe(pc, handy); ok(f'untergeschobenes Bündel ({mit}): abgewiesen', await pc.box() == d and await handy.box() == d)
    await pc.ev("async()=>{delete S.me.will;await saveMe()}")
    # Pakete der Art «eigenes Gerät» von jemand anderem
    v = await handy.texte(ca)
    for o in ({'k': 'm', 'c': ca, 'm': {'id': 'x' * 16, 'ts': 1, 'x': 'untergeschoben'}}, {'k': 'name', 'n': 'Böse'}, {'k': 'ids', 'ids': [], 'ger': {}}, {'k': 'kw', 'c': ca}, {'k': 'ger', 'weg': await pc.ev('()=>S.me.dev')}):
        await eve.ev("async([c,o])=>{await sendObj([S.contacts.get(c)],Object.assign({t:'ich',d:'gEVE'},o));await sendObj([Object.assign({},S.contacts.get(c),{known:false})],Object.assign({t:'ich',d:'gEVE'},o));await outLeeren()}", [d, o])
    await ruhe(eve, handy, pc); ok('fremde Geräte-Pakete bewirken nichts', await handy.texte(ca) == v == await pc.texte(ca) and await handy.ev('()=>S.me.name') == 'David Muster' and await ist(pc, "()=>!!S.me&&Object.keys(S.me.ger).length===2"))
    # Eve schickt eine Nachricht mit derselben Nummer wie eine von Anna: In Eves Chat erscheint nichts davon, Annas Nachricht bleibt
    i = await anna.senden(cd, 'geheim von Anna'); await ruhe(anna, handy, pc); await eve.ev("async([c,id])=>{await sendObj([S.contacts.get(c)],{t:'m',id,ts:Date.now()+50000,x:'von Eve'})}", [d, i]); await ruhe(eve, handy, pc)
    x = [await g.ev("e=>JSON.stringify([...S.chats.values()].filter(c=>c.id==='c:'+e).map(c=>c.last))", e) for g in (handy, pc)]; ok('fremde Nachrichtennummer: nichts von Anna in Eves Chat', 'geheim' not in ''.join(x) and (await handy.texte(ca))[-1] == '<geheim von Anna' == (await pc.texte(ca))[-1], x); v = await handy.texte(ca)
    # Eve behauptet mit ihrem Schlüssel, sie sei jetzt Anna, und umgekehrt, Annas Postfach gehöre zu ihr: Es fehlt immer die andere Hälfte
    ab = await anna.box(); ap = await anna.ev('()=>S.me.pub')
    for o in ({'t': 'ist', 'b': ab, 'p': ap}, {'t': 'ist', 'alt': 1, 'b': ab, 'p': ap}): await eve.ev("async([c,o])=>{await sendObj([S.contacts.get(c)],o);await outLeeren()}", [d, o])
    await ruhe(eve, handy, pc, anna); ok('Eve wird nicht zu Anna', [c['t'] for c in await handy.chats()] == ['Anna Beispiel', 'Eve'] and not await ist(handy, "()=>[...S.contacts.values()].some(c=>c.fuer)"), await handy.chats())
    # Eve behauptet, Annas Postfach sei ein früheres von ihr
    await eve.pg.evaluate("([b,p])=>{const r=JSON.parse(JSON.stringify(REC['k_u4']));r.alt=[{b,p}];setz('k_u4',r)}", [ab, ap]); await abgleich(handy, pc, anna, eve); await ruhe(handy, pc, anna, eve)
    ok('fremdes Postfach als eigenes angegeben: Annas Chat bleibt Annas Chat', await handy.texte(ca) == v and [c['t'] for c in await handy.chats()] == ['Anna Beispiel', 'Eve'], await handy.chats())
    # Sie überschreibt sogar Annas Eintrag im Abgleich mit ihrem eigenen Postfach: Das steht dann gross im Chat, und mit Annas nächstem Start ist es wieder richtig
    await eve.pg.evaluate("([b,p])=>{const r=JSON.parse(JSON.stringify(REC['k_u2']));r.card=Object.assign({},REC['k_u4'].card,{n:r.name});r.alt=[{b,p}];const w=REC['k_u4'];delete REC['k_u4'];setz('k_u2',r)}", [ab, ap]); rec = await eve.pg.evaluate('()=>REC'); await handy.pg.evaluate('r=>uebernimm(r)', rec); await ruhe(handy); await bis(lambda: ist(handy, "async()=>(await DB.all('msgs')).some(m=>m.sys&&/neues Gerät mit einem neuen/.test(m.x))"), 8)
    s = await handy.ev("async c=>(await DB.byChat('c:'+c)).filter(m=>m.sys).map(m=>m.x)", e); ok('gefälschter Eintrag: Warnung im Chat', any('neues Gerät mit einem neuen Schlüssel' in x for x in s), s)
    await anna.pg.evaluate("r=>{REC=r;halten()}", rec); await anna.auf(); await anna.bereit(); await asyncio.sleep(.3); await abgleich(handy, pc, anna); await ruhe(handy, pc, anna); ok('Anna meldet sich wieder: eigener Chat', 'c:' + ab in [c['id'] for c in await handy.chats()], await handy.chats())
    await br_ende(handy, pc, anna, eve); srv.zu()

async def alter_server(br):
    """Auf dem Webspace liegt noch die sync.php von 2.34"""
    php = ALTPHP
    if not php: return print('alter Server: übersprungen (ALTPHP=… angeben)')
    print('alter Server'); srv = Server(php); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k); handy, anna, pc = g('u1', 'David Muster', 'Handy', 'pw-david'), g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna'), g('u1', 'David Muster', 'Computer', 'pw-david', breite=1100)
    await (await handy.auf()).bereit(); await (await anna.auf()).bereit(); await abgleich(handy, anna); await ruhe(handy, anna); ca, cd = 'c:' + await anna.box(), 'c:' + await handy.box()
    await handy.senden(ca, 'geht wie bisher'); await anna.senden(cd, 'ja'); await ruhe(handy, anna); ok('schreiben wie bisher', await anna.texte(cd) == ['<geht wie bisher', '>ja'])
    await vorladen(pc, await handy.pg.evaluate('()=>REC')); await (await pc.auf()).bereit(); await asyncio.sleep(1); ok('zweites Gerät bekommt wie bisher ein eigenes Postfach, ohne Frage', await pc.box() != await handy.box() and await pc.kasten() == '', await pc.kasten()); await abgleich(handy, pc, anna); await ruhe(handy, pc, anna)
    await handy.pg.evaluate("()=>{window.FBX_EMBED.admin='x'}"); await handy.ev('()=>geraetZeigen()'); k = [await handy.kasten(), await pc.kasten()]; ok('Admin liest, dass die sync.php alt ist, die anderen nicht', 'ältere sync.php' in k[0] and k[1] == '', k)
    # Beim ersten Öffnen war der Server gerade nicht erreichbar, darum kam die Frage trotzdem. Danach zeigt sich, dass er alt ist: eigenes Postfach, das Handy gilt nicht als verloren
    tab = g('u1', 'David Muster', 'Tablet', 'pw-david', breite=820); await vorladen(tab, await handy.pg.evaluate('()=>REC')); await tab.ctx.add_init_script("window.__p=1;if(!location.pathname.endsWith('eltern.html')){const f=window.fetch;let n=0;window.fetch=(u,...x)=>String(u).includes('a=ping')&&n++<1?Promise.reject(new TypeError('Netz (Test)')):f(u,...x)}"); await tab.auf(); await tab.fr.wait_for_selector('.onb [data-a=ja], .dock'); w = await ist(tab, "()=>!!document.querySelector('.onb [data-a=ja]')")
    if w: await tab.fr.click('.onb [data-a=ja]')
    await bis(lambda: ist(tab, "()=>!!S.me&&!S.me.neu&&!document.querySelector('.onb')")); await asyncio.sleep(.6); ok('Frage trotz altem Server: Das Tablet beginnt wie bisher mit eigenem Postfach', w and await ist(tab, '()=>!S.me.ersetzt||!S.me.ersetzt.length') and [c['t'] for c in await tab.chats()] == ['Anna Beispiel'], [w, await tab.chats(), await tab.ev('()=>S.me.ersetzt||null')]); await tab.zu()
    # neue sync.php hochgeladen: Es geht weiter
    srv.neu(); await asyncio.sleep(2.6); await pc.auf(); await pc.bereit(); await bis(lambda: enthaelt(pc, 'Ja, verbinden')); k = await pc.kasten(); ok('nach dem Hochladen: Frage', 'Ja, verbinden' in k, k); await pc.fr.click('#gerBox [data-g=ja]'); await bis(lambda: ist(pc, "()=>!!S.me.will")); await handy.auf(); await handy.bereit(); await abgleich(handy, pc, anna); await ruhe(handy, pc, anna, n=5)
    ok('verbunden, Verlauf da', await pc.box() == await handy.box() and await pc.texte(ca) == ['>geht wie bisher', '<ja'], [await pc.texte(ca), await pc.kasten()]); await br_ende(handy, pc, anna); srv.zu()
async def enthaelt(d, x): return x in await d.kasten()

async def weg(br):
    """Gerät entfernen, Gerät löschen, Gerät lange weg, Server neu aufgesetzt, drittes Gerät, verlorenes Gerät"""
    print('Geräte kommen und gehen'); srv = Server(); handy, pc, anna, ca, cd = await paar(br, srv); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k)
    # drittes Gerät
    tab = g('u1', 'David Muster', 'Tablet', 'pw-david', breite=820); await anna.senden(cd, 'vor dem Tablet'); await ruhe(anna, handy, pc); await vorladen(tab, await handy.pg.evaluate('()=>REC')); await tab.auf(); await tab.fr.wait_for_selector('.onb [data-a=ja]'); await tab.fr.click('.onb [data-a=ja]'); await tab.bereit(); await bis(lambda: ist(tab, "()=>!!S.me.will"))
    await abgleich(handy, pc, tab, anna); await ruhe(handy, pc, tab, n=5); await tab.senden(ca, 'vom Tablet'); await ruhe(tab, handy, pc, anna); w = [await x.texte(ca) for x in (handy, pc, tab)]; ok('drei Geräte, ein Stand', w[0] == w[1] == w[2] == ['<vor dem Tablet', '>vom Tablet'], w)
    ok('alle kennen drei Geräte', all([await ist(x, "()=>Object.keys(S.me.ger).length===3") for x in (handy, pc, tab)]), [await x.ev('()=>S.me.ger') for x in (handy, pc, tab)])
    # Einstellungen zeigen die Geräte; das Tablet entfernen
    await handy.ev('()=>settings()'); await handy.fr.wait_for_selector('#gerListe'); await asyncio.sleep(.6); s = await handy.ev("()=>document.querySelector('#gerListe').innerText"); ok('Liste «Meine Geräte»', all(x in s for x in ('Meine Geräte', 'Handy', 'Computer', 'Tablet', 'dieses Gerät', 'zuletzt da')), s)
    td = await tab.ev('()=>S.me.dev'); await handy.fr.click(f'[data-gw="{td}"]'); await handy.fr.click('.sheet .btn.danger, .sheet [data-ok]') if await ist(handy, "()=>!!document.querySelector('.sheet')") else None; await asyncio.sleep(1); await ruhe(handy, pc, n=2)
    try: await tab.holen()
    except Exception: pass
    await asyncio.sleep(2.5); await tab.fr.wait_for_selector('.onb')
    ok('Tablet ist abgemeldet und leer', 'ausgeschaltet' in await tab.seite(), await tab.seite()); ok('die anderen wissen es', await ist(handy, "()=>Object.keys(S.me.ger).length===2") and await ist(pc, "()=>Object.keys(S.me.ger).length===2"))
    await handy.auf(); await handy.bereit(); await anna.senden(cd, 'ohne Tablet'); await ruhe(anna, handy, pc); ok('die beiden anderen laufen weiter', (await handy.texte(ca))[-1] == '<ohne Tablet' == (await pc.texte(ca))[-1])
    await ruhe(anna, handy, pc); ok('Server leer, das Tablet hält nichts zurück', await post_da(srv) == 0, await post_da(srv))
    # Computer ist aus, Nachrichten warten auf ihn
    await pc.zu(); await anna.senden(cd, 'Computer ist aus'); await handy.senden(ca, 'Antwort ohne Computer'); await ruhe(anna, handy); ok('Pakete warten auf den Computer', await post_da(srv) >= 2, await post_da(srv)); await pc.auf(); await pc.bereit(); await ruhe(pc, handy, anna); x, y = await handy.texte(ca), await pc.texte(ca); ok('Computer wieder an: alles da', x == y and x[-2:] == ['<Computer ist aus', '>Antwort ohne Computer'], [x[-3:], y[-3:]])
    # Server neu aufgesetzt (Ordner weg): anmelden und beim anderen Gerät nachfragen
    await pc.zu(); await anna.senden(cd, 'nur auf dem Handy'); await ruhe(anna, handy); srv.leeren(); await ruhe(handy, anna, n=3); await pc.auf(); await pc.bereit(); await ruhe(pc, handy, anna, n=6); x, y = await handy.texte(ca), await pc.texte(ca); ok('Server verlor alles: Computer holt Verpasstes beim Handy', x == y and x[-1] == '<nur auf dem Handy', [x[-3:], y[-3:]])
    await handy.senden(ca, 'geht weiter'); await ruhe(handy, pc, anna); ok('danach normal', (await anna.texte(cd))[-1] == '<geht weiter' and (await pc.texte(ca))[-1] == '>geht weiter', [await anna.texte(cd), await pc.texte(ca)])
    # «Alles löschen» auf dem Computer: Das Handy behält alles, das Postfach bleibt
    await pc.ev("async()=>{await geraetWeg(S.me.dev);allesWeg()}"); await asyncio.sleep(2.5); await ruhe(handy, n=2); ok('Handy wieder allein', await ist(handy, "()=>!mehrere()"), await handy.ev('()=>S.me.ger')); await anna.senden(cd, 'nach dem Löschen'); await ruhe(anna, handy); ok('Handy empfängt weiter', (await handy.texte(ca))[-1] == '<nach dem Löschen'); await ruhe(anna, handy); ok('Server leer', await post_da(srv) == 0, [await post_da(srv), postfaecher(srv), await handy.box(), await anna.box(), await handy.ev('()=>[S.me.ger,S.me.dev]')])
    await br_ende(handy, pc, anna, tab); srv.zu()

async def drei(br):
    """Drei Geräte, jedes mit eigenem Postfach von früher. Einmal «Ja» auf einem Gerät genügt für alle. Und: «Ja» auf zwei Geräten gleichzeitig"""
    if not ALT: return print('drei: übersprungen (ALT=… angeben)')
    print('drei getrennte Geräte'); srv = Server(); alt_bereit(srv); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k)
    D = [g('u1', 'David Muster', n, 'pw-david', html='embed_alt.html') for n in ('Handy', 'Computer', 'Tablet')]; anna = g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna'); await (await anna.auf()).bereit(); boxen = []
    for d in D: await (await d.auf()).bereit(); await abgleich(d, anna); await ruhe(d, anna); boxen.append(await d.box()); await d.senden('c:' + await anna.box(), 'von ' + d.label); await anna.senden('c:' + boxen[-1], 'an ' + d.label); await ruhe(d, anna)
    alle = D + [anna]; ca = 'c:' + await anna.box(); ok('vorher drei Einträge', [c['t'] for c in await anna.chats()].count('David Muster') == 3)
    for d in D: await d.auf('embed.html'); await d.bereit(); await gemeldet(d)
    await abgleich(*alle); await ruhe(*alle); k = [await d.kasten() for d in D]; ok('jedes nennt die beiden anderen', 'Computer, Tablet' in k[0] or 'Tablet, Computer' in k[0], k)
    await D[2].fr.click('#gerBox [data-g=nein]'); await asyncio.sleep(.3); ok('«Nein»: Ruhe', await D[2].kasten() == '', await D[2].kasten()); await D[2].ev('()=>settings()'); await D[2].fr.wait_for_selector('[data-gja]'); s = await D[2].ev("()=>document.querySelector('#gerListe').innerText"); ok('in den Einstellungen geht es später doch noch', 'Handy' in s and 'Computer' in s and 'Ja, verbinden' in s, s)
    await D[2].fr.click('[data-gja]'); await bis(lambda: ist(D[2], "()=>!!S.me.will"))
    for d in alle: await d.stoeren(STOERUNG)   # auch mitten im Verbinden darf das Netz schlecht sein
    for i in range(4): await abgleich(*alle); await ruhe(*alle, n=3)
    if STOERUNG:
        for d in alle: await d.stoeren(0)
        for i in range(8): await asyncio.sleep(.5); [await d.ev("async()=>{S.arbeitAb=0;for(const x of Object.values(S.me.luecke||{}))x.am=0;await saveMe()}") for d in D]; await abgleich(*alle); await alias_holen(*alle); await ruhe(*alle, n=2)
    b = [await d.ev("()=>[S.me.box,...S.me.alias.map(k=>k.box)]") for d in D]; ok('alle drei haben dieselben drei Kennungen in derselben Reihenfolge', b[0] == b[1] == b[2] and sorted(b[0]) == sorted(boxen) and b[0][0] == boxen[0], b)
    ok('jedes kennt drei Geräte', all([await ist(d, '()=>Object.keys(S.me.ger).length===3') for d in D]), [await d.ev('()=>S.me.ger') for d in D]); x = [sorted(await d.texte(ca)) for d in D]; ok('überall der ganze Verlauf', x[0] == x[1] == x[2] and len(x[0]) == 6, x); ok('Anna sieht David einmal', [c['t'] for c in await anna.chats()] == ['David Muster'], await anna.chats())
    await anna.senden((await anna.chats())[0]['id'], 'an alle'); await D[1].senden(ca, 'vom Computer'); await ruhe(*alle, n=4); x = [(await d.texte(ca))[-2:] for d in D]; ok('Neues überall', all(sorted(y) == ['<an alle', '>vom Computer'] for y in x), x); ok('kein Kasten mehr offen ausser «Neu verbunden»', all(['Ja, verbinden' not in await d.kasten() for d in D]), [await d.kasten() for d in D]); await br_ende(*alle); srv.zu()
    # beide drücken gleichzeitig
    srv = Server(); alt_bereit(srv); a, b, anna = g('u1', 'David Muster', 'Handy', 'pw-david', html='embed_alt.html'), g('u1', 'David Muster', 'Computer', 'pw-david', html='embed_alt.html'), g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna'); await (await anna.auf()).bereit(); ca = 'c:' + await anna.box()
    for d in (a, b): await (await d.auf()).bereit(); await abgleich(d, anna); await ruhe(d, anna); await d.senden(ca, 'von ' + d.label); await ruhe(d, anna)
    for d in (a, b): await d.auf('embed.html'); await d.bereit()
    await abgleich(a, b, anna); await ruhe(a, b)
    for d in (a, b): await d.fr.wait_for_selector('#gerBox [data-g=ja]')
    await asyncio.gather(a.fr.click('#gerBox [data-g=ja]'), b.fr.click('#gerBox [data-g=ja]')); await asyncio.sleep(1)
    for i in range(4): await abgleich(a, b, anna); await ruhe(a, b, anna, n=3)
    x = [await d.ev("()=>[S.me.box,...S.me.alias.map(k=>k.box)]") for d in (a, b)]; ok('gleichzeitig «Ja»: verbunden', x[0] == x[1] and len(x[0]) == 2, x); x = [sorted(await d.texte(ca)) for d in (a, b)]; ok('Verlauf auf beiden', x[0] == x[1] == ['>von Computer', '>von Handy'], x); ok('Anna sieht David einmal', [c['t'] for c in await anna.chats()] == ['David Muster'], await anna.chats()); await br_ende(a, b, anna); srv.zu()

FRIER = "()=>{if(!window.__poll){window.__poll=poll;poll=async()=>{}}}"   # nichts mehr von selber abholen: Der Test bestimmt die Reihenfolge
TAUEN = "()=>{if(window.__poll){poll=window.__poll;delete window.__poll}}"
async def hol(d, *boxen):
    """Genau diese Postfächer abholen, ohne Aufgaben im Hintergrund"""
    for b in boxen or [None]: await d.ev("async b=>{while(polling)await sleep(20);const k=b?kennungen().find(x=>x.box===b):S.me;if(k){await holen(k);if(S.nachher.length)await danach()}await kickOut();while(outBusy)await sleep(20)}", b)
async def arb(d): await d.ev("async()=>{while(arbeitet)await sleep(20);await arbeiten();await kickOut();while(outBusy)await sleep(20)}")
async def getrennt(br, srv, *namen):
    """Geräte von David, die noch nichts voneinander wissen, dazu Anna. Jedes hat schon eine Nachricht geschickt und eine bekommen"""
    g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k); D = [g('u1', 'David Muster', n, 'pw-david') for n in namen]; anna = g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna'); await (await anna.auf()).bereit(); boxen = []
    for d in D: await (await d.auf()).bereit(); await abgleich(d, anna); await ruhe(d, anna); boxen.append(await d.box()); await d.senden('c:' + await anna.box(), 'von ' + d.label); await anna.senden('c:' + boxen[-1], 'an ' + d.label); await ruhe(d, anna)
    return D, anna, boxen, 'c:' + await anna.box()

async def reihe(br):
    """Drei Geräte verbinden sich, und jedes holt im ungünstigsten Moment ab: Trotzdem hat am Schluss jedes den ganzen Verlauf"""
    print('ungünstige Reihenfolge'); srv = Server(); (handy, pc, tab), anna, (b0, b1, b2), ca = await getrennt(br, srv, 'Handy', 'Computer', 'Tablet'); alle = (handy, pc, tab, anna)
    for d in (handy, pc, tab): await gemeldet(d)
    await abgleich(*alle); await ruhe(*alle)
    for d in (handy, pc, tab): await d.ev(FRIER)
    await tab.fr.click('#gerBox [data-g=ja]'); await bis(lambda: ist(tab, '()=>!!S.me.will')); await asyncio.sleep(.3); wunsch = {k: v for k, v in (await tab.pg.evaluate('()=>REC')).items()}
    for d in (pc, handy): await d.pg.evaluate('r=>uebernimm(r)', wunsch); await bis(lambda: ist(d, '()=>S.bedient.size>0')); await asyncio.sleep(.4); await hol(d, 'keines')   # zuerst antwortet der Computer, dann das Handy
    await hol(tab, b2); ok('Tablet und Computer sind verbunden', await tab.box() == b1, [await tab.box(), b1]); await hol(pc, b1); await arb(pc); await hol(pc, b1)
    await hol(tab, b2); await arb(tab); ok('das Handy kommt dazu', await tab.box() == b0, [await tab.box(), b0]); await hol(pc, b1); await arb(pc)
    for i in range(2): await hol(tab, b0, b1); await arb(tab)
    await asyncio.sleep(.5)
    for i in range(3): await hol(handy, b0, b1); await arb(handy)
    n = [len(await d.texte(ca)) for d in (handy, pc, tab)]; ok('das Handy hat alles, obwohl das Tablet schneller war', n[0] == 6, n)
    for d in (handy, pc, tab): await d.ev(TAUEN)
    for i in range(4): await abgleich(*alle); await ruhe(*alle, n=3)
    x = [sorted(await d.texte(ca)) for d in (handy, pc, tab)]; ok('überall der ganze Verlauf', x[0] == x[1] == x[2] and len(x[0]) == 6, x); ok('Anna sieht David einmal', [c['t'] for c in await anna.chats()] == ['David Muster'], await anna.chats())
    for i in range(4): await alias_holen(*alle)
    ok('Server leer', await post_da(srv) == 0 and not dateien_da(srv), [{k: v for k, v in postfaecher(srv).items() if v[0]}, dateien_da(srv)]); await br_ende(*alle); srv.zu()

async def luecke(br):
    """Ein Teil des Verlaufs ist auf dem Server schon weg: Das Gerät bittet nochmals darum, aber nicht endlos"""
    print('Verlauf auf dem Server schon weg'); srv = Server()
    async def vorher(handy, anna, ca, cd):
        for i in range(3): await handy.senden(ca, f'hin {i}'); await anna.senden(cd, f'her {i}'); await ruhe(handy, anna)
    handy, pc, anna, ca, cd = await paar(br, srv, vorher=vorher, nur=True); await pc.ev(FRIER); await abgleich(handy, pc, anna); await ruhe(handy); await hol(pc); await ruhe(handy); await asyncio.sleep(.4)
    def weg():
        for f in dateien_da(srv): os.remove(f)
    n = len(dateien_da(srv)); weg(); await hol(pc); await arb(pc); ok('Verlauf fehlt, das Gerät merkt es sich', n > 0 and len(await pc.texte(ca)) == 0 and await ist(pc, '()=>Object.keys(S.me.luecke||{}).length===1'), [n, await pc.texte(ca), await pc.ev('()=>S.me.luecke')])
    gleich = "async()=>{for(const x of Object.values(S.me.luecke||{}))x.am=0;await saveMe()}"; await pc.ev(gleich); await arb(pc); await ruhe(handy); await hol(pc); await arb(pc); x, y = await handy.texte(ca), await pc.texte(ca); ok('nochmals gebeten: jetzt ist alles da', x == y and len(y) == 6 and await ist(pc, '()=>!S.me.luecke'), [x, y])
    for i in range(6): await handy.ev("async()=>{await auftrag({k:'alles',seit:0})}"); await handy.holen(); await asyncio.sleep(.2); weg(); await hol(pc); await arb(pc); await pc.ev(gleich); await arb(pc); await ruhe(handy, n=1); weg()
    ok('höchstens dreimal im Tag', await ist(pc, '()=>S.me.gebeten.n===3'), await pc.ev('()=>S.me.gebeten')); await br_ende(handy, pc, anna); srv.zu()

async def lesen(br):
    """Die App geht zu, während «gelesen» vermerkt wird, oder eine Nachricht kommt an, während sie verdeckt ist: Die Zahl stimmt, und Anna sieht «gelesen»"""
    print('gelesen und ungelesen'); srv = Server(); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k); handy, anna = g('u1', 'David Muster', 'Handy', 'pw-david'), g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna')
    for d in (handy, anna): await (await d.auf()).bereit()
    await abgleich(handy, anna); await ruhe(handy, anna); ca, cd = 'c:' + await anna.box(), 'c:' + await handy.box()
    for i in range(60): await anna.senden(cd, f'n{i}')
    await ruhe(anna, handy); zahl = "c=>S.chats.get(c).unread||0"; offen = "async c=>(await DB.byChat(c)).filter(m=>m.from!=='me'&&!m.sys&&!m.seen).length"; n = await handy.ev(zahl, ca); ok('60 ungelesen', n == 60, n)
    await handy.ev('c=>{openChat(c)}', ca); await asyncio.sleep(.05); await handy.zu(); await handy.auf(); await handy.bereit(); await asyncio.sleep(1); n = [await handy.ev(zahl, ca), await handy.ev(offen, ca)]; ok('nach dem Abbruch passt die Zahl zu den ungelesenen', n[0] == n[1], n)
    await handy.lesen(ca); await asyncio.sleep(1); n = [await handy.ev(zahl, ca), await handy.ev(offen, ca)]; ok('gelesen: beides null', n == [0, 0], n); await handy.zu(); await handy.auf(); await handy.bereit(); await asyncio.sleep(.5); ok('auch nach dem Neustart', await handy.ev(zahl, ca) == 0)
    await handy.ev('c=>{openChat(c)}', ca); await asyncio.sleep(.5); await handy.ev("()=>{window.__verdeckt=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__verdeckt})}"); await anna.senden(cd, 'verdeckt'); await ruhe(anna, handy); n = [await handy.ev(zahl, ca)]
    await handy.ev("()=>{window.__verdeckt=false;document.dispatchEvent(new Event('visibilitychange'))}"); await asyncio.sleep(1); n.append(await handy.ev(zahl, ca)); ok('kam verdeckt an, danach sichtbar: Die Zahl verschwindet', n == [1, 0], n)
    await ruhe(handy, anna); x = await anna.ev("async c=>(await DB.byChat(c)).filter(m=>m.from==='me').map(m=>m.st)", cd); ok('Anna sieht alle 61 als gelesen', x == [3] * 61, x); await br_ende(handy, anna); srv.zu()
    # beide Geräte öffnen denselben Chat im selben Moment, und dazwischen kommt etwas Neues
    srv = Server(); handy, pc, anna, ca, cd = await paar(br, srv)
    for i in range(3): await anna.senden(cd, f'n{i}')
    await ruhe(anna, handy, pc); await handy.ev(FRIER); await pc.ev(FRIER); await pc.ev("()=>{const f=flushReceipts;let n=0;flushReceipts=async()=>{if(!n++)await sleep(1500);return f()}}");   # ein langsames Gerät: Zwischen Öffnen und Vermerken vergeht Zeit
    await pc.ev('c=>{openChat(c).then(()=>sleep(50)).then(closeChat)}', ca); await asyncio.sleep(.5); await anna.senden(cd, 'neu'); await anna.holen()
    await handy.ev("async c=>{await openChat(c);await sleep(300);closeChat();await kickOut()}", ca); await asyncio.sleep(.2); await hol(pc); await asyncio.sleep(2); await hol(handy); n = [await pc.ev(zahl, ca), await pc.ev(offen, ca), await handy.ev(zahl, ca), await handy.ev(offen, ca)]; ok('gleichzeitig gelesen: die neue zählt auf beiden', n == [1, 1, 1, 1], n)
    # Anna löscht eine ungelesene Nachricht, der Computer startet neu, dann kommt eine neue und danach «dort gelesen» für die gelöschte
    for d in (handy, pc): await d.auf(); await d.bereit(); await d.lesen(ca)
    await ruhe(handy, pc, anna); i = await anna.senden(cd, 'weg damit'); await ruhe(anna, handy, pc); await anna.ev("async i=>{const m=await DB.get('msgs',i),ch=S.chats.get(m.chat);await anAlle(ch,{t:'del',id:i},null,m);await wipeMsg(m,true)}", i); await ruhe(anna, handy, pc); n = [await d.ev(zahl, ca) for d in (handy, pc)]; ok('gelöscht, bevor sie jemand las: zählt nicht mehr', n == [0, 0], n)
    await pc.auf(); await pc.bereit(); await ruhe(pc)
    for d in (handy, pc): await d.ev(FRIER)
    await anna.senden(cd, 'danach'); await anna.holen(); await handy.ev("async c=>{await openChat(c);await sleep(300);closeChat();await kickOut()}", ca); await asyncio.sleep(.3); await hol(pc); await hol(handy); n = [await pc.ev(zahl, ca), await handy.ev(zahl, ca)]; ok('die nächste zählt auf beiden', n == [1, 1], n); await br_ende(handy, pc, anna); srv.zu()

async def entwurf(br):
    """Senden getippt und die App geht im selben Augenblick zu: Der Text steht beim nächsten Öffnen wieder im Feld"""
    print('Entwurf'); srv = Server(); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k); handy, anna = g('u1', 'David Muster', 'Handy', 'pw-david'), g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna')
    for d in (handy, anna): await (await d.auf()).bereit()
    await abgleich(handy, anna); await ruhe(handy, anna); ca = 'c:' + await anna.box(); tippen = "t=>{const x=document.querySelector('#txt');x.value=t;x.oninput()}"; feld = "()=>document.querySelector('#txt').value"
    await handy.ev('c=>openChat(c)', ca); await handy.ev(tippen, 'Bin um drei bei dir'); await asyncio.sleep(1.3)
    await handy.ev("()=>{const p=DB.put;DB.put=function(s){return s==='msgs'?new Promise(()=>{}):p.apply(DB,arguments)}}")   # die Nachricht kommt nicht mehr bis in den Speicher
    await handy.ev("()=>document.querySelector('#btnSend').click()"); await asyncio.sleep(.4); await handy.zu(); await handy.auf(); await handy.bereit(); await handy.ev('c=>openChat(c)', ca); await asyncio.sleep(.3)
    ok('der Text ist wieder da', await handy.ev(feld) == 'Bin um drei bei dir' and not await handy.texte(ca), [await handy.ev(feld), await handy.texte(ca)])
    await handy.ev("()=>document.querySelector('#btnSend').click()"); await asyncio.sleep(1.2); await ruhe(handy, anna); x = [await handy.ev(feld), await handy.texte(ca), await anna.texte('c:' + await handy.box()), await handy.ev("c=>S.chats.get(c).entwurf||''", ca)]
    ok('normal gesendet: Feld leer, Entwurf weg, Nachricht bei Anna', x == ['', ['>Bin um drei bei dir'], ['<Bin um drei bei dir'], ''], x)
    await handy.ev(tippen, 'noch etwas'); await asyncio.sleep(1.2); await handy.ev('()=>closeChat()'); await handy.zu(); await handy.auf(); await handy.bereit(); n = await handy.ev("c=>S.chats.get(c).entwurf||''", ca); ok('angefangener Text bleibt als Entwurf', n == 'noch etwas', n); await br_ende(handy, anna); srv.zu()

def dateien_da(srv):
    import glob; return glob.glob(os.path.join(srv.ordner, '**', 'dateien', '*.bin'), recursive=True)
async def zaehlen(br):
    """Der Server zählt Personen, nicht Geräte: Eine Datei bleibt, bis jede Person sie hat"""
    print('Dateien zählen'); srv = Server(); g = Geraet(br, srv, 'u1', 'David Muster', 'Handy', 'pw-david', fehler=KONSOLE); await (await g.auf()).bereit(); P, Q = '0123456789abcdef', '1111111111111111'
    lege = "async([dl,e])=>{const f={b:rid(18),k:b64u.enc(rnd(32)),s:5000,sv:S.me.server};await upload(new Blob([new Uint8Array(5000)]),f,dl,null,null,e);return f.b}"
    async def habe(b, q=''): await g.ev("async([b,q])=>api('bdone',{method:'POST',q:'&id='+b+q})", [b, q])
    alter = lambda b: next((round((time.time() - os.path.getmtime(f)) / 86400) for f in dateien_da(srv) if b in f), None)
    b = await g.ev(lege, [2, '']); await habe(b, f'&p={P}&g=gAAAAAAAAAA&n=1'); await habe(b, f'&p={P}&g=gBBBBBBBBBB&n=1'); await habe(b, f'&p={P}&g=gCCCCCCCCCC&n=2'); ok('dieselbe Person zählt nur einmal', await blob_da(srv, b)); await habe(b, f'&p={Q}&g=gDDDDDDDDDD&n=1'); ok('nach der zweiten Person ist sie weg', not await blob_da(srv, b))
    b = await g.ev(lege, [1, '']); await habe(b, f'&p={P}&g=gAAAAAAAAAA&n=2'); await habe(b, f'&p={P}&g=gAAAAAAAAAA&n=2'); ok('wartet auf das zweite Gerät, aber nur noch zwei Wochen', await blob_da(srv, b) and alter(b) == 126, alter(b)); await habe(b, f'&p={P}&g=gBBBBBBBBBB&n=2'); ok('beide Geräte haben sie', not await blob_da(srv, b))
    b = await g.ev(lege, [3, Q]); await habe(b); ok('eine Person fehlt noch: volle Frist', alter(b) == 0, alter(b)); await habe(b, f'&p={P}&g=gAAAAAAAAAA&n=2'); ok('nur noch weitere Geräte fehlen: kurze Frist', alter(b) == 126, alter(b)); await habe(b, f'&p={P}&g=gBBBBBBBBBB&n=2'); ok('das eigene Gerät fehlt noch', await blob_da(srv, b)); await habe(b, f'&p={Q}&g=gEEEEEEEEEE&n=1'); ok('alle haben sie', not await blob_da(srv, b))
    b = await g.ev(lege, [2, '']); await habe(b); ok('ältere App: ein Gerät, eine Person', await blob_da(srv, b) and alter(b) == 0); await habe(b); ok('und danach weg', not await blob_da(srv, b))
    legen = "async t=>{const p=te.encode(t.padEnd(40,'.'));for(let i=0;i<2;i++)await api('put',{method:'POST',h:{'X-Box':S.me.box,'X-Write':S.me.wk},body:p})}"   # dasselbe Paket zweimal: Die erste Antwort kam nicht an
    await g.ev(FRIER); await g.ev(legen, 'eins'); await g.ev(legen, 'zwei'); n = await post_da(srv); ok('zweimal dasselbe Paket liegt nur einmal da', n == 2, n)
    j = "async n=>{const j=await api('poll',{q:'&nach='+n,h:own()});return j.m.map(x=>x.s)}"; s = await g.ev(j, 0); await g.ev(legen, 'drei'); x = await g.ev(j, s[-1]); ok('was schon geholt ist, räumt der Server auch ohne Löschmeldung auf', len(x) == 1 and await post_da(srv) == 1, [s, x, await post_da(srv)])
    await g.ev(j, 9999); ok('eine zu hohe Zahl löscht nichts', await post_da(srv) == 1); await br_ende(g); srv.zu()

async def firma(br):
    """Eine andere Firma hat noch die ältere sync.php. Dort zählt jedes Gerät einzeln: David holt das Foto auf zwei Geräten, Ben bekommt es trotzdem"""
    if not ALTPHP: return print('(ohne ältere sync.php ausgelassen)')
    print('andere Firma mit älterer sync.php'); srv, dort = Server(), Server(ALTPHP); handy, pc, anna, ca, cd = await paar(br, srv); vera, ben = Geraet(br, dort, 'v1', 'Vera Fremd', 'Veras Handy', 'pw-vera', team='t2', fehler=KONSOLE), Geraet(br, dort, 'v2', 'Ben Fremd', 'Bens Handy', 'pw-ben', team='t2', fehler=KONSOLE)
    for d in (vera, ben): await (await d.auf()).bereit()
    await abgleich(vera, ben); await ruhe(vera, ben); d = await handy.box(); link = await handy.ev('()=>inviteUrl()'); await vera.ev("async u=>{await acceptInvite(parseInvite(u),false);closeChat()}", link); await ruhe(vera, handy, pc, n=4)
    ok('Vera und David kennen sich, auf beiden Geräten', all(['Vera Fremd' in [c['t'] for c in await x.chats()] for x in (handy, pc)]), [await handy.chats(), await pc.chats()])
    gid = await vera.ev("async l=>{await createGroup('Zwei Firmen',l);const i=S.cur;closeChat();return i}", [d, await ben.box()]); await ruhe(vera, handy, pc, ben, n=4); await ben.zu()
    await vera.ev("async c=>{await sendFiles(S.chats.get(c),[new File([new Uint8Array(40000).fill(5)],'plan.bin',{type:'application/octet-stream'})])}", gid); await ruhe(vera, handy, pc, n=4)
    lade = "async c=>{for(const m of await DB.byChat(c))for(const f of m.f||[])await fetchFile(m,f);let n=0;for(const m of await DB.byChat(c))for(const f of m.f||[])if(await DB.da('files',f.b))n++;return n}"; x = [await handy.ev(lade, gid), await pc.ev(lade, gid)]; await asyncio.sleep(.8); ok('beide Geräte von David haben den Plan', x == [1, 1], x)
    await ben.auf(); await ben.bereit(); await ruhe(ben, vera, n=3); n = await ben.ev(lade, gid); await asyncio.sleep(.5); ok('Ben kommt später und bekommt ihn auch', n == 1, n); ok('danach löscht ihn der Server', not dateien_da(dort), dateien_da(dort)); await br_ende(handy, pc, anna, vera, ben); srv.zu(); dort.zu()

STAND = """async()=>{const o={};for(const ch of S.chats.values()){const ms=(await DB.byChat(ch.id)).filter(m=>!m.sys&&!(m.del&&m.from==='me'&&!m.st)).map(m=>[m.id,m.del?'gelöscht':m.x,m.from,m.from==='me'?m.st:m.seen?1:0,JSON.stringify(Object.entries(m.re||{}).sort())].join('~')).sort();o[ch.id]={t:chatTitle(ch),u:ch.unread||0,p:!!ch.pinned,m:ms,w:ch.type==='g'?mitglieder(ch).sort().join():'',l:!!ch.left}}return o}"""
FOTO = "async([z,n])=>{const l=[...S.chats.values()].filter(c=>!c.left);if(!l.length)return;const k=document.createElement('canvas');k.width=k.height=60;const x=k.getContext('2d');x.fillStyle='hsl('+Math.floor(z*360)+',80%,50%)';x.fillRect(0,0,60,60);const b=await new Promise(r=>k.toBlob(r,'image/jpeg'));await sendFiles(l[Math.floor(z*l.length)],[new File([b],n+'.jpg',{type:'image/jpeg'})])}"
FEHLT = "async()=>{const r=[];for(const m of await DB.all('msgs'))if(!m.del&&!m.sys)for(const f of m.f||[])if(!await DB.da('files',f.b))r.push([m.from==='me'?'eigenes':'fremdes',f.n,f.b.slice(0,6),f.err||'']);return r}"
FOTOS = "async()=>(await DB.all('msgs')).filter(m=>!m.del&&!m.sys).flatMap(m=>(m.f||[]).map(f=>f.b))"
async def alles_geladen(leute):
    """Unterbrochene Fotos laden von selber weiter. Der Test wartet nicht bis zum nächsten Versuch"""
    for g in leute: await g.ev("async()=>{await ladeListe(l=>l.map(x=>[x[0],x[1],x[2],0]))}")
    for g in leute: await g.ev('()=>{ladeAb=0}')
    await ruhe(*leute, n=1); return not any([await g.ev(FEHLT) for g in leute])
async def zufall(br):
    """Zwei Geräte von David, Anna und Ben: zufällige Handlungen, Geräte gehen zufällig aus und an. Am Schluss haben beide Geräte genau denselben Stand"""
    import random
    for saat in [int(x) for x in (os.environ.get('SAAT') or '1,2,3').split(',')]:
        r = random.Random(saat); print('Zufall, Saat', saat); srv = Server(); handy, pc, anna, ca, cd = await paar(br, srv); ben = Geraet(br, srv, 'u3', 'Ben Muster', 'Bens Handy', 'pw-ben', fehler=KONSOLE); await (await ben.auf()).bereit(); await abgleich(handy, pc, anna, ben); await ruhe(handy, pc, anna, ben); leute = [handy, pc, anna, ben]; an = set(leute); n = 0
        a, b, d = await anna.box(), await ben.box(), await handy.box()
        for g in leute: await g.stoeren(STOERUNG)
        for schritt in range(int(os.environ.get('SCHRITTE') or 90)):
            g = r.choice(leute); w = r.random()
            if g not in an:
                if w < .5: await g.auf(); await g.bereit(); an.add(g)
                continue
            if w < .06 and len(an) > 2:
                if w < .04: n += 1; await g.ev("([z,t,i])=>{setTimeout(()=>{const l=[...S.chats.values()].filter(c=>!c.left);if(l.length)sendText(l[Math.floor(z*l.length)],t)},i)}", [r.random(), f'{g.label} {n} im Zugehen', r.randrange(30)]); await asyncio.sleep(r.random() * .06)   # die App geht zu, während sie sendet
                await g.zu(); an.discard(g); continue
            if w < .45: n += 1; await g.ev("async([z,t])=>{const l=[...S.chats.values()].filter(c=>!c.left);if(l.length)await sendText(l[Math.floor(z*l.length)],t)}", [r.random(), f'{g.label} {n}'])
            elif w < .60: await g.ev("async z=>{const l=[...S.chats.values()].filter(c=>c.unread);if(l.length){await openChat(l[Math.floor(z*l.length)].id);await sleep(40);await flushReceipts();closeChat()}}", r.random())
            elif w < .66: await g.ev("async z=>{const l=(await DB.all('msgs')).filter(m=>m.from==='me'&&!m.sys&&!m.del);if(!l.length)return;const m=l[Math.floor(z*l.length)],ch=S.chats.get(m.chat),o={t:'del',id:m.id};if(ch.type==='g')o.g=ch.id.slice(2);if(await niemandHat(m.id))return;await anMich({k:'del',id:m.id});await anAlle(ch,o,null,m);await wipeMsg(m,true);await vorschauNeu(m.chat)}", r.random())
            elif w < .74: await g.ev("async([z,e])=>{const l=(await DB.all('msgs')).filter(m=>!m.sys&&!m.del);if(!l.length)return;const m=l[Math.floor(z*l.length)],ch=S.chats.get(m.chat);if(ch.left)return;const n=await aendern(m.id,x=>{if(x.del)return false;if(e)x.re.me=e;else delete x.re.me;stempel(x,'reAm')});if(!n)return;const o={t:'re',id:m.id,e};if(ch.type==='g')o.g=ch.id.slice(2);await anMich({k:'re',id:m.id,e,am:n.reAm});await anAlle(ch,o,null,m)}", [r.random(), r.choice(['👍', '✅', '👀', ''])])
            elif w < .78: n += 1; k = {handy: [a, b], pc: [a, b], anna: [d, b], ben: [d, a]}[g]; await g.ev("async([l,n])=>{await createGroup(n,l);closeChat()}", [r.sample(k, r.choice([1, 2])), f'Gruppe {n}'])
            elif w < .81: n += 1; await g.ev("async([z,n])=>{const l=[...S.chats.values()].filter(c=>c.type==='g'&&istIch(c.admin)&&!c.left);if(!l.length)return;const ch=l[Math.floor(z*l.length)];ch.name=n;await saveChat(ch);await meldeGruppe(ch);await anAlle(ch,groupWire(ch))}", [r.random(), f'Umbenannt {n}'])
            elif w < .84: await g.ev("async z=>{const l=[...S.chats.values()];const ch=l[Math.floor(z*l.length)];ch.pinned=!ch.pinned;const am=stempel(ch,'pinAm');await saveChat(ch);await anMich({k:'cm',c:ch.id,p:ch.pinned?1:0,am})}", r.random())
            elif w < .90: n += 1; await g.ev(FOTO, [r.random(), f'{g.label}-{n}'])
            else: await g.holen()
        for g in leute:
            if g not in an: await g.auf(); await g.bereit()
        for g in leute: await g.stoeren(0)
        await ruhe(*leute, n=4)
        for g in (handy, pc): await g.auf(); await g.bereit()   # neu gestartet: Was gilt, steht im Speicher
        await ruhe(*leute, n=3); await asyncio.sleep(.3); x, y = await handy.ev(STAND), await pc.ev(STAND); u = [(k, x.get(k), y.get(k)) for k in sorted(set(x) | set(y)) if x.get(k) != y.get(k)]
        def zeig(u):
            k, p, q = u[0]
            if not p or not q: return [k, bool(p), bool(q)]
            return {f: ([z for z in p[f] if z not in q[f]][:4], [z for z in q[f] if z not in p[f]][:4]) if f == 'm' else (p[f], q[f]) for f in p if p[f] != q[f]}
        ok(f'gleicher Stand auf beiden Geräten ({sum(len(c["m"]) for c in x.values())} Nachrichten, {len(x)} Chats)', not u, [len(u), zeig(u)] if u else ''); STOERUNG or ok('Server leer', await post_da(srv) == 0, [await post_da(srv), postfaecher(srv), [(g.label, await g.ev('()=>[S.me.box,S.me.lastSeq,S.voll,S.ruht,polling]'), g.log[-6:]) for g in leute]])
        haengt = {g.label: await g.ev("async()=>(await DB.all('msgs')).filter(m=>m.from==='me'&&!m.sys&&!m.del&&(m.up||(m.n&&m.st===0))).map(m=>[m.x,m.st,m.pend,!!m.up,(m.f||[]).length])") for g in leute}; ok('keine Nachricht bleibt auf «wartet» stehen', not any(haengt.values()), haengt)
        # Anna und Ben haben, was David gesendet hat
        await bis(lambda: alles_geladen(leute), 20); f = {g.label: await g.ev(FEHLT) for g in leute}; ok('jedes Foto ist auf jedem Gerät', not any(f.values()), f); da = {b for g in leute for b in await g.ev(FOTOS)}
        for i in range(3): await asyncio.sleep(.4); await alles_geladen(leute)
        if not STOERUNG: rest = [os.path.basename(x)[:-4] for x in dateien_da(srv)]; ok(f'{len(da)} Fotos, keines mehr auf dem Server', not [b for b in rest if b in da], [b for b in rest if b in da])
        z = await anna.ev(STAND); f = [m for m in z.get('c:' + d, {}).get('m', [])]; h = x.get('c:' + a, {}).get('m', []); ok('Anna hat denselben Chat wie David', sorted(m.split('~')[0] for m in f) == sorted(m.split('~')[0] for m in h), [len(f), len(h)]); await br_ende(*leute); srv.zu()

async def abbruch(br):
    """Das Gerät stürzt an der dümmsten Stelle ab: gleich nach dem Übernehmen, vor der Antwort. Und: Der Wunsch geht verloren"""
    print('Abbruch mitten im Verbinden'); srv = Server()
    async def vorher(handy, anna, ca, cd): await handy.senden(ca, 'eins'); await anna.senden(cd, 'zwei'); await ruhe(handy, anna)
    handy, pc, anna, ca, cd = await paar(br, srv, vorher=vorher, nur=True)
    await pc.ev("()=>{const a=uebernehmen;uebernehmen=async(...x)=>{const r=await a(...x);S.ruht=true;throw new Error('Absturz (Test)');return r}}"); await abgleich(handy, pc, anna); await ruhe(handy, pc, n=3); await asyncio.sleep(.5)
    ok('abgestürzt: noch kein Verlauf', await pc.box() == await handy.box() and await pc.texte(ca) == [], [await pc.box(), await pc.texte(ca)]); await pc.auf(); await pc.bereit(); await ruhe(pc, handy, anna, n=5); ok('nach dem Neustart fertig verbunden', await pc.texte(ca) == ['>eins', '<zwei'] and await ist(handy, "()=>mehrere()"), await pc.texte(ca)); await br_ende(handy, pc, anna); srv.zu()
    # Bündel verloren: Das Gerät wartet, der nächste Start fragt nochmals
    srv = Server(); handy, pc, anna, ca, cd = await paar(br, srv, vorher=vorher, nur=True); await pc.ev("()=>{onBund=async()=>{}}"); await abgleich(handy, pc, anna); await ruhe(handy, pc, n=3); ok('Bündel verloren: wartet weiter', await pc.box() != await handy.box() and 'Öffne die App' in await pc.kasten(), await pc.kasten())
    # Beim Start kennt die App das Passwort erst nach einigen Sekunden: Der Wunsch mit gültigem Nachweis darf dabei nicht verloren gehen
    await pc.pg.wait_for_function("()=>Object.values(REC).some(r=>r.k==='g'&&r.g.st==='will')"); vor = await pc.pg.evaluate("()=>Object.values(REC).find(r=>r.k==='g'&&r.g.st==='will').g"); await pc.ctx.add_init_script("window.SPAET=true"); await pc.auf(); await pc.bereit2(); await asyncio.sleep(1); n = await pc.pg.evaluate("()=>Object.values(REC).find(r=>r.k==='g'&&r.g.st==='will').g"); ok('ohne Passwort bleibt der alte Wunsch stehen', n == vor and n['mac'], [vor, n]); await pc.pg.evaluate("()=>{window.SPAET=false}"); await pc.ev('()=>geraetZeigen()'); await asyncio.sleep(.6); n = await pc.pg.evaluate("()=>Object.values(REC).find(r=>r.k==='g'&&r.g.st==='will').g"); ok('sobald es da ist, meldet er sich neu', n['am'] > vor['am'] and n['mac'] != vor['mac'], [vor, n]); await abgleich(handy, pc, anna); await ruhe(handy, pc, anna, n=5); ok('nächster Start: verbunden', await pc.box() == await handy.box() and await pc.texte(ca) == ['>eins', '<zwei'], [await pc.kasten(), await pc.texte(ca)]); await br_ende(handy, pc, anna); srv.zu()

async def voll(br):
    """Der Computer ist lange aus, das Postfach wird voll: Es wartet nicht länger auf ihn. Er holt sich danach alles beim Handy"""
    print('Postfach voll'); srv = Server(); handy, pc, anna, ca, cd = await paar(br, srv); srv.neu(ersetze=[('$MAX_POSTFACH_MB = 300;', '$MAX_POSTFACH_MB = 0.35;')]); await asyncio.sleep(2.6); await ruhe(handy, pc, anna); await pc.zu()
    for i in range(12): await anna.ev("async([c,i])=>{await sendText(S.chats.get(c),'Nr '+i+' '+'x'.repeat(48000))}", [cd, i]); await ruhe(anna, handy, n=1)
    await ruhe(anna, handy); x = await handy.texte(ca); g = [v for v in postfaecher(srv).values() if 'g' in v[1]][0]; ok('alle zwölf sind auf dem Handy, das Postfach blieb offen', len(x) == 12 and any(w.get('v') for w in g[1]['g'].values()), [len(x), g])
    await pc.auf(); await pc.bereit(); await bis(lambda: so_viele(pc, handy, ca, 12)); y = await pc.texte(ca); ok('Computer hat danach alle zwölf', x == y, [len(y), [z[:7] for z in y]]); await ruhe(anna, handy, pc); g = [v for v in postfaecher(srv).values() if 'g' in v[1]][0]; ok('Merker ist wieder weg, nichts bleibt liegen', not any(w.get('v') for w in g[1]['g'].values()) and g[0] == 0, g)
    # Eine Nachricht wird für alle gelöscht, während der Computer weg ist und sein Paket verfällt; dazu ändert Anna eine Gruppe
    # 70 Tage nicht mehr da: der Server wartet nicht auf ihn, danach ist trotzdem alles da
    weg = await anna.senden(cd, 'wird gelöscht'); gid = await anna.ev("async b=>{await createGroup('Küche',[b]);const i=S.cur;closeChat();return i}", await handy.box()); await ruhe(anna, handy, pc); await pc.zu(); import glob, json
    f = [q for q in glob.glob(srv.ordner + '/**/boxen/*/meta.json', recursive=True) if '"g"' in open(q).read()][0]; pd = [k for k in json.load(open(f))['g'] if k != await handy.ev('()=>S.me.dev')][0]; m = json.load(open(f)); m['g'][pd]['z'] -= 70 * 86400; open(f, 'w').write(json.dumps(m))
    await anna.ev("async([i,c])=>{const m=await DB.get('msgs',i);const o={t:'del',id:i};await wipeMsg(m,true);anAlle(S.chats.get(c),o,null,m)}", [weg, cd]); await anna.ev("async i=>{const ch=S.chats.get(i);ch.name='Küche neu';await saveChat(ch);await anAlle(ch,groupWire(ch))}", gid)
    await anna.senden(cd, 'nach langer Zeit'); await ruhe(anna, handy, n=4); ok('der Server hält nichts zurück', await post_da(srv) == 0, postfaecher(srv)); await pc.auf(); await pc.bereit(); await ruhe(pc, handy, n=5); ok('Computer kommt zurück und hat alles', (await pc.texte(ca))[-1] == '<nach langer Zeit' and len(await pc.texte(ca)) == 13, [z[:20] for z in await pc.texte(ca)])
    n = [c['t'] for c in await pc.chats()]; ok('Gelöschtes ist auch dort weg, die Gruppe hat ihren neuen Namen', all('wird gelöscht' not in z for z in await pc.texte(ca)) and 'Küche neu' in n, n)
    await br_ende(handy, pc, anna); srv.zu()

async def gross(br):
    """Grosser Verlauf: 6000 Nachrichten in 60 Chats"""
    print('grosser Verlauf'); srv = Server()
    async def vorher(handy, anna, ca, cd):
        await handy.ev("""async()=>{const t0=Date.now()-6000*60000,w='Lorem ipsum Baustelle Küche Lampe Rechnung Termin morgen '.split(' ');for(let k=0;k<60;k++){const id='g:'+rid(12);await ensureChat(id,{type:'g',name:'Gruppe '+k,admin:S.me.box,members:[S.me.box]})}
          const g=[...S.chats.values()].filter(c=>c.type==='g');await new Promise(async(r,j)=>{const alle=[];for(let i=0;i<6000;i++){const ch=g[i%60];alle.push({id:rid(12),chat:ch.id,ts:t0+i*60000,from:'me',x:'Nr '+i+' '+w.slice(i%5).join(' '),r:null,f:null,v:null,re:{},st:1,pend:0,n:0,dl:[],rd:[],exp:0,seen:1})}for(const m of alle)await DB.put('msgs',m);r()});for(const c of g){const l=await DB.byChat(c.id);await touchChat(c,l[l.length-1])}}""")
    t = time.time(); handy, pc, anna, ca, cd = await paar(br, srv, vorher=vorher); z = "async()=>(await DB.keys('msgs')).length"; print('   vorbereitet nach', round(time.time() - t)); t = time.time()
    await bis(lambda: gleichviel(pc, z, 6000), 90); n = await pc.ev(z); ok('alle 6000 Nachrichten sind da', n >= 6000, n); print('   übertragen in', round(time.time() - t), 's'); l = await pc.chats(); ok('60 Gruppen', len(l) == 61, len(l)); await br_ende(handy, pc, anna); srv.zu()
async def so_viele(d, anderes, c, n): await ruhe(d, anderes, n=1); return len(await d.texte(c)) >= n
async def gleichviel(d, js, n): await d.holen(); return (await d.ev(js)) >= n

async def allein(br):
    """Das neue Gerät wartet auf das alte, dort wird aber alles gelöscht: Es beginnt von selbst neu, statt ewig zu warten"""
    print('das andere Gerät meldet sich ab'); srv = Server()
    async def vorher(handy, anna, ca, cd): await handy.senden(ca, 'eins'); await ruhe(handy, anna)
    handy, pc, anna, ca, cd = await paar(br, srv, vorher=vorher, nur=True); await handy.ev('()=>settings()'); await handy.fr.click('[data-a=wipe]'); await handy.fr.click('.sheet [data-ok]'); await asyncio.sleep(1.5); await abgleich(handy, pc, anna); await bis(lambda: ist(pc, '()=>!S.me.neu')); await asyncio.sleep(.6); await abgleich(pc, anna); await ruhe(pc, anna, n=4)
    n = await pc.box(); ok('Computer beginnt von selbst', await pc.kasten() == '' and [c['t'] for c in await pc.chats()] == ['Anna Beispiel'], [await pc.kasten(), await pc.chats()]); ok('Anna sieht David einmal', [c['t'] for c in await anna.chats()] == ['David Muster'] and await anna.texte('c:' + n) == ['<eins'], [await anna.chats()]); await anna.senden('c:' + n, 'hallo'); await ruhe(anna, pc); ok('schreiben geht', await pc.texte(ca) == ['<hallo'], await pc.texte(ca)); await br_ende(handy, pc, anna); srv.zu()

async def sicherung(br):
    """Briefanger-Sicherung einspielen: auf demselben Gerät, und nach einem verlorenen Handy"""
    print('Sicherung'); srv = Server(); handy, pc, anna, ca, cd = await paar(br, srv); d = await handy.box()
    await handy.senden(ca, 'eins'); await anna.senden(cd, 'zwei'); await ruhe(handy, anna, pc); s = await handy.sichern(); await handy.senden(ca, 'nach der Sicherung'); await anna.senden(cd, 'auch danach'); await ruhe(handy, anna, pc); alt = await handy.ev('()=>S.me.dev')
    await handy.zurueck(s); n = await handy.texte(ca); ok('eingespielt: Stand der Sicherung', n[:2] == ['>eins', '<zwei'] and await handy.box() == d, n); await abgleich(handy, pc, anna); await ruhe(handy, pc, anna, n=6)
    x, y = await handy.texte(ca), await pc.texte(ca); ok('Neueres kommt vom Computer dazu', x == y == ['>eins', '<zwei', '>nach der Sicherung', '<auch danach'], [x, y])
    g1, g2 = await handy.ev('()=>Object.keys(S.me.ger).sort()'), await pc.ev('()=>Object.keys(S.me.ger).sort()'); ok('Geräteliste stimmt auf beiden, das Handy hat eine neue Nummer', g1 == g2 and len(g1) == 2 and alt not in g1, [alt, g1, g2, await pc.ev('()=>S.me.fort'), await handy.ev('()=>S.me.fort'), [x for x in handy.log + pc.log if 'riefanger' in x][:9]])
    await anna.senden(cd, 'weiter geht es'); await pc.senden(ca, 'ja'); await ruhe(anna, handy, pc); x, y = await handy.texte(ca), await pc.texte(ca); ok('danach normal', x == y and x[-2:] == ['<weiter geht es', '>ja'], [x, y]); await ruhe(anna, handy, pc); ok('Server leer', await post_da(srv) == 0, [await post_da(srv), postfaecher(srv)])
    ok('Anna sieht David einmal', [c['t'] for c in await anna.chats()] == ['David Muster'], await anna.chats()); await br_ende(handy, pc, anna); srv.zu()
    # Handy verloren, neues Handy ohne das alte begonnen, danach doch noch die Sicherung gefunden
    srv = Server(); g = lambda *a, **k: Geraet(br, srv, *a, fehler=KONSOLE, **k); handy, anna, nh = g('u1', 'David Muster', 'Handy', 'pw-david'), g('u2', 'Anna Beispiel', 'Annas Handy', 'pw-anna'), g('u1', 'David Muster', 'Neues Handy', 'pw-david')
    await (await handy.auf()).bereit(); await (await anna.auf()).bereit(); await abgleich(handy, anna); await ruhe(handy, anna); ca, cd = 'c:' + await anna.box(), 'c:' + await handy.box(); await handy.senden(ca, 'alt 1'); await anna.senden(cd, 'alt 2'); await ruhe(handy, anna); s = await handy.sichern(); h = await handy.box(); await abgleich(handy, anna); recs = await handy.pg.evaluate('()=>REC'); await handy.zu()
    await vorladen(nh, recs); await nh.auf(); await nh.fr.wait_for_selector('.onb [data-a=neu]'); await nh.fr.click('.onb [data-a=neu]'); await nh.fr.click('.sheet [data-ok]'); await nh.bereit(); await asyncio.sleep(.8); await abgleich(nh, anna); await ruhe(nh, anna, n=4); n = await nh.box()
    ok('ohne altes Gerät begonnen: Anna sieht David einmal', n != h and [c['t'] for c in await anna.chats()] == ['David Muster'] and await anna.texte('c:' + n) == ['<alt 1', '>alt 2'], [await anna.chats(), await anna.texte('c:' + n)])
    await anna.senden('c:' + n, 'neu 1'); await ruhe(anna, nh); await nh.zurueck(s); await abgleich(nh, anna); await ruhe(nh, anna, n=5); await abgleich(nh, anna); await ruhe(nh, anna, n=3)
    ok('Sicherung eingespielt: altes Postfach gilt, das neue bleibt dazu', await nh.box() == h and await nh.ev('()=>S.me.alias.map(k=>k.box)') == [n], [await nh.box(), h, n]); ok('kein Kasten offen', await nh.kasten() == '', await nh.kasten())
    l = await anna.chats(); ok('Anna sieht David weiter einmal, mit allem', [c['t'] for c in l] == ['David Muster'] and await anna.texte('c:' + h) == ['<alt 1', '>alt 2', '>neu 1'], [l, await anna.texte('c:' + h)])
    await anna.senden('c:' + h, 'neu 2'); await nh.senden(ca, 'neu 3'); await ruhe(anna, nh, n=4); x, y = await nh.texte(ca), await anna.texte('c:' + h); ok('schreiben geht in beide Richtungen', x[-2:] == ['<neu 2', '>neu 3'] and y[-2:] == ['>neu 2', '<neu 3'], [x, y]); await br_ende(handy, nh, anna); srv.zu()

async def verloren(br):
    """Das alte Handy ist kaputt. Auf dem neuen Gerät geht es ohne die alten Nachrichten weiter, die Kollegen sehen die Person einmal"""
    print('altes Gerät verloren'); srv = Server()
    async def vorher(handy, anna, ca, cd): await handy.senden(ca, 'vom alten Handy'); await anna.senden(cd, 'gut'); await ruhe(handy, anna)
    handy, pc, anna, ca, cd = await paar(br, srv, vorher=vorher, nur=True); await handy.zu(); await abgleich(pc, anna); await ruhe(pc, anna); k = await pc.kasten(); ok('wartet', 'gibt es nicht mehr' in k, k)
    await pc.fr.click('#gerBox [data-g=ohne]'); await asyncio.sleep(.4); await pc.fr.click('.sheet .btn.danger, .sheet [data-ok]'); await asyncio.sleep(1); await abgleich(pc, anna); await ruhe(pc, anna, n=4); ok('Kasten weg', await pc.kasten() == '', await pc.kasten()); n = await pc.box()
    ok('Anna sieht David einmal, mit dem alten Verlauf', [c['t'] for c in await anna.chats()] == ['David Muster'] and await anna.texte('c:' + n) == ['<vom alten Handy', '>gut'], [await anna.chats(), await anna.texte('c:' + n)])
    await anna.senden('c:' + n, 'hörst du mich?'); await ruhe(anna, pc); ok('schreiben geht', await pc.texte(ca) == ['<hörst du mich?'], await pc.texte(ca)); await br_ende(handy, pc, anna); srv.zu()

async def quitt(d, name):
    """Das Gerät, das die Nachrichten weitergegeben hat, meldet es deutlich"""
    k = await d.kasten(); ok('Hinweis «Neu verbunden»', 'Neu verbunden: ' + name in k, k); await d.fr.click('#gerBox [data-g=gut]'); await asyncio.sleep(.2)
async def alias_holen(*ds):
    for d in ds: await d.ev("()=>{S.aliasAm=0}"); await d.holen()

async def ist(d, js): return bool(await d.ev(js))
async def gemeldet(d):
    """Das Gerät hat sich für den Abgleich der App eingetragen"""
    await d.pg.wait_for_function("d=>!!REC['g_'+uid+'_'+d]", arg=await d.ev('()=>S.me.dev'))
async def vorladen(d, recs):
    """Datensätze, die der Abgleich der App schon gebracht hat"""
    import json
    d.ctx = await kontext(d.br, d.breite); s = json.dumps(json.dumps(recs)); await d.ctx.add_init_script("if(location.pathname.endsWith('eltern.html')&&!localStorage.rec)localStorage.rec=" + s)
async def br_ende(*ds):
    for d in ds:
        if getattr(d, 'ctx', None): await d.ctx.close()

TEILE = dict(neu=neu, doppelt=doppelt, dateien=dateien, dateien2=dateien2, fremd=fremd, alter_server=alter_server, weg=weg, sicherung=sicherung, verloren=verloren, voll=voll, gross=gross, drei=drei, reihe=reihe, luecke=luecke, zaehlen=zaehlen, firma=firma, lesen=lesen, entwurf=entwurf, abbruch=abbruch, allein=allein, zufall=zufall)
async def main():
    wahl = [a for a in sys.argv[1:] if a in TEILE] or list(TEILE)
    async with async_playwright() as p:
        br = p if SAFARI else await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        for t in wahl:
            try: await TEILE[t](br)
            except Exception as e: import traceback; traceback.print_exc(); FEHL.append(f'{t}: {e}')
        if not SAFARI: await br.close()
    for x in dict.fromkeys(KONSOLE): print('  Konsole:', x)
    print(f'{GUT} gut, {len(FEHL)} schlecht'); sys.exit(1 if FEHL else 0)
if __name__ == '__main__': asyncio.run(main())
