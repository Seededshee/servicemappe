/* ⟪Baustein quartal241⟫ */
/* ===== 2.41: Quartalsübersicht als PDF =====
   Dieselben Zahlen wie auf der Seite «Kontrolle», zum Speichern oder Drucken: Kennzahlen, Säulen je Quartal (bezahlt, offen, überfällig),
   Anteile als Kreis, Tabelle je Quartal, MWST laut Abrechnung, Verlauf über zwölf Monate mit Vorjahr und auf Wunsch die Liste der Rechnungen.
   Einstellen lässt sich nur, was dem Betrieb etwas bringt: Jahr, Quartale und ob die Rechnungsliste dabei ist. Die Grafiken sind immer dabei. */
var KTR_PDF_K='davidsapp.quartalpdf';
function ktrPdfWahl(){var p={};try{p=JSON.parse(lsGet(KTR_PDF_K)||'{}')||{}}catch(e){}
  var q=(Array.isArray(p.q)?p.q:[1,2,3,4]).filter(function(x){return x>=1&&x<=4});if(!q.length)q=[1,2,3,4];
  return {q:q,liste:p.liste==='offen'||p.liste==='keine'?p.liste:'alle'}}
function ktrPdfDialog(){var Y=ktrJahre(),w=ktrPdfWahl(),jahr=KTR.jahr&&Y.indexOf(KTR.jahr)>=0?KTR.jahr:ktrJahrStart(Y);
  openDialog('<h2>Quartalsübersicht als PDF</h2><p class="hint" style="margin:0 0 12px">Zahlen und Grafiken zum Speichern oder Drucken.</p>'+
    '<label class="fld"><span class="lab">Jahr</span><select id="kpJahr" class="notr">'+Y.map(function(y){return '<option value="'+y+'"'+(y===jahr?' selected':'')+'>'+y+'</option>'}).join('')+'</select></label>'+
    '<div class="fld"><span class="lab">Quartale</span><div class="seg nocur" role="group" id="kpQ">'+[1,2,3,4].map(function(q){return '<button type="button" class="notr" data-act="ktr-pq" data-q="'+q+'" aria-pressed="'+(w.q.indexOf(q)>=0)+'">Q'+q+'</button>'}).join('')+'</div>'+
      '<span class="fhint">Die Grafiken zeigen immer das ganze Jahr, die Tabellen die gewählten Quartale.</span></div>'+
    '<label class="fld"><span class="lab">Rechnungsliste</span><select id="kpListe"><option value="alle"'+(w.liste==='alle'?' selected':'')+'>Alle</option><option value="offen"'+(w.liste==='offen'?' selected':'')+'>Nur offene</option><option value="keine"'+(w.liste==='keine'?' selected':'')+'>Keine</option></select>'+
      '<span class="fhint">Jede Rechnung des Zeitraums mit Datum, Betrag und Stand der Zahlung.</span></label>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="ktr-pdf-ok">'+I.pdf+'PDF erstellen</button></div>')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ktr-pq"]');if(!b)return;
  var an=b.getAttribute('aria-pressed')==='true',box=document.getElementById('kpQ'),n=box?box.querySelectorAll('[aria-pressed="true"]').length:0;
  if(an&&n<=1)return;b.setAttribute('aria-pressed',String(!an))});
async function ktrPdfLos(){try{var je=document.getElementById('kpJahr'),le=document.getElementById('kpListe'),box=document.getElementById('kpQ');if(!je)return;
    var jahr=+je.value,liste=le?le.value:'alle',q=[];if(box)box.querySelectorAll('[aria-pressed="true"]').forEach(function(x){q.push(+x.getAttribute('data-q'))});if(!q.length)q=[1,2,3,4];
    lsSet(KTR_PDF_K,JSON.stringify({q:q,liste:liste}));closeDialog();
    var by=await buildQuartalPdf({jahr:jahr,q:q,liste:liste});
    await saveFile(fnJoin('Quartale',String(jahr),todayISO())+'.pdf',new Blob([by],{type:'application/pdf'}));toast('Quartalsübersicht erstellt')}
  catch(e){console.warn('Quartal-PDF',e);toast('Das PDF liess sich nicht erstellen.')}}

async function buildQuartalPdf(opt){opt=opt||{};
  var jahr=+opt.jahr||new Date().getFullYear(),QW=(opt.q&&opt.q.length?opt.q:[1,2,3,4]).slice().sort(),LI=opt.liste||'alle',D=ktrJahr(jahr),cur=CUR(),st=settings(),fname=roh(firmaKopf());
  var doc=await PDFLib.PDFDocument.create(),helv=await doc.embedFont(PDFLib.StandardFonts.Helvetica),helvB=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
  var W=595.28,H=841.89,L=42,R=W-42,clean=pdfCleaner(helv),rgb=PDFLib.rgb,ink=rgb(0.1,0.1,0.1),grey=rgb(0.42,0.42,0.42),rule=rgb(0.8,0.8,0.8),barc=rgb(0.914,0.914,0.902),akz=rgb(0.055,0.373,0.412),weiss=rgb(1,1,1);
  var cB=rgb(0.106,0.686,0.478),cO=rgb(0.165,0.471,0.839),cU=rgb(0.922,0.408,0.204),cV=rgb(0.62,0.62,0.6);
  var page,y;
  function tx(){return clean(inZ.apply(null,arguments))}
  function fit(s,f,g,w,min){min=min||5.5;while(g>min&&f.widthOfTextAtSize(s,g)>w)g-=0.2;return g}
  function TL(s,x,yy,g,f,c,w){f=f||helv;if(w)g=fit(s,f,g,w);page.drawText(s,{x:x,y:yy,size:g,font:f,color:c||ink})}
  function TR(s,xr,yy,g,f,c,w){f=f||helv;if(w)g=fit(s,f,g,w);page.drawText(s,{x:xr-f.widthOfTextAtSize(s,g),y:yy,size:g,font:f,color:c||ink})}
  function TM(s,xm,yy,g,f,c,w){f=f||helv;if(w)g=fit(s,f,g,w);page.drawText(s,{x:xm-f.widthOfTextAtSize(s,g)/2,y:yy,size:g,font:f,color:c||ink})}
  function kurz(s,f,g,w){s=String(s);if(f.widthOfTextAtSize(s,g)<=w)return s;while(s.length>1&&f.widthOfTextAtSize(s+'...',g)>w)s=s.slice(0,-1);return s+'...'}
  function geld(v){return clean(chf(v))}
  function kopf(){page=doc.addPage([W,H]);y=H-50;
    var kt=tx('QUARTALSÜBERSICHT',' ',String(jahr)),fk=clean(fname),kg=fit(fk,helvB,13,R-L-helvB.widthOfTextAtSize(kt,16)-20,7);
    TL(kt,L,y,16,helvB);TR(fk,R,y,kg,helvB);y-=15;
    TL(tx('Stand',' ',roh(fmtDate(todayISO())),'  ·  ','Beträge in',' ',roh(cur),'  ·  ',roh(QW.map(function(q){return 'Q'+q}).join(', '))),L,y,8.5,helv,grey,R-L);y-=8;
    page.drawLine({start:{x:L,y:y},end:{x:R,y:y},thickness:0.8,color:akz});y-=18}
  function need(h){if(y-h<56)kopf()}
  function titel(s){need(30);TL(s,L,y,10.5,helvB,ink,R-L);y-=14}
  kopf();
  var QS=D.q.filter(function(q,i){return QW.indexOf(i+1)>=0}),S={ver:0,netto:0,mwst:0,ein:0,offen:0,ueber:0,n:0};
  QS.forEach(function(q){['ver','netto','mwst','ein','offen','ueber'].forEach(function(k){S[k]=r2(S[k]+q[k])})});
  S.n=QW.length===4?D.j.n:(function(){var a={};D.liste.forEach(function(x){if(QW.indexOf(x.q)>=0)a[x.aid]=1});return Object.keys(a).length})();

  /* Kennzahlen */
  (function(){var K=[['Verrechnet',S.ver],['Eingegangen',S.ein],[offWort(),S.offen],['Davon überfällig',S.ueber]],bw=(R-L-3*8)/4;
    K.forEach(function(k,i){var x=L+i*(bw+8);page.drawRectangle({x:x,y:y-34,width:bw,height:44,color:barc});
      TL(tx(k[0]),x+8,y-4,8,helv,grey,bw-16);TL(geld(k[1]),x+8,y-24,13,helvB,i===3&&k[1]>0?cU:ink,bw-16)});y-=52})();

  /* Säulen je Quartal und Kreis der Anteile */
  (function(){var top=y,ch=150,cw=300,x0=L+34,pw=cw-34,ph=ch-34,by=top-16-ph,mx=0;
    TL(tx('Verrechnet je Quartal'),L,top-2,10.5,helvB,ink,cw);
    D.q.forEach(function(q){q.on=Math.max(0,r2(q.offen-q.ueber));mx=Math.max(mx,q.bez+q.on+q.ueber)});mx=awNice(mx||1);
    for(var i=0;i<=4;i++){var gy=by+ph*i/4;page.drawLine({start:{x:x0,y:gy},end:{x:x0+pw,y:gy},thickness:i?0.4:0.8,color:i?rule:grey});TR(clean(awTick(mx*i/4,'umsatz')),x0-4,gy-2.5,7,helv,grey)}
    var band=pw/4,bw=Math.min(40,band*0.56);
    D.q.forEach(function(q,c){var x=x0+band*c+(band-bw)/2,acc=0,tot=q.bez+q.on+q.ueber,an=QW.indexOf(c+1)>=0;
      [[q.bez,cB],[q.on,cO],[q.ueber,cU]].forEach(function(s){if(!(s[0]>0))return;var h=s[0]/mx*ph;page.drawRectangle({x:x,y:by+acc+(acc?0.8:0),width:bw,height:Math.max(0.6,h-(acc?0.8:0)),color:s[1],opacity:an?1:0.45});acc+=h});
      if(tot>0)TM(clean(awTick(tot,'umsatz')),x+bw/2,by+acc+3,7.5,helvB,ink);
      TM('Q'+(c+1),x+bw/2,by-10,8,an?helvB:helv,an?ink:grey)});
    var lx=L,ly=by-24;[['Bezahlt',cB],[offWort(),cO],['Überfällig',cU]].forEach(function(s){page.drawRectangle({x:lx,y:ly,width:7,height:7,color:s[1]});var t=tx(s[0]);TL(t,lx+10,ly+0.5,8,helv,ink);lx+=10+helv.widthOfTextAtSize(t,8)+14});
    /* Kreis: Anteile am verrechneten Betrag des Jahres */
    var cx=L+cw+24+50,cy=top-20-50,ro=50,ri=28,j=D.j,on=Math.max(0,r2(j.offen-j.ueber)),P=[[j.bez,cB,'Bezahlt'],[on,cO,offWort()],[j.ueber,cU,'Überfällig']],sum=j.bez+on+j.ueber,a0=0;
    TL(tx('Anteile',' ',String(jahr)),L+cw+24,top-2,10.5,helvB,ink,R-(L+cw+24));
    function bogen(a,b,col){var la=(b-a)>Math.PI?1:0,s=Math.sin,c=Math.cos,f=function(v){return v.toFixed(3)};
      var d='M '+f(ro*s(a))+' '+f(-ro*c(a))+' A '+ro+' '+ro+' 0 '+la+' 1 '+f(ro*s(b))+' '+f(-ro*c(b))+' L '+f(ri*s(b))+' '+f(-ri*c(b))+' A '+ri+' '+ri+' 0 '+la+' 0 '+f(ri*s(a))+' '+f(-ri*c(a))+' Z';
      page.drawSvgPath(d,{x:cx,y:cy,color:col,borderColor:weiss,borderWidth:1})}
    if(sum>0)P.forEach(function(p){if(!(p[0]>0))return;var w=p[0]/sum*2*Math.PI,a1=a0+w;if(w>=2*Math.PI-0.0005){bogen(0,Math.PI,p[1]);bogen(Math.PI,2*Math.PI-0.0001,p[1])}else bogen(a0,a1,p[1]);a0=a1});
    else page.drawCircle({x:cx,y:cy,size:ro,borderColor:rule,borderWidth:1});
    var tx0=cx+ro+14,ty=cy+22;P.forEach(function(p){page.drawRectangle({x:tx0,y:ty,width:7,height:7,color:p[1]});TL(tx(p[2]),tx0+10,ty+0.5,8,helv,ink,R-tx0-10);
      TL(clean((sum>0?Math.round(p[0]/sum*100):0)+' %'),tx0+10,ty-10,8.5,helvB,ink);ty-=26});
    y=ly-20})();

  /* Tabelle je Quartal */
  (function(){titel(tx('Quartale',' ',String(jahr)));
    var C=[['Quartal',64,0],['Verrechnet',80,1],['Umsatz netto',80,1],['Eingegangen',80,1],[offWort(),76,1],['Davon überfällig',76,1],['Rechnungen',55,1]],x=L,X=[];
    C.forEach(function(c){X.push(x);x+=c[1]});
    page.drawRectangle({x:L,y:y-3,width:R-L,height:13,color:barc});
    C.forEach(function(c,i){var s=tx(c[0]);if(c[2])TR(s,X[i]+c[1]-3,y,7.5,helvB,ink,c[1]-6);else TL(s,X[i]+3,y,7.5,helvB,ink,c[1]-6)});y-=15;
    function zeile(lab,q,fett){var f=fett?helvB:helv,V=[q.ver,q.netto,q.ein,q.offen,q.ueber];TL(lab,X[0]+3,y,8.5,f,ink,C[0][1]-6);
      V.forEach(function(v,i){TR(geld(v),X[i+1]+C[i+1][1]-3,y,8.5,f,i===4&&v>0?cU:ink,C[i+1][1]-6)});TR(String(q.n),X[6]+C[6][1]-3,y,8.5,f);
      y-=4;page.drawLine({start:{x:L,y:y},end:{x:R,y:y},thickness:0.3,color:rule});y-=10}
    D.q.forEach(function(q,i){if(QW.indexOf(i+1)>=0)zeile('Q'+(i+1),q,false)});
    zeile(QW.length===4?tx('Jahr gesamt'):tx('Total'),S,true);
    TL(tx('Eingegangen zählt am Tag der Zahlung, die übrigen Spalten nach dem Datum der Rechnung.'),L+3,y,7.5,helv,grey,R-L-6);y-=15;
    var Z=[];
    if(D.alt.offen>0)Z.push([tx('Offen aus früheren Jahren'),cur+' '+geld(D.alt.offen)]);
    if(D.tage!=null)Z.push([tx('Zahlungsdauer im Schnitt'),tx(String(D.tage),' ',D.tage===1?'Tag':'Tage')]);
    if(D.gw>0)Z.push([tx('Goodwill aus Rundung'),cur+' '+geld(D.gw)]);
    Z.forEach(function(z){need(14);TL(z[0],L+3,y,8.5,helv,grey,300);TR(clean(z[1]),R-3,y,8.5,helvB);y-=12});y-=6})();

  /* MWST laut Abrechnung */
  (function(){var s=D.steuer;if(!s||!(s.mwst||Object.keys(s.saetze).length))return;need(60);
    titel(tx('MWST laut Abrechnung'));
    TL(tx(s.meth==='vereinnahmt'?'Umsatz zählt nach Zahlung (vereinnahmt).':'Umsatz zählt nach Rechnungsdatum (vereinbart).'),L+3,y,8,helv,grey,R-L-6);y-=12;
    var bw=(R-L)/5;[0,1,2,3].forEach(function(i){var x=L+i*bw,an=QW.indexOf(i+1)>=0;TL('Q'+(i+1),x+3,y,8,helv,an?grey:rule);TL(geld(s.q[i]),x+3,y-11,9,an?helvB:helv,an?ink:grey,bw-6)});
    TL(tx('Jahr gesamt'),L+4*bw+3,y,8,helv,grey,bw-6);TL(geld(s.mwst),L+4*bw+3,y-11,9,helvB,ink,bw-6);y-=26;
    Object.keys(s.saetze).sort(function(a,b){return parseFloat(String(b).replace(',','.'))-parseFloat(String(a).replace(',','.'))}).forEach(function(k){need(12);var e=s.saetze[k];
      TL(tx('Satz',' ',roh(k+' %')),L+3,y,8.5,helv,ink,90);TL(tx('Umsatz netto'),L+100,y,8.5,helv,grey,90);TR(geld(e.netto),L+270,y,8.5,helv);TL(tx('MWST'),L+290,y,8.5,helv,grey,60);TR(geld(e.mwst),L+420,y,8.5,helvB);y-=12});
    if(s.teil){need(26);y-=1;TL(tx('Für die MWST zählen Anzahlungen und Teilrechnungen bis Ende 2026 erst mit der Schlussrechnung.'),L+3,y,7.5,helv,grey,R-L-6);y-=10;
      TL(tx('Darum passt die MWST nicht immer zum Umsatz derselben Zeit.'),L+3,y,7.5,helv,grey,R-L-6);y-=12}
    y-=8})();

  /* Verlauf über zwölf Monate, mit Vorjahr */
  (function(){var ch=140;need(ch+34);titel(tx('Verrechnet je Monat'));
    var x0=L+34,pw=R-x0-6,ph=ch-30,by=y-ph-4,mx=0,M=D.monat,hatVj=M.some(function(m){return m.vj>0});
    M.forEach(function(m){mx=Math.max(mx,m.ver,m.vj)});mx=awNice(mx||1);
    for(var i=0;i<=4;i++){var gy=by+ph*i/4;page.drawLine({start:{x:x0,y:gy},end:{x:x0+pw,y:gy},thickness:i?0.4:0.8,color:i?rule:grey});TR(clean(awTick(mx*i/4,'umsatz')),x0-4,gy-2.5,7,helv,grey)}
    var step=pw/11,px=function(i){return x0+step*i},py=function(v){return by+v/mx*ph};
    M.forEach(function(m,i){TM(String(i+1),px(i),by-10,7.5,helv,grey)});
    if(hatVj){for(i=1;i<12;i++)page.drawLine({start:{x:px(i-1),y:py(M[i-1].vj)},end:{x:px(i),y:py(M[i].vj)},thickness:1.1,color:cV,dashArray:[3,2]})}
    var bis=jahr===new Date().getFullYear()?new Date().getMonth():11;
    for(i=1;i<=bis;i++)page.drawLine({start:{x:px(i-1),y:py(M[i-1].ver)},end:{x:px(i),y:py(M[i].ver)},thickness:1.8,color:cO});
    for(i=0;i<=bis;i++){page.drawCircle({x:px(i),y:py(M[i].ver),size:2.6,color:cO,borderColor:weiss,borderWidth:0.8})}
    var lx=x0,ly=by-24;page.drawLine({start:{x:lx,y:ly+3},end:{x:lx+14,y:ly+3},thickness:1.8,color:cO});TL(String(jahr),lx+18,ly,8,helv,ink);lx+=18+helv.widthOfTextAtSize(String(jahr),8)+16;
    if(hatVj){page.drawLine({start:{x:lx,y:ly+3},end:{x:lx+14,y:ly+3},thickness:1.1,color:cV,dashArray:[3,2]});TL(tx('Vorjahr',' ',String(jahr-1)),lx+18,ly,8,helv,ink)}
    y=ly-18})();

  /* Rechnungsliste */
  if(LI!=='keine')(function(){var Z=D.liste.filter(function(x){return QW.indexOf(x.q)>=0&&(LI==='alle'||x.off>0)});
    var C=[['Datum',50,0],['Nr.',76,0],['Kunde',104,0],['Art',58,0],['Betrag',58,1],[offWort(),54,1],['Stand der Zahlung',111,0]],X=[],x=L;C.forEach(function(c){X.push(x);x+=c[1]});
    function lkopf(){page.drawRectangle({x:L,y:y-3,width:R-L,height:13,color:barc});C.forEach(function(c,i){var s=tx(c[0]);if(c[2])TR(s,X[i]+c[1]-3,y,7.5,helvB,ink,c[1]-6);else TL(s,X[i]+3,y,7.5,helvB,ink,c[1]-6)});y-=15}
    need(60);titel(tx(LI==='offen'?'Offene Rechnungen':'Rechnungsliste'));lkopf();
    if(!Z.length){TL(tx(LI==='offen'?'Nichts offen.':'Keine Rechnungen in diesem Zeitraum.'),L+3,y,8.5,helv,grey);y-=14;return}
    var sc=0,so=0;
    Z.forEach(function(z){if(y-12<56){kopf();titel(tx(LI==='offen'?'Offene Rechnungen':'Rechnungsliste'));lkopf()}
      TL(clean(fmtDate(z.d)),X[0]+3,y,8,helv);TL(kurz(clean(roh(z.nr)),helv,8,C[1][1]-6),X[1]+3,y,8,helv);TL(kurz(clean(roh(z.wer)),helv,8,C[2][1]-6),X[2]+3,y,8,helv);
      TL(tx(z.t||''),X[3]+3,y,8,helv,grey,C[3][1]-6);TR(geld(z.c),X[4]+C[4][1]-3,y,8,helv);TR(z.off>0?geld(z.off):'',X[5]+C[5][1]-3,y,8,helv,z.ue>0?cU:ink);
      var mst=z.stufe?['','1. Mahnung','2. Mahnung','3. Mahnung'][z.stufe]||'Mahnung':'',stt=z.off>0?(z.ue>0?tx('Überfällig',', ',String(z.tage),' ',z.tage===1?'Tag':'Tage',mst?' · ':'',mst):(z.faellig?tx('Fällig am',' ',roh(fmtDate(z.faellig))):tx('offen'))):(z.c<0?'':(z.bz?tx('Bezahlt am',' ',roh(fmtDate(z.bz))):tx('bezahlt')));
      TL(stt,X[6]+6,y,8,z.ue>0?helvB:helv,z.ue>0?cU:(z.off>0?ink:grey),C[6][1]-9);
      sc=r2(sc+z.c);so=r2(so+z.off);y-=3.5;page.drawLine({start:{x:L,y:y},end:{x:R,y:y},thickness:0.25,color:rule});y-=9});
    need(16);TL(tx('Total'),X[0]+3,y,8.5,helvB);TR(geld(sc),X[4]+C[4][1]-3,y,8.5,helvB);TR(geld(so),X[5]+C[5][1]-3,y,8.5,helvB);y-=14})();

  var PG=doc.getPages(),fuss=tx('Erstellt am',' ',roh(fmtStamp(Date.now())));
  PG.forEach(function(p,i){page=p;TL(fuss,L,30,7.5,helv,grey);TR(tx('Seite',' ',String(i+1),' / ',String(PG.length)),R,30,7.5,helv,grey)});
  doc.setTitle(inS('Quartalsübersicht',' ',String(jahr)));doc.setAuthor(st.firma||firmaName());
  return await doc.save()}
(function(){var f=buildQuartalPdf;buildQuartalPdf=async function(){var l=inLg();if(!l)return f.apply(this,arguments);var p=PDF_UI,d=DOCLG;PDF_UI=l;setDocLg(l);try{return await f.apply(this,arguments)}finally{PDF_UI=p;DOCLG=d}}})();

