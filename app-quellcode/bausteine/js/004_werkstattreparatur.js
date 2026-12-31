/* ---------- Werkstattreparatur (WR) ----------
   Bisher hiess der Einsatz beim Kunden „Reparatur“; er heisst neu Serviceeinsatz (SR). Für Geräte, die in der Werkstatt
   repariert werden, gibt es den eigenen Typ Werkstattreparatur, ohne Anfahrt. */
var TYPN={SR:'Serviceeinsatz',WR:'Werkstattreparatur',IA:'Installation'};
var TYPN_EN={SR:'On-site service',WR:'Workshop repair',IA:'Installation'};
function typName(t){return TYPN[t]||'Servicegang'}
var BEM_WR=[['Ersatzteil ist bestellt. Die Reparatur folgt nach Lieferung.'],['Das Gerät ist repariert und kann abgeholt werden.'],
  ['Gerät wird zur Reparatur an den Hersteller eingesendet. Wir melden uns, sobald es zurück ist.'],['Eine Reparatur ist wirtschaftlich nicht sinnvoll. Wir beraten Sie gerne zu einem Ersatz.'],
  ['Bitte melden Sie sich, falls der Fehler erneut auftritt.']];
var PREP_WR={id:'vorbereitung',t:'Vorbereitung',d:'Nur für dich, nicht auf dem Formular.',tip:'Stundenansatz und Termin. Bei einer Werkstattreparatur gibt es keine Anfahrt.',special:'prep',intern:1};
SCHEMA.SR.name='Serviceeinsatz';SCHEMA.SR.long='Servicerapport Serviceeinsatz';
var FEHLER_KUNDE_ITEMS=[];

/* Umordnung und Beschriftung des Serviceeinsatz-Formulars (Rückmeldung aus dem Betrieb, 14.11.) */
(function(){
  var S=SCHEMA.SR.sections,by={};
  S.forEach(function(s){by[s.id]=s});
  /* Abrechnung → Abrechnungsmethode, wandert in den Abschnitt Verrechnungsart & Infos */
  var ab=(by.auftrag.items||[]).filter(function(i){return i.id==='abrechnung'});
  by.auftrag.items=(by.auftrag.items||[]).filter(function(i){return i.id!=='abrechnung'});
  if(ab[0]){ab[0].l='Abrechnungsmethode';by.ergebnis.items=ab.concat(by.ergebnis.items)}
  /* Einsatz entfällt. Termin steht in der Vorbereitung (Datum/Zeit), Serviceart und Techniker bei den Service-Leistungen */
  var _au=by.auftrag.items||[],_ort=_au.filter(function(i){return i.id==='ort'}),_tech=_au.filter(function(i){return i.grid&&i.grid.some(function(f){return f.k==='techniker'})});
  if(_ort[0])_ort[0].l='Serviceart';
  if(by.leistung)by.leistung={id:'leistung',t:'Serviceart',short:'Serviceart',d:'',items:_ort.concat(by.leistung.items||[])};
  /* Fehlerbild Kunde gehört zur Serviceart; der eigene Menüpunkt entfällt */
  if(by.fehlerkunde){FEHLER_KUNDE_ITEMS=by.fehlerkunde.items||[];if(by.leistung)by.leistung.items=(by.leistung.items||[]).concat(FEHLER_KUNDE_ITEMS)}
  by.ergebnis.t='Verrechnungsart & Infos';delete by.ergebnis.d;
  /* Plattform und Multiroom zusammenfassen */
  if(by.multiroom){by.plattform.items=(by.plattform.items||[]).concat(by.multiroom.items||[]);by.plattform.t='Plattform und Multiroom';delete by.plattform.d}
  /* Zeit und Kosten heisst neu Auftragsabschluss */
  if(by.kosten){by.kosten.t='Auftragsabschluss'}
  /* Reihenfolge: Netzwerk nach Gerät, Plattform hinter Fehlerbild, Goldene Reihenfolge nach Bestandsaufnahme */
  var ord=['kunde','vorbereitung','leistung','geraet','netzwerk','plattform','bestand','diagnose','arbeiten','ergebnis','material','zeit','kosten','uebersicht','unterschrift'];
  var neu=[];ord.forEach(function(id){if(by[id])neu.push(by[id])});
  S.forEach(function(s){if(neu.indexOf(s)<0&&s.id!=='multiroom'&&s.id!=='auftrag'&&s.id!=='leistung'&&s.id!=='fehlerkunde')neu.push(s)});
  SCHEMA.SR.sections=neu;
})();

SCHEMA.WR={code:'WR-01',name:'Werkstattreparatur',long:'Werkstattrapport Reparatur',nrKey:'reparatur_nr',nrLabel:'Auftrags-Nr.',staffKey:'techniker',staffLabel:'Techniker',icon:'wrench',
  sigText:'Der Kunde bestätigt die Rückgabe des Geräts, die ausgeführten Arbeiten und die angegebene Zeit.',sigLabel:'Kunde (Rückgabe)',
  rows:SCHEMA.SR.rows,
  sections:[{id:'kunde',t:'Kunde',d:'Änderungen an Kunden gelten sofort für alle Aufträge dieses Kunden.',special:'kunde'},PREP_WR,Object.assign({},SEC_LEISTUNG,{items:SEC_LEISTUNG.items.concat(FEHLER_KUNDE_ITEMS)}),
    {id:'auftrag',t:'Annahme',d:'Eingang in der Werkstatt, Techniker und Abrechnung.',items:[
      {grid:[{k:'datum',l:'Eingang am',type:'date',noDash:1},{k:'techniker',l:'Techniker',suggest:1}]},
      {type:'single',id:'eingang',l:'Gerät kam',opts:[['eingang_gebracht','Vom Kunden gebracht'],['eingang_abgeholt','Von uns abgeholt'],['eingang_versand','Per Post / Versand'],['eingang_service','Aus Serviceeinsatz mitgenommen']]},
      {type:'multi',id:'abrechnung',l:'Abrechnung',opts:[['abrechnung_garantie','Garantie'],['abrechnung_garverl','Garantieverlängerung'],['abrechnung_kulanz','Kulanz'],['abrechnung_kosten','Kostenpflichtig'],['abrechnung_kva','Kostenvoranschlag verlangt']]},
      {grid:[{k:'zubehoer',l:'Zubehör erhalten',ph:'Fernbedienung, Kabel, Netzteil …',wide:1,noDash:1,big:1}]}]},
    {id:'plattform',t:'Gerätetyp',d:'Art des Geräts — sie bestimmt, welche Diagnoseschritte passen. Beim Gerät aus dem Katalog meist schon vorbelegt.',items:[
      {type:'single',id:'plattform',l:'Gerätetyp',opts:[['plattform_analog','Analog / klassisch'],['plattform_digital','Digital, ohne Netzwerk'],['plattform_netz','Netzwerkfähig'],['plattform_smart','Smart / App-gesteuert']]}]},
    {id:'geraet',t:'Gerät',d:'Das Gerät aus den Geräten des Auftrags. Seriennummer und Foto sind freiwillig.',items:[
      {grid:[{k:'fw_nachher',l:'Firmware nachher',noDash:1}]}]},
    {id:'multiroom',t:'Multiroom-Plattform',short:'Multiroom',d:'Steuer- bzw. Multiroom-System des Kunden. Für die Planung der Integration — nicht auf dem Werkstattrapport.',items:[
      {type:'multi',id:'mrp',l:'System beim Kunden',opts:[['mrp_haus','Haussteuerung'],['mrp_multiroom','Multiroom-System'],['mrp_sprache','Sprachsteuerung'],['mrp_app','Hersteller-App']],free:{k:'mrp_frei',l:'Anderes / Version'}}]},
    SCHEMA.SR.sections.filter(function(s){return s.id==='bestand'})[0],
    {id:'arbeiten',t:'Ausgeführte Arbeiten',short:'Arbeiten',d:'Ein Feld für Befund und ausgeführte Arbeiten. Steht so auf dem Werkstattrapport, den der Kunde erhält.',items:[
      {stack:[{k:'arbeiten',l:'Ausgeführte Arbeiten',type:'area',rows:8}]},
      {type:'vorlage',typ:'befund',target:'in-arbeiten'},
      {type:'vorlage',typ:'arbeiten',target:'in-arbeiten'}]},
    {id:'ergebnis',t:'Ergebnis und Bemerkungen',short:'Ergebnis',d:'Ergebnis und Bemerkungen in einem Feld. Die Auswahl darunter fügt Text ein.',items:[
      {stack:[{k:'bemerkungen',l:'Ergebnis und Bemerkungen',type:'area',rows:6,ph:'Ergebnis, offene Punkte, Hinweise für den Kunden'}]},
      {type:'ddins',l:'Ergebnis',target:'bemerkungen',opts:['Behoben','Provisorisch','Ersatzteil bestellt','Einsendung Hersteller','Nicht reparierbar','Sicherheitsprüfung (EN 50678)']},
      {type:'ddins',l:'Vorschläge',target:'bemerkungen',list:BEM_WR}]},
    {id:'material',t:'Material und Ersatzteile',short:'Material',d:'Ersatzteile und verbautes Material.',items:[{type:'rows'}]},
    {id:'zeit',t:'Zeit',d:'Arbeitszeit messen oder von Hand nachtragen.',items:[
      {type:'timer'}]},
    {id:'rueckgabe',t:'Rückgabe',d:'Wie das Gerät zum Kunden zurückkommt.',items:[
      {type:'single',id:'rueckgabe',l:'Rückgabe',opts:[['rueck_abholung','Abholung im Geschäft'],['rueck_versand','Versand / Rücksendung'],['rueck_lieferung','Lieferung durch uns']]},
      {grid:[{k:'rueck_datum',l:'Rückgabe am',type:'date'}]}]},
    COSTS,
    {id:'uebersicht',t:'Übersicht',special:'overview'},
    {id:'unterschrift',t:'Unterschrift',special:'sign'}]};
(function(){var h=HILFE.SR||{};SCHEMA.WR.sections.forEach(function(sec){(sec.items||[]).forEach(function(it){
  (it.grid||it.stack||[]).forEach(function(f){if(h[f.k]&&!f.hint)f.hint=h[f.k]});var key=it.id?'#'+it.id:(it.type?'#'+it.type:'');if(key&&h[key]&&!it.hint)it.hint=h[key]})})})();
SCHEMA.SR.sections.forEach(function(s){if(s.id==='kunde')s.d='Änderungen an Kunden gelten sofort für alle Aufträge dieses Kunden.'});
SCHEMA.IA.sections.forEach(function(s){if(s.id==='kunde')s.d='Änderungen an Kunden gelten sofort für alle Aufträge dieses Kunden.'});
function isRep(t){return t==='SR'||t==='WR'||t==='SF'}
/* Englische Texte für die Formulare */
Object.assign(EN_TXT,{'Serviceeinsatz':'On-site service','Werkstattreparatur':'Workshop repair','Annahme':'Intake','Eingang am':'Received on','Gerät kam':'Device received',
  'Vom Kunden gebracht':'Brought by customer','Von uns abgeholt':'Collected by us','Per Post / Versand':'By post / shipping','Aus Serviceeinsatz mitgenommen':'Taken from on-site service',
  'Rückgabe':'Return','Rückgabe am':'Returned on','Abholung im Geschäft':'Collection at the store','Versand / Rücksendung':'Shipping / return','Lieferung durch uns':'Delivery by us',
  'Ersatzteil bestellt':'Spare part ordered','Nicht reparierbar':'Not repairable','Befund, Arbeiten, Bemerkungen':'Findings, work, remarks','Material und Ersatzteile':'Material and spare parts','Zeit und Ergebnis':'Time and result'});

function kName(k){if(!k)return '';var n=[k.vorname,k.nachname].filter(Boolean).join(' ');var a=k.anrede&&k.anrede!=='Firma'?k.anrede+' ':'';
  if(k.firma&&!n)return k.firma;return (a+n).trim()+(k.firma&&n?', '+k.firma:'')}
function kShort(k){if(!k)return 'Kunde offen';if(k.anrede==='Firma'||(!k.nachname&&k.firma))return k.firma||k.nachname||'Firma';
  return ((k.anrede&&k.anrede!=='Firma'?k.anrede+' ':'')+(k.nachname||k.vorname||'')).trim()||'Kunde ohne Namen'}
function kAddr(k){if(!k)return '';return [k.strasse,[k.plz,k.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')}
function digits(s){return String(s||'').replace(/\D/g,'').replace(/^0041/,'0').replace(/^41(?=\d{9}$)/,'0')}
function telKey(s){var d=digits(s);return d.length>=9?d.slice(-9):''}
function normName(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'')}
/* ---------- Telefonnummern: Handy und Festnetz getrennt, nur Schweizer Nummern ---------- */
var CH_MOBIL=['075','076','077','078','079'];
var CH_FEST={'021':'Lausanne','022':'Genf','024':'Yverdon','026':'Freiburg','027':'Wallis','031':'Bern','032':'Biel, Neuenburg','033':'Thun','034':'Burgdorf','041':'Luzern','043':'Zürich','044':'Zürich','052':'Winterthur','055':'Rapperswil','056':'Baden','058':'Firmennetz','061':'Basel','062':'Olten, Aarau','071':'St. Gallen','081':'Chur','091':'Tessin'};
/* Eingabe in nationale Ziffern umwandeln: +41 79 … und 0041 79 … werden zu 079 … */
function telNat(raw){
  var s=String(raw||'').trim(),d=s.replace(/\D/g,'');
  if(!d)return '';
  if(/^\+/.test(s))return d.indexOf('41')===0?'0'+d.slice(2):'+'+d;
  if(/^00/.test(d))return d.indexOf('0041')===0?'0'+d.slice(4):'+'+d.slice(2);
  if(/^41\d{9}$/.test(d))return '0'+d.slice(2);
  return d[0]==='0'?d:'0'+d;
}
function telFmt(n){n=String(n||'');if(n[0]==='+')return n;return [n.slice(0,3),n.slice(3,6),n.slice(6,8),n.slice(8,10)].filter(Boolean).join(' ')}
/* Während des Tippens: Leerzeichen setzen, +41 umwandeln, höchstens 10 Ziffern */
function telLive(raw){
  var s=String(raw||''),d=s.replace(/\D/g,'');
  if(/^\s*\+/.test(s)){if(d.length<2||d.indexOf('41')!==0)return '+'+d;d='0'+d.slice(2)}
  else if(/^00/.test(d)){if(d.length<4||d.indexOf('0041')!==0)return d;d='0'+d.slice(4)}
  else if(/^41\d{9}$/.test(d))d='0'+d.slice(2);
  if(!d)return '';
  if(d[0]!=='0')d='0'+d;
  return telFmt(d.slice(0,10));
}
function telCheck(raw){
  if(!String(raw||'').trim())return {ok:true,leer:true};
  var n=telNat(raw);
  if(n[0]==='+')return {ok:false,err:'Nur Schweizer Nummern. Bitte mit 0 oder +41 beginnen.'};
  if(n.length<10){var f=10-n.length;return {ok:false,kurz:true,fehlt:f,err:'Unvollständig, es '+(f===1?'fehlt 1 Ziffer':'fehlen '+f+' Ziffern')+'.'}}
  if(n.length>10)return {ok:false,err:'Zu lang. Schweizer Nummern haben 10 Ziffern.'};
  var v=n.slice(0,3);
  if(CH_MOBIL.indexOf(v)>=0)return {ok:true,typ:'mobil',nat:n,fmt:telFmt(n),info:'Handynummer'};
  if(CH_FEST[v])return {ok:true,typ:'festnetz',nat:n,fmt:telFmt(n),info:'Festnetz '+v+' · '+CH_FEST[v]};
  return {ok:false,err:'Die Vorwahl '+v+' gibt es so nicht. Handy: 075 bis 079, Festnetz z. B. 044, 043, 052.'};
}
function telHref(v){var n=telNat(v);return 'tel:'+(n[0]==='0'?'+41'+n.slice(1):n)}
function kTelSync(k){if(k)k.tel=[k.mobil,k.festnetz].filter(Boolean).join(' / ')}
/* Ältere Daten kennen nur ein Feld „Telefon“: Nummern auf Handy und Festnetz verteilen, Unklares bleibt zum Prüfen stehen */
function kTelMigrate(k){
  if(!k||k.kind!=='kunde'||k.deleted)return false;
  var abgeleitet=[k.mobil,k.festnetz].filter(Boolean).join(' / ');
  if(String(k.tel||'')===abgeleitet)return false;
  var rest=[];
  String(k.tel||'').split(/\s*(?:\/|,|;|\||\bund\b|\boder\b)\s*/i).forEach(function(p){
    p=p.trim();if(!p)return;
    var c=telCheck(p.replace(/^[^\d+]+/,''));
    if(c.ok&&!c.leer){var ty=c.typ==='any'?(!k.mobil?'mobil':'festnetz'):c.typ;if(!k[ty])k[ty]=c.fmt;else if(telNat(k[ty])!==c.nat)rest.push(p)}
    else rest.push(p);
  });
  if(rest.length){var alt=String(k.telAlt||'');rest.forEach(function(r){if(alt.indexOf(r)<0)alt=(alt?alt+' / ':'')+r});k.telAlt=alt}
  kTelSync(k);
  return true;
}
function telMigrateAll(){var n=0;recs('kunde').forEach(function(k){if(kTelMigrate(k)){Local.put(k);n++}});return n}
function kTel1(k){return k?(k.mobil||k.festnetz||''):''}
function kTelText(k){if(!k)return '';var t=[k.mobil?'Handy '+k.mobil:'',k.festnetz?'Festnetz '+k.festnetz:''].filter(Boolean).join(', ');return t||k.telAlt||''}
function kTelDigits(k){return k?[k.mobil,k.festnetz,k.telAlt].map(function(v){return String(v||'').replace(/\D/g,'')}).join(' '):''}
function kTelKeys(k){var out=[];if(!k)return out;[k.mobil,k.festnetz].concat(String(k.tel||'').split(/\s*\/\s*/)).forEach(function(v){var t=telKey(v);if(t&&out.indexOf(t)<0)out.push(t)});return out}
function mapHref(k){var a=kAddr(k);return a?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a):''}
function kontaktHTML(k){
  if(!k)return '';var map=mapHref(k),h='';
  if(k.mobil)h+=pPhone()?'<a class="tlink" href="'+telHref(k.mobil)+'" data-stop="1">'+I.call+'<span><small>Handy anrufen</small>'+esc(k.mobil)+'</span></a>':'<span class="tlink none" data-stop="1">'+I.call+'<span><small>Handy</small>'+esc(k.mobil)+'</span></span>';
  if(k.festnetz)h+=pPhone()?'<a class="tlink" href="'+telHref(k.festnetz)+'" data-stop="1">'+I.call+'<span><small>Festnetz anrufen</small>'+esc(k.festnetz)+'</span></a>':'<span class="tlink none" data-stop="1">'+I.call+'<span><small>Festnetz</small>'+esc(k.festnetz)+'</span></span>';
  if(!k.mobil&&!k.festnetz)h+='<span class="tlink none">'+I.call+'<span><small>Telefon</small>Keine Nummer erfasst</span></span>';
  if(k.telAlt)h+='<span class="tlink none warn">'+I.call+'<span><small>Nummer prüfen</small>'+esc(k.telAlt)+'</span></span>';
  mailsVon(k).forEach(function(m){var w=m.w?' · <span class="notr">'+esc(m.w)+'</span>':'';h+=pMail()?'<a class="tlink" href="mailto:'+esc(m.a)+'" data-stop="1">'+I.mail+'<span><small><span>E-Mail schreiben</span>'+w+'</small>'+esc(m.a)+'</span></a>':'<span class="tlink none" data-stop="1">'+I.mail+'<span><small><span>E-Mail</span>'+w+'</small>'+esc(m.a)+'</span></span>'});
  h+=map?'<a class="tlink" href="'+esc(map)+'" target="_blank" rel="noopener" data-stop="1">'+I.pin+'<span><small>Route öffnen</small>'+esc(kAddr(k))+'</span></a>':'<span class="tlink none">'+I.pin+'<span><small>Adresse</small>Fehlt noch</span></span>';
  return h;
}
function telFieldHTML(pfx,k,f){
  var v=k[f]||'',id='tel-'+pfx+'-'+f;
  return '<div class="fld telfld"><label class="lab" for="'+id+'">'+(f==='mobil'?'Handy':'Festnetz')+'</label><input id="'+id+'" data-'+pfx+'="'+f+'" data-tel="'+f+'" data-pfx="'+pfx+'" type="tel" inputmode="tel" autocomplete="off" value="'+esc(v)+'" placeholder="'+(f==='mobil'?'079 123 45 67':'044 123 45 67')+'">'+
    '<span class="fhint telmsg" id="tm-'+pfx+'-'+f+'" aria-live="polite">'+telMsg(f,telCheck(v),false,pfx)+'</span></div>';
}
function telMsg(f,c,final,pfx){
  if(c.leer)return f==='mobil'?'Nur Schweizer Handynummern, z. B. 079 123 45 67':'Nur Schweizer Festnetznummern, z. B. 044 123 45 67';
  if(c.ok&&c.typ===f)return '<span class="tel-ok">'+I.check+esc(c.info)+'</span>';
  if(c.ok)return '<span class="tel-warn">Das ist eine '+(c.typ==='mobil'?'Handynummer':'Festnetznummer')+'.</span> <button type="button" class="linkbtn inline" data-act="tel-move" data-pfx="'+pfx+'" data-f="'+f+'">Ins Feld '+(c.typ==='mobil'?'Handy':'Festnetz')+' verschieben</button>';
  if(c.kurz&&!final)return 'Noch '+c.fehlt+(c.fehlt===1?' Ziffer':' Ziffern');
  return '<span class="tel-warn">'+esc(c.err)+(final?' Nicht gespeichert.':'')+'</span>';
}
function telInput(t){
  var raw=t.value,pos=t.selectionStart==null?raw.length:t.selectionStart,f=telLive(raw);
  if(f!==raw){var i=f.length;
    if(f[0]!=='+'&&pos<raw.length){var pre=telLive(raw.slice(0,pos)).replace(/\D/g,'').length,c=0;i=0;while(i<f.length&&c<pre){if(/\d/.test(f[i]))c++;i++}}
    t.value=f;try{t.setSelectionRange(i,i)}catch(e){}}
  telStore(t,false);
}
/* Gespeichert wird nur eine gültige Nummer im passenden Feld (oder ein leeres Feld) */
function telStore(t,final){
  var pfx=t.dataset.pfx,f=t.dataset.tel,c=telCheck(t.value),ok=c.ok&&(c.leer||c.typ===f||c.typ==='any');
  var k=pfx==='nk'?(NF.nk=NF.nk||{}):curKunde();
  if(k&&ok){var v=c.leer?'':c.fmt;if(pfx!=='nk'){var kv0=kView(k);if((kv0[f]||'')!==v)kSet(k,f,v)}else if((k[f]||'')!==v){k[f]=v;kTelSync(k)}}
  if(final&&ok&&!c.leer&&t.value!==c.fmt)t.value=c.fmt;
  var m=document.getElementById('tm-'+pfx+'-'+f);if(m)m.innerHTML=telMsg(f,c,final,pfx);
  t.classList.toggle('bad',!ok&&(final||!c.kurz));
  if(ok&&k){var box=document.getElementById(pfx+'Match');if(box)box.innerHTML=matchHTML(kundeMatches(k,pfx==='nk'?null:k.id),pfx,pfx==='nk'?'use':'merge');
    var kc=document.getElementById('kContact');if(kc&&pfx==='kd')kc.innerHTML=kontaktHTML(kView(k))}
}
function telFeld(pfx,f){return $('[data-tel="'+f+'"][data-pfx="'+pfx+'"]')}
function telVerschieben(pfx,from){
  var to=from==='mobil'?'festnetz':'mobil',src=telFeld(pfx,from),dst=telFeld(pfx,to);if(!src||!dst)return;
  var k=pfx==='nk'?(NF.nk=NF.nk||{}):kView(curKunde()),alt=dst.value.trim();
  dst.value=telFmt(telNat(src.value));src.value=(k&&k[from])||'';
  telStore(dst,true);telStore(src,true);
  toast('Nummer verschoben ins Feld '+(to==='mobil'?'Handy':'Festnetz')+(alt&&alt!==dst.value&&telCheck(alt).ok?'. Die bisherige Nummer '+alt+' ist ersetzt.':'.'));
}
/* Vor dem Speichern eines neuen Kunden: falsch eingetragene Nummern verschieben, ungültige melden */
function telPruefen(pfx){
  ['mobil','festnetz'].forEach(function(f){var t=telFeld(pfx,f);if(!t)return;var c=telCheck(t.value),o=telFeld(pfx,f==='mobil'?'festnetz':'mobil');
    if(c.ok&&!c.leer&&c.typ!=='any'&&c.typ!==f&&o&&!o.value.trim())telVerschieben(pfx,f)});
  var bad=['mobil','festnetz'].map(function(f){return telFeld(pfx,f)}).filter(function(t){if(!t)return false;var c=telCheck(t.value);return !(c.ok&&(c.leer||c.typ===t.dataset.tel||c.typ==='any'))});
  if(bad.length){telStore(bad[0],true);bad[0].focus();toast('Bitte die Telefonnummer prüfen. Gespeichert werden nur gültige Schweizer Nummern.');return false}
  return true;
}

function kundeMatches(d,excludeId){
  var out=[],tks=kTelKeys(d),nn=normName((d.vorname||'')+(d.nachname||'')),nl=normName(d.nachname),st=normName(d.strasse);
  recs('kunde').forEach(function(k){
    if(k.id===excludeId)return;
    var why=[];
    if(tks.length&&kTelKeys(k).some(function(x){return tks.indexOf(x)>=0}))why.push('Telefon');
    if(nn&&nn.length>3&&normName((k.vorname||'')+(k.nachname||''))===nn)why.push('Name');
    else if(nl&&st&&normName(k.nachname)===nl&&normName(k.strasse)===st)why.push('Name und Adresse');
    if(d.firma&&normName(d.firma)&&normName(k.firma)===normName(d.firma))why.push('Firma');
    if(String(d.kundenNr||'').trim()&&String(k.kundenNr||'').trim().toLowerCase()===String(d.kundenNr).trim().toLowerCase())why.unshift('Kunden-Nr.');
    if(why.length)out.push({k:k,why:why});
  });
  return out;
}
function mergeKunde(target,src){
  var fs=['anrede','vorname','nachname','firma','strasse','plz','ort','mobil','festnetz','email','kundenNr'];
  if(!isAdmin()){fs.forEach(function(f){if(String(src[f]||'').trim())kSet(target,f,src[f])});return}
  fs.forEach(function(f){if(String(src[f]||'').trim())target[f]=src[f]});
  kTelSync(target);touch(target);kSignSoon(target);
}
/* Nächste freie Kunden-Nr.: höchste vorhandene Nummer plus 1, Präfix und Stellen bleiben (z. B. K-0041 -> K-0042) */
function naechsteKundenNr(){var best=null;recs('kunde').forEach(function(k){var m=/^(.*?)(\d+)$/.exec(String(k.kundenNr||'').trim());
  if(m){var n=parseInt(m[2],10);if(!best||n>best.n)best={p:m[1],n:n,len:m[2].length}}});
  if(!best)return 'K-0001';var s=String(best.n+1);while(s.length<best.len)s='0'+s;return best.p+s}
function auftraege(){return recs('auftrag').filter(function(a){return !a.archiviert})}
function auftraegeOf(k,mitArchiv){return recs('auftrag').filter(function(a){return a.kundeId===k.id&&(mitArchiv||!a.archiviert)}).sort(function(a,b){return (b.updatedAt||0)-(a.updatedAt||0)})}

/* Aufträge und Servicegänge */
function kundeOf(a){return a?rec(a.kundeId):null}
function einsaetzeOf(a){return recs('einsatz').filter(function(e){return e.auftragId===a.id}).sort(function(x,y){return (x.lauf||0)-(y.lauf||0)})}
function auftragOf(e){return e?rec(e.auftragId):null}
function nextLauf(a){return einsaetzeOf(a).reduce(function(m,e){return Math.max(m,e.lauf||0)},0)+1}
var ART={reparatur:'Serviceeinsatz',werkstatt:'Werkstattreparatur',installation:'Installation',bestellung:'Bestellung',anfrage:'Anfrage'};
function auftragArt(a){var es=a&&a.kind==='auftrag'?einsaetzeOf(a):[];if(es.length){var t=es[es.length-1].type;return t==='IA'?'installation':(t==='WR'?'werkstatt':'reparatur')}return (a&&a.art)||'anfrage'}
/* Szenario-Kontext für korrekte PDF-/Mail-Texte: Gerät vs. Anlage/System vs. Ware, vor Ort vs. Werkstatt */
function leistContext(a){
  var art=auftragArt(a),ger=(geraeteText(a)||'').trim(),es=a?einsaetzeOf(a):[],ort='',sys=(art==='installation'),devN=(a&&a.geraete||[]).length;
  es.forEach(function(e){var f=e.f||{};
    if(f.ort_vorort)ort='vorort';else if((f.ort_werkstatt||f.ort_abholung)&&ort!=='vorort')ort='werkstatt';
    if(f.mrp_haus||f.mrp_multiroom||f.mrp_sprache||f.mrp_app)sys=true;});
  if(art==='werkstatt')ort='werkstatt';
  var hasGer=!!ger||devN>0;
  if(devN>1)sys=true;
  if(ort==='vorort'&&!hasGer)sys=true;
  return {art:art,geraet:ger,ort:ort,system:sys,hasGer:hasGer};
}
/* Liefert das Objekt („Ihr <Gerät>" / „Ihre Anlage" / „die Ware") und den Prüf-Satz – nur wenn zutreffend */
function leistPhrase(ctx,EN){
  ctx=ctx||{};var art=ctx.art,ger=ctx.geraet,hasGer=ctx.hasGer,ort=ctx.ort,sys=ctx.system,obj;
  if(art==='bestellung')obj=EN?'the goods':t_('die Ware');
  else if(sys)obj=EN?'your system':t_('Ihre Anlage');
  else if(hasGer&&ger)obj=EN?'your '+ger:(DOCLG==='de'?'Ihr Gerät «'+ger+'»':t_('Ihr ')+ger);
  else obj='';
  var where=ort==='vorort'?(EN?' on site':t_(' vor Ort')):(ort==='werkstatt'?(EN?' in our workshop':t_(' in unserer Werkstatt')):'');
  var pruef='';
  if(art!=='bestellung'&&art!=='installation'&&obj)pruef=EN?('We have carefully inspected '+obj+where+'.'):(t_('Wir haben ')+obj+where+t_(' sorgfältig geprüft.'));
  return {obj:obj,pruef:pruef};
}
var ART_SEL=[['reparatur','Serviceeinsatz vor Ort'],['werkstatt','Werkstattreparatur'],['installation','Installation'],['bestellung','Bestellung'],['anfrage','Anfrage / noch unklar']];
function auftragStatus(a){
  if(a.status==='abgeschlossen'){var re0=a.rechnung;return reBezahlt(re0)?'bezahlt':(reVersandt(re0)?'verrechnet':'abgeschlossen')}
  var es=einsaetzeOf(a);
  if(es.some(function(e){return e.status==='laufend'}))return 'laufend';
  if(es.some(function(e){return e.status==='geplant'}))return 'geplant';
  return es.length?'offen':(a.art==='anfrage'?'anfrage':'offen');   /* ab 1.29: «Anfrage» nur bei der Art «Noch unklar», nicht mehr durch eine Kundenanfrage */
}
var STATUS_LABEL={laufend:'Läuft',geplant:'Geplant',offen:'Offen',anfrage:'Anfrage',abgeschlossen:'Abgeschlossen',verrechnet:'Rechnung verschickt',bezahlt:'Bezahlt'};
var BESTELL_LABEL={ausstehend:'Bestellung ausstehend',bestellt:'Bestellt',geliefert:'Geliefert'};
function bestellStatus(b){if(!b)return 'ausstehend';return b.status||(b.geliefert?'geliefert':(b.bestellt?'bestellt':'ausstehend'))}
function terminTs(e){if(!e.termin||!e.termin.datum)return null;var t=e.termin.zeit||'23:59';return new Date(e.termin.datum+'T'+t+':00').getTime()}
function terminLabel(e){if(!e.termin||!e.termin.datum)return '';return fmtDate(e.termin.datum)+(e.termin.zeit?', '+e.termin.zeit:'')}
function nextTermin(a){var best=null;einsaetzeOf(a).forEach(function(e){if(e.status!=='erledigt'&&terminTs(e)&&(!best||terminTs(e)<terminTs(best)))best=e});return best}

/* Zeit */
function segs(e){return (e.zeit&&e.zeit.segs)||[]}
function laeuft(e){return segs(e).some(function(s){return !s.stop})}
function gemessenMs(e){return unionMs(segs(e))}
function arbeitMin(e){return Math.max(0,Math.round(gemessenMs(e)/60000)+((e.zeit&&e.zeit.korr)||0))}
/* Anzeigezeit: gemessen plus Nachtrag/Korrektur (gilt für Formular und Rechnung) */
function zeitMs(e){return Math.max(0,gemessenMs(e)+((e.zeit&&e.zeit.korr)||0)*60000)}
function fmtHM(min){if(min==null||isNaN(min))return '–';min=Math.max(0,Math.round(min));return Math.floor(min/60)+':'+pad2(min%60)}
function fmtClock(ms){var s=Math.floor(ms/1000);return Math.floor(s/3600)+':'+pad2(Math.floor(s/60)%60)+':'+pad2(s%60)}
function rundeH(min,schritt){if(!min)return 0;schritt=schritt||15;return Math.ceil(min/schritt)*schritt/60}
/* ---------- Arbeitszeit des Servicegangs ----------
   Die Uhr gehört zum Auftrag und zählt NICHT im 42-h-Konto (Zeiterfassung).
   Sie läuft, bis sie von Hand gestoppt wird. Sperren, Abmelden oder Neustart halten sie nicht an.
   Nach einer Stunde wird das Fenster rot, damit man sie nicht vergisst. */
function unionMs(list){
  var now=Date.now(),iv=(list||[]).map(function(s){return [s.start,s.stop||now]}).filter(function(x){return x[1]>x[0]}).sort(function(p,q){return p[0]-q[0]}),tot=0,cs=null,ce=null;
  iv.forEach(function(x){if(cs===null){cs=x[0];ce=x[1]}else if(x[0]<=ce){ce=Math.max(ce,x[1])}else{tot+=ce-cs;cs=x[0];ce=x[1]}});
  if(cs!==null)tot+=ce-cs;
  return tot;
}
function meId(){return (typeof Auth!=='undefined'&&Auth.user)?Auth.user.id:''}
function stopOpenSegs(list,uid,now){
  var changed=false,out=(list||[]).map(function(s){if(!s.stop&&(!uid||s.uid===uid)){changed=true;return {start:s.start,stop:now,uid:s.uid}}return s});
  return {segs:out,changed:changed};
}
function svcRot(e){return laeuft(e)&&gemessenMs(e)>=3600000}
/* Eine Person kann nur eine Servicegang-Uhr laufen lassen. Die andere wird NICHT automatisch gestoppt:
   der Start wird abgelehnt, bis man sie selbst stoppt. */
function startTimer(e){
  if(e&&e.type==='WR')return false;   /* Werkstatt: keine laufende Uhr, Arbeitszeit von Hand */
  var me=meId(),now=Date.now();
  if(e.status==='erledigt'){toast('Dieser Servicegang ist abgeschlossen. Keine Zeit mehr erfassen.');return false}
  if(laeuft(e))return true;
  if(me){
    var other=recs('einsatz').filter(function(x){return x.id!==e.id&&segs(x).some(function(s){return !s.stop&&s.uid===me})})[0];
    if(other){var oa=auftragOf(other);toast('Läuft noch bei '+egBez(other)+(oa&&oa.nr?' ('+oa.nr+')':'')+'. Bitte dort zuerst stoppen.');return false}
  }
  e.zeit=e.zeit||{};e.zeit.segs=segs(e).concat([{start:now,stop:null,uid:me}]);touch(e,{now:true});
  return true;
}
function stopTimer(e){var r=stopOpenSegs(segs(e),null,Date.now());if(r.changed){e.zeit=e.zeit||{};e.zeit.segs=r.segs;touch(e,{now:true})}}
/* Von Hand gestoppt; gibt die gemessenen Minuten zurück (für „Ausgeführte Arbeit eintragen“) */
function svcStopMin(e){stopTimer(e);return Math.round(gemessenMs(e)/60000)}
/* Abschluss nur, wenn die Uhr nicht mehr läuft: nie automatisch stoppen */
function kannAbschliessen(e){return !laeuft(e)}
/* Der Servicegang, den man gerade im Auftrag bedient: zuerst der eigene laufende, dann ein anderer laufender, sonst der jüngste offene */
function aktivesEinsatz(a){
  var es=einsaetzeOf(a)||[],me=meId();
  var mine=es.filter(function(e){return segs(e).some(function(s){return !s.stop&&s.uid===me})});
  if(mine.length)return mine[0];
  var any=es.filter(function(e){return laeuft(e)});
  if(any.length)return any[0];
  var open=es.filter(function(e){return e.status!=='erledigt'}).sort(function(x,y){return (y.lauf||0)-(x.lauf||0)});
  return open[0]||null;
}
function svcUhrBtnHTML(e){
  if(e&&e.type==='WR'&&!laeuft(e))return '';   /* Werkstatt: kein Start-Knopf */
  if(e.status==='erledigt')return '<span class="uhrbtn leer"><span class="uhr-txt"><small>'+egBez(e)+'</small><b>abgeschlossen</b></span></span>';
  var run=laeuft(e),rot=svcRot(e);
  return '<button type="button" class="uhrbtn'+(run?' run':' start-rot')+(rot?' is-rot':'')+'" data-rotbox data-act="svc-toggle" data-id="'+esc(e.id)+'" aria-pressed="'+run+'" title="'+(run?'Läuft – zum Stoppen antippen':'Zum Starten antippen')+'">'+I.clock+
    '<span class="uhr-txt"><small>'+egBez(e)+(run?' · läuft':'')+(rot?' · über 1 h – bitte stoppen':'')+'</small>'+
    (run?'<b data-tick="'+esc(e.id)+'">'+fmtClock(zeitMs(e))+'</b>':'<b>'+(segs(e).length?fmtClock(zeitMs(e)):'Start')+'</b>')+'</span></button>';
}
function auftragUhrHTML(a){
  if(!istService(a))return '';   /* ab 1.30: keine Arbeitszeit ohne Servicegang */
  var e=aktivesEinsatz(a);
  if(e)return svcUhrBtnHTML(e);
  return !hatSg()?'':'<button type="button" class="uhrbtn leer" data-act="svc-neu" data-aid="'+esc(a.id)+'" title="Servicegang anlegen">'+I.plus+'<span class="uhr-txt"><b>Servicegang</b></span></button>';
}
function laufBannerHTML(){
  var me=meId();
  var list=recs('einsatz').filter(function(e){return segs(e).some(function(s){return !s.stop&&s.uid===me})});
  return list.map(function(e){
    var a=auftragOf(e),rot=svcRot(e);
    return '<div class="lauf-banner'+(rot?' is-rot':'')+'" data-rotbox><div class="lb-t"><span><b>'+egBez(e)+' läuft'+(a&&a.nr?' · '+esc(a.nr):'')+'</b>'+(rot?'<small>über 1 Stunde – bitte stoppen, wenn fertig</small>':'')+'</span><span class="lb-z" data-tick="'+esc(e.id)+'">'+fmtClock(zeitMs(e))+'</span></div>'+
      '<div class="lb-a"><button class="btn" data-act="svc-toggle" data-id="'+esc(e.id)+'">Stoppen</button><button class="btn" data-act="open-e" data-id="'+esc(e.id)+'">Öffnen</button></div></div>';
  }).join('');
}
/* 42-h-Konto: Ist, Soll und Saldo des Monats plus der heutige Stempel, direkt nach der Anmeldung */
/* Stempel-Knöpfe für heute: gleiche Funktion wie im Reiter Zeit (Kommen, Pause, Weiter arbeiten, Feierabend). Auf Schul- und freien Tagen ohne Eintrag gibt es nichts zu stempeln. */
function konto42PunchHTML(iso,day){
  var st=zeState(day),hk=zeDayKind(iso,day,Auth.user.id);
  if(st==='code')return '';
  if(!zeHasEntry(day)&&(hk==='schule'||hk==='frei'))return '';
  var b=function(p,cls,ic,t){return '<button class="btn '+cls+' big" data-act="ze-punch" data-p="'+p+'" data-d="'+iso+'">'+ic+t+'</button>'};
  var h='<div class="k-punch">';
  if(st==='neu')h+=b('kommen','primary',I.play,'Kommen');
  else if(st==='arbeit')h+=b('pause','',I.pause,'Pause')+b('ende','primary',I.stop,'Feierabend');
  else if(st==='pause')h+=b('weiter','primary',I.play,'Weiter arbeiten')+b('ende','',I.stop,'Feierabend');
  else h+='<span class="pill ok">Feierabend erfasst</span>';
  return h+'</div>';
}
function konto42HTML(){
  if(!Auth.user||isAdmin())return '';
  var uid=Auth.user.id,ym=curMonat(),m=zeMonth(uid,ym),iso=todayISO(),r=zeRec(uid,iso.slice(0,7)),day=r?zeDay(r,iso):null,pa=zePausenMin(day);
  var heute=(day&&day.beginn)?('Beginn '+day.beginn+(day.ende?' · Ende '+day.ende:' · noch offen')+(pa?' · Pause '+hm(pa):'')):(zeFehlendHeute()?'Heute noch nicht gestempelt':'Heute kein Eintrag nötig');
  var lauf=!!(day&&day.beginn&&!day.ende&&!day.code),heuteH=lauf?('<span>'+esc('Beginn '+day.beginn)+'</span> · <span>Heute erfasst</span> <b id="k42Live" class="notr">'+hm(zeLiveMin(day))+'</b>'+(pa?' · <span>'+esc('Pause '+hm(pa))+'</span>':'')):esc(heute);
  var hin='';try{if(zeHeuteOffenHint(uid))hin='<span class="k-hin">Der heutige Tag zählt mit dem Feierabend.</span>'}catch(e){}
  var pk=konto42PunchHTML(iso,day);
  return '<button type="button" class="konto42"'+(pk?' style="margin-bottom:8px"':'')+' data-act="nav" data-t="zeit"><span class="k-t">Arbeitszeit · '+zeKontoH(uid)+'-h-Konto</span>'+
    '<span class="k-row"><span><small>Ist diesen Monat</small><b>'+hm(m.ist)+'</b></span><span><small>Soll bis heute</small><b>'+hm(m.sollBis)+'</b></span><span class="k-saldo"><small>Saldo bis heute</small><b>'+hmSign(m.saldoBis)+'</b></span></span>'+
    hin+'<span class="k-heute">'+heuteH+'</span></button>'+pk;
}
/* Ausgeführte Arbeiten pro Auftrag */
function arbSumMin(a){return (a.arbeiten||[]).reduce(function(s,x){return s+(+x.min||0)},0)}
/* „45“ = Minuten, „1:30“ = Stunden:Minuten, „1,5“ = Stunden */
function parseDauer(s){
  s=String(s==null?'':s).trim().replace(/\s+/g,'');
  var m=s.match(/^(\d{1,2}):(\d{2})$/);if(m)return (+m[1])*60+(+m[2]);
  m=s.match(/^(\d+)([.,](\d{1,2}))?$/);
  if(m)return m[2]?Math.round(parseFloat(m[1]+'.'+m[3])*60):+m[1];
  return NaN;
}
/* ---------- Arbeitszeit und Kosten (Berechnung) ----------
   Zwei Quellen; jede Minute zählt nur einmal:
   1) Servicegang-Uhr: die Minuten kommen aus der Uhr (inkl. Korrektur). Notizen zur Uhr zählen keine Minuten.
   2) Weitere Arbeiten von Hand: vorgängig oder nachträglich, mit Datum, Zeit von–bis oder Dauer.
   Beides fließt in Kostenvoranschlag und Rechnung. Bei Garantie oder Kulanz: 0 CHF. */
function isoDeMs(ms){var d=new Date(ms);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())}
function hhmmDeMs(ms){var d=new Date(ms);return pad2(d.getHours())+':'+pad2(d.getMinutes())}
function artLabel(art){return art==='nachtraeglich'?'Zusätzliche Arbeit':''}
function egArt(){return 'vorgaengig'}   /* 2.42.0: Servicegänge sind immer Hauptarbeitsaufgaben */
function egDatum(e){var s=segs(e);return s.length?isoDeMs(s[0].start):((e.termin&&e.termin.datum)||todayISO())}
function egZeitraum(e){var s=segs(e);if(!s.length)return '';var l=s[s.length-1];return hhmmDeMs(s[0].start)+'–'+(l.stop?hhmmDeMs(l.stop):'läuft')}
function dtDe(iso){return String(iso||'').split('-').reverse().join('.')}
/* Notizen zur Uhr und Altdaten aus v39 (Minuten entsprechen der Uhr) zählen keine Minuten */
function arbIstNotiz(x,a){
  if(!x)return true;
  if(x.uhr)return true;
  if(x.eg&&!x.art){var e=rec(x.eg);if(e){var mm=+x.min||0;if(Math.abs(mm-Math.round(gemessenMs(e)/60000))<=1||Math.abs(mm-arbeitMin(e))<=1)return true}}
  return false;
}
function arbEintraege(a){return (a.arbeiten||[]).filter(function(x){return !arbIstNotiz(x,a)})}
function arbSumme(a){
  var v=0,n=0;
  einsaetzeOf(a).forEach(function(e){var m=arbeitMin(e)||0;if(egArt(e)==='nachtraeglich')n+=m;else v+=m});
  arbEintraege(a).forEach(function(x){var m=+x.min||0;n+=m});
  return {v:v,n:n,t:v+n};
}
/* Arbeitszeilen für Rechnung und KV: Servicegang-Uhr und weitere Arbeiten, sortiert nach Art und Zeit */
/* Titel und Details einer Arbeitszeile: der Titel ist das, was im Feld eingegeben wurde */
/* Bezeichnung: Reparatur vor Ort = Servicegang N, Werkstattreparatur = Reparaturaufwand, Installation = Installation */
function egBez(e){if(!e)return '';if(e.type==='WR')return 'Reparaturaufwand';if(e.type==='IA')return 'Installation';return 'Servicegang '+(e.lauf||1)}
/* Servicegang-Nummer: fortlaufend pro Kunde über alle Aufträge (nur Reparatur vor Ort) */
function nextSgNr(kundeId){var m=0;recs('einsatz').forEach(function(e){if(e.type!=='SR'&&e.type!=='SF')return;var au=rec(e.auftragId);if(au&&au.kundeId===kundeId)m=Math.max(m,e.lauf||0)});return m+1}
/* Beträge immer abrunden (auf den Rappen) */
/* ===== 2.43: Dinar und Rial haben drei Nachkommastellen =====
   Kuwait, Bahrain, Oman, Jordanien, Tunesien und Libyen teilen ihre Währung in 1000 Teile (KWD 1.250). Bisher rechnete die ganze App
   mit Hundertsteln. Jetzt weiss nur diese Stelle, wie fein eine Währung ist, und alle anderen fragen hier:
   gT()        Teile je Einheit (100 oder 1000): die «Rappen» der Buchhaltung und aller Summen in ganzen Zahlen
   gR()        Teile beim Runden: 100, solange eine Rechnung von früher so gerechnet wird, wie sie auf dem Papier steht (G3ALT)
   gS()        Nachkommastellen in Anzeige, Feldern und Dateien (2 oder 3)
   e4(), e5()  «praktisch null» und «gleich gross»
   h2()        zwei Stellen für alles, was kein Geld ist (Mengen, Stunden, Prozente)
   In allen anderen Währungen bleibt jede Zahl genau wie bisher. */
var G3={BHD:1,JOD:1,KWD:1,LYD:1,OMR:1,TND:1},G3ALT=0,G3FIX=0,G3M=null,G3C={at:0,da:false},CURX=null;
/* Hat diese Firma heute oder hatte sie je eine solche Währung? */
function g3Da(){var n=Date.now();if(n-G3C.at<800)return G3C.da;var d=false;
  try{d=G3[(settingsVorMus()||{}).waehrung||lsGet('davidsapp.waehrung')]===1||musterListe().some(function(m){return !!(m&&m.s&&G3[m.s.waehrung]===1)})}catch(e){return false}
  G3C.at=n;G3C.da=d;return d}
function g3Ist(){if(CURX)return G3[CURX]===1;return g3Da()&&G3[wCode()]===1}
function gT(){return g3Ist()?1000:100}
function gR(){return !G3ALT&&g3Ist()?1000:100}
function gS(){return G3FIX!==2&&g3Ist()?3:2}
function e4(){return g3Ist()?0.0004:0.004}
function e5(){return g3Ist()?0.0005:0.005}
function gFest(n){return (+n||0).toFixed(gS())}
function h2(n){n=+n||0;var r=Math.round(parseFloat((Math.abs(n)*100).toPrecision(12)))/100;return n<0&&r>0?-r:r}
/* Welche Stellen gelten für diesen Auftrag? Ein Auftrag von früher, zu dem schon etwas draussen ist, rechnet weiter mit zwei Stellen:
   Sonst stünde in der App ein anderer Betrag als auf der Rechnung, die der Kunde hat. Massgebend ist das neuste Dokument mit Beträgen. */
function g3Auftrag(a){if(!a||typeof a!=='object'||a.kind!=='auftrag')return true;var j=regelDok(a);if(j)return j.snap.g3===1;
  if(a.g3===1)return true;if(a.g3===0)return false;var x=auftragDraussen(a)?0:1;try{a.g3=x}catch(e){}return x===1}
function g3Alt(re,p){if(!g3Ist())return 0;if(G3FIX)return G3FIX===2?1:0;var a=null,id;
  try{if(re&&typeof re==='object'){a=re.nr?reAuftragVon(re):null;if(!a&&Array.isArray(re.positionen))for(var i=0;i<re.positionen.length&&i<6;i++){id=POS_A.get(re.positionen[i]);if(id){a=rec(id);break}}}
    if(!a&&p&&typeof p==='object'){id=POS_A.get(p);if(id)a=rec(id)}
    if(!a)a=G3M;if(!a&&typeof S==='object'&&S&&S.view==='auftrag'&&S.id)a=rec(S.id)}catch(e){a=null}
  return a&&!a.deleted&&a.kind==='auftrag'&&!g3Auftrag(a)?1:0}
function g3Mit(a,fn,alt){if(!g3Da())return fn();var p=G3M,q=G3ALT;G3M=a;if(alt)G3ALT=g3Alt(null,null);try{return fn()}finally{G3M=p;G3ALT=q}}
function floor2(x){var g=gR();return Math.floor(x*g+1e-7)/g}

