/* ---------- Extra-Backup alle 2 Monate (Gerät 1 und Gerät 2) ----------
   Unabhängig vom Wochen-Backup (Backup_….json): eigener Zeitgeber, eigener Dateiname Datensicherung-Extra_G1_… bzw. Datensicherung-Extra_G2_…, nie überschrieben.
   Ein Browser kann nicht im Hintergrund arbeiten. «Automatisch» heisst deshalb: Beim Öffnen der App (und danach alle 5 Minuten, solange sie offen ist)
   prüft das Gerät, ob das letzte Extra-Backup mindestens 2 Monate her ist, und erstellt die Datei dann von selbst im Download-Ordner.
   Inhalt wie Backup_….json: lässt sich mit «Backup einpflegen» zurückspielen. Schalter nur für Prüfläufe: localStorage «servicemappe.exbOff» = 1. */
var EXB={busy:false,last:null};
function exbSlot(){var id=Dev.id();if(primaryId()===id)return 1;if(maxAdminDevices()>=2&&primaryId2()===id)return 2;return 0}
function exbAt(){return +lsGet('servicemappe.exbAt')||0}
function exbNextAt(){var l=exbAt();if(!l)return 0;var d=new Date(l),tag=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+2);d.setDate(Math.min(tag,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return d.getTime()}
function exbDue(){return exbSlot()>0&&Date.now()>=exbNextAt()}
function exbName(slot,t){return fnJoin('Backup-Extra','G'+slot,fnS(t))+'.json'}
function exbInfoHTML(){
  var sl=exbSlot();
  if(!primaryId())return '';
  if(!sl)return '<p class="hint" style="margin:10px 0 0">Das Extra-Backup machen nur Gerät 1 und Gerät 2.'+qh('Das automatische Extra-Backup (alle 2 Monate, Backup-Extra_….json) erstellen Gerät 1 und Gerät 2. Dieses Gerät gehört nicht dazu.')+'</p>';
  var l=exbAt(),nx=exbNextAt();
  return '<div class="note" style="margin:10px 0 0"><b>Extra-Backup (Gerät '+sl+')</b><br>Wird alle 2 Monate beim Öffnen der App automatisch erstellt, unabhängig vom Wochen-Backup. Zuletzt: '+(l?esc(fmtStamp(l))+(lsGet('servicemappe.exbName')?' · '+esc(lsGet('servicemappe.exbName')):''):'noch nie')+'. Nächstes: '+(nx?'ab '+esc(fmtDate(isoOf(nx))):'beim nächsten Öffnen')+'.'+
    (isAdmin()?'<br><button class="linkbtn inline" data-act="exb-now" style="margin:6px 0 0">Jetzt ein Extra-Backup erstellen</button>':'')+'</div>'}
async function exbRun(auto){
  if(EXB.busy||!Auth.unlocked)return false;
  var sl=exbSlot();if(!sl){if(!auto)toast('Dieses Gerät ist weder Gerät 1 noch Gerät 2.');return false}
  EXB.busy=true;
  try{
    await bilFlush();var list=allLive();
    if(!list.length){if(!auto)toast('Keine Daten zum Sichern.');return false}
    var now=Date.now(),name=exbName(sl,now),payload=await kombiPayload(list);
    var ok=await saveFile(name,payload,'application/json');
    if(!ok){lsSet('servicemappe.exbTry',String(now));if(auto)toast('Das Extra-Backup konnte nicht gespeichert werden. Es wird später nochmals versucht.');return false}
    lsSet('servicemappe.exbAt',String(now));lsSet('servicemappe.exbName',name);lsSet('servicemappe.exbTry','0');
    try{audit('Extra-Backup erstellt: '+name+' ('+list.length+' Datensätze)')}catch(e){}
    EXB.last={name:name,payload:payload,n:list.length,at:now};
    setTimeout(function(){if(EXB.last&&EXB.last.at===now)EXB.last.payload=null},600000);
    if(isAdmin()){lsSet('servicemappe.exbPending','0');exbDoneDialog()}
    else{lsSet('servicemappe.exbPending','1');try{toast('Extra-Backup erstellt: '+name)}catch(e){}}   /* der Admin wird beim nächsten Öffnen einmal daran erinnert, die Datei zu kopieren */
    return true;
  }catch(e){console.error(e);try{toast('Das Extra-Backup ist fehlgeschlagen.')}catch(x){}return false}
  finally{EXB.busy=false}
}
function exbPendingDialog(){var nm=lsGet('servicemappe.exbName')||'';
  openDialog('<h2>Extra-Backup erstellt</h2><p>Dieses Gerät hat am '+esc(fmtStamp(exbAt()))+' automatisch ein Extra-Backup erstellt'+(nm?': <b>'+esc(nm)+'</b>':'')+'. Die Datei liegt im Download-Ordner.</p>'+
    '<p>Bitte <b>jetzt an einen anderen Ort kopieren</b> (USB-Stick, Netzlaufwerk). Nur dann übersteht sie auch den Ausfall dieses Geräts.</p>'+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">OK</button></div>',{center:true})}
function exbDoneDialog(){var x=EXB.last;if(!x)return;
  openDialog('<h2>Extra-Backup erstellt</h2><p>Die Datei <b>'+esc(x.name)+'</b> ('+ordGroesse((x.payload&&x.payload.size)||0)+', '+x.n+' Datensätze) wurde im Download-Ordner abgelegt.</p>'+
    '<p>Bitte <b>jetzt an einen anderen Ort kopieren</b> (USB-Stick, Netzlaufwerk). Nur dann übersteht sie auch den Ausfall dieses Geräts. Zurückgespielt wird sie wie ein normales Backup mit «Backup einpflegen».</p>'+
    '<p class="hint">Das nächste Extra-Backup erstellt dieses Gerät ab '+esc(fmtDate(isoOf(exbNextAt())))+' selbst. Es ist unabhängig vom Wochen-Backup.</p>'+
    '<div class="foot"><button class="btn" data-act="exb-again">Nochmals speichern</button><button class="btn primary" data-act="dlg-close">OK</button></div>',{center:true})}
async function exbAgain(){var x=EXB.last;if(!x){toast('Das Extra-Backup ist nicht mehr im Speicher. Jetzt ein Extra-Backup erstellen: Admin › Daten & Archiv.');return}
  var p=x.payload;if(!p){await bilFlush();p=await kombiPayload(allLive())}
  if(await saveFile(x.name,p,'application/json'))toast('Gespeichert: '+x.name)}
/* Prüfung beim Öffnen (first) und danach alle 5 Minuten */
function exbCheck(first){
  try{
    if(!Auth.unlocked||EXB.busy||lsGet('servicemappe.exbOff')==='1')return;
    if(isAdmin()&&lsGet('servicemappe.exbPending')==='1'&&!$('#scrim')){lsSet('servicemappe.exbPending','0');exbPendingDialog();return}   /* Hinweis nachholen: das Extra-Backup entstand in der Sitzung einer anderen Person */
    if(!exbDue())return;
    var tr=+lsGet('servicemappe.exbTry')||0;if(tr&&Date.now()-tr<6*3600000)return;                 /* nach einem Fehlschlag frühestens in 6 Stunden wieder */
    if($('#scrim'))return;                                                                      /* nicht über einen offenen Dialog */
    if(!first&&Date.now()-Auth.last<60000)return;                                               /* später nur, wenn gerade niemand tippt */
    if(!recs('kunde').length&&!recs('auftrag').length&&!recs('einsatz').length)return;          /* erst wenn es etwas zu sichern gibt */
    exbRun(true);
  }catch(e){console.error(e)}
}
function daysSince(t){return t?Math.floor((Date.now()-t)/86400000):9999}
/* Wie viele Tage seit dem letzten Abgleich mit dem Hauptgerät (für Nicht-Hauptgeräte) */
function daysSincePrimarySync(){var ids=primaryIds();if(!ids.length)return 9999;var sl=SyncLog.get(),best=0;ids.forEach(function(id){var e=sl[id];if(e){var t=Math.max(e.rx||0,e.tx||0);if(t>best)best=t}});return best?daysSince(best):9999}
/* Erinnerung: 1x pro Woche. Auf dem Hauptgerät sichern; sonst mit dem Hauptgerät abgleichen. */
function backupReminder(){
  if(!Auth.unlocked)return;
  if(!recs('kunde').length&&!recs('auftrag').length&&!recs('einsatz').length)return;   /* erst wenn es Daten zu sichern gibt */
  var pid=primaryId(),heute=isoOf(Date.now());
  if(lsGet('servicemappe.remindDay')===heute)return;   /* höchstens 1x pro Tag */
  var zeigen=false,grund='';
  if(!pid&&!pseudoP1()){ /* Ohne bekanntes Hauptgerät keine Meldung: ein Gerät kann das von sich aus nicht sicher wissen */ }
  else if(isPrimary()){ if(daysSince(lastExportAt())>=bkFrist()){zeigen=true;grund='export'} }
  else { if(!abOhne()&&daysSincePrimarySync()>=7){zeigen=true;grund='sync'} }
  if(!zeigen)return;
  lsSet('servicemappe.remindDay',heute);
  (function warten(){setTimeout(function(){if(!Auth.unlocked)return;if(document.getElementById('scrim')){warten();return}backupDialog(grund)},800)})();
}
function backupDialog(grund){
  var pn=primaryName(),pid=primaryId(),body;
  if(grund==='export'){body='<p><b>Dieses Gerät ist das Hauptgerät (Gerät 1).</b> '+(lastExportAt()?'Das letzte Backup ist über eine Woche her. Bitte jetzt „Backup erstellen“ (Backup_….json) und sicher ablegen.':'Auf diesem Gerät wurde noch kein Backup erstellt. Bitte jetzt „Backup erstellen“ (Backup_….json) und sicher ablegen.')+'</p>';}
  else{var _l=SyncLog.list(),_last=_l.length?'Zuletzt abgeglichen mit „'+esc(_l[0].name)+'“ am '+esc(fmtStamp(_l[0].last))+'. ':'';
    body='<p><b>Seit über einer Woche kein Abgleich mit dem Hauptgerät'+(pn?' „'+esc(pn)+'“':' (Gerät 1)')+'.</b></p><p>'+_last+'Ein Abgleich mit einem anderen Gerät zählt dafür nicht — bitte mit dem Hauptgerät'+(pn?' „'+esc(pn)+'“':' (Gerät 1)')+' abgleichen, damit alles gesichert ist.</p>';}
  openDialog('<h2>⚠ Backup</h2>'+body+'<p class="hint">Abgleich und Backup enthalten alle Daten.'+qh('Abgleich und Backup umfassen alle Daten, auch Zeiterfassung, Spesen, Benutzer, Einstellungen und Admin-Entscheide.')+'</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Später</button>'+
    (grund==='sync'?'<button class="btn" data-act="sync">'+I.sync+'Abgleichen</button>':'')+
    (isAdmin()?'<button class="btn primary" data-act="backup-now">'+I.json+'Backup erstellen</button>':'')+'</div>',{center:true,modal:true});
}
function syncSummary(){
  var l=SyncLog.list(),p=Sync.pending();
  if(!l.length)return 'Noch nie abgeglichen';
  return 'Zuletzt mit „'+l[0].name+'“ am '+fmtStamp(l[0].last)+(p?', '+p+(p===1?' Änderung':' Änderungen')+' seither nicht gesendet':'');
}
function syncBtnHTML(){return '<button class="iconbtn syncbtn" data-act="sync" aria-label="Abgleichen" data-s="'+syncBtnState()+'">'+I.sync+'<i></i></button>'}
function syncBtnState(){return Auth.unlocked&&Sync.pending()?'pending':''}
function updateSyncBtns(){var s=syncBtnState();$$('.syncbtn').forEach(function(b){b.dataset.s=s})}
function openSyncDialog(){QRS.open()}

/* =====================================================================
   Modul QRS: QR-Code Schritt für Schritt und Datei (Quick Share)
   Grundlage: sync-qr.js. Angepasst: Empfänger-Gerät wählbar (Änderungen pro Gerät), Datei als .txt,
   weil Android-Chrome beim Teilen nur bestimmte Dateitypen erlaubt (.txt ja, .json und .sqs nicht),
   grosse Pakete werden auf mehrere Dateien verteilt, jeder Datensatz wird beim Einlesen geprüft.
   ===================================================================== */
var QRS=(function(){
  var cfg={
    levels:[{payload:380,ec:'M'},{payload:230,ec:'Q'},{payload:120,ec:'Q'},{payload:60,ec:'H'}],
    okToFaster:5,paket:14e6,maxBytes:400*1024*1024,
    fileChunk:20*1024*1024   /* Zeichen pro Textdatei; Android begrenzt die Grösse beim Teilen */
  };
  var HDR=17,FILE_HEAD='SERVICEMAPPE-ABGLEICH-1';
  var KEYCHK=new TextEncoder().encode('SQS-KEYCHECK-001');
  var S={timer:null,stream:null,raf:null,wake:null,facing:'environment',audio:null,target:''};
  function lsN(k){try{return +localStorage.getItem(k)||0}catch(e){return 0}}
  function $q(id){return document.getElementById(id)}
  function cat(list){var n=0,i;for(i=0;i<list.length;i++)n+=list[i].length;var o=new Uint8Array(n),p=0;for(i=0;i<list.length;i++){o.set(list[i],p);p+=list[i].length}return o}
  function bin2str(u8){var s='',i;for(i=0;i<u8.length;i+=1)s+=String.fromCharCode(u8[i]);return s}
  function hex(u8,a,b){var s='';for(var i=a;i<b;i++)s+=(u8[i]<16?'0':'')+u8[i].toString(16);return s}
  function u32(u8,o){return ((u8[o]<<24)|(u8[o+1]<<16)|(u8[o+2]<<8)|u8[o+3])>>>0}
  function put32(u8,o,v){u8[o]=v>>>24;u8[o+1]=(v>>>16)&255;u8[o+2]=(v>>>8)&255;u8[o+3]=v&255}
  function pruef(c){var v=String(c%10000);while(v.length<4)v='0'+v;return v}
  async function viaStream(u8,Ctor,fmt){var st=new Blob([u8]).stream().pipeThrough(new Ctor(fmt));return new Uint8Array(await new Response(st).arrayBuffer())}
  async function deflate(u8){try{if(typeof CompressionStream==='undefined')return null;return await viaStream(u8,CompressionStream,'deflate-raw')}catch(e){return null}}
  async function inflate(u8){return await viaStream(u8,DecompressionStream,'deflate-raw')}
  function sentKey(t){return 'servicemappe.qrSent.'+(t||'neu')}
  /* Paket: 'SQS1' + Flag | Schlüsselprobe | IV | Daten (AES-GCM mit dem Exportschlüssel des Teams) */
  /* Team-Übergabe (nur Admin, nur an neue/unbekannte Geräte): Teamschlüssel, mit dem Admin-Passwort verschlüsselt (wie in der Einladung).
     Liegt ausserhalb der Team-Verschlüsselung, damit ein Gerät mit eigenem Team sie lesen kann. Ohne das Admin-Passwort wertlos. */
  async function handBytes(target){
    try{
      if(!isAdmin()||!Auth.user)return null;
      if(target&&(SyncLog.get()[target]||{}).rx)return null;
      var a2=await DB.get('meta','auth2'),u=await DB.get('meta','user:'+Auth.user.id);
      if(!a2||!u||!u.wrap||!u.apk)return null;
      return new TextEncoder().encode(JSON.stringify({t:a2.team,p:a2.apub,s:a2.since||0,dev:Dev.info(),u:{id:u.id,name:u.name,email:u.email,salt:u.salt,iter:u.iter,wrap:u.wrap,apk:u.apk,pwAt:u.pwAt||0}}));
    }catch(e){return null}
  }
  /* Aufbau: SQS1 = Kopf(5) | SQS2 = Kopf(5) + Länge(2) + Übergabe. Danach Schlüsselprobe(12+32), IV(12), Daten. Der ganze Kopf ist authentifiziert. */
  function lay(b){var al=5,hand=null;
    if(b[3]===0x32){var hl=(b[5]<<8)|b[6];al=7+hl;if(b.length<al)throw new Error('format');try{hand=JSON.parse(new TextDecoder().decode(b.subarray(7,al)))}catch(e){throw new Error('format')}}
    return {ad:b.subarray(0,al),hand:hand,base:al,flag:b[4]}}
  /* Hülle (eingefroren): Kopf SQS + Version + Flag [+ Übergabe], Schlüsselprobe, IV, AES-GCM-Daten (JSON, meist komprimiert) */
  async function buildPackage(payload,key,hand){
    var raw=new TextEncoder().encode(typeof payload==='string'?payload:JSON.stringify(payload)),comp=await deflate(raw);
    var head=new Uint8Array([0x53,0x51,0x53,hand?0x32:0x31,comp?1:0]);
    if(hand){var h2=new Uint8Array(7+hand.length);h2.set(head,0);h2[5]=hand.length>>8;h2[6]=hand.length&255;h2.set(hand,7);head=h2}
    var civ=crypto.getRandomValues(new Uint8Array(12)),chk=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:civ,additionalData:head},key,KEYCHK));
    var iv=crypto.getRandomValues(new Uint8Array(12));
    var ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:iv,additionalData:head},key,comp||raw));
    return cat([head,civ,chk,iv,ct]);
  }
  async function pack(target,flt,o){
    o=o||{};await bilFlush();await Local.flushAll();
    var voll=!!o.voll,anf=o.ab!=null,since=anf?o.ab:(target&&!voll?lsN(sentKey(target)):0),L=[],rk=target&&!voll&&!anf?Compat.resendKinds(target):[],ref=abgNurNeue(target),ende=LF.max,nurEins=target==='srv'||abgPeers().length<2;   /* bei Dateien und QR-Codes steht das Ziel stellvertretend für alle Geräte */
    function take(c,id){if(BIL_KINDS[c.kind]&&!c.deleted&&!bilSealedOk(c))return;if(flt&&!c.deleted&&!flt(c))return;var l=LF.von(id||c.id);
      if((rk.length&&rk.indexOf(c.kind)>=0)||(l.s>since&&(voll||!target||!nurEins||l.q!==target)))L.push({s:l.s,c:c})}
    Store.cases.forEach(function(c){take(c)});
    if(!flt)Hold.m.forEach(function(h,id){take(h.rec,'hold:'+id)});   /* Zurückgestelltes geht unverändert weiter an andere Geräte */
    L.sort(function(a,b){return a.s-b.s});
    var T=[],dat={},datL=[],spaeter=[],n=0,i,wunsch=Object.keys(WILL).filter(function(h){return ref&&!WILL[h].t&&DAT.da.has(h)});
    async function datei(h){if(dat[h])return;var z=await datBytes(h);if(!z)return;dat[h]={k:z.k,l:DAT.da.get(h).l,b:b64e(z.b)};if(DAT.da.get(h).kl)dat[h].kl=1;datL.push(h);n+=dat[h].b.length}
    for(i=0;i<L.length;i++){var c=L[i].c,t;
      /* ältere Geräte brauchen das Foto im Datensatz. Fehlt es hier noch, wartet der Datensatz, sonst ginge es dort verloren */
      if(DAT_ORTE[c.kind]&&!c.deleted&&!ref){if(datFehlt(c)){spaeter.push(c);datStellen(c).forEach(function(x){var h=datHash(x.o[x.k]);if(h&&!DAT.da.has(h))DAT.fehlt[h]=1});continue}c=await datFuellen(c)}
      t=JSON.stringify(c);if(T.length&&n+t.length>cfg.paket)break;
      T.push(t);n+=t.length;
      if(ref&&DAT_ORTE[c.kind]&&!c.deleted){var S=datStellen(c);for(var j=0;j<S.length;j++){var h=datHash(S[j].o[S[j].k]);if(h&&abgDateiNoetig(h,nurEins?target:'*',voll?0:since))await datei(h)}}}
    var mehr=i<L.length,bis=mehr?L[i-1].s:Math.max(ende,since);
    spaeter.forEach(function(c){LF.von(c.id).s=LF.nr();Local.put(c)});
    while(!mehr&&wunsch.length&&n<cfg.paket){var w=wunsch.shift();await datei(w);WILL[w].t=Date.now()}
    var fehlt=abgFehlt(),fs=fehlt.join(','),payload={v:PAYLOAD_NR,t:Date.now(),dev:Dev.info(),by:userName(),lz:WD.token(),p1:(primaryIds().length||pseudoP1())?1:0,kn:Compat.kinds(),ack:abgAcks(),rng:{s:since,m:bis}};   /* ab 1.81: Bestätigungen */
    if(fehlt.length)payload.will=fehlt;if(voll&&ref)payload.voll=1;if(QRS_APP_MIT)payload.app=QRS_APP_MIT;if(datL.length)payload.dat=dat;
    var bytes=await buildPackage(JSON.stringify(payload).slice(0,-1)+',"cases":['+T.join(',')+']}',Sec.expKey,await handBytes(target));
    return {bytes:bytes,count:T.length,maxTs:bis,target:target||'',rk:mehr?[]:rk,ann:!T.length&&Compat.annNeeded(target),app:!!payload.app,mehr:mehr||wunsch.length>0,dat:datL,fehlt:fs,mit:datL.length>0||(!!fs&&SRV.gefragt!==fs)};
  }
  var CHK_END=5+12+32;
  async function keyOk(bytes){try{var L=lay(bytes),B=L.base;await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(B,B+12),additionalData:L.ad},Sec.expKey,bytes.subarray(B+12,B+44));return true}catch(e){return false}}
  /* Paket öffnen (ohne Wirkung auf die Daten). Fehler: format, neu (neueres Format), key, team, gross */
  async function parsePackage(bytes,key){
    if(bytes&&bytes.length>=6&&bytes[0]===0x53&&bytes[1]===0x51&&bytes[2]===0x53&&bytes[3]>0x32&&bytes[3]<=0x39)throw new Error('neu');
    if(!bytes||bytes.length<CHK_END+30||bytes[0]!==0x53||bytes[1]!==0x51||bytes[2]!==0x53||(bytes[3]!==0x31&&bytes[3]!==0x32))throw new Error('format');
    var L=lay(bytes),B=L.base;if(bytes.length<B+44+30)throw new Error('format');
    if(L.flag>1)throw new Error('neu');
    var iv=bytes.subarray(B+44,B+56),ct=bytes.subarray(B+56),plain;
    try{plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:iv,additionalData:L.ad},key,ct))}
    catch(e){var te=new Error(L.hand&&L.hand.u&&L.hand.t?'team':'key');te.hand=L.hand;te.bytes=bytes;throw te}
    if(L.flag===1)plain=await inflate(plain);
    if(plain.length>cfg.maxBytes)throw new Error('gross');
    var d=JSON.parse(new TextDecoder().decode(plain));
    if(!d||typeof d!=='object')throw new Error('format');
    if(!Array.isArray(d.cases))throw new Error(+d.v>PAYLOAD_NR?'neu':'format');
    return {d:d,L:L};
  }
  async function unpack(bytes,von,eigen){
    var P=await parsePackage(bytes,Sec.expKey),d=P.d;
    if(d.dev&&d.dev.id===Dev.id()&&!eigen)throw new Error('selbst');
    var _app=d.app||null;delete d.app;   /* ab 1.77: neue App-Version erst nach den Datensätzen prüfen (z. B. Sperre des Admins) */
    var hk={},quelle=von||(d.dev&&d.dev.id)||'x',neuCtx=function(){return {dev:(d.dev&&d.dev.name)||'',bad:0,b:(d.dev&&parseInt(d.dev.b,10))||0,hk:hk,q:quelle}};
    /* Fotos und Dateien zuerst: Die Datensätze verweisen darauf */
    if(d.dat&&typeof d.dat==='object'&&DAT.an)for(var dh in d.dat){var dx=d.dat[dh];if(!/^[\w-]{22}$/.test(dh)||!dx||typeof dx.b!=='string')continue;if(DAT.da.has(dh)&&(dx.kl||!DAT.da.get(dh).kl)){if(quelle==='srv'&&!DAT.da.get(dh).v)await datMerken(dh,{v:1});continue}await datRoh(dh,dx.k==null?null:String(dx.k),b64d(dx.b),+dx.l||0,quelle);if(dx.kl)await datMerken(dh,{kl:1})}
    delete d.dat;MERGE_CTX=neuCtx();
    /* Benutzer und Einstellungen zuerst, damit die Prüfung der übrigen Datensätze aktuell ist */
    var order=d.cases.filter(function(x){return x&&typeof x==='object'}).sort(function(a,b){function w(x){return x.kind==='benutzer'?0:(x.kind==='settings'?1:2)}return w(a)-w(b)});
    if(d.lz)try{await WD.take(d.lz)}catch(e){}
    var info=null;try{info=Compat.peerSeen(d)}catch(e){console.error(e)}
    var n=0,held=0;for(var i=0;i<order.length;i++){try{var mr=await mergeIncoming(order[i]);if(mr==='hold')held++;else if(mr)n++;
        if(DAT.an&&DAT_ORTE[order[i].kind]&&!order[i].deleted)datStellen(order[i]).forEach(function(x){var h=datHash(x.o[x.k]);if(h&&!DAT.da.has(h))DAT.fehlt[h]=1})}catch(e){if(/quota/i.test(String(e&&(e.name+e.message))))throw new Error('speichern');console.error(e)}}
    var bad=MERGE_CTX.bad;MERGE_CTX={dev:'',bad:0};
    /* erst wenn alles auf diesem Gerät gespeichert ist, gilt das Paket als empfangen */
    await Local.flushAll();if(Local.stoer){await Local.nochmals();if(Local.stoer)throw new Error('speichern')}
    if(d.will)abgGewuenscht(d.will);if(d.voll&&quelle==='srv')lsSet('servicemappe.srvVollAt',String(Math.min(Date.now(),+d.t||0)));
    if(d.dev)SyncLog.add(d.dev,'rx',n);
    try{abgNachEmpfang(d,n)}catch(e){console.warn(e)}   /* ab 1.81 */
    try{Compat.afterRx(d,info,held,hk)}catch(e){}
    try{devNumClash(d.dev)}catch(e){}
    if(d.p1&&!primaryIds().length){try{lsSet('servicemappe.pseudoP1','1')}catch(e){}}
    try{updateSyncBtns()}catch(e){}
    await usersToMeta();await bilSyncAfterMerge();refreshView();
    if(_app){try{await appEmpfangen(_app,d.dev,'Abgleich per Datei')}catch(e){console.warn(e)}}
    return {merged:n,held:held,total:d.cases.length,bad:bad,dev:d.dev||null,by:d.by||'',info:info};
  }
  /* Rahmen für QR: ein Teil des Pakets ab Position pos */
  function newSession(){return crypto.getRandomValues(new Uint8Array(4))}
  function makeFrame(bytes,sid,pos,size){
    var part=bytes.subarray(pos,Math.min(bytes.length,pos+size)),f=new Uint8Array(HDR+part.length);
    f[0]=0x52;f.set(sid,1);put32(f,5,bytes.length);put32(f,9,pos);put32(f,13,crc32(part));f.set(part,HDR);
    return {data:f,len:part.length,code:pruef(crc32(part))};
  }
  function newRx(){return {sid:null,total:0,have:0,buf:null,checked:false,finished:false,last:''}}
  async function feed(rx,u8){
    if(!u8||u8.length<HDR+1||u8[0]!==0x52)return {st:'bad'};
    var sid=hex(u8,1,5),total=u32(u8,5),pos=u32(u8,9),crc=u32(u8,13),part=u8.subarray(HDR);
    if(crc32(part)!==crc)return {st:'bad'};
    var code=pruef(crc);
    if(rx.sid!==null&&rx.sid!==sid){if(pos!==0||rx.have>0)return {st:'other',code:code};rx.sid=null}
    if(rx.sid===null){
      if(!total||total>cfg.maxBytes||pos!==0)return {st:'skip',code:code,expect:0,have:0,total:total};
      rx.sid=sid;rx.total=total;rx.have=0;rx.buf=new Uint8Array(total);rx.checked=false;rx.finished=false;
    }
    if(pos+part.length<=rx.have)return {st:'dup',code:code,have:rx.have,total:rx.total};
    if(pos>rx.have)return {st:'skip',code:code,expect:rx.have,have:rx.have,total:rx.total};
    if(pos+part.length>rx.total)return {st:'bad'};
    rx.buf.set(part,pos);rx.have=pos+part.length;rx.last=code;
    if(!rx.checked&&rx.have>=CHK_END){rx.checked=true;if(rx.buf[3]===0x31&&!(await keyOk(rx.buf)))return {st:'badkey',code:code}}
    if(rx.have>=rx.total){rx.finished=true;return {st:'done',code:code,have:rx.have,total:rx.total,bytes:rx.buf}}
    return {st:'ok',code:code,have:rx.have,total:rx.total};
  }
  function matrixOf(u8,ec){var q=qrcode(0,ec||'M');q.addData(bin2str(u8),'Byte');q.make();return q}
  function draw(cv,q,px){
    var n=q.getModuleCount(),m=4,s=Math.max(3,Math.floor(px/(n+2*m))),r,c;
    cv.width=cv.height=(n+2*m)*s;
    var g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#000';
    for(r=0;r<n;r++)for(c=0;c<n;c++)if(q.isDark(r,c))g.fillRect((c+m)*s,(r+m)*s,s,s);
  }
  function beep(ok){try{var A=window.AudioContext||window.webkitAudioContext;if(!A)return;S.audio=S.audio||new A();var o=S.audio.createOscillator(),g=S.audio.createGain();
    o.frequency.value=ok?880:220;g.gain.value=0.08;o.connect(g);g.connect(S.audio.destination);o.start();o.stop(S.audio.currentTime+(ok?0.09:0.25))}catch(e){}}
  function buzz(p){try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}}
  function stopAll(){
    clearInterval(S.timer);S.timer=null;clearTimeout(S.raf);S.raf=null;
    if(S.stream){S.stream.getTracks().forEach(function(t){t.stop()});S.stream=null}
    if(S.wake){try{S.wake.release()}catch(e){}S.wake=null}
  }
  async function keepAwake(){try{if(navigator.wakeLock)S.wake=await navigator.wakeLock.request('screen')}catch(e){}}
  function alive(){return !!$q('qrsDlg')}
  function kb(n){return n<1024*1024?Math.max(1,Math.round(n/1024))+' KB':(Math.round(n/1024/1024*10)/10)+' MB'}
  function zielOpts(){var l=SyncLog.list(),sel=S.target;if(sel&&!l.some(function(e){return e.id===sel}))sel='';
    return '<option value=""'+(sel?'':' selected')+'>Anderes oder neues Gerät (alle Daten)</option>'+l.map(function(e){return '<option value="'+esc(e.id)+'"'+(e.id===sel?' selected':'')+'>'+esc(e.name)+(e.tx?' (Änderungen seit '+esc(fmtStamp(e.tx))+')':' (alle Daten)')+'</option>'}).join('')}
  /* Startseite des Abgleichs */
  function open(){
    stopAll();
    if(!S.target){var l=SyncLog.list();if(l.length)S.target=l[0].id}
    openDialog('<div id="qrsDlg" class="syncdlg"><h2>Abgleich &amp; Backup</h2>'+
      '<div class="geraetbox" id="qrsGeraet"><div class="gb-z"><span class="gb-l">Dieses Gerät</span><b class="notr">'+esc(Dev.label())+'</b></div><button class="btn" data-act="dev-rename">Name / Nr. ändern</button>'+(lsGet('servicemappe.devName')?'':'<b class="gb-fehlt">Noch kein eigener Name gesetzt</b>')+'<span class="fhint gb-h">Jedes Gerät braucht eine eigene Nummer und einen Namen.</span></div>'+
      '<h3 class="sub3">Letzte Abgleiche <button type="button" class="linkbtn inline" data-act="abg-protokoll">Protokoll</button></h3>'+syncLogHTML()+
      (isAdmin()?'<h3 class="sub3" style="margin:16px 0 2px">Backup '+qh('Ein Backup ist die ganze Datenbank als eine verschlüsselte Datei. Ab und zu exportieren und getrennt vom Gerät aufbewahren. «Backup einpflegen» holt den kompletten Stand auf ein neues Gerät. Für den Alltag genügt der Abgleich.')+'</h3>'+
        '<p class="hint" style="margin:0 0 6px">'+uiSatz('Die *ganze* Datenbank als eine verschlüsselte Datei — Datei Backup_….json. Einspielen unter Admin → Daten & Archiv → „Backup einpflegen“. Auf einem neuen Gerät auf der Startseite «Aus Backup wiederherstellen». Für den Alltag genügt der Abgleich oben.')+'</p>'+
        '<div class="tiles qrstiles"><button class="tile" data-act="backup-now">'+I.json+'<b>Backup erstellen</b><span>Speichert Backup_….json.</span></button>'+
        '</div>':'')+
      '<details class="qrshand" id="qrsHand"><summary>Von Hand abgleichen: per Datei</summary>'+
      
      '<p style="margin:0 0 8px">'+uiSatz('Nur die *Änderungen* (neue und geänderte Aufträge, Kunden …) gehen hin und her — ohne WLAN und Internet. Ein Gerät sendet, das andere empfängt, danach umgekehrt. Beide Geräte müssen zum selben Team gehören.')+qh('Zwei Geräte schicken sich gegenseitig nur die Änderungen seit dem letzten Mal, so bleiben sie auf demselben Stand. Am einfachsten über «Datei senden / Datei laden»: Ein Gerät sendet, das andere nimmt an, danach umgekehrt. Regelmässig machen, mindestens alle zwei bis drei Wochen pro Gerät.')+'</p>'+
      '<p class="hint" style="margin:0 0 8px">Gesendet wird alles, was ein anderes Gerät noch nicht bestätigt hat. Ein Gerät auswählen ist nicht nötig.'+qh('Jedes Gerät bestätigt mit seinem nächsten Abgleich, bis wohin es die Daten hat. Danach geht nur noch Neues. Ein neues Gerät bekommt alle Daten.')+'</p>'+
      
      '<div class="tiles qrstiles">'+
        '<button class="tile tile-go" id="qrsFileOut">'+I.share+'<b>Datei senden</b><span>'+'Erstellt Abgleich_….txt und öffnet das Teilen-Menü. Jeder Weg geht: Quick Share, Bluetooth, E-Mail oder Messenger.'+'</span></button>'+
        '<button class="tile tile-go" id="qrsFileIn">'+I.upload+'<b>Datei laden</b><span>Die Abgleich-Datei Abgleich_….txt oder ein Backup Backup_….json wählen (meist im Ordner „Downloads“).</span></button>'+
      '</div>'+
      '<details class="qshelp"><summary>So funktioniert Quick Share</summary><ol class="howto"><li>Auf beiden Android-Geräten Bluetooth und Standort einschalten. Quick Share findet sich in den Schnelleinstellungen; beim Empfänger „Für alle sichtbar“ oder „Kontakte“ wählen.</li><li>'+uiSatz('Hier „Datei senden“ antippen, im Teilen-Menü *Quick Share* und das andere Gerät wählen.')+'</li><li>Auf dem anderen Gerät annehmen. Die Datei landet im Ordner Downloads.</li><li>Dort in der App: Abgleich → „Datei laden“ → die Datei „Abgleich_….txt“ wählen.</li><li>Danach in die andere Richtung senden.</li></ol><p class="hint">Fehlt Quick Share, liegt die Datei unter Downloads.'+qh('Ohne Quick Share im Teilen-Menü landet die Datei unter Downloads; von dort mit der App «Dateien» teilen. Sie ist verschlüsselt, nur das eigene Team kann sie lesen.')+'</p></details>'+
      '</details>'+
      '<input type="file" id="qrsFileInput" multiple hidden>'+
      '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div></div>');
    $q('qrsFileOut').onclick=function(){sendFile(abgZiel())};
    $q('qrsFileIn').onclick=function(){$q('qrsFileInput').click()};
    $q('qrsFileInput').onchange=function(){var f=Array.from(this.files||[]);this.value='';if(f.length)loadFiles(f)};
  }
  function confirmView(p,title,how){   /* ab 1.81: keine Rückfrage mehr; das andere Gerät bestätigt mit seinem nächsten Abgleich */
    try{abgManuellGesendet(p)}catch(e){}
    if(abGesendet(p,title,AB.sh))return;
    openDialog('<div id="qrsDlg"><h2>'+esc(title)+'</h2><p>Auf dem anderen Gerät: Abgleich › <b>Datei laden</b>. Danach von dort zurücksenden: Damit bestätigt es den Empfang, und beim nächsten Mal geht nur noch Neues.</p>'+(how||'')+
      '<div class="foot"><button class="btn" id="qrsBack">Zurück</button><button class="btn" data-act="abg-protokoll">Protokoll</button><button class="btn primary" id="qrsOk">Fertig</button></div></div>');
    $q('qrsBack').onclick=open;
    $q('qrsOk').onclick=function(){closeDialog();try{updateSyncBtns()}catch(e){}};
  }
  function result(r){if(abErgebnis(r))return;
    var h='<div id="qrsDlg"><h2>Empfangen'+(r.dev?' von „'+esc(r.dev.name)+'“':'')+'</h2><p>✓ Vollständig und geprüft. <b>'+r.merged+'</b> von '+r.total+' Datensätzen übernommen'+(r.held?', <b>'+r.held+'</b> zurückgestellt (neuere App-Version)':'')+((r.held&&r.merged+r.held+(r.bad||0)>=r.total)?'':', die übrigen waren hier schon aktuell')+'.</p>'+
      (r.bad?'<div class="alarmbox"><b>⚠ '+r.bad+(r.bad===1?' Eintrag wurde':' Einträge wurden')+' zurückgewiesen!</b> Sie hatten keine gültige Admin-Unterschrift. Die Version auf dem anderen Gerät ist beschädigt oder verändert. Bitte den Admin informieren.</div>':'')+
      Compat.resultHTML(r)+abFehlHTML(r)+'<p class="hint">Jetzt in die andere Richtung abgleichen: Dieses Gerät sendet, das andere empfängt.</p>'+
      '<div class="foot"><button class="btn" id="qrsOk">Fertig</button>'+(r.dev?'<button class="btn primary" id="qrsBackSend">Zurücksenden an „'+esc(r.dev.name)+'“</button>':'')+'</div></div>';
    openDialog(h);
    $q('qrsOk').onclick=function(){closeDialog()};
    var bs=$q('qrsBackSend');if(bs)bs.onclick=function(){sendFile(abgZiel())};
    if(r.bad)Alarm.render();
  }
  function fail(msg){openDialog('<div id="qrsDlg"><h2>Abgleich</h2><p>'+esc(msg)+'</p><div class="foot"><button class="btn" id="qrsOk">Zurück</button></div></div>');$q('qrsOk').onclick=open}
  function errText(e){var m=e&&e.message;return m==='neu'?'Diese Datei stammt aus einer neueren Version der App und lässt sich mit dieser Version noch nicht lesen. Bitte zuerst die neue Version installieren (Admin › Update). Danach die Datei nochmals laden. Es geht nichts verloren.':m==='key'?'Die Daten stammen nicht aus demselben Team oder sind beschädigt. Ein neues Gerät braucht eine Einladung vom Admin-Gerät. Gehören beide Geräte schon zum selben Team, hat eines vielleicht eine andere App-Version: dann beide auf dieselbe Version bringen (Neue Version installieren).':
    (m==='selbst'?'Diese Datei wurde auf diesem Gerät erstellt. Bitte auf dem anderen Gerät laden. Stammt sie von einem anderen Gerät, haben beide dieselbe Gerätekennung: Admin → Abgleich & Geräte → „Name / Nr. ändern“ → „Neue Gerätekennung vergeben“.':(m==='gross'?'Die Daten sind zu gross.':'Die Datei ist keine Abgleich-Datei dieser App oder unvollständig.'))}
  function onErr(e){if(e&&e.message==='team'&&e.hand){teamDialog(e.hand,e.bytes);return}fail(errText(e))}
  /* Beitritt zum Team des sendenden Geräts: Teamschlüssel mit dem Admin-Passwort entschlüsseln, lokale Daten neu verschlüsseln und behalten */
  async function teamJoin(h,pw){
    var u=h&&h.u,raw=null,priv=null;
    try{var kk=await Sec.kek(pw,u.salt,u.iter);raw=await Sec.unwrap(kk,u.wrap);priv=JSON.parse(TD.decode(await Sec.unwrap(kk,u.apk)))}catch(e){return 'pw'}
    if(!raw||(await Sec.teamId(raw))!==h.t||!ASig.matches(priv,h.p))return 'bad';
    await Local.flushAll();
    var k=await Sec.fromRaw(raw),keep=[],drop=[];
    Store.cases.forEach(function(c){if(c.kind==='benutzer'||c.kind==='settings'||c.id==='settings')drop.push(c.id);else keep.push(c)});
    await ASig.load(h.p,priv);
    /* Unterschriften des bisherigen eigenen Teams durch die des gemeinsamen Admin-Schlüssels ersetzen, sonst würden sie anderswo zurückgewiesen */
    for(var i=0;i<keep.length;i++){var c=keep[i];
      if(c.deleted){if((c.kind==='auftrag'||c.kind==='kunde')&&!(await ASig.verify(canonDel(c),c.asig)))c.asig=await ASig.sign(canonDel(c));continue}
      if(c.kind==='kunde'&&!(await ASig.verify(canonKunde(c),c.asig)))c.asig=await ASig.sign(canonKunde(c));
      if(c.kind==='auftrag'&&c.freigabe&&(c.freigabe.st==='ok'||c.freigabe.st==='abgelehnt')&&!(await ASig.verify(canonFg(c),c.freigabe.sig)))c.freigabe.sig=await ASig.sign(canonFg(c));
      if(c.kind==='standard'&&c.sig&&!(await ASig.verify(stdCanon(c),c.sig)))c.sig=await ASig.sign(stdCanon(c));
    }
    await datNeuerSchluessel(k.key);
    var ops=[{store:'cases',clear:true}];
    for(var j=0;j<keep.length;j++)ops.push({store:'cases',put:await Local.rec(keep[j],k.key)});
    Hold.dropKinds(['benutzer','settings']);
    (await Hold.rows(k.key)).forEach(function(o){ops.push({store:'cases',put:o})});
    (await metaUsers()).forEach(function(m){ops.push({store:'meta',del:m.k})});
    var mu={k:'user:'+u.id,id:u.id,name:u.name||ADMIN_LOGIN,email:u.email||'',role:'admin',ok:true,mustChange:false};Object.assign(mu,credFields(u));
    ops.push({store:'meta',put:{k:'auth2',v:2,team:h.t,apub:h.p,since:h.s||Date.now(),joined:true}},{store:'meta',put:mu});
    await DB.write(ops);
    drop.forEach(function(id){Store.cases.delete(id)});
    await setKeys(raw);SPUR.m.clear();try{await datNeuFertig()}catch(e){console.warn('Dateien',e)}
    Auth.user={id:u.id,name:u.name||ADMIN_LOGIN,email:u.email||'',role:'admin'};
    try{['servicemappe.lz','servicemappe.lzSeen','servicemappe.lzWarn'].forEach(function(x){localStorage.removeItem(x)})}catch(e){}
    try{if(h.dev)SyncLog.know(h.dev)}catch(e){}
    try{lsSet('servicemappe.lastLogin',Auth.user.name);audit('Gerät ist dem Team von „'+((h.dev&&h.dev.name)||'anderes Gerät')+'“ beigetreten (Team-Übergabe beim Abgleich)')}catch(e){}
    return 'ok';
  }
  async function teamDialog(h,bytes){
    if(!isAdmin()){fail('Diese Datei stammt aus einem anderen Team. Bitte als Admin anmelden und die Datei dann laden: Das Gerät kann so dem Team beitreten.');return}
    var mine=0;try{mine=((await DB.get('meta','auth2'))||{}).since||0}catch(e){}
    var older=!!(mine&&h.s&&mine<h.s),n=0;Store.cases.forEach(function(c){if(!c.deleted&&(c.kind==='kunde'||c.kind==='auftrag'||c.kind==='einsatz'))n++});
    var dn=(h.dev&&h.dev.name)||'dem anderen Gerät';
    openDialog('<div id="qrsDlg"><h2>Dem Team beitreten?</h2><p>Die Datei von „'+esc(dn)+'“ gehört zu einem anderen Team. Mit dem <b>Admin-Passwort</b> (dasselbe wie auf dem anderen Gerät) tritt dieses Gerät dem Team bei. Kunden und Aufträge auf diesem Gerät ('+n+') bleiben erhalten. Benutzerkonten und Einstellungen werden durch die des anderen Teams ersetzt.</p>'+
      (older?'<div class="note warn" style="margin:0 0 10px">'+uiSatz('*Achtung:* Dieses Gerät wurde früher eingerichtet als das andere. Normalerweise tritt das *neue* Gerät bei. Nur fortfahren, wenn dieses Gerät das neue ist oder du sicher bist.')+'</div>':'')+
      pwField('qrsJoinPw','Admin-Passwort','current-password')+'<p class="err" id="qrsJoinErr" role="alert"></p>'+
      '<div class="foot"><button class="btn" id="qrsJoinNo">Abbrechen</button><button class="btn primary" id="qrsJoinGo">Beitreten und einlesen</button></div></div>');
    $q('qrsJoinNo').onclick=open;
    $q('qrsJoinGo').onclick=async function(){
      var pw=($q('qrsJoinPw')||{}).value,err=$q('qrsJoinErr');if(!pw)return;
      if(Throttle.wait('_teamjoin')){if(err)err.textContent='Zu viele Fehlversuche. Bitte noch '+Throttle.wait('_teamjoin')+' Sekunden warten.';return}
      $q('qrsJoinGo').disabled=true;if(err)err.textContent='Wird geprüft …';
      var r;try{r=await teamJoin(h,pw)}catch(e){console.error(e);r='err'}
      if(r==='ok'){Throttle.ok('_teamjoin');openDialog('<div id="qrsDlg"><h2>Datei wird eingelesen …</h2><p class="wait">Dem Team beigetreten. Daten werden entschlüsselt und geprüft.</p></div>',{modal:true});
        try{result(await unpack(bytes))}catch(e){onErr(e)}return}
      var b=$q('qrsJoinGo');if(b)b.disabled=false;
      if(r==='pw'){Throttle.fail('_teamjoin');if(err)err.textContent=Throttle.wait('_teamjoin')?'Zu viele Fehlversuche. Bitte warten.':'Passwort falsch.'}
      else if(err)err.textContent=r==='bad'?'Die Übergabe passt nicht zum Passwort. Bitte eine neue Datei erstellen lassen.':'Der Beitritt ist fehlgeschlagen. Es wurde nichts geändert.';
    };
  }
  /* Senden per QR: ein stehender Code, Weiter nur per Tippen */
  async function sendQr(target){
    stopAll();
    var p;try{p=await pack(target)}catch(e){toast('Paket konnte nicht erstellt werden');return}
    if(!p.count&&!p.ann){toast('Keine neuen Änderungen für dieses Gerät');return}
    var est=Math.ceil(p.bytes.length/cfg.levels[0].payload);
    if(est>40&&!confirm('Das sind etwa '+est+' QR-Codes ('+kb(p.bytes.length)+'). Mit „Datei senden“ über Quick Share geht es viel schneller. Trotzdem mit QR-Codes senden?'))return;
    keepAwake();
    var sid=newSession(),pos=0,level=0,okRun=0,history=[],cur=null;
    openDialog('<div id="qrsDlg"><h2>QR-Codes zeigen</h2><p class="hint" id="qrsInfo"></p>'+
      '<div style="display:flex;justify-content:center"><canvas id="qrsCv" style="width:min(92vw,58vh,520px);height:auto;image-rendering:pixelated;background:#fff"></canvas></div>'+
      '<p style="text-align:center;font-size:22px;margin:8px 0 2px">Prüfcode <b id="qrsCode" style="letter-spacing:2px"></b></p><p class="hint" id="qrsPos" style="text-align:center"></p>'+
      '<div class="foot" style="flex-wrap:wrap;gap:8px"><button class="btn" id="qrsBackStep">◀ Zurück</button><button class="btn" id="qrsAgain">↻ Nochmal (robuster)</button><button class="btn primary" id="qrsNext" style="min-width:42%">Weiter ▶</button></div>'+
      '<div class="foot"><button class="btn" id="qrsCancel">Abbrechen</button></div></div>',{modal:true});
    function show(){
      if(!alive()){stopAll();return}
      var L=cfg.levels[level];cur=makeFrame(p.bytes,sid,pos,L.payload);
      draw($q('qrsCv'),matrixOf(cur.data,L.ec),1100);
      $q('qrsCode').textContent=cur.code;
      $q('qrsPos').textContent='Teil '+(history.length+1)+' · '+Math.round(pos/p.bytes.length*100)+' % · Stufe '+(level+1)+' von '+cfg.levels.length;
      $q('qrsInfo').textContent=p.count+' Datensätze, '+kb(p.bytes.length)+'. Das andere Gerät auf „QR-Codes scannen“ stellen. Erscheint dort der grüne Haken mit demselben Prüfcode, hier „Weiter“ tippen.';
    }
    $q('qrsNext').onclick=function(){history.push({pos:pos,len:cur.len});pos+=cur.len;okRun++;
      if(okRun>=cfg.okToFaster&&level>0){level--;okRun=0}
      if(pos>=p.bytes.length){stopAll();confirmView(p,'Alle Teile gesendet');return}
      show()};
    $q('qrsAgain').onclick=function(){okRun=0;if(level<cfg.levels.length-1)level++;toast('Robusterer Code: Stufe '+(level+1));show()};
    $q('qrsBackStep').onclick=function(){var h=history.pop();if(!h){toast('Das ist der erste Teil');return}pos=h.pos;okRun=0;show()};
    $q('qrsCancel').onclick=function(){stopAll();open()};
    show();
  }
  /* Empfangen per QR: Kamera liest Code für Code */
  async function recvQr(){
    stopAll();
    openDialog('<div id="qrsDlg"><h2>QR-Codes scannen</h2><p class="hint" id="qrsInfo">Kamera wird gestartet …</p>'+
      '<div id="qrsFrame" style="position:relative;display:flex;justify-content:center;border-radius:12px;overflow:hidden;border:6px solid #888"><video id="qrsVid" playsinline muted style="width:100%;max-height:52vh;background:#000"></video></div>'+
      '<div style="text-align:center;margin:10px 0"><div id="qrsBig" style="font-size:26px;font-weight:700">Warte auf Code …</div><div id="qrsSub" class="hint"></div></div>'+
      '<div style="height:10px;background:rgba(128,128,128,.25);border-radius:6px;margin:6px 0;overflow:hidden"><div id="qrsBar" style="height:100%;width:0;background:#2d7ef7"></div></div>'+
      '<div class="foot" style="flex-wrap:wrap;gap:8px"><button class="btn" id="qrsFlip">Kamera wechseln</button><button class="btn" id="qrsStop">Abbrechen</button></div></div>',{modal:true});
    var rx=newRx(),vid=$q('qrsVid'),cv=document.createElement('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true}),lastGood=Date.now(),busy=false,lastMsgCode='',lastMsgAt=0;
    $q('qrsStop').onclick=function(){stopAll();open()};
    $q('qrsFlip').onclick=function(){S.facing=S.facing==='environment'?'user':'environment';recvQr()};
    try{
      S.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:S.facing,width:{ideal:1920},height:{ideal:1080}},audio:false});
      vid.srcObject=S.stream;await vid.play();keepAwake();
    }catch(e){var sec=window.isSecureContext;$q('qrsInfo').innerHTML=sec?'Kamera nicht verfügbar. Bitte den Kamerazugriff erlauben.':'Die Kamera lässt sich hier nicht nutzen. Bitte den Abgleich über <b>«Datei senden / Datei laden»</b> (Quick Share) machen.';var fb=document.createElement('button');fb.className='btn';fb.textContent='Zurück zum Abgleich';fb.onclick=open;var ft=$q('qrsStop');if(ft&&ft.parentNode)ft.parentNode.insertBefore(fb,ft);return}
    $q('qrsInfo').textContent='Kamera auf den Code des sendenden Geräts halten und ruhig bleiben. Der Haken erscheint erst, wenn der Code vollständig und fehlerfrei gelesen ist.';
    function status(color,big,sub){var f=$q('qrsFrame');if(f)f.style.borderColor=color;if($q('qrsBig'))$q('qrsBig').textContent=big;if($q('qrsSub'))$q('qrsSub').textContent=sub||''}
    function bar(){if(rx.total&&$q('qrsBar'))$q('qrsBar').style.width=Math.round(rx.have/rx.total*100)+'%'}
    function loop(){
      if(!alive()){stopAll();return}
      S.raf=setTimeout(loop,60);
      if(busy||!vid.videoWidth||rx.finished)return;
      var idle=Date.now()-lastGood,maxW=idle<3000?960:(idle<8000?1280:1920),inv=idle<3000?'dontInvert':'attemptBoth';
      var w=Math.min(maxW,vid.videoWidth),h=Math.round(vid.videoHeight*w/vid.videoWidth);
      if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
      ctx.drawImage(vid,0,0,w,h);
      var img=ctx.getImageData(0,0,w,h),r=jsQR(img.data,w,h,{inversionAttempts:inv});
      if(!r||!r.binaryData){
        if(idle>6000&&rx.sid===null)status('#d9822b','Nichts gelesen','Näher ran, Bildschirm des Senders heller, nicht spiegeln. Am Sender „Nochmal“ tippen macht den Code robuster.');
        else if(idle>6000)status('#d9822b','Code „'+(rx.last||'?')+'“ gelesen, nächster nicht lesbar','Am Sender „Nochmal (robuster)“ tippen oder die Kamera ruhiger halten.');
        return;
      }
      busy=true;
      feed(rx,Uint8Array.from(r.binaryData)).then(function(res){
        busy=false;if(!alive())return;
        lastGood=Date.now();
        var key=res.st+res.code,fresh=key!==lastMsgCode||Date.now()-lastMsgAt>1500;lastMsgCode=key;lastMsgAt=Date.now();
        if(res.st==='ok'){bar();status('#2e9d4f','✓ Gelesen · Prüfcode '+res.code,'Teil gelesen ('+Math.round(res.have/res.total*100)+' %). Am Sender „Weiter“ tippen, wenn der Prüfcode dort gleich ist.');if(fresh){beep(true);buzz(60)}}
        else if(res.st==='dup')status('#2e9d4f','✓ Schon erhalten · Prüfcode '+res.code,'Dieser Teil ist bereits angekommen. Am Sender „Weiter“ tippen.');
        else if(res.st==='skip'){status('#c0392b','Ein Teil fehlt','Der Sender ist zu weit. Am Sender „◀ Zurück“ tippen, bis der erwartete Teil kommt ('+Math.round((res.expect||0)/(res.total||1)*100)+' %).');if(fresh){beep(false);buzz([80,60,80])}}
        else if(res.st==='other')status('#c0392b','Anderer Versand erkannt','Dieser Code gehört zu einem anderen Versand. Am Sender abbrechen und neu starten.');
        else if(res.st==='badkey'){rx.finished=true;stopAll();fail('Die beiden Geräte gehören nicht zum selben Team. Ein neues Gerät per Einladung einrichten: auf dem Admin-Gerät Admin › Abgleich & Geräte › «QR-Code zeigen».')}
        else if(res.st==='done'){bar();beep(true);buzz(200);finish(rx.buf)}
        else status('#d9822b','Code beschädigt gelesen','Nochmal lesen lassen. Der Haken erscheint nur bei fehlerfreiem Code.');
      }).catch(function(){busy=false});
    }
    async function finish(bytes){stopAll();try{result(await unpack(bytes))}catch(e){onErr(e)}}
    loop();
  }
  /* Datei senden: Textdatei (.txt), damit Android sie über Quick Share teilen kann. Grosse Pakete werden aufgeteilt. */
  async function sendFile(target,opt){ var p,P=[];try{QRS_APP_MIT=(opt&&opt.filter)?null:await appFuerZiel(target);p=await pack(target,opt&&opt.filter);QRS_APP_MIT=null;P.push(p);
      while(P[P.length-1].mehr&&P.length<400)P.push(await pack(target,opt&&opt.filter,{ab:P[P.length-1].maxTs}))}catch(e){QRS_APP_MIT=null;console.error(e);toast('Paket konnte nicht erstellt werden');return}
    if(!p.count&&!p.ann&&!p.app&&!p.mit&&!abNurBest()){toast(abOhne()?'Nichts Neues zum Senden':'Keine neuen Änderungen für dieses Gerät');return}
    var files=[],n=0,nr=0,pi;P.forEach(function(x){n+=Math.max(1,Math.ceil(x.bytes.length*4/3/cfg.fileChunk))});
    for(pi=0;pi<P.length&&files;pi++){var b64=b64e(P[pi].bytes),sid=b64ue(rnd(4)),pn=Math.max(1,Math.ceil(P[pi].bytes.length*4/3/cfg.fileChunk));if(pi){p.count+=P[pi].count;p.maxTs=P[pi].maxTs;p.rk=P[pi].rk}
    for(var i=0;i<pn;i++){nr++;
      var head=FILE_HEAD+'\nTeil: '+(i+1)+'/'+pn+'\nPaket: '+(pi+1)+'/'+P.length+'\nVersand: '+sid+'\nVon: '+Dev.name()+'\nDatensaetze: '+p.count+'\n\n';
      var nm=fnJoin('Abgleich',fnDev(),fnS())+(n>1?'_'+pad2(nr)+'von'+pad2(n):'')+'.txt';
      try{files.push(new File([head+b64.slice(i*cfg.fileChunk,(i+1)*cfg.fileChunk)],nm,{type:'text/plain'}))}catch(e){files=null;break}
    }}
    var shared=false;
    try{
      if(files&&navigator.canShare&&navigator.canShare({files:files})){await navigator.share(Object.assign({files:files,title:'David’s APP Abgleich'},(opt&&opt.text)?{text:opt.text}:{}));shared=true}
    }catch(e){if(e&&e.name==='AbortError')return}
    if(!shared){
      for(var j=0;j<(files||[]).length;j++){await saveFile(files[j].name,files[j],'text/plain');await new Promise(function(r){setTimeout(r,600)})}
      if(!files){toast('Datei konnte nicht erstellt werden');return}
    }
    AB.F=files;AB.sh=shared;
    confirmView(p,(n>1?n+' Dateien':'Datei')+' '+(shared?'geteilt':'gespeichert')+' ('+(p.count?p.count+' Datensätze':(p.app?'keine Datensätze':'nur Versionsmeldung'))+(p.app?', mit App-Version '+APP_VERSION:'')+', '+kb(P.reduce(function(s,x){return s+x.bytes.length},0))+')',
      shared?'':'<p class="hint">Die Datei liegt unter Downloads.'+qh('Die Datei liegt im Ordner Downloads. Mit der App „Dateien“ lässt sie sich über Quick Share ans andere Gerät senden.')+'</p>');
  }
  /* Datei laden: Textdatei(en) oder ältere Binärdatei (.sqs). Teile werden zusammengesetzt. */
  async function loadFiles(list){
    /* 2.46: Mehrere Dateien auf einmal (70 Mitarbeiter): Jede zählt für sich. Doppelt geladene stören nicht, die eigene wird übergangen, eine unlesbare hält die anderen nicht auf und steht am Schluss mit Namen da. */
    try{
      var D=[].slice.call(list),viele=D.length>1,G=[],ix={},F=[],W={},erst=null,R=null,i;
      var weiter=function(n,e){if(!viele)throw e;if(!erst||erst.message==='selbst')erst=e;if(e.message!=='selbst'&&F.indexOf(n)<0)F.push(n)};
      for(i=0;i<D.length;i++){try{
        var buf=new Uint8Array(await D[i].arrayBuffer());
        if(buf[0]===0x53&&buf[1]===0x51&&buf[2]===0x53&&buf[3]>=0x31&&buf[3]<=0x39){G.push({k:0,n:1,name:D[i].name,t:{1:1},bin:buf});continue}
        var txt=new TextDecoder().decode(buf);
        var _fh=/^SERVICEMAPPE-ABGLEICH-(\d+)/.exec(txt);if(_fh&&+_fh[1]>1)throw new Error('neu');
        if(txt.indexOf(FILE_HEAD)!==0){if(!viele&&txt.trim()[0]==='{'){closeDialog();if(isAdmin()){importFile(D[i])}else toast('Das ist ein Backup (Backup_….json). Einlesen darf nur der Admin.');return}throw new Error('format')}
        var hEnd=txt.indexOf('\n\n'),hd=txt.slice(0,hEnd),m=/Teil: (\d+)\/(\d+)/.exec(hd),v=/Versand: (\S+)/.exec(hd),n=m?+m[2]:1,key=v?v[1]:n>1?'':'#'+i,g=ix[key];
        if(!g){g=ix[key]={n:n,k:+(/Paket: (\d+)/.exec(hd)||[0,1])[1],name:D[i].name,t:{}};G.push(g)}
        var nr=m?+m[1]:1,in1=txt.slice(hEnd+2).replace(/\s+/g,'');if(!g.t[nr]||in1.length>g.t[nr].length)g.t[nr]=in1;/* dieselbe Datei zweimal, eine davon nur halb geladen: die ganze zählt */
      }catch(e1){weiter(D[i].name,e1)}}
      if(!G.length)throw erst||new Error('format');
      var unvoll=G.filter(function(g){return Object.keys(g.t).length<g.n});
      if(unvoll.length===G.length){toast('Es fehlen Teile: '+Object.keys(unvoll[0].t).length+' von '+unvoll[0].n+' gewählt. Bitte alle Teile auf einmal wählen.');return}
      unvoll.forEach(function(g){weiter(g.name,new Error('teile'))});G=G.filter(function(g){return unvoll.indexOf(g)<0}).sort(function(a,b){return a.k-b.k});
      openDialog('<div id="qrsDlg"><h2>Datei wird eingelesen …</h2><p class="wait">Daten werden entschlüsselt und geprüft.</p>'+(G.length>1?'<p class="hint notr" id="qrsN"></p>':'')+'</div>',{modal:true});
      for(i=0;i<G.length;i++){var q=G[i],an=document.getElementById('qrsN');G[i]=null;if(an)an.textContent=(i+1)+' / '+G.length;
        try{var r1=await unpack(q.bin||b64d(Object.keys(q.t).sort(function(a,b){return a-b}).map(function(x){return q.t[x]}).join('')));q=null;if(r1.dev&&r1.dev.id)W[r1.dev.id]=1;if(R)['merged','held','total','bad'].forEach(function(k){r1[k]+=R[k]});R=r1}catch(e2){weiter(q.name,e2)}}
      if(!R)throw erst||new Error('format');
      R.fehl=F;R.von=Object.keys(W).length;result(R);
    }catch(e){if(e&&e.message==='mix')fail('Die gewählten Dateien gehören zu verschiedenen Versänden.');else onErr(e)}
  }
  return {sendFile:sendFile,loadFiles:loadFiles,open:open,pack:pack,unpack:unpack,build:buildPackage,parse:parsePackage,newSession:newSession,makeFrame:makeFrame,feed:feed,newRx:newRx,matrixOf:matrixOf,cfg:cfg,stop:stopAll};
})();

/* Vorschläge für Techniker und Monteure */
function hiddenNames(){try{return JSON.parse(lsGet('servicemappe.hiddenNames')||'[]')}catch(e){return []}}
function splitNames(v){return String(v||'').split(/\s*(?:\/|,|;|&|\+|\bund\b)\s*/).map(function(x){return x.trim()}).filter(function(x){return x.length>1})}
function staffPool(){
  var m={},hid=hiddenNames();
  recs('einsatz').forEach(function(c){var f=c.f||{},t=c.updatedAt||0;
    splitNames(f.techniker).concat(splitNames(f.techniker2)).concat(splitNames(f.monteure)).concat(splitNames(f.personen)).forEach(function(n){
      var k=n.toLowerCase();if(hid.indexOf(k)>=0)return;
      var e=m[k]||(m[k]={n:n,c:0,t:0});e.c++;if(t>e.t){e.t=t;e.n=n}
    });
  });
  return Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return b.t-a.t||b.c-a.c}).map(function(e){return e.n});
}
function hideAllSugg(except){$$('.sugg').forEach(function(b){if(b!==except)b.hidden=true})}
function showSugg(inp,all){
  var k=inp.dataset.k,box=document.getElementById('sugg-'+k);if(!box)return;
  hideAllSugg(box);
  var multi=inp.dataset.multi==='1',segs=inp.value.split('/').map(function(x){return x.trim()});
  var token=all?'':(multi?segs[segs.length-1]:inp.value.trim()).toLowerCase();
  var used=multi?(all?segs:segs.slice(0,-1)).map(function(x){return x.toLowerCase()}).filter(Boolean):[];
  var list=staffPool().filter(function(n){var l=n.toLowerCase();
    if(used.indexOf(l)>=0)return false;
    if(!all&&l===token)return false;
    return !token||l.indexOf(token)>=0;});
  box.dataset.all=all?'1':'';
  if(!list.length){box.hidden=true;return}
  box.innerHTML='<div class="sugg-h">'+(k==='personen'?'Bisherige Personen':(multi?'Bisherige Monteure':'Bisher eingetragen'))+'</div>'+list.slice(0,12).map(function(n){
    return '<div class="sugg-i"><button type="button" class="pick" role="option" data-act="sugg-pick" data-k="'+k+'" data-name="'+esc(n)+'">'+esc(n)+'</button>'+
      '<button type="button" class="rm wegb" data-act="sugg-hide" data-k="'+k+'" data-name="'+esc(n)+'" aria-label="'+esc(n)+' aus den Vorschlägen entfernen">'+I.trash+'</button></div>'}).join('');
  box.hidden=false;
}
function pickName(k,n){
  var c=cur(),inp=$('[data-k="'+k+'"]');if(!c||!inp)return;
  var v=n;
  if(inp.dataset.multi==='1'){
    var segs=inp.value.split('/').map(function(x){return x.trim()}).filter(Boolean),last=segs[segs.length-1];
    if(last&&n.toLowerCase().indexOf(last.toLowerCase())===0&&last.toLowerCase()!==n.toLowerCase())segs[segs.length-1]=n;
    else if(segs.map(function(x){return x.toLowerCase()}).indexOf(n.toLowerCase())<0)segs.push(n);
    v=segs.join(' / ');
  }
  inp.value=v;c.f[k]=v;lsSet('servicemappe.lastStaff',splitNames(v)[0]||v);touch(c);renderRail();hideAllSugg();
}


/* ---------- Dateien ---------- */
var dlPromise=null;
function getDownloads(){return Promise.resolve(null)}
async function saveFile(name,data,mime){
  var dl=await getDownloads();
  if(dl){
    try{await dl.save({filename:name,data:new Blob([data],{type:mime})});return true}
    catch(e){
      var code=e&&e.code;
      if(code==='declined'){toast('Speichern abgebrochen');return false}
      if(code==='rate_limited'){toast('Bitte einen Moment warten und erneut versuchen');return false}
      if(['unavailable','not_granted','capability_disabled','capability_removed'].indexOf(code)<0){toast('Datei konnte nicht gespeichert werden');return false}
    }
  }
  try{
    var url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(url);a.remove()},120000);return true;
  }catch(e){toast('Datei konnte nicht gespeichert werden');return false}
}
