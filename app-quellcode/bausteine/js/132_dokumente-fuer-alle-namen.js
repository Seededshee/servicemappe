/* ⟪Baustein zeichen233⟫ */
/* ===== 2.33: Dokumente für alle Namen =====
   Bisher kannten die PDFs auf Deutsch, Englisch, Französisch und Italienisch nur westeuropäische Buchstaben: Aus «Kovačević», «Şahin»
   oder «Łukasz» wurde «Kova?evi?», aus «1 MΩ» «1 M?», und unsichtbare Zeichen aus kopierten Telefonnummern druckten ebenfalls Fragezeichen.
   Jetzt holt jede Schrift ein fehlendes Zeichen aus der passenden Zusatzschrift (gleiche Gestaltung zuerst). Emojis fallen weg.
   Dazu: lange Adressen brechen im Adressfeld um, der Zahlteil hält die Vorgaben von SIX ein (Zeichen, Längen, Platz),
   und eine Rechnung ohne Betrag hat keinen Einzahlungsschein mehr. */
var ZS_TTF={cr:'Z1:⟦z64 schriften/CardoZusatz-Regular.ttf⟧',cb:'Z1:⟦z64 schriften/CardoZusatz-Bold.ttf⟧',ci:'Z1:⟦z64 schriften/CardoZusatz-Italic.ttf⟧',yr:'Z1:⟦z64 schriften/DavidsZeichen-Regular.ttf⟧',yb:'Z1:⟦z64 schriften/DavidsZeichen-Bold.ttf⟧'};
var ZS_WIN={};'\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178'.split('').forEach(function(c){ZS_WIN[c.charCodeAt(0)]=1});
var ZS_EINFACH=/^[\x0a\x20-\x7e\u00a0-\u00ac\u00ae-\u00ff]*$/,ZS_ARAB=/[\u0600-\u06FF\u0750-\u077F]/;
function zsHat(f,cp){if((cp>=32&&cp<=126)||(cp>=160&&cp<=255)||cp===0x200C||cp===0x200D)return true;var M=f.__zsM||(f.__zsM={});if(M[cp]!==undefined)return M[cp];
  var F=f.embedder&&f.embedder.font,ok;try{ok=F&&typeof F.hasGlyphForCodePoint==='function'?!!F.hasGlyphForCodePoint(cp):!!ZS_WIN[cp]}catch(e){ok=!!ZS_WIN[cp]}return M[cp]=ok}
/* Zusatzschrift eines Dokuments, erst beim ersten Gebrauch geladen; im PDF landen nur die benutzten Zeichen */
function zsSchrift(doc,id,ttf,ar){var L=doc.__zsF||(doc.__zsF={});if(L[id])return L[id];
  var b=ttfBytes(ttf),F=window.fontkit.create(b),ol=F.layout.bind(F);
  F.layout=ar?function(t){return ol(arVisual(t),{liga:false},'latn',undefined,'ltr')}:function(t,feat){return ol(t,feat||(/f[fijlt]/.test(t)?{liga:false}:undefined))};
  var pf=PDFLib.PDFFont.of(doc.context.nextRef(),doc,new PDFLib.CustomFontSubsetEmbedder(F,b));doc.fonts.push(pf);pf.__zsW=pf.widthOfTextAtSize.bind(pf);pf.__zsZ=1;return L[id]=pf}
function zsKette(art){var v=art.v,b=v==='b',K=[];
  if(art.s)K.push(['c'+v,ZS_TTF['c'+v]],['ls'+v,DOC_TTF['s'+v]],['ds'+v,DOC_TTF_AF['s'+v]]);else K.push(['l'+v,DOC_TTF[v]],['d'+v,DOC_TTF_AF[v]]);
  K.push(b?['yb',ZS_TTF.yb]:['yr',ZS_TTF.yr],b?['arb',AR_TTF_B,1]:['arr',AR_TTF_R,1],b?['hib',HI_TTF_B]:['hir',HI_TTF_R],b?['thb',TH_TTF_B]:['thr',TH_TTF_R],b?['jab',JA_TTF_B]:['jar',JA_TTF_R],b?['zhb',ZH_TTF_B]:['zhr',ZH_TTF_R]);return K}
function zsFinde(f,cp){var doc=f.doc,art=f.__zs;if(!doc||!art||!window.fontkit)return null;var M=doc.__zsC||(doc.__zsC={}),k=(art.s?'s':'')+art.v+cp;if(M[k]!==undefined)return M[k];
  var K=zsKette(art),r=null;
  /* grosse Schriften nur für ihre eigene Schrift laden */
  for(var i=0;i<K.length&&!r;i++){var id=K[i][0];if(/^hi/.test(id)&&!(cp>=0x900&&cp<=0x97F))continue;if(/^th/.test(id)&&!(cp>=0xE00&&cp<=0xE7F))continue;if(/^(ja|zh)/.test(id)&&!(cp>=0x2E80&&cp<=0xFFEF))continue;if(/^ar/.test(id)&&!(cp>=0x600&&cp<=0x7FF))continue;
    try{var z=zsSchrift(doc,id,K[i][1],K[i][2]);if(zsHat(z,cp))r=z}catch(e){console.warn('Zusatzschrift',id,e)}}
  return M[k]=r}
function zsFremd(f,t){if(!f.__zs||ZS_EINFACH.test(t))return false;if(f.embedder&&f.embedder.font&&ZS_ARAB.test(t)&&/^(ar|fa)$/.test(DOCLG||''))return false;
  for(var ch of t)if(ch!=='\n'&&!zsHat(f,ch.codePointAt(0)))return true;return false}
/* Text in Stücke je Schrift teilen. Steht Arabisch darin, setzt die arabische Schrift die ganze Zeile (Schreibrichtung) */
function zsLaeufe(f,t){if(ZS_ARAB.test(t)){var A=zsFinde(f,0x628);if(A){var s='';for(var c of t)s+=zsHat(A,c.codePointAt(0))?c:(zsGrund(c,A)||'');return [{f:A,t:s}]}}
  var R=[],cur=null;for(var ch of t){var cp=ch.codePointAt(0),g=(cp===0x200C||cp===0x200D)&&cur?cur.f:zsHat(f,cp)?f:zsFinde(f,cp);if(!g){g=f;ch=zsGrund(ch,f)||'?'}
    if(!cur||cur.f!==g){cur={f:g,t:''};R.push(cur)}cur.t+=ch}return R}
/* Laufweite, wie sie wirklich gedruckt wird: Die Standardschriften messen mit Unterschneidung, zeichnen aber ohne */
function zsVor(f,t,s){var F=f.embedder&&f.embedder.font;if(!F||typeof F.getWidthOfGlyph!=='function')return f.__zsW(t,s);
  var M=f.__zsV||(f.__zsV={}),w=0;for(var ch of t){if(M[ch]===undefined)M[ch]=f.__zsW(ch,1000);w+=M[ch]}return w*s/1000}
function zsGrund(ch,f){var d='';try{d=ch.normalize('NFD').replace(/[\u0300-\u036f]/g,'')}catch(e){}if(!d||d===ch)return '';for(var c of d)if(!zsHat(f,c.codePointAt(0)))return '';return d}
function zsBereit(f,art){if(!f||f.__zs||f.__zsZ)return f;f.__zs=art;var w=f.widthOfTextAtSize.bind(f);f.__zsW=w;
  f.widthOfTextAtSize=function(t,s){t=String(t);if(!zsFremd(f,t))return w(t,s);return zsLaeufe(f,t).reduce(function(z,r){return z+zsVor(r.f,r.t,s)},0)};return f}
/* Zeichen, die es als Bild oder Steuerzeichen gibt, aber in keiner Schrift: weglassen statt «?» */
function zsBild(cp){return cp>=0x1F000||(cp>=0x2190&&cp<=0x2BFF)||cp===0x20E3||(cp>=0xFE00&&cp<=0xFE0F)||(cp>=0xE000&&cp<=0xF8FF)||cp===0x3030||cp===0x303D||cp===0x3297||cp===0x3299||cp<32||(cp>=127&&cp<160)}
function zsText(s){try{s=s.normalize('NFC')}catch(e){}
  s=s.replace(/\r\n?/g,'\n').replace(/\t/g,' ').replace(/\u2026/g,'...').replace(/[\u2212\u2010\u2011]/g,'-').replace(/[\u2000-\u200A\u202F\u205F]/g,' ').replace(/\uF0B7/g,'\u2022').replace(/[\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g,'');
  return s.replace(/[\u200C\u200D]/g,function(m,i,g){return /[\u0600-\u06FF\u0900-\u097F]/.test(g.charAt(i-1))?m:''})}
function zsSauber(font,s){s=String(s==null?'':s);if(ZS_EINFACH.test(s))return s;s=zsText(s);if(ZS_EINFACH.test(s))return s;
  var ar=ZS_ARAB.test(s)&&/^(ar|fa)$/.test(DOCLG||''),out='',weg=false;
  for(var ch of s){if(ch==='\n'){out+=ch;continue}var cp=ch.codePointAt(0);if(zsHat(font,cp)||(!ar&&zsFinde(font,cp))){out+=ch;continue}
    var g=zsGrund(ch,font);if(g){out+=g;continue}if(zsBild(cp)||ar){weg=true;continue}out+=cp===0x2192||cp===0x21D2?'->':'?'}
  return weg?out.replace(/ {2,}/g,' ').replace(/ +([,.;:!?])/g,'$1').replace(/(^|\n) +/g,'$1').replace(/ +(\n|$)/g,'$1'):out}
(function(){if(!window.PDFLib||!PDFLib.PDFDocument||typeof ttfBytes!=='function')return;var P=PDFLib.PDFDocument.prototype,eV=P.embedFont;
  P.embedFont=async function(f){var r=await eV.apply(this,arguments);try{if(typeof f==='string')zsBereit(r,{s:/Times/.test(f)?1:0,v:/Bold/.test(f)?'b':/Oblique|Italic/.test(f)?'i':'r'});
      if(this.__ttfS)for(var q of ['r','b','i'])zsBereit(this.__ttfS[q],{s:1,v:q})}catch(e){console.warn('Zusatzschrift',e)}return r};
  if(typeof smEmbedFont==='function'){var sV=smEmbedFont;smEmbedFont=function(doc,spec){var r=sV.apply(this,arguments);try{var fs=smFontSpecs()||{};zsBereit(r,{s:1,v:spec===fs.b?'b':spec===fs.i?'i':'r'})}catch(e){}return r}}
  var ZS_TC=0,G=PDFLib.PDFPage.prototype,dV=G.drawText;
  if(typeof smSpaced==='function'){var spV=smSpaced;smSpaced=function(p,s,x,y,size,font,color,tc){var a=ZS_TC;ZS_TC=+tc||0;try{return spV.apply(this,arguments)}finally{ZS_TC=a}}}
  G.drawText=function(t,o){var f=o&&o.font,self=this;t=String(t);if(!f||!f.__zs||!zsFremd(f,t))return dV.apply(this,arguments);
    var x=o.x==null?this.x:o.x,y=o.y==null?this.y:o.y,sz=o.size||this.fontSize||24,w=o.rotate?PDFLib.toRadians(o.rotate):0,lh=o.lineHeight||sz*1.2;
    t.split('\n').forEach(function(z,n){var dx=0;zsLaeufe(f,z).forEach(function(r){if(!r.t)return;var q={};for(var k in o)q[k]=o[k];q.font=r.f;q.x=x+Math.cos(w)*dx+Math.sin(w)*n*lh;q.y=y+Math.sin(w)*dx-Math.cos(w)*n*lh;dV.call(self,r.t,q);dx+=zsVor(r.f,r.t,sz)+ZS_TC*r.t.length})})}})();

/* ---------- Adressfeld: lange Namen brechen um, statt aus dem Blatt zu laufen (Fenster des Couverts: 8 Zeilen, 80 mm) ---------- */
var letterDocV233=letterDoc;
letterDoc=async function(){var w=await letterDocV233.apply(this,arguments);try{zsAdresse(w)}catch(e){console.warn('Adressfeld',e)}return w};
function zsAdresse(w){var st=w.st,mm=w.mm,F=w.F,FS=w.FS;
  w.address=function(k){var ax=118*mm,br=80*mm,ay=w.H-50*mm,p=w.page,kl=FS?FS.r:F.r,ks=FS?6.3:6.5,abs=w.clean([st.firma,[st.kStrasse,st.kHausnr].filter(Boolean).join(' '),[st.kPlz,st.kOrt].filter(Boolean).join(' ')].filter(Boolean).join(', '));
    while(ks>4.6&&kl.widthOfTextAtSize(abs,ks)>br)ks-=0.1;while(abs.length>4&&kl.widthOfTextAtSize(abs,ks)>br)abs=abs.slice(0,-2).replace(/[ ,.]+$/,'')+'.';
    p.drawText(abs,{x:ax,y:ay,size:ks,font:kl,color:w.grey});p.drawLine({start:{x:ax,y:ay-2},end:{x:ax+kl.widthOfTextAtSize(abs,ks),y:ay-2},thickness:0.3,color:FS?w.steM:w.grey});
    var sz=FS?11.2:10.5,lh=FS?14:13.5,Z=adresseZeilen(k).map(function(z){return w.clean(z)}),L,um=function(){L=[];Z.forEach(function(z){pdfWrap(F.r,z,sz,br).forEach(function(l){if(l)L.push(l)})})};um();
    while(L.length*lh>8*14&&sz>8){sz-=0.4;lh=sz*1.25;um()}
    var yy=ay-(FS?14.5:14);L.slice(0,11).forEach(function(l){p.drawText(l,{x:ax,y:yy,size:sz,font:F.r,color:w.ink});yy-=lh});w.y=w.H-98*mm}}

/* ---------- Zahlteil nach den Vorgaben von SIX (IG QR-Rechnung 2.3/2.4) ----------
   Erlaubt sind Basic Latin, Latin-1, Latin Extended-A, Ș ș Ț ț und €; Name und Strasse 70, Ort 35, Nummer und PLZ 16, Mitteilung 140 Zeichen.
   Auf dem Empfangsschein dürfen Strasse und Hausnummer bei Platzmangel fehlen, die Schrift darf bis 6 Punkt klein werden. */
function zsQrText(s,max){s=zsText(String(s==null?'':s)).replace(/\s+/g,' ');var out='';
  for(var ch of s){var c=ch.codePointAt(0);if((c>=32&&c<=126)||(c>=160&&c<=0x17F)||(c>=0x218&&c<=0x21B)||c===0x20AC){out+=ch;continue}
    var e={0x2018:"'",0x2019:"'",0x201A:"'",0x201C:'"',0x201D:'"',0x201E:'"',0x2013:'-',0x2014:'-',0x2022:'-'}[c];if(e){out+=e;continue}
    try{var d=ch.normalize('NFD').replace(/[\u0300-\u036f]/g,'');if(d!==ch&&/^[\x20-\x7e\u00a0-\u017f]+$/.test(d))out+=d}catch(x){}}
  out=out.replace(/ {2,}/g,' ').trim();return out.length>max?out.slice(0,max).trim():out}
function zsQrAdr(x){return x?Object.assign({},x,{name:zsQrText(x.name,70),strasse:zsQrText(x.strasse,70),nr:zsQrText(x.nr,16),plz:zsQrText(x.plz,16),ort:zsQrText(x.ort,35)}):x}
function zsQrDaten(d){return Object.assign({},d,{cr:zsQrAdr(d.cr),db:zsQrAdr(d.db),msg:zsQrText(d.msg,140)})}
/* Angaben des Empfangsscheins so setzen, dass sie bis zur Zeile «Währung» Platz haben */
function zsScheinZeilen(d,font,clean,ref){var mm=72/25.4,plz=function(x){return [x.plz,x.ort].filter(Boolean).join(' ')},str=function(x){return [x.strasse,x.nr].filter(Boolean).join(' ')};
  for(var v=0;v<8;v++){var sz=v<4?8:v<6?7:6,lh=sz===8?3.4:sz===7?3:2.6,oD=v>=1,oC=v>=2,nz=v>=7?1:v>=3?2:3;
    var um=function(l,n){var L=pdfWrap(font,clean(l),sz,52*mm).filter(Boolean);if(L.length>n){L=L.slice(0,n);while(L[n-1].length>1&&font.widthOfTextAtSize(L[n-1]+'...',sz)>52*mm)L[n-1]=L[n-1].slice(0,-1);L[n-1]+='...'}return L};
    var cr=[QRB.fmtIban(d.iban)],db=[];um(d.cr.name,nz).forEach(function(l){cr.push(l)});if(!oC)um(str(d.cr),2).forEach(function(l){cr.push(l)});um(plz(d.cr),nz>1?2:1).forEach(function(l){cr.push(l)});
    if(d.db){um(d.db.name,nz).forEach(function(l){db.push(l)});if(!oD)um(str(d.db),2).forEach(function(l){db.push(l)});um(plz(d.db),nz>1?2:1).forEach(function(l){db.push(l)})}
    var ende=17+3.2+cr.length*lh+2.2+(ref?3.2+5.6:0)+3.2+(d.db?db.length*lh:20);if(ende<=66.6||v===7)return {cr:cr,db:db,sz:sz,lh:lh}}}

/* ---------- Nichts zu bezahlen: kein Einzahlungsschein und keine Zahlungsfrist ---------- */
var reVollV233=reVoll;
reVoll=function(a,re,t){var v=reVollV233.apply(this,arguments);if(v)return v;try{return t&&Array.isArray(re.positionen)&&!t.offen&&!(+re._mahnZuschlag>0)&&(+t.total||0)<=0.004?1:0}catch(e){return 0}};
var qrDatenV233=qrDaten;
qrDaten=function(){var d=qrDatenV233.apply(this,arguments);return d&&d.amount==null&&!(arguments[2]&&arguments[2].offen)?null:d};
/* Brief zu einer Rechnung über 0.– (zum Beispiel Garantie) oder mit einem Guthaben: ein passender Satz statt «CHF 0.00 in Rechnung zu stellen» */
var ZS_NULL={de:['Für Sie entstehen keine Kosten. Die Einzelheiten finden Sie auf der folgenden Seite.','Zu Ihren Gunsten ergibt sich ein Betrag von {0}. Die Einzelheiten finden Sie auf der folgenden Seite.'],
en:['There is no charge for you. You will find the details on the following page.','There is a credit of {0} in your favour. You will find the details on the following page.'],
fr:['Vous n’avez rien à payer. Vous trouverez les détails à la page suivante.','Un montant de {0} est en votre faveur. Vous trouverez les détails à la page suivante.'],
it:['Per lei non ci sono costi. I dettagli si trovano alla pagina seguente.','Risulta un importo di {0} a suo favore. I dettagli si trovano alla pagina seguente.'],
es:['No tiene que pagar nada. Encontrará los detalles en la página siguiente.','Resulta un importe de {0} a su favor. Encontrará los detalles en la página siguiente.'],
nl:['Er zijn voor u geen kosten. De details vindt u op de volgende pagina.','Er is een bedrag van {0} in uw voordeel. De details vindt u op de volgende pagina.'],
ru:['Для вас расходов нет. Подробности вы найдёте на следующей странице.','В вашу пользу получается сумма {0}. Подробности вы найдёте на следующей странице.'],
fi:['Teille ei synny kustannuksia. Tarkemmat tiedot ovat seuraavalla sivulla.','Hyväksenne jää {0}. Tarkemmat tiedot ovat seuraavalla sivulla.'],
hr:['Za vas nema troškova. Pojedinosti ćete naći na sljedećoj stranici.','U vašu korist ostaje iznos od {0}. Pojedinosti ćete naći na sljedećoj stranici.'],
tr:['Sizin için bir ücret doğmamaktadır. Ayrıntıları bir sonraki sayfada bulabilirsiniz.','Lehinize {0} tutarında bir bakiye bulunmaktadır. Ayrıntıları bir sonraki sayfada bulabilirsiniz.'],
ha:['Babu kuɗin da za ku biya. Za ku sami cikakken bayani a shafi na gaba.','Kuna da ragowar kuɗi na {0} a gare ku. Za ku sami cikakken bayani a shafi na gaba.'],
yo:['Ẹ kò ní san owó kankan. Ẹ ó rí àlàyé ní ojú ìwé tó kàn.','Owó {0} wà fún yín. Ẹ ó rí àlàyé ní ojú ìwé tó kàn.'],
ig:['Ị gaghị akwụ ụgwọ ọ bụla. Ị ga-ahụ nkọwa na peeji na-esote.','E nwere ego {0} dịịrị gị. Ị ga-ahụ nkọwa na peeji na-esote.'],
ar:['لا تترتب عليكم أي تكاليف. تجدون التفاصيل في الصفحة التالية.','يوجد لصالحكم مبلغ قدره {0}. تجدون التفاصيل في الصفحة التالية.'],
hi:['आपको कोई भुगतान नहीं करना है। विवरण अगले पृष्ठ पर है।','आपके पक्ष में {0} की राशि बनती है। विवरण अगले पृष्ठ पर है।'],
pl:['Nie ponoszą Państwo żadnych kosztów. Szczegóły znajdują się na następnej stronie.','Na Państwa korzyść przypada kwota {0}. Szczegóły znajdują się na następnej stronie.'],
tl:['Wala po kayong babayaran. Nasa susunod na pahina ang mga detalye.','May halagang {0} na pabor sa inyo. Nasa susunod na pahina ang mga detalye.'],
zh:['您無需支付任何費用。詳細內容請見下一頁。','帳上有 {0} 的餘額歸您。詳細內容請見下一頁。'],
fa:['هزینه‌ای برای شما ندارد. جزئیات را در صفحهٔ بعد می‌یابید.','مبلغ {0} به نفع شماست. جزئیات را در صفحهٔ بعد می‌یابید.'],
sv:['Det blir inga kostnader för dig. Detaljerna finns på nästa sida.','Du har {0} till godo. Detaljerna finns på nästa sida.'],
nb:['Det blir ingen kostnader for deg. Detaljene finner du på neste side.','Du har {0} til gode. Detaljene finner du på neste side.'],
is:['Þú þarft ekkert að greiða. Nánari upplýsingar eru á næstu síðu.','Þú átt inni {0}. Nánari upplýsingar eru á næstu síðu.'],
cs:['Nevznikají Vám žádné náklady. Podrobnosti najdete na následující straně.','Ve Váš prospěch zbývá částka {0}. Podrobnosti najdete na následující straně.'],
sk:['Nevznikajú Vám žiadne náklady. Podrobnosti nájdete na nasledujúcej strane.','Vo Váš prospech zostáva suma {0}. Podrobnosti nájdete na nasledujúcej strane.'],
sl:['Za vas ni stroškov. Podrobnosti najdete na naslednji strani.','V vaše dobro ostane znesek {0}. Podrobnosti najdete na naslednji strani.'],
mk:['За вас нема трошоци. Деталите ги наоѓате на следната страница.','Во ваша корист останува износ од {0}. Деталите ги наоѓате на следната страница.'],
ja:['お客様のご負担はございません。詳細は次のページをご覧ください。','お客様へのご返金額は {0} です。詳細は次のページをご覧ください。'],
th:['ท่านไม่มีค่าใช้จ่าย ดูรายละเอียดได้ในหน้าถัดไป','มียอดเงิน {0} คืนให้ท่าน ดูรายละเอียดได้ในหน้าถัดไป'],
af:['Daar is geen koste vir u nie. Die besonderhede is op die volgende bladsy.','Daar is ’n bedrag van {0} in u guns. Die besonderhede is op die volgende bladsy.'],
zu:['Akukho okumele ukukhokhe. Imininingwane isekhasini elilandelayo.','Kunemali engu-{0} eyakho. Imininingwane isekhasini elilandelayo.'],
st:['Ha ho letho leo o tlamehang ho le lefa. Dintlha di leqepheng le latelang.','Ho na le tjhelete ya {0} e leng ya hao. Dintlha di leqepheng le latelang.'],
xh:['Akukho nto kufuneka uyihlawule. Iinkcukacha zikwiphepha elilandelayo.','Kukho imali eyi-{0} eyeyakho. Iinkcukacha zikwiphepha elilandelayo.']};
var briefVorschlagV233=briefVorschlag;
briefVorschlag=function(a,re,t,st){var txt=briefVorschlagV233.apply(this,arguments);try{var T=(t&&+t.total)||0;if(T>0.004||(t&&t.offen)||!(re&&(re.positionen||[]).length))return txt;var lg=aLang(a),en=lg==='en',Z=ZS_NULL[lg]||ZS_NULL.de,L=String(txt).split('\n\n'),A=(en?['For our services','For the goods delivered']:[t_('Für unsere Leistungen'),t_('Für die gelieferte Ware')]).map(function(x){return String(x).trim()});
    for(var i=1;i<L.length;i++)if(A.some(function(x){return x&&L[i].indexOf(x)===0})||L[i].indexOf('CHF '+chf(T))>=0){L[i]=T<-0.004?Z[1].replace('{0}','CHF '+chf(-T)):Z[0];break}
    return L.join('\n\n')}catch(e){return txt}};

