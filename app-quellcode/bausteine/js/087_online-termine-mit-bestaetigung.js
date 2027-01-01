/* ⟪Baustein termine226⟫ */
/* ===== 2.26.0: Online-Termine mit Bestätigung =====
   Die App rechnet aus Öffnungszeiten, Dauer und Kalender (Einsätze, Vorschläge, Kalendereinträge, Feiertage, gesperrte Tage)
   die freien Zeitfenster und veröffentlicht sie über die eigene sync.php (Aktion termine-setup). Besucher wählen im
   Kontaktformular ein Fenster; die Anfrage kommt wie bisher verschlüsselt in den Eingang. Der Server hält das Fenster,
   bis die App die Anfrage erledigt hat. Der Termin gilt erst, wenn die Firma ihn in der App bestätigt. */
var TM={am:0,sig:'',busy:false,fehler:'',letzt:null};
var TM_STD={aktiv:false,zeiten:{0:'',1:'08:00–12:00, 13:30–17:00',2:'08:00–12:00, 13:30–17:00',3:'08:00–12:00, 13:30–17:00',4:'08:00–12:00, 13:30–17:00',5:'08:00–12:00, 13:30–17:00',6:''},
  dauer:60,vorlauf:24,horizont:28,parallel:1,gesperrt:'',feiertage:true,hinweis:''};
var TM_TAGE=[[1,'Montag'],[2,'Dienstag'],[3,'Mittwoch'],[4,'Donnerstag'],[5,'Freitag'],[6,'Samstag'],[0,'Sonntag']];
function tmConf(){var s={};try{s=settings()}catch(e){}return s.termine||{}}
function tmC(){var c=tmConf(),o={};for(var k in TM_STD)o[k]=c[k]!=null?c[k]:TM_STD[k];o.zeiten={};for(var d=0;d<7;d++)o.zeiten[d]=c.zeiten&&c.zeiten[d]!=null?String(c.zeiten[d]):TM_STD.zeiten[d];o.am=c.am||0;return o}
function tmAn(){var c=tmConf();return !!(c.aktiv&&egConf().aktiv)}
function tmMin(s){var m=/^(\d{1,2})[:.h](\d{2})$/.exec(String(s||'').trim());if(!m)return null;var h=+m[1],mi=+m[2];if(h>24||mi>59||(h===24&&mi))return null;return h*60+mi}
function tmHM(m){return pad2(Math.floor(m/60))+':'+pad2(m%60)}
/* «08:00–12:00, 13:30–17:00»: Trennzeichen zwischen den Zeiten beliebig (–, -, bis, to …) */
function tmBereiche(txt){var L=[],bad=[];String(txt||'').split(/[,;\n]+/).forEach(function(p){p=p.trim();if(!p)return;
    var m=/^(\d{1,2}[:.h]\d{2})\s*[^\d\s]{1,6}\s*(\d{1,2}[:.h]\d{2})$/.exec(p),a=m?tmMin(m[1]):null,b=m?tmMin(m[2]):null;
    if(a!=null&&b!=null&&b>a)L.push([a,b]);else bad.push(p)});
  L.sort(function(x,y){return x[0]-y[0]});return {L:L,bad:bad}}
function tmIso(s){s=String(s||'').trim();var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);if(m)return s;m=/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/.exec(s);if(!m)return null;var y=+m[3];if(y<100)y+=2000;
  var d=new Date(y,+m[2]-1,+m[1]);if(d.getDate()!==+m[1]||d.getMonth()!==+m[2]-1)return null;return y+'-'+pad2(+m[2])+'-'+pad2(+m[1])}
/* «24.12.2026–02.01.2027, 15.04.2027»: einzelne Tage oder Zeiträume */
function tmSperren(txt){var L=[],bad=[];String(txt||'').split(/[,;\n]+/).forEach(function(p){p=p.trim();if(!p)return;
    var ds=p.match(/\d{4}-\d{2}-\d{2}|\d{1,2}\.\d{1,2}\.\d{2,4}/g)||[],a=ds[0]?tmIso(ds[0]):null,b=ds[1]?tmIso(ds[1]):a;
    if(a&&b&&ds.length<=2){L.push(a<=b?[a,b]:[b,a])}else bad.push(p)});return {L:L,bad:bad}}
function tmIsoTag(d){return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())}
/* Belegt: offene Einsätze mit Termin oder Vorschlag (Uhrzeit), Kalendereinträge mit Uhrzeit; ohne Uhrzeit sperrt nichts */
function tmBelegt(dauer){var map={},seen={};dauer=Math.max(5,+dauer||60);
  function add(d,m,was,id){if(m==null||!d)return;var k=id+'|'+d+'|'+m;if(seen[k])return;seen[k]=1;(map[d]=map[d]||[]).push({a:m,b:m+dauer,was:was})}
  recs('einsatz').forEach(function(e){if(e.status==='erledigt'||e.status==='verrechnet')return;var a=null;try{a=auftragOf(e)}catch(x){}if(!a||a.deleted)return;
    var k=null;try{k=kundeOf(a)}catch(x){}var was=(k?kShort(k):'')+(a.nr?' · '+a.nr:'');
    [e.termin,e.vorschlag].forEach(function(t){if(t&&t.datum&&t.zeit)add(t.datum,tmMin(t.zeit),was,e.id)})});
  recs('kaleintrag').forEach(function(k){if(k.erledigt||!k.datum||!k.zeit)return;try{if(kalZiel(k))return}catch(x){}add(k.datum,tmMin(k.zeit),zeile1(k.text||'',50),k.id)});
  return map}
function tmFeiertage(c){if(c.feiertage===false)return {};try{if(feiertageRec())return feiertagMap()}catch(e){}return {}}
/* Freie Zeitfenster: [Schlüssel «JJJJ-MM-TTTHH:MM» (Ortszeit), Zeitstempel (s), freie Plätze] */
function tmSlots(c,jetzt){c=c||tmC();jetzt=jetzt||Date.now();var dauer=Math.max(5,+c.dauer||60),par=Math.max(1,Math.min(20,Math.round(+c.parallel||1))),
    hor=Math.max(1,Math.min(120,Math.round(+c.horizont||28))),vor=Math.max(0,+c.vorlauf||0)*3600000,bel=tmBelegt(dauer),sp=tmSperren(c.gesperrt).L,ft=tmFeiertage(c),out=[],d0=new Date();d0.setHours(12,0,0,0);
  for(var i=0;i<=hor&&out.length<1500;i++){var d=new Date(d0.getTime());d.setDate(d0.getDate()+i);var iso=tmIsoTag(d);
    if(ft[iso]||sp.some(function(r){return iso>=r[0]&&iso<=r[1]}))continue;
    tmBereiche(c.zeiten[d.getDay()]).L.forEach(function(r){for(var m=r[0];m+dauer<=r[1];m+=dauer){
      var ts=new Date(d.getFullYear(),d.getMonth(),d.getDate(),Math.floor(m/60),m%60).getTime();if(ts<jetzt+vor)continue;
      var n=(bel[iso]||[]).filter(function(x){return x.a<m+dauer&&x.b>m}).length;if(par-n>0)out.push([iso+'T'+tmHM(m),Math.round(ts/1000),par-n])}})}
  return out.slice(0,1500)}
/* Anfragen mit Termin, die erledigt sind (bestätigt, abgelehnt, übernommen, gelöscht): Server gibt das Fenster frei */
function tmLosLokal(){try{var a=JSON.parse(lsGet('davidsapp.tmLos')||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
function tmFertig(){var grenze=Date.now()-2*86400000,out=[];
  recs('eingang').forEach(function(r){var f=egF(r);if(!f.slot||!r.sid||r.status==='neu')return;var ts=new Date(f.slot+':00').getTime();if(ts&&ts<grenze)return;out.push(r.sid)});
  tmLosLokal().forEach(function(x){if(x&&x.sid&&x.bis>Date.now()&&out.indexOf(x.sid)<0)out.push(x.sid)});return out.slice(0,4000)}
if(typeof delRec==='function'){var delRecV226=delRec;delRec=function(r){try{if(r&&r.kind==='eingang'&&r.sid&&egF(r).slot){var L=tmLosLokal().filter(function(x){return x&&x.bis>Date.now()});
    L.push({sid:r.sid,bis:Date.now()+120*86400000});lsSet('davidsapp.tmLos',JSON.stringify(L.slice(-300)))}}catch(e){}return delRecV226.apply(this,arguments)}}
async function tmVeroeffentlichen(force){if(TM.busy&&!force)return false;if(!srvBereit())return false;var c=tmC(),roh=tmConf();
  if(!force&&!roh.aktiv&&!roh.am)return true;   /* nie eingerichtet: nichts senden */
  var body={aktiv:!!(roh.aktiv&&egConf().aktiv),dauer:Math.max(5,+c.dauer||60),vorlauf:Math.max(0,+c.vorlauf||0),hinweis:String(c.hinweis||'').slice(0,400),slots:[],fertig:tmFertig()};
  if(body.aktiv)body.slots=tmSlots(c);var sig=JSON.stringify(body);
  if(!force&&sig===TM.sig&&Date.now()-TM.am<6*3600000)return true;
  TM.busy=true;try{var j=await egRuf('a=termine-setup',{body:body,timeout:30000});TM.sig=sig;TM.am=Date.now();TM.fehler='';TM.letzt=j;return true}
  catch(e){TM.fehler=egFehlerText(e);if(force)throw e;return false}finally{TM.busy=false}}
function tmAuto(){try{if(!Auth.unlocked||!Auth.user||!srvBereit()||!pMail()||!egConf().aktiv)return;var c=tmConf();if(!c.aktiv&&!c.am)return;tmVeroeffentlichen(false).catch(function(){})}catch(e){}}
if(typeof egAbholen==='function'){var egAbholenV226=egAbholen;egAbholen=async function(){var r=await egAbholenV226.apply(this,arguments);tmAuto();return r}}

/* ---------- Anzeige von Terminen ---------- */
function tmWt(iso,lg){var p=String(iso||'').split('-'),d=new Date(+p[0],+p[1]-1,+p[2]);var W=(typeof KM_WT!=='undefined'&&(KM_WT[lg]||KM_WT.de))||null;return W?W[d.getDay()]:''}
function tmText(k,lg){if(!k)return '';var iso=k.slice(0,10),wt=tmWt(iso,lg||'de');if(lg==='ja'||lg==='zh')return fmtDate(iso)+(wt?'（'+wt+'）':'')+k.slice(11);return (wt?wt+', ':'')+fmtDate(iso)+', '+k.slice(11)}
/* Was am Tag schon eingetragen ist (für die Entscheidung beim Bestätigen) */
function tmTagListe(iso,m,dauer){var b=tmBelegt(dauer)[iso]||[];return b.slice().sort(function(x,y){return x.a-y.a}).map(function(x){return {zeit:tmHM(x.a),was:x.was,ueber:m!=null&&x.a<m+dauer&&x.b>m}})}

/* ---------- Webseite, Shop und E-Mail: Zeile «Online-Termine» ---------- */
if(typeof egVerbindenHTML==='function'){var egVerbindenHTMLV226=egVerbindenHTML;egVerbindenHTML=function(){var h=egVerbindenHTMLV226.apply(this,arguments);try{
  var i=h.indexOf('data-act="eg-form"');if(i<0)return h;var j=h.indexOf('</div></div>',i);if(j<0)return h;j+=12;
  var e=egConf(),c=tmConf(),srv=srvBereit(),vb=EG.vb,alt=vb&&(vb.sync||0)<6,an=!!(c.aktiv&&e.aktiv),st=function(on,t,w){return '<span class="egst'+(on?' on':(w?' warn':''))+'">'+esc(t)+'</span>'};
  var n=0;if(an){try{n=tmSlots().length}catch(x){}}
  var z='<div class="egline"><div><b>'+(I.cal||I.web)+'<span>Online-Termine</span> '+(alt&&c.aktiv?st(false,'neue sync.php nötig',true):(an?st(true,'eingeschaltet'):st(false,'aus')))+'</b>'+
    '<small>Besucher wählen im Kontaktformular einen freien Termin. Er gilt erst, wenn ihr ihn in der App bestätigt.</small>'+
    (an?'<small><span>Freie Termine</span>: <span class="notr">'+n+'</span>'+(TM.fehler?' · <span style="color:var(--warn)">'+esc(TM.fehler)+'</span>':'')+'</small>':'')+
    (!e.aktiv?'<small>Zuerst das Kontaktformular einschalten.</small>':'')+'</div>'+
    '<div class="actions"><button type="button" class="btn'+(an?'':' primary')+'" data-act="tm-dlg"'+(srv&&e.aktiv&&!(vb===null&&EG.vbFehler&&/sync\.php/.test(EG.vbFehler))?'':' disabled')+'>'+(c.aktiv?'Ändern':'Einrichten')+'</button></div></div>';
  return h.slice(0,j)+z+h.slice(j)}catch(x){return h}}}

/* ---------- Einstellungen ---------- */
function tmDialog(){if(!isAdmin()){toast('Online-Termine richtet der Admin ein.');return}var c=tmC(),vb=EG.vb,alt=vb&&(vb.sync||0)<6,ft=false;try{ft=!!feiertageRec()}catch(e){}
  var dOpt=[15,20,30,45,60,90,120,180,240].map(function(m){return '<option value="'+m+'"'+(+c.dauer===m?' selected':'')+'>'+m+' Min.</option>'}).join('');
  openDialog('<h2>Online-Termine</h2><p class="hint" style="margin:0 0 6px">Besucher der Webseite wählen im Kontaktformular einen freien Termin. Die Anfrage kommt in den Eingang; der Termin gilt erst, wenn ihr ihn bestätigt.'+
      qh('Die App rechnet die freien Zeiten aus Öffnungszeiten, Dauer und Kalender (Einsätze, Vorschläge und Kalendereinträge mit Uhrzeit) und schickt sie an die eigene sync.php. Namen und Aufträge bleiben in der App. Eine Anfrage hält ihren Termin, bis ihr sie erledigt habt.')+'</p>'+
    (alt?'<div class="note warn">Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.</div>':'')+
    (!egConf().aktiv?'<div class="note warn">Zuerst das Kontaktformular einschalten.</div>':'')+
    '<label class="egchk"><input type="checkbox" id="tmAktiv"'+(c.aktiv?' checked':'')+'>Online-Termine im Kontaktformular anbieten</label>'+
    '<div class="fld" style="margin-top:10px"><span class="lab">Öffnungszeiten für Termine</span><span class="fhint">Je Tag eine oder mehrere Zeiten, z. B. 08:00–12:00, 13:30–17:00. Leer: an diesem Tag keine Termine.</span>'+
      '<div class="tmtage">'+TM_TAGE.map(function(t){return '<label class="tmtag"><span>'+esc(t[1])+'</span><input id="tmZ'+t[0]+'" value="'+esc(c.zeiten[t[0]]||'')+'" placeholder="geschlossen" inputmode="numeric"></label>'}).join('')+'</div></div>'+
    '<div class="grid"><label class="fld"><span class="lab">Dauer eines Termins</span><select id="tmDauer">'+dOpt+'</select></label>'+
      '<label class="fld"><span class="lab">Gleichzeitig möglich</span><input id="tmPar" type="number" min="1" max="20" step="1" value="'+esc(String(c.parallel))+'"><span class="fhint">Wie viele Termine zur selben Zeit (z. B. Anzahl Leute im Einsatz).</span></label>'+
      '<label class="fld"><span class="lab">Frühestens (Stunden im Voraus)</span><input id="tmVor" type="number" min="0" max="2160" step="1" value="'+esc(String(c.vorlauf))+'"></label>'+
      '<label class="fld"><span class="lab">Buchbar für die nächsten (Tage)</span><input id="tmHor" type="number" min="1" max="120" step="1" value="'+esc(String(c.horizont))+'"></label></div>'+
    '<label class="egchk"><input type="checkbox" id="tmFt"'+(c.feiertage!==false?' checked':'')+'>Feiertage sperren</label>'+(ft?'':'<p class="hint" style="margin:2px 0 0">Feiertage trägt der Admin unter Zeiterfassung ein.</p>')+
    '<label class="fld" style="margin-top:10px"><span class="lab">Gesperrte Tage (z. B. Ferien)</span><textarea id="tmSp" rows="2" placeholder="24.12.2026–02.01.2027, 15.04.2027">'+esc(c.gesperrt||'')+'</textarea><span class="fhint">Einzelne Tage oder Zeiträume, mit Komma getrennt.</span></label>'+
    '<label class="fld"><span class="lab">Hinweis für Besucher (freiwillig)</span><input id="tmHw" maxlength="400" value="'+esc(c.hinweis||'')+'" placeholder="z. B. Termine bei Ihnen zu Hause im Raum Zürich."></label>'+
    '<div class="fld"><span class="lab">Vorschau: nächste freie Termine</span><div id="tmVs" class="hint" style="margin:4px 0 0"></div></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="tm-ok">Speichern</button></div>',{wide:true});
  tmVorschau()}
function tmAusDialog(){var g=function(id){var x=document.getElementById(id);return x?String(x.value||'').trim():''},ch=function(id){var x=document.getElementById(id);return !!(x&&x.checked)};
  var z={},bad=[];TM_TAGE.forEach(function(t){var v=g('tmZ'+t[0]),p=tmBereiche(v);z[t[0]]=p.L.map(function(r){return tmHM(r[0])+'–'+tmHM(r[1])}).join(', ');p.bad.forEach(function(b){bad.push(b)})});
  var sp=tmSperren(g('tmSp'));sp.bad.forEach(function(b){bad.push(b)});
  var num=function(v,min,max,std){v=parseInt(v,10);return isFinite(v)?Math.max(min,Math.min(max,v)):std};
  return {c:{aktiv:ch('tmAktiv'),zeiten:z,dauer:num(g('tmDauer'),5,600,60),parallel:num(g('tmPar'),1,20,1),vorlauf:num(g('tmVor'),0,2160,24),horizont:num(g('tmHor'),1,120,28),
    feiertage:ch('tmFt'),gesperrt:sp.L.map(function(r){return r[0]===r[1]?fmtDate(r[0]):fmtDate(r[0])+'–'+fmtDate(r[1])}).join(', '),hinweis:g('tmHw').slice(0,400)},bad:bad}}
function tmVorschau(){var el=document.getElementById('tmVs');if(!el)return;var x=tmAusDialog(),L=[];try{L=tmSlots(x.c)}catch(e){}
  if(x.bad.length){el.innerHTML='<span style="color:var(--warn)"><span>Nicht verstanden:</span> <span class="notr">'+esc(x.bad.slice(0,4).join(' / '))+'</span></span>';return}
  if(!L.length){el.innerHTML='<span>Keine freien Termine in dieser Zeit.</span>';return}
  el.innerHTML='<span class="notr">'+esc(L.slice(0,6).map(function(s){return fmtDate(s[0].slice(0,10))+' '+s[0].slice(11)}).join(' · '))+'</span>'+(L.length>6?' … <span>insgesamt</span> <span class="notr">'+L.length+'</span>':'')}
async function tmSpeichern(){var x=tmAusDialog(),b=document.querySelector('[data-act="tm-ok"]');
  if(x.bad.length){toast('Nicht verstanden: '+x.bad.slice(0,3).join(' / '));return}
  if(x.c.aktiv&&!Object.keys(x.c.zeiten).some(function(d){return x.c.zeiten[d]})){toast('Bitte mindestens für einen Tag Zeiten eintragen.');return}
  if(b)b.disabled=true;x.c.am=Date.now();
  if(egSetzen(function(st){st.termine=x.c})===false){if(b)b.disabled=false;return}
  try{audit(x.c.aktiv?'Online-Termine eingeschaltet':'Online-Termine ausgeschaltet')}catch(e){}
  closeDialog();
  try{await tmVeroeffentlichen(true);var n=TM.letzt&&TM.letzt.frei;toast(x.c.aktiv?(n?'Gespeichert. Freie Termine auf der Webseite: '+n:'Gespeichert. Zurzeit sind keine Termine frei.'):'Online-Termine ausgeschaltet.')}
  catch(e){toast('Noch nicht auf dem Server: '+egFehlerText(e))}
  try{egStatusLaden(true).then(function(){render()})}catch(e){render()}}
(function(){var st=document.createElement('style');st.textContent=
  '.tmtage{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:6px 16px;margin-top:6px}.tmtag{display:flex;align-items:center;gap:8px}.tmtag span{flex:0 0 96px;font-size:14px;color:var(--ink-2)}.tmtag input{flex:1;min-width:0}'+
  '.tmtagliste{margin:6px 0 0;padding:0;list-style:none;font-size:13.5px}.tmtagliste li{padding:3px 0;border-bottom:1px dashed var(--line)}.tmtagliste li:last-child{border-bottom:0}.tmtagliste .ueber{color:var(--warn);font-weight:600}'+
  '.tmbox{margin:8px 0 0;padding:10px 12px;border-radius:12px;background:var(--surface-2)}';document.head.appendChild(st)})();
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.id||!/^tm(Z\d|Dauer|Par|Vor|Hor|Sp|Ft)$/.test(t.id))return;clearTimeout(TM.vt);TM.vt=setTimeout(tmVorschau,250)});
document.addEventListener('change',function(ev){var t=ev.target;if(t&&(t.id==='tmDauer'||t.id==='tmFt'))tmVorschau()});

/* ---------- Eingang: Terminanfragen ---------- */
if(typeof egUnter==='function'){var egUnterV226=egUnter;egUnter=function(r){var f=egF(r);
  if(r.art==='formular'&&f.slot)return fmtStamp(r.am||r.createdAt)+' · Kontaktformular · Terminanfrage '+fmtDate(f.slot.slice(0,10))+', '+f.slot.slice(11)+(f.anliegen?' · '+zeile1(f.anliegen,70):'');
  return egUnterV226.apply(this,arguments)}}
/* Zeile in der Liste: Anliegen nie übersetzen (Text des Besuchers) */
if(typeof egRowHTML==='function'){var egRowHTMLV226=egRowHTML;egRowHTML=function(r){var f=egF(r);if(r.art!=='formular'||!f.slot)return egRowHTMLV226.apply(this,arguments);
  return '<button type="button" class="egrow'+(r.status==='neu'?' neu':'')+'" data-act="eg-zeige" data-id="'+esc(r.id)+'"><span class="egic">'+(I.cal||I.web)+'</span><span class="egtx"><b class="notr">'+esc(egTitel(r))+'</b><small><span>'+
    esc(fmtStamp(r.am||r.createdAt)+' · Kontaktformular · Terminanfrage '+fmtDate(f.slot.slice(0,10))+', '+f.slot.slice(11))+'</span>'+(f.anliegen?' · <span class="notr">'+esc(zeile1(f.anliegen,70))+'</span>':'')+'</small></span></button>'}}
if(typeof egDetailHTML==='function'){var egDetailHTMLV226=egDetailHTML;egDetailHTML=function(r){var h=egDetailHTMLV226.apply(this,arguments),f=egF(r);if(r.art!=='formular'||!f.slot)return h;
  try{h=h.replace('<dt>Wunschtermin</dt>','<dt>Termin angefragt</dt>');var iso=f.slot.slice(0,10),m=tmMin(f.slot.slice(11)),du=+f.dauer||tmC().dauer,L=tmTagListe(iso,m,du),ue=L.filter(function(x){return x.ueber}).length;
    var box='<div class="tmbox"><b><span>Termin angefragt</span>: <span class="notr">'+esc(tmText(f.slot,kmUiLg()))+'</span> · <span>'+du+' Min.</span></b>'+
      (r.status==='neu'?(ue?'<p style="margin:6px 0 0;color:var(--warn)">Zu dieser Zeit ist schon etwas eingetragen.</p>':'<p class="hint" style="margin:6px 0 0">Zu dieser Zeit ist im Kalender nichts eingetragen.</p>'):'')+
      (L.length?'<p class="hint" style="margin:6px 0 0">An diesem Tag:</p><ul class="tmtagliste">'+L.map(function(x){return '<li'+(x.ueber?' class="ueber"':'')+'><span class="notr">'+esc(x.zeit)+' '+esc(x.was||'')+'</span></li>'}).join('')+'</ul>':'')+
      (r.terminBestaetigt?'<p style="margin:6px 0 0;color:var(--ok)"><span>Bestätigt</span> <span class="notr">'+esc(fmtStamp(r.terminBestaetigt))+'</span></p>':'')+
      (r.terminVorschlag?'<p class="hint" style="margin:6px 0 0"><span>Andere Termine vorgeschlagen</span> <span class="notr">'+esc(fmtStamp(r.terminVorschlag))+'</span></p>':'')+'</div>';
    var i=h.indexOf('<p class="hint" style="margin:6px 0 0">');h=i>=0?h.slice(0,i)+box+h.slice(i):h+box}catch(e){}
  return h}}
if(typeof egZeigen==='function'){var egZeigenV226=egZeigen;egZeigen=function(id){var out=egZeigenV226.apply(this,arguments);try{var r=rec(id),f=r?egF(r):{};
  if(r&&r.art==='formular'&&f.slot&&r.status==='neu'){var foot=document.querySelector('#scrim .foot');if(foot){
    var pa=foot.querySelector('[data-act="eg-auftrag"]');if(pa)pa.classList.remove('primary');
    var b1=document.createElement('button');b1.className='btn';b1.dataset.act='tm-vorschlag';b1.dataset.id=r.id;b1.innerHTML=(I.mail||'')+'<span>Anderen Termin vorschlagen</span>';
    var b2=document.createElement('button');b2.className='btn primary';b2.dataset.act='tm-bestaetigen';b2.dataset.id=r.id;b2.innerHTML=(I.check||'')+'<span>Termin bestätigen</span>';
    foot.appendChild(b1);foot.appendChild(b2)}}}catch(e){}return out}}
function tmAnfrageLg(r,k){var d=r.d||{},lg='de';try{var fl=String(d.sprache||'').slice(0,2);lg=k?kmLg(k,r.auftragId?rec(r.auftragId):null):(fl&&KM_WT[fl]?fl:kmUiLg())}catch(e){}return lg}
async function tmBestaetigen(r,trotz){var f=egF(r),iso=f.slot.slice(0,10),zeit=f.slot.slice(11),m=tmMin(zeit),du=+f.dauer||tmC().dauer,c=tmC();
  var ue=tmTagListe(iso,m,du).filter(function(x){return x.ueber});
  if(!trotz&&ue.length>=Math.max(1,+c.parallel||1)){confirmDialog('Trotzdem bestätigen?','<span>Zu dieser Zeit ist schon etwas eingetragen:</span> <span class="notr">'+esc(ue.map(function(x){return x.zeit+' '+x.was}).join(' · '))+'</span>','Bestätigen',function(){tmBestaetigen(r,true)});return}
  var k=await egKunde(r);if(!k)return;var d=r.d||{},fl=String(d.sprache||'').slice(0,2);
  var txt=[f.anliegen,'Online-Termin: '+fmtDate(iso)+', '+zeit+' ('+du+' Min.)',f.firma&&!k.firma?'Firma: '+f.firma:'',egKontaktZeile(r,k)].filter(Boolean).join('\n');
  var a=newRec('auftrag',{id:egFolgeId('a',r),nr:'',kundeId:k.id,art:'reparatur',status:'offen',docs:[],anfrage:{text:txt,at:r.am||Date.now(),von:userName(),quelle:'Webseite'}});
  if(fl&&fl!=='de'&&KM_WT[fl]&&!k.sprache)a.lang=fl;
  var e=mitKennung(egFolgeId('s',r),function(){return neuerEinsatz(a,sgFormPref(),{datum:iso,zeit:zeit},'geplant')});
  try{logEvent(a,'Online-Termin von der Webseite bestätigt: '+fmtDate(iso)+', '+zeit)}catch(x){}
  try{terminEreignis(e,'selbst festgelegt',iso,zeit,'')}catch(x){}
  touch(a,{meta:true});touch(e,{keepStatus:true});
  r.terminBestaetigt=Date.now();egErledigt(r,{kundeId:k.id,auftragId:a.id,einsatzId:e.id});
  try{audit('Online-Termin bestätigt: '+fmtDate(iso)+', '+zeit+' · '+kShort(k))}catch(x){}
  closeDialog();setTimeout(tmAuto,400);
  var mail=f.email||mxAnA(k,'service')||'';
  if(mail&&pMail()){var lg=kmLg(k,a),tt=kmTplText('termin',lg),ctx={kundeId:k.id,auftragId:a.id,einsatzId:e.id};
    kmCompose({kundeId:k.id,auftragId:a.id,einsatzId:e.id,to:mail,subject:kmFuellen(tt[0],ctx,lg),body:kmMitSig(kmFuellen(tt[1],ctx,lg)),tpl:'termin'});toast('Termin eingetragen. Jetzt die Bestätigung senden.')}
  else{go('auftrag',{id:a.id});toast('Termin eingetragen. Ohne E-Mail: bitte anrufen und bestätigen.')}}
/* Vorschläge nur, was auch der Server noch frei hat (dort halten Anfragen, die andere Geräte schon abgeholt haben) */
async function tmServerFrei(){try{var j=await egRuf('a=formular',{timeout:15000});return j&&j.termine&&Array.isArray(j.termine.slots)?j.termine.slots:null}catch(e){return null}}
async function tmVorschlagen(r){var f=egF(r),m=egKundeFinden(r),k=m?m.k:null,lg=tmAnfrageLg(r,k),d=r.d||{};
  var L=[],sf=await tmServerFrei();try{L=tmSlots().filter(function(s){return s[0]!==f.slot&&(!sf||sf.indexOf(s[0])>=0)}).slice(0,3)}catch(e){}
  var wunsch=tmText(f.slot,lg),vs=L.length?L.map(function(s){return '– '+tmText(s[0],lg)}).join('\n'):'– …';
  var tt=kmTplText('terminvorschlag',lg),name=f.name||'',ctx={kundeId:k?k.id:null,auftragId:r.auftragId||null};
  var fill=function(t){t=String(t||'').replace(/\{wunschtermin\}/g,wunsch).replace(/\{vorschlaege\}/g,vs);if(!k)t=t.replace(/\{anrede\}/g,(kmSp(lg).hallo+' '+name.trim()).trim());return kmFuellen(t,ctx,lg)};
  r.terminVorschlag=Date.now();egErledigt(r);closeDialog();setTimeout(tmAuto,400);
  if(f.email&&pMail())kmCompose({kundeId:k?k.id:null,to:f.email,subject:fill(tt[0]),body:kmMitSig(fill(tt[1])),tpl:'terminvorschlag'});
  else toast('Ohne E-Mail: bitte anrufen und einen anderen Termin vorschlagen.')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="tm-"]');if(!b||b.disabled||!Auth.unlocked)return;var a=b.dataset.act;
  if(['tm-dlg','tm-ok','tm-bestaetigen','tm-vorschlag'].indexOf(a)<0)return;ev.preventDefault();ev.stopPropagation();
  if(a==='tm-dlg'){tmDialog();return}if(a==='tm-ok'){tmSpeichern();return}
  var r=b.dataset.id?rec(b.dataset.id):null;if(!r||r.kind!=='eingang')return;if(!pMail()){lehrlingStop('Der Eingang');return}
  if(a==='tm-bestaetigen'){b.disabled=true;tmBestaetigen(r).catch(function(e){console.error(e);toast('Das hat nicht geklappt.')}).then(function(){b.disabled=false});return}
  if(a==='tm-vorschlag'){b.disabled=true;tmVorschlagen(r).catch(function(e){console.error(e);toast('Das hat nicht geklappt.')}).then(function(){b.disabled=false});return}},true);

/* ---------- E-Mail-Vorlage: anderen Termin vorschlagen (übrige Sprachen in TM_TPL_X) ---------- */
if(typeof kmFeld==='function'){var kmFeldV226=kmFeld;kmFeld=function(){var f=kmFeldV226.apply(this,arguments)||{};if(f.wunschtermin==null)f.wunschtermin='…';if(f.vorschlaege==null)f.vorschlaege='– …';return f}}
KM_TPL.terminvorschlag={n:'Anderen Termin vorschlagen',t:1,
  de:['Ihre Terminanfrage für {wunschtermin}','{anrede},\n\nvielen Dank für Ihre Terminanfrage. Leider können wir den Termin am {wunschtermin} nicht anbieten. Diese Termine sind noch frei:\n\n{vorschlaege}\n\nBitte geben Sie uns kurz Bescheid, welcher Termin Ihnen passt. Sie können auch auf unserer Webseite einen anderen Termin wählen.\n\nFreundliche Grüsse'],
  en:['Your appointment request for {wunschtermin}','{anrede},\n\nthank you for your appointment request. Unfortunately we cannot offer the appointment on {wunschtermin}. These appointments are still free:\n\n{vorschlaege}\n\nPlease let us know which one suits you. You can also choose another appointment on our website.\n\nKind regards']};
var TM_TPL_X={"it": ["La Sua richiesta di appuntamento per {wunschtermin}", "{anrede},\n\nLa ringraziamo per la Sua richiesta di appuntamento. Purtroppo non possiamo offrirLe l’appuntamento di {wunschtermin}. Questi appuntamenti sono ancora liberi:\n\n{vorschlaege}\n\nLa preghiamo di farci sapere quale appuntamento Le va bene. Può anche scegliere un altro appuntamento sul nostro sito web.\n\nCordiali saluti"], "fr": ["Votre demande de rendez-vous pour le {wunschtermin}", "{anrede},\n\nNous vous remercions de votre demande de rendez-vous. Malheureusement, nous ne pouvons pas vous proposer le rendez-vous du {wunschtermin}. Ces rendez-vous sont encore libres :\n\n{vorschlaege}\n\nMerci de nous indiquer celui qui vous convient. Vous pouvez aussi choisir un autre rendez-vous sur notre site web.\n\nMeilleures salutations"], "ru": ["Ваша заявка на запись: {wunschtermin}", "{anrede}!\n\nСпасибо за вашу заявку на запись. К сожалению, мы не можем предложить время {wunschtermin}. Свободны ещё такие варианты:\n\n{vorschlaege}\n\nПожалуйста, сообщите нам, какое время вам подходит. Вы также можете выбрать другое время на нашем сайте.\n\nС уважением"], "fi": ["Ajanvarauspyyntönne: {wunschtermin}", "{anrede},\n\nKiitos ajanvarauspyynnöstänne. Valitettavasti emme voi tarjota aikaa {wunschtermin}. Nämä ajat ovat vielä vapaina:\n\n{vorschlaege}\n\nIlmoittakaa meille, mikä aika sopii Teille. Voitte myös valita toisen ajan verkkosivuillamme.\n\nYstävällisin terveisin"], "hr": ["Vaš zahtjev za termin: {wunschtermin}", "{anrede},\n\nhvala Vam na zahtjevu za termin. Nažalost, ne možemo Vam ponuditi termin {wunschtermin}. Ovi su termini još slobodni:\n\n{vorschlaege}\n\nMolimo javite nam koji Vam termin odgovara. Drugi termin možete odabrati i na našoj web-stranici.\n\nSrdačan pozdrav"], "tr": ["{wunschtermin} için randevu talebiniz", "{anrede},\n\nRandevu talebiniz için teşekkür ederiz. Maalesef {wunschtermin} randevusunu size sunamıyoruz. Şu randevular hâlâ boş:\n\n{vorschlaege}\n\nHangi randevunun size uyduğunu lütfen bize kısaca bildirin. Web sitemizden başka bir randevu da seçebilirsiniz.\n\nSaygılarımızla"], "es": ["Su solicitud de cita para el {wunschtermin}", "{anrede}:\n\nGracias por su solicitud de cita. Lamentablemente no podemos ofrecerle la cita del {wunschtermin}. Estas citas todavía están libres:\n\n{vorschlaege}\n\nLe rogamos que nos diga cuál le viene bien. También puede elegir otra cita en nuestra página web.\n\nUn cordial saludo"], "nl": ["Uw afspraakverzoek voor {wunschtermin}", "{anrede},\n\nHartelijk dank voor uw afspraakverzoek. Helaas kunnen wij de afspraak op {wunschtermin} niet aanbieden. Deze afspraken zijn nog vrij:\n\n{vorschlaege}\n\nWilt u ons laten weten welke afspraak u schikt? U kunt ook op onze website een andere afspraak kiezen.\n\nMet vriendelijke groet"], "ha": ["Buƙatarku ta alƙawari: {wunschtermin}", "{anrede},\n\nMuna godiya da buƙatarku ta alƙawari. Abin takaici, ba za mu iya ba ku alƙawarin {wunschtermin} ba. Waɗannan lokutan har yanzu a buɗe suke:\n\n{vorschlaege}\n\nDon Allah ku sanar da mu wanne ne ya dace da ku. Kuna iya kuma zaɓar wani alƙawari a shafinmu na yanar gizo.\n\nDa gaisuwa"], "yo": ["Ibeere ipade yin: {wunschtermin}", "{anrede},\n\nA dupẹ fun ibeere ipade yin. O ṣeni laanu pe a ko le fun yin ni ipade {wunschtermin}. Awọn akoko wọnyi ṣi wa ni ofo:\n\n{vorschlaege}\n\nẸ jọwọ ẹ jẹ ki a mọ eyi ti o ba yin mu. Ẹ tun le yan ipade miiran lori oju opo wẹẹbu wa.\n\nPẹlu ọwọ"], "ig": ["Arịrịọ nzukọ unu: {wunschtermin}", "{anrede},\n\nDaalụ maka arịrịọ nzukọ unu. O wutere anyị na anyị enweghị ike inye unu nzukọ {wunschtermin}. Oge ndị a ka tọgbọ chakoo:\n\n{vorschlaege}\n\nBiko mee ka anyị mara nke dabara unu. Unu nwekwara ike ịhọrọ nzukọ ọzọ na weebụsaịtị anyị.\n\nNa nsọpụrụ"], "ar": ["طلب موعدكم: {wunschtermin}", "{anrede}،\n\nنشكركم على طلب الموعد. للأسف لا يمكننا أن نقدّم لكم الموعد {wunschtermin}. هذه المواعيد لا تزال متاحة:\n\n{vorschlaege}\n\nيُرجى إعلامنا بالموعد الذي يناسبكم. يمكنكم أيضًا اختيار موعد آخر على موقعنا الإلكتروني.\n\nمع خالص التحية"], "hi": ["आपका अपॉइंटमेंट अनुरोध: {wunschtermin}", "{anrede},\n\nआपके अपॉइंटमेंट अनुरोध के लिए धन्यवाद। खेद है कि हम {wunschtermin} का अपॉइंटमेंट नहीं दे सकते। ये समय अभी खाली हैं:\n\n{vorschlaege}\n\nकृपया हमें बताएँ कि कौन-सा समय आपके लिए उपयुक्त है। आप हमारी वेबसाइट पर कोई दूसरा अपॉइंटमेंट भी चुन सकते हैं।\n\nसादर"], "pl": ["Państwa prośba o termin: {wunschtermin}", "{anrede},\n\ndziękujemy za prośbę o termin. Niestety nie możemy zaproponować terminu {wunschtermin}. Te terminy są jeszcze wolne:\n\n{vorschlaege}\n\nProsimy o krótką informację, który termin Państwu odpowiada. Inny termin można też wybrać na naszej stronie internetowej.\n\nZ poważaniem"], "tl": ["Ang inyong kahilingan para sa appointment: {wunschtermin}", "{anrede},\n\nSalamat sa inyong kahilingan para sa appointment. Ikinalulungkot naming hindi namin maibibigay ang appointment sa {wunschtermin}. Bakante pa ang mga oras na ito:\n\n{vorschlaege}\n\nMangyaring ipaalam sa amin kung alin ang angkop sa inyo. Maaari rin kayong pumili ng ibang appointment sa aming website.\n\nLubos na gumagalang"], "zh": ["您的預約申請：{wunschtermin}", "{anrede}：\n\n感謝您的預約申請。很抱歉，我們無法提供 {wunschtermin} 的預約。以下時間仍可預約：\n\n{vorschlaege}\n\n請告知我們哪個時間方便。您也可以在我們的網站上選擇其他時間。\n\n敬祝 商祺"], "fa": ["درخواست قرار شما: {wunschtermin}", "{anrede}،\n\nاز درخواست قرار شما سپاسگزاریم. متأسفانه نمی‌توانیم قرار {wunschtermin} را ارائه دهیم. این زمان‌ها هنوز آزاد هستند:\n\n{vorschlaege}\n\nلطفاً به ما اطلاع دهید کدام زمان برایتان مناسب است. همچنین می‌توانید زمان دیگری را در وب‌سایت ما انتخاب کنید.\n\nبا احترام"], "sv": ["Din bokningsförfrågan: {wunschtermin}", "{anrede},\n\nTack för din bokningsförfrågan. Tyvärr kan vi inte erbjuda tiden {wunschtermin}. Dessa tider är fortfarande lediga:\n\n{vorschlaege}\n\nMeddela oss gärna vilken tid som passar dig. Du kan också välja en annan tid på vår webbplats.\n\nVänliga hälsningar"], "nb": ["Din forespørsel om avtale: {wunschtermin}", "{anrede},\n\nTakk for forespørselen om avtale. Dessverre kan vi ikke tilby tidspunktet {wunschtermin}. Disse tidspunktene er fortsatt ledige:\n\n{vorschlaege}\n\nGi oss gjerne beskjed om hvilket tidspunkt som passer deg. Du kan også velge et annet tidspunkt på nettsiden vår.\n\nVennlig hilsen"], "is": ["Beiðni þín um tíma: {wunschtermin}", "{anrede},\n\nTakk fyrir beiðnina um tíma. Því miður getum við ekki boðið tímann {wunschtermin}. Þessir tímar eru enn lausir:\n\n{vorschlaege}\n\nVinsamlegast láttu okkur vita hvaða tími hentar þér. Þú getur líka valið annan tíma á vefsíðunni okkar.\n\nBestu kveðjur"], "cs": ["Vaše žádost o termín: {wunschtermin}", "{anrede},\n\nděkujeme za Vaši žádost o termín. Bohužel Vám nemůžeme nabídnout termín {wunschtermin}. Tyto termíny jsou ještě volné:\n\n{vorschlaege}\n\nDejte nám prosím vědět, který termín Vám vyhovuje. Jiný termín si můžete vybrat také na našich webových stránkách.\n\nS pozdravem"], "sk": ["Vaša žiadosť o termín: {wunschtermin}", "{anrede},\n\nďakujeme za Vašu žiadosť o termín. Žiaľ, termín {wunschtermin} Vám nemôžeme ponúknuť. Tieto termíny sú ešte voľné:\n\n{vorschlaege}\n\nDajte nám, prosím, vedieť, ktorý termín Vám vyhovuje. Iný termín si môžete vybrať aj na našej webovej stránke.\n\nS pozdravom"], "sl": ["Vaša prošnja za termin: {wunschtermin}", "{anrede},\n\nhvala za Vašo prošnjo za termin. Žal Vam ne moremo ponuditi termina {wunschtermin}. Ti termini so še prosti:\n\n{vorschlaege}\n\nProsimo, sporočite nam, kateri termin Vam ustreza. Drug termin lahko izberete tudi na naši spletni strani.\n\nLep pozdrav"], "mk": ["Вашето барање за термин: {wunschtermin}", "{anrede},\n\nВи благодариме за барањето за термин. За жал, не можеме да Ви го понудиме терминот {wunschtermin}. Овие термини се уште се слободни:\n\n{vorschlaege}\n\nВе молиме известете нè кој термин Ви одговара. Друг термин може да изберете и на нашата веб-страница.\n\nСо почит"], "ja": ["ご予約のお申し込み（{wunschtermin}）について", "{anrede}\n\nご予約のお申し込みをいただき、ありがとうございます。誠に恐れ入りますが、{wunschtermin}のご予約はお受けできません。次の日時はまだ空いております：\n\n{vorschlaege}\n\nご都合のよい日時をお知らせください。当社のウェブサイトから別の日時をお選びいただくこともできます。\n\nよろしくお願いいたします。"], "th": ["คำขอนัดหมายของท่าน: {wunschtermin}", "{anrede}\n\nขอบคุณสำหรับคำขอนัดหมายของท่าน ขออภัย เราไม่สามารถรับนัดหมาย {wunschtermin} ได้ เวลาต่อไปนี้ยังว่างอยู่:\n\n{vorschlaege}\n\nโปรดแจ้งให้เราทราบว่าเวลาใดสะดวกสำหรับท่าน ท่านยังสามารถเลือกเวลาอื่นได้ทางเว็บไซต์ของเรา\n\nขอแสดงความนับถือ"], "af": ["U afspraakversoek: {wunschtermin}", "{anrede},\n\nDankie vir u afspraakversoek. Ongelukkig kan ons nie die afspraak op {wunschtermin} aanbied nie. Hierdie tye is nog beskikbaar:\n\n{vorschlaege}\n\nLaat weet ons asseblief watter tyd u pas. U kan ook op ons webwerf ’n ander afspraak kies.\n\nVriendelike groete"], "zu": ["Isicelo sakho sesikhathi: {wunschtermin}", "{anrede},\n\nSiyabonga ngesicelo sakho sesikhathi. Ngeshwa asikwazi ukukunikeza isikhathi esithi {wunschtermin}. Lezi zikhathi zisekhona:\n\n{vorschlaege}\n\nSicela usazise ukuthi yisiphi isikhathi esikulungelayo. Ungakhetha nesinye isikhathi kuwebhusayithi yethu.\n\nOzithobayo"], "st": ["Kopo ya hao ya nako e beilweng: {wunschtermin}", "{anrede},\n\nRe a leboha bakeng sa kopo ya hao ya nako e beilweng. Ka bomadimabe ha re kgone ho o fa nako ya {wunschtermin}. Dinako tsena di sa ntse di le teng:\n\n{vorschlaege}\n\nKa kopo re tsebise hore na ke nako efe e o lokelang. O ka boela wa kgetha nako e nngwe webosaeteng ya rona.\n\nKa ditumediso tse mofuthu"], "xh": ["Isicelo sakho sedinga: {wunschtermin}", "{anrede},\n\nEnkosi ngesicelo sakho sedinga. Ngelishwa asinakukunika idinga elithi {wunschtermin}. La maxesha asekhona:\n\n{vorschlaege}\n\nNceda usazise ukuba leliphi ixesha elikulungeleyo. Ungakhetha nelinye idinga kwiwebhusayithi yethu.\n\nOzithobileyo"]};
Object.keys(TM_TPL_X).forEach(function(l){KM_TPL.terminvorschlag[l]=TM_TPL_X[l]});

