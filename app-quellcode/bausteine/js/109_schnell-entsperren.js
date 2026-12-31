/* ⟪Baustein sperre231⟫ */
/* ===== 2.31: Schnell entsperren =====
   Die App sperrt sich nach einer Pause (Einstellungen › Darstellung und Sperre). Bisher brauchte es dann das ganze Passwort.
   Android: Fingerabdruck, Gesicht oder Bildschirmsperre. Der Zugang (Teamschlüssel, beim Admin auch sein Signierschlüssel) liegt verschlüsselt auf dem
     Gerät; den Schlüssel dazu hält der Schlüsselspeicher des Handys (Android Keystore, Plugin «Schloss») und gibt ihn nur nach der Prüfung frei.
   Sonst (iPhone, Computer): ein PIN mit 4 bis 8 Ziffern. Er gilt nur, solange die App offen bleibt: Beim Sperren wird der Zugang mit dem PIN
     verschlüsselt im Arbeitsspeicher gehalten. Nach fünf falschen Eingaben, nach dem Abmelden und nach einem Neustart gilt das Passwort.
   Das Passwort bleibt in jedem Fall gültig. Ändert es jemand, oder wird das Konto gesperrt, gilt nur noch das neue Passwort.
   Nach dem Entsperren geht es dort weiter, wo man war (bisher immer auf der Startseite). */
(function(){var st=document.createElement('style');st.textContent=
  '.pinfeld{font-size:28px!important;letter-spacing:.5em;text-align:center;padding-left:.5em!important}'+
  '.fingerknopf{margin:16px 0 18px}.fingeroder{display:flex;align-items:center;gap:12px;color:var(--ink-3);font-size:14px;margin:0 0 14px}.fingeroder::before,.fingeroder::after{content:"";flex:1;height:1px;background:var(--line)}';
  document.head.appendChild(st)})();
var SCHN={stand:null,hat:{},pin:null,mem:null,ort:null,auto:true,fragt:false,zuletzt:0,sperrt:false};

/* Dasselbe Passwort nicht zweimal hintereinander ausrechnen (beim Admin: Teamschlüssel und Signierschlüssel) */
(function(){var alt=Sec.kek,m=null;Sec.kek=async function(pw,salz,runden){var k=[pw,salz,runden||KDF_ITER2].join('\n');if(m&&m.k===k)return m.v;
  var v=await alt.apply(this,arguments);m={k:k,v:v};setTimeout(function(){if(m&&m.k===k)m=null},3000);return v}})();

/* ---------- Zugang einpacken und damit anmelden ---------- */
function schnInhalt(u){return JSON.stringify({u:u.id,at:u.pwAt||0,raw:b64e(Sec.teamRaw),priv:u.role==='admin'?(ASig.privJwk||null):null})}
async function schnOeffnen(t){var o=JSON.parse(t),raw=b64d(o.raw),a2=await DB.get('meta','auth2'),u=await DB.get('meta','user:'+o.u);
  if(!u||u.disabled||u.mustChange||!(u.ok||u.role==='admin')||(u.pwAt||0)!==(o.at||0)||!a2||a2.team!==await Sec.teamId(raw))return false;
  try{Throttle.ok(u.name)}catch(e){}lsSet('servicemappe.lastLogin',u.name);LOCK.notice='';
  await openSession(raw,u,null,o.priv||null);return true}

/* ---------- PIN ---------- */
async function pinBits(pin,salz){return new Uint8Array(await Sec.bits(pin,b64d(salz),KDF_ITER2))}
function pinKey(bits){return crypto.subtle.importKey('raw',bits,{name:'AES-GCM'},false,['encrypt','decrypt'])}
async function pinSetzen(pw,pin){var u=await DB.get('meta','user:'+Auth.user.id),salz=b64e(rnd(16)),s2=b64e(rnd(16)),bits=await pinBits(pin,salz);
  await DB.write([{store:'meta',put:{k:'pin:'+u.id,at:u.pwAt||0,n:pin.length,salz:salz,s2:s2,wrap:await Sec.wrap(await Sec.kek(pw,s2,KDF_ITER2),bits)}}]);
  SCHN.pin={u:u.id,n:pin.length,salz:salz,bits:bits};SCHN.hat.pin=true}
async function pinLaden(pw,u){var r=await DB.get('meta','pin:'+u.id);if(!r)return;
  try{if((r.at||0)!==(u.pwAt||0))throw 0;SCHN.pin={u:u.id,n:r.n,salz:r.salz,bits:await Sec.unwrap(await Sec.kek(pw,r.s2,KDF_ITER2),r.wrap)};SCHN.hat.pin=true}
  catch(e){await DB.write([{store:'meta',del:'pin:'+u.id}]);SCHN.hat.pin=false}}
async function pinWeg(){SCHN.pin=null;SCHN.hat.pin=false;await DB.write([{store:'meta',del:'pin:'+Auth.user.id}])}
function pinZuEinfach(p){return /^(\d)\1+$/.test(p)||'01234567890'.indexOf(p)>=0||'09876543210'.indexOf(p)>=0}
function pinDialog(){var d=SCHN.hat.pin;
  function f(id,l){return '<div class="fld"><label class="lab" for="'+id+'">'+l+'</label><input id="'+id+'" class="pinfeld" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="8"></div>'}
  openDialog('<h2>'+(d?'PIN ändern':'PIN festlegen')+'</h2><p>Nach der automatischen Sperre genügt dann dieser PIN. Nach einem Neustart der App braucht es wieder das Passwort.</p>'+
    pwField('pinPw','Passwort','current-password')+f('pin1','PIN, 4 bis 8 Ziffern')+f('pin2','PIN wiederholen')+'<p class="err" id="pinErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="pin-ok" id="pinOk">Speichern</button></div>',{center:true});var p=$('#pinPw');if(p)p.focus()}
async function pinSpeichern(){var err=$('#pinErr'),b=$('#pinOk'),pw=$('#pinPw').value,p=$('#pin1').value.replace(/\D/g,''),p2=$('#pin2').value.replace(/\D/g,'');
  if(p.length<4||p.length>8){err.textContent='Der PIN braucht 4 bis 8 Ziffern.';return}
  if(pinZuEinfach(p)){err.textContent='Dieser PIN ist zu einfach.';return}
  if(p!==p2){err.textContent='Die beiden PIN stimmen nicht überein.';return}
  b.disabled=true;try{if(!(await pwOk(pw))){err.textContent='Passwort falsch.';b.disabled=false;return}
    await pinSetzen(pw,p);try{audit('PIN festgelegt')}catch(e){}closeDialog();toast('PIN festgelegt');schnNeu()}catch(e){console.error(e);err.textContent='Ändern fehlgeschlagen.';b.disabled=false}}
/* Neues Passwort: Der PIN bleibt, neu eingepackt */
var savePwV231=savePw;savePw=async function(){var neu=($('#pwN1')||{}).value,vor=null;try{vor=(await DB.get('meta','user:'+Auth.user.id)).pwAt}catch(e){}
  var r=await savePwV231.apply(this,arguments);
  try{var u=await DB.get('meta','user:'+Auth.user.id),p=SCHN.pin;if(u&&u.pwAt!==vor){
      if(p){var s2=b64e(rnd(16));await DB.write([{store:'meta',put:{k:'pin:'+u.id,at:u.pwAt||0,n:p.n,salz:p.salz,s2:s2,wrap:await Sec.wrap(await Sec.kek(neu,s2,KDF_ITER2),p.bits)}}])}
      if(SCHN.hat.finger)fingerEin(true)}}catch(e){console.warn(e)}return r};

/* ---------- Fingerabdruck, Gesicht oder Bildschirmsperre (Android) ---------- */
/* Einstellungen oder Startseite neu zeigen (das angetippte Kästchen hat noch den Fokus) */
function schnNeu(){if(Auth.unlocked&&S.view==='home'&&!$('#scrim'))stay()}
async function schnStand(){if(SCHN.stand)return SCHN.stand;var r={geht:false};if(capNativ()&&capHat('Schloss')){try{r=(await capRufen('Schloss','stand'))||r}catch(e){}}return SCHN.stand=r}
function fingerWort(){var a=SCHN.stand&&SCHN.stand.art;return a==='finger'?'Mit Fingerabdruck entsperren':a==='gesicht'?'Mit dem Gesicht entsperren':'Mit der Bildschirmsperre entsperren'}
function fingerTexte(t){return {titel:uiWort(t),text:'David’s APP',abbrechen:uiWort('Abbrechen')}}
async function fingerEin(leise){SCHN.stand=null;var st=await schnStand();if(!st.geht){if(!leise)toast('Auf diesem Handy ist keine Bildschirmsperre eingerichtet.');return false}
  try{var u=await DB.get('meta','user:'+Auth.user.id),r=await capRufen('Schloss','merken',Object.assign({daten:schnInhalt(u)},fingerTexte('Schnell entsperren')));
    await DB.write([{store:'meta',put:{k:'finger',u:u.id,at:u.pwAt||0,iv:r.iv,ct:r.ct}}]);SCHN.hat.finger=true;if(SCHN.hat.pin||SCHN.pin)await pinWeg();   /* der Fingerabdruck ersetzt einen früheren PIN */
    try{audit('Schnelles Entsperren eingeschaltet')}catch(e){}toast('Gespeichert');schnNeu();return true
  }catch(e){SCHN.hat.finger=false;if(!/abbruch/i.test(String(e&&e.message||e)))toast('Das hat nicht geklappt. Bitte nochmals versuchen.');schnNeu();return false}}
async function fingerWeg(){SCHN.hat.finger=false;try{await DB.write([{store:'meta',del:'finger'}])}catch(e){}try{await capRufen('Schloss','vergessen')}catch(e){}}
/* Ist auf dem Sperrbildschirm genau die Person gewählt, die das schnelle Entsperren auf diesem Gerät eingerichtet hat? */
function schnGewaehlt(){try{var n=$('#lgName');return !!(SCHN.fuer&&n&&normLogin(n.value)===normLogin(SCHN.fuer))}catch(e){return false}}
async function fingerAuf(){if(SCHN.fragt||Auth.unlocked)return;var f=await DB.get('meta','finger');if(!f)return;
  var fu=await DB.get('meta','user:'+f.u);if(!fu)return;SCHN.fuer=fu.name;if(!schnGewaehlt())return;   /* eine andere Person ist gewählt: nichts tun */
  SCHN.fragt=true;SCHN.zuletzt=Date.now();
  try{var r=await capRufen('Schloss','holen',Object.assign({iv:f.iv,ct:f.ct},fingerTexte('Entsperren')));lockBusy(true,'Wird geprüft …');
    var passt=false;try{passt=JSON.parse(r.daten).u===f.u}catch(e){}   /* der Inhalt muss zur Person gehören, für die er abgelegt wurde */
    if(!passt||!(await schnOeffnen(r.daten))){await fingerWeg();await renderLock();toast('Bitte einmal mit dem Passwort anmelden und das schnelle Entsperren neu einschalten.')}
  }catch(e){lockBusy(false);if(/ungueltig/i.test(String(e&&e.message||e))){await fingerWeg();await renderLock();toast('Bitte einmal mit dem Passwort anmelden und das schnelle Entsperren neu einschalten.')}}
  finally{SCHN.fragt=false;SCHN.zuletzt=Date.now()}}

/* ---------- Sperrbildschirm ---------- */
function pinSeite(){var M=SCHN.mem;
  $('#app').innerHTML=lockShell('<h1>Gesperrt</h1><p class="notr"><b>'+esc(M.name)+'</b></p><div class="fld"><label class="lab" for="pinEin">PIN</label><input id="pinEin" class="pinfeld" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="'+M.n+'"></div>'+
    '<p class="err" id="lockErr" role="alert"></p><button class="btn primary wide" data-act="pin-auf" id="lockBtn">Entsperren</button><div class="lockl"><button class="linkbtn" data-act="pin-pw">Mit Passwort anmelden</button></div>');
  var i=$('#pinEin');i.addEventListener('input',function(){if(i.value.length>=M.n)pinAuf()});i.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();pinAuf()}});i.focus()}
async function pinAuf(){var M=SCHN.mem,i=$('#pinEin'),b=$('#lockBtn'),p=i?i.value.replace(/\D/g,''):'';if(!M||!p||(b&&b.disabled))return;lockBusy(true,'Wird geprüft …');var t=null,bits=null;
  try{bits=await pinBits(p,M.salz);t=TD.decode(await Sec.unwrap(await pinKey(bits),M))}catch(e){t=null}
  if(t==null){M.fehl++;lockBusy(false);if(M.fehl>=5){SCHN.mem=null;await renderLock();toast('Fünfmal falsch. Bitte mit dem Passwort anmelden.');return}
    $('#lockErr').textContent='PIN falsch.';i.value='';i.focus();return}
  var n=M.n,salz=M.salz,u=M.u;SCHN.mem=null;SCHN.pin={u:u,n:n,salz:salz,bits:bits};SCHN.hat.pin=true;if(!(await schnOeffnen(t))){SCHN.pin=null;SCHN.hat.pin=false;await renderLock();toast('Bitte mit dem Passwort anmelden.')}}
var renderLockV231=renderLock;
renderLock=async function(){SCHN.ohne=false;
  try{var f0=SCHN.mem||Auth.unlocked?null:await DB.get('meta','finger');if(f0){var s0=await schnStand(),u0=await DB.get('meta','user:'+f0.u);SCHN.ohne=!!(s0.geht&&u0&&!u0.disabled&&(u0.pwAt||0)===(f0.at||0))}}catch(e){SCHN.ohne=false}
  var ohne=SCHN.ohne,r=await renderLockV231.apply(this,arguments);SCHN.ohne=false;
  try{var pw=$('#pw'),b=$('#lockBtn');if(Auth.unlocked||!pw||!b||b.dataset.act!=='unlock'||LOCK.invite||LOCK.lehrling)return r;
    if(SCHN.mem){pinSeite();return r}
    var f=await DB.get('meta','finger');if(!f)return r;var st=await schnStand(),u=await DB.get('meta','user:'+f.u);if(!st.geht||!u||u.disabled||(u.pwAt||0)!==(f.at||0)||Auth.unlocked||!document.body.contains(pw))return r;
    if($('#fingerBtn'))return r;SCHN.fuer=u.name;
    b.insertAdjacentHTML('afterend','<button type="button" class="btn wide fingerknopf" id="fingerBtn" data-act="finger-auf" style="margin:10px 0 0;display:none">'+I.key+'<span>'+fingerWort()+'</span></button>');
    var nf=$('#lgName'),zeig=function(){var k=$('#fingerBtn');if(k){k.style.display=schnGewaehlt()?'':'none';if(typeof wandPlatz==='function')wandPlatz()}};
    if(nf){nf.addEventListener('change',zeig);nf.addEventListener('input',zeig)}zeig();if(ohne&&!schnGewaehlt())pw.focus();
    SCHN.auto=false;   /* 2.41.1: Das Gerät fragt nicht mehr von selbst; es kommt immer zuerst der Startbildschirm */
  }catch(e){console.warn(e)}return r};
/* 2.41.1: kein Entsperren von selbst beim Zurückkommen */

/* ---------- Sperren: Zugang für den PIN einpacken und den Ort merken ---------- */
var lockAppV231=lockApp;
lockApp=async function(grund){if(!Auth.unlocked||SCHN.sperrt)return;SCHN.sperrt=true;
  try{var auto=grund==='Automatisch gesperrt',id=Auth.user&&Auth.user.id,p=SCHN.pin;SCHN.mem=null;SCHN.ort=null;SCHN.auto=auto;
    if(auto&&id){SCHN.ort={u:id,at:Date.now(),S:{view:S.view,tab:S.tab,id:S.id,eid:S.eid,section:S.section,asec:S.asec,sgAbr:S.sgAbr,cal:S.cal,stack:(S.stack||[]).slice()}};
      if(p&&p.u===id){var u=await DB.get('meta','user:'+id);SCHN.mem=Object.assign({u:id,name:Auth.user.name,n:p.n,salz:p.salz,fehl:0},await Sec.wrap(await pinKey(p.bits),TE.encode(schnInhalt(u))))}}
  }catch(e){console.warn(e);SCHN.mem=null}
  SCHN.pin=null;SCHN.hat={};
  try{return await lockAppV231.apply(this,arguments)}finally{SCHN.sperrt=false}};
var openSessionV231=openSession;
openSession=async function(raw,u,pw){var r=await openSessionV231.apply(this,arguments);
  try{if(Auth.unlocked&&Auth.user){SCHN.mem=null;SCHN.ort=null;var f=await DB.get('meta','finger');SCHN.hat.finger=!!(f&&f.u===Auth.user.id);
      if(f&&f.u===Auth.user.id&&(f.at||0)!==(u.pwAt||0)){await fingerWeg()}
      if(pw)await pinLaden(pw,u);await schnStand();if(S.view==='home'&&(S.tab==='einst'||S.tab==='dash'))refreshView()}}catch(e){console.warn(e)}return r};
/* Nach der automatischen Sperre dort weiter, wo man war (derselbe Benutzer, höchstens zwölf Stunden) */
var histInitV231=histInit;
histInit=function(){var r=histInitV231.apply(this,arguments);
  try{var o=SCHN.ort;SCHN.ort=null;if(o&&Auth.user&&o.u===Auth.user.id&&Date.now()-o.at<43200000&&!(o.S.id&&!rec(o.S.id))&&!(o.S.eid&&!rec(o.S.eid)))Object.assign(S,o.S)}catch(e){}return r};

/* ---------- Einstellungen › Darstellung und Sperre ---------- */
function schnEinstHTML(){var st=SCHN.stand;
  if(st&&st.geht)return '<div class="grp"><span class="lab">Schnell entsperren</span><label class="chkrow"><input type="checkbox" data-act="finger-schalter"'+(SCHN.hat.finger?' checked':'')+'><span>'+fingerWort()+'</span></label>'+
    '<span class="fhint">Das Passwort bleibt gültig. Wer dein Handy entsperren kann, kommt dann auch in die App.</span>'+
    (SCHN.hat.pin?'<div class="actions"><button type="button" class="btn ghost" data-act="pin-weg">PIN entfernen</button></div>':'')+'</div>';
  return '<div class="grp"><span class="lab">Schnell entsperren</span><div class="actions" style="margin:0"><button type="button" class="btn" data-act="pin-neu">'+I.key+(SCHN.hat.pin?'PIN ändern':'PIN festlegen')+'</button>'+
    (SCHN.hat.pin?'<button type="button" class="btn ghost" data-act="pin-weg">PIN entfernen</button>':'')+'</div><span class="fhint">Nach der automatischen Sperre genügt dann dieser PIN. Nach einem Neustart der App braucht es wieder das Passwort.</span></div>'}
var einstHTMLV231=einstHTML;
einstHTML=function(){var h=einstHTMLV231.apply(this,arguments);try{h=h.replace(/<span class="lab">Automatisch sperren nach<\/span>[\s\S]*?<\/div><\/div>/,function(m){return m+schnEinstHTML()})}catch(e){}return h};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="pin-"],[data-act^="finger-"]');if(!b||b.disabled)return;var act=b.dataset.act;ev.stopPropagation();
  if(act==='finger-schalter'){if(!Auth.unlocked)return;if(b.checked){b.checked=false;fingerEin()}else fingerWeg().then(function(){toast('Ausgeschaltet.');schnNeu()});return}
  ev.preventDefault();
  if(act==='finger-auf')fingerAuf();
  else if(act==='finger-ein'){if(Auth.unlocked)fingerEin()}
  else if(act==='pin-auf')pinAuf();
  else if(act==='pin-pw'){SCHN.mem=null;renderLock()}
  else if(!Auth.unlocked)return;
  else if(act==='pin-neu')pinDialog();
  else if(act==='pin-ok')pinSpeichern();
  else if(act==='pin-weg')pinWeg().then(function(){try{audit('PIN entfernt')}catch(e){}toast('Ausgeschaltet.');schnNeu()})},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&ev.target&&/^pin(Pw|1|2)$/.test(ev.target.id||'')){ev.preventDefault();pinSpeichern()}});

