/* ⟪Baustein geld240⟫ */
/* ===== 2.40: Ein Betrag, eine Rechenstelle =====
   Woher die Rechenfehler kamen: Dieselbe Grösse wurde an vielen Stellen je für sich ausgerechnet.
   - «Offen» war an einem Ort das Total, am andern das Total minus Anzahlung, am dritten zusätzlich minus Teilrechnungen.
   - Die Vorauszahlung rechnete ihre Prozente bei jedem Anzeigen neu vom heutigen Stand des Auftrags.
   - Summen hingen vom MWST-Satz ab, der gerade in den Einstellungen steht, auch bei Rechnungen, die längst beim Kunden sind.
   - Ein Preis als Text («19,90») zählte in der Zeile, aber nicht in der Summe.
   Jetzt gilt: totals() rechnet eine Rechnung immer mit ihren eigenen Angaben; reGeld(a) sagt, was offen ist; alle Anzeigen lesen von dort. */

/* --- 1. Zahlen als Zahlen --- */
function geldPos(pos){var neu=null;(pos||[]).forEach(function(p,i){
  if(p&&(typeof p.preis==='string'||typeof p.menge==='string')){if(!neu)neu=pos.slice();var q={},k;for(k in p)q[k]=p[k];
    if(typeof q.preis==='string')q.preis=num(q.preis);if(typeof q.menge==='string')q.menge=num(q.menge);neu[i]=q}});return neu||pos}

/* --- 2. Zu welcher Rechnung gehört welcher Auftrag (für das Muster nach einem Umzug) --- */
var RE_A=new WeakMap(),RE_NR=new Map(),RE_VER=0,RE_SCAN=-1;
function reMerk(x){try{if(!x||x.kind!=='auftrag')return;var re=x.rechnung;if(re&&typeof re==='object'){RE_A.set(re,x.id);if(re.nr)RE_NR.set(String(re.nr),x.id)}
  (x.rechnungStorniert||[]).forEach(function(s){if(s&&typeof s==='object'){RE_A.set(s,x.id);if(s.nr)RE_NR.set(String(s.nr),x.id)}})}catch(e){}}
/* Jeder Datensatz, der in den Bestand kommt (laden, abgleichen, neu anlegen), trägt seine Rechnung sofort ein.
   Vorher suchte die App höchstens alle 0,4 Sekunden neu: eine Rechnung, die dazwischen entstand, rechnete kurz mit dem falschen Muster. */
(function(){try{var M=Store.cases,setz=M.set,weg=M.delete,leer=M.clear;
  M.set=function(id,r){RE_VER++;reMerk(r);return setz.call(M,id,r)};
  M.delete=function(id){RE_VER++;return weg.call(M,id)};
  M.clear=function(){RE_VER++;RE_NR=new Map();return leer.call(M)}}catch(e){console.warn('reMerk',e)}})();
function reAuftragVon(re){if(!re||typeof re!=='object'||!re.nr)return null;
  var id=RE_A.get(re),a=id?rec(id):null;if(a&&!a.deleted)return a;
  if(RE_SCAN!==RE_VER){RE_SCAN=RE_VER;RE_NR=new Map();try{recs('auftrag').forEach(reMerk)}catch(e){}
    id=RE_A.get(re);a=id?rec(id):null;if(a&&!a.deleted)return a}
  id=RE_NR.get(String(re.nr));a=id?rec(id):null;return a&&!a.deleted?a:null}   /* Kopie einer Rechnung: über die Nummer */
var musterListeV240=musterListe,MUSL={v:null,at:0};
musterListe=function(){var n=Date.now();if(!MUSL.v||n-MUSL.at>1500){MUSL.v=musterListeV240();MUSL.at=n}return MUSL.v};
function musterGibt(){try{return musterListe().length>0}catch(e){return false}}

/* --- 3. Eine Rechnung rechnet mit ihren eigenen Angaben ---
   Geht eine Rechnung hinaus, bekommt jede Position den Satz, mit dem sie gedruckt wurde (p.vs). Ändert die Firma später ihren
   Satz, bleiben Total, MWST, offener Betrag, Buchung und MWST-Abrechnung dieser Rechnung, wie sie auf dem Papier stehen.
   Vorher rechnete die App alte Rechnungen still mit dem neuen Satz nach. */
var totalsV240=totals;
totals=function(re,rateOv){
  if(re&&Array.isArray(re.positionen)){var gp=geldPos(re.positionen);if(gp!==re.positionen){var q={},k;for(k in re)q[k]=re[k];q.positionen=gp;re=q}}
  if((MUSX==null||SICHT_IN)&&re&&re.nr&&musterGibt()){var a=reAuftragVon(re);if(a){var self=this;return mitMuster(a,function(){return totalsV240.call(self,re,rateOv)})}}
  return totalsV240.call(this,re,rateOv)};
function reSatzFest(a){try{var re=a&&a.rechnung;if(!re||!Array.isArray(re.positionen)||!re.positionen.length)return false;
  var raus=re.lastExportAt||re.firstExportAt||0,draussen=!!(raus||reVersandt(re)>0||reBezahlt(re));if(!draussen)return false;
  if(re.satzAt&&re.satzAt>=raus)return false;
  var satz=null;if(!re.satzAt){var d=(a.docs||[]).filter(function(x){return x&&x.typ==='rechnung'&&x.snap&&x.snap.settings&&x.snap.settings.mwst!=null}).sort(function(x,y){return (x.at||0)-(y.at||0)})[0];if(d)satz=+d.snap.settings.mwst||0}
  if(satz==null)satz=mitMuster(a,function(){return mwRate()});
  re.positionen.forEach(function(p){if(p&&mwNum(p.vs)==null)p.vs=satz});re.satzAt=Math.max(raus,1);return true}catch(e){console.warn(e);return false}}
/* Einmal beim Öffnen: Rechnungen, die schon draussen sind */
function reSatzNachziehen(){var n=0;if(typeof isAdmin!=='function'||!isAdmin())return 0;   /* wie die anderen Nachträge: nur ein Gerät schreibt, die übrigen bekommen es beim Abgleich */
  try{recs('auftrag').forEach(function(a){if(a&&a.rechnung&&!a.rechnung.satzAt&&reSatzFest(a)){touchV240(a,{meta:true,keepStatus:true});n++}
  try{var v=a&&a.vz;if(v&&v.sollFix==null&&(+v.pct>0)&&(v.zahlungen||[]).length){if(vzRechnungDraussen(a)){v.sollFix=vzBezahlt(a);v.sollPct=+v.pct;v.sollBasis=null}else vzFest(a);touchV240(a,{meta:true,keepStatus:true})}}catch(e){}})}catch(e){console.warn(e)}return n}
if(typeof afterUnlock==='function'){var afterUnlockV240=afterUnlock;afterUnlock=async function(){var r=await afterUnlockV240.apply(this,arguments);try{setTimeout(function(){try{musterHeilen()}catch(e){}try{reSatzNachziehen()}catch(e){}},3500)}catch(e){}return r}}
var touchV240=touch;
touch=function(r,opts){try{if(r&&r.kind==='muster'){MUSL.v=null;try{MUS_C.L=null;MUS_V.t=0}catch(e2){}}
  if(r&&r.kind==='auftrag'){RE_VER++;reMerk(r);if(r.rechnung)reSatzFest(r);if(r.vz&&(r.vz.zahlungen||[]).length)vzFest(r)}}catch(e){}
  return touchV240.apply(this,arguments)};

if(typeof ensureRechnung==='function'){var ensureRechnungV240=ensureRechnung;
  ensureRechnung=function(a){var re=ensureRechnungV240.apply(this,arguments);try{if(a&&a.id&&re&&typeof re==='object'){RE_A.set(re,a.id);if(re.nr)RE_NR.set(String(re.nr),a.id)}}catch(e){}return re}}
/* Ein Teil der Rechnung (nur Arbeit, nur Material) rechnet mit dem Muster seiner Rechnung */
var zrTotalV240=zrTotal;
zrTotal=function(re,k){if((MUSX==null||SICHT_IN)&&re&&musterGibt()){var a=reAuftragVon(re);if(a){var self=this,arg=arguments;return mitMuster(a,function(){return zrTotalV240.apply(self,arg)})}}
  return zrTotalV240.apply(this,arguments)};

/* --- 3b. Umzug: Das alte Muster kennt seine Währung ---
   Viele Firmen haben ihre Währung nie in den Firmenangaben gespeichert (sie stammt vom ersten Start auf dem Gerät). Das Muster, das der
   Umzug für die alten Aufträge anlegt, hatte dann keine Währung: Alte Aufträge rechneten je nach Gerät und Augenblick mit der alten oder
   der neuen (Rundung auf 5 Rappen an oder aus, falsches Währungszeichen). Jetzt schreibt der Umzug Währung und Land ins Muster. */
function musterWaehrungAlt(m){var c='';
  try{recs('auftrag').some(function(a){if(a.deleted||musterOf(a)!==m)return false;return (a.docs||[]).some(function(d){var x=d&&d.snap&&d.snap.cur;if(x&&/^[A-Z]{3}$/.test(x)){c=x;return true}return false})})}catch(e){}
  return c||lsGet('davidsapp.waehrung')||'CHF'}
function musterHeilen(){var n=0;try{if(typeof isAdmin!=='function'||!isAdmin())return 0;
  musterListeV240().forEach(function(m){if(!m||!m.s)return;var ch=false;
    if(!m.s.waehrung){MUSL.v=null;m.s.waehrung=musterWaehrungAlt(m);ch=true}
    if(!m.s.land){m.s.land=landOf(m.s);ch=true}
    if(ch){touch(m,{now:true,meta:true});n++}});
  var s=settingsVorMus();if(musterListeV240().length&&!s.waehrung){s.waehrung=lsGet('davidsapp.waehrung')||'CHF';saveSettings(s);try{CURC.v=null}catch(e){}}}catch(e){console.warn('musterHeilen',e)}return n}
var umzugDurchfuehrenV240=umzugDurchfuehren;
umzugDurchfuehren=function(opt){var cur='CHF',land='CH';try{cur=mitMuster(null,function(){return CUR()})||'CHF';land=landOf(settingsVorMus())}catch(e){}
  try{if(opt&&opt.neu){if(!opt.neu.waehrung)opt.neu.waehrung=cur;if(!opt.neu.land)opt.neu.land=land}}catch(e){}
  try{var s0=settingsVorMus();if(!s0.waehrung){s0.waehrung=cur;saveSettings(s0)}}catch(e){}
  var mu=umzugDurchfuehrenV240.apply(this,arguments);
  try{var ch=false;if(mu&&mu.s){if(!mu.s.waehrung){mu.s.waehrung=cur;ch=true}if(!mu.s.land){mu.s.land=land;ch=true}if(ch)touch(mu,{now:true,meta:true})}
    MUSL.v=null;MUS_C.L=null;MUS_V.t=0;CURC.v=null;ZSC.v=null;W_FD={}}catch(e){}
  return mu};
/* Ohne Muster-Währung gilt nie der Zwischenspeicher der heutigen Währung */
var CURV240=CUR;
CUR=function(){var id=null;try{id=musAkt()}catch(e){}if(id){var ms=musterSettings(id);if(ms&&!ms.waehrung)return lsGet('davidsapp.waehrung')||'CHF'}return CURV240.apply(this,arguments)};

/* --- 4. Was der Kunde noch schuldet --- */
var reOffenBetragV240=reOffenBetrag;
reOffenBetrag=function(a){try{return mitMuster(a,function(){return reOffenBetragV240(a)})}catch(e){return 0}};
/* total: was die Rechnung sagt · offen: was der Kunde für diesen Auftrag noch schuldet (mit offenen Teilrechnungen)
   zahlbar: der Betrag auf dem Zahlteil dieser Rechnung · weg: total minus offen */
function reGeld(a){var re=a&&a.rechnung,o={hat:false,total:0,offen:0,weg:0,zahlbar:0,bezahlt:false,split:false,teile:0};
  if(!re||!Array.isArray(re.positionen)||!re.positionen.length)return o;o.hat=true;
  try{mitMuster(a,function(){var t=totals(re);o.split=!!(typeof mahnSplit==='function'&&mahnSplit(a,re));
    o.total=o.split?r2(zrTotal(re,'d')+zrTotal(re,'p')):(+t.total||0);o.bezahlt=!!reBezahlt(re);
    o.offen=o.bezahlt?0:reOffenBetragV240(a);o.weg=r2(Math.max(0,o.total-o.offen));o.teile=teilrechnungen(a).length;
    o.zahlbar=o.bezahlt?0:(o.split?o.offen:Math.max(0,r2(o.total-(+re.anzahlung||0)-teilSumme(a))));
    /* 2.41 «draussen»: was dem Kunden schon in Rechnung gestellt und noch nicht bezahlt ist. Vor der Schlussrechnung sind das die offenen Teilrechnungen. */
    o.draussen=o.bezahlt?0:(reVersandt(re)>0?o.offen:trOffen(a))})}catch(e){console.warn(e)}
  return o}
function trOffen(a){try{var re=a&&a.rechnung;if(!re||reBezahlt(re))return 0;return r2(teilrechnungen(a).reduce(function(s,x){return s+(x&&!x.bezahltAm?(+x.betrag||0):0)},0))}catch(e){return 0}}
/* Betrag in Listen: offen, und das Total daneben, wenn schon etwas bezahlt ist */
/* Deckt eine Anzahlung die ganze verschickte Rechnung, trägt die App «bezahlt» ein paar Sekunden später selber ein (reGedecktSetzen).
   In diesen Sekunden stand sie in «Heute» und unter «Rechnungen» als «Zahlung offen CHF 0.00». Jetzt zählt sie dort sofort nicht mehr. */
function reGleichBezahlt(a){try{var re=a&&a.rechnung;return !!(re&&!re.anzBez&&a.art!=='verkauf'&&!a.probe&&!reStufe(re)&&reGedeckt(a))}catch(e){return false}}   /* anzBez: von Hand wieder auf «offen» gestellt, das bleibt sichtbar */
/* tbHeilen zog bisher nur nach, was eine Anzahlung ganz deckt. Dasselbe gilt, wenn bezahlte Teilrechnungen alles decken oder die
   Rechnung auf 0.00 steht: Was nichts mehr offen hat, ist bezahlt, egal auf welchem Weg es dazu kam (Knopf, Bank-Datei, Abgleich). */
var tbHeilenV240=tbHeilen;
tbHeilen=function(){var n=tbHeilenV240.apply(this,arguments)||0;
  try{if(typeof isAdmin==='function'&&isAdmin())recs('auftrag').forEach(function(a){try{var re=a.rechnung;
    if(!re||reBezahlt(re)||!(reVersandt(re)>0)||!reGleichBezahlt(a))return;
    if(reGedecktSetzen(a)){touch(a,{now:true,meta:true});n++}}catch(e){console.warn('gedeckt240',e)}})}catch(e){}
  return n};
function reOffenPill(a){var g=reGeld(a);
  try{if(g.hat&&!g.bezahlt&&!(reVersandt(a.rechnung)>0)&&g.draussen>0.004)return '<span class="pill"><span style="margin-right:.35em">Teilrechnung</span><span class="notr">CHF '+chf(g.draussen)+'</span></span>'}catch(e){}
  if(g.weg>0.004&&g.offen>0.004)return '<span class="pill"><span style="margin-right:.35em">Noch offen</span><span class="notr">CHF '+chf(g.offen)+'</span></span><span class="pill" style="opacity:.72"><span style="margin-right:.35em">Total</span><span class="notr">CHF '+chf(g.total)+'</span></span>';
  return '<span class="pill">CHF '+chf(g.offen>0.004?g.offen:g.total)+'</span>'}
/* Zeilen unter dem Total: was schon bezahlt ist und was bleibt */
function reAbzugHTML(a,gross){try{var g=reGeld(a);if(!g.hat||!(g.weg>0.004))return '';var c=gross?' class="big"':'';
  return '<span>Eingegangen</span><b>– CHF '+chf(g.weg)+'</b><span'+c+'>Noch offen</span><b'+c+'>CHF '+chf(g.offen)+'</b>'}catch(e){return ''}}
/* Satz für Brief und E-Mail der Rechnung */
function reAbzugSatz(a,en){try{var g=reGeld(a);if(!g.hat||g.split||g.bezahlt||!(g.zahlbar>0.004)||!(g.total-g.zahlbar>0.004))return '';
  var schon=g.teile?'':(en?'Already paid: CHF ':t_('Bereits bezahlt')+': CHF ')+chf(r2(g.total-g.zahlbar))+'. ';
  return schon+(en?'Balance due: CHF ':t_('Restbetrag')+': CHF ')+chf(g.zahlbar)+'.'}catch(e){return ''}}
/* Getrennte Rechnung: Das Ganze ist die Summe der zwei Teile (jeder Teil rundet für sich auf 5 Rappen) */
function reTotAnz(a,t){try{var g=reGeld(a);if(g.split&&Math.abs(g.total-(+t.total||0))>0.004){var q={},k;for(k in t)q[k]=t[k];q.total=g.total;q.rundung=r2(g.total-(+t.totalRaw||0));try{Object.defineProperty(q,'k',{value:t.k,configurable:true,enumerable:false})}catch(e){}return q}}catch(e){}return t}
function reEurRest(a,t){try{var g=reGeld(a);if(g.hat&&!g.bezahlt)return g.zahlbar}catch(e){}return Math.max(0,r2((+t.total||0)-(+(a&&a.rechnung&&a.rechnung.anzahlung)||0)))}
function reBetragImText(txt,a,t,en){   /* Brief oder E-Mail: getrennte Rechnung nennt die Summe der zwei Teile; nach dem Betrag folgt, was schon bezahlt ist */
  try{var g=reGeld(a),alt='CHF '+chf((t&&+t.total)||0),s=String(txt||'');
    if(g.split){var was=(g.offen>0.004&&!g.bezahlt)?g.offen:g.total;if(Math.abs(was-((t&&+t.total)||0))>0.004){s=s.split(alt).join('CHF '+chf(was));alt='CHF '+chf(was)}}
    var satz=reAbzugSatz(a,en);if(!satz||s.indexOf(satz)>=0)return s;
    var L=s.split('\n'),i=-1;L.forEach(function(z,k){if(i<0&&z.indexOf(alt)>=0)i=k});
    if(i>=0)L[i]=L[i].replace(/\s+$/,'')+' '+satz;else L.splice(Math.max(1,L.length-2),0,satz,'');
    return L.join('\n')}catch(e){return txt}}
var briefVorschlagV240=briefVorschlag;
briefVorschlag=function(a,re,t,st){var txt=briefVorschlagV240.apply(this,arguments);try{if(a&&re&&a.rechnung===re)return reBetragImText(txt,a,t,aLang(a)==='en')}catch(e){}return txt};
var rechnungMailTextV240=rechnungMailText;
rechnungMailText=function(a,stf){var txt=rechnungMailTextV240.apply(this,arguments);try{if(!stf&&a&&a.rechnung)return reBetragImText(txt,a,mitMuster(a,function(){return totals(a.rechnung)}),aLang(a)==='en')}catch(e){}return txt};

/* --- 5. Vorauszahlung: Was vereinbart ist, bleibt stehen ---
   Bisher: 50 % wurden bei jedem Anzeigen neu vom heutigen Auftrag gerechnet. Kam nach der Zahlung noch Arbeit dazu,
   meldete die Karte «Noch offen», und die Bank-Zuordnung wartete auf eine Zahlung, die niemand schuldet. */
var vzSollV240=vzSoll;
vzSoll=function(a){var v=vzOf(a);if(v&&v.sollFix!=null&&(+v.sollPct||0)===(+v.pct||0))return +v.sollFix||0;return vzSollV240.apply(this,arguments)};
function vzFest(a){try{var v=vzOf(a);if(!v||!(+v.pct>0))return false;if(v.sollFix!=null&&(+v.sollPct||0)===(+v.pct||0))return false;
  var s=vzSollV240(a);if(!(s>0))return false;v.sollFix=s;v.sollPct=+v.pct;v.sollBasis=vzBasisTotal(a);return true}catch(e){return false}}
function vzRechnungDraussen(a){try{var re=a&&a.rechnung;return !!(re&&(re.firstExportAt||reVersandt(re)>0||reBezahlt(re)))}catch(e){return false}}
var vzOffenV240=vzOffen;
vzOffen=function(a){if(vzRechnungDraussen(a))return 0;return vzOffenV240.apply(this,arguments)};
var vzBasisTotalV240=vzBasisTotal;
vzBasisTotal=function(a){var v=vzOf(a);if(v&&v.sollFix!=null&&v.sollBasis!=null&&(+v.sollPct||0)===(+v.pct||0))return +v.sollBasis||0;return vzBasisTotalV240.apply(this,arguments)};
var makeDocV240=makeDoc;
makeDoc=function(a,typ,e,opt){try{if(typ==='vz'&&a)vzFest(a)}catch(x){}return makeDocV240.apply(this,arguments)};
/* Karte «Vorauszahlung»: verständlicher Hinweis, Name statt «Admin», nach der Schlussrechnung nur noch, was eingegangen ist */
var vzCardHTMLV240=vzCardHTML;
vzCardHTML=function(a){var h=vzCardHTMLV240.apply(this,arguments);if(!h)return h;
  try{var v=vzOf(a)||{},zs=v.zahlungen||[],neu='Der Kunde zahlt einen Teil oder alles im Voraus. Die Schlussrechnung zieht es ab.';
    h=h.replace('Üblich vor der Ausführung und bei Bestellungen über CHF 500. Keine Genehmigung nötig.',neu).replace('Bestellung bis CHF 500: auf Rechnung möglich, keine Vorauszahlung nötig.',neu).replace('data-act="vz-gez">'+I.pdf+'GEZ</button>','data-act="vz-gez">'+I.pdf+'PDF</button>');
    zs.forEach(function(z){if(z.von){var n=anzeigeName(null,z.von);if(n&&n!==z.von)h=h.split(' · '+esc(z.von)+'</b>').join(' · '+esc(n)+'</b>')}});
    if(vzRechnungDraussen(a)){if(!zs.length)return '';
      h=h.replace(/<div class="seg">[\s\S]*?<\/div>/,'').replace(/<div class="vksum">[\s\S]*?<\/div><\/div>/,'').replace(/<div class="note warn"[^>]*>Noch kein Betrag[^<]*<\/div>/,'')
         .replace(/<p class="fhint" style="margin:6px 0 10px">[^<]*<\/p>/,'<p class="fhint" style="margin:6px 0 10px">In der Schlussrechnung abgezogen.</p>').replace(/ data-act="vz-zdel"/g,' data-act="vz-zdel" disabled')}
  }catch(e){console.warn(e)}return h};

/* --- 6. Nach einem Umzug: jede Rechnung in ihrem Muster rechnen (Währung, Rundung, Satz) --- */
['zrEintraege','mahnGesamt','mahnTeile','buTeile','mwdTeile','vzBasis'].forEach(function(fn){try{var alt=window[fn];if(typeof alt!=='function')return;
  window[fn]=function(a){if(MUSX!=null||!a||a.kind!=='auftrag'||!musterGibt())return alt.apply(this,arguments);var self=this,args=arguments;return mitMuster(a,function(){return alt.apply(self,args)})}}catch(e){}});

/* --- 7. Zeilen so zeigen, wie sie eingegeben sind; von der Summe der Zeilen exakt zum Total ---
   Bisher: Ware mit Preis inkl. MWST wurde je Zeile auf netto umgerechnet (abgerundet), die Summe darunter aber aus dem
   Bruttototal gerechnet. Die Zeilen ergaben darum nicht die Summe (z. B. 243.26 gegen 243.30). Jetzt steht jede Zeile mit dem
   Preis da, der eingegeben ist; MWST kommt nur dort dazu, wo exkl. MWST erfasst wurde. Total, MWST und Zahlteil sind dieselben.
   Dokumente von früher behalten ihr Aussehen (Merkmal snap.zl). */
var ZLN=1;
function zAnz(p,rate){var c=posCalc(p,rate);if(!p||p.unbekannt)return {m:c.m,unit:0,amt:0};
  if(c.m==='leist')return {m:c.m,unit:r2(num(p.preis)),amt:c.amt};
  if(c.m==='exkl')return {m:c.m,unit:c.unit,amt:c.net};
  if(c.rg===2)return {m:c.m,unit:r2(num(p.preis)),amt:c.amt};   /* 2.41: Menge mal Preis, genau */
  var q={},k;for(k in p)q[k]=p[k];if(typeof q.preis==='string')q.preis=num(q.preis);if(typeof q.menge==='string')q.menge=num(q.menge);
  var pr=REGEL;REGEL=1;try{return {m:c.m,unit:r2(num(p.preis)),amt:totalsV240({positionen:[q],rabatt:0},rate).totalRaw}}finally{REGEL=pr}}
function geldKette(re,rateOv,t){t=t||totals(re,rateOv);var rg=(t&&t.rg)||REGEL||2,vor=REGEL;REGEL=rg;try{return geldKetteR(re,rateOv,t,rg)}finally{REGEL=vor}}
function geldKetteR(re,rateOv,t,rg){var base=t.rate,pos=geldPos((re&&re.positionen)||[]).filter(function(p){return p&&!p.unbekannt});
  var S=0,nNet=0,nBru=0,G={},keys=[];
  pos.forEach(function(p){var z=zAnz(p,base);S+=z.amt;if(z.m==='exkl')nNet++;else nBru++;var r=mwVs(p,base);if(!G[r]){G[r]=[];keys.push(r)}G[r].push(p)});
  keys.sort(function(x,y){return y-x});
  var sub=function(L,r,auf){return totalsV240({positionen:L,rabatt:re.rabatt,aufschlagAn:auf?!!re.aufschlagAn:false,aufschlagPct:auf?re.aufschlagPct:0},r)};
  var B=0,N=0,A=0,V=[];
  keys.forEach(function(r){var L=G[r],tr=sub(L,r,true),bru=L.filter(function(p){return mwOf(p)!=='exkl'}),net=L.filter(function(p){return mwOf(p)==='exkl'});
    var n=net.length?sub(net,r,false).exkl:0,a=+tr.aufschlag||0,b,v;
    if(rg===2){v=(n+a)>0.004?totalsV240({positionen:[{text:'·',menge:1,preis:r2(n+a),mw:'exkl'}],rabatt:0},r).mwst:0;b=r2(tr.totalRaw-n-a-v)}   /* 2.41: MWST = Satz vom gezeigten Betrag */
    else{b=bru.length?sub(bru,r,false).totalRaw:0;v=r2(tr.totalRaw-b-n-a)}
    B+=b;N+=n;A+=a;if(net.length||a>0.004||Math.abs(v)>0.004)V.push({rate:+r,n:r2(n),a:r2(a),v:v})});
  var rabArb=+t.rabArb||0;
  return {S:r2(S),rabArb:r2(rabArb),R:r2(S-rabArb-B-N),B:r2(B),N:r2(N),A:r2(A),V:V,nNet:nNet,nBru:nBru,gemischt:nNet>0&&nBru>0}}
/* die Kette hängt an jedem Ergebnis von totals(); gerechnet wird sie erst, wenn eine Anzeige sie braucht */
var totalsV240k=totals;
totals=function(re,rateOv){var t=totalsV240k.apply(this,arguments);
  try{if(t&&re&&Array.isArray(re.positionen)){var mx=MUSX;Object.defineProperty(t,'k',{configurable:true,enumerable:false,get:function(){var p=MUSX,k;MUSX=mx;try{k=geldKette(re,rateOv,t)}finally{MUSX=p}Object.defineProperty(t,'k',{value:k,configurable:true,enumerable:false});return k}})}}catch(e){}
  return t};
function pdfCalcNeu(w,pos,t,o){
  o=o||{};var EN=w.EN,F=w.F,L=w.L,R=w.R,cx=[L,L+22,R-180,R-118],rate=t.rate;
  var EL=!!w.FS,RS=EL?w.RS:9,RL=EL?13:12,DS=EL?8.6:7.8,DL=EL?10.8:10,PC=EL?w.price:w.ink,UR=R-78;if(EL)cx[1]=L+27;   /* 1.68: Preise gleich gross, Stahlgrau, rechtsbündig */
  var ohne=mwOhneDoc(t),rabGez=false;
  var rows=sortCalc(pos.filter(function(p){return String(p.text||'').trim()||(!p.unbekannt&&Math.abs(num(p.preis)*num(p.menge))>0.004)}));
  var kvr=rows.filter(isKvRow),kvz=kvr.length>1&&Math.abs(kvr.reduce(function(s2,p){return s2+(+p.menge||0)*(+p.preis||0)},0))<0.005;
  if(kvz)rows=rows.filter(function(p){return !isKvRow(p)});
  var prod=rows.filter(function(p){return mwOf(p)!=='leist'}),leis=rows.filter(function(p){return mwOf(p)==='leist'}),no=0;
  var K=geldKette({positionen:pos,rabatt:o.rabatt||0,aufschlagAn:t.aufschlagPct>0,aufschlagPct:t.aufschlagPct},rate,t);
  var sufOf=function(m){if(ohne||!K.gemischt)return '';return m==='exkl'?(EN?' (excl. VAT)':t_(' (exkl. MWST)')):(EN?' (incl. VAT)':t_(' (inkl. MWST)'))};
  function labourBlock(){
    var sumL=function(list){return list.reduce(function(s2,p){return s2+(p.unbekannt?0:posCalc(p,rate).amt)},0)};
    var d=posDisp(leis).map(function(x){return x.p}),i=0;
    while(i<d.length){var p=d[i],g=zGrp(p);
      if(!g){row(p);i++;continue}
      var list=[];while(i<d.length&&zGrp(d[i])===g){list.push(d[i]);i++}
      w.need(Math.max(34,20+rowH(list[0])+(TAIL.get(list[0])||0)));w.y-=4;w.page.drawText(w.clean(EN?'Additional work':t_('Zusätze')),{x:L,y:w.y,size:9.5,font:F.b,color:w.ink});w.y-=16;
      list.forEach(row);w.y-=2;tot(EN?'Subtotal additional work':t_('Zwischentotal Zusätze'),chf(sumL(list)));w.y-=4;labourRabatt();
    }
  }
  function headRow(){if(EL){var hy=w.y;w.label(EN?'No':t_('Pos'),cx[0]+3,hy);w.label(EN?'Description':t_('Beschreibung'),cx[1],hy);w.label(EN?'Qty':t_('Menge'),cx[2],hy);
      w.label(EN?'Price CHF':t_('Preis CHF'),UR,hy,true);w.label(EN?'Amount CHF':t_('Betrag CHF'),R-3,hy,true);w.page.drawLine({start:{x:L,y:hy-5},end:{x:R,y:hy-5},thickness:0.5,color:w.steM});w.y-=19;return}
    w.page.drawRectangle({x:L,y:w.y-4,width:R-L,height:14,color:w.barc});
    [[EN?'No.':t_('Pos.'),cx[0]+3],[EN?'Description':t_('Beschreibung'),cx[1]],[EN?'Qty':t_('Menge'),cx[2]],[EN?'Price CHF':t_('Preis CHF'),cx[3]]].forEach(function(h){w.page.drawText(h[0],{x:h[1],y:w.y,size:7.5,font:F.b,color:w.ink})});
    var bt=EN?'Amount CHF':t_('Betrag CHF');w.page.drawText(bt,{x:R-3-F.b.widthOfTextAtSize(bt,7.5),y:w.y,size:7.5,font:F.b,color:w.ink});w.y-=18}
  function row(p){var c=zAnz(p,rate),isL=c.m==='leist',suf=sufOf(c.m);
    var font=isL?F.i:F.r,ls=pdfWrap(font,w.clean(posTxtL(p.text)+suf),RS,cx[2]-cx[1]-8),dl=p.det?pdfWrap(EL?F.i:F.r,w.clean(String(p.det)),DS,cx[2]-cx[1]-8):[];
    var hoch=ls.length*RL+dl.length*DL+14,lang=hoch>(w.H-40*w.mm-w.bottom)*0.6;w.need(lang?RL*5:hoch+(TAIL.get(p)||0));no++;
    w.page.drawText(String(no),{x:cx[0]+3,y:w.y,size:RS,font:F.r,color:w.ink});
    if(!lang)ls.forEach(function(l,k){w.page.drawText(l,{x:cx[1],y:w.y-k*RL,size:RS,font:font,color:w.ink})});
    var yd=w.y-ls.length*RL-1;if(!lang)dl.forEach(function(l,k){w.page.drawText(l,{x:cx[1],y:yd-k*DL,size:DS,font:EL?F.i:F.r,color:w.grey})});
    (function(){var qt=w.clean(String(r2(+p.menge||0)).replace('.',EN?'.':',')+' '+unitL(p.einheit||'',EN)),qs=RS,ql=(EL?UR-F.r.widthOfTextAtSize(p.unbekannt?'':chf(c.unit),RS):cx[3])-cx[2]-5;while(qs>6&&F.r.widthOfTextAtSize(qt,qs)>ql)qs-=0.25;w.page.drawText(qt,{x:cx[2],y:w.y,size:qs,font:F.r,color:w.ink})})();
    var unit=c.unit,amt=c.amt,at=p.unbekannt?(EN?'Price to follow':t_('Preis folgt')):chf(amt);
    if(!p.unbekannt){var ut=chf(unit);w.page.drawText(ut,{x:EL?UR-F.r.widthOfTextAtSize(ut,RS):cx[3],y:w.y,size:RS,font:F.r,color:PC})}
    w.page.drawText(w.clean(at),{x:R-3-F.r.widthOfTextAtSize(w.clean(at),RS),y:w.y,size:RS,font:F.r,color:p.unbekannt?w.grey:PC});
    if(lang){ls.forEach(function(l,k){if(k)w.need(RL);w.page.drawText(l,{x:cx[1],y:w.y,size:RS,font:font,color:w.ink});w.y-=RL});w.y-=1;dl.forEach(function(l){w.need(DL);w.page.drawText(l,{x:cx[1],y:w.y,size:DS,font:EL?F.i:F.r,color:w.grey});w.y-=DL});w.y-=3}
    else w.y-=ls.length*RL+dl.length*DL+4;
    w.page.drawLine({start:{x:L,y:w.y},end:{x:R,y:w.y},thickness:EL?0.3:0.4,color:w.rule});w.y-=11;if(lang&&TAIL.get(p))w.need(Math.min(TAIL.get(p),300))}
  function tot(l,v,b,it){w.need(18);var f=b?F.b:(it?F.i:F.r),vv=w.clean(v),ts=EL?RS:9.5;if(l)w.page.drawText(w.clean(l),{x:R-260,y:w.y,size:ts,font:f,color:w.ink});w.page.drawText(vv,{x:R-3-f.widthOfTextAtSize(vv,ts),y:w.y,size:ts,font:f,color:PC});w.y-=EL?15.5:15}
  function gapIf(need){if(w.y-12-need>=w.bottom)w.y-=12}
  function labourRabatt(){if(t.rabArb>0.004){rabGez=true;tot((EN?'Discount on labour ':t_('Rabatt auf Arbeit '))+String(t.rabPct).replace('.',DZ())+' %','– '+chf(t.rabArb))}}
  var note=ohne?mwSatzDoc():(EN?'The total includes VAT of '+mwNoteTail(t,true)+'. Amount excluding VAT: CHF '+chf(t.nettoTotal)+'.':t_('Im Total enthaltene MWST ')+mwNoteTail(t)+'.'+t_(' Betrag ohne MWST: CHF ')+chf(t.nettoTotal)+'.');
  /* Die Kette von den Zeilen zum Total: jede Zahl dazwischen steht da */
  var KL=[];
  /* Zwischensumme: immer, wenn nach mehreren Zeilen noch etwas dazukommt oder weggeht (Rabatt, Aufschlag, MWST, Rundung) */
  var kMehr=(K.nNet+K.nBru)>1,kFolgt=K.A>0.004||(!ohne&&K.V.some(function(x){return Math.abs(x.v)>0.004}))||Math.abs(t.rundung||0)>0.001;
  if(K.R>0.004||(kMehr&&kFolgt))KL.push([EN?'Subtotal':t_('Zwischensumme'),chf(r2(K.S-K.rabArb))]);
  if(K.R>0.004)KL.push([(EN?'Discount ':t_('Rabatt '))+rateTxt(o.rabatt||0,EN)+' %','– '+chf(K.R)]);
  if(K.A>0.004){var sufA=ohne?'':(EN?' (excl. VAT)':t_(' (exkl. MWST)')),labA=(EN?'Material surcharge ':t_('Materialaufschlag '))+String(t.aufschlagPct).replace('.',DZ())+' %';labA=labA+sufA;KL.push([labA,chf(K.A)])}
  if(!ohne)K.V.forEach(function(x){var basis=r2(x.n+x.a);   /* die MWST-Zeile nennt, worauf sie gerechnet ist; jede Zahl im Block ist ein Schritt zum Total */
    KL.push([(EN?'VAT ':t_('MWST '))+rateTxt(x.rate,EN)+' %'+(basis>0.004?(EN?' on CHF ':t_(' auf CHF '))+chf(basis):''),chf(x.v)])});
  if(Math.abs(t.rundung||0)>0.001)KL.push([EN?'Rounding':t_('Rundung'),(t.rundung<0?'– ':'')+chf(Math.abs(t.rundung))]);
  /* 1.71: Summenblock bleibt mit der letzten Zeile zusammen – nie eine Total-Zeile allein oben auf einer Seite, nie ein Tabellenkopf ohne Zeilen */
  var TAIL=new Map(),RH=EL?15.5:15,SFn=w.SF||1;
  var nH=function(s){return s?pdfWrap(F.r,w.clean(String(s)),7.8*SFn,R-L).length*10.5:0};
  var offTxt=t.offen?(EN?t.offen+(t.offen===1?' item has':' items have')+' no price yet. The amount will follow and is not included in the total.':t.offen+(t.offen===1?t_(' Position hat'):t_(' Positionen haben'))+t_(' noch keinen Preis. Der Betrag folgt und ist im Total nicht enthalten.')):'';
  /* 1.72: nie zwei kleine graue Hinweise hintereinander – alles in einem Absatz; o.noNote: MWST-Hinweis steht erst beim Gesamttotal */
  var noteAll=[o.noNote?'':note,(t.aufschlag>0.004&&t.aufNote)?t.aufNote:'',offTxt].map(function(s){return String(s||'').trim()}).filter(Boolean).join(' ');
  var noteH=nH(noteAll);
  var endT=12+Math.max(58,RH+2+noteH)+(+o.tailPlus||0),KH=(KL.length+(t.rabArb>0.004?1:0))*RH+(KL.length?6:0);
  var dispL=posDisp(leis).map(function(x){return x.p}),grpT=2+RH+4+(t.rabArb>0.004?RH:0)+3;
  var addT=function(p,h){if(p)TAIL.set(p,(TAIL.get(p)||0)+h)};
  dispL.forEach(function(p,i){var g=zGrp(p);if(g&&(i===dispL.length-1||zGrp(dispL[i+1])!==g))addT(p,grpT)});
  var firstPart=(kvz?kvr:[]).concat(prod),lastP=firstPart[firstPart.length-1],lastL=dispL[dispL.length-1];
  addT(lastL||lastP,KH+endT);
  var rowH=function(p){var isL=mwOf(p)==='leist',suf=sufOf(mwOf(p));
    return pdfWrap(isL?F.i:F.r,w.clean(posTxtL(p.text)+suf),RS,cx[2]-cx[1]-8).length*RL+(p.det?pdfWrap(EL?F.i:F.r,w.clean(String(p.det)),DS,cx[2]-cx[1]-8).length*DL:0)+14};
  var p0=firstPart[0]||dispL[0],infoH=o.info?pdfWrap(F.i,w.clean(o.info),8.5,R-L-30).length*11+15:0;
  var lbN=(!firstPart.length&&dispL.length)?4+Math.min(leis.length*28,180)+60:0;   /* Tabelle beginnt mit Leistungen: Platz wie beim Leistungsblock */
  var need0=p0?19+infoH+Math.max(lbN,4+rowH(p0)+(TAIL.get(p0)||0)+((!firstPart.length&&zGrp(p0))?20:0)):0;
  w.need(Math.max(EL?((prod.length||kvz||o.info)?104:Math.min(leis.length*28,180)+84):70,Math.min(need0,(w.H-40*w.mm-w.bottom)*0.5))+(+o.preH||0));if(o.pre)o.pre();headRow();var prev=w.onNewPage;w.onNewPage=headRow;
  if(o.info){var il=pdfWrap(F.i,w.clean(o.info),8.5,R-L-30);w.need(il.length*11+10);il.forEach(function(l,k){w.page.drawText(l,{x:cx[1],y:w.y-k*11,size:8.5,font:F.i,color:w.grey})});w.y-=il.length*11+4;w.page.drawLine({start:{x:L,y:w.y},end:{x:R,y:w.y},thickness:0.4,color:w.rule});w.y-=11}
  if(kvz)kvr.forEach(row);
  prod.forEach(row);
  if(leis.length){if(prod.length||kvz){w.y-=4;w.need(Math.min(leis.length*28,180)+60)}labourBlock()}
  w.onNewPage=prev;
  if(t.rabArb>0.004&&!rabGez)labourRabatt();
  if(KL.length){w.y-=2;KL.forEach(function(z){tot(z[0],z[1])})}else gapIf(120);
  w.need(58);w.page.drawLine({start:{x:R-260,y:w.y+11},end:{x:R,y:w.y+11},thickness:EL?0.6:0.8,color:EL?w.steD:w.ink});
  tot(o.totalLabel||(EN?'Total':t_('Total')),'CHF '+chf(t.total),true);
  w.y-=2;
  if(noteAll)w.para(noteAll,7.8,{color:w.grey,lh:10.5});
}
var pdfCalcV240=pdfCalc;
pdfCalc=function(){return (ZLN?pdfCalcNeu:pdfCalcV240).apply(this,arguments)};
var makeDocV240z=makeDoc;
makeDoc=function(a,typ){var d=makeDocV240z.apply(this,arguments);try{if(d&&d.snap){d.snap.zl=2;if(typ==='rechnung'&&a&&a.art==='verkauf'&&d.snap.voll===2)d.snap.quittung=1}}catch(e){}return d};
var docBytesV240=docBytes;
docBytes=async function(d){var p=ZLN;ZLN=(d&&d.snap&&d.snap.zl===2)?1:0;try{return await docBytesV240.apply(this,arguments)}finally{ZLN=p}};
/* Summenblock in der App: dieselbe Kette */
var totHTMLV240=totHTML;
totHTML=function(t,o){var k=null;try{k=ZLN&&t?t.k:null}catch(e){}if(!k)return totHTMLV240.apply(this,arguments);
  o=o||{};var ohne=firmaOhneMw()&&mwNull(t),h=o.pre||'';
  if(k.rabArb>0.004)h+='<span>Rabatt auf Arbeit '+String(t.rabPct).replace('.',DZ())+' %</span><b>– '+chf(k.rabArb)+'</b>';
  var kMehr=(k.nNet+k.nBru)>1,kFolgt=k.A>0.004||(!ohne&&k.V.some(function(x){return Math.abs(x.v)>0.004}))||Math.abs(t.rundung||0)>0.001;
  if(k.R>0.004||(kMehr&&kFolgt))h+='<span>Zwischensumme</span><b>'+chf(r2(k.S-k.rabArb))+'</b>';
  if(k.R>0.004)h+='<span>Rabatt</span><b>– '+chf(k.R)+'</b>';
  if(k.A>0.004)h+='<span>Materialaufschlag '+String(t.aufschlagPct).replace('.',DZ())+' %</span><b>'+chf(k.A)+'</b>';
  if(!ohne)k.V.forEach(function(x){h+='<span>MWST '+rateTxt(x.rate)+' % auf Geräte und Material</span><b>'+chf(x.v)+'</b>'});
  if(Math.abs(t.rundung||0)>0.001)h+='<span>Rundung</span><b>'+(t.rundung<0?'– ':'')+chf(Math.abs(t.rundung))+'</b>';
  h+='<span class="big">'+esc(o.label||'Total')+'</span><b class="big">CHF '+chf(t.total)+'</b>';
  if(!ohne)h+=mwHtmlT(t);
  if(t.offen)h+='<span style="color:var(--warn)">Positionen mit offenem Preis (nicht im Total)</span><b style="color:var(--warn)">'+t.offen+'</b>';
  return h+(o.post||'')};
var rowAmtHTMLV240=rowAmtHTML;
rowAmtHTML=function(p){try{if(ZLN&&p&&!p.unbekannt)return chf(zAnz(p).amt)}catch(e){}return rowAmtHTMLV240.apply(this,arguments)};
/* Preisfelder: Beträge mit zwei Stellen und dem Dezimalzeichen für Geld (in der Schweiz der Punkt), wie daneben der Betrag */
function geldFeld(v){if(v==null||v==='')return '';var n=num(v);if(!isFinite(n))return '';
  try{var c=CUR();if(c!=='CHF'&&typeof curFD==='function'&&curFD(c)===0)return String(Math.round(n))}catch(e){}
  var st='d';try{st=zahlStil()}catch(e){}return n.toFixed(2).replace('.',(st==='d'||st==='a')?'.':',')}

/* ===== 2.40: Funde aus dem Alltagstest, Runde 2 ===== */
/* Bestellung und Verkauf: «Wer bezahlt?» und «Kostenvoranschlag?» sind Fragen aus dem Reparatur-Ablauf. Hier ist es immer «Rechnung». */
function abrAuto(r){try{if(r&&r.kind==='auftrag'&&(r.art==='bestellung'||r.art==='verkauf')&&!(r.abr&&r.abr.gewaehlt)){var o={},k;for(k in (r.abr||{}))o[k]=r.abr[k];o.art=o.art||'rechnung';o.gewaehlt=true;if(!o.kvEnt)o.kvEnt='nein';o.at=o.at||Date.now();r.abr=o;return true}}catch(e){}return false}
var touchV240b=touch;
touch=function(r,opts){try{abrAuto(r)}catch(e){}return touchV240b.apply(this,arguments)};
/* Nach dem Versand ganz gedeckt (Anzahlung nachgetragen): gilt als bezahlt, sobald das Tippen fertig ist; bisher erst beim nächsten Start */
var touchV240c=touch;
touch=function(r,opts){var x=touchV240c.apply(this,arguments);
  try{var re=r&&r.kind==='auftrag'&&r.rechnung;if(re&&!re.anzBez&&!reBezahlt(re)&&reVersandt(re)>0&&(+re.anzahlung>0||(re.teilBezahlt&&(re.teilBezahlt.d||re.teilBezahlt.p))||(Array.isArray(r.teilrechnungen)&&r.teilrechnungen.length))&&typeof tbBald==='function')tbBald(8000)}catch(e){}
  return x};
/* Betrag in Brief und E-Mail der Mahnung: dieselbe Rechenstelle wie die Listen (getrennte Rechnung: Summe der offenen Teile) */
var mahnBetragTextV240=mahnBetragText;
mahnBetragText=function(a,re,t,en){try{if(a&&re&&a.rechnung===re){var g=reGeld(a);if(g.hat&&!g.bezahlt){
    if(g.split)return 'CHF '+chf(g.offen);
    if(g.total-g.zahlbar>0.004)return (en?'the remaining balance of CHF ':t_('den Restbetrag von CHF '))+chf(g.zahlbar);
    return 'CHF '+chf(g.total)}}}catch(e){}
  return mahnBetragTextV240.apply(this,arguments)};

/* Jeder Kunde bekommt eine Kunden-Nr., auch wenn er aus einer Liste, vom Handy, von der Webseite oder aus einer E-Mail kommt */
var newRecV240=newRec;
newRec=function(kind,o){try{if(kind==='kunde'&&o&&!o.anon&&!o.probe&&!String(o.kundenNr||'').trim()&&(String(o.nachname||'').trim()||String(o.firma||'').trim()||String(o.vorname||'').trim()))o.kundenNr=o.knrAuto=naechsteKundenNr()}catch(e){}return newRecV240.apply(this,arguments)};
/* Wer bin ich, mit Namen (der Inhaber heisst im Konto «Admin») */
function werIch(){try{return anzeigeName(Auth.user&&Auth.user.id,userName())||userName()}catch(e){return userName()}}


/* --- Aufwand im Auftrag: gemessene und verrechnete Stunden ---
   Die Karte zeigte die gemessene Zeit («2:15 h») neben dem verrechneten Betrag («CHF 300.00»). Wer nachrechnete, kam auf 270.
   Verrechnet wird jeder Servicegang für sich, aufgerundet. Das steht jetzt direkt darunter. */
if(typeof arbCardHTML==='function'){var arbCardHTMLV240=arbCardHTML;
  arbCardHTML=function(a){var h=arbCardHTMLV240.apply(this,arguments);
    try{var s=arbSumme(a),hv=0;arbeitZeilen(a).forEach(function(z){if(z.einheit==='h')hv+=(+z.menge||0)});var schritt=+settings().rundungArbeit||15,anker='<div class="actions" style="margin-top:8px"><button class="btn" data-act="asec" data-v="arbeit">';
      if(s.t>0&&Math.abs(hv*60-s.t)>0.5&&h.indexOf(anker)>=0)h=h.replace(anker,'<p class="hint" style="margin:8px 0 0">'+uiSatz('Verrechnet werden @ h: jeder Servicegang auf @ Minuten aufgerundet.',String(r2(hv)).replace('.',DZ()),schritt)+'</p>'+anker)}catch(e){}
    return h}}

/* --- Total und MWST einer Rechnung, wie sie auf dem Papier stehen ---
   Eine getrennte Rechnung (Arbeit / Material) besteht aus zwei Teilen, jeder für sich auf 5 Rappen gerundet. Kennzahlen, Listen,
   Storno und Gutschrift rechneten das Ganze als eine Rechnung: bis 5 Rappen daneben. Jetzt gilt überall die Summe der zwei Teile. */
function reSummen(a){var re=a&&a.rechnung,o={total:0,netto:0,mwst:0,split:false};if(!re||!Array.isArray(re.positionen)||!re.positionen.length)return o;
  try{mitMuster(a,function(){var t=totals(re);
    if(!(typeof mahnSplit==='function'&&mahnSplit(a,re))){o.total=+t.total||0;o.netto=+t.nettoTotal||0;o.mwst=+t.mwstTotal||0;return}
    o.split=true;['d','p'].forEach(function(k){var x=totals({positionen:re.positionen.filter(function(p){return posKat(p)===k}),rabatt:re.rabatt,aufschlagAn:re.aufschlagAn,aufschlagPct:re.aufschlagPct});
      o.total=r2(o.total+(+x.total||0));o.netto=r2(o.netto+(+x.nettoTotal||0));o.mwst=r2(o.mwst+(+x.mwstTotal||0))})})}catch(e){console.warn(e)}
  return o}
if(typeof reSteuer==='function'){var reSteuerV240=reSteuer;
  reSteuer=function(re){var o=reSteuerV240.apply(this,arguments);
    try{if(o&&re&&re.nr){var a=reAuftragVon(re);if(a&&a.rechnung===re){var s=reSummen(a);if(s.split){o.total=s.total;o.netto=s.netto;o.mwst=s.mwst}}}}catch(e){}
    return o}}
if(typeof reStorno==='function'){var reStornoV240=reStorno;
  reStorno=function(a,grund){var s=null;try{s=reSummen(a)}catch(e){}
    var r=reStornoV240.apply(this,arguments);
    try{var L=a&&a.rechnungStorniert,x=L&&L[L.length-1];if(x&&s&&s.split){x.total=s.total;x.mwstTotal=s.mwst;touch(a,{now:true,meta:true})}}catch(e){}
    return r}}

