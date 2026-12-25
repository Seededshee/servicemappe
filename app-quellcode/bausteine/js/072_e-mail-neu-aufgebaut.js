/* ⟪Baustein email222⟫ */
/* ===== 2.22: E-Mail neu aufgebaut =====
   Alles zur E-Mail an einem Ort: Der Briefumschlag oben öffnet «E-Mail» mit Eingang · Gesendet · Einstellungen,
   oben der Knopf «Neue E-Mail». Geschäftskontakte haben eine eigene Seite «Kontakte» (Mehr › Kontakte).
   Ein Konto ist eine Adresse mit Passwort. In der Android-, Windows- und Mac-App meldet sich die App direkt beim Anbieter
   an (mailnetz.js), das Passwort bleibt auf dem Gerät. Browser und iPhone gehen über die eigene sync.php, sonst über die
   Mail-App des Geräts. Beim Start und danach alle 5 Minuten holt die App neue Post. Im Schreibfenster gibt es nur noch
   einen Knopf zum Senden: «Senden» (direkt oder über den Server) oder «Mit Mail-App senden». */
(function(){var st=document.createElement('style');st.textContent=
  '.e2kopf{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px}.e2kopf h2{margin:0}'+
  '.e2kl{display:flex;flex-direction:column;gap:6px;margin:0 0 10px}.e2kz{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:14px}.e2kz .notr{font-weight:600;overflow-wrap:anywhere}'+
  '.e2kz .e2kt{color:var(--ink-3)}.e2dot{width:9px;height:9px;border-radius:50%;flex:none;background:var(--ink-3)}.e2dot.ok{background:var(--ok)}.e2dot.warn,.e2dot.err{background:var(--warn)}'+
  '.e2kz .btn{margin-left:auto}.e2fehl{margin:0 0 6px;font-size:13.5px}.e2zuletzt{margin:-4px 0 10px;font-size:13px;color:var(--ink-3)}'+
  '.e2los{margin:6px 0 10px 20px;padding:0;font-size:15px;line-height:1.5}.e2det{margin:14px 0 0}.e2det>summary{cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center;gap:8px;list-style:none}'+
  '.e2det>summary::-webkit-details-marker{display:none}.e2det>summary::before{content:"\\25B8";font-size:13px}.e2det[open]>summary::before{content:"\\25BE"}'+
  '.e2vorl{margin:0 0 14px}.e2vorl>summary{cursor:pointer;list-style:none;display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--line-strong);background:var(--surface);font-weight:600}'+
  '.e2vorl>summary::-webkit-details-marker{display:none}.e2vorl[open]>summary{margin-bottom:10px}'+
  '.kmbtn{position:relative}.kmbtn .e2nb{position:absolute;top:-4px;right:-4px;margin:0}.kmbtn .e2nb[hidden]{display:none!important}#ekOhneBtn[hidden]{display:none!important}'+
  '.dialog [data-act="km-copy"],.dialog [data-act="km-sms-from"]{display:none!important}';
  document.head.appendChild(st)})();

/* ---------- Konto auf diesem Gerät ---------- */
function e2Bruecke(){try{return mnDa()}catch(e){return false}}
function e2Status(k){if(!k)return 'mailapp';var d=false,s=false;try{d=mnDirekt(k.id)}catch(e){}if(d)return 'direkt';
  try{s=ekSrvDa()&&!!(k.srv&&k.srv.geprueft)}catch(e){}if(s)return 'server';
  if(e2Bruecke())return 'passwort';
  try{if(ekSrvDa())return k.fehler?'fehler':'offen'}catch(e){}
  return 'mailapp'}
function e2Nutzbar(k){var s=e2Status(k);return s==='direkt'||s==='server'}
var E2_ST={direkt:['ok','Angemeldet auf diesem Gerät'],server:['ok','Angemeldet über den Server'],passwort:['warn','Auf diesem Gerät anmelden'],
  offen:['warn','Noch nicht angemeldet'],fehler:['err','Anmeldung fehlgeschlagen'],mailapp:['','Über die Mail-App']};
ekStatusHTML=function(k){var mein=true;try{mein=ekGehoertMir(k)}catch(e){}
  if(!mein)return k.geprueft?'<span class="ekst ok">'+I.check+'<span>Eingerichtet</span></span>':'<span class="ekst"><span>Noch nicht angemeldet</span></span>';
  var x=E2_ST[e2Status(k)];return '<span class="ekst'+(x[0]==='ok'?' ok':x[0]?' err':'')+'">'+(x[0]==='ok'?I.check:'')+'<span>'+x[1]+'</span></span>'};
function e2MeineKonten(){try{return ekAlle().filter(ekGehoertMir)}catch(e){return []}}
/* Neue Version installieren: Die App auf dem Gerät hat die eigene Leitung noch nicht (nur die HTML-Datei ist neu) */
function e2AltHTML(){var alt=false;try{alt=mnAlteApp()}catch(e){}
  return alt?'<div class="note warn" style="margin:0 0 10px">Für die direkte Verbindung bitte die neue Version der App installieren (Android: neue APK, Windows und Mac: neue Installationsdatei). Bis dahin geht es über den eigenen Server oder die Mail-App.</div>':''}

/* ---------- Seite «E-Mail»: Eingang · Gesendet · Einstellungen ---------- */
mailTabHTML=function(){var s=S.kmSeite||'post';if(s==='kontakte')return kontakteTabHTML();
  var einst=/^(einst|konten|signatur|vorlagen)$/.test(s),n=e2NeuZahl();
  var seg='<div class="kmseg" role="group">'+[['post','Eingang'],['aus','Gesendet'],['einst','Einstellungen']].map(function(x){var on=x[0]==='einst'?einst:s===x[0];
    return '<button type="button" data-act="pe-seite" data-v="'+x[0]+'" aria-pressed="'+on+'">'+x[1]+(x[0]==='post'?' <span class="cnt">'+(n||'')+'</span>':'')+'</button>'}).join('')+'</div>';
  var top='<div class="kmtop"><button type="button" class="btn primary" data-act="mail-new">'+I.mail+'Neue E-Mail</button><button type="button" class="btn" data-act="km-rs">'+I.users+'Rundschreiben</button></div>';
  if(einst)return seg+e2EinstHTML();
  if(s==='aus')return seg+top+kmAusgangHTML();
  var web='';try{if(egNeuZahl())web=egListeHTML(30)||''}catch(e){}
  return seg+top+pePostHTML()+web};

/* Eingang: zuerst die Konten mit ihrem Stand auf diesem Gerät, dann die Nachrichten */
function e2LosHTML(){var me=ekMein(),kann=e2Bruecke()||ekSrvDa();
  return '<h2>E-Mail einrichten</h2><ol class="e2los"><li>«Konto verbinden» antippen.</li><li>E-Mail-Adresse und Passwort eingeben, wie in jedem Mail-Programm.</li><li>Die App sucht die Server selbst und prüft die Anmeldung.</li></ol>'+
    '<p class="hint" style="margin:0 0 10px">'+(kann?'Danach holt die App neue E-Mails von selbst, beim Start und alle 5 Minuten.':'In dieser Version sendet die App ohne Anmeldung über die Mail-App des Geräts. Den Eingang gibt es in der Android-, Windows- und Mac-App oder mit eigenem Server.')+'</p>'+
    e2AltHTML()+'<div class="actions"><button type="button" class="btn primary" data-act="ek-dlg" data-inh="'+esc(me)+'">'+I.plus+'Konto verbinden</button></div>'}
function e2KontoZeilenHTML(L){return '<div class="e2kl">'+L.map(function(k){var s=e2Status(k),x=E2_ST[s],f=PE.fehler[k.id];
    return '<div class="e2kz"><span class="e2dot '+(f?'err':x[0])+'"></span><span class="notr">'+esc(k.adresse)+'</span><span class="e2kt">'+(f?'<span>Abholen ging nicht</span>':'<span>'+x[1]+'</span>')+'</span>'+
      (!e2Nutzbar(k)&&s!=='mailapp'?'<button type="button" class="btn sm primary" data-act="ek-dlg" data-id="'+esc(k.id)+'">Anmelden</button>':'')+'</div>'+
      (f?'<div class="note warn e2fehl"><span class="notr">'+esc(k.adresse)+'</span>: '+ekFehlerHTML(f)+'</div>':'')}).join('')+'</div>'}
pePostHTML=function(){var A=e2MeineKonten(),K=peKonten(),h='<div class="card" id="pePost">';
  if(!A.length)return h+e2LosHTML()+'</div>';
  h+='<div class="e2kopf"><h2>Eingang</h2>'+(K.length?'<button type="button" class="btn sm" data-act="pe-abrufen"'+(PE.laedt?' disabled':'')+'>'+I.sync+(PE.laedt?'Wird abgerufen …':'Abrufen')+'</button>':'')+'</div>'+e2AltHTML()+e2KontoZeilenHTML(A);
  if(PE.am)h+='<p class="e2zuletzt"><span>Zuletzt abgerufen</span> <span class="notr">'+esc(fmtStamp(PE.am).split(', ')[1]||'')+'</span></p>';
  if(!K.length)return h+'<p class="hint" style="margin:0">'+(e2Bruecke()||ekSrvDa()?'Nach der Anmeldung holt die App die E-Mails von selbst.':'Den Eingang liest die App in der Android-, Windows- und Mac-App direkt, im Browser und auf dem iPhone über den eigenen Server. Bis dahin: E-Mails in der Mail-App des Geräts lesen.')+'</p></div>';
  var L=peAlle(),F=peFiltern(L),cnt=function(f){var o=PE.filter;PE.filter=f;var n=peFiltern(L).length;PE.filter=o;return n};
  if(K.length>1)h+='<div class="pechips" role="group"><button type="button" data-act="pe-konto" data-v="" aria-pressed="'+!PE.konto+'">Alle Konten</button>'+K.map(function(k){return '<button type="button" data-act="pe-konto" data-v="'+esc(k.id)+'" aria-pressed="'+(PE.konto===k.id)+'" class="notr">'+esc(k.adresse)+'</button>'}).join('')+'</div>';
  h+='<div class="pechips" role="group">'+[['neu','Neu'],['alle','Alle'],['kunden','Kunden'],['ohne','Nicht zugeordnet'],['erledigt','Erledigt']].map(function(x){var n=x[0]==='neu'||x[0]==='ohne'?cnt(x[0]):0;
    return '<button type="button" data-act="pe-filter" data-v="'+x[0]+'" aria-pressed="'+(PE.filter===x[0])+'">'+x[1]+(n?' <span class="cnt">'+n+'</span>':'')+'</button>'}).join('')+'</div>';
  h+=F.length?F.slice(0,PE.zeigen).map(peZeileHTML).join(''):'<div class="emptyline">'+(PE.filter==='neu'?'Keine neuen E-Mails.':'Keine E-Mails.')+'</div>';
  var mehrSrv=K.some(function(k){return (PE.info[k.id]||{}).mehr});
  if(F.length>PE.zeigen||PE.rest||mehrSrv)h+='<div class="actions" style="margin-top:10px">'+(F.length>PE.zeigen?'<button type="button" class="btn sm" data-act="pe-mehr">Mehr anzeigen</button>':'')+
    (PE.rest?'<button type="button" class="btn sm" data-act="pe-abrufen">Weitere abholen</button>':mehrSrv&&PE.filter!=='neu'?'<button type="button" class="btn sm" data-act="pe-aelter">Ältere vom Server holen</button>':'')+'</div>';
  if(!PE.am&&!PE.laedt)setTimeout(function(){peAbrufen(false)},0);
  return h+'</div>'};

/* Gesendet: nur Gesendetes, verständlich beschriftet */
var E2_VIA={'Server':'Gesendet','Direkt':'Gesendet','Mail-App':'An die Mail-App übergeben','Teilen':'Geteilt','E-Mail-Datei':'Als E-Mail-Datei gespeichert'};
var kmAusgangV222=kmAusgang;kmAusgang=function(){return kmAusgangV222.apply(this,arguments).filter(function(x){return x.via!=='Eingang'}).map(function(x){if(E2_VIA[x.via])x.via=E2_VIA[x.via];return x})};
var kmAusgangHTMLV222=kmAusgangHTML;kmAusgangHTML=function(){return kmAusgangHTMLV222.apply(this,arguments).replace('<h2>Postausgang <span class="cnt">','<h2>Gesendet <span class="cnt">').replace('<span class="vh">Postausgang durchsuchen</span>','<span class="vh">Gesendete durchsuchen</span>')};

/* ---------- Einstellungen: eine Seite mit Konten, Geschäftsadresse, Signatur und Vorlagen ---------- */
function e2ZeileHTML(k,Z,pn){var z=[];if(Z.firma===k.id)z.push('Geschäftsadresse');if(Z.rechnung===k.id)z.push('Rechnungen und Mahnungen');if(Z.service===k.id)z.push('Offerten und Service');
  var mein=ekGehoertMir(k),s=mein?e2Status(k):(k.geprueft?'eingerichtet':'offen'),me=ekMein(),darf=isAdmin()||k.inh===me;
  var info=s==='direkt'?'<span>'+(k.proto==='pop3'?'Eingang POP3':'Eingang IMAP')+'</span> · <span>Versand SMTP</span>'+(k.srv&&k.srv.geprueft?' · <span>Auch über den Server</span>':''):s==='server'?'<span>Über den eigenen Server</span>':
    s==='passwort'?'<span>Das Passwort einmal auf diesem Gerät eingeben.</span>':s==='fehler'?ekFehlerHTML(k.fehler):s==='offen'?'<span>Noch nicht beim Anbieter angemeldet.</span>':
    s==='eingerichtet'?'':'<span>Gesendet wird über die Mail-App des Geräts.</span>';
  var los=mein&&(s==='passwort'||s==='offen'||s==='fehler');
  return '<div class="ekrow"><div><b class="notr">'+esc(k.adresse)+'</b>'+ekStatusHTML(k)+'<small>'+(pn?'<span class="notr">'+esc(pn)+'</span>'+(info?' · ':''):k.name?'<span class="notr">'+esc(k.name)+'</span>'+(info?' · ':''):'')+info+'</small>'+
    (z.length?'<div class="ekzweck">'+z.map(function(x){return '<span class="pill">'+x+'</span>'}).join('')+'</div>':'')+'</div>'+
    (darf||los?'<div class="actions"><button type="button" class="btn sm'+(los?' primary':'')+'" data-act="ek-dlg" data-id="'+esc(k.id)+'">'+(los?'Anmelden':'Ändern')+'</button></div>':'')+'</div>'}
function e2AbsenderHTML(L,Z){var opt=function(sel,leer){return '<option value="">'+leer+'</option>'+L.map(function(k){return '<option value="'+esc(k.id)+'"'+(sel===k.id?' selected':'')+' class="notr">'+esc(k.adresse)+'</option>'}).join('')};
  return '<div class="card"><h2>Geschäftsadresse</h2><p class="hint" style="margin:0 0 8px">Steht in den PDFs und Signaturen als Kontakt der Firma.</p><div class="grid">'+
    '<label class="fld"><span class="lab">Geschäftsadresse der Firma</span><select data-ekzweck="firma">'+opt(Z.firma,'(keine)')+'</select></label>'+
    (Z.rechnung?'<label class="fld"><span class="lab">Rechnungen und Mahnungen</span><select data-ekzweck="rechnung">'+opt(Z.rechnung,'Person, die schreibt')+'</select></label>':'')+
    (Z.service?'<label class="fld"><span class="lab">Offerten und Service</span><select data-ekzweck="service">'+opt(Z.service,'Person, die schreibt')+'</select></label>':'')+'</div></div>'}
function e2EinstHTML(){try{ekImport()}catch(e){}var L=ekAlle(),Z=ekZweck(),me=ekMein(),adm=isAdmin();
  var mein=L.filter(function(k){return k.inh===me}),team=L.filter(function(k){return k.inh==='team'||!rec(k.inh)});
  var h='<div class="card" id="ekCard"><h2>E-Mail-Konten</h2><p class="hint" style="margin:0 0 6px">Ein Konto ist eine E-Mail-Adresse mit Passwort, wie in jedem Mail-Programm.'+
    (e2Bruecke()?' Das Passwort bleibt auf diesem Gerät. Auf jedem weiteren Gerät einmal anmelden.':'')+'</p>'+e2AltHTML();
  if(!e2Bruecke()&&srvBereit()&&!ekSrvDa())h+='<div class="note warn" style="margin:0 0 10px">'+'Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.'+'</div>';
  h+='<div class="ekgrp">Meine Konten</div>'+(mein.length?mein.map(function(k){return e2ZeileHTML(k,Z)}).join(''):'<div class="emptyline">Noch kein eigenes Konto.</div>')+
    '<div class="actions" style="margin-top:8px"><button type="button" class="btn'+(mein.length?'':' primary')+'" data-act="ek-dlg" data-inh="'+esc(me)+'">'+I.plus+(mein.length?'Zweites Konto verbinden':'Mein Konto verbinden')+'</button></div>';
  h+='<div class="ekgrp">Gemeinsame Konten (Team)</div>'+(team.length?team.map(function(k){return e2ZeileHTML(k,Z)}).join(''):'<div class="emptyline">Noch kein gemeinsames Konto, zum Beispiel info@ oder service@.</div>')+
    (adm?'<div class="actions" style="margin-top:8px"><button type="button" class="btn" data-act="ek-dlg" data-inh="team">'+I.plus+'Gemeinsames Konto hinzufügen</button></div>':'');
  if(adm){var U=benutzer().filter(function(u){return !u.disabled&&!u.deleted&&u.id!==me});
    if(U.length)h+='<details class="e2det"><summary>Konten der Mitarbeitenden</summary>'+U.map(function(u){var M=L.filter(function(k){return k.inh===u.id}),pn=kmPersonName(u)||u.name||'';
      return M.length?M.map(function(k){return e2ZeileHTML(k,Z,pn)}).join(''):'<div class="ekrow"><div><span class="notr">'+esc(pn)+'</span><small>Noch kein Konto.</small></div><div class="actions"><button type="button" class="btn sm" data-act="ek-dlg" data-inh="'+esc(u.id)+'">Konto verbinden</button></div></div>'}).join('')+'</details>'}
  h+='</div>';
  if(adm&&L.length)h+=e2AbsenderHTML(L,Z);
  h+=ekSignaturHTML();
  if(adm){var v='';try{v=ekVorlagenHTML()}catch(e){}if(v)h+='<details class="e2vorl"><summary>Vorlagen für E-Mails</summary>'+v+'</details>'}
  if(srvBereit()&&!EK.vbGeladen){EK.vbGeladen=true;setTimeout(function(){egStatusLaden(true).then(function(){if(S.tab==='mail'&&/^(einst|konten)$/.test(S.kmSeite||''))stay()})},0)}
  return h}

/* ---------- Konto verbinden: direkt (App mit Leitung) oder über den Server ---------- */
/* Häkchen «Auch über den eigenen Server»: gesetzt → Konto mit Passwort verschlüsselt auf den Server, sonst dort entfernen */
/* Rückgabe: '' (alles gut oder nichts zu tun) oder HTML mit dem Grund */
async function e2SrvAbgleich(id,body,pw,vorher){var c=document.getElementById('ekSrv'),f='';if(!c)return '';var will=!!c.checked;
  try{if(!ekSrvDa())return ''}catch(e){return ''}
  if(will){var p=pw;if(!p){try{p=await mnPassLesen(id)}catch(e){p=null}}
    if(!p)return '<span>Für den Server bitte das Passwort nochmals eintragen.</span>';
    if(!egSrvKeySicher())return '<span>Der Schlüssel für den Server fehlt auf diesem Gerät. Bitte zuerst abgleichen.</span>';
    try{var sr=await egRuf('a=konto-pruefen',{key:true,body:Object.assign({},body,{id:id,pass:p,speichern:true}),timeout:150000});
      if(sr&&sr.gespeichert===false)f='<span>Auf dem Server nicht gespeichert.</span>';else audit('E-Mail-Konto auch über den Server: '+(body.adresse||''))}
    catch(x){f='<span>Auf dem Server nicht gespeichert.</span> <span>'+esc(egFehlerText(x))+'</span>'}}
  else if(vorher){try{await egRuf('a=konto-loeschen',{body:{id:id}});audit('E-Mail-Konto nicht mehr über den Server: '+(body.adresse||''))}catch(x){f='<span>'+esc(egFehlerText(x))+'</span>'}}
  else return '';
  try{await egStatusLaden(true)}catch(e){}
  return f}
ekDialog=function(id,inhVor){if(!Auth.unlocked)return;if(!pMail()){lehrlingStop('E-Mail-Konten');return}
  var k=id?ekKonto(id):null,adm=isAdmin(),me=ekMein(),kann=e2Bruecke()||ekSrvDa();
  if(k&&!adm&&k.inh!==me&&k.inh!=='team'&&rec(k.inh)){toast('Dieses Konto verwaltet der Admin.');return}
  var nurPw=!!(k&&!adm&&k.inh!==me);   /* gemeinsames Konto: Mitarbeitende melden sich nur auf dem eigenen Gerät an */
  var inh=k?k.inh:(inhVor||me);if(!adm&&inh!==me&&!nurPw)inh=me;
  var s=k&&k.srv,v=(k&&k.vorlage)||{},ein=(k&&k.ein)||(s&&s.ein)||v.ein||{proto:'imap',host:'',port:993,sich:'ssl'},aus=(k&&k.aus)||(s&&s.aus)||v.aus||{host:'',port:465,sich:'ssl'},ben=(k&&k.benutzer)||(s&&s.benutzer)||v.benutzer||'';
  var hat=k?(e2Bruecke()?mnPassDa(k.id):!!s):false;
  /* 2.22.1: Server nur auf Wunsch (Häkchen). Ohne Leitung (Browser, iPhone) geht es nur über den Server. */
  var srvWahl=false;try{srvWahl=e2Bruecke()&&ekSrvDa()&&!nurPw}catch(e){}
  EK.dlg={id:k?k.id:'',inh:inh,hatGeheim:hat,erk:'',nurPw:nurPw,srvVorher:!!(s&&s.geprueft)};
  var wem=inh==='team'?'<span>Gemeinsames Konto (Team)</span>':(inh===me?'<span>Mein Konto</span>':'<span>Konto von</span> <span class="notr">'+esc(ekPersonName(inh))+'</span>');
  var sel=function(idv,val,L){return '<select id="'+idv+'"'+(nurPw?' disabled':'')+'>'+L.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===val?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'};
  var ro=nurPw?' readonly':'';
  openDialog('<h2>'+(k?'E-Mail-Konto':'E-Mail-Konto verbinden')+'</h2><p class="hint" style="margin:0 0 8px">'+wem+'</p>'+
    (!kann?'<div class="note warn" style="margin:0 0 10px">'+(srvBereit()&&!mnAlteApp()?'Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.':mnAlteApp()?'Für die direkte Anmeldung bitte die neue Version der App installieren. Bis dahin sendet die App über die Mail-App des Geräts.':'In dieser Version (Browser) meldet sich die App nur über den eigenen Server an. Ohne Server sendet sie über die Mail-App des Geräts.')+'</div>':'')+
    '<div class="grid"><label class="fld"><span class="lab">E-Mail-Adresse</span><input id="ekAdr" type="email" inputmode="email" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(k?k.adresse:'')+'" placeholder="name@firma.ch"'+(k?' readonly':'')+'></label>'+
    '<label class="fld"><span class="lab">Name</span><input id="ekName" value="'+esc(k?k.name||'':(inh==='team'?(firmaName()||''):ekPersonName(inh)))+'" placeholder="So sieht der Empfänger den Absender"'+ro+'></label>'+
    (kann?'<label class="fld wide" id="ekPassBox"><span class="lab">Passwort</span><input id="ekPass" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" placeholder="'+(hat?'unverändert lassen':'Passwort des Postfachs')+'"></label>':'')+'</div>'+
    (srvWahl?'<label class="chkrow e2srv" style="margin:8px 0 0"><input type="checkbox" id="ekSrv"'+(s&&s.geprueft?' checked':'')+'><span>Auch über den eigenen Server (freiwillig)</span></label>'+
      '<p class="hint e2srvh">Gut für Mailings auf allen Geräten: Jedes Gerät sendet und empfängt dann mit diesem Konto, auch Browser und iPhone, ohne eigene Anmeldung. Das Passwort liegt dafür verschlüsselt auf deinem Server.</p>':
     (kann&&!e2Bruecke()?'<p class="hint e2srvh">Im Browser und auf dem iPhone meldet sich die App über deinen Server an. Das Passwort liegt dort verschlüsselt.</p>':''))+
    '<div id="ekErk" class="ekerk"></div>'+
    '<details class="ekman" id="ekMan"'+(nurPw?' hidden':'')+'><summary>Server-Einstellungen</summary><div class="grid">'+
      '<label class="fld"><span class="lab">Eingang</span>'+sel('ekProto',ein.proto||'imap',[['imap','IMAP (empfohlen)'],['pop3','POP3']])+'</label>'+
      '<label class="fld"><span class="lab">Server für den Eingang</span><input id="ekEinHost" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(ein.host||'')+'" placeholder="z. B. imap.firma.ch"'+ro+'></label>'+
      '<label class="fld"><span class="lab">Verschlüsselung</span>'+sel('ekEinSich',ein.sich==='starttls'?'starttls':'ssl',[['ssl','SSL/TLS'],['starttls','STARTTLS']])+'</label>'+
      '<label class="fld"><span class="lab">Port</span><input id="ekEinPort" type="number" inputmode="numeric" min="1" max="65535" value="'+(+ein.port||993)+'"'+ro+'></label>'+
      '<label class="fld"><span class="lab">Server für den Versand (SMTP)</span><input id="ekAusHost" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(aus.host||'')+'" placeholder="z. B. smtp.firma.ch"'+ro+'></label>'+
      '<label class="fld"><span class="lab">Verschlüsselung</span>'+sel('ekAusSich',aus.sich==='starttls'?'starttls':'ssl',[['ssl','SSL/TLS'],['starttls','STARTTLS']])+'</label>'+
      '<label class="fld"><span class="lab">Port</span><input id="ekAusPort" type="number" inputmode="numeric" min="1" max="65535" value="'+(+aus.port||465)+'"'+ro+'></label>'+
      '<label class="fld"><span class="lab">Benutzername</span><input id="ekBen" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(ben)+'" placeholder="meist die E-Mail-Adresse"'+ro+'></label></div>'+
      '<p class="hint" style="margin:4px 0 0">Nur nötig, wenn die App den Anbieter nicht findet. Die Angaben stehen beim Anbieter, oft unter «E-Mail-Programm einrichten».</p></details>'+
    '<div id="ekRes" class="ekres"></div>'+
    '<div class="foot">'+(k&&!nurPw?'<button type="button" class="btn ghost" data-act="ek-weg" data-id="'+esc(k.id)+'">Entfernen</button>':'')+'<button type="button" class="btn" data-act="dlg-close">Abbrechen</button>'+
      (kann?'<button type="button" class="btn" data-act="ek-ohne" id="ekOhneBtn" hidden>Nur Adresse speichern</button><button type="button" class="btn primary" data-act="ek-pruefen">Anmelden und prüfen</button>':'<button type="button" class="btn primary" data-act="ek-ohne">Speichern</button>')+'</div>',{wide:true,modal:true});
  if(k){ekErkHinweis(k.adresse,'');var p=document.getElementById('ekPass');if(p&&!hat)setTimeout(function(){try{p.focus()}catch(e){}},50)}
  else{var a=document.getElementById('ekAdr');if(a)setTimeout(function(){try{a.focus()}catch(e){}},50)}};
ekPruefen=async function(){var d=EK.dlg;if(!d||EK.pruefen)return;var w=ekWerte(),res=document.getElementById('ekRes'),b=document.querySelector('[data-act="ek-pruefen"]');
  if(!validEmail(w.adresse)){toast('Bitte eine gültige E-Mail-Adresse eintragen.');return}
  if(ekDoppelt(w.adresse,d.id)){toast('Dieses Konto ist schon eingerichtet.');return}
  if(!w.ein.host||!w.aus.host){var m=document.getElementById('ekMan');if(m){m.hidden=false;m.open=true}toast('Bitte die Server für Eingang und Versand eintragen.');return}
  var body=Object.assign({},w,{speichern:true});if(!body.id)body.id=ekNeuId();
  var pw=(document.getElementById('ekPass')||{}).value||'';if(pw)body.pass=pw;else if(!d.hatGeheim){toast('Bitte das Passwort eintragen.');var p=document.getElementById('ekPass');if(p)p.focus();return}
  var direkt=e2Bruecke();
  EK.pruefen=true;if(b){b.disabled=true;b.textContent='Wird geprüft …'}if(res)res.innerHTML='<div class="ekwart"><i></i><span>Anmeldung beim Anbieter …</span></div>';
  try{var r;
    if(direkt)r=await mnAktion('konto-pruefen',body);
    else{if(!egSrvKeySicher())throw egFehler('schluessel','Der Schlüssel für den Server fehlt auf diesem Gerät. Bitte zuerst abgleichen.');r=await egRuf('a=konto-pruefen',{key:true,body:body,timeout:150000})}
    /* 2.22.2: Yandex empfiehlt ausserhalb Russlands imap.ya.ru: klappt der Eingang über imap.yandex.com nicht, diesen Server versuchen */
    if(!(direkt?r.gueltig:r.gespeichert)&&!(r.ein&&r.ein.ok)&&/^imap\.yandex\.(com|ru)$/i.test(w.ein.host||'')){
      if(res)res.innerHTML='<div class="ekwart"><i></i><span>Anmeldung beim Anbieter …</span> <span class="notr">imap.ya.ru</span></div>';
      var b2=JSON.parse(JSON.stringify(body));b2.ein.host='imap.ya.ru';var r2=null;
      try{r2=direkt?await mnAktion('konto-pruefen',b2):await egRuf('a=konto-pruefen',{key:true,body:b2,timeout:150000})}catch(x2){r2=null}
      if(r2&&(direkt?r2.gueltig:r2.gespeichert)&&r2.ein&&r2.ein.ok){r=r2;w.ein.host='imap.ya.ru';body=b2;ekS('ekEinHost','imap.ya.ru')}}
    if(res)res.innerHTML=ekResHTML(r);
    if(direkt?r.gueltig:r.gespeichert){var kt=r.konto||{};
      if(!d.nurPw)ekSpeichern(function(st){var L=st.mailKonten,i=-1;L.forEach(function(x,j){if(x.id===r.id||(d.id&&x.id===d.id))i=j});
        var o=Object.assign({},i>=0?L[i]:{},{id:r.id,adresse:kt.adresse||w.adresse,name:kt.name||w.name,inh:d.inh,geprueft:r.gueltig?Date.now():0,fehler:r.gueltig?'':(kt.fehler||''),proto:w.ein.proto,
          ein:{proto:w.ein.proto,host:w.ein.host,port:w.ein.port,sich:w.ein.sich},aus:{host:w.aus.host,port:w.aus.port,sich:w.aus.sich},benutzer:w.benutzer});delete o.vorlage;
        if(i>=0)L[i]=o;else L.push(o);if(!st.mailZweck.firma&&d.inh==='team')st.mailZweck.firma=o.id});
      d.id=r.id;d.hatGeheim=true;var pf=document.getElementById('ekPass');if(pf){pf.value='';pf.placeholder='unverändert lassen'}
      audit((r.gueltig?'E-Mail-Konto geprüft: ':'E-Mail-Konto: Anmeldung fehlgeschlagen: ')+w.adresse);
      /* 2.22.1: auf dem eigenen Server nur, wenn das Häkchen gesetzt ist (gut für Mailings auf allen Geräten); ohne Häkchen dort entfernen */
      var srvF=(direkt&&r.gueltig&&!d.nurPw)?await e2SrvAbgleich(r.id,body,pw,d.srvVorher):'';
      if(srvF&&res)res.insertAdjacentHTML('beforeend','<div class="ekzeile err"><span>✗</span><span>'+srvF+'</span></div>');
      if(!direkt){try{await egStatusLaden(true)}catch(e){}}
      if(r.gueltig&&srvF){toast('Konto geprüft. Auf dem Server nicht gespeichert.');return}
      if(r.gueltig){toast('Konto geprüft und gespeichert.');setTimeout(function(){if(EK.dlg===d){closeDialog();EK.dlg=null;stay();try{peAbrufen(false)}catch(e){}}},1400);return}}
    else if(res)res.insertAdjacentHTML('beforeend','<p class="hint" style="margin:6px 0 0">Nichts gespeichert. Bitte die Angaben prüfen und nochmals versuchen.</p>')}
  catch(x){if(res)res.innerHTML='<div class="ekzeile err"><span>✗</span><span>'+ekFehlerHTML(egFehlerText(x))+'</span></div>'}
  finally{EK.pruefen=false;if(b&&b.isConnected){b.disabled=false;b.textContent='Anmelden und prüfen'}}};
ekWeg=function(id){var k=ekKonto(id);if(!k)return;if(!isAdmin()&&k.inh!==ekMein()){toast('Dieses Konto verwaltet der Admin.');return}
  confirmDialog('E-Mail-Konto entfernen?','Die App sendet und empfängt danach nicht mehr über dieses Konto. Gespeicherte E-Mails bleiben. Beim Anbieter bleibt alles, wie es ist.','Entfernen',async function(){
    try{mnPassWeg(k.id)}catch(e){}
    if(k.srv&&ekSrvDa()){try{await egRuf('a=konto-loeschen',{body:{id:k.id}})}catch(x){if(!(x&&x.egCode==='netz')){toast(egFehlerText(x));return}}}
    ekSpeichern(function(st){st.mailKonten=st.mailKonten.filter(function(x){return x.id!==k.id});st.mailKontenWeg=Object.assign({},st.mailKontenWeg||{});st.mailKontenWeg[k.id]=k.inh||'team';['firma','rechnung','service'].forEach(function(z){if(st.mailZweck[z]===k.id)delete st.mailZweck[z]})});
    audit('E-Mail-Konto entfernt: '+k.adresse);EK.dlg=null;if(ekSrvDa()){try{await egStatusLaden(true)}catch(e){}}toast('Entfernt.');stay()},true)};

/* ---------- Schreiben: ein Knopf zum Senden ---------- */
kmSendBtnsHTML=function(){var k=null;try{k=ekVonKonto()}catch(e){}
  return k?'<button class="btn primary" data-act="km-direkt">'+I.mail+'Senden</button>':'<button class="btn primary" data-act="km-app">'+I.mail+'Mit Mail-App senden</button>'};
kmWieText=function(){var k=null;try{k=ekVonKonto()}catch(e){}
  if(k)return k.proto==='pop3'?'«Senden» schickt die E-Mail direkt über dieses Konto, mit Anhängen.':'«Senden» schickt die E-Mail direkt über dieses Konto, mit Anhängen. Eine Kopie liegt danach im Ordner «Gesendet».';
  var anh=false;try{anh=kmHatAnh()}catch(e){}
  if(!anh)return 'Ohne angemeldetes Konto öffnet «Mit Mail-App senden» dein E-Mail-Programm mit Empfänger, Betreff und Text. Gesendet wird dort.';
  return kmKannTeilen()?'Ohne angemeldetes Konto: Mit Anhang öffnet sich die Auswahl deines Geräts. Dort die Mail-App wählen und den Empfänger prüfen.':'Ohne angemeldetes Konto: Mit Anhang speichert die App eine E-Mail-Datei. Öffnen, sie erscheint mit Anhang als Entwurf (Outlook, Thunderbird).'};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="km-app"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();
  var anh=false;try{anh=kmHatAnh()}catch(e){}if(anh){if(kmKannTeilen())kmShare();else kmEml()}else kmSend()},true);

/* ---------- Kopfzeile: Briefumschlag öffnet «E-Mail», mit der Zahl neuer E-Mails ---------- */
/* Zahl am Briefsymbol und bei «E-Mail» in der Seitenleiste: nur was unter E-Mail › Eingang neu ist (E-Mails und Webseite/Shop).
   «Zu benachrichtigen» steht ab 2.22 nur noch auf «Heute» und zählt hier nicht mehr. */
function e2NeuZahl(){var n=0;try{n+=peNeuZahl()||0}catch(e){}try{n+=egNeuZahl()||0}catch(e){}return n}
if(typeof navBadges==='function'){var navBadgesV222=navBadges;navBadges=function(){var o=navBadgesV222.apply(this,arguments)||{};try{var n=e2NeuZahl();if(n)o.mail={n:n,red:false};else delete o.mail}catch(e){}return o}}
function e2Abzeichen(){try{var n=e2NeuZahl(),b=document.querySelector('.kmbtn .e2nb');if(b){b.textContent=n?String(n):'';b.hidden=!n}
  document.querySelectorAll('.side-list .snav[data-t="mail"]').forEach(function(x){var i=x.querySelector('.nb');if(n){if(!i){i=document.createElement('i');i.className='nb';x.appendChild(i)}i.className='nb';i.textContent=String(n)}else if(i)i.remove()});
  var c=document.querySelector('.kmseg [data-v="post"] .cnt');if(c)c.textContent=n?String(n):''}catch(e){}}
if(typeof topBar==='function'){var topBarV222=topBar;topBar=function(){var h=topBarV222.apply(this,arguments);try{var n=e2NeuZahl();
    h=h.replace('<button class="iconbtn kmbtn" data-act="mail-new" aria-label="E-Mail schreiben" title="E-Mail schreiben">'+I.mail+'</button>',
      '<button class="iconbtn kmbtn" data-act="nav" data-t="mail" aria-label="E-Mail" title="E-Mail">'+I.mail+'<i class="nb e2nb"'+(n?'':' hidden')+'>'+(n||'')+'</i></button>')}catch(e){}return h}}
var peZeichnenV222=peZeichnen;peZeichnen=function(){var r=peZeichnenV222.apply(this,arguments);e2Abzeichen();return r};
var peAbrufenV222=peAbrufen;peAbrufen=async function(){try{return await peAbrufenV222.apply(this,arguments)}finally{e2Abzeichen()}};
if(typeof egAbholen==='function'){var egAbholenV222=egAbholen;egAbholen=async function(){try{return await egAbholenV222.apply(this,arguments)}finally{e2Abzeichen()}}}

/* ---------- Kontakte: eigene Seite (Mehr › Kontakte) ---------- */
function kontakteTabHTML(){var ks=[];try{ks=kontakte()}catch(e){}var q=String(S.mq||'');
  return '<div class="card"><h2>Kontakte <span class="cnt">'+ks.length+'</span></h2><p class="hint" style="margin:0 0 8px">Geschäftskontakte, keine Endkunden.'+qh('Geschäftskontakte, die keine Endkunden sind. Kunden mit E-Mail-Adresse erscheinen bei der Suche ebenfalls.')+'</p>'+
    '<label class="search"><span class="vh">Kontakte suchen</span>'+I.search+'<input id="mq" type="search" value="'+esc(q)+'" placeholder="Name, Firma, Rolle, E-Mail …" autocomplete="off"></label><div id="mqRes">'+kontaktListeHTML(q)+'</div>'+
    '<div class="actions"><button class="btn" data-act="kt-new">'+I.plus+'Kontakt erfassen</button></div></div>'}
try{TITEL.mail='E-Mail';TITEL.kontakte='Kontakte'}catch(e){}
try{var _i=-1;NAVS_ALL.forEach(function(x,j){if(x[0]==='mail')_i=j});if(_i>=0){NAVS_ALL[_i][1]='E-Mail';if(!NAVS_ALL.some(function(x){return x[0]==='kontakte'}))NAVS_ALL.splice(_i+1,0,['kontakte','Kontakte','users'])}}catch(e){}
try{if(LEHR_HIDE.indexOf('kontakte')<0)LEHR_HIDE.push('kontakte')}catch(e){}
if(typeof mehrHTML==='function'){var mehrHTMLV222b=mehrHTML;mehrHTML=function(){var h=mehrHTMLV222b.apply(this,arguments);
  return h.replace(/<button class="mrow" data-act="nav" data-t="mail"[^>]*>[\s\S]*?<\/button>/,'<button class="mrow" data-act="nav" data-t="kontakte">'+I.users+'<span><b>Kontakte</b><small>Lieferanten, Partner und andere Geschäftskontakte</small></span>'+I.chevR+'</button>')}}

/* ---------- Im Hintergrund: beim Start und alle 5 Minuten neue Post holen ---------- */
var E2={an:false};
function e2Holen(){try{if(!Auth.unlocked||document.hidden||!pMail()||PE.laedt)return;if(PE.am&&Date.now()-PE.am<120000)return;if(!peKonten().length)return;peAbrufen(false)}catch(e){}}
/* Passwörter von Konten, die es nicht mehr gibt, auf diesem Gerät löschen */
function e2Aufraeumen(){try{var L=ekKonten();if(!L.length)return;var ids={};L.forEach(function(k){ids[k.id]=1});try{(ekSrvListe()||[]).forEach(function(k){ids[k.id]=1})}catch(e){}
    Object.keys(mnPwAlle()).forEach(function(id){if(!ids[id])mnPassWeg(id)})}catch(e){}}
function e2Start(){setTimeout(e2Holen,5000);setTimeout(e2Aufraeumen,8000);if(E2.an)return;E2.an=true;setInterval(e2Holen,300000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&(!PE.am||Date.now()-PE.am>300000))setTimeout(e2Holen,1500)})}
if(typeof afterUnlock==='function'){var afterUnlockV222=afterUnlock;afterUnlock=async function(){var r=await afterUnlockV222.apply(this,arguments);try{e2Start()}catch(e){}return r}}

