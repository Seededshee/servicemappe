/* ⟪Baustein kurz231⟫ */
/* ===== 2.31: Rapport auf einer Seite =====
   Das Formular «Service-Auftrag» hat vier Seiten (am Handy rund zwölf Bildschirme). Für die meisten Einsätze genügt eine: wer und wo, Zeit, Arbeiten,
   Material, fertig oder nicht, Unterschrift. Danach fragt die App nach der Rechnung.
   Es sind dieselben Felder wie im ausführlichen Formular: Wechseln geht jederzeit, nichts geht verloren, ältere Versionen verstehen alles.
   Die Wahl «Kurz» oder «Ausführlich» gilt für dieses Gerät. Das PDF ist in der kurzen Form eine Seite im Stil der übrigen Dokumente (Arbeitsrapport);
   sobald ein Feld nur im ausführlichen Formular steht (Ersatzgerät, Zustand, Zubehör …), bleibt es beim zweiseitigen. */
var KR_SEC={id:'kurz',t:'Arbeitsrapport',short:'Rapport',special:'kurz'},KR={alle:false,neu:null,still:false};
(function(){var st=document.createElement('style');st.textContent=
  '.case.kr .rail,.case.kr .mnav,.case.kr .floatnav{display:none!important}.krseg{margin:0 0 18px}.krseg button{flex:1 1 0;min-height:40px}'+
  '.krb,.krkopf{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:16px 16px 18px;margin:0 0 12px}.krb>h2{font-size:18px;margin:0 0 12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.krb>h2 .krr{margin-inline-start:auto;font-weight:500;font-size:15px}'+
  '.krkopf h1{margin:0 0 4px}.krkopf .lead{margin:0 0 12px}.krknopf{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.krknopf .btn{min-height:44px;text-decoration:none}'+
  '.krkopf .note{margin:0 0 12px;white-space:pre-line}.kruhr{display:flex;align-items:center;flex-wrap:wrap;gap:10px 14px}.kruhr .clock{font-size:34px;line-height:1.1;margin:0;font-variant-numeric:tabular-nums}.kruhr .actions{margin:0;gap:8px}'+
  '.krb .check{margin:8px 0 0;min-height:48px;padding:6px 0;border-bottom:0}.krb .sal{border-bottom:0;padding:0}.krz{display:flex;align-items:center;gap:8px;margin:0 0 8px}.krz input{flex:1;min-width:0;min-height:48px;padding:8px 12px;border:0;border-bottom:1.5px solid var(--line-strong);border-radius:8px 8px 2px 2px;background:var(--field);font:inherit;font-size:16px;color:var(--ink)}'+
  '.krz .krx{flex:0 0 40px;width:40px;height:44px;border:0;background:none;color:var(--ink-3);font-size:22px;line-height:1;cursor:pointer;border-radius:8px}.krz .krmg{flex:0 0 64px;text-align:end}.krz .kre{color:var(--ink-3);font-size:14px;min-width:24px}'+
  '.krmat{padding:0 0 6px;margin:0 0 12px;border-bottom:1px solid var(--line)}.krmat .krz{margin:0 0 8px}.krmat .krpr{max-width:170px}'+
  '.krchips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}.krchips .chip{white-space:normal;text-align:start;min-height:42px}.krfotos{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.krfotos button{border:0;padding:0;background:none;cursor:pointer}.krfotos img{width:84px;height:84px;object-fit:cover;border-radius:10px;display:block}'+
  '.krfuss{padding:8px 0}.krfuss .btn{width:100%;justify-content:center;min-height:54px;font-size:17px}.krb .sig-preview{min-height:92px}.krliste{list-style:none;margin:0 0 4px;padding:0}.krliste li{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--line)}'+
  '.case.kr{grid-template-columns:minmax(0,1fr)!important}@media (min-width:1024px){.krsheet{max-width:760px;margin:0 auto}}';document.head.appendChild(st)})();
function krWahl(){return lsGet('servicemappe.sgKurz')!=='0'}
function krAn(e){return !!e&&e.type==='SF'&&!S.sgAbr&&krWahl()}
/* Heute oder vorbei: Was hier eingetippt wird, ist erledigt. Für einen späteren Termin ist es geplant. */
function krJetzt(e){return laeuft(e)||arbeitMin(e)>0||!(e.termin&&e.termin.datum>todayISO())}

/* Ansatz und Preise setzt der Admin gleich hier; bei Mitarbeitenden setzt sie wie bisher das Büro im Auftrag */
function krAnsaetze(){var L=[];(settings().ansaetze||[]).forEach(function(v){v=+v;if(v>0&&L.indexOf(v)<0)L.push(v)});return L}
function krAnsatz(e){var L=krAnsaetze(),v=+((e.zeit||{}).ansatz||0),w=+lsGet('servicemappe.krAnsatz')||0;return v||(L.indexOf(w)>=0?w:L[0]||0)}
function krAnsatzHTML(e){var L=krAnsaetze(),v=krAnsatz(e),cur=settings().waehrung||bbCur();if(!isAdmin()||e.status==='erledigt'||L.length<2)return '';if(L.indexOf(v)<0)L.push(v);
  return '<div class="grp" style="margin:12px 0 0"><span class="lab">Stundenansatz</span><div class="seg">'+L.map(function(x){return '<button type="button" data-act="kr-ansatz" data-v="'+x+'" aria-pressed="'+(x===v)+'"><span class="notr">'+esc(cur)+' '+String(x).replace('.',DZ())+'</span></button>'}).join('')+'</div></div>'}

/* ---------- Seite ---------- */
function krSegHTML(k){return '<div class="seg krseg" role="group"><button type="button" data-act="kr-modus" data-v="1" aria-pressed="'+k+'">Kurz</button><button type="button" data-act="kr-modus" data-v="0" aria-pressed="'+!k+'">Ausführlich</button></div>'}
function krKopfHTML(e,a,k){var f=e.f||{},v=kView(k),t=terminLabel(e),tel=v?(v.mobil||v.festnetz||''):'',map=v?mapHref(v):'',team='';try{team=sgTeamWahlHTML(e,'data-eid="'+esc(e.id)+'"')||''}catch(x){}
  var h='<div class="krkopf">'+(k?'<h1 class="notr">'+esc(anrUi(kName(k))||uiWort('Ohne Namen'))+'</h1>':'<h1>Kunde fehlt</h1>')+'<p class="lead">'+[t?esc(t):'',a&&a.nr?'<span>Auftrag</span> <span class="notr">'+esc(a.nr)+'</span>':''].filter(Boolean).join(' · ')+'</p>';
  h+='<div class="krknopf">'+(k?(tel&&pPhone()?'<a class="btn sm" href="'+esc(telHref(tel))+'">'+I.call+'Anrufen</a>':'')+(map?'<a class="btn sm" href="'+esc(map)+'" target="_blank" rel="noopener">'+I.pin+'Route</a>':'')+'<button type="button" class="btn sm" data-act="open-k" data-id="'+esc(k.id)+'">'+I.users+'Kunde</button>':
    '<button type="button" class="btn primary" data-act="a-kunde-wechseln">'+I.search+'Kunden suchen oder neu erfassen</button>')+'</div>';
  if(String(f.bemerkungen||'').trim())h+='<div class="note warn"><span class="notr">'+esc(f.bemerkungen)+'</span></div>';
  if(String(f.sa_notizen||'').trim())h+='<div class="note"><span class="notr">'+esc(f.sa_notizen)+'</span></div>';
  if(team)h+='<div class="sgteamk" id="sgTeam" style="margin:0 0 14px;border:0;padding:0"><p style="margin:0 0 6px"><b>Wer geht?</b></p>'+team+'</div>';
  return h+'<label class="fld" style="margin:0"><span class="lab">Bezeichnung (freiwillig)</span><input data-k="geraet_modell" value="'+esc(f.geraet_modell||'')+'" autocomplete="off"></label></div>'}
function krZeitHTML(e){var run=laeuft(e),m=arbeitMin(e),zu=e.status==='erledigt',f=e.f||{};
  return '<section class="krb"><h2>Zeit</h2><div class="kruhr"><div class="clock'+(run?' run':'')+'" data-tick="'+esc(e.id)+'">'+fmtClock(zeitMs(e))+'</div><div class="actions">'+
    (zu?'':run?'<button type="button" class="btn stop" data-act="t-stop">Stopp</button>':'<button type="button" class="btn go" data-act="t-start">'+(m?'Weiter':'Start')+'</button>')+
    (run?'':'<button type="button" class="btn" data-act="w-zeit">'+I.pen+(m?'Zeit ändern':'Zeit nachtragen')+'</button>')+'</div></div>'+
    '<button type="button" class="check" data-act="opt" data-mode="multi" data-k="sa_fahrt" aria-pressed="'+(f.sa_fahrt===true)+'"><span class="box">'+I.check+'</span><span>Anfahrt verrechnen</span></button>'+krAnsatzHTML(e)+'</section>'}
function krZeile(e,i){var f=e.f||{},t=f['sa_a'+i]||'';
  return '<div class="krz sal" data-i="'+i+'"><button type="button" class="salbox" data-act="opt" data-mode="multi" data-k="sa_a'+i+'_x" aria-pressed="'+(f['sa_a'+i+'_x']===true)+'" aria-label="Erledigt">'+I.check+'</button><input data-k="sa_a'+i+'" value="'+esc(t)+'"'+(t?'':' placeholder="Arbeit eintragen …"')+' autocomplete="off" aria-label="Ausgeführte Arbeit">'+
    (t?'<button type="button" class="krx wegb" data-act="kr-weg" data-i="'+i+'" aria-label="Entfernen">'+I.trash+'</button>':'')+'</div>'}
function krFrei(f){for(var i=1;i<=SA_N;i++)if(!String(f['sa_a'+i]||'').trim())return i;return 0}
function krArbeitenHTML(e){var f=e.f||{},h='<section class="krb"><h2>Arbeiten</h2>',i,fr=krFrei(f),V;
  [1,2,3].forEach(function(j){var t=String(f['sa_v'+j]||'').trim();if(t)h+='<div class="krz sal"><button type="button" class="salbox" data-act="opt" data-mode="multi" data-k="sa_v'+j+'_x" aria-pressed="'+(f['sa_v'+j+'_x']===true)+'" aria-label="Erledigt">'+I.check+'</button><input data-k="sa_v'+j+'" value="'+esc(t)+'" autocomplete="off" aria-label="Zusätzliche Arbeiten"></div>'});
  for(i=1;i<=SA_N;i++)if(String(f['sa_a'+i]||'').trim()||i===fr)h+=krZeile(e,i);
  V=saVorschlaege().filter(function(t){return !saHat(f,t)});
  if(V.length&&fr)h+='<div class="krchips">'+V.slice(0,KR.alle?99:5).map(function(t){return '<button type="button" class="chip" data-act="kr-vors" data-v="'+esc(t)+'">+ '+esc(t)+'</button>'}).join('')+(!KR.alle&&V.length>5?'<button type="button" class="chip" data-act="kr-alle">Mehr …</button>':'')+'</div>';
  return h+'</section>'}
function krMaterialHTML(e){var h='<section class="krb"><h2>Material</h2>',pr=isAdmin(),cur=settings().waehrung||bbCur();
  (e.rows||[]).forEach(function(r,i){if(!saRowZeigen(r))return;var eh=String(r.einheit||'').trim(),weg='<button type="button" class="krx wegb" data-act="delrow" data-i="'+i+'" aria-label="Entfernen">'+I.trash+'</button>',
      mg='<input class="krmg" data-row="'+i+'" data-col="menge" inputmode="decimal" value="'+esc(r.menge||'')+'" placeholder="1" autocomplete="off" aria-label="Menge"><span class="kre">'+(eh?esc(eh)+(pr?' ×':''):'×')+'</span>',
      nm='<input data-row="'+i+'" data-col="bezeichnung" value="'+esc(r.bezeichnung||'')+'" placeholder="Bezeichnung" autocomplete="off" aria-label="Verwendetes Material">';
    h+=pr?'<div class="krmat"><div class="krz">'+nm+weg+'</div><div class="krz">'+mg+'<span class="kre notr">'+esc(cur)+'</span><input class="krpr" data-row="'+i+'" data-col="preis" inputmode="decimal" value="'+esc(r.unbekannt?'':geldFeld(r.preis))+'" placeholder="Preis CHF" autocomplete="off" aria-label="Preis CHF"></div></div>':'<div class="krz">'+mg+nm+weg+'</div>'});
  return h+'<div class="actions" style="margin:4px 0 0"><button type="button" class="btn" data-act="kr-mat">'+I.plus+'Material</button>'+((katalog().items||[]).length?'<button type="button" class="btn" data-act="kat-open" data-k="row">'+I.table+'Aus dem Katalog</button>':'')+'</div>'+
    '<button type="button" class="check" data-act="sa-klein" aria-pressed="'+!!saKlein(e)+'"><span class="box">'+I.check+'</span><span>Kleinmaterial</span></button></section>'}
function krEndeHTML(e,a){var f=e.f||{},ja=f.sa_fertig_ja===true,nein=f.sa_fertig_nein===true,fe=f.sa_folge_eid?rec(f.sa_folge_eid):null,F=(a&&a.anlagen||[]).map(function(x,i){return {x:x,i:i}}).filter(function(o){return /^image\//.test(o.x.type||'')});
  function sg(v,t,on){return '<button type="button" data-act="kr-fertig" data-v="'+v+'" aria-pressed="'+on+'">'+t+'</button>'}
  var h='<section class="krb"><h2>Ist die Arbeit fertig?</h2><div class="seg">'+sg('ja','Ja, fertig',ja)+sg('nein','Nein, noch nicht',nein)+'</div>';
  if(nein)h+='<label class="fld" style="margin:14px 0 0"><span class="lab">Was ist noch offen?</span><textarea data-k="sa_grund" rows="2">'+esc(f.sa_grund||'')+'</textarea></label>'+
    (fe?'<div class="note" style="margin:12px 0 0"><span>Nächster Termin</span> <b class="notr">'+esc(terminLabel(fe)||'')+'</b></div>':'<div class="grid termgrid" style="margin-top:12px"><label class="fld"><span class="lab">Termin (optional)</span><input type="date" data-k="sa_folge_datum" value="'+esc(f.sa_folge_datum||'')+'"></label><label class="fld"><span class="lab">Zeit</span><input type="time" data-k="sa_folge_zeit" value="'+esc(f.sa_folge_zeit||'')+'"></label></div>');
  h+='<label class="fld" style="margin:16px 0 0"><span class="lab">Bemerkung für den Kunden (optional)</span><textarea data-k="sa_besp_text" rows="2">'+esc(f.sa_besp_text||'')+'</textarea></label></section>';
  return h+'<section class="krb"><h2>Fotos'+(F.length?' <span class="cnt">'+F.length+'</span>':'')+'</h2>'+(F.length?'<div class="krfotos">'+F.map(function(o){return '<button type="button" data-act="anlage-open" data-i="'+o.i+'"><img '+datSrc(o.x.data)+' alt="Foto"></button>'}).join('')+'</div>':'')+
    '<div class="actions" style="margin:0">'+(isPC()?'':'<button type="button" class="btn" data-act="anlage-add" data-cam="1">'+I.camera+'Foto machen</button>')+'<button type="button" class="btn" data-act="anlage-add">'+I.upload+'Foto wählen</button></div></section>'}
function krSigHTML(e,a){var s=e.sig&&e.sig.kunde,k=kundeOf(a),sg=e.signer||(e.signer={}),n=k?([k.vorname,k.nachname].filter(Boolean).join(' ')||k.firma||''):'';
  if(!sg.name&&n){sg.name=n;touch(e,{keepStatus:true,meta:true})}if(!sg.datum){sg.datum=todayISO();touch(e,{keepStatus:true,meta:true})}
  return '<section class="krb"><h2>Unterschrift'+(s?' <span class="tag gold krr"><span>Unterschrieben</span> <span class="notr">· '+esc(fmtStamp(s.at))+'</span></span>':'')+'</h2>'+
    (s&&(e.dataChangedAt||0)>s.at+1500?'<div class="note warn" style="margin:0 0 12px">Die Angaben wurden nach der Unterschrift geändert (zuletzt <span class="notr">'+esc(fmtStamp(e.dataChangedAt))+'</span>).</div>':'')+
    '<button type="button" class="sig-preview'+(s?' has':'')+'" data-act="sign">'+(s?'<img src="'+esc(s.png)+'" alt="Unterschrift">':I.pen+'<b>Zum Unterschreiben tippen</b>')+'</button>'+
    '<label class="fld" style="margin:12px 0 0"><span class="lab">Name</span><input data-sg="name" value="'+esc(sg.name||'')+'" autocomplete="off"></label>'+
    '<div class="actions" style="margin:12px 0 0"><button type="button" class="btn ghost" data-act="sr-preview">'+I.eye+'Rapport ansehen</button>'+(s?'<button type="button" class="btn ghost danger" data-act="unsign">'+I.trash+'Unterschrift entfernen</button>':'')+'</div></section>'}
function krHTML(e){var a=auftragOf(e),k=kundeOf(a);
  return krSegHTML(true)+krKopfHTML(e,a,k)+krZeitHTML(e)+krArbeitenHTML(e)+krMaterialHTML(e)+krEndeHTML(e,a)+krSigHTML(e,a)+
    '<div class="krfuss">'+(e.status==='erledigt'?'<button type="button" class="btn primary" data-act="back">Zum Auftrag</button>':'<button type="button" class="btn primary" data-act="kr-ok">'+I.check+'Abschliessen</button>')+'</div>'}

/* ---------- Einhängen: eine Seite statt der Abschnitte ---------- */
var visibleSectionsV231=visibleSections;
visibleSections=function(e){return krAn(e)?[KR_SEC]:visibleSectionsV231.apply(this,arguments)};
var secBodyHTMLV231=secBodyHTML;
secBodyHTML=function(e,sec){return sec===KR_SEC?krHTML(e):secBodyHTMLV231.apply(this,arguments)};
var renderSectionV231=renderSection;
renderSection=function(keep){var e=E(),el=$('#content'),r;
  if(!krAn(e)){r=renderSectionV231.apply(this,arguments);if(e&&e.type==='SF'&&!S.sgAbr&&el){var sh=el.querySelector('.sheet');if(sh)sh.insertAdjacentHTML('afterbegin',krSegHTML(false))}return r}
  if(!el)return;var top=el.scrollTop;WIDE_LAST=wideSE();el.innerHTML='<div class="sheet krsheet">'+krHTML(e)+'</div>';el.scrollTop=keep?top:0;el.onscroll=updScrollInd;requestAnimationFrame(updScrollInd);
  if(KR.neu){var q=el.querySelector(KR.neu);KR.neu=null;if(q)q.focus()}};
renderSection=(function(f){return function(){var r=f.apply(this,arguments);SCR_T++;try{scrStamp()}catch(e){}return r}})(renderSection);
var renderEinsatzV231=renderEinsatz;
renderEinsatz=function(){var r=renderEinsatzV231.apply(this,arguments),c=$('.case');if(c)c.classList.toggle('kr',krAn(E()));return r};
/* Name des Formulars in der Kopfzeile */
var renderCaseBarV231=renderCaseBar;
renderCaseBar=function(){var r=renderCaseBarV231.apply(this,arguments),e=E(),t=$('#caseBar .sg-typ');if(t&&krAn(e))t.innerHTML='Arbeitsrapport · ';return r};

/* ---------- Abschliessen ---------- */
/* Wer bezahlt? In der kurzen Form ohne Rückfrage: Rechnung an den Kunden. Garantie und Kulanz wählt man im Auftrag. */
function krAbrechnung(a){if(a&&istService(a)&&!abrRoh(a).gewaehlt){var b=abrOf(a);if(b.art==='rechnung')abrSet(a,{art:'rechnung',kvEnt:abrKvEnt(a)||(b.kva?'ja':'nein'),kva:b.kva})}
  else if(a&&abrOf(a).art==='rechnung'&&!abrKvEnt(a)){var b2=abrOf(a);abrSet(a,{kvEnt:b2.kva?'ja':'nein',kva:b2.kva})}}
function krFehlt(e){var L=[];if(laeuft(e))L.push(['Zeiterfassung läuft noch.','kr-stopp','Stoppen']);else if(!arbeitMin(e))L.push(['Keine Arbeitszeit erfasst.','kr-zeit','Zeit nachtragen']);
  if(!(e.sig&&e.sig.kunde)&&!e.ohneSig)L.push(['Der Kunde hat noch nicht unterschrieben.','kr-sig','Unterschreiben']);return L}
function krFertigDialog(){var e=E(),L=krFehlt(e);if(!L.length)return krAbschluss();
  openDialog('<h2>Abschliessen</h2><ul class="krliste">'+L.map(function(x){return '<li><span>'+x[0]+'</span><button type="button" class="btn sm" data-act="'+x[1]+'">'+x[2]+'</button></li>'}).join('')+'</ul>'+
    '<div class="foot"><button type="button" class="btn" data-act="dlg-close">Zurück</button><button type="button" class="btn primary" data-act="kr-trotzdem">'+(laeuft(e)?'Stoppen und abschliessen':'Trotzdem abschliessen')+'</button></div>',{center:true})}
async function krAbschluss(){var e=E(),a=auftragOf(e),f=e.f||(e.f={}),vor;closeDialog();if(!a)return;
  if(laeuft(e))svcStopMin(e);
  if(f.sa_fertig_nein!==true)f.sa_fertig_ja=true;
  if(f.sa_fertig_nein===true)f.sa_folge_ja=!!f.sa_folge_datum;
  var andere=einsaetzeOf(a).some(function(x){return x.id!==e.id&&x.status!=='erledigt'});
  e.schliesstAuftrag=f.sa_fertig_ja===true&&f.sa_folge_ja!==true&&!andere;
  e.kosten=e.kosten||{};if(e.kosten.alle==null)e.kosten.alle=f.sa_fertig_ja===true;
  if(isAdmin()&&!(+(e.zeit||{}).ansatz)){var an=krAnsatz(e);if(an){e.zeit=e.zeit||{};e.zeit.ansatz=an;e.zeit.ansatzKey=ansatzKeyFor(an)}}
  e.kurz=true;krAbrechnung(a);touch(e,{keepStatus:true,meta:true});
  if(!a.nr){a.nr=naechsteNr();a.nrAt=Date.now();touch(a,{meta:true})}
  vor=abrPflicht(a);if(vor.length){abschlussDialog();return}
  KR.still=true;try{await abschlussOk()}finally{KR.still=false}var e2=rec(e.id);if(!e2||e2.status!=='erledigt')return;
  krDanach(a,e2)}
function krDanach(a,e){var d=(a.docs||[]).filter(function(x){return x.typ==='servicerapport'&&x.einsatzId===e.id}).pop(),re=a.status==='abgeschlossen'&&pFinanzen()&&abrOf(a).art==='rechnung'&&!keineRechnung(a),k=kundeOf(a);
  openDialog('<h2>Gut gemacht</h2><p>Der Rapport ist beim Auftrag gespeichert.</p><div class="menu">'+
    (re?'<button type="button" data-act="open-rech" data-id="'+esc(a.id)+'">'+I.invoice+'<div>Rechnung schreiben<span>Zeit, Anfahrt und Material sind schon eingetragen.</span></div></button>':'')+
    (d?'<button type="button" data-act="kr-senden" data-aid="'+esc(a.id)+'" data-id="'+esc(d.id)+'">'+I.share+'<div>Rapport dem Kunden senden<span class="notr">'+esc(k&&k.email||'PDF')+'</span></div></button>':'')+
    '</div><div class="foot"><button type="button" class="btn" data-act="dlg-close">Später</button></div>',{center:true})}

/* ---------- Klicks und Eingaben ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="kr-"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act;ev.preventDefault();ev.stopPropagation();
  if(act==='kr-senden'){var ad=rec(b.dataset.aid),dd=ad?(ad.docs||[]).filter(function(y){return y.id===b.dataset.id})[0]:null;closeDialog();if(dd)docSenden(ad,dd);return}
  var e=E();if(S.view!=='einsatz'||!e)return;var f=e.f||(e.f={}),i,n;
  if(act==='kr-modus'){lsSet('servicemappe.sgKurz',b.dataset.v);S.section=visibleSections(e)[0].id;renderEinsatz();return}
  if(act==='kr-ansatz'){n=+b.dataset.v;e.zeit=e.zeit||{};e.zeit.ansatz=n;e.zeit.ansatzKey=ansatzKeyFor(n);lsSet('servicemappe.krAnsatz',String(n));touch(e,{keepStatus:true,meta:true});renderSection(true);return}
  if(act==='kr-alle'){KR.alle=true;renderSection(true);return}
  if(act==='kr-vors'){n=krFrei(f);if(!n||saHat(f,b.dataset.v))return;f['sa_a'+n]=b.dataset.v;f['sa_a'+n+'_x']=krJetzt(e);touch(e);sfSync(e);renderSection(true);return}
  if(act==='kr-weg'){n=+b.dataset.i;for(i=n;i<SA_N;i++){f['sa_a'+i]=f['sa_a'+(i+1)]||'';f['sa_a'+i+'_x']=f['sa_a'+(i+1)+'_x']}f['sa_a'+SA_N]='';delete f['sa_a'+SA_N+'_x'];for(i=1;i<=SA_N;i++)if(!f['sa_a'+i])delete f['sa_a'+i+'_x'];touch(e);sfSync(e);renderSection(true);return}
  if(act==='kr-mat'){e.rows=e.rows||[];e.rows.push({menge:'1',einheit:'',mw:'inkl'});touch(e);KR.neu='[data-row="'+(e.rows.length-1)+'"][data-col="bezeichnung"]';renderSection(true);return}
  if(act==='kr-fertig'){n=b.dataset.v;f.sa_fertig_ja=n==='ja';f.sa_fertig_nein=n==='nein';if(n==='ja'&&!f.sa_folge_eid){f.sa_folge_ja=false;f.sa_folge_nein=true}else if(n==='nein')f.sa_folge_nein=false;sfSchliesst(e);touch(e);renderSection(true);return}
  if(act==='kr-ok'){krFertigDialog();return}
  if(act==='kr-trotzdem'){b.disabled=true;krAbschluss();return}
  if(act==='kr-stopp'){svcStopMin(e);renderSection(true);renderCaseBar();krFertigDialog();return}
  if(act==='kr-zeit'){closeDialog();wheelZeit().then(function(){if(S.view==='einsatz'&&E()&&arbeitMin(E()))krFertigDialog()});return}
  if(act==='kr-sig'){closeDialog();Sig.open('kunde');return}
},true);
/* Neue Zeile: Haken von selbst, und gleich die nächste leere Zeile darunter */
document.addEventListener('input',function(ev){var t=ev.target,k=t&&t.dataset&&t.dataset.k,m=k&&/^sa_a(\d+)$/.exec(k),e;if(!m||S.view!=='einsatz'||!Auth.unlocked||!krAn(e=E()))return;var f=e.f,box=t.parentNode.querySelector('.salbox'),row=t.closest('.krz');
  if(!String(t.value).trim())return;
  if(f[k+'_x']===undefined&&krJetzt(e)){f[k+'_x']=true;if(box)box.setAttribute('aria-pressed','true');sfSync(e)}
  if(row&&!row.querySelector('.krx'))row.insertAdjacentHTML('beforeend','<button type="button" class="krx wegb" data-act="kr-weg" data-i="'+m[1]+'" aria-label="Entfernen">'+I.trash+'</button>');
  var n=krFrei(f);if(n&&row&&!document.querySelector('.krz input[data-k="sa_a'+n+'"]'))row.insertAdjacentHTML('afterend',krZeile(e,n))});
/* Enter: weiter in die nächste Zeile */
document.addEventListener('keydown',function(ev){var t=ev.target;if(ev.key!=='Enter'||!t||!t.dataset||S.view!=='einsatz'||!Auth.unlocked)return;
  if(/^sa_a\d+$/.test(t.dataset.k||'')&&krAn(E())){ev.preventDefault();var n=krFrei(E().f||{}),q=n&&document.querySelector('.krz input[data-k="sa_a'+n+'"]');if(q)q.focus();else t.blur()}
  else if(t.dataset.row!=null&&t.dataset.col==='bezeichnung'&&krAn(E())){ev.preventDefault();var z=document.querySelector('[data-act="kr-mat"]');if(z&&String(t.value).trim())z.click()}});

/* In der kurzen Form ist das Gerät freiwillig: nicht unter «Noch offen» nennen */
var offenePunkteV231=offenePunkte;
offenePunkte=function(a){var L=offenePunkteV231.apply(this,arguments);return a&&einsaetzeOf(a).some(function(e){return e.kurz})?L.filter(function(x){return String(x).indexOf('Gerätebezeichnung fehlt')!==0}):L};

/* ---------- PDF: eine Seite ---------- */
var KR_NUR=['sa_spezielles','zubehoer','sa_besp_ja','sa_besp_nein','sa_erg1_ja','sa_erg1_nein','sa_erg2_ja','sa_erg2_nein','sa_erg_marke','sa_erg_modell','sa_erg_snr','sa_erg_zub','sa_max','sa_max_x','sa_kvbez','sa_marke','geraet_typ','ws_duenn'].concat(SA_ZUSTAND.map(function(o){return o[0]}));
function krPdf(e){var f=e.f||{};if(e.status==='erledigt'?!e.kurz:!krWahl())return false;if(KR_NUR.some(function(k){return f[k]===true||(typeof f[k]==='string'&&f[k].trim()&&f[k]!=='–')}))return false;var a=auftragOf(e);return !(a&&abrOf(a).kva)}
var sfInputV231=sfInput;
sfInput=function(e){var i=sfInputV231.apply(this,arguments);try{if(krPdf(e)){var a=auftragOf(e)||{},k=kundeOf(a),f=e.f||{},S1=segs(e)[0],L=segs(e).filter(function(s){return s.stop}),z=e.zeit||{};
    i.kurz=1;i.kr={kunde:clone(k),datum:(e.termin&&e.termin.datum)||f.datum||(S1?isoOf(S1.start):todayISO()),von:!z.korr&&S1&&L.length?fmtStamp(S1.start).split(', ')[1]:'',bis:!z.korr&&S1&&L.length?fmtStamp(L[L.length-1].stop).split(', ')[1]:'',min:arbeitMin(e),vor:saVorMin(e),fahrt:f.sa_fahrt===true,
      geraet:geraetePaarText(a)||f.geraet_modell||'',bem:f.sa_besp_text||'',offen:f.sa_fertig_nein===true?(f.sa_grund||''):'',nicht:f.sa_fertig_nein===true}}}catch(x){console.warn(x)}return i};
async function buildRapportPdf(inp){var d=inp.kr,EN=inp.lang==='en',o=await reportDoc(inp.lang,{serif:true,typ:'info'}),L=o.L,R=o.R;function T(de,en){return EN?en:t_(de)}
  o.head(T('ARBEITSRAPPORT','WORK REPORT'),T('Auftrag ','Order ')+(inp.nr||'–')+' · '+fmtDate(d.datum));
  var wer=[inp.kopf.tech1,inp.kopf.tech2].filter(Boolean).join(', '),kd=adresseZeilen(d.kunde).join(', ')||inp.kunde.zeilen.join(', '),P=[[T('Kunde','Customer'),roh(kd)],[T('Datum','Date'),fmtDate(d.datum)+(d.von&&d.bis?', '+d.von+' – '+d.bis:'')]];
  if(wer)P.push([T('Ausgeführt von','Carried out by'),roh(wer)]);if(d.geraet)P.push([T('Gerät','Device'),roh(d.geraet)]);
  o.kv(P,2);o.y-=2;
  var ob=d.obj||{O:[],anl:[],bef:[],mw:[]},lw=inp.lang||'de';function obT(t,L){if(!L.length)return;o.bar(prWort(t,lw));L.forEach(function(z){o.para(roh(prZustand(z,lw)),10);o.y-=2});o.y-=5}function obK(t,L){if(!L.length)return;o.bar(prWort(t,lw));o.kv(L.map(function(x){return [prWort(x[0],lw),roh(x[1])]}),3);o.y-=4}
  obK(ob.t,ob.O);obT('Anliegen des Kunden',ob.anl);obT('Befund',ob.bef);
  var A=inp.arb.v.concat(inp.arb.a),done=A.filter(function(x){return x.x}),off=A.filter(function(x){return !x.x});
  function punkt(t,leer){o.need(18);var x=L+2,y=o.y;o.page.drawRectangle({x:x,y:y-1,width:8,height:8,borderColor:o.grey,borderWidth:0.7});if(!leer){o.page.drawLine({start:{x:x+1.6,y:y+3},end:{x:x+3.4,y:y+1},thickness:1.1,color:o.ink});o.page.drawLine({start:{x:x+3.4,y:y+1},end:{x:x+6.6,y:y+5.6},thickness:1.1,color:o.ink})}
    o.para(roh(prZustand(t,lw)),10,{x:L+18,w:R-L-18});o.y-=3}
  o.bar(T('Ausgeführte Arbeiten','Work carried out'));
  if(done.length)done.forEach(function(x){punkt(x.t)});else o.para('–',10);
  if(inp.arb.test)punkt(T('Allgemeine Funktionskontrolle und Testlauf durchgeführt','General function check and test run carried out'));
  if(inp.arb.ueber)punkt(T('Funktionstüchtig übergeben','Handed over in working order'));
  o.y-=6;obK('Messwerte',ob.mw);
  var M=inp.mat.free.filter(function(r){return r.mat}).map(function(r){return [r.anz||'1',r.mat]});if(inp.mat.klein.x)M.push(['',T('Kleinmaterial','Small parts')]);inp.mat.ws.forEach(function(w,i){if(w.anz)M.push([w.anz+' m',t_(SA_WS[i][1])])});
  if(M.length){o.bar(T('Material','Material'));M.forEach(function(r){o.need(18);if(r[0])o.text(/^[\d.,]+$/.test(r[0])?r[0]+' ×':r[0],L+2,10,false,o.grey);o.para(roh(r[1]),10,{x:L+70,w:R-L-70});o.y-=3});o.y-=6}
  o.bar(T('Zeit','Time'));var Z=[[T('Arbeitszeit','Working time'),d.min?fmtHM(d.min)+' h':'–']];if(d.vor)Z.push([T('Zusätzliche Arbeit','Additional work'),fmtHM(d.vor)+' h']);if(d.fahrt)Z.push([T('Anfahrt','Travel'),T('Ja','Yes')]);o.kv(Z,3);
  if(d.nicht||off.length){o.bar(T('Noch offen','Still open'));off.forEach(function(x){punkt(x.t,true)});if(d.offen)o.para(roh(d.offen),10);if(inp.ende.folgeDatum)o.para(T('Folgetermin: ','Next appointment: ')+inp.ende.folgeDatum+(inp.ende.folgeZeit?', '+inp.ende.folgeZeit:''),10);o.y-=6}
  if(d.bem){o.bar(T('Bemerkungen','Remarks'));o.para(roh(d.bem),10);o.y-=6}
  /* Unterschrift: bleibt zusammen */
  if(inp.kostenOffen){o.need(40);o.para(prWort(KOSTEN_SATZ,inp.lang||'de'),10,{bold:true});o.y-=8}await sgTageTab(o,inp);o.need(130+sgFlussH(o,inp));o.bar(T('Unterschrift Kunde','Customer signature'));o.para(sgBest(inp,T('Der Kunde bestätigt die ausgeführten Arbeiten und die angegebene Zeit.','The customer confirms the work carried out and the time stated.')),8.6,{color:o.grey});o.y-=4;sgFlussKasten(o,inp);
  if(inp.sig.png){try{var im=await o.doc.embedPng(inp.sig.png),bh=56,bw=im.width*(bh/im.height);if(bw>220){bw=220;bh=im.height*(bw/im.width)}o.page.drawImage(im,{x:L,y:o.y-bh,width:bw,height:bh});o.y-=bh+6}catch(x){o.y-=40}}else o.y-=inp.sig.ohne?6:46;
  o.page.drawLine({start:{x:L,y:o.y},end:{x:L+230,y:o.y},thickness:0.6,color:o.grey});o.y-=12;o.para([inp.sig.line,inp.sig.png?inp.sig.datum:''].filter(Boolean).join(', '),9);
  o.footer('');o.doc.setTitle(T('Arbeitsrapport ','Work report ')+(inp.nr||''));o.doc.setAuthor(firmaName());return await o.doc.save()}
var buildServiceAuftragPdfV231=buildServiceAuftragPdf;
buildServiceAuftragPdf=async function(inp){if(!inp||!inp.kurz||!inp.kr)return buildServiceAuftragPdfV231.apply(this,arguments);return buildRapportPdf(inp)};
/* Beim Abschliessen ohne die Frage «Texte im PDF prüfen» */
var docCreateV231=docCreate;
docCreate=function(a,typ,e,download,opt){return KR.still&&typ==='servicerapport'?docCreateV231.call(this,a,typ,e,download,Object.assign({},opt||{},{noMask:true})):docCreateV231.apply(this,arguments)};
/* Bezeichnung in den Listen: «Arbeitsrapport» */
var makeDocV231=makeDoc;
makeDoc=function(a,typ,e){var d=makeDocV231.apply(this,arguments);if(typ==='servicerapport'&&d&&d.snap&&d.snap.input&&d.snap.input.kurz)d.title='Arbeitsrapport · '+egBez(e);return d};

