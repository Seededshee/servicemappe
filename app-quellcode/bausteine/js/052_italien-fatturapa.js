/* ⟪Baustein fpa⟫ */

/* ===== 2.9.4: Italien – FatturaPA (XML für das SdI) =====
   Ausgeben: Rechnung als FatturaPA 1.2 (FPR12, Spezifikation 1.9). Die Datei wird nach dem Erzeugen wieder eingelesen und
   nachgerechnet; nur eine stimmige Datei wird gespeichert. Hochladen im Portal «Fatture e Corrispettivi» der Agenzia delle Entrate.
   Einlesen: Benachrichtigungen des SdI (Ricevuta di consegna, Notifica di scarto …) und FatturaPA-Dateien (auch .p7m). */
var FPA={dlg:null};
function fpaOn(){try{return LAND()==='IT'}catch(e){return false}}
function fpaSt(){var st=settings();return st.fpa&&typeof st.fpa==='object'?st.fpa:{}}
/* SdI nimmt nur Zeichen aus Basic Latin und Latin-1 an */
function fpaLat(s,max){s=String(s==null?'':s).replace(/[\u2018\u2019\u201A\u2032]/g,"'").replace(/[\u201C\u201D\u201E\u2033]/g,'"').replace(/[\u2013\u2014\u2212]/g,'-').replace(/\u2026/g,'...').replace(/\u20AC/g,'EUR').replace(/[\u00A0\u2009\u202F]/g,' ').replace(/[\r\n\t]+/g,' ')
  .normalize('NFC').replace(/[^\u0020-\u007E\u00A0-\u00FF]/g,function(c){var d=c.normalize('NFD').replace(/[\u0300-\u036f]/g,'');return /^[\u0020-\u007E]+$/.test(d)?d:'?'}).replace(/\s+/g,' ').trim();
  return max&&s.length>max?s.slice(0,max):s}
function fpaUp(s){return String(s||'').toUpperCase().replace(/[\s.\-\/]/g,'')}
function fpaPivaOk(p){p=fpaUp(p).replace(/^IT/,'');if(!/^\d{11}$/.test(p))return false;var s=0;for(var i=0;i<11;i++){var d=+p[i];if(i%2){d*=2;if(d>9)d-=9}s+=d}return s%10===0}
function fpaCfOk(c){c=fpaUp(c);if(/^\d{11}$/.test(c))return fpaPivaOk(c);
  if(!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(c))return false;
  var odd={0:1,1:0,2:5,3:7,4:9,5:13,6:15,7:17,8:19,9:21,A:1,B:0,C:5,D:7,E:9,F:13,G:15,H:17,I:19,J:21,K:2,L:4,M:18,N:20,O:11,P:3,Q:6,R:8,S:12,T:14,U:16,V:10,W:22,X:25,Y:24,Z:23},s=0;
  for(var i=0;i<15;i++){var ch=c[i];s+=i%2===0?odd[ch]:(/\d/.test(ch)?+ch:ch.charCodeAt(0)-65)}return String.fromCharCode(65+s%26)===c[15]}
function fpaPiva(){var f=fpaSt(),u=fpaUp(f.piva||'');if(!u){var x=fpaUp(settings().uid||'').replace(/(MWST|TVA|IVA)$/,'');if(/^(IT)?\d{11}$/.test(x))u=x}return u.replace(/^IT/,'')}
function fpaKd(k){return k&&k.fpa&&typeof k.fpa==='object'?k.fpa:{}}
function fpaPaese(k){var p=String(fpaKd(k).paese||'IT').toUpperCase();return /^[A-Z]{2}$/.test(p)?p:'IT'}
/* Was fehlt noch? (Firma und Kunde) */
function fpaFehlt(a){var f=fpaSt(),k=kundeOf(a),kd=fpaKd(k),out={firma:[],kunde:[]},st=settings();
  if(!fpaPivaOk(fpaPiva()))out.firma.push('Partita IVA der Firma');
  if(!/^RF\d{2}$/.test(f.regime||''))out.firma.push('Regime fiscale');
  if(!String(st.kStrasse||'').trim()||!String(st.kOrt||'').trim())out.firma.push('Adresse der Firma (Admin › Firma)');
  if(!/^\d{5}$/.test(String(st.kPlz||'').trim()))out.firma.push('CAP der Firma (5 Ziffern, Admin › Firma)');
  if(!k){out.kunde.push('Kunde');return out}
  var it=fpaPaese(k)==='IT';
  if(it){if(kd.tipo==='az'){if(!fpaPivaOk(kd.piva)&&!fpaCfOk(kd.cf))out.kunde.push('Partita IVA oder Codice Fiscale des Kunden')}
    else if(!fpaCfOk(kd.cf))out.kunde.push('Codice Fiscale des Kunden');
    var cod=fpaUp(kd.cod);if(!(/^[A-Z0-9]{7}$/.test(cod)||(cod===''&&(kd.tipo!=='az'||kd.pec))))out.kunde.push('Codice Destinatario (7 Zeichen) oder PEC');
    if(!/^\d{5}$/.test(String(kAdrById(k,'').plz||'').trim()))out.kunde.push('CAP des Kunden (5 Ziffern)')}
  if(!String(kAdrById(k,'').strasse||'').trim()||!String(kAdrById(k,'').ort||'').trim())out.kunde.push('Adresse des Kunden');
  return out}
/* ---------- Datei bauen ---------- */
function fpaA(n){return (Math.round((+n||0)*100)/100).toFixed(2)}
function fpaProg(i){return ((Math.floor(Date.now()/60000)+(i||0)).toString(36).toUpperCase()).slice(-5).padStart(5,'0')}
function fpaXml(a,part,prog){var re=ensureRechnung(a),st=settings(),f=fpaSt(),cur=sbCur(),k=kundeOf(a),kd=fpaKd(k),rate=mwRate(),r=rate/100;
  var re2={};for(var key in re)re2[key]=re[key];re2.positionen=part.pos;var t=totals(re2);
  var lines=[],sumL=0,offen=0,warn=[],cut=0,lg0=DOCLG,trd=function(x){try{return DOCLG!=='de'&&DOC_I18N[DOCLG]&&typeof docTxtL==='function'?docTxtL(x):x}catch(e){return x}};try{aLang(a)}catch(e){}
  part.pos.forEach(function(p){if(p.unbekannt){if(String(p.text||'').trim())offen++;return}if(!String(p.text||'').trim()&&!(+p.preis))return;
    var rl=mwVs(p,rate),c=posCalc(p,rl),net;if(c.m==='leist'){var dr=(+p.rab>0)?floor2(c.amt*(+p.rab)/100):0;net=r2((c.amt-dr)/(1+rl/100))}else net=r2(c.net);
    var q=num(p.menge);if(!(q>0))q=1;var tx=fpaLat(trd(String(p.text||'').replace(/\s+/g,' ').trim())||'-');if(tx.length>1000){tx=tx.slice(0,1000);cut++}
    lines.push({txt:tx,q:q,net:net,rate:rl});sumL=r2(sumL+net)});
  var excl=r2(t.nettoTotal),vat=r2(t.mwstTotal),incl=r2(excl+vat),diff=r2(sumL-excl),pre=r2(part.pre||0),rund=r2(t.rundung||0),pay=r2(incl-pre+rund);
  try{setDocLg(lg0)}catch(e){}
  /* 2.9.5: Zusammenfassung je MWST-Satz; Rabatt/Rundung als eigene Zeile im jeweiligen Satz */
  var gm=(t.mix||[{rate:t.rate}]).map(function(x){return x.rate});
  var grp=gm.map(function(rr){var g=t.mix?t.mix.filter(function(x){return x.rate===rr})[0]:null,ex=r2(g?g.netto:t.nettoTotal),va=r2(g?g.mwstTotal:t.mwstTotal),sl=r2(lines.filter(function(l){return l.rate===rr}).reduce(function(s2,l){return s2+l.net},0));return {rate:rr,excl:ex,vat:va,diff:t.mix?r2(sl-ex):diff}});
  var rabT=(+re.rabatt>0||part.pos.some(function(p){return +p.rab>0}))?'Sconto':'Arrotondamento';
  grp.forEach(function(g){if(g.diff>0)lines.push({txt:rabT,q:1,net:-g.diff,rate:g.rate});if(g.diff<0)lines.push({txt:t.aufschlag>0?'Maggiorazione materiale':'Arrotondamento',q:1,net:-g.diff,rate:g.rate})});
  var zeroG=grp.filter(function(g){return !(g.rate>0)})[0],zero=!!zeroG,forf=f.regime==='RF19',natura=zero?'N2.2':'',rif=zero?(forf?'Art. 1, commi 54-89, L. 190/2014 - Regime forfettario':'Operazione non soggetta a IVA'):'';
  var bollo=zero&&zeroG.excl>77.47;
  var piva=fpaPiva(),cf=fpaUp(f.cf||''),paeseK=k?fpaPaese(k):'IT',itK=paeseK==='IT';
  var cod=itK?(fpaUp(kd.cod)||'0000000'):'XXXXXXX',pec=itK&&cod==='0000000'&&kd.pec?String(kd.pec).trim():'';
  var adrK=k?kAdrById(k,''):{},capK=itK?String(adrK.plz||'').trim():'00000';
  var X=function(tag,v){return '<'+tag+'>'+sbX(v)+'</'+tag+'>'};
  var sede=function(o){return '<Sede>'+X('Indirizzo',fpaLat(o.ind,60)||'-')+X('CAP',o.cap)+X('Comune',fpaLat(o.com,60)||'-')+(o.prov&&o.naz==='IT'?X('Provincia',o.prov):'')+X('Nazione',o.naz)+'</Sede>'};
  var nomeK=k?(k.firma&&(kd.tipo==='az'||!k.nachname)?'<Denominazione>'+sbX(fpaLat(k.firma,80))+'</Denominazione>':(k.nachname?X('Nome',fpaLat(k.vorname||'-',60))+X('Cognome',fpaLat(k.nachname,60)):'<Denominazione>'+sbX(fpaLat(kShort(k),80))+'</Denominazione>')):'<Denominazione>-</Denominazione>';
  var idK='';if(itK){var kp=fpaUp(kd.piva).replace(/^IT/,'');if(kd.tipo==='az'&&fpaPivaOk(kp))idK+='<IdFiscaleIVA>'+X('IdPaese','IT')+X('IdCodice',kp)+'</IdFiscaleIVA>';if(fpaCfOk(kd.cf))idK+=X('CodiceFiscale',fpaUp(kd.cf))}
  else{var fv=fpaUp(kd.piva).replace(new RegExp('^'+paeseK),'');idK='<IdFiscaleIVA>'+X('IdPaese',paeseK)+X('IdCodice',fv||'99999999999')+'</IdFiscaleIVA>'}
  var scad=faelligISO(re,st),iban=ibanIst(st.iban)?String(st.iban||'').replace(/\s/g,'').toUpperCase():'';
  var nr=fpaLat(part.nr,20);
  var x='<?xml version="1.0" encoding="UTF-8"?>\n<p:FatturaElettronica versione="FPR12" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2 http://www.fatturapa.gov.it/export/fatturazione/sdi/fatturapa/v1.2/Schema_del_file_xml_FatturaPA_versione_1.2.xsd">'+
   '<FatturaElettronicaHeader><DatiTrasmissione><IdTrasmittente>'+X('IdPaese','IT')+X('IdCodice',piva)+'</IdTrasmittente>'+X('ProgressivoInvio',prog)+X('FormatoTrasmissione','FPR12')+X('CodiceDestinatario',cod)+
     ((st.telefon||st.antwortMail||st.email)?'<ContattiTrasmittente>'+(String(st.telefon||'').replace(/[^\d+]/g,'').length>=5?X('Telefono',String(st.telefon).replace(/[^\d+]/g,'').slice(0,12)):'')+((st.antwortMail||st.email)?X('Email',fpaLat(st.antwortMail||st.email,256)):'')+'</ContattiTrasmittente>':'')+(pec?X('PECDestinatario',pec):'')+'</DatiTrasmissione>'+
   '<CedentePrestatore><DatiAnagrafici><IdFiscaleIVA>'+X('IdPaese','IT')+X('IdCodice',piva)+'</IdFiscaleIVA>'+(cf&&fpaCfOk(cf)?X('CodiceFiscale',cf):'')+'<Anagrafica>'+X('Denominazione',fpaLat(st.firma||'-',80))+'</Anagrafica>'+X('RegimeFiscale',f.regime||'RF01')+'</DatiAnagrafici>'+
     sede({ind:[st.kStrasse,st.kHausnr].filter(Boolean).join(' '),cap:String(st.kPlz||'').trim(),com:st.kOrt,prov:String(f.prov||'').toUpperCase(),naz:'IT'})+'</CedentePrestatore>'+
   '<CessionarioCommittente><DatiAnagrafici>'+idK+'<Anagrafica>'+nomeK+'</Anagrafica></DatiAnagrafici>'+sede({ind:adrK.strasse,cap:capK,com:adrK.ort,prov:String(kd.prov||'').toUpperCase(),naz:paeseK})+'</CessionarioCommittente></FatturaElettronicaHeader>'+
   '<FatturaElettronicaBody><DatiGenerali><DatiGeneraliDocumento>'+X('TipoDocumento','TD01')+X('Divisa',cur)+X('Data',re.datum||todayISO())+X('Numero',nr)+
     (bollo?'<DatiBollo>'+X('BolloVirtuale','SI')+X('ImportoBollo','2.00')+'</DatiBollo>':'')+X('ImportoTotaleDocumento',fpaA(incl))+(rund?X('Arrotondamento',fpaA(rund)):'')+
     (offen?X('Causale',offen===1?'1 posizione senza prezzo, non inclusa nel totale':offen+' posizioni senza prezzo, non incluse nel totale'):'')+'</DatiGeneraliDocumento></DatiGenerali>'+
   '<DatiBeniServizi>'+lines.map(function(l,i){return '<DettaglioLinee>'+X('NumeroLinea',i+1)+X('Descrizione',l.txt)+X('Quantita',(+l.q).toFixed(2))+X('PrezzoUnitario',(l.net/l.q).toFixed(Math.abs(l.net/l.q-Math.round(l.net/l.q*100)/100)>1e-9?6:2))+X('PrezzoTotale',fpaA(l.net))+X('AliquotaIVA',fpaA(l.rate))+(l.rate>0?'':X('Natura',natura))+'</DettaglioLinee>'}).join('')+
     grp.map(function(g){var z=!(g.rate>0);return '<DatiRiepilogo>'+X('AliquotaIVA',fpaA(g.rate))+(z?X('Natura',natura):'')+X('ImponibileImporto',fpaA(g.excl))+X('Imposta',fpaA(g.vat))+(z?'':X('EsigibilitaIVA','I'))+(z?X('RiferimentoNormativo',rif.slice(0,100)):'')+'</DatiRiepilogo>'}).join('')+'</DatiBeniServizi>'+
   (pay>0.004?'<DatiPagamento>'+X('CondizioniPagamento','TP02')+'<DettaglioPagamento>'+X('ModalitaPagamento','MP05')+X('DataScadenzaPagamento',scad)+X('ImportoPagamento',fpaA(pay))+(iban?X('IBAN',iban):'')+'</DettaglioPagamento></DatiPagamento>':'')+
   '</FatturaElettronicaBody></p:FatturaElettronica>';
  if(cur!=='EUR')warn.push('Für das SdI ist EUR üblich · Firmenwährung: '+cur);
  if(offen)warn.push(offen===1?'1 Position ohne Preis ist nicht enthalten.':offen+' Positionen ohne Preis sind nicht enthalten.');
  if(cut)warn.push('Sehr lange Texte wurden auf 1000 Zeichen gekürzt.');
  if(bollo)warn.push('Imposta di bollo: In der Datei steht die virtuelle Stempelsteuer von EUR 2.00 (Rechnung ohne MWST über EUR 77.47). Bezahlt wird sie vierteljährlich mit F24.');
  if(zero&&!forf)warn.push('Rechnung ohne MWST: Natura N2.2 (nicht steuerbar). Bitte mit dem Treuhänder prüfen, ob eine andere Natura gilt.');
  if(pre>0.004)warn.push('Anzahlung abgezogen · Zu zahlen: '+cur+' '+chf(pay));
  if(itK&&cod==='0000000'&&!pec)warn.push('Kein Codice Destinatario und keine PEC: Das SdI legt die Rechnung im Bereich des Kunden ab (Fatture e Corrispettivi). Gib dem Kunden zusätzlich das PDF.');
  return {xml:x,soll:{nr:nr,cur:cur,lines:lines.length,excl:excl,vat:vat,incl:incl,pay:pay,rate:rate,piva:piva,cod:cod},warn:warn,datei:'IT'+piva+'_'+prog+'.xml'}}
/* ---------- wieder einlesen und nachrechnen ---------- */
function fpaPruefe(xml,soll){var f=[],doc;
  try{doc=new DOMParser().parseFromString(xml,'application/xml')}catch(e){return {ok:false,fehler:['Die Datei liess sich nicht wieder einlesen.']}}
  if(!doc||doc.getElementsByTagName('parsererror').length)return {ok:false,fehler:['Die erzeugte Datei ist kein gültiges XML.']};
  var R=doc.documentElement;if(!R||R.localName!=='FatturaElettronica'||R.getAttribute('versione')!=='FPR12')return {ok:false,fehler:['Die erzeugte Datei ist keine FatturaPA.']};
  var eq=function(a,b){return Math.abs((+a||0)-(+b||0))<0.005};
  var H=sbKids(R,'FatturaElettronicaHeader')[0],B=sbKids(R,'FatturaElettronicaBody')[0];if(!H||!B)return {ok:false,fehler:['Kopf oder Inhalt fehlt.']};
  var dt=sbKids(H,'DatiTrasmissione')[0],ced=sbKids(H,'CedentePrestatore')[0],ces=sbKids(H,'CessionarioCommittente')[0];
  if(!/^[A-Z0-9]{7}$/.test(sbTxt(dt,['CodiceDestinatario'])))f.push('Codice Destinatario fehlt oder ist falsch.');
  if(!fpaPivaOk(sbTxt(ced,['DatiAnagrafici','IdFiscaleIVA','IdCodice'])))f.push('Partita IVA der Firma ist ungültig.');
  if(!/^RF\d{2}$/.test(sbTxt(ced,['DatiAnagrafici','RegimeFiscale'])))f.push('Regime fiscale fehlt.');
  var da=sbKids(ces,'DatiAnagrafici')[0];if(!da||!(sbKids(da,'IdFiscaleIVA').length||sbKids(da,'CodiceFiscale').length))f.push('Steuernummer des Kunden fehlt.');
  [ced,ces].forEach(function(p){var s=sbKids(p,'Sede')[0];if(!s||!sbTxt(s,['Indirizzo'])||!/^\d{5}$/.test(sbTxt(s,['CAP']))||!sbTxt(s,['Comune'])||!/^[A-Z]{2}$/.test(sbTxt(s,['Nazione'])))f.push('Adresse unvollständig (Indirizzo, CAP, Comune, Nazione).')});
  var dg=sbTxt(B,['DatiGenerali','DatiGeneraliDocumento','Numero']);if(dg!==soll.nr)f.push('Rechnungsnummer stimmt nicht.');if(!/\d/.test(dg))f.push('Die Rechnungsnummer muss eine Ziffer enthalten.');
  if(sbTxt(B,['DatiGenerali','DatiGeneraliDocumento','Divisa'])!==soll.cur)f.push('Währung stimmt nicht.');
  var bs=sbKids(B,'DatiBeniServizi')[0],L=bs?sbKids(bs,'DettaglioLinee'):[],sum=0,badL=0;
  L.forEach(function(l){var q=sbNum(l,['Quantita']),pu=sbNum(l,['PrezzoUnitario']),pt=sbNum(l,['PrezzoTotale']);sum+=pt;if(Math.abs(q*pu-pt)>0.01)badL++;if(+sbTxt(l,['AliquotaIVA'])===0&&!sbTxt(l,['Natura']))badL++});
  if(badL)f.push('Menge × Preis stimmt bei '+badL+' Positionen nicht.');
  if(L.length!==soll.lines)f.push('Anzahl Positionen stimmt nicht.');
  var rp=bs?sbKids(bs,'DatiRiepilogo'):[],imp=0,tax=0;rp.forEach(function(x){imp+=sbNum(x,['ImponibileImporto']);tax+=sbNum(x,['Imposta']);var al=sbNum(x,['AliquotaIVA']);if(Math.abs(sbNum(x,['ImponibileImporto'])*al/100-sbNum(x,['Imposta']))>1)f.push('MWST in der Zusammenfassung stimmt nicht mit dem Satz überein.')});
  if(!eq(sum,imp))f.push('Summe der Positionen stimmt nicht mit der Zusammenfassung überein.');
  rp.forEach(function(x){var al=sbTxt(x,['AliquotaIVA']),sl=0;L.forEach(function(l){if(sbTxt(l,['AliquotaIVA'])===al)sl+=sbNum(l,['PrezzoTotale'])});if(!eq(sl,sbNum(x,['ImponibileImporto'])))f.push('Positionen zum Satz '+rateTxt(+al)+' % stimmen nicht mit der Zusammenfassung überein.')});
  if(rp.length!==rp.map(function(x){return sbTxt(x,['AliquotaIVA'])}).filter(function(v,i,a){return a.indexOf(v)===i}).length)f.push('Ein MWST-Satz kommt in der Zusammenfassung doppelt vor.');
  if(!eq(imp,soll.excl)||!eq(tax,soll.vat))f.push('Die Beträge weichen von der Rechnung in der App ab.');
  var tot=sbNum(B,['DatiGenerali','DatiGeneraliDocumento','ImportoTotaleDocumento']);if(!eq(tot,imp+tax))f.push('Gesamtbetrag stimmt nicht.');
  var pg=sbTxt(B,['DatiPagamento','DettaglioPagamento','ImportoPagamento']);if(pg!==''&&!eq(+pg,soll.pay))f.push('Zahlbetrag stimmt nicht.');
  if(/[^\u0009\u000A\u000D\u0020-\u007E\u00A0-\u00FF]/.test(xml))f.push('Die Datei enthält Zeichen, die das SdI nicht annimmt.');
  return {ok:!f.length,fehler:f.filter(function(x,i,a){return a.indexOf(x)===i})}}
/* ---------- speichern ---------- */
async function fpaSpeichern(aid){if(!isAdmin()){toast('Nur für den Admin');return}
  var a=rec(aid);if(!a||!a.rechnung){toast('Rechnung nicht gefunden');return}
  var fe=fpaFehlt(a);if(fe.firma.length||fe.kunde.length){fpaDialog(aid,fe);return}
  var parts;try{parts=sbParts(a)}catch(e){toast('Rechnung nicht lesbar');return}
  var done=[],warn=[];
  for(var i=0;i<parts.length;i++){var b;try{b=fpaXml(a,parts[i],fpaProg(i))}catch(e){SB.msg={err:'Die FatturaPA liess sich nicht erzeugen · '+(e&&e.message||e)};stay();return}
    var chk=fpaPruefe(b.xml,b.soll);
    if(!chk.ok){SB.msg={err:'Prüfung nach dem Erzeugen fehlgeschlagen, nichts gespeichert · '+chk.fehler.join(' · ')};audit('FatturaPA '+parts[i].nr+': Prüfung fehlgeschlagen');stay();return}
    var ok=await saveFile(b.datei,b.xml,'application/xml');if(!ok){SB.msg={err:'Nicht gespeichert: '+b.datei};stay();return}
    var sha=await sbSha(b.xml);done.push({nr:parts[i].nr,datei:b.datei,sha:sha,pay:b.soll.pay});warn=warn.concat(b.warn)}
  var re=a.rechnung;re.eExport=(Array.isArray(re.eExport)?re.eExport:[]).concat(done.map(function(d){return {fmt:'FatturaPA',nr:d.nr,datei:d.datei,sha:d.sha,at:Date.now()}})).slice(-20);
  done.forEach(function(d){logEvent(a,'FatturaPA (XML) gespeichert: '+d.datei+' · Prüfsumme '+d.sha.slice(0,16))});touch(a,{now:true,meta:true});
  audit('FatturaPA gespeichert: '+done.map(function(d){return d.nr}).join(', '));
  SB.msg={ok:'Gespeichert und geprüft: '+done.map(function(d){return d.datei+' ('+sbCur()+' '+chf(d.pay)+')'}).join(', ')+'.',
    warn:['Nächster Schritt: Datei im Portal «Fatture e Corrispettivi» der Agenzia delle Entrate hochladen (Fatture elettroniche › Trasmissione). Die Antwort des SdI später hier einlesen.'].concat(warn.filter(function(x,i,arr){return arr.indexOf(x)===i}))};stay()}
/* ---------- Dialog: fehlende Angaben für Firma und Kunde ---------- */
var FPA_REG=[['RF01','RF01 · Ordinario'],['RF19','RF19 · Forfettario (L. 190/2014)'],['RF02','RF02 · Contribuenti minimi'],['RF04','RF04 · Agricoltura'],['RF18','RF18 · Altro']];
function fpaDialog(aid,fe){var a=rec(aid),k=a&&kundeOf(a),kd=fpaKd(k),f=fpaSt(),st=settings();fe=fe||fpaFehlt(a);FPA.dlg=aid;
  var inp=function(id,lab,val,hint,ph){return '<label class="fld"><span class="lab">'+esc(lab)+'</span><input id="'+id+'" class="notr" value="'+esc(val||'')+'" autocomplete="off"'+(ph?' placeholder="'+esc(ph)+'"':'')+'>'+(hint?'<span class="fhint">'+esc(hint)+'</span>':'')+'</label>'};
  var h='<h2>Angaben für die FatturaPA</h2>'+(fe.firma.length||fe.kunde.length?'<p class="hint" style="color:var(--warn)">'+esc('Noch offen · '+fe.firma.concat(fe.kunde).join(' · '))+'</p>':'')+
    '<h3 class="sbh">Firma</h3>'+inp('fpaPiva','Partita IVA',f.piva||fpaPiva(),'11 Ziffern, ohne IT.')+inp('fpaCf','Codice Fiscale der Firma (falls anders)',f.cf||'','Leer lassen, wenn gleich wie Partita IVA.')+
    '<label class="fld"><span class="lab">Regime fiscale</span><select id="fpaReg" class="notr">'+FPA_REG.map(function(x){return '<option value="'+x[0]+'"'+((f.regime||'RF01')===x[0]?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')+'</select></label>'+
    inp('fpaProv','Provincia der Firma (2 Buchstaben)',f.prov||'','Freiwillig, z. B. MI.','MI')+
    (k?'<h3 class="sbh">Kunde · '+esc(kShort(k))+'</h3>'+
    '<label class="fld"><span class="lab">Kunde ist</span><select id="fpaTipo"><option value="pr"'+(kd.tipo!=='az'?' selected':'')+'>Privatperson</option><option value="az"'+(kd.tipo==='az'?' selected':'')+'>Firma mit Partita IVA</option></select></label>'+
    '<label class="fld"><span class="lab">Land des Kunden</span><input id="fpaPaese" class="notr" value="'+esc(fpaPaese(k))+'" maxlength="2"><span class="fhint">'+esc('2 Buchstaben, z. B. IT. Ausland: Codice Destinatario XXXXXXX wird automatisch gesetzt.')+'</span></label>'+
    inp('fpaKPiva','Partita IVA des Kunden',kd.piva||'','Bei Firmen.')+inp('fpaKCf','Codice Fiscale des Kunden',kd.cf||'','Bei Privatpersonen Pflicht (16 Zeichen).')+
    inp('fpaCod','Codice Destinatario',kd.cod||'','7 Zeichen, vom Kunden. Privatpersonen: leer lassen (0000000).')+inp('fpaPec','PEC des Kunden',kd.pec||'','Nur nötig, wenn kein Codice Destinatario.')+inp('fpaKProv','Provincia des Kunden',kd.prov||'','Freiwillig, 2 Buchstaben.'):'<p class="hint">Der Rechnung ist kein Kunde zugeordnet.</p>')+
    '<p class="hint" id="fpaErr" role="alert" style="color:var(--warn)"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="fpa-save">Speichern und FatturaPA erstellen</button></div>';
  openDialog(h,{wide:true})}
function fpaDialogSave(){var aid=FPA.dlg,a=rec(aid);if(!a)return closeDialog();var k=kundeOf(a),g=function(id){var e=document.getElementById(id);return e?String(e.value||'').trim():''},err=[];
  var piva=fpaUp(g('fpaPiva')).replace(/^IT/,''),cf=fpaUp(g('fpaCf')),prov=g('fpaProv').toUpperCase();
  if(!fpaPivaOk(piva))err.push('Partita IVA der Firma ist ungültig (11 Ziffern, Prüfziffer).');if(cf&&!fpaCfOk(cf))err.push('Codice Fiscale der Firma ist ungültig.');if(prov&&!/^[A-Z]{2}$/.test(prov))err.push('Provincia: 2 Buchstaben.');
  var kd=null;if(k){kd={tipo:g('fpaTipo')==='az'?'az':'pr',paese:(g('fpaPaese')||'IT').toUpperCase(),piva:fpaUp(g('fpaKPiva')),cf:fpaUp(g('fpaKCf')),cod:fpaUp(g('fpaCod')),pec:g('fpaPec'),prov:g('fpaKProv').toUpperCase()};
    if(!/^[A-Z]{2}$/.test(kd.paese))err.push('Land des Kunden: 2 Buchstaben, z. B. IT.');
    if(kd.paese==='IT'){if(kd.tipo==='az'&&!fpaPivaOk(kd.piva)&&!fpaCfOk(kd.cf))err.push('Partita IVA des Kunden ist ungültig.');if(kd.tipo==='pr'&&!fpaCfOk(kd.cf))err.push('Codice Fiscale des Kunden ist ungültig (16 Zeichen, Prüfzeichen).');
      if(kd.cod&&!/^[A-Z0-9]{7}$/.test(kd.cod))err.push(kd.cod.length===6?'6 Zeichen sind ein Code der öffentlichen Verwaltung (FatturaPA für Behörden wird nicht unterstützt).':'Codice Destinatario: genau 7 Zeichen.');
      if(kd.tipo==='az'&&!kd.cod&&!kd.pec)err.push('Firma: Codice Destinatario oder PEC angeben (0000000 ist erlaubt).');
      if(kd.pec&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(kd.pec))err.push('PEC: keine gültige E-Mail-Adresse.');if(kd.prov&&!/^[A-Z]{2}$/.test(kd.prov))err.push('Provincia des Kunden: 2 Buchstaben.')}}
  var el=document.getElementById('fpaErr');if(err.length){if(el)el.textContent=err.join(' · ');return}
  var st=settings();st.fpa={piva:piva,cf:cf,regime:g('fpaReg')||'RF01',prov:prov};saveSettings(st);settings();
  if(k&&kd){k.fpa=kd;touch(k,{now:true});audit('FatturaPA-Angaben gespeichert: '+kShort(k))}
  closeDialog();var fe=fpaFehlt(a);if(fe.firma.length||fe.kunde.length){fpaDialog(aid,fe);return}fpaSpeichern(aid)}
/* ---------- Einlesen: Benachrichtigungen des SdI und FatturaPA ---------- */
var FPA_MSG={RicevutaConsegna:['RC','Zugestellt (Ricevuta di consegna)',false],NotificaScarto:['NS','Abgelehnt (Notifica di scarto)',true],NotificaMancataConsegna:['MC','Nicht zugestellt, liegt im Bereich des Kunden bereit (Mancata consegna)',false],
  RicevutaImpossibilitaRecapito:['MC','Nicht zugestellt, liegt im Bereich des Kunden bereit (Impossibilità di recapito)',false],AttestazioneTrasmissioneFattura:['AT','Übermittelt, Zustellung nicht möglich (Attestazione)',false],
  NotificaEsito:['NE','Antwort des Kunden (Notifica esito)',false],NotificaDecorrenzaTermini:['DT','Frist abgelaufen (Decorrenza termini)',false],NotificaEsitoCommittente:['EC','Antwort des Kunden (Esito committente)',false]};
function fpaP7m(u8){/* Inhalt einer signierten Datei (.p7m, CAdES) herausholen: XML zwischen <?xml bzw. <p:FatturaElettronica und dem Schluss-Tag */
  var s='';for(var i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);var a=s.indexOf('<?xml');if(a<0)a=s.search(/<[A-Za-z0-9_]*:?FatturaElettronica[\s>]/);if(a<0)return null;
  var m=/<\/([A-Za-z0-9_]+:)?FatturaElettronica>/.exec(s.slice(a));if(!m)return null;var raw=s.slice(a,a+m.index+m[0].length);
  /* BER-Stückelung (04 82 xx xx / 04 81 xx) entfernen, falls vorhanden */
  raw=raw.replace(/\x04\x82[\s\S]{2}|\x04\x81[\s\S]/g,function(x){return ''});
  var b=new Uint8Array(raw.length);for(var j=0;j<raw.length;j++)b[j]=raw.charCodeAt(j)&255;return sbDecode(b)}
function fpaExportFind(name){var hit=null;name=String(name||'').replace(/\.p7m$/i,'');recs('auftrag').forEach(function(a){if(hit||!a.rechnung)return;(a.rechnung.eExport||[]).forEach(function(x){if(!hit&&x.datei===name)hit={a:a,x:x}})});return hit}
function fpaLesen(doc,name){var R=doc.documentElement,root=R.localName;
  if(FPA_MSG[root]){var M=FPA_MSG[root],nf=sbTxt(R,['NomeFile']),id=sbTxt(R,['IdentificativoSdI']),dt=sbTxt(R,['DataOraRicezione'])||sbTxt(R,['DataOraConsegna']),err=[];
    Array.prototype.forEach.call(R.getElementsByTagNameNS('*','Errore'),function(e){err.push((sbTxt(e,['Codice'])+' '+sbTxt(e,['Descrizione'])+(sbTxt(e,['Suggerimento'])?' · '+sbTxt(e,['Suggerimento']):'')).trim())});
    var es=sbTxt(R,['Esito'])||sbTxt(R,['EsitoCommittente','Esito']);if(es)err.unshift('Esito: '+es+(es==='EC02'?' (abgelehnt)':es==='EC01'?' (angenommen)':''));
    var hit=fpaExportFind(nf);
    SB.ubl={sdi:true,code:M[0],titel:M[1],schlecht:M[2],nf:nf,id:id,dt:dt,err:err,own:hit?hit.a.id:null,nr:hit?hit.x.nr:'',datei:name};SB.msg=null;stay();return true}
  if(root==='FatturaElettronica'){var H=sbKids(R,'FatturaElettronicaHeader')[0],B=sbKids(R,'FatturaElettronicaBody')[0];if(!H||!B)return false;
    var ced=sbKids(H,'CedentePrestatore')[0],ces=sbKids(H,'CessionarioCommittente')[0],nm=function(p){return sbTxt(p,['DatiAnagrafici','Anagrafica','Denominazione'])||(sbTxt(p,['DatiAnagrafici','Anagrafica','Nome'])+' '+sbTxt(p,['DatiAnagrafici','Anagrafica','Cognome'])).trim()};
    var dg=['DatiGenerali','DatiGeneraliDocumento'],tot=sbTxt(B,dg.concat(['ImportoTotaleDocumento'])),pay=sbTxt(B,['DatiPagamento','DettaglioPagamento','ImportoPagamento']);
    var u={typ:sbTxt(B,dg.concat(['TipoDocumento']))==='TD04'?'Gutschrift':'Rechnung',nr:sbTxt(B,dg.concat(['Numero'])),uuid:'',datum:sbTxt(B,dg.concat(['Data'])),cur:sbTxt(B,dg.concat(['Divisa'])),pay:+(pay||tot||0),
      lief:nm(ced),liefVat:sbTxt(ced,['DatiAnagrafici','IdFiscaleIVA','IdPaese'])+sbTxt(ced,['DatiAnagrafici','IdFiscaleIVA','IdCodice']),kunde:nm(ces),notiz:sbTxt(B,dg.concat(['Causale'])).slice(0,300)};
    var own=null;if(fpaUp(u.liefVat).replace(/^IT/,'')===fpaPiva())own=sbEigene({nr:u.nr,liefVat:settings().uid||fpaPiva(),lief:settings().firma});
    SB.ubl={u:u,own:own?own.a.id:null,nr:own?own.p.nr:'',datei:name};SB.msg=null;stay();return true}
  return false}
function fpaSdiUebernehmen(){var U=SB.ubl;if(!U||!U.sdi||!U.own||!isAdmin())return;var a=rec(U.own);if(!a||!a.rechnung){toast('Rechnung nicht gefunden');return}
  var re=a.rechnung,key=['SdI',U.code,U.nf,U.id,U.dt].join('|'),L=Array.isArray(re.eRueck)?re.eRueck:[];
  if(L.some(function(x){return x.key===key})){toast('Diese Rückmeldung ist schon eingetragen');SB.ubl=null;stay();return}
  re.eRueck=L.concat([{key:key,sdi:U.code,nr:U.nr,uuid:U.id,datum:U.dt,notiz:(U.titel+(U.err.length?' · '+U.err.join(' · '):'')).slice(0,500),datei:U.datei,at:Date.now()}]).slice(-20);
  re.sdiStatus={code:U.code,id:U.id,at:Date.now()};
  logEvent(a,'SdI · '+U.titel+' · '+U.nf+(U.id?' · IdentificativoSdI '+U.id:'')+(U.err.length?' · '+U.err.join(' · ').slice(0,200):''));touch(a,{now:true,meta:true});
  audit('SdI-Rückmeldung eingelesen: '+U.nr+' ('+U.code+')');SB.ubl=null;
  SB.msg=U.schlecht?{err:'Das SdI hat die Rechnung abgelehnt · '+U.nr+' · Fehler beheben, neue FatturaPA speichern und nochmals hochladen (gleiche Rechnungsnummer ist erlaubt).'}:{ok:'Rückmeldung eingetragen: '+U.nr+' · im Verlauf des Auftrags'};stay()}
/* Einlesen erweitern: .p7m und FatturaPA/SdI vor den übrigen Formaten */
var sbDateiV294=sbDatei;
sbDatei=async function(f){if(/\.p7m$/i.test(f.name||'')){SB.msg=null;if(!isAdmin()){toast('Nur für den Admin');return}
    var u8;try{u8=new Uint8Array(await f.arrayBuffer())}catch(e){SB.msg={err:'Die Datei liess sich nicht lesen.'};stay();return}
    var t=fpaP7m(u8);if(!t){SB.msg={err:'Aus der signierten Datei (.p7m) liess sich keine FatturaPA lesen. Bitte die XML-Fassung herunterladen.'};stay();return}return sbText(t,f.name)}
  return sbDateiV294.apply(this,arguments)};
var sbTextV294=sbText;
sbText=function(text,name){var s=String(text||'').replace(/^\s+/,'');
  if(s[0]==='<'){var doc=null;try{doc=new DOMParser().parseFromString(s,'application/xml')}catch(e){}
    if(doc&&!doc.getElementsByTagName('parsererror').length){var root=doc.documentElement.localName;if(FPA_MSG[root]||root==='FatturaElettronica'){if(fpaLesen(doc,name))return;SB.msg={err:'Die FatturaPA ist unvollständig.'};stay();return}}}
  return sbTextV294.apply(this,arguments)};
/* ---------- Karte ergänzen ---------- */
var sbCardHTMLV294=sbCardHTML;
sbCardHTML=function(){var U=SB.ubl,h;if(U&&U.sdi){SB.ubl=null;try{h=sbCardHTMLV294.apply(this,arguments)}finally{SB.ubl=U}}else h=sbCardHTMLV294.apply(this,arguments);if(!h)return h;
  if(fpaOn()){var btn='<button class="btn primary" data-act="sb-fpa">'+(I.download||'')+'FatturaPA (XML) speichern</button><button class="btn ghost" data-act="sb-fpa-dlg">Angaben für FatturaPA</button>';
    h=h.replace('<div class="actions"><button class="btn" data-act="sb-ubl">','<p class="hint" style="margin:0 0 6px">'+esc('Italien: Rechnungen gehen als FatturaPA über das SdI. Datei speichern und im Portal «Fatture e Corrispettivi» hochladen.')+'</p><div class="actions">'+btn+'<button class="btn" data-act="sb-ubl">');
    h=h.replace('Bankdatei (camt), Zahlungs- oder Kassenliste (CSV), Kassenexport DSFinV-K (ZIP) oder E-Rechnung (UBL-XML).','Bankdatei (camt), Zahlungs- oder Kassenliste (CSV), Kassenexport DSFinV-K (ZIP), E-Rechnung (UBL-XML), FatturaPA oder Antwort des SdI (XML, P7M).');
    h=h.replace('accept=".xml,','accept=".xml,.p7m,')}
  if(U&&U.sdi){var box='<div class="protlist" style="margin-top:10px"><div><span style="display:block'+(U.schlecht?';color:var(--warn);font-weight:600':'')+'">'+esc('SdI · '+U.titel)+'</span><span style="display:block;margin-top:3px">'+esc(U.nf+(U.id?' · IdentificativoSdI '+U.id:'')+(U.dt?' · '+U.dt.replace('T',' ').slice(0,16):''))+'</span>'+
      U.err.map(function(e){return '<span style="display:block;margin-top:3px">'+esc(e)+'</span>'}).join('')+'</div></div>';
    box+=U.own?'<p class="hint" style="margin:8px 0 0">'+esc('Gehört zu deiner Rechnung: '+U.nr)+'</p><div class="actions" style="margin-top:8px"><button class="btn primary" data-act="sb-fpa-ok">'+I.check+'Rückmeldung eintragen</button><button class="btn ghost" data-act="sb-ubl-x">Verwerfen</button></div>'
      :'<p class="hint" style="margin:8px 0 0">'+esc('Keine passende FatturaPA in der App gefunden (Dateiname). Nur angezeigt.')+'</p><div class="actions" style="margin-top:8px"><button class="btn ghost" data-act="sb-ubl-x">Schliessen</button></div>';
    var i=h.lastIndexOf('</div>');h=h.slice(0,i)+box+h.slice(i)}
  return h};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="sb-fpa"],[data-act="sb-fpa-dlg"],[data-act="sb-fpa-ok"],[data-act="fpa-save"]');if(!b)return;var act=b.getAttribute('data-act');ev.preventDefault();ev.stopPropagation();
  if(act==='fpa-save'){fpaDialogSave();return}if(act==='sb-fpa-ok'){fpaSdiUebernehmen();return}
  var s=document.getElementById('sbRe');if(!s||!s.value)return;if(act==='sb-fpa')fpaSpeichern(s.value);else fpaDialog(s.value)},true);

