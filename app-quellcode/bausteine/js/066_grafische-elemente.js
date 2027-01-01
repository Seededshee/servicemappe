/* ⟪Baustein grafik⟫ */

/* ===== 2.19: Grafische Elemente =====
   Admin › Grafische Elemente: Logo (Grösse, Position, Firmenname als Text), Farben, Unterschrift oder Stempel, Fusszeile mit
   Zusatzzeile und Partnerlogos, QR-Code mit Link; pro Dokumentart abschaltbar, mit Vorschau und Muster-PDF.
   - settings.grafik: Einstellungen mit eigener Admin-Unterschrift (canonGrafik). Ohne gültige Unterschrift werden sie nicht verwendet.
   - Bilder (Unterschrift, Partnerlogos) sind eigene Datensätze «grafikbild»; die ID enthält den SHA-256 des Inhalts. So bleiben die
     Schnappschüsse der Dokumente klein. Das Logo selbst bleibt in settings.docLogo (vom Admin unterschrieben wie bisher).
   - Ohne gespeicherte Einstellungen bleiben Briefe und Berichte wie bisher; Service- und Installationsrapporte zeigen ein
     vorhandenes Logo neu links im Kopf. */
KINDS.grafikbild=1;
I.grafik='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c-4.8 0-8.5 3.5-8.5 7.8 0 4.1 3.3 6.5 6.1 6.5 1.4 0 1.8-.9 1.8-1.8 0-1.3 1-2.2 2.3-2.2h2.1c2.7 0 4.7-1.9 4.7-4.6 0-3.2-3.8-5.7-8.5-5.7z"/><circle cx="8" cy="10.2" r="1.1"/><circle cx="11.8" cy="7.6" r="1.1"/><circle cx="15.9" cy="9.4" r="1.1"/></svg>';
var GR={ok:new Map(),bild:new Map(),edit:null,pruef:null,vorschauSt:null,pick:null};
var GR_DOCS=[['rechnung','Rechnung','brief'],['mahnung','Mahnung und Zahlungserinnerung','brief'],['kv','Kostenvoranschlag','brief'],['eu','Erste Übersicht','brief'],
  ['zahlung','Zahlungseinladung und Zahlungsbrief','brief'],['gutschrift','Gutschrift','bericht'],['info','Infoblatt und Zwischenbericht','bericht'],['werkstatt','Werkstattrapport','bericht'],
  ['rapport','Service- und Installationsrapport','formular'],['sa','Service-Auftrag','formular'],['intern','Interne Blätter','bericht']];
var GR_EL=[['logo','Logo'],['sign','Unterschrift'],['fuss','Fusszeile'],['qr','QR-Code']];
/* 2.20: nicht jedes Dokument einzeln – vier Gruppen (die Einstellung pro Dokument bleibt im Speicher, die Gruppe setzt alle) */
var GR_GRP=[['rech','Rechnungen und Mahnungen',['rechnung','mahnung','zahlung','gutschrift']],['off','Offerten',['kv','eu']],['rap','Rapporte und Berichte',['info','werkstatt','rapport','sa']],['int','Interne Blätter',['intern']]];
function grGrpTypen(g,el){for(var i=0;i<GR_GRP.length;i++)if(GR_GRP[i][0]===g)return GR_GRP[i][2].filter(function(t){return grKann(t,el)});return []}
var GR_QR_STD={kv:1,eu:1,info:1,werkstatt:1};   /* 2.20: pro Gruppe einheitlich (Rechnungen haben schon den QR-Einzahlungsschein) */
function grFam(typ){for(var i=0;i<GR_DOCS.length;i++)if(GR_DOCS[i][0]===typ)return GR_DOCS[i][2];return 'bericht'}
function grDocName(typ){for(var i=0;i<GR_DOCS.length;i++)if(GR_DOCS[i][0]===typ)return GR_DOCS[i][1];return ''}
function grKann(typ,el){var f=grFam(typ);if(el==='logo')return true;if(el==='sign')return f==='brief';if(el==='fuss')return f!=='formular';if(el==='qr')return f!=='formular'&&typ!=='intern';return false}
function grStd(){var d={};GR_DOCS.forEach(function(x){var t=x[0];d[t]={logo:true,sign:grKann(t,'sign'),fuss:grKann(t,'fuss')&&t!=='intern',qr:grKann(t,'qr')&&!!GR_QR_STD[t]}});
  return {v:1,logo:{b:40,h:12,pos:'rechts',name:true},farbe:{akzent:'#0e5f69',zier:'#d9962b'},sign:{bild:'',b:40},fuss:{text:'',logos:[],h:8},qr:{url:'',text:'',mm:18},docs:d,at:0,von:''}}
function grZahl(v,min,max,std){v=+v;if(!isFinite(v)||v<=0)v=std;return Math.min(max,Math.max(min,Math.round(v*10)/10))}
function grFarbe(v,std){v=String(v||'').trim();return /^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():std}
function grUrl(u){u=String(u||'').trim();return /^https?:\/\/[^\s<>"'`]{3,300}$/i.test(u)?u:''}
function grIdOk(x){return /^gb-[0-9a-f]{32}$/.test(String(x||''))}
function grNorm(g){var s=grStd();g=g||{};var lo=g.logo||{},fa=g.farbe||{},si=g.sign||{},fu=g.fuss||{},q=g.qr||{},d=g.docs||{};
  var r={v:1,logo:{b:grZahl(lo.b,8,80,s.logo.b),h:grZahl(lo.h,4,30,s.logo.h),pos:lo.pos==='links'?'links':'rechts',name:lo.name!==false},
    farbe:{akzent:grFarbe(fa.akzent,s.farbe.akzent),zier:grFarbe(fa.zier,s.farbe.zier)},
    sign:{bild:grIdOk(si.bild)?si.bild:'',b:grZahl(si.b,15,80,s.sign.b)},
    fuss:{text:String(fu.text||'').replace(/\s+/g,' ').trim().slice(0,160),logos:(Array.isArray(fu.logos)?fu.logos:[]).filter(grIdOk).slice(0,4),h:grZahl(fu.h,4,15,s.fuss.h)},
    qr:{url:grUrl(q.url),text:String(q.text||'').replace(/\s+/g,' ').trim().slice(0,60),mm:grZahl(q.mm,14,30,s.qr.mm)},docs:{},at:+g.at||0,von:String(g.von||'').slice(0,80)};
  GR_DOCS.forEach(function(x){var t=x[0],a=d[t]||{},b=s.docs[t];r.docs[t]={};GR_EL.forEach(function(e){var k=e[0];r.docs[t][k]=grKann(t,k)&&(a[k]==null?!!b[k]:!!a[k])})});
  return r}
/* Was der Admin unterschreibt (Bilder über ihre Inhalts-ID) */
function canonGrafik(g){g=grNorm(g);return JSON.stringify(['grafik',1,g.logo.b,g.logo.h,g.logo.pos,g.logo.name?1:0,g.farbe.akzent,g.farbe.zier,g.sign.bild,g.sign.b,g.fuss.text,g.fuss.logos.join(','),g.fuss.h,g.qr.url,g.qr.text,g.qr.mm,
  GR_DOCS.map(function(x){var d=g.docs[x[0]];return x[0]+':'+GR_EL.map(function(e){return d[e[0]]?1:0}).join('')}).join(';'),g.at])}
/* Gültige Einstellungen für ein Dokument (Schnappschuss oder aktuelle Einstellungen); null = wie bisher */
async function grCfg(st){
  if(st&&st.__vorschau)return st.__vorschau.cfg;
  var g=st&&st.grafik;if(!g||typeof g!=='object'||!g.sig)return null;
  var c=canonGrafik(g),key=g.sig+'|'+c;
  if(!GR.ok.get(key)){var ok=false;try{ok=!!(await ASig.verify(c,g.sig))}catch(e){}if(!ok)return null;GR.ok.set(key,true)}
  return grNorm(g)}
function grOn(cfg,typ,el){return !!(cfg&&cfg.docs[typ]&&cfg.docs[typ][el])}
async function grSha(t){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return Array.from(new Uint8Array(b)).map(function(x){return ('0'+x.toString(16)).slice(-2)}).join('')}
async function grBildId(data){return 'gb-'+(await grSha(String(data))).slice(0,32)}
async function grBildData(id,st){if(!grIdOk(id))return null;var vb=st&&st.__vorschau&&st.__vorschau.bilder;if(vb&&vb[id])return vb[id];
  var r=rec(id);if(!r||!r.data)return null;if(GR.bild.get(id)!==r.data){if((await grBildId(r.data))!==id)return null;GR.bild.set(id,r.data)}return r.data}
async function grEmbed(doc,id,st){var d=await grBildData(id,st);if(!d)return null;try{return await embedDocLogo(doc,d)}catch(e){return null}}
function grBox(img,bmm,hmm,maxB,maxH){var mm=72/25.4,s=Math.min(bmm*mm/img.width,hmm*mm/img.height,maxB*mm/img.width,maxH*mm/img.height);return {w:img.width*s,h:img.height*s}}
function grRgb(hex){var n=parseInt(String(hex||'#000000').slice(1),16)||0;return PDFLib.rgb(((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255)}
/* QR-Code als Rechtecke (x, y: linke untere Ecke) */
function grQrPdf(p,url,x,y,size,col){try{var q=qrcode(0,'M');q.addData(unescape(encodeURIComponent(url)),'Byte');q.make();var n=q.getModuleCount(),cs=size/n;
  for(var r=0;r<n;r++){var c=0;while(c<n){if(q.isDark(r,c)){var s0=c;while(c<n&&q.isDark(r,c))c++;p.drawRectangle({x:x+s0*cs,y:y+size-(r+1)*cs,width:(c-s0)*cs,height:cs+0.04,color:col})}else c++}}return true}catch(e){console.warn('QR',e);return false}}

/* ---------- Briefe: Rechnung, Mahnung, Kostenvoranschlag, Erste Übersicht, Zahlungsbriefe ---------- */
var letterDocV219=letterDoc;
letterDoc=async function(lg,st,mail,typ){
  var w=await letterDocV219.call(this,lg,st,mail);
  try{await grBrief(w,st||settings(),typ||'zahlung')}catch(e){console.warn('Grafik Brief',e)}
  return w};
async function grBrief(w,st,typ){
  var cfg=await grCfg(st);if(!cfg||!w.FS)return;
  var mm=w.mm;w.grCfg=cfg;w.grTyp=typ;
  w.goldS=grRgb(cfg.farbe.akzent);w.cha=grRgb(cfg.farbe.zier);
  w.head=grBriefKopf(w,st,cfg,typ);
  var addV=w.addPage;w.addPage=function(small){var pg=addV.apply(this,arguments);if(!small&&(w.grDv||31)>31)w.y=Math.min(w.y,w.H-(w.grDv+11)*mm);return pg};
  var sImg=(grOn(cfg,typ,'sign')&&cfg.sign.bild)?await grEmbed(w.doc,cfg.sign.bild,st):null,sBox=sImg?grBox(sImg,cfg.sign.b,30,80,30):null;
  var qOn=grOn(cfg,typ,'qr')&&!!cfg.qr.url,q=cfg.qr.mm*mm;
  w.grSchluss=(sBox?Math.max(0,sBox.h-7)+2:0)+(qOn?Math.max(0,q+(cfg.qr.text?16:0)-26):0);
  var signV=w.sign;
  w.sign=function(){
    if(sBox)w.need(sBox.h+24);
    var y0=w.y,pg=w.page,r;
    if(sBox){var top=y0+18;pg.drawImage(sImg,{x:w.L,y:top-sBox.h,width:sBox.w,height:sBox.h});w.y=Math.min(w.y,top-sBox.h-11)}
    var aw=(qOn?w.R-q-8*mm:w.R)-w.L;w.need(20);var nf=grNameFit(w.clean(firmaKopf()),w.FS.b,{max:9.6,min1:7.5,max2:8.5,min:6.5,tc:1.5,w:aw});
    grNameZeichnen(w.page,nf,w.L,w.y,w.FS.b,w.goldS,nf.s*1.3);w.y-=14+(nf.L.length-1)*nf.s*1.3;r=undefined;
    if(qOn&&w.page===pg){var top2=y0+31,x=w.R-q,yb=top2-q;grQrPdf(pg,cfg.qr.url,x,yb,q,w.ink);
      if(cfg.qr.text)yb=grQrText(pg,w.clean(cfg.qr.text),w.FS.r,x,yb,q,w.R,w.grey);
      w.y=Math.min(w.y,yb-10)}
    return r};
  var fOn=grOn(cfg,typ,'fuss')&&!!(cfg.fuss.text||cfg.fuss.logos.length);
  if(fOn){var logos=[];for(var i=0;i<cfg.fuss.logos.length;i++){var im=await grEmbed(w.doc,cfg.fuss.logos[i],st);if(im)logos.push(im)}
    var hp=cfg.fuss.h*mm;if(logos.length)w.bottom=Math.max(w.bottom,19.5*mm+hp+2.5*mm);
    var footV=w.footer;
    w.footer=function(skip){return footV.call(this,function(i,n,p){var s=skip?skip(i,n,p):false;if(!s){try{grBriefFuss(w,p,cfg,logos,hp)}catch(e){console.warn('Fusszeile',e)}}return s})}}
}
function grBriefKopf(w,st,cfg,typ){var mm=w.mm,H=w.H,L=w.L,R=w.R,F=w.F;
  return function(p,small){
    var img=grOn(cfg,typ,'logo')?w.logo:null,box=null,tx=L,links=false,nameAn=true,dv=31;
    if(img){box=grBox(img,cfg.logo.b*(small?0.72:1),cfg.logo.h*(small?0.72:1),80,small?12:30);links=cfg.logo.pos==='links';
      var hm=box.h/mm,bot;
      if(small){bot=links?Math.max(22,Math.min(28.5,8+hm)):Math.max(20,Math.min(28.5,8+hm));if(bot-hm<6){var fk=(bot-6)/hm;box={w:box.w*fk,h:box.h*fk};hm=box.h/mm}}
      else{bot=Math.max(links?22:20,8+hm);dv=Math.max(31,bot+3)}   /* 2.21.2: hohes Logo: Kopf wächst mit (Logo höchstens 8–38 mm, Trennlinie höchstens bei 41 mm) */
      p.drawImage(img,{x:links?L:R-box.w,y:H-bot*mm,width:box.w,height:box.h});
      if(links)tx=L+box.w+5*mm;nameAn=cfg.logo.name!==false}
    var dy=(dv-31)*mm;if(!small)w.grDv=dv;
    var av=(box&&!links)?(R-box.w-6*mm)-tx:R-tx;
    if(nameAn){var nf=grNameFit(w.clean(firmaKopf()),w.FS.b,small?{max:11,min1:8,max2:8.5,min:6,tc:1.9,w:av}:{max:14,min1:9,max2:10.5,min:6.5,tc:2.5,w:av}),nlh=nf.s*1.25;
      grNameZeichnen(p,nf,tx,H-22*mm-dy+(nf.L.length-1)*nlh,w.FS.b,w.goldS,nlh)}
    var pz=w.clean(roh(st.partnerZeile||st.firmaZeile||''));
    if(pz){var ps=small?8.8:9.8;while(ps>6&&F.i.widthOfTextAtSize(pz,ps)>av)ps-=0.25;pz=w.clean(roh(grKuerzen(pz,F.i,ps,av)));p.drawText(pz,{x:tx,y:H-22*mm-dy-(nameAn?(small?12.5:16):0),size:ps,font:F.i,color:w.steD})}   /* ohne Firmenname: Zusatzzeile auf dessen Höhe */
    smDivider(p,L,R,H-dv*mm,w.steM,w.cha)}}
/* 2.21.2: Firmenname einpassen. Erst kleiner (bis min1), dann auf zwei Zeilen (max2 bis min), zuletzt die zweite Zeile gekürzt.
   tc = Sperrung in Punkt (gesperrte Versalien). Rückgabe {L:[Zeilen], s:Grösse, tc:Sperrung}. */
function grNameFit(t,f,o){t=String(t||'').replace(/\s+/g,' ').trim();var tc0=o.tc||0,maxW=o.w;
  function wd(x,z,c){return f.widthOfTextAtSize(x,z)+c*Math.max(0,x.length-1)}
  var sz=o.max,tc=tc0;while(sz>o.min1&&wd(t,sz,tc)>maxW){sz=Math.round((sz-0.25)*100)/100;tc=Math.max(tc0*0.45,tc*0.97)}
  if(wd(t,sz,tc)<=maxW||t.indexOf(' ')<0&&!o.kuerzen)return {L:[t],s:sz,tc:tc};
  var W=t.split(' '),best=null;
  for(var i=1;i<W.length;i++){var a=W.slice(0,i).join(' '),b=W.slice(i).join(' '),m=Math.max(wd(a,10,tc0*0.6),wd(b,10,tc0*0.6));if(!best||m<best.m)best={a:a,b:b,m:m}}
  if(!best)best={a:t,b:''};
  sz=Math.min(o.max2,o.max);tc=tc0*0.8;while(sz>o.min&&Math.max(wd(best.a,sz,tc),wd(best.b,sz,tc))>maxW){sz=Math.round((sz-0.25)*100)/100;tc=Math.max(tc0*0.4,tc*0.97)}
  var L=[best.a,best.b].filter(Boolean);
  L=L.map(function(x){if(wd(x,sz,tc)<=maxW)return x;while(x.length>1&&wd(x+'…',sz,tc)>maxW)x=x.slice(0,-1);return x.replace(/[\s·,;:–&-]+$/,'')+'…'});
  return {L:L,s:sz,tc:tc}}
/* gesperrt zeichnen; Zeilen nach unten im Abstand lh */
function grNameZeichnen(p,nf,x,y,font,color,lh,clean){nf.L.forEach(function(l,i){var t=clean?clean(l):l;if(nf.tc)smSpaced(p,t,x,y-i*lh,nf.s,font,color,nf.tc);else p.drawText(t,{x:x,y:y-i*lh,size:nf.s,font:font,color:color})})}
/* 2.21.2: Text, der auch in der kleinsten Schrift nicht passt, mit … kürzen statt über das Logo schreiben */
function grKuerzen(t,f,sz,max){t=String(t||'');if(f.widthOfTextAtSize(t,sz)<=max)return t;while(t.length>1&&f.widthOfTextAtSize(t+'…',sz)>max)t=t.slice(0,-1);return t.replace(/[\s·,;:–-]+$/,'')+'…'}
function grBriefFuss(w,p,cfg,logos,hp){var mm=w.mm;
  if(cfg.fuss.text){var t=w.clean(cfg.fuss.text),f=w.FS.r,sz=6.8;while(sz>5&&f.widthOfTextAtSize(t,sz)>w.R-w.L)sz-=0.2;p.drawText(t,{x:w.L,y:7*mm,size:sz,font:f,color:w.grey})}
  if(logos.length){var gap=4*mm,bx=grPartnerBoxen(logos,hp/mm,gap,w.R-w.L),tot=bx.reduce(function(s,b){return s+b.w},0)+gap*(bx.length-1),x=w.R-tot;
    logos.forEach(function(im,i){p.drawImage(im,{x:x,y:19.5*mm,width:bx[i].w,height:bx[i].h});x+=bx[i].w+gap})}}
/* 2.21.2: Partnerlogos gleich hoch, zusammen höchstens so breit wie der Satzspiegel (sonst alle kleiner) */
function grPartnerBoxen(logos,hmm,gap,maxW){var bx=logos.map(function(im){return grBox(im,60,hmm,60,hmm)}),tot=bx.reduce(function(s,b){return s+b.w},0)+gap*Math.max(0,bx.length-1);
  if(tot>maxW&&tot>0){var f=Math.max(0.2,(maxW-gap*Math.max(0,bx.length-1))/(tot-gap*Math.max(0,bx.length-1)));bx=bx.map(function(b){return {w:b.w*f,h:b.h*f}})}return bx}
/* Schluss zusammenhalten: Unterschrift und QR-Code brauchen mehr Platz */
var smSchlussHV219=smSchlussH;
smSchlussH=function(w,typ){return smSchlussHV219.apply(this,arguments)+Math.ceil((w&&w.grSchluss)||0)};

/* ---------- Berichte: Gutschrift, Infoblatt, Werkstattrapport, interne Blätter ---------- */
var reportDocV219=reportDoc;
reportDoc=async function(lg,opt){
  var o=await reportDocV219.apply(this,arguments);
  try{opt=opt||{};await grBericht(o,opt.st||settings(),opt.typ||'intern')}catch(e){console.warn('Grafik Bericht',e)}
  return o};
async function grBericht(o,st,typ){
  var cfg=await grCfg(st);if(!cfg||typeof o.serif!=='boolean'||!o.smF||!o.smC)return;
  var C=o.smC;C.gold=grRgb(cfg.farbe.akzent);C.cha=grRgb(cfg.farbe.zier);
  if(st.__vorschau)o.logo=st.__vorschau.docLogo?await embedDocLogo(o.doc,st.__vorschau.docLogo):null;
  o.grCfg=cfg;o.head=grBerichtKopf(o,st,cfg,typ);
  var fOn=grOn(cfg,typ,'fuss')&&!!(cfg.fuss.text||cfg.fuss.logos.length),logos=[],hp=cfg.fuss.h*72/25.4;
  if(fOn){for(var i=0;i<cfg.fuss.logos.length;i++){var im=await grEmbed(o.doc,cfg.fuss.logos[i],st);if(im)logos.push(im)}
    if(logos.length)o.unten=Math.max(o.unten||70,59.5+hp+8)}
  var qOn=grOn(cfg,typ,'qr')&&!!cfg.qr.url,footV=o.footer;
  o.footer=function(small){
    if(qOn){try{grBerichtQr(o,cfg)}catch(e){console.warn('QR',e)}}
    var r=footV.apply(this,arguments);
    if(fOn){try{var n=small?pdfWrap(o.helv,o.clean(small),6.8,o.R-o.L).length:0;o.pages.forEach(function(p){grBerichtFuss(o,p,cfg,logos,hp,n)})}catch(e){console.warn('Fusszeile',e)}}
    return r}}
function grBerichtKopf(o,st,cfg,typ){return function(title,right){
  o.newPage();var p=o.page,L=o.L,R=o.R,H=o.H,C=o.smC,F=o.smF,top=16;
  var img=grOn(cfg,typ,'logo')?o.logo:null,box=img?grBox(img,cfg.logo.b,cfg.logo.h,80,30):null,links=!!(box&&cfg.logo.pos==='links'),tx=L,nameAn=!box||cfg.logo.name;
  if(box){if(links){p.drawImage(img,{x:L,y:H-top-box.h,width:box.w,height:box.h});tx=L+box.w+12;o.y=Math.min(o.y,H-Math.max(46,top+box.h-3))}
    else{p.drawImage(img,{x:R-box.w,y:H-top-box.h,width:box.w,height:box.h});o.y=Math.min(o.y,H-(top+box.h+12))}}
  var tt=o.clean(String(title||'')),tw=o.helvB.widthOfTextAtSize(tt,9.6)+1.8*Math.max(0,tt.length-1);
  var nfz=0;if(nameAn){var nf=grNameFit(o.clean(roh(firmaKopf())),o.helvB,{max:13,min1:9,max2:10,min:6.5,tc:2.3,w:R-tw-14-tx}),nlh=nf.s*1.25;nfz=(nf.L.length-1)*nlh;
    grNameZeichnen(p,nf,tx,o.y,o.helvB,C.gold,nlh)}
  smSpaced(p,tt,R,o.y,9.6,o.helvB,C.steD,1.8,true);if(nameAn)o.y-=15+nfz;
  if(st.partnerZeile){var pzt=o.clean(roh(st.partnerZeile)),pzs=9.4,pzm=nameAn?R-tx:R-tw-14-tx;while(pzs>6&&F.i.widthOfTextAtSize(pzt,pzs)>pzm)pzs-=0.25;pzt=o.clean(grKuerzen(pzt,F.i,pzs,pzm));p.drawText(pzt,{x:tx,y:o.y,size:pzs,font:F.i,color:C.steD})}o.y-=11;
  var rr=right?o.clean(right):'',rw=rr?o.helv.widthOfTextAtSize(rr,7.6):0,fz=o.clean(roh(st.firmaZeile||'')),fzs=7.2,fzm=R-tx-(rw?rw+10:0);   /* 2.21.2: Zusatzzeile und Angabe rechts überlappen nicht */
  if(fz){while(fzs>5.5&&o.helv.widthOfTextAtSize(fz,fzs)>fzm)fzs-=0.2;fz=o.clean(grKuerzen(fz,o.helv,fzs,fzm));p.drawText(fz,{x:tx,y:o.y,size:fzs,font:o.helv,color:C.grey})}
  if(rr)p.drawText(rr,{x:R-rw,y:o.y,size:7.6,font:o.helv,color:C.grey});o.y-=10;
  if(links)o.y=Math.min(o.y,H-(top+box.h+6));
  smDivider(p,L,R,o.y,C.steM,C.cha);o.y-=24}}
function grBerichtQr(o,cfg){var q=cfg.qr.mm*72/25.4,cap=cfg.qr.text?19:0;o.need(q+cap+16);var top=o.y-4,x=o.R-q,p=o.page;
  grQrPdf(p,cfg.qr.url,x,top-q,q,o.smC.ink);
  var yb=top-q;if(cap)yb=grQrText(p,o.clean(cfg.qr.text),o.helv,x,yb,q,o.R,o.smC.grey);
  o.y=yb-8}
/* 2.21.2: Text unter dem QR-Code: mittig, höchstens zwei Zeilen, nie über den rechten Rand hinaus; gibt die neue Unterkante zurück */
function grQrText(p,t,f,x,yb,q,Rr,col){var mw=Math.max(q+24,70),sz=7,L=[t];
  while(sz>5.5&&f.widthOfTextAtSize(t,sz)>mw)sz-=0.25;
  if(f.widthOfTextAtSize(t,sz)>mw){sz=6.5;L=pdfWrap(f,t,sz,mw);while(L.length>2&&sz>5.5){sz-=0.25;L=pdfWrap(f,t,sz,mw)}if(L.length>2){L=L.slice(0,2);L[1]=grKuerzen(L[1]+' …',f,sz,mw)}}
  L.forEach(function(l,i){var w=f.widthOfTextAtSize(l,sz),xx=Math.min(x+q/2-w/2,Rr-w);yb-=i?sz*1.2:9;p.drawText(l,{x:xx,y:yb,size:sz,font:f,color:col})});return yb}
function grBerichtFuss(o,p,cfg,logos,hp,n){
  if(cfg.fuss.text){var t=o.clean(cfg.fuss.text),sz=6.8;while(sz>5&&o.helv.widthOfTextAtSize(t,sz)>o.R-o.L)sz-=0.2;p.drawText(t,{x:o.L,y:21,size:sz,font:o.helv,color:o.smC.grey})}
  if(logos.length){var hm=hp*25.4/72,bot=n?51+(n-1)*8.5:40,gap=11,bx=grPartnerBoxen(logos,hm,gap,o.R-o.L),tot=bx.reduce(function(s,b){return s+b.w},0)+gap*(bx.length-1),x=o.R-tot;
    logos.forEach(function(im,i){p.drawImage(im,{x:x,y:bot,width:bx[i].w,height:bx[i].h});x+=bx[i].w+gap})}}

/* ---------- Formulare: Service- und Installationsrapport (Vorlage), Service-Auftrag ---------- */
async function grFormKopf(PG,helv,helvB,clean,input){
  var st=GR.vorschauSt||settings(),cfg=null,img=null;try{cfg=await grCfg(st)}catch(e){}
  try{if(st.docLogo&&(!cfg||grOn(cfg,'rapport','logo'))&&PG[0]&&PG[0].doc)img=await embedDocLogo(PG[0].doc,st.docLogo)}catch(e){}
  if(!img){formKopfZeichnen(PG,helv,helvB,clean);return}
  try{var ink=PDFLib.rgb(0.101961,0.101961,0.101961),grey=PDFLib.rgb(0.419608,0.419608,0.419608),H=841.89;
    var name=clean(firmaKopf()),zeile=clean(String(st.firmaZeile||'')),adr=clean([st.adresse||'',st.telefon?'T '+st.telefon:''].filter(Boolean).join(' · ')+(st.adresse2?'   |   '+st.adresse2:''));
    var lb=cfg?cfg.logo.b:40,lh=cfg?cfg.logo.h:11,nameAn=!cfg||cfg.logo.name;
    PG.forEach(function(pg,i){var b=grBox(img,lb,lh,45,i===0?12.5:8),top=i===0?22:20,x0=34,tx;if(nameAn)b=grLogoPlatz(b,grZweiZeilen(name,helvB,i===0?8:7),i===0?255:270);
      pg.drawImage(img,{x:x0,y:H-top-b.h,width:b.w,height:b.h});tx=x0+b.w+10;
      grFormText(pg,i,tx,helv,helvB,clean,name,zeile,adr,nameAn,ink,grey)})}
  catch(e){console.warn('Formularkopf',e)}}
/* 2.21.2: Formulare haben wenig Platz im Kopf: Ist der Firmenname so lang, dass er auch auf zwei Zeilen (8 pt) nicht neben das Logo passt,
   wird das Logo kleiner (höchstens auf 45 %). Der Name hat Vorrang, er wird nicht abgeschnitten. */
function grZweiZeilen(t,f,sz){t=String(t||'').replace(/\s+/g,' ').trim();var W=t.split(' '),best=f.widthOfTextAtSize(t,sz);
  for(var i=1;i<W.length;i++){var m=Math.max(f.widthOfTextAtSize(W.slice(0,i).join(' '),sz),f.widthOfTextAtSize(W.slice(i).join(' '),sz));if(m<best)best=m}return best}
function grLogoPlatz(b,need,avail){if(b.w+10+need<=avail)return b;var f=Math.max(0.45,(avail-10-need)/b.w);return f>=1?b:{w:b.w*f,h:b.h*f}}
/* 2.21.2: Kopf der Formulare SR und IA, mit und ohne Logo: Name, Zusatzzeile und Adresse bleiben links vom Titel
   (Name bis 289 pt, Zeilen bis 384 pt); ein langer Name kommt auf zwei Zeilen, nichts läuft in den Titel. */
function grFormText(pg,i,tx,helv,helvB,clean,name,zeile,adr,nameAn,ink,grey){
  if(nameAn){var mw=(i===0?255:270)-(tx-34),nf=grNameFit(name,helvB,i===0?{max:17,min1:10,max2:9.5,min:6.5,w:mw}:{max:13,min1:9,max2:8,min:6,w:mw});
    grNameZeichnen(pg,nf,tx,nf.L.length>1?(i===0?805:810):(i===0?798.49:805.49),helvB,ink,nf.s*1.18)}
  if(i===0){var zm=350-(tx-34);
    if(zeile){var zs=8.5;while(zs>6&&helv.widthOfTextAtSize(zeile,zs)>zm)zs-=0.25;pg.drawText(clean(grKuerzen(zeile,helv,zs,zm)),{x:tx,y:784.79,size:zs,font:helv,color:grey})}
    if(adr){var a=7;while(a>5.5&&helv.widthOfTextAtSize(adr,a)>zm)a-=0.25;pg.drawText(clean(grKuerzen(adr,helv,a,zm)),{x:tx,y:773.49,size:a,font:helv,color:grey})}}}
/* ohne Logo dieselbe Einpassung (bisher lief ein langer Name oder eine lange Zusatzzeile in den Titel) */
if(typeof formKopfZeichnen==='function')formKopfZeichnen=function(PG,helv,helvB,clean){try{var st=GR.vorschauSt||settings()||{},ink=PDFLib.rgb(0.101961,0.101961,0.101961),grey=PDFLib.rgb(0.419608,0.419608,0.419608);
  var name=clean(firmaKopf()),zeile=clean(String(st.firmaZeile||'')),adr=clean([st.adresse||'',st.telefon?'T '+st.telefon:''].filter(Boolean).join(' · ')+(st.adresse2?'   |   '+st.adresse2:''));
  PG.forEach(function(pg,i){grFormText(pg,i,34,helv,helvB,clean,name,zeile,adr,true,ink,grey)})}catch(e){console.warn('Formularkopf',e)}};
/* Service-Auftrag: ohne Einstellungen wie bisher (null), sonst Logo links */
async function grFormInfo(doc,st,logo,hb){if(GR.vorschauSt)st=GR.vorschauSt;var cfg=await grCfg(st);if(!cfg)return null;
  var img=null;try{if(st.docLogo&&grOn(cfg,'sa','logo'))img=GR.vorschauSt?await embedDocLogo(doc,st.docLogo):logo}catch(e){}
  if(!img)return {img:null,name:true};
  var b=grBox(img,cfg.logo.b,cfg.logo.h,50,14);
  if(cfg.logo.name&&hb){try{b=grLogoPlatz(b,grZweiZeilen(firmaKopf(),hb,8),595.28-88-hb.widthOfTextAtSize('SERVICE-AUFTRAG · RÜCKSEITE',12)-16)}catch(e){}}   /* 2.21.2: Platz für den Namen neben dem Titel der Rückseite */
  return {img:img,w:b.w,h:b.h,name:cfg.logo.name}}
function grSaLogo(pg,K,L,H){if(!K||!K.img)return L;pg.drawImage(K.img,{x:L,y:H-14-K.h,width:K.w,height:K.h});return L+K.w+10}

/* ---------- Schnappschüsse der Dokumente ohne Zugangsdaten ---------- */
if(typeof makeDoc==='function'){var makeDocV219=makeDoc;makeDoc=function(){var d=makeDocV219.apply(this,arguments);
  try{var ss=d&&d.snap&&d.snap.settings;if(ss&&typeof ss==='object')['eingang','mailSrv','shops','srvKey','srvToken','postfach'].forEach(function(k){delete ss[k]})}catch(e){}return d}}

/* ---------- Admin: Kachel und Seite ---------- */
(function(){try{var s=document.createElement('style');s.textContent=
  '.grwrap{max-width:1200px;overflow-x:clip}.grcols{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}'+
  '.grcols>*,.grset>*,.grside>*{min-width:0}.grwrap select,.grwrap input,.grwrap textarea{max-width:100%}.grside{position:sticky;top:12px}'+
  /* 2.19.1: Handy – Vorschau kompakt oben, Einstellungen bleiben sichtbar, nichts breiter als der Bildschirm */
  '@media(max-width:900px){.grcols{grid-template-columns:minmax(0,1fr);gap:12px}.grside{order:-1;position:sticky;top:0;z-index:3}'+
  '.grside>.card{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 12px;align-items:start;padding:10px 12px;margin:0;box-shadow:0 6px 16px rgba(0,0,0,.14)}'+
  '.grside>.card>h2,.grside>.card>.hint{display:none}.grside .grvor{grid-column:1;grid-row:1/span 3;padding:6px}'+
  '.grside .grvor svg{width:min(34vw,150px);max-width:none}.grside>.card>.fld{grid-column:2;grid-row:1;margin:0}'+
  '.grside>.card>.grakt{grid-column:2;grid-row:2;margin:0}.grside>.card>.btn{grid-column:2;grid-row:3;justify-self:start;white-space:normal;text-align:start;max-width:100%}}'+
  '.grbild{min-height:64px;display:flex;align-items:center;padding:10px;border:1px dashed var(--line-strong);border-radius:10px;margin:0 0 10px;background:repeating-conic-gradient(#eef0f2 0 25%,#fff 0 50%) 0 0/16px 16px}'+
  'button.grbild.leer{width:100%;min-height:84px;justify-content:center;gap:10px;border:1.5px dashed var(--accent);border-radius:18px;background:var(--surface-2);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}button.grbild.leer svg{width:22px;height:22px;color:var(--accent)}'+
  '.grbild img{max-width:100%;max-height:96px;object-fit:contain}.grbild .hint{margin:0;color:#56636a}'+
  '.grbtns{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}'+
  '.grfarb{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.grfarb input[type=color]{width:46px;height:38px;padding:2px;border-radius:8px;border:1px solid var(--line);background:var(--surface);cursor:pointer}'+
  /* 2.21.2: mehr Farben als runde Felder, der Name der gewählten Farbe steht beim Titel */
  '.grsw{width:38px;height:38px;flex:0 0 38px;border-radius:50%;border:3px solid var(--surface);background:var(--c);box-shadow:0 0 0 1px var(--line-strong);padding:0;cursor:pointer;display:grid;place-items:center}'+
  '.grsw[aria-pressed="true"]{box-shadow:0 0 0 2.5px var(--btn)}.grsw[aria-pressed="true"]::after{content:"";width:12px;height:12px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.3)}.grfn{font-weight:400;color:var(--ink-2)}'+
  '.grueb-name{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between}.grueb-name b{display:block;font-size:17px;overflow-wrap:anywhere}.grueb-name small{display:block;color:var(--ink-3);font-size:13px;margin-top:2px}'+
  '.grthumbs{display:flex;flex-wrap:wrap;gap:12px}.grthumb{margin:0;display:flex;flex-direction:column;align-items:flex-start;gap:6px;width:148px}'+
  '.grthumb-bild{display:flex;align-items:center;justify-content:center;width:148px;height:84px;border:1px solid var(--line);border-radius:10px;padding:6px;background:repeating-conic-gradient(#eef0f2 0 25%,#fff 0 50%) 0 0/14px 14px}'+
  '.grthumb-bild img{max-width:100%;max-height:100%;object-fit:contain}.grthumb figcaption{font-size:13px;color:var(--ink-2)}'+
  '.grrng{display:block;margin-top:4px}.grrng.bad{color:var(--warn);font-weight:600}.grwrap input[type=number]:invalid{border-color:var(--warn);box-shadow:inset 0 0 0 1px var(--warn)}'+
  '.grlogos{display:flex;flex-wrap:wrap;gap:12px;align-items:center}'+
  '.grlogo{position:relative;display:inline-flex;align-items:center;justify-content:center;width:104px;height:56px;border:1px solid var(--line);border-radius:8px;background:#fff;padding:5px}'+
  '.grlogo img{max-width:100%;max-height:100%;object-fit:contain}'+
  '.grx{position:absolute;top:-9px;right:-9px;width:26px;height:26px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--ink);display:grid;place-items:center;padding:0;cursor:pointer}.grx svg{width:14px;height:14px}'+
  '.grtabw{overflow-x:auto}.grtab{border-collapse:collapse;width:100%;font-size:14px}.grtab th,.grtab td{padding:7px 6px;border-bottom:1px solid var(--line);text-align:center;vertical-align:middle}'+
  '.grtab td small{display:block;font-size:11.5px;color:var(--ink-3);font-weight:400;margin-top:2px}.grtab td .grteil{font-size:11px}'+
  '.grtab th{font-size:12px;color:var(--ink-2);font-weight:600}.grtab th:first-child,.grtab td:first-child{text-align:start}.grtab input{width:20px;height:20px;cursor:pointer}.grna{color:var(--ink-3)}'+
  '.grvor{background:var(--surface-2);border-radius:10px;padding:12px;display:flex;justify-content:center}.grvor svg{width:100%;max-width:250px;height:auto;filter:drop-shadow(0 1px 4px rgba(0,0,0,.14))}'+
  '.grfoot{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end;padding:10px 2px;background:var(--bg);border-top:1px solid var(--line);margin-top:14px}.grfoot .hint{margin:0 auto 0 0}'+
  '.grchk{display:flex;gap:8px;align-items:flex-start;margin:10px 0 0;font-size:14px;cursor:pointer}.grchk input{width:20px;height:20px;flex:0 0 20px;margin:1px 0 0}'+
  '.grakt{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.grakt span{font-size:12px;padding:3px 9px;border-radius:999px;background:var(--surface-2);color:var(--ink-2)}';
  document.head.appendChild(s)}catch(e){}})();
if(typeof ADM_TOP!=='undefined'&&ADM_TOP.indexOf('grafik')<0){var _grFi=ADM_TOP.indexOf('fin');ADM_TOP.splice(_grFi>=0?_grFi+1:ADM_TOP.length,0,'grafik')}
if(typeof admTilesHTML==='function'){var admTilesHTMLV219=admTilesHTML;admTilesHTML=function(head,T){
  try{if(isAdmin()&&Array.isArray(T)&&!T.some(function(x){return x.id==='grafik'}))T=T.concat([{id:'grafik',t:'Grafische Elemente',ic:'grafik',s:'Logo, Farben, Unterschrift, Startbild',html:''}])}catch(e){}
  if(S.admSub==='grafik'&&isAdmin()){S.admDir='fa';if(!GR.edit)grEditStart();return head+grSeiteHTML()}
  if(GR.edit&&!GR.edit.dirty)GR.edit=null;   /* Ungespeichertes bleibt bis zum nächsten Besuch */
  return admTilesHTMLV219.call(this,head,T)}}
function grBildMass(src){return new Promise(function(res){if(!src){res(null);return}var im=new Image();im.onload=function(){res({w:im.naturalWidth||im.width,h:im.naturalHeight||im.height})};im.onerror=function(){res(null)};im.src=src})}
function grSrcOk(s){s=String(s||'');return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(s)?s:''}
function grBildSrc(id){var E=GR.edit;if(E&&E.bilder[id])return grSrcOk(E.bilder[id]);var r=rec(id);return r&&r.data?grSrcOk(r.data):''}
function grEditStart(){var st=settings();
  GR.edit={cfg:st.grafik?grNorm(st.grafik):grStd(),docLogo:grSrcOk(st.docLogo),bilder:{},aspekte:{},px:{},aspekt:null,dirty:false,neu:!st.grafik,vorTyp:'rechnung',qrRoh:''};
  var E=GR.edit;GR.pruef=null;
  grBildMass(E.docLogo).then(function(m){if(GR.edit!==E||!m||!m.h)return;E.aspekt=m.w/m.h;E.px.logo=m;if(E.neu&&!E.dirty){grLogoStd(E);if(S.admSub==='grafik')render();return}grVorschauNeu();grDpiNeu()});
  [E.cfg.sign.bild].concat(E.cfg.fuss.logos).filter(Boolean).forEach(function(id){grBildMass(grBildSrc(id)).then(function(m){if(GR.edit===E&&m&&m.h){E.aspekte[id]=m.w/m.h;E.px[id]=m;grVorschauNeu();grDpiNeu()}})});
  (async function(){var c=null;if(st.grafik){try{c=await grCfg(st)}catch(e){}}GR.pruef=!st.grafik?'neu':(c?'ok':'ungueltig');if(GR.pruef==='ungueltig'&&S.admSub==='grafik'&&GR.edit===E&&!E.dirty)render()})()}
/* Erste Grösse aus dem Seitenverhältnis: ungefähr wie bisher (Höhe 8 mm, höchstens 40 mm breit) */
function grLogoStd(E){var a=E.aspekt||3,h=8,b=h*a;if(b>40){b=40;h=b/a}E.cfg.logo.b=Math.round(b*2)/2;E.cfg.logo.h=Math.max(4,Math.round(h*2)/2)}
function grSeiteHTML(){var E=GR.edit;
  var h='<div class="admsub"><button type="button" class="btn admback" data-act="adm-back">'+I.back+esc(ADM_DIRS.fa.t)+'</button><div class="admcrumb"><span>'+esc(ADM_DIRS.fa.t)+'</span><h2>Grafische Elemente</h2></div></div><div class="grwrap">';
  h+='<input type="file" id="grFile" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>';
  if(GR.pruef==='ungueltig')h+='<div class="note warn" style="margin:0 0 12px">Die gespeicherten grafischen Elemente wurden ohne gültige Admin-Unterschrift geändert und werden darum nicht verwendet. Bitte prüfen und speichern.</div>';
  else if(E.neu)h+='<p class="hint" style="margin:0 0 12px">Noch nicht eingerichtet: Die Dokumente sehen aus wie bisher. Erst mit «Speichern» gelten die Einstellungen hier.</p>';
  h+='<div class="grcols"><div class="grset">'+grUebCard()+grLogoCard()+grFarbCard()+grSignCard()+grFussCard()+grQrCard()+grDocsCard()+'</div><div class="grside">'+grVorschauCard()+'</div></div>';
  h+='<div class="grfoot"><span class="hint" id="grDirty">'+(E.dirty?'Noch nicht gespeichert.':'')+'</span><button type="button" class="btn" data-act="gr-reset"'+(E.dirty?'':' disabled')+'>Verwerfen</button><button type="button" class="btn primary" data-act="gr-save">'+I.check+'Speichern</button></div>';
  return h+'</div>'}
function grNum(k,lab,v,min,max,step){var u=/\(mm\)/.test(lab)?' mm':'';
  return '<label class="fld"><span class="lab">'+lab+'</span><input type="number" inputmode="decimal" min="'+min+'" max="'+max+'" step="'+step+'" data-gr="'+k+'" value="'+v+'"><span class="fhint grrng" data-min="'+min+'" data-max="'+max+'" data-u="'+u+'">'+grRngHTML(min,max,u)+'</span></label>'}
/* 2.21.2: erlaubter Bereich sichtbar, Warnung schon beim Tippen */
function grZ(v){return String(v).replace('.',DZ())}
function grRngHTML(min,max,u){return '<span>Erlaubt</span> <span class="notr">'+grZ(min)+'–'+grZ(max)+u+'</span>'}
function grRngSetzen(t,v){var h=t&&t.parentNode&&t.parentNode.querySelector('.grrng');if(!h)return;var mi=+h.dataset.min,ma=+h.dataset.max,u=h.dataset.u||'';
  if(v!=null&&isFinite(v)&&v>ma){h.innerHTML='<span>Höchstens</span> <span class="notr">'+grZ(ma)+u+'</span>';h.classList.add('bad')}
  else if(v!=null&&isFinite(v)&&v<mi){h.innerHTML='<span>Mindestens</span> <span class="notr">'+grZ(mi)+u+'</span>';h.classList.add('bad')}
  else if(h.classList.contains('bad')){h.innerHTML=grRngHTML(mi,ma,u);h.classList.remove('bad')}}
/* 2.21.2: Auflösung für den Druck (Pixel pro Zoll bei der gewählten Grösse) */
function grDpiHTML(px,mm,wer){if(!(px>0)||!(mm>0))return '';var d=px/(mm/25.4);if(d>=150)return '';
  return '<div class="note warn" style="margin:8px 0 0">'+(wer?'<b>'+wer+':</b> ':'')+'<span>Wenig Auflösung für diese Grösse</span> <span class="notr">(≈ '+Math.round(d)+' dpi)</span>. <span>Im Druck kann es unscharf wirken. Besser eine grössere Datei wählen.</span></div>'}
function grDpiLogo(){var E=GR.edit,px=E&&E.px&&E.px.logo;return E&&E.docLogo&&px?grDpiHTML(px.w,E.cfg.logo.b):''}
function grDpiSign(){var E=GR.edit,g=E&&E.cfg,px=g&&g.sign.bild&&E.px[g.sign.bild];if(!px)return '';var b=Math.min(g.sign.b,30*px.w/px.h);return grDpiHTML(px.w,b)}
function grDpiFuss(){var E=GR.edit,g=E&&E.cfg;if(!g)return '';return g.fuss.logos.map(function(id,i){var px=E.px[id];return px?grDpiHTML(px.h,g.fuss.h,'<span>Partnerlogo</span> '+(i+1)):''}).join('')}
function grDpiNeu(){[['grDpiLogo',grDpiLogo],['grDpiSign',grDpiSign],['grDpiFuss',grDpiFuss]].forEach(function(x){var e=document.getElementById(x[0]);if(e)e.innerHTML=x[1]()})}
/* 2.21.2: Übersicht: der Firmenname (Text aus Admin › Firma) und alle hochgeladenen Bilder, jedes ganz löschbar */
function grUebCard(){var E=GR.edit,g=E.cfg,st=settings(),nm=String(st.firma||'').trim(),B=[];
  if(E.docLogo)B.push({t:'<span>Logo</span>',src:E.docLogo,v:'logo'});
  if(g.sign.bild)B.push({t:'<span>Unterschrift oder Stempel</span>',src:grBildSrc(g.sign.bild),v:'sign'});
  g.fuss.logos.forEach(function(id,i){B.push({t:'<span>Partnerlogo</span> '+(i+1),src:grBildSrc(id),v:'partner',i:i})});
  var h='<div class="card grueb"><h2>Was auf den Dokumenten steht</h2>';
  h+='<div class="grueb-name"><div><span class="lab">Firmenname im Kopf (Text)</span><b class="notr">'+esc(nm||'–')+'</b><small>Aus Admin › Firma</small></div><button type="button" class="btn sm" data-act="gr-firma">'+I.pen+'Ändern</button></div>';
  if(nm===DEFAULT_SETTINGS.firma)h+='<div class="note warn" style="margin:10px 0 0">Das ist noch der Platzhalter der App. Bitte unter Admin › Firma › Firmenangaben den eigenen Firmennamen eintragen.</div>';
  h+='<span class="lab" style="display:block;margin:16px 0 8px">Hochgeladene Bilder</span>';
  if(!B.length)return h+'<p class="hint" style="margin:0">Keine. Die Dokumente zeigen nur Text, im Kopf den Firmennamen.</p></div>';
  h+='<div class="grthumbs">'+B.map(function(b){return '<figure class="grthumb"><span class="grthumb-bild"><img src="'+b.src+'" alt=""></span><figcaption>'+b.t+'</figcaption><button type="button" class="btn sm ghost danger" data-act="gr-del" data-v="'+b.v+'"'+(b.i!=null?' data-i="'+b.i+'"':'')+'>'+I.trash+'Löschen</button></figure>'}).join('')+'</div>';
  return h+'<div class="actions" style="margin:12px 0 0"><button type="button" class="btn ghost danger" data-act="gr-del-alle">'+I.trash+'Alle Bilder löschen</button></div><p class="hint" style="margin:8px 0 0">Gelöscht wird mit «Speichern». Bereits erstellte Dokumente bleiben, wie sie sind.</p></div>'}
function grLogoCard(){var E=GR.edit,g=E.cfg;
  var h='<div class="card"><h2>Logo</h2>'+(E.docLogo?'<div class="grbild"><img src="'+E.docLogo+'" alt="Logo"></div><div class="grbtns"><button type="button" class="btn" data-act="gr-pick" data-v="logo">'+I.upload+'Anderes Logo</button><button type="button" class="btn ghost danger" data-act="gr-del" data-v="logo">'+I.trash+'Entfernen</button></div>':'<button type="button" class="grbild leer" data-act="gr-pick" data-v="logo">'+I.upload+'<span>Logo wählen</span></button>');
  if(E.docLogo){h+='<div class="grid">'+grNum('logo.b','Breite (mm)',g.logo.b,8,80,0.5)+grNum('logo.h','Höhe (mm)',g.logo.h,4,30,0.5)+'</div><p class="fhint" style="margin:-4px 0 10px">Das Seitenverhältnis bleibt gleich.</p><div id="grDpiLogo">'+grDpiLogo()+'</div>';
    h+='<div class="fld"><span class="lab">Position im Kopf</span><div class="seg">'+[['rechts','Rechts'],['links','Links']].map(function(o){return '<button type="button" data-act="gr-set" data-k="logo.pos" data-v="'+o[0]+'" aria-pressed="'+(g.logo.pos===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>';
    h+='<label class="grchk"><input type="checkbox" data-gr="logo.name"'+(g.logo.name?' checked':'')+'><span>Firmenname zusätzlich als Text. Ausschalten, wenn er schon im Logo steht.</span></label>';
    h+='<p class="hint" style="margin:10px 0 0">Auf Formularen (Rapporte, Service-Auftrag) steht das Logo immer links, weil rechts der Titel steht.</p>'}
  else h+='<p class="hint" style="margin:0">Als PNG, JPG oder SVG. Ohne Logo steht der Firmenname im Kopf.</p><p class="hint" style="margin:6px 0 0">Leere Ränder schneidet die App beim Hochladen ab.</p>';
  return h+'</div>'}
/* 2.21.2: mehr Farben. Akzentfarben alle dunkel genug für Schrift (Kontrast zu Weiss mindestens 5:1) */
var GR_AKZ=[['#0e5f69','Petrol'],['#1f3a68','Marine'],['#1d4f91','Königsblau'],['#3d5a73','Stahlblau'],['#3a3f44','Anthrazit'],['#1a1a1a','Schwarz'],['#7a2335','Bordeaux'],['#a3262e','Rot'],
  ['#5b2a58','Aubergine'],['#4a3a8c','Violett'],['#2e5e3a','Waldgrün'],['#4f6228','Olivgrün'],['#0d6b52','Smaragd'],['#6b4423','Braun'],['#8a6a2b','Gold'],['#9c4a1c','Terrakotta']];
var GR_ZIER=[['#d9962b','Bernstein'],['#b8693a','Kupfer'],['#c9a227','Gold'],['#e07b1a','Orange'],['#d52b1e','Rot'],['#c2477a','Himbeere'],['#7d5ba6','Lavendel'],['#2f80c2','Himmelblau'],
  ['#1a9e94','Türkis'],['#5aa02c','Grün'],['#9aa0a6','Grau'],['akzent','Wie Akzentfarbe']];
function grFarbName(L,v,g){for(var i=0;i<L.length;i++){var c=L[i][0]==='akzent'?g.farbe.akzent:L[i][0];if(c===v)return L[i][1]}return 'Eigene Farbe'}
function grLum(hex){var n=parseInt(String(hex||'#000000').slice(1),16)||0;var c=[(n>>16)&255,(n>>8)&255,n&255].map(function(v){v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]}
function grKontrastHTML(hex){return 1.05/(grLum(hex)+0.05)<3?'<div class="note warn" style="margin:8px 0 0">Sehr helle Farbe: Der Firmenname ist damit auf Papier schlecht lesbar. Besser eine dunklere wählen.</div>':''}
function grFarbCard(){var g=GR.edit.cfg;
  function sw(k,v,lab){return '<button type="button" class="grsw" data-act="gr-set" data-k="'+k+'" data-v="'+v+'" style="--c:'+v+'" aria-pressed="'+(g.farbe[k.split('.')[1]]===v)+'" aria-label="'+lab+'" title="'+lab+'"></button>'}
  return '<div class="card"><h2>Farben</h2><p class="hint" style="margin:0 0 10px">Akzentfarbe für den Firmennamen im Kopf und beim Gruss, Zierfarbe für die Raute in der Trennlinie.</p>'+
    '<div class="fld"><span class="lab"><span>Akzentfarbe</span> · <span class="grfn" id="grFnA">'+grFarbName(GR_AKZ,g.farbe.akzent,g)+'</span></span><div class="grfarb"><input type="color" data-gr="farbe.akzent" value="'+g.farbe.akzent+'" aria-label="Eigene Farbe" title="Eigene Farbe">'+GR_AKZ.map(function(c){return sw('farbe.akzent',c[0],c[1])}).join('')+'</div><div id="grKontrast">'+grKontrastHTML(g.farbe.akzent)+'</div></div>'+
    '<div class="fld"><span class="lab"><span>Zierfarbe</span> · <span class="grfn" id="grFnZ">'+grFarbName(GR_ZIER,g.farbe.zier,g)+'</span></span><div class="grfarb"><input type="color" data-gr="farbe.zier" value="'+g.farbe.zier+'" aria-label="Eigene Farbe" title="Eigene Farbe">'+GR_ZIER.map(function(c){return sw('farbe.zier',c[0]==='akzent'?g.farbe.akzent:c[0],c[1])}).join('')+'</div></div>'+
    '<button type="button" class="btn sm" data-act="gr-farbstd">Standardfarben</button></div>'}
function grSignCard(){var g=GR.edit.cfg,src=g.sign.bild?grBildSrc(g.sign.bild):'';
  return '<div class="card"><h2>Unterschrift oder Stempel</h2><p class="hint" style="margin:0 0 10px">Gescannte Unterschrift oder Firmenstempel. Einen hellen Hintergrund und leere Ränder entfernt die App beim Hochladen. Erscheint in Briefen beim Gruss, über dem Firmennamen.</p>'+
    (src?'<div class="grbild"><img src="'+src+'" alt=""></div><div class="grbtns"><button type="button" class="btn" data-act="gr-pick" data-v="sign">'+I.upload+'Anderes Bild</button><button type="button" class="btn ghost danger" data-act="gr-del" data-v="sign">'+I.trash+'Entfernen</button></div>':'<button type="button" class="grbild leer" data-act="gr-pick" data-v="sign">'+I.upload+'<span>Bild wählen</span></button>')+
    (src?grNum('sign.b','Breite (mm)',g.sign.b,15,80,1)+'<div id="grDpiSign">'+grDpiSign()+'</div>':'')+'</div>'}
function grFussCard(){var g=GR.edit.cfg;
  var h='<div class="card"><h2>Fusszeile</h2><label class="fld"><span class="lab">Zusatzzeile (freiwillig)</span><input data-gr="fuss.text" maxlength="160" value="'+esc(g.fuss.text)+'" placeholder="z. B. Mitglied des Fachverbands · Zertifizierter Partner"></label>';
  h+='<div class="fld"><span class="lab">Partnerlogos (höchstens 4)</span><div class="grlogos">'+g.fuss.logos.map(function(id,i){return '<span class="grlogo"><img src="'+grBildSrc(id)+'" alt=""><button type="button" class="grx" data-act="gr-del" data-v="partner" data-i="'+i+'" aria-label="Entfernen" title="Entfernen">'+I.xmark+'</button></span>'}).join('')+
    (g.fuss.logos.length<4?'<button type="button" class="btn sm" data-act="gr-pick" data-v="partner">'+I.plus+'Logo hinzufügen</button>':'')+'</div></div>';
  if(g.fuss.logos.length)h+=grNum('fuss.h','Höhe der Partnerlogos (mm)',g.fuss.h,4,15,0.5)+'<div id="grDpiFuss">'+grDpiFuss()+'</div>';
  return h+'<p class="hint" style="margin:8px 0 0">Partnerlogos stehen rechts über der Fusszeile, die Zusatzzeile ganz unten.</p></div>'}
function grQrCard(){var E=GR.edit,g=E.cfg;
  return '<div class="card"><h2>QR-Code mit Link</h2><p class="hint" style="margin:0 0 10px">Zum Beispiel zur Webseite oder zu deinen Bewertungen. Auf Rechnungen steht er auf der ersten Seite beim Gruss, nie beim Einzahlungsschein.</p>'+
    '<label class="fld"><span class="lab">Link</span><input type="url" inputmode="url" autocapitalize="off" spellcheck="false" data-gr="qr.url" value="'+esc(E.qrRoh||g.qr.url)+'" placeholder="https://…"></label>'+
    '<div class="grid"><label class="fld"><span class="lab">Text unter dem Code (freiwillig)</span><input data-gr="qr.text" maxlength="60" value="'+esc(g.qr.text)+'" placeholder="z. B. Bewerten Sie uns"></label>'+grNum('qr.mm','Grösse (mm)',g.qr.mm,14,30,1)+'</div>'+
    '<p class="fhint" id="grQrHint" style="margin:0">'+(E.qrRoh&&!g.qr.url?'Der Link muss mit https:// beginnen.':'')+'</p></div>'}
function grDocsCard(){var g=GR.edit.cfg;
  var h='<div class="card"><h2>Wo erscheint was?</h2><p class="hint" style="margin:0 0 8px">Pro Gruppe ein- und ausschalten. Es gilt für alle Dokumente der Gruppe.</p><div class="grtabw"><table class="grtab"><thead><tr><th>Dokumente</th>'+GR_EL.map(function(e){return '<th>'+e[1]+'</th>'}).join('')+'</tr></thead><tbody>';
  GR_GRP.map(function(x){return [x[0],x[1],x[2].filter(grDa)]}).filter(function(x){return x[2].length}).forEach(function(x){h+='<tr><td><b>'+x[1]+'</b><small class="grmit">'+x[2].map(function(t){return '<span>'+grDocName(t)+'</span>'}).join('<span aria-hidden="true">, </span>')+'</small></td>'+GR_EL.map(function(e){var T=grGrpTypen(x[0],e[0]);if(!T.length)return '<td><span class="grna" aria-hidden="true">–</span></td>';
      var an=T.filter(function(t){return g.docs[t]&&g.docs[t][e[0]]}).length;
      return '<td><input type="checkbox" data-grgrp="'+x[0]+'.'+e[0]+'" aria-label="'+esc(x[1]+' · '+e[1])+'"'+(an===T.length?' checked':'')+'>'+(an&&an<T.length?'<small class="grteil">teilweise</small>':'')+'</td>'}).join('')+'</tr>'});
  return h+'</tbody></table></div>'+(hatSg()?'<p class="hint" style="margin:8px 0 0">Unterschrift nur in Briefen; auf Formularen wie dem Rapport nur das Logo.</p>':'')+'</div>'}
function grVorschauCard(){var E=GR.edit;
  return '<div class="card"><h2>Vorschau</h2><label class="fld"><span class="lab">Dokument</span><select data-gr="vorTyp">'+GR_DOCS.filter(function(x){return grDa(x[0])||E.vorTyp===x[0]}).map(function(x){return '<option value="'+x[0]+'"'+(E.vorTyp===x[0]?' selected':'')+'>'+grDocName(x[0])+'</option>'}).join('')+'</select></label>'+
    '<div id="grVor" class="grvor notr">'+grVorschauSVG()+'</div><div class="grakt" id="grAkt">'+grAktivHTML()+'</div>'+
    '<button type="button" class="btn" data-act="gr-muster">'+I.eye+'Muster-PDF ansehen</button><p class="hint" style="margin:8px 0 0">Das Muster zeigt die Einstellungen hier, auch wenn sie noch nicht gespeichert sind.</p></div>'}
function grAktiv(typ){var E=GR.edit,g=E.cfg,d=g.docs[typ]||{},L=[],lo=!!(d.logo&&E.docLogo);
  if(lo)L.push('Logo');if(!lo||g.logo.name)L.push('Firmenname als Text');if(d.sign&&g.sign.bild)L.push('Unterschrift');if(d.fuss&&(g.fuss.text||g.fuss.logos.length))L.push('Fusszeile');if(d.qr&&g.qr.url)L.push('QR-Code');return L}
function grAktivHTML(){var L=grAktiv(GR.edit.vorTyp);return L.length?L.map(function(x){return '<span>'+x+'</span>'}).join(''):'<span>Ohne grafische Elemente</span>'}
function grVorschauNeu(){var v=document.getElementById('grVor');if(v)v.innerHTML=grVorschauSVG();var a=document.getElementById('grAkt');if(a)a.innerHTML=grAktivHTML();
  var d=document.getElementById('grDirty');if(d)d.textContent=GR.edit&&GR.edit.dirty?'Noch nicht gespeichert.':'';var r=document.querySelector('[data-act="gr-reset"]');if(r)r.disabled=!(GR.edit&&GR.edit.dirty)}
/* Schema einer A4-Seite in mm (viewBox 210 × 297) */
function grVorschauSVG(){var E=GR.edit;if(!E)return '';var g=E.cfg,typ=E.vorTyp||'rechnung',fam=grFam(typ),d=g.docs[typ]||{},st=settings(),o=[];
  var grau='#d3d8dc',dunkel='#9ba3aa',akz=g.farbe.akzent,zier=g.farbe.zier,firm=String(st.firma||'Firma').toUpperCase(),pz=String(st.partnerZeile||st.firmaZeile||'');
  function f(n){return Math.round(n*100)/100}
  function R(x,y,w,h,c){o.push('<rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(Math.max(0,w))+'" height="'+f(h||1.6)+'" rx="0.5" fill="'+(c||grau)+'"/>')}
  function Box(x,y,w,h){o.push('<rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(w)+'" height="'+f(h)+'" fill="none" stroke="#b9c0c6" stroke-width="0.3"/>')}
  function Lz(x1,y,x2,c,sw){o.push('<line x1="'+f(x1)+'" y1="'+f(y)+'" x2="'+f(x2)+'" y2="'+f(y)+'" stroke="'+(c||grau)+'" stroke-width="'+(sw||0.35)+'"/>')}
  function T(x,y,t,size,c,anchor,ls,wt,it,maxW){var est=String(t).length*(size*0.6+(ls||0));o.push('<text x="'+f(x)+'" y="'+f(y)+'" font-size="'+size+'" fill="'+c+'"'+(anchor?' text-anchor="'+anchor+'"':'')+(ls?' letter-spacing="'+ls+'"':'')+(it?' font-style="italic"':'')+(maxW&&est>maxW?' textLength="'+f(maxW)+'" lengthAdjust="spacingAndGlyphs"':'')+' font-family="Helvetica,Arial,sans-serif" font-weight="'+(wt||700)+'">'+esc(t)+'</text>')}
  function Img(src,x,y,w,h){if(src&&w>0&&h>0)o.push('<image href="'+src+'" x="'+f(x)+'" y="'+f(y)+'" width="'+f(w)+'" height="'+f(h)+'" preserveAspectRatio="xMidYMid meet"/>')}
  function div(L,R,y){var cx=(L+R)/2;Lz(L,y,cx-3,'#b9c0c6',0.3);Lz(cx+3,y,R,'#b9c0c6',0.3);o.push('<path d="M'+f(cx)+' '+f(y-1)+'L'+f(cx+1)+' '+f(y)+'L'+f(cx)+' '+f(y+1)+'L'+f(cx-1)+' '+f(y)+'Z" fill="'+zier+'"/>')}
  function lbox(maxB,maxH,fk){var a=E.aspekt||3,b=g.logo.b*(fk||1),h=g.logo.h*(fk||1),hh=Math.min(h,b/a,maxB/a,maxH);return {w:hh*a,h:hh}}
  function asp(id){return E.aspekte[id]||2.5}
  function qr(x,y,s){try{var q=qrcode(0,'M');q.addData(unescape(encodeURIComponent(g.qr.url)),'Byte');q.make();var n=q.getModuleCount(),cs=s/n,pth='';
      for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))pth+='M'+f(x+c*cs)+' '+f(y+r*cs)+'h'+f(cs)+'v'+f(cs)+'h'+f(-cs)+'z';o.push('<path d="'+pth+'" fill="#222"/>')}catch(e){R(x,y,s,s,dunkel)}}
  function partner(Rr,bot,Ll){var hp=g.fuss.h,ws=g.fuss.logos.map(function(id){return Math.min(60,hp*asp(id))}),gap=fam==='brief'?4:3.9,gg=gap*Math.max(0,ws.length-1),tot=ws.reduce(function(s,w){return s+w},0)+gg,f=1;
    if(tot>Rr-Ll&&tot>gg)f=Math.max(0.2,(Rr-Ll-gg)/(tot-gg));var x=Rr-(tot-gg)*f-gg;
    g.fuss.logos.forEach(function(id,i){Img(grBildSrc(id),x,bot-ws[i]/asp(id)*f,ws[i]*f,ws[i]/asp(id)*f);x+=ws[i]*f+gap})}
  var logoOn=!!(E.docLogo&&d.logo),nameAn=!logoOn||g.logo.name,fussOn=!!(d.fuss&&(g.fuss.text||g.fuss.logos.length)),qrOn=!!(d.qr&&g.qr.url),signOn=!!(d.sign&&g.sign.bild);
  o.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" role="img" aria-label="'+esc(grDocName(typ))+'"><rect x="0" y="0" width="210" height="297" fill="#fff"/>');
  if(fam==='brief'){var L=25,Rr=190,tx=L,av=Rr-L;
    var dv=31;if(logoOn){var b=lbox(80,30),links=g.logo.pos==='links',bot=Math.max(links?22:20,8+b.h);dv=Math.max(31,bot+3);Img(E.docLogo,links?L:Rr-b.w,bot-b.h,b.w,b.h);if(links){tx=L+b.w+5;av=Rr-tx}else av=Rr-b.w-6-L}
    var dy=dv-31;if(nameAn)T(tx,22+dy,firm,4.6,akz,null,0.7,700,false,av);if(pz)T(tx,(nameAn?27.6:22)+dy,pz,3.1,'#5a636b',null,0,400,true,av);div(L,Rr,dv);
    R(118,48.4,46,0.8);R(118,53,36,1.9,dunkel);R(118,57.5,29,1.9,dunkel);R(118,62,25,1.9,dunkel);
    R(L,97,38);R(L,105,80,2.4,dunkel);for(var y=113;y<=148;y+=5)R(L,y,y===148?96:165);
    var yg=158,y0=yg+9.2;R(L,yg,32,1.6,dunkel);var yn=y0;
    if(signOn){var sw=g.sign.b,sh=Math.min(30,sw/asp(g.sign.bild)),top=y0-6.35;if(sh>30)sh=30;Img(grBildSrc(g.sign.bild),L,top,Math.min(sw,sh*asp(g.sign.bild)),sh);yn=Math.max(y0,top+sh+3.9)}
    T(L,yn,firm,3.4,akz,null,0.55,700,false,95);
    if(qrOn){var qs=g.qr.mm,qt=y0-10.9;qr(Rr-qs,qt,qs);if(g.qr.text)T(Rr-qs/2,qt+qs+3.4,g.qr.text,2.5,'#5a636b','middle',0,400)}
    Lz(L,279,Rr,grau,0.3);R(L,282.4,92,1.2);R(L,285.9,74,1.2);R(Rr-13,285.9,13,1.2);
    if(fussOn){if(g.fuss.text)T(L,290.3,g.fuss.text,2.3,'#7b838a',null,0,400,false,Rr-L);if(g.fuss.logos.length)partner(Rr,277.5,L)}}
  else if(fam==='bericht'){var L2=16.9,R2=193.1,top2=5.6,tx2=L2,yb=16.2,b2=null,lk=false,title=({gutschrift:'GUTSCHRIFT',info:'INFOBLATT',werkstatt:'WERKSTATTRAPPORT',intern:'AUFTRAGSINFOS'})[typ]||'';
    if(logoOn){b2=lbox(80,30);lk=g.logo.pos==='links';Img(E.docLogo,lk?L2:R2-b2.w,top2,b2.w,b2.h);if(lk){tx2=L2+b2.w+4.2;yb=Math.max(16.2,top2+b2.h-1.06)}else yb=Math.max(16.2,top2+b2.h+4.2)}
    var tw=title.length*2.4;if(nameAn)T(tx2,yb,firm,4.6,akz,null,0.8,700,false,R2-tw-5-tx2);T(R2,yb,title,3.4,'#57606a','end',0.6);
    var ys=nameAn?yb+5.3:yb;if(st.partnerZeile)T(tx2,ys,st.partnerZeile,3.1,'#5a636b',null,0,400,true,R2-tx2);if(st.firmaZeile)T(tx2,ys+3.9,st.firmaZeile,2.5,'#8a9198',null,0,400,false,R2-tx2);
    var yd=yb+12.7;if(lk&&b2)yd=Math.max(yd,top2+b2.h+2.1);div(L2,R2,yd);
    var yy=yd+9;for(var k=0;k<3;k++){R(L2,yy,22,1.1);R(L2,yy+3,62,1.8,dunkel);R(105,yy,22,1.1);R(105,yy+3,52,1.8,dunkel);yy+=11}
    R(L2,yy+2,40,1.4,'#8c949b');Lz(L2,yy+4.4,R2,'#b9c0c6',0.3);yy+=10;for(var k2=0;k2<6;k2++){R(L2,yy,k2===5?90:R2-L2);yy+=5}
    if(qrOn){var qs2=g.qr.mm;qr(R2-qs2,yy+4,qs2);if(g.qr.text)T(R2-qs2/2,yy+4+qs2+3.4,g.qr.text,2.5,'#5a636b','middle',0,400)}
    R(L2,279.2,120,1.2);R(L2,286.4-1.2,96,1.2);R(R2-13,286.4-1.2,13,1.2);
    if(fussOn){if(g.fuss.text)T(L2,289.9,g.fuss.text,2.3,'#7b838a',null,0,400,false,R2-L2);if(g.fuss.logos.length)partner(R2,297-18,L2)}}
  else{var L3=12,R3=198,tx3=L3,sa=typ==='sa';
    if(logoOn){var b3=lbox(sa?50:45,sa?14:12.5);Img(E.docLogo,L3,sa?4.9:7.76,b3.w,b3.h);tx3=L3+b3.w+3.5}
    T(R3,sa?14.8:15,sa?'SERVICE-AUFTRAG':'SERVICERAPPORT',3.8,sa?'#0f2642':'#1a1a1a','end',0);
    if(nameAn)T(tx3,sa?15.5:15.3,firm,5.6,'#1a1a1a',null,0,700,false,(sa?150:90)-tx3+L3);
    if(st.firmaZeile)T(tx3,sa?24.7:20.1,st.firmaZeile,2.6,'#6b6b6b',null,0,400,false,90);R(tx3,sa?22.6:22.9,60,1,grau);
    var fy=sa?31:28;Lz(L3,fy-2,R3,sa?'#9e7f40':'#c4c4c4',0.3);
    for(var k3=0;k3<6;k3++){Box(L3,fy,R3-L3,k3%2?18:12);R(L3+2,fy+2.5,40,1.2,'#c4c9cd');fy+=(k3%2?18:12)+3}}
  o.push('</svg>');return o.join('')}

/* ---------- Bearbeiten ---------- */
function grSetPfad(k,v){var E=GR.edit,p=k.split('.');if(p.length===2&&E.cfg[p[0]])E.cfg[p[0]][p[1]]=v}
function grDirty(){GR.edit.dirty=true;grVorschauNeu()}
function grFeld(t,fertig){var E=GR.edit;if(!E)return;var k=t.dataset.gr,g=E.cfg;
  if(k==='vorTyp'){E.vorTyp=t.value;grVorschauNeu();return}
  if(t.type==='checkbox'){grSetPfad(k,!!t.checked);grDirty();return}
  if(t.type==='color'){var fv=grFarbe(t.value,k==='farbe.akzent'?'#0e5f69':'#d9962b');grSetPfad(k,fv);grDirty();
    var fn=document.getElementById(k==='farbe.akzent'?'grFnA':'grFnZ');if(fn)fn.textContent=grFarbName(k==='farbe.akzent'?GR_AKZ:GR_ZIER,fv,g);
    if(k==='farbe.akzent'){var kt=document.getElementById('grKontrast');if(kt)kt.innerHTML=grKontrastHTML(fv)}
    if(fertig)document.querySelectorAll('.grsw[data-k="'+k+'"]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.v===t.value.toLowerCase()))});return}
  if(t.type==='number'){var v=parseFloat(String(t.value).replace(',','.'));if(!isFinite(v)||v<=0){grRngSetzen(t,null);if(fertig)t.value=E.cfg[k.split('.')[0]][k.split('.')[1]];return}
    var lim={'logo.b':[8,80],'logo.h':[4,30],'sign.b':[15,80],'fuss.h':[4,15],'qr.mm':[14,30]}[k]||[0,999];
    if(fertig){v=Math.min(lim[1],Math.max(lim[0],v));t.value=v;grRngSetzen(t,v)}else{grRngSetzen(t,v);if(v<lim[0]||v>lim[1])return}
    grSetPfad(k,v);
    if((k==='logo.b'||k==='logo.h')&&E.aspekt){var a=E.aspekt;if(k==='logo.b'){var h=Math.round(v/a*2)/2;if(h>30){h=30}if(h<4)h=4;g.logo.h=h;var ih=document.querySelector('[data-gr="logo.h"]');if(ih&&document.activeElement!==ih)ih.value=h}
      else{var b=Math.round(v*a*2)/2;if(b>80)b=80;if(b<8)b=8;g.logo.b=b;var ib=document.querySelector('[data-gr="logo.b"]');if(ib&&document.activeElement!==ib)ib.value=b}}
    grDirty();grDpiNeu();return}
  if(k==='qr.url'){E.qrRoh=t.value;g.qr.url=grUrl(t.value);var hq=document.getElementById('grQrHint');if(hq)hq.textContent=(t.value.trim()&&!g.qr.url)?'Der Link muss mit https:// beginnen.':'';grDirty();return}
  if(k==='fuss.text'||k==='qr.text'){grSetPfad(k,String(t.value).slice(0,k==='qr.text'?60:160));grDirty();return}}
/* 2.21.2: Bilder wie aus dem Alltag: SVG scharf rastern, leere Ränder abschneiden, bei Unterschrift und Stempel einen hellen
   (auch grauen oder gelblichen) Papierhintergrund durchsichtig machen, in Stufen verkleinern (keine Treppchen). */
function grBildLesen(file,max,art){return new Promise(function(res,rej){if(!file||!/^image\//.test(file.type||'')){rej(new Error('typ'));return}
  var svg=/svg/i.test(file.type),fr=new FileReader(),url=null;
  fr.onload=function(){var src=fr.result;
    if(svg){try{url=URL.createObjectURL(new Blob([grSvgGross(String(fr.result),1600)],{type:'image/svg+xml'}));src=url}catch(e){rej(new Error('bild'));return}}
    var img=new Image();img.onload=function(){try{res(grBildVerarbeiten(img,max,art))}catch(e){console.warn(e);rej(new Error('bild'))}finally{if(url)URL.revokeObjectURL(url)}};
    img.onerror=function(){if(url)URL.revokeObjectURL(url);rej(new Error('bild'))};img.src=src};
  fr.onerror=function(){rej(new Error('datei'))};if(svg)fr.readAsText(file);else fr.readAsDataURL(file)})}
function grSvgGross(t,px){var d=new DOMParser().parseFromString(t,'image/svg+xml'),s=d.documentElement;
  if(!s||String(s.nodeName).toLowerCase()!=='svg'||d.getElementsByTagName('parsererror').length)throw new Error('svg');
  var vb=String(s.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number),hat=vb.length===4&&vb[2]>0&&vb[3]>0;
  function zahl(a){var v=String(s.getAttribute(a)||'').trim();return /^\d+(\.\d+)?(px)?$/.test(v)?parseFloat(v):0}
  var w=zahl('width'),h=zahl('height');if(!hat&&w>0&&h>0){s.setAttribute('viewBox','0 0 '+w+' '+h);vb=[0,0,w,h];hat=true}
  if(hat){var sc=px/Math.max(vb[2],vb[3]);s.setAttribute('width',String(Math.max(1,Math.round(vb[2]*sc))));s.setAttribute('height',String(Math.max(1,Math.round(vb[3]*sc))))}
  return new XMLSerializer().serializeToString(s)}
function grLeinwand(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';return c}
function grBildVerarbeiten(img,max,art){
  var iw=img.naturalWidth||img.width||300,ih=img.naturalHeight||img.height||150,s0=Math.min(1,2400/Math.max(iw,ih)),w0=Math.max(1,Math.round(iw*s0)),h0=Math.max(1,Math.round(ih*s0));
  var c0=grLeinwand(w0,h0),x0=c0.getContext('2d');x0.drawImage(img,0,0,w0,h0);
  var id=x0.getImageData(0,0,w0,h0),d=id.data,opak=true,info={};for(var i=3;i<d.length;i+=4)if(d[i]<250){opak=false;break}
  if(art==='sign'&&opak&&grHgWeg(id)){x0.putImageData(id,0,0);opak=false;info.hg=true}
  var bb=grInhalt(id,opak);if(bb.x>0||bb.y>0||bb.w<w0||bb.h<h0)info.rand=true;
  var sc=Math.min(1,max/Math.max(bb.w,bb.h)),cw=Math.max(1,Math.round(bb.w*sc)),ch=Math.max(1,Math.round(bb.h*sc));
  var cur=grLeinwand(bb.w,bb.h);cur.getContext('2d').drawImage(c0,bb.x,bb.y,bb.w,bb.h,0,0,bb.w,bb.h);
  while(cur.width/2>=cw&&cur.height/2>=ch){var n=grLeinwand(Math.max(cw,Math.round(cur.width/2)),Math.max(ch,Math.round(cur.height/2)));n.getContext('2d').drawImage(cur,0,0,n.width,n.height);cur=n}
  if(cur.width!==cw||cur.height!==ch){var e=grLeinwand(cw,ch);e.getContext('2d').drawImage(cur,0,0,cw,ch);cur=e}
  var url=cur.toDataURL('image/png');
  if(url.length>900000){var j=grLeinwand(cw,ch),jx=j.getContext('2d');jx.fillStyle='#fff';jx.fillRect(0,0,cw,ch);jx.drawImage(cur,0,0);url=j.toDataURL('image/jpeg',0.9)}
  return {url:url,w:cw,h:ch,info:info}}
/* Inhalt finden: bei durchsichtigen Bildern alles Sichtbare, bei undurchsichtigen alles, was sich vom hellen, gleichmässigen Rand abhebt */
function grInhalt(id,opak){var d=id.data,W=id.width,H=id.height,bg=null,x,y,i;
  if(opak){var C=[[0,0],[W-1,0],[0,H-1],[W-1,H-1]].map(function(p){var k=(p[1]*W+p[0])*4;return [d[k],d[k+1],d[k+2]]}),
      mx=function(c){return Math.max.apply(null,C.map(function(q){return q[c]}))-Math.min.apply(null,C.map(function(q){return q[c]}))};
    if(mx(0)>14||mx(1)>14||mx(2)>14)return {x:0,y:0,w:W,h:H};
    bg=[0,1,2].map(function(c){return C.reduce(function(s,q){return s+q[c]},0)/4});if(0.2126*bg[0]+0.7152*bg[1]+0.0722*bg[2]<200)return {x:0,y:0,w:W,h:H}}
  function inh(k){return opak?Math.max(Math.abs(d[k]-bg[0]),Math.abs(d[k+1]-bg[1]),Math.abs(d[k+2]-bg[2]))>16:d[k+3]>10}
  var x1=W,y1=H,x2=-1,y2=-1;for(y=0;y<H;y++){i=y*W*4;for(x=0;x<W;x++,i+=4)if(inh(i)){if(x<x1)x1=x;if(x>x2)x2=x;if(y<y1)y1=y;y2=y}}
  if(x2<0)return {x:0,y:0,w:W,h:H};
  var pad=Math.max(2,Math.round(Math.max(x2-x1,y2-y1)*0.012));x1=Math.max(0,x1-pad);y1=Math.max(0,y1-pad);x2=Math.min(W-1,x2+pad);y2=Math.min(H-1,y2+pad);
  return {x:x1,y:y1,w:x2-x1+1,h:y2-y1+1}}
/* Papier durchsichtig machen: Hintergrund = Median des Randes; was kaum dunkler ist, verschwindet, Kanten werden sauber entmischt */
function grHgWeg(id){var d=id.data,W=id.width,H=id.height,rb=Math.max(1,Math.round(Math.min(W,H)*0.02)),st=Math.max(1,Math.floor((W+H)/500)),Rr=[],Gg=[],Bb=[],x,y,k;
  function nimm(x,y){var i=(y*W+x)*4;Rr.push(d[i]);Gg.push(d[i+1]);Bb.push(d[i+2])}
  for(x=0;x<W;x+=st)for(k=0;k<rb;k++){nimm(x,k);nimm(x,H-1-k)}
  for(y=0;y<H;y+=st)for(k=0;k<rb;k++){nimm(k,y);nimm(W-1-k,y)}
  function med(a){a.sort(function(p,q){return p-q});return a[a.length>>1]}
  var br=med(Rr),bgc=med(Gg),bb=med(Bb),bl=0.2126*br+0.7152*bgc+0.0722*bb;if(bl<150)return false;
  for(var i=0;i<d.length;i+=4){var l=0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2],a=(bl-l-14)/46;
    if(a<=0){d[i+3]=0;continue}if(a>=1)continue;
    d[i]=Math.max(0,Math.min(255,Math.round((d[i]-(1-a)*br)/a)));d[i+1]=Math.max(0,Math.min(255,Math.round((d[i+1]-(1-a)*bgc)/a)));d[i+2]=Math.max(0,Math.min(255,Math.round((d[i+2]-(1-a)*bb)/a)));d[i+3]=Math.round(a*255)}
  return true}
async function grBildGewaehlt(file){var E=GR.edit,typ=GR.pick;GR.pick=null;if(!E||!typ||!file)return;
  try{var b=await grBildLesen(file,typ==='logo'?600:(typ==='sign'?700:400),typ)}catch(e){toast(e&&e.message==='typ'?'Bitte eine Bilddatei wählen.':'Das Bild liess sich nicht laden.');return}
  E.px=E.px||{};var ri=b.info||{},T=ri.hg&&ri.rand?'Hellen Hintergrund entfernt und leeren Rand abgeschnitten.':(ri.hg?'Hellen Hintergrund entfernt.':(ri.rand?'Leeren Rand abgeschnitten.':''));if(T)setTimeout(function(){toast(T)},300);
  if(typ==='logo'){var hatte=!!E.docLogo;E.docLogo=b.url;E.aspekt=b.w/b.h;E.px.logo={w:b.w,h:b.h};if(!hatte||E.neu)grLogoStd(E);else{var h=E.cfg.logo.h,bb=h*E.aspekt;if(bb>80){bb=80;h=bb/E.aspekt}E.cfg.logo.b=Math.round(bb*2)/2;E.cfg.logo.h=Math.max(4,Math.round(h*2)/2)}}
  else{var id=await grBildId(b.url);E.bilder[id]=b.url;E.aspekte[id]=b.w/b.h;E.px[id]={w:b.w,h:b.h};
    if(typ==='sign')E.cfg.sign.bild=id;else if(E.cfg.fuss.logos.indexOf(id)<0&&E.cfg.fuss.logos.length<4)E.cfg.fuss.logos.push(id)}
  E.dirty=true;render()}
async function grSpeichern(){var E=GR.edit;if(!E)return;if(!isAdmin()||!ASig.priv){toast('Speichern ist nur als Admin möglich.');return}
  var g=grNorm(E.cfg),ids=[g.sign.bild].concat(g.fuss.logos).filter(Boolean);
  for(var i=0;i<ids.length;i++){var id=ids[i];if(rec(id))continue;var data=E.bilder[id];
    if(!data||(await grBildId(data))!==id){toast('Ein Bild fehlt. Bitte nochmals wählen.');return}newRec('grafikbild',{id:id,data:data})}
  g.at=Date.now();g.von=userName()||'';
  try{g.sig=await ASig.sign(canonGrafik(g))}catch(e){toast('Die Admin-Unterschrift fehlt. Bitte neu anmelden.');return}
  var s=settings();s.grafik=g;s.docLogo=E.docLogo||'';saveSettings(s);try{grBilderAufraeumen(g)}catch(e){console.warn(e)}
  GR.ok.set(g.sig+'|'+canonGrafik(g),true);try{audit('Grafische Elemente gespeichert')}catch(e){}
  E.cfg=grNorm(g);E.dirty=false;E.neu=false;E.qrRoh='';GR.pruef='ok';toast('Gespeichert. Neue Dokumente erscheinen so.');render()}
/* 2.21.2: Bilder, die weder die Einstellungen noch ein erstelltes Dokument (Schnappschuss) brauchen, ganz löschen */
function grBilderAufraeumen(g){var used={};[g.sign.bild].concat(g.fuss.logos).forEach(function(id){if(id)used[id]=1});
  Store.cases.forEach(function(r){if(!r||r.deleted||!Array.isArray(r.docs))return;r.docs.forEach(function(x){var gg=x&&x.snap&&x.snap.settings&&x.snap.settings.grafik;if(!gg)return;
    if(gg.sign&&gg.sign.bild)used[gg.sign.bild]=1;((gg.fuss&&gg.fuss.logos)||[]).forEach(function(id){used[id]=1})})});
  var n=0;recs('grafikbild').forEach(function(r){if(!used[r.id]){delRec(r);GR.bild.delete(r.id);n++}});return n}
/* Muster: echte PDFs mit den Einstellungen der Seite (noch nicht gespeichert) */
function grVorschauSt(){var E=GR.edit,st=settings();st.docLogo=E.docLogo||'';st.__vorschau={cfg:grNorm(E.cfg),docLogo:E.docLogo||'',bilder:E.bilder};return st}
var GR_MUSTER_TEXT='Dies ist ein Muster. Es zeigt, wo Logo, Farben, Fusszeile und QR-Code auf diesem Dokument erscheinen. Der Text der echten Dokumente bleibt, wie er ist.';
var GR_MUSTER_TITEL={rechnung:'Rechnung R-00042 · Muster',mahnung:'1. Mahnung · Rechnung R-00042',kv:'Kostenvoranschlag K-00042 · Muster',eu:'Erste Übersicht · Muster',zahlung:'Zahlungseinladung · Muster'};
async function grMusterBrief(st,typ){var w=await letterDoc(PDF_UI||'de',st,st.antwortMail||'',typ),L=w.L;
  w.addPage(false);w.address({anrede:'Frau',vorname:'Laura',nachname:'Muster',strasse:'Musterweg 1',plz:'8000',ort:'Zürich'});
  w.text(roh((st.kOrt||'Zürich')+', '+datumLang(todayISO(),PDF_UI||'de')),L,10);w.gap(26);
  w.para(inZ.apply(null,String(GR_MUSTER_TITEL[typ]||'').replace(/ · Muster$/,'').split(/( · )/).concat(/ · Muster$/.test(GR_MUSTER_TITEL[typ]||'')?[' · ',inMuster()]:[])),11,{font:'b',lh:15});w.gap(10);w.para(PDF_UI?roh(anredeZeile({anrede:'Frau',vorname:'Laura',nachname:'Muster'},DOCLG)+','):'Sehr geehrte Frau Muster,',10,{lh:14});w.gap(4);
  w.para(PDF_UI?GR_MUSTER_TEXT:'dies ist ein Muster. Es zeigt, wo Logo, Farben, Unterschrift, Fusszeile und QR-Code auf diesem Dokument erscheinen. Der Text der echten Dokumente bleibt, wie er ist.',10,{lh:14});w.gap(6);
  w.para('Mit «Speichern» gelten die Einstellungen für alle neuen Dokumente dieser Art.',10,{lh:14,keepNext:smSchlussH(w)});
  w.gap(14);w.text('Freundliche Grüsse',L,10);w.gap(w.sign?26:34);if(w.sign)w.sign();else w.text(st.firma,L,10,'b');
  w.footer();return await w.doc.save()}
async function grMusterBericht(st,typ){var o=await reportDoc('de',{serif:typ!=='intern',typ:typ,st:st}),T=({gutschrift:'Gutschrift',info:'Infoblatt',werkstatt:'Werkstattrapport',intern:'Auftragsinfos'})[typ]||'Muster';
  o.head(T.toUpperCase(),inMuster());
  var mu=inMuster();o.kv([['Kunde',inAnr('Frau Laura Muster, Musterweg 1, 8000 Zürich')],['Auftrag','00042'],['Datum',fmtDate(todayISO())],['Gerät',mu]],2);
  o.bar(mu);o.para(GR_MUSTER_TEXT,10);
  o.footer(inZ(mu,': ','So erscheinen die grafischen Elemente mit den Einstellungen dieser Seite.'));return await o.doc.save()}
async function grMusterForm(st,typ){GR.vorschauSt=st;try{
    if(typ==='rapport'){var e=recs('einsatz').filter(function(x){return x.type==='SR'||x.type==='IA'})[0];
      if(e){var inp=pdfInputFor(e),ty=inp.type||e.type;return await buildServicePdf(window.PDFLib,b64ToBytes(TEMPLATE_B64[tplKey(ty,inp.lang)]),LAYOUT[ty],inp)}}
    return await buildServiceAuftragPdf(saLeerInput())}finally{GR.vorschauSt=null}}
async function grMuster(){var E=GR.edit;if(!E)return;var typ=E.vorTyp||'rechnung',fam=grFam(typ),st=grVorschauSt();
  openDialog('<h2><span>Muster:</span> '+esc(grDocName(typ))+'</h2><p class="hint" style="margin:0 0 8px">So erscheinen die grafischen Elemente mit den Einstellungen dieser Seite.</p><div class="pvbox" id="grPv"><p class="hint">Wird erstellt …</p></div><div class="foot"><button type="button" class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true});
  try{var b=fam==='brief'?await grMusterBrief(st,typ):(fam==='bericht'?await grMusterBericht(st,typ):await grMusterForm(st,typ));
    var box=document.getElementById('grPv');if(box)await pdfRender(b,box)}
  catch(e){console.error(e);var bx=document.getElementById('grPv');if(bx)bx.innerHTML='<div class="note warn">Das Muster liess sich nicht erstellen.</div>'}}
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.closest||!GR.edit||!t.closest('.grwrap'))return;if(t.dataset&&t.dataset.gr)grFeld(t,false)},true);
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.closest)return;
  if(t.id==='grFile'){var fl=t.files&&t.files[0];t.value='';if(fl)grBildGewaehlt(fl);return}
  if(!GR.edit||!t.closest('.grwrap'))return;
  if(t.dataset&&t.dataset.grdoc){var p=t.dataset.grdoc.split('.');if(GR.edit.cfg.docs[p[0]])GR.edit.cfg.docs[p[0]][p[1]]=!!t.checked;grDirty();return}
  if(t.dataset&&t.dataset.grgrp){var q=t.dataset.grgrp.split('.');grGrpTypen(q[0],q[1]).forEach(function(x){if(GR.edit.cfg.docs[x])GR.edit.cfg.docs[x][q[1]]=!!t.checked});var tl=t.parentNode.querySelector('.grteil');if(tl)tl.remove();grDirty();return}
  if(t.dataset&&t.dataset.gr)grFeld(t,true)},true);
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled)return;var a=b.dataset.act;
  if(!/^gr-/.test(a))return;ev.stopPropagation();ev.preventDefault();var E=GR.edit;if(!E&&a!=='gr-muster')return;
  if(a==='gr-set'){var k=b.dataset.k,v=b.dataset.v;grSetPfad(k,v);E.dirty=true;render();return}
  if(a==='gr-farbstd'){E.cfg.farbe={akzent:'#0e5f69',zier:'#d9962b'};E.dirty=true;render();return}
  if(a==='gr-pick'){GR.pick=b.dataset.v;var fi=document.getElementById('grFile');if(fi)fi.click();return}
  if(a==='gr-firma'){navTo('admin',{admSub:'firma',admDir:'fin'});return}
  if(a==='gr-del-alle'){E.docLogo='';E.aspekt=null;E.cfg.sign.bild='';E.cfg.fuss.logos=[];E.dirty=true;render();toast('Alle Bilder entfernt. Mit «Speichern» übernehmen.');return}
  if(a==='gr-del'){var w=b.dataset.v;if(w==='logo')E.docLogo='';else if(w==='sign')E.cfg.sign.bild='';else if(w==='partner')E.cfg.fuss.logos.splice(+b.dataset.i||0,1);E.dirty=true;render();return}
  if(a==='gr-save'){grSpeichern();return}
  if(a==='gr-reset'){GR.edit=null;grEditStart();render();return}
  if(a==='gr-muster'){grMuster();return}},true);

