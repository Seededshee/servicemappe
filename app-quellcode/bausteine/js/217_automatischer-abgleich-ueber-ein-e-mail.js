/* ⟪Baustein postfach246⟫ */
/* ===== 2.46: Automatischer Abgleich über ein E-Mail-Postfach (David, 1.1.2027, 15:34: «Email ja gerne») =====
   Wer keinen eigenen Server hat, kann ein gewöhnliches E-Mail-Postfach dafür nehmen. Der Admin trägt Adresse und Passwort einmal ein, danach gleichen sich alle Geräte von selbst ab.
   1. Das Postfach ist nur die Ablage: Jedes Gerät legt seine verschlüsselten Pakete in den Ordner «Davids-App» und holt die der anderen. Es wird nichts per E-Mail verschickt. Lesen kann die Pakete nur das Team.
   2. Für den Rest der App sieht es aus wie ein Server: Der Baustein beantwortet dieselben Anfragen (list, get, put, status, hallo), nur aus dem Postfach. Alles andere, was einen Server braucht (Webshop, Kurse, Messenger), bleibt aus.
   3. Es geht in der installierten App (Android, Windows, Mac). Ein Gerät ohne eigene Leitung gleicht weiter von Hand ab und sieht die goldene Zeile.
   4. Alle zwei Wochen legt ein Gerät den ganzen Bestand ab. Danach fallen die älteren Pakete weg, damit das Postfach nicht voll wird. */
var PF={s:null,zu:0,kette:Promise.resolve(),teile:{},idx:{},pk:{},satz:'',si:0,lok:null,form:null,ORD:'Davids-App',K:'X-Davids-App',TA:'Davids-App Abgleich',TV:'Davids-App Bestand',TG:'Davids-App Geraet'},
  PF_WARTE=/too many|simultan|concurrent|maximum|exceed|limit|thrott|try again|later|temporar|unavailable|busy|in use|unterbrochen|Zeitüber|keine Verbindung/i,PF_ANM=/AUTHENTICATIONFAILED|invalid cred|auth(entication)? failed|login failed|LOGIN denied|incorrect|wrong|bad user|not accepted/i;
function pfServer(){var c=srvConfV246();return !!(c.url&&c.token)}
function pfConf(){var p=settings().postfach;if(p&&p.aus)return null;if(!(p&&p.a&&p.p&&p.h))p=PF.lok;return p&&p.a&&p.p&&p.h?p:null}
function pfDa(){return !pfServer()&&!!pfConf()}
function pfBereit(){return pfDa()&&mnDa()}
/* Gleicht sich dieses Gerät von selbst ab, über den Server oder über das Postfach? */
function abgAuto(){return pfServer()||pfBereit()}
function abgWeg(){return pfServer()?'Über Server':'Über E-Mail'}
var srvConfV246=srvConf;srvConf=function(){var c=srvConfV246.apply(this,arguments),p;if(c.url&&c.token)return c;p=mnDa()?pfConf():null;return p?{url:'post:'+p.a,token:'',auto:true,post:true}:c};
/* ---------- Leitung zum Postfach: eine Anmeldung für alles, eins nach dem anderen ---------- */
async function pfAuf(p){var c=new MnImap(),F=p.f?[p.f]:[PF.ORD,'INBOX.'+PF.ORD,'INBOX/'+PF.ORD],r=null,n,e;
  try{await c.verbinden({host:p.h,port:+p.o||993,sich:p.s||'ssl'});await c.anmelden(p.b||p.a,p.p);
    for(n=0;n<F.length&&!r;n++){try{r=await c.waehlen(F[n],true);break}catch(x){e=x;if(c.L.eof)throw x}
      try{await c.befehl('CREATE '+mnImapName(F[n]))}catch(x){e=x;if(c.L.eof)throw x;continue}
      try{await c.befehl('SUBSCRIBE '+mnImapName(F[n]))}catch(x){}try{r=await c.waehlen(F[n],true);break}catch(x){e=x}}
    if(!r)throw e||mnFehler('Der Ordner im Postfach lässt sich nicht anlegen.');return {c:c,f:F[n],uv:r.uidvalidity,am:Date.now(),k:p.a+'|'+p.h+'|'+p.p}}
  catch(x){c.L.ende();throw x}}
function pfSchluss(){clearTimeout(PF.zu);var s=PF.s;PF.s=null;if(s)try{s.c.ende()}catch(e){}}
/* Viele Geräte an einem Postfach: Lässt der Anbieter gerade keine weitere Anmeldung zu, kurz warten und nochmals, jedes Gerät verschieden lang */
async function pfSitz(){var p=pfConf(),i,e;if(!p)throw mnFehler('Das Postfach ist nicht eingerichtet.');clearTimeout(PF.zu);if(PF.s&&(PF.s.c.L.eof||PF.s.k!==p.a+'|'+p.h+'|'+p.p||Date.now()-PF.s.am>20*60000))pfSchluss();
  /* Passwort falsch: nicht 70 Geräte alle fünf Minuten anklopfen lassen, der Anbieter würde das Konto sperren. Nochmals erst nach 6 Stunden, von Hand oder mit neuem Passwort */
  var fa=abgJ('davidsapp.pfFalsch'),sp=p.a+'|'+(p.at||0);if(fa&&fa.k===sp&&Date.now()-fa.at<6*36e5&&!PF.hand)throw mnFehler(fa.t);
  for(i=0;!PF.s;i++)try{PF.s=await pfAuf(p);if(fa)localStorage.removeItem('davidsapp.pfFalsch')}catch(x){e=x;var t=String(x&&x.message||x),an=PF_ANM.test(t)&&!/too many|limit|simultan/i.test(t);if(an)lsSet('davidsapp.pfFalsch',JSON.stringify({k:sp,at:Date.now(),t:t.slice(0,200)}));if(an||i>=(SRV.eilig?0:5)||!PF_WARTE.test(t))throw x;await warteMs(PF_PAUSE*(i+1)*(.4+Math.random()))}
  return PF.s}
var PF_PAUSE=4000;
/* fn bekommt die Sitzung; bricht die Leitung ab, einmal neu anmelden und nochmals */
function pfTun(fn){var r=PF.kette.then(async function(){for(var i=0;;i++){var s=await pfSitz();try{return await fn(s.c,s)}catch(e){if(i||!s.c.L.eof)throw e;pfSchluss()}finally{clearTimeout(PF.zu);PF.zu=setTimeout(pfSchluss,25000)}}});PF.kette=r.catch(function(){});return r}
/* ---------- Nachrichten im Ordner ---------- */
function pfKopf(t){var m=new RegExp('^'+PF.K+':\\s*([^\\r\\n]*(?:\\r\\n[ \\t][^\\r\\n]*)*)','im').exec(String(t||'')),o={};if(!m)return null;m[1].replace(/\s+/g,' ').split(';').forEach(function(x){var i=x.indexOf('=');if(i>0)o[x.slice(0,i).trim()]=x.slice(i+1).trim()});return o}
async function pfKoepfe(c,U){var R=[],i,T;for(i=0;i<U.length;i+=100){T=await c.holen(U.slice(i,i+100).join(','),'(UID RFC822.SIZE BODY.PEEK[HEADER.FIELDS ('+PF.K.toUpperCase()+')])');T.forEach(function(t){var k=pfKopf(t.BODY);if(k){k.uid=+t.UID;R.push(k)}})}return R.sort(function(a,b){return a.uid-b.uid})}
/* Ablegen: gibt die Nummer der Nachricht im Ordner zurück. Der Anbieter nennt sie (UIDPLUS), sonst suchen */
async function pfLegen(c,s,titel,kopf,B){var p=pfConf(),id=mnZufall(16)+'@davids-app',b='',i,m,u,K=Object.keys(kopf).filter(function(k){return kopf[k]!==''&&kopf[k]!=null}).map(function(k){return k+'='+kopf[k]}).join('; ');for(i=0;i<B.length;i+=32768)b+=String.fromCharCode.apply(null,B.subarray(i,Math.min(B.length,i+32768)));
  var roh='Date: '+mnDatum()+'\r\nFrom: '+mnAdressKopf('Davids-App',p.a)+'\r\nTo: '+p.a+'\r\nSubject: '+titel+'\r\nMessage-ID: <'+id+'>\r\n'+PF.K+': '+K+'\r\nMIME-Version: 1.0\r\nContent-Type: application/octet-stream; name="abgleich.bin"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename="abgleich.bin"\r\n\r\n'+mnB64(b).replace(/.{1,76}/g,'$&\r\n');
  c.okt='';await c.befehl('APPEND '+mnImapName(s.f)+' (\\Seen) {'+roh.length+'}',roh,'Ablegen');m=/\[APPENDUID\s+\d+\s+(\d+)\]/i.exec(c.okt||'');if(m)return +m[1];
  for(i=0;i<3;i++){await c.befehl('NOOP');u=await c.suche('HEADER MESSAGE-ID "<'+id+'>"');if(u.length)return u[u.length-1];await warteMs(700)}throw new Error('unvollstaendig')}
async function pfWeg(c,menge){await c.befehl('UID STORE '+menge+' +FLAGS.SILENT (\\Deleted)');if(c.kann('UIDPLUS'))await c.befehl('UID EXPUNGE '+menge);else await c.befehl('EXPUNGE')}
/* ---------- Dieselben Anfragen wie beim Server ---------- */
function pfListe(nach){return pfTun(async function(c){await c.befehl('NOOP');var U=(await c.suche('UID '+(nach+1)+':*')).filter(function(u){return u>nach}).sort(function(a,b){return a-b}),R=[],i,K;
  for(i=0;i<U.length&&R.length<200;i+=100){K=await pfKoepfe(c,U.slice(i,i+100));K.forEach(function(k){if(k.t!=='p'||!k.d)return;var e={seq:k.uid,at:+k.a||0,dev:k.d,size:+k.g||0,h:k.h||'',u:String(k.u||'').split('.').filter(Boolean).map(Number).concat([k.uid])};PF.idx[k.uid]=e;R.push(e)})}
  return R.slice(0,200)})}
function pfHolen(seq){return pfTun(async function(c){var e=PF.idx[seq],L=[],n=0,i,t,x,o,p,K;if(!e){K=(await pfKoepfe(c,[seq]))[0];if(!K||K.t!=='p')throw new Error('fehlt');e={size:+K.g||0,h:K.h||'',u:String(K.u||'').split('.').filter(Boolean).map(Number).concat([seq])}}
  for(i=0;i<e.u.length;i++){t=(await c.holen(String(e.u[i]),'(UID BODY.PEEK[])'))[0];if(!t||typeof t.BODY!=='string')throw new Error('fehlt');x=t.BODY;p=x.indexOf('\r\n\r\n');x=mnAusB64(x.slice(p+4));o=new Uint8Array(x.length);for(p=0;p<x.length;p++)o[p]=x.charCodeAt(p);L.push(o);n+=o.length}
  if(e.size&&n!==e.size)throw new Error('beschaedigt');delete PF.idx[seq];x=new Uint8Array(n);p=0;L.forEach(function(q){x.set(q,p);p+=q.length});return x})}
function pfPut(q,B){var id=q.get('id'),i=+q.get('i')||0,n=+q.get('n')||1,T=PF.teile[id]||(PF.teile[id]={u:[],n:0}),letzt=i===n-1,pk=PF.pk||{};B=B instanceof Uint8Array?B:new Uint8Array(B);
  return pfTun(async function(c,s){var k={t:letzt?'p':'x',d:Dev.id(),a:Date.now()};if(letzt){k.g=T.n+B.length;k.h=q.get('h')||'';k.u=T.u.join('.');if(pk.v)k.v=PF.satz+'.'+PF.si+'.'+(pk.m?0:1)}
    var u=await pfLegen(c,s,letzt?(pk.v?PF.TV:PF.TA):'Davids-App Teil',k,B);T.n+=B.length;if(!letzt){T.u.push(u);return {ok:1}}delete PF.teile[id];if(pk.v)PF.si++;return {ok:1,seq:u,size:k.g}})}
/* Jedes Gerät hat eine kleine Nachricht mit seinem Namen und seiner Version, verschlüsselt. Die alte ersetzt es */
async function pfGeraete(c){return (await pfKoepfe(c,await c.suche('SUBJECT "'+PF.TG+'"'))).filter(function(k){return k.t==='g'&&k.d})}
function pfHallo(B){return pfTun(async function(c,s){var me=Dev.id(),u=await pfLegen(c,s,PF.TG,{t:'g',d:me,a:Date.now(),q:+lsGet('servicemappe.srvSeq')||0},B instanceof Uint8Array?B:new Uint8Array(B)),A=(await pfGeraete(c)).filter(function(k){return k.d===me&&k.uid!==u});if(A.length)await pfWeg(c,A.map(function(k){return k.uid}).join(','));return {ok:1}})}
function pfStatus(){return pfTun(async function(c){var G={},N={},K=await pfGeraete(c),i,T;K.forEach(function(k){if(!N[k.d]||N[k.d].uid<k.uid)N[k.d]=k});K=Object.keys(N).map(function(d){return N[d]});
  for(i=0;i<K.length;i+=40){T=await c.holen(K.slice(i,i+40).map(function(k){return k.uid}).join(','),'(UID BODY.PEEK[])');T.forEach(function(t){var k=K.filter(function(x){return x.uid===+t.UID})[0],b=String(t.BODY||'');if(k)G[k.d]={zuletzt:Math.round((+k.a||0)/1000),seq:+k.q||0,info:b.slice(b.indexOf('\r\n\r\n')+4).replace(/\s+/g,'')}})}
  return {ok:1,zeit:Math.round(Date.now()/1000),letzte:+lsGet('servicemappe.srvSeq')||0,geraete:G}})}
function pfVergessen(d){return pfTun(async function(c){var A=(await pfGeraete(c)).filter(function(k){return k.d===d});if(A.length)await pfWeg(c,A.map(function(k){return k.uid}).join(','));return {ok:1}})}
async function pfRuf(q,opt){var u=new URLSearchParams(q),a=u.get('a'),j;
  if(a==='list')j=await pfListe(+u.get('nach')||0);else if(a==='get'){var B=await pfHolen(+u.get('seq'));return {arrayBuffer:async function(){return B.buffer}}}
  else if(a==='put')j=await pfPut(u,opt&&opt.body);else if(a==='hallo')j=await pfHallo(opt&&opt.body);else if(a==='status')j=await pfStatus();else if(a==='vergessen')j=await pfVergessen(u.get('dev'));else throw new Error('server');
  return {json:async function(){return j}}}
var srvFetchV246=srvFetch;srvFetch=function(q,opt,conf){if(!conf&&!pfServer()&&pfBereit())return pfRuf(q,opt||{});return srvFetchV246.apply(this,arguments)};
/* ---------- Der ganze Bestand und das Aufräumen ---------- */
var qrsPackV246=QRS.pack;QRS.pack=async function(t,f,o){var r=await qrsPackV246.apply(this,arguments);if(t==='srv'){var v=!!(o&&o.voll);if(v&&!(o&&o.ab!=null)){PF.satz=newId().replace(/[^A-Za-z0-9]/g,'').slice(0,10);PF.si=0}PF.pk={v:v,m:!!r.mehr}}return r};
/* Den Bestand legt zuerst ein Gerät des Admins ab; die anderen nur, wenn lange keiner kam, jedes an einem anderen Tag. Auch beim Server: sonst kämen 70 Geräte am selben Morgen damit */
function pfLos(){var h=0,d=Dev.id(),i;for(i=0;i<d.length;i++)h=(h*31+d.charCodeAt(i))>>>0;return h%9}
function pfVollTage(){return (pfServer()?30:12)+(isAdmin()?0:3+pfLos())}
/* Der letzte vollständige Bestand im Postfach: Nummer und Zeit seines ersten Pakets */
async function pfBestand(c){var S={},L=[];(await pfKoepfe(c,await c.suche('SUBJECT "'+PF.TV+'"'))).forEach(function(k){var v=String(k.v||'').split('.');if(k.t!=='p'||v.length!==3)return;var o=S[v[0]]||(S[v[0]]={n:{},e:-1,u:k.uid,a:+k.a||0,b:0});o.n[v[1]]=1;o.u=Math.min(o.u,k.uid,Math.min.apply(null,String(k.u||k.uid).split('.').map(Number)));o.b=Math.max(o.b,k.uid);if(v[2]==='1')o.e=+v[1]});
  Object.keys(S).forEach(function(x){var o=S[x],i;if(o.e<0)return;for(i=0;i<=o.e;i++)if(!o.n[i])return;L.push(o)});return L.sort(function(a,b){return b.u-a.u})[0]||null}
function pfDatum(t){var d=new Date(t);return d.getUTCDate()+'-'+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]+'-'+d.getUTCFullYear()}
/* Pakete vor dem letzten Bestand braucht niemand mehr. Drei Tage Abstand: Was kurz davor kam, steht vielleicht noch nicht darin */
function pfPutzen(){var l=+lsGet('davidsapp.pfPutz')||0;if(Date.now()-l<20*36e5)return Promise.resolve(0);return pfTun(async function(c){lsSet('davidsapp.pfPutz',String(Date.now()));var b=await pfBestand(c),U,m;if(!b||Date.now()-b.a<3*864e5)return 0;U=(await c.suche('BEFORE '+pfDatum(b.a-3*864e5))).filter(function(u){return u<b.u});if(!U.length)return 0;m=Math.max.apply(null,U);await pfWeg(c,'1:'+m);return U.length})}
/* ---------- Anderes oder geleertes Postfach ---------- */
async function pfPruefen(){var s=await pfTun(async function(c,s){return s}),k='post:'+pfConf().a+'/'+s.f+'#'+s.uv,m=abgJ('servicemappe.srvPr')||{};if(m.url===k)return;
  ['srvSeq','srvMerk','srvOffen','srvVollAt','srvNeu','srvEig','srvHallo','srvAlles','qrSent.srv'].forEach(function(x){try{localStorage.removeItem('servicemappe.'+x)}catch(e){}});await datAlleMerken({v:0});
  /* Liegt schon ein ganzer Bestand da, sendet dieses Gerät nur, was dort fehlt */
  if(!(await pfTun(pfBestand)))lsSet('servicemappe.srvAlles','1');lsSet('davidsapp.pfSeit',String(Date.now()));lsSet('servicemappe.srvPr',JSON.stringify({url:k,at:Date.now()}))}
var srvAbgleichV246pf=srvAbgleich;srvAbgleich=async function(still){PF.hand=!still;try{return await srvAbgleichV246pf.apply(this,arguments)}finally{PF.hand=false}};
var srvPruefenV246=srvPruefen;srvPruefen=function(){return !pfServer()&&pfBereit()?pfPruefen():srvPruefenV246.apply(this,arguments)};
var srvQuittungV246=srvQuittung;srvQuittung=async function(){if(!pfServer()&&pfBereit()){try{await pfPutzen()}catch(e){console.warn('Postfach aufräumen',e)}return}return srvQuittungV246.apply(this,arguments)};
/* Beim ersten Mal legt ein Gerät des Admins den Bestand ab. Die anderen warten darauf bis zu 3 Stunden und senden danach nur, was fehlt: 70 Geräte mit demselben Bestand wären 70-mal dasselbe */
var srvSendenV246=srvSenden;srvSenden=async function(){SRV_VOLL_TAGE=pfVollTage();
  if(!pfServer()&&pfBereit()&&!isAdmin()&&!(+lsGet('servicemappe.qrSent.srv')>0)&&Date.now()-(+lsGet('davidsapp.pfSeit')||0)<3*36e5){if(!(await pfTun(pfBestand)))return 0;if(lsGet('servicemappe.srvAlles')==='1'){localStorage.removeItem('servicemappe.srvAlles');await srvHolen()}}
  var m=LF.max,r=await srvSendenV246.apply(this,arguments);if(!(+lsGet('servicemappe.qrSent.srv')>0))lsSet('servicemappe.qrSent.srv',String(m));return r};   /* nichts zu senden: Alles bis hierher liegt schon dort */
/* Was genau so schon beim Server oder im Postfach liegt, muss dieses Gerät nicht nochmals hinaufladen */
var mergeIncomingV246pf=mergeIncoming;mergeIncoming=async function(d){var q=MERGE_CTX&&MERGE_CTX.q,r=await mergeIncomingV246pf.apply(this,arguments),l,x;if(r===false&&q==='srv'&&d&&(l=LF.m.get(d.id))&&l.q!=='srv'&&(x=Store.cases.get(d.id))&&x.updatedAt===d.updatedAt&&!x.deleted===!d.deleted&&!Local.timers[d.id]&&!Local.offen.has(d.id)&&(x.ct?x.ct===d.ct:x.deleted||miText(miSicht(x))===miText(miSicht(d))))l.q='srv';return r};
/* ---------- Fehler in einfachen Worten ---------- */
function pfFehlerText(m){m=String(m||'');return PF_ANM.test(m)&&!/too many|limit|simultan/i.test(m)||/^Anmeldung/.test(m)&&!PF_WARTE.test(m)?'Das Postfach nimmt die Anmeldung nicht an. Stimmt das Passwort?':/quota|space|full|voll/i.test(m)?'Das Postfach ist voll. Bitte beim Anbieter Platz schaffen.':/too many|limit|simultan|exceed|thrott/i.test(m)?'Gerade sind zu viele Geräte am Postfach. Die App versucht es wieder.':/Verbindung|Zeitüber|Server oder Port/.test(m)?'Das Postfach ist nicht erreichbar.':''}
var srvFehlerTextV246=srvFehlerText;srvFehlerText=function(m){return !pfServer()&&pfConf()&&pfFehlerText(m)||srvFehlerTextV246.apply(this,arguments)};
/* Über einen Tag kein Abgleich mehr möglich (Passwort geändert, Postfach voll): Die goldene Zeile kommt zurück, damit es von Hand weitergeht */
function pfStumm(){return !pfServer()&&pfBereit()&&!!SRV.fehler&&Date.now()-Math.max(+lsGet('servicemappe.srvLast')||0,+lsGet('davidsapp.pfSeit')||0)>864e5}
/* ---------- Einrichten: nur der Admin, einmal ---------- */
function pfWert(id){return String((document.getElementById(id)||{}).value||'').trim()}
function pfKarteInnen(){var p=pfConf(),F=PF.form,t=+lsGet('servicemappe.srvLast')||0;
  if(p&&!(F&&F.neu))return '<p class="hint" data-kurz="0" style="margin:0 0 10px"><span class="notr">'+esc(p.a)+'</span></p>'+(SRV.fehler?'<div class="note warn" style="margin:0 0 12px">'+esc(SRV.fehler)+'</div>':'')+
    (mnDa()?'':'<div class="note" style="margin:0 0 12px">Auf diesem Gerät geht es nicht: Es braucht die installierte App für Android, Windows oder Mac.</div>')+
    zl([mnDa()?{act:'srv-jetzt',ic:I.sync,t:'Jetzt abgleichen',s:(t?'<span>zuletzt</span> ':'')+abWann(t)}:null,{act:'pf-neu',ic:I.pen,t:'Postfach ändern'},{act:'pf-aus',ic:I.xmark,t:'Ausschalten'}],'matz');
  return '<p class="hint" data-kurz="0" style="margin:0 0 12px"><span>Alle Geräte gleichen sich von selbst ab, ohne eigenen Server. Es braucht nur ein E-Mail-Postfach, am besten eines nur dafür.</span>'+qh('Die App legt die Daten verschlüsselt in den Ordner «Davids-App» dieses Postfachs. Lesen kann sie nur dein Team, verschickt wird nichts. Gmail braucht ein App-Passwort. Postfächer von Microsoft gehen nicht.')+'</p>'+
    (mnDa()?'':'<div class="note" style="margin:0 0 12px">Auf diesem Gerät geht es nicht: Es braucht die installierte App für Android, Windows oder Mac.</div>')+
    '<label class="fld"><span class="lab">E-Mail-Adresse</span><input type="email" id="pfA" class="notr" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(F&&F.a||'')+'"></label><label class="fld"><span class="lab">Passwort</span><input type="password" id="pfP" autocomplete="new-password" value="'+esc(F&&F.p||'')+'"></label>'+
    (F&&F.h!=null?'<div class="grid"><label class="fld"><span class="lab">Server für den Eingang</span><input id="pfH" class="notr" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(F.h)+'"></label><label class="fld"><span class="lab">Port</span><input id="pfO" class="notr" inputmode="numeric" value="'+esc(String(F.o||993))+'"></label></div>':'')+
    '<p class="err" id="pfErr" role="alert">'+(F&&F.e?esc(F.e):'')+'</p><div class="foot pff">'+(F&&F.neu?'<button type="button" class="btn" data-act="pf-zurueck">Abbrechen</button>':'')+'<button type="button" class="btn primary" data-act="pf-ok"'+(mnDa()&&!(F&&F.an)?'':' disabled')+'>'+(F&&F.an?'Anmeldung …':'Einrichten')+'</button></div>'}
function pfKarteHTML(){return isAdmin()&&!pfServer()?'<div class="card srvcard" id="pfCard"><h2>Abgleich über E-Mail</h2><div id="pfIn">'+pfKarteInnen()+'</div></div>':''}
function pfZeig(){var d=document.getElementById('pfIn');if(d){d.innerHTML=pfKarteInnen();try{uiApply(d)}catch(e){}}}
var admTilesHTMLV246pf=admTilesHTML;admTilesHTML=function(){var h=admTilesHTMLV246pf.apply(this,arguments);if(S.admSub!=='geraete')return h;var k=pfKarteHTML(),i;if(!k)return h;i=h.search(/<div class="card srvcard[^"]*" id="srvCard"/);return i>=0?h.slice(0,i)+k+h.slice(i):h};
/* Server des Anbieters: bekannte Anbieter, sonst suchen wie ein Mail-Programm, sonst das Übliche */
async function pfSuche(a){var v=ekAnbieter(a),r,E;if(v&&v[2]&&v[2][0]==='imap')return [{h:v[2][1],o:v[2][2],s:v[2][3]}];try{r=await mnErkennen(a)}catch(e){r=null}E=r&&(r.server||[]).filter(function(x){return x.art==='ein'&&x.proto==='imap'&&x.host&&x.sich!=='keine'});if(E&&E.length)return E.slice(0,2).map(function(x){return {h:x.host,o:x.port||993,s:x.sich,b:x.benutzer}});var d=a.split('@')[1];return [{h:'mail.'+d,o:993,s:'ssl'},{h:'imap.'+d,o:993,s:'ssl'}]}
async function pfEinrichten(){var F=PF.form||(PF.form={}),L,i,s,e=null,p,st;F.a=pfWert('pfA');F.p=(document.getElementById('pfP')||{}).value||'';if(document.getElementById('pfH')){F.h=pfWert('pfH');F.o=+pfWert('pfO')||993}F.e='';
  if(!validEmail(F.a)||!F.p){F.e='Bitte Adresse und Passwort eintragen.';pfZeig();return}
  if(/@(outlook|hotmail|live|msn)\./i.test(F.a)){F.e='Postfächer von Microsoft gehen nicht. Bitte eines bei einem anderen Anbieter nehmen, zum Beispiel beim Anbieter deiner Webseite.';pfZeig();return}
  F.an=1;pfZeig();L=F.h?[{h:mnHost(F.h),o:F.o,s:F.o===143?'starttls':'ssl'}]:await pfSuche(F.a);
  for(i=0;i<L.length;i++){p={a:F.a,b:L[i].b&&L[i].b!==F.a?L[i].b:'',p:F.p,h:L[i].h,o:+L[i].o||993,s:L[i].s||'ssl'};try{s=await pfAuf(p);e=null;break}catch(x){e=x;if(PF_ANM.test(String(x.message)))break}}
  if(!e)try{await s.c.befehl('NOOP');p.f=s.f}catch(x){e=x}if(s)try{s.c.ende()}catch(x){}F.an=0;
  if(e){console.warn('Postfach',e);F.e=uiWort(pfFehlerText(e.message)||'Das Postfach ist nicht erreichbar.')+(/Verbindung/.test(String(e.message))&&F.h==null?' '+uiWort('Den Server nennt dir der Anbieter.'):'');if(F.h==null&&!PF_ANM.test(String(e.message))){F.h=L[0]?L[0].h:'';F.o=L[0]?L[0].o:993}pfZeig();return}
  PF.form=null;pfSchluss();p.at=Date.now();st=settings();st.postfach=p;saveSettings(st);audit('Abgleich über E-Mail eingerichtet: '+p.a);SRV.fehler='';pfZeig();try{abgStatusNeu();updateSyncBtns()}catch(x){}toast('Eingerichtet. Der erste Abgleich läuft.');srvAbgleich(false).then(pfZeig)}
function pfAus(){confirmDialog('Ausschalten?','Die Geräte gleichen sich dann nicht mehr von selbst ab. Die Daten auf den Geräten bleiben.','Ausschalten',function(){var s=settings();s.postfach={aus:Date.now()};saveSettings(s);PF.lok=null;try{localStorage.removeItem('davidsapp.pfLokal')}catch(e){}pfSchluss();SRV.fehler='';audit('Abgleich über E-Mail ausgeschaltet');stay()},true)}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="pf-"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;var a=b.dataset.act,p;ev.preventDefault();ev.stopPropagation();
  if(a==='pf-ok')pfEinrichten();else if(a==='pf-neu'){p=pfConf()||{};PF.form={neu:1,a:p.a||''};pfZeig()}else if(a==='pf-zurueck'){PF.form=null;pfZeig()}else if(a==='pf-aus')pfAus();
  else if(a==='pf-hin'){closeDialog();S.stack=[];admSeite('dat','geraete');setTimeout(function(){var c=document.getElementById('pfCard');if(!c)return;if(c.classList.contains('zu'))c.querySelector('h2').click();c.scrollIntoView({block:'start'})},250)}},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&ev.target&&/^pf[APHO]$/.test(ev.target.id||'')&&Auth.unlocked&&isAdmin()){ev.preventDefault();pfEinrichten()}});
/* ---------- Neues Gerät: Die Einladung bringt den Zugang mit, verschlüsselt. Danach kommen die Daten von selbst ---------- */
function pfFuerEinladung(){var p=pfDa()?pfConf():null;return p?{a:p.a,b:p.b||'',p:p.p,h:p.h,o:p.o,s:p.s,f:p.f||''}:0}
async function pfLokalMerken(p){if(!p||!p.a||!p.p||!p.h||!Sec.key)return;PF.lok=p;lsSet('davidsapp.pfLokal',JSON.stringify(await Sec.enc(Sec.key,JSON.stringify(p))))}
var openSessionV246pf=openSession;openSession=async function(){var r=await openSessionV246pf.apply(this,arguments);try{var s=PF.inv,l=lsGet('davidsapp.pfLokal');PF.inv=null;if(s)await pfLokalMerken(s);else if(l){if(settings().postfach)localStorage.removeItem('davidsapp.pfLokal');else PF.lok=JSON.parse(await Sec.dec(Sec.key,JSON.parse(l)))}}catch(e){console.warn('Postfach',e)}return r};
var lockAppV246pf=lockApp;lockApp=async function(){pfSchluss();return lockAppV246pf.apply(this,arguments)};
(function(){var st=document.createElement('style');st.textContent='.pff{display:flex;gap:10px;margin:0}.pff .btn{flex:1}';document.head.appendChild(st)})();
