/* ⟪Baustein einst243⟫ */
/* ===== 2.43: Jede Einstellung an genau einer Stelle =====
   Einstellungen = du und dieses Gerät. Admin = die ganze Firma. Vorher standen «Werkstatt», «Verkauf im Laden» oder «Spesen» doppelt («Das braucht die
   Firma» und «Ansicht»), die Branche dreifach, und Sachen für den Admin lagen in den Einstellungen aller Mitarbeitenden. */

/* ---------- Zeile zum Antippen: links Zeichen und Wort, rechts der Wert ---------- */
function zlz(o){if(typeof o==='string')return o;var tag=o.act?'button':'div';
  return '<'+tag+(o.act?' type="button" data-act="'+o.act+'"':'')+' class="zlz'+(o.act?'':' fest')+(o.cls?' '+o.cls:'')+'"'+(o.d?Object.keys(o.d).map(function(k){return ' data-'+k+'="'+esc(String(o.d[k]))+'"'}).join(''):'')+(o.dis?' disabled':'')+'>'+
    (o.ic?'<span class="zl-i" aria-hidden="true">'+o.ic+'</span>':'')+'<span class="zl-t"><span'+(o.troh?' class="notr"':'')+'>'+o.t+'</span>'+(o.s?'<small>'+o.s+'</small>':'')+'</span>'+(o.w!=null&&o.w!==''?'<span class="zl-w'+(o.roh?' notr':'')+'">'+o.w+'</span>':'')+(o.act?I.chevR:'')+'</'+tag+'>'}
function zl(L,cls){return '<div class="zl'+(cls?' '+cls:'')+'">'+L.filter(Boolean).map(zlz).join('')+'</div>'}

/* fehlende Zeichen: «Umzug» hatte keines, «Kundenliste importieren» schrieb «undefined» */
I.map='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 5.5h11v11h-11z"/><path d="M13.5 9.5h4l4 3.6v3.4h-8z"/><circle cx="7" cy="17.8" r="2.2" fill="var(--surface,#fff)"/><circle cx="17" cy="17.8" r="2.2" fill="var(--surface,#fff)"/></svg>';
if(!I.dl)I.dl=I.download;
I.firmen='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V7l7-4v18M10 9h11v12M2 21h20M6 9h1M6 13h1M6 17h1M14 13h3M14 17h3"/></svg>';
I.nummer='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 7 20M17 4l-2 16M4 9h16.5M3.5 15H20"/></svg>';
I.haken='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5l1.8 1.8L9 5M4 13l1.8 1.8L9 11.500M4 19.500l1.8 1.8L9 18M13 7h8M13 13.500h8M13 20h8"/></svg>';

/* ---------- Das braucht die Firma ---------- */
BEDARF.unshift(['service','Service beim Kunden','Reparieren, prüfen und warten vor Ort.'],['montage','Montage und Installation','Liefern, aufbauen und einrichten.']);
BEDARF.push(['docs','Dokumente','Alle PDFs, E-Mails und Unterlagen an einem Ort.'],['mail','E-Mail','Postfächer lesen und schreiben.'],['belege','Belege','Kassenzettel und Rechnungen fotografieren.']);
var BEDARF_GR=[['Arbeit',['service','montage','werkstatt','wartung','laden','bestell']],['Büro',['eu','pend','katalog','docs','mail','news','msg']],['Zeit und Geld',['zeit','spesen','belege','bil']]];
BD_TAB.docs='docs';BD_TAB.mail='mail';BD_TAB.belege='belege';BD_KACHEL.mailcfg='mail';
var FA_ARB={service:'service',werkstatt:'werkstatt',montage:'montage',laden:'laden',bestellung:'bestell'};
function firmaAllein(){var b=settings().bedarf;return !!(b&&b.team===false)}
function firmaArbeit(){return ANS_ARBEIT.map(function(o){return o[0]}).filter(function(k){return braucht(FA_ARB[k])})}
/* Der Admin sieht, was die Firma braucht. Mitarbeitende können davon für sich noch mehr ausblenden. */
var ansichtV243=ansicht;
ansicht=function(){var F=firmaArbeit(),alle=F.length===ANS_ARBEIT.length;if(isAdmin())return {gesetzt:!!settings().bedarf,allein:firmaAllein(),arbeit:alle?[]:F,aus:[],firma:true};
  var A=ansichtV243(),E=A.arbeit.filter(function(k){return F.indexOf(k)>=0});A.arbeit=E.length?E:alle?[]:F;if(A.arbeit.length)A.gesetzt=true;if(firmaAllein())A.allein=true;return A};
var bedarfVorschlagV243=bedarfVorschlag;
bedarfVorschlag=function(br,arbeit,allein){var o=bedarfVorschlagV243.apply(this,arguments),A=arbeit||[];o.service=!A.length||A.indexOf('service')>=0;o.montage=!A.length||A.indexOf('montage')>=0;o.docs=o.mail=o.belege=true;o.team=allein!==true;return o};
function bedarfVoll(){var b=Object.assign({},settings().bedarf||{});BEDARF.forEach(function(x){if(b[x[0]]==null&&!srvFehltFuer(x[0]))b[x[0]]=braucht(x[0])});if(b.team==null)b.team=true;return b}
function bedarfSetzen(f){var s=settings(),b=bedarfVoll();f(b);s.bedarf=b;saveSettings(s)}
/* Was der Admin früher nur für sich ausgeblendet hatte: Arbeitet er allein, gilt es jetzt für die Firma */
function ansUebernehmen(){if(!Auth.unlocked||!isAdmin()||geraetWartetAufAbgleich())return;var k='davidsapp.ansicht.'+ansUid(),A=ansichtV243();if(!A.gesetzt)return;
  if(benutzer().filter(function(u){return !u.disabled}).length<2)bedarfSetzen(function(b){if(A.arbeit.length)ANS_ARBEIT.forEach(function(o){if(A.arbeit.indexOf(o[0])<0)b[FA_ARB[o[0]]]=false});A.aus.forEach(function(t){if(BEDARF.some(function(x){return x[0]===t}))b[t]=false});if(A.allein===true)b.team=false});
  try{localStorage.removeItem(k)}catch(e){}}
var openSessionV243a=openSession;openSession=async function(){var r=await openSessionV243a.apply(this,arguments);try{ansUebernehmen()}catch(e){console.warn(e)}return r};
function bedarfZeile(k){var x=BEDARF.filter(function(y){return y[0]===k})[0],an=braucht(k),n=an?0:bedarfDaten(k);
  return '<label class="zlz schz"><span class="zl-t"><span>'+x[1]+'</span><small>'+x[2]+'</small>'+(n?'<small class="bdn"><span>Ausgeblendet, bleibt gespeichert:</span> <span class="notr">'+n+'</span></small>':'')+'</span><input type="checkbox" class="sw" data-bedarf="'+k+'"'+(an?' checked':'')+'></label>'}
bedarfKarteHTML=function(){return '<div class="card bedarf" id="bedarfKarte"><h2>Das braucht die Firma</h2><div class="grp"><span class="lab">Arbeitest du allein?</span><div class="seg">'+[['ja','Ja, allein'],['nein','Mit Mitarbeitenden']].map(function(o){return '<button type="button" data-act="bd-team" data-v="'+o[0]+'" aria-pressed="'+(firmaAllein()===(o[0]==='ja'))+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
    BEDARF_GR.map(function(g){return '<h3 class="sub3">'+g[0]+'</h3>'+zl(g[1].map(bedarfZeile))}).join('')+'<p class="hint" data-kurz="0" style="margin:0">Gilt für alle Geräte. Ausschalten blendet nur aus, gelöscht wird nichts.</p></div>'};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="bd-team"]');if(!b||!Auth.unlocked||!isAdmin())return;ev.preventDefault();ev.stopPropagation();var allein=b.dataset.v==='ja';if(allein===firmaAllein())return;
  bedarfSetzen(function(x){x.team=!allein;x.zeit=!allein;x.spesen=!allein});stay()},true);
/* Kleine Reste ausgeschalteter Bereiche (ein Knopf beim Kunden, ein Filter …) blendet das Stylesheet aus */
function bedarfKlassen(){try{bedarfNamen()}catch(e){console.warn(e)}try{document.body.classList.toggle('aus-sg',!!(Auth.unlocked&&!hatSg()));BEDARF.forEach(function(x){document.body.classList.toggle('aus-'+x[0],!!(Auth.unlocked&&!braucht(x[0])))})}catch(e){}}
var renderV243e=render;render=function(){bedarfKlassen();try{if(yxDrOffen()&&!(S.view==='home'&&S.tab==='mail'))yxDrZu()}catch(e){}return renderV243e.apply(this,arguments)};
var saveSettingsV243e=saveSettings;saveSettings=function(){var r=saveSettingsV243e.apply(this,arguments);bedarfKlassen();return r};
var anlMsgHTMLV243=anlMsgHTML;anlMsgHTML=function(){return braucht('msg')?anlMsgHTMLV243.apply(this,arguments):''};
var vkSetCardHTMLV243=vkSetCardHTML;vkSetCardHTML=function(){return braucht('laden')?vkSetCardHTMLV243.apply(this,arguments):''};
/* Meldungen zu ausgeschalteten Bereichen kommen nicht mehr */
var admNotifsV243=admNotifs;admNotifs=function(){return admNotifsV243.apply(this,arguments).filter(function(n){var t=n&&n.act==='adm-tile'&&n.d&&n.d.t;return !t||!BD_KACHEL[t]||braucht(BD_KACHEL[t])})};
/* «Mehr»: Was die Firma ausgeschaltet hat, findet der Admin dort wieder */
var mehrHTMLV243=mehrHTML;mehrHTML=function(){var h=mehrHTMLV243.apply(this,arguments);if(!isAdmin())return h;var L=BEDARF.filter(function(x){return BD_TAB[x[0]]&&!braucht(x[0])&&!srvFehltFuer(x[0])}).map(function(x){return '<span>'+x[1]+'</span>'});if(!L.length)return h;
  var i=h.lastIndexOf('<p class="ver"'),z='<h3 class="mgrp">Ausgeblendet</h3>'+zl([{act:'adm-tile',d:{t:'bedarf'},t:L.join(', '),s:'Wieder einschalten: Das braucht die Firma'}],'mehraus');return i>=0?h.slice(0,i)+z+h.slice(i):h+z};

/* Willkommen: schreibt gleich, was die Firma braucht */
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ans-ok"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin()||!ANS_W)return;var W=ANS_W,br=(W.branchen||[]).slice();ev.preventDefault();ev.stopImmediatePropagation();
  if(W.allein==null&&!(W.arbeit||[]).length&&!br.length){toast('Bitte zuerst etwas auswählen.');return}
  var s=settings();if(br.length)s.branchen=br;s.bedarf=bedarfVorschlag(br,W.arbeit||[],W.allein);saveSettings(s);ANS_W=null;render();toast('Gespeichert. Ändern: Admin › Firma › Das braucht die Firma.')},true);

/* Mitarbeitende: «Ansicht» ohne die Frage nach der Firma und nur mit dem, was die Firma eingeschaltet hat */
var ansFragenHTMLV243=ansFragenHTML;
ansFragenHTML=function(W,pfx){var h=ansFragenHTMLV243.apply(this,arguments);if(pfx!=='e')return h;var d=document.createElement('div'),F=firmaArbeit();d.innerHTML=h;var a=d.querySelector('[data-act="ans-allein"]');if(a)a.closest('.grp').remove();
  [].forEach.call(d.querySelectorAll('[data-act="ans-arbeit"]'),function(b){if(F.indexOf(b.dataset.v)<0)b.remove()});var g=d.querySelector('.grp');if(g&&g.querySelectorAll('[data-act="ans-arbeit"]').length<2)g.remove();return d.innerHTML};
var ansKarteHTMLV243=ansKarteHTML;ansKarteHTML=function(){return isAdmin()?'':ansKarteHTMLV243.apply(this,arguments)};

/* Neue Branche speichern; angefangene Servicegänge ohne Branche bekommen sie gleich */
function brUebernehmen(neu){arbSpeichern(neu);if(!neu.length)return;recs('einsatz').forEach(function(e){if(e.pf&&e.pf.nl&&e.status!=='erledigt'){delete e.pf;sgPf(e,neu[0]);touch(e,{meta:true})}})}

/* ---------- Preise und Fristen (standen in den Einstellungen, gelten aber für die Firma) ---------- */
function einstTeil(was){var s=settings(),adm=isAdmin(),fahrt=braucht('service')||braucht('montage');
  function inp(k,l,type,step,hint){return '<label class="fld"><span class="lab">'+l+'</span><input data-set="'+k+'" type="'+(type||'text')+'" value="'+esc(s[k])+'"'+(adm?'':' disabled')+(step?' step="'+step+'" inputmode="decimal"':'')+'>'+(hint?'<span class="fhint">'+hint+'</span>':'')+'</label>'}
  function seg(k,l,opts){return '<div class="grp"><span class="lab">'+l+'</span><div class="seg">'+opts.map(function(o){return '<button type="button" data-act="set-seg2" data-k="'+k+'" data-v="'+o[0]+'" aria-pressed="'+(String(s[k])===String(o[0]))+'"'+(adm?'':' disabled')+'>'+o[1]+'</button>'}).join('')+'</div></div>'}
  if(was==='preise')return '<div class="card" id="kPreise"><h2>'+(!adm?'Preise':fahrt?'Arbeitszeit und Anfahrt':'Arbeitszeit')+'</h2>'+(adm?'':'<p class="hint" style="margin:0 0 10px">Vom Admin festgelegt.</p><div class="fld" style="margin:0 0 12px"><span class="lab">Stundenansätze (CHF pro Stunde)</span><span class="fhint">A '+s.ansaetze[0]+' · B '+s.ansaetze[1]+'</span></div>')+
    '<div class="grid">'+(fahrt?inp('anfahrtProH','Anfahrt pro Stunde (CHF)','number','1'):'')+inp('kleinmaterial','Kleinmaterial pauschal (CHF)','number','0.05','Leer: Preis jedes Mal von Hand.')+'</div>'+
    seg('rundungArbeit','Arbeitszeit verrechnen je angebrochene',[[15,'15 Min.'],[30,'30 Min.'],[60,'Stunde']])+(fahrt?seg('rundungAnfahrt','Anfahrt verrechnen je angebrochene',[[5,'5 Min.'],[15,'15 Min.'],[30,'30 Min.'],[60,'Stunde']]):'')+
    '<p class="hint" style="margin:10px 0 0">'+(fahrt?'Stundenansätze und Anfahrt sind Endpreise inkl. MWST.':'Stundenansätze sind Endpreise inkl. MWST.')+' '+esc(MWST_ERKL)+' MWST-Satz: '+rateTxt(s.mwst)+' % (legt der Admin fest).</p></div>';
  return '<div class="card" id="kFristen"><h2>'+(adm?'Fristen und Gebühren':'Rechnung und Mahnung')+'</h2><div class="grid">'+inp('zahlungsfrist','Zahlungsfrist Rechnung (Tage)','number','1')+inp('mahnFrist','Zahlungsfrist Mahnung (Tage)','number','1')+inp('mahnGebuehr','Mahngebühr ab 2. Mahnung (CHF)','number','1')+
    inp('tageBisRechnung','Rechnung verschicken spätestens nach (Tagen)','number','1')+inp('versandKosten','Versandkosten pauschal (CHF, inkl. MWST)','number','0.05')+'</div>'+seg('reTeilen','Arbeit und Material getrennt verrechnen',[[false,'Nein, eine Rechnung'],[true,'Ja, zwei Rechnungen']])+'<p class="hint" style="margin:8px 0 0">Bei «Ja» gibt es je eine Rechnung mit eigenem Zahlteil für Arbeit und für Material.</p><p class="hint" style="margin:4px 0 0">Für eine einzelne Rechnung lässt sich das in der Rechnung unter «Weitere Angaben» umstellen.</p>'+
    (adm?'<div style="margin:14px 0 0">'+zl([{act:'vt-auf',ic:I.box,t:'Versand nach Gewicht',s:'Stufen für kleine und mittlere Pakete',w:esc(versandTiers().map(function(t){return t.kg+' kg'}).join(' · ')),roh:1}])+'</div>':'')+'</div>'}
/* Versandkosten nach Gewicht: Die Stufen liessen sich zuletzt nirgends mehr ändern */
function versandStufenDialog(){var L=versandTiers().slice();while(L.length<5)L.push({kg:'',chf:''});openDialog('<h2>Versand nach Gewicht</h2><p>Der Versandrechner nimmt die passende Stufe. Leere Zeilen fallen weg.</p>'+L.map(function(t,i){return '<div class="grid vtz"><label class="fld"><span class="lab">bis (kg)</span><input data-vt="kg" inputmode="decimal" autocomplete="off" value="'+esc(String(t.kg))+'"></label><label class="fld"><span class="lab">CHF</span><input data-vt="chf" inputmode="decimal" autocomplete="off" value="'+esc(t.chf===''?'':geldFeld(t.chf))+'"></label></div>'}).join('')+
  '<p class="err" id="vtErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="vt-ok">Speichern</button></div>',{center:true})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="vt-auf"],[data-act="vt-ok"]');if(!b||!Auth.unlocked||!isAdmin())return;ev.preventDefault();ev.stopPropagation();if(b.dataset.act==='vt-auf'){versandStufenDialog();return}
  var L=[],halb=false;[].forEach.call(document.querySelectorAll('#scrim .vtz'),function(z){var k=z.querySelector('[data-vt="kg"]').value.trim(),c=z.querySelector('[data-vt="chf"]').value.trim();if(!k&&!c)return;var x={kg:num(k),chf:num(c)};if(!(x.kg>0)||!(x.chf>=0)||!c)halb=true;else L.push(x)});
  if(halb||!L.length){$('#vtErr').textContent='Bitte in jeder Zeile Gewicht und Betrag eintragen.';return}var s=settings();s.versandTiers=L.sort(function(a,b){return a.kg-b.kg});saveSettings(s);closeDialog();stay();toast('Gespeichert')},true);

/* Admin › Firma › Firmenangaben, gleich beim Feld IBAN */
function ibanFeld(){admSeite('fa','firma');setTimeout(function(){var i=document.querySelector('.main [data-set="iban"]');if(!i)return;var d=i.closest('details');if(d)d.open=true;i.scrollIntoView({block:'center'});i.focus({preventScroll:true})},120)}
/* Textmaske: alle Sätze eines Kunden-PDFs vorher ansehen und ändern. Der Schalter stand in einem Fenster, das nirgends mehr aufging */
function maskeKarteHTML(){return pSend()?'<div class="card" id="maskeKarte"><h2>Dokumente</h2><div class="zl"><label class="zlz schz"><span class="zl-t"><span>Texte vor jedem PDF prüfen</span><small>Vor dem Erstellen eines Kunden-PDFs erscheinen alle Sätze zum Bearbeiten.</small></span><input type="checkbox" class="sw" id="maskeAn"'+(txmAn()?' checked':'')+'></label></div></div>':''}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||t.id!=='maskeAn')return;lsSet('servicemappe.textmaske',t.checked?'1':'0');toast(t.checked?'Textmaske eingeschaltet':'Textmaske ausgeschaltet')});

/* ---------- Mein Konto: eine Liste statt sechs verschieden grosser Knöpfe ---------- */
profilHTML=function(adm){var r=meRec()||{},n=adm?userAnzeige(adminRec()):'';
  return zl([{ic:I.users,t:'Anmeldename',w:esc(userName()),roh:1,s:adm?'':'Den Namen ändert der Admin.'},adm&&{act:'adm-name',ic:I.pen,t:'Name',w:n?esc(n):'<span class="awz-leer">noch nicht erfasst</span>',roh:!!n},
      {act:'kt-mail',ic:I.mail,t:'Absender-E-Mail',w:r.sendMail?esc(r.sendMail):'<span class="awz-leer">eintragen</span>',roh:!!r.sendMail}])+
    zl([{act:'pw-change',ic:I.lock,t:'Passwort',w:'ändern'},!isLehrling()&&{act:'upin-set',ic:I.upload,t:'Update-PIN',w:upinHas()?'ändern':'festlegen'},{act:'rc-new',ic:I.shield,t:'Wiederherstellungscode',w:'erneuern'},
      adm&&{act:'gh-open',ic:I.key,t:'Generalschlüssel',w:typeof gHat==='function'&&gHat()?'neu hinterlegen':'hinterlegen'}])+
    '<div class="actions"><button type="button" class="btn" data-act="lock">'+I.lock+'Abmelden</button></div>'};
function kontoMail(){var r=meRec()||{},adm=isAdmin();
  openDialog('<h2>Absender-E-Mail</h2><div class="fld"><label class="lab" for="ktM1">Geschäfts-E-Mail dieser Person</label><input id="ktM1" type="email" inputmode="email" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(r.sendMail||'')+'"><span class="fhint">Als Absender für E-Mails an Kunden.</span></div>'+
    (adm?'':'<div class="fld" style="margin-top:12px"><label class="lab" for="ktM2">Zweites Postfach (optional)</label><input id="ktM2" type="email" inputmode="email" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(r.mail2||'')+'" placeholder="z. B. info@…"><span class="fhint">Erscheint unter Mail als eigenes Postfach.</span></div>')+
    '<p class="err" id="ktErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="kt-mail-ok">Speichern</button></div>',{center:true});setTimeout(function(){var i=$('#ktM1');if(i)i.focus()},50)}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="kt-mail"],[data-act="kt-mail-ok"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();if(b.dataset.act==='kt-mail'){kontoMail();return}
  var L=[['sendMail',$('#ktM1')],['mail2',$('#ktM2')]].filter(function(x){return x[1]});if(L.some(function(x){var v=x[1].value.trim();return v&&!validEmail(v)})){$('#ktErr').textContent='Die E-Mail-Adresse sieht nicht gültig aus.';return}
  L.forEach(function(x){profSet(x[0],x[1].value)});closeDialog();stay();toast('Gespeichert')},true);
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target&&/^ktM[12]$/.test(e.target.id)){e.preventDefault();var b=document.querySelector('[data-act="kt-mail-ok"]');if(b)b.click()}});

/* ---------- Version ---------- */
function versionKarteHTML(){return '<div class="card" id="verKarte"><h2>'+(isAdmin()?'Version':'App-Version')+'</h2>'+zl([{ic:I.check,t:'Installiert',s:'Stand '+esc(APP_STAND),w:esc(APP_VERSION),roh:1},{act:'app-upd',ic:I.upload,t:'Neue Version installieren'},{act:'gw-open',ic:I.phone,t:'App für andere Geräte',s:'Android, Windows und Mac, gratis'}])+
    '<p class="hint" data-kurz="0" style="margin:0">Neue Versionen immer hier installieren, nicht als neue Datei öffnen.</p>'+bootCardHTML()+'</div>'}

/* ---------- Abgleich & Geräte ---------- */
function geraeteKarteHTML(){var prim=primaryId(),istP=isPrimary(),p2=primaryId2(),ist2=p2===Dev.id(),zwei=maxAdminDevices()>=2,s=settings();
  return '<div class="card agcard" id="gerKarte"><h2>Geräte</h2>'+zl([{act:'dev-rename',ic:I.phone,t:esc(Dev.label()),troh:1,s:'Dieses Gerät · '+esc(browserName()),w:'Name / Nr. ändern'},
      istP?{ic:I.key,t:'Hauptgerät (Gerät 1)',w:'Dieses Gerät'}:{act:'primary-set',ic:I.key,t:'Hauptgerät (Gerät 1)',s:prim?'Wechseln, nur wenn es ersetzt wird':'Noch nicht festgelegt',w:prim?esc(primaryName()):'dieses festlegen',roh:!!prim},
      zwei&&!istP&&(ist2?{ic:I.key,t:'Gerät 2',w:'Dieses Gerät'}:{act:'primary-set-2',ic:I.key,t:'Gerät 2',s:p2?'Wechseln, nur wenn es ersetzt wird':'Noch nicht festgelegt',w:p2?esc(s.primaryDeviceName2||''):'dieses festlegen',roh:!!p2}),
      {act:'invite',ic:I.camera,t:'Weiteres Gerät verbinden',w:'QR-Code zeigen'}])+'<p class="hint" data-kurz="0" style="margin:0">Vom Hauptgerät kommt das wöchentliche Backup.</p></div>'}
var admGerHTMLV243=admGerHTML;
admGerHTML=function(){var h=admGerHTMLV243.apply(this,arguments);try{var d=document.createElement('div');d.innerHTML=h;var K=d.querySelectorAll('.agcard'),k=K[0];if(K[1])K[1].outerHTML=geraeteKarteHTML();
    if(k){[].forEach.call(k.querySelectorAll('.ablnote,[data-act="backup-now"]'),function(x){x.remove()});var ex=k.querySelector('[data-act="exb-now"]');ex=ex&&ex.closest('.note');if(ex)ex.remove();var ic=k.querySelector('h2 .agic');if(ic)ic.remove()}return d.innerHTML}catch(e){console.warn(e);return h}};
/* Reihenfolge: zuerst was man täglich braucht, dann das Einrichten */
function admGerOrdnen(h){try{var d=document.createElement('div');d.innerHTML=h;var s=d.querySelector('#srvCard'),g=d.querySelector('#gerKarte'),a=d.querySelector('.agcard');if(a&&a.parentNode)a.parentNode.insertBefore(a,a.parentNode.firstChild);if(a&&g)a.insertAdjacentElement('afterend',g);if(s&&g){[].forEach.call(s.querySelectorAll('[data-act="srv-jetzt"],[data-act="abg-protokoll"]'),function(b){var c=b.closest('.actions');b.remove();if(c&&!c.children.length)c.remove()});g.insertAdjacentElement('afterend',s)}return d.innerHTML}catch(e){console.warn(e);return h}}
/* Neue Person: ihr Gerät einrichten (Admin › Mitarbeiter › Mitarbeiter anlegen) */
aufnKarteHTML=function(){var r=aufnRec();return '<div class="card" id="aufnKarte"><h2>Gerät der Person einrichten</h2>'+zl([{act:'an-frei',ic:I.key,t:'Aufnahme mit Generalschlüssel',s:r?'freigeschaltet am '+esc(fmtDate(isoOf(+r.at||Date.now()))):'Einmal freischalten, danach genügt der Generalschlüssel.',w:r?'':'freischalten'},{act:'invite',ic:I.camera,t:'QR-Code zeigen',s:'Auf dem neuen Gerät fotografieren'}])+
    '<p class="hint" data-kurz="0" style="margin:0">Auf dem Gerät der Person: zuerst das Team holen (QR-Code oder Backup), dann bei der Anmeldung «Mehr» › «Neuer Mitarbeiter» und den Generalschlüssel. Das Passwort wählt die Person selbst.'+qh('Mit dem Generalschlüssel bekommt die neue Person ein Konto als Mitarbeiter oder Lehrling, keine Admin-Rechte. Beim nächsten Admin-Login bestätigt die App das Konto von selbst. Wer gehen muss: Admin › Mitarbeiter › Benutzer › Konto sperren.')+'</p></div>'};
var teamSeiteHTMLV243=teamSeiteHTML;teamSeiteHTML=function(){return teamSeiteHTMLV243.apply(this,arguments)+aufnKarteHTML()};

/* ---------- Firmen auf diesem Gerät: anlegen und entfernen nur im Admin, öffnen nur auf der Anmeldeseite ---------- */
fiKarteHTML=function(){if(FIRMA.fehler)return '<div class="card" id="fiKarte"><h2>Firmen auf diesem Gerät</h2><p class="hint" style="margin:0">Dieses Gerät kann Firmen nicht getrennt speichern.</p></div>';var L=fiListe(),da=L.length?L:[{i:1,n:fiEigen()}];
  return '<div class="card" id="fiKarte"><h2>Firmen auf diesem Gerät</h2>'+zl(da.map(function(x){var auf=x.i===FIRMA.n,n=esc(auf?(fiEigen()||fiName(x)):fiName(x));return auf?{ic:I.home,t:n,troh:1,w:'offen'}:{act:'fi-wahl',d:{v:x.i},ic:I.home,t:n,troh:1}}).concat(da.length<FIRMA.max?[{act:'fi-neu',ic:I.plus,t:'Weitere Firma'}]:[]))+
    (da.length>1?'<p class="hint" data-kurz="0" style="margin:0 0 6px">Wechseln: abmelden und auf der Anmeldeseite die Firma wählen.</p>':'')+'<p class="hint" data-kurz="0" style="margin:0">Jede Firma hat hier ihren eigenen, getrennten Speicher mit eigenen Benutzern. Offen ist immer eine. Abgleich, Backup und Erinnerungen laufen nur für die offene Firma. Höchstens 5.</p></div>'};

/* ---------- Beispieldaten und Inhaberprotokoll: eigene Kacheln unter Daten & Archiv ---------- */
function probeKarteHTML(){var an=probeAktiv();return '<div class="card" id="probeKarte"><h2>Beispieldaten</h2>'+zl([an?{act:'probe-weg',ic:I.trash,t:'Beispieldaten löschen',s:'Deine eigenen Daten bleiben.'}:{act:'probe-laden',ic:I.plus,t:'Beispieldaten laden',s:'Kunden, Aufträge und Rechnungen zum Ausprobieren'}])+'<p class="hint" data-kurz="0" style="margin:0">'+(an?'Geladen. Mit einem Klick wieder weg.':'Mit einem Klick wieder weg.')+'</p></div>'}
function inhKarteHTML(){var an=inhAn(),r=an?(inhKeyRec()||Store.cases.get('inhlogan')):null;
  return '<div class="card" id="inhKarte"><h2>Inhaberprotokoll</h2>'+zl([{act:'inh-open',ic:an?I.dl:I.shield,t:an?'Herunterladen':'Einschalten',s:an?'Läuft seit '+esc(fmtDate(isoOf(r.at||r.createdAt))):'Noch nicht eingerichtet'}])+
    '<p class="hint" data-kurz="0" style="margin:0">Anmeldungen, Fehlversuche und Änderungen im Admin-Konto, als Datei für Excel. Lesbar nur mit dem Admin-Passwort.</p></div>'}

/* ---------- Admin: Ordnung der Kacheln ---------- */
ADM_DIRS.fa={t:'Firma',ic:'home'};
var ADM_OBEN=ADM_TOP=['kontrolle','umstieg','fa','ma','kun','auf','rw','fin','produkte','schnitt','geraete','dat','codes','update'];
var admDirBtnV243=admDirBtn;admDirBtn=function(id,L){var h=admDirBtnV243.apply(this,arguments);return L.length>5?h.replace(/(<span class="ats">)[\s\S]*?(<\/span>)/,function(m,a,z){return a+esc(L.slice(0,4).map(function(x){return x.t}).join(' · '))+' …'+z}):h};
var ADM_ORT={bedarf:'fa',branche:'fa',firma:'fa',sprache:'fa',nummern:'fa',grafik:'fa',mailcfg:'fa',umzug:'fa',firmen:'fa',benutzer:'ma',teamanlegen:'ma',mitarbeiter:'ma',personen:'ma',schulung:'ma',rechnungswesen:'rw',ausgaben:'rw',preise:'rw',fristen:'rw',bilanz:'fin',finanzen:'fin',auswertung:'fin',daten:'dat',umstieg:'dat',loeschen:'dat',protokoll:'dat',inhaber:'dat',ablage:'dat',beispiel:'dat'},
  ADM_FOLGE=Object.keys(ADM_ORT);
function admOrdnen(T){if(!Array.isArray(T)||!isAdmin())return T;T=T.slice();function da(id){return T.some(function(x){return x.id===id})}function dazu(o){if(!da(o.id))T.push(o)}
  try{var B=brFirma();dazu({id:'bedarf',t:'Das braucht die Firma',ic:'haken',s:'Welche Bereiche die App zeigt',html:bedarfKarteHTML()});dazu({id:'branche',t:'Branche und Texte',ic:'wrench',s:B.length?B.map(brName).join(', '):'Noch keine Branche gewählt',html:arbKarteHTML()});
    dazu({id:'fristen',t:'Fristen und Gebühren',ic:'clock',s:'Zahlungsfrist, Mahnung, Versand',html:einstTeil('fristen')});dazu({id:'update',t:'Update',ic:'upload',s:'Version '+APP_VERSION,html:versionKarteHTML()});
    if(!FIRMA.fehler)dazu({id:'firmen',t:'Firmen auf diesem Gerät',ic:'firmen',s:fiMehrere()?fiListe().length+' Firmen':'Weitere Firma anlegen',html:fiKarteHTML()});
    dazu({id:'inhaber',t:'Inhaberprotokoll',ic:'shield',s:inhAn()?'Läuft, als Datei herunterladen':'Noch nicht eingerichtet',html:inhKarteHTML()});dazu({id:'beispiel',t:'Beispieldaten',ic:'box',s:probeAktiv()?'Geladen':'Zum Ausprobieren',html:probeKarteHTML()});
    dazu({id:'schnitt',t:shName(),ic:'cart',s:shUnter(),html:schnittHTML(),n:egNeuZahl()});
    if(typeof nummernHTML==='function')dazu({id:'nummern',t:'Nummern',ic:'nummer',s:'Auftrag, Rechnung, Kunde und alle anderen',html:nummernHTML()})}catch(e){console.warn('Admin',e)}
  var neu=false;try{neu=neueFirma()}catch(e){}ADM_TOP=ADM_OBEN.filter(function(id){return id!=='umstieg'||neu});
  T=T.map(function(x){var o=x;if(ADM_ORT[x.id]&&!(x.id==='umstieg'&&neu))o=Object.assign({},o,{dir:ADM_ORT[x.id]});
    if(x.id==='firma')o=Object.assign({},o,{t:'Firmenangaben',s:'Name, Adresse, MWST, IBAN'});else if(x.id==='preise')o=Object.assign({},o,{s:'Stundenansätze, Gebühren und Rabatt',html:einstTeil('preise')+(x.html||'')});
    else if(x.id==='geraete')o=Object.assign({},o,{s:'Abgleich, Hauptgerät, Server',html:admGerOrdnen(x.html||'')});else if(x.id==='daten')o=Object.assign({},o,{html:(x.html||'')+ablageKarteHTML()});else if(x.id==='sgcfg')o=Object.assign({},o,{s:'Schritte und Felder'});return o});
  T=T.filter(function(x){return x.id===S.admSub||(x.id==='sgcfg'?hatSg():!BD_KACHEL[x.id]||braucht(BD_KACHEL[x.id]))});
  return T.map(function(x,n){var i=ADM_FOLGE.indexOf(x.id);return [i<0?1000+n:i,x]}).sort(function(a,b){return a[0]-b[0]}).map(function(p){return p[1]})}
function ablageKarteHTML(){try{return '<div class="card" id="dokAbl"><h2>Dokumente-Ablage</h2>'+ablageHTML().replace('<b>Dokumente-Ablage</b><br>','').replace('class="note ablnote" style="margin:12px 0 0"','class="ablnote"')+exbInfoHTML()+'</div>'}catch(e){return ''}}
/* Meldungen im Admin: eine Zeile zum Antippen statt Satz und Knopf */
admNotifItem=function(n){return zlz({act:n.act||'',d:n.d,cls:'mld '+n.lvl,ic:'<i class="mldp"></i>',t:esc(n.t)})};
var einstHTMLV243=einstHTML;einstHTML=function(){var h=einstHTMLV243.apply(this,arguments);if(!isAdmin()){try{var d=document.createElement('div');d.innerHTML=h;var a=d.querySelector('#ansKarte'),p=d.querySelector('#kontoKarte');if(a&&p)p.insertAdjacentElement('afterend',a);return d.innerHTML}catch(e){return h}}var k='<div class="setgrid">',i=h.indexOf(k);if(i<0)return h;
  return h.slice(0,i)+zl([{act:'adm-dir',d:{d:'fa',weg:1},ic:I.home,t:'Einstellungen der Firma',s:'Bereiche, Branche, Nummern, Preise: alles im Admin'},{act:'adm-tile',d:{t:'update'},ic:I.upload,t:'App-Version',w:esc(APP_VERSION),roh:1}],'einfa')+h.slice(i)};
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('.einfa [data-act],.mehraus [data-act="adm-tile"]');if(!b||!Auth.unlocked||!isAdmin())return;ev.preventDefault();ev.stopImmediatePropagation();S.stack=[];S.view='home';
  if(b.dataset.d)admSeite(b.dataset.d,null);else admSeite(ADM_ORT[b.dataset.t]||null,b.dataset.t)},true);
function admSeite(dir,sub){histPush('adm');if(S.view!=='home'){S.stack=[];S.view='home'}S.tab='admin';S.admDir=dir;S.admSub=sub;render();scrollTopAll()}
(function(){var st=document.createElement('style');st.textContent=
  '.zl{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--surface);margin:0 0 12px}.card>.zl:last-child{margin-bottom:0}'+
  '.zlz{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;margin:0;padding:9px 14px;border:0;border-top:1px solid var(--line);border-radius:0;background:none;color:var(--ink);font:inherit;font-size:15.5px;line-height:1.3;text-align:start;box-sizing:border-box}'+
  '.zl>:first-child{border-top:0}button.zlz,label.zlz{cursor:pointer;-webkit-tap-highlight-color:transparent}button.zlz:disabled{opacity:.55;cursor:default}button.zlz:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}@media (hover:hover){button.zlz:not(:disabled):hover,label.zlz:hover{background:var(--surface-2)}}'+
  '.zl-i{flex:none;display:flex;align-items:center;justify-content:center;width:22px;height:22px;color:var(--accent)}.zl-i svg{width:21px;height:21px;display:block}.zl-t{flex:1 1 0;min-width:0;overflow-wrap:break-word;hyphens:auto}.zl-t>span{display:block}.zl-t small{display:block;margin-top:1px;font-size:13.5px;line-height:1.35;color:var(--ink-3)}'+
  '.zl-w{flex:0 1 auto;min-width:0;max-width:50%;text-align:end;color:var(--ink-2);font-size:15px;overflow-wrap:anywhere}.zlz>svg{flex:none;width:18px;height:18px;color:var(--ink-3)}[dir=rtl] .zlz>svg:last-child{transform:scaleX(-1)}'+
  '.sw{-webkit-appearance:none;appearance:none;flex:none;position:relative;width:48px;height:29px;margin:0;border:0;border-radius:999px;background:var(--line-strong);cursor:pointer;transition:background .16s}.sw::before{content:"";position:absolute;top:3px;inset-inline-start:3px;width:23px;height:23px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:inset-inline-start .16s}.sw:checked{background:var(--btn)}.sw:checked::before{inset-inline-start:22px}.sw:focus-visible{outline:3px solid var(--accent);outline-offset:2px}@media (forced-colors:active){.sw{-webkit-appearance:auto;appearance:auto}}'+
  '.schz .bdn{color:var(--gold-ink,var(--ink-2))}.bedarf .sub3{margin:18px 0 8px}.arbneu{margin:0 0 10px}.arbneu .btn{flex:none}.arbz{padding:0 6px 0 0;gap:4px}.arbz .arbt{flex:1 1 0;min-width:0;min-height:50px;padding:9px 0 9px 14px;border:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer;overflow-wrap:anywhere}[dir=rtl] .arbz{padding:0 0 0 6px}[dir=rtl] .arbz .arbt{padding:9px 14px 9px 0}.arbz .arbx{flex:none;width:42px;height:42px;border:0;border-radius:50%;background:none;color:var(--ink-3);font-size:22px;line-height:1;cursor:pointer}'+
  '.vtz{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;margin:0 0 8px}.mldp{display:block;width:10px;height:10px;border-radius:50%;background:var(--gold,#e0a010)}.mld.rot .mldp{background:var(--warn,#c62828)}.mld.info .mldp{background:var(--accent)}.admnotif .anl{border:1px solid var(--line);border-radius:14px;overflow:hidden}.admnotif .anl>:first-child{border-top:0}.admnotif .anmore{margin:0!important;border-top:1px solid var(--line)}'+
  '.aus-mail .topbar [data-t="mail"],.aus-mail .side [data-t="mail"],.aus-eu [data-act="eu-new-k"],.aus-bestell [data-act="pak-neu"],.aus-belege [data-act="zt-start"],.aus-news .nlrow,.aus-news .grp:has([data-k="kx-feld:newsletter"],[data-act="kx-feld"][data-f="newsletter"]),.aus-eu [data-act="eu-new-from"],.aus-bestell .anfb,.aus-msg #fbxCard{display:none!important}.einfa{margin:0 0 16px}.mehraus{margin:0 0 16px}'+
  /* Branche: Das ganze Fenster lässt sich schieben, die Suche bleibt oben stehen */
  /* Quer: Listen und Textfelder schieben sich mit dem Fenster, nicht für sich allein */
  '.ftlist{max-height:none;overflow:visible}@media(max-height:560px){.dialog .ddgrp .ddbody,.dialog .vscroll{max-height:none;overflow:visible}.dialog textarea{max-height:62vh}}'+
  '.ddgrp.brl{overflow:visible}.ddgrp.brl>.ddbody:has(>.seg),.ddgrp.brl>.ddbody{max-height:none;overflow:visible}.brl .seg>button:first-child{border-start-start-radius:11px!important;border-start-end-radius:11px!important}.dialog:has(.brl) .search{position:sticky;top:0;z-index:4;background:var(--surface)}';
  document.head.appendChild(st)})();

