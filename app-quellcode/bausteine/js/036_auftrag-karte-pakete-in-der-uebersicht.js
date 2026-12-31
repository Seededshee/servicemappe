/* ---------- Auftrag: Karte «Pakete» in der Übersicht ---------- */
function pakCardHTML(a){var L=paketeOf(a);if(!L.length&&!istService(a))return '';
  return '<div class="card pakcard"><h2><span>Pakete <span class="cnt">'+L.length+'</span></span></h2>'+
    (L.length?L.map(function(p){return '<button type="button" class="pakmini" data-act="pak-open" data-id="'+esc(p.id)+'"><span>'+esc(pakTitel(p))+(p.geraet?' · '+esc(p.geraet):'')+'</span><span class="pill '+pakCls(p)+'">'+esc(PAK_SLAB[p.stand]||'')+'</span>'+I.chev+'</button>'}).join(''):'<p class="hint" style="margin:0 0 8px">Geht etwas mit der Post an den Hersteller, an den Kunden oder kommt etwas zurück? Hier erfassen.</p>')+
    '<div class="actions"><button type="button" class="btn" data-act="pak-neu" data-aid="'+esc(a.id)+'">'+I.box+'Paket erfassen</button></div></div>'}
var uebBausteineHTMLV137=uebBausteineHTML;
uebBausteineHTML=function(a){var h=uebBausteineHTMLV137.apply(this,arguments);try{h+=pakCardHTML(a)}catch(err){console.warn(err)}return h};

/* ---------- Reklamation: Art «DOA», Retoure an den Lieferanten und Ersatzgerät ---------- */
if(!VG_RKAT.some(function(x){return x[0]==='doa'}))VG_RKAT.splice(2,0,['doa','DOA, defekt angekommen']);
function vgPakCardHTML(v){var L=pakete().filter(function(p){return p.vorgangId===v.id}),bez=v.bezugId?rec(v.bezugId):null,doa=v.rkat==='doa';
  if(v.typ!=='reklamation')return '';
  return '<div class="card pakcard"><h2><span>'+(doa?'DOA: Retoure und Ersatz':'Pakete')+' <span class="cnt">'+L.length+'</span></span></h2>'+
    (doa?'<p class="hint" style="margin:0 0 8px">Defekt angekommen: Gerät an den Lieferanten zurück und, wenn nötig, Ersatz bestellen.</p>':'')+
    L.map(function(p){return '<button type="button" class="pakmini" data-act="pak-open" data-id="'+esc(p.id)+'"><span>'+esc(pakTitel(p))+(p.geraet?' · '+esc(p.geraet):'')+'</span><span class="pill '+pakCls(p)+'">'+esc(PAK_SLAB[p.stand]||'')+'</span>'+I.chev+'</button>'}).join('')+
    '<div class="actions"><button type="button" class="btn'+(doa?' primary':'')+'" data-act="pak-neu" data-art="lieferant">'+I.box+'Retoure an Lieferant</button>'+
      (doa&&bez&&bez.kind==='auftrag'?'<button type="button" class="btn" data-act="vg-ersatz">'+I.plus+'Ersatzgerät in '+esc(bez.nr||'den Auftrag')+'</button>':'')+'</div>'+
    (doa&&!(bez&&bez.kind==='auftrag')?'<p class="hint" style="margin:8px 0 0">Für das Ersatzgerät die Reklamation mit dem Auftrag verknüpfen.</p>':'')+'</div>'}
var renderVorgangV137=renderVorgang;
renderVorgang=function(){var r=renderVorgangV137.apply(this,arguments);try{var v=rec(S.id),col=document.querySelector('#app .cols2 > div');if(v&&col){var d=document.createElement('div');d.innerHTML=vgPakCardHTML(v);if(d.firstChild)col.appendChild(d.firstChild)}}catch(err){console.warn(err)}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="vg-ersatz"]');if(!b||!Auth.unlocked)return;var v=rec(S.id),a=v&&v.bezugId?rec(v.bezugId):null;if(!a||a.kind!=='auftrag')return;
  var ret=pakete().filter(function(p){return p.vorgangId===v.id&&p.art==='lieferant'})[0],name=(ret&&ret.geraet)||'Ersatzgerät';
  a.geraete=a.geraete||[];a.geraete.push({id:newId(),name:'Ersatz: '+name,herkunft:'neu',st:'offen',bem:'DOA-Ersatz zur Reklamation',frei:1});logEvent(a,'Ersatzgerät für DOA in die Geräte: '+name);touch(a,{now:true});
  try{vgLog(v,'Ersatzgerät in '+(a.nr||'Auftrag')+' erfasst')}catch(err){}toast('Ersatzgerät steht in den Geräten von '+(a.nr||'dem Auftrag'));stay()});

/* ---------- Versand-Auswahl im KV und bei der Werkstatt-Rückgabe entfällt: erfasst wird unter Pakete ---------- */
function kvPaketHinweisHTML(h){var a=h&&h.kind==='auftrag'?h:null,L=a?paketeOf(a):[];
  return '<div class="grp" style="margin:18px 0 0"><span class="lab">Versand</span><span class="fhint">Versand und Rücksendung stehen unter Pakete.'+qh('Versand und Rücksendung erfasst du unter Pakete. Bei Rechnung kommen die Kosten von selbst auf die Rechnung.')+'</span>'+
    (L.length?'<p class="hint" style="margin:6px 0 0">'+L.map(function(p){return esc(pakTitel(p)+' · '+(PAK_SLAB[p.stand]||''))}).join(' · ')+'</p>':'')+
    (a?'<div class="actions" style="margin-top:6px"><button type="button" class="btn sm" data-act="pak-neu" data-aid="'+esc(a.id)+'">'+I.box+'Paket erfassen</button></div>':'')+'</div>'}
(SCHEMA.WR&&SCHEMA.WR.sections||[]).forEach(function(s){(s.items||[]).forEach(function(it){if(it&&it.id==='rueckgabe'&&Array.isArray(it.opts)){it.opts=it.opts.filter(function(o){return o[0]!=='rueck_versand'});it.hint='Versand an den Kunden: unter Pakete erfassen.'}})});

/* Servicegang (Werkstatt, Rückgabe): Pakete nur anzeigen und verlinken */
function sgPakHTML(e){var a=auftragOf(e);if(!a)return '';var L=paketeOf(a);
  return '<div class="card pakcard sgpak"><h2><span>Versand <span class="cnt">'+L.length+'</span></span></h2><p class="hint" style="margin:0 0 8px">Geht das Gerät mit der Post zurück, wird das Paket unter Pakete erfasst.</p>'+
    L.map(function(p){return '<button type="button" class="pakmini" data-act="pak-open" data-id="'+esc(p.id)+'"><span>'+esc(pakTitel(p))+(p.geraet?' · '+esc(p.geraet):'')+'</span><span class="pill '+pakCls(p)+'">'+esc(PAK_SLAB[p.stand]||'')+'</span>'+I.chev+'</button>'}).join('')+
    '<div class="actions"><button type="button" class="btn" data-act="pak-neu" data-aid="'+esc(a.id)+'" data-art="kunde">'+I.box+'Paket erfassen</button></div></div>'}
/* ===== ab 1.39: Etappe 6 – Arbeitsbereiche Laden, Service, Büro und «Termine verteilen» =====
   Der Bereich bestimmt nur, welche Seiten jemand sieht. Die Rechte bleiben (Admin, Mitarbeiter, Lehrling).
   Pro Person im Admin festgelegt (benutzer.bereiche); ohne Angabe gelten alle drei wie bisher.
   Wer mehrere Bereiche hat, wechselt auf «Heute» (Gerät und Person merken sich die Wahl). */
var BEREICHE=[['laden','Laden'],['service','Service'],['buero','Büro']];
var BER_LAB={laden:'Laden',service:'Service',buero:'Büro',alle:'Alle'};
var BER_HIDE={service:['rech','katalog'],laden:[],buero:[]};
function userBereiche(uid){var u=uid?rec(uid):null;if(!u||u.role==='admin')return ['laden','service','buero'];var b=Array.isArray(u.bereiche)?u.bereiche.filter(function(x){return !!BER_LAB[x]&&x!=='alle'}):[];return b.length?b:['laden','service','buero']}
function meineBereiche(){return userBereiche(Auth.user&&Auth.user.id).filter(berDa)}
function aktBereich(){if(!Auth.user)return 'alle';var b=meineBereiche();if(b.length===1)return b[0];var v=lsGet('servicemappe.bereich.'+Auth.user.id);if(v&&v!=='alle'&&b.indexOf(v)>=0)return v;return 'alle'}
function istBereich(x){var a=aktBereich();return a===x}
function zeigtPreise(){return aktBereich()!=='service'}
function berHidden(t){var a=aktBereich();return !!(BER_HIDE[a]&&BER_HIDE[a].indexOf(t)>=0)}
/* Navigation: ausgeblendete Seiten des Bereichs */
var navListV138=navList;
navList=function(){return navListV138.apply(this,arguments).filter(function(x){return !berHidden(x[0])})};
var switchTabV138=switchTab;
switchTab=function(t){if(berHidden(t))t='dash';return switchTabV138.call(this,t)};
var renderHomeBodyV138=renderHomeBody;
renderHomeBody=function(){if(berHidden(S.tab))S.tab='dash';return renderHomeBodyV138.apply(this,arguments)};
/* Wechsel auf «Heute» */
function berWechselHTML(){var b=meineBereiche();if(b.length<2)return '';var akt=aktBereich(),opts=[['alle','Alle']].concat(BEREICHE.filter(function(x){return b.indexOf(x[0])>=0}));
  return '<div class="berwahl"><span class="lab">Bereich</span><div class="seg" role="group" aria-label="Arbeitsbereich">'+opts.map(function(o){return '<button type="button" data-act="ber-set" data-v="'+o[0]+'" aria-pressed="'+(akt===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>'}
/* Service: meine Termine zuerst */
function meineSgHTML(){var uid=Auth.user&&Auth.user.id;if(!uid)return '';var es=recs('einsatz').filter(function(e){return sgHat(e,uid)&&e.status!=='erledigt'&&auftragOf(e)});if(!es.length)return dsec('Meine Termine',0,'',null,'Dir ist im Moment nichts zugeteilt.');
  es.sort(function(x,y){return (terminTs(x)||9e15)-(terminTs(y)||9e15)});return dsec('Meine Termine',es.length,einsatzRows(es.slice(0,20)))}
var dashHTMLV138=dashHTML;
dashHTML=function(){var h=dashHTMLV138.apply(this,arguments),w=berWechselHTML(),top='';
  try{if(istBereich('service'))top=meineSgHTML();else if(aktBereich()==='buero'||aktBereich()==='alle'){var n=verteilenOffen().length;if(n&&!isLehrling())top='<div class="note vtnote"><b>'+n+(n===1?' Servicegang':' Servicegänge')+' ohne Termin oder Techniker.</b> <button type="button" class="btn sm" data-act="vt-open">Termine verteilen</button></div>'}}catch(err){console.warn(err)}
  return w+top+h};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ber-set"]');if(!b||!Auth.unlocked||!Auth.user)return;
  lsSet('servicemappe.bereich.'+Auth.user.id,b.dataset.v);toast('Bereich: '+BER_LAB[b.dataset.v]);render()});
/* Service: keine Preise, keine Bestellungen, kein KV, keine Rechnungen */
var abrInnerHTMLV138=abrInnerHTML;
abrInnerHTML=function(a){var h=abrInnerHTMLV138.apply(this,arguments);if(!istBereich('service'))return h;
  return h.replace(/<button type="button" data-act="abr-go"[^>]*>[\s\S]*?<\/button>/g,'')};
var arbCardHTMLV138=arbCardHTML;
arbCardHTML=function(a){if(istBereich('service'))return '';return arbCardHTMLV138.apply(this,arguments)};
var zahlKarte136V138=zahlKarte136;
zahlKarte136=function(a){if(istBereich('service'))return '';return zahlKarte136V138.apply(this,arguments)};
var rowKarteHTMLV138=rowKarteHTML;
rowKarteHTML=function(a,r,j){var h=rowKarteHTMLV138.apply(this,arguments);if(zeigtPreise())return h;
  return h.replace(/<label class="fld"><span class="lab">Preis CHF<\/span>[\s\S]*?<\/label>/,'').replace(/<label class="fld"><span class="lab">MWST<\/span>[\s\S]*?<\/select><\/label>/,'').replace(/<div class="actions"><button type="button" class="chip pchip" data-act="b-unk"[\s\S]*?<\/button><\/div>/,'')};
var neuGKarteHTMLV138=neuGKarteHTML;
neuGKarteHTML=function(a,g,i,r,j){var h=neuGKarteHTMLV138.apply(this,arguments);if(zeigtPreise())return h;return h.replace(/(Aus der Bestellung: [^×<]+×) (?:Preis offen|CHF [^<]+?) </,'$1 <')};
var vorbHTMLV138=vorbHTML;
vorbHTML=function(a){var h=vorbHTMLV138.apply(this,arguments);if(zeigtPreise())return h;
  return h.replace(/<button type="button" class="btn primary" data-act="g-neu">[\s\S]*?<\/button>/,'').replace(/<div class="card"><h2>Bestellung<\/h2>[\s\S]*?(?=<div class="card liefcard"|<h3 class="gsec">Material|$)/,'')};
var gNeuDialogV138=gNeuDialog;
gNeuDialog=function(){if(!zeigtPreise()){toast('Bestellen ist Sache von Laden und Büro.');return}return gNeuDialogV138.apply(this,arguments)};
/* Laden: Servicegang nur als Werkstattreparatur (Gerät annehmen); Einsätze vor Ort plant das Büro */
var sgWahlDialogV138=sgWahlDialog;
sgWahlDialog=function(a){var r=sgWahlDialogV138.apply(this,arguments);if(istBereich('laden')){$$('#scrim .sgwahl .tile').forEach(function(t){var k=t.dataset.k||t.dataset.type||'';if(t.dataset.act==='add-termin')k='termin';if(k!=='WR')t.remove()});
  var g=$('#scrim .sgwahl');if(g&&!$('#scrim .berhint')){var p=document.createElement('p');p.className='hint berhint';p.textContent='Im Bereich Laden: Gerät zur Werkstattreparatur annehmen. Einsätze vor Ort plant das Büro.';g.parentNode.insertBefore(p,g.nextSibling)}}return r};

/* ---------- Admin: Bereiche pro Person ---------- */
var admUserListRenderV138=admUserListRender;
admUserListRender=async function(){var r=await admUserListRenderV138.apply(this,arguments);
  try{var el=$('#admUserList');if(!el||!isAdmin())return r;el.querySelectorAll('.urow').forEach(function(row){var b=row.querySelector('[data-id]');var uid=b&&b.dataset.id;var u=uid?rec(uid):null;if(!u||u.role==='admin'||row.querySelector('.berrow'))return;
    var cur=Array.isArray(u.bereiche)&&u.bereiche.length?u.bereiche:['laden','service','buero'];var d=document.createElement('div');d.className='berrow';
    d.innerHTML='<div class="seg" data-lab="Arbeitet als">'+BEREICHE.filter(function(x){return berDa(x[0])}).map(function(x){return '<button type="button" class="chip" data-act="ber-tog" data-uid="'+esc(uid)+'" data-v="'+x[0]+'" aria-pressed="'+(cur.indexOf(x[0])>=0)+'">'+(x[0]==='service'?'Techniker':x[1])+'</button>'}).join('')+'</div>'+(hatSg()?'<span class="fhint">Nur Techniker führen Servicegänge aus.</span>':'');
    var first=row.firstElementChild;if(first)first.appendChild(d)})}catch(err){console.warn(err)}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ber-tog"]');if(!b||!Auth.unlocked||!isAdmin())return;var u=rec(b.dataset.uid);if(!u||u.kind!=='benutzer')return;
  var cur=Array.isArray(u.bereiche)&&u.bereiche.length?u.bereiche.slice():['laden','service','buero'],v=b.dataset.v,i=cur.indexOf(v);
  if(i>=0){if(cur.length===1){toast('Mindestens ein Bereich bleibt.');return}cur.splice(i,1)}else cur.push(v);
  u.bereiche=BEREICHE.map(function(x){return x[0]}).filter(function(x){return cur.indexOf(x)>=0});touch(u,{now:true});try{audit('Bereiche '+(u.name||'')+': '+u.bereiche.map(function(x){return BER_LAB[x]}).join(', '))}catch(err){}
  b.setAttribute('aria-pressed',String(u.bereiche.indexOf(v)>=0));toast((u.name||'Benutzer')+': '+u.bereiche.map(function(x){return BER_LAB[x]}).join(', '))});

/* ---------- Büro: «Termine verteilen» ----------
   Alle offenen Servicegänge: Datum, Zeit und Techniker direkt setzen. Konflikte mit anderen Terminen derselben Person werden angezeigt. */
function verteilenListe(){return recs('einsatz').filter(function(e){var a=auftragOf(e);return a&&!a.deleted&&!a.archiviert&&a.status!=='abgeschlossen'&&e.status==='geplant'})}
function verteilenOffen(){return verteilenListe().filter(function(e){return !(e.termin&&e.termin.datum)||!e.zugewiesen})}
function technikerListe(){return benutzer().filter(function(u){return !u.disabled&&u.role!=='admin'&&userBereiche(u.id).indexOf('service')>=0})}
function vtZeileHTML(e){var a=auftragOf(e),k=kundeOf(a),t=e.termin||{},u=e.zugewiesen?rec(e.zugewiesen):null,konf=u&&t.datum?terminBelegt(u.id,t.datum,t.zeit||'',e):false;
  return '<div class="vtrow'+(konf?' konf':'')+'" data-eid="'+esc(e.id)+'"><div class="vtt"><b>'+esc(kShort(k))+(a.nr?' · '+esc(a.nr):'')+'</b><span>'+esc(typName(e.type)+(k&&k.ort?' · '+k.ort:'')+(a.anfrage&&a.anfrage.text?' · '+String(a.anfrage.text).replace(/\s+/g,' ').slice(0,60):''))+'</span>'+(konf?'<span class="vtkonf">Konflikt: '+esc(u.name)+' hat um diese Zeit schon einen Termin.</span>':'')+'</div>'+
    '<div class="vtf"><input type="date" data-vt="datum" value="'+esc(t.datum||'')+'" aria-label="Datum"><input type="time" data-vt="zeit" value="'+esc(t.zeit||'')+'" aria-label="Zeit">'+
    '<select data-vt="tech" aria-label="Techniker"><option value="">Techniker wählen</option>'+technikerListe().map(function(x){return '<option value="'+esc(x.id)+'"'+(x.id===e.zugewiesen?' selected':'')+'>'+esc(x.name)+'</option>'}).join('')+(u&&!technikerListe().some(function(x){return x.id===u.id})?'<option value="'+esc(u.id)+'" selected>'+esc(u.name)+'</option>':'')+'</select>'+
    '<button type="button" class="btn sm ghost" data-act="open-e" data-id="'+esc(e.id)+'">Öffnen</button></div></div>'}
function verteilenHTML(){var L=verteilenListe(),ohne=L.filter(function(e){return !(e.termin&&e.termin.datum)}),ohneT=L.filter(function(e){return e.termin&&e.termin.datum&&!e.zugewiesen}),rest=L.filter(function(e){return e.termin&&e.termin.datum&&e.zugewiesen});
  rest.sort(function(x,y){return (terminTs(x)||0)-(terminTs(y)||0)});ohneT.sort(function(x,y){return (terminTs(x)||0)-(terminTs(y)||0)});
  function sec(t,list,leer){return '<h3 class="gsec">'+t+' <span class="cnt">'+list.length+'</span></h3>'+(list.length?'<div class="card vtcard">'+list.map(vtZeileHTML).join('')+'</div>':'<p class="hint gleer">'+leer+'</p>')}
  return '<p class="hint" style="margin:0 0 12px">Offene Servicegänge planen: Datum, Zeit und Techniker. Die Person sieht den Termin unter «Meine Termine».'+qh('Techniker sind Personen mit dem Bereich Service (Admin › Mitarbeiter › Benutzer). Hat jemand zur gleichen Zeit schon einen Termin, steht ein Hinweis.')+'</p>'+
    sec('Ohne Termin',ohne,'Alle Servicegänge haben einen Termin.')+sec('Ohne Techniker',ohneT,'Alle Termine haben einen Techniker.')+sec('Geplant',rest.slice(0,40),'Noch nichts verteilt.')}
var calendarHTMLV138=calendarHTML;
calendarHTML=function(){if(isLehrling()||istBereich('service')||istBereich('laden'))return calendarHTMLV138.apply(this,arguments);
  var n=verteilenOffen().length,v=S.kalView==='verteilen';
  var seg='<div class="seg" style="margin-bottom:12px"><button data-act="kal-view" data-v="" aria-pressed="'+!v+'">Kalender</button><button data-act="kal-view" data-v="verteilen" aria-pressed="'+v+'">Termine verteilen'+(n?' ('+n+')':'')+'</button></div>';
  return seg+(v?verteilenHTML():calendarHTMLV138.apply(this,arguments))};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="kal-view"],[data-act="vt-open"]');if(!b||!Auth.unlocked)return;
  S.kalView=b.dataset.act==='vt-open'?'verteilen':(b.dataset.v||'');if(b.dataset.act==='vt-open'){switchTab('kal')}else renderHomeBody()});
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.vt==null)return;var row=t.closest('.vtrow'),e=row?rec(row.dataset.eid):null;if(!e)return;var a=auftragOf(e),f=t.dataset.vt;
  if(f==='tech'){var u=t.value?rec(t.value):null;e.zugewiesen=u?u.id:null;e.zugewiesenName=u?(u.name||''):'';e.zugewiesenVon=userName();e.zugewiesenAt=Date.now();if(a)logEvent(a,egBez(e)+': Techniker '+(u?u.name:'entfernt'))}
  else{var d=row.querySelector('[data-vt="datum"]').value,z=row.querySelector('[data-vt="zeit"]').value;e.termin=d?{datum:d,zeit:z}:null;if(d){e.f=e.f||{};e.f.datum=d;if(z)e.f.zeit=z}if(a)logEvent(a,egBez(e)+': Termin '+(d?fmtDate(d)+(z?', '+z:''):'offen'))}
  touch(e,{keepStatus:true});if(a)touch(a);
  var nr=document.createElement('div');nr.innerHTML=vtZeileHTML(e);row.replaceWith(nr.firstChild)});
/* ===== ab 1.40: Aufträge zusammenführen, Bestellung in Installation umwandeln, scharfe PDF-Ansicht bei starkem Zoom,
   Techniker beim Planen, Foto bei Pendenz, Lagerliste mit Bestellartikeln, Service ohne Versandkosten, «Anfrage» nur als Status ===== */

/* ---------- Aufträge zusammenführen: ein anderer Auftrag desselben Kunden kommt in diesen ----------
   Nichts wird gelöscht: Der übernommene Auftrag bleibt als leere Hülle im Archiv mit Verweis («zusammengeführt in …»). */
function kvHat(a){var kv=a&&a.kv;return !!(kv&&(kv.gebuehr!=null||(kv.positionen&&kv.positionen.length)))}
function amGrund(src,tgt){if(!src||!tgt||src.id===tgt.id)return 'Bitte einen anderen Auftrag wählen.';
  if(src.kundeId!==tgt.kundeId)return 'Nur Aufträge desselben Kunden.';
  if(src.art==='verkauf'||tgt.art==='verkauf')return 'Verkäufe lassen sich nicht zusammenführen.';
  if(src.inGesamt||tgt.inGesamt)return 'In einer Gesamtrechnung eingebunden.';
  if(src.mergedInto)return 'Schon zusammengeführt.';
  if(src.rechnung&&(reVersandt(src.rechnung)||reBezahlt(src.rechnung)))return 'Rechnung schon verschickt.';
  if(tgt.rechnung&&(reVersandt(tgt.rechnung)||reBezahlt(tgt.rechnung)))return 'Die Rechnung dieses Auftrags ist schon verschickt.';
  if(kvHat(src)&&kvHat(tgt))return 'Beide haben einen Kostenvoranschlag.';
  return ''}
function auftraegeZusammen(src,tgt){var nr=src.nr||'ohne Nr.',cnt={sg:0,ger:0,art:0,docs:0,pak:0},now=Date.now();
  einsaetzeOf(src).forEach(function(e){e.auftragId=tgt.id;if(e.type==='IA'||e.type==='WR')e.lauf=nextLauf(tgt);touch(e,{keepStatus:true});cnt.sg++});
  ['geraete','docs','anlagen','fotos','mails','notizen'].forEach(function(k){var L=src[k];if(Array.isArray(L)&&L.length){tgt[k]=(Array.isArray(tgt[k])?tgt[k]:[]).concat(L);if(k==='geraete')cnt.ger+=L.length;if(k==='docs')cnt.docs+=L.length}});
  var sr=gbRows(src).filter(rowVoll);
  if(sr.length){tgt.bestellung=tgt.bestellung||{rows:[],status:'ausstehend'};tgt.bestellung.rows=tgt.bestellung.rows||[];
    sr.forEach(function(r){var c=clone(r);c.st=rowSt(src,r);tgt.bestellung.rows.push(c);cnt.art++});
    if(!(tgt.bestellung.pauschale&&String(tgt.bestellung.pauschale.preis||'').trim())&&src.bestellung.pauschale)tgt.bestellung.pauschale=clone(src.bestellung.pauschale);bestStatusSync(tgt)}
  if(src.anfrage){if(!tgt.anfrage)tgt.anfrage=clone(src.anfrage);else{tgt.notizen=(Array.isArray(tgt.notizen)?tgt.notizen:[]).concat([{id:newId(),at:src.anfrage.at||now,by:src.anfrage.von||'',type:'notiz',text:'Kundenanfrage aus '+nr+': '+(src.anfrage.text||'')}])}}
  if(!(tgt.abr&&tgt.abr.gewaehlt)&&src.abr)tgt.abr=clone(src.abr);
  if(kvHat(src)&&!kvHat(tgt))tgt.kv=clone(src.kv);
  if(!(tgt.lieferung&&tgt.lieferung.art)&&src.lieferung&&src.lieferung.art)tgt.lieferung=clone(src.lieferung);
  if(src.rechnung){var man=(src.rechnung.positionen||[]).filter(function(p){return !p.key});if(tgt.rechnung)tgt.rechnung.positionen=tgt.rechnung.positionen.concat(clone(man));else{tgt.rechnung=clone(src.rechnung);tgt.rechnung.positionen=clone(man)}}
  pakete().forEach(function(p){if(p.auftragId===src.id){p.auftragId=tgt.id;touch(p);cnt.pak++}});
  recs('vorgang').forEach(function(v){var ch=false;if(v.bezugId===src.id){v.bezugId=tgt.id;ch=true}if(Array.isArray(v.folgeIds)&&v.folgeIds.indexOf(src.id)>=0){v.folgeIds=v.folgeIds.map(function(x){return x===src.id?tgt.id:x});ch=true}if(ch)touch(v)});
  recs('vertrag').forEach(function(v){if(v.auftragId===src.id){v.auftragId=tgt.id;touch(v)}});
  tgt.log=(tgt.log||[]).concat((src.log||[]).map(function(l){var c=clone(l);c.t='['+nr+'] '+c.t;return c})).sort(function(x,y){return (x.at||0)-(y.at||0)});
  var was=[cnt.sg?cnt.sg+(cnt.sg>1?' Servicegänge':' Servicegang'):'',cnt.ger?cnt.ger+(cnt.ger>1?' Geräte':' Gerät'):'',cnt.art?cnt.art+' Artikel':'',cnt.docs?cnt.docs+(cnt.docs>1?' Dokumente':' Dokument'):'',cnt.pak?cnt.pak+(cnt.pak>1?' Pakete':' Paket'):''].filter(Boolean).join(', ');
  logEvent(tgt,'Zusammengeführt: '+nr+' kam dazu'+(was?' ('+was+')':''));
  if(tgt.status==='abgeschlossen'&&einsaetzeOf(tgt).some(function(e){return e.status!=='erledigt'}))reopenAuftrag(tgt);
  touch(tgt,{now:true,meta:true});
  try{if(tgt.rechnung&&!reVersandt(tgt.rechnung))syncPositionen(tgt,false)}catch(err){console.warn(err)}
  /* übernommener Auftrag: leer, abgeschlossen, im Archiv, mit Verweis */
  ['geraete','docs','anlagen','fotos','mails','notizen'].forEach(function(k){if(Array.isArray(src[k]))src[k]=[]});
  src.bestellung=null;src.anfrage=null;src.kv=null;src.lieferung=null;src.rechnung=null;src.statusHand=null;
  src.mergedInto=tgt.id;src.mergedAt=now;src.status='abgeschlossen';src.closedAt=src.closedAt||now;src.archiviert=true;src.archiviertAt=now;
  logEvent(src,'Zusammengeführt · '+(tgt.nr||'ohne Nr.'));touch(src,{now:true,meta:true});
  try{audit('Auftrag '+nr+' in '+(tgt.nr||'ohne Nr.')+' zusammengeführt')}catch(err){}
  return was}
function amDialog(a){if(!a||a.kind!=='auftrag')return;var k=kundeOf(a);if(!k){toast('Zuerst einen Kunden zuordnen.');return}
  var L=recs('auftrag').filter(function(x){return x.kundeId===k.id&&x.id!==a.id&&!x.mergedInto&&!x.deleted}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
  openDialog('<h2>Auftrag hierher zusammenführen</h2><p class="hint" style="margin:0 0 10px">Der gewählte Auftrag kommt hier dazu, mit allem, was darin steht. Er bleibt leer im Archiv, mit Verweis hierher.</p>'+
    (L.length?L.map(function(x){var g=amGrund(x,a);return '<button type="button" class="pickrow amrow" data-act="am-pick" data-id="'+esc(x.id)+'"'+(g?' disabled':'')+'><b>'+esc((x.nr||'Ohne Nr.')+' · '+(ART[auftragArt(x)]||'Auftrag'))+'</b><span>'+esc(g||(STATUS_LABEL[auftragStatus(x)]+(lastWork(x)?' · '+String(lastWork(x)).replace(/<[^>]+>/g,''):'')))+'</span></button>'}).join(''):'<div class="emptyline">Dieser Kunde hat keinen anderen Auftrag.</div>')+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button></div>')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="a-merge"],[data-act="am-pick"],[data-act="am-go"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act,a=A();if(!a)return;
  if(!pDelete()){toast('Zusammenführen ist nicht für Lehrlinge.');return}
  if(act==='a-merge'){amDialog(a);return}
  var src=rec(b.dataset.id);if(!src)return;var g=amGrund(src,a);if(g){toast(g);return}
  confirmDialog('Zusammenführen?','«'+esc(src.nr||'Ohne Nr.')+'» kommt in «'+esc(a.nr||'diesen Auftrag')+'». Das lässt sich nicht rückgängig machen.','Zusammenführen',function(){var was=auftraegeZusammen(src,a);S.asec='ueb';stay();toast((src.nr||'Auftrag')+' zusammengeführt'+(was?': '+was:''))},true)});
var admDocsKarteHTMLV139=admDocsKarteHTML;
admDocsKarteHTML=function(a){var h=admDocsKarteHTMLV139.apply(this,arguments);if(!a||a.art==='verkauf'||a.mergedInto)return h;
  var m='<button type="button" data-act="a-merge"'+(pDelete()?'':' disabled')+'>'+I.sync+'<div>Auftrag hierher zusammenführen<span>'+(pDelete()?'Anderen Auftrag desselben Kunden übernehmen':'Nicht für Lehrlinge')+'</span></div></button>';
  var i=h.search(/<button type="button" data-act="a-(un)?archiv"/);return i>=0?h.slice(0,i)+m+h.slice(i):h.replace('</div></div>',m+'</div></div>')};
/* Übernommener Auftrag: Hinweis mit Link */
var uebersichtHTMLV139=uebersichtHTML;
uebersichtHTML=function(a){var h=uebersichtHTMLV139.apply(this,arguments);if(a&&a.mergedInto){var t=rec(a.mergedInto);h='<div class="note warn">Dieser Auftrag ist in '+esc((t&&t.nr)||'einen anderen Auftrag')+' zusammengeführt.'+(t?' <button type="button" class="btn sm" data-act="open-a" data-id="'+esc(t.id)+'">Öffnen</button>':'')+'</div>'+h}return h};

/* ---------- Bestellung in Installation umwandeln ---------- */
function zuInstDialog(a){openDialog('<h2>In Installation umwandeln?</h2><p>'+esc(a.nr||'Die Bestellung')+' wird eine Installation. Geräte, Preise, Lieferung und Dokumente bleiben.</p>'+
  '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn" data-act="zu-inst" data-v="nur">Umwandeln</button><button class="btn primary" data-act="zu-inst" data-v="termin">Umwandeln und Termin planen</button></div>',{center:true})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="a-zu-inst"],[data-act="zu-inst"]');if(!b||b.disabled||!Auth.unlocked)return;var a=A();if(!a||a.kind!=='auftrag')return;
  if(b.dataset.act==='a-zu-inst'){zuInstDialog(a);return}
  a.art='installation';logEvent(a,'Bestellung in Installation umgewandelt');touch(a,{now:true,meta:true});closeDialog();stay();toast('Jetzt eine Installation');
  if(b.dataset.v==='termin'){var t=document.createElement('button');t.type='button';t.dataset.act='add-termin';t.dataset.type='IA';t.style.display='none';document.body.appendChild(t);setTimeout(function(){t.click();t.remove()},30)}});
var sgPlanCardHTMLV139=sgPlanCardHTML;
sgPlanCardHTML=function(a){var h=sgPlanCardHTMLV139.apply(this,arguments);if(!h||!a||a.art!=='bestellung')return h;
  return h.replace('</div></div>','<button class="btn" data-act="a-zu-inst">'+I.speaker+'In Installation umwandeln</button></div></div>')};

/* ---------- PDF-Ansicht: bei starkem Zoom den sichtbaren Ausschnitt in voller Schärfe nachzeichnen ---------- */
var PV_DET={t:null,gen:0};
function pvDetailWeg(){var c=document.getElementById('pvDetail');if(c){c.width=0;c.height=0;c.remove()}}
function pvDetailSoon(){clearTimeout(PV_DET.t);PV_DET.gen++;pvDetailWeg();PV_DET.t=setTimeout(pvDetail,180)}
async function pvDetail(){try{if(!PVX||!PVX.doc||!PVX.canv.length)return;var scr=document.getElementById('pvScroll');if(!scr)return;
  var need=PVX.fit*PVX.z*pvDpr(),mid=scr.scrollTop+scr.clientHeight/2,i=-1;
  PVX.canv.forEach(function(c,k){if(c.offsetTop<=mid&&mid<=c.offsetTop+c.offsetHeight)i=k});if(i<0)return;
  var c=PVX.canv[i],par=c.offsetParent;if(!c._rs||c._rs>=need*0.97||!par)return;
  var sl=scr.scrollLeft,st=scr.scrollTop;var x0=Math.max(0,sl-c.offsetLeft),y0=Math.max(0,st-c.offsetTop),x1=Math.min(c.offsetWidth,sl+scr.clientWidth-c.offsetLeft),y1=Math.min(c.offsetHeight,st+scr.clientHeight-c.offsetTop);
  if(x1<=x0+4||y1<=y0+4)return;var dpr=pvDpr(),w=x1-x0,h=y1-y0,W=Math.ceil(w*dpr),H=Math.ceil(h*dpr);if(W*H>PV_MAXPX)return;
  var gen=PV_DET.gen,g0=PVX.gen,z0=PVX.z,pg=await PVX.doc.getPage(i+1);if(!PVX||PVX.gen!==g0||PVX.z!==z0||gen!==PV_DET.gen)return;
  var vp=pg.getViewport({scale:(c.offsetWidth/PVX.base[i].w)*dpr,rotation:INFO_ROT}),off=document.createElement('canvas');off.width=W;off.height=H;
  var ctx=off.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  await pg.render({canvasContext:ctx,viewport:vp,transform:[1,0,0,1,-x0*dpr,-y0*dpr]}).promise;
  if(!PVX||PVX.gen!==g0||PVX.z!==z0||gen!==PV_DET.gen||scr.scrollLeft!==sl||scr.scrollTop!==st){off.width=off.height=0;return}
  pvDetailWeg();off.id='pvDetail';off.className='pv-detail';off.setAttribute('aria-hidden','true');
  off.style.left=(c.offsetLeft+x0)+'px';off.style.top=(c.offsetTop+y0)+'px';off.style.width=w+'px';off.style.height=h+'px';
  off._p=i;off._sc=vp.scale;par.appendChild(off)}catch(err){console.warn(err)}}
var pvQueueV139=pvQueue;
pvQueue=async function(){var r=await pvQueueV139.apply(this,arguments);pvDetailSoon();return r};
var pvLayoutV139=pvLayout;
pvLayout=function(){var r=pvLayoutV139.apply(this,arguments);pvDetailSoon();return r};
var pvOpenV139=pvOpen;
pvOpen=function(){var r=pvOpenV139.apply(this,arguments);var scr=document.getElementById('pvScroll');if(scr)scr.addEventListener('scroll',function(){clearTimeout(PV_DET.t);PV_DET.gen++;var d=document.getElementById('pvDetail');if(d)d.style.visibility='hidden';PV_DET.t=setTimeout(pvDetail,220)},{passive:true});return r};

/* ---------- Techniker beim Planen wählen (Servicegang vorbereiten) ---------- */
var TECH_NEXT=null;
function techSelHTML(id){var L=technikerListe();if(!L.length)return '';return '<label class="fld"><span class="lab">Techniker (optional)</span><select id="'+id+'"><option value="">Noch offen</option>'+L.map(function(u){return '<option value="'+esc(u.id)+'">'+esc(u.name)+'</option>'}).join('')+'</select></label>'}
function techEinfuegen(id){var ft=$('#scrim .foot');if(!ft||document.getElementById(id))return;var h=techSelHTML(id);if(!h)return;var d=document.createElement('div');d.innerHTML=h;ft.parentNode.insertBefore(d.firstChild,ft)}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="add-termin"]');if(!b||!Auth.unlocked)return;setTimeout(function(){techEinfuegen('tTech')},0)});
var nfDetailsV139=nfDetails;
nfDetails=function(){var r=nfDetailsV139.apply(this,arguments);try{if(NF.kind==='termin')techEinfuegen('nfTech')}catch(err){}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="termin-ok"],[data-act="nf-create"]');if(!b||!Auth.unlocked)return;
  var s=$('#tTech')||$('#nfTech');TECH_NEXT=s&&s.value?s.value:null;setTimeout(function(){TECH_NEXT=null},0)},true);
var neuerEinsatzV139=neuerEinsatz;
neuerEinsatz=function(a){var e=neuerEinsatzV139.apply(this,arguments);if(e&&TECH_NEXT){var u=rec(TECH_NEXT);TECH_NEXT=null;if(u){e.zugewiesen=u.id;e.zugewiesenName=u.name||'';e.zugewiesenVon=userName();e.zugewiesenAt=Date.now();touch(e,{keepStatus:true});if(a)logEvent(a,egBez(e)+': Techniker '+(u.name||''))}}return e};

/* ---------- «Aus Foto» auch bei einer Pendenz ---------- */
var vgCreateV139=vgCreate;
vgCreate=function(){var foto=NF&&NF.foto,kid=NF&&NF.kundeId,t0=Date.now();var r=vgCreateV139.apply(this,arguments);
  if(foto&&kid){try{var v=recs('vorgang').filter(function(x){return x.kundeId===kid&&(x.createdAt||0)>=t0-50}).sort(function(x,y){return (y.createdAt||0)-(x.createdAt||0)})[0];
    if(v){v.anlagen=(v.anlagen||[]).concat([{id:newId(),name:'Vorlage-Foto',type:'image/jpeg',at:Date.now(),data:foto}]);touch(v,{now:true});NF.foto=null;try{stay()}catch(e){}}}catch(err){console.warn(err)}}
  return r};
var renderVorgangV139=renderVorgang;
renderVorgang=function(){var r=renderVorgangV139.apply(this,arguments);try{var v=rec(S.id),col=document.querySelector('#app .cols2 > div');var L=(v&&v.anlagen||[]).filter(function(x){return /^data:image\//.test(String(x.data||''))});
  if(v&&col&&L.length){var d=document.createElement('div');d.className='card vgfoto';d.innerHTML='<h2>Vorlage-Foto <span class="cnt">'+L.length+'</span></h2>'+L.map(function(x,i){return '<button type="button" class="vgfbtn" data-act="vg-foto" data-i="'+i+'"><img '+datSrc(x.data)+' alt="Vorlage-Foto '+(i+1)+'"></button>'}).join('');col.appendChild(d)}}catch(err){console.warn(err)}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="vg-foto"]');if(!b||!Auth.unlocked)return;var v=rec(S.id),x=v&&(v.anlagen||[]).filter(function(y){return /^data:image\//.test(String(y.data||''))})[+b.dataset.i];if(!x)return;
  openDialog('<h2>Vorlage-Foto</h2><img '+datSrc(x.data)+' alt="" style="max-width:100%;border-radius:8px"><div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true})});

/* ---------- Lagerliste und Etiketten: auch die Artikel aus der Bestellung ---------- */
function gListeMitBestellung(a){var L=vgList(a).slice();gbRows(a).forEach(function(r,j){if(!rowVoll(r)||rowLinked(a,r))return;var m=num(r.menge||'1')||1;
  L.push({id:'b'+j,name:(m>1?String(r.menge).replace('.',DZ())+' × ':'')+r.text,artnr:r.artnr||'',sn:r.sn||'',lagerplatz:r.lagerplatz||'',st:rowSt(a,r),bem:'Bestellung'})});return L}
var vgListePdfV139=vgListePdf;
vgListePdf=function(a){return vgListePdfV139.call(this,a?Object.assign({},a,{geraete:gListeMitBestellung(a)}):a)};
var vgEtikPdfV139=vgEtikPdf;
vgEtikPdf=function(a){return vgEtikPdfV139.call(this,a?Object.assign({},a,{geraete:gListeMitBestellung(a)}):a)};
var vorbHTMLV139=vorbHTML;
vorbHTML=function(a){var h=vorbHTMLV139.apply(this,arguments);if(gbRows(a).some(rowVoll))h=h.replace(/(data-act="vg-(liste|etik)") disabled/g,'$1');return h};

/* ---------- Service: auch keine Versandkosten bei Paket und Lieferung ---------- */
var pakInnerHTMLV139=pakInnerHTML;
pakInnerHTML=function(p){var h=pakInnerHTMLV139.apply(this,arguments);if(zeigtPreise())return h;
  return h.replace(/<label class="fld"><span class="lab">Versandkosten CHF<\/span>[\s\S]*?<\/label>/,'').replace(/<label class="chkrow"><input type="checkbox" data-pakc="verrechnen"[\s\S]*?<\/label>/,'').replace(/<p class="hint" id="pakInfo"[\s\S]*?<\/p>/,'')};
var liefCardHTMLV139=liefCardHTML;
liefCardHTML=function(a,kurz){var h=liefCardHTMLV139.apply(this,arguments);if(zeigtPreise()||!h)return h;
  return h.replace(/<span>Versandkosten<\/span><b>[\s\S]*?<\/b>/,'').replace(/ · (CHF [0-9'’.,\u00a0]+|Kosten offen|keine Versandkosten \([^)]*\))/,'').replace(/<p class="hint" id="lfInfo"[\s\S]*?<\/p>/,'')};

/* ---------- «Anfrage» ist ein Status, keine Art mehr: Art heisst «noch offen» ---------- */
ART.anfrage='Auftrag';ART_KURZ.anfrage='Auftrag';
ART_SEL.forEach(function(o){if(o[0]==='anfrage')o[1]='Noch offen (Status Anfrage)'});
/* ===== ab 1.41: Geräte und Schemas beim Kunden, weitere Adressen =====
   Kundengeräte stehen doppelt: im Auftrag und in der Liste des Kunden (k.geraete), verknüpft über g.kgid.
   Schemas sind eigene Einträge (kind 'kdatei'), jedes Dateiformat, je einer Adresse zugeordnet.
   Weitere Adressen (k.adressen) für Zweitwohnsitze; Aufträge, Geräte und Schemas zeigen auf eine Adresse ('' = Hauptadresse). */
KINDS.kdatei=1;
var KD_MAX=60*1048576,KD_WARN=15*1048576;
function kAdressen(k){if(!k)return [];return [{id:'',bez:'Hauptadresse',strasse:k.strasse||'',plz:k.plz||'',ort:k.ort||''}].concat((Array.isArray(k.adressen)?k.adressen:[]).filter(Boolean))}
function kAdrById(k,id){var L=kAdressen(k);return L.filter(function(x){return x.id===(id||'')})[0]||L[0]}
function adrZeile(x){return x?[x.strasse,[x.plz,x.ort].filter(Boolean).join(' ')].filter(Boolean).join(', '):''}
function adrKurz(k,id){var x=kAdrById(k,id);return x?(x.bez||'Adresse')+(x.ort?' · '+x.ort:''):''}
function adrSelHTML(k,cur,attrs){return '<select '+attrs+'>'+kAdressen(k).map(function(x){return '<option value="'+esc(x.id)+'"'+((cur||'')===x.id?' selected':'')+'>'+esc((x.bez||'Adresse')+(x.ort?' · '+x.ort:''))+'</option>'}).join('')+'</select>'}
function kGeraete(k){return (k&&Array.isArray(k.geraete))?k.geraete:[]}
function kgWeg(k){return (k&&Array.isArray(k.geraeteWeg))?k.geraeteWeg:[]}
function istGeraetKat(katId){if(!katId||String(katId).indexOf('et:')===0)return false;var it=katalog().filter(function(x){return x.id===katId})[0];if(!it)return false;
  var mat=Object.keys(KAT_MAT).map(function(x){return KAT_MAT[x]});return mat.indexOf(it.kat)<0&&it.kat!=='Kabel und Kleinteile'}
/* Auftrag → Kunde: jedes Kundengerät des Auftrags steht auch beim Kunden (gleiche Seriennummer = dasselbe Gerät) */
function kgFind(k,g){var L=kGeraete(k);if(g.kgid){var x=L.filter(function(d){return d.id===g.kgid})[0];if(x)return x}
  var sn=String(g.sn||'').trim();if(sn){var y=L.filter(function(d){return String(d.sn||'').trim()===sn})[0];if(y)return y}
  return L.filter(function(d){return d.id==='kg-'+g.id})[0]||null}
function kgSync(a){if(!a||a.kind!=='auftrag'||a.mergedInto)return false;var k=kundeOf(a);if(!k||k.anon)return false;var ch=false,kch=false,L=kGeraete(k).slice();
  vgList(a).forEach(function(g){if(gHerk(g)!=='kunde'||!String(g.name||'').trim())return;var d=kgFind({geraete:L},g);
    if(!d){var id='kg-'+g.id;if(kgWeg(k).indexOf(id)>=0)return;d={id:id,name:g.name,katId:g.katId||null,sn:g.sn||'',adr:a.adr||'',raum:'',bem:'',seit:'',quelle:{auftragId:a.id,nr:a.nr||''},at:Date.now(),by:userName()};L.push(d);kch=true}
    else if(!String(d.sn||'').trim()&&String(g.sn||'').trim()){d.sn=g.sn;kch=true}
    if(g.kgid!==d.id){g.kgid=d.id;ch=true}});
  if(kch){k.geraete=L;touch(k)}if(ch)touch(a);return ch||kch}
function kgNeu(a,name,sn,katId,key){var k=kundeOf(a);if(!k||k.anon||!String(name||'').trim()||!istGeraetKat(katId))return;var id='kg-'+key;
  if(kGeraete(k).some(function(d){return d.id===id})||kgWeg(k).indexOf(id)>=0)return;
  k.geraete=kGeraete(k).concat([{id:id,name:name,katId:katId,sn:sn||'',adr:a.adr||'',raum:'',bem:'',seit:todayISO(),quelle:{auftragId:a.id,nr:a.nr||'',art:'neu'},at:Date.now(),by:userName()}]);touch(k)}
function rowKey(r){if(!r.rid)r.rid=newId();return r.rid}
function kgAusBestellung(a){gbRows(a).forEach(function(r){if(rowVoll(r)&&!rowLinked(a,r))kgNeu(a,r.text,r.sn,r.katId,rowKey(r))})}
var renderAuftragV140=renderAuftrag;
renderAuftrag=function(){try{kgSync(A())}catch(err){console.warn(err)}return renderAuftragV140.apply(this,arguments)};
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.gi==null)return;var a=S.view==='einsatz'?auftragOf(E()):A();try{if(a&&kgSync(a)){}}catch(err){}});
/* Übergeben, geliefert oder verkauft: neue Geräte kommen in die Liste des Kunden */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="vg-st"],[data-act="br-st"],[data-act="lf-done"]');if(!b||!Auth.unlocked)return;
  setTimeout(function(){var a=A();if(!a||a.kind!=='auftrag')return;try{var act=b.dataset.act,v=b.dataset.v;
    if(act==='vg-st'&&v==='uebergeben'){var g=vgList(a)[+b.dataset.i];if(g)kgNeu(a,g.name,g.sn,g.katId,g.id)}
    else if(act==='br-st'&&v==='uebergeben'){var r=gbRows(a)[+b.dataset.i];if(r)kgNeu(a,r.text,r.sn,r.katId,rowKey(r))}
    else if(act==='lf-done')kgAusBestellung(a);touch(a)}catch(err){console.warn(err)}},30)});
var closeAuftragV140=closeAuftrag;
closeAuftrag=function(a){var r=closeAuftragV140.apply(this,arguments);try{if(a&&a.art==='verkauf'&&a.status==='abgeschlossen')kgAusBestellung(a)}catch(err){console.warn(err)}return r};
/* Im Auftrag und im Servicegang: Gerät aus der Liste des Kunden wählen */
function kgPickDialog(){var a=S.view==='einsatz'?auftragOf(E()):A(),k=kundeOf(a);if(!a||!k)return;var L=kGeraete(k),drin={};vgList(a).forEach(function(g){if(g.kgid)drin[g.kgid]=1});
  openDialog('<h2>Gerät des Kunden</h2><p class="hint" style="margin:0 0 8px">Aus der Geräteliste von '+esc(kName(k))+'.</p>'+(L.length?L.map(function(d){return '<button type="button" class="pickrow" data-act="kg-pick" data-id="'+esc(d.id)+'"'+(drin[d.id]?' disabled':'')+'><b>'+esc(d.name||'Gerät')+'</b><span>'+esc([d.sn?'SN '+d.sn:'',adrKurz(k,d.adr),d.raum||'',drin[d.id]?'schon im Auftrag':''].filter(Boolean).join(' · '))+'</span></button>'}).join(''):'<div class="emptyline">Noch keine Geräte beim Kunden.</div>')+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="kg-pick"],[data-act="kg-wahl"]');if(!b||b.disabled||!Auth.unlocked)return;
  if(b.dataset.act==='kg-wahl'){kgPickDialog();return}
  var a=S.view==='einsatz'?auftragOf(E()):A(),k=kundeOf(a),d=kGeraete(k).filter(function(x){return x.id===b.dataset.id})[0];if(!a||!d)return;
  a.geraete=a.geraete||[];a.geraete.push({id:newId(),name:d.name,katId:d.katId||null,sn:d.sn||'',bem:d.raum||'',herkunft:'kunde',kgid:d.id});logEvent(a,'Gerät des Kunden: '+d.name);touch(a,{now:true});syncGeraete(a);closeDialog();stay();toast(d.name+' übernommen')});
var vorbHTMLV140=vorbHTML;
vorbHTML=function(a){var h=vorbHTMLV140.apply(this,arguments),k=kundeOf(a);if(!k||!kGeraete(k).length)return h;
  return h.replace('<button type="button" class="btn" data-act="g-kat">','<button type="button" class="btn" data-act="kg-wahl">'+I.users+'Gerät des Kunden</button><button type="button" class="btn" data-act="g-kat">')};
var geraeteCardHTMLV140=geraeteCardHTML;
geraeteCardHTML=function(a){var h=geraeteCardHTMLV140.apply(this,arguments),k=kundeOf(a);if(S.view!=='einsatz'||!k||!kGeraete(k).length)return h;
  return h.replace('<button type="button" class="btn primary" data-act="g-kat">','<button type="button" class="btn primary" data-act="kg-wahl">'+I.users+'Gerät des Kunden</button><button type="button" class="btn" data-act="g-kat">')};
/* Katalog → Gerät direkt beim Kunden */
var katPickV140=katPick;
katPick=function(id){if(KP&&KP.target&&KP.target.kind==='kgeraet'){var k=rec(KP.target.kid),it=katalog().filter(function(x){return x.id===id})[0];if(!k||!it)return;
    k.geraete=kGeraete(k).concat([{id:newId(),name:it.name,katId:it.id,sn:'',adr:'',raum:'',bem:'',seit:'',at:Date.now(),by:userName()}]);touch(k,{now:true});closeDialog();kRefresh();toast(it.name+' beim Kunden erfasst');return}
  return katPickV140.apply(this,arguments)};

/* ---------- Kundenseite: Adressen, Geräte, Schemas ---------- */
function kdDateien(k){return k?recs('kdatei').filter(function(f){return f.kundeId===k.id}).sort(function(x,y){return (y.at||0)-(x.at||0)}):[]}
function kdGroesse(n){return n>=1048576?(n/1048576).toFixed(1).replace('.',DZ())+' MB':Math.max(1,Math.round((n||0)/1024))+' KB'}
function kAdrCardHTML(k){var L=Array.isArray(k.adressen)?k.adressen:[];
  return '<div class="card kadr" id="kAdrCard"><h2>Adressen <span class="cnt">'+(L.length+1)+'</span></h2><p class="hint" style="margin:0 0 8px">Weitere Adressen, z. B. ein Zweitwohnsitz.'+qh('Hauptadresse aus den Kundendaten. Weitere, zum Beispiel ein Zweitwohnsitz, für Aufträge, Geräte und Schemas.')+'</p>'+
    '<div class="kadrrow haupt"><b>Hauptadresse</b><span>'+esc(adrZeile(kAdrById(k,''))||'noch keine')+'</span></div>'+
    L.map(function(x,i){return '<div class="kadrrow"><div class="grid"><label class="fld"><span class="lab">Bezeichnung</span><input data-kadr="'+i+'" data-f="bez" value="'+esc(x.bez||'')+'" placeholder="z. B. Ferienhaus"></label>'+
      '<label class="fld"><span class="lab">Strasse</span><input data-kadr="'+i+'" data-f="strasse" value="'+esc(x.strasse||'')+'"></label><label class="fld"><span class="lab">PLZ</span><input data-kadr="'+i+'" data-f="plz" inputmode="numeric" value="'+esc(x.plz||'')+'"></label>'+
      '<label class="fld"><span class="lab">Ort</span><input data-kadr="'+i+'" data-f="ort" value="'+esc(x.ort||'')+'"></label></div><div class="actions"><button type="button" class="btn sm ghost danger" data-act="kadr-del" data-i="'+i+'">'+I.trash+'Entfernen</button>'+(adrZeile(x)?'<a class="btn sm ghost" href="'+esc(mapHref(x))+'" target="_blank" rel="noopener">'+I.pin+'Route</a>':'')+'</div></div>'}).join('')+
    '<div class="actions"><button type="button" class="btn" data-act="kadr-add">'+I.plus+'Weitere Adresse</button></div></div>'}
function kGerCardHTML(k){var L=kGeraete(k);
  return '<div class="card kger" id="kGerCard"><h2>Geräte des Kunden <span class="cnt">'+L.length+'</span></h2><p class="hint" style="margin:0 0 8px">Kundengeräte aus den Aufträgen kommen von selbst dazu, gekaufte nach der Übergabe.</p>'+
    L.map(function(d){var q=d.quelle&&d.quelle.auftragId?rec(d.quelle.auftragId):null;
      return '<div class="item kgrow"><div class="item-head"><b>'+esc(d.name||'Gerät')+'</b>'+(q?'<button type="button" class="linkbtn inline" data-act="open-a" data-id="'+esc(q.id)+'">'+esc(q.nr||'Auftrag')+'</button>':'')+'<button type="button" class="chip" data-act="kg-del" data-id="'+esc(d.id)+'" aria-label="Entfernen">×</button></div><div class="grid">'+
        (d.frei||!d.name?'<label class="fld wide"><span class="lab">Gerät / Modell</span><input data-kg="'+esc(d.id)+'" data-f="name" value="'+esc(d.name||'')+'"></label>':'')+
        '<label class="fld"><span class="lab">Seriennummer</span><input data-kg="'+esc(d.id)+'" data-f="sn" value="'+esc(d.sn||'')+'" autocomplete="off"></label>'+
        '<label class="fld"><span class="lab">Adresse</span>'+adrSelHTML(k,d.adr,'data-kg="'+esc(d.id)+'" data-f="adr"')+'</label>'+
        '<label class="fld"><span class="lab">Raum / Standort</span><input data-kg="'+esc(d.id)+'" data-f="raum" value="'+esc(d.raum||'')+'" placeholder="z. B. Wohnzimmer"></label>'+
        '<label class="fld"><span class="lab">Gekauft am</span><input data-kg="'+esc(d.id)+'" data-f="seit" type="date" value="'+esc(d.seit||'')+'"></label></div></div>'}).join('')+
    '<div class="actions"><button type="button" class="btn" data-act="kg-kat">'+I.table+'Aus Katalog</button><button type="button" class="btn" data-act="kg-frei">'+I.plus+'Frei erfassen</button></div></div>'}
function kSchemaCardHTML(k){var L=kdDateien(k);
  return '<div class="card kschema" id="kSchemaCard"><h2>Schemas und Pläne <span class="cnt">'+L.length+'</span></h2><p class="hint" style="margin:0 0 8px">Jedes Dateiformat, bis '+Math.round(KD_MAX/1048576)+' MB pro Datei. Grosse Dateien brauchen beim Abgleich länger.</p>'+
    '<input type="file" id="kdFile" multiple hidden>'+
    L.map(function(f){return '<div class="item kdrow"><div class="item-head"><b>'+esc(f.name||'Datei')+'</b><span class="hint">'+esc(kdGroesse(f.size)+' · '+fmtStamp(f.at).split(',')[0]+(f.by?' · '+f.by:''))+'</span></div><div class="grid">'+
      '<label class="fld"><span class="lab">Adresse</span>'+adrSelHTML(k,f.adr,'data-kd="'+esc(f.id)+'" data-f="adr"')+'</label><label class="fld"><span class="lab">Notiz</span><input data-kd="'+esc(f.id)+'" data-f="notiz" value="'+esc(f.notiz||'')+'" placeholder="z. B. Erdgeschoss"></label></div>'+
      '<div class="actions"><button type="button" class="btn sm" data-act="kd-open" data-id="'+esc(f.id)+'">'+I.doc+'Öffnen</button>'+(pDelete()?'<button type="button" class="btn sm ghost danger" data-act="kd-del" data-id="'+esc(f.id)+'">'+I.trash+'Löschen</button>':'')+'</div></div>'}).join('')+
    '<div class="actions"><button type="button" class="btn primary" data-act="kd-up">'+I.upload+'Dateien hochladen</button></div></div>'}
function kKartenEinfuegen(){var k=S.view==='kunde'?rec(S.id):null,col=document.querySelector('#app .kpage .c-form');if(!k||!col)return;
  ['kAdrCard','kGerCard','kSchemaCard'].forEach(function(id){var x=document.getElementById(id);if(x)x.remove()});
  col.insertAdjacentHTML('beforeend',kAdrCardHTML(k)+kGerCardHTML(k)+kSchemaCardHTML(k));
  var fi=document.getElementById('kdFile');if(fi)fi.onchange=function(){var fs=[].slice.call(this.files||[]);this.value='';kdHochladen(k,fs,'')}}
function kRefresh(){var m=document.querySelector('.main'),st=m?m.scrollTop:0;kKartenEinfuegen();if(m)m.scrollTop=st}
var renderKundeV140=renderKunde;
renderKunde=function(){var k=rec(S.id);try{if(k)auftraegeOf(k,true).forEach(kgSync)}catch(err){console.warn(err)}var r=renderKundeV140.apply(this,arguments);try{kKartenEinfuegen()}catch(err){console.warn(err)}return r};
function kdLesen(f){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result)};r.onerror=rej;r.readAsDataURL(f)})}
async function kdHochladen(k,files,adr,a){if(!k||!files.length)return;var ok=0,zu=[];
  for(var i=0;i<files.length;i++){var f=files[i];if(f.size>KD_MAX){zu.push(f.name);continue}
    if(f.size>KD_WARN&&!window.confirm(f.name+' ist '+kdGroesse(f.size)+' gross. Der Abgleich dauert damit länger. Trotzdem hochladen?'))continue;
    try{var data=await kdLesen(f);newRec('kdatei',{kundeId:k.id,adr:adr||'',name:f.name||'Datei',mime:f.type||'application/octet-stream',size:f.size,data:data,notiz:'',at:Date.now(),by:userName(),auftragId:a?a.id:''});ok++}catch(err){console.warn(err)}}
  if(a&&ok)logEvent(a,ok+(ok===1?' Schema':' Schemas')+' beim Kunden hochgeladen');
  toast((ok?ok+(ok===1?' Datei':' Dateien')+' gespeichert':'Nichts gespeichert')+(zu.length?'. Zu gross (über '+Math.round(KD_MAX/1048576)+' MB): '+zu.join(', '):''));
  if(S.view==='kunde')kRefresh();else try{stay()}catch(err){}}
async function kdOeffnen(f){if(!f)return;var mime=String(f.mime||''),dt=await datHolen(f.data);if(!dt){toast('Diese Datei ist noch nicht auf diesem Gerät. Bitte abgleichen.');return}var bytes=dataUrlToBytes(dt);
  if(/pdf/i.test(mime)||/\.pdf$/i.test(f.name||'')){pdfPreview(bytes,f.name||'Schema',f.name);return}
  if(/^image\//.test(mime)){openDialog('<h2>'+esc(f.name||'Bild')+'</h2><img '+datSrc(f.data)+' alt="" style="max-width:100%;border-radius:8px"><div class="foot"><button class="btn" data-act="kd-save" data-id="'+esc(f.id)+'">Speichern</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true});return}
  saveFile(f.name||'Datei',bytes,mime||'application/octet-stream').then(function(ok){if(ok)toast('Gespeichert: '+(f.name||'Datei')+'. Mit der passenden App öffnen.')})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="kadr-"],[data-act^="kg-"],[data-act^="kd-"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act;
  if(act==='kg-pick'||act==='kg-wahl')return;
  var a=S.view==='auftrag'?A():null,k=S.view==='kunde'?rec(S.id):(a?kundeOf(a):null);
  if(act==='kd-open'||act==='kd-save'){var f=rec(b.dataset.id);if(!f)return;if(act==='kd-save'){datHolen(f.data).then(function(dt){if(dt)saveFile(f.name||'Datei',dataUrlToBytes(dt),f.mime||'application/octet-stream');else toast('Diese Datei ist noch nicht auf diesem Gerät. Bitte abgleichen.')})}else kdOeffnen(f);return}
  if(!k)return;
  if(act==='kd-up'){var fi=document.getElementById('kdFile')||document.getElementById('kdFileA');if(fi)fi.click();return}
  if(act==='kd-del'){var f2=rec(b.dataset.id);if(!f2||!pDelete())return;confirmDialog('Datei löschen?','«'+esc(f2.name||'Datei')+'» wird auf allen Geräten entfernt.','Löschen',function(){delRec(f2);if(S.view==='kunde')kRefresh();else stay()},true);return}
  if(act==='kadr-add'){k.adressen=(Array.isArray(k.adressen)?k.adressen:[]).concat([{id:newId(),bez:'Zweitwohnsitz',strasse:'',plz:'',ort:''}]);touch(k,{now:true});kRefresh();return}
  if(act==='kadr-del'){var L=k.adressen||[],x=L[+b.dataset.i];if(!x)return;confirmDialog('Adresse entfernen?','«'+esc(x.bez||'Adresse')+'» wird entfernt. Geräte und Schemas dort zeigen danach auf die Hauptadresse.','Entfernen',function(){var kk=rec(k.id)||k;kk.adressen=(kk.adressen||[]).filter(function(y){return x.id?y.id!==x.id:y!==x});kGeraete(kk).forEach(function(d){if(d.adr===x.id)d.adr=''}); kdDateien(kk).forEach(function(f){if(f.adr===x.id){f.adr='';touch(f)}});recs('auftrag').forEach(function(o){if(o.kundeId===kk.id&&o.adr===x.id){o.adr='';touch(o)}});touch(kk,{now:true});kRefresh()},true);return}
  if(act==='kg-kat'){katalogDialog({kind:'kgeraet',kid:k.id});return}
  if(act==='kg-frei'){k.geraete=kGeraete(k).concat([{id:newId(),name:'',frei:1,sn:'',adr:'',raum:'',bem:'',seit:'',at:Date.now(),by:userName()}]);touch(k,{now:true});kRefresh();return}
  if(act==='kg-del'){var d=kGeraete(k).filter(function(y){return y.id===b.dataset.id})[0];if(!d)return;confirmDialog('Gerät entfernen?','«'+esc(d.name||'Gerät')+'» verschwindet aus der Liste des Kunden. In den Aufträgen bleibt es.','Entfernen',function(){
      k.geraete=kGeraete(k).filter(function(y){return y!==d});k.geraeteWeg=kgWeg(k).concat([d.id]);touch(k,{now:true});kRefresh()},true);return}});
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.dataset)return;var k=S.view==='kunde'?rec(S.id):null;
  if(t.dataset.kadr!=null&&k){var x=(k.adressen||[])[+t.dataset.kadr];if(x){x[t.dataset.f]=t.value;touch(k)}return}
  if(t.dataset.kg!=null&&k){var d=kGeraete(k).filter(function(y){return y.id===t.dataset.kg})[0];if(d){d[t.dataset.f]=t.value;touch(k)}return}
  if(t.dataset.kd!=null){var f=rec(t.dataset.kd);if(f&&f.kind==='kdatei'){f[t.dataset.f]=t.value;touch(f)}return}
  if(t.dataset.aadr!=null){var a=A();if(a){a.adr=t.value;logEvent(a,(hatSg()?'Einsatzort: ':'Lieferadresse: ')+adrKurz(kundeOf(a),t.value));touch(a);setTimeout(stay,0)}}});
/* Kunden zusammenführen: Geräte, Adressen und Schemas ziehen mit */
var mergeKundeV140=mergeKunde;
mergeKunde=function(target,src){var r=mergeKundeV140.apply(this,arguments);try{var ids={};kGeraete(target).forEach(function(d){ids[d.id]=1});
  target.geraete=kGeraete(target).concat(kGeraete(src).filter(function(d){return !ids[d.id]}));target.geraeteWeg=kgWeg(target).concat(kgWeg(src));
  target.adressen=(Array.isArray(target.adressen)?target.adressen:[]).concat(Array.isArray(src.adressen)?src.adressen:[]);
  recs('kdatei').forEach(function(f){if(f.kundeId===src.id){f.kundeId=target.id;touch(f)}});touch(target)}catch(err){console.warn(err)}return r};

/* ---------- Auftrag: Einsatzort (Adresse) und Schemas des Kunden ---------- */
var uebersichtHTMLV140=uebersichtHTML;
uebersichtHTML=function(a){var h=uebersichtHTMLV140.apply(this,arguments),k=kundeOf(a);if(!k||!Array.isArray(k.adressen)||!k.adressen.length)return h;
  var x=kAdrById(k,a.adr),m='<div class="aadr"><label class="fld"><span class="lab">'+(hatSg()?'Einsatzort':'Lieferadresse')+'</span>'+adrSelHTML(k,a.adr,'data-aadr="1"')+'</label>'+(a.adr&&adrZeile(x)?'<a class="tlink" href="'+esc(mapHref(x))+'" target="_blank" rel="noopener" data-stop="1">'+I.pin+'<span><small>'+(hatSg()?'Route zum Einsatzort':'Route')+'</small>'+esc(adrZeile(x))+'</span></a>':'')+'</div>';
  var i=h.indexOf('<div class="actions"><button class="btn" data-act="open-k"');return i>=0?h.slice(0,i)+m+h.slice(i):h};
function aSchemaCardHTML(a){var k=kundeOf(a);if(!k||k.anon)return '';var L=kdDateien(k);
  var L2=L.slice().sort(function(x,y){return ((x.adr||'')===(a.adr||'')?0:1)-((y.adr||'')===(a.adr||'')?0:1)});
  return '<div class="card kschema"><h2>Schemas des Kunden <span class="cnt">'+L.length+'</span></h2><input type="file" id="kdFileA" multiple hidden>'+
    (L2.length?L2.map(function(f){return '<button type="button" class="pakmini" data-act="kd-open" data-id="'+esc(f.id)+'"><span>'+esc(f.name||'Datei')+'<small class="hint"> · '+esc(adrKurz(k,f.adr)+' · '+kdGroesse(f.size))+'</small></span>'+I.chev+'</button>'}).join(''):'<p class="hint" style="margin:0 0 8px">Noch keine. Pläne und Schemas gelten für alle Aufträge des Kunden.</p>')+
    '<div class="actions"><button type="button" class="btn" data-act="kd-up">'+I.upload+'Schema hochladen</button><button type="button" class="btn ghost" data-act="open-k" data-id="'+esc(k.id)+'">Beim Kunden</button></div></div>'}
var docsHTMLV140=docsHTML;
docsHTML=function(a){var h=docsHTMLV140.apply(this,arguments);if(S.view==='auftrag'&&S.asec==='docs'&&a&&a.kind==='auftrag'){h+=aSchemaCardHTML(a);setTimeout(function(){var fi=document.getElementById('kdFileA');if(fi&&!fi.onchange)fi.onchange=function(){var fs=[].slice.call(this.files||[]);this.value='';kdHochladen(kundeOf(a),fs,a.adr||'',a)}},0)}return h};
