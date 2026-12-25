/* ⟪Baustein schnitt⟫ */

/* ===== 2.9.3: Schnittstellen per Datei (in beide Richtungen) =====
   Ausgeben: Rechnung als E-Rechnung (UBL 2.1, Peppol BIS Billing 3.0). Die Datei wird nach dem Erzeugen wieder eingelesen
   und gegen die Rechnung der App geprüft; nur eine stimmige Datei wird gespeichert.
   Einlesen: Bankdateien (camt), Zahlungs- und Kassenlisten (CSV), Kassenexport DSFinV-K (ZIP) und E-Rechnungen (UBL, auch UBL-TR).
   Zahlungen laufen durch denselben Abgleich wie die Bankdatei: nur genau Passendes, nichts ohne Bestätigung, nichts doppelt.
   Jede Übernahme lässt sich auf diesem Gerät rückgängig machen. */
var SB={msg:null,ubl:null};
function sbCur(){var c='';try{c=String(settings().waehrung||'')}catch(e){}return /^[A-Z]{3}$/.test(c)?c:'CHF'}
function sbX(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]}).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')}
function sbA(n){return (Math.round((+n||0)*100)/100).toFixed(2)}
async function sbSha(u){try{var d=await crypto.subtle.digest('SHA-256',typeof u==='string'?new TextEncoder().encode(u):u);return Array.prototype.map.call(new Uint8Array(d),function(b){return ('0'+b.toString(16)).slice(-2)}).join('')}catch(e){return ''}}
/* Rechnungen der App, neueste zuerst */
function sbRechnungen(){var out=[];recs('auftrag').forEach(function(a){var re=a.rechnung;if(!re||!re.nr||!Array.isArray(re.positionen)||!re.positionen.length)return;out.push(a)});
  out.sort(function(x,y){return String(y.rechnung.datum||'').localeCompare(String(x.rechnung.datum||''))});return out.slice(0,300)}
/* Teile einer Rechnung (geteilte Rechnung: Installation und Geräte je eigene Nummer) */
function sbParts(a){var re=ensureRechnung(a),L=reNrListe(a,re);
  if(L.length<2){var pre=re._abzugTotal!=null?+re._abzugTotal:(+re.anzahlung||0);return [{nr:L[0],pos:re.positionen,pre:r2(pre)}]}
  return [{nr:L[0],pos:re.positionen.filter(function(p){return posKat(p)==='d'}),pre:0},{nr:L[1],pos:re.positionen.filter(function(p){return posKat(p)!=='d'}),pre:0}]}
function sbCC(l){l=String(l||'').toUpperCase();return /^[A-Z]{2}$/.test(l)?l:'CH'}
/* E-Rechnung bauen; liefert Text und die Sollwerte für die Prüfung */
function sbUbl(a,part){var re=ensureRechnung(a),st=settings(),cur=sbCur(),k=kundeOf(a),rate=mwRate(),r=rate/100;
  var re2={};for(var key in re)re2[key]=re[key];re2.positionen=part.pos;var t=totals(re2);
  var lines=[],sumL=0,offen=0;
  part.pos.forEach(function(p){if(p.unbekannt){if(String(p.text||'').trim())offen++;return}if(!String(p.text||'').trim()&&!(+p.preis))return;
    var rl=mwVs(p,rate),c=posCalc(p,rl),net;if(c.m==='leist'){var dr=(+p.rab>0)?floor2(c.amt*(+p.rab)/100):0;net=r2((c.amt-dr)/(1+rl/100))}else net=r2(c.net);
    var q=num(p.menge);if(!(q>0))q=1;lines.push({txt:String(p.text||'').replace(/\s+/g,' ').trim()||'-',q:q,net:net,rate:rl});sumL=r2(sumL+net)});
  var excl=r2(t.nettoTotal),vat=r2(t.mwstTotal),incl=r2(excl+vat),diff=r2(sumL-excl),pre=r2(part.pre||0),rund=r2(t.rundung||0),pay=r2(incl-pre+rund);
  /* 2.9.5: je MWST-Satz eine Steuerkategorie (Z = Nullsatz, wenn daneben andere Sätze vorkommen; O = gar nicht steuerpflichtig) */
  var gm=(t.mix||[{rate:t.rate}]).map(function(x){return x.rate}),mixed=gm.length>1;
  var kleinG=!mixed&&!(gm[0]>0)&&firmaOhneMw()&&String(st.uid||'').trim()?String(st.mwstHinweis||'').trim():'',catOf=function(rr){return rr>0?'S':(mixed?'Z':kleinG?'E':'O')},catX=function(rr,tag){var c=catOf(rr);return '<cac:'+tag+'><cbc:ID>'+c+'</cbc:ID>'+(c!=='O'?'<cbc:Percent>'+rr+'</cbc:Percent>':'')+(tag==='TaxCategory'&&(c==='O'||c==='E')?'<cbc:TaxExemptionReason>'+sbX(c==='E'?kleinG:'Not subject to VAT')+'</cbc:TaxExemptionReason>':'')+'<cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:'+tag+'>'};
  var grp=gm.map(function(rr){var g=t.mix?t.mix.filter(function(x){return x.rate===rr})[0]:null,ex=r2(g?g.netto:t.nettoTotal),va=r2(g?g.mwstTotal:t.mwstTotal),sl=r2(lines.filter(function(l){return l.rate===rr}).reduce(function(s2,l){return s2+l.net},0));return {rate:rr,excl:ex,vat:va,sumL:sl,diff:r2(sl-ex)}});
  if(!mixed&&grp.length){grp[0].sumL=sumL;grp[0].diff=diff}
  var rabTxt=(+re.rabatt>0||part.pos.some(function(p){return +p.rab>0}))?'Rabatt':'Rundung';
  var cc=sbCC(LAND()),adr=k?kAdrById(k,''):null,uid=String(st.uid||'').replace(/[\s.\-]/g,'').replace(/MWST$|TVA$|IVA$/i,''),iban=String(st.iban||'').replace(/\s/g,'').toUpperCase();
  var party=function(o){return '<cac:Party>'+(o.mail?'<cbc:EndpointID schemeID="EM">'+sbX(o.mail)+'</cbc:EndpointID>':'')+'<cac:PartyName><cbc:Name>'+sbX(o.name)+'</cbc:Name></cac:PartyName>'+
    '<cac:PostalAddress>'+(o.str?'<cbc:StreetName>'+sbX(o.str)+'</cbc:StreetName>':'')+(o.ort?'<cbc:CityName>'+sbX(o.ort)+'</cbc:CityName>':'')+(o.plz?'<cbc:PostalZone>'+sbX(o.plz)+'</cbc:PostalZone>':'')+'<cac:Country><cbc:IdentificationCode>'+cc+'</cbc:IdentificationCode></cac:Country></cac:PostalAddress>'+
    (o.vat?'<cac:PartyTaxScheme><cbc:CompanyID>'+sbX(o.vat)+'</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>':'')+
    '<cac:PartyLegalEntity><cbc:RegistrationName>'+sbX(o.name)+'</cbc:RegistrationName></cac:PartyLegalEntity>'+(o.mail||o.tel?'<cac:Contact>'+(o.tel?'<cbc:Telephone>'+sbX(o.tel)+'</cbc:Telephone>':'')+(o.mail?'<cbc:ElectronicMail>'+sbX(o.mail)+'</cbc:ElectronicMail>':'')+'</cac:Contact>':'')+'</cac:Party>'};
  var kn=k?(k.firma||[k.vorname,k.nachname].filter(Boolean).join(' ')):'',ac=function(n){return ' currencyID="'+cur+'">'+sbA(n)};
  var x='<?xml version="1.0" encoding="UTF-8"?>\n<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">'+
    '<cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID><cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>'+
    '<cbc:ID>'+sbX(part.nr)+'</cbc:ID><cbc:IssueDate>'+sbX(re.datum||todayISO())+'</cbc:IssueDate><cbc:DueDate>'+sbX(faelligISO(re,st))+'</cbc:DueDate><cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>'+
    (offen?'<cbc:Note>'+offen+(offen===1?' Position ohne Preis, nicht im Total':' Positionen ohne Preis, nicht im Total')+'</cbc:Note>':'')+
    '<cbc:DocumentCurrencyCode>'+cur+'</cbc:DocumentCurrencyCode><cbc:BuyerReference>'+sbX(a.nr||part.nr)+'</cbc:BuyerReference>'+
    '<cac:AccountingSupplierParty>'+party({name:st.firma||'',str:[st.kStrasse,st.kHausnr].filter(Boolean).join(' '),plz:st.kPlz,ort:st.kOrt,vat:!mixed&&catOf(gm[0])==='O'?'':uid,mail:st.antwortMail||st.email||'',tel:st.telefon})+'</cac:AccountingSupplierParty>'+
    '<cac:AccountingCustomerParty>'+party({name:kn||'-',str:adr?adr.strasse:'',plz:adr?adr.plz:'',ort:adr?adr.ort:'',mail:k&&k.email||''})+'</cac:AccountingCustomerParty>'+
    (iban?'<cac:PaymentMeans><cbc:PaymentMeansCode>'+(cur==='EUR'?'58':'30')+'</cbc:PaymentMeansCode><cbc:PaymentID>'+sbX((typeof zahlRefFuer==='function'&&zahlRefFuer(re))||part.nr)+'</cbc:PaymentID><cac:PayeeFinancialAccount><cbc:ID>'+sbX(iban)+'</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>':'')+
    grp.map(function(g){return (g.diff>0?'<cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:AllowanceChargeReason>'+rabTxt+'</cbc:AllowanceChargeReason><cbc:Amount'+ac(g.diff)+'</cbc:Amount>'+catX(g.rate,'TaxCategory')+'</cac:AllowanceCharge>':'')+
      (g.diff<0?'<cac:AllowanceCharge><cbc:ChargeIndicator>true</cbc:ChargeIndicator><cbc:AllowanceChargeReason>'+(t.aufschlag>0?'Materialzuschlag':'Rundung')+'</cbc:AllowanceChargeReason><cbc:Amount'+ac(-g.diff)+'</cbc:Amount>'+catX(g.rate,'TaxCategory')+'</cac:AllowanceCharge>':'')}).join('')+
    '<cac:TaxTotal><cbc:TaxAmount'+ac(vat)+'</cbc:TaxAmount>'+grp.map(function(g){return '<cac:TaxSubtotal><cbc:TaxableAmount'+ac(g.excl)+'</cbc:TaxableAmount><cbc:TaxAmount'+ac(g.vat)+'</cbc:TaxAmount>'+catX(g.rate,'TaxCategory')+'</cac:TaxSubtotal>'}).join('')+'</cac:TaxTotal>'+
    '<cac:LegalMonetaryTotal><cbc:LineExtensionAmount'+ac(sumL)+'</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount'+ac(excl)+'</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount'+ac(incl)+'</cbc:TaxInclusiveAmount>'+
    (function(){var al=r2(grp.reduce(function(s2,g){return s2+(g.diff>0?g.diff:0)},0)),ch=r2(grp.reduce(function(s2,g){return s2+(g.diff<0?-g.diff:0)},0));return (al>0?'<cbc:AllowanceTotalAmount'+ac(al)+'</cbc:AllowanceTotalAmount>':'')+(ch>0?'<cbc:ChargeTotalAmount'+ac(ch)+'</cbc:ChargeTotalAmount>':'')})()+
    (pre?'<cbc:PrepaidAmount'+ac(pre)+'</cbc:PrepaidAmount>':'')+(rund?'<cbc:PayableRoundingAmount'+ac(rund)+'</cbc:PayableRoundingAmount>':'')+'<cbc:PayableAmount'+ac(pay)+'</cbc:PayableAmount></cac:LegalMonetaryTotal>'+
    lines.map(function(l,i){return '<cac:InvoiceLine><cbc:ID>'+(i+1)+'</cbc:ID><cbc:InvoicedQuantity unitCode="C62">'+(+l.q.toFixed(4))+'</cbc:InvoicedQuantity><cbc:LineExtensionAmount'+ac(l.net)+'</cbc:LineExtensionAmount>'+
      '<cac:Item><cbc:Name>'+sbX(l.txt.slice(0,200))+'</cbc:Name>'+catX(l.rate,'ClassifiedTaxCategory')+'</cac:Item>'+
      '<cac:Price><cbc:PriceAmount currencyID="'+cur+'">'+(+(l.net/l.q).toFixed(6))+'</cbc:PriceAmount></cac:Price></cac:InvoiceLine>'}).join('')+'</Invoice>';
  var warn=[];if(!(st.antwortMail||st.email))warn.push('Die Firma hat keine E-Mail-Adresse (Admin › Firma). Peppol braucht eine elektronische Adresse des Absenders.');if(!(k&&k.email))warn.push('Der Kunde hat keine E-Mail-Adresse. Peppol braucht eine elektronische Adresse des Empfängers; der Anbieter ergänzt sie meist.');
  if(!uid&&rate>0)warn.push('Keine MWST-Nr. der Firma erfasst (Admin › Firma).');if(offen)warn.push(offen===1?'1 Position ohne Preis ist nicht enthalten.':offen+' Positionen ohne Preis sind nicht enthalten.');
  return {xml:x,soll:{nr:part.nr,cur:cur,lines:lines.length,pay:pay,excl:excl,vat:vat},warn:warn}}
/* Datei wieder einlesen und Zahlen nachrechnen */
function sbKids(el,name){var o=[];for(var c=el.firstElementChild;c;c=c.nextElementSibling)if(c.localName===name)o.push(c);return o}
function sbTxt(el,path){var cur=el;for(var i=0;i<path.length;i++){if(!cur)return '';cur=sbKids(cur,path[i])[0]}return cur?String(cur.textContent||'').trim():''}
function sbNum(el,path){var s=sbTxt(el,path);return s===''?0:+s}
function sbPruefe(xml,soll){var f=[],doc;
  try{doc=new DOMParser().parseFromString(xml,'application/xml')}catch(e){return {ok:false,fehler:['Die Datei liess sich nicht wieder einlesen.']}}
  if(!doc||doc.getElementsByTagName('parsererror').length)return {ok:false,fehler:['Die erzeugte Datei ist kein gültiges XML.']};
  var R=doc.documentElement;if(!R||R.localName!=='Invoice')return {ok:false,fehler:['Die erzeugte Datei ist keine Rechnung.']};
  var eq=function(a,b){return Math.abs((+a||0)-(+b||0))<0.005};
  if(sbTxt(R,['ID'])!==soll.nr)f.push('Rechnungsnummer stimmt nicht.');
  if(sbTxt(R,['DocumentCurrencyCode'])!==soll.cur)f.push('Währung stimmt nicht.');
  var bad=Array.prototype.filter.call(R.getElementsByTagNameNS('*','*'),function(e){var c=e.getAttribute&&e.getAttribute('currencyID');return c&&c!==soll.cur});if(bad.length)f.push('Nicht alle Beträge haben dieselbe Währung.');
  var L=sbKids(R,'InvoiceLine'),m=sbKids(R,'LegalMonetaryTotal')[0],sum=0;L.forEach(function(l){sum+=sbNum(l,['LineExtensionAmount'])});
  if(L.length!==soll.lines)f.push('Anzahl Positionen stimmt nicht.');
  if(!m)return {ok:false,fehler:f.concat(['Totale fehlen.'])};
  var le=sbNum(m,['LineExtensionAmount']),al=sbNum(m,['AllowanceTotalAmount']),ch=sbNum(m,['ChargeTotalAmount']),ex=sbNum(m,['TaxExclusiveAmount']),inc=sbNum(m,['TaxInclusiveAmount']),pp=sbNum(m,['PrepaidAmount']),rd=sbNum(m,['PayableRoundingAmount']),pay=sbNum(m,['PayableAmount']);
  var tax=sbKids(R,'TaxTotal')[0],ta=tax?sbNum(tax,['TaxAmount']):0;
  if(!eq(sum,le))f.push('Summe der Positionen stimmt nicht mit dem Total überein.');
  if(!eq(le-al+ch,ex))f.push('Rabatt oder Zuschlag stimmt nicht.');
  if(!eq(ex+ta,inc))f.push('MWST stimmt nicht.');
  if(tax){var sub=sbKids(tax,'TaxSubtotal'),sx=0,sv=0;sub.forEach(function(u){var tb=sbNum(u,['TaxableAmount']),tv=sbNum(u,['TaxAmount']),pc=sbNum(u,['TaxCategory','Percent']);sx+=tb;sv+=tv;if(Math.abs(tb*pc/100-tv)>0.02+0.01*L.length)f.push('MWST zum Satz '+rateTxt(pc)+' % stimmt nicht.')});
    if(sub.length&&(!eq(sx,ex)||!eq(sv,ta)))f.push('Die Aufteilung nach MWST-Sätzen stimmt nicht mit dem Total überein.')}
  if(!eq(inc-pp+rd,pay))f.push('Zahlbetrag stimmt nicht.');
  if(!eq(pay,soll.pay)||!eq(ex,soll.excl)||!eq(ta,soll.vat))f.push('Die Beträge weichen von der Rechnung in der App ab.');
  return {ok:!f.length,fehler:f}}
async function sbUblSpeichern(aid){if(!isAdmin()){toast('Nur für den Admin');return}
  var a=rec(aid);if(!a||!a.rechnung){toast('Rechnung nicht gefunden');return}
  var parts;try{parts=sbParts(a)}catch(e){toast('Rechnung nicht lesbar');return}
  var done=[],warn=[];
  for(var i=0;i<parts.length;i++){var b;try{b=sbUbl(a,parts[i])}catch(e){SB.msg={err:'Die E-Rechnung liess sich nicht erzeugen · '+(e&&e.message||e)};stay();return}
    var chk=sbPruefe(b.xml,b.soll);
    if(!chk.ok){SB.msg={err:'Prüfung nach dem Erzeugen fehlgeschlagen, nichts gespeichert · '+chk.fehler.join(' · ')};audit('E-Rechnung '+parts[i].nr+': Prüfung fehlgeschlagen');stay();return}
    var name=fnJoin('ERE',parts[i].nr,fnD())+'.xml',ok=await saveFile(name,b.xml,'application/xml');
    if(!ok){SB.msg={err:'Nicht gespeichert: '+name};stay();return}
    var sha=await sbSha(b.xml);done.push({nr:parts[i].nr,datei:name,sha:sha,pay:b.soll.pay});warn=warn.concat(b.warn)}
  var re=a.rechnung;re.eExport=(Array.isArray(re.eExport)?re.eExport:[]).concat(done.map(function(d){return {nr:d.nr,datei:d.datei,sha:d.sha,at:Date.now()}})).slice(-20);
  done.forEach(function(d){logEvent(a,'E-Rechnung (XML) gespeichert: '+d.datei+' · Prüfsumme '+d.sha.slice(0,16))});touch(a,{now:true,meta:true});
  audit('E-Rechnung gespeichert: '+done.map(function(d){return d.nr}).join(', '));
  SB.msg={ok:'Gespeichert und geprüft: '+done.map(function(d){return d.datei+' ('+sbCur()+' '+chf(d.pay)+')'}).join(', ')+'.',warn:warn.filter(function(x,i,arr){return arr.indexOf(x)===i})};stay()}
/* ---------- Einlesen ---------- */
async function sbZipEntries(u8){var dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),n=u8.length,e=-1;
  for(var i=n-22;i>=Math.max(0,n-70000);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
  if(e<0)throw new Error('Das ZIP-Archiv ist unvollständig.');
  var cnt=dv.getUint16(e+10,true),p=dv.getUint32(e+16,true),td=new TextDecoder(),out=[];
  for(var k=0;k<cnt;k++){if(dv.getUint32(p,true)!==0x02014b50)throw new Error('Das ZIP-Archiv ist beschädigt.');
    var meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=td.decode(u8.subarray(p+46,p+46+nl));
    (function(meth,csz,lo,name){out.push({name:name,read:async function(){var d0=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),raw=u8.subarray(d0,d0+csz);
      if(meth===0)return raw.slice();if(meth!==8||typeof DecompressionStream==='undefined')throw new Error('Dieses ZIP lässt sich in diesem Browser nicht entpacken.');
      return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}})})(meth,csz,lo,name);
    p+=46+nl+xl+cl}
  return out}
function sbDecode(u8){var t=new TextDecoder('utf-8').decode(u8);if((t.match(/\uFFFD/g)||[]).length>3){try{t=new TextDecoder('windows-1252').decode(u8)}catch(e){}}return t.replace(/^\uFEFF/,'')}
function sbCsv(text){var first=text.split(/\r?\n/).slice(0,5).join('\n'),d=';',best=-1;[';',',','\t','|'].forEach(function(c){var n=first.split(c).length;if(n>best){best=n;d=c}});
  var rows=[],row=[],f='',q=false;for(var i=0;i<text.length;i++){var c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c;continue}
    if(c==='"'){q=true;continue}if(c===d){row.push(f);f='';continue}
    if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(f);f='';if(row.some(function(x){return String(x).trim()!==''}))rows.push(row);row=[];continue}f+=c}
  row.push(f);if(row.some(function(x){return String(x).trim()!==''}))rows.push(row);return {d:d,rows:rows}}
function sbIso(s){s=String(s||'').trim();var m=/^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);if(m)return m[1]+'-'+pad2(+m[2])+'-'+pad2(+m[3]);
  m=/^(\d{1,2})[.\/\-](\d{1,2})[.\/\-](\d{2,4})/.exec(s);if(m){var d=+m[1],mo=+m[2],y=+m[3];if(y<100)y+=2000;if(mo>12&&d<=12){var t=d;d=mo;mo=t}if(mo<1||mo>12||d<1||d>31)return '';return y+'-'+pad2(mo)+'-'+pad2(d)}
  m=/^(\d{4})(\d{2})(\d{2})/.exec(s);if(m)return m[1]+'-'+m[2]+'-'+m[3];return ''}
var SB_COL={dt:/^(datum|date|tarih|data|fecha|päivämäärä|дата|transaction date|booking date|buchungsdatum|zeitpunkt|created|bon_ende|time|zeit)/i,
  amt:/(betrag|amount|total|summe|tutar|iznos|importo|montant|summa|сумма|brutto|gross|ums_brutto)/i,
  noamt:/(fee|gebühr|gebuehr|tip|trinkgeld|netto|net|mwst|vat|tax|steuer|ust|payout|auszahlung|kdv)/i,
  ccy:/^(währung|waehrung|currency|ccy|para birimi|devise|valuuta|валюта|valuta|moneda)$/i,
  id:/^(transaktions?-?id|transaction ?id|txn|id|bon_id|beleg|receipt|referenznummer|code)$/i,
  st:/^(status|state|durum|stato|statut|tila|статус)$/i,
  txt:/(referenz|reference|ref|beschreibung|description|verwendungszweck|text|note|notiz|açıklama|opis|descrizione|libellé|libelle|kuvaus|описание|rechnung|invoice|bon_name|kunde|customer|produkt|product|artikel)/i};
function sbCsvZahlungen(text,quelle){var c=sbCsv(text),R=c.rows;if(R.length<2)return {fehler:'In der Datei wurden keine Zeilen gefunden.'};
  var H=R[0].map(function(h){return String(h).trim()}),col={dt:-1,amt:-1,ccy:-1,id:-1,st:-1,txt:[]};
  H.forEach(function(h,i){if(col.dt<0&&SB_COL.dt.test(h)&&!SB_COL.ccy.test(h))col.dt=i;else if(col.ccy<0&&SB_COL.ccy.test(h))col.ccy=i;else if(col.amt<0&&SB_COL.amt.test(h)&&!SB_COL.noamt.test(h))col.amt=i;
    else if(col.st<0&&SB_COL.st.test(h))col.st=i;else if(col.id<0&&SB_COL.id.test(h))col.id=i;else if(SB_COL.txt.test(h))col.txt.push(i)});
  if(col.dt<0||col.amt<0)return {fehler:'Spalten für Datum und Betrag nicht gefunden · Erkannte Spalten: '+H.slice(0,12).join(', ')};
  var out=[],seen={},skip=0,cur=sbCur();
  R.slice(1).forEach(function(r,i){var dt=sbIso(r[col.dt]),b=num(r[col.amt]);if(!dt||!isFinite(b)||b===0){skip++;return}
    var st=col.st>=0?String(r[col.st]||''):'';if(/fail|cancel|refund|storn|declin|abgelehnt|abgebrochen|iptal|reddedil|erstattet/i.test(st)){skip++;return}
    var txt=col.txt.map(function(j){return r[j]}).concat(col.id>=0?[r[col.id]]:[]).filter(function(x){return String(x||'').trim()}).join(' ').replace(/\s+/g,' ').trim();
    var ccy=col.ccy>=0?String(r[col.ccy]||'').trim().toUpperCase():'';if(ccy===cur)ccy='';
    var base=col.id>=0&&String(r[col.id]||'').trim()?quelle+'|'+String(r[col.id]).trim():quelle+'|'+dt+'|'+r2(b)+'|'+txt;seen[base]=(seen[base]||0)+1;
    out.push({id:base+(seen[base]>1?'#'+seen[base]:''),dt:dt,betrag:r2(Math.abs(b)),cd:b<0?'DBIT':'CRDT',ccy:ccy,ref:'',text:txt,typ:quelle})});
  return {eintraege:out,skip:skip,spalten:'Spalten: '+[H[col.dt],H[col.amt]].concat(col.ccy>=0?[H[col.ccy]]:[]).concat(col.txt.map(function(j){return H[j]})).join(', ')}}
/* DSFinV-K: transactions.csv (je Beleg) und lines.csv (Positionstexte) */
async function sbDsfinvk(files){var get=function(n){return files.filter(function(f){return f.name.split('/').pop().toLowerCase()===n})[0]};
  var tf=get('transactions.csv');if(!tf)return null;
  var T=sbCsv(sbDecode(await tf.read())).rows,H=T[0].map(function(h){return String(h).trim().toUpperCase()}),ix=function(n){return H.indexOf(n)};
  var iK=ix('Z_KASSE_ID'),iB=ix('BON_ID'),iT=ix('BON_TYP'),iN=ix('BON_NAME'),iS=ix('BON_STORNO'),iE=ix('BON_ENDE'),iU=ix('UMS_BRUTTO'),iKN=ix('KUNDE_NAME');
  if(iB<0||iU<0)return {fehler:'transactions.csv: Spalten BON_ID oder UMS_BRUTTO fehlen.'};
  var txt={},lf=get('lines.csv');
  if(lf){try{var Lr=sbCsv(sbDecode(await lf.read())).rows,LH=Lr[0].map(function(h){return String(h).trim().toUpperCase()}),lb=LH.indexOf('BON_ID'),la=LH.indexOf('ARTIKELTEXT');
    if(lb>=0&&la>=0)Lr.slice(1).forEach(function(r){var k=r[lb];txt[k]=((txt[k]||'')+' '+String(r[la]||'')).trim()})}catch(e){}}
  var out=[],skip=0;T.slice(1).forEach(function(r){var b=num(r[iU]);if(!isFinite(b)||b===0){skip++;return}
    if(iS>=0&&/^(1|true|ja)$/i.test(String(r[iS]||'').trim())){skip++;return}
    if(iT>=0&&String(r[iT]||'').trim()&&!/^beleg$/i.test(String(r[iT]).trim())){skip++;return}
    var dt=sbIso(iE>=0?r[iE]:'');if(!dt){skip++;return}
    out.push({id:'DSFINVK|'+(iK>=0?r[iK]:'')+'|'+r[iB],dt:dt,betrag:r2(Math.abs(b)),cd:b<0?'DBIT':'CRDT',ccy:'',ref:'',text:[iN>=0?r[iN]:'',iKN>=0?r[iKN]:'',txt[r[iB]]||''].filter(Boolean).join(' '),typ:'Kassenexport DSFinV-K'})});
  return {eintraege:out,skip:skip,spalten:lf?'Belege aus transactions.csv und lines.csv':'Belege aus transactions.csv'}}
/* E-Rechnung (UBL, auch UBL-TR) lesen */
function sbUblLesen(doc){var R=doc.documentElement,typ=R.localName;var g=function(p){return sbTxt(R,p)};
  var sup=sbKids(R,'AccountingSupplierParty')[0],cus=sbKids(R,'AccountingCustomerParty')[0],pn=function(el){if(!el)return '';var p=sbKids(el,'Party')[0];if(!p)return '';return sbTxt(p,['PartyName','Name'])||sbTxt(p,['PartyLegalEntity','RegistrationName'])};
  var pv=function(el){if(!el)return '';var p=sbKids(el,'Party')[0];if(!p)return '';return sbTxt(p,['PartyTaxScheme','CompanyID'])||sbTxt(p,['PartyIdentification','ID'])};
  var m=sbKids(R,'LegalMonetaryTotal')[0],notes=sbKids(R,'Note').map(function(n){return String(n.textContent||'').trim()}).filter(Boolean).join(' · ').slice(0,500);
  return {typ:typ==='CreditNote'?'Gutschrift':'Rechnung',nr:g(['ID']),uuid:g(['UUID']),datum:g(['IssueDate']),cur:g(['DocumentCurrencyCode']),pay:m?sbNum(m,['PayableAmount']):0,
    lief:pn(sup),liefVat:pv(sup),kunde:pn(cus),notiz:notes}}
function sbEigene(u){var st=settings(),norm=function(s){return String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'')},nr=norm(u.nr);if(!nr)return null;
  var hit=null;sbRechnungen().forEach(function(a){if(hit)return;try{sbParts(a).forEach(function(p){if(!hit&&norm(p.nr)===nr)hit={a:a,p:p}});if(!hit&&norm(a.rechnung.nr)===nr)hit={a:a,p:sbParts(a)[0]}}catch(e){}});
  if(!hit)return null;var fv=norm(st.uid).replace(/MWST$/,''),lv=norm(u.liefVat).replace(/MWST$/,'');
  var vonUns=(fv&&lv&&(fv.indexOf(lv)>=0||lv.indexOf(fv)>=0))||(norm(st.firma)&&norm(u.lief)===norm(st.firma));return vonUns?hit:null}
async function sbDatei(f){SB.msg=null;
  if(!isAdmin()){toast('Nur für den Admin');return}
  if(f.size>60*1024*1024){SB.msg={err:'Die Datei ist zu gross (über 60 MB).'};stay();return}
  var u8;try{u8=new Uint8Array(await f.arrayBuffer())}catch(e){SB.msg={err:'Die Datei liess sich nicht lesen.'};stay();return}
  try{
    if(u8[0]===0x50&&u8[1]===0x4b){var files=await sbZipEntries(u8),ds=await sbDsfinvk(files);
      if(ds){if(ds.fehler){SB.msg={err:ds.fehler};stay();return}return sbZahlVorschau(ds,f.name,'Kassenexport DSFinV-K')}
      var inner=files.filter(function(x){return /\.(csv|txt|xml)$/i.test(x.name)});
      if(inner.length!==1){SB.msg={err:inner.length?'Im ZIP liegt mehr als eine lesbare Datei (CSV oder XML). Bitte die Datei einzeln wählen.':'Im ZIP wurde keine lesbare Datei gefunden (CSV oder XML).'};stay();return}
      return sbText(sbDecode(await inner[0].read()),f.name+' › '+inner[0].name)}
    return sbText(sbDecode(u8),f.name)}
  catch(e){SB.msg={err:(e&&e.message)||'Die Datei liess sich nicht lesen.'};stay()}}
function sbText(text,name){var s=text.replace(/^\s+/,'');
  if(s[0]==='<'){var doc;try{doc=new DOMParser().parseFromString(s,'application/xml')}catch(e){doc=null}
    if(!doc||doc.getElementsByTagName('parsererror').length){SB.msg={err:'Die Datei ist kein gültiges XML.'};stay();return}
    var root=doc.documentElement.localName;
    if(doc.getElementsByTagNameNS('*','BkToCstmrStmt').length||doc.getElementsByTagNameNS('*','BkToCstmrDbtCdtNtfctn').length){var p=zahlParse(s);if(p.fehler){SB.msg={err:p.fehler};stay();return}
      p.eintraege.forEach(function(e){if(e.ccy===sbCur())e.ccy=''});return sbZahlVorschau({eintraege:p.eintraege,skip:0,spalten:''},name,p.typ)}
    if(root==='Invoice'||root==='CreditNote'){var u=sbUblLesen(doc),own=sbEigene(u);SB.ubl={u:u,own:own?own.a.id:null,nr:own?own.p.nr:'',datei:name};
      if(own){var soll=null;try{soll=sbUbl(own.a,own.p).soll.pay}catch(e){}SB.ubl.soll=soll}
      SB.msg=null;stay();return}
    SB.msg={err:'Unbekanntes XML-Format. Erkannt werden Bankdateien (camt.053/054) und E-Rechnungen (UBL).'};stay();return}
  var r=sbCsvZahlungen(text,'Liste '+name);if(r.fehler){SB.msg={err:r.fehler};stay();return}
  return sbZahlVorschau(r,name,'Zahlungsliste (CSV)')}
function sbZahlVorschau(r,name,typ){if(!r.eintraege.length){SB.msg={err:r.skip?'In der Datei wurden keine Zahlungen gefunden (# Zeilen übersprungen).'.replace('#',r.skip):'In der Datei wurden keine Zahlungen gefunden.'};stay();return}
  ZAHL={typ:typ+' · '+name+(r.spalten?' · '+r.spalten:'')+(r.skip?' · '+r.skip+' Zeilen übersprungen':''),eintraege:r.eintraege,res:zahlAbgleich(r.eintraege,zahlRechnungen()),datei:name};
  SB.msg={ok:'Eingelesen, bitte oben bei «Zahlungseingänge abgleichen» prüfen und übernehmen.'};stay();
  setTimeout(function(){var el=document.querySelector('[data-act="zahl-apply"]')||document.querySelector('#zahlFile');if(el&&el.closest)try{el.closest('.card').scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}},80)}
/* Rückmeldung zu eigener Rechnung übernehmen (z. B. Kennung von Plattform oder Behörde) */
function sbUblUebernehmen(){var U=SB.ubl;if(!U||!U.own||!isAdmin())return;var a=rec(U.own);if(!a||!a.rechnung){toast('Rechnung nicht gefunden');return}
  var u=U.u,re=a.rechnung,key=[U.nr,u.uuid||'',u.datum,sbA(u.pay)].join('|'),L=Array.isArray(re.eRueck)?re.eRueck:[];
  if(L.some(function(x){return x.key===key})){toast('Diese Rückmeldung ist schon eingetragen');SB.ubl=null;stay();return}
  re.eRueck=L.concat([{key:key,nr:U.nr,uuid:u.uuid||'',datum:u.datum,betrag:u.pay,cur:u.cur,notiz:u.notiz,datei:U.datei,at:Date.now()}]).slice(-20);
  logEvent(a,'Rückmeldung zur E-Rechnung '+U.nr+(u.uuid?' · Kennung '+u.uuid:'')+(u.notiz?' · '+u.notiz.slice(0,120):''));touch(a,{now:true,meta:true});
  audit('Rückmeldung E-Rechnung eingelesen: '+U.nr);SB.ubl=null;SB.msg={ok:'Rückmeldung eingetragen: '+U.nr+' · im Verlauf des Auftrags'};stay()}
/* Rückgängig: letzte Übernahme auf diesem Gerät */
var SB_UNDO_K='davidsapp.sbUndo';
function sbUndoList(){try{var v=JSON.parse(lsGet(SB_UNDO_K)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}}
var zahlAnwendenV293=zahlAnwenden;
zahlAnwenden=function(res){var pre={};(res||[]).forEach(function(r){if(r.status==='passt'&&r.x&&r.x.a&&r.x.a.rechnung){var re=r.x.a.rechnung;pre[r.x.a.id]={at:re.bezahltAt||null,am:re.bezahltAm||null,zid:r.e.id}}});
  var out=zahlAnwendenV293.apply(this,arguments);
  try{var items=Object.keys(pre).filter(function(id){var a=rec(id);return a&&a.rechnung&&(a.rechnung.zahlungen||[]).some(function(z){return z.id===pre[id].zid})}).map(function(id){return {aid:id,zid:pre[id].zid,at:pre[id].at,am:pre[id].am}});
    if(items.length){var L=sbUndoList();L.push({id:newId(),at:Date.now(),datei:(ZAHL&&ZAHL.datei)||'',items:items});lsSet(SB_UNDO_K,JSON.stringify(L.slice(-10)))}}catch(e){}
  return out};
function sbUndo(){var L=sbUndoList(),b=L[L.length-1];if(!b||!isAdmin())return;
  confirmDialog('Übernahme rückgängig machen?',esc('Zahlungen: '+b.items.length)+'<br>'+esc('Übernommen: '+fmtDateTime(b.at))+(b.datei?'<br>'+esc('Datei: '+b.datei):'')+'<br>'+esc('Sie werden wieder entfernt; die Rechnungen gelten dann wieder als offen.'),'Rückgängig',function(){
    var n=0;b.items.forEach(function(it){var a=rec(it.aid);if(!a||!a.rechnung)return;var re=a.rechnung,z=(re.zahlungen||[]).filter(function(x){return x.id===it.zid})[0];if(!z)return;
      re.zahlungen=re.zahlungen.filter(function(x){return x.id!==it.zid});
      if(it.at){re.bezahltAt=it.at;re.bezahltAm=it.am}else{delete re.bezahltAt;delete re.bezahltAm}
      logEvent(a,'Zahlung zurückgenommen (Übernahme rückgängig): '+sbCur()+' '+chf(z.betrag)+' vom '+fmtDate(z.dt));touch(a,{now:true,meta:true});n++});
    lsSet(SB_UNDO_K,JSON.stringify(L.slice(0,-1)));audit('Zahlungsübernahme rückgängig gemacht: '+n);
    if(ZAHL&&ZAHL.eintraege)ZAHL.res=zahlAbgleich(ZAHL.eintraege,zahlRechnungen());SB.msg={ok:n===1?'1 Zahlung zurückgenommen.':n+' Zahlungen zurückgenommen.'};closeDialog();stay()})}
function fmtDateTime(t){try{return fmtStamp(t)}catch(e){return isoOf(t)}}
/* ---------- Karte im Bereich Rechnungen & Zahlungen ---------- */
function sbCardHTML(){if(!isAdmin())return '';var R=sbRechnungen(),M=SB.msg,U=SB.ubl,und=sbUndoList();
  var h='<div class="card"><h2>Schnittstellen (Datei)</h2><p class="hint" style="margin:0 0 10px">Belege an Kassen-, Buchhaltungs- und E-Rechnungs-Programme übergeben und deren Daten wieder einlesen.'+
    qh('Ausgeben: Rechnung als E-Rechnung (UBL 2.1, Peppol BIS 3.0). Die Datei wird nach dem Erzeugen wieder eingelesen und nachgerechnet; nur eine stimmige Datei wird gespeichert. Einlesen: Bankdateien (camt.053/054), Zahlungs- und Kassenlisten (CSV, z. B. SumUp), Kassenexport DSFinV-K (ZIP) und E-Rechnungen (UBL, auch e-Fatura). Zahlungen werden nur übernommen, wenn Rechnung und Betrag genau passen, und erst nach deiner Bestätigung.')+'</p>'+
    '<h3 class="sbh">Ausgeben</h3>'+(R.length?'<label class="fld"><span class="lab">Rechnung</span><select id="sbRe" class="notr">'+R.map(function(a){var re=a.rechnung,k=kundeOf(a),t=0;try{t=totals(re).total}catch(e){}
      return '<option value="'+esc(a.id)+'">'+esc(reNrMitKennung(re)+' · '+fmtDate(re.datum)+' · '+(k?kShort(k):'')+' · '+sbCur()+' '+chf(t))+'</option>'}).join('')+'</select></label>'+
      '<div class="actions"><button class="btn" data-act="sb-ubl">'+(I.download||'')+'E-Rechnung (XML) speichern</button></div>':'<p class="hint">Noch keine Rechnung erstellt.</p>')+
    '<h3 class="sbh">Einlesen</h3><input type="file" id="sbFile" accept=".xml,.csv,.txt,.zip,text/xml,application/xml,text/csv,application/zip" hidden>'+
    '<div class="actions"><button class="btn" data-act="sb-file">'+I.sync+'Datei einlesen</button>'+(und.length?'<button class="btn ghost" data-act="sb-undo">Letzte Übernahme rückgängig</button>':'')+'</div>'+
    '<p class="hint" style="margin:6px 0 0">Bankdatei (camt), Zahlungs- oder Kassenliste (CSV), Kassenexport DSFinV-K (ZIP) oder E-Rechnung (UBL-XML).</p>';
  if(M&&M.err)h+='<p class="hint" role="alert" style="color:var(--warn);margin:10px 0 0">'+esc(M.err)+'</p>';
  if(M&&M.ok)h+='<p class="hint" style="margin:10px 0 0"><b>'+esc(M.ok)+'</b></p>';
  if(M&&M.warn&&M.warn.length)h+='<ul class="hint" style="margin:6px 0 0 18px">'+M.warn.map(function(w){return '<li>'+esc(w)+'</li>'}).join('')+'</ul>';
  if(U){var u=U.u;h+='<div class="protlist" style="margin-top:10px"><div><span style="display:block">'+esc(u.typ+' '+u.nr+' · '+(u.datum?fmtDate(u.datum):'')+' · '+u.cur+' '+chf(u.pay))+'</span>'+
      '<span style="display:block;margin-top:3px">'+esc((u.lief||'?')+' → '+(u.kunde||'?'))+(u.uuid?' · '+esc(u.uuid):'')+'</span>'+(u.notiz?'<span style="display:block;margin-top:3px">'+esc(u.notiz)+'</span>':'')+'</div></div>';
    if(U.own){var abw=U.soll!=null&&Math.abs(U.soll-u.pay)>=0.005;
      h+='<p class="hint" style="margin:8px 0 0">'+(abw?'<b style="color:var(--warn);display:block">'+esc('Achtung: Der Betrag weicht von der Rechnung in der App ab · '+sbCur()+' '+chf(U.soll))+'</b>':'')+'<span style="display:block">'+esc('Rückmeldung zu deiner Rechnung: '+U.nr)+'</span><span style="display:block">'+esc('Übernommen werden Kennung und Hinweise, die Rechnung selbst bleibt unverändert.')+'</span></p>'+
        '<div class="actions" style="margin-top:8px"><button class="btn primary" data-act="sb-ubl-ok">'+I.check+'Rückmeldung eintragen</button><button class="btn ghost" data-act="sb-ubl-x">Verwerfen</button></div>'}
    else h+='<p class="hint" style="margin:8px 0 0">'+esc('Eingangsrechnung eines Lieferanten: wird nur angezeigt und nicht automatisch gebucht. Erfassen in der Bilanz (Admin › Bilanz).')+'</p><div class="actions" style="margin-top:8px"><button class="btn ghost" data-act="sb-ubl-x">Schliessen</button></div>'}
  return h+'</div>'}
var zahlCardHTMLV293=zahlCardHTML;
zahlCardHTML=function(){var h=zahlCardHTMLV293.apply(this,arguments);try{return h+sbCardHTML()}catch(e){return h}};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="sb-"]');if(!b)return;var act=b.getAttribute('data-act');ev.preventDefault();ev.stopPropagation();
  if(act==='sb-file'){var fi=document.getElementById('sbFile');if(fi)fi.click()}
  else if(act==='sb-ubl'){var s=document.getElementById('sbRe');if(s&&s.value)sbUblSpeichern(s.value)}
  else if(act==='sb-ubl-ok')sbUblUebernehmen();
  else if(act==='sb-ubl-x'){SB.ubl=null;stay()}
  else if(act==='sb-undo')sbUndo()},true);
document.addEventListener('change',function(ev){var t=ev.target;if(!t||t.id!=='sbFile')return;var f=t.files&&t.files[0];t.value='';if(f)sbDatei(f)});

