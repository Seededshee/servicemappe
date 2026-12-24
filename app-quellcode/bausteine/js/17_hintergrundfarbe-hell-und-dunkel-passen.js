/* ---------- Hintergrundfarbe (je Gerät, für alle Benutzer). Hell und Dunkel passen sich automatisch an ---------- */
var BG_FAMILIES=[{k:'blue',n:'Blau',c:'#D9E7F5'},{k:'sand',n:'Sand',c:'#EAE1CE'},{k:'alu',n:'Aluminium',c:'#E2E6EA'},{k:'sage',n:'Salbei',c:'#DCE7DA'},{k:'rose',n:'Rosé',c:'#EDDBDC'},{k:'lav',n:'Lavendel',c:'#E1DCEC'},{k:'apricot',n:'Apricot',c:'#F3E1D2'},{k:'petrol',n:'Petrol',c:'#D5E7E8'}];
function bgNow(){var v=lsGet('servicemappe.bg');return BG_FAMILIES.some(function(f){return f.k===v})?v:'blue'}
function setBg(v){
  if(!BG_FAMILIES.some(function(f){return f.k===v}))return;
  lsSet('servicemappe.bg',v);
  var de=document.documentElement;
  if(v==='blue')de.removeAttribute('data-bg');else de.setAttribute('data-bg',v);
  var m=document.querySelector('meta[name="theme-color"]');
  if(m)m.setAttribute('content',getComputedStyle(de).getPropertyValue('--plate-a').trim()||'#EEF5FC');
}
function bgSwatchesHTML(){
  var cur=bgNow();
  return '<div class="bgsw-grid" role="group" aria-label="Hintergrundfarbe">'+BG_FAMILIES.map(function(f){
    return '<button type="button" class="bgsw" data-act="bgfam" data-v="'+f.k+'" aria-pressed="'+(cur===f.k)+'" title="'+f.n+'" style="--sw:'+f.c+'"><i aria-hidden="true"></i><span>'+f.n+'</span></button>';
  }).join('')+'</div>';
}
function bgBlockHTML(){
  return '<div class="bgblock"><span class="lab">Hintergrundfarbe</span>'+bgSwatchesHTML()+'<p class="hint" style="margin:8px 0 0">Gilt nur für dieses Gerät.'+qh('Gilt für dieses Gerät. Im Dunkelmodus wird automatisch die dunkle Variante der gewählten Farbe gezeigt.')+'</p></div>';
}
/* ---------- Farben pro Person: eigener Datensatz, wird synchronisiert; keine Admin-Unterschrift nötig ---------- */
function prefSave(){
  var uid=Auth.user&&Auth.user.id;if(!uid)return;
  var key='praef_'+uid,r=Store.cases.get(key)||{id:key,kind:'praef',userId:uid,createdAt:Date.now()};
  r.theme=themeNow();r.bg=bgNow();
  Store.cases.set(key,r);touch(r,{now:true});
}
function prefApply(){
  var uid=Auth.user&&Auth.user.id;if(!uid)return;
  var r=Store.cases.get('praef_'+uid)||{};
  setTheme(r.theme||'light');
  setBg(BG_FAMILIES.some(function(f){return f.k===r.bg})?r.bg:'blue');
}
function themeNow(){return lsGet('servicemappe.theme')||'light'}
function setTheme(v){lsSet('servicemappe.theme',v);var de=document.documentElement;if(v==='auto')de.removeAttribute('data-theme');else de.setAttribute('data-theme',v);
  var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',getComputedStyle(de).getPropertyValue('--plate-a').trim()||'#EEF5FC')}
function canShareFiles(){try{return !!(navigator.canShare&&navigator.canShare({files:[new File(['%PDF-1.4'],'t.pdf',{type:'application/pdf'})]}))}catch(e){return false}}
async function dbPayload(list){
  var now=new Date().toISOString(),o=await Sec.enc(Sec.expKey,JSON.stringify({app:'servicemappe',version:5,exportedAt:now,device:{name:Dev.label()},cases:list}));
  return JSON.stringify({app:'servicemappe',enc:1,version:5,exportedAt:now,count:list.length,iv:o.iv,ct:o.ct});
}
function allLive(){var a=[];Store.cases.forEach(function(r){if(!r.deleted)a.push(r)});Hold.recs().forEach(function(r){if(!r.deleted)a.push(r)});return a}
async function exportJson(){await bilFlush();var list=allLive();if(!list.length){toast('Keine Daten zum Exportieren');return}
  if(await saveFile(fnJoin('Backup',fnDev(),fnS())+'.json',await dbPayload(list),'application/json')){markExport();toast(list.length+' Datensätze verschlüsselt exportiert')}}
async function shareJson(){await bilFlush();var list=allLive(),name=fnJoin('Backup',fnDev(),fnS())+'.json',payload=await dbPayload(list),file=new File([payload],name,{type:'application/json'});
  try{await navigator.share({files:[file],title:'David’s APP Daten'})}catch(e){if(e&&e.name==='AbortError')return;await saveFile(name,payload,'application/json')}}
async function exportCsv(){
  var list=recs('auftrag');if(!list.length){toast('Keine Aufträge');return}
  var lines=[['Auftrags-Nr.','Art','Status','Anrede','Vorname','Nachname','Firma','Kunden-Nr.','Adresse','Handy','Festnetz','E-Mail','Servicegänge','Nächster Termin','Abgeschlossen','Rechnung CHF','Rechnung verschickt','Mahnstufe','Bezahlt am']];
  list.forEach(function(a){var k=kundeOf(a)||{},nt=nextTermin(a),re=a.rechnung;
    lines.push([a.nr,ART[auftragArt(a)],STATUS_LABEL[auftragStatus(a)],k.anrede,k.vorname,k.nachname,k.firma,k.kundenNr,kAddr(k),k.mobil,k.festnetz,k.email,einsaetzeOf(a).length,nt?terminLabel(nt):'',a.closedAt?fmtStamp(a.closedAt):'',re&&re.positionen?chf(totals(re).total):'',
      reVersandt(re)?reVersandt(re)+'×':'',re&&reStufe(re)?STUFE_LABEL[reStufe(re)]:'',reBezahlt(re)?fmtDate(re.bezahltAm||isoOf(re.bezahltAt)):''])});
  var csv='\ufeff'+lines.map(function(r){return r.map(function(v){v=String(v==null?'':v);if(/^[=@]|^[+\-][A-Za-z(@=]/.test(v))v="'"+v;return /[;"\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(';')}).join('\r\n');
  await saveFile(fnJoin('AUF',fnD())+'.csv',csv,'text/csv');
}

/* ---------- Rettungs-Sicherung: komplette DB (inkl. Admin-Konto & Einstellungen), NUR mit dem Wiederherstellungsschlüssel ver-/entschlüsselt (kein Passwort) ---------- */
async function buildRescueBackup(codeCanon){
  await bilFlush();await Local.flushAll();
  var cases=await DB.all('cases'),meta=await DB.all('meta'),salt=b64e(rnd(16)),k=await Sec.kek(codeCanon,salt,310000);
  var o=await Sec.enc(k,JSON.stringify({app:'servicemappe',rescue:1,version:1,exportedAt:new Date().toISOString(),device:{id:Dev.id(),name:Dev.name(),num:lsGet('servicemappe.devNum')||''},cases:cases,meta:meta}));
  return JSON.stringify({app:'servicemappe',rescue:1,version:1,salt:salt,iv:o.iv,ct:o.ct});
}
function rescueBackupDialog(){
  openDialog('<h2>Rettungsdatei erstellen</h2><p>Eine vollständige Sicherung, verschlüsselt <b>nur mit dem Wiederherstellungsschlüssel</b> – nicht mit dem Passwort. <b>Dabei werden die Admindaten inkludiert</b> (Admin-Konto, Zugangsdaten und Einstellungen). Damit lässt sich ein Gerät nach einem Reset vollständig wiederherstellen, als wäre nichts geschehen.</p>'+
    '<div class="fld"><label class="lab" for="rbCode">Wiederherstellungsschlüssel</label><input id="rbCode" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"></div>'+
    '<p class="err" id="rbErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" id="rbGo" data-act="rescue-backup-go">Rettungsdatei erstellen</button></div>',{center:true});
}
async function rescueBackupGo(){
  var code=($('#rbCode')||{}).value,err=$('#rbErr');
  if(!(await rescueOk(code))){if(err)err.textContent='Wiederherstellungsschlüssel stimmt nicht.';return}
  var cc=String(code).replace(/[^0-9]/g,'');
  try{var json=await buildRescueBackup(cc),_rn=fnJoin('Rettungsdatei',fnDev(),fnS())+'.json';closeDialog();if(await saveFile(_rn,json,'application/json'))toast('Datei '+_rn+' erstellt. Gut aufbewahren.')}
  catch(e){console.error(e);if(err)err.textContent='Die Sicherung ist fehlgeschlagen.'}
}
async function restoreRescueBackup(data,codeCanon){
  var k=await Sec.kek(codeCanon,data.salt,310000),payload;
  try{payload=JSON.parse(await Sec.dec(k,data))}catch(e){throw new Error('code')}
  if(!payload||payload.rescue!==1)throw new Error('format');
  await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}]);
  var ops=[];
  (payload.cases||[]).forEach(function(r){if(r&&r.id!=null)ops.push({store:'cases',put:r})});
  (payload.meta||[]).forEach(function(r){if(r&&r.k!=null)ops.push({store:'meta',put:r})});
  if(ops.length)await DB.write(ops);
  try{localStorage.removeItem('servicemappe.killed');localStorage.removeItem('servicemappe.killTimer')}catch(e){}
  return payload;
}
function rescueChoiceDialog(){
  openDialog('<h2>Rettungsdatei</h2><p>Mit diesem Schlüssel kannst du die Rettungsdatei (Rettungsdatei_….json) erstellen oder einpflegen.</p><div class="foot"><button class="btn" data-act="rescue-backup">Rettungsdatei erstellen</button><button class="btn primary" data-act="rescue-choice-ja">Rettungsdatei einpflegen</button></div>',{center:true,modal:true});
}
function rescueUploadDialog(){
  openDialog('<h2>Backup einpflegen</h2><p>Das Backup (Backup_….json) oder die ältere Rettungsdatei (Rettungsdatei_….json) wählen. Dieses Gerät wird danach vollständig wiederhergestellt; anschliessend normal anmelden.</p><input type="file" id="rrFile" accept="application/json,.json" style="margin:4px 0 8px"><p class="err" id="rrErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" id="rrGo" data-act="rescue-upload-go">Wiederherstellen</button></div>',{center:true});
}
async function rescueUploadGo(){
  var fi=$('#rrFile'),err=$('#rrErr'),f=fi&&fi.files&&fi.files[0];
  if(!f){if(err)err.textContent='Bitte die Datei Rettungsdatei_….json wählen.';return}
  if(!RESCUE_CC){if(err)err.textContent='Bitte den Wiederherstellungsschlüssel erneut eingeben.';return}
  try{
    var data=JSON.parse(await f.text());
    if(!data||data.app!=='servicemappe'||data.rescue!==1){if(err)err.textContent='Diese Datei ist keine Rettungsdatei_….json.';return}
    await restoreRescueBackup(data,RESCUE_CC);RESCUE_CC='';
    toast('Wiederhergestellt. Bitte anmelden.');setTimeout(function(){location.reload()},400);
  }catch(e){console.error(e);if(err)err.textContent=(e&&e.message==='code')?'Schlüssel passt nicht zu dieser Datei.':'Die Wiederherstellung ist fehlgeschlagen.'}
}
function rescueFreshDialog(){
  openDialog('<h2>Gerät leeren</h2><p>Alle Daten und das Konto auf diesem Gerät werden gelöscht. Danach ist das Gerät wie neu. Zurück kommen die Daten mit „Neuer Mitarbeiter einrichten“ (Einladung_….txt) und danach „Backup einpflegen“, oder mit der Datei Backup_….json.</p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary danger-fill" data-act="rescue-fresh-go">Gerät leeren</button></div>',{center:true,modal:true});
}
async function rescueFreshGo(){RESCUE_CC='';closeDialog();await wipeAll();}

function importFile(file){
  var rd=new FileReader();
  rd.onload=async function(){
    var data;try{data=JSON.parse(rd.result)}catch(e){toast('Die Datei ist kein gültiger Export');return}
    if(!data||data.app!=='servicemappe'){toast('Die Datei ist kein Export dieser Anwendung');return}
    var list=null;
    var pl0=null;
    if(data.enc){try{pl0=JSON.parse(await Sec.dec(Sec.expKey,data));list=pl0.cases}catch(e){
      var pw=await askPassword('Anderes Passwort','Diese Datei wurde mit einem anderen Passwort verschlüsselt. Passwort der Datei eingeben.');if(!pw)return;
      try{var sh=await Sec.shared(pw);pl0=JSON.parse(await Sec.dec(sh.expKey,data));list=pl0.cases}catch(e2){toast('Passwort falsch, nichts importiert');return}}}
    else{pl0=data;list=data.cases}
    if(!Array.isArray(list)){toast('Die Datei enthält keine Daten');return}
    var srcI=String((pl0&&pl0.device&&pl0.device.name)||'').slice(0,40);
    var n=0;MERGE_CTX={dev:'Datenbank-Import',bad:0};for(var ii=0;ii<list.length;ii++){try{if(await mergeIncoming(list[ii]))n++}catch(e3){}}var badI=MERGE_CTX.bad;MERGE_CTX={dev:'',bad:0};
    await usersToMeta();await bilSyncAfterMerge();var mig=migrateOld();closeDialog();render();audit('Datenbank importiert: '+n+' Datensätze'+(srcI?' (Backup von '+srcI+')':''));toast(n+' Datensätze übernommen'+(srcI?' (Backup von „'+srcI+'“)':'')+(mig?', '+mig+' alte Fälle umgewandelt':'')+(badI?'. '+badI+' ungültige zurückgewiesen':''));
  };
  rd.readAsText(file);
}

/* ---------- Kostenvoranschlag und Unterlagen Reparaturcenter ---------- */
/* KV per E-Mail: Text prüfen, dann mit PDF teilen (Anhang) oder Mail-App ohne Anhang öffnen */
var KVM=null;

/* ---------- English: Brief, Mahnung, Mails, Kostenvoranschlag ---------- */
function briefVorschlagEn(a,re,t,st){
  var k=kundeOf(a),es=einsaetzeOf(a),last=es[es.length-1],art=auftragArt(a),geraet=reGeraet(a),datum=last&&last.f&&last.f.datum?datumLang(last.f.datum,'en'):'';
  var qr=st.iban&&QRB.ibanValid(st.iban),p=[anredeZeile(k,DOCLG)+','];
  var dank='Thank you very much for your order and for the trust you place in us.';
  if(art==='installation')p.push(dank+' It was a pleasure to install and set up '+(geraet?geraet:'your new system')+' for you'+(datum?' on '+datum:'')+'. We hope you enjoy it.');
  else if(art==='reparatur'||art==='werkstatt'){var ok=last&&last.f&&last.f.ergebnis_behoben,ctxE=leistContext(a),lpE=leistPhrase(ctxE,true),objE=(lpE.obj||'your device'),whereE=ctxE.ort==='vorort'?' on site':(ctxE.ort==='werkstatt'?' in our workshop':'');objE=objE.charAt(0).toUpperCase()+objE.slice(1);
    p.push(dank+' '+objE+(ok?' is ready for use again, and we hope it will serve you well for a long time.':(datum?' was checked and looked after by us'+whereE+' on '+datum+'.':' was checked and looked after by us'+whereE+'.')))}
  else p.push(dank+' We are delighted to have delivered the right product to you and wish you great enjoyment with it.');
  p.push((art==='bestellung'?(reMitLeistung(re)?'For the goods delivered and the services provided':'For the goods delivered'):'For our services')+' we invoice you CHF '+chf(t.total)+'. You will find the details on the following page'+(qr?', and the payment part with QR code at the bottom of the page':'')+'.'+(t.offen?' We will invoice individual items separately once the prices are confirmed.':''));
  p.push(art==='bestellung'?'Do you have questions about your new product or would you like to add to it later? We are always happy to help.':'Do you have questions about your system, would you like a short introduction, or would you like to expand it later? We are always happy to help.');
  p.push('We look forward to seeing you again and to your next wishes.');
  p.push('Thank you for your payment by '+fmtDate(faelligISO(re,st))+'.');
  p.push('Once again, thank you for choosing us.');
  return p.join('\n\n');
}
function mahnVorschlagEn(a,re,t,st,stf,faellig){
  var k=kundeOf(a),p=[anredeZeile(k,DOCLG)+','],rd=fmtDate(re.datum),betrag=mahnBetragText(a,re,t,aLang(a)==='en'),qr=st.iban&&QRB.ibanValid(st.iban);
  if(stf===1){
    p.push('While reviewing our incoming payments we noticed that our invoice '+reNrMitKennung(re)+' dated '+rd+' for '+betrag+' is still open. Perhaps it got lost in the daily routine.');
    p.push('We kindly ask you to transfer the amount by '+fmtDate(faellig)+'. You will find the invoice with all items'+(qr?' and the QR payment part':'')+' on the following page.');
    p.push('If your payment has crossed with this letter, please consider it void. If you have any questions about the invoice, we are happy to help.');
  }else{
    var m1=re.mahnAt&&re.mahnAt[1]?' dated '+fmtDate(isoOf(re.mahnAt[1])):'';
    p.push('Despite our payment reminder'+m1+', invoice '+reNrMitKennung(re)+' dated '+rd+' for '+betrag+' has unfortunately not yet been settled.');
    p.push('We kindly ask you to transfer the outstanding amount by '+fmtDate(faellig)+' at the latest. The invoice with all items'+(qr?' and the QR payment part':'')+' is enclosed again.');
    p.push('Do you have questions about the invoice, or is payment by this date not possible? Then please contact us so that we can find a solution together.');
    p.push('If your payment has crossed with this letter, please consider it void.');
  }
  return p.join('\n\n');
}
function mahnRechtEn(stf,faellig){
  var s='Legal notice: With this reminder you are in default of payment (Art. 102 of the Swiss Code of Obligations, CO). From this point on we may charge default interest of 5% per year (Art. 104 CO).';
  if(stf>=2)s+=' If payment is not received by '+fmtDate(faellig)+', we will initiate debt collection proceedings without further notice. The costs of debt collection are borne by you (Art. 68 of the Swiss Debt Enforcement and Bankruptcy Act, DEBA).';
  return s;
}
function rechnungMailTextEn(a,stf){
  var k=kundeOf(a),re=ensureRechnung(a),st=settings(),t=totals(re),qr=st.iban&&QRB.ibanValid(st.iban),art=auftragArt(a),L=[anredeZeile(k,DOCLG)+',',''];
  if(!stf){
    L.push('Thank you very much for your '+(art==='bestellung'?'order':'order')+' and for the trust you place in us. Please find attached our '+reNrWort(a,re,true)+' for '+reWas(a)+' ('+(reNrListe(a,re).length>1?'total ':'')+'CHF '+chf(t.total)+')'+(qr?(reNrListe(a,re).length>1?'; the payment parts with QR code are included in the PDF':'; the payment part with QR code is included in the PDF'):'')+'.','');
    L.push('Thank you for your payment by '+fmtDate(faelligISO(re,st))+'.','','If you have any questions about the invoice, we are happy to help.','');
  }else{var md=mahnDaten(a,re,t,st,stf);
    if(stf===1)L.push('Unfortunately our invoice '+reNrMitKennung(re)+' dated '+fmtDate(re.datum)+' for '+mahnBetragText(a,re,t,true)+' is still open. Please find attached the 1st reminder with all items'+(qr?' and the QR payment part':'')+'.','',
      'We kindly ask you to transfer the amount by '+fmtDate(md.faellig)+'. If your payment has crossed with this email, please consider it void.','');
    else L.push('Despite our payment reminder, invoice '+reNrMitKennung(re)+' dated '+fmtDate(re.datum)+' for '+mahnBetragText(a,re,t,true)+' has unfortunately not yet been settled. Please find attached the 2nd reminder'+(qr?' with the QR payment part':'')+'.','',
      'We kindly ask you to transfer the outstanding amount by '+fmtDate(md.faellig)+' at the latest. If this is not possible, please contact us so that we can find a solution together.','');
  }
  L.push('Kind regards','');L.push.apply(L,mailSignatur());return L.join('\n');
}
function docAktuell(a,typ,stf){return (a.docs||[]).filter(function(d){return docAktiv(d)&&d.typ===typ&&(d.stufe||0)===(stf||0)&&!docIsStale(a,d)}).pop()||null}
function kvDocAktuell(a){return docAktuell(a,'kv',0)}
function rechnungMailText(a,stf){
  if(aLang(a)==='en')return rechnungMailTextEn(a,stf);
  var k=kundeOf(a),re=ensureRechnung(a),st=settings(),t=totals(re),qr=st.iban&&QRB.ibanValid(st.iban),art=auftragArt(a),L=[anredeZeile(k,DOCLG)+',',''];
  if(!stf){
    L.push((art==='bestellung'?t_('herzlichen Dank für Ihre Bestellung und das Vertrauen, das Sie uns entgegenbringen.'):t_('herzlichen Dank für Ihren Auftrag und das Vertrauen, das Sie uns entgegenbringen.'))+
      t_(' Im Anhang finden Sie unsere ')+reNrWort(a,re,false)+t_(' für ')+reWas(a)+t_(' über ')+(reNrListe(a,re).length>1?t_('insgesamt '):'')+t_('CHF ')+chf(t.total)+(qr?(reNrListe(a,re).length>1?t_(', die Zahlteile mit QR-Code finden Sie im PDF'):t_(', den Zahlteil mit QR-Code finden Sie im PDF')):'')+'.','');
    L.push(t_('Für Ihre Zahlung bis zum ')+fmtDate(faelligISO(re,st))+t_(' danken wir Ihnen.'),'',t_('Haben Sie Fragen zur Rechnung? Wir sind gerne für Sie da.'),'');
  }else{var md=mahnDaten(a,re,t,st,stf);
    if(stf===1)L.push(t_('unsere Rechnung ')+reNrMitKennung(re)+t_(' vom ')+fmtDate(re.datum)+t_(' über ')+mahnBetragText(a,re,t,false)+t_(' ist leider noch offen. Im Anhang finden Sie die 1. Mahnung mit allen Positionen')+(qr?t_(' und dem QR-Zahlteil'):'')+'.','',
      t_('Wir bitten Sie, den Betrag bis zum ')+fmtDate(md.faellig)+t_(' zu überweisen. Sollte sich Ihre Zahlung mit dieser E-Mail gekreuzt haben, betrachten Sie sie bitte als gegenstandslos.'),'');
    else L.push(t_('trotz unserer Zahlungserinnerung ist die Rechnung ')+reNrMitKennung(re)+t_(' vom ')+fmtDate(re.datum)+t_(' über ')+mahnBetragText(a,re,t,false)+t_(' leider noch nicht beglichen. Im Anhang finden Sie die 2. Mahnung')+(qr?t_(' mit dem QR-Zahlteil'):'')+'.','',
      t_('Wir bitten Sie, den offenen Betrag bis spätestens ')+fmtDate(md.faellig)+t_(' zu überweisen. Ist das nicht möglich, melden Sie sich bitte bei uns, damit wir gemeinsam eine Lösung finden.'),'');
  }
  L.push(t_('Freundliche Grüsse'),'');L.push.apply(L,mailSignatur());return L.join('\n');
}
var DOC_MAIL_X=window.DOC_MAIL_X||{};
function kvMailDialog(a){return docMailDialog(a,isEU(a)?'eu':'kv')}
async function docMailDialog(a,kind,opt){var fu=!!(opt&&opt.followup);
  if(!pSend()){lehrlingStop('Dokumente senden');return}
  var k=kundeOf(a),share=canShareFiles(),re=kind==='rechnung'?ensureRechnung(a):null,stf=re?reStufe(re):0,g=geraeteText(a);
  var typ=kind==='rechnung'?'rechnung':kind,name=DOC_MAIL_X[kind]?DOC_MAIL_X[kind].name:kind==='vz'?'Zahlungseinladung':kind==='gez'?'Bestätigung «Gezahlt»':fu?'Nachfassen (Kostenvoranschlag)':kind==='kv'?'Kostenvoranschlag':(kind==='eu'?'Erste Übersicht':(stf?STUFE_LABEL[stf]:'Rechnung'));
  var ENm=aLang(a)==='en',subj=DOC_MAIL_X[kind]?DOC_MAIL_X[kind].subj(a):(kind==='vz'||kind==='gez')?vzMailSubject(a,kind):fu?(ENm?'Quotation follow-up':t_('Rückfrage zum Kostenvoranschlag'))+(a.nr?' '+docNummer('kv',a.nr,kvKennung(a)):'')+(firmaName()?' · '+firmaName():''):kind==='eu'?(ENm?'Initial cost overview':t_('Erste Übersicht'))+(a.nr?' '+docNummer('eu',a.nr,kvKennung(a)):'')+(g?' · '+g:'')+(firmaName()?' · '+firmaName():''):(kind==='kv'?(kvEntfaellt(a)?(ENm?'Confirmation':t_('Bestätigung')):(ENm?'Quotation':t_('Kostenvoranschlag')))+(a.nr?' '+docNummer('kv',a.nr,kvKennung(a)):'')+(g?' · '+g:'')+(firmaName()?' · '+firmaName():''):(stf?stufeLabel(stf,aLang(a))+' '+docNummer('mahnung',re.nr,reKennung(re))+' · ':'')+(ENm?'Invoice ':t_('Rechnung '))+reNrMitKennung(re)+' · '+reWas(a)+(firmaName()?' · '+firmaName():''));
  var mlRec=(kvHost()&&kind!=='rechnung'&&kind!=='vz'&&kind!=='gez')?kvHost():a;KVM={a:a.id,kind:kind,stufe:stf,file:null,doc:null,ready:null,fu:fu};
  openDialog('<h2>'+esc(name)+' per E-Mail</h2><p>Text prüfen und bei Bedarf anpassen. '+(share?'„Mit PDF senden“ öffnet die Auswahl der Apps; in der Mail-App ist das PDF angehängt und der Text eingefügt. Die Adresse des Kunden wird kopiert, im Feld „An“ einfach einfügen.':'„Mit Outlook senden“ speichert eine E-Mail mit dem PDF im Anhang (Datei .eml): öffnen, Outlook zeigt sie zum Senden. „Mail-App öffnen“ speichert nur das PDF; dort in der Mail anhängen.')+' Die E-Mail wird im Auftrag und unter „Dokumente“ vermerkt.</p>'+
    '<div class="grp" style="margin:0 0 10px"><span class="lab">Sprache von E-Mail und PDF</span><div class="seg">'+'<button type="button" data-act="mail-lang" data-kind="'+kind+'" data-v="auto" aria-pressed="'+(!/^(de|en|fr|it|ru|fi|hr|tr|es|nl|ha|yo|ig|ar|hi|pl|tl|zh|fa|sv|nb|is|cs|sk|sl|mk|ja|th|af|zu|st|xh)$/.test(mlRec.lang||''))+'">Auto (Kunde: <span class="notr">'+LANGNAME[kLang(kundeOf(mlRec))]+'</span>)</button>'+dlShown(mlRec.lang).map(function(o){return '<button type="button" data-act="mail-lang" data-kind="'+kind+'" data-v="'+o[0]+'" aria-pressed="'+(mlRec.lang===o[0])+'"><span class="notr">'+o[1]+'</span></button>'}).join('')+dlMore(mlRec.lang,'data-act="mail-lang" data-kind="'+kind+'"')+'</div></div>'+
    '<div class="grid"><label class="fld"><span class="lab">An</span><input id="kvmTo" type="email" inputmode="email" autocapitalize="off" value="'+esc(k&&k.email||'')+'" placeholder="E-Mail des Kunden"></label>'+
    '<label class="fld"><span class="lab">Betreff</span><input id="kvmSubj" value="'+esc(subj)+'"></label></div>'+
    '<label class="fld" style="margin-top:12px"><span class="lab">Text der E-Mail</span><textarea id="kvmBody" class="mailbox edit" rows="16">'+esc((DOC_MAIL_X[kind]?DOC_MAIL_X[kind].text(a):(kind==='vz'||kind==='gez')?vzMailText(a,kind):fu?kvFollowMailText(a):(kind==='kv'||kind==='eu'?kvMailText(a):rechnungMailText(a,stf))))+'</textarea></label>'+
    '<p class="hint" id="kvmState" style="margin-top:8px">PDF wird vorbereitet …</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn" data-act="kvm-mailto">'+I.mail+(share?'Mail-App ohne Anhang':'Mail-App öffnen')+'</button>'+(share?'<button class="btn primary" data-act="kvm-share" id="kvmShare" disabled>'+I.share+'Mit PDF senden</button>':'<button class="btn primary" data-act="kvm-outlook" id="kvmShare" disabled>'+I.mail+'Mit Outlook senden</button>')+'</div>');
  KVM.ready=(async function(){var d=docAktuell(a,typ,stf)||await docCreate(a,typ,null,false,{silent:true,stufe:stf});if(!d)throw new Error('pdf');
    var b=await docBytes(d);KVM.doc=d;KVM.file=new File([b],docFilename(a,d),{type:'application/pdf'});
    var s=$('#kvmState');if(s)s.textContent=(canShareFiles()?'Angehängt wird: ':'PDF bereit, wird beim Öffnen der Mail-App in Downloads gespeichert: ')+KVM.file.name+'. Es ist auch im Auftrag unter Administrativ/Docs abgelegt.';var sb=$('#kvmShare');if(sb)sb.disabled=false})();
  KVM.ready.catch(function(){var s=$('#kvmState');if(s){s.textContent='Das PDF konnte nicht erstellt werden.';s.style.color='var(--warn)'}});
}
function mailLog(via){
  var a=rec(KVM&&KVM.a);if(!a)return null;
  KVM.lastTo=$('#kvmTo').value.trim();var m={id:newId(),at:Date.now(),kind:KVM.kind,stufe:KVM.stufe||0,to:$('#kvmTo').value.trim(),subject:$('#kvmSubj').value,body:$('#kvmBody').value,docId:KVM.doc?KVM.doc.id:null,docTitle:KVM.doc?KVM.doc.title:'',via:via,fu:!!KVM.fu};
  a.mails=(a.mails||[]).concat([m]);if(KVM.kind==='kv'||KVM.kind==='eu'){a.kv=a.kv||{};if(KVM.fu)a.kv.nachgefasstAt=m.at;else{a.kv.gesendetAt=m.at;if(KVM.kind==='kv'&&a.kv.gebuehr==null)a.kv.gebuehr=kvGebStd(a)}}touch(a,{meta:true,now:true});return a;
}
function nachMail(a){
  var kind=KVM&&KVM.kind,stf=KVM&&KVM.stufe,to=(KVM&&KVM.lastTo)||'';closeDialog();
  if(a&&kind==='rechnung'&&!reBezahlt(a.rechnung)){
    openDialog('<h2>Wurde die Mail abgeschickt?</h2><p>Die E-Mail an '+esc(to||'den Kunden')+' ist im Auftrag unter Administrativ/Docs vermerkt. Soll die '+esc(stf?STUFE_LABEL[stf]:'Rechnung')+' jetzt als verschickt gelten? Dann läuft die Zahlungsfrist. Mit „Noch nicht“ lässt sich der Versand später unter Rechnung vermerken.</p><div class="foot"><button class="btn" data-act="dlg-close">Noch nicht</button><button class="btn primary" id="nmOk">Ja, als verschickt vermerken</button></div>',{center:true});
    $('#nmOk').addEventListener('click',function(){closeDialog();reMarkSent(a,{via:'E-Mail',to:to});stay()})}
  else{toast('E-Mail im Auftrag unter Administrativ/Docs vermerkt');stay()}
}
async function kvmShare(){
  if(!KVM||!KVM.file){toast('Das PDF wird noch vorbereitet');return}
  if(!kvmFormOk())return;
  var to=$('#kvmTo').value.trim(),subj=$('#kvmSubj').value,body=$('#kvmBody').value,file=KVM.file;
  if(to){try{navigator.clipboard.writeText(to).then(function(){toast('Adresse '+to+' kopiert. In der Mail-App bei „An“ einfügen.')}).catch(function(){})}catch(e){}}
  var p=navigator.share({files:[file],title:subj,text:body});
  try{await p;nachMail(mailLog('share'))}catch(e){if(e&&e.name!=='AbortError')toast('Teilen nicht möglich. Bitte „Mail-App ohne Anhang“ verwenden.')}
}
function kvmFormOk(){
  var to=$('#kvmTo'),body=$('#kvmBody');
  if(to&&!to.value.trim()){toast('Bitte die E-Mail-Adresse des Kunden eintragen.');to.focus();return false}
  if(to&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.value.trim())){toast('Die E-Mail-Adresse sieht nicht gültig aus.');to.focus();return false}
  if(body&&!body.value.trim()){toast('Bitte den Text der E-Mail ausfüllen.');body.focus();return false}
  return true;
}
async function kvmMailto(){
  if(!kvmFormOk())return;
  var to=$('#kvmTo').value.trim(),subj=$('#kvmSubj').value,body=$('#kvmBody').value,a=rec(KVM&&KVM.a);
  if(!canShareFiles()&&a){try{await KVM.ready}catch(e){}if(KVM.doc){await docDownload(a,KVM.doc)}}
  var href='mailto:'+encodeURIComponent(to).replace(/%40/g,'@')+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body.replace(/\r?\n/g,'\r\n'));
  var la=mailLog('mailto');
  setTimeout(function(){location.href=href;setTimeout(function(){nachMail(la)},400)},canShareFiles()?0:700);
}
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.dataset&&t.dataset.kvk){var a=A();if(!a)return;a.kv=a.kv||{};a.kv[t.dataset.kvk]=t.value;touch(a);if(t.dataset.kvk==='versandPreis')updKvTotals()}});
function anlagenHTML(a){var an=a.anlagen||[];
  return '<div class="card"><h2>Unterlagen und Auftragsblätter <span class="cnt">'+an.length+'</span> '+qh('Begleitschein, Fehlerbericht oder Antwort des Reparaturcenters, auch bestehende Auftragsblätter und Belege aus dem bisherigen System. Pro Datei max. 8 MB. Die Dateien bleiben im Auftrag gespeichert und werden abgeglichen.')+'</h2>'+
  an.map(function(x,i){return '<div class="erow"><span class="n">'+(i+1)+'</span><span class="t"><b>'+esc(x.name)+'</b><span>'+esc(fmtStamp(x.at))+'</span></span><button class="btn" data-act="anlage-open" data-i="'+i+'">Ansehen</button><button class="chip" data-act="anlage-del" data-i="'+i+'" aria-label="Entfernen">×</button></div>'}).join('')+
  '<div class="actions">'+(isPC()?'':'<button class="btn primary" data-act="anlage-add" data-cam="1">'+I.camera+'Dokument fotografieren</button>')+'<button class="btn'+(isPC()?' primary':'')+'" data-act="anlage-add">'+(isPC()?I.upload:'')+'Foto oder PDF wählen</button></div></div>'}
function anlageAdd(a,cam){
  var inp=document.createElement('input');inp.type='file';inp.accept=cam?'image/*':'image/*,application/pdf';if(cam&&!isPC())inp.setAttribute('capture','environment');inp.multiple=!cam;inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',async function(){
    var files=Array.from(inp.files||[]);inp.remove();if(!files.length)return;a.anlagen=a.anlagen||[];var ok=0;
    for(var i=0;i<files.length;i++){var f=files[i];try{
      if(f.size>8e6){toast('Datei zu gross (max. 8 MB): '+(f.name||''));continue}
      var data=await new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result)};r.onerror=rej;r.readAsDataURL(f)}),type=f.type||'image/jpeg';
      if(type==='application/pdf'){if(f.size>4e6){toast('PDF zu gross (max. 4 MB)');continue}}
      else{var im=await new Promise(function(res,rej){var m=new Image();m.onload=function(){res(m)};m.onerror=rej;m.src=data}),sc=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');
        c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);data=c.toDataURL('image/jpeg',0.72);type='image/jpeg'}
      a.anlagen.push({id:newId(),name:(a.nr?fileSafe(a.nr):'Auftrag')+'_Unterlage_'+(a.anlagen.length+1),type:type,at:Date.now(),data:data});ok++;
    }catch(e){toast('Datei konnte nicht gelesen werden')}}
    if(ok){touch(a,{now:true});render();toast(ok+(ok===1?' Unterlage gespeichert':' Unterlagen gespeichert'))}
  });
  if(cam)Cam.gate(function(){inp.click()},function(){inp.remove()});else inp.click();
}

/* ---------- Fotos: aus der Bibliothek wählen, neu benannt speichern ---------- */
function fotoBase(a){
  if(a.fotoBase)return a.fotoBase;
  if(a.nr&&String(a.nr).trim())return fileSafe(a.nr);
  var tag='ohneNr-'+todayISO(),n=1;
  recs('auftrag').forEach(function(x){if(x.fotoBase&&x.fotoBase.indexOf(tag+'-')===0)n++});
  return tag+'-'+n;
}
function fotoPick(a){
  var inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.multiple=true;inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',async function(){
    var files=Array.from(inp.files||[]);inp.remove();if(!files.length)return;
    a.fotoBase=fotoBase(a);a.fotos=a.fotos||[];
    for(var i=0;i<files.length;i++){
      var f=files[i],ext=(String(f.name).match(/\.([a-z0-9]{2,5})$/i)||[0,(f.type.split('/')[1]||'jpg')])[1].toLowerCase().replace('jpeg','jpg');
      var name=fnJoin(a.fotoBase,'FO'+pad2(a.fotos.length+1),fnD())+'.'+ext;
      var buf=await f.arrayBuffer();
      if(await saveFile(name,new Uint8Array(buf),f.type||'image/jpeg')){a.fotos.push({name:name,at:Date.now(),orig:f.name})}
      await new Promise(function(r){setTimeout(r,700)});
    }
    touch(a,{meta:true});render();toast(files.length+(files.length===1?' Foto':' Fotos')+' neu benannt gespeichert');
  });
  inp.click();
}

/* ---------- MWST ----------
   Geräte und Material: pro Position wählbar, ob der Preis exkl. oder inkl. MWST erfasst ist. Ausgewiesen werden sie netto,
   die MWST darauf wird darunter zusammengezählt.
   Leistungen (Arbeitsaufwand, Anfahrt, Versand, Pauschalen, KV-Gebühr): Der erfasste Preis ist der Endpreis inkl. MWST.
   Er steht so in der Spalte CHF, mit dem Vermerk „(inkl. MWST)“ in kursiver Schrift. Die darin enthaltene MWST wird im
   Hintergrund herausgerechnet und am Schluss mit der MWST der Geräte als „Im Total enthaltene MWST“ ausgewiesen.
   Positionen ohne Angabe (ältere Daten) behalten die frühere Rechnungsweise, damit sich bestehende Rechnungen nicht ändern. */
var MW_OPTS=[['exkl','Gerät/Material exkl. MWST'],['inkl','Gerät/Material inkl. MWST'],['leist','Leistung (inkl. MWST)']];
var MW_SHORT={exkl:'exkl. MWST',inkl:'inkl. MWST',leist:'Leistung inkl. MWST'};
var LEIST_NOTE='Leistungen wie Arbeitsaufwand, Anfahrt, Versand und Pauschalen verstehen sich inkl. MWST.';
var LEIST_NOTE_EN='Services such as labour, travel, shipping and flat rates are stated including VAT.';
var MWST_ERKL='So wird gerechnet: Geräte und Material erscheinen netto; ob ihr Preis inkl. oder exkl. MWST erfasst ist, wählst du pro Position. Leistungen wie Arbeitsaufwand, Anfahrt, Versand und Pauschalen sind Endpreise inkl. MWST und stehen so in der Aufstellung. Am Schluss weist das Dokument die gesamte enthaltene MWST aus.';
function mwLeg(){return settings().preiseInkl?'inkl':'exkl'}
function mwOf(p){return p&&MW_SHORT[p.mw]?p.mw:mwLeg()}
function mwRate(){var r=+settings().mwst;return isFinite(r)?r:0}
function r2(n){n=+n||0;var r=Math.round(parseFloat((Math.abs(n)*100).toPrecision(12)))/100;return n<0&&r>0?-r:r}
function rateTxt(r,en){return String(r).replace('.',en?'.':',')}
/* Beträge immer abgerundet: Stückpreis netto auf den Rappen, Betrag = Menge × Stückpreis, MWST = Rest bei Preisen inkl. MWST */
function posCalc(p,rate){
  var r=(rate==null?mwRate():rate)/100,pr=r2(num(p.preis)),mg=num(p.menge),m=mwOf(p);
  if(m==='exkl'){var unit=floor2(pr),amt=p.unbekannt?0:floor2(mg*unit);return {m:m,amt:amt,net:amt,vat:amt*r,unit:unit}}
  if(m==='leist'){var g=p.unbekannt?0:floor2(mg*pr),n=floor2(g/(1+r));return {m:m,amt:g,net:n,vat:g-n,unit:pr}}
  var un=floor2(pr/(1+r)),vu=Math.round((pr-un)*100)/100;
  var net=p.unbekannt?0:floor2(mg*un),vat=p.unbekannt?0:Math.round(mg*vu*100)/100;
  return {m:m,amt:net+vat,net:net,vat:vat,unit:un};
}
function isKvRow(p){return !!p&&(String(p.key||'').indexOf('kv:fee')===0||String(p.key||'').indexOf('kv:anrech')===0)}
function sortCalc(pos){return pos.filter(isKvRow).concat(pos.filter(function(p){return !isKvRow(p)}))}
/* Total auf 5 Rappen abgerundet, nur wenn nötig; die Differenz ist die „Rundung“ */
function runde5ab(x){var c=Math.round(x*100);return Math.floor(c/5)*5/100}
function totals(re,rateOv){
  var rate=rateOv!=null?rateOv:mwRate(),pos=(re&&re.positionen)||[],rab=(re&&parseFloat(re.rabatt))||0,f=1-rab/100,r=rate/100;
  var netP=0,grossL=0,sum=0,offen=0,hasP=false,hasL=false,rabArb=0,rabPct=0,grossI=0,netI=0;
  pos.forEach(function(p){if(p.unbekannt){if(String(p.text||'').trim())offen++;return}var c=posCalc(p,rate);
    if(c.m==='leist'){var dr=(+p.rab>0)?floor2(c.amt*(+p.rab)/100):0;if(dr>0){rabArb+=dr;rabPct=+p.rab}grossL+=c.amt-dr;hasL=true;sum+=c.amt-dr}
    else{netP+=c.net;hasP=true;sum+=c.net;if(c.m!=='exkl'){grossI+=floor2((+p.menge||0)*(+p.preis||0));netI+=c.net}}});
  /* MWST = Prozentsatz vom Nettopreis, abgerundet; bei Leistungen inkl. MWST der Anteil im Bruttobetrag */
  /* Materialaufschlag (Schlussrechnung): nur auf Material (exkl. MWST, vor Rabatt, ohne Arbeit/Pauschale/Versand), 1–10 % in Stufen; MWST darauf */
  var aufPct=(re&&re.aufschlagAn)?Math.min(10,Math.max(0,Math.round(+re.aufschlagPct||0))):0,matBasis=r2(netP),aufschlag=aufPct>0?floor2(matBasis*aufPct/100):0;
  var exklE=floor2((netP-netI)*f),gI=floor2(grossI*f),netIf=r2(gI/(1+r)),exkl=r2(exklE+netIf),mwst=r2(floor2((exklE+aufschlag)*r)+r2(gI-netIf)),leist=floor2(grossL*f),raw=r2(exkl+aufschlag+mwst+leist),totalR=runde5ab(raw),mwstL=r2(leist-leist/(1+r)),mwstTotal=r2(mwst+mwstL);
  return {netto:r2(sum),rabatt:r2(sum*(1-f)),exkl:exkl,mwst:mwst,leist:leist,mwstLeist:mwstL,mwstTotal:mwstTotal,nettoTotal:r2(raw-mwstTotal),total:totalR,totalRaw:raw,rundung:r2(totalR-raw),offen:offen,hasP:hasP,hasL:hasL,rate:rate,rabArb:r2(rabArb),rabPct:rabPct,matBasis:matBasis,aufschlag:aufschlag,aufschlagPct:aufPct,matTot:r2(exkl+aufschlag)};
}
/* Summenblock in der App (KV, Erste Übersicht, Rechnung, Bestellung) */
function totHTML(t,o){o=o||{};var h=o.pre||'';
  if(t.rabatt>0.004)h+='<span>Zwischensumme</span><b>'+chf(t.netto)+'</b><span>Rabatt</span><b>– '+chf(t.rabatt)+'</b>';
  if(t.hasP||!t.hasL){h+='<span>Nettopreis Geräte und Material</span><b>'+chf(t.exkl)+'</b>';if(t.aufschlag>0.004)h+='<span>Materialaufschlag '+String(t.aufschlagPct).replace('.',',')+' %</span><b>'+chf(t.aufschlag)+'</b><span>Geräte und Material inkl. Aufschlag</span><b>'+chf(t.matTot)+'</b>';h+='<span>MWST '+rateTxt(t.rate)+' % auf Geräte und Material</span><b>'+chf(t.mwst)+'</b>'}
  if(t.rabArb>0.004)h+='<span>Rabatt auf Arbeit '+String(t.rabPct).replace('.',',')+' %</span><b>– '+chf(t.rabArb)+'</b>';
  if(t.hasL)h+='<span>Leistungen <i>(inkl. MWST)</i></span><b>'+chf(t.leist)+'</b>';
  if(Math.abs(t.rundung||0)>0.001)h+='<span>Rundung</span><b>'+(t.rundung<0?'– ':'')+chf(Math.abs(t.rundung))+'</b>';
  h+='<span class="big">'+esc(o.label||'Total')+'</span><b class="big">CHF '+chf(t.total)+'</b>';
  h+='<span class="tnote">Im Total enthaltene MWST '+rateTxt(t.rate)+' %</span><b class="tnote">CHF '+chf(t.mwstTotal)+'</b>';
  if(t.offen)h+='<span style="color:var(--warn)">Positionen mit offenem Preis (nicht im Total)</span><b style="color:var(--warn)">'+t.offen+'</b>';
  return h+(o.post||'')}
function mwSelHTML(attrs,p,dis){var v=mwOf(p);return '<select class="mwsel" '+attrs+' aria-label="MWST"'+(dis?' disabled':'')+'>'+MW_OPTS.map(function(o){return '<option value="'+o[0]+'"'+(v===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'}
/* Betrag einer Zeile in der App: so, wie er im Dokument steht (Geräte netto, Leistungen inkl. MWST) */
function rowAmt(p){if(p.unbekannt)return null;var c=posCalc(p);return c.m==='leist'?c.amt:c.net}
function rowAmtHTML(p){var v=rowAmt(p);return v==null?'<span style="color:var(--warn)">folgt</span>':chf(v)+(mwOf(p)==='inkl'?'<small class="mwhint">netto</small>':'')}

