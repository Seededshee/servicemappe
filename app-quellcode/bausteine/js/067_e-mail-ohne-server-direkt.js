/* ⟪Baustein mailnetz⟫ */
/* ===== 2.22: E-Mail ohne Server – direkt aus der Android-, Windows- und Mac-App =====
   Die App spricht selbst mit dem Mailserver, wie ein Mail-Programm: IMAP oder POP3 für den Eingang, SMTP für den Versand.
   Der Programmteil der App (Android: Plugin «MailNetz», Windows/Mac: Befehle mn_*) öffnet nur die Leitung: TCP oder TLS mit
   Prüfung von Zertifikat und Servername, dazu STARTTLS. Unverschlüsselt nur für STARTTLS (Mail-Ports), zum Gerät selbst (Test)
   und zu einem Rechner im eigenen Netz (eigene KI, siehe ki228.js).
   Das Passwort liegt nur auf diesem Gerät, verschlüsselt mit dem Schlüssel der App, und wird nicht abgeglichen.
   Bei jedem Start meldet sich die App im Hintergrund an und holt neue Post, danach alle 5 Minuten, solange sie offen ist.
   Browser und iPhone haben keine eigene Leitung: Dort geht alles wie bisher über die eigene sync.php.
   Die Aktionen liefern dieselben Antworten wie sync.php: konto-erkennen, konto-pruefen, post-liste, post-holen, post-markieren,
   mail-senden (mit «konto»). Intern sind Daten «Byte-Texte» (ein Zeichen pro Byte), wie Strings in PHP. */
var MN={tauri:null,br:null,sitz:{},kette:{},WARTE:45000,LISTE:50,POSTMAX:15*1048576,MAILMAX:25*1048576,
  ISPDB:'https://autoconfig.thunderbird.net/v1.1/',DOH:'https://dns.quad9.net/dns-query',PW:'servicemappe.mailPw'};

/* ---------- Hilfen ---------- */
function mnFehler(t,code){var e=new Error(t);e.egCode=code||'mail';e.egText=t;return e}
function mnGrund(e){var t=String(e&&(e.message||e.errorMessage||e)||'').replace(/\s+/g,' ').trim();return t?' ('+t.slice(0,160)+')':''}
function mnText(b){b=String(b==null?'':b);try{return decodeURIComponent(escape(b))}catch(e){return b}}
function mnBytes(t){return unescape(encodeURIComponent(String(t==null?'':t)))}
function mnKurz(t){return mnText(t).replace(/\s+/g,' ').trim().slice(0,240)}
function mnHex(n){return (n<16?'0':'')+n.toString(16).toUpperCase()}
function mnZufall(n){var a=new Uint8Array(n);crypto.getRandomValues(a);var s='';for(var i=0;i<n;i++)s+=(a[i]<16?'0':'')+a[i].toString(16);return s}
function mnHost(h){return String(h||'').replace(/[^A-Za-z0-9.\-]/g,'').slice(0,200)}
function mnLokal(h){return /^(localhost|127\.0\.0\.1|::1)$/i.test(String(h||''))}
function mnB64(b){return btoa(b)}
function mnAusB64(t){try{return atob(String(t||'').replace(/\s+/g,''))}catch(e){return ''}}

/* ---------- Leitung: Android-Plugin, Tauri-Befehle oder (Test) MN_TEST_BRUECKE ---------- */
function mnBruecke(){if(MN.br)return MN.br;var W=typeof window!=='undefined'?window:{};
  if(W.MN_TEST_BRUECKE)return MN.br=W.MN_TEST_BRUECKE;
  var aus=function(r){r=r||{};return {d:mnAusB64(r.daten),zu:!!r.zu,zeit:!!r.zeit}};
  try{if(typeof capHat==='function'&&capHat('MailNetz'))return MN.br={art:'android',
    oeffnen:function(h,p,t,w){return capRufen('MailNetz','oeffnen',{host:h,port:p,tls:!!t,warte:w||20000})},
    senden:function(id,d){return capRufen('MailNetz','senden',{id:id,daten:mnB64(d)})},
    lesen:function(id,max,w){return capRufen('MailNetz','lesen',{id:id,max:max,warte:w}).then(aus)},
    tls:function(id,h){return capRufen('MailNetz','tls',{id:id,host:h})},
    zu:function(id){return Promise.resolve(capRufen('MailNetz','schliessen',{id:id})).catch(function(){})}}}catch(e){}
  var T=W.__TAURI_INTERNALS__;
  if(T&&typeof T.invoke==='function'&&MN.tauri===true)return MN.br={art:'tauri',
    oeffnen:function(h,p,t,w){return T.invoke('mn_oeffnen',{host:h,port:p,tls:!!t,warte:w||20000})},
    senden:function(id,d){return T.invoke('mn_senden',{id:id,daten:mnB64(d)})},
    lesen:function(id,max,w){return T.invoke('mn_lesen',{id:id,max:max,warte:w}).then(aus)},
    tls:function(id,h){return T.invoke('mn_tls',{id:id,host:h})},
    zu:function(id){return Promise.resolve(T.invoke('mn_schliessen',{id:id})).catch(function(){})}};
  return null}
function mnDa(){return !!mnBruecke()}
/* Windows/Mac: Sind die Befehle da? (Ältere Windows- und Mac-Apps haben die Leitung noch nicht.) */
async function mnTauriPruefen(){var W=typeof window!=='undefined'?window:{},T=W.__TAURI_INTERNALS__;if(!T||typeof T.invoke!=='function'){MN.tauri=false;return false}
  try{MN.tauri=+(await T.invoke('mn_version'))>=1}catch(e){MN.tauri=false}MN.br=null;return MN.tauri}
/* Installierte App ohne Leitung (nur die HTML-Datei aktualisiert): neue App installieren */
function mnAlteApp(){if(mnDa())return false;var W=typeof window!=='undefined'?window:{};try{if(typeof capNativ==='function'&&capNativ())return true}catch(e){}return !!(W.__TAURI_INTERNALS__&&MN.tauri===false)}

function MnLeitung(was){this.was=was;this.id=null;this.puf='';this.pos=0;this.eof=false;this.lokal='';this.geduld=0}
MnLeitung.prototype.oeffnen=async function(host,port,sich,warte){var B=mnBruecke();if(!B)throw mnFehler(this.was+': keine Leitung auf diesem Gerät');
  host=mnHost(host);port=+port;if(!host||!(port>0&&port<65536))throw mnFehler(this.was+': Server oder Port fehlt');
  if(sich==='keine'&&!mnLokal(host))sich='starttls';   /* unverschlüsselt nur zum Gerät selbst (Test) */
  try{var r=await B.oeffnen(host,port,sich==='ssl',warte||20000);this.id=r&&r.id}catch(e){throw mnFehler(this.was+': keine Verbindung zu '+host+':'+port+mnGrund(e))}
  if(this.id==null)throw mnFehler(this.was+': keine Verbindung zu '+host+':'+port);
  this.B=B;this.host=host;this.sich=sich;this.lokal=String(r.lokal||'')};
MnLeitung.prototype.mehr=async function(warte){if(this.eof)throw mnFehler(this.was+': Verbindung unterbrochen');var r;
  try{r=await this.B.lesen(this.id,262144,warte||MN.WARTE)}catch(e){this.eof=true;throw mnFehler(this.was+': Verbindung unterbrochen'+mnGrund(e))}
  if(r.zeit&&!r.d&&!r.zu&&this.geduld>Date.now())return;   /* 2.33: nach der Übergabe geduldig warten */
  if(r.zeit)throw mnFehler(this.was+': Zeitüberschreitung');
  if(r.d){if(this.pos>65536){this.puf=this.puf.slice(this.pos);this.pos=0}this.puf+=r.d}
  if(r.zu){this.eof=true;if(!r.d)throw mnFehler(this.was+': Verbindung unterbrochen')}};
MnLeitung.prototype.zeile=async function(){for(;;){var i=this.puf.indexOf('\n',this.pos);if(i>=0){var z=this.puf.slice(this.pos,i+1);this.pos=i+1;return z}
  if(this.puf.length-this.pos>1048576)throw mnFehler(this.was+': Antwort zu lang');await this.mehr()}};
MnLeitung.prototype.bytes=async function(n){while(this.puf.length-this.pos<n)await this.mehr();var z=this.puf.slice(this.pos,this.pos+n);this.pos+=n;return z};
/* POP3: mehrzeilige Antwort bis «.» allein auf einer Zeile, Punkte am Zeilenanfang zurück */
MnLeitung.prototype.mehrzeilig=async function(max){var rel=0;for(;;){
    if(this.puf.substr(this.pos,3)==='.\r\n'){this.pos+=3;return ''}
    var i=this.puf.indexOf('\r\n.\r\n',this.pos+rel);
    if(i>=0){var d=this.puf.slice(this.pos,i+2);this.pos=i+5;return d.replace(/(^|\n)\.\./g,'$1.')}
    if(max&&this.puf.length-this.pos>max)throw mnFehler(this.was+': Nachricht zu gross');
    rel=Math.max(0,this.puf.length-this.pos-4);await this.mehr()}};
MnLeitung.prototype.schreib=async function(d){d=String(d);try{for(var i=0;i<d.length;i+=262144)await this.B.senden(this.id,d.slice(i,i+262144))}catch(e){this.eof=true;throw mnFehler(this.was+': Senden abgebrochen'+mnGrund(e))}};
MnLeitung.prototype.starttls=async function(){if(this.pos<this.puf.length)throw mnFehler(this.was+': unerwartete Daten vor STARTTLS');
  try{await this.B.tls(this.id,this.host)}catch(e){throw mnFehler(this.was+': Verschlüsselung (STARTTLS) ging nicht'+mnGrund(e))}this.sich='tls'};
MnLeitung.prototype.ende=function(){var B=this.B,id=this.id;this.eof=true;if(B&&id!=null)try{B.zu(id)}catch(e){}};

/* ---------- IMAP ---------- */
/* Daten lesen: Liste, Text in Anführungszeichen, Literal {n}, NIL, Atom (mit […] am Stück); p = {i: Position} */
function mnParse(s,p){var n=s.length;while(p.i<n&&' \r\n'.indexOf(s[p.i])>=0)p.i++;if(p.i>=n)return null;var c=s[p.i];
  if(c==='('){p.i++;var l=[];for(;;){while(p.i<n&&' \r\n'.indexOf(s[p.i])>=0)p.i++;if(p.i>=n)return l;if(s[p.i]===')'){p.i++;return l}l.push(mnParse(s,p))}}
  if(c==='"'){p.i++;var t='';while(p.i<n&&s[p.i]!=='"'){if(s[p.i]==='\\'&&p.i+1<n)p.i++;t+=s[p.i];p.i++}p.i++;return t}
  if(c==='{'){var m=/^\{(\d+)\+?\}\r\n/.exec(s.slice(p.i,p.i+24));if(m){p.i+=m[0].length;var lt=s.substr(p.i,+m[1]);p.i+=+m[1];return lt}}
  if(c===')'){p.i++;return null}
  var a='',tiefe=0;while(p.i<n){c=s[p.i];if(c==='[')tiefe++;else if(c===']')tiefe--;else if(tiefe<=0&&' ()\r\n'.indexOf(c)>=0)break;a+=c;p.i++}
  return a.toUpperCase()==='NIL'?null:a}
function mnFetchTeile(z){var i=z.toUpperCase().indexOf(' FETCH ');if(i<0)return null;var p={i:i+7},l=mnParse(z,p);if(!Array.isArray(l))return null;var r={};
  for(var j=0;j+1<l.length;j+=2){var k=String(l[j]).toUpperCase();if(k.indexOf('BODY[')===0||(k.indexOf('RFC822')===0&&k!=='RFC822.SIZE'))k='BODY';r[k]=l[j+1]}
  var m=/^\*\s+(\d+)\s+FETCH/i.exec(z);if(m)r.SEQ=+m[1];return r}
function mnImapName(n){n=String(n);return /^[A-Za-z0-9._\/-]+$/.test(n)?n:'"'+n.replace(/\\/g,'\\\\').replace(/"/g,'\\"')+'"'}
function MnImap(){this.L=new MnLeitung('Eingang');this.n=0;this.cap='';this.box=null;this.rw=false;this.proto='imap'}
MnImap.prototype.verbinden=async function(e){await this.L.oeffnen(e.host,e.port,e.sich);var g=await this.L.zeile();
  if(!/^\* (OK|PREAUTH)/i.test(g))throw mnFehler('Eingang: kein IMAP-Server ('+mnKurz(g)+')');
  var m=/\[CAPABILITY ([^\]]*)\]/i.exec(g);if(m)this.cap=' '+m[1].toUpperCase()+' ';
  if(this.L.sich==='starttls'){await this.befehl('STARTTLS');await this.L.starttls();this.cap=''}
  if(!this.cap)await this.faehigkeiten()};
MnImap.prototype.faehigkeiten=async function(){var o=await this.befehl('CAPABILITY');for(var i=0;i<o.length;i++)if(/^\* CAPABILITY /i.test(o[i]))this.cap=' '+o[i].slice(13).trim().toUpperCase()+' '};
MnImap.prototype.kann=function(x){return this.cap.indexOf(' '+x+' ')>=0};
MnImap.prototype.antwort=async function(){var z=await this.L.zeile(),voll=z,m;
  while((m=/\{(\d+)\+?\}\r?\n$/.exec(z))){voll+=await this.L.bytes(+m[1]);z=await this.L.zeile();voll+=z}return voll};
/* weiter: was nach «+» folgt (Anmeldung, APPEND); zeige: Bezeichnung in der Fehlermeldung */
MnImap.prototype.befehl=async function(c,weiter,zeige){var tag='K'+(++this.n);await this.L.schreib(tag+' '+c+'\r\n');var out=[];
  for(;;){var z=await this.antwort();
    if(z[0]==='+'){await this.L.schreib((weiter==null?'':weiter)+'\r\n');weiter=null;continue}
    if(z.indexOf(tag+' ')===0){var rest=z.slice(tag.length+1);if(/^OK/i.test(rest)){this.okt=rest;return out}throw mnFehler((zeige||'Eingang ('+c.split(' ')[0]+')')+': '+mnKurz(rest))}
    out.push(z)}};
MnImap.prototype.anmelden=async function(u,pw){u=mnBytes(u);pw=mnBytes(pw);
  if(this.kann('AUTH=PLAIN')){var b=mnB64('\0'+u+'\0'+pw);if(this.kann('SASL-IR'))await this.befehl('AUTHENTICATE PLAIN '+b,null,'Anmeldung Eingang');else await this.befehl('AUTHENTICATE PLAIN',b,'Anmeldung Eingang')}
  else{var q=function(t){return '"'+t.replace(/\\/g,'\\\\').replace(/"/g,'\\"')+'"'};await this.befehl('LOGIN '+q(u)+' '+q(pw),null,'Anmeldung Eingang')}};
MnImap.prototype.waehlen=async function(box,schreiben){var r={exists:0,uidvalidity:0,uidnext:0},o=await this.befehl((schreiben?'SELECT ':'EXAMINE ')+mnImapName(box));
  o.forEach(function(z){var m;if((m=/^\*\s+(\d+)\s+EXISTS/i.exec(z)))r.exists=+m[1];if((m=/\[UIDVALIDITY\s+(\d+)\]/i.exec(z)))r.uidvalidity=+m[1];if((m=/\[UIDNEXT\s+(\d+)\]/i.exec(z)))r.uidnext=+m[1]});
  this.box=box;this.rw=!!schreiben;return r};
MnImap.prototype.suche=async function(krit){var u=[];(await this.befehl('UID SEARCH '+krit)).forEach(function(z){var m=/^\*\s+SEARCH\s*(.*)$/i.exec(z.trim());if(m)m[1].trim().split(/\s+/).forEach(function(x){if(/^\d+$/.test(x))u.push(+x)})});return u};
MnImap.prototype.holen=async function(menge,was,uid){var r=[];(await this.befehl((uid===false?'':'UID ')+'FETCH '+menge+' '+was)).forEach(function(z){var t=mnFetchTeile(z);if(t)r.push(t)});return r};
MnImap.prototype.ordnerGesendet=async function(){var sp=this.kann('SPECIAL-USE'),L=[];
  try{L=await this.befehl('LIST "" "*"'+(sp?' RETURN (SPECIAL-USE)':''))}catch(e){try{L=await this.befehl('LIST "" "*"')}catch(x){return ''}}
  var namen=[];for(var i=0;i<L.length;i++){var z=L[i];if(!/^\* LIST /i.test(z))continue;var p={i:7},fl=mnParse(z,p);mnParse(z,p);var name=mnParse(z,p);
    if(typeof name!=='string')continue;namen.push(name);if(Array.isArray(fl)&&fl.some(function(f){return String(f).toLowerCase()==='\\sent'}))return name}
  var W=['Sent','Sent Items','Sent Messages','Gesendet','Gesendete Objekte','Gesendete Elemente','Gesendete Nachrichten','INBOX.Sent','INBOX/Sent','INBOX.Gesendet','INBOX.Sent Items','Envoyés','Inviata','Posta inviata'];
  for(var j=0;j<W.length;j++)for(var k=0;k<namen.length;k++)if(namen[k].toLowerCase()===W[j].toLowerCase())return namen[k];return ''};
MnImap.prototype.anhaengen=async function(box,roh){await this.befehl('APPEND '+mnImapName(box)+' (\\Seen) {'+roh.length+'}',roh,'Gesendet ablegen')};
MnImap.prototype.ende=async function(){try{await this.L.schreib('K'+(++this.n)+' LOGOUT\r\n')}catch(e){}this.L.ende()};

/* ---------- POP3 ---------- */
function MnPop(){this.L=new MnLeitung('Eingang');this.proto='pop3'}
MnPop.prototype.verbinden=async function(e){await this.L.oeffnen(e.host,e.port,e.sich);await this.ok('Eingang');if(this.L.sich==='starttls'){await this.befehl('STLS');await this.L.starttls()}};
MnPop.prototype.ok=async function(was){var z=await this.L.zeile();if(z.indexOf('+OK')!==0&&z.indexOf('+ ')!==0)throw mnFehler(was+': '+mnKurz(z));return z};
MnPop.prototype.befehl=async function(c,zeige){await this.L.schreib(c+'\r\n');return this.ok(zeige||'Eingang ('+c.split(' ')[0]+')')};
MnPop.prototype.anmelden=async function(u,pw){await this.befehl('USER '+mnBytes(u),'Anmeldung Eingang');await this.befehl('PASS '+mnBytes(pw),'Anmeldung Eingang')};
MnPop.prototype.liste=async function(c){await this.befehl(c);var r={};(await this.L.mehrzeilig()).split(/\r?\n/).forEach(function(z){var p=z.trim().split(/\s+/);if(p.length>=2&&/^\d+$/.test(p[0]))r[+p[0]]=p[1]});return r};
MnPop.prototype.uidl=function(){return this.liste('UIDL')};
MnPop.prototype.groessen=async function(){var r=await this.liste('LIST');Object.keys(r).forEach(function(k){r[k]=+r[k]||0});return r};
MnPop.prototype.kopf=async function(nr){await this.befehl('TOP '+(+nr)+' 0');return this.L.mehrzeilig()};
MnPop.prototype.ganz=async function(nr){await this.befehl('RETR '+(+nr));return this.L.mehrzeilig(MN.POSTMAX+1048576)};
MnPop.prototype.ende=async function(){try{await this.L.schreib('QUIT\r\n')}catch(e){}this.L.ende()};

/* ---------- Konto und Anmeldung ---------- */
function mnServer(x,stdPort,proto){x=x||{};var host=mnHost(x.host),sich=['ssl','starttls','keine'].indexOf(x.sich)>=0?x.sich:'ssl';if(sich==='keine'&&!mnLokal(host))sich='starttls';
  var r={host:host,port:Math.max(1,Math.min(65535,parseInt(x.port,10)||stdPort)),sich:sich};if(proto)r.proto=x.proto==='pop3'?'pop3':'imap';return r}
function mnCfg(j){var adr=String(j.adresse||'').trim();if(!validEmail(adr))throw mnFehler('Bitte eine gültige E-Mail-Adresse eintragen.','anfrage');
  var ein=mnServer(j.ein,993,true),aus=mnServer(j.aus,465);if(!ein.host||!aus.host)throw mnFehler('Bitte die Server für Eingang und Versand eintragen.','anfrage');
  var ben=String(j.benutzer||'').trim().slice(0,200)||adr;return {adresse:adr,name:String(j.name||'').trim().slice(0,120),ein:ein,aus:aus,benutzer:ben,auth:'pass'}}
async function mnEinOffen(k,pw){var c=k.ein.proto==='pop3'?new MnPop():new MnImap();try{await c.verbinden(k.ein);await c.anmelden(k.benutzer,pw)}catch(e){c.L.ende();throw e}return c}
function mnTipp(k,t,was){var h=String(k[was==='ein'?'ein':'aus'].host||'').toLowerCase(),l=String(t).toLowerCase();
  if(/outlook|office365|hotmail|live\.com|gmail|google/.test(h))return t+' – Gmail und Microsoft sind nicht eingebunden: Solche Adressen gehen über die Mail-App des Geräts.';
  if(/icloud|me\.com|yahoo/.test(h)&&/auth|login|password|passwort/.test(l))return t+' – Dieser Anbieter braucht ein App-spezifisches Passwort.';
  if(/keine verbindung/.test(l))return t+' – Server und Port prüfen, dazu die Internetverbindung des Geräts.';
  return t}

/* ---------- SMTP ---------- */
async function mnSmtpRede(L,befehl,ok,zeige){if(befehl!=null)await L.schreib(befehl+'\r\n');var t='',z;
  do{z=await L.zeile();t+=z}while(z.length>=4&&z[3]==='-');var code=parseInt(t.slice(0,3),10);ok=[].concat(ok);
  if(ok.indexOf(code)<0)throw mnFehler((zeige||(befehl!=null?befehl.split(' ')[0]:'Start'))+': '+(t.trim()?mnKurz(t).slice(0,300):'keine Antwort'));return t}
function mnEhloName(lokal){lokal=String(lokal||'');if(/^\d{1,3}(\.\d{1,3}){3}$/.test(lokal))return '['+lokal+']';if(/^[0-9a-f:]+$/i.test(lokal)&&lokal.indexOf(':')>=0)return '[IPv6:'+lokal+']';return 'localhost'}
var MN_UNKLAR='Der Mailserver hat die E-Mail angenommen, den Empfang aber nicht bestätigt. Vielleicht ist sie angekommen: Bitte zuerst nachfragen, bevor du sie nochmals sendest.';
/* ohne Empfänger: nur anmelden (Prüfung) */
async function mnSmtp(k,pw,empf,roh){var a=k.aus,L=new MnLeitung('Versand');await L.oeffnen(a.host,a.port,a.sich);
  try{await mnSmtpRede(L,null,220,'Versand');var ich=mnEhloName(L.lokal),ehlo=await mnSmtpRede(L,'EHLO '+ich,250,'Versand');
    if(L.sich==='starttls'){await mnSmtpRede(L,'STARTTLS',220,'Versand');await L.starttls();ehlo=await mnSmtpRede(L,'EHLO '+ich,250,'Versand')}
    var u=mnBytes(k.benutzer),p=mnBytes(pw);
    if(/^250[ -]AUTH[ =].*\bPLAIN\b/mi.test(ehlo))await mnSmtpRede(L,'AUTH PLAIN '+mnB64('\0'+u+'\0'+p),235,'Anmeldung Versand');
    else if(/^250[ -]AUTH[ =].*\bLOGIN\b/mi.test(ehlo)){await mnSmtpRede(L,'AUTH LOGIN',334,'Anmeldung Versand');await mnSmtpRede(L,mnB64(u),334,'Anmeldung Versand');await mnSmtpRede(L,mnB64(p),235,'Anmeldung Versand')}
    else throw mnFehler('Anmeldung Versand: Der Server bietet keine Anmeldung an (ohne Anmeldung sendet die App nicht).');
    if(empf){var gm=/^250[ -]SIZE\s+(\d+)/mi.exec(ehlo);if(gm&&+gm[1]>0&&roh.length>+gm[1])throw mnFehler('Die E-Mail ist zu gross für den Server des Anbieters (höchstens '+Math.floor(+gm[1]/1048576)+' MB).','groesse');
      await mnSmtpRede(L,'MAIL FROM:<'+k.adresse+'>'+(gm?' SIZE='+roh.length:''),250,'Absender');
      for(var i=0;i<empf.length;i++)await mnSmtpRede(L,'RCPT TO:<'+empf[i]+'>',[250,251],'Empfänger '+empf[i]);
      await mnSmtpRede(L,'DATA',354,'Versand');await L.schreib(roh.replace(/(^|\n)\./g,'$1..')+'\r\n.\r\n');
      /* 2.33: Grosse Nachrichten prüft der Mailserver erst jetzt, das kann Minuten dauern (RFC 5321: bis 10). Bisher galt nach 45 Sekunden
         «nicht gesendet», obwohl die Nachricht ankam; wer sie nochmals schickte, schickte sie doppelt. */
      L.geduld=Date.now()+600000;
      try{await mnSmtpRede(L,null,250,'Übergabe')}catch(e){if(!/Verbindung unterbrochen|Zeitüberschreitung/.test(String(e&&e.message)))throw e;throw mnFehler(MN_UNKLAR,'unklar')}
      L.geduld=0}
    try{await mnSmtpRede(L,'QUIT',[221,250])}catch(e){}}
  finally{L.ende()}}

/* ---------- E-Mail bauen (wie mailBauen in sync.php) ---------- */
function mnKopfWort(t){t=String(t==null?'':t).replace(/[\r\n]+/g,' ');if(!/[^\x20-\x7e]/.test(t))return t;
  var out=[],teil='';Array.from(t).forEach(function(z){var b=mnBytes(z);if((teil+b).length>42){out.push('=?UTF-8?B?'+mnB64(teil)+'?=');teil=''}teil+=b});
  if(teil)out.push('=?UTF-8?B?'+mnB64(teil)+'?=');return out.join('\r\n ')}
function mnAdressKopf(name,mail){name=String(name||'').replace(/[\r\n"]/g,' ').trim();if(!name)return mail;
  if(/[^\x20-\x7e]/.test(name))return mnKopfWort(name)+' <'+mail+'>';return (/[()<>@,;:\\.\[\]]/.test(name)?'"'+name+'"':name)+' <'+mail+'>'}
function mnListe(v){var out=[];(Array.isArray(v)?v:String(v||'').split(/[,;]\s*/)).forEach(function(x){x=String(x==null?'':x).trim();if(!x)return;if(!validEmail(x))throw mnFehler('Ungültige Adresse: '+x.slice(0,80),'adresse');if(out.indexOf(x)<0)out.push(x)});return out}
function mnQP(b){return b.split('\r\n').map(function(z){var o='',len=0;for(var i=0;i<z.length;i++){var c=z.charCodeAt(i),e;
      e=((c===32||c===9)&&i===z.length-1)||c===61||(c<32&&c!==9)||c>126?'='+mnHex(c):z[i];if(len+e.length>75){o+='=\r\n';len=0}o+=e;len+=e.length}return o}).join('\r\n')}
function mnDatum(d){d=d||new Date();var T=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],p=function(n){return (n<10?'0':'')+n},o=-d.getTimezoneOffset(),a=Math.abs(o);
  return T[d.getDay()]+', '+p(d.getDate())+' '+M[d.getMonth()]+' '+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds())+' '+(o<0?'-':'+')+p(Math.floor(a/60))+p(a%60)}
/* k: Konto {adresse,name}; m: wie der Auftrag an sync.php. Gibt {roh, empf, msgid} */
function mnMailBauen(k,m){var an=mnListe(m.an),cc=mnListe(m.cc),bcc=mnListe(m.bcc),empf=[];an.concat(cc,bcc).forEach(function(x){if(empf.indexOf(x)<0)empf.push(x)});
  if(!empf.length)throw mnFehler('Kein Empfänger.','adresse');if(empf.length>60)throw mnFehler('Höchstens 60 Empfänger pro E-Mail.','adresse');
  var von=k.adresse,dom=von.split('@')[1]||'localhost',antwort=validEmail(String(m.antwort||''))?String(m.antwort):'',grenze='da-'+mnZufall(12),msgid='<'+mnZufall(16)+'@'+dom+'>';
  var h=['Date: '+mnDatum(),'From: '+mnAdressKopf(m.name||k.name||'',von)];
  if(an.length)h.push('To: '+an.join(', '));else if(!cc.length)h.push('To: undisclosed-recipients:;');
  if(cc.length)h.push('Cc: '+cc.join(', '));if(antwort&&antwort.toLowerCase()!==von.toLowerCase())h.push('Reply-To: '+antwort);
  h.push('Subject: '+mnKopfWort(Array.from(String(m.betreff||'')).slice(0,400).join('')));
  if(/^<[^<>\s]{3,250}>$/.test(String(m.bezug||'')))h.push('In-Reply-To: '+m.bezug);
  var rv=Array.isArray(m.referenzen)?m.referenzen.join(' '):String(m.referenzen||''),rf=rv.match(/<[^<>\s]{3,250}>/g);if(rf)h.push('References: '+rf.slice(-12).join(' '));
  h.push('Message-ID: '+msgid,'MIME-Version: 1.0','X-Mailer: Davids APP');
  var text=mnBytes(String(m.text||'').replace(/\r\n?/g,'\n')).replace(/\n/g,'\r\n'),teil='Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n'+mnQP(text);
  var A=Array.isArray(m.anhaenge)?m.anhaenge:[];if(!A.length)return {roh:h.join('\r\n')+'\r\n'+teil+'\r\n',empf:empf,msgid:msgid};
  var b='Content-Type: multipart/mixed; boundary="'+grenze+'"\r\n\r\nThis is a multi-part message in MIME format.\r\n\r\n--'+grenze+'\r\n'+teil+'\r\n';
  A.slice(0,20).forEach(function(a){if(!a||a.name==null||a.b64==null)return;var d=mnAusB64(a.b64);
    var n=Array.from(String(a.name)).slice(0,120).join('').replace(/[\r\n"\/\\]/g,'_'),typ=/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(String(a.typ||''))?a.typ:'application/octet-stream',ascii=!/[^\x20-\x7e]/.test(n),
      lines=mnB64(d).replace(/.{1,76}/g,function(x){return x+'\r\n'});
    b+='--'+grenze+'\r\nContent-Type: '+typ+'; name="'+(ascii?n:'=?UTF-8?B?'+mnB64(mnBytes(n))+'?=')+'"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; '+
      (ascii?'filename="'+n+'"':"filename*=UTF-8''"+encodeURIComponent(n))+'\r\n\r\n'+lines});
  return {roh:h.join('\r\n')+'\r\n'+b+'--'+grenze+'--\r\n',empf:empf,msgid:msgid}}

/* ---------- Server erkennen (wie Thunderbird: Anbieter, Datenbank von Mozilla, MX über DNS) ---------- */
/* kleines HTTPS-GET über die Leitung (nur https, höchstens 3 Weiterleitungen, Antwort bis 512 KB) */
async function mnHttps(url,accept,n){var m=/^https:\/\/([A-Za-z0-9.\-]+)(?::(\d+))?(\/[^\s#]*)?$/.exec(url);if(!m)throw mnFehler('ungültige Adresse');
  var L=new MnLeitung('Suche'),host=m[1],pfad=m[3]||'/';await L.oeffnen(host,+(m[2]||443),'ssl',12000);
  try{await L.schreib('GET '+pfad+' HTTP/1.1\r\nHost: '+host+'\r\nAccept: '+(accept||'*/*')+'\r\nUser-Agent: DavidsAPP\r\nConnection: close\r\n\r\n');
    var st=await L.zeile(),code=+((/^HTTP\/\d(?:\.\d)?\s+(\d{3})/.exec(st)||[])[1]||0),H={},z;
    while((z=await L.zeile())&&z!=='\r\n'&&z!=='\n'){var i=z.indexOf(':');if(i>0)H[z.slice(0,i).trim().toLowerCase()]=z.slice(i+1).trim()}
    if(code>=300&&code<400&&H.location&&(n||0)<3){var ziel=H.location;if(ziel[0]==='/')ziel='https://'+host+(m[2]?':'+m[2]:'')+ziel;L.ende();return mnHttps(ziel,accept,(n||0)+1)}
    var body='';
    if(/chunked/i.test(H['transfer-encoding']||'')){for(;;){var lz=parseInt(await L.zeile(),16);if(!(lz>0))break;body+=await L.bytes(lz);await L.zeile();if(body.length>524288)break}}
    else if(H['content-length']!=null){var cl=Math.min(524288,+H['content-length']||0);body=cl?await L.bytes(cl):''}
    else{try{for(;;){await L.mehr(12000);if(L.puf.length-L.pos>524288)break}}catch(e){}body=L.puf.slice(L.pos)}
    return {code:code,body:body}}
  finally{L.ende()}}
function mnXmlWert(t,n){var m=new RegExp('<'+n+'>\\s*([^<]*?)\\s*</'+n+'>').exec(t);return m?m[1].replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'"):''}
function mnXmlServer(x,adr){var lok=adr.split('@')[0],dom=adr.split('@')[1]||'',r=[];
  [['incomingServer','ein'],['outgoingServer','aus']].forEach(function(t){var re=new RegExp('<'+t[0]+'\\s+type="(imap|pop3|smtp)"[^>]*>([\\s\\S]*?)</'+t[0]+'>','g'),m;
    while((m=re.exec(x))){var sock=mnXmlWert(m[2],'socketType').toUpperCase(),auth=mnXmlWert(m[2],'authentication').toLowerCase();
      r.push({art:t[1],proto:m[1],host:mnHost(mnXmlWert(m[2],'hostname')),port:+mnXmlWert(m[2],'port')||0,sich:sock==='SSL'?'ssl':(sock==='STARTTLS'?'starttls':'keine'),
        benutzer:mnXmlWert(m[2],'username').replace(/%EMAILADDRESS%/g,adr).replace(/%EMAILLOCALPART%/g,lok).replace(/%EMAILDOMAIN%/g,dom),oauth:auth==='oauth2'})}});
  return r}
/* DNS über HTTPS (RFC 8484, Quad9 in Zürich): MX-Einträge der Domain */
async function mnMx(dom){var q='\x00\x00\x01\x00\x00\x01\x00\x00\x00\x00\x00\x00';dom.split('.').forEach(function(l){q+=String.fromCharCode(l.length)+l});q+='\x00\x00\x0f\x00\x01';
  var r=await mnHttps(MN.DOH+'?dns='+mnB64(q).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),'application/dns-message');if(r.code!==200)return [];
  var b=r.body,u8=function(i){return b.charCodeAt(i)&255},u16=function(i){return (u8(i)<<8)|u8(i+1)};
  function name(i){var t=[],sp=-1,n=0;for(;;){if(i>=b.length||n++>40)return [t.join('.'),sp<0?i+1:sp];var l=u8(i);if(!l)return [t.join('.'),sp<0?i+1:sp];
      if((l&0xc0)===0xc0){if(sp<0)sp=i+2;i=((l&0x3f)<<8)|u8(i+1);continue}t.push(b.substr(i+1,l));i+=l+1}}
  if(b.length<12)return [];var qd=u16(4),an=u16(6),i=12,out=[];
  for(var k=0;k<qd;k++){i=name(i)[1]+4}
  for(var j=0;j<an&&i<b.length;j++){var nn=name(i);i=nn[1];var typ=u16(i),len=u16(i+8);i+=10;if(typ===15){out.push([u16(i),name(i+2)[0]])}i+=len}
  return out.sort(function(x,y){return x[0]-y[0]}).map(function(x){return x[1]})}
async function mnErkennen(adr){var dom=String(adr.split('@')[1]||'').toLowerCase(),erg=null;if(!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(dom))return null;
  async function versuch(url,quelle){try{var r=await mnHttps(url,'application/xml, text/xml');if(r.code!==200||r.body.indexOf('clientConfig')<0)return false;var x=mnText(r.body),s=mnXmlServer(x,adr);if(!s.length)return false;
      erg={quelle:quelle,anbieter:mnXmlWert(x,'displayName').slice(0,80),server:s};return true}catch(e){return false}}
  if(await versuch('https://autoconfig.'+dom+'/mail/config-v1.1.xml?emailaddress='+encodeURIComponent(adr),'anbieter'))return erg;
  if(await versuch('https://'+dom+'/.well-known/autoconfig/mail/config-v1.1.xml?emailaddress='+encodeURIComponent(adr),'anbieter'))return erg;
  if(await versuch(MN.ISPDB+dom,'mozilla'))return erg;
  var mx=[];try{mx=await mnMx(dom)}catch(e){}
  for(var i=0;i<Math.min(2,mx.length);i++){var h=mx[i].toLowerCase().replace(/\.$/,''),p=h.split('.');if(p.length<2)continue;
    var basis=p.slice(-2).join('.');if(/^(co\.uk|com\.au)$/.test(basis)&&p.length>2)basis=p.slice(-3).join('.');
    if(basis!==dom&&await versuch(MN.ISPDB+basis,'mx')){erg.mx=basis;return erg}
    if(/mail\.protection\.outlook\.com$/.test(h))return {quelle:'mx',anbieter:'Microsoft 365',mx:'outlook.com',server:[{art:'ein',proto:'imap',host:'outlook.office365.com',port:993,sich:'ssl',benutzer:adr,oauth:true},{art:'aus',proto:'smtp',host:'smtp.office365.com',port:587,sich:'starttls',benutzer:adr,oauth:true}]}}
  return null}

/* ---------- Passwort nur auf diesem Gerät (verschlüsselt mit dem Schlüssel der App, nicht abgeglichen) ---------- */
function mnPwAlle(){try{var o=JSON.parse(lsGet(MN.PW)||'{}');return o&&typeof o==='object'?o:{}}catch(e){return {}}}
function mnPassDa(id){return !!(id&&mnPwAlle()[id])}
async function mnPassLesen(id){var o=mnPwAlle()[id];if(!o)return null;if(!Sec.key)throw mnFehler('Die App ist gesperrt.');try{return await Sec.dec(Sec.key,o)}catch(e){return null}}
async function mnPassSetzen(id,pw){if(!Sec.key)throw mnFehler('Die App ist gesperrt.');var A=mnPwAlle();A[id]=await Sec.enc(Sec.key,String(pw));lsSet(MN.PW,JSON.stringify(A))}
function mnPassWeg(id){var A=mnPwAlle();if(A[id]){delete A[id];lsSet(MN.PW,JSON.stringify(A))}mnSitzungZu(id)}

/* ---------- Sitzungen: pro Konto eine nach der anderen, offene Anmeldung kurz weiterverwenden ---------- */
function mnSitzungZu(id){var s=MN.sitz[id];if(!s)return;delete MN.sitz[id];clearTimeout(s.t);try{s.c.ende()}catch(e){}}
function mnKontoCfg(id){var k=null;try{k=(ekKonten()||[]).filter(function(x){return x.id===id})[0]||null}catch(e){}
  if(k&&k.ein&&k.aus&&k.ein.host&&k.aus.host)return {id:id,adresse:k.adresse,name:k.name||'',ein:mnServer(k.ein,993,true),aus:mnServer(k.aus,465),benutzer:k.benutzer||k.adresse};
  var S=null;try{S=ekSrvListe()}catch(e){}var s=S?S.filter(function(x){return x.id===id})[0]:null;
  if(s&&s.ein&&s.aus)return {id:id,adresse:s.adresse,name:s.name||'',ein:mnServer(s.ein,993,true),aus:mnServer(s.aus,465),benutzer:s.benutzer||s.adresse};return null}
function mnMit(id,f){var vor=MN.kette[id]||Promise.resolve(),p=vor.catch(function(){}).then(async function(){
    var k=mnKontoCfg(id);if(!k)throw mnFehler('Dieses E-Mail-Konto ist auf diesem Gerät nicht eingerichtet: bitte neu anmelden.','konto');
    var pw=await mnPassLesen(id);if(pw==null)throw mnFehler('Das Passwort fehlt auf diesem Gerät: bitte unter E-Mail › Einstellungen anmelden.','konto');
    for(var versuch=0;versuch<2;versuch++){var s=MN.sitz[id],alt=!!s;
      try{if(!s){s=MN.sitz[id]={c:await mnEinOffen(k,pw)}}clearTimeout(s.t);var r=await f(s.c,k,pw);
        s.t=setTimeout(function(){mnSitzungZu(id)},k.ein.proto==='pop3'?8000:60000);return r}
      catch(e){mnSitzungZu(id);if(!alt||!/Verbindung unterbrochen|Zeitüberschreitung|Senden abgebrochen/.test(String(e&&e.message)))throw e}}});
  MN.kette[id]=p;return p}

/* ---------- Aktionen (Antworten wie sync.php) ---------- */
async function mnPruefen(b){var id=String(b.id||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,32)||mnZufall(8),cfg=mnCfg(b);
  var pw=b.pass!=null&&String(b.pass)!==''?String(b.pass):await mnPassLesen(id);if(!pw)throw mnFehler('Bitte das Passwort eintragen.','anfrage');
  mnSitzungZu(id);var ein={ok:false,text:''},aus={ok:false,text:''};
  try{var c=await mnEinOffen(cfg,pw);if(cfg.ein.proto==='pop3'){var st=await c.befehl('STAT');ein.anzahl=+(st.trim().split(/\s+/)[1]||0)}else{var w=await c.waehlen('INBOX',false);ein.anzahl=w.exists}
    await c.ende();ein.ok=true}catch(x){ein.text=mnTipp(cfg,x.message,'ein')}
  try{await mnSmtp(cfg,pw);aus.ok=true}catch(x){aus.text=mnTipp(cfg,x.message,'aus')}
  var gut=ein.ok&&aus.ok,fehler=gut?'':(String(ein.ok?'':ein.text)+' '+String(aus.ok?'':aus.text)).trim().slice(0,500);
  if(gut&&b.speichern)await mnPassSetzen(id,pw);
  var kt=Object.assign({id:id},cfg,{geprueft:gut?Math.floor(Date.now()/1000):0,fehler:fehler,am:Math.floor(Date.now()/1000)});
  return {ok:true,id:id,gueltig:gut,gespeichert:!!b.speichern&&gut,ein:ein,aus:aus,konto:kt,direkt:true}}
async function mnListeHolen(b){var max=Math.max(1,Math.min(MN.LISTE,+b.max||30)),bis=+b.bis||0;
  return mnMit(b.id,async function(c){var liste=[],info={};
    if(c.proto==='pop3'){var ids=await c.uidl(),gr=await c.groessen(),nrn=Object.keys(ids).map(Number).sort(function(x,y){return x-y}),oben=bis>0?bis-1:(nrn.length?nrn[nrn.length-1]:0);
      var wahl=nrn.filter(function(n){return n<=oben}).slice(-max);
      for(var i=wahl.length-1;i>=0;i--){var n=wahl[i];liste.push({uid:String(ids[n]),nr:n,groesse:gr[n]||0,flags:[],kopf:mnB64(await c.kopf(n))})}
      info={gesamt:nrn.length,ungelesen:null,bis:wahl.length?wahl[0]:0,mehr:!!(wahl.length&&wahl[0]>1)}}
    else{var w=await c.waehlen('INBOX',false),ex=w.exists,ob=bis>0?Math.min(ex,bis-1):ex,un=Math.max(1,ob-max+1);
      if(ob>=1)(await c.holen(un+':'+ob,'(UID FLAGS RFC822.SIZE INTERNALDATE BODY.PEEK[HEADER.FIELDS (FROM TO CC REPLY-TO SUBJECT DATE MESSAGE-ID CONTENT-TYPE)])',false)).forEach(function(t){
        liste.push({uid:String(t.UID||''),nr:t.SEQ||0,groesse:+t['RFC822.SIZE']||0,flags:Array.isArray(t.FLAGS)?t.FLAGS.filter(function(x){return typeof x==='string'}):[],datum:String(t.INTERNALDATE||''),kopf:mnB64(typeof t.BODY==='string'?t.BODY:'')})});
      liste.sort(function(x,y){return y.nr-x.nr});var ung=null;try{ung=(await c.suche('UNSEEN')).length}catch(e){}
      info={gesamt:ex,ungelesen:ung,uidvalidity:w.uidvalidity,bis:ob>=1?un:0,mehr:un>1}}
    return Object.assign({ok:true,proto:c.proto,liste:liste},info)})}
async function mnHolen(b,markieren){var uid=String(b.uid||''),gelesen=!!b.gelesen;
  return mnMit(b.id,async function(c){var roh='',gek=false;
    if(c.proto==='pop3'){if(markieren)return {ok:true,lokal:true};var ids=await c.uidl(),nr=0;Object.keys(ids).forEach(function(n){if(ids[n]===uid)nr=+n});if(!nr)throw mnFehler('Die Nachricht ist auf dem Server nicht mehr vorhanden.');
      var gr=await c.groessen();if((gr[nr]||0)>MN.POSTMAX){roh=await c.kopf(nr);gek=true}else roh=await c.ganz(nr)}
    else{if(!/^\d+$/.test(uid))throw mnFehler('Ungültige Nachricht.');var rw=markieren||gelesen;if(c.box!=='INBOX'||(rw&&!c.rw))await c.waehlen('INBOX',rw);
      if(markieren){await c.befehl('UID STORE '+uid+' '+(gelesen?'+':'-')+'FLAGS.SILENT (\\Seen)');return {ok:true}}
      var t=await c.holen(uid,'(UID RFC822.SIZE)');if(!t.length)throw mnFehler('Die Nachricht ist auf dem Server nicht mehr vorhanden.');var g=+t[0]['RFC822.SIZE']||0;
      t=await c.holen(uid,g>MN.POSTMAX?'(UID BODY.PEEK[]<0.'+MN.POSTMAX+'>)':'(UID BODY.PEEK[])');gek=g>MN.POSTMAX;roh=t.length&&typeof t[0].BODY==='string'?t[0].BODY:'';
      if(gelesen)try{await c.befehl('UID STORE '+uid+' +FLAGS.SILENT (\\Seen)')}catch(e){}}
    return {ok:true,roh:mnB64(roh),gekuerzt:gek}})}
async function mnSenden(b){var id=b.konto,k=mnKontoCfg(id);if(!k)throw mnFehler('Dieses E-Mail-Konto ist auf diesem Gerät nicht eingerichtet: bitte neu anmelden.','konto');
  var pw=await mnPassLesen(id);if(pw==null)throw mnFehler('Das Passwort fehlt auf diesem Gerät: bitte unter E-Mail › Einstellungen anmelden.','konto');
  var M=mnMailBauen(k,b);if(M.roh.length>MN.MAILMAX)throw mnFehler('Die E-Mail ist zu gross (höchstens '+Math.floor(MN.MAILMAX/1048576)+' MB).','groesse');
  try{await mnSmtp(k,pw,M.empf,M.roh)}catch(e){throw e&&e.egCode==='unklar'?e:mnFehler(mnTipp(k,e.message,'aus'),e.egCode)}
  var abgelegt=null;if(k.ein.proto==='imap'&&!b.ohneKopie)try{abgelegt=await mnMit(id,async function(c){var box=await c.ordnerGesendet();if(box){await c.anhaengen(box,M.roh);c.box=null}return box})}catch(e){abgelegt=''}
  return {ok:true,empfaenger:M.empf.length,gesendetOrdner:abgelegt,msgid:M.msgid,direkt:true}}
async function mnAktion(a,b){b=b||{};
  if(a==='konto-erkennen'){var adr=String(b.adresse||'').trim();if(!validEmail(adr))throw mnFehler('Ungültige Adresse.','anfrage');var e=await mnErkennen(adr);return {ok:true,gefunden:!!e,ergebnis:e}}
  if(a==='konto-pruefen')return mnPruefen(b);
  if(a==='post-liste')return mnListeHolen(b);
  if(a==='post-holen')return mnHolen(b,false);
  if(a==='post-markieren')return mnHolen(b,true);
  if(a==='mail-senden')return mnSenden(b);
  if(a==='konto-loeschen'){mnPassWeg(String(b.id||''));return {ok:true}}
  throw mnFehler('Unbekannte Aktion.','anfrage')}
/* Ein Konto läuft auf diesem Gerät direkt, wenn die Leitung da ist und hier ein Passwort liegt */
function mnDirekt(id){return mnDa()&&mnPassDa(id)}
var MN_AKT={'konto-erkennen':1,'konto-pruefen':1,'post-liste':1,'post-holen':1,'post-markieren':1,'mail-senden':1,'konto-loeschen':1};
/* Weiche: Konten-Aktionen direkt (diese App mit Leitung), sonst über sync.php */
async function ekRuf(q,o){o=o||{};var a=(/(?:^|&)a=([^&]+)/.exec(q)||[])[1]||'',b=o.body||{};
  if(MN_AKT[a]&&mnDa()){if(a==='konto-erkennen'||a==='konto-pruefen')return mnAktion(a,b);var id=a==='mail-senden'?b.konto:b.id;if(id&&mnPassDa(id))return mnAktion(a,b)}
  if(a!=='mail-senden')return egRuf(q,o);
  /* Bricht die Verbindung zum Webspace erst nach dem Hochladen ab, ist offen, ob die E-Mail draussen ist */
  var t0=Date.now();try{return await egRuf(q,o)}catch(e){var c=String(e&&e.egCode||'');if(/^http(408|502|504|52\d)$/.test(c)||(c==='netz'&&Date.now()-t0>8000))throw mnFehler(MN_UNKLAR,'unklar');throw e}}
if(typeof window!=='undefined'&&window.__TAURI_INTERNALS__)mnTauriPruefen().then(function(){try{if(MN.tauri&&typeof S!=='undefined'&&S.tab==='mail')stay()}catch(e){}});

