/* ⟪Baustein gang246⟫ */
/* ===== 2.46: Servicegang geordnet (David, 1.1.2027) =====
   1. Beim Servicegang vor Ort gelten die AGB, kein Kostenvoranschlag (08:36). Der Satz steht hervorgehoben bei der Unterschrift, im Vollbild und auf jedem Rapport; «AGB ansehen» gleich daneben. Satz und AGB legt der Admin fest.
   2. Bei der Reparatur in der Werkstatt gehört der Kostenvoranschlag dazu.
   3. Seltenes ist ein einziges Häkchen bei der Unterschrift (09:15): «Der Kunde anerkennt weiterführende Arbeiten», Grund «Dauert länger» oder «Kunde nicht vor Ort». Keine eigenen Fenster.
   4. Ohne Unterschrift abschliessen geht nur mit der Angabe «Kunde nicht vor Ort».
   5. Vorunterschrift (09:18): Bestätigt werden Arbeiten und Zeit bis zur Unterschrift, mit Datum, Uhrzeit und Arbeitszeit bis dahin. So widerspricht sich nichts, wenn danach weitergearbeitet wird.
   6. Mehrere Tage (08:57): Jeder Tag ist ein eigener Servicegang mit eigener Zeit und Unterschrift; der Rapport zeigt alle Tage.
      Hat der Kunde vorunterschrieben (09:23), steht an den folgenden Tagen der Text «Vorunterschrieben am …» statt der Unterschrift. */
KINDS.statuten=1;DAT_ORTE.statuten=['datei.data'];
var STAT_STD='Der Kunde anerkennt die geltenden AGB.',SG_VOR='Der Kunde anerkennt weiterführende Arbeiten.',SG_TAG='Die Unterschrift gilt auch für die Tage, an denen der Kunde nicht vor Ort war.',SG_ABKL='Vorgängige Abklärung mit Vorgesetzten',SG_BIS='Der Kunde bestätigt die Arbeiten und die Zeit bis zur Unterschrift.';
/* ---------- AGB: Satz und Fassung (jede Fassung ein eigener Datensatz, damit Unterschriebenes seine behält) ---------- */
function statCfg(){var c=settings().sgStat;return c&&typeof c==='object'?c:{}}
function statSatz(){var c=statCfg();return c.satz==null?STAT_STD:String(c.satz).trim()}
function statRec(id){var r=rec(id||statCfg().id||'');return r&&r.kind==='statuten'&&!r.deleted?r:null}
function statGilt(e){return !!e&&/^(SF|SR|IA)$/.test(e.type)&&!!statSatz()}
function statSetzen(o){var s=settings();s.sgStat=Object.assign({},s.sgStat||{},o);saveSettings(s)}
async function statZeigen(id){var r=statRec(id),b;if(!r)return;try{if(r.datei){b=await datHolen(r.datei.data);if(!b)throw new Error('Datei fehlt');b=dataUrlToBytes(b)}else b=await statPdf(r,uiL()||'de');pdfPreview(b,'AGB','AGB.pdf')}catch(x){console.warn(x);toast('Das PDF lässt sich hier nicht anzeigen.')}}
async function statPdf(r,lg){var o=await reportDoc(lg,{serif:true,typ:'info'});o.head(prWort('AGB',lg).toUpperCase(),prWort('Fassung vom',lg)+' '+fmtDate(isoOf(r.at)));String(r.text||'').split(/\r?\n/).forEach(function(z){if(!z.trim()){o.y-=7;return}var t=z.length<70&&/^(§|Art\.?\s*\d|\d+(\.\d+)*[.)]?\s+\S)/.test(z.trim());if(t)o.need(34);o.para(roh(z),t?10.5:9.5,{bold:t});o.y-=2});o.footer('');return await o.doc.save()}
/* ---------- Kostenvoranschlag: in der Werkstatt üblich, vor Ort nicht ---------- */
function kvHatDaten(a){var kv=(a&&a.kv)||{},r=(a&&a.abr)||{};return !!(a&&(a.kvAn||r.kvEnt==='ja'||r.kva===true||kv.gesendetAt||kv.antwort||kv.gebuehr!=null||(kv.positionen||[]).length||String(kv.befund||'').trim()))}
function kvOhne(a){return !!a&&a.kind==='auftrag'&&a.art==='reparatur'&&!kvHatDaten(a)&&!einsaetzeOf(a).some(function(e){return e.type==='WR'||e.type==='IA'||(e.f&&e.f.abrechnung_kva===true)})}
var abrTabsForV246=abrTabsFor;abrTabsFor=function(a){var L=abrTabsForV246.apply(this,arguments);return kvOhne(a)?L.filter(function(x){return x[0]!=='kv'}):L};
var abrKvEntV246=abrKvEnt;abrKvEnt=function(a){return abrKvEntV246.apply(this,arguments)||(kvOhne(a)?'nein':null)};
/* Vor Ort bezahlt der Kunde, ausser es ist anders gewählt: kein «noch festlegen» mehr. Ändern bleibt an denselben Stellen möglich. */
var abrRohV246=abrRoh;abrRoh=function(a){var r=abrRohV246.apply(this,arguments);return r.gewaehlt||!a||a.art!=='reparatur'||!kvOhne(a)||abrOf(a).art!=='rechnung'?r:Object.assign({},r,{art:'rechnung',gewaehlt:true,kvEnt:r.kvEnt||'nein'})};
var abrDetHTMLV246=abrDetHTML;abrDetHTML=function(a){var h=abrDetHTMLV246.apply(this,arguments);if(!kvOhne(a)||abrOf(a).art!=='rechnung')return h;var d=document.createElement('div');d.innerHTML=h;[].forEach.call(d.querySelectorAll('[data-act="abr-kv"],[data-act="abr-kvbez"]'),function(b){var g=b.closest('.abrseg');if(g)g.remove()});
  var x=d.querySelector('.abrdet');if(x)x.insertAdjacentHTML('beforeend','<button type="button" class="linkbtn" data-act="kv-doch">Kostenvoranschlag doch nötig</button>');return d.innerHTML};
var abrInnerHTMLV246=abrInnerHTML;abrInnerHTML=function(a){var h=abrInnerHTMLV246.apply(this,arguments);if(!kvOhne(a))return h;var d=document.createElement('div');d.innerHTML=h;var b=d.querySelector('[data-act="abr-go"][data-v="kv"]');if(b)b.remove();return d.innerHTML};
var renderAuftragV246g=renderAuftrag;renderAuftrag=function(){var a=S.view==='auftrag'?A():null,o=a&&!isEU(a)&&kvOhne(a);if(o&&S.asec==='kv')S.asec='rech';var r=renderAuftragV246g.apply(this,arguments);if(o)[].forEach.call(document.querySelectorAll('#app [data-act="asec"][data-v="kv"]'),function(b){b.remove()});return r};
/* Neuer Auftrag für die Werkstatt: Der Kostenvoranschlag ist vorgesehen, «Nein» bleibt wählbar */
var abrAutoV246=abrAuto;abrAuto=function(r){try{if(r&&r.kind==='auftrag'&&r.art==='werkstatt'&&!r.abr&&!r.probe&&Date.now()-(r.createdAt||0)<60000){r.abr={art:'rechnung',garverl:false,kva:true,kvEnt:'ja',g:{},k:{},at:Date.now()};return true}}catch(e){}return abrAutoV246.apply(this,arguments)};
function kvFehlt(a){var kv=(a&&a.kv)||{};return !!a&&a.kind==='auftrag'&&a.art==='werkstatt'&&a.status!=='abgeschlossen'&&abrOf(a).art==='rechnung'&&!kvEntfaellt(a)&&abrKvEnt(a)==='ja'&&!kv.antwort&&!kv.gesendetAt&&!kvPos(a).length}
/* Beim Anlegen: Die Werkstatt hat ihren eigenen Punkt «Gerät annehmen» */
var sgWahlDialogV246=sgWahlDialog;sgWahlDialog=function(a){var r=sgWahlDialogV246.apply(this,arguments);if(!a&&!istBereich('laden')){var t=document.querySelector('#scrim .sgwahl [data-k="WR"]');if(t&&document.querySelector('#scrim .sgwahl [data-k="SF"]'))t.remove()}return r};
/* ---------- Tage eines Auftrags ---------- */
function sgKette(e){var a=e&&e.mt&&auftragOf(e);return a?einsaetzeOf(a).filter(function(x){return x.mt===e.mt&&(x.mtNr||1)<=(e.mtNr||1)}).sort(function(x,y){return (x.mtNr||1)-(y.mtNr||1)}):[]}
function sgTagOffen(e){return sgKette(e).some(function(x){return x.id!==e.id&&!(x.sig&&x.sig.kunde)})}
function sgTagDaten(x){var s=segs(x),f=x.f||{},z=x.zeit||{},k=x.sig&&x.sig.kunde,l=s[s.length-1],o=x.ohneSig||{};
  return {d:f.datum||(x.termin&&x.termin.datum)||isoOf(s.length?s[0].start:x.createdAt),v:s.length&&!z.korr?hhmmDeMs(s[0].start):'',b:s.length&&!z.korr&&l.stop?hhmmDeMs(l.stop):'',min:arbeitMin(x),t:[f.techniker,f.techniker2].filter(function(t){return t&&t!=='–'}).join(', ')||x.zugewiesenName||'',png:k?k.png:null,g:o.g||'',ga:o.at||0}}
/* ---------- Ein Häkchen bei der Unterschrift ----------
   e.vor = {l: dauert länger, w: Kunde nicht vor Ort}. Der nächste Tag steht in denselben Feldern wie bei «Ist die Arbeit fertig?» (sa_folge_datum, sa_folge_zeit).
   Ohne Unterschrift steht e.ohneSig.g = weg: Der Kunde war nicht vor Ort, oder vor: an einem früheren Tag vorunterschrieben (at = jener Tag). */
function sgoTag(o){return fmtDate(isoOf(o&&o.at))}
function sgoText(o,lg){var g=(o||{}).g,t=g==='weg'?'Kunde nicht vor Ort':g==='vor'?'Vorunterschrieben am':'Ohne Unterschrift';return lg?prWort(t,lg):t}
function sgoZeile(o,lg){return sgoText(o,lg)+(o&&o.g==='vor'?' ':' · ')+sgoTag(o)}
/* Frühere Tage: gilt eine Vorunterschrift? */
function sgVorher(e){return sgKette(e).filter(function(x){return x.id!==e.id&&x.sig&&x.sig.kunde&&x.sig.kunde.vor}).pop()||null}
function sgMussSig(e){return !!e&&e.type!=='WR'&&!(e.sig&&e.sig.kunde)&&!e.ohneSig}
function sgNaechsterTag(d){var x=new Date(d+'T12:00:00');do{x.setDate(x.getDate()+1)}while(x.getDay()===0||x.getDay()===6);return isoOf(x.getTime())}
function sgGrund(v,lg){function W(t){return lg?prWort(t,lg):t}return [v&&v.l?W('Dauert länger'):'',v&&v.w?W('Kunde nicht vor Ort'):''].filter(Boolean).join(', ')}
/* Der Kasten über der Unterschrift */
function sgKastenHTML(e,voll){var L=[],k=!voll&&e.sig&&e.sig.kunde,s=k?String(k.satzS||''):statGilt(e)?statSatz():'';/* schon unterschrieben: nur, was damals dastand */if(s)L.push('<b'+(s===STAT_STD?'':' class="notr"')+'>'+esc(s)+'</b>');if(e.vor&&voll)L.push('<span>'+SG_VOR+'</span>');if(sgTagOffen(e))L.push('<span>'+SG_TAG+'</span>');
  return L.length?'<div class="statk">'+L.join('')+(!s?'':statRec()?'<button type="button" class="linkbtn" data-act="stat-zeig">AGB ansehen</button>':isAdmin()?'<button type="button" class="linkbtn" data-act="stat-hin">AGB hinterlegen</button>':'')+'</div>':''}
function sgHaken(v,an,t){return '<button type="button" class="check" data-act="sgv" data-v="'+v+'" aria-pressed="'+!!an+'"><span class="box">'+I.check+'</span><span>'+t+'</span></button>'}
function sgVorHTML(e){var v=e.vor,f=e.f||{},s=e.sig&&e.sig.kunde,o=e.ohneSig||{};if(e.status==='erledigt')return s||!e.ohneSig||o.g==='vor'?'':'<p class="hint" style="margin:14px 0 0"><span>'+sgoText(o)+'</span> <span class="notr">· '+esc(sgoTag(o))+'</span></p>';
  return '<div class="sgvor'+(v?' an':'')+'" id="sgVor">'+sgHaken('an',v,'Der Kunde anerkennt weiterführende Arbeiten')+(v?'<div class="sgvg"><span class="lab">Grund</span>'+
    sgHaken('l',v.l,'Dauert länger')+(!v.l?'':e.type==='SF'?/* Datum und Zeit stehen schon bei «Ist die Arbeit fertig?»: hier nur anzeigen */zl([{act:'sgv-tag',t:'Weiter am',w:f.sa_folge_datum?'<span class="notr">'+esc(fmtDate(f.sa_folge_datum)+(f.sa_folge_zeit?', '+f.sa_folge_zeit:''))+'</span>':'eintragen'}]):'<div class="grid termgrid"><label class="fld"><span class="lab">Weiter am</span><input type="date" data-k="sa_folge_datum" value="'+esc(f.sa_folge_datum||'')+'" min="'+esc(todayISO())+'"></label><label class="fld"><span class="lab">Zeit</span><input type="time" data-k="sa_folge_zeit" value="'+esc(f.sa_folge_zeit||'')+'"></label></div>')+
    sgHaken('w',v.w,'Kunde nicht vor Ort')+
    '<p class="hint" style="margin:10px 0 0"><span>'+SG_ABKL+'</span>'+(s&&!s.vor?'. <span>Der Kunde muss dafür nochmals unterschreiben.</span>':'')+'</p></div>':'')+'</div>'}
/* Ausführliches und kurzes Formular: Kasten über dem Feld, Häkchen darunter */
function sgUmbau(e,h){var o=e.ohneSig;if(o&&o.g==='vor'&&!(e.sig&&e.sig.kunde))h=h.replace(/<button type="button" class="sig-preview[\s\S]*?<\/button>/,function(){return sgKastenHTML(e)+'<div class="sgvu">'+I.check+'<span><b>Vorunterschrieben am</b> <b class="notr">'+esc(sgoTag(o))+'</b></span></div>'+(e.status==='erledigt'?'':'<button type="button" class="linkbtn" data-act="sign">Trotzdem unterschreiben</button>')});
  else h=h.replace('<button type="button" class="sig-preview',function(x){return sgKastenHTML(e)+x});return e.sig&&e.sig.kunde&&e.sig.kunde.vor?h.replace(/<div class="note warn"[^>]*>Die Angaben wurden nach der Unterschrift geändert[\s\S]*?<\/div>/,''):h}
/* Stand bei der Unterschrift */
function sgStand(e){return {m:arbeitMin(e),a:e.type==='SF'?saZeilen(e).a.filter(function(x){return x.x}).map(function(x){return x.t}):sgZeilen((e.f||{}).arbeiten)}}
/* Der Satz über der Unterschrift: nie eine Bestätigung, die der Kunde nicht gegeben hat */
function sgBest(inp,std){var b=inp&&inp.g246&&inp.g246.best;return b==null?std:b?prWort(b,inp.lang||'de'):''}
var signHTMLV246=signHTML;signHTML=function(e){var h=signHTMLV246.apply(this,arguments);return sgUmbau(e,e.type==='WR'?h:h.replace(/<p class="sig-skip">[\s\S]*?<\/p>/,function(){return sgVorHTML(e)}))};
var krfSigHTMLV246=krfSigHTML;krfSigHTML=function(e){return sgUmbau(e,krfSigHTMLV246.apply(this,arguments)+sgVorHTML(e))};
var krfListeV246g=krfListe;krfListe=function(e){var L=krfListeV246g.apply(this,arguments),o=e.ohneSig;if(o&&o.g&&!(e.sig&&e.sig.kunde))L.forEach(function(x){if(x.id==='sig'){x.ok=true;x.w=o.g==='vor'?'<span>Vorunterschrieben</span>':'<span>Kunde nicht vor Ort</span>'}});return L};
/* Vollbild: der Satz steht im Feld selbst, mit «Ansehen» */
var sigOpenV246=Sig.open;Sig.open=function(){var r=sigOpenV246.apply(this,arguments);try{var e=cur(),p=document.getElementById('sigPad'),b=document.getElementById('sigStat'),h=sgKastenHTML(e,true).replace(/<button[\s\S]*<\/button>/,'').replace(/^<div class="statk">|<\/div>$/g,'');if(!b){b=document.createElement('div');b.id='sigStat';p.appendChild(b)}
  b.innerHTML=h+(h&&statGilt(e)&&statRec()?'<button type="button" class="linkbtn" data-act="stat-zeig">AGB ansehen</button>':'');b.hidden=!h;p.classList.toggle('mitsatz',!!h);if(e.vor&&e.status!=='erledigt')document.getElementById('sigText').textContent=SG_BIS}catch(x){console.warn(x)}return r};
var SG_DANN=null,sigCloseV246=Sig.close;Sig.close=function(){var e=this.who?cur():null,k=e&&e.sig&&e.sig.kunde,w=SG_DANN;SG_DANN=null;
  if(k&&k.stat===undefined&&Date.now()-(k.at||0)<4000){k.stat=statGilt(e)?statCfg().id||'':'';k.satzS=statGilt(e)?statSatz():'';if(e.vor&&e.status!=='erledigt'){k.vor={l:e.vor.l,w:e.vor.w};k.st=sgStand(e)}touch(e,{meta:true,keepStatus:true})}
  var r=sigCloseV246.apply(this,arguments);if(w&&k&&(k.at||0)>=w.at)setTimeout(w.fn,0);return r};
function sgWeg(e,an){if(an){e.vor=Object.assign({at:Date.now(),by:userName()},e.vor||{},{w:1});if(!(e.sig&&e.sig.kunde)&&!(e.ohneSig&&e.ohneSig.g==='vor'))e.ohneSig={g:'weg',at:Date.now(),by:userName()};logEvent(auftragOf(e),egBez(e)+': Kunde nicht vor Ort')}else{if(e.vor)delete e.vor.w;if(e.ohneSig&&e.ohneSig.g==='weg')delete e.ohneSig}}
function sgLang(e,an){var f=e.f||(e.f={}),t=segs(e)[0];if(an){e.vor=Object.assign({at:Date.now(),by:userName()},e.vor||{},{l:1});f.sa_fertig_nein=true;f.sa_fertig_ja=false;f.sa_folge_ja=true;f.sa_folge_nein=false;if(!f.sa_folge_datum)f.sa_folge_datum=sgNaechsterTag([todayISO(),(e.termin&&e.termin.datum)||''].sort().pop());if(!f.sa_folge_zeit)f.sa_folge_zeit=(e.termin&&e.termin.zeit)||(t?hhmmDeMs(t.start):'')}
  else{if(e.vor)delete e.vor.l;f.sa_fertig_nein=false;f.sa_folge_ja=false;f.sa_folge_datum='';f.sa_folge_zeit=''}}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="sgv"],[data-act^="sgf-"],[data-act="kv-doch"],[data-act^="stat-"]');if(!b||b.disabled||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();var act=b.dataset.act,e=b.dataset.id?rec(b.dataset.id):S.view==='einsatz'?E():null,a,v;
  if(act==='kv-doch'){a=S.view==='auftrag'?A():e&&auftragOf(e);if(a){a.kvAn=true;abrSet(a,{art:'rechnung',kvEnt:'ja',kva:true});closeDialog();go('auftrag',{id:a.id,asec:'kv'})}return}
  if(act.indexOf('stat-')===0)return statKlick(act,b);if(!e)return;
  if(act==='sgv'){v=b.dataset.v;if(v==='an'){if(e.vor){sgLang(e,false);sgWeg(e,false);delete e.vor}else sgLang(e,true)}else if(v==='l')sgLang(e,!(e.vor&&e.vor.l));else sgWeg(e,!(e.vor&&e.vor.w));
    if(e.vor&&!e.vor.l&&!e.vor.w)delete e.vor;touch(e,{meta:true,keepStatus:true});renderSection(true);renderCaseBar();return}
  if(act==='sgv-tag'){if(krAn(e)){KRF.auf[e.id]='ende';renderSection(true)}else{S.section='zeit';renderRail();if(!wideSE())renderSection()}setTimeout(function(){var i=[].filter.call(document.querySelectorAll('[data-k="sa_folge_datum"]'),function(x){return x.offsetHeight})[0];if(i)i.scrollIntoView({block:'center'})},80);return}
  if(act==='sgf-sig'){closeDialog();SG_DANN={at:Date.now(),fn:function(){var x=E();if(x&&krAn(x))krFertigDialog();else if(x)abschlussDialog()}};return Sig.open('kunde')}
  if(act==='sgf-weg'){sgWeg(e,true);touch(e,{meta:true,keepStatus:true});closeDialog();renderSection(true);return krAn(e)?krFertigDialog():abschlussDialog()}},true);
/* ---------- Dauert länger: Der nächste Tag entsteht beim Abschliessen, mit Techniker, Gerät und offenen Arbeiten ---------- */
function sgTagKette(e,ne){var f=e.f||{},i,n=1,t;e.mt=e.mt||e.id;e.mtNr=e.mtNr||1;ne.mt=e.mt;ne.mtNr=e.mtNr+1;if(e.zugewiesen&&!ne.zugewiesen)sgTeamSetzen(ne,[e.zugewiesen].concat(e.mit||[]));
  t=sgVorher(ne);if(t&&!ne.ohneSig)ne.ohneSig={g:'vor',at:t.sig.kunde.at,by:userName()};
  if(e.type==='SF'&&ne.type==='SF')for(i=1;i<=SA_N;i++){t=String(f['sa_a'+i]||'').trim();if(t&&f['sa_a'+i+'_x']!==true&&!saHat(ne.f,t))ne.f['sa_a'+(n++)]=t}touch(ne,{keepStatus:true})}
var sfFolgeNeuV246=sfFolgeNeu;sfFolgeNeu=function(e){var ne=sfFolgeNeuV246.apply(this,arguments);if(ne)try{sgTagKette(e,ne)}catch(x){console.warn(x)}return ne};
var abschlussOkV246=abschlussOk;abschlussOk=async function(){var e=E(),f=e&&e.f,a,ne;if(e&&e.vor&&e.vor.l&&kannAbschliessen(e)){e.schliesstAuftrag=false;a=auftragOf(e);
    if(e.type!=='SF'&&f.sa_folge_datum&&!(f.sa_folge_eid&&rec(f.sa_folge_eid))){ne=neuerEinsatz(a,e.type,{datum:f.sa_folge_datum,zeit:f.sa_folge_zeit||''},'geplant');f.sa_folge_eid=ne.id;sgTagKette(e,ne);logEvent(a,'Folgetermin eingetragen: '+egBez(ne)+' am '+terminLabel(ne))}touch(e,{keepStatus:true,meta:true})}
  return abschlussOkV246.apply(this,arguments)};
/* ---------- Abschliessen ohne Unterschrift: nur mit Angabe ---------- */
function sgFrage(ok,ort){var e=E();if(!sgMussSig(e))return;var d=document.querySelector('#scrim .dialog'),b=d&&d.querySelector(ok);if(!b)return;
  [].filter.call(d.querySelectorAll('li'),function(x){return /Der Kunde hat noch nicht unterschrieben/.test(x.textContent)}).forEach(function(x){var u=x.parentNode;x.remove();if(!u.children.length)u.remove()});
  (d.querySelector(ort)||b.closest('.foot')).insertAdjacentHTML('beforebegin','<div id="abSig" class="abpf"><div class="note" style="margin:0 0 8px"><b>Der Kunde hat noch nicht unterschrieben.</b></div>'+zl([{act:'sgf-sig',ic:I.pen,t:'Jetzt unterschreiben'},{act:'sgf-weg',ic:I.users,t:'Kunde nicht vor Ort'}],'matz')+'</div>');if(b.dataset.act==='kr-trotzdem'&&!laeuft(e))b.remove();else b.disabled=true}
var abschlussDialogV246=abschlussDialog;abschlussDialog=function(){var r=abschlussDialogV246.apply(this,arguments);try{sgFrage('[data-act="abschluss-ok"]','#abKo')}catch(x){console.warn(x)}return r};
var krFertigDialogV246=krFertigDialog;krFertigDialog=function(){var r=krFertigDialogV246.apply(this,arguments);try{sgFrage('[data-act="kr-trotzdem"]','.foot')}catch(x){console.warn(x)}return r};
/* «Alle Kosten erfasst?» steht bei der Zeit, nicht mehr bei der Unterschrift: Dort schaut der Kunde zu */
function kfPlatz(e,el){var s=visibleSections(e).filter(function(x){return (x.items||[]).some(function(i){return i.type==='timer'})})[0]||{id:'zeit'},b=document.getElementById('sec-'+s.id);if(b)return [b,'beforeend'];b=S.section===s.id&&el.querySelector('.pager');return b?[b,'beforebegin']:null}
/* ---------- Auftrag: nächster Schritt ---------- */
var naechsteSchritteV246g=naechsteSchritte;naechsteSchritte=function(a){var h=naechsteSchritteV246g.apply(this,arguments);try{if(!a||a.kind!=='auftrag')return h;var leer='<div class="step2"><p>Im Moment ist nichts offen.</p></div>',m='';
  if(kvFehlt(a))m+='<div class="step2 gold"><p>Zur Reparatur gehört ein Kostenvoranschlag.</p><div class="actions"><button type="button" class="btn primary" data-act="asec" data-v="kv">'+I.doc+'Kostenvoranschlag schreiben</button></div></div>';
  return m?m+h.replace(leer,''):h}catch(x){console.warn(x);return h}};
/* ---------- Auf dem Rapport ---------- */
/* alt = vor 2.46 unterschrieben oder abgeschlossen: Der Rapport bleibt Wort für Wort, wie er war */
function sgDok(a,e){var g={},k=e.sig&&e.sig.kunde,alt=k?k.satzS==null:e.status==='erledigt'&&!(e.ohneSig&&e.ohneSig.g),id,T;if(k?k.satzS:!alt&&statGilt(e)){g.satz=k?k.satzS:statSatz();id=k?k.stat||'':statCfg().id||'';if(id&&statRec(id))g.stat=id}
  if(!alt&&e.type!=='WR'&&kvOhne(a))g.kv0=1;if(k&&k.vor){g.vor=clone(k.vor);g.um=fmtStamp(k.at);g.min=(k.st||{}).m||0;g.best=SG_BIS}if(!k&&e.ohneSig&&e.type!=='WR')g.best=e.ohneSig.g==='vor'?SG_VOR:'';T=sgKette(e);if(T.length>1)g.tage=T.map(sgTagDaten);return g}
var makeDocV246=makeDoc;makeDoc=function(a,typ,e){var d=makeDocV246.apply(this,arguments);try{var i=typ==='servicerapport'&&d&&d.snap&&d.snap.input;if(i&&e){i.g246=sgDok(a,e);if(i.sigText)i.sigText=sgBest(i,i.sigText);if(i.sig&&!(e.sig&&e.sig.kunde)&&e.ohneSig&&e.ohneSig.g){i.sig.line=sgoZeile(e.ohneSig,i.lang||'de');i.sig.ohne=true}}}catch(x){console.warn(x)}return d};
function sgDokZeilen(inp){var g=inp&&inp.g246,lg=inp&&inp.lang||'de',L=[];if(!g)return L;if(g.satz)L.push([g.satz===STAT_STD?prWort(g.satz,lg):g.satz,1]);if(g.vor){L.push([prWort(SG_VOR,lg),1]);L.push([[sgGrund(g.vor,lg)?prWort('Grund',lg)+': '+sgGrund(g.vor,lg):'',prWort(SG_ABKL,lg)].filter(Boolean).join(' · '),0]);L.push([prWort('Unterschrieben',lg)+': '+g.um+(g.min?' · '+prWort('Arbeitszeit',lg)+' '+fmtHM(g.min)+' h':''),0])}
  if(g.tage&&inp.sig&&inp.sig.png&&g.tage.slice(0,-1).some(function(x){return !x.png}))L.push([prWort(SG_TAG,lg),0]);return L}
/* Kasten zeichnen; yo = Oberkante (PDF-Mass von unten), liefert die Höhe */
function sgKasten(pg,x,yo,w,L,hv,hb,clean){var P=PDFLib,Z=[],h=8;L.forEach(function(l){pdfWrap(l[1]?hb:hv,clean(l[0]),l[1]?10:8.6,w-22).forEach(function(t){Z.push([t,l[1]])})});Z.forEach(function(z){h+=z[1]?13.5:11.5});if(!pg)return h+3;
  pg.drawRectangle({x:x,y:yo-h-3,width:w,height:h+3,color:P.rgb(1,0.955,0.8)});pg.drawRectangle({x:x,y:yo-h-3,width:3,height:h+3,color:P.rgb(0.72,0.53,0.13)});var y=yo-4;Z.forEach(function(z){y-=z[1]?13.5:11.5;pg.drawText(z[0],{x:arX(z[0],x+12,w-22,z[1]?hb:hv,z[1]?10:8.6),y:y+2.5,size:z[1]?10:8.6,font:z[1]?hb:hv,color:P.rgb(0.13,0.1,0.02)})});return h+3}
function sgFlussH(o,inp){var L=sgDokZeilen(inp);return L.length?sgKasten(null,0,0,o.R-o.L,L,o.helv,o.helvB,o.clean)+12:0}
function sgFlussKasten(o,inp){var L=sgDokZeilen(inp);if(!L.length)return;o.y-=sgKasten(o.page,o.L,o.y+9,o.R-o.L,L,o.helv,o.helvB,o.clean)+4}
async function sgTageTab(o,inp){var T=inp&&inp.g246&&inp.g246.tage||[];if(T.length<2)return;var lg=inp.lang||'de',L=o.L,R=o.R,X=[L,L+66,L+146,L+212,L+336],i;function W(t){return prWort(t,lg)}function kopf(){['Datum','Zeit','Arbeitszeit','Ausgeführt von','Unterschrift'].forEach(function(k,j){o.text(W(k),X[j],7,false,o.grey)});o.y-=6;o.rule();o.y-=2}
  o.need(Math.min(560,70+T.length*34));o.bar(W('Arbeitstage'));kopf();
  for(i=0;i<T.length;i++){var t=T[i],s=o.page;o.need(36);if(o.page!==s)kopf();var y0=o.y;o.y=y0-20;o.text(fmtDate(t.d),X[0],9.5);if(t.v)o.text(t.v+(t.b?' – '+t.b:''),X[1],9.5);o.text(t.min?fmtHM(t.min)+' h':'–',X[2],9.5,true);o.page.drawText(sgKuerzen(o,roh(t.t),118),{x:X[3],y:o.y,size:9.8,font:sgSchrift(o),color:o.ink});
    if(t.png){try{var im=await o.doc.embedPng(t.png),q=Math.min((R-X[4]-4)/im.width,27/im.height);o.page.drawImage(im,{x:X[4],y:y0-30,width:im.width*q,height:im.height*q})}catch(x){}}else if(i<T.length-1||inp.sig&&!inp.sig.png)o.page.drawText(sgKuerzen(o,t.g==='vor'?sgoZeile({g:t.g,at:t.ga},lg):sgoText({g:t.g},lg),R-X[4]-2),{x:X[4],y:o.y,size:9.8,font:sgSchrift(o),color:o.grey});
    o.y=y0-33;o.rule();o.y-=1}
  o.y-=12}
function sgSchrift(o){return o.serif&&o.smF?o.smF.r:o.helv}
function sgKuerzen(o,s,w){var f=sgSchrift(o);s=o.clean(s||'');if(f.widthOfTextAtSize(s,9.8)<=w)return s;while(s.length>1&&f.widthOfTextAtSize(s+'...',9.8)>w)s=s.slice(0,-1);return s+'...'}
/* Blatt «Service-Auftrag»: Höhe, Kasten; kv0 = ohne die beiden Zeilen zum Kostenvoranschlag */
function sgSa(inp,hv,hb,clean,w){var L=sgDokZeilen(inp);return {kv0:!!(inp.g246&&inp.g246.kv0),h:L.length?sgKasten(null,0,0,w,L,hv,hb,clean)+6:0,z:function(pg,x,yo){if(L.length)sgKasten(pg,x,yo,w,L,hv,hb,clean)}}}
/* Vorlagen Reparatur und Installation: Feld «KV» abdecken, die beiden Firmware-Felder weg («Zubehör» rückt nach links), Kasten unter die Unterschrift.
   Das Blatt «Reparatur» ist bis unten voll: Der Kasten steht an der Stelle der Fusszeile; braucht er mehr Platz, wird das Blatt ein wenig verkleinert. */
async function sgVorlage(P,doc,PG,input,layout,hv,hb,clean){var g=input&&input.g246,F=layout&&layout.fields,w=P.rgb(1,1,1),H=841.89,r,L,h,p,c,u,k;if(!g||!F)return;
  if(g.kv0&&layout.checks&&layout.checks.abrechnung_kva){r=layout.checks.abrechnung_kva;PG[r.p||0].drawRectangle({x:r.x-2,y:r.y-3,width:150,height:r.s+6,color:w})}
  if(input.type==='SR'&&F.fw_nachher&&!(input.values||{}).fw_nachher){p=PG[0];c=await doc.embedPage(p,{left:274.4,bottom:558.2,right:563.2,top:581});await c.embed();p.drawRectangle({x:33,y:558.2,width:531,height:22.8,color:w});p.drawPage(c,{x:33.4,y:558.2})}
  L=sgDokZeilen(input);r=F.unterschrift_kunde_name_datum;if(!r)return;p=PG[r.p||0];if(g.best!=null){k=input.type==='SR'?51.9:49.2;p.drawRectangle({x:33,y:r.y+k-2.4,width:395,height:10.4,color:w});if(g.best)p.drawText(clean(sgBest(input,'')),{x:34.5,y:r.y+k,size:7.4,font:hv,color:P.rgb(0.1,0.1,0.1)})}
  if(!L.length)return;h=sgKasten(null,0,0,526,L,hv,hb,clean);u=r.y-8-h;if(input.type==='SR')p.drawRectangle({x:20,y:u-60,width:555,height:r.y-4-u+60,color:w});
  sgKasten(p,34.5,r.y-8,526,L,hv,hb,clean);if(u<14){k=(H-14)/(H-u);p.scaleContent(k,k);p.translateContent(595.28*(1-k)/2,H*(1-k))}}
async function sgAnhang(bytes,inp,drin){var g=inp&&inp.g246,T=g&&g.tage||[],s=g&&g.stat&&statRec(g.stat),P=PDFLib,doc=null,lg=inp&&inp.lang||'de';if((T.length<2||drin)&&!s)return bytes;
  async function dazu(b){doc=doc||await P.PDFDocument.load(bytes);var q=await P.PDFDocument.load(b,{ignoreEncryption:true});(await doc.copyPages(q,q.getPageIndices())).forEach(function(p){doc.addPage(p)})}
  try{if(T.length>1&&!drin){var o=await reportDoc(lg,{serif:true,typ:'info'});o.head(prWort('Arbeitstage',lg).toUpperCase(),inp.nr||(inp.meta||{}).nr||'');await sgTageTab(o,inp);o.footer('');await dazu(await o.doc.save())}
    if(s){var b=s.datei?await datHolen(s.datei.data):'';if(!s.datei||b)await dazu(s.datei?dataUrlToBytes(b):await statPdf(s,lg))}}catch(x){console.warn('Anhang',x)}
  return doc?await doc.save():bytes}
var buildServicePdfV246=buildServicePdf;buildServicePdf=async function(P,t,l,inp){return sgAnhang(await buildServicePdfV246.apply(this,arguments),inp)};
var buildServiceAuftragPdfV246=buildServiceAuftragPdf;buildServiceAuftragPdf=async function(inp){return sgAnhang(await buildServiceAuftragPdfV246.apply(this,arguments),inp,!!(inp&&inp.kurz&&inp.kr))};
var buildProfilPdfV246=buildProfilPdf;buildProfilPdf=async function(inp){return sgAnhang(await buildProfilPdfV246.apply(this,arguments),inp,true)};
function sgLeer(){var s=statSatz();return {satz:s,kv0:1}}
var saLeerInputV246=saLeerInput;saLeerInput=function(){var i=saLeerInputV246.apply(this,arguments);i.g246=sgLeer();i.sigText=SCHEMA.SR.sigText;return i};
/* ---------- Admin › Aufträge › Servicegang einrichten: Karte «AGB» ---------- */
function statKarteHTML(){var r=statRec(),s=statSatz();return '<div class="card" id="statKarte"><h2>AGB</h2><label class="fld"><span class="lab">Satz bei der Unterschrift</span><textarea id="statSatz" class="notr" rows="2" maxlength="140">'+esc(s)+'</textarea><span class="fhint">Steht hervorgehoben bei der Unterschrift und auf dem Rapport. Leer heisst: kein Satz.</span></label>'+
  zl([r?{act:'stat-zeig',ic:I.eye,t:'AGB ansehen',s:'<span>Fassung vom</span> <span class="notr">'+esc(fmtDate(isoOf(r.at)))+'</span>',w:r.datei?'PDF':'Text'}:null,{act:'stat-pdf',ic:I.upload||I.pdf,t:'PDF wählen',s:r?'Ersetzt die bisherige Fassung':null},{act:'stat-text',ic:I.pen,t:'Text einfügen',s:r?'Ersetzt die bisherige Fassung':null},r?{act:'stat-weg',ic:I.trash,t:'AGB entfernen',cls:'rot'}:null],'matz statz')+
  '<p class="hint" data-kurz="0" style="margin:0">Einsehbar bei der Unterschrift. Sie hängen auch an jedem Rapport.</p></div>'}
var sgCfgHTMLV246=sgCfgHTML;sgCfgHTML=function(){var h=sgCfgHTMLV246.apply(this,arguments);return brFirma().length?statKarteHTML()+h:h};
function statNeu(o){var r=newRec('statuten',Object.assign({at:Date.now(),von:userName()},o));statSetzen({id:r.id});audit('AGB: neue Fassung');closeDialog();stay();toast('Gespeichert')}
function statKlick(act,b){if(act==='stat-zeig'){var e=S.view==='einsatz'?E():null,k=e&&e.sig&&e.sig.kunde;return statZeigen(k&&k.stat||'')}if(!isAdmin())return;
  if(act==='stat-hin'){S.stack=[];S.view='home';S.tab='admin';S.admDir='auf';S.admSub='sgcfg';render();return}
  if(act==='stat-text'){var r=statRec();openDialog('<h2>AGB</h2><label class="fld"><span class="lab">Text</span><textarea id="statTx" class="notr" rows="14">'+esc(r&&r.text||'')+'</textarea></label><div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button><button type="button" class="btn primary" data-act="stat-ok">Speichern</button></div>',{wide:true});return}
  if(act==='stat-ok'){var t=String(document.getElementById('statTx').value||'').trim();if(t)statNeu({text:t});return}
  if(act==='stat-weg')return confirmDialog('AGB entfernen?','Schon unterschriebene Rapporte behalten ihre Fassung.','Entfernen',function(){statSetzen({id:''});stay()},true);
  if(act==='stat-pdf'){var i=document.createElement('input');i.type='file';i.accept='application/pdf';i.className='vh';document.body.appendChild(i);i.addEventListener('change',function(){var f=i.files&&i.files[0];i.remove();if(!f)return;daLesen(f).then(async function(d){if(!d)return;if(d.t!=='application/pdf'){toast('Bitte ein PDF wählen.');return}try{await PDFLib.PDFDocument.load(dataUrlToBytes(d.d))}catch(x){toast('Dieses PDF lässt sich nicht lesen. Bitte ohne Passwort speichern.');return}statNeu({datei:{name:f.name||'AGB.pdf',mime:'application/pdf',data:d.d}})})});i.click()}}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!isAdmin())return;if(t.id==='statSatz'){var v=String(t.value||'').trim();statSetzen({satz:v===STAT_STD?null:v})}});
(function(){var st=document.createElement('style');st.textContent='.statk{display:grid;gap:6px;justify-items:start;margin:0 0 12px;padding:12px 14px;border-radius:10px;border-left:4px solid var(--accent);background:var(--accent-soft);color:var(--ink);font-size:16px;line-height:1.4}.statz{margin-top:16px}.statk .linkbtn{margin:2px 0 0;padding:4px 0}.signer .statk{margin-top:4px}.sgvu{display:flex;align-items:center;gap:10px;padding:16px 14px;border:1px solid var(--line-strong);border-radius:12px;color:var(--ok)}.sgvu svg{flex:none;width:22px;height:22px}.sgvor{margin:16px 0 0;padding:4px 14px;border:1px solid var(--line);border-radius:12px}.sgvor .check{width:100%}.sgvg{margin:2px 0 10px;padding:10px 0 0 14px;border-inline-start:3px solid var(--line)}.sgvg .lab{display:block}.sgvg .zl{margin:4px 0 6px}.termgrid .fld input{min-height:54px}.sgvg .grid.termgrid{grid-template-columns:repeat(auto-fit,minmax(142px,1fr));gap:8px 12px;margin:4px 0 6px;align-items:start}.sgvg .termgrid input{min-height:54px}.sgvg .termgrid .fld{margin:0}.sgvg .zl{margin:4px 0}'+
  '#sigStat{position:absolute;left:0;right:0;top:0;display:grid;justify-items:center;gap:3px;padding:9px 16px;border-radius:13px 13px 0 0;background:#FFF1C2;color:#3A2A00;font-size:17px;line-height:1.3;text-align:center;pointer-events:none}#sigStat .linkbtn{pointer-events:auto;min-height:0;padding:2px 6px;color:#3A2A00}#sigStat[hidden]{display:none}#sigLayer.compact #sigStat{padding:6px 12px;font-size:14.5px}#sigPad.mitsatz .ph{top:42%}';document.head.appendChild(st)})();
