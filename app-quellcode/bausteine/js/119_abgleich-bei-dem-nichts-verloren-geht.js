/* ⟪Baustein abgleich232⟫ */
/* ===== 2.32: Abgleich, bei dem nichts verloren geht =====
   - Bricht die Verbindung mitten im Abgleich ab, macht der nächste genau dort weiter (früher galt das Paket als erledigt).
   - Ein Paket gilt erst als geholt, wenn seine Datensätze auf diesem Gerät gespeichert sind, und erst als gesendet, wenn der Server
     es vollständig hat (Grösse und Prüfsumme).
   - Was sich nicht lesen lässt (zum Beispiel aus einer neueren App-Version), bleibt vorgemerkt und wird später nochmals geholt.
   - Neuer Webspace oder geleerter Server: Das Gerät merkt es und sendet und holt alles neu.
   - Grosse Mengen gehen in mehreren Paketen. Fotos gehen einmal hin statt bei jeder Änderung, sobald alle Geräte 2.32 haben.
   - Fehlt auf einem Gerät ein Foto, fragt es die anderen danach. Einmal im Monat gehen alle Datensätze (ohne Fotos) nochmals hin. */
var DAT_BUILD=353,WILL={},SRV_VOLL_TAGE=30;
/* kennen alle Geräte die neue Ablage der Fotos? Sonst gehen die Fotos wie bisher im Datensatz mit */
function abgNurNeue(ziel){if(!DAT.an)return false;var j=Date.now(),n=0,ok=true,L=SyncLog.list();
  L.forEach(function(e){if(!e.id||e.id==='srv'||j-Math.max(e.last||0,e.seen||0)>120*864e5)return;n++;if((+e.b||0)<DAT_BUILD)ok=false});
  if(ziel==='srv'){var s=abgJ('servicemappe.srvNeu');return ok&&!!(s&&s.ok&&j-s.at<864e5)}
  return ok&&n>0&&!!ziel}
/* Versionen der Geräte am Server (höchstens alle 6 Stunden) */
async function srvVersionen(){var s=abgJ('servicemappe.srvNeu');if(s&&Date.now()-s.at<6*3600000)return s.ok;var ok=false;
  try{var j=await (await srvFetch('a=status',{timeout:30000})).json(),G=j&&j.geraete||{},ids=Object.keys(G).filter(function(id){return id!==Dev.id()&&j.zeit-(+G[id].zuletzt||0)<120*86400});ok=true;
    for(var i=0;i<ids.length;i++){var b=0;try{var p=await QRS.parse(Uint8Array.from(atob(G[ids[i]].info||''),function(c){return c.charCodeAt(0)}),Sec.expKey);b=+(p.d.dev&&p.d.dev.b)||0}catch(e){}if(b<DAT_BUILD)ok=false}}
  catch(e){return false}
  lsSet('servicemappe.srvNeu',JSON.stringify({at:Date.now(),ok:ok}));return ok}
/* Dateien, die ein Paket braucht oder ein anderes Gerät vermisst */
function abgDateiNoetig(h,ziel,seit){var m=DAT.da.get(h);if(!m)return false;if(ziel==='srv')return !m.v;return m.s>seit&&m.q!==ziel}
function abgFehlt(){var L=Object.keys(DAT.fehlt).filter(function(h){return !DAT.da.has(h)}),g=Date.now()-60*864e5;
  /* nur verkleinert da (aus einer E-Mail zurückgeholt): Hat ein anderes Gerät noch das Original, soll es kommen */
  if(L.length<400)DAT.da.forEach(function(m){if(m.kl&&m.t>g&&L.length<400)L.push(m.h)});return L.slice(0,400)}
function abgGewuenscht(L){var j=Date.now();(Array.isArray(L)?L:[]).slice(0,400).forEach(function(h){if(typeof h==='string'&&DAT.da.has(h)&&!DAT.da.get(h).kl&&!(WILL[h]&&j-WILL[h].t<3600000))WILL[h]={t:0}})}
/* alle Verweise durchsehen: Was fehlt auf diesem Gerät? */
async function abgFehltSuchen(){if(!DAT.an)return 0;var n=0,i=0;DAT.fehlt={};for(var c of Array.from(Store.cases.values())){if(c.deleted||!DAT_ORTE[c.kind])continue;datStellen(c).forEach(function(x){var h=datHash(x.o[x.k]);if(h&&!DAT.da.has(h)){DAT.fehlt[h]=1;n++}});if(++i%500===0)await warteMs(0)}return n}
/* Dieselbe Angabe auf zwei Geräten gleichzeitig geändert: Die spätere gilt, die andere steht im Protokoll */
function miWert(x){if(x===undefined||x===null||x==='')return '–';if(typeof x==='object')return Array.isArray(x)?x.length+' ×':'…';return String(x).replace(/\s+/g,' ').slice(0,80)}
function miNotiz(c,K){if(c.kind==='lager')return;   /* Bestände zählt die App zusammen (nummern232) */
  try{var wer=c.kind==='auftrag'?'Auftrag '+(c.nr||''):c.kind==='kunde'?'Kunde '+(kName(c)||c.firma||''):c.kind==='einsatz'?'Servicegang'+(function(){var a=rec(c.auftragId);return a&&a.nr?' '+a.nr:''})():c.kind==='settings'?'Einstellungen':String((KIND_NAME[c.kind]||'Eintrag')),L=[];
    K.forEach(function(k){if(/(^|[.#])lagerAb$|^lagerGebucht/.test(String(k.p))||(typeof k.ja==='number'&&typeof k.nein==='number'&&k.ja>1e11&&k.nein>1e11)||(c.kind==='kunde'&&k.p==='tel')||miWert(k.nein)==='–'||miWert(k.nein)===miWert(k.ja))return;var f=MI_FELD[String(k.p).split(/[.#]/).pop()]||'';L.push({at:parseInt(String(k.e).slice(0,8),36)||c.updatedAt,by:'Abgleich',t:('Gleichzeitig auf zwei Geräten geändert: '+wer.trim()+(f?' ('+f+')':'')+'. Gilt: «'+miWert(k.ja)+'», nicht übernommen: «'+miWert(k.nein)+'»').slice(0,300)})});
    if(L.length)auditMehr(L.slice(0,8))}catch(e){console.warn(e)}}
var MI_FELD={mobil:'Handy',festnetz:'Festnetz',email:'E-Mail',strasse:'Strasse',plz:'PLZ',ort:'Ort',vorname:'Vorname',nachname:'Nachname',firma:'Firma',titel:'Titel',nr:'Nummer',status:'Stand',bemerkung:'Bemerkung',notiz:'Notiz',text:'Text',betrag:'Betrag',datum:'Datum',preis:'Preis',menge:'Menge'};
var KIND_NAME={vorgang:'Pendenz',kontakt:'Kontakt',lager:'Lager',katalog:'Katalog',vorlagen:'Vorlagen',spese:'Spesen',zeiterf:'Arbeitszeit',vertrag:'Vertrag',kaleintrag:'Termin',zettel:'Beleg'};
/* ---------- Server ---------- */
function srvKurzFehler(e){var m=String(e&&e.message||e);return /fetch|network|abort|load failed|timeout|^http 5|^http 4(08|29)|speichern/i.test(m)||e&&(e.name==='TypeError'||e.name==='AbortError')}
function srvMerk(e){lsSet('servicemappe.srvSeq',String(e.seq));lsSet('servicemappe.srvMerk',JSON.stringify({seq:e.seq,at:e.at,dev:e.dev}))}
/* noch derselbe Server mit denselben Paketen? */
async function srvPruefen(){var url=srvConf().url,p=abgJ('servicemappe.srvPr')||{},nach=+lsGet('servicemappe.srvSeq')||0,neu=!!(p.url&&p.url!==url);
  if(!neu&&Date.now()-(+p.at||0)<3600000)return;
  if(nach>0){var L=await (await srvFetch('a=list&nach='+(nach-1))).json(),e=Array.isArray(L)&&L[0],m=abgJ('servicemappe.srvMerk');lsSet('servicemappe.srvQuitt','');
    if(!e||e.seq!==nach||(m&&m.seq===nach&&(m.at!==e.at||m.dev!==e.dev)))srvVonVorn();else if(!m||m.seq!==nach)srvMerk(e)}
  else if(neu)srvVonVorn();
  lsSet('servicemappe.srvPr',JSON.stringify({url:url,at:Date.now()}))}
function srvVonVorn(){console.warn('Server neu oder geleert: alles nochmals senden und holen');['srvSeq','srvMerk','srvOffen','srvVollAt','srvNeu','srvEig','qrSent.srv'].forEach(function(k){try{localStorage.removeItem('servicemappe.'+k)}catch(e){}});
  lsSet('servicemappe.srvAlles','1');datAlleMerken({v:0}).catch(function(){});AbgLog.add({k:'server',a:'info',t:'Neuer oder geleerter Server: Es wird alles nochmals gesendet.'})}
async function srvPaket(seq,eigen){var buf=new Uint8Array(await (await srvFetch('a=get&seq='+seq,{timeout:300000})).arrayBuffer());var r=await QRS.unpack(buf,'srv',eigen);return r&&r.merged||0}
function srvOffen(){var L=abgJ('servicemappe.srvOffen');return Array.isArray(L)?L:[]}
async function srvHolen(){var rx=0,eig=abgJ('servicemappe.srvEig')||[],vorher=!!SRV.doppelt;
  for(var runde=0;runde<500;runde++){var nach=+lsGet('servicemappe.srvSeq')||0,L=await (await srvFetch('a=list&nach='+nach)).json();if(!Array.isArray(L)||!L.length)break;
    for(var j=0;j<L.length;j++){var e=L[j];
      if(/^app-\d+$/.test(String(e.dev||''))){try{await appSrvEintrag(e)}catch(x){if(srvKurzFehler(x)&&!/^http/.test(x.message))throw x;console.warn('App-Paket '+e.seq,x)}srvMerk(e);continue}
      var ich=e.dev===Dev.id();if(ich&&(!eig.length||eig.indexOf(e.seq)>=0||e.seq<eig[0])){srvMerk(e);continue}
      try{var n=await srvPaket(e.seq,ich);rx+=n;if(ich&&n>0)srvDoppelt()}
      catch(err){var h=abgJ('servicemappe.srvHak')||{};
        if(srvKurzFehler(err)){h=h.seq===e.seq?{seq:e.seq,n:h.n+1}:{seq:e.seq,n:1};lsSet('servicemappe.srvHak',JSON.stringify(h));if(h.n<6||!/^http/.test(String(err.message)))throw err}
        if(String(err&&err.message)!=='selbst'){console.warn('Server-Paket '+e.seq,err);var O=srvOffen().filter(function(o){return o.seq!==e.seq});O.push({seq:e.seq,n:1,b:APP_BUILD_NR,at:Date.now(),f:String(err&&err.message||err).slice(0,40)});lsSet('servicemappe.srvOffen',JSON.stringify(O.slice(-200)))}}
      srvMerk(e)}
    if(L.length<200)break}
  if(SRV.doppelt&&!vorher){['srvSeq','srvMerk'].forEach(function(k){try{localStorage.removeItem('servicemappe.'+k)}catch(e){}});return rx+await srvHolen()}
  /* früher Unlesbares: nach einem App-Update gleich, sonst höchstens einmal am Tag */
  var O2=srvOffen(),rest=[];
  for(var i=0;i<O2.length;i++){var o=O2[i];if(o.b===APP_BUILD_NR&&Date.now()-o.at<20*3600000){rest.push(o);continue}
    try{rx+=await srvPaket(o.seq)}catch(x){var m=String(x&&x.message);if(m==='fehlt'||m==='selbst')continue;o.at=Date.now();o.n++;o.b=APP_BUILD_NR;if(o.n<40)rest.push(o);if(srvKurzFehler(x)){rest=rest.concat(O2.slice(i+1));break}}}
  if(O2.length)lsSet('servicemappe.srvOffen',JSON.stringify(rest));
  return rx}
/* Zwei Geräte mit derselben Kennung (kopierter Speicher, Backup «dieses Gerät» auf einem zweiten Gerät): neue Kennung, sonst ignorieren sie sich */
function srvDoppelt(){if(SRV.doppelt)return;SRV.doppelt=true;Dev.renew();['qrSent.srv','srvEig','srvHallo'].forEach(function(k){try{localStorage.removeItem('servicemappe.'+k)}catch(e){}});lsSet('servicemappe.srvAlles','1');
  try{audit('Zwei Geräte hatten dieselbe Kennung. Dieses Gerät hat eine neue bekommen.')}catch(e){}}
async function srvHash256(B){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',B))).map(function(x){return (x<16?'0':'')+x.toString(16)}).join('')}
async function srvHochladen(B){var id=newId(),CH=4*1048576,n=Math.max(1,Math.ceil(B.length/CH)),j=null,h=await srvHash256(B);
  for(var i=0;i<n;i++){for(var v=0;;v++){try{j=await (await srvFetch('a=put&id='+encodeURIComponent(id)+'&i='+i+'&n='+n+'&h='+h,{method:'POST',body:B.subarray(i*CH,Math.min(B.length,(i+1)*CH)),headers:{'Content-Type':'application/octet-stream'},timeout:300000})).json();break}
      catch(e){if(v>=2||!srvKurzFehler(e)||SRV.eilig)throw e;await warteMs(1500*(v+1))}}}
  if(!j||!j.ok||!j.seq)throw new Error('unvollstaendig');
  if(j.size==null){var L=await (await srvFetch('a=list&nach='+(j.seq-1))).json(),e=Array.isArray(L)&&L[0];lsSet('servicemappe.srvQuitt','');if(!e||e.seq!==j.seq||e.size!==B.length)throw new Error('unvollstaendig')}
  else if(j.size!==B.length)throw new Error('unvollstaendig');
  var E=abgJ('servicemappe.srvEig')||[];E.push(j.seq);lsSet('servicemappe.srvEig',JSON.stringify(E.slice(-60)));return j.seq}
async function srvSenden(){var tx=0,ab=null,neu=false;try{neu=await srvVersionen()}catch(e){}
  var letzte=Math.max(+lsGet('servicemappe.srvVollAt')||0,0),voll=lsGet('servicemappe.srvAlles')==='1'||(neu&&Date.now()-letzte>SRV_VOLL_TAGE*864e5);
  for(var i=0;i<4000;i++){var p=await QRS.pack('srv',null,{ab:ab,voll:voll});if(!(p.count||p.ann||p.mit))break;
    await srvHochladen(p.bytes);tx+=p.count;ab=p.maxTs;
    if(!voll||!p.mehr)lsSet('servicemappe.qrSent.srv',String(p.maxTs));
    Compat.annDone('srv');Compat.resendDone('srv',p.rk);for(var k=0;k<p.dat.length;k++)await datMerken(p.dat[k],{v:1});
    if(p.fehlt)SRV.gefragt=p.fehlt;if(!p.mehr)break}
  if(voll){localStorage.removeItem('servicemappe.srvAlles');if(neu)lsSet('servicemappe.srvVollAt',String(Date.now()))}
  if(tx)SyncLog.add(SRV_DEV,'tx',tx);return tx}
Object.assign(SRV_TXT,{voll:'Auf dem Webspace ist kein Platz mehr. Bitte beim Anbieter Platz schaffen.',beschaedigt:'Das Paket kam nicht vollständig an. Die App versucht es wieder.',unvollstaendig:'Das Paket kam nicht vollständig an. Die App versucht es wieder.',speichern:'Die Daten liessen sich auf diesem Gerät nicht speichern. Bitte Speicherplatz prüfen.'});
var abgManuellGesendetV232=abgManuellGesendet;
abgManuellGesendet=function(p){var r=abgManuellGesendetV232.apply(this,arguments);try{if(p&&p.target){Compat.annDone(p.target);Compat.resendDone(p.target,p.rk||[])}}catch(e){}return r};
/* Einträge ins Protokoll, die nicht von jetzt sind (gleiche Einträge nur einmal) */
function auditMehr(L){var r=Store.cases.get('protokoll');if(!r||r.deleted){r={id:'protokoll',kind:'protokoll',createdAt:Date.now(),items:[]};Store.cases.set('protokoll',r)}
  var da={},I=r.items||[];I.forEach(function(x){da[x.at+'|'+x.t]=1});L=L.filter(function(x){return !da[x.at+'|'+x.t]});if(!L.length)return;r.items=I.concat(L).sort(function(a,b){return (a.at||0)-(b.at||0)}).slice(-500);touch(r,{now:true})}
document.addEventListener('click',async function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="dat-save"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();
  var r=rec(b.dataset.id),i=-1,u=r&&(r.anlagen||[]).filter(function(x,n){if(x.id===b.dataset.u){i=n;return true}return false})[0];if(!u)return;
  var s=await datHolen(u.data);if(!s){toast('Diese Datei ist noch nicht auf diesem Gerät. Bitte abgleichen.');return}
  if(await saveFile(fnUn(r,i,u.name)+'.jpg',dataUrlToBytes(s),u.type||'image/jpeg'))toast('Gespeichert: '+u.name)},true);
/* Zahl der eigenen Änderungen, die noch nicht draussen sind */
abgOffen=function(seit){var n=0;LF.m.forEach(function(l,id){if(l.s>seit&&!l.q&&id.slice(0,5)!=='hold:')n++});return n};
var openSessionV232=openSession;
openSession=async function(){var r=await openSessionV232.apply(this,arguments);
  setTimeout(function(){if(Auth.unlocked)datUmzug().then(abgFehltSuchen).then(datPutzen).then(function(){KOD.planen(1000)}).catch(function(e){console.warn(e)})},6000);return r};

/* ---------- Angefangener Text bleibt erhalten ----------
   Wird die App gesperrt oder vom Handy beendet, während in einem Fenster noch nicht gespeicherter Text steht (E-Mail, Notiz …), legt sie
   ihn verschlüsselt beiseite und zeigt ihn nach dem Anmelden. Passwörter und Codes sind ausgenommen. */
var ENTW={t:null,an:0};
function entwFelder(){var s=document.getElementById('scrim');if(!s)return [];return [].slice.call(s.querySelectorAll('textarea,input,[contenteditable="true"]')).filter(function(e){return e._entw&&!(e.tagName==='INPUT'&&!/^(text|search|url|email|tel|)$/.test(e.type||''))&&!/code|pw|pass|rc|pin/i.test(e.id||'')&&e.autocomplete!=='one-time-code'})
  .map(function(e){var l=e.closest('.fld,label'),n=l&&l.querySelector('.lab');return {l:String((n&&n.textContent)||e.getAttribute('aria-label')||e.placeholder||'').trim().slice(0,60),t:String(e.value!=null&&e.tagName!=='DIV'?e.value:e.innerText||'').trim()}}).filter(function(x){return x.t})}
async function entwSichern(){var F=entwFelder(),n=F.reduce(function(s,x){return s+x.t.length},0);if(!Sec.key||!Auth.user)return;
  if(n<20){if(ENTW.an){ENTW.an=0;try{localStorage.removeItem('servicemappe.entwurf')}catch(e){}}return}
  var h=document.querySelector('#scrim h2'),o=await Sec.enc(Sec.key,JSON.stringify({u:Auth.user.id,at:Date.now(),h:h?h.textContent.trim().slice(0,80):'',F:F}));ENTW.an=1;lsSet('servicemappe.entwurf',JSON.stringify(o))}
async function entwZeigen(){var r=lsGet('servicemappe.entwurf'),o=null;if(!r||!Sec.key||!Auth.user)return;if(document.getElementById('scrim')||GERF.tor){setTimeout(entwZeigen,4000);return}
  try{o=JSON.parse(await Sec.dec(Sec.key,JSON.parse(r)))}catch(e){localStorage.removeItem('servicemappe.entwurf');return}
  if(o.u!==Auth.user.id)return;localStorage.removeItem('servicemappe.entwurf');ENTW.an=0;if(Date.now()-o.at>14*864e5)return;
  openDialog('<h2>Dein angefangener Text</h2><p>Die App wurde gesperrt oder geschlossen, bevor du gespeichert hast.</p>'+(o.h?'<p class="hint" style="margin:0 0 10px"><span>Fenster</span>: '+esc(o.h)+' · <span class="notr">'+esc(fmtStamp(o.at))+'</span></p>':'')+
    o.F.map(function(x,i){return '<div class="fld" style="margin:0 0 12px"><span class="lab">'+esc(x.l||'Text')+'</span><textarea class="notr" readonly rows="'+Math.min(8,1+Math.ceil(x.t.length/45))+'" id="entw'+i+'">'+esc(x.t)+'</textarea><button type="button" class="btn sm" style="margin-top:6px" data-act="entw-kopie" data-i="'+i+'">Kopieren</button></div>'}).join('')+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Fertig</button></div>',{center:true})}
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.closest||!t.closest('#scrim'))return;t._entw=1;clearTimeout(ENTW.t);ENTW.t=setTimeout(function(){entwSichern().catch(function(){})},4000)},true);
document.addEventListener('visibilitychange',function(){if(document.hidden&&Auth.unlocked)entwSichern().catch(function(){})});
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="entw-kopie"]');if(!b)return;ev.preventDefault();ev.stopPropagation();var t=document.getElementById('entw'+b.dataset.i);if(!t)return;
  var ok=function(){toast('Kopiert')};try{navigator.clipboard.writeText(t.value).then(ok,function(){t.select();document.execCommand('copy');ok()})}catch(e){t.select();try{document.execCommand('copy');ok()}catch(x){}}},true);
var closeDialogV232=closeDialog;
closeDialog=function(){var r=closeDialogV232.apply(this,arguments);if(ENTW.an&&!ENTW.sperrt&&!document.getElementById('scrim')){ENTW.an=0;clearTimeout(ENTW.t);try{localStorage.removeItem('servicemappe.entwurf')}catch(e){}}return r};
var lockAppV232=lockApp;
lockApp=async function(){if(Auth.unlocked){clearTimeout(ENTW.t);try{await entwSichern()}catch(e){}}ENTW.sperrt=true;try{return await lockAppV232.apply(this,arguments)}finally{ENTW.sperrt=false;ENTW.an=0}};
var openSessionV232e=openSession;
openSession=async function(){var r=await openSessionV232e.apply(this,arguments);setTimeout(function(){entwZeigen().catch(function(e){console.warn(e)})},1500);return r};

