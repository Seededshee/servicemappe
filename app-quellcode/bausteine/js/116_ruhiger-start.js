/* ⟪Baustein start231⟫ */
/* ===== 2.31: Ruhiger Start =====
   In den ersten Minuten meldeten sich Firmenname, Standort, Backup, Extra-Backup und «Für andere Geräte» einzeln, teils als Fenster mitten in der
   Arbeit. Jetzt steht alles in einer kleinen Liste «Noch einrichten» auf «Heute»: antippen und erledigen, oder mit × weglegen.
   «Heute» zeigt nur, was es gibt: Leere Abschnitte und Zeilen mit 0 fallen weg.
   Erster Start: Sprache und Währung sind nach dem Gerät vorgeschlagen, der Knopf zum Weitergehen steht immer unten im Bild. */
(function(){var st=document.createElement('style');st.textContent=
  '.tiles .tile[hidden],.fldrow .btn[hidden],.seg button[hidden]{display:none!important}'+
  '.sprfuss{position:fixed;left:0;right:0;bottom:0;z-index:6;background:var(--surface);border-top:1px solid var(--line);box-shadow:0 -6px 20px rgba(0,0,0,.08);padding:12px 18px calc(12px + var(--sab,0px))}'+
  '.sprfuss>div{max-width:440px;margin:0 auto;display:flex;gap:10px;align-items:center}.sprfuss .btn.primary{flex:1;margin:0}.sprfuss .sprw{flex:0 0 auto;margin:0;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lock:has(.sprfuss){padding-bottom:110px}'+
  '.einr{padding:0;margin-bottom:18px;overflow:hidden}.einr>summary{display:flex;align-items:center;gap:10px;padding:16px 18px;cursor:pointer;list-style:none;font-weight:600}.einr>summary::-webkit-details-marker{display:none}'+
  '.einr>summary>svg{width:20px;height:20px;margin-inline-start:auto;color:var(--ink-3);transition:transform .15s}.einr[open]>summary>svg{transform:rotate(90deg)}[dir=rtl] .einr>summary>svg{transform:rotate(180deg)}[dir=rtl] .einr[open]>summary>svg{transform:rotate(90deg)}'+
  '.mterm .kvrow{padding:12px 18px;border-top:1px solid var(--line);border-bottom:0;margin:0}'+
  '.einr .erz{display:flex;align-items:stretch;border-top:1px solid var(--line);padding-inline-start:18px}.einr .erz .surow{border-bottom:0;padding-inline-end:14px}'+
  '.einr .erweg{flex:0 0 48px;border:0;background:none;color:var(--ink-3);cursor:pointer;display:flex;align-items:center;justify-content:center}.einr .erweg svg{width:18px;height:18px}.einr .erz.fest .surow{padding-inline-end:18px}'+
  '@media (min-width:900px){.dash2.eins{grid-template-columns:minmax(0,1fr)}.dash2.eins>div{max-width:760px}}';
  document.head.appendChild(st)})();

/* ---------- Sprache und Währung vorschlagen ---------- */
var LAND_CUR={CH:'CHF',LI:'CHF',GB:'GBP',US:'USD',CA:'CAD',AU:'AUD',NZ:'NZD',SE:'SEK',NO:'NOK',DK:'DKK',IS:'ISK',PL:'PLN',CZ:'CZK',HU:'HUF',RO:'RON',BA:'BAM',RS:'RSD',MK:'MKD',AL:'ALL',TR:'TRY',RU:'RUB',UA:'UAH',IR:'IRR',IN:'INR',CN:'CNY',HK:'HKD',MO:'MOP',TW:'TWD',JP:'JPY',KR:'KRW',TH:'THB',PH:'PHP',ZA:'ZAR',NG:'NGN',GH:'GHS',KE:'KES',NE:'XOF',LY:'LYD',EG:'EGP',MA:'MAD',DZ:'DZD',TN:'TND',SA:'SAR',AE:'AED',QA:'QAR',KW:'KWD',BH:'BHD',OM:'OMR',JO:'JOD',LB:'LBP',IQ:'IQD',SY:'SYP',YE:'YER',SD:'SDG',MR:'MRU',MX:'MXN',AR:'ARS',BR:'BRL',CO:'COP',CL:'CLP',PE:'PEN',AF:'AFN',LS:'LSL',NA:'NAD'};
'DE AT FR IT ES PT NL BE LU FI IE GR SK SI HR ME XK EE LV LT MT CY'.split(' ').forEach(function(x){LAND_CUR[x]='EUR'});
function sprVorschlag(){var L=(navigator.languages&&navigator.languages.length?[].slice.call(navigator.languages):[navigator.language||'']),gleich={no:'nb',nn:'nb',fil:'tl'},r=null,land='';
  function cur(l,ld){var c=ld?LAND_CUR[ld]:null;return c&&APP_CURS.some(function(y){return y[0]===c})?c:langInfo(l)[3]}
  L.some(function(x){var t=String(x).split('-'),b=t[0].toLowerCase(),ld=t.slice(1).filter(function(y){return /^[A-Z]{2}$/i.test(y)})[0];ld=ld?ld.toUpperCase():'';if(!land)land=ld;b=gleich[b]||b;
    if(!langInfo(b)||(b==='zh'&&/^(CN|SG|Hans)$/i.test(t[t.length-1])))return false;r={l:b,c:cur(b,ld)};return true});
  return r||{l:'en',c:cur('en',land)}}
function sprWaehrung(l){var v=sprVorschlag();return v&&v.l===l?v.c:(langInfo(l)||[])[3]||'CHF'}
sprWahl=function(done){var v=null;SPRW.lang=uiLang();SPRW.cur=lsGet('davidsapp.waehrung')||(SPRW.lang?sprWaehrung(SPRW.lang):null);SPRW.oben=SPRW.lang;SPRW.erst=!SPRW.lang;
  if(!SPRW.lang){v=sprVorschlag();if(v){SPRW.lang=SPRW.oben=v.l;SPRW.cur=v.c}}if(!SPRW.cur)SPRW.cur='CHF';try{closeDialog()}catch(e){}
  function draw(){var y=window.scrollY||0,app=$('#app');app.innerHTML=lockShell(sprWahlHTML());
    var alt=$('#sprOk'),g=app.querySelector('.sprgrid'),li=langInfo(SPRW.lang),o=SPRW.oben&&g?g.querySelector('[data-spr="'+SPRW.oben+'"]'):null;if(alt)alt.remove();if(o)g.insertBefore(o,g.firstChild);if(!SPRW.erst){var wf=$('#sprCur'),wh=app.querySelector('h1');if(wf)wf.closest('.fld').remove();if(wh)wh.insertAdjacentHTML('beforebegin',anmZurueck().replace('anmz','anmzs'))}
    var f=document.createElement('div');f.className='sprfuss';f.innerHTML='<div>'+(SPRW.erst?'<button type="button" class="btn sprw" id="sprW"><span><span>Währung</span><span class="notr">: '+esc(SPRW.cur)+'</span></span></button>':'')+'<button type="button" class="btn primary" id="sprOk"'+(SPRW.lang?'':' disabled')+'>Weiter · Continue</button></div>';
    app.querySelector('.lock').appendChild(f);window.scrollTo(0,y);
    app.querySelectorAll('h1,#sprOk,label[for="sprCur"]').forEach(function(x){x.classList.add('notr')});
    if(SPRW.lang==='en'){var ht=app.querySelector('h1+p.hint');if(ht)ht.textContent='Choose the language for this device.'}
    if(SPRW.lang&&SPRW.lang!=='de'){var w=document.createTreeWalker(app,NodeFilter.SHOW_TEXT,null),n,N=[];while((n=w.nextNode()))N.push(n);N.forEach(function(x){try{uiNode(x,SPRW.lang)}catch(e){}})}   /* auch Untertitel und Stand in der gewählten Sprache */
    $$('.sprbtn').forEach(function(b){b.addEventListener('click',function(){SPRW.lang=b.dataset.spr;SPRW.cur=sprWaehrung(SPRW.lang);draw()})});
    var sc=$('#sprCur');if(sc)sc.addEventListener('change',function(){SPRW.cur=sc.value;draw()});
    if($('#sprW'))$('#sprW').addEventListener('click',function(){var s=$('#sprCur');if(s){s.scrollIntoView({block:'center',behavior:'smooth'});s.focus({preventScroll:true})}});
    $('#sprOk').addEventListener('click',function(){if(!SPRW.lang)return;lsSet('davidsapp.uilang',SPRW.lang);if(SPRW.erst||!lsGet('davidsapp.waehrung'))lsSet('davidsapp.waehrung',SPRW.cur||'CHF');CURC.v=null;
      try{document.documentElement.lang=SPRW.lang;document.documentElement.dir=/^(fa|ar)$/.test(SPRW.lang)?'rtl':'ltr'}catch(e){}window.scrollTo(0,0);festeTeile();done()})}
  draw()};
/* Unterschrift und Code-Foto stehen fest im Dokument. Nach einem Sprachwechsel (auch beim allerersten Start) blieben sie bisher in der alten
   Sprache, bis die App neu startete. */
var FEST=[];
['sigOverlay','scanOverlay'].forEach(function(id){var e=document.getElementById(id);if(!e)return;var w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT,null),n;
  while((n=w.nextNode()))if(/[A-Za-z]{2}/.test(n.nodeValue))FEST.push({n:n,v:n.nodeValue});
  [e].concat([].slice.call(e.querySelectorAll('[title],[aria-label],[placeholder]'))).forEach(function(x){['title','aria-label','placeholder'].forEach(function(a){var v=x.getAttribute(a);if(v)FEST.push({e:x,a:a,v:v})})})});
function festeTeile(){try{FEST.forEach(function(o){if(o.e)o.e.setAttribute(o.a,o.v);else if(document.contains(o.n)){o.n.__uiDe=null;o.n.__uiOut=null;o.n.nodeValue=o.v}});
  if(uiL())['sigOverlay','scanOverlay'].forEach(function(id){uiApply(document.getElementById(id))})}catch(e){console.warn(e)}}
/* Alles, was schon übersetzt dasteht, zuerst zurück auf Deutsch: Die neue Sprache geht immer vom deutschen Text aus */
function uiZurueck(){try{var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null),n;while((n=w.nextNode()))if(n.__uiDe!=null){var d=n.__uiDe,o=n.__uiOut;n.__uiDe=n.__uiOut=null;if(n.nodeValue===o)n.nodeValue=d}}catch(e){console.warn(e)}}
var uiRefreshV231=uiRefresh;uiRefresh=function(){festeTeile();uiZurueck();return uiRefreshV231.apply(this,arguments)};

/* ---------- Erste Seite: einfache Worte ---------- */
oeffNeuTeamHTML=function(){return '<button class="btn primary wide" data-act="oeff-neu-team">'+I.plus+'Neu anfangen</button>'+
  '<p class="hint" style="margin:8px 0 0">Für den allerersten Start, allein oder mit Mitarbeitenden. Kommst du von einem anderen Programm? Deine Daten übernimmst du danach in wenigen Schritten.</p>'};
var mkSchritt2V231=mkSchritt2;
mkSchritt2=function(){var r=mkSchritt2V231.apply(this,arguments);if(MK&&MK.oeffentlich)setTimeout(function(){try{var dl=document.querySelector('#scrim .dialog');if(!dl||!dl.querySelector('#mkVor'))return;
  var h=dl.querySelector('h2'),st=dl.querySelector('.mkstep'),n=dl.querySelector('.mkneu'),ok=dl.querySelector('#mkOk');if(h)h.textContent='Neu anfangen';if(st)st.remove();if(MK.modus==='neu'){
    if(n){n.className='mkneu';n.innerHTML='Wer bist du? Und mit welchem Passwort meldest du dich an?'}if(ok)ok.textContent='Weiter'}
  [].forEach.call(dl.querySelectorAll('label.lab'),function(l){if(l.textContent.trim()==='Neues Admin-Passwort')l.textContent='Passwort'})}catch(e){}},0);return r};
/* Der Wiederherstellungscode beim allerersten Konto */
var recoveryDialogV231=recoveryDialog;
recoveryDialog=function(codes,why){var r=recoveryDialogV231.apply(this,arguments);try{if(codes.length===1&&why==='Die Konten sind eingerichtet.'){var p=document.querySelector('#scrim .dialog h2+p'),h=document.querySelector('#scrim .dialog h2');
  if(p)p.innerHTML='Schreib ihn auf oder schick ihn dir. Damit kommst du wieder an deine Daten, wenn du das Passwort vergisst oder das Gerät weg ist. <b>Er wird nur jetzt gezeigt.</b>'}}catch(e){}return r};
/* Anmeldung: Wer allein arbeitet, braucht den Hinweis auf weitere Namen nicht */
var renderLockV231b=renderLock;
renderLock=async function(){var r=await renderLockV231b.apply(this,arguments);try{var w=document.querySelector('.lockwahl');if(w){var u=(await metaUsers()).filter(function(x){return !x.disabled});
  if(u.length===1&&JSON.parse(lsGet('davidsapp.ansicht.'+u[0].id)||'{}').allein===true)w.remove()}}catch(e){}return r};

/* ---------- Alter der Firma auf diesem Gerät ---------- */
var TAG_MS=86400000,VON_SELBST=false;   /* VON_SELBST: in dieser Sitzung ging schon ein Fenster von selbst auf */
function startAlter(){var t=+lsGet('davidsapp.start')||0;return t?Date.now()-t:9e15}
var teamNeuStartV231=teamNeuStart;
teamNeuStart=async function(){lsSet('davidsapp.start',String(Date.now()));var r=await teamNeuStartV231.apply(this,arguments);if(!lsGet('davidsapp.start'))lsSet('davidsapp.start',String(Date.now()));return r};
var nummerCheckV231=nummerCheck;
nummerCheck=function(){try{var jetzt=primaryId()===Dev.id()?'1':(primaryId2()===Dev.id()?'2':'-');if(startAlter()<TAG_MS&&lsGet('servicemappe.lastNr')==='-'&&jetzt==='1'){lsSet('servicemappe.lastNr','1');return}}catch(e){}return nummerCheckV231.apply(this,arguments)};
/* Wochen-Erinnerung an das Backup: in der ersten Woche genügt der Eintrag in der Liste */
var backupReminderV231=backupReminder;
backupReminder=function(){try{if(isPrimary()&&!lastExportAt()&&startAlter()<7*TAG_MS)return}catch(e){}return backupReminderV231.apply(this,arguments)};
var backupDialogV231=backupDialog;backupDialog=function(){VON_SELBST=true;return backupDialogV231.apply(this,arguments)};
/* Extra-Backup: frühestens einen Tag nach dem Start, und ohne Fenster mitten in der Arbeit */
var exbDueV231=exbDue;exbDue=function(){return (exbAt()||startAlter()>=TAG_MS)&&exbDueV231.apply(this,arguments)};
var EXB_AUTO=false,exbRunV231=exbRun;
exbRun=async function(auto){EXB_AUTO=!!auto;try{return await exbRunV231.apply(this,arguments)}finally{EXB_AUTO=false}};
function exbInListe(){lsSet('davidsapp.exbKopie',lsGet('servicemappe.exbName')||'1');if(S.view==='home'&&S.tab==='dash')stay()}
var exbDoneDialogV231=exbDoneDialog;exbDoneDialog=function(){if(!EXB_AUTO)return exbDoneDialogV231.apply(this,arguments);toast('Extra-Backup erstellt: '+(lsGet('servicemappe.exbName')||''));exbInListe()};
exbPendingDialog=function(){exbInListe()};
/* «Für andere Geräte»: erst nach zwei Tagen, nicht neben einem anderen Fenster und nicht, solange die Einrichtung offen ist */
var gwFaelligV231=gwFaellig;
gwFaellig=function(){if(VON_SELBST||startAlter()<2*TAG_MS)return false;if(startAlter()<7*TAG_MS&&einrListe().length)return false;return gwFaelligV231.apply(this,arguments)};
/* Standort: Bei nur einem Ort gibt es nichts zu fragen */
var standortFrageHTMLV231=standortFrageHTML;standortFrageHTML=function(){try{if(anfBasen().length<2)return ''}catch(e){}return standortFrageHTMLV231.apply(this,arguments)};

/* ---------- Liste «Noch einrichten» ---------- */
function einrStand(){var o=null;try{o=JSON.parse(lsGet('davidsapp.einr.'+Auth.user.id)||'null')}catch(e){}return o&&typeof o==='object'?o:{}}
function einrMerken(p){try{lsSet('davidsapp.einr.'+Auth.user.id,JSON.stringify(Object.assign(einrStand(),p)))}catch(e){}}
function preiseOffen(s){return !s.preiseOk&&+(s.ansaetze||[])[0]===120&&+(s.ansaetze||[])[1]===160&&+s.anfahrtProH===50}
function einrListe(){if(!Auth.user||!Auth.unlocked)return [];var L=[],w=einrStand().weg||{},s=settings(),f='',a=isAdmin()&&!isLehrling();
  if(a){try{f=firmaFehlt()}catch(e){}
    if(f)L.push({k:'firma',ic:'home',t:'Firma eintragen',s:'Name, Adresse und IBAN stehen auf deinen Rechnungen.',fest:1});
    else if(!s.iban&&!w.iban)L.push({k:'iban',ic:'invoice',t:/^(CHF|EUR)$/.test(CUR())?'IBAN eintragen':'IBAN oder Bankverbindung (für Zahlungen)',s:'Damit der Kunde weiss, wohin er zahlen soll.'});
    if(preiseOffen(s)&&!w.preise)L.push({k:'preise',ic:'sliders',t:'Preise festlegen',s:'Stundenansatz und Anfahrt. Damit rechnet die App.'})}
  try{if(!SCHN.hat.pin&&!SCHN.hat.finger&&!w.schnell)L.push({k:'schnell',ic:'lock',t:SCHN.stand&&SCHN.stand.geht?fingerWort():'PIN festlegen',s:'Nach einer Pause brauchst du dann kein Passwort.'})}catch(e){}
  if(a&&!lastExportAt()&&(isPrimary()||pseudoP1())&&!w.backup)L.push({k:'backup',ic:'download',t:'Backup erstellen',s:'Eine Kopie deiner Daten, falls das Gerät kaputt oder verloren geht.'});
  if(a&&lsGet('davidsapp.exbKopie'))L.push({k:'extra',ic:'download',t:'Extra-Backup kopieren',s:'Die Datei liegt im Download-Ordner. Kopiere sie auf einen USB-Stick oder ein Netzlaufwerk.',n:lsGet('davidsapp.exbKopie')});
  return L}
function einrHTML(){var L=einrListe();if(!L.length)return '';var o=einrStand(),auf=o.auf!=null?!!o.auf:(startAlter()<2*TAG_MS||L[0].k==='firma');
  return '<details class="card einr" id="einr"'+(auf?' open':'')+'><summary><span>Noch einrichten</span> <span class="cnt">'+L.length+'</span>'+I.chevR+'</summary>'+L.map(function(x){
    return '<div class="erz'+(x.fest?' fest':'')+'"><button type="button" class="surow" data-act="er-go" data-k="'+x.k+'">'+(I[x.ic]||I.check)+'<span><b>'+x.t+'</b><small>'+x.s+'</small>'+(x.n&&x.n!=='1'?'<small class="notr">'+esc(x.n)+'</small>':'')+'</span></button>'+
      (x.fest?'':'<button type="button" class="erweg" data-act="er-weg" data-k="'+x.k+'" aria-label="Ausblenden" title="Ausblenden">'+I.xmark+'</button>')+'</div>'}).join('')+'</details>'}
document.addEventListener('toggle',function(ev){var t=ev.target;if(t&&t.classList&&t.classList.contains('mterm'))S.mtAuf=t.open;if(t&&t.id==='einr'&&Auth.user&&(einrStand().auf==null||!!einrStand().auf!==t.open))einrMerken({auf:t.open?1:0})},true);
function preiseDialog(){var s=settings(),A=s.ansaetze||[];
  function f(id,l,v,h){return '<label class="fld"><span class="lab">'+l+'</span><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" value="'+esc(v===''||v==null?'':String(v))+'">'+(h?'<span class="fhint">'+h+'</span>':'')+'</label>'}
  openDialog('<h2>Preise</h2><p class="hint">'+(+s.mwst>0?'Endpreise inkl. MWST. ':'')+'Später ändern: Admin › Rechnungswesen › Preise.</p>'+
    f('pdA','Stundenansatz A (CHF pro Stunde)',A[0])+f('pdB','Stundenansatz B (CHF pro Stunde)',+A[1]===+A[0]?'':A[1],'Freiwillig, zum Beispiel für Abend, Wochenende oder Notfall.')+f('pdF','Anfahrt pro Stunde (CHF)',s.anfahrtProH,'0 = die Anfahrt kostet nichts.')+
    '<p class="err" id="pdErr" role="alert"></p><div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button><button type="button" class="btn primary" data-act="er-preise">Speichern</button></div>',{center:true})}
function preiseSpeichern(){var a=num($('#pdA').value),b=num($('#pdB').value),f=num($('#pdF').value);if(!(a>0)){$('#pdErr').textContent='Bitte einen Betrag eintragen.';return}
  var s=settings();s.ansaetze=[a,b>0?b:a];s.anfahrtProH=f>0?f:0;s.preiseOk=Date.now();saveSettings(s);audit('Preise geändert');closeDialog();stay();toast('Gespeichert')}
function einrGehen(k){
  if(k==='firma'||k==='iban')firmaDialog();else if(k==='preise')preiseDialog();
  else if(k==='schnell'){if(SCHN.stand&&SCHN.stand.geht)fingerEin();else pinDialog()}
  else{var b=document.createElement('button');b.type='button';b.hidden=true;b.setAttribute('data-act',k==='extra'?(EXB.last?'exb-again':'er-extra'):'backup-now');document.body.appendChild(b);b.click();b.remove()}}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="er-"]');if(!b||!Auth.unlocked)return;var act=b.dataset.act,k=b.dataset.k;if(!/^er-(go|weg|preise|extra)$/.test(act))return;ev.preventDefault();ev.stopPropagation();
  if(act==='er-go')einrGehen(k);else if(act==='er-preise')preiseSpeichern();
  else if(act==='er-extra')openDialog('<h2>Extra-Backup kopieren</h2><p>Die Datei liegt im Download-Ordner. Kopiere sie auf einen USB-Stick oder ein Netzlaufwerk.</p><p class="notr"><b>'+esc(lsGet('davidsapp.exbKopie')||'')+'</b></p><div class="foot"><button type="button" class="btn" data-act="exb-now">Backup erstellen</button><button type="button" class="btn primary" data-act="er-weg" data-k="extra">Erledigt</button></div>',{center:true});
  else if(act==='er-weg'){if(k==='extra'){lsSet('davidsapp.exbKopie','');if($('#scrim'))closeDialog()}else{var w=einrStand().weg||{};w[k]=1;einrMerken({weg:w})}stay()}},true);
/* Ist schnelles Entsperren auf diesem Gerät möglich? Einmal nach dem Anmelden nachsehen, dann stimmt das Wort in der Liste */
var afterUnlockV231s=afterUnlock;
afterUnlock=async function(){var r=await afterUnlockV231s.apply(this,arguments);try{var vor=!!SCHN.stand;schnStand().then(function(st){if(!vor&&st&&st.geht&&S.view==='home'&&S.tab==='dash'&&!$('#scrim')&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||''))stay()})}catch(e){}return r};

/* ---------- «Heute»: nur zeigen, was es gibt ---------- */
function nrDoppelt(){var M={},D=[];recs('auftrag').forEach(function(a){var n=String(a.nr||'').trim().toUpperCase();if(!n||a.mergedInto)return;if(M[n])D.push((M[n].createdAt||0)>(a.createdAt||0)?M[n]:a);else M[n]=a});return D}
function heuteRuhig(h){var d=document.createElement('div');d.innerHTML=h;
  [].forEach.call(d.querySelectorAll('.dash2 .dsec'),function(s){var leer=null,T=null;[].forEach.call(s.children,function(c){if(c.classList.contains('emptyline'))leer=c;if(c.classList.contains('todos'))T=c});
    if(leer){if(leer.textContent!=='Heute stehen keine Termine mehr an.')s.remove();else{var n=s.querySelector('h2 .cnt');if(n)n.remove()}}
    else if(T){[].forEach.call(T.querySelectorAll('.todo'),function(b){var n=b.querySelector('b');if(n&&n.textContent.trim()==='0')b.remove()});if(!T.children.length)s.remove()}});
  /* Was gerade läuft, steht nicht nochmals unter «Heute» */
  var lauf={},H=[].filter.call(d.querySelectorAll('.dash2 .dsec'),function(s){var t=((s.querySelector('h2')||{}).firstChild||{}).nodeValue||'';t=t.trim();if(t==='Läuft gerade')[].forEach.call(s.querySelectorAll('.orow[data-id]'),function(o){lauf[o.dataset.id]=1});return t==='Heute'})[0];
  if(H){var weg=[].filter.call(H.querySelectorAll('.orow[data-id]'),function(o){return lauf[o.dataset.id]});weg.forEach(function(o){o.remove()});if(weg.length){var rest=H.querySelectorAll('.orow').length,hc=H.querySelector('h2 .cnt');if(!rest)H.remove();else if(hc)hc.textContent=rest}}
  var g=d.querySelector('.dash2'),e=einrHTML(),L=g&&g.children[0],R=g&&g.children[1];
  if(g&&isAdmin()){var D=nrDoppelt();if(D.length){var z=document.createElement('section');z.className='dsec red';z.innerHTML='<h2>Doppelte Auftragsnummer <span class="cnt">'+D.length+'</span></h2>'+D.slice(0,3).map(function(a){return orderRow(a,{act:'open-a',extra:'Diese Nummer gibt es schon. Bitte hier eine andere eintragen.'})}).join('');L.insertBefore(z,L.firstChild)}}
  if(e&&L){[].forEach.call(d.querySelectorAll('.umfirma'),function(x){x.remove()});var w=document.createElement('div');w.innerHTML=e;if(einrListe()[0].k==='firma')L.insertBefore(w.firstChild,L.firstChild);else L.appendChild(w.firstChild)}
  /* Die eigenen Termine stehen schon unter «Heute», «Morgen» und «Nächste Tage». Ist niemand sonst im Einsatz, folgt die Liste zum Verschieben und Löschen
     darum zugeklappt danach. «Zu benachrichtigen» steht bei den Aufgaben im Büro. So sieht man zuerst, was heute ansteht. */
  if(L&&Auth.user){var ich=Auth.user.id,fremd=recs('einsatz').some(function(e){return e.status!=='erledigt'&&e.termin&&e.termin.datum&&(e.zugewiesen||(e.mit&&e.mit.length))&&!sgHat(e,ich)});
    if(!fremd)[].forEach.call(d.querySelectorAll('.dsec'),function(s){var t=(((s.querySelector('h2')||{}).firstChild||{}).nodeValue||'').trim();
      if(t==='Meine Termine'&&!g.contains(s)&&s.querySelector('.orow'))s.remove();
      else if(t==='Meine Termine im Kalender'&&L.contains(s)){var w=document.createElement('details'),hd=s.querySelector('h2');w.className='card einr mterm';if(S.mtAuf)w.setAttribute('open','');w.innerHTML='<summary><span>Meine Termine im Kalender</span> <span class="cnt">'+((hd.querySelector('.cnt')||{}).textContent||'')+'</span>'+I.chevR+'</summary>';hd.remove();
        while(s.firstChild)w.appendChild(s.firstChild);s.remove();var ei=L.querySelector('#einr');if(ei&&ei!==L.firstElementChild)L.insertBefore(w,ei);else L.appendChild(w)}});
    var kb=d.querySelector('.kmauf');if(kb&&R&&!g.contains(kb))R.insertBefore(kb,R.firstChild)}
  if(R&&!R.children.length){R.remove();g.classList.add('eins')}
  /* Beim Ausprobieren mit Beispieldaten stehen zuerst die Beispiele, die Fragen zum Einrichten folgen darunter */
  if(probeAktiv())[d.querySelector('#ansWillkommen'),d.querySelector('.umheute'),d.querySelector('#einr')].forEach(function(x){if(x)d.appendChild(x)});
  return d.innerHTML}
var dashHTMLV231s=dashHTML;
dashHTML=function(){var h=dashHTMLV231s.apply(this,arguments);try{if(!neueFirma())return heuteRuhig(h);
  var n=ztBuchen()?zettel().length:0;if(n)h+='<section class="dsec"><h2>Im Büro erledigen</h2><div class="todos"><button class="todo" data-act="zt-bilanz"><b>'+n+'</b><span>Belege buchen<small>Kassenzettel und Rechnungen von Lieferanten</small></span>'+I.chevR+'</button></div></section>'}catch(e){console.warn(e)}return h};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ans-ok"],[data-act="ans-spaeter"]');if(b)setTimeout(function(){window.scrollTo(0,0)},30)},true);

/* Android: Wo die Dateien liegen, sagt die App beim ersten gespeicherten Dokument, nicht mehr gleich beim allerersten Start */
var ablAnbietenV231=ablAnbieten;
ablAnbieten=function(){try{if(!ABL._gefragt&&ablAndroid()&&!ablLs('info2911')){ablLs('info2911','1');ablLs('info231','offen')}}catch(e){}return ablAnbietenV231.apply(this,arguments)};
function ablErstInfo(n){setTimeout(function(){if(!Auth.unlocked||n>40)return ablLs('info231','offen');if($('#scrim'))return ablErstInfo(n+1);ablDialog(true)},n?1500:2200)}
var saveFileV231s=saveFile;
saveFile=async function(){var r=await saveFileV231s.apply(this,arguments);try{if(r&&ablAndroid()&&ablLs('info231')==='offen'){ablLs('info231',null);ablErstInfo(0)}}catch(e){}return r};

