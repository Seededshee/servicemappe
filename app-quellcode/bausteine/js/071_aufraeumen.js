/* ⟪Baustein aufraeumen222⟫ */
/* ===== 2.22: Aufräumen =====
   Kamera prüfen: nur die Live-Kamera (QR-Codes, Messenger), mit Grund und Hilfe. Fotos laufen über die Kamera-App des Geräts
   und brauchen keinen Test (2.22.1: Foto-Test entfernt, er war doppelt).
   Firma enthält nur noch Firmenangaben: Ferientage gibt es pro Person unter Mitarbeiter › Arbeitszeit (2.22.1: ohne zweites
   Feld für alle), die Euro-Umrechnung unter Rechnungswesen › Preise (patch.py nimmt beides aus der Firmenseite).
   Anleitung zur App: die Anleitung Messenger als eigener Eintrag daneben.
   Schulungsunterlagen: Hochladen für alle direkt im Fenster (wie Kunden-Info); löschen darf der Admin alle, sonst die eigenen. */
(function(){var st=document.createElement('style');st.textContent=
  '.camt{display:flex;flex-direction:column;gap:10px;margin:8px 0 0}.camtz{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}'+
  '.camtz b{display:block;font-size:15px}.camtz small{display:block;color:var(--ink-3);font-size:13px;margin-top:2px}.camtz .btn{flex:none}'+
  '.camerg{display:block;margin-top:6px;font-size:14px;font-weight:600}.camerg.ok{color:var(--ok)}.camerg.err{color:var(--warn)}'+
  '.camhilfe{margin:10px 0 0}.camtech{margin:12px 0 0}.camtech summary{cursor:pointer;color:var(--ink-3);font-size:14px;min-height:36px;display:flex;align-items:center;gap:6px;list-style:none}'+
  '.camtech summary::-webkit-details-marker{display:none}.camtech summary::before{content:"\\25B8";font-size:12px}.camtech[open] summary::before{content:"\\25BE"}'+
  '.anlblk+.anlblk{margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}.anlblk h3{margin:0 0 4px;font-size:16px}';
  document.head.appendChild(st)})();

/* ---------- Kamera prüfen ---------- */
var CAM_ERG={live:null,liveArt:''};
function camErgHTML(t,ok){return t?'<span class="camerg '+(ok?'ok':'err')+'">'+(ok?'✓ ':'✗ ')+esc(t)+'</span>':''}
function camHilfeHTML(){var a=CAM_ERG.liveArt;if(!a||a==='ok')return '';var nativ=false;try{nativ=typeof capNativ==='function'&&capNativ()}catch(e){}
  if(a==='gesperrt'){if(nativ)return '<div class="note warn camhilfe">Die Live-Kamera ist für die App gesperrt. Erlauben unter: Einstellungen › Apps › David’s APP › Berechtigungen › Kamera.'+
      (typeof capHat==='function'&&capHat('Ablage')?'<div class="actions" style="margin-top:8px"><button type="button" class="btn sm" data-act="cam-einst">Einstellungen der App öffnen</button></div>':'')+'</div>';
    return '<div class="note warn camhilfe">Der Browser sperrt die Kamera für diese Seite. Erlauben: Schloss-Symbol neben der Adresse › Kamera › Erlauben. Danach nochmals testen.</div>'}
  if(a==='fehlt')return '<div class="note camhilfe">Hier gibt es keine Live-Kamera, zum Beispiel weil die App als Datei geöffnet ist. Fotos gehen trotzdem. Für QR-Codes und den Messenger die App verwenden.</div>';
  return '<div class="note warn camhilfe">Die Kamera liess sich nicht öffnen. Vielleicht nutzt gerade eine andere App die Kamera. Diese schliessen und nochmals testen.</div>'}
if(typeof Cam==='object'&&Cam){
  Cam.diag=async function(){var L=[];try{L=await Cam.report()}catch(e){}
    var l=CAM_ERG.live;
    openDialog('<h2>Kamera prüfen</h2><div class="camt">'+
      '<div class="camtz"><div><b>Live-Kamera in der App</b><small>QR-Code beim Einrichten eines Geräts und die Kamera im Messenger.</small>'+(l?camErgHTML(l.t,l.ok):'')+'</div><button type="button" class="btn" data-act="cam-test">Testen</button></div></div>'+
      camHilfeHTML()+
      '<details class="camtech"><summary>Technische Angaben</summary><dl class="camrep">'+L.map(function(r){return '<dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd>'}).join('')+(CAM_ERG.err?'<dt>Meldung</dt><dd class="notr">'+esc(CAM_ERG.err)+'</dd>':'')+'</dl></details>'+
      '<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{center:true})};
  /* «Testen» bei der Live-Kamera: Ergebnis mit Grund */
  document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="cam-test"],[data-act="cam-einst"]');if(!b)return;ev.preventDefault();ev.stopPropagation();
    if(b.dataset.act==='cam-einst'){var _f=function(){toast('Einstellungen liessen sich nicht öffnen.')};try{Promise.resolve(capRufen('Ablage','appEinstellungen',{})).catch(_f)}catch(e){_f()}return}
    b.disabled=true;Cam.ask().then(function(r){CAM_ERG.liveArt=r;CAM_ERG.err=r==='ok'?'':(Cam.err||'');CAM_ERG.live=r==='ok'?{t:'geht',ok:true}:{t:r==='gesperrt'?'gesperrt':'geht hier nicht',ok:false};Cam.diag()},function(){b.disabled=false})},true)}
if(typeof mehrHTML==='function'){var mehrHTMLV222a=mehrHTML;mehrHTML=function(){var h=mehrHTMLV222a.apply(this,arguments);
  h=h.replace('<small>Erlaubnis und Fotoapparat testen</small>','<small>Live-Kamera für QR-Codes und Messenger testen</small>');
  /* Anleitungen: eine Zeile führt zu beiden Anleitungen */
  h=h.replace(/<button class="mrow" data-act="fbxdoc-dlg">[\s\S]*?<\/button>/,'').replace('<b>Anleitung zur App</b><small>Kurz erklärt, mit Bildern (PDF)</small>','<b>Anleitung zur App</b><small>App und Messenger, mit Bildern (PDF)</small>');
  return h}}

/* ---------- Anleitung zur App mit der Anleitung Messenger ---------- */
function anlMsgHTML(){var b='';try{b=fbxDocB64()}catch(e){}if(!b)return '';
  return '<div class="anlblk"><h3>Briefanger (Messenger)</h3><p class="hint" style="margin:0 0 10px">Einrichten, einladen, Fotos, Sprachnotizen und Sicherheit, mit Bildern. A4, 8 Seiten, '+(b.length*0.75/1048576).toFixed(1).replace('.',DZ())+' MB.</p>'+
    '<div class="menu"><button data-act="fbxdoc-open">'+I.eye+'<div>Anzeigen<span>Direkt in der App lesen, mit Suche</span></div></button><button data-act="fbxdoc-dl">'+I.pdf+'<div>Herunterladen (PDF)<span class="notr">'+esc(fbxDocName())+'</span></div></button></div></div>'}
function anlBeideHTML(){return '<div class="anlblk"><h3>App</h3><p class="hint" style="margin:0 0 10px">'+anlText()+'</p>'+anlMenuHTML()+'</div>'+anlMsgHTML()}
anlCardHTML=function(){return '<div class="card anlcard"><h2>Anleitung zur App</h2>'+anlBeideHTML()+'</div>'};
anlDialog=function(){openDialog('<h2>Anleitung zur App</h2>'+anlBeideHTML()+'<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>',{center:true})};

/* ---------- Firma: Ferientage unter Mitarbeiter › Arbeitszeit, Euro-Umrechnung unter Rechnungswesen › Preise ---------- */
function e2Inp(k,l,type,step,hint){var s=settings();return '<label class="fld"><span class="lab">'+l+'</span><input data-set="'+k+'" type="'+(type||'text')+'" value="'+esc(s[k])+'"'+(step?' step="'+step+'" inputmode="decimal"':'')+'>'+(hint?'<span class="fhint">'+hint+'</span>':'')+'</label>'}
function e2ArbeitszeitFirmaHTML(){return ''}   /* 2.22.1: Ferientage nur pro Person (Mitarbeiter › Arbeitszeit) */
function e2EuroCardHTML(){var c='CHF';try{c=CUR()}catch(e){}if(c!=='CHF')return '';
  return '<div class="card"><h2>Euro-Umrechnung bei der Bezahlung</h2><p class="hint" style="margin:0 0 8px">Zeigt bei Verkauf und Rechnung, wie viel Euro der Kunde bezahlt. Gilt für alle Geräte (nach dem Abgleich).</p><div class="grid">'+
    e2Inp('eurKurs','Umrechnungssatz: Euro für 1 Franken','number','0.0001','Leer: keine Beträge in Euro. Beispiel: 1.05 heisst 1 Franken = 1.05 Euro.')+e2Inp('eurKarteProz','Aufschlag bei Kreditkarte (%)','number','0.1','Standard 1.3 %. Gilt nur für Zahlungen in Euro.')+'</div></div>'}

/* ---------- Schulungsunterlagen: hochladen für alle ---------- */
function schulDarf(r){if(!r)return false;if(isAdmin())return true;var me=Auth.user&&Auth.user.id;return r.byId?r.byId===me:normLogin(r.by||'')===normLogin(userName())}
var SCHUL_DLG=false;
schulOpenList=function(){var l=schulList();SCHUL_DLG=true;
  openDialog('<h2>Schulungsunterlagen</h2><p class="hint" style="margin:0 0 10px">PDFs zum Lesen für alle. Hochladen kann jede Person.</p>'+(l.length?'<div class="kvlist">'+l.map(function(r){
    return '<div class="kvrow"><div class="kvt"><b>'+esc(r.name||'Dokument')+'</b><span>'+esc(fmtDate(isoOf(r.at)))+' · '+schulMB(r)+' MB'+(r.by?' · <span class="notr">'+esc(r.by)+'</span>':'')+'</span></div><div class="kvact"><button class="btn primary" data-act="schul-show" data-id="'+esc(r.id)+'">Öffnen</button>'+
      (schulDarf(r)?'<button class="linkbtn danger" data-act="schul-del" data-id="'+esc(r.id)+'">Löschen</button>':'')+'</div></div>'}).join('')+'</div>':'<p class="hint">Noch keine Schulungsunterlagen abgelegt.</p>')+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button><button class="btn primary" data-act="schul-up">'+I.upload+'PDF hochladen</button></div>',{wide:true})};
schulUpload=function(){
  var inp=document.createElement('input');inp.type='file';inp.accept='application/pdf,.pdf';inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',async function(){var f=inp.files&&inp.files[0];inp.remove();if(!f)return;
    if(!/pdf$/i.test(f.name)&&f.type!=='application/pdf'){toast('Bitte eine PDF-Datei wählen.');return}
    if(f.size>25*1024*1024){toast('Die Datei ist zu gross (max. 25 MB).');return}
    try{var buf=new Uint8Array(await f.arrayBuffer()),now=Date.now();
      var r={id:'schul_'+now.toString(36)+'_'+Math.floor(Math.random()*1e6).toString(36),kind:'schulung',name:f.name.replace(/\.pdf$/i,''),size:f.size,at:now,by:userName(),byId:Auth.user?Auth.user.id:'',data:b64e(buf),createdAt:now,updatedAt:now};
      Store.cases.set(r.id,r);touch(r,{now:true});audit('Schulungsunterlage abgelegt: '+r.name);toast('Schulungsunterlage abgelegt');
      if(SCHUL_DLG&&document.querySelector('#scrim'))schulOpenList();else render()}
    catch(e){console.error(e);toast('Die Datei konnte nicht gespeichert werden.')}});
  inp.click()};
schulDel=function(id){var r=rec(id);if(!r||!schulDarf(r))return;var imDlg=SCHUL_DLG&&!!document.querySelector('#scrim');
  confirmDialog('Schulungsunterlage löschen?','„'+esc(r.name||'Dokument')+'“ wird auf allen Geräten entfernt.','Löschen',function(){delRec(r);audit('Schulungsunterlage gelöscht: '+(r.name||''));toast('Gelöscht');if(imDlg)schulOpenList();else render()},true)};
var schulCardV222=schulCard;schulCard=function(){var h=schulCardV222.apply(this,arguments);return h.replace('PDFs für die Schulung, für alle unter Mehr → Schulungsunterlagen. Nur der Admin lädt hoch und löscht. Ideal unter 10 MB, sonst wird der Abgleich langsam.','PDFs für die Schulung, für alle unter Mehr › Schulungsunterlagen. Hochladen kann jede Person, löschen kann der Admin alle, die anderen ihre eigenen. Ideal unter 10 MB, sonst wird der Abgleich langsam.')};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="dlg-close"],[data-act="schul-show"]');if(b)SCHUL_DLG=false},true);

/* ---------- 2.22.1: Erste Sprachwahl: Währungen und Hinweis gleich in der gewählten Sprache ----------
   Bisher zeigte die Auswahl vor dem ersten Start nur die Sprachnamen in der gewählten Sprache; Währungen und Hinweis
   blieben Deutsch, bis «Weiter» getippt war. Titel und Knopf bleiben mehrsprachig. */
if(typeof sprWahlHTML==='function'){var sprWahlHTMLV2221=sprWahlHTML;sprWahlHTML=function(){var h=sprWahlHTMLV2221.apply(this,arguments),l=SPRW.lang;if(!l)return h;
  try{h=h.replace(/<select id="sprCur">[\s\S]*?<\/select>/,function(){return '<select id="sprCur" class="notr">'+APP_CURS.map(function(c){return c[0]==='-'?'<option disabled>──────────</option>':
    '<option value="'+c[0]+'"'+(SPRW.cur===c[0]?' selected':'')+'>'+c[0]+' · '+esc(sprNameIn(c[0],'currency',c[1],l))+'</option>'}).join('')+'</select>'})}catch(e){}
  if(l==='de')h=h.replace('<span class="fhint nocur">','<span class="fhint nocur notr">');
  else if(typeof uiText==='function')try{h=h.replace(/<span class="fhint nocur">([\s\S]*?)<\/span>/,function(m,t){var x=null;try{x=uiText(t.replace(/\s+/g,' ').trim(),l)}catch(e){}
    return x?'<span class="fhint nocur notr"'+(/^(fa|ar)$/.test(l)?' dir="rtl"':'')+'>'+esc(x)+'</span>':m})}catch(e){}
  return h}}

