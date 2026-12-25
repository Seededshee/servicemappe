/* ⟪Baustein zurueck2222⟫ */
/* ===== 2.22.2: Zurück-Taste führt zur vorherigen Seite =====
   Jeder Seitenwechsel (unten, Seitenleiste, Mehr › …, Kacheln, E-Mail-Ordner, Kalender «Termine verteilen»,
   Dokumente-Ansicht) merkt sich die verlassene Seite mit offener Ansicht, Unterseite und Scrollstand.
   Zurück schliesst zuerst Menüs, das E-Mail-Ordnermenü und Dialoge, geht dann innerhalb der Seite zurück
   (Servicegang › Auftrag › Kunde …), dann zur vorherigen Seite und zuletzt auf «Heute».
   Dabei wird nichts gespeichert oder verworfen: Die Seiten entstehen neu aus den gespeicherten Daten.
   Dialoge mit ungespeicherten Eingaben (mit Knopf zum Speichern oder Senden) schliessen nicht beim ersten
   Zurück: Ein Hinweis erscheint, erst ein zweites Zurück innert 4 Sekunden verwirft die Eingaben.
   Im Browser hat jeder gemerkte Schritt einen Eintrag im Verlauf, damit die Zurück-Taste des Browsers passt. */
var NV={h:[],aus:false,warn:0,skip:0};
function nvBild(){var pe=null;try{if(typeof PE!=='undefined')pe={o:PE.ordner||'',k:PE.konto||'',q:PE.q||'',s:!!PE.suchen,kf:PE.kf||null}}catch(e){}
  var sc=null;try{sc=scrSnap()}catch(e){}
  return {tab:S.tab,view:S.view,id:S.id,eid:S.eid,section:S.section,asec:S.asec,sgAbr:!!S.sgAbr,aview:S.aview,kmSeite:S.kmSeite,
    admSub:S.admSub||null,admDir:S.admDir||null,kalView:S.kalView||'',dview:S.dview||'',q:S.q||'',stack:(S.stack||[]).slice(),pe:pe,scr:sc}}
function nvKey(b){return [b.tab,b.view,b.id||'',b.eid||'',b.kmSeite||'',b.admSub||'',b.admDir||'',b.kalView||'',b.dview||'',b.pe?b.pe.o:'',b.pe&&b.pe.kf?b.pe.kf.id:''].join('|')}
/* t: Ziel-Tab (navTo, switchTab); ohne t: Unterseite derselben Seite */
function nvMerk(t){if(NV.aus)return;try{if(!Auth.unlocked)return;
    if(t!=null&&S.view==='home'&&!(S.stack||[]).length&&S.tab===t&&!S.admSub&&!S.admDir)return;   /* derselbe Tab nochmals */
    var b=nvBild(),l=NV.h[NV.h.length-1];
    if(l&&nvKey(l)===nvKey(b)){NV.h[NV.h.length-1]=b;return}
    NV.h.push(b);if(NV.h.length>80)NV.h.splice(0,NV.h.length-80);histPush('nv')}catch(e){}}
function nvZurueck(){var b=NV.h.pop();if(!b)return false;NV.aus=true;
  try{try{closeDialog()}catch(e){}
    S.tab=b.tab;S.view=b.view;S.id=b.id;S.eid=b.eid;S.section=b.section;S.asec=b.asec;S.sgAbr=b.sgAbr;S.aview=b.aview;S.kmSeite=b.kmSeite;
    S.admSub=b.admSub;S.admDir=b.admDir;S.kalView=b.kalView;S.dview=b.dview;S.q=b.q||'';S.stack=b.stack||[];S.delMode=false;
    if(b.pe&&typeof PE!=='undefined'){PE.ordner=b.pe.o;PE.konto=b.pe.k;PE.q=b.pe.q;PE.suchen=b.pe.s;PE.kf=b.pe.kf||null}
    render();try{scrBack(b.scr,true)}catch(e){}}
  catch(e){console.warn('Zurück',e)}
  finally{NV.aus=false}
  return true}
/* Browser: ein Zurück, das die App selbst auslöst (z. B. Ordnermenü per Tippen geschlossen), nicht nochmals auswerten */
function nvSkip(){if(NV.skip>0){NV.skip--;return true}return false}
/* E-Mail-Ordnermenü offen: schliessen */
function nvDrawer(){try{if(typeof yxDrOffen==='function'&&yxDrOffen()){yxDrZu(true);return true}}catch(e){}return false}

/* ---------- Dialoge mit ungespeicherten Eingaben ---------- */
var NVW=typeof WeakMap!=='undefined'?new WeakMap():null;
function nvWert(el){var t=(el.type||'').toLowerCase();return t==='checkbox'||t==='radio'?(el.checked?'1':'0'):String(el.value==null?'':el.value)}
function nvFelder(root){return Array.prototype.slice.call(root.querySelectorAll('input,textarea,select')).filter(function(el){var t=(el.type||'').toLowerCase();
  return !el.disabled&&!el.readOnly&&['hidden','search','file','button','submit','reset','range','color'].indexOf(t)<0})}
function nvDlgMerk(root){if(!NVW||!root)return;try{nvFelder(root).forEach(function(el){if(!NVW.has(el))NVW.set(el,nvWert(el))})}catch(e){}}
function nvDlgGeaendert(){var s=document.getElementById('scrim');if(!s||!NVW)return false;
  var speichern=Array.prototype.some.call(s.querySelectorAll('.foot .btn.primary,.foot .primary'),function(b){return !b.disabled&&b.offsetParent!==null});
  if(!speichern)return false;
  return nvFelder(s).some(function(el){return NVW.has(el)&&NVW.get(el)!==nvWert(el)})}
function nvDlgSchutz(){try{if(!nvDlgGeaendert()){NV.warn=0;return false}var n=Date.now();if(n-NV.warn<4000){NV.warn=0;return false}
    NV.warn=n;toast('Eingaben sind noch nicht gespeichert. Nochmals «Zurück» verwirft sie.');return true}catch(e){return false}}
var openDialogV2222=openDialog;openDialog=function(){var r=openDialogV2222.apply(this,arguments);NV.warn=0;try{nvDlgMerk(document.getElementById('scrim'))}catch(e){}return r};
/* Felder, die erst später im Dialog erscheinen: Ausgangswert beim ersten Antippen merken */
document.addEventListener('focusin',function(ev){var t=ev.target;if(!NVW||!t||!t.closest)return;var s=t.closest('#scrim');if(s&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&!NVW.has(t))NVW.set(t,nvWert(t))},true);

/* ---------- Unterseiten merken (Klicks vor den eigentlichen Handlern) ---------- */
document.addEventListener('click',function(ev){if(!Auth.unlocked)return;var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="kal-view"],[data-act="dview"],[data-act="ek-seite"],[data-act="pe-seite"]');if(!b||b.disabled)return;
  var a=b.dataset.act,v=b.dataset.v||'';
  if(a==='kal-view'&&v!==(S.kalView||''))nvMerk();
  else if(a==='dview'&&v!==(S.dview||''))nvMerk();
  else if((a==='ek-seite'||a==='pe-seite')&&v!==(S.kmSeite||''))nvMerk()},true);

/* Neue Anmeldung, Sperren: Verlauf leeren */
var histInitV2222=histInit;histInit=function(){NV.h=[];NV.warn=0;return histInitV2222.apply(this,arguments)};
var lockAppV2222=lockApp;lockApp=function(){NV.h=[];try{if(typeof yxDrZu==='function')yxDrZu(true)}catch(e){}return lockAppV2222.apply(this,arguments)};

