/* ⟪Baustein beleg228⟫ */
/* ===== 2.28: Belege lesen – Lieferantenrechnungen, Quittungen, Bankauszug =====
   Ein Foto oder eine Datei genügt. Was genau lesbar ist, liest die App ohne KI:
   - Schweizer QR-Rechnung (SPC 0200, mit Rechnungsinformationen S1 nach Swico), GiroCode (EPC069-12), Kassenbeleg-Codes aus Deutschland
     (DSFinV-K, «V0;…») und Österreich (RKSV, «_R1-AT…»), Verifactu-Code (Spanien).
   - E-Rechnungen: UBL, CII und FatturaPA als XML oder im PDF eingebettet (ZUGFeRD, Factur-X).
   - PDF mit Text: Datum, Rechnungs-Nr., Total und MWST-Satz, wenn sie eindeutig dastehen.
   - Bankauszug camt.053/054, auch im ZIP: Kundenzahlungen gehen an die Rechnungen, der Rest wird zum Vorschlag.
   Danach öffnet sich das Formular «Beleg erfassen»: Der Admin prüft und bucht. Konto, MWST-Satz und Zahlungsart merkt sich die App je
   Lieferant. Offene Lieferantenrechnungen sind Buchungen mit r.kred={name,iban,ref,nr,fael}; die Zahlung zeigt mit r.kz auf sie.
   Bild oder PDF liegen als Datenart «bilbeleg» doppelt verschlüsselt im Tresor der Bilanz und werden erst beim Ansehen entschlüsselt. */
KINDS.bilbeleg=1;BIL_KINDS.bilbeleg=1;
var BB_MAX=8*1048576;

/* ---------- Kleine Helfer ---------- */
function bbIso(s){s=String(s||'').trim();var m;
  if((m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s))||(m=/^(\d{4})(\d\d)(\d\d)$/.exec(s)))s=m[1]+'-'+m[2]+'-'+m[3];
  else if((m=/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4}|\d\d)$/.exec(s)))s=(m[3].length===2?'20'+m[3]:m[3])+'-'+pad2(+m[2])+'-'+pad2(+m[1]);
  else if((m=/^(\d\d)(\d\d)(\d\d)$/.exec(s)))s='20'+m[1]+'-'+m[2]+'-'+m[3];else return '';
  var t=new Date(s+'T12:00:00');return isNaN(t)||isoOf(t.getTime())!==s?'':s}
function bbZahl(s){if(typeof s==='number')return isFinite(s)?s:0;s=String(s==null?'':s).replace(/[\s'’\u00a0\u202f]/g,'');if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');var n=parseFloat(s);return isFinite(n)?n:0}
function bbNorm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(ag|gmbh|sa|sarl|srl|spa|ltd|inc|kg|co|llc|bv|nv|eg|ev|schweiz|suisse|svizzera|switzerland)\b/g,' ').replace(/[^\p{L}\p{N}]+/gu,'').slice(0,40)}
function bbCur(){try{return sbCur()}catch(e){return 'CHF'}}
function bbLeer(){return {name:'',nr:'',datum:'',fael:'',iban:'',ref:'',cur:'',L:[],bez:'',art:'',hin:'',datei:null}}

/* ---------- QR-Codes verstehen ---------- */
function qbS1(s){var o={},m,re=/\/(\d\d)\/((?:\\.|[^\/\\])*)/g;if(s.indexOf('//S1/')!==0)return o;s=s.slice(4);while((m=re.exec(s)))if(!(m[1] in o))o[m[1]]=m[2].replace(/\\(.)/g,'$1');return o}
function qbSchweiz(t){var L=t.replace(/\r\n?/g,'\n').split('\n'),g=function(i){return String(L[i]||'').trim()};if(g(0)!=='SPC'||!/^02\d\d$/.test(g(1)))return null;
  var o=bbLeer(),b=bbZahl(g(18)),s=qbS1(g(31));o.art='qr';o.name=g(5);o.iban=g(3).replace(/\s/g,'').toUpperCase();o.cur=g(19);o.ref=g(28).replace(/\s/g,'');o.betrag=b;o.hin=g(29);
  if(s['10'])o.nr=s['10'];if(s['11'])o.datum=bbIso(s['11']);
  if(s['32']){var T=s['32'].split(';').map(function(x){var p=x.split(':');return {mw:parseFloat(p[0]),n:p[1]!=null?parseFloat(p[1]):null}}).filter(function(x){return isFinite(x.mw)});
    if(T.length===1)o.L=[{b:b,mw:T[0].mw}];
    else if(T.length>1&&T.every(function(x){return x.n!=null})){var K=T.map(function(x){return {b:r2(x.n*(1+x.mw/100)),mw:x.mw}}),d=r2(b-K.reduce(function(a,x){return a+x.b},0));if(Math.abs(d)<=0.1){K[0].b=r2(K[0].b+d);o.L=K}}}
  if(s['40']&&o.datum)s['40'].split(';').forEach(function(x){var p=x.split(':'),pr=parseFloat(p[0]),tg=parseInt(p[1],10);if(!isFinite(tg))return;if(!pr)o.fael=buTagPlus(o.datum,tg);else o.skonto={p:pr,bis:buTagPlus(o.datum,tg)}});
  return o}
function qbEpc(t){var L=t.replace(/\r\n?/g,'\n').split('\n'),g=function(i){return String(L[i]||'').trim()};if(g(0)!=='BCD'||!/^00[12]$/.test(g(1))||!/^(SCT|INST)$/.test(g(3)))return null;
  var m=/^([A-Z]{3})\s*([\d.,]+)$/.exec(g(7)),o=bbLeer();o.art='qr';o.name=g(5);o.iban=g(6).replace(/\s/g,'').toUpperCase();if(m){o.cur=m[1];o.betrag=bbZahl(m[2])}else o.cur='EUR';o.ref=g(9);o.hin=g(10);return o}
function bbTeile(P){return P.filter(function(x){return Math.abs(x.b)>0.004})}
function qbDe(t){var F=t.split(';');if(F[0]!=='V0'||F.length<8||F[2]!=='Kassenbeleg-V1')return null;var T=F[3].split('^');if(T.length<2||!/^Beleg/.test(T[0]))return null;
  var S=[19,7,10.7,5.5,0],o=bbLeer(),Z=String(T[2]||'');o.art='kasse';o.cur='EUR';o.datum=bbIso(F[6])||bbIso(F[7]);
  o.L=bbTeile(T[1].split('_').map(function(x,i){return {b:bbZahl(x),mw:S[i]||0}}));o.bez=/Unbar/.test(Z)?'karte':'kasse';return o}
function qbAt(t){if(!/^_R1-AT\d/.test(t))return null;var F=t.split('_');if(F.length<10)return null;var S=[20,10,13,0,19],o=bbLeer();o.art='kasse';o.cur='EUR';o.nr=F[3];o.datum=bbIso(F[4]);
  o.L=bbTeile(F.slice(5,10).map(function(x,i){return {b:bbZahl(x),mw:S[i]}}));o.bez='kasse';return o}
function qbEs(t){if(!/^https?:\/\/[\w.]*agenciatributaria\.gob\.es\/wlpl\/TIKE-CONT\/ValidarQR/i.test(t))return null;var u;try{u=new URL(t)}catch(e){return null}
  var q=function(k){return u.searchParams.get(k)||''},o=bbLeer();o.art='kasse';o.cur='EUR';o.nr=q('numserie');o.datum=bbIso(q('fecha'));o.betrag=bbZahl(q('importe'));o.vat=q('nif');return o}
function buQrLesen(t){t=String(t||'').trim();var F=[qbSchweiz,qbEpc,qbDe,qbAt,qbEs];for(var i=0;i<F.length;i++){var o=null;try{o=F[i](t)}catch(e){}if(o){if(!o.L.length)o.L=[{b:o.betrag||0,mw:null}];return o}}return null}
function buPause(){return new Promise(function(r){setTimeout(r,0)})}
/* Bild → alle Codes mit Rechnungsdaten, jeder einmal; andere Codes (Webseite, Werbung) stören nicht */
function bbKenn(o){return [o.iban,o.ref,o.nr,o.betrag||r2(o.L.reduce(function(a,x){return a+(+x.b||0)},0)),o.datum].join('|')}
async function buQrBild(q,hab){var o=[],da=hab||{};(await qrCodes(q,function(t){return !!buQrLesen(t)})).forEach(function(t){var x=buQrLesen(t),k=x&&bbKenn(x);if(x&&!da[k]){da[k]=1;o.push(x)}});return o}

/* ---------- E-Rechnung (XML) ---------- */
function bbAlle(el,name){return el?Array.prototype.slice.call(el.getElementsByTagNameNS('*',name)):[]}
function bbEins(el,pfad){for(var i=0;i<pfad.length&&el;i++)el=bbAlle(el,pfad[i])[0];return el?String(el.textContent||'').trim():''}
function buXmlLesen(doc){var R=doc&&doc.documentElement,n=R?R.localName:'',o=bbLeer(),St=[],vz=1;o.art='xml';
  if(n==='Invoice'||n==='CreditNote'){var P=sbKids(R,'AccountingSupplierParty')[0],M=sbKids(R,'LegalMonetaryTotal')[0];vz=n==='CreditNote'?-1:1;
    o.name=bbEins(P,['PartyName','Name'])||bbEins(P,['PartyLegalEntity','RegistrationName']);o.nr=sbTxt(R,['ID']);o.datum=bbIso(sbTxt(R,['IssueDate']));o.fael=bbIso(sbTxt(R,['DueDate'])||bbEins(R,['PaymentDueDate']));
    o.cur=sbTxt(R,['DocumentCurrencyCode']);o.iban=bbEins(R,['PayeeFinancialAccount','ID']).replace(/\s/g,'');o.ref=bbEins(R,['PaymentMeans','PaymentID']);o.betrag=bbZahl(bbEins(M,['PayableAmount'])||bbEins(M,['TaxInclusiveAmount']));
    var tt=sbKids(R,'TaxTotal')[0];bbAlle(tt,'TaxSubtotal').forEach(function(s){St.push({mw:bbZahl(bbEins(s,['TaxCategory','Percent'])),b:r2(bbZahl(bbEins(s,['TaxableAmount']))+bbZahl(bbEins(s,['TaxAmount'])))})})}
  else if(n==='CrossIndustryInvoice'){var A=bbAlle(R,'ApplicableHeaderTradeAgreement')[0],S=bbAlle(R,'ApplicableHeaderTradeSettlement')[0],X=bbAlle(R,'ExchangedDocument')[0];if(bbEins(X,['TypeCode'])==='381')vz=-1;
    o.name=bbEins(A,['SellerTradeParty','Name']);o.nr=bbEins(X,['ID']);o.datum=bbIso(bbEins(X,['IssueDateTime','DateTimeString']));o.fael=bbIso(bbEins(S,['DueDateDateTime','DateTimeString']));o.cur=bbEins(S,['InvoiceCurrencyCode']);
    o.iban=bbEins(S,['PayeePartyCreditorFinancialAccount','IBANID']).replace(/\s/g,'');o.ref=bbEins(S,['PaymentReference']);var U=bbAlle(S,'SpecifiedTradeSettlementHeaderMonetarySummation')[0];o.betrag=bbZahl(bbEins(U,['DuePayableAmount'])||bbEins(U,['GrandTotalAmount']));
    if(S)sbKids(S,'ApplicableTradeTax').forEach(function(s){St.push({mw:bbZahl(bbEins(s,['RateApplicablePercent'])),b:r2(bbZahl(bbEins(s,['BasisAmount']))+bbZahl(bbEins(s,['CalculatedAmount'])))})})}
  else if(n==='FatturaElettronica'){var C=bbAlle(R,'CedentePrestatore')[0],G=bbAlle(R,'DatiGeneraliDocumento')[0],B=bbAlle(R,'FatturaElettronicaBody')[0];if(bbEins(G,['TipoDocumento'])==='TD04')vz=-1;
    o.name=bbEins(C,['Denominazione'])||(bbEins(C,['Nome'])+' '+bbEins(C,['Cognome'])).trim();o.nr=bbEins(G,['Numero']);o.datum=bbIso(bbEins(G,['Data']));o.cur=bbEins(G,['Divisa']);o.fael=bbIso(bbEins(B,['DataScadenzaPagamento']));o.iban=bbEins(B,['DettaglioPagamento','IBAN']);
    o.betrag=bbZahl(bbEins(G,['ImportoTotaleDocumento'])||bbEins(B,['ImportoPagamento']));bbAlle(B,'DatiRiepilogo').forEach(function(s){St.push({mw:bbZahl(bbEins(s,['AliquotaIVA'])),b:r2(bbZahl(bbEins(s,['ImponibileImporto']))+bbZahl(bbEins(s,['Imposta'])))})})}
  else return null;
  St=bbTeile(St);var sm=r2(St.reduce(function(a,x){return a+x.b},0));if(!o.betrag)o.betrag=sm;
  o.L=St.length&&Math.abs(sm-o.betrag)<=0.05*Math.max(1,St.length)?St:[{b:o.betrag,mw:St.length===1?St[0].mw:null}];
  if(vz<0){o.gut=true;o.betrag=-Math.abs(o.betrag);o.L.forEach(function(x){x.b=-Math.abs(x.b)})}
  if(St.length===1&&o.L.length===1&&o.L[0].b!==o.betrag&&vz>0)o.L[0].b=o.betrag;return o}
function bbXmlDoc(t){try{var d=new DOMParser().parseFromString(String(t||'').replace(/^\ufeff/,'').replace(/^\s+/,''),'application/xml');return d.getElementsByTagName('parsererror').length?null:d}catch(e){return null}}

/* ---------- Text im PDF: nur, was eindeutig dasteht ----------
   Aus den Textstücken werden Zeilen mit Feldern (Lücken trennen sie). Zu einem Stichwort («Rechnungsdatum», «Date d'échéance» …) gehört
   der Wert daneben, rechts davon oder in derselben Spalte darunter. MWST-Beträge zählen nur, wenn die Rechnung aufgeht. */
function bbOhne(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/ł/g,'l').replace(/ø/g,'o').replace(/đ/g,'d')}
var BB_M={};
function bbMonate(){var la='';try{la=new Intl.Locale('und-'+(settings().land||'CH')).maximize().language}catch(e){}var ks=la+'|'+uiL();if(BB_M[ks])return BB_M[ks];var M={};[la||'de',uiL()||'de','de','fr','it','en','es','nl','pt','pl','hr','sl','cs','sk','sv','nb','da','fi','tr','is','mk'].forEach(function(l){['long','short'].forEach(function(w){try{var f=new Intl.DateTimeFormat(l||'de',{day:'numeric',month:w});
    for(var m=0;m<12;m++)f.formatToParts(new Date(2026,m,15)).forEach(function(p){if(p.type!=='month')return;var k=bbOhne(p.value).replace(/\./g,'');if(k.length>2&&!(k in M)&&!/\d/.test(k))M[k]=m+1})}catch(e){}})});return BB_M[ks]=M}
var BB_DAT='\\d{4}[-\\/.]\\d{1,2}[-\\/.]\\d{1,2}|\\d{1,2}\\s?[.\\/-]\\s?\\d{1,2}\\s?[.\\/-]\\s?(?:20\\d\\d|\\d\\d)|\\d{4}\\s?年\\s?\\d{1,2}\\s?月\\s?\\d{1,2}|\\d{1,2}\\.?\\s?(?:de\\s)?[A-Za-zÀ-žЀ-ӿ]{3,12}\\.?,?\\s(?:de\\s|del\\s)?20\\d\\d|[A-Za-zÀ-ž]{3,12}\\.?\\s\\d{1,2}(?:st|nd|rd|th)?,?\\s20\\d\\d',BB_DATRE=new RegExp('(?<![\\d.])(?:'+BB_DAT+')(?!\\d)');
function bbTag(x){x=String(x).trim();var m;if((m=/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})$/.exec(x)))return bbIso(m[1]+'-'+pad2(+m[2])+'-'+pad2(+m[3]));
  if((m=/^(\d{1,2})\D+(\d{1,2})\D+(\d{4}|\d\d)$/.exec(x)))return bbIso(m[1]+'.'+m[2]+'.'+m[3])||bbIso(m[2]+'.'+m[1]+'.'+m[3]);
  m=/([^\d\s.,]{3,12})/.exec(x.replace(/\b(de|del|st|nd|rd|th)\b/g,' '));var k=m&&bbMonate()[bbOhne(m[1])],j=/20\d\d/.exec(x),t=/(?:^|\D)(\d{1,2})(?!\d)/.exec(x.replace(/20\d\d/,''));return k&&j&&t?bbIso(j[0]+'-'+pad2(k)+'-'+pad2(+t[1])):''}
function bbDatumIn(s){var m=BB_DATRE.exec(s);return m?bbTag(m[0]):''}
/* Seite → Zeilen: [{y,h,Z:[{t,x0,x1}]}] */
function bbZeilen(items){var L=[];items.forEach(function(t){var s=t.str,T=t.transform;if(!s||!s.trim()||Math.abs(T[1])>Math.abs(T[0]))return;var h=Math.hypot(T[2],T[3])||t.height||10,y=T[5],l=null;for(var i=L.length-1;i>=0&&i>L.length-60;i--)if(Math.abs(L[i].y-y)<Math.min(L[i].h,h)*0.4){l=L[i];break}
    if(!l)L.push(l={y:y,h:h,S:[]});l.S.push({t:s,x0:T[4],x1:T[4]+(t.width||0),h:h})});
  L.forEach(function(l){l.S.sort(function(a,b){return a.x0-b.x0});var Z=[];
    l.S.forEach(function(s){var t=s.t.trim(),v=Z[Z.length-1],g=v?s.x0-v.x1:0;
      if(!v||g>1.1*s.h)Z.push({t:t,x0:s.x0,x1:s.x1});else{v.t+=(g>0.12*s.h||/\s$/.test(v.roh||'')||/^\s/.test(s.t)?' ':'')+t;v.x1=Math.max(v.x1,s.x1)}Z[Z.length-1].roh=s.t});
    l.Z=Z.map(function(z){z.t=z.t.replace(/\s+/g,' ').trim();var W=z.t.split(' ');if(W.length>2&&/\p{L}/u.test(z.t)&&W.filter(function(w){return w.length<3}).length>=W.length*0.75){z.eng=l.eng=true;z.t=W.join('')}z.n=bbOhne(z.t);return z});l.t=l.Z.map(function(z){return z.t}).join('  ');l.n=bbOhne(l.t);delete l.S});
  return L.sort(function(a,b){return b.y-a.y})}
var BB_FELD={
  datum:/rechnungsdatum|belegdatum|datum der rechnung|invoice date|date of (?:issue|invoice)|issue date|bill date|date de (?:la )?facture|date d.emission|date facture|data (?:della )?fattura|data (?:del )?documento|data (?:di )?emissione|factuurdatum|fecha de (?:la )?factura|fecha (?:de )?(?:emision|expedicion)|data da fatura|data wystawienia|fatura tarihi|duzenleme tarihi|datum (?:racuna|izdaje|izdavanja|vystaveni|faktury)|datum vystavenia|fakturadat(?:um|o)|laskun (?:paivays|pvm|paivamaara)|dagsetning reiknings|請求日|発行日|开票日期|發票日期|วันที่ออก|تاريخ الفاتورة|تاریخ فاکتور/,
  tag:/^(?:datum|date|data|fecha|tarih|dato|pvm|paivays|dagsetning|日付|日期|วันที่|التاريخ|تاریخ)\b/,
  fael:/zahlbar bis|fallig(?:keit(?:sdatum)?| am| bis)?\b|zu bezahlen bis|due date|date due|payment due|due by|pay(?:able|ment)? (?:by|before|until)|date d.echeance|echeance|payable jusqu.au|a payer (?:avant|jusqu.au)(?: le)?|(?:data )?scadenza|pagare entro|pagabile entro(?: il)?|vervaldatum|uiterste betaaldatum|betalen (?:voor|v[oó]{2}r)|(?:fecha de )?vencimiento|termin (?:platnosci|zaplaty)|vade tarihi|son odeme(?: tarihi)?|rok (?:placanja|placila)|datum (?:dospijeca|zapadlosti|splatnosti)|dospijece|splatnost|forfallodag|forfaller|forfallodatum|forfallsdato|forfaldsdato|erapaiva|gjalddagi|eindagi|支払期限|到期日|ครบกำหนด|تاريخ الاستحقاق|سررسید/,
  nr:/(?:rechnungs?|beleg|faktura|quittungs?)[- ]?(?:nr|nummer|no)\b\.?|(?:rechnung|faktura|quittung)\s?(?:nr|nummer|no|#)\.?|(?:invoice|bill|receipt)\s?(?:no\b\.?|nr\b\.?|number|num\b\.?|#|id\b)|(?:facture|recu)\s?(?:n[°ºo]\.?|numero|no\b\.?)|(?:n[°ºo]\.?|numero|no\.)\s?(?:de\s)?(?:la\s)?facture|fattura\s?(?:n[°º.]|nr\b\.?|numero|no\b\.?)|(?:n[°º.]|nr\.?|numero)\s?(?:della\s|di\s)?(?:fattura|documento)|factuur\s?(?:nr|nummer)\.?|(?:n[°ºo.]\.?|num\.?|numero)\s?(?:de\s)?(?:la\s)?factura|factura\s?(?:n[°ºo.]\.?|num\.?|numero)|numero da fatura|(?:nr|numer)\s?faktury|faktura\s?(?:vat\s)?(?:nr|c\.|cislo)|fatura\s?(?:no|numarasi)|racun(?:a)?\s?(?:br|st|broj|stevilka)\b\.?|(?:broj|stevilka)\s?racuna|(?:faktura|fakture)(?:nummer|nr)\b|laskun?\s?(?:nro|numero)|cislo\s?faktury|reiknings?(?:numer|ur nr)\.?|請求書番号|发票号码|發票號碼|เลขที่ใบแจ้งหนี้|رقم الفاتورة|شماره فاکتور/,
  titel:/^(?:rechnung|faktura|quittung|kassenbon|invoice|receipt|facture|recu|fattura|ricevuta|factuur|factura|fatura|racun|lasku|reikningur)\b/,
  total:/zu (?:be)?zahlen(?!\s?(?:bis|innert))|zahlbetrag|zahlungsbetrag|rechnungsbetrag|rechnungstotal|gesamt(?:betrag|summe|total)|end(?:betrag|summe)|totalbetrag|total (?:inkl|chf|eur|brutto)|bruttobetrag|amount (?:due|payable)|total (?:due|amount|incl|payable)|balance due|(?:grand|invoice) total|total ttc|montant (?:total|ttc|du\b)|(?:net|total) a payer|totale (?:fattura|documento|da pagare|iva inclusa|ivato|complessivo)|importo (?:totale|da pagare)|totaal(?:bedrag| incl| te betalen)|te betalen|factuurbedrag|total a pagar|importe total|total (?:factura|con iva)|do zaplaty|(?:kwota|razem|wartosc) brutto|genel toplam|odenecek|za placanje|za platiti|sveukupno|za placilo|att betala|totalsumma|a betale|at betale|totalbelop|maksettava|k uhrade|na uhradu|celkova (?:castka|suma)|til greidslu|samtals|ご?請求金額|合計|应付金额|合计|總計|总计|ยอดรวมทั้งสิ้น|المبلغ المستحق|الإجمالي|قابل پرداخت|جمع کل/,
  summe:/\b(?:total|totale|totaal|summe|betrag|summa|ukupno|skupaj|razem|celkem|spolu|toplam|totalt|yhteensa|i alt)\b/,
  nicht:/zwischen|sub-?tot|sous-tot|subtot|\bnetto|\bnet\b(?! a payer)|exkl|excl|\bht\b|hors tax|imponibile|mezisoucet|medzisucet|ara toplam|ohne mwst|vor mwst|zzgl|rabatt|discount|skonto|bereits|anzahlung|deposit|acompte|acconto|veroton|bez (?:dph|pdv|ddv)|uten mva|exkl|bez vat|poids|gewicht|menge|quantity/};
/* dasselbe Muster ohne Wortgrenzen und Leerzeichen, für gesperrte Schrift */
function bbEng(re){return re.eng||(re.eng=new RegExp(re.source.replace(/\\s\??| |\\b/g,'')))}
/* Wert zum Stichwort: im selben Feld, rechts daneben oder darunter in derselben Spalte */
function bbWert(L,re,nimm,unten){for(var i=0;i<L.length;i++)for(var j=0;j<L[i].Z.length;j++){var z=L[i].Z[j],m=(z.eng?bbEng(re):re).exec(z.n),v,k;if(!m||z.t.length>90)continue;if((v=nimm(z.t.slice(m.index+m[0].length))))return v;
    for(k=j+1;k<L[i].Z.length&&k<=j+2;k++){if((v=nimm(L[i].Z[k].t)))return v;if(L[i].Z[k].t.length>2)break}if(unten===false)continue;
    for(k=i+1;k<L.length&&k<=i+2&&L[i].y-L[k].y<3.6*L[i].h;k++){var c=L[k].Z.filter(function(q){return Math.abs(q.x0-z.x0)<4||Math.abs(q.x1-z.x1)<4||(q.x0<z.x1&&q.x1>z.x0)})[0];if(c&&(v=nimm(c.t)))return v}}return ''}
function bbVorn(t){return String(t).replace(/^[\s:.,;|°º#–-]+/,'').replace(/^(?:vom|du|del|dal|of|van|le|il|den|der|am|dne|on|the|bis|zum|until|by)\s+/i,'').replace(/^(?:mo|di|mi|do|fr|sa|so|mon|tue|wed|thu|fri|sat|sun)[a-z]*[.,]\s*/i,'')}
function bbNimmTag(t){t=bbVorn(t);var m=new RegExp('^(?:'+BB_DAT+')(?!\\d)').exec(t);return m?bbTag(m[0]):''}
function bbNimmNr(t){var m=/^((?:[A-Za-z]{1,5}[ -]?)?[A-Za-z0-9][A-Za-z0-9\/._-]{0,28})/.exec(bbVorn(t)),x=m?m[1].replace(/[.\-\/_]+$/,''):'';if(!/\d/.test(x)){m=/^([A-Za-z0-9\/._-]*\d[A-Za-z0-9\/._-]*)/.exec(bbVorn(t));x=m?m[1].replace(/[.\-\/_]+$/,''):''}return x&&!bbTag(x)&&!/^\d$/.test(x)?x:''}
function bbBetraege(t){var ganz=/^(JPY|ISK|KRW|XOF|XAF|CLP|HUF)$/.test(bbCur()),re=ganz?/(?<![\d.,\/-])-?\d{1,3}(?:[.,' ’\u00a0\u202f]\d{3})+(?![\d%])|(?<![\d.,\/-])-?\d+(?:[.,]\d\d)?(?![\d%.,\/])/g:/(?<![\d.,\/])-?\d{1,3}(?:[.,' ’\u00a0\u202f]\d{3})*[.,]\d\d(?![\d%]|\s?%|[.,\/]\d)|(?<![\d.,\/])-?\d+[.,]\d\d(?![\d%]|\s?%|[.,\/]\d)/g,o=[],m;
  while((m=re.exec(t)))o.push(ganz&&!/[.,]\d\d$/.test(m[0])?+m[0].replace(/[^\d-]/g,''):bbZahl(m[0]));return o}
function bbSkonto(t){var m=/(\d{1,2}(?:[.,]\d)?)\s?%\s?(?:skonto|escompte|sconto|cash discount|discount|korting|descuento|skonta|kassarabatt)|(?:skonto|escompte|sconto|korting)\s?(?:von\s|de\s)?(\d{1,2}(?:[.,]\d)?)\s?%/.exec(t),d=/(\d{1,3})\s?(?:tage|days|jours|giorni|dagen|dias|dage|dager|dagar)/.exec(t);return m&&d?{p:bbZahl(m[1]||m[2]),t:+d[1]}:null}
/* Lieferant: ein Feld mit Rechtsform, das nicht die eigene Firma und keine Bank ist */
var BB_RECHT=/(?:^|[\s,])(?:AG|GmbH(?: & Co\.? KG)?|SA|SAS|SASU|EURL|S\.A\.(?:S\.)?|S[àa]rl|SARL|S\.à r\.l\.|S\.?r\.?l\.?s?|S\.?p\.?A\.?|S\.?n\.?c\.?|Ltd\.? Şti\.?|Ltd\.?|Limited|PLC|LLC|Inc\.?|B\.?V\.?|N\.?V\.?|KG|OHG|e\.\s?K\.|e\.\s?U\.|Genossenschaft|Stiftung|Oy|Oyj|AB|AS|ASA|A\/S|ApS|ehf\.?|hf\.?|d\.\s?o\.\s?o\.|d\.\s?d\.|s\.\s?r\.\s?o\.|a\.\s?s\.|Sp\. z o\.\s?o\.|S\.?L\.?U?\.?|Lda\.?|A\.Ş\.|株式会社|有限公司|\(Pty\) Ltd)(?=$|[\s,.;])/;
function bbEigen(){var s=settings();return [s.firma,Auth.user&&Auth.user.name].map(bbNorm).filter(function(x){return x.length>2})}
function bbFirma(L){var E=bbEigen(),bank='';for(var i=0;i<L.length;i++)for(var j=0;j<L[i].Z.length;j++){var T=L[i].Z[j].t.split(/\s[·|•–-]\s|[|·•]|,\s/);for(var k=0;k<T.length;k++){var t=T[k].trim(),m=BB_RECHT.exec(t);if(!m||t.length>70||m.index<2)continue;t=t.slice(0,m.index+m[0].length).replace(/^(?:von|from|absender|lieferant|verkäufer|seller|vendor|supplier|fournisseur|fornitore)\s*:?\s+/i,'').trim();var n=bbNorm(t);
      if(n.length<3||E.some(function(e){return e.indexOf(n)>=0||n.indexOf(e)>=0}))continue;if(/bank|sparkasse|raiffeisen|postfinance|\bubs\b|banque|banca|credit suisse|crédit/i.test(t)){bank=bank||t;continue}return t}}return ''}
function bbUid(t){var s=settings(),eig=bbOhne([s.uid,fpaPiva(),vfNif()].join(' ')).replace(/[^a-z0-9]/g,''),re=/\b(CHE[- ]?\d{3}[. ]?\d{3}[. ]?\d{3}|ATU ?\d{8}|DE ?\d{9}|FR ?[A-Z0-9]{2} ?\d{3} ?\d{3} ?\d{3}|IT ?\d{11}|ES ?[A-Z0-9]\d{7}[A-Z0-9]|NL ?\d{9} ?B\d\d|BE ?0?\d{3}[. ]?\d{3}[. ]?\d{3}|LU ?\d{8}|PL ?\d{10}|CZ ?\d{8,10}|SK ?\d{10}|SI ?\d{8}|HR ?\d{11}|SE ?\d{12}|DK ?\d{8}|FI ?\d{8}|GB ?\d{3} ?\d{4} ?\d{2})\b/g,m;
  while((m=re.exec(t))){var x=m[1].replace(/[^A-Z0-9]/g,'');if(eig.indexOf(x.toLowerCase())<0&&!/ihre|kunde|votre|client|your|customer|cliente|\buw\b|klant|nabyw|kupac|alici|kund|asiaka/.test(bbOhne(t.slice(Math.max(0,m.index-26),m.index))))return x}return ''}
function bbIbanIn(t){var e=bbOhne(settings().iban).replace(/\s/g,''),re=/\b([A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?)\b/g,m;while((m=re.exec(t))){var x=m[1].replace(/ /g,'');for(var n=x.length;n>=15;n--){var y=x.slice(0,n);if(QRB.ibanAny(y)){if(y.toLowerCase()!==e)return y;break}}}return ''}
/* MWST je Satz: Netto und Steuer (oder Brutto und Steuer) müssen zusammenpassen */
function bbSteuern(L){var S={},alle={};bilMwSaetze().concat(landCH()?[7.7,2.5,3.7]:[]).forEach(function(s){if(s>0)alle[s]=1});mwSaetze().forEach(function(s){if(s>0)alle[s]=1});
  Object.keys(alle).forEach(function(s){var re=new RegExp('(^|[^\\d.,])'+String(s).replace('.','[.,]')+(s.indexOf('.')<0?'(?:[.,]0{1,2})?':'0?')+'\\s?%|%\\s?'+String(s).replace('.','[.,]')+'(?![\\d.,]\\d|\\d)');L.forEach(function(l){if(!re.test(l.t))return;var x=S[s]||(S[s]={mw:+s,b:0});var A=bbBetraege(l.t),i,j;
      for(i=0;i<A.length;i++)for(j=0;j<A.length;j++){if(i===j||!(A[j]>0)||!(A[i]>A[j]))continue;var br=0;if(Math.abs(A[j]-A[i]*s/100)<=0.03)br=r2(A[i]+A[j]);else if(Math.abs(A[j]-A[i]*s/(100+ +s))<=0.03)br=A[i];if(br>x.b)x.b=br}
      if(A.length===1&&A[0]>0)x.st=Math.max(x.st||0,A[0])})});return Object.keys(S).map(function(k){return S[k]}).sort(function(a,b){return b.b-a.b})}
function buTextLesen(L){var o=bbLeer(),all=L.map(function(l){return l.t}).join('\n'),F=BB_FELD,i,w=[],w2=[],m;
  o.datum=bbWert(L,F.datum,bbNimmTag)||bbWert(L,F.tag,bbNimmTag);o.fael=bbWert(L,F.fael,bbNimmTag);
  if(!o.datum)for(i=0;i<L.length&&!o.datum;i++)L[i].Z.forEach(function(z){if(!o.datum&&z.t.length<46&&(m=/^\D{0,28}?[\s,]/.exec(z.t))&&(m=BB_DATRE.exec(z.t))&&m.index+m[0].length>=z.t.length-1)o.datum=bbTag(m[0])});
  o.nr=bbWert(L,F.nr,bbNimmNr)||bbWert(L.map(function(l){return {y:l.y,h:l.h,Z:l.Z.filter(function(z){return z.t.length<=60})}}),F.titel,bbNimmNr,false);
  L.forEach(function(l){if(!/\d/.test(l.t)||F.nicht.test(l.n)&&!/inkl|incl|ttc|brutto|a payer/.test(l.n))return;var s=F.total.test(l.n)||(l.eng&&bbEng(F.total).test(l.n)),t=F.summe.test(l.n)||(l.eng&&bbEng(F.summe).test(l.n));if(!s&&!t)return;var b=bbBetraege(l.t).filter(function(x){return x});if(!b.length)return;var x=b[b.length-1];(s?w:w2).push(x);var c=/\b(CHF|EUR|USD|GBP|SEK|NOK|DKK|PLN|CZK|TRY|MKD|ISK|JPY|THB|ZAR|NGN|INR|CNY|TWD|HKD|PHP|RUB)\b|(€|£|¥|₺|₹|₦|฿|\bTL\b|zł|Kč)/.exec(l.t);if(c&&!o.cur)o.cur=c[1]||{'TL':'TRY','zł':'PLN','Kč':'CZK','€':'EUR','£':'GBP','₺':'TRY','₹':'INR','₦':'NGN','฿':'THB','¥':'JPY'}[c[2]]});
  if(!w.length){var u=bbWert(L,F.total,function(t){var b=bbBetraege(t.slice(0,30));return b.length?b[0]:0});if(u)w.push(u)}
  o.betrag=w.length?Math.max.apply(null,w):(w2.length?Math.max.apply(null,w2):0);
  var S=bbSteuern(L),gut=S.filter(function(x){return x.b>0}),sm=r2(gut.reduce(function(a,x){return a+x.b},0));
  if(gut.length&&o.betrag&&Math.abs(sm-o.betrag)<=0.06){gut[0].b=r2(gut[0].b+o.betrag-sm);o.L=gut.map(function(x){return {b:x.b,mw:x.mw}});o.mw=gut.length===1?gut[0].mw:null}
  else if(S.length===1&&(!S[0].st||!o.betrag||Math.abs(S[0].st-o.betrag*S[0].mw/(100+S[0].mw))<=0.06||S[0].b))o.mw=S[0].mw;
  if(o.datum){var tg=/(?:innert|innerhalb(?: von)?|binnen|within|sous|entro|en un plazo de|w ciagu|inom|innen|viimeistaan)\s?(\d{1,3})\s?(?:tage|days|jours|giorni|dagen|dias|dni|dagar|dager|paivan)|(\d{1,3})\s?(?:tage|days|jours|giorni|dagen|dias|dagar|dager)n?\s?(?:rein\s)?(?:netto|net|nets|neto)|(?:zahlungsfrist|zahlungsziel|payment terms?)\D{0,12}(\d{1,3})\s?(?:tage|days)/;
    L.forEach(function(l){l.n.split(/[;.](?!\d)|,(?!\d)|\b(?:bzw|oder|resp|ou|or)\b/).forEach(function(t){var k=bbSkonto(t),x;if(k){if(!o.skonto)o.skonto={p:k.p,bis:buTagPlus(o.datum,k.t)}}else if(!o.fael&&!/skonto|escompte|sconto|discount|korting/.test(t)&&(x=tg.exec(t)))o.fael=buTagPlus(o.datum,+(x[1]||x[2]||x[3]))})});
    if(o.fael&&o.fael<o.datum)o.fael=''}
  o.iban=bbIbanIn(all);o.vat=bbUid(all);var g=o.vat&&(buSet().lern||{})['v:'+o.vat];o.name=(g&&g.n)||bbFirma(L);return o}

/* ---------- Datei oder Foto einlesen ---------- */
async function bbBild(f){try{return await createImageBitmap(f)}catch(e){return await new Promise(function(res,rej){var im=new Image(),u=URL.createObjectURL(f);im.onload=function(){URL.revokeObjectURL(u);res(im)};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('Bild'))};im.src=u})}}
function bbJpeg(q,max,g){var f=Math.min(1,max/Math.max(q.width,q.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(q.width*f));c.height=Math.max(1,Math.round(q.height*f));var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(q,0,0,c.width,c.height);return c.toDataURL('image/jpeg',g).split(',')[1]}
function bbMische(o,t){['name','nr','datum','fael','iban','ref','vat','skonto'].forEach(function(k){if(!o[k]&&t[k])o[k]=t[k]});var b=o.betrag||(o.L.length===1?+o.L[0].b||0:0),ts=r2(t.L.reduce(function(a,x){return a+x.b},0));
  if(o.L.length===1&&t.L.length&&Math.abs(ts-(b||ts))<=0.06)o.L=t.L;else if(!o.L.length||(o.L.length===1&&!o.L[0].b))o.L=[{b:b||t.betrag||0,mw:o.L[0]?o.L[0].mw:null}];if(o.L.length===1&&o.L[0].mw==null&&t.mw)o.L[0].mw=t.mw;return o}
/* PDF: eingebettete E-Rechnung, sonst QR-Codes und Text. Mehrere Rechnungen in einer Datei: jede mit dem Text ihrer Seiten */
async function bbPdf(u8,D){var lib=await PDFV.load(),doc=await lib.getDocument({data:u8.slice()}).promise,n=doc.numPages,att=null,i,xml=null;
  try{att=await doc.getAttachments()}catch(e){}
  if(att)for(var k in att){if(!/\.xml$/i.test(att[k].filename||k))continue;xml=buXmlLesen(bbXmlDoc(sbDecode(att[k].content)));if(xml)break}
  var S=[],T={},C=[],hab={},bilder=[];for(i=1;i<=n;i++)if(i<=8||i>n-4)S.push(i);
  for(i=0;i<S.length;i++){var pg=await doc.getPage(S[i]);if(!xml)try{T[S[i]]=bbZeilen((await pg.getTextContent()).items||[])}catch(e){}
    if(xml&&i)break;var v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(2400/v0.width,3.4)}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    if(!i||i===S.length-1)bilder.push(bbJpeg(c,1600,0.75));if(!xml)(await buQrBild(c,hab)).forEach(function(o){C.push({s:S[i],o:o})});c.width=c.height=1;await buPause()}
  try{doc.destroy()}catch(e){}
  var text=function(von,bis){var L=[];for(var s=von;s<=bis;s++)L=L.concat(T[s]||[]);return L},R=[];
  if(xml)R=[xml];
  else if(C.length){var alt=0;C.forEach(function(x,j){if(j&&C[j-1].s!==x.s)alt=C[j-1].s;var t=text(x.s,x.s);if(t.length)bbMische(x.o,buTextLesen(t));if(x.s>alt+1){t=text(alt+1,x.s);if(t.length)bbMische(x.o,buTextLesen(t))}R.push(x.o)})}
  else{var L=text(1,n);if(L.length){var t=buTextLesen(L);if(t.betrag||t.nr||t.datum){if(!t.L.length)t.L=[{b:t.betrag||0,mw:t.mw||null}];t.art='text';R=[t]}}}
  if(!R.length)R=[D];R[0].datei=D.datei;R[0].bilder=bilder;R[0].weitere=R.slice(1);return R[0]}
/* Mehrere Dateien: eine nach der anderen; nach «Buchen» oder «Überspringen» kommt die nächste */
function buDateien(fs){BU.reihe=Array.prototype.slice.call(fs||[]);BU.msg=null;return buNaechste()}
async function buNaechste(){var f=(BU.reihe||[]).shift();if(!f)return false;await buDatei(f);return true}
function buWeiter(D){if(D&&D.weitere&&D.weitere.length){var w=D.weitere[0];w.weitere=D.weitere.slice(1);w.datei=D.datei;w.bilder=D.bilder;buBelegOeffnen(w);return true}if((BU.reihe||[]).length){buNaechste();return true}return false}
async function buDatei(f){if(bilGesperrt()||!f)return;
  openDialog('<h2>Beleg wird gelesen …</h2><p class="hint notr">'+esc(f.name||'')+'</p>',{center:true,modal:true});await buPause();
  try{var u8=new Uint8Array(await f.arrayBuffer()),D=bbLeer(),k0=u8[0],k1=u8[1];
    if(k0===0x50&&k1===0x4b){var E=(await sbZipEntries(u8)).filter(function(x){return /\.xml$/i.test(x.name)}),bank=0;for(var i=0;i<E.length;i++){var tx=sbDecode(await E[i].read());if(/BkToCstmr(Stmt|DbtCdtNtfctn)/.test(tx)){buBankLesen(tx,E[i].name);bank++}}
      closeDialog();if(!bank)throw new Error('format');stay();return buNaechste()}
    if(k0===0x25&&k1===0x50){D.datei={mime:'application/pdf',name:f.name||'Beleg.pdf',data:u8.length<=BB_MAX?await capB64(u8,'application/pdf'):''};D=await bbPdf(u8,D)}
    else{var kopf=new TextDecoder().decode(u8.slice(0,300)).replace(/^\ufeff/,'').trim();
      if(kopf[0]==='<'||/\.(xml|p7m)$/i.test(f.name||'')){var t=/\.p7m$/i.test(f.name||'')?(typeof fpaP7m==='function'?fpaP7m(u8)||'':''):sbDecode(u8);
        if(/BkToCstmr(Stmt|DbtCdtNtfctn)/.test(t)){closeDialog();buBankLesen(t,f.name);stay();return buNaechste()}
        D=buXmlLesen(bbXmlDoc(t));if(!D)throw new Error('format');D.datei={mime:'application/xml',name:f.name||'Rechnung.xml',data:await capB64(u8,'application/xml')}}
      else{var b;try{b=await bbBild(f)}catch(e){throw new Error('format')}var Q=await buQrBild(b);if(Q.length){Q[0].weitere=Q.slice(1);Q[0].datei=D.datei;D=Q[0]}var j=bbJpeg(b,1600,0.7);D.datei={mime:'image/jpeg',name:String(f.name||'Beleg').replace(/\.\w+$/,'')+'.jpg',data:j};D.bilder=[j]}}
    closeDialog();buBelegOeffnen(D)}
  catch(e){console.warn('Beleg',e);closeDialog();toast(e&&e.message==='format'?'Dieses Format kennt die App nicht. Möglich sind Foto, PDF, E-Rechnung (XML) und Bankauszug (camt.053).':'Die Datei konnte nicht gelesen werden.');return buNaechste()}}
function buDateiWahl(cam){var inp=document.createElement('input');inp.type='file';inp.multiple=!cam;inp.accept=cam?'image/*':'image/*,application/pdf,.pdf,.xml,.p7m,.zip';if(cam)inp.setAttribute('capture','environment');inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',function(){var f=Array.prototype.slice.call(inp.files||[]);inp.remove();if(f.length)buDateien(f)});if(cam)Cam.gate(function(){inp.click()},function(){inp.remove()});else inp.click()}

/* Rechnung kommt per E-Mail: Anhänge direkt übernehmen (Admin, wenn die Bilanz eingerichtet ist) */
function buMailAnh(L){return (L||[]).filter(function(x){return /\.(pdf|xml|p7m|zip|jpe?g|png|webp|heic)$/i.test(x.name||'')||/^(application\/(pdf|xml)|text\/xml|image\/(jpeg|png|webp|heic))/i.test(x.typ||'')})}
function buMailKnopf(m){return isAdmin()&&bilKeyRec()&&buMailAnh(m.anh).length?'<div class="actions" style="margin:10px 0 0"><button type="button" class="btn" data-act="bb-mail" data-id="'+esc(m.id)+'">'+I.doc+'In die Buchhaltung</button></div>':''}
async function buAusMail(id){var m=rec(id);if(!m)return;toast('Anhang wird geladen …');var p=await peRoh(m),F=buMailAnh(p.anh).map(function(x){return new File([peU8(x.bin)],x.name||'Beleg',{type:x.typ||''})});if(!F.length){toast('Der Anhang ist in der Nachricht nicht mehr vorhanden.');return}
  BU.wart=F;BU.msg=null;BIL.tab='vorschlag';closeDialog();S.stack=[];S.view='home';S.tab='admin';S.admSub='bilanz';render();if(!BILK.k1)toast('Bitte zuerst die Bilanz entsperren. Danach geht es mit dem Beleg weiter.')}

/* ---------- Lieferanten: Gelerntes und Stichworte ---------- */
var BB_WORT=[[/swisscom|sunrise|\bsalt\b|wingo|telekom|vodafone|quickline|telefon|\bpost\b|\bdhl\b|\bups\b|\bdpd\b|fedex/,'6510'],[/strom|elektrizit|energie|stadtwerk|\bewz\b|\bekz\b|\bckw\b|\bbkw\b|wasserwerk/,'6400'],[/ausgleichskasse|\bsva\b|\bahv\b/,'5700'],[/pensionskasse|\bbvg\b|vorsorge/,'5720'],[/\bsuva\b|unfallvers/,'5730'],
  [/versicherung|insurance|assurance|\baxa\b|mobiliar|helvetia|allianz|generali|baloise|vaudoise/,'6300'],[/tankstelle|migrol|\bavia\b|\bshell\b|\besso\b|socar|\baral\b|tamoil/,'6210'],[/leasing/,'6260'],[/garage|pneu|reifen|carrosserie/,'6200'],
  [/\bsbb\b|\bcff\b|parking|parkhaus|hotel|restaurant|\btaxi\b|airline/,'6640'],[/immobilien|liegenschaft|vermiet|mietzins|\bmiete\b/,'6000'],[/reinigung/,'6040'],[/treuhand|fiduciaire|steuerberat|rechtsanw|notar/,'6530'],
  [/microsoft|google|adobe|hostpoint|infomaniak|software|hosting|cloud|anthropic|openai/,'6570'],[/papeterie|burobedarf|buromaterial|druckerei|office/,'6500'],[/werbung|inserat|marketing/,'6600'],[/entsorg|recycling/,'6460'],
  [/hornbach|\bjumbo\b|\bobi\b|bauhaus|distrelec|conrad|\bbrack\b|digitec|elektromaterial|otto fischer|winterhalter|wurth/,'4000'],[/steuerverwaltung|\bestv\b|mehrwertsteuer/,'2201'],[/steueramt/,'8900'],[/\blohn|\bsalar|gehalt/,'5000'],[/kontofuhrung|bankspesen|gebuhr/,'6940']];
function buWortKonto(s,K){s=String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');for(var i=0;i<BB_WORT.length;i++)if(BB_WORT[i][0].test(s)&&K[BB_WORT[i][1]]&&!K[BB_WORT[i][1]].inaktiv)return BB_WORT[i][1];return ''}
function buGelernt(name,iban,vat){var l=buSet().lern||{},n=bbNorm(name);return (iban&&l['i:'+iban])||(vat&&l['v:'+vat])||(n&&l['n:'+n])||null}
function buLernen(s,name,iban,w,vat){s.lern=s.lern||{};var n=bbNorm(name);w.t=Date.now();if(n)s.lern['n:'+n]=w;if(iban)s.lern['i:'+iban]=w;if(vat&&n){var q=Object.assign({},w);q.n=name;s.lern['v:'+vat]=q}
  var ks=Object.keys(s.lern);if(ks.length>1500)ks.sort(function(a,b){return (s.lern[a].t||0)-(s.lern[b].t||0)}).slice(0,ks.length-1200).forEach(function(k){delete s.lern[k]})}
var bilMwSaetzeV228=bilMwSaetze;
bilMwSaetze=function(){if(landCH())return bilMwSaetzeV228();var o=[],b=mwRate();if(b>0)o.push(b);mwSaetze().forEach(function(x){if(x>0&&o.indexOf(x)<0)o.push(x)});return o.length?o:bilMwSaetzeV228()};

/* ---------- Formular «Beleg erfassen» ---------- */
var BB_ART={qr:'Aus dem QR-Code gelesen. Bitte kurz prüfen.',kasse:'Aus dem Code der Quittung gelesen. Bitte das Geschäft ergänzen.',xml:'Aus der E-Rechnung gelesen. Bitte kurz prüfen.',text:'Aus dem Text im PDF gelesen. Bitte jede Angabe prüfen.',ki:'Von der KI gelesen. Bitte jede Angabe prüfen.',nix:'Kein lesbarer Code gefunden. Bitte von Hand ausfüllen.'};
var BB_BEZ=[['offen','Noch offen'],['bank','Mit der Bank'],['karte','Mit Karte oder TWINT'],['kasse','Bar aus der Kasse'],['priv','Privat ausgelegt']];
function buBelegOeffnen(D){var K=bilKMap(),g=buGelernt(D.name,D.iban,D.vat),std=bilMwSaetze()[0],fremd=D.cur&&D.cur!==bbCur();
  if(!D.L.length)D.L=[{b:0,mw:null}];D.gelernt=g;D.ohneMw=(D.art==='qr'||D.art==='text')&&!g&&!buBrutto()&&!fremd&&D.L.some(function(l){return l.mw==null});D.fremd=fremd?D.cur+' '+chf(D.L.reduce(function(s,x){return s+(+x.b||0)},0)):'';
  D.L.forEach(function(l){if(fremd)l.b=0;if(l.mw==null)l.mw=g&&g.mw!=null?g.mw:(buBrutto()||fremd?0:(D.art==='kasse'||!D.art?std:0));l.k=(g&&K[g.k]&&!K[g.k].inaktiv&&g.k)||D.konto||buWortKonto(D.name,K)});
  if(!D.datum)D.datum=todayISO();if(!D.bez)D.bez=(g&&g.g)||(D.iban||D.fael||D.art==='qr'||D.art==='xml'?'offen':'karte');BU.D=D;buBelegDialog()}
function buBelegDialog(err){var D=BU.D,mehr=D.L.length>1,cur=bbCur(),dop=buSchonDa(D),bild=D.bilder&&D.bilder[0];
  var h='<h2>Beleg erfassen</h2>';
  if(bild)h+='<button type="button" class="bbvor" data-act="bb-gross" aria-label="Beleg ansehen"><img src="data:image/jpeg;base64,'+bild+'" alt=""></button>';
  h+='<p class="hint" style="margin:0 0 10px">'+(D.art?BB_ART[D.art]:(D.datei?BB_ART.nix:'Eine Rechnung von einem Lieferanten oder eine Quittung.'))+'</p>';
  if(D.fremd)h+='<div class="note warn" style="margin:0 0 10px"><span>Der Beleg lautet auf '+esc(D.fremd)+'.</span> <span>Bitte den Betrag in '+esc(cur)+' eintragen.</span></div>';
  if(dop)h+='<div class="note warn" style="margin:0 0 10px"><span>Dieser Beleg ist vermutlich schon gebucht:</span> <span class="notr">'+esc(dop.nr+' · '+fmtDate(dop.datum)+' · '+(dop.text||''))+'</span></div>';
  if(D.ohneMw)h+='<div class="note" style="margin:0 0 10px">Der Code nennt keinen MWST-Satz. Bitte vom Beleg übernehmen.</div>';
  if(D.weitere&&D.weitere.length)h+='<div class="note" style="margin:0 0 10px">'+(D.weitere.length===1?'In dieser Datei ist noch eine weitere Rechnung oder Rate. Sie kommt nach dem Buchen.':'In dieser Datei sind noch '+D.weitere.length+' weitere Rechnungen oder Raten. Sie kommen nach dem Buchen.')+'</div>';
  if((BU.reihe||[]).length)h+='<p class="hint" style="margin:0 0 10px">'+(BU.reihe.length===1?'Danach kommt noch eine Datei.':'Danach kommen noch '+BU.reihe.length+' Dateien.')+'</p>';
  if(D.skonto)h+='<div class="note" style="margin:0 0 10px">'+esc(String(D.skonto.p).replace('.',',')+' % Skonto bei Zahlung bis '+fmtDate(D.skonto.bis)+'.')+'</div>';
  if(bild&&typeof kiAn==='function'&&kiAn()&&D.art!=='xml')h+='<div class="actions" style="margin:0 0 12px"><button type="button" class="btn" data-act="bb-ki">'+(D.art==='ki'?'Nochmals mit KI lesen':'Mit KI lesen')+'</button></div>';
  h+='<div class="grid bilg"><label class="fld wide"><span class="lab">Lieferant oder Geschäft</span><input id="bbName" maxlength="90" value="'+esc(D.name)+'" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Datum</span><input type="date" id="bbDat" value="'+esc(D.datum)+'"></label><label class="fld"><span class="lab">Rechnungs-Nr. (optional)</span><input id="bbNr" maxlength="40" value="'+esc(D.nr)+'" autocomplete="off"></label></div>';
  D.L.forEach(function(l,i){h+='<div class="bbl'+(mehr?'':' einz')+'"><div class="grid bilg"><label class="fld"><span class="lab">Betrag '+esc(cur)+'</span><input data-bb="b" data-i="'+i+'" inputmode="decimal" value="'+(l.b?esc(typeof l.b==='number'?l.b.toFixed(2):l.b):'')+'" placeholder="0.00" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">MWST im Betrag enthalten</span><select data-bb="mw" data-i="'+i+'">'+bbMwOpts(l.mw)+'</select></label>'+
    '<label class="fld wide"><span class="lab">Wofür? (Konto)</span><select data-bb="k" data-i="'+i+'">'+bilKOpts(l.k,['auf','akt','pas'])+'</select></label></div>'+(mehr?'<button type="button" class="linkbtn" data-act="bb-weg" data-i="'+i+'">Zeile entfernen</button>':'')+'</div>'});
  h+='<div class="actions" style="margin:0 0 6px"><button type="button" class="linkbtn" data-act="bb-mehr">Weitere Zeile (anderes Konto oder anderer MWST-Satz)</button></div>'+
    '<div class="grid bilg"><label class="fld"><span class="lab">Bezahlt?</span><select id="bbBez">'+BB_BEZ.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===D.bez?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
    (D.bez==='offen'?'<label class="fld"><span class="lab">Zahlbar bis</span><input type="date" id="bbFael" value="'+esc(D.fael)+'"></label>':'')+'</div>'+
    '<p class="err" id="bbErr" role="alert">'+esc(err||'')+'</p><div class="foot">'+((D.weitere&&D.weitere.length)||(BU.reihe||[]).length?'<button class="btn" data-act="bb-skip">Überspringen</button>':'<button class="btn" data-act="dlg-close">Abbrechen</button>')+'<button class="btn primary" data-act="bb-ok">Buchen</button></div>';
  openDialog(h,{wide:true})}
function bbMwOpts(v){var S=bilMwSaetze().slice();v=+v||0;if(v&&S.indexOf(v)<0)S.push(v);return '<option value="0">keine</option>'+S.map(function(r){return '<option value="'+r+'"'+(r===v?' selected':'')+'>'+String(r).replace('.',',')+' %</option>'}).join('')}
function buBelegStand(){var D=BU.D,v=function(id){var e=$('#'+id);return e?e.value:null};if(!D||!$('#bbName'))return D;D.name=v('bbName').trim();D.nr=v('bbNr').trim();D.datum=v('bbDat');D.bez=v('bbBez');if(v('bbFael')!=null)D.fael=v('bbFael');
  $$('[data-bb]').forEach(function(x){var l=D.L[+x.dataset.i];if(!l)return;var f=x.dataset.bb;l[f]=f==='mw'?+x.value||0:x.value});return D}
/* gleicher Lieferant mit gleicher Nummer oder Referenz schon gebucht? */
function buSchonDa(D){var n=bbNorm(D.name),nr=bbNorm(D.nr);if(!D.ref&&!(n&&nr))return null;return buAktiv().filter(function(r){var q=r.bbi;return q&&((D.ref&&q.ref===D.ref&&(!D.iban||q.iban===D.iban))||(n&&nr&&q.n===n&&q.nr===nr))})[0]||null}
function buDatumFehler(d){if(!/^\d{4}-\d{2}-\d{2}$/.test(d||''))return 'Bitte ein Datum wählen.';var gj=bilGjOf(d),sg=bilStartGj(),cg=bilGjOf(todayISO());
  if(gj>cg+1)return 'Das Datum liegt mehr als ein Geschäftsjahr in der Zukunft. Bitte das Datum prüfen.';if(gj<cg-10)return 'Das Datum liegt mehr als zehn Jahre zurück. Bitte das Datum prüfen.';
  if(sg&&gj<sg)return 'Das Datum liegt vor dem Beginn der Buchhaltung (Eröffnungsbilanz '+bilGjLabel(sg)+'). Bitte das Datum prüfen.';
  return bilGjOffen(gj)?'':'Das Geschäftsjahr '+bilGjLabel(gj)+' ist abgeschlossen. Bitte ein Datum in einem offenen Jahr wählen oder das Jahr wieder öffnen.'}
/* Aufwand mit Vorsteuer: Zeilen für das Journal (Rappen). Konto 4xxx → 1170, übrige → 1171; Bilanzkonten ausser Anlagen ohne Vorsteuer */
function buAufwand(z,k,c,satz,K){var ko=K[k]||{},vst=satz>0&&!buBrutto()&&(ko.typ==='auf'||(ko.typ==='akt'&&/^(sach|imm)$/.test(bilGr(ko)))),m=vst?bilMwSplit(Math.abs(c),satz).mwst*(c<0?-1:1):0;
  buZ(z,k,c-m,'s');if(m)buZ(z,String(k).charAt(0)==='4'?'1170':'1171',m,'s');return m}
async function buBelegOk(){if(bilGesperrt())return;var D=buBelegStand(),K=bilKMap(),k=buKonten(K),z=[],mw=0,sum=0,fe='',S={};if(!D)return;
  function halt(t){buBelegDialog(t)}
  if(!D.name)return halt('Bitte den Lieferanten oder das Geschäft eintragen.');if((fe=buDatumFehler(D.datum)))return halt(fe);
  for(var i=0;i<D.L.length;i++){var l=D.L[i],n=bilNum(typeof l.b==='number'?l.b.toFixed(2):l.b);if(n!==n)return halt(BIL_BETRAG_FEHLER);var c=bc(n);if(!c)return halt('Bitte einen Betrag eintragen.');if(!l.k)return halt('Bitte ein Konto wählen.');
    var m=buAufwand(z,l.k,c,+l.mw||0,K);mw+=m;if(m)S[l.mw]=1;sum+=c}
  if(!sum)return halt('Bitte einen Betrag eintragen.');buZ(z,k[D.bez==='offen'?'kred':D.bez],sum,'h');
  if((fe=bilZPruefen(z)))return halt(fe);
  var ks=Object.keys(S),d={datum:D.datum,text:D.name+(D.nr?' · '+D.nr:''),beleg:D.nr||'',z:z,mw:ks.length===1?{satz:+ks[0],betrag:mw/100,art:'vst'}:null,bbi:{n:bbNorm(D.name),nr:bbNorm(D.nr),ref:D.ref||'',iban:D.iban||''}};
  if(D.bez==='offen')d.kred={name:D.name,iban:D.iban||'',ref:D.ref||'',nr:D.nr||'',fael:D.fael||''};
  var dat=D.datei&&D.datei.data?D.datei:null,neu=dat&&!dat.bb;if(dat)d.bb=dat.bb||'bb-'+newId();
  var r=bilBuchungErzeugen(d);if(neu)try{await buBelegAblegen(d.bb,r,dat);dat.bb=d.bb}catch(e){console.error(e);toast('Der Beleg selbst konnte nicht gespeichert werden.')}
  buSetze(function(s){buLernen(s,D.name,D.iban,{k:D.L[0].k,mw:+D.L[0].mw||0,g:D.bez},D.vat)});
  audit('Bilanz: Beleg gebucht ('+r.nr+')');BU.D=null;closeDialog();BIL.tab='vorschlag';stay();toast('Gebucht: '+r.nr);buWeiter(D)}

/* ---------- Bild und PDF zum Beleg (Tresor) ---------- */
async function buBelegAblegen(id,r,dat){if(!BILK.k1)throw new Error('gesperrt');var now=Date.now(),o={id:id,kind:'bilbeleg',createdAt:now,updatedAt:now,dataChangedAt:now,name:dat.name||'Beleg',mime:dat.mime,data:dat.data};
  if(Auth.user){o.createdBy=Auth.user.id;o.createdByName=Auth.user.name;o.createdByKz=meKz()}var s=await bilSealObj(o);Store.cases.set(s.id,s);Local.put(s);Peer.push(s.id);try{updateSyncBtns()}catch(e){}}
function buHatBeleg(r){var s=r&&r.bb?Store.cases.get(r.bb):null;return !!(s&&!s.deleted&&s.sealed)}
async function buBelegHolen(id){var s=Store.cases.get(id);if(!s||s.deleted||!s.sealed)return null;return bilOpenObj(s)}
async function buBelegSehen(id){var r=bilRec(id);if(!r||!buHatBeleg(r))return;var o;try{o=await buBelegHolen(r.bb)}catch(e){toast('Der Beleg konnte nicht geöffnet werden.');return}
  var img=/^image\//.test(o.mime);openDialog('<h2>Beleg zu '+esc(r.nr)+'</h2><p class="hint" style="margin:0 0 10px"><span class="notr">'+esc(r.text||'')+'</span></p>'+(img?'<img src="data:'+esc(o.mime)+';base64,'+o.data+'" alt="Beleg" style="max-width:100%;border-radius:10px">':(o.mime==='application/pdf'?'<div id="bbPdf" class="pdfbox"></div>':'<p class="notr">'+esc(o.name)+'</p>'))+
    '<div class="foot"><button class="btn" data-act="bb-laden" data-id="'+esc(id)+'">Herunterladen</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true});
  if(o.mime==='application/pdf'&&$('#bbPdf'))pdfRender(b64d(o.data),$('#bbPdf'))}
function bbDateiName(r,o,nr){var e=(/\.\w{2,4}$/.exec(o.name||'')||[o.mime==='application/pdf'?'.pdf':'.jpg'])[0];return fnAscii(fnJoin(nr||r.nr,r.datum,String(r.text||'').slice(0,40))).replace(/_+/g,'_')+e}
async function buBelegLaden(id){var r=bilRec(id),o=r&&await buBelegHolen(r.bb);if(!o)return;await saveFile(bbDateiName(r,o),new Blob([b64d(o.data)],{type:o.mime}),o.mime)}
/* Belege in die Pakete (Treuhänder, Jahresabschluss) */
async function buBelegeZip(z,gj){var G={},n=0;bilRecs('buchung').forEach(function(r){if(r.gj===gj&&buHatBeleg(r))(G[r.bb]=G[r.bb]||[]).push(r)});
  for(var b in G){var L=G[b].sort(function(x,y){return x.nr<y.nr?-1:1});try{var o=await buBelegHolen(b);await z.add('Belege/'+bbDateiName(L[0],o,L.map(function(r){return r.nr}).join('+')),b64d(o.data));n++}catch(e){console.warn('Beleg im Paket',L[0].nr,e)}}return n}
function buDetailHTML(r){var h='',x=r.kred;if(x){var o=buOffeneLief().filter(function(y){return y.r.id===r.id})[0];h+='<table class="mini" style="margin-top:12px"><tbody>'+(x.fael?'<tr><td>Zahlbar bis</td><td>'+esc(fmtDate(x.fael))+'</td></tr>':'')+(x.iban?'<tr><td>IBAN</td><td class="notr">'+esc(QRB.fmtIban(x.iban))+'</td></tr>':'')+(x.ref?'<tr><td>Referenz</td><td class="notr">'+esc(x.ref)+'</td></tr>':'')+'<tr><td>Stand</td><td>'+(o?'<span class="pill gold">offen</span>':'<span class="pill ok">bezahlt</span>')+'</td></tr></tbody></table>'}
  if(buHatBeleg(r))h+='<div class="actions" style="margin-top:12px"><button type="button" class="btn" data-act="bb-sehen" data-id="'+esc(r.id)+'">'+I.doc+'Beleg ansehen</button></div>';return h}

/* ---------- Offene Lieferantenrechnungen ---------- */
function buOffeneLief(){var A=buAktiv(),bez={},kr=buKonten(bilKMap()).kred;A.forEach(function(r){if(r.kz)bez[r.kz]=1});
  return A.filter(function(r){return r.kred&&!bez[buStamm(r)]}).map(function(r){var c=0;(r.z||[]).forEach(function(l){if(l.k===kr||l.k==='2000')c+=bc(l.h)-bc(l.s)});return {r:r,c:c}}).filter(function(x){return x.c}).sort(function(x,y){return (x.r.kred.fael||x.r.datum)<(y.r.kred.fael||y.r.datum)?-1:1})}
buLiefHTML=function(){var L=buOffeneLief(),sum=L.reduce(function(s,x){return s+x.c},0),h0=todayISO();if(!L.length)return '';
  return '<h3 class="sub3" style="margin:22px 0 4px">Offene Lieferantenrechnungen <span class="cnt">'+L.length+'</span></h3><p class="hint" style="margin:0 0 4px">Total CHF '+bilFmt(sum)+'</p><div class="bul">'+L.map(function(x){var k=x.r.kred,ue=k.fael&&k.fael<h0;
    return '<div class="erow"><span class="t"><b class="notr">'+esc(k.name)+(k.nr?' · '+esc(k.nr):'')+'</b><span>'+(k.fael?'Zahlbar bis '+esc(fmtDate(k.fael)):esc(fmtDate(x.r.datum)))+(ue?' · <span class="pill red">überfällig</span>':'')+'</span></span><b class="notr buz-b">'+bilFmt(x.c)+'</b>'+(buHatBeleg(x.r)?'<button type="button" class="iconbtn" data-act="bb-sehen" data-id="'+esc(x.r.id)+'" aria-label="Beleg ansehen">'+I.doc+'</button>':'')+'<button type="button" class="btn sm" data-act="bb-zahl" data-id="'+esc(x.r.id)+'">Bezahlt</button></div>'}).join('')+'</div>'};
function buZahlDialog(id){var x=buOffeneLief().filter(function(y){return y.r.id===id})[0];if(!x)return;var k=x.r.kred;
  openDialog('<h2>Rechnung bezahlt</h2><p><b class="notr">'+esc(k.name)+(k.nr?' · '+esc(k.nr):'')+'</b> · CHF '+bilFmt(x.c)+'</p><div class="grid bilg"><label class="fld"><span class="lab">Bezahlt am</span><input type="date" id="bzDat" value="'+esc(todayISO())+'"></label><label class="fld"><span class="lab">Womit?</span><select id="bzK">'+BB_BEZ.slice(1).map(function(o){return '<option value="'+o[0]+'">'+o[1]+'</option>'}).join('')+'</select></label>'+
    '<label class="fld"><span class="lab">Bezahlter Betrag CHF</span><input id="bzB" inputmode="decimal" value="'+esc((x.c/100).toFixed(2))+'" autocomplete="off"><span class="fhint">Weniger bezahlt? Die Differenz wird als Skonto gebucht.</span></label></div>'+
    '<p class="err" id="bbErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="bb-zahl-ok" data-id="'+esc(id)+'">Buchen</button></div>',{center:true})}
/* Zahlung an einen Lieferanten (Rappen); bei Abzug: Skonto und anteilige Vorsteuer zurück */
function buZahlZeilen(x,c,konto,C){var z=[],k=C.k,d=x.c-c;buZ(z,k.kred,x.c,'s');buZ(z,konto,c,'h');if(d){var m=0,sz=x.r.mw&&x.r.mw.art==='vst'?+x.r.mw.satz:0,v=(x.r.z||[]).filter(function(l){return /^117[01]$/.test(l.k)&&bc(l.s)})[0];if(sz&&v)m=bilMwSplit(Math.abs(d),sz).mwst*(d<0?-1:1);buZ(z,k.skonto,d-m,'h');if(m)buZ(z,v.k,m,'h')}return z}
function buZahlOk(id){if(bilGesperrt())return;var x=buOffeneLief().filter(function(y){return y.r.id===id})[0],er=$('#bbErr'),dat=($('#bzDat')||{}).value,b=bilNum(($('#bzB')||{}).value),f=buDatumFehler(dat);if(!x)return;
  if(f){er.textContent=f;return}if(b!==b||!bc(b)){er.textContent=BIL_BETRAG_FEHLER;return}var c=bc(b),d=x.c-c;if(d<0||d>x.c*0.1){er.textContent='Der Betrag darf höchstens 10 % unter der Rechnung liegen und nicht darüber.';return}
  var C={k:buKonten(bilKMap())},r=bilBuchungErzeugen({datum:dat,text:uiWort('Zahlung')+' '+x.r.kred.name+(x.r.kred.nr?' · '+x.r.kred.nr:''),beleg:x.r.kred.nr||'',z:buZahlZeilen(x,c,C.k[$('#bzK').value],C),kz:buStamm(x.r)});
  audit('Bilanz: Lieferantenrechnung bezahlt ('+r.nr+')');closeDialog();stay();toast('Gebucht: '+r.nr)}

/* ---------- Bankauszug ---------- */
/* Gegenpartei, IBAN und Text je Buchung, in derselben Reihenfolge wie zahlParse */
function buNtry(doc){var o=[];bbAlle(doc,'Ntry').forEach(function(n){var st=n.parentNode,ko=st?bbEins(sbKids(st,'Acct')[0],['IBAN']):'',cd=sbTxt(n,['CdtDbtInd']),tx=bbAlle(n,'TxDtls'),mehr=tx.length>1&&tx.every(function(x){return sbKids(x,'Amt')[0]}),info=sbTxt(n,['AddtlNtryInf']);
    (mehr?tx:[n]).forEach(function(p){var par=bbAlle(p,'RltdPties')[0],w=cd==='DBIT'?'Cdtr':'Dbtr',pa=par?sbKids(par,w)[0]:null,ac=par?sbKids(par,w+'Acct')[0]:null;o.push({name:pa?bbEins(pa,['Nm']):'',iban:ac?bbEins(ac,['IBAN']):'',info:(bbEins(p,['AddtlTxInf'])||info).replace(/\s+/g,' ').slice(0,160),konto:ko})})});return o}
function buBankLesen(xml,name){var p=zahlParse(xml),doc=bbXmlDoc(xml);if(p.fehler||!doc){BU.msg={warn:true,html:(BU.msg?BU.msg.html+'<br>':'')+'<span>'+esc(p.fehler||'Die Datei liess sich nicht lesen.')+'</span>'};return}
  var X=buNtry(doc),cur=bbCur(),ab=buAb(),E=p.eintraege.map(function(e,i){var x=X[i]||{};if(e.ccy===cur)e.ccy='';return {e:e,x:x}}),fremd=E.filter(function(q){return q.e.ccy}).length;
  E=E.filter(function(q){return !q.e.ccy});var alt=E.filter(function(q){return q.e.dt<ab}).length;E=E.filter(function(q){return q.e.dt>=ab});
  var res=zahlAbgleich(E.map(function(q){return q.e}),zahlRechnungen()),z=zahlAnwenden(res),B=buKontext().B,weg=buSet().weg||{},neu=0,da=0;
  buSetze(function(s){s.bank=s.bank||[];s.bs=s.bs||{};s.bkto=s.bkto||{};var hab={};s.bank.forEach(function(b){hab[b.id]=1});
    res.forEach(function(r,i){var e=r.e,x=E[i].x,st=r.status;if(st==='passt')return;if(st==='verbucht'||(st==='bezahlt'&&r.x&&Math.abs(e.betrag-r.x.offen)<0.005)||hab[e.id]||B['bk:'+e.id]||weg['bk:'+e.id]){da++;return}
      s.bank.push({id:e.id,d:e.dt,c:bc(e.betrag),aus:e.cd==='DBIT'?1:0,n:x.name||'',i:x.iban||'',t:(e.text||x.info||'').slice(0,160),r:e.ref||'',ko:x.konto||''});hab[e.id]=1;neu++});
    bbAlle(doc,'Stmt').forEach(function(st){var ib=bbEins(sbKids(st,'Acct')[0],['IBAN']);sbKids(st,'Bal').forEach(function(b){if(bbEins(b,['CdOrPrtry','Cd'])!=='CLBD')return;var am=sbKids(b,'Amt')[0];if(!am||(am.getAttribute('Ccy')||cur)!==cur)return;var c=bc(bbZahl(am.textContent))*(sbTxt(b,['CdtDbtInd'])==='DBIT'?-1:1),d=bbIso(bbEins(b,['Dt']));if(d&&(!s.bs[ib]||s.bs[ib].d<=d))s.bs[ib]={d:d,c:c}})});
    if(s.bank.length>3000)s.bank=s.bank.slice(-3000)});
  audit('Bilanz: Bankauszug eingelesen ('+E.length+' Buchungen)');
  var T=['<b>Bankauszug eingelesen</b> <span class="notr">'+esc(name||'')+'</span>'];if(z.n)T.push(z.n===1?'1 Kundenzahlung zugeordnet':z.n+' Kundenzahlungen zugeordnet');if(neu)T.push(neu===1?'1 weitere Bewegung':neu+' weitere Bewegungen');if(da)T.push(da+' schon bekannt');if(alt)T.push(alt+' vor dem Beginn der Vorschläge');if(fremd)T.push(fremd+' in anderer Währung');
  if(!z.n&&!neu)T.push('nichts Neues');
  if(BU.msg)BU.msg.html+='<br>'+T.join(' · ');else BU.msg={html:T.join(' · ')}}
/* Aktivkonto zum Bankkonto: je IBAN gemerkt, sonst das Konto «Bank» */
function buBankKonto(ib,C){var m=(C.set.bkto||{})[ib];return m&&C.K[m]&&!C.K[m].inaktiv?m:C.k.bank}
buBankVorschlaege=function(C,offen,doppelt){var o=[],W=BU.bkw||{},Lf=null;(C.set.bank||[]).forEach(function(b){var k='bk:'+b.id;if(C.B[k]||b.d<C.ab||!offen(b.d))return;
    var bk=buBankKonto(b.ko,C),wer=b.n||b.t||uiWort('Bank'),p={k:k,art:'bk',typ:'neu',d:b.d,t:wer+(b.n&&b.t&&b.t!==b.n?' · '+b.t.slice(0,60):''),b:b.r||'',z:[],s:b.c+'|'+b.d,bank:b},lk='b:'+(bbNorm(b.n)||bbNorm(b.t.replace(/\d+/g,'')).slice(0,24)),g=(C.set.lern||{})[lk]||(b.aus?buGelernt(b.n,b.i):null),kto='',mw=0;
    if(b.aus){Lf=Lf||buOffeneLief();var x=Lf.filter(function(y){return !y.weg&&y.c===b.c&&((b.r&&y.r.kred.ref===b.r)||(b.i&&y.r.kred.iban===b.i)||(b.n&&bbNorm(y.r.kred.name)===bbNorm(b.n)))})[0];
      if(x){x.weg=1;p.kz=buStamm(x.r);p.t=uiWort('Zahlung')+' '+x.r.kred.name+(x.r.kred.nr?' · '+x.r.kred.nr:'');p.b=x.r.kred.nr||p.b;buZ(p.z,C.k.kred,b.c,'s');buZ(p.z,bk,b.c,'h')}}
    if(!p.kz){if(W[k]){kto=W[k].k;mw=W[k].mw!=null?W[k].mw:(g&&g.k===kto?+g.mw||0:0)}else if(g&&C.K[g.k]&&!C.K[g.k].inaktiv){kto=g.k;mw=+g.mw||0}else if(b.aus)kto=buWortKonto(b.n+' '+b.t,C.K);
      if(kto){if(b.aus)buAufwand(p.z,kto,b.c,mw,C.K);else buZ(p.z,kto,b.c,'h');buZ(p.z,bk,b.c,b.aus?'h':'s')}else{p.fehlt=true;buZ(p.z,bk,b.c,b.aus?'h':'s')}
      p.lern=lk;p.konto=kto}
    p.dop=doppelt(p);if(p.fehlt)p.c=b.c;
    p.nach=function(){buSetze(function(s){s.bank=(s.bank||[]).filter(function(y){return y.id!==b.id});if(p.lern&&kto){s.lern=s.lern||{};s.lern[p.lern]={k:kto,mw:mw,t:Date.now()}}})};o.push(p)});return o};
buKontoWahl=function(p){return '<label class="buz-w"><select data-bu="konto" data-k="'+esc(p.k)+'" aria-label="Konto wählen">'+bilKOpts('')+'</select></label>'};
/* Nach «Anpassen» gebucht: Bankzeile entfernen und das gewählte Konto merken */
function buNachBuchung(d,r){if(!d.quelle||!d.quelle.k||d.quelle.k.indexOf('bk:')!==0)return;var id=d.quelle.k.slice(3),b=(buSet().bank||[]).filter(function(y){return y.id===id})[0];if(!b)return;var C=buKontext(),bk=buBankKonto(b.ko,C),g=(r.z||[]).filter(function(l){return l.k!==bk&&!/^(117[01]|2200)$/.test(l.k)})[0];
  buSetze(function(s){s.bank=s.bank.filter(function(y){return y.id!==id});if(d.lern&&g){s.lern=s.lern||{};s.lern[d.lern]={k:g.k,mw:r.mw?+r.mw.satz||0:0,t:Date.now()}}})}
function buSaldo(k,d){var gj=bilGjOf(d),row=bilModellFuer(gj).rows[k],o=row?row.o:0;bilRecs('buchung').forEach(function(r){if(r.gj===gj&&r.datum<=d)(r.z||[]).forEach(function(l){if(l.k===k)o+=bc(l.s)-bc(l.h)})});return o}
function buBankSaldoHTML(){var S=buSet().bs||{},C=BU.C,h='';Object.keys(S).forEach(function(ib){var x=S[ib],k=buBankKonto(ib,C),s=buSaldo(k,x.d),gut=s===x.c;
    h+='<div class="busal"><span><b class="notr">'+esc(ib?QRB.fmtIban(ib):'Bank')+'</b><br><span>Saldo am '+esc(fmtDate(x.d))+':</span> <span class="notr">'+bilFmt(x.c)+'</span> · <span>in der Buchhaltung:</span> <span class="notr">'+bilFmt(s)+'</span></span>'+(gut?'<span class="pill ok">stimmt</span>':'<span class="pill gold">'+bilFmt(x.c-s)+'</span>')+
      '<label class="fld"><span class="lab">Konto</span><select data-bu="bkto" data-k="'+esc(ib)+'">'+bilKList().filter(function(o){return !o.inaktiv&&bilGr(o)==='fm'}).map(function(o){return '<option value="'+esc(o.nr)+'"'+(o.nr===k?' selected':'')+'>'+esc(o.nr+'  '+o.name)+'</option>'}).join('')+'</select></label></div>'});
  return h?'<details class="qshelp" style="margin-top:14px"><summary>Bankkonto prüfen</summary><p class="hint" style="margin:8px 0">Stimmt der Saldo nicht, fehlen noch Buchungen oder die Eröffnungsbilanz.</p>'+h+'</details>':''}
var buLiefHTMLV1=buLiefHTML;buLiefHTML=function(){return buLiefHTMLV1()+buBankSaldoHTML()};

/* ---------- Kopf der Seite, Klicks ---------- */
buBelegKopfHTML=function(){return '<div class="bukopf"><p class="hint" style="margin:0 0 10px">Rechnung, Quittung oder Bankauszug einlesen: Die App füllt aus, du prüfst und buchst.'+qh('Foto oder Datei (PDF, Bild, E-Rechnung als XML, Bankauszug camt.053). QR-Rechnungen, E-Rechnungen und viele Kassenbelege liest die App ohne Internet. Der Beleg wird verschlüsselt bei der Buchung aufbewahrt.')+'</p><div class="actions" style="margin:0">'+(isPC()?'':'<button type="button" class="btn primary" data-act="bb-foto">'+I.camera+'Beleg fotografieren</button>')+
    '<button type="button" class="btn'+(isPC()?' primary':'')+'" data-act="bb-datei">'+I.upload+'Datei wählen</button><button type="button" class="btn" data-act="bb-hand">Von Hand</button></div></div>'};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="bb-"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;var act=b.dataset.act,D;
  if(act==='bb-foto'){if(!bilGesperrt())buDateiWahl(true)}
  else if(act==='bb-datei'){if(!bilGesperrt())buDateiWahl(false)}
  else if(act==='bb-hand'){BU.reihe=[];if(!bilGesperrt())buBelegOeffnen(bbLeer())}
  else if(act==='bb-skip'){D=BU.D;BU.D=null;closeDialog();buWeiter(D)}
  else if(act==='bb-mail'){b.disabled=true;buAusMail(b.dataset.id).catch(function(e){b.disabled=false;toast(egFehlerText(e))})}
  else if(act==='bb-ok'){b.disabled=true;buBelegOk().catch(function(e){console.error(e);b.disabled=false;toast('Das hat nicht geklappt. Bitte erneut versuchen.')})}
  else if(act==='bb-mehr'){D=buBelegStand();D.L.push({b:0,mw:D.L[0].mw,k:''});buBelegDialog()}
  else if(act==='bb-weg'){D=buBelegStand();D.L.splice(+b.dataset.i,1);buBelegDialog()}
  else if(act==='bb-gross')b.classList.toggle('auf');
  else if(act==='bb-ki'){buBelegStand();if(typeof kiBeleg==='function')kiBeleg()}
  else if(act==='bb-sehen')buBelegSehen(b.dataset.id);
  else if(act==='bb-laden')buBelegLaden(b.dataset.id);
  else if(act==='bb-zahl')buZahlDialog(b.dataset.id);
  else if(act==='bb-zahl-ok')buZahlOk(b.dataset.id)});
document.addEventListener('change',function(ev){var t=ev.target;if(!t)return;
  if(t.id==='bbBez'){buBelegStand();buBelegDialog();return}
  if(t.id==='bbName'){var D=buBelegStand();if(D&&!D.L[0].k){var K=bilKMap(),g=buGelernt(D.name,D.iban),k=(g&&K[g.k]&&!K[g.k].inaktiv&&g.k)||buWortKonto(D.name,K),s=$('[data-bb="k"][data-i="0"]');if(k&&s){s.value=k;D.L[0].k=k;if(g&&g.mw!=null){var m=$('[data-bb="mw"][data-i="0"]');if(m)m.value=String(g.mw)}}}return}
  var a=t.dataset&&t.dataset.bu;if(a==='konto'&&t.value){BU.bkw=BU.bkw||{};BU.bkw[t.dataset.k]={k:t.value};BU.an[t.dataset.k]=true;stay()}
  else if(a==='bkto'&&t.value){buSetze(function(s){s.bkto=s.bkto||{};s.bkto[t.dataset.k]=t.value});stay()}});
/* Datei auf die Seite ziehen (PC) */
document.addEventListener('dragover',function(ev){if(S.tab==='admin'&&S.admSub==='bilanz'&&BIL.tab==='vorschlag'&&BILK.k1&&ev.dataTransfer&&Array.prototype.indexOf.call(ev.dataTransfer.types||[],'Files')>=0)ev.preventDefault()});
document.addEventListener('drop',function(ev){if(S.tab!=='admin'||S.admSub!=='bilanz'||BIL.tab!=='vorschlag'||!BILK.k1||!isAdmin()||$('#scrim'))return;var f=ev.dataTransfer&&ev.dataTransfer.files;if(!f||!f.length)return;ev.preventDefault();buDateien(f)});
(function(){try{document.getElementById('v228Css').textContent+=
  '.bbvor{display:block;border:1px solid var(--line);border-radius:12px;padding:0;margin:0 0 12px;background:#fff;overflow:hidden;width:100%;max-height:150px}.bbvor img{display:block;width:100%}.bbvor.auf{max-height:none}'+
  '.bbl{border-left:3px solid var(--line-strong);padding:0 0 0 12px;margin:0 0 10px}.bbl.einz{border:0;padding:0}'+
  '.buz-w{flex:1 1 220px}.buz-w select{width:100%;min-height:46px;padding:8px 12px;border:0;border-bottom:1.5px solid var(--line-strong);border-radius:8px 8px 2px 2px;background:var(--field);font:inherit;font-size:16px;color:var(--ink)}.busal{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)}.busal .fld{flex:1 1 220px;margin:0}'+
  '.bul .erow{flex-wrap:wrap}.bul .erow .t{flex:1 1 190px}'}catch(e){}})();

