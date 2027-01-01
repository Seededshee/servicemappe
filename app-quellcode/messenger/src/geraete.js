/* ====================== Mehrere Geräte einer Person ======================
   In David's APP meldet sich dieselbe Person oft auf Handy und Computer an. Bis 2.34 hatte jedes Gerät ein eigenes Postfach: Die anderen sahen die Person
   doppelt, und jede Nachricht kam nur auf einem Gerät an. Jetzt teilen sich die Geräte Postfach und Schlüssel:
   · S.me ist die gemeinsame Kennung, S.me.alias sind weitere Kennungen (das zweite Postfach von früher). Wer nur eine davon kennt, schreibt weiter dorthin.
   · S.me.dev kennzeichnet dieses Gerät, S.me.ger sind alle verbundenen. Der Server löscht ein Paket erst, wenn jedes Gerät es abgeholt hat (sync.php ab Version 10).
   · Was auf einem Gerät geschieht (gesendet, gelesen, gelöscht, Gruppen, Kontakte), erfahren die anderen über Pakete an das eigene Postfach.
     Sie sind mit dem eigenen Schlüsselpaar verschlüsselt; niemand sonst kann solche Pakete machen oder lesen.
   · Verbunden wird nur, wer das Passwort der Person kennt: Die App bestätigt den Wunsch mit einem Nachweis, der aus dem Passwort entsteht.
   Kontakte merken davon nichts, auch solche mit einer älteren Version. */
const PRIV = new WeakMap();
const kennungen = () => S.me ? [S.me, ...(S.me.alias || [])] : [];
const kennung = b => kennungen().find(k => k.box === b) || S.me;
const istIch = b => b === 'me' || kennungen().some(k => k.box === b);
const mehrere = () => !!(S.me && S.me.ger && Object.keys(S.me.ger).length > 1);
const verlinkbar = () => !!(EMB && EMB.onGeraet);
async function privVon(k) { if (k.priv) return k.priv; let p = PRIV.get(k); if (!p) { p = await crypto.subtle.importKey('jwk', k.jwk, EC, true, ['deriveBits']); PRIV.set(k, p); } return p; }
/* Zwei Postfächer derselben Kollegin von früher: Nachrichten beider gehören in denselben Chat */
const haupt = c => { for (let i = 0; i < 9 && c && c.fuer && S.contacts.has(c.fuer); i++) c = S.contacts.get(c.fuer); return c; };
const person = b => { const c = S.contacts.get(b); return c ? haupt(c).id : b; };
const dabei = (ch, c) => (ch.members || []).some(b => b === c.id || person(b) === c.id);
const mitglieder = ch => [...new Set((ch.members || []).map(b => istIch(b) ? S.me.box : person(b)))];
const ichIn = ch => ch.type === 'g' ? ch.ich || S.me.box : undefined;
/* an welche eigene Kennung diese Nachricht ging oder unter welcher sie gesendet wurde: Häkchen, Reaktion und Löschen gehen denselben Weg */
const anBox = (m, ch) => ch.type === 'g' ? ichIn(ch) : m.an || ch.frueh || S.me.box;

/* ---------- Schlüssel: für jeden Kontakt und jede eigene Kennung einer ---------- */
async function paareFuer(c) {
  S.byHint.set(c.hint, { c, key: c.key, b: S.me.box });
  for (const k of S.me.alias || []) { const p = await pairKeys(c.p, k); S.paar.set(k.box + '|' + c.id, p); S.byHint.set(p.hint, { c, key: p.key, b: k.box }); }
}
async function selbstPaar(k) {
  const n = k.box + '|' + k.box; let p = S.paar.get(n); if (!p) { p = await pairKeys(k.pub, k); S.paar.set(n, p); S.byHint.set(p.hint, { c: { id: k.box, eigen: true }, key: p.key, b: k.box }); }
  return p;
}
async function schluesselNeu() { S.byHint = new Map(); S.paar = new Map(); for (const c of S.contacts.values()) { const p = await pairKeys(c.p); c.key = p.key; c.hint = p.hint; await paareFuer(c); } for (const k of kennungen()) await selbstPaar(k); }
function hintsWeg(id) { for (const [h, x] of S.byHint) if (x.c.id === id) S.byHint.delete(h); for (const n of [...S.paar.keys()]) if (n.endsWith('|' + id)) S.paar.delete(n); }

/* ---------- Pakete an die eigenen Geräte ---------- */
/* Wird dasselbe auf zwei eigenen Geräten fast gleichzeitig geändert (eines war gerade ohne Netz), gilt auf beiden die spätere Änderung */
const stempel = (x, k) => x[k] = Math.max(Date.now(), (x[k] || 0) + 1);
const spaeter = (x, k, am) => { am = zahl(am); if (am < (x[k] || 0)) return false; if (am) x[k] = am; return true; };
async function anMich(o, b) {
  if (!mehrere() || S.ruht) return; const k = kennung(b), p = await selbstPaar(k);
  await DB.put('out', { id: rid(9), to: k.box, eigen: 1, pkt: await seal(p, Object.assign({ t: 'ich', d: S.me.dev }, o)), msg: null, at: marke() }); kickOut();
}
const eigenZiel = b => { const k = kennungen().find(x => x.box === b); return k ? { id: k.box, w: k.wk, s: k.server } : null; };
const kopie = m => { const o = { id: m.id, ts: m.ts, n: m.n || 0 }; for (const k of ['x', 'r', 'f', 'v', 'exp', 'chat', 'from', 'rcv', 'st', 'dl', 'rd', 're', 'reAm', 'seen', 'del']) if (m[k] !== undefined && m[k] !== null && m[k] !== '') o[k] = m[k]; if (o.f) o.f = o.f.map(ohneStand); if (o.v) o.v = ohneStand(o.v); const ch = S.chats.get(m.chat); if (ch && ch.type === 'c') o.an = anBox(m, ch); return o; };
const ohneStand = f => { const x = Object.assign({}, f); delete x.err; delete x.ok; return x; };
const gesendet = m => { const o = kopie(m); for (const k of ['chat', 'from', 'st', 'dl', 'rd', 're']) delete o[k]; if (m.re && m.re.me) o.re = { me: m.re.me }; if (o.f) o.f.forEach((f, i) => { if (i > 3) delete f.th; }); return o; };   /* ein Paket fasst 512 KB: Vorschaubilder nur für die ersten vier Fotos, wie bei den anderen */
const meldeGesendet = m => anMich({ k: 'm', c: m.chat, m: gesendet(m) });
/* Was von einem eigenen Gerät kommt, wird trotzdem in Form gebracht wie alles andere */
function reinEigen(x, chat) {
  if (!x || !istId(x.id) || !(x.from === undefined || x.from === 'me' || istId(x.from))) return null; const ids = l => (Array.isArray(l) ? l : []).filter(istId).slice(0, 256);
  const m = { id: x.id, chat, ts: zahl(x.ts) || Date.now(), from: x.from || 'me', x: reinText(x.x, 65000), r: null, f: null, v: null, re: {}, exp: zahl(x.exp) };
  if (istId(x.an)) m.an = x.an; if (zahl(x.reAm)) m.reAm = zahl(x.reAm); if (zahl(x.rcv)) m.rcv = zahl(x.rcv); if (x.seen) m.seen = 1; if (x.del) return Object.assign(m, { del: true, x: '', st: 1, pend: 0, n: 0, dl: [], rd: [] });
  if (x.r && typeof x.r === 'object') m.r = { id: istId(x.r.id) ? x.r.id : '', x: reinText(x.r.x, 200), a: istId(x.r.a) || x.r.a === 'me' ? x.r.a : '' };
  const datei = f => { const d = f && reinDatei(f, { s: f.sv }); if (d && f.z) d.z = 1; return d; };   /* z: beim Hochladen sind die eigenen anderen Geräte mitgezählt */
  if (Array.isArray(x.f)) { m.f = x.f.slice(0, 30).map(datei).filter(Boolean).map(f => Object.assign(f, { n: f.n || T('Datei') })); if (!m.f.length) m.f = null; }
  if (x.v && typeof x.v === 'object') { m.v = datei(x.v); if (m.v) m.v.w = (Array.isArray(x.v.w) ? x.v.w : []).slice(0, 40).map(y => zahl(y, 31)); }
  for (const [w, e] of Object.entries(x.re && typeof x.re === 'object' ? x.re : {}).slice(0, 256)) if (w === 'me' || istId(w)) m.re[w] = reinText(e, 8);
  if (m.from === 'me') Object.assign(m, { st: Math.max(1, zahl(x.st, 3)), pend: 0, n: zahl(x.n, 500), dl: ids(x.dl), rd: ids(x.rd) });
  return m.x || m.f || m.v ? m : null;
}
async function eigenerChat(id) { return S.chats.get(id) || (typeof id === 'string' && id[0] === 'c' && (S.contacts.has(id.slice(2)) || istIch(id.slice(2))) ? await ensureChat(id) : null); }
async function eigenes(o) { if (!o || o.d === S.me.dev || !Object.prototype.hasOwnProperty.call(EIGEN, o.k)) return; return EIGEN[o.k](o); }
const EIGEN = {
  async m(o) {   /* auf einem anderen eigenen Gerät gesendet */
    const ch = await eigenerChat(o.c); if (!ch) return 'spaeter'; const m = reinEigen(o.m, ch.id), war = m && await DB.get('msgs', m.id); if (!m || war) return war && !war.del ? selberLaden(war) : undefined; m.from = 'me'; m.seen = 1;
    await DB.put('msgs', m); if (!ch.last || m.ts >= (ch.lastTs || 0)) await touchChat(ch, m); else if (S.cur === ch.id) renderMsgs(); await selberLaden(m);   /* kommt sie verspätet, bleibt in der Liste die neuere stehen */
  },
  async gel(o) {   /* dort gelesen */
    const dort = new Set();
    for (const id of (o.ids || []).filter(istId).slice(0, 500)) {
      const m = await aendern(id, x => { if (x.seen || x.from === 'me') return false; x.seen = 1; });
      const da = m || await DB.get('msgs', id); if (da) dort.add(da.chat); else { S.vorab.add(id); if (S.vorab.size > 2000) S.vorab.delete(S.vorab.values().next().value); }
    }
    await zaehleNach([...dort].map(c => S.chats.get(c)).filter(Boolean), true);   /* zählen statt abziehen: Vielleicht las man hier gerade denselben Chat, oder etwas davon ist gelöscht */
  },
  async del(o) { const m = istId(o.id) && await DB.get('msgs', o.id); if (m && m.from === 'me') { await wipeMsg(m, true); await vorschauNeu(m.chat); } },
  async weg(o) { const id = (o.ids || [])[0], m = istId(id) && await DB.get('msgs', id); if (m) { await wipeMsg(m, false); await vorschauNeu(m.chat); } },
  async leer(o) { if (S.chats.has(o.c)) await chatLeeren(o.c, zahl(o.bis) || Date.now()); },
  async kw(o) { if (!S.chats.has(o.c)) return; if (o.c[0] === 'c') await kontaktLoeschen(o.c.slice(2)); else await deleteChat(o.c); if (S.cur === o.c) closeChat(); },
  async re(o) { const m = istId(o.id) && await aendern(o.id, x => { if (x.del || !spaeter(x, 'reAm', o.am)) return false; if (o.e) x.re.me = reinText(o.e, 8); else delete x.re.me; }); if (m) updMsg(m); },
  async gi(o) {
    const g = o.g; if (!g || !istId(g.id) || !Array.isArray(g.m)) return; const id = 'g:' + g.id, war = S.chats.get(id), vor = war ? mitglieder(war) : [];
    if (o.still && vor.length && Date.now() - (S.holtNach || 0) > 3600000) return;   /* bekannt: Änderungen kommen ohnehin in der richtigen Reihenfolge; nur wer lange weg war, übernimmt den Stand */
    for (const k of g.m.slice(0, 256)) if (karteOk(k) && !istIch(k.b) && !S.contacts.has(k.b)) await addContact(k, { via: g.id, noChat: true });
    if (war && !o.still && !spaeter(war, 'giAm', o.am)) return; const ch = await ensureChat(id, { type: 'g' }), name = ch.name; if (!war && zahl(o.am)) ch.giAm = zahl(o.am);
    Object.assign(ch, { name: reinText(g.n, 60).trim() || T('Gruppe'), admin: istId(g.a) ? g.a : null, members: g.m.slice(0, 256).map(k => k && k.b).filter(istId), left: !!o.left, ich: istId(o.ich) ? o.ich : S.me.box }); await saveChat(ch); S.neuDa = true;
    if (o.still) return; const nach = mitglieder(ch), dazu = nach.filter(b => !vor.includes(b)), fort = vor.filter(b => !nach.includes(b));
    if (!war) await sysMsg(ch, T('Du hast die Gruppe «{0}» erstellt.', ch.name)); else { if (dazu.length) await sysMsg(ch, T('Du hast {0} hinzugefügt.', dazu.map(cName).join(', '))); if (fort.length) await sysMsg(ch, T('Du hast {0} entfernt.', fort.map(cName).join(', '))); }
    if (S.cur === id && (name !== ch.name || dazu.length || fort.length)) openChat(id);
  },
  async gl(o) { const ch = S.chats.get(o.c); if (!ch || ch.type !== 'g' || ch.left) return; ch.left = true; ch.members = (ch.members || []).filter(b => !istIch(b)); await saveChat(ch); await sysMsg(ch, T('Du hast die Gruppe verlassen.')); if (S.cur === ch.id) openChat(ch.id); },
  async set(o) { const ch = S.chats.get(o.c); if (!ch || !spaeter(ch, 'expAm', o.am)) return; ch.exp = reinFrist(o.e); await saveChat(ch); await sysMsg(ch, ch.exp ? T('Du hast selbstlöschende Nachrichten eingeschaltet ({0}).', expName(ch.exp)) : T('Du hast selbstlöschende Nachrichten ausgeschaltet.')); if (S.cur === ch.id) openChat(ch.id); },
  async ko(o) {
    const eins = [];
    for (const x of (o.l || []).slice(0, 80)) {
      if (!x || !karteOk(x.c) || istIch(x.c.b)) continue; let c = S.contacts.get(x.c.b); if (c && c.p !== x.c.p) continue; const neu = !c;
      c = await addContact(x.c, { noChat: true }); if (x.v) c.verified = true; if (x.t) c.team = true; if (x.q) c.qr = 1; if (x.u && !c.u) c.u = String(x.u).slice(0, 80); if (Array.isArray(x.sag) && !c.sag) { c.sag = x.sag.filter(istId).slice(0, 12); c.sagN = 1; c.sagAm = Date.now(); } if (neu || (x.jetzt && spaeter(c, 'koAm', x.am))) { c.alias = x.a ? reinText(x.a, 40) : null; if ('bl' in x) { if (x.bl) c.block = 1; else delete c.block; } } if (istId(x.f) && !c.fuer) eins.push([c, x.f, x.o]);
      if (neu) { c.via = x.via ? String(x.via).slice(0, 64) : null; c.known = x.kn !== false; } else if (!x.via) c.via = null;
      if (istId(x.mit) && (neu || x.mit === S.me.box)) c.mit = x.mit; await DB.put('contacts', c);
      if (x.ch) await ensureChat('c:' + c.id, x.t ? { team: true } : {});
      if (neu && x.neu) await sysMsg(await ensureChat('c:' + c.id), x.neu === 'qr' ? T('Du hast {0} per QR-Code hinzugefügt. Der Schlüssel ist bestätigt.', c.name) : T('Du hast {0} über einen Link hinzugefügt. Vergleicht die Sicherheitsnummer.', c.name));
    }
    for (const [c, f, ohne] of eins) if (await zusammen(c, S.contacts.get(f)) && ohne) { c.ohne = 1; await DB.put('contacts', c); }   /* dort schon zusammengelegt */
    renderList();
  },
  async cs(o) { for (const x of (o.l || []).slice(0, 300)) { const ch = x && await eigenerChat(x.c); if (!ch) continue; const e = zahl(x.eAm), p = zahl(x.pAm);   /* die spätere Änderung gilt; ohne Zeitangabe bleibt, was eines der beiden hat */
    if (e > (ch.expAm || 0)) { ch.exp = reinFrist(x.e); ch.expAm = e; } else if (x.e && !ch.exp && e === (ch.expAm || 0)) ch.exp = reinFrist(x.e);
    if (p > (ch.pinAm || 0)) { ch.pinned = !!x.p; ch.pinAm = p; } else if (x.p && p === (ch.pinAm || 0)) ch.pinned = true;
    if (x.h && !ch.last) ch.hidden = true; await saveChat(ch); } },
  async cm(o) { const ch = S.chats.get(o.c); if (ch && spaeter(ch, 'pinAm', o.am)) { ch.pinned = !!o.p; await saveChat(ch); } },
  async name(o) { const n = reinText(o.n, 40).trim(); if (n && spaeter(S.me, 'nameAm', o.am) && S.me.name !== n) { S.me.name = n; await saveMe(); } },
  async ger(o) { if (o.weg) { if (o.weg === S.me.dev) S.nachher.push(geraetEntfernt); else { fort(o.weg); await saveMe(); } } else { gerDazu(o.ger); await saveMe(); } },
  async ids(o) { S.nachher.push(async () => { const n = await uebernehmen(o.ids, o.ger, o.er); if (o.an !== S.me.dev && n) { await anMich({ k: 'bitte', seit: 0 }); await auftrag({ k: 'alles', seit: 0 }); }   /* über ein drittes Gerät dazugekommen: den Verlauf in beide Richtungen austauschen */
      if (o.an === S.me.dev) { await auftrag({ k: 'alles', seit: 0 }); toast(T('Verbunden. Deine Nachrichten stehen jetzt auf beiden Geräten.'), 5000); } publishCard(); geraetMelden(); geraetZeigen(); }); },
  async hist(o) { if (o.f && istId(o.f.b) && !(S.me.gehabt || []).includes(o.f.b) && istId(o.f.k) && istServer(o.f.sv)) await auftrag({ k: 'hist', von: String(o.d).slice(0, 44), r: String(o.r || '').slice(0, 20), f: { b: o.f.b, k: o.f.k, s: zahl(o.f.s), sv: o.f.sv, mt: 'application/json' } }); },
  async bitte(o) { await auftrag({ k: 'alles', seit: zahl(o.seit) }); },
  async will(o) { const l = paareRein(o.l); if (l.length) await auftrag({ k: 'gib', l }); },
  async da(o) { if (istServer(o.sv)) for (const [m, b, z] of paareRein(o.l)) dateiAbholen(m, b, o.sv, z !== 0); },
  async fehlt(o) { for (const [m, b] of paareRein(o.l)) await dateiFehlt(m, b, o.d); }
};
const paareRein = l => (Array.isArray(l) ? l : []).filter(x => Array.isArray(x) && istId(x[0]) && istId(x[1])).slice(0, 20);
const gerRein = g => { const o = {}; for (const [k, v] of Object.entries(g && typeof g === 'object' ? g : {}).slice(0, 12)) if (/^g[\w-]{6,40}$/.test(k)) o[k] = { n: reinText(v && v.n, 60), am: zahl(v && v.am) || Date.now() }; return o; };
function gerDazu(g) { const x = gerRein(g); for (const d of S.me.fort || []) delete x[d]; S.me.ger = Object.assign({}, S.me.ger, x, { [S.me.dev]: { n: dieserName(), am: Date.now() } }); }
const dieserName = () => reinText(EMB && EMB.geraet || '', 60) || T('Dieses Gerät');

/* ---------- Aufgaben im Hintergrund: Verlauf und Dateien für ein neues Gerät ----------
   Sie stehen im Speicher, damit nach einem Unterbruch weitergeht, was angefangen war. */
async function auftrag(a) { if (a.k === 'alles' && (S.me.auf || []).some(x => x.k === 'alles' && !x.f && x.seit <= a.seit)) return; S.me.auf = (S.me.auf || []).concat(a); await saveMe(); }
const vorueber = e => !e || !e.status || e.status >= 500 || e.status === 429;
let arbeitet = false;
async function arbeiten() {
  if (arbeitet || !mehrere() || S.ruht || Date.now() < (S.arbeitAb || 0)) return; arbeitet = true;
  try {
    while (!S.ruht && S.me && (S.me.auf || []).length) {
      const a = S.me.auf[0];
      try { await AUFGABE[a.k](a); } catch (e) { if (e instanceof DOMException && /Quota/.test(e.name)) { speicherVoll(); S.arbeitAb = Date.now() + 300000; return; } if (vorueber(e) && (a.n = (a.n || 0) + 1) < 200) { S.arbeitAb = Date.now() + Math.min(300000, 5000 * a.n); console.warn('Briefanger: später nochmals', a.k, e); return; } console.warn('Briefanger: geht nicht', a.k, e); }
      S.me.auf = S.me.auf.filter(x => x !== a); await saveMe(); geraetZeigen();
    }
    await dateienHolen(); await nochmalsBitten();
  } finally { arbeitet = false; }
}
/* Ein Teil des Verlaufs lag nicht mehr auf dem Server. Kommt er nicht innert 20 Sekunden doch noch, bittet das Gerät die anderen nochmals, höchstens dreimal im Tag */
async function nochmalsBitten() {
  const l = Object.values(S.me && S.me.luecke || {}), jetzt = Date.now(); if (S.ruht || !l.length || l.some(x => jetzt - x.am < 20000)) return; delete S.me.luecke;
  if (!S.me.gebeten || jetzt - S.me.gebeten.am > 86400000) S.me.gebeten = { n: 0, am: jetzt }; if (S.me.gebeten.n >= 3) return saveMe(); S.me.gebeten.n++; await saveMe(); await anMich({ k: 'bitte', seit: 0 });
}
/* Wie viele andere eigene Geräte aktiv sind. Der Server weiss es am besten; seine Zahl gilt aber nur für das Postfach, zu dem sie gehört */
const andereZahl = () => Math.max(0, (S.gaBox === S.me.box && S.ga || Object.keys(S.me.ger || {}).length) - 1);
/* Kennzeichen für den Server, für jede Datei ein anderes: Er soll zählen können, aber nicht sehen, dass dieselbe Person schon andere Dateien geholt hat */
const zeichen = async (wer, b) => (await fpHex(wer + '|' + b)).slice(0, 16);
const zaehlt = new Map();   /* Server → kann er Personen mit mehreren Geräten zählen? (sync.php ab Version 10) */
async function zaehltPersonen(sv) { const x = zaehlt.get(sv); if (x && Date.now() - x.am < 3600000) return x.ja; try { const ja = !!(await api('ping', { server: sv })).geraete; zaehlt.set(sv, { ja, am: Date.now() }); return ja; } catch (e) { return null; } }   /* null: gerade nicht erreichbar */
const AUFGABE = {
  /* Kontakte, Gruppen und Nachrichten an die anderen eigenen Geräte. Doppeltes stört nicht: Jede Nachricht hat eine feste Nummer */
  async alles(a) {
    const jetzt = Date.now(), ms = (await DB.all('msgs')).filter(m => !m.sys && !m.up && !m.fail && (m.rcv || m.ts) >= (a.seit || 0) && (!m.exp || m.exp > jetzt)).sort((x, y) => y.ts - x.ts), teile = []; let l = [], n = 0;
    for (const m of ms) { const o = kopie(m), g = JSON.stringify(o).length; if (l.length && n + g > 1500000) { teile.push(l); l = []; n = 0; } l.push(o); n += g; } if (l.length) teile.push(l);
    a.f = a.f || [];
    for (let i = a.f.length; i < teile.length; i++) { const blob = new Blob([JSON.stringify({ v: 1, l: teile[i] })]), f = { b: rid(18), k: b64u.enc(rnd(32)), s: blob.size, sv: S.me.server }; await upload(blob, f, Math.max(1, andereZahl(), Object.keys(S.me.ger || {}).length - 1)); a.f.push(f); await saveMe(); }   /* lieber eines zu viel gezählt als eines zu wenig */
    const ko = [...S.contacts.values()].sort((x, y) => (x.fuer ? 1 : 0) - (y.fuer ? 1 : 0)).map(c => ({ c: cardOf(c), v: c.verified ? 1 : 0, a: c.alias || '', t: c.team ? 1 : 0, u: c.u || '', q: c.qr ? 1 : 0, via: c.via || '', kn: c.known !== false, mit: c.mit || S.me.box, f: c.fuer || '', o: c.ohne ? 1 : 0, bl: c.block ? 1 : 0, sag: c.sag, ch: S.chats.has('c:' + c.id) ? 1 : 0 }));
    for (let i = 0; i < ko.length; i += 40) await anMich({ k: 'ko', l: ko.slice(i, i + 40) });
    const chs = [...S.chats.values()]; for (const ch of chs) if (ch.type === 'g') await anMich({ k: 'gi', still: 1, left: ch.left ? 1 : 0, ich: ichIn(ch), g: groupWire(ch).g });
    const cs = chs.map(ch => ({ c: ch.id, e: ch.exp || 0, eAm: ch.expAm || 0, p: ch.pinned ? 1 : 0, pAm: ch.pinAm || 0, h: ch.hidden ? 1 : 0 })); for (let i = 0; i < cs.length; i += 200) await anMich({ k: 'cs', l: cs.slice(i, i + 200) });
    const r = rid(6); for (const f of a.f) await anMich({ k: 'hist', f, r });   /* r: welche Teile zusammengehören */
  },
  async hist(a) {
    if ((S.me.gehabt || []).includes(a.f.b)) return; let t; try { t = JSON.parse(await (await download(a.f)).text()); } catch (e) { if (e.status !== 404 && vorueber(e) && !(e instanceof SyntaxError) && e.name !== 'OperationError') throw e; console.warn('Verlauf nicht lesbar', e); S.me.luecke = Object.assign({}, S.me.luecke, { [a.von]: { r: a.r, am: Date.now() } }); return; }
    await verlaufEinlesen(Array.isArray(t && t.l) ? t.l : []); const x = (S.me.luecke || {})[a.von]; if (x && x.r !== a.r) delete S.me.luecke[a.von];   /* dasselbe Gerät hat inzwischen alles nochmals geschickt */
    S.me.gehabt = [...(S.me.gehabt || []), a.f.b].slice(-60); const z = await zeichen(S.me.dev, a.f.b); api('bdone', { method: 'POST', q: `&id=${a.f.b}&p=${z}&g=g${z}&n=1`, server: a.f.sv }).catch(() => { });   /* jedes Gerät zählt einmal */
  },
  async gib(a) {   /* ein anderes eigenes Gerät braucht Dateien, die nicht mehr auf dem Server liegen */
    const da = [], fehlt = [];
    for (const [id, b] of a.l) { const m = await DB.get('msgs', id), f = m && !m.del && (m.f || []).concat(m.v ? [m.v] : []).find(x => x.b === b), blob = f && await DB.get('files', b); if (!blob) { fehlt.push([id, b]); continue; } da.push([id, b, await upload(blob, f, 1) === 'schon' ? 0 : 1]); }   /* liegt sie noch für andere dort, zählt dieses Abholen nicht */
    if (da.length) await anMich({ k: 'da', l: da, sv: S.me.server }); if (fehlt.length) await anMich({ k: 'fehlt', l: fehlt });
  }
};
async function verlaufEinlesen(l) {
  const chats = new Map(), wunsch = []; let i = 0;
  for (const x of l) {
    if (S.ruht) throw new Error('ruht'); const ch = x && await eigenerChat(x.chat), m = ch && reinEigen(x, ch.id); if (!m) continue; if (!chats.has(ch.id)) chats.set(ch.id, 0);
    const da = await DB.get('msgs', m.id); if (da && m.del && !da.del) { await wipeMsg(da, true, true); continue; }   /* dort inzwischen gelöscht */
    if (da) await aendern(m.id, d => {
      if (d.del) return false; if (m.seen && !d.seen) { d.seen = 1; chats.set(ch.id, chats.get(ch.id) - 1); }
      if (Date.now() - (S.holtNach || 0) < 3600000) { const re = Object.assign({}, m.re); if ((d.reAm || 0) > (m.reAm || 0)) { delete re.me; if ((d.re || {}).me) re.me = d.re.me; } else if (m.reAm) d.reAm = m.reAm; d.re = re; }   /* war lange weg: Reaktionen vom anderen Gerät übernehmen */
      if (d.from === 'me') { d.dl = [...new Set([...(d.dl || []), ...m.dl])]; d.rd = [...new Set([...(d.rd || []), ...m.rd])]; d.st = Math.max(d.st || 0, m.st); }
    });
    else { await DB.put('msgs', m); if (m.from !== 'me' && !m.seen && !m.del) chats.set(ch.id, chats.get(ch.id) + 1); for (const f of (m.f || []).concat(m.v ? [m.v] : [])) if (autoLaden(f, !!m.v)) wunsch.push([m.id, f.b]); }
    if (++i % 40 === 0) await sleep(10);
  }
  for (const [id, n] of chats) { const ch = S.chats.get(id); if (!ch) continue; const L = (await DB.byChat(id)).filter(m => !m.exp || m.exp > Date.now()), z = L[L.length - 1]; if (n) ch.unread = L.filter(m => m.from !== 'me' && !m.sys && !m.seen && !m.del).length; if (z) { ch.last = { x: preview(z), ts: z.ts, from: z.from }; ch.lastTs = z.ts; ch.hidden = false; } await saveChat(ch); }
  if (wunsch.length) { const w = await wuensche(); const da = new Set(w.map(x => x[1])); await DB.put('kv', { l: w.concat(wunsch.filter(x => !da.has(x[1]))).slice(0, 20000) }, 'holen'); }
  badge(); renderList(); if (S.cur && chats.has(S.cur)) renderMsgs();
}

/* ---------- Dateien, die nur noch auf einem anderen eigenen Gerät liegen ---------- */
const wuensche = async () => (await DB.get('kv', 'holen') || {}).l || [];
async function wunschWeg(b) { const l = await wuensche(), r = l.filter(x => x[1] !== b); if (r.length !== l.length) await DB.put('kv', { l: r }, 'holen'); }
async function dateienHolen() {
  if (S.gefragt.size && Date.now() - S.gefragtAm < 600000) return; S.gefragt.clear(); const l = await wuensche(), r = [];
  for (const [m, b] of l) { if (r.length >= 4) break; if (await DB.da('files', b) || !await DB.da('msgs', m)) { await wunschWeg(b); continue; } r.push([m, b]); }
  if (!r.length) return; r.forEach(x => S.gefragt.add(x[1])); S.gefragtAm = Date.now(); await anMich({ k: 'will', l: r });
}
async function dateiBitten(m, f) {   /* angetippt, aber nicht mehr auf dem Server: das andere Gerät fragen */
  S.holt.add(f.b); updMsg(m); const l = await wuensche(); await DB.put('kv', { l: [[m.id, f.b], ...l.filter(x => x[1] !== f.b)] }, 'holen'); await anMich({ k: 'will', l: [[m.id, f.b]] });
}
async function dateiAbholen(id, b, sv, zaehlt) {
  const m = await DB.get('msgs', id), f = m && (m.f || []).concat(m.v ? [m.v] : []).find(x => x.b === b);
  if (f && !await DB.da('files', b)) { try { const blob = await download(Object.assign({}, f, { sv })); await DB.put('files', blob, b); if (f.err) await aendern(id, x => { (x.f || []).concat(x.v ? [x.v] : []).forEach(y => { if (y.b === b) delete y.err; }); }); if (zaehlt) api('bdone', { method: 'POST', q: '&id=' + b, server: sv }).catch(() => { }); }
    catch (e) { console.warn('Datei vom anderen Gerät', e); const n = (S.versuche.get(b) || 0) + 1; S.versuche.set(b, n); if (n >= 5) return dateiWeg(id, b); } }
  if (!m || await DB.da('files', b)) await wunschWeg(b); S.holt.delete(b); S.gefragt.delete(b); const n = await DB.get('msgs', id); if (n) updMsg(n); if (!S.gefragt.size) { S.gefragtAm = 0; arbeiten(); }
}
async function dateiFehlt(id, b, dev) {
  const w = S.fehltBei.get(b) || new Set(); w.add(dev); S.fehltBei.set(b, w); if (w.size < Math.max(1, andereZahl())) return;
  await dateiWeg(id, b);
}
async function dateiWeg(id, b) {   /* nirgends mehr zu haben */
  await wunschWeg(b); S.gefragt.delete(b); S.holt.delete(b); const m = await aendern(id, x => { (x.f || []).concat(x.v ? [x.v] : []).forEach(y => { if (y.b === b) y.err = T('nicht mehr auf dem Server'); }); }); if (m) updMsg(m); if (!S.gefragt.size) { S.gefragtAm = 0; arbeiten(); }
}

/* ---------- Kennungen zusammenlegen ---------- */
async function kennungRaus(k) { return { box: k.box, rk: k.rk, wk: k.wk, pub: k.pub, server: k.server, created: k.created || 0, bis: k.lastSeq || 0, jwk: k.jwk || await crypto.subtle.exportKey('jwk', k.priv) }; }
function kennungOk(x) {
  if (!x || !istId(x.box) || !istId(x.rk) || !istId(x.wk) || !istServer(x.server) || typeof x.pub !== 'string' || !x.jwk || x.jwk.kty !== 'EC' || x.jwk.crv !== 'P-256' || ![x.jwk.x, x.jwk.y, x.jwk.d].every(y => typeof y === 'string' && /^[\w-]{40,44}$/.test(y))) return false;
  try { return b64u.enc(cat([4], b64u.dec(x.jwk.x), b64u.dec(x.jwk.y))) === x.pub; } catch (e) { return false; }
}
const nachAlter = (a, b) => (a.created || 0) - (b.created || 0) || (a.box < b.box ? -1 : 1);
/* Danach haben beide Geräte dieselben Kennungen in derselben Reihenfolge: Die älteste gilt, die anderen bleiben als weitere */
async function uebernehmen(ids, ger, er, an) {
  const jetzt = kennungen(), hat = new Set(jetzt.map(k => k.box)), leer = !!S.me.neu, dazu = [];
  for (const x of (Array.isArray(ids) ? ids : []).slice(0, 12)) if (kennungOk(x) && !hat.has(x.box)) { hat.add(x.box); dazu.push({ box: x.box, rk: x.rk, wk: x.wk, pub: x.pub, jwk: { kty: 'EC', crv: 'P-256', x: x.jwk.x, y: x.jwk.y, d: x.jwk.d, ext: true, key_ops: ['deriveBits'] }, server: EMB && EMB.server && wirt(EMB.server) === wirt(x.server) ? EMB.server : x.server, created: zahl(x.created) || Date.now(), lastSeq: zahl(x.bis) }); }
  const alle = [...(leer && dazu.length ? [] : jetzt), ...dazu].sort(nachAlter), h = alle[0], alt = S.me.box;
  if (h !== S.me && !leer) {   /* zuerst festhalten, wer mich unter welcher Kennung kennt */
    for (const ch of S.chats.values()) if (ch.type === 'g' ? !ch.ich : !ch.frueh) { if (ch.type === 'g') ch.ich = alt; else ch.frueh = alt; await saveChat(ch); }
    for (const c of S.contacts.values()) if (!c.mit) { c.mit = alt; await DB.put('contacts', c); }
  }
  const vorlaeufig = leer && dazu.length ? { box: S.me.box, rk: S.me.rk, server: S.me.server } : null, priv = await privVon(h), rest = [];
  for (const k of alle) if (k !== h) rest.push(k === S.me ? { box: k.box, rk: k.rk, wk: k.wk, pub: k.pub, server: k.server, created: k.created, lastSeq: k.lastSeq, jwk: await crypto.subtle.exportKey('jwk', k.priv) } : k);
  if (h !== S.me) Object.assign(S.me, { box: h.box, rk: h.rk, wk: h.wk, pub: h.pub, priv, server: h.server, created: h.created, lastSeq: h.lastSeq }); S.me.alias = rest; delete S.me.neu; if (S.me.will) S.me.wollte = S.me.will; delete S.me.will; gerDazu(ger);
  S.me.ersetzt = [...(S.me.ersetzt || []), ...(Array.isArray(er) ? er : []).filter(x => x && istId(x.b) && typeof x.p === 'string').map(x => ({ b: x.b, p: x.p }))].filter((x, i, a) => !istIch(x.b) && a.findIndex(y => y.b === x.b) === i).slice(-12); await saveMe();
  if (dazu.length) {
    await schluesselNeu(); for (const c of S.contacts.values()) await DB.put('contacts', c);
    for (const k of kennungen()) {   /* sich selber als Kontakt hinzugefügt: Der Chat bleibt als Notiz an sich selber */
      if (S.contacts.has(k.box)) { hintsWeg(k.box); S.contacts.delete(k.box); await DB.del('contacts', k.box); await selbstPaar(k); }
      const ch = S.chats.get('c:' + k.box); if (ch && !(await DB.byChat(ch.id)).some(m => !m.sys)) { S.chats.delete(ch.id); await DB.del('chats', ch.id); }
    }
    for (const k of dazu) if (hat.has(k.box)) await geraetAnmelden(kennung(k.box), k.lastSeq).catch(e => console.warn('Briefanger', e));
  }
  if (vorlaeufig) postfachEnde(vorlaeufig).catch(() => { });
  if (S.me.box !== alt && !leer) await sagEins(); else if (an) for (const k of S.me.alias) if (dazu.some(x => x.box === k.box)) await sagEins(k, an); S.neuDa = true; renderList(); if (S.cur && !S.chats.has(S.cur)) closeChat(); return dazu.length;
}
const geraetAnmelden = (k, bis, g) => api('geraet', { method: 'POST', server: k.server, h: Object.assign(own(k), { 'Content-Type': 'application/json' }), body: JSON.stringify({ g: g || S.me.dev, bis: bis || 0 }) });
/* Der Server kennt dieses Gerät nicht (neu aufgesetzt) oder es war lange weg: anmelden und Verpasstes beim anderen Gerät holen */
async function geraetStand(k, j) {
  if (!S.me.ger || j.g === undefined) return; if (k === S.me) S.ga = zahl(j.ga, 12); if (j.g === 3) { S.nachher.push(geraetEntfernt); return; }
  if (j.g === 0) { await geraetAnmelden(k, k.lastSeq); if (k === S.me) { gerDazu(); await saveMe(); await anMich({ k: 'ger', ger: { [S.me.dev]: S.me.ger[S.me.dev] } }); } } if ((j.g === 0 || j.g === 2) && k === S.me) if (mehrere()) { S.holtNach = Date.now(); await anMich({ k: 'bitte', seit: 0 }); }
  if (k === S.me && Date.now() - (S.me.zuletzt || 0) > 3600000) { S.me.zuletzt = Date.now(); await saveMe(); }
}

/* ---------- Verbinden ---------- */
const geraetText = g => ['g1', g.dev, g.card.b, g.card.p, g.card.w, g.card.s, g.seit, g.st, g.am].join('|');
const geraetOk = g => !!(g && /^g[\w-]{6,40}$/.test(g.dev || '') && karteOk(g.card));
/* Kann der Server mehrere Geräte? (sync.php ab Version 10) null: gerade nicht erreichbar */
async function serverKann() { if (!S.kann && Date.now() - (S.kannAm || 0) > 60000) try { S.kann = !!(await api('ping', { server: S.me ? S.me.server : EMB.server })).geraete; S.kannAm = Date.now(); } catch (e) { return null; } return S.kann; }
async function geraetEintrag() {
  const g = { dev: S.me.dev, n: dieserName(), card: karteVon(S.me), seit: S.me.created || 0, st: S.me.will ? 'will' : 'da', am: S.me.will || 0 }; if (S.me.will) g.mac = await EMB.beweis(geraetText(g)); return g;
}
/* Der Eintrag geht mit dem Abgleich der App zu den eigenen Geräten: So wissen sie voneinander */
async function geraetMelden() { if (!verlinkbar() || !S.me || S.ruht) return; try { const g = await geraetEintrag(); if (g.st === 'da' || g.mac) EMB.onGeraet(g); } catch (e) { console.warn('Briefanger', e); } }   /* ein Wunsch ohne Nachweis ersetzt den früheren nicht */
/* Wartet das Gerät noch, meldet es sich bei jedem Start neu, sobald das Passwort bekannt ist (die App rechnet einige Sekunden daran) */
async function wunschErneuern() { if (!S.me || !S.me.will || S.erneuert || S.ruht || !await EMB.beweis('probe') || !S.me.will) return; S.erneuert = true; S.me.will = Date.now(); await saveMe(); await geraetMelden(); }
/* Beim Start: Eine unterbrochene Verbindung wird zu Ende gebracht, ein offener Wunsch erneuert */
async function geraeteStart() {
  const x = S.me.offen; if (x) { if (istIch(x.box)) await anMich({ k: 'ids', an: x.an, ids: x.ids, ger: S.me.ger, er: S.me.ersetzt || [] }, x.box); delete S.me.offen; await saveMe(); }
  if (S.me.will) await wunschErneuern(); else await geraetMelden(); await geraeteSchauen(EMB.geraete || []); await sagFaellig();
}
/* andere eigene Geräte, die noch ein eigenes Postfach haben */
const andereGeraete = () => (S.andere || []).filter(g => geraetOk(g) && g.dev !== S.me.dev && !(S.me.ger || {})[g.dev] && !(S.me.fort || []).includes(g.dev) && (!istIch(g.card.b) || g.st === 'will' || S.me.will));
async function geraeteSchauen(l) {
  if (!verlinkbar() || !S.me || S.ruht) return; if (Array.isArray(l)) { S.geschaut = true; S.andere = l.concat((S.andere || []).filter(g => g.direkt && !l.some(x => x.dev === g.dev && x.st === 'will'))); }
  for (const g of andereGeraete()) if (g.st === 'will') await wunschPruefen(g); geraetZeigen();
}
async function wunschPruefen(g) {
  const n = g.dev + g.am; if (S.me.neu || S.bedient.has(n) || Date.now() - zahl(g.am) > 30 * 86400000) return; const ok = await EMB.pruefen(geraetText(g), String(g.mac || '')); if (S.bedient.has(n)) return;
  if (ok !== true) { const war = S.fraglich; S.fraglich = (S.me.nein || {})[n] ? null : g; badge(); if (S.fraglich && (!war || war.dev + war.am !== n) && EMB.onNotify) try { EMB.onNotify('Briefanger', T('Ein anderes Gerät möchte deine Nachrichten zeigen: {0}. Bist du das? Dann gib dein Passwort ein.', reinText(g.n, 60) || T('ein anderes Gerät'))); } catch (e) { } return; }
  S.bedient.add(n); S.fraglich = null; badge(); try { await bundSchicken(g); S.me.neuGer = Object.assign({}, S.me.neuGer, { [g.dev]: reinText(g.n, 60) || T('ein anderes Gerät') }); await saveMe(); } catch (e) { S.bedient.delete(n); console.warn('Briefanger: verbinden', e); }
}
/* Diesem Gerät die eigenen Kennungen geben. Vorher auf dem Server anmelden, damit ab jetzt nichts mehr an ihm vorbeigeht */
async function bundSchicken(g) {
  if (await serverKann() !== true) { geraetZeigen(); throw new Error('sync.php'); }
  for (const k of kennungen()) { await geraetAnmelden(k, k.lastSeq); await geraetAnmelden(k, k.lastSeq, g.dev); }
  const ids = []; for (const k of kennungen()) ids.push(await kennungRaus(k)); const ger = Object.assign({}, S.me.ger, { [S.me.dev]: { n: dieserName(), am: Date.now() }, [g.dev]: { n: reinText(g.n, 60), am: Date.now() } });
  const o = { t: 'bund', d: S.me.dev, an: g.dev, am: Date.now(), ids, ger, er: S.me.ersetzt || [] }; o.mac = await EMB.beweis(await bundText(o)); if (!o.mac) throw new Error('Nachweis');
  await DB.put('out', { id: rid(9), to: g.card.b, ziel: { id: g.card.b, w: g.card.w, s: g.card.s }, pkt: await sealHello(g.card, o), msg: null, at: marke() }); kickOut();
}
const bundText = async o => ['b1', o.d, o.an, o.am, await fpHex(JSON.stringify([o.ids, o.ger, o.er]))].join('|');
async function onBund(o) {
  const w = S.me.will || S.me.wollte || 0; if (!verlinkbar() || Date.now() - w > 30 * 86400000 || o.an !== S.me.dev || !/^g[\w-]{6,40}$/.test(o.d || '') || Math.abs(Date.now() - zahl(o.am)) > 7 * 86400000) return;
  if (await EMB.pruefen(await bundText(o), String(o.mac || '')) !== true) return console.warn('Briefanger: Nachweis passt nicht');
  S.nachher.push(async () => {
    const leer = !!S.me.neu, vorher = !leer && mehrere() ? S.me.box : '', meine = leer ? [] : await Promise.all(kennungen().map(kennungRaus)), dort = (o.ids || []).filter(kennungOk).sort(nachAlter)[0]; if (!dort) return;
    if (!leer) for (const k of kennungen()) for (const g of [S.me.dev, o.d]) await geraetAnmelden(k, k.lastSeq, g).catch(e => console.warn('Briefanger', e));   /* geht es jetzt nicht, holt es das nächste Abholen nach */
    S.me.offen = { an: o.d, box: dort.box, ids: meine }; await uebernehmen(o.ids, o.ger, o.er); await anMich({ k: 'ids', an: o.d, ids: meine, ger: S.me.ger, er: S.me.ersetzt || [] }, dort.box); delete S.me.offen; await saveMe(); if (!leer) await auftrag({ k: 'alles', seit: 0 });
    if (vorher && !(o.ids || []).some(x => x.box === vorher)) await anMich({ k: 'ids', ids: await Promise.all(kennungen().map(kennungRaus)), ger: S.me.ger, er: S.me.ersetzt || [] }, vorher);   /* den schon verbundenen Geräten die neue Kennung weitergeben */
    publishCard(); await geraetMelden(); await importTeam(EMB.team || []); toast(T('Verbunden. Deine Nachrichten stehen jetzt auf beiden Geräten.'), 5000); geraetZeigen();
  });
}
/* Der direkte Weg ist nur schneller als der Abgleich. Er kann von jedem kommen, der das Postfach kennt: Ohne gültigen Nachweis passiert nichts, auch keine Frage */
async function onWunsch(o) {
  const g = o.g; if (!verlinkbar() || !geraetOk(g) || g.st !== 'will' || g.dev === S.me.dev || (S.me.ger || {})[g.dev] || (S.me.fort || []).includes(g.dev)) return;
  const ok = await EMB.pruefen(geraetText(g), String(g.mac || '')); if (ok === null && EMB.abgleichen && Date.now() - (S.abglAm || 0) > 120000) { S.abglAm = Date.now(); EMB.abgleichen(); }   /* hier ist das Passwort nicht bekannt: Gefragt wird erst, wenn der Eintrag über den Abgleich kommt */
  if (ok !== true) return;
  g.direkt = 1; S.andere = [g, ...(S.andere || []).filter(x => x.dev !== g.dev)]; await wunschPruefen(g); geraetZeigen();
}
/* «Ja»: Passwort bestätigen, falls die App es nicht mehr weiss, dann den Wunsch melden, über den Abgleich und direkt an die Postfächer der anderen Geräte */
async function verbinden() {
  if (await serverKann() !== true) { toast(T('Keine Verbindung zum Server – Nachrichten warten und gehen raus, sobald es wieder klappt.')); return false; }
  if (!await EMB.beweis('probe') && !await EMB.passwort()) return false;
  S.erneuert = true; S.me.will = Date.now(); await saveMe(); geraetZeigen(); await geraetMelden(); const g = await geraetEintrag(); if (EMB.abgleichen) try { await Promise.race([EMB.abgleichen(), sleep(8000)]); } catch (e) { }
  for (const x of andereGeraete()) { if (x.st === 'will') await wunschPruefen(x); await DB.put('out', { id: rid(9), to: x.card.b, ziel: { id: x.card.b, w: x.card.w, s: x.card.s }, pkt: await sealHello(x.card, { t: 'wunsch', g }), msg: null, at: marke() }); }
  kickOut(); geraetZeigen(); return true;
}
/* Das andere Gerät ist verloren oder kaputt: hier neu beginnen. Die Kollegen legen das alte Postfach mit dem neuen zusammen */
const ohneFrage = () => ask(T('Ohne die bisherigen Nachrichten beginnen?'), T('Sie bleiben auf dem anderen Gerät. Deine Kolleginnen und Kollegen sehen dich weiterhin nur einmal.'), T('Neu beginnen'), true);
async function neuBeginnen() {
  const l = S.andere.length ? andereGeraete() : (EMB.geraete || []).filter(g => geraetOk(g) && g.dev !== S.me.dev), alt = l.map(g => ({ b: g.card.b, p: g.card.p })), m = EMB.meine; if (m && istId(m.b)) alt.push({ b: m.b, p: m.p });
  S.me.ersetzt = [...(S.me.ersetzt || []), ...alt].filter((x, i, a) => !istIch(x.b) && a.findIndex(y => y.b === x.b) === i).slice(-12);
  for (const g of l) try { EMB.geraetWeg(g.dev); } catch (e) { } S.andere = []; await eigenBeginnen();
}
async function eigenBeginnen() { delete S.me.neu; delete S.me.will; await saveMe(); publishCard(); await geraetMelden(); await importTeam(EMB.team || []); geraetZeigen(); renderList(); }
const AUS = 'briefanger-aus-' + DBNAME;
const istAus = () => { try { return localStorage.getItem(AUS) === '1'; } catch (e) { return false; } };
const setzAus = x => { try { x ? localStorage.setItem(AUS, '1') : localStorage.removeItem(AUS); } catch (e) { } };
async function geraetEntfernt() { setzAus(true); if (EMB && EMB.geraetWeg) try { EMB.geraetWeg(S.me.dev); } catch (e) { } allesWeg(); }
const fort = dev => { if (S.me.ger) delete S.me.ger[dev]; S.me.fort = [...(S.me.fort || []).filter(x => x !== dev), dev].slice(-30); };   /* entfernt: Ein alter Wunsch dieses Geräts gilt nicht mehr */
/* sofort schicken statt über die Warteschlange: Gleich danach kann auf diesem Gerät alles gelöscht sein */
async function abmelden(dev) {
  const m = S.me; if (m.ger) for (const k of kennungen()) try {
    await api('put', { method: 'POST', server: k.server, h: { 'X-Box': k.box, 'X-Write': k.wk }, body: await seal(await selbstPaar(k), { t: 'ich', d: m.dev, k: 'ger', weg: dev }) });
    await api('geraet', { method: 'POST', server: k.server, h: Object.assign(own(k), { 'Content-Type': 'application/json' }), body: JSON.stringify({ g: dev, weg: 1 }) });
  } catch (e) { console.warn('Briefanger', e); }
  if (EMB && EMB.geraetWeg) try { EMB.geraetWeg(dev); } catch (e) { }
}
const postfachEnde = k => api('ende', { method: 'POST', server: k.server, h: own(k) });
async function geraetWeg(dev) { await abmelden(dev); fort(dev); await saveMe(); }   /* ein anderes eigenes Gerät entfernen, oder dieses hier vor dem Löschen abmelden */

/* ---------- Anzeige ---------- */
const getrennte = () => andereGeraete().filter(g => !istIch(g.card.b));   /* haben noch ein eigenes Postfach */
const geraetNamen = l => [...new Set(l.map(g => reinText(g.n, 60) || T('ein anderes Gerät')))].join(', ');
function geraetZeigen() {
  if (!verlinkbar() || !S.me) return; document.body.classList.toggle('wartet', !!S.me.neu);
  /* Nicht ewig warten: Das andere Gerät hat sich abgemeldet, dann beginnt dieses neu. Kann es der Server noch nicht, haben beide wie früher ein eigenes Postfach */
  if (S.me.neu && (S.kann === false || (S.geschaut && !getrennte().length))) { (S.kann === false ? eigenBeginnen() : neuBeginnen()).catch(e => console.warn('Briefanger', e)); return; }
  if (S.fraglich && !andereGeraete().some(g => g.st === 'will' && g.dev === S.fraglich.dev && g.am === S.fraglich.am)) { S.fraglich = null; badge(); }   /* hat sich erledigt, zum Beispiel über ein drittes Gerät */
  if (S.me.will && !S.erneuert) wunschErneuern().catch(e => console.warn('Briefanger', e));
  let el = $('#gerBox'); if (!el) { el = document.createElement('div'); el.id = 'gerBox'; $('#chatList').before(el); }
  const a = getrennte().filter(g => !(S.me.nein || {})[g.dev]), g = a[0], q = S.fraglich, n = l => `<b>${esc(geraetNamen(l))}</b>`; let h = '';
  const kasten = (t, k) => `<div class="card gerk"><p>${t}</p><div class="gerb">${k.map(([x, y, z]) => `<button class="btn${z ? ' sec' : ''}" data-g="${x}">${y}</button>`).join('')}</div></div>`;
  if (q) h = kasten(T('Ein anderes Gerät möchte deine Nachrichten zeigen: {0}. Bist du das? Dann gib dein Passwort ein.', n([q])), [['pw', T('Passwort eingeben')], ['fremd', T('Das bin ich nicht'), 1]]);
  else if (S.me.will && g) h = kasten(T('Öffne die App jetzt auch auf dem anderen Gerät: {0}. Danach stehen deine Nachrichten auf beiden.', n(a)), [['ohne', T('Das andere Gerät gibt es nicht mehr'), 1]]);
  else if (g && S.kann) h = kasten(T('Du benutzt Briefanger auch auf einem anderen Gerät: {0}. Sollen auf beiden dieselben Nachrichten stehen?', n(a)), [['ja', T('Ja, verbinden')], S.me.neu ? ['ohne', T('Das andere Gerät gibt es nicht mehr'), 1] : ['nein', T('Nein'), 1]]);
  else if (g && S.kann === false && EMB.admin) h = kasten(T('Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.'), []);
  else if (Object.keys(S.me.neuGer || {}).length) h = kasten(T('Neu verbunden: {0}. Warst du das nicht? Dann entferne das Gerät in den Einstellungen.', `<b>${esc(Object.values(S.me.neuGer).join(', '))}</b>`), [['gut', 'OK'], ['einst', T('Einstellungen'), 1]]);
  else if ((S.me.auf || []).some(x => x.k === 'hist')) h = kasten(T('Deine bisherigen Nachrichten werden geholt …'), []);
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
  if (!S.kann && g) { const v = S.kann; serverKann().then(x => { if (x !== null && x !== v) geraetZeigen(); }); }
  el.onclick = async e => {
    const b = e.target.closest('[data-g]'); if (!b) return; const k = b.dataset.g;
    if (k === 'gut' || k === 'einst') { delete S.me.neuGer; await saveMe(); geraetZeigen(); if (k === 'einst') settings(); } if (k === 'ja') verbinden(); if (k === 'ohne' && await ohneFrage()) await neuBeginnen(); if (k === 'nein') { S.me.nein = a.reduce((o, x) => { o[x.dev] = 1; return o; }, Object.assign({}, S.me.nein)); await saveMe(); geraetZeigen(); }
    if (k === 'fremd') { S.me.nein = Object.assign({}, S.me.nein, { [q.dev + q.am]: 1, [q.dev]: 1 }); S.fraglich = null; badge(); await saveMe(); geraetZeigen(); }
    if (k === 'pw' && await EMB.passwort()) { const x = S.fraglich; S.fraglich = null; badge(); await wunschPruefen(x); if (S.fraglich) toast(T('Das passt nicht zum anderen Gerät. Melde dich dort nochmals an.'), 5000); geraetZeigen(); }
  };
}
/* Einstellungen: Liste der eigenen Geräte */
function geraeteKarte() {
  if (!verlinkbar()) return ''; const l = S.kann ? getrennte() : []; if (!mehrere() && !l.length) return '';
  const zeile = (d, n, z, k) => `<div class="row" style="padding:8px 0"><div class="mid" style="border:0"><div class="nm">${esc(n || T('ein anderes Gerät'))}</div><div class="small" data-z="${esc(d)}">${z}</div></div>${k}</div>`;
  return `<div class="card" id="gerListe"><h3>${T('Meine Geräte')}</h3>${Object.entries(S.me.ger || { [S.me.dev]: { n: dieserName() } }).map(([d, g]) => zeile(d, g.n, d === S.me.dev ? T('dieses Gerät') : '', d === S.me.dev ? '' : `<button class="ib" data-gw="${esc(d)}" aria-label="${T('Entfernen')}" style="color:var(--danger)">${ico('x')}</button>`)).join('')}${l.map(g => zeile(g.dev, g.n, '', '')).join('')}${l.length ? `<button class="btn sec" data-gja style="margin:4px 0 10px">${T('Ja, verbinden')}</button>` : ''}</div>`;
}
function geraeteKarteBereit(p, neu) {
  const el = p.querySelector('#gerListe'); if (!el) return;
  if (mehrere()) api('geraet', { h: own() }).then(j => { for (const x of j.g || []) { const e = el.querySelector(`[data-z="${CSS.escape(x.g)}"]`); if (e && x.g !== S.me.dev) e.textContent = T('zuletzt da: {0}', fmtListTime(zahl(x.z) * 1000)); } }).catch(() => { });
  el.onclick = async e => {
    if (e.target.closest('[data-gja]')) { e.stopPropagation(); delete S.me.nein; if (await verbinden()) { p.remove(); renderList(); } return; }
    const b = e.target.closest('[data-gw]'); if (!b) return; e.stopPropagation(); const d = b.dataset.gw, g = S.me.ger[d] || {};
    if (!await ask(T('Gerät entfernen?'), `<b>${esc(g.n || T('ein anderes Gerät'))}</b><br>${T('Deine Nachrichten verschwinden dort, und neue kommen nicht mehr an.')}`, T('Entfernen'), true)) return; await geraetWeg(d); neu();
  };
}

/* ---------- Kollegen: zwei Einträge derselben Person zusammenlegen ----------
   Wer zwei Postfächer hatte und sie verbindet, sagt es seinen Kontakten zweimal: unter dem alten Schlüssel («ich gehöre jetzt zu …») und unter dem heutigen
   («… gehört zu mir»). Erst wenn beides da ist, wird zusammengelegt: So kann niemand das Postfach einer anderen Person für sich beanspruchen. */
async function sagEins(k, an) {   /* k: Meine Kennung k ist jetzt eine weitere. an: wer mich darunter kennt; ohne Angabe jeder unter der, die er kennt */
  for (const c of [...S.contacts.values()]) {
    const x = k || (c.mit && c.mit !== S.me.box && kennung(c.mit)); if (!x || x === S.me || c.fuer || c.known === false || (an && !an.includes(c.id))) continue;
    c.sag = [...new Set([...(c.sag || []), x.box])]; c.sagN = 0; await sagNochmals(c);
  }
}
/* Wer noch eine ältere Version hat, versteht es nicht. Darum bleibt es vorgemerkt, bis die Bestätigung («eins») kommt: nochmals, sobald die Person die neue Version hat,
   sonst nach einem Tag, zwei Tagen … höchstens 30 Mal */
async function sagNochmals(c) {
  c.sag = (c.sag || []).filter(b => b !== S.me.box && istIch(b)); c.sagAm = Date.now(); c.sagN = (c.sagN || 0) + 1; await DB.put('contacts', c);
  for (const b of c.sag) { const x = kennung(b); await queue(c, { t: 'ist', b: S.me.box, p: S.me.pub }, null, x.box); await queue(c, { t: 'ist', alt: 1, b: x.box, p: x.pub }, null, S.me.box); }
  kickOut();
}
async function sagFaellig() { for (const c of [...S.contacts.values()]) if ((c.sag || []).length && !c.fuer && c.sagN < 30 && Date.now() - (c.sagAm || 0) > Math.min(c.sagN || 1, 7) * 86400000) await sagNochmals(c); }
async function onEins(c, o) { c.mit = S.me.box; c.sag = (c.sag || []).filter(b => b !== o.b); if (!c.sag.length) { delete c.sag; delete c.sagN; delete c.sagAm; } await DB.put('contacts', c); }   /* kennt mich jetzt nur noch unter der heutigen Kennung */
async function onIst(c, o) {   /* c: der Eintrag, unter dessen Schlüssel es kam */
  if (!istId(o.b) || typeof o.p !== 'string' || o.p.length > 120 || o.b === c.id) return;
  if (o.alt) c.auch = (c.auch || []).filter(x => x.b !== o.b).concat({ b: o.b, p: o.p }).slice(-12); else c.ist = { b: o.b, p: o.p }; await DB.put('contacts', c);
  const a = o.alt ? S.contacts.get(o.b) : c, n = a && a.ist && S.contacts.get(a.ist.b);
  if (!n || n.p !== a.ist.p || !(n.auch || []).some(x => x.b === a.id && x.p === a.p)) return;
  if (n.fuer === a.id && n.ohne) { delete n.fuer; delete n.ohne; }   /* war ohne Beweis andersherum zusammengelegt: Das alte Gerät ist wieder da */
  if (await zusammen(a, n) || haupt(a) === haupt(n)) { await queue(haupt(n), { t: 'eins', b: a.id }); kickOut(); }
}
async function zusammen(a, n) {
  n = haupt(n); if (!a || !n || a === n || a.fuer) return false; const warTeam = a.team;
  a.fuer = n.id; for (const x of S.contacts.values()) if (x.fuer === a.id) { x.fuer = n.id; await DB.put('contacts', x); }
  if (a.alias && !n.alias) n.alias = a.alias; if (a.verified) n.verified = true; if (a.block) n.block = 1; if (!a.via) n.via = null; await DB.put('contacts', a); await DB.put('contacts', n);
  const ca = S.chats.get('c:' + a.id); if (!ca) return true; const cn = await ensureChat('c:' + n.id, warTeam ? { team: true } : {}), offen = S.cur === ca.id;
  for (const m of await DB.byChat(ca.id)) await aendern(m.id, x => { x.chat = cn.id; if (x.from === a.id) x.from = n.id; for (const l of [x.dl, x.rd]) if (l) l.forEach((y, i) => { if (y === a.id) l[i] = n.id; }); if (x.re && x.re[a.id]) { x.re[n.id] = x.re[a.id]; delete x.re[a.id]; } });
  if (ca.last && (!cn.last || (ca.lastTs || 0) > (cn.lastTs || 0))) { cn.last = ca.last; if (cn.last.from === a.id) cn.last.from = n.id; cn.lastTs = ca.lastTs; } cn.unread = (cn.unread || 0) + (ca.unread || 0); if (ca.entwurf && !cn.entwurf) cn.entwurf = ca.entwurf; if (ca.pinned) cn.pinned = true; if (ca.exp && !cn.exp) cn.exp = ca.exp; if (cn.last) cn.hidden = false; await saveChat(cn);
  S.chats.delete(ca.id); await DB.del('chats', ca.id); if (offen) { S.cur = null; openChat(cn.id); } badge(); renderList(); return true;
}
/* Das frühere Gerät ist verloren, sein Schlüssel auch. Der Eintrag der Person im Abgleich der App nennt das neue Postfach und das alte. Das gilt nur für Teammitglieder,
   die ihr Postfach auch bisher nur über den Abgleich zeigten (nie selber den Code gescannt), nur für denselben Benutzer der App, und es steht im Chat */
async function teamStand(c, card, cards) {
  if (card.v && !c.v) { c.v = 1; await DB.put('contacts', c); if ((c.sag || []).length) await sagNochmals(c); }   /* v: Die Person hat eine Version, die mehrere Geräte kennt */
  if (card.u && !c.u) { c.u = String(card.u).slice(0, 80); await DB.put('contacts', c); }
  let any = false; if (c.fuer && c.ohne) { delete c.fuer; delete c.ohne; await DB.put('contacts', c); await ensureChat('c:' + c.id, { team: true }); any = true; }   /* das alte Postfach gilt doch wieder */
  for (const x of (Array.isArray(card.alt) ? card.alt : []).slice(0, 12)) {
    const a = x && istId(x.b) && S.contacts.get(x.b); if (!a || a === c || a.fuer || c.fuer || !a.team || a.qr || a.p !== x.p || !a.u || a.u !== card.u || cards.some(y => y && y.b === a.id)) continue;
    const gr = [...S.chats.values()].filter(ch => ch.type === 'g' && !ch.left && (ch.members || []).includes(a.id)); if (!await zusammen(a, c)) continue; a.ohne = 1; await DB.put('contacts', a); any = true;
    const t = T('{0} hat ein neues Gerät mit einem neuen Schlüssel. Vergleicht bei Gelegenheit die Sicherheitsnummer.', cName(c.id)); await sysMsg(await ensureChat('c:' + c.id), t);
    for (const ch of gr) {   /* in den Gruppen geht es mit dem neuen Postfach weiter */
      ch.members = [...new Set(ch.members.map(b => b === a.id ? c.id : b))]; if (ch.admin === a.id) ch.admin = ch.members.filter(b => b !== c.id).sort()[0] || null; await saveChat(ch); await sysMsg(ch, t);
      if (istIch(ch.admin)) { await meldeGruppe(ch); await anAlle(ch, groupWire(ch)); }
    }
  }
  return any;
}
window.funkboxGeraete = l => S.ruht || !S.me ? null : geraeteSchauen(l);
