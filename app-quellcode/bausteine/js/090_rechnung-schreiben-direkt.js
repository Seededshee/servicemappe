/* ⟪Baustein rechnung227⟫ */
/* ===== 2.27: «Rechnung schreiben» – direkt, ohne Servicegang =====
   Wer nur eine Rechnung braucht (Beratung, Garten, Kurs, kleine Arbeit), musste bisher einen Servicegang beginnen, ausfüllen und
   abschliessen, bevor die Rechnung kam: rund zwanzigmal tippen. Jetzt: «+» › «Rechnung schreiben» › Kunde › Positionen › PDF.
   Im Hintergrund entsteht wie bei den Vertragsrechnungen (2.25) ein abgeschlossener Auftrag der Art «Bestellung» mit dem Merker
   direkt:1. Offene Posten, Mahnung, Zahlung, Umsatz, Export und Bilanz laufen damit wie gewohnt. Ältere Versionen zeigen den
   Auftrag als Bestellung mit Rechnung; an den Zahlen ändert sich nichts. Eine leere Rechnung verschwindet beim Verlassen wieder. */
function istDirekt(a){return !!(a&&a.kind==='auftrag'&&a.direkt&&a.art==='bestellung'&&!einsaetzeOf(a).length)}
ART.direkt='Rechnung';ART_KURZ.direkt='Rechnung';
NEWKIND.rechnung={t:'Rechnung schreiben',d:'Kunde wählen, Positionen eintragen, verschicken.',ic:'invoice'};
var DIR={neu:null,mehr:false};
(function(){var st=document.createElement('style');st.textContent=
  '.dirk{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;justify-content:space-between;margin:0 0 14px}.dirk b{display:block}'+
    '.dirpos .katchip,.dirpos .pgo,.dirpos .pchip[aria-pressed=false],.dirpos #rEur{display:none}.dirpos table.pos input[data-rf=text]{font-weight:500}'+
  '.dirmehr{margin:0 0 16px}.dirmehr>summary{cursor:pointer;padding:12px 4px;font-weight:600;color:var(--accent)}.dirmehr>summary small{display:block;font-weight:400;color:var(--ink-2);margin:2px 0 0 18px}'+
  '@container (max-width:860px){.dirpos table.mini.pos:not(.kat) tr{grid-template-columns:repeat(6,minmax(0,1fr))}.dirpos table.mini.pos:not(.kat) td:nth-child(3){order:2;grid-column:span 2}.dirpos table.mini.pos:not(.kat) td:nth-child(4){order:3;grid-column:span 2}.dirpos table.mini.pos:not(.kat) td:nth-child(5){order:4;grid-column:span 2}'+
    '.dirpos table.mini.pos:not(.kat) td:nth-child(2){order:5;grid-column:span 4}.dirpos table.mini.pos:not(.kat) td.amt{order:6;grid-column:span 2;text-align:end}.dirpos table.mini.pos:not(.kat) tr{position:relative}.dirpos table.mini.pos:not(.kat) td:first-child::before{line-height:32px;margin:0}'+
    '.dirpos table.mini.pos:not(.kat) td.unk{position:absolute;inset-inline-end:0;top:10px}.dirpos table.mini.pos:not(.kat) td.unk .chip{min-height:32px;min-width:32px;padding:0 9px}}'+
  '.dirneu{margin:0 0 18px}.nfwege .tile.nfre{border-color:var(--gold,#c90)}'+
  '.actions.dirpdf{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 12px}';
  document.head.appendChild(st)})();

/* ---------- Anlegen ---------- */
function dirZeile(vor){var w=null;try{w=JSON.parse(lsGet('servicemappe.direktPos')||'null')}catch(e){}
  return {key:null,text:'',menge:1,einheit:(vor&&vor.einheit)||(w&&w.e)||'Std.',preis:'',unbekannt:false,mw:(vor&&vor.mw)||(w&&w.m)||'leist',src:'manuell',edited:true}}
function dirZeileLeer(p){return !p||(!String(p.text||'').trim()&&!(num(p.preis)>0)&&!p.unbekannt)}
function direktNeu(kid){var k=rec(kid);if(!k||k.deleted)return null;
  var a=newRec('auftrag',{nr:naechsteNr(),nrAt:Date.now(),kundeId:kid,art:'bestellung',status:'offen',docs:[],direkt:1});
  try{closeAuftrag(a)}catch(e){console.warn(e)}
  if(a.status!=='abgeschlossen'){a.status='abgeschlossen';a.closedAt=Date.now()}
  var re=ensureRechnung(a);re.datum=todayISO();re.direkt=1;if(!re.positionen.length)re.positionen.push(dirZeile(null));
  touch(a,{now:true});DIR.neu=a.id;DIR.mehr=false;return a}
function direktLeer(a){var re=(a&&a.rechnung)||{};return istDirekt(a)&&!String(a.titel||'').trim()&&!(a.docs||[]).length&&!(a.mails||[]).length&&!reVersandt(re)&&!reBezahlt(re)&&!String(re.bemerkung||'').trim()&&!(+re.anzahlung>0)&&(re.positionen||[]).every(dirZeileLeer)}
/* leere Rechnung beim Verlassen entfernen (Nummer wird wieder frei) */
var renderV227=render;
render=function(){try{var id=DIR.neu;if(id&&!(S.view==='auftrag'&&S.id===id)){DIR.neu=null;var a=rec(id);if(a&&direktLeer(a))delRec(a)}}catch(e){console.warn(e)}return renderV227.apply(this,arguments)};

/* ---------- «+» und Seite Rechnungen ---------- */
var newDialogV227=newDialog;
newDialog=function(){var r=newDialogV227.apply(this,arguments);
  try{var g=document.querySelector('#scrim .nfwege');if(g&&pFinanzen()&&!g.querySelector('[data-act="nf-rechnung"]'))
    g.insertAdjacentHTML('afterbegin','<button class="tile nfre" data-act="nf-rechnung">'+I.invoice+'<b>'+NEWKIND.rechnung.t+'</b><span>'+NEWKIND.rechnung.d+'</span></button>')}catch(e){console.warn(e)}
  return r};
var rechnungenHTMLV227=rechnungenHTML;
rechnungenHTML=function(){var h=rechnungenHTMLV227.apply(this,arguments);if(!pFinanzen())return h;
  return '<div class="actions dirneu"><button type="button" class="btn primary" data-act="nf-rechnung">'+I.plus+'Rechnung schreiben</button></div>'+h};
/* Kunde wählen: ohne erfasste Kunden gleich das Formular, ohne Suche */
var nfKundeV227=nfKunde;
nfKunde=function(){var r=nfKundeV227.apply(this,arguments);
  try{var d=document.querySelector('#scrim .dialog');if(!d||NF.kundeId)return r;
    if(NF.kind==='rechnung'){var h=d.querySelector('h2');if(h)h.textContent='Für wen ist die Rechnung?'}
    var q=d.querySelector('#kq');if(q&&!recs('kunde').length){
      var s=q.closest('label.search'),v=s&&s.previousElementSibling,n=s&&s.nextElementSibling,k=d.querySelector('#kres'),h3=k&&k.nextElementSibling;
      [s,v&&v.classList.contains('lab')?v:null,n&&n.classList.contains('hint')?n:null,k,h3&&h3.tagName==='H3'?h3:null].forEach(function(x){if(x)x.style.display='none'})}}catch(e){console.warn(e)}
  return r};
var nfDetailsV227=nfDetails;
nfDetails=function(){if(NF.kind!=='rechnung')return nfDetailsV227.apply(this,arguments);
  var a=direktNeu(NF.kundeId);if(!a)return;
  if(NF.foto){try{fotoAnhaengen(a,NF.foto);NF.foto=null}catch(e){console.warn(e)}}
  closeDialog();go('auftrag',{id:a.id,asec:'rech'});
  setTimeout(function(){var f=document.querySelector('#app .dirpos input[data-rf="text"]');if(f&&!f.value)try{f.focus({preventScroll:true})}catch(e){}},80)};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nf-rechnung"]');if(!b||!Auth.unlocked)return;
  ev.preventDefault();ev.stopPropagation();if(!pFinanzen()){lehrlingStop();return}
  var im=b.closest('#scrim')&&NF?NF:{};NF={kind:'rechnung',kundeId:im.kundeId||null,addTo:null,foto:im.foto||null};nfKunde()},true);
/* Weitere Position: Einheit und MWST-Art wie in der Zeile davor; Enter in der letzten Zeile fügt eine an */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="rp-add"]');if(!b||b.disabled||!Auth.unlocked||S.view!=='auftrag')return;var a=A();if(!istDirekt(a))return;
  ev.preventDefault();ev.stopPropagation();var P=a.rechnung.positionen,v=P[P.length-1];P.push(dirZeile(v));rechnungChanged(a);stay();
  setTimeout(function(){var L=document.querySelectorAll('#app .dirpos input[data-rf="text"]'),f=L[L.length-1];if(f)f.focus()},60)},true);

/* ---------- Seite ---------- */
var auftragArtV227=auftragArt;auftragArt=function(a){return istDirekt(a)?'direkt':auftragArtV227.apply(this,arguments)};
var asecForV227=asecFor;asecFor=function(a){return istDirekt(a)?[['ueb','Übersicht'],['docs','Dokumente'],['verlauf','Verlauf']]:asecForV227.apply(this,arguments)};
var abrTabsForV227=abrTabsFor;abrTabsFor=function(a){return istDirekt(a)?ABR_TABS.filter(function(x){return x[0]==='rech'}):abrTabsForV227.apply(this,arguments)};
var subtabsHTMLV227=subtabsHTML;
subtabsHTML=function(a){if(!istDirekt(a))return subtabsHTMLV227.apply(this,arguments);var s=S.asec||'rech';
  return '<nav class="subtabs" aria-label="Bereiche des Auftrags">'+[['rech','Rechnung'],['ueb','Übersicht'],['verlauf','Verlauf']].map(function(x){
    return '<button data-act="asec" data-v="'+x[0]+'"'+(s===x[0]?' aria-current="page"':'')+'><span>'+x[1]+'</span>'+(x[0]==='rech'?'':asecInfo(a,x[0]))+'</button>'}).join('')+'</nav>'};
var sbarInnerHTMLV227=sbarInnerHTML;
sbarInnerHTML=function(a){if(!istDirekt(a))return sbarInnerHTMLV227.apply(this,arguments);var t=reStandText(a),c=t==='Bezahlt'?'ok':(t==='Überfällig'?'red':(t==='Verschickt'?'gold':''));
  return '<span class="sb-art"><span class="lg">Rechnung</span><span class="kz">Rechnung</span></span><i aria-hidden="true">·</i><span class="sb-st '+c+'">'+esc(t)+'</span>'};
var auftragKopfHTMLV227=auftragKopfHTML;
auftragKopfHTML=function(a){var h=auftragKopfHTMLV227.apply(this,arguments);return istDirekt(a)?h.replace(/<button type="button" class="sbar"[^>]*>([\s\S]*?)<\/button>/,'<span class="sbar">$1</span>'):h};
var auftragUhrHTMLV227=auftragUhrHTML;auftragUhrHTML=function(a){return istDirekt(a)?'':auftragUhrHTMLV227.apply(this,arguments)};
/* aus einer Liste geöffnet: gleich die Rechnung, nicht die Übersicht */
var goV227=go;go=function(view,o){if(view==='auftrag'&&o&&!o.asec&&istDirekt(rec(o.id)))o=Object.assign({},o,{asec:'rech'});return goV227.call(this,view,o)};
/* was es bei einer direkten Rechnung nicht gibt */
var liefHatV227=liefHat;liefHat=function(a){return istDirekt(a)?false:liefHatV227.apply(this,arguments)};
var vzRelevantV227=vzRelevant;vzRelevant=function(a){return istDirekt(a)?false:vzRelevantV227.apply(this,arguments)};
var uebersichtHTMLV227=uebersichtHTML;
uebersichtHTML=function(a){var h=uebersichtHTMLV227.apply(this,arguments);if(!istDirekt(a))return h;var d=document.createElement('div');d.innerHTML=h;
  var s=d.querySelector('select[data-ak="art"]'),f=s&&s.closest('.fld');if(f)f.remove();[].forEach.call(d.querySelectorAll('.abrz'),function(x){x.remove()});
  var o=d.querySelector('[data-act="a-reopen"]'),x=o&&o.closest('.actions');if(x){var p=x.previousElementSibling;if(p&&p.classList.contains('hint'))p.remove();x.remove()}
  return d.innerHTML};
var geraeteCardHTMLV227=geraeteCardHTML;geraeteCardHTML=function(a){return istDirekt(a)?'':geraeteCardHTMLV227.apply(this,arguments)};
var offenePunkteV227=offenePunkte;offenePunkte=function(a){var L=offenePunkteV227.apply(this,arguments);return istDirekt(a)?L.filter(function(x){return String(x).indexOf('Gerätebezeichnung fehlt')!==0}):L};
var geraetCheckV227=geraetCheck;geraetCheck=function(a,fn){if(istDirekt(a)){fn();return}return geraetCheckV227.apply(this,arguments)};
var euNewV227=euNew;euNew=function(kid,art,von){return euNewV227.call(this,kid,art==='direkt'?'bestellung':art,von)};
var auftragZusatzV227=auftragZusatz;auftragZusatz=function(a){var z=auftragZusatzV227.apply(this,arguments);return istDirekt(a)&&String(a.titel||'').trim()?' · <span class="notr">'+esc(a.titel)+'</span>'+z:z};

function direktHTML(a){var re=ensureRechnung(a),k=kundeOf(a),st=settings(),done=reBezahlt(re),vs=reVersandt(re),stf=reStufe(re),dis=done?' disabled':'';
  if(!re.direkt)re.direkt=1;if(!re.positionen.length&&!done)re.positionen.push(dirZeile(null));
  var d=document.createElement('div');d.innerHTML=rechnungHTML(a);if(keineRechnung(a))return d.innerHTML;
  var K=[].slice.call(d.children),nimm=function(sel){for(var i=0;i<K.length;i++)if(K[i].querySelector&&K[i].querySelector(sel))return K.splice(i,1)[0];return null},weg=function(el,sel){if(el)[].forEach.call(el.querySelectorAll(sel),function(x){x.remove()})},aus=function(el){return el?el.outerHTML:''};
  var versand=nimm('.paystate'),offen=nimm('.warnlist'),kopf=nimm('[data-rk="nr"]'),pos=nimm('[data-act="rp-add"]'),bem=nimm('[data-rk="bemerkung"]'),brief=nimm('[data-rk="brief"],[data-rk^="mahnBrief"]'),pdf=nimm('[data-act="doc-make"]'),teil=nimm('[data-act="teil-add"],[data-act="teil-pdf"]');
  /* Kopf: Kunde, worum es geht, Datum */
  var h='<div class="card"><h2><span>Rechnung <span class="notr">'+esc(reNrMitKennung(re))+'</span></span> '+rePill(re,st)+'</h2>'+
    '<div class="dirk"><span><b>'+esc(k?(kName(k)||kShort(k)):'')+'</b><span class="hint">'+esc(k&&kAddr(k)?kAddr(k):'Adresse fehlt')+'</span></span>'+(k?'<button type="button" class="btn sm" data-act="open-k" data-id="'+esc(k.id)+'">Kunde bearbeiten</button>':'')+'</div>'+
    '<div class="grid" style="margin:0"><label class="fld"><span class="lab">Worum geht es? (freiwillig)</span><input data-ak="titel" value="'+esc(a.titel||'')+'" placeholder="z. B. Gartenpflege Dezember"'+dis+' autocomplete="off"><span class="fhint">Steht im Betreff der Rechnung.</span></label>'+
    '<label class="fld"><span class="lab">Rechnungsdatum</span><input data-rk="datum" type="date" value="'+esc(re.datum||'')+'"'+dis+'><span class="fhint">Ab diesem Datum läuft die Zahlungsfrist von '+st.zahlungsfrist+' Tagen.</span></label></div></div>';
  var rab='';
  if(pos){weg(pos,'[data-act="r-sync"]');var p0=pos.querySelector('h2+p.hint');if(p0)p0.remove();
    var rf=pos.querySelector('[data-rk="rabatt"]'),rg=rf&&rf.closest('.grid');if(rg){rab=rg.outerHTML;rg.remove()}
    var L=pos.querySelectorAll('p.hint');if(L.length)L[L.length-1].remove();
    pos.classList.add('dirpos')}
  var nachVersand=vs>0||done,qrh=[],rest=[];
  if(versand){weg(versand,'[data-act="r-mail"],[data-act="r-keine"]');if(!nachVersand)weg(versand,'.paystate')}
  if(pdf)pdf.classList.add('dirpdf');
  K.forEach(function(x){(x.tagName==='P'&&x.classList.contains('hint')?qrh:rest).push(x)});
  h+=nachVersand?aus(versand):'';h+=aus(offen)+(stf?aus(brief):'')+aus(pos)+aus(pdf)+qrh.map(aus).join('')+(nachVersand?'':aus(versand));
  if(bem){var tx=bem.querySelector('#reBem'),fl=tx&&tx.closest('.fld');if(fl)[].slice.call(fl.children).forEach(function(x){if(x!==tx&&!x.classList.contains('lab')&&!x.classList.contains('fhint'))x.remove()})}
  if(kopf){weg(kopf,'[data-rk="datum"]');var g=kopf.querySelector('[data-rk="geraet"]'),gf=g&&g.closest('.fld');if(gf)gf.remove();
    [].forEach.call(kopf.querySelectorAll('label.fld'),function(x){if(!x.querySelector('input'))x.remove()});
    var kg=kopf.querySelector('.grid');if(kg&&rab){var rd=document.createElement('div');rd.innerHTML=rab;var rl=rd.querySelector('.fld');if(rl){kg.appendChild(rl);rab=''}}}
  h+='<details class="dirmehr" id="dirMehr"'+(DIR.mehr?' open':'')+'><summary>Weitere Angaben<small>Bemerkung, Rabatt, Anzahlung, Brieftext</small></summary>'+aus(kopf)+(rab?'<div class="card">'+rab+'</div>':'')+aus(bem)+(stf?'':aus(brief))+aus(teil)+'</details>';
  h+=rest.map(aus).join('');
  /* wie bei allen Rechnungen: PDF und E-Mail erst mit Name oder Firma */
  if(reOhneName(a)){h=h.replace(/data-act="doc-make" data-typ="rechnung"/g,'data-act="doc-make" data-typ="rechnung" disabled').replace(/data-act="r-mail"/g,'data-act="r-mail" disabled').replace(/data-act="teil-pdf"/g,'data-act="teil-pdf" disabled');
    h='<div class="note warn" style="margin:0 0 12px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center"><span><b>Zahlung auf Rechnung erst mit Namen.</b> <span>Für PDF und E-Mail zuerst beim Kunden Name oder Firma eintragen. Bar oder mit Karte bezahlt? Dann «Als bezahlt markieren».</span></span>'+(k?'<button type="button" class="btn sm" data-act="open-k" data-id="'+esc(k.id)+'">Kunde öffnen</button>':'')+'</div>'+h}
  return h}
var rechSecHTMLV227=rechSecHTML;
rechSecHTML=function(a){if(!istDirekt(a))return rechSecHTMLV227.apply(this,arguments);try{return direktHTML(a)}catch(e){console.error(e);return rechSecHTMLV227.apply(this,arguments)}};
document.addEventListener('toggle',function(ev){if(ev.target&&ev.target.id==='dirMehr')DIR.mehr=!!ev.target.open},true);

/* ---------- Dokument: eine Rechnung, eine Nummer, passender Text ---------- */
function direktBereit(a){var re=ensureRechnung(a),P=re.positionen||[],gut=P.filter(function(p){return !dirZeileLeer(p)});
  if(!gut.length){toast('Bitte zuerst eine Position eintragen.');return false}
  if(gut.some(function(p){return !String(p.text||'').trim()})){toast('Bitte bei jeder Position eine Beschreibung eintragen.');return false}
  if(gut.length!==P.length){re.positionen=gut;touch(a)}
  try{var l=gut[gut.length-1];lsSet('servicemappe.direktPos',JSON.stringify({e:l.einheit||'',m:mwOf(l)}))}catch(e){}
  return true}
var docCreateV227=docCreate;docCreate=function(a,typ){if(typ==='rechnung'&&istDirekt(a)&&!direktBereit(a))return Promise.resolve(null);return docCreateV227.apply(this,arguments)};
var docMailDialogV227=docMailDialog;docMailDialog=function(a,kind){if(kind==='rechnung'&&istDirekt(a)&&!direktBereit(a))return Promise.resolve();return docMailDialogV227.apply(this,arguments)};
var reKennungV227=reKennung;reKennung=function(re){return re&&re.direkt?'':reKennungV227.apply(this,arguments)};
var reSplitNoetigV227=reSplitNoetig;reSplitNoetig=function(snap){return snap&&snap.rechnung&&snap.rechnung.direkt?false:reSplitNoetigV227.apply(this,arguments)};
var reNrListeV227=reNrListe;reNrListe=function(a,re){return re&&re.direkt?[String(re.nr||'')]:reNrListeV227.apply(this,arguments)};
var reWasV227=reWas;reWas=function(a){return istDirekt(a)&&String(a.titel||'').trim()?String(a.titel).trim():reWasV227.apply(this,arguments)};
var briefDatenV227=briefDaten;
briefDaten=function(a,re,t,st){var r=briefDatenV227.apply(this,arguments);if(!briefNeutral(a)||(re&&re.betreff))return r;
  var ti=String(a.titel||'').trim();r.betreff=(aLang(a)==='en'?'Invoice ':t_('Rechnung '))+reNrMitKennung(re)+(ti?' · '+ti:'');return r};
function satzFix(s){try{s=hrSatzFix(s)}catch(e){}try{s=trSatzFix(s)}catch(e){}return s}
var briefVorschlagV227=briefVorschlag;
briefVorschlag=function(a,re,t,st){if(!briefNeutral(a)){var r=briefVorschlagV227.apply(this,arguments);return a&&a.vertragId?satzFix(r):r}
  var k=kundeOf(a),en=aLang(a)==='en',qr=st.iban&&QRB.ibanValid(st.iban),p=[anredeZeile(k,DOCLG)+','],bis=fmtDate(faelligISO(re,st));
  if(en){p.push('Thank you very much for your order and for the trust you place in us.');
    p.push('For our services we invoice you CHF '+chf(t.total)+'. You will find the details on the following page'+(qr?', and the payment part with QR code at the bottom of the page':'')+'.'+(t.offen?' We will invoice individual items separately once the prices are confirmed.':''));
    p.push('Thank you for your payment by '+bis+'.');p.push('Once again, thank you for choosing us.')}
  else{p.push(t_('herzlichen Dank für Ihren Auftrag und das Vertrauen, das Sie uns entgegenbringen.'));
    p.push(t_('Für unsere Leistungen')+t_(' erlauben wir uns, Ihnen CHF ')+chf(t.total)+t_(' in Rechnung zu stellen. Die Einzelheiten finden Sie auf der folgenden Seite')+(qr?t_(', den Zahlteil mit QR-Code am Seitenende'):'')+'.'+(t.offen?t_(' Einzelne Positionen stellen wir separat in Rechnung, sobald die Preise feststehen.'):''));
    p.push(t_('Für Ihre Zahlung bis zum ')+bis+t_(' danken wir Ihnen.'));
    p.push(t_('Nochmals herzlichen Dank, dass Sie sich für uns entschieden haben.'))}
  return satzFix(p.join('\n\n'))};
/* E-Mail zur Rechnung: ohne Titel kein «für …» */
var rechnungMailTextV227=rechnungMailText;
rechnungMailText=function(a,stf){if(stf||!briefNeutral(a))return rechnungMailTextV227.apply(this,arguments);
  settings();var k=kundeOf(a),re=ensureRechnung(a),st=settings(),t=totals(re),qr=st.iban&&QRB.ibanValid(st.iban),en=aLang(a)==='en',ti=String(a.titel||'').trim(),bis=fmtDate(faelligISO(re,st)),L=[anredeZeile(k,DOCLG)+',',''];
  if(en){L.push('Thank you very much for your order and for the trust you place in us. Please find attached our '+reNrWort(a,re,true)+(ti?' for '+ti:'')+' (CHF '+chf(t.total)+')'+(qr?'; the payment part with QR code is included in the PDF':'')+'.','');
    L.push('Thank you for your payment by '+bis+'.','','If you have any questions about the invoice, we are happy to help.','','Kind regards','')}
  else{L.push(t_('herzlichen Dank für Ihren Auftrag und das Vertrauen, das Sie uns entgegenbringen.')+t_(' Im Anhang finden Sie unsere ')+reNrWort(a,re,false)+(ti?t_(' für ')+ti:'')+t_(' über ')+t_('CHF ')+chf(t.total)+(qr?t_(', den Zahlteil mit QR-Code finden Sie im PDF'):'')+'.','');
    L.push(t_('Für Ihre Zahlung bis zum ')+bis+t_(' danken wir Ihnen.'),'',t_('Haben Sie Fragen zur Rechnung? Wir sind gerne für Sie da.'),'',t_('Freundliche Grüsse'),'')}
  L.push.apply(L,mailSignatur());return satzFix(L.join('\n'))};

