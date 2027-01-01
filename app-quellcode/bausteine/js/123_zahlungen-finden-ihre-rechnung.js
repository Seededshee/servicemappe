/* ⟪Baustein zahlung232⟫ */
/* ===== 2.32: Zahlungen finden ihre Rechnung =====
   Die Bankdatei wird mit der Referenz verglichen, die wirklich auf dem Zahlteil steht. Früher fand die App mit einer normalen IBAN nur
   Rechnungen ohne Arbeit; jetzt auch Rechnungen mit Kennung (R-00012-I), beide Teile einer geteilten Rechnung, Teilrechnungen und
   Zahlungseinladungen. Eine Zahlung auf eine stornierte Rechnung wird als solche gezeigt. Gebucht wird weiterhin nur, was auf den Rappen passt.
   QR-IBAN: Zusätze wie -K1 oder -T2 und der Teil einer Rechnung stehen an einer eigenen Stelle der Referenz. Früher hatte R-00012-K1 dieselbe
   Referenz wie R-00121. Die alten Referenzen kennt die App weiterhin, sie stehen auf verschickten Rechnungen. */
function qrrFuer(nr,teil){var s=String(nr||'').toUpperCase(),m,z=0,art=0;if((m=/^(.*\d.*)-[A-Z]+$/.exec(s)))s=m[1];
  if((m=/^(.*\d)-K(\d{1,2})$/.exec(s))){s=m[1];z=+m[2];art=1}
  else if((m=/^(.*\d)-[A-Z]{1,3}(\d{1,2})$/.exec(s))){s=m[1];z=+m[2];art=2}
  else if((m=/^((?:.*\D)?\d{5})-(\d{1,2})$/.exec(s))){s=m[1];z=+m[2];art=3}
  if(teil)art=(art===1?6:art===3?8:4)+(teil==='d'?0:1);
  var d=s.replace(/\D/g,'');return QRB.qrr(art?'1'+art+('0'+z).slice(-2)+('0'.repeat(16)+d).slice(-16):d)}
function zrIban(){var st=settings();return st.iban&&QRB.ibanValid(st.iban)?(QRB.isQrIban(st.iban)?'qr':'rf'):''}
function zrRef(nr,suf,k){var i=zrIban();return i?zahlNormRef(i==='qr'?qrrFuer(nr,k):QRB.scor(String(nr)+(suf||''))):''}
/* so rechnete die App die QR-Referenz vor 2.32 */
function zrAlt(nr,k){return zrIban()==='qr'?zahlNormRef(QRB.qrr((String(nr).replace(/\D/g,'')||'0')+(k?(k==='d'?'1':'2'):''))):''}
/* Referenz für die E-Rechnung, dieselbe wie auf dem Zahlteil dieses Teils */
function zrPart(re,part){return part.k&&zrIban()==='qr'?zrRef(reNrMitKennung(re),'',part.k):zrRef(part.nr)}
function zrOhne(nr){var s=String(nr||'').toUpperCase(),m=/^(.*\d.*)-[A-Z]+$/.exec(s);return m?m[1]:s}
function zrDocs(a,typ){return (a.docs||[]).filter(function(d){return d.typ===typ&&d.snap&&d.snap.qr&&d.snap.qr.ref}).map(function(d){return {ref:zahlNormRef(d.snap.qr.ref),nr:zrOhne((d.snap.rechnung&&d.snap.rechnung.nr)||d.snap.nr)}})}
/* Nummer einer Teilrechnung: bleibt, auch wenn eine frühere gelöscht wird */
function trNum(a,i){var x=teilrechnungen(a)[i];return x&&+x.n||i+1}
function trNeu(a){return teilrechnungen(a).reduce(function(m,x,i){return Math.max(m,trNum(a,i))},0)+1}
function zrTotal(re,k){return r2(totals(k?{positionen:re.positionen.filter(function(p){return posKat(p)===k}),rabatt:re.rabatt,aufschlagAn:re.aufschlagAn,aufschlagPct:re.aufschlagPct}:re).total||0)}
/* Alles, was zu einem Auftrag bezahlt werden kann */
function zrEintraege(a){var o=[],re=a.rechnung,Z=((re&&re.zahlungen)||[]).map(function(z){return z.id}),D=zrDocs(a,'rechnung'),St=a.rechnungStorniert||[],weg={};
  St.forEach(function(s){weg[zrOhne(s.nr)]=1});
  function dazu(x){x.a=a;x.zahlIds=x.zahlIds||Z;x.refs=x.refs.filter(function(r,i,L){return r&&L.indexOf(r)===i});x.alt=(x.alt||[]).filter(Boolean);x.ref=x.refs[0]||'';if(x.offen>0)o.push(x)}
  if(re&&re.nr&&Array.isArray(re.positionen)&&re.positionen.length){
    var kn=reNrMitKennung(re),bez=reBezahlt(re),tb=re.teilBezahlt||{},suf=reSuffixNeu(re),ganz=r2(zrTotal(re)-(+re.anzahlung||0)-teilSumme(a)),T=[];
    if(mahnSplit(a,re)){var su=0,off=0;['d','p'].forEach(function(k){var t=zrTotal(re,k);su=r2(su+t);if(!tb[k])off=r2(off+t);
        T.push({id:a.id+':'+k,teil:k,nr:kn+suf[k],refs:[zrRef(kn,suf[k],k)],alt:[zrAlt(re.nr,k)],rx:zahlNrRegex(re.nr+suf[k]),offen:t,bezahlt:bez||!!tb[k]})});ganz=bez?su:off}
    dazu({id:a.id,nr:kn,refs:[zrRef(kn),zrRef(re.nr)].concat(T.length?[]:zrTeilRefs(a,re,kn,suf)).concat(D.filter(function(d){return !weg[d.nr]}).map(function(d){return d.ref})),alt:[zrAlt(re.nr)],rx:zahlNrRegex(re.nr),offen:ganz,bezahlt:bez});T.forEach(dazu)}
  if(re&&re.nr)teilrechnungen(a).forEach(function(x,i){var nr=String(re.nr).replace(/-K\d+$/,'')+'-'+trBst(a,i)+trNum(a,i);dazu({id:a.id+':'+x.id,tr:x.id,nr:nr,refs:[zrRef(nr)],alt:[zrAlt(nr)],rx:zahlNrRegex(nr),offen:r2(+x.betrag||0),bezahlt:!!x.bezahltAm})});
  St.forEach(function(s,i){var q=s.snap||{},kn2=q.nr?reNrMitKennung(q):s.nr,su2=reSuffixNeu(q);dazu({id:a.id+':s'+i,storno:1,nr:s.nr,refs:[zrRef(kn2),zrRef(s.nr),zrRef(kn2,su2.d,'d'),zrRef(kn2,su2.p,'p')].concat(D.filter(function(d){return d.nr===zrOhne(s.nr)}).map(function(d){return d.ref})),rx:zahlNrRegex(s.nr),offen:r2(+s.total||0),bezahlt:false})});
  if(a.nr&&vzAktiv(a)){var v=vzOf(a),soll=vzSoll(a),vo=vzOffen(a),vn=vzNr(a,'vz');dazu({id:a.id+':vz',vz:1,nr:vn,refs:[zrRef('9'+String(a.nr).replace(/\D/g,''))].concat(zrDocs(a,'vz').map(function(d){return d.ref})),rx:zahlNrRegex(vn),offen:vo>e4()?vo:soll,bezahlt:!(vo>e4()),zahlIds:(v.zahlungen||[]).map(function(z){return z.bank||z.id})})}
  return o}
function zahlRechnungen(){var out=[];recs('auftrag').forEach(function(a){if(a.probe||(!a.rechnung&&!vzAktiv(a)))return;try{out=out.concat(zrEintraege(a))}catch(e){console.warn('Zahlung',a.nr,e)}});return out}
ZAHL_STATUS.storniert='Zahlung auf eine stornierte Rechnung, bitte prüfen';
/* Referenz zuerst, dann die Rechnungsnummer im Text; nur der genaue Betrag passt. Gehört die Zahlung zum Auftrag, zählt der Teil mit diesem Betrag. */
function zahlAbgleich(eintraege,R){var used={};
  function wem(x){return x.altop||x.a.id}
  function auftraege(L){var s={};L.forEach(function(x){s[wem(x)]=1});return Object.keys(s).length}
  return (eintraege||[]).map(function(e){var r={e:e,status:'',x:null},c=[];function frei(x){return !x.storno&&!x.bezahlt&&!used[x.id]&&(Math.abs(e.betrag-x.offen)<e5()||!!zrMahnPasst(x,e.betrag))}
    if(e.cd!=='CRDT'){r.status='ausgang';return r}
    if(e.ccy&&e.ccy!==CUR()){r.status='waehrung';return r}
    if(e.ref){c=R.filter(function(x){return (x.refs||[x.ref]).indexOf(e.ref)>=0});if(!c.length)c=R.filter(function(x){return (x.alt||[]).indexOf(e.ref)>=0})}
    if(!c.length&&e.text){var up=e.text.toUpperCase(),M=[],n=0;R.forEach(function(x){var m=x.rx&&x.rx.exec(up);if(m){M.push({x:x,l:m[0].length});n=Math.max(n,m[0].length)}});c=M.filter(function(m){return m.l===n}).map(function(m){return m.x})}
    if(!c.length){r.status='unbekannt';return r}
    if(auftraege(c)>1){var c2=c.filter(frei);if(auftraege(c2)!==1){r.status='unklar';return r}c=c2}
    var x=c.filter(function(y){return !y.storno})[0]||c[0],id=wem(x),G=x.altop?[x]:R.filter(function(y){return y.a&&y.a.id===id});r.x=x;
    if(G.some(function(y){return y.zahlIds.indexOf(e.id)>=0})){r.status='verbucht';return r}
    if(x.storno){r.status='storniert';return r}
    var p=[x].concat(G).filter(frei)[0];
    if(p){r.x=p;used[p.id]=1;if(p.teil)used[id]=1;else if(p.id===id)used[id+':d']=used[id+':p']=1;r.status='passt';return r}
    r.status=x.bezahlt?'bezahlt':used[x.id]?'doppelt':'abweichend';return r})}
/* Übernimmt die passenden Zahlungen: wie «Als bezahlt markiert», mit Eintrag am Auftrag und im Protokoll. Rückgängig über die letzte Übernahme. */
function zahlAnwenden(res){var n=0,summe=0,U=[];if(!isAdmin()&&!(gdDarf()&&gdDarfKo(gdKontoFuer('ein').id)))return {n:0,summe:0};
  (res||[]).forEach(function(r){var x=r.x;if(r.status!=='passt'||!x||!x.a)return;var a=rec(x.a.id),re=a&&a.rechnung,e=r.e;if(!a)return;
    var u={aid:a.id,zid:e.id},ref=e.ref?' (Referenz '+e.ref+')':'';
    if(x.vz){if(vzV(a).zahlungen.some(function(z){return z.bank===e.id}))return;
      u.vz=1;vzV(a).zahlungen.push({id:'vz'+folgeKenn('z',a.id+'|'+e.id).slice(2),chf:e.betrag,datum:e.dt,at:Date.now(),von:userName(),bank:e.id});vzSyncRe(a);logEvent(a,'Vorauszahlung eingegangen: CHF '+chf(e.betrag)+ref)}
    else{if(!re||(re.zahlungen||[]).some(function(z){return z.id===e.id}))return;       var mz=Math.abs(e.betrag-x.offen)<e5()?null:zrMahnPasst(x,e.betrag);   /* vor dem Markieren: Ein bezahlter Teil hat keine Mahnung mehr */
      var tr=x.tr?teilrechnungen(a).filter(function(t){return t.id===x.tr})[0]:null;if(x.tr?!tr||tr.bezahltAm:reBezahlt(re)||(x.teil&&(re.teilBezahlt||{})[x.teil]))return;
      u.at=re.bezahltAt||null;u.am=re.bezahltAm||null;u.tb=re.teilBezahlt?clone(re.teilBezahlt):null;u.tr=x.tr||'';
      if(tr)tr.bezahltAm=e.dt;else if(x.teil){re.teilBezahlt=re.teilBezahlt||{};re.teilBezahlt[x.teil]=e.dt}
      if(!tr&&(!x.teil||(re.teilBezahlt.d&&re.teilBezahlt.p))){re.bezahltAt=new Date(e.dt+'T12:00:00').getTime();re.bezahltAm=e.dt}
      var z={id:e.id,dt:e.dt,betrag:mz?r2(e.betrag-mz.mehr):e.betrag,ref:e.ref||'',quelle:e.typ,at:Date.now()};if(mz){z.mahn=mz.mehr;z.mgeb=mz.geb;z.mzins=mz.zins;z.stufe=mz.stf}if(x.tr)z.tr=x.tr;if(x.teil)z.teil=x.teil;
      re.zahlungen=(re.zahlungen||[]).concat([z]);logEvent(a,'Zahlung eingegangen per Bankdatei: CHF '+chf(e.betrag)+' am '+fmtDate(e.dt)+' · '+x.nr+ref);if(mz)logEvent(a,'Mahngebühr und Verzugszins erhalten: CHF '+chf(mz.mehr))}
    touch(a,{now:true,meta:true});n++;summe=r2(summe+e.betrag);U.push(u)});
  if(n){audit('Zahlungsabgleich: '+n+' Rechnung(en) als bezahlt markiert, CHF '+chf(summe));
    try{var L=sbUndoList();L.push({id:newId(),at:Date.now(),datei:(ZAHL&&ZAHL.datei)||'',items:U});lsSet(SB_UNDO_K,JSON.stringify(L.slice(-10)))}catch(e){}}
  return {n:n,summe:summe}}
function sbUndo(){var L=sbUndoList(),b=L[L.length-1];if(!b||!isAdmin())return;
  confirmDialog('Übernahme rückgängig machen?',esc('Zahlungen: '+b.items.length)+'<br>'+esc('Übernommen: '+fmtDateTime(b.at))+(b.datei?'<br>'+esc('Datei: '+b.datei):'')+'<br>'+esc('Sie werden wieder entfernt; die Rechnungen gelten dann wieder als offen.'),'Rückgängig',function(){
    var n=0;b.items.forEach(function(it){var a=rec(it.aid),re=a&&a.rechnung,z;if(!a)return;
      if(it.vz){z=vzV(a).zahlungen.filter(function(x){return x.bank===it.zid})[0];if(!z)return;a.vz.zahlungen=a.vz.zahlungen.filter(function(x){return x!==z});vzSyncRe(a);logEvent(a,'Vorauszahlung entfernt');touch(a,{now:true,meta:true});n++;return}
      z=re&&(re.zahlungen||[]).filter(function(x){return x.id===it.zid})[0];if(!z)return;
      re.zahlungen=re.zahlungen.filter(function(x){return x!==z});
      if(it.tr){teilrechnungen(a).forEach(function(t){if(t.id===it.tr)delete t.bezahltAm});if(re.anzBez&&reBezahlt(re)&&!reGedeckt(a)){delete re.bezahltAt;delete re.bezahltAm;delete re.anzBez}}
      else{if(it.at){re.bezahltAt=it.at;re.bezahltAm=it.am}else{delete re.bezahltAt;delete re.bezahltAm}if(z.teil&&re.teilBezahlt&&!(it.tb||{})[z.teil])delete re.teilBezahlt[z.teil]}
      logEvent(a,'Zahlung zurückgenommen (Übernahme rückgängig): '+sbCur()+' '+chf(z.betrag)+' vom '+fmtDate(z.dt));touch(a,{now:true,meta:true});n++});
    lsSet(SB_UNDO_K,JSON.stringify(L.slice(0,-1)));audit('Zahlungsübernahme rückgängig gemacht: '+n);
    if(ZAHL&&ZAHL.eintraege)ZAHL.res=zahlAbgleich(ZAHL.eintraege,zahlRechnungen());SB.msg={ok:n===1?'1 Zahlung zurückgenommen.':n+' Zahlungen zurückgenommen.'};closeDialog();stay()})}
/* ---------- Buchhaltung ---------- */
/* Rappen, die von Teilrechnungen noch offen sind. Ohne Zahlungen aus der Bankdatei weiss die App es nicht: dann gilt mit der Schlussrechnung alles als bezahlt. */
function buTeilOffen(a,re){var L=teilrechnungen(a);if(!L.length||!(L.some(function(x){return x.bezahltAm})||(re.zahlungen||[]).some(function(z){return !z.tr})))return 0;return L.reduce(function(s,x){return s+(x.bezahltAm?0:bc(x.betrag))},0)}
function buAnzFalsch(b,soll,C){if(!b)return false;var ist=0,geld=0;(b.z||[]).forEach(function(l){if(l.k===C.k.anz)ist+=bc(l.s);else if(l.k===C.k.bank||l.k===C.k.kasse||l.k===C.k.karte)geld+=bc(l.s)});return ist!==soll&&(ist>0||geld>0)}

