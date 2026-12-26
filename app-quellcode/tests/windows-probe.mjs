// Probiert die Windows-App (Tauri mit WebView2) wirklich aus: Start, Speichern, zweite Kopie im Ordner der App, fast volles Laufwerk.
// Läuft in .github/workflows/windows-probe.yml. Braucht: gebaute App (EXE=Pfad), Node ab 22.
import { spawn, execSync } from 'node:child_process';
import { statfsSync, readdirSync, statSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const EXE = process.env.EXE, PORT = 9334, PW = 'Demo-Pass1!', KOPIE = join(process.env.LOCALAPPDATA, 'io.github.seededshee.servicemappe', 'zweitkopie'), FUELL = 'C:\\fuell.bin';
let schlecht = 0, ws, nr = 0, app; const offen = new Map(), warte = ms => new Promise(r => setTimeout(r, ms));
const sag = t => console.log(t), soll = (w, t) => { if (!w) schlecht++; sag((w ? '  ✓ ' : '  ✗ ') + t); return !!w; };
const cdp = (method, params = {}, sek = 120) => new Promise((ja, nein) => { const id = ++nr, z = setTimeout(() => { offen.delete(id); nein(new Error('Keine Antwort: ' + method)); }, sek * 1000); offen.set(id, m => { clearTimeout(z); m.error ? nein(new Error(m.error.message)) : ja(m.result); }); ws.send(JSON.stringify({ id, method, params })); });
const js = async (f, a, sek) => { const c = typeof f === 'function' ? `(${f})(${a === undefined ? '' : JSON.stringify(a)})` : f, r = await cdp('Runtime.evaluate', { expression: c, awaitPromise: true, returnByValue: true, userGesture: true }, sek); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text); return r.result.value; };
const bis = async (f, sek = 60) => { for (let i = 0; i < sek * 2; i++) { try { const r = await js(f); if (r) return r; } catch (e) {} await warte(500); } throw new Error('Wartet vergeblich: ' + f); };
async function starten() {
  app = spawn(EXE, [], { stdio: 'ignore' });
  for (let i = 0; i < 90; i++) {
    try { const z = (await (await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(4000) })).json()).find(x => x.type === 'page' && !/^(devtools|about)/.test(x.url)); ws = new WebSocket(z.webSocketDebuggerUrl); await new Promise((ja, nein) => { ws.onopen = ja; ws.onerror = () => nein(new Error('keine Verbindung')); }); ws.onmessage = e => { const m = JSON.parse(e.data), f = offen.get(m.id); if (f) { offen.delete(m.id); f(m); } }; await js('1'); sag('  Seite: ' + z.url); return; } catch (e) { await warte(1000); }
  }
  for (const b of ['tasklist /FI "IMAGENAME eq servicemappe.exe"', 'tasklist /FI "IMAGENAME eq msedgewebview2.exe"', `netstat -ano | findstr ${PORT}`, `curl -s http://127.0.0.1:${PORT}/json`, 'reg query "HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\EdgeUpdate\\Clients\\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" /v pv']) { let t; try { t = execSync(b, { encoding: 'utf8', shell: 'cmd.exe', timeout: 20000 }); } catch (e) { t = 'Fehler ' + String(e.message).slice(0, 200); } sag('  > ' + b + '\n' + t.slice(0, 1500)); }
  throw new Error('Die App zeigt keine Seite' + (app.exitCode === null ? '' : ', beendet mit ' + app.exitCode));
}
const beenden = async () => { try { ws.close(); } catch (e) {} try { execSync(`taskkill /PID ${app.pid} /T /F`, { stdio: 'ignore' }); } catch (e) {} await warte(2500); };
const setz = (s, w) => js(([s, w]) => { const e = document.querySelector(s); e.focus(); e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [s, w]);
const klick = async s => { await bis(`[...document.querySelectorAll(${JSON.stringify(s)})].some(x=>x.offsetParent)`); await js(s => [...document.querySelectorAll(s)].filter(x => x.offsetParent)[0].click(), s); await warte(300); };
const anmelden = async () => { await bis("typeof DB!=='undefined'&&DB.bereit&&!!(document.querySelector('#pw')||{}).offsetParent", 90); await warte(1500); await setz('#pw', PW); await js("document.querySelector('[data-act=\"unlock\"]').click()"); await bis('Auth.unlocked', 120); await warte(1500); };
const dateien = o => existsSync(join(KOPIE, o)) ? readdirSync(join(KOPIE, o)).filter(n => statSync(join(KOPIE, o, n)).isFile()) : [];
const kopie = () => js("JSON.stringify({stand:KOP.stand,n:KOP.n,mb:Math.round(KOP.gr/1e5)/10,fotos:Array.from(DAT.da.values()).filter(m=>m.o).length,leer:LEER.n})");
const zahl = () => js("(async()=>[(await DB.all('cases')).length,(await DB.all('meta')).length,await DAT.lauf(idb=>dbAnfrage(idb.transaction('m','readonly').objectStore('m').count()))])()");
const SUMME = "(async()=>{var L=[];for(var a of recs('auftrag'))for(var x of a.anlagen||[]){var s=await datHolen(x.data);if(s)L.push(crc32(new TextEncoder().encode(s)))}L.sort((a,b)=>a-b);return L.reduce((h,x)=>(h*31+x)>>>0,0)+'/'+L.length+'/'+recs('auftrag').length})()";
const frei = () => { const s = statfsSync('C:\\'); return [Math.round(s.blocks * s.bsize / 1048576), Math.round(s.bavail * s.bsize / 1048576)]; };

// Fünfmal nacheinander sichern (mit eigenen Zeitstempeln, sonst hiessen die Dateien in derselben Minute gleich)
const AUTO = async () => { const alt = fnS, erg = []; let n = 0; fnS = () => alt() + '0' + n++; try { aubSetze({ g: 1, m: 0, w: 0, takt: 't' }); for (let i = 0; i < 5; i++) { const e = await aubLauf(['g'], true), s = aubStand('g'); erg.push([s.name || '', s.err || (e ? '' : 'nicht gelaufen'), s.bytes || 0]); if (document.querySelector('#scrim')) closeDialog(); } } finally { fnS = alt; aubSetze({ g: 0 }); } return erg; };

async function main() {
  sag('■ Erster Start'); await starten(); sag('  ' + await js('navigator.userAgent')); await bis("typeof Auth!=='undefined'&&!!document.querySelector('#sprOk')", 120);
  await js("document.querySelector('[data-spr=\"de\"]').click()"); await warte(300); await js("document.querySelector('#sprOk').click()"); await klick('[data-act="oeff-neu-team"]'); await bis("!!document.querySelector('#mkVor')");
  for (const [s, w] of [['#mkVor', 'Petra'], ['#mkNach', 'Muster'], ['#mkPw', PW], ['#mkPw2', PW]]) await setz(s, w); await klick('[data-act="mk-ok2"]'); await bis("!!document.querySelector('#rcOk')", 180); await klick('#rcOk'); await bis('Auth.unlocked'); await warte(3000); soll(true, 'Firma gegründet');
  await js("(()=>{if(document.querySelector('#scrim'))closeDialog()})()");
  sag('■ Automatisches Backup'); const ORT = join(process.env.USERPROFILE, 'Downloads', 'DavidsAPP'), rg = await js(AUTO, undefined, 600); sag('  ' + rg.map(x => x[0] + (x[1] ? ' ✗ ' + x[1] : '') + ` (${x[2]} Bytes)`).join(', ')); soll(rg.length === 5 && rg.every(x => x[0] && !x[1]), 'Fünfmal hintereinander gesichert');
  const lg = existsSync(ORT) ? readdirSync(ORT).sort() : []; sag('  ' + ORT + ': ' + lg.join(', ')); soll(lg.length === 3 && lg[2] === rg[4][0] && lg[0] === rg[2][0] && statSync(join(ORT, lg[2])).size === rg[4][2], 'Die drei neusten liegen im Ordner «Downloads/DavidsAPP», ältere hat die App weggeräumt');
  sag('■ Zweite Kopie'); await js(async n => { for (let i = 0; i < n; i += 5) { const A = []; for (let j = 0; j < 5; j++) { const b = new Uint8Array(150000); for (let o = 0; o < b.length; o += 65536) crypto.getRandomValues(b.subarray(o, Math.min(o + 65536, b.length))); A.push({ id: newId(), name: 'Foto ' + j, type: 'image/jpeg', at: Date.now(), data: 'data:image/jpeg;base64,' + b64e(b) }); } newRec('auftrag', { nr: 'F-' + i, art: 'reparatur', status: 'offen', docs: [], titel: 'Reparatur', anlagen: A }); } await Local.q; }, 300);
  for (let i = 0; i < 120 && !(await js("KOP.stand==='an'&&DAT.da.size===300&&Array.from(DAT.da.values()).every(m=>m.o)")); i++) await warte(1000); sag('  ' + await kopie()); const s0 = await js(SUMME); soll(/\/300\//.test(s0), '300 Fotos gespeichert: ' + s0);
  soll(dateien('').some(n => /^k\d+\.txt$/.test(n)) && dateien('dat').length === 300, `Im Ordner der App: ${dateien('').join(', ')} und ${dateien('dat').length} Fotos`);
  sag('■ Neu gestartet'); await beenden(); await starten(); await anmelden(); soll(await js(SUMME) === s0, 'Alles da'); for (let i = 0; i < 40 && !(await js("KOP.stand==='an'")); i++) await warte(500); sag('  ' + await kopie()); soll(await js("KOP.stand==='an'&&KOP.gen===1"), 'Kopie stimmt noch, nichts neu geschrieben');
  sag('■ Fast volles Laufwerk'); const [ges, fr] = frei(), grenze = Math.min(2048, ges * 0.1 | 0), e = await js("(async()=>{var e=await navigator.storage.estimate();return [await navigator.storage.persisted(),await navigator.storage.persist(),Math.round(e.usage/1048576)]})()"); sag(`  Laufwerk ${ges} MB, frei ${fr} MB, Grenze ${grenze} MB · bleibend ${e[0]}, auf Bitte ${e[1]}, belegt ${e[2]} MB`);
  const knapp = Math.max(6, Math.min(30, e[2] / 3 | 0)); let voll = 0;   // Füllen, bis knapp zu wenig frei ist, und nachregeln
  const fuellen = () => { const d = frei()[1] - (grenze - knapp); if (Math.abs(d) < 5) return; voll = Math.max(0, voll + d); rmSync(FUELL, { force: true }); execSync(`fsutil file createnew ${FUELL} ${voll * 1048576}`, { stdio: 'ignore' }); }; fuellen(); await warte(1500); fuellen(); sag('  Gefüllt: frei ' + frei()[1] + ' MB');
  const t0 = Date.now(); while (Date.now() - t0 < 520000 && !(await js('LEER.n'))) { await warte(10000); fuellen(); } await warte(3000); const n = await js('LEER.n'); sag(`  Nach ${(Date.now() - t0) / 1000 | 0} s: ${await kopie()} · Datensätze ${(await zahl()).join('/')} · frei ${frei()[1]} MB`); sag(n ? '  (Windows hat die Datenbank gelöscht)' : '  (Windows hat nichts gelöscht)'); soll(await js(SUMME) === s0, 'Alles da, auch die Fotos');
  if (!n) { sag('■ Von Hand geleert, während die App offen ist'); await cdp('Storage.clearDataForOrigin', { origin: await js('location.origin'), storageTypes: 'indexeddb' }); await bis('LEER.n>0', 30); await warte(2500); sag('  ' + await kopie()); soll(await js(SUMME) === s0, 'Alles zurückgeholt'); }
  await beenden(); rmSync(FUELL, { force: true }); await starten(); await anmelden(); soll(await js(SUMME) === s0, 'Nach einem Neustart alles da');
  sag('■ Datenbank gelöscht, während die App zu ist'); await js("localStorage.removeItem('davidsapp.leerAt')"); await warte(6000); /* sagt es höchstens alle vier Stunden */ await beenden(); const eb = join(process.env.LOCALAPPDATA, 'io.github.seededshee.servicemappe', 'EBWebView', 'Default', 'IndexedDB'); sag('  ' + eb + ' ' + existsSync(eb)); rmSync(eb, { recursive: true, force: true }); await starten(); await anmelden(); soll(await js(SUMME) === s0, 'Alles zurückgeholt'); await warte(3000); soll(/Speicher fast voll/.test(await js('document.body.innerText')), 'Die App sagt es');
  await beenden(); sag(schlecht ? 'NICHT IN ORDNUNG: ' + schlecht : 'Alles in Ordnung');
}
main().catch(e => { schlecht++; sag('ABGEBROCHEN: ' + (e && e.stack || e)); }).finally(() => { try { rmSync(FUELL, { force: true }); app && app.kill(); } catch (e) {} process.exit(schlecht ? 1 : 0); });
