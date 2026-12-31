/* ⟪Baustein fern244⟫ */
/* ===== 2.44: Fernwartung der Geräte, Firmen auf der Anmeldeseite ausblenden =====
   Jedes Gerät meldet dem Team, wie es heisst, wer zuletzt angemeldet war und welche Version läuft (Datensatz «geraetinfo»). Der Admin legt je Gerät eine Regel
   fest (Datensatz «geraetregel», von ihm unterschrieben): Zugang offen oder gesperrt, Firma auf der Anmeldeseite gezeigt oder ausgeblendet. Die Regel kommt mit
   dem Abgleich an; das Gerät meldet zurück, welche es befolgt. So sieht der Admin, ob eine Sperre schon wirkt.
   Gesperrt: Die App schickt zuerst, was noch nicht draussen ist, und geht dann zu. Die Daten bleiben verschlüsselt auf dem Gerät. Nach dem Passwort fragt sie beim
   Server nach, ob das Gerät wieder frei ist; sonst öffnet nur ein Admin. Die Regel gilt für diese Firma, andere Firmen auf dem Gerät bleiben offen.
   Ausgeblendet: Die Firma fehlt in der Auswahl. «Andere Firma öffnen» führt mit ihrem Namen hinein; nach dem Abmelden steht wieder eine sichtbare Firma da.
   Sind alle ausgeblendet, steht nur die Anmeldung der zuletzt geöffneten Firma da, ohne Namen.
   Ob es auf einem Gerät noch andere Firmen gibt, erfährt der Admin einer Firma nicht: Das Gerät bestätigt jede Regel gleich.
   Prüfung: Bereich «fernwartung». */
KINDS.geraetinfo=1;KINDS.geraetregel=1;MI_NICHT.geraetinfo=1;MI_NICHT.geraetregel=1;
var GERF={tor:false,ich:false,t:0,srv:null,srvAm:0},GERF_AB=387;
function gerInfo(id){var r=Store.cases.get('gi_'+id);return r&&!r.deleted&&r.kind==='geraetinfo'?r:null}
function gerRegel(id){var r=Store.cases.get('gr_'+id);return r&&!r.deleted&&r.kind==='geraetregel'?r:null}
function canonGer(r){r=r||{};return JSON.stringify(['geraetregel',r.id||'',r.dev||'',r.zu?1:0,r.aus?1:0,+r.ausAt||0,+r.at||0,r.von||'',r.vd||''])}
async function gerRegelOk(r){try{return !!(r&&r.id==='gr_'+r.dev&&r.asig&&ASig.pub&&await ASig.verify(canonGer(r),r.asig))}catch(e){return false}}
/* Eine Regel gilt nur mit der Unterschrift des Admins, und eine ältere ersetzt nie eine neuere */
var secCheckV244=secCheck;
secCheck=async function(c,l){var kl=(l&&l.kind)||'',k=kl==='geraetregel'||kl==='geraetinfo'?kl:(c&&c.kind)||kl;if(k!=='geraetregel'&&k!=='geraetinfo')return secCheckV244.apply(this,arguments);
  if(canonNrOf(c)>CANON_NR)return 'hold';if(!c.deleted&&c.kind!==k)return false;
  if(c.deleted){if(l&&l.deleted)return true;if(ASig.pub&&await ASig.verify(canonDel(c),c.asig))return true;secReject('Löschung eines Geräts ohne gültige Admin-Unterschrift');return false}
  if(k==='geraetinfo')return c.id==='gi_'+c.dev;
  if(!(await gerRegelOk(c))){secReject('Regel für ein Gerät ohne gültige Admin-Unterschrift');return false}
  if(l&&!l.deleted&&(+l.at||0)>(+c.at||0)){secReject('Eine ältere Regel für ein Gerät sollte eine neuere ersetzen');return false}
  return true};
/* Erst handeln, wenn der letzte Datensatz eines Pakets gelesen ist */
var mergeIncomingV244=mergeIncoming;mergeIncoming=async function(d){var r=await mergeIncomingV244.apply(this,arguments);if(!GERF.tor&&(GERF.t||(r===true&&d&&d.id==='gr_'+Dev.id())))gerBald();return r};
function gerBald(){clearTimeout(GERF.t);GERF.t=setTimeout(function(){GERF.t=0;gerWirkung().catch(function(e){console.warn('Regel',e)})},700)}
/* Die Meldung eines Geräts ist keine Arbeit, die auf den Abgleich wartet */
abgOffen=function(seit){var n=0;LF.m.forEach(function(l,id){if(l.s>seit&&!l.q&&id.slice(0,5)!=='hold:'&&id.slice(0,3)!=='gi_')n++});return n};

I.computer='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4.5" width="16" height="11" rx="1.6"/><path d="M2.5 19h19"/></svg>';

/* ---------- Auf dem Gerät selbst ---------- */
function gerArt(){try{if(capNativ())return 'Android'}catch(e){}if(window.__TAURI_INTERNALS__)return /mac/i.test(navigator.userAgent)?'Mac':'Windows';return browserName()}
function gerWer(){return userAnzeige(meRec())||userName()||''}
function gerZu(){try{return JSON.parse(lsGet('servicemappe.gerZu')||'null')}catch(e){return null}}
function gerAus(g){var x=fiHier();return (x&&x.ausAm?x.aus:g&&g.aus)?1:0}
function gerMerken(r){if(r)lsSet('servicemappe.gerZu',JSON.stringify({am:+r.at||0,von:r.von||''}));else try{localStorage.removeItem('servicemappe.gerZu')}catch(e){}}
/* ob: auch ohne Änderung melden. Ein einzelnes Gerät ohne Abgleich meldet nichts */
function gerMelden(ob){if(!Auth.unlocked||!Auth.user||(!ob&&!srvBereit()&&!abgPeers().length))return;var d=Dev.id(),a=gerInfo(d),g=gerRegel(d),n={n:Dev.label(),art:gerArt(),ver:APP_VERSION,b:+APP_BUILD_NR||0,pc:isPC()?1:0,wer:gerWer(),ra:g?+g.at||0:0,zu:g&&g.zu?1:0,aus:gerAus(g)};
  if(a&&!ob&&Object.keys(n).every(function(k){return a[k]===n[k]})&&Date.now()-(+a.am||0)<24*36e5)return;
  var r=a||{id:'gi_'+d,kind:'geraetinfo',dev:d,createdAt:Date.now()};Object.assign(r,n,{am:Date.now()});Store.cases.set(r.id,r);touch(r,{now:true})}
async function gerWarten(){for(var i=0;i<40&&SRV.busy;i++)await warteMs(500)}
/* Eine Regel für dieses Gerät ist angekommen, während die App offen ist */
async function gerWirkung(){if(!Auth.unlocked)return;var r=gerRegel(Dev.id());if(!r||!(await gerRegelOk(r)))return;fiRegel(r);
  if(!r.zu){gerMerken(null);gerMelden();return}
  gerMelden(true);gerMerken(r);if(GERF.ich&&isAdmin())return;await gerWarten();if(!Auth.unlocked)return;r=gerRegel(Dev.id());if(!r||!r.zu){gerMerken(null);return}
  SRV.busy=true;try{await Promise.race([srvNurSenden(),warteMs(8000)])}catch(e){}SRV.busy=SRV.eilig=false;
  await lockApp()}
/* Nach dem Passwort, bevor die erste Seite erscheint. Ergebnis true: Die App bleibt zu */
async function gerTor(){var id=Dev.id(),r=null,w='zu';GERF.ich=false;GERF.tor=true;
  /* Kam die Regel an, als hier noch eine ältere Version lief, wird sie zuerst eingelesen */
  try{if(Hold.m.has('gr_'+id))await Hold.replay();r=gerRegel(id);if(r&&!(await gerRegelOk(r)))r=null}catch(e){console.warn('Regel',e);r=null}
  if(!r||!r.zu){GERF.tor=false;gerMerken(null);if(r)fiRegel(r);return false}
  gerMerken(r);
  try{
    /* hier vom Admin selber gesperrt («Dieses Gerät sperren»): Er kommt ohne Frage hinein */
    if(isAdmin()&&r.vd===id){GERF.ich=true;fiRegel(r);return false}
    if(srvBereit()&&navigator.onLine!==false){lockBusy(true,'Wird geprüft …');await gerWarten();try{await Promise.race([srvAbgleich(true),warteMs(20000)])}catch(e){}if(!Auth.unlocked)return true;r=gerRegel(id)}
    if(r&&r.zu&&isAdmin()&&ASig.priv)w=await gerFrage(r);
    if(w==='frei'){await gerSetzen(id,{zu:0});r=gerRegel(id)}
    if(w==='ich'){GERF.ich=true;fiRegel(r);return false}
    if(!r||!r.zu){gerMerken(null);if(r)fiRegel(r);gerMelden(true);return false}
    await gerWarten();await lockApp();return true
  }catch(e){console.warn('Sperre',e);try{await lockApp()}catch(x){}return true}
  finally{GERF.tor=false}}
/* Solange geprüft wird, zeigt die App nichts von ihrem Inhalt */
var renderV244=render;render=function(){if(GERF.tor)return;return renderV244.apply(this,arguments)};
var openDialogV244=openDialog;openDialog=function(){if(GERF.tor)return;return openDialogV244.apply(this,arguments)};
function gerAmVon(r){return '<span>Gesperrt am</span> <span class="notr amst">'+esc(fmtStamp(+r.at||+r.am||Date.now()))+'</span>'+(r.von?'<br><span class="notr amst">'+esc(r.von)+'</span>':'')}
function gerFrage(r){return new Promise(function(ok){GERF.ja=ok;$('#app').innerHTML=lockShell('<h1>Gerät gesperrt</h1><p>'+gerAmVon(r)+'</p><button class="btn primary wide" data-act="ger-frei">Wieder freigeben</button><p class="hint" data-kurz="0" style="margin:0 0 18px">Alle mit einem Konto auf diesem Gerät können sich danach wieder anmelden.</p>'+
  '<div class="lockopts"><button class="lockopt slim" data-act="ger-ich"><span class="lo-ic">'+I.key+'</span><b>Nur für mich öffnen</b></button><button class="lockopt slim" data-act="ger-bleibt"><span class="lo-ic">'+I.lock+'</span><b>Gesperrt lassen</b></button></div>')})}
function gerZuHTML(){var o=gerZu();return o?'<div class="note warn" id="gerZu" role="alert"><b>Dieses Gerät ist gesperrt.</b><br>'+gerAmVon(o)+'<br><span>Öffnen kann es nur der Admin: aus der Ferne oder hier mit seinem Passwort.</span></div>':''}
/* Nach dem Anmelden: melden, wer da ist, und nachsehen, ob die Firma hier ausgeblendet ist */
var openSessionV244=openSession;openSession=async function(){var r=await openSessionV244.apply(this,arguments);if(Auth.unlocked)setTimeout(function(){if(!Auth.unlocked)return;try{fiRegel(gerRegel(Dev.id()));gerMelden()}catch(e){console.warn(e)}},4000);return r};

/* ---------- Beim Admin: Liste und Fernwartung ---------- */
/* Eine Regel nach der andern, sonst überholen sich zwei schnelle Tipper */
var GERQ=Promise.resolve();function gerSetzen(dev,w){return GERQ=GERQ.then(null,function(){}).then(function(){return gerSetzen1(dev,w)})}
async function gerSetzen1(dev,w){if(!(Auth.unlocked&&isAdmin()&&ASig.priv))return false;var a=gerRegel(dev),ich=dev===Dev.id(),at=Math.max(Date.now(),a?(+a.at||0)+1:0),r=a?JSON.parse(JSON.stringify(a)):{id:'gr_'+dev,kind:'geraetregel',dev:dev,zu:0,aus:0,ausAt:0,createdAt:Date.now()};
  if('zu' in w)r.zu=w.zu?1:0;if('aus' in w){r.aus=w.aus?1:0;r.ausAt=at}r.at=at;r.von=gerWer();if('zu' in w)r.vd=Dev.id();r.asig=await ASig.sign(canonGer(r));if(!Auth.unlocked)return false;
  Store.cases.set(r.id,r);touch(r,{now:true});if(ich){gerMerken(r.zu?r:null);GERF.ich=!!r.zu}
  var n=(gerEins(dev)||{}).n||'Gerät';try{audit(('zu' in w?(w.zu?'Gerät gesperrt':'Gerät freigegeben'):(w.aus?'Firma auf der Anmeldeseite ausgeblendet':'Firma auf der Anmeldeseite gezeigt'))+': '+n)}catch(e){}
  if(ich)gerMelden();else gerSchicken();return true}
/* gleich losschicken, nicht erst beim nächsten Takt */
async function gerSchicken(){if(!srvBereit())return;await gerWarten();await srvAbgleich(true);gerStandLaden(true)}
/* Alle anderen Geräte: was sie selber melden, dazu ältere Versionen aus dem Abgleich und vom Server */
function gerListe(){var L={},me=Dev.id(),S0=SyncLog.get(),G=GERF.srv||{};
  function o(id){return L[id]||(L[id]={id:id,n:'',wer:'',art:'',ver:'',b:0,am:0,ra:0,zu:0,aus:0})}
  Store.cases.forEach(function(r){if(r.kind==='geraetinfo'&&!r.deleted&&r.dev&&r.dev!==me)Object.assign(o(r.dev),{n:r.n||'',wer:r.wer||'',art:r.art||'',pc:r.pc?1:0,ver:r.ver||'',b:+r.b||0,am:+r.am||0,ra:+r.ra||0,zu:r.zu?1:0,aus:r.aus?1:0})});
  /* aus der Liste genommen: Ältere Spuren im Abgleich und auf dem Server zählen nicht mehr */
  function weg(id,am){var t=Store.cases.get('gi_'+id);return !!(t&&t.deleted&&(+t.updatedAt||0)>=(am||0))}
  Object.keys(S0).forEach(function(id){var e=S0[id];if(!e||id==='srv'||id===me||/^app-/.test(id)||weg(id,Math.max(+e.rx||0,+e.tx||0)))return;var x=o(id);x.n=x.n||String(e.name||'');x.ver=x.ver||String(e.ver||'');x.b=Math.max(x.b,+e.b||0);x.am=Math.max(x.am,+e.rx||0,+e.tx||0)});
  Object.keys(G).forEach(function(id){var e=G[id];if(id===me||/^app-/.test(id)||weg(id,e.am))return;var x=o(id);x.n=x.n||e.n||'';x.wer=x.wer||e.wer||'';x.ver=e.ver||x.ver;x.am=Math.max(x.am,e.am||0)});
  return Object.keys(L).map(function(k){return L[k]}).sort(function(a,b){return b.am-a.am})}
function gerEins(id){if(id===Dev.id())return {id:id,n:Dev.label()};return gerListe().filter(function(x){return x.id===id})[0]||null}
function gerAlt(o){return o.b?o.b<GERF_AB:!!o.ver&&(parseFloat(o.ver.split('.')[0])*100+(+o.ver.split('.')[1]||0))<244}
/* Gilt die Regel dort schon (o.ra), zählt, was das Gerät meldet; sonst, was unterwegs ist */
function gerAusDort(o){var r=gerRegel(o.id);return r&&(+r.at||0)>o.ra?!!r.aus:!!o.aus}
function gerStand(o){var r=gerRegel(o.id)||{},t=[];if(r.zu)t.push(o.zu?'gesperrt':'wird gesperrt');else if(o.zu)t.push('wird freigegeben');if(gerAusDort(o))t.push('ausgeblendet');return t}
function gerSeit(o){return o.am?'<span class="amst"><span>abgeglichen</span> <span class="notr amst">'+esc(fmtStamp(o.am))+'</span></span>':'<span class="amst">noch nie abgeglichen</span>'}
function gerAndereHTML(){var L=gerListe();return '<div id="gerAndere"><h3 class="sub3">Andere Geräte</h3>'+(L.length?zl(L.map(function(o){var t=gerStand(o);return {act:'ger-auf',d:{id:o.id},ic:o.pc?I.computer:I.phone,t:esc(o.n||'Gerät …'+o.id.slice(-4)),troh:1,
      s:(o.wer?'<span class="notr amst">'+esc(o.wer)+'</span> · ':'')+gerSeit(o),w:t.map(function(x){return '<span>'+x+'</span>'}).join(' · ')}}))+'<p class="hint" data-kurz="0" style="margin:0">Antippen: Gerät sperren oder die Firma dort auf der Anmeldeseite ausblenden.</p>':'<p class="hint" data-kurz="0" style="margin:0">Noch kein anderes Gerät. Es erscheint hier nach dem ersten Abgleich.</p>')+'</div>'}
/* Das eigene Gerät: sperren lohnt sich nur, wenn noch jemand ein Konto hat */
function gerHierHTML(){var r=gerRegel(Dev.id()),zu=!!(r&&r.zu);return zu||recs('benutzer').some(function(u){return u.role!=='admin'})?zl([gerSchalter('data-ger="hier" data-id="'+esc(Dev.id())+'"',I.lock,'Dieses Gerät sperren','Hier kann sich dann nur noch der Admin anmelden.',zu)]):''}
var geraeteKarteHTMLV244=geraeteKarteHTML;geraeteKarteHTML=function(){var h=geraeteKarteHTMLV244.apply(this,arguments);if(!isAdmin())return h;setTimeout(function(){if(document.getElementById('gerAndere'))gerStandLaden()},60);
  var i=h.lastIndexOf('</div>');return h.slice(0,i)+gerHierHTML()+gerAndereHTML()+h.slice(i)};
function gerNeu(){var b=document.getElementById('gerAndere');if(b&&isAdmin()){var d=document.createElement('div');d.innerHTML=gerAndereHTML();b.replaceWith(d.firstChild)}}
/* Wann war ein Gerät zuletzt beim Server? Namen sind mit dem Schlüssel des Teams verschlüsselt */
async function gerStandLaden(ob){if(!Auth.unlocked||!isAdmin()||!srvBereit()||GERF.laedt||(!ob&&Date.now()-GERF.srvAm<60000))return;GERF.laedt=true;
  try{var j=await (await srvFetch('a=status',{timeout:20000})).json();if(j&&j.ok){var G=j.geraete||{},N=await srvGeraeteNamen(G),M={};Object.keys(G).forEach(function(id){var n=N[id]||{};M[id]={n:n.name||'',ver:n.ver||'',wer:n.by||'',am:(+G[id].zuletzt||0)*1000}});GERF.srv=M;GERF.srvAm=Date.now();gerNeu()}}
  catch(e){}finally{GERF.laedt=false}}
function gerSchalter(w,ic,t,s,an){return '<label class="zlz schz"><span class="zl-i" aria-hidden="true">'+ic+'</span><span class="zl-t"><span>'+t+'</span><small>'+s+'</small></span><input type="checkbox" class="sw" '+w+(an?' checked':'')+'></label>'}
function gerWann(o,r){if(gerAlt(o))return 'Auf diesem Gerät läuft eine ältere Version. Beides wirkt dort erst nach dem Update.';
  if((r.at||0)>o.ra)return srvBereit()?'Unterwegs. Es gilt, sobald das Gerät das nächste Mal abgleicht.':'Unterwegs. Jetzt von Hand abgleichen (Datei oder QR-Code), dann gilt es dort.';
  return (r.zu?gerAmVon(r)+'<br>':'')+(r.at?'Angekommen: Das Gerät hält sich daran.':'Es gilt, sobald das Gerät das nächste Mal abgleicht.')}
function gerDialog(id){var o=gerEins(id),r=gerRegel(id)||{},x;if(!o)return;x=[o.wer&&'<span class="notr amst">'+esc(o.wer)+'</span>',o.art&&'<span class="notr amst">'+esc(o.art)+'</span>',o.ver&&'<span class="amst"><span>Version</span> <span class="notr">'+esc(o.ver)+'</span></span>',gerSeit(o)].filter(Boolean).join(' · ');
  openDialog('<h2 class="notr">'+esc(o.n||'Gerät …'+id.slice(-4))+'</h2><p class="hint" data-kurz="0" style="margin:0 0 14px">'+x+'</p>'+
    zl([gerSchalter('data-ger="zu" data-id="'+esc(id)+'"',I.lock,'Gerät sperren','Die App geht dort zu, öffnen kann sie nur noch der Admin. Andere Firmen auf dem Gerät bleiben offen.',r.zu),gerSchalter('data-ger="aus" data-id="'+esc(id)+'"',I.firmen,'Firma dort ausblenden','Sie steht dort auf der Anmeldeseite nicht mehr zur Auswahl. Wer ihren Namen kennt, öffnet sie mit «Mehr › Andere Firma öffnen».',gerAusDort(o))])+
    '<p class="hint" data-kurz="0" id="gerWann" style="margin:0">'+gerWann(o,r)+'</p>'+
    '<div class="foot"><button class="btn danger" data-act="ger-weg" data-id="'+esc(id)+'">Aus der Liste nehmen</button><button class="btn primary" data-act="dlg-close">Fertig</button></div>',{center:true})}
async function gerVergessen(id){var i=gerInfo(id),r=gerRegel(id),l=SyncLog.get();await adminDel(i||{id:'gi_'+id,kind:'geraetinfo'});if(r&&!r.zu&&!r.aus)await adminDel(r);if(l[id]){delete l[id];lsSet('servicemappe.syncLog',JSON.stringify(l));try{localStorage.removeItem('servicemappe.qrSent.'+id)}catch(e){}}
  if(GERF.srv)delete GERF.srv[id];if(srvBereit())try{await srvFetch('a=vergessen&dev='+encodeURIComponent(id),{timeout:20000})}catch(e){}gerNeu()}

/* ---------- Firmen auf der Anmeldeseite ---------- */
function fiHier(){return fiListe().filter(function(x){return x.i===FIRMA.n})[0]||null}
function fiGast(){try{return +FIRMA.rohS.getItem(FIRMA.K+'.gast')===FIRMA.n}catch(e){return false}}
/* Auf der Anmeldeseite: die sichtbaren, dazu die mit ihrem Namen geöffnete */
function fiSicht(){var g=fiGast();return fiListe().filter(function(x){return !x.aus||(g&&x.i===FIRMA.n)})}
function fiVerdeckt(){var g=fiGast();return fiListe().filter(function(x){return x.aus&&!(g&&x.i===FIRMA.n)})}
/* Die Regel des Admins für dieses Gerät gilt für die offene Firma; die neuere Wahl zählt */
function fiRegel(r){var o=FIRMA.lesen(),x=o&&o.L.filter(function(y){return y.i===FIRMA.n})[0];if(!x||!r||!(+r.ausAt>(+x.ausAm||0)))return;x.aus=r.aus?1:0;x.ausAm=+r.ausAt;FIRMA.schreiben(o)}
async function fiZeigen(i,aus){var o=FIRMA.lesen(),x=o&&o.L.filter(function(y){return y.i===i})[0];if(!x)return false;
  /* die offene Firma: als Regel, damit die anderen Geräte des Admins es auch sehen */
  if(i===FIRMA.n){if(!(await gerSetzen(Dev.id(),{aus:aus})))return false;fiRegel(gerRegel(Dev.id()));gerMelden();return true}
  x.aus=aus?1:0;x.ausAm=Date.now();FIRMA.schreiben(o);try{audit((aus?'Firma auf der Anmeldeseite ausgeblendet':'Firma auf der Anmeldeseite gezeigt')+': '+fiName(x))}catch(e){}return true}
fiWahlHTML=function(){var L=fiSicht();if(L.length<(fiGast()?1:2))return '';return '<div class="fld fi-lock"><span class="lab">Firma</span><div class="seg">'+L.map(function(x){return '<button type="button" data-act="fi-auf" data-v="'+x.i+'" aria-pressed="'+(x.i===FIRMA.n)+'"><span class="notr">'+esc(fiName(x))+'</span></button>'}).join('')+'</div></div>'};
function fiAndere1(){return fiVerdeckt().some(function(x){return x.i!==FIRMA.n})}
function fiAndere(){openDialog('<h2>Andere Firma öffnen</h2><div class="fld"><label class="lab" for="fiA">Name der Firma</label><input id="fiA" autocomplete="off" autocapitalize="words" spellcheck="false"></div><p class="err" id="fiErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="fi-andere-ok">Öffnen</button></div>',{center:true});setTimeout(function(){var i=document.getElementById('fiA');if(i)i.focus()},50)}
function fiAndereOk(){function norm(t){return String(t||'').trim().replace(/\s+/g,' ').toLowerCase()}var n=norm((document.getElementById('fiA')||{}).value),x=n&&fiVerdeckt().filter(function(y){return norm(fiName(y))===n})[0],e=document.getElementById('fiErr');
  if(!x){if(e)e.textContent='Diese Firma gibt es auf diesem Gerät nicht.';return}try{FIRMA.rohS.setItem(FIRMA.K+'.gast',String(x.i))}catch(z){}if(x.i===FIRMA.n){renderLock();return}firmaOeffnen(x.i)}
/* Eine ausgeblendete Firma bleibt nach dem Abmelden nicht stehen: neu starten, dann kommt die sichtbare (firma0) */
var lockAppV244=lockApp;lockApp=async function(){var auf=Auth.unlocked,r=await lockAppV244.apply(this,arguments);if(!Auth.unlocked){GERF.ich=false;if(GERF.ja){var ja=GERF.ja;GERF.ja=null;ja('zu')}}
  try{var h=fiHier();if(auf&&!Auth.unlocked&&FIRMA.an&&h&&h.aus){FIRMA.rohS.removeItem(FIRMA.K+'.gast');if(fiListe().some(function(x){return !x.aus})){await fiRuhe();location.reload()}else await renderLock()}}catch(e){console.warn(e)}return r};
/* Admin › Firma › Firmen auf diesem Gerät */
fiKarteHTML=function(){if(FIRMA.fehler)return '<div class="card" id="fiKarte"><h2>Firmen auf diesem Gerät</h2><p class="hint" style="margin:0">Dieses Gerät kann Firmen nicht getrennt speichern.</p></div>';var L=fiListe(),da=L.length?L:[{i:1,n:fiEigen()}],m=da.length>1;
  return '<div class="card" id="fiKarte"><h2>Firmen auf diesem Gerät</h2>'+zl(da.map(function(x){var auf=x.i===FIRMA.n,o={ic:I.home,t:esc(auf?(fiEigen()||fiName(x)):fiName(x)),troh:1,w:[auf?'<span>offen</span>':'',m&&x.aus?'<span>ausgeblendet</span>':''].filter(Boolean).join(' · ')};if(m){o.act='fi-wahl';o.d={v:x.i}}return o}).concat(da.length<FIRMA.max?[{act:'fi-neu',ic:I.plus,t:'Weitere Firma'}]:[]))+
    (m?'<p class="hint" data-kurz="0" style="margin:0 0 6px">Antippen: auf der Anmeldeseite ausblenden oder vom Gerät entfernen. Wechseln: abmelden und auf der Anmeldeseite die Firma wählen.</p>':'')+'<p class="hint" data-kurz="0" style="margin:0">Jede Firma hat hier ihren eigenen, getrennten Speicher mit eigenen Benutzern. Offen ist immer eine. Abgleich, Backup und Erinnerungen laufen nur für die offene Firma. Höchstens 5.</p></div>'};
function fiDialog(v){var x=fiListe().filter(function(y){return y.i===v})[0],auf=v===FIRMA.n;if(!x)return;
  openDialog('<h2 class="notr">'+esc(auf?(fiEigen()||fiName(x)):fiName(x))+'</h2>'+zl([gerSchalter('data-fiaus="'+v+'"',I.eye,'Auf der Anmeldeseite ausblenden','Dort öffnet man sie dann mit «Mehr › Andere Firma öffnen» und ihrem Namen.',x.aus)])+
    '<div class="foot">'+(auf?'':'<button class="btn danger" data-act="fi-weg" data-v="'+v+'">Vom Gerät entfernen</button>')+'<button class="btn primary" data-act="dlg-close">Fertig</button></div>',{center:true})}

/* Suche und Notfall-Blatt kennen den Weg */
SU_WORT['Andere Geräte']='Gerät sperren, Fernwartung, Handy verloren, gestohlen';SU_WORT['Firmen auf diesem Gerät']='Firma ausblenden, Firma wechseln, zweite Firma';
NFB_TEILE[0][1].splice(1,0,'Verloren oder gestohlen: Admin › Abgleich & Geräte › Geräte › Gerät antippen › «Gerät sperren». Es gilt, sobald das Gerät wieder abgleicht.');
(function(){var st=document.createElement('style');st.textContent='#gerZu{margin:0 0 14px}.lock.wand #gerZu,.lock.wand .lock-card>.note{margin-top:14px!important}#gerAndere{margin-top:20px}#gerAndere .sub3{margin:0 0 8px}';document.head.appendChild(st)})();

/* ---------- Tippen ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="ger-"],[data-act="fi-andere"],[data-act="fi-andere-ok"]');if(!b||b.disabled)return;var a=b.dataset.act,id=b.dataset.id;ev.preventDefault();ev.stopPropagation();
  if(a==='fi-andere'){fiAndere();return}if(a==='fi-andere-ok'){fiAndereOk();return}
  if(GERF.ja&&/^ger-(frei|ich|bleibt)$/.test(a)){var ja=GERF.ja;GERF.ja=null;b.disabled=true;ja(a==='ger-frei'?'frei':a==='ger-ich'?'ich':'zu');return}
  if(!Auth.unlocked||!isAdmin()||GERF.tor)return;
  if(a==='ger-auf')gerDialog(id);
  if(a==='ger-weg'){var o=gerEins(id)||{};confirmDialog('Gerät aus der Liste nehmen?','<span class="notr">«'+esc(o.n||'Gerät')+'»</span><br><span>'+((gerRegel(id)||{}).zu?'Die Sperre bleibt: Meldet es sich wieder, geht es zu und steht wieder hier.':'Gleicht es später wieder ab, erscheint es von selbst wieder.')+'</span>','Aus der Liste nehmen',function(){gerVergessen(id).catch(function(e){console.warn(e)})})}},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&ev.target&&ev.target.id==='fiA'){ev.preventDefault();fiAndereOk()}});
document.addEventListener('change',function(ev){var e=ev.target;if(!e||!e.dataset||!Auth.unlocked||!isAdmin())return;
  function nein(z){if(z)console.warn(z);toast('Das hat nicht geklappt. Bitte nochmals versuchen.')}
  if(e.dataset.fiaus){fiZeigen(+e.dataset.fiaus,e.checked).then(function(ok){if(!ok){e.checked=!e.checked;nein();return}toast(e.checked?'Ausgeblendet':'Wird wieder gezeigt');refreshView()},function(z){e.checked=!e.checked;nein(z)});return}
  if(!e.dataset.ger)return;var id=e.dataset.id,w=e.dataset.ger,o=gerEins(id)||{};
  if(w==='hier'){gerSetzen(id,{zu:e.checked}).then(function(ok){if(!ok){e.checked=!e.checked;nein();return}toast(e.checked?'Gesperrt für alle ausser dem Admin':'Wieder frei');refreshView()}).catch(nein);return}
  function los(x){gerSetzen(id,x).then(function(ok){if(!ok)nein();gerNeu();gerDialog(id)}).catch(nein)}
  if(w==='aus'){los({aus:e.checked});return}if(!e.checked){los({zu:0});return}e.checked=false;
  confirmDialog('Gerät sperren?','<span class="notr">«'+esc(o.n||'Gerät')+'»</span><br><span>Beim nächsten Abgleich geht die App dort zu, auch wenn gerade jemand damit arbeitet. Angefangener Text geht nicht verloren. Die Daten bleiben verschlüsselt auf dem Gerät.</span>','Sperren',function(){los({zu:1})},true)},true);
