/* ⟪Baustein konten⟫ */

/* ---------- 2.20: E-Mail-Konten mit Anmeldung beim Anbieter, alles an einem Ort ----------
   Ein Konto = E-Mail-Adresse + Name + Passwort. Die App meldet sich über die eigene sync.php beim Anbieter an
   (IMAP oder POP3 für den Eingang, SMTP für den Versand); das Passwort liegt dort nur verschlüsselt (App-Schlüssel).
   Gmail und Microsoft sind bewusst nicht eingebunden: solche Adressen gehen über die Mail-App des Geräts.
   Alle Mail-Einstellungen stehen unter E-Mail › Einstellungen: Konten · Signatur · Vorlagen.
   settings.mailKonten = [{id, adresse, name, inh:'team'|Benutzer-ID, geprueft, fehler, proto}], settings.mailZweck = {firma, rechnung, service}.
   Die bisherigen Felder (sendMail/mail2, mailTeam, antwortMail, mailRechnung, mailService) werden daraus gefüllt,
   damit Signatur, PDFs und ältere Geräte unverändert weiterarbeiten. */
(function(){var st=document.createElement('style');st.textContent=
  '.ekst{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;padding:2px 9px;border-radius:999px;background:var(--surface-2);color:var(--ink-2);white-space:nowrap;vertical-align:middle;margin-left:6px}'+
  '.ekst svg{width:13px;height:13px}.ekst.ok{background:var(--ok-soft);color:var(--ok)}.ekst.err{background:var(--warn-soft);color:var(--warn)}'+
  '.ekrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 0;border-bottom:1px solid var(--line)}.ekrow>div:first-child{flex:1 1 240px;min-width:0}'+
  '.ekrow b{overflow-wrap:anywhere}.ekrow small{display:block;color:var(--ink-3);font-size:13px;overflow-wrap:anywhere;margin-top:2px}.ekrow .actions{margin:0}'+
  '.ekgrp{margin:16px 0 0;font-size:13px;font-weight:600;color:var(--ink-3)}'+
  '.ekres{margin:12px 0 0}.ekres:empty{display:none}.ekzeile{display:flex;gap:8px;align-items:flex-start;padding:3px 0;font-size:15px}.ekzeile>span:first-child{flex:none;width:18px;font-weight:700}'+
  '.ekzeile.ok{color:var(--ok)}.ekzeile.err{color:var(--warn)}.ekzeile .notr{overflow-wrap:anywhere}'+
  '.ekerk{font-size:14px;color:var(--ink-2);margin:8px 0 0;padding:8px 12px;border-radius:10px;background:var(--surface-2)}.ekerk:empty{display:none}'+
  '.ekman summary{cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center}'+
  '.ekmini{display:flex;flex-direction:column;gap:6px;font-size:14px;margin:4px 0}.ekmini>div{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}'+
  '.ekzweck{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}.ekzweck .pill{font-size:11.5px;padding:1px 8px}'+
  '.ekwart{display:flex;gap:10px;align-items:center;margin:10px 0 0;font-size:15px}.ekwart i{width:16px;height:16px;border-radius:50%;border:2px solid var(--line-strong);border-top-color:var(--btn);animation:ekdreh 1s linear infinite;flex:none}'+
  '@keyframes ekdreh{to{transform:rotate(360deg)}}.eksig{white-space:pre-line;font-size:14px;padding:10px 12px;border-radius:10px;background:var(--surface-2);margin-top:6px}'+
  '.kmseg{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}.kmseg button{min-height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--line-strong);background:var(--surface);font-size:15px;color:var(--ink)}'+
  '.kmseg button[aria-pressed="true"]{background:var(--btn);border-color:var(--btn);color:var(--btn-ink)}.kmseg .cnt{color:inherit;opacity:.8;font-size:13px}';
  document.head.appendChild(st)})();

var EK={dlg:null,pruefen:false};
function ekSt(){var s={};try{s=settings()}catch(e){}return s}
function ekKonten(){var L=ekSt().mailKonten;return Array.isArray(L)?L.filter(function(k){return k&&k.id&&validEmail(String(k.adresse||''))}):[]}
function ekZweck(){return ekSt().mailZweck||{}}
function ekMein(){return (Auth.user&&Auth.user.id)||''}
function ekNeuId(){var a=new Uint8Array(8);crypto.getRandomValues(a);return egHex(a)}
function ekVb(){return (typeof EG!=='undefined'&&EG.vb)||null}
/* Server mit Konten (sync.php ab Version 5) und Schlüssel der App vorhanden */
function ekSrvDa(){if(!srvBereit()||!egSrvKey())return false;var vb=ekVb();return !vb||(+vb.sync||0)>=5}
function ekSrvListe(){var vb=ekVb();return vb&&Array.isArray(vb.konten)?vb.konten:null}
/* Konten aus den Einstellungen, ergänzt um den Stand auf dem Server (sofern geladen) */
function ekAlle(){var S=ekSrvListe(),L=ekKonten().map(function(k){var o=Object.assign({},k);
    if(S){var s=S.filter(function(x){return x.id===k.id})[0]||null;o.srv=s;
      if(s){o.geprueft=s.geprueft?s.geprueft*1000:0;o.fehler=s.geprueft?'':(s.fehler||'');o.proto=(s.ein&&s.ein.proto)||o.proto}
      else if(o.geprueft&&!o.ein){o.geprueft=0;o.weg=true}}
    return o});
  if(S)S.forEach(function(s){if(!L.some(function(k){return k.id===s.id}))L.push({id:s.id,adresse:s.adresse,name:s.name||'',inh:'team',srv:s,geprueft:s.geprueft?s.geprueft*1000:0,fehler:s.geprueft?'':(s.fehler||''),proto:s.ein&&s.ein.proto,nurSrv:true})});
  return L}
function ekKonto(id){return ekAlle().filter(function(k){return k.id===id})[0]||null}
function ekGehoertMir(k){return k.inh==='team'||k.inh===ekMein()||!rec(k.inh)}
function ekStatus(k){if(!srvBereit())return 'app';if(k.geprueft)return 'ok';return k.fehler?'fehler':'offen'}
function ekStatusHTML(k){var s=ekStatus(k);
  return s==='ok'?'<span class="ekst ok">'+I.check+'<span>Geprüft</span></span>':s==='fehler'?'<span class="ekst err"><span>Anmeldung fehlgeschlagen</span></span>':
    s==='app'?'<span class="ekst"><span>Über die Mail-App</span></span>':'<span class="ekst"><span>Nicht geprüft</span></span>'}
/* Fehlertext des Servers: Meldung und Hinweis getrennt übersetzbar (unbekannte Rohtexte bleiben, wie sie sind) */
function ekFehlerHTML(t){t=String(t||'').trim();if(!t)return '';var i=t.indexOf(' – ');
  return i<0?'<span>'+esc(t)+'</span>':'<span>'+esc(t.slice(0,i))+'</span> – <span>'+esc(t.slice(i+3))+'</span>'}
function ekPersonName(id){var u=rec(id);return u?(kmPersonName(u)||u.name||''):''}
function ekZuEinst(seite){navTo('mail',{kmSeite:seite||'konten'})}

/* ---------- bisherige Adressen übernehmen (Admin; einmal und laufend für Adressen von älteren Geräten) ---------- */
function ekImport(){if(!Auth.unlocked||!isAdmin())return false;var st=settings(),erst=!Array.isArray(st.mailKonten),L=erst?[]:st.mailKonten.slice(),Z=Object.assign({},st.mailZweck||{}),neu=false;
  var hat=function(a){a=String(a||'').trim().toLowerCase();return L.filter(function(k){return String(k.adresse||'').toLowerCase()===a})[0]||null};
  var add=function(a,name,inh){a=String(a||'').trim();if(!a||!validEmail(a))return null;var k=hat(a);if(k)return k;k={id:ekNeuId(),adresse:a,name:String(name||'').trim(),inh:inh};L.push(k);neu=true;return k};
  benutzer().filter(function(u){return !u.disabled&&!u.deleted}).forEach(function(u){var n=kmPersonName(u)||u.name||'';add(u.sendMail,n,u.id);add(u.mail2,n,u.id)});
  (Array.isArray(st.mailTeam)?st.mailTeam:[]).forEach(function(p){if(p)add(p.a,p.n,'team')});
  var f=add(st.antwortMail||(erst?st.email:''),firmaName()||'','team');if(f&&erst&&!Z.firma)Z.firma=f.id;
  var r=add(st.mailRechnung,firmaName()||'','team');if(r&&erst&&!Z.rechnung)Z.rechnung=r.id;
  var s2=add(st.mailService,firmaName()||'','team');if(s2&&erst&&!Z.service)Z.service=s2.id;
  var m=st.mailSrv||{};if(m.aktiv&&m.absender){var k=add(m.absender,m.name||firmaName()||'','team');if(k&&m.art==='smtp'&&m.host&&!k.vorlage){k.vorlage={aus:{host:m.host,port:m.port||587,sich:m.sicherheit||'starttls'},benutzer:m.benutzer||''};neu=true}}
  if(!neu&&!erst)return false;
  st.mailKonten=L;st.mailZweck=Z;saveSettings(st);return true}
/* Konten -> bisherige Felder (nach jeder Änderung hier) */
function ekAltNachziehen(){var st=settings(),L=Array.isArray(st.mailKonten)?st.mailKonten:[],Z=st.mailZweck||{},adr=function(id){var k=L.filter(function(x){return x.id===id})[0];return k?k.adresse:''};
  if(isAdmin()){st.mailTeam=L.filter(function(k){return k.inh==='team'}).map(function(k){return {n:k.name||'Team',a:k.adresse,url:''}});
    st.antwortMail=adr(Z.firma);st.mailRechnung=adr(Z.rechnung);st.mailService=adr(Z.service);saveSettings(st)}
  benutzer().forEach(function(u){if(!isAdmin()&&u.id!==ekMein())return;var M=L.filter(function(k){return k.inh===u.id}),a=M[0]?M[0].adresse:'',b=M[1]?M[1].adresse:'';
    if((u.sendMail||'')===a&&(u.mail2||'')===b)return;u.sendMail=a;u.mail2=b;touch(u,{now:true});if(u.id===ekMein()&&Auth.user)Auth.user.sendMail=a})}
function ekSpeichern(f){var st=settings();st.mailKonten=Array.isArray(st.mailKonten)?st.mailKonten.slice():[];st.mailZweck=Object.assign({},st.mailZweck||{});f(st);saveSettings(st);ekAltNachziehen()}

/* ---------- Anbieter: bekannte Einstellungen (falls der Server nichts findet) ---------- */
var EK_ANB=[
  [/^(gmail|googlemail)\.com$/,'Gmail',null,null,'nein'],
  [/^(outlook|hotmail|live|msn)\.[a-z.]+$/,'Microsoft',null,null,'nein'],
  [/^(proton\.me|pm\.me|protonmail\.(com|ch))$/,'Proton Mail',null,null,'proton'],
  [/^(icloud|me|mac)\.com$/,'iCloud',['imap','imap.mail.me.com',993,'ssl'],['smtp.mail.me.com',587,'starttls'],'app'],
  [/^(yahoo|ymail)\.[a-z.]+$/,'Yahoo',['imap','imap.mail.yahoo.com',993,'ssl'],['smtp.mail.yahoo.com',465,'ssl'],'app'],
  [/^aol\.[a-z.]+$/,'AOL',['imap','imap.aol.com',993,'ssl'],['smtp.aol.com',465,'ssl'],'app'],
  [/^gmx\.(net|de|at|ch|com)$/,'GMX',['imap','imap.gmx.net',993,'ssl'],['mail.gmx.net',465,'ssl'],'imapan'],
  [/^web\.de$/,'WEB.DE',['imap','imap.web.de',993,'ssl'],['smtp.web.de',587,'starttls'],'imapan'],
  [/^bluewin\.ch$/,'Swisscom (bluewin)',['imap','imaps.bluewin.ch',993,'ssl'],['smtpauths.bluewin.ch',465,'ssl'],''],
  [/^t-online\.de$/,'Telekom',['imap','secureimap.t-online.de',993,'ssl'],['securesmtp.t-online.de',465,'ssl'],'telekom'],
  [/^posteo\.(de|net)$/,'Posteo',['imap','posteo.de',993,'ssl'],['posteo.de',465,'ssl'],''],
  [/^mailbox\.org$/,'mailbox.org',['imap','imap.mailbox.org',993,'ssl'],['smtp.mailbox.org',465,'ssl'],''],
  [/^ik\.me$/,'Infomaniak',['imap','mail.infomaniak.com',993,'ssl'],['mail.infomaniak.com',465,'ssl'],''],
  [/^libero\.it$/,'Libero',['imap','imapmail.libero.it',993,'ssl'],['smtp.libero.it',465,'ssl'],''],
  [/^orange\.fr$/,'Orange',['imap','imap.orange.fr',993,'ssl'],['smtp.orange.fr',465,'ssl'],''],
  [/^yandex\.[a-z]+$/,'Yandex',['imap','imap.yandex.com',993,'ssl'],['smtp.yandex.com',465,'ssl'],'app'],
  [/^(mail|inbox|list|bk)\.ru$/,'Mail.ru',['imap','imap.mail.ru',993,'ssl'],['smtp.mail.ru',465,'ssl'],'app']];
var EK_TIPP={nein:'Gmail und Microsoft sind nicht eingebunden. Solche Adressen gehen über die Mail-App des Geräts.',
  proton:'Proton Mail geht nur mit der Proton Mail Bridge auf einem Computer. Solche Adressen gehen über die Mail-App des Geräts.',
  app:'Dieser Anbieter verlangt ein App-spezifisches Passwort. Es wird in den Konto-Einstellungen des Anbieters erstellt.',
  imapan:'Bei GMX und WEB.DE muss der Zugriff über POP3 und IMAP zuerst in den Einstellungen des Postfachs eingeschaltet werden.',
  telekom:'Telekom: Dafür braucht es das separate E-Mail-Passwort (im Kundencenter festlegen).',
  vermutet:'Nichts gefunden: Die Server sind nur vermutet. Die richtigen Angaben stehen beim Anbieter, oft unter «E-Mail-Programm einrichten».'};
function ekAnbieter(adr){var d=String(adr||'').split('@')[1]||'';d=d.toLowerCase();for(var i=0;i<EK_ANB.length;i++)if(EK_ANB[i][0].test(d))return EK_ANB[i];return null}
function ekStdPort(proto,sich){return proto==='smtp'?(sich==='ssl'?465:587):proto==='pop3'?(sich==='ssl'?995:110):(sich==='ssl'?993:143)}
function ekNichtDabei(host){return /(^|\.)(gmail|googlemail|google)\.com$|office365\.com$|outlook\.com$|hotmail\.com$|live\.com$/i.test(String(host||''))}

/* ---------- E-Mail › Einstellungen: Konten · Signatur · Vorlagen ---------- */
function ekSegHTML(cur){var L=[['konten','Konten'],['signatur','Signatur']];if(isAdmin())L.push(['vorlagen','Vorlagen']);
  return '<div class="kmseg" role="group">'+L.map(function(x){return '<button type="button" data-act="ek-seite" data-v="'+x[0]+'" aria-pressed="'+(cur===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'}
function ekZeileHTML(k,Z){var z=[],srv=srvBereit();if(Z.firma===k.id)z.push('Geschäftsadresse');if(Z.rechnung===k.id)z.push('Rechnungen und Mahnungen');if(Z.service===k.id)z.push('Offerten und Service');
  var info=k.geprueft?'<span>'+(k.proto==='pop3'?'Eingang POP3':'Eingang IMAP')+'</span> · <span>Versand SMTP</span>':
    k.fehler?ekFehlerHTML(k.fehler):k.weg?'<span>Auf dem Server nicht mehr eingerichtet: bitte neu prüfen.</span>':srv?'<span>Noch nicht beim Anbieter angemeldet.</span>':'<span>Gesendet wird über die Mail-App des Geräts.</span>';
  var darf=isAdmin()||k.inh===ekMein();
  return '<div class="ekrow"><div><b class="notr">'+esc(k.adresse)+'</b>'+ekStatusHTML(k)+'<small>'+(k.name?'<span class="notr">'+esc(k.name)+'</span> · ':'')+info+'</small>'+
    (z.length?'<div class="ekzweck">'+z.map(function(x){return '<span class="pill">'+x+'</span>'}).join('')+'</div>':'')+'</div>'+
    (darf?'<div class="actions"><button type="button" class="btn sm'+(srv&&!k.geprueft?' primary':'')+'" data-act="ek-dlg" data-id="'+esc(k.id)+'">'+(srv&&!k.geprueft?'Anmelden und prüfen':'Ändern')+'</button></div>':'')+'</div>'}
function ekKontenHTML(){try{ekImport()}catch(e){}var L=ekAlle(),Z=ekZweck(),srv=srvBereit(),me=ekMein(),adm=isAdmin();
  var U=benutzer().filter(function(u){return !u.disabled&&!u.deleted}),team=L.filter(function(k){return k.inh==='team'||!rec(k.inh)});
  var h='<div class="card" id="ekCard"><h2>E-Mail-Konten</h2>'+
    (!srv?'<div class="note warn" style="margin:0 0 10px">Ohne eigenen Server kann die App Konten nicht beim Anbieter anmelden. Gesendet wird dann über die Mail-App des Geräts. Posteingang und direkter Versand brauchen den Server: Admin › Abgleich & Geräte.</div>':
      !ekSrvDa()?'<div class="note warn" style="margin:0 0 10px">Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.</div>':
      '<p class="hint" style="margin:0 0 4px">Ein Konto = E-Mail-Adresse, Name und Passwort. Die App meldet sich beim Anbieter an und sendet und empfängt danach direkt.</p>');
  var mein=L.filter(function(k){return k.inh===me});
  h+='<div class="ekgrp">Meine Konten</div>'+(mein.length?mein.map(function(k){return ekZeileHTML(k,Z)}).join(''):'<div class="emptyline">Noch kein eigenes Konto.</div>')+
    '<div class="actions" style="margin-top:8px"><button type="button" class="btn'+(mein.length?'':' primary')+'" data-act="ek-dlg" data-inh="'+esc(me)+'">'+I.plus+(mein.length?'Zweites Konto verbinden':'Mein Konto verbinden')+'</button></div>';
  h+='<div class="ekgrp">Gemeinsame Konten (Team)</div>'+(team.length?team.map(function(k){return ekZeileHTML(k,Z)}).join(''):'<div class="emptyline">Noch kein gemeinsames Konto, zum Beispiel info@ oder service@.</div>')+
    (adm?'<div class="actions" style="margin-top:8px"><button type="button" class="btn" data-act="ek-dlg" data-inh="team">'+I.plus+'Gemeinsames Konto hinzufügen</button></div>':'');
  if(adm){var andere=U.filter(function(u){return u.id!==me});
    if(andere.length)h+='<div class="ekgrp">Konten der Mitarbeitenden</div>'+andere.map(function(u){var M=L.filter(function(k){return k.inh===u.id});
      var pn=kmPersonName(u)||u.name||'';return M.length?M.map(function(k){return k.name===pn?ekZeileHTML(k,Z):ekZeileHTML(k,Z).replace('<small>','<small><span class="notr">'+esc(pn)+'</span> · ')}).join(''):
        '<div class="ekrow"><div><span class="notr">'+esc(kmPersonName(u)||u.name||'')+'</span><small>Noch kein Konto.</small></div><div class="actions"><button type="button" class="btn sm" data-act="ek-dlg" data-inh="'+esc(u.id)+'">Konto verbinden</button></div></div>'}).join('')}
  h+='</div>';
  if(adm&&L.length){var opt=function(sel,leer){return '<option value="">'+leer+'</option>'+L.map(function(k){return '<option value="'+esc(k.id)+'"'+(sel===k.id?' selected':'')+' class="notr">'+esc(k.adresse)+'</option>'}).join('')};
    h+='<div class="card"><h2>Geschäftsadresse</h2><p class="hint" style="margin:0 0 8px">Steht in den PDFs und unter den E-Mails als Kontakt der Firma.</p><div class="grid">'+
      '<label class="fld"><span class="lab">Geschäftsadresse der Firma</span><select data-ekzweck="firma">'+opt(Z.firma,'(keine)')+'</select></label>'+
      (Z.rechnung?'<label class="fld"><span class="lab">Rechnungen und Mahnungen</span><select data-ekzweck="rechnung">'+opt(Z.rechnung,'Person, die schreibt')+'</select></label>':'')+
      (Z.service?'<label class="fld"><span class="lab">Offerten und Service</span><select data-ekzweck="service">'+opt(Z.service,'Person, die schreibt')+'</select></label>':'')+'</div></div>'}
  if(srv&&!EK.vbGeladen){EK.vbGeladen=true;setTimeout(function(){egStatusLaden(true).then(function(){if(S.tab==='mail'&&S.kmSeite==='konten')stay()})},0)}
  return h}
function ekSignaturHTML(){var r=meRec()||{},adm=isAdmin();
  return '<div class="card"><h2>Text unter deinen E-Mails</h2><p class="hint" style="margin:0 0 8px">So endet jede E-Mail. Leer lassen: Name, Funktion, Firma, Telefon und E-Mail.</p><div class="grid">'+
    (adm?'<label class="fld"><span class="lab">Name unter den E-Mails</span><input data-kmprof="anzeige" value="'+esc(r.anzeige||'')+'" placeholder="'+esc(kmSt().unterzeichner||'')+'"></label>':'')+
    '<label class="fld"><span class="lab">Funktion</span><input data-kmprof="funktion" value="'+esc(r.funktion||'')+'" placeholder="z. B. Büroleitung"></label>'+
    '<label class="fld"><span class="lab">Direktnummer</span><input data-kmprof="telDirekt" type="tel" inputmode="tel" value="'+esc(r.telDirekt||'')+'"></label>'+
    '<label class="fld wide"><span class="lab">Eigener Text (freiwillig)</span><textarea data-kmprof="signatur" rows="4" placeholder="Leer: Name, Funktion, Firma, Telefon und E-Mail">'+esc(r.signatur||'')+'</textarea></label></div>'+
    '<div class="eksig notr" id="ekSigVor">'+esc(kmSignatur().join('\n')||'–')+'</div></div>'}
function ekVorlagenHTML(){if(!isAdmin())return '';var h='';try{h=kmAdminHTMLV220()}catch(e){}var i=h.indexOf('<div class="card"><h2>Vorlagen für E-Mails');return i>=0?h.slice(i):h}
function ekEinstHTML(){var s=S.kmSeite;if(s==='vorlagen'&&!isAdmin())s='konten';
  return ekSegHTML(s)+(s==='signatur'?ekSignaturHTML():s==='vorlagen'?ekVorlagenHTML():ekKontenHTML())}
var kmAdminHTMLV220=kmAdminHTML;kmAdminHTML=function(){return ekKontenHTML()};
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.getAttribute&&t.getAttribute('data-kmprof')&&document.getElementById('ekSigVor')){setTimeout(function(){var v=document.getElementById('ekSigVor');if(v)v.textContent=kmSignatur().join('\n')||'–'},0)}});

/* ---------- Dialog: Konto verbinden (E-Mail-Adresse, Name, Passwort) ---------- */
function ekDialog(id,inhVor){if(!Auth.unlocked)return;if(!pMail()){lehrlingStop('E-Mail-Konten');return}
  var k=id?ekKonto(id):null,adm=isAdmin(),me=ekMein(),srv=srvBereit();if(k&&!adm&&k.inh!==me){toast('Dieses Konto verwaltet der Admin.');return}
  var inh=k?k.inh:(inhVor||me);if(!adm&&inh!==me)inh=me;
  var s=k&&k.srv,v=(k&&k.vorlage)||{},ein=(s&&s.ein)||v.ein||{proto:'imap',host:'',port:993,sich:'ssl'},aus=(s&&s.aus)||v.aus||{host:'',port:465,sich:'ssl'},ben=(s&&s.benutzer)||v.benutzer||'';
  EK.dlg={id:k?k.id:'',inh:inh,hatGeheim:!!s,erk:''};
  var wem=inh==='team'?'<span>Gemeinsames Konto (Team)</span>':(inh===me?'<span>Mein Konto</span>':'<span>Konto von</span> <span class="notr">'+esc(ekPersonName(inh))+'</span>');
  var sel=function(idv,val,L){return '<select id="'+idv+'">'+L.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===val?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'};
  openDialog('<h2>'+(k?'E-Mail-Konto':'E-Mail-Konto verbinden')+'</h2><p class="hint" style="margin:0 0 8px">'+wem+'</p>'+
    (!srv?'<div class="note warn" style="margin:0 0 10px">Ohne eigenen Server prüft die App die Anmeldung nicht. Gesendet wird über die Mail-App des Geräts.</div>':
      !ekSrvDa()?'<div class="note warn" style="margin:0 0 10px">Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.</div>':'')+
    '<div class="grid"><label class="fld"><span class="lab">E-Mail-Adresse</span><input id="ekAdr" type="email" inputmode="email" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(k?k.adresse:'')+'" placeholder="name@firma.ch"'+(k&&s?' readonly':'')+'></label>'+
    '<label class="fld"><span class="lab">Name</span><input id="ekName" value="'+esc(k?k.name||'':(inh==='team'?(firmaName()||''):ekPersonName(inh)))+'" placeholder="So sieht der Empfänger den Absender"></label>'+
    (srv?'<label class="fld wide" id="ekPassBox"><span class="lab">Passwort</span><input id="ekPass" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" placeholder="'+(s?'unverändert lassen':'Passwort des Postfachs')+'"></label>':'')+'</div>'+
    '<div id="ekErk" class="ekerk"></div>'+
    '<details class="ekman" id="ekMan"><summary>Server-Einstellungen</summary><div class="grid">'+
      '<label class="fld"><span class="lab">Eingang</span>'+sel('ekProto',ein.proto||'imap',[['imap','IMAP (empfohlen)'],['pop3','POP3']])+'</label>'+
      '<label class="fld"><span class="lab">Server für den Eingang</span><input id="ekEinHost" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(ein.host||'')+'" placeholder="z. B. imap.firma.ch"></label>'+
      '<label class="fld"><span class="lab">Verschlüsselung</span>'+sel('ekEinSich',ein.sich||'ssl',[['ssl','SSL/TLS'],['starttls','STARTTLS']])+'</label>'+
      '<label class="fld"><span class="lab">Port</span><input id="ekEinPort" type="number" inputmode="numeric" min="1" max="65535" value="'+(+ein.port||993)+'"></label>'+
      '<label class="fld"><span class="lab">Server für den Versand (SMTP)</span><input id="ekAusHost" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(aus.host||'')+'" placeholder="z. B. smtp.firma.ch"></label>'+
      '<label class="fld"><span class="lab">Verschlüsselung</span>'+sel('ekAusSich',aus.sich||'ssl',[['ssl','SSL/TLS'],['starttls','STARTTLS']])+'</label>'+
      '<label class="fld"><span class="lab">Port</span><input id="ekAusPort" type="number" inputmode="numeric" min="1" max="65535" value="'+(+aus.port||465)+'"></label>'+
      '<label class="fld"><span class="lab">Benutzername</span><input id="ekBen" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(ben)+'" placeholder="meist die E-Mail-Adresse"></label></div>'+
      '<p class="hint" style="margin:4px 0 0">Nur nötig, wenn die App den Anbieter nicht findet. Die Angaben stehen beim Anbieter, oft unter «E-Mail-Programm einrichten».</p></details>'+
    '<div id="ekRes" class="ekres"></div>'+
    '<div class="foot">'+(k?'<button type="button" class="btn ghost" data-act="ek-weg" data-id="'+esc(k.id)+'">'+I.trash+'Entfernen</button>':'')+'<button type="button" class="btn" data-act="dlg-close">Abbrechen</button>'+
      (srv?'<button type="button" class="btn" data-act="ek-ohne" id="ekOhneBtn" hidden>Nur Adresse speichern</button><button type="button" class="btn primary" data-act="ek-pruefen"'+(ekSrvDa()?'':' disabled')+'>Anmelden und prüfen</button>':'<button type="button" class="btn primary" data-act="ek-ohne">Speichern</button>')+'</div>',{wide:true,modal:true});
  if(k)ekErkHinweis(k.adresse,'');else{var a=document.getElementById('ekAdr');if(a)setTimeout(function(){try{a.focus()}catch(e){}},50)}}
function ekG(id){var x=document.getElementById(id);return x?String(x.value||'').trim():''}
function ekS(id,v){var x=document.getElementById(id);if(x)x.value=v==null?'':v}
function ekFelderSetzen(ein,aus,ben){if(ein){ekS('ekProto',ein.proto||'imap');ekS('ekEinHost',ein.host);ekS('ekEinSich',ein.sich||'ssl');ekS('ekEinPort',ein.port||ekStdPort(ein.proto,ein.sich))}
  if(aus){ekS('ekAusHost',aus.host);ekS('ekAusSich',aus.sich||'ssl');ekS('ekAusPort',aus.port||ekStdPort('smtp',aus.sich))}if(ben!=null)ekS('ekBen',ben)}
/* Hinweis zum Anbieter; bei Gmail, Microsoft und Proton: nicht eingebunden (nur Adresse für die Mail-App) */
function ekErkHinweis(adr,anb,tipp){var e=document.getElementById('ekErk');if(!e)return;var a=ekAnbieter(adr),T=tipp||(a&&a[4])||'';if(!T&&(ekNichtDabei(ekG('ekEinHost'))||ekNichtDabei(ekG('ekAusHost'))))T='nein';
  e.innerHTML=(anb&&T!=='nein'?'<div><span>Erkannt:</span> <b class="notr">'+esc(anb)+'</b></div>':'')+(T&&EK_TIPP[T]?'<div>'+EK_TIPP[T]+'</div>':'');
  var nein=T==='nein'||T==='proton',b=document.querySelector('[data-act="ek-pruefen"]'),o=document.getElementById('ekOhneBtn'),p=document.getElementById('ekPassBox');
  if(b)b.disabled=nein||!(e2Bruecke()||ekSrvDa());if(o)o.hidden=!nein;if(p)p.style.display=nein?'none':''}
/* Adresse eingegeben: Anbieter erkennen (bekannte Liste, sonst der Server wie Thunderbird) */
async function ekErkennen(){var d=EK.dlg;if(!d)return;var adr=ekG('ekAdr');if(!validEmail(adr)||d.erk===adr.toLowerCase())return;d.erk=adr.toLowerCase();
  if(d.hatGeheim)return;var a=ekAnbieter(adr),dom=adr.split('@')[1];
  if(a){if(a[2]&&!d.hand)ekFelderSetzen({proto:a[2][0],host:a[2][1],port:a[2][2],sich:a[2][3]},{host:a[3][0],port:a[3][1],sich:a[3][2]},adr);ekErkHinweis(adr,a[1]);return}
  var e=document.getElementById('ekErk');if(e)e.innerHTML='<div class="ekwart"><i></i><span>Einstellungen des Anbieters werden gesucht …</span></div>';
  var r=null;if(e2Bruecke()||srvBereit()){try{r=await ekRuf('a=konto-erkennen',{body:{adresse:adr},timeout:30000})}catch(x){r=null}}
  if(!EK.dlg||EK.dlg!==d||ekG('ekAdr').toLowerCase()!==d.erk)return;
  var g=r&&r.gefunden&&r.ergebnis;
  if(d.hand){ekErkHinweis(adr,g?g.anbieter||'':'');return}
  if(g&&Array.isArray(g.server)){var E=g.server.filter(function(x){return x.art==='ein'}),A=g.server.filter(function(x){return x.art==='aus'}),e1=E.filter(function(x){return x.proto==='imap'})[0]||E[0],a1=A[0];
    if(e1||a1){ekFelderSetzen(e1?{proto:e1.proto,host:e1.host,port:e1.port,sich:e1.sich==='keine'?'starttls':e1.sich}:null,a1?{host:a1.host,port:a1.port,sich:a1.sich==='keine'?'starttls':a1.sich}:null,(e1&&e1.benutzer)||adr);
      ekErkHinweis(adr,g.anbieter||'',(e1&&e1.oauth)||ekNichtDabei(e1&&e1.host)?'nein':'');return}}
  ekFelderSetzen({proto:'imap',host:'mail.'+dom,port:993,sich:'ssl'},{host:'mail.'+dom,port:465,sich:'ssl'},adr);
  var m=document.getElementById('ekMan');if(m)m.open=true;ekErkHinweis(adr,'','vermutet')}
function ekWerte(){var adr=ekG('ekAdr');
  return {id:(EK.dlg&&EK.dlg.id)||'',adresse:adr,name:ekG('ekName'),ein:{proto:ekG('ekProto')||'imap',host:ekG('ekEinHost'),port:+ekG('ekEinPort')||0,sich:ekG('ekEinSich')||'ssl'},
    aus:{host:ekG('ekAusHost'),port:+ekG('ekAusPort')||0,sich:ekG('ekAusSich')||'ssl'},benutzer:ekG('ekBen')||adr}}
function ekDoppelt(adr,id){adr=String(adr||'').toLowerCase();return ekKonten().some(function(k){return k.id!==id&&String(k.adresse).toLowerCase()===adr})}
function ekResHTML(r){var z=function(ok,t1,t2){return '<div class="ekzeile '+(ok?'ok':'err')+'"><span>'+(ok?'✓':'✗')+'</span><span>'+t1+(t2?' '+t2:'')+'</span></div>'},n=r.ein&&r.ein.anzahl;
  return z(r.ein.ok,'<span>Eingang:</span>',r.ein.ok?'<span>'+(n==null?'angemeldet':n===1?'angemeldet, 1 Nachricht im Posteingang':'angemeldet, '+n+' Nachrichten im Posteingang')+'</span>':ekFehlerHTML(r.ein.text))+
    z(r.aus.ok,'<span>Versand:</span>',r.aus.ok?'<span>angemeldet</span>':ekFehlerHTML(r.aus.text))}
async function ekPruefen(){var d=EK.dlg;if(!d||EK.pruefen)return;var w=ekWerte(),res=document.getElementById('ekRes'),b=document.querySelector('[data-act="ek-pruefen"]');
  if(!validEmail(w.adresse)){toast('Bitte eine gültige E-Mail-Adresse eintragen.');return}
  if(ekDoppelt(w.adresse,d.id)){toast('Dieses Konto ist schon eingerichtet.');return}
  if(!w.ein.host||!w.aus.host){var m=document.getElementById('ekMan');if(m)m.open=true;toast('Bitte die Server für Eingang und Versand eintragen.');return}
  var body=Object.assign({},w,{speichern:true});if(!body.id)body.id=ekNeuId();
  var pw=(document.getElementById('ekPass')||{}).value||'';if(pw)body.pass=pw;else if(!d.hatGeheim){toast('Bitte das Passwort eintragen.');var p=document.getElementById('ekPass');if(p)p.focus();return}
  EK.pruefen=true;if(b){b.disabled=true;b.textContent='Wird geprüft …'}if(res)res.innerHTML='<div class="ekwart"><i></i><span>Anmeldung beim Anbieter …</span></div>';
  try{if(!egSrvKeySicher())throw egFehler('schluessel','Der Schlüssel für den Server fehlt auf diesem Gerät. Bitte zuerst abgleichen.');
    var r=await egRuf('a=konto-pruefen',{key:true,body:body,timeout:150000});
    if(res)res.innerHTML=ekResHTML(r);
    if(r.gespeichert){var kt=r.konto||{};
      ekSpeichern(function(st){var L=st.mailKonten,i=-1;L.forEach(function(x,j){if(x.id===r.id||(d.id&&x.id===d.id))i=j});
        var o=Object.assign({},i>=0?L[i]:{},{id:r.id,adresse:kt.adresse||w.adresse,name:kt.name||w.name,inh:d.inh,geprueft:r.gueltig?Date.now():0,fehler:r.gueltig?'':(kt.fehler||''),proto:w.ein.proto});delete o.vorlage;
        if(i>=0)L[i]=o;else L.push(o);if(!st.mailZweck.firma&&d.inh==='team')st.mailZweck.firma=o.id});
      d.id=r.id;d.hatGeheim=true;var pf=document.getElementById('ekPass');if(pf){pf.value='';pf.placeholder='unverändert lassen'}
      audit((r.gueltig?'E-Mail-Konto geprüft: ':'E-Mail-Konto: Anmeldung fehlgeschlagen: ')+w.adresse);
      try{await egStatusLaden(true)}catch(e){}
      if(r.gueltig){toast('Konto geprüft und gespeichert.');setTimeout(function(){if(EK.dlg===d){closeDialog();EK.dlg=null;stay();try{peAbrufen(false)}catch(e){}}},1400);return}}
    else if(res)res.insertAdjacentHTML('beforeend','<p class="hint" style="margin:6px 0 0">Nichts gespeichert. Bitte die Angaben prüfen und nochmals versuchen.</p>')}
  catch(x){if(res)res.innerHTML='<div class="ekzeile err"><span>✗</span><span>'+ekFehlerHTML(egFehlerText(x))+'</span></div>'}
  finally{EK.pruefen=false;if(b&&b.isConnected){b.disabled=false;b.textContent='Anmelden und prüfen'}}}
/* nur die Adresse (ohne Server oder bei Gmail/Microsoft): Versand über die Mail-App des Geräts */
function ekOhne(){var d=EK.dlg;if(!d)return;var w=ekWerte();if(!validEmail(w.adresse)){toast('Bitte eine gültige E-Mail-Adresse eintragen.');return}
  if(ekDoppelt(w.adresse,d.id)){toast('Dieses Konto ist schon eingerichtet.');return}
  ekSpeichern(function(st){var L=st.mailKonten,i=-1;L.forEach(function(x,j){if(d.id&&x.id===d.id)i=j});
    var o=Object.assign({},i>=0?L[i]:{},{id:d.id||ekNeuId(),adresse:w.adresse,name:w.name,inh:d.inh});o.vorlage={ein:w.ein,aus:w.aus,benutzer:w.benutzer};if(i>=0)L[i]=o;else L.push(o)});
  closeDialog();EK.dlg=null;toast('Gespeichert. Gesendet wird über die Mail-App des Geräts.');stay()}
function ekWeg(id){var k=ekKonto(id);if(!k)return;if(!isAdmin()&&k.inh!==ekMein()){toast('Dieses Konto verwaltet der Admin.');return}
  confirmDialog('E-Mail-Konto entfernen?','Die App sendet und empfängt danach nicht mehr über dieses Konto. Gespeicherte E-Mails bleiben. Beim Anbieter bleibt alles, wie es ist.','Entfernen',async function(){
    if(k.srv||k.geprueft){try{await egRuf('a=konto-loeschen',{body:{id:k.id}})}catch(x){if(!(x&&x.egCode==='netz')){toast(egFehlerText(x));return}}}
    ekSpeichern(function(st){st.mailKonten=st.mailKonten.filter(function(x){return x.id!==k.id});['firma','rechnung','service'].forEach(function(z){if(st.mailZweck[z]===k.id)delete st.mailZweck[z]})});
    audit('E-Mail-Konto entfernt: '+k.adresse);EK.dlg=null;try{await egStatusLaden(true)}catch(e){}toast('Entfernt.');stay()},true)}

/* ---------- Schreiben: «Von» aus den Konten, Senden über das geprüfte Konto ---------- */
var postfaecherV220=postfaecher;postfaecher=function(){var L=[];try{L=ekAlle().filter(ekGehoertMir)}catch(e){}if(!L.length)return postfaecherV220.apply(this,arguments);
  var me=ekMein(),Z=ekZweck(),ok=L.some(e2Nutzbar),out=[],seen={};
  L.filter(function(k){return k.inh===me}).concat(L.filter(function(k){return k.inh!==me})).forEach(function(k){var a=k.adresse.toLowerCase();if(seen[a]||(ok&&!e2Nutzbar(k)))return;seen[a]=1;
    out.push({n:k.name||(k.inh===me?'Mein Postfach':(Z.firma===k.id?'Geschäftsadresse':'Team')),a:k.adresse,url:'',team:k.inh!==me?1:0,konto:e2Nutzbar(k)?k.id:'',ok:e2Nutzbar(k),proto:k.proto||'',id:k.id})});
  return out};
function ekVonKonto(){var el=document.getElementById('kmFrom'),a=el?String(el.value||'').toLowerCase():'';if(!a)return null;
  return ekAlle().filter(function(k){return ekGehoertMir(k)&&e2Nutzbar(k)&&k.adresse.toLowerCase()===a})[0]||null}
function ekVonAktualisieren(){var sel=document.getElementById('kmFrom');if(!sel)return;var k=ekVonKonto(),pf=postfaecher();
  [].forEach.call(sel.options,function(o){var p=pf.filter(function(x){return x.a===o.value})[0];if(p&&!o.dataset.ek){o.dataset.ek='1';o.className='notr';o.textContent=p.a+' · '+p.n}});
  var hint=sel.parentNode&&sel.parentNode.querySelector('.fhint');
  if(hint&&ekKonten().length){hint.textContent=k?'Wird direkt über dieses Konto gesendet.':(e2Bruecke()||ekSrvDa()?'Nicht angemeldet: Versand über die Mail-App des Geräts.':'In der Mail-App dasselbe Konto wählen.')}
  /* 2.24.1: Sendet ohnehin die Mail-App des Geräts, wählt man den Absender dort: «Von» ausblenden, nur der Hinweis bleibt */
  var irgend=false;try{irgend=ekAlle().some(function(x){return ekGehoertMir(x)&&e2Nutzbar(x)})}catch(e){}
  sel.style.display=k||irgend?'':'none';if(!k&&!irgend&&hint)hint.textContent='Nicht angemeldet: Versand über die Mail-App des Geräts.';
  var kp=document.getElementById('kmKopie');if(kp){var l=kp.closest('label');if(l)l.style.display=k&&k.proto!=='pop3'?'none':''}
  /* mit geprüftem Konto nur «Abbrechen» und «Senden» */
  [].forEach.call(document.querySelectorAll('.dialog [data-act="km-copy"],.dialog [data-act="km-sms-from"]'),function(x){x.style.display=k?'none':''});
  try{kmSendRefresh()}catch(e){}}
var kmSendBtnsHTMLV220=kmSendBtnsHTML;kmSendBtnsHTML=function(){var k=null;try{k=ekVonKonto()}catch(e){}if(k)return '<button class="btn primary" data-act="km-direkt">'+I.mail+'Senden</button>';return kmSendBtnsHTMLV220.apply(this,arguments)};
var kmWieTextV220=kmWieText;kmWieText=function(){var k=null;try{k=ekVonKonto()}catch(e){}if(!k)return kmWieTextV220.apply(this,arguments);
  return k.proto==='pop3'?'«Senden» schickt die E-Mail direkt über dieses Konto, mit Anhängen.':'«Senden» schickt die E-Mail direkt über dieses Konto, mit Anhängen. Eine Kopie liegt danach im Ordner «Gesendet».'};
var kmComposeV220=kmCompose;kmCompose=function(o){o=o||{};var r=kmComposeV220.apply(this,arguments);KM.bezug=o.bezug||null;KM.antwortAuf=o.antwortAuf||null;
  try{if(Array.isArray(o.dateien)&&o.dateien.length){KM.dateien=o.dateien.slice();var x=document.getElementById('kmAnh');if(x){var f=x.closest('.fld');if(f){var d=document.createElement('div');d.innerHTML=kmAnhHTML();f.replaceWith(d.firstChild)}}}
    var sel=document.getElementById('kmFrom');if(sel&&o.from)[].forEach.call(sel.options,function(op){if(op.value.toLowerCase()===String(o.from).toLowerCase())sel.value=op.value});
    ekVonAktualisieren();if(ekSrvDa()&&!EG.vb&&!EG.vbLaedt)egStatusLaden(true).then(function(){ekVonAktualisieren()})}catch(e){console.warn(e)}return r};
document.addEventListener('change',function(ev){var t=ev.target;if(t&&t.id==='kmFrom')ekVonAktualisieren()},true);
var kmDirektV220=kmDirekt;kmDirekt=async function(){var k=null;try{k=ekVonKonto()}catch(e){}if(!k)return kmDirektV220.apply(this,arguments);
  if(EG.senden)return;var v=kmWerte();if(!v.to&&!v.bcc){toast('Bitte einen Empfänger eintragen.');return}if(!kmAdressenOk(v)){toast('Eine E-Mail-Adresse ist ungültig.');return}
  var b=document.querySelector('[data-act="km-direkt"]');if(b){b.disabled=true;b.textContent='Wird gesendet …'}EG.senden=true;
  try{var A=await kmAnhaenge(),liste=function(s){return String(s||'').split(/[,;]\s*/).map(function(x){return x.trim()}).filter(Boolean)},bcc=liste(v.bcc),kopie=document.getElementById('kmKopie');
    if(k.proto==='pop3'&&kopie&&kopie.checked&&bcc.indexOf(k.adresse)<0)bcc.push(k.adresse);
    var anh=A.map(function(f){return {name:f.name,typ:f.mime,b64:b64e(f.bytes)}}),gr=anh.reduce(function(s,a){return s+a.b64.length},0)+v.body.length*2+4096;
    var dir=mnDirekt(k.id);if(dir){if(gr>MN.MAILMAX*1.33)throw egFehler('groesse','Die Anhänge sind zu gross (höchstens etwa '+Math.floor(MN.MAILMAX/1048576*0.74)+' MB).')}else{if(!EG.vb)await egStatusLaden(true);if(gr>egMaxBytes())throw egFehler('groesse','Die Anhänge sind zu gross für den Webspace (höchstens etwa '+Math.floor(egMaxBytes()/1048576*0.74)+' MB).')}
    var body={konto:k.id,an:liste(v.to),cc:liste(v.cc),bcc:bcc,betreff:v.subject,text:v.body,anhaenge:anh};
    if(KM.bezug&&KM.bezug.id){body.bezug=KM.bezug.id;body.referenzen=(KM.bezug.refs||[]).slice(-11).concat([KM.bezug.id])}
    var r=await ekRuf('a=mail-senden',{key:true,body:body,timeout:420000});
    var m=kmLog(v,dir?'Direkt':'Server',A.map(function(f){return f.name}));if(m){m.konto=k.id;if(r&&r.msgid)m.msgid=String(r.msgid).slice(0,200);if(KM.antwortAuf)m.antwortAuf=KM.antwortAuf;touch(m,{now:true})}
    try{if(KM.antwortAuf)peBeantwortet(KM.antwortAuf)}catch(e){}
    KM.bezug=null;KM.antwortAuf=null;closeDialog();stay();toast('Gesendet'+(A.length?' (mit '+(A.length===1?'1 Anhang':A.length+' Anhängen')+')':'')+'.')}
  catch(x){toast(egFehlerText(x));if(b){b.disabled=false;b.innerHTML=I.mail+'Senden'}}
  finally{EG.senden=false}};
/* Empfänger suchen: auch Aufträge (Nummer, Titel, Kunde) – die Adresse des Kunden und der Auftrag sind dann übernommen */
var kmTrefferV220=kmTreffer;kmTreffer=function(q){var out=kmTrefferV220.apply(this,arguments);q=String(q||'').toLowerCase().trim();if(q.length<2)return out;
  var w=q.split(/\s+/),hit=function(t){t=String(t||'').toLowerCase();return w.every(function(x){return t.indexOf(x)>=0})},A=[];
  recs('auftrag').forEach(function(a){if(a.archiviert)return;var k=kundeOf(a);if(!k||!validEmail(String(k.email||'')))return;
    if(hit([a.nr,a.titel,a.geraet,kName(k),k.firma,k.kundenNr].join(' ')))A.push({a:k.email,n:(a.nr?a.nr+' · ':'')+(kShort(k)||''),s:'Auftrag'+(a.titel?' · '+a.titel:''),kid:k.id,aid:a.id,at:a.updatedAt||0})});
  A.sort(function(x,y){return y.at-x.at});return out.concat(A.slice(0,5)).slice(0,12)};
document.addEventListener('click',function(ev){var h=ev.target&&ev.target.closest&&ev.target.closest('[data-km-hit]');if(!h)return;var box=document.getElementById('kmHits'),x=box&&box._hits&&box._hits[+h.getAttribute('data-km-hit')];
  if(x&&x.aid&&KM.ctx){KM.ctx.auftragId=x.aid;if(!KM.ctx.kundeId)KM.ctx.kundeId=x.kid;setTimeout(function(){var x2=document.getElementById('kmAnh');if(x2){var f=x2.closest('.fld');if(f){var d=document.createElement('div');d.innerHTML=kmAnhHTML();f.replaceWith(d.firstChild);try{kmSendRefresh()}catch(e){}}}},0)}},true);

/* ---------- Andere Seiten: keine Mail-Felder mehr, nur ein Verweis ---------- */
function ekVerweisHTML(){var me=ekMein(),L=ekAlle().filter(function(k){return k.inh===me});
  return '<div class="fld wide"><span class="lab">E-Mail</span><div class="ekmini">'+(L.length?L.map(function(k){return '<div><span class="notr">'+esc(k.adresse)+'</span>'+ekStatusHTML(k)+'</div>'}).join(''):'<div><span class="hint">Noch kein eigenes Konto.</span></div>')+
    '</div><div class="actions" style="margin-top:4px"><button type="button" class="btn sm" data-act="ek-einst">'+I.sliders+'E-Mail-Einstellungen</button></div></div>'}
if(typeof profilHTML==='function'){var profilHTMLV220=profilHTML;profilHTML=function(){var h=profilHTMLV220.apply(this,arguments);try{var mk='<!--ekprof-->',n=0;
    h=h.replace(/<label class="fld wide"><span class="lab">Absender-E-Mail<\/span>[\s\S]*?<\/label>/,function(){n++;return mk}).replace(/<label class="fld"><span class="lab">Zweites Postfach \(optional\)<\/span>[\s\S]*?<\/label>/,'');
    var i=h.indexOf('data-kmprof=');if(i>0){var a=h.lastIndexOf('<div class="grid" style="margin:8px 0 0">',i),z=h.indexOf('</div>',h.lastIndexOf('data-kmprof='));if(a>=0&&z>a)h=h.slice(0,a)+h.slice(z+6)}
    h=h.replace(mk,'')}catch(e){console.warn(e)}return h}}
/* Admin › Benutzer: Absender-E-Mail und Webmail ersetzt durch die Konten der Person */
if(typeof userDialog==='function'){var userDialogV220=userDialog;userDialog=function(u){var r=userDialogV220.apply(this,arguments);
  try{var m=document.getElementById('nuMail'),w=document.getElementById('nuWeb'),f=m&&m.closest('.fld');if(w&&w.closest('.fld'))w.closest('.fld').style.display='none';
    if(f&&!document.getElementById('ekNu')){f.style.display='none';var L=u&&u.id?ekAlle().filter(function(k){return k.inh===u.id}):[],d=document.createElement('div');d.className='fld';d.id='ekNu';
      d.innerHTML='<span class="lab">E-Mail</span><div class="ekmini">'+(L.length?L.map(function(k){return '<div><span class="notr">'+esc(k.adresse)+'</span>'+ekStatusHTML(k)+'</div>'}).join(''):'<div><span class="hint">Noch kein Konto.</span></div>')+
        '</div><span class="fhint">Konten verbinden: E-Mail › Einstellungen.</span>';if(L.length)f.parentNode.insertBefore(d,f.nextSibling)}}catch(e){console.warn(e)}return r}}
/* Admin › Firma: «Geschäfts-E-Mail» kommt aus den Konten (ohne Konten bleibt das Eingabefeld für den Start) */
function ekFirmaFeld(){if(!Auth.unlocked)return;var L=null;
  [].forEach.call(document.querySelectorAll('input[data-set="antwortMail"]:not([data-ek])'),function(inp){if(L===null)L=ekKonten();inp.setAttribute('data-ek','1');if(!L.length)return;
    var Z=ekZweck(),k=L.filter(function(x){return x.id===Z.firma})[0],d=document.createElement('div');d.className='ekmini';
    d.innerHTML='<div><span class="notr">'+esc(k?k.adresse:'–')+'</span><button type="button" class="linkbtn inline" data-act="ek-einst">E-Mail-Einstellungen</button></div>';
    inp.style.display='none';inp.parentNode.insertBefore(d,inp.nextSibling);var hi=inp.parentNode.querySelector('.fhint');if(hi)hi.style.display='none'})}
(function(){var t=0;try{new MutationObserver(function(){if(t)return;t=requestAnimationFrame(function(){t=0;try{ekFirmaFeld()}catch(e){}})}).observe(document.body,{childList:true,subtree:true})}catch(e){}})();
/* Admin › Webseite & Shop: statt «E-Mails direkt senden» der Verweis auf die Konten */
if(typeof egVerbindenHTML==='function'){var egVerbindenHTMLV220=egVerbindenHTML;egVerbindenHTML=function(){var h=egVerbindenHTMLV220.apply(this,arguments);try{
    var i=h.indexOf('<div class="egline"><div><b>'+I.mail+'<span>E-Mails direkt senden</span>');if(i<0)return h;var j=h.indexOf('</div></div>',h.indexOf('<div class="actions">',i));if(j<0)return h;
    var n=ekAlle().filter(function(k){return k.geprueft}).length;
    return h.slice(0,i)+'<div class="egline"><div><b>'+I.mail+'<span>E-Mail-Konten</span></b><small>'+(n?(n===1?'1 Konto geprüft':n+' Konten geprüft'):'Noch kein Konto geprüft')+'</small></div><div class="actions"><button type="button" class="btn" data-act="ek-einst">E-Mail-Einstellungen</button></div></div>'+h.slice(j+12)}catch(e){return h}}}

/* ---------- Klicks ---------- */
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset)return;
  if(t.dataset.ekzweck){if(!isAdmin())return;var z=t.dataset.ekzweck,v=t.value;ekSpeichern(function(st){if(v)st.mailZweck[z]=v;else delete st.mailZweck[z]});toast('Gespeichert');return}
  if(!EK.dlg)return;
  if(t.id==='ekAdr'){ekErkennen();return}
  if(t.id==='ekProto'||t.id==='ekEinSich'){var p=document.getElementById('ekEinPort');if(p&&[993,143,995,110,0].indexOf(+p.value||0)>=0)p.value=ekStdPort(ekG('ekProto'),ekG('ekEinSich'));return}
  if(t.id==='ekAusSich'){var p2=document.getElementById('ekAusPort');if(p2&&[465,587,25,0].indexOf(+p2.value||0)>=0)p2.value=ekStdPort('smtp',ekG('ekAusSich'));return}
  if(t.id==='ekEinHost'||t.id==='ekAusHost')ekErkHinweis(ekG('ekAdr'),'')},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&ev.target&&ev.target.id==='ekAdr'){ev.preventDefault();ekErkennen()}},true);
document.addEventListener('input',function(ev){var t=ev.target;if(EK.dlg&&t&&/^ek(EinHost|EinPort|AusHost|AusPort|Ben)$/.test(t.id))EK.dlg.hand=true},true);
document.addEventListener('click',function(ev){var t=ev.target&&ev.target.closest&&ev.target.closest('[data-act="adm-tile"][data-t="mailcfg"],[data-act="km-admin"]');
  if(t&&Auth.unlocked){ev.preventDefault();ev.stopPropagation();ekZuEinst('konten');return}
  var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="ek-"]');if(!b||b.disabled||!Auth.unlocked)return;var a=b.dataset.act;
  ev.preventDefault();ev.stopPropagation();
  if(a==='ek-einst'){closeDialog();ekZuEinst('konten');return}
  if(a==='ek-seite'){S.kmSeite=b.dataset.v;stay();return}
  if(a==='ek-dlg'){ekDialog(b.dataset.id||'',b.dataset.inh||'');return}
  if(a==='ek-pruefen'){ekPruefen();return}if(a==='ek-ohne'){ekOhne();return}
  if(a==='ek-weg'){ekWeg(b.dataset.id);return}},true);

