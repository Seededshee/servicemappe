/* ---------- Kunden ---------- */
function kundenHTML(){
  var list=recs('kunde').sort(function(x,y){return (x.nachname||x.firma||'').localeCompare(y.nachname||y.firma||'','de')});
  var h='<div class="listhead"><span class="hint">'+list.length+(list.length===1?' Kunde':' Kunden')+'</span><button class="btn sm" data-act="new-kunde">'+I.plus+'Kunde erfassen</button></div>';
  if(!list.length)return h+'<div class="empty"><h2>Noch keine Kunden</h2><div>Kunden entstehen beim Erfassen eines Auftrags oder hier mit „Kunde erfassen“.</div></div>';
  return h+'<div class="klist">'+lpListe('kunden',list,function(k){var n=auftraegeOf(k).length;
    return '<button class="krow" data-act="open-k" data-id="'+k.id+'"><span class="kn"><b>'+esc(kName(k)||'Ohne Namen')+'</b>'+(k.kundenNr?'<small>'+esc(k.kundenNr)+'</small>':'')+'</span>'+
      '<span class="ka">'+esc(kAddr(k)||'Adresse fehlt')+'</span><span class="kt">'+(kTelText(k)?kTelLinks(k):'Keine Telefonnummer')+'</span>'+
      '<span class="kc"><span class="pill">'+n+(n===1?' Auftrag':' Aufträge')+'</span>'+(k.telAlt?'<span class="pill red">Nummer prüfen</span>':'')+'</span></button>'})+'</div>';
}
function mehrHTML(){
  var bd=navBadges().rech;
  function row(act,t,ic,lab,sub,extra){return '<button class="mrow" data-act="'+act+'"'+(t?' data-t="'+t+'"':'')+'>'+I[ic]+'<span><b>'+lab+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+(extra||'')+I.chevR+'</button>'}
  var ad=navBadges().admin;
  return '<div class="mlist">'+(isAdmin()?row('nav','admin','key','Admin','Benutzer, Geräte, Archiv, Schulungsunterlagen, Daten',nbHTML(ad)):'')+(isLehrling()?'':row('nav','rech','invoice','Rechnungen','Verschicken, Zahlungen, Mahnungen',nbHTML(bd)))+row('wr-open',null,'invoice','Währungsrechner','Alle Währungen umrechnen, mit Taschenrechner')+row('nav','docs','doc','Dokumente','Alle PDFs, E-Mails und Unterlagen')+row('vorlagen-open',null,'doc','Vorlagen verwalten','Textvorlagen für Befund und Ausgeführte Arbeiten anlegen, ändern und löschen. Eingesetzt werden sie im Servicegang über „Textvorlage einfügen …“.')+
    (isLehrling()?'':row('nav','mail','mail','Mail und Kontakte','Postfächer, Geschäftskontakte, E-Mails schreiben'))+row('nav','spesen','receipt','Spesen','Monatliche Spesen mit Fotos der Quittungen')+row('nav','zeit','clock','Zeiterfassung','Stempeln, Saldo, Monats-PDF')+row('nav','katalog','box','Produktkatalog','Produkte, Artikelnummern und Listenpreise')+'<button class="mrow" data-act="info-open">'+I.pdf+'<span><b>Kunden-Info</b><small>Info-PDF im Querformat zum Zeigen'+(infoPdfItems().length>1?' ('+infoPdfItems().length+')':'')+'</small></span>'+I.chevR+'</button>'+'<button class="mrow" data-act="schul-open">'+I.pdf+'<span><b>Schulungsunterlagen</b><small>Unterlagen zum Lesen'+(schulList().length?' ('+schulList().length+')':'')+'</small></span>'+I.chevR+'</button>'+'<button class="mrow" data-act="anl-dlg">'+I.pdf+'<span><b>Anleitung zur App</b><small>Kurz erklärt, mit Bildern (PDF)</small></span>'+I.chevR+'</button>'+row('nav','einst','sliders','Einstellungen','Profil, Preise, Rechnung, Farben')+'</div>'+
    '<div class="mlist">'+row('cam-diag','','camera','Kamera prüfen','Erlaubnis und Fotoapparat testen')+row('sync','','sync','Abgleichen',esc(syncSummary()))+row('lock','','lock','Abmelden <span class="notr">('+esc(userName())+')</span>','Die App fragt danach wieder nach Name und Passwort')+'</div>'+
    '<p class="ver" data-gate>Version '+verLabel()+' · Stand '+APP_STAND+'</p>';
}
function einstHTML(){
  var s=settings(),lm=Auth.lockMin();
  function inp(k,l,type,step,hint){return '<label class="fld"><span class="lab">'+l+'</span><input data-set="'+k+'" type="'+(type||'text')+'" value="'+esc(s[k])+'"'+(typeof BUERO_SET!=='undefined'&&BUERO_SET.indexOf(k)>=0&&!isAdmin()?' disabled':'')+(step?' step="'+step+'" inputmode="decimal"':'')+(type==='email'?' inputmode="email" autocapitalize="off" spellcheck="false"':'')+'>'+(hint?'<span class="fhint">'+hint+'</span>':'')+'</label>'}
  function seg(k,l,opts){return '<div class="grp"><span class="lab">'+l+'</span><div class="seg">'+opts.map(function(o){return '<button type="button" data-act="set-seg2" data-k="'+k+'" data-v="'+o[0]+'" aria-pressed="'+(String(s[k])===String(o[0]))+'"'+(BUERO_SET.indexOf(k)>=0&&!isAdmin()?' disabled':'')+'>'+o[1]+'</button>'}).join('')+'</div></div>'}
  var h='<p class="hint" style="margin:0 0 16px">Wird sofort gespeichert.'+qh('Änderungen werden sofort gespeichert und beim nächsten Abgleich auf die anderen Geräte übertragen.')+'</p><div class="setgrid">';
  h+='<div class="card"><h2>Mein Profil</h2>'+profilHTML(isAdmin())+'</div>';
  if(!isLehrling()){h+='<div class="card"><h2>Preise</h2>'+(isAdmin()?'':'<p class="hint" style="margin:0 0 10px">Vom Admin festgelegt.</p>')+'<div class="grid"><div class="fld" style="grid-column:1/-1"><span class="lab">Stundenansätze (CHF pro Stunde)</span><span class="fhint">A '+s.ansaetze[0]+' · B '+s.ansaetze[1]+'. Eingestellt werden sie im Admin unter Rechnungswesen → Preise.</span></div>'+
    inp('anfahrtProH','Anfahrt pro Stunde (CHF)','number','1')+inp('kleinmaterial','Kleinmaterial pauschal (CHF)','number','0.05','Leer: Preis jedes Mal von Hand.')+'</div>'+
    seg('rundungArbeit','Arbeitszeit verrechnen je angebrochene',[[15,'15 Min.'],[30,'30 Min.'],[60,'Stunde']])+seg('rundungAnfahrt','Anfahrt verrechnen je angebrochene',[[5,'5 Min.'],[15,'15 Min.'],[30,'30 Min.'],[60,'Stunde']])+
    '<p class="hint" style="margin:10px 0 0">Stundenansätze und Anfahrt sind Endpreise inkl. MWST. '+esc(MWST_ERKL)+' MWST-Satz: '+rateTxt(s.mwst)+' % (legt der Admin fest).</p></div>';
  h+='<div class="card"><h2>Rechnung und Mahnung</h2><div class="grid">'+inp('zahlungsfrist','Zahlungsfrist Rechnung (Tage)','number','1')+inp('mahnFrist','Zahlungsfrist Mahnung (Tage)','number','1')+inp('mahnGebuehr','Mahngebühr ab 2. Mahnung (CHF)','number','1')+
    inp('tageBisRechnung','Rechnung verschicken spätestens nach (Tagen)','number','1')+inp('versandKosten','Versandkosten pauschal (CHF, inkl. MWST)','number','0.05')+inp('rechnungPrefix','Präfix Rechnungs-Nr.')+'</div>'+seg('reTeilen','Arbeit und Material getrennt verrechnen',[[false,'Nein, eine Rechnung'],[true,'Ja, zwei Rechnungen']])+'<p class="hint" style="margin:8px 0 0">Bei «Ja» gibt es je eine Rechnung mit eigenem Zahlteil für Arbeit und für Material.</p><p class="hint" style="margin:4px 0 0">Für eine einzelne Rechnung lässt sich das in der Rechnung unter «Weitere Angaben» umstellen.</p></div>';}
  h+=standortCardHTML();
  h+='<div class="card"><h2>Darstellung und Sperre</h2>'+bgBlockHTML()+'<div class="grp"><span class="lab">Farben</span><div class="seg">'+[['light','Hellblau'],['dark','Dunkelblau'],['auto','Wie Gerät']].map(function(t){return '<button type="button" data-act="theme" data-v="'+t[0]+'" aria-pressed="'+(themeNow()===t[0])+'">'+t[1]+'</button>'}).join('')+'</div>'+
    '<span class="fhint" style="margin-top:8px">„Wie Gerät“ wechselt nachts auf Dunkelblau, wenn das Handy im dunklen Modus ist.</span></div>'+
    '<div class="grp"><span class="lab">Automatisch sperren nach</span><div class="seg">'+[5,15,30,60].map(function(m){return '<button type="button" data-act="lockmin" data-m="'+m+'" aria-pressed="'+(m===lm)+'">'+m+' Min.</button>'}).join('')+'</div></div></div>';
  h+='<div class="card"><h2>Abgleich &amp; Backup</h2><p class="hint" style="margin:0 0 10px">Geräte auf denselben Stand bringen und ein Backup erstellen.</p><div class="menu"><button data-act="sync">'+I.sync+'<div>Abgleich &amp; Backup öffnen<span>'+esc(syncSummary())+'</span></div></button>'+'</div>'+exbInfoHTML()+'</div>';
  h+=anlCardHTML();
  h+='<div class="card"><h2>App-Version</h2><div class="menu"><button data-act="app-upd">'+I.upload+'<div>Neue Version installieren<span>Installiert: Version '+esc(APP_VERSION)+(bootFromStore()?' (aus dem Browser-Speicher)':'')+'</span></div></button><button data-act="gw-open">'+I.phone+'<div>App für andere Geräte<span>Android, Windows und Mac, gratis</span></div></button></div>'+bootCardHTML()+'</div>';
  return h+'</div><p class="ver" data-gate>Version '+verLabel()+' · Stand '+APP_STAND+'</p>';
}
/* Einstellungen sofort speichern; IBAN und E-Mail nur, wenn sie gültig sind */
function setField(t){
  if(isLehrling())return;
  var k=t.dataset.set,s=settings(),v=t.value;
  if((ADMIN_SET.indexOf(k)>=0||k==='nrStart'||k==='firmaZeile')&&!isAdmin())return;if(BUERO_SET.indexOf(k)>=0&&!isAdmin()){toast('Nur der Admin ändert diese Angaben.');return}
  if(k==='iban'){var ih=$('#ibanHint');if(ih)ih.innerHTML=ibanHint(v);var cl=QRB.clean(v);if(cl&&!QRB.ibanAny(cl)){if(!bankFrei(v))return;cl=String(v).trim()}s.iban=cl}
  else if(k==='antwortMail'){v=v.trim();if(v&&!validEmail(v))return;s.antwortMail=v}
  else if(k==='ans0'||k==='ans1'){if(String(v).trim()==='')return;markAnsatzKeys();s.ansaetze=s.ansaetze.slice();s.ansaetze[k==='ans0'?0:1]=num(v)||0}
  else if(k==='eurKurs'){if(!isAdmin())return;var ek=num(v);if(!ek)ek=0;else if(!(ek>0.05&&ek<20)){toast('Umrechnungssatz: bitte einen Wert zwischen 0.05 und 20 eintragen, z. B. 1.20');return}s.eurKurs=Math.round(ek*10000)/10000}
  else if(k==='eurKarteProz'){if(!isAdmin())return;var ep=num(v);if(!(ep>=0&&ep<=20)){toast('Aufschlag: bitte einen Wert zwischen 0 und 20 % eintragen, z. B. 1.3');return}s.eurKarteProz=Math.round(ep*100)/100}
  else if(t.type==='number'){if(String(v).trim()==='')return;s[k]=num(v)||0}
  else s[k]=v;
  saveSettings(s);
}
/* Produktkatalog als eigene Seite */
var KAT_T=null;
function katalogPageHTML(){
  var kats=[];katalog().forEach(function(it){if(kats.indexOf(it.kat)<0)kats.push(it.kat)});
  var h='<p class="hint" style="margin:0 0 14px">Listenpreise in CHF inkl. MWST. Leeres Feld = «Preis offen», bei älteren Reparaturgeräten üblich. Mit Bezugspreis gilt: Verkaufspreis = Bezug plus Marge (mindestens CHF '+MIN_MARGE+').</p>';
  h+='<details class="qshelp" style="margin:0 0 12px"><summary>Liste: importieren, exportieren, teilen, erweitern</summary>'+listToolsHTML('katalog')+'</details>';
  h+='<label class="search"><span class="vh">Produkt suchen</span>'+I.search+'<input id="katPq" type="search" value="'+esc(S.kq||'')+'" placeholder="Produkt oder Art.-Nr. suchen" autocomplete="off"></label>'+'<div class="actions" style="margin:6px 0 0"><button type="button" class="btn" data-act="kat-all">Alle Produkte anzeigen</button>'+'<button type="button" class="btn" data-act="et-all">Alle Ersatzteile</button>'+'</div>';
  h+='<details class="qshelp" style="margin:10px 0 8px"><summary>Erweiterte Suche</summary><div class="seg filters katchips" style="margin:10px 0 8px">'+['alle'].concat(kats).map(function(k){return '<button type="button" data-act="katp-kat" data-v="'+esc(k)+'" aria-pressed="'+((S.kk||'alle')===k)+'">'+esc(k==='alle'?'Alle':k)+'</button>'}).join('')+'</div>';
  h+='<div class="seg filters katchips" style="margin:0 0 14px"><span class="fhint" style="align-self:center;margin-right:4px">Plattform:</span>'+[['alle','Alle'],['plattform_analog','Analog'],['plattform_digital','Digital'],['plattform_netz','Netzwerk'],['plattform_smart','Smart']].map(function(p){return '<button type="button" data-act="katp-plat" data-v="'+p[0]+'" aria-pressed="'+((S.kplat||'alle')===p[0])+'">'+esc(p[1])+'</button>'}).join('')+'</div>';
  h+='</details>';
  h+='<div class="katsplit"><div class="card" id="katTab">'+katTableHTML()+'</div><div>'+((isAdmin()&&!katLokalAn())?'<div class="card"><h2>Neues Produkt</h2><div class="grid">'+
    '<label class="fld wide"><span class="lab">Bezeichnung</span><input id="katNeuName" placeholder="z. B. Lautsprecher XY"></label>'+
    '<label class="fld"><span class="lab">Preis CHF inkl. MWST</span><input id="katNeuPreis" inputmode="decimal" placeholder="leer = Preis offen"></label>'+
    '<label class="fld"><span class="lab">Art.-Nr. (optional)</span><input id="katNeuArt" placeholder="leer = ab 5000 automatisch"></label>'+
    '<label class="fld wide"><span class="lab">Kategorie</span><input id="katNeuKat" list="katKats" placeholder="z. B. Kabel und Kleinteile"><datalist id="katKats">'+kats.map(function(k){return '<option value="'+esc(k)+'">'}).join('')+'</datalist></label></div>'+
    '<div class="actions"><button class="btn primary" data-act="kat-add">'+I.plus+'Produkt hinzufügen</button></div></div>':katNurAdminHTML())+
    (isAdmin()?'<div class="actions"><button class="btn ghost danger" data-act="kat-reset">Standardkatalog wiederherstellen</button></div><p class="hint" style="margin:6px 0 0">Gilt nur für dieses Gerät. Die Liste des Teams bleibt.</p>':'')+'</div></div>';
  return h;
}
function platLabel(k){return {plattform_analog:'Analog / klassisch',plattform_digital:'Digital, ohne Netzwerk',plattform_netz:'Netzwerkfähig',plattform_smart:'Smart / App-gesteuert'}[k]||''}
function platLineHTML(it){var o=[['','— keine Plattform —'],['plattform_analog','Analog / klassisch'],['plattform_digital','Digital, ohne Netzwerk'],['plattform_netz','Netzwerkfähig'],['plattform_smart','Smart / App-gesteuert']];
  return '<div class="hint ekline">Plattform <select data-kat="'+it.id+'" data-kf="plattform">'+o.map(function(x){return '<option value="'+x[0]+'"'+((it.plattform||'')===x[0]?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')+'</select></div>';}
function katTableHTML(){
  var q=String(S.kq||'').toLowerCase().split(/\s+/).filter(Boolean),fk=S.kk||'alle',grp='',h='';
  var fp=S.kplat||'alle';
  if(!q.length&&!S.kall&&fk==='alle'&&fp==='alle')return '<div class="emptyline">Suchbegriff eingeben oder „Alle Produkte anzeigen“ wählen. Ergebnisse erscheinen nach kurzer Pause.</div>';
  var items=katalog().filter(function(it){if(fk!=='alle'&&it.kat!==fk)return false;if(fp!=='alle'&&(it.plattform||'')!==fp)return false;var t=(it.kat+' '+it.name+' '+(it.artnr||'')).toLowerCase();return q.every(function(w){return suchHat(t,w)})});
  if(!items.length)return '<div class="emptyline">Kein Produkt gefunden. Suche ändern oder rechts ein neues Produkt erfassen.</div>';
  h='<div class="tablewrap"><table class="mini pos kat"><thead><tr><th>Produkt</th><th>Art.-Nr.</th><th style="text-align:right">Preis CHF</th><th></th></tr></thead><tbody>';
  items.forEach(function(it){
    if(fk==='alle'&&it.kat!==grp){grp=it.kat;h+='<tr class="kgrp"><td colspan="4">'+esc(grp)+'</td></tr>'}
    var del='<td class="unk"><button class="chip" data-act="kat-del" data-id="'+it.id+'" aria-label="'+esc(it.name)+' entfernen">×</button></td>';
    if(it.ek!=null){var mg=it.marge==null?MIN_MARGE:+it.marge;
      h+='<tr><td data-l="Produkt"><input data-kat="'+it.id+'" data-kf="name" value="'+esc(it.name)+'"><div class="hint ekline">Bezug <input data-kat="'+it.id+'" data-kf="ek" inputmode="decimal" value="'+esc(String(it.ek))+'"> + Marge <input data-kat="'+it.id+'" data-kf="marge" inputmode="decimal" value="'+esc(String(mg))+'">'+(mg<MIN_MARGE?' <b style="color:var(--warn)">unter Mindestmarge</b>':'')+'</div>'+platLineHTML(it)+'</td>'+
        '<td data-l="Art.-Nr."><input data-kat="'+it.id+'" data-kf="artnr" value="'+esc(it.artnr||'')+'"></td><td class="amt" data-l="Preis CHF"><b id="kp-'+it.id+'">'+chf(+it.preis)+'</b></td>'+del+'</tr>';
    }else h+='<tr><td data-l="Produkt"><input data-kat="'+it.id+'" data-kf="name" value="'+esc(it.name)+'">'+(it.hinweis?'<div class="hint">'+esc(it.hinweis)+'</div>':'')+platLineHTML(it)+'</td>'+
      '<td data-l="Art.-Nr."><input data-kat="'+it.id+'" data-kf="artnr" value="'+esc(it.artnr||'')+'"></td><td class="num" data-l="Preis CHF"><input data-kat="'+it.id+'" data-kf="preis" inputmode="decimal" value="'+(it.preis!=null?esc(String(it.preis)):'')+'" placeholder="offen"></td>'+del+'</tr>';
  });
  return h+'</tbody></table></div>';
}
function kundeFormHTML(k,pfx){
  pfx=pfx||'kf';var raw=k;k=pfx==='nk'?(k||{}):(kView(k)||{});
  function inp(f,l,type,wide,ph,extra){return '<label class="fld'+(wide?' wide':'')+'"><span class="lab">'+l+'</span><input data-'+pfx+'="'+f+'" type="'+(type||'text')+'" value="'+esc(k[f]||'')+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+(extra||'')+' autocomplete="off"></label>'}
  var neu=pfx==='nk',nrLeer=!String(k.kundenNr||'').trim();
  var nr='<label class="fld"><span class="lab">Kunden-Nr.</span><div class="fldrow"><input data-'+pfx+'="kundenNr" value="'+esc(k.kundenNr||'')+'"'+(neu?' placeholder="'+esc(naechsteKundenNr())+'"':'')+' autocomplete="off" autocapitalize="characters">'+
    (nrLeer?'<button type="button" class="btn" data-act="knr-next" data-pfx="'+pfx+'">Nr. übernehmen</button>':'')+'</div>'+
    '<span class="fhint">'+(neu?'Leer lassen: Der neue Kunde erhält automatisch die nächste freie Nummer.':'Fortlaufend aus der Kundendatenbank. Eine bestehende Nummer eintippen zeigt den passenden Kunden an.')+'</span></label>';
  return '<div class="grp"><span class="lab">Anrede</span><div class="seg">'+anreden().concat(k.anrede&&anreden().indexOf(k.anrede)<0?[k.anrede]:[]).concat(['Ohne']).map(function(a){var v=a==='Ohne'?'':a;return '<button type="button" data-act="anrede" data-pfx="'+pfx+'" data-v="'+v+'" aria-pressed="'+((k.anrede||'')===v)+'">'+a+'</button>'}).join('')+'</div></div>'+
    '<div class="grp"><span class="lab">Sprache der Dokumente und E-Mails</span><div class="seg">'+dlShown(kLang(k)).map(function(s){return '<button type="button" data-act="sprache" data-pfx="'+pfx+'" data-v="'+s[0]+'" aria-pressed="'+(kLang(k)===s[0])+'"><span class="notr">'+s[1]+'</span></button>'}).join('')+dlMore(kLang(k),'data-act="sprache" data-pfx="'+pfx+'"')+'</div><span class="fhint">Gilt für alle Dokumente und E-Mails dieses Kunden.'+qh('Gilt für Servicerapport, Installation, Infoblatt, Kostenvoranschlag, Rechnung, Mahnungen und die E-Mail-Texte dieses Kunden.')+'</span></div>'+
    (k.telAlt?'<div class="note warn" id="'+pfx+'TelAlt">Aus der früheren Version liess sich „'+esc(k.telAlt)+'“ keinem Feld zuordnen. Bitte unten bei Handy oder Festnetz eintragen. <button type="button" class="linkbtn inline" data-act="telalt-ok" data-pfx="'+pfx+'">Erledigt, Hinweis entfernen</button></div>':'')+
    '<div class="grid">'+inp('vorname','Vorname')+inp('nachname','Nachname')+inp('firma','Firma (optional)','text',1)+inp('strasse','Strasse und Nr.','text',1)+
    inp('plz','PLZ','text',0,'',' inputmode="numeric" maxlength="4"')+inp('ort','Ort')+telFieldHTML(pfx,k,'mobil')+telFieldHTML(pfx,k,'festnetz')+
    inp('email','E-Mail','email',0,'',' inputmode="email" autocapitalize="off" spellcheck="false"')+nr+'</div>'+
    newsletterHTML(k,pfx)+'<div id="'+pfx+'Match"></div>'+(pfx!=='nk'&&raw&&raw.id?kAendNoteHTML(raw):'');
}
function matchHTML(list,pfx,mode){
  if(!list.length)return '';
  return list.slice(0,3).map(function(m){var k=m.k;
    return '<div class="match"><b>Bestehender Kunde gefunden ('+esc(m.why.join(', '))+')</b>'+esc(kName(k))+'<br>'+esc(kAddr(k)||'Adresse fehlt')+(kTel1(k)?' · '+esc(kTelText(k)):'')+
      '<div class="actions">'+(mode==='merge'?
        (isAdmin()?'<button class="btn" data-act="k-merge" data-id="'+k.id+'">Mit diesem Kunden zusammenführen</button>':'<span class="hint">Doppelte Kunden sind erlaubt. Zusammenführen kann der Admin.</span>'):
        '<button class="btn primary" data-act="k-use" data-id="'+k.id+'" data-pfx="'+pfx+'">Diesen Kunden verwenden</button><button class="btn" data-act="k-use-upd" data-id="'+k.id+'" data-pfx="'+pfx+'">Verwenden und Daten aktualisieren</button>')+'</div></div>'}).join('');
}
function renderKunde(){
  var k=rec(S.id),list=auftraegeOf(k,isAdmin()),eus=recs('uebersicht').filter(function(h){return h.kundeId===k.id&&!h.convertedTo});
  var h='<div class="page wide"><div class="cols2 kpage"><div class="c-form"><div class="card"><h2>Kundendaten</h2>'+kundeFormHTML(k,'kd')+'<p class="hint">'+(isAdmin()?'Änderungen gelten sofort für alle Aufträge dieses Kunden.':'Änderungen gelten sofort für alle Aufträge dieses Kunden.')+' Bereits erstellte PDFs behalten ihren Stand.</p></div></div>'+
    '<div class="c-side"><div class="card"><h2>Kontakt</h2><div class="contact" id="kContact">'+kontaktHTML(kView(k))+'</div></div>'+kundeMailsHTML(k)+
    (eus.length?'<div class="card"><h2>Erste Übersichten <span class="cnt">'+eus.length+'</span></h2>'+eus.map(euRow).join('')+'</div>':'')+vgKundeCard(k)+
    '<div class="card"><h2>Aufträge <span class="cnt">'+list.length+'</span></h2>'+(list.length?list.map(function(a){return orderRow(a,{extra:lastWork(a)})}).join(''):'<div class="emptyline">Noch keine Aufträge.</div>')+
    '<div class="actions"><button class="btn primary" data-act="new-for-k" data-id="'+k.id+'">'+I.plus+'Neuer Auftrag für diesen Kunden</button><button class="btn" data-act="eu-new-k" data-id="'+k.id+'">'+I.plus+'Erste Übersicht</button></div></div>'+
    (isAdmin()?'<div class="card"><h2>Admin</h2><div class="actions"><button class="btn danger" data-act="k-del" data-id="'+k.id+'">'+I.trash+'Kunden entfernen</button></div><p class="hint" style="margin:8px 0 0">Nur möglich, wenn keine Aufträge mehr daran hängen. Wird auf allen Geräten entfernt.</p></div>':'')+'</div></div></div>';
  $('#app').innerHTML=shellHTML({bar:subBar(esc(kName(k)||'Kunde'),esc(kAddr(k))),body:h});
}
/* ---------- Vorgänge: Rückruf, Tel.-Support, Reklamation (Telefon oder Ladenbesuch) ----------
   Eigener Datensatz (kind 'vorgang'), erscheint in der Pendenzenliste. Mit Notizen (kind 'vgnotiz', unveränderlich, damit sich Geräte nicht überschreiben),
   Status (Offen, In Arbeit, Abgeschlossen) und Verknüpfung mit Aufträgen (bezugId = betroffener Auftrag, folgeIds = daraus entstandene Aufträge). */
var VG_TYP={rueckruf:'Rückruf',support:'Tel.-Support',reklamation:'Reklamation'};
var VG_KANAL={telefon:'Telefon',laden:'Laden',email:'E-Mail'};   /* ab 1.29: Quelle einer Kundenanfrage oder Pendenz */
var VG_STATUS=[['offen','Offen'],['inarbeit','In Arbeit'],['abgeschlossen','Abgeschlossen']];
var VG_RKAT=[['','Nicht festgelegt'],['produkt','Gerät / Produkt'],['service','Service / Arbeit'],['lieferung','Lieferung'],['rechnung','Rechnung'],['sonst','Sonstiges']];
function vgTypLabel(t,kanal){return t==='support'&&kanal==='laden'?'Support im Laden':(t==='support'&&kanal==='email'?'Support per E-Mail':(VG_TYP[t]||'Vorgang'))}
function vgStatusLabel(s){var o=VG_STATUS.filter(function(x){return x[0]===s})[0];return o?o[1]:'Offen'}
function vgPill(s){return s==='abgeschlossen'?'ok':(s==='inarbeit'?'gold':'')}
function vgTextLab(t){return t==='rueckruf'?'Worum geht es beim Rückruf?':(t==='support'?'Frage oder Problem':'Was wird beanstandet?')}
function vgTextPh(t,k){return t==='rueckruf'?'Thema, wer ruft zurück, beste Erreichbarkeit …':(t==='support'?(k==='laden'?'Gerät, Frage, was wurde im Laden besprochen …':(k==='email'?'Gerät, Problem, was schreibt der Kunde …':'Gerät, Problem, was wurde am Telefon besprochen …')):'Gerät, Beanstandung, was hat der Kunde erlebt …')}
var _vgi={t:0,m:null};
function vgIdxReset(){_vgi.m=null}
function vgIdx(){var n=Date.now();if(_vgi.m&&n-_vgi.t<800)return _vgi.m;var m={};recs('vorgang').forEach(function(v){var ids=(v.folgeIds||[]).slice();if(v.bezugId)ids.push(v.bezugId);ids.forEach(function(id){if(!m[id])m[id]=[];if(m[id].indexOf(v)<0)m[id].push(v)})});_vgi.m=m;_vgi.t=n;return m}
function vgFuer(a){return a?(vgIdx()[a.id]||[]):[]}
function vgRekl(a){return vgFuer(a).some(function(v){return v.typ==='reklamation'&&v.status!=='abgeschlossen'})}
function vgFaelligTs(v){if(!v.faellig||!v.faellig.datum)return null;return new Date(v.faellig.datum+'T'+(v.faellig.zeit||'23:59')+':00').getTime()}
function vgSpaet(v){var t=vgFaelligTs(v);return v.status!=='abgeschlossen'&&!!t&&t<Date.now()}
function vgOffene(){return recs('vorgang').filter(function(v){return v.status!=='abgeschlossen'})}
function vgSort(list){return list.slice().sort(function(x,y){var sx=vgSpaet(x)?0:1,sy=vgSpaet(y)?0:1;if(sx!==sy)return sx-sy;var fx=vgFaelligTs(x),fy=vgFaelligTs(y);if(fx&&fy&&fx!==fy)return fx-fy;if(fx&&!fy)return -1;if(!fx&&fy)return 1;return (x.createdAt||0)-(y.createdAt||0)})}
function vgNotizen(v){return recs('vgnotiz').filter(function(n){return n.vorgangId===v.id}).sort(function(x,y){return (y.am||0)-(x.am||0)})}
function vgLog(v,t){return newRec('vgnotiz',{vorgangId:v.id,t:t,von:userName(),am:Date.now(),sys:true})}
function vgFilt(){var f=S.vf||(S.vf={});if(!f.status)f.status='offen';if(!f.typ)f.typ='alle';if(!f.wer)f.wer='alle';return f}
function vgZustName(v){var u=v.zugewiesen?rec(v.zugewiesen):null;return u&&u.name?u.name:(v.zugewiesenName||'')}
function vgMein(v){return !!(Auth.user&&v.zugewiesen&&v.zugewiesen===Auth.user.id)}
function vgZuweisen(v,uid){var u=uid?rec(uid):null;v.zugewiesen=u?u.id:null;v.zugewiesenName=u?(u.name||''):'';
  vgLog(v,u?'Zuständig: '+(u.name||'?'):'Zuweisung aufgehoben');touch(v,{now:true});vgIdxReset()}
function vgZustOptions(sel){return '<option value="">Noch niemand</option>'+benutzer().filter(function(u){return !u.disabled||u.id===sel}).map(function(u){return '<option value="'+esc(u.id)+'"'+(u.id===sel?' selected':'')+'>'+esc(anzeigeName(u.id,u.name)||'?')+'</option>'}).join('')}
function vgNrZeit(m){var d,h;
  var mins={m10:10,m30:30,h1:60,h2:120};
  if(mins[m]){d=new Date(Date.now()+mins[m]*60000);return {datum:isoOf(d.getTime()),zeit:pad2(d.getHours())+':'+pad2(d.getMinutes())}}
  if(m==='nachm')return {datum:todayISO(),zeit:'16:00'};
  d=new Date();d.setDate(d.getDate()+1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()+1);
  return {datum:isoOf(d.getTime()),zeit:'09:00'}}
function vgNichtErreichtDialog(v){var jetzt=new Date(),nachm=jetzt.getHours()*60+jetzt.getMinutes()<15*60+30;
  openDialog('<h2>Nicht erreicht</h2><p>Es wird eine Notiz mit Uhrzeit geschrieben, der Versuch gezählt und der Rückruf neu angesetzt.</p><div class="tiles">'+
    '<button class="tile" data-act="vp-nr-go" data-m="h1"><b>In 1 Stunde</b></button>'+(nachm?'<button class="tile" data-act="vp-nr-go" data-m="nachm"><b>Heute 16:00</b></button>':'')+'<button class="tile" data-act="vp-nr-go" data-m="werktag"><b>Nächster Werktag, 9:00</b></button></div>'+
    '<div class="grid"><label class="fld"><span class="lab">Oder anderer Zeitpunkt</span><input id="vpNrD" type="date" value="'+todayISO()+'"></label><label class="fld"><span class="lab">Zeit</span><input id="vpNrT" type="time"></label></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="vp-nr-go" data-m="custom">Neu ansetzen</button></div>')}
function curVg(){return S.view==='vorgang'?rec(S.id):null}
function vgRow(v){
  var k=kundeOf(v),t1=kTel1(k),late=vgSpaet(v),n=(v.folgeIds||[]).filter(function(id){return rec(id)}).length;
  var tel=t1?'<span class="tel tel-hold" role="button" tabindex="0" data-stop="1" data-tel="'+esc(telHref(t1))+'" title="Antippen zum Anrufen">'+esc(t1)+'</span>':'';
  var f=v.faellig&&v.faellig.datum?' · bis '+fmtDate(v.faellig.datum)+(v.faellig.zeit?', '+v.faellig.zeit:''):'';
  return '<button class="orow'+(late?' red':'')+'" data-act="open-vg" data-id="'+esc(v.id)+'"><span class="who">'+esc(kShort(k))+'</span>'+
    '<span class="meta">'+esc(kAddr(k)||'Adresse fehlt')+(tel?' · ':'')+tel+'</span>'+
    '<span class="meta">'+esc(vgTypLabel(v.typ,v.kanal))+' · '+esc(VG_KANAL[v.kanal]||'Telefon')+' · '+esc(fmtStamp(v.at||v.createdAt).split(',')[0])+esc(f)+(n?' · '+n+(n===1?' Auftrag':' Aufträge'):'')+(v.versuche?' · '+v.versuche+'× nicht erreicht':'')+(vgZustName(v)?' · Zuständig: '+esc(vgZustName(v)):'')+'</span>'+
    (v.text?'<span class="meta vgtxt">'+esc(String(v.text).replace(/\s+/g,' ').slice(0,90))+'</span>':'')+
    '<span class="side">'+(late?'<span class="pill red">Überfällig</span>':'')+(vgMein(v)&&v.status!=='abgeschlossen'?'<span class="pill gold">Bei dir</span>':'')+(v.typ==='reklamation'&&v.status!=='abgeschlossen'?'<span class="pill red">Reklamation</span>':'')+'<span class="pill '+vgPill(v.status)+'">'+esc(vgStatusLabel(v.status))+'</span></span></button>';
}
function vgListHTML(){
  var f=vgFilt();
  var list=recs('vorgang').filter(function(v){if(f.wer==='meine'&&!vgMein(v))return false;if(f.wer==='frei'&&v.zugewiesen)return false;if(f.status==='offen'&&v.status==='abgeschlossen')return false;if(f.status==='abgeschlossen'&&v.status!=='abgeschlossen')return false;if(f.typ!=='alle'&&v.typ!==f.typ)return false;return true});
  list=f.status==='offen'?vgSort(list):list.sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
  function seg(name,opts){return '<div class="seg filters" style="margin-bottom:10px">'+opts.map(function(o){return '<button data-act="vflt" data-f="'+name+'" data-v="'+o[0]+'" aria-pressed="'+(f[name]===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'}
  return alleTabsHTML()+'<p class="hint" style="margin:0 0 12px">Rückrufe, Support und Reklamationen.'+qh('Überfällige stehen zuoberst; aus jedem Eintrag lässt sich ein Auftrag machen.')+'</p>'+
    seg('status',[['offen','Offen'],['abgeschlossen','Abgeschlossen'],['alle','Alle']])+seg('wer',[['alle','Alle'],['meine','Meine'],['frei','Nicht zugewiesen']])+seg('typ',[['alle','Alle Arten'],['rueckruf','Rückruf'],['support','Support'],['reklamation','Reklamation']])+
    '<div class="listhead"><span class="hint">'+list.length+(list.length===1?' Eintrag':' Einträge')+'</span><button class="btn sm" data-act="new">'+I.plus+'Neu erfassen</button></div>'+
    (list.length?list.map(vgRow).join(''):'<div class="empty"><h2>Keine Pendenzen</h2><div>'+(f.status==='offen'?'Es ist nichts offen.':'Für diese Auswahl gibt es nichts.')+'</div></div>');
}
function vgKundeCard(k){
  var l=recs('vorgang').filter(function(v){return v.kundeId===k.id}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
  return l.length?'<div class="card"><h2>Rückrufe, Support, Reklamationen <span class="cnt">'+l.length+'</span></h2>'+l.map(vgRow).join('')+'</div>':'';
}
function vgAuftragCard(a){
  var l=vgFuer(a);
  return '<div class="card"><h2>Rückrufe, Support, Reklamationen'+(l.length?' <span class="cnt">'+l.length+'</span>':'')+'</h2>'+(l.length?l.map(vgRow).join(''):'<div class="emptyline">Keine Einträge zu diesem Auftrag.</div>')+
    '<div class="actions"><button class="btn" data-act="vg-new-a" data-id="'+esc(a.id)+'">'+I.plus+'Reklamation erfassen</button></div></div>';
}
function renderVorgang(){
  var v=rec(S.id),k=kundeOf(v),late=vgSpaet(v),closed=v.status==='abgeschlossen',typL=vgTypLabel(v.typ,v.kanal);
  var folge=(v.folgeIds||[]).map(function(id){return rec(id)}).filter(Boolean),bez=v.bezugId?rec(v.bezugId):null;
  var h='<p><button class="btn" data-act="vg-zurueck">‹ Zurück zu den Pendenzen</button></p><div class="cols2"><div>';
  h+='<div class="card"><h2><span>'+esc(typL)+' <span class="hint">'+esc(VG_KANAL[v.kanal]||'Telefon')+'</span></span><span class="pill '+vgPill(v.status)+'">'+esc(vgStatusLabel(v.status))+'</span></h2>'+
    '<p class="hint" style="margin:0 0 8px">Aufgenommen '+esc(fmtStamp(v.at||v.createdAt))+(v.von?' von '+esc(v.von):'')+(late?' · <b>überfällig</b>':'')+'</p>'+
    '<label class="fld"><span class="lab">'+vgTextLab(v.typ)+'</span><textarea data-vgk="text" rows="4">'+esc(v.text||'')+'</textarea></label>'+
    (v.typ==='rueckruf'?'<div class="grid"><label class="fld"><span class="lab">Rückruf bis</span><input data-vgd="datum" type="date" value="'+esc((v.faellig&&v.faellig.datum)||'')+'"></label><label class="fld"><span class="lab">Zeit</span><input data-vgd="zeit" type="time" value="'+esc((v.faellig&&v.faellig.zeit)||'')+'"></label>'+
      '<label class="fld wide"><span class="lab">Rückrufnummer (falls abweichend)</span><input data-vgk="rufnr" type="tel" value="'+esc(v.rufnr||'')+'" placeholder="'+esc(kTelText(k)||'')+'" autocomplete="off"></label></div>'+
      (v.versuche?'<p class="hint" style="margin:10px 0 0">'+v.versuche+'× nicht erreicht, zuletzt '+esc(fmtStamp(v.letzterVersuch||v.updatedAt))+'.</p>':'')+
      (closed?'':'<div class="actions"><button class="btn" data-act="vp-nr">'+I.call+'Nicht erreicht</button><button class="btn" data-act="vp-vs" data-id="'+esc(v.id)+'">Verschieben</button></div>'):'')+
    (v.typ==='reklamation'?'<label class="fld" style="margin-top:12px"><span class="lab">Art der Reklamation</span><select data-vgk="rkat">'+VG_RKAT.map(function(o){return '<option value="'+o[0]+'"'+((v.rkat||'')===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>':'')+'</div>';
  h+='<div class="card"><h2><span>'+esc(kName(k)||'Kunde fehlt')+'</span></h2>'+(k?'<div class="contact">'+kontaktHTML(k)+'</div>':'<div class="note warn">Diesem Eintrag ist kein Kunde zugeordnet.</div>')+
    '<div class="actions">'+(k?'<button class="btn" data-act="open-k" data-id="'+esc(k.id)+'">Kunde öffnen</button>':'')+'</div></div></div><div>';
  h+='<div class="card"><h2>Zuständig</h2><label class="fld"><span class="vh">Zuständige Person</span><select data-vgk="zugewiesen">'+vgZustOptions(v.zugewiesen)+'</select></label>'+
    (vgMein(v)?'':'<div class="actions"><button class="btn" data-act="vp-mir">Mir zuweisen</button></div>')+'</div>';
  h+='<div class="card"><h2>Status</h2><div class="seg">'+VG_STATUS.map(function(o){return '<button type="button" data-act="vp-st" data-v="'+o[0]+'" aria-pressed="'+(v.status===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'+
    (closed?'<p class="hint" style="margin:10px 0 0">Abgeschlossen am '+esc(fmtStamp(v.erledigtAt))+(v.erledigtVon?' von '+esc(v.erledigtVon):'')+'. Der Eintrag ist aus den offenen Pendenzen verschwunden und lässt sich über „Abgeschlossen“ wieder finden.</p>':
      '<p class="hint" style="margin:10px 0 0">Mit „Abgeschlossen“ verschwindet der Eintrag aus den offenen Pendenzen.</p><div class="actions"><button class="btn primary" data-act="vp-st" data-v="abgeschlossen">'+I.check+'Erledigt, abschliessen</button></div>')+'</div>';
  h+='<div class="card"><h2>Aufträge <span class="cnt">'+(folge.length+(bez?1:0))+'</span></h2>'+
    (v.typ==='reklamation'?'<h3 class="sub3">Betroffener Auftrag</h3>'+(bez?orderRow(bez,{extra:'Darauf bezieht sich die Reklamation'}):'<div class="emptyline">Kein bestimmter Auftrag angegeben.</div>')+
      '<div class="actions"><button class="btn" data-act="vg-link" data-m="bezug">'+(bez?'Anderen Auftrag wählen':'Betroffenen Auftrag wählen')+'</button>'+(bez?'<button class="btn" data-act="vg-unbezug">Entfernen</button>':'')+'</div>':'')+
    '<h3 class="sub3">'+(v.typ==='reklamation'?'Daraus entstandene Aufträge':'Aufträge dazu')+'</h3>'+
    (folge.length?folge.map(function(a){return orderRow(a,{extra:lastWork(a)})}).join(''):'<div class="emptyline">Noch kein Auftrag verknüpft.</div>')+
    '<div class="actions"><button class="btn primary" data-act="vg-auftrag">'+I.plus+'Auftrag daraus erstellen</button><button class="btn" data-act="vg-link" data-m="folge">Mit bestehendem Auftrag verknüpfen</button></div></div>';
  var ns=vgNotizen(v);
  h+='<div class="card"><h2>Notizen <span class="cnt">'+ns.filter(function(n){return !n.sys}).length+'</span></h2><div class="fld"><textarea id="vgNotiz" rows="3" placeholder="Notiz zum Gespräch, zur Abklärung oder zum Stand …"></textarea></div>'+
    '<div class="actions"><button class="btn primary" data-act="vg-note">'+I.pen+'Notiz speichern</button></div>'+
    '<div class="vgnotes">'+(ns.length?ns.map(function(n){return '<div class="vgn'+(n.sys?' sys':'')+'"><span class="hint">'+esc(fmtStamp(n.am))+(n.von?' · '+esc(n.von):'')+'</span><div>'+esc(n.t||'').replace(/\n/g,'<br>')+'</div></div>'}).join(''):'<div class="emptyline">Noch keine Notizen.</div>')+'</div></div></div></div>';
  var right='<button class="iconbtn" data-act="vg-menu" aria-label="Weitere Aktionen">'+I.more+'</button>';
  $('#app').innerHTML=shellHTML({bar:subBar(typL+' · '+esc(kShort(k)),esc(fmtStamp(v.at||v.createdAt).split(',')[0]),right),body:'<div class="page wide">'+h+'</div>'});
}
function vgLinkDialog(v,m){
  var k=kundeOf(v),list=k?auftraegeOf(k,true):[];
  openDialog('<h2>'+(m==='bezug'?'Betroffener Auftrag':'Mit Auftrag verknüpfen')+'</h2><p class="hint">'+(m==='bezug'?'Auf welchen Auftrag bezieht sich die Reklamation? Nochmals antippen entfernt die Auswahl.':'Antippen verknüpft, nochmals antippen löst die Verknüpfung.')+'</p>'+
    (list.length?list.map(function(a){var on=m==='bezug'?v.bezugId===a.id:(v.folgeIds||[]).indexOf(a.id)>=0;
      return '<button class="pickrow" data-act="vg-link-pick" data-m="'+m+'" data-id="'+esc(a.id)+'"><b>'+esc((a.nr||'Ohne Nr.')+' · '+ART[auftragArt(a)])+(on?' ✓':'')+'</b><span>'+esc(STATUS_LABEL[auftragStatus(a)])+(lastWork(a)?' · '+lastWork(a):'')+'</span></button>'}).join(''):'<div class="emptyline">Dieser Kunde hat noch keine Aufträge.</div>')+
    '<div class="foot"><button class="btn primary" data-act="vg-link-done">Fertig</button></div>');
}
function vgAuftragDialog(v){
  openDialog('<h2>Auftrag daraus erstellen</h2><p>Anliegen und Kunde werden in den neuen Auftrag übernommen. Der Eintrag bleibt mit dem Auftrag verknüpft.</p><div class="tiles">'+
    ART_SEL.map(function(o){return '<button class="tile" data-act="vg-auftrag-go" data-v="'+o[0]+'"><b>'+o[1]+'</b></button>'}).join('')+'</div><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button></div>');
}
function vgAuftragErstellen(v,art){
  var k=kundeOf(v);if(!k){toast('Bitte zuerst einen Kunden zuordnen.');return}
  var a=newRec('auftrag',{id:folgeFest('a',v.id+'|'+art),nr:'',kundeId:k.id,art:art,status:'offen',docs:[],quelleVg:v.id});
  a.anfrage={text:v.text||'',at:Date.now(),von:userName(),quelle:ANF_QUELLE_WERT[v.kanal]||'Telefon'};
  logEvent(a,'Aus '+vgTypLabel(v.typ,v.kanal)+' erstellt ('+(VG_KANAL[v.kanal]||'Telefon')+')');
  var bz=v.bezugId?rec(v.bezugId):null;if(bz)logEvent(a,'Betrifft früheren Auftrag '+(bz.nr||'ohne Nr.'));
  touch(a,{now:true});
  v.folgeIds=(v.folgeIds||[]).concat([a.id]);if(v.status==='offen')v.status='inarbeit';
  vgLog(v,'Auftrag erstellt ('+ART[art]+')');touch(v,{now:true});vgIdxReset();
  go('auftrag',{id:a.id});toast('Auftrag erstellt und verknüpft');
}
/* Eingaben im Neu-Dialog bei Re-Render festhalten */
function nfKeep(){var g=function(id){var el=document.getElementById(id);return el?el.value:null},x;
  x=g('nfText');if(x!=null)NF.text=x;x=g('nfVon');if(x!=null)NF.von=x;x=g('nfDatum');if(x!=null)NF.datum=x;x=g('nfZeit');if(x!=null)NF.zeit=x;x=g('nfRufnr');if(x!=null)NF.rufnr=x;x=g('nfZust');if(x!=null)NF.zust=x;x=g('nfNr');if(x!=null)NF.nr=x}
/* ab 1.29: Quelle der Kundenanfrage (Telefon, Laden, E-Mail), gleich wie bei den Pendenzen */
function nfQuelleRow(){var cur=NF.kanal||'telefon';return '<div class="grp" style="margin-top:12px"><span class="lab">Quelle</span><div class="seg">'+Object.keys(VG_KANAL).map(function(c){return '<button type="button" data-act="vg-kanal" data-v="'+c+'" aria-pressed="'+(cur===c)+'">'+VG_KANAL[c]+'</button>'}).join('')+'</div></div>'}
function nfArtRows(){
  var cur=NF.vg?NF.vgTyp:(NF.art||'anfrage');
  function row(lab,opts){return '<div class="grp" style="margin-top:12px"><span class="lab">'+lab+'</span><div class="seg">'+opts.map(function(o){return '<button type="button" data-act="nf-art" data-v="'+o[0]+'" aria-pressed="'+(cur===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>'}
  return row('Um was geht es?',[['reparatur','Serviceeinsatz'],['werkstatt','Werkstatt'],['installation','Installation'],['bestellung','Bestellung'],['anfrage','Noch unklar']])+
    row('Oder als Pendenz festhalten (kein Auftrag)',[['rueckruf','Rückruf'],['support',vgTypLabel('support',NF.kanal||'telefon')],['reklamation','Reklamation']]);
}
function vgForm(){
  var k=rec(NF.kundeId),kind=NF.kind,typ=NF.vgTyp||'reklamation',kanal=NF.kanal||(kind==='laden'?'laden':'telefon');
  NF.vgTyp=typ;NF.kanal=kanal;
  var h='<h2>'+esc(vgTypLabel(typ,kanal))+'</h2><p><b>'+esc(kName(k))+'</b><br>'+esc(kAddr(k))+(kTel1(k)?' · '+esc(kTelText(k)):'')+'</p>';
  var dup=k?recs('vorgang').filter(function(x){return x.kundeId===k.id&&x.status!=='abgeschlossen'}).sort(function(x,y){return (y.createdAt||0)-(x.createdAt||0)}):[];
  if(dup.length){var same=dup.some(function(x){return x.typ===typ});
    h+='<div class="note warn" style="margin:12px 0 0"><b>'+(same?'Achtung: Für diesen Kunden ist schon ein offener '+esc(vgTypLabel(typ,kanal))+' erfasst.':'Für diesen Kunden gibt es schon einen offenen Eintrag.')+'</b> Bitte prüfen, bevor du einen neuen anlegst.'+
      dup.slice(0,3).map(function(x){return '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;margin-top:8px"><span>'+esc(vgTypLabel(x.typ,x.kanal))+' · '+esc(fmtStamp(x.at||x.createdAt).split(',')[0])+(x.text?' · '+esc(String(x.text).replace(/\s+/g,' ').slice(0,50)):'')+(vgZustName(x)?' · '+esc(vgZustName(x)):'')+'</span><button type="button" class="btn sm" data-act="open-vg" data-id="'+esc(x.id)+'">Öffnen</button></div>'}).join('')+
      (dup.length>3?'<div style="margin-top:6px">… und '+(dup.length-3)+' weitere</div>':'')+'</div>'}
  if(kind==='telefon')h+=nfArtRows();
  else h+='<div class="grp" style="margin-top:12px"><span class="lab">Um was geht es?</span><div class="seg">'+['reklamation','rueckruf','support'].map(function(t){return '<button type="button" data-act="vg-typ" data-v="'+t+'" aria-pressed="'+(typ===t)+'">'+esc(vgTypLabel(t,kanal))+'</button>'}).join('')+'</div></div>';
  h+='<div class="fld" style="margin-top:12px"><span class="lab">'+vgTextLab(typ)+'</span><textarea id="nfText" rows="4" placeholder="'+esc(vgTextPh(typ,kanal))+'">'+esc(NF.text||'')+'</textarea></div>';
  if(typ==='rueckruf')h+='<div class="grid"><label class="fld"><span class="lab">Rückruf bis (optional)</span><input id="nfDatum" type="date" value="'+esc(NF.datum||'')+'"></label><label class="fld"><span class="lab">Zeit</span><input id="nfZeit" type="time" value="'+esc(NF.zeit||'')+'"></label>'+
    '<label class="fld wide"><span class="lab">Rückrufnummer (falls abweichend)</span><input id="nfRufnr" type="tel" value="'+esc(NF.rufnr||'')+'" placeholder="'+esc(kTelText(k)||'')+'" autocomplete="off"></label></div>';
  if(typ==='reklamation'){
    h+='<div class="grp" style="margin-top:12px"><span class="lab">Art der Reklamation (optional)</span><div class="seg">'+VG_RKAT.slice(1).map(function(o){return '<button type="button" data-act="vg-rkat" data-v="'+o[0]+'" aria-pressed="'+((NF.rkat||'')===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>';
    var ol=k?auftraegeOf(k,true).slice(0,6):[];
    h+='<div class="match" style="background:var(--surface-2);border-color:var(--line)"><b>Betrifft einen bestehenden Auftrag?</b>Optional. Lässt sich später ändern.<div class="actions"><button type="button" class="btn" data-act="vg-bezug" data-id="" aria-pressed="'+(!NF.bezug)+'">Kein bestimmter Auftrag</button>'+
      ol.map(function(a){return '<button type="button" class="btn" data-act="vg-bezug" data-id="'+esc(a.id)+'" aria-pressed="'+(NF.bezug===a.id)+'">'+esc((a.nr||'Ohne Nr.')+' · '+ART[auftragArt(a)])+'</button>'}).join('')+'</div></div>';
  }
  h+='<div class="grid"><label class="fld"><span class="lab">Aufgenommen von</span><input id="nfVon" value="'+esc(NF.von!=null?NF.von:(lsGet('servicemappe.lastStaff')||werIch()))+'"></label><label class="fld"><span class="lab">Zuständig</span><select id="nfZust">'+vgZustOptions(NF.zust||'')+'</select></label></div>'+
    '<div class="grp"><span class="lab">Quelle</span><div class="seg">'+Object.keys(VG_KANAL).map(function(c){return '<button type="button" data-act="vg-kanal" data-v="'+c+'" aria-pressed="'+(kanal===c)+'">'+VG_KANAL[c]+'</button>'}).join('')+'</div></div>'+
    '<p class="hint" style="margin:10px 0 0">Der Eintrag kommt in die Pendenzenliste. Daraus lässt sich später ein Auftrag erstellen.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="vg-create">Speichern</button></div>';
  openDialog(h,{modal:true});
}
function vgCreate(){
  nfKeep();var k=rec(NF.kundeId);if(!k){toast('Bitte zuerst einen Kunden wählen.');return}
  var typ=NF.vgTyp||'reklamation',kanal=NF.kanal||'telefon',txt=String(NF.text||'').trim();
  if(!txt){toast(typ==='rueckruf'?'Bitte kurz festhalten, worum es beim Rückruf geht.':'Bitte das Anliegen eintragen.');return}
  var von=String(NF.von||'').trim();if(von)lsSet('servicemappe.lastStaff',von);
  var v=newRec('vorgang',{kundeId:k.id,kanal:kanal,typ:typ,text:txt,status:'offen',von:von,at:Date.now(),
    faellig:(typ==='rueckruf'&&NF.datum)?{datum:NF.datum,zeit:NF.zeit||''}:null,rufnr:typ==='rueckruf'?String(NF.rufnr||'').trim():'',
    rkat:typ==='reklamation'?(NF.rkat||''):'',bezugId:typ==='reklamation'?(NF.bezug||null):null,folgeIds:[]});
  if(NF.zust){var zu=rec(NF.zust);if(zu){v.zugewiesen=zu.id;v.zugewiesenName=zu.name||'';touch(v,{now:true});vgLog(v,'Zuständig: '+(zu.name||'?'))}}
  vgIdxReset();closeDialog();go('vorgang',{id:v.id});toast(vgTypLabel(typ,kanal)+' erfasst, steht in den Pendenzen');
}
function newsletterHTML(k,pfx){
  var on=!!k.newsletter;
  return '<div class="grp nlrow"><label class="chkrow"><input type="checkbox" data-act="newsletter" data-pfx="'+pfx+'"'+(on?' checked':'')+'><span>Für den Newsletter angemeldet</span></label><span class="fhint">'+newsletterHint(k)+'</span></div>';
}
function newsletterHint(k){return 'Nur anhaken, wenn der Kunde dem Newsletter zugestimmt hat.'+(k.newsletter&&k.newsletterAt?' Zugestimmt am '+esc(fmtDate(isoOf(k.newsletterAt)))+(k.newsletterVon?' (erfasst von '+esc(k.newsletterVon)+')':'')+'.':'')}


/* Adminbereich: Newsletter-Übersicht. Der Versand selbst wird manuell ausgelöst, hier steht nur, wer angemeldet ist. */
function newsletterZahlen(){
  var ks=recs('kunde'),an=ks.filter(function(k){return k.newsletter}),no=ks.filter(function(k){return !k.newsletter});
  function mail(k){return String(k.email||'').trim()}
  return {ks:ks,an:an,no:no,anOhne:an.filter(function(k){return !mail(k)}).length,noMit:no.filter(mail).length};
}
function newsletterAdminHTML(){
  var z=newsletterZahlen();
  function byName(a,b){return kName(a).localeCompare(kName(b),'de')}
  function row(k){var m=String(k.email||'').trim();
    return '<button class="orow" data-act="open-k" data-id="'+esc(k.id)+'"><span class="who">'+esc(kName(k)||k.firma||'Ohne Namen')+'</span><span class="meta">'+(m?esc(m):'<b style="color:var(--warn)">Keine E-Mail-Adresse</b>')+(k.kundenNr?' · Kunden-Nr. '+esc(k.kundenNr):'')+'</span>'+
      (k.newsletter&&k.newsletterAt?'<span class="meta">Angemeldet am '+esc(fmtDate(isoOf(k.newsletterAt)))+(k.newsletterVon?' · erfasst von '+esc(k.newsletterVon):'')+'</span>':'')+'</button>'}
  function lst(titel,list,hint){return '<details class="nl-det"><summary>'+titel+' <span class="cnt">'+list.length+'</span></summary>'+(hint?'<p class="hint" style="margin:0 0 8px">'+hint+'</p>':'')+
    (list.length?list.slice().sort(byName).slice(0,500).map(row).join('')+(list.length>500?'<p class="hint">Es werden die ersten 500 angezeigt.</p>':''):'<div class="emptyline">Niemand.</div>')+'</details>'}
  return '<div class="card"><h2>Newsletter <span class="cnt">'+z.an.length+'</span></h2>'+
    '<p class="hint" style="margin:0 0 10px">Wer den Newsletter bekommen will.'+qh('Wer sich für den Newsletter angemeldet hat. Den Haken setzt man beim Kunden unter „Kundendaten“. Der Versand selbst wird manuell ausgelöst.')+'</p>'+
    '<div class="kzgrid"><div><span>Angemeldet</span><b>'+z.an.length+'</b></div><div><span>Noch nicht angemeldet</span><b>'+z.no.length+'</b></div>'+
    '<div class="'+(z.anOhne?'red':'')+'"><span>Angemeldet, aber ohne E-Mail</span><b>'+z.anOhne+'</b></div><div><span>Nicht angemeldet, mit E-Mail</span><b>'+z.noMit+'</b></div></div>'+
    '<div style="margin-top:14px">'+lst('Angemeldet',z.an,z.anOhne?'Ohne E-Mail-Adresse: '+z.anOhne+'. Die Adresse beim Kunden ergänzen.':'')+lst('Noch nicht angemeldet',z.no,'')+'</div></div>';
}

/* ---------- Rückruf-Erinnerung: 10 Minuten vorher und solange fällig. Banner auf jeder Seite, Block ganz oben auf „Heute“ ---------- */
var VG_VORLAUF=10;
function vgErinnerTs(v){var f=v.faellig;if(!f||!f.datum)return null;return new Date(f.datum+'T'+(f.zeit||'08:00')+':00').getTime()}
function vgDue(){var now=Date.now();return vgOffene().filter(function(v){var t=vgErinnerTs(v);return v.typ==='rueckruf'&&t&&t-now<=VG_VORLAUF*60000&&(!v.zugewiesen||vgMein(v))}).sort(function(x,y){return vgErinnerTs(x)-vgErinnerTs(y)})}
function vgDueText(v){var d=vgErinnerTs(v)-Date.now(),m=Math.round(Math.abs(d)/60000);
  if(Math.abs(d)<60000)return 'jetzt';
  if(d>0)return 'in '+m+(m===1?' Minute':' Minuten');
  if(m<60)return 'seit '+m+(m===1?' Minute':' Minuten')+' überfällig';
  if(m<1440)return 'seit '+Math.floor(m/60)+(Math.floor(m/60)===1?' Stunde':' Stunden')+' überfällig';
  var tg=Math.floor(m/1440);return 'seit '+tg+(tg===1?' Tag':' Tagen')+' überfällig'}
function vgDueZeit(v){var f=v.faellig||{};return f.zeit?f.zeit+' Uhr':'heute'}
function vgDueNum(v){var k=kundeOf(v);return String(v.rufnr||'').trim()||(k?kTel1(k):'')}
function vgDueCall(v,cls){var n=vgDueNum(v);return n&&pPhone()?'<a class="'+cls+'" href="'+telHref(n)+'" data-stop="1">'+I.call+'Anrufen</a>':''}
function vgDueHTML(){
  var l=vgDue(),key=l.length?l.map(function(v){return v.id+':'+vgErinnerTs(v)}).join('|')+'|'+Math.floor(Date.now()/60000):'';S._vgKey=key;
  if(!l.length)return '';
  var late=l.some(function(v){return vgErinnerTs(v)<Date.now()});
  return dsec('Rückruf fällig',l.length,l.map(function(v){var k=kundeOf(v),sp=vgErinnerTs(v)<Date.now();
    return '<div class="vgdue'+(sp?' late':'')+'"><div class="vgdue-t"><b>'+esc(vgDueZeit(v))+' · '+esc(kShort(k))+'</b><span>'+esc(vgDueText(v))+(v.text?' · '+esc(String(v.text).replace(/\s+/g,' ').slice(0,70)):'')+'</span></div>'+
      '<div class="vgdue-a">'+vgDueCall(v,'btn sm primary')+'<button class="btn sm" data-act="vp-vs" data-id="'+esc(v.id)+'">Verschieben</button><button class="btn sm" data-act="open-vg" data-id="'+esc(v.id)+'">Öffnen</button></div></div>'}).join(''),late?'red':'gold');
}
function vgBarRender(){
  var bar=document.getElementById('vgBar');
  if(!Auth.unlocked||(S.view==='home'&&S.tab==='dash')){if(bar)bar.remove();return}
  var hide=S.vgHide||{},l=vgDue().filter(function(v){return hide[v.id]!==vgErinnerTs(v)});
  if(!l.length){if(bar)bar.remove();return}
  var v=l[0],k=kundeOf(v),sp=vgErinnerTs(v)<Date.now();
  if(!bar){bar=document.createElement('div');bar.id='vgBar';bar.setAttribute('role','status');document.body.appendChild(bar)}
  bar.className='vgbar'+(sp?' late':'');
  bar.innerHTML='<div class="vgbar-t"><b>Rückruf '+esc(vgDueZeit(v))+' · '+esc(kShort(k))+'</b><span>'+esc(vgDueText(v))+(l.length>1?' · +'+(l.length-1)+' weitere':'')+'</span></div>'+
    '<div class="vgbar-a">'+vgDueCall(v,'vgb primary')+'<button type="button" class="vgb" data-act="vp-vs" data-id="'+esc(v.id)+'">Verschieben</button><button type="button" class="vgb" data-act="open-vg" data-id="'+esc(v.id)+'">Öffnen</button><button type="button" class="vgb x" data-act="vp-bar-x" data-id="'+esc(v.id)+'" aria-label="Ausblenden">✕</button></div>';
}
function vgTick(){
  if(!Auth.unlocked)return;vgBarRender();
  if(S.view==='home'&&S.tab==='dash'){var l=vgDue(),key=l.length?l.map(function(v){return v.id+':'+vgErinnerTs(v)}).join('|')+'|'+Math.floor(Date.now()/60000):'';if(key!==S._vgKey&&!document.getElementById('scrim'))refreshView()}
}
setInterval(function(){try{vgTick()}catch(e){}},20000);
function vgVerschiebenDialog(v){
  var f=v.faellig||{},jetzt=new Date(),nachm=jetzt.getHours()*60+jetzt.getMinutes()<15*60+30;
  function tile(m,t){return '<button class="tile" data-act="vp-vs-go" data-id="'+esc(v.id)+'" data-m="'+m+'"><b>'+t+'</b></button>'}
  openDialog('<h2>Rückruf verschieben</h2><p><b>'+esc(kShort(kundeOf(v)))+'</b>'+(f.datum?' · jetzt '+esc(fmtDate(f.datum))+(f.zeit?', '+esc(f.zeit)+' Uhr':''):'')+'</p><div class="tiles">'+
    tile('m10','In 10 Minuten')+tile('m30','In 30 Minuten')+tile('h1','In 1 Stunde')+(nachm?tile('nachm','Heute 16:00'):'')+tile('werktag','Nächster Werktag, 9:00')+'</div>'+
    '<div class="grid"><label class="fld"><span class="lab">Oder Datum</span><input id="vpVsD" type="date" value="'+esc(f.datum||todayISO())+'"></label><label class="fld"><span class="lab">Uhrzeit</span><input id="vpVsT" type="time" value="'+esc(f.zeit||'')+'"></label></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="vp-vs-go" data-id="'+esc(v.id)+'" data-m="custom">Neu ansetzen</button></div>');
}
/* ---------- Standort pro Person ----------
   Jede Person legt selbst fest, von wo aus sie startet (einer der Standorte der Firma). Gespeichert im eigenen Präferenz-Datensatz (praef_<Person>), wird abgeglichen.
   Daraus ergibt sich der Standard-Ausgangsort der Anfahrt. Im Servicegang lässt er sich wie bisher ändern. Ohne eigene Wahl gilt der Standard der Firma. */
function anfFirmBasis(){var b=settings().anfBasis;return b&&anfBasen().indexOf(b)>=0?b:anfBasen()[0]}
function standortOf(uid){var r=uid?Store.cases.get('praef_'+uid):null,s=r&&!r.deleted?r.standort:'';return s&&anfBasen().indexOf(s)>=0?s:''}
function myStandort(){return Auth.user?standortOf(Auth.user.id):''}
function prefSetStandort(v){var uid=Auth.user&&Auth.user.id;if(!uid)return;var key='praef_'+uid,r=Store.cases.get(key);
  if(!r||r.deleted)r={id:key,kind:'praef',userId:uid,createdAt:Date.now(),theme:themeNow(),bg:bgNow()};
  r.standort=v||'';Store.cases.set(key,r);touch(r,{now:true})}
function standortCardHTML(){var cur=myStandort(),o=anfBasen();
  return '<div class="card"><h2>Mein Standort</h2><p class="hint" style="margin:0 0 10px">Hier startest du meistens. Die Anfahrt zählt ab hier.'+qh('Von hier aus startest du normalerweise. Die Anfahrt wird von diesem Ort aus gerechnet. Im Servicegang lässt sich der Ausgangsort wie bisher ändern.')+'</p><div class="seg">'+
    o.map(function(x){return '<button type="button" data-act="my-standort" data-v="'+esc(x)+'" aria-pressed="'+(cur===x)+'">'+esc(x)+'</button>'}).join('')+'<button type="button" data-act="my-standort" data-v="" aria-pressed="'+(!cur)+'">Nicht festgelegt</button></div>'+
    (cur?'':'<p class="hint" style="margin:10px 0 0">'+uiSatz('Ohne Auswahl gilt der Standard der Firma: von @ aus.',esc(anfFirmBasis()))+'</p>')+'</div>'}
function standortFrageHTML(){if(!Auth.user||myStandort()||S.standortHide)return '';
  return '<div class="note gold" style="margin:0 0 14px"><b>Von wo aus startest du?</b> Die Anfahrt wird von deinem Standort aus gerechnet. Du kannst das später in den Einstellungen ändern.<div class="actions">'+
    anfBasen().map(function(x){return '<button type="button" class="btn primary sm" data-act="my-standort" data-v="'+esc(x)+'">'+esc(x)+'</button>'}).join('')+'<button type="button" class="btn sm" data-act="standort-later">Später</button></div></div>'}

/* ---------- Zuständigkeit, Erfassung und Abschluss ----------
   Der Ersteller wird beim Anlegen gespeichert und beim Abgleich nie überschrieben. Beim Abschluss wird festgehalten, wer abgeschlossen hat.
   Zuständig ist, wem der nächste offene Servicegang zugewiesen ist (sonst der letzte zugewiesene). Beim Verkauf: wer ihn erfasst hat. */
function verantwortlich(a,es){if(!a||a.kind!=='auftrag')return '';es=es||einsaetzeOf(a);
  var off=es.filter(function(e){return e.status!=='erledigt'&&e.zugewiesen}).sort(function(x,y){return (terminTs(x)||9e15)-(terminTs(y)||9e15)});
  if(off.length)return off[0].zugewiesen;
  var z=es.filter(function(e){return e.zugewiesen});if(z.length)return z[z.length-1].zugewiesen;
  return a.art==='verkauf'?(a.createdBy||''):''}
function ucWer(a){return a&&a.kind==='auftrag'?verantwortlich(a):((a&&a.createdBy)||'')}
function auftragZusatz(a){var es=einsaetzeOf(a),p=[];if(es.length>=2)p.push(es.length+' Servicegänge');
  var w=verantwortlich(a,es);if(w&&a.status!=='abgeschlossen'){var u=rec(w);if(u&&u.name)0}
  return p.length?' · '+p.join(' · '):''}
function lastCloseBy(a){var l=(a.closeLog||[]).filter(function(x){return x.action==='abgeschlossen'});return l.length?(l[l.length-1].by||''):''}
function auftragMetaHTML(a){var p=[],n=anzeigeName(a.createdBy,a.createdByName);
  p.push('Erfasst'+(n?' von '+ucChip(a)+'<b>'+esc(n)+'</b>':'')+(a.createdAt?' am '+esc(fmtStamp(a.createdAt)):''));
  if(a.status==='abgeschlossen'&&a.closedAt){var c=anzeigeName(a.closedBy,a.closedByName)||lastCloseBy(a);p.push('Abgeschlossen'+(c?' von <b>'+esc(c)+'</b>':'')+' am '+esc(fmtStamp(a.closedAt)))}
  var w=verantwortlich(a),u=w?rec(w):null;if(u&&u.name&&a.status!=='abgeschlossen')p.push('Verantwortlich: <b>'+esc(u.name)+'</b>');
  var h='<p class="hint ameta" style="margin:0 0 12px">'+p.join(' · ')+'</p>';
  if(isAdmin())h+='<p class="hint ameta" style="margin:-6px 0 12px">'+abgleichText(abgleichInfo(a))+'</p>';
  return h}

/* ---------- Abgleich-Hinweis pro Auftrag ----------
   Beim Abgleich merkt sich jedes empfangene Datensatz, von welchem Gerät es kam (rxFrom/rxAt/rxUpd). Eigene Änderungen gelten als abgeglichen,
   sobald sie an ein anderes Gerät gesendet wurden. Die Angabe gilt für dieses Gerät. */
function abgleichInfo(a,es,devs){es=es||einsaetzeOf(a);devs=devs||SyncLog.list();
  var top=a;es.forEach(function(e){if((e.updatedAt||0)>(top.updatedAt||0))top=e});var ch=top.updatedAt||0;
  if(top.rxUpd&&top.rxUpd===top.updatedAt)return {st:'rx',ch:ch,at:top.rxAt||0,dev:top.rxFrom||''};
  if(!devs.length)return {st:'nie',ch:ch};
  var ok=devs.filter(function(d){return (d.tx||0)>=ch}).sort(function(x,y){return y.tx-x.tx});
  if(ok.length)return {st:'ok',ch:ch,at:ok[0].tx,dev:ok[0].name,n:ok.length,von:devs.length};
  return {st:'offen',ch:ch}}
function fmtKurz(t){if(!t)return '';var d=new Date(t);return pad2(d.getDate())+'.'+pad2(d.getMonth()+1)+'., '+pad2(d.getHours())+':'+pad2(d.getMinutes())}
function abgleichKurz(ab){
  if(ab.st==='rx')return 'von '+(ab.dev?'„'+esc(ab.dev)+'“ ':'')+'erhalten '+esc(fmtKurz(ab.at));
  if(ab.st==='ok')return 'abgeglichen '+esc(fmtKurz(ab.at))+' mit „'+esc(ab.dev)+'“'+(ab.von>1?' ('+ab.n+' von '+ab.von+' Geräten)':'');
  if(ab.st==='offen')return 'noch nicht abgeglichen';
  return 'noch kein Abgleich mit einem anderen Gerät'}
function abgleichText(ab){return 'Letzte Änderung '+esc(fmtStamp(ab.ch))+' · Abgleich: '+abgleichKurz(ab)+'.'}

