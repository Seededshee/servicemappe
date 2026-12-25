/* ---------- Eigener Update-PIN je Person ----------
   Jede Person legt ihren PIN selbst fest (6 Ziffern, dafür braucht es das eigene Passwort). Er steht als gesalzener Prüfwert (PBKDF2) im eigenen
   Benutzer-Datensatz, wird abgeglichen und gilt auf allen Geräten dieser Person. Verlangt wird er nur beim Installieren einer neuen Version. */
var UPIN_ITER=210000;
function upinClean(v){return String(v||'').replace(/[^0-9]/g,'')}
function upinHas(){var r=meRec();return !!(r&&r.updPin&&r.updPin.h&&r.updPin.s)}
function upinWeak(p){if(!/^\d{6}$/.test(p))return true;if(/^(\d)\1{5}$/.test(p))return true;var up=true,dn=true;for(var i=1;i<6;i++){if(+p[i]!==+p[i-1]+1)up=false;if(+p[i]!==+p[i-1]-1)dn=false}return up||dn}
function upinSalt(r,s){var a=TE.encode('servicemappe-updpin/v2|'+r.id+'|'),b=b64d(s),u=new Uint8Array(a.length+b.length);u.set(a,0);u.set(b,a.length);return u}
async function upinHash(r,pin,s,it){return b64e(await Sec.bits(pin,upinSalt(r,s),it))}
async function upinCheck(pin){var r=meRec();if(!r||!upinHas())return false;try{return (await upinHash(r,pin,r.updPin.s,r.updPin.i||UPIN_ITER))===r.updPin.h}catch(e){return false}}
function auThr(){return '_updpin'+String((Auth.user&&Auth.user.id)||'').replace(/\W/g,'')}
/* Festlegen oder ändern; gibt den Fehlertext zurück, bei Erfolg einen leeren Text */
async function upinSet(pw,p1,p2){
  var r=meRec();if(!r)return 'Es ist kein Konto angemeldet.';
  var a=upinClean(p1),b=upinClean(p2),th='_upinpw'+String(r.id).replace(/\W/g,'');
  if(!pw)return 'Bitte dein Passwort eingeben.';
  if(a.length!==6)return 'Der PIN hat genau 6 Ziffern.';
  if(a!==b)return 'Die beiden PIN stimmen nicht überein.';
  if(upinWeak(a))return 'Dieser PIN ist zu einfach (zum Beispiel 111111 oder 123456). Bitte einen anderen wählen.';
  var w=Throttle.wait(th);if(w>0)return 'Zu viele Fehlversuche. Bitte noch '+w+' Sekunde'+(w===1?'':'n')+' warten.';
  if(!(await pwOk(pw))){Throttle.fail(th);return 'Das Passwort stimmt nicht.'}
  Throttle.ok(th);
  var s=b64e(crypto.getRandomValues(new Uint8Array(16)));
  r.updPin={s:s,i:UPIN_ITER,h:await upinHash(r,a,s,UPIN_ITER),at:Date.now()};
  try{if(r.role==='admin'&&ASig.priv)await signUser(r)}catch(e){}
  touch(r,{now:true});Throttle.ok(auThr());
  try{audit('Update-PIN festgelegt')}catch(e){}
  return ''}
function upinFormHTML(p){
  return '<p class="auanw">Lege deinen eigenen Update-PIN fest: 6 Ziffern. Er gehört nur dir, gilt für dein Konto auf allen Geräten und wird bei jedem Update verlangt. Zum Festlegen brauchst du dein Passwort.</p>'+
    pwField(p+'Pw','Dein Passwort','current-password')+
    '<div class="grid"><div class="fld"><label class="lab" for="'+p+'N1">Neuer PIN</label><input id="'+p+'N1" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" spellcheck="false"></div>'+
    '<div class="fld"><label class="lab" for="'+p+'N2">PIN wiederholen</label><input id="'+p+'N2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" spellcheck="false"></div></div>'+
    '<p class="err" id="'+p+'PinErr" role="alert"></p>'+
    '<div class="auact"><button type="button" class="btn primary" data-act="'+(p==='au'?'au-pin-save':'upin-save')+'">PIN speichern</button></div>'}
function upinDialog(){
  if(isLehrling()){lehrlingStop('Update-PIN');return}
  openDialog('<h2>'+(upinHas()?'Update-PIN ändern':'Update-PIN festlegen')+'</h2>'+upinFormHTML('up')+'<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button></div>',{center:true});
  var f=$('#upPw');if(f)f.focus()}
async function upinSaveDlg(){
  var b=$('[data-act="upin-save"]'),er=$('#upPinErr');if(b)b.disabled=true;if(er)er.textContent='';
  var msg=await upinSet(($('#upPw')||{}).value,($('#upN1')||{}).value,($('#upN2')||{}).value);
  if(b)b.disabled=false;
  if(msg){if(er)er.textContent=msg;return}
  closeDialog();toast('Update-PIN gespeichert');try{refreshView()}catch(e){}}
async function auPinSave(){
  var b=$('[data-act="au-pin-save"]'),er=$('#auPinErr');if(b)b.disabled=true;if(er)er.textContent='';
  var msg=await upinSet(($('#auPw')||{}).value,($('#auN1')||{}).value,($('#auN2')||{}).value);
  if(b)b.disabled=false;
  if(msg){if(er)er.textContent=msg;return}
  AU.pinOk=true;AU.pinReset=false;toast('Update-PIN gespeichert');auPinPaint();auPaint()}
function auHex(u8){var s='';for(var i=0;i<u8.length;i++)s+=(u8[i]<16?'0':'')+u8[i].toString(16);return s}
async function auSha(u8){return auHex(new Uint8Array(await crypto.subtle.digest('SHA-256',u8)))}
function auHead(t){var i=t.indexOf('<script');return i<0?t.slice(0,4000):t.slice(0,i)}
function auMeta(head,name){var m=head.match(new RegExp('<meta name="'+name+'" content="([^"]*)">'));return m?m[1]:''}
function auFp(sum){return String(sum||'').slice(0,16).toUpperCase().replace(/(.{4})(?=.)/g,'$1 ')}
function auMB(n){return (n/1048576).toFixed(1)+' MB'}
function auErrName(e){return (e&&(e.name||e.message))||'unbekannter Fehler'}
function auLi(c,t){return '<li class="'+c+'">'+t+'</li>'}
function auToday(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
/* Prüft eine App-Datei (Bytes): Kennung, Version, Vollständigkeit, Prüfsumme */
async function auCheck(u8){
  var r={ok:false,app:false,build:0,version:'',stand:'',sum:'',sumOk:false,complete:false,size:u8.length,err:''},t;
  try{t=new TextDecoder('utf-8',{fatal:true}).decode(u8)}catch(e){r.err='Die Datei enthält ungültige Zeichen: beschädigt oder keine App-Datei.';return r}
  t=t.replace(/\r\n?/g,'\n');
  var head=auHead(t),m=head.match(AU_SUM_RE);
  r.app=auMeta(head,'servicemappe-app')===AU_APP;
  r.build=parseInt(auMeta(head,'servicemappe-build'),10)||0;
  r.version=auMeta(head,'servicemappe-version');r.stand=auMeta(head,'servicemappe-stand');
  r.proto=parseInt(auMeta(head,'servicemappe-proto'),10)||0;r.canon=parseInt(auMeta(head,'servicemappe-canon'),10)||0;
  r.complete=/<\/html>\s*$/i.test(t.slice(-400))&&t.indexOf('<body')>0;
  if(m){r.sum=m[2];r.sumOk=(await auSha(TE.encode(head.replace(AU_SUM_RE,function(x,a,b,c){return a+AU_ZERO+c})+t.slice(head.length))))===r.sum}
  r.ok=r.app&&r.build>0&&r.complete&&r.sumOk;
  return r;
}
/* Geöffnete App-Datei (nur bei file://) */
function auFileName(){if(location.protocol!=='file:')return '';var n=location.pathname.split('/').pop()||'';try{return decodeURIComponent(n)}catch(e){return n}}
function auFilePath(){if(location.protocol!=='file:')return '';var p=location.pathname;try{p=decodeURIComponent(p)}catch(e){}
  if(location.host)return '\\\\'+location.host+p.replace(/\//g,'\\');
  if(/^\/[A-Za-z]:\//.test(p))return p.slice(1).replace(/\//g,'\\');
  return p}
function auFolder(){var p=auFilePath(),i=Math.max(p.lastIndexOf('\\'),p.lastIndexOf('/'));return i>0?p.slice(0,i):p}
function auSameName(a,b){function n(s){s=String(s||'');try{s=s.normalize('NFC')}catch(e){}return s.toLowerCase()}return n(a)===n(b)}
function auCan(){return location.protocol==='file:'&&typeof window.showOpenFilePicker==='function'}
function auBrave(){try{return !!navigator.brave||/brave/i.test(browserName())}catch(e){return false}}
async function auPerm(h,mode,ask){
  try{if(typeof h.queryPermission!=='function')return 'granted';
    var p=await h.queryPermission({mode:mode});if(p==='granted'||!ask)return p;
    return await h.requestPermission({mode:mode})}catch(e){return 'prompt'}}
async function auRead(h){return new Uint8Array(await (await h.getFile()).arrayBuffer())}
async function auWrite(h,u8){var w=await h.createWritable({keepExistingData:false});try{await w.write(u8);await w.close()}catch(e){try{await w.abort()}catch(x){}throw e}}
function auWriteErr(e){var n=e&&e.name;
  return (n==='NotAllowedError'||n==='SecurityError'?'Der Browser hat das Schreiben nicht erlaubt.':
    n==='NoModificationAllowedError'?'Die App-Datei ist gesperrt, zum Beispiel schreibgeschützt oder in einem anderen Programm geöffnet.':
    n==='QuotaExceededError'?'Auf dem Laufwerk ist zu wenig Platz.':
    n==='NotFoundError'?'Die App-Datei wurde nicht gefunden (verschoben oder umbenannt).':
    'Die App-Datei liess sich nicht schreiben ('+auErrName(e)+').')+' Die bisherige Version ist unverändert.'}
function auDownload(name,u8){try{var url=URL.createObjectURL(new Blob([u8],{type:'text/html'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(url);a.remove()},5000);return true}catch(e){return false}}

/* Art der Installation: direkt in die App-Datei (Chrome/Edge am Computer), im Browser-Speicher (Handy, Tablet, übrige Browser) oder von Hand */
function auMode(){return (auCan()&&!bootFromStore())?'direct':(bootCan()?'browser':'manual')}
function appUpdOpen(){
  if(isLehrling()){lehrlingStop('Neue Version installieren');return}
  clearTimeout(AU.pinT);
  var mode=auMode(),direct=mode==='direct';
  AU.mode=mode;AU.file=null;AU.orig=null;AU.handle=null;AU.origErr='';AU.pinOk=false;AU.pinReset=false;AU.busy=false;AU.steps=null;AU.connecting=false;AU.loading=direct;AU.bakDone=false;
  openDialog('<h2>Neue Version installieren</h2>'+
    '<div class="note warn" style="margin:0 0 14px">Vorher abgleichen und Backup erstellen.</div>'+
    '<div class="updbox"><div class="updhd"><span class="updnr">1</span><b>Neue Version wählen</b></div>'+
      '<div class="fld"><input id="auFile" type="file" accept=".html,.htm,text/html" aria-label="Neue Version wählen"></div><div id="auR1"></div></div>'+
    '<div class="updbox"><div class="updhd"><span class="updnr">2</span><b id="auR2Hd"></b></div><div id="auR2"></div></div>'+
    '<div class="updbox" id="auBox3"><div class="updhd"><span class="updnr">3</span><b id="auPinHd">PIN eingeben</b></div>'+
      '<div id="auPinBox"></div>'+
      '<div id="auPinSt"></div>'+
      '<label class="updother" id="auBakW"><input type="checkbox" id="auBak" checked><span>Sicherungskopie speichern</span></label>'+
      '<label class="updother auhide" id="auOldW"><input type="checkbox" id="auOld"><span>Ältere Version oder älteres Format trotzdem installieren</span></label>'+
      '<ul class="auchk auhide" id="auProg" aria-live="polite"></ul><p class="err" id="auErr" role="alert"></p></div>'+
    '<div class="foot" id="auFoot"></div>',{wide:true,modal:true});
  var fi=$('#auFile');if(fi)fi.onchange=function(){var f=fi.files&&fi.files[0];if(f)auPickFile(f)};
  var oc=$('#auOld');if(oc)oc.onchange=auPaint;
  auPinPaint();
  auPaint();
  if(mode!=='manual'&&Throttle.wait(auThr())>0)throttleCountdown('#auErr','#auPin',auThr());
  if(direct)UpdStore.get('appFile').then(function(h){AU.loading=false;if(h&&h.kind==='file'){AU.handle=h;auConnect(false)}else auPaint()});
}
/* Schritt 3: eigenen PIN eingeben, oder (noch keiner oder vergessen) einen neuen festlegen */
function auPinPaint(){
  var bx=$('#auPinBox'),hd=$('#auPinHd');if(!bx)return;
  if(AU.pinOk){bx.innerHTML='';if(hd)hd.textContent='PIN bestätigt';return}
  if(upinHas()&&!AU.pinReset){
    if(hd)hd.textContent='PIN eingeben';
    bx.innerHTML='<div class="fld"><input id="auPin" type="password" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="6" aria-label="Dein Update-PIN"><span class="fhint">Dein eigener Update-PIN (6 Ziffern). <button type="button" class="linkbtn inline" data-act="au-pin-reset" style="margin:0">Vergessen oder ändern</button></span></div>';
    var pi=$('#auPin');if(pi){pi.oninput=function(){auPinInput(pi)};pi.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();auPinCheck(true)}}}
    if(Throttle.wait(auThr())>0)throttleCountdown('#auErr','#auPin',auThr());
  }else{
    if(hd)hd.textContent=upinHas()?'Neuen PIN festlegen':'Eigenen PIN festlegen';
    bx.innerHTML=upinFormHTML('au')}
}
async function auPickFile(f){
  var F={name:f.name,size:f.size,info:null,bytes:null,err:''};AU.file=F;auPaint();
  if(f.size<100*1024)F.err='Falsche Datei.';
  else if(f.size>250*1024*1024)F.err='Falsche Datei.';
  else{try{var u8=new Uint8Array(await f.arrayBuffer()),info=await auCheck(u8);F.bytes=u8;F.info=info}catch(e){F.err='Datei nicht lesbar.'}}
  if(AU.file===F)auPaint();
}
async function auPickOrig(){
  if(!auCan()||AU.busy)return;
  var opts={id:'servicemappe-app',multiple:false,types:[{description:'David’s APP (HTML)',accept:{'text/html':['.html','.htm']}}]},arr=null;
  try{arr=await window.showOpenFilePicker(opts)}catch(e){if(e&&e.name==='AbortError')return;AU.origErr='Die Dateiauswahl hat nicht geklappt ('+auErrName(e)+').';auPaint();return}
  if(!arr||!arr[0])return;
  AU.handle=arr[0];AU.orig=null;AU.origErr='';
  await auConnect(false);
}
/* Installierte App-Datei lesen und prüfen: muss die Datei sein, aus der die App gerade läuft */
async function auConnect(ask){
  var h=AU.handle;if(!h||AU.busy)return;
  AU.orig=null;AU.origErr='';AU.connecting=true;AU.bakDone=false;auPaint();
  var p=await auPerm(h,'read',false);
  if(p!=='granted'&&ask)p=await auPerm(h,'readwrite',true);
  if(p!=='granted'){AU.connecting=false;if(ask)AU.origErr=p==='denied'?'Zugriff nicht erlaubt.':'Zugriff noch nicht bestätigt.';auPaint();return}
  var u8;
  try{u8=await auRead(h)}catch(e){AU.connecting=false;
    if(e&&e.name==='NotFoundError'){AU.handle=null;UpdStore.del('appFile');AU.origErr='Datei nicht gefunden. Neu wählen.'}
    else AU.origErr='Datei nicht lesbar.';
    auPaint();return}
  var info=await auCheck(u8),cur=auFileName(),o={name:h.name,bytes:u8,sha:await auSha(u8),info:info,ok:false,bad:'',warn:''};
  if(cur&&!auSameName(h.name,cur))o.bad='Falsche Datei: «'+h.name+'»';
  else if(!info.app||!info.build)o.bad='Falsche Datei: «'+h.name+'»';
  else if(info.build!==APP_BUILD_NR)o.bad='Falsche Version in «'+h.name+'»';
  else{o.ok=true;if(!info.sumOk||!info.complete)o.warn='Die installierte Datei weicht von ihrer Prüfsumme ab: Sie wurde verändert oder ist beschädigt. Das Update ersetzt sie durch die geprüfte neue Version.'}
  AU.connecting=false;AU.orig=o;
  if(o.ok)UpdStore.set('appFile',h);
  auPaint();
}
function auPinInput(inp){
  if(AU.pinOk)return;
  var v=upinClean(inp.value),err=$('#auErr');clearTimeout(AU.pinT);
  if(err&&!AU.busy&&Throttle.wait(auThr())<=0)err.textContent='';
  if(v.length>=6)AU.pinT=setTimeout(function(){auPinCheck(false)},300);
}
async function auPinCheck(explicit){
  var inp=$('#auPin'),err=$('#auErr');if(!inp||AU.pinOk)return;clearTimeout(AU.pinT);
  var v=upinClean(inp.value),th=auThr();
  if(v.length<6){if(explicit&&err)err.textContent='Bitte deinen Update-PIN eingeben.';return}
  if(Throttle.wait(th)>0){throttleCountdown('#auErr','#auPin',th);return}
  inp.disabled=true;var ok=await upinCheck(v);
  if(!$('#auPin'))return;
  inp.disabled=false;
  if(ok){Throttle.ok(th);AU.pinOk=true;if(err)err.textContent='';auPinPaint()}
  else{Throttle.fail(th);inp.value='';if(err)err.textContent='PIN stimmt nicht.';if(Throttle.wait(th)>0)throttleCountdown('#auErr','#auPin',th);else inp.focus()}
  auPaint();
}
/* Ältere Version oder älteres Abgleich-/Unterschrift-Format: nur mit ausdrücklicher Bestätigung */
function auOlder(F){return !!(F&&F.ok&&(F.build<APP_BUILD_NR||(F.proto&&F.proto<PROTO_NR)||(F.canon&&F.canon<CANON_NR)))}
function auReady(){var F=AU.file&&AU.file.info,O=AU.orig;
  if(AU.busy||!F||!F.ok||!AU.file.bytes||!AU.pinOk)return false;
  if(AU.mode==='direct'){if(!O||!O.ok)return false}
  else if(AU.mode==='browser'){if(F.build<=bootInfo().fileBuild)return false}
  else return false;
  if(auOlder(F)){var c=$('#auOld');if(!c||!c.checked)return false}
  return true}
/* Klick auf «Update installieren»: Direkt in die Datei (Sicherungskopie sofort, noch innerhalb des Klicks, dann schreiben) oder in den Browser-Speicher */
function auGo(){
  if(!auReady())return;
  var err=$('#auErr');if(err)err.textContent='';
  AU.busy=true;AU.steps=[];
  if(AU.mode==='browser'){auPaint();
    auInstallBrowser().catch(function(e){console.error(e);AU.busy=false;auPaint();var er=$('#auErr');if(er)er.textContent='Unerwarteter Fehler ('+auErrName(e)+'). Die bisherige Version läuft unverändert weiter.'});
    return}
  AU.altBytes=AU.orig.bytes;AU.altName=AU.orig.name;
  var bak=$('#auBak');
  if(bak&&bak.checked){
    if(AU.bakDone)AU.steps.push({t:'Sicherungskopie gespeichert',s:'ok'});
    else{AU.bakName='APP_v'+AU.orig.info.build+'_'+auToday()+'.html';
      var ok=auDownload(AU.bakName,AU.orig.bytes);AU.bakDone=ok;
      AU.steps.push({t:ok?'Sicherungskopie gespeichert':'Sicherungskopie nicht gespeichert',s:ok?'ok':'warn'})}}
  auPaint();
  auInstall().catch(function(e){console.error(e);AU.busy=false;auPaint();var er=$('#auErr');if(er)er.textContent='Unerwarteter Fehler ('+auErrName(e)+'). Bitte die App über die Verknüpfung neu öffnen und den Stand prüfen.'});
}
async function auInstall(){
  var h=AU.handle,neu=AU.file.bytes,info=AU.file.info,alt=AU.orig.bytes,altSha=AU.orig.sha;
  function step(t){AU.steps.push({t:t,s:'run'});auPaint()}
  function mark(s,t){var x=AU.steps[AU.steps.length-1];x.s=s;if(t)x.t=t;auPaint()}
  function stop(msg,html){AU.busy=false;auPaint();var er=$('#auErr');if(er){if(html)er.innerHTML=msg;else er.textContent=msg}}
  step('Zugriff');
  var p=await auPerm(h,'readwrite',true);
  if(p!=='granted'){mark('bad','Kein Zugriff');stop('Kein Zugriff. Nochmals «Update installieren» antippen und erlauben.');return}
  mark('ok','Zugriff erteilt');
  var jetzt=null;try{jetzt=await auRead(h)}catch(e){}
  if(!jetzt||(await auSha(jetzt))!==altSha){AU.orig=null;stop('Die App-Datei hat sich verändert. Schritt 2 wiederholen.');return}
  step('Installieren');
  try{await auWrite(h,neu)}catch(e){mark('bad','Installieren nicht möglich');stop(auWriteErr(e));return}
  mark('ok','Installiert');
  step('Prüfen');
  var want=await auSha(neu),back=null;try{back=await auRead(h)}catch(e){}
  if(back&&back.length===neu.length&&(await auSha(back))===want){
    mark('ok','Geprüft');
    lsSet('servicemappe.updJust',JSON.stringify({from:APP_VERSION,fromBuild:APP_BUILD_NR,to:info.version||String(info.build),toBuild:info.build,file:h.name,at:Date.now()}));
    try{audit('App-Update installiert: Version '+APP_VERSION+' → '+(info.version||info.build)+' (Datei '+h.name+')')}catch(e){}
    AU.busy=false;auDone(info);return;
  }
  mark('bad','Prüfung fehlgeschlagen');
  step('Bisherige Version zurück');
  var ok=false;try{await auWrite(h,alt);var b2=await auRead(h);ok=b2.length===alt.length&&(await auSha(b2))===altSha}catch(e){}
  if(ok){mark('ok','Bisherige Version wiederhergestellt');stop('Update fehlgeschlagen. Die bisherige Version läuft unverändert weiter.');return}
  mark('bad','Zurückschreiben nicht möglich');
  stop('App-Datei möglicherweise beschädigt. Nicht neu laden. <button class="linkbtn inline" data-act="au-bak-now" style="margin:0">Bisherige Version speichern</button> und als «'+esc(h.name)+'» in den Ordner der App-Datei kopieren.',true);
}
/* Installation im Browser-Speicher: neue Version ablegen, zurücklesen und vergleichen, erst dann den Start-Merker setzen. Bei jedem Fehler bleibt alles wie es war. */
async function auInstallBrowser(){
  var neu=AU.file.bytes,info=AU.file.info,want='';
  function step(t){AU.steps.push({t:t,s:'run'});auPaint()}
  function mark(s,t){var x=AU.steps[AU.steps.length-1];x.s=s;if(t)x.t=t;auPaint()}
  function stop(msg){AU.busy=false;auPaint();var er=$('#auErr');if(er)er.textContent=msg}
  step('Vorbereiten');
  want=await auSha(neu);
  var pApp=await UpdStore.get('bootApp'),pMeta=await UpdStore.get('bootMeta'),pFlag=lsGet(BOOT_K);
  async function undo(){
    if(pApp)await UpdStore.set('bootApp',pApp);else await UpdStore.del('bootApp');
    if(pMeta)await UpdStore.set('bootMeta',pMeta);else await UpdStore.del('bootMeta');
    try{if(pFlag!=null)localStorage.setItem(BOOT_K,pFlag);else localStorage.removeItem(BOOT_K)}catch(e){}}
  mark('ok','Vorbereitet');
  step('Im Browser speichern');
  var ok=await UpdStore.set('bootApp',neu);
  if(!ok){mark('bad','Speichern nicht möglich');await undo();stop('Der Browser konnte die neue Version nicht speichern, vielleicht ist zu wenig Speicherplatz frei. Die bisherige Version läuft unverändert weiter.');return}
  mark('ok','Gespeichert');
  step('Prüfen');
  var back=await UpdStore.get('bootApp');
  if(!(back&&back.length===neu.length&&(await auSha(back))===want)){mark('bad','Prüfung fehlgeschlagen');await undo();stop('Die gespeicherte Version stimmt nicht mit der gewählten Datei überein. Die bisherige Version läuft unverändert weiter.');return}
  var meta={b:info.build,ver:info.version||String(info.build),h:want,at:Date.now(),from:APP_BUILD_NR};
  await UpdStore.set('bootMeta',meta);
  lsSet(BOOT_K,JSON.stringify({v:1,b:meta.b,ver:meta.ver,h:want,at:meta.at,n:0}));
  var chk=bootRec();
  if(!chk||chk.b!==meta.b||chk.h!==want){mark('bad','Merker nicht gespeichert');await undo();stop('Der Browser lässt hier keine Merker zu (privates Fenster?). Die bisherige Version läuft unverändert weiter.');return}
  mark('ok','Geprüft');
  lsSet('servicemappe.updJust',JSON.stringify({from:APP_VERSION,fromBuild:APP_BUILD_NR,to:meta.ver,toBuild:meta.b,file:'',mode:'browser',at:Date.now()}));
  try{audit('App-Update im Browser installiert: Version '+APP_VERSION+' → '+meta.ver)}catch(e){}
  AU.busy=false;auDone(info);
}
function auDone(info){
  var br=AU.mode==='browser';
  openDialog('<h2>Update installiert</h2><p>Version '+esc(info.version||info.build)+' '+(br?'ist im Browser gespeichert. Beim Neuladen startet die App damit.':'ist installiert.')+'</p>'+
    (br?'<p class="hint">Deine Daten bleiben.'+qh('App-Datei und Daten bleiben unverändert. Ersetzt man die Datei später durch eine neuere, gilt die neuere.')+'</p>':'')+
    '<div class="foot"><button class="btn primary" data-act="au-reload">App neu laden</button></div>',{center:true,modal:true});
}
function auReload(){var b=$('[data-act="au-reload"]');if(b)b.disabled=true;
  var go=function(){try{bootHint()}catch(e){}try{location.reload()}catch(e){}};
  try{Promise.resolve(Local.flushAll()).then(go,go)}catch(e){go()}}
function auBakNow(){var u=AU.altBytes;if(!u){toast('Keine bisherige Version im Speicher.');return}auDownload(AU.altName||('APP_'+auToday()+'.html'),u);toast('Bisherige Version gespeichert (Download-Ordner)')}
function auSaveFallback(){var F=AU.file;if(!F||!F.info||!F.info.ok||!F.bytes){toast('Zuerst in Schritt 1 eine geprüfte neue Version wählen.');return}
  var name=auFileName()||F.name;auDownload(name,F.bytes);toast('Gespeichert im Download-Ordner als «'+name+'»')}

function auR1HTML(){
  var F=AU.file;if(!F)return '';
  if(F.err)return '<ul class="auchk">'+auLi('bad',esc(F.err))+'</ul>';
  if(!F.info)return '<p class="wait" style="margin:8px 0 12px">Wird geprüft …</p>';
  var r=F.info,msg;
  if(r.err)msg=auLi('bad','Datei beschädigt. Nicht installieren.');
  else if(!r.app||!r.build)msg=auLi('bad','Keine passende App-Datei.');
  else if(!r.complete)msg=auLi('bad','Datei unvollständig. Neu herunterladen.');
  else if(!r.sumOk)msg=auLi('bad','Datei beschädigt oder verändert. Nicht installieren.');
  else{var d=r.build-APP_BUILD_NR;msg=d>0?auLi('ok','Version '+esc(r.version||r.build)+' · in Ordnung'):d===0?auLi('warn','Gleiche Version wie installiert'):auLi('warn','Ältere Version (installiert: '+esc(APP_VERSION)+')')}
  var cm='';
  if(r.ok&&r.app){
    if(r.proto&&r.proto>PROTO_NR)cm+=auLi('warn','Neues Abgleich-Format (Stufe '+r.proto+'). Geräte mit der bisherigen Version können Dateien dieser Version erst nach ihrem Update lesen. Vorher alle Geräte abgleichen.');
    else if(r.proto&&r.proto<PROTO_NR)cm+=auLi('bad','Älteres Abgleich-Format: Diese Version kann Abgleich-Dateien dieser App nicht mehr lesen.');
    else if(r.canon&&r.canon<CANON_NR)cm+=auLi('bad','Älteres Unterschrift-Format: Diese Version würde Admin-Entscheide neuerer Geräte nicht erkennen.');
    else if(r.proto)cm+=auLi('ok','Abgleich mit Geräten anderer Version bleibt möglich');
    else cm+=auLi('warn','Diese Version kann nicht mit Geräten anderer Version abgleichen: Neuere Datenarten gehen dort verloren.');
    if(r.canon&&r.canon>CANON_NR)cm+=auLi('warn','Neues Unterschrift-Format (Stufe '+r.canon+'). Ältere Geräte stellen solche Admin-Entscheide zurück, bis sie aktualisiert sind.');
  }
  return '<ul class="auchk">'+msg+cm+'</ul>';
}
function auR2HTML(){
  var path=auFilePath(),name=auFileName(),mode=AU.mode,F=AU.file&&AU.file.info;
  if(mode==='browser'){
    var bi=bootInfo(),zuAlt=!!(F&&F.ok&&F.build<=bi.fileBuild);
    return '<p class="auanw">Wird im Speicher der App abgelegt und startet beim nächsten Öffnen. Deine Daten bleiben.</p>'+
      (zuAlt?'<ul class="auchk">'+auLi('bad','Diese Version ist nicht neuer als die App-Datei dieses Geräts (Version '+esc(bi.fileVer)+'). So lässt sie sich hier nicht installieren.')+'</ul>':'')+
      (capNativ()?'':'<div class="auact"><button class="linkbtn inline" data-act="au-mode" data-m="manual" style="margin:0">Stattdessen die Datei von Hand ersetzen</button></div>')}
  if(mode==='manual'){
    var ok=!!(F&&F.ok);
    return '<p class="auanw">'+(path?'Neue Datei hierhin kopieren und die alte ersetzen:':'Neue Datei am Ort der alten speichern, gleicher Name.')+'</p>'+
      (path?'<div class="aupath">Ordner: '+esc(auFolder())+'<br>Name: <b>'+esc(name)+'</b></div>':'')+
      '<div class="auact"><button class="btn" data-act="au-save"'+(ok?'':' disabled')+'>'+I.upload+'Geprüfte Datei speichern</button>'+(bootCan()?'<button class="linkbtn inline" data-act="au-mode" data-m="browser" style="margin:0">Lieber im Browser installieren</button>':'')+'</div>'+
      (auBrave()?'<p class="fhint" style="margin:0 0 12px">Direkt geht es in Brave: brave://flags → «File System Access API» einschalten.</p>':'')}
  if(AU.loading||AU.connecting)return '<p class="wait" style="margin:0 0 12px">Wird geprüft …</p>';
  var O=AU.orig,pth='<div class="aupath">'+esc(path)+'</div>';
  if(O&&O.ok)return '<ul class="auchk">'+auLi('ok','Verbunden')+(O.warn?auLi('warn','Datei war verändert und wird ersetzt'):'')+'</ul><div class="auact"><button class="linkbtn inline" data-act="au-orig" style="margin:0">Andere Datei wählen</button></div>';
  var err=O&&!O.ok?auLi('bad',esc(O.bad)):(AU.origErr?auLi('bad',esc(AU.origErr)):'');
  if(AU.handle&&!O)return (err?'<ul class="auchk">'+err+'</ul>':'')+pth+'<div class="auact"><button class="btn" data-act="au-conn">Zugriff erlauben</button><button class="linkbtn inline" data-act="au-orig" style="margin:0">Andere Datei wählen</button></div>';
  return (err?'<ul class="auchk">'+err+'</ul>':'')+'<p class="auanw">Diese Datei wählen:</p>'+pth+'<div class="auact"><button class="btn" data-act="au-orig">Datei wählen</button></div>';
}
function auFootHTML(){
  if(AU.mode==='manual')return '<button class="btn primary" data-act="dlg-close">Schliessen</button>';
  return '<button class="btn" data-act="dlg-close"'+(AU.busy?' disabled':'')+'>Abbrechen</button><button class="btn primary" data-act="au-go"'+(auReady()?'':' disabled')+'>'+(AU.busy?'Wird installiert …':'Update installieren')+'</button>';
}
function auPaint(){
  var r1=$('#auR1');if(!r1)return;
  r1.innerHTML=auR1HTML();
  var hd=$('#auR2Hd');if(hd)hd.textContent=AU.mode==='direct'?'App-Datei wählen':(AU.mode==='browser'?'Speicherort':'Datei von Hand ersetzen');
  var r2=$('#auR2');if(r2)r2.innerHTML=auR2HTML();
  var b3=$('#auBox3');if(b3)b3.classList.toggle('auhide',AU.mode==='manual');
  var bw=$('#auBakW');if(bw)bw.classList.toggle('auhide',AU.mode!=='direct');
  var F=AU.file&&AU.file.info,ow=$('#auOldW');if(ow)ow.classList.toggle('auhide',!auOlder(F));
  var ps=$('#auPinSt');if(ps)ps.innerHTML=AU.pinOk?'<p class="updok" style="margin:-6px 0 4px">✓ PIN bestätigt</p>':'';
  var pr=$('#auProg');if(pr){var st=AU.steps||[];pr.classList.toggle('auhide',!st.length);pr.innerHTML=st.map(function(s){return auLi(s.s,esc(s.t))}).join('')}
  var ft=$('#auFoot');if(ft)ft.innerHTML=auFootHTML();
  ['#auFile','#auBak','#auOld'].forEach(function(s){var el=$(s);if(el)el.disabled=AU.busy});
  var pi=$('#auPin');if(pi)pi.disabled=AU.busy||Throttle.wait(auThr())>0;
}
