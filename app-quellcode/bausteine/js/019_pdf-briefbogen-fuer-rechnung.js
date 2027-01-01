/* ---------- PDF-Briefbogen für Rechnung, Kostenvoranschlag und Erste Übersicht ---------- */
async function letterDoc(lg,st,mail){if(lg&&lg!=='de')setDocLg(lg);
  var doc=await PDFLib.PDFDocument.create(),rgb=PDFLib.rgb,mm=72/25.4;
  var F={r:await doc.embedFont(PDFLib.StandardFonts.Helvetica),b:await doc.embedFont(PDFLib.StandardFonts.HelveticaBold),i:await doc.embedFont(PDFLib.StandardFonts.HelveticaOblique)};
  var w={doc:doc,F:F,mm:mm,W:595.28,H:841.89,EN:lg==='en',lang:lg,st:st,mail:mail==null?replyMail():mail,ink:rgb(0.1,0.1,0.1),grey:rgb(0.42,0.42,0.42),gold:rgb(0.62,0.5,0.25),rule:rgb(0.8,0.8,0.8),barc:rgb(0.914,0.914,0.902),pages:[],page:null,y:0,onNewPage:null};
  w.L=25*mm;w.R=w.W-20*mm;w.bottom=26*mm;w.clean=pdfCleaner(F.r);w.logo=null;
  try{if(st.docLogo)w.logo=await embedDocLogo(doc,st.docLogo)}catch(e){}
  w.head=function(p,small){
    if(w.logo){var lh=small?16:20,lw=w.logo.width*(lh/w.logo.height);if(lw>110){lw=110;lh=w.logo.height*(lw/w.logo.width)}p.drawImage(w.logo,{x:w.R-lw,y:w.H-20*mm,width:lw,height:lh})}
    p.drawText(firmaKopf(),{x:w.L,y:w.H-22*mm,size:small?13:19,font:F.b,color:w.ink});
    p.drawText(w.clean(st.partnerZeile||st.firmaZeile||''),{x:w.L,y:w.H-22*mm-(small?12:15),size:8.5,font:F.r,color:w.gold});
    p.drawLine({start:{x:w.L,y:w.H-31*mm},end:{x:w.R,y:w.H-31*mm},thickness:0.6,color:w.gold})};
  w.addPage=function(small){var p=doc.addPage([w.W,w.H]);w.pages.push(p);w.page=p;w.head(p,small);w.y=w.H-(small?40:42)*mm;if(small&&w.onNewPage)w.onNewPage();return p};
  w.need=function(h){if(w.y-h<w.bottom)w.addPage(true)};
  w.gap=function(n){w.y-=n};
  w.text=function(s,x,size,fk,color,right){s=w.clean(s);var f=F[fk||'r'];if(right)x-=f.widthOfTextAtSize(s,size);w.page.drawText(s,{x:x,y:w.y,size:size,font:f,color:color||w.ink})};
  w.para=function(s,size,o){o=o||{};var f=F[o.font||'r'],x=o.x||w.L,wd=o.w||(w.R-x),lh=o.lh||size*1.42;
    String(s==null?'':s).split('\n').forEach(function(par){if(!par.trim()){w.y-=size*0.7;return}
      pdfWrap(f,w.clean(par),size,wd).forEach(function(l){w.need(lh);w.page.drawText(l,{x:arX(l,x,wd,f,size),y:w.y,size:size,font:f,color:o.color||w.ink});w.y-=lh})})};
  w.bar=function(t){w.need(44);w.y-=4;w.page.drawRectangle({x:w.L,y:w.y-4,width:w.R-w.L,height:14,color:w.barc});w.page.drawText(w.clean(String(t).toUpperCase()),{x:w.L+5,y:w.y,size:8,font:F.b,color:w.ink});w.y-=22};
  w.address=function(k){var ax=118*mm,ay=w.H-50*mm,p=w.page,abs=w.clean(st.firma+', '+st.kStrasse+' '+st.kHausnr+', '+st.kPlz+' '+st.kOrt);
    p.drawText(abs,{x:ax,y:ay,size:6.5,font:F.r,color:w.grey});p.drawLine({start:{x:ax,y:ay-2},end:{x:ax+F.r.widthOfTextAtSize(abs,6.5),y:ay-2},thickness:0.3,color:w.grey});
    var yy=ay-14;adresseZeilen(k).forEach(function(z){p.drawText(w.clean(z),{x:ax,y:yy,size:10.5,font:F.r,color:w.ink});yy-=13.5});w.y=w.H-98*mm};
  w.link=function(x,y,ww,hh,url){var c=doc.context,ref=c.register(c.obj({Type:'Annot',Subtype:'Link',Rect:[x,y,x+ww,y+hh],Border:[0,0,0],A:{Type:'Action',S:'URI',URI:PDFLib.PDFString.of(url)}})),key=PDFLib.PDFName.of('Annots'),ex=w.page.node.lookup(key);if(ex&&ex.push)ex.push(ref);else w.page.node.set(key,c.obj([ref]))};
  w.footLines=function(){return [w.clean([st.firma,st.kStrasse+' '+st.kHausnr,st.kPlz+' '+st.kOrt,'T '+st.telefon].join(' · ')),
    w.clean((st.adresse2+(st.uid?mwUidWort(st,w.EN)+st.uid:'')+(w.mail?' · '+w.mail:'')+(st.web?' · '+st.web:'')).replace(/^\s*·\s*/,''))]};
  w.footer=function(skip){var n=w.pages.length,fl=w.footLines();w.pages.forEach(function(p,i){if(skip&&skip(i,n,p))return;
    p.drawLine({start:{x:w.L,y:18*mm},end:{x:w.R,y:18*mm},thickness:0.4,color:rgb(0.78,0.78,0.78)});
    p.drawText(fl[0],{x:w.L,y:14*mm,size:7,font:F.r,color:w.grey});p.drawText(fl[1],{x:w.L,y:10.5*mm,size:7,font:F.r,color:w.grey});
    var pg=w.clean(w.EN?'Page '+(i+1)+' of '+n:t_('Seite ')+(i+1)+t_(' von ')+n);p.drawText(pg,{x:w.R-F.r.widthOfTextAtSize(pg,7),y:10.5*mm,size:7,font:F.r,color:w.grey})})};
  return w;
}
/* Kostenaufstellung: Geräte und Material netto, Nettopreis, MWST, danach die Leistungen inkl. MWST (kursiv), Total in CHF */
function pdfCalc(w,pos,t,o){
  o=o||{};var EN=w.EN,F=w.F,L=w.L,R=w.R,cx=[L,L+22,R-180,R-118],rate=t.rate;
  var EL=!!w.FS,RS=EL?w.RS:9,RL=EL?13:12,DS=EL?8.6:7.8,DL=EL?10.8:10,PC=EL?w.price:w.ink,UR=R-78;if(EL)cx[1]=L+27;   /* 1.68: Preise gleich gross, Stahlgrau, rechtsbündig */
  var rows=sortCalc(pos.filter(function(p){return String(p.text||'').trim()}));
  var kvr=rows.filter(isKvRow),kvz=kvr.length>1&&Math.abs(kvr.reduce(function(s2,p){return s2+(+p.menge||0)*(+p.preis||0)},0))<e5();
  if(kvz)rows=rows.filter(function(p){return !isKvRow(p)});
  var prod=rows.filter(function(p){return mwOf(p)!=='leist'}),leis=rows.filter(function(p){return mwOf(p)==='leist'}),no=0;
  function labourBlock(){
    var sumL=function(list){return list.reduce(function(s2,p){return s2+(p.unbekannt?0:posCalc(p,rate).amt)},0)};
    var d=posDisp(leis).map(function(x){return x.p}),i=0;
    while(i<d.length){var p=d[i],g=zGrp(p);
      if(!g){row(p);i++;continue}
      var list=[];while(i<d.length&&zGrp(d[i])===g){list.push(d[i]);i++}
      w.need(Math.max(34,20+rowH(list[0])+(TAIL.get(list[0])||0)));w.y-=4;w.page.drawText(w.clean(EN?'Additional work':t_('Zusätze')),{x:L,y:w.y,size:9.5,font:F.b,color:w.ink});w.y-=16;
      list.forEach(row);w.y-=2;tot(EN?'Subtotal additional work':t_('Zwischentotal Zusätze'),chf(sumL(list)));w.y-=4;labourRabatt();
    }
  }
  function headRow(){if(EL){var hy=w.y;w.label(EN?'No':t_('Pos'),cx[0]+3,hy);w.label(EN?'Description':t_('Beschreibung'),cx[1],hy);w.label(EN?'Qty':t_('Menge'),cx[2],hy);
      w.label(EN?'Price CHF':t_('Preis CHF'),UR,hy,true);w.label(EN?'Amount CHF':t_('Betrag CHF'),R-3,hy,true);w.page.drawLine({start:{x:L,y:hy-5},end:{x:R,y:hy-5},thickness:0.5,color:w.steM});w.y-=19;return}
    w.page.drawRectangle({x:L,y:w.y-4,width:R-L,height:14,color:w.barc});
    [[EN?'No.':t_('Pos.'),cx[0]+3],[EN?'Description':t_('Beschreibung'),cx[1]],[EN?'Qty':t_('Menge'),cx[2]],[EN?'Price CHF':t_('Preis CHF'),cx[3]]].forEach(function(h){w.page.drawText(h[0],{x:h[1],y:w.y,size:7.5,font:F.b,color:w.ink})});
    var bt=EN?'Amount CHF':t_('Betrag CHF');w.page.drawText(bt,{x:R-3-F.b.widthOfTextAtSize(bt,7.5),y:w.y,size:7.5,font:F.b,color:w.ink});w.y-=18}
  function row(p){var c=posCalc(p,rate),isL=c.m==='leist',suf=isL?(EN?' (incl. VAT)':t_(' (inkl. MWST)')):'';
    var font=isL?F.i:F.r,ls=pdfWrap(font,w.clean(posTxtL(p.text)+suf),RS,cx[2]-cx[1]-8),dl=p.det?pdfWrap(EL?F.i:F.r,w.clean(String(p.det)),DS,cx[2]-cx[1]-8):[];
    var hoch=ls.length*RL+dl.length*DL+14,lang=hoch>(w.H-40*w.mm-w.bottom)*0.6;w.need(lang?RL*5:hoch+(TAIL.get(p)||0));no++;
    w.page.drawText(String(no),{x:cx[0]+3,y:w.y,size:RS,font:F.r,color:w.ink});
    if(!lang)ls.forEach(function(l,k){w.page.drawText(l,{x:cx[1],y:w.y-k*RL,size:RS,font:font,color:w.ink})});
    var yd=w.y-ls.length*RL-1;if(!lang)dl.forEach(function(l,k){w.page.drawText(l,{x:cx[1],y:yd-k*DL,size:DS,font:EL?F.i:F.r,color:w.grey})});
    (function(){var qt=w.clean(String(h2(+p.menge||0)).replace('.',EN?'.':',')+' '+unitL(p.einheit||'',EN)),qs=RS,ql=(EL?UR-F.r.widthOfTextAtSize(p.unbekannt?'':chf(isL?(+p.preis||0):c.unit),RS):cx[3])-cx[2]-5;while(qs>6&&F.r.widthOfTextAtSize(qt,qs)>ql)qs-=0.25;w.page.drawText(qt,{x:cx[2],y:w.y,size:qs,font:F.r,color:w.ink})})();
    var unit=isL?(+p.preis||0):c.unit,amt=isL?c.amt:c.net,at=p.unbekannt?(EN?'Price to follow':t_('Preis folgt')):chf(amt);
    if(!p.unbekannt){var ut=chf(unit);w.page.drawText(ut,{x:EL?UR-F.r.widthOfTextAtSize(ut,RS):cx[3],y:w.y,size:RS,font:F.r,color:PC})}
    w.page.drawText(w.clean(at),{x:R-3-F.r.widthOfTextAtSize(w.clean(at),RS),y:w.y,size:RS,font:F.r,color:p.unbekannt?w.grey:PC});
    if(lang){ls.forEach(function(l,k){if(k)w.need(RL);w.page.drawText(l,{x:cx[1],y:w.y,size:RS,font:font,color:w.ink});w.y-=RL});w.y-=1;dl.forEach(function(l){w.need(DL);w.page.drawText(l,{x:cx[1],y:w.y,size:DS,font:EL?F.i:F.r,color:w.grey});w.y-=DL});w.y-=3}
    else w.y-=ls.length*RL+dl.length*DL+4;
    w.page.drawLine({start:{x:L,y:w.y},end:{x:R,y:w.y},thickness:EL?0.3:0.4,color:w.rule});w.y-=11;if(lang&&TAIL.get(p))w.need(Math.min(TAIL.get(p),300))}
  function tot(l,v,b,it){w.need(18);var f=b?F.b:(it?F.i:F.r),vv=w.clean(v),ts=EL?RS:9.5;if(l)w.page.drawText(w.clean(l),{x:R-260,y:w.y,size:ts,font:f,color:w.ink});w.page.drawText(vv,{x:R-3-f.widthOfTextAtSize(vv,ts),y:w.y,size:ts,font:f,color:PC});w.y-=EL?15.5:15}
  function gapIf(need){if(w.y-12-need>=w.bottom)w.y-=12}
  function labourRabatt(){if(t.rabArb>e4())tot((EN?'Discount on labour ':t_('Rabatt auf Arbeit '))+String(t.rabPct).replace('.',DZ())+' %','– '+chf(t.rabArb))}
  var note=mwOhneDoc(t)?mwSatzDoc():EN?'The total includes VAT of '+mwNoteTail(t,true)+(t.hasL&&t.hasP?' (devices and material CHF '+chf(t.mwst)+', services CHF '+chf(t.mwstLeist)+')':'')+'. '+(t.hasL?LEIST_NOTE_EN:''):
    t_('Im Total enthaltene MWST ')+mwNoteTail(t)+(t.hasL&&t.hasP?t_(' (Geräte und Material CHF ')+chf(t.mwst)+t_(', Leistungen CHF ')+chf(t.mwstLeist)+')':'')+'. '+(t.hasL?LEIST_NOTE:'');
  /* 1.71: Summenblock bleibt mit der letzten Zeile zusammen – nie eine Total-Zeile allein oben auf einer Seite, nie ein Tabellenkopf ohne Zeilen */
  var TAIL=new Map(),rab0=t.rabatt>e4(),RH=EL?15.5:15,nAuf=t.aufschlag>e4()?2:0,SFn=w.SF||1;
  var nH=function(s){return s?pdfWrap(F.r,w.clean(String(s)),7.8*SFn,R-L).length*10.5:0};
  var offTxt=t.offen?(EN?t.offen+(t.offen===1?' item has':' items have')+' no price yet. The amount will follow and is not included in the total.':t.offen+(t.offen===1?t_(' Position hat'):t_(' Positionen haben'))+t_(' noch keinen Preis. Der Betrag folgt und ist im Total nicht enthalten.')):'';
  /* 1.72: nie zwei kleine graue Hinweise hintereinander – alles in einem Absatz; o.noNote: MWST-Hinweis steht erst beim Gesamttotal */
  var noteAll=[o.noNote?'':note,(t.aufschlag>e4()&&t.aufNote)?t.aufNote:'',offTxt].map(function(s){return String(s||'').trim()}).filter(Boolean).join(' ');
  var noteH=nH(noteAll);
  var endT=12+(Math.abs(t.rundung||0)>e4()/4?RH+3:0)+Math.max(58,RH+2+noteH)+(+o.tailPlus||0);
  var netB=!!(prod.length||!leis.length),netT=2+RH*(2+nAuf)+3,dispL=posDisp(leis).map(function(x){return x.p}),grpT=2+RH+4+(t.rabArb>e4()?RH:0)+3;
  var addT=function(p,h){if(p)TAIL.set(p,(TAIL.get(p)||0)+h)};
  dispL.forEach(function(p,i){var g=zGrp(p);if(g&&(i===dispL.length-1||zGrp(dispL[i+1])!==g))addT(p,grpT)});
  var firstPart=(kvz?kvr:[]).concat(prod),lastP=firstPart[firstPart.length-1],lastL=dispL[dispL.length-1];
  if(rab0)addT(lastL||lastP,2+2*RH+3+(netB?netT:0)+(leis.length?RH:0)+endT);
  else{if(netB)addT(lastP,netT+(leis.length?0:endT));if(lastL)addT(lastL,endT)}
  var rowH=function(p){var isL=mwOf(p)==='leist',suf=isL?(EN?' (incl. VAT)':t_(' (inkl. MWST)')):'';
    return pdfWrap(isL?F.i:F.r,w.clean(posTxtL(p.text)+suf),RS,cx[2]-cx[1]-8).length*RL+(p.det?pdfWrap(EL?F.i:F.r,w.clean(String(p.det)),DS,cx[2]-cx[1]-8).length*DL:0)+14};
  var p0=firstPart[0]||dispL[0],infoH=o.info?pdfWrap(F.i,w.clean(o.info),8.5,R-L-30).length*11+15:0;
  var lbN=(!rab0&&!firstPart.length&&dispL.length)?4+Math.min(leis.length*28,180)+60:0;   /* Tabelle beginnt mit Leistungen: Platz wie beim Leistungsblock */
  var need0=p0?19+infoH+Math.max(lbN,4+rowH(p0)+(TAIL.get(p0)||0)+((!firstPart.length&&zGrp(p0))?20:0)):0;
  w.need(Math.max(EL?((prod.length||kvz||o.info)?104:Math.min(leis.length*28,180)+84):70,Math.min(need0,(w.H-40*w.mm-w.bottom)*0.5))+(+o.preH||0));if(o.pre)o.pre();headRow();var prev=w.onNewPage;w.onNewPage=headRow;
  if(o.info){var il=pdfWrap(F.i,w.clean(o.info),8.5,R-L-30);w.need(il.length*11+10);il.forEach(function(l,k){w.page.drawText(l,{x:cx[1],y:w.y-k*11,size:8.5,font:F.i,color:w.grey})});w.y-=il.length*11+4;w.page.drawLine({start:{x:L,y:w.y},end:{x:R,y:w.y},thickness:0.4,color:w.rule});w.y-=11}
  var rab=t.rabatt>e4();
  if(kvz)kvr.forEach(row);
  prod.forEach(row);
  if(rab){labourBlock();w.y-=2;tot(EN?'Subtotal':t_('Zwischensumme'),chf(t.netto));tot((EN?'Discount ':t_('Rabatt '))+rateTxt(o.rabatt||0,EN)+' %','– '+chf(t.rabatt))}
  if((prod.length||!leis.length)&&!(mwOhneDoc(t)&&!(t.aufschlag>e4()))){w.y-=2;tot(EN?'Net price devices and material':t_('Nettopreis Geräte und Material'),chf(t.exkl));if(t.aufschlag>e4()){tot((EN?'Material surcharge ':t_('Materialaufschlag '))+String(t.aufschlagPct).replace('.',DZ())+' %',chf(t.aufschlag));tot(EN?'Devices and material incl. surcharge':t_('Geräte und Material inkl. Aufschlag'),chf(t.matTot))}mwTotP(t,EN,tot)}
  if(leis.length){if(rab)tot(EN?'Services (incl. VAT)':t_('Leistungen (inkl. MWST)'),chf(t.leist),false,true);else{w.y-=4;w.need(Math.min(leis.length*28,180)+60);labourBlock()}}
  w.onNewPage=prev;
  var _rd=Math.abs(t.rundung||0)>e4()/4;if(!(_rd&&(!leis.length||t.rabatt>e4())))gapIf(120);if(_rd){w.need(18);tot('',(t.rundung<0?'– ':'')+chf(Math.abs(t.rundung)))   /* 1.72: Abzug ohne Bezeichnung */}w.need(58);w.page.drawLine({start:{x:R-260,y:w.y+11},end:{x:R,y:w.y+11},thickness:EL?0.6:0.8,color:EL?w.steD:w.ink});
  tot(o.totalLabel||(EN?'Total':t_('Total')),'CHF '+chf(t.total),true);
  w.y-=2;
  if(noteAll)w.para(noteAll,7.8,{color:w.grey,lh:10.5});
}

/* Summen aus einem gespeicherten Dokument: MWST-Satz und Rechnungsweise des Erstellungszeitpunkts, damit sich alte PDFs nicht verändern */
function snapTotals(pos,rabatt,st,auf){st=st||settings();var leg=st.preiseInkl?'inkl':'exkl';
  var p2=(pos||[]).map(function(p){var q={};for(var k in p)q[k]=p[k];if(!MW_SHORT[q.mw])q.mw=leg;return q});
  return {pos:p2,t:totals({positionen:p2,rabatt:rabatt||0,aufschlagAn:!!(auf&&auf.an),aufschlagPct:(auf&&+auf.pct)||0},+st.mwst||0)}}
/* Rechnung: Seite 1 Brief, danach Positionen und QR-Zahlteil */
async function buildRechnungPdf(snap){
  var st=snap.settings,w=await letterDoc(snap.lang,st,snap.mail,snap.stufe?'mahnung':'rechnung'),EN=w.EN,re=snap.rechnung,mm=w.mm,L=w.L,R=w.R,F=w.F;
  var calc=snapTotals(re.positionen,re.rabatt,st,{an:re.aufschlagAn,pct:re.aufschlagPct}),t=calc.t,stf=snap.stufe||0;t.aufNote=aufschlagReNote(re,EN,snap.lang);
  /* Seite 1: Brief */
  if(!snap.keinBrief){w.addPage(false);w.address(snap.kunde);
  w.text(st.kOrt+', '+snap.brief.datumLang,L,10);w.gap(26);
  w.para(snap.brief.betreff,(snap.stufe||0)>=2?13.5:11,{font:'b',lh:(snap.stufe||0)>=2?18:15});w.gap(10);
  w.para(snap.brief.text||'',10,{lh:14,keepNext:smSchlussH(w)});
  w.gap(14);w.text(EN?'Kind regards':t_('Freundliche Grüsse'),L,10);w.gap(w.sign?26:34);
  if(w.sign)w.sign();else w.text(st.firma,L,10,'b');   /* 1.68: nie ein Mitarbeitername */
  if(snap.brief.rechtlich){w.gap(26);rechtBox(w,snap.brief.rechtlich)}
  }
  /* Seite 2: Rechnung */
  w.addPage(true);
  var _ti=stf?stufeLabel(stf,snap.lang)+(snap.mahnNr?' '+snap.mahnNr:'')+' · '+(EN?'Invoice ':t_('Rechnung '))+(re.nr||''):(EN?'Invoice ':t_('Rechnung '))+(re.nr||'');if(!stf&&snap.quittung)_ti=(EN?'Receipt ':t_('Quittung')+' ')+(re.nr||'');
  if(w.FS)smSpaced(w.page,w.clean(_ti.toUpperCase()),L,w.y,8.8,w.FS.b,w.steD,1.6);else w.text(_ti,L,9.5,'b',w.grey);w.gap(16);
  var info=stf?[[EN?'Invoice date':t_('Rechnungsdatum'),fmtDate(re.datum)],[stufeLabel(stf,snap.lang)+(EN?' dated':t_(' vom')),fmtDate(snap.brief.datum)],[EN?'New due date':t_('Neu zahlbar bis'),fmtDate(snap.brief.faellig)],[EN?'Order':t_('Auftrag'),snap.auftrag.nr||'–']]:
    [[EN?'Invoice date':t_('Rechnungsdatum'),fmtDate(re.datum)],snap.voll===2?[EN?'Already paid':t_('Bereits bezahlt'),re.anzahlungAm?fmtDate(re.anzahlungAm):'CHF '+chf(+re.anzahlung||0)]:[EN?'Payable by':t_('Zahlbar bis'),snap.voll?'–':fmtDate(snap.brief.faellig)],[EN?'Order':t_('Auftrag'),snap.auftrag.nr||'–'],[EN?'Customer no.':t_('Kunden-Nr.'),snap.kunde&&snap.kunde.kundenNr||'–']];
  var cw=(R-L)/4;info.forEach(function(p,i){if(w.FS){w.label(p[0],L+i*cw,w.y,false,cw-7);w.page.drawText(w.clean(p[1]),{x:L+i*cw,y:w.y-13.5,size:10.8,font:F.r,color:w.ink})}else{w.page.drawText(w.clean(p[0]),{x:L+i*cw,y:w.y,size:7.5,font:F.r,color:w.grey});w.page.drawText(w.clean(p[1]),{x:L+i*cw,y:w.y-12,size:10,font:F.r,color:w.ink})}});w.gap(w.FS?32:30);
  var _ger=(snap.auftrag&&snap.auftrag.geraete)?(snap.auftrag.wort?prWort(snap.auftrag.wort,snap.lang||'de')+': ':EN?'Device: ':t_('Gerät: '))+snap.auftrag.geraete:'';   /* 1.72: nie zwei graue Zeilen hintereinander */
  w.para((snap.kunde&&snap.kunde.anon?'':adresseZeilen(snap.kunde).join(', '))+(!re.betreff&&_ger?(snap.kunde&&snap.kunde.anon?'':' · ')+_ger:''),8.5,{color:w.grey});w.gap(4);
  if(re.betreff){w.para(re.betreff,10,{font:'b'});w.gap(4);if(_ger){w.para(_ger,8.5,{color:w.grey});w.gap(4)}}
  if(re.einleitung&&!stf){w.gap(4);w.para(re.einleitung,10,{lh:14});w.gap(8)}
  pdfCalc(w,calc.pos,t,{rabatt:re.rabatt,tailPlus:rechTail(re,snap)});
  w.gap(4);
  var _anz=+re.anzahlung||0,_teil=snap.teilrechnungen||[];
  if(_anz>0||_teil.length){w.gap(2);if(snap.voll===2)w.need(60);var _y0=w.y,_s0=w.page;
    var _pl=function(l,v,b){if(w.FS)w.amount(l,v,b);else w.para(l+': '+v,b?11:10,b?{font:'b'}:{})};   /* 1.68: Beträge rechtsbündig */
    if(_anz>0){if(Array.isArray(re.zahlZeilen)&&re.zahlZeilen.length)re.zahlZeilen.forEach(function(z){_pl(z.t,'– CHF '+chf(+z.chf||0))});else _pl((EN?'Deposit received':t_('Anzahlung erhalten'))+(re.anzahlungAm?(EN?' (on ':t_(' (am '))+fmtDate(re.anzahlungAm)+')':''),'– CHF '+chf(_anz))}
    _teil.forEach(function(x,i){_pl((EN?'Partial invoice ':t_('Teilrechnung '))+(+x.n||i+1)+(x.grund?' ('+x.grund+')':''),'– CHF '+chf(+x.betrag||0))});
    var _dedu=re._abzugTotal!=null?re._abzugTotal:_anz,_rest=Math.max(0,r2(t.total-_dedu));
    _pl((EN?(snap.voll===2?'Paid in full, thank you. Due':'Amount due'):(re.zahlZeilen&&re.zahlZeilen.length?(_rest>0?t_('Noch offen'):t_('Vollständig bezahlt, vielen Dank. Offen')):t_('Restbetrag'))),'CHF '+chf(_rest),true);w.gap(4);if(snap.voll===2&&w.page===_s0){var _sb=reStempel(w,re.anzahlungAm?fmtDate(re.anzahlungAm):fmtDate(re.datum),_y0);if(w.y>_sb-15)w.y=_sb-15}if(snap.guthaben>e4()){try{var _gs=reGuthabenSatz(snap.lang,snap.guthaben);if(_gs){w.gap(4);w.para(_gs,10,{font:'b'});w.gap(2)}}catch(e){console.warn(e)}}}
  if(stf&&re._mahn)mahnZeilenPdf(w,re._mahn,EN,stf);   /* 1.74 */
  if(re.pers&&re.pers.n&&(re.positionen||[]).some(function(p){return posKat(p)==='d'})){w.para(persZeileDoc(re.pers,EN),9.5);w.gap(4)}if(re.bemerkung){w.para(re.bemerkung,9.5);w.gap(4)}
  var zq=snap.qr?'':(ibanIst(st.iban)?QRB.fmtIban(st.iban):'');
  if(!snap.voll)w.para(EN?((stf?'Please pay the outstanding amount by '+fmtDate(snap.brief.faellig):'Payable within '+st.zahlungsfrist+' days')+'.'+(snap.qr?' Please use the QR payment part below.':(zq?' IBAN '+zq+', '+st.firma+'.':bankSatz(st)))):
    ((stf?t_('Bitte bezahlen Sie den offenen Betrag bis zum ')+fmtDate(snap.brief.faellig):t_('Zahlbar innert ')+st.zahlungsfrist+t_(' Tagen'))+'.'+(snap.qr?t_(' Bequem zahlen Sie mit dem QR-Zahlteil unten.'):(zq?t_(' IBAN ')+zq+', '+st.firma+'.':bankSatz(st)))),9.5);
  if(re.showChangeNote){w.gap(6);w.need(30);var small=EN?'Note: After this invoice was first issued, changes have occurred, for example through follow-up orders or customer requests. They are within the agreed scope of the order.':t_('Vermerk: Nach der ersten Ausstellung dieser Rechnung haben sich Änderungen ergeben, etwa durch Nachbestellungen oder Wünsche des Kunden. Sie liegen im vereinbarten Rahmen des Auftrags.');
    w.page.drawRectangle({x:L,y:w.y-3,width:7,height:7,borderColor:w.ink,borderWidth:0.6});
    w.page.drawLine({start:{x:L+1.2,y:w.y+0.7},end:{x:L+3,y:w.y-1.6},thickness:0.9,color:w.ink});w.page.drawLine({start:{x:L+3,y:w.y-1.6},end:{x:L+6,y:w.y+3},thickness:0.9,color:w.ink});
    w.para(small,7,{x:L+12,color:w.grey,lh:9})}
  if(typeof zlPdfBlock==='function')await zlPdfBlock(w,{betrag:(snap.qr&&snap.qr.amount!=null?snap.qr.amount:Math.max(0,r2((t.total||0)-(re._abzugTotal!=null?re._abzugTotal:(+re.anzahlung||0))+(+re._mahnZuschlag||0)))),nr:re.nr||'',ref:(snap.qr&&snap.qr.ref)||re.nr||'',qrBill:!!snap.qr});if(snap.qr){if(w.y<120*mm)w.addPage(true);await drawQrBill(w.page,(w.FS||F).r,(w.FS||F).b,w.clean,snap.qr)}   /* QR-Zahlteil nach Norm: Helvetica */
  var qrLast=!!snap.qr;
  w.footer(function(i,n,p){if(qrLast&&i===n-1){var f=w.clean(st.firma+(st.uid&&typeof mwUidWort==='function'?mwUidWort(st,EN)+st.uid:'')+' · '+(stf?stufeLabel(stf,snap.lang)+' · ':'')+(EN?'Invoice ':t_('Rechnung '))+(re.nr||'')+(EN?' · Page '+(i+1)+' of '+n:t_(' · Seite ')+(i+1)+t_(' von ')+n));p.drawText(f,{x:L,y:112*mm,size:7,font:(w.FS||F).r,color:w.grey});return true}return false});
  w.doc.setTitle((stf?stufeLabel(stf,snap.lang)+' ':'')+(EN?'Invoice ':t_('Rechnung '))+(re.nr||''));w.doc.setAuthor(st.firma||firmaName());
  return await w.doc.save();
}
/* Kostenvoranschlag (verbindlich, Antwortmöglichkeiten auf eigener Seite) und Erste Übersicht (unverbindlich, ohne Antwortmöglichkeiten) */
async function buildKvPdf(snap){
  var eu=snap.mode==='eu',st=snap.settings,w=await letterDoc(snap.lang,st,snap.mail,snap.mode==='eu'?'eu':'kv'),EN=w.EN,L=w.L,R=w.R,F=w.F,mm=w.mm;
  var kv=snap.kv||{},k=snap.kunde,g=(eu||snap.fall)?0:(snap.gebuehr!=null?+snap.gebuehr:(+kv.gebuehr||0)),nr=(snap.auftrag&&snap.auftrag.nr)||'',art=snap.art||'reparatur',mail=w.mail;
  var zeilen=snap.zeilen||[],calc=snapTotals(zeilen,0,st),t=calc.t,ger=snap.geraet||'';
  var dev=art==='bestellung'?(EN?'the goods':t_('die Ware')):(ger?(EN?'your '+ger:t_('Ihr ')+ger):(EN?'your device':t_('Ihr Gerät')));
  w.addPage(false);w.address(k);
  w.text(st.kOrt+', '+datumLang(snap.datum,snap.lang),L,10);w.gap(26);
  var titel=eu?(EN?'Initial cost overview':t_('Erste Übersicht')):(snap.fall?kvFallTitle(snap.fall,EN):(EN?'Quotation':t_('Kostenvoranschlag')));
  w.para((snap.docNr?[titel+' '+snap.docNr,ger]:[titel,(!eu&&nr)?(EN?'Order ':t_('Auftrag '))+nr:'',ger]).filter(Boolean).join(' · '),11,{font:'b',lh:15});
  w.para((eu?(EN?'Non-binding cost estimate':t_('Unverbindliche Kostenschätzung')):(snap.fall?kvFallSub(snap.fall,EN):(EN?'Binding quotation':t_('Verbindlicher Kostenvoranschlag'))))+
    (eu?'':(EN?'. This offer is binding for 30 days. Possible surcharges or delays caused by suppliers are not covered.':t_('. Das Angebot ist 30 Tage verbindlich. Mögliche Aufschläge oder Verzögerungen durch Lieferanten bleiben dabei aussen vor.'))),9,{color:w.grey});   /* 1.72: ein Absatz statt zwei */
  w.gap(10);w.para(anredeZeile(k,snap.lang||'de')+',',10);w.gap(4);
  var intro;
  if(eu)intro=EN?'Thank you for your enquiry. As requested, we are sending you an initial, non-binding overview of the costs to be expected.':t_('vielen Dank für Ihre Anfrage. Gerne senden wir Ihnen eine erste, unverbindliche Übersicht über die zu erwartenden Kosten.');
  else if(art==='bestellung')intro=EN?'Thank you for your enquiry and for the trust you place in us. We are pleased to submit the following quotation.':t_('herzlichen Dank für Ihre Anfrage und das Vertrauen, das Sie uns entgegenbringen. Gerne unterbreiten wir Ihnen den folgenden Kostenvoranschlag.');
  else if(art==='installation')intro=EN?'Thank you for your enquiry and for the trust you place in us. We are pleased to submit the following quotation for the installation.':t_('herzlichen Dank für Ihre Anfrage und das Vertrauen, das Sie uns entgegenbringen. Gerne unterbreiten wir Ihnen den folgenden Kostenvoranschlag für die Installation.');
  else {var lp=leistPhrase(snap.leist||{art:art,geraet:ger,hasGer:!!ger},EN);
    intro=(EN?'Thank you for your order and for the trust you place in us. ':t_('herzlichen Dank für Ihren Auftrag und das Vertrauen, das Sie uns entgegenbringen. '))+(lp.pruef?lp.pruef+' ':'')+(EN?'We are pleased to submit the following quotation.':t_('Gerne unterbreiten wir Ihnen den folgenden Kostenvoranschlag.'));}
  w.para(intro,10);w.gap(10);
  if(String(kv.befund||'').trim()){w.bar(EN?(art==='bestellung'||!hatSg()?'Scope':'Findings and scope'):(art==='bestellung'||!hatSg()?t_('Umfang'):t_('Befund und Umfang')));w.para(kv.befund,10);w.gap(8)}
  if(g||snap.fall){w.bar(EN?(snap.fall?'Costs':'Quotation fee'):(snap.fall?t_('Kosten'):t_('Gebühr für den Kostenvoranschlag')));
    (snap.fall?w.para(kvFallFeeText(snap,EN),9.5):w.para(EN?'For '+(art==='bestellung'?'clarification and':'the inspection and')+' this quotation we charge CHF '+chf(g)+' (incl. VAT). If you have the work carried out by us, the fee is credited in full against the labour costs. If you decide otherwise, it will be invoiced.':
      t_('Für ')+(art==='bestellung'?t_('Abklärung und'):t_('die Prüfung und'))+t_(' diesen Kostenvoranschlag berechnen wir CHF ')+chf(g)+t_(' (inkl. MWST). Lassen Sie die Arbeiten bei uns ausführen, rechnen wir die Gebühr vollständig an den Arbeitsaufwand an. Entscheiden Sie sich anders, stellen wir sie in Rechnung.'),10));w.gap(8)}
  if(zeilen.length){
    kvCostSplit(w,zeilen,st,{pre:function(){w.bar(EN?'Cost breakdown':t_('Kostenaufstellung'))},preH:30,info:g?(EN?'Quotation fee CHF '+chf(g)+': credited in full against the labour costs if the work is carried out (not included in the total).':t_('Gebühr Kostenvoranschlag CHF ')+chf(g)+t_(': bei Ausführung vollständig an den Arbeitsaufwand angerechnet (im Total nicht enthalten).')):null,
      totalLabel:eu?(EN?'Estimated total':t_('Geschätztes Total')):'Total'});w.gap(8)}
  if(kv.versand==='abholung')w.para(EN?'You collect '+(art==='bestellung'?'the goods':'the device')+' at our store or we hand '+(art==='bestellung'?'them':'it')+' over on site, so no shipping costs apply.':t_('Sie holen ')+(art==='bestellung'?t_('die Ware'):t_('das Gerät'))+t_(' im Geschäft ab oder wir übergeben ')+(art==='bestellung'?t_('sie','pr'):t_('es','pr'))+t_(' vor Ort, darum fallen keine Versandkosten an.'),9.5);
  if(!eu){w.gap(4);w.para(snap.fall?kvFallCoverText(snap,EN):EN?'This quotation is binding for the work and parts listed and valid for 30 days. Should additional defects appear during the work, we will contact you before carrying out any further work.':
    t_('Dieser Kostenvoranschlag ist für die aufgeführten Arbeiten und Teile verbindlich und 30 Tage gültig. Zeigt sich während der Arbeit ein weiterer Mangel, melden wir uns bei Ihnen, bevor wir zusätzliche Arbeiten ausführen.'),9.5)}
  else{w.gap(4);w.para(EN?'Would you like a binding quotation, or do you have questions? Simply call us on '+st.telefon+(mail?' or write to '+mail:'')+'.':t_('Möchten Sie einen verbindlichen Kostenvoranschlag oder haben Sie Fragen? Rufen Sie uns einfach an unter ')+st.telefon+(mail?t_(' oder schreiben Sie an ')+mail:'')+'.',10)}
  w.gap(10);w.para(eu?(EN?'We look forward to hearing from you.':t_('Wir freuen uns, von Ihnen zu hören.')):(snap.fall?(EN?'If you have any questions, please contact us.':t_('Bei Fragen melden Sie sich bitte bei uns.')):(w.antwortDirekt?(EN?'Please let us know how we may proceed. The options are below.':t_('Bitte teilen Sie uns mit, wie wir weiterfahren dürfen. Die Möglichkeiten finden Sie unten.')):(EN?'Please let us know how we may proceed. The options are on the next page.':t_('Bitte teilen Sie uns mit, wie wir weiterfahren dürfen. Die Möglichkeiten finden Sie auf der nächsten Seite.')))),10,{keepNext:smSchlussH(w,'kv')+(eu?Math.ceil(16*w.dichte+60):0)});
  w.gap(12);w.para(EN?'Kind regards':t_('Freundliche Grüsse'),10);w.gap(10);
  if(w.sign)w.sign();else w.para(st.firma,10,{font:'b'});   /* 1.68: nie ein Mitarbeitername */
  if(eu){w.gap(16);w.para(EN?'This initial overview is a non-binding cost estimate for you as well as for us. Only a quotation or an order confirmation is binding. '+(kvGebArt(art)>0?'For a precise quotation that is binding for us, we charge the effort as a quotation fee; if the order is subsequently carried out by us, this fee is credited in full against the order.':'For a precise quotation that is binding for us, we are happy to prepare one for you.')+'':
    t_('Diese erste Übersicht ist eine unverbindliche Kostenschätzung, für Sie wie für uns. Verbindlich sind erst ein Kostenvoranschlag oder eine Auftragsbestätigung. ')+(kvGebArt(art)>0?t_('Für einen präzisierten, für uns verbindlichen Kostenvoranschlag erlauben wir uns, den Aufwand als Gebühr für den Kostenvoranschlag zu verrechnen. Lassen Sie den Auftrag danach bei uns ausführen, wird diese Gebühr vollständig an den Auftrag angerechnet.'):t_('Für einen präzisierten, für uns verbindlichen Kostenvoranschlag stehen wir Ihnen gerne zur Verfügung.'))+'',7.8,{color:w.grey,lh:10.5})}
  else if(!snap.fall){
    /* Seite 2: Antwortmöglichkeiten (ab 1.80 gleich nach dem Brief, wenn dieser ohnehin auf eine zweite Seite geht und Platz ist) */
    if(w.antwortDirekt&&w.pages.length>1&&w.y-w.bottom>=smAntwortH(w)){w.y-=16;try{smDivider(w.page,w.L,w.R,w.y,w.steM||w.rule,w.cha||w.gold)}catch(e){}w.y-=30}else w.addPage(true);
    w.para(EN?'Your reply to quotation '+(snap.docNr||nr||''):t_('Ihre Antwort zum Kostenvoranschlag ')+(snap.docNr||nr||''),12,{font:'b',lh:16});w.gap(6);
    w.para(EN?('Please choose one option. '+(mail?'Tap it and a prepared email to '+mail+' opens; you only need to send it. ':'')+'You are also welcome to reply to our email or call us on '+st.telefon+'.'):
      (t_('Bitte wählen Sie eine der Möglichkeiten. ')+(mail?t_('Tippen Sie darauf: Es öffnet sich eine vorbereitete E-Mail an ')+mail+t_(', die Sie nur noch absenden müssen. '):'')+t_('Sie können auch einfach auf unsere E-Mail antworten oder uns anrufen unter ')+st.telefon+'.'),10);w.gap(14);
    var _vh=kvVorausHinweis(snap,art,EN);   /* 1.69: Vorauszahlung freundlich erwähnen */
    kvOptionen(art,g,kv.versand,snap.lang).forEach(function(op){
      w.need(72);var top=w.y+14,y0;
      w.page.drawRectangle({x:L,y:w.y-3,width:12,height:12,borderWidth:w.FS?0.7:1,borderColor:w.FS?w.steD:w.ink});
      w.text(op[1],L+22,11.5,'b');w.gap(15);w.para(op[2],9.5,{x:L+22,color:w.grey});if(op[0]==='ausfuehrung'&&_vh){w.gap(2);w.para(_vh,9,{x:L+22,font:'i',color:w.steD||w.grey})}
      if(mail)w.para(EN?'→ Tap here to reply':t_('→ Hier tippen, um zu antworten'),8.5,{x:L+22,color:w.gold});
      y0=w.y;
      w.page.drawRectangle({x:L-4,y:y0+4,width:R-L+8,height:top-y0-2,borderWidth:0.6,borderColor:w.rule});
      if(mail)w.link(L-4,y0+4,R-L+8,top-y0-2,'mailto:'+mail+'?subject='+encodeURIComponent((EN?'Quotation ':t_('Kostenvoranschlag '))+(snap.docNr||nr)+': '+op[1])+'&body='+encodeURIComponent(EN?('Hello\r\n\r\nRegarding quotation '+(snap.docNr||nr)+' I choose: '+op[1]+'.\r\n'+op[2]+'\r\n\r\nKind regards\r\n'+kNameEn(k)):(t_('Guten Tag\r\n\r\nZum Kostenvoranschlag ')+(snap.docNr||nr)+t_(' wähle ich: ')+op[1]+'.\r\n'+op[2]+t_('\r\n\r\nFreundliche Grüsse\r\n')+kName(k))));
      w.gap(16)});
    w.gap(6);w.para(EN?'Thank you for your reply. We are happy to answer any questions.':t_('Wir danken Ihnen für Ihre Antwort und sind bei Fragen gerne für Sie da.'),10);
  }
  w.footer();
  w.doc.setTitle(titel+(snap.docNr?' '+snap.docNr:(nr&&!eu?' '+nr:'')));w.doc.setAuthor(st.firma||firmaName());
  return await w.doc.save();
}
/* Werkstattrapport (Werkstattreparatur): eigenes Layout, gleiche Gestaltung wie Infoblatt */
async function buildWerkstattPdf(inp){if(inp.lang&&inp.lang!=='de')setDocLg(inp.lang);
  var EN=inp.lang==='en',o=await reportDoc(inp.lang,{serif:true,typ:'werkstatt'});function T(de,en){return EN?en:t_(de)}
  o.head(T('WERKSTATTRAPPORT','WORKSHOP REPORT'),T('Formular ','Form ')+'WR-01 · '+inp.meta.nrLabel+' '+(inp.meta.nr||'–'));
  o.kv(inp.top,2);
  inp.secs.forEach(function(s){
    if(!s.pairs.length&&!s.texts.length&&!(s.rows&&s.rows.length))return;
    o.bar(s.t);if(s.pairs.length)o.kv(s.pairs,2);
    s.texts.forEach(function(x){o.need(30);o.text(x[0],o.L,7,false,o.grey);o.y-=11;o.para(x[1],9.5);o.y-=6});
    if(s.rows&&s.rows.length){var cols=inp.cols,cw=(o.R-o.L)/cols.length;o.need(30);
      cols.forEach(function(c,i){o.page.drawText(o.clean(c.l),{x:o.L+i*cw,y:o.y,size:7.5,font:o.helvB,color:o.ink})});o.y-=13;
      s.rows.forEach(function(r){var cells=cols.map(function(c){return pdfWrap(o.helv,o.clean(String(r[c.k]||'')),8.5,cw-6)}),n=Math.max.apply(null,cells.map(function(c){return c.length}));o.need(n*11+8);
        cells.forEach(function(c,i){c.forEach(function(l,li){o.page.drawText(l,{x:o.L+i*cw,y:o.y-li*11,size:8.5,font:o.helv,color:o.ink})})});o.y-=n*11+3;o.rule();o.y-=9})}
  });
  o.bar(T('Bestätigung','Confirmation'));o.para(inp.statement,9);o.y-=6;
  if(inp.sig&&inp.sig.png){try{var img=await o.doc.embedPng(inp.sig.png),sc=Math.min(200/img.width,60/img.height);o.need(80);o.page.drawImage(img,{x:o.L,y:o.y-img.height*sc,width:img.width*sc,height:img.height*sc});o.y-=img.height*sc+8}catch(e){}}
  else{o.need(50);o.y-=36;o.page.drawLine({start:{x:o.L,y:o.y},end:{x:o.L+220,y:o.y},thickness:0.5,color:o.ink});o.y-=10}
  o.text(inp.sig&&inp.sig.line?inp.sig.line:T('Name, Ort, Datum','Name, place, date'),o.L,8,false,o.grey);o.y-=14;
  if(inp.closed)o.para(T('☑ Auftrag mit diesem Servicegang abgeschlossen. Weitere Arbeiten sind nicht vorgesehen.','☑ Order completed with this service visit. No further work is planned.').replace('☑ ',''),8.5,{color:o.grey});
  o.footer(T('Werkstattrapport. Kopie an den Kunden, Original im Kundendossier.','Workshop report. Copy for the customer, original in the customer file.'));
  o.doc.setTitle(T('Werkstattrapport ','Workshop report ')+(inp.meta.nr||''));o.doc.setAuthor(firmaName());
  return await o.doc.save();
}
function wrInput(e){
  var a=auftragOf(e),k=kundeOf(a)||{},sc=SCHEMA.WR,f=e.f||{},lg=aLang(a),EN=lg==='en';function L(s){return EN?trEn(s):t_(s)}
  var top=[[EN?'Customer':t_('Kunde'),kundeZeileEo(k,a,EN)||'–'],[EN?'Contact':t_('Kontakt'),[k.mobil,k.festnetz,k.email].filter(Boolean).join(' · ')||'–'],
    [EN?'Order / visit':t_('Auftrag / Servicegang'),(a.nr||'–')+' · '+(e.lauf||1)],[EN?'Technician':t_('Techniker'),f.techniker||'–']];try{var _g239=geraetePaarText(a)||'';if(_g239)top.splice(2,0,[EN?'Device':t_('Gerät'),_g239])}catch(x){}
  var secs=[];
  sc.sections.forEach(function(sec){if(sec.special||sec.intern||(sec.when&&!sec.when(f)))return;var s={t:L(sec.t),pairs:[],texts:[],rows:null};
    walkItems(sec.items.filter(function(it){return itemOn(it,f)&&!it.intern}),function(t,it){
      if(t==='field'){var v=String(f[it.k]||'').trim();if(!v||v==='–')return;if(it.type==='area')s.texts.push([L(it.l),v]);else s.pairs.push([L(it.l),it.type==='date'?fmtDate(v):v])}
      else if(it.id==='abrechnung'){var _ab=abrOf(a),_ap=[L({rechnung:'Kostenpflichtig',garantie:'Garantie',kulanz:'Kulanz'}[_ab.art])];if(_ab.garverl)_ap.push('Garantieverlängerung');if(_ab.kva)_ap.push(L('Kostenvoranschlag verlangt'));s.pairs.push([L(it.l||'Abrechnung'),_ap.join(', ')])}   /* ab 1.30 */
      else if(it.opts&&t!=='ddins'){var sel=optsOn(it,f).filter(function(o){return f[o[0]]===true}).map(function(o){return L(o[1])});if(it.free&&f[it.free.k])sel.push(f[it.free.k]);if(sel.length)s.pairs.push([L(it.l||(EN?'Done':t_('Erledigt'))),sel.join(', ')])}
      
      else if(t==='timer'&&arbeitMin(e))s.pairs.push([EN?'Working time':t_('Arbeitszeit'),fmtHM(arbeitMin(e))+' h']);
      else if(t==='rows'){var cols=sc.rows.cols;s.rows=(e.rows||[]).filter(function(r){return cols.some(function(c){return String(r[c.k]||'').trim()})})}});
    secs.push(s)});
  var sg=e.signer||{};
  return {type:'WR',lang:lg,top:top,secs:secs,cols:sc.rows.cols.map(function(c){return {k:c.k,l:L(c.l)}}),statement:EN?'The customer confirms the return of the device, the work carried out and the time stated.':t_(sc.sigText),
    sig:{png:e.sig&&e.sig.kunde?e.sig.kunde.png:null,line:(!(e.sig&&e.sig.kunde)&&e.ohneSig?(EN?'Without customer signature – recorded on ':t_('Ohne Unterschrift des Kunden – vermerkt am '))+fmtDate(isoOf(e.ohneSig.at)):[sg.name,sg.ort,fmtDate(sg.datum)].filter(function(x){return x&&String(x).trim()}).join(', '))},closed:!!e.schliesstAuftrag,
    meta:{title:EN?'Workshop report':t_(sc.long),form:sc.code,nrLabel:EN?'Order no.':t_(sc.nrLabel),nr:a.nr||'',kunde:EN?kNameEn(k):kNameL(k)}};
}

