/* ⟪Baustein start227⟫ */
/* ===== 2.27: ruhiger Start für neue Firmen =====
   Am ersten Tag stand auf «Heute» alles gleichzeitig: Willkommen, Firmenname fehlt, Umsteigen, Bereich, Standort, fünf leere Listen und
   ganz unten die Beispieldaten; gelandet ist man zudem im Admin. Jetzt beginnt die App auf «Heute» und zeigt eines nach dem anderen:
   zuerst «Was machst du?», danach drei Schritte zum Abhaken. Sobald der erste Auftrag oder die erste Rechnung da ist (auch mit
   Beispieldaten), sieht die Seite aus wie immer. */
(function(){var st=document.createElement('style');st.textContent=
  '.stcard ol{list-style:none;margin:0;padding:0}.stcard li{display:flex;gap:12px;padding:14px 0;border-top:1px solid var(--line)}.stcard li:first-child{border-top:0;padding-top:4px}'+
  '.stcard .stn{flex:0 0 28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:600;background:var(--surface-2);border:1px solid var(--line-strong);color:var(--ink-2)}'+
  '.stcard li.ok .stn{background:var(--ok);border-color:var(--ok);color:var(--btn-ink)}.stcard li.ok .stn svg{width:16px;height:16px}'+
  '.stcard .stt{flex:1;min-width:0}.stcard .stt>b{display:block;line-height:28px}.stcard .stt>span{display:block;color:var(--ink-2)}.stcard li.ok .stt>span{display:none}'+
  '.stcard .actions{margin-top:10px}';
  document.head.appendChild(st)})();
function neueFirma(){try{return !!Auth.user&&isAdmin()&&!recs('auftrag').length&&!recs('uebersicht').length&&!recs('vorgang').length&&!recs('kaleintrag').length}catch(e){return false}}
function startSchritteHTML(){var fehlt='';try{fehlt=firmaFehlt()}catch(e){}var nk=recs('kunde').length;
  function li(n,ok,t,txt,btns){return '<li'+(ok?' class="ok"':'')+'><span class="stn" aria-hidden="true">'+(ok?I.check:n)+'</span><div class="stt"><b>'+t+'</b>'+(txt?'<span>'+txt+'</span>':'')+(btns?'<div class="actions">'+btns+'</div>':'')+'</div></li>'}
  return '<div class="card stcard" id="startCard"><h2>So geht es los</h2><ol>'+
    li(1,!fehlt,'Firma eintragen','Name, Adresse und IBAN stehen auf deinen Rechnungen.',fehlt?'<button type="button" class="btn primary" data-act="um-firma">Firma eintragen</button>':'')+
    li(2,nk>0,'Kunden','Neu erfassen oder aus Excel, Outlook, bexio und anderen übernehmen.',nk?'':'<button type="button" class="btn'+(fehlt?'':' primary')+'" data-act="new-kunde">'+I.plus+'Kunde erfassen</button><button type="button" class="btn" data-act="um-open">'+(I.umstieg||'')+'Daten übernehmen</button>')+
    li(3,false,'Erste Rechnung oder erster Auftrag','Direkt eine Rechnung, oder zuerst ein Auftrag mit Termin und Arbeitszeit.','<button type="button" class="btn'+(!fehlt&&nk?' primary':'')+'" data-act="nf-rechnung">'+I.invoice+'Rechnung schreiben</button><button type="button" class="btn" data-act="nf-auftrag">'+I.wrench+'Auftrag erfassen</button>')+
    '</ol></div>'}
var dashHTMLV227=dashHTML;
dashHTML=function(){if(!neueFirma())return dashHTMLV227.apply(this,arguments);
  try{var w=ansWillkommenHTML();return (w||startSchritteHTML())+probeAngebotHTML()}catch(e){console.warn(e);return dashHTMLV227.apply(this,arguments)}};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nf-auftrag"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();newDialog()},true);
/* «Umsteigen» steht in den drei Schritten; danach nur noch unter Admin, nicht mehr auf «Heute», sobald eigene Aufträge da sind */
var umHeuteHTMLV227=umHeuteHTML;umHeuteHTML=function(){try{if(recs('auftrag').some(function(a){return !a.probe}))return ''}catch(e){}return umHeuteHTMLV227.apply(this,arguments)};
/* «Von wo aus startest du?» erst, wenn es Fahrten zu Kunden gibt */
var standortFrageHTMLV227=standortFrageHTML;standortFrageHTML=function(){try{if(!recs('einsatz').length)return ''}catch(e){}return standortFrageHTMLV227.apply(this,arguments)};
/* Startseite nach der Anmeldung: neue Firmen und wer allein arbeitet beginnen auf «Heute», Admins im Team wie bisher im Admin */
function startReiter(){if(!isAdmin())return 'dash';try{if(neueFirma()||ansicht().allein===true)return 'dash'}catch(e){}return 'admin'}
/* Beim Einrichten keine Meldung «Gerätenummer geändert» */
var nummerCheckV227=nummerCheck;nummerCheck=function(){try{if(neueFirma()&&!recs('kunde').length){lsSet('servicemappe.lastNr',primaryId()===Dev.id()?'1':(primaryId2()===Dev.id()?'2':'-'));return}}catch(e){}return nummerCheckV227.apply(this,arguments)};

/* Preis je Einheit: «CHF 120.00 / h» versteht jede Sprache; eine Pauschale hat keine Einheit */
function proEinheit(e){e=String(e||'').trim();return !e?'':/^pausch/i.test(e)?' · '+esc(uiWort(e)):' / '+esc(uiWort(e))}
/* Rechnungspositionen in der Oberflächensprache: Gespeichert bleibt der deutsche Baustein («Anfahrt Servicegang 1 …», «Std.»),
   daraus entsteht das PDF in der Sprache des Kunden. Gezeigt wird er übersetzt. Von Hand Geschriebenes bleibt, wie es ist. */
function posZeig(p){var t=String((p&&p.text)||''),l=null;try{l=uiL()}catch(e){}
  if(!l||!t||!DOC_I18N[l]||!(p.kind==='anfahrt'||((p.key||p.src==='auto')&&!p.edited)))return t;
  var alt=DOCLG;try{DOCLG=l;return docTxtL(t)}catch(e){return t}finally{DOCLG=alt}}
/* Ein Wort mitten im Satz: übersetzt und, wo man Hauptwörter klein schreibt, klein */
function uiMitten(t){var l=null;try{l=uiL()}catch(e){}if(!l)return esc(t);var w=uiWort(t);return esc(w===t?w:w.charAt(0).toLowerCase()+w.slice(1))}

