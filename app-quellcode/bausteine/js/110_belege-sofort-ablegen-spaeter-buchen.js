/* ⟪Baustein belege231⟫ */
/* ===== 2.31: Belege sofort ablegen, später buchen =====
   Einen Kassenzettel fotografieren brauchte bisher sieben Tipps und das Schlüsselwort der Bilanz. Jetzt: Plus, Beleg, Foto. Die App liest den Zettel,
   man vergleicht kurz und legt ihn ab (Seite «Belege», Datensatz «zettel»). Gebucht wird später: Admin › Bilanz › Vorschläge zeigt alle abgelegten
   Belege; beim Buchen wandert der Beleg in den Tresor der Buchhaltung und verschwindet aus der Ablage.
   Wer keine Buchhaltung führt, sammelt hier und gibt dem Treuhänder das Paket (Belege und Excel-Liste).
   Mitarbeitende sehen nur ihre eigenen Belege. Was sie selbst bezahlt haben, geht zu ihren Spesen. Versionen vor 2.31 bewahren die Datensätze auf. */
KINDS.zettel=1;
I.beleg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M8.5 9h7M8.5 12h7M8.5 15h4"/></svg>';
TITEL.belege='Belege';
(function(){var i=NAVS_ALL.map(function(x){return x[0]}).indexOf('spesen');NAVS_ALL.splice(i<0?NAVS_ALL.length:i,0,['belege','Belege','beleg']);
  var st=document.createElement('style');st.textContent='.ztr{width:100%;text-align:start;background:none;border:0;border-bottom:1px solid var(--line);cursor:pointer}.ztr .n svg{width:22px;height:22px}.ztkopf{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:0 0 6px}.ztkopf .fld{margin:0;min-width:170px}'+
    '.ztg{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:0 12px}.ztg .fld{margin:0 0 14px}.ztg .wide{grid-column:1/-1}.zthin{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}';document.head.appendChild(st)})();
if(typeof ANS_BEREICHE!=='undefined')ANS_BEREICHE.splice(2,0,['belege','Belege']);
var ZT=null,ZT_MONAT='';
function zettel(){var ich=Auth.user&&Auth.user.id,ad=isAdmin();return recs('zettel').filter(function(z){return ad||z.createdBy===ich}).sort(function(a,b){return String(b.datum||'').localeCompare(String(a.datum||''))||(b.createdAt||0)-(a.createdAt||0)})}
function ztBuchen(){return isAdmin()&&!!bilKeyRec()}   /* Buchhaltung eingerichtet? */

/* ---------- Foto oder Datei lesen ---------- */
function zettelNeu(cam){var inp=document.createElement('input');inp.type='file';inp.multiple=!cam;inp.accept=cam?'image/*':'image/*,application/pdf,.pdf,.xml,.p7m';if(cam)inp.setAttribute('capture','environment');inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',function(){var f=Array.prototype.slice.call(inp.files||[]);inp.remove();if(f.length)zettelDateien(f)});if(cam)Cam.gate(function(){inp.click()},function(){inp.remove()});else inp.click()}
function zettelDateien(fs){ZT={reihe:Array.prototype.slice.call(fs||[]),n:0};return zettelNaechste()}
async function zettelNaechste(){var f=ZT&&ZT.reihe.shift();if(!f){var n=ZT?ZT.n:0;ZT=null;closeDialog();if(n)toast('Gespeichert');if(S.view==='home'&&(S.tab==='belege'||S.tab==='admin'))refreshView();return}
  await buLeseFenster(f);
  try{var D=await buLesen(f,true);closeDialog();zettelOeffnen(D)}
  catch(e){console.warn('Beleg',e);closeDialog();toast(buLeseFehler(e));return zettelNaechste()}}
function zettelOeffnen(D,id){var g=D.betrag||r2(D.L.reduce(function(s,l){return s+(+l.b||0)},0));if(!D.bez)D.bez=D.iban||D.fael||D.art==='qr'||D.art==='xml'?'offen':'karte';
  if(!D.datum)D.datum=todayISO();ZT=ZT||{reihe:[],n:0};ZT.id=id||null;ZT.D=D;D.summe=g||0;zettelDialog()}
/* gespeicherter Beleg → Angaben, wie sie auch das Lesen liefert */
function zettelD(z){var D=bbLeer();['name','nr','datum','fael','iban','ref','cur','bez','vat','gelesen','skonto','art','txt'].forEach(function(k){if(z[k])D[k]=z[k]});
  D.L=(z.L||[]).map(function(l){return {b:l.b,mw:l.mw}});if(!D.L.length||Math.abs(D.L.reduce(function(s,l){return s+(+l.b||0)},0)-(z.betrag||0))>e5()*2)D.L=[{b:z.betrag||0,mw:D.L.length===1?D.L[0].mw:null}];
  D.betrag=z.betrag||0;D.datei=z.datei?{mime:z.datei.mime,name:z.datei.name,data:z.datei.data}:null;var b=z.bild||(z.datei&&/^image\//.test(z.datei.mime)?z.datei.data:'');if(b)D.bilder=[b];return D}

/* ---------- Fenster «Beleg» ---------- */
function ztBez(){return BB_BEZ.filter(function(o){return o[0]!=='bank'})}
function ztDoppelt(){var D=ZT.D,n=bbNorm(D.name),b=bc(D.summe);return b&&n?zettel().filter(function(z){return z.id!==ZT.id&&bbNorm(z.name)===n&&bc(z.betrag)===b&&z.datum===D.datum})[0]:null}
function zettelDialog(err){var D=ZT.D,bild=D.bilder&&D.bilder[0],cur=D.cur||bbCur(),st=D.L.filter(function(l){return l.mw>0&&+l.b}),ma=!isAdmin();
  var h='<h2>Beleg</h2>';
  if(bild)h+='<button type="button" class="bbvor" data-act="zt-gross" aria-label="Beleg ansehen"><img src="data:image/jpeg;base64,'+bild+'" alt=""></button>';
  if(!ZT.id)h+=D.art==='wenig'?'<div class="note warn" style="margin:0 0 12px">'+BB_ART.wenig+'</div>':'<p class="hint" style="margin:0 0 10px">'+(D.art?BB_ART[D.art]:BB_ART.nix)+'</p>';
  if(ztDoppelt())h+='<div class="note warn" style="margin:0 0 10px">Diesen Beleg gibt es vermutlich schon.</div>';
  if(ZT.reihe.length)h+='<p class="hint" style="margin:0 0 10px">'+(ZT.reihe.length===1?'Danach kommt noch eine Datei.':'Danach kommen noch '+ZT.reihe.length+' Dateien.')+'</p>';
  h+='<div class="grid bilg ztg"><label class="fld wide"><span class="lab">Lieferant oder Geschäft</span><input id="ztName" maxlength="90" value="'+esc(D.name)+'" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Betrag '+esc(cur)+'</span><input id="ztBetrag" inputmode="decimal" value="'+(D.summe?esc(typeof D.summe==='number'?gFest(D.summe):D.summe):'')+'" placeholder="0.00" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Datum</span><input type="date" id="ztDat" value="'+esc(D.datum)+'"></label>'+
    '<label class="fld'+(D.bez==='offen'?'':' wide')+'"><span class="lab">Bezahlt?</span><select id="ztBez">'+ztBez().map(function(o){return '<option value="'+o[0]+'"'+(o[0]===D.bez?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
    (D.bez==='offen'?'<label class="fld"><span class="lab">Zahlbar bis</span><input type="date" id="ztFael" value="'+esc(D.fael)+'"></label>':'')+
    '<label class="fld wide"><span class="lab">Notiz (optional)</span><input id="ztTxt" maxlength="120" value="'+esc(D.txt||'')+'" placeholder="Wofür? z. B. Ersatzteil, Parkgebühr, Mittagessen" autocomplete="off"></label></div>';
  if(st.length)h+='<p class="hint" style="margin:0 0 6px"><span>MWST im Betrag enthalten</span>: <span class="notr">'+esc(st.map(function(l){return String(l.mw).replace('.',DZ())+' % · '+gFest(l.b)}).join(' / '))+'</span></p>';
  if(ma&&D.bez==='priv')h+='<div class="note" style="margin:0 0 10px">Du bekommst das Geld zurück: Der Beleg kommt zu deinen Spesen.</div>';
  h+='<p class="err" id="ztErr" role="alert">'+esc(err||'')+'</p><div class="foot">'+(ZT.id?'<button class="btn danger" data-act="zt-weg">'+I.trash+'Löschen</button>':'')+(ZT.id?'<button class="btn" data-act="dlg-close">Abbrechen</button>':'<button class="btn" data-act="zt-skip">'+(ZT.reihe.length?'Überspringen':'Abbrechen')+'</button>')+
    (ztBuchen()&&BILK.k1?'<button class="btn" data-act="zt-jetzt">Jetzt buchen</button>':'')+'<button class="btn primary" data-act="zt-ok">'+(ZT.id?'Speichern':'Ablegen')+'</button></div>';
  openDialog(h,{wide:true})}
function zettelStand(){var D=ZT&&ZT.D,v=function(id){var e=$('#'+id);return e?e.value:null};if(!D||!$('#ztName'))return D;D.name=v('ztName').trim();D.summe=v('ztBetrag');D.datum=v('ztDat');D.bez=v('ztBez');D.txt=v('ztTxt').trim();if(v('ztFael')!=null)D.fael=v('ztFael');return D}
/* Betrag von Hand geändert: Die Aufteilung nach MWST-Sätzen gilt nicht mehr */
function ztBetragSetzen(D){var n=bilNum(typeof D.summe==='number'?gFest(D.summe):D.summe||'0');if(n!==n)return bilBetragFehler();var b=r2(n);if(Math.abs(D.L.reduce(function(s,l){return s+(+l.b||0)},0)-b)>e5()*2)D.L=[{b:b,mw:D.L.length===1?D.L[0].mw:null}];D.betrag=b;return ''}
var ZT_FELD=['name','nr','datum','fael','iban','ref','cur','bez','vat','gelesen','skonto','art','txt'];
async function zettelOk(){var D=zettelStand(),f,z,r,neu=!ZT.id;if(!D)return;
  if((f=ztBetragSetzen(D)))return zettelDialog(f);
  if(!D.name&&!D.betrag&&!D.datei)return zettelDialog('Bitte einen Betrag eintragen.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(D.datum||''))return zettelDialog('Bitte ein Datum wählen.');
  if(!isAdmin()&&D.bez==='priv'){if(!(D.betrag>0))return zettelDialog('Bitte einen Betrag grösser als 0 eintragen.');if(!spDarf(D.datum))return zettelDialog('Das Datum muss im laufenden Monat liegen.');if(uhrSperre())return;
    var bild=D.bilder&&D.bilder[0];r=newRec('spese',{userId:Auth.user.id,userName:userName()});r.datum=D.datum;r.monat=D.datum.slice(0,7);r.kategorie='quittung';r.betrag=D.betrag;r.auftragNr='';r.text=[D.name,D.txt].filter(Boolean).join(' · ');r.fotos=bild?[{data:'data:image/jpeg;base64,'+bild,at:Date.now()}]:[];touch(r,{now:true});
    if(ZT.id){z=rec(ZT.id);if(z)delRec(z)}if(ZT.reihe.length)return zettelNaechste();ZT=null;closeDialog();refreshView();toast('Zu deinen Spesen gelegt');return}
  if(!neu){var zk=rec(ZT.id),zf={};if(zk&&zk.bez==='kasse'&&(D.bez!=='kasse'||bc(D.betrag)!==bc(zk.betrag))){ZT_FELD.forEach(function(k){if(D[k]&&(k!=='fael'||D.bez==='offen'))zf[k]=D[k]});if(kbHalt(zk.kd||zk.datum,{w:'zalt',id:zk.id,b:D.betrag,f:zf,L:D.L.map(function(l){return {b:r2(+l.b||0),mw:l.mw==null?null:+l.mw}})}))return}}
  r=neu?newRec('zettel',{}):rec(ZT.id);if(!r)return;if(D.bez!=='kasse')delete r.kd;else if(!r.kd&&(neu||r.bez!=='kasse')&&kbZu(D.datum))r.kd=todayISO();
  ZT_FELD.forEach(function(k){if(D[k])r[k]=D[k];else delete r[k]});if(D.bez!=='offen')delete r.fael;
  r.betrag=D.betrag;r.L=D.L.map(function(l){return {b:r2(+l.b||0),mw:l.mw==null?null:+l.mw}});
  if(neu&&D.datei&&D.datei.data){r.datei={mime:D.datei.mime,name:D.datei.name,data:D.datei.data};if(!/^image\//.test(D.datei.mime)&&D.bilder&&D.bilder[0])r.bild=D.bilder[0]}
  touch(r,{now:true});if(neu){ZT.n++;if(D.weitere&&D.weitere.length){var w=D.weitere[0];w.weitere=D.weitere.slice(1);w.datei=D.datei;w.bilder=D.bilder;return zettelOeffnen(w)}return zettelNaechste()}
  ZT=null;closeDialog();refreshView();toast('Gespeichert')}

/* ---------- Seite «Belege» ---------- */
function ztPille(z){return !z.betrag?'<span class="pill red">Betrag fehlt</span>':z.bez==='offen'?'<span class="pill gold">Noch offen</span>':''}
function ztZeile(z,knopf){var ad=isAdmin()&&!knopf&&z.createdByName&&recs('benutzer').length>1;
  return '<button type="button" class="erow ztr" data-act="'+(knopf?'zt-buchen':'zt-auf')+'" data-id="'+esc(z.id)+'"><span class="n">'+I.beleg+'</span><span class="t"><b class="notr">'+esc(z.name||uiWort('Ohne Namen'))+'</b><span>'+esc(fmtDate(z.datum))+(z.txt?' · <span class="notr">'+esc(z.txt)+'</span>':'')+(ad?' · <span class="notr">'+esc(z.createdByName)+'</span>':'')+' '+ztPille(z)+'</span></span><span class="amt">'+esc(z.cur||bbCur())+' '+chf(z.betrag||0)+'</span></button>'}
function belegeTabHTML(){var A=zettel(),M={},m,L,cur=bbCur(),sum;A.forEach(function(z){M[String(z.datum||'').slice(0,7)]=1});M=Object.keys(M).sort().reverse();m=M.indexOf(ZT_MONAT)>=0?ZT_MONAT:'';L=m?A.filter(function(z){return String(z.datum||'').slice(0,7)===m}):A;
  sum=r2(L.reduce(function(s,z){return s+((z.cur||cur)===cur?+z.betrag||0:0)},0));
  var h='<p class="hint" style="margin:0 0 12px">'+'Foto machen, kurz vergleichen, ablegen. Gebucht wird später.'+'</p>'+
    '<div class="actions" style="margin:0 0 16px">'+(isPC()?'':'<button type="button" class="btn primary" data-act="zt-foto">'+I.camera+'Beleg fotografieren</button>')+'<button type="button" class="btn'+(isPC()?' primary':'')+'" data-act="zt-datei">'+I.upload+'Datei wählen</button></div>';
  if(!A.length)return h+'<div class="empty"><h2>Noch keine Belege</h2><div>Kassenzettel oder Rechnung fotografieren. Die App liest ihn.</div></div>';
  if(ztBuchen())h+='<div class="note zthin" style="margin:0 0 14px"><span>'+(A.length===1?'Ein Beleg wartet auf die Buchhaltung.':A.length+' Belege warten auf die Buchhaltung.')+'</span><button type="button" class="btn sm" data-act="zt-bilanz">Belege buchen</button></div>';
  return h+'<div class="card"><div class="ztkopf"><h2 style="margin:0;flex:1">Abgelegte Belege <span class="cnt">'+L.length+'</span></h2>'+
    (M.length>1?'<label class="fld"><span class="lab">Monat</span><select data-zt="monat"><option value="">Alle</option>'+M.map(function(x){return '<option value="'+x+'"'+(x===m?' selected':'')+'>'+esc(monatLabel(x))+'</option>'}).join('')+'</select></label>':'')+'</div>'+
    lpListe('belege',L,function(z){return ztZeile(z)})+'<div class="tot" style="margin:12px 0 0"><span class="big">Total</span><b class="big">'+esc(cur)+' '+chf(sum)+'</b></div>'+
    '<div class="actions"><button type="button" class="btn" data-act="zt-paket">'+I.table+'Für den Treuhänder speichern</button></div></div>'}
var renderHomeBodyV231=renderHomeBody;
renderHomeBody=function(){if(S.tab!=='belege')return renderHomeBodyV231.apply(this,arguments);var el=$('#homeBody');if(!el)return;var pg=el.closest('.page');if(pg)pg.classList.add('wide');el.innerHTML=belegeTabHTML()};
var mehrHTMLV231=mehrHTML;
mehrHTML=function(){var h=mehrHTMLV231.apply(this,arguments),r='<button class="mrow" data-act="nav" data-t="belege">'+I.beleg+'<span><b>Belege</b><small>Kassenzettel und Rechnungen von Lieferanten</small></span>'+I.chevR+'</button>',i=h.indexOf('<div class="mlist">');
  if(ansAus('belege')||i<0)return h;return h.slice(0,i+19)+r+h.slice(i+19)};
/* Paket: Belege als Dateien und eine Excel-Liste */
async function zettelPaket(){var cur=bbCur(),L=zettel().filter(function(z){return !ZT_MONAT||String(z.datum||'').slice(0,7)===ZT_MONAT}).sort(function(a,b){return String(a.datum).localeCompare(String(b.datum))||(a.createdAt-b.createdAt)});if(!L.length)return;
  var z=new ZipW(),rows=[['Datum','Lieferant oder Geschäft','Rechnungs-Nr.','Währung','Betrag','MWST-Satz %','Bezahlt?','Zahlbar bis','Notiz','Datei','Erfasst von']],da={},B={};BB_BEZ.forEach(function(o){B[o[0]]=o[1]});
  for(var i=0;i<L.length;i++){var x=L[i],n='',st=(x.L||[]).filter(function(l){return l.mw>0});
    if(x.datei&&x.datei.data){var e=(/\.\w{2,4}$/.exec(x.datei.name||'')||[x.datei.mime==='application/pdf'?'.pdf':'.jpg'])[0],k=fnAscii(fnJoin(x.datum,String(x.name||'Beleg').slice(0,40),gFest(x.betrag))).replace(/_+/g,'_');n=k+e;for(var q=2;da[n];q++)n=k+'_'+q+e;da[n]=1;var bd=await datHolen(x.datei.data);if(bd)await z.add('Belege/'+n,b64d(bd))}
    rows.push([exDate(x.datum),x.name||'',x.nr||'',x.cur||cur,exMoney(x.betrag||0),st.map(function(l){return l.mw+(st.length>1?' ('+gFest(l.b)+')':'')}).join(', '),inS(B[x.bez]||''),x.fael?exDate(x.fael):'',x.txt||'',n,x.createdByName||''])}
  await z.add(fnJoin('Belegliste',ZT_MONAT||fnD())+'.xlsx',await xlsxBytes([{name:'Belege',rows:rows}]));
  await saveFile(fnJoin('Belege',ZT_MONAT||fnS())+'.zip',z.blob(),'application/zip');audit(L.length+' Belege für den Treuhänder gespeichert')}

/* ---------- Buchhaltung: abgelegte Belege buchen ---------- */
function zettelGebucht(id){var z=rec(id);if(z)delRec(z)}
var buBelegKopfHTMLV231=buBelegKopfHTML;
buBelegKopfHTML=function(){var h=buBelegKopfHTMLV231.apply(this,arguments),L=zettel();if(!L.length)return h;
  return h+'<div class="ztbuch"><h3 class="sub3" style="margin:16px 0 4px">Abgelegte Belege <span class="cnt">'+L.length+'</span></h3><p class="hint" style="margin:0 0 4px">Antippen, Konto wählen, buchen.</p>'+L.slice(0,30).map(function(z){return ztZeile(z,true)}).join('')+'</div>'};
function ztZurBilanz(){closeDialog();BIL.tab='vorschlag';S.stack=[];S.view='home';S.tab='admin';S.admSub='bilanz';render();if(!BILK.k1)toast('Bitte zuerst die Bilanz entsperren.')}
/* Startseite: «Im Büro erledigen» */
var dashHTMLV231b=dashHTML;
dashHTML=function(){var h=dashHTMLV231b.apply(this,arguments);try{var n=ztBuchen()?zettel().length:0;if(n)h=h.replace('<h2>Im Büro erledigen</h2><div class="todos">',function(m){return m+'<button class="todo" data-act="zt-bilanz"><b>'+n+'</b><span>Belege buchen<small>Kassenzettel und Rechnungen von Lieferanten</small></span>'+I.chevR+'</button>'})}catch(e){}return h};
/* Anhang aus einer E-Mail: ohne geöffnete Buchhaltung in die Ablage */
var buMailKnopfV231=buMailKnopf;
buMailKnopf=function(m){if(isAdmin()&&bilKeyRec()&&BILK.k1)return buMailKnopfV231.apply(this,arguments);return pFinanzen()&&buMailAnh(m.anh).length?'<div class="actions" style="margin:10px 0 0"><button type="button" class="btn" data-act="zt-mail" data-id="'+esc(m.id)+'">'+I.beleg+'Als Beleg ablegen</button></div>':''};
async function zettelAusMail(id){var m=rec(id);if(!m)return;toast('Anhang wird geladen …');var p=await peRoh(m),F=buMailAnh(p.anh).map(function(x){return new File([peU8(x.bin)],x.name||'Beleg',{type:x.typ||''})});if(!F.length){toast('Der Anhang ist in der Nachricht nicht mehr vorhanden.');return}zettelDateien(F)}

/* ---------- «Neu erfassen» ---------- */
var newDialogV231=newDialog;
newDialog=function(){var r=newDialogV231.apply(this,arguments);
  try{var g=document.querySelector('#scrim .nfwege'),k;if(g&&!g.querySelector('[data-act="zt-start"]')){var t='<button class="tile" data-act="zt-start">'+I.beleg+'<b>Beleg</b><span>Kassenzettel oder Rechnung fotografieren. Die App liest ihn.</span></button>';k=g.querySelector('[data-act="nf-kal"]');if(k)k.insertAdjacentHTML('beforebegin',t);else g.insertAdjacentHTML('beforeend',t)}}catch(e){console.warn(e)}
  return r};

document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="zt-"],#bbOhne');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act,z,D;
  if(b.id==='bbOhne'){if(isAdmin())return;b.disabled=true;ocrEnde();return}
  ev.preventDefault();ev.stopPropagation();
  if(act==='zt-start'){closeDialog();zettelNeu(!isPC())}
  else if(act==='zt-foto')zettelNeu(true);
  else if(act==='zt-datei')zettelNeu(false);
  else if(act==='zt-ok'){b.disabled=true;zettelOk().catch(function(e){console.error(e);b.disabled=false;toast('Das hat nicht geklappt. Bitte erneut versuchen.')})}
  else if(act==='zt-skip')zettelNaechste();
  else if(act==='zt-auf'){z=rec(b.dataset.id);if(z){ZT=null;var zid=z.id;datFuellen(z).then(function(zz){zettelOeffnen(zettelD(zz),zid)})}}
  else if(act==='zt-weg'){z=rec(ZT.id);closeDialog();if(z&&z.bez==='kasse'&&kbHalt(z.kd||z.datum,{w:'zweg',id:z.id}))return;if(z)confirmDialog('Beleg löschen?','Der Beleg wird mit seinem Bild gelöscht.','Löschen',function(){delRec(z);refreshView();toast('Gelöscht')},true)}
  else if(act==='zt-gross')b.classList.toggle('auf');
  else if(act==='zt-jetzt'){D=zettelStand();var f=ztBetragSetzen(D);if(f)return zettelDialog(f);if(ZT.id)D.zettel=ZT.id;if(D.bez==='offen'||D.fael)D.fael=D.fael||'';ZT=null;BU.reihe=[];closeDialog();buBelegOeffnen(D)}
  else if(act==='zt-buchen'){if(bilGesperrt())return;z=rec(b.dataset.id);if(z){var zid2=z.id;datFuellen(z).then(function(zz){var D2=zettelD(zz);D2.zettel=zid2;BU.reihe=[];buBelegOeffnen(D2)})}}
  else if(act==='zt-bilanz')ztZurBilanz();
  else if(act==='zt-paket'){b.disabled=true;zettelPaket().catch(function(e){console.error(e);toast('Das hat nicht geklappt. Bitte erneut versuchen.')}).then(function(){b.disabled=false})}
  else if(act==='zt-mail'){b.disabled=true;zettelAusMail(b.dataset.id).catch(function(e){b.disabled=false;toast(egFehlerText(e))})}},true);
document.addEventListener('change',function(ev){var t=ev.target;if(!t)return;if(t.dataset&&t.dataset.zt==='monat'){ZT_MONAT=t.value;stay()}else if(t.id==='ztBez'&&ZT){zettelStand();zettelDialog()}});
/* Computer: Dateien auf die Seite ziehen */
document.addEventListener('dragover',function(ev){if(S.view==='home'&&S.tab==='belege'&&Auth.unlocked&&ev.dataTransfer&&Array.prototype.indexOf.call(ev.dataTransfer.types||[],'Files')>=0)ev.preventDefault()});
document.addEventListener('drop',function(ev){if(S.view!=='home'||S.tab!=='belege'||!Auth.unlocked||$('#scrim'))return;var f=ev.dataTransfer&&ev.dataTransfer.files;if(!f||!f.length)return;ev.preventDefault();zettelDateien(f)});

