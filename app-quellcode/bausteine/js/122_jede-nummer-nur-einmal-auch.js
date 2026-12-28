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
function vzRund(x){var c=wCode();x=+x||0;if(c==='CHF')return Math.ceil(r2(x)*20-1e-6)/20;return wStellen(c)===0?Math.ceil(x-1e-6):r2(x)}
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
makeDoc=function(){var d=makeDocV237.apply(this,arguments);try{if(d&&d.snap)d.snap.zs=zahlStilFirma()}catch(e){}return d};
var docBytesV237=docBytes;
docBytes=async function(d){var p=ZSX;ZSX=(d&&d.snap&&d.snap.zs)||'d';try{return await docBytesV237.apply(this,arguments)}finally{ZSX=p}};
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
    if(m&&m.total>(+x.offen||0)+0.004&&Math.abs(m.P-(+x.offen||0))<0.005){var mehr=r2(m.total-m.P),geb=Math.min(mehr,Math.max(0,r2(+m.gebuehr||0)));o.push({stf:sf,betrag:r2(m.total),mehr:mehr,geb:geb,zins:r2(mehr-geb)})}})}catch(e){console.warn('Mahnbetrag',e)}return o}
function zrMahnPasst(x,betrag){var L=zrMahnBetraege(x);for(var i=0;i<L.length;i++)if(Math.abs(betrag-L[i].betrag)<0.005)return L[i];return null}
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
function zahlMahnHinweis(r){try{if(!r||r.status!=='passt'||!r.x||!r.e||Math.abs(r.e.betrag-r.x.offen)<0.005)return '';var m=zrMahnPasst(r.x,r.e.betrag);return m?'<span style="display:block;margin-top:2px">'+esc('Mit Mahngebühr und Verzugszins: CHF '+chf(m.mehr))+'</span>':''}catch(e){return ''}}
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

