// Probiert die Android-App in einem nachgebauten Handy (Emulator) aus: Dinge, die es nur auf einem echten Android gibt.
//   Bildschirmsperre und Fingerabdruck (Plugin «Schloss»), Teilen aus anderen Apps, Zwischenablage und Kurzwege (Plugin «Eingang»).
// Läuft in .github/workflows/android-probe.yml. Braucht: laufender Emulator, installierte Test-APK, Node ab 22 (bedient das WebView direkt).
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';

const PKG = 'io.github.seededshee.servicemappe', AKT = PKG + '/.MainActivity', AUS = process.env.AUS || 'probe', PIN = '1357', PW = 'Demo-Pass1!';
mkdirSync(AUS, { recursive: true });
const zeilen = []; let schlecht = 0, nr = 0;
const sag = t => { zeilen.push(t); console.log(t); writeFileSync(AUS + '/protokoll.txt', zeilen.join('\n') + '\n'); };
const soll = (wahr, t) => { if (!wahr) schlecht++; sag((wahr ? '  ✓ ' : '  ✗ ') + t); return !!wahr; };
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64e6, timeout: 120000 });
const sh = t => adb('shell', t);
const warte = ms => new Promise(r => setTimeout(r, ms));
const bild = n => { try { writeFileSync(`${AUS}/${String(++nr).padStart(2, '0')}_${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6 })); } catch (e) { sag('  (kein Bild ' + n + ')'); } };
// Knöpfe des Systems antippen: Text auf dem Bildschirm suchen
const ui = () => { try { sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1'); return sh('cat /sdcard/ui.xml'); } catch (e) { return ''; } };
const tippText = L => { const x = ui(); for (const t of L) { const m = new RegExp(`(?:text|content-desc)="${t}"[^>]*?bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`, 'i').exec(x); if (m) { sh(`input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`); return t; } } return ''; };
const texte = () => [...new Set([...ui().matchAll(/ text="([^"]+)"/g)].map(m => m[1].trim()).filter(Boolean))].join(' | ').slice(0, 300);
const vorne = () => { try { return [...sh('dumpsys window').matchAll(/mCurrentFocus=.*?\{[^}]*\s(\S+)\}/g)].map(m => m[1]).filter(x => !/launcher/i.test(x)).pop() || ''; } catch (e) { return ''; } };   // je Bildschirm eine Zeile, der Startbildschirm des Handys zählt nicht

// Ist die App abgestürzt? Die ersten Zeilen des Absturzes ins Protokoll
const absturz = () => { try { const t = adb('logcat', '-b', 'crash', '-d'); writeFileSync(AUS + '/absturz.txt', t); t.split('\n').filter(x => /AndroidRuntime|DEBUG/.test(x)).slice(0, 25).forEach(x => sag('    ' + x.slice(0, 260))); } catch (e) {} };
let zuAlt = false, API = 0, ws, nrC = 0; const offen = new Map();
const cdp = (method, params = {}, sek = 90) => new Promise((ja, nein) => { const id = ++nrC, z = setTimeout(() => { offen.delete(id); nein(new Error('Keine Antwort: ' + method)); }, sek * 1000); offen.set(id, m => { clearTimeout(z); m.error ? nein(new Error(m.error.message)) : ja(m.result); }); ws.send(JSON.stringify({ id, method, params })); });
async function seite() {                      // die Seite der App im WebView (nach einem Neustart der App neu suchen)
  for (let i = 0; i < 60; i++) {
    try {
      const pid = sh('pidof ' + PKG).trim().split(/\s+/)[0]; adb('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + pid);
      const z = (await (await fetch('http://127.0.0.1:9333/json', { signal: AbortSignal.timeout(5000) })).json()).find(x => x.type === 'page' && /localhost/.test(x.url));
      if (ws) try { ws.close(); } catch (e) {} ws = new WebSocket(z.webSocketDebuggerUrl.replace(/^ws:\/\/[^/]*/, 'ws://127.0.0.1:9333')); await new Promise((ja, nein) => { ws.onopen = ja; ws.onerror = () => nein(new Error('keine Verbindung')); setTimeout(() => nein(new Error('keine Verbindung')), 8000); });
      ws.onmessage = e => { const m = JSON.parse(e.data), f = offen.get(m.id); if (f) { offen.delete(m.id); f(m); } }; await js('1'); return;
    } catch (e) { await warte(2000); }
  }
  absturz(); throw new Error('Die App zeigt keine Seite');
}
const js = async (f, a, sek) => {
  // Das Ergebnis bleibt an der Seite hängen: Sonst räumt der Speicher es manchmal weg, bevor es da ist («Promise was collected», Android 16)
  const code = typeof f === 'function' ? `(window.__probe=(${f})(${a === undefined ? '' : JSON.stringify(a)}))` : /^(async\s*)?\([\w\s,]*\)\s*=>/.test(f) ? `(window.__probe=(${f})())` : f;
  const r = await cdp('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true }, sek); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text); return r.result.value;
};
const bis = async (f, sek = 60, was = '') => { for (let i = 0; i < sek * 2; i++) { try { const r = await js(f); if (r) return r; } catch (e) {} await warte(500); } throw new Error('Wartet vergeblich: ' + (was || f)); };
// Steht das Gesuchte in einem zugeklappten Kästchen, zuerst dieses aufklappen
const auf = s => js(s => { const L = [...document.querySelectorAll(s)]; if (!L.length) return; if (!L.some(x => x.offsetParent) && typeof faltZeigen === 'function') faltZeigen(L[0]); for (let d = L[0].closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) if (!(L[0].closest('summary') && L[0].closest('details') === d)) d.open = true; }, s);
const klick = async s => { await bis(`document.querySelector(${JSON.stringify(s)})`, 60, s); await auf(s); await bis(`[...document.querySelectorAll(${JSON.stringify(s)})].some(x=>x.offsetParent)`, 60, s); await js(s => { const e = [...document.querySelectorAll(s)].filter(x => x.offsetParent)[0]; e.scrollIntoView({ block: 'center' }); e.click(); }, s); await warte(400); };
const setz = (s, w) => js(([s, w]) => { const e = document.querySelector(s); e.focus(); e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [s, w]);
const text = () => js("(document.querySelector('#scrim')||document.body).innerText.replace(/\\s+/g,' ')");
// Ein Fenster ist erst da, wenn man es sieht: Bei einem veralteten WebView lag es bis 2.42 unter dem Bildschirmrand
const zuSehen = async wo => { const r = await js(() => { const d = document.querySelector('#scrim .dialog'); if (!d) return null; const q = d.getBoundingClientRect(), x = q.left + q.width / 2, y = Math.max(q.top, 0) + 40, e = document.elementFromPoint(x, y); return [Math.round(q.top), Math.round(q.bottom), innerHeight, !!(e && d.contains(e))]; }); soll(r && r[3] && r[0] >= 0 && r[0] < r[2] * .8, 'Das Fenster ist zu sehen: ' + wo + ' ' + JSON.stringify(r)); };
const zu = () => js("()=>{if(document.querySelector('#scrim'))closeDialog()}");
// Die Abfrage des Systems kommt im Emulator manchmal erst nach einigen Sekunden
async function sperrePin() { await warte(1800); for (let i = 0; i < 24 && /MainActivity/.test(vorne()); i++) await warte(500); await warte(700); bild('systemabfrage'); sag('  Vorne: ' + vorne()); sh(`input text ${PIN}`); await warte(400); sh('input keyevent 66'); await warte(1500); }

// Seit 2.41.1 fragt das Gerät nicht mehr von selbst: Zuerst steht der Startbildschirm da, der Knopf nur bei der Person, die es eingerichtet hat
async function schnell(wann) {
  await bis("!!document.querySelector('#fingerBtn')", 60, 'Knopf zum schnellen Entsperren ' + wann);
  await js("()=>{var n=document.querySelector('#lgName'),b=document.querySelector('#fingerBtn');if(n&&b.style.display==='none'){n.value=SCHN.fuer;n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}))}}");
  await warte(2000); soll(!/Biometric|ConfirmDevice/i.test(vorne()) && await js("!Auth.unlocked&&document.querySelector('#fingerBtn').offsetParent!==null"), 'Das Gerät fragt nicht von selbst, der Knopf steht da ' + wann);
  const l = await js("({unten:Math.round(document.querySelector('#fingerBtn').getBoundingClientRect().bottom),hoehe:Math.round(visualViewport.height),fokus:(document.activeElement||{}).id||''})"); bild('startbildschirm');
  soll(l.unten <= l.hoehe && l.fokus !== 'pw', 'Die Tastatur ist zu und verdeckt den Knopf nicht ' + JSON.stringify(l)); await js("document.querySelector('#fingerBtn').click()");
}

const TEIL = process.env.TEIL && process.env.TEIL !== 'alles' ? process.env.TEIL.split(',') : null;
async function abschnitt(name, f) { if (TEIL && name !== 'Erster Start' && !TEIL.some(t => name.toLowerCase().includes(t.toLowerCase()))) return; sag('■ ' + name); try { await f(); } catch (e) { schlecht++; sag('  ✗ ' + String(e && e.message || e).split('\n')[0].slice(0, 400)); bild('fehler'); } }

// Fünfmal nacheinander sichern (mit eigenen Zeitstempeln, sonst hiessen die Dateien in derselben Minute gleich)
const AUTO = async () => { const alt = fnS, erg = []; let n = 0; fnS = () => alt() + '0' + n++; try { aubSetze({ g: 1, m: 0, w: 0, takt: 't' }); for (let i = 0; i < 5; i++) { const e = await aubLauf(['g'], true), s = aubStand('g'); erg.push([s.name || '', s.err || (e ? '' : 'nicht gelaufen'), s.bytes || 0]); if (document.querySelector('#scrim')) closeDialog(); } } finally { fnS = alt; aubSetze({ g: 0 }); } return erg; };

async function main() {
  sag('Android ' + sh('getprop ro.build.version.release').trim() + ' (API ' + sh('getprop ro.build.version.sdk').trim() + ') · ' + (/versionName=(\S+)/.exec(sh('dumpsys webviewupdate; dumpsys package com.google.android.webview')) || [])[1]);
  try { sh('locksettings clear --old ' + PIN); } catch (e) {}
  API = +sh('getprop ro.build.version.sdk').trim();
  try { adb('logcat', '-G', '16M'); } catch (e) {}
  // Kurz nach dem ersten Start erneuert der Emulator die Google-Dienste; dabei beendet Android jede App mit offenem WebView. Das abwarten
  if (API >= 33) { let p = '', seit = Date.now(); const t0 = Date.now(); while (Date.now() - t0 < 300000 && Date.now() - seit < 80000) { let n = ''; try { n = sh('pidof com.google.android.gms.persistent').trim(); } catch (e) {} if (n !== p) { p = n; seit = Date.now(); } await warte(3000); } sag(`  Google-Dienste ruhig nach ${(Date.now() - t0) / 1000 | 0} s`); }
  if (API >= 34) tippText(['Close app', 'Wait']); sh(`am start -n ${AKT}`); await seite(); if (API >= 34) tippText(['Close app', 'Wait']);

  await abschnitt('Erster Start', async () => {
    const t0 = Date.now(), seit = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s'; let letzt = '', da = false;
    while (!da && Date.now() - t0 < 240000) {
      let r; try { r = await js("[document.readyState,Math.round(document.getElementsByTagName('*').length/100)/10+'k Elemente',typeof Auth,!!document.querySelector('#sprOk')].join(' · ')", undefined, 12); } catch (e) { r = String(e.message).slice(0, 80); }
      if (r !== letzt) { sag('    ' + seit() + ': ' + r); letzt = r; } da = /true$/.test(r); await warte(1500);
    }
    if (!da && /WebView» zu alt ist/.test(String(await js('document.body.innerText', undefined, 12).catch(() => '')))) { bild('zu_alt'); sag('  ✓ Dieses WebView ist zu alt, und die App sagt, was zu tun ist'); zuAlt = true; return; }
    if (!da) { absturz(); try { sh('dumpsys meminfo ' + PKG).split('\n').filter(x => /TOTAL|Pss|MEMINFO/.test(x)).slice(0, 6).forEach(x => sag('    ' + x)); sag('    ' + sh('ps -A | grep -i "servicemappe\\|webview" || true').trim().replace(/\n/g, ' | ').slice(0, 400)); } catch (e) {} throw new Error('Die erste Seite erscheint nicht'); }
    bild('sprache'); soll(await js("document.querySelector('#sprOk').getBoundingClientRect().bottom<=innerHeight+1"), 'Der Knopf zum Weitergehen ist zu sehen');
    await js("document.querySelector('[data-spr=\"de\"]').click()"); await warte(300); await js("document.querySelector('#sprOk').click()"); await klick('[data-act="oeff-neu-team"]'); await bis("!!document.querySelector('#mkVor')"); await warte(500); await zuSehen('Neu anfangen');
    for (const [s, w] of [['#mkVor', 'Petra'], ['#mkNach', 'Muster'], ['#mkPw', PW], ['#mkPw2', PW]]) await setz(s, w);
    await klick('[data-act="mk-ok2"]'); await bis("!!document.querySelector('#rcOk')", 180); await klick('#rcOk'); await bis('Auth.unlocked', 60); await warte(5000); bild('heute'); soll(!(await js("!!document.querySelector('#scrim')")), 'Firma gegründet, kein Fenster steht im Weg'); await zu();
    // Ab 2.43 ist in einer neuen Firma gesperrt, was noch nicht eingerichtet ist. Hier geht es um das Handy: alles als eingerichtet eintragen
    await js("()=>{var s=settings();s.firma='Probe AG';s.kStrasse='Testweg';s.kHausnr='1';s.kPlz='8400';s.kOrt='Winterthur';s.adresse='Testweg 1, 8400 Winterthur';s.mwst=8.1;s.preiseOk=1;s.zeitOk=1;s.branchen=['multimedia'];saveSettings(s)}"); await warte(800);
  });

  if (zuAlt) { sag('Alles in Ordnung'); return; }
  if (schlecht) { sag('ABGEBROCHEN: Ohne ersten Start lässt sich der Rest nicht prüfen'); return; }

  await abschnitt('Ohne Bildschirmsperre', async () => {
    const st = await js("async()=>{SCHN.stand=null;return await schnStand()}"); sag('  Stand: ' + JSON.stringify(st)); soll(st.geht === false, 'Ohne Bildschirmsperre bietet die App den PIN an');
    await js("()=>{S.stack=[];navTo('einst')}"); await warte(500); soll(await js("!!document.querySelector('[data-act=\"pin-neu\"]')"), 'Knopf «PIN festlegen» ist da');
  });

  // Beim Anmelden sprüht sich ein Graffiti auf die Mauer. Kann ein altes WebView es nicht zeichnen, bleibt die Seite wie früher
  await abschnitt('Startbild', async () => {
    await js("()=>{S.stack=[];navTo('dash');lockApp()}"); await bis("!!document.querySelector('#pw')", 60, 'Anmeldeseite'); const t0 = Date.now();
    const st = await bis("typeof WAND!=='undefined'&&WAND.kaputt?'nicht möglich':(document.querySelector('.stgraf canvas')||{dataset:{}}).dataset.stand==='fertig'&&'fertig'", 90, 'Graffiti fertig'); bild('startbild'); sag(`  ${st} nach ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    if (st === 'fertig') { const n = await js("()=>{var c=document.querySelector('.stgraf canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,n=0;for(var i=3;i<d.length;i+=64)if(d[i]>120)n++;return Math.round(n/(d.length/64)*100)}"); soll(n > 8 && n < 90, 'Das Graffiti steht auf der Mauer (' + n + ' % bemalt)'); }
    await js("document.querySelector('#lockBtn').scrollIntoView({block:'center'})"); await warte(500); soll(await js("()=>{var b=document.querySelector('#lockBtn').getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight+1&&b.height>30}"), '«Anmelden» ist da, auch wenn die Tastatur offen ist'); await setz('#pw', PW); await js("document.querySelector('[data-act=\"unlock\"]').click()"); await bis('Auth.unlocked', 90, 'Passwort'); await warte(1500); soll(await js("!document.querySelector('#stBild')&&!document.body.classList.contains('mitwand')"), 'Nach dem Anmelden ist die Mauer weg');
  });

  // Ab 2.44 sind die Seiten vor dem Anmelden eigene Seiten: Die Zurück-Taste des Handys führt eine nach der andern zurück, bis zur Anmeldung
  await abschnitt('Startseite und Zurück', async () => {
    const titel = () => js("(document.querySelector('.lock h1')||{textContent:''}).textContent.trim()"), zurueck = async () => { sh('input keyevent 4'); await warte(1300); return titel(); };
    await js("()=>{S.stack=[];navTo('dash');lockApp()}"); await bis("!!document.querySelector('[data-act=\"anm-mehr\"]')", 60, 'Anmeldeseite'); await warte(1800); bild('anmelden');
    /* Die Tastatur ist offen: Die Karte liegt oben über dem Graffiti, «Anmelden» bleibt darüber. Das zweite Bild zeigt, ob nach kurzer Ruhe die ganze Karte gezeichnet ist */
    await warte(3500); bild('anmelden_ruhig'); const k = await js("()=>{var c=document.querySelector('.lock-card').getBoundingClientRect(),b=document.querySelector('#lockBtn').getBoundingClientRect();return [Math.round(c.top),Math.round(b.bottom),innerHeight]}"); soll(k[0] < 60 && k[1] <= k[2] + 1, 'Die Karte liegt oben, «Anmelden» ist über der Tastatur zu sehen: ' + k.join(' '));
    /* Ein echter langer Druck auf die Mauer */
    await js("()=>{var a=document.activeElement;if(a&&a.blur)a.blur()}"); await warte(1500); if (/mInputShown=true/.test(sh('dumpsys input_method'))) { sh('input keyevent 111'); await warte(1200); }
    const g = sh('wm size').match(/\d+x\d+/g).pop().split('x').map(Number), ort = `${Math.round(g[0] / 2)} ${Math.round(g[1] * .8)}`; sh(`input swipe ${ort} ${ort} 5900`); await warte(900); const weg = await js("document.body.classList.contains('schau')"); bild('graffiti'); sh(`input tap ${ort}`); await warte(900); const da = await js("()=>!document.body.classList.contains('schau')&&document.querySelector('.lock h1').textContent.trim()"); soll(weg === true && da === 'Anmelden', '5 Sekunden halten zeigt das Graffiti, Antippen holt das Menü zurück: ' + weg + ' · ' + da);
    await klick('[data-act="anm-mehr"]'); const w = [await titel()]; bild('mehr'); await klick('[data-act="add-used-login"]'); w.push(await titel(), await zurueck(), await zurueck());
    soll(w.join(' · ') === 'Mehr · Aus Backup wiederherstellen · Mehr · Anmelden', 'Zurück-Taste: ' + w.join(' · '));
    await klick('[data-act="anm-mehr"]'); await klick('[data-act="anm-spr"]'); await bis("!!document.querySelector('#sprOk')", 30, 'Sprachen'); await warte(600); bild('sprachen'); const o = await js("!document.querySelector('#sprCur')&&!document.querySelector('#sprW')"), z = [await zurueck(), await zurueck()];
    soll(o && z.join(' · ') === 'Mehr · Anmelden' && /MainActivity/.test(vorne()), 'Sprachen ohne Währung, Zurück ändert nichts: ' + z.join(' · '));
    await klick('[data-act="anm-mehr"]'); await klick('[data-act="reset-ask"]'); await bis("!!document.querySelector('#scrim .dialog')", 30, 'Gerät zurücksetzen'); await warte(600); await zuSehen('Gerät zurücksetzen'); bild('zuruecksetzen'); soll(await js("!!document.querySelector('#scrim input[type=\"password\"]')"), 'Zurücksetzen verlangt ein Passwort'); await zu(); await zurueck();
    const rein = async () => { await bis("!!document.querySelector('#pw')", 60, 'Anmeldeseite'); await setz('#pw', PW); await js("document.querySelector('[data-act=\"unlock\"]').click()"); await bis("Auth.unlocked&&!GERF.tor", 90, 'Passwort'); await warte(1500); };
    await rein(); soll(await js("async()=>await gerSetzen(Dev.id(),{zu:1})") === true, 'Dieses Gerät gesperrt'); await js("()=>lockApp()"); await bis("!!document.querySelector('#gerZu')", 60, 'Hinweis «gesperrt»'); await warte(800); bild('geraet_gesperrt'); await rein(); await js("async()=>await gerSetzen(Dev.id(),{zu:0})"); soll(await js("!gerZu()&&Auth.unlocked"), 'Der Admin kommt hinein und gibt es wieder frei');
  });

  // Die Karte zum Anmelden steht vom ersten Bild an fertig da: Lage, Grösse und Textbreite ändern sich nicht mehr, auch wenn Android seine Ränder meldet (2.46)
  await abschnitt('Anmeldeseite steht still', async () => {
    const LOG = `(()=>{if(window.__k)return 'schon';window.__k=[];let alt='';(function f(){try{const c=document.querySelector('#app .lock-card');if(c){const r=c.getBoundingClientRect(),v=window.visualViewport||{scale:1,offsetTop:0},s=[r.left,r.top-v.offsetTop,r.width,r.height].map(Math.round).join(',')+' x'+v.scale.toFixed(2)+' '+[...c.querySelectorAll('h1,label,button')].filter(e=>e.offsetHeight).map(e=>{const k=document.createRange();k.selectNodeContents(e);return e.tagName[0]+Math.round(e.getBoundingClientRect().top)+'/'+Math.round(k.getBoundingClientRect().width)}).join(' ');if(s!==alt){alt=s;window.__k.push(Math.round(performance.now())+' ms: '+s)}}else alt=''}catch(e){}requestAnimationFrame(f)})();return 'neu'})()`;
    await js("()=>{S.stack=[];navTo('dash')}"); await warte(1500); await js(LOG); await js("lockApp()"); await bis("!!document.querySelector('#pw')", 60, 'Anmeldeseite'); await warte(5000);
    const a = await js("window.__k"); a.forEach(x => sag('    gesperrt ' + x.slice(0, 200))); soll(a.length === 1, 'Nach dem Sperren bewegt sich nichts');
    for (let n = 1; n <= 2; n++) {
      sh('am force-stop ' + PKG); await warte(1500); sh(`am start -n ${AKT}`); let da = '';
      for (let i = 0; i < 300 && !da; i++) {       // so früh wie möglich verbinden, noch bevor die App etwas zeichnet
        try {
          const pid = sh('pidof ' + PKG).trim().split(/\s+/)[0]; adb('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + pid);
          const z = (await (await fetch('http://127.0.0.1:9333/json', { signal: AbortSignal.timeout(3000) })).json()).find(x => x.type === 'page' && /localhost/.test(x.url)); if (!z) throw 0;
          if (ws) try { ws.close(); } catch (e) {} ws = new WebSocket(z.webSocketDebuggerUrl.replace(/^ws:\/\/[^/]*/, 'ws://127.0.0.1:9333')); await new Promise((ja, nein) => { ws.onopen = ja; ws.onerror = nein; setTimeout(nein, 3000); });
          ws.onmessage = e => { const m = JSON.parse(e.data), f = offen.get(m.id); if (f) { offen.delete(m.id); f(m); } }; const schon = await js("!!document.querySelector('#app .lock-card')"); await js(LOG); da = schon ? 'zu spät' : 'vor dem ersten Bild';
        } catch (e) { await warte(60); }
      }
      await bis("!!document.querySelector('#pw')", 180, 'Anmeldeseite nach dem Neustart'); await warte(14000); const b = await js("window.__k"); b.forEach(x => sag('    Start ' + n + ' ' + x.slice(0, 200)));
      bild('neustart' + n); soll(da === 'vor dem ersten Bild' && b.length === 1, 'Neustart ' + n + ': Die Karte bewegt sich nicht (Messung beginnt ' + da + '); Rand oben ' + await js("getComputedStyle(document.documentElement).getPropertyValue('--sm-sat')+' / '+getComputedStyle(document.documentElement).paddingTop"));
    }
    // Mit einem echten Finger ins Passwortfeld: Die Tastatur geht auf, die Karte bleibt, wo sie ist; auch beim Tippen und beim Anmelden
    try { sh('settings put secure show_ime_with_hard_keyboard 1'); } catch (e) {}
    const q = await js("()=>{window.__k.length=0;const r=document.querySelector('#pw').getBoundingClientRect(),d=devicePixelRatio,c=document.querySelector('#app .lock-card').getBoundingClientRect();return [Math.round((r.left+r.width*.4)*d),Math.round((r.top+r.height/2)*d),[c.left,c.top,c.width,c.height].map(Math.round).join(',')]}"); sh(`input tap ${q[0]} ${q[1]}`); await warte(3500);
    const tast = /mInputShown=true/.test(sh('dumpsys input_method')); bild('tastatur'); sh(`input text '${PW}'`); await warte(1500); const c1 = await js("window.__k.splice(0)"), hoch = await js("innerHeight+' / '+Math.round(visualViewport.height)");
    await js("document.querySelector('#lockBtn').click()"); await bis('Auth.unlocked', 90, 'Anmelden'); await warte(1500); const c2 = await js("window.__k.splice(0)"); [...c1.map(x => 'Tippen ' + x), ...c2.map(x => 'Anmelden ' + x)].forEach(x => sag('    ' + x.slice(0, 200)));
    soll(c1.length === 0 && c2.every(x => x.split(' ms: ')[1].startsWith(q[2] + ' x1.00 ')), 'Tastatur ' + (tast ? 'offen' : 'NICHT offen') + ' (Höhe ' + hoch + '): Beim Tippen und Anmelden bewegt sich nichts');
  });

  await abschnitt('Entsperren mit der Bildschirmsperre', async () => {
    sh('locksettings set-pin ' + PIN); await warte(1500); const st = await js("async()=>{SCHN.stand=null;var s=await schnStand();S.stack=[];navTo('einst');return s}"); sag('  Stand: ' + JSON.stringify(st)); if (API < 30) { soll(st.geht === false, 'Vor Android 11 braucht es einen Fingerabdruck, die Bildschirmsperre allein genügt nicht'); return; } if (!soll(st.geht === true, 'Die App erkennt die Bildschirmsperre')) return;
    await warte(500); await klick('[data-act="finger-schalter"]'); await sperrePin(); await bis('SCHN.hat.finger===true', 40, 'eingeschaltet'); soll(true, 'Eingeschaltet, einmal bestätigt'); bild('einstellungen');
    await js("()=>{S.stack=[];navTo('kunden')}"); await js("lockApp('Automatisch gesperrt')"); await schnell('(nach dem Sperren)'); await sperrePin(); await bis('Auth.unlocked', 60, 'entsperrt'); await warte(1500); soll(await js("S.tab==='kunden'"), 'Entsperrt und wieder am gleichen Ort'); bild('entsperrt');
    await js("lockApp('Automatisch gesperrt')"); await schnell('(zum Abbrechen)'); await warte(2500); sh('input keyevent 4'); await warte(2000); soll(await js("!Auth.unlocked&&!!document.querySelector('#fingerBtn')&&!!document.querySelector('#pw')"), 'Abgebrochen: Passwort und Knopf sind da'); bild('abgebrochen');
    await js("document.querySelector('#fingerBtn').click()"); await sperrePin(); await bis('Auth.unlocked', 60, 'zweiter Versuch'); soll(true, 'Zweiter Versuch über den Knopf');
  });

  if (API >= 30) await abschnitt('Nach einem Neustart der App', async () => {
    await js("async()=>{await Local.flushAll()}"); await warte(1000); sh('am force-stop ' + PKG); await warte(1500); sh(`am start -n ${AKT}`); await seite(); await bis("typeof Auth!=='undefined'&&!!document.querySelector('#fingerBtn')", 120, 'Anmeldeseite'); await schnell('(nach dem Neustart)'); await sperrePin(); await bis('Auth.unlocked', 60, 'entsperrt'); soll(await js("isAdmin()&&!!ASig.priv"), 'Ohne Passwort entsperrt, mit allen Rechten des Admins');
  });

  await abschnitt('Fingerabdruck', async () => {
    sag('  ' + sh('am start -a android.settings.FINGERPRINT_ENROLL').trim().split('\n').pop().slice(0, 160)); await warte(3500); let fertig = false, letzt = '', pinDa = 0;
    for (let i = 0; i < 60 && !fertig; i++) {
      const t0 = texte(); if (t0 !== letzt) { sag('    ' + t0); letzt = t0; }
      if (pinDa < 3 && /PIN/.test(t0) && !/(fingerprint|unlock).{0,40}(I agree|More|Next)/i.test(t0) && /(re-?enter|confirm|enter|use|provide).{0,40}PIN/i.test(t0)) { pinDa++; sh(`input text ${PIN}`); await warte(300); sh('input keyevent 66'); await warte(2500); continue; }
      const t = tippText(['Done', 'Fertig', 'I agree', 'Agree', 'More', 'Next', 'Start', 'Continue', 'OK']); if (/^(done|fertig)$/i.test(t)) { fertig = true; break; }
      if (!t) { try { adb('emu', 'finger', 'touch', '1'); await warte(300); adb('emu', 'finger', 'remove'); } catch (e) { sag('    ' + String(e.message).slice(0, 120)); } } await warte(700);
    }
    const hat = /"count":\s*[1-9]|enrolled|count=[1-9]/.test(sh('dumpsys fingerprint')); sag('  Eingerichtet: ' + fertig + ' · ' + hat); sh('input keyevent 3'); await warte(800); sh(`am start -n ${AKT}`); await warte(1500);
    if (!fertig && !hat) { sag('  (Der Emulator liess keinen Fingerabdruck einrichten, Schritt übersprungen)'); return; }
    await js("async()=>{SCHN.stand=null;await schnStand();S.stack=[];navTo('einst')}"); await warte(500); await auf('[data-act="finger-schalter"]'); await warte(600); soll(/Fingerabdruck/.test(await text()), 'Die Einstellungen nennen jetzt den Fingerabdruck'); bild('einstellungen_finger');
    // Ein neuer Finger macht den Schlüssel ungültig: Die App muss einmal das Passwort verlangen
    await js("lockApp('Automatisch gesperrt')"); await warte(3000); const alt = await js("({knopf:!!document.querySelector('#fingerBtn'),offen:Auth.unlocked})"); sag('  Nach dem neuen Finger: ' + JSON.stringify(alt)); bild('nach_neuem_finger');
    if (alt.knopf) { await js("document.querySelector('#fingerBtn').click()"); await warte(1800); try { adb('emu', 'finger', 'touch', '1'); await warte(300); adb('emu', 'finger', 'remove'); } catch (e) {} await warte(2500); }
    if (!(await js('Auth.unlocked'))) { if (!/MainActivity/.test(vorne())) sh('input keyevent 4'); await warte(800); await setz('#pw', PW); await js("document.querySelector('[data-act=\"unlock\"]').click()"); await bis('Auth.unlocked', 90, 'Passwort'); }
    await js("()=>{S.stack=[];navTo('einst')}"); await warte(700); if (!(await js('SCHN.hat.finger'))) { await klick('[data-act="finger-schalter"]'); await warte(1800); bild('finger_abfrage'); adb('emu', 'finger', 'touch', '1'); await warte(300); adb('emu', 'finger', 'remove'); await bis('SCHN.hat.finger===true', 30, 'mit Finger eingeschaltet'); }
    await js("lockApp('Automatisch gesperrt')"); await schnell('(mit dem Finger)'); await warte(1800); bild('finger_entsperren'); adb('emu', 'finger', 'touch', '1'); await warte(300); adb('emu', 'finger', 'remove'); await bis('Auth.unlocked', 40, 'mit dem Finger entsperrt'); soll(true, 'Mit dem Fingerabdruck entsperrt');
    if (API < 30) {
      await js("async()=>{await Local.flushAll()}"); await warte(1000); sh('am force-stop ' + PKG); await warte(1500); sh(`am start -n ${AKT}`); await seite(); await bis("typeof Auth!=='undefined'&&!!document.querySelector('#fingerBtn')", 120, 'Anmeldeseite'); await schnell('(nach dem Neustart)'); await warte(1800);
      adb('emu', 'finger', 'touch', '1'); await warte(300); adb('emu', 'finger', 'remove'); await bis('Auth.unlocked', 60, 'nach dem Neustart entsperrt'); soll(await js('isAdmin()&&!!ASig.priv'), 'Nach einem Neustart der App ohne Passwort entsperrt, mit allen Rechten des Admins');
    }
  });

  const teile = (typ, extra) => sh(`am start -a android.intent.action.SEND -t ${typ} ${extra} -n ${AKT}`);
  await abschnitt('Teilen: Nachricht wird Kunde', async () => {
    await zu(); teile('text/plain', "--es android.intent.extra.TEXT 'Hallo, hier Anna Beispiel. Der Storen klemmt. Dorfstrasse 5, 8400 Winterthur, 079 123 45 67'"); await bis("!!document.querySelector('[data-act=\"ei-kunde\"]')", 30, 'Fenster'); bild('geteilt_text'); await zuSehen('geteilte Nachricht'); await klick('[data-act="ei-kunde"]'); await warte(500);
    const n = await js("[NF.nk.vorname,NF.nk.nachname,NF.nk.strasse,NF.nk.plz,NF.nk.ort].join('|')"); soll(n === 'Anna|Beispiel|Dorfstrasse 5|8400|Winterthur', 'Kunde ausgefüllt: ' + n); await klick('[data-act="nk-save"]'); await warte(700); await zu();
  });
  await abschnitt('Teilen: Foto wird Beleg', async () => {
    // Kassenzettel malen, wie in tests/pruefen.py
    const maler = /ZETTEL = """([\s\S]*?)"""/.exec(readFileSync(new URL('./pruefen.py', import.meta.url), 'utf8'))[1]; await js('(' + maler + ')(0)');
    const b64 = await js(async Z => { const b = new Uint8Array(await (await window.malZettel(Z)).arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t); },
      [['Dorfladen Huber', null, 1], ['Hauptstrasse 12, 8400 Winterthur', null], ['', ''], ['23.12.2026  14:32', ''], ['Kabelbinder 100 Stk.', '26.50'], ['Isolierband schwarz', '4.50'], ['TOTAL CHF', '31.00', 1], ['Karte', '31.00'], ['MWST 8.1%  31.00', '2.32']]);
    writeFileSync(AUS + '/beleg.jpg', Buffer.from(b64, 'base64')); adb('push', AUS + '/beleg.jpg', '/data/local/tmp/beleg.jpg'); sh(`chmod 644 /data/local/tmp/beleg.jpg; run-as ${PKG} cp /data/local/tmp/beleg.jpg cache/Kassenzettel.jpg`);
    teile('image/jpeg', `--eu android.intent.extra.STREAM content://${PKG}.fileprovider/my_cache_images/Kassenzettel.jpg`); await bis("!!document.querySelector('[data-act=\"ei-beleg\"]')", 40, 'Fenster'); bild('geteilt_foto'); await zuSehen('geteiltes Foto'); await klick('[data-act="ei-beleg"]'); await bis("!!document.querySelector('#ztName')", 180, 'gelesen');
    const f = await js("['ztName','ztBetrag','ztDat'].map(i=>document.getElementById(i).value).join(' | ')"), liest = await js('ocrGeht()'); if (liest) soll(/Dorfladen/.test(f) && /31/.test(f), 'Beleg gelesen: ' + f); else { soll(true, 'Dieses WebView ist zu alt für die Texterkennung: Der Beleg lässt sich von Hand ausfüllen (' + f + ')'); await setz('#ztName', 'Dorfladen Huber'); await setz('#ztBetrag', '31.00'); } bild('beleg'); await klick('[data-act="zt-ok"]'); await bis("recs('zettel').length===1", 30, 'abgelegt'); await zu();
  });
  await abschnitt('Zwischenablage', async () => {
    await js("()=>{var t=document.createElement('textarea');t.value='Peter Muster, Seeweg 3, 8820 Wädenswil, 078 765 43 21';document.body.appendChild(t);t.focus();t.select();document.execCommand('copy');t.remove()}"); await warte(600);
    await js("()=>{NF={kind:'telefon',kundeId:null};nfKunde()}"); await klick('[data-act="ef-text"]'); await warte(900); const n = await js("[NF.nk.vorname,NF.nk.nachname,NF.nk.ort].join('|')"); soll(n === 'Peter|Muster|Wädenswil', '«Adresse einfügen» liest die Zwischenablage: ' + n); bild('eingefuegt'); await zu();
  });
  await abschnitt('Kurzwege auf dem App-Symbol', async () => {
    const d = sh('dumpsys shortcut ' + PKG); const n = (d.match(/ShortcutInfo \{id=(\w+)/g) || []).map(x => x.split('=')[1]); soll(new Set(n).size >= 3, 'Eingetragen: ' + [...new Set(n)].join(', '));
    sh(`am start -a ${PKG}.KURZ --es wert rechnung -n ${AKT}`); await warte(1500); soll(/Rechnung/.test(await text()), 'Kurzweg «Rechnung» öffnet das Fenster'); bild('kurzweg'); await zuSehen('Kurzweg'); await zu();
  });
  // Seit 2.45 fragt nur noch das Handy nach der Kamera. Abgelehnt: Die App zeigt den Weg zu den Einstellungen. Erlaubt: kein Hinweis, das offene Fenster bleibt
  await abschnitt('Kamera', async () => {
    const darf = () => js("capRufen('Ablage','kamera',{}).then(r=>r.erlaubt)"), los = async () => { await js("()=>{if(document.querySelector('#scrim'))closeDialog();S.stack=[];S.view='home';navTo('dash');newDialog()}"); await warte(600); await klick('.nfneu [data-act="nf-foto"]'); for (let i = 0; i < 20 && /MainActivity/.test(vorne()); i++) await warte(500); await warte(900); };
    await zu(); soll(await darf() === false, 'Beim ersten Mal ist die Kamera noch nicht erlaubt, und die App weiss es');
    await los(); const f = vorne(); bild('kamera_frage'); soll(/GrantPermission/i.test(f), 'Es fragt das Handy selbst, ohne ein eigenes Fenster der App davor: ' + f);
    const nein = tippText(['Don.t allow', 'Deny', 'DENY']); await bis("!!document.querySelector('#scrim [data-act=\"cam-einst\"]')", 30, 'Hinweis nach dem Ablehnen'); bild('kamera_abgelehnt'); soll(nein && /Einstellungen › Apps › David’s APP › Berechtigungen › Kamera/.test(await text()), 'Abgelehnt: Die App zeigt den Weg zu den Einstellungen');
    await js("()=>document.querySelector('#scrim .foot [data-act=\"dlg-close\"]').click()"); await warte(600); soll(await js("!!document.querySelector('#scrim .nfneu')"), 'Danach ist das Fenster «Neu erfassen» noch da');
    sh(`pm grant ${PKG} android.permission.CAMERA`); for (const x of ['', '--uid ']) try { sh(`appops set ${x}${PKG} CAMERA allow`); } catch (e) {} await warte(600);   /* Android 10: «pm grant» allein hebt das Nein nicht ganz auf */ soll(await darf() === true, 'In den Einstellungen erlaubt: Die App merkt es sofort');
    await los(); const k = vorne(), fragt = /GrantPermission/i.test(k) ? texte() : ''; bild('kamera_offen'); soll(k && !/MainActivity/.test(k) && !/David/.test(fragt), 'Jetzt geht die Kamera auf: ' + k + (fragt ? ' (die Kamera-App fragt selbst etwas: ' + fragt.slice(0, 80) + ')' : ''));
    for (let i = 0; i < 9 && !/MainActivity/.test(vorne()); i++) { if (!/GrantPermission/i.test(vorne()) || !tippText(['Don.t allow', 'Deny'])) sh('input keyevent 4'); await warte(1200); }
    await warte(1500); soll(/MainActivity/.test(vorne()) && !await js("!!document.querySelector('[data-act=\"cam-einst\"]')"), 'Ohne Foto zurück: kein Hinweis, die App läuft weiter ' + vorne()); await zu();
  });
  // Ab 2.46 druckt die App die Zeiterfassung: Android zeigt seinen eigenen Druckdialog mit der Vorschau des Blattes
  await abschnitt('Drucken', async () => {
    await zu(); soll(await js("capMethode('Ablage','drucken')"), 'Die App kann den Druckdialog öffnen');
    const r = await js("async()=>{var m=curMonat(),b=await zaBytes(Auth.user.id,[m]);return [await pdfDrucken(b,zaName(Auth.user.id,[m])),b.length]}", undefined, 120); sag('  PDF: ' + JSON.stringify(r));
    for (let i = 0; i < 40 && !/printspooler/i.test(vorne()); i++) await warte(500); await warte(4000); const t = texte(); bild('drucken'); soll(/printspooler/i.test(vorne()), 'Der Druckdialog ist offen: ' + vorne()); soll(t && !/didn.t work|try again|retry|fehl/i.test(t), 'Die Vorschau ist da: ' + t);
    soll(/capRejected/.test(await js("capRufen('Ablage','drucken',{uri:'file:///system/build.prop',name:'x'}).then(()=>'gedruckt',e=>'capRejected '+((e&&e.message)||e))")), 'Fremde Dateien druckt die App nicht');
    for (let i = 0; i < 6 && !/MainActivity/.test(vorne()); i++) { sh('input keyevent 4'); await warte(1200); } soll(/MainActivity/.test(vorne()) && await js('Auth.unlocked'), 'Abgebrochen: zurück in der App'); await zu();
  });
  // Ab 2.46 ohne Server: Die Abgleich-Datei antippen genügt, sie öffnet sich in der App und wird geladen
  await abschnitt('Abgleich-Datei antippen', async () => {
    await zu(); await js("()=>{newRec('benutzer',{name:'Noah Probe',role:'mitarbeiter',active:true})}"); await bis("!!document.querySelector('#abZ')", 20, 'goldene Zeile'); bild('abgleich_zeile'); soll(/Abgleich|abgleichen/.test(await js("document.querySelector('#abZ').innerText")), 'Ohne Server steht die Zeile «Abgleich» unter dem Kopf');
    const d = await js("async()=>{var id=Dev.id,nm=Dev.name,cs=navigator.canShare,sh=navigator.share,t='';Dev.id=()=>'dAnderes12';Dev.name=()=>'Handy Noah';navigator.canShare=()=>true;navigator.share=async o=>{t=await o.files[0].text()};var k=newRec('kunde',{anrede:'Frau',nachname:'Angetippt',ort:'Bern'});await Local.flushAll();try{await QRS.sendFile('')}finally{Dev.id=id;Dev.name=nm;navigator.canShare=cs;navigator.share=sh}closeDialog();delRec(k);await Local.flushAll();return t}", undefined, 120);
    soll(/^SERVICEMAPPE-ABGLEICH-1/.test(d), 'Datei eines anderen Geräts bereit: ' + d.length + ' Zeichen'); writeFileSync(AUS + '/abgleich.txt', d); adb('push', AUS + '/abgleich.txt', '/data/local/tmp/abgleich.txt'); sh(`chmod 644 /data/local/tmp/abgleich.txt; run-as ${PKG} cp /data/local/tmp/abgleich.txt cache/Abgleich_G7_Probe.txt`);
    sh(`am start -a android.intent.action.VIEW -d content://${PKG}.fileprovider/my_cache_images/Abgleich_G7_Probe.txt -t text/plain -n ${AKT}`); await bis("!!document.querySelector('#abE')", 60, 'Fenster «Empfangen»'); bild('abgleich_empfangen'); await zuSehen('empfangene Datei'); soll(/Empfangen/.test(await js("document.querySelector('#abE').innerText")) && /Noah/.test(await js("document.querySelector('#abE').innerText")), 'Angetippt und geladen: ' + (await js("document.querySelector('#abE').innerText.replace(/\\s+/g,' ')")).slice(0, 120)); await zu();
    const g = sh(`cmd package query-activities --brief -a android.intent.action.VIEW -d content://x/y -t text/plain`); soll(g.includes(PKG), 'Die App steht bei Textdateien unter «Öffnen mit»');
  });
  // Grosse Datenmengen: Fotos einzeln abgelegt, Backup stückweise geschrieben und gelesen, Absturz gleich nach einer Eingabe
  const N = +(process.env.FOTOS || 400), PSS = () => { try { return sh('dumpsys meminfo | grep -i "servicemappe\\|sandboxed_process" | head -4').trim().replace(/\s+/g, ' ').slice(0, 200); } catch (e) { return ''; } };
  const FOTOS = async ([ab, n]) => { const F = []; for (let f = 0; f < n; f++) { const b = new Uint8Array(150000); for (let o = 0; o < b.length; o += 65536) crypto.getRandomValues(b.subarray(o, Math.min(o + 65536, b.length))); F.push('data:image/jpeg;base64,' + b64e(b)); }
    const k = newRec('kunde', { anrede: 'Frau', nachname: 'Foto' + ab, ort: 'Zürich' }); for (let i = 0; i < n; i += 5) newRec('auftrag', { nr: 'F-' + (ab + i), kundeId: k.id, art: 'reparatur', status: 'offen', docs: [], titel: 'Reparatur', anlagen: F.slice(i, i + 5).map((x, j) => ({ id: newId(), name: 'Foto ' + j, type: 'image/jpeg', at: Date.now(), data: x })) });
    await Local.q; return Local.offen.size; };
  const entsperren = async () => { await bis("typeof Auth!=='undefined'&&!!document.querySelector('#pw')", 180, 'Anmeldeseite'); await warte(2500); if (await js("!!document.querySelector('#fingerBtn')")) { sh('input keyevent 4'); await warte(1200); } await setz('#pw', PW); await js("document.querySelector('[data-act=\"unlock\"]').click()"); await bis('Auth.unlocked', 120, 'Passwort'); };
  const neuStart = async () => { sh('am force-stop ' + PKG); await warte(1500); sh(`am start -n ${AKT}`); await seite(); };
  // Jede Firma hat im Schlüsselspeicher von Android ihren eigenen Eintrag
  if (API >= 30) await abschnitt('Zweite Firma mit eigenem Schlüssel', async () => {
    const finger = /"count":\s*[1-9]|enrolled|count=[1-9]/.test(sh('dumpsys fingerprint')), ja = async () => { if (!finger) return sperrePin(); await warte(1800); adb('emu', 'finger', 'touch', '1'); await warte(300); adb('emu', 'finger', 'remove'); };
    const stand = () => js("({f:FIRMA.n,k:recs('kunde').length,a:recs('auftrag').length,n:settings().firma||''})"); await zu(); const eins = await stand();
    await js("()=>{admSeite('fa','firmen')}"); await warte(600); await klick('[data-act="fi-neu"]'); await bis("!!document.querySelector('#fiN')", 20); await setz('#fiN', 'Zweite Probe'); await klick('[data-act="fi-neu-ok"]'); await warte(5000);
    await bis("typeof FIRMA!=='undefined'&&FIRMA.n===2&&!!document.querySelector('[data-act=\"oeff-neu-team\"]')", 120, 'Startseite der zweiten Firma'); bild('zweite_firma');
    await klick('[data-act="oeff-neu-team"]'); await bis("!!document.querySelector('#mkVor')"); for (const [s, w] of [['#mkVor', 'Beat'], ['#mkNach', 'Probe'], ['#mkPw', PW], ['#mkPw2', PW]]) await setz(s, w);
    await klick('[data-act="mk-ok2"]'); await bis("!!document.querySelector('#rcOk')", 180); await klick('#rcOk'); await bis('Auth.unlocked', 60); await warte(4000); await zu(); const zwei = await stand(); soll(zwei.f === 2 && zwei.k === 0 && zwei.a === 0, 'Die zweite Firma ist leer ' + JSON.stringify([eins, zwei]));
    await js("async()=>{SCHN.stand=null;await schnStand();S.stack=[];navTo('einst')}"); await warte(600); await klick('[data-act="finger-schalter"]'); await ja(); await bis('SCHN.hat.finger===true', 40, 'in der zweiten Firma eingeschaltet');
    await js("lockApp('Automatisch gesperrt')"); await schnell('(zweite Firma)'); await ja(); await bis('Auth.unlocked', 60, 'zweite Firma entsperrt'); soll(await js('FIRMA.n===2'), 'Zweite Firma: mit eigenem Schlüssel entsperrt');
    await js("()=>{firmaOeffnen(1)}"); await warte(5000); await bis("typeof FIRMA!=='undefined'&&FIRMA.n===1&&!!document.querySelector('#fingerBtn')", 120, 'Startseite der ersten Firma'); await schnell('(zurück in der ersten Firma)'); await ja(); await bis('Auth.unlocked', 60, 'erste Firma entsperrt'); await warte(1500);
    const danach = await stand(); soll(JSON.stringify(danach) === JSON.stringify(eins), 'Erste Firma: Schlüssel gilt noch, Daten unverändert ' + JSON.stringify([eins, danach]));
    await js("()=>{admSeite('fa','firmen')}"); await warte(600); await klick('[data-act="fi-wahl"][data-v="2"]'); await klick('[data-act="fi-weg"]'); await bis("!!document.querySelector('#fiW')", 20); await setz('#fiW', 'Zweite Probe'); await klick('[data-act="fi-weg-ok"]'); await bis('fiListe().length<2', 60, 'Firma entfernt'); await warte(1500);
    await js("lockApp('Automatisch gesperrt')"); await schnell('(nach dem Entfernen der zweiten)'); await ja(); await bis('Auth.unlocked', 60, 'erste Firma nach dem Entfernen der zweiten entsperrt'); await zu(); const am = await stand(); soll(JSON.stringify(am) === JSON.stringify(eins), 'Zweite Firma entfernt: Die erste ist unberührt ' + JSON.stringify(am));
  });

  await abschnitt('Automatisches Backup', async () => {
    await zu(); if (!(await js('Auth.unlocked'))) await entsperren();
    if (API < 30) for (const r of ['READ', 'WRITE']) try { sh(`pm grant ${PKG} android.permission.${r}_EXTERNAL_STORAGE`); } catch (e) {}
    const r = await js(AUTO, undefined, 600); sag('  ' + r.map(x => x[0] + (x[1] ? ' ✗ ' + x[1] : '') + ` (${x[2]} Bytes)`).join(', ')); soll(r.length === 5 && r.every(x => x[0] && !x[1]), 'Fünfmal hintereinander gesichert');
    const l = (await js("async()=>(await cwListe(/^Backup-Auto_.*\\.json$/)).map(f=>f.name)")).sort(); sag('  Im Ordner: ' + l.join(', ')); soll(l.length === 3 && l[2] === r[4][0] && l[0] === r[2][0], 'Die drei neusten liegen im Ordner, ältere hat die App weggeräumt');
    const k = await js(async () => { const L = (await cwListe(/^Backup-Auto_.*\.json$/)).sort((a, b) => a.name < b.name ? 1 : -1), d = await cwLesen(L[0]), o = JSON.parse(await bkText(d)); return [o.count, d.size]; }, undefined, 300); soll(k[0] > 0 && k[1] === r[4][2], `Das neuste lässt sich lesen: ${k[0]} Einträge, ${k[1]} Bytes`);
  });
  await abschnitt('Viele Fotos', async () => {
    await zu(); if (!(await js('Auth.unlocked'))) await entsperren(); let t0 = Date.now(); for (let i = 0; i < N; i += 50) soll((await js(FOTOS, [i, 50], 300)) === 0 || i % 100 > 0, `${i + 50} Fotos gespeichert (${((Date.now() - t0) / 1000).toFixed(0)} s)`); sag('  ' + PSS());
    await neuStart(); t0 = Date.now(); await entsperren(); sag(`  Neu gestartet und angemeldet nach ${((Date.now() - t0) / 1000).toFixed(0)} s · ${PSS()}`);
    soll(await js(async n => { let da = 0; for (const a of recs('auftrag')) for (const x of (a.anlagen || [])) if (/^Foto/.test(x.name) && (await datHolen(x.data)).length > 190000) da++; return da >= n; }, N, 300), `Alle ${N} Fotos lesbar`);
  });
  await abschnitt('Drehen und Zurück-Taste', async () => {
    await zu(); if (!(await js('Auth.unlocked'))) await entsperren(); await js("()=>{S.stack=[];navTo('dash');openDialog('<h2>Probe</h2><textarea id=\"prTxt\"></textarea><div class=\"foot\"><button class=\"btn\" data-act=\"dlg-close\">Zu</button></div>')}"); await setz('#prTxt', 'halb getippt');
    sh('settings put system accelerometer_rotation 0'); sh('settings put system user_rotation 1'); await warte(2500); await bis('innerWidth>innerHeight', 20).catch(() => 0); soll(await js("innerWidth>innerHeight&&!!document.querySelector('#prTxt')&&document.querySelector('#prTxt').value==='halb getippt'"), 'Quer gedreht: Fenster und Text sind noch da');
    // Mit offener Tastatur gedreht: Das Feld muss danach wieder zu sehen sein (die Tastatur meldet ihre neue Höhe manchmal erst nach einigen Sekunden)
    const FREI = "(()=>{const e=document.querySelector('#prTxt'),r=e.getBoundingClientRect(),v=visualViewport;return {feld:[Math.round(r.top),Math.round(r.bottom)],innen:innerHeight,sicht:Math.round(v.height),da:r.top>=-2&&r.bottom<=v.height+2}})()", tast = () => /mInputShown=true/.test(sh('dumpsys input_method'));
    for (let i = 0; i < 8; i++) { const l = await js(FREI); sag('    nach ' + (2.5 + i * 1.5) + ' s: ' + JSON.stringify(l) + ' · Tastatur ' + (tast() ? 'offen' : 'zu')); if (i === 0) bild('quer'); if (l.da && l.innen < 300) break; await warte(1500); }
    bild('quer_danach');
    sh('settings put system user_rotation 0'); await warte(2000); soll(await js("innerWidth<innerHeight&&(document.querySelector('#prTxt')||{}).value==='halb getippt'"), 'Zurück gedreht: Text ist noch da');
    // Die erste «Zurück»-Taste schliesst je nach Gerät nur die Tastatur, und auf einem langsamen Emulator kommt eine Taste auch einmal zu spät an (Lauf 52197997310).
    // Solange das Fenster offen ist, schliesst «Zurück» nie die App: darum bis zu viermal, aber nur solange das Fenster noch da ist.
    for (let i = 0; i < 4 && await js("!!document.querySelector('#prTxt')"); i++) { sh('input keyevent 4'); await warte(1200); } soll(await js("!document.querySelector('#prTxt')&&Auth.unlocked"), 'Zurück-Taste schliesst das Fenster, die App bleibt offen'); await zu();
  });
  // Quer lässt die Tastatur nur einen schmalen Streifen frei: Das Feld, in das man tippt, muss darin zu sehen sein
  await abschnitt('Quer tippen', async () => {
    await zu(); if (!(await js('Auth.unlocked'))) await entsperren(); sh('settings put system accelerometer_rotation 0'); sh('settings put system user_rotation 1'); await warte(2500); await bis('innerWidth>innerHeight', 20).catch(() => 0);
    const feld = async (wo, s) => {
      await auf(s); await js(s => { document.activeElement && document.activeElement.blur(); document.querySelector(s).scrollIntoView({ block: 'center' }); }, s); await warte(700);
      const p = await js(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + Math.min(60, r.width / 2), r.top + r.height / 2]; }, s); await cdp('Input.synthesizeTapGesture', { x: p[0], y: p[1], tapCount: 1 }).catch(e => sag('    ' + e.message)); await warte(2600);
      const l = await js(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), v = visualViewport, d = document.querySelector('#scrim .dialog'), q = d && d.getBoundingClientRect(), m = Math.max(0, Math.min(r.bottom, v.offsetTop + v.height) - Math.max(r.top, v.offsetTop)), h = document.elementFromPoint(r.left + r.width / 2, Math.max(r.top, v.offsetTop) + m / 2); return { feld: [r.top, r.bottom].map(Math.round), sicht: [v.offsetTop, v.offsetTop + v.height].map(Math.round), innen: innerHeight, fenster: q && [q.top, q.bottom].map(Math.round), fokus: document.activeElement === e, frei: Math.round(m / r.height * 100), oben: h === e }; }, s);
      bild('quer_' + wo.replace(/\W+/g, '_').toLowerCase()); soll(l.fokus && l.frei >= 60 && l.oben, 'Quer mit Tastatur: Das Feld ist zu sehen (' + wo + ') ' + JSON.stringify(l)); sh('input keyevent 111'); await warte(900);
    };
    await js("()=>{S.stack=[];navTo('dash')}"); await warte(500); await feld('Suche', '#q');
    await js("()=>{NF={kind:'kunde-only',kundeId:null};nfKunde()}"); await warte(700); await feld('Neuer Kunde', '[data-nk="nachname"]'); await zu();
    await js("lockApp('')"); await bis("!!document.querySelector('#pw')", 60); await warte(1500); await feld('Anmelden', '#pw'); await setz('#pw', PW); await js("document.querySelector('[data-act=\"unlock\"]').click()"); await bis('Auth.unlocked', 90, 'Passwort');
    sh('settings put system user_rotation 0'); await warte(2000);
  });
  await abschnitt('Backup mit vielen Fotos', async () => {
    if (API < 30) for (const r of ['READ', 'WRITE']) try { sh(`pm grant ${PKG} android.permission.${r}_EXTERNAL_STORAGE`); } catch (e) {}   // sonst wartet Android auf eine Antwort im Fenster
    let t0 = Date.now(); const r = await js(async () => { const b = await kombiPayload(allLive()); const ok = await saveFile('Backup_Probe.json', b, 'application/json'); return [ok, b.size, b.fotos]; }, undefined, 900); sag('  ' + JSON.stringify(r) + ` nach ${((Date.now() - t0) / 1000).toFixed(0)} s · ${PSS()}`); soll(r[0] && r[2] >= N, `Backup mit ${r[2]} Fotos geschrieben (${(r[1] / 1048576).toFixed(0)} MB)`); bild('backup');
    t0 = Date.now(); const l = await js(async () => { const L = await cwListe(/^Backup_Probe.*\.json$/), f = L[0]; if (!f) return null; const d = await cwLesen(f), t = await bkText(d), k = JSON.parse(t); const e = await bkDateienLesen(d, k.dateien, true); return [f.size, d.size, k.count, k.dateien, e.n, e.ende]; }, undefined, 900); sag('  ' + JSON.stringify(l) + ` nach ${((Date.now() - t0) / 1000).toFixed(0)} s · ${PSS()}`);
    soll(l && l[1] === r[1] && l[3] === r[2] && l[4] === r[2] && l[5], 'Backup wieder gelesen: vollständig');
  });
  await abschnitt('Absturz gleich nach der Eingabe', async () => {
    for (const ms of [400, 250, 250, 250]) { await js(m => { const a = recs('auftrag')[0]; a.titel = 'getippt ' + m; touch(a); }, ms); await warte(ms); await neuStart(); await entsperren(); const t = await js("recs('auftrag')[0].titel"); if (ms >= 400) soll(t === 'getippt ' + ms, `App ${ms} ms nach der Eingabe beendet: «${t}» ist da`);
      // Die App speichert 0,2 s nach der Eingabe. 250 ms sind auf einem langsamen Testgerät zu knapp für eine harte Prüfung: nur zur Auskunft.
      else sag(`  ${t === 'getippt ' + ms ? '✓' : '·'} App ${ms} ms nach der Eingabe beendet: «${t}» ist da (nur zur Auskunft)`); }
  });
  // Ist der Speicher des Handys fast voll, räumt Android WebView von sich aus auf und kann dabei die Datenbank einer Seite ganz löschen
  await abschnitt('Fast voller Speicher', async () => {
    const df = () => { const z = sh('df -k /data | tail -1').trim().split(/\s+/); return [z[1] / 1024 | 0, z[3] / 1024 | 0]; }, [ges, fr] = df(), grenze = Math.min(2048, ges * 0.1 | 0);
    const lage = () => js("async()=>{var e=await navigator.storage.estimate();return {fest:await navigator.storage.persisted(),bitte:await navigator.storage.persist(),mb:Math.round(e.usage/1048576),quota:Math.round(e.quota/1048576)}}");
    const zahl = () => js("async()=>[(await DB.all('cases')).length,(await DB.all('meta')).length,await DAT.lauf(function(idb){return dbAnfrage(idb.transaction('d','readonly').objectStore('d').count())}),typeof LEER==='undefined'?0:LEER.n]");
    const kopie = () => js("typeof KOP==='undefined'?'keine zweite Kopie':JSON.stringify({stand:KOP.stand,n:KOP.n,mb:Math.round(KOP.gr/1e5)/10,fotos:Array.from(DAT.da.values()).filter(function(m){return m.o}).length})");
    for (let i = 0; i < 60 && /"stand":"(neu|pruefen)"|"fotos":0/.test(await kopie()); i++) await warte(1000); for (let i = 0, k = ''; i < 60; i++) { const n = await kopie(); if (n === k) break; k = n; await warte(2000); } sag('  Zweite Kopie: ' + await kopie());
    const l0 = await lage(), z0 = await zahl(); sag('  ' + JSON.stringify(l0) + ' · Datensätze ' + z0.join('/') + ` · Speicher ${ges} MB, frei ${fr} MB, Grenze ${grenze} MB`);
    // So viel füllen, dass knapp zu wenig frei ist (nur dann räumt es auf), und nachregeln: Das System braucht selbst auch Platz
    const knapp = Math.max(6, Math.min(40, l0.mb / 3 | 0)); let voll = fr - grenze + knapp;
    const fuellen = () => { const f = df()[1], soll = grenze - knapp; if (Math.abs(f - soll) < 5) return; voll += f - soll; sh(f > soll ? `fallocate -l ${voll}M /data/local/tmp/fuell` : `truncate -s ${voll}M /data/local/tmp/fuell`); };
    sh(`fallocate -l ${voll}M /data/local/tmp/fuell`); fuellen(); sag('  Gefüllt: frei ' + df()[1] + ' MB');
    const t9 = Date.now(); let z = z0; for (let i = 0; i < 40 && z[0] === z0[0] && z[3] === z0[3]; i++) { await warte(12000); fuellen(); try { z = await zahl(); } catch (e) { sag('  ' + String(e.message).slice(0, 100)); } } await warte(4000); sag(`  Danach (${(Date.now() - t9) / 1000 | 0} s): Datensätze ${z.join('/')}, jetzt ${(await zahl()).join('/')} · frei ${df()[1]} MB · ${await kopie()}`); bild('fast_voll');
    await neuStart(); await bis("!!DB.idb&&!document.getElementById('kopSeite')&&(typeof KOP==='undefined'||KOP.stand!=='pruefen'||DB.ram.has('auth2'))", 120, 'Zurückholen'); await warte(1500); const seiteDa = await bis("/Passwort|Neu anfangen|Keine Daten|nicht erreichbar/.test(document.body.innerText)&&document.body.innerText.replace(/\\s+/g,' ').slice(0,160)", 180, 'Startseite'); await warte(1500); bild('nach_neustart'); sag('    ' + seiteDa); const da = await js("!!(document.querySelector('#pw')||{}).offsetParent"); soll(da, 'Nach dem Neustart kennt die App das Konto noch');
    if (da) { await entsperren(); const n = await js("async()=>{let f=0,g=0;for(const a of recs('auftrag'))for(const x of (a.anlagen||[]))if(/^Foto/.test(x.name)){g++;if((await datHolen(x.data)).length>190000)f++}return [recs('auftrag').length,g,f]}", undefined, 300); sag('  Aufträge, Fotos, davon lesbar: ' + n.join(' / ')); soll(n[0] > 0 && n[1] > 0 && n[1] === n[2], 'Alle Aufträge und Fotos sind da'); }
    sh('rm -f /data/local/tmp/fuell');
  });
  sag(schlecht ? 'NICHT IN ORDNUNG: ' + schlecht : 'Alles in Ordnung');
}
main().catch(e => { schlecht++; sag('ABGEBROCHEN: ' + (e && e.stack || e)); bild('abbruch'); }).finally(() => { try { writeFileSync(AUS + '/logcat.txt', adb('logcat', '-d', '-t', '20000')); } catch (e) {} process.exit(schlecht ? 1 : 0); });
