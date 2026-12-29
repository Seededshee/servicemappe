/* ---------- Schulungsunterlagen: PDFs für alle Mitarbeitenden zum Lesen; hochladen und löschen nur der Admin ---------- */
function schulList(){return recs('schulung').slice().sort(function(x,y){return (y.at||0)-(x.at||0)})}
function schulMB(r){return ((r.size||0)/1048576).toFixed(1).replace('.',DZ())}
function schulCard(){
  var l=schulList();
  var h='<div class="card schulcard"><h2>Schulungsunterlagen <span class="cnt">'+l.length+'</span></h2>'+
    '<p class="hint" style="margin:0 0 10px">Schulungs-PDFs für alle Mitarbeitenden.'+qh('PDFs für die Schulung, für alle unter Mehr → Schulungsunterlagen. Nur der Admin lädt hoch und löscht. Ideal unter 10 MB, sonst wird der Abgleich langsam.')+'</p>'+
    '<div class="actions" style="margin:0 0 8px"><button class="btn primary" data-act="schul-up">'+I.upload+'PDF hochladen</button></div>';
  if(!l.length)return h+'<div class="emptyline">Noch keine Schulungsunterlagen abgelegt.</div></div>';
  return h+'<div class="kvlist">'+l.map(function(r){
    return '<div class="kvrow"><div class="kvt"><b>'+esc(r.name||'Dokument')+'</b><span>'+esc(fmtDate(isoOf(r.at)))+' · '+schulMB(r)+' MB</span></div>'+
      '<div class="kvact"><button class="btn" data-act="schul-show" data-id="'+esc(r.id)+'">Öffnen</button><button class="linkbtn danger" data-act="schul-del" data-id="'+esc(r.id)+'">Löschen</button></div></div>';
  }).join('')+'</div></div>';
}
function schulOpenList(){
  var l=schulList();
  openDialog('<h2>Schulungsunterlagen</h2>'+(l.length?'<div class="kvlist">'+l.map(function(r){
    return '<div class="kvrow"><div class="kvt"><b>'+esc(r.name||'Dokument')+'</b><span>'+esc(fmtDate(isoOf(r.at)))+' · '+schulMB(r)+' MB</span></div><div class="kvact"><button class="btn primary" data-act="schul-show" data-id="'+esc(r.id)+'">Öffnen</button></div></div>';
  }).join('')+'</div>':'<p class="hint">Noch keine Schulungsunterlagen abgelegt.</p>')+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>',{wide:true});
}
async function schulShow(id){var r=rec(id),dt=r&&await datHolen(r.data);if(dt){closeDialog();infoPdfView({name:r.name,data:dt,search:true})}else toast('Dieses Dokument ist nicht mehr verfügbar.')}
function schulUpload(){
  if(!isAdmin())return;
  var inp=document.createElement('input');inp.type='file';inp.accept='application/pdf,.pdf';inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',async function(){var f=inp.files&&inp.files[0];inp.remove();if(!f)return;
    if(!/pdf$/i.test(f.name)&&f.type!=='application/pdf'){toast('Bitte eine PDF-Datei wählen.');return}
    if(f.size>25*1024*1024){toast('Die Datei ist zu gross (max. 25 MB).');return}
    try{var buf=new Uint8Array(await f.arrayBuffer()),now=Date.now();
      var r={id:'schul_'+now.toString(36)+'_'+Math.floor(Math.random()*1e6).toString(36),kind:'schulung',name:f.name.replace(/\.pdf$/i,''),size:f.size,at:now,by:userName(),data:b64e(buf),createdAt:now,updatedAt:now};
      Store.cases.set(r.id,r);touch(r,{now:true});audit('Schulungsunterlage abgelegt: '+r.name);toast('Schulungsunterlage abgelegt');render();
    }catch(e){console.error(e);toast('Die Datei konnte nicht gespeichert werden.')}
  });
  inp.click();
}
function schulDel(id){var r=rec(id);if(!r||!isAdmin())return;confirmDialog('Schulungsunterlage löschen?','„'+esc(r.name||'Dokument')+'“ wird auf allen Geräten entfernt.','Löschen',function(){delRec(r);audit('Schulungsunterlage gelöscht: '+(r.name||''));render();toast('Gelöscht')},true)}
/* Service- und Wartungsverträge mit Erinnerungen (Block „Verträge und Wartung“ und Übersicht) */
function vertragPlus(iso,m,tag){var p=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||''),y=p?+p[1]:new Date().getFullYear(),mo=p?+p[2]-1:0,dy=+tag||(p?+p[3]:1),mm=mo+(+m||12),yy=y+Math.floor(mm/12),mn=((mm%12)+12)%12,last=new Date(yy,mn+1,0).getDate(),d=Math.min(dy,last);return yy+'-'+('0'+(mn+1)).slice(-2)+'-'+('0'+d).slice(-2)}
function vertragTage(v,heute){var a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v.naechste||''),b=/^(\d{4})-(\d{2})-(\d{2})$/.exec(heute||'');if(!a||!b)return null;return Math.round((Date.UTC(+a[1],+a[2]-1,+a[3])-Date.UTC(+b[1],+b[2]-1,+b[3]))/86400000)}
function vertragStatus(v,heute){if(v.aktiv===false)return 'ende';var t=vertragTage(v,heute);if(t===null)return 'ohne';if(t<0)return 'ueberfaellig';if(t<=(+v.erinnerTage>=0?+v.erinnerTage:30))return 'erinnern';return 'ok'}
function vertragErledigt(v,heute){v.verlauf=(v.verlauf||[]).concat([{datum:heute}]);v.naechste=vertragPlus(heute,v.intervall||12);return v}
function vertraegeHTML(){var heute=todayISO(),ord={ueberfaellig:0,erinnern:1,ohne:2,ok:3,ende:4},lbl={ueberfaellig:'überfällig',erinnern:'bald fällig',ohne:'ohne Termin',ok:'in Ordnung',ende:'beendet'},vs=recs('vertrag').slice();
  vs.sort(function(x,y){var a=ord[vertragStatus(x,heute)],b=ord[vertragStatus(y,heute)];return a!==b?a-b:String(x.naechste||'').localeCompare(String(y.naechste||''))});
  var aktiv=vs.filter(function(v){return vertragStatus(v,heute)!=='ende'}).length;
  var rows=vs.map(function(v){var st=vertragStatus(v,heute),k=rec(v.kundeId),kn=k?kName(k):'–',
    btn=st==='ende'?'<button class="btn sm" data-act="vertrag-wieder" data-id="'+esc(v.id)+'">Wieder aktivieren</button>':'<button class="btn sm primary" data-act="vertrag-erledigt" data-id="'+esc(v.id)+'">Wartung erledigt</button><button class="linkbtn" data-act="vertrag-ende" data-id="'+esc(v.id)+'">Beenden</button>';
    return '<div class="kvrow'+(st==='ueberfaellig'||st==='erinnern'?' due':'')+'"><div class="kvt"><b>'+esc(kn)+' · '+esc(v.bezeichnung||'Vertrag')+'</b><span>'+(v.geraet?esc(v.geraet)+' · ':'')+'alle '+esc(String(v.intervall||12))+' Monate · nächste Wartung '+(v.naechste?esc(fmtDate(v.naechste)):'–')+' · '+lbl[st]+(vertragTerminText(v)?' · '+esc(vertragTerminText(v)):'')+'</span></div><div class="kvact">'+btn+'</div></div>'}).join('');
  var liste='<div class="card"><h2>Wartungsverträge <span class="cnt">'+aktiv+' aktiv</span></h2><p class="hint" style="margin:0 0 8px">Der Mitarbeiter sieht es nach dem Abgleich.'+qh('Der Mitarbeiter ist bei einem Abgleich informiert. Nach „Wartung erledigt“ läuft der nächste Termin ab heute.')+'</p>'+(rows||'<div class="emptyline">Noch keine Wartungsverträge.</div>')+'</div>';
  var kunden=recs('kunde').slice().sort(function(x,y){return String(kName(x)).localeCompare(String(kName(y)))});
  var optK=kunden.map(function(k){return '<option value="'+esc(k.id)+'">'+esc(kName(k))+'</option>'}).join('');
  var neu='<div class="card"><h2>Neuer Wartungsvertrag</h2><div class="grid">'+
    '<label class="fld"><span class="lab">Kunde</span><select id="vfKunde">'+(optK||'<option value="">Noch kein Kunde</option>')+'</select></label>'+
    '<label class="fld"><span class="lab">Bezeichnung</span><input id="vfBez" type="text" placeholder="z. B. Jahreswartung Anlage"></label>'+
    '<label class="fld"><span class="lab">Gerät oder Anlage (optional)</span><input id="vfGeraet" type="text"></label>'+
    '<label class="fld"><span class="lab">Intervall</span><select id="vfIntervall"><option value="3">alle 3 Monate</option><option value="6">alle 6 Monate</option><option value="12" selected>jährlich</option><option value="24">alle 2 Jahre</option></select></label>'+
    '<label class="fld"><span class="lab">Nächste Wartung</span><input id="vfNaechste" type="date" value="'+vertragPlus(heute,12)+'"></label>'+
    '<label class="fld"><span class="lab">Erinnern (Tage vorher)</span><input id="vfErinnern" type="number" step="1" inputmode="numeric" value="30"></label>'+
    '<label class="fld wide"><span class="lab">Notiz (optional)</span><input id="vfNotiz" type="text"></label></div>'+
    '<div class="actions" style="margin-top:12px"><button class="btn primary" data-act="vertrag-neu">Vertrag anlegen</button></div></div>';
  return liste+vertragTerminHTML()+abgleichHTML()+terminVerlaufHTML()+neu}
/* Übersicht für alle: fällige und bald fällige Wartungen (der Mitarbeiter sieht sie beim Abgleich) */
function vertragUebersicht(){var heute=todayISO(),vs=recs('vertrag').filter(function(v){var s=vertragStatus(v,heute);return s==='ueberfaellig'||s==='erinnern'});if(!vs.length)return '';vs.sort(function(x,y){return String(x.naechste||'').localeCompare(String(y.naechste||''))});
  return dsec('Wartungen fällig',vs.length,'<p class="hint" style="margin:0 0 8px">Der Mitarbeiter ist bei einem Abgleich informiert.</p>'+vs.slice(0,40).map(function(v){var k=rec(v.kundeId),st=vertragStatus(v,heute);return '<div class="kvrow'+(st==='ueberfaellig'?' due':'')+'"><div class="kvt"><b>'+esc(k?kName(k):'–')+' · '+esc(v.bezeichnung||'Vertrag')+'</b><span>nächste Wartung '+esc(fmtDate(v.naechste))+(st==='ueberfaellig'?' · überfällig':' · bald fällig')+'</span></div></div>'}).join(''))}
/* Termin aus einem Wartungsvertrag an einen Mitarbeiter vergeben */
function vertragTerminHTML(){var heute=todayISO(),aktive=recs('vertrag').filter(function(v){return v.aktiv!==false}).sort(function(x,y){return String(x.naechste||'').localeCompare(String(y.naechste||''))}),mit=recs('benutzer').filter(function(u){return !u.disabled}).sort(function(x,y){return String(x.name||'').localeCompare(String(y.name||''),'de')});
  var oV=aktive.map(function(v){var k=rec(v.kundeId);return '<option value="'+esc(v.id)+'">'+esc((k?kName(k):'–')+' · '+(v.bezeichnung||'Vertrag'))+'</option>'}).join(''),
      oM=mit.map(function(u){return '<option value="'+esc(u.id)+'">'+esc(u.name||'Mitarbeiter')+'</option>'}).join('');
  return '<div class="card"><h2>Termin vergeben</h2><p class="hint" style="margin:0 0 8px">Schickt dem Mitarbeiter einen Terminvorschlag.'+qh('Schickt dem Mitarbeiter einen Vorschlag. Er nimmt ihn an, wählt einen anderen Termin oder legt selbst fest; erst dann steht der Termin im Kalender.')+'</p><div class="grid">'+
    '<label class="fld"><span class="lab">Vertrag</span><select id="vtVertrag">'+(oV||'<option value="">Kein aktiver Vertrag</option>')+'</select></label>'+
    '<label class="fld"><span class="lab">Mitarbeiter</span><select id="vtMitarbeiter">'+(oM||'<option value="">Kein Mitarbeiter</option>')+'</select></label>'+
    '<label class="fld"><span class="lab">Datum</span><input id="vtDatum" type="date" value="'+esc(aktive[0]&&aktive[0].naechste?aktive[0].naechste:heute)+'"></label>'+
    '<label class="fld"><span class="lab">Uhrzeit</span><input id="vtZeit" type="time" value="08:00"></label><label class="fld wide"><span class="lab"><input id="vtOffen" type="checkbox"> Ohne Datumsvorschlag: der Mitarbeiter legt den Termin selbst fest</span></label></div>'+
    '<div class="actions" style="margin-top:12px"><button class="btn primary" data-act="vertrag-termin">Termin anlegen</button></div></div>'}
/* Löschung nach Aufbewahrungsfrist: Kunden ohne Aktivität seit 20 Jahren; nie bei offenen Vorgängen */
var LOESCH_JAHRE=20,AUFB_JAHRE=LOESCH_JAHRE;   /* Aufbewahrung in dieser App: 20 Jahre (gesetzlich mindestens 10 Jahre, OR 958f) */
/* Letzte Aktivität eines Auftrags: auch Rechnungs- und Zahlungsdatum zählen, damit nichts zu früh gelöscht wird */
function auftLetzte(a){var t=Math.max(a.closedAt||0,a.updatedAt||0,a.createdAt||0),re=a.rechnung;if(re){[re.datum,re.bezahltAm,re.anzahlungAm].forEach(function(d){var x=Date.parse(d||'');if(x>t)t=x});[re.bezahltAt,re.versandAt,re.verrechnetAt].forEach(function(x){if(+x>t)t=+x})}return t}
function auftFristBis(a){return auftLetzte(a)+AUFB_JAHRE*365.25*86400000}
function loeschLetzte(k){var t=Math.max(k.updatedAt||0,k.createdAt||0);recs('auftrag').forEach(function(a){if(a.kundeId===k.id)t=Math.max(t,auftLetzte(a))});recs('vertrag').forEach(function(v){if(v.kundeId===k.id)t=Math.max(t,v.updatedAt||0)});recs('uebersicht').forEach(function(h){if(h.kundeId===k.id)t=Math.max(t,h.updatedAt||0)});recs('vorgang').forEach(function(h){if(h.kundeId===k.id)t=Math.max(t,h.updatedAt||0,h.erledigtAt||0)});return t}
function loeschKandidaten(){var grenze=Date.now()-LOESCH_JAHRE*365.25*86400000;return recs('kunde').map(function(k){var auf=recs('auftrag').filter(function(a){return a.kundeId===k.id}),ids=auf.map(function(a){return a.id});
    var offen=auf.some(function(a){return a.status!=='abgeschlossen'||(!!a.rechnung&&!reBezahlt(a.rechnung))})||recs('vertrag').some(function(v){return v.kundeId===k.id&&v.aktiv!==false})||recs('einsatz').some(function(e){return e.status!=='erledigt'&&ids.indexOf(e.auftragId)>=0})||recs('vorgang').some(function(v){return v.kundeId===k.id&&v.status!=='abgeschlossen'});
    return {k:k,auf:auf,last:loeschLetzte(k),offen:offen}}).filter(function(x){return !x.offen&&x.last>0&&x.last<grenze})}
function loeschCardHTML(){var ks=loeschKandidaten(),summe=ks.reduce(function(s,x){return s+x.auf.length},0);
  var rows=ks.slice(0,60).map(function(x){return '<div class="kvrow"><div class="kvt"><b>'+esc(kName(x.k))+'</b><span>'+'Aufträge: '+x.auf.length+' · letzte Aktivität '+esc(fmtDate(isoOf(x.last)))+'</span></div></div>'}).join('');
  return '<div class="card"><h2>Löschung nach '+LOESCH_JAHRE+' Jahren <span class="cnt">'+ks.length+'</span></h2><p class="hint" style="margin:0 0 8px">Gelöscht werden Kunden, deren letzte Aktivität (Auftrag, Vertrag, Übersicht oder Kundendaten) mehr als '+LOESCH_JAHRE+' Jahre zurückliegt. Kunden mit offenem Auftrag, offener Rechnung oder aktivem Vertrag bleiben. Auch Rechnungs- und Zahlungsdatum zählen als Aktivität. Die Löschung ist endgültig. Die Buchhaltung (Bilanz) wird nie automatisch gelöscht.</p>'+
   (ks.length?'<p class="hint" style="margin:0 0 8px"><span>Kunden</span>: <b class="notr">'+ks.length+'</b> · <span>Aufträge</span>: <b class="notr">'+summe+'</b></p>'+rows+'<div class="actions" style="margin-top:12px"><button class="btn primary" data-act="loesch-vorbereiten">Löschung vorbereiten</button></div>':'<div class="emptyline">Kein Kunde hat die Frist erreicht.</div>')+'</div>'}
function loeschVorbereiten(){var ks=loeschKandidaten();if(!ks.length){toast('Keine Kunden zum Löschen');return}var summe=ks.reduce(function(s,x){return s+x.auf.length},0);
  openDialog('<h2>Endgültig löschen?</h2><p><span>Kunden</span>: <b class="notr">'+ks.length+'</b> · <span>Aufträge</span>: <b class="notr">'+summe+'</b></p><p>Sie werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.</p><label class="fld"><span class="lab">Zur Bestätigung LÖSCHEN eingeben</span><input id="loeschWort" type="text" autocomplete="off"></label><div class="actions"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="loesch-ausfuehren">Endgültig löschen</button></div>')}
async function loeschAusfuehren(){var ks=loeschKandidaten(),n=0,m=0;
  for(var i=0;i<ks.length;i++){var x=ks[i],k=x.k,auf=x.auf,ids=auf.map(function(a){return a.id});
    var es=recs('einsatz').filter(function(e){return ids.indexOf(e.auftragId)>=0}),ue=recs('uebersicht').filter(function(h){return h.kundeId===k.id}),vt=recs('vertrag').filter(function(v){return v.kundeId===k.id}),ml=recs('mailout').filter(function(q){return q.kundeId===k.id}),vg=recs('vorgang').filter(function(v){return v.kundeId===k.id}),vn=recs('vgnotiz').filter(function(n){return vg.some(function(v){return v.id===n.vorgangId})});
    var te=recs('terminereignis').filter(function(x){return ids.indexOf(x.auftragId)>=0||es.some(function(e){return e.id===x.einsatzId})});
    var alle=es.concat(te,auf,ue,vt,ml,vg,vn,[k]);
    for(var j=0;j<alle.length;j++)await adminDel(alle[j]);
    n++;m+=auf.length}
  audit('Löschung nach '+LOESCH_JAHRE+' Jahren: '+n+' Kunde(n), '+m+' Auftrag/Aufträge endgültig gelöscht');
  toast(n?'Gelöschte Kunden: '+n:'Nichts zu löschen');stay()}
/* ---- Termine: Vorschläge des Admins, Auswahl durch den Mitarbeitenden, Verlauf (Rückkopplung) ---- */
/* Konflikt: anderer eigener, festgelegter Termin (nicht erledigt) am gleichen Tag und zur gleichen Uhrzeit */
function konfliktNamen(e,datum,zeit){var others=recs('einsatz').filter(function(o){return o.id!==e.id&&o.status!=='erledigt'&&!!o.zugewiesen&&o.zugewiesen===e.zugewiesen&&!!o.termin&&!!o.termin.datum&&o.termin.datum===datum&&(o.termin.zeit||'')===(zeit||'')});return others.map(function(o){var a=rec(o.auftragId),k=a?rec(a.kundeId):null;return k?kName(k):'einem anderen Auftrag'}).join(', ')}
function terminKonfliktText(e,datum,zeit){var n=konfliktNamen(e,datum,zeit);return n?'Konflikt mit '+n+' am '+fmtDate(datum)+' um '+zeit:''}

/* Verlaufseintrag: unveränderlicher Datensatz, damit sich Admin und Mitarbeitende nicht überschreiben */
function terminEreignis(e,typ,datum,zeit,konflikt){return newRec('terminereignis',{einsatzId:e.id,auftragId:e.auftragId||null,typ:typ,datum:datum||null,zeit:zeit||null,konflikt:konflikt||'',von:userName(),vonId:(Auth.user&&Auth.user.id)||'',am:Date.now()})}
/* mod: 'vorschlag' (annehmen), 'verschoben' (anderen Termin nehmen), 'selbst' (selbst festlegen). Ohne Konflikt wird eingetragen; mit Konflikt nicht. */
function terminWaehlen(e,datum,zeit,mod){var konf=terminKonfliktText(e,datum,zeit),typ=mod==='vorschlag'?'angenommen':(mod==='verschoben'?'verschoben':'selbst festgelegt');
  if(!konf){e.termin={datum:datum,zeit:zeit};e.vorschlag=null;e.konflikt=null;touch(e,{keepStatus:true});terminEreignis(e,typ,datum,zeit,'');toast('Termin eingetragen');stay();return}
  /* Konflikt: nichts wird eingetragen, der bestehende Termin bleibt unverändert. Ein offener Vorschlag wird gespeichert und steht auf der Startseite unter „Konflikte“. */
  terminEreignis(e,'Konflikt',datum,zeit,konf);
  var offen=!(e.termin&&e.termin.datum),namen=konfliktNamen(e,datum,zeit);
  if(offen){e.konflikt={datum:datum,zeit:zeit,mit:namen,am:Date.now()};touch(e,{keepStatus:true})}
  stay();
  openDialog('<h2>Konflikt - Zeit hat bereits einen Termin</h2><p>Am '+esc(fmtDate(datum))+' um '+esc(zeit)+' hast du schon einen Termin ('+esc(namen)+'). Der bestehende Termin bleibt unverändert.'+(offen?' Der Vorschlag steht jetzt unter „Konflikte“ auf der Startseite. Wähle dort eine andere Zeit.':' Wähle eine andere Zeit.')+'</p><div class="actions" style="margin-top:12px"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>')}
function terminWaehlenDialog(e,mod){var t=(mod!=='verschoben'||!e.termin)?(e.vorschlag||e.termin||{}):e.termin,titel=mod==='verschoben'?'Anderen Termin wählen':'Termin selbst festlegen';
  openDialog('<h2>'+titel+'</h2><p class="hint" style="margin:0 0 8px">Der Termin wird nur eingetragen, wenn kein Konflikt besteht.</p><div class="grid"><label class="fld"><span class="lab">Datum</span><input id="tbDatum" type="date" value="'+esc(t.datum||todayISO())+'"></label><label class="fld"><span class="lab">Uhrzeit</span><input id="tbZeit" type="time" value="'+esc(t.zeit||'08:00')+'"></label></div><div class="actions" style="margin-top:12px"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="termin-eintragen" data-id="'+esc(e.id)+'" data-mod="'+esc(mod)+'">Eintragen</button></div>')}
function terminLoeschen(e){confirmDialog('Termin löschen?','Der Termin verschwindet aus deinem Kalender. Der Auftrag bleibt bestehen. Der Admin sieht die Löschung beim nächsten Abgleich.','Löschen',function(){terminEreignis(e,'gelöscht',e.termin&&e.termin.datum,e.termin&&e.termin.zeit,'');var tomb={id:e.id,kind:'einsatz',deleted:true,updatedAt:Math.max(Date.now(),(e.updatedAt||0)+1)};Store.cases.set(e.id,tomb);Local.put(tomb);updateSyncBtns();toast('Termin gelöscht');stay()},true)}
/* Vorschläge für den angemeldeten Mitarbeitenden: noch nicht im Kalender */
function vorschlaegeListe(){var uid=Auth.user&&Auth.user.id;if(!uid)return [];return recs('einsatz').filter(function(e){return sgHat(e,uid)&&e.status!=='erledigt'&&!(e.termin&&e.termin.datum)&&!(e.konflikt&&e.konflikt.datum)}).sort(function(x,y){var a=(x.vorschlag&&x.vorschlag.datum)||'9999',b=(y.vorschlag&&y.vorschlag.datum)||'9999';return a<b?-1:a>b?1:0})}
function konfliktListe(){var uid=Auth.user&&Auth.user.id;if(!uid)return [];return recs('einsatz').filter(function(e){return sgHat(e,uid)&&e.status!=='erledigt'&&!(e.termin&&e.termin.datum)&&!!(e.konflikt&&e.konflikt.datum)}).sort(function(x,y){var a=x.konflikt.datum+' '+(x.konflikt.zeit||''),b=y.konflikt.datum+' '+(y.konflikt.zeit||'');return a<b?-1:a>b?1:0})}
function konfliktZeile(e){var a=rec(e.auftragId),k=a?rec(a.kundeId):null;return '<div class="kvrow"><div class="kvt"><b>'+esc(k?kName(k):'–')+' · '+esc(a&&a.anfrage&&a.anfrage.text?a.anfrage.text:'Wartung')+'</b><span>'+esc('Vorschlag '+fmtDate(e.konflikt.datum)+' '+(e.konflikt.zeit||'')+' – Zeit hat bereits einen Termin'+(e.konflikt.mit?' ('+e.konflikt.mit+')':''))+'</span></div><div class="kvact"><button class="btn sm primary" data-act="termin-waehlen" data-mod="selbst" data-id="'+esc(e.id)+'">Selbst festlegen</button><button class="linkbtn" data-act="termin-waehlen" data-mod="verschoben" data-id="'+esc(e.id)+'">Anderer Termin nehmen</button></div></div>'}
function vorschlagText(e){return (e.vorschlag&&e.vorschlag.datum)?'Vorschlag: '+fmtDate(e.vorschlag.datum)+' '+(e.vorschlag.zeit||'')+' (von '+(e.vorschlag.von||'Admin')+')':'Termin offen: bitte selbst festlegen'}
function vorschlaegeHTML(){var ks=konfliktListe(),vs=vorschlaegeListe();var kh=ks.length?'<section class="dsec red"><h2>Konflikte <span class="cnt">'+ks.length+'</span></h2><p class="hint" style="margin:0 0 8px">Diese Zeiten sind schon belegt. Wähle eine andere Zeit.</p>'+ks.slice(0,20).map(konfliktZeile).join('')+'</section>':'';if(!vs.length)return kh;return kh+'<section class="dsec gold"><h2>Neue Vorschläge <span class="cnt">'+vs.length+'</span></h2><p class="hint" style="margin:0 0 8px">Noch nicht im Kalender: bitte annehmen oder ändern.'+qh('Diese Termine sind noch nicht im Kalender. Wähle: annehmen, anderen Termin nehmen oder selbst festlegen.')+'</p>'+vs.slice(0,20).map(function(e){var a=rec(e.auftragId),k=a?rec(a.kundeId):null,hat=!!(e.vorschlag&&e.vorschlag.datum);return '<div class="kvrow"><div class="kvt"><b>'+esc(k?kName(k):'–')+' · '+esc(a&&a.anfrage&&a.anfrage.text?a.anfrage.text:'Wartung')+'</b><span>'+esc(vorschlagText(e))+'</span></div><div class="kvact">'+(hat?'<button class="btn sm primary" data-act="vorschlag-annehmen" data-id="'+esc(e.id)+'">Annehmen</button><button class="linkbtn" data-act="termin-waehlen" data-mod="verschoben" data-id="'+esc(e.id)+'">Anderen Termin nehmen</button>':'')+'<button class="linkbtn" data-act="termin-waehlen" data-mod="selbst" data-id="'+esc(e.id)+'">Selbst festlegen</button></div></div>'}).join('')+'</section>'}
/* Festgelegte Termine des Mitarbeitenden (im Kalender) */
function meineTermineHTML(){var uid=Auth.user&&Auth.user.id;if(!uid)return '';var es=recs('einsatz').filter(function(e){return sgHat(e,uid)&&e.status!=='erledigt'&&!!(e.termin&&e.termin.datum)});if(!es.length)return '';es.sort(function(x,y){return (terminTs(x)||0)-(terminTs(y)||0)});
  return '<section class="dsec"><h2>Meine Termine im Kalender <span class="cnt">'+es.length+'</span></h2>'+es.slice(0,30).map(function(e){var a=rec(e.auftragId),k=a?rec(a.kundeId):null;return '<div class="kvrow"><div class="kvt"><b>'+esc(k?kName(k):'–')+' · '+esc(a&&a.anfrage&&a.anfrage.text?a.anfrage.text:'Wartung')+'</b><span>'+esc(terminLabel(e))+'</span></div><div class="kvact"><button class="linkbtn" data-act="termin-waehlen" data-mod="verschoben" data-id="'+esc(e.id)+'">Verschieben</button><button class="linkbtn" data-act="termin-loeschen" data-id="'+esc(e.id)+'">Löschen</button></div></div>'}).join('')+'</section>'}
/* Admin: Verlauf der Termine (alle Ereignisse, auch die der Mitarbeitenden) */
function terminVerlaufHTML(){var ev=recs('terminereignis').sort(function(x,y){return (y.am||0)-(x.am||0)}).slice(0,40);
  return '<div class="card"><h2>Verlauf der Termine <span class="cnt">'+ev.length+'</span></h2>'+(ev.length?ev.map(function(r){var e=rec(r.einsatzId),a=e?rec(e.auftragId):null,k=a?rec(a.kundeId):null,m=rec(r.vonId)||{};return '<div class="kvrow'+(/Konflikt/.test(r.typ||'')?' due':'')+'"><div class="kvt"><b>'+esc(k?kName(k):'–')+' · '+esc(a&&a.anfrage&&a.anfrage.text?a.anfrage.text:'Wartung')+'</b><span>'+esc(r.typ||'')+(r.datum?': '+esc(fmtDate(r.datum))+' '+esc(r.zeit||''):'')+(r.konflikt?' · '+esc(r.konflikt):'')+' · '+esc(r.von||m.name||'')+' · '+esc(r.am?fmtStamp(r.am):'')+'</span></div></div>'}).join(''):'<div class="emptyline">Noch kein Verlauf.</div>')+'</div>'}
/* Admin: Export je Mitarbeitenden – nur dessen Termine, dessen Kunden und Aufträge, Verlauf und Löschungen */
function exportFilterMitarbeiter(uid){var eids={},aids={},kids={};recs('einsatz').forEach(function(e){if(sgHat(e,uid)){eids[e.id]=1;aids[e.auftragId]=1}});recs('auftrag').forEach(function(a){if(aids[a.id])kids[a.kundeId]=1});var vids={};recs('vorgang').forEach(function(v){if(v.zugewiesen===uid){vids[v.id]=1;kids[v.kundeId]=1}});return function(c){if(c.kind==='vorgang')return !!vids[c.id];if(c.kind==='vgnotiz')return !!vids[c.vorgangId];if(c.kind==='einsatz')return !!eids[c.id];if(c.kind==='auftrag')return !!aids[c.id];if(c.kind==='kunde')return !!kids[c.id];if(c.kind==='terminereignis')return !!eids[c.einsatzId];return false}}
/* Admin: Termin aus einem Wartungsvertrag als Vorschlag (oder offen) an einen Mitarbeitenden */
function vertragTerminText(v){var e=v.auftragId?recs('einsatz').filter(function(x){return x.auftragId===v.auftragId&&x.status!=='erledigt'})[0]:null;if(!e)return '';var mu=e.zugewiesen&&rec(e.zugewiesen)?(rec(e.zugewiesen).name||''):'';
  if(e.termin&&e.termin.datum)return 'Termin '+fmtDate(e.termin.datum)+' '+(e.termin.zeit||'')+' im Kalender'+(mu?' ('+mu+')':'');
  if(e.vorschlag&&e.vorschlag.datum)return 'Vorschlag '+fmtDate(e.vorschlag.datum)+' '+(e.vorschlag.zeit||'')+' offen'+(mu?' ('+mu+')':'')+(e.konflikt&&e.konflikt.datum?' · Konflikt: Zeit hat bereits einen Termin':'');return 'Termin offen'}
function mitarbeiterOptionen(){return recs('benutzer').filter(function(u){return !u.disabled&&u.role!=='admin'}).sort(function(x,y){return String(x.name||'').localeCompare(String(y.name||''),'de')}).map(function(u){return '<option value="'+esc(u.id)+'">'+esc(u.name||'Mitarbeiter')+'</option>'}).join('')||'<option value="">Kein Mitarbeiter</option>'}
function abgleichHTML(){return '<div class="card"><h2>Abgleich mit Mitarbeitenden</h2><p class="hint" style="margin:0 0 8px">Nur die Termine dieser Person.'+qh('Die Datei Abgleich_….txt teilen oder speichern, den Begleittext im eigenen Mailprogramm schreiben.')+'</p><div class="grid"><label class="fld"><span class="lab">Mitarbeiter</span><select id="abgMit">'+mitarbeiterOptionen()+'</select></label></div><div class="actions" style="margin-top:12px"><button class="btn primary" data-act="abg-export">Export teilen oder speichern</button></div></div>'}
/* Konflikt: gleicher Mitarbeitender und gleiche Uhrzeit. Überschneidungen mit anderer Startzeit sind erlaubt. */
function terminBelegt(uid,datum,zeit,ausser){return recs('einsatz').some(function(o){return o!==ausser&&sgHat(o,uid)&&o.status!=='erledigt'&&!!o.termin&&!!o.termin.datum&&o.termin.datum===datum&&(o.termin.zeit||'')===(zeit||'')})}
/* Admin: Vorschlag nur anlegen, wenn die Uhrzeit beim Mitarbeitenden frei ist (fester Termin oder anderer Vorschlag) */
function vorschlagKonflikt(uid,datum,zeit){return terminBelegt(uid,datum,zeit,null)||recs('einsatz').some(function(o){return sgHat(o,uid)&&o.status!=='erledigt'&&!!o.vorschlag&&!!o.vorschlag.datum&&o.vorschlag.datum===datum&&(o.vorschlag.zeit||'')===(zeit||'')})}
function adminHTML(){
  if(!isAdmin())return '<div class="empty"><h2>Nur für den Admin</h2></div>';
  var kz=kennzahlen(),fg=recs('auftrag').filter(fgOffen),ka=recs('kunde').filter(function(k){return k.aend&&k.aend.f&&Object.keys(k.aend.f).length}),mn=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'][new Date().getMonth()];
  var h='<p class="hint" style="margin:0 0 16px">Benutzer, Geräte und Exporte.'+qh('Admin-Entscheide sind digital unterschrieben und werden auf jedem Gerät geprüft.')+'</p>';
  if(Alarm.list().length)h+='<div class="alarmbox"><b>⚠ Sicherheitswarnung vorhanden.</b> <button class="linkbtn inline" data-act="alarm-show">Details ansehen</button></div>';
  var offen=admOffenState();
  var hHead=h;
  /* Rechnungen (abzurechnen + Zahlung offen) */
  var _rd=dashData();
  var sR=h.length;
  h+='<div class="card"><h2>Rechnungswesen <span class="cnt">'+_rd.rech.length+'</span></h2>'+
    '<p class="hint" style="margin:0 0 10px">Abgeschlossene Aufträge, die noch abgerechnet werden müssen. Antippen öffnet die Rechnung zum Bearbeiten, Verschicken oder für „keine Rechnung nötig".</p>'+
    (_rd.rech.length?'<div class="menu">'+_rd.rech.slice(0,40).map(function(a){var t=a.rechnung&&a.rechnung.positionen?totals(a.rechnung).total:totals({positionen:quellZeilen(a)}).total;return '<button data-act="open-rech" data-id="'+esc(a.id)+'">'+I.invoice+'<div>'+esc(kShort(kundeOf(a)))+(a.nr?' · '+esc(a.nr):'')+'<span>abgeschlossen '+esc(fmtDate(isoOf(a.closedAt)))+' · CHF '+chf(t)+'</span></div></button>'}).join('')+'</div>':'<p class="hint" style="margin:0 0 6px">Alles abgerechnet – nichts offen.</p>')+
    (_rd.zahlung.length?'<p class="hint" style="margin:10px 0 0">Verschickt, Zahlung noch offen: '+_rd.zahlung.length+'</p>':'')+
    '<div class="actions"><button class="btn" data-act="nav" data-t="rech">Ganzer Rechnungen-Bereich</button></div></div>';
  var cRech=h.slice(sR);
  var cKv=kvNachfassenHTML();
  /* Kennzahlen */
  var cZahl=zahlCardHTML();
  var sU=h.length;
  h+='<div class="card"><h2>Umsatz und Übersicht</h2><div class="kzgrid">'+
    '<div><span>Bezahlt im '+mn+'</span><b>CHF '+chf(kz.bezM)+'</b></div><div><span>Bezahlt '+new Date().getFullYear()+'</span><b>CHF '+chf(kz.bezJ)+'</b></div>'+
    '<div><span>Verrechnet '+new Date().getFullYear()+'</span><b>CHF '+chf(kz.versJ)+'</b></div><div><span>Offene Forderungen ('+kz.offenN+')</span><b>CHF '+chf(kz.offen)+'</b></div>'+
    '<div class="'+(kz.ueberN?'red':'')+'"><span>Davon überfällig ('+kz.ueberN+')</span><b>CHF '+chf(kz.ueber)+'</b></div><div><span>Offene Aufträge</span><b>'+kz.auf+'</b></div>'+
    '<div><span>Erste Übersichten offen</span><b>'+kz.eu+'</b></div><div><span>Archiviert</span><b>'+kz.arch+'</b></div></div>'+
    '<p class="hint" style="margin:10px 0 0">Beträge inkl. MWST. Bezahlt: nach Zahlungsdatum. Verrechnet: nach erstem Versand.</p></div>';
  /* Benutzer */
  var cUms=h.slice(sU);
  var cSteuer=steuerHTML();
  var sB=h.length;
  h+='<div class="card" id="admUsers"><h2>Benutzer <span class="cnt">'+benutzer().length+'</span></h2><div id="admUserList"><p class="wait">Wird geladen …</p></div>'+
    '<div class="actions"><button class="btn primary" data-act="u-new">'+I.plus+'Benutzer hinzufügen</button></div></div>';
  var cBen=h.slice(sB);
  /* Geräte */
  var sG=h.length;
  h+='<div class="card"><h2>Geräte und Abgleich</h2><p class="sub">Dieses Gerät: <b>'+esc(Dev.label())+'</b> · Browser: <b>'+esc(browserName())+'</b> <button class="linkbtn inline" data-act="dev-rename">Name / Nr. ändern</button></p>'+
    (primaryId()?'<div class="note '+(isPrimary()?'':'gold')+'" style="margin:0 0 10px">'+
        (isPrimary()?'<b>Dieses Gerät ist das Hauptgerät (Gerät 1).</b> Letztes Backup: '+(lastExportAt()?'<span>'+esc(fmtStamp(lastExportAt()))+'</span>'+(daysSince(lastExportAt())>1?' ('+daysSince(lastExportAt())+' Tage her)':''):'noch keine')+'.'+(aubAn()?'':' Bitte mindestens 1x pro Woche ein Backup erstellen.'):
          '<b>Dieses Gerät ist '+(isPrimary()?'':(Dev.num()?'Gerät '+Dev.num()+', ':'')+'nicht das Hauptgerät. ')+'</b><b>Hauptgerät (Gerät 1): „'+esc(primaryName())+'“.</b> Letzter Abgleich damit: '+(daysSincePrimarySync()<9999?vorTagen(daysSincePrimarySync()):'noch nie')+'. Bitte mindestens 1x pro Woche damit abgleichen.')+'</div>':'')+
    (primaryId()?exbInfoHTML().replace('style="margin:10px 0 0"','style="margin:0 0 10px"'):'')+'<div class="actions" style="margin:0 0 10px">'+(primaryId()?'':'<button class="btn" data-act="primary-set">Dieses Gerät als Gerät 1 festlegen</button>')+(maxAdminDevices()>=2&&!primaryId2()&&primaryId()!==Dev.id()?'<button class="btn" data-act="primary-set-2">Dieses Gerät als Gerät 2 festlegen</button>':'')+(isPrimary()?'<button class="btn primary" data-act="backup-now">'+I.json+'Backup erstellen</button>':'')+'</div>'+
    '<p class="hint" style="margin:0 0 8px">Die Daten liegen in diesem Browser.'+qh('Neue Versionen im gleichen Browser und vom gleichen Ort aus öffnen, sonst wirkt die App leer.')+'</p>'+syncLogHTML()+
    '<div class="actions"><button class="btn primary" data-act="sync">'+I.sync+'Abgleichen</button><button class="btn" data-act="invite">'+I.key+'Neuer Mitarbeiter einrichten</button><button class="btn" data-act="app-upd">'+I.upload+'Neue Version installieren</button></div>'+
    '<p class="hint" style="margin:8px 0 0">Neue Mitarbeiter kommen per Einladung dazu.'+qh('Neue Mitarbeiter kommen per Einladung (Einladung_….txt oder QR-Code) dazu. Danach auf dem neuen Gerät die Benutzer freigeben, die es nutzen dürfen.')+'</p></div>';
  var cGer=admGerHTML();
  /* Archiv und Daten */
  var archN=recs('auftrag').filter(function(a){return a.archiviert}).length,archBar=recs('auftrag').filter(function(a){return !a.archiviert&&a.status==='abgeschlossen'&&reBezahlt(a.rechnung)&&!fgOffen(a)}).length;
  var sA=h.length;
  h+='<div class="card"><h2>Archiv</h2><p class="hint" style="margin:0 0 8px">Archivierte Aufträge: '+archN+'. Bezahlt und abgeschlossen, aber noch nicht archiviert: '+archBar+'.</p><div class="actions"><button class="btn" data-act="arch-open">Archiv öffnen</button>'+(archBar?'<button class="btn" data-act="arch-paid">Alle bezahlten archivieren</button>':'')+'</div></div>';
  var cArch=h.slice(sA);
  var sP=h.length;
  h+='<div class="card"><h2>Produkte</h2><p class="hint" style="margin:0 0 8px">Katalog, Ersatzteilliste und Standardkatalog.</p><div class="menu">'+
    '<button data-act="nav" data-t="katalog">'+I.box+'<div>Katalog<span>Produkte, Dienstleistungen und Listenpreise</span></div></button>'+
    '<button data-act="et-import">'+I.box+'<div>Ersatzteilliste<span>'+(ersatzteile().length?ersatzteile().length+' Ersatzteile · verwalten oder importieren':'Noch keine Ersatzteile · importieren')+'</span></div></button>'+
    stdPendingHTML()+'<button data-act="kat-reset">'+I.box+'<div>Standardkatalog wiederherstellen<span>Eigene Produkte und geänderte Preise gehen verloren</span></div></button></div></div>';
  var cProd=h.slice(sP);
  var sD=h.length;
  h+='<div class="card"><h2>Daten</h2><div class="menu">'+
    '<button data-act="export-total">'+I.json+'<div>Totalexport (ZIP)<span>Totalexport_….zip · Alle Kunden, Formulare und Rechnungen als Ordner, Daten als Excel, plus Restposten. Unverschlüsselt.</span></div></button>'+
    '<button data-act="export-ordner">'+I.json+'<div>Ordner-Backup (komplett)<span>Ordner-Backup_… · Backup, Kunden und Bilanz in einer Ordnerstruktur, damit nach einem Totalverlust weitergearbeitet werden kann</span></div></button>'+
    (ordFsa()?'<button data-act="ord-check">'+I.json+'<div>Backup-Ordner prüfen<span>Prüfsummen aller Dateien nachrechnen</span></div></button>':'')+
    '<button data-act="export-json">'+I.json+'<div>Backup erstellen<span>Backup_….json · '+(typeof nfBereit==='function'&&nfBereit()?'alles in einer Datei, genügt zum Wiederherstellen':nfcBereit()?'alles in einer Datei, öffnet mit deinem Wiederherstellungscode':'alle Daten, verschlüsselt')+'</span></div></button>'+
    '<button data-act="import">'+I.upload+'<div>Backup einpflegen<span>Backup_….json übernehmen</span></div></button>'+
    '<button data-act="export-csv">'+I.table+'<div>Auftragsliste als Tabelle<span>AUF_….csv · für Excel, unverschlüsselt</span></div></button>'+
    '<button data-act="kimp">'+I.upload+'<div>Kundenkartei importieren<span>CSV, Excel oder vCard</span></div></button>'+
        '<button data-act="sec-pdf">'+I.pdf+'<div>Sicherheits-Merkblatt (PDF)<span>Anmeldung, Abgleich, Spezialfunktionen – vertraulich</span></div></button>'+
    '</div></div>';
  var cDaten=h.slice(sD);
  /* Info-PDF (Kunden-Info) */
  var _ip=infoPdfItems();
  var sI=h.length;
  h+='<div class="card"><h2>Kunden-Info (PDF)</h2><p class="hint" style="margin:0 0 12px">Ein oder mehrere PDFs im Querformat, die man dem Kunden zeigen kann. Für alle abrufbar unter «Mehr › Kunden-Info» und wird mit abgeglichen. Am besten ein PDF unter 8 MB.</p>'+
    (_ip.length?'<div class="menu">'+_ip.map(function(it){return '<button data-act="info-show" data-id="'+esc(it.id)+'">'+I.pdf+'<div>'+esc(it.name||'Info')+'<span>Hinzugefügt '+esc(fmtDate(isoOf(it.at)))+' · tippen zum Ansehen</span></div><span class="linkbtn danger infodel" data-act="info-del" data-id="'+esc(it.id)+'">Löschen</span></button>'}).join('')+'</div>':'<p class="hint" style="margin:0 0 12px">Noch kein Info-PDF hinterlegt.</p>')+
    '<div class="menu" style="margin-top:10px"><button data-act="info-upload">'+I.upload+'<div>Info-PDFs hochladen<span>Ein oder mehrere PDFs wählen</span></div></button></div></div>';
  var cInfo=h.slice(sI);
  var cSchul=schulCard();
  /* Firmeneinstellungen (nur Admin) */
  var cSet=adminSettingsHTML();
  /* Protokoll */
  var pr=(Store.cases.get('protokoll')||{}).items||[];
  var sPr=h.length;
  h+='<div class="card"><h2>Protokoll <span class="cnt">'+pr.length+'</span></h2><div class="protlist">'+(pr.length?pr.slice(-40).reverse().map(function(x){return '<div><span>'+esc(fmtStamp(x.at))+'</span> <b>'+esc(x.by||'')+'</b> · '+esc(x.t)+(x.dev?' <small>(<span>'+esc(x.dev)+'</span>)</small>':'')+'</div>'}).join(''):'<div class="emptyline">Noch keine Einträge.</div>')+'</div></div>';
  var cProt=h.slice(sPr);
  var sK=h.length;
  h+='<div class="card"><h2>Mein Admin-Konto</h2><p class="hint" style="margin:0">Dein Passwort, der Wiederherstellungscode und das Abmelden sind unter <button class="linkbtn inline" data-act="profil">Einstellungen → Mein Profil</button>.</p></div>';
  var cKonto=h.slice(sK);
  var cAusk=datenschutzCardHTML();
  var cVertr=vertraegeHTML(),cLoesch=loeschCardHTML(),cNews=newsletterAdminHTML(),nlZ=newsletterZahlen(),_offN=recs('auftrag').filter(function(a){return !a.archiviert&&a.status!=='abgeschlossen'}).length;
  return admTilesHTML(hHead.replace(/^<p class="hint"[^>]*>Hier werden[^<]*<\/p>/,''),[
    {id:'benutzer',dir:'ma',t:'Benutzer',ic:'users',html:cBen,s:(function(n){return n+(n===1?' Person':' Personen')+', mit Kürzel'})(benutzer().length)},
    {id:'mitarbeiter',dir:'ma',t:'Arbeitszeit',ic:'clock',html:e2ArbeitszeitFirmaHTML()+maParamHTML(),s:'Wochenstunden, Ferien, Arbeitstage'},
    {id:'personen',dir:'ma',t:'Übersicht pro Person',ic:'table',html:S.admSub==='personen'?personenHTML():'',s:'Aufträge, Stunden und Umsatz pro Person'},
    {id:'schulung',dir:'ma',t:'Schulungsunterlagen',ic:'pdf',html:cSchul+anlCardHTML(),s:'Unterlagen und Anleitung zur App'},
    {id:'offene',dir:'auf',t:'Offene Aufträge',ic:'clip',html:S.admSub==='offene'?offeneAuftraegeHTML():'',n:_offN,s:_offN+' offen, mit Abgleich-Hinweis'},
    {id:'bestellliste',dir:'auf',t:'Bestellliste',ic:'box',html:vgBestelllisteHTML(),n:vgOffenCount()||0,s:'Zu bestellen, bestellt, kommt am'},
    {id:'vertraege',dir:'auf',t:'Wartungsverträge',ic:'wrench',html:cVertr,s:'Verträge, Erinnerungen, neuer Vertrag'},
    {id:'kundeninfo',dir:'kun',t:'Kunden-Info',ic:'pdf',html:cInfo,s:_ip.length?_ip.length+' Info-PDF':'Info-PDFs für Kunden'},
    {id:'newsletter',dir:'kun',t:'Newsletter',ic:'mail',html:cNews,s:nlZ.an.length+' angemeldet, '+nlZ.no.length+' noch nicht'},
    {id:'rechnungswesen',dir:'rw',t:'Rechnungen & Zahlungen',ic:'invoice',html:cRech+cKv+cZahl,n:_rd.rech.length||0,s:'Abrechnen, Offerten, Zahlungen'},
    {id:'preise',dir:'rw',t:'Preise',ic:'sliders',html:kvGebCardHTML()+anfOrteCardHTML()+vkSetCardHTML()+e2EuroCardHTML(),s:'Ansätze, KV-Gebühr, Anfahrt, Rabatt'},
    {id:'bilanz',dir:'fin',t:'Bilanz',ic:'grid',html:'',s:'Kontenplan, Buchungen, Jahresabschluss'},
    {id:'finanzen',dir:'fin',t:'Umsatz & Steuern',ic:'table',html:cUms+cSteuer,s:'Kennzahlen, MWST'},
    {id:'firma',dir:'fin',t:'Firma',ic:'home',html:cSet,s:'Absender, MWST, IBAN'},{id:'sprache',t:'Sprache & Währung',ic:'sliders',html:sprCardHTML(),s:'Sprache des Geräts, Währung der Firma'},{id:'umzug',dir:'fin',t:'Umzug',ic:'map',html:umzugCardHTML(),s:umzugUntertitel()},
    {id:'daten',dir:'dat',t:'Backup, Export & Archiv',ic:'db',html:cDaten+cArch+cAusk+fnLegendHTML(),s:'Backup, Export, Archiv, Dateinamen'},
    {id:'loeschen',dir:'dat',t:'Aufbewahrung',ic:'trash',html:cLoesch,s:'Löschung nach 20 Jahren'},
    {id:'protokoll',dir:'dat',t:'Protokoll',ic:'doc',s:pr.length+' Einträge'},
    {id:'geraete',t:'Abgleich & Geräte',ic:'sync',html:cGer,s:'Abgleich, Hauptgerät, neue Version'},
    {id:'produkte',t:'Produktebearbeitung',ic:'box',html:cProd,s:'Katalog und Ersatzteile bearbeiten'},
    {id:'auswertung',t:'Auswertung',ic:'table',html:S.admSub==='auswertung'?auswertungHTML():'',s:'Monat und Jahr, Art und Standort, Grafik'},
    {id:'codes',t:'Codes',ic:'key',html:S.admSub==='codes'?codesHTML():'',s:'Generalschlüssel, Wiederherstellungsschlüssel'}]);
}
function adminSettingsHTML(){var s=settings();
  function inp(k,l,type,step,hint){return '<label class="fld"><span class="lab">'+l+'</span><input data-set="'+k+'" type="'+(type||'text')+'" value="'+esc(s[k])+'"'+(typeof BUERO_SET!=='undefined'&&BUERO_SET.indexOf(k)>=0&&!isAdmin()?' disabled':'')+(step?' step="'+step+'" inputmode="decimal"':'')+(type==='email'?' inputmode="email" autocapitalize="off" spellcheck="false"':'')+'>'+(hint?'<span class="fhint">'+hint+'</span>':'')+'</label>'}
  var ib=String(s.iban||'').replace(/\s/g,''),ibOk=ib.length>=15||!!bankText(s),adr=[((s.kStrasse||'')+' '+(s.kHausnr||'')).trim(),((s.kPlz||'')+' '+(s.kOrt||'')).trim()].filter(Boolean).join(', ');
  var sum='<span class="fsum-t"><span class="fsum-h">'+esc(s.firma||'Firma')+'</span>'+(adr?'<span class="fsum-l">'+esc(adr)+(s.telefon?' · '+esc(s.telefon):'')+'</span>':'')+'<span class="fsum-l">MWST '+esc(String(s.mwst))+' %'+(s.uid?' · UID '+esc(s.uid):'')+' · '+(ibOk?'IBAN …'+esc(ib.slice(-4)):'<b style="color:var(--warn)">IBAN fehlt</b>')+'</span></span>';
  return '<details class="card fset"><summary><span>'+sum+'</span><span class="fbtn">Bearbeiten</span></summary><div class="fedit">'+
    '<h3 class="sub3">MWST, Absender und QR-Zahlteil</h3><p class="hint" style="margin:0 0 6px">Nur der Admin ändert diese Angaben.'+qh('Nur der Admin ändert das; es gilt nach dem Abgleich überall. Adresse getrennt erfassen (Strasse, Nummer, PLZ, Ort). Ohne gültige IBAN fehlt der QR-Zahlteil.')+'</p><div class="grid">'+
    inp('mwst','MWST-Satz (%)','number','0.1','Gilt für alle neuen Berechnungen. Bereits erstellte PDFs behalten ihren Satz.')+inp('uid',+s.mwst>0?'MWST-Nr. (UID)':'Steuernummer oder UID')+(+s.mwst>0?'':inp('mwstHinweis','Satz auf Rechnungen ohne MWST','','','Je nach Land Pflicht, zum Beispiel für Kleinunternehmer.'))+
    inp('firma','Firma')+inp('firmaZeile','Zeile unter dem Firmennamen (optional)')+inp('kStrasse','Strasse')+inp('kHausnr','Nummer')+inp('kPlz','PLZ')+inp('kOrt','Ort')+inp('telefon','Telefon')+
    inp('antwortMail','Geschäfts-E-Mail (wenn im Profil keine steht)','email','','Wird nur gespeichert, wenn die Adresse gültig ist.')+inp('web','Webseite (optional)')+inp('adresse2','Zweite Adresse (Fusszeile, optional)')+'</div>'+
    '<label class="fld wide" style="margin-top:12px"><span class="lab">'+ibanLab()+'</span><input data-set="iban" id="setIban" value="'+esc(s.iban)+'"'+(landCH()?' autocapitalize="characters"':'')+' spellcheck="false"></label><p class="hint" id="ibanHint">'+ibanHint(s.iban)+'</p>'+
    nrStartSettingHTML()+
    '</div></details>'}

async function admUserListRender(){var el=$('#admUserList');if(!el)return;var metas=await metaUsers(),mm={};metas.forEach(function(m){mm[m.id]=m});
  var us=benutzer();
  el.innerHTML=us.map(function(u){var m=mm[u.id],ok=u.role==='admin'||(m&&m.ok);
    return '<div class="urow"><div><b>'+kzChipHTML(u)+esc(u.role==='admin'?anzeigeName(u.id,u.name):u.name)+'</b>'+(u.role==='admin'?' <span class="pill gold">Admin</span>':(u.role==='lehrling'?' <span class="pill">Lehrling</span>':''))+(u.disabled?' <span class="pill red">Gesperrt</span>':'')+
      '<span>'+(u.sendMail?esc(u.sendMail)+' · ':'')+(ok?'auf diesem Gerät freigegeben':'<b style="color:var(--warn)">auf diesem Gerät noch nicht freigegeben</b>')+(u.mustChange?' · muss Passwort ändern':'')+'</span></div>'+
      '<div class="actions">'+(!ok?'<button class="btn primary" data-act="u-ok" data-id="'+u.id+'">Hier freigeben</button>':'')+
      (u.role!=='admin'?'<button class="btn" data-act="u-edit" data-id="'+u.id+'">Bearbeiten</button><button class="btn" data-act="u-reset" data-id="'+u.id+'">Passwort zurücksetzen</button><button class="chip" data-act="u-del" data-id="'+u.id+'" aria-label="Benutzer löschen">'+I.trash+'</button>':'')+'</div></div>'}).join('')||'<div class="emptyline">Keine Benutzer.</div>'}
function userDialog(u){var neu=!u;u=u||{};
  openDialog('<h2>'+(neu?'Benutzer hinzufügen':'Benutzer bearbeiten')+'</h2><p>'+(neu?'Anmeldename ist der Klarname. Das Startpasswort gibst du der Person; sie muss es beim ersten Anmelden ändern. Der Wiederherstellungscode wird danach einmal angezeigt.':'Name, Absender-E-Mail und Sperre. Das Passwort ändert die Person selbst.')+'</p>'+
    txtField('nuName','Klarname (Anmeldename)',u.name||'','off','z. B. Anna Muster')+
    '<div class="fld"><span class="lab">Rolle</span><div class="seg">'+[['user','Benutzer'],['lehrling','Lehrling']].map(function(o){return '<button type="button" data-act="nu-role" data-v="'+o[0]+'" aria-pressed="'+((u.role||'user')===o[0]||(!u.role&&o[0]==='user'))+'">'+o[1]+'</button>'}).join('')+'</div><span class="fhint">Lehrlinge haben weniger Rechte.'+qh('Lehrling: keine Rechnungen versenden, kein E-Mail-Bereich, keine Anrufe, Löschungen oder Einstellungen. Das Konto lässt sich auch mit dem Admin-Passwort öffnen.')+'</span></div>'+
    '<div class="fld"><label class="lab" for="nuMail">Absender-E-Mail</label><input id="nuMail" type="email" inputmode="email" autocapitalize="off" value="'+esc(u.sendMail||'')+'"><span class="fhint">Die Geschäfts-E-Mail dieser Person.'+qh('Vom Geschäft für die Person bestimmte Adresse. Sie erscheint in den Kunden-E-Mails und als Antwort-Link in den PDFs.')+'</span></div>'+
    (neu?pwField('nuPw','Startpasswort','new-password')+pwRulesHTML('nuRules'):'<button class="agree" type="button" data-act="nu-sperre" aria-pressed="'+!!u.disabled+'" id="nuSperre"><span class="box">'+I.check+'</span><span>Konto gesperrt<small>Die Person kann sich auf keinem Gerät mehr anmelden (gilt nach dem Abgleich).</small></span></button>')+
    '<input type="hidden" id="nuRole" value="'+esc(u.role||'user')+'"><p class="err" id="nuErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="nu-save" data-id="'+(u.id||'')+'">'+(neu?'Anlegen':'Speichern')+'</button></div>',{center:true})}
async function userSave(id){var err=$('#nuErr'),name=$('#nuName').value.trim().replace(/\s+/g,' '),mail=$('#nuMail').value.trim();
  if(name.length<2){err.textContent='Bitte den Klarnamen eintragen.';return}
  if(normLogin(name)==='admin'){err.textContent='„Admin“ ist reserviert.';return}
  if(benutzer().some(function(x){return x.id!==id&&normLogin(x.name)===normLogin(name)})){err.textContent='Diesen Namen gibt es schon. Bitte unterscheidbar machen, z. B. mit Vornamen.';return}
  if(mail&&!validEmail(mail)){err.textContent='Die E-Mail-Adresse ist ungültig.';return}
  if(!id){var pw=$('#nuPw').value;if(!pwOkRules(pw)){err.textContent='Das Startpasswort erfüllt die Regeln noch nicht.';return}
    var rc=Sec.recoveryCode(),c={};Object.assign(c,await Sec.newCred(pw,Sec.teamRaw),await Sec.newRecovery(rc,Sec.teamRaw));
    var nrole=(($('#nuRole')||{}).value==='lehrling')?'lehrling':'user';var r=newRec('benutzer',{name:name,email:'',role:nrole,disabled:false,sendMail:mail,mail2:'',cred:c,mustChange:true,createdOn:Dev.id()});await signUser(r);touch(r,{now:true});
    await usersToMeta();audit('Benutzer angelegt: '+name);closeDialog();admUserListRender();recoveryDialog([{name:name,code:rc}],'Benutzer „'+name+'“ angelegt. Startpasswort und diesen Code der Person geben.');return}
  var u=rec(id);if(!u)return;var alt=u.name;u.name=name;u.sendMail=mail;if(u.role!=='admin'){var rr=($('#nuRole')||{}).value;u.role=(rr==='lehrling')?'lehrling':'user'}var sp=$('#nuSperre');if(sp)u.disabled=sp.getAttribute('aria-pressed')==='true';await signUser(u);touch(u,{now:true});await usersToMeta();
  audit('Benutzer bearbeitet: '+alt+(alt!==name?' → '+name:'')+(u.disabled?' (gesperrt)':''));closeDialog();admUserListRender();toast('Gespeichert')}
function userResetDialog(u){openDialog('<h2>Passwort zurücksetzen</h2><p>Neues Startpasswort für <b>'+esc(u.name)+'</b>. Die Person muss es beim nächsten Anmelden ändern. Gilt auf anderen Geräten nach dem Abgleich.</p>'+pwField('rsPw','Neues Startpasswort','new-password')+pwRulesHTML('rsRules')+
  '<p class="err" id="rsErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="u-reset-ok" data-id="'+u.id+'">Zurücksetzen</button></div>',{center:true})}
async function userResetOk(id){var u=rec(id),pw=$('#rsPw').value,err=$('#rsErr');if(!u)return;if(!pwOkRules(pw)){err.textContent='Das Passwort erfüllt die Regeln noch nicht.';return}
  var rc=Sec.recoveryCode(),c={};Object.assign(c,await Sec.newCred(pw,Sec.teamRaw),await Sec.newRecovery(rc,Sec.teamRaw));u.cred=c;u.mustChange=true;await signUser(u);touch(u,{now:true});await usersToMeta();
  audit('Passwort zurückgesetzt: '+u.name);closeDialog();admUserListRender();recoveryDialog([{name:u.name,code:rc}],'Neues Startpasswort für „'+u.name+'“ gesetzt.')}
async function userOkHere(id){var m=await DB.get('meta','user:'+id);if(!m){toast('Die Anmeldedaten fehlen noch. Bitte zuerst abgleichen.');return}m.ok=true;await DB.write([{store:'meta',put:m}]);audit('Benutzer auf Gerät „'+Dev.name()+'“ freigegeben: '+m.name);admUserListRender();toast(m.name+' kann sich hier jetzt anmelden')}
/* ---------- Profil (jeder Benutzer) ---------- */
function profilHTML(adm){var r=meRec()||{};
  return '<div class="grid" style="margin:0"><div class="fld"><span class="lab">Anmeldename</span><div class="valbtn" style="cursor:default;justify-content:flex-start;gap:10px">'+esc(userName())+'</div><span class="fhint">'+(adm?'Das Admin-Konto meldet sich mit „Admin“ an.':'Den Namen ändert der Admin.')+'</span></div>'+
    
    '<label class="fld wide"><span class="lab">Absender-E-Mail</span><input data-prof="sendMail" type="email" inputmode="email" autocapitalize="off" value="'+esc(r.sendMail||'')+'"><span class="fhint">Die Geschäfts-E-Mail dieser Person.'+qh('Hier E-Mail angeben, welche vom Geschäft für den Nutzer bestimmt wurde. Sie wird für die Kundenemails als Link aus der App gespeichert.')+'</span></label>'+
    (adm?'':'<label class="fld"><span class="lab">Zweites Postfach (optional)</span><input data-prof="mail2" type="email" inputmode="email" autocapitalize="off" value="'+esc(r.mail2||'')+'" placeholder="z. B. info@…"><span class="fhint">Zum Beispiel die Hauptadresse des Geschäfts. Erscheint unter Mail als eigenes Postfach.</span></label>')+'</div>'+
    '<p class="hint">'+esc(PW_REGELN)+'</p><div class="actions"><button class="btn" data-act="pw-change">'+I.key+'Passwort ändern</button>'+(isLehrling()?'':'<button class="btn" data-act="upin-set">'+I.key+(upinHas()?'Update-PIN ändern':'Update-PIN festlegen')+'</button>')+'<button class="btn" data-act="rc-new">Neuen Wiederherstellungscode erstellen</button>'+(isAdmin()?'<button class="btn" data-act="gh-open">'+I.key+(typeof gHat==='function'&&gHat()?'Generalschlüssel neu hinterlegen':'Generalschlüssel hinterlegen')+'</button>':'')+'<button class="btn" data-act="lock">'+I.lock+'Abmelden</button></div>'}
function profSet(f,v){var r=meRec();if(!r)return;v=String(v||'').trim();if(v&&!validEmail(v))return;r[f]=v;if(f==='sendMail')Auth.user.sendMail=v;if(f==='email')Auth.user.email=v;touch(r,{now:true})}

