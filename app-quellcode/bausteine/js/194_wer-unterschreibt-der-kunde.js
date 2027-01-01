/* ⟪Baustein sign246⟫ */
/* ===== 2.46: Wer unterschreibt? Der Kunde (David, 1.1.2027, 08:28: «So sieht es aus als müsse der Mitarbeiter unterschreiben») =====
   Der Schritt heisst «Unterschrift des Kunden», im ausführlichen und im kurzen Formular. Der Techniker steht ganz unten («Nim den Techniker einfach nach ganz unten»).
   Ist sein Feld noch leer, steht grau der Name darin, den die App beim Unterschreiben von selbst einträgt (sgWerSetzen). */
Object.keys(SCHEMA).forEach(function(t){(SCHEMA[t].sections||[]).forEach(function(s){if(s.special==='sign'){s.t='Unterschrift des Kunden';s.short='Unterschrift'}})});
function sgWerName(e){var u=e&&e.zugewiesen&&rec(e.zugewiesen),n=String(u&&u.name||e&&e.zugewiesenName||userName()||'').trim();return /^admin(istrator)?$/i.test(n)?'':n}
signSecHTML=function(e){var h=signHTML(e).replace('<h1>Unterschrift</h1>','<h1>Unterschrift des Kunden</h1>'),n=e.status==='erledigt'?'':sgWerName(e);if(e.type!=='SR')return h;
  return h+'<div class="sgtech">'+itemHTML(e,{grid:[{k:'techniker',l:'Techniker',suggest:1}]}).replace('data-k="techniker"','data-k="techniker"'+(n?' placeholder="'+esc(n)+'"':''))+'</div>'};
var krfListeV246=krfListe;krfListe=function(e){var L=krfListeV246.apply(this,arguments);L.forEach(function(x){if(x.id==='sig'){x.t='Unterschrift des Kunden';x.kurz='Unterschrift'}});return L};
(function(){var st=document.createElement('style');st.textContent='.signer{padding-bottom:6px}.signer>.grid:last-child{margin-bottom:0}.sgtech{margin:20px 0 0;padding:20px 0 0;border-top:1px solid var(--line)}.sgtech .fld,.sgtech .grid{margin-bottom:0}@media (max-width:339px){.casebar .uhrbtn svg{display:none}.casebar .title{min-width:90px}}';document.head.appendChild(st)})();
