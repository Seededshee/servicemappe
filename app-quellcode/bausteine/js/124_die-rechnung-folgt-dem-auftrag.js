/* ⟪Baustein rechnung232⟫ */
/* ===== 2.32: Die Rechnung folgt dem Auftrag =====
   Die Zeilen einer Rechnung hingen an der Stelle in der Liste. Wurde im Servicegang Material gelöscht, rückte alles nach und eine Zeile stand
   doppelt auf der Rechnung; was später dazukam, fehlte, bis jemand «Aus Servicegängen übernehmen» antippte. Jetzt hat jede Zeile eine feste
   Kennung (miZeilen in misch232), und ein Entwurf übernimmt Änderungen von selbst, bis das erste PDF entsteht. Was jemand auf der Rechnung
   gelöscht hat, bleibt weg (re.weg). Von Hand geänderte Zeilen bleiben stehen; gibt es die Vorlage nicht mehr, steht es unter «Noch offen».
   Entwürfe von früher ändert die App nicht selbst, sie sagt, was fehlt. */
/* Zeile aus dem Auftrag, deren Vorlage es nicht mehr gibt? Fehlt der ganze Servicegang auf diesem Gerät noch, gilt sie nicht als gelöscht. */
function reOhneVorlage(p,K){var k=String(p&&p.key||''),m;if(!k||K[k])return false;if((m=/^e:([^:]+):/.exec(k)))return Store.cases.has(m[1]);return /^(b:(?!versand$|pauschale$)|arb:)/.test(k)}
/* Entwurf gegen Auftrag: was fehlt, was es nicht mehr gibt, was sich geändert hat. Zuerst zählt die Kennung, danach der Inhalt (alte Entwürfe
   hängen noch an der Stelle in der Liste). Von Hand geänderte Zeilen gelten als gewollt. */
function reVergleich(a){var re=a.rechnung,weg=re.weg||{},o={fehlt:[],alt:[],neu:[]},A=/^(e:|b:(?!versand$|pauschale$)|arb:)/;
  function g(x,y){return x.text===y.text&&(+x.menge||0)===(+y.menge||0)&&(+x.preis||0)===(+y.preis||0)&&!x.unbekannt===!y.unbekannt}
  var Q=quellZeilen(a).filter(function(z){return A.test(z.key)&&!weg[z.key]&&String(z.text||'').trim()}),P=re.positionen.filter(function(p){return A.test(p.key||'')});
  function paar(f){P=P.filter(function(p){for(var i=0;i<Q.length;i++)if(f(p,Q[i])){Q.splice(i,1);return false}return true})}
  paar(function(p,z){return p.key===z.key&&(p.edited||g(p,z))});paar(g);
  P.forEach(function(p){var i=Q.findIndex(function(z){return z.key===p.key&&(z.text===p.text||/:(arbeit|anfahrt)$|^arb:/.test(z.key))});if(i>=0)o.neu.push(Q.splice(i,1)[0]);else if(!/^e:/.test(p.key)||Store.cases.has(p.key.split(':')[1]))o.alt.push(p)});
  o.fehlt=Q;return o}
var quellZeilenV232=quellZeilen;
var syncPositionenV232=syncPositionen;
syncPositionen=function(a,report){var re=a.rechnung,weg=re.weg||{},n,K={},vor;
  if(report){delete re.weg;weg={}}   /* «Aus Servicegängen übernehmen» holt wieder alles */
  var ohne=Object.keys(weg).length;if(ohne)quellZeilen=function(){return quellZeilenV232.apply(this,arguments).filter(function(z){return !weg[z.key]})};
  try{n=syncPositionenV232.call(this,a,false)}finally{if(ohne)quellZeilen=quellZeilenV232}
  quellZeilenV232(a).forEach(function(z){K[z.key]=1});vor=re.positionen.length;re.positionen=re.positionen.filter(function(p){return p.edited||!reOhneVorlage(p,K)});var raus=vor-re.positionen.length;
  if(report)toast(n||raus?(raus?n+' übernommen, '+raus+' entfernt':n+' übernommen'):'Alles schon übernommen');
  return n+raus};
/* Ein Entwurf, den diese Version angelegt hat, folgt dem Auftrag, solange nichts draussen ist */
function reFolgt(a){var re=a&&a.rechnung;return !!(re&&re.auto&&Array.isArray(re.positionen)&&!a.inGesamt&&a.art!=='verkauf'&&!istDirekt(a)&&!nrDraussen(a))}
function rePosAuto(a){if(!reFolgt(a))return false;try{if(syncPositionen(a,false)){touch(a,{meta:true});return true}}catch(e){console.warn('Rechnung',e)}return false}
var ensureRechnungV232p=ensureRechnung;
ensureRechnung=function(a){var neu=!a.rechnung,re=ensureRechnungV232p.apply(this,arguments);if(neu)re.auto=1;return re};
var rechSecHTMLV232=rechSecHTML;rechSecHTML=function(a){rePosAuto(a);return rechSecHTMLV232.apply(this,arguments)};
var docCreateV232p=docCreate;docCreate=function(a,typ){if(typ==='rechnung')rePosAuto(a);return docCreateV232p.apply(this,arguments)};
var reMarkSentV232=reMarkSent;reMarkSent=function(a){rePosAuto(a);return reMarkSentV232.apply(this,arguments)};
/* «Noch offen»: was auf der Rechnung fehlt, was es im Auftrag nicht mehr gibt und was sich dort geändert hat */
var offenePunkteV232=offenePunkte;
offenePunkte=function(a){var L=offenePunkteV232.apply(this,arguments);try{var re=a&&a.rechnung;if(re&&Array.isArray(re.positionen)&&!reVersandt(re)&&!reBezahlt(re)&&a.art!=='verkauf'&&!istDirekt(a)&&!a.inGesamt){var v=reVergleich(a),f=reFolgt(a);
      if(!f){v.fehlt.forEach(function(z){L.push('Noch nicht auf der Rechnung: '+z.text)});v.neu.forEach(function(z){L.push('Im Auftrag geändert: '+z.text)})}
      v.alt.forEach(function(p){if(!f||p.edited)L.push('Nicht mehr im Auftrag: '+p.text)})}}catch(e){console.warn(e)}return L};
/* Auf der Rechnung gelöscht: merken, sonst käme die Zeile von selbst wieder */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="rp-del"]');if(!b||b.disabled||!Auth.unlocked)return;var a=A(),re=a&&a.rechnung,p=re&&(re.positionen||[])[+b.dataset.i];if(p&&p.key){re.weg=re.weg||{};re.weg[p.key]=1}},true);

