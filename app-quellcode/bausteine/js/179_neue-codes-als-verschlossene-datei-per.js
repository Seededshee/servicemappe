/* ⟪Baustein codes245⟫ */
/* ===== 2.45: Neue Codes als verschlossene Datei per E-Mail (David, 31.12. 23:52) =====
   Im Schritt «Notieren» lassen sich die Codes zusätzlich als PDF verschicken. Das PDF ist verschlossen (AES-256, Sicherheitsstufe R6 nach ISO 32000-2) und öffnet nur mit dem Passwort dieser Datei.
   Im E-Mail steht kein Code, und die App speichert weder Datei noch Passwort. */
function vsZu(){var L=arguments,n=0,i,o,p=0;for(i=0;i<L.length;i++)n+=L[i].length;o=new Uint8Array(n);for(i=0;i<L.length;i++){o.set(L[i],p);p+=L[i].length}return o}
function vsHex(b){var s='',i;for(i=0;i<b.length;i++)s+=(b[i]<16?'0':'')+b[i].toString(16);return s.toUpperCase()}
/* AES-CBC ohne Auffüllen: WebCrypto hängt immer einen Block an, der fällt weg */
async function vsRoh(key,iv,b){var k=await crypto.subtle.importKey('raw',key,{name:'AES-CBC'},false,['encrypt']);return new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:iv},k,b)).slice(0,b.length)}
/* Schlüssel aus dem Passwort (Algorithmus 2.B) */
async function vsHash(pw,salz,u){var S=crypto.subtle,K=new Uint8Array(await S.digest('SHA-256',vsZu(pw,salz,u))),E,i,j,m,ein,K1;
  for(i=1;;i++){ein=vsZu(pw,K,u);K1=new Uint8Array(ein.length*64);for(j=0;j<64;j++)K1.set(ein,j*ein.length);
    E=await vsRoh(K.slice(0,16),K.slice(16,32),K1);m=0;for(j=0;j<16;j++)m+=E[j];m%=3;
    K=new Uint8Array(await S.digest(m===0?'SHA-256':m===1?'SHA-384':'SHA-512',E));if(i>=64&&E[E.length-1]<=i-32)return K.slice(0,32)}}
async function pdfVerschliessen(bytes,passwort){var P=PDFLib,doc=await P.PDFDocument.load(bytes,{updateMetadata:false}),c=doc.context,leer=new Uint8Array(0),null16=new Uint8Array(16),
    W=new TextEncoder().encode(String(passwort).normalize('NFKC')).slice(0,127),inh=rnd(32),datei=rnd(32),sU=rnd(8),kU=rnd(8),sO=rnd(8),kO=rnd(8),
    dk=await crypto.subtle.importKey('raw',datei,{name:'AES-CBC'},false,['encrypt']);
  async function zu(b){var iv=rnd(16);return vsZu(iv,new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:iv},dk,b)))}
  async function geh(o){var i,L;
    if(o instanceof P.PDFString||o instanceof P.PDFHexString)return P.PDFHexString.of(vsHex(await zu(o.asBytes())));
    if(o instanceof P.PDFArray){for(i=0;i<o.size();i++)o.set(i,await geh(o.get(i)));return o}
    if(o instanceof P.PDFDict){L=o.entries();for(i=0;i<L.length;i++)o.set(L[i][0],await geh(L[i][1]));return o}
    if(o instanceof P.PDFRawStream){await geh(o.dict);return P.PDFRawStream.of(o.dict,await zu(o.getContents()))}
    return o}
  var A=c.enumerateIndirectObjects(),i;for(i=0;i<A.length;i++)c.assign(A[i][0],await geh(A[i][1]));
  /* Benutzer- und Besitzerpasswort: Das Besitzerpasswort ist zufällig und bleibt unbekannt */
  var U=vsZu(await vsHash(W,sU,leer),sU,kU),UE=await vsRoh(await vsHash(W,kU,leer),null16,datei),O=vsZu(await vsHash(inh,sO,U),sO,kO),OE=await vsRoh(await vsHash(inh,kO,U),null16,datei),
      R=vsZu(new Uint8Array([252,255,255,255,255,255,255,255,84,97,100,98]),rnd(4)),PE=await vsRoh(datei,null16,R),h=function(b){return P.PDFHexString.of(vsHex(b))},id=h(rnd(16)),
      E=c.obj({Filter:'Standard',V:5,R:6,Length:256,P:-4,StmF:'StdCF',StrF:'StdCF',EncryptMetadata:true,CF:{StdCF:{CFM:'AESV3',AuthEvent:'DocOpen',Length:32}}});
  E.set(P.PDFName.of('U'),h(U));E.set(P.PDFName.of('UE'),h(UE));E.set(P.PDFName.of('O'),h(O));E.set(P.PDFName.of('OE'),h(OE));E.set(P.PDFName.of('Perms'),h(PE));
  doc.catalog.set(P.PDFName.of('Extensions'),c.obj({ADBE:{BaseVersion:'1.7',ExtensionLevel:8}}));
  c.trailerInfo.Encrypt=c.register(E);c.trailerInfo.ID=c.obj([id,id]);
  return await doc.save({useObjectStreams:false,addDefaultPage:false,updateFieldAppearances:false})}
/* ---------- Das Blatt mit den Codes ---------- */
var CDF_TXT={einm:'Diese Codes gelten, sobald in der App der Schritt «Codes ändern» abgeschlossen ist. Werden später neue erzeugt, gelten sie nicht mehr.',ort:'Diese Datei und ihr Passwort getrennt aufbewahren. Wer beides hat, kommt an alle Daten.',
  drei:'Löschcode und Schein-Löschcode löschen alle Daten auf diesem Gerät, der Schein-Löschcode sofort und ohne Rückfrage. Backup oder Abgleich bringen sie zurück. Der Schein-Geräteschlüssel macht das Gerät nur zum Schein zu Gerät 1 oder 2. Eingabe: auf der Anmeldeseite 20-mal schnell auf «Version» tippen.'};
async function cdfPdf(n){var l=hlfLg(),o,mono;try{setDocLg(l)}catch(e){}
  o=await reportDoc(l);mono=await o.doc.embedFont(PDFLib.StandardFonts.CourierBold);
  o.head(hlfT('Codes der App',l),firmaName());
  o.para(hlfT('Kennung',l)+' '+n.kennung+' · '+fmtDate(todayISO()),11,{bold:true});o.y-=8;
  [['Generalschlüssel',n.gs,'Notfall-Zugang zum Admin.'],['Wiederherstellungsschlüssel',n.wk,'Backup einspielen und gesperrtes Gerät öffnen.'],['Löschcode (Gerät zurücksetzen)',n.lc],['Schein-Löschcode (bei Zwang)',n.sl],['Schein-Geräteschlüssel (bei Zwang)',n.sd]].forEach(function(z){
    o.need(56);o.para(hlfT(z[0],l),10,{color:o.grey});o.y-=5;var t=cdGrp(z[1]);o.page.drawText(t,{x:o.L,y:o.y-4,size:17,font:mono,color:o.ink});o.y-=22;if(z[2]){o.para(hlfT(z[2],l),9,{color:o.grey});o.y-=2}o.y-=12});
  o.y-=2;o.para(hlfT(CDF_TXT.drei,l),9.5);o.y-=6;o.para(hlfT(CDF_TXT.einm,l),9.5);o.y-=6;o.para(hlfT(CDF_TXT.ort,l),9.5,{bold:true});
  o.footer(hlfT('Codes der App',l)+' · '+n.kennung);o.doc.setTitle(hlfT('Codes der App',l)+' '+n.kennung);o.doc.setAuthor(firmaName());
  return new Uint8Array(await o.doc.save())}
/* ---------- Fenster ---------- */
function cdfVorschlag(){return cdZufall(16,'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789').replace(/(.{4})(?=.)/g,'$1-')}
function cdfMail(){var u='';try{u=(Auth.user&&Auth.user.email)||(meRec()||{}).email||''}catch(e){}var s=settings(),pf=[];try{pf=postfaecher()}catch(e){}return u||(pf[0]&&pf[0].a)||s.mail||s.email||''}
function cdfDialog(){var n=CD&&CD.neu,s=document.getElementById('scrim');if(!n)return;if(s)s.dataset.fest='codes';   /* der Schritt «Notieren» wartet dahinter und kommt danach wieder */
  openDialog('<h2>Codes per E-Mail sichern</h2><p>Die Codes kommen in eine verschlossene Datei (PDF). Im E-Mail selbst steht kein Code.</p>'+
    '<label class="fld"><span class="lab">E-Mail</span><input id="cdfAn" type="email" inputmode="email" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(cdfMail())+'"></label>'+
    '<label class="fld" style="margin-top:12px"><span class="lab">Passwort für diese Datei (mindestens 12 Zeichen)</span><input id="cdfPw" class="notr" style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,&quot;Liberation Mono&quot;,monospace;font-weight:600" type="text" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+cdfVorschlag()+'"></label>'+
    '<p class="hint" style="margin:6px 0 0">Vorschlag der App. Du kannst auch ein eigenes eintippen.</p>'+
    '<div class="note warn" style="margin:12px 0 0"><b>Das Passwort auf Papier notieren.</b> Es steht nicht im E-Mail, und die App speichert es nicht. Ohne das Passwort öffnet diese Datei niemand, auch du nicht.</div>'+
    '<p class="err" id="cdfErr" role="alert"></p><div class="foot"><button type="button" class="btn" data-act="dlg-close">Zurück</button><button type="button" class="btn primary" data-act="cdf-ok">Passwort notiert, weiter</button></div>',{center:true,modal:true})}
async function cdfWeiter(b){var n=CD&&CD.neu,an=String(($('#cdfAn')||{}).value||'').trim(),pw=String(($('#cdfPw')||{}).value||'').trim(),err=$('#cdfErr'),t0=b.textContent;if(!n)return;
  function fehl(t){if(err)err.textContent=t}
  if(!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(an)){fehl('Bitte eine gültige E-Mail-Adresse eintragen.');return}
  if(pw.length<12){fehl('Das Passwort braucht mindestens 12 Zeichen.');return}
  if([n.gs,n.wk,n.lc,n.sl,n.sd].some(function(x){return pw.toUpperCase().replace(/[^A-Z0-9]/g,'').indexOf(x)>=0})){fehl('Bitte keinen der Codes als Passwort nehmen.');return}
  b.disabled=true;b.textContent='Wird geprüft …';fehl('');
  try{if(await pwOk(pw)){fehl('Bitte ein anderes Passwort als das zum Anmelden nehmen.');return}
    b.textContent='Wird erstellt …';var by=await pdfVerschliessen(await cdfPdf(n),pw),l=hlfLg(),fn=(anlSafe(hlfT('Codes',l))||'Codes')+'_'+n.kennung+'_'+todayISO()+'.pdf',f=new File([by],fn,{type:'application/pdf'});
    n.mail={an:an,datei:fn};cdfZeile();if(!document.getElementById('cdfPw'))return;closeDialog();
    kmCompose({to:an,subject:hlfT('Codes der App (verschlossen)',l)+', '+hlfT('Kennung',l)+' '+n.kennung,
      body:hlfT('Im Anhang ist die verschlossene Datei mit den neuen Codes der App.',l)+'\n'+hlfT('Kennung',l)+' '+n.kennung+', '+fmtDate(todayISO())+'\n\n'+hlfT('Sie öffnet nur mit dem Passwort, das beim Erstellen auf Papier notiert wurde. Das Passwort steht nicht in diesem E-Mail.',l)+'\n\n'+hlfT('Bitte aufbewahren und nicht weiterleiten.',l),dateien:[f]})}
  catch(e){console.error(e);fehl('Die Datei liess sich nicht erstellen. Bitte die Codes auf Papier notieren.')}
  finally{if(b.isConnected){b.disabled=false;b.textContent=t0}}}
/* Zeile im Schritt «Notieren»: der Weg zum E-Mail, danach der Name der Datei. Steht das Fenster gerade dahinter (DLGFEST), wird es dort nachgeführt */
function cdfZeileHTML(){var m=CD&&CD.neu&&CD.neu.mail;return '<div id="cdfZ" style="margin:14px 0 0">'+zl([{act:'cdf-auf',ic:I.mail,t:'Codes per E-Mail sichern',s:m?null:'Als verschlossene Datei mit eigenem Passwort'}])+(m?'<p class="hint" style="margin:6px 0 0"><span>Verschlossene Datei erstellt</span>:<br><b class="notr">'+esc(m.datei).replace(/_/g,'_<wbr>')+'</b></p>':'')+'</div>'}
function cdfZeile(){var L=DLGFEST.concat([document.getElementById('scrim')]);L.forEach(function(s){var z=s&&s.querySelector('#cdfZ');if(z)z.outerHTML=cdfZeileHTML()})}
var cdSchritt2V245=cdSchritt2;cdSchritt2=function(){var r=cdSchritt2V245.apply(this,arguments),f=document.querySelector('#scrim .cdcodes');if(f&&!document.getElementById('cdfZ')){var d=f.closest('.dialog'),z=d.querySelector('.foot');if(z)z.insertAdjacentHTML('beforebegin',cdfZeileHTML())}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="cdf-auf"],[data-act="cdf-ok"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;ev.preventDefault();ev.stopPropagation();if(b.dataset.act==='cdf-auf')cdfDialog();else cdfWeiter(b)},true);
