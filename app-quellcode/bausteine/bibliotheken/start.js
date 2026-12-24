/* Start-Lader (ab Version 1.27). Liegt im Browser-Speicher eine neuere Version dieser App (Update ohne Dateiwechsel, z. B. auf Handy und Tablet),
   startet die App daraus. Sonst läuft diese Datei wie immer. Bei jedem Fehler läuft die Version dieser Datei weiter. */
(function(){var W=window,B=0,FV='';
if(W.SERVICEMAPPE_BOOT&&W.SERVICEMAPPE_BOOT.from==='store')return;   /* zweiter Durchlauf: die gespeicherte Version wurde schon aus dem Browser-Speicher gestartet, die Angaben des ersten Starts bleiben */
var hint=null;try{hint=sessionStorage.getItem('servicemappe.bootHint');if(hint!==null)sessionStorage.removeItem('servicemappe.bootHint')}catch(e){}   /* Kopie des Merkers für genau diesen einen Neustart (siehe bootHint in der App) */
try{var mt=document.querySelector('meta[name="servicemappe-build"]'),mv=document.querySelector('meta[name="servicemappe-version"]');B=parseInt(mt&&mt.getAttribute('content'),10)||0;FV=String(mv&&mv.getAttribute('content')||'')}catch(e){}
/* ab 1.77: Unterschrift der gespeicherten Version prüfen. 'ok' | 'fremd' (keine oder falsche Unterschrift) | '?' (hier nicht prüfbar) */
var PUB={"kty":"RSA","n":"vnQgsx6MXHIp6ZWIU6yxDGjwKix9fzGXKLqDmlqZv2_z0T0UjCS--SEAy2UsKyxsmDNWZrlpEqQ6fHE9_qa2PFctlekPwqxomEpYAlhT3sO52VgwB6ulFcL0lMNKQg5A4DESp7NcYvyc4Vnafgmb4dar2MmMk_-_AXTxwCkKGSKz1iCwpE0wNLLhAv7ubYICTfSw6La7Spih214wbCLc9sOrNb1-2_X2O3qJa7nhyaohvWT5BuzzkxEhtO4or6Yzosoe9Cmg4PccOV4boNP3UHAdEyXImEC6ByBj_azziZF1NFxlMMwkJ0mqNW1DsIJEHLoV1RZy8pXItJszQoRJHyLqttHNvuFAdyrDM7F7uWWa_gdDFTQV7M3tPG5OO9K5aiK_efLHl1kPvo0ANQ6IVDtu5IVx5vL5KqbdEqATsyjOaAfONzEAwjgexZWXYo-eomyAOJ11nWaWQSZGv51yKJ7tSxAM7MkI6SpjBbnlwF1DiY2LF3UQxcjJm8qVvlWDxxVDSSIFsqEsogD8unIMJ7uqwyM-WApEKhDuBlDR8SAw30ZjBASesPcA2-0AsS7X_Yi86hr_aGxS54-en8hf7jxjrp25FrqjlD4jsHiYvuYgt60nSqergSZIRRoT-vFlOynEZVTUKOH4dk6nDpKFvaH-h6Rm68cpHDpi5lDjiws","e":"AQAB"};
function sig(txt){try{
  var t=txt.replace(/\r\n?/g,'\n'),i=t.indexOf('<script'),h=i<0?t.slice(0,4000):t.slice(0,i);
  var m=/(<meta name="servicemappe-signatur" content="rsa-sha256:)([0-9a-f]{1024})(">)/.exec(h);
  if(!m)return Promise.resolve('fremd');
  if(!(W.crypto&&crypto.subtle&&W.TextEncoder))return Promise.resolve('?');
  var z64=new Array(65).join('0'),z1k=new Array(1025).join('0'),s=new Uint8Array(512),k;
  var c=h.replace(/(<meta name="servicemappe-pruefsumme" content="sha256:)([0-9a-f]{64})(">)/,function(x,a,b,d){return a+z64+d}).replace(/(<meta name="servicemappe-signatur" content="rsa-sha256:)([0-9a-f]{1024})(">)/,function(x,a,b,d){return a+z1k+d})+t.slice(h.length);
  for(k=0;k<512;k++)s[k]=parseInt(m[2].substr(k*2,2),16);
  return crypto.subtle.importKey('jwk',{kty:'RSA',n:PUB.n,e:PUB.e,alg:'RS256',ext:true},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']).then(function(key){
    return crypto.subtle.verify({name:'RSASSA-PKCS1-v1_5'},key,s,new TextEncoder().encode(c))}).then(function(ok){return ok?'ok':'fremd'},function(){return '?'})
}catch(e){return Promise.resolve('?')}}
var BT=W.SERVICEMAPPE_BOOT={from:'file',fileBuild:B,fileVer:FV,build:B},K='servicemappe.boot',o=null,fin=false;
function save(){try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}}
function back(why){if(fin)return;fin=true;try{clearTimeout(BT.watch)}catch(e){}
  try{o.bad=o.b;o.why=String(why||'').slice(0,90);save()}catch(e){}
  try{sessionStorage.setItem('servicemappe.noBoot','1')}catch(e){}
  setTimeout(function(){try{location.reload()}catch(e){}},300)}   /* kurze Pause: der Browser soll die Merker abgelegt haben, bevor die Seite neu lädt */
try{
  var raw=localStorage.getItem(K);
  if(!raw&&hint){try{var hh=JSON.parse(hint);if(hh&&hh.v===1&&hh.b>B&&Date.now()-(+hh.t||0)<60000){delete hh.t;raw=JSON.stringify(hh)}}catch(e){}}   /* Der Browser hat den Merker beim Neuladen nicht geliefert: die Kopie des Tabs nehmen */
  if(!raw||!B||!W.indexedDB)return;
  o=JSON.parse(raw);if(!o||o.v!==1||!(o.b>B))return;
  var nb='';try{nb=sessionStorage.getItem('servicemappe.noBoot')||''}catch(e){}
  if(o.bad===o.b||nb==='1')return;
  if((o.n||0)>=3){o.bad=o.b;o.why='Mehrere Starts ohne Erfolg';save();return}
  o.n=(o.n||0)+1;save();
}catch(e){return}
BT.from='store';BT.build=o.b;
var ver=String(o.ver||o.b).replace(/[^0-9.]/g,'');
try{
  document.write('<body style="margin:0;font:17px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1c2b3a;background:#eef5fc"><div style="min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px"><div><div style="font-weight:600;font-size:20px;margin-bottom:6px">David’s APP</div>Version '+ver+' wird gestartet …</div></div><plaintext style="display:none">');
  BT.watch=setTimeout(function(){if(!BT.ok)back('Start dauerte zu lange')},30000);
  var rq=indexedDB.open('servicemappe-update');
  rq.onupgradeneeded=function(){try{rq.transaction.abort()}catch(e){}};
  rq.onerror=rq.onblocked=function(){back('Browser-Speicher nicht lesbar')};
  rq.onsuccess=function(){var db=rq.result,g;
    try{g=db.transaction('kv','readonly').objectStore('kv').get('bootApp')}catch(e){try{db.close()}catch(x){}back('Browser-Speicher nicht lesbar');return}
    g.onerror=function(){try{db.close()}catch(e){}back('Browser-Speicher nicht lesbar')};
    g.onsuccess=function(){var u=g.result;try{db.close()}catch(e){}
      if(!u||!(u.length>200000)){back('Gespeicherte Version fehlt');return}
      function go(){var txt;
        try{txt=new TextDecoder('utf-8').decode(u)}catch(e){back('Gespeicherte Version nicht lesbar');return}
        if(txt.indexOf('servicemappe')<0||!/<\/html>\s*$/i.test(txt.slice(-400))){back('Gespeicherte Version unvollständig');return}
        sig(txt).then(function(r){
          if(r==='ok'){try{document.open();document.write(txt);document.close()}catch(e){back('Start nicht möglich')}return}
          if(r==='fremd'){try{localStorage.setItem('servicemappe.fremdStart',JSON.stringify({b:o.b,ver:String(o.ver||o.b),at:Date.now()}))}catch(e){}back('Gespeicherte Version ist nicht vom Herausgeber');return}
          back('Unterschrift der gespeicherten Version nicht prüfbar')})}
      if(o.h&&W.crypto&&crypto.subtle&&crypto.subtle.digest){
        crypto.subtle.digest('SHA-256',u).then(function(d){var a=new Uint8Array(d),s='',i;for(i=0;i<a.length;i++)s+=(a[i]<16?'0':'')+a[i].toString(16);if(s!==o.h)back('Prüfsumme der gespeicherten Version stimmt nicht');else go()},function(){go()})}
      else go()}}
}catch(e){back('Start nicht möglich')}
})();
