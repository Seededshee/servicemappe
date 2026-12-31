/* ⟪Baustein optik233⟫ */
/* ===== 2.33: Kästchen zum Auf- und Zuklappen, alles rund, Schiebbares zeigt sich von selbst =====
   1. Stehen mehrere Kästchen mit Titel untereinander, klappt ein Tipp auf den Titel sie auf und zu. Auf den Seiten zum Einstellen ist
      zuerst nur das oberste offen, der Rest eine kurze Liste. Beim Arbeiten (Auftrag, Rechnung, Rapport) bleibt alles offen. Die App
      merkt sich je Gerät, was offen war. Springt die App an eine Stelle in einem zugeklappten Kästchen, geht es von selbst auf.
   2. Alle anderen aufklappbaren Titel sehen gleich aus: eine Zeile mit rundem Pfeil. Bisher fehlte der Pfeil an manchen Orten,
      dann sah der Titel aus wie eine gewöhnliche Überschrift.
   3. Kein farbiger Strich mehr über den Kästchen, Felder und Kästchen sind rundum rund.
   4. Was sich seitlich schieben lässt, gleitet einmal langsam hin und zurück, sobald es sichtbar ist, und ist am Rand weich
      ausgeblendet, solange dort noch etwas kommt. In Tabellen bleibt die erste Spalte stehen.
   5. «Datei wählen» ist ein Knopf der App. Bisher beschriftete ihn der Browser, in der Sprache des Geräts statt der gewählten. */
(function(){var st=document.createElement('style');st.textContent=
  /* rund, ohne Strich */
  '.card{border-radius:20px}.setgrid>.card,.setgrid .adm-blk-body>.card,.setgrid>.card:nth-child(n),.setgrid .card[data-bo],.setgrid .card.adm-head{border-top:1px solid var(--line)}'+
  '.fld input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]),.fld select,.fld textarea,.mini input:not([type=checkbox]):not([type=radio]),.mini select,.frei input,.arb-notiz input,.sakv-max input,.samat-r input,'+
  '.teamrow input:not([type=checkbox]),.teamrow select,.arb-rab input[data-arbrab],.card .arbneu input,#vkNotiz,.valbtn{border:1.5px solid var(--line-strong);border-radius:14px}'+
  '.mini input:not([type=checkbox]):not([type=radio]),.mini select{border-radius:11px}.fld input[type=file]{border:1.5px solid var(--line-strong);border-radius:14px;padding:10px 12px}.fld input::file-selector-button{border:0;border-radius:999px;padding:8px 14px;margin-inline-end:10px;background:var(--btn);color:var(--btn-ink);font:inherit;font-size:15px;font-weight:600;cursor:pointer}'+
  '.note{border:0;border-radius:16px}'+
  '.fld select,.mini select,.teamrow select{padding-inline-end:36px}'+
  '.search input,.combo input{border-radius:14px}'+
  /* Pfeil: überall derselbe */
  '.faltp{flex:none;width:34px;height:34px;padding:0;margin:0;border:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft);color:var(--accent);cursor:pointer;font-style:normal;transition:transform .26s cubic-bezier(.22,.8,.24,1)}'+
  '.faltp svg{width:18px;height:18px;display:block}'+
  '.falt:not(.zu)>h2>.faltp,details[open]>summary>.faltp{transform:rotate(180deg)}'+
  /* Kästchen */
  '.falt>h2{cursor:pointer;min-height:34px;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}.falt>h2>.cnt{margin-inline-start:auto;flex:none;white-space:nowrap;font-size:14px;font-weight:600;padding:3px 11px;border-radius:999px;background:var(--surface-2);color:var(--ink-2)}'+
  '.falt>h2>.faltp:not(.cnt~.faltp){margin-inline-start:auto}.falt.zu{padding-top:13px;padding-bottom:13px;margin-bottom:10px}.falt.zu>h2{margin:0}.falt.zu:not(.geht)>:not(h2){display:none!important}.falt.geht{overflow:hidden}'+
  '.falt .faltpunkt{width:9px;height:9px;border-radius:50%;background:var(--warn);flex:none;display:none}.falt.zu .faltpunkt{display:inline-block}'+
  '@media (hover:hover){.falt.zu:hover{border-color:var(--line-strong)}}'+
  /* Zweite Knöpfe («Doch nicht», «Lagerliste») hatten keinen Rand und sahen aus wie Text */
  '.btn.ghost{border-color:var(--line-strong)}.btn.ghost.danger{border-color:currentColor}'+
  /* andere aufklappbare Titel */
  'details.faltd>summary{list-style:none;display:flex;align-items:center;gap:10px;min-height:52px;padding:9px 9px 9px 16px;border-radius:18px;background:var(--surface-2);color:var(--ink);font-size:16px;font-weight:600;cursor:pointer;border:0}'+
  '[dir=rtl] details.faltd>summary{padding:9px 16px 9px 9px}details.faltd>summary::-webkit-details-marker{display:none}details.faltd>summary::marker{content:""}details.faltd>summary::before,details.faltd>summary::after{content:none!important}'+
  'details.faltd>summary>.faltp{margin-inline-start:auto}details.faltd>summary small{font-weight:400;color:var(--ink-2);margin:2px 0 0;display:block;font-size:14px;overflow-wrap:anywhere}details.faltd>summary>.faltt{min-width:0;flex:1}details.faltd>summary .hint{display:block;font-weight:400;font-size:14px;margin:2px 0 0}'+
  'details.faltd{border:0;padding:0;margin-top:12px}details.faltd[open]>summary{margin-bottom:12px}details.card.faltd{padding:0;overflow:hidden}details.card.faltd>summary{background:none;padding:14px 16px 14px 18px}details.card.faltd[open]>summary{margin-bottom:0}details.card.faltd[open]{padding:0 18px 16px}details.card.faltd[open]>summary{margin:0 -18px 4px}'+
  /* Listen mit Nummern oder Punkten: in Sprachen von rechts nach links steht der Rand rechts */
  '[dir=rtl] .updplan ol{margin:6px 18px 6px 0}[dir=rtl] .abrpf ul,[dir=rtl] .nfb ul,[dir=rtl] .host ol{padding-left:0;padding-right:22px}'+
  /* Datei wählen: Das echte Feld liegt durchsichtig darüber, so gehen Tippen, Tastatur und Hineinziehen weiter wie gewohnt */
  '.dfeld{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;min-height:48px;margin:2px 0}.dfeld>.btn{pointer-events:none}.dfeld>.dfn{min-width:0;font-size:14px;color:var(--ink-2);overflow-wrap:anywhere}'+
  '.dfeld>input[type=file]{position:absolute;left:0;top:0;width:100%;height:100%;min-height:0;margin:0!important;padding:0;border:0;opacity:0;cursor:pointer;font-size:0}.dfeld>input:disabled{cursor:default}.dfeld>input:disabled~.btn{opacity:.5}'+
  '.dfeld>input:focus-visible~.btn{outline:3px solid var(--accent);outline-offset:2px}.dfeld.zieht>.btn{transform:scale(1.03)}'+
  /* seitlich schieben */
  /* die Leisten gleiten jetzt selber: Der laufende Strich darunter ist nicht mehr nötig, die Knöpfe erscheinen zügiger */
  '.seg.filters.pop::after{display:none!important}.seg.filters.pop button{animation-duration:.45s}.seg.filters.pop button:nth-child(2){animation-delay:.04s}.seg.filters.pop button:nth-child(3){animation-delay:.08s}.seg.filters.pop button:nth-child(4){animation-delay:.12s}.seg.filters.pop button:nth-child(n+5){animation-delay:.16s}'+
  '.gl-r{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 44px),transparent)}'+
  '.gl-l:not(.glfix){-webkit-mask-image:linear-gradient(to left,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(to left,#000 calc(100% - 44px),transparent)}'+
  '.gl-l.gl-r:not(.glfix){-webkit-mask-image:linear-gradient(to right,transparent,#000 44px,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(to right,transparent,#000 44px,#000 calc(100% - 44px),transparent)}'+
  '.glfix th:first-child,.glfix td:first-child{position:sticky;inset-inline-start:0;z-index:1;background:var(--surface);padding-inline-end:12px}.glfix.gl-l th:first-child,.glfix.gl-l td:first-child{box-shadow:10px 0 12px -10px rgba(0,0,0,.45);clip-path:inset(0 -14px 0 0)}[dir=rtl] .glfix.gl-r th:first-child,[dir=rtl] .glfix.gl-r td:first-child{box-shadow:-10px 0 12px -10px rgba(0,0,0,.45);clip-path:inset(0 0 0 -14px)}';
  document.head.appendChild(st)})();

/* ---------- Kästchen ---------- */
var FALT={m:null,MS:260,ruhe:function(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}}};
function faltMerk(){if(!FALT.m){try{FALT.m=JSON.parse(lsGet('davidsapp.falt')||'{}')||{}}catch(e){FALT.m={}}}return FALT.m}
function faltMerken(k,auf){var m=faltMerk(),K;delete m[k];m[k]=auf?1:0;K=Object.keys(m);if(K.length>300)delete m[K[0]];lsSet('davidsapp.falt',JSON.stringify(m))}
function faltSeite(){try{return S.view&&S.view!=='home'?S.view+'.'+(S.asec||''):(S.tab||'')+'.'+(S.admSub||'')+(S.kmSeite?'.'+S.kmSeite:'')}catch(e){return ''}}
/* Seiten zum Einstellen: dort ist zuerst nur das oberste Kästchen offen */
function faltStill(){try{return (!S.view||S.view==='home')&&(S.tab==='admin'||S.tab==='einst'||S.tab==='profil'||(S.tab==='mail'&&/einst|konten/.test(S.kmSeite||'')))}catch(e){return false}}
function faltTitel(h){var t='';[].forEach.call(h.childNodes,function(n){if(n.nodeType===3)t+=n.__uiDe||n.nodeValue;else if(n.nodeType===1&&!n.matches('.cnt,.faltp,.faltpunkt,.qh,.qhj,button,small'))t+=n.textContent});return t.replace(/[\d\s]+/g,' ').trim().slice(0,40)}
function faltPfeil(tag){var b=document.createElement(tag||'button');b.className='faltp';if(!tag){b.type='button';b.setAttribute('aria-label',uiWort('Auf- oder zuklappen'))}else b.setAttribute('aria-hidden','true');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';return b}
function faltKarten(){var P=new Map();
  [].forEach.call(document.querySelectorAll('.card>h2'),function(h){var c=h.parentNode,p=c.parentNode;if(h!==c.firstElementChild||c.children.length<2||c.closest('.scrim,.lock,.nofalt')||c.classList.contains('nofalt'))return;var L=P.get(p);if(L)L.push(c);else P.set(p,[c])});
  P.forEach(function(L,p){if(L.length<2)return;var seite=faltSeite(),still=faltStill(),m=faltMerk(),neu=L.some(function(c){return !c.classList.contains('falt')});if(!neu)return;var wahl=still?faltWahl(L,seite):'';
    L.forEach(function(c,i){if(c.classList.contains('falt'))return;var h=c.firstElementChild,k=seite+'|'+faltTitel(h),auf=still?k===wahl:k in m?!!m[k]:true,b=faltPfeil();c.dataset.falt=k;c.classList.add('falt');if(!auf)c.classList.add('zu');
      if(c.querySelector('.note.warn,.due,.err:not(:empty)')){var d=document.createElement('i');d.className='faltpunkt';h.appendChild(d)}
      b.setAttribute('aria-expanded',String(auf));h.appendChild(b)})})}
function faltUm(c,auf,sofort){if(!c||c.classList.contains('zu')!==auf)return;var h=c.getBoundingClientRect().height,b=c.querySelector(':scope>h2>.faltp');c.getAnimations&&c.getAnimations().forEach(function(a){a.cancel()});c.classList.remove('geht');
  c.classList.toggle('zu',!auf);var z=c.getBoundingClientRect().height;if(b)b.setAttribute('aria-expanded',String(auf));if(auf)gleitSpaeter();
  if(sofort||!c.animate||FALT.ruhe()||Math.abs(h-z)<2)return;
  c.classList.add('geht');var a=c.animate([{height:h+'px'},{height:z+'px'}],{duration:Math.min(420,FALT.MS+Math.abs(h-z)/8),easing:'cubic-bezier(.22,.8,.24,1)'}),fertig=function(){c.classList.remove('geht')};a.onfinish=fertig;a.oncancel=fertig;
  [].forEach.call(c.children,function(x){if(x.tagName!=='H2')x.animate(auf?[{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}]:[{opacity:1},{opacity:0}],{duration:auf?FALT.MS+60:FALT.MS-80,easing:'ease-out',fill:auf?'none':'forwards'}).onfinish=function(){if(!auf)this.cancel()}})}
/* liegt das Element in etwas Zugeklapptem, zuerst aufklappen */
function faltZeigen(el){try{for(var c=el&&el.closest&&el.closest('.falt.zu');c;c=c.parentElement&&c.parentElement.closest('.falt.zu')){if(el===c.firstElementChild)break;faltUm(c,true,true)}
  for(var d=el&&el.closest&&el.closest('details:not([open])');d;d=d.parentElement&&d.parentElement.closest('details:not([open])')){if(el.closest('summary')&&el.closest('details')===d)break;if(d.classList.contains('faltd'))d.open=true;else break}}catch(e){}}
['scrollIntoView','focus'].forEach(function(n){var P=n==='focus'?HTMLElement.prototype:Element.prototype,alt=P[n];if(typeof alt!=='function')return;P[n]=function(){if(this.closest&&(this.closest('.falt.zu')||this.closest('details.faltd:not([open])')))faltZeigen(this);return alt.apply(this,arguments)}});
document.addEventListener('click',function(ev){var h=ev.target&&ev.target.closest&&ev.target.closest('.falt>h2');if(!h)return;var b=ev.target.closest('button,a,input,select,label');if(b&&!b.classList.contains('faltp')&&h.contains(b))return;
  var c=h.parentNode,auf=c.classList.contains('zu');faltUm(c,auf);faltMerken(c.dataset.falt,auf)});

/* ---------- Andere aufklappbare Titel ---------- */
var FALT_OHNE='.ddgrp,.fset,.einr,.yxan,.kmcc';
function faltDetails(){[].forEach.call(document.querySelectorAll('details>summary:not([data-f])'),function(s){s.dataset.f='1';var d=s.parentNode;if(d.matches(FALT_OHNE)||s.querySelector('svg'))return;d.classList.add('faltd');
    var t=s.querySelector(':scope>.faltt');if(!t){t=document.createElement('span');t.className='faltt';while(s.firstChild)t.appendChild(s.firstChild);s.appendChild(t)}s.appendChild(faltPfeil('i'))})}

/* ---------- Datei wählen ---------- */
function dateiFeld(){
  [].forEach.call(document.querySelectorAll('input[type=file]:not([hidden]):not(.vh):not([data-df])'),function(e){if(getComputedStyle(e).display==='none')return;e.dataset.df='1';
    var w=document.createElement('div'),b=document.createElement('span'),n=document.createElement('span'),l=e.previousElementSibling;w.className='dfeld';b.className='btn';b.setAttribute('aria-hidden','true');n.className='dfn notr';
    b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 18v-6m-3 3 3-3 3 3"/></svg><span class="dft">Datei wählen</span>';
    /* steht darüber nochmals dasselbe, genügt der Knopf */
    if(l&&l.matches('.lab')&&faltTitel(l)==='Datei wählen')l.style.display='none';
    if(!e.getAttribute('aria-label')&&!(e.labels&&e.labels.length))e.setAttribute('aria-label',uiWort('Datei wählen'));
    e.parentNode.insertBefore(w,e);w.appendChild(e);w.appendChild(b);w.appendChild(n);
    ['dragenter','dragleave','drop'].forEach(function(t){e.addEventListener(t,function(){w.classList.toggle('zieht',t==='dragenter')})});e.addEventListener('change',function(){dateiName(w)})});
  /* leert die App das Feld wieder, verschwindet auch der Name */
  [].forEach.call(document.querySelectorAll('.dfeld'),dateiName)}
function dateiName(w){var e=w.querySelector('input'),n=w.querySelector('.dfn'),t=w.querySelector('.dft'),s=[].map.call(e&&e.files||[],function(f){return f.name}).join(', ');if(!n||(w.dataset.name||'')===s)return;w.dataset.name=s;n.textContent=s;t.textContent=s?'Andere Datei wählen':'Datei wählen'}

/* ---------- Seitlich schieben ---------- */
var GL={sel:null,da:new WeakMap(),gut:null,t:0,PX:150,HIN:1100,PAUSE:350,io:null,lauf:0};
/* alle Bereiche, die laut Stil seitlich laufen können */
function gleitWahl(){if(GL.sel!=null)return GL.sel;var L=[];(function geh(R){[].forEach.call(R||[],function(r){try{if(r.cssRules&&!r.selectorText){geh(r.cssRules);return}var x=r.style&&(r.style.overflowX||r.style.overflow);if(/auto|scroll/.test(x||''))L.push(r.selectorText)}catch(e){}})})([].reduce.call(document.styleSheets,function(a,s){try{return a.concat([].slice.call(s.cssRules))}catch(e){return a}},[]));
  L.push('[style*="overflow-x:"]','[style*="overflow:auto"]','[style*="overflow: auto"]');
  return GL.sel=L.filter(function(s,i){return s&&!/::|^(html|body|\.main|\.content|\.dialog)\b/.test(s)&&L.indexOf(s)===i}).join(',')}
function gleitMerk(){if(!GL.gut){try{GL.gut=JSON.parse(lsGet('davidsapp.gleit')||'{}')||{}}catch(e){GL.gut={}}}return GL.gut}
function gleitRand(e){var max=e.scrollWidth-e.clientWidth,x=Math.abs(e.scrollLeft),rtl=getComputedStyle(e).direction==='rtl',mehr=max-x>6,vor=x>6;e.classList.toggle('gl-r',rtl?vor:mehr);e.classList.toggle('gl-l',rtl?mehr:vor)}
function gleitStopp(e){var g=GL.da.get(e);if(g){g.still=true;if(g.raf)cancelAnimationFrame(g.raf);g.raf=0}}
function gleitLos(e){var g=GL.da.get(e);if(!g||g.still||g.raf||g.war||FALT.ruhe()||!e.isConnected||Math.abs(e.scrollLeft)>2)return;g.war=true;
  var weit=Math.min(e.scrollWidth-e.clientWidth,GL.PX,e.clientWidth*.5),v=getComputedStyle(e).direction==='rtl'?-1:1,t0=0,snap=e.style.scrollSnapType;if(weit<12)return;e.style.scrollSnapType='none';
  var weich=function(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2},ende=function(){g.raf=0;g.selbst=false;e.style.scrollSnapType=snap};g.selbst=true;
  (function schritt(t){if(g.still||!e.isConnected){ende();return}if(!t0)t0=t;var d=t-t0,p=d<GL.HIN?weich(d/GL.HIN):d<GL.HIN+GL.PAUSE?1:d<2*GL.HIN+GL.PAUSE?1-weich((d-GL.HIN-GL.PAUSE)/GL.HIN):0;e.scrollLeft=v*weit*p;
    if(d>=2*GL.HIN+GL.PAUSE){e.scrollLeft=0;ende();return}g.raf=requestAnimationFrame(schritt)})(performance.now())}
function gleitNeu(e){var g={still:!!gleitMerk()[gleitKey(e)],war:false,raf:0,selbst:false};GL.da.set(e,g);
  if(e.querySelector(':scope>table')){var z=e.querySelector('tr>:first-child');if(z&&z.offsetWidth<e.clientWidth*.45)e.classList.add('glfix')}
  e.addEventListener('scroll',function(){gleitRand(e);if(!g.selbst&&Math.abs(e.scrollLeft)>24&&!g.gut){g.gut=1;g.still=true;var m=gleitMerk();m[gleitKey(e)]=1;lsSet('davidsapp.gleit',JSON.stringify(m))}},{passive:true});
  ['pointerdown','touchstart','wheel','keydown','focusin'].forEach(function(n){e.addEventListener(n,function(){gleitStopp(e)},{passive:true})});
  if(!GL.io&&typeof IntersectionObserver==='function')GL.io=new IntersectionObserver(function(L){L.forEach(function(x){if(x.isIntersecting&&x.intersectionRatio>.6)setTimeout(function(){gleitLos(x.target)},700)})},{threshold:[0,.61,1]});if(GL.io)GL.io.observe(e)}
function gleitKey(e){return faltSeite()+'|'+String(e.className||'').replace(/\b(gl-l|gl-r|glfix)\b/g,'').trim().split(/\s+/)[0]}
function gleitSuchen(){GL.t=0;var s=gleitWahl();if(!s)return;[].forEach.call(document.querySelectorAll(s),function(e){if(!e.clientWidth||e.scrollWidth-e.clientWidth<10){if(GL.da.has(e))e.classList.remove('gl-r','gl-l');return}
  if(!/auto|scroll/.test(getComputedStyle(e).overflowX))return;if(!GL.da.has(e))gleitNeu(e);gleitRand(e)})}
function gleitSpaeter(){if(GL.t)return;GL.t=setTimeout(gleitSuchen,180)}
window.addEventListener('resize',gleitSpaeter);

/* Arabisch und Persisch: Abstände, die nur auf einer Seite stehen, wechseln die Seite (sonst klebt das Wort am Zeichen). Eigene Regeln mit [dir=rtl] gehen vor */
var RTL_FERTIG=false;
function rtlAbstand(){if(RTL_FERTIG||document.documentElement.dir!=='rtl')return;RTL_FERTIG=true;
  var Z=[],da={};[].forEach.call(document.styleSheets,function(s){var R=null;try{R=s.cssRules}catch(e){}if(R)[].forEach.call(R,function(r){var q=r.selectorText;if(!q)return;
    if(/\[dir=/.test(q)){if(/margin/.test(r.cssText))q.split(',').forEach(function(x){da[x.replace(/^\s*(?:html)?\[dir="?rtl"?\]\s*/,'').trim()]=1});return}
    var c=r.style,l=c.marginLeft,b=c.marginRight;if((!l&&!b)||l===b||/^-/.test(l)||/^-/.test(b)||c.left||c.right)return;
    q.split(',').forEach(function(x){Z.push([x.trim(),l,b])})})});
  var st=document.createElement('style');st.textContent=Z.filter(function(z){return !da[z[0]]}).map(function(z){return '[dir=rtl] '+z[0]+'{margin-left:'+(z[2]||'0')+';margin-right:'+(z[1]||'0')+'}'}).join('')+'[dir=rtl] svg[style*="max-width:420px"] text{direction:ltr}';document.head.appendChild(st)}
(function(){var geplant=false;function lauf(){geplant=false;try{rtlAbstand()}catch(e){}try{faltKarten();faltDetails()}catch(e){console.warn('Kästchen',e)}try{dateiFeld()}catch(e){console.warn('Datei',e)}gleitSpaeter()}
  if(window.MutationObserver)new MutationObserver(function(L){if(geplant||!L.some(function(m){return m.addedNodes.length}))return;geplant=true;Promise.resolve().then(lauf)}).observe(document.documentElement,{childList:true,subtree:true});lauf()})();

