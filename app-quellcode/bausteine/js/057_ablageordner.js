/* ⟪Baustein ablage⟫ */

/* ===== 2.9.6: Ablageordner =====
   Einmal einen Ordner wählen (oder darin einen neuen anlegen), danach landen alle Dateien der App dort:
   Android-App: Ordner-Dialog von Android (Plugin «Ablage», Berechtigung bleibt gespeichert).
   Windows-App, Chrome, Edge: Ordner-Auswahl des Browsers (File System Access), der Ordner wird gemerkt.
   Sonst bleibt es beim Download-Ordner. */
var ABL={info:null,handle:null,frage:false};
function ablAndroid(){try{return capNativ()&&capHat('Ablage')}catch(e){return false}}
function ablFs(){return !ablAndroid()&&typeof window.showDirectoryPicker==='function'}
function ablOrt(){return ABL.info&&ABL.info.name?(ABL.info.pfad||ABL.info.name):'Dokumente › Davids APP'}
function ablKann(){return ablAndroid()||ablFs()}
function ablLs(k,v){try{if(v===undefined)return localStorage.getItem('davidsapp.ablage.'+k);if(v===null)localStorage.removeItem('davidsapp.ablage.'+k);else localStorage.setItem('davidsapp.ablage.'+k,v)}catch(e){return null}}
/* Ordner-Handle im IndexedDB des Browsers (nur so überlebt es einen Neustart) */
function ablDb(){return new Promise(function(ok,no){try{var r=indexedDB.open('davidsapp-ablage',1);r.onupgradeneeded=function(){r.result.createObjectStore('h')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}catch(e){no(e)}})}
async function ablDbGet(){try{var db=await ablDb();return await new Promise(function(ok){var q=db.transaction('h').objectStore('h').get('ordner');q.onsuccess=function(){ok(q.result||null)};q.onerror=function(){ok(null)}})}catch(e){return null}}
async function ablDbSet(h){try{var db=await ablDb();await new Promise(function(ok){var t=db.transaction('h','readwrite');if(h)t.objectStore('h').put(h,'ordner');else t.objectStore('h').delete('ordner');t.oncomplete=ok;t.onerror=ok})}catch(e){}}
async function ablStatus(){
  if(ablAndroid()){try{var r=await capRufen('Ablage','status',{});ABL.info=r&&r.ok?{name:r.name||'',pfad:r.pfad||''}:null;if(r&&r.verloren)ABL.info={verloren:true}}catch(e){ABL.info=null}return ABL.info}
  if(ablFs()){if(!ABL.handle)ABL.handle=await ablDbGet();ABL.info=ABL.handle?{name:ABL.handle.name,pfad:ABL.handle.name}:null;return ABL.info}
  ABL.info=null;return null}
async function ablWaehlen(){
  try{
    if(ablAndroid()){var r=await capRufen('Ablage','waehlen',{});if(r&&r.ok){ABL.info={name:r.name||'',pfad:r.pfad||''};ablLs('gesetzt','1');toast('Ablageordner · '+(r.pfad||r.name));return true}return false}
    if(ablFs()){var h=await window.showDirectoryPicker({id:'davidsapp',mode:'readwrite',startIn:'documents'});
      if(h.requestPermission&&(await h.requestPermission({mode:'readwrite'}))!=='granted'){toast('Ohne Erlaubnis kann die App dort nicht speichern.');return false}
      ABL.handle=h;await ablDbSet(h);ABL.info={name:h.name,pfad:h.name};ablLs('gesetzt','1');toast('Ablageordner · '+h.name);return true}
  }catch(e){if(!/abort|cancel|abgebrochen/i.test(String(e&&(e.name||e.message||e))))toast('Der Ordner liess sich nicht wählen.');return false}
  return false}
async function ablVergessen(){if(ablAndroid()){try{await capRufen('Ablage','vergessen',{})}catch(e){}}ABL.handle=null;await ablDbSet(null);ABL.info=null;ablLs('gesetzt',null)}
/* Speichern */
async function ablB64(data,mime){if(typeof capB64==='function')return capB64(data,mime);
  var blob=data instanceof Blob?data:new Blob([data],{type:mime||'application/octet-stream'}),u=new Uint8Array(await blob.arrayBuffer()),s='';for(var i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
async function ablSchreiben(name,data,mime){
  if(ablAndroid()){if(!ABL.info||!ABL.info.name)await ablStatus();if(!ABL.info||!ABL.info.name)return null;
    try{var r=await capRufen('Ablage','schreiben',{name:name,mime:mime||'application/octet-stream',data:await ablB64(data,mime)});return r&&r.ok?{name:r.name,ordner:r.ordner||ABL.info.name}:null}catch(e){console.warn(e);return null}}
  if(ablFs()){if(!ABL.handle)ABL.handle=await ablDbGet();var h=ABL.handle;if(!h)return null;
    try{var p=h.queryPermission?await h.queryPermission({mode:'readwrite'}):'granted';
      if(p!=='granted'&&h.requestPermission)p=await h.requestPermission({mode:'readwrite'});
      if(p!=='granted'){ABL.frage=true;return null}
      var ziel=name;try{await h.getFileHandle(ziel);ziel=name.replace(/(\.[^.]*)?$/,function(x){return ' '+new Date().toISOString().slice(0,19).replace(/[-:T]/g,'')+(x||'')})}catch(e){}
      var bl=data instanceof Blob?data:new Blob([data],{type:mime||'application/octet-stream'}),f=await h.getFileHandle(ziel,{create:true}),w=await f.createWritable();await w.write(bl);await w.close();if((await f.getFile()).size!==bl.size)throw new Error('unvollständig');
      return {name:ziel,ordner:h.name}}catch(e){console.warn(e);ABL.frage=true;return null}}
  return null}
var ablZuletzt=0,ablOrdnerTxt='';
var saveFileV296=saveFile;
saveFile=async function(name,data,mime){
  var r=await ablSchreiben(name,data,mime);
  if(r){var t0=ablZuletzt=Date.now();ablOrdnerTxt=r.ordner;ABL.toast=0;setTimeout(function(){if(ABL.toast<t0)toast('Gespeichert: '+r.name)},900);return true}
  var ok=await saveFileV296.apply(this,arguments);
  if(ABL.frage&&ablFs()){ABL.frage=false;setTimeout(function(){toast(isAdmin()?'Gespeichert im Download-Ordner · Ordner wählen: Admin › Daten & Archiv › Ablageordner':'Gespeichert im Download-Ordner · Ablageordner unter Einstellungen wieder freigeben')},400)}
  return ok};
var toastV296=toast;
toast=function(msg){ABL.toast=Date.now();if(typeof msg==='string'&&ablZuletzt&&Date.now()-ablZuletzt<4000){
    msg=msg.replace(/ ?· Ordner: Documents › [^·]+/,'').replace(/ ?\((?:im )?Download-Ordner\)/,'').replace(/ im Download-Ordner/,'');
    if(msg.indexOf('Ablageordner')<0)msg+=' · Ablageordner: '+ablOrdnerTxt}
  return toastV296.call(this,msg)};
/* Dateien aus dem Ablageordner wählen (Android: Liste für Backup, Abgleich usw.) */
if(typeof cwListe==='function'){var cwListeV296=cwListe;cwListe=async function(re){
  if(ablAndroid()&&ABL.info&&ABL.info.name){try{var r=await capRufen('Ablage','liste',{}),a=(r&&r.files)||[];
      return a.filter(function(f){return f.type!=='directory'&&re.test(f.name)}).sort(function(x,y){return (y.mtime-x.mtime)||(x.name<y.name?1:-1)}).slice(0,40)}catch(e){}}
  return cwListeV296.apply(this,arguments)}}
if(typeof cwLesen==='function'){var cwLesenV296=cwLesen;cwLesen=async function(f){
  if(ablAndroid()&&ABL.info&&ABL.info.name){try{var r=await capRufen('Ablage','lesen',{name:f.name}),d=r&&r.data;if(d){
      var typ=/\.json$/i.test(f.name)?'application/json':/\.txt$/i.test(f.name)?'text/plain':'application/octet-stream',b=atob(d),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
      return new File([u],f.name,{type:typ,lastModified:f.mtime||Date.now()})}}catch(e){}}
  return cwLesenV296.apply(this,arguments)}}
/* Geführter Schritt: Ablageordner einrichten */
function ablSchemaSVG(){return '<svg viewBox="0 0 350 92" width="100%" style="max-width:420px;display:block;margin:6px 0 10px" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+
  '<rect x="4" y="22" width="70" height="48" rx="8"/><text x="39" y="50" font-size="11" text-anchor="middle" fill="currentColor" stroke="none">App</text>'+
  '<path d="M80 46h40m-6-5 6 5-6 5"/>'+
  '<path d="M126 30h22l6 6h40v34h-68z"/><text x="160" y="57" font-size="10" text-anchor="middle" fill="currentColor" stroke="none">DavidsAPP</text>'+
  '<path d="M200 46h30m-6-5 6 5-6 5"/>'+
  '<rect x="236" y="10" width="110" height="20" rx="4"/><text x="291" y="24" font-size="9" text-anchor="middle" fill="currentColor" stroke="none">PDF</text>'+
  '<rect x="236" y="36" width="110" height="20" rx="4"/><text x="291" y="50" font-size="9" text-anchor="middle" fill="currentColor" stroke="none">Backup</text>'+
  '<rect x="236" y="62" width="110" height="20" rx="4"/><text x="291" y="76" font-size="9" text-anchor="middle" fill="currentColor" stroke="none">Listen</text></svg>'}
function ablSchritteHTML(){
  if(ablAndroid())return '<ol class="abl-steps"><li>Auf «Ordner wählen» tippen. Android zeigt seine Ordner-Auswahl.</li><li>Dort einen Ordner öffnen, z. B. «Documents», und mit ⋮ oder «Neuer Ordner» einen Ordner anlegen, z. B. «DavidsAPP».</li><li>Den neuen Ordner öffnen und unten «Diesen Ordner verwenden» tippen, dann «Zulassen».</li></ol>';
  return '<ol class="abl-steps"><li>Auf «Ordner wählen» klicken. Es öffnet sich die Ordner-Auswahl.</li><li>Einen Ort wählen, z. B. «Dokumente», und mit «Neuer Ordner» einen Ordner anlegen, z. B. «DavidsAPP».</li><li>Den Ordner auswählen und die Frage nach dem Bearbeiten mit «Dateien bearbeiten» bzw. «Zulassen» bestätigen.</li></ol>'}
function ablDialog(erst){
  if(!ablKann())return;
  openDialog('<h2>Ablageordner einrichten</h2><p>Hier landen alle Dateien der App: PDF-Dokumente, Backups, Abgleich-Dateien und Listen. Leg dafür einmal einen eigenen Ordner an, zum Beispiel «DavidsAPP». So findest du später alles am selben Ort.</p>'+
    ablSchemaSVG()+ablSchritteHTML()+'<p class="hint">'+(isAdmin()?'Später ändern: Admin › Daten & Archiv › Ablageordner. Gilt nur für dieses Gerät.':'Später ändern: Einstellungen › Ablageordner. Gilt nur für dieses Gerät.')+'</p>'+
    '<div class="foot"><button type="button" class="btn" data-act="abl-spaeter">'+(erst?'Später':'Abbrechen')+'</button><button type="button" class="btn primary" data-act="abl-waehlen">Ordner wählen</button></div>')}
function ablKarteHTML(){
  if(!ablKann())return '';var i=ABL.info;
  var txt=i&&i.verloren?'Die Freigabe für den Ordner ist weg. Bitte den Ordner neu wählen.':(i&&i.name?(i.pfad||i.name):'Noch kein eigener Ordner gewählt. Dateien landen im '+(ablAndroid()?'Ordner «Documents › Davids APP»':'Download-Ordner')+'.');
  return '<div class="card" id="ablCard"><h2>Ablageordner</h2><p>'+esc(txt)+'</p><p class="hint">Hier landen PDF-Dokumente, Backups, Abgleich-Dateien und Listen. Gilt nur für dieses Gerät.</p>'+
    '<div class="actions"><button type="button" class="btn'+(i&&i.name?'':' primary')+'" data-act="abl-dialog">'+(i&&i.name?'Anderen Ordner wählen':'Ordner einrichten')+'</button>'+(i&&i.name?'<button type="button" class="btn" data-act="abl-weg">Zurück zum Standard</button>':'')+'</div></div>'}
if(typeof einstHTML==='function'){var einstHTMLV296=einstHTML;einstHTML=function(){var h=einstHTMLV296.apply(this,arguments);var c=isAdmin()?'':ablKarteHTML();if(!c)return h;
  var i=h.lastIndexOf('</div>');return i>0?h.slice(0,i)+c+h.slice(i):h+c}}
document.addEventListener('click',async function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-act^="abl-"]');if(!b)return;var a=b.dataset.act;e.preventDefault();e.stopPropagation();
  if(a==='abl-spaeter'){ablLs('spaeter',String(Date.now()));closeDialog();return}
  if(a==='abl-dialog'){ablDialog(false);return}
  if(a==='abl-weg'){await ablVergessen();toast('Dateien landen wieder am Standardort');if(typeof stay==='function')stay();return}
  if(a==='abl-waehlen'){var ok=await ablWaehlen();if(ok){closeDialog();if(typeof stay==='function')stay()}}},true);
/* Beim ersten Start nach der Anmeldung einmal anbieten (danach nur noch unter Einstellungen) */
function ablAnbieten(){if(ABL._gefragt)return;ABL._gefragt=true;
  ablStatus().then(function(i){if(!ablKann()||(i&&i.name)||ablLs('gesetzt')||ablLs('spaeter'))return;
    setTimeout(function(){if(!document.getElementById('scrim'))ablDialog(true)},1200)})}
if(typeof renderHomeBody==='function'){var renderHomeBodyV296=renderHomeBody;renderHomeBody=function(){var r=renderHomeBodyV296.apply(this,arguments);try{if(window.Auth&&Auth.user)ablAnbieten()}catch(e){}return r}}
ablStatus();

