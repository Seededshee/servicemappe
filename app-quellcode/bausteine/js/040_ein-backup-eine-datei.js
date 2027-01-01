/* ===== ab 1.55: Ein Backup, eine Datei =====
   «Backup erstellen» speichert Backup_….json mit zwei Teilen:
   - bak: alle Daten, mit dem Teamschlüssel verschlüsselt (wie bisher Datensicherung_…): zum Einlesen auf einem Gerät des Teams.
   - notfall: die ganze Datenbank mit Konten (wie bisher Rettungsdatei_…), verschlüsselt für den Inhaber (ECDH P-256 + AES-GCM,
     Schlüssel des Inhaberprotokolls). Zum Öffnen braucht es den Wiederherstellungsschlüssel. Der verpackte private Schlüssel
     liegt in der Datei, darum genügt auf einem leeren Gerät diese eine Datei.
   Einrichten einmal mit dem Wiederherstellungsschlüssel (startet auch das Inhaberprotokoll). Danach entsteht der Notfall-Teil
   ohne Schlüssel, auch beim automatischen Extra-Backup. Ältere Sicherungen (Rettungsdatei_ + Datensicherung_) gehen weiter. */
var NFB={gefragt:false,dann:null};
function nfBereit(){var r=inhKeyRec();return !!(r&&r.pub&&r.ct&&r.salt&&r.iv)}
async function nfTeil(){var r=inhKeyRec();if(!nfBereit())return null;
  await bilFlush();await Local.flushAll();
  var cases=await DB.all('cases'),meta=await DB.all('meta');
  var pub=await crypto.subtle.importKey('spki',b64d(r.pub),{name:'ECDH',namedCurve:'P-256'},false,[]);
  var eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
  var k=await crypto.subtle.deriveKey({name:'ECDH',public:pub},eph.privateKey,{name:'AES-GCM',length:256},false,['encrypt']),iv=rnd(12);
  var pl=JSON.stringify({app:'servicemappe',rescue:1,version:1,exportedAt:new Date().toISOString(),device:{id:Dev.id(),name:Dev.name(),num:lsGet('servicemappe.devNum')||''},cases:cases,meta:meta});
  var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,TE.encode(pl));
  return {v:1,fp:r.fp,key:{salt:r.salt,iv:r.iv,ct:r.ct},e:b64e(await crypto.subtle.exportKey('raw',eph.publicKey)),iv:b64e(iv),ct:b64e(ct)}}
async function kombiPayload(list){var bak=JSON.parse(await dbPayload(list)),nf=null;
  try{nf=await nfTeil()}catch(e){console.warn('Notfall-Teil nicht erstellt',e);nf=null}
  var o={app:'servicemappe',backup:1,version:1,exportedAt:new Date().toISOString(),device:{name:Dev.label()},count:list.length,bak:bak};
  if(nf)o.notfall=nf;return JSON.stringify(o)}
async function nfOeffnen(nf,code){var cc=String(code||'').replace(/[^0-9]/g,''),pk;
  try{pk=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(nf.key.iv)},await inhKek(cc,b64d(nf.key.salt)),b64d(nf.key.ct))}catch(e){throw new Error('code')}
  var priv=await crypto.subtle.importKey('pkcs8',pk,{name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);
  var ep=await crypto.subtle.importKey('raw',b64d(nf.e),{name:'ECDH',namedCurve:'P-256'},false,[]);
  var dk=await crypto.subtle.deriveKey({name:'ECDH',public:ep},priv,{name:'AES-GCM',length:256},false,['decrypt']);
  var p=JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(nf.iv)},dk,b64d(nf.ct))));
  if(!p||p.rescue!==1)throw new Error('format');return p}
/* wie restoreRescueBackup, aber mit dem schon entschlüsselten Inhalt */
async function nfRestore(payload){
  var ops=[{store:'cases',clear:true},{store:'meta',clear:true}];
  (payload.cases||[]).forEach(function(r){if(r&&r.id!=null)ops.push({store:'cases',put:r})});
  (payload.meta||[]).forEach(function(r){if(r&&r.k!=null)ops.push({store:'meta',put:r})});
  if(ops.length)await DB.write(ops);
  try{localStorage.removeItem('servicemappe.killed');localStorage.removeItem('servicemappe.killTimer')}catch(e){}
  return payload}
function kombiLesen(d){return !!(d&&d.app==='servicemappe'&&d.backup===1)}
/* Backup erstellen: eine Datei */
function nfEinrichtenDialog(dann){NFB.dann=dann||null;
  openDialog('<h2>Backup einrichten</h2><p>Damit ein Backup allein zum Wiederherstellen genügt, einmal den <b>Wiederherstellungsschlüssel des Inhabers</b> (16 Ziffern) eingeben. Danach geht jedes Backup mit einem Tipp, auch das automatische Extra-Backup.'+
    qh('Der Schlüssel selbst wird nicht gespeichert. Die App legt damit den Notfall-Teil an, den nur dieser Schlüssel wieder öffnet. Dabei startet auch das Inhaberprotokoll.')+'</p>'+
    '<div class="fld"><label class="lab" for="bkCode">Wiederherstellungsschlüssel (16 Ziffern)</label><input id="bkCode" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></div><p class="err" id="bkErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn" data-act="bk-ohne">Ohne Notfall-Teil</button><button class="btn primary" data-act="bk-einrichten" id="bkGo">Einrichten</button></div>',{center:true})}
document.addEventListener('click',async function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="bk-einrichten"],[data-act="bk-ohne"]');if(!b||b.disabled||!Auth.unlocked)return;
  ev.preventDefault();ev.stopPropagation();var dann=NFB.dann;
  if(b.dataset.act==='bk-ohne'){NFB.gefragt=true;NFB.dann=null;closeDialog();if(dann)dann();return}
  var code=($('#bkCode')||{}).value||'',err=$('#bkErr');
  if(Throttle.wait('_master')){throttleCountdown('#bkErr','#bkGo','_master');return}
  b.disabled=true;
  try{if(!(await rescueOk(code))){Throttle.fail('_master');if(err)err.textContent='Der Wiederherstellungsschlüssel stimmt nicht.';return}
    Throttle.ok('_master');if(!nfBereit())await inhEinrichten(code);
    try{audit('Backup eingerichtet: ein Backup genügt ab jetzt zum Wiederherstellen')}catch(e){}
    NFB.dann=null;closeDialog();toast('Eingerichtet.');try{render()}catch(e){}if(dann)dann()}
  catch(e){console.warn(e);if(err)err.textContent='Das Einrichten hat nicht geklappt. Bitte nochmals versuchen.'}
  finally{if(b.isConnected)b.disabled=false}},true);
exportJson=async function(){await bilFlush();var list=allLive();if(!list.length){toast('Keine Daten zum Exportieren');return}
  if(!nfBereit()&&isAdmin()&&!NFB.gefragt){nfEinrichtenDialog(function(){exportJson()});return}
  var name=fnJoin('Backup',fnDev(),fnS())+'.json',voll=nfBereit(),payload=await kombiPayload(list);
  if(await saveFile(name,payload,'application/json')){markExport();toast(voll?'Backup gespeichert. Diese eine Datei genügt zum Wiederherstellen.':'Backup gespeichert, ohne Notfall-Teil.')}};
shareJson=async function(){await bilFlush();var list=allLive(),name=fnJoin('Backup',fnDev(),fnS())+'.json',payload=await kombiPayload(list),file=new File([payload],name,{type:'application/json'});
  try{await navigator.share({files:[file],title:'David’s APP Backup'})}catch(e){if(e&&e.name==='AbortError')return;await saveFile(name,payload,'application/json')}};
/* Backup einpflegen auf einem Gerät des Teams: aus der Backup-Datei den Teil mit dem Teamschlüssel nehmen */
var importFileV154=importFile;
importFile=function(file){if(!file||typeof file.text!=='function')return importFileV154.apply(this,arguments);
  file.text().then(function(t){var d=null;try{d=JSON.parse(t)}catch(e){}
    if(kombiLesen(d)){if(!d.bak){toast('Dieses Backup enthält keine Daten.');return}
      importFileV154(new File([JSON.stringify(d.bak)],file.name,{type:'application/json'}));return}
    importFileV154(file)}).catch(function(){importFileV154(file)})};
/* Startseite: Backup einpflegen mit einer Datei */
lockUpdateHTML=function(hasAcc){
  var ok=function(x,z){return x?'<span class="updok">✓ Gewählt: '+esc(x.name)+(z||'')+'</span>':''};
  return '<div class="lockl" style="margin:0 0 8px"><button class="linkbtn" data-act="add-back">← Zurück</button></div><h1>Aus Backup wiederherstellen</h1>'+
    '<div class="note gold" style="margin:0 0 14px"><b>Das neueste Backup nehmen.</b> Was danach dazukam, kommt mit dem ersten Abgleich.</div>'+
    '<div class="updplan"><b>Das brauchst du</b><ol><li>die Datei Backup_….json</li><li>den Wiederherstellungsschlüssel (16 Ziffern)</li></ol>Aufwand: etwa 1 Minute. Danach mit dem Admin-Passwort anmelden, das beim Erstellen des Backups galt, oder eine neue Person mit «Neuer Mitarbeiter» aufnehmen.</div>'+
    (hasAcc?'<div class="note warn" style="margin:0 0 14px"><b>Auf diesem Gerät sind bereits Daten.</b> Sie werden durch das Backup ersetzt.</div>':'')+
    '<div class="updbox"><div class="updhd"><span class="updnr">1</span><b>Backup-Datei</b></div>'+
      '<span class="fhint">Holt alles zurück: Admin-Konto, Einstellungen, Kunden, Aufträge und Dokumente.</span>'+
      '<div class="fld"><div class="lab">Datei wählen</div><input id="updBk" type="file" accept="application/json,.json"><span class="fhint" id="updBkInfo">'+ok(UPD.rc,UPD.rc&&UPD.rc.kombi?' (enthält alles)':'')+'</span></div></div>'+
    '<div class="updbox"><div class="updhd"><span class="updnr">2</span><b>Wiederherstellungsschlüssel</b></div>'+
      '<div class="fld"><label class="lab" for="updRc">Wiederherstellungsschlüssel bitte eingeben</label><input id="updRc" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"></div>'+
      '<label class="updother"><input type="checkbox" id="updSelf"><span>'+uiSatz('Dieses Gerät hat das Backup *selbst erstellt* (gleiches Gerät, neu eingerichtet).')+'<span class="fhint">Sonst leer lassen: Das Gerät behält seine eigene Kennung.'+qh('Ein anderes Gerät, z. B. für eine neue Person, braucht seine eigene Gerätekennung. Nur wenn genau dieses Gerät das Backup erstellt hat, übernimmt es die bisherige Kennung und Nummer (z. B. Hauptgerät).')+'</span></span></label></div>'+
    '<details class="updalt" id="updAlt"'+(UPD.rc&&!UPD.rc.kombi?' open':'')+'><summary>Ältere Sicherung aus zwei Dateien</summary>'+
      '<p class="fhint">Bis Version 1.54 bestand eine Sicherung aus Rettungsdatei_….json und Datensicherung_….json. Dann oben die Rettungsdatei wählen und hier die Datensicherung, falls vorhanden.</p>'+
      '<div class="fld"><div class="lab">Datensicherung wählen (freiwillig)</div><input id="updEx" type="file" accept="application/json,.json"><span class="fhint" id="updExInfo">'+ok(UPD.ex)+'</span></div></details>'+
    '<p class="err" id="updErr" role="alert"></p>'+
    '<button class="btn primary wide" data-act="upd-go" id="lockBtn">Wiederherstellen</button>'};
updPick=async function(kind,inp){
  var f=inp.files&&inp.files[0],info=$(kind==='rc'?'#updBkInfo':'#updExInfo'),err=$('#updErr');
  if(err)err.textContent='';UPD[kind]=null;if(info)info.innerHTML='';if(!f)return;
  var d=null;try{d=JSON.parse(await f.text())}catch(e){d=null}
  var app=!!(d&&d.app==='servicemappe'),isK=kombiLesen(d),isR=app&&d.rescue===1,isB=app&&!d.rescue&&!d.backup&&!!(d.enc||Array.isArray(d.cases));
  var nein=function(t){if(err)err.textContent=t;inp.value=''};
  if(kind==='rc'){
    if(isK&&d.notfall){UPD.rc={data:d.notfall,name:f.name,kombi:true};if(info)info.innerHTML='<span class="updok">✓ Gewählt: '+esc(f.name)+' (enthält alles)</span>';var al=$('#updAlt');if(al)al.open=false;return}
    if(isK){nein('Dieses Backup hat keinen Notfall-Teil. Es lässt sich nur auf einem Gerät des Teams einlesen (Admin › Daten & Archiv › «Backup einpflegen»).');return}
    if(isR){UPD.rc={data:d,name:f.name};if(info)info.innerHTML='<span class="updok">✓ Gewählt: '+esc(f.name)+' (ältere Rettungsdatei)</span>';var al2=$('#updAlt');if(al2)al2.open=true;return}
    nein(isB?'Das ist eine ältere Datensicherung. Oben gehört das Backup oder die Rettungsdatei hin; die Datensicherung unten bei «Ältere Sicherung».':'Diese Datei ist kein Backup dieser App.');return}
  if(isK){UPD.ex={data:d.bak,name:f.name}}else if(isB){UPD.ex={data:d,name:f.name}}
  else{nein(isR?'Die Rettungsdatei gehört oben ins erste Feld.':'Diese Datei ist keine Datensicherung dieser App.');return}
  if(info)info.innerHTML='<span class="updok">✓ Gewählt: '+esc(f.name)+'</span>'};
updGo=async function(){
  var err=$('#updErr'),btn=$('#lockBtn'),rcI=$('#updRc');
  function fail(t){if(err)err.textContent=t;if(btn)btn.disabled=false}
  var cc=String((rcI&&rcI.value)||'').replace(/[^0-9]/g,''),anderes=!(($('#updSelf')||{}).checked);
  if(!UPD.rc){fail('Bitte zuerst die Datei Backup_….json wählen.');return}
  if(cc.length<16){fail('Bitte den Wiederherstellungsschlüssel eingeben (16 Ziffern).');return}
  if(btn)btn.disabled=true;
  var kombi=!!UPD.rc.kombi,payload=null;
  if(!kombi&&!(await rescueOk(cc))){fail('Wiederherstellungsschlüssel stimmt nicht.');return}
  /* Prüfen ohne Änderung: passt der Schlüssel zu dieser Datei? Erst dann wird etwas ersetzt */
  try{if(kombi)payload=await nfOeffnen(UPD.rc.data,cc);
    else{var kk=await Sec.kek(cc,UPD.rc.data.salt,310000),p0=JSON.parse(await Sec.dec(kk,UPD.rc.data));if(!p0||p0.rescue!==1)throw new Error('format')}}
  catch(e){fail('Der Wiederherstellungsschlüssel passt nicht zu diesem Backup. Ein älteres Backup braucht den Schlüssel, der beim Erstellen galt.');return}
  if(payload&&!(await updDarf(payload))){if(btn)btn.disabled=false;return}
  try{['servicemappe.lz','servicemappe.lzSeen','servicemappe.lzWarn'].forEach(function(x){localStorage.removeItem(x)})}catch(e){}
  try{var res=kombi?await nfRestore(payload):await restoreRescueBackup(UPD.rc.data,cc);
    var eigene=lsGet('servicemappe.devId'),fremd=!!(LOCK.fromLogin&&eigene&&res&&res.device&&res.device.id&&res.device.id!==eigene);
    if(res&&res.device&&!anderes&&!fremd)adoptDevice(res.device)}
  catch(e){console.error(e);fail('Die Wiederherstellung ist fehlgeschlagen.');return}
  UPD.pending={exp:(!kombi&&UPD.ex)?UPD.ex.data:null};UPD.rc=null;UPD.ex=null;
  LOCK.page=null;
  LOCK.notice='Backup eingespielt. Jetzt mit dem Admin-Passwort anmelden, das beim Erstellen des Backups galt. Eine neue Person nimmt sich unten mit «Mehr» › «Neuer Mitarbeiter» auf.';
  renderLock()};
/* Gesperrtes Gerät: Rettung mit Backup oder Rettungsdatei */
rescueUploadGo=async function(){
  var fi=$('#rrFile'),err=$('#rrErr'),f=fi&&fi.files&&fi.files[0];
  if(!f){if(err)err.textContent='Bitte die Datei Backup_….json wählen.';return}
  if(!RESCUE_CC){if(err)err.textContent='Bitte den Wiederherstellungsschlüssel erneut eingeben.';return}
  try{var data=JSON.parse(await f.text());
    if(kombiLesen(data)&&data.notfall){await nfRestore(await nfOeffnen(data.notfall,RESCUE_CC))}
    else if(data&&data.app==='servicemappe'&&data.rescue===1){await restoreRescueBackup(data,RESCUE_CC)}
    else{if(err)err.textContent=kombiLesen(data)?'Dieses Backup hat keinen Notfall-Teil.':'Diese Datei ist kein Backup dieser App.';return}
    RESCUE_CC='';toast('Wiederhergestellt. Bitte anmelden.');setTimeout(function(){location.reload()},400)}
  catch(e){console.error(e);if(err)err.textContent=(e&&e.message==='code')?'Schlüssel passt nicht zu dieser Datei.':'Die Wiederherstellung ist fehlgeschlagen.'}};
/* Generalschlüssel hinterlegen (1.53) fragt den Wiederherstellungsschlüssel ohnehin: dabei das Backup gleich mit einrichten */
var ghGoV154=ghGo;
ghGo=async function(){var wk=($('#ghWk')||{}).value||'';var r=await ghGoV154.apply(this,arguments);
  try{if(!nfBereit()&&!$('#ghWk')&&gHat()&&(await rescueOk(wk)))await inhEinrichten(wk)}catch(e){console.warn(e)}return r};
/* Dateiliste am Handy (1.54): Backup-Dateien zuerst */
CW_ARTEN.rettung={t:'Backup wählen',re:/^(Backup|Rettungsdatei|RET)[-_ ].*\.json$/i};
CW_ARTEN.sicherung={t:'Backup wählen',re:/^(Backup|Datensicherung|BAK|EXB)[-_ ].*\.json$/i};
/* ===== ab 1.56: Nur noch ein Backup-Format =====
   Eingespielt wird nur noch Backup_….json (ab 1.55). Ältere Rettungsdateien und Datensicherungen (Rettungsdatei_…, Datensicherung_…,
   RET_…, BAK_…) nimmt die App nicht mehr an, weder auf der Startseite noch beim Einlesen auf einem Gerät des Teams.
   Das Notfall-Menü des Inhabers (gesperrtes Gerät) erstellt statt einer Rettungsdatei ein Backup_….json mit Notfall-Teil;
   ohne Anmeldung bekommt es einen eigenen Schlüssel, den nur der Wiederherstellungsschlüssel öffnet. */
var ALT_NEIN='Das ist eine Sicherung aus einer älteren Version (vor 1.55). Sie wird nicht mehr eingespielt. Bitte ein Backup_….json verwenden.';
function altSicherung(d){return !!(d&&d.app==='servicemappe'&&!d.backup&&(d.rescue===1||d.enc||Array.isArray(d.cases)))}
/* Notfall-Teil für einen bestimmten Schlüssel (r wie inhlogkey: pub, salt, iv, ct) */
async function nfTeilFuer(r){
  await bilFlush();await Local.flushAll();
  var cases=await bkZeilen(await DB.all('cases')),meta=await DB.all('meta');
  var pub=await crypto.subtle.importKey('spki',b64d(r.pub),{name:'ECDH',namedCurve:'P-256'},false,[]);
  var eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
  var k=await crypto.subtle.deriveKey({name:'ECDH',public:pub},eph.privateKey,{name:'AES-GCM',length:256},false,['encrypt']),iv=rnd(12);
  var pl=JSON.stringify({app:'servicemappe',rescue:1,version:1,exportedAt:new Date().toISOString(),device:{id:Dev.id(),name:Dev.name(),num:lsGet('servicemappe.devNum')||''},cases:cases,meta:meta});
  var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,TE.encode(pl));
  return {v:1,fp:r.fp||'',key:{salt:r.salt,iv:r.iv,ct:r.ct},e:b64e(await crypto.subtle.exportKey('raw',eph.publicKey)),iv:b64e(iv),ct:b64e(ct)}}
/* ohne eingerichteten Inhaber-Schlüssel: eigener Schlüssel, verpackt mit dem Wiederherstellungsschlüssel */
async function nfTeilMitCode(code){var cc=String(code||'').replace(/[^0-9]/g,'');
  var kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
  var salt=rnd(16),iv=rnd(12),pk=await crypto.subtle.exportKey('pkcs8',kp.privateKey);
  var wct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},await inhKek(cc,salt),pk);
  return nfTeilFuer({pub:b64e(await crypto.subtle.exportKey('spki',kp.publicKey)),fp:'',salt:b64e(salt),iv:b64e(iv),ct:b64e(wct)})}
nfTeil=async function(){return nfBereit()?nfTeilFuer(inhKeyRec()):null};
kombiPayload=async function(list,code){var bak=JSON.parse(await dbPayload(list)),nf=null;
  try{nf=nfBereit()?await nfTeilFuer(inhKeyRec()):(code&&(await rescueOk(code))?await nfTeilMitCode(code):null)}catch(e){console.warn('Notfall-Teil nicht erstellt',e);nf=null}
  var o={app:'servicemappe',backup:1,version:1,exportedAt:new Date().toISOString(),device:{name:Dev.label()},count:list.length,bak:bak};
  if(nf)o.notfall=nf;return JSON.stringify(o)};
/* Startseite: nur Backup_….json */
lockUpdateHTML=function(hasAcc){
  var ok=function(x){return x?'<span class="updok">✓ Gewählt: '+esc(x.name)+' (enthält alles)</span>':''};
  return '<div class="lockl" style="margin:0 0 8px"><button class="linkbtn" data-act="add-back">← Zurück</button></div><h1>Aus Backup wiederherstellen</h1>'+
    '<div class="note gold" style="margin:0 0 14px"><b>Das neueste Backup nehmen.</b> Was danach dazukam, kommt mit dem ersten Abgleich.</div>'+
    '<div class="updplan"><b>Das brauchst du</b><ol><li>die Datei Backup_….json</li><li>den Wiederherstellungsschlüssel (16 Ziffern)</li></ol>Aufwand: etwa 1 Minute. Danach mit dem Admin-Passwort anmelden, das beim Erstellen des Backups galt, oder eine neue Person mit «Neuer Mitarbeiter» aufnehmen.</div>'+
    (hasAcc?'<div class="note warn" style="margin:0 0 14px"><b>Auf diesem Gerät sind bereits Daten.</b> Sie werden durch das Backup ersetzt.</div>':'')+
    '<div class="updbox"><div class="updhd"><span class="updnr">1</span><b>Backup-Datei</b></div>'+
      '<span class="fhint">Holt alles zurück: Admin-Konto, Einstellungen, Kunden, Aufträge und Dokumente.</span>'+
      '<div class="fld"><div class="lab">Datei wählen</div><input id="updBk" type="file" accept="application/json,.json"><span class="fhint" id="updBkInfo">'+ok(UPD.rc)+'</span></div></div>'+
    '<div class="updbox"><div class="updhd"><span class="updnr">2</span><b>Wiederherstellungsschlüssel</b></div>'+
      '<div class="fld"><label class="lab" for="updRc">Wiederherstellungsschlüssel bitte eingeben</label><input id="updRc" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"></div>'+
      '<label class="updother"><input type="checkbox" id="updSelf"><span>'+uiSatz('Dieses Gerät hat das Backup *selbst erstellt* (gleiches Gerät, neu eingerichtet).')+'<span class="fhint">Sonst leer lassen: Das Gerät behält seine eigene Kennung.'+qh('Ein anderes Gerät, z. B. für eine neue Person, braucht seine eigene Gerätekennung. Nur wenn genau dieses Gerät das Backup erstellt hat, übernimmt es die bisherige Kennung und Nummer (z. B. Hauptgerät).')+'</span></span></label></div>'+
    '<p class="err" id="updErr" role="alert"></p>'+
    '<button class="btn primary wide" data-act="upd-go" id="lockBtn">Wiederherstellen</button>'};
updPick=async function(kind,inp){
  var f=inp.files&&inp.files[0],info=$('#updBkInfo'),err=$('#updErr');
  if(err)err.textContent='';UPD.rc=null;UPD.ex=null;if(info)info.innerHTML='';if(!f)return;
  var d=null;try{d=JSON.parse(await f.text())}catch(e){d=null}
  var nein=function(t){if(err)err.textContent=t;inp.value=''};
  if(kombiLesen(d)&&d.notfall){UPD.rc={data:d.notfall,name:f.name,kombi:true};if(info)info.innerHTML='<span class="updok">✓ Gewählt: '+esc(f.name)+' (enthält alles)</span>';return}
  if(kombiLesen(d)){nein('Dieses Backup hat keinen Notfall-Teil. Es lässt sich nur auf einem Gerät des Teams einlesen (Admin › Daten & Archiv › «Backup einpflegen»).');return}
  nein(altSicherung(d)?ALT_NEIN:'Diese Datei ist kein Backup dieser App.')};
var updGoV155=updGo;
updGo=async function(){if(UPD.rc&&!UPD.rc.kombi){UPD.rc=null;var e=$('#updErr');if(e)e.textContent=ALT_NEIN;return}UPD.ex=null;return updGoV155.apply(this,arguments)};
/* Gerät des Teams: nur Backup_….json */
var importFileV155=importFile;
importFile=function(file){if(!file||typeof file.text!=='function')return importFileV155.apply(this,arguments);
  file.text().then(function(t){var d=null;try{d=JSON.parse(t)}catch(e){}
    if(kombiLesen(d)&&!d.bak){toast('Dieses Notfall-Backup lässt sich nur auf der Startseite mit dem Wiederherstellungsschlüssel einspielen.');return}
    if(altSicherung(d)){openDialog('<h2>Ältere Sicherung</h2><p>'+esc(ALT_NEIN)+'</p><div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{center:true});return}
    importFileV155(file)}).catch(function(){importFileV155(file)})};
/* Gesperrtes Gerät: Notfall-Menü des Inhabers */
rescueChoiceDialog=function(){
  openDialog('<h2>Notfall-Backup</h2><p>Mit diesem Schlüssel kannst du ein Backup (Backup_….json) erstellen oder einpflegen.</p><div class="foot"><button class="btn" data-act="rescue-backup">Backup erstellen</button><button class="btn primary" data-act="rescue-choice-ja">Backup einpflegen</button></div>',{center:true,modal:true})};
rescueUploadDialog=function(){
  openDialog('<h2>Backup einpflegen</h2><p>Die Datei Backup_….json wählen. Dieses Gerät wird danach vollständig wiederhergestellt; anschliessend normal anmelden.</p><input type="file" id="rrFile" accept="application/json,.json" style="margin:4px 0 8px"><p class="err" id="rrErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" id="rrGo" data-act="rescue-upload-go">Wiederherstellen</button></div>',{center:true})};
rescueUploadGo=async function(){
  var fi=$('#rrFile'),err=$('#rrErr'),f=fi&&fi.files&&fi.files[0];
  if(!f){if(err)err.textContent='Bitte die Datei Backup_….json wählen.';return}
  if(!RESCUE_CC){if(err)err.textContent='Bitte den Wiederherstellungsschlüssel erneut eingeben.';return}
  try{var data=JSON.parse(await bkText(f));BK.datei=BK.ab.has(f)?{f:f,soll:data.dateien}:null;
    if(!(kombiLesen(data)&&data.notfall)){if(err)err.textContent=kombiLesen(data)?'Dieses Backup hat keinen Notfall-Teil.':altSicherung(data)?ALT_NEIN:'Diese Datei ist kein Backup dieser App.';return}
    await nfRestore(await nfOeffnen(data.notfall,RESCUE_CC));
    RESCUE_CC='';toast('Wiederhergestellt. Bitte anmelden.');setTimeout(function(){location.reload()},400)}
  catch(e){console.error(e);if(err)err.textContent=(e&&e.message==='code')?'Schlüssel passt nicht zu dieser Datei.':'Die Wiederherstellung ist fehlgeschlagen.'}};
rescueBackupDialog=function(){
  openDialog('<h2>Backup erstellen</h2><p>Eine vollständige Sicherung in einer Datei (Backup_….json), verschlüsselt <b>nur mit dem Wiederherstellungsschlüssel</b>. Admin-Konto, Zugangsdaten und Einstellungen sind dabei. Damit lässt sich ein Gerät auf der Startseite vollständig wiederherstellen.</p>'+
    '<div class="fld"><label class="lab" for="rbCode">Wiederherstellungsschlüssel</label><input id="rbCode" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"></div>'+
    '<p class="err" id="rbErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" id="rbGo" data-act="rescue-backup-go">Backup erstellen</button></div>',{center:true})};
rescueBackupGo=async function(){
  var code=($('#rbCode')||{}).value,err=$('#rbErr');
  if(!(await rescueOk(code))){if(err)err.textContent='Wiederherstellungsschlüssel stimmt nicht.';return}
  try{var nf=await nfTeilMitCode(code),name=fnJoin('Backup',fnDev(),fnS())+'.json';
    var json=await bkNotfall(nf);
    closeDialog();if(await saveFile(name,json,'application/json'))toast('Datei '+name+' erstellt. Gut aufbewahren.')}
  catch(e){console.error(e);if(err)err.textContent='Die Sicherung ist fehlgeschlagen.'}};
/* Dateiliste am Handy: nur Backup-Dateien */
CW_ARTEN.rettung={t:'Backup wählen',re:/^Backup[-_ ].*\.json$/i};
CW_ARTEN.sicherung={t:'Backup wählen',re:/^Backup[-_ ].*\.json$/i};
/* ===== ab 1.58: «Neues Team gründen» ohne Eintippen =====
   Das Feld «NEUES TEAM eintippen» sah aus wie ein Feld für den Teamnamen und war so nicht praktikabel; es ist weg.
   Ablauf jetzt: «Notfall: ganz neues Team gründen» aufklappen › Knopf «Neues Team gründen» › Admin des neuen Teams einrichten.
   Der letzte Knopf «Neues Team gründen» ist die Bestätigung (auf einem Gerät mit Daten rot, darüber «Die Daten auf diesem Gerät werden gelöscht»).
   «Zurück» (auch die Zurück-Taste von Android) führt von dort zur Auswahl zurück, Notfall aufgeklappt, nicht zum Generalschlüssel. */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="mk-zurueck"]');if(!b||!MK||!MK.neuesTeam)return;
  ev.preventDefault();ev.stopPropagation();MK.neuesTeam=false;mkSchritt2();
  var d=document.querySelector('#scrim details.mknot');if(d){d.open=true;var k=d.querySelector('[data-act="mk-neu-team"]');if(k)try{k.focus()}catch(e){}}},true);
/* ===== ab 1.59: Admin › Codes: Generalschlüssel und Wiederherstellungsschlüssel selbst erneuern =====
   Bisher standen nur die Prüfwerte der beiden Inhaber-Codes fest in der App. Jetzt erzeugt der Admin unter Admin › Codes
   neue Codes, die nur er kennt. Dazu braucht es beide bisherigen Codes.
   - Neue Prüfwerte (PBKDF2, eigenes Salz) im Datensatz «codes», vom Admin unterschrieben, per Abgleich auf allen Geräten.
     Für die Anmeldeseite liegt eine Kopie im Gerätespeicher (meta «codes»). Danach gelten dort die Codes ab Werk nicht mehr.
     Abgelehnt werden: fehlende oder falsche Unterschrift, ältere Codes (kleinere Nummer) über neueren, Löschen ohne Unterschrift.
   - Gleich mit umgestellt: Notfall-Zugang (Hinterlegung gv:2), Inhaber-Schlüssel (Backup-Notfallteil, Inhaberprotokoll),
     Notfall-Zugang der Bilanz.
   - Backups: neue öffnen mit dem neuen Wiederherstellungsschlüssel, ältere weiter mit dem alten. Beim Einspielen prüft die
     Datei selbst den Schlüssel (nicht der Prüfwert), so geht es auch auf einem leeren Gerät und mit älteren Backups.
   - Ein leeres Gerät kennt die neuen Codes erst nach Einladung oder Backup. */
KINDS.codes=1;
var CODES_ITER=210000,CD=null;
CODE_FELDER.cdGs={z:false,m:20};CODE_FELDER.cdWk={z:true,m:16};CODE_FELDER.cdGs2={z:false,m:20};CODE_FELDER.cdWk2={z:true,m:16};CODE_FELDER.rrCode2={z:true,m:16};
function gsNorm(k){return String(k||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
function wkNorm(c){return String(c||'').replace(/[^0-9]/g,'')}
function cdGrp(x){return (String(x||'').match(/.{1,4}/g)||[]).join('-')}
function canonCodes(r){r=r||{};var g=r.gk||{},w=r.wk||{},l=r.lc||{},s=r.sl||{},d=r.sd||{};
  return JSON.stringify(['codes',r.id||'',g.salt||'',+g.iter||0,g.hash||'',w.salt||'',+w.iter||0,w.hash||'',+r.at||0,+r.nr||0,r.kennung||'',l.salt||'',+l.iter||0,l.hash||'',s.salt||'',+s.iter||0,s.hash||'',d.salt||'',+d.iter||0,d.hash||''])}
function codesRec(){var r=Store.cases.get('codes');return r&&!r.deleted&&r.gk&&r.wk?r:null}
async function codesSigOk(r){try{return !!(r&&r.asig&&ASig.pub&&await ASig.verify(canonCodes(r),r.asig))}catch(e){return false}}
async function codesMeta(){try{var m=await DB.get('meta','codes');return m&&m.rec&&m.rec.gk&&m.rec.wk?m.rec:null}catch(e){return null}}
/* gültige Codes dieses Geräts: unterschriebener Datensatz (angemeldet) oder die Kopie im Gerätespeicher; sonst null = ab Werk */
async function codesAktiv(){var a=null,b=await codesMeta();
  if(typeof Auth!=='undefined'&&Auth.unlocked){a=codesRec();if(a&&!(await codesSigOk(a)))a=null}
  if(a&&b)return (+b.nr||0)>(+a.nr||0)?b:a;
  return a||b}
async function codeHashOk(x,h,min){try{if(!h||!h.salt||!h.hash||x.length<min)return false;return b64e(await Sec.bits(x,TE.encode(h.salt),+h.iter||CODES_ITER))===h.hash}catch(e){return false}}
var masterKeyOkWerk=masterKeyOk,rescueOkWerk=rescueOk;
masterKeyOk=async function(k){var r=await codesAktiv();if(!r)return masterKeyOkWerk(k);return codeHashOk(gsNorm(k),r.gk,16)};
rescueOk=async function(c){var r=await codesAktiv();if(!r)return rescueOkWerk(c);return codeHashOk(wkNorm(c),r.wk,16)};
/* Freie Ausgabe: Löschcode und Schein-Codes aus dem selbst erzeugten Codes-Datensatz des Teams */
var resetCodeOkWerk=resetCodeOk,fakeResetOkWerk=fakeResetOk,pseudoDevOkWerk=pseudoDevOk;
resetCodeOk=async function(c){var r=await codesAktiv();if(r)return r.lc?codeHashOk(String(c||'').replace(/[^0-9]/g,''),r.lc,16):false;return resetCodeOkWerk(c)};
fakeResetOk=async function(k){var r=await codesAktiv();if(r)return r.sl?codeHashOk(String(k||'').toUpperCase().replace(/[^A-Z0-9]/g,''),r.sl,16):false;return fakeResetOkWerk(k)};
pseudoDevOk=async function(k){var r=await codesAktiv();if(r)return r.sd?codeHashOk(String(k||'').toUpperCase().replace(/[^A-Z0-9]/g,''),r.sd,16):false;return pseudoDevOkWerk(k)};
/* Kopie für die Anmeldeseite */
async function codesZuMeta(r){try{if(!r)return;var m=await DB.get('meta','codes'),alt=m&&m.rec;
    if(alt&&(+alt.nr||0)>(+r.nr||0))return;
    if(alt&&canonCodes(alt)===canonCodes(r)&&alt.asig===r.asig)return;
    await DB.write([{store:'meta',put:{k:'codes',rec:JSON.parse(JSON.stringify(r)),at:Date.now()}}])}catch(e){console.warn(e)}}
async function codesAbgleichen(){try{var r=codesRec();if(r&&(await codesSigOk(r)))await codesZuMeta(r)}catch(e){}}
var openSessionV158=openSession;
openSession=async function(){var r=await openSessionV158.apply(this,arguments);setTimeout(codesAbgleichen,1200);return r};
/* Abgleich: nur unterschriebene, nicht ältere Codes */
var secCheckV158=secCheck;
secCheck=async function(c,l){var kind=(c&&c.kind)||(l&&l.kind)||'';if(kind!=='codes')return secCheckV158.apply(this,arguments);
  if(canonNrOf(c)>CANON_NR)return 'hold';
  if(!ASig.pub)return false;
  if(c.deleted){if(l&&l.deleted)return true;if(await ASig.verify(canonDel(c),c.asig))return true;secReject('Löschung der Codes ohne gültige Admin-Unterschrift');return false}
  if(!(await codesSigOk(c))){secReject('Codes ohne gültige Admin-Unterschrift');return false}
  if(l&&!l.deleted&&(+l.nr||0)>(+c.nr||0)){secReject('Ältere Codes sollten neuere ersetzen');return false}
  return true};
var mergeIncomingV158=mergeIncoming;
mergeIncoming=async function(d){var r=await mergeIncomingV158.apply(this,arguments);try{if(r===true&&d&&d.kind==='codes')await codesAbgleichen()}catch(e){}return r};
/* Notfall auf einem leeren Gerät: Hinweis, falls die eigenen Codes noch nicht bekannt sind */
var mkWeiterV158=mkWeiter;
mkWeiter=async function(){var r=await mkWeiterV158.apply(this,arguments);
  try{var e=$('#mkErr');if(e&&e.textContent==='Der Generalschlüssel stimmt nicht.'&&!(await DB.get('meta','auth2'))&&!(await codesMeta()))
    e.textContent='Der Generalschlüssel stimmt nicht. Ein leeres Gerät kennt neu erzeugte Codes erst nach Einladung oder Backup.'}catch(x){}
  return r};
/* Gesperrtes Gerät: Backup mit einem anderen (älteren) Wiederherstellungsschlüssel */
function rrCode2Zeigen(){if($('#rrCode2'))return;var e=$('#rrErr');if(!e||!e.parentNode)return;var d=document.createElement('div');d.className='fld';
  d.innerHTML='<label class="lab" for="rrCode2">Wiederherstellungsschlüssel dieses Backups (16 Ziffern)</label><input id="rrCode2" inputmode="numeric" autocomplete="off" spellcheck="false">';
  e.parentNode.insertBefore(d,e);setTimeout(function(){var i=$('#rrCode2');if(i)i.focus()},50)}
rescueUploadGo=async function(){
  var fi=$('#rrFile'),err=$('#rrErr'),f=fi&&fi.files&&fi.files[0],f2=$('#rrCode2'),cc2=f2?wkNorm(f2.value):'';
  if(!f){if(err)err.textContent='Bitte die Datei Backup_….json wählen.';return}
  if(!RESCUE_CC){if(err)err.textContent='Bitte den Wiederherstellungsschlüssel erneut eingeben.';return}
  try{var data=JSON.parse(await bkText(f));BK.datei=BK.ab.has(f)?{f:f,soll:data.dateien}:null;
    if(!(kombiLesen(data)&&data.notfall)){if(err)err.textContent=kombiLesen(data)?'Dieses Backup hat keinen Notfall-Teil.':altSicherung(data)?ALT_NEIN:'Diese Datei ist kein Backup dieser App.';return}
    var p;try{p=await nfOeffnen(data.notfall,cc2||RESCUE_CC)}
    catch(e){if(e&&e.message==='code'){rrCode2Zeigen();if(err)err.textContent=cc2?'Auch dieser Schlüssel passt nicht zu diesem Backup.':'Dieses Backup braucht den Wiederherstellungsschlüssel, der beim Erstellen galt (z. B. den bisherigen vor neuen Codes). Bitte hier eingeben.';return}throw e}
    await nfRestore(p);
    RESCUE_CC='';toast('Wiederhergestellt. Bitte anmelden.');setTimeout(function(){location.reload()},400)}
  catch(e){console.error(e);if(err)err.textContent='Die Wiederherstellung ist fehlgeschlagen.'}};
/* ---------- Admin › Codes ---------- */
function cdOffen(r){var L=[];if(!r)return L;try{var now=Date.now();SyncLog.list().forEach(function(e){if(!e||!e.name||now-(e.last||0)>60*86400000)return;if((e.last||0)<(+r.at||0)||(e.b&&e.b<159))L.push(e.name)})}catch(e){}return L}
function cdBekannt(){try{var now=Date.now();return SyncLog.list().filter(function(e){return e&&e.name&&now-(e.last||0)<=60*86400000}).length}catch(e){return 0}}
function codesHTML(){var r=codesRec(),gh=false;try{gh=gHat()}catch(e){}var off=cdOffen(r),bek=cdBekannt();
  return '<div class="card cdcard"><h2>Generalschlüssel und Wiederherstellungsschlüssel</h2>'+
    '<p class="hint" style="margin:0 0 6px">Die beiden Codes des Inhabers. Hier erzeugst du neue, die nur du kennst.'+
      qh('Generalschlüssel: Notfall-Zugang zum Admin. Wiederherstellungsschlüssel: Backup einspielen und gesperrtes Gerät öffnen. Die App speichert nur Prüfwerte, nie die Codes selbst.')+'</p>'+
    '<div class="agstat">'+agRow('Stand',r?'Eigene Codes seit '+esc(fmtStamp(r.at)):'Noch keine eigenen Codes',r?'ok':'warn')+
      (r?agRow('Kennung',esc(r.kennung||'–')):'')+
      agRow('Notfall-Zugang',gh?'hinterlegt':'nicht hinterlegt',gh?'ok':'warn')+
      (r&&bek?agRow('Seither abgeglichen',off.length?'noch nicht: '+esc(off.join(', ')):'alle bekannten Geräte',off.length?'warn':'ok'):'')+'</div>'+
    '<div class="actions"><button class="btn primary" data-act="cd-start">'+I.key+'Neue Codes erzeugen</button>'+(gh?'':'<button class="btn" data-act="gh-open">Generalschlüssel hinterlegen</button>')+'</div>'+
    '<p class="hint" style="margin:10px 0 0">'+(r?'Dazu braucht es den bisherigen Generalschlüssel und dein Passwort.':'Beim ersten Mal braucht es keine bisherigen Codes.')+
      qh('Die App zeigt die neuen Codes ein einziges Mal: auf Papier notieren oder als verschlossene Datei per E-Mail sichern. Sie gelten sofort auf diesem Gerät, auf den anderen nach dem nächsten Abgleich (ab Version 1.59). Der Notfall-Zugang wird gleich mit umgestellt. Neue Backups öffnen mit dem neuen Wiederherstellungsschlüssel, ältere weiterhin mit dem alten. Ein neues, leeres Gerät kennt die neuen Codes erst nach Einladung oder Backup.')+'</p></div>'}
function cdZufall(n,abc){var out='',buf=new Uint8Array(64),i=buf.length,lim=256-(256%abc.length);
  while(out.length<n){if(i>=buf.length){crypto.getRandomValues(buf);i=0}var b=buf[i++];if(b<lim)out+=abc.charAt(b%abc.length)}return out}
function cdErzeugen(){var kb=crypto.getRandomValues(new Uint8Array(2));
  return {gs:cdZufall(20,'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'),wk:cdZufall(16,'0123456789'),lc:cdZufall(16,'0123456789'),sl:cdZufall(16,'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'),sd:cdZufall(16,'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'),kennung:Array.prototype.map.call(kb,function(x){return (x<16?'0':'')+x.toString(16)}).join('').toUpperCase()}}
function cdZeigen(x){return esc(cdGrp(x)).replace(/-/g,'-<wbr>')}
function cdBilWort(){var kr=bilKeyRec();return !!(kr&&kr.rescue&&!BILK.raw&&!kr.adm)}
function cdSchritt1(){CD=null;
  openDialog('<h2>Neue Codes erzeugen</h2><p class="mkstep">Schritt 1 von 3 · Bestätigen</p>'+
    '<div class="fld"><label class="lab" for="cdGs">Bisheriger Generalschlüssel (20 Zeichen)</label><input id="cdGs" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>'+
    '<div class="fld"><label class="lab" for="cdPw">Admin-Passwort</label><input id="cdPw" type="password" autocomplete="current-password" spellcheck="false"></div>'+
    (cdBilWort()?'<div class="fld"><label class="lab" for="cdBil">Bilanz-Schlüsselwort (freiwillig)</label><input id="cdBil" type="password" autocomplete="off" spellcheck="false"><span class="fhint">Ohne es braucht der Notfall-Zugang der Bilanz weiterhin den bisherigen Wiederherstellungsschlüssel.</span></div>':'')+
    '<p class="err" id="cdErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="cd-abbrechen">Abbrechen</button><button class="btn primary" data-act="cd-weiter" id="cdGo">Weiter</button></div>',{center:true});
  setTimeout(function(){var f=$('#cdGs');if(f)f.focus()},50)}
async function cdWeiter(){var gs=gsNorm(($('#cdGs')||{}).value),pw=String(($('#cdPw')||{}).value||''),bw=String(($('#cdBil')||{}).value||''),err=$('#cdErr'),b=$('#cdGo'),t0=b?b.textContent:'';
  var fehl=function(t){if(err)err.textContent=t};
  if(Throttle.wait('_master')){throttleCountdown('#cdErr','#cdGo','_master');return}
  if(gs.length<16){fehl('Bitte den bisherigen Generalschlüssel eingeben (20 Zeichen).');return}
  if(!pw){fehl('Bitte das Admin-Passwort eingeben.');return}
  if(!ASig.priv){fehl('Bitte als Admin neu anmelden und nochmals versuchen.');return}
  if(b){b.disabled=true;b.textContent='Wird geprüft …'}fehl('');
  try{
    if(!(await masterKeyOk(gs))){Throttle.fail('_master');fehl('Der bisherige Generalschlüssel stimmt nicht.');return}
    if(!(await pwOk(pw))){Throttle.fail('_master');fehl('Das Passwort stimmt nicht.');return}
    Throttle.ok('_master');
    var gh=false;try{gh=gHat()}catch(e){}
    if(gh&&(!Sec.teamRaw||!ASig.privJwk)){fehl('Bitte als Admin neu anmelden und nochmals versuchen.');return}
    var ir=inhKeyRec(),inh=null;
    if(ir)inh={pk:null};
    var kr=bilKeyRec(),bil=null;
    if(kr&&kr.rescue){bil={raw:BILK.raw||null};if(!bil.raw&&kr.adm){try{bil.raw=await admAuf(kr.adm)}catch(e){bil.raw=null}}if(!bil.raw&&bw){try{bil.raw=await Sec.unwrap(await bilKek(bw,kr.salt,kr.iter||BIL_ITER),kr.wrap)}catch(e){fehl('Das Bilanz-Schlüsselwort stimmt nicht.');return}}}
    CD={inh:inh,bil:bil,dep:gh,neu:cdErzeugen()};
    cdSchritt2()}
  catch(e){console.error(e);fehl('Die Prüfung hat nicht geklappt. Bitte nochmals versuchen.')}
  finally{if(b&&b.isConnected){b.disabled=false;b.textContent=t0}}}
function cdSchritt2(){var n=CD&&CD.neu;if(!n)return cdSchritt1();
  openDialog('<h2>Neue Codes erzeugen</h2><p class="mkstep">Schritt 2 von 3 · Notieren</p>'+
    '<div class="note warn" style="margin:0 0 12px"><b>Jetzt auf Papier notieren oder unten verschlossen verschicken.</b> Die Codes erscheinen nur dieses eine Mal. Die App speichert sie nicht.</div>'+
    '<div class="cdcodes"><div class="cdcode"><span>Generalschlüssel</span><b>'+cdZeigen(n.gs)+'</b></div><div class="cdcode"><span>Wiederherstellungsschlüssel</span><b>'+cdZeigen(n.wk)+'</b></div>'+
    '<div class="cdcode"><span>Löschcode (Gerät zurücksetzen)</span><b>'+cdZeigen(n.lc)+'</b></div>'+
    '<div class="cdcode"><span>Schein-Löschcode (bei Zwang)</span><b>'+cdZeigen(n.sl)+'</b></div>'+
    '<div class="cdcode"><span>Schein-Geräteschlüssel (bei Zwang)</span><b>'+cdZeigen(n.sd)+'</b></div></div>'+
    '<p class="hint" style="margin:0 0 10px">Löschcode und Schein-Löschcode löschen alle Daten auf diesem Gerät, der Schein-Löschcode sofort und ohne Rückfrage. Backup oder Abgleich bringen sie zurück. Der Schein-Geräteschlüssel macht das Gerät nur zum Schein zu Gerät 1 oder 2. Eingabe: auf der Anmeldeseite 20-mal schnell auf «Version» tippen.</p>'+
    '<p class="hint" style="margin:0">Dazu notieren: Kennung <b>'+esc(n.kennung)+'</b> und das Datum ('+esc(fmtDate(todayISO()))+'). So lässt sich der Zettel später der App zuordnen.</p>'+
    '<div class="foot"><button class="btn" data-act="cd-abbrechen">Abbrechen</button><button class="btn primary" data-act="cd-notiert">Gesichert, weiter</button></div>',{center:true,modal:true})}
function cdSchritt3(){if(!(CD&&CD.neu))return cdSchritt1();
  openDialog('<h2>Neue Codes erzeugen</h2><p class="mkstep">Schritt 3 von 3 · Kontrolle</p><p>'+uiSatz('Zur Kontrolle beide neuen Codes *vom Zettel oder aus der Datei* abtippen.')+'</p>'+
    '<div class="fld"><label class="lab" for="cdGs2">Neuer Generalschlüssel</label><input id="cdGs2" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>'+
    '<div class="fld"><label class="lab" for="cdWk2">Neuer Wiederherstellungsschlüssel</label><input id="cdWk2" inputmode="numeric" autocomplete="off" spellcheck="false"></div>'+
    '<p class="err" id="cdErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="cd-zurueck">Zurück</button><button class="btn primary" data-act="cd-ok" id="cdGo">Codes ändern</button></div>',{center:true,modal:true});
  setTimeout(function(){var f=$('#cdGs2');if(f)f.focus()},50)}
async function cdSpeichern(){var c=CD;if(!(c&&c.neu))return cdSchritt1();var n=c.neu,err=$('#cdErr'),b=$('#cdGo'),z=$('#scrim [data-act="cd-zurueck"]');
  var fehl=function(t){if(err)err.textContent=t};
  if(gsNorm(($('#cdGs2')||{}).value)!==n.gs){fehl('Der Generalschlüssel stimmt nicht mit dem neuen überein. «Zurück» zeigt ihn nochmals.');return}
  if(wkNorm(($('#cdWk2')||{}).value)!==n.wk){fehl('Der Wiederherstellungsschlüssel stimmt nicht mit dem neuen überein. «Zurück» zeigt ihn nochmals.');return}
  if(!ASig.priv){fehl('Bitte als Admin neu anmelden und nochmals versuchen.');return}
  if(b){b.disabled=true;b.textContent='Wird geändert …'}if(z)z.disabled=true;fehl('');
  try{
    /* zuerst alles berechnen; gespeichert wird erst, wenn alles bereit ist */
    var alt=codesRec(),now=Date.now(),gS=b64e(rnd(16)),wS=b64e(rnd(16)),lS=b64e(rnd(16)),sS=b64e(rnd(16)),dS=b64e(rnd(16));
    var cr={id:'codes',kind:'codes',createdAt:(alt&&alt.createdAt)||now,updatedAt:(alt&&alt.updatedAt)||0,
      gk:{salt:gS,iter:CODES_ITER,hash:b64e(await Sec.bits(n.gs,TE.encode(gS),CODES_ITER))},
      wk:{salt:wS,iter:CODES_ITER,hash:b64e(await Sec.bits(n.wk,TE.encode(wS),CODES_ITER))},
      lc:{salt:lS,iter:CODES_ITER,hash:b64e(await Sec.bits(n.lc,TE.encode(lS),CODES_ITER))},
      sl:{salt:sS,iter:CODES_ITER,hash:b64e(await Sec.bits(n.sl,TE.encode(sS),CODES_ITER))},
      sd:{salt:dS,iter:CODES_ITER,hash:b64e(await Sec.bits(n.sd,TE.encode(dS),CODES_ITER))},
      at:now,nr:((alt&&+alt.nr)||0)+1,kennung:n.kennung,by:userName(),dev:(function(){try{return Dev.name()}catch(e){return ''}})()};
    cr.asig=await ASig.sign(canonCodes(cr));
    var inhNeu=null,inhArt='';
    if(c.inh){if(c.inh.pk){var s1=rnd(16),iv1=rnd(12);inhNeu={salt:b64e(s1),iv:b64e(iv1),ct:b64e(await crypto.subtle.encrypt({name:'AES-GCM',iv:iv1},await inhKek(n.wk,s1),c.inh.pk))};inhArt='um'}else inhArt='neu'}
    var bilNeu=null,bilArt='';
    if(c.bil){if(c.bil.raw){var rs=b64e(rnd(16));bilNeu={salt:rs,iter:BIL_ITER,wrap:await Sec.wrap(await bilKek(n.wk,rs,BIL_ITER),c.bil.raw)};bilArt='um'}else bilArt='alt'}
    var blob=null;if(c.dep&&Sec.teamRaw&&ASig.privJwk)blob=await gBlob(g2Key(n.gs,n.wk),Sec.teamRaw,ASig.privJwk);
    /* speichern */
    Store.cases.set('codes',cr);touch(cr,{now:true});
    if(inhNeu){var ir=inhKeyRec();if(ir){Object.assign(ir,inhNeu);touch(ir,{now:true})}}
    else if(inhArt==='neu'){await inhEinrichten(n.wk)}
    if(bilNeu){var kr=bilKeyRec();if(kr){kr.rescue=bilNeu;touch(kr,{now:true})}}
    if(blob){var u=await metaUserByLogin(ADMIN_LOGIN);if(!u)u=(await metaUsers()).filter(function(x){return x.role==='admin'})[0];
      if(u){gWeg(u);Object.assign(u,blob);await DB.write([{store:'meta',put:u}]);var ar=rec(u.id);if(ar){ar.cred=Object.assign(gWeg(Object.assign({},ar.cred||{})),blob);touch(ar,{now:true})}}}
    await codesZuMeta(cr);
    try{audit('Generalschlüssel und Wiederherstellungsschlüssel neu erzeugt (Kennung '+n.kennung+')')}catch(e){}
    CD=null;cdFertig({dep:!!blob,inh:inhArt,bil:bilArt})}
  catch(e){console.error(e);fehl('Das Ändern hat nicht geklappt. Bitte nochmals versuchen.');if(b&&b.isConnected){b.disabled=false;b.textContent='Codes ändern'}if(z&&z.isConnected)z.disabled=false}}
function cdFertig(o){
  openDialog('<h2>Codes geändert</h2><p>Die neuen Codes gelten ab jetzt auf diesem Gerät, auf den anderen nach dem nächsten Abgleich.</p>'+
    '<ul class="cdlist"><li><b>Jetzt mit allen Geräten abgleichen.</b> Geräte mit einer Version vor 1.59 zuerst aktualisieren.</li>'+
      '<li><b>Gleich ein neues Backup erstellen.</b> Ältere Backups öffnen weiterhin nur mit dem alten Wiederherstellungsschlüssel. Nicht mehr gebrauchte ältere Backups löschen.</li>'+
      '<li>'+(o.dep?'Notfall-Zugang: umgestellt.':'Notfall-Zugang: nicht hinterlegt (Einstellungen › Mein Profil › Generalschlüssel hinterlegen).')+'</li>'+
      (o.bil==='alt'?'<li>Bilanz: Dein Notfall-Zugang liess sich nicht umstellen und braucht weiterhin den bisherigen Wiederherstellungsschlüssel.</li>':'')+'</ul>'+
    '<div class="foot"><button class="btn" data-act="backup-now">Backup erstellen</button><button class="btn primary" data-act="cd-fertig">Fertig</button></div>',{center:true,modal:true})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="cd-"]');if(!b||b.disabled)return;var act=b.dataset.act;
  if(['cd-start','cd-weiter','cd-notiert','cd-zurueck','cd-ok','cd-abbrechen','cd-fertig'].indexOf(act)<0)return;
  ev.preventDefault();ev.stopPropagation();
  if(act==='cd-abbrechen'){CD=null;closeDialog();return}
  if(act==='cd-fertig'){CD=null;closeDialog();try{render()}catch(e){}return}
  if(!(Auth.unlocked&&isAdmin()))return;
  if(act==='cd-start')cdSchritt1();else if(act==='cd-weiter')cdWeiter();else if(act==='cd-notiert')cdSchritt3();else if(act==='cd-zurueck')cdSchritt2();else if(act==='cd-ok')cdSpeichern()},true);
document.addEventListener('keydown',function(ev){if(ev.key!=='Enter'||!ev.target)return;var id=ev.target.id;if(['cdGs','cdPw','cdBil','cdGs2','cdWk2'].indexOf(id)<0)return;ev.preventDefault();
  if(id==='cdGs'||id==='cdGs2'){var w=$(id==='cdGs'?'#cdPw':'#cdWk2');if(w)w.focus();return}
  var g=$('#cdGo');if(g&&!g.disabled)g.click()},true);
/* ===== ab 1.60: Notfall «neues Team»: alle Personendaten auf diesem Gerät löschen, auch die der Mitarbeiter =====
   Bisher leerte das neue Team nur die Datenbank und nur auf einem Gerät mit Daten. Im Gerätespeicher blieben z. B. der
   letzte Anmeldename, Gerätenamen aus dem Abgleich, Warnungen und Einstellungen pro Person. Und das neue Team zeigte die
   eingebaute Vorauswahl der Mitarbeiter («Team anlegen»).
   Jetzt, auf leeren Geräten und auf Geräten mit Daten: Datenbank und alle Merker der App weg (ausser Darstellung, Sperrzeit,
   Unterschrift-Drehung und dem Merker für die installierte App-Version), neue Gerätekennung. Das neue Team beginnt ohne
   Vorauswahl. Die eigenen Codes des Inhabers (nur Prüfwerte, 1.59) gehen ins neue Team mit, neu unterschrieben. */
var TEAM_BEHALTEN=['servicemappe.theme','servicemappe.bg','servicemappe.lockMin','servicemappe.sigRot','servicemappe.sigRotL',
  'servicemappe.boot','servicemappe.bootAgain','servicemappe.bootHeal','servicemappe.bootHint','servicemappe.noBoot','servicemappe.lastBuild','servicemappe.updJust','servicemappe.compatSelf','servicemappe.compatSelfBuild'];
async function teamLeeren(m){
  try{if(m)m.codesAlt=await codesMeta()}catch(e){}
  try{QRS.stop()}catch(e){}
  await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}]);
  try{Store.cases.clear();Hold.reset()}catch(e){}
  Object.keys(localStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0&&TEAM_BEHALTEN.indexOf(k)<0){try{localStorage.removeItem(k)}catch(e){}}});
  try{INH.pub=null;INH.fp=''}catch(e){}}
async function teamNeuStart(m){
  try{var st=settings();st.teamVorwahl=[];st.teamVorwahlV=2;saveSettings(st)}catch(e){console.warn(e)}
  try{var a=m&&m.codesAlt;if(a&&a.gk&&a.wk&&ASig.priv){
      var cr={id:'codes',kind:'codes',createdAt:Date.now(),updatedAt:0,gk:a.gk,wk:a.wk,at:+a.at||Date.now(),nr:(+a.nr||0)+1,kennung:a.kennung||'',by:userName(),dev:(function(){try{return Dev.name()}catch(e){return ''}})()};
      cr.asig=await ASig.sign(canonCodes(cr));Store.cases.set('codes',cr);touch(cr,{now:true});await codesZuMeta(cr);
      try{audit('Eigene Codes des Inhabers ins neue Team übernommen (Kennung '+(cr.kennung||'–')+')')}catch(e){}}}catch(e){console.warn(e)}}
/* ===== ab 1.63: Kunden-Reminder (reiner App-Kalendereintrag, nur Datum) =====
   Nutzt die bestehenden Kalendereinträge (kaleintrag): Datum, Notiz, zuständige Person (fuer) und Ersteller (createdBy)
   gibt es schon; sie erscheinen am Stichtag und überfällig auf der Startseite. Neu:
   - Kundenbezug (kundeId), ein «Reminder»-Knopf und eine Reminder-Karte in der Kundenansicht,
   - der Dialog zeigt sich als «Kunden-Reminder», nur Datum (Zeitfeld ausgeblendet), zuständig standardmässig der Ersteller,
   - in der Zeile steht «Reminder · <Kunde>». */
var KE_KUNDE=null;
var keDialogV162=keDialog;
keDialog=function(k,iso,kundeId){
  KE_KUNDE=(k&&k.kundeId)||kundeId||null;var neu=!k;
  keDialogV162.call(this,k,iso);
  if(!KE_KUNDE)return;
  try{var sc=document.getElementById('scrim');if(!sc)return;
    var h2=sc.querySelector('.dialog h2')||sc.querySelector('h2');if(h2)h2.textContent=neu?'Neue Erinnerung':'Erinnerung';
    var kk=rec(KE_KUNDE),hint=sc.querySelector('.dialog .hint')||sc.querySelector('.hint');
    if(kk&&hint)hint.innerHTML='Erinnerung für <b>'+esc(kName(kk))+'</b>. Nur Datum, keine Zeit – erscheint am Stichtag auf der Startseite.';
    var zf=sc.querySelector('#keZeit');if(zf){zf.value='';var fld=zf.closest('.fld');if(fld)fld.style.display='none';}
    var ca=sc.querySelector('#keCa');if(ca){ca.checked=false;var cl=ca.closest('.kechk');if(cl)cl.style.display='none';}
    if(neu&&Auth.user){var hf=sc.querySelector('#keFuer');if(hf&&!hf.value){var btn=sc.querySelector('.kzbtn[data-act="ke-fuer"][data-id="'+Auth.user.id+'"]');if(btn)btn.click();}}
  }catch(e){console.warn(e)}
};
var keSpeichernV162=keSpeichern;
keSpeichern=function(id){var k=keSpeichernV162.apply(this,arguments);
  try{if(k&&KE_KUNDE&&!id){k.kundeId=KE_KUNDE;touch(k,{now:true})}}catch(e){}
  return k};
var keRowHTMLV162=keRowHTML;
keRowHTML=function(k){var h=keRowHTMLV162.apply(this,arguments);
  try{if(k&&k.kundeId){var kk=rec(k.kundeId);if(kk)h=h.replace('Kalendereintrag','Erinnerung · '+esc(kShort(kk)))}}catch(e){}
  return h};
/* Kundenansicht: Reminder-Knopf in der Aktionsreihe + Karte mit offenen Remindern */
function kReminderEinfuegen(){var k=S.view==='kunde'?rec(S.id):null;if(!k)return;
  var nb=document.querySelector('#app [data-act="new-for-k"][data-id="'+k.id+'"]');
  if(nb&&nb.parentNode&&!nb.parentNode.querySelector('[data-act="k-reminder"]'))
    nb.insertAdjacentHTML('afterend','<button class="btn" data-act="k-reminder" data-id="'+esc(k.id)+'">'+(I.cal||'')+'Erinnerung</button>');
  var col=document.querySelector('#app .kpage .c-form');var old=document.getElementById('kRemCard');if(old)old.remove();
  if(!col)return;
  var t=todayISO(),L=recs('kaleintrag').filter(function(x){return x.kundeId===k.id&&!x.erledigt&&!kalZiel(x)}).sort(function(a,b){return (a.datum||'').localeCompare(b.datum||'')});
  var rows=L.length?L.map(function(x){var h=keRowHTML(x);return x.datum<t?h.replace('<span class="pill gold">Offen</span>','<span class="pill red">Überfällig</span>'):h}).join(''):'<p class="hint" style="margin:0">Keine offenen Erinnerungen.</p>';
  col.insertAdjacentHTML('beforeend','<div class="card" id="kRemCard"><h2>Erinnerungen</h2>'+rows+'<div class="actions" style="margin-top:10px"><button class="btn" data-act="k-reminder" data-id="'+esc(k.id)+'">'+(I.cal||'')+'Erinnerung hinzufügen</button></div></div>')}
var kKartenEinfuegenV162=kKartenEinfuegen;
kKartenEinfuegen=function(){kKartenEinfuegenV162.apply(this,arguments);try{kReminderEinfuegen()}catch(e){console.warn(e)}};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="k-reminder"]');if(!b)return;
  ev.preventDefault();ev.stopPropagation();var id=b.dataset.id;if(id&&rec(id))keDialog(null,todayISO(),id)},true);
/* ===== ab 1.64: Auswahl (Art) für den Kunden-Reminder =====
   Im Reminder-Dialog (1.63) eine Liste zum Antippen über der Notiz. Ein Tipp übernimmt die Art in die Notiz; eine
   bisherige Art wird dabei ersetzt, eigene Details bleiben erhalten. Keine Schema-Änderung – die Art steht in der Notiz.
   Liste leicht änderbar über REM_ARTEN. */
var REM_ARTEN=['Kontaktaufnahme / Nachfragen','Demo-Buchung im Geschäft','Rückruf','Angebot nachfassen','Liefer-/Abholtermin','Wartung fällig'];
var keDialogV163=keDialog;
keDialog=function(k,iso,kundeId){
  keDialogV163.call(this,k,iso,kundeId);
  if(!KE_KUNDE)return;
  try{var sc=document.getElementById('scrim');if(!sc)return;
    var ta=sc.querySelector('#keText');if(!ta||sc.querySelector('#reArtRow'))return;
    var cur=String(ta.value||'').trim(),chips=REM_ARTEN.map(function(a){var on=cur===a||cur.indexOf(a+' – ')===0;
      return '<button type="button" class="kzbtn reart'+(on?' on':'')+'" data-act="re-art" data-a="'+esc(a)+'">'+esc(a)+'</button>'}).join('');
    var taFld=ta.closest('.fld')||ta;
    taFld.insertAdjacentHTML('beforebegin','<div class="fld wide" id="reArtRow"><span class="lab">Auswahl (antippen)</span><div class="kefuer">'+chips+'</div></div>');
    var lab=taFld.querySelector('.lab');if(lab)lab.textContent='Worum geht es? (Auswahl oben oder frei schreiben)';
  }catch(e){console.warn(e)}
};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="re-art"]');if(!b)return;
  ev.preventDefault();ev.stopPropagation();
  var ta=document.getElementById('keText');if(!ta)return;
  var cur=String(ta.value||'').trim(),a=b.dataset.a;
  REM_ARTEN.forEach(function(x){if(cur===x)cur='';else if(cur.indexOf(x+' – ')===0)cur=cur.slice((x+' – ').length)});
  ta.value=cur?(a+' – '+cur):a;
  Array.prototype.forEach.call(document.querySelectorAll('#scrim .reart'),function(x){x.classList.toggle('on',x.dataset.a===a)});
  try{ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}catch(e){}
},true);
/* ===== ab 1.65: Rechnung in Dienstleistung und Produktekauf trennen =====
   Aus rechtlichen Gründen: enthält eine Rechnung sowohl Installation/Arbeit (Dienstleistung) als auch verkaufte
   Ware (Produktekauf), entstehen im PDF zwei getrennte Rechnungen mit je eigenem Total, eigener Nummer und eigenem
   QR-Zahlteil. Reine Dienstleistungs- oder reine Produkte-Rechnungen bleiben wie bisher (eine Rechnung, ein Zahlteil).
   Minimal-invasiv: die bestehende Rechnung wird zweimal gebaut (gefiltert nach Art) und zu einem PDF zusammengefügt;
   bei jedem Problem Rückfall auf die einzelne Rechnung. Einteilung über die vorhandenen Positions-Gruppen:
   Arbeit/Leistung -> Dienstleistung, übrige -> Produktekauf; Material pro Position umstellbar (Chip «DL»/«Ware»). */
function isLaborPos(p){if(!p)return false;if(p.mw==='leist')return true;var k=String(p.key||'');return k.indexOf(':arbeit')>=0||k.indexOf('arb:')===0}
function posKat(p){return (p&&(p.kat==='d'||p.kat==='p'))?p.kat:(isLaborPos(p)?'d':'p')}
function reSplitNoetig(snap){try{var re=snap&&snap.rechnung;if(!re||!re.positionen||!re.positionen.length||((snap.stufe||0)&&!snap.mahnSplit))return false;   /* 1.74: Mahnung zu geteilter Rechnung */
  if((+re.anzahlung||0)>0||(snap.teilrechnungen&&snap.teilrechnungen.length))return false;
  var d=false,p=false;re.positionen.forEach(function(x){if(posKat(x)==='d')d=true;else p=true});return d&&p&&teileMitBetrag(re,snap.settings)}catch(e){return false}}
var buildRechnungPdfV164=buildRechnungPdf;
buildRechnungPdf=async function(snap){
  if(!reSplitNoetig(snap))return buildRechnungPdfV164.apply(this,arguments);
  try{
    var st=snap.settings,lg=snap.lang,base=String(snap.rechnung.nr||'');
    async function teil(kat,suffix,keinBrief){
      var re=clone(snap.rechnung),label=(kat==='d')?(lg==='en'?'Services':t_('Dienstleistungen')):(lg==='en'?'Products':t_('Produkte'));
      re.positionen=(snap.rechnung.positionen||[]).filter(function(p){return posKat(p)===kat});
      re.nr=base?base+suffix:suffix.replace('-','');re.anzahlung=0;delete re._abzugTotal;delete re.zahlZeilen;
      re.betreff=teilBetreff(label,snap.rechnung.betreff);
      var sub=snapTotals(re.positionen,re.rabatt,st,{an:re.aufschlagAn,pct:re.aufschlagPct});
      if(snap.mahnSplit&&snap.mahnTeile){var _mt=snap.mahnTeile[kat]||null;re._mahn=_mt;re._mahnZuschlag=_mt?r2(_mt.gebuehr+_mt.zins+_mt.zus+(+_mt.rund||0)):0}
      var qr=snap.qr?qrDaten(snap.auftrag||{},re,sub.t,st,snap.kunde,lg):null;
      /* eindeutige QR-Referenz je Teil: QRR nimmt nur Ziffern (die Kennung fiele sonst weg); SCOR behält -I/-S/-V (alte: -D/-P) */
      if(qr&&qr.refType==='QRR')qr.ref=qrrFuer(base,kat);
      var s2={};for(var k in snap)s2[k]=snap[k];s2.rechnung=re;s2.qr=qr;if((+sub.t.total||0)<=e4()&&!sub.t.offen)s2.voll=1;s2.teilrechnungen=[];s2.keinBrief=keinBrief;
      return await buildRechnungPdfV164(s2);
    }
    var _suf=(snap.rechnung.teilSuffix&&snap.rechnung.teilSuffix.d)?snap.rechnung.teilSuffix:{d:'-D',p:'-P'};   /* 1.69: neue Kennungen; alte Schnappschüsse behalten -D/-P */
    var _tb=(snap.mahnSplit&&snap.teilBezahlt)||{},_oD=!_tb.d,_oP=!_tb.p;if(!_oD&&!_oP){_oD=_oP=true}   /* 1.74: bezahlte Teile nicht mahnen */
    var aD=_oD?await teil('d',_suf.d,false):null,aP=_oP?await teil('p',_suf.p,_oD):null;
    var doc=await PDFLib.PDFDocument.create();
    for(var _x of [aD,aP]){if(!_x)continue;var _dx=await PDFLib.PDFDocument.load(_x);(await doc.copyPages(_dx,_dx.getPageIndices())).forEach(function(x){doc.addPage(x)})}
    try{doc.setTitle((lg==='en'?'Invoice ':t_('Rechnung '))+base+(lg==='en'?' (services + products)':' ('+t_('Dienstleistungen')+' + '+t_('Produkte')+')'));doc.setAuthor(st.firma||firmaName())}catch(e){}
    return await doc.save();
  }catch(e){console.error('Rechnungs-Trennung fehlgeschlagen – einzelne Rechnung',e);return buildRechnungPdfV164.apply(this,arguments)}
};
/* Positions-Editor: Art pro Position umstellen (vor allem Material) */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="rp-kat"]');if(!b)return;
  ev.preventDefault();ev.stopPropagation();var a=A();if(!a||!a.rechnung)return;var i=+b.dataset.i,p=(a.rechnung.positionen||[])[i];if(!p)return;
  p.kat=(posKat(p)==='d')?'p':'d';p.edited=true;rechnungChanged(a);stay()},true);
