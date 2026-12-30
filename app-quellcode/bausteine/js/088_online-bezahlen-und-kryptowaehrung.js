/* ⟪Baustein zahlung226⟫ */
/* ===== 2.26.0: Online bezahlen (Zahlungslink) und Kryptowährung auf Rechnungen und Mahnungen =====
   Der Admin hinterlegt einen Zahlungslink (z. B. von Stripe, PayPal, SumUp, Payrexx) mit Platzhaltern für Betrag und
   Rechnungsnummer und/oder eine Krypto-Adresse. Rechnung und Mahnung zeigen dann je einen QR-Code mit kurzem Text, die
   E-Mail zur Rechnung eine Zeile. Die App kennt keine Tageskurse: Krypto-QR-Codes enthalten keinen Betrag. */
var ZL_KRYPTO=[['BTC','Bitcoin (BTC)','bitcoin'],['ETH','Ethereum (ETH)','ethereum'],['USDC','USD Coin (USDC)',''],['USDT','Tether (USDT)',''],['LTC','Litecoin (LTC)','litecoin'],['SOL','Solana (SOL)','solana'],['X','','']];
function zlConf(st){if(!st){try{st=settings()}catch(e){st={}}}var z=st.zahlOnline||{};
  return {link:String(z.link||'').trim(),label:String(z.label||'').trim(),kArt:String(z.kArt||''),kAdr:String(z.kAdr||'').replace(/\s+/g,''),kNetz:String(z.kNetz||'').trim(),kLabel:String(z.kLabel||'').trim()}}
function zlCcy(){try{return (typeof CURX!=='undefined'&&CURX)||CUR()}catch(e){return 'CHF'}}
function zlLink(z,betrag,nr,ref){if(!z.link||!/^https:\/\//i.test(z.link))return '';var m={betrag:(Math.round((+betrag||0)*100)/100).toFixed(2),waehrung:zlCcy(),rechnung:String(nr||''),referenz:String(ref||nr||'').replace(/\s+/g,'')};
  return z.link.replace(/\{(betrag|waehrung|rechnung|referenz)\}/g,function(x,k){return encodeURIComponent(m[k])})}
function zlKr(z){if(!z.kAdr)return null;var a=ZL_KRYPTO.filter(function(x){return x[0]===z.kArt})[0]||ZL_KRYPTO[ZL_KRYPTO.length-1];return {code:a[0],name:a[1],schema:a[2]}}
function zlKrName(z,EN){var k=zlKr(z);if(!k)return '';return z.kLabel||k.name||(EN?'Cryptocurrency':t_('Kryptowährung'))}
function zlKrUri(z,nr,firma){var k=zlKr(z);if(!k)return '';var adr=z.kAdr;
  if(k.schema==='bitcoin'||k.schema==='litecoin'){var q=[];if(firma)q.push('label='+encodeURIComponent(firma));if(nr)q.push('message='+encodeURIComponent(nr));return k.schema+':'+adr+(q.length?'?'+q.join('&'):'')}
  if(k.schema==='solana')return 'solana:'+adr+(nr?'?message='+encodeURIComponent(nr):'');
  if(k.schema==='ethereum'&&/^0x[0-9a-fA-F]{40}$/.test(adr))return 'ethereum:'+adr;
  return adr}
/* grobe Prüfung der Adresse; nur ein Hinweis, gespeichert wird trotzdem */
function zlAdrHinweis(z){var a=z.kAdr,k=zlKr(z);if(!a||!k)return '';
  if(k.code==='BTC'&&!/^(bc1[02-9ac-hj-np-z]{11,87}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/.test(a))return 'Sieht nicht wie eine Bitcoin-Adresse aus.';
  if(k.code==='ETH'&&!/^0x[0-9a-fA-F]{40}$/.test(a))return 'Sieht nicht wie eine Ethereum-Adresse aus (0x und 40 Zeichen).';
  if(k.code==='LTC'&&!/^(ltc1[02-9ac-hj-np-z]{11,87}|[LM3][1-9A-HJ-NP-Za-km-z]{25,34})$/.test(a))return 'Sieht nicht wie eine Litecoin-Adresse aus.';
  if(k.code==='SOL'&&!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a))return 'Sieht nicht wie eine Solana-Adresse aus.';
  if((k.code==='USDC'||k.code==='USDT')&&!z.kNetz)return 'Bei USDC und USDT unbedingt das Netz angeben (z. B. Ethereum, Polygon, Solana, Tron).';
  return ''}
function zlKurz(u){u=String(u||'').replace(/^https:\/\//i,'');return u.length>64?u.slice(0,61)+'…':u}

/* ---------- PDF: Block über dem QR-Zahlteil ---------- */
function zlQrPdf(w,text,x,yTop,size){var q=qrcode(0,'M');q.addData(text);q.make();var n=q.getModuleCount(),m=size/(n+2),rgb=PDFLib.rgb,ink=rgb(0,0,0);
  w.page.drawRectangle({x:x,y:yTop-size,width:size,height:size,color:rgb(1,1,1)});
  for(var r=0;r<n;r++){var c0=-1;for(var c=0;c<=n;c++){var dk=c<n&&q.isDark(r,c);if(dk&&c0<0)c0=c;
    if(!dk&&c0>=0){w.page.drawRectangle({x:x+(c0+1)*m,y:yTop-(r+2)*m-0.02,width:(c-c0)*m+0.02,height:m+0.04,color:ink});c0=-1}}}}
/* Aufbau: volle Grösse (QR 22 mm) oder knapp (QR 16 mm), damit der QR-Zahlteil auf derselben Seite bleibt */
function zlLayout(w,z,o,b,link,kr,qs,knapp){var EN=w.EN,T=function(de,en){return EN?en:t_(de)},F=w.F,mm=w.mm,cols=(link&&kr)?2:1,gap=7*mm,cw=(w.R-w.L-(cols-1)*gap)/cols,tx=qs+3.5*mm,tw=cw-tx,bT='CHF '+chf(b),B=[],gr=knapp?7.5:8;
  var fit=function(t,f,size){t=w.clean(t);if(f.widthOfTextAtSize(t,size)<=tw)return t;while(t.length>4&&f.widthOfTextAtSize(t+'…',size)>tw)t=t.slice(0,-1);return t+'…'};
  if(link){var L=[[bT+(o.nr?' · '+(o.titel||(EN?'Invoice ':t_('Rechnung ')))+o.nr:''),knapp?8:8.5,'r',w.ink]];if(!knapp)L.push([T('QR-Code scannen oder Link öffnen.','Scan the QR code or open the link.'),gr,'r',w.ink]);
    L.push([fit(link.replace(/^https:\/\//i,''),F.r,7),7,'r',w.grey,link,1]);B.push({qr:link,url:link,head:z.label||T('Online bezahlen','Pay online'),lines:L})}
  if(kr){var as=7,ac=w.clean(z.kAdr);while(as>5.6&&F.r.widthOfTextAtSize(ac,as)>tw)as=Math.round((as-0.2)*10)/10;var L2=[];
    if(z.kNetz)L2.push([T('Netz: ','Network: ')+z.kNetz,gr,'r',w.ink]);L2.push([z.kAdr,as,'r',w.grey]);
    L2.push([T('Gegenwert von {betrag} zum Tageskurs.','Equivalent of {betrag} at the current rate.').replace('{betrag}',bT),gr,'r',w.ink]);
    L2.push([T('Bitte melden Sie uns die Zahlung unter Angabe von {nr}.','Please let us know about your payment, quoting {nr}.').replace('{nr}',o.nr||''),gr,'r',w.ink]);
    B.push({qr:zlKrUri(z,o.nr,(w.st||{}).firma),head:zlKrName(z,EN),lines:L2})}
  var hh=0;B.forEach(function(x){var h=knapp?11.5:13;x.lines.forEach(function(l){l.w=l[5]?[l[0]]:pdfWrap(F[l[2]],w.clean(l[0]),l[1],tw);h+=l.w.length*l[1]*1.3+1.2});x.h=Math.max(qs,h);hh=Math.max(hh,x.h)});
  return {B:B,hh:hh,cw:cw,gap:gap,tx:tx,tw:tw,qs:qs,knapp:knapp}}
function zlZeichnen(w,Lo){var F=w.F,L=w.L,R=w.R,hs=Lo.knapp?9:9.5;w.gap(5);var y0=w.y;w.page.drawLine({start:{x:L,y:y0},end:{x:R,y:y0},thickness:0.4,color:w.rule||w.grey});y0-=7;
  Lo.B.forEach(function(x,i){var x0=L+i*(Lo.cw+Lo.gap),yy=y0-hs+0.5;zlQrPdf(w,x.qr,x0,y0,Lo.qs);if(x.url)w.link(x0,y0-Lo.qs,Lo.qs,Lo.qs,x.url);
    var hl=pdfWrap(F.b,w.clean(x.head),hs,Lo.tw)[0]||'';w.page.drawText(hl,{x:arX(hl,x0+Lo.tx,Lo.tw,F.b,hs),y:yy,size:hs,font:F.b,color:w.ink});yy-=hs+3.5;
    x.lines.forEach(function(l){l.w.forEach(function(t){var f=F[l[2]];w.page.drawText(t,{x:arX(t,x0+Lo.tx,Lo.tw,f,l[1]),y:yy,size:l[1],font:f,color:l[3]});
      if(l[4])w.link(x0+Lo.tx,yy-2,f.widthOfTextAtSize(t,l[1]),l[1]+3,l[4]);yy-=l[1]*1.3});yy-=1.2})});
  w.y=y0-Lo.hh-4}
async function zlPdfBlock(w,o){try{
  var st=w.st||settings(),z=zlConf(st),b=Math.round((+o.betrag||0)*100)/100;if(!(b>0))return;
  var link=zlLink(z,b,o.nr,o.ref),kr=zlKr(z);if(!link&&!kr)return;if(typeof qrcode!=='function')return;var mm=w.mm;
  var voll=zlLayout(w,z,o,b,link,kr,22*mm,false);
  if(o.qrBill){var lim=120*mm+4;   /* der QR-Zahlteil braucht unten 105 mm; er soll nicht wegen dieses Blocks auf eine neue Seite rutschen */
    if(w.y-(voll.hh+16)>=lim){zlZeichnen(w,voll);return}
    var kn=zlLayout(w,z,o,b,link,kr,16*mm,true);if(w.y-(kn.hh+16)>=lim){zlZeichnen(w,kn);return}
    w.addPage(true);zlZeichnen(w,voll);return}
  w.need(voll.hh+18);zlZeichnen(w,voll)}catch(e){console.error('Online bezahlen',e)}}

/* ---------- E-Mail zur Rechnung und Mahnung ---------- */
function zlMailZeilen(a,stf){var z=zlConf();if(!z.link&&!z.kAdr)return [];var re=ensureRechnung(a),st=settings(),t=totals(re),EN=aLang(a)==='en';
  var b=(function(){try{var g=reGeld(a);if(g.hat)return g.zahlbar}catch(e){}return r2((t.total||0)-(re._abzugTotal!=null?re._abzugTotal:(+re.anzahlung||0)))})();
  if(stf){try{var g=mahnGesamt(a,re,t,st,stf,todayISO());b=r2(b+(+g.gebuehr||0)+(+g.zins||0)+(+g.zus||0)+(+g.rund||0))}catch(e){}}
  if(!(b>0))return [];var T=function(de,en){return EN?en:t_(de)},L=[],link=zlLink(z,b,re.nr,re.nr),kr=zlKr(z);
  if(link)L.push((z.label||T('Online bezahlen','Pay online'))+': '+link);
  if(kr){L.push(zlKrName(z,EN)+(z.kNetz?' ('+T('Netz: ','Network: ')+z.kNetz+')':'')+': '+z.kAdr);
    L.push(T('Gegenwert von {betrag} zum Tageskurs.','Equivalent of {betrag} at the current rate.').replace('{betrag}',zlCcy()+' '+chf(b))+' '+T('Bitte melden Sie uns die Zahlung unter Angabe von {nr}.','Please let us know about your payment, quoting {nr}.').replace('{nr}',re.nr||''))}
  return L}
if(typeof rechnungMailText==='function'){var rechnungMailTextV226=rechnungMailText;rechnungMailText=function(a,stf){var txt=rechnungMailTextV226.apply(this,arguments);try{
  var Z=zlMailZeilen(a,stf);if(!Z.length)return txt;var EN=aLang(a)==='en',g=EN?'Kind regards':t_('Freundliche Grüsse'),L=String(txt).split('\n'),i=L.indexOf(g);
  if(i<0)return txt+'\n\n'+Z.join('\n');L.splice.apply(L,[i,0].concat(Z,['']));return L.join('\n')}catch(e){return txt}}}

/* ---------- Admin: Einstellungen unter «MWST, Absender und QR-Zahlteil» ---------- */
function zlSetHTML(){if(!isAdmin())return '';var z=zlConf(),k=zlKr(z),bsp=zlLink(z,123.45,'R-1001','R-1001'),hw=zlAdrHinweis(z);
  var opt='<option value="">– keine –</option>'+ZL_KRYPTO.map(function(x){return '<option value="'+x[0]+'"'+(k&&k.code===x[0]?' selected':'')+'>'+esc(x[1]||'Andere')+'</option>'}).join('');
  return '<div id="zlSet"><h3 class="sub3" style="margin-top:16px">Online bezahlen und Kryptowährung</h3><p class="hint" style="margin:0 0 8px">Freiwillig. Rechnungen und Mahnungen zeigen dann zusätzlich einen QR-Code mit Link bzw. Adresse, die E-Mail zur Rechnung eine Zeile.'+
      qh('Zahlungslink: zum Beispiel ein Link von Stripe, PayPal, SumUp oder Payrexx. Platzhalter im Link werden pro Rechnung ersetzt: {betrag} (z. B. 123.45), {waehrung}, {rechnung} und {referenz}. Kryptowährung: Die App kennt keine Tageskurse; der QR-Code enthält nur die Adresse. Kryptozahlungen zum Kurs am Zahltag verbuchen.')+'</p>'+
    '<div class="grid"><label class="fld wide"><span class="lab">Zahlungslink</span><input data-zl="link" type="url" inputmode="url" autocapitalize="off" spellcheck="false" value="'+esc(z.link)+'" placeholder="https://…/{betrag}"><span class="fhint">Platzhalter: {betrag} {waehrung} {rechnung} {referenz}</span></label>'+
      '<label class="fld"><span class="lab">Bezeichnung (freiwillig)</span><input data-zl="label" maxlength="60" value="'+esc(z.label)+'" placeholder="Online bezahlen"></label></div>'+
    (bsp?'<p class="hint" style="margin:2px 0 8px"><span>Beispiel für eine Rechnung über 123.45:</span> <span class="notr" style="overflow-wrap:anywhere">'+esc(bsp)+'</span></p>':'')+
    '<div class="grid"><label class="fld"><span class="lab">Kryptowährung</span><select data-zl="kArt">'+opt+'</select></label>'+
      '<label class="fld"><span class="lab">Netz (freiwillig)</span><input data-zl="kNetz" maxlength="40" value="'+esc(z.kNetz)+'" placeholder="z. B. Ethereum, Polygon, Tron"></label>'+
      '<label class="fld wide"><span class="lab">Adresse (Wallet)</span><input data-zl="kAdr" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="120" value="'+esc(z.kAdr)+'"></label>'+
      '<label class="fld"><span class="lab">Bezeichnung (freiwillig)</span><input data-zl="kLabel" maxlength="60" value="'+esc(z.kLabel)+'" placeholder="'+esc(k&&k.name||'Kryptowährung')+'"></label></div>'+
    (hw?'<p class="hint" style="margin:2px 0 0;color:var(--warn)">'+esc(hw)+'</p>':'')+'</div>'}
if(typeof adminSettingsHTML==='function'){var adminSettingsHTMLV226=adminSettingsHTML;adminSettingsHTML=function(){var h=adminSettingsHTMLV226.apply(this,arguments);try{
  var e='</div></details>';if(h.slice(-e.length)!==e)return h;return h.slice(0,-e.length)+zlSetHTML()+e}catch(x){return h}}}
function zlSetzen(k,v,el){if(!isAdmin())return;v=String(v==null?'':v).trim();
  if(k==='link'&&v&&!/^https:\/\/[^\s]+$/i.test(v)){toast('Der Zahlungslink muss mit https:// beginnen.');if(el)el.value=zlConf().link;return}
  if(k==='kAdr')v=v.replace(/\s+/g,'');
  var st=settings(),z=Object.assign({},st.zahlOnline||{});z[k]=v;if(k==='kArt'&&!v){z.kAdr='';z.kNetz='';z.kLabel=''}st.zahlOnline=z;
  if(saveSettings(st)===false)return;try{audit('Online bezahlen: Einstellungen geändert')}catch(e){}
  var box=document.getElementById('zlSet');if(box){var d=document.createElement('div');d.innerHTML=zlSetHTML();if(d.firstChild)box.replaceWith(d.firstChild)}
  toast('Gespeichert')}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||!t.dataset.zl)return;zlSetzen(t.dataset.zl,t.value,t)});

