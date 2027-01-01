/* ⟪Baustein laden245⟫ */
/* ===== 2.45: Laden, Bestellung und Werkstatt ===== */
/* ---------- Verkauf im Laden: Was den Laden verlässt, geht vom Lager ab ----------
   a.lagerVk merkt je Artikel [verkaufte Menge, wirklich abgebucht]. So gleicht jede spätere Änderung genau aus. */
function laArt(r){return String(r&&(r.artnr||(r.katId&&vgKatArt({katId:r.katId})))||'').trim()}
function laMenge(r){return Math.max(1,Math.round(num(String(r.menge||'1'))||1))}
function laVerkauft(a){return a.status==='abgeschlossen'||(vkTotal(a)>0&&vkOffen(a)<=0)}
function vkLager(a){if(!a||a.art!=='verkauf'||a.probe)return 0;var soll={},ist=a.lagerVk||{},neu={},n=0,ganz=laVerkauft(a),teil=!ganz&&a.lagerVk&&vkV(a).zahlungen.length>0;
  if(ganz||teil)gbRows(a).forEach(function(r){var x=laArt(r);if(x)soll[x]=(soll[x]||0)+laMenge(r)});
  if(teil)Object.keys(soll).forEach(function(x){soll[x]=Math.min(soll[x],+(ist[x]||[0])[0]||0)});   /* kommt nach der Zahlung noch etwas dazu: Das schon Verkaufte bleibt weg, das Neue geht mit der nächsten Zahlung ab */
  Object.keys(Object.assign({},ist,soll)).forEach(function(x){var s=soll[x]||0,v=ist[x]||[0,0],ab=+v[1]||0,d=s-(+v[0]||0),vor=lagerZahl(x),nach;
    if(d&&vor!=null){if(d<0)d=-Math.min(-d,ab);if(d){nach=lagerBuchen(x,-d,d>0?'verkauft mit '+(a.nr||'–'):'zurück von '+(a.nr||'–'));ab+=vor-nach}n++}else if(vor==null)s=+v[0]||0;
    if(s||ab)neu[x]=[s,ab]});
  if(n){if(Object.keys(neu).length)a.lagerVk=neu;else delete a.lagerVk;
    /* Heimlieferung: Was vom Lager kam, muss niemand mehr bestellen */
    if(vkV(a).heim){gbRows(a).forEach(function(r){var v=neu[laArt(r)];if(v&&v[0]&&v[1]>=v[0]){if(!r.st||r.st==='offen'){r.st='eingetroffen';r.vkSt=1}}else if(r.vkSt){delete r.st;delete r.vkSt}});bestStatusSync(a)}
    touch(a,{now:true})}return n}
/* Bezahlt und mitgenommen: Der Verkauf ist fertig. Kommt noch etwas dazu, geht er von selbst wieder auf */
function vkSchluss(a){if(!a||a.art!=='verkauf')return 0;var v=vkV(a),off=vkOffen(a);
  if(vkFertig(a)&&vkTotal(a)>0&&off<=0&&v.zahlungen.length){if(closeAuftrag(a)===false)return 0;a.vkAuto=1;touch(a,{now:true});return 1}
  if(a.status==='abgeschlossen'&&a.vkAuto&&(off>0||!v.zahlungen.length)){delete a.vkAuto;reopenAuftrag(a);return -1}
  return 0}
var vkRefreshL245=vkRefresh;vkRefresh=function(){try{var a=A(),s=vkSchluss(a);vkLager(a);if(s>0)setTimeout(function(){toast('Bezahlt. Verkauf abgeschlossen.')},30)}catch(e){console.warn(e)}return vkRefreshL245.apply(this,arguments)};
var closeAuftragL245=closeAuftrag;closeAuftrag=function(a){var r=closeAuftragL245.apply(this,arguments);try{vkLager(a)}catch(e){console.warn(e)}return r};
var reopenAuftragL245=reopenAuftrag;reopenAuftrag=function(a){if(a)delete a.vkAuto;var r=reopenAuftragL245.apply(this,arguments);try{vkLager(a)}catch(e){console.warn(e)}return r};
/* Artikel aus dem Katalog ändern den Verkauf ebenfalls */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="pk-add"][data-ctx="bestell"]');if(!b||!Auth.unlocked)return;setTimeout(function(){var a=S.view==='auftrag'&&A();if(a&&a.art==='verkauf'&&(a.vkAuto||a.lagerVk))vkRefresh()},40)});

/* ---------- Bestand gleich beim Artikel ---------- */
function laStand(art){var z=art?lagerZahl(art):null;return z==null?'':z>0?uiSatzText('@ an Lager',String(z)):uiWort('Nicht an Lager')}
/* Bestellter Artikel, der schon im Lager liegt: ab Lager nehmen statt bestellen */
function laNimmt(a,r){var z=lagerZahl(laArt(r));return rowVoll(r)&&!r.abLager&&!rowLinked(a,r)&&/^(offen|bestellt)?$/.test(rowSt(a,r)||'')&&z!=null&&z>=laMenge(r)}
function brLagerHTML(a,r,j){if(!a||a.art==='verkauf')return '';var art=laArt(r),z=lagerZahl(art);
  if(r.abLager)return '<div class="labr">'+zl([{act:'b-lager',d:{i:String(j),v:'zurueck'},ic:I.box,t:'Ab Lager genommen',w:'Zurück ins Lager'}])+'</div>';
  if(!art||z==null||!/^(offen|bestellt)?$/.test(rowSt(a,r)||''))return '';
  return laNimmt(a,r)?'<div class="labr">'+zl([{act:'b-lager',d:{i:String(j),v:'ab'},ic:I.box,t:'Ab Lager nehmen',s:esc(laStand(art))}])+'</div>':'<p class="hint labr">'+esc(laStand(art))+'</p>'}
function laNehmen(a,r){var art=laArt(r),m=laMenge(r),vor=lagerZahl(art);if(vor==null||vor<m)return 0;lagerBuchen(art,-m,'genommen für '+(a.nr||kShort(kundeOf(a))));r.abLager=m;r.st='eingetroffen';if(!r.eingetroffenAm)r.eingetroffenAm=todayISO();logEvent(a,(r.text||'Artikel')+': ab Lager genommen');return 1}
function laZurueck(a,r){if(!r.abLager)return 0;var art=laArt(r);if(art&&lagerZahl(art)!=null)lagerBuchen(art,+r.abLager||1,'zurück von '+(a.nr||kShort(kundeOf(a))));delete r.abLager;r.st='offen';delete r.eingetroffenAm;return 1}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="b-lager"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();var a=typeof gAuftrag==='function'&&gAuftrag()||A(),R=gbRows(a),v=b.dataset.v,n=0;if(!a)return;
  if(v==='alle')R.forEach(function(r){if(laNimmt(a,r))n+=laNehmen(a,r)});else if(R[+b.dataset.i])n=v==='ab'?laNehmen(a,R[+b.dataset.i]):laZurueck(a,R[+b.dataset.i]);
  if(!n){toast('Kein Bestand an Lager.');return}bestStatusSync(a);touch(a,{now:true});stay();toast(v==='zurueck'?'Zurück ins Lager gebucht':'Ab Lager genommen.')},true);
/* Entfernte Zeile: das Genommene geht zurück */
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="b-del"]');if(!b||!Auth.unlocked)return;var a=typeof gAuftrag==='function'&&gAuftrag()||A(),r=gbRows(a)[+b.dataset.i];if(!r||!r.abLager)return;
  setTimeout(function(){if(gbRows(a).indexOf(r)<0){var art=laArt(r);if(art&&lagerZahl(art)!=null)lagerBuchen(art,+r.abLager||1,'zurück von '+(a.nr||''));delete r.abLager}},0)},true);
/* Nächster Schritt «Artikel beim Lieferanten bestellen», wenn alles da ist */
function laAlleDa(a){var R=gbRows(a).filter(rowVoll),soll={};if(!R.length||!R.every(function(r){return laNimmt(a,r)}))return false;
  R.forEach(function(r){var x=laArt(r);soll[x]=(soll[x]||0)+laMenge(r)});return Object.keys(soll).every(function(x){return lagerZahl(x)>=soll[x]})}

/* ---------- Lieferung erledigt: Die Artikel gelten als übergeben ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="lf-done"],[data-act="lf-undo"]');if(!b||!Auth.unlocked)return;
  setTimeout(function(){var a=S.view==='auftrag'&&A(),l=a&&a.lieferung,n=0;if(!l)return;var zu=b.dataset.act==='lf-done';if(zu!==!!l.erledigtAt||zu&&l.art==='versand'&&!l.erledigtAt)return;
    gbRows(a).forEach(function(r){if(!rowVoll(r)||rowLinked(a,r))return;if(zu&&rowSt(a,r)!=='uebergeben'){r.st='uebergeben';r.uebergebenAm=todayISO();r.ausLf=1;n++}else if(!zu&&r.ausLf){r.st='eingetroffen';delete r.uebergebenAm;delete r.ausLf;n++}});
    vgList(a).forEach(function(g){if(!gbRows(a).some(function(r){return rowLinked(a,r)===g}))return;if(zu&&g.st!=='uebergeben'){g.st='uebergeben';g.ausLf=1;n++}else if(!zu&&g.ausLf){g.st='eingetroffen';delete g.ausLf;n++}});
    if(n){bestStatusSync(a);touch(a,{now:true});stay()}},50)});

/* ---------- Startseite: Verkäufe und Bestellungen sind keine «Anfragen ohne Termin» ---------- */
var bestellOffenL245=bestellOffen;bestellOffen=function(){var L=bestellOffenL245.apply(this,arguments);if(!hatSg())return L;
  return L.concat(auftraege().filter(function(a){return a.art==='bestellung'&&a.status!=='abgeschlossen'&&L.indexOf(a)<0&&!einsaetzeOf(a).length}))};
function laVerkaufOffen(){return auftraege().filter(function(a){return a.art==='verkauf'&&a.status!=='abgeschlossen'})}
var dashDataL245=dashData;dashData=function(){var d=dashDataL245.apply(this,arguments);if(hatSg())d.offen=d.offen.filter(istService);return d};

/* ---------- Werkstatt: Schritte in der Reihenfolge der Arbeit ---------- */
var WR_FOLGE=['kunde','geraet','auftrag','leistung','plattform','multiroom','bestand','arbeiten','material','zeit','ergebnis','rueckgabe','kosten','uebersicht','unterschrift'];
var visibleSectionsL245=visibleSections;visibleSections=function(e){var L=visibleSectionsL245.apply(this,arguments);if(!e||e.type!=='WR'||S.sgAbr||L.length<3||sgProfil(e))return L;   /* andere Branchen ordnet sgSchritte */
  return L.map(function(s,i){var r=WR_FOLGE.indexOf(s.id);return {s:s,i:i,r:r<0?6.5:r}}).sort(function(x,y){return x.r-y.r||x.i-y.i}).map(function(x){return x.s})};
/* Gerät angenommen: Der Kunde steht schon fest, also gleich zum Gerät */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nf-create"]');if(!b||!NF||NF.kind!=='WR')return;
  setTimeout(function(){var e=S.view==='einsatz'&&E();if(!e||e.type!=='WR'||S.section!=='kunde'||!kundeOf(auftragOf(e))||(e.termin&&e.termin.datum))return;if(visibleSections(e).some(function(s){return s.id==='geraet'})){S.section='geraet';renderEinsatz()}},60)});
/* Ein Verkauf hat keine Reiter «Geräte» und «Bestellung»: Die Artikel stehen unter «Verkauf» */
var renderAuftragVk245=renderAuftrag;renderAuftrag=function(){var a=S.view==='auftrag'?A():null;if(a&&a.art==='verkauf'&&/^(vorb|bestell)$/.test(S.asec||''))S.asec='vk';return renderAuftragVk245.apply(this,arguments)};
(function(){var st=document.createElement('style');st.textContent='.labr{margin:10px 0 4px}.labr .zl{margin:0}p.labr{margin:8px 0 4px}';document.head.appendChild(st)})();
/* ---------- Zwei Verkäufe in derselben Minute: Die Nummer bleibt einmalig (dann mit Sekunden) ---------- */
var vkNrL245=vkNr;vkNr=function(){var n=vkNrL245.apply(this,arguments),da={},d=new Date(),x=n,i=0;Store.cases.forEach(function(a){if(a&&a.kind==='auftrag'&&a.nr)da[a.nr]=1});
  while(da[x]&&i<120){var t=new Date(d.getTime()+i*1000);x=nrBau('verkauf',String(t.getFullYear()).slice(2)+pad2(t.getMonth()+1)+pad2(t.getDate())+'-'+pad2(t.getHours())+pad2(t.getMinutes())+pad2(t.getSeconds()));i++}return x};
/* ---------- Techniker leer: Der Name, der beim Abschluss eingesetzt wird, steht schon grau da ---------- */
var renderSectionM245=renderSection;renderSection=function(){var r=renderSectionM245.apply(this,arguments);try{var e=S.view==='einsatz'&&E(),sc=e&&SCHEMA[e.type],k=sc&&sc.staffKey,i=k&&document.querySelector('#content [data-k="'+k+'"]'),n;if(i&&!i.value&&e.status!=='erledigt'){n=JSON.parse(JSON.stringify({type:e.type,zugewiesen:e.zugewiesen||null,zugewiesenName:e.zugewiesenName||'',f:{}}));if(sgWerSetzen(n)&&!i.placeholder)i.placeholder=n.f[k]}}catch(x){console.warn(x)}return r};
/* ---------- Heimlieferung: erst die Ware, dann die Lieferung, am Schluss abschliessen ---------- */
var naechsteSchritteL245=naechsteSchritte;naechsteSchritte=function(a){var h=naechsteSchritteL245.apply(this,arguments);try{if(!a||a.art!=='verkauf'||a.status==='abgeschlossen'||!vkV(a).heim||!(vkTotal(a)>0))return h;
    var L=(vkV(a).links||[]).map(function(i){return rec(i)}).filter(function(x){return x&&!x.deleted&&x.vonVerkauf===a.id}),o=L.filter(function(x){return x.status!=='abgeschlossen'})[0],T=h.split(/(?=<div class="step2)/),W=T.filter(function(x){return /data-act="b-(status|lager)"/.test(x)}),R=T.filter(function(x){return W.indexOf(x)<0}),m='';
    if(!L.length)m='<div class="step2 gold"><p>Die Ware muss noch zum Kunden.</p><div class="actions"><button type="button" class="btn primary" data-act="vk-liefer">'+I.plus+'Lieferauftrag erstellen</button></div></div>';
    else if(o)m='<div class="step2 gold"><p>Die Lieferung ist noch offen.</p><div class="actions"><button type="button" class="btn primary" data-act="open-a" data-id="'+esc(o.id)+'">Lieferauftrag öffnen</button></div></div>';
    return W.join('')+m+(W.length||m?R.join('').replace(/class="btn primary" data-act="a-close"/,'class="btn" data-act="a-close"'):R.join(''))}catch(e){console.warn(e)}return h};
/* «Wer geht?»: neben dem farbigen Kürzel der Vorname (gibt es ihn zweimal, der ganze Name) */
function teamWort(u,L){var v=function(x){return String(x&&(x.vorname||x.name)||'').trim().split(/\s+/)[0]},n=v(u);return n&&(L||[]).filter(function(x){return v(x)===n}).length<2?n:String(u.name||userKz(u)||'')}
