/* ⟪Baustein bilschluessel232⟫ */
/* ===== 2.32: Buchhaltung auf zwei Geräten getrennt eingerichtet =====
   Dann hat jedes Gerät einen eigenen Schlüssel. Früher blieb beim Abgleich nur der neuere übrig, und die Buchungen des anderen Geräts liessen
   sich nicht mehr öffnen. Jetzt bleiben beide Schlüssel erhalten (im Schlüsselsatz unter «alt», jeder mit seinem eigenen Schlüsselwort
   geschützt). Beim Entsperren verschlüsselt die App die Buchungen des zweiten mit dem gemeinsamen neu: von selbst, wenn beide dasselbe
   Schlüsselwort haben, sonst nach Eingabe des anderen. Auch ein altes Backup jenes Geräts bringt seinen Schlüssel zurück. */
var BKALT={};
function bkKern(r){var o={salt:r.salt,iter:r.iter,kdf:r.kdf||'',wrap:r.wrap,kid:r.kid||'',rescue:r.rescue||null};if(r.adm)o.adm=r.adm;return o}
var mergeIncomingV232b=mergeIncoming;
mergeIncoming=async function(d){if(!d||d.kind!=='bilkey'||d.deleted||d.id!=='bilkey')return mergeIncomingV232b.apply(this,arguments);
  var K={},l=Store.cases.get('bilkey');function add(x){if(x&&x.kid&&x.wrap&&x.salt&&!K[x.kid])K[x.kid]=x}
  [l,d].forEach(function(r){if(r&&!r.deleted&&r.wrap){add(bkKern(r));(Array.isArray(r.alt)?r.alt:[]).forEach(function(x){add(bkKern(x||{}))})}});
  var e=await mergeIncomingV232b.apply(this,arguments),w=Store.cases.get('bilkey');
  if(w&&!w.deleted&&w.wrap){delete K[w.kid];var A=Object.keys(K).sort();if(A.join()!==(w.alt||[]).map(function(x){return x.kid}).sort().join()){w.alt=A.map(function(k){return K[k]});touch(w,{now:true})}}
  return e};
async function bkOeffne(s,L){var aad=TE.encode(s.kind+':'+s.id),q=s.sealed,c1=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(q.i2),additionalData:aad},L.k2,b64d(await datHolen(q.ct))),
    pay=JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(q.i1),additionalData:aad},L.k1,c1))),r={id:s.id,kind:s.kind,createdAt:s.createdAt,updatedAt:s.updatedAt,dataChangedAt:s.dataChangedAt};
  ['createdBy','createdByName','createdByKz'].forEach(function(f){if(s[f])r[f]=s[f]});for(var k in pay)r[k]=pay[k];return r}
/* Buchungen mit dem zweiten Schlüssel: wie viele sind noch zu? */
function bkZu(kid){var n=0;Store.cases.forEach(function(s){if(BIL_KINDS[s.kind]&&!s.deleted&&s.sealed&&s.sealed.k&&(kid?s.sealed.k===kid:s.sealed.k!==BILK.kid))n++});return n}
async function bkZusammen(raw){var L=await bilLayers(raw),n=0;if(!BILK.k1||L.kid===BILK.kid)return 0;
  for(var s of Array.from(Store.cases.values())){if(!BIL_KINDS[s.kind]||s.deleted||!s.sealed||s.sealed.k!==L.kid)continue;
    try{var r=await bkOeffne(s,L);r.updatedAt=Math.max(Date.now(),(s.updatedAt||0)+1);var z=await bilSealObj(r);if(Store.cases.get(s.id)!==s)continue;Store.cases.set(z.id,z);Local.put(z);n++}catch(e){console.warn('Buchung',s.id,e)}}
  if(n){await bilCacheSync();audit('Bilanz: '+n+' Einträge eines getrennt eingerichteten Geräts übernommen')}return n}
async function bkRoh2(x,word){try{return BKALT[x.kid]||await Sec.unwrap(await bilKek(String(word||''),x.salt,x.iter||BIL_ITER),x.wrap)}catch(e){return null}}
async function bkAlle(word){var kr=bilKeyRec(),A=(kr&&kr.alt)||[],n=0;for(var i=0;i<A.length;i++){if(!bkZu(A[i].kid))continue;var raw=await bkRoh2(A[i],word);if(raw)n+=await bkZusammen(raw)}return n}
var bilUnlockV232=bilUnlock;
bilUnlock=async function(word){var kr=bilKeyRec(),A=(kr&&kr.alt)||[];if(!A.length)return bilUnlockV232.apply(this,arguments);
  var w=Throttle.wait('_bilkey'),eigen=false;if(!(w>0)){try{await Sec.unwrap(await bilKek(String(word||''),kr.salt,kr.iter||BIL_ITER),kr.wrap);eigen=true}catch(e){}
    if(!eigen)for(var i=0;i<A.length;i++){var raw=await bkRoh2(A[i],word);if(raw&&!BKALT[A[i].kid]){BKALT[A[i].kid]=raw;return {ok:false,msg:'Dieses Schlüsselwort gehört zu Buchungen von einem anderen Gerät. Bitte jetzt noch das zweite Schlüsselwort eingeben, dann kommen beide zusammen.'}}}}
  var r=await bilUnlockV232.apply(this,arguments);if(r.ok){var n=await bkAlle(word);if(n)toast(n===1?'1 Eintrag vom anderen Gerät übernommen':n+' Einträge vom anderen Gerät übernommen')}return r};
var bilLockAllV232=bilLockAll;bilLockAll=function(){BKALT={};return bilLockAllV232.apply(this,arguments)};
function bkZweitDialog(){openDialog('<h2>Zweites Schlüsselwort</h2><p class="hint" style="margin:0 0 10px"><span>Die Bilanz wurde auf zwei Geräten getrennt eingerichtet.</span> <span>Mit dem Schlüsselwort des anderen Geräts kommen alle Buchungen zusammen.</span> <span>Danach gilt nur noch eines.</span></p>'+
  '<label class="fld"><span class="lab">Bilanz-Schlüsselwort des anderen Geräts</span><input id="bkW" type="password" autocomplete="off" spellcheck="false"></label><p class="err" id="bkErr" role="alert"></p>'+
  '<div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button><button type="button" class="btn primary" data-act="bk-zweit-ok">Zusammenführen</button></div>',{center:true})}
document.addEventListener('click',async function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="bk-zweit"],[data-act="bk-zweit-ok"]');if(!b||!Auth.unlocked||!BILK.k1)return;
  if(b.dataset.act==='bk-zweit')return bkZweitDialog();var er=$('#bkErr'),w=Throttle.wait('_bilkey');if(w>0){er.textContent='Zu viele Fehlversuche. Bitte noch '+w+' Sekunden warten.';return}
  b.disabled=true;var n=await bkAlle($('#bkW').value);b.disabled=false;if(!n){Throttle.fail('_bilkey');er.textContent='Das Schlüsselwort stimmt nicht.';return}
  Throttle.ok('_bilkey');closeDialog();toast(n===1?'1 Eintrag vom anderen Gerät übernommen':n+' Einträge vom anderen Gerät übernommen');stay()});
/* Hinweis in der Bilanz: mit Knopf, wenn der zweite Schlüssel da ist, sonst mit dem Weg zurück */
function bkHinweis(n){var kr=bilKeyRec(),da=((kr&&kr.alt)||[]).some(function(x){return bkZu(x.kid)});
  return '<div class="note warn" style="margin:0 0 10px"><span>Die Bilanz wurde auf zwei Geräten getrennt eingerichtet.</span> <span>'+(n===1?'1 Eintrag ist noch mit dem anderen Schlüsselwort verschlossen.':n+' Einträge sind noch mit dem anderen Schlüsselwort verschlossen.')+'</span>'+
    (da?'<div class="actions" style="margin-top:8px"><button type="button" class="btn" data-act="bk-zweit">Zusammenführen</button></div>':' <span>Der Schlüssel dazu fehlt. Ein Backup von jenem Gerät bringt ihn zurück: unter Admin › Daten & Archiv › «Backup einpflegen».</span>')+'</div>'}

