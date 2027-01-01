/* ⟪Baustein seiten246⟫ */
/* ===== 2.46: Lange Seiten kürzer (David, 1.1.2027, 11:59: «Dampfe die neuen langen Seiten wieder zusammen, mach passende überschriften, nichts doppeln - sonst verweise machen») =====
   1. Auf jeder Seite ist nur ein Kasten offen (kachel246).
   2. Steht im einzigen Kasten einer Seite dasselbe wie im Titel der Seite, fällt die Überschrift weg.
   3. Was schon oben steht, steht unten nicht noch einmal: Der Aufwand ist auf der Übersicht ein Verweis, die Hauptadresse steht nur bei den Kundendaten, E-Mail schreibt man bei «Kontakt». */
function seitenGleich(a,b){function n(t){return String(t||'').toLowerCase().replace(/&/g,'und').replace(/[\s\u00ad\u2060-]+/g,' ').trim()}return !!n(a)&&n(a)===n(b)}
function seitenKurz(){var M=document.querySelector('.main');if(!M||!Auth.unlocked)return;var v=S.view,heim=!v||v==='home',x,y,c;
  /* Überschrift wie der Titel der Seite */
  if(heim){var T=document.querySelector('.topbar .title b'),H=[].filter.call(M.querySelectorAll('.card>h2'),function(h){return h===h.parentNode.firstElementChild&&!h.parentNode.parentNode.closest('.card')&&h.offsetParent!==null||h.classList.contains('dopp')});
    if(T&&H.length===1&&!H[0].classList.contains('dopp')&&!H[0].querySelector('button,.pill')&&seitenGleich(faltTitel(H[0]),faltTitel(T)))H[0].classList.add('dopp')}
  if(v==='kunde'){
    /* «Kunden entfernen» steht als Zeile ganz unten, nicht mitten auf der Seite unter «Admin» */
    x=M.querySelector('.card .actions [data-act="k-del"]');c=x&&x.closest('.card');if(c){y=[].filter.call(M.querySelectorAll('.card'),function(k){return k!==c&&!k.parentNode.closest('.card')}).sort(function(a,b){return a.getBoundingClientRect().bottom-b.getBoundingClientRect().bottom}).pop();if(y){y.insertAdjacentHTML('afterend','<div class="kweg">'+zl([{act:'k-del',d:{id:x.dataset.id},ic:I.trash,t:'Kunden entfernen',s:'Nur möglich, wenn keine Aufträge mehr daran hängen. Wird auf allen Geräten entfernt.',cls:'rot'}])+'</div>');c.remove()}}
    seitenMail(M,M.querySelector('.kmtpl>.btn.primary[data-act="mail-new"]'))}
  if(v==='auftrag'&&(S.asec||'ueb')==='ueb'){seitenMail(M,M.querySelector('.actions>.btn[data-act="km-neu"][data-a]'));
    /* mehrere nächste Schritte: je eine Zeile statt Satz und Knopf */
    x=M.querySelector('.card.next');if(x&&!x.dataset.kurz){x.dataset.kurz='1';var A=[].slice.call(x.querySelectorAll(':scope>.step2')),L=A.map(function(s){var B=s.querySelectorAll('button');return B.length===1&&s.querySelector('p')?B[0]:null});
      if(A.length>1)A.forEach(function(s,i){var b=L[i];if(!b)return;var d={};Object.keys(b.dataset).forEach(function(k){if(k!=='act')d[k]=b.dataset[k]});var g=b.querySelector('svg'),z=document.createElement('div');z.innerHTML=zl([{act:b.dataset.act,d:d,ic:g?g.outerHTML:I.pen,t:s.querySelector('p').innerHTML,s:esc([].map.call(b.childNodes,function(n){return n.nodeType===3?n.nodeValue:n.nodeName==='SPAN'?n.textContent:''}).join('').trim())}]);s.replaceWith(z.firstChild)})}}
  if(v==='auftrag'&&S.asec==='docs'){/* Seltenes steht zuletzt */x=M.querySelector('.card.admdocs');y=x&&[].filter.call(x.parentNode.children,function(k){return k!==x&&k.classList.contains('card')}).pop();if(y&&x.compareDocumentPosition(y)&4)y.after(x)}
}
/* E-Mail schreibt man bei «Kontakt»: Die Zeile öffnet das Schreibfenster der App, der zweite Knopf fällt weg */
function seitenMail(M,b){var a=M.querySelector('.contact a.tlink[href^="mailto:"]');if(!b||!a||!pMail())return;var n=document.createElement('button');n.type='button';n.className=a.className;n.innerHTML=a.innerHTML;Object.keys(b.dataset).forEach(function(k){n.dataset[k]=b.dataset[k]});a.replaceWith(n);var p=b.parentNode;b.remove();if(p.classList.contains('kmtpl')&&!p.querySelector('button'))p.remove()}
var faltKartenV246=faltKarten;faltKarten=function(){try{seitenKurz()}catch(e){console.warn('Seite',e)}return faltKartenV246.apply(this,arguments)};
/* Auf der Übersicht ist der Aufwand ein Verweis */
arbCardHTML=function(a){var s=arbSumme(a),c=arbSummeChf(a);return '<div class="kweg">'+zl([{act:'asec',d:{v:'arbeit'},ic:I.clock,t:'Aufwand',w:fmtHM(s.t)+' h · '+CUR()+' '+chf(c.t),roh:1}])+'</div>'};
(function(){var st=document.createElement('style');st.textContent='.card>h2.dopp{display:none}.kweg{margin:12px 0}.card.next>.zl{margin:0}.card.next>.zl+.zl{margin-top:0;border-top:0;border-top-left-radius:0;border-top-right-radius:0}.card.next>.zl:not(:last-child){border-bottom-left-radius:0;border-bottom-right-radius:0}.card.next>.zl+.zl{border-top:1px solid var(--line)}button.tlink{width:100%;border:0;font:inherit;text-align:start;cursor:pointer}'+
  '.zedet.faltd>summary{flex-direction:row;align-items:center}@media(max-width:760px){nav#mnav~* #content .sheet>h1,body:has(nav#mnav) #content .sheet>h1{display:none}}';document.head.appendChild(st)})();
