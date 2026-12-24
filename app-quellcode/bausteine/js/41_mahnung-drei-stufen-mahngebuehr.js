/* ===== 1.74 – Mahnung: drei Stufen, Mahngebühr, Verzugszins, Zusatzgebühr nach einem Jahr, je offenen Teil =====
   1. Mahnung freundlich, ohne Kosten. Ab der 2. Mahnung: Mahngebühr (einmalig, Vorgabe CHF 150) und Verzugszins 5 % p. a.
   (einfach, ab Fälligkeit, nur auf den offenen Betrag, nicht auf die Gebühr), direkt berechnet und zur offenen Summe addiert.
   Die 2. Mahnung kündigt an, dass nach einem Jahr Verzug eine Zusatzgebühr für den Aufwand dazukommt.
   3. Mahnung erst, wenn die 2. Mahnung verschickt ist und der Verzug ein Jahr dauert: Verzugszins für das erste Jahr und
   «Auftragsberücksichtigte Zusatzgebühr …» = 5 % p. a. auf (offener Betrag + Zins des ersten Jahres) für die Zeit danach,
   abgerundet auf CHF 10. Geteilte Rechnungen (Installation/Geräte): die Mahnung enthält nur die offenen Teile, je mit Zahlteil. */
STUFE_LABEL.push('3. Mahnung');STUFE_LABEL_EN.push('3rd reminder');
var VERZUG_PCT=5;
function mahnGebuehr(st){var v=(st||settings()).mahnGebuehr;return (v!=null&&v!==''&&isFinite(+v)&&+v>=0)?+v:150}
function verzugTage(re,datum,st){var f=faelligISO(re,st||settings()),d0=Date.parse(f+'T12:00:00'),d1=Date.parse((datum||todayISO())+'T12:00:00');return Math.max(0,Math.round((d1-d0)/86400000))}
function mahnCalc(P,stf,tage,st,mitGeb){var j=VERZUG_PCT/100,g=(stf>=2&&mitGeb!==false&&P>0)?mahnGebuehr(st):0,z=0,zus=0,zt=0;
  if(stf>=2&&P>0){zt=stf>=3?Math.min(tage,365):tage;z=vkR05(P*j*zt/365);if(stf>=3&&tage>365)zus=Math.floor(P*(1+j)*j*(tage-365)/365/10)*10}
  return {P:r2(P),gebuehr:g,zins:z,zinsTage:zt,zus:zus,tage:tage,total:r2(P+g+z+zus)}}
/* Wurde die Rechnung geteilt verschickt? (gleiche Regel wie reSplitNoetig) */
function mahnSplit(a,re){if(!re||!Array.isArray(re.positionen)||!re.positionen.length||(+re.anzahlung||0)>0||teilrechnungen(a).length)return false;
  var d=false,p=false;re.positionen.forEach(function(x){if(posKat(x)==='d')d=true;else p=true});return d&&p}
function mahnTeile(a,re,st,stf,datum){var suf=reSuffixNeu(re),base=String(reNrMitKennung(re)),tb=re.teilBezahlt||{},out={},first=true,tage=verzugTage(re,datum,st),alle=!!(tb.d&&tb.p);
  ['d','p'].forEach(function(kat){if(tb[kat]&&!alle)return;var pos=re.positionen.filter(function(x){return posKat(x)===kat});
    var t=totals({positionen:pos,rabatt:re.rabatt,aufschlagAn:re.aufschlagAn,aufschlagPct:re.aufschlagPct});
    out[kat]=Object.assign(mahnCalc(t.total,stf,tage,st,first),{nr:base+suf[kat]});first=false});return out}
function mahnGesamt(a,re,t,st,stf,datum){
  if(mahnSplit(a,re)){var mt=mahnTeile(a,re,st,stf,datum),ks=Object.keys(mt),s={nrs:ks.map(function(k){return mt[k].nr}),P:0,gebuehr:0,zins:0,zus:0,total:0,abz:0,tage:verzugTage(re,datum,st),teile:mt};
    ks.forEach(function(k){['P','gebuehr','zins','zus','total'].forEach(function(f){s[f]=r2(s[f]+mt[k][f])})});s.zinsTage=ks.length?mt[ks[0]].zinsTage:0;return s}
  var abz=r2((+re.anzahlung||0)+teilSumme(a)),c=mahnCalc(Math.max(0,r2((t.total||0)-abz)),stf,verzugTage(re,datum,st),st,true);c.nrs=[reNrMitKennung(re)];c.abz=abz;return c}
function mahn3Moeglich(re){return !!re&&reStufeVerschickt(re,2)&&verzugTage(re,todayISO())>=365}
function mahnDatum(re,stf){return re.mahnAt&&re.mahnAt[stf]?isoOf(re.mahnAt[stf]):todayISO()}
/* Briefe */
mahnVorschlag=function(a,re,t,st,stf,faellig){
  if(aLang(a)==='en')return mahnVorschlagEn(a,re,t,st,stf,faellig);
  var k=kundeOf(a),p=[anredeZeile(k,DOCLG)+','],rd=fmtDate(re.datum),qr=st.iban&&QRB.ibanValid(st.iban),g=mahnGesamt(a,re,t,st,stf,mahnDatum(re,stf)),mehr=g.nrs.length>1;
  var rech=(mehr?t_('Rechnungen ','a')+g.nrs.join(t_(' und ')):t_('Rechnung ','a')+g.nrs[0])+t_(' vom ')+rd,betr=(g.abz>0.004?t_('den Restbetrag von CHF '):(mehr?t_('insgesamt CHF '):t_('CHF ')))+chf(g.P);
  var beil=mehr?t_('Die Rechnungen mit allen Positionen')+(qr?t_(' und den QR-Zahlteilen'):''):t_('Die Rechnung mit allen Positionen')+(qr?t_(' und dem QR-Zahlteil'):''),tel=st.telefon?t_(' unter ')+st.telefon:'';
  var BM=function(kk,m,q){return brMahn(kk,{nrs:g.nrs,d:rd,b:g.P,rest:g.abz>0.004,m:m,q:q})},mAm=function(n){return re.mahnAt&&re.mahnAt[n]?fmtDate(isoOf(re.mahnAt[n])):''};
  if(stf===1){
    p.push(BM('b1')||t_('bei der Durchsicht unserer Zahlungseingänge haben wir festgestellt, dass unsere ')+rech+t_(' über ')+betr+t_(' noch offen ')+(mehr?t_('sind. Vielleicht sind sie'):t_('ist. Vielleicht ist sie'))+t_(' im Alltag untergegangen.'));
    p.push(t_('Wir bitten Sie, den Betrag bis zum ')+fmtDate(faellig)+t_(' zu überweisen. ')+(BM('f','',!qr?'':mehr?t_(' und den QR-Zahlteilen'):t_(' und dem QR-Zahlteil'))||beil+(mehr?t_(' finden Sie auf den folgenden Seiten.'):t_(' finden Sie auf der folgenden Seite.'))));
    p.push(t_('Sollte sich Ihre Zahlung mit diesem Schreiben gekreuzt haben, betrachten Sie es bitte als gegenstandslos. Bei Fragen zur Rechnung sind wir gerne für Sie da.'));
  }else if(stf===2){
    var m1=re.mahnAt&&re.mahnAt[1]?t_(' vom ')+fmtDate(isoOf(re.mahnAt[1])):'';
    p.push(BM('b2',mAm(1))||t_('trotz unserer Zahlungserinnerung')+m1+' '+(mehr?t_('sind die '):t_('ist die '))+rech+t_(' über ')+betr+t_(' leider noch nicht beglichen. Haben Sie unsere 1. Mahnung erhalten?'));
    p.push(t_('Wir verrechnen nun eine Mahngebühr von CHF ')+chf(g.gebuehr)+t_(' und den Verzugszins von ')+VERZUG_PCT+t_(' % pro Jahr')+(g.zins>0?t_(' (bis heute CHF ')+chf(g.zins)+')':'')+t_('. Offen sind damit CHF ')+chf(g.total)+t_('. Bitte überweisen Sie den Betrag bis spätestens ')+fmtDate(faellig)+brPunkt()+(BM('n','',!qr?'':mehr?t_(' und den QR-Zahlteilen'):t_(' und dem QR-Zahlteil'))||beil+(mehr?' liegen erneut bei.':t_(' liegt erneut bei.'))));
    p.push(t_('Ist eine Zahlung bis dahin nicht möglich oder haben Sie Fragen? Rufen Sie uns')+tel+t_(' an – gemeinsam finden wir eine Lösung.'));
    p.push(t_('Bitte beachten Sie: Bleibt die Zahlung aus, rückt die Betreibung näher. Sollte sich Ihre Zahlung mit diesem Schreiben gekreuzt haben, betrachten Sie es bitte als gegenstandslos.'));
  }else{
    var m2=re.mahnAt&&re.mahnAt[2]?t_(' vom ')+fmtDate(isoOf(re.mahnAt[2])):'';
    p.push(BM('b3',mAm(2))||t_('trotz unserer 2. Mahnung')+m2+' '+(mehr?t_('sind die '):t_('ist die '))+rech+t_(' seit über einem Jahr offen.'));
    p.push(t_('Wie in der 2. Mahnung angekündigt, verrechnen wir nach Ablauf eines Jahres zusätzlich die auftragsberücksichtigte Zusatzgebühr')+(g.zus>0?t_(' von CHF ')+chf(g.zus):'')+t_('. Mit Mahngebühr und Verzugszins sind damit CHF ')+chf(g.total)+t_(' offen; die Aufstellung finden Sie auf der folgenden Seite.'));
    p.push(t_('Bitte überweisen Sie den Betrag bis spätestens ')+fmtDate(faellig)+t_('. Ohne Zahlung leiten wir die Betreibung ein. Für eine Lösung erreichen Sie uns')+tel+'.');
  }
  return p.join('\n\n')};
mahnVorschlagEn=function(a,re,t,st,stf,faellig){
  var k=kundeOf(a),p=[anredeZeile(k,'en')+','],rd=fmtDate(re.datum),qr=st.iban&&QRB.ibanValid(st.iban),g=mahnGesamt(a,re,t,st,stf,mahnDatum(re,stf)),mehr=g.nrs.length>1;
  var rech=(mehr?'invoices '+g.nrs.join(' and '):'invoice '+g.nrs[0])+' dated '+rd,betr=(g.abz>0.004?'the remaining balance of CHF ':(mehr?'a total of CHF ':'CHF '))+chf(g.P),tel=st.telefon?' on '+st.telefon:'';
  if(stf===1){
    p.push('While reviewing our incoming payments we noticed that our '+rech+' for '+betr+(mehr?' are':' is')+' still open. Perhaps '+(mehr?'they':'it')+' got lost in the daily routine.');
    p.push('We kindly ask you to transfer the amount by '+fmtDate(faellig)+'. You will find the invoice'+(mehr?'s':'')+' with all items'+(qr?' and the QR payment part'+(mehr?'s':''):'')+' on the following page'+(mehr?'s':'')+'.');
    p.push('If your payment has crossed with this letter, please disregard it. We will be happy to answer any questions about the invoice.');
  }else if(stf===2){
    p.push('Despite our payment reminder, our '+rech+' for '+betr+(mehr?' have':' has')+' unfortunately not yet been settled. Did you receive our 1st reminder?');
    p.push('We now charge a reminder fee of CHF '+chf(g.gebuehr)+' and default interest of '+VERZUG_PCT+' % per year'+(g.zins>0?' (CHF '+chf(g.zins)+' to date)':'')+'. The amount due is therefore CHF '+chf(g.total)+'. Please transfer it by '+fmtDate(faellig)+' at the latest.');
    p.push('If payment by then is not possible or you have questions, please call us'+tel+' – together we will find a solution.');
    p.push('Please note: if payment is not made, debt collection proceedings come closer. If your payment has crossed with this letter, please disregard it.');
  }else{
    p.push('Despite our 2nd reminder, our '+rech+(mehr?' have':' has')+' been outstanding for more than a year.');
    p.push('As announced in the 2nd reminder, after one year we additionally charge the order-related additional fee'+(g.zus>0?' of CHF '+chf(g.zus):'')+'. Including the reminder fee and default interest, CHF '+chf(g.total)+' is now due; the breakdown is on the following page.');
    p.push('Please transfer the amount by '+fmtDate(faellig)+' at the latest. Without payment we will initiate debt collection proceedings. To find a solution, please call us'+tel+'.');
  }
  return p.join('\n\n')};
mahnRecht=function(stf,faellig){var g=chf(mahnGebuehr());
  if(stf<=1)return 'Rechtlicher Hinweis: Mit dieser Mahnung befinden Sie sich in Zahlungsverzug (Art. 102 OR). Ab diesem Zeitpunkt können wir einen Verzugszins von 5 % pro Jahr verrechnen (Art. 104 OR).';
  if(stf===2)return 'Rechtlicher Hinweis: Sie befinden sich in Zahlungsverzug (Art. 102 OR). Wir verrechnen eine Mahngebühr von CHF '+g+' und ab Fälligkeit einen Verzugszins von 5 % pro Jahr (Art. 104 OR). Dauert der Verzug länger als ein Jahr, verrechnen wir ab dann zusätzlich eine auftragsberücksichtigte Zusatzgebühr für den entstehenden Aufwand. Geht die Zahlung nicht bis zum '+fmtDate(faellig)+' ein, leiten wir ohne weitere Mitteilung die Betreibung ein. Die Betreibungskosten gehen zu Ihren Lasten (Art. 68 SchKG).';
  return 'Rechtlicher Hinweis: Sie befinden sich seit über einem Jahr in Zahlungsverzug (Art. 102 OR). Verrechnet werden die Mahngebühr, der Verzugszins von 5 % pro Jahr für das erste Jahr (Art. 104 OR) und die auftragsberücksichtigte Zusatzgebühr gemäss der Erklärung auf der 2. Mahnung. Geht die Zahlung nicht bis zum '+fmtDate(faellig)+' ein, leiten wir ohne weitere Mitteilung die Betreibung ein. Die Betreibungskosten gehen zu Ihren Lasten (Art. 68 SchKG).'};
mahnRechtEn=function(stf,faellig){var g=chf(mahnGebuehr());
  if(stf<=1)return 'Legal notice: With this reminder you are in default of payment (Art. 102 CO). From this point on we may charge default interest of 5 % per year (Art. 104 CO).';
  if(stf===2)return 'Legal notice: You are in default of payment (Art. 102 CO). We charge a reminder fee of CHF '+g+' and default interest of 5 % per year from the due date (Art. 104 CO). If the default lasts longer than one year, we will additionally charge an order-related additional fee for the resulting effort from then on. If payment is not received by '+fmtDate(faellig)+', we will initiate debt collection proceedings without further notice. The costs of the proceedings are at your expense (Art. 68 DEBA).';
  return 'Legal notice: You have been in default of payment for more than one year (Art. 102 CO). We charge the reminder fee, default interest of 5 % per year for the first year (Art. 104 CO) and the order-related additional fee as announced in the 2nd reminder. If payment is not received by '+fmtDate(faellig)+', we will initiate debt collection proceedings without further notice. The costs of the proceedings are at your expense (Art. 68 DEBA).'};
/* E-Mail ab der 2. Mahnung */
var rechnungMailTextV173=rechnungMailText;
rechnungMailText=function(a,stf){if(!(stf>=2))return rechnungMailTextV173.apply(this,arguments);
  var en=aLang(a)==='en',k=kundeOf(a),re=ensureRechnung(a),st=settings(),t=totals(re),g=mahnGesamt(a,re,t,st,stf,mahnDatum(re,stf)),mehr=g.nrs.length>1,faellig=reFaelligISO(re,st),qr=st.iban&&QRB.ibanValid(st.iban),L=[anredeZeile(k,aLang(a))+',',''];
  var rd=fmtDate(re.datum),betr=(g.abz>0.004?t_('den Restbetrag von CHF '):(mehr?t_('insgesamt CHF '):t_('CHF ')))+chf(g.P),BM=function(kk){return en?'':brMahn(kk,{nrs:g.nrs,d:rd,b:g.P,rest:g.abz>0.004,q:qr?t_(' mit dem QR-Zahlteil'):''})},betrE=(g.abz>0.004?'the remaining balance of CHF ':(mehr?'a total of CHF ':'CHF '))+chf(g.P);
  if(en){if(stf===2)L.push('Despite our payment reminder, '+(mehr?'invoices '+g.nrs.join(' and ')+' dated '+rd+' for '+betrE+' have':'invoice '+g.nrs[0]+' dated '+rd+' for '+betrE+' has')+' unfortunately not yet been settled. Please find attached the 2nd reminder'+(qr?' with the QR payment part':'')+'.','','Including the reminder fee of CHF '+chf(g.gebuehr)+' and default interest of 5 %, CHF '+chf(g.total)+' is due. Please transfer the amount by '+fmtDate(faellig)+' at the latest. If that is not possible, please call us – together we will find a solution.','');
    else L.push((mehr?'Invoices '+g.nrs.join(' and ')+' dated '+rd+' have':'Invoice '+g.nrs[0]+' dated '+rd+' has')+' been outstanding for more than a year. Please find attached the 3rd reminder'+(qr?' with the QR payment part':'')+'.','','CHF '+chf(g.total)+' is due (including the reminder fee, default interest and the order-related additional fee as announced in our 2nd reminder). Please transfer the amount by '+fmtDate(faellig)+' at the latest; without payment we will initiate debt collection proceedings.','');
    L.push('Kind regards','')}
  else{if(stf===2)L.push(BM('e2')||t_('trotz unserer Zahlungserinnerung ')+(mehr?t_('sind die Rechnungen ')+g.nrs.join(t_(' und ')):t_('ist die Rechnung ')+g.nrs[0])+t_(' vom ')+rd+t_(' über ')+betr+t_(' leider noch nicht beglichen. Im Anhang finden Sie die 2. Mahnung')+(qr?t_(' mit dem QR-Zahlteil'):'')+'.','',t_('Mit der Mahngebühr von CHF ')+chf(g.gebuehr)+t_(' und dem Verzugszins von 5 % sind CHF ')+chf(g.total)+t_(' offen. Wir bitten Sie, den Betrag bis spätestens ')+fmtDate(faellig)+t_(' zu überweisen. Ist das nicht möglich, rufen Sie uns bitte an – gemeinsam finden wir eine Lösung.'),'');
    else L.push(BM('e3')||(mehr?t_('die Rechnungen ')+g.nrs.join(t_(' und '))+t_(' vom ')+rd+t_(' sind'):t_('die Rechnung ')+g.nrs[0]+t_(' vom ')+rd+t_(' ist'))+t_(' seit über einem Jahr offen. Im Anhang finden Sie die 3. Mahnung')+(qr?t_(' mit dem QR-Zahlteil'):'')+'.','',t_('Offen sind CHF ')+chf(g.total)+t_(' (mit Mahngebühr, Verzugszins und der auftragsberücksichtigten Zusatzgebühr gemäss unserer 2. Mahnung). Bitte überweisen Sie den Betrag bis spätestens ')+fmtDate(faellig)+t_('; ohne Zahlung leiten wir die Betreibung ein.'),'');
    L.push(t_('Freundliche Grüsse'),'')}
  L.push.apply(L,mailSignatur());return L.join('\n')};
/* Schnappschuss: Beträge der Mahnung festhalten (alte PDFs bleiben, wie sie waren) */
var makeDocV173=makeDoc;
makeDoc=function(a,typ,e,opt){var d=makeDocV173.apply(this,arguments);
  try{if(typ==='rechnung'&&d&&d.stufe&&d.snap&&d.snap.rechnung){var s=d.snap,re=ensureRechnung(a),st=s.settings||settings(),datum=(s.brief&&s.brief.datum)||todayISO();
    if(mahnSplit(a,re)){s.mahnSplit=true;s.mahnTeile=mahnTeile(a,re,st,d.stufe,datum);s.teilBezahlt=clone(re.teilBezahlt||{})}
    else{var g=mahnGesamt(a,re,s.totals||totals(re),st,d.stufe,datum);s.rechnung._mahn=g;s.rechnung._mahnZuschlag=r2(g.gebuehr+g.zins+g.zus);if(s.qr)s.qr=qrDaten(a,s.rechnung,s.totals||totals(re),st,s.kunde,s.lang)}}}catch(err){console.error('Mahnung',err)}
  return d};
/* PDF: Gebühr, Zins und Zusatzgebühr unter dem Total; Platz dafür beim Seitenumbruch freihalten */
function mahnZeilenPdf(w,m,EN,stf){if(!m||!(m.gebuehr>0||m.zins>0||m.zus>0))return;
  var pl=function(l,v,b){if(w.FS)w.amount(l,v,b);else w.para(l+': '+v,b?11:10,b?{font:'b'}:{})};w.gap(2);
  if(m.gebuehr>0)pl(EN?'Reminder fee':t_('Mahngebühr'),'CHF '+chf(m.gebuehr));
  if(m.zins>0)pl((EN?'Default interest ':t_('Verzugszins '))+VERZUG_PCT+' % ('+(stf>=3&&m.zinsTage>=365?(EN?'1st year':t_('1. Jahr')):m.zinsTage+(EN?' days':t_(' Tage')))+')','CHF '+chf(m.zins));
  if(m.zus>0){var lab=EN?'Order-related additional fee as announced in the preceding 2nd reminder, after one year':t_('Auftragsberücksichtigte Zusatzgebühr gemäss der Erklärung auf vorgängiger 2. Mahnung nach Ablauf eines Jahres');
    if(w.FS){var f=w.F.r,ls=pdfWrap(f,w.clean(lab),w.RS,w.R-w.L-120);w.need(ls.length*13+6);
      ls.forEach(function(l,i){w.page.drawText(l,{x:w.R-260>w.L+20&&ls.length===1?w.R-260:w.L,y:w.y,size:w.RS,font:f,color:w.ink});
        if(i===ls.length-1){var vv=w.clean('CHF '+chf(m.zus));w.page.drawText(vv,{x:w.R-3-f.widthOfTextAtSize(vv,w.RS),y:w.y,size:w.RS,font:f,color:w.price})}w.y-=13});w.y-=2.5}
    else pl(lab,'CHF '+chf(m.zus))}
  if(w.FS)w.page.drawLine({start:{x:w.R-260,y:w.y+11},end:{x:w.R,y:w.y+11},thickness:0.6,color:w.steD});
  pl(EN?'Total amount due':t_('Total offen'),'CHF '+chf(m.total),true);w.gap(4)}
rechTail=function(re,snap){re=re||{};var a=+re.anzahlung||0,tl=((snap&&snap.teilrechnungen)||[]).length,n=(a>0?((Array.isArray(re.zahlZeilen)&&re.zahlZeilen.length)||1):0)+tl,h=n?10+(n+1)*15.5+4+((re.zahlZeilen||[]).filter(function(z){return String(z.t||'').length>40}).length+tl)*12.5:0,m=re._mahn;
  if(m&&(m.gebuehr>0||m.zins>0||m.zus>0))h+=6+((m.gebuehr>0?1:0)+(m.zins>0?1:0)+1)*15.5+(m.zus>0?3*13+3:0)+4;return h};
/* Oberfläche: bezahlte Teile einer geteilten Rechnung, 3. Mahnung als Erinnerung */
function teilPaidHTML(a,re){var suf=reSuffixNeu(re),base=reNrMitKennung(re),tb=re.teilBezahlt||{};
  return '<div class="grp" style="margin:16px 0 0"><span class="lab">Geteilte Rechnung: bezahlte Teile</span><span class="fhint">Die Mahnung enthält nur die offenen Teile, je mit eigenem Zahlteil.</span><div class="seg">'+
    [['d','Installation '+base+suf.d],['p','Geräte '+base+suf.p]].map(function(o){return '<button type="button" data-act="r-teilpaid" data-k="'+o[0]+'" aria-pressed="'+(!!tb[o[0]])+'">'+esc(o[1])+(tb[o[0]]?' · bezahlt':'')+'</button>'}).join('')+'</div></div>'}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="r-teilpaid"]');if(!b||b.disabled||typeof Auth==='undefined'||!Auth.unlocked)return;
  var a=A();if(!a||!a.rechnung)return;if(typeof pFinanzen==='function'&&!pFinanzen()){lehrlingStop('Zahlung vermerken');return}
  var re=a.rechnung,k=b.dataset.k,tb=re.teilBezahlt=re.teilBezahlt||{},suf=reSuffixNeu(re),nr=reNrMitKennung(re)+suf[k];
  if(tb[k]){delete tb[k];logEvent(a,'Teil '+nr+' wieder offen')}else{tb[k]=todayISO();logEvent(a,'Teil '+nr+' als bezahlt markiert')}
  if(tb.d&&tb.p&&!re.bezahltAt){re.bezahltAt=Date.now();re.bezahltAm=todayISO();logEvent(a,'Rechnung als bezahlt markiert (beide Teile)');toast('Beide Teile bezahlt: Rechnung als bezahlt markiert')}
  touch(a,{now:true,meta:true});vkRefresh()});
var naechsteSchritteV173=naechsteSchritte;
naechsteSchritte=function(a){var h=naechsteSchritteV173.apply(this,arguments);try{var re=a&&a.rechnung;
  if(re&&reVersandt(re)&&!reBezahlt(re)&&reStufe(re)<3&&mahn3Moeglich(re))
    h='<div class="step2 red"><p>Seit über einem Jahr in Verzug, die 2. Mahnung ist verschickt: jetzt die 3. Mahnung mit Zusatzgebühr vorbereiten.</p><div class="actions"><button class="btn primary" data-act="r-stufe" data-v="3">3. Mahnung setzen</button><button class="btn" data-act="asec" data-v="rech">Zur Rechnung</button></div></div>'+h.replace('<div class="step2"><p>Im Moment ist nichts offen.</p></div>','');
}catch(e){}return h};
/* Rechtlicher Hinweis klein und kursiv in einer dezenten Box */
function rechtBox(w,s){if(!w.FS){w.para(s,8,{color:w.grey,lh:10.5});return}
  var f=w.F.i,sz=7.6*(w.SF||1),pad=9,ls=pdfWrap(f,w.clean(s),sz,w.R-w.L-2*pad),h=ls.length*10.2+2*pad-2;w.need(h+4);
  var top=w.y+8;w.page.drawRectangle({x:w.L,y:top-h,width:w.R-w.L,height:h,borderColor:w.steM,borderWidth:0.4});
  var y=top-pad-7;ls.forEach(function(l){w.page.drawText(l,{x:w.L+pad,y:y,size:sz,font:f,color:w.grey});y-=10.2});w.y=top-h-10}

/* ===== ab 1.76: Gerät zurücksetzen löscht alles · leeres Gerät: Backup oder QR-Code · «Neuer Mitarbeiter» bei der Anmeldung =====
   1. «Gerät zurücksetzen» (Anmeldeseite, «Passwort vergessen?», Notfall, Gerät leeren) löscht alles auf diesem Gerät: Datenbank,
      alle Merker der App und die Gerätekennung. Es bleiben nur Darstellung, Sperrzeit, Unterschrift-Drehung und die installierte
      App-Version (TEAM_BEHALTEN, wie beim neuen Team). Danach startet die App neu. Ein neues Admin-Passwort setzt es nicht mehr.
   2. Leeres Gerät: «Aus Backup wiederherstellen» oder «QR-Code vom Admin-Gerät» (Einladung). Der Einstieg «Neuer Mitarbeiter
      einrichten» ist weg. Beim Wiederherstellen behält das Gerät seine eigene Kennung; nur wenn es das Backup selbst erstellt hat
      (Haken), übernimmt es die bisherige. Sonst hätten zwei Geräte dieselbe Kennung und der Server-Abgleich liesse Pakete aus.
   3. Gerät mit Team: «Neuer Mitarbeiter» bei der Anmeldung, abgesichert mit dem Generalschlüssel. Die Person wählt ihr Passwort selbst.
      Technik: Der Admin schaltet die Aufnahme einmal frei. Datensatz «aufnahme» (vom Admin unterschrieben, wird abgeglichen, Kopie
      im Gerätespeicher meta «aufn» für die Anmeldeseite): Teamschlüssel und ein eigener Aufnahme-Schlüssel, beide mit dem
      Generalschlüssel verschlüsselt. Neue Konten unterschreibt der Aufnahme-Schlüssel (Feld aufn). Andere Geräte nehmen so ein Konto
      nur an, wenn es neu ist, die Rolle Mitarbeiter oder Lehrling hat, nicht gesperrt ist und der Aufnahme-Schlüssel vom Admin
      unterschrieben ist. Admin-Rechte gibt der Generalschlüssel so nicht. Beim nächsten Admin-Login unterschreibt der Admin das Konto
      wie jedes andere (adminAutoSign). Preis: Wer den Generalschlüssel und ein Gerät oder Backup des Teams hat, kann alle Daten lesen.
      Noch nicht freigeschaltet: einmalig zusätzlich das Admin-Passwort; dabei wird gleich freigeschaltet.
   4. Danach: Wiederherstellungscode, dann direkt das Fenster «Abgleich» mit dem Hinweis zum ersten Abgleich. Fehlt auf dem Gerät der
      Server-Zugang, lässt er sich dort eintippen (bleibt auf diesem Gerät, bis die Einstellungen mit dem Abgleich kommen).
   5. Nach dem QR-Code (Admin angemeldet): «Neuen Mitarbeiter aufnehmen» direkt im Fenster «Gerät eingerichtet».
   6. Admin › Abgleich & Geräte › Neuer Mitarbeiter: kurz erklärt, «QR-Code zeigen», einmal «Freischalten». Das QR-Fenster zeigt nur
      noch den Code und «als Datei senden».
   7. Servicegang-Fenster: «Leeres Formular (PDF)» mit Abstand, wie «Aus Foto» bei «Neu erfassen».
   9. Seite «Aus Backup wiederherstellen»: Knopf heisst «Wiederherstellen». */
KINDS.aufnahme=1;
var AUFN_ITER=100000,AUFN_DANACH=null,ABG_ERST=null,AN=null;
CODE_FELDER.anKey={z:false,m:20};CODE_FELDER.afKey={z:false,m:20};
(function(){try{var s=document.createElement('style');s.id='v176Css';s.textContent=
  '.saleer{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:22px 0 0}.saleer .hint{margin:0;font-size:14px}.saleer svg{width:18px;height:18px;flex:none}'+
  '.nffoto,.nffoto.on{margin-top:22px}'+
  '.lockl.leerl{display:flex;flex-wrap:wrap;gap:0 18px;margin:-14px 0 0}.lockl.leerl .linkbtn{margin-top:0}'+
  '.srvsetup{margin:0 0 14px;border:1px solid var(--line);border-radius:14px;padding:10px 14px;background:var(--surface)}.srvsetup summary{cursor:pointer;font-size:15px;min-height:32px;display:flex;align-items:center}'+
  '.srvsetup[open] summary{margin-bottom:6px}.srvsetup .actions{margin-top:4px}'+
  '.abgerst{display:flex;flex-direction:column;gap:4px;margin:0 0 12px}'+
  '.aufnok{display:flex;align-items:center;gap:8px;margin:0 0 10px;color:var(--ok);font-size:14.5px}.aufnok svg{width:16px;height:16px;flex:none}'+
  '.anhier{margin:12px 0 4px}.anhier .actions{margin-top:8px}#anRolle{display:flex;gap:8px;flex-wrap:wrap}'+
  '.listhead .lhbtns{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}.listhead .lhbtns svg{width:16px;height:16px}';
  document.head.appendChild(s)}catch(e){}})();

/* ---------- Signaturen ohne angemeldete Sitzung ---------- */
async function ecSign(jwk,str){var k=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:jwk.x,y:jwk.y,d:jwk.d,ext:true},{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  return b64e(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,TE.encode(str)))}
async function ecVerify(pub,str,sig){try{if(!pub||!pub.x||!pub.y||!sig)return false;
  var k=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:pub.x,y:pub.y,ext:true},{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,b64d(sig),TE.encode(str))}catch(e){return false}}
/* echter Generalschlüssel */
async function gsEchtOk(k){try{if(typeof PASSP!=='undefined'&&gsNorm(k)===PASSP)return false}catch(e){}return masterKeyOk(k)}

/* ---------- Aufnahme-Zugang (Datensatz «aufnahme») ---------- */
function canonAufnPub(p){return JSON.stringify(['aufnahme-pub',(p&&p.x)||'',(p&&p.y)||''])}
function canonAufn(r){r=r||{};var p=r.pub||{},w=r.wrap||{},k=r.apk||{};
  return JSON.stringify(['aufnahme',r.id||'',r.team||'',p.x||'',p.y||'',r.salt||'',+r.iter||0,w.iv||'',w.ct||'',k.iv||'',k.ct||'',+r.at||0,r.psig||''])}
function aufnRec(){var r=Store.cases.get('aufnahme');return r&&!r.deleted&&r.pub&&r.wrap&&r.apk?r:null}
async function aufnSigOk(r,apub){apub=apub||ASig.pubJ;if(!r||!apub)return false;
  return (await ecVerify(apub,canonAufnPub(r.pub),r.psig))&&(await ecVerify(apub,canonAufn(r),r.asig))}
async function aufnMeta(){try{var m=await DB.get('meta','aufn');return m&&m.rec&&m.rec.pub?m.rec:null}catch(e){return null}}
async function aufnZuMeta(r){try{if(!r)return false;var a2=await DB.get('meta','auth2');if(!a2||!a2.apub||(r.team&&r.team!==a2.team))return false;
    if(!(await aufnSigOk(r,a2.apub)))return false;var alt=await aufnMeta();
    if(alt&&(+alt.at||0)>(+r.at||0))return false;if(alt&&canonAufn(alt)===canonAufn(r)&&alt.asig===r.asig)return true;
    await DB.write([{store:'meta',put:{k:'aufn',rec:JSON.parse(JSON.stringify(r)),at:Date.now()}}]);return true}catch(e){console.warn(e);return false}}
async function aufnAbgleichen(){try{var r=aufnRec();if(r)await aufnZuMeta(r)}catch(e){}}
async function aufnErstellen(gs,raw,adminPriv){
  var a2=await DB.get('meta','auth2'),kp=await ASig.generate(),now=Date.now(),salt=b64e(rnd(16)),k=await Sec.kek(gsNorm(gs),salt,AUFN_ITER);
  var r={id:'aufnahme',kind:'aufnahme',createdAt:now,updatedAt:0,at:now,team:(a2&&a2.team)||'',pub:{x:kp.x,y:kp.y},salt:salt,iter:AUFN_ITER,
    wrap:await Sec.wrap(k,raw),apk:await Sec.wrap(k,TE.encode(JSON.stringify(kp))),
    by:(function(){try{return Auth.user?userName():''}catch(e){return ''}})(),dev:(function(){try{return Dev.name()}catch(e){return ''}})()};
  r.psig=await ecSign(adminPriv,canonAufnPub(r.pub));r.asig=await ecSign(adminPriv,canonAufn(r));return r}
async function aufnSpeichern(r){Store.cases.set('aufnahme',r);touch(r,{now:true});await aufnZuMeta(r)}
/* Anmeldeseite: Aufnahme mit dem Generalschlüssel öffnen */
async function aufnOeffnen(gs){var r=await aufnMeta(),a2=await DB.get('meta','auth2');if(!r||!a2||!a2.apub)return null;
  if(r.team&&r.team!==a2.team)return null;if(!(await aufnSigOk(r,a2.apub)))return null;
  try{var k=await Sec.kek(gsNorm(gs),r.salt,+r.iter||AUFN_ITER),raw=await Sec.unwrap(k,r.wrap),priv=JSON.parse(TD.decode(await Sec.unwrap(k,r.apk)));
    if((await Sec.teamId(raw))!==a2.team||!ASig.matches(priv,r.pub))return null;return {raw:raw,priv:priv,rec:r}}catch(e){return null}}
/* frühere Notfallkopie (meta gpass); die freie Ausgabe legt keine an */
async function aufnGpass(gs){try{var g=await DB.get('meta','gpass'),a2=await DB.get('meta','auth2');if(!g||!g.gwrap||!g.gapr||!a2||(g.team&&g.team!==a2.team))return null;
    var k=await Sec.kek(gsNorm(gs),g.gsalt,g.giter),raw=await Sec.unwrap(k,g.gwrap),priv=JSON.parse(TD.decode(await Sec.unwrap(k,g.gapr)));
    if((await Sec.teamId(raw))!==a2.team||!ASig.matches(priv,a2.apub))return null;return {raw:raw,adminPriv:priv}}catch(e){return null}}
/* einmalig: Admin-Passwort */
async function aufnAdminPw(pw){try{var adm=(await metaUsers()).filter(function(x){return x.role==='admin'&&!x.disabled&&x.wrap})[0],a2=await DB.get('meta','auth2');if(!adm||!a2)return null;
    var k=await Sec.kek(pw,adm.salt,adm.iter),raw=await Sec.unwrap(k,adm.wrap),priv=adm.apk?JSON.parse(TD.decode(await Sec.unwrap(k,adm.apk))):null;
    if(!priv||(await Sec.teamId(raw))!==a2.team||!ASig.matches(priv,a2.apub))return null;return {raw:raw,adminPriv:priv}}catch(e){return null}}
/* andere Geräte: so aufgenommene Konten prüfen */
async function aufnUserOk(c){var a=c&&c.aufn;if(!a||!a.pub||!a.psig||!a.sig)return false;
  if(['user','lehrling'].indexOf(c.role)<0||c.disabled)return false;
  if(!ASig.pubJ||!(await ecVerify(ASig.pubJ,canonAufnPub(a.pub),a.psig)))return false;
  return ecVerify(a.pub,canonUser(c),a.sig)}
var secCheckV175=secCheck;
secCheck=async function(c,l){var kind=(c&&c.kind)||(l&&l.kind)||'';
  if(kind==='aufnahme'){
    if(canonNrOf(c)>CANON_NR)return 'hold';
    if(!ASig.pub)return false;
    if(c.deleted){if(l&&l.deleted)return true;if(await ASig.verify(canonDel(c),c.asig))return true;secReject('Löschung des Aufnahme-Zugangs ohne gültige Admin-Unterschrift');return false}
    if(!(await aufnSigOk(c))){secReject('Aufnahme-Zugang ohne gültige Admin-Unterschrift');return false}
    if(l&&!l.deleted&&(+l.at||0)>(+c.at||0)){secReject('Ein älterer Aufnahme-Zugang sollte einen neueren ersetzen');return false}
    return true}
  if(kind==='benutzer'&&c&&!c.deleted&&!l&&c.aufn&&!c.asig&&ASig.pub){
    if(canonNrOf(c)>CANON_NR)return 'hold';
    if(await aufnUserOk(c))return true}
  return secCheckV175.apply(this,arguments)};
var mergeIncomingV175=mergeIncoming;
mergeIncoming=async function(d){var r=await mergeIncomingV175.apply(this,arguments);try{if(r===true&&d&&d.kind==='aufnahme')await aufnAbgleichen()}catch(e){}return r};
var openSessionV175=openSession;
openSession=async function(){var r=await openSessionV175.apply(this,arguments);setTimeout(aufnAbgleichen,1300);return r};
/* neue Codes (Admin › Codes): Aufnahme gleich auf den neuen Generalschlüssel umstellen */
var cdSpeichernV175=cdSpeichern;
cdSpeichern=async function(){var gs=CD&&CD.neu&&CD.neu.gs;var r=await cdSpeichernV175.apply(this,arguments);
  try{if(gs&&CD===null&&Sec.teamRaw&&ASig.privJwk){await aufnSpeichern(await aufnErstellen(gs,Sec.teamRaw,ASig.privJwk));try{audit('Aufnahme neuer Mitarbeiter auf den neuen Generalschlüssel umgestellt')}catch(e){}}}catch(e){console.warn(e)}
  return r};
/* Generalschlüssel hinterlegen (Mein Profil): dabei die Aufnahme freischalten, falls noch nicht */
var ghGoV175=ghGo;
ghGo=async function(){var k=($('#ghKey')||{}).value||'';var r=await ghGoV175.apply(this,arguments);
  try{if(!$('#ghKey')&&!aufnRec()&&Sec.teamRaw&&ASig.privJwk&&(await gsEchtOk(k))){await aufnSpeichern(await aufnErstellen(k,Sec.teamRaw,ASig.privJwk));try{audit('Aufnahme neuer Mitarbeiter mit dem Generalschlüssel freigeschaltet')}catch(e){}}}catch(e){console.warn(e)}
  return r};

/* ---------- Admin › Abgleich & Geräte › Neuer Mitarbeiter ---------- */
function aufnKarteHTML(){var r=aufnRec();
  return '<p class="hint" style="margin:0 0 10px">Auf dem Gerät der Person: zuerst das Team holen (QR-Code oder Backup), dann bei der Anmeldung «Neuer Mitarbeiter» und den Generalschlüssel. Das Passwort wählt die Person selbst.'+
      qh('Mit dem Generalschlüssel bekommt die neue Person ein Konto als Mitarbeiter oder Lehrling, keine Admin-Rechte. Beim nächsten Admin-Login bestätigt die App das Konto von selbst. Wer gehen muss: Admin › Mitarbeiter › Benutzer › Konto sperren.')+'</p>'+
    (r?'<p class="aufnok">'+I.check+'Aufnahme mit Generalschlüssel freigeschaltet ('+esc(fmtDate(isoOf(+r.at||Date.now())))+')</p>':
      '<div class="note gold" style="margin:0 0 10px">Einmal freischalten. Danach genügt auf jedem Gerät des Teams der Generalschlüssel.</div>')+
    '<div class="actions"><button class="btn" data-act="invite">'+I.camera+'QR-Code zeigen</button>'+(r?'':'<button class="btn primary" data-act="an-frei">'+I.key+'Freischalten</button>')+'</div>'}
function aufnFreiDialog(){if(!(Auth.unlocked&&isAdmin()))return;var r=aufnRec();
  openDialog('<h2>Aufnahme freischalten</h2><p>Danach nimmt sich eine neue Person auf ihrem Gerät selbst auf: bei der Anmeldung «Neuer Mitarbeiter», Generalschlüssel eingeben, eigenes Passwort wählen. Admin-Rechte gibt der Generalschlüssel dabei nicht.</p>'+
    (r?'<div class="note" style="margin:0 0 12px">Schon freigeschaltet. Nochmals freischalten ersetzt den bisherigen Zugang.</div>':'')+
    '<div class="fld"><label class="lab" for="afKey">Generalschlüssel</label><input id="afKey" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div>'+
    '<p class="err" id="afErr" role="alert"></p><p class="hint" style="margin:0">Gilt nach dem Abgleich auf allen Geräten und ist in jedem neuen Backup dabei.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="af-go" id="afGo">Freischalten</button></div>',{center:true});
  setTimeout(function(){var k=$('#afKey');if(k)k.focus()},50)}
async function aufnFreiGo(){var k=($('#afKey')||{}).value||'',err=$('#afErr'),b=$('#afGo');if(!(Auth.unlocked&&isAdmin()))return;
  if(Throttle.wait('_master')){throttleCountdown('#afErr','#afGo','_master');return}
  if(!Sec.teamRaw||!ASig.privJwk){if(err)err.textContent='Bitte als Admin neu anmelden und nochmals versuchen.';return}
  if(b){b.disabled=true;b.textContent='Wird geprüft …'}
  try{if(!(await gsEchtOk(k))){Throttle.fail('_master');if(Throttle.wait('_master'))throttleCountdown('#afErr','#afGo','_master');else if(err)err.textContent='Der Generalschlüssel stimmt nicht.';return}
    Throttle.ok('_master');await aufnSpeichern(await aufnErstellen(k,Sec.teamRaw,ASig.privJwk));
    try{audit('Aufnahme neuer Mitarbeiter mit dem Generalschlüssel freigeschaltet')}catch(e){}
    closeDialog();toast('Freigeschaltet. Jetzt mit allen Geräten abgleichen.');try{render()}catch(e){}}
  catch(e){console.error(e);if(err)err.textContent='Das hat nicht geklappt. Bitte nochmals versuchen.'}
  finally{if(b&&b.isConnected){b.disabled=false;b.textContent='Freischalten'}}}
/* QR-Code für ein neues Gerät: nur der Code und «als Datei senden» */
inviteDialog=async function(){if(!isAdmin())return;var code=await inviteCode();
  openDialog('<h2>QR-Code für ein neues Gerät</h2><p>Auf dem neuen Gerät «QR-Code vom Admin-Gerät» wählen und diesen Code fotografieren oder einen Screenshot davon als Bild laden (so auch am PC). Danach dort einmal das Admin-Passwort eingeben.</p>'+
    '<div class="qr" id="qrBox"></div>'+
    '<p class="hint" style="margin:6px 0 0">Ohne Kamera: <button type="button" class="linkbtn inline" data-act="invite-save-file">als Datei senden</button> (Einladung_….txt).'+
      qh('Die Datei mit Quick Share, Bluetooth oder Mail aufs neue Gerät bringen und dort «Einladung als Datei laden» wählen. Code und Datei vertraulich behandeln: Sie enthalten den Zugang des Admins, verschlüsselt mit dem Admin-Passwort.')+'</p>'+
    (srvBereit()?'<p class="hint" style="margin:6px 0 0">Der QR-Code enthält den Server-Zugang: Die Daten kommen danach von selbst.</p>':'')+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Fertig</button></div>');
  drawQR($('#qrBox'),code);audit('Einladungs-Code für ein weiteres Gerät angezeigt')};
lockNewHTML=function(){
  return '<h1>QR-Code vom Admin-Gerät</h1><p>Das Admin-Gerät zeigt den Code unter Admin › Abgleich & Geräte › «QR-Code zeigen». Danach hier einmal das Admin-Passwort eingeben.</p>'+
    '<div class="lockopts">'+(isPC()?'<button class="lockopt gold" data-act="invite-scan"><span class="lo-ic">'+I.upload+'</span><b>QR-Code als Bild laden</b><span class="lo-t">Bild mit dem Code wählen, z. B. einen Screenshot vom Admin-Gerät.</span></button>':'<button class="lockopt gold" data-act="invite-scan"><span class="lo-ic">'+I.camera+'</span><b>QR-Code fotografieren</b><span class="lo-t">Der Fotoapparat öffnet sich. Oder ein Bild mit dem Code wählen.</span></button>')+
      '<button class="lockopt" data-act="invite-file"><span class="lo-ic">'+I.upload+'</span><b>Einladung als Datei laden</b><span class="lo-t">Datei Einladung_….txt, z. B. per Quick Share oder Mail erhalten.</span></button></div>'+
    '<div class="lockl"><button class="linkbtn" data-act="add-back">Zurück</button></div>'};
/* leeres Gerät: die zwei Wege zum Team */
function lockLeerOptsHTML(){
  return '<div class="lockopts">'+
    '<button class="lockopt gold" data-act="add-used"><span class="lo-ic">'+I.sync+'</span><b>Aus Backup wiederherstellen</b><span class="lo-t">Datei Backup_….json und Wiederherstellungscode. Bringt euer Team mit allen Daten.</span></button>'+
    (isPC()?'<button class="lockopt" data-act="invite-scan"><span class="lo-ic">'+I.upload+'</span><b>QR-Code vom Admin-Gerät als Bild</b><span class="lo-t">Bild mit dem Code wählen, z. B. einen Screenshot. Danach einmal das Admin-Passwort.</span></button>'+
      '<button class="lockopt" data-act="invite-file"><span class="lo-ic">'+I.upload+'</span><b>Einladung vom Admin-Gerät</b><span class="lo-t">Datei Einladung_….txt laden. Danach einmal das Admin-Passwort.</span></button>'
      :'<button class="lockopt" data-act="invite-scan"><span class="lo-ic">'+I.camera+'</span><b>QR-Code vom Admin-Gerät</b><span class="lo-t">Admin › Abgleich & Geräte › «QR-Code zeigen». Danach einmal das Admin-Passwort.</span></button>')+
    '</div>'}

/* ---------- Gerät zurücksetzen: alles löschen ---------- */
function resetDialog(){
  openDialog('<h2>Gerät zurücksetzen</h2><p>Löscht <b>alles</b> auf diesem Gerät: Kunden, Aufträge, Unterschriften, Benutzer, Einstellungen und Zugänge. Danach ist das Gerät wie neu.</p>'+
    '<div class="note warn" style="margin:0 0 12px">Was noch nicht abgeglichen ist, geht verloren. Gespeicherte Dateien wie Backups bleiben.</div>'+
    '<p class="hint" style="margin:0 0 12px">Danach kommt das Gerät mit «Aus Backup wiederherstellen» oder dem QR-Code vom Admin-Gerät zum Team, eine neue Person dann mit «Neuer Mitarbeiter».</p>'+
    '<label class="chkrow"><input type="checkbox" id="rsOk"><span>Ja, alles auf diesem Gerät löschen</span></label>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary danger-fill" data-act="reset-go" id="rsGo" disabled>Alles löschen</button></div>',{center:true});
  var c=$('#rsOk');if(c)c.addEventListener('change',function(){var g=$('#rsGo');if(g)g.disabled=!c.checked})}
var RESET_LAEUFT=false;
async function geraetLeeren(){if(RESET_LAEUFT)return;RESET_LAEUFT=true;
  var behalten=(typeof TEAM_BEHALTEN!=='undefined'&&TEAM_BEHALTEN)||['servicemappe.theme','servicemappe.bg','servicemappe.boot'],ssBehalten=['servicemappe.bootHint','servicemappe.noBoot','servicemappe.bootAgain','servicemappe.bootHeal'];
  function leeren(){
    try{Object.keys(localStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0&&behalten.indexOf(k)<0){try{localStorage.removeItem(k)}catch(e){}}})}catch(e){}
    try{Object.keys(sessionStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0&&ssBehalten.indexOf(k)<0){try{sessionStorage.removeItem(k)}catch(e){}}})}catch(e){}}
  try{QRS.stop()}catch(e){}try{Scan.cancel()}catch(e){}
  try{Auth.unlocked=false;Auth.user=null}catch(e){}
  try{clearTimeout(u2mT)}catch(e){}
  try{Object.keys(Local.timers||{}).forEach(function(k){clearTimeout(Local.timers[k])});Local.timers={}}catch(e){}
  try{Store.cases.clear();Hold.reset()}catch(e){}
  try{Sec.key=Sec.syncKey=Sec.expKey=Sec.teamRaw=null;ASig.dropPriv();bilLockAll()}catch(e){}
  try{INH.pub=null;INH.fp=''}catch(e){}
  try{LOCK.invite=null;LOCK.page=null;LOCK.fromLogin=false;LOCK.notice='';LOCK.codes=null;LOCK.pending=null;LOCK.lehrling=null}catch(e){}
  AN=null;AUFN_DANACH=null;ABG_ERST=null;
  try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){console.warn(e)}
  leeren();
  try{await genMark()}catch(e){}
  try{sessionStorage.setItem('servicemappe.resetDone','1')}catch(e){}
  closeDialog();
  setTimeout(async function(){   /* nochmals, falls inzwischen noch etwas geschrieben wurde; dann neu starten */
    try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){}
    leeren();try{await genMark()}catch(e){}try{sessionStorage.setItem('servicemappe.resetDone','1')}catch(e){}
    try{location.reload()}catch(e){RESET_LAEUFT=false;renderLock()}},250)}
wipeAll=async function(){await geraetLeeren()};
rescueFreshDialog=function(){resetDialog()};
wipeAsk=function(){resetDialog()};

/* ---------- Anmeldeseite ---------- */
var renderLockV175=renderLock;
renderLock=async function(){if(LOCK.page==='add')LOCK.page=null;var r=await renderLockV175.apply(this,arguments);
  try{var fl=null;try{fl=sessionStorage.getItem('servicemappe.resetDone')}catch(e){}
    if(fl==='1'){try{sessionStorage.removeItem('servicemappe.resetDone')}catch(e){}var h1=document.querySelector('#app h1');
      if(h1&&!document.getElementById('rsDone'))h1.insertAdjacentHTML('beforebegin','<div class="note gold" id="rsDone" style="margin:0 0 14px">Gerät zurückgesetzt. Alles auf diesem Gerät ist gelöscht.</div>')}}catch(e){}
  return r};

/* ---------- Neuer Mitarbeiter ---------- */
function anSchritt1(fehlt){
  openDialog('<h2>Neuer Mitarbeiter</h2><p class="mkstep">Schritt 1 von 2 · Generalschlüssel</p>'+
    '<p>Nimmt eine neue Person in euer Team auf, hier auf diesem Gerät. Den Generalschlüssel gibt der Inhaber oder der Admin ein, das Passwort wählt die Person danach selbst.</p>'+
    '<div class="fld"><label class="lab" for="anKey">Generalschlüssel</label><input id="anKey" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div>'+
    (fehlt?'<div class="note gold anfrei" style="margin:0 0 12px">Auf diesem Gerät ist die Aufnahme noch nicht freigeschaltet. <b>Einmalig</b> braucht es dazu das Admin-Passwort, danach genügt der Generalschlüssel.</div>'+pwField('anAdm','Admin-Passwort','current-password'):'')+
    '<p class="err" id="anErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="an-weiter" id="anOk">Weiter</button></div>',{center:true});
  var k=$('#anKey');if(k&&fehlt&&AN&&AN.keyRoh)k.value=AN.keyRoh;
  setTimeout(function(){var f=fehlt?$('#anAdm'):$('#anKey');if(f)f.focus()},50)}
async function anWeiter(){var key=String(($('#anKey')||{}).value||''),admEl=$('#anAdm'),apw=admEl?admEl.value:'',err=$('#anErr'),b=$('#anOk');
  var fehl=function(t){if(b&&b.isConnected){b.disabled=false;b.textContent='Weiter'}if(err&&t)err.textContent=t};
  if(Throttle.wait('_master')){throttleCountdown('#anErr','#anOk','_master');return}
  if(gsNorm(key).length<16){fehl('Bitte den Generalschlüssel eingeben.');return}
  if(admEl&&!apw){fehl('Bitte das Admin-Passwort eingeben.');return}
  if(b){b.disabled=true;b.textContent='Wird geprüft …'}if(err)err.textContent='';
  try{
    if(!(await masterKeyOk(key))){Throttle.fail('_master');fehl();if(Throttle.wait('_master'))throttleCountdown('#anErr','#anOk','_master');else fehl('Der Generalschlüssel stimmt nicht.');return}
    var gs=gsNorm(key),o=await aufnOeffnen(gs);
    if(o){Throttle.ok('_master');AN={modus:'aufn',raw:o.raw,priv:o.priv,rec:o.rec};anSchritt2();return}
    var g=await aufnGpass(gs);
    if(g){Throttle.ok('_master');AN={modus:'admin',raw:g.raw,adminPriv:g.adminPriv};anSchritt2();return}
    if(!admEl){AN={keyRoh:key};anSchritt1(true);return}
    var p=await aufnAdminPw(apw);
    if(!p){Throttle.fail('_master');fehl();if(Throttle.wait('_master'))throttleCountdown('#anErr','#anOk','_master');else fehl('Das Admin-Passwort stimmt nicht.');return}
    Throttle.ok('_master');
    var frei=null;if(await gsEchtOk(key)){frei=await aufnErstellen(gs,p.raw,p.adminPriv);await aufnZuMeta(frei)}
    AN={modus:'admin',raw:p.raw,adminPriv:p.adminPriv,frei:frei};anSchritt2()}
  catch(e){console.error(e);fehl('Das hat nicht geklappt. Bitte nochmals versuchen.')}}
function anSchritt2(){if(!AN||!AN.raw)return anSchritt1();var hier=AN.modus==='hier';
  openDialog('<h2>Neuer Mitarbeiter</h2><p class="mkstep">'+(hier?'':'Schritt 2 von 2 · ')+'Person und Passwort</p>'+
    '<div class="grid">'+txtField('anVor','Vorname','','given-name','z. B. Anna')+txtField('anNach','Nachname','','family-name','z. B. Muster')+'</div>'+
    '<div class="fld"><span class="lab">Rolle</span><div class="seg" id="anRolle"><button type="button" aria-pressed="true" data-an-rolle="user">Mitarbeiter</button><button type="button" aria-pressed="false" data-an-rolle="lehrling">Lehrling</button></div></div>'+
    '<p class="hint" style="margin:0 0 10px">Das Passwort wählt die Person jetzt selbst. Angemeldet wird danach mit Vor- und Nachname.</p>'+
    pwField('anPw','Eigenes Passwort','new-password')+pwField('anPw2','Passwort wiederholen','new-password')+pwRulesHTML('anRules')+
    '<p class="err" id="anErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="'+(hier?'dlg-close':'an-zurueck')+'">'+(hier?'Abbrechen':'Zurück')+'</button><button class="btn primary" data-act="an-ok" id="anOk">Aufnehmen</button></div>',{center:true,modal:true});
  setTimeout(function(){var f=$('#anVor');if(f)f.focus()},50)}
async function anOk(){if(!AN||!AN.raw)return anSchritt1();
  var vor=String(($('#anVor')||{}).value||'').trim().replace(/\s+/g,' '),nach=String(($('#anNach')||{}).value||'').trim().replace(/\s+/g,' '),
    pw=($('#anPw')||{}).value||'',pw2=($('#anPw2')||{}).value||'',err=$('#anErr'),b=$('#anOk'),
    rb=document.querySelector('#anRolle [aria-pressed="true"]'),rolle=rb&&rb.dataset.anRolle==='lehrling'?'lehrling':'user';
  var fehl=function(t){if(err)err.textContent=t};
  if(!vor||!nach){fehl('Bitte Vor- und Nachname eintragen.');return}
  var name=vor+' '+nach,n=normLogin(name);
  if(n==='admin'||n===normLogin(ADMIN_LOGIN)){fehl('Dieser Name ist für den Admin reserviert.');return}
  if(!pwOkRules(pw)){fehl('Das Passwort erfüllt die Regeln noch nicht.');return}
  if(pw!==pw2){fehl('Die beiden Passwörter stimmen nicht überein.');return}
  var schon=false;try{schon=(await metaUsers()).some(function(u){return normLogin(u.name)===n});if(!schon&&Auth.unlocked)schon=teamVorhanden(vor,nach)}catch(e){}
  if(schon){fehl('«'+name+'» gibt es schon im Team. Bitte mit dem eigenen Passwort anmelden; «Passwort vergessen?» hilft, sonst setzt der Admin das Passwort zurück.');return}
  if(b){b.disabled=true;b.textContent='Wird aufgenommen …'}
  var m=AN;
  try{await anAnlegen(m,vor,nach,rolle,pw);AN=null}
  catch(e){console.error(e);if(b&&b.isConnected){b.disabled=false;b.textContent='Aufnehmen';fehl('Die Aufnahme hat nicht geklappt. Bitte nochmals versuchen.')}else{try{lockFail('Die Aufnahme hat nicht geklappt.')}catch(x){}}}}
async function anAnlegen(m,vor,nach,rolle,pw){
  var raw=m.raw,name=vor+' '+nach,rc=Sec.recoveryCode(),now=Date.now(),id=newId(),c={};
  Object.assign(c,await Sec.newCred(pw,raw),await Sec.newRecovery(rc,raw));
  var r={id:id,kind:'benutzer',createdAt:now,updatedAt:now,dataChangedAt:now,name:name,email:'',role:rolle,disabled:false,sendMail:'',mail2:'',cred:credFields(c),mustChange:false,
    createdOn:Dev.id(),vorname:vor,nachname:nach,kuerzel:'',standort:'',createdBy:id,createdByName:name,aufgenommen:now};
  var danach=function(){anDanach(name)},wie=rolle==='lehrling'?' (Lehrling)':'';
  try{if(!lsGet('servicemappe.devName'))Dev.setName((isPC()?'PC ':'Handy ')+name)}catch(e){}
  if(m.modus==='hier'){   /* Admin ist angemeldet (gleich nach dem QR-Code): Konto anlegen, dann zur neuen Person wechseln */
    if(!(Auth.unlocked&&isAdmin()&&ASig.priv))throw new Error('admin');
    try{r.kuerzel=kzVorschlag(vor,nach,null)}catch(e){}
    Store.cases.set(r.id,r);await signUser(r);touch(r,{now:true});await usersToMeta();
    try{audit('Neuer Mitarbeiter aufgenommen: '+name+wie+', auf diesem Gerät')}catch(e){}
    var mh=await DB.get('meta','user:'+id);if(!mh)throw new Error('meta');
    if(!mh.ok){mh.ok=true;await DB.write([{store:'meta',put:mh}])}
    closeDialog();await lockApp('');
    lsSet('servicemappe.remindDay',isoOf(Date.now()));lsSet('servicemappe.lastLogin',name);
    LOCK.codes=[{name:name,code:rc}];AUFN_DANACH=danach;
    await openSession(raw,mh,pw,null);return}
  if(m.modus==='aufn')r.aufn={pub:m.rec.pub,psig:m.rec.psig,at:+m.rec.at||0,sig:await ecSign(m.priv,canonUser(r))};
  else r.asig=await ecSign(m.adminPriv,canonUser(r));
  var mu={k:'user:'+id,id:id,name:name,email:'',role:rolle,ok:true,mustChange:false,disabled:false,kz:'',anz:''};Object.assign(mu,credFields(c));
  await DB.write([{store:'meta',put:mu}]);
  lsSet('servicemappe.remindDay',isoOf(Date.now()));lsSet('servicemappe.lastLogin',name);
  try{UPD.pending=null}catch(e){}   /* sonst überdeckt «Backup eingepflegt» gleich den Wiederherstellungscode */
  LOCK.codes=[{name:name,code:rc}];AUFN_DANACH=danach;
  closeDialog();lockBusy(true,'Wird eingerichtet …');
  await openSession(raw,mu,pw,null);
  /* jetzt als die neue Person angemeldet: Konto als Datensatz, der abgeglichen wird */
  try{r.kuerzel=kzVorschlag(vor,nach,null)}catch(e){}
  Store.cases.set(r.id,r);touch(r,{now:true});
  var af=m.frei||m.rec;if(af){var alt=Store.cases.get('aufnahme');if(!alt||alt.deleted||(+alt.at||0)<(+af.at||0)){var cp=JSON.parse(JSON.stringify(af));Store.cases.set('aufnahme',cp);touch(cp,{now:true})}}
  await usersToMeta();
  try{audit('Neuer Mitarbeiter aufgenommen: '+name+wie+(m.modus==='aufn'?', mit dem Generalschlüssel':', mit Generalschlüssel und Admin-Passwort'))}catch(e){}
  try{refreshView()}catch(e){}}
/* danach: Wiederherstellungscode, dann gleich «Abgleich» */
var recoveryDialogV175=recoveryDialog;
recoveryDialog=function(codes,why,next){var d=AUFN_DANACH;if(!d)return recoveryDialogV175.apply(this,arguments);AUFN_DANACH=null;
  var nm=codes&&codes[0]?codes[0].name:'';
  return recoveryDialogV175.call(this,codes,'Willkommen im Team'+(nm?', '+nm:'')+'. Dein Konto ist eingerichtet.',function(){if(next)next();setTimeout(d,60)})};
function anDanach(name){ABG_ERST={name:name};try{QRS.open()}catch(e){console.warn(e)}
  if(srvBereit())setTimeout(function(){srvAbgleich(false).then(function(){try{refreshView()}catch(e){}})},500)}
/* nach dem QR-Code: im Fenster «Gerät eingerichtet» gleich eine neue Person aufnehmen */
var joinWithInviteV175=joinWithInvite;
joinWithInvite=async function(){var r=await joinWithInviteV175.apply(this,arguments);var n=0;
  var t=setInterval(function(){n++;try{var d=document.querySelector('#scrim .dialog'),h=d&&d.querySelector('h2');
      if(h&&h.textContent==='Gerät eingerichtet'&&Auth.unlocked&&isAdmin()&&!d.querySelector('.anhier')){clearInterval(t);var ft=d.querySelector('.foot'),x=document.createElement('div');x.className='note gold anhier';
        x.innerHTML='<b>Für eine neue Person?</b> Gleich hier aufnehmen: Sie wählt ihr Passwort selbst und arbeitet danach mit ihrem eigenen Konto.<div class="actions"><button type="button" class="btn primary" data-act="an-hier">'+I.plus+'Neuen Mitarbeiter aufnehmen</button></div>';
        if(ft)d.insertBefore(x,ft);else d.appendChild(x);return}}catch(e){}
    if(n>40)clearInterval(t)},100);
  return r};

/* ---------- Abgleich: erster Abgleich und Server-Zugang auf diesem Gerät ---------- */
function srvSetupHTML(offen){var u=String((srvConf().url)||(DEFAULT_SETTINGS&&DEFAULT_SETTINGS.srvUrl)||'');
  return '<details class="srvsetup" id="srvSetup"'+(offen?' open':'')+'><summary><span><b>Abgleich über Server</b> · Zugangscode eintippen</span></summary>'+
    '<p class="hint" style="margin:0 0 8px">Den Zugangscode kennt der Admin (Admin › Abgleich & Geräte). Er bleibt auf diesem Gerät.</p>'+
    '<div class="fld"><label class="lab" for="ssTok">Zugangscode</label><input id="ssTok" autocomplete="off" autocapitalize="off" spellcheck="false"></div>'+
    '<div class="fld"><label class="lab" for="ssUrl">Server-Adresse</label><input id="ssUrl" type="url" inputmode="url" autocapitalize="off" spellcheck="false" value="'+esc(u)+'"></div>'+
    '<p class="err" id="ssErr" role="alert"></p><div class="actions"><button type="button" class="btn primary" data-act="ss-go" id="ssGo">'+I.sync+'Verbinden und abgleichen</button></div></details>'}
var qrsOpenV175=QRS.open;
QRS.open=function(){var erst=ABG_ERST;ABG_ERST=null;var r=qrsOpenV175.apply(this,arguments);
  try{var h=document.querySelector('#scrim h2');if(h&&!document.getElementById('srvSetup')&&!document.getElementById('abgErst')){var html='',bereit=srvBereit();
      if(erst)html+='<div class="note gold abgerst" id="abgErst"><b>Erster Abgleich</b><span>'+(bereit?'Die Daten eures Teams kommen jetzt über den Server auf dieses Gerät. Das dauert einen Moment.':
        'Damit alle Kunden, Aufträge und Dokumente eures Teams auf dieses Gerät kommen: unten den Zugangscode für den Server eintippen (der Admin kennt ihn). Ohne Server geht es mit «Datei laden».')+'</span></div>';
      if(!bereit)html+=srvSetupHTML(!!erst);
      if(html)h.insertAdjacentHTML('afterend',html)}}catch(e){console.warn(e)}
  return r};
async function ssGo(){var t=String(($('#ssTok')||{}).value||'').trim(),u=String(($('#ssUrl')||{}).value||'').trim(),err=$('#ssErr'),b=$('#ssGo');
  var fehl=function(x){if(err)err.textContent=x;if(b)b.disabled=false};
  if(!Auth.unlocked)return;
  if(!u||!srvUrlOk(u)){fehl('Die Adresse muss mit https:// beginnen.');return}
  if(t.length<20){fehl('Der Zugangscode hat mindestens 20 Zeichen.');return}
  if(b)b.disabled=true;if(err)err.textContent='Verbindung wird geprüft …';
  try{var j=await (await srvFetch('a=ping',{timeout:20000},{url:u,token:t,auto:true})).json();if(!(j&&j.ok)){fehl('Unerwartete Antwort vom Server.');return}}
  catch(e){fehl(srvFehlerText(String(e&&e.message||e)));return}
  lsSet('servicemappe.srvLokal',JSON.stringify({url:u,token:t,auto:true}));
  try{audit('Abgleich über Server auf diesem Gerät eingerichtet')}catch(e){}
  var box=$('#srvSetup');if(box)box.outerHTML='<div class="note srvnote" id="srvNote"><span><b>Über Server:</b> verbunden, der Abgleich läuft …</span></div>';
  srvAbgleich(false).then(function(){try{refreshView()}catch(e){}var nn=$('#srvNote');
    if(nn)nn.innerHTML='<span><b>Über Server:</b> '+(SRV.fehler?esc(SRV.fehler):'abgeglichen '+esc(fmtStamp(SRV.letzt||Date.now())))+'</span><button type="button" class="btn sm primary" data-act="srv-jetzt">Jetzt abgleichen</button>'})}

/* ---------- Klicks und Eingaben ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act],[data-an-rolle]');if(!b||b.disabled)return;
  if(b.dataset.anRolle){ev.preventDefault();var s=b.parentNode;if(s)Array.prototype.forEach.call(s.querySelectorAll('[data-an-rolle]'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});return}
  var act=b.dataset.act,stop=function(){ev.preventDefault();ev.stopPropagation()};
  /* Knöpfe über der Liste (Erste Übersicht): immer neu beginnen, nie mit dem Kunden vom letzten Mal */
  if(act==='nf-kind'&&b.closest('.listhead')&&!b.closest('#scrim')){NF={kind:null,kundeId:null,addTo:null,foto:null};return}
  if(act==='an-start'){stop();if(Auth.unlocked)return;AN=null;anSchritt1();return}
  if(act==='an-weiter'){stop();anWeiter();return}
  if(act==='an-zurueck'){stop();AN=null;anSchritt1();return}
  if(act==='an-ok'){stop();anOk();return}
  if(act==='an-hier'){stop();if(!(Auth.unlocked&&isAdmin()&&Sec.teamRaw))return;try{var dn=$('#devNameIn');if(dn&&dn.value.trim())Dev.setName(dn.value)}catch(e){}AN={modus:'hier',raw:Sec.teamRaw};anSchritt2();return}
  if(act==='an-frei'){stop();aufnFreiDialog();return}
  if(act==='af-go'){stop();aufnFreiGo();return}
  if(act==='reset-ask'||act==='wipe-ask'){stop();resetDialog();return}
  if(act==='reset-go'){stop();var c=$('#rsOk');if(c&&!c.checked)return;b.disabled=true;b.textContent='Wird gelöscht …';geraetLeeren();return}
  if(act==='ss-go'){stop();ssGo();return}
  if(act==='add-back'||act==='add-device'){if(Auth.unlocked)return;stop();LOCK.page=null;LOCK.fromLogin=false;renderLock();return}
},true);
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.id==='anPw')pwRulesLive(t,'anRules')});
document.addEventListener('keydown',function(ev){if(ev.key!=='Enter'||!ev.target)return;var id=ev.target.id;
  if(id==='anKey'||id==='anAdm'){ev.preventDefault();var w=$('#anOk');if(w&&!w.disabled)w.click();return}
  if(id==='anPw2'){ev.preventDefault();var o=$('#anOk');if(o&&!o.disabled)o.click();return}
  if(id==='afKey'){ev.preventDefault();var g=$('#afGo');if(g&&!g.disabled)g.click();return}
  if(id==='ssTok'){ev.preventDefault();var s=$('#ssGo');if(s&&!s.disabled)s.click()}},true);
