/* ---------- PDF: Formulare SR-01/IA-01 (Rev. 2) und Berichte ---------- */
function ledWeg(PG,ty,PDFLib){var W=PDFLib.rgb(1,1,1),G=PDFLib.rgb(0.541,0.541,0.541),H=841.89;
  if(ty==='SR'&&PG[0]){var P0=PG[0],BAR=PDFLib.rgb(0.913725,0.913725,0.901961),INK=PDFLib.rgb(0.1,0.1,0.1),FB=PG.__fb;P0.drawRectangle({x:33,y:H-450.4,width:530,height:29.2,color:W});P0.drawRectangle({x:33.4,y:422.9,width:528.5,height:1.8,color:W});P0.drawRectangle({x:34,y:394.99,width:527.3,height:69,borderColor:G,borderWidth:0.6});[425.79,412.19].forEach(function(ly){P0.drawLine({start:{x:39.7,y:ly},end:{x:555.6,y:ly},thickness:0.4,color:PDFLib.rgb(0.784314,0.784314,0.784314)})});
    if(FB)[['E',382.37,462.4],['F',220.47,624.3],['G',146.27,698.4]].forEach(function(r){P0.drawRectangle({x:38.6,y:H-r[2],width:7.6,height:9.4,color:BAR});P0.drawText(r[0],{x:39.7,y:r[1],size:7.4,font:FB,color:INK})})}
  if(ty==='SR'&&PG[0]){PG[0].drawRectangle({x:334.2,y:H-375.2,width:228.6,height:22,color:W});PG[0].drawRectangle({x:34,y:H-374.3,width:527.3,height:20.2,borderColor:G,borderWidth:0.6})}
  if(ty==='IA'&&PG[1]){PG[1].drawRectangle({x:180.8,y:H-363.4,width:60.2,height:12.6,color:W})}}
function pdfCleaner(font){
  var ok={};
  return function(s){
    if(font&&font.__zs&&typeof zsSauber==='function')return zsSauber(font,s);
    s=String(s==null?'':s).replace(/\r\n?/g,'\n').replace(/\t/g,' ').replace(/[\u2192\u21D2]/g,'->').replace(/\u2026/g,'...').replace(/\u2212/g,'-');
    var out='';
    for(var i=0;i<s.length;i++){var ch=s[i];if(ch==='\n'){out+=ch;continue}
      if(ok[ch]===undefined){try{font.encodeText(ch);ok[ch]=true}catch(e){ok[ch]=false}}
      out+=ok[ch]?ch:'?'}
    return out;
  };
}
function pdfWrap(font,text,size,width){
  var lines=[];
  String(text).split('\n').forEach(function(para){
    var words=para.split(/ +/),line='';
    words.forEach(function(w){
      var t=line?line+' '+w:w;
      if(font.widthOfTextAtSize(t,size)<=width){line=t;return}
      if(line)lines.push(line);
      while(font.widthOfTextAtSize(w,size)>width&&w.length>1){var k=w.length;while(k>1&&font.widthOfTextAtSize(w.slice(0,k),size)>width)k--;lines.push(w.slice(0,k));w=w.slice(k)}
      line=w;
    });
    lines.push(line);
  });
  return lines;
}

/* input: {type, values:{k:v}, checks:{k:true}, multis:{k:text}, rows:[...], sig:{png,line}, closed:bool, meta:{title,form,nrLabel,nr,kunde}} */
async function buildServicePdf(PDFLib,templateBytes,layout,input){if(input&&input.lang&&input.lang!=='de')setDocLg(input.lang);
  var src=await PDFLib.PDFDocument.load(templateBytes);
  src.getPages().forEach(function(p){p.node.delete(PDFLib.PDFName.of('Annots'))});
  src.catalog.delete(PDFLib.PDFName.of('AcroForm'));
  var doc=await PDFLib.PDFDocument.create();
  var cp=await doc.copyPages(src,src.getPageIndices());cp.forEach(function(x){doc.addPage(x)});
  var PG=doc.getPages(),page=PG[0];
  function on(r){page=PG[(r&&r.p)||0];return r}
  var helv=await doc.embedFont(PDFLib.StandardFonts.Helvetica),helvB=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
  var clean=pdfCleaner(helv),ink=PDFLib.rgb(0.1,0.1,0.1),overflow=[];
  await grFormKopf(PG,helv,helvB,clean,input);PG.__fb=helvB;ledWeg(PG,input&&input.type,PDFLib);
  if(input.titleOverlay){var p0=PG[0],tt=clean(input.titleOverlay),ts=13.5;while(helvB.widthOfTextAtSize(tt,ts)>255&&ts>9)ts-=0.5;
    p0.drawRectangle({x:300,y:793.5,width:263,height:19,color:PDFLib.rgb(1,1,1)});p0.drawText(tt,{x:561.3-helvB.widthOfTextAtSize(tt,ts),y:797.6,size:ts,font:helvB,color:ink})}
  function single(rect,text,label,maxSize){
    on(rect);text=clean(text).replace(/\n+/g,' ').trim();if(!text)return;
    var w=rect.w-2,s=Math.min(maxSize||rect.size||9,9);
    while(s>6&&helv.widthOfTextAtSize(text,s)>w)s-=0.5;
    if(helv.widthOfTextAtSize(text,s)>w){var t=text;while(t.length>1&&helv.widthOfTextAtSize(t+'...',s)>w)t=t.slice(0,-1);overflow.push({title:label,text:text});text=t+'...'}
    var y=rect.y+Math.max(1.2,(rect.h-s)/2+s*0.12);
    page.drawText(text,{x:rect.x+1,y:y,size:s,font:helv,color:ink});
  }
  function check(c){
    on(c);var x=c.x,y=c.y,s=c.s;
    page.drawLine({start:{x:x+1.8,y:y+s*0.52},end:{x:x+s*0.42,y:y+1.8},thickness:1.3,color:ink});
    page.drawLine({start:{x:x+s*0.42,y:y+1.8},end:{x:x+s-1.4,y:y+s-1.4},thickness:1.3,color:ink});
  }
  function multi(m,text,label){
    on(m);text=clean(text).trim();if(!text)return;
    var bx=m.box,x=bx[0]+4,w=bx[2]-bx[0]-8,lines=pdfWrap(helv,text,9,w);
    if(lines.length<=m.base.length){lines.forEach(function(l,i){page.drawText(l,{x:x,y:m.base[i],size:9,font:helv,color:ink})});return}
    var top=bx[3]-10,bottom=bx[1]+2.5,s,lh;
    for(s=8.5;s>=6.5;s-=0.5){lh=s*1.2;lines=pdfWrap(helv,text,s,w);if(lines.length*lh<=top-bottom)break}
    var fits=s>=6.5;if(!fits){s=6.5;lh=s*1.2;lines=pdfWrap(helv,text,s,w)}
    var max=Math.floor((top-bottom)/lh);
    if(!fits){lines=lines.slice(0,max-1);lines.push(input.lang==='en'?'(continued on supplementary sheet)':t_('(Fortsetzung auf Beiblatt)'));overflow.push({title:label,text:text})}
    page.drawRectangle({x:bx[0]+0.8,y:bx[1]+0.8,width:bx[2]-bx[0]-1.6,height:top-bx[1]+1,color:PDFLib.rgb(1,1,1)});
    lines.forEach(function(l,i){page.drawText(l,{x:x,y:top-s-i*lh+1,size:s,font:helv,color:ink})});
  }
  var F=layout.fields;
  Object.keys(input.values||{}).forEach(function(k){if(F[k])single(F[k],input.values[k],input.labels&&input.labels[k]||k)});
  Object.keys(input.checks||{}).forEach(function(k){if(input.checks[k]&&layout.checks[k])check(layout.checks[k])});
  Object.keys(input.multis||{}).forEach(function(k){if(layout.multis[k])multi(layout.multis[k],input.multis[k],input.labels&&input.labels[k]||k)});
  var R=layout.rows,rows=input.rows||[];
  rows.slice(0,R.max).forEach(function(r,i){R.cols.forEach(function(c){single({p:R.p,x:c.x+2,y:R.ys[i]-3,w:c.w-4,h:11,size:8.5},r[c.k]||'',c.k)})});
  var extra=rows.slice(R.max);
  if(input.sig&&input.sig.line)single(F.unterschrift_kunde_name_datum,input.sig.line,'Name',8);
  if(input.sig&&input.sig.png){
    var img=await doc.embedPng(input.sig.png),b=layout.sig.kunde.img,sc=Math.min(b[2]/img.width,b[3]/img.height);
    page=PG[layout.sig.p||0];
    page.drawImage(img,{x:b[0],y:b[1],width:img.width*sc,height:img.height*sc});
  }
  if(input.closed&&layout.checks.auftrag_abgeschlossen)check(layout.checks.auftrag_abgeschlossen);
  var grey=PDFLib.rgb(0.45,0.45,0.45),sk=input.skip||{rows:[],bars:[]};
  sk.rows.forEach(function(r){var m=layout.rowmarks&&layout.rowmarks[r];if(!m)return;page=PG[m.p||0];var t=input.lang==='en'?'n/a':t_('entfällt');
    page.drawRectangle({x:557-helv.widthOfTextAtSize(t,7)-4,y:m.y-1.5,width:helv.widthOfTextAtSize(t,7)+6,height:9.5,color:PDFLib.rgb(1,1,1)});
    page.drawText(t,{x:557-helv.widthOfTextAtSize(t,7),y:m.y,size:7,font:helv,color:grey})});
  sk.bars.forEach(function(b){var m=layout.bars&&layout.bars[b];if(!m)return;page=PG[m.p||0];var t=clean(input.lang==='en'?'not applicable':t_('entfällt (nicht zutreffend)'));
    page.drawText(t,{x:557-helv.widthOfTextAtSize(t,7.5),y:m.y+3.4,size:7.5,font:helv,color:grey})});
  if(overflow.length||extra.length)await beiblatt(doc,helv,helvB,clean,input,overflow,extra,R.cols);
  doc.setTitle((input.meta.title||'')+' '+(input.meta.nr||''));doc.setAuthor(firmaName());
  return await doc.save();
}
async function beiblatt(doc,helv,helvB,clean,input,overflow,extra,cols){
  var EN=input.lang==='en',W=595.28,H=841.89,x0=34,x1=W-34,y=H-50,ink=PDFLib.rgb(0.1,0.1,0.1),grey=PDFLib.rgb(0.42,0.42,0.42),rule=PDFLib.rgb(0.8,0.8,0.8);
  var bp=doc.addPage([W,H]),pages=[bp];
  function np(){bp=doc.addPage([W,H]);pages.push(bp);y=H-50}
  function need(h){if(y-h<50)np()}
  bp.drawText(firmaKopf(),{x:x0,y:y,size:16,font:helvB,color:ink});
  var t=clean((EN?'Supplementary sheet for ':t_('Beiblatt zu '))+input.meta.title);bp.drawText(t,{x:x1-helvB.widthOfTextAtSize(t,12),y:y+2,size:12,font:helvB,color:ink});
  y-=18;bp.drawText(clean((EN?'Form ':t_('Formular '))+input.meta.form+'   '+input.meta.nrLabel+' '+(input.meta.nr||'-')+(EN?'   Customer: ':t_('   Kunde: '))+(input.meta.kunde||'-')),{x:x0,y:y,size:8.5,font:helv,color:grey});
  y-=12;bp.drawLine({start:{x:x0,y:y},end:{x:x1,y:y},thickness:0.6,color:rule});y-=22;
  overflow.forEach(function(o){need(30);bp.drawText(clean(o.title),{x:x0,y:y,size:10,font:helvB,color:ink});y-=15;
    pdfWrap(helv,clean(o.text),9.5,x1-x0).forEach(function(l){need(14);bp.drawText(l,{x:x0,y:y,size:9.5,font:helv,color:ink});y-=13});y-=12});
  if(extra.length){
    need(40);bp.drawText(EN?'Further items':t_('Weitere Positionen'),{x:x0,y:y,size:10,font:helvB,color:ink});y-=16;
    var tw=cols.reduce(function(s,c){return s+c.w},0),sx=(x1-x0)/tw,cx=[],acc=x0;cols.forEach(function(c){cx.push(acc);acc+=c.w*sx});
    extra.forEach(function(r){
      var cells=cols.map(function(c,i){return pdfWrap(helv,clean(r[c.k]||''),8.5,c.w*sx-6)}),n=Math.max.apply(null,cells.map(function(c){return c.length}));
      need(n*11+10);y-=12;cells.forEach(function(c,i){c.forEach(function(l,li){bp.drawText(l,{x:cx[i]+2,y:y-li*11,size:8.5,font:helv,color:ink})})});
      y-=(n-1)*11+5;bp.drawLine({start:{x:x0,y:y},end:{x:x1,y:y},thickness:0.4,color:rule});
    });
  }
  pages.forEach(function(p,i){p.drawText(clean(EN?'Form '+input.meta.form+' - Supplementary sheet '+(i+1)+' of '+pages.length:t_('Formular ')+input.meta.form+t_(' - Beiblatt ')+(i+1)+t_(' von ')+pages.length),{x:x0,y:24,size:7,font:helv,color:grey})});
}

/* Berichte: Rechnung, Infoblatt, Telefonanfrage */
async function embedDocLogo(doc,u){try{var s=String(u||'');if(s.length<30)return null;var b=dataUrlToBytes(s);return /^data:image\/png/i.test(s)?await doc.embedPng(b):await doc.embedJpg(b)}catch(e){return null}}
async function reportDoc(lg){if(lg&&lg!=='de')setDocLg(lg);
  var doc=await PDFLib.PDFDocument.create(),helv=await doc.embedFont(PDFLib.StandardFonts.Helvetica),helvB=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
  var W=595.28,H=841.89,L=48,R=W-48,clean=pdfCleaner(helv),ink=PDFLib.rgb(0.1,0.1,0.1),grey=PDFLib.rgb(0.42,0.42,0.42),bar=PDFLib.rgb(0.914,0.914,0.902),rule=PDFLib.rgb(0.78,0.78,0.78);
  var o={doc:doc,helv:helv,helvB:helvB,clean:clean,ink:ink,grey:grey,L:L,R:R,W:W,H:H,y:0,page:null,pages:[],lang:lg||'de',logo:null};
  try{var _dl=settings().docLogo;if(_dl)o.logo=await embedDocLogo(doc,_dl)}catch(e){}
  o.newPage=function(){o.page=doc.addPage([W,H]);o.pages.push(o.page);o.y=H-46};
  o.need=function(h){if(o.y-h<(o.unten||70))o.newPage()};
  o.text=function(s,x,size,bold,color,right){s=clean(s);var f=bold?helvB:helv;if(right)x=x-f.widthOfTextAtSize(s,size);o.page.drawText(s,{x:x,y:o.y,size:size,font:f,color:color||ink})};
  o.para=function(s,size,opts){opts=opts||{};var f=opts.bold?helvB:helv,x=opts.x||L,w=(opts.w||R-L);
    pdfWrap(f,clean(s||''),size,w).forEach(function(l){o.need(size*1.4);o.page.drawText(l,{x:arX(l,x,w,f,size),y:o.y,size:size,font:f,color:opts.color||ink});o.y-=size*1.38})};
  o.rule=function(){o.page.drawLine({start:{x:L,y:o.y},end:{x:R,y:o.y},thickness:0.5,color:rule})};
  o.bar=function(t){o.need(30);o.y-=4;o.page.drawRectangle({x:L,y:o.y-4,width:R-L,height:14,color:bar});o.text(t.toUpperCase(),L+5,8,true);o.y-=20};
  o.kv=function(pairs,cols){cols=cols||2;var cw=(R-L)/cols;
    for(var i=0;i<pairs.length;i+=cols){o.need(26);var hmax=1;
      for(var j=0;j<cols&&i+j<pairs.length;j++){var p=pairs[i+j],x=L+j*cw;o.page.drawText(clean(p[0]),{x:x,y:o.y,size:7,font:helv,color:grey});
        var ls=pdfWrap(helv,clean(p[1]||'–'),9.5,cw-10);ls.forEach(function(l,k){o.page.drawText(l,{x:x,y:o.y-11-k*12,size:9.5,font:helv,color:ink})});hmax=Math.max(hmax,ls.length)}
      o.y-=14+hmax*12}};
  o.head=function(title,right){
    o.newPage();var st=settings(),gold=PDFLib.rgb(0.055,0.373,0.412);
    if(o.logo){var lh=22,lw=o.logo.width*(lh/o.logo.height);if(lw>120){lw=120;lh=o.logo.height*(lw/o.logo.width)}o.page.drawImage(o.logo,{x:R-lw,y:H-38,width:lw,height:lh})}
    o.text(firmaKopf(),L,17,true);o.text(title,R,12,true,null,true);o.y-=15;
    if(st.partnerZeile)o.text(st.partnerZeile,L,9,false,gold);o.y-=11;
    o.text(st.firmaZeile||'',L,7.5,false,grey);if(right)o.text(right,R,8,false,grey,true);o.y-=10;
    o.page.drawLine({start:{x:L,y:o.y},end:{x:R,y:o.y},thickness:0.6,color:gold});o.y-=24};
  o.footer=function(small){
    o.pages.forEach(function(p,i){var y=30;
      if(small){pdfWrap(helv,clean(small),6.8,R-L).reverse().forEach(function(l){p.drawText(l,{x:L,y:y+12,size:6.8,font:helv,color:grey});y+=8.5})}
      var st=settings(),fl=clean(roh([st.firma,st.kStrasse+' '+st.kHausnr,st.kPlz+' '+st.kOrt,'T '+st.telefon].join(' · '))),pg=clean(o.lang==='en'?'Page '+(i+1)+' of '+o.pages.length:t_('Seite ')+(i+1)+t_(' von ')+o.pages.length);
      p.drawText(fl,{x:L,y:30,size:7,font:helv,color:grey});p.drawText(pg,{x:R-helv.widthOfTextAtSize(pg,7),y:30,size:7,font:helv,color:grey})});
  };
  return o;
}
function adresseZeilen(k){if(!k)return [];var z=[];if(k.firma&&k.anrede==='Firma')z.push(k.firma);
  var n=[k.anrede&&k.anrede!=='Firma'?(k.sprache==='en'?(ANREDE_EN[k.anrede]||k.anrede):t_(k.anrede)):'',k.vorname,k.nachname].filter(Boolean).join(' ');if(n)z.push(n);if(k.firma&&k.anrede!=='Firma')z.push(k.firma);
  if(k.strasse)z.push(k.strasse);var po=[k.plz,k.ort].filter(Boolean).join(' ');if(po)z.push(po);return z}

/* Rechnung: Seite 1 Brief, danach Rechnung mit Positionen und QR-Zahlteil
   snap: {kunde, auftrag:{nr}, rechnung, settings, totals, brief:{datumLang, text, betreff}, qr:{...}|null} */
function datumLang(iso,lg){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');if(!m)return iso||'';
  if(lg==='fr'){var mf=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];return (+m[3]===1?'1er':(+m[3]))+' '+mf[+m[2]-1]+' '+m[1]}
  if(lg==='ru'){var mr=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];return (+m[3])+' '+mr[+m[2]-1]+' '+m[1]+' г.'}
  if(lg==='fi'){var mq=['tammikuuta','helmikuuta','maaliskuuta','huhtikuuta','toukokuuta','kesäkuuta','heinäkuuta','elokuuta','syyskuuta','lokakuuta','marraskuuta','joulukuuta'];return (+m[3])+'. '+mq[+m[2]-1]+' '+m[1]}
  if(lg==='hr'){var mh=['siječnja','veljače','ožujka','travnja','svibnja','lipnja','srpnja','kolovoza','rujna','listopada','studenoga','prosinca'];return (+m[3])+'. '+mh[+m[2]-1]+' '+m[1]+'.'}
  if(lg==='es'){var me=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];return (+m[3])+' de '+me[+m[2]-1]+' de '+m[1]}
  if(lg==='ha'){var mh=['Janairu','Faburairu','Maris','Afirilu','Mayu','Yuni','Yuli','Agusta','Satumba','Oktoba','Nuwamba','Disamba'];return (+m[3])+' '+mh[+m[2]-1]+' '+m[1]}
  if(lg==='yo'){var my=['Oṣu Kinni','Oṣu Keji','Oṣu Kẹta','Oṣu Kẹrin','Oṣu Karun','Oṣu Kẹfa','Oṣu Keje','Oṣu Kẹjọ','Oṣu Kẹsan','Oṣu Kẹwa','Oṣu Kọkanla','Oṣu Kejila'];return (+m[3])+' '+my[+m[2]-1]+' '+m[1]}
  if(lg==='ig'){var mg=['Jenụwarị','Febụwarị','Maachị','Eprel','Mee','Jun','Julaị','Ọgọọst','Septemba','Ọktoba','Novemba','Disemba'];return (+m[3])+' '+mg[+m[2]-1]+' '+m[1]}
  if(lg==='ar'){var ma_=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];return (+m[3])+' '+ma_[+m[2]-1]+' '+m[1]}
  if(lg==='hi'){var mhi=['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];return (+m[3])+' '+mhi[+m[2]-1]+' '+m[1]}
  if(lg==='pl'){var mp=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];return (+m[3])+' '+mp[+m[2]-1]+' '+m[1]+' r.'}
  if(lg==='tl'){var mp=['Enero','Pebrero','Marso','Abril','Mayo','Hunyo','Hulyo','Agosto','Setyembre','Oktubre','Nobyembre','Disyembre'];return mp[+m[2]-1]+' '+(+m[3])+', '+m[1]}
  if(lg==='zh'){return m[1]+' 年 '+(+m[2])+' 月 '+(+m[3])+' 日'}
  if(lg==='fa'){try{return new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn',{year:'numeric',month:'long',day:'numeric'}).format(new Date(+m[1],m[2]-1,+m[3],12))}catch(e){return (+m[3])+' '+['ژانویه','فوریه','مارس','آوریل','مه','ژوئن','ژوئیه','اوت','سپتامبر','اکتبر','نوامبر','دسامبر'][m[2]-1]+' '+m[1]}}
  if(lg==='sv'){var mp=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];return (+m[3])+' '+mp[+m[2]-1]+' '+m[1]}
  if(lg==='nb'){var mp=['januar','februar','mars','april','mai','juni','juli','august','september','oktober','november','desember'];return (+m[3])+'. '+mp[+m[2]-1]+' '+m[1]}
  if(lg==='is'){var mp=['janúar','febrúar','mars','apríl','maí','júní','júlí','ágúst','september','október','nóvember','desember'];return (+m[3])+'. '+mp[+m[2]-1]+' '+m[1]}
  if(lg==='cs'){var mp=['ledna','února','března','dubna','května','června','července','srpna','září','října','listopadu','prosince'];return (+m[3])+'. '+mp[+m[2]-1]+' '+m[1]}
  if(lg==='sk'){var mp=['januára','februára','marca','apríla','mája','júna','júla','augusta','septembra','októbra','novembra','decembra'];return (+m[3])+'. '+mp[+m[2]-1]+' '+m[1]}
  if(lg==='sl'){var mp=['januarja','februarja','marca','aprila','maja','junija','julija','avgusta','septembra','oktobra','novembra','decembra'];return (+m[3])+'. '+mp[+m[2]-1]+' '+m[1]}
  if(lg==='mk'){var mp=['јануари','февруари','март','април','мај','јуни','јули','август','септември','октомври','ноември','декември'];return (+m[3])+' '+mp[+m[2]-1]+' '+m[1]}
  if(lg==='ja'){return m[1]+'年'+(+m[2])+'月'+(+m[3])+'日'}
  if(lg==='th'){var mt=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];return (+m[3])+' '+mt[+m[2]-1]+' '+((+m[1])+543)}
  if(lg==='af'){var maf=['Januarie','Februarie','Maart','April','Mei','Junie','Julie','Augustus','September','Oktober','November','Desember'];return (+m[3])+' '+maf[+m[2]-1]+' '+m[1]}
  if(lg==='zu'){var mzu=['Januwari','Februwari','Mashi','Ephreli','Meyi','Juni','Julayi','Agasti','Septhemba','Okthoba','Novemba','Disemba'];return (+m[3])+' '+mzu[+m[2]-1]+' '+m[1]}
  if(lg==='st'){var mst=['Pherekgong','Hlakola','Hlakubele','Mmesa','Motsheanong','Phupjane','Phupu','Phato','Lwetse','Mphalane','Pudungwana','Tshitwe'];return (+m[3])+' '+mst[+m[2]-1]+' '+m[1]}
  if(lg==='xh'){var mxh=['Janyuwari','Februwari','Matshi','Epreli','Meyi','Juni','Julayi','Agasti','Septemba','Okthobha','Novemba','Disemba'];return (+m[3])+' '+mxh[+m[2]-1]+' '+m[1]}
  if(lg==='nl'){var mn=['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];return (+m[3])+' '+mn[+m[2]-1]+' '+m[1]}
  if(lg==='tr'){var mt=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];return (+m[3])+' '+mt[+m[2]-1]+' '+m[1]}
  if(lg==='it'){var mi=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];return (+m[3]===1?'1°':(+m[3]))+' '+mi[+m[2]-1]+' '+m[1]}
  if(lg==='en'){var me=['January','February','March','April','May','June','July','August','September','October','November','December'];return (+m[3])+' '+me[+m[2]-1]+' '+m[1]}
  if(lg==='de')return (+m[3])+'. '+['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'][+m[2]-1]+' '+m[1];
  var mn=[t_('Januar'),t_('Februar'),t_('März'),t_('April'),t_('Mai'),t_('Juni'),t_('Juli'),t_('August'),t_('September'),t_('Oktober'),t_('November'),t_('Dezember')];return (+m[3])+'. '+mn[+m[2]-1]+' '+m[1]}
/* snap: {kunde, auftrag:{nr}, einsatz:{type,lauf,datum,staff,...}, data:{...}} */
async function buildInfoblattPdf(snap){
  var d=snap.data,EN=snap.lang==='en'||d.lang==='en',ZW=!!snap.zwischen,o=await reportDoc(EN?'en':'de',{serif:true,typ:'info'});
  function T(de,en){return EN?en:t_(de)}
  o.head(ZW?T('ZWISCHENBERICHT','INTERIM REPORT'):T('INFOBLATT','INFORMATION SHEET'),d.formLong+' · '+T('Servicegang ','Service visit ')+d.lauf);
  o.kv([[T('Kunde','Customer'),kundeZeileEo(snap.kunde,snap.auftrag,T(false,true))],[T('Auftrag','Order'),(snap.auftrag.nr||'–')+' · '+T('Servicegang ','Service visit ')+d.lauf],[T('Datum','Date'),d.datum]],2);   /* 1.68: kein Mitarbeitername auf Kundendokumenten */
  if(d.geraet){o.bar(d.type==='IA'?T('Anlage','System'):T('Gerät','Device'));o.para(d.geraet,9.5)}
  if(d.fehler){o.bar(T('Anliegen','Concern'));o.para(d.fehler,9.5)}
  if(d.befund){o.bar(T('Befund','Findings'));o.para(d.befund,9.5)}
  if(d.arbeiten){o.bar(d.type==='IA'?T('Bemerkungen','Remarks'):T('Ausgeführte Arbeiten','Work carried out'));o.para(d.arbeiten,9.5)}
  if(d.material){o.bar(d.type==='IA'?T('Geräte','Devices'):'Material');o.para(d.material,9.5)}
  o.bar(T('Zeit und Ergebnis','Time and result'));o.kv([[T('Arbeitszeit','Working time'),d.arbeitszeit],[T('Anfahrt','Travel'),d.anfahrt],[T('Ergebnis','Result'),d.ergebnis||'–'],[T('Nächste Schritte','Next steps'),d.weiter||T('Keine weiteren Arbeiten vorgesehen.','No further work is planned.')]],2);
  if(!ZW&&d.sigAt){o.y-=4;o.para(EN?'The service visit was signed by the customer on '+d.sigAt+(d.sigName?' ('+d.sigName+')':'')+'.':t_('Der Servicegang wurde am ')+d.sigAt+t_(' vom Kunden unterschrieben')+(d.sigName?' ('+d.sigName+')':'')+'.',9,{color:o.grey})}
  o.footer(ZW?T('Der Zwischenbericht dient lediglich der Veranschaulichung und hat keinen verpflichtenden Charakter.','This interim report is for illustration only and is not binding.')
    :EN?"This information sheet is for the customer's information only and is not binding. The signed "+d.formLong+' and the invoice are authoritative.':t_('Dieses Infoblatt dient nur der Information des Kunden und ist nicht verbindlich. Massgebend sind der unterschriebene ')+d.formLong+t_(' und die Rechnung.'));
  o.doc.setTitle((ZW?T('Zwischenbericht ','Interim report '):T('Infoblatt ','Information sheet '))+(snap.auftrag.nr||''));o.doc.setAuthor(firmaName());
  return await o.doc.save();
}
async function buildGutschriftPdf(snap){
  var s=snap.storno||{},EN=snap.lang==='en',o=await reportDoc(EN?'en':'de',{serif:true,typ:'gutschrift'});function T(de,en){return EN?en:t_(de)}
  o.head(T('GUTSCHRIFT','CREDIT NOTE')+(snap.docNr?' '+snap.docNr:''),T('zur Rechnung ','for invoice ')+(s.nr||''));
  o.kv([[T('Kunde','Customer'),adresseZeilen(snap.kunde).join(', ')],[T('Auftrag','Order'),snap.auftrag.nr||'–'],[T('Stornierte Rechnung','Cancelled invoice'),s.nr||'–'],[T('Rechnungsdatum','Invoice date'),s.datum?fmtDate(s.datum):'–'],[T('Datum der Gutschrift','Credit note date'),fmtDate(todayISO())],[T('Grund','Reason'),s.grund||'–']],2);
  o.bar(T('Gutschriftbetrag','Credit amount'));
  if(o.amount){o.amount(T('Betrag inkl. MWST','Amount incl. VAT'),'CHF '+chf(s.total||0),true);o.amount(T('davon MWST','VAT included'),'CHF '+chf(s.mwstTotal||0));o.y-=8}
  else o.kv([[T('Betrag inkl. MWST','Amount incl. VAT'),'CHF '+chf(s.total||0)],[T('davon MWST','VAT included'),'CHF '+chf(s.mwstTotal||0)]],2);
  o.para(T('Die oben genannte Rechnung wurde storniert. Der Betrag wird Ihnen gutgeschrieben bzw. nicht in Rechnung gestellt. Falls bereits bezahlt, erstatten wir ihn zurück.','The above invoice has been cancelled. The amount is credited to you or not charged. If already paid, it will be refunded.'),9.5);
  o.footer(EN?'Credit note for cancelled invoice '+(s.nr||'')+'.':brGutschrift(s.nr));
  o.doc.setTitle('Gutschrift '+(s.nr||''));o.doc.setAuthor(firmaName());
  return await o.doc.save();
}
async function buildTelefonPdf(snap){
  var o=await reportDoc(),a=snap.auftrag;
  o.head('KUNDENANFRAGE',fmtStamp(a.anfrage&&a.anfrage.at));
  o.kv([['Kunde',inAnr(kundeZeileEo(snap.kunde,a,false))],['Handy',roh(snap.kunde&&snap.kunde.mobil)],['Festnetz',roh(snap.kunde&&(snap.kunde.festnetz||(snap.kunde.mobil?'':snap.kunde.tel)))],['E-Mail',roh(snap.kunde&&snap.kunde.email)],['Auftrags-Nr.',a.nr?roh(a.nr):'noch offen'],
    ['Eingegangen',fmtStamp(a.anfrage&&a.anfrage.at)],['Quelle',anfQuelle(a)],['Art',ART[a.art]||'Noch unklar'],['Aufgenommen von',roh(a.anfrage&&a.anfrage.von)],['Geplanter Termin',snap.termin||'noch offen']],2);
  o.bar('Anliegen');o.para(roh((a.anfrage&&a.anfrage.text)||'–'),10);
  if(snap.frueher&&snap.frueher.length){o.bar('Frühere Aufträge dieses Kunden');snap.frueher.forEach(function(f){o.para(f,9)})}
  var nz=Array.isArray(a.notizen)?a.notizen:(a.notiz?[{at:0,by:'',text:a.notiz}]:[]);   /* ab 1.29: alle Notizen; ältere Dokumente kennen nur die «Interne Notiz» */
  if(nz.length){o.bar('Notizen');nz.forEach(function(n){o.para(roh((n.at?fmtStamp(n.at)+(n.by?' · '+n.by:'')+': ':'')+(n.text||'')),9.5)})}
  o.footer(inZ('Kundenanfrage',' · ','Nur für den internen Gebrauch.'));
  o.doc.setTitle(inZ('Kundenanfrage',' ',roh(a.nr||'')));o.doc.setAuthor(firmaName());
  return await o.doc.save();
}

/* ---------- Zustand und Navigation ---------- */
/* Version: einzige Quelle sind die Update-Angaben im <head> (servicemappe-build fortlaufend, servicemappe-version für die Anzeige
   mit Build 102 = 1.02, servicemappe-stand als JJJJ-MM-TT). Pro neuem Build dort anpassen, Dateiname APP_v[Build]_[Datum].html,
   danach servicemappe-pruefsumme neu berechnen (siehe Abschnitt „App-Update“). Gilt identisch für Desktop, Tablet und Handy.
   Wird NICHT im Browser gezählt. */
function appMeta(n){try{var m=document.querySelector('meta[name="'+n+'"]');return m?String(m.getAttribute('content')||''):''}catch(e){return ''}}
function standText(iso){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||'')),mn=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];return m?(+m[3])+'. '+mn[+m[2]-1]+' '+m[1]:String(iso||'')}
var APP_BUILD_NR=parseInt(appMeta('servicemappe-build'),10)||0;
var APP_VERSION=appMeta('servicemappe-version')||String(APP_BUILD_NR),APP_STAND=standText(appMeta('servicemappe-stand'));
var APP_BUILD='v'+APP_BUILD_NR;
try{document.title='David’s APP · Version '+APP_VERSION}catch(e){}
/* Erster Start nach einem App-Update: Hinweis auf der Anmeldeseite. Läuft nicht die erwartete Version,
   wurde in eine andere Datei geschrieben (z. B. eine Kopie): dann warnen. */
function verInit(){
  var j=null;try{j=JSON.parse(lsGet('servicemappe.updJust')||'null')}catch(e){j=null}
  if(!j)return;
  try{localStorage.removeItem('servicemappe.updJust')}catch(e){}
  if(!j.at||Date.now()-j.at>3*86400000)return;
  var ok=+j.toBuild===APP_BUILD_NR;
  LOCK.notice=ok?'Update installiert: Jetzt läuft Version '+APP_VERSION+' (vorher '+j.from+'). '+(j.mode==='browser'?'Die App-Datei ist unverändert, die Daten sind geblieben. ':'Verknüpfung und Daten sind geblieben. ')+'Bitte wie gewohnt anmelden.':
    (j.mode==='browser'?'Achtung: Die neue Version '+j.to+' ist im Browser gespeichert, liess sich aber nicht starten. Es läuft die Version '+APP_VERSION+' der App-Datei. Unter Einstellungen → App-Version steht der Grund.':'Achtung: Das Update auf Version '+j.to+' wurde in die Datei «'+j.file+'» geschrieben, geöffnet ist aber Version '+APP_VERSION+'. Die App über die Desktop-Verknüpfung öffnen oder das Update wiederholen und in Schritt 2 die richtige App-Datei wählen.');
  setTimeout(function(){try{toast(ok?'Update installiert: Version '+APP_VERSION:'Update steckt in einer anderen Datei, siehe Hinweis')}catch(e){}},700);
}
function verLabel(){return APP_VERSION}
var S={view:'home',tab:'dash',id:null,eid:null,section:'kunde',asec:'ueb',sgAbr:false,q:'',flt:{status:'alle',art:'alle'},cal:null,stack:[]};
function A(){return rec(S.id)}
function E(){return rec(S.eid)}
function cur(){return E()}
/* Zurück-Taste und Wischgeste von Android: Seiten und Dialoge erhalten einen Eintrag im Verlauf des Browsers */
var HIST={on:false};
function histInit(){try{history.replaceState({app:'root'},'');HIST.on=true}catch(e){HIST.on=false}}
function histPush(kind){if(!HIST.on)return;try{history.pushState({app:kind||'v'},'')}catch(e){}}
function stackPush(){S.stack.push({view:S.view,id:S.id,eid:S.eid,section:S.section,tab:S.tab,asec:S.asec,sgAbr:!!S.sgAbr,scr:scrSnap()});histPush('v')}   /* scr: Scrollstand der verlassenen Seite (ab 1.28) */
function go(view,o){closeDialog();stackPush();S.view=view;S.sgAbr=false;if(view==='auftrag')S.asec='ueb';if(o)for(var k in o)S[k]=o[k];render();scrollTopAll()}
function doBack(){
  closeDialog();
  if(S.view==='einsatz'){var ea=auftragOf(E()),top=S.stack[S.stack.length-1];
    if(ea&&!(top&&top.view==='auftrag'&&top.id===ea.id)){S.view='auftrag';S.id=ea.id;S.asec=S.sgAbr?'arbeit':'termine';S.sgAbr=false;render();scrollTopAll();return}}
  var p=S.stack.pop();if(!p){S.view='home';render();return}
  var sc=p.scr;delete p.scr;for(var k in p)S[k]=p[k];render();scrBack(sc,true);   /* an die vorherige Stelle der Seite zurück (ab 1.28) */
}
function back(){if(HIST.on&&history.state&&history.state.app&&history.state.app!=='root'){try{history.back();return}catch(e){}}doBack()}
function home(tab){S.stack=[];S.view='home';S.sgAbr=false;if(tab)S.tab=tab;render();scrollTopAll()}
function navTo(t,opt){
  nvMerk(t);closeDialog();S.stack=[];S.view='home';S.sgAbr=false;S.q='';S.tab=t;S.delMode=false;
  if(opt)for(var k in opt)S[k]=opt[k];
  render();scrollTopAll();
}
window.addEventListener('popstate',function(ev){
  if(nvSkip())return;
  if(!Auth.unlocked)return;
  if(nvDrawer()){histPush('v');return}
  if($('#sigOverlay').classList.contains('open')){Sig.close();histPush('v');return}
  if($('#scanOverlay').classList.contains('open')){Scan.cancel();histPush('v');return}
  if($('#scrim')){if(nvDlgSchutz()){histPush('dlg');return}closeDialog();return}
  if(S.view==='home'&&S.tab==='admin'&&(S.admSub||S.admDir)){if(S.admSub)S.admSub=null;else S.admDir=null;render();scrollTopAll();return}
  if(S.view!=='home'||S.stack.length){doBack();return}
  if(nvZurueck())return;
  if(S.tab!=='dash'){S.tab='dash';S.q='';render();scrollTopAll();return}
  if(ev.state&&ev.state.app&&ev.state.app!=='root'){try{history.back()}catch(e){}}
});
function scrollTopAll(){$$('.main,.content').forEach(function(el){el.scrollTop=0})}
/* Filterreihen (Aufträge, Dokumente): beim Öffnen einer Seite kurz nach rechts antippen, damit sichtbar wird, dass weitere Punkte da sind */
var SEG_KEY='';
function segNudge(){
  var key=S.view+'|'+S.tab+'|'+(S.aview||'')+'|'+(S.asec||'');
  if(key===SEG_KEY)return;SEG_KEY=key;
  requestAnimationFrame(function(){
    $$('#app .seg.filters').forEach(function(el){
      el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');setTimeout(function(){el.classList.remove('pop')},2200);
      if(el.scrollWidth<=el.clientWidth+4)return;
      var x=el.scrollLeft;
      el.scrollTo({left:x+64,behavior:'smooth'});
      setTimeout(function(){el.scrollTo({left:x,behavior:'smooth'})},650);
    });
  });
}
function render(){
  if(!Auth.unlocked){renderLock();return}
  hideAllSugg&&hideAllSugg();
  if(S.view==='rechnung'){S.view='auftrag';S.asec='rech'}
  if(S.view==='auftrag'&&A())return renderAuftrag();
  if(S.view==='einsatz'&&E())return renderEinsatz();
  if(S.view==='kunde'&&rec(S.id))return renderKunde();
  if(S.view==='eu'&&rec(S.id))return renderEU();
  if(S.view==='vorgang'&&rec(S.id))return renderVorgang();
  S.view='home';renderHome();
}
var _render0=render;render=function(){_render0();try{Alarm.render()}catch(e){}try{segNudge()}catch(e){}try{vgBarRender()}catch(e){}};
/* ---------- Eigene Auswahlmenüs (Dropdowns im Servicegang) ----------
   Das native Auswahlfeld bleibt unsichtbar im Formular und löst weiterhin seine Änderung aus. */
var DDM_SEL='select.ddins-sel,select[data-vorlage],select#ledSel';
function ddmLabel(sel){var o=sel.options[sel.selectedIndex];return o&&o.value!==''?o.text:(sel.options[0]?sel.options[0].text:'Bitte wählen')}
function ddmSet(btn,sel){var l=btn&&btn.querySelector('.ddm-lab');if(l)l.textContent=ddmLabel(sel)}
function ddmEnhance(root){
  $$(DDM_SEL,root).forEach(function(sel){
    if(sel.dataset.ddm||!sel.parentNode)return;sel.dataset.ddm='1';
    var wrap=document.createElement('div');wrap.className='ddm';
    sel.parentNode.insertBefore(wrap,sel);wrap.appendChild(sel);
    sel.tabIndex=-1;sel.setAttribute('aria-hidden','true');
    var btn=document.createElement('button');btn.type='button';btn.className='ddm-btn';
    btn.setAttribute('aria-haspopup','listbox');btn.setAttribute('aria-expanded','false');
    if(sel.getAttribute('aria-label'))btn.setAttribute('aria-label',sel.getAttribute('aria-label'));
    btn.innerHTML='<span class="ddm-lab"></span>'+I.chev;
    var menu=document.createElement('div');menu.className='ddm-menu';menu.setAttribute('role','listbox');menu.hidden=true;
    Array.prototype.forEach.call(sel.options,function(o){if(o.value==='')return;var it=document.createElement('button');it.type='button';it.className='ddm-opt';it.setAttribute('role','option');it.dataset.v=o.value;it.textContent=o.text;menu.appendChild(it)});
    wrap.insertBefore(btn,sel);wrap.appendChild(menu);ddmSet(btn,sel);
  });
}
function ddmClose(){$$('.ddm-menu.open').forEach(function(m){m.classList.remove('open');m.hidden=true;var b=m.parentNode.querySelector('.ddm-btn');if(b)b.setAttribute('aria-expanded','false')})}
function ddmOpen(btn){var m=btn.parentNode.querySelector('.ddm-menu');if(!m)return;if(m.classList.contains('open')){ddmClose();return}ddmClose();m.hidden=false;btn.setAttribute('aria-expanded','true');var r=btn.getBoundingClientRect();m.classList.toggle('up',(innerHeight-r.bottom)<300&&r.top>300);requestAnimationFrame(function(){m.classList.add('open')})}
document.addEventListener('click',function(ev){
  var t=ev.target,b=t.closest&&t.closest('.ddm-btn'),o=t.closest&&t.closest('.ddm-opt');
  if(b){ev.preventDefault();ev.stopPropagation();ddmOpen(b);return}
  if(o){ev.preventDefault();ev.stopPropagation();var w=o.closest('.ddm'),sel=w.querySelector('select'),bt=w.querySelector('.ddm-btn');
    sel.value=o.dataset.v;ddmClose();sel.dispatchEvent(new Event('change',{bubbles:true}));ddmSet(bt,sel);return}
  if(!(t.closest&&t.closest('.ddm')))ddmClose();
},true);
document.addEventListener('keydown',function(ev){
  var t=ev.target;
  if(ev.key==='Escape'){var op=document.querySelector('.ddm-menu.open');if(op){var bt=op.parentNode.querySelector('.ddm-btn');ddmClose();if(bt)bt.focus();ev.preventDefault()}return}
  if(t.classList&&t.classList.contains('ddm-btn')&&(ev.key==='ArrowDown'||ev.key==='Enter'||ev.key===' ')){ev.preventDefault();ddmOpen(t);var f=t.parentNode.querySelector('.ddm-opt');if(f)f.focus();return}
  if(t.classList&&t.classList.contains('ddm-opt')){var list=$$('.ddm-opt',t.parentNode),i=list.indexOf(t);
    if(ev.key==='ArrowDown'&&list[i+1]){ev.preventDefault();list[i+1].focus()}
    if(ev.key==='ArrowUp'){ev.preventDefault();(list[i-1]||t.parentNode.parentNode.querySelector('.ddm-btn')).focus()}}
});
(function(){var app=document.getElementById('app');ddmEnhance(document);if(app)new MutationObserver(function(){ddmEnhance(app)}).observe(app,{childList:true,subtree:true})})();
/* Code-Eingaben: Bindestriche kommen von selbst (Gruppen zu 4). z = nur Ziffern, m = höchstens so viele Zeichen (0 = offen) */
var CODE_FELDER={gateIn:{z:false,m:0},updRc:{z:true,m:16},rescIn:{z:true,m:16},rbCode:{z:true,m:16},rcodeIn:{z:true,m:16},mkKey:{z:false,m:20},ghKey:{z:false,m:20},rcCode:{z:false,m:20}};
document.addEventListener('input',function(ev){
  var t=ev.target,cf=t&&t.id&&CODE_FELDER[t.id];if(!cf)return;
  if(!ev.inputType||ev.inputType.indexOf('insert')!==0)return;
  var alt=String(t.value||''),pos=t.selectionStart==null?alt.length:t.selectionStart;
  var rein=function(x){x=x.toUpperCase().replace(cf.z?/[^0-9]/g:/[^A-Z0-9]/g,'');return x};
  var vor=rein(alt.slice(0,pos)).length,v=rein(alt);if(cf.m)v=v.slice(0,cf.m);
  var f=(v.match(/.{1,4}/g)||[]).join('-');
  if(f===alt)return;
  t.value=f;
  var p=vor>=v.length?f.length:vor+Math.floor(vor/4);
  try{t.setSelectionRange(p,p)}catch(e){}
});
/* Benachrichtigung, wenn sich die Gerätenummer ändert (durch Admin oder Abgleich) */
function nummerCheck(){
  try{var _ex=lsGet('servicemappe.devNumExp');if(_ex){lsSet('servicemappe.devNumExp','');toast('Gerätenummer '+_ex+' ist abgelaufen (über '+DEVNUM_TAGE+' Tage kein Abgleich). Unter „Name / Nr. ändern“ eine Nummer neu vergeben.')}}catch(e){}
  var now = (primaryId()===Dev.id()) ? '1' : ((primaryId2()===Dev.id()) ? '2' : '-');
  var was = lsGet('servicemappe.lastNr');
  if(was===null||was===undefined){ try{lsSet('servicemappe.lastNr', now)}catch(e){} return }
  if(String(was)===now) return;
  try{lsSet('servicemappe.lastNr', now)}catch(e){}
  toast(now==='-' ? 'Dieses Gerät hat keine Gerätenummer mehr.' : 'Gerätenummer geändert: jetzt Gerät '+now+'.');
}
var __nr0 = render;
render = function(){ __nr0.apply(this, arguments); try{ nummerCheck() }catch(e){} };
/* Gerätenummern: 1 und 2 können vergeben werden. Gerät 1 zwingt das bisherige Gerät 1 auf 2 (verliert es 2, verliert es die Nummer).
   Gerät 2 auch ohne vergebene Gerät 1 (über den Geräteschlüssel), aber nie, wenn das Gerät selbst 1 ist. Nur fortlaufend, nie an ein Gerät mit schon vergebener Nummer ausser dem Zwang. */
function primarySetForced(n){
  if(!isAdmin())return false;
  var me=Dev.id(), meName=Dev.name(), s=settings();
  var p1=s.primaryDeviceId||'', p2=s.primaryDeviceId2||'';
  if(n===1){
    if(p1 && p1!==me){ s.primaryDeviceId2=p1; s.primaryDeviceName2=s.primaryDeviceName||''; }
    else if(p2===me){ s.primaryDeviceId2=''; s.primaryDeviceName2=''; }
    s.primaryDeviceId=me; s.primaryDeviceName=meName;
    audit('Dieses Gerät als Gerät 1 festgelegt: '+meName);
  }else{
    if(p1===me) return false;
    s.primaryDeviceId2=me; s.primaryDeviceName2=meName;
    audit('Dieses Gerät als Gerät 2 festgelegt: '+meName);
  }
  saveSettings(s);
  return true;
}
function refreshView(){
  var ae=document.activeElement;
  if(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)&&$('#app').contains(ae)){updateSyncBtns();return}
  var keep={};$$('.main,.content').forEach(function(el,i){keep[i]=el.scrollTop});
  render();$$('.main,.content').forEach(function(el,i){if(keep[i])el.scrollTop=keep[i]});
}

function stay(){var keep={};$$('.main,.content').forEach(function(el,i){keep[i]=el.scrollTop});render();$$('.main,.content').forEach(function(el,i){if(keep[i])el.scrollTop=keep[i]})}
/* ---------- Scrollstand beim Neuaufbau halten (ab Version 1.28) ----------
   render() baut bei jeder Änderung die ganze Seite neu auf. Dabei entstehen die Scrollbereiche (.main, .content, Seitenleiste am PC,
   Abschnittsliste im Servicegang) neu und stehen wieder ganz oben: Nach einem Klick, der etwas speichert, sprang die Seite nach oben.
   Jeder Neuaufbau übernimmt jetzt den Scrollstand, solange dieselbe Seite gezeigt wird (gleiche Ansicht, gleicher Datensatz, gleicher
   Bereich; auf schmalen Geräten im Servicegang auch gleicher Abschnitt). Seitenwechsel beginnen wie bisher oben, „Zurück“ kehrt an die
   vorherige Stelle zurück, die Seitenleiste bleibt immer stehen. Welche Seite ein Scrollbereich zeigt, steht an ihm selbst (data-pk). */
var SCR_T=0,SCR_NAV=0;   /* SCR_T: ein neuer Aufbau oder ein bewusstes „nach oben“ bricht ausstehende Nachversuche von scrSet ab; SCR_NAV: Seitenleiste, auch über den Servicegang hinweg */
var SCR_INNER='.pklist,.protlist,.ftlist,.ddbody';   /* Listen mit eigenem Scrollbereich innerhalb einer Seite (Produktauswahl, Protokoll …) */
function pgKey(){return [S.view,S.id||'',S.eid||'',S.view==='home'?S.tab:'',S.view==='auftrag'?S.asec:'',S.view==='home'&&S.tab==='admin'?(S.admSub||''):'',S.view==='einsatz'?(wideSE()?'':'/'+S.section):''].join('|')}
function railKey(){return S.view+'|'+(S.eid||'')}
function scrSnap(){SCR_T++;var o={k:'',m:[],nav:0,rail:0,rk:'',inner:[]};
  $$('.main,.content').forEach(function(el,i){if(!i)o.k=el.dataset.pk||'';o.m.push(el.scrollTop)});
  $$(SCR_INNER).forEach(function(el){o.inner.push(el.scrollTop)});
  var sn=$('.sidenav');if(sn)SCR_NAV=sn.scrollTop;o.nav=SCR_NAV;var rl=$('#rail');if(rl){o.rail=rl.scrollTop;o.rk=rl.dataset.pk||''}
  return o}
function scrStamp(){var k=pgKey();$$('.main,.content').forEach(function(el){el.dataset.pk=k});var rl=$('#rail');if(rl)rl.dataset.pk=railKey()}
/* Ist der neue Inhalt noch nicht so hoch (Teile kommen kurz danach), wird nachgesetzt, solange niemand selbst gescrollt hat */
function scrSet(el,y){if(!el||!(y>0))return;el.scrollTop=y;var got=el.scrollTop,t=SCR_T;if(got>=y-1)return;
  [40,160,450].forEach(function(ms){setTimeout(function(){if(t!==SCR_T||!el.isConnected||Math.abs(el.scrollTop-got)>1||got>=y-1)return;el.scrollTop=y;got=el.scrollTop},ms)})}
/* nurInhalt: nur den Inhalt setzen (für „Zurück“), Seitenleiste und Abschnittsliste bleiben, wo sie gerade sind */
function scrBack(o,nurInhalt){if(!o)return;
  if(o.k&&o.k===pgKey()){$$('.main,.content').forEach(function(el,i){scrSet(el,o.m[i])});
    var inn=$$(SCR_INNER);if(inn.length===o.inner.length)inn.forEach(function(el,i){scrSet(el,o.inner[i])})}
  if(nurInhalt)return;
  scrSet($('.sidenav'),o.nav);
  var rl=$('#rail');if(rl&&o.rk&&o.rk===railKey())scrSet(rl,o.rail)}
function scrHold(f){return function(){var o=scrSnap(),r=f.apply(this,arguments);try{scrBack(o);scrStamp()}catch(e){}return r}}
renderHome=scrHold(renderHome);renderAuftrag=scrHold(renderAuftrag);renderEinsatz=scrHold(renderEinsatz);
renderKunde=scrHold(renderKunde);renderVorgang=scrHold(renderVorgang);renderEU=scrHold(renderEU);
/* Diese bauen nur einen Teil neu oder gehen bewusst nach oben: Kennung nachführen, ausstehende Nachversuche abbrechen */
switchTab=(function(f){return function(){var r=f.apply(this,arguments);SCR_T++;try{scrStamp()}catch(e){}return r}})(switchTab);
renderSection=(function(f){return function(){var r=f.apply(this,arguments);SCR_T++;try{scrStamp()}catch(e){}return r}})(renderSection);
scrollTopAll=(function(f){return function(){SCR_T++;return f.apply(this,arguments)}})(scrollTopAll);
/* ---------- Rahmen: Seitenleiste (Desktop), untere Leiste (Handy), Kopfzeilen ---------- */
var NAVS_ALL=[['dash','Heute','home'],['kal','Kalender','cal'],['alle','Aufträge','clip'],['kunden','Kunden','users'],['rech','Rechnungen','invoice'],['docs','Dokumente','doc'],['mail','Mail und Kontakte','mail'],['spesen','Spesen','receipt'],['zeit','Zeiterfassung','clock'],['katalog','Katalog','box'],['einst','Einstellungen','sliders'],['admin','Admin','key']];
var NAVS=NAVS_ALL;var LEHR_HIDE=['admin','mail','rech'];
function navList(){return NAVS_ALL.filter(function(x){if(x[0]==='admin')return isAdmin();if(isLehrling()&&LEHR_HIDE.indexOf(x[0])>=0)return false;return true})}
var BNAVS=[['dash','Heute','home'],['kal','Kalender','cal'],['alle','Aufträge','clip'],['kunden','Kunden','users'],['mehr','Mehr','grid']];
var TITEL={dash:'Heute',kal:'Kalender',alle:'Aufträge',kunden:'Kunden',rech:'Rechnungen',docs:'Dokumente',mail:'Mail und Kontakte',spesen:'Spesen',zeit:'Zeiterfassung',katalog:'Katalog',einst:'Einstellungen',admin:'Admin',mehr:'Mehr'};
function navAktiv(){if(S.view==='home')return S.tab;if(S.view==='kunde')return 'kunden';return 'alle'}
function navBadges(){
  var d=dashData(),st=settings(),o={};
  if(d.verpasst.length)o.dash={n:d.verpasst.length,red:true};
  var r=d.rech.length+d.ueberfaellig.length;
  if(r)o.rech={n:r,red:d.ueberfaellig.length>0||d.rech.some(function(a){return rechnungAlterTage(a)>=st.tageBisRechnung})};
  if(isAdmin()){var fa=recs('auftrag').filter(fgOffen).length+kAendCount();if(fa)o.admin={n:fa,red:false}}
  var zf=zeFehlendAnzahl();if(zf)o.zeit={n:zf,red:false};
  var vo=vgOffene();if(vo.length)o.alle={n:vo.length,red:vo.some(vgSpaet)};
  return o;
}
function nbHTML(b){return b?'<i class="nb'+(b.red?' red':'')+'">'+b.n+'</i>':''}
function sideNavHTML(bd){
  var act=navAktiv();
  function item(x){return '<button class="snav" data-act="nav" data-t="'+x[0]+'"'+(act===x[0]?' aria-current="page"':'')+'>'+I[x[2]]+'<span>'+x[1]+'</span>'+nbHTML(bd[x[0]])+'</button>'}
  return '<nav class="sidenav" aria-label="Hauptnavigation"><div class="side-brand"><b>'+esc(firmaName())+'</b><span>David’s APP</span></div>'+
    '<button class="btn primary side-new" data-act="new">'+I.plus+'Neu erfassen</button>'+
    '<div class="side-list">'+navList().slice(0,7).map(item).join('')+'<div class="side-sep" aria-hidden="true"></div>'+navList().slice(7).map(item).join('')+'</div>'+
    '<div class="side-foot"><button class="snav" data-act="lock">'+I.lock+'<span>Jetzt sperren</span></button><p class="ver" data-gate>Version '+verLabel()+' · Stand '+APP_STAND+'</p></div></nav>';
}
function bottomNavHTML(bd){
  var act=navAktiv();if(['rech','docs','katalog','einst','mehr'].indexOf(act)>=0)act='mehr';
  return '<nav class="bnav" aria-label="Hauptnavigation">'+BNAVS.map(function(x){var b=x[0]==='mehr'?bd.rech:bd[x[0]];
    return '<button data-act="nav" data-t="'+x[0]+'"'+(act===x[0]?' aria-current="page"':'')+'>'+I[x[2]]+'<span>'+x[1]+'</span>'+nbHTML(b)+'</button>'}).join('')+'</nav>';
}
function topBar(title,sub){
  return '<header class="bar topbar"><div class="title"><b>'+esc(title)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</div><div class="spacer"></div>'+syncBtnHTML()+
    '<button class="btn primary newbtn" data-act="new" aria-label="Neu erfassen">'+I.plus+'<span class="nflabel">Neu</span></button></header>';
}
function subBar(title,sub,right,cls){
  return '<header class="bar casebar'+(cls?' '+cls:'')+'"><button class="back" data-act="back" aria-label="Zurück">'+I.back+'<span class="bl">Zurück</span></button>'+
    '<div class="title"><b>'+title+'</b><span>'+(sub||'')+'</span></div><div class="spacer"></div>'+(right||'')+'</header>';
}
function shellHTML(o){
  var bd=navBadges();
  return '<div class="shell">'+sideNavHTML(bd)+'<div class="shell-main">'+o.bar+(o.sub||'')+'<main class="main">'+o.body+'</main>'+(o.bnav?bottomNavHTML(bd):'')+'</div></div>';
}

/* ---------- Startseite und Hauptbereiche ---------- */
function homeSearchBox(t){return ['dash','alle','kunden','docs'].indexOf(t)>=0?'<label class="search topsearch"><span class="vh">Suchen</span>'+I.search+'<input id="q" type="search" placeholder="'+(t==='docs'?'Dokumente durchsuchen: Kunde, Auftrag, Titel …':t==='dash'?'Kunde, Auftrag oder Funktion suchen':'Kunde, Telefon, Adresse, Auftrag, Gerät, Datum …')+'" value="'+esc(S.q)+'" autocomplete="off"></label>':''}
function renderHome(){
  var t=S.tab;if(!TITEL[t])t=S.tab='dash';
  $('#app').innerHTML=shellHTML({bar:topBar(TITEL[t],t==='dash'?tagLang(todayISO()):''),bnav:true,body:'<div class="page pg-'+t+'">'+homeSearchBox(t)+'<div id="homeBody"></div>'+(t==='dash'?copyrightHTML():'')+'</div>'});
  renderHomeBody();
}
/* Leichter Tab-Wechsel: nur den rechten Teil neu laden, Seitenleiste bleibt stehen (kein Sprung nach oben) */
function switchTab(t){
  if(t==='admin'){S.admSub=null;S.admDir=null}
  if(S.view!=='home'){navTo(t);return}
  if(!TITEL[t])t='dash';
  if(t==='admin'&&!isAdmin())t='dash';
  if(isLehrling()&&LEHR_HIDE.indexOf(t)>=0)t='dash';
  nvMerk(t);S.tab=t;S.delMode=false;S.q='';S.stack=[];
  var sm=$('.shell-main');if(!sm){render();scrollTopAll();return}
  $$('.side-list [data-act="nav"]').forEach(function(x){if(x.dataset.t===t)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
  var bd=navBadges();
  sm.innerHTML=topBar(TITEL[t],t==='dash'?tagLang(todayISO()):'')+'<main class="main"><div class="page pg-'+t+'">'+homeSearchBox(t)+'<div id="homeBody"></div>'+(t==='dash'?copyrightHTML():'')+'</div></main>'+bottomNavHTML(bd);
  renderHomeBody();
  var mn=sm.querySelector('.main');if(mn)mn.scrollTop=0;
}
function renderHomeBody(){
  var el=$('#homeBody');if(!el)return;
  var pg=el.closest('.page');if(pg)pg.classList.toggle('wide',['docs','kal','dash','katalog','einst','admin','mail','spesen','zeit'].indexOf(S.tab)>=0);
  if(S.tab==='admin'&&!isAdmin())S.tab='dash';
  if(isLehrling()&&LEHR_HIDE.indexOf(S.tab)>=0)S.tab='dash';
  if(S.tab==='docs'){var old=$('#docPane');el.innerHTML=docsTabHTML();var np=$('#docPane');
    if(old&&np&&old.dataset.key&&old.dataset.key===S.docSel)np.replaceWith(old);else docPaneRender();return}
  if(S.q.trim()&&['dash','alle','kunden'].indexOf(S.tab)>=0)el.innerHTML=searchHTML(S.q);
  else if(S.tab==='kal')el.innerHTML=calendarHTML();
  else if(S.tab==='rech')el.innerHTML=rechnungenHTML();
  else if(S.tab==='kunden')el.innerHTML=kundenHTML();
  else if(S.tab==='alle')el.innerHTML=alleHTML();
  else if(S.tab==='mehr')el.innerHTML=mehrHTML();
  else if(S.tab==='katalog')el.innerHTML=katalogPageHTML();
  else if(S.tab==='einst')el.innerHTML=einstHTML();
  else if(S.tab==='admin'){el.innerHTML=adminHTML();admUserListRender()}
  else if(S.tab==='mail')el.innerHTML=mailTabHTML();
  else if(S.tab==='kontakte')el.innerHTML=kontakteTabHTML();
  else if(S.tab==='spesen')el.innerHTML=spesenTabHTML();
  else if(S.tab==='zeit')el.innerHTML=zeitTabHTML();
  else el.innerHTML=dashHTML();
}
function einsatzRows(list,cls){return list.map(function(e){return orderRow(auftragOf(e),{e:e,cls:cls})}).join('')}
function orderRow(a,o){
  if(!a)return '';o=o||{};
  var k=kundeOf(a),e=o.e,st=auftragStatus(a),art=e?typName(e.type):ART[auftragArt(a)];
  var when=e?terminLabel(e):'',t1=kTel1(k),tel=t1&&!o.check?'<span class="tel tel-hold" role="button" tabindex="0" data-stop="1" data-tel="'+esc(telHref(t1))+'" title="Antippen zum Anrufen">'+esc(t1)+'</span>':esc(t1);
  var pills='';
  if(o.pill)pills+=o.pill;
  else{var cls=st==='bezahlt'||st==='abgeschlossen'?'ok':(st==='laufend'||st==='verrechnet'?'gold':'');if(st==='verrechnet'&&reUeberfaelligTage(a.rechnung))cls='red';pills+='<span class="pill '+cls+'">'+STATUS_LABEL[st]+'</span>'}
  if(fgOffen(a))pills+='<span class="pill gold">Wartet auf Freigabe</span>';else if(a.freigabe&&a.freigabe.st==='abgelehnt'&&a.status!=='abgeschlossen')pills+='<span class="pill red">Freigabe abgelehnt</span>';
  if(a.archiviert)pills+='<span class="pill">Archiv</span>';
  if(vgRekl(a))pills+='<span class="pill red">Reklamation</span>';
  var b=a.bestellung,bs=b&&b.rows&&b.rows.length&&a.status!=='abgeschlossen'?bestellStatus(b):'';
  return '<button class="orow '+(o.cls||'')+(o.check?' pick':'')+ucCls(a)+'"'+ucStyle(a)+' data-act="'+(o.act||(e?'open-e':'open-a'))+'" data-id="'+esc(e?e.id:a.id)+'"'+(o.check?' aria-pressed="'+!!o.sel+'"':'')+'>'+
    '<span class="who">'+ucChip(a)+esc(kShort(k))+'</span>'+
    '<span class="meta">'+esc(kAddr(k)||'Adresse fehlt')+(tel?' · ':'')+tel+'</span>'+
    '<span class="meta">'+esc(art)+(a.nr?' · '+esc(a.nr):'')+(e?' · '+egBez(e):'')+(bs&&bs!=='geliefert'?' · '+BESTELL_LABEL[bs]:'')+(o.extra?' · '+o.extra:'')+(e?'':auftragZusatz(a))+'</span>'+
    '<span class="side">'+(when?'<span class="when">'+esc(when)+'</span>':'')+pills+'</span></button>';
}
function dashData(){
  var now=Date.now(),t0=new Date();t0.setHours(0,0,0,0);var t1=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+1).getTime(),t2=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+2).getTime();
  var es=recs('einsatz').filter(function(e){var a=auftragOf(e);return a&&!a.archiviert&&e.status!=='erledigt'});
  var verpasst=es.filter(function(e){var t=terminTs(e);return t&&t<now&&!laeuft(e)&&e.status==='geplant'}).sort(function(x,y){return terminTs(x)-terminTs(y)});
  var heute=es.filter(function(e){var t=terminTs(e);return t&&t>=now&&t<t1}).sort(function(x,y){return terminTs(x)-terminTs(y)});
  var morgen=es.filter(function(e){var t=terminTs(e);return t&&t>=t1&&t<t2}).sort(function(x,y){return terminTs(x)-terminTs(y)});
  var bald=es.filter(function(e){var t=terminTs(e);return t&&t>=t2}).sort(function(x,y){return terminTs(x)-terminTs(y)});
  var laufend=es.filter(function(e){return e.status==='laufend'});
  var offen=auftraege().filter(function(a){if(a.status==='abgeschlossen')return false;return !einsaetzeOf(a).some(function(e){return e.status!=='erledigt'})}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
  var rech=auftraege().filter(function(a){return a.status==='abgeschlossen'&&!reVersandt(a.rechnung)&&!reBezahlt(a.rechnung)&&!keineRechnung(a)}).sort(function(x,y){return (x.closedAt||0)-(y.closedAt||0)});
  var zahlung=auftraege().filter(function(a){return a.rechnung&&reVersandt(a.rechnung)&&!reBezahlt(a.rechnung)});
  var ueberfaellig=zahlung.filter(function(a){return reUeberfaelligTage(a.rechnung)>0});
  var erledigt=recs('einsatz').filter(function(e){return e.status==='erledigt'&&auftragOf(e)}).sort(function(x,y){return (y.erledigtAt||0)-(x.erledigtAt||0)}).slice(0,6);
  return {verpasst:verpasst,heute:heute,morgen:morgen,bald:bald,laufend:laufend,offen:offen,rech:rech,zahlung:zahlung,ueberfaellig:ueberfaellig,erledigt:erledigt};
}
function dsec(title,count,inner,cls,empty,extra){
  return '<section class="dsec '+(cls||'')+'"><h2>'+title+' <span class="cnt">'+count+'</span>'+(extra||'')+'</h2>'+(count?inner:'<div class="emptyline">'+(empty||'Nichts offen.')+'</div>')+'</section>';
}
function bestellOffen(){return auftraege().filter(function(a){var b=a.bestellung;return a.status!=='abgeschlossen'&&b&&b.rows&&b.rows.some(function(r){return String(r.text||'').trim()})&&bestellStatus(b)!=='geliefert'})}
/* Admin-Startseite: Terminkonflikte der Mitarbeitenden (Vorschlag nicht eingetragen, Zeit schon belegt) */
function konfliktAdminListe(){return recs('einsatz').filter(function(e){return e.status!=='erledigt'&&!(e.termin&&e.termin.datum)&&!!(e.konflikt&&e.konflikt.datum)&&!!e.zugewiesen&&!!auftragOf(e)}).sort(function(x,y){var a=x.konflikt.datum+' '+(x.konflikt.zeit||''),b=y.konflikt.datum+' '+(y.konflikt.zeit||'');return a<b?-1:a>b?1:0})}
function konfliktAdminZeile(e){var a=auftragOf(e),mu=rec(e.zugewiesen),txt=(mu?mu.name:'Mitarbeitende')+': Vorschlag '+fmtDate(e.konflikt.datum)+' '+(e.konflikt.zeit||'')+' – Zeit hat bereits einen Termin'+(e.konflikt.mit?' ('+e.konflikt.mit+')':'')+'. Wartet, bis eine andere Zeit festgelegt wird.';return orderRow(a,{act:'open-a',extra:esc(txt),pill:'<span class="pill red">Konflikt</span>'})}
function dashHTML(){
  var d=dashData(),st=settings(),spaet=d.rech.filter(function(a){return rechnungAlterTage(a)>=st.tageBisRechnung}).length,bo=bestellOffen(),L='',R='';
  var zeHeute=zeFehlendHeute(),zeFehl=zeMonth(Auth.user.id,curMonat()).fehlend.length;
  L+=vgDueHTML()+standortFrageHTML()+vorschlaegeHTML()+meineTermineHTML()+laufBannerHTML()+konto42HTML();
  if(d.verpasst.length)L+=dsec('Verpasste Termine',d.verpasst.length,einsatzRows(d.verpasst,'red'),'red');
  var kfA=isAdmin()?konfliktAdminListe():[];if(kfA.length)L+=dsec('Terminkonflikte',kfA.length,kfA.map(konfliktAdminZeile).join(''),'red');
  if(d.laufend.length)L+=dsec('Läuft gerade',d.laufend.length,einsatzRows(d.laufend,'gold'));
  L+=dsec('Heute',d.heute.length,einsatzRows(d.heute),'','Heute stehen keine Termine mehr an.');
  var mo=d.morgen.map(function(e){var vb=e.zeit&&e.zeit.ansatz;return orderRow(auftragOf(e),{e:e,pill:'<span class="pill '+(vb?'ok':'gold')+'">'+(vb?'Ansatz gesetzt':'Ansatz offen')+'</span>'})}).join('');
  L+=dsec('Morgen',d.morgen.length,mo,'','Für morgen sind keine Termine geplant.',d.morgen.length?'<button class="btn sm" data-act="plan-morgen">'+I.share+'Plan teilen</button>':'');
  if(d.bald.length)L+=dsec('Nächste Tage',d.bald.length,einsatzRows(d.bald.slice(0,5))+(d.bald.length>5?'<button class="linkbtn" data-act="nav" data-t="kal">Alle '+d.bald.length+' Termine im Kalender</button>':''));
  function todo(lab,n,attrs,red,sub){return '<button class="todo'+(red&&n?' red':'')+'" data-act="todo" '+attrs+'><b>'+n+'</b><span>'+lab+'<small>'+sub+'</small></span>'+I.chevR+'</button>'}
  var vp=vgSort(vgOffene());
  R+=dsec('Pendenzen',vp.length,vp.slice(0,5).map(vgRow).join('')+(vp.length>5?'<button class="linkbtn" data-act="vg-all">Alle '+vp.length+' Pendenzen</button>':''),vp.some(vgSpaet)?'red':'','Keine offenen Rückrufe oder Reklamationen.',vp.length?'':'');
  R+='<section class="dsec"><h2>Im Büro erledigen</h2><div class="todos">'+
    todo('Anfragen ohne Termin',d.offen.length,'data-go="alle" data-st="ohne"',false,'Termin planen oder Servicegang starten')+
    todo('Bestellungen offen',bo.length,'data-go="alle" data-st="bestoffen"',false,'Bestellen und Lieferung prüfen')+
    todo('Rechnungen verschicken',d.rech.length,'data-go="rech"',spaet>0,spaet?spaet+' davon seit mehr als '+st.tageBisRechnung+' Tagen fällig':'Abgeschlossene Aufträge')+
    todo('Zahlungen überfällig',d.ueberfaellig.length,'data-go="rech"',true,'Mahnung prüfen')+'</div></section>';
  R+=dsec('Kürzlich erledigt',d.erledigt.length,d.erledigt.slice(0,4).map(function(e){return orderRow(auftragOf(e),{e:e,pill:'<span class="pill ok">Erledigt '+esc(fmtStamp(e.erledigtAt).split(',')[0])+'</span>'})}).join(''),'','Noch nichts erledigt.');
  return '<div class="dash2"><div>'+L+'</div><div>'+R+'</div></div>';
}
function isoOf(t){if(!t)return '';var d=new Date(t);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())}
function rechnungenHTML(){
  var d=dashData(),st=settings();
  var h='<p class="lead" style="color:var(--ink-2);margin:0 0 16px">Welche Rechnungen noch verschickt werden müssen, auf welche die Zahlung noch aussteht und welche bezahlt sind. Ziel: spätestens '+st.tageBisRechnung+' Tage nach Auftragsabschluss verschicken. Antippen öffnet die Rechnung.</p>';
  var kvo=kvRechOffen();h+=dsec('Kostenvoranschlag ohne Antwort',kvo.length,lpListe('rkv',kvo,function(a){return orderRow(a,{act:'open-a',extra:'Die Antwort bestimmt die Gebühr auf der Rechnung',pill:'<span class="pill gold">KV-Antwort fehlt</span>'})}),'','Keine offenen Antworten.');
  h+=dsec('Noch nicht verschickt',d.rech.length,lpListe('rneu',d.rech,function(a){var age=rechnungAlterTage(a),t=totals(a.rechnung||{}),ex=a.rechnung&&a.rechnung.firstExportAt;
    return orderRow(a,{act:'open-rech',cls:age>=st.tageBisRechnung?'red':'',extra:age<1?'heute abgeschlossen':'abgeschlossen vor '+age+(age===1?' Tag':' Tagen'),pill:'<span class="pill '+(age>=st.tageBisRechnung?'red':'')+'">'+(ex?'PDF erstellt':'Entwurf')+'</span>'+(kvOhneAntwort(a)?'<span class="pill gold">KV-Antwort fehlt</span>':'')+(a.rechnung&&a.rechnung.positionen?'<span class="pill">CHF '+chf(t.total)+'</span>':'')})}),'','Keine Rechnung wartet auf den Versand.');
  var off=d.zahlung.slice().sort(function(x,y){return reFaelligISO(x.rechnung,st)<reFaelligISO(y.rechnung,st)?-1:1});
  h+=dsec('Verschickt, Zahlung offen',off.length,lpListe('roff',off,function(a){var re=a.rechnung,ue=reUeberfaelligTage(re,st);
    return orderRow(a,{act:'open-rech',cls:ue?'red':'',extra:ue?'seit '+ue+(ue===1?' Tag':' Tagen')+' überfällig':'zahlbar bis '+fmtDate(reFaelligISO(re,st)),pill:rePill(re,st)+'<span class="pill">CHF '+chf(totals(re).total)+'</span>'})}),'','Keine offenen Zahlungen.');
  var bez=auftraege().filter(function(a){return reBezahlt(a.rechnung)}).sort(function(x,y){return (y.rechnung.bezahltAt||0)-(x.rechnung.bezahltAt||0)}).slice(0,10);
  h+=dsec('Zuletzt bezahlt',bez.length,bez.map(function(a){return orderRow(a,{act:'open-rech',pill:rePill(a.rechnung,st)+'<span class="pill ok">CHF '+chf(totals(a.rechnung).total)+'</span>'})}).join(''),'','Noch keine Rechnung als bezahlt markiert.');
  return h;
}
/* Offene Erste Übersichten (noch nicht in einen Auftrag umgewandelt). Erscheinen übergreifend unter Aufträge: in der Liste unabhängig von Filtern und in der Suche */
function offeneEU(toks){
  return recs('uebersicht').filter(function(h){
    if(h.convertedTo)return false;
    if(!toks||!toks.length)return true;
    var k=kundeOf(h),art=(EU_ART.filter(function(x){return x[0]===h.art})[0]||[0,''])[1];
    var t=[k?kName(k):'',k?kTelText(k):'',k?kAddr(k):'',k&&k.kundenNr?k.kundenNr:'',String((h.kv&&h.kv.befund)||''),art,'Erste Übersicht'].join(' ').toLowerCase();
    return toks.every(function(w){return suchHat(t,w)});
  }).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
}
/* ---------- Kostenvoranschlag: noch nicht verschickt (oben bei Aufträgen) und ohne Antwort (bei Rechnungen) ---------- */
