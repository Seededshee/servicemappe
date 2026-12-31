/* ⟪Baustein eingang⟫ */

/* ===== 2.18.0: Webseite, Shop und E-Mail-Versand über die eigene sync.php (Version 4) =====
   Eingang: Das Kontaktformular der Webseite verschlüsselt im Browser des Besuchers, Bestellungen aus WooCommerce und
   Shopify verschlüsselt die sync.php sofort. Beides mit dem öffentlichen Schlüssel des Teams (RSA-OAEP + AES-GCM).
   Den privaten Schlüssel hat nur die App (in den Einstellungen, verschlüsselt abgeglichen). Die App holt die Einträge
   ab, legt sie als Datensatz «eingang» ab, danach löscht der Server sie.
   Versand: E-Mails direkt über den Mailserver der Firma. Dessen Passwort liegt nur verschlüsselt auf dem Server;
   den Schlüssel dazu (settings.srvKey) hat nur die App und schickt ihn bei jeder Anfrage mit.
   Lagerbestand: über die sync.php an WooCommerce bzw. Shopify (deren Zugang liegt ebenso verschlüsselt dort). */
KINDS.eingang=1;
I.web=I.web||'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.6 5.4 3.6 8.5s-1.2 5.9-3.6 8.5M12 3.5C9.6 6.1 8.4 8.9 8.4 12s1.2 5.9 3.6 8.5"/></svg>';
I.cart=I.cart||'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 4.5h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.1l1.7-6.3H6.6"/><circle cx="9.5" cy="19.3" r="1.2"/><circle cx="17" cy="19.3" r="1.2"/></svg>';
I.inbox=I.inbox||'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13.5l2.2-7.3a1.5 1.5 0 0 1 1.4-1.1h8.8a1.5 1.5 0 0 1 1.4 1.1l2.2 7.3v4.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z"/><path d="M4 13.5h4.5l1.2 2h4.6l1.2-2H20"/></svg>';
I.lock2=I.lock2||'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
var EG={busy:false,last:0,fehler:'',f:'neu',vb:null,vbAm:0,vbFehler:'',vbLaedt:false,lager:null,senden:false};
(function(){var st=document.createElement('style');st.textContent=
  '.egrow{display:flex;gap:10px;align-items:flex-start;padding:9px 2px;border:0;border-bottom:1px solid var(--line);width:100%;background:none;text-align:start;font:inherit;color:inherit;cursor:pointer}'+
  '.egrow:last-child{border-bottom:0}.egrow:hover{background:var(--surface-2)}.egrow .egic{flex:0 0 34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--surface-2);color:var(--accent)}'+
  '.egrow .egic svg{width:18px;height:18px}.egrow .egtx{flex:1;min-width:0}.egrow b{display:block}.egrow small{display:block;color:var(--muted);font-size:12.5px;line-height:1.4}'+
  '.egrow.neu b::after{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--accent);margin-left:7px;vertical-align:middle}'+
  '.egfilter{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 8px}.egtab{width:100%;border-collapse:collapse;font-size:13.5px;margin:6px 0}.egtab th,.egtab td{padding:5px 6px;border-bottom:1px solid var(--line);text-align:start;vertical-align:top}'+
  '.egtab th{font-weight:600;color:var(--ink-2)}.egtab .num{text-align:right;white-space:nowrap}.egkv{display:grid;grid-template-columns:max-content 1fr;gap:4px 14px;margin:8px 0;font-size:14px}.egkv dt{color:var(--muted)}.egkv dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}'+
  '.egvb .egline{display:flex;gap:10px 14px;align-items:center;justify-content:space-between;padding:11px 0;border-bottom:1px solid var(--line);flex-wrap:wrap}.egvb .egline:last-child{border-bottom:0}'+
  '.egvb .egline>div:first-child{flex:1 1 260px;min-width:0}.egvb .egline b{display:flex;align-items:center;gap:8px}.egvb .egline b svg{width:20px;height:20px;color:var(--accent);flex:none}.egvb .egline small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}'+
  '.egvb .actions{margin:0}.egst{font-size:12px;padding:2px 9px;border-radius:999px;background:var(--surface-2);color:var(--muted);font-weight:500}.egst.on{background:var(--ok-soft);color:var(--ok)}.egst.warn{background:var(--warn-soft);color:var(--warn)}'+
  '.egcode{width:100%;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;min-height:92px}.egcopy{display:flex;gap:6px;align-items:center;margin:4px 0}.egcopy input{flex:1;min-width:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px}'+
  '.egschritte{margin:6px 0 4px 20px;padding:0;font-size:14px}.egschritte li{margin:4px 0}.egflow{display:block;width:100%;height:auto;max-height:200px;color:var(--ink-2);margin:6px 0 8px}.egflow text{font-size:12px;font-family:inherit;fill:currentColor}.egflow .egk{font-weight:700;font-size:13px}'+
  '.eglager{max-height:52vh;overflow:auto;margin:8px 0}.eglager input[type=checkbox]{width:18px;height:18px}.egchk{display:flex;gap:8px;align-items:center;margin:8px 0 0;font-size:14px}.egchk input{width:18px;height:18px}'+
  '@media(max-width:640px){.egkv{grid-template-columns:1fr}.egkv dt{margin-top:4px}}';
  document.head.appendChild(st)})();

/* ---------- Einstellungen, Server ---------- */
function egConf(){var s={};try{s=settings()}catch(e){}return s.eingang||{}}
function egShops(){var s={};try{s=settings()}catch(e){}return s.shops||{}}
function egMail(){var s={};try{s=settings()}catch(e){}return s.mailSrv||{}}
function egSrvKey(){var s={};try{s=settings()}catch(e){}return s.srvKey||''}
function egSetzen(f){var st=settings();f(st);saveSettings(st)}
function egSrvKeySicher(){var k=egSrvKey();if(k)return k;if(!isAdmin())return '';k=b64e(rnd(32));egSetzen(function(st){st.srvKey=k});return k}
function egAktiv(){var e=egConf();return !!((e.aktiv||Object.keys(egShops()).length)&&e.priv&&e.kid)}
function egMailAktiv(){return !!(egMail().aktiv&&srvBereit()&&egSrvKey())}
function egFehler(c,t){var e=new Error(t||c);e.egCode=c;e.egText=t&&t!==c?t:'';return e}
function egFehlerText(e){var c=e&&e.egCode||'',t=e&&e.egText||'';
  var T={netz:'Der Server ist nicht erreichbar.',zugang:'Der Server kennt diesen Zugangscode nicht.',schluessel:'Der Schlüssel der App passt nicht zum Server. Bitte die Verbindung neu einrichten.',
    anfrage:'Der Server kennt diese Funktion noch nicht: bitte die neue sync.php hochladen (Admin › Abgleich & Geräte › «sync.php»).',server:'Zuerst den Abgleich über Server einrichten (Admin › Abgleich & Geräte).',
    zuviel:'Zu viele Anfragen. Bitte später nochmals.',groesse:'Zu gross für den Webspace.'};
  return t||T[c]||(c?'Fehler: '+c:'Das hat nicht geklappt.')}
/* Text der Test-E-Mail, in der Sprache der App */
function egTestText(ueber){return uiWort('Diese E-Mail kommt direkt aus David’s APP.')+(ueber?' ('+ueber+')':'')+'\n\n'+uiWort('Der Versand funktioniert.')}
async function egRuf(q,o){o=o||{};var c=srvConf();if(!c.url||!c.token)throw egFehler('server');
  var h={'X-Token':c.token,'X-Dev':Dev.id()};if(o.key){var k=egSrvKey();if(!k)throw egFehler('schluessel','Der Schlüssel für den Server fehlt auf diesem Gerät. Bitte zuerst abgleichen.');h['X-Schluessel']=k}
  var body=o.body==null?undefined:JSON.stringify(o.body);if(body!=null)h['Content-Type']='application/json';
  var ctl=typeof AbortController!=='undefined'?new AbortController():null,tm=ctl?setTimeout(function(){ctl.abort()},o.timeout||60000):null;
  try{var r=await fetch(c.url+(c.url.indexOf('?')>=0?'&':'?')+q,{method:body!=null?'POST':'GET',headers:h,body:body,cache:'no-store',signal:ctl?ctl.signal:undefined}),j=null;try{j=await r.json()}catch(e){}
    if(!r.ok)throw egFehler(j&&j.code||('http'+r.status),j&&j.fehler||'');return j||{}}
  catch(e){if(e&&e.egCode)throw e;throw egFehler('netz')}finally{if(tm)clearTimeout(tm)}}
function egSrvUrl(q){var c=srvConf();return c.url?c.url+(c.url.indexOf('?')>=0?'&':'?')+q:''}
async function egStatusLaden(still){if(EG.vbLaedt||!srvBereit())return EG.vb;EG.vbLaedt=true;
  try{EG.vb=await egRuf('a=verbindungen',{timeout:20000});EG.vbFehler='';EG.vbAm=Date.now()}catch(e){EG.vb=null;EG.vbFehler=egFehlerText(e)}finally{EG.vbLaedt=false}
  if(!still){try{var c=document.getElementById('egVbCard');if(c){var d=document.createElement('div');d.innerHTML=egVerbindenHTML();c.replaceWith(d.firstChild)}}catch(e){}}
  return EG.vb}

/* ---------- Schlüssel des Eingangs ---------- */
function egHex(buf){return Array.prototype.map.call(new Uint8Array(buf),function(x){return ('0'+x.toString(16)).slice(-2)}).join('')}
async function egSchluesselNeu(){var kp=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:3072,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-1'},true,['encrypt','decrypt']);
  var spki=new Uint8Array(await crypto.subtle.exportKey('spki',kp.publicKey)),priv=await crypto.subtle.exportKey('jwk',kp.privateKey);
  return {kid:egHex(await crypto.subtle.digest('SHA-256',spki)).slice(0,16),spki:b64e(spki),priv:priv}}
function egKids(){var e=egConf();return [e.kid].concat((e.alt||[]).map(function(x){return x.kid})).filter(Boolean)}
var EG_PRIV={};
async function egPriv(kid){if(EG_PRIV[kid])return EG_PRIV[kid];var e=egConf(),j=e.kid===kid?e.priv:((e.alt||[]).filter(function(x){return x.kid===kid})[0]||{}).priv;if(!j)return null;
  return (EG_PRIV[kid]=await crypto.subtle.importKey('jwk',j,{name:'RSA-OAEP',hash:'SHA-1'},false,['decrypt']))}
async function egOeffnen(u){var p=await egPriv(u&&u.kid);if(!p)throw egFehler('schluessel');
  var raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},p,b64d(u.k)),key=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(u.iv)},key,b64d(u.c))))}

/* ---------- Eingang abholen ---------- */
async function egAbholen(manuell){if(EG.busy||!Auth.unlocked||!Auth.user||!srvBereit()||!pMail()||!egAktiv())return;EG.busy=true;var neu=0;
  try{for(var runde=0;runde<10;runde++){var j=await egRuf('a=eingang-nimm',{body:{kids:egKids()}}),L=j.eintraege||[],weg=[];if(!L.length)break;
      for(var i=0;i<L.length;i++){var e=L[i];try{var d=await egOeffnen(e.u);if(egSpeichern(e,d))neu++;weg.push(e.id)}catch(x){console.warn('Eingang',x)}}
      if(weg.length){await speichernSicher();await egRuf('a=eingang-weg',{body:{ids:weg}})}if(weg.length<L.length)break}
    EG.fehler='';EG.last=Date.now()}
  catch(x){EG.fehler=egFehlerText(x);if(manuell)toast(EG.fehler)}
  finally{EG.busy=false}
  if(neu){try{audit('Eingang: '+neu+' neue Einträge von Webseite und Shop')}catch(e){}toast(neu===1?'1 neuer Eintrag im Eingang (Webseite und Shop)':neu+' neue Einträge im Eingang (Webseite und Shop)');egNeuZeichnen()}
  else if(manuell&&!EG.fehler)toast('Keine neuen Einträge.')}
function egSpeichern(e,d){if(!d||typeof d!=='object')return false;
  var da=recs('eingang');if(da.some(function(r){return r.sid===e.id}))return false;
  if(d.art==='bestellung'&&d.shop&&d.id&&da.some(function(r){return r.d&&r.d.shop===d.shop&&String(r.d.id)===String(d.id)}))return false;
  var fid=egFesteId(e,d);if(Store.cases.has(fid))return false;newRec('eingang',{id:fid,sid:e.id,art:d.art==='bestellung'?'bestellung':'formular',am:(+e.am||0)*1000||Date.now(),d:d,status:'neu'});return true}
function egNeuZeichnen(){try{if(!document.querySelector('#scrim')&&(S.tab==='mail'||S.tab==='dash'||S.view!=='home'))render()}catch(e){}}

/* ---------- Liste ---------- */
function egListe(f){var L=recs('eingang');if(f==='neu')L=L.filter(function(r){return r.status==='neu'});else if(f==='erledigt')L=L.filter(function(r){return r.status!=='neu'});
  return L.sort(function(a,b){return (b.am||b.createdAt||0)-(a.am||a.createdAt||0)})}
function egNeuZahl(){try{return pMail()?recs('eingang').filter(function(r){return r.status==='neu'}).length:0}catch(e){return 0}}
function egF(r){return (r.d&&r.d.felder)||{}}
function egTitel(r){var d=r.d||{};if(r.art==='formular'){var f=egF(r);return f.name||f.firma||f.email||'Anfrage'}var k=d.kunde||{};return [[k.vorname,k.nachname].filter(Boolean).join(' '),k.firma].filter(Boolean).join(' · ')||('Bestellung '+(d.nr||''))}
function egBetrag(d){return d&&d.total!=null?((d.waehrung||'')+' '+chf(d.total)).trim():''}
function egUnter(r){var d=r.d||{},t=fmtStamp(r.am||r.createdAt);
  if(r.art==='formular'){var f=egF(r);return t+' · Kontaktformular'+(f.datum?' · Wunschtermin '+fmtDate(f.datum)+(f.zeit?' '+f.zeit:''):'')+(f.anliegen?' · '+zeile1(f.anliegen,70):'')}
  return t+' · '+(d.shop==='shopify'?'Shopify':'WooCommerce')+' '+(d.nr||'')+' · '+egBetrag(d)+(d.bezahlt?' · bezahlt':'')+(d.test?' · Test':'')}
function egRowHTML(r){return '<button type="button" class="egrow'+(r.status==='neu'?' neu':'')+'" data-act="eg-zeige" data-id="'+esc(r.id)+'"><span class="egic">'+(r.art==='formular'?I.web:I.cart)+'</span><span class="egtx"><b class="notr">'+esc(egTitel(r))+'</b><small>'+esc(egUnter(r))+'</small></span></button>'}
function egListeHTML(max){if(!pMail())return '';var konf=egAktiv(),alle=recs('eingang');if(!konf&&!alle.length)return '';
  var L=egListe(EG.f),n=egNeuZahl(),zeig=L.slice(0,max||50);
  var fb=function(v,t){return '<button type="button" class="chip" data-act="eg-filter" data-v="'+v+'" aria-pressed="'+(EG.f===v)+'">'+esc(t)+'</button>'};
  return '<div class="card egcard" id="egCard"><h2 style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>Eingang von Webseite und Shop</span>'+(n?'<span class="pill">'+n+'</span>':'')+'</h2>'+
    '<p class="hint" style="margin:0 0 8px">Kontaktformular und Bestellungen, verschlüsselt übertragen.'+qh('Die Webseite und der Shop schicken an die eigene sync.php. Dort liegt nur Verschlüsseltes; lesen kann es nur die App. Nach dem Abholen löscht der Server die Einträge.')+'</p>'+
    '<div class="egfilter">'+fb('neu','Neu')+fb('erledigt','Erledigt')+fb('alle','Alle')+'<button type="button" class="btn sm" data-act="eg-abholen" style="margin-left:auto"'+(konf&&srvBereit()?'':' disabled')+'>'+(I.sync||'')+'Jetzt abholen</button></div>'+
    (zeig.length?zeig.map(egRowHTML).join(''):'<p class="hint" style="margin:6px 0">'+(EG.f==='neu'?'Nichts Neues.':'Keine Einträge.')+'</p>')+
    (L.length>zeig.length?'<p class="hint">Es werden die neuesten '+zeig.length+' angezeigt.</p>':'')+(EG.fehler?'<p class="hint" style="color:var(--warn)">'+esc(EG.fehler)+'</p>':'')+'</div>'}

/* ---------- Ein Eintrag ---------- */
function egKundeDaten(r){var d=r.d||{},o={};
  if(r.art==='formular'){var f=egF(r),nm=String(f.name||'').trim().split(/\s+/);o.nachname=nm.length>1?nm.pop():(nm[0]||'');o.vorname=nm.length?nm.join(' '):'';o.firma=f.firma||'';o.email=f.email||'';o.strasse=f.strasse||'';o.plz=f.plz||'';o.ort=f.ort||'';
    var t=String(f.telefon||'').trim();if(t){try{var c=telCheck(t);if(c&&c.ok&&c.typ==='mobil')o.mobil=t;else o.festnetz=t}catch(e){o.festnetz=t}}}
  else{var k=d.kunde||{};o.vorname=k.vorname||'';o.nachname=k.nachname||'';o.firma=k.firma||'';o.email=k.email||'';o.strasse=k.strasse||'';o.plz=k.plz||'';o.ort=k.ort||'';
    var tt=String(k.telefon||'').trim();if(tt){try{var c2=telCheck(tt);if(c2&&c2.ok&&c2.typ==='mobil')o.mobil=tt;else o.festnetz=tt}catch(e){o.festnetz=tt}}}
  try{if(o.mobil)o.mobil=telFmt(telNat(o.mobil));if(o.festnetz)o.festnetz=telFmt(telNat(o.festnetz))}catch(e){}
  if(o.email&&!validEmail(o.email))o.email='';
  Object.keys(o).forEach(function(x){if(o[x]===''||o[x]==null)delete o[x]});return o}
function egKundeFinden(r){if(r.kundeId){var k0=rec(r.kundeId);if(k0)return {k:k0,why:['übernommen']}}
  var kd=egKundeDaten(r),m=kundeMatches(kd)[0];if(m)return m;
  if(kd.email){var lc=kd.email.toLowerCase(),k1=recs('kunde').filter(function(k){return hatMail(k,lc)})[0];if(k1)return {k:k1,why:['E-Mail']}}
  return null}
async function egKunde(r){var m=egKundeFinden(r);if(m)return m.k;var kd=egKundeDaten(r);if(!kd.nachname&&!kd.firma){toast('Für einen neuen Kunden fehlt der Name.');return null}
  kd.id=egFolgeId('k',r);var k=newRec('kunde',kd);if(k.mobil||k.festnetz)kTelSync(k);try{await signKunde(k)}catch(e){}touch(k,{now:true});try{audit('Kunde aus dem Eingang angelegt: '+kShort(k))}catch(e){}return k}
function egDetailHTML(r){var d=r.d||{},m=egKundeFinden(r),h='';
  var kv=function(L){return '<dl class="egkv">'+L.filter(function(x){return x[1]}).map(function(x){return '<dt>'+esc(x[0])+'</dt><dd class="notr">'+esc(x[1])+'</dd>'}).join('')+'</dl>'};
  if(r.art==='formular'){var f=egF(r);
    h+=kv([['Name',f.name],['Firma',f.firma],['E-Mail',f.email],['Telefon',f.telefon],['Adresse',[f.strasse,[f.plz,f.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')],
      ['Wunschtermin',f.datum?fmtDate(f.datum)+(f.zeit?', '+f.zeit:''):''],['Anliegen',f.anliegen],['Gesendet von',d.seite],['Eingegangen',fmtStamp(r.am)]])}
  else{var k=d.kunde||{},l=d.liefer||{},adr=function(x){return [[x.vorname,x.nachname].filter(Boolean).join(' '),x.firma,x.strasse,[x.plz,x.ort].filter(Boolean).join(' '),x.land&&x.land!=='CH'?x.land:''].filter(Boolean).join(', ')};
    h+=kv([['Shop',(d.shop==='shopify'?'Shopify':'WooCommerce')+(d.quelle?' · '+d.quelle:'')],['Bestellung',(d.nr||'')+(d.test?' (Test)':'')],['Datum',d.am?fmtStamp(Date.parse(d.am)||r.am):''],['Kunde',adr(k)],['E-Mail',k.email],['Telefon',k.telefon],
      ['Lieferadresse',adr(l)!==adr(k)?adr(l):''],['Zahlung',[d.zahlart,d.bezahlt?'bezahlt':(d.status||'')].filter(Boolean).join(' · ')],['Notiz',d.notiz]]);
    var pos=d.pos||[];h+='<table class="egtab"><thead><tr><th class="num">Menge</th><th>Artikel</th><th>Art.-Nr.</th><th class="num">Lager</th><th class="num">Betrag</th></tr></thead><tbody>'+pos.map(function(p){var lz=p.sku?lagerZahl(p.sku):null;
      return '<tr><td class="num">'+esc(String(p.menge))+'</td><td class="notr">'+esc(p.name)+'</td><td class="notr">'+esc(p.sku||'')+'</td><td class="num">'+(lz==null?'–':lz)+'</td><td class="num">'+esc(chf(p.total))+'</td></tr>'}).join('')+
      '<tr><td></td><td colspan="3"><b>Total</b>'+(d.steuer?' <small class="hint">(davon MWST '+esc(chf(d.steuer))+')</small>':'')+'</td><td class="num"><b>'+esc(egBetrag(d))+'</b></td></tr></tbody></table>'}
  h+='<p class="hint" style="margin:6px 0 0">'+(m?'<span>Passt zu Kunde</span> <b class="notr">'+esc(kShort(m.k))+'</b> ('+m.why.map(function(w){return '<span>'+esc(w)+'</span>'}).join(', ')+')':'Noch kein passender Kunde; beim Übernehmen wird er angelegt.')+'</p>';
  if(r.status!=='neu')h+='<p class="hint" style="margin:6px 0 0"><span>Erledigt '+esc(fmtStamp(r.erledigtAm||r.updatedAt))+'</span>'+(r.erledigtVon?' · <span class="notr">'+esc(r.erledigtVon)+'</span>':'')+(r.auftragId&&rec(r.auftragId)?' · <button type="button" class="linkbtn inline" data-act="eg-auftrag-zeige" data-id="'+esc(r.auftragId)+'">Auftrag öffnen</button>':'')+'</p>';
  return h}
function egZeigen(id){var r=rec(id);if(!r)return;var d=r.d||{},neu=r.status==='neu',mail=r.art==='formular'?egF(r).email:(d.kunde||{}).email;
  var lag=r.art==='bestellung'&&(d.pos||[]).some(function(p){return p.sku&&lagerZahl(p.sku)!=null});
  openDialog('<h2>'+(r.art==='formular'?'Anfrage von der Webseite':'Bestellung aus dem Shop')+'</h2>'+egDetailHTML(r)+
    '<div class="foot" style="flex-wrap:wrap"><button class="btn" data-act="eg-loeschen" data-id="'+esc(r.id)+'">Löschen</button>'+
    (mail?'<button class="btn" data-act="eg-antwort" data-id="'+esc(r.id)+'">'+I.mail+'Antworten</button>':'')+
    (lag&&!r.lagerGebucht?'<button class="btn" data-act="eg-lager" data-id="'+esc(r.id)+'">'+(I.box||'')+'Vom Lager abbuchen</button>':'')+
    (r.art==='formular'&&neu?'<button class="btn" data-act="eg-pendenz" data-id="'+esc(r.id)+'">'+(I.phone||'')+'Als Rückruf (Pendenz)</button>':'')+
    (neu?'<button class="btn" data-act="eg-erledigt" data-id="'+esc(r.id)+'">Erledigt</button><button class="btn primary" data-act="eg-auftrag" data-id="'+esc(r.id)+'">'+(I.plus||'')+(r.art==='formular'?'Als Auftrag übernehmen':'Als Bestellung übernehmen')+'</button>':
      '<button class="btn" data-act="eg-wieder" data-id="'+esc(r.id)+'">Wieder als neu</button><button class="btn primary" data-act="dlg-close">Schliessen</button>')+'</div>',{wide:true})}
function egErledigt(r,extra){r.status='erledigt';r.erledigtAm=Date.now();r.erledigtVon=userName();if(extra)for(var k in extra)r[k]=extra[k];touch(r,{now:true})}
function egKontaktZeile(r,k){var kd=egKundeDaten(r),x=[];if(kd.email&&!hatMail(k,kd.email))x.push(kd.email);
  var tel=kd.mobil||kd.festnetz;if(tel&&[k.mobil,k.festnetz].indexOf(tel)<0)x.push(tel);var adr=[kd.strasse,[kd.plz,kd.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');if(adr&&kd.strasse&&normName(kd.strasse)!==normName(k.strasse))x.push(adr);
  return x.length?'Angaben im Formular: '+x.join(', '):''}
async function egAlsAuftrag(r,still){var k=await egKunde(r);if(!k)return;var d=r.d||{},a;
  if(r.art==='formular'){var f=egF(r),txt=[f.anliegen,f.datum?'Wunschtermin: '+fmtDate(f.datum)+(f.zeit?', '+f.zeit:''):'',f.firma&&!k.firma?'Firma: '+f.firma:'',egKontaktZeile(r,k)].filter(Boolean).join('\n');
    a=newRec('auftrag',{id:egFolgeId('a',r),nr:'',kundeId:k.id,art:'anfrage',status:'offen',docs:[]});a.anfrage={text:txt,at:r.am||Date.now(),von:userName(),quelle:'Webseite'};logEvent(a,'Aus dem Kontaktformular der Webseite übernommen');touch(a)}
  else{a=newRec('auftrag',{id:egFolgeId('a',r),nr:'',kundeId:k.id,art:'bestellung',status:'offen',docs:[]});
    a.bestellung={rows:(d.pos||[]).filter(function(p){return !p.versand}).map(function(p){var kat=null;try{kat=katalog().filter(function(x){return p.sku&&String(x.artnr||'')===String(p.sku)})[0]||null}catch(e){}
      return {text:p.name,menge:String(p.menge),artnr:p.sku||'',preis:String(p.preis),unbekannt:false,katId:kat?kat.id:null,mw:'inkl'}}),status:'ausstehend'};
    a.anfrage={text:['Bestellung '+(d.nr||'')+' aus dem Webshop ('+(d.shop==='shopify'?'Shopify':'WooCommerce')+')',d.notiz?'Notiz: '+d.notiz:'',egKontaktZeile(r,k),d.bezahlt?'Im Shop bezahlt'+(d.zahlart?' ('+d.zahlart+')':''):'Zahlung: '+(d.status||'offen')].filter(Boolean).join('\n'),at:r.am||Date.now(),von:userName(),quelle:'Webshop'};
    logEvent(a,'Bestellung '+(d.nr||'')+' aus dem Webshop übernommen: '+(d.pos||[]).filter(function(p){return !p.versand}).map(function(p){return p.menge+' × '+p.name}).join(', '));touch(a)}
  egErledigt(r,{kundeId:k.id,auftragId:a.id});if(r.art==='bestellung'&&shopOpt().lager)shLager(r);if(still)return a;closeDialog();go('auftrag',{id:a.id});toast(r.art==='formular'?'Anfrage als Auftrag übernommen':'Bestellung übernommen')}
async function egAlsPendenz(r){var k=await egKunde(r);if(!k)return;var f=egF(r);
  var v=newRec('vorgang',{id:egFolgeId('v',r),kundeId:k.id,kanal:'web',typ:'rueckruf',text:[f.anliegen,f.datum?'Wunschtermin: '+fmtDate(f.datum)+(f.zeit?', '+f.zeit:''):'',egKontaktZeile(r,k)].filter(Boolean).join('\n'),status:'offen',von:userName(),at:Date.now(),
    faellig:{datum:todayISO(),zeit:''},rufnr:f.telefon||'',rkat:'',bezugId:null,folgeIds:[]});
  try{vgLog(v,'Aus dem Kontaktformular der Webseite');vgIdxReset()}catch(e){}egErledigt(r,{kundeId:k.id,vorgangId:v.id});closeDialog();go('vorgang',{id:v.id});toast('Rückruf erfasst, steht in den Pendenzen')}
function egAntworten(r){var d=r.d||{},m=egKundeFinden(r),k=m?m.k:null,f=egF(r),mail=r.art==='formular'?f.email:(d.kunde||{}).email,lg='de';
  try{var _a=r.auftragId?rec(r.auftragId):null,_fl=r.art==='formular'?String(d.sprache||'').slice(0,2):'';lg=k?kmLg(k,_a):(_fl?(KM_WT[_fl]?_fl:'en'):kmUiLg())}catch(e){}
  var key=r.art==='formular'?'eingang':'bestellung',tt=kmTplText(key,lg),name=r.art==='formular'?f.name:[(d.kunde||{}).vorname,(d.kunde||{}).nachname].filter(Boolean).join(' ');
  var ctx={kundeId:k?k.id:null,auftragId:r.auftragId||null},fill=function(t){t=String(t||'').replace(/\{bestell_nr\}/g,d.nr||'').replace(/\{anfrage\}/g,zeile1(f.anliegen||'',80));
    if(!k)t=t.replace(/\{anrede\}/g,(kmSp(lg).hallo+' '+(name||'').trim()).trim());return kmFuellen(t,ctx,lg)};
  closeDialog();kmCompose({kundeId:k?k.id:null,auftragId:r.auftragId||null,to:mail||'',subject:fill(tt[0]),body:kmMitSig(fill(tt[1])),tpl:key})}
function egLager(r){var d=r.d||{},L=(d.pos||[]).filter(function(p){return p.sku&&lagerZahl(p.sku)!=null});if(!L.length)return;
  confirmDialog('Vom Lager abbuchen?','<span class="notr">'+L.map(function(p){var z=lagerZahl(p.sku);return esc(p.menge+' × '+p.name+' ('+p.sku+'): '+z+' → '+Math.max(0,z-Math.round(p.menge)))}).join('<br>')+'</span>','Abbuchen',function(){
    L.forEach(function(p){var vor=lagerZahl(p.sku),nach=lagerBuchen(p.sku,-Math.round(p.menge),'Webshop '+(d.nr||''));if(vor!=null&&nach!=null&&vor>nach)lgMerk(r.id,'',p.sku,vor-nach)});r.lagerGebucht=Date.now();r.lagerGebuchtVon=Dev.id();touch(r,{now:true});toast('Vom Lager abgebucht');setTimeout(function(){egZeigen(r.id)},50)})}
KM_TPL.eingang={n:'Antwort auf eine Anfrage (Webseite)',de:['Ihre Anfrage','{anrede},\n\nvielen Dank für Ihre Anfrage über unsere Webseite («{anfrage}»).\n\n\n\nFreundliche Grüsse'],en:['Your request','{anrede},\n\nthank you for your request via our website ("{anfrage}").\n\n\n\nKind regards']};
KM_TPL.bestellung={n:'Bestellung bestätigen (Webshop)',de:['Ihre Bestellung {bestell_nr}','{anrede},\n\nvielen Dank für Ihre Bestellung {bestell_nr}. Wir haben sie erhalten und melden uns, sobald sie unterwegs ist.\n\nFreundliche Grüsse'],en:['Your order {bestell_nr}','{anrede},\n\nthank you for your order {bestell_nr}. We have received it and will let you know as soon as it is on its way.\n\nKind regards']};
VG_KANAL.web='Webseite';VG_KANAL.shop='Webshop';ANF_QUELLE_WERT.web='Webseite';ANF_QUELLE_WERT.shop='Webshop';
if(typeof anfQuelleKey==='function'){var anfQuelleKeyV218=anfQuelleKey;anfQuelleKey=function(a){var q=a&&a.anfrage&&a.anfrage.quelle;return q==='Webseite'?'web':(q==='Webshop'?'shop':anfQuelleKeyV218.apply(this,arguments))}}

/* ---------- Admin › Umsteigen & Schnittstellen: Webseite, Shop und E-Mail ---------- */
function egFlussSVG(){var b=function(x,y,w,h,t,s,k){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(k?11:8)+'"'+(k?' stroke-width="2.2"':'')+'/><text'+(k?' class="egk"':'')+' x="'+(x+w/2)+'" y="'+(y+(s?h/2-2:h/2+4))+'" text-anchor="middle" stroke="none">'+esc(t)+'</text>'+(s?'<text x="'+(x+w/2)+'" y="'+(y+h/2+13)+'" text-anchor="middle" stroke="none" style="font-size:11px">'+esc(s)+'</text>':'')};
  return '<svg class="egflow" viewBox="0 0 640 196" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">'+
    b(6,8,170,34,'Webseite · Formular')+b(6,56,170,34,'Shop · Bestellungen')+b(236,24,164,52,'sync.php','nur verschlüsselt',1)+b(466,24,168,52,'David’s APP','entschlüsselt hier',1)+
    b(236,150,164,34,'Mailserver der Firma')+b(6,150,170,34,'Kunden')+
    '<path d="M176 25C206 25 204 50 230 50M176 73C206 73 204 50 230 50"/><path d="M224 45l6 5-6 5"/><path d="M400 50H460"/><path d="M454 45l6 5-6 5"/>'+
    '<path d="M540 76V124H91V96"/><path d="M86 102l5-6 5 6"/><text x="320" y="118" text-anchor="middle" stroke="none" style="font-size:11px">'+esc('Lagerbestand')+'</text>'+
    '<path d="M606 76V167H406"/><path d="M412 162l-6 5 6 5"/><text x="510" y="160" text-anchor="middle" stroke="none" style="font-size:11px">'+esc('E-Mail direkt')+'</text><path d="M236 167H182"/><path d="M188 162l-6 5 6 5"/></svg>'}
function egVerbindenHTML(){if(!isAdmin())return '';var e=egConf(),sh=egShops(),m=egMail(),vb=EG.vb,srv=srvBereit(),alt=vb===null&&EG.vbFehler&&/sync\.php/.test(EG.vbFehler);
  var st=function(on,t,w){return '<span class="egst'+(on?' on':(w?' warn':''))+'">'+esc(t)+'</span>'};
  var dis=srv&&!alt?'':' disabled';
  var shopZeile=function(typ,name){var s=sh[typ],v=vb&&vb.shops&&vb.shops[typ];
    return '<div class="egline"><div><b>'+I.cart+'<span>'+esc(name)+'</span> '+(s?st(true,'verbunden'):st(false,'nicht verbunden'))+'</b><small class="notr">'+esc(s&&s.url||'')+'</small><small>'+(s?(s.api?'Bestellungen kommen in den Eingang; Lagerbestand kann gesendet werden'+(v&&v.ort?' (Lager «'+v.ort+'»)':'')+'.':'Bestellungen kommen in den Eingang. Für den Lagerbestand den Zugang zur Schnittstelle ergänzen.'):'Bestellungen kommen verschlüsselt in den Eingang, der Lagerbestand geht zurück.')+'</small></div>'+
      '<div class="actions"><button type="button" class="btn'+(s?'':' primary')+'" data-act="eg-shop" data-typ="'+typ+'"'+dis+'>'+(s?'Ändern':'Verbinden')+'</button>'+(s&&s.api?'<button type="button" class="btn" data-act="eg-lager-dlg" data-typ="'+typ+'"'+dis+'>'+(I.box||'')+'Lagerbestand senden</button>':'')+'</div></div>'};
  return '<div class="card egvb" id="egVbCard"><h2>Webseite, Shop und E-Mail verbinden</h2>'+
    '<p class="hint" style="margin:0">'+(braucht('bestell')?'Über die eigene sync.php: Kontaktformular und Bestellungen kommen verschlüsselt in den Eingang, der Lagerbestand geht an den Shop, E-Mails gehen direkt über den Mailserver der Firma.':'Über die eigene sync.php, nur verschlüsselt.')+qh('Der Server speichert nur Verschlüsseltes. Den Schlüssel zum Lesen hat nur die App, auch für die Zugangsdaten von Shop und Mailserver. Neue Einträge holt die App bei jedem Abgleich ab; sie erscheinen unter E-Mail & Kontakte › Eingang.')+'</p>'+egFlussSVG()+
    (!srv?'<div class="note warn">Zuerst den Abgleich über Server einrichten: Admin › Abgleich & Geräte.</div>':(alt?'<div class="note warn">Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.</div>':(EG.vbFehler&&!vb?'<div class="note warn">'+esc(EG.vbFehler)+'</div>':'')))+
    '<div class="egline"><div><b>'+I.web+'<span>Kontaktformular für die Webseite</span> '+(e.aktiv?st(true,'eingeschaltet'):st(false,'aus'))+'</b><small>Anfragen mit Wunschtermin. Verschlüsselt im Browser des Besuchers; ohne Cookies, ohne fremde Dienste.</small></div>'+
      '<div class="actions"><button type="button" class="btn'+(e.aktiv?'':' primary')+'" data-act="eg-form"'+dis+'>'+(e.aktiv?'Ändern':'Einrichten')+'</button>'+(e.aktiv?'<button type="button" class="btn" data-act="eg-code"'+dis+'>Einbau-Code</button>':'')+'</div></div>'+
    (braucht('bestell')||sh.woo||sh.shopify?shopZeile('woo','WooCommerce')+shopZeile('shopify','Shopify'):'')+
    '<div class="egline"><div><b>'+I.mail+'<span>E-Mails direkt senden</span> '+(m.aktiv?st(true,'eingerichtet'):st(false,'aus'))+'</b><small>'+(m.aktiv?'<span>Absender</span> <span class="notr">'+esc(m.absender||'')+'</span> · '+(m.art==='mail'?'<span>über den Webspace</span>':'<span>über</span> <span class="notr">'+esc(m.host||'')+'</span>'):'Mit Anhängen direkt aus der App, ohne Mail-Programm. Antworten gehen an die Person, die schreibt.')+'</small></div>'+
      '<div class="actions"><button type="button" class="btn'+(m.aktiv?'':' primary')+'" data-act="eg-mail"'+dis+'>'+(m.aktiv?'Ändern':'Einrichten')+'</button>'+(m.aktiv?'<button type="button" class="btn" data-act="eg-mail-test"'+dis+'>Test-E-Mail</button>':'')+'</div></div>'+
    (vb&&vb.eingang?'<p class="hint" style="margin:8px 0 0"><span>'+(vb.eingang.wartet===1?'Auf dem Server wartet 1 Eintrag.':'Auf dem Server warten '+(vb.eingang.wartet||0)+' Einträge.')+'</span> <span class="notr">sync.php '+(vb.sync||'?')+', PHP '+esc(vb.php||'')+'</span></p>':'')+'</div>'}
if(typeof umZahlBoxHTML==='function'){var umZahlBoxHTMLV218=umZahlBoxHTML;umZahlBoxHTML=function(){var h='';try{h=egVerbindenHTML();if(srvBereit()&&!EG.vbLaedt&&Date.now()-EG.vbAm>60000)setTimeout(function(){egStatusLaden()},0)}catch(e){}return h+umZahlBoxHTMLV218.apply(this,arguments)}}

/* ---------- Formular einrichten ---------- */
function egFormDialog(){var e=egConf(),f=e.form||{},fe=f.felder||{firma:true,adresse:true,termin:true},on=function(k){return fe[k]!==false};
  openDialog('<h2>Kontaktformular für die Webseite</h2><p class="hint" style="margin:0 0 6px">Was Besucher ausfüllen, wird in ihrem Browser verschlüsselt und landet im Eingang der App.</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Überschrift (freiwillig)</span><input id="egTitel" value="'+esc(f.titel||'')+'" placeholder="z. B. Termin anfragen"></label>'+
    '<label class="fld"><span class="lab">Firmenname auf der eigenen Seite</span><input id="egFirma" value="'+esc(f.firma||firmaName()||'')+'"></label></div>'+
    '<label class="fld"><span class="lab">Einleitung (freiwillig)</span><textarea id="egText" rows="2" placeholder="z. B. Schreiben Sie uns, wir melden uns innert eines Arbeitstages.">'+esc(f.text||'')+'</textarea></label>'+
    '<label class="fld"><span class="lab">Text nach dem Senden (freiwillig)</span><input id="egDank" value="'+esc(f.dank||'')+'" placeholder="Leer: «Vielen Dank! Ihre Anfrage ist bei uns angekommen …»"></label>'+
    '<div class="grid"><label class="fld"><span class="lab">Link zur Datenschutzerklärung</span><input id="egDs" type="url" value="'+esc(f.datenschutz||'')+'" placeholder="https://…"></label>'+
    '<label class="fld"><span class="lab">Farbe der Schaltfläche</span><input id="egFarbe" type="color" value="'+esc(f.farbe||'#1d5f66')+'"></label></div>'+
    '<div class="fld"><span class="lab">Felder</span><label class="egchk"><input type="checkbox" id="egFFirma"'+(on('firma')?' checked':'')+'>Firma</label><label class="egchk"><input type="checkbox" id="egFAdr"'+(on('adresse')?' checked':'')+'>Adresse</label><label class="egchk"><input type="checkbox" id="egFTermin"'+(on('termin')?' checked':'')+'>Wunschtermin mit Tageszeit</label></div>'+
    '<label class="fld"><span class="lab">Erlaubte Webseiten (freiwillig)</span><input id="egOrig" value="'+esc((e.origins||[]).join(', '))+'" placeholder="z. B. firma.ch"><span class="fhint">Leer: jede Webseite darf das Formular einbinden. Mit Domain: nur diese Webseite (und ihre Unterseiten).</span></label>'+
    '<div class="foot">'+(e.aktiv?'<button class="btn" data-act="eg-form-aus">Ausschalten</button>':'')+'<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="eg-form-ok">'+(e.aktiv?'Speichern':'Einschalten')+'</button></div>',{wide:true})}
async function egFormSpeichern(aktiv){var g=function(id){var x=document.getElementById(id);return x?String(x.value||'').trim():''},c=function(id){var x=document.getElementById(id);return !!(x&&x.checked)};
  var e=egConf(),neu=null,b=document.querySelector('[data-act="eg-form-ok"]');if(b)b.disabled=true;
  var form=aktiv?{titel:g('egTitel'),firma:g('egFirma'),text:g('egText'),dank:g('egDank'),datenschutz:g('egDs'),farbe:g('egFarbe'),felder:{firma:c('egFFirma'),adresse:c('egFAdr'),termin:c('egFTermin')}}:(e.form||{});
  if(aktiv&&form.datenschutz&&!/^https:\/\//i.test(form.datenschutz)){toast('Der Link zur Datenschutzerklärung muss mit https:// beginnen.');if(b)b.disabled=false;return}
  var origins=aktiv?g('egOrig').split(/[\s,;]+/).map(function(x){return x.replace(/^https?:\/\//i,'').replace(/\/.*$/,'').toLowerCase()}).filter(Boolean):(e.origins||[]);
  try{if(!e.priv){neu=await egSchluesselNeu()}var kid=neu?neu.kid:e.kid,spki=neu?neu.spki:e.spki;
    await egRuf('a=eingang-setup',{body:{spki:spki,kid:kid,aktiv:!!aktiv,origins:origins,form:form}});
    egSetzen(function(st){var x=Object.assign({},st.eingang||{});if(neu){if(x.kid&&x.priv)x.alt=[{kid:x.kid,priv:x.priv}].concat(x.alt||[]).slice(0,3);x.kid=neu.kid;x.spki=neu.spki;x.priv=neu.priv}
      x.aktiv=!!aktiv;x.origins=origins;x.form=form;x.am=Date.now();st.eingang=x});
    audit(aktiv?'Kontaktformular für die Webseite eingeschaltet':'Kontaktformular für die Webseite ausgeschaltet');closeDialog();toast(aktiv?'Formular eingeschaltet. Jetzt den Einbau-Code in die Webseite setzen.':'Formular ausgeschaltet.');
    egStatusLaden(true).then(function(){render()});if(aktiv&&!e.aktiv)setTimeout(egCodeDialog,300)}
  catch(x){toast(egFehlerText(x));if(b)b.disabled=false}}
function egKopierFeld(id,wert){return '<div class="egcopy"><input id="'+id+'" readonly value="'+esc(wert)+'" class="notr"><button type="button" class="btn sm" data-act="eg-copy" data-ziel="'+id+'">Kopieren</button></div>'}
function egCodeDialog(){var js=egSrvUrl('a=formular-js'),seite=egSrvUrl('a=formular-seite'),lg=(typeof uiLang==='function'&&uiLang())||'de';lg=/^(de|en|fr|it)$/.test(lg)?lg:'de';
  var code='<!-- Kontaktformular von David’s APP (verschlüsselt) -->\n<div id="davidsapp-formular" data-sprache="'+lg+'"></div>\n<script src="'+js+'" async><\/script>';
  openDialog('<h2>Formular in die Webseite einbauen</h2><p class="hint" style="margin:0 0 6px">Diesen Code an der gewünschten Stelle der Webseite einfügen. Er passt sich der Schrift der Seite an.</p>'+
    '<textarea class="egcode notr" id="egCode" readonly>'+esc(code)+'</textarea><div class="actions" style="margin-top:6px"><button type="button" class="btn primary" data-act="eg-copy" data-ziel="egCode">Code kopieren</button><a class="btn" href="'+esc(seite+'&l='+lg)+'" target="_blank" rel="noopener">'+I.eye+'Testseite öffnen</a></div>'+
    '<ol class="egschritte"><li><b>WordPress:</b> Block Individuelles HTML einfügen und den Code hineinkopieren.</li><li><b>Wix, Jimdo, Squarespace:</b> Element HTML einbetten bzw. Code verwenden.</li><li><b>Sprache:</b> <span class="notr">data-sprache="de", "fr", "it", "en"</span></li></ol>'+
    '<p class="hint">Ohne eigene Webseite oder für Instagram und Google: diesen Link teilen, er zeigt das Formular auf einer eigenen Seite.</p>'+egKopierFeld('egSeite',seite+'&l='+lg)+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Fertig</button></div>',{wide:true})}

/* ---------- Shop verbinden ---------- */
function egGeheimNeu(){return b64e(rnd(24)).replace(/[+/=]/g,'').slice(0,32)}
function egShopDialog(typ){var s=egShops()[typ]||{},woo=typ==='woo',hook=egSrvUrl('a=shop&s='+typ),gh=s.wooSecret||'';
  if(woo&&!gh){gh=egGeheimNeu();EG.wooSecret=gh}else EG.wooSecret=gh;
  openDialog('<h2>'+(woo?'WooCommerce verbinden':'Shopify verbinden')+'</h2>'+
    '<label class="fld"><span class="lab">'+(woo?'Adresse des Shops':'Shopify-Adresse')+'</span><input id="egUrl" value="'+esc(s.url||'')+'" placeholder="'+(woo?'https://shop.firma.ch':'mein-shop.myshopify.com')+'" autocapitalize="off"></label>'+
    '<h3 style="margin:14px 0 4px">1. Bestellungen empfangen</h3>'+
    (woo?'<ol class="egschritte"><li>Im WordPress: WooCommerce › Einstellungen › Erweitert › Webhooks › «Webhook hinzufügen».</li><li>Name «David’s APP», Status «Aktiv», Thema «Bestellung erstellt», API-Version «WP REST-API Integration v3».</li><li>Zustell-URL und Geheimnis von hier kopieren, speichern.</li></ol>'+
        '<span class="lab">Zustell-URL</span>'+egKopierFeld('egHook',hook)+'<span class="lab">Geheimnis</span>'+egKopierFeld('egSec',gh):
      '<ol class="egschritte"><li>Im Shopify-Admin: Einstellungen › Benachrichtigungen › Webhooks › «Webhook erstellen».</li><li>Ereignis «Bestellungserstellung», Format JSON, URL von hier kopieren, neueste API-Version, speichern.</li><li>Darunter steht «Ihre Webhooks werden signiert mit …»: diesen Wert hier eintragen.</li></ol>'+
        '<span class="lab">URL</span>'+egKopierFeld('egHook',hook)+'<label class="fld"><span class="lab">Signatur der Webhooks</span><input id="egSec" value="" placeholder="'+(s.url?'unverändert lassen':'aus Shopify kopieren')+'" autocapitalize="off" autocomplete="off"></label>')+
    '<h3 style="margin:14px 0 4px">2. Lagerbestand senden (freiwillig)</h3>'+
    (woo?'<p class="hint" style="margin:0 0 4px">WooCommerce › Einstellungen › Erweitert › REST-API › «Schlüssel hinzufügen», Berechtigung «Lesen/Schreiben».</p><div class="grid"><label class="fld"><span class="lab">Consumer Key</span><input id="egK1" placeholder="'+(s.api?'gespeichert':'ck_…')+'" autocapitalize="off" autocomplete="off"></label><label class="fld"><span class="lab">Consumer Secret</span><input id="egK2" type="password" placeholder="'+(s.api?'gespeichert':'cs_…')+'" autocomplete="new-password"></label></div>':
      '<p class="hint" style="margin:0 0 4px">Im Dev Dashboard von Shopify eine App mit den Rechten read_products, read_locations und write_inventory anlegen und im Shop installieren. Client-ID und geheimen Schlüssel hier eintragen (oder den Admin-API-Zugriffsschlüssel shpat_… einer älteren App).</p>'+
      '<div class="grid"><label class="fld"><span class="lab">Client-ID</span><input id="egK1" placeholder="'+(s.api?'gespeichert':'')+'" autocapitalize="off" autocomplete="off"></label><label class="fld"><span class="lab">Geheimer Schlüssel</span><input id="egK2" type="password" placeholder="'+(s.api?'gespeichert':'')+'" autocomplete="new-password"></label></div><label class="fld"><span class="lab">oder Admin-API-Zugriffsschlüssel</span><input id="egK3" type="password" placeholder="shpat_…" autocomplete="new-password"></label>')+
    '<p class="hint" style="margin:6px 0 0">'+I.lock2.replace('<svg','<svg style="width:14px;height:14px;vertical-align:-2px"')+' Die Zugangsdaten liegen nur verschlüsselt auf dem Server; den Schlüssel hat die App.</p>'+
    '<div class="foot">'+(s.url?'<button class="btn" data-act="eg-shop-weg" data-typ="'+typ+'">Trennen</button>':'')+'<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="eg-shop-ok" data-typ="'+typ+'">Speichern</button></div>',{wide:true})}
async function egShopSpeichern(typ){var g=function(id){var x=document.getElementById(id);return x?String(x.value||'').trim():''},s=egShops()[typ]||{},woo=typ==='woo',b=document.querySelector('[data-act="eg-shop-ok"]');
  var url=g('egUrl'),sec=woo?(EG.wooSecret||''):g('egSec'),k1=g('egK1'),k2=g('egK2'),k3=woo?'':g('egK3'),api=null;
  if(!url){toast('Bitte die Adresse des Shops eintragen.');return}
  if(woo&&!/^https:\/\//i.test(url)&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url)){toast('Die Adresse des Shops muss mit https:// beginnen.');return}
  if(!woo&&!sec&&!s.url){toast('Bitte die Signatur der Webhooks aus Shopify eintragen.');return}
  if(woo&&(k1||k2)){if(!/^ck_/.test(k1)||!/^cs_/.test(k2)){toast('Consumer Key beginnt mit ck_, Consumer Secret mit cs_.');return}api={key:k1,secret:k2}}
  if(!woo&&(k3||k1||k2)){if(k3)api={token:k3};else if(k1&&k2)api={clientId:k1,clientSecret:k2};else{toast('Bitte Client-ID und geheimen Schlüssel eintragen.');return}}
  if(b)b.disabled=true;
  try{if(!egConf().priv||!egConf().kid){var neu=await egSchluesselNeu();await egRuf('a=eingang-setup',{body:{spki:neu.spki,kid:neu.kid,aktiv:false,origins:[],form:{}}});
      egSetzen(function(st){st.eingang=Object.assign({},st.eingang||{},{kid:neu.kid,spki:neu.spki,priv:neu.priv,aktiv:false,am:Date.now()})})}
    if(api&&!egSrvKeySicher())throw egFehler('schluessel','Der Schlüssel für den Server fehlt.');
    await egRuf('a=shop-setup',{key:!!api,body:{typ:typ,url:url,secret:sec,api:api,apiBehalten:!api}});
    var hatApi=!!(api||s.api),info=null;if(hatApi){try{info=await egRuf('a=shop-test',{key:true,body:{typ:typ},timeout:40000})}catch(x){toast('Gespeichert, aber die Schnittstelle antwortet nicht: '+egFehlerText(x))}}
    egSetzen(function(st){st.shops=Object.assign({},st.shops||{});st.shops[typ]={url:url,api:hatApi,am:Date.now(),wooSecret:woo?sec:undefined}});
    audit((woo?'WooCommerce':'Shopify')+' verbunden: '+url);closeDialog();toast(info?'Verbunden mit «'+(info.name||url)+'»'+(info.ort?', Lager «'+info.ort+'»':'')+'.':'Gespeichert. Neue Bestellungen kommen in den Eingang.');egStatusLaden(true).then(function(){render()})}
  catch(x){toast(egFehlerText(x));if(b)b.disabled=false}}
async function egShopTrennen(typ){try{await egRuf('a=shop-setup',{body:{typ:typ,loeschen:true}})}catch(x){toast(egFehlerText(x));return}
  egSetzen(function(st){st.shops=Object.assign({},st.shops||{});delete st.shops[typ]});audit((typ==='woo'?'WooCommerce':'Shopify')+' getrennt');closeDialog();toast('Getrennt. Im Shop den Webhook bitte ebenfalls löschen.');egStatusLaden(true).then(function(){render()})}

/* ---------- Lagerbestand an den Shop ---------- */
async function egLagerDialog(typ){if(!isAdmin())return;var name=typ==='woo'?'WooCommerce':'Shopify';EG.lager={typ:typ,L:[],fertig:false};
  openDialog('<h2>Lagerbestand an '+esc(name)+' senden</h2><p class="hint" id="egLagStat">Artikel des Shops werden gelesen …</p><div class="eglager" id="egLagTab"></div><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><span id="egLagBtn"></span></div>',{wide:true});
  try{var weiter=typ==='woo'?1:null,L=[],n=0;
    do{var j=await egRuf('a=shop-lesen',{key:true,body:{typ:typ,weiter:weiter},timeout:90000});L=L.concat(j.eintraege||[]);weiter=j.weiter;n++;var s=document.getElementById('egLagStat');if(!s)return;s.textContent=L.length+' Artikel gelesen …'}while(weiter&&n<200);
    var v=L.filter(function(x){return x.sku&&lagerZahl(x.sku)!=null}).map(function(x){var z=lagerZahl(x.sku);return {x:x,app:z,neu:x.bestand!==z||!x.verwaltet}});
    EG.lager.L=v;EG.lager.fertig=true;var ae=v.filter(function(y){return y.neu}).length,ohne=L.filter(function(x){return x.sku&&lagerZahl(x.sku)==null}).length;
    document.getElementById('egLagStat').innerHTML=esc(L.length+' Artikel im Shop, '+v.length+' mit Lagerbestand in der App, '+ae+' davon verschieden.')+(ohne?' '+qh(ohne+' Artikel des Shops haben in der App keinen Lagerbestand (Art.-Nr. = SKU); sie bleiben unverändert.'):'');
    document.getElementById('egLagTab').innerHTML=v.length?'<table class="egtab"><thead><tr><th></th><th>Art.-Nr.</th><th>Artikel</th><th class="num">Shop</th><th class="num">App</th></tr></thead><tbody>'+v.map(function(y,i){
      return '<tr><td><input type="checkbox" data-eglag="'+i+'"'+(y.neu?' checked':'')+'></td><td class="notr">'+esc(y.x.sku)+'</td><td class="notr">'+esc(y.x.name)+'</td><td class="num">'+(y.x.verwaltet&&y.x.bestand!=null?y.x.bestand:'–')+'</td><td class="num"><b>'+y.app+'</b></td></tr>'}).join('')+'</tbody></table>':
      '<p class="hint">Keine gemeinsamen Artikel. Die Art.-Nr. in der App muss gleich sein wie die SKU im Shop, und die App muss einen Lagerbestand führen.</p>';
    egLagerKnopf()}
  catch(x){var s2=document.getElementById('egLagStat');if(s2)s2.textContent=egFehlerText(x)}}
function egLagerKnopf(){var b=document.getElementById('egLagBtn');if(!b||!EG.lager)return;var n=document.querySelectorAll('[data-eglag]:checked').length;
  b.innerHTML='<button class="btn primary" data-act="eg-lager-go"'+(n?'':' disabled')+'>'+(n===1?'1 Bestand senden':n+' Bestände senden')+'</button>'}
async function egLagerSenden(){var g=EG.lager;if(!g||!g.fertig)return;var sel=[].slice.call(document.querySelectorAll('[data-eglag]:checked')).map(function(x){return g.L[+x.dataset.eglag]}).filter(Boolean);if(!sel.length)return;
  var b=document.querySelector('[data-act="eg-lager-go"]');if(b)b.disabled=true;var ok=0,fe=[];
  try{for(var i=0;i<sel.length;i+=50){var teil=sel.slice(i,i+50).map(function(y){return {id:y.x.id,eltern:y.x.eltern||0,menge:y.app}});
      var j=await egRuf('a=shop-schreiben',{key:true,body:{typ:g.typ,liste:teil},timeout:90000});ok+=j.gesendet||0;fe=fe.concat(j.fehler||[])}
    audit('Lagerbestand an '+(g.typ==='woo'?'WooCommerce':'Shopify')+' gesendet: '+ok+(fe.length?', '+fe.length+' Fehler':''));closeDialog();toast(fe.length?ok+' gesendet, '+fe.length+' Fehler: '+fe[0]:(ok===1?'1 Bestand gesendet.':ok+' Bestände gesendet.'))}
  catch(x){toast(egFehlerText(x));if(b)b.disabled=false}}

/* ---------- Mailserver einrichten ---------- */
function egMailDialog(){var m=egMail(),u=meRec(),smtp=m.art!=='mail';
  openDialog('<h2>E-Mails direkt senden</h2><p class="hint" style="margin:0 0 6px">Die App sendet über den Mailserver der Firma, mit Anhängen. Absender ist dieses Postfach; Antworten gehen an die Person, die schreibt.</p>'+
    '<div class="fld"><span class="lab">Versand über</span><div class="seg"><button type="button" class="chip" data-act="eg-mail-art" data-v="smtp" aria-pressed="'+smtp+'">Mailserver (SMTP)</button><button type="button" class="chip" data-act="eg-mail-art" data-v="mail" aria-pressed="'+!smtp+'">Webspace (PHP mail)</button></div></div>'+
    '<div id="egSmtp"'+(smtp?'':' hidden')+'><div class="grid"><label class="fld"><span class="lab">Mailserver</span><input id="egHost" value="'+esc(m.host||'')+'" placeholder="z. B. mail.firma.ch" autocapitalize="off"></label>'+
      '<label class="fld"><span class="lab">Verschlüsselung und Port</span><select id="egSich"><option value="ssl:465"'+(m.sicherheit==='ssl'?' selected':'')+'>SSL/TLS, Port 465</option><option value="starttls:587"'+(m.sicherheit!=='ssl'?' selected':'')+'>STARTTLS, Port 587</option></select></label></div>'+
      '<div class="grid"><label class="fld"><span class="lab">Benutzername</span><input id="egUser" value="'+esc(m.benutzer||'')+'" autocapitalize="off" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Passwort</span><input id="egPass" type="password" autocomplete="new-password" placeholder="'+(m.aktiv?'unverändert lassen':'')+'"></label></div>'+
      '<p class="hint" style="margin:0">Die Angaben stehen beim Mail-Anbieter (Webspace-Verwaltung, «E-Mail-Programm einrichten»). Das Passwort liegt nur verschlüsselt auf dem Server.</p></div>'+
    '<p class="hint" id="egPhpHint"'+(smtp?' hidden':'')+'>Der Webspace sendet selbst. Einfach, aber manche Empfänger stufen solche E-Mails eher als Werbung ein; der Mailserver ist zuverlässiger.</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Absender-Adresse</span><input id="egAbs" type="email" value="'+esc(m.absender||settings().email||'')+'" placeholder="info@firma.ch" autocapitalize="off"></label>'+
    '<label class="fld"><span class="lab">Absender-Name</span><input id="egName" value="'+esc(m.name||firmaName()||'')+'"></label></div>'+
    '<label class="fld"><span class="lab">Test-E-Mail an</span><input id="egTest" type="email" value="'+esc((u&&(u.sendMail||u.email))||'')+'" autocapitalize="off"></label>'+
    '<div class="foot">'+(m.aktiv?'<button class="btn" data-act="eg-mail-aus">Ausschalten</button>':'')+'<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="eg-mail-ok">Speichern und testen</button></div>',{wide:true});
  EG.mailArt=smtp?'smtp':'mail'}
async function egMailSpeichern(){var g=function(id){var x=document.getElementById(id);return x?String(x.value||'').trim():''},m=egMail(),art=EG.mailArt||'smtp',b=document.querySelector('[data-act="eg-mail-ok"]');
  var abs=g('egAbs'),test=g('egTest'),sp=g('egSich').split(':'),body={art:art,absender:abs,name:g('egName')};
  if(!validEmail(abs)){toast('Bitte eine gültige Absender-Adresse eintragen.');return}
  if(art==='smtp'){body.host=g('egHost');body.sicherheit=sp[0];body.port=+sp[1];body.benutzer=g('egUser');var pw=(document.getElementById('egPass')||{}).value||'';
    if(!body.host){toast('Bitte den Mailserver eintragen.');return}if(pw)body.pass=pw;else if(m.aktiv&&m.art==='smtp')body.passBehalten=true;else{toast('Bitte das Passwort eintragen.');return}}
  if(b)b.disabled=true;
  try{if(!egSrvKeySicher())throw egFehler('schluessel','Der Schlüssel für den Server fehlt.');
    await egRuf('a=mail-setup',{key:true,body:body});
    egSetzen(function(st){st.mailSrv={aktiv:true,art:art,absender:abs,name:body.name,host:body.host||'',sicherheit:body.sicherheit||'',port:body.port||0,benutzer:body.benutzer||'',am:Date.now()}});
    audit('E-Mail-Versand über den Server eingerichtet ('+abs+')');
    if(test&&validEmail(test)){try{await egRuf('a=mail-senden',{key:true,body:{an:[test],betreff:uiWort('Test von David’s APP'),text:egTestText(art==='smtp'?body.host:''),name:body.name},timeout:90000});
        closeDialog();toast('Gespeichert. Die Test-E-Mail ist unterwegs.')}
      catch(x){closeDialog();toast('Gespeichert, aber der Test schlug fehl: '+egFehlerText(x))}}
    else{closeDialog();toast('Gespeichert.')}
    egStatusLaden(true).then(function(){render()})}
  catch(x){toast(egFehlerText(x));if(b)b.disabled=false}}
async function egMailAus(){try{await egRuf('a=mail-setup',{body:{loeschen:true}})}catch(x){toast(egFehlerText(x));return}egSetzen(function(st){delete st.mailSrv});audit('E-Mail-Versand über den Server ausgeschaltet');closeDialog();toast('Ausgeschaltet.');render()}

/* ---------- Schreibfenster: «Senden» direkt über den Server ---------- */
var kmSendBtnsHTMLV218=kmSendBtnsHTML;kmSendBtnsHTML=function(){var h=kmSendBtnsHTMLV218.apply(this,arguments);if(!egMailAktiv())return h;
  return h.replace(/btn primary/g,'btn')+'<button class="btn primary" data-act="km-direkt">'+I.mail+'Senden</button>'};
var kmWieTextV218=kmWieText;kmWieText=function(){if(!egMailAktiv())return kmWieTextV218.apply(this,arguments);var m=egMail();
  return '«Senden» schickt die E-Mail direkt über den Mailserver der Firma, mit Anhängen. Antworten gehen an die Adresse unter «Von».'};
var kmComposeV218=kmCompose;kmCompose=function(){var r=kmComposeV218.apply(this,arguments);try{if(egMailAktiv()){var w=document.getElementById('kmWie');
    if(w&&!document.getElementById('kmKopie')){var l=document.createElement('label');l.className='egchk';l.innerHTML='<input type="checkbox" id="kmKopie" checked><span>Kopie an die Adresse unter «Von» (beim direkten Senden)</span>';w.parentNode.insertBefore(l,w)}
    if(!EG.vb&&!EG.vbLaedt)egStatusLaden(true)}}catch(e){}return r};
function egMaxBytes(){var vb=EG.vb||{},p=String(vb.maxPost||'8M').trim().toUpperCase(),m=/^(\d+(?:\.\d+)?)([KMG]?)/.exec(p),n=m?parseFloat(m[1])*({K:1024,M:1048576,G:1073741824}[m[2]]||1):8388608;
  return Math.min(n||8388608,(+vb.maxMail||20)*1048576)}
async function kmDirekt(){if(EG.senden)return;var v=kmWerte();if(!v.to&&!v.bcc){toast('Bitte einen Empfänger eintragen.');return}if(!kmAdressenOk(v)){toast('Eine E-Mail-Adresse ist ungültig.');return}
  var b=document.querySelector('[data-act="km-direkt"]');if(b){b.disabled=true;b.textContent='Wird gesendet …'}EG.senden=true;
  try{var A=await kmAnhaenge(),liste=function(s){return String(s||'').split(/[,;]\s*/).map(function(x){return x.trim()}).filter(Boolean)};
    var bcc=liste(v.bcc),kopie=document.getElementById('kmKopie'),ich=(meRec()||{}).sendMail||v.from;
    if(kopie&&kopie.checked&&v.from&&validEmail(v.from)&&bcc.indexOf(v.from)<0)bcc.push(v.from);
    var pf=postfaecher().filter(function(p){return p.a===v.from})[0],eigen=!pf||!pf.team,name=(eigen?(userName()+' · '):'')+(firmaName()||'')+(pf&&pf.team&&pf.n?' · '+pf.n:'');
    var anh=A.map(function(f){return {name:f.name,typ:f.mime,b64:b64e(f.bytes)}}),gr=anh.reduce(function(s,a){return s+a.b64.length},0)+v.body.length*2+4096;
    if(!EG.vb)await egStatusLaden(true);if(gr>egMaxBytes()){throw egFehler('groesse','Die Anhänge sind zu gross für den Webspace (höchstens etwa '+Math.floor(egMaxBytes()/1048576*0.74)+' MB). Bitte «Für Outlook» oder «Senden mit Anhang» verwenden.')}
    await ekRuf('a=mail-senden',{key:true,body:{an:liste(v.to),cc:liste(v.cc),bcc:bcc,antwort:v.from||ich||'',name:name.replace(/^ · | · $/g,''),betreff:v.subject,text:v.body,anhaenge:anh},timeout:420000});
    kmLog(v,'Server',A.map(function(f){return f.name}));closeDialog();stay();toast('Gesendet'+(A.length?' (mit '+(A.length===1?'1 Anhang':A.length+' Anhängen')+')':'')+'.')}
  catch(x){toast(egFehlerText(x));if(b){b.disabled=false;b.innerHTML=I.mail+'Senden'}}
  finally{EG.senden=false}}

/* ---------- Einbindung: E-Mail-Seite, Heute, Abzeichen, Abgleich ---------- */
if(typeof mailTabHTML==='function'){var mailTabHTMLV218=mailTabHTML;mailTabHTML=function(){var h=mailTabHTMLV218.apply(this,arguments),c='';try{c=egListeHTML(30)}catch(e){}if(!c)return h;
  var i=h.indexOf('<div class="cols2">');return i<0?c+h:h.slice(0,i)+c+h.slice(i)}}
if(typeof dashHTML==='function'){var dashHTMLV218=dashHTML;dashHTML=function(){var h=dashHTMLV218.apply(this,arguments);try{var n=egNeuZahl();if(n){var L=egListe('neu').slice(0,3);
    h='<div class="card egcard"><h2 style="display:flex;justify-content:space-between;align-items:center"><span>Neu von Webseite und Shop</span><span class="pill">'+n+'</span></h2>'+L.map(egRowHTML).join('')+(n>3?'<button type="button" class="linkbtn" data-act="nav" data-t="mail">Alle '+n+' zeigen</button>':'')+'</div>'+h}}catch(e){}return h}}
if(typeof navBadges==='function'){var navBadgesV218=navBadges;navBadges=function(){var o=navBadgesV218.apply(this,arguments);try{var n=egNeuZahl();if(n)o.mail={n:((o.mail&&o.mail.n)||0)+n,red:false}}catch(e){}return o}}
var srvAbgleichV218=srvAbgleich;srvAbgleich=async function(){var r=await srvAbgleichV218.apply(this,arguments);try{setTimeout(function(){egAbholen(false)},500)}catch(e){}return r};

document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="eg-"],[data-act="km-direkt"]');if(!b||b.disabled||!Auth.unlocked)return;var a=b.dataset.act,id=b.dataset.id,r=id?rec(id):null;
  ev.preventDefault();ev.stopPropagation();
  if(a==='km-direkt'){kmDirekt();return}
  if(a==='eg-copy'){var z=document.getElementById(b.dataset.ziel);if(!z)return;try{navigator.clipboard.writeText(z.value).then(function(){toast('Kopiert')},function(){z.select();toast('Bitte markierten Text kopieren')})}catch(e){z.select()}return}
  if(a==='eg-filter'){EG.f=b.dataset.v||'neu';var c=document.getElementById('egCard');if(c){var d=document.createElement('div');d.innerHTML=egListeHTML(30);c.replaceWith(d.firstChild)}return}
  if(a==='eg-abholen'){egAbholen(true);return}
  if(a==='eg-zeige'){egZeigen(id);return}
  if(a==='eg-auftrag-zeige'){closeDialog();go('auftrag',{id:id});return}
  if(r&&r.kind==='eingang'){if(!pMail()){lehrlingStop('Der Eingang');return}
    if(a==='eg-auftrag'){b.disabled=true;egAlsAuftrag(r);return}
    if(a==='eg-pendenz'){b.disabled=true;egAlsPendenz(r);return}
    if(a==='eg-antwort'){egAntworten(r);return}
    if(a==='eg-lager'){if(!isAdmin()){toast('Den Lagerbestand ändert der Admin.');return}egLager(r);return}
    if(a==='eg-erledigt'){egErledigt(r);closeDialog();toast('Als erledigt vermerkt');render();return}
    if(a==='eg-wieder'){r.status='neu';delete r.erledigtAm;touch(r,{now:true});closeDialog();render();return}
    if(a==='eg-loeschen'){confirmDialog('Eintrag löschen?','Zum Beispiel Werbung oder ein Test. Der Eintrag verschwindet auf allen Geräten.','Löschen',function(){delRec(r);toast('Gelöscht');render()},true);return}}
  if(!isAdmin())return;
  if(a==='eg-form'){egFormDialog();return}if(a==='eg-form-ok'){egFormSpeichern(true);return}if(a==='eg-form-aus'){egFormSpeichern(false);return}
  if(a==='eg-code'){egCodeDialog();return}
  if(a==='eg-shop'){egShopDialog(b.dataset.typ);return}if(a==='eg-shop-ok'){egShopSpeichern(b.dataset.typ);return}
  if(a==='eg-shop-weg'){var t=b.dataset.typ;confirmDialog('Shop trennen?','Neue Bestellungen kommen danach nicht mehr in den Eingang.','Trennen',function(){egShopTrennen(t)},true);return}
  if(a==='eg-lager-dlg'){egLagerDialog(b.dataset.typ);return}if(a==='eg-lager-go'){egLagerSenden();return}
  if(a==='eg-mail'){egMailDialog();return}if(a==='eg-mail-ok'){egMailSpeichern();return}if(a==='eg-mail-aus'){egMailAus();return}
  if(a==='eg-mail-art'){EG.mailArt=b.dataset.v;[].forEach.call(document.querySelectorAll('[data-act="eg-mail-art"]'),function(x){x.setAttribute('aria-pressed',String(x===b))});
    var sm=document.getElementById('egSmtp'),ph=document.getElementById('egPhpHint');if(sm)sm.hidden=EG.mailArt!=='smtp';if(ph)ph.hidden=EG.mailArt==='smtp';return}
  if(a==='eg-mail-test'){var m=egMail(),u=meRec(),to=(u&&(u.sendMail||u.email))||m.absender;b.disabled=true;
    egRuf('a=mail-senden',{key:true,body:{an:[to],betreff:uiWort('Test von David’s APP'),text:egTestText(m.host||''),name:m.name||''},timeout:90000}).then(function(){toast('Test-E-Mail gesendet.')},function(x){toast(egFehlerText(x))}).then(function(){b.disabled=false});return}
},true);
document.addEventListener('change',function(ev){var t=ev.target;if(t&&t.dataset&&t.dataset.eglag!=null)egLagerKnopf()});

