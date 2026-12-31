/* ⟪Baustein aus243⟫ */
/* ===== 2.43: Was die Firma nicht braucht, kommt nirgends mehr vor =====
   Bisher verschwanden Kachel, Seite und Knopf eines ausgeschalteten Bereichs. Übrig blieben einzelne Filter, Zeilen und Wörter («Bestellung offen»,
   «Neuer Servicegang» …). Hier stehen alle diese Stellen beisammen.
   Servicegänge gibt es nur, wenn die Firma vor Ort arbeitet, montiert oder eine Werkstatt hat. Sonst heisst ein Auftrag einfach «Auftrag», ohne
   Termine, Techniker, Anfahrt und Rapporte. Ein alter Auftrag, der schon Servicegänge hat, zeigt sie weiter: Daher kommen die Stunden auf der Rechnung. */
function hatSg(){return braucht('service')||braucht('montage')||braucht('werkstatt')}
function sgIn(a){return hatSg()||!!(a&&a.kind==='auftrag'&&einsaetzeOf(a).length)}
var ART_BD={reparatur:'service',werkstatt:'werkstatt',installation:'montage',bestellung:'bestell',verkauf:'laden'};
/* Arten zum Auswählen: nur, was die Firma braucht. Was schon gewählt ist (jetzt), bleibt in der Liste */
function artWahl(L,jetzt){var ja=hatSg();return L.filter(function(x){var b=ART_BD[x[0]];return !b||x[0]===jetzt||braucht(b)||(!ja&&x[0]==='reparatur')}).map(function(x){return !ja&&x[0]==='reparatur'?['reparatur','Auftrag'].concat(x.slice(2)):x})}
/* Art eines neuen Auftrags, wenn niemand eine wählt */
function artVorgabe(){return braucht('service')||!hatSg()?'reparatur':braucht('werkstatt')?'werkstatt':'installation'}
/* Arbeitsbereiche der Mitarbeitenden */
function berDa(k){return k==='service'?hatSg():k==='laden'?(braucht('laden')||braucht('werkstatt')||braucht('bestell')):true}
/* Namen, die vom Bereich abhängen. Läuft bei jedem Zeichnen mit (bedarfKlassen) */
function bedarfNamen(){var ja=hatSg(),be=braucht('bestell'),eu=braucht('eu');ART.reparatur=ja?'Serviceeinsatz':'Auftrag';ART_KURZ.reparatur=ja?'Service':'Auftrag';
  VG_RKAT.forEach(function(x){if(x[0]==='service')x[1]=ja?'Service / Arbeit':'Arbeit'});PAK_ART.forEach(function(x){if(x[0]==='kunde')x[3]=ja?'Reparatur zurück, Bestellung liefern':'Bestellung liefern';else if(x[0]==='rein')x[3]=ja?'Gerät zur Reparatur, Rückgabe':'Rückgabe'});
  DOC_FILTER.forEach(function(x){if(x[0]==='kv')x[1]=eu?'KV und Erste Übersichten':'Kostenvoranschläge'});ADM_DIRS.auf.t=be?'Aufträge & Bestellungen':'Aufträge';ADM_DIRS.fin.t=braucht('bil')?'Bilanz & Steuern':'Umsatz & Steuern'}

/* Hilfe («?») zu etwas, das es in dieser Firma nicht gibt, fällt weg */
var QH_BD=[[/Servicegang|Servicegäng|Servicerapport|Techniker|Anfahrt|Befund|Reparatur/,'sg'],[/Werkstatt/,'werkstatt'],[/Installation|installier/,'montage'],[/Verkauf|verkauf/,'laden'],[/[Bb]estell|\bPaket/,'bestell'],[/Katalog/,'katalog'],[/Erste Übersicht|Ersten Übersicht/,'eu'],[/Pendenz|Reklamation|Rückruf/,'pend'],[/Zeiterfassung|stempel/,'zeit'],[/Spesen/,'spesen'],[/Newsletter|Rundschreiben/,'news'],[/Briefanger|Messenger/,'msg'],[/Bilanz|Buchhaltung|Buchung/,'bil']];
var qhV243=qh;qh=function(t){try{if(t&&Auth.unlocked&&QH_BD.some(function(x){return x[0].test(t)&&(x[1]==='sg'?!hatSg():!braucht(x[1]))}))return ''}catch(e){}return qhV243.apply(this,arguments)};

/* ---------- Auftrag ---------- */
var asecForV243=asecFor;asecFor=function(a){var L=asecForV243.apply(this,arguments);if(!a||sgIn(a))return L;L=L.filter(function(x){return x[0]!=='termine'}).map(function(x){return x[0]==='vorb'?['vorb','Artikel']:x});if(neuKauf()&&!istDirekt(a)&&a.art!=='verkauf'&&!L.some(function(x){return x[0]==='vorb'}))L.splice(1,0,['vorb','Artikel']);return L};
var persCardHTMLV243=persCardHTML;persCardHTML=function(a){return sgIn(a)?persCardHTMLV243.apply(this,arguments):''};
var sgPlanCardHTMLV243=sgPlanCardHTML;sgPlanCardHTML=function(a){return hatSg()?sgPlanCardHTMLV243.apply(this,arguments):''};
var kvPaketHinweisHTMLV243=kvPaketHinweisHTML;kvPaketHinweisHTML=function(){return braucht('bestell')?kvPaketHinweisHTMLV243.apply(this,arguments):''};
/* Geräte von Kunden, Testgeräte: nur mit Service, Werkstatt oder Montage */
var brGeraeteV243=brGeraete;brGeraete=function(){return hatSg()||brFirma().length?brGeraeteV243.apply(this,arguments):false};
var dazuPasstV243=dazuPasst;dazuPasst=function(b){if(!hatSg()){if(b.dataset.act==='tg-neu')return false;if(b.dataset.act==='asec'&&b.dataset.v==='vorb')return !!neuKauf()}return dazuPasstV243.apply(this,arguments)};
var geraeteCardHTMLV243=geraeteCardHTML;geraeteCardHTML=function(a){var h=geraeteCardHTMLV243.apply(this,arguments);return a&&S.view!=='einsatz'&&!sgIn(a)?h.replace('<h2><span>Geräte ','<h2><span>Artikel ').replace('>Noch keine Geräte.<','>Noch nichts erfasst.<').replace('Geräte öffnen','Artikel öffnen').replace('Geräte erfassen','Artikel erfassen'):h};

var arbCardHTMLV243=arbCardHTML;arbCardHTML=function(a){var h=arbCardHTMLV243.apply(this,arguments);if(!h||sgIn(a))return h;return htmlAendern(h,function(d){var t=d.querySelector('.tot');if(t&&t.children.length===6)for(var i=0;i<4;i++)t.removeChild(t.children[0])})};
/* Aufwand ohne Servicegang: eine Liste mit der von Hand erfassten Arbeit */
var arbeitFormHTMLV243=arbeitFormHTML;arbeitFormHTML=function(a){var h=arbeitFormHTMLV243.apply(this,arguments);if(!h||sgIn(a))return h;return htmlAendern(h,function(d){
  [].forEach.call(d.querySelectorAll('.arb-intro,.arb-sum .v,.arb-sum .n,.arb-blk.v'),function(x){x.remove()});var n=d.querySelector('.arb-blk.n');if(!n)return;n.setAttribute('aria-label','Arbeiten');var t=n.querySelector('h3');if(t)t.textContent='Arbeiten';
  var b=n.querySelector('[data-act="arb-add"]');if(b)b.innerHTML=I.plus+'Arbeit erfassen';var p=n.querySelector('.arb-hint');if(p)p.textContent='Steht mit Stundenansatz auf der Rechnung.'})};
var arbDialogV243=arbDialog;arbDialog=function(aid){var r=arbDialogV243.apply(this,arguments),a=rec(aid),s=document.getElementById('arbEg');if(a&&s&&!einsaetzeOf(a).length){var f=s.closest('.fld');if(f)f.hidden=true;if(!hatSg()){var h=document.querySelector('#scrim h2');if(h)h.textContent='Arbeit erfassen'}}return r};
function htmlAendern(h,fn){try{var d=document.createElement('div');d.innerHTML=h;fn(d);return d.innerHTML}catch(e){console.warn(e);return h}}
/* Geräteliste im Auftrag: bestellen, verkaufen oder beides */
function neuKauf(){var b=braucht('bestell'),v=braucht('laden');return b&&v?['Neu bestellen oder verkaufen','Neu: bestellt oder verkauft']:b?['Neu bestellen','Neu: bestellt']:v?['Neu verkaufen','Neu: verkauft']:null}
var vorbHTMLV243=vorbHTML;vorbHTML=function(a){var h=vorbHTMLV243.apply(this,arguments),W=neuKauf(),kat=braucht('katalog'),sg=sgIn(a);if(W&&W[0].length>20&&kat&&sg)return h;return htmlAendern(h,function(d){
  /* Ohne Service und Werkstatt gibt es keine Geräte von Kunden, nur Artikel */
  if(!sg){var K=d.querySelector('.gkopf'),t=K&&K.querySelector('h2'),p=K&&K.querySelector('p.hint');if(t&&t.firstChild)t.firstChild.nodeValue='Artikel ';if(p)p.remove();if(!vgList(a).some(function(g){return gHerk(g)==='kunde'}))[].forEach.call(d.querySelectorAll('[data-act="g-kat"],[data-act="g-frei"]'),function(b){b.remove()});
    [].forEach.call(d.querySelectorAll('h3.gsec'),function(s){var n=s.nextElementSibling;if(/^Kundengeräte/.test(s.textContent)&&n&&n.classList.contains('gleer')){n.remove();s.remove()}})}
  var b=d.querySelector('[data-act="g-neu"]');if(b){if(W)b.lastChild.textContent=W[0];else b.remove()}var k=d.querySelector('[data-act="g-kat"]');if(k&&!kat)k.remove();
  [].forEach.call(d.querySelectorAll('h3.gsec'),function(t){if(t.firstChild&&String(t.firstChild.nodeValue||'').indexOf('Neu: ')===0){var n=t.nextElementSibling,leer=n&&n.classList.contains('gleer');if(leer)n.textContent='Noch nichts erfasst.';if(W)t.firstChild.nodeValue=W[1]+' ';else if(leer){n.remove();t.remove()}}});
  if(!kat)[].forEach.call(d.querySelectorAll('.gleer'),function(p){if(p.textContent.indexOf('Kundengerät')>=0)p.textContent='Noch kein Kundengerät.'})})};
var gNeuDialogV243=gNeuDialog;gNeuDialog=function(){var r=gNeuDialogV243.apply(this,arguments),W=neuKauf(),h=document.querySelector('#scrim h2');if(W&&h&&h.textContent==='Neu bestellen oder verkaufen')h.textContent=W[0];return r};

/* ---------- Kostenvoranschlag ---------- */
function kvOhneSg(h){return !hatSg()&&!(h&&h.kind==='auftrag'&&einsaetzeOf(h).length)}

/* ---------- Admin › Preise ---------- */
var kvGebCardHTMLV243=kvGebCardHTML;kvGebCardHTML=function(){var h=kvGebCardHTMLV243.apply(this,arguments),se=braucht('service'),mo=braucht('montage'),sg=hatSg();if(se&&mo&&braucht('werkstatt')&&braucht('bestell'))return h;
  return htmlAendern(h,function(d){function f(k){var i=d.querySelector('[data-set="'+k+'"]');return i&&i.closest('.fld')}function weg(k){var x=f(k);if(x)x.remove()}function n(k,t){var x=f(k);x=x&&x.querySelector('.lab');if(x)x.innerHTML=t}
    if(!braucht('werkstatt'))weg('kvGebWerkstatt');if(!braucht('bestell'))weg('kvGebBestellung');
    if(!sg){weg('kvGebAnsatzB');n('kvGebAnsatzA','<span>Auftrag</span> (CHF)');n('kvGebAnfrage','<span>Anfrage</span> (CHF)');var p=d.querySelector('.sub3+.hint');if(p)p.textContent='Gilt für die Arbeitszeit. Unabhängig von der KV-Gebühr.'}
    else if(!se&&!mo){weg('kvGebAnsatzA');weg('kvGebAnsatzB')}
    else if(!se||!mo)['A','B'].forEach(function(x){n('kvGebAnsatz'+x,'<span>'+(se?'Reparatur vor Ort':'Installation')+'</span> · <span>Stundenansatz '+x+'</span> (CHF)')})})};
var anfOrteCardHTMLV243=anfOrteCardHTML;anfOrteCardHTML=function(){return braucht('service')||braucht('montage')?anfOrteCardHTMLV243.apply(this,arguments):''};
var standortCardHTMLV243=standortCardHTML;standortCardHTML=function(){return hatSg()?standortCardHTMLV243.apply(this,arguments):''};
var standortFrageHTMLV243=standortFrageHTML;standortFrageHTML=function(){return hatSg()?standortFrageHTMLV243.apply(this,arguments):''};
var preiseDialogV243=preiseDialog;preiseDialog=function(){var r=preiseDialogV243.apply(this,arguments),i=document.getElementById('pdF');if(i&&!braucht('service')&&!braucht('montage')){var f=i.closest('.fld');if(f)f.hidden=true}return r};

/* ---------- Dokumente gestalten, Dateinamen, Übersichten ---------- */
function grDa(t){return t==='eu'?braucht('eu'):t==='werkstatt'?braucht('werkstatt'):t==='rapport'?braucht('service')||braucht('montage'):t==='sa'?braucht('service'):t==='info'?hatSg():true}
var grDocNameV243=grDocName;grDocName=function(t){return t==='rapport'&&!(braucht('service')&&braucht('montage'))?(braucht('montage')?'Installationsrapport':'Servicerapport'):grDocNameV243.apply(this,arguments)};
var FN_BD={EU:'eu',SR1:'service',IN1:'montage',WR1:'werkstatt',IB1:'sg',ZB1:'sg',AI1:'sg',ZA:'laden',LL:'katalog',ET:'katalog',ERS:'katalog',KAT:'katalog',SPE:'spesen',ZE:'zeit',BES:'bestell',Belege:'belege',Belegliste:'belege',BIL:'bil',Buchungen:'bil',JOU:'bil',KTO:'bil',ABS:'bil'};
var fnLegendHTMLV243=fnLegendHTML;fnLegendHTML=function(){var alt=FN_LEGENDE;try{FN_LEGENDE=alt.map(function(g){return [g[0],g[1],g[2],g[3].filter(function(z){var b=FN_BD[z[0]];return !b||(b==='sg'?hatSg():braucht(b))})]});return fnLegendHTMLV243.apply(this,arguments)}finally{FN_LEGENDE=alt}};
var personenHTMLV243=personenHTML;personenHTML=function(){var h=personenHTMLV243.apply(this,arguments);if(hatSg()||recs('einsatz').length)return h;return htmlAendern(h,function(d){[].forEach.call(d.querySelectorAll('table.mini'),function(t){var i=-1;[].forEach.call(t.querySelectorAll('thead th'),function(x,n){if(x.textContent==='Servicegänge')i=n});if(i<0)return;[].forEach.call(t.rows,function(z){if(z.cells[i])z.deleteCell(i)})})})};
/* Auswertung: Arten ohne Umsatz, die es in dieser Firma nicht gibt, weglassen */
var AW_BD={verkauf:'laden',reparatur:'werkstatt',service:'service',installation:'montage'};
var awBuildV243=awBuild;awBuild=function(items,aw){var D=awBuildV243.apply(this,arguments);if(aw&&aw.grp!=='standort'){var L=D.ser.filter(function(s){return !AW_BD[s.k]||braucht(AW_BD[s.k])||s.vals.some(function(v){return v>0})});if(L.length)D.ser=L;if(!hatSg()&&D.ser.length===1)D.ser[0].n='Aufträge'}return D};
var umArtenHTMLV243=umArtenHTML;umArtenHTML=function(){var h=umArtenHTMLV243.apply(this,arguments);if(braucht('bil'))return h;return htmlAendern(h,function(d){var b=d.querySelector('[data-v="vorlage-eroeff"]');b=b&&b.closest('.umitem');if(b)b.remove()})};

/* ---------- Texte zum Auswählen ---------- */
var txAllgDefV243=txAllgDef;txAllgDef=function(typ){var ohne=!hatSg(),L=ohne&&!brFirma().length?(VORLAGEN_DEF[typ]||[]).filter(function(t){return !/Gerät|Ersatzteil|Reparatur|Bauteil|installier|Installation/.test(t)}):txAllgDefV243.apply(this,arguments);
  return L.filter(function(t){return !(/Werkstatt/.test(t)&&!braucht('werkstatt'))&&!(/installier|Installation/.test(t)&&!braucht('montage'))&&!(/[Bb]estell/.test(t)&&!braucht('bestell'))&&!(/Ware|Lieferung/.test(t)&&!braucht('bestell')&&!braucht('laden'))})};
var txArtenV243=txArten;txArten=function(br){var L=txArtenV243.apply(this,arguments);return br!=='multimedia'?L:L.filter(function(x){return /_werkstatt$/.test(x[0])?braucht('werkstatt'):/_installation$/.test(x[0])?braucht('montage'):/_service$/.test(x[0])||x[0]==='tippen'?braucht('service'):true})};
(function(){var st=document.createElement('style');st.textContent='.aus-bestell [data-act="off-set"][data-v="best"],.aus-pend .nfpend,.aus-bestell .fld:has([data-set="versandKosten"]),.aus-bestell .zlz[data-act="vt-auf"],.aus-mail .egline:has([data-act="ek-einst"]){display:none!important}.arb-sum:not(:has(.v)){grid-template-columns:1fr!important}';document.head.appendChild(st)})();

