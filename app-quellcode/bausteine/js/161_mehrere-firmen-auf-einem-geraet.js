/* ⟪Baustein firmen242⟫ */
/* ===== 2.42.0: Mehrere Firmen auf einem Gerät (höchstens 5) =====
   Die Trennung der Speicher macht firma0 ganz oben in der Datei. Hier: anlegen, wechseln, entfernen, der Name der Firma auf der Anmeldeseite und alles,
   was ausserhalb des Browsers liegt (zweite Kopie im Ordner der App, Fingerabdruck, Namen der Backup-Dateien). Ein Wechsel startet die App neu. */
function fiListe(){var o=FIRMA.fehler?null:FIRMA.lesen();return o?o.L:[]}
function fiMehrere(){return fiListe().length>1||FIRMA.n>1}
/* Name aus den Firmenangaben; der Platzhalter der App («Muster AG») zählt nicht als Name */
function fiEigen(){var n='';try{var s=Store.cases.get('settings');n=String(s&&!s.deleted&&s.v&&s.v.firma||'').trim();if(n===DEFAULT_SETTINGS.firma)n=''}catch(e){}return n}
function fiName(x){return (x&&String(x.n||'').trim())||uiWort('Firma')+' '+(x?x.i:FIRMA.n)}
/* Name in der Liste nachführen, sobald die Firma offen ist */
function fiNachfuehren(){if(!FIRMA.an||!Auth.unlocked)return;var n=fiEigen(),o=FIRMA.lesen();if(!n||!o)return;var x=o.L.filter(function(y){return y.i===FIRMA.n})[0];if(x&&x.n!==n){x.n=n;FIRMA.schreiben(o)}}
/* Der Name, unter dem die Firma angelegt wurde, gilt, bis jemand die Firmendaten speichert */
var settingsV242f=settings;settings=function(){var o=settingsV242f.apply(this,arguments);if(FIRMA.an&&!fiEigen()){var n=FIRMA.n,x=fiListe().filter(function(y){return y.i===n})[0];if(x&&x.n)o.firma=x.n}return o};
var saveSettingsV242f=saveSettings;saveSettings=function(){var r=saveSettingsV242f.apply(this,arguments);try{fiNachfuehren()}catch(e){}return r};
/* Alles Offene schreiben, bevor die App neu startet */
async function fiRuhe(){try{if(typeof bilFlush==='function'&&bilEntsperrt())await bilFlush()}catch(e){}
  for(var i=0;i<60&&Local.offen.size&&Sec.key;i++){try{await Local.schreiben()}catch(e){await warteMs(300)}}try{await Local.q}catch(e){}
  try{await mitFrist(KOP.q,10000)}catch(e){}return !Local.offen.size}
function fiDecke(t){var d=document.createElement('div');d.id='fiDecke';d.setAttribute('role','status');d.style.cssText='position:fixed;inset:0;z-index:2147482500;background:var(--bg,#fff);color:var(--ink,#111);display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-size:18px';d.textContent=uiWort(t);document.body.appendChild(d);return d}
async function firmaOeffnen(i){var o=FIRMA.lesen();if(!o||!o.L.some(function(x){return x.i===i})||(i===FIRMA.n&&FIRMA.an))return;closeDialog();var d=fiDecke('Firma wird geöffnet …');
  if(!(await fiRuhe())){d.remove();toast('Noch nicht alles gespeichert. Bitte gleich nochmals versuchen.');return}
  fiNachfuehren();o=FIRMA.lesen();o.akt=i;FIRMA.schreiben(o);location.reload()}
async function firmaAnlegen(name){var o=FIRMA.lesen()||{akt:1,L:[{i:1,n:fiEigen()}]},i=1;if(FIRMA.fehler){toast('Dieses Gerät kann Firmen nicht getrennt speichern.');return false}
  if(o.L.length>=FIRMA.max){toast('Höchstens 5 Firmen auf einem Gerät.');return false}while(o.L.some(function(x){return x.i===i}))i++;
  var d=fiDecke('Firma wird geöffnet …');try{if(!(await fiRuhe()))throw new Error('offen');await fiLeeren(i)}catch(e){console.warn('Firma anlegen',e);d.remove();toast('Das hat nicht geklappt. Bitte nochmals versuchen.');return false}
  /* Sprache und Aussehen dieses Geräts mitnehmen, sonst nichts */
  ['davidsapp.uilang','servicemappe.theme','servicemappe.bg'].forEach(function(k){var v=lsGet(k);if(v!=null&&v!=='')FIRMA.roh.setItem(FIRMA.vor(i)+k,v)});
  o.L.push({i:i,n:String(name||'').trim()});o.L.sort(function(a,b){return a.i-b.i});o.akt=i;FIRMA.schreiben(o);location.reload();return true}

/* ----- Ordner der App: jede Firma eine eigene zweite Kopie -----
   Windows und Mac erlauben höchstens einen Unterordner, darum «f2/…» und für die Dateien «f2dat/…». Android: ein eigener Ordner «zweitkopie-f2». */
function fiPfad(p,f){p=String(p==null?'':p);if(!(f>1))return p;var v='f'+f;return p===''?v:p==='dat'?v+'dat':p.indexOf('dat/')===0?v+'dat/'+p.slice(4):v+'/'+p}
NAT.ruf=function(m,o){var f=FIRMA.n;if(this.art==='tauri'){if(o.pfad!=null)o.pfad=fiPfad(o.pfad,f);if(o.ordner!=null)o.ordner=fiPfad(o.ordner,f);return window.__TAURI_INTERNALS__.invoke('kp_'+m,o)}
  o.path=('zweitkopie'+(f>1?'-f'+f:'')+'/'+o.path).replace(/\/$/,'');o.directory='DATA';return capRufen('Filesystem',m,o)};
var natLeerenV242=NAT.leeren;
NAT.leeren=async function(){if(this.art==='tauri'&&(FIRMA.n>1||FIRMA.an)){await fiNatLeeren(FIRMA.n);return}return natLeerenV242.apply(this,arguments)};
/* Kopie einer beliebigen Firma löschen (der Befehl «alles leeren» träfe unter Windows und Mac auch die anderen) */
async function fiNatLeeren(f){if(!NAT.da())return;var T=window.__TAURI_INTERNALS__;
  if(T&&typeof T.invoke==='function'){for(var ordner of [fiPfad('',f),fiPfad('dat',f)]){var L=(await T.invoke('kp_liste',{ordner:ordner}))||{};for(var n in L)await T.invoke('kp_weg',{pfad:(ordner?ordner+'/':'')+n});if(Object.keys((await T.invoke('kp_liste',{ordner:ordner}))||{}).length)throw new Error('Ordner nicht leer')}return}
  var p='zweitkopie'+(f>1?'-f'+f:'');try{await capRufen('Filesystem','rmdir',{path:p,directory:'DATA',recursive:true})}catch(e){}
  var da=null;try{da=await capRufen('Filesystem','readdir',{path:p,directory:'DATA'})}catch(e){}if(da&&da.files&&da.files.length)throw new Error('Ordner nicht leer')}
/* Speicher einer Firma löschen, die gerade nicht offen ist */
async function fiLeeren(i){if(i===FIRMA.n&&(FIRMA.an||i===1))throw new Error('Diese Firma ist offen');var vor=FIRMA.vor(i),R=FIRMA.roh,j,k,L=[];
  function eigen(k){if(k===FIRMA.K)return false;return i>1?k.indexOf(vor)===0:/^(servicemappe|davidsapp)\./.test(k)&&!/^servicemappe\.(boot|bootHint|bootAgain|bootHeal|noBoot|fremdStart|appPend|appNein|updJust)$/.test(k)}
  var N=['servicemappe-faelle','servicemappe-dateien','davidsapp-ablage'].map(function(n){return vor+n}),alle=null;
  try{alle=(await indexedDB.databases()).map(function(d){return d.name})}catch(e){}
  if(alle)N=i>1?alle.filter(function(n){return n.indexOf(vor)===0}):N.filter(function(n){return alle.indexOf(n)>=0});
  /* Messenger: eigene Datenbank je Person dieser Firma */
  if(!alle||alle.indexOf(vor+'servicemappe-faelle')>=0){try{var U=await new Promise(function(ok){var q=FIRMA.db.open.call(indexedDB,vor+'servicemappe-faelle'),neu=false;q.onupgradeneeded=function(){neu=true;q.transaction.abort()};q.onerror=function(){ok([])};q.onsuccess=function(){var db=q.result;try{var a=db.transaction('meta').objectStore('meta').getAllKeys();a.onsuccess=function(){db.close();ok(a.result.map(String))};a.onerror=function(){db.close();ok([])}}catch(e){db.close();ok([])}}});
      U.forEach(function(k){if(k.indexOf('user:')===0)N.push('funkbox-'+k.slice(5))})}catch(e){}}
  for(k of N)await new Promise(function(ok,no){var q=FIRMA.db.deleteDatabase.call(indexedDB,k),t=setTimeout(function(){no(new Error('Datenbank ist noch offen'))},15000);q.onsuccess=function(){clearTimeout(t);ok()};q.onerror=function(){clearTimeout(t);no(q.error)}});
  [R,FIRMA.rohS].forEach(function(S){if(!S)return;L=[];for(j=0;j<S.length;j++){k=S.key(j);if(eigen(k))L.push(k)}L.forEach(function(x){S.removeItem(x)})});
  await fiNatLeeren(i);if(capNativ()&&capHat('Schloss')&&i>1)try{await capRufen('Schloss','vergessen',{firma:'f'+i})}catch(e){}}
async function firmaEntfernen(i){var o=FIRMA.lesen();if(!o||i===FIRMA.n)return;var d=fiDecke('Wird entfernt …');
  try{await fiLeeren(i);o=FIRMA.lesen();o.L=o.L.filter(function(x){return x.i!==i});if(o.L.length===1&&o.L[0].i===1)FIRMA.roh.removeItem(FIRMA.K);else FIRMA.schreiben(o);try{audit('Firma von diesem Gerät entfernt')}catch(e){}toast('Entfernt')}
  catch(e){console.warn('Firma entfernen',e);toast('Das hat nicht geklappt. Bitte nochmals versuchen.')}d.remove();refreshView()}
/* Die Liste der Firmen steht auch in der zweiten Kopie: Geht der ganze Gerätespeicher verloren, kommen alle Firmen zurück */
var kopMerkerV242=kopMerker;kopMerker=function(){var o=kopMerkerV242.apply(this,arguments);try{var v=FIRMA.roh.getItem(FIRMA.K);if(v)o[FIRMA.K]=v}catch(e){}return o};
var kopHolenV242=KOP.holen;KOP.holen=async function(){var r=await kopHolenV242.apply(this,arguments);if(r||!this.lsLeer||FIRMA.lesen()||!NAT.ok)return r;
  for(var i=2;i<=FIRMA.max;i++){var x=null;try{x=await fiNatMerker(i)}catch(e){}if(!x)continue;var o=null;try{o=JSON.parse(x[FIRMA.K]||'null')}catch(e){}if(!o||!Array.isArray(o.L)||!o.L.length)o={L:[{i:i,n:''}]};o.akt=i;FIRMA.schreiben(o);location.reload();await new Promise(function(){})}
  return r};
async function fiNatMerker(i){var n0=FIRMA.n;FIRMA.n=i;try{var L=await NAT.liste(''),K=Object.keys(L).filter(function(x){return /^k\d+\.txt$/.test(x)});if(!K.length)return null;var b=await NAT.lies(K[0],0,400000),z=b?TD.decode(b).split('\n'):[],m={};for(var j=0;j<Math.min(4,z.length);j++){try{var q=JSON.parse(z[j]);if(q[0]==='l'){m=q[1]||{};break}}catch(e){}}return m}finally{FIRMA.n=n0}}
/* Dateinamen: Ein Backup der Firma 2 heisst «Backup_F2-G1_…», damit nie eines das andere ersetzt */
var fnDevV242=fnDev;fnDev=function(){var r=fnDevV242.apply(this,arguments);return FIRMA.n>1?'F'+FIRMA.n+'-'+r:r};
/* Schnell entsperren mit Fingerabdruck: je Firma ein eigener Schlüssel (ältere Android-App: gemeinsam, dann fragt die App einmal nach dem Passwort) */
var capRufenV242=capRufen;capRufen=function(p,m,o){if(p==='Schloss'&&FIRMA.n>1)o=Object.assign({firma:'f'+FIRMA.n},o||{});return capRufenV242.call(this,p,m,o)};

/* ----- Anzeigen ----- */
function fiWahlHTML(){var L=fiListe();if(L.length<2)return '';return '<div class="fld fi-lock"><span class="lab">Firma</span><div class="seg">'+L.map(function(x){return '<button type="button" data-act="fi-auf" data-v="'+x.i+'" aria-pressed="'+(x.i===FIRMA.n)+'"><span class="notr">'+esc(fiName(x))+'</span></button>'}).join('')+'</div></div>'}
var lockShellV242=lockShell;lockShell=function(h){return lockShellV242.call(this,fiWahlHTML()+h)};
function fiKarteHTML(){if(FIRMA.fehler)return '';var L=fiListe(),da=L.length?L:[{i:1,n:fiEigen()}];
  return '<div class="card" id="fiKarte"><h2>Firmen auf diesem Gerät</h2><div class="filist">'+da.map(function(x){var auf=x.i===FIRMA.n;return '<button type="button" class="wzeile" data-act="'+(auf?'fi-nix':'fi-wahl')+'" data-v="'+x.i+'"'+(auf?' disabled':'')+'><span class="lab notr">'+esc(auf?(fiEigen()||fiName(x)):fiName(x))+'</span><span class="ddsum">'+(auf?'offen':'')+'</span>'+(auf?I.check:I.chevR)+'</button>'}).join('')+'</div>'+
    (da.length<FIRMA.max?'<div class="actions" style="margin:12px 0 0"><button type="button" class="btn" data-act="fi-neu">'+I.plus+'Weitere Firma</button></div>':'')+
    '<p class="hint" data-kurz="0" style="margin:10px 0 0">Jede Firma hat hier ihren eigenen, getrennten Speicher mit eigenen Benutzern. Offen ist immer eine. Abgleich, Backup und Erinnerungen laufen nur für die offene Firma. Höchstens 5.</p></div>'}
var einstHTMLV242f=einstHTML;einstHTML=function(){var h=einstHTMLV242f.apply(this,arguments);try{if(isLehrling())return h;var k='<div class="setgrid">',i=h.lastIndexOf('</div>');if(h.indexOf(k)<0||i<0)return h+fiKarteHTML();return h.slice(0,i)+fiKarteHTML()+h.slice(i)}catch(e){console.warn(e);return h}};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="fi-"]');if(!b||b.disabled)return;var a=b.dataset.act,v=+b.dataset.v;
  if(!/^fi-(auf|neu|neu-ok|wahl|weg|weg-ok)$/.test(a))return;ev.preventDefault();ev.stopPropagation();
  if(a==='fi-auf'){if(v!==FIRMA.n)firmaOeffnen(v);return}
  if(!Auth.unlocked||isLehrling())return;var x=fiListe().filter(function(y){return y.i===v})[0];
  if(a==='fi-neu'){openDialog('<h2>Weitere Firma</h2><div class="fld"><label class="lab" for="fiN">Name der Firma</label><input id="fiN" autocomplete="off"></div><p class="err" id="fiErr" role="alert"></p><p class="hint" data-kurz="0">Die App startet neu und ist dann leer. Dort legst du die Firma an, verbindest dich mit einer bestehenden oder liest ein Backup ein. Die jetzige Firma bleibt unverändert.</p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="fi-neu-ok">Anlegen</button></div>',{center:true});var i=document.getElementById('fiN');if(i)i.focus();return}
  if(a==='fi-neu-ok'){var n=String((document.getElementById('fiN')||{}).value||'').trim(),e=document.getElementById('fiErr');if(n.length<2){if(e)e.textContent='Bitte den Namen der Firma eintragen.';return}
    if(n.toLowerCase()===fiEigen().toLowerCase()||fiListe().some(function(y){return String(y.n||'').toLowerCase()===n.toLowerCase()})){if(e)e.textContent='Diese Firma gibt es auf diesem Gerät schon.';return}b.disabled=true;firmaAnlegen(n).then(function(ok){if(!ok)b.disabled=false});return}
  if(!x)return;
  if(a==='fi-wahl'){openDialog('<h2 class="notr">'+esc(fiName(x))+'</h2><p>Die App startet neu und öffnet diese Firma. Danach meldest du dich dort an.</p><div class="foot">'+(isAdmin()?'<button class="btn danger" data-act="fi-weg" data-v="'+v+'">Vom Gerät entfernen</button>':'')+'<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="fi-auf" data-v="'+v+'">Öffnen</button></div>',{center:true});return}
  if(!isAdmin())return;
  if(a==='fi-weg'){openDialog('<h2>Firma vom Gerät entfernen?</h2><p>Alle Daten dieser Firma auf diesem Gerät werden gelöscht. Auf dem Server und auf anderen Geräten bleiben sie. Ohne Server, anderes Gerät oder Backup sind sie verloren.</p><div class="fld"><label class="lab" for="fiW">Zur Sicherheit den Namen eintippen: <span class="notr">'+esc(fiName(x))+'</span></label><input id="fiW" autocomplete="off"></div><p class="err" id="fiErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn danger" data-act="fi-weg-ok" data-v="'+v+'">Entfernen</button></div>',{center:true});return}
  if(a==='fi-weg-ok'){if(String((document.getElementById('fiW')||{}).value||'').trim().toLowerCase()!==fiName(x).toLowerCase()){var er=document.getElementById('fiErr');if(er)er.textContent='Der Name stimmt nicht.';return}closeDialog();firmaEntfernen(v)}},true);
/* Kommt aus einer älteren Kopie eine Liste der Firmen zurück, gilt die vorhandene */
var lsSetV242=lsSet;lsSet=function(k,v){if(k===FIRMA.K&&FIRMA.lesen())return;return lsSetV242.apply(this,arguments)};
/* Welche Firma offen ist, steht oben unter dem Titel */
function fiKopf(){var b=document.querySelector('#app .topbar .title b');if(!b)return;var t=b.parentNode,s=t.querySelector('.fi-kopf'),n=S.view==='home'&&fiMehrere()?(fiEigen()||fiName(fiListe().filter(function(x){return x.i===FIRMA.n})[0])):'';if(!n){if(s)s.remove();return}
  if(!s){s=document.createElement('small');s.className='fi-kopf notr';t.appendChild(s)}if(s.textContent!==n)s.textContent=n}
var renderV242f=render;render=function(){var r=renderV242f.apply(this,arguments);try{fiKopf();fiNachfuehren()}catch(e){}return r};

