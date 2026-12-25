// Bedient die installierte App im Store-Paket über die Fernsteuerung von WebView2 (Port 9333, nur auf dem Testrechner; siehe pruefen.ps1).
//   node bedienen.mjs bilder 1     Firma gründen, Beispieldaten laden, Rechnung als PDF, Bilder
//   node bedienen.mjs bilder 2     nach einem Neustart: anmelden, alles noch da
import { writeFileSync } from 'node:fs';
const [BILDER = '.', RUNDE = '1'] = process.argv.slice(2), warte = ms => new Promise(r => setTimeout(r, ms));
const soll = (w, t) => { console.log((w ? '    ✓ ' : '    ✗ ') + t); if (!w) process.exit(1); };
let ziel; for (let i = 0; i < 40 && !ziel; i++) { try { ziel = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page'); } catch {} if (!ziel) await warte(1500); }
soll(!!ziel, 'Das Fenster der App antwortet: ' + (ziel ? ziel.url : 'nein'));
const ws = new WebSocket(ziel.webSocketDebuggerUrl), offen = new Map(); let nr = 0; await new Promise((g, s) => { ws.onopen = g; ws.onerror = s; });
ws.onmessage = e => { const m = JSON.parse(e.data), f = offen.get(m.id); if (f) { offen.delete(m.id); m.error ? f[1](new Error(m.error.message)) : f[0](m.result); } };
const cdp = (method, params = {}) => new Promise((g, s) => { offen.set(++nr, [g, s]); ws.send(JSON.stringify({ id: nr, method, params })); });
const js = async code => { const r = await cdp('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const bis = async (bed, sek = 60) => { for (let i = 0; i < sek * 4; i++) { if (await js('try{return !!(' + bed + ')}catch(e){return false}')) return true; await warte(250); } throw new Error('Zeit abgelaufen: ' + bed); };
const tippe = async s => { await bis(`[...document.querySelectorAll('${s}')].some(x=>x.offsetParent)`, 30); await js(`var e=[...document.querySelectorAll('${s}')].filter(x=>x.offsetParent)[0];e.scrollIntoView({block:'center'});e.click()`); await warte(300); };
const bild = async n => { const r = await cdp('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${BILDER}/${n}.png`, Buffer.from(r.data, 'base64')); };
const PW = 'Demo-Pass1!';
await js(`window.__fehler=[];addEventListener('error',e=>__fehler.push(String(e.message)));addEventListener('unhandledrejection',e=>__fehler.push(String(e.reason)))`);
await bis(`document.querySelector('#sprOk, #lgName, [data-act="oeff-neu-team"]')`, 90);
soll(await js(`return await window.__TAURI_INTERNALS__.invoke('app_quelle')`) === 'store', 'Die App weiss, dass sie aus dem Store kommt');
soll(await js(`return !!indexedDB&&location.origin!=='null'`), 'Eigener Speicher: ' + await js('return location.origin'));
if (RUNDE === '1') {
  if (await js(`return !!document.querySelector('#sprOk')`)) { await tippe('[data-spr="de"]'); await tippe('#sprOk'); }
  await tippe('[data-act="oeff-neu-team"]'); await bis(`document.querySelector('#mkVor')`);
  for (const [f, w] of [['mkVor', 'Petra'], ['mkNach', 'Muster'], ['mkPw', PW], ['mkPw2', PW]]) await js(`var e=document.getElementById('${f}');e.value='${w}';e.dispatchEvent(new Event('input',{bubbles:true}))`);
  await tippe('[data-act="mk-ok2"]'); await bis(`document.querySelector('#rcOk')`, 90); await tippe('#rcOk'); await warte(800); await js(`if(document.querySelector('#scrim'))closeDialog()`);
  soll(await js('return Auth.unlocked&&isAdmin()'), 'Firma gegründet, als Admin angemeldet');
  await js('probeLaden()'); await bis(`recs('auftrag').length>=4`); await warte(1200); await js(`if(document.querySelector('#scrim'))closeDialog();S.stack=[];S.view='home';S.tab='dash';render()`); await warte(500); await bild('1-heute');
  await js(`S.tab='einst';render()`); await warte(500); soll((await js('return document.body.innerText')).includes('Microsoft Store'), 'Unter App-Version steht, dass der Store sie aktuell hält'); await bild('2-einstellungen');
  const p = await js(`var a=recs('auftrag').filter(x=>x.rechnung&&(x.rechnung.positionen||[]).length)[0],d=await docCreateV180(a,'rechnung',null,false),b=await docBytes(d);return [b.length,String.fromCharCode.apply(null,b.slice(0,5))]`);
  soll(p[1] === '%PDF-' && p[0] > 20000, 'Rechnung als PDF erstellt (' + Math.round(p[0] / 1024) + ' KB)');
  // Belege vom Foto: dieselbe Texterkennung, hier im echten Fenster von Windows (WebView2)
  const o = await js(`if(!ocrGeht())return ['geht hier nicht'];var c=document.createElement('canvas');c.width=900;c.height=760;var x=c.getContext('2d');x.fillStyle='#f3f0ea';x.fillRect(0,0,900,760);x.fillStyle='#222';
    [['Dorfladen Huber',''],['Hauptstrasse 12, 8400 Winterthur',''],['12.12.2026  14:32',''],['Kabelbinder 100 Stk.','26.50'],['Mineralwasser','5.40'],['TOTAL CHF','31.90'],['Karte','31.90']].forEach(function(z,i){x.font=(i===0||i===5?'bold 44px':'34px')+' Arial,sans-serif';x.textAlign='left';x.fillText(z[0],70,120+i*85);x.textAlign='right';x.fillText(z[1],830,120+i*85)});
    var t=Date.now(),r=await buFotoText(c);return [r&&r.name,r&&r.datum,r&&r.betrag,((Date.now()-t)/1000).toFixed(1)+' s']`);
  soll(o[0] === 'Dorfladen Huber' && o[1] === '2026-12-12' && o[2] === 31.9, 'Kassenzettel gelesen, ohne Internet: ' + o.join(' · '));
  await js('await Local.flushAll()'); await warte(1500);
} else {
  await bis(`document.querySelector('#pw')`); await js(`var n=document.querySelector('#lgName');if(n.tagName==='SELECT'){if(!n.value)n.selectedIndex=1}else if(!n.value)n.value='Admin';n.dispatchEvent(new Event('change',{bubbles:true}));var e=document.querySelector('#pw');e.value='${PW}';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))`);
  await warte(800); if (!await js('return Auth.unlocked')) await js(`var b=document.querySelector('#lockBtn');if(b)b.click()`); await bis(`Auth.unlocked&&document.querySelector('[data-act="nav"]')`, 120);
  soll(await js(`return recs('auftrag').length`) >= 4, 'Nach dem Neustart ist alles noch da (' + await js(`return recs('auftrag').length`) + ' Aufträge)'); await warte(800); await bild('3-nach-neustart');
}
const f = await js('return window.__fehler'); soll(!f.length, 'Keine Programmfehler ' + f.slice(0, 3).join(' | ')); ws.close(); process.exit(0);
