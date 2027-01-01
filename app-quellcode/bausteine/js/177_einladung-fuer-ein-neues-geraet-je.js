/* ⟪Baustein einl244⟫ */
/* ===== 2.44: Einladung für ein neues Gerät – je Person, 2 Stunden gültig, ohne Admin-Passwort (David, 31.12.) =====
   QR-Code und Datei «Einladung_….txt» gehören zu einer Person: Darin steckt der Schlüssel des Teams, verschlüsselt mit dem Passwort dieser Person (beim ersten Mal
   mit dem Startpasswort). Der Admin erzeugt sie gleich nach dem Anlegen, unter Benutzer oder unter Abgleich & Geräte, so oft er will; jede gilt 2 Stunden.
   Die Einladung trägt, wann sie entstanden ist (ab). Das neue Gerät prüft das beim Lesen, nach dem Passwort und mit einem eigenen Server auch gegen dessen Uhr.
   Dieselbe Zeit steckt zusammen mit dem Zugang zum Server verschlüsselt im Teil «z» (AES-GCM mit dem Schlüssel des Teams): Wer nur den Code hat, kann weder die
   Zeit ändern noch den Server erreichen. Einladungen aus älteren Versionen (SMPI1) haben keine Zeit und gelten nicht mehr.
   Vorläufig (auth2.vorl = Ende der Frist): Nach dem Anmelden sieht man nur die Seite «Erster Abgleich». Offen ist die App erst, wenn die eigenen Daten vom Server
   oder von einem anderen Gerät des Teams da sind (einlDa). Klappt das nicht innert der Frist, wird das Gerät wieder leer.
   Prüfung: Bereich «einladung». */
var EINL={ms:2*36e5,code:'',uid:'',an:0,t:0,nein:'',pw:{},alt:null,um:false,tor:false,hand:false,ja:null,bis:0,tt:0,srvAb:0,gr:-1,grAm:0,wer:''};
var EINL_TXT={aus:'Diese Einladung ist abgelaufen. Sie gilt 2 Stunden. Auf dem Admin-Gerät eine neue erzeugen. Ist sie ganz neu, stimmt auf einem der beiden Geräte die Uhr nicht.',
  alt:'Diese Einladung stammt von einer älteren Version der App. Zuerst das Admin-Gerät aktualisieren, dann eine neue erzeugen.',
  uhr:'Auf einem der beiden Geräte stimmt die Uhr nicht. Datum und Zeit prüfen, dann auf dem Admin-Gerät eine neue Einladung erzeugen.'};
/* Geht die Uhr des Geräts falsch, zählt die des Servers (UHRF.d: um wie viel sie abweicht) */
function einlJetzt(){var d=+((typeof UHRF==='object'&&UHRF)||{}).d||0;return Math.round(Date.now()-(Math.abs(d)>3e5?d:0))}
function einlFehler(o,t){t=t||Date.now();var ab=+(o||{}).ab||0;if(!ab)return 'alt';if(t>ab+EINL.ms)return 'aus';return t<ab-6e5?'uhr':''}
async function einlKey(raw){return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',TE.encode('einladung|'+b64ue(raw))),'AES-GCM',false,['encrypt','decrypt'])}
function einlAad(o){return TE.encode(JSON.stringify(['einladung',o.t,o.p,o.u.id,o.u.name,o.u.role,o.u.neu?1:0,o.u.wrap]))}
async function einlZu(raw,o,t){var iv=rnd(12),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:iv,additionalData:einlAad(o)},await einlKey(raw),TE.encode(t))),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);return b64ue(b)}
async function einlAuf(raw,o){var b=b64ud(o.z);return TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:einlAad(o)},await einlKey(raw),b.slice(12)))}

/* ---------- Startpasswort ----------
   Es schützt auch die Einladung. Darum 10 zufällige Zeichen ohne verwechselbare (50 Bit), als XXXXX-XXXXX; beim Eintippen sind Gross- und Kleinschreibung und der Strich egal */
startPw=function(){var A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',b=rnd(10),s='';for(var i=0;i<10;i++)s+=A[b[i]&31];return s.slice(0,5)+'-'+s.slice(5)};
function startPwForm(v){var m=/^\s*([a-z2-9]{5})[\s-]*([a-z2-9]{5})\s*$/i.exec(String(v||''));if(!m)return '';var n=m[1].toUpperCase()+'-'+m[2].toUpperCase();return n===v?'':n}
/* Angaben zu einer Person: links das Wort, rechts der Wert in einer eigenen Zeile */
function einlAngabe(t,v){return '<div class="einla"><span>'+t+'</span><code class="notr">'+esc(v)+'</code></div>'}

/* ---------- Beim Admin ---------- */
function einlName(u){return anzeigeName(u.id,u.name)}
function einlPersonen(){return benutzer().filter(function(u){return !u.disabled&&(u.cred||{}).wrap})}
inviteCode=async function(uid){uid=uid||EINL.uid||Auth.user.id;
  /* Solange der QR-Code auf dem Bildschirm steht, enthält die Datei denselben Code */
  if(EINL.code&&EINL.uid===uid&&document.querySelector('#qrBox[data-einl]'))return EINL.code;
  await usersToMeta();var a2=await DB.get('meta','auth2'),u=await DB.get('meta','user:'+uid),r=rec(uid),k=srvConf();if(!u||!u.wrap||u.disabled)throw new Error('person');
  var p={id:u.id,name:u.name,role:u.role,salt:u.salt,iter:u.iter,wrap:u.wrap,pwAt:u.pwAt||0},n=r?einlName(r):'';if(u.role==='admin')p.apk=u.apk;if(u.mustChange)p.neu=1;if(n&&n!==u.name)p.anz=n;
  var o={v:3,t:a2.team,p:a2.apub,dev:Dev.info(),u:p,ab:einlJetzt()};
  o.z=await einlZu(Sec.teamRaw,o,JSON.stringify({ab:o.ab,srv:k.url&&k.token?{u:k.url,k:k.token}:0,pf:pfFuerEinladung()}));EINL.uid=uid;EINL.an=Date.now();
  return EINL.code='SMPI2'+JSON.stringify(o).replace(/[\u007f-\uffff]/g,function(c){return '\\u'+('000'+c.charCodeAt(0).toString(16)).slice(-4)})};
/* Zuerst für wen (sobald es mehrere gibt), dann der Code. EINL.um: Das eigene Fenster wechselt nur seinen Inhalt */
function einlFenster(h){EINL.um=true;try{openDialog(h)}finally{EINL.um=false}}
inviteDialog=async function(uid){if(!Auth.unlocked||!isAdmin())return;uid=typeof uid==='string'?uid:'';var L=einlPersonen(),u,code;
  if(!uid&&L.length>1){einlFenster('<h2>Für wen?</h2>'+zl(L.map(function(x){return {act:'einl-wer',d:{id:x.id},ic:I.users,t:'<span class="notr">'+esc(einlName(x))+'</span>',troh:1,s:x.role==='admin'?'Admin':x.role==='lehrling'?'Lehrling':''}}))+'<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button></div>');return}
  uid=uid||Auth.user.id;u=rec(uid);if(EINL.uid!==uid)EINL.code='';
  try{code=await inviteCode(uid)}catch(e){console.warn('Einladung',e);toast('Die Einladung liess sich nicht erzeugen');return}
  einlFenster('<h2>Einladung</h2><p class="einlwer notr">'+esc(u?einlName(u):Auth.user.name)+'</p><p><span>Auf dem neuen Gerät «Zu einem bestehenden Team» wählen und den Code scannen.</span> <span>'+(u&&u.mustChange?'Anmelden mit dem Startpasswort.':'Anmelden mit dem eigenen Passwort.')+'</span></p>'+
    (u&&u.mustChange&&EINL.pw[uid]?'<div class="einlk">'+einlAngabe('Startpasswort',EINL.pw[uid])+'</div>':'')+
    '<div class="qr" id="qrBox" data-einl="1"></div>'+einlZeitHTML()+zl([{act:'invite-save-file',ic:I.share,t:'Als Datei senden'},!abgAuto()&&{act:'ab-voll',ic:I.download,t:'Danach: Daten senden',s:'Als Datei an das neue Gerät'},{act:'einl-neu',ic:I.sync,t:'Neu erzeugen',s:'Gilt dann wieder 2 Stunden.'},u&&u.mustChange&&!EINL.pw[uid]&&{act:'einl-pw',ic:I.key,t:'Neues Startpasswort'}])+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Fertig</button></div>');
  drawQR($('#qrBox'),code);audit('Einladung erzeugt: '+(u?einlName(u):Auth.user.name));
  /* Das Konto muss auf dem Server sein, bevor das neue Gerät danach fragt */
  if(abgAuto()&&!SRV.busy)setTimeout(function(){srvAbgleich(true)},300)};
/* Beim Admin: wie lange der Code gilt. Steht er nach 2 Stunden noch da, erscheint von selbst ein neuer */
function einlHM(t){var d=new Date(t);return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)}
function einlZeitHTML(){clearTimeout(EINL.t);EINL.t=setTimeout(function(){if(Auth.unlocked&&document.querySelector('#qrBox[data-einl]')){EINL.code='';inviteDialog(EINL.uid)}},EINL.ms-6e4);
  return '<p class="hint" id="einlZeit" data-kurz="0" style="margin:6px 0 12px"><span>QR-Code und Datei sind 2 Stunden gültig:</span> <span class="notr">'+einlHM(EINL.an)+'–'+einlHM(EINL.an+EINL.ms)+'</span>'+qh('Vertraulich behandeln: Darin steckt der Zugang dieser Person, verschlüsselt mit ihrem Passwort.')+'</p>'}
/* Geöffnet aus einem anderen Fenster (Startpasswort und Code der neuen Person): Dieses kommt danach wieder */
function einlAus(uid){var s=document.getElementById('scrim');EINL.alt=null;if(s){s.remove();EINL.alt=s}inviteDialog(uid)}
var closeDialogE244=closeDialog;closeDialog=function(){var s=document.getElementById('scrim'),mein=!!(s&&s.querySelector('#qrBox[data-einl],[data-act="einl-wer"]')),r=closeDialogE244.apply(this,arguments),a;
  if(mein&&!EINL.um){a=EINL.alt;EINL.alt=null;if(a&&Auth.unlocked&&isAdmin())document.body.appendChild(a)}return r};
function einlZeile(uid){return zl([{act:'einl-hier',d:{id:uid},ic:I.phone,t:'Einladung',s:'Datei oder QR-Code'}],'einlz')}
/* nach dem Anlegen: je Person eine Zeile */
var teamErgebnisE244=teamErgebnis;teamErgebnis=function(out){var r=teamErgebnisE244.apply(this,arguments);try{var Z=document.querySelectorAll('#scrim .teamorow');(out||[]).forEach(function(x,i){if(!x.pw||!Z[i])return;
  var u=benutzer().filter(function(y){return normLogin(y.name)===normLogin(x.name)})[0];if(!u)return;EINL.pw[u.id]=x.pw;Z[i].insertAdjacentHTML('beforeend',einlZeile(u.id))})}catch(e){console.warn(e)}return r};
/* Einzeln angelegt oder Passwort zurückgesetzt: Das Startpasswort steht schon da (man kann es ändern), danach steht es mit dem Code im selben Kasten */
function einlVor(id,rg){var i=document.querySelector('#scrim #'+id);if(!i||i.value)return;i.value=startPw();i.type='text';pwRulesLive(i,rg)}
var userDialogE244=userDialog;userDialog=function(u){var r=userDialogE244.apply(this,arguments);if(!u)einlVor('nuPw','nuRules');return r};
var userResetDialogE244=userResetDialog;userResetDialog=function(){var r=userResetDialogE244.apply(this,arguments);einlVor('rsPw','rsRules');return r};
function einlCodeZeile(uid,pw){var f=document.querySelector('#scrim .rcode'),u=rec(uid),k;if(!f||!u||!u.mustChange||!pw)return;EINL.pw[uid]=pw;k=document.createElement('div');k.className='teamout einl1';
  k.innerHTML='<div class="teamorow"><div class="einln"><b class="notr">'+esc(einlName(u))+'</b></div>'+einlAngabe('Startpasswort',pw)+einlAngabe('Code',f.lastChild.textContent)+einlZeile(uid)+'</div>';f.parentNode.replaceChild(k,f)}
var userSaveE244=userSave;userSave=async function(id){var pw=($('#nuPw')||{}).value||'',da={};if(!id)benutzer().forEach(function(u){da[u.id]=1});var r=await userSaveE244.apply(this,arguments);
  if(!id&&pw)try{var u=benutzer().filter(function(x){return !da[x.id]})[0];if(u)einlCodeZeile(u.id,pw)}catch(e){console.warn(e)}return r};
var userResetOkE244=userResetOk;userResetOk=async function(id){var pw=($('#rsPw')||{}).value||'',r=await userResetOkE244.apply(this,arguments);try{einlCodeZeile(id,pw)}catch(e){console.warn(e)}return r};
/* Das Startpasswort weiss niemand mehr: ein neues, der Wiederherstellungscode bleibt */
async function einlNeuesPw(uid){var u=rec(uid);if(!u||u.role==='admin'||!u.mustChange||!Sec.teamRaw)return;var pw=startPw();u.cred=Object.assign({},u.cred,await Sec.newCred(pw,Sec.teamRaw));await signUser(u);touch(u,{now:true});await usersToMeta();
  audit('Passwort zurückgesetzt: '+u.name);EINL.pw[uid]=pw;EINL.code='';inviteDialog(uid)}
/* unter Benutzer: Was man mit einer Person tun kann, steht als Zeilen in einer Schachtel statt als Knöpfe in verschiedener Breite */
var admUserListRenderE244=admUserListRender;admUserListRender=async function(){var r=await admUserListRenderE244.apply(this,arguments);try{var el=$('#admUserList');if(el&&isAdmin()){var Z=el.querySelectorAll('.urow'),L=benutzer();
  if(Z.length===L.length)L.forEach(function(u,i){var z=Z[i],a=z.querySelector('.actions'),d=document.createElement('div'),R=[!u.disabled&&{act:'einl-hier',ic:I.phone,t:'Einladung',s:'Datei oder QR-Code'}];if(z.querySelector('.einlz'))return;
    [['u-edit',I.pen,'Bearbeiten'],['u-reset',I.key,'Passwort zurücksetzen'],['u-del',I.trash,'Benutzer löschen']].forEach(function(x){var b=a&&a.querySelector('[data-act="'+x[0]+'"]');if(b){b.remove();R.push({act:x[0],ic:x[1],t:x[2]})}});
    R=R.filter(Boolean);R.forEach(function(x){x.d={id:u.id}});if(!R.length)return;d.innerHTML=zl(R,'einlz');if(a&&a.children.length)a.parentNode.insertBefore(d.firstChild,a.nextSibling);else{if(a)a.remove();z.appendChild(d.firstChild)}})}}catch(e){console.warn(e)}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="einl-"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;var a=b.dataset.act;ev.preventDefault();ev.stopImmediatePropagation();
  if(a==='einl-wer')inviteDialog(b.dataset.id);else if(a==='einl-neu'){EINL.code='';inviteDialog(EINL.uid)}else if(a==='einl-pw'){b.disabled=true;einlNeuesPw(EINL.uid)}else if(a==='einl-hier'){if(document.getElementById('scrim'))einlAus(b.dataset.id);else inviteDialog(b.dataset.id)}},true);

/* ---------- Auf dem neuen Gerät: Einladung lesen ---------- */
applyInviteText=function(txt){var s=String(txt||''),i=s.indexOf('SMPI2'),o,f;EINL.nein='';
  if(i<0&&s.indexOf('SMPI1')>=0){einlNein('alt');return false}
  try{if(i<0)throw 0;o=JSON.parse(s.slice(i+5).replace(/[\r\n]+/g,'').replace(/[^}]*$/,''));if(!o||!o.t||!o.u||!o.u.id||!o.u.name||!o.u.role||!o.u.wrap||!o.u.salt||!o.p||!o.z||(o.u.role==='admin'&&!o.u.apk))throw 0}
  catch(e){toast('Das ist kein gültiger Einladungs-Code dieser Anwendung');return false}
  f=einlFehler(o);if(f){einlNein(f);return false}LOCK.invite=o;renderLock();return true};
/* Nicht angenommen: Der Grund steht auf der Seite «Zu einem bestehenden Team», bis man weitergeht oder eine neue liest */
function einlNein(f){LOCK.invite=null;INV_SRV=null;EINL.nein=f;LOCK.page='team';if($('#scrim'))closeDialog();renderLock()}
function einlNeinHTML(){return EINL.nein?'<div class="note warn" id="einlNein" role="alert" style="margin:0 0 14px">'+EINL_TXT[EINL.nein]+'</div>':''}
function einlLockHTML(o){var u=o.u;return '<h1>Einladung</h1><p class="anmfi notr">'+esc(u.anz||u.name)+'</p><p>'+(u.neu?'Anmelden mit dem Startpasswort.':'Anmelden mit dem eigenen Passwort.')+'</p><input type="hidden" id="lgName" value="'+esc(u.name)+'">'+
  pwField('pw',u.neu?'Startpasswort':'Passwort','current-password')+'<p class="err" id="lockErr" role="alert"></p><button class="btn primary wide" data-act="unlock" id="lockBtn">Anmelden</button>'}
/* Nach dem Passwort: Ergebnis leer = in Ordnung, 'fremd' = verändert oder von einem anderen Team, sonst der Grund */
async function einlPruef(raw,o){var z,s,f;INV_SRV=null;try{z=JSON.parse(await einlAuf(raw,o))}catch(e){return 'fremd'}if(+z.ab!==+o.ab)return 'fremd';f=einlFehler(o);if(f)return f;PF.inv=z.pf&&z.pf.a?z.pf:null;s=z.srv;if(!s||!s.u||!s.k)return '';
  try{if(navigator.onLine!==false){var t0=Date.now(),j=await (await srvFetch('a=ping',{timeout:6000},{url:String(s.u),token:String(s.k)})).json(),t1=Date.now();if(j&&j.zeit>1e9&&einlFehler(o,j.zeit*1000+(t1-t0)/2)==='aus')return 'aus'}}catch(e){}
  INV_SRV={url:String(s.u),token:String(s.k)};return ''}
joinWithInvite=async function(pw){var o=LOCK.invite,u=o.u,ad=u.role==='admin',raw=null,priv=null,V=[pw,startPwForm(pw)],i,kk,ef,mu,s;
  for(i=0;i<2&&!raw;i++)if(V[i])try{kk=await Sec.kek(V[i],u.salt,u.iter);raw=await Sec.unwrap(kk,u.wrap);if(ad)priv=JSON.parse(TD.decode(await Sec.unwrap(kk,u.apk)));pw=V[i]}catch(e){raw=null}
  if(!raw){Throttle.fail();lockFail('Passwort falsch.');return}
  ef=(await Sec.teamId(raw))!==o.t||(ad&&!ASig.matches(priv,o.p))?'fremd':await einlPruef(raw,o);
  if(ef==='fremd'){lockFail('Die Einladung passt nicht zum Passwort. Bitte einen neuen Code anzeigen lassen.');return}if(ef){einlNein(ef);return}
  mu={k:'user:'+u.id,id:u.id,name:u.name,email:'',role:u.role,ok:true,mustChange:!!u.neu};if(u.anz)mu.anz=u.anz;Object.assign(mu,credFields(u));
  await DB.write([{store:'meta',put:{k:'auth2',v:2,team:o.t,apub:o.p,since:Date.now(),joined:true,vorl:+o.ab+EINL.ms}},{store:'meta',put:mu}]);
  if(o.dev)try{SyncLog.know(o.dev)}catch(e){}
  s=INV_SRV;INV_SRV=null;if(s&&srvUrlOk(s.url)&&s.token.length>=20)lsSet('servicemappe.srvLokal',JSON.stringify({url:s.url,token:s.token,auto:true}));
  /* So steht das Gerät beim Admin in der Liste: «Handy Luca» */
  if(!lsGet('servicemappe.devName'))try{Dev.setName((isPC()?'PC':uiWort(/iPad|Tablet/i.test(navigator.userAgent)||(/Android/.test(navigator.userAgent)&&!/Mobile/.test(navigator.userAgent))?'Tablet':'Handy'))+' '+String(u.anz||u.name).split(' ')[0])}catch(e){}
  LOCK.invite=null;LOCK.page=LOCK.vor=null;Throttle.ok();lsSet('servicemappe.lastLogin',mu.name);
  await openSession(raw,mu,pw,priv)};

/* ---------- Vorläufig: nur die Seite «Erster Abgleich» ---------- */
/* Das eigene Konto kam mit dem Abgleich (vom Admin unterschrieben). Wer sich hier selbst aufgenommen hat, braucht das Konto des Admins */
function einlDa(){var me=Auth.user&&Store.cases.get(Auth.user.id),n=false;if(!me||me.deleted||me.kind!=='benutzer')return false;if(me.createdOn!==Dev.id())return true;
  Store.cases.forEach(function(r){if(r.kind==='benutzer'&&!r.deleted&&r.role==='admin'&&r.id!==me.id)n=true});return n}
/* Nach dem Passwort, bevor die erste Seite erscheint. Ergebnis true: Die App bleibt zu */
async function einlTor(){var a2=null,zu;try{a2=await DB.get('meta','auth2')}catch(e){}GER_BEIGETRETEN=!!(a2&&a2.joined);if(!a2||!a2.vorl)return false;
  try{var m=await DB.get('meta','user:'+Auth.user.id);EINL.wer=(m&&m.anz)||Auth.user.name}catch(e){EINL.wer=Auth.user.name}
  EINL.bis=+a2.vorl;EINL.tor=true;EINL.hand=false;EINL.srvAb=0;EINL.gr=-1;
  try{zu=await new Promise(function(ja){EINL.ja=ja;einlTorSeite();einlTakt()})}finally{EINL.tor=false;EINL.ja=null;clearTimeout(EINL.tt);document.body.classList.remove('eator')}
  if(zu||!Auth.unlocked)return true;
  try{a2=await DB.get('meta','auth2');delete a2.vorl;await DB.write([{store:'meta',put:a2}])}catch(e){console.warn(e)}
  await selfRecord();await usersToMeta();if(!Auth.unlocked)return true;setTimeout(function(){toast('Gerät eingerichtet')},700);return false}
function einlTorSeite(){var s=abgAuto();document.body.classList.add('eator');
  $('#app').innerHTML=lockShell('<h1>Erster Abgleich</h1><p class="anmfi notr">'+esc(EINL.wer||'')+'</p><p class="anmf" id="eaStand" role="status"></p>'+
    zl([s&&{act:'ea-los',ic:I.sync,t:'Nochmals versuchen'},{act:'ea-hand',ic:I.upload,t:'Von einem anderen Gerät',s:'Mit der Abgleich-Datei'},{act:'ea-weg',ic:I.trash,t:'Abbrechen',s:'Das Gerät wird wieder leer.'}])+
    '<p class="hint" data-kurz="0"><span>Ohne Abgleich verfällt die Einladung um</span> <span class="notr">'+einlHM(EINL.bis)+'</span></p>');
  einlStand(s?'Die Daten werden geholt …':'Daten von einem anderen Gerät holen.')}
function einlStand(t){var e=document.getElementById('eaStand');if(e&&e.dataset.t!==t){e.dataset.t=t;e.innerHTML='<span>'+t+'</span>'}}
/* Jede Sekunde nachsehen: Frist, Daten da, sonst alle 15 Sekunden den Server fragen */
async function einlTakt(){clearTimeout(EINL.tt);if(!EINL.ja)return;var g=Store.cases.size,ja;
  if(einlJetzt()>EINL.bis){einlLeeren('aus');return}
  if(g!==EINL.gr){EINL.gr=g;EINL.grAm=Date.now()}
  if(!document.getElementById('scrim'))EINL.hand=false;
  if(einlDa()&&!SRV.busy&&Date.now()-EINL.grAm>1500){ja=EINL.ja;EINL.ja=null;if(document.getElementById('scrim'))closeDialog();ja(false);return}
  if(abgAuto()&&!SRV.busy&&!EINL.hand&&Date.now()>EINL.srvAb){EINL.srvAb=Date.now()+15000;einlStand('Die Daten werden geholt …');
    srvAbgleich(true).then(function(ok){EINL.srvAb=Date.now()+15000;if(EINL.ja&&!einlDa())einlStand(ok?'Noch nichts da. Auf dem Admin-Gerät abgleichen.':SRV.fehler||'Der Server ist nicht erreichbar.')}).catch(function(e){console.warn(e)})}
  EINL.tt=setTimeout(einlTakt,1000)}
/* Frist vorbei oder abgebrochen: alles weg, danach steht die Startseite da */
function einlLeeren(w){clearTimeout(EINL.tt);EINL.ja=null;try{FIRMA.rohS.setItem('davidsapp.einl',w)}catch(e){}geraetLeeren()}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="ea-"]');if(!b||!EINL.ja)return;ev.preventDefault();ev.stopImmediatePropagation();var a=b.dataset.act;
  if(a==='ea-los'){EINL.srvAb=0;einlTakt()}else if(a==='ea-hand'){EINL.hand=true;QRS.open()}else if(a==='ea-weg')einlLeeren('weg')},true);
/* «Willkommen! Was machst du?» und «Zuerst ausprobieren?» gehören zur Ersteinrichtung: nur beim Admin, nur auf dem Gerät, auf dem die Firma entstanden ist */
var ansWillkommenE244=ansWillkommenHTML;ansWillkommenHTML=function(){return GER_BEIGETRETEN?'':ansWillkommenE244.apply(this,arguments)};
var probeAngebotE244=probeAngebotHTML;probeAngebotHTML=function(){return GER_BEIGETRETEN?'':probeAngebotE244.apply(this,arguments)};
var renderE244=render;render=function(){if(EINL.tor)return;return renderE244.apply(this,arguments)};
var openDialogE244=openDialog;openDialog=function(){if(EINL.tor&&!EINL.hand)return;return openDialogE244.apply(this,arguments)};
/* Automatische Sperre auf der Seite «Erster Abgleich»: Danach steht die Anmeldung da, die Frist läuft weiter */
var lockAppE244=lockApp;lockApp=async function(){EINL.alt=null;EINL.pw={};EINL.code='';var ja=EINL.ja;EINL.ja=null;clearTimeout(EINL.tt);var r=await lockAppE244.apply(this,arguments);if(ja){if(Auth.unlocked)EINL.ja=ja;else ja(true)}return r};
/* Beim Start: Frist inzwischen vorbei? Und nach dem Leeren der Grund dazu */
async function einlStart(){var w='',a2;try{w=FIRMA.rohS.getItem('davidsapp.einl')||'';if(w){FIRMA.rohS.removeItem('davidsapp.einl');FIRMA.rohS.removeItem('davidsapp.resetDone');sessionStorage.removeItem('servicemappe.resetDone')}}catch(e){}
  try{a2=await DB.get('meta','auth2')}catch(e){}
  if(w==='aus'){if(a2)LOCK.weg=EINL_TXT.aus;else{EINL.nein='aus';LOCK.page='team'}return false}
  if(a2&&a2.vorl&&Date.now()>+a2.vorl){einlLeeren('aus');return true}return false}
/* ---------- Einladungen in den Messenger (Briefanger) ----------
   Ab sync.php Version 11 stellt der Server Einladungen aus, die nach 2 Stunden ablaufen. In früheren QR-Codes und Links steht noch der Beitritts-Code selbst.
   Darum wechselt das Gerät des Admins ihn einmal, sobald die neue sync.php auf dem Webspace liegt: Frühere Einladungen gelten danach nicht mehr.
   Der neue Code entsteht aus dem bisherigen und dem Admin-Code. So kommen zwei Geräte des Admins auf denselben, und ein abgebrochener Wechsel lässt sich wiederholen. */
var FBXUM={am:0,url:''};
async function fbxUmstellen(){
  var cf=fbxConf(),url=fbxServer();if(!Auth.unlocked||EINL.tor||!isAdmin()||!cf||!cf.admin||cf.e2||!url||(FBXUM.url===url&&Date.now()-FBXUM.am<600000))return false;FBXUM={am:Date.now(),url:url};
  try{var p=await (await fetch(url+'&a=ping',{cache:'no-store'})).json();if(!p||!p.einl||!p.eingerichtet)return false;
    var neu=hexVon(await crypto.subtle.digest('SHA-256',TE.encode('einladung-2|'+cf.admin+'|'+cf.join))),r=await fetch(url+'&a=join&um=1',{method:'POST',cache:'no-store',headers:{'X-Admin':cf.admin},body:neu});
    var st=settings();if(!r.ok||!Auth.unlocked||!isAdmin()||!st.fbx||st.fbx.join!==cf.join)return false;
    st.fbx=Object.assign({},st.fbx,{join:neu,am:Date.now(),e2:1});saveSettings(st);fbxTick();return true}
  catch(e){console.warn('Briefanger',e);return false}}
var fbxTickE244=fbxTick;fbxTick=function(){var r=fbxTickE244.apply(this,arguments);fbxUmstellen();return r};
(function(){var st=document.createElement('style');st.textContent='.einlwer{font-weight:600;font-size:17px;margin:-6px 0 6px}.einlk{border:1px solid var(--line-strong);border-radius:14px;padding:0 14px;margin:0 0 12px}.einla{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:0 14px;padding:10px 0;border-top:1px solid var(--line)}.einlk>.einla:first-child{border-top:0}.einla>span{color:var(--ink-2)}.einla code{font-size:16px;font-weight:600;letter-spacing:.02em;min-width:0}.teamout{gap:12px}.teamorow{display:block;border:1px solid var(--line-strong);border-radius:14px;padding:0 14px;overflow:hidden}.teamorow>.einln{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 14px;padding:11px 0}.teamorow>.einln b{flex:none;max-width:100%}.teamorow>.einln>span{color:var(--ink-2)}.teamorow>.zl{margin:0 -14px;width:auto;border:0;border-top:1px solid var(--line);border-radius:0}.urow .einlz{margin:8px 0 0;width:100%}.eator #lzBar,.eator #codeBar,.eator .fbxhost{display:none!important}';document.head.appendChild(st)})();
