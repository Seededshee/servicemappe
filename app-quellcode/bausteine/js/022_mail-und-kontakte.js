/* ---------- Mail und Kontakte ----------
   Eigener Bereich, unabhängig von Service und Reparatur: Geschäftskontakte (Lieferanten, Architekten, Integratoren …),
   E-Mails an Kontakte und Kunden schreiben (über die Mail-App des Geräts), gesendete Mails im Überblick und die
   Postfächer des Benutzers. Hinweis: Ungelesene Mails lassen sich aus einer lokalen Datei ohne Server nicht abrufen
   (Mailserver erlauben das Browsern nicht direkt). Darum öffnet „Postfach öffnen“ das Webmail bzw. die Mail-App. */
var KROLLEN=['Lieferant','Architekt','Integrator','Elektriker','Hausverwaltung','Partner','Andere'];
function kontakte(){return recs('kontakt').sort(function(a,b){return String(a.firma||a.name).localeCompare(String(b.firma||b.name),'de')})}
function mailsOut(){return recs('mailout').sort(function(a,b){return (b.at||0)-(a.at||0)})}
function webmailUrl(addr){var d=String(addr||'').split('@')[1]||'';d=d.toLowerCase();
  if(/gmail|googlemail/.test(d))return 'https://mail.google.com/';if(/outlook|hotmail|live\.|msn/.test(d))return 'https://outlook.live.com/mail/';
  if(/bluewin/.test(d))return 'https://www.bluewin.ch/de/email/';if(/gmx/.test(d))return 'https://www.gmx.ch/';if(/icloud|me\.com/.test(d))return 'https://www.icloud.com/mail';if(/proton/.test(d))return 'https://mail.proton.me/';
  return ''}
function postfaecher(){var r=meRec()||{},st=settings(),out=[];
  if(r.sendMail)out.push({n:'Mein Postfach',a:r.sendMail,url:r.web1||webmailUrl(r.sendMail),k:'web1'});
  var m2=r.mail2||st.antwortMail;if(m2&&m2!==r.sendMail)out.push({n:r.mail2?'Zweites Postfach':'Geschäftsadresse',a:m2,url:r.web2||webmailUrl(m2),k:'web2'});
  return out}
function mailTabHTML(){
  var pf=postfaecher(),ks=kontakte(),q=String(S.mq||'').toLowerCase().trim(),mo=mailsOut();
  var h='<div class="cols2"><div>';
  h+='<div class="card"><h2>Postfächer</h2>'+(pf.length?pf.map(function(p){return '<div class="mbox"><div><b>'+esc(p.n)+'</b><span>'+esc(p.a)+'</span></div><div class="actions">'+
      (p.url?'<a class="btn" href="'+esc(p.url)+'" target="_blank" rel="noopener">'+I.mail+'Postfach öffnen</a>':'<button class="btn" data-act="mb-url" data-k="'+p.k+'">Webmail-Adresse festlegen</button>')+
      '<button class="btn primary" data-act="mail-new" data-from="'+esc(p.a)+'">'+I.plus+'Neue E-Mail</button></div></div>'}).join(''):'<div class="note">Noch keine Postfächer. Im Profil die Absender-E-Mail und optional ein zweites Postfach eintragen. <button class="linkbtn inline" data-act="profil">Zum Profil</button></div>')+
    '<p class="hint" style="margin:10px 0 0">«Postfach öffnen» führt zum Webmail.'+qh('Ungelesene Mails zeigt die App nicht an, ohne Server darf sie das Postfach nicht abfragen. «Postfach öffnen» führt zum Webmail. Gesendet wird über die Mail-App, dort das richtige Absenderkonto wählen.')+'</p></div>';
  h+='<div class="card"><h2>Gesendet aus der App <span class="cnt">'+mo.length+'</span></h2>'+(mo.length?mo.slice(0,25).map(function(m){return '<button class="erow" data-act="mo-view" data-id="'+m.id+'"><span class="n">'+I.mail+'</span><span class="t"><b>'+esc(m.subject||'(ohne Betreff)')+'</b><span>'+esc(fmtStamp(m.at))+' · an '+esc(m.to||'?')+(m.byName?' · '+esc(m.byName):'')+'</span></span></button>'}).join(''):'<div class="emptyline">Noch keine E-Mails aus diesem Bereich.</div>')+'</div>';
  h+='</div><div>';
  h+='<div class="card"><h2>Kontakte <span class="cnt">'+ks.length+'</span></h2><p class="hint" style="margin:0 0 8px">Geschäftskontakte, keine Endkunden.'+qh('Geschäftskontakte, die keine Endkunden sind. Kunden mit E-Mail-Adresse erscheinen bei der Suche ebenfalls.')+'</p>'+
    '<label class="search"><span class="vh">Kontakte suchen</span>'+I.search+'<input id="mq" type="search" value="'+esc(S.mq||'')+'" placeholder="Name, Firma, Rolle, E-Mail …" autocomplete="off"></label><div id="mqRes">'+kontaktListeHTML(q)+'</div>'+
    '<div class="actions"><button class="btn" data-act="kt-new">'+I.plus+'Kontakt erfassen</button></div></div>';
  return h+'</div></div>';
}
function kontaktListeHTML(q){var ks=kontakte(),kd=[];q=String(q||'').toLowerCase().trim();
  var toks=q.split(/\s+/).filter(Boolean);function hit(t){return toks.every(function(w){return suchHat(t,w)})}
  var l1=ks.filter(function(c){return !toks.length||hit([c.firma,c.name,c.rolle,c.email,c.tel,c.notiz].join(' ').toLowerCase())});
  if(toks.length)kd=recs('kunde').filter(function(k){return k.email&&hit([kName(k),k.firma,k.email,k.kundenNr].join(' ').toLowerCase())}).slice(0,10);
  return (l1.length?l1.map(function(c){return '<div class="erow"><span class="t"><b>'+esc(c.firma||c.name)+(c.firma&&c.name?' · '+esc(c.name):'')+'</b><span>'+esc(c.rolle||'')+(c.email?' · '+esc(c.email):'')+(c.tel?' · '+esc(c.tel):'')+'</span></span>'+
      (c.email?'<button class="btn" data-act="mail-new" data-to="'+esc(c.email)+'" data-kt="'+c.id+'">'+I.mail+'E-Mail</button>':'')+'<button class="btn" data-act="kt-edit" data-id="'+c.id+'">Bearbeiten</button></div>'}).join(''):(toks.length?'':'<div class="emptyline">Noch keine Kontakte erfasst.</div>'))+
    (kd.length?'<div class="dgroup">Kunden</div>'+kd.map(function(k){return '<div class="erow"><span class="t"><b>'+esc(kName(k))+'</b><span>Kunde · '+esc(k.email)+'</span></span><button class="btn" data-act="mail-new" data-to="'+esc(k.email)+'" data-k="'+k.id+'">'+I.mail+'E-Mail</button></div>'}).join(''):'')+
    (toks.length&&!l1.length&&!kd.length?'<div class="emptyline">Nichts gefunden.</div>':'')}
function kontaktDialog(c){var neu=!c;c=c||{};
  openDialog('<h2>'+(neu?'Kontakt erfassen':'Kontakt bearbeiten')+'</h2><div class="grid">'+
    '<label class="fld"><span class="lab">Firma</span><input id="ktFirma" value="'+esc(c.firma||'')+'"></label><label class="fld"><span class="lab">Name</span><input id="ktName" value="'+esc(c.name||'')+'"></label>'+
    '<label class="fld"><span class="lab">Rolle</span><select id="ktRolle">'+KROLLEN.map(function(r){return '<option'+(c.rolle===r?' selected':'')+'>'+r+'</option>'}).join('')+'</select></label>'+
    '<label class="fld"><span class="lab">E-Mail</span><input id="ktMail" type="email" inputmode="email" autocapitalize="off" value="'+esc(c.email||'')+'"></label>'+
    '<label class="fld"><span class="lab">Telefon</span><input id="ktTel" type="tel" value="'+esc(c.tel||'')+'"></label>'+
    '<label class="fld wide"><span class="lab">Notiz</span><textarea id="ktNotiz" rows="2">'+esc(c.notiz||'')+'</textarea></label></div><p class="err" id="ktErr"></p>'+
    '<div class="foot">'+(neu?'':'<button class="btn danger" data-act="kt-del" data-id="'+c.id+'">Löschen</button>')+'<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="kt-save" data-id="'+(c.id||'')+'">Speichern</button></div>',{center:true})}
function kontaktSave(id){var f=$('#ktFirma').value.trim(),n=$('#ktName').value.trim(),m=$('#ktMail').value.trim();
  if(!f&&!n){$('#ktErr').textContent='Bitte Firma oder Name eintragen.';return}if(m&&!validEmail(m)){$('#ktErr').textContent='Die E-Mail-Adresse ist ungültig.';return}
  var d={firma:f,name:n,rolle:$('#ktRolle').value,email:m,tel:$('#ktTel').value.trim(),notiz:$('#ktNotiz').value.trim()};
  if(id){var c=rec(id);for(var x in d)c[x]=d[x];touch(c)}else newRec('kontakt',d);closeDialog();stay();toast('Kontakt gespeichert')}
/* E-Mail schreiben (an Kontakt, Kunde oder frei) */
var MC=null;
function mailCompose(o){o=o||{};var k=o.kundeId?rec(o.kundeId):null,pf=postfaecher(),from=o.from||(pf[0]&&pf[0].a)||'';
  MC={kundeId:o.kundeId||null,ktId:o.ktId||null};
  var anrede=k?anredeZeile(k)+',\n\n':'';
  openDialog('<h2>Neue E-Mail</h2><div class="grid">'+
    '<label class="fld"><span class="lab">Von</span><select id="mcFrom">'+(pf.length?pf.map(function(p){return '<option'+(p.a===from?' selected':'')+'>'+esc(p.a)+'</option>'}).join(''):'<option value="">(im Profil hinterlegen)</option>')+'</select><span class="fhint">In der Mail-App dasselbe Konto wählen.</span></label>'+
    '<label class="fld"><span class="lab">An</span><input id="mcTo" type="email" inputmode="email" autocapitalize="off" value="'+esc(o.to||'')+'"></label>'+
    '<label class="fld"><span class="lab">Kopie (CC, optional)</span><input id="mcCc" type="email" inputmode="email" autocapitalize="off"></label>'+
    '<label class="fld"><span class="lab">Betreff</span><input id="mcSubj" value="'+esc(o.subject||'')+'"></label></div>'+
    '<div class="fld" style="margin-top:10px"><span class="lab">Text</span>'+vorlageSelHTML('mail','mcBody')+'<textarea id="mcBody" class="mailbox edit" rows="12">'+esc(anrede+'\n\nFreundliche Grüsse\n\n'+mailSignatur().join('\n'))+'</textarea></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn'+(navigator.share?'':' primary')+'" data-act="mc-send">'+I.mail+'Mail-App'+(navigator.share?'':' öffnen')+'</button>'+(navigator.share?'<button class="btn primary" data-act="mc-share">'+I.share+'Teilen (App wählen)</button>':'')+'</div>'+(navigator.share?'<p class="fhint" style="margin:8px 0 0">„Teilen" öffnet die App-Auswahl deines Geräts. Den Empfänger trägst du dort ein; „Mail-App" füllt Empfänger und Text gleich aus.</p>':''),{wide:true});
  var b=$('#mcBody');if(b&&anrede){b.focus();b.setSelectionRange(anrede.length,anrede.length)}}
function mcLog(via){var to=$('#mcTo').value.trim(),m=newRec('mailout',{at:Date.now(),from:$('#mcFrom').value,to:to,cc:$('#mcCc').value.trim(),subject:$('#mcSubj').value,body:$('#mcBody').value,via:via,kundeId:MC&&MC.kundeId,ktId:MC&&MC.ktId,byName:userName()});return m}
function mcSend(){if(!pMail()){lehrlingStop('E-Mail senden');return}var to=$('#mcTo').value.trim(),cc=$('#mcCc').value.trim();if(to&&!validEmail(to)){toast('Die Empfänger-Adresse ist ungültig.');return}
  var href='mailto:'+encodeURIComponent(to).replace(/%40/g,'@')+'?'+(cc?'cc='+encodeURIComponent(cc)+'&':'')+'subject='+encodeURIComponent($('#mcSubj').value)+'&body='+encodeURIComponent($('#mcBody').value.replace(/\r?\n/g,'\r\n'));
  mcLog('Mail-App');closeDialog();location.href=href;setTimeout(function(){stay();toast('E-Mail an die Mail-App übergeben und vermerkt')},500)}
async function mcShare(){if(!pMail()){lehrlingStop('E-Mail senden');return}try{await navigator.share({title:$('#mcSubj').value,text:$('#mcBody').value});mcLog('Teilen');closeDialog();stay();toast('Vermerkt')}catch(e){if(e&&e.name==='AbortError')return}}
function mailOutView(m){openDialog('<h2>'+esc(m.subject||'(ohne Betreff)')+'</h2><div class="mailview"><dl><dt>Von</dt><dd>'+esc(m.from||'–')+'</dd><dt>An</dt><dd>'+esc(m.to||'–')+'</dd>'+(m.cc?'<dt>Kopie</dt><dd>'+esc(m.cc)+'</dd>':'')+'<dt>Datum</dt><dd>'+esc(fmtStamp(m.at))+(m.byName?' · '+esc(m.byName):'')+'</dd></dl><div class="mailbody">'+esc(m.body||'')+'</div></div>'+
  '<div class="foot"><button class="btn" data-act="mail-new" data-to="'+esc(m.to||'')+'" data-subj="'+esc('Re: '+(m.subject||''))+'">Nochmals schreiben</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true})}
function kundeMailsHTML(k){var l=recs('mailout').filter(function(m){return m.kundeId===k.id});auftraegeOf(k,true).forEach(function(a){(a.mails||[]).forEach(function(m){l.push({at:m.at,subject:m.subject,to:m.to,auf:a.nr})})});
  l.sort(function(a,b){return (b.at||0)-(a.at||0)});
  return '<div class="card"><h2>E-Mails <span class="cnt">'+l.length+'</span></h2>'+(l.length?l.slice(0,8).map(function(m){return '<div class="erow"><span class="n">'+I.mail+'</span><span class="t"><b>'+esc(m.subject||'(ohne Betreff)')+'</b><span>'+esc(fmtStamp(m.at))+(m.auf?' · Auftrag '+esc(m.auf):'')+'</span></span></div>'}).join(''):'<div class="emptyline">Noch keine E-Mails.</div>')+
    '<div class="actions">'+(k.email?'<button class="btn primary" data-act="mail-new" data-to="'+esc(k.email)+'" data-k="'+k.id+'">'+I.mail+'E-Mail schreiben</button>':'<span class="hint">Keine E-Mail-Adresse erfasst.</span>')+'</div></div>'}

/* ---------- Zeitsperre (Watchdog) ----------
   Zweck: Ein Gerät, das zu lange nicht mit einem Admin-Gerät abgeglichen wurde, wird unbrauchbar. So bleibt die
   Kundendatenbank nicht auf einem verlorenen, gestohlenen oder ausgemusterten Gerät dauerhaft nutzbar.
   Funktionsweise, ehrlich:
   - Das Admin-Gerät stellt bei jeder Anmeldung und jedem Abgleich eine signierte Frist aus: gültig bis heute + FRIST_TAGE.
     Die Frist ist mit dem Admin-Schlüssel unterschrieben (ECDSA). Nur wer das Admin-Passwort hat, kann eine neue, spätere Frist erzeugen.
   - Jedes Gerät merkt sich die späteste gültige Frist, die es gesehen hat. Beim Start und stündlich wird geprüft:
     ist die Frist abgelaufen, löscht das Gerät seine Schlüssel. Die verschlüsselten Daten sind dann nicht mehr lesbar
     (kryptografische Löschung). Über einen neuen Abgleich mit einem Admin-Gerät kommen die Daten zurück.
   - Verlängert wird die Frist nur durch Abgleich mit einem Admin-Gerät. Keine Verbindung zum Admin-Gerät = die Uhr läuft ab.
   - Ab Tag (FRIST_TAGE - WARN_AB) erscheint täglich eine Warnung, dass abgeglichen werden muss.
   Grenze der Technik: Der Programmcode liegt in der HTML-Datei. Wer die Datei fachkundig verändert, kann die Sperre aus
   seiner eigenen Kopie entfernen. Dann gleicht diese Kopie aber nicht mehr mit den echten Geräten ab (die Prüfung der
   Unterschriften weist sie zurück).
   Freie Ausgabe: Die Zeitsperre ist ausgeschaltet (Fenster 0 Tage). Einschalten pro Gerät mit dem Speicherwert
   servicemappe.lzWin = 7, 14, 30 oder 60. Ohne diesen Wert löscht die App nie selbst Daten. */
var WD=(function(){
  var FRIST_TAGE=30, WARN_AB=5, GRACE_MS=12*3600000; /* 12 h Kulanz nach Mitternacht der Frist */
  var TAG='servicemappe.lz';                 /* lokaler, signierter Fristspeicher (nicht sensibel) */
  var SEEN='servicemappe.lzSeen';            /* letzter gesehener Abgleich-Zeitpunkt mit Admin */
  var WARNED='servicemappe.lzWarn';          /* Datum der letzten Tageswarnung */
  var tag='Zeitsperre/v1';
  function nowD(){return Date.now()}
  function canon(o){return JSON.stringify([tag,o.team||'',o.bis||0,o.seit||0,o.dev||''])}
  function canonOld(o){return JSON.stringify([tag,o.team||'',o.bis||0,o.seit||0])}
  function get(){try{return JSON.parse(lsGet(TAG)||'null')}catch(e){return null}}
  function put(o){lsSet(TAG,JSON.stringify(o))}
  async function verify(o){if(!o||!o.sig||!o.bis)return false;try{if(await ASig.verify(canon(o),o.sig))return true;return await ASig.verify(canonOld(o),o.sig)}catch(e){return false}}
  /* Admin stellt eine frische Frist aus (nur wenn Signierschlüssel vorhanden) */
  function windowDays(){var v=+lsGet('servicemappe.lzWin');return [7,14,30,60].indexOf(v)>=0?v:0}   /* 0 = aus (Standard der freien Ausgabe) */
  async function issue(){
    if(!windowDays())return null;
    if(!ASig.priv)return null;
    if(!isPrimary())return null;              /* nur Gerät 1/2 stellen eine Frist aus */
    var base=nowD();
    if(maxAdminDevices()>=2){                 /* bei 2 Admin-Geräten: an den letzten gegenseitigen Abgleich verankern */
      var others=primaryIds().filter(function(id){return id!==Dev.id()}),sl=SyncLog.get(),best=0;
      others.forEach(function(id){var e=sl[id];if(e){var tt=Math.max(e.rx||0,e.tx||0);if(tt>best)best=tt}});
      if(best>0)base=best;                    /* noch nie gegenseitig abgeglichen -> Kulanz (self-extend) */
    }
    var a2=await DB.get('meta','auth2'),team=(a2&&a2.team)||'',bisN=base+windowDays()*86400000,cur=get();
    if(cur&&cur.bis&&bisN<cur.bis)bisN=cur.bis;   /* nie verkürzen, nur verlängern */
    var o={team:team,bis:bisN,seit:nowD(),dev:Dev.id()};
    o.sig=await ASig.sign(canon(o));put(o);lsSet(SEEN,String(nowD()));
    return o;
  }
  /* Token für den Abgleich: geht mit dem Paket an die anderen Geräte */
  function token(){return get()}
  /* Beim Empfang eines Abgleichs: spätere, gültige Frist übernehmen (von irgendeinem Admin-Gerät ausgestellt) */
  async function take(tok){
    if(!tok||!tok.bis)return;
    if(!(await verify(tok)))return;               /* nur echte Admin-Signatur */
    if(primaryIds().indexOf(tok.dev||'')<0)return; /* nur Gerät 1/2 verlängern die Frist */
    var cur=get();
    if(!cur||cur.prov||tok.bis>cur.bis){put(tok)}
    lsSet(SEEN,String(nowD()));
  }
  function daysLeft(){var o=get();if(!o||!o.bis)return null;return Math.floor((o.bis-nowD())/86400000)}
  function expired(o){o=o||get();return !!(o&&o.bis&&nowD()>o.bis+GRACE_MS)}
  /* Scharfe Prüfung: nur wenn ein Admin-Schlüssel hinterlegt ist (also die App eingerichtet wurde) und eine Frist existiert */
  async function armed(){var a2=await DB.get('meta','auth2');return !!(a2&&a2.apub)}
  /* Prüfen und ggf. zerstören. Läuft vor der Anmeldung und regelmässig. */
  async function check(beforeLogin){
    if(!windowDays())return false;   /* Zeitsperre aus: nie löschen */
    if(!(await armed()))return false;
    var o=get();
    if(!o){ /* kein Token: erstmalig. Frist still anlegen, Signatur folgt beim ersten Admin-Login. */
      var a2=await DB.get('meta','auth2');put({team:a2.team,bis:nowD()+windowDays()*86400000,seit:nowD(),prov:1,v2:1});lsSet(SEEN,String(nowD()));return false}
    if(o.prov){ /* vorläufige Frist (neues oder wiederhergestelltes Gerät): läuft ab, wenn kein Admin-Abgleich kommt */
      if(!o.v2){o.v2=1;o.bis=nowD()+windowDays()*86400000;put(o)} /* bestehende Geräte erhalten einmalig eine volle Frist */
      if(expired(o))return await destroyOrRescue('Zeitsperre: kein Abgleich mit einem Admin-Gerät innerhalb der Frist');
      return false}
    if(!expired(o)){try{if(lsGet('servicemappe.lzRescueUntil'))localStorage.removeItem('servicemappe.lzRescueUntil')}catch(e){}}
    if(!(await verify(o))){ /* Signatur passt nicht zum aktuellen Admin-Schlüssel: nach Kulanz zerstören */
      if(expired(o))return await destroyOrRescue('Zeitsperre: keine gültige Admin-Freigabe');
      return false}
    if(expired(o))return await destroyOrRescue('Zeitsperre abgelaufen');
    return false;
  }
  /* Fail-safe-Rettung: statt sofort zu löschen zuerst ein 3-Tage-Fenster. Darin kann man sich noch anmelden+abgleichen
     oder den Rettungscode eingeben. Erst wenn das Fenster abläuft, wird gelöscht. Ein Fehler hier löscht NIE zusätzlich. */
  function lzRescued(){try{var t=+lsGet('servicemappe.lzRescue');return !!(t&&t>Date.now())}catch(e){return false}}
  function lzRescueOpen(){try{var u=+lsGet('servicemappe.lzRescueUntil');return !!(u&&u>Date.now())}catch(e){return false}}
  async function destroyOrRescue(grund){
    if(lzRescued())return false;
    return await destroy(grund);
  }
  async function destroy(grund){
    try{audit&&audit(grund)}catch(e){}
    /* Alles lokal entfernen: Gerät ist danach leer und muss neu eingerichtet werden */
    try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){}
    try{Store.cases.clear();Hold.reset()}catch(e){}
    setTimeout(function(){try{DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){}},500);
    Object.keys(localStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0&&['servicemappe.theme','servicemappe.bg','servicemappe.devId','servicemappe.lockMin'].indexOf(k)<0){try{localStorage.removeItem(k)}catch(e){}}});
    try{lsSet('servicemappe.killed','1')}catch(e){}
    try{Sec.key=Sec.syncKey=Sec.expKey=Sec.teamRaw=null;ASig.dropPriv();bilLockAll();Auth.unlocked=false;Auth.user=null}catch(e){}
    return true;
  }
  /* Tageswarnung ab WARN_AB Tagen vor Ablauf */
  function warnState(){var dl=daysLeft();if(dl==null)return null;if(dl>WARN_AB)return null;
    var today=isoOf(nowD());return {dl:dl,shownToday:lsGet(WARNED)===today,setShown:function(){lsSet(WARNED,today)}}}
  function renderWarn(){
    var bar=document.getElementById('lzBar');
    if(!Auth.unlocked||!windowDays()){if(bar)bar.remove();return}
    var dl=daysLeft(),o=get();
    if(dl==null||dl>WARN_AB){if(bar)bar.remove();return}
    if(!bar){bar=document.createElement('div');bar.id='lzBar';bar.className='lzbar';document.body.appendChild(bar)}
    var dueTxt=dl<0?'Die Zeitsperre ist überschritten.':(dl===0?'Heute ist der letzte Tag.':'Noch '+dl+(dl===1?' Tag':' Tage')+'.');
    bar.innerHTML='<span class="lz-ic" aria-hidden="true">↻</span><div class="lz-t"><b>Bitte abgleichen.</b><span>Dieses Gerät wurde länger nicht mit dem Admin-Gerät abgeglichen. '+esc(dueTxt)+' Ohne Abgleich lässt es sich danach nicht mehr öffnen; die Daten kommen über einen späteren Abgleich zurück.</span></div><button type="button" class="btn" data-act="sync">Jetzt abgleichen</button>';
  }
  /* Einmal pro Tag als Hinweis (zusätzlich zum Balken) */
  function dailyToast(){var w=warnState();if(w&&!w.shownToast){w.setShown&&0}}
  return {FRIST_TAGE:FRIST_TAGE,windowDays:windowDays,setWindow:function(n){if([0,7,14,30,60].indexOf(+n)>=0)lsSet('servicemappe.lzWin',String(+n))},issue:issue,take:take,token:token,check:check,daysLeft:daysLeft,renderWarn:renderWarn,destroy:destroy,lzRescueOpen:lzRescueOpen,lzRescued:lzRescued,
    verify:verify,canon:canon};
})();
/* ---------- Verstecktes Admin-Werkzeug für die Zeitsperre (per E-Mail-Code, nicht im Menü) ----------
   Erreichbar nur über das immer vorhandene Code-Feld. 0000 ist eine Attrappe ohne Wirkung. Der echte Code wird
   zufällig erzeugt und per E-Mail an die feste Adresse geschickt; nur wer diese E-Mail liest, kann fortfahren. */
var WDGATE={chal:null,at:0,target:''};
/* Rechenschlüssel: eine 4-stellige Geheimzahl, die nur der Inhaber kennt. Gespeichert wird nur ein Prüfwert (PBKDF2),
   nie die Zahl selbst. Aus dem per E-Mail verschickten Sicherheitscode (Aufgabe) berechnet der Inhaber die PIN:
   ziffernweise Addition ohne Übertrag (nur die Einerstelle). Wer das Gerät hält, sieht den Code, kennt aber den
   Rechenschlüssel nicht und kann die PIN nicht berechnen. */
function rkGet(){try{return JSON.parse(lsGet('servicemappe.rk')||'null')}catch(e){return null}}
async function rkSet(k){var salt=b64e(rnd(12)),iter=KDF_ITER2,hash=b64e(await Sec.bits(k,TE.encode(salt),iter));lsSet('servicemappe.rk',JSON.stringify({salt:salt,iter:iter,hash:hash}))}
async function rkCheck(k){var o=rkGet();if(!o)return false;try{return b64e(await Sec.bits(k,TE.encode(o.salt),o.iter))===o.hash}catch(e){return false}}
/* Verborgener Zugang über eine Geste: fünfmal kurz auf die Versions-Zeile tippen. */
var GATE_TAP={n:0,at:0};
function gateTap(){var now=Date.now();if(now-GATE_TAP.at>1500)GATE_TAP.n=0;GATE_TAP.at=now;GATE_TAP.n++;if(GATE_TAP.n>=20){GATE_TAP.n=0;gateDialog()}}
function gateChallenge(){var b=rnd(4),c='';for(var i=0;i<4;i++)c+=String(b[i]%10);return c}
function gateDeriveKey(P,C){if(!/^\d{4}$/.test(P)||!/^\d{4}$/.test(C))return null;var k='';for(var i=0;i<4;i++)k+=String(((+P[i]-+C[i])%10+10)%10);return k}
function gateDialog(){
  WDGATE.chal=null;
  openDialog('<h2>Code</h2>'+
    '<div class="fld"><label class="lab" for="gateIn">Code</label><input id="gateIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></div>'+
    '<p class="err" id="gateErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="gate-ok">Bestätigen</button></div>',{center:true,modal:true});
  var f=$('#gateIn');if(f)f.focus();
}

async function gateRequest(){
  var c=gateChallenge();WDGATE.chal=c;WDGATE.at=Date.now();
  var box=$('#gateChal');if(box){box.style.display='';box.innerHTML='Sicherheitscode: <b>'+c+'</b><div class="hint" style="margin-top:4px">Jetzt mit deinem Rechenschlüssel die PIN berechnen.</div>'}
  var body='Hier der angeforderte Sicherheitscode.\r\n\r\nSicherheitscode: '+c+'\r\n\r\nBitte berechnen Sie den PIN.\r\n\r\nGerät: '+Dev.name()+' · '+fmtStamp(Date.now());
  var href='mailto:'+WDGATE.target+'?subject='+encodeURIComponent('David’s APP – Sicherheitscode')+'&body='+encodeURIComponent(body);
  var a=document.createElement('a');a.href=href;document.body.appendChild(a);a.click();a.remove();
  var err=$('#gateErr');if(err){err.style.color='var(--muted)';err.textContent='Sicherheitscode angezeigt und als E-Mail geöffnet. PIN berechnen und eingeben.'}
}
async function gateOk(){
  var el=$('#gateIn');if(!el)return;var raw=String(el.value||'').trim(),err=$('#gateErr');
  if(!raw)return;
  var c=raw.toUpperCase().replace(/[^A-Z0-9]/g,'');
  function nein(){if(err){err.style.color='';err.textContent='Code stimmt nicht.'}el.select()}
  if(/^[0-9]{16}$/.test(c)){
    if(await resetCodeOk(c)){WDGATE.chal=null;closeDialog();gateReset();return}
    if(await deviceKeyOk(c)){WDGATE.chal=null;DEVKEY_OK_UNTIL=Date.now()+DEVKEY_FRIST_MS;closeDialog();deviceCountDialog();return}
    if(await rescueOk(c)){WDGATE.chal=null;RESCUE_CC=c;closeDialog();rescueChoiceDialog();return}
    nein();return;
  }
  if(c.length>=16){
    if(await fakeResetOk(c)){Throttle.ok('_master');closeDialog();await fakeResetGo();return}
    if(await pseudoDevOk(c)){WDGATE.chal=null;closeDialog();pseudoDeviceDialog();return}
  }
  nein();
}
async function pseudoDevOk(k){if(!PSEUDO_DEV)return false;try{var c=String(k||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length<16)return false;return b64e(await Sec.bits(c,TE.encode(PSEUDO_DEV.salt),PSEUDO_DEV.iter))===PSEUDO_DEV.hash}catch(e){return false}}
function pseudoDeviceDialog(){deviceCountDialog();document.querySelectorAll('.dialog [data-act="odev-set"]').forEach(function(x){x.dataset.act='pdev-set'})}
function gateReset(){
  openDialog('<h2>Gerät zurücksetzen</h2><p>Alle Daten auf diesem Gerät werden gelöscht. Über den Abgleich mit einem anderen Gerät des Teams kommen sie zurück.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary danger-fill" data-act="wipe">Alles löschen</button></div>',{center:true,modal:true});
}
function rkDialog(first){
  openDialog('<h2>Rechenschlüssel '+(first?'festlegen':'ändern')+'</h2>'+
    '<p>Eine 4-stellige Geheimzahl, die nur du kennst. Aus dem angeforderten Sicherheitscode berechnest du die PIN: jede Ziffer des Sicherheitscodes plus die Ziffer des Rechenschlüssels an gleicher Stelle, ohne Übertrag (nur die Einerstelle zählt).</p>'+
    '<p class="hint">So rechnest du: Ziffer für Ziffer zusammenzählen.'+qh('Beispiel: Sicherheitscode 3471, Rechenschlüssel 1234 ergibt 4605 (3+1=4, 4+2=6, 7+3=10→0, 1+4=5).')+'</p>'+
    '<div class="fld"><label class="lab" for="rk1">Rechenschlüssel (4 Ziffern)</label><input id="rk1" inputmode="numeric" maxlength="4" autocomplete="off" autocapitalize="off" spellcheck="false"></div>'+
    '<div class="fld"><label class="lab" for="rk2">Wiederholen</label><input id="rk2" inputmode="numeric" maxlength="4" autocomplete="off" autocapitalize="off" spellcheck="false"></div>'+
    '<p class="err" id="rkErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="rk-save" data-first="'+(first?1:0)+'">Speichern</button></div>',{center:true,modal:true});
  var f=$('#rk1');if(f)f.focus();
}
async function rkSave(first){
  var a=($('#rk1')||{}).value||'',bb=($('#rk2')||{}).value||'',err=$('#rkErr');
  a=a.trim();bb=bb.trim();
  if(!/^\d{4}$/.test(a)){if(err)err.textContent='Bitte genau 4 Ziffern.';return}
  if(a==='0000'){if(err)err.textContent='0000 ist nicht erlaubt (Attrappe).';return}
  if(a!==bb){if(err)err.textContent='Die beiden Eingaben stimmen nicht überein.';return}
  await rkSet(a);
  try{audit('Rechenschlüssel für den verborgenen Zugang '+(+first?'festgelegt':'geändert'))}catch(e){}
  closeDialog();toast('Rechenschlüssel gespeichert');
  if(+first&&Auth.unlocked&&isAdmin())setTimeout(gateDialog,300);
}
function wdControl(){
  var dl=WD.daysLeft(),tok=WD.token();
  openDialog('<h2>Zeitsperre</h2><p class="hint" style="margin:0 0 10px">Interner Schutz. Nur im Ausnahmefall ändern.'+qh('Interner Schutz. Geräte, die zu lange nicht mit einem Admin-Gerät abgeglichen wurden, werden unbrauchbar. Hier nur im Ausnahmefall eingreifen.')+'</p>'+
    '<div class="tot" style="margin:0 0 12px"><span>Frist auf diesem Gerät</span><b>'+(dl==null?'nicht gesetzt':(dl<0?'abgelaufen':'noch '+dl+' Tage'))+'</b><span>Fenster</span><b>'+WD.windowDays()+' Tage ab letztem Admin-Abgleich</b></div>'+
    '<div class="menu">'+
    '<button data-act="wd-renew">'+I.sync+'<div>Frist jetzt verlängern<span>Setzt die Frist auf heute + '+WD.FRIST_TAGE+' Tage und verteilt sie beim nächsten Abgleich an alle Geräte.</span></div></button>'+
    '<button data-act="wd-window">'+I.sliders+'<div>Zeitfenster ändern<span>Aktuell '+WD.windowDays()+' Tage. Kürzer = ein verlorenes Gerät wird schneller unbrauchbar, aber es muss öfter abgeglichen werden.</span></div></button>'+
    '<button data-act="rk-change">'+I.key+'<div>Rechenschlüssel ändern<span>Die geheime 4-stellige Zahl, mit der du aus dem Sicherheitscode die PIN berechnest.</span></div></button>'+
    
    '</div>'+
    '<p class="hint" style="margin:12px 0 0">Geht ein Gerät verloren: einfach nicht mehr damit abgleichen. Es wird spätestens '+WD.windowDays()+' Tage nach seinem letzten Abgleich von selbst unbrauchbar. Ohne Server lässt sich ein nicht abgeglichenes Gerät nicht schneller erreichen; mit einem kürzeren Zeitfenster geht es schneller.</p>'+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{center:true,modal:true});
}
async function wdRenew(){await WD.issue();closeDialog();toast('Frist verlängert. Jetzt abgleichen, damit alle Geräte sie erhalten.');try{updateSyncBtns()}catch(e){}}
function wdWindowDialog(){
  openDialog('<h2>Zeitfenster der Zeitsperre</h2><p>So lange darf ein Gerät höchstens ohne Abgleich mit einem Admin-Gerät bleiben, bevor es unbrauchbar wird. Gilt für neu ausgestellte Fristen; nach dem nächsten Abgleich übernehmen alle Geräte das neue Fenster.</p>'+
    '<div class="seg" style="margin:8px 0">'+[7,14,30,60].map(function(n){return '<button type="button" data-act="wd-window-set" data-v="'+n+'" aria-pressed="'+(WD.windowDays()===n)+'">'+n+' Tage</button>'}).join('')+'</div>'+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{center:true,modal:true});
}
async function wdWindowSet(n){WD.setWindow(n);await WD.issue();audit('Zeitfenster der Zeitsperre auf '+n+' Tage gesetzt');closeDialog();toast('Zeitfenster: '+n+' Tage. Jetzt abgleichen, damit alle Geräte es übernehmen.');try{updateSyncBtns()}catch(e){}}

/* ---------- Steuern und Buchhaltung ----------
   Für den Treuhänder und die MWST-Abrechnung. Grundlage sind die erstellten Rechnungen.
   Zwei Zählweisen, wie sie die ESTV kennt:
   - vereinbart (nach Rechnungsdatum): Umsatz zählt, sobald die Rechnung ausgestellt ist.
   - vereinnahmt (nach Zahlungsdatum): Umsatz zählt, sobald der Kunde bezahlt hat.
   Jede Rechnung behält den MWST-Satz ihres Erstellungszeitpunkts, darum bleiben alte Zahlen stabil. */
function steuerMethode(){var m=settings().steuerMethode;return m==='vereinnahmt'?'vereinnahmt':'vereinbart'}
function reDatumISO(re){return re&&re.datum?re.datum:(re&&re.verrechnetAt?isoOf(re.verrechnetAt):'')}
/* Für eine Rechnung: zählrelevantes Datum und Beträge (brutto, netto, MWST) nach erfasstem Satz */
function reSteuer(re){if(!re||!re.positionen||!re.positionen.length)return null;
  var t=totals(re);return {total:t.total,netto:t.nettoTotal,mwst:t.mwstTotal,rate:t.rate}}
function reZaehlDatum(re,meth){meth=meth||steuerMethode();
  if(meth==='vereinnahmt')return reBezahlt(re)?isoOf(re.bezahltAt):'';
  return reVersandt(re)?isoOf(re.verrechnetAt||re.versandAt||re.bezahltAt||0):reDatumISO(re);}
/* Quartal 1..4 aus Monat */
function quartal(m){return Math.floor(m/3)+1}
function steuerDaten(jahr,meth){meth=meth||steuerMethode();
  var o={jahr:jahr,meth:meth,q:[0,0,0,0].map(function(){return {total:0,netto:0,mwst:0,n:0}}),monat:[],total:0,netto:0,mwst:0,n:0,saetze:{},offen:{total:0,netto:0,mwst:0,n:0}};
  for(var i=0;i<12;i++)o.monat.push({total:0,netto:0,mwst:0,n:0});
  recs('auftrag').forEach(function(a){var re=a.rechnung,st=reSteuer(re);if(!st)return;
    var dIso=reZaehlDatum(re,meth);
    if(dIso){var d=new Date(dIso+'T12:00:00');if(d.getFullYear()===jahr){var m=d.getMonth(),q=quartal(m);
      ['total','netto','mwst'].forEach(function(k){o.q[q-1][k]+=st[k];o.monat[m][k]+=st[k];o[k]+=st[k]});o.q[q-1].n++;o.monat[m].n++;o.n++;
      var rk=rateTxt(st.rate);o.saetze[rk]=o.saetze[rk]||{netto:0,mwst:0};o.saetze[rk].netto+=st.netto;o.saetze[rk].mwst+=st.mwst}}
    if(meth==='vereinbart'&&reVersandt(re)&&!reBezahlt(re)){o.offen.total+=st.total;o.offen.netto+=st.netto;o.offen.mwst+=st.mwst;o.offen.n++}});
  ['total','netto','mwst'].forEach(function(k){o[k]=r2(o[k]);o.offen[k]=r2(o.offen[k]);o.q.forEach(function(x){x[k]=r2(x[k])});o.monat.forEach(function(x){x[k]=r2(x[k])})});
  return o;
}
function steuerJahre(){var ys={};recs('auftrag').forEach(function(a){var re=a.rechnung;if(!re||!re.positionen||!re.positionen.length)return;
  [reZaehlDatum(re,'vereinbart'),reZaehlDatum(re,'vereinnahmt')].forEach(function(iso){if(iso)ys[new Date(iso+'T12:00:00').getFullYear()]=1})});
  var arr=Object.keys(ys).map(Number).sort(function(x,y){return y-x});if(!arr.length)arr=[new Date().getFullYear()];return arr}
var STEUER_VIEW={jahr:null};
/* ---------- Zahlungseingänge abgleichen (Admin): Bankdatei camt.053 / camt.054 ---------- */
var ZAHL=null;
var ZAHL_STATUS={passt:'Wird als bezahlt markiert',verbucht:'Bereits verbucht',bezahlt:'Rechnung war schon bezahlt',abweichend:'Betrag weicht ab, bitte prüfen',doppelt:'Zweite Zahlung auf dieselbe Rechnung, bitte prüfen',unklar:'Mehrdeutig, bitte prüfen',unbekannt:'Keine Rechnung gefunden',ausgang:'Ausgang, wird ignoriert',waehrung:'Andere Währung, wird ignoriert'};
function zahlNormRef(s){return String(s==null?'':s).replace(/\s+/g,'').toUpperCase()}
function zahlNrRegex(nr){var p=String(nr||'').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);if(!p.length)return null;return new RegExp('(^|[^A-Z0-9])'+p.map(function(x){return x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('[^A-Z0-9]*')+'(?![0-9])')}
function zahlRefFuer(re){var st=settings(),base=String(re.nr||'');if(!st.iban||!QRB.ibanValid(st.iban))return '';return zahlNormRef(QRB.isQrIban(st.iban)?QRB.qrr(base.replace(/\D/g,'')):QRB.scor(base))}
function zahlOffenBetrag(re){var dedu=re._abzugTotal!=null?re._abzugTotal:(+re.anzahlung||0);return r2((totals(re).total||0)-dedu)}
function zahlRechnungen(){var out=[];recs('auftrag').forEach(function(a){var re=a.rechnung;if(!re||!re.nr||!re.positionen)return;var off=zahlOffenBetrag(re);if(!(off>0))return;out.push({id:a.id,a:a,nr:re.nr,ref:zahlRefFuer(re),rx:zahlNrRegex(re.nr),offen:off,bezahlt:reBezahlt(re),zahlIds:(re.zahlungen||[]).map(function(z){return z.id})})});return out}
function xmlChild(el,name){for(var c=el.firstElementChild;c;c=c.nextElementSibling){if(c.localName===name)return c}return null}
function xmlDesc(el,name){var l=el.getElementsByTagNameNS('*',name);return l.length?l[0]:null}
function xmlDt(el){if(!el)return '';var d=xmlChild(el,'Dt')||xmlChild(el,'DtTm');return d?String(d.textContent||'').trim().slice(0,10):''}
/* Liest camt.053 (Kontoauszug) und camt.054 (Zahlungsbenachrichtigung); je Buchung eine Zeile, bei mehreren Teilzahlungen je Teil */
function zahlParse(xml){
  var doc;try{doc=new DOMParser().parseFromString(String(xml||''),'text/xml')}catch(e){return {fehler:'Die Datei liess sich nicht lesen.'}}
  if(!doc||doc.getElementsByTagName('parsererror').length)return {fehler:'Die Datei ist kein gültiges XML.'};
  var stmt=doc.getElementsByTagNameNS('*','BkToCstmrStmt').length>0,ntf=doc.getElementsByTagNameNS('*','BkToCstmrDbtCdtNtfctn').length>0;
  if(!stmt&&!ntf)return {fehler:'Unbekanntes Format. Erwartet werden camt.053 (Kontoauszug) oder camt.054 (Zahlungsbenachrichtigung).'};
  var typ=stmt?'camt.053 (Kontoauszug)':'camt.054 (Zahlungsbenachrichtigung)',out=[];
  Array.prototype.forEach.call(doc.getElementsByTagNameNS('*','Ntry'),function(n){
    var cd=String((xmlChild(n,'CdtDbtInd')||{}).textContent||'').trim();
    var dt=xmlDt(xmlChild(n,'BookgDt'))||xmlDt(xmlChild(n,'ValDt'));
    var ntryRef=String((xmlChild(n,'NtryRef')||{}).textContent||'').trim(),acctRef=String((xmlChild(n,'AcctSvcrRef')||{}).textContent||'').trim();
    var amtEl=xmlChild(n,'Amt'),ccy=amtEl?(amtEl.getAttribute('Ccy')||''):'';
    var txs=Array.prototype.slice.call(n.getElementsByTagNameNS('*','TxDtls'));
    var multi=txs.length>1&&txs.every(function(x){return xmlChild(x,'Amt')});
    var parts=multi?txs.map(function(x){return {el:x,amt:xmlChild(x,'Amt')}}):[{el:n,amt:amtEl}];
    parts.forEach(function(p,pi){
      var betrag=r2(num(p.amt?p.amt.textContent:0));
      var refEl=xmlDesc(p.el,'CdtrRefInf'),ref=refEl?String((xmlChild(refEl,'Ref')||{}).textContent||''):'';
      var txt=Array.prototype.map.call(p.el.getElementsByTagNameNS('*','Ustrd'),function(u){return u.textContent}).join(' ').replace(/\s+/g,' ').trim();
      var id=String(ntryRef||acctRef||(dt+'|'+betrag+'|'+ref+'|'+txt)).replace(/\s+/g,'')+(parts.length>1?'#'+(pi+1):'');
      out.push({id:id,dt:dt,betrag:betrag,cd:cd,ccy:ccy,ref:zahlNormRef(ref),text:txt,typ:typ});
    });
  });
  return {typ:typ,eintraege:out};
}
/* Ordnet jede Buchung zu: Referenz zuerst, dann Rechnungsnummer im Text; nur exakter Betrag gilt als passend */
function zahlAbgleich(eintraege,rechnungen){var used={};
  return (eintraege||[]).map(function(e){var r={e:e,status:'',x:null};
    if(e.cd!=='CRDT'){r.status='ausgang';return r}
    if(e.ccy&&e.ccy!==CUR()){r.status='waehrung';return r}
    var c=[];
    if(e.ref)c=rechnungen.filter(function(x){return x.ref&&x.ref===e.ref});
    if(!c.length&&e.text){var up=e.text.toUpperCase();c=rechnungen.filter(function(x){return x.rx&&x.rx.test(up)})}
    if(c.length>1){r.status='unklar';return r}
    if(!c.length){r.status='unbekannt';return r}
    var x=c[0];r.x=x;
    if(x.zahlIds.indexOf(e.id)>=0){r.status='verbucht';return r}
    if(x.bezahlt){r.status='bezahlt';return r}
    if(used[x.id]){r.status='doppelt';return r}
    if(Math.abs(e.betrag-x.offen)<0.005){used[x.id]=1;r.status='passt';return r}
    r.status='abweichend';return r});
}
/* Übernimmt die passenden Zahlungen: wie „Als bezahlt markiert“, mit Eintrag am Auftrag und im Protokoll */
function zahlAnwenden(res){var n=0,summe=0;
  if(!isAdmin())return {n:0,summe:0};
  (res||[]).forEach(function(r){if(r.status!=='passt'||!r.x)return;var a=r.x.a,re=a.rechnung;if(!re||reBezahlt(re))return;
    re.bezahltAt=new Date(r.e.dt+'T12:00:00').getTime();re.bezahltAm=r.e.dt;
    re.zahlungen=(re.zahlungen||[]).concat([{id:r.e.id,dt:r.e.dt,betrag:r.e.betrag,ref:r.e.ref||'',quelle:r.e.typ,at:Date.now()}]);
    logEvent(a,'Zahlung eingegangen per Bankdatei: CHF '+chf(r.e.betrag)+' am '+fmtDate(r.e.dt)+(r.e.ref?' (Referenz '+r.e.ref+')':''));
    touch(a,{now:true,meta:true});n++;summe=r2(summe+r.e.betrag)});
  if(n)audit('Zahlungsabgleich: '+n+' Rechnung(en) als bezahlt markiert, CHF '+chf(summe));
  return {n:n,summe:summe};
}
function zahlCardHTML(){
  var Z=ZAHL,h='<div class="card"><h2>Zahlungseingänge abgleichen</h2>'+
    '<p class="hint" style="margin:0 0 10px">Bankdatei hochladen, die Zahlungen werden zugeordnet.'+qh('Bankdatei hochladen (camt.053 oder camt.054). Zuordnung über QR- oder RF-Referenz, sonst über die Rechnungsnummer. Nur genau Passendes gilt als bezahlt, der Rest bleibt zur Prüfung.')+'</p>'+
    '<input type="file" id="zahlFile" accept=".xml,text/xml,application/xml" hidden>'+
    '<div class="actions"><button class="btn" data-act="zahl-file">'+I.sync+'Bankdatei wählen</button>'+(Z?'<button class="btn ghost" data-act="zahl-clear">Verwerfen</button>':'')+'</div>';
  if(Z&&Z.fehler)return h+'<p class="hint" style="color:var(--warn);margin:10px 0 0">'+esc(Z.fehler)+'</p></div>';
  if(Z&&Z.res){var pass=Z.res.filter(function(r){return r.status==='passt'}),sum=0;pass.forEach(function(r){sum=r2(sum+r.e.betrag)});
    h+='<p class="sub" style="margin:12px 0 6px">'+esc(Z.typ)+' · '+Z.res.length+' Buchungen · '+(pass.length?pass.length+' passend, CHF '+chf(sum):'keine passende Zahlung')+'</p>';
    h+='<div class="protlist">'+Z.res.map(function(r){return '<div><span style="display:block">'+esc(fmtDate(r.e.dt))+' · CHF '+chf(r.e.betrag)+(r.x?' · '+esc(r.x.nr):'')+'</span><b style="display:block;margin-top:3px">'+esc(ZAHL_STATUS[r.status]||r.status)+'</b></div>'}).join('')+'</div>';
    if(pass.length)h+='<div class="actions" style="margin-top:12px"><button class="btn primary" data-act="zahl-apply">'+I.check+'Übernehmen ('+pass.length+')</button></div>';
  }
  return h+'</div>';
}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||t.id!=='zahlFile')return;var f=t.files&&t.files[0];t.value='';if(!f)return;
  var rd=new FileReader();
  rd.onload=function(){var p=zahlParse(rd.result);if(p.fehler){ZAHL={fehler:p.fehler};stay();return}
    ZAHL={typ:p.typ,eintraege:p.eintraege,res:zahlAbgleich(p.eintraege,zahlRechnungen()),datei:f.name};stay()};
  rd.onerror=function(){ZAHL={fehler:'Die Datei liess sich nicht lesen.'};stay()};
  rd.readAsText(f,'utf-8')});
/* ---------- Admin in Blöcke: Alltag oben und offen, die übrigen Blöcke einklappbar. Benutzer, Geräte und Abgleich, Protokoll und Mein Admin-Konto bleiben an ihrem Platz ---------- */
var ADM_BLOECKE=[['alltag','Alltag','Rechnungen, Nachfassen von Offerten und Zahlungseingänge'],['finanzen','Finanzen','Umsatz, Quartals- und MWST-Zahlen, Offene Posten'],['dokumente','Dokumente','Katalog, Kunden-Info-PDFs und Schulungsunterlagen'],['daten','Daten und Verwaltung','Archiv, Exporte und Importe, Kundenauskunft, Firmeneinstellungen'],['vertraege','Verträge und Wartung','Service- und Wartungsverträge mit Erinnerungen'],['loeschen','Aufbewahrung und Löschung','Kunden nach 20 Jahren ohne Aktivität löschen, mit Vorschau']];
function admOffenState(){if(!S.admOpen)S.admOpen={alltag:true};if(S.admOpen.vertraege===undefined)S.admOpen.vertraege=true;return S.admOpen}
function admBlockHead(id,offen){var b=ADM_BLOECKE.filter(function(x){return x[0]===id})[0];
  return '<button type="button" class="card adm-head" data-act="adm-blk" data-b="'+id+'" aria-expanded="'+(offen?'true':'false')+'" style="grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:start;width:100%;margin:0;cursor:pointer">'+
    '<span><b style="display:block">'+esc(b[1])+'</b><span class="hint" style="display:block;margin:2px 0 0">'+esc(b[2])+'</span></span><span aria-hidden="true" style="font-size:22px;line-height:1">'+(offen?'▾':'▸')+'</span></button>'}
var ADM_BO={'Rechnungen':'gold','Rechnungswesen':'gold','Umsatz und Übersicht':'sand','Steuern und MWST':'gold','Geräte und Abgleich':'sand','Archiv':'gold','Daten':'sand','Kunden-Info (PDF)':'gold','MWST, Absender und QR-Zahlteil':'sand','Zeiterfassung':'gold','Mein Admin-Konto':'sand'};
function admBo(html){return String(html).replace(/<div class="card([^"]*)"([^>]*)><h2>([^<]*)/g,function(m,cls,rest,tt){var k=String(tt).replace(/\s+/g,' ').trim();return ADM_BO[k]?'<div data-bo="'+ADM_BO[k]+'" class="card'+cls+'"'+rest+'><h2>'+tt:m})}
function admBlockBody(id,offen,html){return '<div class="adm-blk-body" data-blk="'+id+'" style="display:'+(offen?'contents':'none')+'">'+html+'</div>'}
/* Datenschutz: Kundenauskunft. Nur lesen: es wird nichts gelöscht oder verändert */
function auskunftPaket(kid){var k=rec(kid);if(!k||k.kind!=='kunde')return null;
  var auf=recs('auftrag').filter(function(a){return a.kundeId===kid}),ids=auf.map(function(a){return a.id});
  var es=recs('einsatz').filter(function(e){return ids.indexOf(e.auftragId)>=0});
  return {art:'Kundenauskunft',version:1,erstellt:new Date().toISOString(),erstellt_von:userName(),
    hinweis:inS('Enthalten: Kundenstamm (mit Newsletter-Anmeldung), Aufträge (mit Rechnungen, Kostenvoranschlägen, E-Mails und Protokoll), Servicegänge, Wartungsverträge sowie Rückrufe, Support-Fälle und Reklamationen mit Notizen. Dokumente und Fotos sind in dieser Version nicht enthalten.'),
    kunde:clone(k),auftraege:auf.map(function(a){return clone(a)}),servicegaenge:es.map(function(e){return clone(e)}),vertraege:recs('vertrag').filter(function(v){return v.kundeId===kid}).map(function(v){return clone(v)}),vorgaenge:recs('vorgang').filter(function(v){return v.kundeId===kid}).map(function(v){return clone(v)}),vorgangsnotizen:recs('vgnotiz').filter(function(n){var v=rec(n.vorgangId);return v&&v.kundeId===kid}).map(function(n){return clone(n)})};
}
function datenschutzCardHTML(){
  var ks=recs('kunde').sort(function(x,y){return kShort(x).localeCompare(kShort(y))});
  return '<div class="card" id="auskunftCard"><h2>Kundenauskunft (Datenschutz)</h2>'+
    '<p class="hint" style="margin:0 0 10px">Alle Daten eines Kunden als Datei.'+qh('Alle Daten eines Kunden als Datei, mit Aufträgen, Rechnungen, Kostenvoranschlägen, E-Mails und Servicegängen. Gelöscht wird nichts.')+'</p>'+
    '<label class="fld"><span class="lab">Kunde</span><select id="auskKunde">'+(ks.length?ks.map(function(k){return '<option value="'+esc(k.id)+'">'+esc(kShort(k))+(k.kundenNr?' · '+esc(k.kundenNr):'')+'</option>'}).join(''):'<option value="">Noch keine Kunden</option>')+'</select></label>'+
    '<div class="actions" style="margin-top:10px"><button class="btn primary" data-act="ausk-export"'+(ks.length?'':' disabled')+'>'+I.json+'Auskunft als Datei</button></div></div>';
}
function steuerHTML(){
  if(!isAdmin())return '';
  var ys=steuerJahre(),jahr=STEUER_VIEW.jahr||ys[0],meth=steuerMethode(),d=steuerDaten(jahr,meth),mn=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
  var h='<div class="card" id="steuerCard"><h2>Steuern und MWST</h2>'+
    '<p class="hint" style="margin:0 0 10px">Zahlen für die MWST und den Treuhänder.'+qh('Zahlen aus den Rechnungen für MWST-Abrechnung und Treuhänder, Beträge inkl. MWST. Keine Steuerberatung: mit dem Treuhänder abstimmen.')+'</p>'+
    '<div class="grid" style="margin:0 0 12px"><label class="fld"><span class="lab">Jahr</span><select data-steuer="jahr">'+ys.map(function(y){return '<option'+(y===jahr?' selected':'')+'>'+y+'</option>'}).join('')+'</select></label>'+
    '<div class="fld"><span class="lab">Zählweise</span><div class="seg">'+[['vereinbart','Nach Rechnungsdatum'],['vereinnahmt','Nach Zahlung']].map(function(o){return '<button type="button" data-act="steuer-meth" data-v="'+o[0]+'" aria-pressed="'+(meth===o[0])+'">'+o[1]+'</button>'}).join('')+'</div><span class="fhint">«vereinbart» = Umsatz ab Rechnung; «vereinnahmt» = Umsatz ab Zahlung. Legt die ESTV fest.</span></div></div>';
  h+='<div class="kzgrid" style="margin-bottom:12px">'+d.q.map(function(x,i){return '<div><span>Q'+(i+1)+' '+jahr+' · '+x.n+' Rg.</span><b>CHF '+chf(x.total)+'</b><span style="margin-top:4px">davon MWST '+chf(x.mwst)+'</span></div>'}).join('')+
    '<div style="background:var(--surface-3,var(--surface-2));outline:2px solid var(--gold,#9e8040)"><span>Jahr '+jahr+' · '+d.n+' Rg.</span><b>CHF '+chf(d.total)+'</b><span style="margin-top:4px">Netto '+chf(d.netto)+' · MWST '+chf(d.mwst)+'</span></div></div>';
  h+='<details class="qshelp"><summary>Monatsübersicht und MWST-Sätze</summary><table class="mini"><thead><tr><th>Monat</th><th style="text-align:right">Umsatz</th><th style="text-align:right">Netto</th><th style="text-align:right">MWST</th><th style="text-align:right">Rg.</th></tr></thead><tbody>'+
    d.monat.map(function(x,i){return x.n?'<tr><td data-l="Monat">'+mn[i]+' '+jahr+'</td><td class="num" data-l="Umsatz">'+chf(x.total)+'</td><td class="num" data-l="Netto">'+chf(x.netto)+'</td><td class="num" data-l="MWST">'+chf(x.mwst)+'</td><td class="num" data-l="Rg.">'+x.n+'</td></tr>':''}).join('')+'</tbody></table>'+
    '<p class="lab" style="margin:12px 0 4px">Nach MWST-Satz</p><table class="mini"><thead><tr><th>Satz</th><th style="text-align:right">Netto (Entgelt)</th><th style="text-align:right">MWST (Umsatzsteuer)</th></tr></thead><tbody>'+
    (Object.keys(d.saetze).length?Object.keys(d.saetze).sort().map(function(r){return '<tr><td data-l="Satz">'+r+' %</td><td class="num" data-l="Netto">'+chf(d.saetze[r].netto)+'</td><td class="num" data-l="MWST">'+chf(d.saetze[r].mwst)+'</td></tr>'}).join(''):'<tr><td colspan="3" class="hint">Keine Rechnungen in diesem Jahr.</td></tr>')+'</tbody></table></details>';
  if(meth==='vereinbart'&&d.offen.n)h+='<p class="hint" style="margin:10px 0 0">Nicht einbezogen, da noch offen (nur bei «vereinbart» relevant): '+d.offen.n+' verschickte, unbezahlte Rechnungen über CHF '+chf(d.offen.total)+'.</p>';
  h+='<div class="actions" style="margin-top:14px"><button class="btn primary" data-act="steuer-export">'+I.table+'MWST-Abrechnung als Excel</button><button class="btn" data-act="steuer-jahr-export">'+I.table+'Alle Rechnungen '+jahr+' (Excel)</button><button class="btn" data-act="steuer-op">'+I.invoice+'Offene Posten (Debitoren)</button></div>';
  return h+'</div>';
}
/* MWST-Abrechnung als Excel (Quartale, Monate, Sätze) */
async function steuerExport(){
  if(!isAdmin())return;
  var jahr=STEUER_VIEW.jahr||steuerJahre()[0],meth=steuerMethode(),d=steuerDaten(jahr,meth),mn=['Januar','Februar','M\u00e4rz','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],M=exMoney;
  var ueber=[[inZ('MWST- und Umsatz\u00fcbersicht',' ',roh(firmaName()))],['Jahr',jahr],['Z\u00e4hlweise',meth==='vereinnahmt'?'nach Zahlungsdatum (vereinnahmt)':'nach Rechnungsdatum (vereinbart)'],['Erstellt',fmtStamp(Date.now())],['Alle Betr\u00e4ge in CHF, inkl. MWST; enthaltene MWST separat ausgewiesen'],[],
    ['Periode','Umsatz (inkl. MWST)','Entgelt netto','Umsatzsteuer','Anzahl Rechnungen']];
  d.q.forEach(function(x,i){ueber.push(['Quartal '+(i+1),M(x.total),M(x.netto),M(x.mwst),x.n])});
  ueber.push(['Jahr gesamt',M(d.total),M(d.netto),M(d.mwst),d.n],[],['Nach MWST-Satz','','Entgelt netto','Umsatzsteuer']);
  Object.keys(d.saetze).sort().forEach(function(r){ueber.push([r+' %','',M(d.saetze[r].netto),M(d.saetze[r].mwst)])});
  var mon=[['Monat','Umsatz','Entgelt netto','Umsatzsteuer','Rechnungen']];d.monat.forEach(function(x,i){mon.push([mn[i]+' '+jahr,M(x.total),M(x.netto),M(x.mwst),x.n])});
  var bytes=await xlsxBytes([{name:'\u00dcbersicht',rows:ueber,alles:true},{name:'Monate',rows:mon},{name:'Rechnungen',rows:reZeilenAOA(jahr,meth,true)}]);
  await saveFile(fnJoin('MWST',jahr,meth==='vereinnahmt'?'Ist':'Soll',fnD())+'.xlsx',new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  audit('MWST-Abrechnung '+jahr+' ('+meth+') exportiert');toast('MWST-Abrechnung erstellt');
}
function reZeilenAOA(jahr,meth,money){var M=money?exMoney:function(x){return x};
  var rows=[['Rechnungs-Nr.','Auftrags-Nr.','Kunde','Kunden-Nr.','Rechnungsdatum','Zahlungsdatum','Z\u00e4hlt am','Umsatz CHF','Entgelt netto','MWST','MWST-Satz %','Status']];
  recs('auftrag').forEach(function(a){var re=a.rechnung,st=reSteuer(re);if(!st)return;var dIso=reZaehlDatum(re,meth);if(!dIso||new Date(dIso+'T12:00:00').getFullYear()!==jahr)return;var k=kundeOf(a);
    rows.push([re.nr||'',a.nr||'',roh(kName(k)),(k&&k.kundenNr)||'',exDate(reDatumISO(re)),reBezahlt(re)?exDate(isoOf(re.bezahltAt)):'',exDate(dIso),M(st.total),M(st.netto),M(st.mwst),st.rate,reStatusText(re)])});
  return rows;
}
async function steuerJahrExport(){
  if(!isAdmin())return;var jahr=STEUER_VIEW.jahr||steuerJahre()[0],meth=steuerMethode();
  var bytes=await xlsxBytes([{name:inS('Rechnungen',' '+jahr),rows:reZeilenAOA(jahr,meth,true)}]);
  await saveFile(fnJoin('RL',jahr,fnD())+'.xlsx',new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  audit('Rechnungsliste '+jahr+' exportiert');toast('Rechnungsliste erstellt');
}
/* Offene Posten (Debitoren): verschickte, unbezahlte Rechnungen, Stichtag heute */
async function steuerOffenePosten(){
  if(!isAdmin())return;var list=[],M=exMoney;
  recs('auftrag').forEach(function(a){var re=a.rechnung,st=reSteuer(re);if(!st||!reVersandt(re)||reBezahlt(re))return;var k=kundeOf(a);
    list.push([re.nr||'',kName(k),(k&&k.kundenNr)||'',exDate(reDatumISO(re)),exDate(reFaelligISO(re)),reUeberfaelligTage(re),r2(st.total)])});
  if(!list.length){toast('Keine offenen Rechnungen.');return}
  list.sort(function(x,y){return (y[5]||0)-(x[5]||0)});
  var sum=r2(list.reduce(function(s2,r){return s2+r[6]},0));
  var rows=[[inZ('Offene Posten (Debitoren)',' ',roh(firmaName()))],['Stichtag',fmtStamp(Date.now())],[],['Rechnungs-Nr.','Kunde','Kunden-Nr.','Rechnungsdatum','F\u00e4llig','Tage \u00fcberf\u00e4llig','Betrag CHF']]
    .concat(list.map(function(r){return [roh(r[0]),roh(r[1]),roh(r[2]),r[3],r[4],r[5],M(r[6])]})).concat([[],['Total offen','','','','','',M(sum)]]);
  var bytes=await xlsxBytes([{name:'Offene Posten',rows:rows,alles:true}]);
  await saveFile(fnJoin('OP',fnD())+'.xlsx',new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  toast(list.length+' offene Rechnungen \u00fcber CHF '+chf(sum));
}

