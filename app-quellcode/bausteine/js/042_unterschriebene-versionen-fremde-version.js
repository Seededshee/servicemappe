/* ===== ab 1.77: Unterschriebene Versionen · fremde Version sperrt das Gerät · neue Versionen kommen mit dem Abgleich · Version gut sichtbar =====
   1. Jede Version ab 1.77 ist vom Herausgeber unterschrieben (Meta «servicemappe-signatur», RSASSA-PKCS1-v1_5 mit SHA-256, Schlüssel der
      Firma, derselbe wie für die APK). Unterschrieben ist die ganze Datei (UTF-8, LF) mit genullter Prüfsumme und genullter Unterschrift.
      Die App prüft jede neue Version damit: beim Installieren von Hand, beim Empfang über den Abgleich und beim Start einer gespeicherten
      Version (Start-Lader). Der öffentliche Schlüssel steht in der App (SM_SIG_PUB), der private nie.
   2. Fremde Version (App-Datei vollständig, Prüfsumme stimmt, Version ab 1.77, aber keine gültige Unterschrift): Beim Installieren von
      Hand oder beim Start aus dem Speicher wird das Gerät gesperrt: Zugangsdaten und Daten auf dem Gerät gelöscht (vorher, wenn möglich,
      die eigenen Änderungen an den Server), Anmelden nicht mehr möglich, Seite «Gerät gesperrt». Wieder nutzbar nur nach «Gerät
      zurücksetzen» und neuem Einrichten mit Backup oder QR-Code. Ältere Versionen ohne Unterschrift (vor 1.77) und beschädigte Dateien
      werden nur abgewiesen. Kommt eine fremde Version über den Abgleich, wird sie verworfen und gemeldet; das empfangende Gerät bleibt
      offen (sonst könnte ein einziges Gerät alle anderen sperren).
   3. Neue Versionen kommen mit dem Abgleich: Über den Server legt das erste Gerät mit einer neuen Version sie einmal ab (Paket mit der
      Kennung «app-<Build>», mit dem Teamschlüssel verschlüsselt). Ältere Geräte ab 1.77 holen sie, prüfen die Unterschrift und fragen:
      «Installieren?». Beim Abgleich per Datei geht sie mit, wenn das andere Gerät eine ältere Version ab 1.77 hat. Per QR-Code nicht.
      Auch Lehrlinge können so zulassen.
   4. Neue Version installieren (von Hand): zwei Teile «Update» und «PIN» (freiwillig), «Hinweis:» statt Pflicht-Kasten, keine Nummern.
      Der PIN wird nur verlangt, wenn die Person einen festgelegt hat. Unter dem Knopf steht, was noch fehlt.
   5. Anmeldeseite: Version, Stand und gegebenenfalls «Update · Grundversion …» oben unter dem Firmennamen.
   6. Puffer: Eine mit dem Abgleich gekommene Version wird nach «Zulassen» erst einen Tag später aktiv (beim nächsten Start oder Sperren
      danach). Bis dahin lässt sie sich auf dem Gerät noch ablehnen. Der Admin kann eine Version für alle ablehnen (Datensatz «appsperre»,
      vom Admin unterschrieben, wird abgeglichen): Wartende und zugelassene Installationen dieser Version fallen weg, sie wird nicht mehr
      verteilt und lässt sich auch von Hand nicht mehr installieren, bis er sie wieder freigibt.
   Schlüssel nie ohne Übergang wechseln: Geräte mit dem alten Schlüssel würden neue Versionen sonst als fremd behandeln. */
var SIG_AB=177,SIG_ZERO=new Array(1025).join('0'),SIG_KEY=null,APP_PUFFER=24*3600000;
KINDS.appsperre=1;
var SM_SIG_PUB={"kty":"RSA","n":"vnQgsx6MXHIp6ZWIU6yxDGjwKix9fzGXKLqDmlqZv2_z0T0UjCS--SEAy2UsKyxsmDNWZrlpEqQ6fHE9_qa2PFctlekPwqxomEpYAlhT3sO52VgwB6ulFcL0lMNKQg5A4DESp7NcYvyc4Vnafgmb4dar2MmMk_-_AXTxwCkKGSKz1iCwpE0wNLLhAv7ubYICTfSw6La7Spih214wbCLc9sOrNb1-2_X2O3qJa7nhyaohvWT5BuzzkxEhtO4or6Yzosoe9Cmg4PccOV4boNP3UHAdEyXImEC6ByBj_azziZF1NFxlMMwkJ0mqNW1DsIJEHLoV1RZy8pXItJszQoRJHyLqttHNvuFAdyrDM7F7uWWa_gdDFTQV7M3tPG5OO9K5aiK_efLHl1kPvo0ANQ6IVDtu5IVx5vL5KqbdEqATsyjOaAfONzEAwjgexZWXYo-eomyAOJ11nWaWQSZGv51yKJ7tSxAM7MkI6SpjBbnlwF1DiY2LF3UQxcjJm8qVvlWDxxVDSSIFsqEsogD8unIMJ7uqwyM-WApEKhDuBlDR8SAw30ZjBASesPcA2-0AsS7X_Yi86hr_aGxS54-en8hf7jxjrp25FrqjlD4jsHiYvuYgt60nSqergSZIRRoT-vFlOynEZVTUKOH4dk6nDpKFvaH-h6Rm68cpHDpi5lDjiws","e":"AQAB"};
var SIG_RE=/(<meta name="servicemappe-signatur" content="rsa-sha256:)([0-9a-f]{1024})(">)/;
(function(){try{var s=document.createElement('style');s.id='v177Css';s.textContent=
  '.lockvers{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:-18px 0 26px;padding:0;font-size:14px;color:var(--ink-2)}'+
  '.lockvers .lvn{font-weight:600;color:var(--ink);background:var(--info-soft);border-radius:999px;padding:3px 11px}'+
  '.lockvers .lvu{color:var(--ink-3)}'+
  '.auhinw{margin:0 0 14px;font-size:15px;color:var(--ink-2)}'+
  '.ausek{border:1px solid var(--line);border-radius:14px;padding:12px 14px 8px;margin:0 0 12px;background:var(--surface)}'+
  '.ausek>h3{margin:0 0 10px;font-size:17px}.ausek .ausekf{font-weight:400;font-size:14px;color:var(--ink-3);margin-left:6px}'+
  '.ausek .ausub{margin:4px 0 6px}.ausek .ausub>.lab{margin:0 0 4px}.ausek .ausub:empty{display:none}'+
  '#auFoot{flex-wrap:wrap}#auFoot .auwarum{flex:1 1 100%;text-align:right;font-size:14px;color:var(--ink-2);margin:0 0 6px}'+
  '.apppend{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px}.apppend>span{flex:1 1 220px}';
  document.head.appendChild(s)}catch(e){}})();

/* ---------- Unterschrift prüfen ---------- */
function hexU8(h){var u=new Uint8Array(h.length>>1);for(var i=0;i<u.length;i++)u[i]=parseInt(h.substr(i*2,2),16);return u}
async function sigKey(){if(!SIG_KEY)SIG_KEY=await crypto.subtle.importKey('jwk',{kty:'RSA',n:SM_SIG_PUB.n,e:SM_SIG_PUB.e,alg:'RS256',ext:true},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);return SIG_KEY}
/* t: ganze Datei als Text mit LF. Ergebnis: 'ok' | 'none' (keine Unterschrift) | 'bad' (falsch) | 'unbekannt' (hier nicht prüfbar) */
async function sigPruefen(t){var h,m;try{h=auHead(t);m=h.match(SIG_RE)}catch(e){return 'unbekannt'}
  if(!m)return 'none';
  try{var c=h.replace(AU_SUM_RE,function(x,a,b,d){return a+AU_ZERO+d}).replace(SIG_RE,function(x,a,b,d){return a+SIG_ZERO+d})+t.slice(h.length);
    return (await crypto.subtle.verify({name:'RSASSA-PKCS1-v1_5'},await sigKey(),hexU8(m[2]),TE.encode(c)))?'ok':'bad'}
  catch(e){console.warn('Unterschrift nicht prüfbar',e);return 'unbekannt'}}
var auCheckV176=auCheck;
auCheck=async function(u8){var r=await auCheckV176.apply(this,arguments);r.sig='none';r.fremd=false;r.ohneSig=false;
  try{if(r.app&&r.complete&&r.sumOk&&!r.err)r.sig=await sigPruefen(TD.decode(u8).replace(/\r\n?/g,'\n'))}catch(e){r.sig='unbekannt'}
  if(r.app&&r.build>0&&r.complete&&r.sumOk&&!r.err&&r.sig!=='ok'&&r.sig!=='unbekannt'){if(r.build>=SIG_AB)r.fremd=true;else r.ohneSig=true}
  r.ok=!!(r.ok&&r.sig==='ok');
  if(r.ok&&appGesperrt(r.build)){r.ok=false;r.gesperrt=true}
  return r};
/* ---------- Versionen, die der Admin für alle abgelehnt hat (Datensatz «appsperre», Kopie im Gerätespeicher für die Anmeldeseite) ---------- */
function appSperreListe(){try{var l=JSON.parse(lsGet('servicemappe.appSperre')||'[]');return Array.isArray(l)?l.map(Number):[]}catch(e){return []}}
function appGesperrt(b){return appSperreListe().indexOf(+b)>=0}
function appNeinB(){return +lsGet('servicemappe.appNein')||0}
function canonAppSperre(r){r=r||{};return JSON.stringify(['appsperre',r.id||'',(r.nein||[]).map(Number).filter(function(x){return x>0}).sort(function(a,b){return a-b}).join(','),+r.at||0])}
function appSperreRec(){var r=Store.cases.get('appsperre');return r&&!r.deleted?r:null}
async function appSperreOk(r){try{return !!(r&&r.asig&&ASig.pub&&await ASig.verify(canonAppSperre(r),r.asig))}catch(e){return false}}
function appSperreWirkung(){var m=null;try{m=JSON.parse(lsGet('servicemappe.appPend')||'null')}catch(e){}
  if(m&&appGesperrt(m.b)){appPendWeg();appWarnung('Der Admin hat Version '+m.ver+' für alle abgelehnt. Sie wird hier nicht installiert.');try{audit('Wartende Version '+m.ver+' verworfen: vom Admin für alle abgelehnt')}catch(e){}}}
async function appSperreAbgleichen(){try{var r=appSperreRec();if(r&&(await appSperreOk(r))){lsSet('servicemappe.appSperre',JSON.stringify((r.nein||[]).map(Number)));appSperreWirkung()}}catch(e){}}
async function appSperreSetzen(b,an){if(!(Auth.unlocked&&isAdmin()&&ASig.priv))return false;b=+b;
  var alt=appSperreRec(),nein=((alt&&alt.nein)||[]).map(Number).filter(function(x){return x!==b});if(an)nein.push(b);
  var r=alt?JSON.parse(JSON.stringify(alt)):{id:'appsperre',kind:'appsperre',createdAt:Date.now()};
  r.nein=nein;r.at=Date.now();r.by=userName();r.asig=await ASig.sign(canonAppSperre(r));
  Store.cases.set('appsperre',r);touch(r,{now:true});lsSet('servicemappe.appSperre',JSON.stringify(nein));appSperreWirkung();
  try{audit(an?'Version '+b+' für alle abgelehnt (wird nicht mehr verteilt und nicht installiert)':'Version '+b+' wieder für alle freigegeben')}catch(e){}
  return true}
var secCheckV176b=secCheck;
secCheck=async function(c,l){var kind=(c&&c.kind)||(l&&l.kind)||'';if(kind!=='appsperre')return secCheckV176b.apply(this,arguments);
  if(canonNrOf(c)>CANON_NR)return 'hold';if(!ASig.pub)return false;
  if(c.deleted){if(l&&l.deleted)return true;if(await ASig.verify(canonDel(c),c.asig))return true;secReject('Löschung der Versionssperre ohne gültige Admin-Unterschrift');return false}
  if(!(await appSperreOk(c))){secReject('Versionssperre ohne gültige Admin-Unterschrift');return false}
  if(l&&!l.deleted&&(+l.at||0)>(+c.at||0)){secReject('Eine ältere Versionssperre sollte eine neuere ersetzen');return false}
  return true};
var mergeIncomingV176b=mergeIncoming;
mergeIncoming=async function(d){var r=await mergeIncomingV176b.apply(this,arguments);try{if(r===true&&d&&d.kind==='appsperre')await appSperreAbgleichen()}catch(e){}return r};

/* ---------- Gerät sperren (fremde Version) ---------- */
function sperreGrund(){try{var g=JSON.parse(lsGet('servicemappe.sperreGrund')||'null');return g&&g.g?g:null}catch(e){return null}}
async function srvNurSenden(){if(!Auth.unlocked||!srvBereit()||!Sec.expKey)return;var p=await QRS.pack('srv');if(!p.count)return;
  var id=newId(),B=p.bytes,CH=4*1048576,n=Math.max(1,Math.ceil(B.length/CH));
  for(var i=0;i<n;i++)await srvFetch('a=put&id='+encodeURIComponent(id)+'&i='+i+'&n='+n,{method:'POST',body:B.subarray(i*CH,Math.min(B.length,(i+1)*CH)),headers:{'Content-Type':'application/octet-stream'},timeout:7000})}
var SPERRE_LAEUFT=false;
async function geraetSperren(grund,detail){if(SPERRE_LAEUFT)return;SPERRE_LAEUFT=true;
  try{audit('Gerät gesperrt: '+grund+(detail?' ('+detail+')':'')+'. Zugangsdaten und Daten auf dem Gerät gelöscht.')}catch(e){}
  if(Auth.unlocked){try{await Promise.race([srvNurSenden(),new Promise(function(r){setTimeout(r,8000)})])}catch(e){}}
  var keep=(typeof TEAM_BEHALTEN!=='undefined'&&TEAM_BEHALTEN)||['servicemappe.theme','servicemappe.bg','servicemappe.boot'],
    spur=JSON.stringify({g:String(grund||'Gerät gesperrt'),d:String(detail||''),at:Date.now()});
  function leeren(){
    try{Object.keys(localStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0&&keep.indexOf(k)<0){try{localStorage.removeItem(k)}catch(e){}}})}catch(e){}
    try{Object.keys(sessionStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0){try{sessionStorage.removeItem(k)}catch(e){}}})}catch(e){}
    try{localStorage.setItem('servicemappe.killed','1');localStorage.setItem('servicemappe.sperreGrund',spur)}catch(e){}}
  try{QRS.stop()}catch(e){}try{Scan.cancel()}catch(e){}
  try{Auth.unlocked=false;Auth.user=null}catch(e){}
  try{clearTimeout(u2mT)}catch(e){}
  try{Object.keys(Local.timers||{}).forEach(function(k){clearTimeout(Local.timers[k])});Local.timers={}}catch(e){}
  try{Store.cases.clear();Hold.reset()}catch(e){}
  try{Sec.key=Sec.syncKey=Sec.expKey=Sec.teamRaw=null;ASig.dropPriv();bilLockAll()}catch(e){}
  try{LOCK.invite=null;LOCK.page=null;LOCK.fromLogin=false;LOCK.notice='';LOCK.codes=null;LOCK.pending=null;LOCK.lehrling=null}catch(e){}
  try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){console.warn(e)}
  try{await UpdStore.del('pendApp');await UpdStore.del('pendMeta')}catch(e){}
  leeren();try{await genMark()}catch(e){}
  try{closeDialog()}catch(e){}
  setTimeout(async function(){try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){}leeren();
    try{location.reload()}catch(e){SPERRE_LAEUFT=false;renderLock()}},400)}
/* Start-Lader hat eine fremde gespeicherte Version gefunden: sie ist schon verworfen, das Gerät wird gesperrt */
var FREMD_START=null;try{FREMD_START=JSON.parse(localStorage.getItem('servicemappe.fremdStart')||'null')}catch(e){FREMD_START=null}
if(FREMD_START)setTimeout(async function(){var f=FREMD_START;try{localStorage.removeItem('servicemappe.fremdStart')}catch(e){}
  try{await UpdStore.del('bootApp');await UpdStore.del('bootMeta');localStorage.removeItem(BOOT_K)}catch(e){}
  await geraetSperren('Gespeicherte App-Version ist nicht vom Herausgeber','Version '+String(f.ver||f.b||'?'))},30);
var renderLockV176=renderLock;
renderLock=async function(){var g=sperreGrund();
  if(FREMD_START&&!g){try{closeDialog()}catch(e){}$('#app').innerHTML=lockShell('<h1>Wird geprüft …</h1>');return}
  if(g&&lsGet('servicemappe.killed')==='1'){try{closeDialog()}catch(e){}
    $('#app').innerHTML=lockShell('<h1>Gerät gesperrt</h1><div class="note warn" style="margin:0 0 14px"><b>'+esc(g.g)+'</b>'+(g.d?'<br>'+esc(g.d):'')+'</div>'+
      '<p>Zum Schutz sind die Zugangsdaten auf diesem Gerät gelöscht. Anmelden geht nicht mehr.</p>'+
      '<p class="hint">Wieder einrichten geht nur ganz neu: «Gerät zurücksetzen», danach «Aus Backup wiederherstellen» oder der QR-Code vom Admin-Gerät.</p>'+
      '<div class="lockl"><button class="linkbtn" data-act="reset-ask">Gerät zurücksetzen</button></div>');return}
  return renderLockV176.apply(this,arguments)};

/* ---------- Anmeldeseite: Version oben ---------- */
lockShell=function(inner){var bi={};try{bi=bootInfo()}catch(e){}
  return '<div class="lock"><div class="lock-card"><div class="lock-brand"><b>David’s APP</b><span>Aufträge · Service · Rechnungen</span></div>'+
    '<p class="lockvers" data-gate><span class="lvn">Version '+esc(verLabel())+'</span><span class="lvs">Stand '+esc(APP_STAND)+'</span>'+
      (bi.from==='store'?'<span class="lvu">Update · Grundversion '+esc(bi.fileVer||'')+'</span>':'')+'</p>'+
    inner+'</div>'+copyrightHTML()+'</div>'};

/* ---------- Neue Version installieren: «Update» und «PIN» (freiwillig) ---------- */
appUpdOpen=function(){
  if(isLehrling()){lehrlingStop('Neue Version installieren');return}
  clearTimeout(AU.pinT);
  var mode=auMode(),direct=mode==='direct';
  AU.mode=mode;AU.file=null;AU.orig=null;AU.handle=null;AU.origErr='';AU.pinOk=false;AU.pinReset=false;AU.pinNeu=false;AU.busy=false;AU.steps=null;AU.connecting=false;AU.loading=direct;AU.bakDone=false;
  openDialog('<h2>Neue Version installieren</h2>'+
    '<p class="auhinw"><b>Hinweis:</b> Vorher abgleichen und ein Backup erstellen.</p>'+
    '<section class="ausek"><h3>Update</h3>'+
      '<div class="fld"><label class="lab" for="auFile">Neue Version wählen (APP_v….html oder Davids-APP-….apk)</label><input id="auFile" type="file" accept=".html,.htm,.apk,text/html,application/vnd.android.package-archive"></div><div id="auR1"></div>'+
      '<div class="ausub"><div class="lab" id="auR2Hd"></div><div id="auR2"></div></div>'+
      '<label class="updother auhide" id="auOldW"><input type="checkbox" id="auOld"><span>Ältere Version oder älteres Format trotzdem installieren</span></label>'+
      '<label class="updother" id="auBakW"><input type="checkbox" id="auBak" checked><span>Sicherungskopie der bisherigen Version speichern</span></label>'+
    '</section>'+
    '<section class="ausek" id="auBox3"><h3>PIN <span class="ausekf">freiwillig</span></h3><div id="auPinBox"></div></section>'+
    '<ul class="auchk auhide" id="auProg" aria-live="polite"></ul><p class="err" id="auErr" role="alert"></p>'+
    '<div class="foot" id="auFoot"></div>',{wide:true,modal:true});
  var fi=$('#auFile');if(fi)fi.onchange=function(){var f=fi.files&&fi.files[0];if(f)auPickFile(f)};
  var oc=$('#auOld');if(oc)oc.onchange=auPaint;
  auPinPaint();auPaint();
  if(mode!=='manual'&&Throttle.wait(auThr())>0)throttleCountdown('#auErr','#auPin',auThr());
  if(direct)UpdStore.get('appFile').then(function(h){AU.loading=false;if(h&&h.kind==='file'){AU.handle=h;auConnect(false)}else auPaint()})};
auPinPaint=function(){var bx=$('#auPinBox');if(!bx)return;
  if(AU.pinOk){bx.innerHTML='<p class="updok" style="margin:0 0 6px">✓ PIN bestätigt</p>';return}
  if(upinHas()&&!AU.pinReset){
    bx.innerHTML='<p class="auanw">Du hast einen Update-PIN festgelegt. Zum Installieren hier eingeben.</p>'+
      '<div class="fld"><input id="auPin" type="password" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="6" aria-label="Dein Update-PIN"><span class="fhint">6 Ziffern. <button type="button" class="linkbtn inline" data-act="au-pin-reset" style="margin:0">Vergessen oder ändern</button></span></div>';
    var pi=$('#auPin');if(pi){pi.oninput=function(){auPinInput(pi)};pi.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();auPinCheck(true)}}}
    if(Throttle.wait(auThr())>0)throttleCountdown('#auErr','#auPin',auThr());return}
  if(AU.pinReset||AU.pinNeu){bx.innerHTML=upinFormHTML('au');return}
  bx.innerHTML='<p class="auanw">Kein PIN festgelegt. Mit einem eigenen PIN (6 Ziffern) installiert auf deinem Konto nur, wer ihn kennt.</p>'+
    '<div class="auact"><button type="button" class="btn sm" data-act="au-pin-neu">'+I.key+'PIN festlegen</button></div>'};
auReady=function(){var F=AU.file&&AU.file.info,O=AU.orig;
  if(AU.busy||!F||!F.ok||!AU.file.bytes)return false;
  if(upinHas()&&!AU.pinOk)return false;
  if(AU.mode==='direct'){if(!O||!O.ok)return false}
  else if(AU.mode==='browser'){if(F.build<=bootInfo().fileBuild)return false}
  else return false;
  if(auOlder(F)){var c=$('#auOld');if(!c||!c.checked)return false}
  return true};
function auWarum(){var Fi=AU.file,F=Fi&&Fi.info;
  if(!Fi)return 'Zuerst die neue Version wählen.';
  if(Fi.err)return 'Diese Datei passt nicht.';
  if(!F)return 'Die Datei wird geprüft …';
  if(!F.ok)return F.ohneSig?'Ältere Version ohne Unterschrift: wird nicht installiert.':(F.gesperrt?'Diese Version hat der Admin für alle abgelehnt.':'Diese Datei lässt sich nicht installieren.');
  if(AU.mode==='direct'&&!(AU.orig&&AU.orig.ok))return 'Noch die installierte App-Datei wählen.';
  if(AU.mode==='browser'&&F.build<=bootInfo().fileBuild)return 'Diese Version ist nicht neuer.';
  if(auOlder(F)){var c=$('#auOld');if(!c||!c.checked)return 'Ältere Version: zuerst den Haken setzen.'}
  if(upinHas()&&!AU.pinOk)return 'Noch deinen PIN eingeben.';
  return ''}
auFootHTML=function(){
  if(AU.mode==='manual')return '<button class="btn primary" data-act="dlg-close">Schliessen</button>';
  var ready=auReady(),why=(ready||AU.busy)?'':auWarum();
  return (why?'<span class="auwarum">'+esc(why)+'</span>':'')+'<button class="btn" data-act="dlg-close"'+(AU.busy?' disabled':'')+'>Abbrechen</button><button class="btn primary" data-act="au-go"'+(ready?'':' disabled')+'>'+(AU.busy?'Wird installiert …':'Update installieren')+'</button>'};
var auR1HTMLV176=auR1HTML;
auR1HTML=function(){var Fi=AU.file,F=Fi&&Fi.info;
  if(!F||F.err||!F.app||!F.build||!F.complete||!F.sumOk)return auR1HTMLV176.apply(this,arguments);
  var v='Version '+esc(F.version||F.build);
  if(F.gesperrt)return '<ul class="auchk">'+auLi('bad',v+': vom Admin für alle abgelehnt. Wird nicht installiert.')+'</ul>';
  if(F.sig==='ok')return auR1HTMLV176.apply(this,arguments).replace('</ul>',auLi('ok','Vom Herausgeber unterschrieben')+'</ul>');
  if(F.ohneSig)return '<ul class="auchk">'+auLi('bad',v+': ältere Version ohne Unterschrift (vor 1.77). Wird nicht installiert.')+'</ul>';
  if(F.fremd)return '<ul class="auchk">'+auLi('bad',v+': nicht vom Herausgeber. Das Gerät wird gesperrt.')+'</ul>';
  return '<ul class="auchk">'+auLi('bad','Die Unterschrift liess sich hier nicht prüfen. Nicht installieren.')+'</ul>'};
var auPickFileV176=auPickFile;
auPickFile=async function(f){var r=await auPickFileV176.apply(this,arguments),Fi=AU.file,F=Fi&&Fi.info;
  if(F&&F.fremd){try{auPaint()}catch(e){}
    await geraetSperren('Fremde App-Version gewählt','Datei «'+String(Fi.name||'').slice(0,80)+'», Version '+(F.version||F.build))}
  return r};
/* nach einer Installation direkt in die App-Datei (Computer): die neue Version für andere Geräte merken */
var auDoneV176=auDone;
auDone=function(info){try{var F=AU.file;if(AU.mode==='direct'&&F&&F.bytes&&F.info&&F.info.sig==='ok'){UpdStore.set('shareApp',F.bytes);UpdStore.set('shareMeta',{b:F.info.build})}}catch(e){}
  return auDoneV176.apply(this,arguments)};

/* ---------- Neue Versionen mit dem Abgleich ---------- */
var APP_EIGEN=null;
/* geprüfte Bytes der laufenden Version (für andere Geräte), sonst null */
async function appEigene(){if(APP_EIGEN)return APP_EIGEN;if(APP_BUILD_NR<SIG_AB)return null;
  var cand=[];
  try{var sm=await UpdStore.get('shareMeta');if(sm&&sm.b===APP_BUILD_NR){var s=await UpdStore.get('shareApp');if(s)cand.push(s)}}catch(e){}
  try{if(bootFromStore()){var b=await UpdStore.get('bootApp');if(b)cand.push(b)}}catch(e){}
  if(location.protocol!=='file:'){try{var r=await fetch(location.href.split('#')[0],{cache:'no-store'});if(r.ok)cand.push(new Uint8Array(await r.arrayBuffer()))}catch(e){}}
  for(var i=0;i<cand.length;i++){var u=cand[i] instanceof Uint8Array?cand[i]:new Uint8Array(cand[i]);
    try{var info=await auCheck(u);if(info.ok&&info.build===APP_BUILD_NR){APP_EIGEN=u;return u}}catch(e){}}
  return null}
function appPaket(u){return {b:APP_BUILD_NR,ver:APP_VERSION,stand:appMeta('servicemappe-stand'),html:TD.decode(u)}}
function appPendMeta(){try{var m=JSON.parse(lsGet('servicemappe.appPend')||'null');return m&&m.b>APP_BUILD_NR?m:null}catch(e){return null}}
async function appPendWeg(){try{localStorage.removeItem('servicemappe.appPend')}catch(e){}try{await UpdStore.del('pendApp');await UpdStore.del('pendMeta')}catch(e){}}
function appPendSetzen(m){lsSet('servicemappe.appPend',JSON.stringify(m));UpdStore.set('pendMeta',m)}
function appWarnung(t){try{setTimeout(function(){toast(t)},300)}catch(e){}}
function appAbText(m){return fmtStamp(m.ab)}
/* empfangene Version prüfen und bis zur Zustimmung ablegen */
async function appEmpfangen(app,dev,weg){
  if(!app||typeof app.html!=='string'||APP_BUILD_NR<SIG_AB)return false;
  var b=+app.b||0,von=String((dev&&dev.name)||'einem anderen Gerät').slice(0,40);if(b<=APP_BUILD_NR||b<=appNeinB()||appGesperrt(b))return false;
  var pm=appPendMeta();if(pm&&pm.b>=b)return false;
  var u=TE.encode(app.html),info=await auCheck(u);
  if(!(info.ok&&info.build===b)){
    if(info.fremd||info.sig==='bad'||info.sig==='none'){
      try{audit('Fremde App-Version abgewiesen ('+weg+', von «'+von+'»): Version '+(info.version||b)+' ist nicht vom Herausgeber unterschrieben')}catch(e){}
      appWarnung('Mit dem Abgleich kam eine App-Version, die nicht vom Herausgeber stammt (von «'+von+'»). Sie wurde verworfen.')}
    return false}
  var h=await auSha(u);
  if(!(await UpdStore.set('pendApp',u)))return false;
  var meta={b:b,ver:info.version||String(b),stand:info.stand||'',h:h,von:von,weg:weg,at:Date.now()};
  await UpdStore.set('pendMeta',meta);lsSet('servicemappe.appPend',JSON.stringify(meta));
  try{audit('Neue App-Version '+meta.ver+' mit dem Abgleich erhalten ('+weg+', von «'+von+'»), vom Herausgeber unterschrieben')}catch(e){}
  APP_FRAGE.nein=false;appFrageBald();return true}
/* Server: Pakete «app-<Build>» */
async function appSrvEintrag(e){var b=parseInt(String(e.dev).slice(4),10)||0;
  if(b>(+lsGet('servicemappe.srvAppMax')||0))lsSet('servicemappe.srvAppMax',String(b));
  if(APP_BUILD_NR<SIG_AB||b<=APP_BUILD_NR||b<=appNeinB()||appGesperrt(b))return;
  var pm=appPendMeta();if(pm&&pm.b>=b)return;
  var buf=new Uint8Array(await (await srvFetch('a=get&seq='+e.seq,{timeout:300000})).arrayBuffer());
  var P=await QRS.parse(buf,Sec.expKey),d=P&&P.d;if(!d||!d.app)return;
  await appEmpfangen(d.app,d.dev,'Server')}
async function appSrvSenden(){
  if(APP_BUILD_NR<SIG_AB||!srvBereit()||appGesperrt(APP_BUILD_NR)||(+lsGet('servicemappe.srvAppMax')||0)>=APP_BUILD_NR)return false;
  var u=await appEigene();if(!u)return false;
  var payload={v:PAYLOAD_NR,t:Date.now(),dev:Dev.info(),by:userName(),cases:[],app:appPaket(u)};
  var B=await QRS.build(payload,Sec.expKey,null),id=newId(),CH=4*1048576,n=Math.max(1,Math.ceil(B.length/CH));
  for(var i=0;i<n;i++)await srvFetch('a=put&id='+encodeURIComponent(id)+'&i='+i+'&n='+n,{method:'POST',body:B.subarray(i*CH,Math.min(B.length,(i+1)*CH)),headers:{'Content-Type':'application/octet-stream','X-Dev':'app-'+APP_BUILD_NR},timeout:300000});
  lsSet('servicemappe.srvAppMax',String(APP_BUILD_NR));
  try{audit('App-Version '+APP_VERSION+' für die anderen Geräte auf den Server gelegt')}catch(e){}
  return true}
/* Abgleich per Datei: mit, wenn das andere Gerät eine ältere Version ab 1.77 hat */
var QRS_APP_MIT=null;
async function appFuerZiel(target){try{if(!target||APP_BUILD_NR<SIG_AB||appGesperrt(APP_BUILD_NR))return null;var e=SyncLog.get()[target],pb=e?(+e.b||0):0;
  if(!(pb>=SIG_AB&&pb<APP_BUILD_NR))return null;var u=await appEigene();return u?appPaket(u):null}catch(e){return null}}
/* Zustimmung auf dem empfangenden Gerät: Zulassen (aktiv nach einem Tag), Später, Ablehnen */
var APP_FRAGE={t:null,nein:false};
function appOffen(){var m=appPendMeta();return m&&!m.ja?m:null}
function appFrageBald(){if(APP_FRAGE.t||APP_FRAGE.nein||!appOffen())return;var n=0;
  APP_FRAGE.t=setInterval(function(){n++;if(n>400||!Auth.unlocked||!appOffen()){clearInterval(APP_FRAGE.t);APP_FRAGE.t=null;return}
    if(document.querySelector('#scrim')||!srvRuhig())return;clearInterval(APP_FRAGE.t);APP_FRAGE.t=null;appFrage()},1500)}
function appFrage(){var m=appPendMeta();if(!m||!Auth.unlocked)return;var ab=Date.now()+APP_PUFFER;
  openDialog('<h2>Neue Version</h2><p>Version <b>'+esc(m.ver)+'</b>'+(m.stand?' (Stand '+esc(standText(m.stand))+')':'')+' ist mit dem Abgleich angekommen, von «'+esc(m.von)+'».</p>'+
    '<ul class="auchk">'+auLi('ok','Vom Herausgeber unterschrieben')+auLi('ok','Jetzt installiert: Version '+esc(APP_VERSION)+'. Deine Daten bleiben.')+'</ul>'+
    '<p>Zulassen? Zur Sicherheit wird sie erst nach einem Tag aktiv, ab <b>'+esc(fmtStamp(ab))+'</b> beim nächsten Start oder Sperren der App. Bis dahin lässt sie sich unter Einstellungen › App-Version noch ablehnen.</p>'+
    '<div class="foot"><button class="btn" data-act="appneu-nein">Ablehnen</button><button class="btn" data-act="appneu-spaeter">Später</button><button class="btn primary" data-act="appneu-ja">Zulassen</button></div>',{center:true,modal:true})}
function appZulassen(){var m=appPendMeta();if(!m)return;m.ja=Date.now();m.ab=m.ja+APP_PUFFER;appPendSetzen(m);
  try{audit('Neue App-Version '+m.ver+' zugelassen, aktiv ab '+appAbText(m))}catch(e){}
  closeDialog();toast('Zugelassen: Version '+m.ver+' wird ab '+appAbText(m)+' aktiv. Bis dahin lässt sie sich noch ablehnen.');try{refreshView()}catch(e){}}
function appAblehnen(){var m=appPendMeta();if(!m)return;lsSet('servicemappe.appNein',String(Math.max(appNeinB(),m.b)));appPendWeg();
  try{audit('Neue App-Version '+m.ver+' abgelehnt'+(m.ja?' (war zugelassen)':''))}catch(e){}
  closeDialog();toast('Abgelehnt: Version '+m.ver+' wird auf diesem Gerät nicht installiert.');try{refreshView()}catch(e){}}
/* zugelassene Version nach dem Puffer aktivieren: nur ohne Anmeldung (Start oder Sperren), dann neu laden */
async function appPendInstallKern(m){
  if(!bootCan())return 'Hier lässt sich keine Version ablegen.';
  var u=await UpdStore.get('pendApp');if(!u){await appPendWeg();return 'Die Version ist nicht mehr da.'}
  u=u instanceof Uint8Array?u:new Uint8Array(u);
  var info=await auCheck(u);if(!(info.ok&&info.build===m.b&&(await auSha(u))===m.h)){await appPendWeg();return 'Die abgelegte Version stimmt nicht und wurde verworfen.'}
  var pApp=await UpdStore.get('bootApp'),pMeta=await UpdStore.get('bootMeta'),pFlag=lsGet(BOOT_K);
  async function undo(){if(pApp)await UpdStore.set('bootApp',pApp);else await UpdStore.del('bootApp');if(pMeta)await UpdStore.set('bootMeta',pMeta);else await UpdStore.del('bootMeta');
    try{if(pFlag!=null)localStorage.setItem(BOOT_K,pFlag);else localStorage.removeItem(BOOT_K)}catch(e){}}
  if(!(await UpdStore.set('bootApp',u))){await undo();return 'Zu wenig Speicherplatz.'}
  var back=await UpdStore.get('bootApp');if(!(back&&back.length===u.length&&(await auSha(back))===m.h)){await undo();return 'Ablegen fehlgeschlagen.'}
  var meta={b:m.b,ver:m.ver,h:m.h,at:Date.now(),from:APP_BUILD_NR};await UpdStore.set('bootMeta',meta);
  lsSet(BOOT_K,JSON.stringify({v:1,b:meta.b,ver:meta.ver,h:meta.h,at:meta.at,n:0}));
  var chk=bootRec();if(!chk||chk.b!==meta.b||chk.h!==meta.h){await undo();return 'Der Merker liess sich nicht ablegen.'}
  lsSet('servicemappe.updJust',JSON.stringify({from:APP_VERSION,fromBuild:APP_BUILD_NR,to:meta.ver,toBuild:meta.b,file:'',mode:'browser',at:Date.now()}));
  try{localStorage.removeItem('servicemappe.appPend')}catch(e){}try{await UpdStore.del('pendApp');await UpdStore.del('pendMeta')}catch(e){}
  return ''}
var APP_AKTIV=false;
async function appFaelligPruefen(){if(APP_AKTIV||(typeof Auth!=='undefined'&&Auth.unlocked)||sperreGrund())return;
  var m=appPendMeta();if(!m||!m.ja||!(m.ab<=Date.now()))return;
  if(appGesperrt(m.b)){await appPendWeg();return}
  APP_AKTIV=true;var f=await appPendInstallKern(m);
  if(f){APP_AKTIV=false;console.warn('Neue Version nicht aktiviert: '+f);return}
  try{bootHint()}catch(e){}setTimeout(function(){try{location.reload()}catch(e){}},300)}
/* Einstellungen › App-Version: wartende oder zugelassene Version, Admin: für alle ablehnen */
var bootCardHTMLV176=bootCardHTML;
bootCardHTML=function(){var h=bootCardHTMLV176.apply(this,arguments),m=appPendMeta(),x='';
  if(m&&!m.ja)x+='<div class="note gold apppend"><span><b>Version '+esc(m.ver)+'</b> ist mit dem Abgleich angekommen (von «'+esc(m.von)+'»), vom Herausgeber unterschrieben.</span><button type="button" class="btn sm" data-act="appneu-nein">Ablehnen</button><button type="button" class="btn sm primary" data-act="appneu-ja">Zulassen</button></div>';
  if(m&&m.ja)x+='<div class="note gold apppend"><span><b>Version '+esc(m.ver)+'</b> ist zugelassen und wird ab <b>'+esc(appAbText(m))+'</b> aktiv, beim nächsten Start oder Sperren der App.</span><button type="button" class="btn sm" data-act="appneu-nein">Ablehnen</button></div>';
  try{if(Auth.unlocked&&isAdmin()){var vb=Math.max(APP_BUILD_NR,m?m.b:0),vv=m&&m.b>APP_BUILD_NR?m.ver:APP_VERSION,gs=appSperreListe();
    if(vb>=SIG_AB&&gs.indexOf(vb)<0)x+='<p class="hint" style="margin:0 0 12px">Version '+esc(vv)+' wird mit dem Abgleich an die anderen Geräte verteilt. Ein Problem damit? <button type="button" class="linkbtn inline" data-act="appsperre-an" data-b="'+vb+'">Für alle ablehnen</button></p>';
    gs.forEach(function(b){x+='<p class="hint" style="margin:0 0 12px">Version mit Build '+b+' ist für alle abgelehnt. <button type="button" class="linkbtn inline" data-act="appsperre-aus" data-b="'+b+'">Wieder freigeben</button></p>'})}}catch(e){}
  return x+h};
/* nach dem Server-Abgleich und nach dem Anmelden fragen; beim Start und Sperren die zugelassene Version aktivieren */
var srvAbgleichV176=srvAbgleich;
srvAbgleich=async function(){var r=await srvAbgleichV176.apply(this,arguments);try{if(appOffen())appFrageBald()}catch(e){}return r};
var openSessionV176=openSession;
openSession=async function(){var r=await openSessionV176.apply(this,arguments);try{setTimeout(appSperreAbgleichen,1400);if(appOffen())setTimeout(appFrageBald,2500)}catch(e){}return r};
var renderLockV177=renderLock;
renderLock=async function(){var r=await renderLockV177.apply(this,arguments);setTimeout(appFaelligPruefen,600);return r};
/* aufräumen: Wartendes, das nicht mehr neuer ist; alte Kopie für andere Geräte */
setTimeout(function(){try{if(!appPendMeta()){try{localStorage.removeItem('servicemappe.appPend')}catch(e){}UpdStore.get('pendMeta').then(function(m){if(m)appPendWeg()})}
  UpdStore.get('shareMeta').then(function(m){if(m&&m.b<APP_BUILD_NR){UpdStore.del('shareApp');UpdStore.del('shareMeta')}})}catch(e){}},5000);

/* ---------- Klicks ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled)return;var act=b.dataset.act;
  if(['au-pin-neu','appneu-ja','appneu-nein','appneu-spaeter','appneu-frage','appsperre-an','appsperre-aus'].indexOf(act)<0)return;ev.preventDefault();ev.stopPropagation();
  if(act==='au-pin-neu'){AU.pinNeu=true;auPinPaint();auPaint();return}
  if(act==='appneu-ja'){appZulassen();return}
  if(act==='appneu-nein'){var m=appPendMeta();if(!m)return;confirmDialog('Version '+m.ver+' ablehnen?','Sie wird auf diesem Gerät nicht installiert. Eine spätere Version kommt wieder mit dem Abgleich.','Ablehnen',function(){appAblehnen()});return}
  if(act==='appneu-spaeter'){APP_FRAGE.nein=true;closeDialog();toast('Die neue Version wartet unter Einstellungen › App-Version.');return}
  if(act==='appneu-frage'){APP_FRAGE.nein=false;appFrage();return}
  if(act==='appsperre-an'||act==='appsperre-aus'){var vb=+b.dataset.b,an=act==='appsperre-an';
    confirmDialog(an?'Version für alle ablehnen?':'Version wieder freigeben?',an?'Die Version wird nicht mehr verteilt. Wartende und zugelassene Installationen auf den anderen Geräten fallen nach dem Abgleich weg; von Hand lässt sie sich nicht mehr installieren. Geräte, auf denen sie schon läuft, bleiben dabei.':'Die Version wird wieder verteilt und lässt sich wieder installieren.',an?'Für alle ablehnen':'Freigeben',
      function(){appSperreSetzen(vb,an).then(function(ok){toast(ok?(an?'Für alle abgelehnt. Jetzt abgleichen.':'Wieder freigegeben. Jetzt abgleichen.'):'Nur als Admin möglich.');try{refreshView()}catch(e){}})});return}},true);

/* ===== 1.78: Handy-Darstellung in der Android-App =====
   Ränder: Die Android-App misst, wie viel der Seite unter der Statusleiste, der Kamera-Aussparung und den Handytasten liegt,
   und gibt es als window.__smIns und CSS-Variablen --sm-sat/--sm-sar/--sm-sab/--sm-sal weiter (MainActivity, ab 1.78).
   Die Seite nimmt jeweils den grösseren Wert von diesen und env(safe-area-inset-*) (CSS: --sat/--sar/--sab/--sal).
   Startet eine gespeicherte Version (document.write), ist das Dokument neu: darum hier die gemeldeten Werte nochmals setzen.
   Schrift: Die Android-App zeigt Text immer in 100 % (setTextZoom), unabhängig von der Systemschrift des Handys. */
function smInsAnwenden(){try{
  var i=window.__smIns,s=document.documentElement&&document.documentElement.style;if(!i||typeof i!=='object'||!s)return;
  [['t','--sm-sat'],['r','--sm-sar'],['b','--sm-sab'],['l','--sm-sal']].forEach(function(p){var v=Number(i[p[0]]);if(isFinite(v)&&v>=0&&v<300)s.setProperty(p[1],v+'px')})
}catch(e){}}
smInsAnwenden();
window.addEventListener('sm-ins',smInsAnwenden);
function smRaender(){var d=null,r={t:0,r:0,b:0,l:0};try{
  d=document.createElement('div');
  d.style.cssText='position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:var(--sat) var(--sar) var(--sab) var(--sal)';
  document.body.appendChild(d);var c=getComputedStyle(d);
  r={t:Math.round(parseFloat(c.paddingTop)||0),r:Math.round(parseFloat(c.paddingRight)||0),b:Math.round(parseFloat(c.paddingBottom)||0),l:Math.round(parseFloat(c.paddingLeft)||0)}
}catch(e){}try{if(d)d.remove()}catch(e){}return r}

/* ===== 1.79: QR-Code der Einladung auch aus einem Bild (Screenshot, Foto aus der Galerie oder vom PC) =====
   Handy und APK: im Fenster zum QR-Code neben «Fotoapparat öffnen» neu «Bild wählen».
   PC und Windows-App: «QR-Code als Bild laden» auf dem leeren Gerät und bei «QR-Code vom Admin-Gerät»; die Bildauswahl öffnet sich gleich. */
inviteScan=async function(){
  var pc=isPC();
  var txt=await Scan.open(pc?'QR-Code als Bild laden':'QR-Code fotografieren',
    pc?'Ein Bild mit dem QR-Code vom Admin-Gerät wählen, z. B. einen Screenshot (Admin › Abgleich & Geräte › «QR-Code zeigen»).'
      :'Den QR-Code auf dem Admin-Gerät fotografieren oder ein Bild davon wählen, z. B. einen Screenshot (Admin › Abgleich & Geräte › «QR-Code zeigen»).',['SMPI1']);
  if(!txt)return;applyInviteText(txt);
};
Scan.vonBild=false;
/* am PC öffnet sich gleich die Bildauswahl statt des Fotoapparats */
Scan.start=function(){try{var f=$(isPC()?'#scanPick':'#scanFile');if(f)f.click()}catch(e){}};
var scanOpenV178=Scan.open;
Scan.open=function(title,hint,pref){
  var pc=isPC(),cb=$('#scanCamBtn');if(cb)cb.hidden=pc;
  Scan.vonBild=pc;
  var p=scanOpenV178.apply(this,arguments);
  if(pc)Scan.msg('Bild mit dem QR-Code wählen, z. B. einen Screenshot vom Admin-Gerät.');
  return p;
};
var scanMsgV178=Scan.msg;
Scan.msg=function(t){t=String(t||'');
  if(/^Fotoapparat öffnen, den QR-Code/.test(t))t='Fotoapparat öffnen und den QR-Code formatfüllend und scharf fotografieren, oder «Bild wählen» (z. B. Screenshot).';
  else if(/^Kein Code erkannt/.test(t)&&Scan.vonBild)t='Kein Code erkannt. Ein Bild wählen, auf dem der QR-Code ganz und scharf zu sehen ist'+(isPC()?'.':', oder ihn fotografieren.');
  else if(/^Das Foto konnte nicht gelesen werden/.test(t)&&Scan.vonBild)t='Das Bild konnte nicht gelesen werden.';
  else if(/^Foto wird gelesen/.test(t)&&Scan.vonBild)t='Bild wird gelesen …';
  return scanMsgV178.call(this,t)};
(function(){
  var pick=$('#scanPick'),cam=$('#scanFile');
  if(pick)pick.addEventListener('change',function(){var f=this.files&&this.files[0];this.value='';if(f){Scan.vonBild=true;Scan.fromFile(f)}});
  if(cam)cam.addEventListener('change',function(){Scan.vonBild=false},true);
})();

/* ===== 1.80: «Administrativ/Docs» nur noch im Menü ⋯ =====
   Nicht mehr als Reiter im Auftrag und nicht mehr im Blatt «Wer bezahlt …», wenn es über die Statuszeile (Art, Abrechnung, Status)
   oder «Abrechnung ändern» geöffnet wird. Über ⋯ (im Auftrag und im Servicegang) bleibt es wie bisher. */
var ABR_ADM=false;
var abrMenuV179=abrMenu;
abrMenu=function(a){ABR_ADM=!!abrMenu.ueberMenue;abrMenu.ueberMenue=false;return abrMenuV179.apply(this,arguments)};
auftragMenu=function(){var a=A();if(a){abrMenu.ueberMenue=true;abrMenu(a)}};

/* ===== 1.80: Regeln für Seitenumbrüche in Briefen und Berichten =====
   Briefe (Rechnung, Mahnung, Kostenvoranschlag, Erste Übersicht, Zahlungsbriefe), Berichte (Infoblatt, Gutschrift, Werkstattrapport):
   1. Ein Absatz bis 4 Zeilen wird nie getrennt. Längere Absätze: unten mindestens 2 Zeilen, auf der neuen Seite mindestens 2 Zeilen.
   2. Ein Zwischentitel steht nie allein unten: Platz für den Titel und 4 Zeilen, sonst kommt er auf die neue Seite.
   3. Der Schluss bleibt zusammen: letzter Absatz (oder dessen letzte 2 Zeilen), Gruss und SERVICEMAPPE AG.
   4. Bliebe auf einer Folgeseite nur ein kleiner Rest (höchstens ein Drittel der Seite), wird der Brief mit engeren Abständen
      neu gesetzt (80 %, dann 65 %), damit der Rest noch auf die Seite davor passt.
   5. Kostenvoranschlag: Geht der Brief trotzdem auf eine zweite Seite, folgen die Antwortmöglichkeiten gleich dort
      («Die Möglichkeiten finden Sie unten.») statt auf einer eigenen dritten Seite. Klappt nichts davon, bleibt der normale Satz. */
var SM_DICHTE=1,SM_SAMMLER=null,SM_ANTWORT=false;
function smAntwortH(w){return 360}
/* Höhe des Schlusses: Kostenvoranschlag (Abstand 12, Gruss, Abstand 10, SERVICEMAPPE AG), sonst Briefe (Abstand 14, Gruss, Abstand 26, SERVICEMAPPE AG) */
function smSchlussH(w,typ){var D=(w&&w.dichte)||1;return Math.ceil(typ==='kv'?22*D+36:40*D+22)}
var letterDocV179=letterDoc;
letterDoc=async function(lg,st,mail){
  var D=SM_DICHTE,sm=SM_SAMMLER,an=SM_ANTWORT;   /* vor dem ersten await lesen: gilt für genau diesen Brief */
  var w=await letterDocV179.apply(this,arguments);
  try{smBriefRegeln(w,D);w.antwortDirekt=!!an;if(sm)sm.push(w)}catch(e){console.warn('Umbruch-Regeln',e)}
  return w};
function smBriefRegeln(w,D){
  w.dichte=D;w.seiten=[];w.imNeed=false;
  var addV=w.addPage,needV=w.need,gapV=w.gap,barV=w.bar;
  w.addPage=function(small){var n=w.seiten.length;if(n)w.seiten[n-1].ende=w.y;var p=addV.apply(this,arguments);w.seiten.push({auto:!!w.imNeed,start:w.y,ende:null});return p};
  w.need=function(h){w.imNeed=true;try{return needV.apply(this,arguments)}finally{w.imNeed=false}};
  w.gap=function(n){return gapV.call(this,(+n||0)*D)};
  w.para=function(s,size,o){o=o||{};var f=w.F[o.font||'r'],x=o.x||w.L,wd=o.w||(w.R-x),sz=size*(w.FS?(w.SF||1):1),lh=o.lh||size*1.42,kn=+o.keepNext||0;
    var pars=String(s==null?'':s).split('\n'),letzter=-1;pars.forEach(function(p,i){if(p.trim())letzter=i});
    pars.forEach(function(par,pi){
      if(!par.trim()){w.y-=size*0.7*D;return}
      var ls=pdfWrap(f,w.clean(par),sz,wd),n=ls.length,k=pi===letzter?kn:0;
      if(n<=4)w.need(n*lh+k);else w.need(2*lh);
      ls.forEach(function(l,i){
        if(n>4&&i===n-2)w.need(2*lh+k);
        w.need(lh);w.page.drawText(l,{x:arX(l,x,wd,f,sz),y:w.y,size:sz,font:f,color:o.color||w.ink});w.y-=lh})})};
  w.bar=function(t){w.need(27+4*14.2);return barV.apply(this,arguments)};
}
/* kleiner Rest auf einer Folgeseite? */
function smKleinerRest(ws){return (ws||[]).some(function(w){var S=w.seiten||[];
  return S.some(function(s,i){if(!s.auto)return false;var ende=s.ende!=null?s.ende:(i===S.length-1?w.y:null);if(ende==null)return false;
    var voll=s.start-w.bottom,belegt=s.start-ende;return voll>0&&belegt<=voll/3})})}
function smSeitenZahl(sm){return sm.reduce(function(s,w){return s+((w.pages&&w.pages.length)||0)},0)}
function smAutoSeite(sm){return sm.some(function(w){return (w.seiten||[]).some(function(s){return s.auto})})}
/* Satz-Varianten: zuerst normal. Engere Abstände nur bei einem kleinen Rest, «Antwort direkt» nur, wenn der Brief auf eine zweite Seite geht.
   Eine Variante gilt nur, wenn sie weniger Seiten braucht und keinen kleinen Rest lässt; sonst bleibt der normale Satz. */
function smDichtSetzen(name,varianten){var f=window[name];if(typeof f!=='function'||f.smDicht)return;
  var g=async function(){var self=this,args=arguments,erst=null,n0=0,rest0=false,auto0=false;
    for(var i=0;i<varianten.length;i++){var sm=[],v=varianten[i];
      if(i>0&&((v.wenn==='rest'&&!rest0)||(v.wenn==='auto'&&!auto0)))continue;
      SM_DICHTE=v.d;SM_ANTWORT=!!v.antwort;SM_SAMMLER=sm;var pr;
      try{pr=f.apply(self,args)}finally{SM_DICHTE=1;SM_ANTWORT=false;SM_SAMMLER=null}
      var r=await pr;
      if(i===0){erst=r;if(!sm.length)return r;n0=smSeitenZahl(sm);rest0=smKleinerRest(sm);auto0=smAutoSeite(sm);if(!rest0&&!auto0)return r;continue}
      if(smSeitenZahl(sm)<n0&&!smKleinerRest(sm))return r}
    return erst};
  g.smDicht=true;window[name]=g}
smDichtSetzen('buildKvPdf',[{d:1},{d:0.8,wenn:'rest'},{d:0.65,wenn:'rest'},{d:1,antwort:true,wenn:'auto'}]);
['buildRechnungPdf','vkBriefPdf','buildVzPdf','buildGezPdf'].forEach(function(n){smDichtSetzen(n,[{d:1},{d:0.8,wenn:'rest'},{d:0.65,wenn:'rest'}])});

/* Berichte: gleiche Regeln 1 und 2 */
var reportDocV179=reportDoc;
reportDoc=async function(lg,opt){
  var o=await reportDocV179.apply(this,arguments);
  try{var paraV=o.para,barV=o.bar,needV=o.need,NOOP={drawText:function(){},drawLine:function(){},drawRectangle:function(){},drawImage:function(){},pushOperators:function(){}};
    o.para=function(s,size,opts){
      var p=o.page,y=o.y,h=0;o.page=NOOP;o.need=function(){};o.y=1e6;
      try{paraV.call(o,s,size,opts);h=1e6-o.y}catch(e){h=0}finally{o.page=p;o.y=y;o.need=needV}
      var lh=size*1.38,n=Math.round(h/lh);
      if(n>0&&n<=4)o.need(h+2);else if(n>4)o.need(2*size*1.4);
      return paraV.apply(this,arguments)};
    o.bar=function(t){o.need(30+4*13.5);return barV.apply(this,arguments)};
  }catch(e){console.warn('Umbruch-Regeln Bericht',e)}
  return o};

/* ===== 1.81: Formulare senden =====
   Am Handy (APK und Browser) über «Teilen» von Android, am PC als E-Mail für Outlook: Die App speichert eine E-Mail-Datei (.eml)
   mit Empfänger, Betreff, Text und dem PDF im Anhang. Öffnen genügt: Outlook zeigt sie als neue E-Mail zum Senden.
   Nach dem Erstellen eines Formulars fragt die App: Ansehen, Laden oder Senden. */
function sendenTeilen(){return canShareFiles()}
function sendenLabel(kurz){return sendenTeilen()?'Senden':(kurz?'Outlook':'Mit Outlook senden')}
function emlUtf8(s){return unescape(encodeURIComponent(String(s==null?'':s)))}
function emlZeilen(b64){return b64.replace(/.{1,76}/g,function(x){return x+'\r\n'})}
function emlWort(s){s=String(s==null?'':s).replace(/[\r\n]+/g,' ');if(/^[\x20-\x7e]*$/.test(s))return s;var out=[],cur='';
  for(var ch of s){var t=cur+ch;if(emlUtf8(t).length>45&&cur){out.push(cur);cur=ch}else cur=t}
  if(cur)out.push(cur);return out.map(function(x){return '=?UTF-8?B?'+btoa(emlUtf8(x))+'?='}).join('\r\n ')}
async function emlBauen(o){var gr='----=_STG_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10),L=['X-Unsent: 1'];
  var to=String(o.to||'').replace(/[\r\n,;]+/g,' ').trim();if(to)L.push('To: '+to);
  L.push('Subject: '+emlWort(o.subject||''),'MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+gr+'"','','This is a multi-part message in MIME format.','',
    '--'+gr,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',emlZeilen(btoa(emlUtf8(String(o.text||'').replace(/\r?\n/g,'\r\n')))));
  for(var i=0;i<(o.dateien||[]).length;i++){var f=o.dateien[i],nm=emlWort(f.name||('Anhang '+(i+1)+'.pdf'));
    L.push('--'+gr,'Content-Type: '+(f.mime||'application/pdf')+'; name="'+nm+'"','Content-Transfer-Encoding: base64','Content-Disposition: attachment; filename="'+nm+'"','',emlZeilen(await capB64(f.bytes,f.mime||'application/pdf')))}
  L.push('--'+gr+'--','');return L.join('\r\n')}
async function outlookMail(o,basis){
  try{var eml=await emlBauen(o),nm=capName(String(basis||'E-Mail').replace(/\.(pdf|eml)$/i,'')+'.eml');
    if(await saveFile(nm,new Blob([eml],{type:'message/rfc822'}),'message/rfc822')){toast('E-Mail für Outlook gespeichert: '+nm+'. Öffnen, Outlook zeigt sie mit dem PDF im Anhang.');return true}}
  catch(e){console.error(e);toast('Die E-Mail für Outlook liess sich nicht erstellen.')}
  return false}
function sendenText(a,titel){var k=kundeOf(a),EN=aLang(a)==='en',L;
  L=[(k?anredeZeile(k,DOCLG):(EN?'Dear Sir or Madam':t_('Sehr geehrte Damen und Herren')))+',','',(EN?'Please find attached: ':t_('Im Anhang finden Sie: '))+titel+'.','',
    EN?'If you have any questions, we are happy to help.':t_('Bei Fragen sind wir gerne für Sie da.'),'',EN?'Kind regards':t_('Freundliche Grüsse'),''];
  try{L=L.concat(mailSignatur())}catch(e){L.push(firmaName())}
  return L.join('\n')}
async function docSenden(a,d){
  if(!pSend()){lehrlingStop('Dokumente senden');return}
  try{var b=await docBytes(d),name=docFilename(a,d),titel=docTitel(d)||d.title||'Dokument',k=kundeOf(a);
    if(sendenTeilen()){var f=new File([b],name,{type:'application/pdf'});
      try{await navigator.share({files:[f],title:titel});audit('Dokument geteilt: '+titel)}catch(e){if(!(e&&e.name==='AbortError'))toast('Teilen nicht möglich.')}return}
    if(await outlookMail({to:(k&&k.email)||'',subject:titel+(a.nr&&String(titel).indexOf(a.nr)<0?' · '+a.nr:'')+(firmaName()?' · '+firmaName():''),text:sendenText(a,titel),dateien:[{name:name,bytes:b,mime:'application/pdf'}]},name))
      audit('Dokument als E-Mail-Datei gespeichert: '+titel)}
  catch(e){console.error(e);toast('Das Dokument liess sich nicht senden.')}}
/* Dokumente-Seite: «Senden» immer anbieten (am PC für Outlook) */
docShareEntry=async function(x){if(x&&x.kind==='doc')return docSenden(x.a,x.x)};
/* Nach dem Erstellen: Ansehen, Laden oder Senden (die Rechnung hat ihren eigenen Ablauf mit dem Versand) */
var DC=null;
var docCreateV180=docCreate;
docCreate=async function(a,typ,e,download,opt){
  if(!download||typ==='rechnung')return docCreateV180.apply(this,arguments);
  var d=await docCreateV180.call(this,a,typ,e,false,Object.assign({},opt||{},{silent:true}));
  if(d){DC={a:a.id,d:d.id};openDialog('<h2>'+esc(docTitel(d)||d.title||'PDF')+'</h2><p>Das PDF ist erstellt und im Auftrag unter Administrativ/Docs abgelegt.</p>'+
    '<div class="foot"><button class="btn" data-act="dc-ansehen">'+I.eye+'Ansehen</button><button class="btn" data-act="dc-laden">'+I.pdf+'Herunterladen</button><button class="btn primary" data-act="dc-senden">'+(sendenTeilen()?I.share:I.mail)+esc(sendenLabel(false))+'</button></div>',{center:true})}
  return d};
async function kvmOutlook(){if(!KVM)return;try{await KVM.ready}catch(e){toast('Das PDF konnte nicht erstellt werden.');return}
  if(!KVM.file){toast('Das PDF wird noch vorbereitet');return}if(!kvmFormOk())return;
  var to=$('#kvmTo').value.trim(),subj=$('#kvmSubj').value,body=$('#kvmBody').value,f=KVM.file,b=new Uint8Array(await f.arrayBuffer());
  if(await outlookMail({to:to,subject:subj,text:body,dateien:[{name:f.name,bytes:b,mime:'application/pdf'}]},f.name)){var la=mailLog('outlook');setTimeout(function(){nachMail(la)},300)}}

/* ===== 1.81: Abgleich übersichtlicher =====
   Kein Gerät mehr auswählen: «Datei senden» schickt alles, was ein anderes Gerät noch nicht bestätigt hat.
   Bestätigt wird automatisch: Jedes Paket nennt, bis wohin es die Daten der anderen Geräte schon hat (ack).
   Getrennt sichtbar: Server (zuletzt verbunden, gesendet, empfangen, Fehler) und manuell (Datei oder QR-Code).
   Protokoll: jeder Abgleich mit Zeit, Weg und Anzahl. Empfangene Datensätze zählen nicht mehr als «noch nicht gesendet». */
var AbgLog={get:function(){try{var a=JSON.parse(lsGet('servicemappe.abgLog')||'[]');return Array.isArray(a)?a:[]}catch(e){return []}},
  add:function(e){try{var a=this.get();e.at=e.at||Date.now();a.unshift(e);if(a.length>150)a.length=150;lsSet('servicemappe.abgLog',JSON.stringify(a))}catch(x){}}};
function abgJ(k){try{return JSON.parse(lsGet(k)||'null')}catch(e){return null}}
function abgPeers(){return SyncLog.list().filter(function(e){return e.id&&e.id!=='srv'})}
function abgSent(id){return +lsGet('servicemappe.qrSent.'+id)||0}
/* Ziel ohne Auswahl: das Gerät mit der ältesten Bestätigung; fehlt eine, alle Daten */
function abgZiel(){var P=abgPeers();if(!P.length)return '';var best='',bv=Infinity;
  for(var i=0;i<P.length;i++){var v=abgSent(P[i].id);if(v<=0)return '';if(v<bv){bv=v;best=P[i].id}}return best}
/* Bestätigungen: von welchem Gerät bis wohin alles da ist */
function abgAckMap(){try{return JSON.parse(lsGet('servicemappe.ackVon')||'{}')||{}}catch(e){return {}}}
function abgAcks(){var m=abgAckMap(),o={};Object.keys(m).forEach(function(k){if(+m[k]>0)o[k]=+m[k]});return o}
function abgNachEmpfang(d,n){if(!d||!d.dev||!d.dev.id||d.dev.id===Dev.id())return;var id=d.dev.id;
  if(d.rng&&isFinite(+d.rng.m)&&+d.rng.m>0){var m=abgAckMap(),cur=+m[id]||0,s=+d.rng.s||0;if(s<=0||s<=cur){m[id]=Math.max(cur,+d.rng.m);lsSet('servicemappe.ackVon',JSON.stringify(m))}}
  if(d.ack&&isFinite(+d.ack[Dev.id()])){var v=+d.ack[Dev.id()];if(v>abgSent(id)){lsSet('servicemappe.qrSent.'+id,String(v));SyncLog.add(d.dev,'tx',null)}}
  if(!(typeof SRV!=='undefined'&&SRV.busy)){var nm=String(d.dev.name||'Gerät');lsSet('servicemappe.manRx',JSON.stringify({at:Date.now(),n:n,d:nm}));AbgLog.add({k:'manuell',a:'rx',n:n,d:nm})}}
/* Empfangene Datensätze merken: sie zählen nicht als eigene Änderungen */
var ABG_RX=null;
function abgRxMap(){if(!ABG_RX){try{ABG_RX=JSON.parse(lsGet('servicemappe.rxMarks')||'{}')||{}}catch(e){ABG_RX={}}}return ABG_RX}
var abgRxT=null;
function abgRxMerk(id,u){var m=abgRxMap();m[id]=u;clearTimeout(abgRxT);abgRxT=setTimeout(function(){try{var lim=Math.min(abgSentMax(),+lsGet('servicemappe.qrSent.srv')||Infinity),k=Object.keys(m);
  if(k.length>3000)k.forEach(function(x){var c=Store.cases.get(x);if(!c||(c.updatedAt||0)!==m[x]||(isFinite(lim)&&m[x]<=lim))delete m[x]});lsSet('servicemappe.rxMarks',JSON.stringify(m))}catch(e){}},800)}
var mergeIncomingV180=mergeIncoming;
mergeIncoming=async function(x){var r=await mergeIncomingV180.apply(this,arguments);try{if(r&&r!=='hold'&&x&&x.id){var c=Store.cases.get(x.id);if(c)abgRxMerk(c.id,c.updatedAt||0)}}catch(e){}return r};
function abgOffen(seit){var m=abgRxMap(),n=0;Store.cases.forEach(function(c){var u=c.updatedAt||0;if(u>seit&&m[c.id]!==u)n++});return n}
function abgSentMax(){var mx=0;abgPeers().forEach(function(e){var v=abgSent(e.id);if(v>mx)mx=v});return mx}
function abgOffenServer(){return abgOffen(+lsGet('servicemappe.qrSent.srv')||0)}
function abgOffenManuell(){if(!abgPeers().length)return null;var t=abgSentMax();return t>0?abgOffen(t):null}
Sync.pending=function(){if(srvBereit())return abgOffenServer();var o=abgOffenManuell();return o||0};
/* Manuell gesendet (Datei geteilt oder gespeichert, QR-Code gezeigt) */
function abgManuellGesendet(p){var n=p&&p.count||0;lsSet('servicemappe.manTx',JSON.stringify({at:Date.now(),n:n}));AbgLog.add({k:'manuell',a:'tx',n:n})}
/* Server: Zeiten fürs Senden und Empfangen getrennt, Fehler und Ergebnisse ins Protokoll */
var srvAbgleichV180=srvAbgleich;
srvAbgleich=async function(still){var vorher=SRV.fehler,r=await srvAbgleichV180.apply(this,arguments);
  try{if(r!==null){var info=abgJ('servicemappe.srvInfo')||{},now=Date.now();
    if(r){if(info.tx)lsSet('servicemappe.srvTx',JSON.stringify({at:now,n:info.tx}));if(info.rx)lsSet('servicemappe.srvRx',JSON.stringify({at:now,n:info.rx}));
      if(info.tx||info.rx||!still)AbgLog.add({k:'server',a:'ok',tx:info.tx||0,rx:info.rx||0})}
    else if(SRV.fehler&&(SRV.fehler!==vorher||!still))AbgLog.add({k:'server',a:'err',t:SRV.fehler});
    abgStatusNeu()}}catch(e){}
  return r};
function abgZeit(o){return o&&o.at?fmtStamp(o.at)+(o.n!=null?' ('+o.n+')':''):'noch nie'}
function abgManFallback(dir){var mx=0;abgPeers().forEach(function(e){if((e[dir]||0)>mx)mx=e[dir]});return mx?{at:mx}:null}
function abgStatusHTML(){var h='<div class="abgstat">';
  h+='<div class="abgbox"><h3>Über Server'+(srvBereit()&&srvConf().auto?'<small>automatisch alle 5 Minuten</small>':'')+'</h3>';
  if(!srvBereit())h+='<p class="hint" style="margin:0">Nicht eingerichtet (Admin › Abgleich & Geräte).</p>';
  else{var last=+lsGet('servicemappe.srvLast')||0,f=SRV.fehler,o=abgOffenServer();
    h+=agRow('Zuletzt verbunden',last?esc(fmtStamp(last)):'noch nie',last?'':'warn')+agRow('Zuletzt gesendet',esc(abgZeit(abgJ('servicemappe.srvTx'))))+agRow('Zuletzt empfangen',esc(abgZeit(abgJ('servicemappe.srvRx'))))+
      agRow('Stand',SRV.busy?'läuft …':(f?esc(f):(o?o+(o===1?' Änderung wartet':' Änderungen warten'):'alles gesendet')),f?'warn':(o?'':'ok'))}
  h+='</div>';
  var tx=abgJ('servicemappe.manTx')||abgManFallback('tx'),rx=abgJ('servicemappe.manRx')||abgManFallback('rx'),om=abgOffenManuell();
  h+='<div class="abgbox"><h3>Manuell<small>Datei oder QR-Code</small></h3>'+agRow('Zuletzt gesendet',esc(abgZeit(tx)))+
    agRow('Zuletzt empfangen',rx&&rx.at?esc(fmtStamp(rx.at)+(rx.d?' von «'+rx.d+'»':'')+(rx.n!=null?' ('+rx.n+')':'')):'noch nie')+
    (om!=null?agRow('Seit der letzten Bestätigung',om?om+(om===1?' Änderung':' Änderungen'):'nichts Neues',om?'':'ok'):'')+'</div>';
  return h+'</div>'}
function abgStatusNeu(){try{document.querySelectorAll('.abgstat').forEach(function(st){var d=document.createElement('div');d.innerHTML=abgStatusHTML();st.replaceWith(d.firstChild)})}catch(e){}}
function abgKnoepfeHTML(){var s=srvBereit();
  return (s?'<button class="btn primary" data-act="srv-jetzt"'+(SRV.busy?' disabled':'')+'>'+I.sync+'Über Server abgleichen</button>':'')+
    '<button class="btn'+(s?'':' primary')+'" data-act="sync">'+I.share+'Manuell abgleichen (Datei / QR)</button><button class="btn" data-act="abg-protokoll">'+I.doc+'Protokoll</button>'}
function abgGeraeteHTML(){var P=abgPeers();if(!P.length)return '<p class="emptyline">Noch kein Abgleich mit einem anderen Gerät.</p>';
  return '<div class="abggeraete">'+P.map(function(e){var v=abgSent(e.id);
    return '<div class="agrow"><span><b>'+esc(e.name||'Gerät')+'</b><small>'+(e.rx?'empfangen '+esc(fmtStamp(e.rx)):'nie empfangen')+' · '+(v?'bestätigt '+esc(fmtStamp(v)):'noch keine Bestätigung')+'</small></span>'+
      '<button type="button" class="btn sm" data-act="abg-geraet-weg" data-id="'+esc(e.id)+'">Entfernen</button></div>'}).join('')+'</div>'+
    '<p class="hint" style="margin:6px 0 0">Ein Gerät, das nicht mehr gebraucht wird, hier entfernen. Sonst geht jeder Abgleich per Datei mit allen Änderungen seit seiner letzten Bestätigung.</p>'}
function abgProtokollDialog(){var L=AbgLog.get();
  var rows=L.slice(0,100).map(function(e){var weg=e.k==='server'?'Server':'Datei / QR',was=e.a==='err'?'Fehler':(e.a==='tx'?'Gesendet':(e.a==='rx'?'Empfangen':'Abgleich'));
    var det=e.a==='ok'?((e.tx||0)+' gesendet, '+(e.rx||0)+' empfangen'):(e.a==='err'?(e.t||''):((e.n!=null?e.n+' Datensätze':'')+(e.d?(e.n!=null?' · ':'')+'von «'+e.d+'»':'')));
    return '<tr'+(e.a==='err'?' class="abgerr"':'')+'><td data-l="Zeit">'+esc(fmtStamp(e.at))+'</td><td data-l="Weg">'+weg+'</td><td data-l="Was">'+was+'</td><td data-l="Details">'+esc(det)+'</td></tr>'}).join('');
  openDialog('<h2>Abgleich-Protokoll</h2>'+abgStatusHTML()+'<h3 class="sub3">Verlauf</h3>'+
    (rows?'<table class="mini abglog"><thead><tr><th>Zeit</th><th>Weg</th><th>Was</th><th>Details</th></tr></thead><tbody>'+rows+'</tbody></table>':'<p class="emptyline">Noch keine Einträge. Ab Version 1.81 steht hier jeder Abgleich.</p>')+
    '<h3 class="sub3">Andere Geräte</h3>'+abgGeraeteHTML()+
    '<div class="foot">'+(srvBereit()?'<button class="btn" data-act="srv-jetzt">'+I.sync+'Über Server</button>':'')+'<button class="btn" data-act="sync">Manuell</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>')}
/* Abgleich & Geräte: Stand getrennt nach Server und manuell, Knöpfe klar benannt */
var admGerHTMLV180=admGerHTML;
admGerHTML=function(){var h=admGerHTMLV180.apply(this,arguments);try{var d=document.createElement('div');d.innerHTML=h;var card=d.querySelector('.agcard');
  if(card){var st=card.querySelector('.agstat');if(st){var x=document.createElement('div');x.innerHTML=abgStatusHTML();st.replaceWith(x.firstChild)}
    var ac=card.querySelector('.actions');if(ac){var bk=ac.querySelector('[data-act="backup-now"]');ac.innerHTML=abgKnoepfeHTML()+(bk?bk.outerHTML:'')}
    var det=card.querySelector('details.agdet');if(det)det.remove()}
  h=d.innerHTML}catch(e){console.warn(e)}return h};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b)return;var act=b.dataset.act;
  if(act==='doc-send'){ev.preventDefault();ev.stopPropagation();var a=rec(b.dataset.aid),d=a?(a.docs||[]).filter(function(y){return y.id===b.dataset.id})[0]:null;if(a&&d)docSenden(a,d);return}
  if(act==='dc-ansehen'||act==='dc-laden'||act==='dc-senden'){ev.preventDefault();ev.stopPropagation();var a2=DC&&rec(DC.a),d2=a2?(a2.docs||[]).filter(function(y){return y.id===DC.d})[0]:null;if(!a2||!d2){closeDialog();return}
    if(act==='dc-ansehen'){docPopup('d:'+a2.id+':'+d2.id);return}closeDialog();if(act==='dc-laden')docDownload(a2,d2);else docSenden(a2,d2);return}
  if(act==='kvm-outlook'){ev.preventDefault();ev.stopPropagation();kvmOutlook();return}
  if(act==='abg-protokoll'){ev.preventDefault();ev.stopPropagation();abgProtokollDialog();return}
  if(act==='abg-geraet-weg'){ev.preventDefault();ev.stopPropagation();var id=b.dataset.id,e=SyncLog.get()[id];if(!id||!e)return;
    confirmDialog('Gerät entfernen?','«'+(e.name||'Gerät')+'» wird aus der Liste der abgeglichenen Geräte entfernt. Gleicht es später wieder ab, erscheint es von selbst wieder; es bekommt dann alle Daten.','Entfernen',function(){
      var l=SyncLog.get();delete l[id];lsSet('servicemappe.syncLog',JSON.stringify(l));try{localStorage.removeItem('servicemappe.qrSent.'+id)}catch(x){}var m=abgAckMap();delete m[id];lsSet('servicemappe.ackVon',JSON.stringify(m));
      AbgLog.add({k:'manuell',a:'info',d:e.name||'Gerät',t:'entfernt'});toast('Gerät entfernt');abgProtokollDialog()});return}
},true);

