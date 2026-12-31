/* ⟪Baustein sicherung227⟫ */
/* ===== 2.27: Backup vom ersten Tag an brauchbar =====
   Bisher bekam ein Backup nur dann einen Notfall-Teil, wenn der Inhaber eigene Codes erzeugt und das Backup eingerichtet hatte.
   Alle anderen erhielten eine Datei, die sich nur auf einem Gerät des Teams öffnen liess: Waren alle Geräte weg, half sie nicht.
   Jetzt: Jeder Admin hat seit dem Einrichten der Firma einen Wiederherstellungscode (20 Zeichen). Mit ihm ist der Teamschlüssel
   im Admin-Konto verpackt (cred.rwrap). Dieses Schloss kommt mit ins Backup (nfcode.k), dazu die Konten und Löschvermerke,
   verschlüsselt mit dem Teamschlüssel. Auf einem leeren Gerät genügen damit die Backup-Datei und der Code.
   Der Code selbst steht nie in der Datei. Mit eigenen Codes (Admin › Codes) bleibt alles wie bisher: Dann öffnet der
   Wiederherstellungsschlüssel (16 Ziffern) den Teil «notfall». Ältere Backups gehen weiter. */
var BKC={dann:null,weiter:null};
function nfcSchloss(){var L=[];try{recs('benutzer').forEach(function(r){var c=r.cred;
    if(r.role==='admin'&&!r.disabled&&c&&c.rsalt&&c.rwrap&&c.rwrap.iv&&c.rwrap.ct)L.push({s:c.rsalt,n:+c.riter||100000,w:{iv:c.rwrap.iv,ct:c.rwrap.ct}})})}catch(e){}return L}
function nfcBereit(){try{return !!(Auth.unlocked&&Sec.expKey&&nfcSchloss().length)}catch(e){return false}}
/* öffnet eines der Schlösser: Teamschlüssel oder null */
async function nfcAuf(L,code){var c=Sec.normCode(code);
  for(var i=0;i<(L||[]).length&&i<20;i++){try{return await Sec.unwrap(await Sec.kek(c,L[i].s,Math.min(+L[i].n||100000,5000000)),L[i].w)}catch(e){}}return null}
async function nfcTeil(bak){if(!nfcBereit())return null;
  await Local.flushAll();try{await usersToMeta()}catch(e){}
  var L=nfcSchloss(),weg=[];if(!L.length)return null;
  Store.cases.forEach(function(r){if(r&&r.deleted)weg.push(r)});Hold.recs().forEach(function(r){if(r&&r.deleted)weg.push(r)});
  var meta=(await DB.all('meta')).filter(function(m){return m&&m.k!=='gpass'});
  var o=await Sec.enc(Sec.expKey,JSON.stringify({app:'servicemappe',rescue:1,version:2,bak:bak.iv,exportedAt:new Date().toISOString(),
    device:{id:Dev.id(),name:Dev.name(),num:lsGet('servicemappe.devNum')||''},weg:weg,meta:meta}));
  return {v:1,k:L,iv:o.iv,ct:o.ct}}
/* d = ganze Backup-Datei. Ergebnis wie beim Notfall-Teil: Datensätze (für das neue Gerät verschlüsselt) und Konten */
async function nfcOeffnen(d,code){var raw=await nfcAuf(d.nfcode&&d.nfcode.k,code);if(!raw)throw new Error('code');
  var k=await Sec.fromRaw(raw),z=JSON.parse(await Sec.dec(k.expKey,d.nfcode));
  if(!z||z.rescue!==1||!d.bak||z.bak!==d.bak.iv)throw new Error('format');
  var b=JSON.parse(await Sec.dec(k.expKey,d.bak)),L=(b.cases||[]).concat(z.weg||[]).filter(function(r){return r&&r.id}),cases=[];
  for(var i=0;i<L.length;i+=300)(await Promise.all(L.slice(i,i+300).map(function(r){return Local.rec(r,k.key)}))).forEach(function(r){cases.push(r)});
  return {app:'servicemappe',rescue:1,device:z.device,cases:cases,meta:z.meta||[]}}

kombiPayload=async function(list,code){var bak=JSON.parse(await dbPayload(list)),nf=null,nc=null;
  try{nf=nfBereit()?await nfTeilFuer(inhKeyRec()):(code&&(await rescueOk(code))?await nfTeilMitCode(code):null)}catch(e){console.warn('Notfall-Teil nicht erstellt',e);nf=null}
  if(!nf){try{nc=await nfcTeil(bak)}catch(e){console.warn('Notfall-Teil nicht erstellt',e);nc=null}}
  var o={app:'servicemappe',backup:1,version:1,exportedAt:new Date().toISOString(),device:{name:Dev.label()},count:list.length,bak:bak};
  if(nf)o.notfall=nf;if(nc)o.nfcode=nc;return JSON.stringify(o)};
/* womit sich das Backup dieses Teams öffnen lässt (für die Anleitung im Ordner-Backup) */
function nfWomit(){return nfBereit()||codesRec()?'dem Wiederherstellungsschlüssel des Inhabers (16 Ziffern)':'dem Wiederherstellungscode des Admins (20 Zeichen, beim Einrichten der Firma gezeigt)'}

/* ---------- Backup erstellen: beim ersten Mal den Code prüfen ---------- */
function bkcOk(){try{return !!Auth.user&&lsGet('servicemappe.bkCode')===String(Auth.user.id)}catch(e){return false}}
function bkcMerken(){try{lsSet('servicemappe.bkCode',String(Auth.user.id))}catch(e){}}
function bkcDialog(dann){BKC.weiter=dann||null;
  openDialog('<h2>Backup einrichten</h2><p>'+uiSatz('Zum Wiederherstellen brauchst du später nur zwei Dinge: die *Backup-Datei* und deinen *Wiederherstellungscode* (20 Zeichen).')+'</p>'+
    '<p>Die App hat dir den Code beim Einrichten der Firma gezeigt. Gib ihn hier einmal ein, dann ist sicher, dass er stimmt.</p>'+
    '<div class="fld"><label class="lab" for="bkcIn">Wiederherstellungscode</label><input id="bkcIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div>'+
    '<p class="err" id="bkcErr" role="alert"></p>'+
    '<p class="hint" style="margin:0">Nicht mehr zur Hand? Dann erstellt dir die App einen neuen.</p>'+
    '<div class="foot"><button class="btn" data-act="bkc-spaeter">Später prüfen</button><button class="btn" data-act="bkc-neu">Neuen Code erstellen</button><button class="btn primary" data-act="bkc-pruefen" id="bkcGo">Prüfen und weiter</button></div>',{center:true});
  setTimeout(function(){var f=$('#bkcIn');if(f)f.focus()},60)}
CODE_FELDER.bkcIn={z:false,m:20};
async function bkcPruefen(b){var err=$('#bkcErr'),v=String(($('#bkcIn')||{}).value||''),n=v.toUpperCase().replace(/[^A-Z0-9]/g,'').length;
  if(Throttle.wait('_bkcode')){throttleCountdown('#bkcErr','#bkcGo','_bkcode');return}
  if(n<20){if(err)err.textContent='Bitte alle 20 Zeichen eingeben.';return}
  if(b)b.disabled=true;
  try{var raw=await nfcAuf(nfcSchloss(),v);
    if(!raw){Throttle.fail('_bkcode');if(err)err.textContent='Der Code stimmt nicht. Es gilt immer nur der neueste Code.';return}
    Throttle.ok('_bkcode');bkcMerken();var d=BKC.weiter;BKC.weiter=null;closeDialog();if(d)d()}
  finally{if(b&&b.isConnected)b.disabled=false}}
document.addEventListener('click',async function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="bkc-pruefen"],[data-act="bkc-neu"],[data-act="bkc-spaeter"]');if(!b||b.disabled||!Auth.unlocked)return;
  ev.preventDefault();ev.stopPropagation();var d=BKC.weiter,act=b.dataset.act;
  if(act==='bkc-pruefen'){bkcPruefen(b);return}
  BKC.weiter=null;closeDialog();
  if(act==='bkc-spaeter'){NFB.gefragt=true;if(d)d();return}
  BKC.dann=function(){bkcMerken();if(d)d()};
  try{await recoveryNew()}finally{BKC.dann=null}},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&ev.target&&ev.target.id==='bkcIn'){ev.preventDefault();var b=$('#bkcGo');if(b&&!b.disabled)b.click()}},true);
/* Der eigene Code des Admins öffnet auch das Backup: gleich dort sagen, wo er erscheint */
var recoveryDialogV226=recoveryDialog;
recoveryDialog=function(codes,why,next){var d=BKC.dann;BKC.dann=null;
  var r=recoveryDialogV226.call(this,codes,why,d?function(){if(next)next();d()}:next);
  var fs=document.getElementById('scrim');if(fs)fs.dataset.fest='1';
  try{if(Auth.unlocked&&isAdmin()&&!codesRec()&&(codes||[]).some(function(c){return c&&c.name===Auth.user.name})){var p=document.querySelector('#scrim .dialog p');
      if(p)p.insertAdjacentHTML('afterend','<p>'+uiSatz('Derselbe Code öffnet auch deine *Backups*, falls einmal alle Geräte weg sind.')+'</p>')}}catch(e){}
  return r};
exportJson=async function(){await bilFlush();var list=allLive();if(!list.length){toast('Keine Daten zum Exportieren');return}
  var voll=nfBereit(),mitCode=!voll&&nfcBereit(),dann=function(){exportJson()};
  if(!voll&&isAdmin()&&!NFB.gefragt){
    if(codesRec()||!mitCode){nfEinrichtenDialog(dann);return}
    if(!bkcOk()){bkcDialog(dann);return}}
  var name=fnJoin('Backup',fnDev(),fnS())+'.json',payload=await kombiPayload(list);
  if(await saveFile(name,payload,'application/json')){markExport();
    toast(voll?'Backup gespeichert. Diese eine Datei genügt zum Wiederherstellen.':mitCode?'Backup gespeichert. Zum Wiederherstellen genügen diese Datei und dein Wiederherstellungscode.':'Backup gespeichert, ohne Notfall-Teil.')}};
/* Ordner-Backup: das Feld für den Wiederherstellungsschlüssel nur zeigen, wenn es ihn gibt und er noch gebraucht wird */
var ordnerBackupDialogV226=ordnerBackupDialog;
ordnerBackupDialog=function(){var r=ordnerBackupDialogV226.apply(this,arguments);
  try{var i=$('#obCode'),f=i&&i.closest('.fld');if(f&&(nfBereit()||(!codesRec()&&nfcBereit()))){i.value='';
      f.innerHTML=nfBereit()?'':'<p class="hint" style="margin:0">Zum Wiederherstellen braucht es später diesen Ordner und deinen Wiederherstellungscode (20 Zeichen).</p>';
      if(nfBereit())f.remove()}}catch(e){}
  return r};

/* ---------- Startseite: Aus Backup wiederherstellen (Code oder Schlüssel, je nach Datei) ---------- */
function updArt(){return UPD.rc?(UPD.rc.nc?'code':'wk'):''}
var UPD_LAB={'':'Wiederherstellungscode oder Wiederherstellungsschlüssel',code:'Wiederherstellungscode (20 Zeichen)',wk:'Wiederherstellungsschlüssel (16 Ziffern)'};
var UPD_HINT={'':'Zuerst die Datei wählen: Die App sagt dir dann, was sie braucht.',
  code:'Die App hat ihn beim Einrichten der Firma gezeigt. Es gilt der Code, der beim Erstellen des Backups gültig war.',
  wk:'Dieses Backup stammt von einem Team mit eigenen Codes. Es gilt der Schlüssel, der beim Erstellen des Backups gültig war.'};
function updFeld(){var a=updArt(),i=$('#updRc'),l=$('#updRcLab'),h=$('#updRcHint');
  CODE_FELDER.updRc=a==='wk'?{z:true,m:16}:{z:false,m:20};
  if(i){i.setAttribute('inputmode',a==='wk'?'numeric':'text');i.placeholder=a==='wk'?'XXXX-XXXX-XXXX-XXXX':a==='code'?'XXXX-XXXX-XXXX-XXXX-XXXX':''}
  if(l)l.textContent=UPD_LAB[a];if(h)h.textContent=UPD_HINT[a]}
lockUpdateHTML=function(hasAcc){
  var ok=function(x){return x?'<span class="updok">✓ Gewählt: '+esc(x.name)+' (enthält alles)</span>':''},a=updArt();
  CODE_FELDER.updRc=a==='wk'?{z:true,m:16}:{z:false,m:20};
  return '<div class="lockl" style="margin:0 0 8px"><button class="linkbtn" data-act="add-back">← Zurück</button></div><h1>Aus Backup wiederherstellen</h1>'+
    '<div class="note gold" style="margin:0 0 14px"><b>Das neueste Backup nehmen.</b> Was danach dazukam, kommt mit dem ersten Abgleich.</div>'+
    '<div class="updplan"><b>Das brauchst du</b><ol><li>die Datei Backup_….json</li><li>deinen Wiederherstellungscode (20 Zeichen) oder, bei Teams mit eigenen Codes, den Wiederherstellungsschlüssel (16 Ziffern)</li></ol>Aufwand: etwa 1 Minute. Danach mit dem Admin-Passwort anmelden, das beim Erstellen des Backups galt, oder eine neue Person mit «Neuer Mitarbeiter» aufnehmen.</div>'+
    (hasAcc?'<div class="note warn" style="margin:0 0 14px"><b>Auf diesem Gerät sind bereits Daten.</b> Sie werden durch das Backup ersetzt.</div>':'')+
    '<div class="updbox"><div class="updhd"><span class="updnr">1</span><b>Backup-Datei</b></div>'+
      '<span class="fhint">Holt alles zurück: Admin-Konto, Einstellungen, Kunden, Aufträge und Dokumente.</span>'+
      '<div class="fld"><div class="lab">Datei wählen</div><input id="updBk" type="file" accept="application/json,.json"><span class="fhint" id="updBkInfo">'+ok(UPD.rc)+'</span></div></div>'+
    '<div class="updbox"><div class="updhd"><span class="updnr">2</span><b>Code eingeben</b></div>'+
      '<div class="fld"><label class="lab" for="updRc" id="updRcLab">'+esc(UPD_LAB[a])+'</label><input id="updRc" inputmode="'+(a==='wk'?'numeric':'text')+'" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="'+(a==='wk'?'XXXX-XXXX-XXXX-XXXX':a==='code'?'XXXX-XXXX-XXXX-XXXX-XXXX':'')+'"><span class="fhint" id="updRcHint">'+esc(UPD_HINT[a])+'</span></div>'+
      '<label class="updother"><input type="checkbox" id="updSelf"><span>'+uiSatz('Dieses Gerät hat das Backup *selbst erstellt* (gleiches Gerät, neu eingerichtet).')+'<span class="fhint">Sonst leer lassen: Das Gerät behält seine eigene Kennung.'+qh('Ein anderes Gerät, z. B. für eine neue Person, braucht seine eigene Gerätekennung. Nur wenn genau dieses Gerät das Backup erstellt hat, übernimmt es die bisherige Kennung und Nummer (z. B. Hauptgerät).')+'</span></span></label></div>'+
    '<p class="err" id="updErr" role="alert"></p>'+
    '<button class="btn primary wide" data-act="upd-go" id="lockBtn">Wiederherstellen</button>'};
updPick=async function(kind,inp){
  var f=inp.files&&inp.files[0],info=$('#updBkInfo'),err=$('#updErr');
  if(err)err.textContent='';UPD.rc=null;UPD.ex=null;if(info)info.innerHTML='';if(!f){updFeld();return}
  var d=null,kap=0;try{d=JSON.parse(await bkText(f))}catch(e){d=null;try{kap=/^\s*\{"app":"servicemappe"/.test(await f.slice(0,80).text())?1:0}catch(e2){}}
  BK.datei=d&&BK.ab.has(f)?{f:f,soll:d.dateien}:null;
  var nein=function(t){if(err)err.textContent=t;inp.value='';updFeld()};
  if(kombiLesen(d)&&(d.notfall||(d.nfcode&&d.bak))){UPD.rc={data:d.notfall||null,nc:d.notfall?null:d,name:f.name,kombi:true};
    if(info)info.innerHTML='<span class="updok">✓ Gewählt: '+esc(f.name)+' (enthält alles)</span>';updFeld();return}
  if(kombiLesen(d)){nein('Dieses Backup hat keinen Notfall-Teil. Es lässt sich nur auf einem Gerät des Teams einlesen (Admin › Daten & Archiv › «Backup einpflegen»).');return}
  nein(kap?'Die Datei ist beschädigt. Bitte ein anderes Backup nehmen.':altSicherung(d)?ALT_NEIN:'Diese Datei ist kein Backup dieser App.')};
var updGoV226=updGo;
updGo=async function(){if(!(UPD.rc&&UPD.rc.nc))return updGoV226.apply(this,arguments);
  var err=$('#updErr'),btn=$('#lockBtn'),v=String(($('#updRc')||{}).value||'').toUpperCase().replace(/[^A-Z0-9]/g,''),anderes=!(($('#updSelf')||{}).checked),payload=null;
  function fail(t){if(err)err.textContent=t;if(btn)btn.disabled=false}
  if(v.length<20){fail('Bitte den Wiederherstellungscode eingeben (20 Zeichen).');return}
  if(btn)btn.disabled=true;if(err)err.textContent='';
  /* Prüfen ohne Änderung: Erst wenn der Code passt und die Datei vollständig ist, wird etwas ersetzt */
  try{payload=await nfcOeffnen(UPD.rc.nc,v)}
  catch(e){fail(e&&e.message==='code'?'Der Code passt nicht zu diesem Backup. Es gilt der Code, der beim Erstellen des Backups gültig war.':'Die Datei ist beschädigt. Bitte ein anderes Backup nehmen.');return}
  if(!(await updDarf(payload))){if(btn)btn.disabled=false;return}
  try{['servicemappe.lz','servicemappe.lzSeen','servicemappe.lzWarn'].forEach(function(x){localStorage.removeItem(x)})}catch(e){}
  try{var res=await nfRestore(payload),eigene=lsGet('servicemappe.devId'),fremd=!!(LOCK.fromLogin&&eigene&&res.device&&res.device.id&&res.device.id!==eigene);
    if(res.device&&!anderes&&!fremd)adoptDevice(res.device)}
  catch(e){console.error(e);fail('Die Wiederherstellung ist fehlgeschlagen.');return}
  UPD.pending={exp:null};UPD.rc=null;UPD.ex=null;LOCK.page=null;
  LOCK.notice='Backup eingespielt. Jetzt mit dem Admin-Passwort anmelden, das beim Erstellen des Backups galt. Passwort vergessen? Mit demselben Code setzt du ein neues.';
  renderLock()};
/* Gesperrtes Gerät: auch hier ein Backup mit Wiederherstellungscode annehmen */
CODE_FELDER.rrCode3={z:false,m:20};
var rescueUploadGoV226=rescueUploadGo;
rescueUploadGo=async function(){var fi=$('#rrFile'),err=$('#rrErr'),f=fi&&fi.files&&fi.files[0],d=null;
  if(f&&RESCUE_CC){try{d=JSON.parse(await bkText(f))}catch(e){d=null}BK.datei=d&&BK.ab.has(f)?{f:f,soll:d.dateien}:null}
  if(!(kombiLesen(d)&&!d.notfall&&d.nfcode&&d.bak))return rescueUploadGoV226.apply(this,arguments);
  var i=$('#rrCode3');
  if(!i){if(err&&err.parentNode){var x=document.createElement('div');x.className='fld';
      x.innerHTML='<label class="lab" for="rrCode3">Wiederherstellungscode dieses Backups (20 Zeichen)</label><input id="rrCode3" autocomplete="off" autocapitalize="characters" spellcheck="false">';
      err.parentNode.insertBefore(x,err);err.textContent='Dieses Backup öffnet der Wiederherstellungscode des Admins, der beim Erstellen galt. Bitte hier eingeben.';setTimeout(function(){var y=$('#rrCode3');if(y)y.focus()},50)}return}
  try{var p;try{p=await nfcOeffnen(d,i.value)}catch(e){if(err)err.textContent=e&&e.message==='code'?'Der Code passt nicht zu diesem Backup. Es gilt der Code, der beim Erstellen des Backups gültig war.':'Die Datei ist beschädigt. Bitte ein anderes Backup nehmen.';return}
    await nfRestore(p);RESCUE_CC='';toast('Wiederhergestellt. Bitte anmelden.');setTimeout(function(){location.reload()},400)}
  catch(e){console.error(e);if(err)err.textContent='Die Wiederherstellung ist fehlgeschlagen.'}};

/* ---------- Nach dem Wiederherstellen: Welches Gerät ist jetzt das Hauptgerät? ----------
   Ist das alte Handy weg, blieb es bisher «Gerät 1»: Das neue erinnerte dauernd an den Abgleich mit einem Gerät, das es nicht mehr gibt,
   und das Umstellen verlangte einen Schlüssel, den Teams ohne eigene Codes nicht haben. Jetzt fragt die App einmal. */
function nachRestoreMerken(){try{lsSet('servicemappe.nachRestore','1');lsSet('servicemappe.remindDay',isoOf(Date.now()))}catch(e){}}
var updGoV227=updGo;
updGo=async function(){var r=await updGoV227.apply(this,arguments);try{if(UPD.pending&&!UPD.rc&&LOCK.page===null&&/^Backup eingespielt/.test(LOCK.notice||''))nachRestoreMerken()}catch(e){}return r};
var NR_ERG='';
function nachRestoreFrage(){if(!Auth.unlocked||!isAdmin()||lsGet('servicemappe.nachRestore')!=='1')return;
  if(document.getElementById('scrim')){setTimeout(nachRestoreFrage,1500);return}
  lsSet('servicemappe.nachRestore','0');var alt=primaryId(),erg=NR_ERG;NR_ERG='';if(!alt||alt===Dev.id())return;
  openDialog('<h2>'+(erg?'Backup eingepflegt':'Ist das bisherige Hauptgerät noch da?')+'</h2>'+erg+(erg?'<p><b>Ist das bisherige Hauptgerät noch da?</b></p>':'')+'<p>'+uiSatz('Im Backup ist *@* das Hauptgerät (Gerät 1). Das Hauptgerät macht die Backups, die anderen Geräte gleichen mit ihm ab.',esc(primaryName()||'Gerät 1'))+'</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Ja, es bleibt</button><button class="btn primary" data-act="nr-uebernehmen">Nein, dieses Gerät übernimmt</button></div>',{center:true})}
/* Ergebnis des Einspielens und Frage in einem Dialog statt in zweien; false = der bisherige Hinweis erscheint */
function nrErgebnis(h){if(!Auth.unlocked||!isAdmin()||lsGet('servicemappe.nachRestore')!=='1'||!primaryId()||primaryId()===Dev.id())return false;NR_ERG=h;nachRestoreFrage();return true}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nr-uebernehmen"]');if(!b||!Auth.unlocked||!isAdmin())return;
  ev.preventDefault();ev.stopPropagation();var alt=primaryId();
  if(primarySetNow(1)&&alt&&alt!==Dev.id()){var s=settings();if(s.primaryDeviceId2===alt){s.primaryDeviceId2='';s.primaryDeviceName2='';saveSettings(s)}}},true);
var openSessionV227=openSession;
openSession=async function(){var kommt=!!UPD.pending,r=await openSessionV227.apply(this,arguments);try{if(!kommt&&Auth.unlocked&&isAdmin()&&lsGet('servicemappe.nachRestore')==='1')setTimeout(nachRestoreFrage,900)}catch(e){}return r};
/* ---------- Ein neuer Wiederherstellungscode wird nur einmal gezeigt ----------
   Öffnet währenddessen etwas anderes ein Fenster (Erinnerung, Ergebnis, Hinweis), war der Code bisher weg. Jetzt wartet er dahinter und kommt danach wieder. */
var DLGFEST=[],DLGAUF=0,openDialogV226=openDialog,closeDialogV226=closeDialog;
openDialog=function(){var s=document.getElementById('scrim');if(s&&s.dataset.fest){DLGFEST.push(s);s.remove()}
  DLGAUF++;try{return openDialogV226.apply(this,arguments)}finally{DLGAUF--}};
closeDialog=function(){var r=closeDialogV226.apply(this,arguments);
  if(DLGFEST.length&&!DLGAUF&&!document.getElementById('scrim')){var f=DLGFEST.pop();if(Auth.unlocked)document.body.appendChild(f);else DLGFEST=[]}return r};
/* Gerät 1 oder 2 festlegen: ohne eigene Codes genügt der Wiederherstellungscode des Admins */
CODE_FELDER.p1Code={z:false,m:20};
var primaryCodeDialogV226=primaryCodeDialog;
primaryCodeDialog=function(n){n=n||1;if(devKeyFresh()||codesRec()||!nfcBereit())return primaryCodeDialogV226.apply(this,arguments);
  openDialog('<h2>Als Gerät '+n+' festlegen</h2><p>Zum Bestätigen deinen Wiederherstellungscode eingeben (20 Zeichen, beim Einrichten der Firma gezeigt).</p><div class="fld"><label class="lab" for="p1Code">Wiederherstellungscode</label><input id="p1Code" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div><p class="err" id="p1Err" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="p1-go" data-n="'+n+'">Festlegen</button></div>',{center:true})};
var primaryCodeGoV226=primaryCodeGo;
primaryCodeGo=async function(n){var c=String(($('#p1Code')||{}).value||'');
  if(codesRec()||!nfcBereit()||c.replace(/[^A-Za-z0-9]/g,'').length<20)return primaryCodeGoV226.apply(this,arguments);
  if(Throttle.wait('_bkcode')){throttleCountdown('#p1Err','[data-act="p1-go"]','_bkcode');return}
  if(await nfcAuf(nfcSchloss(),c)){Throttle.ok('_bkcode');DEVKEY_OK_UNTIL=Date.now()+DEVKEY_FRIST_MS;primaryAssign(n||1);return}
  Throttle.fail('_bkcode');toast('Code stimmt nicht.')};
/* Monatliche Ablage im Browser: das erste Mal nach 30 Tagen, nicht gleich nach dem ersten Dokument (die Android-App speichert still) */
var ablageNaechsteV226=ablageNaechste;
ablageNaechste=function(){var t=ablageNaechsteV226.apply(this,arguments);if(t)return t;try{if(capNativ())return 0}catch(e){}
  var e=0;recs('pdfdatei').forEach(function(p){if(p.data&&(!e||(p.createdAt||0)<e))e=p.createdAt||0});return e?e+30*864e5:0};

