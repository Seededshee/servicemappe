/* ⟪Baustein mail⟫ */
/* ===== 2.17: Kommunikation (E-Mail und SMS) =====
   - Immer greifbar: Knopf «E-Mail» in der Kopfzeile, «E-Mail an Kunden» am Auftrag, beim Kunden und bei den Terminen.
   - Absender pro Person: Geschäfts-E-Mail, Funktion, Direktnummer und Signatur (Admin › Benutzer oder im eigenen Profil).
     Team-Postfächer (info@, service@ …) und Antwortadressen nach Zweck: Rechnungen an die Buchhaltung, Offerten/Service an die Person.
   - Ein Schreibfenster: Empfänger suchen, Vorlagen mit Platzhaltern in der Sprache des Kunden, Anhänge (PDFs des Auftrags,
     Kalendereinladung .ics, Dateien), Versand über Mail-App, «Teilen» mit Anhang, E-Mail-Datei für Outlook oder SMS.
   - Heute: «Zu benachrichtigen» (Termine bestätigen, Erinnerung am Vortag). Rundschreiben per BCC in Paketen.
   - Alles wird vermerkt: Postausgang, beim Kunden und im Verlauf des Auftrags. */
var KM={ctx:null,kind:null,dateien:[],tpl:'',sms:null};
var KM_SMS_MAX=480;
(function(){try{var s=document.createElement('style');s.textContent=
  '.kmbtn{margin-right:2px}.kmtop{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 16px}.kmtop .btn{min-height:46px}'+
  '.kmhits{border:1px solid var(--line);border-radius:10px;margin:4px 0 0;max-height:220px;overflow:auto;background:var(--surface)}'+
  '.kmhits button{display:flex;flex-direction:column;align-items:flex-start;width:100%;padding:7px 10px;border:0;border-bottom:1px solid var(--line);background:none;font:inherit;text-align:start;cursor:pointer;color:var(--ink)}'+
  '.kmhits button:hover{background:var(--surface-2)}.kmhits small{color:var(--muted)}'+
  '.kmanh{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 0}.kmanh label{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid var(--line);border-radius:999px;font-size:13px;cursor:pointer;background:var(--surface)}'+
  '.kmanh label.on{border-color:var(--accent);background:var(--accent-soft)}.kmanh input{margin:0}'+
  '.kmtpl{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}.kmtpl .btn{min-height:34px}'+
  '.kmrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:8px 0;border-bottom:1px solid var(--line)}.kmrow>span{flex:1 1 220px}.kmrow small{display:block;color:var(--muted)}'+
  '.kmrow .actions{margin:0}.kmsig{white-space:pre-line;font-size:13px;color:var(--ink-2);background:var(--surface-2);border-radius:8px;padding:8px 10px;margin:6px 0 0}'+
  '.kmcc{margin:8px 0 0}.kmcc summary{cursor:pointer;color:var(--ink-2);font-size:14px}.kmzaehl{font-size:12px;color:var(--muted);text-align:right}.kmfilter{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px}.kmfilter .search{flex:1 1 200px;margin:0}';
  document.head.appendChild(s)}catch(e){}})();

/* ---------- Absender, Antwortadresse, Signatur ---------- */
var KM_RECHNUNG={rechnung:1,teilrechnung:1,gutschrift:1,vz:1,gez:1,mahnung:1},KM_SERVICE={kv:1,eu:1,servicerapport:1,infoblatt:1,zwischenbericht:1,telefon:1};
function kmSt(){try{return settings()}catch(e){return {}}}
function kmIch(){return meRec()||(Auth&&Auth.user)||{}}
function kmPersonName(u){u=u||{};var st=kmSt(),n=u.role==='admin'?String(u.anzeige||st.unterzeichner||'').trim():String(u.name||'').trim();return /^max muster$/i.test(n)?'':n}
function kmAntwort(kind,u){var st=kmSt();u=u||kmIch();
  if(kind&&KM_RECHNUNG[kind]&&String(st.mailRechnung||'').trim())return String(st.mailRechnung).trim();
  if(kind&&KM_SERVICE[kind]&&String(st.mailService||'').trim())return String(st.mailService).trim();
  return String(u.sendMail||(Auth.user&&Auth.user.sendMail)||st.antwortMail||st.email||'').trim()}
function kmSignatur(kind,u){u=u||kmIch();var st=kmSt();
  if(String(u.signatur||'').trim())return String(u.signatur).trim().split(/\r?\n/);
  var tel=String(u.telDirekt||'').trim()||String(st.telefon||'').trim();
  return [kmPersonName(u),String(u.funktion||'').trim(),firmaName(),st.firmaZeile,st.adresse,tel?'T '+tel:'',kmAntwort(kind,u)].filter(function(x){return String(x||'').trim()})}
replyMail=function(){return kmAntwort(KM.kind)};
mailSignatur=function(){return kmSignatur(KM.kind)};
if(typeof makeDoc==='function'){var makeDocV217=makeDoc;makeDoc=function(a,typ){var alt=KM.kind;KM.kind=typ;try{return makeDocV217.apply(this,arguments)}finally{KM.kind=alt}}}
if(typeof docMailDialog==='function'){var docMailDialogKM=docMailDialog;docMailDialog=function(a,kind){KM.kind=kind||null;try{return docMailDialogKM.apply(this,arguments)}finally{setTimeout(function(){KM.kind=null},0)}}}
/* Postfächer: eigene, zweites Postfach, Team-Postfächer aus dem Admin */
function kmTeam(){var L=kmSt().mailTeam;return Array.isArray(L)?L.filter(function(p){return p&&validEmail(String(p.a||''))}):[]}
postfaecher=function(){var r=meRec()||{},st=kmSt(),out=[],seen={};
  function add(o){var a=String(o.a||'').trim().toLowerCase();if(!a||seen[a])return;seen[a]=1;out.push(o)}
  if(r.sendMail)add({n:'Mein Postfach',a:r.sendMail,url:r.web1||webmailUrl(r.sendMail),k:'web1'});
  if(r.mail2)add({n:'Zweites Postfach',a:r.mail2,url:r.web2||webmailUrl(r.mail2),k:'web2'});
  kmTeam().forEach(function(p){add({n:p.n||'Team',a:p.a,url:p.url||webmailUrl(p.a),team:1})});
  var m2=st.antwortMail;if(m2)add({n:'Geschäftsadresse',a:m2,url:webmailUrl(m2),k:'web2'});
  return out};

/* ---------- Vorlagen ---------- */
var KM_TPL={
  frei:{n:'Leere E-Mail',de:['','{anrede},\n\n\n\nFreundliche Grüsse'],en:['','{anrede},\n\n\n\nKind regards']},
  termin:{n:'Termin bestätigen',t:1,de:['Terminbestätigung {datum}, {zeit} Uhr','{anrede},\n\ngerne bestätigen wir Ihren Termin am {wochentag}, {datum} um {zeit} Uhr{bei}.\n\nFalls der Termin nicht passt, geben Sie uns bitte kurz Bescheid. Die Kalendereinladung liegt bei, wenn Sie sie angehängt haben.\n\nFreundliche Grüsse'],
    en:['Appointment confirmation {datum}, {zeit}','{anrede},\n\nwe are pleased to confirm your appointment on {wochentag}, {datum} at {zeit}{bei}.\n\nIf the appointment does not suit you, please let us know.\n\nKind regards']},
  erinnerung:{n:'Erinnerung an den Termin',t:1,de:['Erinnerung: Ihr Termin am {datum}','{anrede},\n\nwir erinnern Sie an Ihren Termin am {wochentag}, {datum} um {zeit} Uhr{bei}. {mitarbeiter_satz}\n\nFalls etwas dazwischenkommt, melden Sie sich bitte kurz.\n\nFreundliche Grüsse'],
    en:['Reminder: your appointment on {datum}','{anrede},\n\nthis is a reminder of your appointment on {wochentag}, {datum} at {zeit}{bei}. {mitarbeiter_satz}\n\nIf anything comes up, please let us know.\n\nKind regards']},
  verschiebung:{n:'Termin verschieben',t:1,de:['Ihr Termin vom {datum}','{anrede},\n\nleider müssen wir Ihren Termin vom {wochentag}, {datum} um {zeit} Uhr verschieben. Wir schlagen Ihnen folgenden neuen Termin vor:\n\n\n\nBitte geben Sie uns kurz Bescheid, ob er Ihnen passt. Wir entschuldigen uns für die Umstände.\n\nFreundliche Grüsse'],
    en:['Your appointment on {datum}','{anrede},\n\nunfortunately we have to reschedule your appointment on {wochentag}, {datum} at {zeit}. We would like to suggest the following new date:\n\n\n\nPlease let us know whether it suits you. We apologise for the inconvenience.\n\nKind regards']},
  abholbereit:{n:'Gerät abholbereit',de:['Ihr Gerät ist abholbereit{auftrag_klammer}','{anrede},\n\nIhr Gerät{geraet_satz} ist bereit und kann bei uns abgeholt werden{firma_adresse}.\n\nFreundliche Grüsse'],
    en:['Your device is ready for collection{auftrag_klammer}','{anrede},\n\nyour device{geraet_satz} is ready and can be collected from us{firma_adresse}.\n\nKind regards']},
  rueckfrage:{n:'Rückfrage',de:['Rückfrage zu Ihrem Auftrag{auftrag_leer}','{anrede},\n\nzu Ihrem Auftrag{auftrag_leer} haben wir eine kurze Frage:\n\n\n\nVielen Dank für Ihre Rückmeldung.\n\nFreundliche Grüsse'],
    en:['Question about your order{auftrag_leer}','{anrede},\n\nwe have a short question about your order{auftrag_leer}:\n\n\n\nThank you for your reply.\n\nKind regards']},
  dank:{n:'Dank nach Abschluss',de:['Vielen Dank{auftrag_klammer}','{anrede},\n\nvielen Dank für Ihren Auftrag und Ihr Vertrauen. Wir hoffen, Sie sind zufrieden. Bei Fragen sind wir gerne für Sie da.\n\nFreundliche Grüsse'],
    en:['Thank you{auftrag_klammer}','{anrede},\n\nthank you for your order and your trust. We hope you are satisfied. If you have any questions, we are happy to help.\n\nKind regards']}};
var KM_SMS={termin:{de:'Guten Tag. Wir bestätigen Ihren Termin am {wochentag}, {datum} um {zeit} Uhr. Freundliche Grüsse, {firma}',en:'Hello. We confirm your appointment on {wochentag}, {datum} at {zeit}. Kind regards, {firma}'},
  erinnerung:{de:'Guten Tag. Erinnerung an Ihren Termin am {wochentag}, {datum} um {zeit} Uhr. Freundliche Grüsse, {firma}',en:'Hello. Reminder of your appointment on {wochentag}, {datum} at {zeit}. Kind regards, {firma}'},
  abholbereit:{de:'Guten Tag. Ihr Gerät ist abholbereit. Freundliche Grüsse, {firma}',en:'Hello. Your device is ready for collection. Kind regards, {firma}'},
  frei:{de:'Guten Tag. \n\nFreundliche Grüsse, {firma}',en:'Hello. \n\nKind regards, {firma}'}};
/* Eigene Fassungen gibt es ab 2.30 für jede Sprache: Deutsch unter dem Namen der Vorlage (wie bisher), andere mit «@fr» dahinter */
function kmTplKey(key,lg){return lg==='de'?key:key+'@'+lg}
function kmTplText(key,lg){var eig=(kmSt().mailVorlagen||{})[kmTplKey(key,lg)],t=KM_TPL[key]||KM_TPL.frei;
  if(eig&&(eig.s||eig.b))return [eig.s||'',eig.b||''];return (t[lg]||t[lg==='de'?'de':'en']||t.de).slice()}
var KM_SP={de:{hallo:'Guten Tag',gruss:'Freundliche Grüsse',bei:' bei Ihnen ({adr})',ma:'{ma} kommt bei Ihnen vorbei.'},en:{hallo:'Hello',gruss:'Kind regards',bei:' at your address ({adr})',ma:'{ma} will visit you.'}};
function kmSp(lg){return KM_SP[lg]||KM_SP.en}
function kmUiLg(){var l=null;try{l=uiLang()}catch(e){}l=l||'de';return KM_WT[l]?l:'en'}
function kmLg(k,a){try{if(a&&a.lang&&KM_WT[a.lang])return a.lang;if(!k)return kmUiLg();var l=kLang(k);return KM_WT[l]?l:'en'}catch(e){return 'de'}}
var KM_WT={de:['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'],en:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']};
function kmFeld(ctx,lg){ctx=ctx||{};var k=ctx.kundeId?rec(ctx.kundeId):null,a=ctx.auftragId?rec(ctx.auftragId):null,e=ctx.einsatzId?rec(ctx.einsatzId):null,st=kmSt(),f={};
  if(!e&&a){try{e=nextTermin(a)}catch(x){}}
  var t=e&&e.termin||{},d=t.datum?new Date(t.datum+'T12:00:00'):null,ma=e&&e.zugewiesen?rec(e.zugewiesen):null;
  f.anrede=k?anredeZeile(k,lg):kmSp(lg).hallo;f.kunde=k?kShort(k):'';f.vorname=k&&k.vorname||'';f.nachname=k&&k.nachname||'';
  f.firma=firmaName();f.auftrag=a&&a.nr||'';f.auftrag_klammer=a&&a.nr?' ('+a.nr+')':'';f.auftrag_leer=a&&a.nr?' '+a.nr:'';
  var g='';try{g=a?geraeteText(a):''}catch(x){}f.geraet=g;f.geraet_satz=g?' ('+g+')':'';
  f.datum=t.datum?fmtDate(t.datum):'…';f.zeit=t.zeit||'…';f.wochentag=d?(KM_WT[lg]||KM_WT.en)[d.getDay()]:'…';
  var adr=k?kAddr(k):'';f.bei=adr&&t.datum?kmSp(lg).bei.split('{adr}').join(adr):'';
  f.mitarbeiter=ma?kmPersonName(ma):'';f.mitarbeiter_satz=f.mitarbeiter?kmSp(lg).ma.split('{ma}').join(f.mitarbeiter):'';
  f.firma_adresse=st.adresse?(lg==='de'?' ('+st.adresse+')':' ('+st.adresse+')'):'';f.telefon=String(kmIch().telDirekt||st.telefon||'');f.absender=kmPersonName(kmIch());
  return f}
function kmFuellen(txt,ctx,lg){var f=kmFeld(ctx,lg);return String(txt||'').replace(/\{([a-z_]+)\}/g,function(m,n){return f[n]!=null?f[n]:m}).replace(/[ \t]+\n/g,'\n')}
function kmMitSig(body,kind){var sig=kmSignatur(kind);return body.replace(/\s+$/,'')+(sig.length?'\n\n'+sig.join('\n'):'')}

function kmAnredeTausch(b,k){var c=KM.ctx||{},lgN=kmLg(k,c.auftragId?rec(c.auftragId):null),lgA=KM.lg||lgN;
  var leer=kmMitSig(kmFuellen(kmTplText('frei',lgA)[1],{},lgA));
  if(b.value===leer){b.value=kmMitSig(kmFuellen(kmTplText('frei',lgN)[1],c,lgN));KM.lg=lgN;return}
  var gen=kmSp(lgA).hallo;if(lgA===lgN&&b.value.indexOf(gen)===0&&/^([,!:\u060c\uff1a]|\n)/.test(b.value.slice(gen.length)))b.value=anredeZeile(k,lgN)+b.value.slice(gen.length)}
/* ---------- Empfänger ---------- */
function kmTreffer(q){q=String(q||'').toLowerCase().trim();if(q.length<2)return [];var w=q.split(/\s+/),out=[];function hit(t){t=t.toLowerCase();return w.every(function(x){return t.indexOf(x)>=0})}
  recs('kunde').forEach(function(k){var M=mailsVon(k);if(!M.length)return;if(hit([kName(k),k.firma,mailsText(k),k.kundenNr,k.ort].join(' ')))M.forEach(function(m){out.push({a:m.a,n:kName(k)||k.firma,s:'Kunde'+(m.w?' · '+m.w:'')+(k.ort?' · '+k.ort:''),kid:k.id})})});
  recs('kontakt').forEach(function(c){var M=mailsVon(c);if(!M.length)return;if(hit([c.firma,c.name,c.rolle,mailsText(c)].join(' ')))M.forEach(function(m){out.push({a:m.a,n:c.firma||c.name,s:'Kontakt'+(m.w?' · '+m.w:'')+(c.rolle?' · '+c.rolle:''),ktid:c.id})})});
  benutzer().forEach(function(u){if(!u.sendMail||u.disabled)return;if(hit([u.name,u.sendMail,u.funktion].join(' ')))out.push({a:u.sendMail,n:kmPersonName(u)||u.name,s:'Team'+(u.funktion?' · '+u.funktion:'')})});
  kmTeam().forEach(function(p){if(hit([p.n,p.a].join(' ')))out.push({a:p.a,n:p.n||p.a,s:'Team-Postfach'})});
  return out.slice(0,10)}

/* ---------- Anhänge ---------- */
function kmDocs(a){try{return a?aktiveDocs(a).filter(function(d){return d.typ!=='auftragsinfos'&&d.typ!=='telefon'}):[]}catch(e){return []}}
function kmIcsTermin(e,a,k){var t=e.termin||{};if(!t.datum)return null;var st=new Date(),stamp=st.getUTCFullYear()+pad2(st.getUTCMonth()+1)+pad2(st.getUTCDate())+'T'+pad2(st.getUTCHours())+pad2(st.getUTCMinutes())+'00Z';
  var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Davids APP//Termin//DE','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+e.id+'@davidsapp','DTSTAMP:'+stamp],dz=function(d,z){return d.replace(/-/g,'')+(z?'T'+z.replace(':','')+'00':'')};
  if(t.zeit){var s=new Date(t.datum+'T'+t.zeit+':00'),b=new Date(s.getTime()+((+t.dauer||60)*60000));L.push('DTSTART:'+dz(t.datum,t.zeit),'DTEND:'+dz(isoOf(b.getTime()),pad2(b.getHours())+':'+pad2(b.getMinutes())))}
  else{var n=new Date(t.datum+'T12:00:00');n.setDate(n.getDate()+1);L.push('DTSTART;VALUE=DATE:'+dz(t.datum),'DTEND;VALUE=DATE:'+dz(isoOf(n.getTime())))}
  var tx=function(v){return String(v||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')};
  L.push('SUMMARY:'+tx([firmaName(),typName(e.type)].filter(Boolean).join(' · ')+(a&&a.nr?' · '+a.nr:'')));if(k&&kAddr(k))L.push('LOCATION:'+tx(kAddr(k)));
  var st2=kmSt();L.push('DESCRIPTION:'+tx([firmaName(),st2.telefon?'T '+st2.telefon:'',kmAntwort()].filter(Boolean).join('\n')),'END:VEVENT','END:VCALENDAR');
  return {name:'Termin_'+t.datum+'.ics',mime:'text/calendar',bytes:new TextEncoder().encode(L.join('\r\n')+'\r\n')}}
async function kmAnhaenge(){var out=[],c=KM.ctx||{},a=c.auftragId?rec(c.auftragId):null;
  var sel=[].slice.call(document.querySelectorAll('[data-km-anh]:checked')).map(function(x){return x.getAttribute('data-km-anh')});
  for(var i=0;i<sel.length;i++){var v=sel[i];
    if(v==='ics'){var e=c.einsatzId?rec(c.einsatzId):(a?nextTermin(a):null);var f=e?kmIcsTermin(e,a,c.kundeId?rec(c.kundeId):null):null;if(f)out.push(f)}
    else if(v.indexOf('doc:')===0&&a){var d=(a.docs||[]).filter(function(x){return x.id===v.slice(4)})[0];if(d){var b=await docBytes(d);out.push({name:docFilename(a,d),mime:'application/pdf',bytes:b})}}
    else if(v.indexOf('f:')===0){var fl=KM.dateien[+v.slice(2)];if(fl)out.push({name:fl.name,mime:fl.type||'application/octet-stream',bytes:new Uint8Array(await fl.arrayBuffer())})}}
  return out}
function kmAnhHTML(){var c=KM.ctx||{},a=c.auftragId?rec(c.auftragId):null,h='',e=c.einsatzId?rec(c.einsatzId):(a?nextTermin(a):null),vor=c.anh||[];
  function chip(v,t,on){return '<label class="'+(on?'on':'')+'"><input type="checkbox" data-km-anh="'+esc(v)+'"'+(on?' checked':'')+'>'+esc(t)+'</label>'}
  kmDocs(a).forEach(function(d){h+=chip('doc:'+d.id,docTitel(d)||d.title||'PDF',vor.indexOf('doc:'+d.id)>=0)});
  if(e&&e.termin&&e.termin.datum&&e.termin.datum>=todayISO())h+=chip('ics','Kalendereinladung '+fmtDate(e.termin.datum),vor.indexOf('ics')>=0);
  KM.dateien.forEach(function(f,i){h+=chip('f:'+i,f.name,true)});
  return '<div class="fld" style="margin-top:10px"><span class="lab">Anhänge</span><div class="kmanh" id="kmAnh">'+(h||'<span class="hint">Keine Anhänge.</span>')+'</div>'+
    '<div class="actions" style="margin-top:6px"><button type="button" class="btn sm" data-act="km-datei">'+(I.upload||'')+'Datei anfügen</button><input type="file" id="kmFile" multiple hidden></div></div>'}
function kmHatAnh(){return !!document.querySelector('[data-km-anh]:checked')}

/* ---------- Schreibfenster ---------- */
function kmCompose(o){o=o||{};if(!pMail()){lehrlingStop('E-Mail schreiben');return}
  var k=o.kundeId?rec(o.kundeId):null,a=o.auftragId?rec(o.auftragId):null;if(!k&&a)k=kundeOf(a);
  KM.ctx={kundeId:k?k.id:(o.kundeId||null),ktId:o.ktId||null,auftragId:a?a.id:null,einsatzId:o.einsatzId||null,anh:o.anh||[]};KM.dateien=[];KM.tpl=o.tpl||'';
  var lg=kmLg(k,a),pf=postfaecher(),from=o.from||(pf[0]&&pf[0].a)||'',to=o.to!=null?o.to:(k&&k.email)||'';KM.lg=lg;
  var subj=o.subject||'',body=o.body||'';
  if(!o.subject&&!o.body){var tt=kmTplText(KM.tpl||'frei',lg);subj=kmFuellen(tt[0],KM.ctx,lg);body=kmMitSig(kmFuellen(tt[1],KM.ctx,lg))}
  else if(!o.body)body=kmMitSig(kmFuellen(kmTplText('frei',lg)[1],KM.ctx,lg));
  var eig=[];try{eig=vorlagen('mail')||[]}catch(e){}
  var tplOpts='<option value="">Vorlage wählen …</option><optgroup label="Vorlagen">'+Object.keys(KM_TPL).map(function(key){return '<option value="'+key+'"'+(key===KM.tpl?' selected':'')+'>'+esc(KM_TPL[key].n)+'</option>'}).join('')+'</optgroup>'+
    (eig.length?'<optgroup label="Eigene Textbausteine">'+eig.map(function(t,i){return '<option value="eig:'+i+'">'+esc(t.length>60?t.slice(0,58)+' …':t)+'</option>'}).join('')+'</optgroup>':'');
  var mob=k&&k.mobil;
  openDialog('<h2><span>Neue E-Mail</span>'+(k?' · <span class="notr">'+esc(kShort(k))+'</span>':'')+'</h2>'+
    '<label class="fld"><span class="lab">An</span><input id="kmTo" type="text" inputmode="email" autocapitalize="off" autocomplete="off" value="'+esc(to)+'" placeholder="Name oder E-Mail suchen …"><span class="fhint">Mehrere Adressen mit Komma trennen.</span></label><div class="kmhits" id="kmHits" hidden></div>'+kmAdrHTML(k||(o.ktId?rec(o.ktId):null),to,'kmTo')+
    '<div class="grid" style="margin-top:6px"><label class="fld"><span class="lab">Von</span><select id="kmFrom">'+(pf.length?pf.map(function(p){return '<option value="'+esc(p.a)+'"'+(p.a===from?' selected':'')+'>'+esc(p.a)+' · '+esc(p.n)+'</option>'}).join(''):'<option value="">(im Profil hinterlegen)</option>')+'</select><span class="fhint">In der Mail-App dasselbe Konto wählen.</span></label>'+
    '<label class="fld"><span class="lab">Vorlage</span><select id="kmTpl">'+tplOpts+'</select></label></div>'+
    '<details class="kmcc"'+(o.cc||o.bcc?' open':'')+'><summary>Kopie und Blindkopie</summary><div class="grid" style="margin-top:6px"><label class="fld"><span class="lab">Kopie (CC)</span><input id="kmCc" type="email" inputmode="email" autocapitalize="off" value="'+esc(o.cc||'')+'"></label>'+
    '<label class="fld"><span class="lab">Blindkopie (BCC)</span><input id="kmBcc" type="email" inputmode="email" autocapitalize="off" value="'+esc(o.bcc||'')+'"></label></div></details>'+
    '<label class="fld" style="margin-top:6px"><span class="lab">Betreff</span><input id="kmSubj" value="'+esc(subj)+'"></label>'+
    '<label class="fld" style="margin-top:6px"><span class="lab">Text</span><textarea id="kmBody" class="mailbox edit" rows="13">'+esc(body)+'</textarea></label>'+
    kmAnhHTML()+
    '<p class="hint" id="kmWie" style="margin:8px 0 0">'+esc(kmWieText())+'</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn" data-act="km-copy">Text kopieren</button>'+(mob?'<button class="btn" data-act="km-sms-from">SMS</button>':'')+
    '<span id="kmSendBtns">'+kmSendBtnsHTML()+'</span></div>',{wide:true});
  kmSendRefresh();
  setTimeout(function(){var b=document.getElementById(to?'kmBody':'kmTo');if(b){b.focus();if(b.id==='kmBody'){var p=b.value.indexOf('\n\n');if(p>0)try{b.setSelectionRange(p+2,p+2)}catch(e){}}}},60)}
function kmKannTeilen(){try{return typeof canShareFiles==='function'&&canShareFiles()}catch(e){return false}}
function kmWieText(){var anh=document.querySelector?kmHatAnh():false;
  if(!anh)return '«Mail-App» öffnet dein E-Mail-Programm mit Empfänger, Betreff und Text. Gesendet wird dort.';
  return kmKannTeilen()?'Mit Anhang: «Senden mit Anhang» öffnet die Auswahl deines Geräts. Dort die Mail-App wählen und den Empfänger prüfen.':'Mit Anhang: «Für Outlook» speichert eine E-Mail-Datei. Öffnen, sie erscheint mit Anhang als Entwurf (Outlook, Thunderbird).'}
function kmSendBtnsHTML(){var anh=document.querySelector?kmHatAnh():false;
  if(!anh)return '<button class="btn primary" data-act="km-send">'+I.mail+'Mail-App öffnen</button>';
  return kmKannTeilen()?'<button class="btn" data-act="km-send">Ohne Anhang</button><button class="btn primary" data-act="km-share">'+I.share+'Senden mit Anhang</button>':
    '<button class="btn" data-act="km-send">Ohne Anhang</button><button class="btn primary" data-act="km-eml">'+I.mail+'Für Outlook (mit Anhang)</button>'}
function kmSendRefresh(){var s=document.getElementById('kmSendBtns');if(s)s.innerHTML=kmSendBtnsHTML();var w=document.getElementById('kmWie');if(w)w.textContent=kmWieText();
  [].forEach.call(document.querySelectorAll('[data-km-anh]'),function(x){x.parentNode.classList.toggle('on',x.checked)})}
function kmWerte(){var g=function(id){var el=document.getElementById(id);return el?String(el.value||''):''};
  return {from:g('kmFrom'),to:g('kmTo').trim(),cc:g('kmCc').trim(),bcc:g('kmBcc').trim(),subject:g('kmSubj'),body:g('kmBody')}}
function kmAdressenOk(v){var ok=true;[v.to,v.cc,v.bcc].forEach(function(s){String(s||'').split(/[,;]\s*/).filter(Boolean).forEach(function(x){if(!validEmail(x.trim()))ok=false})});return ok}
function kmLog(v,via,anh){var c=KM.ctx||{},m=newRec('mailout',{at:Date.now(),from:v.from,to:v.to,cc:v.cc,bcc:v.bcc,subject:v.subject,body:v.body,via:via,kundeId:c.kundeId||null,ktId:c.ktId||null,auftragId:c.auftragId||null,einsatzId:c.einsatzId||null,tpl:KM.tpl||'',anh:anh||[],byName:userName(),byId:Auth.user?Auth.user.id:''});
  var a=c.auftragId?rec(c.auftragId):null;if(a){a.mails=(a.mails||[]).concat([{id:m.id,at:m.at,kind:'frei',to:v.to,subject:v.subject,body:v.body,via:via,docTitle:(anh||[]).join(', ')}]);touch(a,{meta:true,now:true})}
  var e=c.einsatzId?rec(c.einsatzId):(a&&(KM.tpl==='termin'||KM.tpl==='erinnerung'||KM.tpl==='verschiebung')?nextTermin(a):null);
  if(e&&/^(termin|erinnerung|verschiebung)$/.test(KM.tpl)){e.kom=Object.assign({},kmKom(e),{fuer:kmFuer(e)});e.kom[KM.tpl]=Date.now();e.kom.by=userName();touch(e,{meta:true,now:true,keepStatus:true})}
  return m}
function kmMailto(v){return 'mailto:'+v.to.split(/[,;]\s*/).filter(Boolean).map(function(x){return encodeURIComponent(x.trim()).replace(/%40/g,'@')}).join(',')+'?'+(v.cc?'cc='+encodeURIComponent(v.cc)+'&':'')+(v.bcc?'bcc='+encodeURIComponent(v.bcc)+'&':'')+
  'subject='+encodeURIComponent(v.subject)+'&body='+encodeURIComponent(v.body.replace(/\r?\n/g,'\r\n'))}
function kmSend(){var v=kmWerte();if(!v.to&&!v.bcc){toast('Bitte einen Empfänger eintragen.');return}if(!kmAdressenOk(v)){toast('Eine E-Mail-Adresse ist ungültig.');return}
  var href=kmMailto(v);kmLog(v,'Mail-App',[]);closeDialog();location.href=href;setTimeout(function(){try{stay()}catch(e){}toast('An die Mail-App übergeben und vermerkt')},500)}
async function kmShare(){var v=kmWerte();if(v.to&&!kmAdressenOk(v)){toast('Eine E-Mail-Adresse ist ungültig.');return}
  try{var A=await kmAnhaenge(),files=A.map(function(f){return new File([f.bytes],capName(f.name),{type:f.mime})});
    await navigator.share({files:files,title:v.subject,text:(v.to?(v.to+'\n\n'):'')+v.body});kmLog(v,'Teilen',A.map(function(f){return f.name}));closeDialog();stay();toast('Vermerkt')}
  catch(e){if(e&&e.name==='AbortError')return;console.warn(e);toast('Teilen ging nicht. Bitte «Ohne Anhang» oder «Text kopieren» verwenden.')}}
async function kmEml(){var v=kmWerte();if(v.to&&!kmAdressenOk(v)){toast('Eine E-Mail-Adresse ist ungültig.');return}
  try{var A=await kmAnhaenge(),ok=await kmEmlSpeichern(v,A);if(ok){kmLog(v,'E-Mail-Datei',A.map(function(f){return f.name}));closeDialog();stay()}}catch(e){console.error(e);toast('Die E-Mail-Datei liess sich nicht erstellen.')}}
async function kmEmlSpeichern(v,A){var eml=await emlBauen({to:v.to,subject:v.subject,text:v.body,dateien:A});
  var kopf=[];if(v.cc)kopf.push('Cc: '+v.cc.replace(/[\r\n]+/g,' '));if(v.bcc)kopf.push('Bcc: '+v.bcc.replace(/[\r\n]+/g,' '));var rt=kmAntwort(KM.kind);if(rt&&v.from&&rt.toLowerCase()!==v.from.toLowerCase())kopf.push('Reply-To: '+rt);
  if(kopf.length)eml=eml.replace(/\r\nSubject: /,'\r\n'+kopf.join('\r\n')+'\r\nSubject: ');
  var nm=capName(String(v.subject||'E-Mail').slice(0,60))+'.eml';
  if(await saveFile(nm,new Blob([eml],{type:'message/rfc822'}),'message/rfc822')){toast('E-Mail-Datei gespeichert: «'+nm+'». Öffnen, sie erscheint mit Anhang als Entwurf.');return true}return false}
function kmCopy(){var v=kmWerte(),t=(v.subject?v.subject+'\n\n':'')+v.body;
  try{navigator.clipboard.writeText(t).then(function(){toast('Text kopiert')},function(){toast('Kopieren ging nicht')})}catch(e){toast('Kopieren ging nicht')}}
function kmTplWahl(v){var c=KM.ctx||{},k=c.kundeId?rec(c.kundeId):null,lg=kmLg(k,c.auftragId?rec(c.auftragId):null),b=document.getElementById('kmBody'),s=document.getElementById('kmSubj');if(!b)return;
  if(v.indexOf('eig:')===0){var eig=[];try{eig=vorlagen('mail')||[]}catch(e){}var t=eig[+v.slice(4)]||'';var p=b.value.indexOf('\n\n');
    b.value=p>0?b.value.slice(0,p+2)+t+'\n\n'+b.value.slice(p+2).replace(/^\s+/,''):t+'\n\n'+b.value;return}
  KM.tpl=v;KM.lg=lg;var tt=kmTplText(v,lg);if(s&&tt[0])s.value=kmFuellen(tt[0],c,lg);b.value=kmMitSig(kmFuellen(tt[1],c,lg));
  if(KM_TPL[v]&&KM_TPL[v].t){var ic=document.querySelector('[data-km-anh="ics"]');if(ic&&!ic.checked){ic.checked=true;kmSendRefresh()}}}

/* ---------- SMS ---------- */
function kmSmsNr(k){var m=String(k&&k.mobil||'').trim();if(!m)return '';try{return telHref(m).replace(/^tel:/,'').replace(/[^\d+]/g,'')}catch(e){return m.replace(/[^\d+]/g,'')}}
function kmSmsDialog(ctx,tpl){if(!pMail()){lehrlingStop('SMS schreiben');return}ctx=ctx||KM.ctx||{};var k=ctx.kundeId?rec(ctx.kundeId):null;if(!k&&ctx.auftragId){var a0=rec(ctx.auftragId);k=a0?kundeOf(a0):null;if(k)ctx.kundeId=k.id}
  if(!k||!k.mobil){toast('Für SMS fehlt die Handynummer des Kunden.');return}KM.ctx=ctx;KM.tpl=tpl||'';var lg=kmLg(k,ctx.auftragId?rec(ctx.auftragId):null),t=(KM_SMS[tpl]||KM_SMS.frei)[lg]||KM_SMS.frei.en;
  openDialog('<h2><span>SMS</span> · <span class="notr">'+esc(kShort(k))+'</span></h2><p class="hint notr" style="margin:0 0 8px">'+esc(k.mobil)+'</p><div class="kmtpl">'+['termin','erinnerung','abholbereit','frei'].map(function(x){return '<button type="button" class="btn sm'+(x===(tpl||'frei')?' primary':'')+'" data-act="km-sms-tpl" data-v="'+x+'">'+esc({termin:'Termin bestätigen',erinnerung:'Erinnerung',abholbereit:'Abholbereit',frei:'Eigener Text'}[x])+'</button>'}).join('')+'</div>'+
    '<textarea id="kmSms" rows="5" maxlength="'+KM_SMS_MAX+'">'+esc(kmFuellen(t,ctx,lg))+'</textarea><div class="kmzaehl" id="kmSmsN"></div>'+
    '<p class="hint" style="margin:6px 0 0">Öffnet die SMS-App des Handys mit Nummer und Text. Gesendet wird dort.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="km-sms-go">SMS-App öffnen</button></div>',{center:true});kmSmsZaehl()}
function kmSmsZaehl(){var t=document.getElementById('kmSms'),n=document.getElementById('kmSmsN');if(t&&n){var l=t.value.length;n.textContent=l+' / '+(l>160?Math.ceil(l/153)+' SMS':'1 SMS')}}
function kmSmsGo(){var c=KM.ctx||{},k=c.kundeId?rec(c.kundeId):null,t=(document.getElementById('kmSms')||{}).value||'';if(!k)return;var nr=kmSmsNr(k);if(!nr){toast('Für SMS fehlt die Handynummer des Kunden.');return}
  kmLog({from:'',to:'SMS '+k.mobil,cc:'',bcc:'',subject:'SMS',body:t},'SMS',[]);closeDialog();location.href='sms:'+nr+'?body='+encodeURIComponent(t);setTimeout(function(){try{stay()}catch(e){}toast('An die SMS-App übergeben und vermerkt')},500)}

/* ---------- Zu benachrichtigen (Heute und Mail) ---------- */
/* Was der Kunde schon weiss (bestätigt, erinnert, erledigt). Es gilt für diesen Tag und diese Zeit: Wird der Termin verschoben, beginnt es von vorn */
function kmFuer(e){var t=e&&e.termin||{};return (t.datum||'')+(t.zeit?'T'+t.zeit:'')}
function kmKom(e){var k=e&&e.kom;return k&&(!k.fuer||k.fuer===kmFuer(e))?k:{}}
function kmAufgaben(alle){var heute=todayISO(),mo=new Date();mo.setDate(mo.getDate()+1);var morgen=isoOf(mo.getTime()),b=new Date();b.setDate(b.getDate()+14);var bis=isoOf(b.getTime()),me=Auth.user?Auth.user.id:'',out=[];
  recs('einsatz').forEach(function(e){var t=e.termin;if(!t||!t.datum||e.status==='erledigt'||t.datum<=heute||t.datum>bis)return;if(!alle&&!isAdmin()&&e.zugewiesen&&e.zugewiesen!==me)return;
    var a=auftragOf(e);if(!a||a.archiviert||a.status==='abgeschlossen')return;var k=kundeOf(a);if(!k||!(k.email||k.mobil))return;var kom=kmKom(e);if(kom.ok)return;
    if(t.datum===morgen&&!kom.erinnerung&&!(kom.termin&&Date.now()-kom.termin<36*3600000))out.push({e:e,a:a,k:k,art:'erinnerung'});else if(t.datum>morgen&&!kom.termin&&!kom.erinnerung)out.push({e:e,a:a,k:k,art:'termin'})});
  return out.sort(function(x,y){var p=x.e.termin.datum+(x.e.termin.zeit||''),q=y.e.termin.datum+(y.e.termin.zeit||'');return p<q?-1:p>q?1:0})}
function kmAufgabeRow(x){var e=x.e,k=x.k,c='data-a="'+esc(x.a.id)+'" data-e="'+esc(e.id)+'" data-v="'+x.art+'"';
  return '<div class="kmrow"><span><b'+(/^(Frau|Herr|Familie) /.test(kShort(k))?'':' class="notr"')+'>'+esc(kShort(k))+'</b> · '+esc(terminLabel(e))+'<small>'+esc(x.art==='erinnerung'?'Morgen: Erinnerung senden':'Termin noch nicht bestätigt')+(x.a.nr?' · '+esc(x.a.nr):'')+'</small></span>'+
    '<div class="actions">'+(k.email?'<button type="button" class="btn sm primary" data-act="km-auf-mail" '+c+'>'+I.mail+'E-Mail</button>':'')+(k.mobil?'<button type="button" class="btn sm" data-act="km-auf-sms" '+c+'>SMS</button>':'')+
    '<button type="button" class="btn sm ghost" data-act="km-auf-ok" '+c+' title="Schon erledigt, z. B. telefonisch">'+I.check+'Erledigt</button></div></div>'}
function kmAufgabenHTML(max){var L=kmAufgaben(false);if(!L.length||!pMail())return '';var n=max||6;
  return '<div class="card kmauf"><h2>Zu benachrichtigen <span class="cnt">'+L.length+'</span></h2><p class="hint" style="margin:0 0 4px">Termine in den nächsten 14 Tagen.'+qh('Termine bestätigen und am Vortag erinnern, per E-Mail mit Kalendereinladung oder per SMS. «Erledigt» ohne Nachricht, z. B. nach einem Anruf.')+'</p>'+
    L.slice(0,n).map(kmAufgabeRow).join('')+(L.length>n?'<div class="actions"><button type="button" class="btn sm" data-act="nav" data-t="mail">Alle '+L.length+' zeigen</button></div>':'')+'</div>'}

/* ---------- Postausgang ---------- */
var KM_F={q:'',meine:false};
function kmAusgang(){var L=[];recs('mailout').forEach(function(m){L.push({id:m.id,at:m.at,s:m.subject,to:m.to,by:m.byName,via:m.via,mo:1,kid:m.kundeId,aid:m.auftragId})});
  var ids={};L.forEach(function(x){ids[x.id]=1});
  recs('auftrag').forEach(function(a){(a.mails||[]).forEach(function(m){if(ids[m.id])return;L.push({id:m.id,at:m.at,s:m.subject,to:m.to,by:m.byName||'',via:m.via,aid:a.id,anr:a.nr,doc:m.docTitle})})});
  return L.sort(function(x,y){return (y.at||0)-(x.at||0)})}
function kmAusgangHTML(){var L=kmAusgang(),q=KM_F.q.toLowerCase().trim(),me=userName();
  var F=L.filter(function(x){return (!KM_F.meine||x.by===me)&&(!q||[x.s,x.to,x.by,x.anr,x.doc].join(' ').toLowerCase().indexOf(q)>=0)});
  return '<div class="card" id="kmAus"><h2>Postausgang <span class="cnt">'+L.length+'</span></h2><div class="kmfilter"><label class="search"><span class="vh">Postausgang durchsuchen</span>'+I.search+'<input id="kmQ" type="search" value="'+esc(KM_F.q)+'" placeholder="Betreff, Empfänger, Auftrag …" autocomplete="off"></label>'+
    '<button type="button" class="btn sm'+(KM_F.meine?' primary':'')+'" data-act="km-meine">Nur meine</button></div><div id="kmAusL">'+kmAusgangListe(F)+'</div></div>'}
function kmAusgangListe(F){if(!F.length)return '<div class="emptyline">Keine E-Mails.</div>';
  return F.slice(0,60).map(function(x){return '<button class="erow" '+(x.mo?'data-act="mo-view" data-id="'+esc(x.id)+'"':'data-act="open-a" data-id="'+esc(x.aid)+'"')+'><span class="n">'+I.mail+'</span><span class="t"><b'+(x.s?' class="notr"':'')+'>'+esc(x.s||'(ohne Betreff)')+'</b><span>'+esc(fmtStamp(x.at))+(x.to?' · <span class="notr">'+esc(x.to)+'</span>':'')+(x.by?' · <span class="notr">'+esc(x.by)+'</span>':'')+(x.via?' · <span>'+esc(x.via)+'</span>':'')+(x.anr?' · <span class="notr">'+esc(x.anr)+'</span>':'')+(x.doc?' · <span class="notr">'+esc(x.doc)+'</span>':'')+'</span></span></button>'}).join('')+(F.length>60?'<p class="hint">Es werden die neuesten 60 angezeigt.</p>':'')}

/* ---------- Rundschreiben ---------- */
var KM_RS={ziel:'news',ort:''};
function kmRsListe(){var ks=recs('kunde').filter(function(k){return validEmail(String(k.email||'').trim())}),z=KM_RS.ziel;
  if(z==='news')ks=ks.filter(function(k){return k.newsletter});
  else if(z==='vertrag'){var v={};recs('vertrag').forEach(function(x){if(x.kundeId)v[x.kundeId]=1});ks=ks.filter(function(k){return v[k.id]})}
  else if(z==='offen'){var o={};recs('auftrag').forEach(function(a){if(a.status!=='abgeschlossen'&&!a.archiviert&&a.kundeId)o[a.kundeId]=1});ks=ks.filter(function(k){return o[k.id]})}
  else if(z==='ort'){var q=String(KM_RS.ort||'').trim().toLowerCase();ks=q?ks.filter(function(k){return String(k.plz||'').toLowerCase().indexOf(q)===0||String(k.ort||'').toLowerCase().indexOf(q)===0}):[]}
  var seen={};return ks.filter(function(k){var m=String(k.email).trim().toLowerCase();if(seen[m])return false;seen[m]=1;return true})}
function kmRsDialog(){if(!pMail()){lehrlingStop('E-Mail schreiben');return}
  var Z=[['news','Für den Newsletter angemeldet'],['alle','Alle Kunden mit E-Mail'],['vertrag','Kunden mit Wartungsvertrag'],['offen','Kunden mit offenem Auftrag'],['ort','Kunden aus Ort oder PLZ']];
  openDialog('<h2>Rundschreiben</h2><p class="hint" style="margin:0 0 8px">Eine E-Mail an viele Kunden, als Blindkopie (BCC) in Paketen zu 40 Adressen.'+qh('Werbung nur an Kunden, die zugestimmt haben (Newsletter). Reine Service-Informationen, z. B. geänderte Öffnungszeiten, dürfen an alle Kunden gehen. Jeder Empfänger sieht nur seine eigene Adresse.')+'</p>'+
    '<div class="seg" style="flex-wrap:wrap">'+Z.map(function(z){return '<button type="button" data-act="km-rs-ziel" data-v="'+z[0]+'" aria-pressed="'+(KM_RS.ziel===z[0])+'">'+esc(z[1])+'</button>'}).join('')+'</div>'+
    '<label class="fld" id="kmRsOrtF" style="margin-top:8px'+(KM_RS.ziel==='ort'?'':';display:none')+'"><span class="lab">Ort oder PLZ beginnt mit</span><input id="kmRsOrt" value="'+esc(KM_RS.ort)+'" autocomplete="off"></label>'+
    '<p class="sub" id="kmRsN" style="margin:10px 0 6px"></p>'+
    '<label class="fld"><span class="lab">Betreff</span><input id="kmRsSubj"></label><label class="fld" style="margin-top:6px"><span class="lab">Text</span><textarea id="kmRsBody" rows="9">'+esc(kmSp(kmUiLg()).hallo+'\n\n\n\n'+kmSp(kmUiLg()).gruss+'\n\n'+kmSignatur().join('\n'))+'</textarea></label>'+
    '<div id="kmRsPak" style="margin-top:10px"></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button><button class="btn" data-act="km-rs-copy">Adressen kopieren</button><button class="btn" data-act="km-rs-csv">Adressen als CSV</button></div>',{wide:true});
  kmRsNeu()}
function kmRsNeu(){var L=kmRsListe(),n=document.getElementById('kmRsN'),p=document.getElementById('kmRsPak'),f=document.getElementById('kmRsOrtF');if(f)f.style.display=KM_RS.ziel==='ort'?'':'none';
  if(n)n.textContent=L.length===1?'1 Empfänger':L.length+' Empfänger';
  if(p){var pak=Math.ceil(L.length/40),h='';for(var i=0;i<pak;i++){var von=i*40+1,bis=Math.min(L.length,(i+1)*40);h+='<button type="button" class="btn'+(i===0?' primary':'')+'" data-act="km-rs-go" data-i="'+i+'">'+I.mail+'Paket '+(i+1)+' ('+von+'–'+bis+')</button> '}
    p.innerHTML=L.length?'<p class="hint" style="margin:0 0 6px">Jedes Paket öffnet die Mail-App einmal. Nacheinander senden.</p>'+h:'<p class="hint">Keine Empfänger mit dieser Auswahl.</p>'}}
function kmRsGo(i){var L=kmRsListe().slice(i*40,(i+1)*40);if(!L.length)return;var s=(document.getElementById('kmRsSubj')||{}).value||'',b=(document.getElementById('kmRsBody')||{}).value||'';
  if(!s.trim()){toast('Bitte einen Betreff eintragen.');return}var pf=postfaecher(),fr=(pf[0]&&pf[0].a)||kmAntwort();
  var v={from:fr,to:fr||'',cc:'',bcc:L.map(function(k){return String(k.email).trim()}).join(','),subject:s,body:b};
  KM.ctx={};KM.tpl='rundschreiben';kmLog(v,'Rundschreiben (BCC)',[]);
  var btn=document.querySelector('[data-act="km-rs-go"][data-i="'+i+'"]');if(btn){btn.classList.remove('primary');btn.disabled=true;var nx=document.querySelector('[data-act="km-rs-go"][data-i="'+(i+1)+'"]');if(nx)nx.classList.add('primary')}
  audit('Rundschreiben «'+s+'»: Paket '+(i+1)+' mit '+L.length+' Empfängern an die Mail-App übergeben');location.href=kmMailto(v)}

/* ---------- Mail-Bereich ---------- */
mailTabHTML=function(){var pf=postfaecher();
  var h='<div class="kmtop"><button type="button" class="btn primary" data-act="mail-new">'+I.mail+'Neue E-Mail</button><button type="button" class="btn" data-act="km-rs">'+I.users+'Rundschreiben</button>'+(isAdmin()?'<button type="button" class="btn" data-act="km-admin">'+I.sliders+'Absender und Vorlagen</button>':'')+'</div>';
  h+='<div class="cols2"><div>'+kmAufgabenHTML(20)+kmAusgangHTML()+'</div><div>';
  h+='<div class="card"><h2>Postfächer</h2>'+(pf.length?pf.map(function(p){return '<div class="mbox"><div><b'+(p.team?' class="notr"':'')+'>'+esc(p.n)+'</b><span class="notr">'+esc(p.a)+'</span></div><div class="actions">'+
      (p.url?'<a class="btn" href="'+esc(p.url)+'" target="_blank" rel="noopener">'+I.mail+'Postfach öffnen</a>':(p.k?'<button class="btn" data-act="mb-url" data-k="'+p.k+'">Webmail-Adresse festlegen</button>':''))+
      '<button class="btn primary" data-act="mail-new" data-from="'+esc(p.a)+'">'+I.plus+'Neue E-Mail</button></div></div>'}).join(''):'<div class="note"><span>Noch kein Postfach. Im Profil die Geschäfts-E-Mail eintragen.</span>'+(isAdmin()?' <span>Team-Postfächer: Admin › Firma › E-Mail-Einstellungen.</span>':'')+' <button class="linkbtn inline" data-act="profil">Zum Profil</button></div>')+
    '<div class="kmsig notr">'+esc(kmSignatur().join('\n')||'–')+'</div><p class="hint" style="margin:6px 0 0">So endet deine E-Mail. Ändern: Einstellungen › Mein Profil'+(isAdmin()?' oder Admin › Benutzer':'')+'.</p></div>';
  var ks=kontakte();
  h+='<div class="card"><h2>Kontakte <span class="cnt">'+ks.length+'</span></h2><p class="hint" style="margin:0 0 8px">Geschäftskontakte, keine Endkunden.'+qh('Geschäftskontakte, die keine Endkunden sind. Kunden mit E-Mail-Adresse erscheinen bei der Suche ebenfalls.')+'</p>'+
    '<label class="search"><span class="vh">Kontakte suchen</span>'+I.search+'<input id="mq" type="search" value="'+esc(S.mq||'')+'" placeholder="Name, Firma, Rolle, E-Mail …" autocomplete="off"></label><div id="mqRes">'+kontaktListeHTML(String(S.mq||''))+'</div>'+
    '<div class="actions"><button class="btn" data-act="kt-new">'+I.plus+'Kontakt erfassen</button></div></div>';
  return h+'</div></div>'};
if(typeof TITEL!=='undefined')TITEL.mail='E-Mail & Kontakte';
(function(){try{var i=-1;NAVS_ALL.forEach(function(x,j){if(x[0]==='mail')i=j});if(i>=0){var m=NAVS_ALL.splice(i,1)[0];m[1]='E-Mail & Kontakte';var k=-1;NAVS_ALL.forEach(function(x,j){if(x[0]==='kunden')k=j});NAVS_ALL.splice(k+1,0,m)}}catch(e){}})();
if(typeof navBadges==='function'){var navBadgesKM=navBadges;navBadges=function(){var o=navBadgesKM.apply(this,arguments);try{if(pMail()){var n=kmAufgaben(false).length;if(n)o.mail={n:n,red:false}}}catch(e){}return o}}
/* Kopfzeile: Knopf «E-Mail» neben «Neu» */
if(typeof topBar==='function'){var topBarKM=topBar;topBar=function(){var h=topBarKM.apply(this,arguments);try{if(Auth.unlocked&&pMail())h=h.replace('<button class="btn primary newbtn"','<button class="iconbtn kmbtn" data-act="mail-new" aria-label="E-Mail schreiben" title="E-Mail schreiben">'+I.mail+'</button><button class="btn primary newbtn"')}catch(e){}return h}}
if(typeof mehrHTML==='function'){var mehrHTMLKM=mehrHTML;mehrHTML=function(){var h=mehrHTMLKM.apply(this,arguments);return h.replace('<b>Mail und Kontakte</b><small>Postfächer, Geschäftskontakte, E-Mails schreiben</small>','<b>E-Mail & Kontakte</b><small>Schreiben, SMS, Rundschreiben, Postausgang, Kontakte</small>')}}
/* Heute: Zu benachrichtigen */
if(typeof dashHTML==='function'){var dashHTMLKM=dashHTML;dashHTML=function(){var h=dashHTMLKM.apply(this,arguments);try{var c=kmAufgabenHTML(5);if(c)h=c+h}catch(e){}return h}}

/* ---------- Kunde, Auftrag, Termine ---------- */
kundeMailsHTML=function(k){var seen={},l=[];recs('mailout').forEach(function(m){if(m.kundeId===k.id){seen[m.id]=1;l.push({id:m.id,at:m.at,s:m.subject,to:m.to,by:m.byName,via:m.via,mo:1})}});
  auftraegeOf(k,true).forEach(function(a){(a.mails||[]).forEach(function(m){if(seen[m.id])return;seen[m.id]=1;l.push({at:m.at,s:m.subject,to:m.to,auf:a.nr,aid:a.id,via:m.via})})});
  l.sort(function(a,b){return (b.at||0)-(a.at||0)});
  var h='<div class="card"><h2>E-Mail und SMS <span class="cnt">'+l.length+'</span></h2>';
  if(pMail()){if(k.email)h+='<div class="kmtpl"><button type="button" class="btn primary" data-act="mail-new" data-to="'+esc(k.email)+'" data-k="'+esc(k.id)+'">'+I.mail+'E-Mail schreiben</button>'+(k.mobil?'<button type="button" class="btn" data-act="km-sms" data-k="'+esc(k.id)+'">SMS</button>':'')+'<button type="button" class="btn" data-act="km-neu" data-k="'+esc(k.id)+'" data-tpl="rueckfrage">Rückfrage</button></div>';
    else h+='<div class="grid" style="margin:0 0 8px"><label class="fld"><span class="lab">E-Mail-Adresse</span><input id="kmKMail" type="email" inputmode="email" autocapitalize="off" placeholder="name@beispiel.ch"></label></div><div class="actions" style="margin:0 0 8px"><button type="button" class="btn primary" data-act="km-kmail" data-k="'+esc(k.id)+'">Speichern und E-Mail schreiben</button>'+(k.mobil?'<button type="button" class="btn" data-act="km-sms" data-k="'+esc(k.id)+'">SMS</button>':'')+'</div>'}
  h+=(l.length?l.slice(0,10).map(function(m){return '<button class="erow" '+(m.mo?'data-act="mo-view" data-id="'+esc(m.id)+'"':'data-act="open-a" data-id="'+esc(m.aid)+'"')+'><span class="n">'+I.mail+'</span><span class="t"><b'+(m.s?' class="notr"':'')+'>'+esc(m.s||'(ohne Betreff)')+'</b><span>'+esc(fmtStamp(m.at))+(m.auf?' · <span>Auftrag</span> <span class="notr">'+esc(m.auf)+'</span>':'')+(m.by?' · <span class="notr">'+esc(m.by)+'</span>':'')+(m.via?' · <span>'+esc(m.via)+'</span>':'')+'</span></span></button>'}).join(''):'<div class="emptyline">Noch keine E-Mails.</div>');
  return h+'</div>'};
if(typeof uebersichtHTML==='function'){var uebersichtHTMLKM=uebersichtHTML;uebersichtHTML=function(a){var h=uebersichtHTMLKM.apply(this,arguments);
  try{var k=kundeOf(a);if(k&&pMail()){var b='<button class="btn primary" data-act="km-neu" data-a="'+esc(a.id)+'">'+I.mail+'E-Mail an Kunden</button>'+(k.mobil?'<button class="btn" data-act="km-sms" data-a="'+esc(a.id)+'">SMS</button>':'');
      var tag='<button class="btn" data-act="open-k" data-id="'+k.id+'">';var p=h.indexOf(tag);if(p>=0)h=h.slice(0,p)+b+h.slice(p)}}catch(e){}return h}}
if(typeof termineHTML==='function'){var termineHTMLKM=termineHTML;termineHTML=function(a){var h=termineHTMLKM.apply(this,arguments);
  try{var k=kundeOf(a),e=nextTermin(a);if(k&&e&&e.termin&&e.termin.datum&&pMail()&&(k.email||k.mobil)){var kom=kmKom(e),c='data-a="'+esc(a.id)+'" data-e="'+esc(e.id)+'"';
      var st=kom.termin?'Bestätigt '+fmtStamp(kom.termin):(kom.erinnerung?'Erinnert '+fmtStamp(kom.erinnerung):'Noch nicht bestätigt');
      h='<div class="card"><h2>Kunde informieren</h2><p class="hint" style="margin:0 0 8px">Nächster Termin: '+esc(terminLabel(e))+' · '+esc(st)+'</p><div class="actions">'+
        (k.email?'<button class="btn primary" data-act="km-auf-mail" '+c+' data-v="termin">'+I.mail+'Termin bestätigen</button><button class="btn" data-act="km-auf-mail" '+c+' data-v="erinnerung">Erinnerung</button><button class="btn" data-act="km-auf-mail" '+c+' data-v="verschiebung">Verschiebung</button>':'')+
        (k.mobil?'<button class="btn" data-act="km-auf-sms" '+c+' data-v="termin">SMS</button>':'')+'</div></div>'+h}}catch(x){}return h}}

/* ---------- Admin: Absender, Team-Postfächer, Antwortadressen, Vorlagen ---------- */
function kmAdminHTML(){var st=kmSt(),T=kmTeam(),U=benutzer().filter(function(u){return !u.disabled});
  var h='<div class="card"><h2>Absender der Mitarbeitenden</h2><p class="hint" style="margin:0 0 8px">Jede Person schreibt mit ihrer Geschäfts-E-Mail und eigener Signatur. Bearbeiten über «Bearbeiten» oder im eigenen Profil.</p>'+
    U.map(function(u){return '<div class="kmrow"><span><b class="notr">'+esc(kmPersonName(u)||u.name)+'</b>'+(u.funktion?' · <span class="notr">'+esc(u.funktion)+'</span>':'')+'<small>'+(u.sendMail?'<span class="notr">'+esc(u.sendMail)+'</span>':'keine Geschäfts-E-Mail')+(u.telDirekt?' · <span class="notr">T '+esc(u.telDirekt)+'</span>':'')+'</small></span><div class="actions"><button type="button" class="btn sm" data-act="u-edit" data-id="'+esc(u.id)+'">Bearbeiten</button></div></div>'}).join('')+'</div>';
  h+='<div class="card"><h2>Team-Postfächer</h2><p class="hint" style="margin:0 0 8px">Gemeinsame Adressen wie info@ oder service@. Sie erscheinen bei allen unter «Von» und «Postfächer».</p><div id="kmTeamL">'+
    (T.length?T.map(function(p,i){return '<div class="kmrow"><span><b class="notr">'+esc(p.n||'Team')+'</b><small class="notr">'+esc(p.a)+(p.url?' · '+esc(p.url):'')+'</small></span><div class="actions"><button type="button" class="btn sm ghost" data-act="km-team-del" data-i="'+i+'">Entfernen</button></div></div>'}).join(''):'<div class="emptyline">Noch keine Team-Postfächer.</div>')+'</div>'+
    '<div class="grid" style="margin-top:8px"><label class="fld"><span class="lab">Name</span><input id="kmTN" placeholder="z. B. Service"></label><label class="fld"><span class="lab">E-Mail-Adresse</span><input id="kmTA" type="email" inputmode="email" autocapitalize="off" placeholder="service@…"></label>'+
    '<label class="fld wide"><span class="lab">Webmail-Adresse (optional)</span><input id="kmTU" type="url" inputmode="url" autocapitalize="off" placeholder="https://…"></label></div><div class="actions"><button type="button" class="btn" data-act="km-team-add">'+I.plus+'Team-Postfach hinzufügen</button></div></div>';
  h+='<div class="card"><h2>Antworten an</h2><p class="hint" style="margin:0 0 8px">Welche Adresse in der Signatur und in den PDFs als Kontakt steht. Leer: die Adresse der Person, die schreibt.</p><div class="grid">'+
    '<label class="fld"><span class="lab">Rechnungen, Mahnungen, Zahlungen</span><input id="kmAR" type="email" inputmode="email" autocapitalize="off" value="'+esc(st.mailRechnung||'')+'" placeholder="z. B. buchhaltung@…"></label>'+
    '<label class="fld"><span class="lab">Offerten und Service</span><input id="kmAS" type="email" inputmode="email" autocapitalize="off" value="'+esc(st.mailService||'')+'" placeholder="leer = Person, die schreibt"></label></div>'+
    '<div class="actions"><button type="button" class="btn primary" data-act="km-antw-save">Speichern</button></div></div>';
  h+='<div class="card"><h2>Vorlagen für E-Mails</h2><p class="hint" style="margin:0 0 8px">Platzhalter in geschweiften Klammern füllt die App aus: {anrede}, {kunde}, {auftrag}, {geraet}, {datum}, {zeit}, {wochentag}, {mitarbeiter}, {firma}, {telefon}. Die Signatur kommt automatisch dazu.</p>'+
    Object.keys(KM_TPL).filter(function(k){return k!=='frei'}).map(function(key){var V=st.mailVorlagen||{},eig=Object.keys(V).some(function(x){return x.split('@')[0]===key&&V[x]&&(V[x].s||V[x].b)});return '<div class="kmrow"><span><b>'+esc(KM_TPL[key].n)+'</b><small>'+esc(eig?'eigene Fassung':'Standard')+'</small></span><div class="actions"><button type="button" class="btn sm" data-act="km-tpl-edit" data-v="'+key+'">Bearbeiten</button></div></div>'}).join('')+'</div>';
  return h}
function kmTplEdit(key,lg){lg=lg||kmUiLg();var t=kmTplText(key,lg);
  openDialog('<h2>Vorlage: '+esc(KM_TPL[key].n)+'</h2><label class="fld"><span class="lab">Sprache des Kunden</span><select id="kmTeL" class="notr" data-v="'+key+'" data-lg="'+lg+'">'+APP_LANGS.filter(function(x){return KM_WT[x[0]]}).map(function(x){return '<option value="'+x[0]+'"'+(x[0]===lg?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')+'</select></label><label class="fld" style="margin-top:6px"><span class="lab">Betreff</span><input id="kmTeS" value="'+esc(t[0])+'"></label><label class="fld" style="margin-top:6px"><span class="lab">Text</span><textarea id="kmTeB" rows="12">'+esc(t[1])+'</textarea></label>'+
    '<p class="hint" style="margin:6px 0 0">Gilt für Kunden mit dieser Sprache.</p>'+
    '<div class="foot"><button class="btn" data-act="km-tpl-std" data-v="'+key+'">Standard zurückholen</button><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="km-tpl-save" data-v="'+key+'">Speichern</button></div>',{wide:true})}
function kmSetSave(f){var s=settings();f(s);saveSettings(s)}
if(typeof admTilesHTML==='function'){var admTilesHTMLKM=admTilesHTML;admTilesHTML=function(head,T){
  try{if(isAdmin()&&Array.isArray(T)&&!T.some(function(x){return x.id==='mailcfg'}))T=T.concat([{id:'mailcfg',dir:'fin',t:'E-Mail-Einstellungen',ic:'mail',s:'Konten, Signatur, Vorlagen',html:S.admSub==='mailcfg'?kmAdminHTML():''}])}catch(e){}
  return admTilesHTMLKM.call(this,head,T)}}
/* Admin › Benutzer: Funktion, Direktnummer, Webmail und Signatur */
if(typeof userDialog==='function'){var userDialogKM=userDialog;userDialog=function(u){var r=userDialogKM.apply(this,arguments);
  try{var err=document.getElementById('nuErr');if(err&&!document.getElementById('nuFunk')){var d=document.createElement('div');u=u||{};
      d.innerHTML='<div class="grid" style="margin:6px 0 0"><label class="fld"><span class="lab">Funktion (optional)</span><input id="nuFunk" value="'+esc(u.funktion||'')+'" placeholder="z. B. Büroleitung"></label>'+
        '<label class="fld"><span class="lab">Direktnummer (optional)</span><input id="nuTel" type="tel" inputmode="tel" value="'+esc(u.telDirekt||'')+'"></label>'+
        '<label class="fld wide"><span class="lab">Webmail-Adresse (optional)</span><input id="nuWeb" type="url" inputmode="url" autocapitalize="off" value="'+esc(u.web1||'')+'" placeholder="https://…"></label>'+
        '<label class="fld wide"><span class="lab">Eigene Signatur (optional)</span><textarea id="nuSig" rows="4" placeholder="Leer: Name, Funktion, Firma, Telefon und E-Mail">'+esc(u.signatur||'')+'</textarea></label></div>';
      err.parentNode.insertBefore(d,err)}}catch(e){}return r}}
if(typeof userSave==='function'){var userSaveKM=userSave;userSave=async function(id){var g=function(x){var el=document.getElementById(x);return el?String(el.value||'').trim():null};
  var ex={funktion:g('nuFunk'),telDirekt:g('nuTel'),web1:g('nuWeb'),signatur:g('nuSig')},nm=g('nuName');
  if(ex.web1&&!/^https:\/\//i.test(ex.web1)){var er=document.getElementById('nuErr');if(er)er.textContent='Die Webmail-Adresse muss mit https:// beginnen.';return}
  await userSaveKM.apply(this,arguments);
  if(document.getElementById('nuName'))return; /* Dialog noch offen: Eingabe war nicht gültig */
  try{var u=id?rec(id):benutzer().filter(function(x){return normLogin(x.name)===normLogin(nm||'')})[0];if(!u)return;var ch=false;
    Object.keys(ex).forEach(function(f){if(ex[f]==null)return;if(String(u[f]||'')!==ex[f]){u[f]=ex[f];ch=true}});if(ch)touch(u,{now:true})}catch(e){console.warn(e)}}}
/* Eigenes Profil: Funktion, Direktnummer, Signatur */
if(typeof profilHTML==='function'){var profilHTMLKM=profilHTML;profilHTML=function(adm){var h=profilHTMLKM.apply(this,arguments),r=meRec()||{};
  var x='<div class="grid" style="margin:8px 0 0">'+(adm?'<label class="fld"><span class="lab">Name in der Signatur</span><input data-kmprof="anzeige" value="'+esc(r.anzeige||'')+'" placeholder="'+esc(kmSt().unterzeichner||'')+'"></label>':'')+
    '<label class="fld"><span class="lab">Funktion</span><input data-kmprof="funktion" value="'+esc(r.funktion||'')+'" placeholder="z. B. Büroleitung"></label>'+
    '<label class="fld"><span class="lab">Direktnummer</span><input data-kmprof="telDirekt" type="tel" inputmode="tel" value="'+esc(r.telDirekt||'')+'"></label>'+
    '<label class="fld wide"><span class="lab">Eigene Signatur (optional)</span><textarea data-kmprof="signatur" rows="4" placeholder="Leer: Name, Funktion, Firma, Telefon und E-Mail">'+esc(r.signatur||'')+'</textarea></label></div>';
  var p=h.indexOf('<p class="hint">');return p>0?h.slice(0,p)+x+h.slice(p):h+x}}

/* ---------- Klicks und Eingaben ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled)return;var act=b.getAttribute('data-act');
  if(act==='mail-new'){if(!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();if(!pMail()){lehrlingStop('E-Mail schreiben');return}closeDialog();
    kmCompose({to:b.dataset.to,from:b.dataset.from,kundeId:b.dataset.k,ktId:b.dataset.kt,subject:b.dataset.subj});return}
  if(act.indexOf('km-')!==0)return;ev.preventDefault();ev.stopPropagation();var d=b.dataset;
  if(act==='km-neu'){closeDialog();kmCompose({kundeId:d.k,auftragId:d.a,einsatzId:d.e,tpl:d.tpl||''})}
  else if(act==='km-send')kmSend();else if(act==='km-share')kmShare();else if(act==='km-eml')kmEml();else if(act==='km-copy')kmCopy();
  else if(act==='km-datei'){var fi=document.getElementById('kmFile');if(fi)fi.click()}
  else if(act==='km-sms'){closeDialog();kmSmsDialog({kundeId:d.k||null,auftragId:d.a||null},d.tpl||'frei')}
  else if(act==='km-sms-from'){var c=KM.ctx||{},t=KM.tpl;closeDialog();kmSmsDialog(c,KM_SMS[t]?t:'frei')}
  else if(act==='km-sms-tpl'){var c2=KM.ctx||{},k2=c2.kundeId?rec(c2.kundeId):null,lg=kmLg(k2,c2.auftragId?rec(c2.auftragId):null),ta=document.getElementById('kmSms');KM.tpl=d.v;if(ta)ta.value=kmFuellen((KM_SMS[d.v]||KM_SMS.frei)[lg]||KM_SMS.frei.en,c2,lg);
    [].forEach.call(document.querySelectorAll('[data-act="km-sms-tpl"]'),function(x){x.classList.toggle('primary',x===b)});kmSmsZaehl()}
  else if(act==='km-sms-go')kmSmsGo();
  else if(act==='km-auf-mail'){closeDialog();var a=rec(d.a);kmCompose({auftragId:d.a,einsatzId:d.e,kundeId:a?a.kundeId:null,tpl:d.v,anh:/^(termin|erinnerung)$/.test(d.v)?['ics']:[]})}
  else if(act==='km-auf-sms'){var a2=rec(d.a);kmSmsDialog({auftragId:d.a,einsatzId:d.e,kundeId:a2?a2.kundeId:null},d.v==='verschiebung'?'frei':d.v)}
  else if(act==='km-auf-ok'){var e=rec(d.e);if(e){e.kom=Object.assign({},kmKom(e),{fuer:kmFuer(e)});e.kom.ok=Date.now();e.kom.by=userName();touch(e,{meta:true,now:true,keepStatus:true});stay();toast('Als erledigt vermerkt')}}
  else if(act==='km-meine'){KM_F.meine=!KM_F.meine;stay()}
  else if(act==='km-rs')kmRsDialog();
  else if(act==='km-rs-ziel'){KM_RS.ziel=d.v;[].forEach.call(document.querySelectorAll('[data-act="km-rs-ziel"]'),function(x){x.setAttribute('aria-pressed',String(x===b))});kmRsNeu()}
  else if(act==='km-rs-go')kmRsGo(+d.i);
  else if(act==='km-rs-copy'){var t2=kmRsListe().map(function(k){return String(k.email).trim()}).join(', ');try{navigator.clipboard.writeText(t2).then(function(){toast('Adressen kopiert')},function(){toast('Kopieren ging nicht')})}catch(x){toast('Kopieren ging nicht')}}
  else if(act==='km-rs-csv'){var rows=[['E-Mail','Name','Firma','PLZ','Ort'].map(function(x){return inS(x)})].concat(kmRsListe().map(function(k){return [k.email,[k.vorname,k.nachname].filter(Boolean).join(' '),k.firma||'',k.plz||'',k.ort||'']}));
    saveFile('Rundschreiben_Adressen_'+todayISO()+'.csv',new TextEncoder().encode(umCsv(rows,';',true)),'text/csv')}
  else if(act==='km-admin'){umAdminSeite('mailcfg','kun')}
  else if(act==='km-team-add'){var n=(document.getElementById('kmTN')||{}).value||'',ad=String((document.getElementById('kmTA')||{}).value||'').trim(),u=String((document.getElementById('kmTU')||{}).value||'').trim();
    if(!validEmail(ad)){toast('Bitte eine gültige E-Mail-Adresse eintragen.');return}if(u&&!/^https:\/\//i.test(u)){toast('Bitte mit https:// beginnen');return}
    kmSetSave(function(s){var L=Array.isArray(s.mailTeam)?s.mailTeam.slice():[];L.push({n:n.trim()||'Team',a:ad,url:u});s.mailTeam=L});audit('Team-Postfach hinzugefügt: '+ad);stay()}
  else if(act==='km-team-del'){kmSetSave(function(s){var L=Array.isArray(s.mailTeam)?s.mailTeam.slice():[];L.splice(+d.i,1);s.mailTeam=L});stay()}
  else if(act==='km-antw-save'){var ar=String((document.getElementById('kmAR')||{}).value||'').trim(),as=String((document.getElementById('kmAS')||{}).value||'').trim();
    if((ar&&!validEmail(ar))||(as&&!validEmail(as))){toast('Eine E-Mail-Adresse ist ungültig.');return}kmSetSave(function(s){s.mailRechnung=ar;s.mailService=as});toast('Gespeichert');stay()}
  else if(act==='km-tpl-edit')kmTplEdit(d.v);
  else if(act==='km-tpl-save'){var lgT=(document.getElementById('kmTeL')||{}).value||'de',s1=(document.getElementById('kmTeS')||{}).value||'',b1=(document.getElementById('kmTeB')||{}).value||'';kmSetSave(function(s){var V=Object.assign({},s.mailVorlagen||{});V[kmTplKey(d.v,lgT)]={s:s1,b:b1};s.mailVorlagen=V});closeDialog();stay();toast('Vorlage gespeichert')}
  else if(act==='km-tpl-std'){var lgS=(document.getElementById('kmTeL')||{}).value||'de';kmSetSave(function(s){var V=Object.assign({},s.mailVorlagen||{});delete V[kmTplKey(d.v,lgS)];s.mailVorlagen=V});closeDialog();stay();toast('Standard wiederhergestellt')}
  else if(act==='km-kmail'){var k3=rec(d.k),m3=String((document.getElementById('kmKMail')||{}).value||'').trim();if(!k3)return;if(!validEmail(m3)){toast('Die E-Mail-Adresse ist ungültig.');return}
    if(isAdmin()){k3.email=m3;touch(k3,{now:true});try{kSignSoon(k3)}catch(x){}}else kSet(k3,'email',m3);kmCompose({kundeId:k3.id,to:m3})}},true);
document.addEventListener('change',function(ev){var t=ev.target;if(!t)return;
  if(t.id==='kmTpl'&&t.value){kmTplWahl(t.value);t.value='';return}
  /* andere Sprache in der Vorlage: Geändertes nicht verlieren */
  if(t.id==='kmTeL'){var kt=kmTplText(t.dataset.v,t.dataset.lg),gs=document.getElementById('kmTeS'),gb=document.getElementById('kmTeB');if(gs&&gb&&(gs.value!==kt[0]||gb.value!==kt[1])){t.value=t.dataset.lg;toast('Bitte zuerst speichern.');return}kmTplEdit(t.dataset.v,t.value);return}
  if(t.getAttribute&&t.getAttribute('data-km-anh')!=null){kmSendRefresh();return}
  if(t.id==='kmFile'){var fs=[].slice.call(t.files||[]);t.value='';fs.forEach(function(f){if(f.size>25*1048576){toast('Datei zu gross (über 25 MB): '+f.name);return}KM.dateien.push(f)});
    var box=document.getElementById('kmAnh');if(box){var chips=[].slice.call(box.querySelectorAll('[data-km-anh]:checked')).map(function(x){return x.getAttribute('data-km-anh')});KM.ctx.anh=chips.concat(KM.dateien.map(function(f,i){return 'f:'+i}));
      var tmp=document.createElement('div');tmp.innerHTML=kmAnhHTML();var nb=tmp.querySelector('#kmAnh');if(nb)box.innerHTML=nb.innerHTML}kmSendRefresh();return}
  if(t.id==='kmRsOrt'){KM_RS.ort=t.value;kmRsNeu();return}});
document.addEventListener('input',function(ev){var t=ev.target;if(!t)return;
  if(t.id==='kmTo'){var q=String(t.value||'').split(/[,;]\s*/).pop(),box=document.getElementById('kmHits');if(!box)return;var H=kmTreffer(q);
    box.hidden=!H.length;box.innerHTML=H.map(function(x,i){return '<button type="button" data-km-hit="'+i+'"><b class="notr">'+esc(x.n||x.a)+'</b><small><span class="notr">'+esc(x.a)+'</span> · <span>'+esc(x.s)+'</span></small></button>'}).join('');box._hits=H;return}
  if(t.id==='kmSms'){kmSmsZaehl();return}
  if(t.id==='kmQ'){KM_F.q=t.value;var l=document.getElementById('kmAusL');if(l){var L=kmAusgang(),q2=KM_F.q.toLowerCase().trim(),me=userName();l.innerHTML=kmAusgangListe(L.filter(function(x){return (!KM_F.meine||x.by===me)&&(!q2||[x.s,x.to,x.by,x.anr,x.doc].join(' ').toLowerCase().indexOf(q2)>=0)}))}return}
  if(t.id==='kmRsOrt'){KM_RS.ort=t.value;kmRsNeu();return}
  if(t.getAttribute&&t.getAttribute('data-kmprof')){var r=meRec();if(!r)return;var f=t.getAttribute('data-kmprof');r[f]=String(t.value||'');clearTimeout(KM._pt);KM._pt=setTimeout(function(){touch(r,{now:true})},400)}});
/* E-Mail-Links beim Kunden und am Auftrag öffnen das Schreibfenster (mit Vorlage, Signatur und Vermerk) */
document.addEventListener('click',function(ev){var l=ev.target&&ev.target.closest&&ev.target.closest('a.tlink[href^="mailto:"]');if(!l||!Auth.unlocked||!pMail())return;
  ev.preventDefault();ev.stopPropagation();var ad=String(l.getAttribute('href')).slice(7).split('?')[0],k=null,aid=null;try{ad=decodeURIComponent(ad)}catch(e){}ad=ad.trim();
  if(S.view==='auftrag'&&S.id){var a=rec(S.id);if(a){aid=a.id;k=kundeOf(a)}}if(!k||String(k.email||'').toLowerCase()!==ad.toLowerCase())k=recs('kunde').filter(function(x){return String(x.email||'').toLowerCase()===ad.toLowerCase()})[0]||null;
  kmCompose({to:ad,kundeId:k?k.id:null,auftragId:aid})},true);
document.addEventListener('click',function(ev){var h=ev.target&&ev.target.closest&&ev.target.closest('[data-km-hit]');if(!h)return;ev.preventDefault();var box=document.getElementById('kmHits'),x=box&&box._hits&&box._hits[+h.getAttribute('data-km-hit')];if(!x)return;
  var inp=document.getElementById('kmTo'),parts=String(inp.value||'').split(/[,;]\s*/);parts.pop();parts.push(x.a);inp.value=parts.filter(Boolean).join(', ');box.hidden=true;
  if(x.kid&&KM.ctx&&!KM.ctx.kundeId){KM.ctx.kundeId=x.kid;var k=rec(x.kid),b=document.getElementById('kmBody');if(k&&b)kmAnredeTausch(b,k)}
  if(x.ktid&&KM.ctx)KM.ctx.ktId=x.ktid;inp.focus()},true);

