/* ---------- Gerät hinzufügen (Anmeldung oder Startseite): neues Gerät oder bereits benutztes Gerät mit Update ---------- */
var UPD={pending:null};
function lockAddHTML(hasAcc){
  var neu='<button class="lockopt" data-act="add-new"><span class="lo-ic">'+I.plus+'</span><b>Neuer Mitarbeiter einrichten</b><span class="lo-t">Noch nie benutzt. Die Einladung Einladung_….txt kommt von einem Admin-Gerät.</span></button>';
  var used='<button class="lockopt gold" data-act="add-used"><span class="lo-ic">'+I.sync+'</span><b>Backup</b><span class="lo-t">Die Datei Backup_….json und der Wiederherstellungsschlüssel.</span></button>';
  return '<h1>Importieren / Mitarbeiter aufsetzen</h1>'+
    (hasAcc?'<p>Auf diesem Gerät sind bereits Daten. Sie werden durch das Backup ersetzt.</p>':'<p>Wurde dieses Gerät schon einmal mit der App benutzt?</p>')+
    '<div class="lockopts">'+(hasAcc?'':neu)+used+'</div>'+
    '<div class="lockl"><button class="linkbtn" data-act="add-back">Zurück</button></div>';
}
function lockNewHTML(){
  return '<h1>Neuer Mitarbeiter einrichten</h1>'+
    '<p>Die Einladung erstellst du auf einem Admin-Gerät unter Admin → Abgleich & Geräte → „Neuer Mitarbeiter einrichten“ und sendest sie hierher (Datei Einladung_….txt).</p>'+
    '<div class="lockopts">'+
      '<button class="lockopt" data-act="invite-file"><span class="lo-ic">'+I.upload+'</span><b>Einladung aus Datei laden</b><span class="lo-t">Datei Einladung_….txt wählen. Funktioniert auch ohne Kamera.</span></button>'+
      (isPC()?'':'<button class="lockopt" data-act="invite-scan"><span class="lo-ic">'+I.camera+'</span><b>Einladung fotografieren</b><span class="lo-t">Der Fotoapparat öffnet sich. QR-Code des Admin-Geräts fotografieren.</span></button>')+
    '</div>'+
    '<div class="lockl"><button class="linkbtn" data-act="add-back">Zurück</button></div>';
}
function lockUpdateHTML(hasAcc){
  var ok=function(x){return x?'<span class="updok">✓ Gewählt: '+esc(x.name)+'</span>':''};
  return '<div class="lockl" style="margin:0 0 8px"><button class="linkbtn" data-act="add-back">← Zurück</button></div><h1>Backup einpflegen</h1>'+
    '<div class="note gold" style="margin:0 0 14px"><b>Vor einem Update zwingend Abgleich mit anderem Gerät durchführen.</b> Danach hier die zwei Dateien einpflegen.</div>'+
    '<div class="updplan"><b>Das brauchst du</b><ol><li>Rettungsdatei_….json und den Wiederherstellungsschlüssel (16 Ziffern)</li><li>Backup_….json</li></ol>Aufwand: etwa 2 Minuten. Danach mit dem Admin-Passwort anmelden, das beim Erstellen von Rettungsdatei_….json galt. Backup_….json wird dann von selbst eingespielt.</div>'+
    (hasAcc?'<div class="note warn" style="margin:0 0 14px"><b>Auf diesem Gerät sind bereits Daten.</b> Sie werden durch Rettungsdatei_….json ersetzt; danach kommt der Stand aus Backup_….json dazu.</div>':'')+
    '<div class="updbox"><div class="updhd"><span class="updnr">1</span><b>Rettungsdatei (Rettungsdatei_….json)</b></div>'+
      '<span class="fhint">Holt Admin-Konto und Einstellungen zurück.'+qh('Bringt Admin-Konto, Teamangaben, Gerätenummer und Einstellungen zurück. Erstellt hinter „Version“ mit dem Wiederherstellungsschlüssel.')+'</span>'+
      '<div class="fld"><div class="lab">Datei wählen</div><input id="updBk" type="file" accept="application/json,.json"><span class="fhint" id="updBkInfo">'+ok(UPD.rc)+'</span></div>'+
      '<div class="fld"><label class="lab" for="updRc">Wiederherstellungsschlüssel bitte eingeben</label><input id="updRc" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"></div>'+
      '<label class="updother"><input type="checkbox" id="updOther"><span>Dieses Gerät ist <b>ein anderes Gerät</b> als dasjenige, das die Rettungsdatei erstellt hat.<span class="fhint">So bleibt dieses Gerät eindeutig erkennbar.'+qh('Dann behält es seine eigene Gerätekennung. Sonst meldet der Abgleich später „Diese Datei wurde auf diesem Gerät erstellt“.')+'</span></span></label></div>'+
    '<div class="updbox"><div class="updhd"><span class="updnr">2</span><b>Datensicherung (Backup_….json)</b></div>'+
      '<span class="fhint">Holt Kunden, Aufträge und Dokumente zurück.'+qh('Bringt den neuesten Stand: Kunden, Aufträge, Dokumente. Erstellt im Admin unter „Backup erstellen“.')+'</span>'+
      '<div class="fld"><div class="lab">Datei wählen</div><input id="updEx" type="file" accept="application/json,.json"><span class="fhint" id="updExInfo">'+ok(UPD.ex)+'</span></div></div>'+
    '<p class="err" id="updErr" role="alert"></p>'+
    '<button class="btn primary wide" data-act="upd-go" id="lockBtn">Backup einpflegen</button>';
}
/* Dateiwahl sofort prüfen: richtige Datei im richtigen Feld */
function bindUpdFiles(){var a=$('#updBk'),b=$('#updEx');if(a)a.onchange=function(){updPick('rc',a)};if(b)b.onchange=function(){updPick('ex',b)}}
async function updPick(kind,inp){
  var f=inp.files&&inp.files[0],info=$(kind==='rc'?'#updBkInfo':'#updExInfo'),err=$('#updErr');
  if(err)err.textContent='';UPD[kind]=null;if(info)info.innerHTML='';if(!f)return;
  var d=null;try{d=JSON.parse(await f.text())}catch(e){d=null}
  var isR=!!(d&&d.app==='servicemappe'&&d.rescue===1),isB=!!(d&&d.app==='servicemappe'&&!d.rescue&&(d.enc||Array.isArray(d.cases)));
  if(kind==='rc'&&!isR){if(err)err.textContent=isB?'In Feld 1 gehört Rettungsdatei_….json, nicht Backup_….json.':'Diese Datei ist keine Rettungsdatei_….json dieser App.';inp.value='';return}
  if(kind==='ex'&&!isB){if(err)err.textContent=isR?'In Feld 2 gehört Backup_….json, nicht Rettungsdatei_….json.':'Diese Datei ist keine Backup_….json dieser App.';inp.value='';return}
  UPD[kind]={data:d,name:f.name};if(info)info.innerHTML='<span class="updok">✓ Gewählt: '+esc(f.name)+'</span>';
}
/* Schritt 1: Backup (App, Konto, Einstellungen) wiederherstellen. Die Exportdatei (Stand) wird nach der Anmeldung eingepflegt. */
/* Gerätekennung aus der Sicherung übernehmen: beim Update auf demselben Gerät bleibt das Hauptgerät Hauptgerät */
function adoptDevice(d){
  if(!d||!d.id)return;
  lsSet('servicemappe.devId',String(d.id));
  if(d.name)lsSet('servicemappe.devName',String(d.name));
  if(d.num)lsSet('servicemappe.devNum',String(d.num));else{try{localStorage.removeItem('servicemappe.devNum')}catch(e){}}
}
async function updGo(){
  var err=$('#updErr'),btn=$('#lockBtn'),rcI=$('#updRc');
  function fail(t){if(err)err.textContent=t;if(btn)btn.disabled=false}
  var cc=String((rcI&&rcI.value)||'').replace(/[^0-9]/g,''),anderes=!(($('#updSelf')||{}).checked);
  if(!UPD.rc){fail('Bitte in Feld 1 die Datei Rettungsdatei_….json wählen.');return}
  if(cc.length<16){fail('Bitte in Feld 1 den Wiederherstellungsschlüssel eingeben (16 Ziffern).');return}
  if(!UPD.ex){fail('Bitte in Feld 2 die Datei Backup_….json wählen.');return}
  if(btn)btn.disabled=true;
  if(!(await rescueOk(cc))){fail('Wiederherstellungsschlüssel stimmt nicht.');return}
  /* Prüfen ohne Änderung: passt der Schlüssel zu dieser Datei? Erst dann wird etwas ersetzt */
  try{var kk=await Sec.kek(cc,UPD.rc.data.salt,310000),p0=JSON.parse(await Sec.dec(kk,UPD.rc.data));if(!p0||p0.rescue!==1)throw new Error('format')}
  catch(e){fail('Der Schlüssel passt nicht zu dieser Datei Rettungsdatei_….json.');return}
  /* Frist neu beginnen: alte Frist-Einträge dieses Geräts verwerfen */
  try{['servicemappe.lz','servicemappe.lzSeen','servicemappe.lzWarn'].forEach(function(x){localStorage.removeItem(x)})}catch(e){}
  try{var res=await restoreRescueBackup(UPD.rc.data,cc);
    /* Hat dieses Gerät schon Daten und eine eigene, andere Kennung, ist es ein anderes Gerät: Kennung nicht überschreiben (sonst meldet der Abgleich „gleiches Gerät“) */
    var eigene=lsGet('servicemappe.devId'),fremd=!!(LOCK.fromLogin&&eigene&&res&&res.device&&res.device.id&&res.device.id!==eigene);
    if(res&&res.device&&!anderes&&!fremd)adoptDevice(res.device)}
  catch(e){console.error(e);fail('Die Wiederherstellung ist fehlgeschlagen.');return}
  UPD.pending={exp:UPD.ex.data};UPD.rc=null;UPD.ex=null;
  LOCK.page=null;
  LOCK.notice='Schritt 1 erledigt: Admin-Konto und Einstellungen sind wieder da. Jetzt mit dem Admin-Passwort anmelden, das beim Erstellen von Rettungsdatei_….json galt. Danach wird Backup_….json eingespielt.';
  renderLock();
}
/* Schritt 2 (nach der Anmeldung): Exportdatei einpflegen, dann Hinweis zur Frist */
async function updAfterUnlock(){
  LOCK.notice=null;
  var P=UPD.pending;UPD.pending=null;
  if(!P||!Auth.unlocked)return;
  var n=0,bad=0,failMsg='',srcN='';
  if(P.exp){
    try{
      var pl1=P.exp.enc?JSON.parse(await Sec.dec(Sec.expKey,P.exp)):P.exp,list=pl1.cases;srcN=String((pl1.device&&pl1.device.name)||'').slice(0,40);
      if(!Array.isArray(list))throw new Error('format');
      MERGE_CTX={dev:'Update-Import',bad:0};
      for(var i=0;i<list.length;i++){try{if(await mergeIncoming(list[i]))n++}catch(e){}}
      bad=MERGE_CTX.bad;MERGE_CTX={dev:'',bad:0};
      await usersToMeta();
    }catch(e){
      console.error(e);MERGE_CTX={dev:'',bad:0};
      failMsg='Das Backup passt nicht zu diesem Team. Sie lässt sich später unter Daten → Backup einpflegen erneut laden.';
    }
  }
  audit('Backup eingepflegt: '+n+' Datensätze'+(srcN?' (Backup von '+srcN+')':''));
  render();
  setTimeout(function(){
    var ergebnis=failMsg?'<p>'+esc(failMsg)+'</p>':'<p>'+(P.exp?n+' Datensätze aus dem Backup'+(srcN?' von „'+esc(srcN)+'“':'')+' übernommen'+(bad?'; '+bad+' ungültige zurückgewiesen':'')+'.':'Der Stand aus dem Backup ist wieder da.')+'</p>';
    var frist=isPrimary()?'Dieses Gerät ist das Hauptgerät. Die Frist läuft ab heute neu.':'Dieses Gerät ist noch nicht das Hauptgerät. Es muss mit dem Hauptgerät abgleichen, sonst wird es in '+WD.windowDays()+' Tagen unbrauchbar. Alternativ unter Admin → Abgleich & Geräte „Dieses Gerät als Gerät 1 festlegen“ wählen (mit Inhaber-Code).';
    if(nrErgebnis(ergebnis))return;
    openDialog('<h2>Backup eingepflegt</h2>'+ergebnis+'<p class="hint">'+frist+'</p>'+(isPrimary()?'':'<p class="hint">Danach sofort mit dem Hauptgerät abgleichen.'+qh('So kommen Löschungen, die seit dem Backup passiert sind, auch auf dieses Gerät.')+'</p>')+'<div class="foot"><button class="btn primary" data-act="dlg-close">Fertig</button></div>',{center:true});
  },300);
}
function lockShell(inner){
  return '<div class="lock"><div class="lock-card"><div class="lock-brand"><b>David’s APP</b><span>Aufträge · Service · Rechnungen</span></div>'+inner+'<p class="ver lockver" data-gate>Version '+verLabel()+' · Stand '+APP_STAND+'</p></div>'+copyrightHTML()+'</div>';
}
function renderKillTimer(){
  if(!lsGet('servicemappe.killTimer'))lsSet('servicemappe.killTimer',String(Date.now()+10*3600000));
  function fmt(){var ms=(+lsGet('servicemappe.killTimer'))-Date.now();if(ms<0)ms=0;var h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),sec=Math.floor(ms%60000/1000);return h+' h '+(m<10?'0':'')+m+' min '+(sec<10?'0':'')+sec+' s'}
  if(_ktT){clearInterval(_ktT);_ktT=null}
  $('#app').innerHTML=lockShell('<h1>Gerät gesperrt</h1><p>Das Gerät ist zwischenzeitlich gesperrt.</p><p><span>Wieder frei in</span> <b id="ktLeft" class="notr">'+fmt()+'</b></p>');
  _ktT=setInterval(function(){var el=$('#ktLeft');if(!el){clearInterval(_ktT);_ktT=null;return}el.textContent=fmt()},1000);
}
async function renderLock(){
  closeDialog();if(_thTimer){clearInterval(_thTimer);_thTimer=null}
  if(!RESC_SKIP&&typeof WD!=='undefined'&&WD.lzRescueOpen&&WD.lzRescueOpen()&&!(WD.lzRescued&&WD.lzRescued())){
    $('#app').innerHTML=lockShell('<h1>Gerät läuft ab</h1><p>Dieses Gerät wurde zu lange nicht abgeglichen und wird in Kürze zurückgesetzt. Zum Behalten: als Admin anmelden und abgleichen – oder den Wiederherstellungsschlüssel eingeben.</p><div class="fld"><label class="lab" for="rescIn">Wiederherstellungsschlüssel bitte eingeben</label><input id="rescIn" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"></div><p class="err" id="rescErr" role="alert"></p><button class="btn primary wide" id="rescGo" data-act="rescue-go">Gerät behalten</button><div class="lockl"><button class="linkbtn" data-act="resc-login">Stattdessen anmelden</button></div><div class="lockl"><button class="linkbtn" data-act="rescue-data">Datenrückgewinnung</button></div>');
    return;
  }
  if(!RESC_SKIP&&lsGet('servicemappe.killed')==='1'){
    if(lsGet('servicemappe.killTimer')){renderKillTimer();return}
    var _kdef=lsGet('servicemappe.lastLogin')||ADMIN_LOGIN;
    $('#app').innerHTML=lockShell('<h1>Anmeldung</h1><p>Bitte anmelden.</p>'+txtField('fkName','Anmeldename',_kdef,'username')+pwField('fkPw','Passwort','current-password')+'<p class="err" id="fkErr" role="alert"></p><button class="btn primary wide" data-act="fake-unlock" id="lockBtn">Anmelden</button><div class="lockl"><button class="linkbtn" data-act="forgot">Passwort vergessen?</button></div>');
    return;
  }
  if(!(window.crypto&&crypto.subtle)){
    var apple=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&'ontouchend' in document);
    $('#app').innerHTML=lockShell('<h1>Nicht verfügbar</h1><p>'+(apple?
      'Auf iPad und iPhone lassen sich lokale HTML-Dateien in keinem Browser ausführen, auch nicht in Firefox, Brave oder Chrome. Bitte die Datei auf dem Android-Gerät öffnen.':
      'Dieser Browser erlaubt hier keine Verschlüsselung. Die Datei bitte in Brave, Chrome oder Firefox öffnen.')+'</p>');
    return;
  }
  var a2=await DB.get('meta','auth2'),legacy=a2?null:await DB.get('meta','auth'),inv=LOCK.invite,h,prefill='';
  if(inv){
    h='<h1>QR-Code gelesen</h1><p>Zum Verbinden mit eurem Team einmal das Admin-Passwort eingeben.</p>'+
      '<input type="hidden" id="lgName" value="'+esc(ADMIN_LOGIN)+'">'+
      pwField('pw','Admin-Passwort','current-password')+'<p class="err" id="lockErr" role="alert"></p>'+
      '<button class="btn primary wide" data-act="unlock" id="lockBtn">Als Admin anmelden</button>'+
      '<div class="lockl"><button class="linkbtn" data-act="invite-cancel">Abbrechen</button></div>';
  }else if(legacy){
    h='<h1>Daten übernehmen</h1><p>Dieses Gerät hat noch Daten aus einer früheren Version. Dein bisheriges Passwort übernimmt sie. Danach meldest du dich mit „Admin“ und demselben Passwort an.</p>'+
      '<input type="hidden" id="lgName" value="'+esc(USER_NAME)+'">'+
      pwField('pw','Bisheriges Passwort','current-password')+
      '<p class="err" id="lockErr" role="alert"></p><button class="btn primary wide" data-act="unlock" id="lockBtn">Übernehmen und anmelden</button>'+
      '<div class="lockl"><button class="linkbtn" data-act="wipe-ask">Stattdessen neu beginnen (Gerät zurücksetzen)</button></div>';
  }else if(!a2){
    var bn=browserName();
    if(LOCK.page==='add')h=lockAddHTML();
    else if(LOCK.page==='new')h=lockNewHTML();
    else if(LOCK.page==='update')h=lockUpdateHTML();
    else h='<h1>Gerät einrichten</h1>'+
      (LZSTATE.dataLost?'<div class="note warn" style="margin:0 0 12px"><b>Keine Daten gefunden.</b> Dieses Gerät war schon eingerichtet'+(LZSTATE.dataLost!==bn?' (im Browser „'+esc(LZSTATE.dataLost)+'“)':'')+', hier sind aber keine Daten. '+(LZSTATE.dataLost!==bn?'Bitte die App im Browser „'+esc(LZSTATE.dataLost)+'“ öffnen.':'Dieser Browser hat die Daten möglicherweise nicht behalten.')+' Daten zurückholen: «Aus Backup wiederherstellen» oder per Abgleich mit einem anderen Gerät.</div>':'')+
      '<p>Dieses Gerät ist noch leer.</p>'+oeffNeuTeamHTML()+'<p style="margin:16px 0 8px">Oder zu einem bestehenden Team:</p>'+lockLeerOptsHTML()+
      '<p class="err" id="lockErr" role="alert"></p>'+
      '<div class="lockl leerl">'+(isPC()?'':'<button class="linkbtn" data-act="invite-file">Einladung als Datei laden</button>')+'<button class="linkbtn" data-act="master-recover" id="lockBtn">Notfall mit Generalschlüssel</button></div>'+
      '<p class="hint" style="margin:14px 0 0">Jeder Browser und Speicherort hat eigene Daten. Aktueller Browser: <b>'+esc(bn)+'</b>.</p>';
  }else if(LOCK.page==='add'||LOCK.page==='update'){
    h=LOCK.page==='add'?lockAddHTML(true):lockUpdateHTML(true);
  }else if(LOCK.lehrling){
    var lu=(await metaUsers()).filter(function(u){return u.id===LOCK.lehrling})[0]||{name:'Lehrling'};
    h='<h1>Lehrling</h1><p>Anmeldung für '+esc(lu.name)+'. Passwort eingeben; alternativ geht das Admin-Passwort.</p>'+
      '<input type="hidden" id="lgName" value="'+esc(lu.name)+'">'+
      pwField('pw','Passwort','current-password')+'<p class="err" id="lockErr" role="alert"></p>'+
      '<button class="btn primary wide" data-act="unlock" id="lockBtn">Anmelden</button>'+
      '<div class="lockl"><button class="linkbtn" data-act="lehrling-back">Zurück zur normalen Anmeldung</button></div>';
  }else{
    var users=(await metaUsers()).filter(function(u){return (u.ok||u.role==='admin')&&!u.disabled});
    users.sort(function(x,y){return (x.role==='admin'?1:0)-(y.role==='admin'?1:0)||String(x.name).localeCompare(String(y.name),'de')});
    var last=lsGet('servicemappe.lastLogin')||'',lehr=users.filter(function(u){return u.role==='lehrling'});
    var pick=users;
    var def=(last&&pick.some(function(u){return normLogin(u.name)===normLogin(last)}))?last:(pick.filter(function(u){return u.role==='admin'})[0]?ADMIN_LOGIN:(pick[0]?pick[0].name:''));
    var nameField=pick.length>1?('<div class="fld"><label class="lab" for="lgName">Anmeldename</label><select id="lgName">'+pick.map(function(u){return '<option value="'+esc(u.name)+'"'+(normLogin(u.name)===normLogin(def)?' selected':'')+'>'+esc(u.role==='admin'&&u.anz?u.anz:u.name)+(u.role==='admin'?' · Admin':(u.kz?' · '+esc(u.kz):''))+'</option>'}).join('')+'</select></div>'):txtField('lgName','Anmeldename',def,'username');
    h=(LOCK.notice?'<div class="note gold" style="margin:0 0 16px">'+esc(LOCK.notice)+'</div>':'')+'<h1>Anmelden</h1>'+
      nameField+pwField('pw','Passwort','current-password')+
      '<p class="err" id="lockErr" role="alert"></p>'+
      '<button class="btn primary wide" data-act="unlock" id="lockBtn">Anmelden</button>'+
      '<div class="lockl"><button class="linkbtn" data-act="forgot">Passwort vergessen?</button></div>'+
      '<div class="lockopts" style="margin-top:14px">'+
        '<button class="lockopt slim" data-act="an-start"><span class="lo-ic">'+I.plus+'</span><b>Neuer Mitarbeiter</b></button>'+
        '<button class="lockopt gold slim" data-act="add-used-login"><span class="lo-ic">'+I.sync+'</span><b>Aus Backup wiederherstellen</b></button>'+
        '<button class="lockopt slim" data-act="reset-ask"><span class="lo-ic">'+I.trash+'</span><b>Gerät zurücksetzen</b></button>'+
      '</div>';
  }
  $('#app').innerHTML=lockShell(h);
  bindUpdFiles();
  var f=$('#lgName');if(f&&f.type!=='hidden'&&!f.value)f.focus();else{var g=$('#pw');if(g&&!(typeof SCHN!=='undefined'&&SCHN.ohne))g.focus()}
}
function lockBusy(on,label){var b=$('#lockBtn');if(!b)return;if(on){if(!b.dataset.label)b.dataset.label=b.textContent;b.textContent=label;b.disabled=true}else{b.textContent=b.dataset.label||b.textContent;b.disabled=false}}
function lockFail(t){var err=$('#lockErr');if(err)err.textContent=t;lockBusy(false);var p=$('#pw');if(p)p.select()}
async function doUnlock(){
  var inp=$('#pw'),pw=inp?inp.value:'',name=(($('#lgName')||{}).value||'').trim();
  if(!pw)return;
  if(Throttle.wait(name)){throttleCountdown('#lockErr','#lockBtn',name);return}
  lockBusy(true,'Wird geprüft …');
  try{
    if(LOCK.invite){await joinWithInvite(pw);return}
    var a2=await DB.get('meta','auth2');
    if(!a2){var legacy=await DB.get('meta','auth');if(legacy)await migrateLogin(name,pw,legacy);else await firstLogin(name,pw);return}
    var u=await metaUserByLogin(name),raw=null;
    if(u){try{raw=await Sec.unwrap(await Sec.kek(pw,u.salt,u.iter),u.wrap)}catch(e){raw=null}}
    if(!raw&&u&&u.role==='lehrling'){var adm=(await metaUsers()).filter(function(x){return x.role==='admin'&&!x.disabled})[0];
      if(adm){try{raw=await Sec.unwrap(await Sec.kek(pw,adm.salt,adm.iter),adm.wrap)}catch(e){raw=null}}}
    if(!raw){Throttle.fail(name);lockBusy(false);if(Throttle.wait(name)){throttleCountdown('#lockErr','#lockBtn',name)}else{lockFail('Benutzername oder Passwort falsch.')}return}
    if(!u.ok&&u.role!=='admin'){lockFail('Dieses Konto ist auf diesem Gerät noch nicht freigegeben. Der Admin meldet sich hier einmal an und gibt dich unter Admin → Mitarbeiter → Benutzer frei.');return}
    if(!u.ok){u.ok=true;await DB.write([{store:'meta',put:u}])}
    var priv=null;if(u.role==='admin'&&u.apk){try{priv=JSON.parse(TD.decode(await Sec.unwrap(await Sec.kek(pw,u.salt,u.iter),u.apk)))}catch(e){priv=null}}
    Throttle.ok(name);lsSet('servicemappe.lastLogin',u.name);
    await openSession(raw,u,pw,priv);
  }catch(e){console.error(e);lockFail('Anmelden fehlgeschlagen.')}
}
async function openSession(raw,u,pw,priv){
  await setKeys(raw);
  var a2=await DB.get('meta','auth2');
  await ASig.load(a2&&a2.apub,priv);
  Auth.user={id:u.id,name:u.name,email:u.email||'',role:u.role};
  try{lsSet('servicemappe.hb',browserName())}catch(e){}
  await afterUnlock();prefApply();await updAfterUnlock();
  if(LOCK.pending){var pend=LOCK.pending;LOCK.pending=null;for(var i=0;i<pend.length;i++){var r=pend[i];if(!rec(r.id)){Store.cases.set(r.id,r);await signUser(r);touch(r,{now:true})}}
    var st=Store.cases.get('settings');if(st&&!st.deleted&&!st.asig){await signSettings(st);touch(st,{now:true,meta:true})}
    await usersToMeta()}
  if(!isAdmin())ASig.dropPriv();
  else adminAutoSign();
  var force=u.role!=='admin'&&!!u.mustChange;  /* nur neue Benutzer mit Startpasswort; den Admin nie erzwingen */
  var next=function(){if(force)pwDialog({force:true,old:pw})};
  if(LOCK.codes){var cs=LOCK.codes;LOCK.codes=null;recoveryDialog(cs,'Die Konten sind eingerichtet.',next)}else next();
  Alarm.render();
}
/* Umstellung von Version 10/11: Daten neu verschlüsseln, Arbeitsprofil mit dem bisherigen Passwort und das Admin-Konto anlegen.
   Teamschlüssel und Admin-Signierschlüssel entstehen aus dem bisherigen Passwort, damit beide umgestellten Geräte zum selben Team gehören. */
async function migrateLogin(name,pw,legacy){
  name=name||USER_NAME;
  var oldKey=await Sec.localKey(pw,b64d(legacy.salt),legacy.iter||KDF_ITER),ok=false;
  try{ok=(await Sec.dec(oldKey,legacy.check))===CHECK_TEXT}catch(e){}
  if(!ok){Throttle.fail();lockFail('Das bisherige Passwort ist falsch.');return}
  lockBusy(true,'Daten werden umgestellt …');
  var raw=new Uint8Array(await Sec.bits(pw,TE.encode(SHARED_SALT),KDF_ITER)),team=await Sec.teamId(raw),k=await Sec.fromRaw(raw);
  var kp=await ASig.derive(pw);
  var all=await DB.all('cases'),ops=[];
  for(var i=0;i<all.length;i++){var r=all[i],c=null;if(!r||!r.id)continue;
    if(r.ct){try{c=JSON.parse(await Sec.dec(oldKey,r))}catch(e){c=null}}else if(SCHEMA[r.type]||KINDS[r.kind])c=r;
    if(c)ops.push({store:'cases',put:await Local.rec(c,k.key)})}
  var aid='u-admin-'+team,pid='u-'+team+'-p1',rcA=Sec.recoveryCode(),rcP=Sec.recoveryCode();
  var ma={k:'user:'+aid,id:aid,name:ADMIN_LOGIN,email:legacy.email||DEFAULT_EMAIL,role:'admin',ok:true,mustChange:false};
  Object.assign(ma,await Sec.newCred(pw,raw,kp),await Sec.newRecovery(rcA,raw,kp));
  var mp={k:'user:'+pid,id:pid,name:name,email:'',role:'user',ok:true,mustChange:false};
  Object.assign(mp,await Sec.newCred(pw,raw),await Sec.newRecovery(rcP,raw));
  ops.push({store:'meta',put:{k:'auth2',v:2,team:team,apub:{x:kp.x,y:kp.y},since:Date.now(),migrated:true}},{store:'meta',put:ma},{store:'meta',put:mp},{store:'meta',del:'auth'});
  await DB.write(ops);
  try{localStorage.removeItem('servicemappe.cases');localStorage.removeItem('servicemappe.mailAt')}catch(e){}
  LOCK.pending=[userRecFromMeta(ma,{apub:{x:kp.x,y:kp.y},email:legacy.email||DEFAULT_EMAIL}),userRecFromMeta(mp,{})];
  LOCK.codes=[{name:ADMIN_LOGIN,code:rcA},{name:name,code:rcP}];
  Throttle.ok();lsSet('servicemappe.lastLogin',name);
  await openSession(raw,mp,pw,kp);
}
function userRecFromMeta(m,extra){var r={id:m.id,kind:'benutzer',createdAt:Date.now(),name:m.name,email:m.email||'',role:m.role,disabled:false,sendMail:'',mail2:'',cred:credFields(m),mustChange:!!m.mustChange,createdOn:Dev.id()};for(var x in extra)r[x]=extra[x];return r}
/* Erstes Gerät eines neuen Teams: Admin mit Startpasswort */
async function firstLogin(name,pw,viaMaster,gsKey){
  var n=normLogin(name);
  if(!viaMaster&&(!(n==='admin'||n===DEFAULT_EMAIL)||!(await startPwOk(pw)))){Throttle.fail();
    lockFail('Auf diesem Gerät ist noch kein Konto eingerichtet. Das erste Gerät richtet der Admin mit dem Benutzernamen „Admin“ und dem Startpasswort ein. Für ein weiteres Gerät die Einladung vom Admin-Gerät laden oder fotografieren.');return}
  lockBusy(true,'Wird eingerichtet …');
  try{localStorage.removeItem('servicemappe.killed');localStorage.removeItem('servicemappe.killTimer')}catch(e){}
  var raw=rnd(32),team=await Sec.teamId(raw),k=await Sec.fromRaw(raw),kp=await ASig.generate(),legacy=await legacyCases(),ops=[];
  for(var i=0;i<legacy.length;i++)ops.push({store:'cases',put:await Local.rec(legacy[i],k.key)});
  var aid='u-admin-'+team,rc=Sec.recoveryCode(),ma={k:'user:'+aid,id:aid,name:ADMIN_LOGIN,email:DEFAULT_EMAIL,role:'admin',ok:true,mustChange:false,startPw:true};
  Object.assign(ma,await Sec.newCred(pw,raw,kp),await Sec.newRecovery(rc,raw,kp));
  if(gsKey){try{Object.assign(ma,await gBlob(gsKey,raw,kp))}catch(e){}}
  ops.push({store:'meta',put:{k:'auth2',v:2,team:team,apub:{x:kp.x,y:kp.y},since:Date.now()}},{store:'meta',put:ma});
  await DB.write(ops);
  try{localStorage.removeItem('servicemappe.cases')}catch(e){}
  LOCK.pending=[userRecFromMeta(ma,{apub:{x:kp.x,y:kp.y},email:DEFAULT_EMAIL})];LOCK.codes=[{name:ADMIN_LOGIN,code:rc}];
  Throttle.ok();lsSet('servicemappe.lastLogin',ADMIN_LOGIN);
  await openSession(raw,ma,pw,kp);
}
/* Weiteres Gerät: Einladung vom Admin-Gerät (enthält die verschlüsselten Anmeldedaten des Admins und seinen öffentlichen Schlüssel) */
function applyInviteText(txt){
  try{var s=String(txt||''),i=s.indexOf('SMPI1');if(i<0)throw 0;
    var o=JSON.parse(TD.decode(b64ud(s.slice(i+5).replace(/\s+/g,''))));
    if(!o||!o.t||!o.u||!o.u.wrap||!o.u.salt||!o.p)throw 0;
    LOCK.invite=o;renderLock();return true}
  catch(e){toast('Das ist kein gültiger Einladungs-Code dieser Anwendung');return false}
}
async function inviteScan(){
  var txt=await Scan.open('QR-Code fotografieren','Den QR-Code auf dem Admin-Gerät fotografieren (Admin › Abgleich & Geräte › «QR-Code zeigen»).',['SMPI1']);
  if(!txt)return;applyInviteText(txt);
}
/* Einladung aus Datei laden (funktioniert ohne Kamera, auch bei lokal geöffneter Datei) */
function inviteFromFile(){
  var inp=document.createElement('input');inp.type='file';inp.accept='.txt,text/plain';inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];inp.remove();if(!f)return;
    var r=new FileReader();r.onload=function(){applyInviteText(r.result)};r.onerror=function(){toast('Die Datei liess sich nicht lesen')};r.readAsText(f)});
  inp.click();
}
/* Einladung als Datei speichern (Admin) */
async function inviteSaveFile(){
  if(!isAdmin())return;
  try{var code=await inviteCode();var ok=await saveFile(fnJoin('Einladung',fnS())+'.txt',code,'text/plain');
    if(ok){audit('Einladung als Datei gespeichert');toast('Einladungs-Datei gespeichert. An das neue Gerät senden (Quick Share, Bluetooth oder Mail).')}
  }catch(e){toast('Die Einladung liess sich nicht erzeugen')}
}
async function joinWithInvite(pw){
  var o=LOCK.invite,u=o.u,raw=null,priv=null;
  try{var kk=await Sec.kek(pw,u.salt,u.iter);raw=await Sec.unwrap(kk,u.wrap);priv=JSON.parse(TD.decode(await Sec.unwrap(kk,u.apk)))}catch(e){raw=null}
  if(!raw){Throttle.fail();lockFail('Passwort falsch.');return}
  if((await Sec.teamId(raw))!==o.t||!ASig.matches(priv,o.p)){lockFail('Die Einladung passt nicht zum Passwort. Bitte einen neuen Code anzeigen lassen.');return}
  var mu={k:'user:'+u.id,id:u.id,name:u.name||ADMIN_LOGIN,email:u.email||'',role:'admin',ok:true,mustChange:false};Object.assign(mu,credFields(u));
  await DB.write([{store:'meta',put:{k:'auth2',v:2,team:o.t,apub:o.p,since:Date.now(),joined:true}},{store:'meta',put:mu}]);
  if(o.dev)try{SyncLog.know(o.dev)}catch(e){}
  LOCK.invite=null;Throttle.ok();lsSet('servicemappe.lastLogin',mu.name);
  await openSession(raw,mu,pw,priv);
  setTimeout(function(){openDialog('<h2>Gerät eingerichtet</h2><p>'+(srvBereit()?'Die Daten kommen jetzt über den Server hierher: Kunden, Aufträge und Benutzer. ':'Jetzt den Abgleich mit dem Admin-Gerät machen, damit alle Kunden, Aufträge und Benutzer hierher kommen. ')+'Danach unter Admin → Mitarbeiter → Benutzer die Personen für dieses Gerät freigeben («Hier freigeben»).</p>'+
    '<div class="fld"><label class="lab" for="devNameIn">Name dieses Geräts</label><input id="devNameIn" value="'+esc(Dev.name())+'" placeholder="z. B. Tablet Werkstatt"></div>'+
    (srvBereit()?'<div class="foot"><button class="btn primary" data-act="dev-name-save">Speichern</button></div>':'<div class="foot"><button class="btn" data-act="dev-name-save">Später</button><button class="btn primary" data-act="dev-name-sync">Speichern und abgleichen</button></div>'),{center:true})},400);
}
async function inviteCode(){
  var a2=await DB.get('meta','auth2'),u=await DB.get('meta','user:'+Auth.user.id);
  return 'SMPI1'+b64ue(TE.encode(JSON.stringify({v:2,t:a2.team,p:a2.apub,dev:Dev.info(),u:{id:u.id,name:u.name,email:u.email,role:'admin',salt:u.salt,iter:u.iter,wrap:u.wrap,apk:u.apk,pwAt:u.pwAt||0}})));
}
async function inviteDialog(){
  if(!isAdmin())return;
  var code=await inviteCode();
  openDialog('<h2>Neuer Mitarbeiter einrichten</h2>'+
    '<p>'+uiSatz('Empfohlen: über eine *Datei* — funktioniert auch ohne Kamera (z. B. am Computer oder bei lokal geöffneter Datei).')+'</p>'+
    '<div class="menu"><button data-act="invite-save-file">'+I.share+'<div>Einladung als Datei<span>Einladung_….txt speichern und ans neue Gerät senden (Quick Share, Bluetooth, Mail). Dort beim Start: Importieren / Mitarbeiter aufsetzen → Neuer Mitarbeiter einrichten → Einladung aus Datei laden.</span></div></button>'+
    '<button data-act="invite-scan">'+I.camera+'<div>QR-Code fotografieren<span>Der Fotoapparat öffnet sich. Den Einladungs-QR eines anderen Geräts fotografieren.</span></div></button></div>'+
    '<details class="qshelp"><summary>Alternative: per QR-Code (Foto)</summary><ol class="howto"><li>Auf dem neuen Gerät „Importieren / Mitarbeiter aufsetzen → Neuer Mitarbeiter einrichten → Einladung fotografieren“ antippen.</li><li>Diesen Code mit dem Fotoapparat fotografieren.</li></ol><div class="qr" id="qrBox"></div></details>'+
    '<p class="hint" style="margin-top:10px">'+(srvBereit()?'Auf dem neuen Gerät einmal als Admin anmelden. Die Einladung enthält den Server-Zugang, die Daten kommen dann von selbst.':'Auf dem neuen Gerät als Admin anmelden und abgleichen.')+qh('Auf dem neuen Gerät mit dem Admin-Passwort anmelden und abgleichen, dann unter Admin → Mitarbeiter → Benutzer die Personen freigeben. Den Code vertraulich behandeln.')+'</p>'+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Fertig</button></div>');
  drawQR($('#qrBox'),code);audit('Einladungs-Code für ein weiteres Gerät angezeigt');
}
async function afterUnlock(){
  Store.cases.clear();Hold.reset();LF.leeren();
  var bad=[],legacy=[];await datStart();
  await DB.jeder('cases',async function(zz){
    var klar=await Promise.all(zz.map(function(r){return r&&r.ct?Sec.dec(Sec.key,r).then(function(t){return t},function(){return null}):null}));
    for(var i=0;i<zz.length;i++){var r=zz[i];if(!r||!r.id)continue;
      if(r.ct){try{var c=JSON.parse(klar[i]);klar[i]=null;
          if(c&&c.id&&(KINDS[c.kind]||SCHEMA[c.type]||c.deleted)){miZeilen(c);Store.cases.set(c.id,c)}else if(c&&c.kind==='_hold')Hold.load(c);else if(c&&c.id&&typeof c.kind==='string'&&c.kind&&c.kind.charAt(0)!=='_')Hold.mem(c);else continue;
          LF.laden(r,c);
          if(r.ct.length>60000&&DAT_ORTE[c.kind]&&DAT.an&&c.kind!=='bilbeleg'){await datAuslagern(c);legacy.push(c)}}catch(e){bad.push(r.id)}}
      else if(SCHEMA[r.type]||KINDS[r.kind]){Store.cases.set(r.id,r);legacy.push(r)}}});
  DAT.schlecht=bad.length;LF.start();
  legacy.forEach(function(c){Local.put(c)});await Local.notholen();
  var mig=migrateOld();telMigrateAll();
  if(isAdmin())try{feiertageEnsure()}catch(e){}
  Auth.unlocked=true;Auth.last=Date.now();
  await selfRecord();await usersToMeta();
  if(isAdmin()&&ASig.priv){try{await WD.issue()}catch(e){}}
  try{if(await WD.check(false)){await lockApp('Dieses Gerät wurde wegen fehlendem Abgleich zurückgesetzt.');return}}catch(e){}
  S.view='home';S.tab=startReiter();S.stack=[];histInit();render();try{WD.renderWarn()}catch(e){}
  if(mig)toast(mig+(mig===1?' bisheriger Fall wurde':' bisherige Fälle wurden')+' in Kunden, Aufträge und Servicegänge übernommen.');
  if(bad.length)kaputtHinweis(bad.length);
  try{backupReminder()}catch(e){}
  try{Compat.boot()}catch(e){}
  setTimeout(function(){exbCheck(true)},3500);
}
/* Benutzer-Datensätze (werden abgeglichen) und Anmeldedaten auf dem Gerät aktuell halten */
function benutzer(){return recs('benutzer').sort(function(x,y){return (x.role==='admin'?1:0)-(y.role==='admin'?1:0)||String(x.name).localeCompare(String(y.name),'de')})}
function meRec(){return Auth.user?rec(Auth.user.id):null}
async function selfRecord(){
  var u=await DB.get('meta','user:'+Auth.user.id);if(!u)return;
  var r=Store.cases.get(u.id);
  if(!r||r.deleted){return}
  var c=r.cred||{};
  if((u.pwAt||0)>(c.pwAt||0)){r.cred=credFields(u);r.mustChange=!!u.mustChange;if(r.role==='admin'){if(ASig.priv)await signUser(r)}touch(r,{now:true})}
  Auth.user.name=r.name||Auth.user.name;Auth.user.email=r.email||Auth.user.email;Auth.user.sendMail=r.sendMail||'';
}
var u2mT=null;function usersToMetaSoon(){clearTimeout(u2mT);u2mT=setTimeout(function(){usersToMeta()},300)}
async function usersToMeta(){
  if(!Auth.unlocked)return;
  var metas=await metaUsers(),byId={},ops=[];metas.forEach(function(m){byId[m.id]=m});
  Store.cases.forEach(function(r){
    if(r.kind!=='benutzer')return;
    var m=byId[r.id];
    if(r.deleted){if(m&&!(Auth.user&&Auth.user.id===r.id))ops.push({store:'meta',del:'user:'+r.id});return}
    var c=r.cred||{};if(!c.wrap)return;
    var nm={k:'user:'+r.id,id:r.id,name:r.name,email:r.email||'',role:r.role,ok:m?!!m.ok:(r.createdOn===Dev.id()),mustChange:!!r.mustChange,disabled:!!r.disabled,kz:userKz(r),anz:userAnzeige(r)};
    if(m&&(m.pwAt||0)>(c.pwAt||0))Object.assign(nm,credFields(m));else Object.assign(nm,credFields(c));
    if(m&&m.startPw&&(nm.pwAt||0)===(m.pwAt||0))nm.startPw=true;
    if(!m||JSON.stringify(m)!==JSON.stringify(nm))ops.push({store:'meta',put:nm});
  });
  if(ops.length){try{await DB.write(ops)}catch(e){console.error(e)}}
  if(Auth.user){var me=Store.cases.get(Auth.user.id);if(me&&me.deleted){lockApp('Dein Konto wurde vom Admin entfernt.');return}
    if(me){Auth.user.name=me.name;Auth.user.sendMail=me.sendMail||'';if(me.disabled){lockApp('Dein Konto wurde vom Admin gesperrt.');return}}}
}
async function lockApp(reason){
  if(!Auth.unlocked)return;
  try{if(BILK.k1)await bilFlush()}catch(e){}if(!Auth.unlocked)return;
  try{clearTimeout(u2mT);await usersToMeta()}catch(e){}   /* ausstehende Konto-Daten (Passwort/Code) vor dem Sperren sichern */
  Auth.unlocked=false;
  closeDialog();Scan.cancel();if(Sig.who)Sig.close();try{QRS.stop()}catch(e){}
  $('#app').innerHTML='';var lzb=document.getElementById('lzBar');if(lzb)lzb.remove();
  try{await Local.flushAll();if(Local.offen.size)await Local.notlegen()}catch(e){}
  Local.offen.clear();Local.stoer=null;spBalken();LF.leeren();DAT.an=false;DAT.da.clear();DAT.merk.clear();DAT.mn=0;DAT.url.forEach(function(u){URL.revokeObjectURL(u)});DAT.url.clear();
  Store.cases.clear();Hold.reset();Sec.key=Sec.syncKey=Sec.expKey=Sec.teamRaw=null;ASig.dropPriv();bilLockAll();Auth.user=null;LOCK.lehrling=null;S.view='home';S.stack=[];
  await renderLock();
  if(reason)toast(reason);
}
/* Passwort vergessen: mit dem Wiederherstellungscode ein neues Passwort setzen */
function forgotDialog(){
  var nm=($('#lgName')&&$('#lgName').value)||lsGet('servicemappe.lastLogin')||'';
  openDialog('<h2>Passwort vergessen</h2><p>Mit deinem Wiederherstellungscode setzt du hier selbst ein neues Passwort. Den Code hast du beim Einrichten des Kontos erhalten. Kein Code zur Hand? Dann setzt der Admin dein Passwort unter Admin → Mitarbeiter → Benutzer zurück.</p>'+
    txtField('rcName','Benutzername',nm,'username')+'<div class="fld"><label class="lab" for="rcCode">Wiederherstellungscode</label><input id="rcCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div>'+
    pwField('rcPw1','Neues Passwort','new-password')+pwField('rcPw2','Neues Passwort wiederholen','new-password')+pwRulesHTML('rcRules')+
    '<p class="err" id="rcErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="recover-go" id="rcGo">Passwort zurücksetzen</button></div>'+
    '<details class="lastresort"><summary>Kein Code?</summary><p class="hint">Admin: mit Generalschlüssel und Wiederherstellungsschlüssel des Inhabers ein neues Admin-Passwort setzen.</p><button class="btn" data-act="master-recover">'+I.key+'Notfall mit Generalschlüssel</button>'+
    '<p class="hint" style="margin-top:12px">Sonst setzt der Admin das Passwort zurück. Letzter Ausweg: das Gerät zurücksetzen.'+qh('Das löscht alles auf diesem Gerät. Danach kommt es mit einem Backup oder dem QR-Code vom Admin-Gerät zurück zum Team; der Abgleich bringt die Daten.')+'</p><button class="btn danger" data-act="reset-ask">Gerät zurücksetzen</button></details>',{center:true});
}
async function recoverGo(){
  var nm=$('#rcName').value.trim(),code=Sec.normCode($('#rcCode').value),p1=$('#rcPw1').value,p2=$('#rcPw2').value,err=$('#rcErr'),btn=$('#rcGo');
  if(Throttle.wait(nm)){throttleCountdown('#rcErr','#rcGo',nm);return}
  if(!pwOkRules(p1)){err.textContent='Das neue Passwort erfüllt die Regeln noch nicht.';return}
  if(p1!==p2){err.textContent='Die beiden Passwörter stimmen nicht überein.';return}
  btn.disabled=true;
  try{
    var u=await metaUserByLogin(nm),raw=null,priv=null;
    if(u&&u.rwrap){try{var rk=await Sec.kek(code,u.rsalt,u.riter);raw=await Sec.unwrap(rk,u.rwrap);if(u.apr)priv=JSON.parse(TD.decode(await Sec.unwrap(rk,u.apr)))}catch(e){raw=null}}
    if(!raw){Throttle.fail(nm);if(Throttle.wait(nm)){throttleCountdown('#rcErr','#rcGo',nm)}else{err.textContent='Benutzername oder Code falsch.';btn.disabled=false}return}
    if(!u.ok&&u.role!=='admin'){err.textContent='Dieses Konto ist auf diesem Gerät noch nicht freigegeben.';btn.disabled=false;return}
    var rc=Sec.recoveryCode();Object.assign(u,await Sec.newCred(p1,raw,priv),await Sec.newRecovery(rc,raw,priv));u.mustChange=false;u.ok=true;delete u.startPw;
    await DB.write([{store:'meta',put:u}]);Throttle.ok(nm);lsSet('servicemappe.lastLogin',u.name);closeDialog();
    LOCK.codes=[{name:u.name,code:rc}];await openSession(raw,u,p1,priv);audit('Passwort mit Wiederherstellungscode zurückgesetzt');toast('Neues Passwort gesetzt');
  }catch(e){console.error(e);err.textContent='Das hat nicht geklappt.';btn.disabled=false}
}
function wipeAsk(){
  openDialog('<h2>Wirklich zurücksetzen?</h2><p>Alle Kunden, Aufträge, Unterschriften, Benutzer und Einstellungen auf diesem Gerät werden gelöscht. Das lässt sich nicht rückgängig machen.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary danger-fill" data-act="wipe">Alles löschen</button></div>',{center:true});
}
async function wipeAll(){
  try{QRS.stop()}catch(e){}
  try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){}
  Object.keys(localStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0&&['servicemappe.theme','servicemappe.bg','servicemappe.devId','servicemappe.devName','servicemappe.lockMin','servicemappe.sigRot','servicemappe.sigRotL'].indexOf(k)<0){try{localStorage.removeItem(k)}catch(e){}}});
  LOCK.invite=null;closeDialog();await renderLock();toast('Alle Daten auf diesem Gerät gelöscht');
}
/* Generalschlüssel hinterlegen: speichert den Generalschlüssel verschlüsselt im Admin-Konto (wandert per Abgleich auf alle Geräte).
   Ohne Hinterlegung würde „Frisch aufsetzen“ mit dem Generalschlüssel ein Gerät mit Konto löschen und neu einrichten. */
function ghDialog(){if(!(Auth.unlocked&&isAdmin()))return;
  openDialog('<h2>Generalschlüssel hinterlegen</h2><p>Speichert den Generalschlüssel verschlüsselt im Admin-Konto. Danach setzt «Notfall mit Generalschlüssel» (Anmeldeseite › «Passwort vergessen?») auf jedem Gerät des Teams das Admin-Passwort neu, ohne Daten zu löschen. Ohne Hinterlegung lässt sich der Admin mit dem Generalschlüssel nicht übernehmen. Nach dem Hinterlegen mit allen Geräten abgleichen.</p>'+
    '<div class="fld"><label class="lab" for="ghKey">Generalschlüssel</label><input id="ghKey" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div>'+
    '<p class="err" id="ghErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="gh-go" id="ghGo">Hinterlegen</button></div>',{center:true})}
async function ghGo(){
  var k=($('#ghKey')||{}).value,err=$('#ghErr');if(!(Auth.unlocked&&isAdmin()))return;
  if(!(await masterKeyOk(k))){if(err)err.textContent='Der Generalschlüssel stimmt nicht.';return}
  if(!Sec.teamRaw||!ASig.privJwk){if(err)err.textContent='Bitte als Admin neu anmelden und nochmals versuchen.';return}
  var gs=String(k).toUpperCase().replace(/[^A-Z0-9]/g,''),blob=await gBlob(gs,Sec.teamRaw,ASig.privJwk);
  var u=await metaUserByLogin(ADMIN_LOGIN);if(!u){u=(await metaUsers()).filter(function(x){return x.role==='admin'})[0]}
  if(!u){if(err)err.textContent='Admin-Konto nicht gefunden.';return}
  Object.assign(u,blob);await DB.write([{store:'meta',put:u}]);
  var r=rec(u.id);if(r){r.cred=Object.assign({},r.cred||{},blob);touch(r,{now:true})}
  try{audit('Generalschlüssel hinterlegt')}catch(e){}
  closeDialog();toast('Generalschlüssel hinterlegt. Jetzt mit allen Geräten abgleichen.');
}
/* Wiederherstellungscodes anzeigen (nur einmal) */
function recoveryDialog(codes,why,next){
  var txt=codes.map(function(c){return c.name+': '+c.code}).join('\n');
  var body='Wiederherstellungscode(s) für David’s APP\n\n'+txt+'\nErstellt: '+fmtStamp(Date.now())+'\n\nMit dem Code lässt sich auf dem Anmeldebildschirm unter „Passwort vergessen?“ ein neues Passwort setzen. Es gilt immer nur der neueste Code pro Konto. Diese Mail gut schützen oder löschen, sobald die Codes an einem sicheren Ort notiert sind.';
  var to='';   /* Empfänger leer lassen; der Admin trägt sie bei Bedarf selbst ein */
  var href='mailto:'+to+'?subject='+encodeURIComponent('David’s APP – Wiederherstellungscode')+'&body='+encodeURIComponent(body.replace(/\n/g,'\r\n'));
  openDialog('<h2>Wiederherstellungscode'+(codes.length>1?'s':'')+'</h2><p>'+esc(why||'')+' Mit dem Code setzt die betreffende Person ein vergessenes Passwort selbst zurück. Er wird nur jetzt angezeigt. Bitte sicher aufbewahren, z. B. ausgedruckt im Büro oder in einem Passwort-Manager.</p>'+
    codes.map(function(c){return '<div class="rcode"><small>'+esc(c.name)+'</small>'+esc(c.code)+'</div>'}).join('')+
    '<div class="foot"><button class="btn" id="rcCopy">Kopieren</button><a class="btn" href="'+esc(href)+'" id="rcMail">'+I.mail+'Per E-Mail an mich</a><button class="btn primary" id="rcOk">Ist gesichert</button></div>',{center:true,modal:true});
  $('#rcCopy').addEventListener('click',function(){try{navigator.clipboard.writeText(txt).then(function(){toast('Kopiert')}).catch(function(){toast('Bitte abschreiben')})}catch(e){}});
  $('#rcOk').addEventListener('click',function(){closeDialog();if(next)next()});
}
async function recoveryNew(){
  var pw=await askPassword('Neuer Wiederherstellungscode','Der bisherige Code wird damit ungültig. Zur Bestätigung dein Passwort eingeben.','Code erstellen');
  if(!pw)return;if(!(await pwOk(pw))){toast('Passwort falsch');return}
  var u=await DB.get('meta','user:'+Auth.user.id),rc=Sec.recoveryCode();Object.assign(u,await Sec.newRecovery(rc,Sec.teamRaw,isAdmin()?ASig.privJwk:null));u.pwAt=Math.max((u.pwAt||0)+1,Date.now());
  await DB.write([{store:'meta',put:u}]);var r=Store.cases.get(u.id);if(r){r.cred=credFields(u);if(r.role==='admin')await signUser(r);touch(r,{now:true})}
  audit('Neuer Wiederherstellungscode erstellt');recoveryDialog([{name:u.name,code:rc}],'Neuer Code erstellt.')
}
/* Passwort ändern (eigenes Konto) */
var PWC={old:null};
function pwDialog(o){o=o||{};PWC.old=o.old||null;
  openDialog('<h2>'+(o.force?'Neues Passwort festlegen':'Passwort ändern')+'</h2><p>'+(o.force?'Bitte jetzt ein eigenes Passwort festlegen. ':'')+esc(PW_REGELN)+' Auf den anderen Geräten gilt das neue Passwort nach dem nächsten Abgleich.</p>'+
    (PWC.old?'':pwField('pwOld','Aktuelles Passwort','current-password'))+pwField('pwN1','Neues Passwort','new-password')+pwField('pwN2','Neues Passwort wiederholen','new-password')+pwRulesHTML()+
    '<p class="err" id="pwErr" role="alert"></p><div class="foot">'+(o.force?'':'<button class="btn" data-act="dlg-close">Abbrechen</button>')+'<button class="btn primary" data-act="pw-save" id="pwSave">Passwort speichern</button></div>',{center:true,modal:!!o.force});
  var f=$(PWC.old?'#pwN1':'#pwOld');if(f)f.focus();
}
async function savePw(){
  var o=PWC.old!=null?PWC.old:$('#pwOld').value,a=$('#pwN1').value,b=$('#pwN2').value,err=$('#pwErr'),btn=$('#pwSave');
  if(!pwOkRules(a)){err.textContent='Das neue Passwort erfüllt die Regeln noch nicht.';return}
  if(a!==b){err.textContent='Die neuen Passwörter stimmen nicht überein.';return}
  if(a===o){err.textContent='Bitte ein anderes Passwort als bisher wählen.';return}
  btn.disabled=true;btn.textContent='Wird gespeichert …';
  try{
    if(!(await pwOk(o))){err.textContent='Das aktuelle Passwort ist falsch.';btn.disabled=false;btn.textContent='Passwort speichern';return}
    var u=await DB.get('meta','user:'+Auth.user.id);Object.assign(u,await Sec.newCred(a,Sec.teamRaw,isAdmin()?ASig.privJwk:null));u.mustChange=false;delete u.startPw;
    await DB.write([{store:'meta',put:u}]);
    var r=Store.cases.get(u.id);if(r&&!r.deleted){r.cred=credFields(u);r.mustChange=false;if(r.role==='admin')await signUser(r);touch(r,{now:true})}
    PWC.old=null;audit('Passwort geändert');closeDialog();toast('Passwort geändert');refreshView();
  }catch(e){console.error(e);err.textContent='Ändern fehlgeschlagen.';btn.disabled=false;btn.textContent='Passwort speichern'}
}
async function pwOk(pw){try{var u=await DB.get('meta','user:'+Auth.user.id);await Sec.unwrap(await Sec.kek(pw,u.salt,u.iter),u.wrap);return true}catch(e){return false}}
/* Admin-Aktionen mit Passwortbestätigung (Export, Import, Löschen) */
async function adminStep(title,text,okLabel,fn){
  if(!isAdmin()){toast('Nur für den Admin');return}
  var pw=await askPassword(title,text+' Zur Bestätigung das Admin-Passwort eingeben.',okLabel);
  if(!pw)return;
  if(!(await pwOk(pw))){toast('Passwort falsch. Nichts ausgeführt.');return}
  fn();
}
async function loeschenMitPasswort(list){
  var n=list.length;if(!n||!isAdmin())return false;
  var frist=0;list.forEach(function(a){var f=auftFristBis(a);if(f>frist)frist=f});
  var warn=frist>Date.now()?'ACHTUNG: Die Aufbewahrungsfrist von '+AUFB_JAHRE+' Jahren läuft noch bis '+fmtDate(isoOf(frist))+' (gesetzlich mindestens 10 Jahre, OR 958f). ':'';
  var pw=await askPassword(n===1?'Auftrag endgültig löschen':'Aufträge endgültig löschen ('+n+')',warn+(n===1?'Der Auftrag wird':'Die Aufträge werden')+' mit allen Servicegängen, Dokumenten, Rechnungen und Unterschriften auf allen Geräten gelöscht. Die Kunden bleiben erhalten. Zur Bestätigung das Admin-Passwort eingeben.','Löschen');
  if(!pw)return false;
  if(!(await pwOk(pw))){toast('Passwort falsch. Nichts gelöscht.');return false}
  for(var i=0;i<list.length;i++){var a=list[i];einsaetzeOf(a).forEach(delRec);await adminDel(a)}
  audit((n===1?'Auftrag':n+' Aufträge')+' endgültig gelöscht: '+list.map(function(a){return a.nr||a.id.slice(-5)}).join(', '));
  toast(n===1?'Auftrag gelöscht':n+' Aufträge gelöscht');return true;
}
function askPassword(title,text,okLabel){
  return new Promise(function(resolve){
    openDialog('<h2>'+esc(title)+'</h2><p>'+esc(text)+'</p>'+pwField('pwAsk','Passwort','off')+
      '<div class="foot"><button class="btn" id="askNo">Abbrechen</button><button class="btn primary'+(okLabel==='Löschen'?' danger-fill':'')+'" id="askOk">'+esc(okLabel||'Weiter')+'</button></div>',{center:true});
    var done=function(v){closeDialog();resolve(v)};
    $('#askNo').addEventListener('click',function(){done(null)});
    $('#askOk').addEventListener('click',function(){done($('#pwAsk').value||null)});
    $('#pwAsk').addEventListener('keydown',function(e){if(e.key==='Enter')done($('#pwAsk').value||null)});
    $('#pwAsk').focus();
  });
}
/* Protokoll der Admin- und Sicherheitsaktionen (wird abgeglichen) */
function audit(t){if(!Auth.user)return;var r=Store.cases.get('protokoll');if(!r||r.deleted){r={id:'protokoll',kind:'protokoll',createdAt:Date.now(),items:[]};Store.cases.set('protokoll',r)}
  r.items=(r.items||[]).concat([{at:Date.now(),by:Auth.user.name,t:String(t).slice(0,300),dev:Dev.name()}]).slice(-500);touch(r,{now:true})}
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.id)return;
  if(t.id==='pwN1')pwRulesLive(t,'pwRules');else if(t.id==='rcPw1')pwRulesLive(t,'rcRules');else if(t.id==='nuPw')pwRulesLive(t,'nuRules');else if(t.id==='rsPw')pwRulesLive(t,'rsRules');else if(t.id==='mkPw')pwRulesLive(t,'mkRules');else if(t.id==='pwA1')pwRulesLive(t,'lgRules')});

/* ---------- Admin-Signatur (ECDSA P-256) ----------
   Der öffentliche Schlüssel des Admins ist auf jedem Gerät fest hinterlegt (beim Einrichten, bei der Umstellung oder per Einladung).
   Nur wer das Admin-Passwort kennt, kann den privaten Schlüssel entschlüsseln und damit unterschreiben. Eine veränderte App
   kann darum keine gültigen Admin-Entscheide erzeugen; die anderen Geräte weisen sie zurück und warnen rot. */
var P256={p:BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),n:BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
  G:[BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')]};
function p256mod(a,m){a%=m;return a<BigInt(0)?a+m:a}
function p256inv(a,m){var t=BigInt(0),nt=BigInt(1),r=m,nr=p256mod(a,m),q,x;while(nr!==BigInt(0)){q=r/nr;x=t-q*nt;t=nt;nt=x;x=r-q*nr;r=nr;nr=x}return p256mod(t,m)}
function p256add(A,B){if(!A)return B;if(!B)return A;var p=P256.p,l;
  if(A[0]===B[0]){if(p256mod(A[1]+B[1],p)===BigInt(0))return null;l=p256mod((BigInt(3)*A[0]*A[0]-BigInt(3))*p256inv(BigInt(2)*A[1],p),p)}
  else l=p256mod((B[1]-A[1])*p256inv(B[0]-A[0],p),p);
  var x=p256mod(l*l-A[0]-B[0],p);return [x,p256mod(l*(A[0]-x)-A[1],p)]}
function p256mul(k,P){var R=null,A=P;while(k>BigInt(0)){if(k&BigInt(1))R=p256add(R,A);A=p256add(A,A);k>>=BigInt(1)}return R}
function bytesToBig(u8){var h='';for(var i=0;i<u8.length;i++)h+=(u8[i]<16?'0':'')+u8[i].toString(16);return BigInt('0x'+(h||'0'))}
function big2b64(n){var h=n.toString(16);while(h.length<64)h='0'+h;var u=new Uint8Array(32);for(var i=0;i<32;i++)u[i]=parseInt(h.substr(i*2,2),16);return b64ue(u)}
function b64toBig(s){return bytesToBig(b64ud(s))}
var ASig={pub:null,pubJ:null,priv:null,privJwk:null,
  algo:{name:'ECDSA',namedCurve:'P-256'},
  load:async function(pubJ,privJ){
    this.pubJ=pubJ||null;this.pub=null;this.priv=null;this.privJwk=null;
    if(pubJ)this.pub=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:pubJ.x,y:pubJ.y,ext:true},this.algo,false,['verify']);
    if(privJ&&pubJ&&privJ.x===pubJ.x&&privJ.y===pubJ.y){this.privJwk=privJ;this.priv=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:privJ.x,y:privJ.y,d:privJ.d,ext:true},this.algo,false,['sign'])}
  },
  dropPriv:function(){this.priv=null;this.privJwk=null},
  matches:function(privJ,pubJ){if(!privJ||!pubJ||privJ.x!==pubJ.x||privJ.y!==pubJ.y)return false;try{var Q=p256mul(b64toBig(privJ.d),P256.G);return big2b64(Q[0])===pubJ.x&&big2b64(Q[1])===pubJ.y}catch(e){return false}},
  /* Bei der Umstellung: aus dem bisherigen Passwort abgeleitet, damit beide umgestellten Geräte denselben Admin-Schlüssel haben */
  derive:async function(pw){var seed=new Uint8Array(await Sec.bits(pw,TE.encode('servicemappe-admin-signatur/v1'),KDF_ITER));var d=p256mod(bytesToBig(seed),P256.n-BigInt(1))+BigInt(1),Q=p256mul(d,P256.G);return {x:big2b64(Q[0]),y:big2b64(Q[1]),d:big2b64(d)}},
  generate:async function(){var k=await crypto.subtle.generateKey(this.algo,true,['sign','verify']);var j=await crypto.subtle.exportKey('jwk',k.privateKey);return {x:j.x,y:j.y,d:j.d}},
  sign:async function(str){if(!this.priv)throw new Error('nur Admin');return b64e(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},this.priv,TE.encode(str)))},
  verify:async function(str,sig){if(!this.pub||!sig)return false;try{return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},this.pub,b64d(sig),TE.encode(str))}catch(e){return false}}
};
/* Was der Admin unterschreibt */
var KFIELDS=['anrede','vorname','nachname','firma','strasse','plz','ort','mobil','festnetz','email','kundenNr','sprache'];
var ADMIN_SET=['mwst','zeitWoche','zeitFerien','firma','unterzeichner','kStrasse','kHausnr','kPlz','kOrt','telefon','antwortMail','web','adresse2','iban','uid','primaryDeviceId','primaryDeviceName','partnerZeile','docLogo'];
function canonUser(r){var a=['benutzer',r.id,r.name||'',r.role||'',!!r.disabled];
  if(r.role==='admin'){var c=r.cred||{};a.push(c.salt||'',c.iter||0,(c.wrap&&c.wrap.ct)||'',c.pwAt||0,c.rsalt||'',(c.rwrap&&c.rwrap.ct)||'',(c.apk&&c.apk.ct)||'',(r.apub&&r.apub.x)||'',(r.apub&&r.apub.y)||'')}
  return JSON.stringify(a)}
function canonKunde(k){return JSON.stringify(['kunde',k.id].concat(KFIELDS.map(function(f){return String(k[f]==null?'':k[f])})))}
function canonDel(r){return JSON.stringify(['del',r.kind||'',r.id,r.updatedAt||0])}
function canonFg(a){var f=a.freigabe||{};return JSON.stringify(['fg',a.id,f.st||'',f.at||0,f.grund||''])}
function canonSet(s){var v=(s&&s.v)||{};return JSON.stringify(['set'].concat(ADMIN_SET.map(function(k){var x=v[k];return x==null?'':String(x)})))}
async function signUser(r){if(ASig.priv)r.asig=await ASig.sign(canonUser(r))}
async function signKunde(k){if(ASig.priv)k.asig=await ASig.sign(canonKunde(k))}
async function signSettings(s){if(ASig.priv)s.asig=await ASig.sign(canonSet(s))}
async function signFg(a){if(ASig.priv&&a.freigabe)a.freigabe.sig=await ASig.sign(canonFg(a))}
/* Löschen durch den Admin: unterschriebener Löschvermerk, wird abgeglichen */
async function adminDel(r){var t={id:r.id,kind:r.kind,deleted:true,updatedAt:Math.max(Date.now(),(r.updatedAt||0)+1)};if(ASig.priv)t.asig=await ASig.sign(canonDel(t));Store.cases.set(r.id,t);Local.put(t);updateSyncBtns()}
/* Beim Admin-Login: Bestehendes ohne Unterschrift (Einstellungen, Benutzer) unterschreiben */
async function adminAutoSign(){
  if(!ASig.priv)return;
  try{
    var st=Store.cases.get('settings');if(st&&!st.deleted&&!st.asig){await signSettings(st);touch(st,{now:true,meta:true})}
    var us=recs('benutzer');for(var j=0;j<us.length;j++){if(!us[j].asig){await signUser(us[j]);touch(us[j],{now:true})}}
  }catch(e){console.error(e)}
}
