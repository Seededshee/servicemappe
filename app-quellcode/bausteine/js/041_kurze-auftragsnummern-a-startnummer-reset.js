/* ===== 1.66 – Kurze Auftragsnummern A-##### + Startnummer (Admin), Reset bei 99999 ===== */
(function(){
  if(typeof DEFAULT_SETTINGS==='object'&&DEFAULT_SETTINGS&&DEFAULT_SETTINGS.nrStart==null)DEFAULT_SETTINGS.nrStart=1;
})();
var NR_MAX=99999;
function nrPad(n){return 'A-'+('00000'+Math.max(0,n|0)).slice(-5)}
function nrStartWert(){var n=parseInt((settings()||{}).nrStart,10);if(!isFinite(n)||n<1)n=1;if(n>NR_MAX)n=NR_MAX;return n}
function nrUsed(){var used={},max=0;recs('auftrag').forEach(function(a){var m=/^A-(\d{5})$/.exec(String(a&&a.nr||'').trim());if(m){var n=+m[1];used[n]=1;if(n>max)max=n}});return {used:used,max:max}}

/* neue, kurze Nummer: A- und fünf Ziffern; Startnummer als Untergrenze; Reset bei 99999 */
naechsteNr=function(){
  var start=nrStartWert(),u=nrUsed(),n=Math.max(start,u.max+1);
  if(n>NR_MAX){ n=start; while(u.used[n]&&n<=NR_MAX)n++; if(n>NR_MAX||u.used[n]){n=1;while(u.used[n]&&n<=NR_MAX)n++} }
  return nrPad(n);
};

/* Eingabe normalisieren: neu A-#####, Altformat A-JJJJ-NN bleibt erhalten */
normNr=function(v){
  v=String(v||'').trim().toUpperCase();
  if(!v)return '';
  if(/^A-\d{4}-\d+$/.test(v))return v;               /* Altformat unverändert lassen */
  if(/^\d{4}-\d+$/.test(v))return 'A-'+v;            /* JJJJ-NN -> A-JJJJ-NN (Altformat) */
  var m=/^A?-?0*(\d{1,5})$/.exec(v);
  if(m)return nrPad(+m[1]);                           /* z. B. 12 / A12 / A-00012 -> A-00012 */
  return v;
};

/* Admin: Startnummer im Firma-Bereich (nur Admin) */
function nrStartSettingHTML(){
  var s=settings(),nx=naechsteNr();
  return '<h3 class="sub3" style="margin-top:16px">Auftragsnummern</h3>'+
    '<p class="hint" style="margin:0 0 8px">Neue Nummern sind kurz: fünf Ziffern, ohne «A-» (z. B. '+esc(nx)+'). Die Startnummer bestimmt, ab welcher Zahl fortlaufend gezählt wird – bestehende Aufträge bleiben unverändert, und es wird nie eine schon benutzte Nummer vergeben. Nach '+NR_MAX+' beginnt die Zählung wieder von vorne.'+(typeof qh==='function'?qh('Die Startnummer ist eine Untergrenze. Gibt es bereits höhere Nummern, zählt die App ab der höchsten weiter. Höher setzen springt vorwärts; tiefer setzen ändert laufende Nummern nicht.'):'')+'</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Startnummer (ab wann fortlaufend)</span><input data-set="nrStart" type="number" step="1" min="1" max="'+NR_MAX+'" inputmode="numeric" value="'+esc(s.nrStart)+'"><span class="fhint">Nächste Nummer: '+esc(nx)+'</span></label></div>';
}
/* ===== 1.67 – Kostenvoranschlag: Dienstleistung und Produktekauf getrennt (eine KV-Nummer, kein QR-Zahlteil) =====
   Wie bei der Rechnung (1.65) werden Arbeit/Leistungen (Dienstleistung) und Geräte/Material (Produktekauf) getrennt.
   Unterschied zur Rechnung: ein KV wird nicht bezahlt – darum KEIN QR-Zahlteil, EIN Dokument, EINE KV-Nummer,
   zwei klar getrennte Blöcke mit je eigenem Zwischentotal und am Schluss ein geschätztes Gesamttotal.
   pdfCalc bleibt unverändert (Rechnungen sind nicht betroffen). */
function kvIstDienst(p){return mwOf(p)==='leist'}           /* genau wie pdfCalc Leistungen von Geräten/Material trennt */
function kvHatZeile(list){return list.some(function(p){return String(p&&p.text||'').trim()})}
function kvTotLine(w,l,v){var f=w.F.b,vv=w.clean('CHF '+chf(v)),ts=w.FS?w.RS:9.5;w.need(18);
  w.page.drawText(w.clean(l),{x:w.R-260,y:w.y,size:ts,font:f,color:w.ink});
  w.page.drawText(vv,{x:w.R-3-f.widthOfTextAtSize(vv,ts),y:w.y,size:ts,font:f,color:w.price||w.ink});w.y-=15}
/* Ersetzt den einzelnen pdfCalc-Aufruf im KV: trennt, wenn beide Arten vorkommen, sonst wie bisher. */
function kvCostSplit(w,zeilen,st,o){
  o=o||{};var EN=w.EN;
  zeilen=(zeilen||[]).filter(function(p){return String(p&&p.text||'').trim()});
  var dl=zeilen.filter(kvIstDienst),pr=zeilen.filter(function(p){return !kvIstDienst(p)});
  if(!(kvHatZeile(dl)&&kvHatZeile(pr))){var c=snapTotals(zeilen,0,st);pdfCalc(w,c.pos,c.t,o);return}
  var cP=snapTotals(pr,0,st),cD=snapTotals(dl,0,st);
  /* Geräte zuerst (wie in pdfCalc Geräte/Material vor den Leistungen) */
  w.y-=2;   /* 1.71: Zwischenüberschrift nie allein am Seitenende */
  pdfCalc(w,cP.pos,cP.t,{noNote:true,totalLabel:EN?'Subtotal products':t_('Zwischentotal Produkte'),preH:22+(+o.preH||0),pre:function(){if(o.pre)o.pre();kvSub(w,EN?'Products':t_('Produkte'),1);w.gap(6)}});
  w.gap(12);
  pdfCalc(w,cD.pos,cD.t,{noNote:true,info:o.info,totalLabel:EN?'Subtotal services':t_('Zwischentotal Dienstleistungen'),preH:22,pre:function(){kvSub(w,EN?'Services':t_('Dienstleistungen'),1);w.gap(6)},tailPlus:62});
  w.gap(12);
  var ges=r2(cP.t.total+cD.t.total),mw=r2(cP.t.mwstTotal+cD.t.mwstTotal);
  w.need(44);w.page.drawLine({start:{x:w.R-260,y:w.y+11},end:{x:w.R,y:w.y+11},thickness:w.FS?0.6:0.8,color:w.FS?w.steD:w.ink});
  kvTotLine(w,o.totalLabel||(EN?'Total':t_('Total')),ges);w.y-=2;
  if(mwOhneDoc(cP.t)&&mwOhneDoc(cD.t)){if(mwSatzDoc())w.para(mwSatzDoc(),7.8,{color:w.grey,lh:10.5})}
  else w.para(EN?('The total includes VAT of '+mwNoteTailN([cP.t,cD.t],true,mw)+' (products CHF '+chf(cP.t.mwstTotal)+', services CHF '+chf(cD.t.mwstTotal)+'). '+LEIST_NOTE_EN):
    (t_('Im Total enthaltene MWST ')+mwNoteTailN([cP.t,cD.t],false,mw)+t_(' (Produkte CHF ')+chf(cP.t.mwstTotal)+t_(', Dienstleistungen CHF ')+chf(cD.t.mwstTotal)+'). '+LEIST_NOTE),7.8,{color:w.grey,lh:10.5});
}

/* ===== 1.68 – Elegante Kundendokumente =====
   Cardo (Serifen) für Text und Werte, gesperrte Versalien ohne Serifen für Bezeichnungen, feine Linien mit Raute,
   Akzentfarbe nur für den Firmennamen. Alle Preisangaben gleich gross, nicht schwarz (Stahlgrau) und rechtsbündig.
   Nie ein Mitarbeitername auf Kundendokumenten. Der QR-Zahlteil bleibt nach Norm (Helvetica, schwarz).
   Schrift: Cardo © 2002–2011 David J. Perry, SIL Open Font License 1.1 – als Teilmenge eingebettet (eigener Einbetter, kein Zusatzmodul). */
var SM_FONTS=null;
function smFontSpecs(){if(SM_FONTS)return SM_FONTS;try{var el=document.getElementById('smFonts');SM_FONTS=el?JSON.parse(el.textContent):{}}catch(e){SM_FONTS={}}return SM_FONTS}
/* smEmbedFont: embed a WinAnsi-encoded CFF (Type1C) or TrueType font into a pdf-lib document without fontkit.
   spec = {name, cff(base64), names[224], widths[224], bbox[4], ascent, descent, capHeight, italicAngle, flags, stemV} */
function smEmbedFont(doc, spec){
  var P=PDFLib, ctx=doc.context, i;
  var SP={0x20AC:128,0x201A:130,0x0192:131,0x201E:132,0x2026:133,0x2020:134,0x2021:135,0x02C6:136,0x2030:137,0x0160:138,0x2039:139,0x0152:140,0x017D:142,
    0x2018:145,0x2019:146,0x201C:147,0x201D:148,0x2022:149,0x2013:150,0x2014:151,0x02DC:152,0x2122:153,0x0161:154,0x203A:155,0x0153:156,0x017E:158,0x0178:159,
    0x2011:45,0x2010:45,0x2212:45,0x2009:32,0x202F:160,0x2007:32,0x200A:32};
  function code(u){ if((u>=32&&u<=126)||(u>=160&&u<=255)) return u; var c=SP[u]; return c===undefined?63:c; }
  var tt=spec.kind==='tt', bin=atob(tt?spec.font:spec.cff), fb=new Uint8Array(bin.length); for(i=0;i<bin.length;i++) fb[i]=bin.charCodeAt(i);
  var ffRef=ctx.register(tt?ctx.flateStream(fb,{Length1:fb.length}):ctx.flateStream(fb,{Subtype:'Type1C'}));
  var dd={Type:'FontDescriptor',FontName:spec.name,Flags:spec.flags,FontBBox:spec.bbox,ItalicAngle:spec.italicAngle,
    Ascent:spec.ascent,Descent:spec.descent,CapHeight:spec.capHeight,StemV:spec.stemV}; dd[tt?'FontFile2':'FontFile3']=ffRef;
  var descRef=ctx.register(ctx.obj(dd));
  var diff=[32]; for(i=0;i<224;i++) diff.push(spec.names[i]);
  var cm='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<00> <FF>\nendcodespacerange\n';
  var ent=[]; for(i=32;i<256;i++){ if(spec.names[i-32]==='.notdef') continue; var u=i; if(i>=128&&i<160){ u=null; for(var k in SP){ if(SP[k]===i&&+k>=0x152&&+k!==0x2011&&+k!==0x2010&&+k!==0x2212){u=+k;break} } } if(u==null) continue;
    ent.push('<'+(i<16?'0':'')+i.toString(16).toUpperCase()+'> <'+('000'+u.toString(16).toUpperCase()).slice(-4)+'>'); }
  for(i=0;i<ent.length;i+=100){ var ch=ent.slice(i,i+100); cm+=ch.length+' beginbfchar\n'+ch.join('\n')+'\nendbfchar\n'; }
  cm+='endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
  var tuRef=ctx.register(ctx.flateStream(cm));
  var ref=ctx.register(ctx.obj({Type:'Font',Subtype:tt?'TrueType':'Type1',BaseFont:spec.name,FirstChar:32,LastChar:255,Widths:spec.widths,
    Encoding:tt?'WinAnsiEncoding':ctx.obj({Type:'Encoding',BaseEncoding:'WinAnsiEncoding',Differences:diff}),FontDescriptor:descRef,ToUnicode:tuRef}));
  var f=Object.create(P.PDFFont.prototype);
  f.ref=ref; f.name=spec.name.replace(/^[A-Z]{6}\+/,''); f.doc=doc; f.modified=false;
  f.encodeText=function(t){ var h=''; t=String(t); for(var j=0;j<t.length;j++){ var c=code(t.charCodeAt(j)); h+=(c<16?'0':'')+c.toString(16); } return P.PDFHexString.of(h); };
  f.widthOfTextAtSize=function(t,s){ var wsum=0; t=String(t); for(var j=0;j<t.length;j++) wsum+=spec.widths[code(t.charCodeAt(j))-32]||0; return wsum*s/1000; };
  f.heightAtSize=function(s,o){ var d=(o&&o.descender===false)?0:spec.descent; return (spec.ascent-d)*s/1000; };
  f.sizeAtHeight=function(h){ return h*1000/(spec.ascent-spec.descent); };
  f.getCharacterSet=function(){ var a=[]; for(var j=32;j<256;j++) if(spec.names[j-32]!=='.notdef') a.push(j); return a; };
  f.embed=function(){ return Promise.resolve(); };
  return f;
}
function smDia(p,cx,cy,s,col){p.drawSvgPath('M0 '+(-s)+' L'+s+' 0 L0 '+s+' L'+(-s)+' 0 Z',{x:cx,y:cy,color:col,borderWidth:0})}
/* gesperrt über den Zeichenabstand (Tc): Wörter bleiben durchsuchbar */
function smSpaced(p,s,x,y,size,font,color,tc,right){s=String(s);if(typeof DOCLG!=='undefined'&&(/^(ar|fa)$/.test(DOCLG)&&/[\u0600-\u06FF]/.test(s)||DOCLG==='hi'&&/[\u0900-\u097F]/.test(s)||DOCLG==='th'&&/[\u0E00-\u0E7F]/.test(s)))tc=0;var wd=font.widthOfTextAtSize(s,size)+tc*Math.max(0,s.length-1);if(right)x-=wd;
  p.pushOperators(PDFLib.setCharacterSpacing(tc));p.drawText(s,{x:x,y:y,size:size,font:font,color:color});p.pushOperators(PDFLib.setCharacterSpacing(0));return wd}
function smDivider(p,x1,x2,y,col,dcol){var cx=(x1+x2)/2;p.drawLine({start:{x:x1,y:y},end:{x:cx-8,y:y},thickness:0.45,color:col});p.drawLine({start:{x:cx+8,y:y},end:{x:x2,y:y},thickness:0.45,color:col});smDia(p,cx,y,2.5,dcol)}
function smPal(){var rgb=PDFLib.rgb;return {ink:rgb(0.13,0.13,0.14),grey:rgb(0.43,0.44,0.46),steD:rgb(0.34,0.37,0.41),steM:rgb(0.60,0.63,0.67),cha:rgb(0.85,0.59,0.17),gold:rgb(0.055,0.373,0.412),rule:rgb(0.86,0.87,0.88)}}

/* Brief-Dokumente (Rechnung, Mahnung, Kostenvoranschlag, Erste Übersicht, Zahlungsbrief) */
var letterDocV167=letterDoc;
letterDoc=async function(lg,st,mail){
  var w=await letterDocV167(lg,st,mail),fs=smFontSpecs();
  if(!fs||!fs.r||!fs.b||!fs.i)return w;
  var F=w.F,doc=w.doc,mm=w.mm,C=smPal(),SF=1.08,cr,cb,ci;
  try{cr=smEmbedFont(doc,fs.r);cb=smEmbedFont(doc,fs.b);ci=smEmbedFont(doc,fs.i)}catch(e){console.error('Schrift Cardo',e);return w}
  w.FS={r:F.r,b:F.b,i:F.i};F.r=cr;F.b=cb;F.i=ci;
  w.ink=C.ink;w.grey=C.grey;w.steD=C.steD;w.steM=C.steM;w.cha=C.cha;w.goldS=C.gold;w.gold=C.steD;w.price=C.steD;w.rule=C.rule;w.SF=SF;w.RS=10.2;
  w.head=function(p,small){
    if(w.logo){var lh=small?16:20,lw=w.logo.width*(lh/w.logo.height);if(lw>110){lw=110;lh=w.logo.height*(lw/w.logo.width)}p.drawImage(w.logo,{x:w.R-lw,y:w.H-20*mm,width:lw,height:lh})}
    var _fz=w.clean(firmaKopf()),_fs=small?11:14,_fc=small?1.9:2.5,_fm=w.R-w.L-(w.logo?lw+12:0);while(_fs>6.5&&w.FS.b.widthOfTextAtSize(_fz,_fs)+_fc*Math.max(0,_fz.length-1)>_fm){_fs-=0.25;_fc*=0.97}smSpaced(p,firmaKopf(),w.L,w.H-22*mm,_fs,w.FS.b,w.goldS,_fc);
    var pz=w.clean(st.partnerZeile||st.firmaZeile||'');if(pz)p.drawText(pz,{x:w.L,y:w.H-22*mm-(small?12.5:16),size:small?8.8:9.8,font:F.i,color:w.steD});
    smDivider(p,w.L,w.R,w.H-31*mm,w.steM,w.cha)};
  w.text=function(s,x,size,fk,color,right){s=w.clean(s);var f=F[fk||'r'],sz=size*SF;if(right)x-=f.widthOfTextAtSize(s,sz);w.page.drawText(s,{x:x,y:w.y,size:sz,font:f,color:color||w.ink})};
  w.para=function(s,size,o){o=o||{};var f=F[o.font||'r'],x=o.x||w.L,wd=o.w||(w.R-x),sz=size*SF,lh=o.lh||size*1.42;
    String(s==null?'':s).split('\n').forEach(function(par){if(!par.trim()){w.y-=size*0.7;return}
      pdfWrap(f,w.clean(par),sz,wd).forEach(function(l){w.need(lh);w.page.drawText(l,{x:arX(l,x,wd,f,sz),y:w.y,size:sz,font:f,color:o.color||w.ink});w.y-=lh})})};
  w.bar=function(t){w.need(44);w.y-=6;smSpaced(w.page,w.clean(String(t).toUpperCase()),w.L,w.y,7.4,w.FS.b,w.steD,1.5);
    w.page.drawLine({start:{x:w.L,y:w.y-5},end:{x:w.R,y:w.y-5},thickness:0.4,color:w.steM});w.y-=21};
  w.address=function(k){var ax=118*mm,ay=w.H-50*mm,p=w.page,abs=w.clean(st.firma+', '+st.kStrasse+' '+st.kHausnr+', '+st.kPlz+' '+st.kOrt),asz=6.3,amw=w.R-ax,afr=w.FS.r;while(asz>5.2&&afr.widthOfTextAtSize(abs,asz)>amw)asz=Math.round((asz-0.1)*10)/10;
    if(afr.widthOfTextAtSize(abs,asz)>amw){var arest=w.clean(', '+st.kStrasse+' '+st.kHausnr+', '+st.kPlz+' '+st.kOrt),afn=w.clean(st.firma);while(afn.length>4&&afr.widthOfTextAtSize(afn+'...'+arest,asz)>amw)afn=afn.slice(0,-1);abs=afn.replace(/[\s,.&-]+$/,'')+'...'+arest}
    p.drawText(abs,{x:ax,y:ay,size:asz,font:afr,color:w.grey});p.drawLine({start:{x:ax,y:ay-2},end:{x:ax+afr.widthOfTextAtSize(abs,asz),y:ay-2},thickness:0.3,color:w.steM});
    var yy=ay-14.5;adresseZeilen(k).forEach(function(z){p.drawText(w.clean(z),{x:ax,y:yy,size:11.2,font:F.r,color:w.ink});yy-=14});w.y=w.H-98*mm};
  w.footer=function(skip){var n=w.pages.length,fl=w.footLines(),fr=w.FS.r;w.pages.forEach(function(p,i){if(skip&&skip(i,n,p))return;
    p.drawLine({start:{x:w.L,y:18*mm},end:{x:w.R,y:18*mm},thickness:0.35,color:w.steM});
    p.drawText(fl[0],{x:w.L,y:14*mm,size:6.8,font:fr,color:w.grey});p.drawText(fl[1],{x:w.L,y:10.5*mm,size:6.8,font:fr,color:w.grey});
    var pg=w.clean(w.EN?'Page '+(i+1)+' of '+n:t_('Seite ')+(i+1)+t_(' von ')+n);p.drawText(pg,{x:w.R-fr.widthOfTextAtSize(pg,6.8),y:10.5*mm,size:6.8,font:fr,color:w.grey})})};
  /* Bezeichnung in gesperrten Versalien (Spaltenköpfe, Angaben) */
  w.label=function(t,x,y,right,max){var s=w.clean(String(t).toUpperCase()),z=6.4,c=1.1;if(max)while(z>4.6&&w.FS.r.widthOfTextAtSize(s,z)+c*Math.max(0,s.length-1)>max){z-=0.1;c=Math.max(0.2,c-0.06)}return smSpaced(w.page,s,x,y,z,w.FS.r,w.steD,c,right)};
  /* Gruss: Firmenname in Gold, nie ein Mitarbeitername */
  w.sign=function(){var f=firmaKopf(),z=w.clean(f),s=9.6,c=1.5;while(s>6.5&&w.FS.b.widthOfTextAtSize(z,s)+c*Math.max(0,z.length-1)>w.R-w.L){s-=0.25;c*=0.96}w.need(20);smSpaced(w.page,f,w.L,w.y,s,w.FS.b,w.goldS,c);w.y-=14};
  /* Betragszeile: Bezeichnung links, Betrag rechtsbündig, gleich gross wie alle Preise, Stahlgrau */
  w.amount=function(label,value,bold){var f=bold?F.b:F.r,lv=w.clean(label),vv=w.clean(value),br=249-f.widthOfTextAtSize(vv,w.RS),lz=f.widthOfTextAtSize(lv,w.RS)<=br?[lv]:pdfWrap(f,lv,w.RS,br),mz=(lz.length-1)*12.5;w.need(18+mz);
    lz.forEach(function(z,i){w.page.drawText(z,{x:w.R-260,y:w.y-i*12.5,size:w.RS,font:f,color:w.ink})});w.page.drawText(vv,{x:w.R-3-f.widthOfTextAtSize(vv,w.RS),y:w.y,size:w.RS,font:f,color:w.price});w.y-=15.5+mz};
  return w;
};
/* Unterüberschrift im Kostenvoranschlag (Geräte / Installation) */
function kvSub(w,t,need){if(w.FS){w.need(need||124);w.page.drawText(w.clean(t),{x:w.L,y:w.y,size:12,font:w.F.i,color:w.steD});w.y-=16}else w.para(t,10.5,{font:'b'})}

/* Berichte (Gutschrift, Infoblatt, Werkstattrapport und interne Blätter): gleicher Kopf; Serifen nur für Kundendokumente */
var reportDocV167=reportDoc;
reportDoc=async function(lg,opt){
  var o=await reportDocV167(lg),fs=smFontSpecs();opt=opt||{};
  if(!fs||!fs.r||!fs.b||!fs.i)return o;
  var C=smPal(),doc=o.doc,L=o.L,R=o.R,H=o.H,serif=!!opt.serif,sr,sb,si;
  try{sr=smEmbedFont(doc,fs.r);sb=smEmbedFont(doc,fs.b);si=smEmbedFont(doc,fs.i)}catch(e){console.error('Schrift Cardo',e);return o}
  var bR=serif?sr:o.helv,bB=serif?sb:o.helvB,SF=serif?1.08:1;o.ink=C.ink;o.grey=C.grey;o.serif=serif;o.smF={r:sr,b:sb,i:si};o.smC=C;
  o.text=function(s,x,size,bold,color,right){s=o.clean(s);var f=bold?bB:bR,sz=size*SF;if(right)x=x-f.widthOfTextAtSize(s,sz);o.page.drawText(s,{x:x,y:o.y,size:sz,font:f,color:color||C.ink})};
  o.para=function(s,size,opts){opts=opts||{};var f=opts.bold?bB:bR,x=opts.x||L,wd=(opts.w||R-L),sz=size*SF;
    pdfWrap(f,o.clean(s||''),sz,wd).forEach(function(l){o.need(size*1.4);o.page.drawText(l,{x:arX(l,x,wd,f,sz),y:o.y,size:sz,font:f,color:opts.color||C.ink});o.y-=size*1.38})};
  o.rule=function(){o.page.drawLine({start:{x:L,y:o.y},end:{x:R,y:o.y},thickness:0.4,color:C.steM})};
  o.bar=function(t){o.need(30);o.y-=6;smSpaced(o.page,o.clean(String(t).toUpperCase()),L,o.y,7.4,o.helvB,C.steD,1.5);
    o.page.drawLine({start:{x:L,y:o.y-5},end:{x:R,y:o.y-5},thickness:0.4,color:C.steM});o.y-=21};
  o.kv=function(pairs,cols){cols=cols||2;var cw=(R-L)/cols,vs=serif?10.2:9.5,vl=serif?12.6:12;
    for(var i=0;i<pairs.length;i+=cols){o.need(26);var hmax=1;
      for(var j=0;j<cols&&i+j<pairs.length;j++){var p=pairs[i+j],x=L+j*cw;smSpaced(o.page,o.clean(String(p[0]||'').toUpperCase()),x,o.y,6.2,o.helv,C.steD,1);
        var ls=pdfWrap(bR,o.clean(p[1]||'–'),vs,cw-10);ls.forEach(function(l,k){o.page.drawText(l,{x:x,y:o.y-11.5-k*vl,size:vs,font:bR,color:C.ink})});hmax=Math.max(hmax,ls.length)}
      o.y-=14.5+hmax*vl}};
  o.amount=function(label,value,bold){o.need(18);var f=bold?bB:bR,sz=10.2,lv=o.clean(label),vv=o.clean(value);
    o.page.drawText(lv,{x:R-260,y:o.y,size:sz,font:f,color:C.ink});o.page.drawText(vv,{x:R-3-f.widthOfTextAtSize(vv,sz),y:o.y,size:sz,font:f,color:C.steD});o.y-=15.5};
  o.head=function(title,right){
    o.newPage();var st=settings();
    if(o.logo){var lh=22,lw=o.logo.width*(lh/o.logo.height);if(lw>120){lw=120;lh=o.logo.height*(lw/o.logo.width)}o.page.drawImage(o.logo,{x:R-lw,y:H-38,width:lw,height:lh})}
    var _tt=o.clean(String(title||'')),_tw=o.helvB.widthOfTextAtSize(_tt,9.6)+1.8*Math.max(0,_tt.length-1),_nf=grNameFit(o.clean(roh(firmaKopf())),o.helvB,{max:13,min1:9,max2:10,min:6.5,tc:2.3,w:R-_tw-16-L}),_nl=_nf.s*1.25;
    grNameZeichnen(o.page,_nf,L,o.y,o.helvB,C.gold,_nl);smSpaced(o.page,_tt,R,o.y,9.6,o.helvB,C.steD,1.8,true);o.y-=15+(_nf.L.length-1)*_nl;
    if(st.partnerZeile)o.page.drawText(o.clean(roh(st.partnerZeile)),{x:L,y:o.y,size:9.4,font:si,color:C.steD});o.y-=11;
    o.page.drawText(o.clean(roh(st.firmaZeile||'')),{x:L,y:o.y,size:7.2,font:o.helv,color:C.grey});
    if(right){var rr=o.clean(right);o.page.drawText(rr,{x:R-o.helv.widthOfTextAtSize(rr,7.6),y:o.y,size:7.6,font:o.helv,color:C.grey})}o.y-=10;
    smDivider(o.page,L,R,o.y,C.steM,C.cha);o.y-=24};
  return o;
};

/* ===== 1.69 – Firmenname im Text, Teil-Kennungen I/S/V, keine doppelte Bezeichnung, Vorauszahlungs-Hinweis im KV ===== */
/* Firmenname: wie in den Einstellungen erfasst */
var settingsV168=settings;
settings=function(){return settingsV168()};
/* Teil-Kennungen der getrennten Rechnung: -I Installation, -S Musik/Audio, -V TV/Video (sobald ein TV-/Video-Gerät dabei ist).
   Bereits verschickte Rechnungen behalten -D/-P, damit Nachdrucke und Mahnungen zum Original passen. */
var RE_VIDEO=/\b(lg|tv)\b|fernseh|video|beamer|projektor|leinwand/i;
function reVideo(pos){return (pos||[]).some(function(p){return p&&posKat(p)==='p'&&RE_VIDEO.test(String(p.text||'')+' '+String(p.det||''))})}
function reSuffixNeu(re){re=re||{};if(re.teilSuffix&&re.teilSuffix.d)return re.teilSuffix;
  if(Array.isArray(re.versandLog)&&re.versandLog.length)return {d:'-D',p:'-P'};
  return {d:'-I',p:reVideo(re.positionen)?'-V':'-S'}}
var makeDocV168=makeDoc;
makeDoc=function(a,typ,e,opt){
  if(typ==='rechnung'&&a){try{var re=ensureRechnung(a);if(re&&!(re.teilSuffix&&re.teilSuffix.d)){if(reTeilenEin()&&!re.ungeteilt){re.teilSuffix=reSuffixNeu(re);touch(a)}else if(!re.ungeteilt){re.ungeteilt=1;touch(a)}}}catch(x){}}
  return makeDocV168.apply(this,arguments)};
/* Teil-Überschrift ohne Wiederholung: «Installation · Soundbar XY» statt «Installation · Installation Soundbar Xe» */
function teilBetreff(label,b){b=String(b||'').trim();
  var m=b.match(/^(lieferung und installation|lieferung & installation|installation und lieferung|installation|lieferung|reparatur|service|montage|bestellung|delivery and installation|installation and delivery|delivery|repair|order)(?=\s|$|[·:–-])\s*[·:–-]?\s*/i);
  var rest=m?b.slice(m[0].length).trim():b;return rest?label+' · '+rest:label}
/* Kostenvoranschlag, Antwortseite: freundlicher Hinweis zur Vorauszahlung bei «Ausführung» / «Bestellen» (Bestellungen bis CHF 500 auf Rechnung) */
function kvVorausHinweis(snap,art,EN){
  if(art==='bestellung'){try{var tt=snapTotals(snap.zeilen||[],0,snap.settings||settings()).t;if(tt&&tt.total>0&&tt.total<=500)return ''}catch(e){}
    return EN?'Good to know: for orders, a prepayment is customary. We will gladly send you the payment request once you confirm.':t_('Gut zu wissen: Bei Bestellungen ist eine Vorauszahlung üblich. Die Zahlungseinladung senden wir Ihnen gerne nach Ihrer Zusage.')}
  return EN?'Good to know: a prepayment is customary before the work is carried out. We will gladly send you the payment request once you confirm.':t_('Gut zu wissen: Vor der Ausführung ist eine Vorauszahlung üblich. Die Zahlungseinladung senden wir Ihnen gerne nach Ihrer Zusage.')}

/* ===== 1.70 – Nummern ohne «A-», Buchstaben vorne/hinten, Geräteliste Audio/Video =====
   Auftrag: nur die Zahl (z. B. 01042). Dokumente, die kein Auftrag sind, tragen den Buchstaben vorne:
   K Kostenvoranschlag, Ü Erste Übersicht, B Bestellung, G Gutschrift, M Mahnung, T Termin, E Erinnerung, GEZ Gezahlt (Vorauszahlung).
   Hinten steht der Inhalt: I Installation, S Musik/Audio, V TV/Video (V geht vor S; Installation mit Geräten = Geräte-Buchstabe).
   Audio/Video kommt aus der Geräteliste (Katalog, pro Modell einstellbar), sonst aus dem Namen. */
nrPad=function(n){return ('00000'+Math.max(0,n|0)).slice(-5)};
nrUsed=function(){var used={},max=0;recs('auftrag').forEach(function(a){var m=/^(?:A-)?(\d{5})$/.exec(String(a&&a.nr||'').trim());if(m){var n=+m[1];used[n]=1;if(n>max)max=n}});return {used:used,max:max}};
normNr=function(v){
  v=String(v||'').trim().toUpperCase();
  if(!v)return '';
  if(/^A-\d{4}-\d+$/.test(v))return v;                /* Altformat A-JJJJ-NN bleibt */
  if(/^\d{4}-\d+$/.test(v))return 'A-'+v;
  if(/^A-\d{5}$/.test(v))return v;                    /* bestehende Nummern mit A- bleiben unverändert */
  var m=/^(?:A-?)?0*(\d{1,5})$/.exec(v);
  if(m)return nrPad(+m[1]);                            /* z. B. 12 / A7 -> 00012 / 00007 */
  return v;
};
/* --- Geräteliste: Audio oder TV/Video pro Modell --- */
var RE_VIDEO_KAT=/\btv\b|video|fernseh|projektor|beamer|leinwand|dvd/i;
function katIstGeraet(it){if(!it||String(it.id||'').indexOf('et:')===0)return false;var mat=Object.keys(KAT_MAT).map(function(x){return KAT_MAT[x]});return mat.indexOf(it.kat)<0&&it.kat!=='Kabel und Kleinteile'}
function katAVStandard(it){return (RE_VIDEO_KAT.test(String(it.kat||''))||RE_VIDEO.test(String(it.name||'')))?'video':'audio'}
function katAV(it){return (it&&(it.av==='video'||it.av==='audio'))?it.av:katAVStandard(it)}
var AV_IDX=null,AV_IDX_AT=0;
function avIndex(){var now=Date.now();if(AV_IDX&&now-AV_IDX_AT<3000)return AV_IDX;
  AV_IDX=katalog().filter(katIstGeraet).map(function(it){return {n:String(it.name||'').trim().toLowerCase(),av:katAV(it)}}).filter(function(x){return x.n.length>=3}).sort(function(a,b){return b.n.length-a.n.length});
  AV_IDX_AT=now;return AV_IDX}
function avFuerText(t){t=String(t||'').toLowerCase();if(!t.trim())return null;var idx=avIndex();
  for(var i=0;i<idx.length;i++)if(t.indexOf(idx[i].n)>=0)return idx[i].av;
  return RE_VIDEO.test(t)?'video':null}
reVideo=function(pos){return (pos||[]).some(function(p){return p&&posKat(p)==='p'&&avFuerText(String(p.text||'')+' '+String(p.det||''))==='video'})};
/* Katalog (Admin): Art je Gerät wählbar */
var platLineHTMLV169=platLineHTML;
platLineHTML=function(it){var h=platLineHTMLV169(it);if(!katIstGeraet(it))return h;var v=(it.av==='video'||it.av==='audio')?it.av:'',std=katAVStandard(it);
  return h+'<div class="hint ekline">Art <select data-kat="'+it.id+'" data-kf="av" aria-label="Audio oder TV/Video">'+
    '<option value=""'+(v?'':' selected')+'>automatisch ('+(std==='video'?'TV/Video · V':'Audio · S')+')</option>'+
    '<option value="audio"'+(v==='audio'?' selected':'')+'>Audio · S</option><option value="video"'+(v==='video'?' selected':'')+'>TV/Video · V</option></select></div>'};
/* --- Inhalt (Buchstabe hinten) --- */
function inhaltKennung(pos,namen){var v=false,s=false,i=false;
  (pos||[]).forEach(function(p){if(!p||!String(p.text||'').trim())return;if(posKat(p)==='d'){i=true;return}var av=avFuerText(String(p.text||''));if(av==='video')v=true;else if(av==='audio')s=true});
  (namen||[]).forEach(function(n){var av=avFuerText(n);if(av==='video')v=true;else if(av==='audio')s=true});
  return v?'V':(s?'S':(i?'I':''))}
/* Rechnung mit nur einer Art: Buchstabe an die Nummer (gemischt: zwei Teile mit -I und -S/-V); beim ersten Erstellen festgehalten, verschickte bleiben ohne */
function reKennung(re){re=re||{};if(re.kennung!=null)return re.kennung;if(Array.isArray(re.versandLog)&&re.versandLog.length)return '';
  var pos=(re.positionen||[]).filter(function(p){return String(p&&p.text||'').trim()});if(!pos.length)return '';
  var d=pos.some(function(p){return posKat(p)==='d'}),p=pos.some(function(p){return posKat(p)!=='d'});
  if(d&&p)return '';
  if(d)return 'I';
  var k=inhaltKennung(pos,[]);return k==='I'?'':k}
function reNrMitKennung(re){var nr=String(re&&re.nr||''),k=reKennung(re);return (k&&nr&&!new RegExp('-'+k+'$').test(nr))?nr+'-'+k:nr}
/* --- Buchstabe vorne für Dokumente, die kein Auftrag sind --- */
var DOC_PRAEFIX={kv:'K',eu:'Ü',bestellung:'B',gutschrift:'G',mahnung:'M',termin:'T',erinnerung:'E',gez:'GEZ'};
function docNummer(typ,nr,kenn){nr=String(nr||'').trim().replace(/^A-(?=\d{5}$)/,'');if(!nr)return '';var p=DOC_PRAEFIX[typ];return (p?p+'-':'')+nr+(kenn?'-'+kenn:'')}
function auftragKennung(a){try{var pos=(a&&a.rechnung&&a.rechnung.positionen&&a.rechnung.positionen.length)?a.rechnung.positionen:(typeof kvAlle==='function'?kvAlle(a):[]);
  return inhaltKennung(pos,[typeof geraeteText==='function'?geraeteText(a):''])}catch(e){return ''}}
function kvKennung(a){try{return inhaltKennung((typeof kvEntfaellt==='function'&&kvEntfaellt(a))?[]:(typeof kvAlle==='function'?kvAlle(a):[]),[typeof geraeteText==='function'?geraeteText(a):''])}catch(e){return ''}}
/* Schnappschüsse: Nummern festhalten */
var makeDocV169=makeDoc;
makeDoc=function(a,typ,e,opt){
  if(typ==='rechnung'&&a){try{var re0=ensureRechnung(a);if(re0&&re0.kennung==null){re0.kennung=reKennung(re0);touch(a)}}catch(x){}}
  var d=makeDocV169.apply(this,arguments);
  try{if(d&&d.snap&&a){
    if(typ==='kv'||typ==='eu')d.snap.docNr=docNummer(typ,a.nr,inhaltKennung(d.snap.zeilen||[],[d.snap.geraet||'']));
    else if(typ==='gutschrift')d.snap.docNr=docNummer('gutschrift',a.nr,auftragKennung(a));
    else if(typ==='rechnung'&&d.stufe)d.snap.mahnNr=docNummer('mahnung',(a.rechnung&&a.rechnung.nr)||a.nr,reKennung(a.rechnung));
  }}catch(x){}
  return d};

/* ===== 1.71 – Seitenumbruch in Kostenaufstellungen und Rechnungen =====
   Der Summenblock (Nettopreis, MWST, Rundung, Zwischentotal/Total mit MWST-Hinweis) bleibt immer mit der letzten
   Zeile der Tabelle zusammen: reicht der Platz nicht, wandert die letzte Zeile mit auf die nächste Seite
   (dort mit Tabellenkopf). So steht nie eine Total-Zeile allein oben auf einer Seite und nie ein Tabellenkopf ohne Zeilen.
   Zwischenüberschriften (Geräte / Installation) werden erst nach der Platzprüfung gesetzt und bleiben bei ihrer Tabelle.
   Abzüge auf der Rechnung (Anzahlung, Teilrechnungen) und der Restbetrag bleiben beim Total. */
function rechTail(re,snap){re=re||{};var a=+re.anzahlung||0,tl=((snap&&snap.teilrechnungen)||[]).length,
  n=(a>0?((Array.isArray(re.zahlZeilen)&&re.zahlZeilen.length)||1):0)+tl;return n?10+(n+1)*15.5+4:0}
/* 1.71: Rechnungsnummer in Briefen und E-Mails genau wie auf dem Dokument – mit I/S/V; wird die Rechnung in Installation
   und Geräte geteilt, stehen beide Nummern da (gleiche Regel wie reSplitNoetig). Mahnungen bleiben eine einzige Rechnung. */
function reNrListe(a,re){re=re||{};var nr=reNrMitKennung(re),d=false,p=false;
  (re.positionen||[]).forEach(function(x){if(posKat(x)==='d')d=true;else p=true});
  if(!(d&&p)||(+re.anzahlung||0)>0||teilrechnungen(a).length||!teileMitBetrag(re))return [nr];
  var suf=reSuffixNeu(re),base=String(re.nr||'');return [base+suf.d,base+suf.p]}
function reNrWort(a,re,en){var l=reNrListe(a,re);return en?(l.length>1?'invoices '+l.join(' and '):'invoice '+l[0]):(l.length>1?t_('Rechnungen ','k')+l.join(t_(' und ')):t_('Rechnung ','k')+l[0])}

/* ===== 1.72 – Mahnung bei Anzahlung oder Teilrechnungen =====
   Brief und E-Mail der Mahnung nennen den offenen Restbetrag (wie die Mahnung selbst und der QR-Zahlteil), nicht das Total. */
function mahnBetragText(a,re,t,en){re=re||{};var abz=r2((+re.anzahlung||0)+teilSumme(a)),rest=r2(Math.max(0,(+t.total||0)-abz));
  if(abz>e4())return en?'the remaining balance of CHF '+chf(rest):t_('den Restbetrag von CHF ')+chf(rest);
  return 'CHF '+chf(t.total)}

/* ===== 1.73 – Vorauszahlung =====
   Pro Auftrag wählbar: keine, 50 % oder ganzer Betrag (keine Genehmigung nötig). Basis ist der Kostenvoranschlag, sonst der Auftrag.
   Zahlungseinladung Z-… mit QR-Zahlteil, nach Eingang die Bestätigung «Gezahlt» GEZ-…; die Schlussrechnung zieht die Zahlungen ab.
   Bestellungen bis CHF 500 sind auf Rechnung möglich. Kontrolle vor dem Bestellen bzw. Ausführen und beim Erstellen aus der Ersten Übersicht.
   Daten: a.vz={pct:0|50|100,at,von,einladungAt,zahlungen:[{id,chf,datum,at,von}]} */
DOC_PRAEFIX.vz='Z';DOCTYP.vz='Zahlungseinladung';DOCTYP.gez='Gezahlt';
var VZ_GRENZE=500,VZ_FRIST=10,VZ_PASS=null,VZ_EL=null;
function vzOf(a){return (a&&a.vz)||null}
function vzV(a){a.vz=a.vz||{pct:0,zahlungen:[]};if(!Array.isArray(a.vz.zahlungen))a.vz.zahlungen=[];return a.vz}
function vzPct(a){var v=vzOf(a);return v?(+v.pct||0):0}
function vzAktiv(a){return vzPct(a)>0}
function vzKvBasis(a){try{return !!(a&&a.kv&&!kvEntfaellt(a)&&kvAlle(a).length)}catch(e){return false}}
function vzBasis(a){if(vzKvBasis(a))return {t:kvTotals(a),kv:true};
  var re=a&&a.rechnung,pos=(re&&Array.isArray(re.positionen)&&re.positionen.length)?re.positionen:quellZeilen(a);
  return {t:totals({positionen:pos,rabatt:(re&&+re.rabatt)||0}),kv:false}}
function vzBasisTotal(a){return vzBasis(a).t.total||0}
function vzSoll(a){var p=vzPct(a),b=vzBasisTotal(a);if(!(p>0)||!(b>0))return 0;return p>=100?r2(b):vzRund(b*p/100)}
function vzBezahlt(a){var v=vzOf(a);return v?r2((v.zahlungen||[]).reduce(function(s,z){return s+(+z.chf||0)},0)):0}
function vzOffen(a){return Math.max(0,r2(vzSoll(a)-vzBezahlt(a)))}
function vzKennung(a){return vzKvBasis(a)?kvKennung(a):auftragKennung(a)}
function vzNr(a,typ){return docNrVon(a,typ,'nr',docNummer(typ,a&&a.nr,vzKennung(a)))}
function vzAufRechnung(a){return !!a&&a.art==='bestellung'&&vzBasisTotal(a)<=VZ_GRENZE}
function vzRelevant(a){return !!a&&a.kind==='auftrag'&&a.art!=='verkauf'&&(vzAktiv(a)||!!(vzOf(a)&&vzOf(a).zahlungen.length)||a.art==='installation'||a.art==='bestellung'||vzKvBasis(a))}
function vzPctText(p,en){return p>=100?(en?'of the full amount':t_('des gesamten Betrags')):(en?'of '+p+' %':t_('von ')+p+' %')}
function vzBasisLabel(a,en){if(vzKvBasis(a))return (en?'Quotation ':t_('Kostenvoranschlag '))+docNrVon(a,'kv','docNr',docNummer('kv',a.nr,kvKennung(a)));
  return a.art==='bestellung'?(en?'Your order':t_('Ihre Bestellung')):(en?'Order ':t_('Auftrag '))+(a.nr||'')}
function vzZahlLabel(a,z,en,mehr){var nr=a.nr?vzNr(a,'gez'):'';   /* kurz, damit die Zeile neben dem Betrag Platz hat */
  if(mehr||!nr)return (en?'Prepayment of ':t_('Vorauszahlung vom '))+fmtDate(z.datum);return (en?'Prepayment received (':t_('Vorauszahlung erhalten ('))+nr+')'}
function vzPlusTage(iso,n){var d=new Date((iso||todayISO())+'T12:00:00');d.setDate(d.getDate()+n);return isoOf(d.getTime())}
function vzNrSicher(a){if(a&&!a.nr){a.nr=naechsteNr();a.nrAt=Date.now();touch(a,{meta:true});toast('Auftragsnummer '+a.nr+' vergeben')}}
/* Schlussrechnung: eingegangene Vorauszahlungen als Abzug (wie die Zahlungen im Verkauf) */
function vzSyncRe(a){if(!a||a.kind!=='auftrag'||a.art==='verkauf')return;var v=vzOf(a),zs=v?(v.zahlungen||[]):[],re=a.rechnung;
  if(!zs.length){if(re&&re.anzVz&&(!re.status||re.status==='entwurf')){re.anzahlung=0;re.anzahlungAm=null;re.zahlZeilen=[];delete re.anzVz;touch(a)}return}
  re=ensureRechnung(a);if(re.status&&re.status!=='entwurf')return;
  var en=aLang(a)==='en',zz=zs.map(function(z){return {t:vzZahlLabel(a,z,en,zs.length>1),chf:+z.chf||0}}),bez=vzBezahlt(a),last=zs.reduce(function(m,z){return String(z.datum||'')>m?String(z.datum):m},'');
  if(JSON.stringify([bez,last,zz])!==JSON.stringify([+re.anzahlung||0,re.anzahlungAm||'',re.zahlZeilen||[]])||!re.anzVz){re.anzahlung=bez;re.anzahlungAm=last||null;re.zahlZeilen=zz;re.anzVz=true;touch(a)}}
var rechSecHTMLV172=rechSecHTML;rechSecHTML=function(a){try{vzSyncRe(a)}catch(e){}return rechSecHTMLV172.apply(this,arguments)};
var exRechnungBytesV172=exRechnungBytes;exRechnungBytes=function(a){try{vzSyncRe(a)}catch(e){}return exRechnungBytesV172.apply(this,arguments)};
/* Dokumente: Zahlungseinladung (vz) und Bestätigung «Gezahlt» (gez) */
var makeDocV172=makeDoc;
makeDoc=function(a,typ,e,opt){
  if(typ==='vz'||typ==='gez'){var v=vzV(a),en=aLang(a)==='en',b=vzBasis(a),nr=vzNr(a,typ),d={id:newId(),typ:typ,createdAt:Date.now(),einsatzId:null};
    d.title=(typ==='vz'?'Zahlungseinladung ':'Gezahlt ')+nr;
    d.snap={lang:aLang(a),kunde:clone(kundeOf(a)),auftrag:{nr:a.nr||'',art:a.art||''},nr:nr,pct:+v.pct||0,datum:todayISO(),faellig:vzPlusTage(todayISO(),VZ_FRIST),
      basis:{label:vzBasisLabel(a,en),total:b.t.total||0,mwstTotal:b.t.mwstTotal||0,kv:b.kv,hasP:!!b.t.hasP},soll:vzSoll(a),bezahlt:vzBezahlt(a),offen:vzOffen(a),zahlungen:clone(v.zahlungen),qr:null};
    if(typ==='vz')d.snap.qr=vzQr(a,d.snap);
    d.srcAt=docSourceAt(a,d)+1;return d}
  if(typ==='rechnung')try{vzSyncRe(a)}catch(e2){}
  return makeDocV172.apply(this,arguments)};
var docBytesV172=docBytes;
docBytes=async function(d){if(d&&d.typ==='vz')return buildVzPdf(d.snap);if(d&&d.typ==='gez')return buildGezPdf(d.snap);return docBytesV172.apply(this,arguments)};
var docFilenameV172=docFilename;
docFilename=function(a,d,zeit){if(d&&(d.typ==='vz'||d.typ==='gez'))return fnJoin(auftragKey(a),d.typ==='vz'?'ZE':'GEZ',fnD(d.createdAt),zeit?fnT(d.createdAt):'')+'.pdf';return docFilenameV172.apply(this,arguments)};
/* QR-Zahlteil der Vorauszahlung: eigene Referenz (9 + Auftragsnummer), damit sie nicht mit der Schlussrechnung verwechselt wird */
function vzQr(a,s){var st=settings(),q=null;try{q=qrDaten(a,{nr:'9'+String(a.nr||'').replace(/\D/g,''),anzahlung:0},{total:s.offen},st,s.kunde,s.lang)}catch(e){q=null}
  if(!q)return null;q.msg=(s.lang==='en'?'Prepayment ':t_('Vorauszahlung '))+s.nr+(a.nr?(s.lang==='en'?', order ':t_(', Auftrag '))+a.nr:'');return q}
async function buildVzPdf(s){var st=settings(),EN=s.lang==='en',w=await letterDoc(s.lang,st,replyMail(),'zahlung'),L=w.L,k=s.kunde||{},mm=w.mm,p=s.pct,ganz=p>=100,best=s.auftrag.art==='bestellung';
  w.addPage(false);w.address(k);w.text(st.kOrt+', '+datumLang(s.datum,s.lang),L,10);w.gap(26);
  w.para((EN?'Payment request ':t_('Zahlungseinladung '))+s.nr+' · '+(EN?'Prepayment ':t_('Vorauszahlung '))+(ganz?(EN?'(full amount)':t_('(ganzer Betrag)')):p+' %'),11,{font:'b',lh:15});w.gap(10);
  w.para(anredeZeile(k,s.lang)+',',10,{lh:14});w.gap(6);
  var dank=s.basis.kv?(EN?'thank you very much for accepting our '+s.basis.label+'.':t_('herzlichen Dank für Ihre Zusage zum ')+s.basis.label+'.'):(best?(EN?'thank you very much for your order.':t_('herzlichen Dank für Ihre Bestellung.')):(EN?'thank you very much for your order.':t_('herzlichen Dank für Ihren Auftrag.')));
  var bitte=EN?(best?' As usual for orders, we kindly ask you for a prepayment ':' Before we carry out the work, we kindly ask you for a prepayment ')+vzPctText(p,true)+'.':(best?t_(' Wie bei Bestellungen üblich, bitten wir Sie um eine Vorauszahlung '):t_(' Für die Ausführung bitten wir Sie um eine Vorauszahlung '))+vzPctText(p,false)+'.';
  var dann=best?(EN?' As soon as it has been received, we will place your order.':t_(' Sobald sie eingegangen ist, lösen wir Ihre Bestellung aus.')):(s.basis.hasP?(EN?' As soon as it has been received, we will order the devices and arrange the appointment with you.':t_(' Sobald sie eingegangen ist, bestellen wir die Geräte und vereinbaren den Termin mit Ihnen.')):(EN?' As soon as it has been received, we will arrange the appointment with you.':t_(' Sobald sie eingegangen ist, vereinbaren wir den Termin mit Ihnen.')));
  w.para(dank+bitte+dann,10,{lh:14});w.gap(8);
  if(w.FS){w.amount(s.basis.label,'CHF '+chf(s.basis.total));
    if(s.bezahlt>0){w.amount((EN?'Prepayment ':t_('Vorauszahlung '))+(ganz?'':p+' %'),'CHF '+chf(s.soll));w.amount(EN?'Already paid':t_('Bereits bezahlt'),'– CHF '+chf(s.bezahlt));w.amount(EN?'Amount due':t_('Noch offen'),'CHF '+chf(s.offen),true)}
    else w.amount((EN?'Prepayment ':t_('Vorauszahlung '))+(ganz?(EN?'(full amount)':t_('(ganzer Betrag)')):p+' %'),'CHF '+chf(s.soll),true);w.gap(8)}
  else{w.para(s.basis.label+': CHF '+chf(s.basis.total)+' · '+(EN?'Prepayment':t_('Vorauszahlung'))+': CHF '+chf(s.offen),10,{font:'b',lh:14});w.gap(6)}
  w.para(ganz?(EN?'Any additional expenses will be invoiced separately.':t_('Allfällige weitere Aufwände stellen wir Ihnen separat in Rechnung.')):(EN?'We will invoice the remaining amount and any additional expenses with the final invoice.':t_('Den Restbetrag und allfällige weitere Aufwände stellen wir Ihnen mit der Schlussrechnung in Rechnung.')),10,{lh:14});w.gap(6);
  if(typeof zlPdfBlock==='function')await zlPdfBlock(w,{betrag:+s.offen||0,nr:s.nr||'',ref:(s.qr&&s.qr.ref)||s.nr||'',titel:EN?'Payment request ':t_('Zahlungseinladung ')});var qrUnten=!!s.qr&&w.y-150>=120*mm;
  w.para((EN?'Please transfer the amount by '+fmtDate(s.faellig)+'.':t_('Bitte überweisen Sie den Betrag bis zum ')+fmtDate(s.faellig)+'.')+(s.qr?(EN?(qrUnten?' Please use the QR payment part below.':' Please use the QR payment part on the next page.'):(qrUnten?t_(' Bequem zahlen Sie mit dem QR-Zahlteil unten.'):t_(' Bequem zahlen Sie mit dem QR-Zahlteil auf der nächsten Seite.'))):(ibanIst(st.iban)?(EN?' IBAN ':t_(' IBAN '))+QRB.fmtIban(st.iban)+(EN?', reference ':t_(', Vermerk '))+s.nr+'.':(bankText(st)?' '+bankText(st)+(EN?', reference ':t_(', Vermerk '))+s.nr+'.':'')))+(EN?' After receipt of payment you will receive our confirmation «Paid».':t_(' Nach dem Zahlungseingang erhalten Sie von uns die Bestätigung «Gezahlt».')),10,{lh:14,keepNext:smSchlussH(w)});
  w.gap(14);w.text(EN?'Kind regards':t_('Freundliche Grüsse'),L,10);w.gap(w.sign?26:34);if(w.sign)w.sign();else w.text(st.firma,L,10,'b');
  var qrSeite=false;
  if(s.qr){if(!qrUnten||w.y<120*mm){w.addPage(true);qrSeite=true;w.para((EN?'Payment part for payment request ':t_('Zahlteil zur Zahlungseinladung '))+s.nr+' · CHF '+chf(s.offen),9.5,{color:w.grey})}
    await drawQrBill(w.page,(w.FS||w.F).r,(w.FS||w.F).b,w.clean,s.qr)}
  w.footer(function(i,n,pg){if(s.qr&&i===n-1){if(!qrSeite)return true;var f=w.clean(st.firma+' · '+(EN?'Payment request ':t_('Zahlungseinladung '))+s.nr+(EN?' · Page '+(i+1)+' of '+n:t_(' · Seite ')+(i+1)+t_(' von ')+n));pg.drawText(f,{x:L,y:112*mm,size:7,font:(w.FS||w.F).r,color:w.grey});return true}return false});
  w.doc.setTitle((EN?'Payment request ':t_('Zahlungseinladung '))+s.nr);w.doc.setAuthor(st.firma||firmaName());
  return await w.doc.save()}
async function buildGezPdf(s){var st=settings(),EN=s.lang==='en',w=await letterDoc(s.lang,st,replyMail(),'zahlung'),L=w.L,R=w.R,k=s.kunde||{},p=s.pct,ganz=p>=100,best=s.auftrag.art==='bestellung';
  w.addPage(false);w.address(k);w.text(st.kOrt+', '+datumLang(s.datum,s.lang),L,10);w.gap(26);
  var zs=s.zahlungen||[],letzt=zs.reduce(function(m,z){return String(z.datum||'')>m?String(z.datum):m},'');
  /* Stempel «Gezahlt»: feiner Rahmen, gesperrte Versalien, Datum darunter */
  if(w.FS){var sw=128,sh=40,sx=R-sw,sy=w.y-22,wort=EN?'PAID':t_('GEZAHLT'),fs=13,tc=3.2,ww=w.FS.b.widthOfTextAtSize(wort,fs)+tc*(wort.length-1);
    w.page.drawRectangle({x:sx,y:sy,width:sw,height:sh,borderColor:w.steM,borderWidth:0.6});w.page.drawRectangle({x:sx+2.5,y:sy+2.5,width:sw-5,height:sh-5,borderColor:w.steM,borderWidth:0.3});
    smSpaced(w.page,wort,sx+(sw-ww)/2,sy+sh-17,fs,w.FS.b,w.steD,tc);
    var dt=w.clean(fmtDate(letzt||s.datum)),dw=w.F.i.widthOfTextAtSize(dt,8.6);w.page.drawText(dt,{x:sx+(sw-dw)/2,y:sy+8,size:8.6,font:w.F.i,color:w.steD})}
  w.para((EN?'Payment confirmation ':t_('Bestätigung '))+s.nr,11,{font:'b',lh:15,w:R-L-150});
  w.para((EN?'Prepayment ':t_('Vorauszahlung '))+(ganz?(EN?'(full amount)':t_('(ganzer Betrag)')):p+' %')+' · '+s.basis.label,9.5,{color:w.grey,lh:13,w:R-L-150});w.gap(16);
  w.para(anredeZeile(k,s.lang)+',',10,{lh:14});w.gap(6);
  w.para(EN?'thank you very much for your prepayment. We hereby confirm its receipt:':t_('herzlichen Dank für Ihre Vorauszahlung. Wir bestätigen den Eingang:'),10,{lh:14});w.gap(8);
  if(w.FS){zs.forEach(function(z){w.amount((EN?'Received on ':t_('Eingegangen am '))+fmtDate(z.datum),'CHF '+chf(z.chf),zs.length===1)});if(zs.length>1)w.amount(EN?'Total paid':t_('Total gezahlt'),'CHF '+chf(s.bezahlt),true)}
  else w.para((EN?'Paid: CHF ':t_('Gezahlt: CHF '))+chf(s.bezahlt),10,{font:'b',lh:14});
  var mw=(s.basis.total>0&&s.basis.mwstTotal>0)?r2(s.bezahlt/s.basis.total*s.basis.mwstTotal):0;
  if(mw>0){w.gap(2);w.para(s.basis.mix?(EN?'VAT included in the amount (several rates): CHF '+chf(mw)+'.':t_('Im Betrag enthaltene MWST (mehrere Sätze): CHF ')+chf(mw)+'.'):EN?'VAT of '+rateTxt(mwRate(),true)+' % included in the amount: CHF '+chf(mw)+'.':t_('Im Betrag enthaltene MWST ')+rateTxt(mwRate())+t_(' %: CHF ')+chf(mw)+'.',7.8,{color:w.grey,lh:10.5})}
  w.gap(10);
  var rest=s.offen>e4()?(EN?' Still outstanding from the prepayment: CHF '+chf(s.offen)+'.':t_(' Aus der Vorauszahlung noch offen: CHF ')+chf(s.offen)+'.'):'';
  w.para((ganz&&s.offen<e4()?(EN?'The amount has thus been paid in full. Any additional expenses will be invoiced separately.':t_('Damit ist der Betrag vollständig bezahlt. Allfällige weitere Aufwände stellen wir Ihnen separat in Rechnung.')):(EN?'The amount will be credited on the final invoice.':t_('Der Betrag wird mit der Schlussrechnung verrechnet.')))+rest,10,{lh:14});w.gap(6);
  if(s.offen<e4())w.para(best?(EN?'We are now placing your order and will contact you as soon as the goods have arrived.':t_('Wir lösen Ihre Bestellung nun aus und melden uns, sobald die Ware eingetroffen ist.')):(EN?'We will gladly arrange the appointment with you now.':t_('Gerne vereinbaren wir nun den Termin mit Ihnen.')),10,{lh:14,keepNext:smSchlussH(w)});
  w.gap(14);w.text(EN?'Kind regards':t_('Freundliche Grüsse'),L,10);w.gap(w.sign?26:34);if(w.sign)w.sign();else w.text(st.firma,L,10,'b');
  w.footer();w.doc.setTitle((EN?'Payment confirmation ':t_('Bestätigung '))+s.nr);w.doc.setAuthor(st.firma||firmaName());
  return await w.doc.save()}
/* E-Mail zur Zahlungseinladung und zur Bestätigung */
function vzMailSubject(a,kind){var en=aLang(a)==='en';return (kind==='vz'?(en?'Payment request ':t_('Zahlungseinladung ')):(en?'Payment confirmation ':t_('Bestätigung «Gezahlt» ')))+vzNr(a,kind)+(firmaName()?' · '+firmaName():'')}
function vzMailText(a,kind){var en=aLang(a)==='en',k=kundeOf(a),st=settings(),qr=st.iban&&QRB.ibanValid(st.iban),p=vzPct(a),nr=vzNr(a,kind),best=a.art==='bestellung',L=[anredeZeile(k,aLang(a))+',',''];
  if(kind==='vz'){var dank=vzKvBasis(a)?(en?'thank you very much for accepting our '+vzBasisLabel(a,true)+'. ':t_('herzlichen Dank für Ihre Zusage zum ')+vzBasisLabel(a,false)+'. '):(en?'thank you very much for your order. ':(best?t_('herzlichen Dank für Ihre Bestellung. '):t_('herzlichen Dank für Ihren Auftrag. ')));
    L.push(dank+(en?'Please find attached our payment request '+nr+' for the prepayment '+vzPctText(p,true)+' (CHF '+chf(vzOffen(a))+')'+(qr?'; the payment part with QR code is included in the PDF':'')+'.':t_('Im Anhang finden Sie die Zahlungseinladung ')+nr+t_(' für die Vorauszahlung ')+vzPctText(p,false)+t_(' über CHF ')+chf(vzOffen(a))+(qr?t_(', den Zahlteil mit QR-Code finden Sie im PDF'):'')+'.'),'');
    L.push(en?'As soon as the payment has been received, you will receive our confirmation «Paid»'+(best?' and we will place your order.':' and we will arrange the appointment with you.'):t_('Sobald die Zahlung eingegangen ist, erhalten Sie von uns die Bestätigung «Gezahlt»')+(best?t_(' und wir lösen Ihre Bestellung aus.'):t_(' und wir vereinbaren den Termin mit Ihnen.')),'')}
  else{L.push(en?'thank you very much for your prepayment. Please find attached our confirmation '+nr+' for CHF '+chf(vzBezahlt(a))+'.':t_('herzlichen Dank für Ihre Vorauszahlung. Im Anhang finden Sie die Bestätigung ')+nr+t_(' über CHF ')+chf(vzBezahlt(a))+'.','');
    L.push(p>=100&&vzOffen(a)<e4()?(en?'The amount has thus been paid in full.':t_('Damit ist der Betrag vollständig bezahlt.')):(en?'The amount will be credited on the final invoice.':t_('Der Betrag wird mit der Schlussrechnung verrechnet.')),'')}
  L.push(en?'Kind regards':t_('Freundliche Grüsse'),'');L.push.apply(L,mailSignatur());return L.join('\n')}
var mailLogV172=mailLog;mailLog=function(via){var a=mailLogV172.apply(this,arguments);try{if(a&&KVM&&KVM.kind==='vz'){vzV(a).einladungAt=Date.now();logEvent(a,'Zahlungseinladung '+vzNr(a,'vz')+' gesendet');touch(a,{meta:true})}}catch(e){}return a};
/* Oberfläche: Karte in der Auftrags-Übersicht */
function vzCardHTML(a){if(!vzRelevant(a))return '';var v=vzOf(a)||{pct:0,zahlungen:[]},p=+v.pct||0,bt=vzBasisTotal(a),soll=vzSoll(a),bez=vzBezahlt(a),off=vzOffen(a),closed=a.status==='abgeschlossen',zs=v.zahlungen||[];
  var pill=!p?(zs.length?'<span class="pill ok">Bezahlt</span>':(vzAufRechnung(a)?'<span class="pill">Auf Rechnung</span>':'<span class="pill">Keine</span>')):(soll>0&&off<e4()?'<span class="pill ok">Bezahlt</span>':(bez>0?'<span class="pill gold">Teilweise bezahlt</span>':'<span class="pill red">Offen</span>'));
  var h='<div class="card vzcard"><h2>Vorauszahlung '+pill+'</h2><div class="seg">'+[[0,'Keine'],[50,'50 %'],[100,'Ganzer Betrag']].map(function(o){return '<button type="button" data-act="vz-pct" data-v="'+o[0]+'" aria-pressed="'+(p===o[0])+'"'+(closed?' disabled':'')+'>'+o[1]+'</button>'}).join('')+'</div>';
  h+='<p class="fhint" style="margin:6px 0 10px">'+(vzAufRechnung(a)?'Bestellung bis CHF 500: auf Rechnung möglich, keine Vorauszahlung nötig.':'Üblich vor der Ausführung und bei Bestellungen über CHF 500. Keine Genehmigung nötig.')+'</p>';
  if(p>0){h+='<div class="vksum"><div><span>'+esc(vzBasisLabel(a,false))+'</span><b>CHF '+chf(bt)+'</b></div><div class="vktot"><span>Vorauszahlung '+(p>=100?'(ganzer Betrag)':p+' %')+'</span><b>CHF '+chf(soll)+'</b></div>'+
      (bez>0?'<div><span>Eingegangen</span><b>CHF '+chf(bez)+'</b></div>':'')+'<div class="'+(off>0?'vkoff':'')+'"><span>'+(/^(ja|zh)$/.test(uiLang())?'Offener Betrag':'Noch offen')+'</span><b>CHF '+chf(off)+'</b></div></div>';
    if(!(bt>0))h+='<div class="note warn" style="margin-top:10px">Noch kein Betrag: zuerst Kostenvoranschlag oder Positionen erfassen.</div>';
    if(v.einladungAt)h+='<p class="hint" style="margin:8px 0 0">Zahlungseinladung '+esc(vzNr(a,'vz'))+' gesendet am '+esc(fmtStamp(v.einladungAt).split(',')[0])+'.</p>'}
  if(zs.length)h+='<div class="vkpays" style="margin-top:10px">'+zs.map(function(z){return '<div class="vkpay"><div class="vkpay-t"><b>Eingegangen am '+esc(fmtDate(z.datum))+(z.von?' · '+esc(z.von):'')+'</b><span>CHF '+chf(z.chf)+'</span><button type="button" class="chip wegb" data-act="vz-zdel" data-id="'+esc(z.id)+'" aria-label="Zahlung entfernen"'+(closed?' disabled':'')+'>'+I.trash+'</button></div></div>'}).join('')+'</div>';
  var bt2='';
  if(p>0&&off>e4()&&bt>0)bt2+='<button type="button" class="btn primary" data-act="vz-mail">'+I.mail+'Zahlungseinladung senden</button><button type="button" class="btn" data-act="vz-pdf">'+I.pdf+'PDF</button><button type="button" class="btn" data-act="vz-zahlung">'+I.check+'Zahlung eingegangen</button>';
  if(zs.length)bt2+='<button type="button" class="btn'+(p>0&&off>e4()?'':' primary')+'" data-act="vz-gez-mail">'+I.mail+'Bestätigung «Gezahlt» senden</button><button type="button" class="btn" data-act="vz-gez">'+I.pdf+'GEZ</button>';
  if(bt2&&!closed)h+='<div class="actions" style="margin-top:12px">'+bt2+'</div>';
  if(p>=100&&off>e4())h+='<div class="note warn" style="margin-top:10px">Ohne vollständige Zahlung ist der Auftrag ungültig und nicht ausführbar.</div>';
  else if(p>0&&off>e4())h+='<p class="hint" style="margin:10px 0 0">Ausführen bzw. bestellen erst nach Eingang der Vorauszahlung.</p>';
  return h+'</div>'}
function vzZahlDialog(a){var off=vzOffen(a);
  openDialog('<h2>Vorauszahlung eingegangen</h2><p>'+(vzAktiv(a)?'Vereinbart: CHF '+chf(vzSoll(a))+(vzBezahlt(a)>0?', bereits eingegangen: CHF '+chf(vzBezahlt(a)):'')+'.':'Zahlung eintragen.')+' Danach lässt sich die Bestätigung «Gezahlt» senden; die Schlussrechnung zieht den Betrag ab.</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Eingegangen am</span><input id="vzDat" type="date" value="'+esc(todayISO())+'"></label><label class="fld"><span class="lab">Betrag CHF</span><input id="vzChf" type="number" min="0" step="0.05" inputmode="decimal" value="'+(off>0?gFest(off):'')+'"></label>'+gdMitSelect('vzMit')+'</div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="vz-zok">'+I.check+'Eintragen</button></div>',{modal:true})}
function vzKontrolle(a,b,act){var p=vzPct(a),off=vzOffen(a),ganz=p>=100,was=act==='b-status'?'zu bestellen':'auszuführen';VZ_EL=b;
  openDialog('<h2>'+(ganz?'Wurde der gesamte Betrag bezahlt?':'Wurde die Vorauszahlung bezahlt?')+'</h2><p>'+(ganz?'Für diesen Auftrag ist die Vorauszahlung des gesamten Betrags vereinbart. Noch offen: CHF '+chf(off)+'. Ohne vollständige Zahlung ist der Auftrag <b>ungültig und nicht ausführbar</b>.':'Für diesen Auftrag ist eine Vorauszahlung von '+p+' % vereinbart. Noch offen: CHF '+chf(off)+'. Üblich ist, erst nach dem Zahlungseingang '+was+'.')+'</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button>'+(ganz?'':'<button class="btn" data-act="vz-pass">Noch nicht bezahlt – trotzdem weiter</button>')+'<button class="btn primary" data-act="vz-zahlung">Ja, Zahlung eintragen</button></div>',{modal:true})}
function vzFrage(a,tot){
  openDialog('<h2>Vorauszahlung</h2><p>Bestellung über CHF '+chf(tot)+'. Bei Bestellungen über CHF 500 ist eine Vorauszahlung üblich; bis CHF 500 geht es auf Rechnung.</p>'+
    '<div class="foot"><button class="btn" data-act="vz-frage" data-v="0">Keine (auf Rechnung)</button><button class="btn" data-act="vz-frage" data-v="100">Ganzer Betrag</button><button class="btn primary" data-act="vz-frage" data-v="50">50 % Vorauszahlung</button></div>',{modal:true})}
function vzFrage2(a){var p=vzPct(a),ganz=p>=100;
  openDialog('<h2>'+(ganz?'Wurde der gesamte Betrag bezahlt?':'Wurde die Vorauszahlung bereits bezahlt?')+'</h2><p>'+(ganz?'Gesamter Betrag: CHF '+chf(vzSoll(a))+'. Ohne vollständige Zahlung ist der Auftrag ungültig und nicht ausführbar.':'Vorauszahlung '+p+' %: CHF '+chf(vzSoll(a))+'.')+'</p>'+
    '<div class="foot"><button class="btn" data-act="vz-mail">'+I.mail+'Nein, Zahlungseinladung senden</button><button class="btn primary" data-act="vz-zahlung">'+I.check+'Ja, Zahlung eintragen</button></div>',{modal:true})}
function vzSetPct(a,p){var v=vzV(a),alt=+v.pct||0;p=p>=100?100:(p>0?50:0);v.pct=p;v.at=Date.now();v.von=userName();
  if(alt!==p)try{logEvent(a,'Vorauszahlung: '+(p?(p>=100?'ganzer Betrag':p+' %'):'keine'))}catch(e){}touch(a,{now:true});vzSyncRe(a)}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="vz-"]');if(!b||b.disabled||!Auth.unlocked)return;
  var a=A();if(!a||a.kind!=='auftrag')return;var act=b.dataset.act;
  if(act==='vz-pct'){vzSetPct(a,+b.dataset.v||0);closeDialog();vkRefresh();return}
  if(act==='vz-frage'){vzSetPct(a,+b.dataset.v||0);closeDialog();vkRefresh();if(vzAktiv(a))setTimeout(function(){vzFrage2(a)},250);return}
  if(act==='vz-zahlung'){closeDialog();setTimeout(function(){vzZahlDialog(a)},120);return}
  if(act==='vz-zok'){var dt=($('#vzDat')||{}).value||todayISO(),c=betragGenau(Math.max(0,num(($('#vzChf')||{}).value||'')||0));if(!(c>0)){toast('Bitte den Betrag eintragen.');return}if(($('#vzMit')||{}).value==='bar'&&kbHalt(dt,{w:'vzneu',a:a.id,z:'vz'+Date.now().toString(36),c:c,d:dt}))return;
    vzV(a).zahlungen.push({id:'vz'+Date.now().toString(36),chf:c,datum:dt,at:Date.now(),von:userName(),art:($('#vzMit')||{}).value||'bank'});touch(a,{now:true});vzSyncRe(a);
    try{logEvent(a,'Vorauszahlung eingegangen: CHF '+chf(c));audit('Vorauszahlung eingegangen: CHF '+chf(c)+' · '+(a.nr||''))}catch(e){}
    closeDialog();toast('Zahlung CHF '+chf(c)+' eingetragen. Jetzt die Bestätigung «Gezahlt» senden.');vkRefresh();return}
  if(act==='vz-zdel'){var zv=vzV(a).zahlungen.filter(function(z){return z.id===b.dataset.id})[0];if(zv&&zv.art==='bar'&&kbHalt(zv.datum,{w:'vzweg',a:a.id,z:zv.id}))return;confirmDialog('Zahlung entfernen?','Die eingetragene Vorauszahlung wird entfernt; die Schlussrechnung zieht sie nicht mehr ab.','Entfernen',function(){var v=vzV(a);v.zahlungen=v.zahlungen.filter(function(z){return z.id!==b.dataset.id});touch(a,{now:true});vzSyncRe(a);try{logEvent(a,'Vorauszahlung entfernt')}catch(e){}vkRefresh()},true);return}
  if(act==='vz-pdf'||act==='vz-gez'){vzNrSicher(a);closeDialog();docCreate(a,act==='vz-pdf'?'vz':'gez',null,true);return}
  if(act==='vz-mail'||act==='vz-gez-mail'){vzNrSicher(a);closeDialog();docMailDialog(a,act==='vz-mail'?'vz':'gez');return}
  if(act==='vz-pass'){closeDialog();var el=VZ_EL;VZ_EL=null;if(el&&document.contains(el)){VZ_PASS=el;setTimeout(function(){el.click()},60)}return}});
/* Kontrolle vor dem Bestellen bzw. Ausführen (läuft vor dem allgemeinen Klick) */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled||typeof Auth==='undefined'||!Auth.unlocked)return;var act=b.dataset.act;
  if(!(act==='sg-wahl'||act==='add-termin'||(act==='b-status'&&b.dataset.v==='bestellt')))return;if(VZ_PASS===b){VZ_PASS=null;return}VZ_PASS=null;
  var a=(S.view==='auftrag')?A():null;if(!a&&b.dataset.aid)a=rec(b.dataset.aid);if(!a||a.kind!=='auftrag'||!vzAktiv(a)||!(vzSoll(a)>0)||vzOffen(a)<e4())return;
  ev.preventDefault();ev.stopImmediatePropagation();vzKontrolle(a,b,act)},true);
/* Nächster Schritt */
var naechsteSchritteV172=naechsteSchritte;
naechsteSchritte=function(a){var h=naechsteSchritteV172.apply(this,arguments);try{
  if(!a||a.status==='abgeschlossen'||a.art==='verkauf')return h;var leer='<div class="step2"><p>Im Moment ist nichts offen.</p></div>',v=vzOf(a);
  if(vzAktiv(a)&&vzSoll(a)>0&&vzOffen(a)>e4()){var p=vzPct(a),off=vzOffen(a),ges=!!v.einladungAt;
    h='<div class="step2 '+(p>=100?'red':'gold')+'"><p>'+(p>=100?'Vorauszahlung des gesamten Betrags offen (CHF '+chf(off)+'). Ohne vollständige Zahlung ist der Auftrag ungültig und nicht ausführbar.':'Vorauszahlung '+p+' % offen (CHF '+chf(off)+')'+(ges?', Zahlungseinladung gesendet am '+esc(fmtStamp(v.einladungAt).split(',')[0]):'')+'.')+'</p><div class="actions">'+
      (ges?'':'<button class="btn primary" data-act="vz-mail">'+I.mail+'Zahlungseinladung senden</button>')+'<button class="btn'+(ges?' primary':'')+'" data-act="vz-zahlung">'+I.check+'Zahlung eingegangen</button></div></div>'+h.replace(leer,'')}
  else if(!v&&a.kv&&a.kv.antwort==='ausfuehrung'&&(a.art==='installation'||a.art==='bestellung')&&vzBasisTotal(a)>VZ_GRENZE)
    h='<div class="step2 gold"><p>Kostenvoranschlag angenommen. Vorauszahlung vereinbaren?</p><div class="actions"><button class="btn primary" data-act="vz-pct" data-v="50">50 % Vorauszahlung</button><button class="btn" data-act="vz-pct" data-v="0">Keine</button></div></div>'+h.replace(leer,'');
}catch(e){}return h};
/* Erste Übersicht → Auftrag (Bestellung): Vorauszahlung festlegen und fragen, ob schon bezahlt */
var euConvertV172=euConvert;
euConvert=function(h,withKv){var tot=0;try{tot=kvTotals(h).total||0}catch(e){}euConvertV172.apply(this,arguments);
  try{var a=A();if(a&&a.quelleEu===h.id&&!withKv&&a.art==='bestellung'&&tot>VZ_GRENZE)setTimeout(function(){vzFrage(a,tot)},400)}catch(e){}};
(function(){try{var s=document.createElement('style');s.textContent='.vzcard .seg{flex-wrap:wrap}.vzcard .vkpay-t b{flex:1 1 200px}.vzcard .vkpay-t span{font-variant-numeric:tabular-nums}';document.head.appendChild(s)}catch(e){}})();

