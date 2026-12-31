/* ⟪Baustein tresor243⟫ */
/* ===== 2.43: Bilanz und Inhaberprotokoll öffnen mit dem Admin-Konto =====
   Bisher brauchte die Bilanz ein eigenes Schlüsselwort und das Inhaberprotokoll den 16-stelligen Wiederherstellungsschlüssel. Beides hatte niemand
   zur Hand. Jeder Admin hat aber schon ein eigenes Schlüsselpaar (ASig): Der öffentliche Teil steht auf jedem Gerät, der private liegt mit dem
   Admin-Passwort verschlossen im Konto. Er kommt bei jeder Anmeldung als Admin zum Vorschein und zieht bei einem neuen Passwort und beim
   Zurücksetzen mit dem Wiederherstellungscode von selbst mit.
   - Der Hauptschlüssel der Bilanz ist jetzt zusätzlich an diesen Schlüssel verpackt (bilkey.adm). Als Admin angemeldet heisst: Bilanz offen.
     Mitarbeitende haben den privaten Teil nie auf ihrem Gerät und können Buchungen und Löhne weiterhin nicht lesen.
   - Neue Einträge im Inhaberprotokoll gehen an denselben Schlüssel. Zum Herunterladen genügt das Passwort.
   Was früher mit Schlüsselwort oder Wiederherstellungsschlüssel verschlossen wurde, braucht diesen genau noch einmal. */
var ADK={p:null,fp:'',k:null};
async function admFp(j){return 'a'+b64ue(new Uint8Array(await crypto.subtle.digest('SHA-256',TE.encode(j.x+'.'+j.y)))).slice(0,12)}
async function admPub(j){j=j||ASig.pubJ;if(!j)return null;if(ADK.k&&ADK.p===j.x+j.y)return ADK;var k=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:j.x,y:j.y,ext:true},{name:'ECDH',namedCurve:'P-256'},false,[]);ADK={p:j.x+j.y,fp:await admFp(j),k:k};return ADK}
/* verschliessen: nur der Admin kann es wieder öffnen */
async function admZu(bytes,j){var P=await admPub(j);if(!P)return null;var eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']),iv=crypto.getRandomValues(new Uint8Array(12)),
  k=await crypto.subtle.deriveKey({name:'ECDH',public:P.k},eph.privateKey,{name:'AES-GCM',length:256},false,['encrypt']),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,bytes);
  return {e:b64e(await crypto.subtle.exportKey('raw',eph.publicKey)),iv:b64e(iv),ct:b64e(ct),fp:P.fp}}
async function admAuf(o,priv){priv=priv||ASig.privJwk;if(!o||!priv)throw new Error('Admin-Schlüssel fehlt');
  var d=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:priv.x,y:priv.y,d:priv.d,ext:true},{name:'ECDH',namedCurve:'P-256'},false,['deriveKey']),e=await crypto.subtle.importKey('raw',b64d(o.e),{name:'ECDH',namedCurve:'P-256'},false,[]),
    k=await crypto.subtle.deriveKey({name:'ECDH',public:e},d,{name:'AES-GCM',length:256},false,['decrypt']);return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(o.iv)},k,b64d(o.ct)))}
/* privater Teil aus dem Passwort: für «Jetzt sperren» und das Inhaberprotokoll */
async function admPriv(pw){var u=await DB.get('meta','user:'+Auth.user.id);if(!u||!u.apk)return null;try{return JSON.parse(TD.decode(await Sec.unwrap(await Sec.kek(pw,u.salt,u.iter),u.apk)))}catch(e){return null}}

/* ---------- Bilanz ---------- */
var BIL_ZU=false,BIL_AUTO=null;
function bilAdmin(){return !!(Auth.unlocked&&Auth.user&&isAdmin()&&ASig.privJwk)}
async function bilMitRaw(raw){var L=await bilLayers(raw);BILK.raw=raw;BILK.k1=L.k1;BILK.k2=L.k2;BILK.kid=L.kid;await bilCacheSync()}
/* den Admin-Schlüssel nachtragen, sobald die Bilanz offen ist */
async function bilAdmNach(){var kr=bilKeyRec();if(!kr||!BILK.raw||!isAdmin())return;var P=await admPub();if(!P||(kr.adm&&kr.adm.fp===P.fp))return;kr.adm=await admZu(BILK.raw);touch(kr,{now:true})}
function bilWaise(){var o=false;Store.cases.forEach(function(x){if(BIL_KINDS[x.kind]&&x.kind!=='bilkey'&&!x.deleted&&x.sealed)o=true});return o}
/* öffnen; gibt es noch nichts, entsteht der Schlüssel jetzt. Antwort: offen, wort (altes Schlüsselwort nötig), zu, fehlt */
function bilOeffnen(priv,neu){if(BILK.k1)return Promise.resolve('offen');if(BIL_AUTO)return BIL_AUTO;
  BIL_AUTO=(async function(){priv=priv||ASig.privJwk;if(!Auth.unlocked||!isAdmin()||!priv)return 'zu';var kr=bilKeyRec();
    if(kr){if(!kr.adm)return 'wort';try{await bilMitRaw(await admAuf(kr.adm,priv))}catch(e){console.warn('Bilanz',e);return 'wort'}
      if(kr.kid&&BILK.kid!==kr.kid){var rr=await bilRohFuer(kr.kid);if(rr)await bilMitRaw(rr)}
      try{await bkAlle('')}catch(e){}return 'offen'}
    if(bilWaise())return 'fehlt';if(!neu||geraetWartetAufAbgleich())return 'zu';
    var raw=rnd(64),now=Date.now(),salt=b64e(rnd(16)),L=await bilLayers(raw);   /* «wrap» gehört zum alten Schlüsselwort: Hier steht ein Zufallswort, das niemand kennt */
    kr={id:'bilkey',kind:'bilkey',createdAt:now,updatedAt:now,dataChangedAt:now,v:1,salt:salt,iter:BIL_ITER,kdf:'PBKDF2-SHA-512',wrap:await Sec.wrap(await bilKek(b64e(rnd(32)),salt,BIL_ITER),raw),kid:L.kid,adm:await admZu(raw)};
    if(!kr.adm)return 'zu';if(Auth.user){kr.createdBy=Auth.user.id;kr.createdByName=Auth.user.name;kr.createdByKz=meKz()}
    Store.cases.set(kr.id,kr);Local.put(kr);Peer.push(kr.id);await bilMitRaw(raw);audit('Bilanz: eingerichtet');return 'offen'})();
  return BIL_AUTO.finally(function(){BIL_AUTO=null})}
/* Nach der Anmeldung als Admin von selbst; wer von Hand sperrt, öffnet mit dem Passwort */
var openSessionV243=openSession;
openSession=async function(){BIL_ZU=false;var r=await openSessionV243.apply(this,arguments);if(bilAdmin())setTimeout(function(){bilOeffnen().then(function(x){if(x==='offen')try{if(S.view==='home'&&S.tab==='admin'&&!document.getElementById('scrim'))refreshView()}catch(e){}},function(e){console.warn(e)})},900);return r};
['bilSetup','bilUnlock','bilNeuesWort','bilVergessen'].forEach(function(n){var f=window[n];window[n]=async function(){var r=await f.apply(this,arguments);if(r&&r.ok){BIL_ZU=false;try{await bilAdmNach()}catch(e){console.warn(e)}}return r}});
/* Haben zwei Geräte ohne Verbindung je einen Schlüssel angelegt, gilt nach dem Abgleich auf beiden derselbe. Die Einträge des anderen verschlüsselt
   die App von selbst neu, sobald beide Schlüssel da sind: Der Admin-Schlüssel öffnet beide. */
async function bilRohFuer(kid){var kr=bilKeyRec(),A=kr?[kr].concat(Array.isArray(kr.alt)?kr.alt:[]):[];for(var i=0;i<A.length;i++)if(A[i]&&A[i].adm)try{var raw=await admAuf(A[i].adm);if((await bilLayers(raw)).kid===kid)return raw}catch(e){}return null}
var BIL_VT=null;
function bilVereinen(){clearTimeout(BIL_VT);BIL_VT=setTimeout(async function(){try{if(!bilAdmin()||BIL_ZU||!BILK.raw)return;if(typeof SRV!=='undefined'&&SRV.busy)return bilVereinen();var kr=bilKeyRec(),alt=BILK.raw,n=0;if(!kr)return;
    if(kr.kid&&kr.kid!==BILK.kid){var raw=await bilRohFuer(kr.kid);if(!raw)return;await bilMitRaw(raw);n+=await bkZusammen(alt)}
    n+=await bkAlle('');if(n&&S.view==='home'&&!document.getElementById('scrim'))refreshView()}catch(e){console.warn('Bilanz',e)}},700)}
var mergeIncomingV243b=mergeIncoming;mergeIncoming=async function(d){var r=await mergeIncomingV243b.apply(this,arguments);if(d&&(d.kind==='bilkey'||BIL_KINDS[d.kind]))bilVereinen();return r};
var bkRoh2V243=bkRoh2;bkRoh2=async function(x,word){if(x&&x.adm&&ASig.privJwk)try{return await admAuf(x.adm)}catch(e){}return word?bkRoh2V243.apply(this,arguments):null};
var bilLockHTMLV243=bilLockHTML;
bilLockHTML=function(){if(BILK.k1)return bilLockHTMLV243.apply(this,arguments);var kr=bilKeyRec(),k='<div class="card" id="bilCard"><h2>Bilanz und Erfolgsrechnung</h2>';
  if((!kr&&!bilWaise())||(kr&&kr.adm)){
    if(!BIL_ZU&&bilAdmin()){bilOeffnen(null,true).then(function(x){if(x!=='offen')BIL_ZU=true;if(buSeite())stay()},function(e){console.warn(e);BIL_ZU=true;if(buSeite())stay()});return k+'<p class="hint">Wird geöffnet …</p></div>'}
    return k+'<p class="hint" style="margin:0 0 10px">Gesperrt. Das Admin-Passwort öffnet sie wieder.</p><label class="fld"><span class="lab">Admin-Passwort</span><input id="bilP" type="password" autocomplete="current-password" spellcheck="false"></label><p class="err" id="bilLErr" role="alert"></p><div class="actions"><button type="button" class="btn primary" data-act="bil-pw-go">Öffnen</button></div></div>'}
  if(!kr)return k+'<div class="note warn">Der Schlüssel zu den Buchungen ist noch nicht auf diesem Gerät. Bitte abgleichen.</div></div>';
  return bilLockHTMLV243.apply(this,arguments).replace('Die Buchhaltung ist verschlüsselt und gesperrt. Bitte das Bilanz-Schlüsselwort eingeben.','Noch ein letztes Mal das Bilanz-Schlüsselwort eingeben. Danach öffnet die Bilanz mit deinem Admin-Konto.')};
bilKeyBarHTML=function(){var kr=bilKeyRec();return '<div class="bilkey"><span class="pill ok">Nur für den Admin lesbar</span>'+(kr&&!kr.adm?'<button type="button" class="linkbtn" data-act="bil-wort">Schlüsselwort ändern</button>':'')+'<button type="button" class="linkbtn" data-act="bil-lock">Jetzt sperren</button></div>'+(BILC.bad?bkHinweis(BILC.bad):'')};
var bilKeyClickV243=bilKeyClick;bilKeyClick=function(act){if(act==='bil-lock')BIL_ZU=true;return bilKeyClickV243.apply(this,arguments)};
/* Passwort nach «Sperren» (oder wenn der Fingerabdruck den Admin-Schlüssel nicht mitbringt) */
async function bilPwGo(b){var i=$('#bilP'),e=$('#bilLErr'),pw=i?i.value:'';if(!pw)return;var w=Throttle.wait('_bilkey');if(w>0){e.textContent=uiSatzText('Zu viele Fehlversuche. Bitte noch @ Sekunden warten.',w);return}b.disabled=true;
  try{var p=await admPriv(pw);if(!p){Throttle.fail('_bilkey');e.textContent='Das Passwort stimmt nicht.';return}Throttle.ok('_bilkey');var x=await bilOeffnen(p,true);if(x!=='offen'){e.textContent='Die Bilanz liess sich nicht öffnen. Bitte abgleichen und nochmals versuchen.';return}BIL_ZU=false;try{await bilAdmNach()}catch(z){}closeDialog();stay();if(BIL_DANN){var f=BIL_DANN;BIL_DANN=null;f()}}
  finally{if(b.isConnected)b.disabled=false}}
/* Von einer anderen Seite aus öffnen (Lohn, Gewinn): offen → weiter, sonst Passwort-Fenster oder einmal das alte Schlüsselwort */
var BIL_DANN=null;
function bilFuer(dann){if(BILK.k1){dann();return}var kr=bilKeyRec();
  if(kr&&!kr.adm){perSchluessel(dann);return}
  if(!BIL_ZU&&bilAdmin()){bilOeffnen(null,true).then(function(x){if(x==='offen')dann();else{BIL_ZU=true;bilFuer(dann)}},function(e){console.warn(e);toast('Das hat nicht geklappt. Bitte nochmals versuchen.')});return}
  BIL_DANN=dann;openDialog('<h2>Löhne und Bilanz öffnen</h2><label class="fld"><span class="lab">Admin-Passwort</span><input id="bilP" type="password" autocomplete="current-password" spellcheck="false"></label><p class="err" id="bilLErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="bil-pw-go">Öffnen</button></div>',{center:true});setTimeout(function(){var i=$('#bilP');if(i)i.focus()},50)}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="bil-pw-go"]');if(b&&!b.disabled&&Auth.unlocked&&isAdmin()){ev.preventDefault();ev.stopPropagation();bilPwGo(b)}},true);
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target&&e.target.id==='bilP'){e.preventDefault();var b=document.querySelector('[data-act="bil-pw-go"]');if(b)b.click()}});

/* ---------- Inhaberprotokoll ---------- */
/* An wen gehen neue Einträge? An den Admin-Schlüssel; ältere Geräte ohne ihn weiterhin an den Schlüssel des Inhabers */
function inhAn(){try{return !!(inhKeyRec()||(Store.cases.get('inhlogan')&&!Store.cases.get('inhlogan').deleted))}catch(e){return false}}
function inhAdmPub(){if(ASig.pubJ)return ASig.pubJ;try{var x=JSON.parse(localStorage.getItem('servicemappe.inhadm')||'null');return x&&x.x&&x.y?x:null}catch(e){return null}}
var inhEncV243=inhEnc;
inhEnc=async function(obj){var j=inhAdmPub(),an=inhAn();try{if(Auth.unlocked){if(an&&ASig.pubJ)localStorage.setItem('servicemappe.inhadm',JSON.stringify({x:ASig.pubJ.x,y:ASig.pubJ.y}));else if(!an)localStorage.removeItem('servicemappe.inhadm')}}catch(e){}
  if(Auth.unlocked&&!an)return null;if(!j)return inhEncV243.apply(this,arguments);return admZu(new TextEncoder().encode(JSON.stringify(obj)),j)};
async function inhLesenAdm(priv,code){var r=inhKeyRec(),out=[],alt=0,fremd=0,R=recs('inhlog'),pk=null,fp=await admFp(priv);
  var ALT=r?[r].concat(Array.isArray(r.alt)?r.alt:[]):[],pfp='';
  if(code){for(var q of ALT)try{var roh=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(q.iv)},await inhKek(code,b64d(q.salt)),b64d(q.ct));pk=await crypto.subtle.importKey('pkcs8',roh,{name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);pfp=q.fp;break}catch(e){}if(!pk)throw new Error('code')}
  for(var i=0;i<R.length;i++){var L=R[i].eintraege||[],neu=false;for(var j=0;j<L.length;j++){var c=L[j],o=null;
      if(c.fp===fp){try{o=JSON.parse(TD.decode(await admAuf(c,priv)))}catch(e){}}
      else if(!c.fp||ALT.some(function(q){return q.fp===c.fp})){if(!pk||(c.fp&&c.fp!==pfp)){alt++;continue}
        try{var ep=await crypto.subtle.importKey('raw',b64d(c.e),{name:'ECDH',namedCurve:'P-256'},false,[]),dk=await crypto.subtle.deriveKey({name:'ECDH',public:ep},pk,{name:'AES-GCM',length:256},false,['decrypt']);
          o=JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(c.iv)},dk,b64d(c.ct))));var z=await admZu(TE.encode(JSON.stringify(o)));if(z){L[j]=z;neu=true}}catch(e){}}   /* ab jetzt genügt auch dafür das Passwort */
      if(o)out.push(o);else fremd++}
    if(neu)touch(R[i],{now:true})}
  out.sort(function(x,y){return (x.at||0)-(y.at||0)});return {L:out,fremd:fremd+alt,alt:alt}}
function inhAltZahl(){var r=inhKeyRec(),n=0,F={};if(r){[r].concat(Array.isArray(r.alt)?r.alt:[]).forEach(function(q){F[q.fp]=1});recs('inhlog').forEach(function(x){(x.eintraege||[]).forEach(function(c){if(!c.fp||F[c.fp])n++})})}return n}
inhDialog=function(){var an=inhAn(),alt=an?inhAltZahl():0;
  openDialog('<h2>Inhaberprotokoll</h2><p class="hint" style="margin:0 0 10px">'+(an?'Anmeldungen und Änderungen im Admin-Konto, als Datei.':'Zeichnet ab jetzt Anmeldungen und Änderungen im Admin-Konto auf.')+'</p>'+
    '<div class="fld"><label class="lab" for="inhPw">Admin-Passwort</label><input id="inhPw" type="password" autocomplete="current-password" spellcheck="false"></div>'+
    (alt?'<details class="ddgrp" style="margin-top:12px"><summary><span class="lab"><span>Ältere Einträge</span>: <span class="notr">'+alt+'</span></span>'+I.chev+'</summary><div class="ddbody" style="padding:12px 14px"><p class="hint" style="margin:0 0 10px">Von vor Version 2.43. Einmal den Wiederherstellungsschlüssel eingeben, danach genügt auch dafür das Passwort.</p><div class="fld"><label class="lab" for="inhCode">Wiederherstellungsschlüssel (16 Ziffern, freiwillig)</label><input id="inhCode" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></div></div></details>':'')+
    '<p class="err" id="inhErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="inh-ok">'+(an?'Herunterladen':'Einschalten')+'</button></div>',{center:true});setTimeout(function(){var i=$('#inhPw');if(i)i.focus()},50)};
async function inhGo(b){var pw=($('#inhPw')||{}).value||'',code=String(($('#inhCode')||{}).value||'').replace(/[^0-9]/g,''),err=$('#inhErr');if(!pw){err.textContent='Bitte das Passwort eintragen.';return}b.disabled=true;
  try{var p=await admPriv(pw);if(!p){err.textContent='Das Passwort stimmt nicht.';return}
    if(!inhAn()){var r={id:'inhlogan',kind:'inhlog',createdAt:Date.now(),eintraege:[]};Store.cases.set(r.id,r);touch(r,{now:true});await inhLog('Inhaberprotokoll','Eingerichtet');closeDialog();toast('Inhaberprotokoll läuft ab jetzt.');render();return}
    var res;try{res=await inhLesenAdm(p,code)}catch(e){err.textContent='Der Wiederherstellungsschlüssel stimmt nicht.';return}
    await inhLog('Inhaberprotokoll','Heruntergeladen');var n='INH_Protokoll_'+todayISO()+'.csv';closeDialog();if(await saveFile(n,inhCsv(res),'text/csv'))toast(n+' gespeichert')}
  catch(e){console.warn(e);if(err)err.textContent='Das hat nicht geklappt. Bitte nochmals versuchen.'}
  finally{if(b.isConnected)b.disabled=false}}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="inh-ok"]');if(b&&!b.disabled&&Auth.unlocked&&isAdmin()){ev.preventDefault();inhGo(b)}});
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target&&e.target.id==='inhPw'){e.preventDefault();var b=document.querySelector('[data-act="inh-ok"]');if(b)b.click()}});

