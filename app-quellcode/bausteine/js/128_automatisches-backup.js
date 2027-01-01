/* ⟪Baustein autobackup233⟫ */
/* ===== 2.33: Automatisches Backup =====
   Admin › Daten & Archiv: ankreuzen, wohin das Backup von selbst gehen soll, alles andere erledigt die App, solange sie offen ist.
   - Dieses Gerät: eine ganze Datei «Backup-Auto_….json» wie bei «Backup erstellen»; die drei neusten bleiben liegen.
   - E-Mail an sich selber: jedes Mal die Daten (gepackt), dazu die neuen Fotos verkleinert in eigenen E-Mails. Was für den Anbieter zu
     gross ist, wird kleiner aufgeteilt; geht es trotzdem nicht, sagt es die App.
   - Eigener Webspace (sync.php ab Version 7): die Daten und jedes Foto in voller Grösse, Fotos nur einmal.
   Alles ist mit dem Schlüssel des Teams verschlüsselt. Zurück kommt es auf jedem neuen Gerät mit dem Wiederherstellungscode.
   Klappt etwas nicht, meldet es sich mit dem Grund. Die Einstellung gilt für dieses Gerät und bleibt hier. */
var AUB={laeuft:false,ziel:'',txt:'',n:0,von:0,am:0,TAGE:{t:1,w:7,m:30},WARTEN:[6e5,36e5,216e5,432e5],MAIL:8*1048576,PRO_LAUF:10,TEIL:3.5*1048576,ZEIT:6e5};
function aubConf(){var o=null;try{o=JSON.parse(lsGet('servicemappe.aub')||'null')}catch(e){}return Object.assign({g:0,m:0,w:0,takt:'w',adr:'',konto:''},o&&typeof o==='object'?o:{})}
function aubSetze(x){var o=Object.assign(aubConf(),x);lsSet('servicemappe.aub',JSON.stringify(o));return o}
function aubStand(z){var o=null;try{o=JSON.parse(lsGet('servicemappe.aubS')||'null')}catch(e){}o=o&&typeof o==='object'?o:{};return z?o[z]||{}:o}
function aubMerke(z,x){var o=aubStand();o[z]=Object.assign({},o[z],x);lsSet('servicemappe.aubS',JSON.stringify(o));return o[z]}
function aubAn(){var c=aubConf();return !!(c.g||c.m||c.w)}
function aubFehler(code,t){var e=new Error(t||code);e.egCode=code;e.egText=t||'';e.aub=1;return e}
function aubHat(){return recs('kunde').length+recs('auftrag').length+recs('einsatz').length>0}

/* ---------- Gepackt verschlüsseln: gleicher Inhalt, etwa achtmal kleiner. Zum Lesen reicht Sec.dec wie bisher ---------- */
async function bkStrom(u8,S){return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(S)).arrayBuffer())}
async function aubPack(key,text){var u=TE.encode(text),p=null;try{if(typeof CompressionStream!=='undefined')p=await bkStrom(u,new CompressionStream('deflate-raw'))}catch(e){p=null}
  var iv=rnd(12),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,p||u),o={iv:b64e(iv),ct:b64e(new Uint8Array(ct))};if(p)o.z=1;return o}
var secDecV233=Sec.dec;
Sec.dec=async function(key,o){if(!o||o.z!==1)return secDecV233.call(this,key,o);var u=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(o.iv)},key,b64d(o.ct)));
  if(typeof DecompressionStream==='undefined')throw new Error('alt');return TD.decode(await bkStrom(u,new DecompressionStream('deflate-raw')))};
/* Alle Daten als Text wie in der Backup-Datei, die Fotos nur als Verweise. extern: so viele Fotos und Dateien gehören dazu */
async function aubText(list,extern){var j=new Date().toISOString(),nf=null,nc=null,
    bak=Object.assign({app:'servicemappe',enc:1,version:5,exportedAt:j,count:list.length},await aubPack(Sec.expKey,JSON.stringify({app:'servicemappe',version:5,exportedAt:j,device:{name:Dev.label()},cases:list})));
  if(nfBereit())nf=await nfTeilFuer(inhKeyRec());else{nc=await nfcTeil(bak);if(nc)nc=Object.assign({v:1,k:nc.k},await aubPack(Sec.expKey,await Sec.dec(Sec.expKey,nc)))}
  if(!nf&&!nc)throw aubFehler('code','Zuerst den Wiederherstellungscode einrichten.');
  var o={app:'servicemappe',backup:1,version:1,exportedAt:j,device:{name:Dev.label()},count:list.length,extern:extern||0,bak:bak};if(nf)o.notfall=nf;if(nc)o.nfcode=nc;return JSON.stringify(o)}

/* ---------- Verkleinerte Fotos (kl) ----------
   Aus den E-Mails kommen kleinere Fassungen zurück. Sie tragen die Prüfsumme des Originals. Taucht das Original auf (anderes Gerät,
   Webspace, Backup-Datei), ersetzt es die kleine Fassung. */
function datKl(h){var m=DAT.da.get(h);return !!(m&&m.kl)}
async function datMerkenViele(H,x){for(var i=0;i<H.length;i+=200){var T=H.slice(i,i+200).map(function(h){return DAT.da.get(h)}).filter(Boolean);T.forEach(function(m){Object.assign(m,x)});
  await DAT.lauf(function(idb){return dbSchreiben(idb,['m'],function(tx){var st=tx.objectStore('m');T.forEach(function(m){st.put(m)})})})}}
async function aubKlein(z){if(!z.k||!/^data:image\/(jpeg|jpg|webp|png)[;,]/i.test(z.k)||z.b.length<160000)return null;var u=URL.createObjectURL(new Blob([z.b],{type:z.k.slice(5).split(/[;,]/)[0]}));
  try{var i=new Image();i.src=u;if(i.decode)await i.decode();else await new Promise(function(r,j){i.onload=r;i.onerror=j});var w=i.naturalWidth,h=i.naturalHeight,f=Math.min(1,1280/Math.max(w,h,1)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(w*f));c.height=Math.max(1,Math.round(h*f));var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);
    var b=await new Promise(function(r){c.toBlob(r,'image/jpeg',.6)});c.width=c.height=0;if(!b||b.size>z.b.length*.8)return null;return {k:'data:image/jpeg;base64,',b:new Uint8Array(await b.arrayBuffer())}}
  catch(e){return null}finally{URL.revokeObjectURL(u)}}

/* ---------- Dieses Gerät ---------- */
function abTauri(){var T=window.__TAURI_INTERNALS__;return T&&typeof T.invoke==='function'?T:null}
/* Ordner «Downloads/DavidsAPP» unter Windows und Mac (Befehle ab_…); null, wenn diese App ihn noch nicht kennt */
async function abOrt(){if(AUB.ort!==undefined)return AUB.ort;AUB.ort=null;var T=abTauri();if(T)try{AUB.ort=await mitFrist(T.invoke('ab_ort'),8000)||null}catch(e){}return AUB.ort}
async function abSchreib(name,blob){var T=abTauri(),S=1500000;for(var i=0;i===0||i<blob.size;i+=S)await T.invoke('ab_schreib',{name:name,daten:b64e(new Uint8Array(await blob.slice(i,i+S).arrayBuffer())),an:i>0});await T.invoke('ab_fertig',{name:name,n:blob.size})}
/* Safari speichert ohne Antippen nichts: dort gibt es dieses Ziel nicht */
function aubGeraetGeht(){if(ablAndroid()||abTauri())return true;var u=navigator.userAgent||'';return !(/iP(hone|ad|od)/.test(u)||(/Safari\//.test(u)&&!/Chrom|Edg|Firefox|OPR/.test(u)))}
function aubOrdner(){if(ablAndroid())return ablOrt();if(ABL.handle&&ABL.handle.name)return ABL.handle.name;return AUB.ort?'Downloads › DavidsAPP':''}
async function aubGeraet(list){var name=fnJoin('Backup-Auto',fnDev(),fnS())+'.json',p=await kombiPayload(list),r=null,D=(aubStand('g').dateien||[]).slice(),ort='';if(!(p instanceof Blob))p=new Blob([p],{type:'application/json'});
  if(await abOrt()){await abSchreib(name,p);r={name:name};ort='t'}
  else{r=await ablSchreiben(name,p,'application/json');if(r)ort=ablAndroid()?(ablSaf()?'s':'a'):'h';else if(ablAndroid())throw aubFehler('platz','Auf diesem Gerät liess sich die Datei nicht speichern. Ist genug Speicherplatz frei?');
    else{var alt=ABL.toast;ABL.toast=Date.now()+4000;try{if(!(await saveFileV296(name,p,'application/json')))throw aubFehler('platz','Auf diesem Gerät liess sich die Datei nicht speichern. Ist genug Speicherplatz frei?')}finally{ABL.toast=alt}r={name:name}}}
  /* drei bleiben, ältere eigene Dateien räumt die App weg, wo sie es kann */
  if(ort){D=D.filter(function(x){return x.n!==r.name});D.push({n:r.name,o:ort});while(D.length>3){var w=D[0];if(!(await aubWeg(w)))break;D.shift()}if(D.length>30)D=D.slice(-30)}
  return {name:r.name,bytes:p.size,dateien:D}}
async function aubWeg(w){if(!/^Backup-Auto_.*\.json$/.test(w.n))return true;try{
    if(w.o==='t'){await abTauri().invoke('ab_weg',{name:w.n});return true}
    if(w.o==='a'||w.o==='s'){if(!capMethode('Ablage','loeschen'))return false;await capRufen('Ablage','loeschen',{name:w.n,std:w.o==='a'});return true}
    if(w.o==='h'&&ABL.handle&&ABL.handle.removeEntry){await ABL.handle.removeEntry(w.n);return true}}catch(e){console.warn('Altes Backup',e);return w.o==='h'||w.o==='s'}return false}

/* ---------- E-Mail an sich selber ---------- */
function aubKonto(){var c=aubConf(),L=dsKonten();return L.filter(function(k){return k.id===c.konto})[0]||dsVorschlag('rechnung',L)}
function aubAdresse(){var a=String(aubConf().adr||'').trim(),k=aubKonto();return validEmail(a)?a:k?k.adresse:''}
/* so viele Bytes passen in einen Anhang */
async function aubMailMax(k){var g;if(mnDirekt(k.id))g=(MN.MAILMAX-80000)/1.37;else{if(!EG.vb)await egStatusLaden(true);g=(egMaxBytes()-60000)/1.37}var max=+aubStand('m').max||0;return Math.floor(max?Math.min(max,g):g)}
function aubZuGross(e){return !!e&&(e.egCode==='groesse'||/\b55[24]\b.*\b(size|large|big|limit)|zu gross|too (large|big)|message size/i.test(String(e.egText||e.message)))}
function aubPostfachVoll(e){return !!e&&/quota|mailbox (is )?full|over quota|insufficient (system )?storage|\b452\b/i.test(String(e.egText||e.message))}
async function aubMailSenden(k,betreff,text,name,blob){var b=b64e(new Uint8Array(await blob.arrayBuffer()));
  try{await ekRuf('a=mail-senden',{key:true,body:{konto:k.id,an:[aubAdresse()],cc:[],bcc:[],betreff:betreff,text:text,name:'David’s APP',ohneKopie:1,anhaenge:[{name:name,typ:'application/json',b64:b}]},timeout:600000})}
  catch(e){if(e&&e.egCode==='unklar')throw aubFehler('unklar','Dein E-Mail-Anbieter hat den Empfang nicht bestätigt. Schau in deinem Postfach nach, ob das Backup angekommen ist.');throw e}}
var AUB_BETREFF='David’s APP Backup';   /* in jeder Sprache gleich: Daran erkennt die App ihre eigenen E-Mails */
function aubMailText(was,n){var z=[uiWort('Dieses Backup hat David’s APP automatisch geschickt.'),'',uiWort('Gerät')+': '+Dev.label(),uiWort('Stand')+': '+fmtStamp(Date.now())];
  if(was==='d')z.push('',uiWort('So holst du alles zurück:'),'1. '+uiWort('David’s APP auf dem neuen Gerät installieren und «Aus Backup wiederherstellen» antippen.'),'2. '+uiWort('Die angehängte Datei wählen, dazu alle Dateien «Backup-Fotos» aus den E-Mails davor.'),'3. '+uiWort('Den Wiederherstellungscode eingeben.'),'',
    uiWort('Die Datei ist verschlüsselt. Ohne den Code kann sie niemand öffnen.'),uiWort('Ältere E-Mails mit Daten darfst du löschen. Die mit den Fotos bitte alle behalten.'));
  else z.push('',uiWort('In dieser E-Mail sind neue Fotos und Dateien, verkleinert und verschlüsselt. Bitte behalten.'));
  z.push('','https://github.com/Seededshee/servicemappe');return z.join('\n')}
async function aubMail(list){var k=aubKonto();if(!k)throw aubFehler('konto','Dafür braucht es ein angemeldetes E-Mail-Konto.');if(navigator.onLine===false)throw aubFehler('netz');
  var H=bkVerweise(list),neu=H.filter(function(h){var m=DAT.da.get(h);return m&&!m.bm}),s=aubStand('m'),d0=fnJoin(fnDev(),fnS()),tag=fmtDate(isoOf(Date.now())),b=null,ok=s.ok||0,E={};
  /* zuerst die Daten; sind sie von heute schon draussen und nur noch Fotos offen, geht es mit diesen weiter */
  if(!s.weiter||Date.now()-ok>AUB.TAGE[aubConf().takt]*864e5){b=new Blob([await aubText(list,H.length)]);var max=await aubMailMax(k);
    if(b.size>max)throw aubFehler('groesse',uiSatzText('Das Backup ist für eine E-Mail zu gross: *@*, möglich sind *@*. Bitte «Auf meinen Webspace» ankreuzen oder die Datei von diesem Gerät an einen anderen Ort kopieren.',ordGroesse(b.size),ordGroesse(max)));
    try{await aubMailSenden(k,AUB_BETREFF+' · '+uiWort('Daten')+' · '+Dev.label()+' · '+tag,aubMailText('d'),fnJoin('Backup-Daten',d0)+'.json',b)}
    catch(e){if(aubZuGross(e)){aubMailGelernt(e);throw aubFehler('groesse',uiSatzText('Dein E-Mail-Anbieter nimmt das Backup nicht an, es ist zu gross (*@*). Bitte «Auf meinen Webspace» ankreuzen oder die Datei von diesem Gerät an einen anderen Ort kopieren.',ordGroesse(b.size)))}
      if(aubPostfachVoll(e))throw aubFehler('voll','Dein Postfach ist voll. Bitte dort alte E-Mails löschen.');throw e}
    aubMerke('m',{ok:ok=Date.now(),bytes:b.size,f:0,err:'',weiter:neu.length?1:0})}
  /* dann die neuen Fotos, in Paketen */
  var T=await aubFotosMailen(k,neu,d0,tag);return {ok:ok,bytes:b?b.size:s.bytes,fotos:(s.fotos||0)+T.n,offen:T.offen,gross:T.gross,weiter:T.offen?1:0}}
function aubMailGelernt(e){var m=/h(?:ö|oe)chstens (?:etwa )?(\d+) ?MB/.exec(String(e&&(e.egText||e.message)||'')),g=m?(+m[1]*1048576-80000)/1.37:0;if(g>1e6)aubMerke('m',{max:Math.floor(g)});return g}
async function aubFotosMailen(k,neu,d0,tag){var i=0,n=0,gross=0,mails=0,max=Math.min(AUB.MAIL,await aubMailMax(k)),t0=Date.now(),rest=null;AUB.von=neu.length;AUB.n=0;
  while(i<neu.length||rest){if(!Auth.unlocked||mails>=AUB.PRO_LAUF||Date.now()-t0>AUB.ZEIT)break;
    var L=[],gr=0,j=i,fertig=[],zuGross=[],rest0=rest;
    while(j<neu.length||rest){var z=rest,h;if(z)rest=null;else{h=neu[j];z=await aubFotoZeile(h);j++;if(!z){fertig.push(h);continue}}
      if(z.t.length>max-400){zuGross.push(z.h);continue}if(gr+z.t.length>max-400){rest=z;break}L.push(z.t);fertig.push(z.h);gr+=z.t.length;AUB.n=n+L.length;aubZeigen()}
    if(L.length){var kopf=JSON.stringify({app:'servicemappe',backup:1,version:1,nurfotos:1,exportedAt:new Date().toISOString(),device:{name:Dev.label()},dateien:L.length})+'\n',bl=new Blob([kopf].concat(L,[JSON.stringify({ende:L.length})+'\n'])),v=0;
      try{await aubMailSenden(k,AUB_BETREFF+' · '+uiWort('Fotos')+' · '+Dev.label()+' · '+tag+(mails?' ('+(mails+1)+')':''),aubMailText('f',L.length),fnJoin('Backup-Fotos',d0,mails+1)+'.json',bl)}
      catch(e){if(aubPostfachVoll(e))throw aubFehler('voll','Dein Postfach ist voll. Bitte dort alte E-Mails löschen.');if(!aubZuGross(e)||max<1.5e6)throw e;
        var g=aubMailGelernt(e);max=Math.floor(Math.min(max/2,g||max));aubMerke('m',{max:max});rest=rest0;continue}   /* kleiner aufteilen und nochmals */
      mails++}
    await datMerkenViele(fertig,{bm:Date.now()});if(zuGross.length){gross+=zuGross.length;await datMerkenViele(zuGross,{bm:1})}n+=L.length;i=j;AUB.n=n;aubZeigen()}
  return {n:n,gross:gross,offen:Math.max(0,neu.length-i)+(rest?1:0)}}
async function aubFotoZeile(h){var z=await datBytes(h);if(!z)return null;var kl=await aubKlein(z),k=kl?kl.k:z.k,b=kl?kl.b:z.b,iv=rnd(12),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},Sec.key,b)),o={h:h,k:k,l:(k?k.length:0)+4*Math.ceil(b.length/3),iv:b64e(iv),ct:b64e(ct)};
  if(kl||datKl(h))o.kl=1;await warteMs(0);return {h:h,t:JSON.stringify(o)+'\n'}}

/* ---------- Eigener Webspace (sync.php ab Version 7) ---------- */
async function aubHmac(raw,info){var k=await crypto.subtle.importKey('raw',raw,{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',k,TE.encode(info)))}
function aubHex(u){return Array.from(u).map(function(x){return (x<16?'0':'')+x.toString(16)}).join('')}
async function aubLesecode(raw){return aubHex(await aubHmac(raw,'davidsapp-sicherung-lesen'))}
/* Auf dem Webspace heissen die Fotos nicht wie ihre Prüfsumme: Der Anbieter könnte sonst nachsehen, ob ein bekanntes Bild dabei ist */
async function aubIds(raw,H){var M=new Map(),k=await crypto.subtle.importKey('raw',raw,{name:'HMAC',hash:'SHA-256'},false,['sign']);
  for(var i=0;i<H.length;i+=400){var T=H.slice(i,i+400),R=await Promise.all(T.map(function(h){return crypto.subtle.sign('HMAC',k,TE.encode('davidsapp-sicherung-foto|'+h))}));R.forEach(function(r,n){M.set(T[n],b64ue(new Uint8Array(r)).slice(0,22))})}return M}
function aubSrvText(e){var m=String(e&&e.message||e);if(e&&e.aub)return m;if(m==='anfrage')return 'Dafür braucht es die neue sync.php auf deinem Webspace.';return /^http /.test(m)?'Der Webspace meldet einen Fehler.':srvFehlerText(m)}
async function aubPaketFoto(h,id,key){var z=await datZeile(h);if(!z)return null;var ct=new Uint8Array(z.ct),iv=new Uint8Array(z.iv);if(z.ct2){var b=await datBytes(h);iv=rnd(12);ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,b.b))}
  var k=TE.encode(JSON.stringify(await Sec.enc(key,JSON.stringify({h:h,k:z.k,l:(DAT.da.get(h)||{}).l||0,kl:datKl(h)?1:0})))+'\n'),u=new Uint8Array(k.length+12+ct.length);u.set(k);u.set(iv,k.length);u.set(ct,k.length+12);return {id:id,u:u}}
async function aubAuspacken(u,key){var i=u.indexOf(10),o=JSON.parse(await Sec.dec(key,JSON.parse(TD.decode(u.subarray(0,i)))));return {h:o.h,k:o.k,l:o.l,kl:o.kl?1:0,iv:u.slice(i+1,i+13),ct:u.slice(i+13).buffer}}
async function aubTeile(art,id,B){var CH=Math.max(5e5,Math.floor(AUB.TEIL)),n=Math.max(1,Math.ceil(B.length/CH)),h=await srvHash256(B),j=null;
  for(var i=0;i<n;i++)j=await aubSrv('a=sich-put&art='+art+'&id='+id+'&i='+i+'&n='+n+'&h='+h,B.subarray(i*CH,Math.min(B.length,(i+1)*CH)));if(!j||!j.fertig)throw new Error('unvollstaendig')}
async function aubSrv(q,body,json){for(var v=0;;v++){try{var r=await srvFetch(q,{method:body?'POST':'GET',body:body||undefined,headers:body?{'Content-Type':json?'application/json':'application/octet-stream'}:{},timeout:300000});return await r.json()}
  catch(e){if(v>=2||!srvKurzFehler(e)||!Auth.unlocked)throw e;await warteMs(1500*(v+1))}}}
function aubTeuer(){try{return !!(navigator.connection&&navigator.connection.type==='cellular')}catch(e){return false}}
async function aubWeb(list,hand){if(!srvBereit())throw aubFehler('server','Dafür braucht es einen eigenen Webspace mit der sync.php.');if(navigator.onLine===false)throw aubFehler('netz');
  if(!Sec.teamRaw)throw aubFehler('anmelden','Bitte abmelden und neu anmelden.');if(!EG.vb)try{await egStatusLaden(true)}catch(e){}AUB.TEIL=Math.min(3.5*1048576,egMaxBytes()-50000);
  var st=await aubSrv('a=sich-stand&fotos=1'),da={},H=bkVerweise(list),ID=await aubIds(Sec.teamRaw,H),B=TE.encode(await aubText(list,H.length));(st.fotos||[]).forEach(function(x){da[x]=1});
  /* zuerst die Daten: So ist das Wichtigste nach Sekunden draussen, auch wenn die Fotos beim ersten Mal lange dauern */
  var id=new Date().toISOString().replace(/[-:T]/g,'').slice(0,14)+'-'+aubHex(rnd(4)),lese=await aubLesecode(Sec.teamRaw);await aubTeile('d',id,B);
  var r=await aubSrv('a=sich-fertig',JSON.stringify({id:id,n:list.length,f:Array.from(ID.values()),lh:await srvHash256(TE.encode(lese)),k:codesRec()?[]:nfcSchloss()}),true);if(!r||!r.ok)throw new Error('unvollstaendig');
  aubMerke('w',{ok:Date.now(),bytes:B.length,f:0,err:''});
  var offen=H.filter(function(h){return !da[ID.get(h)]&&DAT.da.has(h)}),n=0,t0=Date.now(),warten=0;AUB.von=offen.length;AUB.n=0;
  if(offen.length&&!hand&&aubTeuer()&&offen.reduce(function(s,h){return s+(DAT.da.get(h).n||0)},0)>15e6){warten=offen.length;offen=[]}   /* viele Fotos nicht über das Mobilnetz */
  for(var i=0;i<offen.length&&Auth.unlocked&&Date.now()-t0<AUB.ZEIT;){var P=[],gr=0;
    while(i<offen.length){var p=await aubPaketFoto(offen[i],ID.get(offen[i]),Sec.key);if(!p){i++;continue}if(p.u.length>AUB.TEIL-4096){if(!P.length){await aubTeile('f',p.id,p.u);i++;n++;AUB.n=n;aubZeigen()}break}if(gr+p.u.length+26>AUB.TEIL)break;P.push(p);gr+=p.u.length+26;i++}
    if(P.length){var u=new Uint8Array(gr),o=0,v=new DataView(u.buffer);P.forEach(function(p){u.set(TE.encode(p.id),o);v.setUint32(o+22,p.u.length);u.set(p.u,o+26);o+=26+p.u.length});await aubSrv('a=sich-fotos&h='+await srvHash256(u),u);n+=P.length;AUB.n=n;aubZeigen()}
    await warteMs(0)}
  var fehlt=H.filter(function(h){return !da[ID.get(h)]&&!DAT.da.has(h)}).length,rest=warten||Math.max(0,offen.length-i);return {bytes:B.length,fotos:H.length-fehlt-rest,offen:rest,wlan:warten?1:0,weiter:rest?1:0,fehlt:fehlt}}

/* ---------- Ablauf ---------- */
function aubFaellig(z){var c=aubConf(),s=aubStand(z),j=Date.now();if(!c[z])return false;if(s.f&&j-(s.versuch||0)<AUB.WARTEN[Math.min(s.f,4)-1])return false;if(s.weiter)return !s.wlan||!aubTeuer()||j-(s.ok||0)>AUB.TAGE[c.takt]*864e5;return !s.ok||j-s.ok>=(AUB.TAGE[c.takt]||7)*864e5-3*36e5}
async function aubLauf(Z,hand){if(AUB.laeuft||!Auth.unlocked||!isAdmin()||!Z.length)return null;AUB.laeuft=true;AUB.am=Date.now();var E={},F={g:aubGeraet,w:aubWeb,m:aubMail};
  try{await bilFlush();await Local.flushAll();if(Local.offen.size)throw aubFehler('speichern','Auf diesem Gerät sind noch nicht gespeicherte Änderungen.');
    for(var i=0;i<Z.length&&Auth.unlocked;i++){var z=Z[i],list=allLive();AUB.ziel=z;AUB.n=AUB.von=0;aubMerke(z,{versuch:Date.now()});aubZeigen();
      try{var r=await F[z](list,hand);E[z]=r;aubMerke(z,Object.assign({ok:Date.now()},r,{f:0,err:'',code:'',seit:0,gemeldet:''}));markExport();
        lsSet('servicemappe.exbAt',String(Date.now()))}   /* das Extra-Backup alle zwei Monate ist damit auch erledigt */
      catch(e){if(!Auth.unlocked)break;console.warn('Automatisches Backup',z,e);var t=z==='w'?aubSrvText(e):e&&e.aub?(e.egCode==='netz'?'Keine Internetverbindung.':e.egText):/quota/i.test(String(e&&(e.name+e.message)))?'Auf diesem Gerät ist kein Platz mehr.':z==='g'?'Auf diesem Gerät liess sich die Datei nicht speichern. Ist genug Speicherplatz frei?':e&&e.egCode?egFehlerText(e):'Das hat nicht geklappt.',s=aubStand(z);
        E[z]={fehler:t,code:e&&e.egCode||String(e&&e.message||'')};aubMerke(z,{f:(s.f||0)+1,err:t,code:E[z].code,seit:s.seit||Date.now()})}}}
  catch(e){console.warn('Automatisches Backup',e);Z.forEach(function(z){if(!E[z])E[z]={fehler:e&&e.aub?e.egText:'Das hat nicht geklappt.'}})}
  finally{AUB.laeuft=false;AUB.ziel='';aubZeigen()}
  if(Auth.unlocked)aubMelden(E,hand);return E}
var AUB_NAME={g:'Auf diesem Gerät',m:'Per E-Mail',w:'Auf dem Webspace'};
/* Ohne Verbindung meldet sich die App erst, wenn das Backup einen Tag überfällig ist */
function aubStoerung(z){var s=aubStand(z),c=aubConf();if(!c[z]||!s.err)return '';if(/^(netz|http)/.test(s.code||'')||/Internetverbindung|nicht erreichbar/.test(s.err)){if(Date.now()-(s.seit||0)<864e5)return ''}return s.err}
function aubMelden(E,hand){var F=['g','m','w'].filter(function(z){return E[z]&&E[z].fehler&&(hand||aubStoerung(z))});
  if(!F.length){if(hand)toast('Backup fertig.');return}
  if(!hand)F=F.filter(function(z){var s=aubStand(z);return s.gemeldet!==s.err});if(!F.length)return;
  if(!hand&&(document.getElementById('scrim')||Date.now()-Auth.last<4000)){setTimeout(function(){if(Auth.unlocked&&!AUB.laeuft)aubMelden(E,false)},20000);return}
  F.forEach(function(z){aubMerke(z,{gemeldet:E[z].fehler})});
  openDialog('<h2>Backup nicht vollständig</h2>'+F.map(function(z){return '<div class="note warn" style="margin:0 0 10px"><b>'+AUB_NAME[z]+'</b><br><span>'+esc(E[z].fehler)+'</span></div>'}).join('')+'<p class="hint" style="margin:0">Die App versucht es später von selbst nochmals.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button><button class="btn" data-act="aub-zeig">Einstellungen</button><button class="btn primary" data-act="aub-jetzt" data-z="'+F.join('')+'">Nochmals versuchen</button></div>',{center:true})}
function aubPruefen(){try{if(AUB.laeuft||!Auth.unlocked||!isAdmin()||!aubAn()||lsGet('servicemappe.aubOff')==='1'||EXB.busy||!aubHat())return;var Z=['g','w','m'].filter(aubFaellig);if(!Z.length||Date.now()-AUB.am<120000)return;
    /* nicht mitten in der Arbeit; ist es stark überfällig, genügt eine kurze Pause */
    var ruhe=Date.now()-Auth.last,spaet=Z.some(function(z){var s=aubStand(z);return s.ok&&Date.now()-s.ok>AUB.TAGE[aubConf().takt]*864e5*1.5});if(ruhe<(spaet?8000:40000)||document.getElementById('scrim'))return;aubLauf(Z,false)}catch(e){console.warn(e)}}
if(typeof afterUnlock==='function'){var afterUnlockV233=afterUnlock;afterUnlock=async function(){var r=await afterUnlockV233.apply(this,arguments);try{if(!AUB.takt)AUB.takt=setInterval(aubPruefen,30000);setTimeout(aubHolenAuto,15000)}catch(e){}return r}}
var exbDueV233=exbDue;exbDue=function(){return !(aubConf().g&&aubStand('g').ok)&&exbDueV233.apply(this,arguments)};

/* ---------- Karte unter Admin › Daten & Archiv ---------- */
function aubStandHTML(z){var s=aubStand(z),h='';
  if(AUB.laeuft&&AUB.ziel===z)return '<p class="aubst"><span class="aubrad"></span><span>Läuft …</span>'+(AUB.von>3?' <span>Fotos und Dateien:</span> <span class="notr">'+AUB.n+' / '+AUB.von+'</span>':'')+'</p>';
  if(s.err)h+='<div class="note warn aubf"><span>'+esc(s.err)+'</span>'+(s.code==='konto'?' <button type="button" class="linkbtn inline" data-act="ek-einst">E-Mail einrichten</button>':s.code==='anfrage'||s.code==='server'?' <button type="button" class="linkbtn inline" data-act="aub-srv">Webspace einrichten</button>':' <button type="button" class="linkbtn inline" data-act="aub-jetzt" data-z="'+z+'">Nochmals versuchen</button>')+'</div>';
  if(s.ok)h+='<p class="aubst ok">'+I.check+'<span>Zuletzt:</span> <span class="notr">'+esc(fmtStamp(s.ok))+(s.bytes?' · '+ordGroesse(s.bytes):'')+'</span></p>';
  if(s.offen)h+='<p class="hint aubk">'+(s.wlan?'<span>Fotos, die noch folgen, sobald WLAN da ist:</span> ':'<span>Fotos, die noch folgen:</span> ')+'<span class="notr">'+s.offen+'</span></p>';
  if(s.gross)h+='<p class="hint aubk"><span>Zu gross für eine E-Mail und darum nicht dabei:</span> <span class="notr">'+s.gross+'</span></p>';
  return h}
function aubKarteHTML(){if(!isAdmin())return '';var c=aubConf(),L=dsKonten(),k=aubKonto(),srv=srvBereit(),geht=aubGeraetGeht();
  function wahl(z,ic,t,s,zu){return '<div class="aubz'+(c[z]?' an':'')+'"><label class="aubl"><span class="aubi">'+ic+'</span><span class="aubt"><b>'+t+'</b><small>'+s+'</small></span><input type="checkbox" data-aub="'+z+'"'+(c[z]?' checked':'')+'><i class="aubs"></i></label>'+(c[z]?'<div class="aubd">'+(zu||'')+aubStandHTML(z)+'</div>':'')+'</div>'}
  return '<div class="card" id="aubKarte"><h2>Automatisches Backup</h2><p class="hint" style="margin:0 0 12px">Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.</p>'+
    (geht?wahl('g',I.phone||I.tablet||I.download,'Auf diesem Gerät','Hilft, wenn die App gelöscht wird. Ist das Gerät weg, ist auch dieses Backup weg.',c.g?'<p class="hint aubk">'+(aubOrdner()?'<span>Ordner:</span> <span class="notr">'+esc(aubOrdner())+'</span>':'<span>Download-Ordner</span>')+'</p>':''):'')+
    wahl('m',I.mail,'Per E-Mail an mich selber','Alle Daten, dazu die Fotos verkleinert. Hilft auch, wenn das Gerät weg ist.',c.m&&k?'<div class="grid">'+(L.length>1?'<label class="fld"><span class="lab">Von</span><select id="aubVon">'+L.map(function(x){return '<option class="notr" value="'+esc(x.id)+'"'+(x.id===k.id?' selected':'')+'>'+esc(x.adresse)+'</option>'}).join('')+'</select></label>':'')+
      '<label class="fld"><span class="lab">An</span><input id="aubAdr" type="email" inputmode="email" autocapitalize="off" spellcheck="false" value="'+esc(aubAdresse())+'"></label></div>':'')+
    (!srv&&!c.w?'':wahl('w',I.upload,'Auf meinen Webspace','Alle Daten und Fotos in voller Grösse. Hilft auch, wenn das Gerät weg ist.',c.w&&srv?'<p class="hint aubk"><span class="notr">'+esc(srvConf().url.replace(/^https?:\/\//,''))+'</span></p>':''))+
    (aubAn()?'<div class="fld" style="margin-top:14px"><span class="lab">Wie oft?</span><div class="seg">'+[['t','Jeden Tag'],['w','Jede Woche'],['m','Jeden Monat']].map(function(x){return '<button type="button" data-act="aub-takt" data-v="'+x[0]+'" aria-pressed="'+(c.takt===x[0])+'">'+x[1]+'</button>'}).join('')+'</div></div>'+
      '<div class="actions" style="margin-top:14px"><button type="button" class="btn primary" data-act="aub-jetzt"'+(AUB.laeuft?' disabled':'')+'>'+(AUB.laeuft?'Läuft …':'Jetzt sichern')+'</button>'+(c.m&&aubStand('m').fotos?'<button type="button" class="btn" data-act="aub-alle">Alle Fotos nochmals mailen</button>':'')+'</div>'+
      '<p class="hint" style="margin:12px 0 0">Alles ist verschlüsselt. Zum Zurückholen brauchst du deinen Wiederherstellungscode: Bitte an einem sicheren Ort aufbewahren.</p>':'')+'</div>'}
function aubZeigen(){var k=document.getElementById('aubKarte');if(!k||AUB.warte)return;AUB.warte=setTimeout(function(){AUB.warte=0;var k=document.getElementById('aubKarte'),a=document.activeElement;if(!k||(a&&k.contains(a)&&/^(INPUT|SELECT)$/.test(a.tagName)&&a.type!=='checkbox'))return;
  var d=document.createElement('div');d.innerHTML=aubKarteHTML();var n=d.firstChild;if(!n)return;n.setAttribute('data-bo',k.getAttribute('data-bo')||'');k.replaceWith(n)},AUB.laeuft?400:30)}
(function(){var st=document.createElement('style');st.textContent='.aubz{border:1.5px solid var(--line);border-radius:18px;margin:0 0 10px;overflow:hidden;transition:border-color .2s}.aubz.an{border-color:var(--btn)}.aubl{display:flex;align-items:center;gap:14px;padding:14px 16px;cursor:pointer;position:relative}.aubi{flex:none;width:42px;height:42px;border-radius:50%;background:var(--surface-2);color:var(--ink-2);display:flex;align-items:center;justify-content:center}.aubi svg{width:21px;height:21px}.aubz.an .aubi{background:var(--accent-soft);color:var(--accent)}'+
  '.aubt{flex:1;min-width:0}.aubt b{display:block;font-weight:600;font-size:16.5px}.aubt small{display:block;color:var(--ink-2);font-size:14px;line-height:1.35;margin-top:2px}.aubl input{position:absolute;opacity:0;width:1px;height:1px}.aubs{flex:none;width:30px;height:30px;border-radius:50%;border:2px solid var(--line-strong);position:relative;transition:background .2s,border-color .2s}.aubl input:checked~.aubs{background:var(--btn);border-color:var(--btn)}.aubl input:checked~.aubs::after{content:"";position:absolute;left:9.5px;top:5px;width:6px;height:11px;border:solid var(--btn-ink);border-width:0 2.6px 2.6px 0;transform:rotate(45deg)}.aubl input:focus-visible~.aubs{outline:3px solid var(--accent);outline-offset:2px}'+
  '.aubd{padding:0 16px 14px;margin-inline-start:56px}.aubd .fld{margin-top:0;margin-bottom:10px}.aubk{margin:0 0 6px;overflow-wrap:anywhere}.aubst{display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin:4px 0;font-size:15px}.aubst svg{width:18px;height:18px;color:var(--ok);margin-inline-end:4px}.aubf{margin:4px 0 8px}.aubrad{width:16px;height:16px;border-radius:50%;border:2.5px solid var(--line-strong);border-top-color:var(--accent);animation:spin .9s linear infinite;margin-inline-end:6px}@media (max-width:520px){.aubd{margin-inline-start:0}}';document.head.appendChild(st)})();
if(typeof admTilesHTML==='function'){var admTilesHTMLV233=admTilesHTML;admTilesHTML=function(head,T){try{if(isAdmin()&&Array.isArray(T))T=T.map(function(x){return x.id==='daten'&&typeof x.html==='string'&&x.html.indexOf('id="aubKarte"')<0?Object.assign({},x,{html:aubKarteHTML()+x.html}):x})}catch(e){console.warn(e)}return admTilesHTMLV233.call(this,head,T)}}
function aubHin(){if(document.getElementById('scrim'))closeDialog();navTo('admin',{admSub:'daten',admDir:'dat'});setTimeout(function(){var k=document.getElementById('aubKarte');if(k)k.scrollIntoView({block:'start'})},120)}
/* Beim ersten Kreuz einmal prüfen, dass der Wiederherstellungscode stimmt: Ohne ihn hilft kein Backup */
function aubEinschalten(z){var dann=function(){NFB.gefragt=false;aubCheck(z)};if(nfBereit()||(!codesRec()&&bkcOk())){aubCheck(z);return}if(codesRec()||!nfcBereit())nfEinrichtenDialog(dann);else bkcDialog(dann)}
function aubCheck(z){if(!nfBereit()&&!nfcBereit()){toast('Zuerst den Wiederherstellungscode einrichten.');return}
  if(z==='m'&&!aubKonto()){aubFrage('E-Mail','Dafür braucht es ein angemeldetes E-Mail-Konto.','ek-einst','E-Mail einrichten');return}if(z==='w'&&!srvBereit()){aubFrage('Webspace','Dafür braucht es einen eigenen Webspace mit der sync.php.','aub-srv','Webspace einrichten');return}
  var x={};x[z]=1;aubSetze(x);aubMerke(z,{ok:0,f:0,err:'',weiter:0});try{audit('Automatisches Backup eingeschaltet: '+{g:'Gerät',m:'E-Mail',w:'Webspace'}[z])}catch(e){}stay();setTimeout(function(){aubLauf([z],true)},250)}
function aubFrage(h,t,act,btn){openDialog('<h2>'+h+'</h2><p>'+t+'</p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="'+act+'">'+btn+'</button></div>',{center:true})}
document.addEventListener('change',async function(ev){var t=ev.target;if(!t||!Auth.unlocked||!isAdmin())return;
  if(t.dataset&&t.dataset.aub){var z=t.dataset.aub;if(t.checked){t.checked=false;aubEinschalten(z)}else{var x={};x[z]=0;aubSetze(x);try{audit('Automatisches Backup ausgeschaltet: '+{g:'Gerät',m:'E-Mail',w:'Webspace'}[z])}catch(e){}stay()}return}
  if(t.id==='aubVon'){aubSetze({konto:t.value});aubMerke('m',{max:0,err:'',f:0});stay();return}
  if(t.id==='aubAdr'){var a=t.value.trim();if(!validEmail(a)){toast('Die E-Mail-Adresse ist ungültig.');t.value=aubAdresse();return}if(a.toLowerCase()===aubAdresse().toLowerCase())return;aubSetze({adr:a});await aubFotosNeu();toast('Gespeichert');stay()}});
/* andere Adresse oder auf Wunsch: alle Fotos nochmals */
async function aubFotosNeu(){await datMerkenViele(Array.from(DAT.da.keys()).filter(function(h){return DAT.da.get(h).bm}),{bm:0});aubMerke('m',{fotos:0,gross:0,weiter:0,ok:0,offen:0})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="aub-"]');if(!b||b.disabled||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();var a=b.dataset.act,c=aubConf();
  if(a==='aub-zeig')aubHin();
  else if(a==='aub-srv'){if(document.getElementById('scrim'))closeDialog();navTo('admin',{admSub:'geraete'});setTimeout(function(){var k=document.getElementById('srvCard');if(k)k.scrollIntoView({block:'start'})},150)}
  else if(!isAdmin())return;
  else if(a==='aub-takt'){aubSetze({takt:b.dataset.v});stay()}
  else if(a==='aub-jetzt'){var Z=(b.dataset.z?b.dataset.z.split(''):['g','w','m']).filter(function(z){return c[z]});if(b.closest('#scrim'))closeDialog();if(!aubHat()){toast('Es gibt noch nichts zu sichern.');return}aubLauf(Z,true)}
  else if(a==='aub-alle')confirmDialog('Alle Fotos nochmals mailen?','Zum Beispiel, wenn du die E-Mails mit den Fotos gelöscht hast. Es können viele E-Mails werden.','Senden',function(){aubFotosNeu().then(function(){aubLauf(['m'],true)})})},true);

/* ---------- Hinweise: Startseite, Erinnerung, «Noch einrichten» ---------- */
ADM_NOTIF.push(function(){if(!isAdmin())return [];var T={g:'Automatisches Backup auf diesem Gerät hat nicht geklappt',m:'Automatisches Backup per E-Mail hat nicht geklappt',w:'Automatisches Backup auf den Webspace hat nicht geklappt'};
  return ['g','m','w'].filter(aubStoerung).map(function(z){return {lvl:'rot',t:T[z],act:'aub-zeig',btn:'Ansehen'}})});
var backupDialogV233=backupDialog;backupDialog=function(grund){var r=backupDialogV233.apply(this,arguments);try{if(grund==='export'&&isAdmin()&&!aubAn()){var f=document.querySelector('#scrim .foot');if(f)f.insertAdjacentHTML('beforebegin','<p class="aubauto"><button type="button" class="btn" data-act="aub-zeig">'+I.check+'Von jetzt an automatisch</button></p>')}}catch(e){}return r};
var einrListeV233=einrListe;einrListe=function(){var L=einrListeV233.apply(this,arguments);try{var w=einrStand().weg||{};L=L.filter(function(x){return x.k!=='backup'&&!(x.k==='extra'&&aubConf().g)});
    if(Auth.user&&isAdmin()&&!isLehrling()&&!aubAn()&&!w.autobk&&(isPrimary()||pseudoP1()))L.push({k:'autobk',ic:'download',t:'Automatisches Backup einschalten',s:'Damit deine Daten sicher sind, wenn das Gerät kaputt oder verloren geht.'})}catch(e){}return L};
var einrGehenV233=einrGehen;einrGehen=function(k){if(k==='autobk'||k==='backup'){aubHin();return}return einrGehenV233.apply(this,arguments)};
/* Der Posteingang der App zeigt die eigenen Backup-E-Mails nicht */
function aubEigeneMail(betreff){return String(betreff||'').indexOf(AUB_BETREFF)===0}

/* ---------- Zurückholen: mehrere Dateien, Fotos aus E-Mails, eigener Webspace ---------- */
BK.mehr=[];
/* Datei vom Webspace von Hand geholt: Die erste Zeile ist die PHP-Sperre */
var bkTextV233=bkText;
bkText=async function(f){if((await f.slice(0,5).text())==='<?php'){var a=(await f.slice(0,300).text()).indexOf('\n');if(a>0){var g=f.slice(a+1),t=await bkTextV233(g);if(BK.ab.has(g))BK.ab.set(f,BK.ab.get(g)+a+1);return t}}return bkTextV233(f)};
async function bkKopf(f){try{var d=JSON.parse(await bkText(f));return d&&d.app==='servicemappe'&&d.backup===1?d:null}catch(e){return null}}
/* aus der Auswahl: das neuste Backup und alle Foto-Dateien */
async function bkSortieren(F){var D=[],P=[];for(var i=0;i<F.length;i++){var d=await bkKopf(F[i]);if(!d)continue;if(d.nurfotos)P.push({f:F[i],soll:d.dateien});else D.push({f:F[i],d:d})}
  D.sort(function(a,b){return String(b.d.exportedAt||'')<String(a.d.exportedAt||'')?-1:1});return {haupt:D[0]||null,alte:D.slice(1),fotos:P}}
var updPickV233=updPick;
updPick=async function(kind,inp){var F=[].slice.call(inp.files||[]),err=$('#updErr');BK.mehr=[];if(!F.length)return updPickV233.apply(this,arguments);
  var S1=await bkSortieren(F);if(!S1.haupt&&S1.fotos.length){if(err)err.textContent='Das sind nur Fotos. Bitte auch die Datei mit den Daten wählen (Backup-Daten_….json).';inp.value='';return}
  var r=await updPickV233.call(this,kind,S1.haupt?{files:[S1.haupt.f],set value(v){inp.value=v}}:inp);
  if(UPD.rc&&S1.haupt){BK.mehr=S1.fotos;var n=S1.fotos.reduce(function(s,x){return s+(+x.soll||0)},0),d=S1.haupt.d,info=$('#updBkInfo');
    if(info&&S1.fotos.length)info.insertAdjacentHTML('beforeend','<br><span class="updok">✓ <span>Fotos und Dateien:</span> <span class="notr">'+n+'</span></span>');
    else if(info&&d.extern&&!BK.ab.has(S1.haupt.f))info.insertAdjacentHTML('beforeend','<br><span>Die Fotos sind in eigenen Dateien «Backup-Fotos_….json». Du kannst sie gleich dazu wählen oder später einpflegen.</span>');
    if(info&&S1.alte.length)info.insertAdjacentHTML('beforeend','<br><span>Es gilt das neuste der gewählten Backups.</span>')}
  return r};
var nfRestoreV233=nfRestore;
nfRestore=async function(p){var M=BK.mehr;BK.mehr=[];var r=await nfRestoreV233.apply(this,arguments);
  for(var i=0;i<M.length;i++){try{await bkDateienLesen(M[i].f,M[i].soll)}catch(e){console.warn('Fotos',e)}}try{localStorage.setItem('servicemappe.aubNach','1')}catch(e){}return r};
/* Einpflegen auf einem Gerät des Teams: Fotos aus E-Mails, auch mehrere Dateien */
var importFileV233=importFile;
importFile=function(f){if(!f||typeof f.slice!=='function')return importFileV233.apply(this,arguments);var args=arguments,self=this;
  bkKopf(f).then(async function(d){if(!d||!d.nurfotos){importFileV233.apply(self,args);return}await aubFotosEinlesen([{f:f,soll:d.dateien}])}).catch(function(e){console.warn(e);importFileV233.apply(self,args)})};
async function aubFotosEinlesen(P){openDialog('<h2>Backup einpflegen</h2><p id="texP">Fotos und Dateien werden gelesen …</p>',{modal:true});var n=0,falsch=false,voll=false;
  for(var i=0;i<P.length;i++){try{var e=await bkDateienLesen(P[i].f,P[i].soll,true);n+=e.n}catch(x){if(/quota/i.test(String(x&&(x.name+x.message)))){voll=true;break}falsch=true}}
  closeDialog();if(voll)toast('Der Speicher dieses Geräts ist voll. Es wurden nicht alle Fotos übernommen.');else if(!n&&falsch)toast('Diese Fotos gehören zu einem anderen Team.');else{toast('Fotos und Dateien übernommen: '+n);await abgFehltSuchen();try{stay()}catch(e){}}}
(function(){var i=document.getElementById('importFile');if(i)i.multiple=true;document.addEventListener('change',function(ev){var i=ev.target;if(!i||i.id!=='importFile')return;var F=[].slice.call(i.files||[]);if(F.length<2)return;ev.stopPropagation();ev.stopImmediatePropagation();
  bkSortieren(F).then(async function(S1){if(S1.fotos.length)await aubFotosEinlesen(S1.fotos);if(S1.haupt)importFileV233(S1.haupt.f);else if(!S1.fotos.length)toast('Diese Datei ist kein Backup dieser App.')})},true)})();

/* ---------- Vom Webspace auf ein neues Gerät ---------- */
var WBH=null;
function wbAdressen(u){u=String(u||'').trim().replace(/\/+$/,'');if(!u)return [];if(!/^https?:\/\//i.test(u))u='https://'+u;if(/\.php$/i.test(u))return [u];return [u+'/app/sync.php',u+'/sync.php',u+'/davidsapp/sync.php']}
async function wbRuf(url,q,o){o=o||{};var c=typeof AbortController!=='undefined'?new AbortController():null,t=c?setTimeout(function(){c.abort()},o.timeout||60000):0;
  try{var h={'X-Dev':Dev.id()};if(o.lese)h['X-Sicherung']=o.lese;if(o.body)h['Content-Type']='application/json';var r=await fetch(url+'?'+q,{method:o.body?'POST':'GET',body:o.body,headers:h,cache:'no-store',signal:c?c.signal:undefined});
    if(!r.ok){var j=null;try{j=await r.json()}catch(e){}throw new Error(j&&j.code||'http '+r.status)}return r}finally{if(t)clearTimeout(t)}}
/* {url, raw, d: Kopf mit allen Daten} oder Fehler mit verständlichem Text */
async function wbHolen(adresse,code,zeig){var A=wbAdressen(adresse),url='',k=null,netz=0;if(!A.length)throw aubFehler('adr','Bitte die Adresse deiner Webseite eingeben.');
  for(var i=0;i<A.length&&!k;i++){if(!srvUrlOk(A[i]))throw aubFehler('adr','Die Adresse muss mit https:// beginnen.');try{var j=await (await wbRuf(A[i],'a=sich-schloss',{timeout:20000})).json();if(j&&j.k){k=j.k;url=A[i]}}catch(e){if(srvKurzFehler(e)&&!/^http/.test(e.message))netz++;else if(/^(keins|einrichten|zugang|anfrage)$/.test(e.message))url=url||A[i]}}
  if(!k)throw aubFehler('keins',netz===A.length?'Der Webspace ist nicht erreichbar. Stimmt die Adresse?':'Unter dieser Adresse liegt kein Backup. Die ganze Adresse der sync.php eingeben, zum Beispiel www.meine-firma.ch/app/sync.php.');
  var raw=await nfcAuf(k,code);if(!raw)throw aubFehler('code','Der Code stimmt nicht. Es gilt der Code, der beim letzten Backup gültig war.');
  var lese=await aubLesecode(raw),st=await (await wbRuf(url,'a=sich-stand',{lese:lese})).json(),S1=(st.staende||[])[0];if(!S1)throw aubFehler('keins','Auf diesem Webspace liegt kein Backup.');
  var T=[],ab=0;while(ab<S1.groesse){var u=await (await wbRuf(url,'a=sich-get&art=d&id='+S1.id+'&ab='+ab,{lese:lese,timeout:300000})).arrayBuffer();if(!u.byteLength)break;T.push(u);ab+=u.byteLength;if(zeig)zeig(ab,S1.groesse)}
  if(ab!==S1.groesse)throw aubFehler('netz','Das Backup kam nicht vollständig an. Bitte nochmals versuchen.');
  return {url:url,raw:raw,am:S1.am*1000,d:JSON.parse(await new Blob(T).text())}}
/* Fotos, die auf diesem Gerät fehlen oder nur verkleinert da sind, vom Webspace nachladen (nach dem Anmelden, im Hintergrund) */
async function aubNachladen(){if(!srvBereit()||!Sec.teamRaw||!DAT.an||AUB.holt)return 0;var F=Array.from(new Set(Object.keys(DAT.fehlt).filter(function(h){return !DAT.da.has(h)}).concat(Array.from(DAT.da.values()).filter(function(m){return m.kl}).map(function(m){return m.h}))));if(!F.length)return 0;
  AUB.holt=true;var n=0;try{var st=await aubSrv('a=sich-stand&fotos=1'),da={},ID=await aubIds(Sec.teamRaw,F),zu=new Map();(st.fotos||[]).forEach(function(x){da[x]=1});ID.forEach(function(id,h){if(da[id])zu.set(id,h)});var W=Array.from(zu.keys());
    while(W.length&&Auth.unlocked){var u=new Uint8Array(await (await srvFetch('a=sich-holen',{method:'POST',body:JSON.stringify({h:W.slice(0,300)}),headers:{'Content-Type':'application/json'},timeout:300000})).arrayBuffer()),v=new DataView(u.buffer),o=0,H={};
      if(!u.length){var id=W.shift(),T=[],ab=0,g=1;while(ab<g){var r=await srvFetch('a=sich-get&art=f&id='+id+'&ab='+ab,{timeout:300000});g=+r.headers.get('X-Groesse')||0;var x=await r.arrayBuffer();if(!x.byteLength)break;T.push(x);ab+=x.byteLength}
        if(g&&ab===g&&await aubEinlagern(new Uint8Array(await new Blob(T).arrayBuffer()),zu.get(id)))n++;continue}
      while(o<u.length){var i2=TD.decode(u.subarray(o,o+22)),l=v.getUint32(o+22);H[i2]=1;if(await aubEinlagern(u.slice(o+26,o+26+l),zu.get(i2)))n++;o+=26+l}W=W.filter(function(x){return !H[x]});if(!Object.keys(H).length)break}}
  catch(e){console.warn('Fotos vom Webspace',e)}finally{AUB.holt=false}
  if(n){KOD.planen();try{if(!document.getElementById('scrim')&&srvRuhig())stay()}catch(e){}}return n}
async function aubEinlagern(u,h){try{var z=await aubAuspacken(u,Sec.key);if(z.h!==h||(DAT.da.has(h)&&(z.kl||!datKl(h))))return false;var b=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:z.iv},Sec.key,z.ct)),m={h:h,n:b.length,l:+z.l||0,s:LF.nr(),t:Date.now()};if(z.kl)m.kl=1;
    await DAT.lauf(function(idb){return dbSchreiben(idb,['d','m'],function(tx){tx.objectStore('d').put({h:h,k:z.k,iv:z.iv,ct:z.ct});tx.objectStore('m').put(m)})});DAT.da.set(h,m);delete DAT.fehlt[h];DAT.merk.delete(h);var alt=DAT.url.get(h);if(alt)DAT.url.delete(h);return true}catch(e){console.warn('Foto vom Webspace',e);return false}}
async function aubHolenAuto(){if(!Auth.unlocked)return;var nach=lsGet('servicemappe.aubNach')==='1';if(!nach&&Date.now()-(+lsGet('servicemappe.aubHolAt')||0)<6*36e5)return;
  try{if(nach)await abgFehltSuchen();var offen=Object.keys(DAT.fehlt).length+Array.from(DAT.da.values()).filter(function(m){return m.kl}).length;if(!offen){if(nach)localStorage.removeItem('servicemappe.aubNach');return}if(aubTeuer()&&!nach)return;lsSet('servicemappe.aubHolAt',String(Date.now()));
    if(srvBereit())await aubNachladen();if(!nach||!Auth.unlocked)return;localStorage.removeItem('servicemappe.aubNach');await abgFehltSuchen();var f=Object.keys(DAT.fehlt).length;if(!f||!isAdmin())return;
    (function zeig(n){if(!Auth.unlocked)return;if(document.getElementById('scrim')){if(n<60)setTimeout(function(){zeig(n+1)},3000);return}
      openDialog('<h2>Wiederhergestellt</h2><p>Kunden, Aufträge und Rechnungen sind vollständig.</p><p><b>Fotos und Dateien, die noch fehlen:</b> <span class="notr">'+f+'</span></p><p class="hint">Sind sie in E-Mails: die Dateien «Backup-Fotos_….json» speichern und mit «Backup einpflegen» übernehmen, auch mehrere auf einmal. Hat ein anderes Gerät die Fotos noch, kommen sie mit dem nächsten Abgleich.</p><div class="foot"><button class="btn" data-act="dlg-close">Später</button><button class="btn primary" data-act="import">Backup einpflegen</button></div>',{center:true})})(0)}catch(e){console.warn(e)}}
/* Startseite: Datei wählen oder vom Webspace holen */
var lockUpdateHTMLV233=lockUpdateHTML;
lockUpdateHTML=function(){var h=lockUpdateHTMLV233.apply(this,arguments);
  h=h.replace('<input id="updBk" type="file" accept="application/json,.json">','<input id="updBk" type="file" accept="application/json,.json" multiple>').replace('<li>die Datei Backup_….json</li>','<li>die Datei Backup….json oder dein Backup auf dem eigenen Webspace</li>');
  var i=h.indexOf('<span class="fhint" id="updBkInfo">'),j=h.indexOf('</div></div>',i);if(i<0||j<0)return h;
  return h.slice(0,j)+'</div><p class="wbo"><span>oder</span></p><div class="fld"><button type="button" class="btn wide" data-act="wb-auf" aria-expanded="'+!!WBH+'">'+I.upload.replace('<svg','<svg style="transform:rotate(180deg)"')+'Vom eigenen Webspace holen</button>'+
    '<div id="wbFeld"'+(WBH?'':' hidden')+' style="margin-top:12px"><label class="lab" for="wbAdr">Adresse deiner Webseite</label><input id="wbAdr" type="url" inputmode="url" autocapitalize="off" autocomplete="url" spellcheck="false" placeholder="www.meine-firma.ch" value="'+esc(WBH&&WBH.adr||'')+'"><span class="fhint">Danach unten den Code eingeben und auf «Wiederherstellen» tippen.</span></div>'+h.slice(j)};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="wb-auf"]');if(!b)return;ev.preventDefault();ev.stopPropagation();var f=document.getElementById('wbFeld');if(!f)return;f.hidden=!f.hidden;b.setAttribute('aria-expanded',String(!f.hidden));WBH=f.hidden?null:{adr:''};
  if(!f.hidden){UPD.rc=null;BK.mehr=[];BK.datei=null;var i=$('#updBkInfo'),e=$('#updErr'),g=$('#updBk');if(i)i.innerHTML='';if(e)e.textContent='';if(g)g.value='';CODE_FELDER.updRc={z:false,m:20};var l=$('#updRcLab'),c=$('#updRc');if(l)l.textContent=UPD_LAB.code;var hi=$('#updRcHint');if(hi)hi.textContent='Die App hat ihn beim Einrichten der Firma gezeigt. Es gilt der neueste Code.';if(c){c.setAttribute('inputmode','text');c.placeholder='XXXX-XXXX-XXXX-XXXX-XXXX'}var a=$('#wbAdr');if(a)a.focus()}},true);
var updGoV233=updGo;
updGo=async function(){var a=$('#wbAdr'),f=$('#wbFeld');if(!a||!f||f.hidden||UPD.rc)return updGoV233.apply(this,arguments);
  var err=$('#updErr'),btn=$('#lockBtn'),v=String(($('#updRc')||{}).value||'').toUpperCase().replace(/[^A-Z0-9]/g,''),t0=btn?btn.innerHTML:'';WBH={adr:a.value.trim()};if(err)err.textContent='';
  if(!WBH.adr){if(err)err.textContent='Bitte die Adresse deiner Webseite eingeben.';return}if(v.length<20){if(err)err.textContent='Bitte den Wiederherstellungscode eingeben (20 Zeichen).';return}
  if(btn){btn.disabled=true;btn.innerHTML='<span>Backup wird geholt …</span>'}
  try{var r=await wbHolen(WBH.adr,v,function(n,g){if(btn&&g>2e6)btn.innerHTML='<span>Backup wird geholt …</span> <span class="notr">'+Math.round(n*100/g)+' %</span>'});UPD.rc={data:null,nc:r.d,name:'Webspace',kombi:true};BK.datei=null;BK.mehr=[]}
  catch(e){if(err)err.textContent=e&&e.aub?e.egText:'Das hat nicht geklappt. Bitte Internetverbindung und Adresse prüfen.';if(btn){btn.disabled=false;btn.innerHTML=t0}return}
  if(btn){btn.disabled=false;btn.innerHTML=t0}WBH=null;return updGoV233.apply(this,arguments)};

