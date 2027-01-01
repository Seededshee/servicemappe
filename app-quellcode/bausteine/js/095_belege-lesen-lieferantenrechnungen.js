/* ⟪Baustein beleg228⟫ */
/* ===== 2.28: Belege lesen – Lieferantenrechnungen, Quittungen, Bankauszug =====
   Ein Foto oder eine Datei genügt. Was genau lesbar ist, liest die App ohne KI:
   - Schweizer QR-Rechnung (SPC 0200, mit Rechnungsinformationen S1 nach Swico), GiroCode (EPC069-12), Kassenbeleg-Codes aus Deutschland
     (DSFinV-K, «V0;…») und Österreich (RKSV, «_R1-AT…»), Verifactu-Code (Spanien).
   - E-Rechnungen: UBL, CII und FatturaPA als XML oder im PDF eingebettet (ZUGFeRD, Factur-X).
   - PDF mit Text: Datum, Rechnungs-Nr., Total und MWST-Satz, wenn sie eindeutig dastehen.
   - Kassenzettel, Rechnungen auf Papier und eingescannte PDF: Texterkennung auf dem Gerät (ocr230.js).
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
function bbZahl(s){if(typeof s==='number')return isFinite(s)?s:0;if(g3Ist()&&/[.,]\d{3}$/.test(String(s==null?'':s).trim())){s=String(s).replace(/[\s'’\u00a0\u202f]/g,'');var gi=Math.max(s.lastIndexOf('.'),s.lastIndexOf(',')),gn=parseFloat(s.slice(0,gi).replace(/[.,]/g,'')+'.'+s.slice(gi+1));return isFinite(gn)?gn:0}s=String(s==null?'':s).replace(/[\s'’\u00a0\u202f]/g,'');if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');var n=parseFloat(s);return isFinite(n)?n:0}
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
function bbTeile(P){return P.filter(function(x){return Math.abs(x.b)>e4()})}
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
/* Form für Vergleiche: klein, ohne Akzente. Arabische Buchstabenformen und Vokalzeichen, das vorgezogene i im Hindi, Tonzeichen im Thai und
   Lücken zwischen chinesischen, japanischen und thailändischen Zeichen fallen weg: PDF und Texterkennung setzen sie verschieden. */
function bbOhne(s){s=String(s||'');if(!/[^\x00-\x7f]/.test(s))return s.toLowerCase();
  return s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670\u0e47-\u0e4e\u093f\u093c\u0901\u0902\u200b-\u200f\u2060]/g,'').replace(/ı/g,'i').replace(/ł/g,'l').replace(/ø/g,'o').replace(/[đɗ]/g,'d').replace(/ɓ/g,'b').replace(/ƙ/g,'k').replace(/ƴ/g,'y')
  .replace(/[ىی]/g,'ي').replace(/ک/g,'ك').replace(/ة/g,'ه').replace(/าา/g,'า').replace(/([\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff])\s+(?=[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff])/g,'$1')}
/* Text zum Anzeigen: gewöhnliche Zeichen, arabische, indische und thailändische Ziffern als 0–9 */
function bbRein(s){s=String(s||'');if(!/[^\x00-\x7f]/.test(s))return s;
  return s.normalize('NFKC').replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\u0e50-\u0e59]/g,function(c){var k=c.charCodeAt(0);return String(k-(k<0x66a?0x660:k<0x700?0x6f0:k<0x970?0x966:0xe50))}).replace(/[\u200b-\u200f\u202a-\u202e\u2060]/g,'').replace(/\u066b/g,'.').replace(/\u066c/g,',')}
var BB_M={};
function bbMonate(){var la='';try{la=new Intl.Locale('und-'+(settings().land||'CH')).maximize().language}catch(e){}var ks=la+'|'+uiL();if(BB_M[ks])return BB_M[ks];var M={};[la||'de',uiL()||'de','de','fr','it','en','es','nl','pt','pl','hr','sl','cs','sk','sv','nb','da','fi','tr','is','mk','ru','hi','th','ar','fa-u-ca-gregory','af','fil','zu','xh','st','sw','ha','yo','ig','hu','ro'].forEach(function(l){['long','short'].forEach(function(w){try{var f=new Intl.DateTimeFormat(l||'de',{day:'numeric',month:w});
    for(var m=0;m<12;m++)f.formatToParts(new Date(2026,m,15)).forEach(function(p){if(p.type!=='month')return;var k=bbOhne(p.value).replace(/\./g,'');if(k.length>(/[a-z]/.test(k)?2:1)&&!(k in M)&&!/\d/.test(k))M[k]=m+1})}catch(e){}})});return BB_M[ks]=M}
var BB_BU='A-Za-zÀ-žЀ-ӿ\\u0600-\\u06ff\\u0900-\\u097f\\u0e00-\\u0e7f';
var BB_DAT='\\d{4}[-\\/.]\\d{1,2}[-\\/.]\\d{1,2}|1[0-4]\\d[\\/.]\\d{1,2}[\\/.]\\d{1,2}(?![\\d.,\\/])|\\d{1,2}\\s?[.\\/-]\\s?\\d{1,2}\\s?[.\\/-]\\s?(?:2[05]\\d\\d|\\d\\d)|(?:令和\\s?)?\\d{1,4}\\s?年\\s?\\d{1,2}\\s?月\\s?\\d{1,2}(?:\\s?日)?|\\d{1,2}\\.?\\s?(?:de\\s)?['+BB_BU+'][.'+BB_BU+']{1,13},?\\s(?:de\\s|del\\s)?2[05]\\d\\d|[A-Za-zÀ-ž]{3,12}\\.?\\s\\d{1,2}(?:st|nd|rd|th)?,?\\s20\\d\\d',BB_DATRE=_rx('(?\x3c![\\d.])(?:'+BB_DAT+')(?!\\d)');
/* Persischer Kalender (1405/10/03): der Tag, an dem das Gerät dieselben Zahlen schreibt */
function bbPersisch(y,m,d){try{var f=new Intl.DateTimeFormat('en-u-ca-persian-nu-latn',{year:'numeric',month:'numeric',day:'numeric'}),t=new Date(y+621,m+1,d+20,12).getTime();for(var i=-45;i<46;i++){var x=new Date(t+i*864e5),P={};f.formatToParts(x).forEach(function(q){P[q.type]=q.value});if(+P.year===y&&+P.month===m&&+P.day===d)return isoOf(x.getTime())}}catch(e){}return ''}
function bbYmd(y,m,d){y=+y;if(y>2400&&y<2700)y-=543;return y>1300&&y<1500?bbPersisch(y,+m,+d):bbIso(y+'-'+pad2(+m)+'-'+pad2(+d))}
function bbTag(x){x=String(x).trim();var m;if((m=/^(令和)?\s?(\d{1,4})\s?年\D*(\d{1,2})\D+(\d{1,2})/.exec(x))){var y=+m[2];return bbYmd(m[1]?y+2018:y<100?2000+y:y<200?y+1911:y,m[3],m[4])}
  if((m=/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})$/.exec(x)))return bbYmd(m[1],m[2],m[3]);
  if((m=/^(\d{1,2})\D+(\d{1,2})\D+(\d{4}|\d\d)$/.exec(x))){var j=m[3].length===2?2000+ +m[3]:+m[3],hj=+todayISO().slice(0,4);if(m[3].length===2&&j>hj+1&&Math.abs(j-43-hj)<4)j-=43;return bbYmd(j,m[2],m[1])||bbYmd(j,m[1],m[2])}
  if((m=/^(1[0-4]\d)\D+(\d{1,2})\D+(\d{1,2})$/.exec(x)))return Math.abs(+m[1]+1911- +todayISO().slice(0,4))<6?bbYmd(+m[1]+1911,m[2],m[3]):'';
  m=new RegExp('(['+BB_BU+'][.'+BB_BU+']{1,13})').exec(x.replace(/\b(de|del|st|nd|rd|th)\b/g,' ').replace(/(\d)(?:st|nd|rd|th)\b/,'$1'));var k=m&&bbMonate()[bbOhne(m[1]).replace(/\./g,'')],q=/2[05]\d\d/.exec(x),t=/(?:^|\D)(\d{1,2})(?!\d)/.exec(x.replace(/2[05]\d\d/,''));return k&&q&&t?bbYmd(q[0],k,t[1]):''}
function bbDatumIn(s){var m=BB_DATRE.exec(s);return m?bbTag(m[0]):''}
/* Seite → Zeilen: [{y,h,Z:[{t,x0,x1}]}] */
function bbZeilen(items){var L=[];items.forEach(function(t){var s=bbRein(t.str),T=t.transform;if(!s||!s.trim()||Math.abs(T[1])>Math.abs(T[0]))return;var h=Math.hypot(T[2],T[3])||t.height||10,y=T[5],l=null;for(var i=L.length-1;i>=0&&i>L.length-60;i--)if(Math.abs(L[i].y-y)<Math.min(L[i].h,h)*0.4){l=L[i];break}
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
  total:/zu (?:be)?zahlen(?!\s?(?:bis|innert))|zahlbetrag|zahlungsbetrag|rechnungsbetrag|rechnungstotal|gesamt(?:betrag|summe|total)|end(?:betrag|summe)|totalbetrag|total (?:inkl|chf|eur|brutto)|bruttobetrag|amount (?:due|payable)|total (?:due|amount|incl(?!udes)|payable)|balance due|(?:grand|invoice) total|total ttc|montant (?:total|ttc|du\b)|(?:net|total) a payer|totale (?:fattura|documento|da pagare|iva inclusa|ivato|complessivo)|importo (?:totale|da pagare)|totaal(?:bedrag| incl| te betalen)|te betalen|factuurbedrag|total a pagar|importe total|total (?:factura|con iva)|do zaplaty|(?:kwota|razem|wartosc) brutto|genel toplam|odenecek|za placanje|za platiti|sveukupno|za placilo|att betala|totalsumma|a betale|at betale|totalbelop|maksettava|k uhrade|na uhradu|celkova (?:castka|suma)|til greidslu|samtals|ご?請求金額|合計|应付金额|合计|總計|总计|ยอดรวมทั้งสิ้น|المبلغ المستحق|الإجمالي|قابل پرداخت|جمع کل/,
  summe:/\b(?:total|totale|totaal|summe|betrag|summa|ukupno|skupaj|razem|celkem|spolu|toplam|totalt|yhteensa|i alt)\b/,
  nicht:/zwischen|sub-?tot|sous-tot|subtot|\bnetto|\bnet\b(?! a payer)|exkl|excl|\bht\b|hors tax|imponibile|mezisoucet|medzisucet|ara toplam|ohne mwst|vor mwst|zzgl|rabatt|discount|skonto|bereits|anzahlung|deposit|acompte|acconto|veroton|bez (?:dph|pdv|ddv)|uten mva|exkl|bez vat|poids|gewicht|menge|quantity/};
/* 2.30: dieselben Stichwörter in den übrigen Sprachen der App, dazu, was auf Kassenzetteln steht. Was die App selbst auf ihre Rechnungen schreibt, kommt aus
   ihren Wörterbüchern dazu (BB_DOK): So liest sie die Rechnung eines Partners, der auch mit dieser App arbeitet, in jeder Sprache. */
var BB_MEHR={
  datum:'дата счёта|дата выставления|дата документа|датум на фактура|датум на фактурата|датум на издавање|बिल तिथि|बिल दिनांक|बिल की तारीख|चालान दिनांक|इनवॉइस दिनांक|วันที่ออกใบแจ้งหนี้|วันที่ใบแจ้งหนี้|發票日期|開立日期|請求書発行日|領収日|تاريخ الإصدار|تاریخ صدور|faktuurdatum|petsa ng invoice',
  tag:'дата|датум|تاريخ|التاريخ|تاریخ|दिनांक|तारीख|तिथि|วันที่|日付|日期|取引日|petsa|umhla|letsatsi|tarih|dags',
  fael:'оплатить до|срок оплаты|к оплате до|оплата до|срок платежа|платливо до|рок на плаќање|доспева|देय तिथि|भुगतान की अंतिम तिथि|नियत तिथि|กำหนดชำระ|ครบกำหนดชำระ|วันครบกำหนด|付款期限|繳費期限|お支払期限|お支払期日|支払期日|مستحق الدفع حتى|يستحق في|مهلت پرداخت|تاریخ سررسید|betaalbaar voor|betaal voor|bayaran bago|takdang petsa',
  nr:'счёт №|счёт на оплату №|счёт-фактура №|чек №|кассовый чек №|квитанция №|накладная №|номер счёта|№ счёта|фактура бр|фактура број|број на фактура|бр. на фактура|сметка бр|बिल सं|बिल संख्या|बिल नं|चालान सं|चालान संख्या|रसीद सं|रसीद संख्या|रसीद नं|इनवॉइस सं|इनवॉइस संख्या|เลขที่ใบแจ้งหนี้|เลขที่ใบเสร็จ|เลขที่ใบกำกับภาษี|เลขที่|發票號碼|收據編號|單號|領収書番号|請求番号|伝票番号|فاتورة رقم|إيصال رقم|رقم الإيصال|فاکتور شماره|شماره رسید|faktuurnommer|faktuur nr|faktuur no|fiş no|belge no|bon nr|bon-nr|bon no|bon|beleg-nr|beleg nr|beleg|kassenbon nr|ticket no|ticket nr|ticket|slip no|doc. n|scontrino n|paragon nr|nr paragonu|číslo dokladu|doklad č|účtenka č|kvitto nr|kvittering nr|kuitti nro|bilagsnr',
  titel:'счёт|счёт-фактура|счёт на оплату|чек|кассовый чек|квитанция|фактура|сметка|фискална сметка|बिल|रसीद|चालान|इनवॉइस|कर चालान|ใบแจ้งหนี้|ใบเสร็จรับเงิน|ใบกำกับภาษี|發票|收據|請求書|領収書|領収証|فاتورة|إيصال|فاکتور|رسید|tax invoice|sales invoice|faktuur|paragon|účtenka|kvitto|kvittering|kuitti|fiş|scontrino|documento commerciale|factura simplificada|ticket de caisse',
  total:'итого к оплате|всего к оплате|к оплате|сумма к оплате|итого с ндс|вкупен промет|вкупно за плаќање|за плаќање|вкупен износ|за наплата|المبلغ الإجمالي|المبلغ المستحق|المجموع الكلي|الصافي للدفع|مبلغ کل|कुल राशि|कुल योग|कुल देय|देय राशि|शुद्ध देय|ยอดรวมทั้งสิ้น|รวมทั้งสิ้น|จำนวนเงินรวม|ยอดสุทธิ|ยอดชำระ|應付金額|總金額|お買上計|お買上合計|ご請求額|総合計|税込合計|お支払額|領収金額|total to pay|suma do zapłaty|celkem k úhradě|totaal verskuldig|bedrag verskuldig|kabuuang halaga|kabuuang bayad|loppusumma|ödenecek tutar',
  summe:'итог|итого|всего|вкупно|се вкупно|الإجمالي|المجموع|مجموع|جمع|कुल|योग|ยอดรวม|รวมเงิน|รวม|合計|總計|总计|合计|suma|celkom|gesamt|samtals|kabuuan|toplam|totaal|loppusumma|maksu',
  nicht:'подытог|промежуточный итог|без ндс|скидка|аванс|меѓузбир|без ддв|попуст|小計|小计|含稅|税抜|內稅|ยอดรวมย่อย|ส่วนลด|المجموع الفرعي|خصم|جمع جزئی|تخفیف|उप-योग|उप योग|छूट|मात्रा|nettopreis|kabuuang bahagi|välisumma|delsumma|millisamtala|vmesni|međuzbroj|subtotaal|toplam kdv|topkdv|puntos|punkte|points|ersparnis|gespart|you saved'};
/* Mehrwertsteuer, Bargeld und Karte: diese Zeilen sind nicht das Total, helfen aber beim Prüfen und bei der Zahlungsart */
var BB_STEUER=_rx("(?\x3c![\\p{L}])(?:mwst|m\\.w\\.st|mehrwertsteuer|ust|vat|gst|sst|hst|sales tax|tax|tva|iva|i\\.v\\.a|btw|ptu|vat a|moms|mva|alv|vsk|dph|ddv|pdv|kdv|ндс|ддв)(?![\\p{L}])|消費税|內稅|内税|營業稅|稅額|税額|税额|ภาษี|الضريبه|ضريبه|ماليات|जीएसटी|कर राश","u");
var BB_INKL=_rx("inkl|incl|ttc|brutto|a payer|dahil|(?\x3c!\\p{L})(?:с ндс|со ддв|включая|вкл)|税込|含稅|รวมภาษี|شامل|सहत","u");
var BB_BAR=_rx("(?\x3c!\\p{L})(?:gegeben|bar|barzahlung|cash|tendered|especes|contanti|efectivo|gotowka|hotovost|hotove|gotovina|nakit|kontant|kateinen|contant|kontanter|наличн\\p{L}*|получено|готовина|dinheiro|kontant|ukheshi|नकद)(?!\\p{L})|現金|现金|お預|เงินสด|รับเงิน|نقد|المدفوع","u");
var BB_RUECK=_rx("(?\x3c!\\p{L})(?:ruckgeld|zuruck|wechselgeld|change|rendu|rendre|resto|cambio|reszta|vratit|vraceno|vydavok|povrat|vracilo|para ustu|vaxel|tillbaka|vekslepenger|takaisin|wisselgeld|сдача|кусур)(?!\\p{L})|お釣|おつり|找零|เงินทอน|الباقي|वापस","u");
var BB_KARTE=_rx("(?\x3c!\\p{L})(?:karte|kartenzahlung|ec-cash|girocard|debit|credit|kredit\\p{L}*|visa|mastercard|maestro|twint|card|carte|cb|carta|bancomat|elettronico|tarjeta|karta|karty|kartou|kartica|kart|kort|kortti|pin|безналичн\\p{L}*|карт\\p{L}*|картичка|v pay|contactless|kontaktlos)(?!\\p{L})|クレシ\\u3099?ット|信用卡|บัตร|بطاقه|कार्ड","u");
var BB_DOK={datum:['Rechnungsdatum'],tag:['Datum'],fael:['Zahlbar bis','Fällig am'],nr:['Rechnungs-Nr.'],titel:['Rechnung','Quittung'],total:['Rechnungsbetrag'],summe:['Total'],nicht:['Rabatt','Anzahlung','Nettopreis Geräte und Material']};
var BB_RX={};
function bbDokW(k){var W=[];Object.keys(DOC_I18N).forEach(function(l){(BB_DOK[k]||[]).forEach(function(d){[(DOC_I18N[l]||{})[d],((typeof UI_I18N!=='undefined'&&UI_I18N[l])||{})[d]].forEach(function(t){if(typeof t==='string'&&t.length>2&&t.length<40)W.push(t)})})});return W}
function bbRxAus(W,anf){var h={},o={o:[],b:[]},eng=[];W.forEach(function(w){w=bbOhne(w).replace(/\s+/g,' ').replace(/[.:\s]+$/,'').trim();if(w.length<2||h[w])return;h[w]=1;var q=w.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&').replace(/ /g,'\\s?');eng.push(q.replace(/\\s\?/g,''));(/[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff]/.test(w)?o.o:o.b).push(q)});
  function l(a,b){return b.length-a.length}o.o.sort(l);o.b.sort(l);eng.sort(l);var T=[];if(o.b.length)T.push('(?\x3c![\\p{L}\\p{N}])(?:'+o.b.join('|')+')(?![\\p{L}])');if(o.o.length)T.push('(?:'+o.o.join('|')+')');var v=anf?'^[^\\p{L}\\p{N}]*':'';
  return {re:_rx(v+'(?:'+T.join('|')+')','u'),eng:new RegExp(v+'(?:'+eng.join('|')+')','u')}}
/* Suche mit beiden Mustern; es gilt der frühere, bei Gleichstand der längere Treffer */
function bbF(k){if(BB_RX[k])return BB_RX[k];var W=(BB_MEHR[k]||'').split('|').concat(bbDokW(k));
  var a=BB_FELD[k],b=bbRxAus(W,k==='tag'||k==='titel'),ae=new RegExp(a.source.replace(/\\s\??| |\\b/g,''));function zwei(x,y){return {exec:function(t){var m=x.exec(t),n=y.exec(t);return !m?n:!n?m:n.index<m.index||(n.index===m.index&&n[0].length>m[0].length)?n:m},test:function(t){return x.test(t)||y.test(t)}}}
  var o=zwei(a,b.re);o.eng=zwei(ae,b.eng);return BB_RX[k]=o}
/* Texterkennung verwechselt i, l und 1, o und 0, c und e («inki. MWST», «Totai»). Damit die Stichwörter trotzdem passen, bekommen Wörter, die nur so abweichen
   (oder in langen Wörtern einen Buchstaben falsch haben), ihre richtige Form. Das gilt nur für den Vergleich, nicht für den Text, der angezeigt wird. */
var BB_HEIL='rechnung rechnungsdatum rechnungsnummer rechnungsbetrag rechnungstotal belegdatum datum zahlbar fallig falligkeit innert innerhalb tagen total totalbetrag summe gesamtbetrag gesamtsumme gesamt endbetrag betrag bruttobetrag brutto netto inkl exkl incl excl mwst mehrwertsteuer steuer zwischensumme zwischentotal rabatt rundung gegeben ruckgeld karte kartenzahlung quittung beleg kasse anzahlung skonto zahlen mastercard maestro kontaktlos debit '+
  'facture date echeance paiement payer montant especes rendu carte jours sous numero recu remise emission reglement fattura totale complessivo contanti resto importo pagare pagamento scadenza scontrino documento subtotale giorni entro bancomat elettronico factura fecha vencimiento importe efectivo cambio entregado tarjeta pagar dias base invoice due amount subtotal cash change card receipt number payable balance payment discount within days included tendered '+
  'factuur factuurdatum vervaldatum totaal betalen contant wisselgeld subtotaal dagen korting faktura faktury razem suma gotowka reszta karta zaplaty platnosci termin wystawienia rachunek paragon sprzedazy celkem celkom hotove hotovost vratit splatnost splatnosti uhrade vystaveni datumu skupaj ukupno sveukupno racun gotovina placilo placanje kartica povrat vracilo zapadlosti dospijeca '+
  'totalt totalsumma summa kontant kort moms kvitto kvittering fakturadatum forfallodatum forfallsdato betala betale yhteensa loppusumma kateinen kortti lasku erapaiva laskun samtals reikningur gjalddagi greidsla toplam genel nakit kart fatura tarih tarihi odenecek kabuuan kabuuang halaga bayad resibo petsa kontant kwitansie bedrag verskuldig'.replace(/ {2,}/g,' ');
var BB_HKURZ='total totale totalt totaal toplam gesamt brutto rechnung facture fattura factura invoice quittung betrag zahlbar'.split(' '),BB_HW=null;
function bbSkelett(w){return w.replace(/rn/g,'m').replace(/[i1|!jt]/g,'l').replace(/[0q]/g,'o').replace(/e/g,'c').replace(/v/g,'u').replace(/5/g,'s').replace(/8/g,'b')}
function bbHeil(n){if(!BB_HW){BB_HW={w:{},s:{},l:[]};BB_HEIL.split(' ').concat(Object.keys(BB_MEHR).reduce(function(a,k){return a.concat(bbOhne(BB_MEHR[k]+'|'+bbDokW(k).join('|')).split(/[|\s.№-]+/))},[])).forEach(function(w){if(w.length<4||BB_HW.w[w]||!/^[a-zа-яѓѕјљњќџ]+$/.test(w))return;BB_HW.w[w]=1;var k=bbSkelett(w);BB_HW.s[k]=BB_HW.s[k]===undefined?w:'';if(w.length>6)BB_HW.l.push(w)})}
  return n.replace(/[a-zа-яѓѕјљњќџ][a-zа-яѓѕјљњќџ0-9|!]{3,}/g,function(w){if(BB_HW.w[w])return w;var k=BB_HW.s[bbSkelett(w)];if(k)return k;if(w.length>4&&w.length<9)for(var i=0;i<BB_HKURZ.length;i++)if(bbAbstand(BB_HKURZ[i],w,1)<2)return BB_HKURZ[i];if(w.length<7||w.length>22)return w;var mx=w.length<9?1:2,b='',bd=9;BB_HW.l.forEach(function(x){if(bd<2)return;var d=bbAbstand(x,w,mx);if(d<=mx&&d<bd){bd=d;b=x}});return b||w})}
/* Die Vergleichsform ist oft kürzer als der Text (Vokalzeichen fallen weg) oder länger (ビ wird zu ヒ und Zeichen). bbNach: das Ende des Textes, dessen Vergleichsform n Zeichen hat; bbVor: der Anfang */
function bbNach(t,n){if(n<=0)return '';var k=Math.max(0,t.length-n);if(/[^\x00-\x7f]/.test(t)){while(k<t.length&&bbOhne(t.slice(k)).length>n)k++;while(k>0&&bbOhne(t.slice(k-1)).length<=n)k--}return t.slice(k).replace(/^\p{M}+/u,'')}
function bbVor(t,n){var k=Math.min(t.length,n);if(/[^\x00-\x7f]/.test(t)){while(k>0&&bbOhne(t.slice(0,k)).length>n)k--;while(k<t.length&&bbOhne(t.slice(0,k+1)).length<=n)k++}return t.slice(0,k)}
/* Wert zum Stichwort: im selben Feld, daneben (bei arabischer Schrift links) oder darunter in derselben Spalte */
function bbWert(L,re,nimm,unten){for(var i=0;i<L.length;i++)for(var j=0;j<L[i].Z.length;j++){var z=L[i].Z[j],m=(z.eng?re.eng:re).exec(z.n),v,k;if(!m||z.t.length>90)continue;var ar=/[\u0600-\u06ff]/.test(z.t);if((v=nimm(bbNach(z.t,z.n.length-m.index-m[0].length))))return v;if(ar&&m.index&&(v=nimm(bbVor(z.t,m.index))))return v;
    for(k=j+1;k<L[i].Z.length&&k<=j+2;k++){if((v=nimm(L[i].Z[k].t)))return v;if(L[i].Z[k].t.length>2)break}if(ar&&j>0&&(v=nimm(L[i].Z[j-1].t)))return v;if(unten===false)continue;
    for(k=i+1;k<L.length&&k<=i+2&&L[i].y-L[k].y<3.6*L[i].h;k++){var c=L[k].Z.filter(function(q){return Math.abs(q.x0-z.x0)<4||Math.abs(q.x1-z.x1)<4||(q.x0<z.x1&&q.x1>z.x0)})[0];if(c&&(v=nimm(c.t)))return v}}return ''}
function bbVorn(t){return String(t).replace(/^[\s:.,;|°º#№–-]+/,'').replace(/^(?:nr|no|n|бр|सं|नं)\.?\s?[:°]?\s?(?=[A-Z0-9])/i,'').replace(/^(?:vom|du|del|dal|of|van|le|il|den|der|am|dne|on|the|bis|zum|until|by)\s+/i,'').replace(/^(?:mo|di|mi|do|fr|sa|so|mon|tue|wed|thu|fri|sat|sun)[a-z]*[.,]\s*/i,'')}
function bbNimmTag(t){t=bbVorn(t);var m=new RegExp('^(?:'+BB_DAT+')(?!\\d)').exec(t);return m?bbTag(m[0]):''}
/* «RE 2026-12» ja, «Zeile 1» nein: Vor einem Abstand stehen nur Grossbuchstaben */
function bbNimmNr(t){var m=/^((?:[A-Z]{1,5}[ -]|[A-Za-z]{1,5}-?)?[A-Za-z0-9][A-Za-z0-9\/._-]{0,28})/.exec(bbVorn(t)),x=m?m[1].replace(/[.\-\/_]+$/,''):'';if(!/\d/.test(x)){m=/^([A-Za-z0-9\/._-]*\d[A-Za-z0-9\/._-]*)/.exec(bbVorn(t));x=m?m[1].replace(/[.\-\/_]+$/,''):''}return x&&!bbTag(x)&&!/^\d$|^\d{1,6}[.,]\d\d$/.test(x)?x:''}
var BB_GANZ=false;   /* Yen, Taiwan-Dollar: Beträge ohne Rappen */
function bbBetraege(t){t=String(t).replace(/%\s?\d{1,2}(?:[.,]\d)?(?=\s)/g,' ').replace(_rx("(?\x3c![\\d.,])\\d{7,}(?![\\d.,])","g"),' ');var ganz=BB_GANZ||/^(JPY|ISK|KRW|XOF|XAF|CLP|HUF)$/.test(bbCur()),re=G3[bbCur()]===1&&!BB_GANZ?_rx("(?\x3c![\\d.,\\/])-?\\d{1,3}(?:[.,' ’\\u00a0\\u202f]\\d{3})*[.,]\\d{3}(?![\\d%]|\\s?%|[.,\\/]\\d)|(?\x3c![\\d.,\\/])-?\\d+[.,]\\d{2,3}(?![\\d%]|\\s?%|[.,\\/]\\d)","g"):ganz?_rx("(?\x3c![\\d.,\\/-])-?\\d{1,3}(?:[.,' ’\\u00a0\\u202f]\\d{3})+(?![\\d%])|(?\x3c![\\d.,\\/-])-?\\d+(?:[.,]\\d\\d)?(?![\\d%.,\\/])","g"):_rx("(?\x3c![\\d.,\\/])-?\\d{1,3}(?:[.,' ’\\u00a0\\u202f]\\d{3})*[.,]\\d\\d(?![\\d%]|\\s?%|[.,\\/]\\d)|(?\x3c![\\d.,\\/])-?\\d+[.,]\\d\\d(?![\\d%]|\\s?%|[.,\\/]\\d)","g"),o=[],m;
  while((m=re.exec(t)))o.push(ganz&&!/[.,]\d\d$/.test(m[0])?+m[0].replace(/[^\d-]/g,''):bbZahl(m[0]));return o}
function bbSkonto(t){var m=/(\d{1,2}(?:[.,]\d)?)\s?%\s?(?:skonto|escompte|sconto|cash discount|discount|korting|descuento|skonta|kassarabatt)|(?:skonto|escompte|sconto|korting)\s?(?:von\s|de\s)?(\d{1,2}(?:[.,]\d)?)\s?%/.exec(t),d=/(\d{1,3})\s?(?:tage|days|jours|giorni|dagen|dias|dage|dager|dagar)/.exec(t);return m&&d?{p:bbZahl(m[1]||m[2]),t:+d[1]}:null}
/* Lieferant: ein Feld mit Rechtsform, das nicht die eigene Firma und keine Bank ist */
/* Firmen in anderen Schriften: Rechtsform vorn oder hinten */
var BB_RECHT2=/株式会社|有限会社|合同会社|有限公司|商行|企業社|จำกัด|จํากัด|หจก|บริษัท|(?:^|\s)(?:شركة|مؤسسة|محلات|مكتب|شرکت|فروشگاه)\s|(?:^|[\s,])(?:ООО|ОАО|ПАО|ЗАО|АО|ИП|ДООЕЛ|ДОО|ТП|АД)(?=[\s«"„,]|$)|प्रा\.?\s?लि|लिमिटेड|एंड संस|एंड कंपनी|\bsp\.?\s?z\s?[o0][.o0\s]*$/i;
var BB_RECHT=/(?:^|[\s,])(?:AG|GmbH(?: & Co\.? KG)?|SA|SAS|SASU|EURL|S\.A\.(?:S\.)?|S[àa]rl|SARL|S\.à r\.l\.|S\.?r\.?l\.?s?|S\.?p\.?A\.?|S\.?n\.?c\.?|Ltd\.? Şti\.?|Ltd\.?|Limited|PLC|LLC|Inc\.?|B\.?V\.?|N\.?V\.?|KG|OHG|e\.\s?K\.|e\.\s?U\.|Genossenschaft|Stiftung|Oy|Oyj|AB|AS|ASA|A\/S|ApS|ehf\.?|hf\.?|d\.\s?o\.\s?o\.|d\.\s?d\.|s\.\s?r\.\s?o\.|a\.\s?s\.|Sp\. z o\.\s?o\.|S\.?L\.?U?\.?|Lda\.?|A\.Ş\.|株式会社|有限公司|\(Pty\) Ltd)(?=$|[\s,.;])/;
function bbEigen(){var s=settings();return [s.firma,Auth.user&&Auth.user.name].map(bbNorm).filter(function(x){return x.length>2})}
var BB_ADR=_rx("(?\x3c!\\d)\\d{4,6}[A-Z]{0,2}\\s+\\p{L}{3}|(?:stra(?:ss|ß)e|str\\.|gasse|weg|platz|straat|gatan|vägen|veien|katu|street|road|\\bst\\.|\\brd\\.?|avenue|\\bave\\.?|\\brue\\b|route de|\\bvia\\b|viale|corso|piazza|calle|avda|plaza de|\\bul\\.|ulica|cad\\.|sok\\.|улица|ул\\.|бул\\.|شارع|मार्ग|ถนน)[^\\d]{0,24}\\d|^\\d{1,4}[a-z]?,?\\s(?:rue|avenue|bd|boulevard|route|chemin|\\p{Lu}\\p{L}+ (?:street|road|st|rd|ave|lane))|\\b(?:tel|fax)\\b|www\\.|@|https?:|^\\d+\\s?(?:ถนน|ซอย)|^[^\\p{L}]*(?:شارع|ул\\.)","iu");
function bbFirma(L,foto){var E=bbEigen(),bank='',i,j,k;function eigen(n){return E.some(function(e){return e.indexOf(n)>=0||n.indexOf(e)>=0})}
  for(i=0;i<L.length;i++){var Z=foto?[{t:L[i].t.replace(/\s+/g,' ')}]:L[i].Z;for(j=0;j<Z.length;j++){var T=Z[j].t.split(/\s[·|•–-]\s|[|·•]|,\s/);for(k=0;k<T.length;k++){var t=T[k].trim().replace(/^[0O]{3}(?=\s?[«"„])/,'ООО'),m=BB_RECHT.exec(t),m2=!m&&BB_RECHT2.exec(t);if((!m&&!m2)||t.length>70||(m&&m.index<2))continue;
      if(m)t=t.slice(0,m.index+m[0].length);t=t.replace(/^(?:von|from|absender|lieferant|verkäufer|seller|vendor|supplier|fournisseur|fornitore|поставщик|продавец|исполнитель)\s*:?\s+/i,'').replace(/^[^\p{L}\p{N}«"„]+/u,'').replace(/\bz\s?[0oO][.,\s]*[0oO][0oO.,]*$/,'z o.o.').trim();var n=bbNorm(t);
      if(n.length<2||eigen(n)||/[:№]/.test(t))continue;if(/bank|sparkasse|raiffeisen|postfinance|\bubs\b|banque|banca|credit suisse|crédit|банк|銀行|银行|ธนาคาร|بنك|بانک/i.test(t)){bank=bank||t;continue}return t}}}
  /* Kassenzettel ohne Rechtsform: der Name steht oben, meist am grössten. Eine Adresse ist kein Name: lieber leer lassen */
  if(foto){for(i=0;i<L.length&&i<6;i++)if(/\d[.,]\d\d(?!\d)/.test(L[i].t)&&!bbDatumIn(L[i].t))break;var K=L.slice(0,Math.min(i,5)).filter(function(l){var t=l.t.replace(/\s+/g,' ').trim(),b=(t.match(/\p{L}/gu)||[]).length;return b>2&&b>t.length*0.55&&t.length<46&&!['titel','tag','total','summe'].some(function(k){return bbF(k).test(l.n)})&&!BB_STEUER.test(l.n)&&!/^\W*[A-Z]{3}\W*$/.test(t)&&!BB_ADR.test(t)&&!eigen(bbNorm(t))});
    var g=K.slice().sort(function(a,b){return b.h-a.h})[0];if(g)return (g.h>K[0].h*1.12?g:K[0]).t.replace(/\s+/g,' ').replace(/^[^\p{L}\p{N}«"„]+|[^\p{L}\p{N}»".)]+$/gu,'').trim()}return ''}
function bbUid(t){var s=settings(),eig=bbOhne([s.uid,fpaPiva(),vfNif()].join(' ')).replace(/[^a-z0-9]/g,''),re=/\b(CHE[- ]?\d{3}[. ]?\d{3}[. ]?\d{3}|ATU ?\d{8}|DE ?\d{9}|FR ?[A-Z0-9]{2} ?\d{3} ?\d{3} ?\d{3}|IT ?\d{11}|ES ?[A-Z0-9]\d{7}[A-Z0-9]|NL ?\d{9} ?B\d\d|BE ?0?\d{3}[. ]?\d{3}[. ]?\d{3}|LU ?\d{8}|PL ?\d{10}|CZ ?\d{8,10}|SK ?\d{10}|SI ?\d{8}|HR ?\d{11}|SE ?\d{12}|DK ?\d{8}|FI ?\d{8}|GB ?\d{3} ?\d{4} ?\d{2})\b/g,m;
  while((m=re.exec(t))){var x=m[1].replace(/[^A-Z0-9]/g,'');if(eig.indexOf(x.toLowerCase())<0&&!/ihre|kunde|votre|client|your|customer|cliente|\buw\b|klant|nabyw|kupac|alici|kund|asiaka/.test(bbOhne(t.slice(Math.max(0,m.index-26),m.index))))return x}return ''}
function bbIbanIn(t){var e=bbOhne(settings().iban).replace(/\s/g,''),re=/\b([A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?)\b/g,m;while((m=re.exec(t))){var x=m[1].replace(/ /g,'');for(var n=x.length;n>=15;n--){var y=x.slice(0,n);if(QRB.ibanAny(y)){if(y.toLowerCase()!==e)return y;break}}}
  /* Texterkennung: S statt 5, O statt 0. Es gilt nur, was mit der Prüfzahl aufgeht */
  re=/\b((?:CH|LI|DE|AT|IT|ES|NL|PL)[ \dOSIBZG]{16,34})/g;while((m=re.exec(t))){var c=m[1].slice(0,2)+m[1].slice(2).replace(/ /g,'').replace(/O/g,'0').replace(/S/g,'5').replace(/I/g,'1').replace(/B/g,'8').replace(/Z/g,'2').replace(/G/g,'6'),lg=({CH:21,LI:21,DE:22,AT:20,ES:24,PL:28})[c.slice(0,2)];if(lg&&c.length>=lg){c=c.slice(0,lg);if(QRB.ibanAny(c)&&c.toLowerCase()!==e)return c}}
  return ''}
function bbAlleSaetze(){var o={};bilMwSaetze().concat(landCH()?[7.7,2.5,3.7]:[],mwSaetze()).forEach(function(s){if(s>0)o[s]=+s});return Object.keys(o).map(function(k){return o[k]})}
function bbSaetzeIn(l,A){var o=(l.t.match(/[\u0600-\u06ff]/.test(l.t)?/\d{1,2}(?:[.,]\d{1,2})?(?=\s?%)|%[\s:.]{0,3}\d{1,2}(?:[.,]\d)?/g:/\d{1,2}(?:[.,]\d{1,2})?(?=\s?%)|%\s?\d{1,2}(?:[.,]\d)?/g)||[]).map(function(p){return bbZahl(p.replace(/^[%\s:.]+|[%\s]+$/g,''))}).filter(function(p){return p>0&&p<30});
  if(!o.length&&BB_STEUER.test(l.n))A.forEach(function(s){if(new RegExp('(^|[^\\d.,])'+String(s).replace('.','[.,]')+(s%1?'0?':'[.,]00?')+'(?![\\d.,]\\d|\\d)').test(l.t))o.push(s)});return o}
/* MWST je Satz: Netto und Steuer (oder Brutto und Steuer) müssen zusammenpassen. In Tabellen steht der Satz oft ohne Prozentzeichen («1  2.60  7.85  0.20»):
   Das zählt nur nahe bei einer Zeile mit «MWST» und mit zwei Beträgen */
function bbSteuern(L){var S={},alle={};bbAlleSaetze().forEach(function(s){alle[s]=1});
  var st=L.map(function(l){return BB_STEUER.test(l.n)}),nah=function(q){for(var i=Math.max(0,q-5);i<=q;i++)if(st[i])return true;return false};
  Object.keys(alle).forEach(function(s){var rz=new RegExp('(^|\\s)'+(s.indexOf('.')<0?s+'[.,]00?':s.replace('.','[.,]')+'0?')+'(?=\\s)'),re=new RegExp('(^|[^\\d.,])'+String(s).replace('.','[.,]?')+(s.indexOf('.')<0?'(?:[.,]0{1,2})?':'0?')+'\\s?%|%[\\s:.]{0,3}'+String(s).replace('.','[.,]')+'(?![\\d.,]\\d|\\d)');L.forEach(function(l,q){var A,i,j;if(re.test(l.t))A=bbBetraege(l.t);else if(nah(q)&&rz.test(l.t)){A=bbBetraege(l.t);i=A.indexOf(+s);if(i>=0)A.splice(i,1);if(A.length<2&&!(st[q]&&A.length))return}else return;var x=S[s]||(S[s]={mw:+s,b:0,K:[]});
      for(i=0;i<A.length;i++)for(j=0;j<A.length;j++){if(i===j||!(A[j]>0)||!(A[i]>A[j]))continue;[Math.abs(A[j]-A[i]*s/100)<=0.03?r2(A[i]+A[j]):0,Math.abs(A[j]-A[i]*s/(100+ +s))<=0.03?A[i]:0].forEach(function(br,n){if(!br)return;if(x.K.indexOf(br)<0)x.K.push(br);if(br>x.b&&!(n&&x.b))x.b=br})}
      if(A.length===1&&A[0]>0)x.st=Math.max(x.st||0,A[0])})});return Object.keys(S).map(function(k){return S[k]}).sort(function(a,b){return b.b-a.b})}
/* Kleine Beträge gehen als Netto und als Brutto auf (5.40 und 0.14 bei 2,6 %): Es gilt, was zusammen das Total ergibt */
function bbPasst(S,T){var best=null;S=S.filter(function(x){return x.K.length}).slice(0,4);if(!S.length||!T)return null;(function geh(i,su,W,n){if(i===S.length){var d=Math.abs(su-T);if(n&&d<=0.06&&(!best||n>best.n||(n===best.n&&d<best.d)))best={n:n,d:d,W:W.slice()};return}S[i].K.slice(0,4).concat(0).forEach(function(k){W.push(k);geh(i+1,r2(su+k),W,n+(k?1:0));W.pop()})})(0,0,[],0);
  return best&&S.map(function(x,i){return {b:best.W[i],mw:x.mw}}).filter(function(x){return x.b})}
/* foto: der Text kommt aus der Texterkennung. Dann zählen auch Kassenzettel-Regeln: Datum irgendwo, Total über Gegeben und Rückgeld, Lesefehler beim Währungszeichen */
function buTextLesen(L,foto){var o=bbLeer(),all=L.map(function(l){return l.t}).join('\n'),i,w=[],w2=[],m,alle=[],AS=bbAlleSaetze();
  if(foto)L.forEach(function(l){l.n=bbHeil(l.n);l.Z.forEach(function(z){z.n=bbHeil(z.n)})});
  BB_GANZ=/[¥円圓]|nt\$/i.test(all)||(all.match(/[\u3040-\u30ff\u3400-\u9fff]/g)||[]).length>8;try{
  var F={};['datum','tag','fael','nr','titel','total','summe','nicht'].forEach(function(k){F[k]=bbF(k)});
  o.datum=bbWert(L,F.datum,bbNimmTag)||bbWert(L,F.tag,bbNimmTag);o.fael=bbWert(L,F.fael,bbNimmTag);
  if(!o.datum)for(i=0;i<L.length&&!o.datum;i++)L[i].Z.forEach(function(z){if(!o.datum&&z.t.length<46&&(m=/^\D{0,28}?[\s,]/.exec(z.t))&&(m=BB_DATRE.exec(z.t))&&m.index+m[0].length>=z.t.length-1)o.datum=bbTag(m[0])});
  /* sonst das erste Datum, das für einen Beleg in Frage kommt, zuerst eines mit Uhrzeit daneben */
  if(!o.datum){var heute=todayISO(),frueh=buTagPlus(heute,-1100),spaet=buTagPlus(heute,3);[/\d{1,2}[:.]\d\d(?!\d)/,null].forEach(function(uhr){for(i=0;i<L.length&&!o.datum;i++){var x=L[i].t,g=new RegExp(BB_DATRE.source,'g');while((m=g.exec(x))&&!o.datum){var d=bbTag(m[0]);if(d&&d>=frueh&&d<=spaet&&d!==o.fael&&(!uhr||uhr.test(x.replace(m[0],' '))))o.datum=d}}})}
  o.nr=bbWert(L,F.nr,bbNimmNr)||bbWert(L.map(function(l){return {y:l.y,h:l.h,Z:l.Z.filter(function(z){return z.t.length<=60})}}),F.titel,bbNimmNr,false);
  L.forEach(function(l,q){l.B=/\d/.test(l.t)?bbBetraege(l.t).filter(function(x){return x}):[];l.B.forEach(function(b){alle.push(b)})});
  L.forEach(function(l,q){if(!l.B.length)return;var inkl=BB_INKL.test(l.n);if(F.nicht.test(l.n)&&!/inkl|incl|ttc|brutto|a payer/.test(l.n))return;
    var s=F.total.test(l.n)||(l.eng&&F.total.eng.test(l.n)),t=F.summe.test(l.n)||(l.eng&&F.summe.eng.test(l.n));if(!s&&!t)return;if(BB_STEUER.test(l.n)&&!inkl)return;var x=l.B[l.B.length-1];
    /* «The total includes VAT of 8.1 %: CHF 23.98» nennt die Steuer, nicht das Total */
    if(BB_STEUER.test(l.n)){var ps=bbSaetzeIn(l,AS);if(alle.some(function(T){return T>x&&ps.some(function(p){return Math.abs(x-T*p/(100+p))<=0.06||Math.abs(x-T*p/100)<=0.06})})){l.st=true;return}}
    (s?w:w2).push(x);var c=/\b(CHF|EUR|USD|GBP|SEK|NOK|DKK|PLN|CZK|TRY|MKD|ISK|JPY|THB|ZAR|NGN|INR|CNY|TWD|HKD|PHP|RUB)\b|(€|£|¥|₺|₹|₦|฿|₽|\bTL\b|zł|Kč)/.exec(l.t);if(c&&!o.cur)o.cur=c[1]||{'TL':'TRY','zł':'PLN','Kč':'CZK','€':'EUR','£':'GBP','₺':'TRY','₹':'INR','₦':'NGN','฿':'THB','¥':'JPY','₽':'RUB'}[c[2]]});
  if(!w.length){var u=bbWert(L.filter(function(l){return !l.st}),F.total,function(t){var b=bbBetraege(t.slice(0,30));return b.length?b[0]:0});if(u)w.push(u)}
  o.betrag=w.length?Math.max.apply(null,w):(w2.length?Math.max.apply(null,w2):0);
  if(foto){var pr=bbPruefen(o.betrag,L,alle);o.betrag=pr.b;o.sicher=pr.n}
  var S=bbSteuern(L),gut=bbPasst(S,o.betrag)||S.filter(function(x){return x.b>0}),sm=r2(gut.reduce(function(a,x){return a+x.b},0));
  if(gut.length&&o.betrag&&Math.abs(sm-o.betrag)<=0.06){gut[0].b=r2(gut[0].b+o.betrag-sm);o.L=gut.map(function(x){return {b:x.b,mw:x.mw}});o.mw=gut.length===1?gut[0].mw:null}
  else if(foto&&gut.length&&o.betrag&&sm<o.betrag*0.97)o.L=gut.map(function(x){return {b:x.b,mw:x.mw}}).concat([{b:r2(o.betrag-sm),mw:null}]);
  else if(S.length===1&&(!S[0].st||!o.betrag||Math.abs(S[0].st-o.betrag*S[0].mw/(100+S[0].mw))<=0.06||S[0].b))o.mw=S[0].mw;
  if(o.datum){var tg=/(?:innert|innerhalb(?: von)?|binnen|within|sous|paiement a|a|entro|en un plazo de|w ciagu|inom|innen|viimeistaan|в течение|binne)\s?(\d{1,3})\s?(?:tage|days|jours|giorni|dagen|dias|dni|dagar|dager|paivan|дн|дней|dae)|(\d{1,3})\s?(?:tage|days|jours|giorni|dagen|dias|dagar|dager)n?\s?(?:rein\s)?(?:netto|net|nets|neto)|(?:zahlungsfrist|zahlungsziel|payment terms?)\D{0,12}(\d{1,3})\s?(?:tage|days)/;
    L.forEach(function(l){l.n.split(/[;.](?!\d)|,(?!\d)|\b(?:bzw|oder|resp|ou|or)\b/).forEach(function(t){var k=bbSkonto(t),x;if(k){if(!o.skonto)o.skonto={p:k.p,bis:buTagPlus(o.datum,k.t)}}else if(!o.fael&&!/skonto|escompte|sconto|discount|korting/.test(t)&&(x=tg.exec(t)))o.fael=buTagPlus(o.datum,+(x[1]||x[2]||x[3]))})});
    if(o.fael&&o.fael<o.datum)o.fael=''}
  o.iban=bbIbanIn(all);o.vat=bbUid(all);var g=o.vat&&(buSet().lern||{})['v:'+o.vat];o.name=(g&&g.n)||bbFirma(L,foto);
  if(foto&&!o.iban&&!o.fael){var ka=L.some(function(l){return BB_KARTE.test(l.n)&&l.B.length}),ba=L.some(function(l){return BB_BAR.test(l.n)&&l.B.length});if(ka||ba)o.bez=ka&&!ba?'karte':ba&&!ka?'kasse':''}
  }finally{BB_GANZ=false}return o}
/* Stimmt das gelesene Total? Belege dafür: derselbe Betrag bei Karte oder bar, Gegeben minus Rückgeld, die Summe der Posten. Liest die Erkennung «$2,100» als «52,100»,
   passt erst der Betrag ohne die erste Ziffer. Fehlt das Total, gilt der Betrag, für den am meisten spricht. */
function bbPruefen(T,L,alle){function gl(a,b){return Math.abs(a-b)<0.006}var bar=0,rueck=0,karte=0,posten=0,iT=-1,P=[],tot=bbF('total'),su=bbF('summe'),ni=bbF('nicht'),saetze=[];
  var AS=bbAlleSaetze();L.forEach(function(l){if(BB_STEUER.test(l.n))saetze=saetze.concat(bbSaetzeIn(l,AS))});
  L.forEach(function(l,i){if(!l.B||!l.B.length)return;var x=l.B[l.B.length-1];if(BB_RUECK.test(l.n))rueck=rueck||x;else if(BB_KARTE.test(l.n))karte=karte||x;else if(BB_BAR.test(l.n))bar=bar||x;else if(T&&gl(x,T)&&iT<0)iT=i});
  L.slice(0,iT<0?L.length:iT).forEach(function(l){if(l.B&&l.B.length&&/\p{L}/u.test(l.t)&&/\d\s*[€$£¥₺₹฿₽円]?\s?[A-Za-z]{0,3}\s*$/.test(l.t)&&![BB_STEUER,BB_RUECK,BB_KARTE,BB_BAR,tot,su,ni].some(function(q){return q.test(l.n)})){posten=r2(posten+l.B[l.B.length-1]);P.push(1)}});
  function spricht(x){if(!(x>0))return 0;var n=0;if(karte&&gl(karte,x))n+=2;if(bar&&rueck&&gl(r2(bar-rueck),x))n+=3;else if(bar&&!rueck&&gl(bar,x))n+=1;if(P.length>1&&gl(posten,x))n+=3;if(saetze.some(function(p){var a=r2(x*p/(100+p));return a>0.04&&alle.some(function(b){return Math.abs(a-b)<0.016})}))n+=2;return n+Math.min(2,alle.filter(function(b){return gl(b,x)}).length-1)}
  if(T){var sT=spricht(T);if(sT>0)return {b:T,n:sT};var z=String(T),T2=/^[235678]\d/.test(z)?+z.slice(1):0,s2=T2?spricht(T2):0;if(s2>0)return {b:T2,n:s2};var bX=0,nX=1;alle.forEach(function(x){if(x<=T||x===bar||x===rueck)return;var q=spricht(x);if(q>nX){nX=q;bX=x}});return bX?{b:bX,n:nX}:{b:T,n:0}}
  var best=0,n=0;alle.concat(bar&&rueck?[r2(bar-rueck)]:[]).forEach(function(x){if(x===bar&&rueck||x===rueck)return;var q=spricht(x);if(q>n||(q===n&&n&&x>best)){n=q;best=x}});if(n>1)return {b:best,n:n-1};
  /* nichts spricht für etwas Bestimmtes: der grösste Betrag in der grössten Schrift */
  var hm=L.map(function(l){return l.h}).sort(function(a,b){return a-b})[L.length>>1]||1,G=L.filter(function(l){return l.B&&l.B.length&&l.h>hm*1.15&&!BB_BAR.test(l.n)&&!BB_RUECK.test(l.n)});if(G.length)return {b:Math.max.apply(null,G.map(function(l){return l.B[l.B.length-1]})),n:0};
  /* kein Wort wie «Total»: der grösste Betrag mit einer Währung daneben, oder der einzige auf dem Beleg */
  var W=L.filter(function(l){return l.B&&l.B.length&&!BB_BAR.test(l.n)&&!BB_RUECK.test(l.n)&&!BB_STEUER.test(l.n)}),V=W.filter(function(l){return /\b(?:CHF|EUR|USD|GBP|SEK|NOK|DKK|PLN|CZK|TRY|MKD|ISK|JPY|THB|ZAR|NGN|INR|TWD|HKD|PHP|RUB|Fr\.)(?![A-Za-z])|[€£¥₺₹₦฿₽]/.test(l.t)}),e={};W.forEach(function(l){l.B.forEach(function(x){e[x]=1})});e=Object.keys(e);
  return {b:V.length?Math.max.apply(null,V.map(function(l){return l.B[l.B.length-1]})):e.length===1?+e[0]:0,n:0}}

/* ---------- Datei oder Foto einlesen ---------- */
async function bbBild(f){try{return await createImageBitmap(f)}catch(e){return await new Promise(function(res,rej){var im=new Image(),u=URL.createObjectURL(f);im.onload=function(){URL.revokeObjectURL(u);res(im)};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('Bild'))};im.src=u})}}
function bbJpeg(q,max,g){var f=Math.min(1,max/Math.max(q.width,q.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(q.width*f));c.height=Math.max(1,Math.round(q.height*f));var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(q,0,0,c.width,c.height);return c.toDataURL('image/jpeg',g).split(',')[1]}
function bbMische(o,t){if(!o.qr)o.qr={name:o.name,nr:o.nr,datum:o.datum,fael:o.fael,L:o.L.map(function(l){return Object.assign({},l)})};['name','nr','datum','fael','iban','ref','vat','skonto'].forEach(function(k){if(!o[k]&&t[k])o[k]=t[k]});var b=o.betrag||(o.L.length===1?+o.L[0].b||0:0),ts=r2(t.L.reduce(function(a,x){return a+x.b},0));
  if(o.L.length===1&&t.L.length&&Math.abs(ts-(b||ts))<=0.06)o.L=t.L;else if(!o.L.length||(o.L.length===1&&!o.L[0].b))o.L=[{b:b||t.betrag||0,mw:o.L[0]?o.L[0].mw:null}];if(o.L.length===1&&o.L[0].mw==null&&t.mw)o.L[0].mw=t.mw;o.dazu={name:o.name,nr:o.nr,datum:o.datum,fael:o.fael};return o}
/* Text auf einem Foto (ocr230): lesen, und wenn Datum, Total oder Geschäft fehlen, das Bild ein zweites Mal ohne feste Aufteilung lesen.
   Es zählt das Total, für das mehr spricht (Karte, Rückgeld, Summe der Posten, MWST). */
async function buFotoText(bild,p){if(!buLesbar())return null;var R=await ocrFoto(bild,p&&function(x){p(x*0.8)}),z=ocrZeilen(R),o=buTextLesen(z,true);o.zeilen=z;o.k=R.k;o.schrift=R.schrift;o.info=R.info;
  if(!R.leer&&(!o.betrag||!o.datum||!o.name||(R.k<66&&!o.sicher))){var t=buTextLesen(ocrZeilen(await ocrLesen(null,{schrift:R.schrift,psm:11,p:p&&function(x){p(80+x*0.2)}})),true);
    if(t.betrag&&t.betrag!==o.betrag&&(!o.betrag||(t.sicher||0)>(o.sicher||0))){o.betrag=t.betrag;o.sicher=t.sicher;o.L=t.L;o.mw=t.mw}
    ['name','nr','datum','fael','iban','vat','cur','skonto','bez'].forEach(function(k){if(!o[k]&&t[k])o[k]=t[k]});if(!o.L.length&&t.L.length&&t.betrag===o.betrag)o.L=t.L;if(o.mw==null&&t.mw!=null)o.mw=t.mw;if(o.fael&&o.datum&&o.fael<o.datum)o.fael='';o.zwei=true}
  o.gelesen=o.name;return o}
function buLesbar(){return typeof ocrGeht==='function'&&ocrGeht()}
/* Steht schon alles da, was die Texterkennung ergänzen könnte? */
function bbVoll(o){return !!(o.name&&o.datum&&o.nr&&o.L.length&&o.L.every(function(l){return l.mw!=null}))}
/* Ergebnis der Texterkennung als Beleg; ohne Betrag, Datum und Nummer war zu wenig lesbar */
function buAusFoto(t){if(t.gelesen==null)t.gelesen=t.name;if(!t.L.length)t.L=[{b:t.betrag||0,mw:t.mw||null}];t.art=t.betrag||t.datum||t.nr?'foto':'wenig';return buBekannt(t)}
function buLauf(x){var e=$('#bbLauf');if(!e)return;e.hidden=false;e.firstChild.style.width=Math.max(3,Math.min(100,Math.round(x)))+'%';e.setAttribute('aria-valuenow',Math.round(x));var k=$('#bbOhne');if(k)k.hidden=false}
/* PDF: eingebettete E-Rechnung, sonst QR-Codes und Text. Mehrere Rechnungen in einer Datei: jede mit dem Text ihrer Seiten */
async function bbPdf(u8,D){var lib=await PDFV.load(),doc=await lib.getDocument({data:u8.slice()}).promise,n=doc.numPages,att=null,i,xml=null;
  try{att=await doc.getAttachments()}catch(e){}
  if(att)for(var k in att){if(!/\.xml$/i.test(att[k].filename||k))continue;xml=buXmlLesen(bbXmlDoc(sbDecode(att[k].content)));if(xml)break}
  var S=[],T={},C=[],hab={},bilder=[];for(i=1;i<=n;i++)if(i<=8||i>n-4)S.push(i);
  for(i=0;i<S.length;i++){var pg=await doc.getPage(S[i]);if(!xml)try{T[S[i]]=bbZeilen((await pg.getTextContent()).items||[])}catch(e){}
    if(xml&&i)break;var v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(2400/v0.width,3.4)}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    if(!i||i===S.length-1)bilder.push(bbJpeg(c,1600,0.75));if(!xml)(await buQrBild(c,hab)).forEach(function(o){C.push({s:S[i],o:o})});c.width=c.height=1;await buPause()}
  /* eingescannt: kein Text in der Datei. Dann liest die Texterkennung die ersten zwei Seiten und die letzte */
  var bst=S.reduce(function(a,q){return a+(T[q]||[]).reduce(function(b,l){return b+l.t.replace(/[^\p{L}\p{N}]/gu,'').length},0)},0),scan=null;
  if(!xml&&bst<40&&buLesbar()&&!(C.length&&C.every(function(x){return bbVoll(x.o)}))){var P=S.filter(function(q,j){return j<2||j===S.length-1}),Z=[];try{
    for(i=0;i<P.length;i++){pg=await doc.getPage(P[i]);v0=pg.getViewport({scale:1});v=pg.getViewport({scale:Math.min(2400/v0.width,3.4)});c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
      var lp=(function(i){return function(x){buLauf((i*100+x)/P.length)}})(i);if(P.length===1){scan=await buFotoText(c,lp);T[P[i]]=scan&&scan.zeilen||[]}else{T[P[i]]=ocrZeilen(await ocrFoto(c,lp));Z=Z.concat(T[P[i]])}c.width=c.height=1}
    if(P.length>1)scan=buTextLesen(Z,true)}catch(e){if(e&&e.message==='ende')scan=null;else console.warn('Texterkennung',e)}}
  try{doc.destroy()}catch(e){}
  var text=function(von,bis){var L=[];for(var s=von;s<=bis;s++)L=L.concat(T[s]||[]);return L},R=[];
  if(xml)R=[xml];
  else if(C.length){var alt=0;C.forEach(function(x,j){if(j&&C[j-1].s!==x.s)alt=C[j-1].s;var t=text(x.s,x.s),fo=!!scan;if(t.length)bbMische(x.o,buTextLesen(t,fo));if(x.s>alt+1){t=text(alt+1,x.s);if(t.length)bbMische(x.o,buTextLesen(t,fo))}if(fo){x.o.art='fotoqr';buBekannt(x.o)}R.push(x.o)})}
  else if(scan)R=[buAusFoto(scan)];
  else{var L=text(1,n);if(L.length){var t=buTextLesen(L);if(t.betrag||t.nr||t.datum){if(!t.L.length)t.L=[{b:t.betrag||0,mw:t.mw||null}];t.art='text';R=[t]}}}
  if(!R.length)R=[D];R[0].datei=D.datei;R[0].bilder=bilder;R[0].weitere=R.slice(1);return R[0]}
/* Mehrere Dateien: eine nach der anderen; nach «Buchen» oder «Überspringen» kommt die nächste */
function buDateien(fs){BU.reihe=Array.prototype.slice.call(fs||[]);BU.msg=null;return buNaechste()}
async function buNaechste(){var f=(BU.reihe||[]).shift();if(!f)return false;await buDatei(f);return true}
function buWeiter(D){if(D&&D.weitere&&D.weitere.length){var w=D.weitere[0];w.weitere=D.weitere.slice(1);w.datei=D.datei;w.bilder=D.bilder;buBelegOeffnen(w);return true}if((BU.reihe||[]).length){buNaechste();return true}return false}
/* Datei lesen: Bild, PDF oder E-Rechnung → Angaben zum Beleg. Bankauszüge übernimmt die Buchhaltung direkt (Ergebnis null); in der Ablage geht das nicht (ablage) */
async function buLesen(f,ablage){var u8=new Uint8Array(await f.arrayBuffer()),D=bbLeer(),k0=u8[0],k1=u8[1];
    if(k0===0x50&&k1===0x4b){if(ablage)throw new Error('format');var E=(await sbZipEntries(u8)).filter(function(x){return /\.xml$/i.test(x.name)}),bank=0;for(var i=0;i<E.length;i++){var tx=sbDecode(await E[i].read());if(/BkToCstmr(Stmt|DbtCdtNtfctn)/.test(tx)){buBankLesen(tx,E[i].name);bank++}}
      if(!bank)throw new Error('format');return null}
    if(k0===0x25&&k1===0x50){D.datei={mime:'application/pdf',name:f.name||'Beleg.pdf',data:u8.length<=BB_MAX?await capB64(u8,'application/pdf'):''};try{D=await bbPdf(u8,D)}catch(e){if(!e||e.message!=='alt')throw e}}
    else{var kopf=new TextDecoder().decode(u8.slice(0,300)).replace(/^\ufeff/,'').trim();
      if(kopf[0]==='<'||/\.(xml|p7m)$/i.test(f.name||'')){var t=/\.p7m$/i.test(f.name||'')?(typeof fpaP7m==='function'?fpaP7m(u8)||'':''):sbDecode(u8);
        if(/BkToCstmr(Stmt|DbtCdtNtfctn)/.test(t)){if(ablage)throw new Error('bank');buBankLesen(t,f.name);return null}
        D=buXmlLesen(bbXmlDoc(t));if(!D)throw new Error('format');D.datei={mime:'application/xml',name:f.name||'Rechnung.xml',data:await capB64(u8,'application/xml')}}
      else{var b;try{b=await bbBild(f)}catch(e){throw new Error('format')}var Q=await buQrBild(b),j=bbJpeg(b,1600,0.7);if(Q.length){Q[0].weitere=Q.slice(1);Q[0].datei=D.datei;D=Q[0]}
        /* Texterkennung: ohne Code alles, mit einem Code nur, was dieser nicht nennt */
        if(buLesbar()&&(!Q.length||(Q.length===1&&!bbVoll(D))))try{buLauf(1);var tx2=await buFotoText(b,buLauf);if(tx2&&!Q.length)D=buAusFoto(tx2);else if(tx2){var vor=JSON.stringify([D.name,D.nr,D.datum,D.fael,D.L]);bbMische(D,tx2);if(JSON.stringify([D.name,D.nr,D.datum,D.fael,D.L])!==vor){D.art='fotoqr';D.gelesen=tx2.gelesen;buBekannt(D)}}}catch(e){if(!e||e.message!=='ende')console.warn('Texterkennung',e)}
        D.datei={mime:'image/jpeg',name:String(f.name||'Beleg').replace(/\.\w+$/,'')+'.jpg',data:j};D.bilder=[j]}}
    return D}
function buLeseFenster(f){openDialog('<h2>Beleg wird gelesen …</h2><p class="hint notr">'+esc(f.name||'')+'</p><div class="bblauf" id="bbLauf" role="progressbar" aria-valuemin="0" aria-valuemax="100" hidden><i></i></div><div class="foot"><button type="button" class="btn" id="bbOhne" data-act="bb-ohne" hidden>Von Hand ausfüllen</button></div>',{center:true,modal:true});return buPause()}
function buLeseFehler(e){var m=e&&e.message;return m==='format'?'Dieses Format kennt die App nicht. Möglich sind Foto, PDF, E-Rechnung (XML) und Bankauszug (camt.053).':m==='bank'?'Das ist ein Bankauszug. Er gehört in den Admin: Bilanz › Vorschläge.':'Die Datei konnte nicht gelesen werden.'}
async function buDatei(f){if(bilGesperrt()||!f)return;await buLeseFenster(f);
  try{var D=await buLesen(f);closeDialog();if(!D){stay();return buNaechste()}buBelegOeffnen(D)}
  catch(e){console.warn('Beleg',e);closeDialog();toast(buLeseFehler(e));return buNaechste()}}
function buDateiWahl(cam){var inp=document.createElement('input');inp.type='file';inp.multiple=!cam;inp.accept=cam?'image/*':'image/*,application/pdf,.pdf,.xml,.p7m,.zip';if(cam)inp.setAttribute('capture','environment');inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',function(){var f=Array.prototype.slice.call(inp.files||[]);inp.remove();if(f.length)buDateien(f)});if(cam)Cam.gate(function(){inp.click()},function(){inp.remove()});else inp.click()}

/* Rechnung kommt per E-Mail: Anhänge direkt übernehmen (Admin, wenn die Bilanz eingerichtet ist) */
function buMailAnh(L){return (L||[]).filter(function(x){return /\.(pdf|xml|p7m|zip|jpe?g|png|webp|heic)$/i.test(x.name||'')||/^(application\/(pdf|xml)|text\/xml|image\/(jpeg|png|webp|heic))/i.test(x.typ||'')})}
function buMailKnopf(m){return isAdmin()&&bilKeyRec()&&buMailAnh(m.anh).length?'<div class="actions" style="margin:10px 0 0"><button type="button" class="btn" data-act="bb-mail" data-id="'+esc(m.id)+'">'+I.doc+'In die Buchhaltung</button></div>':''}
async function buAusMail(id){var m=rec(id);if(!m)return;toast('Anhang wird geladen …');var p=await peRoh(m),F=buMailAnh(p.anh).map(function(x){return new File([peU8(x.bin)],x.name||'Beleg',{type:x.typ||''})});if(!F.length){toast('Der Anhang ist in der Nachricht nicht mehr vorhanden.');return}
  BU.wart=F;BU.msg=null;BIL.tab='vorschlag';closeDialog();S.stack=[];S.view='home';S.tab='admin';S.admSub='bilanz';render();if(!BILK.k1)toast('Bitte zuerst die Bilanz entsperren. Danach geht es mit dem Beleg weiter.')}

/* ---------- Lieferanten: Gelerntes und Stichworte ---------- */
/* Zahl der Unterschiede zwischen zwei Wörtern, höchstens max + 1 */
function bbAbstand(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;var v=[],i,j;for(j=0;j<=b.length;j++)v[j]=j;for(i=1;i<=a.length;i++){var d=v[0],m=v[0]=i;for(j=1;j<=b.length;j++){var x=v[j];v[j]=Math.min(v[j]+1,v[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=x;if(v[j]<m)m=v[j]}if(m>max)return max+1}return v[b.length]}
/* Name aus der Texterkennung: Den Lieferanten kennt die App schon, vielleicht mit ein, zwei falsch gelesenen Buchstaben, oder der Admin hat ihn beim letzten Mal so berichtigt */
function buBekannt(D){var L=buSet().lern||{},n=bbNorm(D.name),g=L['n:'+n],best=null,bd=9;if(!n)return D;if(g){if(g.n&&!g.x)D.name=g.n;return D}var mx=n.length<5?0:Math.max(1,Math.floor(n.length*0.15));
  if(mx)Object.keys(L).forEach(function(k){if(k.slice(0,2)!=='n:'||!L[k].n||L[k].x)return;var d=bbAbstand(k.slice(2),n,mx);if(d<=mx&&d<bd){bd=d;best=L[k].n}});if(best)D.name=best;return D}
var BB_WORT=[[/swisscom|sunrise|\bsalt\b|wingo|telekom|vodafone|quickline|telefon|\bpost\b|\bdhl\b|\bups\b|\bdpd\b|fedex/,'6510'],[/strom|elektrizit|energie|stadtwerk|\bewz\b|\bekz\b|\bckw\b|\bbkw\b|wasserwerk/,'6400'],[/ausgleichskasse|\bsva\b|\bahv\b/,'5700'],[/pensionskasse|\bbvg\b|vorsorge/,'5720'],[/\bsuva\b|unfallvers/,'5730'],
  [/versicherung|insurance|assurance|\baxa\b|mobiliar|helvetia|allianz|generali|baloise|vaudoise/,'6300'],[/tankstelle|migrol|\bavia\b|\bshell\b|\besso\b|socar|\baral\b|tamoil/,'6210'],[/leasing/,'6260'],[/garage|pneu|reifen|carrosserie/,'6200'],
  [/\bsbb\b|\bcff\b|parking|parkhaus|hotel|restaurant|\btaxi\b|airline/,'6640'],[/immobilien|liegenschaft|vermiet|mietzins|\bmiete\b/,'6000'],[/reinigung/,'6040'],[/treuhand|fiduciaire|steuerberat|rechtsanw|notar/,'6530'],
  [/microsoft|google|adobe|hostpoint|infomaniak|software|hosting|cloud|anthropic|openai/,'6570'],[/papeterie|burobedarf|buromaterial|druckerei|office/,'6500'],[/werbung|inserat|marketing/,'6600'],[/entsorg|recycling/,'6460'],
  [/hornbach|\bjumbo\b|\bobi\b|bauhaus|distrelec|conrad|\bbrack\b|digitec|elektromaterial|otto fischer|winterhalter|wurth/,'4000'],[/steuerverwaltung|\bestv\b|mehrwertsteuer/,'2201'],[/steueramt/,'8900'],[/\blohn|\bsalar|gehalt/,'5000'],[/kontofuhrung|bankspesen|gebuhr/,'6940']];
function buWortKonto(s,K){s=String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');for(var i=0;i<BB_WORT.length;i++)if(BB_WORT[i][0].test(s)&&K[BB_WORT[i][1]]&&!K[BB_WORT[i][1]].inaktiv)return BB_WORT[i][1];return ''}
function buGelernt(name,iban,vat){var l=buSet().lern||{},n=bbNorm(name);return (iban&&l['i:'+iban])||(vat&&l['v:'+vat])||(n&&l['n:'+n])||null}
function buLernen(s,name,iban,w,vat,gelesen){s.lern=s.lern||{};var n=bbNorm(name),o=bbNorm(gelesen);w.t=Date.now();w.n=name;if(n)s.lern['n:'+n]=w;
  /* gelesen und berichtigt: Dieselbe Lesart führt das nächste Mal zum richtigen Namen, ausser sie stand schon für jemand anders */
  if(o&&n&&o!==n){var ov=s.lern['n:'+o];s.lern['n:'+o]=ov&&ov.n&&bbNorm(ov.n)!==n?Object.assign({},ov,{x:1}):Object.assign({},w)}if(iban)s.lern['i:'+iban]=w;if(vat&&n){var q=Object.assign({},w);q.n=name;s.lern['v:'+vat]=q}
  var ks=Object.keys(s.lern);if(ks.length>1500)ks.sort(function(a,b){return (s.lern[a].t||0)-(s.lern[b].t||0)}).slice(0,ks.length-1200).forEach(function(k){delete s.lern[k]})}
var bilMwSaetzeV228=bilMwSaetze;
bilMwSaetze=function(){if(landCH())return bilMwSaetzeV228();var o=[],b=mwRate();if(b>0)o.push(b);mwSaetze().forEach(function(x){if(x>0&&o.indexOf(x)<0)o.push(x)});return o.length?o:bilMwSaetzeV228()};

/* ---------- Formular «Beleg erfassen» ---------- */
var BB_ART={qr:'Aus dem QR-Code gelesen. Bitte kurz prüfen.',kasse:'Aus dem Code der Quittung gelesen. Bitte das Geschäft ergänzen.',xml:'Aus der E-Rechnung gelesen. Bitte kurz prüfen.',text:'Aus dem Text im PDF gelesen. Bitte jede Angabe prüfen.',ki:'Von der KI gelesen. Bitte jede Angabe prüfen.',foto:'Mit der Texterkennung gelesen. Bitte jede Angabe mit dem Beleg vergleichen.',fotoqr:'Aus dem Code und mit der Texterkennung gelesen. Bitte jede Angabe mit dem Beleg vergleichen.',
  wenig:'Auf dem Beleg war zu wenig lesbar. Bitte von Hand ausfüllen oder nochmals fotografieren: flach, bei gutem Licht, der ganze Beleg im Bild.',nix:'Kein lesbarer Code gefunden. Bitte von Hand ausfüllen.'};
var BB_BEZ=[['offen','Noch offen'],['bank','Mit der Bank'],['karte','Mit Karte oder TWINT'],['kasse','Bar aus der Kasse'],['priv','Privat ausgelegt']];
function buBelegOeffnen(D){var K=bilKMap(),g=buGelernt(D.name,D.iban,D.vat),std=bilMwSaetze()[0],fremd=D.cur&&D.cur!==bbCur();
  if(!D.L.length)D.L=[{b:0,mw:null}];D.gelernt=g;D.ohneMw=/^(qr|text|foto|fotoqr)$/.test(D.art)&&!!D.L[0].b&&!g&&!buBrutto()&&!fremd&&D.L.some(function(l){return l.mw==null});D.fremd=fremd?D.cur+' '+chf(D.L.reduce(function(s,x){return s+(+x.b||0)},0)):'';
  D.kurs=null;D.L.forEach(function(l){if(fremd){l.fb=+l.b||0;l.b=0}if(l.mw==null)l.mw=g&&g.mw!=null?g.mw:(buBrutto()||fremd?0:(D.art==='kasse'||!D.art?std:0));l.k=(g&&K[g.k]&&!K[g.k].inaktiv&&g.k)||D.konto||buWortKonto(D.name,K)});
  if(!D.datum)D.datum=todayISO();if(!D.bez)D.bez=(g&&g.g)||(D.iban||D.fael||D.art==='qr'||D.art==='xml'?'offen':'karte');BU.D=D;buBelegDialog()}
function buBelegDialog(err){var D=BU.D,mehr=D.L.length>1,cur=bbCur(),dop=buSchonDa(D),bild=D.bilder&&D.bilder[0];
  var h='<h2>Beleg erfassen</h2>';
  if(bild)h+='<button type="button" class="bbvor" data-act="bb-gross" aria-label="Beleg ansehen"><img src="data:image/jpeg;base64,'+bild+'" alt=""></button>';
  h+=D.art==='wenig'?'<div class="note warn" style="margin:0 0 12px">'+BB_ART.wenig+'</div>':'<p class="hint" style="margin:0 0 10px">'+(D.art?BB_ART[D.art]:(D.datei?BB_ART.nix:'Eine Rechnung von einem Lieferanten oder eine Quittung.'))+'</p>';
  if(D.fremd)h+=kuBelegHTML(D);
  if(dop)h+='<div class="note warn" style="margin:0 0 10px"><span>Dieser Beleg ist vermutlich schon gebucht:</span> <span class="notr">'+esc(dop.nr+' · '+fmtDate(dop.datum)+' · '+(dop.text||''))+'</span></div>';
  if(D.ohneMw)h+='<div class="note" style="margin:0 0 10px">Kein MWST-Satz gefunden. Bitte vom Beleg übernehmen.</div>';
  if(D.weitere&&D.weitere.length)h+='<div class="note" style="margin:0 0 10px">'+(D.weitere.length===1?'In dieser Datei ist noch eine weitere Rechnung oder Rate. Sie kommt nach dem Buchen.':'In dieser Datei sind noch '+D.weitere.length+' weitere Rechnungen oder Raten. Sie kommen nach dem Buchen.')+'</div>';
  if((BU.reihe||[]).length)h+='<p class="hint" style="margin:0 0 10px">'+(BU.reihe.length===1?'Danach kommt noch eine Datei.':'Danach kommen noch '+BU.reihe.length+' Dateien.')+'</p>';
  if(D.skonto)h+='<div class="note" style="margin:0 0 10px">'+esc(String(D.skonto.p).replace('.',DZ())+' % Skonto bei Zahlung bis '+fmtDate(D.skonto.bis)+'.')+'</div>';
  if(bild&&typeof kiAn==='function'&&kiAn()&&D.art!=='xml')h+='<div class="actions" style="margin:0 0 12px"><button type="button" class="btn" data-act="bb-ki">'+(D.art==='ki'?'Nochmals mit KI lesen':'Mit KI lesen')+'</button></div>';
  h+='<div class="grid bilg"><label class="fld wide"><span class="lab">Lieferant oder Geschäft</span><input id="bbName" maxlength="90" value="'+esc(D.name)+'" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Datum</span><input type="date" id="bbDat" value="'+esc(D.datum)+'"></label><label class="fld"><span class="lab">Rechnungs-Nr. (optional)</span><input id="bbNr" maxlength="40" value="'+esc(D.nr)+'" autocomplete="off"></label></div>';
  D.L.forEach(function(l,i){h+='<div class="bbl'+(mehr?'':' einz')+'"><div class="grid bilg"><label class="fld"><span class="lab">Betrag '+esc(cur)+'</span><input data-bb="b" data-i="'+i+'" inputmode="decimal" value="'+(l.b?esc(typeof l.b==='number'?gFest(l.b):l.b):'')+'" placeholder="0.00" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">MWST im Betrag enthalten</span><select data-bb="mw" data-i="'+i+'">'+bbMwOpts(l.mw)+'</select></label>'+
    '<label class="fld wide"><span class="lab">Wofür? (Konto)</span><select data-bb="k" data-i="'+i+'">'+bilKOpts(l.k,['auf','akt','pas'])+'</select></label></div>'+(mehr?'<button type="button" class="linkbtn" data-act="bb-weg" data-i="'+i+'">'+I.trash+'Zeile entfernen</button>':'')+'</div>'});
  h+='<div class="actions" style="margin:0 0 6px"><button type="button" class="linkbtn" data-act="bb-mehr">Weitere Zeile (anderes Konto oder anderer MWST-Satz)</button></div>'+
    '<div class="grid bilg"><label class="fld"><span class="lab">Bezahlt?</span><select id="bbBez">'+BB_BEZ.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===D.bez?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
    (D.bez==='offen'?'<label class="fld"><span class="lab">Zahlbar bis</span><input type="date" id="bbFael" value="'+esc(D.fael)+'"></label>':'')+'</div>'+
    '<p class="err" id="bbErr" role="alert">'+esc(err||'')+'</p><div class="foot">'+((D.weitere&&D.weitere.length)||(BU.reihe||[]).length?'<button class="btn" data-act="bb-skip">Überspringen</button>':'<button class="btn" data-act="dlg-close">Abbrechen</button>')+'<button class="btn primary" data-act="bb-ok">Buchen</button></div>';
  openDialog(h,{wide:true});kuBeleg(D)}
function bbMwOpts(v){var S=bilMwSaetze().slice();v=+v||0;if(v&&S.indexOf(v)<0)S.push(v);return '<option value="0">keine</option>'+S.map(function(r){return '<option value="'+r+'"'+(r===v?' selected':'')+'>'+String(r).replace('.',DZ())+' %</option>'}).join('')}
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
  for(var i=0;i<D.L.length;i++){var l=D.L[i],n=bilNum(typeof l.b==='number'?gFest(l.b):l.b);if(n!==n)return halt(bilBetragFehler());var c=bc(n);if(!c)return halt('Bitte einen Betrag eintragen.');if(!l.k)return halt('Bitte ein Konto wählen.');
    var m=buAufwand(z,l.k,c,+l.mw||0,K);mw+=m;if(m)S[l.mw]=1;sum+=c}
  if(!sum)return halt('Bitte einen Betrag eintragen.');buZ(z,k[D.bez==='offen'?'kred':D.bez==='bank'?'bankL':D.bez],sum,'h');
  if((fe=bilZPruefen(z)))return halt(fe);
  var ks=Object.keys(S),d={datum:D.datum,text:D.name+(D.nr?' · '+D.nr:'')+kuBelegText(D),beleg:D.nr||'',z:z,mw:ks.length===1?{satz:+ks[0],betrag:mw/gT(),art:'vst'}:null,bbi:{n:bbNorm(D.name),nr:bbNorm(D.nr),ref:D.ref||'',iban:D.iban||''}};
  if(D.bez==='offen')d.kred={name:D.name,iban:D.iban||'',ref:D.ref||'',nr:D.nr||'',fael:D.fael||''};
  var dat=D.datei&&D.datei.data?D.datei:null,neu=dat&&!dat.bb;if(dat)d.bb=dat.bb||'bb-'+newId();
  var r=bilBuchungErzeugen(d);if(neu)try{await buBelegAblegen(d.bb,r,dat);dat.bb=d.bb}catch(e){console.error(e);toast('Der Beleg selbst konnte nicht gespeichert werden.')}
  buSetze(function(s){buLernen(s,D.name,D.iban,{k:D.L[0].k,mw:+D.L[0].mw||0,g:D.bez},D.vat,D.gelesen)});
  audit('Bilanz: Beleg gebucht ('+r.nr+')');if(typeof kasGebucht==='function')kasGebucht(D,r,sum);BU.D=null;closeDialog();BIL.tab='vorschlag';if(D.zettel&&typeof zettelGebucht==='function')zettelGebucht(D.zettel);stay();toast('Gebucht: '+r.nr);buWeiter(D)}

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
    '<label class="fld"><span class="lab">Bezahlter Betrag CHF</span><input id="bzB" inputmode="decimal" value="'+esc(gFest(x.c/gT()))+'" autocomplete="off"><span class="fhint">Weniger bezahlt? Die Differenz wird als Skonto gebucht.</span></label></div>'+
    '<p class="err" id="bbErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="bb-zahl-ok" data-id="'+esc(id)+'">Buchen</button></div>',{center:true})}
/* Zahlung an einen Lieferanten (Rappen); bei Abzug: Skonto und anteilige Vorsteuer zurück */
function buZahlZeilen(x,c,konto,C){var z=[],k=C.k,d=x.c-c;buZ(z,k.kred,x.c,'s');buZ(z,konto,c,'h');if(d){var m=0,sz=x.r.mw&&x.r.mw.art==='vst'?+x.r.mw.satz:0,v=(x.r.z||[]).filter(function(l){return /^117[01]$/.test(l.k)&&bc(l.s)})[0];if(sz&&v)m=bilMwSplit(Math.abs(d),sz).mwst*(d<0?-1:1);buZ(z,k.skonto,d-m,'h');if(m)buZ(z,v.k,m,'h')}return z}
function buZahlOk(id){if(bilGesperrt())return;var x=buOffeneLief().filter(function(y){return y.r.id===id})[0],er=$('#bbErr'),dat=($('#bzDat')||{}).value,b=bilNum(($('#bzB')||{}).value),f=buDatumFehler(dat);if(!x)return;
  if(f){er.textContent=f;return}if(b!==b||!bc(b)){er.textContent=bilBetragFehler();return}var c=bc(b),d=x.c-c;if(d<0||d>x.c*0.1){er.textContent='Der Betrag darf höchstens 10 % unter der Rechnung liegen und nicht darüber.';return}
  var C={k:buKonten(bilKMap())},r=bilBuchungErzeugen({datum:dat,text:uiWort('Zahlung')+' '+x.r.kred.name+(x.r.kred.nr?' · '+x.r.kred.nr:''),beleg:x.r.kred.nr||'',z:buZahlZeilen(x,c,C.k[$('#bzK').value==='bank'?'bankL':$('#bzK').value],C),kz:buStamm(x.r)});
  kasGebucht({bez:$('#bzK').value,datum:dat,name:x.r.kred.name},r,c);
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
    res.forEach(function(r,i){var e=r.e,x=E[i].x,st=r.status;if(st==='passt')return;if(st==='verbucht'||(st==='bezahlt'&&r.x&&Math.abs(e.betrag-r.x.offen)<e5())||hab[e.id]||B['bk:'+e.id]||weg['bk:'+e.id]){da++;return}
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
buBelegKopfHTML=function(){return '<div class="bukopf"><p class="hint" style="margin:0 0 10px">Rechnung, Quittung oder Bankauszug einlesen: Die App füllt aus, du prüfst und buchst.'+qh(buLesbar()?'Foto oder Datei (PDF, Bild, E-Rechnung als XML, Bankauszug camt.053). Auch Kassenzettel und Rechnungen auf Papier liest die App selbst, ohne Internet. Der Beleg wird verschlüsselt bei der Buchung aufbewahrt.':'Foto oder Datei (PDF, Bild, E-Rechnung als XML, Bankauszug camt.053). QR-Rechnungen, E-Rechnungen und viele Kassenbelege liest die App ohne Internet. Der Beleg wird verschlüsselt bei der Buchung aufbewahrt.')+'</p><div class="actions" style="margin:0">'+(isPC()?'':'<button type="button" class="btn primary" data-act="bb-foto">'+I.camera+'Beleg fotografieren</button>')+
    '<button type="button" class="btn'+(isPC()?' primary':'')+'" data-act="bb-datei">'+I.upload+'Datei wählen</button><button type="button" class="btn" data-act="bb-hand">Von Hand</button></div></div>'};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="bb-"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;var act=b.dataset.act,D;
  if(act==='bb-foto'){if(!bilGesperrt())buDateiWahl(true)}
  else if(act==='bb-datei'){if(!bilGesperrt())buDateiWahl(false)}
  else if(act==='bb-ohne'){b.disabled=true;ocrEnde()}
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
  '.bblauf{height:8px;border-radius:4px;background:var(--line);overflow:hidden;margin:14px 0 4px}.bblauf[hidden]{display:none}.bblauf i{display:block;height:100%;width:3%;border-radius:4px;background:var(--accent);transition:width .25s}'+
  '.bbvor{display:block;border:1px solid var(--line);border-radius:12px;padding:0;margin:0 0 12px;background:#fff;overflow:hidden;width:100%;max-height:150px}.bbvor img{display:block;width:100%}.bbvor.auf{max-height:none}'+
  '.bbl{border-left:3px solid var(--line-strong);padding:0 0 0 12px;margin:0 0 10px}.bbl.einz{border:0;padding:0}'+
  '.buz-w{flex:1 1 220px}.buz-w select{width:100%;min-height:46px;padding:8px 12px;border:0;border-bottom:1.5px solid var(--line-strong);border-radius:8px 8px 2px 2px;background:var(--field);font:inherit;font-size:16px;color:var(--ink)}.busal{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)}.busal .fld{flex:1 1 220px;margin:0}'+
  '.bul .erow{flex-wrap:wrap}.bul .erow .t{flex:1 1 190px}'}catch(e){}})();

