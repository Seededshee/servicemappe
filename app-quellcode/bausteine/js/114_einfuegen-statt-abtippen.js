/* ⟪Baustein einfuegen231⟫ */
/* ===== 2.31: Einfügen statt abtippen =====
   1. Neuer Kunde: Text aus WhatsApp, SMS oder E-Mail einfügen, oder die Visitenkarte fotografieren. Die App füllt die Felder aus (adresse231.js); was
      übrig bleibt («Storen klemmt»), kommt als Notiz zum Auftrag. Selten gebrauchte Felder stehen unter «Weitere Angaben».
   2. Eigene Firma: kurzes Fenster statt 19 Felder. Eine alte Rechnung (PDF oder Foto) füllt Name, Adresse, IBAN, Telefon, E-Mail und MWST-Nr. aus;
      der QR-Code auf der Rechnung nennt Name, Adresse und IBAN genau. Gespeichert wird erst nach «Speichern».
   3. Teilen aus anderen Apps (Android, Plugin «Eingang»): Foto oder PDF als Beleg oder zum Auftrag, Text oder Kontakt als neuer Kunde; dazu die
      Kurzwege am App-Symbol. Es geschieht nichts ohne Auswahl. Alles bleibt auf dem Gerät. */
I.paste='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4.5H7A1.5 1.5 0 0 0 5.5 6v13A1.5 1.5 0 0 0 7 20.500h10a1.5 1.5 0 0 0 1.5-1.500V6A1.5 1.5 0 0 0 17 4.500h-2"/><rect x="9" y="3" width="6" height="3.500" rx="1"/><path d="M12 10v6M9.500 13.500 12 16l2.500-2.500"/></svg>';
(function(){var st=document.createElement('style');st.textContent=
  '.efbox{border:1px dashed var(--line-strong);border-radius:12px;padding:12px 14px;margin:0 0 16px;background:var(--surface-2)}.efbox .actions{margin:0}.efbox .hint{margin:8px 0 0}.efbox textarea{width:100%;margin-top:10px}.efbox .bblauf{margin:12px 0 2px}'+
  '.efok{color:var(--ok);font-weight:500}.nkmehr{margin:0 0 6px;border-top:1px solid var(--line)}.nkmehr>summary{cursor:pointer;padding:14px 2px;font-weight:600;color:var(--accent)}.nkmehr>summary small{display:block;font-weight:400;color:var(--ink-2);margin:2px 0 0 18px}'+
  '.fdg{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:0 12px!important;align-items:end}.fdg>.fld{margin:0 0 14px;grid-column:span 6}.fdg>.f4{grid-column:span 4}.fdg>.f3{grid-column:span 3}.fdg>.f2{grid-column:span 2}';
  document.head.appendChild(st)})();
var EF={rest:''};

/* ---------- Formular «Neuer Kunde» ---------- */
function efBoxHTML(){return '<div class="efbox" id="efBox"><div class="actions"><button type="button" class="btn sm" data-act="ef-text">'+I.paste+'Adresse einfügen</button>'+(buLesbar()?'<button type="button" class="btn sm" data-act="ef-foto">'+I.camera+'Visitenkarte</button>':'')+'</div>'+
  '<p class="hint" id="efMsg">Aus WhatsApp, SMS oder E-Mail kopieren und hier einfügen: Die App füllt die Felder aus.</p><textarea id="efTa" rows="3" hidden aria-label="Adresse einfügen" placeholder="Hier einfügen: Adresse, Nachricht oder Signatur"></textarea></div>'}
var kundeFormHTMLV231=kundeFormHTML;
kundeFormHTML=function(k,pfx){var h=kundeFormHTMLV231.apply(this,arguments);if(pfx!=='nk')return h;
  try{var d=document.createElement('div');d.innerHTML=h;var g=d.querySelector('[data-nk="vorname"]'),grid=g&&g.closest('.grid');if(!grid)return efBoxHTML()+h;
    var m=document.createElement('details');m.className='nkmehr';m.innerHTML='<summary>Weitere Angaben<small>Sprache, Festnetz, Kunden-Nr.</small></summary><div class="grid"></div>';var mg=m.querySelector('.grid');
    var fe=d.querySelector('[data-nk="festnetz"]'),nr=d.querySelector('[data-nk="kundenNr"]');[fe,nr].forEach(function(x){var f=x&&x.closest('.fld');if(f)mg.appendChild(f)});
    var sp=d.querySelector('[data-act="sprache"]'),sg=sp&&sp.closest('.grp');if(sg)m.insertBefore(sg,mg);var nl=grid.nextElementSibling;while(nl&&nl.id!=='nkMatch'){var w=nl.nextElementSibling;m.appendChild(nl);nl=w}
    grid.classList.add('fdg');[['vorname','f3'],['nachname','f3'],['plz','f2'],['ort','f4']].forEach(function(x){var e=grid.querySelector('[data-nk="'+x[0]+'"]'),f=e&&e.closest('.fld');if(f)f.classList.add(x[1])});
    var ma=d.querySelector('#nkMatch');if(ma)ma.parentNode.insertBefore(m,ma.nextSibling);else d.appendChild(m);return efBoxHTML()+d.innerHTML}catch(e){console.warn(e);return efBoxHTML()+h}};
/* Felder ausfüllen und melden, was erkannt wurde */
function nkFuellen(o){if(typeof NF==='undefined'||!NF)return;NF.nk=NF.nk||{};['vorname','nachname','firma','strasse','plz','ort','mobil','festnetz','email'].forEach(function(f){if(!o[f])return;var v=String(o[f]);if(f==='mobil'||f==='festnetz'){try{var c=telCheck(v);if(c&&c.ok&&c.fmt)v=c.fmt}catch(e){}}
    NF.nk[f]=v;var i=document.querySelector('#scrim [data-nk="'+f+'"]');if(i){i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}});
  if(o.anrede&&ANREDEN.indexOf(o.anrede)>=0){NF.nk.anrede=o.anrede;[].forEach.call(document.querySelectorAll('#scrim [data-act="anrede"][data-pfx="nk"]'),function(b){b.setAttribute('aria-pressed',String(b.dataset.v===o.anrede))})}
  if(o.festnetz||false){var d=document.querySelector('#scrim .nkmehr');if(d&&!o.mobil)d.open=true}}
function efWas(o){var L=[];if(o.vorname||o.nachname)L.push('Name');if(o.firma)L.push('Firma');if(o.strasse||o.ort)L.push('Adresse');if(o.mobil||o.festnetz)L.push('Telefon');if(o.email)L.push('E-Mail');return L}
function efMelden(t,ok){var m=$('#efMsg');if(!m)return;m.innerHTML=t;m.className='hint'+(ok?' efok':'')}
function efVerarbeiten(t,ohneRest){var o=adrLesen(t),W=efWas(o);if(!W.length){efMelden('Keine Adresse gefunden. Bitte von Hand ausfüllen.');return false}
  nkFuellen(o);EF.rest=ohneRest?'':String(o.rest||'').trim();if(EF.rest.length<8)EF.rest='';
  efMelden('<span>Ausgefüllt. Bitte kurz prüfen.</span>'+(EF.rest&&NF.kind&&['rechnung','assign','kunde-only'].indexOf(NF.kind)<0?' <span>Der übrige Text kommt als Notiz zum Auftrag.</span>':''),true);
  var ta=$('#efTa');if(ta){ta.hidden=true;ta.value=''}return true}
/* Zwischenablage: am Handy über die App-Hülle, sonst über den Browser; geht beides nicht, erscheint ein Feld zum Einfügen */
async function efZwischenablage(){if(capNativ()&&capHat('Eingang')){try{var r=await capRufen('Eingang','zwischenablage');return String(r&&r.text||'')}catch(e){}}
  try{if(navigator.clipboard&&navigator.clipboard.readText)return await navigator.clipboard.readText()}catch(e){}return ''}
/* In der Android-App genügt der Tipp: Steht in der Zwischenablage eine Adresse, sind die Felder ausgefüllt. Sonst öffnet sich ein Feld zum Einfügen von Hand. */
async function efText(){var ta=$('#efTa');if(!ta)return;function auf(){ta.hidden=false;try{ta.focus()}catch(e){}}var app=capNativ()&&capHat('Eingang');if(!app)auf();
  var t=await efZwischenablage();if(!document.body.contains(ta))return;if(t&&t.length<4000&&!ta.value&&efWas(adrLesen(t)).length>=1)return efVerarbeiten(t);if(app)auf()}
function bildWahl(cam,mehr){return new Promise(function(ja){var i=document.createElement('input');i.type='file';i.accept=mehr||'image/*';if(cam)i.setAttribute('capture','environment');i.style.display='none';document.body.appendChild(i);
  i.addEventListener('change',function(){var f=i.files&&i.files[0];i.remove();ja(f||null)});if(cam)Cam.gate(function(){i.click()},function(){i.remove();ja(null)});else i.click()})}
async function textAusBild(f,p){var b=await bbBild(f),R=await ocrFoto(b,p);return ocrZeilen(R).map(function(z){return (z.Z||[]).map(function(x){return x.t}).join(' | ')}).join('\n')}
async function efFoto(){var f=await bildWahl(!isPC());if(!f||!$('#efBox'))return;efMelden('Wird geladen …');$('#efBox').insertAdjacentHTML('beforeend','<div class="bblauf" id="efLauf"><i></i></div>');
  try{var t=await textAusBild(f,function(x){var e=$('#efLauf');if(e)e.firstChild.style.width=Math.max(3,Math.round(x))+'%'});if($('#efBox'))efVerarbeiten(t,true)}catch(e){console.warn('Visitenkarte',e);efMelden('Das Bild konnte nicht gelesen werden.')}
  var l=$('#efLauf');if(l)l.remove()}
/* Der übrige Text wird zur Notiz des neuen Auftrags */
var nfKundeV231=nfKunde;nfKunde=function(){EF.rest='';var r=nfKundeV231.apply(this,arguments),b=document.querySelector('#scrim [data-act="nk-save"]');if(b&&b.textContent==='Neuen Kunden speichern und weiter')b.textContent=NF.kind==='kunde-only'?'Speichern':'Speichern und weiter';return r};
var nfDetailsV231=nfDetails;
nfDetails=function(){var r=nfDetailsV231.apply(this,arguments);try{var t=$('#scrim #nfText');if(t&&EF.rest&&!t.value){t.value=EF.rest;NF.text=EF.rest;EF.rest=''}}catch(e){}return r};
var nfCreateV231=nfCreate;
nfCreate=function(){var rest=EF.rest;EF.rest='';var r=nfCreateV231.apply(this,arguments);try{if(rest&&S.view==='einsatz'){var e=E();if(e){sgNotizSetzen(auftragOf(e),e,rest);renderSection(true)}}}catch(x){console.warn(x)}return r};

/* ---------- Eigene Firma ---------- */
/* Normalsätze, Stand Dezember 2026; im Fenster änderbar */
var LAND_SATZ={CH:8.1,LI:8.1,DE:19,AT:20,FR:20,IT:22,ES:21,PT:23,NL:21,BE:21,LU:17,GB:20,IE:23,SE:25,NO:25,DK:25,FI:25.5,IS:24,PL:23,CZ:21,SK:23,HU:27,RO:21,HR:25,BA:17,RS:20,SI:22,ME:21,MK:18,AL:20,XK:18,GR:24,TR:20,RU:22,UA:20,IR:10,IN:18,CN:13,JP:10,KR:10,TH:7,TW:5,PH:12,ZA:15,NG:7.5,SA:15,AE:5,EG:14,MA:20,DZ:19,TN:19,OM:5,BH:10,JO:16,LB:11,SD:17,MR:16,PS:16,AU:10,MX:16,AR:21,LY:0,HK:0,MO:0,QA:0,KW:0,IQ:0};
var FD=null;
function fdNeu(){var s=settings(),leer=firmaFehlt()==='firma',ad=leer||firmaFehlt()==='adresse',l=landOf(s),r=/-([A-Za-z]{2})(?:-|$)/.exec(navigator.language||''),std;
  /* neue Firma: Land nach dem Gerät vorschlagen */
  r=r?r[1].toUpperCase():'';if(leer&&!s.land&&(!s.telcc||String(s.telcc)==='41')&&r)l=TEL_CC.some(function(x){return x[0]===r})?r:LAND_X;std=LAND_SATZ[l];
  return {land:l,firma:leer?'':s.firma||'',strasse:ad?'':s.kStrasse||'',nr:ad?'':s.kHausnr||'',plz:ad?'':s.kPlz||'',ort:ad?'':s.kOrt||'',telefon:/^\+41 44 000/.test(s.telefon||'')?'':s.telefon||'',mail:s.antwortMail||'',web:s.web||'',iban:s.iban||'',uid:s.uid||'',
    mw:leer&&+s.mwst===8.1?null:+s.mwst>0,satz:leer&&+s.mwst===8.1?(std!=null?std:(l==='CH'||l==='LI'?8.1:'')):(+s.mwst||std||0),ohne:s.mwstHinweis!=null?String(s.mwstHinweis):mwSatzVorschlag(l),msg:'',err:''}}
function fdFeld(k,l,cls,ph,extra){return '<label class="fld '+(cls||'')+'"><span class="lab">'+l+'</span><input data-fd="'+k+'" value="'+esc(FD[k]||'')+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+(extra||'')+' autocomplete="off"></label>'}
function firmaDialog(){if(!isAdmin())return;if(!FD)FD=fdNeu();var loc=uiLang()||'de',dn=null;try{dn=typeof dnRegionObj==='function'?dnRegionObj(loc):new Intl.DisplayNames([loc==='de'?'de-CH':loc],{type:'region'})}catch(e){}
  var L=TEL_CC.map(function(x){var n=x[0];try{if(dn)n=dn.of(x[0])}catch(e){}return [x[0],n]}).sort(function(a,b){return a[1].localeCompare(b[1],loc)}).concat([[LAND_X,landXName(loc)]]);
  openDialog('<h2>Deine Firma</h2><p>So steht der Absender auf allen Dokumenten.</p>'+
    (FD.ein?'<div class="efbox" id="fdBox"><div class="actions"><button type="button" class="btn sm" data-act="fd-alt">'+I.upload+'Alte Rechnung einlesen</button>'+(isPC()||!buLesbar()?'':'<button type="button" class="btn sm" data-act="fd-foto">'+I.camera+'Foto machen</button>')+'</div><p class="hint" id="fdMsg">'+(FD.msg||'Eine eigene Rechnung als PDF oder Foto: Die App übernimmt Name, Adresse und IBAN.')+'</p></div>':'')+
    '<div class="fdg"><label class="fld"><span class="lab">Land</span><select data-fd="land" class="notr">'+L.map(function(x){return '<option value="'+x[0]+'"'+(FD.land===x[0]?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')+'</select></label>'+
    fdFeld('firma','Firma oder dein Name')+fdFeld('strasse','Strasse','f4')+fdFeld('nr','Nr.','f2')+fdFeld('plz','PLZ','f2')+fdFeld('ort','Ort','f4')+fdFeld('telefon','Telefon','f3','',' type="tel" inputmode="tel"')+fdFeld('mail','E-Mail','f3','',' type="email" inputmode="email" autocapitalize="off" spellcheck="false"')+
    fdFeld('iban',(FD.land==='CH'||FD.land==='LI')?'IBAN (für Zahlungen)':'IBAN oder Bankverbindung (für Zahlungen)','','',((FD.land==='CH'||FD.land==='LI')?' autocapitalize="characters"':'')+' spellcheck="false"')+'</div>'+
    '<div class="grp"><span class="lab">Stellst du MWST in Rechnung?</span><div class="seg"><button type="button" data-act="fd-mw" data-v="1" aria-pressed="'+!!FD.mw+'">Ja</button><button type="button" data-act="fd-mw" data-v="0" aria-pressed="'+(FD.mw===false)+'">Nein</button></div></div>'+
    (FD.mw==null?'':FD.mw?'<div class="fdg">'+fdFeld('satz','MWST-Satz (%)','f2','',' inputmode="decimal"')+fdFeld('uid','MWST-Nr. (UID)','f4')+'</div>':'<p class="hint" style="margin:-6px 0 12px">Dann steht auf den Rechnungen keine MWST. Das gilt meist für kleine Firmen; im Zweifel weiss es der Treuhänder.</p><div class="fdg">'+fdFeld('uid','Steuernummer oder UID','f4')+fdFeld('ohne','Satz auf Rechnungen ohne MWST')+'</div><p class="hint" style="margin:-6px 0 12px">Je nach Land Pflicht, zum Beispiel für Kleinunternehmer.</p>')+
    '<p class="err" id="fdErr" role="alert">'+(FD.err||'')+'</p><div class="foot"><button type="button" class="btn" data-act="fd-zu">Später</button><button type="button" class="btn primary" data-act="fd-ok">Speichern</button></div>',{modal:true});FD.err=''}
function fdStand(){[].forEach.call(document.querySelectorAll('#scrim [data-fd]'),function(e){FD[e.dataset.fd]=e.value.trim()});return FD}
function fdSpeichern(){fdStand();if(FD.mw==null){FD.err='Bitte wählen: mit oder ohne MWST?';firmaDialog();var _g=document.querySelector('#scrim [data-act="fd-mw"]'),_m=$('#fdErr');if(_g){var _gr=_g.closest('.grp');if(_m&&_gr)_gr.appendChild(_m);if(_gr)_gr.scrollIntoView({block:'center'})}return}var ib=QRB.clean(FD.iban||''),sa=FD.mw?num(FD.satz):0;
  function nein(f,t){FD.err=t;firmaDialog();var i=document.querySelector('#scrim [data-fd="'+f+'"]'),m=$('#fdErr');if(i){var l=i.closest('.fld');if(m)l.appendChild(m);l.scrollIntoView({block:'center'});i.focus({preventScroll:true})}}
  if(!FD.firma)return nein('firma','Bitte den Namen eintragen.');
  if(!FD.ort)return nein(FD.plz?'ort':'plz','Bitte Strasse, PLZ und Ort eintragen.');
  if(ib&&!QRB.ibanAny(ib)){if(bankFrei(FD.iban,FD.land))ib=String(FD.iban).trim();else return nein('iban','Die IBAN stimmt nicht. Bitte prüfen oder leer lassen.')}
  if(FD.mail&&!validEmail(FD.mail))return nein('mail','Die E-Mail-Adresse ist ungültig.');
  if(FD.mw&&!(sa>0&&sa<50))return nein('satz','Bitte den MWST-Satz eintragen.');
  var s=settings(),alt=landOf(s);
  if(FD.land!==alt){s.land=FD.land;var cc=null,acc=null;TEL_CC.forEach(function(x){if(!cc&&x[0]===FD.land)cc=x[1];if(!acc&&x[0]===alt)acc=x[1]});if(FD.land===LAND_X){if(!s.telcc||s.telcc===acc||String(s.telcc)==='41')s.telcc='x'}else if(cc&&(!s.telcc||s.telcc===acc||s.telcc==='x'))s.telcc=cc}   if(firmaFehlt()==='firma'&&s.firmaZeile===DEFAULT_SETTINGS.firmaZeile)s.firmaZeile='';s.firma=FD.firma;s.kStrasse=FD.strasse;s.kHausnr=FD.nr;s.kPlz=FD.plz;s.kOrt=FD.ort;s.adresse=[[FD.strasse,FD.nr].filter(Boolean).join(' '),[FD.plz,FD.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');s.telefon=FD.telefon;s.antwortMail=FD.mail;if(FD.web)s.web=FD.web;s.iban=ib;s.mwst=sa;s.uid=FD.uid||'';if(!FD.mw)s.mwstHinweis=FD.ohne||'';
  if(s.unterzeichner==='Max Muster'){try{s.unterzeichner=anzeigeName(Auth.user.id,Auth.user.name)||''}catch(e){s.unterzeichner=''}}
  saveSettings(s);settings();try{if(FD.land!==alt)landFolgt(alt,FD.land)}catch(e){}audit('Firmenangaben geändert');FD=null;closeDialog();stay();toast('Gespeichert')}

/* Alte Rechnung lesen: QR-Code (Name, Adresse, IBAN genau), dann Text */
async function fdTexte(f,p){var u8=new Uint8Array(await f.arrayBuffer()),o={T:[],qr:[]},c;
  if(u8[0]===0x25&&u8[1]===0x50){var lib=await PDFV.load(),doc=await lib.getDocument({data:u8.slice()}).promise,n=doc.numPages,S=[1,2,3,n].filter(function(x,i,A){return x<=n&&A.indexOf(x)===i});
    for(var i=0;i<S.length;i++){var pg=await doc.getPage(S[i]),L=bbZeilen((await pg.getTextContent()).items||[]),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(2400/v0.width,3.4)});c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
      try{o.qr=o.qr.concat(await qrCodes(c,function(){return true}))}catch(e){}
      if(L.reduce(function(a,l){return a+l.t.length},0)<40&&buLesbar()&&i<2)L=ocrZeilen(await ocrFoto(c,p));o.T.push(L);c.width=c.height=1}
    try{doc.destroy()}catch(e){}}
  else{var b=await bbBild(f);try{o.qr=await qrCodes(b,function(){return true})}catch(e){}if(buLesbar())o.T.push(ocrZeilen(await ocrFoto(b,p)))}
  return o}
function fdQr(L){var o=null;(L||[]).forEach(function(t){var z=String(t).replace(/\r\n?/g,'\n').split('\n').map(function(x){return x.trim()});if(o)return;
    if(z[0]==='SPC'&&/^02/.test(z[1])){o={iban:z[3],firma:z[5],plz:z[8],ort:z[9],land:z[10]};if(z[4]==='S'){o.strasse=z[6];o.nr=z[7]}else{var m=/^(.*?)\s+(\d+\s?\w?)$/.exec(z[6]||'');o.strasse=m?m[1]:z[6];o.nr=m?m[2]:'';var q=/^(\d{4,5})\s+(.*)$/.exec(z[7]||'');if(q){o.plz=q[1];o.ort=q[2]}}}
    else if(z[0]==='BCD'){o={firma:z[5],iban:z[6]}}});return o}
/* Absender einer Rechnung im Text finden: Blöcke mit PLZ und Ort, bewertet nach Rechtsform, Mail-Domäne, Häufigkeit; der Empfänger steht meist bei «Herr/Frau» oder nach «Rechnung an» */
function fdText(T){var Z=[];T.forEach(function(L){L.forEach(function(l){(l.Z||[{t:l.t}]).forEach(function(z,i){Z.push({t:z.t,x:z.x0||0,y:l.y,s:i})})})});
  var alles=Z.map(function(z){return z.t}).join('\n'),g=adrLesen(alles),land=LAND(),K=[],dom=String(g.email||g.web||'').replace(/^.*@/,'').replace(/^www\./,'').split('.')[0].toLowerCase().replace(/[^a-z0-9]/g,'');
  T.forEach(function(L){L.forEach(function(l,i){(l.Z||[]).forEach(function(z){var p=null;z.t.split(/\s+[\-·|•]\s+|\s*[,;]\s+/).concat([z.t]).some(function(y){var q=alPlzOrt(y.trim(),land);if(q&&q.plz&&q.ort&&q.ort.length<=32){p=q;return true}return false});if(!p)return;
      /* Zeilen darüber in derselben Spalte */
      var B=[z.t];for(var j=i-1;j>=0&&j>i-5&&B.length<4;j--){if(Math.abs(L[j].y-L[j+1].y)>Math.max(38,4*(L[j].h||10)))break;var q=(L[j].Z||[]).filter(function(w){return Math.abs(w.x0-z.x0)<14||Math.abs(w.x0+w.x1-z.x0-z.x1)<60})[0]||(j<3&&(L[j].Z||[]).length===1?L[j].Z[0]:null);if(!q)break;B.unshift(q.t)}
      var a=adrLesen(B.join('\n')),nm=a.firma||[a.vorname,a.nachname].filter(Boolean).join(' '),pl=nm.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').normalize('NFD').replace(/[^a-z0-9]/g,''),pk=0,vor=L.slice(Math.max(0,i-7),i).map(function(x){return x.t}).join(' ');
      if(!nm&&!a.strasse)return;if(a.firma)pk+=3;if(a.anrede&&a.anrede!=='Firma')pk-=3;if(dom.length>3&&pl&&(pl.indexOf(dom)>=0||dom.indexOf(pl.slice(0,8))>=0))pk+=4;if(a.strasse)pk+=1;if(nm)pk+=1;
      pk+=Math.min(3,(alles.split(p.plz+' ').length-2)*1.5);if(!K.length&&i<8)pk+=2;if(/@|www\.|\btel|\bphone|telefon|\+\d\d|\biban\b|mwst|\bvat\b|\btva\b|\biva\b/i.test(L.slice(Math.max(0,i-2),i+4).map(function(x){return x.t}).join(' ')))pk+=3;if(/\b(kunde|rechnung an|bill to|client|destinatario|spett|adressat|empfänger|leistungsempfänger|cliente|asiakas|kund|kupac|odběratel|odberateľ|nabywca|alıcı|покупатель|купувач)\b/i.test(vor)&&!a.firma)pk-=2;K.push({p:pk,a:a})})})});
  K.sort(function(x,y){return y.p-x.p});var b=K[0]?K[0].a:g,o={firma:b.firma||[b.vorname,b.nachname].filter(Boolean).join(' '),plz:b.plz,ort:b.ort,mail:g.email,web:g.web,iban:g.iban,uid:g.uid,telefon:g.festnetz||g.mobil};
  var h=/^(.*?\p{L}.*?)\s+(\d+\s?[a-zA-Z]?(?:\s?[-/]\s?\d+)?)$/u.exec(b.strasse||'');o.strasse=h?h[1]:b.strasse||'';o.nr=h?h[2]:'';return o}
async function firmaAusRechnung(f){if(!f||!FD)return;fdStand();var m=$('#fdMsg');if(m)m.textContent='Wird geladen …';var bx=$('#fdBox');if(bx)bx.insertAdjacentHTML('beforeend','<div class="bblauf" id="fdLauf"><i></i></div>');
  try{var X=await fdTexte(f,function(x){var e=$('#fdLauf');if(e)e.firstChild.style.width=Math.max(3,Math.round(x))+'%'}),q=fdQr(X.qr)||{},t=X.T.length?fdText(X.T):{},n=[];if(!FD||!$('#fdBox'))return;
    ['firma','strasse','nr','plz','ort','iban','telefon','mail','web','uid'].forEach(function(k){var v=q[k]||(q.firma&&/^(firma|strasse|nr|plz|ort)$/.test(k)&&q.plz?q[k]:t[k]);if(k==='telefon'&&v){try{var c=telCheck(v);if(c&&c.ok&&c.fmt)v=c.fmt}catch(e){}}if(k==='iban'&&v){v=QRB.fmtIban?QRB.fmtIban(QRB.clean(v)):v}if(v){FD[k]=v;n.push(k)}});
    if(q.land&&LAND_SATZ[q.land]!=null&&q.land!==FD.land){FD.land=q.land}
    if(t.uid){FD.mw=true;if(!(+FD.satz>0))FD.satz=LAND_SATZ[FD.land]||0}
    FD.msg=n.length>2?'<span class="efok">Ausgefüllt. Bitte kurz prüfen.</span>':'<span>Es war zu wenig lesbar. Bitte von Hand ausfüllen.</span>';firmaDialog()
  }catch(e){console.warn('Alte Rechnung',e);if(FD){FD.msg='<span>Datei konnte nicht gelesen werden</span>';firmaDialog()}}}

/* Dasselbe unter Admin › Bilanz & Firma › Firma › «Bearbeiten» */
var adminSettingsHTMLV231=adminSettingsHTML;
adminSettingsHTML=function(){var h=adminSettingsHTMLV231.apply(this,arguments);return h.replace('<h3 class="sub3">MWST, Absender und QR-Zahlteil</h3>',function(m){return '<div class="actions" style="margin:0 0 16px"><button type="button" class="btn sm" data-act="fd-ein">'+I.upload+'Alte Rechnung einlesen</button></div>'+m})};

/* ---------- Teilen aus anderen Apps und Kurzwege (Android) ---------- */
var EIN={warte:[],D:null};
async function eingangHolen(){if(!capNativ()||!capHat('Eingang'))return;try{var r=await capRufen('Eingang','holen');(r&&r.liste||[]).forEach(function(x){EIN.warte.push(x)})}catch(e){}eingangZeigen()}
function eingangZeigen(){if(!Auth.unlocked||!EIN.warte.length)return;if($('#scrim')&&document.querySelector('#scrim [data-act="ei-ab"]'))return;
  var K=EIN.warte.filter(function(x){return x.art==='kurz'}),T=EIN.warte.filter(function(x){return x.art==='text'}),D=EIN.warte.filter(function(x){return x.art==='datei'&&x.daten}),f=EIN.warte.filter(function(x){return x.fehler}).length;EIN.warte=[];
  if(f)toast('Datei konnte nicht gelesen werden');
  if(K.length&&!T.length&&!D.length)return kurzwegGehen(K[K.length-1].wert);
  if(!T.length&&!D.length)return;
  var F=D.map(function(x){return new File([b64d(x.daten)],x.name||'Datei',{type:x.mime||''})}),vcf=F.filter(function(x){return /vcard/i.test(x.type)||/\.vcf$/i.test(x.name)})[0],t=T.map(function(x){return [x.betreff,x.text].filter(Boolean).join('\n')}).join('\n');
  if(vcf&&F.length===1){vcf.text().then(function(v){EIN.D={text:v,F:[]};eingangDialog()});return}
  EIN.D={text:t,F:F.filter(function(x){return x!==vcf})};eingangDialog()}
function eingangDialog(){var d=EIN.D;if(!d)return;var o=d.text?adrLesen(d.text):null,adr=!!o&&efWas(o).length>=1,bild=d.F.some(function(x){return /^image\//.test(x.type)}),h='';
  function b(a,ic,t,s){return '<button type="button" data-act="'+a+'">'+ic+'<div>'+t+(s?'<span>'+s+'</span>':'')+'</div></button>'}
  if(d.F.length){h+=b('ei-beleg',I.beleg,'Als Beleg ablegen','Kassenzettel und Rechnungen von Lieferanten')+b('ei-auftrag',I.camera,'Zu einem Auftrag legen','')+(bild&&d.F.length===1&&buLesbar()?b('ei-karte',I.users,'Visitenkarte','Die App liest Name und Adresse'):'')}
  if(d.text){h+=b('ei-kunde',I.users,'Neuer Kunde',adr?'<span class="notr">'+esc([[o.vorname,o.nachname].filter(Boolean).join(' ')||o.firma,o.ort].filter(Boolean).join(', ')||o.mobil||o.festnetz||'')+'</span>':'')+b('ei-anfrage',I.phone,'Neuer Auftrag aus dieser Nachricht','Kunde und Anliegen werden übernommen')}
  openDialog('<h2>Was soll damit geschehen?</h2>'+(d.text?'<div class="note notr" style="margin:0 0 12px;white-space:pre-line;max-height:120px;overflow:auto">'+esc(/BEGIN:VCARD/i.test(d.text)?[[o.vorname,o.nachname].filter(Boolean).join(' '),o.firma,o.mobil||o.festnetz,o.email].filter(Boolean).join('\n'):d.text.slice(0,600))+'</div>':'<p class="hint notr" style="margin:0 0 12px">'+esc(d.F.map(function(x){return x.name}).join(', ').slice(0,200))+'</p>')+
    '<div class="menu">'+h+'</div><div class="foot"><button type="button" class="btn" data-act="ei-ab">Verwerfen</button></div>',{center:true,modal:true})}
function eingangKunde(kind,t){EIN.D=null;closeDialog();NF={kind:kind||'kunde-only',kundeId:null,addTo:null,foto:null};
  /* schon erfasst? Dann direkt mit diesem Kunden weiter */
  var o=adrLesen(t),M=kind?kundeMatches(o).filter(function(m){return (m.why||[]).length}):[];if(kind==='telefon')NF.text=String(o.rest||'').trim();
  if(kind&&M.length===1){NF.kundeId=M[0].k.id;return nfDetails()}
  nfKunde();efVerarbeiten(t);if(kind==='telefon')EF.rest=''}
/* Auftrag wählen: die zuletzt geänderten zuerst, mit Suche */
function eiAuftragDialog(q){var L=recs('auftrag').filter(function(a){return !a.archiviert&&!a.mergedInto}).sort(function(a,b){return (b.updatedAt||0)-(a.updatedAt||0)}),w=String(q||'').toLowerCase().split(/\s+/).filter(Boolean);
  if(w.length)L=L.filter(function(a){var k=kundeOf(a),t=((a.nr||'')+' '+(k?kName(k)+' '+kAddr(k):'')).toLowerCase();return w.every(function(x){return suchHat(t,x)})});
  function liste(){return L.slice(0,20).map(function(a){var k=kundeOf(a);return '<button type="button" class="pickrow" data-act="ei-zu" data-id="'+esc(a.id)+'"><b class="notr">'+esc((k?kName(k):uiWort('Kunde fehlt'))+(a.nr?' · '+a.nr:''))+'</b><span>'+esc(ART[auftragArt(a)]||'')+' · '+esc(STATUS_LABEL[auftragStatus(a)]||'')+'</span></button>'}).join('')||'<div class="emptyline">Kein Auftrag gefunden.</div>'}
  if(q!=null&&$('#eiListe')){$('#eiListe').innerHTML=liste();return}
  openDialog('<h2>Zu welchem Auftrag?</h2><label class="search" style="display:block;margin:0 0 10px"><span class="vh">Suchen</span>'+I.search+'<input id="eiQ" type="search" placeholder="Kunde oder Auftrag suchen" autocomplete="off"></label><div id="eiListe">'+liste()+'</div><div class="foot"><button type="button" class="btn" data-act="ei-zurueck">Zurück</button></div>',{modal:true})}
async function eiAblegen(aid){var a=rec(aid),d=EIN.D;if(!a||!d)return;EIN.D=null;closeDialog();a.anlagen=a.anlagen||[];var n=0;
  for(var i=0;i<d.F.length;i++){var f=d.F[i];try{var data,type=f.type||'image/jpeg';var dz=await daLesen(f);if(!dz)continue;data=dz.d;type=dz.t;
      a.anlagen.push({id:newId(),name:(a.nr?fileSafe(a.nr):'Auftrag')+'_Unterlage_'+(a.anlagen.length+1),type:type,at:Date.now(),data:data});n++}catch(e){toast('Datei konnte nicht gelesen werden')}}
  if(n){touch(a,{now:true});go('auftrag',{id:a.id,asec:'docs'});toast(n+(n===1?' Unterlage gespeichert':' Unterlagen gespeichert'))}}
function kurzwegGehen(w){closeDialog();if(w==='beleg')zettelNeu(true);else if(w==='rechnung'&&pFinanzen()){NF={kind:'rechnung',kundeId:null,addTo:null,foto:null};nfKunde()}else if(w==='auftrag'){NF={kind:'termin',kundeId:null,addTo:null,foto:null,type:sgFormPref()};nfKunde()}}
window.addEventListener('davidsapp-eingang',function(){eingangHolen()});
var openSessionV231e=openSession;
openSession=async function(){var r=await openSessionV231e.apply(this,arguments);try{if(Auth.unlocked&&capNativ()&&capHat('Eingang')){capRufen('Eingang','kurzwege',{liste:[{id:'beleg',kurz:uiWort('Beleg'),lang:uiWort('Beleg fotografieren')},{id:'auftrag',kurz:uiWort('Auftrag'),lang:uiWort('Neuer Auftrag')}].concat(pFinanzen()?[{id:'rechnung',kurz:uiWort('Rechnung'),lang:uiWort('Rechnung schreiben')}]:[])}).catch(function(){});setTimeout(eingangHolen,400)}}catch(e){}return r};

document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="ef-"],[data-act^="fd-"],[data-act^="ei-"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act,d=EIN.D;ev.preventDefault();ev.stopPropagation();
  if(act==='ef-text')efText();
  else if(act==='ef-foto')efFoto();
  else if(act==='fd-mw'){fdStand();FD.mw=b.dataset.v==='1';if(FD.mw&&!(num(FD.satz)>0))FD.satz=LAND_SATZ[FD.land]||'';firmaDialog()}
  else if(act==='fd-ok')fdSpeichern();
  else if(act==='fd-zu'){FD=null;closeDialog()}
  else if(act==='fd-ein'){FD=fdNeu();FD.ein=1;firmaDialog();bildWahl(false,'image/*,application/pdf,.pdf').then(firmaAusRechnung)}
  else if(act==='fd-alt'||act==='fd-foto'){bildWahl(act==='fd-foto',act==='fd-foto'?'image/*':'image/*,application/pdf,.pdf').then(firmaAusRechnung)}
  else if(act==='ei-ab'){EIN.D=null;closeDialog()}
  else if(act==='ei-zurueck')eingangDialog();
  else if(!d)return;
  else if(act==='ei-beleg'){var F=d.F;EIN.D=null;closeDialog();zettelDateien(F)}
  else if(act==='ei-auftrag')eiAuftragDialog();
  else if(act==='ei-zu')eiAblegen(b.dataset.id);
  else if(act==='ei-kunde')eingangKunde(null,d.text);
  else if(act==='ei-anfrage')eingangKunde('telefon',d.text);
  else if(act==='ei-karte'){var f=d.F[0];b.disabled=true;toast('Wird geladen …');textAusBild(f).then(function(t){eingangKunde(null,t);EF.rest=''}).catch(function(){b.disabled=false;toast('Das Bild konnte nicht gelesen werden.')})}},true);
document.addEventListener('input',function(ev){var t=ev.target;if(!t)return;if(t.id==='efTa'){clearTimeout(EF.t);if(t.value.trim().length>5)EF.t=setTimeout(function(){if(document.body.contains(t))efVerarbeiten(t.value)},t.value.length>25?60:900)}else if(t.id==='eiQ')eiAuftragDialog(t.value)});
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.fd!=='land'||!FD)return;var a=LAND_SATZ[FD.land],av=mwSatzVorschlag(FD.land);if(FD.ohne==null)FD.ohne='';fdStand();if(!FD.ohne||FD.ohne===av)FD.ohne=mwSatzVorschlag(FD.land);if(FD.mw!==false&&(num(FD.satz)===a||!(num(FD.satz)>0))){var n=LAND_SATZ[FD.land];FD.satz=n!=null?n:'';if(n===0&&FD.mw)FD.mw=false}else if(FD.mw===false&&a===0&&LAND_SATZ[FD.land]>0){FD.mw=true;FD.satz=LAND_SATZ[FD.land]}firmaDialog()});

