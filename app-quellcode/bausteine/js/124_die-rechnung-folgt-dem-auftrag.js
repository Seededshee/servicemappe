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

/* ===== 2.39: Bezahlt ist bezahlt – Neues kommt auf eine zweite Rechnung =====
   Alltagstest: Bestellung verrechnet und bezahlt, danach die Installation im selben Auftrag. Die bezahlte Rechnung wuchs still mit
   und galt weiter als bezahlt. Jetzt ändert sich eine bezahlte Rechnung nicht mehr, und nach dem Versand kommt Neues nicht mehr von
   selbst dazu. Was neu ist, steht als «Noch nicht verrechnet» da. «Zweite Rechnung erstellen» macht daraus eine eigene Rechnung
   mit eigener Nummer (R-00012-2). Im Auftrag bleibt alles, wo es ist.
   Gespeichert: in der ersten Rechnung re.anderswo{Kennung der Zeile: Auftrag der zweiten Rechnung}. Die zweite Rechnung ist ein
   Auftrag wie bei «Rechnung schreiben» (direkt:1) mit teilVon=<Auftrag>; ihre Positionen tragen ukey=<Kennung der Zeile>. */
function reFest(a){var re=a&&a.rechnung;return !!(re&&Array.isArray(re.positionen)&&a.kind==='auftrag'&&a.art!=='verkauf'&&!a.inGesamt&&!a.direkt&&!keineRechnung(a)&&(reVersandt(re)>0||reBezahlt(re)))}
/* Zeilen, die auf einer zweiten Rechnung stehen. Gilt, solange es diese Rechnung und die Zeile dort gibt (fehlt der Datensatz
   auf diesem Gerät noch, gilt die Zeile als verrechnet: lieber warten als doppelt verrechnen). */
function reAnderswo(a){var re=a&&a.rechnung,w=(re&&re.anderswo)||{},o={},C={};
  Object.keys(w).forEach(function(k){var id=w[k],c=C[id];if(c===undefined){var b=rec(id);c=C[id]=!b?1:(!b.deleted&&b.rechnung&&Array.isArray(b.rechnung.positionen)?b:0)}
    if(c===1||(c&&c.rechnung.positionen.some(function(p){return p.ukey===k})))o[k]=id});return o}
var reVergleichV239=reVergleich;
reVergleich=function(a){var o=reVergleichV239.apply(this,arguments);try{if(o&&o.fehlt&&o.fehlt.length&&a.rechnung&&a.rechnung.anderswo){var ok=reAnderswo(a);o.fehlt=o.fehlt.filter(function(z){return !ok[z.key]})}}catch(e){console.warn(e)}return o};
/* Neu im Auftrag und auf keiner Rechnung (nur bei verschickter oder bezahlter Rechnung; Zeilen mit 0 zählen nicht) */
function reNeues(a){if(!reFest(a))return [];try{return reVergleich(a).fehlt.filter(function(z){var r=rowAmt(z);return r==null||Math.abs(r)>e4()})}catch(e){console.warn(e);return []}}
function reNeuTotal(a,L){try{return mitMuster(a,function(){return totals({positionen:L,rabatt:0}).total})||0}catch(e){return 0}}
/* Eine bezahlte Rechnung bleibt, wie sie ist. Nach dem Versand ändern sich nur noch Zeilen, die schon draufstehen; Neues kommt
   erst mit «Auf diese Rechnung nehmen» dazu. Was auf einer zweiten Rechnung steht, kommt nie zurück. */
var syncPositionenV239=syncPositionen;
syncPositionen=function(a,report){var re=a&&a.rechnung;
  if(!re||!Array.isArray(re.positionen)||a.art==='verkauf'||a.inGesamt||a.direkt)return syncPositionenV239.apply(this,arguments);
  if(reBezahlt(re)){if(report)toast('Die Rechnung ist bezahlt und bleibt, wie sie ist.');return 0}
  var fest=reVersandt(re)>0&&!report,H={},ok=re.anderswo?reAnderswo(a):{},n,vor;
  if(fest)re.positionen.forEach(function(p){if(p.key)H[p.key]=1});
  n=syncPositionenV239.apply(this,arguments);vor=re.positionen.length;
  re.positionen=re.positionen.filter(function(p){return !p.key||(!ok[p.key]&&(!fest||H[p.key]))});
  return Math.max(0,(+n||0)-(vor-re.positionen.length))};

/* ---------- Zweite Rechnung ---------- */
function reFolgeNr(a){var basis=String(a.nr||'').trim().replace(/^A-(?=\d{5}$)/,''),n=2,N={};if(!basis)return {n:2,nr:''};
  recs('auftrag').forEach(function(x){N[String(x.nr||'').trim().toUpperCase()]=1});
  while(N[(basis+'-'+n).toUpperCase()])n++;return {n:n,nr:basis+'-'+n}}
/* eine zweite Rechnung, die noch niemand gesehen hat (kein PDF, nicht verschickt): Neues kommt dort dazu */
function reZweiteOffen(a){var w=(a.rechnung&&a.rechnung.anderswo)||{},S={},r=null;Object.keys(w).forEach(function(k){S[w[k]]=1});
  Object.keys(S).forEach(function(id){var b=rec(id);if(!r&&b&&!b.deleted&&b.teilVon===a.id&&b.rechnung&&Array.isArray(b.rechnung.positionen)&&!nrDraussen(b))r=b});return r}
function reZweite(a){var L=reNeues(a);if(!L.length)return null;var re=a.rechnung,b=reZweiteOffen(a);
  if(!b){var f=reFolgeNr(a),ti='';try{ti=String(reGeraet(a)||'').trim()}catch(e){}
    b=newRec('auftrag',{id:folgeFest('r'+f.n,a.id),nr:f.nr,nrAt:Date.now(),kundeId:a.kundeId,art:'bestellung',status:'offen',docs:[],direkt:1,teilVon:a.id,titel:ti});
    try{closeAuftrag(b)}catch(e){console.warn(e)}
    if(b.status!=='abgeschlossen'){b.status='abgeschlossen';b.closedAt=Date.now()}
    var rn=ensureRechnung(b);rn.datum=todayISO();rn.direkt=1;rn.positionen=[]}
  var rb=b.rechnung;re.anderswo=re.anderswo||{};
  L.forEach(function(z){rb.positionen.push({key:null,ukey:z.key,text:z.text,det:z.det||'',menge:z.menge,einheit:z.einheit,preis:z.preis,unbekannt:z.unbekannt,mw:z.mw,src:'manuell',grp:'',rab:z.rab||0});re.anderswo[z.key]=b.id});
  touch(b,{now:true});logEvent(a,'Zweite Rechnung erstellt: '+rb.nr);touch(a,{now:true,meta:true});
  try{audit('Zweite Rechnung erstellt: '+rb.nr)}catch(e){}
  return b}
/* Solange die zweite Rechnung ein Entwurf ist, folgt sie dem Auftrag (Zeit korrigiert, Preis gesetzt); von Hand Geändertes bleibt */
function reTeilFolgt(b){var re=b&&b.rechnung;if(!b||!b.teilVon||!re||!Array.isArray(re.positionen)||nrDraussen(b))return false;var a=rec(b.teilVon);if(!a||a.deleted)return false;
  var Q={},ch=false;try{mitMuster(a,function(){quellZeilen(a).forEach(function(z){Q[z.key]=z})})}catch(e){return false}
  re.positionen.forEach(function(p){var z=p.ukey&&Q[p.ukey];if(!z||p.edited)return;
    if(p.text!==z.text||(p.det||'')!==(z.det||'')||p.menge!==z.menge||p.preis!==z.preis||!p.unbekannt!==!z.unbekannt||(p.rab||0)!==(z.rab||0)||p.mw!==z.mw){
      p.text=z.text;p.det=z.det||'';p.menge=z.menge;p.einheit=z.einheit;p.preis=z.preis;p.unbekannt=z.unbekannt;p.rab=z.rab||0;p.mw=z.mw;ch=true}});
  if(ch)touch(b,{meta:true});return ch}
/* Auf dem Dokument der zweiten Rechnung steht die Nummer des Auftrags, zu dem sie gehört (Kopfzeile und Mitteilung im Zahlteil) */
var makeDocV239z=makeDoc;
makeDoc=function(a,typ,e,opt){var d=makeDocV239z.apply(this,arguments);
  try{if(d&&a&&a.teilVon&&d.snap&&d.snap.auftrag){var p=rec(a.teilVon),alt=String(d.snap.auftrag.nr||''),neu=p?String(p.nr||''):'';
    if(neu&&alt&&neu!==alt){d.snap.auftrag.nr=neu;var q=d.snap.qr;
      if(q&&typeof q.msg==='string'){var i=q.msg.lastIndexOf(alt);if(i>0&&q.msg.charAt(i-1)===' ')q.msg=q.msg.slice(0,i)+neu+q.msg.slice(i+alt.length)}}}}catch(x){console.warn(x)}
  return d};
/* Auf der zweiten Rechnung gelöscht: bleibt weg, wie bei jeder Rechnung */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="rp-del"]');if(!b||b.disabled||typeof Auth==='undefined'||!Auth.unlocked)return;
  try{var k=A(),re=k&&k.rechnung,p=re&&(re.positionen||[])[+b.dataset.i];if(!k||!k.teilVon||!p||!p.ukey)return;var a=rec(k.teilVon),ra=a&&a.rechnung;if(!ra)return;
    ra.weg=ra.weg||{};ra.weg[p.ukey]=1;if(ra.anderswo)delete ra.anderswo[p.ukey];touch(a,{meta:true})}catch(e){console.warn(e)}},true);

/* ---------- Oberfläche ---------- */
function rzHinweisHTML(a){var L=reNeues(a);if(!L.length)return '';var bez=reBezahlt(a.rechnung);
  return '<div class="card rzneu"><h2>Noch nicht verrechnet <span class="cnt notr">CHF '+chf(reNeuTotal(a,L))+'</span></h2>'+
    '<ul class="warnlist" style="margin:0 0 12px">'+L.slice(0,8).map(function(z){return '<li>'+esc(posZeig(z))+'</li>'}).join('')+(L.length>8?'<li class="notr">…</li>':'')+'</ul>'+
    '<div class="actions"><button type="button" class="btn primary" data-act="rz-neu">'+I.invoice+'Zweite Rechnung erstellen</button>'+(bez?'':'<button type="button" class="btn" data-act="rz-dazu">Auf diese Rechnung nehmen</button>')+'</div>'+
    '<p class="hint" style="margin:8px 0 0">Zweite Rechnung: Die erste bleibt, wie sie ist. Das Neue bekommt eine eigene Rechnung mit eigener Nummer.</p>'+
    (bez?'':'<p class="hint" style="margin:4px 0 0">Auf diese Rechnung: Sie ändert sich und muss nochmals zum Kunden.</p>')+'</div>'}
function rzWeitereHTML(a){var re=a.rechnung;if(!re||!re.anderswo)return '';var w=reAnderswo(a),S=[],M={};Object.keys(w).forEach(function(k){var b=rec(w[k]);if(b&&!M[b.id]){M[b.id]=1;S.push(b)}});if(!S.length)return '';
  return '<div class="card"><h2>Weitere Rechnungen zu diesem Auftrag <span class="cnt">'+S.length+'</span></h2><div class="menu">'+S.map(function(b){var rb=b.rechnung,t=0;try{t=mitMuster(b,function(){return totals(rb).total})}catch(e){}
    return '<button type="button" data-act="open-a" data-id="'+esc(b.id)+'">'+I.invoice+'<div><b class="notr">'+esc(reNrMitKennung(rb)||'')+' · CHF '+chf(t)+'</b><span>'+esc(reStatusText(rb))+'</span></div></button>'}).join('')+'</div></div>'}
function rzKindHTML(b){var a=b&&b.teilVon?rec(b.teilVon):null;if(!a||a.deleted)return '';var nr=docNummer('',a.nr)||'',k=kundeOf(a);
  return '<div class="note" style="display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center"><span>'+uiSatz('Zweite Rechnung zum Auftrag @.',esc(nr||(k?kName(k):'')))+'</span><button type="button" class="linkbtn inline" data-act="open-a" data-id="'+esc(a.id)+'">Auftrag öffnen</button></div>'}
/* Getrennt verrechnen, je Rechnung (unter «Weitere Angaben»): solange die Rechnung nicht verschickt ist */
function rzTeilenEin(a,h){var re=a.rechnung;if(!re||a.direkt||re.direkt||a.art==='verkauf'||a.inGesamt)return h;
  var i=h.indexOf('id="dirMehr"');if(i<0)return h;var j=h.indexOf('</summary>',i);if(j<0)return h;j+=10;
  var fest=reVersandt(re)>0||reBezahlt(re),an=reGeteilt(re),dis=fest?' disabled':'';
  return h.slice(0,j)+'<div class="card"><div class="grp" style="margin:0"><span class="lab">Arbeit und Material getrennt verrechnen</span><div class="seg">'+
    '<button type="button" data-act="rz-teil" data-v="0" aria-pressed="'+(!an)+'"'+dis+'>Nein, eine Rechnung</button><button type="button" data-act="rz-teil" data-v="1" aria-pressed="'+an+'"'+dis+'>Ja, zwei Rechnungen</button></div>'+
    '<span class="fhint">Zum Beispiel, wenn der Kunde die Ware sofort bezahlt und die Arbeit später.</span></div></div>'+h.slice(j)}
var RZ_SEITE=false,rechSecHTMLV239=rechSecHTML;
rechSecHTML=function(a){var vor='',h;try{if(a&&a.teilVon)reTeilFolgt(a)}catch(e){console.warn(e)}
  RZ_SEITE=true;try{h=rechSecHTMLV239.apply(this,arguments)}finally{RZ_SEITE=false}
  try{if(a&&a.rechnung&&!keineRechnung(a)){vor=(a.teilVon?rzKindHTML(a):'')+rzHinweisHTML(a)+rzWeitereHTML(a);h=rzTeilenEin(a,h)}}catch(e){console.warn(e)}
  return vor+h};
/* Zwei Aufträge, eine Rechnung: Knopf bei «Weitere Aufträge dieses Kunden», wenn sich einer davon übernehmen lässt */
function rzZusammenHTML(a,L){try{if(!a||a.direkt||a.art==='verkauf'||!pDelete()||!(L||[]).some(function(x){return !x.mergedInto&&!x.deleted&&!amGrund(x,a)}))return ''}catch(e){return ''}
  return '<div class="actions" style="margin-top:10px"><button type="button" class="btn" data-act="a-merge">'+I.sync+'Auftrag hierher zusammenführen</button></div><p class="hint" style="margin:6px 0 0">Zwei Aufträge, eine Rechnung am Schluss: Der gewählte Auftrag kommt in diesen.</p>'}
var naechsteSchritteV239=naechsteSchritte;
naechsteSchritte=function(a){var h=naechsteSchritteV239.apply(this,arguments);try{var L=reNeues(a);if(L.length)
  h='<div class="step2 red"><p><span>Noch nicht verrechnet</span> <span class="notr">· CHF '+chf(reNeuTotal(a,L))+'</span></p><div class="actions"><button class="btn primary" data-act="asec" data-v="rech">Zur Rechnung</button></div></div>'+h.replace('<div class="step2"><p>Im Moment ist nichts offen.</p></div>','')}catch(e){console.warn(e)}return h};
var offenePunkteV239b=offenePunkte;
offenePunkte=function(a){var L=offenePunkteV239b.apply(this,arguments);try{if(!RZ_SEITE){var N=reNeues(a);if(N.length)L.push(uiSatzText('Noch nicht verrechnet: @',N.slice(0,3).map(function(z){return posZeig(z)}).join(', ')+(N.length>3?' …':'')))}}catch(e){console.warn(e)}return L};
/* «Heute»: höchstens drei Zeilen; gerechnet wird je Auftrag nur neu, wenn sich dort etwas geändert hat */
var RZ_C={};
function rzListe(){var L=[];try{var M={};recs('einsatz').forEach(function(e){var u=e.updatedAt||0;if(!(M[e.auftragId]>=u))M[e.auftragId]=u});
  var ab=Date.now()-180*864e5;
  auftraege().forEach(function(a){if(!reFest(a)||Math.max(a.updatedAt||0,M[a.id]||0)<ab)return;var re=a.rechnung,c=null,sig='';
    if(!re.anderswo){sig=[a.updatedAt||0,M[a.id]||0,re.bezahltAt||0,re.versandt||0,re.positionen.length].join(':');c=RZ_C[a.id];if(c&&c.s!==sig)c=null}
    if(!c){var N=reNeues(a);c={s:sig,n:N.length,chf:N.length?reNeuTotal(a,N):0};if(sig)RZ_C[a.id]=c}
    if(c.n)L.push({a:a,chf:c.chf})})}catch(e){console.warn(e)}return L}
function rzHeute(){var L=rzListe();if(!L.length)return '';
  return L.slice(0,3).map(function(x){var k=kundeOf(x.a);return '<button class="todo red" data-act="open-a" data-id="'+esc(x.a.id)+'"><b class="notr">!</b><span>Noch nicht verrechnet<small><span>'+esc(k?kShort(k):'')+'</span> <span class="notr">· CHF '+chf(x.chf)+'</span></small></span>'+I.chevR+'</button>'}).join('')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="rz-neu"],[data-act="rz-teil"],[data-act="rz-dazu"]');if(!b||b.disabled||typeof Auth==='undefined'||!Auth.unlocked)return;
  var a=A();if(!a||!a.rechnung)return;
  /* «Auf diese Rechnung nehmen»: genau das Aufgelistete kommt dazu (was auf der Rechnung gelöscht wurde, bleibt weg) */
  if(b.dataset.act==='rz-dazu'){var rr=a.rechnung,N=reBezahlt(rr)?[]:reNeues(a);if(!N.length){stay();return}
    N.forEach(function(z){rr.positionen.push({key:z.key,text:z.text,det:z.det||'',menge:z.menge,einheit:z.einheit,preis:z.preis,unbekannt:z.unbekannt,mw:z.mw,src:'auto',grp:z.grp||'',rab:z.rab||0})});
    rechnungChanged(a);touch(a,{now:true});stay();return}
  if(b.dataset.act==='rz-neu'){var k=reZweite(a);if(!k){stay();return}toast(uiSatzText('Rechnung @ angelegt.',reNrMitKennung(k.rechnung)||''));go('auftrag',{id:k.id});return}
  var re=a.rechnung;if(re.direkt||reVersandt(re)>0||reBezahlt(re))return;
  if(b.dataset.v==='1'){delete re.ungeteilt;re.teilSuffix=reSuffixNeu(re)}else{re.ungeteilt=1;delete re.teilSuffix}
  try{DIR.mehr=true}catch(e){}touch(a,{now:true,meta:true});stay()});
/* Zusammenführen: Die Servicegänge des übernommenen Auftrags blieben im schnellen Verzeichnis (2.26) beim alten Auftrag hängen und
   waren im neuen bis zum nächsten Start unsichtbar; auf der Rechnung fehlte ihre Arbeit. Jetzt merkt das Verzeichnis den Wechsel. */
var touchV239=touch;
touch=function(r,opts){try{if(r&&r.kind==='einsatz'&&typeof VZ!=='undefined'&&VZ&&VZ.e){var l=VZ.e.get(r.auftragId);if(!l||l.indexOf(r)<0)vzWeg()}}catch(e){}return touchV239.apply(this,arguments)};
/* Eine zweite Rechnung gehört zu ihrem Auftrag und lässt sich nicht in einen anderen übernehmen */
var amGrundV239=amGrund;
amGrund=function(src,tgt){if((src&&src.teilVon)||(tgt&&tgt.teilVon))return 'Bitte einen anderen Auftrag wählen.';return amGrundV239.apply(this,arguments)};
/* Getrennte Rechnung: neutrale Kennungen wie auf dem PDF (-D Dienstleistungen, -P Produkte). Was es schon gibt, behält seine Kennung. */
reSuffixNeu=function(re){re=re||{};if(re.teilSuffix&&re.teilSuffix.d)return re.teilSuffix;return {d:'-'+nrBuchst('d'),p:'-'+nrBuchst('p'),neu:1}};

