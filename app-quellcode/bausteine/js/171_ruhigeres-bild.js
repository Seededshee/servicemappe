/* ⟪Baustein optik243⟫ */
/* ===== 2.43: Ruhigeres Bild =====
   1. Es ist immer nur ein Fach offen. Öffnet man eines, geht das andere zu, und die angetippte Zeile bleibt, wo sie ist.
   2. Knöpfe stehen nicht mehr in der Breite ihres Textes herum: Auf dem Handy wird aus mehreren Knöpfen eine Liste in einer Schachtel, der wichtigste
      steht darüber in voller Breite. Zwei kurze teilen sich eine Reihe. Am Computer sind alle Knöpfe einer Gruppe gleich breit.
   Es sind dieselben Knöpfe wie vorher, nur anders angeordnet. Darum greifen alle bestehenden Abläufe unverändert. */

/* ---------- Immer nur eines offen ---------- */
function rollt(el){for(var p=el&&el.parentElement;p;p=p.parentElement){var o=getComputedStyle(p).overflowY;if(/auto|scroll/.test(o)&&p.scrollHeight>p.clientHeight+1)return p}return document.scrollingElement||document.documentElement}
/* fn ändert die Höhe von etwas weiter oben: Danach steht el wieder am selben Ort */
function bleibtStehen(el,fn){var y=el.getBoundingClientRect().top,m=rollt(el);fn();var d=el.getBoundingClientRect().top-y;if(Math.abs(d)>1&&m)m.scrollTop+=d}
var faltUmV243=faltUm;
faltUm=function(c,auf){if(auf&&c&&c.classList.contains('zu')&&faltStill()){var W=c.closest('#homeBody')||c.parentNode,L=[].filter.call(W.querySelectorAll('.falt:not(.zu)'),function(x){return x!==c&&!x.contains(c)&&!c.contains(x)});
    if(L.length)bleibtStehen(c,function(){L.forEach(function(x){faltUmV243(x,false,true);if(x.dataset.falt)faltMerken(x.dataset.falt,false)})})}
  return faltUmV243.apply(this,arguments)};
/* Beim Zeichnen: Auf den Seiten zum Einstellen ist das zuletzt geöffnete Kästchen offen, sonst das oberste */
function faltWahl(L,seite){var m=faltMerk(),K=Object.keys(m),da=false,best=-1,wahl='';L.forEach(function(c){var h=c.firstElementChild,k=c.dataset.falt||seite+'|'+faltTitel(h);if(!(k in m))return;da=true;var i=K.indexOf(k);if(m[k]&&i>best){best=i;wahl=k}});
  if(wahl||da)return wahl;var o=L.filter(function(c){return c.dataset.offen==='1'})[0]||L[0];return o?seite+'|'+faltTitel(o.firstElementChild):''}
document.addEventListener('click',function(ev){var s=ev.target&&ev.target.closest&&ev.target.closest('summary'),d=s&&s.parentNode;if(!d||d.tagName!=='DETAILS'||d.open||ev.defaultPrevented)return;var b=ev.target.closest('button,a,input,select,label');if(b&&s.contains(b)&&!b.classList.contains('faltp'))return;
  var W=d.closest('#scrim .dialog')||d.closest('#homeBody,.content,.main')||document.body,breit=typeof kfBreit==='function'&&kfBreit(),L=[].filter.call(W.querySelectorAll('details[open]'),function(x){return x!==d&&!x.contains(d)&&!d.contains(x)&&!(breit&&x.classList.contains('kfach'))&&!x.closest('[data-allesoffen]')});
  if(L.length)bleibtStehen(s,function(){L.forEach(function(x){x.open=false})})},true);

/* ---------- Knöpfe ---------- */
var AKT={cv:null,WAHL:'.actions,.kmtpl,.pvact,.dialog .foot',OHNE:'.foot,.lock,.timer,.match,.urow,.mbox,.fgitem,.gcard,.gprow,.kadrrow,.kgrow,.kdrow,.signer,.wr,.grwrap,.sigpad,#sigOverlay,.kasse,table,.orow,.zlz'};
function aktBreite(b){try{var c=AKT.cv||(AKT.cv=document.createElement('canvas').getContext('2d')),f=getComputedStyle(document.body).fontFamily;c.font='600 17px '+f;return c.measureText((b.textContent||'').replace(/\s+/g,' ').trim()).width+(b.querySelector('svg')?28:0)+26}catch(e){return 999}}
function aktRaum(el){var w=el.clientWidth,q=el.parentElement,c=q&&w?getComputedStyle(q):null;if(c&&/flex/.test(c.display)&&c.flexDirection==='row'){var i=q.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight);if(i>w)w=i}for(var p=el.parentElement;!w&&p;p=p.parentElement)w=p.clientWidth?p.clientWidth-(p.matches('.card,.dialog')?40:0):0;return w||Math.min(innerWidth-60,700)}
function aktKn(el){return [].filter.call(el.children,function(x){return !x.hidden&&x.style.display!=='none'&&!x.matches('input[type=file],.vh,datalist')})}
var AKT_KL=['akt1','akt2','akt3','aktl','aktb','akt-a','akt-z'];
function aktBauen(el){if(el.closest(AKT.OHNE)||el.dataset.akt==='0')return;var K=aktKn(el),B=K.filter(function(x){return x.matches('.btn,.linkbtn')});AKT_KL.forEach(function(k){el.classList.remove(k)});[].forEach.call(el.children,function(x){x.classList.remove('akt-a','akt-z')});
  if(!K.length||B.length!==K.length||K.every(function(x){return x.matches('.linkbtn')}))return;var raum=aktRaum(el),W=K.map(aktBreite),max=Math.max.apply(null,W);
  if(raum>=560){if(K.length>1&&!K.some(function(x){return x.matches('.btn.sm,.linkbtn')})){el.style.setProperty('--bw',Math.min(raum,Math.max(150,Math.ceil(max)+20))+'px');el.classList.add('aktb')}return}
  if(K.length===1){el.classList.add('akt1');return}
  if(K.length===2&&max<=(raum-10)/2){el.classList.add('akt2');return}
  if(K.length===3&&max<=(raum-16)/3){el.classList.add('akt3');return}
  if(K.every(function(x){return x.matches('.btn.sm')})&&W.reduce(function(s,w){return s+w+8},0)<=raum)return;   /* zwei, drei kleine Knöpfe in einer Reihe */
  el.classList.add('aktl');var R=K.filter(function(x){return !aktVoll(x)});if(R.length){R[0].classList.add('akt-a');R[R.length-1].classList.add('akt-z')}}
function aktVoll(x){return x.matches('.primary,.go,.stop,.danger-fill')}
/* Fenster: unten zwei gleich breite Knöpfe, der wichtigste oben über die ganze Breite, wenn es mehr sind */
var FUSS_KL=['fu1','fu2','fu3','ful'];
function fussBauen(f){if(f.dataset.akt==='0')return;var K=aktKn(f),B=K.filter(function(x){return x.matches('.btn')});FUSS_KL.forEach(function(k){f.classList.remove(k)});[].forEach.call(f.children,function(x){x.classList.remove('fu-h')});if(!K.length||B.length!==K.length)return;var raum=aktRaum(f),W=K.map(aktBreite),max=Math.max.apply(null,W),halb=max<=(raum-10)/2;
  if(raum>=560){if(K.length>1&&max+20<raum/K.length-10){f.style.setProperty('--bw',Math.min(260,Math.max(130,Math.ceil(max)+20))+'px');f.classList.add('fub')}return}f.classList.remove('fub');
  if(K.length===1){f.classList.add('fu1');return}
  if(K.length===2){f.classList.add(halb?'fu2':'ful');return}
  var P=K.filter(aktVoll),R=K.filter(function(x){return !aktVoll(x)});if(P.length!==1){f.classList.add(halb&&K.length%2===0?'fu2':'ful');return}
  if(R.map(aktBreite).every(function(w){return w<=(raum-10)/2})){f.classList.add('fu3');if(R.length%2)R[0].classList.add('fu-h')}else f.classList.add('ful')}
function aktAlle(R){R.forEach(function(x){try{if(x.classList.contains('foot'))fussBauen(x);else aktBauen(x)}catch(e){console.warn('Knöpfe',e)}})}
(function(){var t=0,W=new Set();
  function lauf(){t=0;var L=Array.from(W);W.clear();aktAlle(L.filter(function(x){return x.isConnected}))}
  function dazu(x){if(x.matches&&x.matches(AKT.WAHL))W.add(x);if(x.querySelectorAll)[].forEach.call(x.querySelectorAll(AKT.WAHL),function(y){W.add(y)})}
  new MutationObserver(function(M){M.forEach(function(m){if(m.type==='childList'){[].forEach.call(m.addedNodes,function(n){if(n.nodeType===1)dazu(n)});var p=m.target.closest&&m.target.closest(AKT.WAHL);if(p)W.add(p)}else{var q=m.target.parentElement;if(q&&q.matches(AKT.WAHL))W.add(q)}});
    if(W.size&&!t){t=1;Promise.resolve().then(lauf)}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  var br=innerWidth,r=0;window.addEventListener('resize',function(){if(Math.abs(innerWidth-br)<30)return;br=innerWidth;clearTimeout(r);r=setTimeout(function(){aktAlle([].slice.call(document.querySelectorAll(AKT.WAHL)))},120)});
  dazu(document.documentElement);if(W.size)lauf()})();
(function(){var st=document.createElement('style');st.textContent=
  /* Obere Leiste am Handy: Der Plus-Knopf bleibt rund; lange Titel stehen ganz da, notfalls auf zwei Zeilen */
  '.topbar .newbtn{flex:none}@media (max-width:700px){.topbar .title b{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere;line-height:1.12;text-wrap:balance}}@media (max-width:385px){.topbar{gap:6px}.topbar .title b{font-size:18px}.topbar .title span{font-size:12px;letter-spacing:-.01em}}'+
  /* Schmale Handys: Die Zahl neben einem Titel darf umbrechen, damit der Pfeil im Kästchen bleibt; lange Wörter in der Zusammenfassung trennen statt an der Zahl kleben */
  '@media (max-width:400px){.card>h2>.cnt{flex:0 1 auto;min-width:0;white-space:normal;text-align:center}}.arb-sum small{min-width:0;hyphens:auto;overflow-wrap:anywhere}.kn>small{white-space:nowrap}'+
  /* Zusammengefasste Angaben: zwei Zeilen statt abgeschnitten */
  '#steuerCard .grid>.fld:has(>.awz){grid-column:1/-1}.ddgrp:not(.awz)>summary .ddsum{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}'+
  /* Firma wählen beim Anmelden: Der Name bekommt den ganzen Platz */
  '.fi-lock .awz>summary .lab{flex:none;min-width:0}.fi-lock .awz>summary .ddsum{flex:1 1 0;max-width:none;-webkit-line-clamp:3}'+
  ':is(.actions,.kmtpl,.pvact):is(.akt1,.akt2,.akt3,.aktl){flex:1 1 100%;width:100%;box-sizing:border-box}:is(.actions,.kmtpl,.pvact).akt3{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}:is(.actions,.kmtpl,.pvact).akt3>.btn{width:100%;min-width:0;max-width:none;margin:0!important;justify-content:center;padding-left:8px;padding-right:8px}'+
  ':is(.actions,.kmtpl,.pvact).akt1{display:block!important}:is(.actions,.kmtpl,.pvact).akt1>.btn{width:100%;max-width:none;margin:0!important;justify-content:center;white-space:normal}'+
  ':is(.actions,.kmtpl,.pvact).akt2,.foot.fu2,.foot.fu3{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}:is(.actions,.kmtpl,.pvact).akt2>.btn,.foot.fu2>.btn,.foot.fu3>.btn,.foot.fu1>.btn,.foot.ful>.btn{width:100%;min-width:0;max-width:none;margin:0!important;justify-content:center;padding-left:12px;padding-right:12px}'+
  '.lastresort>.btn{width:100%;margin:0 0 9px}.foot.fu1{display:block!important}.foot.fu3>.primary,.foot.fu3>.danger-fill{order:-1;grid-column:1/-1}.foot.fu3>.fu-h{grid-column:1/-1}.foot.ful{display:flex!important;flex-direction:column;align-items:stretch;gap:9px}.foot.ful>.btn{white-space:normal}.foot.ful>.primary,.foot.ful>.danger-fill{order:-1}'+
  '.foot.fub>.btn{min-width:var(--bw)}:is(.actions,.kmtpl,.pvact).aktb{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--bw)),var(--bw)));gap:10px}:is(.actions,.kmtpl,.pvact).aktb>.btn{width:100%;max-width:none;margin:0!important;white-space:normal}'+
  /* Tabelle mit Zahlen auf einem schmalen Handy: Die Wörter brechen um, die Zahlen bleiben ganz */
  '@media(max-width:400px){.ktrtab :is(th,td:first-child){white-space:normal}}'+
  /* Namen der Farben und «Preis offen» sind in manchen Sprachen lang */
  'button.bgsw span{max-width:100%;overflow-wrap:anywhere}.chip.pchip{white-space:normal!important;overflow-wrap:anywhere;line-height:1.15}@media(max-width:400px){button.bgsw{padding-inline:2px}button.bgsw span{font-size:12.5px}}'+
  /* Liste in einer Schachtel */
  ':is(.actions,.kmtpl,.pvact).aktl{display:flex!important;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:0!important}'+
  ':is(.actions,.kmtpl,.pvact).aktl>:is(.btn,.linkbtn){width:100%;max-width:none;margin:0!important}'+
  ':is(.actions,.kmtpl,.pvact).aktl>:is(.btn,.linkbtn):not(.primary,.go,.stop,.danger-fill){min-height:52px;padding:9px 14px;justify-content:flex-start;gap:12px;border:1px solid var(--line);border-top-width:0;border-radius:0;background:var(--surface);background-image:none;box-shadow:none!important;color:var(--ink);font-size:15.5px;font-weight:400;line-height:1.3;text-align:start;text-decoration:none;white-space:normal;transform:none!important}'+
  ':is(.actions,.kmtpl,.pvact).aktl>:is(.btn,.linkbtn).danger:not(.primary){color:var(--warn)}:is(.actions,.kmtpl,.pvact).aktl>.akt-a{border-top-width:1px!important;border-start-start-radius:14px!important;border-start-end-radius:14px!important}:is(.actions,.kmtpl,.pvact).aktl>.akt-z{border-end-start-radius:14px!important;border-end-end-radius:14px!important}'+
  ':is(.actions,.kmtpl,.pvact).aktl>:is(.btn,.linkbtn):not(.primary,.go,.stop,.danger-fill)::after{content:"";flex:none;width:8px;height:8px;margin-inline-start:auto;margin-inline-end:4px;border:solid var(--ink-3);border-width:0 2px 2px 0;transform:rotate(-45deg)}[dir=rtl] :is(.actions,.kmtpl,.pvact).aktl>:is(.btn,.linkbtn)::after{transform:rotate(135deg)!important}'+
  ':is(.actions,.kmtpl,.pvact).aktl>.btn:not(.primary,.go,.stop,.danger-fill)>svg{width:21px;height:21px;color:var(--accent)}:is(.actions,.kmtpl,.pvact).aktl>.btn.danger>svg{color:var(--warn)!important}@media (hover:hover){:is(.actions,.kmtpl,.pvact).aktl>.btn:not(.primary,.go,.stop,.danger-fill):hover{background:var(--surface-2)}}'+
  ':is(.actions,.kmtpl,.pvact).aktl>:is(.primary,.go,.stop,.danger-fill){order:-1;margin:0 0 10px!important;justify-content:center;white-space:normal}'+
  /* Listen mit Zeichen und zwei Zeilen Text: dieselbe Schachtel */
  '.card .menu,.dialog .menu{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--surface);margin:6px 0 12px}.card .menu button,.dialog .menu button{min-height:54px;gap:12px;padding:9px 14px;font-size:15.5px;line-height:1.3;border-bottom:1px solid var(--line);border-radius:0;box-shadow:none}.card .menu button:last-child,.dialog .menu button:last-child{border-bottom:0}'+
  '.card .menu button>svg,.dialog .menu button>svg{width:21px;height:21px;color:var(--accent)}.card .menu button span,.dialog .menu button span{font-size:13.5px;line-height:1.35}.card>.menu:last-child{margin-bottom:0}';
  document.head.appendChild(st)})();
/* ---------- Handy quer mit offener Tastatur ----------
   Es bleiben gut 100 Pixel. Sie gehören dem Feld, in das man tippt: Kopf, Menü und feste Knöpfe treten so lange zur Seite und kommen mit dem Schliessen
   der Tastatur zurück. Vorher verdeckten sie das Feld. */
(function(){var st=document.createElement('style');st.textContent=
  '@media (max-height:230px){.bar,.subtabs,.bnav,.lzbar,#vgBar,#alarmBar,.floatnav,.yxkopf,.yxfab,.pager,.delbar,.rail,.mnav{display:none!important}.case{grid-template-columns:minmax(0,1fr)!important}body{padding-top:0!important}.main,.content{padding-top:8px!important}'+
  '.scrim,.scrim.center{padding:0!important;align-items:stretch!important}body .dialog{max-height:100%!important;max-width:none!important;border-radius:0!important;padding-top:10px!important;scroll-padding:4px 0!important}'+
  'body .dialog h2{font-size:18px!important;margin-bottom:6px!important}body .dialog .foot,.grfoot,.grside{position:static!important}.lock{padding-top:8px!important}}';document.head.appendChild(st);
  var T=[],hand=0;function seh(){var e=document.activeElement,r;if(!e||innerHeight>300||!(/^(INPUT|TEXTAREA)$/.test(e.tagName)||e.isContentEditable))return;r=e.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)e.scrollIntoView({block:r.height>innerHeight-20?'start':'center'})}
  /* Auf langsamen Handys schiebt das System die Seite nach der Tastatur noch einmal: darum dreimal nachsehen, ausser man schiebt inzwischen selbst (gefunden auf Android 16) */
  function hol(){var ab=Date.now();T.forEach(clearTimeout);T=[160,700,1600].map(function(ms,i){return setTimeout(function(){if(!i||hand<ab)seh()},ms)})}
  window.addEventListener('resize',hol);window.addEventListener('touchmove',function(){hand=Date.now()},{passive:true})})();

