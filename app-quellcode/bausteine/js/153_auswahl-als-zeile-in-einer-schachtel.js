/* ⟪Baustein auswahl242⟫ */
/* ===== 2.42.0: Auswahl als Zeile in einer Schachtel statt frei stehender Knopfreihen =====
   Jede Reihe (.seg), aus der man etwas auswählt, wird nach dem Zeichnen zu einer Zeile: links das Wort, rechts der gewählte Wert. Antippen öffnet die Liste.
   Es sind dieselben Knöpfe wie vorher, sie stehen nur in der Liste. Darum greifen alle bestehenden Handler unverändert. */
var AWZ={auf:null,anz:'',anzAuf:false};
/* Das Wort vor der Auswahl, wo keines danebensteht (Schlüssel: data-act, bei mehreren Reihen mit data-f) */
var AWZ_LAB={'vk-za':'Zahlungsart','aview':'Liste','flt:status':'Status','flt:art':'Art','vflt:wer':'Wer','vflt:status':'Status','vflt:typ':'Art','pak-f:stand':'Status','pak-f:art':'Art','dview':'Ansicht','dflt':'Art','dstat':'Status','dmode':'Zeigen',
  'kal-view':'Ansicht','kal-ort':'Standort','bil-tab':'Ansicht','off-set:f':'Zeigen','off-set:p':'Person','aw-set:mode':'Zeitraum','aw-set:kz':'Zeigen','aw-set:grp':'Aufteilung','my-standort':'Standort','vz-pct':'Betrag','lf-art':'Lieferung','km-rs-ziel':'Empfänger',
  'mwd-sub':'Abrechnung','sicht':'Firma','anfe-basis':'Anfahrt','anf-adm':'Anfahrt','vg-st':'Status','pk-kat':'Kategorie','katp-kat':'Kategorie','katp-plat':'Plattform','sgo-s':'Reihenfolge','wd-window-set':'Frist','kr-modus':'Formular'};
/* Hier darf mehr als eines gewählt sein */
var AWZ_MEHR={'ans-arbeit':1,'ans-br':1,'ans-ber':1,'ze-arbeitstag':1,'ze-schultag':1,'ma-tag':1,'fz-tag':1,'ktr-pq':1};
function awzKn(seg){return [].filter.call(seg.children,function(b){return b.tagName==='BUTTON'&&b.hasAttribute('aria-pressed')})}
function awzKey(seg){var b=awzKn(seg)[0],f=b&&(b.dataset.f||b.dataset.k);return b?(b.dataset.act||'')+(f?':'+f:''):''}
function awzMehr(seg){var B=awzKn(seg),a=B[0]&&B[0].dataset.act;if(B[0]&&B[0].dataset.mode==='single')return false;return !!(AWZ_MEHR[a]||B.some(function(b){return b.classList.contains('chip')})||B.filter(function(b){return b.getAttribute('aria-pressed')==='true'}).length>1)}
function awzWort(b){var t='';[].forEach.call(b.childNodes,function(n){if(n.nodeType===3)t+=n.nodeValue;else if(n.nodeType===1&&!/^(SMALL|SVG|I)$/i.test(n.tagName))t+=n.textContent});t=t.replace(/\s+/g,' ').trim();return t||b.getAttribute('aria-label')||b.textContent.trim()}
/* Den gewählten Wert rechts in der Zeile nachführen (nach dem Antippen, beim Sprachwechsel, wenn ein Zähler sich ändert) */
function awzSync(d){var seg=d.querySelector('.seg'),s=d.querySelector(':scope>summary>.ddsum');if(!seg||!s)return;
  var L=awzKn(seg).filter(function(b){return b.getAttribute('aria-pressed')==='true'}).map(awzWort).filter(Boolean),t=L.join(', ')||d.dataset.wert||'',v=s.querySelector('.notr'),p=s.querySelector('.awz-leer');
  if(v&&v.textContent!==t)v.textContent=t;if(v)v.hidden=!t;if(p)p.hidden=!!t}
function awzBauen(seg){
  var fach=seg.closest('.ddbody');if(seg.dataset.awz||seg.closest('[data-awz="0"]')||(fach&&!fach.parentNode.classList.contains('kfach')))return null;   /* in einem Fach mit Feldern ist auch jede Auswahl eine Zeile */
  var B=awzKn(seg),erst=seg.firstElementChild,titel=erst&&erst.tagName==='SPAN'?erst:null;   /* «Plattform:» steht vor den Knöpfen in derselben Reihe */
  if(B.length===1&&!titel&&(seg.classList.contains('filters')||/^(alle)?$/.test(B[0].dataset.v||'')&&B[0].dataset.v!=null)){seg.style.display='none';seg.dataset.awz='1';return null}   /* nur «Alle»: nichts zu wählen */
  if(B.length<2||[].some.call(seg.children,function(c){return c!==titel&&c.tagName!=='BUTTON'}))return null;
  if(titel)titel.remove();
  seg.dataset.awz='1';
  var key=awzKey(seg),mehr=awzMehr(seg),par=seg.parentNode,lab=null,hin=[],v=seg.previousElementSibling;
  while(v&&v.matches('.hint,.fhint')&&!v.matches('p.lead')&&hin.length<2){hin.unshift(v);v=v.previousElementSibling}
  if(v&&v.classList.contains('lab')&&!v.querySelector('input,select,textarea'))lab=v;else hin=[];
  var d=document.createElement('details'),s=document.createElement('summary'),b=document.createElement('div'),w=document.createElement('span');
  d.className='ddgrp awz'+(mehr?' mehr':'');d.dataset.k=key;b.className='ddbody';w.className='ddsum';
  w.innerHTML='<span class="notr"></span><span class="awz-leer">'+(seg.closest('#content')&&B[0].dataset.act==='opt'&&!/^(abrechnung|ort)$/.test(B[0].dataset.gid||'')?'freiwillig':'auswählen …')+'</span>';
  par.insertBefore(d,seg);
  if(lab){if(lab.tagName==='LABEL'){var x=document.createElement('span');x.className='lab';while(lab.firstChild)x.appendChild(lab.firstChild);lab.remove();lab=x}s.appendChild(lab)}
  else{var l=seg.dataset.lab||AWZ_LAB[key]||'';if(l){var y=document.createElement('span');y.className='lab';y.textContent=l;s.appendChild(y)}else d.classList.add('ohne')}
  s.appendChild(w);s.insertAdjacentHTML('beforeend',I.chev);b.appendChild(seg);d.appendChild(s);d.appendChild(b);
  if(seg.style.marginBottom||seg.style.margin){d.style.marginBottom=seg.style.marginBottom||'';seg.style.margin='0'}
  /* Erklärungen stehen unter der Funktion, nicht dazwischen */
  hin.reverse().forEach(function(h){if(mehr&&/^(Mehrere möglich\.?)$/.test(h.textContent.trim())){h.remove();return}d.parentNode.insertBefore(h,d.nextSibling);h.classList.add('awz-hin')});
  if(mehr&&AWZ.auf&&AWZ.auf===awzOrt()+key)d.open=true;
  awzSync(d);return d}
function awzOrt(){return S.view+'|'+S.tab+'|'+(S.id||S.eid||'')+'|'+(document.getElementById('scrim')?'d':'')+'|'}
/* Direkt untereinander stehende Zeilen bilden eine Schachtel */
function awzNaht(d){var p=d.previousElementSibling;if(p&&p.classList.contains('awz')){p.classList.add('awz-v');d.classList.add('awz-n')}}
/* Mehrere Filter oben auf einer Seite kommen zusammen in die Schachtel «Anzeigen»: zugeklappt eine Zeile, die Liste beginnt gleich darunter */
function awzSeite(){return S.view+'|'+S.tab}
function awzAnzeigen(C){var R=[].filter.call(C.children,function(x){return x.classList.contains('awz')&&!x.classList.contains('mehr')});if(R.length<2)return;
  if(AWZ.anz!==awzSeite()){AWZ.anz=awzSeite();AWZ.anzAuf=false}
  var d=document.createElement('details');d.className='ddgrp anz';d.id='anzBox';d.open=AWZ.anzAuf;
  d.innerHTML='<summary><span class="lab">Anzeigen</span><span class="ddsum notr"></span>'+I.chev+'</summary><div class="anz-in"></div>';
  C.insertBefore(d,R[0]);var z=d.lastChild,letzte=d;R.forEach(function(r){r.classList.remove('awz-v','awz-n');z.appendChild(r)});
  awzAnzSync(d)}
function awzAnzSync(d){var t=[].map.call(d.querySelectorAll('.awz>summary>.ddsum>.notr'),function(x){return x.textContent}).filter(Boolean).join(' · '),s=d.querySelector(':scope>summary>.ddsum');if(s&&s.textContent!==t)s.textContent=t}
function awzAlle(root){var L=(root||document.body).querySelectorAll('.seg:not([data-awz])'),neu=[];
  [].forEach.call(L,function(s){try{var d=awzBauen(s);if(d)neu.push(d)}catch(e){console.warn(e)}});
  [].forEach.call((root||document.body).querySelectorAll('.awz.zr:not([data-an])'),function(d){d.dataset.an='1';awzSync(d);neu.push(d)});
  if(!neu.length)return;neu.forEach(awzNaht);
  var C=[];neu.forEach(function(d){var p=d.parentNode;if(p&&C.indexOf(p)<0&&(p.id==='homeBody'||p.matches&&p.matches('[data-anz]')))C.push(p)});C.forEach(function(c){try{awzAnzeigen(c)}catch(e){console.warn(e)}})}
new MutationObserver(function(M){var neu=false,Z=[];
  M.forEach(function(m){var t=m.target.nodeType===3?m.target.parentNode:m.target;if(m.type==='childList'&&m.addedNodes.length)neu=true;
    var z=t&&t.closest&&t.closest('.awz');if(z&&!t.closest('summary')&&Z.indexOf(z)<0)Z.push(z)});
  if(neu)awzAlle();
  Z.forEach(function(d){if(d.isConnected){awzSync(d);var a=d.closest('.anz');if(a)awzAnzSync(a)}})
}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-pressed']});
/* Nach der Wahl geht die Liste zu; darf man mehrere wählen, bleibt sie offen (auch wenn die Seite neu gezeichnet wird) */
window.addEventListener('click',function(ev){var t=ev.target,b=t&&t.closest&&t.closest('.awz .ddbody button');
  if(b){var d=b.closest('.awz');if(d.classList.contains('mehr')){AWZ.auf=awzOrt()+d.dataset.k;return}
    setTimeout(function(){if(!d.isConnected)return;var f=d.contains(document.activeElement);d.open=false;awzSync(d);if(f)try{d.querySelector('summary').focus({preventScroll:true})}catch(e){}},0);return}
  var s=t&&t.closest&&t.closest('summary'),p=s&&s.parentNode;if(!p||!p.classList)return;if(p.classList.contains('ddgrp')&&!p.open)setTimeout(function(){fachZeigen(p)},40);
  if(p.id==='anzBox'){AWZ.anz=awzSeite();AWZ.anzAuf=!p.open;return}
  if(p.classList.contains('awz')){AWZ.auf=null;if(!p.open)[].forEach.call((p.closest('#scrim')||document).querySelectorAll('.awz[open]:not(.mehr)'),function(x){if(x!==p)x.open=false})}
},true);
awzAlle();
/* Öffnet man ein Fach oder eine Liste am unteren Rand, rückt sie so weit hinauf, dass man den Inhalt sieht (nie höher als bis zum oberen Rand) */
function fachZeigen(d){if(!d.isConnected||!d.open)return;var w=d.parentElement;while(w&&w!==document.body&&!(/auto|scroll/.test(getComputedStyle(w).overflowY)&&w.scrollHeight>w.clientHeight+2))w=w.parentElement;if(!w)return;
  var seite=w===document.body,W=seite?{top:0,bottom:innerHeight}:w.getBoundingClientRect(),r=d.getBoundingClientRect(),unten=Math.min(W.bottom,innerHeight),oben=Math.max(W.top,0)+10;
  [].forEach.call(document.querySelectorAll('#scrim .foot,.bnav,.floatnav'),function(x){if(x.closest('#scrim')&&!w.contains(x))return;if(document.getElementById('scrim')&&!x.closest('#scrim'))return;var q=x.getBoundingClientRect();if(q.height&&q.top>oben+120&&q.top<unten&&q.bottom>unten-30)unten=q.top});
  var um=Math.min(r.bottom-unten+16,r.top-oben);if(um>6)(seite?window:w).scrollBy({top:um,behavior:'smooth'})}
/* Zeichnet ein Fenster sich nach einer Wahl neu, bleibt es an derselben Stelle stehen (vorher sprang es nach oben) */
var DLG_KOPF='',openDialogV242a=openDialog;
openDialog=function(html){var d=document.querySelector('#scrim .dialog'),y=d?d.scrollTop:0,m=/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(String(html||'')),t=m?m[1]:'',alt=DLG_KOPF,r=openDialogV242a.apply(this,arguments);DLG_KOPF=t;
  if(d&&y>0&&t&&t===alt){var n=document.querySelector('#scrim .dialog');if(n&&n!==d)n.scrollTop=y}return r};
/* Zeit-Rad: Man kann drehen oder den gewünschten Wert einfach antippen */
document.addEventListener('click',function(ev){var d=ev.target&&ev.target.closest&&ev.target.closest('.wheel div[data-i]');if(d)d.parentNode.scrollTop=(+d.dataset.i||0)*(d.offsetHeight||44)});

