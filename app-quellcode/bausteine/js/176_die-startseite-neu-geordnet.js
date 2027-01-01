/* ⟪Baustein anm244⟫ */
/* ===== 2.44: Die Startseite, neu geordnet =====
   Alles hat dieselbe Form: ein Titel, darunter Zeilen in einem Kasten. Jede Zeile führt zu genau einer Sache.
   Anmelden        Name, Passwort, darunter «Passwort vergessen?» und «Mehr»
   Mehr            Personen, Firmen, Daten auf diesem Gerät, Hilfe und Sprache
   Passwort weg    der eigene Code, der Admin, der Generalschlüssel
   Leeres Gerät    neu anfangen, zu einem Team, aus einem Backup
   Zurück führen die Taste oben links und die Zurück-Taste des Handys (beide «add-back»). LOCK.vor merkt sich, woher man kam.
   Wer auf diesem Gerät etwas ersetzt oder löscht, braucht das Admin-Passwort, den Generalschlüssel oder den Löschcode der Firma, die gerade hier ist.
   Nach dem Löschen verschwindet die Firma auch aus der Liste. Leere Namen aus früheren Versionen räumt fiAufraeumen weg.
   Prüfung: Bereich «startseite». */
var ANM={auf:false};
I.globus='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.600 2.700 3.900 5.700 3.900 9s-1.300 6.300-3.900 9c-2.600-2.700-3.900-5.700-3.900-9S9.400 5.700 12 3z"/></svg>';
function anmZurueck(){return '<button type="button" class="btn sm anmz" data-act="add-back">'+I.back+(LOCK.vor==='mehr'?'Mehr':'Zurück')+'</button>'}
function anmApp(){try{return capNativ()||!!window.__TAURI_INTERNALS__}catch(e){return false}}
function anmGruppe(t){return '<h3 class="sub3">'+t+'</h3>'}
function anmHinweis(t){return '<p class="hint" data-kurz="0">'+t+'</p>'}
function anmSprache(){var li=langInfo(uiLang());return {act:'anm-spr',ic:I.globus,t:'Sprache',w:'<span class="notr">'+esc(li?li[1]:'')+'</span>',roh:1}}
function anmNotfall(){return {act:'anm-notfall',ic:I.shield||I.key,t:'Notfall: Was tun, wenn …'}}
/* Unterseiten: Die Firma steht als Zeile unter dem Titel, gewählt wird sie nur auf der ersten Seite */
function anmFirma(){var x=fiHier();return x&&(fiGast()||(!x.aus&&fiListe().length>1))?fiName(x):''}
function anmTitel(t){var f=anmFirma();return anmZurueck()+'<h1>'+t+'</h1>'+(f?'<p class="anmfi notr">'+esc(f)+'</p>':'')}
var fiWahlHTMLV244=fiWahlHTML;fiWahlHTML=function(){return /^(mehr|weg|team|new|update)$/.test(LOCK.page||'')?'':fiWahlHTMLV244.apply(this,arguments)};
/* Unter dem Knopf «Anmelden» */
function anmZeilen(){return zl([{act:'forgot',ic:I.key,t:'Passwort vergessen?'},{act:'anm-mehr',ic:I.grid,t:'Mehr'}],'anmzl')}
function anmMehrHTML(){var viele=fiListe().length>1,zu=!!gerZu();
  return anmTitel('Mehr')+
    (zu?'':anmGruppe('Personen')+zl([{act:'an-start',ic:I.plus,t:'Neuer Mitarbeiter',s:'Nimmt hier eine neue Person auf. Braucht den Generalschlüssel.'}])+anmHinweis('Dein Name fehlt in der Liste? Der Admin gibt dich auf diesem Gerät frei: Admin › Mitarbeiter › Benutzer.'))+
    (fiAndere1()?anmGruppe('Firmen')+zl([{act:'fi-andere',ic:I.firmen,t:'Andere Firma öffnen',s:'Mit dem Namen der Firma'}]):'')+
    anmGruppe('Daten auf diesem Gerät')+zl([{act:'add-used-login',ic:I.sync,t:'Aus Backup wiederherstellen',s:'Ersetzt, was jetzt hier ist.'},{act:'reset-ask',ic:I.trash,t:viele?'Firma von diesem Gerät löschen':'Gerät zurücksetzen',s:'Löscht alles hier. Braucht das Admin-Passwort.'}])+
    anmGruppe('Hilfe und Sprache')+zl([anmNotfall(),anmSprache()])}
function anmWegHTML(){return anmTitel('Passwort vergessen')+zl([{act:'rc-form',ic:I.key,t:'Mit dem Wiederherstellungscode',s:'20 Zeichen. Du hast ihn beim Einrichten bekommen.'},
    {ic:I.users,t:'Der Admin setzt es zurück',s:'Admin › Mitarbeiter › Benutzer. Danach beide Geräte abgleichen.'},
    {act:'master-recover',ic:I.shield||I.key,t:'Notfall mit Generalschlüssel',s:'Für den Admin. Braucht beide Schlüssel des Inhabers.'}])+
  anmHinweis('Nichts davon zur Hand? Dann hilft ein Backup: Mehr › Aus Backup wiederherstellen.')}
/* Leeres Gerät */
function anmLeerHTML(){var L=fiListe();
  return '<h1>Willkommen</h1>'+(LZSTATE.dataLost?'<div class="note warn" style="margin:0 0 12px"><b>Keine Daten gefunden.</b> <span>Dieses Gerät war schon eingerichtet, hier sind aber keine Daten.</span> <span>Daten zurückholen: «Aus Backup wiederherstellen» oder per Abgleich mit einem anderen Gerät.</span></div>':'')+
    '<p class="anmf">Was trifft auf dich zu?</p>'+zl([{act:'oeff-neu-team',ic:I.plus,t:'<span id="lockBtn">Neu anfangen</span>',s:'Eine neue Firma, allein oder mit Mitarbeitenden'},{act:'anm-team',ic:I.users,t:'Zu einem bestehenden Team',s:'Mit dem QR-Code oder der Einladung vom Admin-Gerät'},{act:'add-used',ic:I.sync,t:'Aus Backup wiederherstellen',s:'Mit der Backup-Datei und dem Code'}])+
    '<p class="err" id="lockErr" role="alert"></p>'+
    zl([anmNotfall(),anmSprache(),fiAndere1()&&{act:'fi-andere',ic:I.firmen,t:'Andere Firma öffnen'},L.length>1&&{act:'fi-raus',ic:I.trash,t:'Diese Firma aus der Liste nehmen',s:'Sie ist leer, es geht nichts verloren.'}])}
function anmTeamHTML(){var pc=isPC();return anmTitel('Zu einem bestehenden Team')+einlNeinHTML()+
  zl([{act:'invite-scan',ic:pc?I.upload:I.camera,t:pc?'QR-Code vom Admin-Gerät als Bild':'QR-Code vom Admin-Gerät',s:pc?'Bild mit dem Code wählen, z. B. einen Screenshot.':''},{act:'invite-file',ic:I.upload,t:'Einladung vom Admin-Gerät',s:'Datei Einladung_….txt laden.'}])}
lockNewHTML=anmTeamHTML;
/* Beim Neuanfang steht, wie es mit den Daten aus einem anderen Programm weitergeht */
var mkSchritt2V244=mkSchritt2;mkSchritt2=function(){var r=mkSchritt2V244.apply(this,arguments);if(MK&&MK.oeffentlich&&MK.modus==='neu')setTimeout(function(){try{var f=document.querySelector('#scrim .dialog .foot');
  if(f&&document.getElementById('mkVor')&&!document.getElementById('mkUmstieg'))f.insertAdjacentHTML('beforebegin','<p class="hint" data-kurz="0" id="mkUmstieg" style="margin:14px 0 0">Kommst du von einem anderen Programm? Deine Daten übernimmst du danach in wenigen Schritten.</p>')}catch(e){}},0);return r};
/* Aus Backup wiederherstellen: zwei Schritte, Erklärungen nur beim Fragezeichen */
lockUpdateHTML=function(hasAcc){var a=updArt(),ok=UPD.rc?'<span class="updok">✓ Gewählt: '+esc(UPD.rc.name)+' (enthält alles)</span>':'';CODE_FELDER.updRc=a==='wk'?{z:true,m:16}:{z:false,m:20};
  return anmTitel('Aus Backup wiederherstellen')+'<p class="anmf"><b>Das neueste Backup nehmen.</b> Was danach dazukam, kommt mit dem ersten Abgleich.'+qh('Aufwand: etwa 1 Minute. Danach mit dem Admin-Passwort anmelden, das beim Erstellen des Backups galt, oder eine neue Person mit «Mehr» › «Neuer Mitarbeiter» aufnehmen.')+'</p>'+
    (hasAcc?'<div class="note warn" style="margin:0 0 14px"><b>Auf diesem Gerät sind bereits Daten.</b> Sie werden durch das Backup ersetzt.</div>':'')+
    '<div class="updbox anmb"><div class="updhd"><span class="updnr">1</span><b>Backup-Datei</b></div><div class="fld"><div class="lab">Datei wählen</div><input id="updBk" type="file" accept="application/json,.json" multiple><span class="fhint" id="updBkInfo">'+ok+'</span></div>'+
      '<div class="fld"><button type="button" class="btn wide" data-act="wb-auf" aria-expanded="'+!!WBH+'">'+I.upload.replace('<svg','<svg style="transform:rotate(180deg)"')+'Vom eigenen Webspace holen</button><div id="wbFeld"'+(WBH?'':' hidden')+' style="margin-top:12px"><label class="lab" for="wbAdr">Adresse deiner Webseite</label><input id="wbAdr" type="url" inputmode="url" autocapitalize="off" autocomplete="url" spellcheck="false" placeholder="www.meine-firma.ch" value="'+esc(WBH&&WBH.adr||'')+'"><span class="fhint">Danach unten den Code eingeben und auf «Wiederherstellen» tippen.</span></div></div></div>'+
    '<div class="updbox anmb"><div class="updhd"><span class="updnr">2</span><b>Code eingeben</b></div><div class="fld"><label class="lab" for="updRc" id="updRcLab">'+esc(UPD_LAB[a])+'</label><input id="updRc" inputmode="'+(a==='wk'?'numeric':'text')+'" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="'+(a==='wk'?'XXXX-XXXX-XXXX-XXXX':a==='code'?'XXXX-XXXX-XXXX-XXXX-XXXX':'')+'"><span class="fhint" id="updRcHint">'+esc(UPD_HINT[a])+'</span></div>'+
      '<label class="updother"><input type="checkbox" id="updSelf"><span>'+uiSatz('Dieses Gerät hat das Backup *selbst erstellt* (gleiches Gerät, neu eingerichtet).')+'<span class="fhint">Sonst leer lassen: Das Gerät behält seine eigene Kennung.'+qh('Ein anderes Gerät, z. B. für eine neue Person, braucht seine eigene Gerätekennung. Nur wenn genau dieses Gerät das Backup erstellt hat, übernimmt es die bisherige Kennung und Nummer (z. B. Hauptgerät).')+'</span></span></label></div>'+
    '<p class="err" id="updErr" role="alert"></p><button class="btn primary wide" data-act="upd-go" id="lockBtn">Wiederherstellen</button>'};
/* «Passwort vergessen»: Das Fenster fragt nur noch nach dem Code; die anderen Wege stehen auf der Seite davor. Auf der Schein-Anmeldung bleibt alles wie es war */
var forgotDialogV244=forgotDialog;forgotDialog=function(){var r=forgotDialogV244.apply(this,arguments);if(lsGet('servicemappe.killed')==='1')return r;try{var d=document.querySelector('#scrim .dialog'),p=d.querySelector('h2+p'),x=d.querySelector('.lastresort');if(p)p.textContent='Mit deinem Wiederherstellungscode setzt du hier selbst ein neues Passwort.';if(x)x.remove()}catch(e){}return r};

/* ---------- Wer darf hier löschen oder ersetzen? ---------- */
/* Ergebnis: 'ja', 'nein', 'warten' (zu viele Fehlversuche) oder 'schein' (Schein-Löschcode bei Zwang) */
async function anmDarf(v){v=String(v||'');var A=(await metaUsers()).filter(function(u){return u.role==='admin'&&u.wrap}),wer=(A[0]||{}).name||ADMIN_LOGIN;if(!v)return 'nein';if(Throttle.wait(wer)||Throttle.wait('_master'))return 'warten';
  for(var u of A)try{await Sec.unwrap(await Sec.kek(v,u.salt,u.iter),u.wrap);Throttle.ok(wer);return 'ja'}catch(e){}
  if(await fakeResetOk(v))return 'schein';if(await masterKeyOk(v)||await resetCodeOk(v)){Throttle.ok('_master');Throttle.ok(wer);return 'ja'}
  Throttle.fail(wer);Throttle.fail('_master');return 'nein'}
var ANM_NEIN={nein:'Das stimmt nicht. Es braucht das Admin-Passwort oder den Generalschlüssel dieser Firma.',warten:'Zu viele Fehlversuche. Bitte kurz warten.'};
resetDialog=async function(){var a2=null;try{a2=await DB.get('meta','auth2')}catch(e){}var viele=fiListe().length>1,f=anmFirma();
  openDialog('<h2>'+(viele?'Firma von diesem Gerät löschen':'Gerät zurücksetzen')+'</h2>'+(f?'<p class="anmfi notr">'+esc(f)+'</p>':'')+'<p>'+(viele?'Löscht alles dieser Firma auf diesem Gerät: Kunden, Aufträge, Unterschriften, Benutzer, Einstellungen und Zugänge. Die anderen Firmen bleiben.':'Löscht <b>alles</b> auf diesem Gerät: Kunden, Aufträge, Unterschriften, Benutzer, Einstellungen und Zugänge. Danach ist das Gerät wie neu.')+'</p>'+
    '<div class="note warn" style="margin:0 0 14px">Was noch nicht abgeglichen ist, geht verloren. Gespeicherte Dateien wie Backups bleiben.</div>'+
    (a2?pwField('rsPw','Admin-Passwort oder Generalschlüssel','current-password'):'<label class="chkrow"><input type="checkbox" id="rsOk"><span>Ja, alles auf diesem Gerät löschen</span></label>')+'<p class="err" id="rsErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary danger-fill" data-act="rs-go" id="rsGo"'+(a2?'':' disabled')+'>'+I.trash+'Alles löschen</button></div>'+
    (a2&&anmApp()?'<p class="hint" data-kurz="0" style="margin:14px 0 0">Nichts davon zur Hand? Dann die App mitsamt ihren Daten deinstallieren und neu installieren.</p>':''),{center:true});
  var c=$('#rsOk'),i=$('#rsPw');if(c)c.addEventListener('change',function(){var g=$('#rsGo');if(g)g.disabled=!c.checked});if(i)i.focus()};
async function resetGo(){var b=$('#rsGo'),i=$('#rsPw'),c=$('#rsOk'),e=$('#rsErr'),t=b?b.textContent:'';if(!b||b.disabled||(c&&!c.checked))return;b.disabled=true;b.textContent='Wird geprüft …';if(e)e.textContent='';
  if(i){var r='nein';try{r=await anmDarf(i.value)}catch(x){console.warn(x)}if(r==='schein'){closeDialog();await fakeResetGo();return}if(r!=='ja'){if(e)e.textContent=ANM_NEIN[r];b.disabled=false;b.textContent=t;i.select();return}}
  b.textContent='Wird gelöscht …';geraetLeeren()}
/* Ein Backup derselben Firma ersetzt die Daten mit seinem Code. Eines von einer anderen Firma braucht zusätzlich das Admin-Passwort der Firma, die jetzt hier ist */
async function updDarf(p){var a2=await DB.get('meta','auth2');if(!a2)return true;var t=((p&&p.meta)||[]).filter(function(x){return x&&x.k==='auth2'})[0],f=$('#updAdm'),e=$('#updErr'),r;if(t&&t.team===a2.team)return true;
  if(!f){if(e)e.insertAdjacentHTML('beforebegin','<div class="updbox" id="updAdmBox"><div class="updhd"><span class="updnr">3</span><b>Dieses Backup ist von einer anderen Firma</b></div>'+pwField('updAdm','Admin-Passwort oder Generalschlüssel der Firma, die jetzt auf diesem Gerät ist','current-password')+'</div>');f=$('#updAdm');if(f){f.focus();f.scrollIntoView({block:'center'})}return false}
  r=await anmDarf(f.value);if(r==='schein'){await fakeResetGo();return false}if(r!=='ja'&&e)e.textContent=ANM_NEIN[r];return r==='ja'}

/* ---------- Nach dem Löschen: Die Firma verschwindet aus der Liste ---------- */
var FI_WEG='davidsapp.firmen.weg';
function fiWegListe(){try{var L=JSON.parse(FIRMA.roh.getItem(FI_WEG)||'[]');return Array.isArray(L)?L.map(Number):[]}catch(e){return []}}
/* rest: was in der Liste bleibt. Ergebnis: die Firma, die jetzt offen ist */
function fiListeNeu(rest,weg){var o=FIRMA.lesen()||{akt:1,L:[]};try{if(weg.length)FIRMA.roh.setItem(FI_WEG,JSON.stringify(fiWegListe().concat(weg)))}catch(e){}
  if(!rest.length||(rest.length===1&&rest[0].i===1)){FIRMA.roh.removeItem(FIRMA.K);return 1}
  o.L=rest;if(!rest.some(function(x){return x.i===+o.akt}))o.akt=(rest.filter(function(x){return !x.aus})[0]||rest[0]).i;FIRMA.schreiben(o);return o.akt}
function fiNachReset(){var L=fiListe();if(!L.length)return;fiListeNeu(L.filter(function(x){return x.i!==FIRMA.n}),[FIRMA.n]);if(L.length>1)try{FIRMA.rohS.setItem('davidsapp.resetDone','1')}catch(e){}}
/* War diese Firma hier einmal offen und ist jetzt ganz leer? So sieht es nach dem Zurücksetzen mit 2.42 oder 2.43 aus: Der Name blieb in der Liste stehen.
   Eine Firma, die eben erst angelegt wurde, war noch nie offen; eine, deren Daten der Browser verloren hat, trägt noch den Merker «hb» und bleibt stehen */
async function fiLeerNachReset(i){var v=FIRMA.vor(i),R=FIRMA.roh;if(R.getItem(v+'servicemappe.compatSelfBuild')==null||R.getItem(v+'servicemappe.hb')!=null)return false;
  try{return await new Promise(function(ok){var neu=false,q=FIRMA.db.open.call(indexedDB,v+'servicemappe-faelle');q.onupgradeneeded=function(){neu=true;q.transaction.abort()};q.onerror=function(){ok(neu)};q.onblocked=function(){ok(false)};
    q.onsuccess=function(){var db=q.result;function zu(x){try{db.close()}catch(e){}ok(x)}try{var tx=db.transaction(['cases','meta']),K=null,n=null,a=tx.objectStore('meta').getAllKeys(),b=tx.objectStore('cases').count();a.onsuccess=function(){K=a.result.map(String)};b.onsuccess=function(){n=b.result};tx.oncomplete=function(){zu(n===0&&!K.some(function(k){return k==='auth2'||k==='auth'||k.indexOf('user:')===0}))};tx.onerror=tx.onabort=function(){zu(false)}}catch(e){zu(false)}}})}catch(e){return false}}
/* Einmal je Start, vor der ersten Seite. Ergebnis true: Die App startet neu */
async function fiAufraeumen(){var L=fiListe(),weg=[],neu;if(FIRMA.fehler||Auth.unlocked)return false;
  for(var x of L)if(await fiLeerNachReset(x.i))weg.push(x.i);
  if(weg.length){neu=fiListeNeu(L.filter(function(x){return weg.indexOf(x.i)<0}),weg);if(weg.indexOf(FIRMA.n)>=0&&neu!==FIRMA.n){location.reload();return true}}
  /* Reste gelöschter Firmen: Gerätespeicher, leere Datenbanken und Ordner */
  fiWegListe().filter(function(i,n,A){return A.indexOf(i)===n&&i!==FIRMA.n&&!fiListe().some(function(x){return x.i===i})}).reduce(function(p,i){return p.then(function(){return fiLeeren(i)}).then(function(){var R=fiWegListe().filter(function(j){return j!==i});if(R.length)FIRMA.roh.setItem(FI_WEG,JSON.stringify(R));else FIRMA.roh.removeItem(FI_WEG)})},Promise.resolve()).catch(function(e){console.warn('Reste',e)});
  return false}
function fiRaus(){var L=fiListe();fiListeNeu(L.filter(function(x){return x.i!==FIRMA.n}),[FIRMA.n]);location.reload()}

/* ---------- Anzeigen ---------- */
var renderLockV244=renderLock;renderLock=async function(){if(!ANM.auf){ANM.auf=true;try{if(await fiAufraeumen()||await einlStart())return}catch(e){console.warn(e)}}
  var r=await renderLockV244.apply(this,arguments);
  try{if(!Auth.unlocked){var w=document.querySelector('#app .lockwahl');if(w)w.remove();
    /* Die Meldung nach dem Löschen steht auf der ersten Seite, bis man weitergeht; beim Start zeichnet die App manchmal zweimal */
    if(FIRMA.rohS.getItem('davidsapp.resetDone')==='1'){FIRMA.rohS.removeItem('davidsapp.resetDone');LOCK.weg='Die Firma ist von diesem Gerät gelöscht.'}
    var h=document.querySelector('#app h1');if(LOCK.weg&&!LOCK.page&&h&&!document.getElementById('rsDone'))h.insertAdjacentHTML('beforebegin','<div class="note gold" id="rsDone" style="margin:0 0 14px">'+LOCK.weg+'</div>')}}catch(e){}return r};
var lockAppV244a=lockApp;lockApp=function(){if(Auth.unlocked){LOCK.page=LOCK.vor=null;LOCK.weg=''}return lockAppV244a.apply(this,arguments)};
function anmSeite(p,vor){LOCK.vor=vor||null;LOCK.page=p;LOCK.weg='';EINL.nein='';return renderLock().then(function(){try{document.scrollingElement.scrollTop=0;var l=document.querySelector('#app .lock');if(l)l.scrollTop=0}catch(e){}})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled||Auth.unlocked)return;var a=b.dataset.act;
  function stop(){ev.preventDefault();ev.stopImmediatePropagation()}
  if(a==='forgot'){if(lsGet('servicemappe.killed')==='1')return;stop();anmSeite('weg')}
  else if(a==='anm-mehr'){stop();anmSeite('mehr')}
  else if(a==='anm-team'){stop();anmSeite('team')}
  else if(a==='rc-form'){stop();forgotDialog()}
  else if(a==='add-used-login'){stop();LOCK.fromLogin=true;anmSeite('update','mehr')}
  else if(a==='add-back'&&LOCK.vor){stop();var v=LOCK.vor;LOCK.fromLogin=false;anmSeite(v)}
  else if(a==='anm-spr'){stop();LOCK.vor=LOCK.page||null;sprWahl(function(){LOCK.page=LOCK.vor=null;renderLock()})}
  else if(a==='anm-notfall'){stop();nfbDialog();var p=document.querySelector('#scrim [data-act="nfb-pdf"]');if(p)p.remove()}
  else if(a==='rs-go'){stop();resetGo()}
  else if(a==='an-start'&&gerZu()){stop();toast('Dieses Gerät ist gesperrt.')}
  else if(a==='fi-raus'){stop();fiRaus()}},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&ev.target&&ev.target.id==='rsPw'){ev.preventDefault();resetGo()}},true);
/* ---------- Das Graffiti ist nur Hintergrund ----------
   Die Menüs liegen darüber. Wer es ganz sehen will, hält den Finger 5 Sekunden auf die Seite (nicht auf einen Knopf oder ein Feld): Das Menü geht weg, das Graffiti sprüht sich neu.
   Antippen, eine Taste oder «Zurück» holt das Menü wieder, sonst kommt es nach 20 Sekunden von selbst. Nur auf den Seiten mit der Mauer, in der App selbst nie */
var SCHAU={ms:5000,lang:20000,t:0,x:0,y:0,an:false,tz:0,schluck:0};
function schauAb(){clearTimeout(SCHAU.t);SCHAU.t=0}
function schauAn(){schauAb();if(!WAND.el||!document.querySelector('#app .lock.wand')||document.getElementById('scrim'))return;var a=document.activeElement;if(a&&a.blur)a.blur();SCHAU.an=true;document.body.classList.add('schau');
  if(WAND.sp){if(stbRuhig()||stbWahl()==='still')WAND.sp.ganz();else WAND.sp.los()}clearTimeout(SCHAU.tz);SCHAU.tz=setTimeout(schauAus,SCHAU.lang)}
function schauAus(){clearTimeout(SCHAU.tz);if(!SCHAU.an)return false;SCHAU.an=false;document.body.classList.remove('schau');return !!document.querySelector('#app .lock.wand')}
document.addEventListener('pointerdown',function(ev){if(SCHAU.an){if(schauAus()){SCHAU.schluck=Date.now();ev.preventDefault();ev.stopImmediatePropagation()}return}
  schauAb();var z=ev.target;if(ev.button>0||!WAND.el||!z||!z.closest||!z.closest('#app .lock.wand')||z.closest('button,a,input,select,textarea,label,summary,code,[data-act],[contenteditable="true"]'))return;
  SCHAU.x=ev.clientX;SCHAU.y=ev.clientY;SCHAU.t=setTimeout(schauAn,SCHAU.ms)},true);
document.addEventListener('pointermove',function(ev){if(SCHAU.t&&Math.hypot(ev.clientX-SCHAU.x,ev.clientY-SCHAU.y)>14)schauAb()},true);
['pointerup','pointercancel','scroll'].forEach(function(n){document.addEventListener(n,schauAb,true)});
/* Beim Halten öffnet sich kein Menü des Handys; der Tipp, der das Menü zurückholt, löst dort nichts aus. Am Fenster statt am Dokument: Die Knöpfe hören schon am Dokument zu und kämen sonst zuerst dran */
document.addEventListener('contextmenu',function(ev){if(SCHAU.t||SCHAU.an)ev.preventDefault()},true);
window.addEventListener('click',function(ev){if(SCHAU.an||Date.now()-SCHAU.schluck<700){ev.preventDefault();ev.stopImmediatePropagation()}},true);
window.addEventListener('keydown',function(ev){if(SCHAU.an&&schauAus()){ev.preventDefault();ev.stopImmediatePropagation()}},true);
var zrSchrittV244s=zrSchritt;zrSchritt=function(){if(SCHAU.an&&schauAus())return true;return zrSchrittV244s.apply(this,arguments)};
(function(){var st=document.createElement('style');st.textContent=
  /* Umbrüche: Namen, Daten und Codes bleiben am Stück (amst), kein einzelnes Wort auf der letzten Zeile */
  '.amst{display:inline-block;max-width:100%}h1,h2,h3,.toast{text-wrap:balance}small,.hint,.fhint,.sub,.note,.zl-t{text-wrap:pretty}.zl-t,.att b,.ats,.arb-sum small{hyphenate-limit-chars:12 5 4}.lock.wand{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;transition:opacity .35s}.lock.wand :is(input,textarea,code){-webkit-user-select:text;user-select:text}body.schau .lock.wand{opacity:0;visibility:hidden;transition:opacity .35s,visibility 0s .35s}'+
  /* Schmale Anzeige (auch mit grosser Schrift am Handy): Der Name bleibt auf einer Zeile */
  '.lock.wand .lock-brand b{white-space:nowrap}@media (max-width:350px){.lock.wand .lock-brand{padding-inline-end:112px}.lock.wand .lock-brand b{font-size:14px;letter-spacing:.03em;gap:7px}}'+
  '.lock .anmz,.lock .anmzs{margin:14px 0 0;padding-inline-start:10px}.lock .anmz svg,.lock .anmzs svg{width:18px;height:18px;margin-inline-end:4px}[dir=rtl] .lock .anmz svg,[dir=rtl] .lock .anmzs svg{transform:scaleX(-1)}.lock .sub3{margin:18px 0 8px;font-size:15px;font-weight:600;color:var(--ink)}.lock .zl{margin:0 0 10px}.lock .zl+.hint,.lock .zl+.err+.zl{margin-top:0}.lock .hint{margin:0 0 4px}.lock .anmf{margin:0 0 14px}.lock .anmzl{margin:18px 0 0}.lock .anmz+h1{margin-top:12px}.lock h1+.anmfi,.dialog h2+.anmfi{margin:-8px 0 14px;font-weight:600;color:var(--accent)}.lock .zlz:not(button):hover{background:none}'+
  '.anmb .dfeld,.anmb .dfeld .btn{width:100%}.anmb .dfeld .btn{justify-content:center}.anmb .fld{margin-bottom:12px}'+
  /* Seite mit den Sprachen, breit und quer: Der Balken mit «Weiter» steht unter der Karte und nicht quer über dem Graffiti */
  '.lock.wand.wb .sprfuss,.lock.wand.wq .sprfuss{left:auto;right:auto}.lock.wand.wb .sprfuss{inset-inline-start:calc(var(--gr) + max(24px,(100vw - var(--gr) - 420px)/2));width:420px;padding:12px 28px 16px}.lock.wand.wq .sprfuss{inset-inline-start:calc(var(--gr) + 14px);inset-inline-end:16px;padding:8px 18px calc(8px + var(--sab,0px))}.lock.wand.wb .sprfuss>div,.lock.wand.wq .sprfuss>div{max-width:none}'+
  /* Das Logo auf der Startseite etwas grösser, damit man es erkennt */
  '.lock-brand b::before{width:40px;height:40px;margin:-8px 0}@media (max-width:350px){.lock-brand b::before{width:34px;height:34px;margin:-6px 0}}.lock.wand.wq.wf .lock-brand b::before{width:30px;height:30px;margin:-4px 0}'+
  '.lock.wand .hint{color:var(--ink-2)}.lock.wand .zl-t small{color:var(--ink-2)}.lock.wand .zl{border-color:var(--line-strong)}';document.head.appendChild(st)})();
/* Ein Haken vor dem Satz («✓ Mindestens 8 Zeichen») darf die Übersetzung nicht verhindern: Mit Zahlen oder Zeichen darin blieb der Satz deutsch */
var uiTextE244=uiText;uiText=function(t,l){var r=uiTextE244.apply(this,arguments);if(r==null&&t&&l&&/^✓\s/.test(t)){var x=uiTextE244.call(this,t.slice(1).trim(),l);if(x!=null)r='✓ '+x}return r};
