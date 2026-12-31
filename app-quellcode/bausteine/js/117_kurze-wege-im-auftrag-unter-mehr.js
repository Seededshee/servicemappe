/* ⟪Baustein ordnung231⟫ */
/* ===== 2.31: Kurze Wege im Auftrag, unter «Mehr» und beim Erfassen =====
   - Auftrag: «Nächster Schritt» steht zuoberst. Karten ohne Inhalt (Geräte, Pakete, Notizen, Reklamationen, Testgeräte) sind zu Knöpfen unter
     «Dazu erfassen» geworden. Wer den Auftrag wann erfasst hat, steht unten.
   - «Mehr» ist in vier Gruppen geteilt.
   - Die Auftragsnummer ist beim Erfassen schon eingetragen (Vorschlag der App, änderbar), ausser die Firma nummeriert anders.
   - Fenster und Formularwahl zeigen nur, was zur eigenen Arbeit gehört (Einstellungen › Ansicht). */
(function(){var st=document.createElement('style');st.textContent='.dazu .actions{margin-top:0;gap:8px}.aufunten{margin-top:18px}.aufunten .ameta{margin:0 0 6px!important}.orow{grid-template-rows:auto auto 1fr}.orow>.who,.orow>.meta{align-self:start}.orow>.side,.cols2 .orow>.side,.calday .orow>.side,.daylist .orow>.side{grid-row:1/4}';document.head.appendChild(st)})();
function aufOrdnen(meta,ueb){var d=document.createElement('div');d.innerHTML=ueb;try{
  var c=d.querySelector('.cols2'),L=c&&c.children[0],R=c&&c.children[1];if(!L||!R)return meta+ueb;
  var nx=c.querySelector('.card.next');if(nx)L.insertBefore(nx,L.firstChild);
  var K=[];function leer(card){var n=card.querySelector('h2 .cnt');return !!card.querySelector('.emptyline')||(n&&n.textContent.trim()==='0')}
  [].forEach.call(d.querySelectorAll('.card'),function(card){var b=card.querySelector('[data-act="pak-neu"],[data-act="vg-new-a"],[data-act="tg-neu"]')||(card.classList.contains('gueb')?card.querySelector('.actions [data-act="asec"]'):null),note=card.classList.contains('notizcard')?card.querySelector('[data-act="a-notizen"]'):null;
    if(card===nx||!(b||note))return;if(b&&leer(card)&&!dazuPasst(b)&&!card.querySelectorAll('.orow,.kvrow,.grow,li').length){card.remove();return}
    if(note){if(!/^0$/.test(((card.querySelector('.cnt')||{}).textContent||'').trim()))return;K.push('<button type="button" class="btn sm" data-act="a-notizen">'+I.pen+'Notiz schreiben</button>');card.remove();return}
    if(!leer(card)||card.querySelectorAll('.orow,.kvrow,.grow,li').length)return;b.className='btn sm';K.push(b.outerHTML);card.remove()});
  if(K.length){var z=document.createElement('div');z.className='card dazu';z.innerHTML='<h2>Dazu erfassen</h2><div class="actions">'+K.join('')+'</div>';L.appendChild(z)}
  var u=document.createElement('div');u.className='aufunten';u.innerHTML=meta;d.appendChild(u)}catch(e){console.warn(e);return meta+ueb}return d.innerHTML}

/* ---------- «Mehr» in Gruppen ---------- */
var MEHR_GRP=[['Büro',['rech','belege','docs','kontakte','mail','katalog','spesen','zeit','msg']],['Hilfe',['anl-dlg','nfb-open','schul-open']],['Einstellungen und Konto',['einst','admin','sync','lock']],['Werkzeuge',[]]];
var mehrHTMLV231o=mehrHTML;
mehrHTML=function(){var h=mehrHTMLV231o.apply(this,arguments);try{var d=document.createElement('div');d.innerHTML=h;var aus=d.querySelector('.mgrp'),G=MEHR_GRP.map(function(g){return {t:g[0],k:g[1],r:[]}}),rows=[].filter.call(d.querySelectorAll('.mrow'),function(b){return !aus||!(aus.compareDocumentPosition(b)&4)});
  if(rows.length<6)return h;var ort=rows[0].closest('.mlist');
  rows.forEach(function(b){var m=b.dataset.act==='vorlagen-open'&&b.querySelector('small');if(m)m.textContent=hatSg()?'Textbausteine für Befund und Arbeiten':'Textbausteine für Kostenvoranschlag und E-Mail'});
  rows.forEach(function(b){var k=b.dataset.act==='nav'?b.dataset.t:b.dataset.act,z=G.filter(function(g){return g.k.indexOf(k)>=0})[0]||G[G.length-1];z.r.push({b:b,i:z.k.indexOf(k)})});
  var neu=document.createElement('div');G.sort(function(a,b){var o=['Büro','Werkzeuge','Hilfe','Einstellungen und Konto'];return o.indexOf(a.t)-o.indexOf(b.t)}).forEach(function(g){if(!g.r.length)return;g.r.sort(function(a,b){return a.i-b.i});var t=document.createElement('h3');t.className='mgrp';t.textContent=g.t;neu.appendChild(t);var l=document.createElement('div');l.className='mlist';g.r.forEach(function(x){l.appendChild(x.b)});neu.appendChild(l)});
  ort.parentNode.insertBefore(neu,ort);[].forEach.call(d.querySelectorAll('.mlist'),function(l){if(!l.children.length)l.remove()});return d.innerHTML}catch(e){console.warn(e);return h}};

/* ---------- Erfassen: Auftragsnummer vorgeschlagen, klare Worte, passende Formulare ---------- */
function nrAuto(){var L=recs('auftrag').filter(function(a){return !a.probe&&!a.direkt}).sort(function(a,b){return (b.createdAt||0)-(a.createdAt||0)}).slice(0,5);return !L.length||L.some(function(a){return !!nrZiffern(a)})}
NEWKIND.termin.t='Servicegang planen';
function sgFormFiltern(){var A=ansicht(),d=document.querySelector('#scrim .dialog');if(!d||!A.gesetzt||!A.arbeit.length)return;var B=[].slice.call(d.querySelectorAll('[data-act="nf-type"]')),weg=B.filter(function(b){return A.arbeit.indexOf(ANS_KIND[b.dataset.v])<0&&b.getAttribute('aria-pressed')!=='true'});if(weg.length<B.length)weg.forEach(function(b){b.hidden=true})}
var nfDetailsV231o=nfDetails;
nfDetails=function(){try{if(NF.kind&&NF.kind!=='eu'&&!NF.addTo&&NF.nr==null&&nrAuto())NF.nr=naechsteNr()}catch(e){}
  var r=nfDetailsV231o.apply(this,arguments);try{sgFormFiltern();var f=$('#nfNr'),b=document.querySelector('#scrim [data-act="nf-nr"]');if(f&&b&&f.value&&f.value===b.dataset.v){b.hidden=true;var l=f.closest('.fld').querySelector('.lab');if(l)l.textContent='Auftrags-Nr.'}}catch(e){}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="add-termin"]');if(b)setTimeout(function(){try{sgFormFiltern()}catch(e){}},0)});

/* ---------- Brief zur Rechnung und zum Kostenvoranschlag ohne Gerät ----------
   «Ihr Gerät wurde von uns geprüft und betreut» passt nicht zu Garten, Reinigung oder Beratung. Ist im Auftrag kein Gerät erfasst (oder nur ein
   Kurz-Rapport da), gilt der neutrale Brief der direkten Rechnung. */
function ohneGeraet(a){if(!a||a.kind!=='auftrag'||a.art==='verkauf')return false;var art=auftragArt(a);if(art==='installation'||art==='bestellung')return false;
  if((a.geraete||[]).some(function(x){return String(x.name||x.sn||'').trim()}))return false;
  return !einsaetzeOf(a).some(function(e){var f=e.f||{};return !e.kurz&&(f.mrp_haus||f.mrp_multiroom||f.mrp_sprache||f.mrp_app||String(f.geraet_modell||'').trim())})}
function briefNeutral(a){return istDirekt(a)||(!(a&&a.vertragId)&&ohneGeraet(a))}
var leistContextV231=leistContext;leistContext=function(a){var c=leistContextV231.apply(this,arguments);if(ohneGeraet(a)){c.system=false;c.hasGer=false;c.geraet=''}return c};

/* Listen am Handy: Der Punkt vor der Telefonnummer bleibt bei der Adresse und beginnt keine neue Zeile */
var orderRowV231=orderRow;orderRow=function(){return orderRowV231.apply(this,arguments).replace(' · <span class="tel ','\u00a0· <span class="tel ')};

