/* ⟪Baustein buch228⟫ */
/* ===== 2.28: Buchhaltung mit Vorschlägen =====
   Wunsch 24.12.: Die Buchhaltung soll sich fast von selbst führen. Gebucht wird nur, was der Admin bestätigt.
   Aus Rechnungen, Zahlungen, Spesen und alten offenen Rechnungen entstehen Buchungen zum Übernehmen. Jede Buchung merkt sich ihre
   Quelle: r.quelle={k: Kennung, s: Betrag|MWST|Datum}. Ändert sich die Quelle später (Betrag, Datum, Zahlung zurückgesetzt, Rechnung
   storniert), schlägt die App die Korrektur vor. So passt die Buchhaltung immer zu den Rechnungen, und nichts wird doppelt gebucht.
   - Abrechnung nach vereinbartem Entgelt: Rechnung (Debitoren an Erlös und Umsatzsteuer) und Zahlung (Bank an Debitoren) einzeln.
   - Nach vereinnahmtem Entgelt: eine Buchung, sobald die Rechnung ganz bezahlt ist; Teilzahlungen davor sind Anzahlungen.
   - Anzahlungen vor der Rechnung stehen auf «Erhaltene Anzahlungen» und werden mit der Rechnung verrechnet.
   Einstellungen und Gelerntes liegen im Tresor der Bilanz, im Datensatz «bil-vorschlag» (Art «konto» ohne Nummer: Versionen vor 2.28
   übergehen ihn). Beispieldaten (probe) werden nie gebucht. */
var BU_ROLLEN=[['bank','Bank','1020'],['kasse','Kasse (Bargeld)','1000'],['karte','Karte und TWINT','1045'],['deb','Offene Kundenrechnungen (Debitoren)','1100'],['kred','Offene Lieferantenrechnungen (Kreditoren)','2000'],
  ['anz','Erhaltene Anzahlungen','2030'],['dl','Erlös Dienstleistungen','3400'],['ware','Erlös Geräte und Material','3200'],['ust','Umsatzsteuer','2200'],['sp','Spesen der Mitarbeitenden','5820'],['spg','Spesen, noch nicht ausbezahlt','2210'],['priv','Privat bezahlt','2260'],['skonto','Skonto von Lieferanten','4900']];
var BU={an:{},weg:false,C:null,msg:null,teile:new Map()};
function buSet(){return buSetVon()}
function buSetze(fn){var id=buSetId(),r=bilRec(id),now=Date.now();
  if(!r){r={id:id,kind:'konto',createdAt:now,updatedAt:now,dataChangedAt:now,bu:Object.assign({},buSetVon(),{ab:buAbVorgabe()})};if(Auth.user){r.createdBy=Auth.user.id;r.createdByName=Auth.user.name;r.createdByKz=meKz()}}
  r.bu=buSetFein(r.bu||{});if(gT()===1000)r.bu.f=1000;fn(r.bu);bilSave(r);return r.bu}
function buKonten(K){var s=buSet().k||{},o={};BU_ROLLEN.forEach(function(r){var k=s[r[0]];o[r[0]]=k&&K[k]&&!K[k].inaktiv?k:r[2]});return o}
/* MWST trennen? «brutto» für Firmen mit Saldosteuersatz oder ohne MWST-Pflicht */
function buBrutto(){return buSet().mw==='brutto'}
function buTagPlus(iso,n){var d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return isoOf(d.getTime())}
/* Beginn der Vorschläge: erstes offenes Geschäftsjahr. Wer Erlöse oder Debitoren schon von Hand gebucht hat: ab dem Tag danach */
function buAbVorgabe(){var jetzt=bilGjOf(todayISO()),bb=buGetrennt()?buBuch(buCur()):null,gj=bilStartGj()||(bb&&bb.von?bilGjOf(bb.von):jetzt);while(gj<jetzt&&!bilGjOffen(gj))gj++;
  var ab=bilVon(gj),sm=bilStornoMap(),letzte='';
  bilRecs('buchung').forEach(function(r){if(r.quelle||r.storno||r.ueb||sm[r.id]||r.datum<ab)return;if((r.z||[]).some(function(l){return l.k==='1100'||/^3[0-7]/.test(l.k)})&&r.datum>letzte)letzte=r.datum});
  if(letzte)ab=letzte<todayISO()?buTagPlus(letzte,1):todayISO();return ab}
function buAb(){return buSet().ab||buAbVorgabe()}
/* Zusatzfelder einer Buchung: Quelle, Lieferantenrechnung, Zahlung dazu, Beleg */
function buFelder(o,d){['quelle','kred','kz','bb','bbi','ueb'].forEach(function(f){if(d[f])o[f]=d[f]});return o}
function buAktiv(){var sm=bilStornoMap();return bilRecs('buchung').filter(function(r){return !r.storno&&!sm[r.id]})}
/* Erste Buchung einer Reihe von Korrekturen: Zahlungen an Lieferanten beziehen sich auf sie */
function buStamm(r){var n=0;while(r&&r.korrektur&&r.korrektur.von&&n++<60){var v=bilRec(r.korrektur.von);if(!v)break;r=v}return r?r.id:''}
function buKunde(a){var k=a.kundeId?rec(a.kundeId):null;return k?kShort(k):''}
/* Zeile in Rappen; negative Beträge wechseln die Seite */
function buZ(z,k,c,seite){if(!c)return;if(c<0){c=-c;seite=seite==='s'?'h':'s'}
  var x=z.filter(function(l){return l.k===k&&!!l.s===(seite==='s')})[0];if(x){x[seite]=(bc(x[seite])+c)/gT();return}
  z.push(seite==='s'?{k:k,s:c/gT(),h:0}:{k:k,s:0,h:c/gT()})}
function buSumme(z){return z.reduce(function(s,l){return s+bc(l.s)},0)}
function buBetrag(p){return buSumme(p.z)||(p.bank?p.bank.c:0)}

/* ---------- Rechnung zerlegen (Rappen): Total, MWST, Erlös Dienstleistung und Ware ---------- */
function buTeile(a,re){
  var c=re===a.rechnung?BU.teile.get(a.id):null,sig=(a.updatedAt||0)+'|'+mwRate()+'|'+buBrutto();if(c&&c.sig===sig&&c.re===re)return c.t;
  var R=re&&Array.isArray(re.positionen)&&re.positionen.length?re:(a.art==='verkauf'&&re===a.rechnung?{positionen:vkZeilen(a),rabatt:vkV(a).rabatt||0}:null),o=null;
  if(R&&R.positionen&&R.positionen.length){
    var nur=function(kat){var x={};for(var k in R)x[k]=R[k];x.positionen=R.positionen.filter(function(p){return posKat(p)===kat});return x.positionen.length?totals(x):null};
    var d=nur('d'),p=nur('p'),t=totals(R),split=!!(d&&p&&mahnSplit(a,R)),T=split?bc(d.total)+bc(p.total):bc(t.total),V=split?bc(d.mwstTotal)+bc(p.mwstTotal):bc(t.mwstTotal);
    var G=split?mwGruppen(d).concat(mwGruppen(p)):mwGruppen(t),S={};if(buBrutto())V=0;else G.forEach(function(g){if(bc(g.vat))S[g.rate]=(S[g.rate]||0)+bc(g.vat)});
    var N=T-V,nd=d?bc(d.nettoTotal):0,np=p?bc(p.nettoTotal):0,ware=nd>0&&np>0?Math.round(N*np/(nd+np)):(np>0||(!d&&p)?N:0);
    o={T:T,V:V,dl:N-ware,ware:ware,saetze:S,teil:split?{d:bc(d.total),p:bc(p.total)}:null}}
  if(re===a.rechnung)BU.teile.set(a.id,{sig:sig,re:re,t:o});return o}
function buMw(T){var ks=Object.keys(T.saetze);return ks.length===1?{satz:+ks[0],betrag:T.V/gT(),art:'ust'}:null}
function buErloes(z,T,C){buZ(z,C.k.dl,T.dl,'h');buZ(z,C.k.ware,T.ware,'h');buZ(z,C.k.ust,T.V,'h')}
/* Womit wurde bezahlt? Aus der Herkunft der Zahlung (Bankdatei, Kassenexport, Kartendienst) */
function buGeldKonto(q){q=String(q||'');return /kasse|dsfinv|\bbar\b/i.test(q)?'kasse':(/twint|karte|card|stripe|paypal|sumup|payrexx|klarna/i.test(q)?'karte':'bank')}

/* ---------- Vorgänge eines Auftrags ---------- */
function buAuftrag(a,C,dazu){
  if(a.probe||a.inGesamt)return;
  var re=a.rechnung,v=a.art==='verkauf'?a.verkauf:null,Z=[];
  if(!re&&!v&&!a.vz)return;
  if(v)(v.zahlungen||[]).forEach(function(z){Z.push({id:z.id,d:ozTag(z.datum,kasZeit(z.id,z.at)),c:bc(z.chf),k:z.art==='bar'?'kasse':z.art==='krypto'?'krypto':'karte'})});
  else if(a.vz&&(a.vz.zahlungen||[]).length)a.vz.zahlungen.forEach(function(z){Z.push({id:z.id,d:ozTag(z.datum,kasZeit(z.id,z.at)),c:bc(z.chf),k:gdMitKonto({bezahltMit:z.art})})});
  else if(re&&+re.anzahlung>0)Z.push({id:'anz',d:re.anzahlungAm||reDatumISO(re)||isoOf(a.createdAt),c:bc(re.anzahlung),k:'bank'});
  if(re)(re.zahlungen||[]).forEach(function(z){Z.push({id:z.id,d:z.dt,c:bc(z.betrag),k:gdQuelle(z),tr:z.tr||''})});
  var bez=reBezahlt(re)&&!(re&&re.vkBez),raus=reVersandt(re)>0;if(!Z.length&&!bez&&!raus&&!(v&&a.status==='abgeschlossen')&&!(re&&re.teilBezahlt)&&!teilrechnungen(a).length&&!(a.rechnungStorniert||[]).length)return;
  var T=buTeile(a,re),summe=function(){return Z.reduce(function(s,z){return s+z.c},0)},tb=(re&&re.teilBezahlt)||{};
  /* bezahlte und danach stornierte Rechnung: Das Geld ist da und zählt für die korrigierte Rechnung */
  (a.rechnungStorniert||[]).forEach(function(s){var q=s.snap;if(!q||!reBezahlt(q))return;var t=buTeile(a,q),c=t?t.T-summe():0;if(c>0)Z.push({id:'rest-'+s.nr,d:ozTag(q.bezahltAm||isoOf(q.bezahltAt),q.bezahltAt),c:c,k:gdMitKonto(q)})});
  if(T&&T.teil&&!Z.length)['d','p'].forEach(function(k){if(tb[k])Z.push({id:'teil-'+k+'-'+(re.nr||''),d:String(tb[k]).slice(0,10),c:T.teil[k],k:gdMitKonto({bezahltMit:(re.teilMit||{})[k]})})});
  var trOffen=bez?buTeilOffen(a,re):0;
  if(T&&bez&&T.T-summe()-trOffen>0)Z.push({id:'rest-'+(re.nr||''),d:ozTag(re.bezahltAm||isoOf(re.bezahltAt),re.bezahltAt),c:T.T-summe()-trOffen,k:gdMitKonto(re)});
  Z=Z.filter(function(z){return z.c&&/^\d{4}-\d\d-\d\d$/.test(z.d||'')});
  var nr=(re&&re.nr?reNrMitKennung(re):'')||a.nr||'',kd=buKunde(a),wer=kd?' · '+kd:'',letzte=Z.reduce(function(m,z){return z.d>m?z.d:m},'');
  var fertig=!!T&&T.T!==0&&(raus||bez||(!!v&&(summe()>=T.T||a.status==='abgeschlossen')));
  var kR='rg:'+a.id+':'+((re&&re.nr)||a.nr||''),bR=C.B[kR],dRe=fertig?((raus||bez)?reZaehlDatum(re,'vereinbart'):(letzte||reDatumISO(re)||isoOf(a.createdAt))):'';
  if(re)(re.zahlungen||[]).forEach(function(z){var g=bc(z.mgeb),zi=bc(z.mzins);if(!(g+zi>0)||!/^\d{4}-\d\d-\d\d$/.test(z.dt||''))return;var L=[];buZ(L,C.k[gdQuelle(z)],g+zi,'s');buZ(L,buMahnKonto(C,'3600'),g,'h');buZ(L,buMahnKonto(C,'6950'),zi,'h');dazu({k:'mg:'+a.id+':'+z.id,art:'zahl',d:z.dt,t:uiWort('Mahngebühr und Verzugszins')+' '+nr+wer,b:nr,z:L,s:(g+zi)+'||'+z.dt,aid:a.id})});   function kZ(z){return 'za:'+a.id+':'+z.id}
  function alsAnz(z){var b=C.B[kZ(z)];return b?(b.z||[]).some(function(l){return l.k===C.k.anz&&bc(l.h)>0}):null}   /* schon gebucht: als Anzahlung? */
  function zahl(z,gegen){var L=[];buZ(L,C.k[z.k],z.c,'s');buZ(L,C.k[gegen],z.c,'h');
    dazu({k:kZ(z),art:'zahl',d:z.d,t:uiWort(gegen==='anz'?'Anzahlung':'Zahlung')+' '+nr+wer,b:nr,z:L,s:z.c+'||'+z.d,aid:a.id})}
  if(C.ver){   /* vereinnahmt: eine Buchung, wenn alles bezahlt ist */
    Z.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:0});
    var voll=fertig&&(bez&&!trOffen||summe()>=T.T)&&Z.length>0,schluss=voll?Z[Z.length-1]:null;
    Z.forEach(function(z){if(z!==schluss||C.B[kZ(z)])zahl(z,'anz')});
    if(voll){var L=[],c0=C.B[kZ(schluss)]?0:schluss.c;buZ(L,C.k[schluss.k],c0,'s');buZ(L,C.k.anz,T.T-c0,'s');buErloes(L,T,C);
      dazu({k:kR,art:'rg',d:schluss.d,t:uiWort(v?'Verkauf':'Rechnung')+' '+nr+wer,b:nr,z:L,mw:buMw(T),s:T.T+'|'+T.V+'|'+schluss.d,muss:buAnzFalsch(bR,T.T-c0,C),aid:a.id})}
    return}
  var teilRg=re?teilrechnungen(a).map(function(x){return {id:x.id,d:x.datum||isoOf(x.at),c:bc(x.betrag)}}).filter(function(x){return x.c&&x.d}):[];
  teilRg.forEach(function(x,i){var L=[];buZ(L,C.k.deb,x.c,'s');buZ(L,C.k.anz,x.c,'h');dazu({k:'tr:'+a.id+':'+x.id,art:'rg',d:x.d,t:uiWort('Teilrechnung')+' '+trNum(a,i)+' · '+nr+wer,b:nr,z:L,s:x.c+'||'+x.d,aid:a.id})});
  if(fertig&&dRe){
    var ids=[],anz=0;Z.forEach(function(z){if(z.tr)return;var g=alsAnz(z);if(g===null?z.d<dRe:g){ids.push(z.id);anz+=z.c}});teilRg.forEach(function(x){if(C.B['tr:'+a.id+':'+x.id]||x.d<=dRe){ids.push(x.id);anz+=x.c}});
    anz=Math.min(anz,T.T);var M=[];buZ(M,C.k.anz,anz,'s');buZ(M,C.k.deb,T.T-anz,'s');buErloes(M,T,C);
    dazu({k:kR,art:'rg',d:dRe,t:uiWort(v?'Verkauf':'Rechnung')+' '+nr+wer,b:nr,z:M,mw:buMw(T),s:T.T+'|'+T.V+'|'+dRe,anz:ids,aid:a.id})}
  Z.forEach(function(z){var vor=!fertig||!dRe||(bR&&bR.quelle?(bR.quelle.anz||[]).indexOf(z.id)>=0:z.d<dRe);zahl(z,z.tr?'deb':vor?'anz':'deb')})}

/* ---------- Alle Vorschläge ---------- */
var BU_SPKONTO={material:'4000'};
function buKontext(){var K=bilKMap(),B={},akt=buAktiv();akt.forEach(function(r){if(r.quelle&&r.quelle.k)B[r.quelle.k]=r});
  return {K:K,k:buKonten(K),B:B,akt:akt,ver:steuerMethode()==='vereinnahmt',ab:buAb(),set:buSet()}}
function buVorschlaege(){
  var C=buKontext(),D={},E=[],P=[],weg=C.set.weg||{};
  function dazu(e){if(D[e.k])return;D[e.k]=e;E.push(e)}
  recs('auftrag').forEach(function(a){try{buMitAuftrag(a,function(){buAuftrag(a,C,dazu)})}catch(x){console.warn('Vorschlag',a.nr,x)}});
  recs('spese').forEach(function(s){var c=bc(s.betrag);if(s.probe||c<=0||!s.datum)return;var L=[],k=BU_SPKONTO[s.kategorie];buZ(L,k&&C.K[k]&&!C.K[k].inaktiv?k:C.k.sp,c,'s');buZ(L,C.k.spg,c,'h');
    dazu({k:'sp:'+s.id,art:'sp',d:s.datum,t:uiWort('Spesen')+' '+(s.userName||'')+' · '+uiWort(spKatLabel(s.kategorie))+(s.text?' · '+s.text:''),b:s.auftragNr||'',z:L,s:c+'||'+s.datum})});
  if(typeof kasVorschlag==='function'){kasVorschlag(C,dazu);gdVorschlag(C,dazu)}
  if(!C.ver)recs('altop').forEach(function(r){(r.zahlungen||[]).forEach(function(z){var c=bc(z.betrag);if(!c||!z.dt)return;var L=[];buZ(L,C.k[buGeldKonto(z.quelle)],c,'s');buZ(L,C.k.deb,c,'h');
    dazu({k:'ao:'+r.id+':'+z.id,art:'zahl',d:z.dt,t:uiWort('Zahlung')+' '+(r.nr||'')+(r.kunde?' · '+r.kunde:''),b:r.nr||'',z:L,s:c+'||'+z.dt})})});
  try{buKursVorschlag(C,dazu)}catch(x){console.warn(x)}
  var offenGj={};function offen(d){var g=bilGjOf(d);if(offenGj[g]===undefined)offenGj[g]=bilGjOffen(g);return offenGj[g]}
  /* von Hand gebucht? Gleicher Betrag und Rechnungsnummer im Text, oder gleicher Betrag, nahes Datum und ein gemeinsames Konto */
  var hand={};C.akt.forEach(function(r){if(r.quelle||r.kred)return;var c=buSumme(r.z||[]);(hand[c]=hand[c]||[]).push(r)});
  function doppelt(p){var c=buBetrag(p),t0=Date.parse(p.d+'T12:00:00'),x=(hand[c]||[]).filter(function(r){
      if(p.b&&String(p.b).length>2&&((r.text||'')+' '+(r.beleg||'')).indexOf(p.b)>=0)return true;
      return Math.abs(Date.parse(r.datum+'T12:00:00')-t0)<=5*864e5&&(r.z||[]).some(function(l){return p.z.some(function(m){return m.k===l.k&&!!bc(m.s)===!!bc(l.s)})})})[0];return x?x.nr:''}
  E.forEach(function(e){var b=C.B[e.k];
    if(!b){if(e.d<C.ab||!offen(e.d))return;e.typ='neu';e.dop=doppelt(e);P.push(e);return}
    if(!buSigGleich(b.quelle.s,e.s)||e.muss){e.typ='aend';e.bid=b.id;e.bnr=b.nr;e.wegk=e.k+'|'+e.s;if(offen(e.d)&&offen(bilStornoDatum(b)))P.push(e)}});
  /* gebucht, aber die Quelle gibt es so nicht mehr */
  Object.keys(C.B).forEach(function(k){if(D[k])return;var b=C.B[k],art=k.slice(0,3),d=todayISO(),g='';
    if(art==='rg:'||art==='za:'||art==='tr:'){var a=rec(k.split(':')[1]);if(!a)return;g='Die Zahlung oder Rechnung wurde zurückgesetzt.';
      if(art==='rg:'){var s=(a.rechnungStorniert||[]).filter(function(x){return 'rg:'+a.id+':'+x.nr===k})[0];if(s){d=isoOf(s.at);g='Rechnung storniert'}}}
    else if(art==='sp:')g='Die Spese wurde gelöscht.';else if(art==='ka:'||art==='gu:')g='Eintrag gelöscht';else if(art==='ao:')g='Die Zahlung wurde rückgängig gemacht.';else return;
    if(d<b.datum)d=b.datum;if(!offen(d))d=todayISO();if(offen(d))P.push({k:k,art:'storno',typ:'storno',bid:b.id,bnr:b.nr,d:d,t:b.text,b:b.beleg||'',z:b.z.map(function(l){return {k:l.k,s:l.h||0,h:l.s||0}}),grund:g,wegk:k+'|x'})});
  buBankVorschlaege(C,offen,doppelt).forEach(function(p){P.push(p)});
  P.forEach(function(p){p.weg=!!weg[p.wegk||p.k];p.c=buBetrag(p)});
  P.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:(x.art==='rg'?0:1)-(y.art==='rg'?0:1)});
  BU.C=C;BU.P=P;BU.Pw=buKey();return P}
function buBankVorschlaege(){return []}   /* Bankauszug: siehe weiter unten */
function buAn(p){if(p.weg)return false;var x=BU.an[p.wegk||p.k];return x===undefined?!p.dop&&!p.fehlt:!!x&&!p.fehlt}
/* Pro Anzeige der Bilanz genügt eine Berechnung */
function buListe(){return BU.P&&BU.Pw===buKey()?BU.P:buVorschlaege()}
function buZahlOffen(){if(!BILK.k1)return 0;try{return buListe().filter(function(p){return !p.weg}).length}catch(e){console.warn(e);return 0}}
function buAnzahlHTML(){var n=buZahlOffen();return n?' <span class="buanz">'+(n>99?'99+':n)+'</span>':''}
var bilanzHTMLV227=bilanzHTML;bilanzHTML=function(){BU.P=null;return bilanzHTMLV227.apply(this,arguments)};

/* ---------- Buchen ---------- */
function buBuche(p){var b;
  if(p.typ==='storno'){var o=bilRec(p.bid);if(!o||bilStornoMap()[o.id])return null;return bilStornoErzeugen(o,p.d,uiWort(p.grund))}
  var d={datum:p.d,text:p.t,beleg:p.b,z:p.z,mw:p.mw||null,quelle:{k:p.k,s:p.s||''},kz:p.kz||''};if(p.anz)d.quelle.anz=p.anz;
  if(p.typ==='aend'){var alt=bilRec(p.bid);if(!alt||bilStornoMap()[alt.id])return null;bilStornoErzeugen(alt,bilStornoDatum(alt),uiWort('Korrektur'));d.korrektur={von:alt.id};if(alt.bb)d.bb=alt.bb}
  b=bilBuchungErzeugen(d);if(p.nach)p.nach(b);return b}
function buBuchen(){if(bilGesperrt())return;var L=buVorschlaege().filter(buAn),fehl=0,erste='',letzte='';
  if(!L.length){toast('Nichts ausgewählt.');return}
  var n=0;L.forEach(function(p){if(!p.z.length||bilZPruefen(p.z)){fehl++;return}var b=buBuche(p);if(!b)return;n++;erste=erste||b.nr;letzte=b.nr});
  BU.an={};if(n)audit('Bilanz: Vorschläge gebucht ('+n+': '+erste+(n>1?'–'+letzte:'')+')');stay();toast(n===1?'1 Buchung erfasst':n+' Buchungen erfasst');if(fehl)console.warn('Vorschläge ohne Buchung',fehl)}
function buFinde(k){return (BU.P||[]).filter(function(p){return (p.wegk||p.k)===k})[0]}
function buAnpassen(k){var p=buFinde(k);if(!p||p.typ!=='neu')return;var S=p.z.filter(function(l){return bc(l.s)}),H=p.z.filter(function(l){return bc(l.h)}),q={k:p.k,s:p.s||''};if(p.anz)q.anz=p.anz;
  var d={modus:'sammel',datum:p.d,text:p.t,beleg:p.b,quelle:q,kz:p.kz||'',lern:p.lern||'',lines:p.z.map(function(l){return {k:l.k,s:bc(l.s)?String(bc(l.s)/gT()):'',h:bc(l.h)?String(bc(l.h)/gT()):''}})};
  if(p.fehlt||(S.length===1&&H.length===1)){d.modus='einfach';d.s=S[0]?S[0].k:'';d.h=H[0]?H[0].k:'';d.bet=String(p.c/gT());d.lines=null}
  bilBuchDialog(d)}
function buWeg(k,ja){buSetze(function(s){s.weg=s.weg||{};if(ja)s.weg[k]=Date.now();else delete s.weg[k]});stay()}

/* ---------- Anzeige ---------- */
function buKontoText(C,L){return L.map(function(l){return '<span class="notr">'+esc(l.k)+'</span> <small>'+esc((C.K[l.k]||{}).name||'')+'</small>'}).join(', ')}
function buZeileHTML(p){var C=BU.C,k=p.wegk||p.k,S=p.z.filter(function(l){return bc(l.s)}),H=p.z.filter(function(l){return bc(l.h)}),an=buAn(p);
  var h='<div class="buz'+(an?'':' aus')+'"><label class="buz-k"><input type="checkbox" data-bu="an" data-k="'+esc(k)+'"'+(an?' checked':'')+(p.fehlt?' disabled':'')+' aria-label="Auswählen"><span class="buz-t"><b class="notr">'+esc(p.t)+'</b><span>'+esc(fmtDate(p.d))+
    (p.typ==='aend'?' · <span class="pill gold">geändert</span>':'')+(p.typ==='storno'?' · <span class="pill red">Storno</span>':'')+(p.dop?' · <span class="pill gold">vielleicht schon gebucht</span> <span class="notr">'+esc(p.dop)+'</span>':'')+'</span></span><span class="buz-b">'+bilFmt(p.c)+'</span></label>'+
    '<div class="buz-d">'+(p.typ==='storno'?'<span>'+esc(p.grund)+'</span> <span class="notr">'+esc(p.bnr)+'</span>':'<span class="buz-s"><i>Soll</i> '+buKontoText(C,S)+'</span><span class="buz-s"><i>Haben</i> '+buKontoText(C,H)+'</span>')+(p.fehlt?buKontoWahl(p):'')+
    '<span class="buz-a">'+(p.typ==='neu'?'<button type="button" class="linkbtn" data-act="bu-anpassen" data-k="'+esc(k)+'">Anpassen</button>':'')+'<button type="button" class="linkbtn" data-act="bu-weg" data-k="'+esc(k)+'">Nicht buchen</button></span></div></div>';
  return h}
function buKontoWahl(){return ''}
function buSeiteHTML(gj){if(BU.wart&&BU.wart.length&&typeof buDateien==='function'){var wa=BU.wart;BU.wart=null;setTimeout(function(){buDateien(wa)},60)}var P=buListe(),L=P.filter(function(p){return !p.weg}),W=P.filter(function(p){return p.weg}),an=L.filter(buAn),sum=an.reduce(function(s,p){return s+p.c},0),C=BU.C,M=BU.msg;
  var h=buAndereHTML()+buBelegKopfHTML();
  if(M)h+='<div class="note'+(M.warn?' warn':'')+'" style="margin:14px 0">'+M.html+'</div>';
  h+='<div class="bu-titel"><h3 class="sub3">Vorschläge zum Buchen'+(L.length?' <span class="cnt">'+L.length+'</span>':'')+'</h3>'+(L.length>1?'<button type="button" class="linkbtn" data-act="bu-alle" data-v="'+(an.length?'0':'1')+'">'+(an.length?'Keine auswählen':'Alle auswählen')+'</button>':'')+'</div>'+
    '<p class="hint" style="margin:0 0 10px">Aus Rechnungen, Zahlungen und Spesen ab '+esc(fmtDate(C.ab))+'.'+qh('Die Vorschläge entstehen von selbst. Gebucht wird erst, wenn du sie übernimmst. Ändert sich eine Rechnung oder Zahlung später, schlägt die App die Korrektur vor. Beginn, Konten und MWST lassen sich unter «Einstellungen» ändern.')+' <button type="button" class="linkbtn inline" data-act="bu-set">Einstellungen</button></p>';
  if(!L.length)h+='<div class="emptyline">Alles gebucht. Neue Rechnungen, Zahlungen und Spesen erscheinen hier von selbst.</div>';
  else{h+='<div class="bul">'+lpListe('bu',L,buZeileHTML)+'</div>'+
    '<div class="actions bu-los'+(L.length>5?' fest':'')+'"><button type="button" class="btn primary" data-act="bu-buchen"'+(an.length?'':' disabled')+'>'+I.check+'Ausgewählte buchen ('+an.length+')</button><span class="hint">CHF '+bilFmt(sum)+'</span></div>'}
  h+=buLiefHTML();
  if(W.length)h+='<details class="qshelp" style="margin-top:14px"><summary>Nicht gebucht ('+W.length+')</summary>'+W.slice(0,200).map(function(p){return '<div class="erow"><span class="t"><b class="notr">'+esc(p.t)+'</b><span>'+esc(fmtDate(p.d))+' · CHF '+bilFmt(p.c)+'</span></span><button type="button" class="btn sm" data-act="bu-doch" data-k="'+esc(p.wegk||p.k)+'">Wieder vorschlagen</button></div>'}).join('')+'</details>';
  return h}
function buBelegKopfHTML(){return ''}
function buLiefHTML(){return ''}
/* Hinweis in der Übersicht */
function buHinweisHTML(){var n=buZahlOffen(),o=typeof buOffeneLief==='function'?buOffeneLief().filter(function(x){return x.r.kred.fael&&x.r.kred.fael<todayISO()}).length:0;if(!n&&!o)return '';
  return '<div class="note buhin" style="margin-bottom:14px"><span>'+(n?'<b>'+(n===1?'1 Vorschlag zum Buchen':n+' Vorschläge zum Buchen')+'</b>':'')+(n&&o?' · ':'')+(o?(o===1?'1 Lieferantenrechnung ist überfällig':o+' Lieferantenrechnungen sind überfällig'):'')+'</span> <button type="button" class="btn sm" data-act="bil-tab" data-v="vorschlag">Ansehen</button></div>'}

/* ---------- Einstellungen ---------- */
function buSetDialog(){var s=buSet(),K=bilKMap(),k=buKonten(K);
  openDialog('<h2>Einstellungen für Vorschläge</h2><div class="grid bilg"><label class="fld"><span class="lab">Vorschläge ab</span><input type="date" id="buAb" value="'+esc(buAb())+'"><span class="fhint">Was davor liegt, wird nicht vorgeschlagen.</span></label>'+
    '<label class="fld"><span class="lab">MWST</span><select id="buMw"><option value="">Getrennt buchen (effektive Abrechnung)</option><option value="brutto"'+(s.mw==='brutto'?' selected':'')+'>Nicht trennen (Saldosteuersatz oder ohne MWST)</option></select><span class="fhint">'+(steuerMethode()==='vereinnahmt'?'Abrechnung nach vereinnahmtem Entgelt: gebucht wird bei der Zahlung.':'Abrechnung nach vereinbartem Entgelt: gebucht wird bei der Rechnung.')+'</span></label></div>'+
    '<details class="qshelp"><summary>Konten</summary><div class="grid bilg" style="margin-top:10px">'+BU_ROLLEN.map(function(r){return '<label class="fld"><span class="lab">'+esc(r[1])+'</span><select data-buk="'+r[0]+'">'+bilKOpts(k[r[0]])+'</select></label>'}).join('')+'</div></details>'+
    '<div id="buKiBox">'+(typeof kiSetHTML==='function'?kiSetHTML():'')+'</div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="bu-set-ok">Speichern</button></div>',{wide:true})}
function buSetSpeichern(){if(bilGesperrt())return;var ab=($('#buAb')||{}).value,mw=($('#buMw')||{}).value||'',k={};
  $$('[data-buk]').forEach(function(x){var std=BU_ROLLEN.filter(function(r){return r[0]===x.dataset.buk})[0][2];if(x.value&&x.value!==std)k[x.dataset.buk]=x.value});
  buSetze(function(s){if(/^\d{4}-\d\d-\d\d$/.test(ab||''))s.ab=ab;s.mw=mw;s.k=k});audit('Bilanz: Einstellungen für Vorschläge geändert (ab '+buAb()+')');BU.teile.clear();closeDialog();stay();toast('Gespeichert')}

/* ---------- Klicks ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="bu-"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;var act=b.dataset.act,k=b.dataset.k;
  if(act==='bu-buchen')buBuchen();
  else if(act==='bu-alle'){var ja=b.dataset.v==='1';buVorschlaege().forEach(function(p){if(!p.weg)BU.an[p.wegk||p.k]=ja});stay()}
  else if(act==='bu-anpassen')buAnpassen(k);
  else if(act==='bu-weg')buWeg(k,true);
  else if(act==='bu-doch')buWeg(k,false);
  else if(act==='bu-set'){if(!bilGesperrt())buSetDialog()}
  else if(act==='bu-set-ok')buSetSpeichern()});
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.bu!=='an')return;BU.an[t.dataset.k]=!!t.checked;
  var z=t.closest('.buz'),L=(BU.P||[]).filter(buAn),b=$('[data-act="bu-buchen"]');if(z)z.classList.toggle('aus',!t.checked);
  if(b){b.disabled=!L.length;b.lastChild.textContent='Ausgewählte buchen ('+L.length+')';var s=b.parentNode.querySelector('.hint');if(s)s.textContent='CHF '+bilFmt(L.reduce(function(x,p){return x+p.c},0))}});
(function(){try{var s=document.createElement('style');s.id='v228Css';s.textContent=
  '.bul{border-top:1px solid var(--line)}.buz{border-bottom:1px solid var(--line);padding:10px 0}.buz.aus .buz-t,.buz.aus .buz-b,.buz.aus .buz-s{opacity:.6}'+
  '.buz-k{display:flex;align-items:flex-start;gap:12px;cursor:pointer}.buz-k input{width:22px;height:22px;flex:none;margin:2px 0 0;accent-color:var(--btn)}.buz-t{flex:1;min-width:0}.buz-t b{display:block;font-weight:600;overflow-wrap:anywhere}.buz-t>span{color:var(--ink-2);font-size:14px}'+
  '.buz-b{font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}'+
  '.buz-d{display:flex;flex-wrap:wrap;gap:2px 14px;align-items:baseline;margin:4px 0 0 34px;font-size:14px;color:var(--ink-2)}.buz-s{flex:1 1 220px;min-width:0}.buz-s i{font-style:normal;color:var(--ink-3);margin-right:4px}.buz-s small{font-size:13px;color:var(--ink-3)}'+
  '.buz-a{flex:1 1 100%;display:flex;gap:18px;flex-wrap:wrap}.buz-a .linkbtn{min-height:36px;margin:0;padding:0;font-size:14px}'+
  '.bu-titel{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 14px;margin:20px 0 4px}.bu-titel h3{margin:0}.bu-titel .linkbtn{margin:0;min-height:36px;padding:0;font-size:14px}'+
  '.bu-los{padding:12px 0 0;margin:0;align-items:center}.bu-los.fest{position:sticky;bottom:0;background:var(--surface);padding:10px 0;z-index:2}'+
  '.buhin{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}'+
  '.buanz{display:inline-block;min-width:20px;padding:0 6px;margin-left:6px;border-radius:999px;background:var(--ak-amber,#96501E);color:#fff;font-size:12px;line-height:20px;text-align:center}'+
  '@media (max-width:520px){.buz-d{margin-left:0}}';
  document.head.appendChild(s)}catch(e){}})();

