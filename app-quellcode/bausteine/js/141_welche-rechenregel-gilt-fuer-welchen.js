/* ⟪Baustein regel241⟫ */
/* ===== 2.41: Welche Rechenregel gilt für welchen Auftrag =====
   Die Regel selber steht im Kern (posCalc2, totals2): Nur das Total wird abgerundet, alles darunter ist genau.
   Hier steht, WANN sie gilt. Ein Auftrag trägt seine Regel bei sich (a.rv):
   - Jeder neue Auftrag rechnet nach der neuen Regel.
   - Ein Auftrag von früher, zu dem schon etwas draussen ist (Rechnung verschickt, bezahlt oder als PDF erstellt, Teilrechnung,
     Kostenvoranschlag, Zahlungseinladung, erhaltene Zahlung), rechnet weiter wie bisher. Sonst stünde in der App plötzlich ein Rappen
     anderes als auf dem Papier, das der Kunde hat, und alte Quartalszahlen würden sich nachträglich bewegen.
   - Ein Auftrag von früher, zu dem noch nichts draussen ist, rechnet ab jetzt nach der neuen Regel.
   Dokumente merken sich die Regel, mit der sie erstellt wurden; ein Dokument von früher wird immer nach der alten gedruckt. */
var POS_A=new WeakMap();
function regelMerk(a){try{if(!a||a.kind!=='auftrag')return;var re=a.rechnung;
  if(re&&Array.isArray(re.positionen))re.positionen.forEach(function(p){if(p&&typeof p==='object')POS_A.set(p,a.id)});
  var b=a.bestellung;if(b&&Array.isArray(b.rows))b.rows.forEach(function(p){if(p&&typeof p==='object')POS_A.set(p,a.id)})}catch(e){}}
/* --- Beträge, die als Text in den Daten stehen (aus fremden Listen oder sehr alten Ständen) ---
   «200,50» als Anzahlung zählte als 0, «7,5» als Rabatt als 7. Solange nichts verschickt ist, liest die App den Wert beim Laden richtig ein.
   Ist die Rechnung schon draussen, bleibt alles, wie es auf dem Papier steht; die Seite «Kontrolle» zeigt die Stelle. */
function geldTextFelder(a){var L=[],re=a&&a.rechnung;if(!re||typeof re!=='object')return L;
  function pruef(o,f){var v=o[f];if(typeof v!=='string')return;var s=v.trim();if(s===''||String(+s)===s)return;if(Math.abs(num(s)-(+s||parseFloat(s)||0))>0.0001||isNaN(+s))L.push({o:o,f:f})}
  pruef(re,'anzahlung');pruef(re,'rabatt');
  if(Array.isArray(a.teilrechnungen))a.teilrechnungen.forEach(function(x){if(x&&typeof x==='object')pruef(x,'betrag')});
  return L}
function geldText(a){try{if(!a||a.kind!=='auftrag'||!a.rechnung)return;var re=a.rechnung;
  if(typeof re.anzahlung!=='string'&&typeof re.rabatt!=='string'&&!(Array.isArray(a.teilrechnungen)&&a.teilrechnungen.some(function(x){return x&&typeof x.betrag==='string'})))return;
  var L=geldTextFelder(a);if(!L.length||auftragDraussen(a))return;L.forEach(function(x){x.o[x.f]=num(x.o[x.f])})}catch(e){}}
if(typeof reMerk==='function'){var reMerkV241=reMerk;reMerk=function(x){regelMerk(x);geldText(x);return reMerkV241.apply(this,arguments)}}
var REGEL_DOK={rechnung:1,teilrechnung:1,gutschrift:1,kv:1,eu:1,vz:1,gez:1};
function auftragDraussen(a){try{var re=a.rechnung;
    if(re&&(re.lastExportAt||re.firstExportAt||reVersandt(re)>0||reBezahlt(re)||(re.teilBezahlt&&(re.teilBezahlt.d||re.teilBezahlt.p))||(+re.anzahlung>0)))return true;
    if((a.docs||[]).some(function(d){return d&&REGEL_DOK[d.typ]===1}))return true;
    if(Array.isArray(a.teilrechnungen)&&a.teilrechnungen.length)return true;
    if(a.vz&&((a.vz.zahlungen||[]).length||a.vz.sollFix!=null))return true;
    if(a.verkauf&&(a.verkauf.zahlungen||[]).length)return true;
  }catch(e){}return false}
/* Die Regel wird beim ersten Rechnen bestimmt und am Auftrag gemerkt; gespeichert wird sie mit der nächsten Änderung des Auftrags. */
/* Gemischte Versionen im Team: Legt ein Gerät mit der neuen Version den Auftrag an und ein Gerät mit einer älteren Version erstellt die Rechnung,
   steht auf dem Papier die alte Rechnungsart. Ein solches Dokument erkennt man daran, dass ihm der Vermerk der Regel fehlt.
   Massgebend ist das neuste Rechnungs-Dokument; gibt es noch keine Rechnung, das neuste der übrigen Dokumente mit Beträgen.
   Stammt es von einer älteren Version, gilt für den ganzen Auftrag die alte Regel: Bildschirm und Papier nennen wieder dieselben Rappen. */
function regelAltDok(a){var x=regelDok(a);return !!(x&&x.snap.rg==null)}
function regelDok(a){var D=a&&a.docs;if(!Array.isArray(D)||!D.length)return null;var j=null,jr=null;
  for(var i=0;i<D.length;i++){var d=D[i];if(!d||REGEL_DOK[d.typ]!==1||!d.snap||typeof d.snap!=='object')continue;var t=+d.createdAt||0;
    if(!j||t>=(+j.createdAt||0))j=d;if(d.typ==='rechnung'&&(!jr||t>=(+jr.createdAt||0)))jr=d}
  return jr||j}
function auftragRegel(a){if(!a||typeof a!=='object')return 2;if(a.rv===2&&regelAltDok(a)){try{a.rv=1}catch(e){}return 1}if(a.rv===1||a.rv===2)return a.rv;var rg=auftragDraussen(a)?1:2;try{a.rv=rg}catch(e){}return rg}
function regelVonRe(re){if(!re||typeof re!=='object')return 0;if(re._rg===1||re._rg===2)return re._rg;
  var a=null;try{a=re.nr?reAuftragVon(re):null}catch(e){}
  if(!a&&Array.isArray(re.positionen))for(var i=0;i<re.positionen.length&&i<6;i++){var id=POS_A.get(re.positionen[i]);if(id){a=rec(id);break}}
  return a&&!a.deleted&&a.kind==='auftrag'?auftragRegel(a):0}
function seitenRegel(){try{if(typeof S==='object'&&S&&S.view==='auftrag'&&S.id){var a=rec(S.id);if(a&&a.kind==='auftrag')return auftragRegel(a)}}catch(e){}return 0}
function mitRegel(rg,fn){var p=REGEL;REGEL=rg;try{return fn()}finally{REGEL=p}}
function mitAuftragRegel(a,fn){if(REGEL||!a||typeof a!=='object'||a.kind!=='auftrag')return fn();return g3Mit(a,function(){return mitRegel(auftragRegel(a),fn)})}

/* Jeder neue Auftrag: neue Regel */
var newRecV241=newRec;
newRec=function(kind,data){var args=[].slice.call(arguments);if(kind==='auftrag'){if(!data||(data.rv!==1&&data.rv!==2))args[1]=Object.assign({rv:2},data||{});if(g3Ist()&&args[1]&&args[1].g3==null)args[1]=Object.assign({g3:1},args[1])}return newRecV241.apply(this,args)};

/* Die Rechnung findet ihren Auftrag und rechnet nach seiner Regel */
var totalsV241=totals;
totals=function(re,rateOv){var rg=REGEL||regelVonRe(re)||seitenRegel()||2,p=REGEL,t,g=G3ALT,gn=g||g3Alt(re);REGEL=rg;G3ALT=gn;try{t=totalsV241.apply(this,arguments)}finally{REGEL=p;G3ALT=g}
  try{if(t&&typeof t==='object'){Object.defineProperty(t,'rg',{value:rg,configurable:true,enumerable:false,writable:true});
    var d=Object.getOwnPropertyDescriptor(t,'k');
    if(d&&d.get)Object.defineProperty(t,'k',{configurable:true,enumerable:false,get:function(){var q=REGEL,h=G3ALT;REGEL=rg;G3ALT=gn;try{return d.get.call(t)}finally{REGEL=q;G3ALT=h}}})}}catch(e){}
  return t};
var posCalcV241=posCalc;
posCalc=function(p,rate){var g=G3ALT;if(g||!g3Ist())return posCalcR(p,rate);G3ALT=g3Alt(null,p);try{return posCalcR(p,rate)}finally{G3ALT=g}};
function posCalcR(p,rate){if(REGEL)return posCalcV241.apply(this,arguments);
  var rg=0;try{var id=p&&typeof p==='object'?POS_A.get(p):null;if(id){var a=rec(id);if(a&&!a.deleted)rg=auftragRegel(a)}}catch(e){}
  REGEL=rg||seitenRegel()||2;try{return posCalcV241.apply(this,arguments)}finally{REGEL=0}}

/* Diese rechnen selber Beträge aus; die übrigen zählen nur Zahlungen und Fertiges zusammen */
var G3_RECHNEN={kvTotals:1,vkTotals:1,vkTotal:1,vkZeilen:1,quellZeilen:1,vzBasis:1,vzSoll:1,vzFest:1,sbUbl:1,aufschlagBlockHTML:1,syncPositionen:1,kvCostSplit:1,zrTotal:1};
/* Alles, was für EINEN Auftrag rechnet, rechnet nach dessen Regel (auch Zeilen, die erst beim Rechnen entstehen: KV, Verkauf, Teile) */
['kvTotals','vkTotals','vkTotal','vkZeilen','quellZeilen','mahnTeile','mahnGesamt','vzBasis','vzSoll','sbUbl','fpaXml','vfDaten','aufschlagBlockHTML','buTeile',
 'reGeld','reSummen','zrEintraege','awUmsatz','syncPositionen','vkSyncRe','reOffenBetrag','zrTotal','kvCostSplit','reStornoDialog','vzFest'].forEach(function(n){
  try{var f=window[n];if(typeof f!=='function')return;
    window[n]=function(a){if(REGEL||!a||typeof a!=='object'||a.kind!=='auftrag')return f.apply(this,arguments);var self=this,args=arguments;return g3Mit(a,function(){return mitRegel(auftragRegel(a),function(){return f.apply(self,args)})},G3_RECHNEN[n])}}catch(e){console.warn('regel241',n,e)}});

/* Dokumente: erstellt nach der Regel des Auftrags; die Regel steht im Dokument und gilt bei jedem späteren Druck */
var makeDocV241=makeDoc;
makeDoc=function(a,typ,e,opt){var self=this,args=arguments,rg=(a&&typeof a==='object'&&a.kind==='auftrag')?auftragRegel(a):2,d=g3Mit(a,function(){return REGEL?makeDocV241.apply(self,args):mitRegel(rg,function(){return makeDocV241.apply(self,args)})});
  try{if(d&&d.snap){d.snap.rg=REGEL||rg;if(G3[d.snap.cur]===1)d.snap.g3=g3Auftrag(a)?1:0}}catch(x){}return d};
var docBytesV241=docBytes;
docBytes=async function(d){var p=REGEL,q=G3FIX,g=G3ALT,n=d&&d.snap&&G3[d.snap.cur]===1;REGEL=(d&&d.snap&&d.snap.rg===2)?2:1;G3FIX=n?(d.snap.g3===1?1:2):0;G3ALT=G3FIX===2?1:0;
  try{return await docBytesV241.apply(this,arguments)}finally{REGEL=p;G3FIX=q;G3ALT=g}};

