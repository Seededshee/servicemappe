/* ⟪Baustein nummern232⟫ */
/* ===== 2.32: Jede Nummer nur einmal, auch mit mehreren Geräten =====
   Zwei Geräte ohne Verbindung vergeben leicht dieselbe Nummer. Nach dem Abgleich räumt die App auf:
   - Aufträge: Die Nummer bleibt beim Auftrag, dessen Rechnung schon draussen ist, sonst beim älteren. Der andere bekommt die nächste freie;
     die alte steht im Verlauf und bleibt in der Suche. Von Hand getippte Nummern ändert die App nicht.
   - Rechnungen: Sind beide schon draussen, ändert die App nichts und meldet es dem Admin. Vor dem ersten PDF prüft sie, ob die Nummer frei ist.
   - Kunden und Buchungen ebenso.
   Was zwei Geräte aus derselben Quelle anlegen (Vertragsrechnung, Vorschlag der Buchhaltung, Anfrage von der Webseite), bekommt überall
   dieselbe Kennung und bleibt so ein einziger Eintrag. */
var NR_FORM=/^(?:A-)?(\d{5})$/,NR_T=null;
function nrZiffern(a){var m=NR_FORM.exec(String(a.nr||'').trim());return m?m[1]:''}
function nrKern(nr){return nrZiffern({nr:nr})||nrGleich(nr)}   /* A-00012 und 00012 sind dieselbe */
function nrGleich(s){return String(s==null?'':s).trim().toUpperCase()}
function nrBasis(nr){return String(nr||'').replace(/^[A-Za-z]+[-\s]*/,'')}
/* Rechnung schon beim Kunden? Dann steht ihre Nummer fest. */
function nrDraussen(a){var re=(a&&a.rechnung)||{};return !!(re.firstExportAt||reVersandt(re)||reBezahlt(re)||(a.rechnungStorniert||[]).length||(a.docs||[]).some(function(d){return d.typ==='rechnung'||d.typ==='teilrechnung'}))}
function nrRang(a){return nrDraussen(a)?3:a.nrHand||(a.nrLog&&a.nrLog===a.nr)?2:(a.docs||[]).length||(a.mails||[]).length?1:0}
function nrVorher(x,y){return (x.createdAt||0)-(y.createdAt||0)||(x.id<y.id?-1:1)}
function nrGruppen(L,f){var G=Object.create(null),o=[];L.forEach(function(x){var n=f(x);if(!n)return;if(G[n])G[n].push(x);else{G[n]=[x];o.push(n)}});return o.sort().map(function(n){return G[n]}).filter(function(g){return g.length>1})}
function nrWer(a){var k=kundeOf(a);return k?kShort(k):''}
function nrNeu(a){var alt=a.nr,re=a.rechnung,b=nrBasis(alt);a.nr=naechsteNr();a.nrAt=Date.now();a.nrAlt=(a.nrAlt||[]).concat([alt]).slice(-5);
  if(re&&re.nr&&b&&String(re.nr).slice(-b.length-1)==='-'+b)re.nr=String(re.nr).slice(0,-b.length)+nrBasis(a.nr);
  logEvent(a,'Auftrags-Nr. '+alt+' gab es zweimal. Neu: '+a.nr);touch(a,{meta:true})}
function nrOrdnen(){if(!Auth.unlocked||!Auth.user)return 0;var L=[],n=0;
  nrGruppen(recs('auftrag').filter(function(a){return !a.probe}),nrZiffern).forEach(function(g){
    g.sort(function(x,y){return nrRang(y)-nrRang(x)||nrVorher(x,y)});g.slice(1).forEach(function(a){if(nrRang(a)<2){nrNeu(a);L.push(a)}})});
  /* Kundennummern: nur von der App vergebene, nur auf einem Admin-Gerät (Kunden trägt der Admin ein und unterschreibt sie) */
  if(ASig.priv)nrGruppen(recs('kunde').filter(function(k){return !k.probe}),function(k){return nrGleich(k.kundenNr)}).forEach(function(g){
    var A=g.filter(function(k){return k.knrAuto&&k.knrAuto===k.kundenNr}).sort(nrVorher);
    A.slice(A.length===g.length?1:0).forEach(function(k){k.kundenNr=k.knrAuto=naechsteKundenNr();n++;touch(k,{meta:true});signKunde(k).then(function(){touch(k,{meta:true})}).catch(function(){})})});
  if(L.length===1)toast('Zwei Aufträge hatten dieselbe Nummer. Neu: '+L[0].nr+(nrWer(L[0])?' ('+nrWer(L[0])+')':''));
  else if(L.length)toast('Doppelte Auftragsnummern geändert: '+L.length);
  return L.length+n}
function nrNach(){try{var ae=document.activeElement;if(nrOrdnen()&&!$('#scrim')&&!(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)))refreshView()}catch(e){console.warn('Nummern',e)}}
/* erst wenn alles da ist: nicht mitten in einem Abgleich mit mehreren Paketen */
function nrBald(){clearTimeout(NR_T);NR_T=setTimeout(function(){if(!Auth.unlocked)return;if(typeof SRV!=='undefined'&&SRV.busy)return nrBald();nrNach()},900)}
var mergeIncomingV232n=mergeIncoming;
mergeIncoming=async function(d){var r=await mergeIncomingV232n.apply(this,arguments);if(r===true&&d&&(d.kind==='auftrag'||d.kind==='kunde')&&!d.deleted)nrBald();return r};

/* Neuer Auftrag: Hat inzwischen ein anderer Auftrag die vorgeschlagene Nummer, gilt die nächste freie */
var nfCreateV232=nfCreate;
nfCreate=function(){var f=document.getElementById('nfNr'),b=document.querySelector('[data-act="nf-nr"]'),v=f?normNr(f.value):'',wie=!!(v&&b&&v===b.dataset.v);
  NF.nrHand=v&&!wie?1:0;if(wie)f.value=NF.nr=naechsteNr();return nfCreateV232.apply(this,arguments)};

/* ---------- Rechnungen ---------- */
/* Vor dem ersten PDF: Ist die Nummer noch frei? Sonst mit Zusatz -2, -3 … */
function reNrFrei(a){var re=a&&a.rechnung;if(!re||!re.nr||a.probe||nrDraussen(a))return;var weg={},alt=re.nr,i=2;
  recs('auftrag').forEach(function(x){if(x.id===a.id||x.probe)return;if(x.rechnung&&x.rechnung.nr&&nrDraussen(x))weg[nrGleich(x.rechnung.nr)]=1;(x.rechnungStorniert||[]).forEach(function(s){weg[nrGleich(s.nr)]=1})});
  if(!weg[nrGleich(alt)])return;while(weg[nrGleich(alt+'-'+i)]&&i<99)i++;
  re.nr=alt+'-'+i;var t='Rechnungsnummer '+alt+' gibt es schon. Neu: '+re.nr;logEvent(a,t);touch(a,{meta:true});toast(t)}
/* Rechnungsdatum: Der Entwurf entsteht beim ersten Anschauen, das PDF oft Wochen später. Solange niemand ein Datum eingetragen hat und nichts
   draussen ist, gilt der heutige Tag. Sonst wäre ein Teil der Zahlungsfrist schon vorbei. */
var ensureRechnungV232=ensureRechnung;
ensureRechnung=function(a){var neu=!a.rechnung,re=ensureRechnungV232.apply(this,arguments),h=todayISO();
  if(neu){if(re.datum===h)re.dAuto=h}else if(re.dAuto&&re.dAuto===re.datum&&re.datum<h&&!nrDraussen(a))re.datum=re.dAuto=h;return re};
var docCreateV232=docCreate;
docCreate=function(a,typ){if(a&&(typ==='rechnung'||typ==='teilrechnung'))try{if(typ==='teilrechnung')ensureRechnung(a);if(!nrDraussen(a)){nrOrdnen();reNrFrei(a)}}catch(e){console.warn('Nummer',e)}return docCreateV232.apply(this,arguments)};
/* Beide schon draussen: nichts ändern, aber sagen */
function nrReDoppelt(){return nrGruppen(recs('auftrag').filter(function(a){return !a.probe&&a.rechnung&&a.rechnung.nr&&nrDraussen(a)&&(a.rechnung.firstExportAt||reVersandt(a.rechnung)||reBezahlt(a.rechnung))}),function(a){return nrGleich(a.rechnung.nr)})}
ADM_NOTIF.push(function(){if(!isAdmin())return [];var n=nrReDoppelt().length;return n?[{lvl:'rot',t:'Doppelte Rechnungsnummern: '+n,act:'nr-doppelt',btn:'Ansehen'}]:[]});
function nrDialog(){var G=nrReDoppelt();
  openDialog('<h2>Doppelte Rechnungsnummern</h2><p class="hint" style="margin:0 0 10px"><span>Diese Rechnungen sind schon draussen und haben dieselbe Nummer.</span> <span>Das kann passieren, wenn zwei Geräte ohne Verbindung arbeiten.</span> <span>Storniere jeweils eine davon und erstelle sie neu: Sie bekommt dann eine eigene Nummer.</span></p>'+
    G.map(function(g){return '<h3 class="sub3 notr" style="margin:14px 0 4px">'+esc(g[0].rechnung.nr)+'</h3>'+g.map(function(a){var k=kundeOf(a);return '<div class="kvrow"><div class="kvt"><b class="notr">'+esc(k?kName(k):a.nr||'')+'</b><span class="notr">'+esc([a.nr,fmtDate(a.rechnung.datum),CUR()+' '+chf(reGeld(a).total||0)].filter(Boolean).join(' · '))+'</span></div><div class="kvact"><button type="button" class="btn sm" data-act="nr-auf" data-id="'+esc(a.id)+'">Öffnen</button></div></div>'}).join('')}).join('')+
    '<div class="foot"><button type="button" class="btn primary" data-act="dlg-close">Schliessen</button></div>')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nr-doppelt"],[data-act="nr-auf"]');if(!b||!Auth.unlocked)return;
  if(b.dataset.act==='nr-doppelt')return nrDialog();if(rec(b.dataset.id)){closeDialog();go('auftrag',{id:b.dataset.id})}});
/* Von Hand getippt, aber schon vergeben: sagen, nicht verbieten */
document.addEventListener('change',function(ev){var t=ev.target,d=t&&t.dataset;if(!d||!Auth.unlocked||!(d.norm||d.rk==='nr'||t.id==='nfNr'))return;var a=t.id==='nfNr'?null:A(),re=d.rk==='nr',n=re?nrGleich(t.value):normNr(t.value);if(!n)return;
  var x=recs('auftrag').filter(function(y){return (!a||y.id!==a.id)&&!y.probe&&(re?nrGleich(y.rechnung&&y.rechnung.nr)===n:nrKern(y.nr)===nrKern(n))})[0];if(!x)return;
  var w=nrWer(x);toast('Nummer '+n+' gibt es schon'+(w?': '+w:''))});

/* ---------- gleiche Quelle, gleiche Kennung ---------- */
function nrHash(s,seed){var h1=0xdeadbeef^seed,h2=0x41c6ce57^seed,i,c;for(i=0;i<s.length;i++){c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(36)}
/* Buchung aus einem Vorschlag: aus Schlüssel und Quelle gerechnet, von aussen nicht zu erraten. Gibt es sie schon (auch gelöscht), eine neue. */
function buFesteId(d){var k=d&&d.quelle&&d.quelle.k,r=BILK.raw;if(!k||d.storno||d.korrektur||!r)return null;var id='fq'+nrHash(k,(r[0]<<16)|(r[1]<<8)|r[2])+nrHash(k,(r[3]<<16)|(r[4]<<8)|r[5]);return Store.cases.has(id)||BILC.map.has(id)?null:{id:id}}
function vrFesteId(v,von){var id='fv'+String(v.id).replace(/^f/,'')+String(von).replace(/\D/g,'');return Store.cases.has(id)?newId():id}
var LG_MEMO='servicemappe.lagerMemo';
function lgMemo(){var L=abgJ(LG_MEMO);return Array.isArray(L)?L:[]}
function lgMerk(id,z,art,m){try{var j=Date.now(),L=lgMemo().filter(function(x){return j-x.at<90*864e5}).slice(-400);L.push({id:id,z:z||'',art:String(art),m:m,at:j});lsSet(LG_MEMO,JSON.stringify(L))}catch(e){}}
/* c: Servicegang oder Eintrag im Eingang nach dem Zusammenführen. Steht dort ein anderes Gerät als das, was abgebucht hat, bucht dieses seine Entnahme zurück */
function lgDoppelt(c){var me=Dev.id(),rest=[],n=0;lgMemo().forEach(function(x){if(x.id!==c.id){rest.push(x);return}var von;
    if(c.kind==='einsatz'){var z=(c.rows||[]).filter(function(q){return q&&q.zid===x.z})[0];von=z?z.lagerAb:null}else von=c.lagerGebuchtVon;
    if(!von||von===me){rest.push(x);return}
    lagerBuchen(x.art,x.m,'Zurück ins Lager gebucht.');n++});   /* kein neuer Text: steht so im Protokoll */
  if(n)lsSet(LG_MEMO,JSON.stringify(rest));return n}
var mergeIncomingV2351=mergeIncoming;
mergeIncoming=async function(d){var r=await mergeIncomingV2351.apply(this,arguments);
  try{if(r===true&&d&&(d.kind==='einsatz'||d.kind==='eingang')&&lgMemo().some(function(x){return x.id===d.id})){var c=Store.cases.get(d.id);if(c&&!c.deleted)lgDoppelt(c)}}catch(e){console.warn('Lager doppelt',e)}
  return r};
/* ===== 2.35.2: Zusammenführen nimmt alles mit =====
   Kunden: Auch Wartungsverträge, Kalendereinträge und E-Mails ziehen zum behaltenen Kunden. Was ihm fehlt (Sprache, Newsletter, Steuernummern), wird ergänzt;
   die ältere Kunden-Nr. bleibt, sie steht auf den bisherigen Rechnungen. Der behaltene Kunde merkt sich, wen er aufgenommen hat: Legt ein anderes Gerät noch
   etwas beim alten Kunden an, zieht es nach dem Abgleich nach.
   Aufträge: Auch erfasste Arbeiten, Testgeräte, Vorauszahlungen, Teilrechnungen, Zahlungen, die Notiz, zugeordnete E-Mails und Dateien ziehen mit. */
var KZ_NICHT=/^(id|kind|_v|asig|createdAt|updatedAt|dataChangedAt|createdBy|createdByName|createdByKz|rxAt|rxUpd|rxFrom|deleted|geraete|geraeteWeg|adressen|mergedIds|tel|telAlt|anon|inaktiv|knrAuto|probe|newsletter|newsletterAt|newsletterVon)$/,KZ_T=null;
function kzLeer(v){return v==null||v===''||(Array.isArray(v)&&!v.length)}
var mergeKundeV2352=mergeKunde;
mergeKunde=function(target,src){var echt=false,tn='',sn='';
  try{var alt=src&&src.id&&Store.cases.get(src.id);echt=!!(alt&&alt===src&&alt.kind==='kunde'&&!alt.deleted&&target&&target.id&&target.id!==src.id&&isAdmin());tn=String((target&&target.kundenNr)||'').trim();sn=String((src&&src.kundenNr)||'').trim()}catch(e){}
  var r=mergeKundeV2352.apply(this,arguments);if(!echt)return r;
  try{if(tn&&sn&&(target.createdAt||0)<=(src.createdAt||0))target.kundenNr=tn;
    Store.cases.forEach(function(x){if(!x.deleted&&x.id!==src.id&&x.kundeId===src.id){x.kundeId=target.id;touch(x,x.kind==='einsatz'?{keepStatus:true,meta:true}:{meta:true})}});
    Object.keys(src).forEach(function(f){if(KZ_NICHT.test(f)||kzLeer(src[f])||!kzLeer(target[f]))return;target[f]=typeof src[f]==='object'?clone(src[f]):src[f]});
    if(target.newsletter==null&&src.newsletter!=null)['newsletter','newsletterAt','newsletterVon'].forEach(function(f){if(src[f]!=null)target[f]=src[f]});
    target.mergedIds=(Array.isArray(target.mergedIds)?target.mergedIds:[]).concat(Array.isArray(src.mergedIds)?src.mergedIds:[],[src.id]).filter(function(x,i,L){return x&&x!==target.id&&L.indexOf(x)===i}).slice(-80);
    touch(target);kSignSoon(target)}catch(err){console.warn('Kunden zusammenführen',err)}
  return r};
/* Hängt noch etwas an einem Kunden, der in einen anderen aufgenommen wurde (ein anderes Gerät hat es angelegt, bevor es davon wusste)? Dann zieht es nach. */
function kzHeilen(){var ziel={},n=0,hat=false;recs('kunde').forEach(function(k){(Array.isArray(k.mergedIds)?k.mergedIds:[]).forEach(function(id){if(id&&id!==k.id){ziel[id]=k.id;hat=true}})});if(!hat)return 0;
  Store.cases.forEach(function(x){if(x.deleted||x.kind==='kunde'||!x.kundeId||!ziel[x.kundeId])return;var alt=Store.cases.get(x.kundeId);if(alt&&!alt.deleted)return;
    var z=ziel[x.kundeId],s=0;while(!rec(z)&&ziel[z]&&s++<6)z=ziel[z];if(!rec(z))return;x.kundeId=z;touch(x,x.kind==='einsatz'?{keepStatus:true,meta:true}:{meta:true});n++});return n}
function kzBald(){clearTimeout(KZ_T);KZ_T=setTimeout(function(){if(!Auth.unlocked)return;if(typeof SRV!=='undefined'&&SRV.busy)return kzBald();
  try{var ae=document.activeElement,n=kzHeilen()+azHeilen();if(n&&!document.getElementById('scrim')&&!(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)))refreshView()}catch(e){console.warn('Nachziehen',e)}},1100)}
/* Dasselbe für Aufträge: Hat ein anderes Gerät an einem Auftrag weitergearbeitet (Foto, Notiz, Arbeit, Servicegang), der inzwischen in einen anderen aufgenommen wurde, zieht das nach.
   Nur für Aufträge, die diese Fassung zusammengeführt hat (mergedV): Was bei früher zusammengeführten liegen blieb, bleibt, wie es ist. */
var AZ_LISTEN=['geraete','docs','anlagen','fotos','mails','notizen','arbeiten','testgeraete','teilrechnungen'];
function azHeilen(){var Z={},hat=false,n=0,H={};recs('auftrag').forEach(function(s){if(!s.mergedInto||!(s.mergedV>=2))return;var t=rec(s.mergedInto),k=0;while(t&&t.mergedInto&&k++<6)t=rec(t.mergedInto);if(t&&t.id!==s.id&&t.kind==='auftrag'){Z[s.id]=t;hat=true}});if(!hat)return 0;
  Store.cases.forEach(function(x){if(x.deleted||x.kind==='auftrag'&&Z[x.id])return;var c=false,t;
    if(x.auftragId&&(t=Z[x.auftragId])&&x.id!==t.id){x.auftragId=t.id;if(x.kind==='einsatz'){if(x.type==='IA'||x.type==='WR')x.lauf=nextLauf(t);H[t.id]=t}c=true}
    if(x.vonTestgeraet&&(t=Z[x.vonTestgeraet])&&x.id!==t.id){x.vonTestgeraet=t.id;c=true}
    if(c){touch(x,x.kind==='einsatz'?{keepStatus:true}:{meta:true});n++}});
  Object.keys(Z).forEach(function(sid){var s=rec(sid),t=Z[sid],ch=false;if(!s)return;
    AZ_LISTEN.forEach(function(f){var L=s[f];if(!Array.isArray(L)||!L.length)return;var T=Array.isArray(t[f])?t[f]:[],da={};T.forEach(function(x){if(x&&x.id)da[x.id]=1});t[f]=T.concat(L.filter(function(x){return !(x&&x.id&&da[x.id])}));s[f]=[];ch=true});
    var sv=s.vz&&Array.isArray(s.vz.zahlungen)?s.vz.zahlungen:[];if(sv.length){var tv=vzV(t),vd={};tv.zahlungen.forEach(function(z){vd[z.id]=1});tv.zahlungen=tv.zahlungen.concat(sv.filter(function(z){return !vd[z.id]}));s.vz.zahlungen=[];ch=true}
    var sr=[];try{sr=gbRows(s).filter(rowVoll)}catch(e){}
    if(sr.length){t.bestellung=t.bestellung||{rows:[],status:'ausstehend'};t.bestellung.rows=t.bestellung.rows||[];var zd={};t.bestellung.rows.forEach(function(r){if(r&&r.zid)zd[r.zid]=1});
      sr.forEach(function(r){if(r.zid&&zd[r.zid])return;var c=clone(r);try{c.st=rowSt(s,r)}catch(e){}t.bestellung.rows.push(c)});s.bestellung=null;try{bestStatusSync(t)}catch(e){}ch=true}
    if(String(s.notiz||'').trim()){t.notiz=[String(t.notiz||'').trim(),String(s.notiz).trim()].filter(Boolean).join('\n');s.notiz='';ch=true}
    if(ch){H[t.id]=t;touch(s,{now:true,meta:true});n++}});
  Object.keys(H).forEach(function(id){var t=H[id];try{vzSyncRe(t)}catch(e){}try{if(t.status==='abgeschlossen'&&einsaetzeOf(t).some(function(e){return e.status!=='erledigt'}))reopenAuftrag(t)}catch(e){}
    try{if(t.rechnung&&!reVersandt(t.rechnung))syncPositionen(t,false)}catch(e){}touch(t,{now:true,meta:true})});
  return n}
var mergeIncomingV2352=mergeIncoming;
mergeIncoming=async function(d){var r=await mergeIncomingV2352.apply(this,arguments);try{if(r===true&&d&&(d.kind==='kunde'||d.kind==='auftrag'||d.kundeId||d.auftragId))kzBald()}catch(e){}return r};
var auftraegeZusammenV2352=auftraegeZusammen;
auftraegeZusammen=function(src,tgt){var alt=null,tRe=false;try{alt=clone(src);tRe=!!(tgt&&tgt.rechnung)}catch(e){}
  var was=auftraegeZusammenV2352.apply(this,arguments);
  try{if(!alt||!src||!tgt||src.mergedInto!==tgt.id)return was;var ch=false;
    var dazu=function(feld){var L=alt[feld];if(!Array.isArray(L)||!L.length)return;var T=Array.isArray(tgt[feld])?tgt[feld]:[],da={};T.forEach(function(x){if(x&&x.id)da[x.id]=1});
      tgt[feld]=T.concat(L.filter(function(x){return !(x&&x.id&&da[x.id])}));src[feld]=[];ch=true};
    dazu('arbeiten');dazu('testgeraete');dazu('teilrechnungen');
    var av=alt.vz;if(av&&((Array.isArray(av.zahlungen)&&av.zahlungen.length)||+av.pct>0)){var tv=vzV(tgt),vd={};tv.zahlungen.forEach(function(z){vd[z.id]=1});
      Object.keys(av).forEach(function(f){if(f!=='zahlungen'&&f!=='pct'&&tv[f]==null&&av[f]!=null)tv[f]=typeof av[f]==='object'?clone(av[f]):av[f]});
      if(!(+tv.pct>0)&&+av.pct>0)tv.pct=av.pct;tv.zahlungen=tv.zahlungen.concat((av.zahlungen||[]).filter(function(z){return !vd[z.id]}));src.vz=null;ch=true}
    var ar=alt.rechnung,tr=tgt.rechnung;
    if(ar&&tr&&tRe){var zd={};(tr.zahlungen||[]).forEach(function(z){zd[z.id]=1});var zn=(ar.zahlungen||[]).filter(function(z){return !zd[z.id]});if(zn.length){tr.zahlungen=(tr.zahlungen||[]).concat(zn);ch=true}}
    /* Anzahlung von Hand: Sie fiel weg, wenn das Ziel schon eine eigene Rechnung hatte. Gibt es Vorauszahlungen, gelten diese als Liste; dann kommt die Anzahlung als Eintrag dazu. */
    var manS=(ar&&tRe&&!ar.anzVz&&+ar.anzahlung>0)?{chf:+ar.anzahlung,am:ar.anzahlungAm,k:'m'}:null,manT=(tr&&!tr.anzVz&&+tr.anzahlung>0)?{chf:+tr.anzahlung,am:tr.anzahlungAm,k:'n'}:null;
    if(vzOf(tgt)&&vzV(tgt).zahlungen.length){[manT,manS].forEach(function(m){if(!m)return;var id='vz'+folgeKenn(m.k,src.id+'|'+tgt.id).slice(2);if(vzV(tgt).zahlungen.some(function(z){return z.id===id}))return;
        vzV(tgt).zahlungen.push({id:id,chf:m.chf,datum:m.am||todayISO(),at:Date.now(),von:userName()});ch=true})}
    else if(manS&&tr){tr.anzahlung=r2((+tr.anzahlung||0)+manS.chf);if(!tr.anzahlungAm)tr.anzahlungAm=manS.am||null;ch=true}
    if(String(alt.notiz||'').trim()){tgt.notiz=[String(tgt.notiz||'').trim(),String(alt.notiz).trim()].filter(Boolean).join('\n');src.notiz='';ch=true}
    Store.cases.forEach(function(x){if(x.deleted||x.id===src.id||x.id===tgt.id)return;var c=false;if(x.auftragId===src.id){x.auftragId=tgt.id;c=true}if(x.vonTestgeraet===src.id){x.vonTestgeraet=tgt.id;c=true}
      if(c)touch(x,x.kind==='einsatz'?{keepStatus:true}:{meta:true})});
    src.mergedV=2;if(ch){try{vzSyncRe(tgt)}catch(e){}try{if(tgt.rechnung&&!reVersandt(tgt.rechnung))syncPositionen(tgt,false)}catch(e){}touch(tgt,{now:true,meta:true})}touch(src,{now:true,meta:true});
  }catch(err){console.warn('Aufträge zusammenführen',err)}
  return was};
/* ===== 2.35.3: Wird ein Kunde gelöscht, bleibt nichts Unsichtbares zurück =====
   Von Hand gelöscht: Seine Dateien (Kundendoku) gehen mit, sie wären sonst für immer unsichtbar gespeichert.
   Löschung nach Ablauf der Frist: Zusätzlich gehen seine E-Mails, Kalendereinträge und Dateien mit (bisher blieben sie lesbar zurück). */
/* ===== 2.35.3: Tippen und Knöpfe treffen immer die richtige Zeile =====
   Felder und Knöpfe in Listen (Material, Zusätze, Bestellung, Kostenvoranschlag, Rechnungszeilen, Geräte, Netzwerke) sprechen ihre Zeile über die Stelle an.
   Steht der Cursor in einem Feld, zeichnet die App nach einem Abgleich nicht neu (sonst wäre die Eingabe weg). Kam in der Zeit vom anderen Gerät eine Zeile
   dazu oder fiel eine weg, landete das nächste Zeichen in einer anderen Zeile. Jetzt merkt sich jedes Feld beim Zeichnen die Kennung seiner Zeile und
   findet sie daran wieder; gibt es die Zeile nicht mehr, wird neu gezeichnet. */
var ZK_EIN={row:function(){var e=E();return e&&e.rows},zus:function(){var e=E();return e&&e.zusatz},ni:function(){var e=E();return e&&e.f&&e.f.netze},
  bk:function(){var a=zkA();return a&&a.bestellung&&a.bestellung.rows},kvp:function(){var a=zkA();return a?kvPos(a):null},rp:function(){var a=zkA();return a&&a.rechnung&&a.rechnung.positionen},gi:function(){var a=zkA();return a&&a.geraete},
  anl:function(){var a=zkA();return a&&a.anlagen},fot:function(){var a=zkA();return a&&a.fotos},kadr:function(){var k=curKunde();return k&&k.adressen}},
  ZK_ACT={delrow:'row','row-unk':'row','zus-del':'zus','zus-unk':'zus','b-del':'bk','b-unk':'bk','br-st':'bk','vk-rowdel':'bk','rp-del':'rp','rp-unk':'rp','kvp-del':'kvp','kvp-unk':'kvp','g-del':'gi','vg-st':'gi','g-ks':'gi','g-herk':'gi',
    'net-del':'ni','netfix-add':'ni','netfix-del':'ni','anlage-open':'anl','anlage-del':'anl','foto-del':'fot','kadr-del':'kadr'},
  ZK_SEL=['row','zus','ni','bk','vkr','kvp','rp','gi','vg','kadr'].map(function(k){return '[data-'+k+']:not([data-zk])'}).join(',')+',[data-act][data-i]:not([data-zk])';
ZK_EIN.vkr=ZK_EIN.bk;ZK_EIN.vg=ZK_EIN.gi;
function zkA(){try{return S.view==='einsatz'?auftragOf(E()):A()}catch(e){return null}}
function zkArt(el){var d=el&&el.dataset;if(!d)return null;if(d.act)return ZK_ACT[d.act]&&d.i!=null?{l:ZK_ACT[d.act],a:'i'}:null;for(var k in ZK_EIN)if(k!=='anl'&&k!=='fot'&&d[k]!=null)return {l:k,a:k};return null}
function zkListe(k){try{var L=ZK_EIN[k.l]();return Array.isArray(L)?L:null}catch(e){return null}}
function zkKenn(x){try{return x&&typeof x==='object'?miId(x):''}catch(e){return ''}}
function zkStempeln(){try{if(typeof Auth==='undefined'||!Auth.unlocked)return;var N=document.querySelectorAll(ZK_SEL);
  for(var n=0;n<N.length;n++){var el=N[n],k=zkArt(el),L=k&&zkListe(k);el.dataset.zk=(L&&zkKenn(L[+el.dataset[k.a]]))||'-'}}catch(e){}}
function zkRichten(el,ev){var k=zkArt(el),d=el.dataset;if(!k)return;if(d.zk==null){zkStempeln();return}if(d.zk==='-')return;var L=zkListe(k);if(!L)return;
  if(zkKenn(L[+d[k.a]])===d.zk)return;for(var j=0;j<L.length;j++)if(zkKenn(L[j])===d.zk){d[k.a]=String(j);return}
  ev.stopImmediatePropagation();ev.preventDefault();try{var ae=document.activeElement;if(ae&&ae.blur)ae.blur()}catch(e){}try{stay()}catch(e){}}
try{new MutationObserver(zkStempeln).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
['input','change'].forEach(function(t){window.addEventListener(t,function(ev){try{if(ev.target&&ev.target.dataset)zkRichten(ev.target,ev)}catch(e){}},true)});
window.addEventListener('click',function(ev){try{var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(b)zkRichten(b,ev)}catch(e){}},true);
var adminDelV2353=adminDel;
adminDel=async function(r){var res=await adminDelV2353.apply(this,arguments);
  try{if(r&&r.kind==='kunde'&&r.id){var L=recs('kdatei').filter(function(f){return f.kundeId===r.id});for(var i=0;i<L.length;i++)await adminDelV2353(L[i])}}catch(e){console.warn('Kundendateien',e)}
  return res};
var LOESCH_MIT={mailin:1,mailout:1,kaleintrag:1,kdatei:1,terminereignis:1},loeschAusfuehrenV2353=loeschAusfuehren;
loeschAusfuehren=async function(){var ks=[];try{ks=loeschKandidaten().map(function(x){return {k:x.k.id,auf:x.auf.map(function(a){return a.id})}})}catch(e){}
  var r=await loeschAusfuehrenV2353.apply(this,arguments);
  try{for(var i=0;i<ks.length;i++){var q=ks[i],L=[];if(rec(q.k))continue;
      Store.cases.forEach(function(x){if(x.deleted||!LOESCH_MIT[x.kind])return;if(x.kundeId===q.k||(x.auftragId&&q.auf.indexOf(x.auftragId)>=0))L.push(x)});
      for(var j=0;j<L.length;j++)await adminDelV2353(L[j])}}catch(e){console.warn('Löschung nach Frist',e)}
  return r};
/* ===== 2.35.4: Zwei Teile nur, wenn beide Teile einen Betrag haben =====
   Eine Rechnung mit Dienstleistungen UND Produkten geht in zwei Teilen hinaus, je mit eigenem Zahlteil.
   Hatte ein Teil keinen Betrag (Gratis-Zeile, 100 % Kulanz), entstand eine zweite Rechnung über 0.00, die niemand bezahlen kann:
   Nach der Zahlung des anderen Teils blieb die Rechnung für immer «offen» und wäre gemahnt worden.
   War ein Teil negativ (Gutschrift als eigene Zeile), verlangte der Zahlteil des anderen Teils den vollen Betrag statt Total minus Gutschrift.
   Dasselbe, wenn ein Teil nur aus Zeilen mit «Preis offen» bestand. Neu gilt in allen drei Fällen: EINE Rechnung über das Total. */
function qrLand(plz){return /^94(8[5-9]|9[0-8])$/.test(String(plz||'').trim())?'LI':'CH'}
function teileMitBetrag(re,st){try{var ok=true;['d','p'].forEach(function(k){var pos=((re&&re.positionen)||[]).filter(function(x){return posKat(x)===k});if(!pos.length)return;
  var t=st?snapTotals(pos,re.rabatt,st,{an:re.aufschlagAn,pct:re.aufschlagPct}).t:totals({positionen:pos,rabatt:re.rabatt,aufschlagAn:re.aufschlagAn,aufschlagPct:re.aufschlagPct});
  if(!(t.total>e4()))ok=false});return ok}catch(e){return true}}
/* Referenzen der beiden Teile: Eine früher in zwei Teilen verschickte Rechnung wird auch mit der alten Teil-Referenz gefunden */
function zrTeilRefs(a,re,kn,suf){try{var d=false,p=false;(re.positionen||[]).forEach(function(x){if(posKat(x)==='d')d=true;else p=true});
  return d&&p?[zrRef(kn,suf.d,'d'),zrRef(kn,suf.p,'p')]:[]}catch(e){return []}}
/* Altfall: Der Teil mit Betrag wurde schon bezahlt (Bankdatei oder von Hand), der andere hatte keinen Betrag: Die Rechnung gilt als bezahlt. Nur Admin. */
function tbHeilen(){if(typeof isAdmin!=='function'||!isAdmin())return 0;var n=0;
  recs('auftrag').forEach(function(a){try{var re=a.rechnung,tb=re&&re.teilBezahlt;if(!tb||(!tb.d&&!tb.p)||a.probe||reBezahlt(re))return;
    if(!Array.isArray(re.positionen)||!re.positionen.length||(+re.anzahlung||0)>0||teilrechnungen(a).length||mahnSplit(a,re))return;
    var alle=true,einer=false,tag='';['d','p'].forEach(function(k){if(!(zrTotal(re,k)>e4()))return;if(!tb[k]){alle=false;return}einer=true;var d=String(tb[k]).slice(0,10);if(d>tag)tag=d});
    if(!alle||!einer||!/^\d{4}-\d\d-\d\d$/.test(tag))return;
    re.bezahltAm=tag;re.bezahltAt=new Date(tag+'T12:00:00').getTime();logEvent(a,'Rechnung als bezahlt markiert (beide Teile)');touch(a,{now:true,meta:true});n++}catch(e){console.warn('Teile',e)}});
  recs('auftrag').forEach(function(a){try{var re=a.rechnung;if(!re||a.probe||a.art==='verkauf'||re.anzBez||reBezahlt(re)||!(reVersandt(re)>0)||reStufe(re)||!(+re.anzahlung>0))return;
    var t=totals(re);if(!(t.total>e4())||reVoll(a,re,t)!==2)return;if(reGedecktSetzen(a)){touch(a,{now:true,meta:true});n++}}catch(e){console.warn('gedeckt',e)}});
  return n}
var TB_T=0;
function tbBald(ms){clearTimeout(TB_T);TB_T=setTimeout(function(){try{if(typeof Auth==='undefined'||!Auth.unlocked)return;if(typeof SRV!=='undefined'&&SRV.busy)return tbBald(1500);
  var ae=document.activeElement,n=tbHeilen();if(n&&!document.getElementById('scrim')&&!(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)))refreshView()}catch(e){console.warn('Teile',e)}},ms||1500)}
var mergeIncomingV2354=mergeIncoming;
mergeIncoming=async function(d){var r=await mergeIncomingV2354.apply(this,arguments);try{if(r===true&&d&&d.kind==='auftrag'&&d.rechnung&&(d.rechnung.teilBezahlt||(+d.rechnung.anzahlung>0)||(d.teilrechnungen||[]).length))tbBald()}catch(e){}return r};
/* ===== 2.35.4: Schon ganz bezahlte Rechnung gilt nach dem Verschicken als bezahlt =====
   Deckt die Anzahlung oder Vorauszahlung die ganze Rechnung, steht auf dem PDF «Vollständig bezahlt, vielen Dank» und es gibt keinen Zahlteil.
   In der App blieb die Rechnung trotzdem «verschickt, Zahlung offen» und wurde nach der Zahlungsfrist rot als überfällig gezeigt.
   Neu: Beim Verschicken gilt sie als bezahlt (Datum der Anzahlung). Dasselbe für eine Rechnung über 0.00 und wenn Teilrechnungen alles decken und alle bezahlt sind.
   Offene Teilrechnungen, «Preis offen» in einer 0.00-Rechnung, Gutschriften (Total negativ), Mahnungen und Verkäufe (eigene Regel) bleiben unberührt.
   Die Marke anzBez sagt: von der App gesetzt oder von Hand zurückgesetzt; solche Rechnungen zieht tbHeilen nicht (nochmals) nach. */
function reGedeckt(a){try{var re=a&&a.rechnung;if(!re||!Array.isArray(re.positionen)||!re.positionen.length)return false;var t=totals(re);
  if(t.total<-e4())return false;if(!(t.total>e4()))return !t.offen;if(!reVoll(a,re,t))return false;
  return !teilrechnungen(a).some(function(x){return !x.bezahltAm})}catch(e){return false}}
function reGedecktSetzen(a){try{var re=a&&a.rechnung;if(!re||a.art==='verkauf'||a.probe||reBezahlt(re)||!(reVersandt(re)>0)||reStufe(re)||!reGedeckt(a))return false;
  var d=String(re.anzahlungAm||'').slice(0,10);teilrechnungen(a).forEach(function(x){var q=String(x.bezahltAm||'').slice(0,10);if(q>d)d=q});
  if(!/^\d{4}-\d\d-\d\d$/.test(d))d=isoOf(re.versandAt||Date.now());
  re.bezahltAm=d;re.bezahltAt=new Date(d+'T12:00:00').getTime();re.anzBez=true;logEvent(a,'Rechnung als bezahlt markiert');return true}catch(e){console.warn('gedeckt',e);return false}}
var reMarkSentV2354=reMarkSent;
reMarkSent=function(a,o){var r=reMarkSentV2354.apply(this,arguments);try{if(reGedecktSetzen(a)){touch(a,{now:true,meta:true});toast('Als bezahlt markiert')}}catch(e){console.warn(e)}return r};
/* Kommt die letzte offene Teilrechnung über die Bankdatei herein, ist damit auch die schon gedeckte Schlussrechnung erledigt */
var zahlAnwendenV2354=zahlAnwenden;
zahlAnwenden=function(res){var out=zahlAnwendenV2354.apply(this,arguments);try{(res||[]).forEach(function(r){if(!r||r.status!=='passt'||!r.x||!r.x.tr||!r.x.a)return;var a=rec(r.x.a.id);if(a&&reGedecktSetzen(a))touch(a,{now:true,meta:true})})}catch(e){console.warn(e)}return out};
/* ===== 2.35.4: Anzahlung oder Vorauszahlung grösser als die Rechnung: Das Guthaben steht im Brief und auf der Rechnung =====
   Vorauszahlung nach der Schätzung, die Schlussrechnung fällt tiefer aus: Auf der Rechnung stand «Vollständig bezahlt, vielen Dank. Offen CHF 0.00»,
   vom zu viel bezahlten Betrag stand nirgends etwas. Neu steht dort der Satz, den es für Rechnungen mit Guthaben schon in allen Sprachen gibt. */
function reGuthaben(a,re,t){try{if(!a||!re||a.art==='verkauf')return 0;var T=(t&&+t.total)||0,anz=+re.anzahlung||0;if(!(anz>0)||T<-e4()||+re._mahnZuschlag>0||teilSumme(a)>0)return 0;
  return Math.max(0,r2(anz-T))}catch(e){return 0}}
function reGuthabenSatz(lg,g){try{var Z=ZS_NULL[lg]||ZS_NULL.de,x=Z[0],y=Z[1],n=0;while(n<x.length&&n<y.length&&x[x.length-1-n]===y[y.length-1-n])n++;
  var S=y.slice(y.length-n),m=/[.。।!؟]/.exec(S),s1=m?y.slice(0,y.length-n)+S.slice(0,m.index+1):y.slice(0,y.length-n);if(s1.indexOf('{0}')<0)s1=y;
  return s1.replace('{0}','CHF '+chf(g)).trim()}catch(e){return ''}}
var makeDocV2354=makeDoc;
makeDoc=function(a,typ){var d=makeDocV2354.apply(this,arguments);try{var s=d&&d.snap;if(typ==='rechnung'&&s&&!d.stufe&&a){var g=reGuthaben(a,s.rechnung||{},s.totals);if(g>e4())s.guthaben=g}}catch(e){console.warn(e)}return d};
var briefVorschlagV2354=briefVorschlag;
briefVorschlag=function(a,re,t,st){var txt=briefVorschlagV2354.apply(this,arguments);try{var g=reGuthaben(a,re||{},t);if(g>e4()){var L=String(txt).split('\n\n'),sz=reGuthabenSatz(aLang(a),g);if(sz&&L.length>2&&String(txt).indexOf(sz)<0){L[2]+=' '+sz;txt=L.join('\n\n')}}}catch(e){console.warn(e)}return txt};
/* Was von einer verschickten Rechnung wirklich noch offen ist: ohne Anzahlung, ohne über die Bank bezahlte Teilrechnungen, ohne bezahlten Teil */
function reOffenBetrag(a){try{var re=a&&a.rechnung;if(!re||reBezahlt(re))return 0;
  if(mahnSplit(a,re)){var tb=re.teilBezahlt||{},o=0;['d','p'].forEach(function(k){if(!tb[k])o=r2(o+zrTotal(re,k))});return Math.max(0,o)}
  var weg=(+re.anzahlung||0)+teilrechnungen(a).reduce(function(s,x){return s+(x.bezahltAm?(+x.betrag||0):0)},0);
  return Math.max(0,r2((totals(re).total||0)-weg))}catch(e){return 0}}
if(typeof afterUnlock==='function'){var afterUnlockV2354=afterUnlock;afterUnlock=async function(){var r=await afterUnlockV2354.apply(this,arguments);try{tbBald(5000)}catch(e){}return r}}
/* ===== 2.36: Rundung auf 5 Rappen nur in Franken =====
   Das Rechnungstotal wurde in JEDER Währung auf 0.05 abgerundet (Naira, Rand, Euro …). Das ist nur in der Schweiz üblich.
   Neu: CHF wie bisher; andere Währungen auf die kleinste Einheit genau. Währungen ohne Kommastellen (Yen, CFA-Franc, Uganda-Schilling,
   isländische Krone …) rechnen ganz in ganzen Einheiten: Bisher entstanden im Hintergrund Bruchteile (Total 4753.1, angezeigt 4'753).
   Dafür rechnet die bestehende Formel mit Hundertsteln der Einheit; so bleiben alle Rundungsregeln dieselben. */
var W_FD={};
function wCode(){try{return (typeof CURX!=='undefined'&&CURX)||CUR()}catch(e){return 'CHF'}}
function wStellen(c){c=c||wCode();if(W_FD[c]==null)W_FD[c]=c==='CHF'?2:curFD(c);return W_FD[c]}
/* Dokumente von vor 2.36 tragen kein Zeichen «r5»: Sie werden gerechnet wie damals (auf 0.05 in jeder Währung), damit eine schon
   verschickte Rechnung beim erneuten Öffnen genau gleich aussieht. Neue Dokumente tragen r5=0 und folgen der neuen Regel. */
var R5ALT=0;
function ganzW(){if(R5ALT)return false;var c=wCode();return c!=='CHF'&&wStellen(c)===0}
var runde5abV236=runde5ab;
runde5ab=function(x){return (R5ALT||wCode()==='CHF')?runde5abV236(x):r2(x)};
var makeDocV236=makeDoc;
makeDoc=function(){var d=makeDocV236.apply(this,arguments);try{if(d&&d.snap)d.snap.r5=0}catch(e){}return d};
var docBytesV236=docBytes;
docBytes=async function(d){var p=R5ALT;R5ALT=(d&&d.snap&&d.snap.r5===0)?0:1;try{return await docBytesV236.apply(this,arguments)}finally{R5ALT=p}};
var GANZ_IN=0,GANZ_T={netto:1,rabatt:1,exkl:1,mwst:1,leist:1,mwstLeist:1,mwstTotal:1,nettoTotal:1,total:1,totalRaw:1,rundung:1,rabArb:1,matBasis:1,aufschlag:1,matTot:1},GANZ_M={mwst:1,mwstL:1,mwstTotal:1,netto:1};
function ganzPos(p){var q={},k;for(k in p)q[k]=p[k];if(!p.unbekannt)q.preis=num(p.preis)/100;return q}
function g100(v){return Math.round((+v||0)*100)}
var totalsV236=totals;
totals=function(re,rateOv){if(GANZ_IN||!re||!ganzW())return totalsV236.apply(this,arguments);
  var q={},k,t,o={};for(k in re)q[k]=re[k];q.positionen=(re.positionen||[]).map(ganzPos);GANZ_IN++;try{t=totalsV236.call(this,q,rateOv)}finally{GANZ_IN--}
  for(k in t)o[k]=GANZ_T[k]?g100(t[k]):t[k];
  if(t.mix)o.mix=t.mix.map(function(x){var y={},j;for(j in x)y[j]=GANZ_M[j]?g100(x[j]):x[j];return y});return o};
var posCalcV236=posCalc;
posCalc=function(p,rate){if(GANZ_IN||!p||!ganzW())return posCalcV236.apply(this,arguments);
  var c=posCalcV236.call(this,ganzPos(p),rate),o={},k;for(k in c)o[k]=(k==='amt'||k==='net'||k==='vat'||k==='unit')?g100(c[k]):c[k];return o};
/* Beträge im Laden, Verzugszins und Vorauszahlung: 5 Rappen nur in Franken */
var vkR05V236=vkR05;
vkR05=function(x){var c=wCode();if(c==='CHF')return vkR05V236(x);return wStellen(c)===0?Math.round(+x||0):r2(x)};
function vzRund(x){var c=wCode();x=+x||0;if(regelAlt()){if(c==='CHF')return Math.ceil(r2(x)*20-1e-6)/20;return wStellen(c)===0?Math.ceil(x-1e-6):r2(x)}
  if(c==='CHF')return Math.floor(r2(x)*20+1e-6)/20;return wStellen(c)===0?Math.floor(x+1e-6):r2(x)}
/* ===== 2.36: Bankverbindung ohne IBAN =====
   Viele Länder haben keine IBAN (Nigeria, Südafrika, Kenia, Japan, USA …). Das Feld nahm nur eine gültige IBAN an: Auf den Rechnungen
   stand dann nicht, wohin der Kunde zahlen soll. Neu darf ausserhalb der Schweiz und Liechtensteins ein freier Text im selben Feld stehen
   (Bank und Kontonummer, Mobile Money); er erscheint so auf der Rechnung. Er liegt im selben, vom Admin unterschriebenen Feld «iban».
   Was wie eine IBAN aussieht oder so beginnt (zwei Buchstaben, zwei Ziffern, danach nur Buchstaben und Ziffern), wird weiter als IBAN
   geprüft: Eine falsch getippte oder erst halb getippte IBAN wird nie als «freier Text» gespeichert. */
function ibanIst(v){try{return !!v&&QRB.ibanAny(QRB.clean(v))}catch(e){return false}}
function bankFrei(v,land){v=String(v||'').trim();if(v.length<5)return false;land=land||LAND();if(land==='CH'||land==='LI')return false;
  return !/^[A-Za-z]{2}\d{2}[0-9A-Za-z ]*$/.test(v)}
function bankText(st){var v=String(((st||settings()).iban)||'').trim();return v&&!ibanIst(v)?v:''}
function bankSatz(st){var b=bankText(st);return b?' '+b+(/[.!?。]$/.test(b)?'':'.'):''}
function ibanLab(){return landCH()?'IBAN oder QR-IBAN der Firma':'IBAN oder Bankverbindung (für Zahlungen)'}
/* ===== 2.36: Zeile unter dem Firmennamen =====
   «Service · Installation · Verkauf» stand als feste Vorgabe unter jedem Firmennamen (Dokumente, E-Mail-Signatur) und liess sich nicht ändern.
   Neu: eigenes Feld in den Einstellungen; neue Firmen beginnen ohne diese Zeile. Firmen ausserhalb von CH, LI, DE und AT, die noch die
   deutsche Vorgabe tragen, verlieren sie einmal von selbst (nur auf einem Admin-Gerät, dessen App nicht deutsch eingestellt ist). */
function zeileHeilen(){try{if(typeof isAdmin!=='function'||!isAdmin()||firmaFehlt())return 0;var l=LAND();if(l==='CH'||l==='LI'||l==='DE'||l==='AT'||(uiLang()||'de')==='de')return 0;
  var s=settings();if(s.firmaZeile!==DEFAULT_SETTINGS.firmaZeile)return 0;s.firmaZeile='';saveSettings(s);return 1}catch(e){console.warn('Zeile',e);return 0}}
if(typeof afterUnlock==='function'){var afterUnlockV236=afterUnlock;afterUnlock=async function(){var r=await afterUnlockV236.apply(this,arguments);try{setTimeout(zeileHeilen,7000)}catch(e){}return r}}
/* ===== 2.36: lange Wörter in der unteren Leiste und in der Reiterleiste =====
   Die Seite wird deutsch aufgebaut und danach übersetzt. In Sprachen mit langen Wörtern (isiZulu, Finnisch, Hausa …) stiessen die
   Beschriftungen der unteren Leiste aneinander, und der gewählte Reiter eines Auftrags lag ausserhalb des Bildschirms.
   Neu: Die Leiste verkleinert ihre Schrift gerade so weit, bis alles Platz hat (nie unter 9 Punkt); die Reiterleiste stellt
   den gewählten Reiter nach dem Übersetzen noch einmal in die Mitte. Wer die Leiste selber schiebt, wird nicht gestört. */
var NAVFIT={};
function navFit(){try{var nav=document.querySelector('.bnav');if(!nav||!nav.offsetParent)return;
  var sp=[].slice.call(nav.querySelectorAll('button > span')),akt=nav.querySelector('[aria-current="page"]');if(!sp.length)return;
  var key=window.innerWidth+'|'+(akt?akt.getAttribute('data-t'):'')+'|'+sp.map(function(e){return e.textContent}).join('|');
  if(nav._fit===key)return;var c=NAVFIT[key];
  if(!c){var f=12.5;sp.forEach(function(e){e.style.fontSize='';e.style.letterSpacing='';var av=e.parentNode.clientWidth-3,w=e.scrollWidth;if(av>20&&w>av)f=Math.min(f,Math.max(9,Math.floor(12.5*av/w*10)/10))});
    c=[f<12.5?f:0,0];if(c[0]){sp.forEach(function(e){e.style.fontSize=c[0]+'px'});if(sp.some(function(e){return e.scrollWidth>e.parentNode.clientWidth-3}))c[1]=1}NAVFIT[key]=c}
  sp.forEach(function(e){e.style.fontSize=c[0]?c[0]+'px':'';e.style.letterSpacing=c[1]?'-0.3px':''});nav._fit=key}catch(e){}}
function tabsRichten(){try{[].slice.call(document.querySelectorAll('.subtabs')).forEach(function(st){var c=st.querySelector('[aria-current="page"]');if(!c||!st.offsetParent||st._user)return;
  var a=st.getBoundingClientRect(),b=c.getBoundingClientRect(),key=Math.round(a.width)+'|'+st.scrollWidth+'|'+Math.round(b.width)+'|'+c.textContent;if(st._zk===key)return;st._zk=key;
  if(!st._hoert){st._hoert=1;['pointerdown','touchstart','wheel'].forEach(function(ev){st.addEventListener(ev,function(){st._user=1},{passive:true})})}
  var zeig=function(){if(st._user||!document.contains(st)||st.scrollWidth<=st.clientWidth+2)return;var a2=st.getBoundingClientRect(),b2=c.getBoundingClientRect(),d=(b2.left+b2.width/2)-(a2.left+a2.width/2);if(Math.abs(d)>2)st.scrollLeft+=d};
  zeig();setTimeout(zeig,900)})}catch(e){}}
(function(){try{var z=0,los=function(){if(z)return;z=requestAnimationFrame(function(){z=0;navFit();tabsRichten()})},ein=function(){var app=document.getElementById('app');if(!app)return;
    new MutationObserver(los).observe(app,{childList:true,subtree:true,characterData:true});window.addEventListener('resize',los);los();
    try{if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){NAVFIT={};var n=document.querySelector('.bnav');if(n)n._fit='';los()})}catch(e){}};
  if(document.getElementById('app'))ein();else document.addEventListener('DOMContentLoaded',ein)}catch(e){}})();
/* ===== 2.36: Brief zur Anzahlung beim Verkauf in der Sprache des Kunden =====
   0 Titel · 1 Dank · 2 Bitte um Anzahlung · 3 Kaufpreis · 4 Anzahlung */
var VKB_T={"en":["Payment request: deposit for your delivery","thank you very much for your purchase. We will be pleased to deliver your new devices to your home.","Please transfer a deposit of 50 % of the purchase price in advance. Delivery is only possible once at least 50 % has been paid. As soon as the deposit has been received, we will be happy to arrange the delivery date with you.","Purchase price","Deposit"],"fr":["Demande de paiement : acompte pour votre livraison","Nous vous remercions de votre achat. C’est avec plaisir que nous livrons vos nouveaux appareils à votre domicile.","Nous vous prions de verser au préalable un acompte de 50 % du prix d’achat. La livraison n’est possible qu’une fois au moins 50 % versés. Dès réception de l’acompte, nous conviendrons volontiers de la date de livraison avec vous.","Prix d’achat","Acompte"],"it":["Richiesta di pagamento: acconto per la vostra consegna","Vi ringraziamo per il vostro acquisto. Saremo lieti di consegnarvi i nuovi apparecchi a domicilio.","Vi preghiamo di versare in anticipo un acconto del 50 % del prezzo d’acquisto. La consegna è possibile solo quando è stato versato almeno il 50 %. Appena ricevuto l’acconto, concorderemo volentieri con voi la data di consegna.","Prezzo d’acquisto","Acconto"],"es":["Solicitud de pago: anticipo para su entrega","muchas gracias por su compra. Con mucho gusto le entregamos sus nuevos aparatos a domicilio.","Le rogamos que nos transfiera por adelantado un anticipo del 50 % del precio de compra. La entrega solo es posible cuando se haya abonado al menos el 50 %. En cuanto recibamos el anticipo, acordaremos con gusto la fecha de entrega con usted.","Precio de compra","Anticipo"],"nl":["Betaalverzoek: aanbetaling voor uw levering","hartelijk dank voor uw aankoop. Wij leveren uw nieuwe apparaten graag bij u thuis.","Wij verzoeken u vooraf een aanbetaling van 50 % van de koopprijs over te maken. Levering is pas mogelijk wanneer ten minste 50 % is aanbetaald. Zodra de aanbetaling binnen is, spreken wij graag de leverdatum met u af.","Koopprijs","Aanbetaling"],"fi":["Maksupyyntö: ennakkomaksu toimituksestanne","Kiitämme lämpimästi ostoksestanne. Toimitamme uudet laitteenne mielellämme kotiinne.","Pyydämme teitä maksamaan etukäteen ennakkomaksun, joka on 50 % kauppahinnasta. Toimitus on mahdollinen vasta, kun vähintään 50 % on maksettu. Kun ennakkomaksu on saapunut, sovimme mielellämme toimitusajan kanssanne.","Kauppahinta","Ennakkomaksu"],"hr":["Zahtjev za plaćanje: akontacija za Vašu isporuku","Srdačno Vam zahvaljujemo na kupnji. Rado ćemo Vam nove uređaje dostaviti na kućnu adresu.","Molimo Vas da unaprijed uplatite akontaciju od 50 % kupovne cijene. Isporuka je moguća tek kada je uplaćeno najmanje 50 %. Čim akontacija stigne, rado ćemo s Vama dogovoriti termin isporuke.","Kupovna cijena","Akontacija"],"tr":["Ödeme talebi: teslimatınız için avans","Bizden alışveriş yaptığınız için çok teşekkür ederiz. Yeni cihazlarınızı memnuniyetle evinize teslim ederiz.","Lütfen satış fiyatının %50’si tutarındaki avansı önceden havale ediniz. Teslimat ancak en az %50 ödendikten sonra mümkündür. Avans ulaşır ulaşmaz teslimat tarihini sizinle memnuniyetle kararlaştırırız.","Satış fiyatı","Avans"],"ru":["Требование об оплате: задаток за вашу доставку","благодарим вас за покупку. Мы с удовольствием доставим ваши новые устройства на дом.","Просим вас заранее перечислить задаток в размере 50 % от цены покупки. Доставка возможна только после оплаты не менее 50 %. Как только задаток поступит, мы с удовольствием согласуем с вами дату доставки.","Цена покупки","Задаток"],"ar":["طلب دفع: دفعة مقدمة لتوصيل طلبكم","شكرًا جزيلًا على شرائكم من عندنا. يسعدنا توصيل أجهزتكم الجديدة إلى منزلكم.","نرجو منكم تحويل دفعة مقدمة بنسبة 50 % من سعر الشراء مسبقًا. لا يمكن التوصيل إلا بعد دفع 50 % على الأقل. فور وصول الدفعة المقدمة يسعدنا أن نتفق معكم على موعد التوصيل.","سعر الشراء","دفعة مقدمة"],"hi":["भुगतान अनुरोध: आपकी डिलीवरी के लिए अग्रिम भुगतान","हमारे यहाँ खरीदारी के लिए हार्दिक धन्यवाद। हम आपके नए उपकरण खुशी से आपके घर पहुँचाएँगे।","कृपया खरीद मूल्य का 50 % अग्रिम भुगतान पहले से अंतरित करें। डिलीवरी तभी संभव है जब कम से कम 50 % का भुगतान हो चुका हो। अग्रिम भुगतान प्राप्त होते ही हम आपके साथ डिलीवरी की तारीख तय करेंगे।","खरीद मूल्य","अग्रिम भुगतान"],"ha":["Buƙatar biya: kuɗin gaba don isar da kayanku","Muna godiya ƙwarai da sayayyarku a wurinmu. Za mu yi farin cikin kawo muku sababbin na'urorinku gida.","Da fatan ku tura mana kuɗin gaba na 50 % na farashin sayayya tun da wuri. Isarwa tana yiwuwa ne kawai idan an biya aƙalla 50 %. Da zarar kuɗin gaba ya iso, za mu yarda da ku kan ranar isarwa.","Farashin sayayya","Kuɗin gaba"],"yo":["Ibeere isanwo: isanwo ṣaaju fun ifijiṣẹ yin","A dupẹ pupọ fun rira yin lọdọ wa. Inu wa yoo dun lati gbe awọn ẹrọ tuntun yin wa si ile yin.","Ẹ jọwọ, ẹ fi isanwo ṣaaju ti 50 % ti iye owo rira ranṣẹ si wa ṣaaju. Ifijiṣẹ ṣee ṣe nikan nigbati a ba ti san o kere ju 50 %. Ni kete ti isanwo ṣaaju ba de, a o ba yin ṣeto ọjọ ifijiṣẹ.","Iye owo rira","Isanwo ṣaaju"],"ig":["Arịrịọ ịkwụ ụgwọ: ịkwụ ụgwọ n'ihu maka mbunye unu","Anyị na-ekele unu nke ukwuu maka ịzụ ahịa n'ebe anyị. Ọ ga-atọ anyị ụtọ iwetara unu ngwaọrụ ọhụrụ unu n'ụlọ.","Biko zigara anyị ụgwọ n'ihu nke 50 % nke ọnụ ahịa tupu oge eruo. Mbunye ga-ekwe omume naanị mgbe akwụọla opekata mpe 50 %. Ozugbo ụgwọ n'ihu bịara, anyị ga-ekwekọrịta ụbọchị mbunye na unu.","Ọnụ ahịa","Ịkwụ ụgwọ n'ihu"],"pl":["Wezwanie do zapłaty: zaliczka na Państwa dostawę","Serdecznie dziękujemy za zakupy u nas. Chętnie dostarczymy Państwu nowe urządzenia do domu.","Prosimy o wcześniejszy przelew zaliczki w wysokości 50 % ceny zakupu. Dostawa jest możliwa dopiero po wpłaceniu co najmniej 50 %. Gdy tylko zaliczka wpłynie, chętnie uzgodnimy z Państwem termin dostawy.","Cena zakupu","Zaliczka"],"tl":["Kahilingan sa pagbabayad: paunang bayad para sa inyong delivery","Maraming salamat po sa inyong pagbili sa amin. Ikalulugod naming ihatid ang inyong mga bagong device sa inyong bahay.","Mangyaring ilipat po muna sa amin ang paunang bayad na 50 % ng presyo ng binili. Maihahatid lamang ito kapag nabayaran na ang hindi bababa sa 50 %. Kapag natanggap na ang paunang bayad, ikalulugod naming itakda kasama ninyo ang petsa ng delivery.","Presyo ng binili","Paunang bayad"],"zh":["付款通知：送貨訂金","衷心感謝您的惠顧。我們很樂意將您的新設備送到府上。","敬請您先行匯付購買價格 50 % 的訂金。至少付清 50 % 後方可送貨。收到訂金後，我們將與您約定送貨日期。","購買價格","訂金"],"fa":["درخواست پرداخت: پیش‌پرداخت برای تحویل سفارش شما","از خرید شما از ما صمیمانه سپاسگزاریم. با کمال میل دستگاه‌های جدیدتان را در منزل تحویل می‌دهیم.","خواهشمندیم پیشاپیش پیش‌پرداختی معادل 50 % قیمت خرید را واریز کنید. تحویل فقط زمانی ممکن است که دست‌کم 50 % پرداخت شده باشد. به‌محض دریافت پیش‌پرداخت، با کمال میل زمان تحویل را با شما هماهنگ می‌کنیم.","قیمت خرید","پیش‌پرداخت"],"sv":["Betalningsbegäran: handpenning för din leverans","Stort tack för ditt köp hos oss. Vi levererar gärna dina nya apparater hem till dig.","Vi ber dig att i förväg betala en handpenning på 50 % av köpesumman. Leverans är möjlig först när minst 50 % har betalats. Så snart handpenningen har kommit in bokar vi gärna leveransdatum med dig.","Köpesumma","Handpenning"],"nb":["Betalingsanmodning: forskudd for leveringen din","Hjertelig takk for handelen hos oss. Vi leverer gjerne de nye apparatene dine hjem til deg.","Vi ber deg om å overføre et forskudd på 50 % av kjøpesummen på forhånd. Levering er først mulig når minst 50 % er betalt. Så snart forskuddet er mottatt, avtaler vi gjerne leveringsdato med deg.","Kjøpesum","Forskudd"],"is":["Greiðslubeiðni: innborgun vegna afhendingar til þín","Kærar þakkir fyrir viðskiptin. Við afhendum nýju tækin þín með ánægju heim til þín.","Vinsamlegast millifærðu fyrirfram innborgun sem nemur 50 % af kaupverðinu. Afhending er aðeins möguleg þegar að minnsta kosti 50 % hafa verið greidd. Um leið og innborgunin hefur borist bókum við afhendingardag með þér.","Kaupverð","Innborgun"],"cs":["Výzva k platbě: záloha na Vaši dodávku","srdečně děkujeme za Váš nákup u nás. Rádi Vám nové přístroje dodáme až domů.","Prosíme Vás o úhradu zálohy ve výši 50 % kupní ceny předem. Dodání je možné až po zaplacení alespoň 50 %. Jakmile záloha dorazí, rádi s Vámi domluvíme termín dodání.","Kupní cena","Záloha"],"sk":["Výzva na platbu: záloha na Vašu dodávku","srdečne ďakujeme za Váš nákup u nás. Radi Vám nové prístroje dodáme až domov.","Prosíme Vás o úhradu zálohy vo výške 50 % kúpnej ceny vopred. Dodanie je možné až po zaplatení aspoň 50 %. Hneď ako záloha príde, radi s Vami dohodneme termín dodania.","Kúpna cena","Záloha"],"sl":["Poziv k plačilu: predplačilo za Vašo dobavo","iskreno se Vam zahvaljujemo za nakup pri nas. Z veseljem Vam nove naprave dostavimo na dom.","Prosimo Vas, da vnaprej nakažete predplačilo v višini 50 % kupnine. Dobava je mogoča šele, ko je plačanih vsaj 50 %. Takoj ko predplačilo prispe, se z Vami z veseljem dogovorimo za termin dobave.","Kupnina","Predplačilo"],"mk":["Барање за плаќање: аванс за Вашата испорака","срдечно Ви благодариме за купувањето кај нас. Со задоволство ќе Ви ги доставиме новите уреди дома.","Ве молиме однапред да уплатите аванс од 50 % од куповната цена. Испораката е можна дури откако ќе бидат платени најмалку 50 %. Штом авансот пристигне, со задоволство ќе договориме термин за испорака со Вас.","Куповна цена","Аванс"],"ja":["お支払いのお願い：納品のための前金","このたびは当店でお買い上げいただき、誠にありがとうございます。新しい機器をご自宅までお届けいたします。","購入代金の 50 % を前金として事前にお振り込みくださいますようお願いいたします。納品は 50 % 以上のご入金後に可能となります。前金のご入金を確認しだい、納品日を調整させていただきます。","購入代金","前金"],"th":["คำขอชำระเงิน: เงินมัดจำสำหรับการจัดส่งของท่าน","ขอขอบพระคุณเป็นอย่างยิ่งที่ซื้อสินค้ากับเรา เรายินดีจัดส่งอุปกรณ์ใหม่ของท่านถึงบ้าน","กรุณาโอนเงินมัดจำ 50 % ของราคาซื้อล่วงหน้า การจัดส่งจะทำได้ต่อเมื่อชำระแล้วอย่างน้อย 50 % เมื่อได้รับเงินมัดจำแล้ว เรายินดีนัดหมายวันจัดส่งกับท่าน","ราคาซื้อ","เงินมัดจำ"],"af":["Betalingsversoek: deposito vir u aflewering","Baie dankie vir u aankoop by ons. Ons lewer u nuwe toestelle graag by u huis af.","Ons vra u om vooraf 'n deposito van 50 % van die koopprys oor te betaal. Aflewering is eers moontlik wanneer minstens 50 % betaal is. Sodra die deposito ontvang is, reël ons graag die afleweringsdatum met u.","Koopprys","Deposito"],"zu":["Isicelo sokukhokha: idiphozithi yokulethwa kwempahla yakho","Siyabonga kakhulu ngokuthenga kwakho kithi. Sizojabula ukukulethela amadivayisi akho amasha ekhaya.","Sicela ukhokhe kuqala idiphozithi engu-50 % yenani lokuthenga. Ukulethwa kungenzeka kuphela uma sekukhokhwe okungenani u-50 %. Uma idiphozithi isingenile, sizojabula ukuhlela nawe usuku lokulethwa.","Inani lokuthenga","Idiphozithi"],"st":["Kopo ya tefo: diposiso ya ho fihlisa thepa ya hao","Re a leboha haholo ka ho reka ho rona. Re tla thabela ho o tlisetsa disebediswa tsa hao tse ntjha hae.","Re kopa o lefe diposiso ya 50 % ya theko pele. Ho fihlisa ho ka etsahala feela ha bonyane 50 % e se e lefilwe. Hang ha diposiso e fihlile, re tla thabela ho hlophisa letsatsi la ho fihlisa le wena.","Theko","Diposiso"],"xh":["Isicelo sentlawulo: idiphozithi yokuhanjiswa kwempahla yakho","Siyabulela kakhulu ngokuthenga kwakho kuthi. Siya kuvuya ukukuzisela izixhobo zakho ezitsha ekhaya.","Sicela uhlawule kuqala idiphozithi eyi-50 % yexabiso lokuthenga. Ukuhanjiswa kunokwenzeka kuphela xa sele kuhlawulwe ubuncinane i-50 %. Xa idiphozithi sele ifikile, siya kuvuya ukulungiselela nawe umhla wokuhanjiswa.","Ixabiso lokuthenga","Idiphozithi"]};
function vkbT(lg){return !lg||lg==='de'?null:(VKB_T[lg]||VKB_T.en)}
/* ===== 2.37: «Anderes Land» =====
   Die Länderliste hat 75 Länder. Fehlte das eigene Land (Senegal, Uganda, Niger …), blieb «Schweiz» stehen: 8.1 % MWST, Schweizer
   Regeln, Schweizer Telefonnummern. Neu gibt es am Ende der Liste «Anderes Land» (Kürzel XX): keine Länderregeln, Steuersatz und
   Währung trägt die Firma selber ein, Telefonnummern bleiben, wie sie getippt sind (Ländervorwahl «x»).
   Beim ersten Start schlägt die App das Land des Geräts vor; fehlt es in der Liste, schlägt sie «Anderes Land» vor. */
var LAND_X='XX';
function landXName(l){var t=null;try{l=l||uiLang()||'de';if(l!=='de')t=uiText('Anderes Land',l)}catch(e){}return t||'Anderes Land'}
var dnNameV237=dnName;
dnName=function(code,typ,l){if(code===LAND_X&&typ==='region')return landXName(l);return dnNameV237.apply(this,arguments)};
/* ===== 2.37: Zahlen nach Landesart =====
   Beträge standen überall in Schweizer Schreibweise (60'375.53), Prozente und Mengen mit Komma (7,5 %). Neu richtet sich die
   Schreibweise nach dem Land der Firma: a = 1,234.50 (Nigeria, Südafrika, Grossbritannien, USA, Indien, Japan …), b = 1.234,50
   (Deutschland, Österreich, Italien, Spanien …), c = 1 234,50 (Frankreich, Polen, Schweden …), d = 1'234.50 (Schweiz, Liechtenstein,
   wie bisher). Unter «Sprache und Währung» lässt sie sich umstellen. Dokumente merken sich ihre Schreibweise (snap.zs); ältere
   bleiben in der Schweizer Schreibweise. Getippte Zahlen: In den Arten a und b gilt das Tausenderzeichen des Landes («1,500» ist
   in Nigeria 1500, «1.500» in Deutschland 1500); die Eingabe wird im Feld sofort bereinigt. Gespeicherte Werte werden nie umgedeutet. */
var ZS_LAND={DE:'b',AT:'b',IT:'b',ES:'b',PT:'b',NL:'b',BE:'b',LU:'b',DK:'b',IS:'b',GR:'b',TR:'b',HR:'b',SI:'b',RS:'b',BA:'b',ME:'b',MK:'b',RO:'b',AR:'b',BR:'b',VN:'b',
  FR:'c',PL:'c',CZ:'c',SK:'c',HU:'c',RU:'c',UA:'c',FI:'c',SE:'c',NO:'c',AL:'c',XK:'c',MA:'c',DZ:'c',TN:'c',MR:'c'};
var ZSX=null,ZSC={v:null,at:0};
function zahlStilLand(l){return l==='CH'||l==='LI'?'d':(ZS_LAND[l]||'a')}
function zahlStilFirma(){var n=Date.now();if(ZSC.v&&n-ZSC.at<1500)return ZSC.v;var v='d';try{var s=settings(),w=s.zahlStil;v=(w==='a'||w==='b'||w==='c'||w==='d')?w:zahlStilLand(landOf(s))}catch(e){return 'd'}ZSC.v=v;ZSC.at=n;return v}
function zahlStil(){return ZSX||zahlStilFirma()}
function zsMap(t,st){st=st||zahlStil();if(st==='d')return t;var g=st==='a'?',':st==='b'?'.':'\u00a0',d=st==='a'?'.':',';return String(t).replace(/[.'’]/g,function(c){return c==='.'?d:g})}
function DZ(){return zahlStil()==='a'?'.':','}
var chfV237=chf;
chf=function(n){return zsMap(chfV237.apply(this,arguments))};
var saveSettingsV237=saveSettings;
saveSettings=function(){ZSC.v=null;return saveSettingsV237.apply(this,arguments)};
var makeDocV237=makeDoc;
makeDoc=function(){var d=makeDocV237.apply(this,arguments);try{if(d&&d.snap)d.snap.zs=zahlStilDokFirma();d.snap.ds=datStilDokFirma()}catch(e){}return d};
var docBytesV237=docBytes;
docBytes=async function(d){var p=ZSX,pd=DSX;ZSX=(d&&d.snap&&d.snap.zs)||'d';DSX=(d&&d.snap&&d.snap.ds)||'de';try{return await docBytesV237.apply(this,arguments)}finally{ZSX=p;DSX=pd}};
function zahlTipp(v,st){var t=String(v==null?'':v),x=t.trim();
  if(st==='a'){if(/^-?[1-9]\d*(,\d{2,3})*,\d{3}(\.\d*)?$/.test(x))return x.replace(/,/g,'')}
  else if(st==='b'){if(/^-?[1-9]\d*(\.\d{3})+(,\d*)?$/.test(x))return x.replace(/\./g,'')}
  return t}
document.addEventListener('input',function(ev){try{var t=ev.target;if(!t||t.tagName!=='INPUT'||t.type==='number'||ev.isComposing)return;var st=zahlStilFirma();if(st!=='a'&&st!=='b')return;
  if(!(t.getAttribute('inputmode')==='decimal'||(t.matches&&t.matches(MONEY_SEL))))return;var v=t.value,n=zahlTipp(v,st);if(n!==v){t.value=n;try{t.setSelectionRange(n.length,n.length)}catch(e){}}}catch(e){}},true);
function zahlSelectHTML(){var cur=zahlStilFirma(),ad=isAdmin(),O=[['d',"1'234.50"],['a','1,234.50'],['b','1.234,50'],['c','1\u00a0234,50']];
  return '<label class="fld"><span class="lab">Zahlen schreiben</span><select data-sprw="zahl" class="notr"'+(ad?'':' disabled')+'>'+O.map(function(x){return '<option value="'+x[0]+'"'+(cur===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select><span class="fhint">Gilt für Beträge in der App und auf neuen Dokumenten.</span></label>'}
var sprCardHTMLV237=sprCardHTML;
sprCardHTML=function(){var h=sprCardHTMLV237.apply(this,arguments);try{var i=h.indexOf('<p class="hint nocur"'),j=i>0?h.lastIndexOf('</div>',i):-1;if(j>0)h=h.slice(0,j)+zahlSelectHTML()+h.slice(j)}catch(e){}return h};
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.sprw!=='zahl'||!isAdmin())return;var s=settings();s.zahlStil=t.value;saveSettings(s);toast('Gespeichert');stay()});
/* ===== 2.37: Fenster mit «Speichern», während ein anderes Gerät denselben Eintrag ändert =====
   Ein Fenster (Kalendereintrag, Kontakt, Spese …) zeigt die Werte vom Öffnen. Kam inzwischen vom anderen Gerät eine Änderung, schrieb
   «Speichern» trotzdem alle Felder zurück, auch die nicht angefassten: Die Änderung des anderen Geräts war weg.
   Neu merkt sich die App, was der Abgleich an einem Eintrag ändert, solange ein Fenster offen ist (Stand vorher, Stand nachher).
   Beim Speichern gilt für jedes Feld: Steht wieder der alte Wert da (also nicht angefasst) und hat das andere Gerät ihn geändert,
   bleibt der Wert des anderen Geräts. Was man selber geändert hat, gewinnt wie bisher. */
var D3={s:{},n:0,el:null,zu:0},D3_NIE={id:1,kind:1,type:1,updatedAt:1,dataChangedAt:1,createdAt:1,createdBy:1,createdByName:1,createdByKz:1,rxAt:1,rxUpd:1,rxFrom:1,deleted:1};
var openDialogV237=openDialog;
openDialog=function(){var war=!!document.getElementById('scrim'),alt=D3.s,r=openDialogV237.apply(this,arguments);D3={s:war?alt:{},n:war?Object.keys(alt).length:0,el:document.getElementById('scrim'),zu:0};return r};
var closeDialogV237=closeDialog;
closeDialog=function(){if(document.getElementById('scrim'))D3.zu=Date.now();return closeDialogV237.apply(this,arguments)};
var mergeIncomingV237=mergeIncoming;
mergeIncoming=async function(d){var sc=document.getElementById('scrim'),vor=null;
  try{if(sc&&D3.el===sc&&d&&typeof d.id==='string'&&(D3.s[d.id]||D3.n<300)){var l=Store.cases.get(d.id);if(l&&!l.deleted){vor=JSON.stringify(l);if(vor.length>400000)vor=null}}}catch(e){}
  var r=await mergeIncomingV237.apply(this,arguments);
  try{if(vor&&D3.el===sc){var n=Store.cases.get(d.id);if(n&&!n.deleted){var nach=JSON.stringify(n);if(nach!==vor){var e=D3.s[d.id];if(!e){e=D3.s[d.id]={base:JSON.parse(vor)};D3.n++}e.theirs=JSON.parse(nach)}}}}catch(e2){}
  return r};
/* Kalendereintrag: Ein Standort, den es in der Liste nicht mehr gibt (umbenannt), bleibt beim Speichern stehen */
function keOrte(k){var L=anfBasen().slice(),c=k&&k.ort;if(c&&L.indexOf(c)<0)L.push(c);return L}
function d3Mischen(r,e){var b=e.base,t=e.theirs,n=0,k;
  for(k in t){if(D3_NIE[k])continue;var jb=JSON.stringify(b[k]),jt=JSON.stringify(t[k]);if(jb===jt)continue;if(JSON.stringify(r[k])===jb){r[k]=JSON.parse(jt);n++}}
  for(k in b){if(D3_NIE[k]||(k in t)||!(k in r))continue;if(JSON.stringify(r[k])===JSON.stringify(b[k])){delete r[k];n++}}
  return n}
var touchV237=touch;
touch=function(r,opts){try{var e=r&&r.id&&D3.s[r.id];if(e&&e.theirs&&!(opts&&opts.meta)&&((D3.el&&document.getElementById('scrim')===D3.el)||Date.now()-D3.zu<1500))d3Mischen(r,e)}catch(x){console.warn('D3',x)}return touchV237.apply(this,arguments)};
/* ===== 2.37: Zahlung einer gemahnten Rechnung aus der Bankdatei =====
   Die Bankdatei ordnete nur den genauen Rechnungsbetrag zu. Wer nach der 2. Mahnung Rechnung plus Mahngebühr und Verzugszins zahlte,
   blieb «abweichend». Neu passt auch der Betrag, der auf einer verschickten oder vorbereiteten Mahnung steht. Die Rechnung gilt als
   bezahlt; als Zahlung zählt der Rechnungsbetrag (MWST-Abrechnung), Gebühr und Zins stehen daneben und im Verlauf. */
function zrMahnBetraege(x){var o=[];try{var a=x&&x.a,re=a&&a.rechnung;if(!re||x.tr||x.storno||x.vz||!re.mahnAt)return o;var st=settings(),t=totals(re);
  [1,2,3].forEach(function(sf){if(!re.mahnAt[sf])return;var g=mahnGesamt(a,re,t,st,sf,mahnDatum(re,sf)),m=x.teil?(g.teile&&g.teile[x.teil]):g;
    if(m&&m.total>(+x.offen||0)+e4()&&Math.abs(m.P-(+x.offen||0))<e5()){var mehr=r2(m.total-m.P),geb=Math.min(mehr,Math.max(0,r2(+m.gebuehr||0)));o.push({stf:sf,betrag:r2(m.total),mehr:mehr,geb:geb,zins:r2(mehr-geb)})}})}catch(e){console.warn('Mahnbetrag',e)}return o}
function zrMahnPasst(x,betrag){var L=zrMahnBetraege(x);for(var i=0;i<L.length;i++)if(Math.abs(betrag-L[i].betrag)<e5())return L[i];return null}
/* ===== 2.37: schmale Bildschirme (320 Punkte breit: kleine Handys, grosse «Anzeigegrösse») =====
   Im Kalender stand der Monat («décembre 2026») bei 320 Punkten unter dem Knopf «Heute». Der Titel wird jetzt so weit kleiner, bis er passt,
   und bricht notfalls auf zwei Zeilen um. */
function calFit(){try{var h=document.querySelector('.calhead h2');if(!h||!h.offsetParent)return;var key=h.textContent+'|'+h.clientWidth;if(h._fit===key)return;
  h.style.fontSize='';h.style.whiteSpace='';h.style.lineHeight='';var fs=parseFloat(getComputedStyle(h).fontSize)||21,n=0;
  while(h.scrollWidth>h.clientWidth+1&&fs>14&&n++<10){fs-=1;h.style.fontSize=fs+'px'}
  if(h.scrollWidth>h.clientWidth+1){h.style.whiteSpace='normal';h.style.lineHeight='1.12'}
  h._fit=h.textContent+'|'+h.clientWidth}catch(e){}}
var tabsRichtenV237=tabsRichten;
tabsRichten=function(){tabsRichtenV237.apply(this,arguments);calFit()};
/* ===== 2.37: alte, langsame Handys =====
   Suche auf «Heute»: Jeder Buchstabe verglich alle Kunden und Aufträge neu und glich dabei jedes Mal die Schreibweise an (Akzente, Ziffern
   anderer Schriften). Das Angleichen wird jetzt gemerkt. Dauert das Zeichnen der Treffer trotzdem lange (langsames Gerät, sehr viele Daten),
   wartet die App mit dem Zeichnen, bis kurz nicht mehr getippt wird: Die Buchstaben erscheinen sofort, die Treffer einen Augenblick später. */
var suchFoldV237=suchFold,SF_C=new Map();
suchFold=function(s){if(typeof s!=='string'||s.length<24)return suchFoldV237(s);var r=SF_C.get(s);if(r===undefined){if(SF_C.size>6000)SF_C.clear();r=suchFoldV237(s);SF_C.set(s,r)}return r};
var SUCHZ={t:0,dauer:0};
function suchZeichnen(){clearTimeout(SUCHZ.t);var los=function(){if(S.view!=='home'||!document.getElementById('q'))return;var a=performance.now();renderHomeBody();SUCHZ.dauer=performance.now()-a};
  if(SUCHZ.dauer<70){los();return}SUCHZ.t=setTimeout(los,150)}
function zahlMahnHinweis(r){try{if(!r||r.status!=='passt'||!r.x||!r.e||Math.abs(r.e.betrag-r.x.offen)<e5())return '';var m=zrMahnPasst(r.x,r.e.betrag);return m?'<span style="display:block;margin-top:2px">'+esc('Mit Mahngebühr und Verzugszins: CHF '+chf(m.mehr))+'</span>':''}catch(e){return ''}}
function buMahnKonto(C,nr){return C.K[nr]&&!C.K[nr].inaktiv?nr:C.k.dl}
/* ===== 2.37.1: grosse Beträge in der Rechnung am Handy =====
   Am Handy hat der Betrag einer Zeile nur einen Viertel der Breite. Ab etwa 10'000.00 (bei 320 Punkten schon ab 1'000.00) und erst recht
   bei Beträgen in Naira oder Uganda-Schilling (2,220,006.00) passte er nicht mehr: Die Zeile liess sich seitlich schieben, der Betrag
   war abgeschnitten. Jetzt bekommt ein Betrag, der keinen Platz hat, eine eigene Zeile («Betrag» links, Zahl rechts). */
function posFit(){try{var L=document.querySelectorAll('.mini.pos td.amt');if(!L.length)return;
  [].forEach.call(L,function(td){var tr=td.parentNode;if(!tr||!td.offsetParent)return;var tw=tr.clientWidth;
    if(tr.classList.contains('btlang')){if(tr._tw===tw){var g=document.createRange();g.selectNodeContents(td);if(g.getBoundingClientRect().width>tr._have-2)return}tr.classList.remove('btlang')}
    if(getComputedStyle(tr).display!=='grid')return;
    if(td.scrollWidth>td.clientWidth+1){tr._have=td.clientWidth;tr._tw=tw;tr.classList.add('btlang')}})}catch(e){}}
/* ===== 2.37.1: Der Eintrag wird auf einem anderen Gerät gelöscht, während hier sein Fenster offen ist =====
   Kontakt: «Speichern» gab einen Programmfehler, das Fenster blieb stehen. Spese: «Speichern» tat nichts. Jetzt wird gespeichert, was im
   Fenster steht (als neuer Eintrag, wie beim Kalendereintrag); die Spese behält die Person, der sie gehörte. */
var SPE_ALT=null,speseDialogV2371=speseDialog;
speseDialog=function(s){SPE_ALT=s&&s.id?{id:s.id,userId:s.userId,userName:s.userName}:null;return speseDialogV2371.apply(this,arguments)};
/* ===== 2.37.1: Ruheverbrauch (Akku) =====
   Briefanger läuft unsichtbar mit, auch wenn man ihn nie braucht. Auf seiner Begrüssungsseite läuft eine Zierlinie ohne Ende. Sie liess den
   Rechner in jedem Bild neu rechnen (60-mal pro Sekunde), auf jeder Seite der App, solange sie offen war. Jetzt ruhen die Bewegungen im
   Messenger, solange er nicht zu sehen ist, und laufen weiter, sobald man ihn öffnet. */
function fbxRuhe(an){try{var d=FBX.frame&&FBX.frame.contentDocument;if(!d||!d.getAnimations)return;d.getAnimations().forEach(function(a){try{if(an){if(a.playState==='running'){a.pause();a._fbxR=1}}else if(a._fbxR){a._fbxR=0;a.play()}}catch(e){}})}catch(e){}}
var fbxPlaceV2371=fbxPlace;
fbxPlace=function(){var r=fbxPlaceV2371.apply(this,arguments);try{if(FBX.host)fbxRuhe(FBX.host.style.visibility!=='visible')}catch(e){}return r};
var tabsRichtenV2371=tabsRichten;
tabsRichten=function(){tabsRichtenV2371.apply(this,arguments);posFit()};
/* ===== 2.37.2: Der Vermerk «Daten der neuen Art» fehlt oder ist unlesbar =====
   Fehlt in der Datenbank der Vermerk (gen), hielt die App alle Daten für die einer uralten Version und bot als einzigen Knopf
   «Alte Daten löschen und neu beginnen» an. Lief dieses Gerät aber schon mit einer heutigen Version (Build ab 250, nach jeder Anmeldung
   notiert) und gibt es Konten, dann sind es die echten Daten: Vermerk neu setzen und normal weiterfahren. */
var genAltDatenV2372=genAltDaten;
genAltDaten=async function(){var alt=await genAltDatenV2372.apply(this,arguments);if(!alt)return false;
  try{if((+lsGet('servicemappe.lastBuild')||0)>=250&&await DB.get('meta','auth2')){await genMark();return false}}catch(e){}
  return true};
/* ===== 2.37.2: Kontakte vom Handy und aus Outlook (vCard) =====
   Android schreibt Umlaute in vCards oft als «M=C3=BCller» (quoted-printable), Apple setzt «item1.» vor E-Mail und Adresse, lange Zeilen
   sind umgebrochen. Das alles wird vor dem Lesen in gewöhnlichen Text verwandelt. */
function vcardVor(txt){txt=String(txt||'').replace(/\r\n?/g,'\n');var L=txt.split('\n'),Z=[],i;
  for(i=0;i<L.length;i++){var z=L[i];if(/^[ \t]/.test(z)&&Z.length&&!/QUOTED-PRINTABLE/i.test(Z[Z.length-1].split(':')[0])){Z[Z.length-1]+=z.slice(1);continue}Z.push(z)}
  var out=[];
  for(i=0;i<Z.length;i++){var z2=Z[i],m=/^([^:]*):(.*)$/.exec(z2);if(!m){out.push(z2);continue}
    var kopf=m[1].replace(/^[A-Za-z0-9_-]+\./,''),val=m[2];
    if(/QUOTED-PRINTABLE/i.test(kopf)){
      while(/=$/.test(val)&&i+1<Z.length)val=val.slice(0,-1)+Z[++i].replace(/^[ \t]/,'');
      var cs=((/CHARSET=([^;:]+)/i.exec(kopf)||[])[1]||'utf-8').toLowerCase(),B=[];
      for(var p=0;p<val.length;p++){var c=val[p];if(c==='='&&/^[0-9A-Fa-f]{2}$/.test(val.substr(p+1,2))){B.push(parseInt(val.substr(p+1,2),16));p+=2}else{var u=TE.encode(c);for(var q=0;q<u.length;q++)B.push(u[q])}}
      var u8=new Uint8Array(B);try{val=new TextDecoder(cs,{fatal:true}).decode(u8)}catch(e){try{val=new TextDecoder('utf-8',{fatal:true}).decode(u8)}catch(e2){try{val=new TextDecoder('windows-1252').decode(u8)}catch(e3){}}}
      val=val.replace(/\s*\r?\n\s*/g,', ');kopf=kopf.replace(/;(ENCODING=)?QUOTED-PRINTABLE/i,'')}
    if(!/^(PHOTO|LOGO|SOUND|KEY)/i.test(kopf))val=val.replace(/\\n/gi,', ').replace(/\\;/g,'\uE000').replace(/\\([,:\\])/g,'$1');
    out.push(kopf+':'+val)}
  return out.join('\n')}
var vcardParseV2372=vcardParse;
vcardParse=function(txt){var L=vcardParseV2372.call(this,vcardVor(txt));
  L.forEach(function(o){Object.keys(o).forEach(function(k){if(typeof o[k]==='string')o[k]=o[k].replace(/\uE000/g,';').trim()})});return L};
/* ===== 2.37.2: Bank-Auszüge als CSV =====
   Bisher musste der Betrag in EINER Spalte stehen. Banken liefern meist zwei (Gutschrift und Belastung, Credit und Debit, Soll und Haben),
   oft mit ein paar Zeilen Vorspann und mit dem Datum als «27-Dec-2026». Eine Spalte «Valuta» (Tag der Wertstellung) galt als Währung. */
var SB_BK={cr:/(gutschrift|credit|haben|eingang|einzahlung|deposit|money ?in|paid ?in|crédit|accredit|avere|abono|haber|ingreso|alacak)/i,
  db:/(belastung|lastschrift|debit|soll|ausgang|auszahlung|withdrawal|money ?out|paid ?out|débit|addebit|\bdare\b|cargo|\bdebe\b|borç)/i,
  sal:/(saldo|balance|solde|kontostand|bakiye)/i,
  dt:/(datum|date|buchungstag|^tag$|tarih|fecha|^data\b|\bdata$|päivä|дата)/i,
  wert:/(valuta|value|wertstellung|valeur)/i,
  txt:/(text|narration|remark|detail|particular|beschreibung|description|verwendungszweck|mitteilung|zahlungsgrund|referen|auftraggeber|empfänger|payee|payer|name|libell|motif|causale|descrizione|concepto|açıklama|opis|kuvaus|описание|memo|notiz|note)/i};
var SB_MON={jan:1,feb:2,mar:3,'mär':3,mrz:3,apr:4,may:5,mai:5,jun:6,jul:7,aug:8,sep:9,oct:10,okt:10,nov:11,dec:12,dez:12,'fév':2,fev:2,avr:4,juin:6,juil:7,'aoû':8,aou:8,'déc':12};
function sbBankDatum(v){var d=sbIso(v);if(d)return d;v=String(v||'').trim().toLowerCase();
  var m=/^(\d{1,2})[.\s\/-]+([a-zäéûôç]{3,})\.?[\s\/-]+(\d{2,4})/.exec(v),t,mo,y;
  if(m){t=+m[1];mo=SB_MON[m[2].slice(0,4)]||SB_MON[m[2].slice(0,3)];y=+m[3]}
  else{m=/^([a-zäéûôç]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(v);if(m){mo=SB_MON[m[1].slice(0,4)]||SB_MON[m[1].slice(0,3)];t=+m[2];y=+m[3]}}
  if(!m||!mo||!(t>=1&&t<=31))return '';if(y<100)y+=2000;return y+'-'+pad2(mo)+'-'+pad2(t)}
function sbBankZahl(v){v=String(v==null?'':v).trim();if(!v)return 0;var neg=/^\(.*\)$/.test(v)||/^[-\u2212]/.test(v)||/[-\u2212]$/.test(v)||/\bDR\.?$/i.test(v);
  var n=num(v.replace(/[()\u2212+-]/g,'').replace(/[^\d.,'\u2019\s\u00a0\u202f]/g,''));return isFinite(n)?(neg?-Math.abs(n):n):0}
function sbBankCsv(text,quelle){var c=sbCsv(text),R=c.rows,hi=-1,i;
  for(i=0;i<Math.min(R.length,25)&&hi<0;i++){var dd=false,bb=false;R[i].forEach(function(h){h=String(h).trim();if(!h||h.length>40)return;
      if(SB_BK.dt.test(h))dd=true;if((SB_COL.amt.test(h)&&!SB_COL.noamt.test(h))||SB_BK.cr.test(h)||SB_BK.db.test(h))bb=true});if(dd&&bb)hi=i}
  if(hi<0)return null;
  var H=R[hi].map(function(h){return String(h).trim()}),col={dt:-1,amt:-1,cr:-1,db:-1,ccy:-1,id:-1,txt:[]};
  var buch=H.some(function(x){return SB_BK.dt.test(x)&&!SB_BK.wert.test(x)});
  H.forEach(function(h,k){if(!h||SB_BK.sal.test(h))return;
    if(SB_BK.wert.test(h)&&!SB_COL.amt.test(h)){if(!buch&&col.dt<0&&SB_BK.dt.test(h))col.dt=k;else if(!buch&&col.dt<0&&/^valuta$/i.test(h))col.dt=k;return}
    if(SB_BK.dt.test(h)){if(col.dt<0)col.dt=k;return}
    if(/^(währung|waehrung|whg\.?|currency|ccy|devise|moneda)$/i.test(h)){if(col.ccy<0)col.ccy=k;return}
    var cr=SB_BK.cr.test(h),db=SB_BK.db.test(h);
    if(cr&&db){if(col.amt<0)col.amt=k;return}
    if(cr){if(col.cr<0)col.cr=k;return}
    if(db){if(col.db<0)col.db=k;return}
    if(SB_COL.amt.test(h)&&!SB_COL.noamt.test(h)){if(col.amt<0)col.amt=k;return}
    if(col.id<0&&SB_COL.id.test(h)){col.id=k;return}
    if(SB_BK.txt.test(h)||SB_COL.txt.test(h))col.txt.push(k)});
  if(col.dt<0||(col.amt<0&&col.cr<0&&col.db<0))return null;
  return sbBankZeilen(R,hi,col,H,quelle)}
function sbBankZeilen(R,hi,col,H,quelle){var out=[],seen={},skip=0,cur=sbCur();
  R.slice(hi+1).forEach(function(r){var dt=sbBankDatum(r[col.dt]),b=0;
    if(col.cr>=0||col.db>=0){var g=col.cr>=0?Math.abs(sbBankZahl(r[col.cr])):0,l=col.db>=0?Math.abs(sbBankZahl(r[col.db])):0;b=g-l;if(!g&&!l&&col.amt>=0)b=sbBankZahl(r[col.amt])}
    else b=sbBankZahl(r[col.amt]);
    if(!dt||!isFinite(b)||b===0){skip++;return}
    var txt=col.txt.map(function(q){return r[q]}).concat(col.id>=0?[r[col.id]]:[]).filter(function(x){return String(x||'').trim()}).join(' ').replace(/\s+/g,' ').trim();
    var ccy=col.ccy>=0?String(r[col.ccy]||'').trim().toUpperCase():'';if(ccy===cur||!/^[A-Z]{3}$/.test(ccy))ccy='';
    var base=col.id>=0&&String(r[col.id]||'').trim()?quelle+'|'+String(r[col.id]).trim():quelle+'|'+dt+'|'+r2(b)+'|'+txt;seen[base]=(seen[base]||0)+1;
    out.push({id:base+(seen[base]>1?'#'+seen[base]:''),dt:dt,betrag:r2(Math.abs(b)),cd:b<0?'DBIT':'CRDT',ccy:ccy,ref:'',text:txt,typ:quelle})});
  var sp=[H[col.dt]];if(col.cr>=0)sp.push(H[col.cr]);if(col.db>=0)sp.push(H[col.db]);if(col.amt>=0&&col.cr<0&&col.db<0)sp.push(H[col.amt]);if(col.ccy>=0)sp.push(H[col.ccy]);col.txt.forEach(function(q){sp.push(H[q])});
  return {eintraege:out,skip:skip,geteilt:col.cr>=0&&col.db>=0,spalten:'Spalten: '+sp.filter(Boolean).join(', ')}}
var sbCsvZahlungenV2372=sbCsvZahlungen;
sbCsvZahlungen=function(text,quelle){var b=null;try{b=sbBankCsv(text,quelle)}catch(e){b=null}
  if(b&&b.geteilt&&b.eintraege.length)return b;                       /* Gutschrift und Belastung in zwei Spalten: Bank-Auszug */
  var r=sbCsvZahlungenV2372.apply(this,arguments);
  if(r&&r.eintraege&&r.eintraege.length){r.eintraege.forEach(function(e){if(e.ccy&&!/^[A-Z]{3}$/.test(e.ccy))e.ccy=''});return r}
  if(b&&b.eintraege.length)return b;                                  /* Vorspann-Zeilen, Datum mit Monatsnamen */
  return r};
/* ===== 2.38: Die Startseite erneuert sich nach Mitternacht von selbst =====
   Blieb die App über Nacht offen (Tablet in der Werkstatt), stand am Morgen noch das Datum von gestern unter «Heute», bis man etwas antippte. */
var TAG_GEZ='';
setInterval(function(){try{var h=todayISO();if(!TAG_GEZ){TAG_GEZ=h;return}if(h===TAG_GEZ)return;
  if(typeof Auth==='undefined'||!Auth.unlocked){TAG_GEZ=h;return}
  if(document.querySelector('#scrim')||document.getElementById('loeschRad'))return;            /* offenes Fenster nicht stören: später nochmals */
  var ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return;
  TAG_GEZ=h;stay()}catch(e){}},20000);
/* ===== 2.38: Bank-Datei am richtigen Ort =====
   Unter «Zahlungseingänge abgleichen» liess sich nur die Bank-Datei im XML-Format wählen. Ein Auszug als CSV wurde dort abgelehnt,
   obwohl die App ihn unter «Schnittstellen» lesen kann. Jetzt geht jede andere Datei von selbst dorthin; Fehler stehen bei der Karte. */
document.addEventListener('change',function(ev){var t=ev.target;if(!t||t.id!=='zahlFile')return;var f=t.files&&t.files[0];if(!f||/\.xml$/i.test(f.name||''))return;
  ev.stopImmediatePropagation();t.value='';
  (async function(){try{ZAHL=null;SB.msg=null;SB.ubl=null}catch(e){}
    try{await sbDatei(f)}catch(e){ZAHL={fehler:'Die Datei liess sich nicht lesen.'}}
    try{if(!ZAHL&&SB.msg&&SB.msg.err){ZAHL={fehler:SB.msg.err};SB.msg=null}}catch(e){}try{stay()}catch(e){}})()},true);
/* ===== 2.38: Beschädigte Einträge im Gerätespeicher: bleibender Hinweis statt kurzer Einblendung ===== */
function kaputtHinweis(n){toast(n+' Einträge konnten nicht entschlüsselt werden.');
  setTimeout(function(){try{if(!Auth.unlocked||document.querySelector('#scrim'))return;
    openDialog('<h2>Beschädigte Einträge</h2><p><b class="notr">'+n+'</b> Einträge auf diesem Gerät sind beschädigt und liessen sich nicht lesen. Alle anderen Daten sind da.</p><p>Fehlt dir etwas, hilft das letzte Backup (Admin › Daten &amp; Archiv › «Backup einpflegen»).</p><div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>',{center:true})}catch(e){}},4500)}
/* ===== 2.38: Bank-Auszug von Hand zuordnen =====
   Erkennt die App die Spalten eines Auszugs nicht, zeigt sie sie an: Man wählt, wo das Datum und wo der Betrag steht.
   Die Zuordnung merkt sich das Gerät je Kopfzeile; der nächste Auszug derselben Bank geht dann von selbst. */
var BKZ=null;
function bankZuKopf(R){for(var i=0;i<Math.min(R.length-1,25);i++){var Z=R[i].map(function(x){return String(x||'').trim()}),n=Z.filter(Boolean).length,n2=R[i+1].filter(function(x){return String(x||'').trim()}).length;
    if(n>=3&&n2>=2&&Z.every(function(x){return !x||!/^[-+]?[\d.,'\u2019\s]+$/.test(x)}))return i}return 0}
function bankZuSig(H){return H.map(function(h){return String(h||'').trim().toLowerCase()}).join('|').slice(0,400)}
function bankZuGemerkt(H){try{var o=JSON.parse(lsGet('davidsapp.bankcsv')||'{}'),m=o[bankZuSig(H)];return Array.isArray(m)&&m.length===H.length?m:null}catch(e){return null}}
function bankZuMerken(H,M){try{var o=JSON.parse(lsGet('davidsapp.bankcsv')||'{}'),k=Object.keys(o);while(k.length>=20)delete o[k.shift()];o[bankZuSig(H)]=M;lsSet('davidsapp.bankcsv',JSON.stringify(o))}catch(e){}}
function bankZuLesen(R,hi,M,quelle){var col={dt:M.indexOf('dt'),amt:M.indexOf('amt'),cr:M.indexOf('cr'),db:M.indexOf('db'),ccy:M.indexOf('ccy'),id:-1,txt:[]};M.forEach(function(v,i){if(v==='txt')col.txt.push(i)});
  if(col.dt<0||(col.amt<0&&col.cr<0&&col.db<0))return null;return sbBankZeilen(R,hi,col,R[hi].map(function(h){return String(h||'').trim()}),quelle)}
function bankZuDialog(text,name){var R=sbCsv(text).rows;if(!R||R.length<2)return false;var hi=bankZuKopf(R),H=R[hi].map(function(h){return String(h||'').trim()});if(H.length<2||R.length-hi<2)return false;
  var ex=R.slice(hi+1,hi+4),dt=false,M=bankZuGemerkt(H)||H.map(function(h){var v=!h||SB_BK.sal.test(h)?'':(SB_BK.wert.test(h)&&!SB_COL.amt.test(h))?'':SB_BK.dt.test(h)?'dt':(SB_BK.cr.test(h)&&SB_BK.db.test(h))?'amt':SB_BK.cr.test(h)?'cr':SB_BK.db.test(h)?'db':(SB_COL.amt.test(h)&&!SB_COL.noamt.test(h))?'amt':(SB_BK.txt.test(h)||SB_COL.txt.test(h))?'txt':'';if(v==='dt'){if(dt)v='';dt=true}return v});
  BKZ={R:R,hi:hi,H:H,name:name};
  var F=[['','– überspringen –'],['dt','Datum'],['amt','Betrag (Minus = Belastung)'],['cr','Gutschrift (Eingang)'],['db','Belastung (Ausgang)'],['txt','Text'],['ccy','Währung']];
  var h='<h2>Bank-Auszug: Spalten zuordnen</h2><p>Die App hat die Spalten dieser Datei nicht von selbst erkannt. Bitte bei jeder Spalte wählen, was darin steht. Nötig sind das Datum und der Betrag.</p><p class="hint notr" style="margin:-6px 0 10px">'+esc(name)+'</p><div class="tablewrap"><table class="mini"><thead><tr><th>Spalte</th><th>Beispiel</th><th>Feld</th></tr></thead><tbody>';
  H.forEach(function(col,i){h+='<tr><td data-l="Spalte"><b class="notr">'+esc(col||('#'+(i+1)))+'</b></td><td data-l="Beispiel" class="hint notr">'+esc(ex.map(function(r){return r[i]}).filter(function(x){return String(x||'').trim()}).slice(0,2).join(' · ')||'–')+'</td><td data-l="Feld"><select data-bkz="'+i+'" aria-label="Feld">'+F.map(function(f){return '<option value="'+f[0]+'"'+(M[i]===f[0]?' selected':'')+'>'+f[1]+'</option>'}).join('')+'</select></td></tr>'});
  h+='</tbody></table></div><p class="err" id="bkzErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" id="bkzGo">Einlesen</button></div>';
  openDialog(h,{wide:true});var b=document.getElementById('bkzGo');if(b)b.addEventListener('click',bankZuGo);return true}
function bankZuGo(){if(!BKZ)return;var M=BKZ.H.map(function(x,i){var s=document.querySelector('[data-bkz="'+i+'"]');return s?s.value:''}),err=document.getElementById('bkzErr'),n=function(v){return M.filter(function(x){return x===v}).length};
  if(n('dt')!==1||(n('amt')+n('cr')+n('db'))<1||n('amt')>1||n('cr')>1||n('db')>1||n('ccy')>1){if(err)err.textContent='Bitte genau eine Spalte für das Datum wählen und eine für den Betrag (oder je eine für Gutschrift und Belastung).';return}
  var r=bankZuLesen(BKZ.R,BKZ.hi,M,'Liste '+BKZ.name);
  if(!r||!r.eintraege.length){if(err)err.textContent='Mit dieser Zuordnung wurden keine Zahlungen gefunden. Stimmen die Spalten für Datum und Betrag?';return}
  bankZuMerken(BKZ.H,M);var nm=BKZ.name;BKZ=null;closeDialog();sbZahlVorschau(r,nm,'Zahlungsliste (CSV)')}
var sbTextV238=sbText;
sbText=function(text,name){try{var s=String(text||'').replace(/^\s+/,'');if(s&&s[0]!=='<'){var R=sbCsv(text).rows;
    if(R&&R.length>1){var hi=bankZuKopf(R),H=R[hi].map(function(h){return String(h||'').trim()}),gm=bankZuGemerkt(H);
      if(gm){var g=bankZuLesen(R,hi,gm,'Liste '+name);if(g&&g.eintraege.length)return sbZahlVorschau(g,name,'Zahlungsliste (CSV)')}
      var r=sbCsvZahlungen(text,'Liste '+name);if(r&&r.fehler&&/^Spalten/.test(r.fehler)&&bankZuDialog(text,name)){try{SB.msg=null;stay()}catch(e){}return}}}}catch(e){console.warn(e)}
  return sbTextV238.apply(this,arguments)};
/* ===== 2.38: Die Uhr des Geräts geht falsch =====
   Das Datum auf Rechnungen kommt von der Uhr des Geräts. Beim Abgleich fragt die App den Server alle paar Stunden nach seiner Zeit
   (die Antwort gibt es schon lange, sync.php bleibt gleich) und warnt, wenn die Uhren mehr als 15 Minuten auseinanderliegen.
   Ohne Server: Liegt die Uhr vor dem Tag, an dem diese Version gebaut wurde, geht sie sicher falsch. */
var UHRF={am:0,gezeigt:0,d:0};
function uhrHinweis(srvMs){try{if(Date.now()-UHRF.gezeigt<12*3600000)return;UHRF.gezeigt=Date.now();
    var z='<p>Die Uhr dieses Geräts geht falsch. Bitte Datum und Uhrzeit in den Einstellungen des Geräts prüfen. Sonst stimmt das Datum auf Rechnungen und Terminen nicht.</p><p class="hint"><span>Dieses Gerät</span>: <b class="notr">'+esc(fmtStamp(Date.now()))+'</b>'+(srvMs?'<br><span>Server</span>: <b class="notr">'+esc(fmtStamp(srvMs))+'</b>':'')+'</p>';
    if(Auth.unlocked&&!document.querySelector('#scrim')&&!document.getElementById('loeschRad'))openDialog('<h2>Uhr prüfen</h2>'+z+'<div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>',{center:true});
    else toast('Die Uhr dieses Geräts geht falsch. Bitte Datum und Uhrzeit prüfen.')}catch(e){}}
function uhrBauTag(){try{var t=Date.parse(appMeta('servicemappe-stand')+'T00:00:00Z');if(t&&Date.now()<t-2*86400000){uhrHinweis(0);return true}}catch(e){}return false}
async function uhrPruefen(){try{if(Date.now()-UHRF.am<6*3600000)return;UHRF.am=Date.now();if(uhrBauTag())return;if(!srvBereit())return;
    var t0=Date.now(),j=await (await srvFetch('a=ping',{timeout:15000})).json(),t1=Date.now();if(!j||!(j.zeit>1e9)||t1-t0>20000)return;
    UHRF.d=(t0+t1)/2-j.zeit*1000;if(Math.abs(UHRF.d)>15*60000)uhrHinweis(j.zeit*1000+(t1-t0)/2);else if(Math.abs(UHRF.d)<5*60000&&uhrZurueck())uhrFrei()}catch(e){}}
var srvAbgleichV238=srvAbgleich;
srvAbgleich=async function(){var r=await srvAbgleichV238.apply(this,arguments);try{if(r)uhrPruefen()}catch(e){}return r};
setTimeout(function(){try{if(typeof Auth!=='undefined'&&Auth.unlocked)uhrBauTag()}catch(e){}},20000);
/* ===== 2.38: «Rückgängig» nach dem Löschen =====
   Nach dem Bestätigen läuft 12 Sekunden ein Rad. So lange ist die App gesperrt, und «Rückgängig» bricht ab. Erst danach wird gelöscht.
   Wird die App in dieser Zeit gesperrt oder geschlossen, wird nichts gelöscht. */
function loeschSek(){var v=window.__loeschSek;return typeof v==='number'&&v>=0?v:12}
var LRAD=null;
function loeschRad(fn){var sek=loeschSek();if(!sek){fn();return}if(LRAD){try{LRAD.zurueck(true)}catch(e){}}
  var d=document.createElement('div'),U=326.7;d.id='loeschRad';d.setAttribute('role','alertdialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','lradT');
  d.innerHTML='<div class="lrad-k"><div class="lrad-r"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="lrad-b"/><circle cx="60" cy="60" r="52" class="lrad-f" style="stroke-dasharray:'+U+';animation-duration:'+sek+'s"/></svg><b id="lradN" class="notr" aria-live="off">'+sek+'</b></div><h2 id="lradT">Wird gleich gelöscht</h2><p>Solange das Rad läuft, lässt sich das Löschen rückgängig machen.</p><button type="button" class="btn primary wide" id="lradU">Rückgängig</button></div>';
  document.body.appendChild(d);
  var ende=Date.now()+sek*1000,fertig=false,alt=document.activeElement,tm=0;
  function zu(){if(fertig)return false;fertig=true;clearInterval(tm);document.removeEventListener('keydown',taste,true);try{d.remove()}catch(e){}LRAD=null;return true}
  function zurueck(still){if(zu()&&still!==true){toast('Nicht gelöscht.');try{if(alt&&alt.focus&&document.contains(alt))alt.focus()}catch(e){}}}
  function weiter(){if(!zu())return;try{if(typeof Auth!=='undefined'&&Auth&&!Auth.unlocked)return}catch(e){}try{fn()}catch(e){console.error(e)}}
  function taste(ev){if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();zurueck()}else{var b=document.getElementById('lradU');if(ev.key==='Tab'){ev.preventDefault();if(b)b.focus()}else if(ev.target!==b){ev.preventDefault();ev.stopPropagation()}}}
  tm=setInterval(function(){var r=Math.ceil((ende-Date.now())/1000),n=document.getElementById('lradN');if(n)n.textContent=String(Math.max(0,r));if(Date.now()>=ende)weiter()},200);
  document.addEventListener('keydown',taste,true);
  var b=document.getElementById('lradU');b.addEventListener('click',function(){zurueck()});setTimeout(function(){try{b.focus()}catch(e){}},30);
  LRAD={zurueck:zurueck,weiter:weiter}}
var confirmDialogV238=confirmDialog;
confirmDialog=function(title,text,okLabel,fn,danger){var f=fn;
  if(typeof fn==='function'&&/(löschen|entfernen|leeren)\?\s*$/i.test(String(title||'')))f=function(){var t=this,a=arguments;loeschRad(function(){fn.apply(t,a)})};
  return confirmDialogV238.call(this,title,text,okLabel,f,danger)};
var zrSchrittV238=zrSchritt;
zrSchritt=function(){if(LRAD){LRAD.zurueck();return true}return zrSchrittV238.apply(this,arguments)};
/* ===== 2.38: Standardgrössen für Knöpfe und Querformat am Handy =====
   Knöpfe: kleine Knöpfe 40 Punkte hoch (bisher 36), runde Knöpfe 40 (bisher 34), winzige Zeichen («?», Verweis) mit grösserer Tippfläche.
   Querformat am Handy: Der orange Balken, die Kopfzeile und die Leiste unten nahmen zusammen 213 von 360 Punkten; jetzt rund 130. */
(function(){try{var st=document.createElement('style');st.id='st238';st.textContent=
  'body .btn.sm{min-height:40px}body .faltp{width:40px;height:40px}body .falt>h2{min-height:40px}body .perschips .chip{min-height:40px}body td.unk .chip{min-width:40px}body .kmtpl .btn{min-height:40px}body .sbar{min-height:40px}body .awnav .btn.sm{min-width:40px}body .back{min-width:40px}body .linkbtn.vwbtn{min-height:40px}'+
  'body .pgo{min-width:40px;min-height:40px}'+
  '#loeschRad{position:fixed;left:0;right:0;top:0;bottom:0;z-index:2147483000;background:rgba(8,28,32,.74);display:flex;align-items:center;justify-content:center;padding:20px}'+
  '#loeschRad .lrad-k{background:var(--surface,#fff);color:var(--ink,#111);border-radius:22px;padding:24px 22px 20px;max-width:340px;width:100%;text-align:center;box-shadow:0 18px 60px rgba(0,0,0,.4)}'+
  '#loeschRad .lrad-r{position:relative;width:132px;height:132px;margin:0 auto 12px}#loeschRad svg{width:132px;height:132px;transform:rotate(-90deg);display:block}'+
  '#loeschRad .lrad-b{fill:none;stroke:var(--line-strong,#ccc);stroke-width:10;opacity:.5}#loeschRad .lrad-f{fill:none;stroke:var(--warn,#c0392b);stroke-width:10;stroke-linecap:round;animation-name:lradlauf;animation-timing-function:linear;animation-fill-mode:forwards}'+
  '#loeschRad .lrad-r b{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;font-size:46px;font-weight:600;font-variant-numeric:tabular-nums}'+
  '#loeschRad h2{margin:0 0 6px;font-size:21px}#loeschRad p{margin:0 0 16px;color:var(--ink-2,#555)}@keyframes lradlauf{from{stroke-dashoffset:0}to{stroke-dashoffset:326.7}}'+
  '@media (orientation:landscape) and (max-height:480px){body .lzbar{padding-top:calc(4px + var(--sat));padding-bottom:4px;gap:10px}body .lzbar .lz-t span{display:none}body .lzbar .lz-ic{width:24px;height:24px}body .lzbar .lz-ic svg{width:24px;height:24px}body .lzbar .btn{min-height:36px;padding:0 14px;font-size:14px}'+
  'body .bar{min-height:46px;padding-top:3px;padding-bottom:3px}body .bar .btn,body .bar .iconbtn{min-height:40px;height:40px}body .bar .iconbtn{width:40px}'+
  'body .bnav{padding-top:2px;padding-bottom:2px}body .bnav button{min-height:40px;padding:2px;flex-direction:row;justify-content:center;gap:7px}body .bnav button svg{width:22px;height:22px}body .bnav button .nb{position:static;flex:none;margin:0}'+
  'body .dialog{max-height:calc(100% - 12px);padding-top:14px;padding-bottom:0}body .dialog h2{font-size:22px}body .dialog>*:last-child:not(.foot){margin-bottom:14px}body .dialog .foot{position:sticky;bottom:0;z-index:3;background:var(--surface);margin-top:10px;padding:8px 0 10px}'+
  '#loeschRad .lrad-k{display:grid;grid-template-columns:auto 1fr;column-gap:18px;align-items:center;max-width:520px;text-align:start}#loeschRad .lrad-r{grid-row:1 / span 3;margin:0;width:104px;height:104px}#loeschRad svg{width:104px;height:104px}#loeschRad p{margin-bottom:10px}}';
  document.head.appendChild(st)}catch(e){}})();
/* ===== 2.38: Datum nach Landesart =====
   Bisher stand das Datum überall als TT.MM.JJJJ. Jetzt kann der Inhaber wählen, wie das Datum geschrieben wird –
   in der App (gewohnt) und auf den Dokumenten (für das Land). Bei einem Umzug ins Ausland bleibt die App gewohnt,
   die Dokumente passen sich dem neuen Land an. Alte Rechnungen bleiben unverändert (TT.MM.JJJJ), damit ein
   Nachdruck Zeichen für Zeichen gleich bleibt. */
var DS_LAND={US:'us',PH:'us',SE:'iso',JP:'iso',CN:'iso',TW:'iso',HK:'iso',KR:'iso'};
function datStilLand(l){return (l==='CH'||l==='LI'||l==='DE'||l==='AT')?'de':(DS_LAND[l]||'sl')}
function datStilGut(w){return w==='de'||w==='sl'||w==='us'||w==='iso'?w:''}
function datStilFirma(){try{var s=settings();return datStilGut(s.datStil)||datStilLand(landOf(s))}catch(e){return 'de'}}
function datStilDokFirma(){try{var s=settings();return datStilGut(s.datStilDok)||datStilFirma()}catch(e){return 'de'}}
function zahlStilDokFirma(){try{var s=settings(),w=s.zahlStilDok;return (w==='a'||w==='b'||w==='c'||w==='d')?w:zahlStilFirma()}catch(e){return zahlStilFirma()}}
var DSX=null;
function datStilAktiv(){return DSX||datStilFirma()}
function fmtDateStil(v,st){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');if(!m)return (v||'');st=st||datStilAktiv();var y=m[1],mo=m[2],d=m[3];
  return st==='iso'?y+'-'+mo+'-'+d:st==='us'?mo+'/'+d+'/'+y:st==='sl'?d+'/'+mo+'/'+y:d+'.'+mo+'.'+y}
function datBsp(st){return fmtDateStil('2026-12-28',st)}
function datSelectHTML(){var ad=isAdmin(),O=[['de','28.12.2026'],['sl','28/12/2026'],['us','12/28/2026'],['iso','2026-12-28']];
  function sel(feld,cur,lab,hint){return '<label class="fld"><span class="lab">'+lab+'</span><select data-sprw="'+feld+'" class="notr"'+(ad?'':' disabled')+'>'+O.map(function(x){return '<option value="'+x[0]+'"'+(cur===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select><span class="fhint">'+hint+'</span></label>'}
  return sel('datum',datStilFirma(),'Datum in der App','So steht das Datum auf dem Bildschirm.')+
         sel('datumdok',datStilDokFirma(),'Datum auf Dokumenten','Auf Rechnungen usw. Nach einem Umzug ins Ausland das Format des neuen Landes.')}
/* Die bestehende Zahlen-Auswahl um «auf Dokumenten» und um die Datums-Auswahl ergänzen */
var zahlSelectHTML_v238=zahlSelectHTML;
zahlSelectHTML=function(){var ad=isAdmin(),O=[['d',"1'234.50"],['a','1,234.50'],['b','1.234,50'],['c','1\u00a0234,50']];
  function sel(feld,cur,lab,hint){return '<label class="fld"><span class="lab">'+lab+'</span><select data-sprw="'+feld+'" class="notr"'+(ad?'':' disabled')+'>'+O.map(function(x){return '<option value="'+x[0]+'"'+(cur===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select><span class="fhint">'+hint+'</span></label>'}
  return sel('zahl',zahlStilFirma(),'Zahlen in der App','So stehen Beträge auf dem Bildschirm.')+
         sel('zahldok',zahlStilDokFirma(),'Zahlen auf Dokumenten','Auf Rechnungen usw. Nach einem Umzug ins Ausland das Format des neuen Landes.')+
         datSelectHTML()}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||!isAdmin())return;var w=t.dataset.sprw;
  if(w==='datum'){var s=settings();s.datStil=datStilGut(t.value);saveSettings(s);toast('Gespeichert');stay()}
  else if(w==='datumdok'){var s=settings();s.datStilDok=datStilGut(t.value);saveSettings(s);toast('Gespeichert');stay()}
  else if(w==='zahldok'){var s=settings();s.zahlStilDok=(t.value==='a'||t.value==='b'||t.value==='c'||t.value==='d')?t.value:'';saveSettings(s);toast('Gespeichert');stay()}});
/* Daten-, Buchhaltungs-, Steuer- und Bankdateien behalten ein festes Datumsformat (TT.MM.JJJJ wie bisher):
   Sie gehen an die Treuhand oder in andere Programme und dürfen sich nicht ändern, wenn der Inhaber die Anzeige
   umstellt. Nur die Dokumente für Kunden (Rechnungen usw.) richten sich nach dem Land. */
function mitFestdatum(fn){return function(){var q=DSX;DSX='de';try{var r=fn.apply(this,arguments);if(r&&typeof r.then==='function')return r.finally(function(){DSX=q});DSX=q;return r}catch(e){DSX=q;throw e}}}
try{exportCsv=mitFestdatum(exportCsv)}catch(e){}
try{exportJson=mitFestdatum(exportJson)}catch(e){}
try{exportBackup=mitFestdatum(exportBackup)}catch(e){}
try{steuerExport=mitFestdatum(steuerExport)}catch(e){}
try{steuerJahrExport=mitFestdatum(steuerJahrExport)}catch(e){}
try{steuerOffenePosten=mitFestdatum(steuerOffenePosten)}catch(e){}
try{bilExport=mitFestdatum(bilExport)}catch(e){}
try{thExport=mitFestdatum(thExport)}catch(e){}
try{etExport=mitFestdatum(etExport)}catch(e){}
try{lstExport=mitFestdatum(lstExport)}catch(e){}
try{umExport=mitFestdatum(umExport)}catch(e){}
try{umExportHTML=mitFestdatum(umExportHTML)}catch(e){}
try{umIcsExport=mitFestdatum(umIcsExport)}catch(e){}
try{sbUblSpeichern=mitFestdatum(sbUblSpeichern)}catch(e){}
try{mwdDatei=mitFestdatum(mwdDatei)}catch(e){}
try{markExport=mitFestdatum(markExport)}catch(e){}
function heicDekodierbar(file){return new Promise(function(res){try{if(window.createImageBitmap){createImageBitmap(file).then(function(b){try{if(b&&b.close)b.close()}catch(e){}res(true)},function(){res(false)});return}}catch(e){}
  var im=new Image(),u=URL.createObjectURL(file);im.onload=function(){URL.revokeObjectURL(u);res(true)};im.onerror=function(){URL.revokeObjectURL(u);res(false)};im.src=u})}
var heicZuletzt=0;
function heicHinweis(){if(Date.now()-heicZuletzt<1800)return;heicZuletzt=Date.now();
  openDialog('<h2>iPhone-Foto (HEIC)</h2><p>Dieses Foto ist im iPhone-Format HEIC gespeichert. Dieses Gerät kann es nicht öffnen. Auf einem iPhone, iPad, Mac oder Android-Gerät öffnet die App solche Fotos von selbst.</p>'+
    '<p><b>So bekommst du ein JPG:</b></p>'+
    '<ol class="hilf"><li>Am einfachsten am iPhone umstellen: Einstellungen, Kamera, Formate, «Maximale Kompatibilität». Neue Fotos sind dann JPG.</li>'+
    '<li>Oder das Foto per E-Mail oder Nachricht an dich selbst schicken; dabei wird es meist in JPG umgewandelt.</li>'+
    '<li>Am Windows-PC: das Foto in «Fotos» öffnen und über «Speichern unter» als JPG sichern.</li></ol>'+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>',{center:true,wide:true})}
/* Sicherheitsnetz für alle Foto-Felder (auch die, die nicht über daLesen gehen): nicht lesbares HEIC -> Anleitung */
document.addEventListener('change',function(ev){var inp=ev.target;if(!inp||inp.tagName!=='INPUT'||inp.type!=='file'||!inp.files||!inp.files.length)return;
  var fs=Array.prototype.slice.call(inp.files);
  (async function(){for(var i=0;i<fs.length;i++){var f=fs[i];
    if(f&&!/^image\/(jpeg|png|gif|webp)$/.test(f.type||'')&&await daHeic(f)&&!(await heicDekodierbar(f))){heicHinweis();return}}})()},true);
function srvDateiDialog(){
  openDialog('<h2>Server-Datei erzeugen</h2>'+
    '<p>Die App erzeugt die Datei für deinen Webspace. Lade sie dort hoch und trage oben die Adresse ein.</p>'+
    '<label class="fld wide"><span class="lab">Dateiname</span><input id="srvPhpName" value="sync.php" autocapitalize="off" autocomplete="off" spellcheck="false" class="notr"></label>'+
    '<p class="fhint">Für ein zweites Team auf demselben Webspace einen anderen Namen wählen, zum Beispiel team2.php. Jede Datei hat dann ihre eigenen Daten und ihren eigenen Briefanger, und die Teams stören sich nicht.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" id="srvPhpGo">Herunterladen</button></div>',{center:true});
  var b=document.getElementById('srvPhpGo');if(b)b.addEventListener('click',srvDateiGo)}
async function srvDateiGo(){var el=document.getElementById('srvPhpName');
  var name=String(el&&el.value||'sync.php').trim().replace(/[^A-Za-z0-9_.-]/g,'');
  if(!/\.php$/i.test(name))name=(name.replace(/\.+$/,'')||'sync')+'.php';
  if(name.length<5)name='sync.php';
  var f=srvFelder();if(!f.token||f.token.length<20){f.token=srvNeuerCode();var t2=$('#srvToken');if(t2)t2.value=f.token;srvSpeichern(f)}
  closeDialog();
  if(await saveFile(name,SRV_PHP.replace("'__ZUGANG__'","'"+(await srvHash(f.token))+"'"),'text/plain'))
    toast(uiSatzText('@ gespeichert. Auf den Webspace laden, dann oben die Adresse (\u2026/@) eintragen und «Verbindung testen».',name,name))}
/* ===== 2.38: Umzug der Firma =====
   Ein «Muster» ist ein gespeicherter Satz Firmenangaben (Adresse, Land, Währung, Steuer, Bank, Datum/Zahlen).
   Zieht die Firma um, wird das bisherige Muster gesichert; Aufträge von vor dem Stichtag rechnen und drucken
   weiter nach dem alten Muster, neue nach dem neuen. Dokumente merken sich ihr Muster beim Erstellen (snap),
   darum bleiben Nachdrucke gleich. */
try{if(typeof KINDS==='object'&&KINDS&&!KINDS.muster)KINDS.muster=1}catch(e){}
function auftragDatum238(a){try{if(a&&a.rechnung&&a.rechnung.direkt&&a.rechnung.datum)return a.rechnung.datum;return (a&&a.datum)||(a&&a.createdAt?isoOf(a.createdAt):'')||(a&&a.rechnung&&a.rechnung.datum)||todayISO()}catch(e){return todayISO()}}
function musterListe(){try{return recs('muster').filter(function(m){return m&&!m.deleted&&m.s}).sort(function(a,b){return String(a.stichtag||'').localeCompare(String(b.stichtag||''))})}catch(e){return []}}
function musterSettings(id){var m=rec(id);return (m&&m.kind==='muster'&&!m.deleted&&m.s)||null}
function musterOf(a){if(!a)return null;
  if(a.muster){if(a.muster==='jetzt')return null;var m=rec(a.muster);if(m&&m.kind==='muster'&&!m.deleted&&m.s)return m}
  var L=musterListe();if(!L.length)return null;var d=auftragDatum238(a);
  for(var i=0;i<L.length;i++){if(d < L[i].stichtag)return L[i]}return null}
var MUSX=null;
var settingsVorMus=settings;
settings=function(){if(MUSX){var ms=musterSettings(MUSX);if(ms){var o={},k;for(k in DEFAULT_SETTINGS)o[k]=DEFAULT_SETTINGS[k];for(k in ms)o[k]=ms[k];return o}}return settingsVorMus.apply(this,arguments)};
var einstWertVorMus=einstWert;
einstWert=function(k){if(MUSX){var ms=musterSettings(MUSX);if(ms&&(k in ms))return ms[k]}return einstWertVorMus.apply(this,arguments)};
var CURvorMus=CUR;
CUR=function(){if(MUSX){var ms=musterSettings(MUSX);if(ms&&ms.waehrung)return ms.waehrung}return CURvorMus.apply(this,arguments)};
var makeDocVorMus=makeDoc;
makeDoc=function(a,typ,e,opt){var p=MUSX;try{var m=musterOf(a);MUSX=m?m.id:null;return makeDocVorMus.apply(this,arguments)}finally{MUSX=p}};
/* Einen Umzug durchführen: aktuelle Angaben als Muster sichern, neue Angaben übernehmen */
function umzugDurchfuehren(opt){
  var alt=clone(settingsVorMus());
  var mu=newRec('muster',{stichtag:opt.stichtag,mode:opt.mode||'auslaufen',auslaufBis:opt.auslaufBis||'',dokAbsender:opt.dokAbsender||'alt',label:opt.label||'',s:alt,erstelltAm:todayISO()});
  touch(mu,{now:true,meta:true});
  var s=settingsVorMus();if(opt.neu)for(var k in opt.neu)s[k]=opt.neu[k];s.musterStichtag=opt.stichtag;saveSettings(s);
  try{CURC.v=null;ZSC.v=null;W_FD={}}catch(e){}
  return mu}
/* Für die Anzeige eines bestimmten Auftrags das richtige Muster einschalten (Wert von fn zurückgeben) */
function mitMuster(a,fn){var p=MUSX;try{var m=musterOf(a);MUSX=m?m.id:null;return fn()}finally{MUSX=p}}
function musterCur(a){try{var m=musterOf(a);return (m&&m.s&&m.s.waehrung)||CURvorMus()}catch(e){return CURvorMus()}}
/* ===== 2.38: Umzug – Oberfläche (Admin › Umzug) ===== */
function uzCountrySelect(id,val){var dn;try{dn=new Intl.DisplayNames([(typeof uiLang==='function'?uiLang():'de')],{type:'region'})}catch(e){}
  var L=TEL_CC.map(function(x){var nm=x[0];try{if(dn)nm=dn.of(x[0])}catch(e){}return [x[0],nm||x[0]]}).sort(function(a,b){return a[0]==='CH'?-1:b[0]==='CH'?1:a[1].localeCompare(b[1])});
  try{L.push([LAND_X,landXName((typeof uiLang==='function'?uiLang():'de'))])}catch(e){}
  return '<select id="'+id+'" class="notr">'+L.map(function(x){return '<option value="'+esc(x[0])+'"'+(x[0]===val?' selected':'')+'>'+esc(x[1])+' ('+esc(x[0])+')</option>'}).join('')+'</select>'}
function uzCurSelect(id,val){return '<select id="'+id+'" class="notr">'+APP_CURS.map(function(c){return '<option value="'+c[0]+'"'+(c[0]===val?' selected':'')+'>'+esc(c[0]+' \u2013 '+c[1])+'</option>'}).join('')+'</select>'}
function offeneImMuster(m){try{return recs('auftrag').filter(function(a){if(!a||a.deleted||!a.rechnung)return false;var mm=musterOf(a);return mm&&mm.id===m.id&&!reBezahlt(a.rechnung)}).length}catch(e){return 0}}
function umzugUntertitel(){var L=musterListe();return L.length?(L.length===1?'1 früheres Muster':L.length+' frühere Muster'):'Adresse, Land, Währung wechseln'}
function umzugCardHTML(){var L=musterListe(),s=settingsVorMus();
  var h='<div class="card"><h2>Umzug der Firma</h2>'+
    '<p class="hint">Zieht die Firma um oder wechselt Land und Währung, bleiben alte Aufträge nach dem bisherigen Muster abrechenbar \u2013 auch steuerlich. Neue Aufträge laufen nach dem neuen Muster. Dokumente behalten ihre Angaben, Nachdrucke bleiben gleich.</p>'+
    '<div class="falt"><h2>Jetziges Muster</h2><div class="fcont"><div class="mini notr"><b>'+esc(s.firma||'')+'</b><br>'+esc(s.adresse||'')+'<br>'+esc(s.land||landOf(s))+' \u00b7 '+esc(s.waehrung||CUR())+' \u00b7 '+esc(String(s.mwst))+'% MWST</div></div></div>';
  if(L.length){h+='<h3 style="margin:14px 0 6px">Frühere Muster</h3>';
    L.slice().reverse().forEach(function(m){var o=offeneImMuster(m);
      h+='<div class="falt nocur"><h2 class="notr nocur">'+esc(m.label||('bis '+fmtDate(m.stichtag)))+'</h2><div class="fcont nocur"><div class="mini nocur"><span class="notr"><b>'+esc(m.s.firma||'')+'</b> \u00b7 '+esc(m.s.waehrung||'')+' \u00b7 bis '+esc(fmtDate(m.stichtag))+(m.mode==='behalten'?'':(m.auslaufBis?' \u00b7 ':''))+'</span>'+(m.mode==='behalten'?' \u2013 wird behalten':(m.auslaufBis?'auslaufen bis <span class="notr">'+esc(fmtDate(m.auslaufBis))+'</span>':''))+
        '<br>'+(o===1?'<span>1 offener Auftrag in diesem Muster</span>':'<span class="notr">'+o+'</span> offene Aufträge in diesem Muster')+'</div></div></div>'});}
  try{var _ug=s.umzugGeplant;if(_ug&&_ug.stichtag)h+='<div class="note" style="margin:12px 0 0">'+uiSatz('Vorgemerkt: Ab @ gelten die neuen Angaben (@, @). Bis dahin bleibt alles wie bisher.',fmtDate(_ug.stichtag),esc((_ug.neu||{}).firma||''),esc((_ug.neu||{}).waehrung||''))+' <button type="button" class="linkbtn" data-act="umzug-absagen">Vormerkung löschen</button></div>'}catch(e){}
  if(L.length)h+='';
  h+='<div class="actions" style="margin-top:14px"><button type="button" class="btn primary" data-act="umzug-start">'+(L.length?'Weiterer Umzug':'Umzug starten')+'</button></div></div>';
  return h}
function umzugAssistent(){var s=settingsVorMus();
  var h='<h2>Umzug der Firma</h2><p>Fülle nur aus, was sich ändert \u2013 der Rest bleibt wie bisher. Aufträge von vor dem Stichtag rechnen und drucken weiter nach dem bisherigen Muster.</p>'+
    '<label class="fld"><span class="lab">Ab wann gilt das Neue? (Stichtag)</span><input type="date" id="uzStich" value="'+esc(todayISO())+'"></label>'+
    '<h3 style="margin:14px 0 4px">Neue Angaben</h3>'+
    '<label class="fld"><span class="lab">Land</span>'+uzCountrySelect('uzLand',s.land||landOf(s))+'</label>'+
    '<label class="fld"><span class="lab">Währung</span>'+uzCurSelect('uzCur',s.waehrung||CUR())+'</label>'+
    '<label class="fld"><span class="lab">Firma</span><input id="uzFirma" class="notr" value="'+esc(s.firma||'')+'"></label>'+
    '<div class="grid"><label class="fld"><span class="lab">Strasse</span><input id="uzStr" class="notr" value="'+esc(s.kStrasse||'')+'" autocomplete="off"></label><label class="fld"><span class="lab">Nr.</span><input id="uzNr" class="notr" value="'+esc(s.kHausnr||'')+'" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">PLZ</span><input id="uzPlz" class="notr" value="'+esc(s.kPlz||'')+'" autocomplete="off"></label><label class="fld"><span class="lab">Ort</span><input id="uzOrt" class="notr" value="'+esc(s.kOrt||'')+'" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Telefon</span><input id="uzTel" type="tel" class="notr" value="'+esc(s.telefon||'')+'" autocomplete="off"></label><label class="fld"><span class="lab">E-Mail</span><input id="uzMail" type="email" class="notr" value="'+esc(s.antwortMail||'')+'" autocomplete="off"></label></div>'+
    '<label class="fld"><span class="lab">MWST / Steuersatz (%)</span><input id="uzMwst" inputmode="decimal" class="notr" value="'+esc(String(s.mwst))+'"></label>'+
    '<label class="fld"><span class="lab">IBAN / Konto</span><input id="uzIban" class="notr" value="'+esc(s.iban||'')+'"></label>'+
    '<label class="fld"><span class="lab">UID / Steuernummer</span><input id="uzUid" class="notr" value="'+esc(s.uid||'')+'"></label>'+
    '<h3 style="margin:14px 0 4px">Bisheriges Muster</h3>'+
    '<label class="kechk"><input type="radio" name="uzMode" value="auslaufen" checked> <span>Auslaufen lassen \u2013 nur noch für die alten Aufträge</span></label>'+
    '<label class="fld" id="uzBisWrap" style="margin:4px 0 10px"><span class="lab">bis (leer = ohne Frist)</span><input type="date" id="uzBis"></label>'+
    '<label class="kechk"><input type="radio" name="uzMode" value="behalten"> <span>Behalten \u2013 auch für neue Aufträge im alten Land</span></label>'+
    '<div id="uzBeh" style="display:none;margin:4px 0 0"><label class="fld"><span class="lab">Absender auf Dokumenten des alten Musters</span><select id="uzAbs"><option value="alt">Alte Adresse (z. B. Zweigstelle)</option><option value="neu">Neue Adresse</option></select></label></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button type="button" class="btn primary" id="uzGo">Umzug speichern</button></div>';
  openDialog(h,{wide:true});
  function sync(){var mode=(document.querySelector('input[name=uzMode]:checked')||{}).value,bw=document.getElementById('uzBisWrap'),be=document.getElementById('uzBeh');
    if(bw)bw.style.display=(mode==='auslaufen')?'':'none';if(be)be.style.display=(mode==='behalten')?'':'none'}
  Array.prototype.forEach.call(document.querySelectorAll('input[name=uzMode]'),function(r){r.addEventListener('change',sync)});sync();
  var g=document.getElementById('uzGo');if(g)g.addEventListener('click',umzugSpeichern)}
function umzugSpeichern(){function v(id){var e=document.getElementById(id);return e?String(e.value||'').trim():''}
  var stich=v('uzStich');if(!stich){toast('Bitte einen Stichtag wählen.');return}
  var s0=settingsVorMus();
  if(stich<=(s0.musterStichtag||'')){toast('Der Stichtag muss nach dem letzten Umzug liegen.');return}
  var mode=(document.querySelector('input[name=uzMode]:checked')||{}).value||'auslaufen';
  var neu={land:v('uzLand')||s0.land,waehrung:v('uzCur')||s0.waehrung,firma:v('uzFirma'),kStrasse:v('uzStr'),kHausnr:v('uzNr'),kPlz:v('uzPlz'),kOrt:v('uzOrt'),iban:v('uzIban'),uid:v('uzUid')};neu.adresse=[[neu.kStrasse,neu.kHausnr].filter(Boolean).join(' '),[neu.kPlz,neu.kOrt].filter(Boolean).join(' ')].filter(Boolean).join(', ');if(v('uzTel'))neu.telefon=v('uzTel');if(v('uzMail'))neu.antwortMail=v('uzMail');try{if(neu.land!==(s0.land||landOf(s0))){var _tc=TEL_CC.filter(function(x){return x[0]===neu.land})[0];if(_tc)neu.telcc=_tc[1]}}catch(e){}
  var mw=num(v('uzMwst'));if(isFinite(mw)&&mw>=0)neu.mwst=mw;
  var label=(s0.firma||'')+' \u00b7 '+(s0.waehrung||CUR())+' (bis '+fmtDate(stich)+')';
  var opt={stichtag:stich,mode:mode,auslaufBis:(mode==='auslaufen'?v('uzBis'):''),dokAbsender:(mode==='behalten'?(v('uzAbs')||'alt'):'alt'),label:label,neu:neu};
  confirmDialog('Umzug speichern?',uiSatz('Ab @ gelten die neuen Angaben (@, @). Alte Aufträge bleiben beim bisherigen Muster (@).',fmtDate(stich),esc(neu.firma||''),esc(neu.waehrung),esc(s0.waehrung||CUR())),'Umzug speichern',function(){
    if(opt.stichtag>todayISO()){try{var _sg=settingsVorMus();_sg.umzugGeplant=opt;saveSettings(_sg)}catch(e){toast('Umzug nicht möglich.');return}toast('Umzug vorgemerkt.');closeDialog();try{admNav('fin','umzug',false)}catch(e){}stay();return}try{umzugDurchfuehren(opt);MUS_C.L=null}catch(e){toast('Umzug nicht möglich.');return}
    toast('Umzug gespeichert.');closeDialog();try{admNav('fin','umzug',false)}catch(e){}stay()})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="umzug-start"]');if(!b)return;if(!isAdmin()){toast('Nur das Admin-Gerät kann einen Umzug eintragen.');return}umzugAssistent()},false);

/* ===== 2.39: Funde aus dem Alltagstest ===== */
/* Firmenweite Werte, die nur der Admin ändert (Oberfläche; die Unterschrift der Einstellungen bleibt, wie sie ist) */
var BUERO_SET=['anfahrtProH','rundungArbeit','rundungAnfahrt','zahlungsfrist','mahnFrist','mahnGebuehr','tageBisRechnung','versandKosten','rechnungPrefix'];
/* Direkt-Rechnung ist nie geteilt: auch beim Mahnen keine «bezahlten Teile» */
var mahnSplitV239=mahnSplit;
mahnSplit=function(a,re){return re&&re.direkt?false:mahnSplitV239.apply(this,arguments)};
/* Pfeil an einer Rechnungsposition: Der Admin landet dort, wo er Ansatz, Anfahrt und Materialpreise setzt */
var rpGotoV239=rpGoto;
rpGoto=function(i){try{var a=A(),p=a&&a.rechnung&&a.rechnung.positionen[i],k=p&&p.key?String(p.key):'';
    if(isAdmin()&&k.indexOf('e:')===0){var t=k.split(':'),e=rec(t[1]);if(e&&e.kind==='einsatz'){go('einsatz',{id:a.id,eid:e.id,section:String(t[2]||'').charAt(0)==='m'?'materialpreise':'vorbereitung',sgAbr:true});return}}}catch(x){}
  return rpGotoV239.apply(this,arguments)};

/* ----- Umzug: Der Bildschirm zeigt dasselbe Muster wie das Dokument -----
   Bisher galt das alte Muster nur, während ein Dokument entstand. Ein alter Auftrag zeigte am Bildschirm die neue Währung,
   den neuen Steuersatz und Zahlen nach neuer Landesart. Jetzt gilt: Ist ein Auftrag (oder sein Servicegang) offen, liest die App
   seine Firmenangaben. Gespeichert wird immer in die heutigen Angaben (nie das alte Muster zurück). */
var MUS_C={t:0,L:null},MUS_V={k:'',id:null,t:0},MUS_LAST=null,MUS_BUSY=false;
var musterListeV239=musterListe;
musterListe=function(){var n=Date.now();if(MUS_C.L&&n-MUS_C.t<1500)return MUS_C.L;var seen={},L=musterListeV239.apply(this,arguments).filter(function(m){if(seen[m.stichtag])return false;seen[m.stichtag]=1;return true});MUS_C={t:n,L:L};return L};
function musSicht(){if(MUS_BUSY)return MUS_V.id||null;MUS_BUSY=true;
  try{var v=typeof S==='object'&&S?S.view:'',k=v==='auftrag'?'a:'+S.id:(v==='einsatz'?'e:'+(S.eid||S.id):'');if(!k)return null;
    var n=Date.now();if(MUS_V.k===k&&n-MUS_V.t<1500)return MUS_V.id;
    var id=null;if(musterListe().length){var a=null;if(v==='auftrag')a=rec(S.id);else{var e=S.eid?rec(S.eid):null;a=e&&e.auftragId?rec(e.auftragId):rec(S.id)}
      var m=a&&a.kind==='auftrag'?musterOf(a):null;id=m?m.id:null}
    MUS_V={k:k,id:id,t:n};return id}catch(x){return null}finally{MUS_BUSY=false}}
function musAkt(){var id=MUSX||musSicht()||null;if(id!==MUS_LAST){MUS_LAST=id;try{CURC.v=null;ZSC.v=null;W_FD={}}catch(e){}}return id}
function musObj(id){var ms=musterSettings(id);if(!ms)return null;var o={},k;for(k in DEFAULT_SETTINGS)o[k]=DEFAULT_SETTINGS[k];for(k in ms)o[k]=ms[k];o.__mus=id;return o}
settings=function(){var id=musAkt();if(id){var o=musObj(id);if(o)return o}return settingsVorMus.apply(this,arguments)};
einstWert=function(k){var id=musAkt();if(id){var ms=musterSettings(id);if(ms&&(k in ms))return ms[k]}return einstWertVorMus.apply(this,arguments)};
CUR=function(){var id=musAkt();if(id){var ms=musterSettings(id);if(ms&&ms.waehrung)return ms.waehrung}return CURvorMus.apply(this,arguments)};
/* Wer bei offenem altem Auftrag etwas einstellt, ändert die heutigen Angaben: nur das Geänderte wird übernommen */
var saveSettingsV239=saveSettings;
saveSettings=function(o){if(o&&o.__mus){var ms=musterSettings(o.__mus)||{},b=settingsVorMus(),k,ch=0;
    for(k in o){if(k==='__mus')continue;var alt=(k in ms)?ms[k]:DEFAULT_SETTINGS[k];if(JSON.stringify(o[k])!==JSON.stringify(alt)){b[k]=o[k];ch++}}
    if(!ch)return;return saveSettingsV239.call(this,b)}
  return saveSettingsV239.apply(this,arguments)};
/* Vorgemerkter Umzug: am Stichtag (oder beim ersten Öffnen danach) führt ihn das Admin-Gerät aus */
function umzugFaellig(){try{if(typeof Auth!=='object'||!Auth.unlocked||!isAdmin())return;var s=settingsVorMus(),g=s.umzugGeplant;if(!g||!g.stichtag||g.stichtag>todayISO())return;
    s.umzugGeplant=null;saveSettings(s);umzugDurchfuehren(g);MUS_C.L=null;MUS_V={k:'',id:null,t:0};
    toast(uiSatzText('Umzug ausgeführt: Ab heute gelten die neuen Angaben (@).',(g.neu&&g.neu.waehrung)||''))}catch(e){console.warn(e)}}
var renderV239=render;
render=function(){try{umzugFaellig()}catch(e){}return renderV239.apply(this,arguments)};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="umzug-absagen"]');if(!b||!isAdmin())return;ev.preventDefault();
  var s=settingsVorMus();s.umzugGeplant=null;saveSettings(s);toast('Vormerkung gelöscht.');try{admNav('fin','umzug',false)}catch(e){}stay()},false);
/* Umzug-Fenster: Das neue Land schlägt seine Währung vor */
document.addEventListener('change',function(ev){var t=ev.target;if(!t||t.id!=='uzLand')return;try{var c=LAND_CUR[t.value],el=document.getElementById('uzCur');if(c&&el&&APP_CURS.some(function(y){return y[0]===c}))el.value=c}catch(e){}},false);
/* ===== 2.39: Entscheide aus dem Alltagstest ===== */
/* ----- Eine Rechnung -----
   Bisher wurden Arbeit und Material immer in zwei Rechnungen mit zwei Zahlteilen geteilt (…-I und …-S), und jede Nummer bekam
   einen Buchstaben nach Inhalt (I, S, V). Neu: eine Rechnung, eine Nummer. Getrennt wird nur, wenn die Firma es einstellt
   (Einstellungen › Rechnung und Mahnung). Rechnungen, die schon mit Teil-Nummern entstanden sind, bleiben, wie sie sind. */
function reTeilenEin(){try{return settingsVorMus().reTeilen===true}catch(e){return false}}
function reAltGeteilt(re){return !!(re&&!re.ungeteilt&&re.teilSuffix&&re.teilSuffix.d)}
function reGeteilt(re){return !!(re&&!re.direkt&&!re.ungeteilt&&((re.teilSuffix&&re.teilSuffix.d)||reTeilenEin()))}
var KENN_ALT=false;
var inhaltKennungV239=inhaltKennung;
inhaltKennung=function(){return KENN_ALT?inhaltKennungV239.apply(this,arguments):nrInhaltAn()?nrKennW(inhaltKennungV239.apply(this,arguments)):''};
var reKennungV239=reKennung;
reKennung=function(re){if(re&&re.kennung!=null)return re.kennung;if(nrInhaltAn()&&!reAltGeteilt(re))return nrKennW(reKennungV239.apply(this,arguments));if(!reAltGeteilt(re)||re.teilSuffix.d==='-D'||re.teilSuffix.neu)return '';var p=KENN_ALT;KENN_ALT=true;try{return reKennungV239.apply(this,arguments)}finally{KENN_ALT=p}};
var reSplitNoetigV239=reSplitNoetig;
reSplitNoetig=function(snap){return reGeteilt(snap&&snap.rechnung)?reSplitNoetigV239.apply(this,arguments):false};
var reNrListeV239=reNrListe;
reNrListe=function(a,re){return reGeteilt(re)?reNrListeV239.apply(this,arguments):[reNrMitKennung(re||{})]};
var mahnSplitV239b=mahnSplit;
mahnSplit=function(a,re){return reGeteilt(re)?mahnSplitV239b.apply(this,arguments):false};
BUERO_SET.push('reTeilen');

/* ----- Start-Fenster «Preise»: Runden und Anfahrt pauschal gleich mitfragen ----- */
function anfRestPreis(){try{var b0=anfFirmBasis(),r=anfOrte().filter(function(x){return x.rest&&anfBas(x)===b0})[0];return r?(+r.chf||0):0}catch(e){return 0}}
function anfRestSetzen(s,p){var b0=anfFirmBasis(),L=anfOrte().map(function(x){return Object.assign({},x)}),i=-1;L.forEach(function(x,ix){if(x.rest&&anfBas(x)===b0)i=ix});
  if(i>=0)L[i].chf=p;else L.push({rest:true,ort:'Übrige Orte',chf:p,basis:b0});s.anfahrtOrte=L}
preiseDialog=function(){var s=settings(),A=s.ansaetze||[],ru=+s.rundungArbeit||15;
  function f(id,l,v,h){return '<label class="fld"><span class="lab">'+l+'</span><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" value="'+esc(v===''||v==null?'':String(v))+'">'+(h?'<span class="fhint">'+h+'</span>':'')+'</label>'}
  openDialog('<h2>Preise</h2><p class="hint">'+(+s.mwst>0?'Endpreise inkl. MWST. ':'')+'Später ändern: Admin › Rechnungswesen › Preise.</p>'+
    f('pdA','Stundenansatz A (CHF pro Stunde)',A[0])+f('pdB','Stundenansatz B (CHF pro Stunde)',+A[1]===+A[0]?'':A[1],'Freiwillig, zum Beispiel für Abend, Wochenende oder Notfall.')+
    '<div class="grp"><span class="lab">Arbeitszeit verrechnen je angebrochene</span><div class="seg">'+[[15,'15 Min.'],[30,'30 Min.'],[60,'Stunde']].map(function(o){return '<button type="button" data-act="pd-rund" data-v="'+o[0]+'" aria-pressed="'+(ru===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
    f('pdP','Anfahrt pauschal (CHF pro Einsatz)',anfRestPreis(),'0 = keine Anfahrt verrechnen.')+f('pdF','Anfahrt pro Stunde (CHF)',s.anfahrtProH,'Gilt, wenn die Fahrzeit erfasst wird.')+
    '<p class="err" id="pdErr" role="alert"></p><div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button><button type="button" class="btn primary" data-act="er-preise">Speichern</button></div>',{center:true})};
preiseSpeichern=function(){var a=num($('#pdA').value),b=num($('#pdB').value),f=num($('#pdF').value),p=num(($('#pdP')||{}).value),rb=document.querySelector('#scrim [data-act="pd-rund"][aria-pressed="true"]');
  if(!(a>0)){$('#pdErr').textContent='Bitte einen Betrag eintragen.';return}
  var s=settings();s.ansaetze=[a,b>0?b:a];s.anfahrtProH=f>0?f:0;if(rb)s.rundungArbeit=+rb.dataset.v||s.rundungArbeit;anfRestSetzen(s,p>0?r2(p):0);s.preiseOk=Date.now();saveSettings(s);audit('Preise geändert');closeDialog();stay();toast('Gespeichert')};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="pd-rund"]');if(!b)return;ev.preventDefault();
  Array.prototype.forEach.call(document.querySelectorAll('#scrim [data-act="pd-rund"]'),function(y){y.setAttribute('aria-pressed',String(y===b))})},false);
/* Neue Firma: keine versteckte Anfahrt-Pauschale. Bestehende Firmen behalten ihre Liste (ohne eigene Liste weiter 80). */
var teamNeuStartV239=teamNeuStart;
teamNeuStart=async function(){var r=await teamNeuStartV239.apply(this,arguments);try{var s=settingsVorMus();if(!Array.isArray(s.anfahrtOrte)){s.anfahrtOrte=[{rest:true,ort:'Übrige Orte',chf:0,basis:'Hauptsitz'}];saveSettings(s)}}catch(e){console.warn(e)}return r};

/* ----- Kostenvoranschlag und Rechnung -----
   Steht im bestätigten Kostenvoranschlag eine Anfahrt, gilt sie für den ersten Servicegang (solange dort nichts von Hand gesetzt ist).
   Liegt die Rechnung über dem bestätigten Kostenvoranschlag, steht es unter «Noch offen». */
var kostenZeilenV239=kostenZeilen;
kostenZeilen=function(e){var out=kostenZeilenV239.apply(this,arguments);
  try{var a=auftragOf(e),z=e.zeit||{};if(a&&a.kv&&a.kv.antwort==='ausfuehrung'&&e.type!=='WR'&&!(z.anf&&(z.anf.keine||z.anf.manuell))&&!(e.f&&e.f.ort_werkstatt===true)){
      var af=kvAnfahrtPos(a),erst=einsaetzeOf(a).filter(function(x){return x.type!=='WR'}).sort(function(x,y){return (x.lauf||0)-(y.lauf||0)||(x.createdAt||0)-(y.createdAt||0)})[0];
      if(af&&erst&&erst.id===e.id&&!(e.f&&e.f.sa_fahrt===false)){var key='e:'+e.id+':anfahrt',neu={key:key,text:af.anfahrtMin>0?'Anfahrt '+egBez(e)+' ('+fmtHM(af.anfahrtMin)+' h)':'Anfahrt '+egBez(e)+' · Pauschale',menge:+af.menge||1,einheit:af.einheit||'Pauschal',preis:+af.preis||0,unbekannt:false,mw:'leist'},i=-1;
        out.forEach(function(x,ix){if(x.key===key)i=ix});if(i>=0)out[i]=neu;else out.unshift(neu)}}}catch(x){console.warn(x)}
  return out};
var offenePunkteV239=offenePunkte;
offenePunkte=function(a){var L=offenePunkteV239.apply(this,arguments);
  try{if(a&&a.kv&&a.kv.antwort==='ausfuehrung'&&a.rechnung&&(a.rechnung.positionen||[]).length&&!reBezahlt(a.rechnung)){var k=kvTotals(a).total,r=reGeld(a).total;
      if(k>0&&r>k+0.05)L.push(uiSatzText('Die Rechnung liegt CHF @ über dem Kostenvoranschlag (CHF @).',chf(r-k),chf(k)))}}catch(e){}
  return L};
/* Satz «Vorauszahlung üblich» im Kostenvoranschlag nur noch bei Bestellungen (über 500), nicht bei Reparatur und Service */
var kvVorausHinweisV239=kvVorausHinweis;
kvVorausHinweis=function(snap,art,EN){return art==='bestellung'?kvVorausHinweisV239.apply(this,arguments):''};
/* Warnung «Gerätebezeichnung fehlt» nur bei der Werkstattreparatur (dort geht es um ein Gerät) */
var geraetCheckV239=geraetCheck;
geraetCheck=function(a,fn){try{if(auftragArt(a)!=='werkstatt'){fn();return}}catch(e){}return geraetCheckV239.apply(this,arguments)};
/* Unterschrift im Kurz-Rapport: derselbe Satz wie danach im PDF */
var sigSatzV239=sigSatz;
sigSatz=function(e,sc){try{if(e&&e.type==='SF'&&krAn(e)&&!sigKv(e))return 'Der Kunde bestätigt die ausgeführten Arbeiten und die angegebene Zeit.'}catch(x){}return sigSatzV239.apply(this,arguments)};
/* Rechnung schreiben: Die erste Zeile «Leistung / Std.» schlägt den eigenen Stundenansatz vor (wenn Preise festgelegt sind) */
var dirZeileV239=dirZeile;
dirZeile=function(vor){var z=dirZeileV239.apply(this,arguments);try{var s=settings(),an=+(s.ansaetze||[])[0];if(z.preis===''&&z.mw==='leist'&&/^(Std\.?|h)$/i.test(String(z.einheit||''))&&an>0&&s.preiseOk)z.preis=an}catch(e){}return z};
var PREIS_GEFRAGT=false;
var krFertigDialogV239=krFertigDialog;
krFertigDialog=function(){try{if(isAdmin()&&!PREIS_GEFRAGT&&preiseOffen(settingsVorMus())){PREIS_GEFRAGT=true;preiseDialog();toast('Bitte zuerst die Preise festlegen.');return}}catch(e){}return krFertigDialogV239.apply(this,arguments)};
function folgeKenn(art,quelle){var q=art+'|'+quelle;return 'fx'+art+nrHash(q,7)+nrHash(q,11)}
function folgeFest(art,quelle){var id=folgeKenn(art,quelle);return !quelle||Store.cases.has(id)?newId():id}
function egFolgeId(art,r){var id=('f'+art+'e'+String(r&&r.id||'').replace(/^fe?/,'')).replace(/[^\w-]/g,'').slice(0,60);return !r||!r.id||Store.cases.has(id)?newId():id}
/* der nächste neue Datensatz bekommt diese Kennung (für Funktionen, die ihn selber anlegen) */
function mitKennung(id,fn){var alt=newRec;newRec=function(kind,data){newRec=alt;return alt(kind,Object.assign({id:id},data))};try{return fn()}finally{newRec=alt}}
function egFesteId(e,d){return ('fe'+(d.art==='bestellung'&&d.shop&&d.id?d.shop+'_'+d.id:e.id)).replace(/[^\w-]/g,'').slice(0,60)}
/* Buchungsnummern: Die ältere Buchung behält ihre Nummer. Abgeschlossene Jahre bleiben, wie sie sind. */
function bilNrOrdnen(){if(!BILK.k1)return 0;var n=0;
  var ein=function(){nrGruppen(bilRecs('buchung').filter(function(r){return !!r.nr}),function(r){return r.gj+'|'+r.nr}).forEach(function(g){var j=bilGjRec(g[0].gj);if(j&&j.closed)return;g.sort(nrVorher).slice(1).forEach(function(r){r.nr=bilNextNr(r.gj);bilSave(r);n++})})};
  if(buGetrennt())buBuecher().forEach(function(b){buIm(b.c,ein)});else ein();return n}
var bilCacheSyncV232=bilCacheSync;
bilCacheSync=async function(){var r=await bilCacheSyncV232.apply(this,arguments);try{if(bilNrOrdnen())await bilFlush()}catch(e){console.warn('Buchungsnummern',e)}return r};
/* Erst wenn etwas wirklich gespeichert ist, darf es anderswo weg */
async function speichernSicher(){await Local.flushAll();if(Local.stoer){await Local.nochmals();if(Local.stoer)throw new Error('speichern')}}

/* ---------- Lagerbestand: Zwei Geräte buchen gleichzeitig ab ----------
   Neben dem Bestand steht je Artikel der gezählte Stand (b:), die Kennung dieser Zählung (e:) und was jedes Gerät seither zu- oder abgebucht hat
   (d:Artikel|Zählung|Gerät). Nach dem Abgleich gilt die Summe, nicht die spätere der beiden Zahlen. w: ist der zuletzt geschriebene Bestand:
   Weicht er ab, hat eine ältere Version gebucht; dann ist diese Zahl eine neue Zählung. Die Kennung wird aus dem Stand gerechnet, damit zwei
   Geräte, die vom selben Stand ausgehen, auf dieselbe kommen. */
function lgTeile(r,k,e){var p='d:'+k+'|'+(e==null?'':e+'|');return Object.keys(r).filter(function(x){return x.slice(0,p.length)===p})}
function lgSumme(r,k){return lgTeile(r,k,r['e:'+k]||'').reduce(function(s,x){return s+(+r[x]||0)},+r['b:'+k]||0)}
function lgNeu(r,k){var v=r.items[k],e;if(typeof v!=='number'){['b:','e:','w:'].forEach(function(f){delete r[f+k]});lgTeile(r,k).forEach(function(x){delete r[x]});return}
  e=nrHash((r['e:'+k]||'')+'|'+v+'|'+r['w:'+k],7);r['e:'+k]=e;r['b:'+k]=r['w:'+k]=v;var da={};lgTeile(r,k,e).forEach(function(x){da[x]=1});lgTeile(r,k).forEach(function(x){if(!da[x])delete r[x]})}
lagerBuchen=function(art,delta,grund){if(!art)return;var r=lagerRec();if(!r){r={id:'lager',kind:'lager',createdAt:Date.now(),items:{}};Store.cases.set('lager',r)}r.items=r.items||{};
  var k='a:'+art;if(typeof r.items[k]!=='number')r.items[k]=0;if(!r['e:'+k]||r['w:'+k]!==r.items[k])lgNeu(r,k);
  var alt=r.items[k],v=Math.max(0,alt+delta),me='d:'+k+'|'+r['e:'+k]+'|'+Dev.id();r[me]=(+r[me]||0)+(v-alt);r.items[k]=r['w:'+k]=v;
  touch(r,{now:true});try{audit('Lager '+art+': '+(delta>0?'+':'')+delta+' → '+v+(grund?' ('+grund+')':''))}catch(e){}return v};
/* Plus und Minus beim Ersatzteil sind Buchungen, eine eingetippte Zahl ist eine Zählung */
var etBestV232=etBest;
etBest=function(id,d){var it=etById(id);if(!it)return;if(!isAdmin()||!it.artnr||lagerGet(it)==null)return etBestV232.apply(this,arguments);var b=lagerBuchen(String(it.artnr).trim(),d,'');if(b!=null&&b<=ET_MIN){toast((it.bez||it.artnr)+': nur noch '+b+' an Lager');lagerNach()}renderEtRes()};
var mergeIncomingV232l=mergeIncoming;
mergeIncoming=async function(d){var e=await mergeIncomingV232l.apply(this,arguments);
  if(e===true&&d&&d.kind==='lager'&&!d.deleted){var r=lagerRec(),n=0;if(r&&r.items)Object.keys(r).forEach(function(f){if(f.slice(0,2)!=='w:')return;var k=f.slice(2),v=r.items[k];if(typeof v!=='number'||r[f]!==v)return;var s=Math.max(0,lgSumme(r,k));if(s!==v){r.items[k]=r[f]=s;n++}});if(n)touch(r,{now:true})}
  return e};

