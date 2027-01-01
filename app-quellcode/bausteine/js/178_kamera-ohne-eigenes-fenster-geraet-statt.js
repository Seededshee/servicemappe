/* ⟪Baustein klar245⟫ */
/* ===== 2.45: Kamera ohne eigenes Fenster, Gerät statt Programm beim Namen, Platz unter den Knöpfen, Eingetipptes auf der Anmeldeseite ===== */
/* ---------- Kamera: In der App fragt nur das Handy selbst. Ist sie gesperrt, zeigt die App danach den Weg zu den Einstellungen ---------- */
var CAMW={t:0,bis:0,ab:null};
async function camErlaubt(){try{var r=await capRufen('Ablage','kamera',{});return !r||r.erlaubt!==false}catch(e){return true}}
function camZuHTML(){return '<div class="note warn camhilfe">Die Kamera ist für die App gesperrt. Erlauben unter: Einstellungen › Apps › David’s APP › Berechtigungen › Kamera.</div>'}
function camZuDialog(){var s=document.getElementById('scrim');if(s&&!s.querySelector('[data-act="cam-einst"]'))s.dataset.fest=s.dataset.fest||'cam';   /* das offene Fenster kommt danach mit allem Eingetippten wieder */
  openDialog('<h2>Kamera</h2>'+camZuHTML()+'<div class="foot"><button type="button" class="btn" data-act="dlg-close">Schliessen</button><button type="button" class="btn primary" data-act="cam-einst">Einstellungen der App öffnen</button></div>',{center:true})}
/* Ältere Systeme (Android 10 und früher) melden der Seite nach der Frage des Handys keinen Fokus: Dann sagt es die App-Hülle («resume») */
function camVorne(){if(CAMW.reg||!capNativ()||!capHat('App'))return;var cb=function(d,err){if(!err)window.dispatchEvent(new Event('appvorne'))},p=capPlugin('App'),C=window.Capacitor;
  try{if(p&&typeof p.addListener==='function'){p.addListener('resume',cb);CAMW.reg=1;return}}catch(e){}
  try{if(C&&typeof C.addListener==='function'){C.addListener('App','resume',cb);CAMW.reg=1;return}}catch(e){}
  try{if(C&&typeof C.nativeCallback==='function'){C.nativeCallback('App','addListener',{eventName:'resume'},cb);CAMW.reg=1}}catch(e){}}
function camWacht(){if(CAMW.ab)CAMW.ab();camVorne();CAMW.bis=Date.now()+180000;
  var sehen=function(){clearTimeout(CAMW.t);if(Date.now()>CAMW.bis){ab();return}CAMW.t=setTimeout(async function(){if(document.hidden)return;var ok=await camErlaubt();if(CAMW.ab!==ab)return;ab();if(!ok&&Auth.unlocked)camZuDialog()},500)},
    ab=function(){clearTimeout(CAMW.t);['focus','appvorne'].forEach(function(x){window.removeEventListener(x,sehen)});document.removeEventListener('cancel',sehen,true);if(CAMW.ab===ab)CAMW.ab=null};
  CAMW.ab=ab;['focus','appvorne'].forEach(function(x){window.addEventListener(x,sehen)});document.addEventListener('cancel',sehen,true)}
if(typeof Cam==='object'&&Cam){
  var camNeedsV245=Cam.needsAsk,camGateV245=Cam.gate,camReportV245=Cam.report;
  Cam.needsAsk=function(){return capNativ()?false:camNeedsV245.apply(this,arguments)};
  Cam.gate=function(){var n=capNativ(),r=camGateV245.apply(this,arguments);if(n)camWacht();return r};
  /* Technische Angaben: in der App nur, was dort etwas aussagt */
  Cam.report=async function(){var L=await camReportV245.apply(this,arguments);L=L.filter(function(x){return x[0]!=='Browser'});if(!capNativ())return L;
    L=L.filter(function(x){return !/^(Seite geöffnet als|Sichere Seite|Kamera-Schnittstelle|Erlauben gemerkt)$/.test(x[0])});var ok=null;try{var r=await capRufen('Ablage','kamera',{});if(r&&r.erlaubt!=null)ok=!!r.erlaubt}catch(e){}
    if(ok!=null)L.forEach(function(x){if(x[0]==='Erlaubnis')x[1]=ok?'erlaubt':'gesperrt'});return L}}
/* Scan-Fenster (QR-Codes): dieselbe Regel */
/* ---------- Geräte heissen nach ihrem System, nie nach einem Programm ---------- */
function gerSystem(){var u=navigator.userAgent||'';try{if(capNativ())return 'Android'}catch(e){}return /Android/i.test(u)?'Android':/iPhone|iPad|iPod/i.test(u)?'iPhone':/Mac/i.test(u)?'Mac':/Windows/i.test(u)?'Windows':/Linux|X11|CrOS/i.test(u)?'Linux':''}
gerArt=function(){return gerSystem()||'Gerät'};
document.addEventListener('click',function(ev){var t=ev.target;if(t&&t.tagName==='INPUT'&&t.type==='file'&&t.hasAttribute('capture')&&capNativ())camWacht()},true);
/* ---------- Fenster in der Mitte: Der Rand der Handytasten zählt nur einmal ---------- */
(function(){var st=document.createElement('style');st.textContent=
  '@media (max-width:760px){.scrim.center{padding:calc(16px + var(--sat)) 16px calc(16px + var(--sab))}}.scrim.center>.dialog{--sab:0px}'+
  /* Codes: eine Zeile, solange die Schrift lesbar bleibt (cdPasst macht sie so klein wie nötig) */
  '.cdcode b{overflow-wrap:normal;word-break:keep-all}.cdcode b.eine{white-space:nowrap}.cdcode b.eine wbr{display:none}';document.head.appendChild(st)})();
function cdPasst(){try{[].forEach.call(document.querySelectorAll('.cdcode b'),function(b){if(!b.clientWidth)return;b.style.fontSize='';b.classList.add('eine');var g=parseFloat(getComputedStyle(b).fontSize)||18;
  while(b.scrollWidth>b.clientWidth+1&&g>11.5){g-=.5;b.style.fontSize=g+'px'}if(b.scrollWidth>b.clientWidth+1){b.classList.remove('eine');b.style.fontSize=''}})}catch(e){}}
var openDialogV245c=openDialog;openDialog=function(){var r=openDialogV245c.apply(this,arguments);if(document.querySelector('.cdcode b')){cdPasst();requestAnimationFrame(cdPasst)}return r};
window.addEventListener('resize',function(){if(document.querySelector('.cdcode b'))cdPasst()});
/* ---------- Anmeldeseite: Baut sie sich beim Start ein zweites Mal auf, bleibt stehen, was schon eingetippt ist ---------- */
var ANMT={tipp:0,weg:0};
document.addEventListener('input',function(ev){var t=ev.target;if(!Auth.unlocked&&t&&t.id&&t.closest&&t.closest('#app .lock')){t.dataset.tipp='1';ANMT.tipp=Date.now()}},true);
document.addEventListener('click',function(ev){if(!Auth.unlocked&&ev.target&&ev.target.closest&&ev.target.closest('#app .lock [data-act],#app .lock button'))ANMT.weg=Date.now()},true);
document.addEventListener('keydown',function(ev){if(!Auth.unlocked&&ev.key==='Enter')ANMT.weg=Date.now()},true);
var renderLockV245=renderLock;renderLock=async function(){var vor=null;
  try{if(!Auth.unlocked&&ANMT.tipp>ANMT.weg){var L=[].filter.call(document.querySelectorAll('#app .lock input[data-tipp]'),function(x){return x.id&&x.value&&x.type!=='file'&&x.type!=='checkbox'});
    if(L.length)vor={seite:LOCK.page||'',L:L.map(function(x){var a=null,b=null;try{a=x.selectionStart;b=x.selectionEnd}catch(e){}return {id:x.id,v:x.value,a:a,b:b,f:x===document.activeElement}})}}}catch(e){vor=null}
  var r=await renderLockV245.apply(this,arguments);
  try{if(vor&&!Auth.unlocked&&(LOCK.page||'')===vor.seite&&ANMT.tipp>ANMT.weg)vor.L.forEach(function(m){var x=document.getElementById(m.id);if(!x||x.tagName!=='INPUT'||x.type==='hidden'||(x.value&&x.value!==x.defaultValue))return;
    x.value=m.v;x.dataset.tipp='1';if(m.f){x.focus({preventScroll:true});try{if(m.a!=null)x.setSelectionRange(m.a,m.b)}catch(e){}}})}catch(e){console.warn(e)}
  return r};
/* ---------- «Vorgabe zurückholen» nur nach Rückfrage (David, 1.1. 00:26). Die Frage liegt über dem offenen Fenster; «Nein» und Zurück lassen alles, wie es ist ---------- */
function sicherFragen(text,ja){var s=document.getElementById('scrim'),mein=s&&!s.dataset.fest;if(mein)s.dataset.fest='frage';
  openDialog('<h2>Bist du sicher?</h2><p>'+text+'</p><div class="foot"><button type="button" class="btn" data-act="dlg-close">Nein</button><button type="button" class="btn primary" id="sfJa">Ja</button></div>',{center:true});
  document.getElementById('sfJa').addEventListener('click',function(){closeDialog();if(mein)delete s.dataset.fest;ja()})}
var SICHER={ok:null,T:[['[data-act="tx-std"]','Gelöschte und umgeschriebene Sätze der Vorgabe kommen zurück. Eigene Sätze bleiben.'],['[data-act="vl-reset"]','Die Standardtexte ersetzen diese Liste. Eigene Texte in dieser Liste gehen verloren.'],
  ['[data-act="km-tpl-std"]','Die Vorlage wird wieder zum Standard. Dein eigener Text geht verloren.'],['[data-act="ff-std"]','Die Felder stehen wieder wie in der Vorgabe. Eigene Felder gehen verloren.'],
  ['[data-act="nr-std"]','Das Muster wird wieder zur Vorgabe.'],['#txmReset','Alle Texte stehen wieder wie am Anfang. Geändertes geht verloren.']]};
window.addEventListener('click',function(ev){var t=ev.target;if(!t||!t.closest||!Auth.unlocked)return;for(var i=0;i<SICHER.T.length;i++){var b=t.closest(SICHER.T[i][0]);if(!b)continue;if(SICHER.ok===b||b.disabled)return;
  ev.preventDefault();ev.stopImmediatePropagation();sicherFragen(SICHER.T[i][1],function(){if(!b.isConnected)return;SICHER.ok=b;try{b.click()}finally{SICHER.ok=null}});return}},true);
var closeDialogV245=closeDialog;closeDialog=function(){var q=document.getElementById('sfJa'),t=q&&TXD,r=closeDialogV245.apply(this,arguments);if(q)TXD=t;return r};   /* das Fenster hinter der Frage bleibt, wie es war */
/* ---------- Lange Texte (David, 1.1. 00:14): Was im halben Feld nicht Platz hat, bekommt die ganze Breite. Titel und Vorschauen brechen nie mitten im Wort, sie enden mit «…»; eine Wahl steht ganz da, höchstens auf zwei Zeilen ---------- */
var BRT={t:0,WAHL:'.grid>.fld,.fdg>.fld,.matg>.fld'};
function brtFeld(l){var i=l.querySelector('input'),p=l.parentElement;if(!i||!/^(text|email|tel|url|search|)$/.test(i.type)||l.classList.contains('wide')||!i.clientWidth)return;var war=l.classList.contains('autobreit');if(war)l.classList.remove('autobreit');
  var eng=i.value.length>8&&i.scrollWidth>i.clientWidth+2&&l.offsetWidth<p.clientWidth-20;l.classList.toggle('autobreit',eng)}
function brtAlle(){BRT.t=0;try{[].forEach.call(document.querySelectorAll(BRT.WAHL),function(l){if(!l.contains(document.activeElement))brtFeld(l)})}catch(e){}}
function brtBald(){if(!BRT.t)BRT.t=requestAnimationFrame(brtAlle)}
new MutationObserver(function(M){for(var i=0;i<M.length;i++)if(M[i].addedNodes.length){brtBald();return}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('change',function(ev){var l=ev.target&&ev.target.closest&&ev.target.closest(BRT.WAHL);if(l)setTimeout(brtBald,60)});document.addEventListener('focusout',function(ev){if(ev.target&&ev.target.closest&&ev.target.closest(BRT.WAHL))setTimeout(brtBald,60)});
document.addEventListener('toggle',function(ev){if(ev.target&&ev.target.open)brtBald()},true);window.addEventListener('resize',brtBald);
(function(){var st=document.createElement('style');st.textContent='.autobreit{grid-column:1/-1!important}'+
  '.ddgrp:not(.awz)>summary .ddsum,.anz>summary .ddsum{display:block;-webkit-line-clamp:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;overflow-wrap:normal;word-break:normal;hyphens:none}.awz:not(.ohne)>summary .ddsum{overflow-wrap:break-word;word-break:normal;hyphens:none}.ddgrp[open]>summary .ddsum,.anz[open]>summary .ddsum{visibility:hidden}.ddgrp.mat[open]>summary .ddsum{visibility:visible}'+
  '.zl-w{overflow-wrap:break-word;word-break:normal;hyphens:none;text-align:end}.ddgrp>summary .lab{overflow-wrap:normal;word-break:normal}';document.head.appendChild(st)})();
/* Handy hochkant mit offener Tastatur: Auch dann bleiben die Knöpfe eines Fensters ganz zu sehen (bisher erst ab 560 Pixel Höhe) */
(function(){var st=document.createElement('style'),W=':last-child:not(:has(>:nth-child(3)))',F='.dialog>.foot'+W+',.dialog>div:only-child>.foot'+W,V='.dialog>.foot'+W+'::before,.dialog>div:only-child>.foot'+W+'::before';st.textContent=   /* drei und mehr Knöpfe stehen untereinander und nähmen dem Feld den Platz */
  '@media (min-height:440px) and (max-height:559.98px){.dialog{scroll-padding-bottom:132px}'+F+'{position:sticky;bottom:-22px;z-index:3;margin:16px -26px -22px;padding:0 26px 22px;background:var(--surface)}'+V+'{content:"";position:absolute;left:0;right:0;bottom:100%;height:16px;background:linear-gradient(to top,var(--surface),transparent);pointer-events:none}}'+
  '@media (max-width:700px) and (min-height:440px) and (max-height:559.98px){'+F+'{bottom:calc(-18px - var(--sab));margin:16px -18px calc(-18px - var(--sab));padding:0 18px calc(14px + var(--sab))}}';document.head.appendChild(st)})();
