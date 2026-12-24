/* ===== 1.81: Sicherheits-Merkblatt (für den Inhaber und den Admin): Neuerungen 1.76 bis 1.81 ===== */
function merkblatt181(o,abs,p,bullets){
  abs('Neu seit Version 1.76: Firmenschlüssel, Updates, Geräte');
  p('Der Firmenschlüssel ist der eine Generalschlüssel für die Software: Mit ihm sind jede App-Version (HTML) und jede Android-App (APK) unterschrieben. Er liegt nicht in der App und nicht im Repository.');
  bullets(['Firmenschlüssel: Schlüsseldatei mit Passwort. Offline und im Passwortmanager aufbewahren, nie weitergeben, nie per Chat oder E-Mail. Nie ohne Übergang wechseln: Sonst nehmen die Geräte keine neue Version mehr an.',
    'GitHub unterschreibt beim Bauen von APK und Windows-App selbst, falls eine Version noch nicht unterschrieben ist (Secrets ANDROID_KEYSTORE_BASE64 und ANDROID_KEYSTORE_PASSWORD).',
    'Ab 1.77 installieren die Geräte nur unterschriebene Versionen. Wer eine fremde oder veränderte Version installiert oder startet, sperrt das Gerät: Die Zugangsdaten werden gelöscht, es erscheint «Gerät gesperrt». Wieder nutzbar erst nach «Gerät zurücksetzen» und neuem Einrichten.',
    'Neue Versionen kommen mit dem Abgleich. Jedes Gerät fragt: Ablehnen, Später oder Zulassen. Zugelassen wird nach einem Tag aktiv; bis dahin lässt sich die Version noch ablehnen. Problem mit einer Version: Einstellungen › App-Version › «Für alle ablehnen».',
    'Auf der Anmeldeseite stehen Version und Stand. So ist jederzeit sichtbar, welche Version läuft.',
    'Gerät zurücksetzen löscht alles auf dem Gerät. Ein leeres Gerät kommt mit «Aus Backup wiederherstellen» oder dem QR-Code vom Admin-Gerät zum Team (Foto, Bild/Screenshot oder Datei Einladung_….txt). Einladung und QR-Code enthalten den Admin-Zugang, verschlüsselt mit dem Admin-Passwort: vertraulich behandeln.',
    'Neue Person: auf ihrem Gerät «Neuer Mitarbeiter», der Admin gibt den Generalschlüssel ein, die Person wählt ihr Passwort selbst. Notfall mit Generalschlüssel: unter «Passwort vergessen?».',
    'Server-Zugangscode: nie per Chat, SMS oder E-Mail weitergeben. Ist er bekannt geworden: Admin › Abgleich & Geräte › «Neuer Zugangscode», sync.php neu herunterladen und hochladen, dann auf allen Geräten einmal abgleichen.',
    'Abgleich ab 1.81: Beim Senden per Datei wird kein Gerät mehr ausgewählt; der Empfang bestätigt sich mit dem nächsten Abgleich von selbst. Server und manueller Abgleich zeigen getrennt, wann zuletzt gesendet und empfangen wurde; das Protokoll unter Abgleich & Geräte › «Protokoll» hält jeden Abgleich fest.',
    'Gerät 1 (Hauptgerät) und Gerät 2: Ist eines festgelegt, verschwindet der Knopf. Wechseln nur, wenn ein Gerät ersetzt wird (aufklappen: «Gerät 1 wechseln»).'])}

/* ===== 1.82: Dokumente als fertige Datei in der App, monatliche Ablage, automatisches Aufräumen =====
   1. Jedes erstellte PDF (KV, Rechnung, Formulare …) wird genau so, wie es entstanden ist, in der App gespeichert (Datenart «pdfdatei»)
      und geht mit jedem Abgleich (Datei, QR, Server) und jedem Backup auf alle Geräte. Ansehen, Laden und Senden nehmen diese Datei.
   2. Monatliche Ablage: Jedes Gerät speichert einmal im Monat die neuen Dokumente als Ordnerstruktur (ZIP: Kunden › Auftrag › PDF)
      auf seinen eigenen Speicher (Handy: Documents › Davids APP, PC: Downloads). So liegen die Dokumente auf jedem Gerät auch als Datei vor.
   3. Aufräumen: Gerät 1 entfernt PDF-Dateien, die älter als 90 Tage sind, wieder aus der App – erst wenn sie in einem Backup von Gerät 1 sind,
      Gerät 2 (falls festgelegt) sie bestätigt hat und sie in der Ablage von Gerät 1 liegen. Das Dokument selbst bleibt im Auftrag und lässt
      sich jederzeit neu erzeugen; die Originaldatei liegt im Backup und in der Ablage. */
KINDS.pdfdatei=1;
var PDF_TAGE=90,LETZT_PDF=new Map(),ABLAGE={busy:false};
function pdfDateiVon(did){return did?rec('pdf-'+did):null}
var docBytesV181=docBytes;
docBytes=async function(d){
  if(d&&d.id){var p=pdfDateiVon(d.id);if(p&&p.data){try{return b64d(p.data)}catch(e){console.warn('pdfdatei',e)}}}
  var b=await docBytesV181.apply(this,arguments);
  try{if(d&&d.id&&b&&b.length){LETZT_PDF.set(d.id,b);if(LETZT_PDF.size>30)LETZT_PDF.delete(LETZT_PDF.keys().next().value)}}catch(e){}
  return b};
async function pdfAblegen(a,d){if(!a||!d||!d.id||pdfDateiVon(d.id))return null;
  var b=LETZT_PDF.get(d.id)||await docBytesV181(d);if(!b||!b.length)return null;
  var r=newRec('pdfdatei',{id:'pdf-'+d.id,aid:a.id,did:d.id,name:docFilename(a,d),titel:docTitel(d)||d.title||'',size:b.length,data:await capB64(b,'application/pdf')});
  LETZT_PDF.delete(d.id);return r}
/* Beim Erstellen sofort ablegen (vor dem Fenster «Ansehen, Laden, Senden»), auch beim stillen Erstellen für E-Mails */
var docCreateBasis182=docCreateV180;
docCreateV180=async function(a,typ,e,download,opt){var d=await docCreateBasis182.apply(this,arguments);try{if(d)await pdfAblegen(a,d)}catch(x){console.warn('PDF ablegen',x)}return d};
/* ---------- Monatliche Ablage (jedes Gerät) ---------- */
/* Dateiname nur mit ASCII-Zeichen (Umlaute ausgeschrieben): manche Browser verwerfen sonst den Namen */
function fnAscii(s){return String(s||'').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/Ä/g,'Ae').replace(/Ö/g,'Oe').replace(/Ü/g,'Ue').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'_')}
function ablageIds(){try{return JSON.parse(lsGet('servicemappe.ablageIds')||'{}')||{}}catch(e){return {}}}
function ablageAt(){return +lsGet('servicemappe.ablageAt')||0}
function ablageNaechste(){var l=ablageAt();return l?l+30*864e5:0}
function ablageOffen(){var ids=ablageIds();return recs('pdfdatei').filter(function(p){return p.data&&!ids[p.id]})}
function ablageOrdner(a){var k=a?kundeOf(a):null;
  var kd=k?'Kunden/'+fnJoin(String(k.nachname||k.firma||'Kunde').slice(0,20),k.kundenNr||k.id.slice(-5)):'Kunden/Ohne_Kunde';
  return kd+'/'+(a?(fileSafe(a.nr)||('ohneNr-'+isoOf(a.createdAt)+'-'+a.id.slice(-4))):'Ohne_Auftrag')}
async function ablageRun(auto){
  if(ABLAGE.busy||!Auth.unlocked)return false;
  var neu=ablageOffen();
  if(!neu.length){lsSet('servicemappe.ablageAt',String(Date.now()));if(!auto)toast('Keine neuen Dokumente für die Ablage.');return true}
  ABLAGE.busy=true;
  try{var z=new ZipW(),ids=ablageIds(),liste=['Datum;Kunde;Auftrag;Dokument;Datei'];
    for(var i=0;i<neu.length;i++){var p=neu[i],a=rec(p.aid),pfad=ablageOrdner(a)+'/'+(p.name||('Dokument_'+p.id+'.pdf'));
      await z.add(pfad,b64d(p.data));liste.push([isoOf(p.createdAt),a&&kundeOf(a)?exKundeName(kundeOf(a)):'',a&&a.nr||'',String(p.titel||'').replace(/;/g,','),pfad].join(';'));
      if(i%5===4)await new Promise(function(r){setTimeout(r,0)})}
    await z.add('Inhalt.csv','﻿'+liste.join('\r\n'));
    await z.add('LIESMICH.txt','Monatliche Ablage von David’s APP\r\n\r\nGerät: '+Dev.label()+'\r\nErstellt: '+fmtStamp(Date.now())+'\r\nDokumente: '+neu.length+'\r\n\r\nDie Ordner sind nach Kunde und Auftrag geordnet. Die PDFs sind die Originale, so wie sie in der App erstellt wurden.\r\nDie Datei ist nicht verschlüsselt und enthält Kundendaten: vertraulich aufbewahren.\r\n');
    var name=fnAscii(fnJoin('Ablage',fnDev(),fnD()))+'.zip';
    if(await saveFile(name,z.blob(),'application/zip')){neu.forEach(function(p){ids[p.id]=Date.now()});lsSet('servicemappe.ablageIds',JSON.stringify(ids));lsSet('servicemappe.ablageAt',String(Date.now()));lsSet('servicemappe.ablageName',name);
      try{audit('Monatliche Ablage gespeichert: '+name+' ('+neu.length+' Dokumente)')}catch(e){}toast('Ablage gespeichert: '+name+' ('+neu.length+(neu.length===1?' Dokument)':' Dokumente)'));return true}
    if(!auto)toast('Die Ablage liess sich nicht speichern.');return false}
  catch(e){console.error(e);toast('Die Ablage ist fehlgeschlagen.');return false}
  finally{ABLAGE.busy=false}}
/* Fällig: in der Android-App speichert das Gerät selbst (Documents › Davids APP); im Browser und in der Windows-App mit einem Tipp
   (Browser speichern Dateien zuverlässig nur nach einem Tipp, sonst fehlt oft der Dateiname). */
function ablageCheck(){try{if(!Auth.unlocked||ABLAGE.busy||document.hidden||document.querySelector('#scrim'))return;if(Date.now()<ablageNaechste())return;
  var tr=+lsGet('servicemappe.ablageTry')||0;if(tr&&Date.now()-tr<20*3600000)return;lsSet('servicemappe.ablageTry',String(Date.now()));
  var n=ablageOffen().length;if(!n){lsSet('servicemappe.ablageAt',String(Date.now()));return}
  if(capNativ()){ablageRun(true);return}
  openDialog('<h2>Monatliche Ablage</h2><p>'+n+(n===1?' neues Dokument':' neue Dokumente')+' seit der letzten Ablage. Die App speichert sie als Ordnerstruktur (Ablage_….zip) auf diesem Gerät, damit sie hier auch als Datei vorliegen.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Später</button><button class="btn primary" data-act="ablage-jetzt">Jetzt speichern</button></div>',{center:true})}catch(e){}}
/* ---------- Aufräumen (nur Gerät 1, als Admin angemeldet) ---------- */
function pdfAufraeumen(){try{if(!Auth.unlocked||!isAdmin()||primaryId()!==Dev.id())return 0;
  var jetzt=Date.now(),grenze=jetzt-PDF_TAGE*864e5,backup=Math.max(exbAt(),lastExportAt()),g2=primaryId2(),ids=ablageIds(),n=0;
  recs('pdfdatei').forEach(function(p){if(!p.data||(p.createdAt||0)>grenze)return;var u=p.updatedAt||0;
    if(backup<=u)return;if(g2&&g2!==Dev.id()&&abgSent(g2)<u)return;if(!ids[p.id])return;
    p.data='';p.archiviert=jetzt;touch(p,{now:true});n++});
  if(n){try{audit('Aufräumen: '+n+' PDF-Dateien älter als '+PDF_TAGE+' Tage aus der App entfernt (im Backup und in der Ablage)')}catch(e){}AbgLog.add({k:'manuell',a:'info',t:'Aufräumen: '+n+' PDF-Dateien aus der App entfernt'})}
  lsSet('servicemappe.aufrAt',String(jetzt));return n}catch(e){console.warn(e);return 0}}
function speicherCheck(){if(!Auth.unlocked)return;ablageCheck();var l=+lsGet('servicemappe.aufrAt')||0;if(Date.now()-l>20*3600000)pdfAufraeumen()}
setInterval(speicherCheck,30*60000);
var openSessionV181=openSession;
openSession=async function(){var r=await openSessionV181.apply(this,arguments);setTimeout(speicherCheck,20000);return r};
/* Stand und Knopf unter Abgleich & Geräte */
function ablageHTML(){var l=ablageAt(),nx=ablageNaechste(),o=ablageOffen().length,ps=recs('pdfdatei'),mitDatei=ps.filter(function(p){return p.data}).length;
  return '<div class="note ablnote" style="margin:12px 0 0"><b>Dokumente-Ablage</b><br>'+mitDatei+(mitDatei===1?' PDF-Datei':' PDF-Dateien')+' in der App. Jeden Monat speichert dieses Gerät die neuen Dokumente als Ordnerstruktur (Ablage_….zip). Zuletzt: '+(l?esc(fmtStamp(l)):'noch nie')+(o?' · '+o+' neu':'')+'. Nächste: '+(nx?'ab '+esc(fmtDate(isoOf(nx))):'beim nächsten Öffnen')+'.'+
    qh('Die PDFs bleiben '+PDF_TAGE+' Tage als Datei in der App und gehen mit jedem Abgleich und Backup mit. Danach entfernt Gerät 1 sie wieder aus der App, sobald sie in einem Backup von Gerät 1, bei Gerät 2 und in der Ablage sind. Das Dokument bleibt im Auftrag und lässt sich neu erzeugen.')+
    '<br><button class="linkbtn inline" data-act="ablage-jetzt" style="margin:6px 0 0">Ablage jetzt speichern</button></div>'}
var admGerHTMLV181=admGerHTML;
admGerHTML=function(){var h=admGerHTMLV181.apply(this,arguments);try{var d=document.createElement('div');d.innerHTML=h;var card=d.querySelector('.agcard');if(card){var x=document.createElement('div');x.innerHTML=ablageHTML();card.appendChild(x.firstChild)}h=d.innerHTML}catch(e){}return h};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ablage-jetzt"]');if(!b)return;ev.preventDefault();ev.stopPropagation();
  if(b.closest('#scrim'))closeDialog();ablageRun(false).then(function(){try{refreshView()}catch(e){}})},true);
/* Sicherheits-Merkblatt: Dokumente, Ablage und Aufräumen */
var merkblatt181V182=merkblatt181;
merkblatt181=function(o,abs,p,bullets){merkblatt181V182.apply(this,arguments);
  bullets(['Dokumente ab 1.82: Jedes erstellte PDF liegt als fertige Datei in der App und geht mit Abgleich (Datei, QR, Server) und Backup auf alle Geräte. Jedes Gerät speichert einmal im Monat die neuen Dokumente als Ablage_….zip (Ordner Kunden › Auftrag). Gerät 1 entfernt PDF-Dateien nach '+PDF_TAGE+' Tagen wieder aus der App, sobald sie im Backup von Gerät 1, bei Gerät 2 und in der Ablage sind. Das Dokument bleibt im Auftrag und lässt sich neu erzeugen; das Original liegt im Backup und in der Ablage.'])};

/* ===== 1.83: Die App nur einmal offen (Windows-App, Browser-Fenster und -Tabs) =====
   Zwei offene Fenster würden gleichzeitig in dieselben Daten schreiben. Das zweite Fenster zeigt darum nur einen Hinweis.
   Die Windows-App holt ab 1.83 beim zweiten Start zusätzlich das offene Fenster nach vorne (Tauri: single-instance). */
function smZweitAnzeigen(){try{if(document.getElementById('smZweit'))return;var d=document.createElement('div');d.id='smZweit';d.setAttribute('role','alertdialog');d.setAttribute('aria-modal','true');
  d.innerHTML='<div class="smz-box"><div class="smz-marke">SERVICEMAPPE</div><h2>Die App ist schon geöffnet</h2><p>Sie läuft bereits in einem anderen Fenster. Zweimal offen könnten sich die Daten gegenseitig überschreiben.</p><p>Bitte dieses Fenster schliessen und im anderen weiterarbeiten.</p><button type="button" class="btn primary" id="smZweitNeu">Nochmals prüfen</button></div>';
  (document.body||document.documentElement).appendChild(d);var b=document.getElementById('smZweitNeu');if(b)b.onclick=function(){location.reload()};
  try{Auth.unlocked=false}catch(e){}}catch(e){}}
(function(){try{if(window.__stgEinzeln||!(navigator.locks&&navigator.locks.request))return;window.__stgEinzeln=1;
  navigator.locks.request('servicemappe-app-einzeln',{ifAvailable:true},function(l){if(l)return new Promise(function(){});window.__stgZweit=1;
    if(document.body)smZweitAnzeigen();else document.addEventListener('DOMContentLoaded',smZweitAnzeigen);return null})}catch(e){}})();

/* ===== ab 1.84: sync.php ohne Zugangscode, Übersicht «Über Server: Wer hat was bekommen» =====
   Die sync.php (Version 2) enthält nur noch den Fingerabdruck (SHA-256) des Zugangscodes. Eine sync.php ohne
   Fingerabdruck übernimmt beim ersten Verbinden den Code des Admin-Geräts (Kopf X-Einrichten, nur innert 3 Tagen
   nach dem Hochladen). Der Server merkt sich pro Gerät: zuletzt verbunden, abgeholt bis, zuletzt gesendet.
   Name und Version meldet jedes Gerät verschlüsselt (Schlüssel des Teams); der Server kann sie nicht lesen. */
async function srvHash(t){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(t)));
  return Array.prototype.map.call(new Uint8Array(b),function(x){return (x<16?'0':'')+x.toString(16)}).join('')}
/* Einrichten darf nur das Admin-Gerät, und nur mit dem gespeicherten Zugangscode */
function srvDarfEinrichten(conf){try{var c=conf||srvConf();return isAdmin()&&!c.lokal&&String(c.token||'').length>=20&&String(c.token)===String(settings().srvToken||'')}catch(e){return false}}
var SRV_ANZ=null;
var srvFetchV183=srvFetch;
srvFetch=async function(q,opt,conf){opt=opt||{};var h=opt.headers||{};
  if(/^a=put&/.test(q)&&!h['X-Dev']&&SRV_ANZ!=null)q+='&anz='+SRV_ANZ;   /* nur die Anzahl Datensätze, nie der Inhalt */
  try{return await srvFetchV183(q,opt,conf)}
  catch(e){if(String(e&&e.message)==='einrichten'&&!h['X-Einrichten']&&srvDarfEinrichten(conf)){
      var r=await srvFetchV183(q,Object.assign({},opt,{headers:Object.assign({},h,{'X-Einrichten':'1'})}),conf);
      try{audit('Abgleich über Server: Server eingerichtet, er nimmt nur noch den Zugangscode dieses Admin-Geräts an')}catch(x){}
      setTimeout(function(){toast('Server eingerichtet: Er nimmt jetzt nur noch diesen Zugangscode an.')},2600);
      return r}
    throw e}};
var qrsPackV184=QRS.pack;
QRS.pack=async function(t){var r=await qrsPackV184.apply(this,arguments);if(t==='srv')SRV_ANZ=r&&r.count!=null?r.count:null;return r};
/* Nach dem Abgleich: dem Server bestätigen, bis wohin alles abgeholt ist, und Name/Version melden */
async function srvQuittung(){var s=+lsGet('servicemappe.srvSeq')||0;if(s&&String(s)!==lsGet('servicemappe.srvQuitt')){await srvFetch('a=list&nach='+s,{timeout:20000});lsSet('servicemappe.srvQuitt',String(s))}}
async function srvHallo(){var info=Dev.info(),wer='';try{wer=userName()||''}catch(e){}
  var sig=[info.id,info.name,info.b,wer].join('|'),m=abgJ('servicemappe.srvHallo')||{};
  if(m.sig===sig&&Date.now()-(+m.at||0)<(m.alt?24:12)*3600000)return;
  try{var B=await QRS.build({v:PAYLOAD_NR,t:Date.now(),dev:info,by:wer,cases:[]},Sec.expKey,null);
    await srvFetch('a=hallo',{method:'POST',body:B,headers:{'Content-Type':'application/octet-stream'},timeout:30000});
    lsSet('servicemappe.srvHallo',JSON.stringify({sig:sig,at:Date.now()}))}
  catch(e){if(String(e&&e.message)==='anfrage')lsSet('servicemappe.srvHallo',JSON.stringify({sig:sig,at:Date.now(),alt:1}))}}
var srvAbgleichV184=srvAbgleich;
srvAbgleich=async function(){var r=await srvAbgleichV184.apply(this,arguments);
  if(r){try{await srvQuittung()}catch(e){}try{await srvHallo()}catch(e){}}
  try{if(document.getElementById('srvStat'))srvStatusLaden()}catch(e){}
  return r};
/* ---------- Protokoll: Über Server: Wer hat was bekommen ---------- */
function srvVor(sek){sek=Math.max(0,Math.round(+sek||0));if(sek<90)return 'gerade eben';var m=Math.round(sek/60);if(m<60)return 'vor '+m+' Min.';
  var h=Math.round(m/60);if(h<36)return 'vor '+h+' Std.';return 'vor '+Math.round(h/24)+' Tagen'}
function srvGroesse(b){b=+b||0;return b>=1048576?(b/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(b/1024))+' KB'}
async function srvGeraeteNamen(G){var N={},L=SyncLog.get();
  Object.keys(L).forEach(function(k){if(L[k]&&L[k].name)N[k]={name:String(L[k].name)}});
  var ids=Object.keys(G||{});
  for(var i=0;i<ids.length;i++){var g=G[ids[i]];if(!g||!g.info)continue;
    try{var u=Uint8Array.from(atob(g.info),function(c){return c.charCodeAt(0)}),p=await QRS.parse(u,Sec.expKey),dv=p&&p.d&&p.d.dev;
      if(dv&&dv.id===ids[i])N[ids[i]]={name:String(dv.name||''),ver:String(dv.ver||''),by:String(p.d.by||'')}}catch(e){}}
  var wer='';try{wer=userName()||''}catch(e){}
  N[Dev.id()]={name:Dev.label(),ver:APP_VERSION,by:wer};
  return N}
async function srvStatusHTML(j){var G=j.geraete||{},P=Array.isArray(j.pakete)?j.pakete:[],jetzt=+j.zeit||Math.round(Date.now()/1000),me=Dev.id(),adm=isAdmin();
  var N=await srvGeraeteNamen(G),ids=Object.keys(G).filter(function(k){return !/^app-/.test(k)});
  if(!ids.length)return '<p class="emptyline">Noch kein Gerät hat sich beim Server gemeldet.</p>';
  ids.sort(function(a,b){if(a===me)return -1;if(b===me)return 1;return (+G[b].zuletzt||0)-(+G[a].zuletzt||0)});
  var erstes=P.length?+P[0].seq:0;
  function nm(id){var n=N[id];return n&&n.name?n.name:'Gerät …'+String(id).slice(-4)}
  function stand(id){var g=G[id]||{},eff=Math.max(+g.seq||0,+g.geholt||0);
    return {eff:eff,offen:P.filter(function(p){return +p.seq>eff&&p.dev!==id}),mehr:P.length>=300&&eff<erstes-1}}
  var rows=ids.map(function(id){var g=G[id]||{},s=stand(id),n=N[id]||{},alt=jetzt-(+g.zuletzt||0),k=s.offen.length,
      st=k?'<b class="warnt">'+(s.mehr?'über ':'')+k+(k===1?' Paket':' Pakete')+' offen</b><small>ältestes vom '+esc(fmtStamp(s.offen[0].at*1000))+'</small>':'<b class="okt">✓ alles erhalten</b>',
      sub=[n.ver?'Version '+n.ver:'',n.by||''].filter(Boolean).join(' · ');
    return '<tr><td data-l="Gerät"><b>'+esc(nm(id))+'</b>'+(id===me?' <span class="pill">dieses Gerät</span>':'')+(sub?'<small>'+esc(sub)+'</small>':'')+'</td>'+
      '<td data-l="Zuletzt verbunden"'+(alt>7*86400?' class="warnt"':'')+'>'+esc(srvVor(alt))+'</td>'+
      '<td data-l="Zuletzt gesendet">'+(g.gesendetAm?esc(srvVor(jetzt-g.gesendetAm)):'–')+'</td>'+
      '<td data-l="Stand">'+st+'</td>'+
      (adm?'<td class="act">'+(id===me?'':'<button type="button" class="btn sm" data-act="srv-vergessen" data-id="'+esc(id)+'">Entfernen</button>')+'</td>':'')+'</tr>'}).join('');
  var h='<table class="mini srvgeraete"><thead><tr><th>Gerät</th><th>Zuletzt verbunden</th><th>Zuletzt gesendet</th><th>Stand</th>'+(adm?'<th></th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table>';
  var neu=P.slice(-15).reverse();
  if(neu.length)h+='<h4>Letzte Pakete auf dem Server</h4><table class="mini srvpakete"><thead><tr><th>Zeit</th><th>Von</th><th>Inhalt</th><th>Angekommen bei</th></tr></thead><tbody>'+neu.map(function(p){
      var app=/^app-(\d+)$/.exec(String(p.dev||'')),von=app?'App-Update':nm(p.dev),
        inh=app?'App-Version '+(+app[1]/100).toFixed(2):(p.anz!=null?(+p.anz===0?'nur Gerätemeldung':p.anz+(+p.anz===1?' Datensatz':' Datensätze')):srvGroesse(p.size)),
        bei=ids.filter(function(id){return id!==p.dev}).map(function(id){var ja=stand(id).eff>=+p.seq;return '<span class="pill '+(ja?'ok':'red')+'">'+(ja?'✓ ':'– ')+esc(nm(id))+'</span>'}).join('');
      return '<tr><td data-l="Zeit">'+esc(fmtStamp(p.at*1000))+'</td><td data-l="Von">'+esc(von)+'</td><td data-l="Inhalt">'+esc(inh)+'</td><td data-l="Angekommen bei">'+(bei||'–')+'</td></tr>'}).join('')+'</tbody></table>';
  return h+'<p class="hint" style="margin:8px 0 0">✓ = abgeholt. Was offen ist, holt ein Gerät beim nächsten Abgleich (automatisch alle 5 Minuten, solange die App offen ist).'+
    (adm?' Ein Gerät, das nicht mehr gebraucht wird: «Entfernen».':'')+'</p>'}
var SRV_STAT={laeuft:false};
async function srvStatusLaden(){var box=document.getElementById('srvStat');if(!box||SRV_STAT.laeuft)return;SRV_STAT.laeuft=true;
  try{var j=await (await srvFetch('a=status',{timeout:20000})).json();if(!j||!j.ok)throw new Error('anfrage');
    var html=await srvStatusHTML(j);box=document.getElementById('srvStat');if(box)box.innerHTML=html}
  catch(e){var m=String(e&&e.message||e);box=document.getElementById('srvStat');
    if(box)box.innerHTML='<p class="hint" style="margin:0">'+esc(m==='anfrage'?(isAdmin()?'Für diese Übersicht braucht der Server die neue sync.php (Version 2): Admin › Abgleich & Geräte › «sync.php» herunterladen und hochladen.':'Für diese Übersicht braucht der Server die neue sync.php. Das macht der Admin.'):srvFehlerText(m))+'</p>'}
  finally{SRV_STAT.laeuft=false}}
var abgProtokollDialogV184=abgProtokollDialog;
abgProtokollDialog=function(){var r=abgProtokollDialogV184.apply(this,arguments);
  try{if(srvBereit()){var v=[].slice.call(document.querySelectorAll('#scrim h3.sub3')).filter(function(x){return /Verlauf/.test(x.textContent)})[0];
    if(v){var d=document.createElement('div');d.innerHTML='<h3 class="sub3">Über Server: Wer hat was bekommen</h3><div id="srvStat" class="srvstat"><p class="hint" style="margin:0">Wird geladen …</p></div>';
      while(d.firstChild)v.parentNode.insertBefore(d.firstChild,v);srvStatusLaden()}}}catch(e){console.warn(e)}
  return r};
document.addEventListener('click',async function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="srv-vergessen"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;
  b.disabled=true;
  try{await srvFetch('a=vergessen&dev='+encodeURIComponent(b.dataset.id||''),{timeout:20000});toast('Aus der Übersicht entfernt. Meldet sich das Gerät wieder, erscheint es von selbst.');srvStatusLaden()}
  catch(e){toast(srvFehlerText(String(e&&e.message||e)));b.disabled=false}});

/* ===== ab 1.85: «Neu erfassen» › «Aus Datei»: Bild oder PDF (erste Seite) als Vorlage, ohne Kamera-Abfrage =====
   Für den PC und die Windows-App, wo es keine Kamera gibt; am Handy öffnet es die Dateiauswahl (Galerie, Dateien). */
async function nfDateiRead(file){
  if(!file)return;
  var typ=String(file.type||''),name=String(file.name||''),istPdf=/pdf$/i.test(typ)||/\.pdf$/i.test(name);
  if(!istPdf){
    if(/^image\//.test(typ))return nfFotoRead(file);
    var ext=(name.match(/\.(jpe?g|png|gif|webp|bmp)$/i)||[])[1];
    if(ext)return nfFotoRead(new File([file],name,{type:'image/'+(ext.toLowerCase()==='jpg'?'jpeg':ext.toLowerCase())}));
    toast('Bitte ein Bild oder eine PDF-Datei wählen.');return}
  toast('PDF wird gelesen …');
  try{var lib=await PDFV.load(),doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise,n=doc.numPages,pg=await doc.getPage(1);
    var v1=pg.getViewport({scale:1}),sc=Math.min(4,1600/Math.max(v1.width,v1.height)),vp=pg.getViewport({scale:sc});
    var cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(vp.width));cv.height=Math.max(1,Math.round(vp.height));
    var cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
    await pg.render({canvasContext:cx,viewport:vp}).promise;
    NF.foto=cv.toDataURL('image/jpeg',0.8);try{doc.destroy()}catch(e){}
    newDialog(NF.kundeId);
    if(n>1)toast('Die erste Seite von '+n+' ist als Vorlage angehängt.')}
  catch(e){console.warn(e);toast('Die PDF-Datei liess sich nicht öffnen.')}}
/* ===== Freie Ausgabe: Firmenname aus den Einstellungen =====
   firmaName(): wie unter Einstellungen › Firma erfasst, sonst «David’s APP». firmaKopf(): dasselbe in Grossbuchstaben. */
function firmaName(){try{var s=settings(),f=s&&String(s.firma||'').trim();if(f)return f}catch(e){}return 'David’s APP'}
function firmaKopf(){return firmaName().toUpperCase()}
/* Kopf der Formulare SR und IA: Die Vorlagen enthalten keinen Firmenkopf mehr; die App zeichnet ihn aus den Einstellungen. */
function formKopfZeichnen(PG,helv,helvB,clean){try{var st=settings()||{},ink=PDFLib.rgb(0.101961,0.101961,0.101961),grey=PDFLib.rgb(0.419608,0.419608,0.419608);
  var name=clean(firmaKopf()),zeile=clean(String(st.firmaZeile||'')),adr=clean([st.adresse||'',st.telefon?'T '+st.telefon:''].filter(Boolean).join(' · ')+(st.adresse2?'   |   '+st.adresse2:''));
  PG.forEach(function(pg,i){var s=i===0?17:13,mw=i===0?255:270;while(s>8&&helvB.widthOfTextAtSize(name,s)>mw)s-=0.5;
    pg.drawText(name,{x:34,y:i===0?798.49:805.49,size:s,font:helvB,color:ink});
    if(i===0){if(zeile)pg.drawText(zeile,{x:34,y:784.79,size:8.5,font:helv,color:grey});
      if(adr){var a=7;while(a>5.5&&helv.widthOfTextAtSize(adr,a)>350)a-=0.25;pg.drawText(adr,{x:34,y:773.49,size:a,font:helv,color:grey})}}})}catch(e){console.warn('Formularkopf',e)}}
/* ===== Freie Ausgabe: Einstieg ohne Inhaber-Codes =====
   - Seite «Gerät einrichten»: Knopf «Neues Team gründen». Wer ihn wählt, wird Admin eines neuen, leeren Teams.
   - Das gründende Gerät wird gleich Gerät 1.
   - Solange das Team keine eigenen Codes hat (Generalschlüssel und Wiederherstellungsschlüssel), zeigt die App dem Admin
     oben einen Hinweis mit dem Knopf «Jetzt erzeugen». Werkscodes gibt es in der freien Ausgabe keine. */
function oeffNeuTeamHTML(){return '<button class="btn primary wide" data-act="oeff-neu-team">'+I.plus+'Neues Team gründen</button>'+
  '<p class="hint" style="margin:8px 0 0">Für den allerersten Start: Du wirst Admin eines neuen, leeren Teams und richtest danach weitere Geräte und Mitarbeitende ein.</p>'}
function oeffNeuTeamDialog(){(async function(){var a2=null;try{a2=await DB.get('meta','auth2')}catch(e){}
  MK={key:null,modus:a2?'werk':'neu',adm:null,neuesTeam:true,oeffentlich:true};mkSchritt2();
  try{var dl=document.querySelector('#scrim .dialog');if(!dl)return;var h=dl.querySelector('h2');if(h)h.textContent='Neues Team gründen';
    var st=dl.querySelector('.mkstep');if(st)st.textContent='Admin des neuen Teams einrichten';
    var n=dl.querySelector('.mkneu');if(n&&!a2){n.className='note gold mkneu';n.innerHTML='Du wirst <b>Admin</b> des neuen Teams. Angemeldet wird mit dem Benutzernamen «Admin» und diesem Passwort. Danach erzeugst du die Codes eures Teams.'}
    var z=dl.querySelector('[data-act="mk-zurueck"]');if(z)z.textContent='Abbrechen'}catch(e){}})()}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="oeff-neu-team"],[data-act="mk-zurueck"]');if(!b)return;
  if(b.dataset.act==='oeff-neu-team'){ev.preventDefault();ev.stopPropagation();oeffNeuTeamDialog();return}
  if(MK&&MK.oeffentlich){ev.preventDefault();ev.stopPropagation();MK=null;closeDialog()}},true);
var teamNeuStartOeff=teamNeuStart;
teamNeuStart=async function(m){var r=await teamNeuStartOeff.apply(this,arguments);
  try{if(m&&m.oeffentlich&&!primaryId())primarySet(1)}catch(e){console.warn(e)}
  return r};
/* Erstes Erzeugen der Codes: ohne bisherige Codes */
var cdSchritt1Oeff=cdSchritt1;
cdSchritt1=function(){(async function(){var r=null;try{r=codesRec()||(await codesMeta())}catch(e){r=null}
  if(r)return cdSchritt1Oeff();
  if(!(Auth.unlocked&&isAdmin()&&ASig.priv)){toast('Bitte als Admin anmelden.');return}
  var gh=false;try{gh=gHat()}catch(e){}
  CD={inh:null,bil:null,dep:gh&&!!(Sec.teamRaw&&ASig.privJwk),neu:cdErzeugen(),erst:true};cdSchritt2()})()};
/* Hinweis oben, solange das Team keine eigenen Codes hat */
/* 2.3: Balken nie über Dialogen und Eingaben, nicht während des Erzeugens, «Später» blendet ihn bis zum nächsten Start aus */
var CDBAR={spaeter:false,meta:false,metaAt:0};
function oeffCodesHinweis(){try{var bar=document.getElementById('cdBar'),zeigen=false;
    if(typeof Auth!=='undefined'&&Auth.unlocked&&isAdmin()&&!codesRec())zeigen=true;
    if(zeigen&&Date.now()-CDBAR.metaAt>10000){CDBAR.metaAt=Date.now();codesMeta().then(function(m){CDBAR.meta=!!m}).catch(function(){})}
    if(zeigen&&(CDBAR.spaeter||CDBAR.meta||document.getElementById('scrim')||(typeof CD!=='undefined'&&CD)))zeigen=false;
    if(zeigen){var ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)&&ae.type!=='button'&&ae.type!=='checkbox')zeigen=false}
    if(!zeigen){if(bar)bar.remove();return}
    if(!bar){bar=document.createElement('div');bar.id='cdBar';bar.className='lzbar cdbar';document.body.appendChild(bar)}
    bar.innerHTML='<span class="lz-ic" aria-hidden="true">'+I.key+'</span><div class="lz-t"><b>Noch keine eigenen Codes.</b><span>Generalschlüssel und Wiederherstellungsschlüssel braucht ihr für Notfälle, neue Mitarbeitende und Backups. Einmal erzeugen und auf Papier notieren.</span></div><button type="button" class="btn primary" data-act="cd-start">Jetzt erzeugen</button><button type="button" class="lz-x" aria-label="Später" title="Später">Später</button>';
    var bx=bar.querySelector('.lz-x');if(bx)bx.addEventListener('click',function(){CDBAR.spaeter=true;var b=document.getElementById('cdBar');if(b)b.remove()});
    var bs=bar.querySelector('[data-act="cd-start"]');if(bs)bs.addEventListener('click',function(){setTimeout(function(){var b=document.getElementById('cdBar');if(b)b.remove()},0)})}catch(e){}}
document.addEventListener('focusin',function(){var b=document.getElementById('cdBar');if(b){var ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))b.remove()}});
document.addEventListener('focusout',function(){setTimeout(oeffCodesHinweis,300)});
(function(){var od=openDialog;openDialog=function(){var b=document.getElementById('cdBar');if(b)b.remove();return od.apply(this,arguments)};
  var cd=closeDialog;closeDialog=function(){var r=cd.apply(this,arguments);setTimeout(oeffCodesHinweis,200);return r}})();
(function(){var rw=WD.renderWarn;WD.renderWarn=function(){var r=rw.apply(this,arguments);oeffCodesHinweis();return r}})();
setInterval(oeffCodesHinweis,3000);

/* ===== 2.3: Textmaske direkt vor dem PDF =====
   Bevor ein Kunden-PDF entsteht, zeigt die App alle Sätze, die im PDF stehen werden. Jeder Text lässt sich von Hand
   ändern. Die Änderungen gelten für dieses Dokument (auch beim späteren Ansehen, Laden, Senden und Aktualisieren),
   solange der vorgeschlagene Text gleich bleibt. Ändert sich der Vorschlag (z. B. andere Beträge), erscheint wieder
   der neue Vorschlag. Die Maske lässt sich pro Gerät ausschalten (Einstellungen). */
var TXM={rec:null,map:null};
function txmAn(){return lsGet('servicemappe.textmaske')!=='0'}
(function(){var pc=pdfCleaner;pdfCleaner=function(font){var f=pc(font);return function(s){
  if(s!=null&&typeof s==='string'){if(DOCLG!=='de'&&DOC_I18N[DOCLG])s=docTxtL(s);try{if(window.__allTxt)window.__allTxt[s]=1}catch(e){}var o=s,x=s;if(TXM.map&&Object.prototype.hasOwnProperty.call(TXM.map,o))x=String(TXM.map[o]).replace(/\s*\n\s*/g,' ');if(TXM.rec)TXM.rec.push([o,x]);s=x}
  return f(s)}}})();
function docLgOf(d){var s=d&&d.snap;return s&&(s.lang||(s.input&&s.input.lang)||(s.data&&s.data.lang))||null}
var docBytesTXM=docBytes;
docBytes=async function(d){var prev=TXM.map,pl=DOCLG;TXM.map=d&&d.texte||null;setDocLg(docLgOf(d)||"de");try{return await docBytesTXM.apply(this,arguments)}finally{TXM.map=prev;DOCLG=pl}};
/* Uebersetzung auf Ebene der PDF-Texte (Beschriftungen, die nicht ueber t_ laufen) */
var DOC_UPX={};function docUp(){if(DOC_UPX[DOCLG])return DOC_UPX[DOCLG];var d=DOC_I18N[DOCLG],u={};Object.keys(d).forEach(function(k){if(k.indexOf('|')<0)u[k.toUpperCase()]=String(d[k]).toUpperCase()});return DOC_UPX[DOCLG]=u}
function docTxtL(s){var d=DOC_I18N[DOCLG],h=Object.prototype.hasOwnProperty;
  if(h.call(d,s))return d[s];var t=s.trim();if(t!==s&&h.call(d,t))return s.replace(t,d[t]);
  if(t&&/[A-ZÄÖÜ]{3}/.test(t)&&t===t.toUpperCase()){var U=docUp();if(h.call(U,t))return s.replace(t,U[t])}
  var R=DOC_RX[DOCLG]||[];for(var i=0;i<R.length;i++)s=s.replace(R[i][0],R[i][1]);return s}
var makeDocTXM=makeDoc;
makeDoc=function(a,typ,e,opt){var d=makeDocTXM.apply(this,arguments);
  try{var k=a&&kundeOf(a),km=k&&k.docTexte||{},m=d&&a&&a.docTexte&&a.docTexte[docSlot(d)]||{},all=Object.assign({},km,m);if(d&&Object.keys(all).length)d.texte=all}catch(x){}return d};
function txmWahl(s){s=String(s||'').trim();if(s.length<2||!/\p{L}{2}/u.test(s))return false;
  if(/^(CHF|EUR)?\s*[-–+]?\s*[\d'’.,]+(\s*(CHF|%|h|min))?$/i.test(s))return false;
  if(/^[A-ZÄÖÜ]{1,4}-[A-Z0-9-]+$/.test(s))return false;
  if(/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(s)||/^(https?:|www\.)/i.test(s))return false;
  return true}
function txmDeutsch(s,lg){var L=(s.match(/\p{L}/gu)||[]).length,lat=(s.match(/[A-Za-zÄÖÜäöüß]/g)||[]).length;if(/^(ru|el|bg|sr|uk|fa|hi|zh|ja|ko|th)$/.test(lg||'')&&L&&lat/L>0.5&&/[A-Za-z]{4}/.test(s))return true;
  if(/\b[A-ZÄÖÜ][a-zäöüß]+(ung|teil|keit|heit|schaft|stück|arbeit|werkstatt)\b/.test(s)||/\b(Ersatzteil|Netzteil|Austausch|Arbeit|Werkstatt|Lieferung|Montage|Reparatur|Prüfung|Einbau|Anfahrt|Pauschale|Material|defekt|nötig|geprüft|ersetzt)\b/.test(s))return true;
  return /[äöüß]/i.test(s)||/\b(und|der|die|das|den|dem|für|mit|von|vom|zum|zur|bei|ist|nicht|Sie|Ihr|Ihre|wir|oder|auf|nach|Seite|Kunde|Kunden|Gerät|Auftrag|Rechnung|Datum|Stk|Herr|Frau|Bemerkung|Bemerkungen|Zeit|Arbeit)\b/.test(s)}

/* 2.9.7: Daten (Adressen, Datum, Fusszeile, Seitenzahl) gehören nicht in die Maske */
(function(){var st=document.createElement('style');st.textContent=
 '.txmK{margin:0 0 10px;font-size:15px;color:var(--ink-2)}'+
 '.txmList{max-height:min(60vh,calc(100vh - 300px));min-height:160px;overflow:auto;padding-right:4px}'+
 '.txmG{border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin:0 0 10px;background:var(--surface)}'+
 '.txmG.warn{border-color:var(--warn);background:var(--warn-soft)}'+
 '.txmG>summary{cursor:pointer;margin-left:14px;font-weight:600;font-size:16px;padding:4px 0;list-style-position:outside}'+
 '.txmG .cnt{display:inline-block;min-width:22px;padding:0 7px;border-radius:999px;background:var(--surface-2);font-size:13px;text-align:center;margin-left:4px}'+
 '.txmH{margin:2px 0 10px;font-size:13px;color:var(--ink-3)}'+
 '.txmF{position:relative;margin:0 0 10px}'+
 '.txmF textarea{width:100%;min-height:0;font-size:16px;line-height:1.4;padding:10px 12px;border-radius:10px;resize:vertical}'+
 '.txmF .txmUe{position:absolute;right:8px;bottom:8px;z-index:1;font-size:12px;padding:3px 10px;border-radius:999px;border:1px solid var(--btn);background:var(--surface);color:var(--btn)}'+
 '.txmF .txmTag{display:none;position:absolute;right:8px;top:-8px;font-size:11px;padding:1px 8px;border-radius:999px;background:var(--accent);color:#fff}'+
 '.txmF.chg textarea{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}.txmF.chg .txmTag{display:inline-block}'+
 '.txmC{display:flex;gap:8px;align-items:center;margin:8px 0 0;font-size:15px}';
 document.head.appendChild(st)})();
function txmDatenSet(a,k){var st={};try{st=settings()||{}}catch(e){}
  var v=['firma','kStrasse','kHausnr','kPlz','kOrt','email','web','unterzeichner','iban','uid','tel','telefon','mobile'].map(function(x){return st[x]});
  if(k)Object.keys(k).forEach(function(x){if(typeof k[x]==='string')v.push(k[x])});
  try{Object.keys(ANREDE_L||{}).forEach(function(l){var M=ANREDE_L[l];Object.keys(M).forEach(function(x){v.push(M[x])})})}catch(e){}
  v=v.concat(['Herr','Frau','Familie','Firma','Mr','Ms']);
  return v.filter(function(x){return x&&String(x).trim().length>=2}).map(function(x){return String(x).trim()}).sort(function(x,y){return y.length-x.length})}
function txmIstDaten(s,dat){s=String(s||'');
  if(s.length<60&&/\b(19|20)\d{2}\b/.test(s)&&/\d{1,2}[.\s]/.test(s)&&s.split(/\s+/).length<=6)return true;
  if(s.length<30&&(s.match(/\d+/g)||[]).length>=2&&s.split(/\s+/).length<=5)return true;
  var r=s.replace(/(https?:\/\/|www\.)\S+|\S+@\S+|CHE-[\d.]+|№/g,' ');dat.forEach(function(x){if(x.length>=3&&r.indexOf(x)>=0)r=r.split(x).join(' ')});
  r=r.replace(/[\d\s.,:;·\-–+\/()|@'’]/g,'');
  r=r.replace(/^[TtFf]$/,'');return r.length<3||(r.length<=8&&/\d/.test(s))}
var TXMD=null;
async function txmSammeln(d){TXM.rec=[];try{await docBytes(d)}finally{var r=TXM.rec;TXM.rec=null}
  var seen={},out=[];(r||[]).forEach(function(p){if(seen[p[0]]||!txmWahl(p[0]))return;seen[p[0]]=1;out.push({o:p[0],n:p[1]})});return out}
var docCreateTXM=docCreate;
docCreate=async function(a,typ,e,download,opt){
  var self=this,args=arguments;
  if(!txmAn()||(opt&&(opt.silent||opt.noMask)))return docCreateTXM.apply(self,args);
  var d0,list;
  try{d0=makeDoc(a,typ,e,opt);list=await txmSammeln(d0)}catch(x){console.error(x);return docCreateTXM.apply(self,args)}
  if(!list.length)return docCreateTXM.apply(self,args);
  var slot=docSlot(d0);
  return new Promise(function(resolve){
    TXMD={list:list,resolve:resolve,lg:docLgOf(d0)||'de'};
    var lg=docLgOf(d0)||'de',fremd=lg!=='de',k=kundeOf(a);
    var nm=LANGNAME[lg]||lg,dat=txmDatenSet(a,k);
    list.forEach(function(it,i){it.i=i});
    var vis=list.filter(function(it){return !txmIstDaten(it.n,dat)});
    if(!vis.length){TXMD=null;Promise.resolve(docCreateTXM.call(self,a,typ,e,download,Object.assign({},opt||{},{noMask:true}))).then(resolve,function(){resolve(null)});return}
    var grA=[],grB=[],grC=[];vis.forEach(function(it){if(fremd&&txmDeutsch(it.n,lg))grA.push(it);else if(it.n.length>=40||it.n.split(/\s+/).length>=6)grB.push(it);else grC.push(it)});
    function feld(it,ue){var ch=it.n!==it.o;return '<div class="txmF'+(ch?' chg':'')+'" data-i="'+it.i+'">'+(ue?'<button type="button" class="txmUe" data-act="ueb-1" data-i="'+it.i+'">Übersetzen</button>':'')+'<textarea id="txm'+it.i+'" rows="'+Math.min(8,Math.max(2,Math.ceil(it.n.length/60)))+'" aria-label="Text im PDF">'+esc(it.n)+'</textarea><span class="txmTag">geändert</span></div>'}
    function gruppe(t,hint,arr,offen,cls){if(!arr.length)return '';var ue=cls==='warn'&&typeof uebKopfHTML==='function';return '<details class="txmG'+(cls?' '+cls:'')+'"'+(offen?' open':'')+'><summary>'+t+' <span class="cnt">'+arr.length+'</span></summary>'+(hint?'<p class="txmH">'+hint+'</p>':'')+(ue?uebKopfHTML(lg):'')+arr.map(function(it){return feld(it,ue)}).join('')+'</details>'}
    var h='<h2>Texte im PDF prüfen</h2><p class="txmK">«'+esc(d0.title||'Dokument')+'»'+(fremd?' · <span class="notr">'+esc(nm)+'</span>':'')+'. Nur ändern, was nicht passt.</p><div class="txmList">'+
      gruppe('Noch auf Deutsch','Diese Texte stehen noch deutsch im Dokument. Meist eigene Eingaben (Befund, Positionen). Bitte auf <span class="notr">'+esc(nm)+'</span> umschreiben.',grA,true,'warn')+
      gruppe('Sätze und Absätze','',grB,!grA.length)+
      gruppe('Kurze Texte und Beschriftungen','',grC,false)+
      (vis.length?'':'<p class="txmH">Nichts zu prüfen.</p>')+
      '<p class="txmH" style="margin-top:8px">Adressen, Datum, Beträge und Fusszeile sind ausgeblendet. Zeilenumbrüche werden zu Leerzeichen.</p></div>'+
      (k?'<label class="txmC"><input type="checkbox" id="txmKunde" checked> Auch für weitere Dokumente dieses Kunden</label>':'')+
      '<label class="txmC"><input type="checkbox" id="txmAn" checked> Maske vor jedem PDF zeigen</label>'+
      '<div class="foot"><button class="btn" id="txmAbbr">Abbrechen</button><button class="btn" id="txmReset">Zurücksetzen</button><button class="btn primary" id="txmOk">PDF erstellen</button></div>';
    openDialog(h,{wide:true,modal:true});
    (function(){function fit(t){t.style.height='auto';t.style.height=(t.scrollHeight+2)+'px'}
      $$('.txmList textarea').forEach(function(t){fit(t);t.addEventListener('input',function(){fit(t);var w=t.parentNode,it=list[+w.dataset.i];w.classList.toggle('chg',!!it&&t.value.trim()!==it.o.trim())})});
      $$('.txmList details').forEach(function(dt){dt.addEventListener('toggle',function(){dt.querySelectorAll('textarea').forEach(fit)})})})();
    var fertig=false;function ende(v){if(fertig)return;fertig=true;TXMD=null;resolve(v)}
    $('#txmAbbr').addEventListener('click',function(){closeDialog();ende(null)});
    $('#txmReset').addEventListener('click',function(){list.forEach(function(it,i){var t=$('#txm'+i);if(t){t.value=it.o;t.dispatchEvent(new Event('input'))}})});
    $('#txmOk').addEventListener('click',async function(){
      var m={};list.forEach(function(it,i){var t=$('#txm'+i),v=t?t.value.trim():it.n;if(v&&v!==it.o.trim())m[it.o]=v});
      var cb=$('#txmAn');if(cb&&!cb.checked){lsSet('servicemappe.textmaske','0');toast('Maske ausgeschaltet. Wieder einschalten: Einstellungen')}
      a.docTexte=a.docTexte||{};if(Object.keys(m).length)a.docTexte[slot]=m;else delete a.docTexte[slot];
      var kk=kundeOf(a),kc=$('#txmKunde');
      if(kk){var km=kk.docTexte||{},chg=false;list.forEach(function(it){if(Object.prototype.hasOwnProperty.call(m,it.o)){if(kc&&kc.checked&&km[it.o]!==m[it.o]){km[it.o]=m[it.o];chg=true}}else if(Object.prototype.hasOwnProperty.call(km,it.o)){delete km[it.o];chg=true}});
        if(chg){kk.docTexte=km;touch(kk,{meta:true})}}
      touch(a,{meta:true});closeDialog();
      var o2=Object.assign({},opt||{},{noMask:true});
      try{ende(await docCreateTXM.call(self,a,typ,e,download,o2))}catch(x){console.error(x);ende(null)}});
  });
};
/* Senden ohne vorhandenes PDF: zuerst die Maske, dann der Mail-Dialog */
var docMailDialogTXM=docMailDialog;
docMailDialog=function(a,kind,opt){
  try{if(txmAn()&&!(opt&&(opt.txmDone||opt.followup))&&pSend()&&/^(rechnung|kv|eu|vz|gez)$/.test(kind)){
    var re=kind==='rechnung'?ensureRechnung(a):null,stf=re?reStufe(re):0;
    if(!docAktuell(a,kind,stf)){docCreate(a,kind,null,false,{stufe:stf}).then(function(d){if(d)docMailDialogTXM(a,kind,Object.assign({},opt||{},{txmDone:true}))});return}}}catch(x){console.error(x)}
  return docMailDialogTXM.apply(this,arguments)};
/* Einstellungen: Maske pro Gerät ein- oder ausschalten */
var settingsDialogTXM=settingsDialog;
settingsDialog=function(){var r=settingsDialogTXM.apply(this,arguments);
  try{var dl=$('#scrim .dialog'),ft=dl&&dl.querySelector('.foot');if(dl){var w=document.createElement('div');w.className='card';w.style.margin='12px 0';
    w.innerHTML='<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="setTxm"'+(txmAn()?' checked':'')+'> Texte vor jedem PDF prüfen (Textmaske, auf diesem Gerät)</label><p class="hint" style="margin:6px 0 0">Vor dem Erstellen eines Kunden-PDFs erscheinen alle Sätze zum Bearbeiten.</p>';
    if(ft)dl.insertBefore(w,ft);else dl.appendChild(w);
    $('#setTxm').addEventListener('change',function(){lsSet('servicemappe.textmaske',this.checked?'1':'0');toast(this.checked?'Textmaske eingeschaltet':'Textmaske ausgeschaltet')})}}catch(x){console.error(x)}
  return r};

