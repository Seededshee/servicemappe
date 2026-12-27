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
    G.map(function(g){return '<h3 class="sub3 notr" style="margin:14px 0 4px">'+esc(g[0].rechnung.nr)+'</h3>'+g.map(function(a){var k=kundeOf(a);return '<div class="kvrow"><div class="kvt"><b class="notr">'+esc(k?kName(k):a.nr||'')+'</b><span class="notr">'+esc([a.nr,fmtDate(a.rechnung.datum),CUR()+' '+chf(totals(a.rechnung).total||0)].filter(Boolean).join(' · '))+'</span></div><div class="kvact"><button type="button" class="btn sm" data-act="nr-auf" data-id="'+esc(a.id)+'">Öffnen</button></div></div>'}).join('')}).join('')+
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
  if(!(t.total>0.004))ok=false});return ok}catch(e){return true}}
/* Referenzen der beiden Teile: Eine früher in zwei Teilen verschickte Rechnung wird auch mit der alten Teil-Referenz gefunden */
function zrTeilRefs(a,re,kn,suf){try{var d=false,p=false;(re.positionen||[]).forEach(function(x){if(posKat(x)==='d')d=true;else p=true});
  return d&&p?[zrRef(kn,suf.d,'d'),zrRef(kn,suf.p,'p')]:[]}catch(e){return []}}
/* Altfall: Der Teil mit Betrag wurde schon bezahlt (Bankdatei oder von Hand), der andere hatte keinen Betrag: Die Rechnung gilt als bezahlt. Nur Admin. */
function tbHeilen(){if(typeof isAdmin!=='function'||!isAdmin())return 0;var n=0;
  recs('auftrag').forEach(function(a){try{var re=a.rechnung,tb=re&&re.teilBezahlt;if(!tb||(!tb.d&&!tb.p)||a.probe||reBezahlt(re))return;
    if(!Array.isArray(re.positionen)||!re.positionen.length||(+re.anzahlung||0)>0||teilrechnungen(a).length||mahnSplit(a,re))return;
    var alle=true,einer=false,tag='';['d','p'].forEach(function(k){if(!(zrTotal(re,k)>0.004))return;if(!tb[k]){alle=false;return}einer=true;var d=String(tb[k]).slice(0,10);if(d>tag)tag=d});
    if(!alle||!einer||!/^\d{4}-\d\d-\d\d$/.test(tag))return;
    re.bezahltAm=tag;re.bezahltAt=new Date(tag+'T12:00:00').getTime();logEvent(a,'Rechnung als bezahlt markiert (beide Teile)');touch(a,{now:true,meta:true});n++}catch(e){console.warn('Teile',e)}});
  recs('auftrag').forEach(function(a){try{var re=a.rechnung;if(!re||a.probe||a.art==='verkauf'||re.anzBez||reBezahlt(re)||!(reVersandt(re)>0)||reStufe(re)||!(+re.anzahlung>0))return;
    var t=totals(re);if(!(t.total>0.004)||reVoll(a,re,t)!==2)return;if(reGedecktSetzen(a)){touch(a,{now:true,meta:true});n++}}catch(e){console.warn('gedeckt',e)}});
  return n}
var TB_T=0;
function tbBald(ms){clearTimeout(TB_T);TB_T=setTimeout(function(){try{if(typeof Auth==='undefined'||!Auth.unlocked)return;if(typeof SRV!=='undefined'&&SRV.busy)return tbBald(1500);
  var ae=document.activeElement,n=tbHeilen();if(n&&!document.getElementById('scrim')&&!(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)))refreshView()}catch(e){console.warn('Teile',e)}},ms||1500)}
var mergeIncomingV2354=mergeIncoming;
mergeIncoming=async function(d){var r=await mergeIncomingV2354.apply(this,arguments);try{if(r===true&&d&&d.kind==='auftrag'&&d.rechnung&&d.rechnung.teilBezahlt)tbBald()}catch(e){}return r};
/* ===== 2.35.4: Schon ganz bezahlte Rechnung gilt nach dem Verschicken als bezahlt =====
   Deckt die Anzahlung oder Vorauszahlung die ganze Rechnung, steht auf dem PDF «Vollständig bezahlt, vielen Dank» und es gibt keinen Zahlteil.
   In der App blieb die Rechnung trotzdem «verschickt, Zahlung offen» und wurde nach der Zahlungsfrist rot als überfällig gezeigt.
   Neu: Beim Verschicken gilt sie als bezahlt (Datum der Anzahlung). Dasselbe für eine Rechnung über 0.00 und wenn Teilrechnungen alles decken und alle bezahlt sind.
   Offene Teilrechnungen, «Preis offen» in einer 0.00-Rechnung, Gutschriften (Total negativ), Mahnungen und Verkäufe (eigene Regel) bleiben unberührt.
   Die Marke anzBez sagt: von der App gesetzt oder von Hand zurückgesetzt; solche Rechnungen zieht tbHeilen nicht (nochmals) nach. */
function reGedeckt(a){try{var re=a&&a.rechnung;if(!re||!Array.isArray(re.positionen)||!re.positionen.length)return false;var t=totals(re);
  if(t.total<-0.004)return false;if(!(t.total>0.004))return !t.offen;if(!reVoll(a,re,t))return false;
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
function reGuthaben(a,re,t){try{if(!a||!re||a.art==='verkauf')return 0;var T=(t&&+t.total)||0,anz=+re.anzahlung||0;if(!(anz>0)||T<-0.004||+re._mahnZuschlag>0||teilSumme(a)>0)return 0;
  return Math.max(0,r2(anz-T))}catch(e){return 0}}
function reGuthabenSatz(lg,g){try{var Z=ZS_NULL[lg]||ZS_NULL.de,x=Z[0],y=Z[1],n=0;while(n<x.length&&n<y.length&&x[x.length-1-n]===y[y.length-1-n])n++;
  var S=y.slice(y.length-n),m=/[.。।!؟]/.exec(S),s1=m?y.slice(0,y.length-n)+S.slice(0,m.index+1):y.slice(0,y.length-n);if(s1.indexOf('{0}')<0)s1=y;
  return s1.replace('{0}','CHF '+chf(g)).trim()}catch(e){return ''}}
var makeDocV2354=makeDoc;
makeDoc=function(a,typ){var d=makeDocV2354.apply(this,arguments);try{var s=d&&d.snap;if(typ==='rechnung'&&s&&!d.stufe&&a){var g=reGuthaben(a,s.rechnung||{},s.totals);if(g>0.004)s.guthaben=g}}catch(e){console.warn(e)}return d};
var briefVorschlagV2354=briefVorschlag;
briefVorschlag=function(a,re,t,st){var txt=briefVorschlagV2354.apply(this,arguments);try{var g=reGuthaben(a,re||{},t);if(g>0.004){var L=String(txt).split('\n\n'),sz=reGuthabenSatz(aLang(a),g);if(sz&&L.length>2&&String(txt).indexOf(sz)<0){L[2]+=' '+sz;txt=L.join('\n\n')}}}catch(e){console.warn(e)}return txt};
/* Was von einer verschickten Rechnung wirklich noch offen ist: ohne Anzahlung, ohne über die Bank bezahlte Teilrechnungen, ohne bezahlten Teil */
function reOffenBetrag(a){try{var re=a&&a.rechnung;if(!re||reBezahlt(re))return 0;
  if(mahnSplit(a,re)){var tb=re.teilBezahlt||{},o=0;['d','p'].forEach(function(k){if(!tb[k])o=r2(o+zrTotal(re,k))});return Math.max(0,o)}
  var weg=(+re.anzahlung||0)+teilrechnungen(a).reduce(function(s,x){return s+(x.bezahltAm?(+x.betrag||0):0)},0);
  return Math.max(0,r2((totals(re).total||0)-weg))}catch(e){return 0}}
if(typeof afterUnlock==='function'){var afterUnlockV2354=afterUnlock;afterUnlock=async function(){var r=await afterUnlockV2354.apply(this,arguments);try{tbBald(5000)}catch(e){}return r}}
function folgeKenn(art,quelle){var q=art+'|'+quelle;return 'fx'+art+nrHash(q,7)+nrHash(q,11)}
function folgeFest(art,quelle){var id=folgeKenn(art,quelle);return !quelle||Store.cases.has(id)?newId():id}
function egFolgeId(art,r){var id=('f'+art+'e'+String(r&&r.id||'').replace(/^fe?/,'')).replace(/[^\w-]/g,'').slice(0,60);return !r||!r.id||Store.cases.has(id)?newId():id}
/* der nächste neue Datensatz bekommt diese Kennung (für Funktionen, die ihn selber anlegen) */
function mitKennung(id,fn){var alt=newRec;newRec=function(kind,data){newRec=alt;return alt(kind,Object.assign({id:id},data))};try{return fn()}finally{newRec=alt}}
function egFesteId(e,d){return ('fe'+(d.art==='bestellung'&&d.shop&&d.id?d.shop+'_'+d.id:e.id)).replace(/[^\w-]/g,'').slice(0,60)}
/* Buchungsnummern: Die ältere Buchung behält ihre Nummer. Abgeschlossene Jahre bleiben, wie sie sind. */
function bilNrOrdnen(){if(!BILK.k1)return 0;var n=0;
  nrGruppen(bilRecs('buchung').filter(function(r){return !!r.nr}),function(r){return r.gj+'|'+r.nr}).forEach(function(g){var j=bilGjRec(g[0].gj);if(j&&j.closed)return;g.sort(nrVorher).slice(1).forEach(function(r){r.nr=bilNextNr(r.gj);bilSave(r);n++})});return n}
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
etBest=function(id,d){var it=etById(id);if(!it)return;if(!isAdmin()||!it.artnr||lagerGet(it)==null)return etBestV232.apply(this,arguments);var b=lagerBuchen(String(it.artnr).trim(),d,'');if(b!=null&&b<=ET_MIN)toast((it.bez||it.artnr)+': nur noch '+b+' an Lager');renderEtRes()};
var mergeIncomingV232l=mergeIncoming;
mergeIncoming=async function(d){var e=await mergeIncomingV232l.apply(this,arguments);
  if(e===true&&d&&d.kind==='lager'&&!d.deleted){var r=lagerRec(),n=0;if(r&&r.items)Object.keys(r).forEach(function(f){if(f.slice(0,2)!=='w:')return;var k=f.slice(2),v=r.items[k];if(typeof v!=='number'||r[f]!==v)return;var s=Math.max(0,lgSumme(r,k));if(s!==v){r.items[k]=r[f]=s;n++}});if(n)touch(r,{now:true})}
  return e};

