/* ---------- Bilanz-Tresor: zusätzliche Verschlüsselung der Buchhaltung ----------
   Die Bilanzdaten (Konten, Buchungen, Geschäftsjahre) werden auf allen Geräten gespeichert und abgeglichen, damit nach dem Verlust
   eines Geräts nichts fehlt. Zusätzlich sind sie doppelt verschlüsselt: zwei unabhängige AES-256-GCM-Schlüssel (zusammen 512 Bit
   Schlüsselmaterial), abgeleitet mit HKDF-SHA-512 aus einem zufälligen 512-Bit-Hauptschlüssel (TK). Der Hauptschlüssel ist mit dem
   Bilanz-Schlüsselwort (PBKDF2-HMAC-SHA-512, 600 000 Runden) geschützt und, wenn angegeben, zusätzlich mit dem Wiederherstellungs-
   schlüssel des Inhabers. Mitarbeiter und Lehrlinge haben nur die verschlüsselten Datensätze und können sie nicht lesen.
   Im Speicher gibt es für die Bilanz einen entschlüsselten Zwischenspeicher (BILC); er wird beim Sperren geleert. */
var BIL_ITER=600000,BIL_DATA={konto:1,buchung:1,gjahr:1};
var BILK={k1:null,k2:null,raw:null,kid:'',clear:function(){this.k1=this.k2=null;this.raw=null;this.kid='';BILC.map=new Map();BILC.rev={};BILC.fail={};BILC.pending={};BILC.bad=0}};
var BILC={map:new Map(),rev:{},fail:{},pending:{},flushing:null,bad:0,tries:0};
async function bilKek(secret,saltB64,iter){
  var base=await crypto.subtle.importKey('raw',TE.encode(secret),'PBKDF2',false,['deriveBits']);
  var bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:b64d(saltB64),iterations:iter,hash:'SHA-512'},base,256);
  return crypto.subtle.importKey('raw',bits,{name:'AES-GCM'},false,['encrypt','decrypt'])}
async function bilLayers(raw){
  var hk=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveKey']),z=new Uint8Array(0);
  function dk(info){return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-512',salt:z,info:TE.encode(info)},hk,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
  var kid=b64ue(new Uint8Array(await crypto.subtle.digest('SHA-512',raw))).slice(0,8);
  return {k1:await dk('servicemappe-bilanz/schicht-1'),k2:await dk('servicemappe-bilanz/schicht-2'),kid:kid}}
/* Ist ein Datensatz der Bilanz verschlüsselt (bzw. der Schlüsselsatz selbst)? Unverschlüsselte Bilanzdaten nimmt nur ein Admin-Gerät an und sie verlassen das Gerät nicht. */
function bilSealedOk(d){return d.kind==='bilkey'?!!(d&&d.wrap&&d.salt):!!(d&&d.sealed&&d.sealed.ct)}
/* Beim Sperren, Abmelden und Löschen: Schlüssel und entschlüsselte Daten aus dem Speicher entfernen */
function bilLockAll(){try{BILK.clear()}catch(e){}}
function bilKeyRec(){var r=Store.cases.get('bilkey');return r&&!r.deleted&&r.wrap?r:null}
function bilEntsperrt(){return !!BILK.k1}
/* Datensatz verschlüsseln: nur die Kopfdaten bleiben lesbar, der Inhalt liegt doppelt verschlüsselt in „sealed“ */
async function bilSealObj(r){
  var meta={id:r.id,kind:r.kind,createdAt:r.createdAt,updatedAt:r.updatedAt,dataChangedAt:r.dataChangedAt},pay={};
  if(r.createdBy)meta.createdBy=r.createdBy;if(r.createdByName)meta.createdByName=r.createdByName;if(r.createdByKz)meta.createdByKz=r.createdByKz;
  for(var k in r){if(!(k in meta))pay[k]=r[k]}
  var aad=TE.encode(r.kind+':'+r.id),i1=rnd(12),i2=rnd(12);
  var c1=await crypto.subtle.encrypt({name:'AES-GCM',iv:i1,additionalData:aad},BILK.k1,TE.encode(JSON.stringify(pay)));
  var c2=await crypto.subtle.encrypt({name:'AES-GCM',iv:i2,additionalData:aad},BILK.k2,c1);
  meta.sealed={v:1,k:BILK.kid,i1:b64e(i1),i2:b64e(i2),ct:b64e(c2)};return meta}
async function bilOpenObj(s){
  var aad=TE.encode(s.kind+':'+s.id),q=s.sealed;
  var c1=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(q.i2),additionalData:aad},BILK.k2,b64d(await datHolen(q.ct)));
  var pay=JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(q.i1),additionalData:aad},BILK.k1,c1)));
  var r={id:s.id,kind:s.kind,createdAt:s.createdAt,updatedAt:s.updatedAt,dataChangedAt:s.dataChangedAt};
  if(s.createdBy)r.createdBy=s.createdBy;if(s.createdByName)r.createdByName=s.createdByName;if(s.createdByKz)r.createdByKz=s.createdByKz;
  for(var k in pay)r[k]=pay[k];return r}
/* Zugriff der Bilanz auf ihre Datensätze (entschlüsselt, aus dem Zwischenspeicher) */
function bilRecs(kind){var a=[];if(!BILK.k1)return a;BILC.map.forEach(function(r){if(!r.deleted&&r.kind===kind)a.push(r)});return a}
function bilRec(id){if(!BILK.k1)return null;var r=BILC.map.get(id);return r&&!r.deleted?r:null}
function bilSave(r,fresh){
  if(!BILK.k1)throw new Error('Bilanz ist gesperrt');
  if(!fresh){var now=Date.now();r.updatedAt=Math.max(now,(r.updatedAt||0)+1);r.dataChangedAt=r.updatedAt}
  BILC.map.set(r.id,r);BILC.pending[r.id]=1;bilKick();return r}
function bilNew(kind,data){
  var now=Date.now(),r={id:newId(),kind:kind,createdAt:now,updatedAt:now,dataChangedAt:now};
  if(Auth.user){r.createdBy=Auth.user.id;r.createdByName=Auth.user.name;r.createdByKz=meKz()}
  for(var k in data)r[k]=data[k];
  return bilSave(r,true)}
function bilKick(){
  if(BILC.flushing)return BILC.flushing;
  BILC.flushing=Promise.resolve().then(bilFlushRun).then(function(){BILC.flushing=null;if(Object.keys(BILC.pending).length)return bilKick()},function(e){BILC.flushing=null;console.error(e)});
  return BILC.flushing}
async function bilFlushRun(){
  var ids=Object.keys(BILC.pending);BILC.pending={};
  for(var i=0;i<ids.length;i++){var r=BILC.map.get(ids[i]);if(!r||!BILK.k1)continue;
    var s=await bilSealObj(r);Store.cases.set(s.id,s);BILC.rev[s.id]=s.updatedAt;Local.put(s);Peer.push(s.id)}
  try{updateSyncBtns()}catch(e){}}
async function bilFlush(){while(BILC.flushing||Object.keys(BILC.pending).length)await bilKick()}
/* Entschlüsselter Zwischenspeicher mit dem Speicher abgleichen (nach Entsperren und nach dem Abgleich mit anderen Geräten) */
function bilStale(){
  var st=false;Store.cases.forEach(function(s){if(st||!BIL_DATA[s.kind])return;
    if(s.deleted){if(BILC.map.has(s.id))st=true;return}
    if(s.sealed){if(BILC.rev[s.id]!==s.updatedAt&&BILC.fail[s.id]!==s.updatedAt)st=true}else if(!BILC.map.has(s.id)||BILC.map.get(s.id)!==s)st=true});
  return st}
async function bilCacheSync(){
  if(!BILK.k1)return;
  var todo=[],seen={};
  Store.cases.forEach(function(s){if(!BIL_DATA[s.kind])return;seen[s.id]=1;
    if(s.deleted){BILC.map.delete(s.id);delete BILC.rev[s.id];return}
    if(s.sealed){if(BILC.rev[s.id]!==s.updatedAt&&BILC.fail[s.id]!==s.updatedAt)todo.push(s)}
    else{BILC.map.set(s.id,s);BILC.pending[s.id]=1}});   /* ältere Daten ohne Verschlüsselung (Version 1.25): übernehmen und jetzt verschlüsseln */
  for(var i=0;i<todo.length;i+=100){
    await Promise.all(todo.slice(i,i+100).map(async function(s){
      try{var r=await bilOpenObj(s);BILC.map.set(s.id,r);BILC.rev[s.id]=s.updatedAt;delete BILC.fail[s.id]}catch(e){BILC.fail[s.id]=s.updatedAt}}))}
  BILC.map.forEach(function(r,id){if(!seen[id]&&!BILC.pending[id])BILC.map.delete(id)});
  var bad=0;for(var k in BILC.fail)bad++;BILC.bad=bad;
  if(Object.keys(BILC.pending).length)await bilFlush()}
/* Einrichten, Entsperren, Schlüsselwort ändern */
function bilWortOk(w){return String(w||'').length>=12}
async function bilKeyStore(raw,word,rescueDigits,old){
  var now=Date.now(),salt=b64e(rnd(16)),kek=await bilKek(word,salt,BIL_ITER),L=await bilLayers(raw);
  var kr=old||{id:'bilkey',kind:'bilkey',createdAt:now,updatedAt:now,dataChangedAt:now};
  kr.v=1;kr.salt=salt;kr.iter=BIL_ITER;kr.kdf='PBKDF2-SHA-512';kr.wrap=await Sec.wrap(kek,raw);kr.kid=L.kid;
  if(rescueDigits){var rs=b64e(rnd(16)),rk=await bilKek(rescueDigits,rs,BIL_ITER);kr.rescue={salt:rs,iter:BIL_ITER,wrap:await Sec.wrap(rk,raw)}}
  if(!kr.createdBy&&Auth.user){kr.createdBy=Auth.user.id;kr.createdByName=Auth.user.name;kr.createdByKz=meKz()}
  Store.cases.set(kr.id,kr);if(old)touch(kr,{now:true});else{Local.put(kr);Peer.push(kr.id)}
  return L}
async function bilSetup(word,word2,rescueCode){
  if(bilKeyRec())return {ok:false,msg:'Die Bilanz ist schon eingerichtet.'};
  var orph=false;Store.cases.forEach(function(x){if(BIL_DATA[x.kind]&&!x.deleted&&x.sealed)orph=true});
  if(orph)return {ok:false,msg:'Es gibt schon verschlüsselte Bilanzdaten, aber der Schlüssel dazu fehlt auf diesem Gerät. Bitte zuerst mit dem Gerät abgleichen, auf dem die Bilanz eingerichtet wurde.'};
  if(!bilWortOk(word))return {ok:false,msg:'Das Schlüsselwort braucht mindestens 12 Zeichen. Ein ganzer Satz geht gut.'};
  if(word!==word2)return {ok:false,msg:'Die beiden Eingaben sind nicht gleich.'};
  var rd='';
  if(String(rescueCode||'').trim()){rd=String(rescueCode).replace(/[^0-9]/g,'');if(!(await rescueOk(rd)))return {ok:false,msg:'Der Wiederherstellungsschlüssel stimmt nicht.'}}
  var raw=rnd(64),L=await bilKeyStore(raw,word,rd,null);
  BILK.raw=raw;BILK.k1=L.k1;BILK.k2=L.k2;BILK.kid=L.kid;
  await bilCacheSync();audit('Bilanz: Zusatzverschlüsselung eingerichtet'+(rd?' (mit Wiederherstellungsschlüssel)':''));
  return {ok:true}}
async function bilUnlock(word){
  var kr=bilKeyRec();if(!kr)return {ok:false,msg:'Die Bilanz ist noch nicht eingerichtet.'};
  var w=Throttle.wait('_bilkey');if(w>0)return {ok:false,msg:'Zu viele Fehlversuche. Bitte noch '+w+' Sekunden warten.'};
  var raw;try{raw=await Sec.unwrap(await bilKek(String(word||''),kr.salt,kr.iter||BIL_ITER),kr.wrap)}catch(e){Throttle.fail('_bilkey');audit('Bilanz: falsches Schlüsselwort');return {ok:false,msg:'Das Schlüsselwort stimmt nicht.'}}
  Throttle.ok('_bilkey');
  var L=await bilLayers(raw);BILK.raw=raw;BILK.k1=L.k1;BILK.k2=L.k2;BILK.kid=L.kid;
  await bilCacheSync();audit('Bilanz: entsperrt');return {ok:true}}
async function bilNeuesWort(word,word2){
  if(!BILK.raw)return {ok:false,msg:'Bilanz ist gesperrt.'};
  if(!bilWortOk(word))return {ok:false,msg:'Das Schlüsselwort braucht mindestens 12 Zeichen.'};
  if(word!==word2)return {ok:false,msg:'Die beiden Eingaben sind nicht gleich.'};
  var kr=bilKeyRec();if(!kr)return {ok:false,msg:'Kein Schlüssel vorhanden.'};
  var rs=kr.rescue;await bilKeyStore(BILK.raw,word,'',kr);if(rs){kr.rescue=rs;touch(kr,{now:true})}
  audit('Bilanz: Schlüsselwort geändert');return {ok:true}}
async function bilVergessen(code,word,word2){
  var kr=bilKeyRec();if(!kr||!kr.rescue)return {ok:false,msg:'Für die Bilanz wurde kein Wiederherstellungsschlüssel hinterlegt. Ohne Schlüsselwort lassen sich die Daten nicht mehr öffnen.'};
  var rd=String(code||'').replace(/[^0-9]/g,'');if(rd.length<16)return {ok:false,msg:'Der Wiederherstellungsschlüssel stimmt nicht.'};
  var raw;try{raw=await Sec.unwrap(await bilKek(rd,kr.rescue.salt,kr.rescue.iter||BIL_ITER),kr.rescue.wrap)}catch(e){return {ok:false,msg:'Der Wiederherstellungsschlüssel passt nicht zu dieser Bilanz.'}}
  if(!bilWortOk(word))return {ok:false,msg:'Das neue Schlüsselwort braucht mindestens 12 Zeichen.'};
  if(word!==word2)return {ok:false,msg:'Die beiden Eingaben sind nicht gleich.'};
  var rs=kr.rescue,L=await bilKeyStore(raw,word,'',kr);kr.rescue=rs;touch(kr,{now:true});
  BILK.raw=raw;BILK.k1=L.k1;BILK.k2=L.k2;BILK.kid=L.kid;await bilCacheSync();
  audit('Bilanz: Schlüsselwort mit Wiederherstellungsschlüssel ersetzt');return {ok:true}}
/* Darstellung: Einrichten / Entsperren und Leiste bei entsperrter Bilanz */
function bilLockHTML(){
  if(BILK.k1){
    if(bilStale()&&BILC.tries<3){BILC.tries++;bilCacheSync().then(function(){if(S.tab==='admin'&&S.admSub==='bilanz')stay()});
      return '<div class="card" id="bilCard"><h2>Bilanz und Erfolgsrechnung</h2><p class="hint">Daten werden entschlüsselt …</p></div>'}
    if(!bilStale())BILC.tries=0;
    return ''}
  var kr=bilKeyRec(),h='<div class="card" id="bilCard"><h2>Bilanz und Erfolgsrechnung</h2>';
  if(!kr){
    return h+'<p class="hint" style="margin:0 0 10px">Die Buchhaltung wird auf allen Geräten gespeichert, damit nach einem Geräteverlust nichts fehlt. Sie ist aber <b>zusätzlich doppelt verschlüsselt</b> (zwei unabhängige AES-256-Schlüssel, zusammen 512 Bit, abgeleitet mit SHA-512). Lesen kann sie nur, wer das Bilanz-Schlüsselwort kennt: Admins, nie Mitarbeiter oder Lehrlinge.</p>'+
      '<p class="hint" style="margin:0 0 10px"><b>Nur auf einem Gerät einrichten</b> und danach abgleichen. Das Schlüsselwort gut aufbewahren (z. B. im Tresor): Ohne Schlüsselwort und ohne Wiederherstellungsschlüssel lassen sich die Bilanzdaten nicht mehr öffnen.</p>'+
      '<div class="grid"><label class="fld"><span class="lab">Bilanz-Schlüsselwort (mindestens 12 Zeichen, ein Satz geht gut)</span><input id="bilW1" type="password" autocomplete="new-password" spellcheck="false"></label>'+
      '<label class="fld"><span class="lab">Schlüsselwort wiederholen</span><input id="bilW2" type="password" autocomplete="new-password" spellcheck="false"></label>'+
      '<label class="fld wide"><span class="lab">Wiederherstellungsschlüssel des Inhabers (16 Ziffern, empfohlen)</span><input id="bilRc" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"><span class="fhint">Damit lässt sich das Schlüsselwort ersetzen, falls es vergessen geht. Wird nicht gespeichert.</span></label></div>'+
      '<p class="err" id="bilLErr" role="alert"></p><div class="actions"><button type="button" class="btn primary" data-act="bil-setup-go">Bilanz einrichten</button></div></div>'}
  return h+'<p class="hint" style="margin:0 0 10px">Die Buchhaltung ist verschlüsselt und gesperrt. Bitte das Bilanz-Schlüsselwort eingeben.</p>'+
    '<label class="fld"><span class="lab">Bilanz-Schlüsselwort</span><input id="bilW1" type="password" autocomplete="off" spellcheck="false"></label>'+
    '<p class="err" id="bilLErr" role="alert"></p><div class="actions"><button type="button" class="btn primary" data-act="bil-unlock-go">Entsperren</button><button type="button" class="linkbtn" data-act="bil-forgot">Schlüsselwort vergessen?</button></div></div>'}
function bilKeyBarHTML(){
  return '<div class="bilkey"><span class="pill ok">Bilanz entsperrt · doppelt verschlüsselt</span><button type="button" class="linkbtn" data-act="bil-wort">Schlüsselwort ändern</button><button type="button" class="linkbtn" data-act="bil-lock">Jetzt sperren</button></div>'+
    (BILC.bad?'<p class="err" style="margin:0 0 8px">'+BILC.bad+' Datensatz/Datensätze sind mit einem anderen Schlüssel verschlüsselt und nicht lesbar (die Bilanz wurde auf einem anderen Gerät separat eingerichtet). Bitte beim Support melden.</p>':'')}
function bilWortDialog(){
  openDialog('<h2>Schlüsselwort ändern</h2><p class="hint" style="margin:0 0 10px">Gilt nach dem Abgleich auf allen Geräten.'+qh('Das neue Schlüsselwort gilt sofort auf allen Geräten (nach dem Abgleich). Die Daten selbst bleiben unverändert verschlüsselt.')+'</p>'+
    '<label class="fld"><span class="lab">Neues Schlüsselwort (mindestens 12 Zeichen)</span><input id="bilW1" type="password" autocomplete="new-password" spellcheck="false"></label>'+
    '<label class="fld"><span class="lab">Wiederholen</span><input id="bilW2" type="password" autocomplete="new-password" spellcheck="false"></label>'+
    '<p class="err" id="bilLErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="bil-wort-go">Ändern</button></div>',{center:true})}
function bilVergessenDialog(){
  openDialog('<h2>Schlüsselwort vergessen</h2><p class="hint" style="margin:0 0 10px">Neues Schlüsselwort mit dem Wiederherstellungsschlüssel.'+qh('Mit dem Wiederherstellungsschlüssel des Inhabers (16 Ziffern) lässt sich ein neues Schlüsselwort festlegen. Die Daten bleiben erhalten.')+'</p>'+
    '<label class="fld"><span class="lab">Wiederherstellungsschlüssel</span><input id="bilRc" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"></label>'+
    '<label class="fld"><span class="lab">Neues Schlüsselwort (mindestens 12 Zeichen)</span><input id="bilW1" type="password" autocomplete="new-password" spellcheck="false"></label>'+
    '<label class="fld"><span class="lab">Wiederholen</span><input id="bilW2" type="password" autocomplete="new-password" spellcheck="false"></label>'+
    '<p class="err" id="bilLErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="bil-forgot-go">Ersetzen</button></div>',{center:true})}
async function bilKeyClick(act){
  var v=function(id){var e=$('#'+id);return e?e.value:''},er=function(m){var e=$('#bilLErr');if(e)e.textContent=m||'';var bt=$('[data-act="'+act+'"]');if(bt&&bt.dataset.t){bt.disabled=false;bt.textContent=bt.dataset.t}};
  var bt0=$('[data-act="'+act+'"]');if(bt0&&/-go$/.test(act)){bt0.dataset.t=bt0.textContent;bt0.disabled=true;bt0.textContent='Bitte warten …'}
  if(act==='bil-setup-go'){var r=await bilSetup(v('bilW1'),v('bilW2'),v('bilRc'));if(!r.ok){er(r.msg);return}toast('Bilanz eingerichtet und entsperrt');stay();return}
  if(act==='bil-unlock-go'){var u=await bilUnlock(v('bilW1'));if(!u.ok){er(u.msg);return}stay();return}
  if(act==='bil-forgot'){bilVergessenDialog();return}
  if(act==='bil-forgot-go'){var f=await bilVergessen(v('bilRc'),v('bilW1'),v('bilW2'));if(!f.ok){er(f.msg);return}closeDialog();toast('Neues Schlüsselwort gilt. Bilanz entsperrt.');stay();return}
  if(act==='bil-wort'){bilWortDialog();return}
  if(act==='bil-wort-go'){var w=await bilNeuesWort(v('bilW1'),v('bilW2'));if(!w.ok){er(w.msg);return}closeDialog();toast('Schlüsselwort geändert');stay();return}
  if(act==='bil-lock'){await bilFlush();BILK.clear();toast('Bilanz gesperrt');stay();return}
}
/* Nach dem Abgleich oder Import: entschlüsselten Zwischenspeicher aktualisieren (nur wenn die Bilanz entsperrt ist) */
function bilSyncAfterMerge(){return BILK.k1?bilCacheSync():Promise.resolve()}
var _bilSoonT=null;
function bilCacheSoon(){clearTimeout(_bilSoonT);_bilSoonT=setTimeout(function(){if(BILK.k1)bilCacheSync().then(function(){try{refreshView()}catch(e){}},function(e){console.error(e)})},150)}
/* Aktion bei gesperrter Bilanz (z. B. wenn sie zwischendurch gesperrt wurde): freundliche Meldung statt Fehler */
function bilGesperrt(){if(BILK.k1)return false;try{closeDialog()}catch(e){}try{toast('Die Bilanz ist gesperrt. Bitte zuerst das Schlüsselwort eingeben.')}catch(e){}try{stay()}catch(e){}return true}
/* Eingabetaste in den Feldern der Schlüsselabfrage = Bestätigen */
document.addEventListener('keydown',function(e){if(e.key!=='Enter')return;var t=e.target;if(!t||!/^bil(W1|W2|Rc)$/.test(t.id||''))return;
  var box=t.closest('#scrim')||t.closest('#bilCard')||document,b=box.querySelector('button[data-act$="-go"]');if(b&&!b.disabled){e.preventDefault();b.click()}});

