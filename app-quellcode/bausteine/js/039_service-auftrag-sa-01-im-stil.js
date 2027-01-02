/* ===== ab 1.51: Service-Auftrag SA-01 im Stil der übrigen Dokumente; leeres Formular zum Ausdrucken ===== */
/* Neues Layout für Vorder- und Rückseite. Gleiche Eingabe wie bisher (sfInput); inp.leer = leeres Formular zum Ausfüllen von Hand.
   Kopf und Fuss wie bei Infoblatt und Rechnung (SERVICEMAPPE AG, Partnerzeile in Gold, Logo oben rechts, Adresse unten).
   Abschnitte mit Balken, Felder mit kleiner grauer Beschriftung und feiner Schreiblinie, Kästchen mit Häkchen. */
var SA_BEZ_ERG=['Servicegang 1 · abgegeben','Servicegang 2 · zurückgenommen'];
buildServiceAuftragPdf=async function(inp){
  var P=PDFLib,doc=await P.PDFDocument.create(),hv=await doc.embedFont(P.StandardFonts.Helvetica),hb=await doc.embedFont(P.StandardFonts.HelveticaBold);
  var W=595.28,H=841.89,L=44,R=W-44,clean=pdfCleaner(hv),leer=!!inp.leer,st=settings();
  var INK=P.rgb(0.1,0.11,0.13),GREY=P.rgb(0.42,0.44,0.48),VAL=P.rgb(0.05,0.2,0.55),LINE=P.rgb(0.72,0.74,0.78),BOX=P.rgb(0.4,0.43,0.48),
    BAR=P.rgb(0.914,0.914,0.902),GOLD=P.rgb(0.62,0.5,0.25),NAVY=P.rgb(0.06,0.15,0.26),WHITE=P.rgb(1,1,1);
  var logo=null;try{if(st.docLogo)logo=await embedDocLogo(doc,st.docLogo)}catch(e){}var GRK=null;try{GRK=await grFormInfo(doc,st,logo,hb)}catch(e){}
  var pg=null,pages=[];
  function F(o){return o&&o.b?hb:hv}
  function cut(s,f,size,w){if(f.widthOfTextAtSize(s,size)<=w)return s;while(s.length>1&&f.widthOfTextAtSize(s+'...',size)>w)s=s.slice(0,-1);return s.replace(/\s+$/,'')+'...'}
  /* Text mit Grundlinie «top» Punkte unter dem oberen Rand; fit = Breite (erst kleiner, dann gekürzt) */
  function T(s,x,top,o){o=o||{};s=clean(s==null?'':String(s)).replace(/\n+/g,' ');if(!s)return 0;var f=F(o),size=o.s||10;
    if(o.fit){while(size>(o.min||6.5)&&f.widthOfTextAtSize(s,size)>o.fit)size=Math.round((size-0.25)*100)/100;s=cut(s,f,size,o.fit)}
    var w=f.widthOfTextAtSize(s,size),xx=o.right?x-w:(o.mid?x-w/2:x);
    pg.drawText(s,{x:xx,y:H-top,size:size,font:f,color:o.c||INK});return w}
  /* Mehrzeilig: so gross wie möglich, höchstens n Zeilen im Abstand lh */
  function TW(s,x,top,w,n,o){o=o||{};s=clean(s==null?'':String(s));if(!String(s).trim())return 0;var f=F(o),size=o.s||10,min=o.min||6.5,ls;
    for(;;){ls=pdfWrap(f,s,size,w).filter(function(l,i,arr){return l!==''||i<arr.length-1});if(ls.length<=n||size<=min)break;size=Math.round((size-0.25)*100)/100}
    if(ls.length>n){ls=ls.slice(0,n);ls[n-1]=cut(ls[n-1]+' ...',f,size,w)}
    var lh=o.lh||size*1.18;ls.forEach(function(l,i){if(l)pg.drawText(l,{x:x,y:H-top-i*lh,size:size,font:f,color:o.c||INK})});return ls.length}
  function hl(x1,x2,top,th,c){pg.drawLine({start:{x:x1,y:H-top},end:{x:x2,y:H-top},thickness:th||0.5,color:c||LINE})}
  function vl(x,t1,t2,th,c){pg.drawLine({start:{x:x,y:H-t1},end:{x:x,y:H-t2},thickness:th||0.5,color:c||LINE})}
  function rrect(x,top,w,h,r,o){var p='M'+r+' 0 H'+(w-r)+' Q'+w+' 0 '+w+' '+r+' V'+(h-r)+' Q'+w+' '+h+' '+(w-r)+' '+h+' H'+r+' Q0 '+h+' 0 '+(h-r)+' V'+r+' Q0 0 '+r+' 0 Z',opt={x:x,y:H-top};
    if(o.fill)opt.color=o.fill;if(o.border){opt.borderColor=o.border;opt.borderWidth=o.bw||0.8}pg.drawSvgPath(p,opt)}
  /* Kästchen mit Häkchen (Grundlinie top) */
  function box(x,top,on,sz){sz=sz||8.5;var t=top-sz+1.4;rrect(x,t,sz,sz,1.6,{fill:WHITE,border:BOX,bw:0.8});
    if(on){var y0=H-t-sz;pg.drawLine({start:{x:x+sz*0.2,y:y0+sz*0.5},end:{x:x+sz*0.42,y:y0+sz*0.24},thickness:1.4,color:VAL,lineCap:P.LineCapStyle.Round});
      pg.drawLine({start:{x:x+sz*0.42,y:y0+sz*0.24},end:{x:x+sz*0.84,y:y0+sz*0.8},thickness:1.4,color:VAL,lineCap:P.LineCapStyle.Round})}}
  /* Option: Kästchen + Text; liefert die Breite */
  function opt(x,top,on,text,o){box(x,top,on);return 13+T(text,x+13,top,Object.assign({s:9.5},o||{}))}
  /* Abschnitt: Balken mit Titel in Grossbuchstaben und goldenem Strich links */
  function sect(t,x1,x2,top){pg.drawRectangle({x:x1,y:H-top-5,width:x2-x1,height:14,color:BAR});pg.drawRectangle({x:x1,y:H-top-5,width:2.2,height:14,color:GOLD});
    T(String(t).toUpperCase(),x1+8,top+0.8,{b:1,s:7.8,c:INK})}
  /* Feld links beschriftet: Beschriftung grau, Wert blau, feine Linie */
  function row(lab,val,x,top,w,lw,o){o=o||{};T(lab,x,top,{s:8.5,c:GREY,b:o.lb});hl(x+lw,x+w,top+3);if(val)T(val,x+lw+2,top,{s:o.s||9.5,c:VAL,b:o.b,fit:w-lw-4})}
  /* Feld mit Beschriftung unter der Linie (Unterschrift, Datum) */
  function unten(lab,x,top,w){hl(x,x+w,top,0.7,BOX);T(lab,x,top+10,{s:7.5,c:GREY})}
  function head(rueck,titel){pg=doc.addPage([W,H]);pages.push(pg);
    var _gx=L;if(GRK)_gx=grSaLogo(pg,GRK,L,H);else if(logo){var lh=22,lw=logo.width*(lh/logo.height);if(lw>120){lw=120;lh=logo.height*(lw/logo.width)}pg.drawImage(logo,{x:R-lw,y:H-38,width:lw,height:lh})}
    var _tt=titel||(rueck?'SERVICE-AUFTRAG · RÜCKSEITE':'SERVICE-AUFTRAG'),_nw=R-hb.widthOfTextAtSize(clean(_tt),12)-16-_gx;if(!GRK||GRK.name){var _nm=firmaKopf();if(hb.widthOfTextAtSize(clean(_nm),11)<=_nw)T(_nm,_gx,44,{b:1,s:17,fit:_nw});else TW(_nm,_gx,35,_nw,2,{b:1,s:10.5,min:6.5,lh:11})}T(titel||(rueck?'SERVICE-AUFTRAG · RÜCKSEITE':'SERVICE-AUFTRAG'),R,42,{b:1,s:12,right:1,c:NAVY});
    if(st.partnerZeile)T(st.partnerZeile,_gx,59,{s:9,c:GOLD,fit:R-140-_gx});T(st.firmaZeile||'',_gx,70,{s:7.5,c:GREY,fit:R-140-_gx});
    if(inp.nr){var vw=T(inp.nr,R,64,{b:1,s:13,c:VAL,right:1});T('Nr.',R-vw-6,64,{b:1,s:10,right:1})}
    else{rrect(R-112,50,112,19,3,{border:BOX,bw:0.8});T('Nr.',R-118,64,{b:1,s:10,right:1})}
    if(rueck&&inp.bez&&!leer)T(inp.bez,R-(inp.nr?0:120),76,{s:7.5,c:GREY,right:1});
    pg.drawLine({start:{x:L,y:H-82},end:{x:R,y:H-82},thickness:0.6,color:GOLD})}
  var K=inp.kopf||{},KU=inp.kunde||{},G=inp.geraet||{},KO=inp.kosten||{},E2=inp.erg||{},B=inp.besp||{},A=inp.arb||{v:[],a:[]},M=inp.mat||{free:[],ws:[],klein:{}},EN=inp.ende||{},SG=inp.sig||{};
  var MID=L+262,RC=MID+16;   /* linke Spalte L..MID, rechte Spalte RC..R */

  /* ===== Seite 1: Vorderseite ===== */
  head(false);
  var y=98;sect('Auftrag',L,MID,y);sect('Kunde',RC,R,y);
  y+=20;var LW=78,rh=15;
  [['Bearbeiter',K.bearbeiter],['Annahme',K.annahme],['Termin',K.termin,1],['Zeit',K.zeit],['Techniker 1',K.tech1],['Techniker 2',K.tech2]].forEach(function(r,i){row(r[0],r[1],L,y+i*rh,MID-L,LW,{b:r[2],lb:r[2]})});
  /* Kunde: Kasten mit Kunden-Nr. und Adresse, darunter die Telefonnummern */
  var zl=(KU.zeilen||[]).slice(0,4),nz=leer?3:Math.max(3,zl.length),kh=8+(1+nz)*13.5;
  rrect(RC,y-12,R-RC,kh,4,{fill:P.rgb(0.965,0.97,0.978),border:LINE,bw:0.6});
  T('Kunden-Nr.',RC+8,y,{s:8.5,c:GREY});if(KU.nr)T(KU.nr,RC+66,y,{s:9.5,c:VAL,b:1,fit:R-RC-74});else hl(RC+66,R-8,y+3);
  for(var zi=0;zi<nz;zi++){var zy=y+14.5+zi*13.5;if(zl[zi])T(zl[zi],RC+8,zy,{b:1,s:10,c:VAL,fit:R-RC-16});else if(leer)hl(RC+8,R-8,zy+3)}
  var ty=y-12+kh+13;[['Telefon Privat',K.telP],['Telefon Geschäft',K.telG],['Mobile',K.mobil]].forEach(function(r,i){row(r[0],r[1],RC,ty+i*rh,R-RC,LW)});
  y=Math.max(y+5*rh,ty+2*rh)+20;
  /* Gerät und Auftrags-Notizen */
  sect('Gerät',L,MID,y);sect('Auftrags-Notizen',RC,R,y);y+=20;var gy=y;
  [['Marke',G.marke],['Gerät / Typ',G.typ]].forEach(function(r){row(r[0],r[1],L,gy,MID-L,LW);gy+=rh});
  T('Bezeichnung',L,gy,{s:8.5,c:GREY});hl(L+LW,MID,gy+3);hl(L+LW,MID,gy+3+13);TW(G.bez,L+LW+2,gy,MID-L-LW-4,2,{s:9.5,min:7,c:VAL,lh:13});gy+=rh+13;
  [['Serien-Nr.',G.sn],['Garantie bis',G.garantie],['Spezielles',G.spez]].forEach(function(r){row(r[0],r[1],L,gy,MID-L,LW);gy+=rh});
  var NL=7,nlh=(gy-rh-y)/(NL-1);for(var ni=0;ni<NL;ni++)hl(RC,R,y+3+ni*nlh);
  TW(G.notizen,RC+2,y,R-RC-4,NL,{s:9.5,min:7,c:VAL,lh:nlh});
  y=gy+2;
  row('Zubehör',G.zub,L,y,R-L,LW);y+=rh;
  row('Bemerkungen',G.bem,L,y,R-L,LW);y+=rh;
  /* Ab hier feste Abstände; nur wenn oben mehr Platz gebraucht wurde, rückt es etwas zusammen */
  var sgB=sgSa(inp,hv,hb,clean,R-L),q=Math.min(1,(H-56-y)/(372+sgB.h-(sgB.kv0?16:0)));function d(v){return v*q}
  y+=d(14);
  /* Besprochen */
  sect('Mit dem Kunden besprochen',L,R,y);y+=d(20);
  var bw=T('Installation / Fehlersymptome besprochen bzw. angesehen:',L,y,{s:9.5});
  opt(L+bw+14,y,B.jn==='ja','JA');opt(L+bw+(DOCLG==='fi'?70:54),y,B.jn==='nein','NEIN');
  var ly=y+d(19);for(var bi=0;bi<3;bi++)hl(L,R,ly+3+bi*d(17));TW(B.text,L+2,ly,R-L-4,3,{s:9.5,min:7,c:VAL,lh:d(17)});
  y=ly+2*d(17)+d(21);
  /* Ersatzgerät (links) und Zustand der Geräte (rechts) */
  sect('Ersatzgerät',L,MID,y);sect('Zustand der Geräte',RC,R,y);y+=d(20);
  var JX=MID-58,NX=MID-26;T('JA',JX+4,y,{s:7.5,c:GREY,mid:1});T('NEIN',NX+4,y,{s:7.5,c:GREY,mid:1});
  [[1,SA_BEZ_ERG[0],E2.r1],[2,SA_BEZ_ERG[1],E2.r2]].forEach(function(r,i){var yy=y+d(13+i*16);
    var on=!leer&&E2.sg===r[0];pg.drawCircle({x:L+3.5,y:H-yy+3,size:3.2,borderWidth:0.8,borderColor:BOX,color:on?NAVY:WHITE});
    T(r[1],L+12,yy,{s:9,fit:JX-L-18,b:on});box(JX,yy,r[2]==='ja');box(NX,yy,r[2]==='nein')});
  var ey=y+d(13+2*16+4),EW=(MID-L-12)/2;[['Marke',E2.marke],['Modell',E2.modell],['Serien-Nr.',E2.snr],['Zubehör',E2.zub]].forEach(function(r,i){row(r[0],r[1],L+(i%2)*(EW+12),ey+Math.floor(i/2)*d(rh),EW,48,{s:9})});
  var ZU=inp.zustand||[],ZL=SA_ZUSTAND.map(function(o){return o[1]});
  ZL.forEach(function(t,i){var col=i<4?0:1,rr=i<4?i:i-4;opt(RC+col*118,y+d(4+rr*16),!!ZU[i],t)});
  y=ey+d(rh)+d(20);
  /* Kosten */
  sect('Kosten',L,R,y);y+=d(20);
  if(!sgB.kv0){var kvt='Kostenvoranschlag / Umtriebskosten / Bearbeitungsgebühren: CHF',kw=opt(L,y,!!KO.kv,kvt);
  if(KO.gebuehr>0)T(chf(KO.gebuehr).replace(/\.00$/,'.--')+' inkl. MwSt',L+kw+4,y,{s:9.5,c:VAL});else hl(L+kw+4,L+kw+90,y+3)}
  var y2=sgB.kv0?y:y+d(16),C2=L+(R-L)/2+10;
  var mw=opt(L,y2,!!KO.maxX,'Reparieren bis max. CHF');hl(L+mw+4,C2-16,y2+3);if(KO.max)T(KO.max,L+mw+6,y2,{s:9.5,c:VAL,fit:C2-20-L-mw-6});
  if(!sgB.kv0)opt(C2,y2,!!KO.kvbez,'Kostenvoranschlag bezahlt');
  var y3=y2+d(16);opt(L,y3,!!KO.garantie,'Garantiereparatur / Nachbesserung'+(KO.garverl?' (verlängert)':''));
  var kuw=opt(C2,y3,!!KO.kulanz,'Kulanz / Austausch:');hl(C2+kuw+4,R,y3+3);if(KO.kulanzBem)T(KO.kulanzBem,C2+kuw+6,y3,{s:9,c:VAL,fit:R-C2-kuw-8});
  y=y3+d(22);
  /* Bestätigung und Unterschrift */
  sect('Bestätigung des Kunden',L,R,y);y+=d(20);
  var sgN=TW(inp.sigText,L,y,R-L,2,{s:9.5,min:8,lh:11.5})||1;sgB.z(pg,L,H-(y+(sgN-1)*11.5+5));
  var uy=y+d(52)+sgB.h,DW=150,UX=L+DW+30,UW=R-UX;
  if(SG.datum)T(SG.datum,L+2,uy-4,{s:10,c:VAL});unten('Datum',L,uy,DW);
  if(SG.png){try{var img=await doc.embedPng(SG.png),sc=Math.min((UW-10)/img.width,40/img.height),iw=img.width*sc,ih=img.height*sc;pg.drawImage(img,{x:UX+6,y:H-uy+1.5,width:iw,height:ih})}catch(err){console.warn(err)}}
  unten('Unterschrift Kunde',UX,uy,UW);
  if(SG.line)T(SG.line,R,uy+10,{s:7.5,c:GREY,right:1,fit:UW-100});

  /* ===== Seite 2: Rückseite ===== */
  head(true);
  y=100;sect('Zeiten',L,R,y);
  var TC=[L,L+92,L+176,L+260,R],tt=y+12,th=18,ZT=inp.zeiten||[];
  pg.drawRectangle({x:L,y:H-(tt+th),width:R-L,height:th,color:P.rgb(0.965,0.97,0.978)});
  ['Datum','Zusätzlich hh:mm','Vor Ort hh:mm','Techniker'].forEach(function(s,i){T(s,TC[i]+6,tt+12.5,{b:1,s:8,c:GREY,fit:TC[i+1]-TC[i]-9,min:5.5})});
  for(var r0=0;r0<=4;r0++)hl(L,R,tt+th+r0*th,r0===0?0.7:0.5,r0===0?BOX:LINE);
  TC.slice(1,4).forEach(function(x){vl(x,tt,tt+5*th)});
  for(var zj=0;zj<4;zj++){var zr=ZT[zj];if(!zr)continue;var zyy=tt+th*(zj+1)+13;T(zr.datum,TC[0]+6,zyy,{s:9.5,c:VAL});T(zr.vor,TC[1]+6,zyy,{s:9.5,c:VAL});T(zr.ort,TC[2]+6,zyy,{s:9.5,c:VAL});T(zr.tech,TC[3]+6,zyy,{s:9.5,c:VAL,fit:TC[4]-TC[3]-10})}
  /* Ausgeführte Arbeiten (links) und Material (rechts) */
  y=tt+5*th+30;var M0=L+278,M1=M0+46,M2=R-54,LX=L+15,LR=M0-10;
  sect('Ausgeführte Arbeiten',L,LR,y);sect('Verwendetes Material',M0,R,y);
  T('Anz./Einh.',M0+23,y+19,{s:7.5,c:GREY,mid:1});T('Material',M1+5,y+19,{s:7.5,c:GREY});T('Preis/Stk',R-3,y+19,{s:7.5,c:GREY,right:1});
  var RT=y+24,RH=19.6,NR=22;
  for(var ri=0;ri<NR;ri++)hl(LX,ri>=20?R:LR,RT+(ri+1)*RH);
  pg.drawRectangle({x:M0,y:H-(RT+20*RH),width:R-M0,height:20*RH,borderWidth:0.7,borderColor:BOX});
  for(var mi=1;mi<20;mi++)hl(M0,R,RT+mi*RH);[M1,M2].forEach(function(x){vl(x,RT,RT+20*RH)});
  function zeile(i,on,text,pre){var base=RT+i*RH+RH-6;box(L,base,on);var x=LX+4,w=(i>=20?R:LR)-x;
    if(pre){var pw=T(pre,x,base,{s:9,c:GREY});x+=pw+4;w-=pw+4}
    if(text){var s=clean(text),size=9.5;while(size>7&&hv.widthOfTextAtSize(s,size)>w)size=Math.round((size-0.25)*100)/100;
      if(hv.widthOfTextAtSize(s,size)<=w)pg.drawText(s,{x:x,y:H-base,size:size,font:hv,color:VAL});else TW(s,x,RT+i*RH+8,w,2,{s:7,min:6,c:VAL,lh:8.2})}}
  var V=A.v||[],WA=A.a||[];
  zeile(0,!!(V[0]&&V[0].x),V[0]?V[0].t:'',(V[0]&&V[0].t)||(V[1]&&V[1].t)||(V[2]&&V[2].t)?'Zusätzliche Arbeiten:':'');zeile(1,!!(V[1]&&V[1].x),V[1]?V[1].t:'');zeile(2,!!(V[2]&&V[2].x),V[2]?V[2].t:'');
  zeile(3,!!A.fahrt,'');T('Fahrt zum Kunden (Servicegang, Wegpauschale)',LX+4,RT+3*RH+RH-6,{s:9,fit:LR-LX-6,min:5.5});
  for(var wi=0;wi<16;wi++){var wz=WA[wi];zeile(4+wi,!!(wz&&wz.x),wz?wz.t:'')}
  zeile(20,!!A.test,'');T('Allgemeine Funktionskontrolle und Testlauf durchgeführt',LX+4,RT+20*RH+RH-6,{s:9});
  zeile(21,!!A.ueber,'');var vw2=T('Funktionstüchtig übergeben · Visum',LX+4,RT+21*RH+RH-6,{s:9});
  if(A.visum)T(A.visum,LX+4+vw2+6,RT+21*RH+RH-6,{s:9.5,c:VAL,fit:200});
  /* Material: 16 freie Zeilen, 3 × Wellschlauch, Kleinmaterial */
  var FR=M.free||[],beiblatt=FR.length>16,FZ=beiblatt?FR.slice(0,15):FR;
  FZ.forEach(function(r,i){var bt=RT+i*RH,base=bt+RH-6;if(r.anz)T(r.anz,M0+(M1-M0)/2,base,{s:8.5,c:VAL,fit:M1-M0-6,mid:1});
    if(r.mat){var mt=clean(r.mat),ms=8.5,mwid=M2-M1-9;while(ms>7&&hv.widthOfTextAtSize(mt,ms)>mwid)ms=Math.round((ms-0.25)*100)/100;
      if(hv.widthOfTextAtSize(mt,ms)<=mwid)pg.drawText(mt,{x:M1+5,y:H-base,size:ms,font:hv,color:VAL});else TW(mt,M1+5,bt+8,mwid,2,{s:7.2,min:6,c:VAL,lh:7.8})}if(r.preis)T(r.preis,R-4,base,{s:8.5,c:VAL,right:1,fit:M2-M1})});
  if(beiblatt)T('Weitere '+(FR.length-15)+' Positionen: Beiblatt Seite 3',M1+5,RT+15*RH+RH-6,{s:8,c:GREY,fit:M2-M1-9});
  SA_WS.forEach(function(w,i){var base=RT+(16+i)*RH+RH-6,mw2=(M.ws||[])[i]||{};T('m',M1-5,base,{s:8.5,c:GREY,right:1});if(mw2.anz)T(String(mw2.anz).replace('.',DZ()),M1-14,base,{s:9,c:VAL,right:1,fit:28});T(w[1],M1+5,base,{s:9});if(mw2.preis)T(mw2.preis,R-4,base,{s:8.5,c:VAL,right:1})});
  (function(){var base=RT+19*RH+RH-6,kl=M.klein||{};box(M0+(M1-M0)/2-4.25,base,!!kl.x);T('Kleinmaterial',M1+5,base,{s:9});if(kl.preis)T(kl.preis,R-4,base,{s:8.5,c:VAL,right:1})})();
  /* Abschluss: Fertiggestellt, Folgetermin, Grund */
  y=RT+NR*RH+24;sect('Abschluss',L,R,y);y+=12;
  var fh=78,FX=L,DX=L+222;rrect(FX,y,R-FX,fh,4,{border:LINE,bw:0.7});vl(DX,y+8,y+fh-8);
  var a1=y+20;T('Fertiggestellt?',FX+10,a1,{b:1,s:9.5,fit:98});opt(FX+112,a1,EN.fertig==='ja','JA');opt(FX+152,a1,EN.fertig==='nein','NEIN');
  var a2=a1+21;T('Folgetermin nötig?',FX+10,a2,{b:1,s:9.5,fit:98});opt(FX+112,a2,EN.folge==='ja','JA');opt(FX+152,a2,EN.folge==='nein','NEIN');
  var a3=a2+21;T('am',FX+10,a3,{s:8.5,c:GREY});hl(FX+28,FX+118,a3+3);T('um',FX+124,a3,{s:8.5,c:GREY});hl(FX+142,DX-12,a3+3);
  if(EN.folge==='ja'&&EN.folgeDatum){T(EN.folgeDatum,FX+30,a3,{s:9.5,c:VAL,fit:86});if(EN.folgeZeit)T(EN.folgeZeit+' Uhr',FX+144,a3,{s:9.5,c:VAL,fit:DX-160-FX})}
  T('Grund, wenn nicht fertig',DX+12,a1,{b:1,s:9.5});
  for(var gi=0;gi<3;gi++)hl(DX+12,R-10,a1+17+gi*17);TW(EN.grund,DX+14,a1+14,R-10-DX-16,3,{s:9.5,min:7,c:VAL,lh:17});

  /* ===== Seite 3: Beiblatt Material (nur bei mehr als 16 Positionen) ===== */
  if(beiblatt){head(true,'SERVICE-AUFTRAG · BEIBLATT');var by=100;sect('Weiteres Material',L,R,by);by+=24;
    T('Anz./Einh.',L,by,{b:1,s:8,c:GREY});T('Material',L+80,by,{b:1,s:8,c:GREY});T('Preis/Stk',R,by,{b:1,s:8,c:GREY,right:1});hl(L,R,by+6,0.7,BOX);by+=22;
    FR.slice(15).forEach(function(r){if(by>H-70){head(true,'SERVICE-AUFTRAG · BEIBLATT');by=110}T(r.anz,L,by,{s:9,c:VAL,fit:72});var n=TW(r.mat,L+80,by,R-L-80-70,3,{s:9,min:7,c:VAL,lh:10.5});T(r.preis,R,by,{s:9,c:VAL,right:1});by+=Math.max(1,n)*10.5+6;hl(L,R,by-9);by+=6})}
  /* Fusszeile wie bei den übrigen Dokumenten */
  var fl=clean([st.firma||inp.firma||firmaName(),[st.kStrasse,st.kHausnr].filter(Boolean).join(' '),[st.kPlz,st.kOrt].filter(Boolean).join(' '),st.telefon?'T '+st.telefon:''].filter(function(s){return String(s||'').trim()}).join(' · '));
  pages.forEach(function(p,i){pg=p;T(fl,L,H-26,{s:7,c:GREY,fit:300});
    T(saFuss(inp.nr&&!leer?inp.nr:'',inp.form||'SA-01',i+1,pages.length),R,H-26,{s:7,c:GREY,right:1})});
  doc.setTitle(leer?'Service-Auftrag (Formular SA-01) zum Ausfüllen':(['Service-Auftrag',inp.nr].filter(Boolean).join(' ')+(inp.bez?' · '+inp.bez:'')));
  doc.setAuthor(st.firma||inp.firma||firmaName());doc.setSubject('Service-Auftrag (Formular SA-01)');doc.setCreator('David’s APP '+APP_VERSION);
  return await doc.save()};

/* ---------- Leeres Formular SA-01 zum Ausdrucken ---------- */
/* Fusszeile ohne Nummer: Das Wörterbuch der Kundendokumente kennt nur die Zeile mit Nummer */
function saFuss(nr,form,i,n){var z='Service-Auftrag '+(nr||'§§')+' · Formular '+form+' · Seite '+i+' von '+n;if(nr)return z;if(DOCLG!=='de'&&DOC_I18N[DOCLG])z=docTxtL(z);return z.replace(/\s*§§/,'')}
function saLeerInput(){return {leer:true,type:'SF',lang:inLg()||'de',form:'SA-01',nr:'',lauf:1,bez:'',firma:firmaName(),
  kopf:{},kunde:{nr:'',zeilen:[]},geraet:{},besp:{jn:'',text:''},erg:{sg:0,r1:'',r2:'',marke:'',modell:'',snr:'',zub:''},zustand:[],
  kosten:{kv:false,gebuehr:0,maxX:false,max:'',kvbez:false,garantie:false,garverl:false,kulanz:false,kulanzBem:''},
  zeiten:[],arb:{v:[],a:[],fahrt:false,test:false,ueber:false,visum:''},mat:{free:[],ws:[{},{},{}],klein:{x:false,preis:''}},
  ende:{fertig:'',grund:'',folge:'',folgeDatum:'',folgeZeit:''},sig:{png:null,datum:'',line:'',ohne:false},sigText:SCHEMA.SF.sigText,closed:false,
  meta:{title:'Service-Auftrag',form:'SA-01',nrLabel:'Service-Auftrag Nr.',nr:'',kunde:''}}}
async function saLeerPdf(){try{var b=await buildServiceAuftragPdf(saLeerInput());
    if(await saveFile('Service-Auftrag_SA-01_leer.pdf',b,'application/pdf'))toast('Leeres Formular gespeichert: Service-Auftrag_SA-01_leer.pdf')}
  catch(e){console.error(e);toast('Das Formular liess sich nicht erstellen.')}}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="sa-leer"]');if(!b)return;ev.preventDefault();ev.stopPropagation();saLeerPdf()},true);
/* Im Fenster «Servicegang» (Neu erfassen › Servicegang) ein Link zum leeren Formular */
var sgWahlDialogV150=sgWahlDialog;
sgWahlDialog=function(){var r=sgWahlDialogV150.apply(this,arguments);
  try{var dl=document.querySelector('#scrim .dialog'),ft=dl&&dl.querySelector('.foot');if(dl&&!dl.querySelector('[data-act="sa-leer"]')){var p=document.createElement('div');p.className='saleer';
    p.innerHTML='<button type="button" class="btn sm" data-act="sa-leer">'+I.pdf+'Leeres Formular (PDF)</button><span class="hint">Service-Auftrag zum Ausfüllen von Hand drucken.</span>';if(ft)dl.insertBefore(p,ft);else dl.appendChild(p)}}catch(e){}
  return r};
/* ===== ab 1.52: Namensauswahl bei der Anmeldung verständlich, «Alle hier freigeben», Server-Adresse vorgegeben ===== */
/* Keine Server-Adresse als Vorgabe: Jede Firma trägt ihre eigene ein. Der Zugangscode entsteht weiterhin in der App (sync.php) und steht nie in der App-Datei. */
if(typeof DEFAULT_SETTINGS==='object'&&DEFAULT_SETTINGS&&!DEFAULT_SETTINGS.srvUrl)DEFAULT_SETTINGS.srvUrl='';
/* Benutzerliste: alle noch nicht freigegebenen Personen mit einem Klick freigeben */
var admUserListRenderV151=admUserListRender;
var UOK_SEQ=0;
admUserListRender=async function(){var seq=++UOK_SEQ,r=await admUserListRenderV151.apply(this,arguments);
  try{var el=$('#admUserList');if(!el||!isAdmin())return r;
    var n=await userNichtFrei();if(seq!==UOK_SEQ)return r;   /* nur die jüngste Darstellung zählt (Freigabe und Neuaufbau können sich überholen) */
    var alt=document.getElementById('uOkAlle');if(alt)alt.remove();
    if(n.length>=2){var d=document.createElement('div');d.id='uOkAlle';d.className='note uokalle';
      d.innerHTML='<span>'+n.length+' Personen sind auf diesem Gerät noch nicht freigegeben.</span><button class="btn primary" data-act="u-ok-alle">Alle hier freigeben</button>';el.parentNode.insertBefore(d,el)}}catch(e){}
  return r};
async function userNichtFrei(){var metas=await metaUsers(),mm={};metas.forEach(function(m){mm[m.id]=m});
  return benutzer().filter(function(u){var m=mm[u.id];return u.role!=='admin'&&!u.disabled&&m&&!m.ok})}
async function userAlleFrei(){if(!isAdmin())return;var n=await userNichtFrei();if(!n.length){toast('Alle sind hier schon freigegeben.');return}
  var ops=[];for(var i=0;i<n.length;i++){var m=await DB.get('meta','user:'+n[i].id);if(m){m.ok=true;ops.push({store:'meta',put:m})}}
  if(ops.length)await DB.write(ops);audit('Benutzer auf Gerät „'+Dev.name()+'“ freigegeben: '+n.map(function(u){return u.name}).join(', '));
  await admUserListRender();toast(n.length+' Personen können sich hier jetzt anmelden')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="u-ok-alle"]');if(!b)return;ev.preventDefault();ev.stopPropagation();
  userNichtFrei().then(function(n){confirmDialog('Alle hier freigeben?',n.length+' Personen können sich danach auf diesem Gerät anmelden: '+esc(n.map(function(u){return u.name}).join(', '))+'.','Freigeben',function(){userAlleFrei()})})},true);
/* Notfall mit Generalschlüssel (früher «Frisch aufsetzen»), ab 1.52:
   - Gerät eures Teams mit hinterlegtem Generalschlüssel: setzt das Admin-Passwort neu (wie bisher).
   - Leeres Gerät oder Generalschlüssel nicht hinterlegt: kein Admin. Wege: Einladung, Backup, Passwort mit Wiederherstellungscode, Gerät leeren.
   - Ein ganz neues Team nur noch im Notfall (ab 1.58 ohne Eintippen: aufklappen, Knopf, Admin einrichten). */
var mkSchritt2V151=mkSchritt2;
mkSchritt2=function(){if(!MK||MK.modus==='pw')return mkSchritt2V151.apply(this,arguments);
  if(MK.neuesTeam){var r=mkSchritt2V151.apply(this,arguments),werk=MK.modus==='werk';
    try{var dl=document.querySelector('#scrim .dialog'),st=dl&&dl.querySelector('.mkstep');if(dl&&st&&!dl.querySelector('.mkneu')){var n=document.createElement('div');n.className='note '+(werk?'warn':'gold')+' mkneu';n.style.margin='0 0 12px';
      st.textContent='Schritt 2 von 2 · Neues Team gründen';var alt=dl.querySelector('.note.warn');if(alt)alt.remove();
      n.innerHTML=werk?'<b>Alle Daten auf diesem Gerät werden gelöscht</b>, auch die Personendaten der Mitarbeiter. Das neue Team gleicht nicht mit euren bisherigen Geräten ab.':'<b>Hier entsteht ein neues, leeres Team</b>, ohne Mitarbeiter und ohne Personendaten. Es gleicht nicht mit euren bisherigen Geräten ab.';st.parentNode.insertBefore(n,st.nextSibling);
      var ok=dl.querySelector('#mkOk');if(ok){ok.textContent='Neues Team gründen';if(werk)ok.classList.add('danger-fill')}}}catch(e){}
    return r}
  var werk=MK.modus==='werk';
  openDialog('<h2>Notfall mit Generalschlüssel</h2><p class="mkstep">Schritt 2 von 2 · '+(werk?'Admin-Passwort':'Gerät einrichten')+'</p>'+
    (werk?'<p>Auf diesem Gerät ist kein Notfall-Zugang hinterlegt (ab 1.53 mit Generalschlüssel und Wiederherstellungsschlüssel). Damit lässt sich hier kein Admin übernehmen.</p>'
         :'<p>Dieses Gerät ist leer. Mit dem Generalschlüssel wird hier kein Admin eingerichtet. Zu eurem Team kommt es so:</p>')+
    '<div class="menu mkwege">'+(werk?
      '<button data-act="mk-forgot">'+I.key+'<div>Passwort vergessen<span>Mit dem Wiederherstellungscode des Kontos ein neues Passwort setzen.</span></div></button>'+
      '<button data-act="mk-leeren">'+I.trash+'<div>Gerät zurücksetzen<span>Löscht alles auf diesem Gerät. Danach aus dem Backup oder mit dem QR-Code vom Admin-Gerät neu einrichten.</span></div></button>'
     :'<button data-act="mk-backup">'+I.sync+'<div>Aus Backup wiederherstellen<span>Mit der Datei Backup_….json und dem Wiederherstellungsschlüssel.</span></div></button>'+
      '<button data-act="mk-einladung">'+I.camera+'<div>QR-Code vom Admin-Gerät<span>Das Admin-Gerät zeigt ihn unter Admin › Abgleich & Geräte › «QR-Code zeigen».</span></div></button>')+'</div>'+
    '<details class="mknot"><summary>Notfall: ganz neues Team gründen</summary><p class="hint">Nur wenn es weder ein Gerät noch ein Backup eures Teams mehr gibt. Das neue Team ist leer, ohne Mitarbeiter, und gleicht nicht mit bisherigen Geräten ab.'+(werk?' Alle Daten auf diesem Gerät werden gelöscht, auch die Personendaten der Mitarbeiter.':'')+'</p>'+
      '<button type="button" class="btn danger-fill" data-act="mk-neu-team">Neues Team gründen</button></details>'+
    '<div class="foot"><button class="btn" data-act="mk-zurueck">Zurück</button><button class="btn primary" data-act="mk-schliessen">Schliessen</button></div>',{center:true})};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="mk-"]');if(!b)return;var act=b.dataset.act;
  if(['mk-einladung','mk-backup','mk-forgot','mk-leeren','mk-neu-team','mk-schliessen'].indexOf(act)<0)return;ev.preventDefault();ev.stopPropagation();
  if(act==='mk-neu-team'){if(MK){MK.neuesTeam=true;mkSchritt2()}return}
  MK=null;closeDialog();
  if(act==='mk-einladung'){LOCK.page='new';renderLock()}
  else if(act==='mk-backup'){LOCK.fromLogin=false;LOCK.page='update';renderLock()}
  else if(act==='mk-forgot'){forgotDialog()}
  else if(act==='mk-leeren'){rescueFreshDialog()}},true);
/* ===== ab 1.52: Zurück-Taste von Android in der App (APK) =====
   Bisher schloss die Zurück-Taste (oder die Wischgeste vom Rand) die ganze App. Jetzt geht sie einen Schritt zurück:
   Auswahlliste oder Hinweis, Vorlagen, PDF-Ansicht, Unterschrift, Fotoerfassung, Fenster, Admin-Unterseite, Seite, Reiter.
   Fenster: «Zurück» im Fenster (mehrstufig), sonst «Abbrechen» oder «Schliessen». Fenster, in denen etwas läuft oder eine Wahl nötig ist, bleiben offen.
   Auf der Startseite und der Anmeldeseite schliesst erst ein zweites «Zurück» innert 2,5 Sekunden die App (sie bleibt im Hintergrund, die automatische Sperre gilt).
   Braucht in der APK das Capacitor-Modul «App» (ab APK 1.52). Im Browser und in der Windows-App ändert sich nichts. */
var ZR={t:0,an:false};
var openDialogV151=openDialog;
openDialog=function(html,opts){var r=openDialogV151.apply(this,arguments);try{var s=document.getElementById('scrim');if(s)s.dataset.modal=opts&&opts.modal?'1':''}catch(e){}return r};
function zrSicht(el){return !!(el&&el.isConnected&&(el.offsetWidth||el.offsetHeight||el.getClientRects().length))}
function zrText(b){return String(b.textContent||'').replace(/\s+/g,' ').trim()}
function zrFenster(s){var dl=s.querySelector('.dialog')||s;
  var f=Array.prototype.slice.call(dl.querySelectorAll('.foot button')).filter(function(b){return !b.disabled&&zrSicht(b)});
  var b=f.filter(function(x){return /^[‹◀←]?\s*Zurück$/.test(zrText(x))})[0]
    ||f.filter(function(x){return x.dataset.act==='dlg-close'})[0]
    ||f.filter(function(x){return /^(Abbrechen|Schliessen|Später|Nicht jetzt|Jetzt nicht)$/.test(zrText(x))})[0];
  if(b){b.click();return true}
  if(s.dataset.modal==='1'){var knopf=Array.prototype.some.call(dl.querySelectorAll('button'),function(x){return !x.disabled&&zrSicht(x)});
    toast(knopf?'Bitte zuerst im Fenster wählen.':'Bitte warten, bis es fertig ist.');return true}
  closeDialog();return true}
/* ein Schritt zurück; false = nichts mehr zurück (Startseite bzw. Anmeldeseite) */
function zrSchritt(){
  var leicht=false;
  if(document.querySelector('.ddm-menu.open')){ddmClose();leicht=true}
  if(Array.prototype.some.call(document.querySelectorAll('.sugg'),function(b){return !b.hidden&&zrSicht(b)})){hideAllSugg();leicht=true}
  if(document.querySelector('.qhtip')){document.body.dispatchEvent(new MouseEvent('click',{bubbles:true}));var t=document.querySelector('.qhtip');if(t)t.remove();leicht=true}
  if(leicht)return true;
  if(nvDrawer())return true;
  var o=$('#sigOverlay');if(o&&o.classList.contains('open')){Sig.close();return true}
  o=$('#scanOverlay');if(o&&o.classList.contains('open')){Scan.cancel();return true}
  if(document.getElementById('vlpick')){vlpickClose(true);return true}
  var pv=Array.prototype.slice.call(document.querySelectorAll('[data-pvclose]')).filter(zrSicht)[0];if(pv){pv.click();return true}
  var s=$('#scrim');if(s){if(nvDlgSchutz())return true;return zrFenster(s)}
  if(!Auth.unlocked){var b=['add-back','invite-cancel','lehrling-back'].map(function(a){return Array.prototype.slice.call(document.querySelectorAll('#app [data-act="'+a+'"]')).filter(zrSicht)[0]}).filter(Boolean)[0];
    if(b){b.click();return true}return false}
  if(S.view==='home'&&S.tab==='admin'&&(S.admSub||S.admDir)){if(S.admSub)S.admSub=null;else S.admDir=null;render();scrollTopAll();return true}
  if(S.view!=='home'||S.stack.length){doBack();return true}
  if(nvZurueck())return true;
  if(S.tab!=='dash'){S.tab='dash';S.q='';render();scrollTopAll();return true}
  return false}
function zrTaste(){try{if(zrSchritt()){ZR.t=0;return}}catch(e){console.warn('Zurück',e);try{closeDialog()}catch(e2){}return}
  var n=Date.now();if(n-ZR.t<2500){ZR.t=0;capRufen('App','minimizeApp').catch(function(){return capRufen('App','exitApp')}).catch(function(){});return}
  ZR.t=n;toast('Nochmals «Zurück», um die App zu schliessen')}
function zrAnmelden(){if(ZR.an||!capNativ()||!capHat('App'))return;
  var cb=function(d,err){if(err)return;zrTaste()},p=capPlugin('App'),C=window.Capacitor;
  try{if(p&&typeof p.addListener==='function'){p.addListener('backButton',cb);ZR.an=true;return}}catch(e){}
  try{if(C&&typeof C.addListener==='function'){C.addListener('App','backButton',cb);ZR.an=true;return}}catch(e){}
  try{if(C&&typeof C.nativeCallback==='function'){C.nativeCallback('App','addListener',{eventName:'backButton'},cb);ZR.an=true}}catch(e){console.warn('Zurück-Taste nicht verfügbar',e)}}
zrAnmelden();if(!ZR.an){document.addEventListener('DOMContentLoaded',zrAnmelden);window.addEventListener('load',zrAnmelden)}
/* ===== ab 1.53: Notfall mit Generalschlüssel nur noch mit zwei Schlüsseln des Inhabers =====
   Hinterlegen (Einstellungen › Mein Profil) und der Notfall selbst brauchen den Generalschlüssel (20 Zeichen) UND den
   Wiederherstellungsschlüssel (16 Ziffern). Der Notfall-Zugang ist mit beiden zusammen verschlüsselt (gv:2):
   Wer nur einen kennt, kommt nicht an den Admin, auch nicht mit technischen Mitteln.
   Ältere Hinterlegungen (nur Generalschlüssel) gelten nicht mehr: Sie werden beim Start auf jedem Gerät und beim
   Admin-Login im Admin-Konto entfernt (wandert per Abgleich auf alle Geräte). Danach einmal neu hinterlegen. */
function g2Key(gs,wk){return String(gs||'').toUpperCase().replace(/[^A-Z0-9]/g,'')+'|'+String(wk||'').replace(/[^0-9]/g,'')}
var G_FELDER=['gsalt','giter','gwrap','gapr','gv'];
function gAlt(o){return !!(o&&o.gwrap&&o.gv!==2)}
function gNeu(o){return !!(o&&o.gwrap&&o.gv===2)}
function gWeg(o){G_FELDER.forEach(function(f){delete o[f]});return o}
var gBlobV152=gBlob;
gBlob=async function(k,raw,priv){var o=await gBlobV152(k,raw,priv);if(String(k).indexOf('|')>0)o.gv=2;return o};
var credFieldsV152=credFields;
credFields=function(o){var c=credFieldsV152(o);if(gNeu(o))c.gv=2;else{delete c.gsalt;delete c.giter;delete c.gwrap;delete c.gapr}return c};
/* auf diesem Gerät: alte Hinterlegungen entfernen (geht auch vor der Anmeldung) */
async function gAltMeta(){try{var ms=await metaUsers(),ops=[];
    for(var i=0;i<ms.length;i++){var m=await DB.get('meta',ms[i].k);if(gAlt(m))ops.push({store:'meta',put:gWeg(m)})}
    if(ops.length)await DB.write(ops);return ops.length}catch(e){return 0}}
/* im Admin-Konto (wird abgeglichen): alte Hinterlegung entfernen, Admin erinnern */
async function gAltRec(){try{if(!(Auth.unlocked&&isAdmin()))return;var n=0;
    recs('benutzer').forEach(function(r){if(r&&r.role==='admin'&&r.cred&&gAlt(r.cred)){r.cred=gWeg(Object.assign({},r.cred));touch(r,{now:true});n++}});
    await gAltMeta();
    if(n){try{audit('Alte Hinterlegung des Generalschlüssels entfernt: Der Notfall braucht ab 1.53 zusätzlich den Wiederherstellungsschlüssel')}catch(e){}
      toast('Bitte den Generalschlüssel neu hinterlegen: Einstellungen › Mein Profil (jetzt mit Wiederherstellungsschlüssel).')}}catch(e){console.warn(e)}}
function gHat(){var r=null;try{r=meRec()}catch(e){}return !!(r&&r.cred&&gNeu(r.cred))}
var openSessionV152=openSession;
openSession=async function(){var r=await openSessionV152.apply(this,arguments);setTimeout(gAltRec,2500);return r};
setTimeout(gAltMeta,0);
/* Hinterlegen: beide Schlüssel */
ghDialog=function(){if(!(Auth.unlocked&&isAdmin()))return;
  openDialog('<h2>Generalschlüssel hinterlegen</h2><p>Speichert den Notfall-Zugang verschlüsselt im Admin-Konto. Er braucht <b>zwei Schlüssel des Inhabers</b>: den Generalschlüssel und den Wiederherstellungsschlüssel. Wer nur einen kennt, kommt nicht an den Admin. Danach setzt «Notfall mit Generalschlüssel» (Anmeldeseite › «Passwort vergessen?») auf jedem Gerät des Teams das Admin-Passwort neu, ohne Daten zu löschen. Nach dem Hinterlegen mit allen Geräten abgleichen.</p>'+
    (gHat()?'<div class="note" style="margin:0 0 12px">Bereits hinterlegt. Nochmals hinterlegen ersetzt den bisherigen Notfall-Zugang.</div>':'')+
    '<div class="fld"><label class="lab" for="ghKey">Generalschlüssel (20 Zeichen)</label><input id="ghKey" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div>'+
    '<div class="fld"><label class="lab" for="ghWk">Wiederherstellungsschlüssel (16 Ziffern)</label><input id="ghWk" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></div>'+
    '<p class="err" id="ghErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="gh-go" id="ghGo">Hinterlegen</button></div>',{center:true})};
ghGo=async function(){var k=($('#ghKey')||{}).value,wk=($('#ghWk')||{}).value,err=$('#ghErr'),b=$('#ghGo');if(!(Auth.unlocked&&isAdmin()))return;
  if(Throttle.wait('_master')){throttleCountdown('#ghErr','#ghGo','_master');return}
  if(b)b.disabled=true;
  try{
    if(!(await masterKeyOk(k))){Throttle.fail('_master');if(err)err.textContent='Der Generalschlüssel stimmt nicht.';return}
    if(!(await rescueOk(wk))){Throttle.fail('_master');if(err)err.textContent='Der Wiederherstellungsschlüssel stimmt nicht.';return}
    Throttle.ok('_master');
    if(!Sec.teamRaw||!ASig.privJwk){if(err)err.textContent='Bitte als Admin neu anmelden und nochmals versuchen.';return}
    var blob=await gBlob(g2Key(k,wk),Sec.teamRaw,ASig.privJwk);
    var u=await metaUserByLogin(ADMIN_LOGIN);if(!u){u=(await metaUsers()).filter(function(x){return x.role==='admin'})[0]}
    if(!u){if(err)err.textContent='Admin-Konto nicht gefunden.';return}
    gWeg(u);Object.assign(u,blob);await DB.write([{store:'meta',put:u}]);
    var r=rec(u.id);if(r){r.cred=Object.assign(gWeg(Object.assign({},r.cred||{})),blob);touch(r,{now:true})}
    try{audit('Generalschlüssel hinterlegt (mit Wiederherstellungsschlüssel)')}catch(e){}
    closeDialog();toast('Hinterlegt. Jetzt mit allen Geräten abgleichen.');try{if(S.tab==='einst'||S.tab==='admin')render()}catch(e){}
  }finally{if(b&&b.isConnected)b.disabled=false}};
/* Notfall: alte Hinterlegung zählt nicht; im Schritt 2 zusätzlich der Wiederherstellungsschlüssel */
var mkWeiterV152=mkWeiter;
mkWeiter=async function(){await gAltMeta();return mkWeiterV152.apply(this,arguments)};
var mkSchritt2V152=mkSchritt2;
mkSchritt2=function(){if(MK&&MK.modus==='pw'&&!gNeu(MK.adm))MK.modus='werk';
  var r=mkSchritt2V152.apply(this,arguments);
  try{if(MK&&MK.modus==='pw'){var dl=document.querySelector('#scrim .dialog'),f=dl&&dl.querySelector('#mkPw'),fld=f&&f.closest('.fld');
    if(fld&&!dl.querySelector('#mkWk')){var box=document.createElement('div');
      box.innerHTML='<p class="hint mkwkhint">Dazu braucht es zusätzlich den Wiederherstellungsschlüssel des Inhabers.</p><div class="fld"><label class="lab" for="mkWk">Wiederherstellungsschlüssel (16 Ziffern)</label><input id="mkWk" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></div>';
      while(box.firstChild)fld.parentNode.insertBefore(box.firstChild,fld)}}}catch(e){}
  return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="mk-ok2"]');if(!b||!MK||MK.modus!=='pw')return;
  ev.preventDefault();ev.stopPropagation();if(b.disabled)return;
  var wk=String(($('#mkWk')||{}).value||'').replace(/[^0-9]/g,''),err=$('#mkErr');
  if(Throttle.wait('_master')){throttleCountdown('#mkErr','#mkOk','_master');return}
  if(wk.length!==16){if(err)err.textContent='Bitte den Wiederherstellungsschlüssel (16 Ziffern) eingeben.';return}
  b.disabled=true;
  rescueOk(wk).then(function(ok){b.disabled=false;if(!MK)return;
    if(!ok){Throttle.fail('_master');if(Throttle.wait('_master'))throttleCountdown('#mkErr','#mkOk','_master');else if(err)err.textContent='Der Wiederherstellungsschlüssel stimmt nicht.';return}
    if(!MK.gs)MK.gs=MK.key;MK.key=g2Key(MK.gs,wk);mkOk2()})},true);
/* ===== ab 1.54: Dateien auf dem Handy leichter finden =====
   1) Klare Dateinamen: Einladung_…, Rettungsdatei_…, Backup_…, Backup-Extra_…, Abgleich_…, Ordner-Backup_…,
      Totalexport_… statt EIN, RET, BAK, EXB, ABG, ORD, TOT. Die App erkennt Dateien am Inhalt: ältere Dateien gehen weiter.
   2) Android-App: Beim Laden von Einladung, Rettungsdatei, Datensicherung und Abgleich-Dateien zeigt sie zuerst die passenden
      Dateien aus «Dokumente › Davids APP», neueste zuerst. «Andere Datei wählen …» öffnet wie bisher die Auswahl von Android
      (Downloads, Mail, WhatsApp). Im Browser und in der Windows-App bleibt alles wie bisher. */
var CW={inp:null,art:'',files:[],sel:{}};
var CW_ARTEN={
  einladung:{t:'Einladung wählen',re:/^(EIN|Einladung)[_ ].*\.txt$/i},
  rettung:{t:'Rettungsdatei wählen',re:/^(RET|Rettungsdatei)[_ ].*\.json$/i},
  sicherung:{t:'Datensicherung wählen',re:/^(BAK|EXB|Datensicherung)[-_ ].*\.json$/i},
  abgleich:{t:'Abgleich-Dateien wählen',re:/^(ABG|Abgleich)[_ ]/i}};
function cwArt(inp){if(!inp||inp.tagName!=='INPUT'||inp.type!=='file')return '';if(inp.dataset.capArt)return inp.dataset.capArt;
  var id=inp.id;if(id==='updBk'||id==='rrFile')return 'rettung';if(id==='updEx'||id==='importFile')return 'sicherung';if(id==='qrsFileInput')return 'abgleich';return ''}
function cwAktiv(){try{return capNativ()&&capHat('Filesystem')}catch(e){return false}}
function cwGroesse(n){n=+n||0;return n<1024?n+' B':n<1048576?Math.round(n/1024)+' KB':(n/1048576).toFixed(1).replace('.',DZ())+' MB'}
function cwZu(){var w=document.getElementById('capWahl');if(w)w.remove();CW.inp=null;CW.files=[];CW.sel={}}
async function cwListe(re){var r=await capRufen('Filesystem','readdir',{path:CAP_ORDNER,directory:'DOCUMENTS'}),a=(r&&r.files)||[];
  return a.map(function(f){return typeof f==='string'?{name:f,mtime:0,size:0}:{name:String(f.name||''),mtime:+f.mtime||+f.ctime||0,size:+f.size||0,type:f.type}})
    .filter(function(f){return f.type!=='directory'&&re.test(f.name)})
    .sort(function(x,y){return (y.mtime-x.mtime)||(x.name<y.name?1:x.name>y.name?-1:0)}).slice(0,40)}
async function cwLesen(f){var r=await capRufen('Filesystem','readFile',{path:CAP_ORDNER+'/'+f.name,directory:'DOCUMENTS'}),d=r&&r.data;
  var typ=/\.json$/i.test(f.name)?'application/json':/\.txt$/i.test(f.name)?'text/plain':'application/octet-stream',opt={type:typ,lastModified:f.mtime||Date.now()};
  if(typeof Blob!=='undefined'&&d instanceof Blob)return new File([d],f.name,opt);
  var bin=atob(String(d||'').replace(/^data:[^,]*,/,'')),u8=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  return new File([u8],f.name,opt)}
async function cwNehmen(list){var inp=CW.inp;if(!inp||!list.length)return;
  try{var fs=[];for(var i=0;i<list.length;i++)fs.push(await cwLesen(list[i]));
    var dt=new DataTransfer();fs.forEach(function(f){dt.items.add(f)});cwZu();inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}))}
  catch(e){console.warn('Datei lesen',e);toast('Die Datei liess sich nicht lesen. Bitte «Andere Datei wählen».')}}
async function cwOeffnen(inp,art){cwZu();CW.inp=inp;CW.art=art;var A=CW_ARTEN[art],multi=!!inp.multiple;
  var w=document.createElement('div');w.id='capWahl';w.className='scrim center capwahl';
  w.innerHTML='<div class="dialog center" role="dialog" aria-modal="true" aria-labelledby="cwT"><h2 id="cwT">'+esc(A.t)+'</h2>'+
    '<p class="hint" style="margin:0 0 4px">Auf diesem Handy im Ordner <b>'+esc(typeof ablOrt==='function'?ablOrt():'Dokumente › Davids APP')+'</b>, neueste zuerst.'+(multi?' Mehrere antippen, dann «Übernehmen».':'')+'</p>'+
    '<div id="cwListe" class="menu"><p class="hint" style="padding:12px 4px;margin:0">Dateien werden gesucht …</p></div>'+
    '<p class="hint" style="margin:12px 0 0">Per Mail, WhatsApp oder Quick Share bekommen? Dann «Andere Datei wählen» und dort «Downloads».</p>'+
    '<div class="foot"><button type="button" class="btn" data-cw="zu">Abbrechen</button><button type="button" class="btn" data-cw="andere">Andere Datei wählen …</button>'+
    (multi?'<button type="button" class="btn primary" data-cw="ok" disabled>Übernehmen</button>':'')+'</div></div>';
  document.body.appendChild(w);
  var files=[];try{files=await cwListe(A.re)}catch(e){files=[]}
  if(CW.inp!==inp||!document.getElementById('capWahl'))return;
  CW.files=files;var l=document.getElementById('cwListe');
  l.innerHTML=files.length?files.map(function(f,i){return '<button type="button" data-cw-i="'+i+'"'+(multi?' aria-pressed="false"':'')+'>'+I.json+'<div class="cwname">'+esc(f.name)+'<span>'+esc(fmtStamp(f.mtime))+(f.size?' · '+esc(cwGroesse(f.size)):'')+'</span></div></button>'}).join('')
    :'<div class="note" style="margin:10px 4px">Hier liegt noch keine passende Datei. Mit «Andere Datei wählen» findest du Dateien aus Downloads, Mail oder WhatsApp.</div>'}
document.addEventListener('click',function(ev){var inp=ev.target;if(!inp||inp.tagName!=='INPUT'||inp.type!=='file'||inp.dataset.cwFrei==='1')return;
  var art=cwArt(inp);if(!art||!cwAktiv())return;ev.preventDefault();cwOeffnen(inp,art)},true);
document.addEventListener('click',function(ev){var w=document.getElementById('capWahl');if(!w||!ev.target||!w.contains(ev.target))return;
  if(ev.target===w){ev.preventDefault();ev.stopPropagation();cwZu();return}
  var b=ev.target.closest('button');if(!b)return;ev.preventDefault();ev.stopPropagation();
  if(b.dataset.cw==='zu'){cwZu();return}
  if(b.dataset.cw==='andere'){var inp=CW.inp;cwZu();if(inp&&inp.isConnected){inp.dataset.cwFrei='1';try{inp.click()}finally{delete inp.dataset.cwFrei}}return}
  if(b.dataset.cw==='ok'){var sel=CW.files.filter(function(f,i){return CW.sel[i]});if(sel.length)cwNehmen(sel);return}
  if(b.dataset.cwI!=null){var i=+b.dataset.cwI;if(CW.inp&&CW.inp.multiple){CW.sel[i]=!CW.sel[i];b.setAttribute('aria-pressed',String(!!CW.sel[i]));
      var ok=w.querySelector('[data-cw="ok"]'),n=Object.keys(CW.sel).filter(function(k){return CW.sel[k]}).length;if(ok){ok.disabled=!n;ok.textContent=n?'Übernehmen ('+n+')':'Übernehmen'}}
    else if(CW.files[i])cwNehmen([CW.files[i]])}},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&document.getElementById('capWahl')){ev.preventDefault();ev.stopPropagation();cwZu()}},true);
var zrSchrittV153=zrSchritt;
zrSchritt=function(){if(document.getElementById('capWahl')){cwZu();return true}return zrSchrittV153.apply(this,arguments)};
/* Einladung laden: die Auswahl weiss, dass eine Einladung gesucht ist */
inviteFromFile=function(){var inp=document.createElement('input');inp.type='file';inp.accept='.txt,text/plain';inp.style.display='none';inp.dataset.capArt='einladung';document.body.appendChild(inp);
  inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];inp.remove();if(!f)return;
    var r=new FileReader();r.onload=function(){applyInviteText(r.result)};r.onerror=function(){toast('Die Datei liess sich nicht lesen')};r.readAsText(f)});
  inp.click()};
/* ===== ab 1.55: Ein Backup, eine Datei =====
   «Backup erstellen» speichert Backup_….json mit zwei Teilen:
   - bak: alle Daten, mit dem Teamschlüssel verschlüsselt (wie bisher Datensicherung_…): zum Einlesen auf einem Gerät des Teams.
   - notfall: die ganze Datenbank mit Konten (wie bisher Rettungsdatei_…), verschlüsselt für den Inhaber (ECDH P-256 + AES-GCM,
     Schlüssel des Inhaberprotokolls). Zum Öffnen braucht es den Wiederherstellungsschlüssel. Der verpackte private Schlüssel
     liegt in der Datei, darum genügt auf einem leeren Gerät diese eine Datei.
   Einrichten einmal mit dem Wiederherstellungsschlüssel (startet auch das Inhaberprotokoll). Danach entsteht der Notfall-Teil
   ohne Schlüssel, auch beim automatischen Extra-Backup. Ältere Sicherungen (Rettungsdatei_ + Datensicherung_) gehen weiter. */
var NFB={gefragt:false,dann:null};
function nfBereit(){var r=inhKeyRec();return !!(r&&r.pub&&r.ct&&r.salt&&r.iv)}
async function nfTeil(){var r=inhKeyRec();if(!nfBereit())return null;
  await bilFlush();await Local.flushAll();
  var cases=await DB.all('cases'),meta=await DB.all('meta');
  var pub=await crypto.subtle.importKey('spki',b64d(r.pub),{name:'ECDH',namedCurve:'P-256'},false,[]);
  var eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
  var k=await crypto.subtle.deriveKey({name:'ECDH',public:pub},eph.privateKey,{name:'AES-GCM',length:256},false,['encrypt']),iv=rnd(12);
  var pl=JSON.stringify({app:'servicemappe',rescue:1,version:1,exportedAt:new Date().toISOString(),device:{id:Dev.id(),name:Dev.name(),num:lsGet('servicemappe.devNum')||''},cases:cases,meta:meta});
  var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,TE.encode(pl));
  return {v:1,fp:r.fp,key:{salt:r.salt,iv:r.iv,ct:r.ct},e:b64e(await crypto.subtle.exportKey('raw',eph.publicKey)),iv:b64e(iv),ct:b64e(ct)}}
async function kombiPayload(list){var bak=JSON.parse(await dbPayload(list)),nf=null;
  try{nf=await nfTeil()}catch(e){console.warn('Notfall-Teil nicht erstellt',e);nf=null}
  var o={app:'servicemappe',backup:1,version:1,exportedAt:new Date().toISOString(),device:{name:Dev.label()},count:list.length,bak:bak};
  if(nf)o.notfall=nf;return JSON.stringify(o)}
async function nfOeffnen(nf,code){var cc=String(code||'').replace(/[^0-9]/g,''),pk;
  try{pk=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(nf.key.iv)},await inhKek(cc,b64d(nf.key.salt)),b64d(nf.key.ct))}catch(e){throw new Error('code')}
  var priv=await crypto.subtle.importKey('pkcs8',pk,{name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);
  var ep=await crypto.subtle.importKey('raw',b64d(nf.e),{name:'ECDH',namedCurve:'P-256'},false,[]);
  var dk=await crypto.subtle.deriveKey({name:'ECDH',public:ep},priv,{name:'AES-GCM',length:256},false,['decrypt']);
  var p=JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(nf.iv)},dk,b64d(nf.ct))));
  if(!p||p.rescue!==1)throw new Error('format');return p}
/* wie restoreRescueBackup, aber mit dem schon entschlüsselten Inhalt */
async function nfRestore(payload){
  var ops=[{store:'cases',clear:true},{store:'meta',clear:true}];
  (payload.cases||[]).forEach(function(r){if(r&&r.id!=null)ops.push({store:'cases',put:r})});
  (payload.meta||[]).forEach(function(r){if(r&&r.k!=null)ops.push({store:'meta',put:r})});
  if(ops.length)await DB.write(ops);
  try{localStorage.removeItem('servicemappe.killed');localStorage.removeItem('servicemappe.killTimer')}catch(e){}
  return payload}
function kombiLesen(d){return !!(d&&d.app==='servicemappe'&&d.backup===1)}
/* Backup erstellen: eine Datei */
function nfEinrichtenDialog(dann){NFB.dann=dann||null;
  openDialog('<h2>Backup einrichten</h2><p>Damit ein Backup allein zum Wiederherstellen genügt, einmal den <b>Wiederherstellungsschlüssel des Inhabers</b> (16 Ziffern) eingeben. Danach geht jedes Backup mit einem Tipp, auch das automatische Extra-Backup.'+
    qh('Der Schlüssel selbst wird nicht gespeichert. Die App legt damit den Notfall-Teil an, den nur dieser Schlüssel wieder öffnet. Dabei startet auch das Inhaberprotokoll.')+'</p>'+
    '<div class="fld"><label class="lab" for="bkCode">Wiederherstellungsschlüssel (16 Ziffern)</label><input id="bkCode" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></div><p class="err" id="bkErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn" data-act="bk-ohne">Ohne Notfall-Teil</button><button class="btn primary" data-act="bk-einrichten" id="bkGo">Einrichten</button></div>',{center:true})}
document.addEventListener('click',async function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="bk-einrichten"],[data-act="bk-ohne"]');if(!b||b.disabled||!Auth.unlocked)return;
  ev.preventDefault();ev.stopPropagation();var dann=NFB.dann;
  if(b.dataset.act==='bk-ohne'){NFB.gefragt=true;NFB.dann=null;closeDialog();if(dann)dann();return}
  var code=($('#bkCode')||{}).value||'',err=$('#bkErr');
  if(Throttle.wait('_master')){throttleCountdown('#bkErr','#bkGo','_master');return}
  b.disabled=true;
  try{if(!(await rescueOk(code))){Throttle.fail('_master');if(err)err.textContent='Der Wiederherstellungsschlüssel stimmt nicht.';return}
    Throttle.ok('_master');if(!nfBereit())await inhEinrichten(code);
    try{audit('Backup eingerichtet: ein Backup genügt ab jetzt zum Wiederherstellen')}catch(e){}
    NFB.dann=null;closeDialog();toast('Eingerichtet.');try{render()}catch(e){}if(dann)dann()}
  catch(e){console.warn(e);if(err)err.textContent='Das Einrichten hat nicht geklappt. Bitte nochmals versuchen.'}
  finally{if(b.isConnected)b.disabled=false}},true);
exportJson=async function(){await bilFlush();var list=allLive();if(!list.length){toast('Keine Daten zum Exportieren');return}
  if(!nfBereit()&&isAdmin()&&!NFB.gefragt){nfEinrichtenDialog(function(){exportJson()});return}
  var name=fnJoin('Backup',fnDev(),fnS())+'.json',voll=nfBereit(),payload=await kombiPayload(list);
  if(await saveFile(name,payload,'application/json')){markExport();toast(voll?'Backup gespeichert. Diese eine Datei genügt zum Wiederherstellen.':'Backup gespeichert, ohne Notfall-Teil.')}};
shareJson=async function(){await bilFlush();var list=allLive(),name=fnJoin('Backup',fnDev(),fnS())+'.json',payload=await kombiPayload(list),file=new File([payload],name,{type:'application/json'});
  try{await navigator.share({files:[file],title:'David’s APP Backup'})}catch(e){if(e&&e.name==='AbortError')return;await saveFile(name,payload,'application/json')}};
/* Backup einpflegen auf einem Gerät des Teams: aus der Backup-Datei den Teil mit dem Teamschlüssel nehmen */
var importFileV154=importFile;
importFile=function(file){if(!file||typeof file.text!=='function')return importFileV154.apply(this,arguments);
  file.text().then(function(t){var d=null;try{d=JSON.parse(t)}catch(e){}
    if(kombiLesen(d)){if(!d.bak){toast('Dieses Backup enthält keine Daten.');return}
      importFileV154(new File([JSON.stringify(d.bak)],file.name,{type:'application/json'}));return}
    importFileV154(file)}).catch(function(){importFileV154(file)})};
/* Startseite: Backup einpflegen mit einer Datei */
lockUpdateHTML=function(hasAcc){
  var ok=function(x,z){return x?'<span class="updok">✓ Gewählt: '+esc(x.name)+(z||'')+'</span>':''};
  return '<div class="lockl" style="margin:0 0 8px"><button class="linkbtn" data-act="add-back">← Zurück</button></div><h1>Aus Backup wiederherstellen</h1>'+
    '<div class="note gold" style="margin:0 0 14px"><b>Das neueste Backup nehmen.</b> Was danach dazukam, kommt mit dem ersten Abgleich.</div>'+
    '<div class="updplan"><b>Das brauchst du</b><ol><li>die Datei Backup_….json</li><li>den Wiederherstellungsschlüssel (16 Ziffern)</li></ol>Aufwand: etwa 1 Minute. Danach mit dem Admin-Passwort anmelden, das beim Erstellen des Backups galt, oder eine neue Person mit «Neuer Mitarbeiter» aufnehmen.</div>'+
    (hasAcc?'<div class="note warn" style="margin:0 0 14px"><b>Auf diesem Gerät sind bereits Daten.</b> Sie werden durch das Backup ersetzt.</div>':'')+
    '<div class="updbox"><div class="updhd"><span class="updnr">1</span><b>Backup-Datei</b></div>'+
      '<span class="fhint">Holt alles zurück: Admin-Konto, Einstellungen, Kunden, Aufträge und Dokumente.</span>'+
      '<div class="fld"><div class="lab">Datei wählen</div><input id="updBk" type="file" accept="application/json,.json"><span class="fhint" id="updBkInfo">'+ok(UPD.rc,UPD.rc&&UPD.rc.kombi?' (enthält alles)':'')+'</span></div></div>'+
    '<div class="updbox"><div class="updhd"><span class="updnr">2</span><b>Wiederherstellungsschlüssel</b></div>'+
      '<div class="fld"><label class="lab" for="updRc">Wiederherstellungsschlüssel bitte eingeben</label><input id="updRc" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"></div>'+
      '<label class="updother"><input type="checkbox" id="updSelf"><span>'+uiSatz('Dieses Gerät hat das Backup *selbst erstellt* (gleiches Gerät, neu eingerichtet).')+'<span class="fhint">Sonst leer lassen: Das Gerät behält seine eigene Kennung.'+qh('Ein anderes Gerät, z. B. für eine neue Person, braucht seine eigene Gerätekennung. Nur wenn genau dieses Gerät das Backup erstellt hat, übernimmt es die bisherige Kennung und Nummer (z. B. Hauptgerät).')+'</span></span></label></div>'+
    '<details class="updalt" id="updAlt"'+(UPD.rc&&!UPD.rc.kombi?' open':'')+'><summary>Ältere Sicherung aus zwei Dateien</summary>'+
      '<p class="fhint">Bis Version 1.54 bestand eine Sicherung aus Rettungsdatei_….json und Datensicherung_….json. Dann oben die Rettungsdatei wählen und hier die Datensicherung, falls vorhanden.</p>'+
      '<div class="fld"><div class="lab">Datensicherung wählen (freiwillig)</div><input id="updEx" type="file" accept="application/json,.json"><span class="fhint" id="updExInfo">'+ok(UPD.ex)+'</span></div></details>'+
    '<p class="err" id="updErr" role="alert"></p>'+
    '<button class="btn primary wide" data-act="upd-go" id="lockBtn">Wiederherstellen</button>'};
updPick=async function(kind,inp){
  var f=inp.files&&inp.files[0],info=$(kind==='rc'?'#updBkInfo':'#updExInfo'),err=$('#updErr');
  if(err)err.textContent='';UPD[kind]=null;if(info)info.innerHTML='';if(!f)return;
  var d=null;try{d=JSON.parse(await f.text())}catch(e){d=null}
  var app=!!(d&&d.app==='servicemappe'),isK=kombiLesen(d),isR=app&&d.rescue===1,isB=app&&!d.rescue&&!d.backup&&!!(d.enc||Array.isArray(d.cases));
  var nein=function(t){if(err)err.textContent=t;inp.value=''};
  if(kind==='rc'){
    if(isK&&d.notfall){UPD.rc={data:d.notfall,name:f.name,kombi:true};if(info)info.innerHTML='<span class="updok">✓ Gewählt: '+esc(f.name)+' (enthält alles)</span>';var al=$('#updAlt');if(al)al.open=false;return}
    if(isK){nein('Dieses Backup hat keinen Notfall-Teil. Es lässt sich nur auf einem Gerät des Teams einlesen (Admin › Daten & Archiv › «Backup einpflegen»).');return}
    if(isR){UPD.rc={data:d,name:f.name};if(info)info.innerHTML='<span class="updok">✓ Gewählt: '+esc(f.name)+' (ältere Rettungsdatei)</span>';var al2=$('#updAlt');if(al2)al2.open=true;return}
    nein(isB?'Das ist eine ältere Datensicherung. Oben gehört das Backup oder die Rettungsdatei hin; die Datensicherung unten bei «Ältere Sicherung».':'Diese Datei ist kein Backup dieser App.');return}
  if(isK){UPD.ex={data:d.bak,name:f.name}}else if(isB){UPD.ex={data:d,name:f.name}}
  else{nein(isR?'Die Rettungsdatei gehört oben ins erste Feld.':'Diese Datei ist keine Datensicherung dieser App.');return}
  if(info)info.innerHTML='<span class="updok">✓ Gewählt: '+esc(f.name)+'</span>'};
updGo=async function(){
  var err=$('#updErr'),btn=$('#lockBtn'),rcI=$('#updRc');
  function fail(t){if(err)err.textContent=t;if(btn)btn.disabled=false}
  var cc=String((rcI&&rcI.value)||'').replace(/[^0-9]/g,''),anderes=!(($('#updSelf')||{}).checked);
  if(!UPD.rc){fail('Bitte zuerst die Datei Backup_….json wählen.');return}
  if(cc.length<16){fail('Bitte den Wiederherstellungsschlüssel eingeben (16 Ziffern).');return}
  if(btn)btn.disabled=true;
  var kombi=!!UPD.rc.kombi,payload=null;
  if(!kombi&&!(await rescueOk(cc))){fail('Wiederherstellungsschlüssel stimmt nicht.');return}
  /* Prüfen ohne Änderung: passt der Schlüssel zu dieser Datei? Erst dann wird etwas ersetzt */
  try{if(kombi)payload=await nfOeffnen(UPD.rc.data,cc);
    else{var kk=await Sec.kek(cc,UPD.rc.data.salt,310000),p0=JSON.parse(await Sec.dec(kk,UPD.rc.data));if(!p0||p0.rescue!==1)throw new Error('format')}}
  catch(e){fail('Der Wiederherstellungsschlüssel passt nicht zu diesem Backup. Ein älteres Backup braucht den Schlüssel, der beim Erstellen galt.');return}
  if(payload&&!(await updDarf(payload))){if(btn)btn.disabled=false;return}
  try{['servicemappe.lz','servicemappe.lzSeen','servicemappe.lzWarn'].forEach(function(x){localStorage.removeItem(x)})}catch(e){}
  try{var res=kombi?await nfRestore(payload):await restoreRescueBackup(UPD.rc.data,cc);
    var eigene=lsGet('servicemappe.devId'),fremd=!!(LOCK.fromLogin&&eigene&&res&&res.device&&res.device.id&&res.device.id!==eigene);
    if(res&&res.device&&!anderes&&!fremd)adoptDevice(res.device)}
  catch(e){console.error(e);fail('Die Wiederherstellung ist fehlgeschlagen.');return}
  UPD.pending={exp:(!kombi&&UPD.ex)?UPD.ex.data:null};UPD.rc=null;UPD.ex=null;
  LOCK.page=null;
  LOCK.notice='Backup eingespielt. Jetzt mit dem Admin-Passwort anmelden, das beim Erstellen des Backups galt. Eine neue Person nimmt sich unten mit «Mehr» › «Neuer Mitarbeiter» auf.';
  renderLock()};
/* Gesperrtes Gerät: Rettung mit Backup oder Rettungsdatei */
rescueUploadGo=async function(){
  var fi=$('#rrFile'),err=$('#rrErr'),f=fi&&fi.files&&fi.files[0];
  if(!f){if(err)err.textContent='Bitte die Datei Backup_….json wählen.';return}
  if(!RESCUE_CC){if(err)err.textContent='Bitte den Wiederherstellungsschlüssel erneut eingeben.';return}
  try{var data=JSON.parse(await f.text());
    if(kombiLesen(data)&&data.notfall){await nfRestore(await nfOeffnen(data.notfall,RESCUE_CC))}
    else if(data&&data.app==='servicemappe'&&data.rescue===1){await restoreRescueBackup(data,RESCUE_CC)}
    else{if(err)err.textContent=kombiLesen(data)?'Dieses Backup hat keinen Notfall-Teil.':'Diese Datei ist kein Backup dieser App.';return}
    RESCUE_CC='';toast('Wiederhergestellt. Bitte anmelden.');setTimeout(function(){location.reload()},400)}
  catch(e){console.error(e);if(err)err.textContent=(e&&e.message==='code')?'Schlüssel passt nicht zu dieser Datei.':'Die Wiederherstellung ist fehlgeschlagen.'}};
/* Generalschlüssel hinterlegen (1.53) fragt den Wiederherstellungsschlüssel ohnehin: dabei das Backup gleich mit einrichten */
var ghGoV154=ghGo;
ghGo=async function(){var wk=($('#ghWk')||{}).value||'';var r=await ghGoV154.apply(this,arguments);
  try{if(!nfBereit()&&!$('#ghWk')&&gHat()&&(await rescueOk(wk)))await inhEinrichten(wk)}catch(e){console.warn(e)}return r};
/* Dateiliste am Handy (1.54): Backup-Dateien zuerst */
CW_ARTEN.rettung={t:'Backup wählen',re:/^(Backup|Rettungsdatei|RET)[-_ ].*\.json$/i};
CW_ARTEN.sicherung={t:'Backup wählen',re:/^(Backup|Datensicherung|BAK|EXB)[-_ ].*\.json$/i};
