/* ⟪Baustein schnell227⟫ */

/* ---------- 2.27: Schnelle Listen ----------
   Früher durchsuchte jede Zeile einer Liste den ganzen Bestand (Aufträge mal Servicegänge); mit jedem Auftrag wurde die App
   langsamer. Jetzt führt sie ein Verzeichnis: je Art, je Auftrag (Servicegänge) und je Kunde (Aufträge). Die Reihenfolge
   entspricht dem Bestand, die Ausgabe bleibt Zeichen für Zeichen gleich. Neue Datensätze kommen laufend dazu; ersetzte,
   gelöschte oder einem anderen Kunden zugeordnete lassen das Verzeichnis beim nächsten Lesen neu entstehen. */
var VZ={k:null,e:null,a:null,kd:null,bauten:0};
function vzWeg(){VZ.k=VZ.e=VZ.a=VZ.kd=null}
function vzIn(m,id,r){var l=m.get(id);if(l)l.push(r);else m.set(id,[r])}
function vzDazu(r){vzIn(VZ.k,r.kind,r);if(r.kind==='einsatz')vzIn(VZ.e,r.auftragId,r);else if(r.kind==='auftrag'){vzIn(VZ.a,r.kundeId,r);VZ.kd.set(r.id,r.kundeId)}}
function vzBau(){if(VZ.k)return;VZ.k=new Map();VZ.e=new Map();VZ.a=new Map();VZ.kd=new Map();VZ.bauten++;Store.cases.forEach(function(r){if(r&&!r.deleted)vzDazu(r)})}
(function(){var M=Store.cases,setz=M.set,weg=M.delete,leer=M.clear;
  M.set=function(id,r){var alt=M.get(id);setz.call(M,id,r);
    if(VZ.k){if(alt===undefined){if(r&&!r.deleted)vzDazu(r)}else if(alt!==r||(r&&r.kind==='auftrag'&&VZ.kd.get(r.id)!==r.kundeId))vzWeg()}return M};
  M.delete=function(id){vzWeg();return weg.call(M,id)};
  M.clear=function(){vzWeg();return leer.call(M)}})();
var recsAlt=recs,einsaetzeOfAlt=einsaetzeOf,auftraegeOfAlt=auftraegeOf;   /* bleibt für die Prüfung (gleiche Ergebnisse) */
recs=function(kind){vzBau();var l=VZ.k.get(kind),o=[];if(l)for(var i=0;i<l.length;i++){var r=l[i];if(!r.deleted&&r.kind===kind)o.push(r)}return o};
einsaetzeOf=function(a){vzBau();var l=VZ.e.get(a.id);if(!l)return [];return l.filter(function(e){return !e.deleted&&e.auftragId===a.id}).sort(function(x,y){return (x.lauf||0)-(y.lauf||0)})};
auftraegeOf=function(k,mitArchiv){vzBau();var l=VZ.a.get(k.id);if(!l)return [];return l.filter(function(a){return !a.deleted&&a.kundeId===k.id&&(mitArchiv||!a.archiviert)}).sort(function(a,b){return (b.updatedAt||0)-(a.updatedAt||0)})};
var touchV226=touch;
touch=function(r,opts){if(VZ.k&&r&&r.kind==='auftrag'&&VZ.kd.get(r.id)!==r.kundeId)vzWeg();return touchV226.apply(this,arguments)};

/* Der Punkt am Abgleich-Knopf zählt den ganzen Bestand: bei vielen Änderungen nacheinander genügt einmal */
var updateSyncBtnsV226=updateSyncBtns,vzPunktT=null;
updateSyncBtns=function(){if(vzPunktT)return;vzPunktT=setTimeout(function(){vzPunktT=null;try{updateSyncBtnsV226()}catch(e){}},40)};

/* Löschung nach 20 Jahren: Kunden, die in dieser Zeit geändert wurden, kommen nie in Frage; nur die übrigen genau prüfen */
loeschKandidaten=function(){var grenze=Date.now()-LOESCH_JAHRE*365.25*86400000,ks=recs('kunde').filter(function(k){return Math.max(k.updatedAt||0,k.createdAt||0)<grenze});if(!ks.length)return [];
  var je=function(art){var m=new Map();recs(art).forEach(function(r){if(r.kundeId)vzIn(m,r.kundeId,r)});return m},vt=je('vertrag'),vg=je('vorgang'),ue=je('uebersicht');
  return ks.map(function(k){var auf=recs('auftrag').length?(VZ.a.get(k.id)||[]).filter(function(a){return !a.deleted&&a.kundeId===k.id}):[],t=Math.max(k.updatedAt||0,k.createdAt||0),V=vt.get(k.id)||[],G=vg.get(k.id)||[];
    auf.forEach(function(a){t=Math.max(t,auftLetzte(a))});V.forEach(function(v){t=Math.max(t,v.updatedAt||0)});(ue.get(k.id)||[]).forEach(function(h){t=Math.max(t,h.updatedAt||0)});G.forEach(function(h){t=Math.max(t,h.updatedAt||0,h.erledigtAt||0)});
    var offen=auf.some(function(a){return a.status!=='abgeschlossen'||(!!a.rechnung&&!reBezahlt(a.rechnung))||einsaetzeOf(a).some(function(e){return e.status!=='erledigt'})})||V.some(function(v){return v.aktiv!==false})||G.some(function(v){return v.status!=='abgeschlossen'});
    return {k:k,auf:auf,last:t,offen:offen}}).filter(function(x){return !x.offen&&x.last>0&&x.last<grenze})};

/* MWST-Satz und Preisart: jede Rechnungszeile fragt danach. Darum direkt nachsehen statt jedes Mal alle Einstellungen zusammenzustellen
   (gleiches Ergebnis wie settings().mwst und settings().preiseInkl) */
function einstWert(k){var s=Store.cases.get('settings'),v=s&&!s.deleted&&s.v;return v&&k in v?v[k]:DEFAULT_SETTINGS[k]}
mwRate=function(){var r=+einstWert('mwst');return isFinite(r)?r:0};
mwLeg=function(){return einstWert('preiseInkl')?'inkl':'exkl'};

/* Lange Listen in Portionen: zuerst die neusten 60, beim Weiterblättern kommen die nächsten von selbst dazu.
   Der Knopf ist nur für Geräte da, die das nicht können. */
var LP={reg:{},N:60,MEHR:120,io:null};
function lpZahl(key){return (S.lp&&S.lp[key])||LP.N}
function lpKnopf(key,rest){return '<button type="button" class="btn lpmehr" data-act="lp-mehr" data-lp="'+esc(key)+'">Weitere anzeigen ('+rest+')</button>'}
function lpListe(key,list,zeile){var n=lpZahl(key);if(list.length<=n){delete LP.reg[key];return list.map(zeile).join('')}
  LP.reg[key]={list:list,zeile:zeile};lpWache();return list.slice(0,n).map(zeile).join('')+lpKnopf(key,list.length-n)}
function lpMehr(b){var key=b.dataset.lp,g=LP.reg[key];if(!g){b.remove();return}
  var von=lpZahl(key),bis=Math.min(g.list.length,von+LP.MEHR);if(!S.lp)S.lp={};S.lp[key]=bis;
  var h='';for(var i=von;i<bis;i++)h+=g.zeile(g.list[i],i,g.list);
  b.insertAdjacentHTML('beforebegin',h);var rest=g.list.length-bis;
  if(rest>0){b.insertAdjacentHTML('beforebegin',lpKnopf(key,rest));lpWache()}b.remove()}
function lpWache(){if(typeof IntersectionObserver!=='function')return;
  if(!LP.io)LP.io=new IntersectionObserver(function(L){L.forEach(function(x){if(x.isIntersecting&&x.target.isConnected){LP.io.unobserve(x.target);lpMehr(x.target)}})},{rootMargin:'900px 0px'});
  setTimeout(function(){document.querySelectorAll('.lpmehr').forEach(function(b){LP.io.observe(b)})},0)}
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-act="lp-mehr"]');if(b){ev.preventDefault();ev.stopPropagation();lpMehr(b)}},true);
/* Anderer Bereich: wieder mit der ersten Portion beginnen */
var navToV227=navTo;navTo=function(){S.lp={};return navToV227.apply(this,arguments)};
var switchTabV227=switchTab;switchTab=function(){S.lp={};return switchTabV227.apply(this,arguments)};
(function(){var st=document.createElement('style');st.textContent='.lpmehr{display:block;margin:14px auto 6px}';document.head.appendChild(st)})();

