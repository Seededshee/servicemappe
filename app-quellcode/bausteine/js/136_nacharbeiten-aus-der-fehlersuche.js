/* ⟪Baustein fein234⟫ */
/* ===== 2.34.0: Nacharbeiten aus der Fehlersuche ===== */
/* Liegt auf dem Webspace eine ältere sync.php, als die App mitbringt, steht es beim Admin in der Karte «Abgleich über Server».
   Geprüft wird höchstens einmal pro Stunde, wenn die Karte offen ist. */
var SRV_STAND=+((/'sync' => (\d+), 'seq'/.exec(SRV_PHP)||[])[1]||0),SRVST={v:null,am:0,url:''};
function srvAlt(){return SRVST.v!=null&&SRVST.url===srvConf().url&&SRVST.v<SRV_STAND}
function srvAltHTML(){return '<div class="note warn srvalt" style="margin:0 0 10px">Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.</div>'}
async function srvStandHolen(){var u=srvConf().url;if(!isAdmin()||!srvBereit()||(SRVST.url===u&&Date.now()-SRVST.am<3600000))return;SRVST={v:null,am:Date.now(),url:u};
  try{var j=await (await srvFetch('a=ping',{timeout:20000})).json();if(SRVST.url===u&&j&&j.ok)SRVST.v=+j.sync||0}catch(e){return}
  var k=document.getElementById('srvCard'),h=k&&k.querySelector('h2');if(h&&srvAlt()&&!k.querySelector('.srvalt'))h.insertAdjacentHTML('afterend',srvAltHTML())}
var srvKarteHTMLV234=srvKarteHTML;srvKarteHTML=function(){var h=srvKarteHTMLV234.apply(this,arguments);if(!isAdmin()||!srvBereit())return h;setTimeout(srvStandHolen,300);return srvAlt()?h.replace('<h2>Abgleich über Server</h2>',function(m){return m+srvAltHTML()}):h};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="srv-test"]');if(!b)return;SRVST.am=0;setTimeout(function(){var k=document.querySelector('#srvCard .srvalt');if(k)k.remove();srvStandHolen()},1500)},true);

/* ---------- Kleine Helfer ---------- */
function vorTagen(n){return n<1?'heute':n===1?'gestern':'vor '+n+' Tagen'}
/* Nach so vielen Tagen erinnert die App ans Backup. Läuft es von selbst jede Woche oder jeden Monat, erst wenn es klar überfällig ist */
function bkFrist(){try{if(aubAn())return Math.max(7,AUB.TAGE[aubConf().takt]*2+2)}catch(e){}return 7}
/* Das «?» bleibt beim letzten Wort und steht nicht allein auf einer neuen Zeile */
var qhV234=qh;qh=function(){var h=qhV234.apply(this,arguments);return h?'<span class="qhj">\u2060'+h+'</span>':h};

/* ---------- Zeiterfassung: Der Admin erfasst hier auch seine eigene Zeit ----------
   Wer allein arbeitet, stand bisher vor «Keine Mitarbeiter». Mit Mitarbeitenden steht der eigene Name am Schluss der Liste. */
var zeitTabHTMLV234=zeitTabHTML;
zeitTabHTML=function(){if(!isAdmin()||!Auth.user)return zeitTabHTMLV234.apply(this,arguments);
  var alt=spMitarbeiter,me=Auth.user.id,n=userName(),L=null,h;try{n=anzeigeName(me,n)||n}catch(e){}
  spMitarbeiter=function(){L=alt.apply(this,arguments);if(!L.some(function(x){return x.id===me}))L=L.concat([{id:me,name:n}]);return L};
  try{h=zeitTabHTMLV234.apply(this,arguments)}finally{spMitarbeiter=alt}
  if(L&&L.length===1){h=h.replace(/<label class="fld"><span class="lab">Mitarbeiter<\/span><select data-ze="user">[\s\S]*?<\/select><\/label>/,'').replace(' Als Admin siehst und korrigierst du alle.','')}
  if((ZE_VIEW.user||(L&&L[0]&&L[0].id))===me&&(ZE_VIEW.ym||curMonat())===curMonat())h=zeStempelHTML(todayISO())+h;return h};

/* ---------- Kopf des Auftrags: Ist es eng, verschwindet zuerst die Abrechnung, dann die Art. Der Status bleibt lesbar ---------- */
function sbarPassen(){[].forEach.call(document.querySelectorAll('.akopf .sbar'),function(b){b.classList.remove('eng1','eng2');var eng=function(){return [].some.call(b.children,function(x){return x.tagName==='SPAN'&&x.offsetWidth&&x.scrollWidth>x.clientWidth+1})||b.scrollWidth>b.clientWidth+1};
  if(eng())b.classList.add('eng1');if(b.classList.contains('eng1')&&eng())b.classList.add('eng2')})}
(function(){var t=0;function spaeter(){if(t)return;t=setTimeout(function(){t=0;try{sbarPassen()}catch(e){}},0)}
  if(window.MutationObserver)new MutationObserver(function(L){if(L.some(function(m){return [].some.call(m.addedNodes,function(n){return n.nodeType===1&&(n.matches('.akopf,.sbar')||n.querySelector('.sbar'))})}))spaeter()}).observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener('resize',spaeter);try{document.fonts.ready.then(spaeter)}catch(e){}})();

/* ---------- Doppelt getippt ----------
   Öffnet das erste Antippen ein Fenster oder eine neue Seite, traf das zweite bisher, was gerade unter dem Finger erschienen war. Es zählt
   nicht mehr, wenn dort innert 0,4 Sekunden etwas anderes liegt als vorher. Knöpfe, die etwas abschliessen oder senden, zählen auch nur einmal.
   Dieselbe Taste mehrmals (Ziffern, + und −) geht wie immer. */
(function(){var L={t:0,x:0,y:0,e:null,s:''},EIN=/(^|-)(ok|go|save|send|senden|speichern|bestaetigen|uebernehmen|anlegen|jetzt|make|buchen|paid|sent|imp|import|erledigt|create|bezahlt)$|^(eg-auftrag|eg-pendenz|zahl-apply|probe-laden|loesch-ausfuehren|vorschlag-annehmen|termin-eintragen|kv-auftrag|pe-auftrag|mwd-bilanz|oeff-neu-team|mk-neu-team)$/;function was(e){var k=e&&e.closest&&e.closest('[data-act],button,a,label,summary,input,select,textarea')||e;return {e:k,s:k?((k.dataset&&k.dataset.act)||k.tagName||'')+'|'+String(k.textContent||'').replace(/\s+/g,' ').trim().slice(0,60):''}}
  window.addEventListener('click',function(ev){if(!ev.isTrusted||!ev.detail)return;var j=performance.now(),d=j-L.t;if(d<40)return;   /* Titel eines Feldes: Der Browser tippt das Feld gleich selbst an */
    var w=was(ev.target),nah=L.t&&Math.abs(ev.clientX-L.x)<30&&Math.abs(ev.clientY-L.y)<30&&L.e&&w.e!==L.e&&!L.e.contains(ev.target)&&!(w.e&&w.e.contains(L.e)),weg=w.s===L.s&&!!L.e&&!L.e.isConnected&&/(^|-)(del|weg|entf|rm)\||\|[×✕]$/.test(w.s);
    if(nah&&(w.s!==L.s&&d<400||weg&&d<300)||d<400&&w.e&&w.e===L.e&&w.e.dataset&&EIN.test(w.e.dataset.act||'')){ev.preventDefault();ev.stopImmediatePropagation();return}
    L={t:j,x:ev.clientX,y:ev.clientY,e:w.e,s:w.s}},true);
  window.addEventListener('input',function(ev){var e=ev.target;if(e&&(e.tagName==='TEXTAREA'||e.isContentEditable||e.tagName==='INPUT'&&!/checkbox|radio|range|color|file/.test(e.type)))L.t=0},true)})();   /* dazwischen etwas eingetippt: Der nächste Druck ist gewollt */

/* ---------- Der Cursor bleibt, wo jemand tippt ----------
   Viele Fenster setzen den Cursor kurz nach dem Öffnen von selbst ins erste Feld. Wer in dieser Zeit schon in ein anderes Feld getippt hatte,
   schrieb danach am falschen Ort weiter (beim ersten Start stand so ein Teil des Passworts lesbar beim Vornamen). Verschoben wird der Cursor
   jetzt nur noch, wenn zuletzt ein Knopf oder die Eingabetaste gedrückt wurde oder das bisherige Feld nicht mehr da ist. */
(function(){var alt=HTMLElement.prototype.focus,tipp=0,knopf=0;
  function feld(e){return !!e&&(e.tagName==='TEXTAREA'||e.isContentEditable||e.tagName==='INPUT'&&!/^(checkbox|radio|range|color|file|button|submit|reset|image|hidden)$/.test(e.type))}
  window.addEventListener('input',function(ev){if(feld(ev.target))tipp=performance.now()},true);
  window.addEventListener('pointerdown',function(ev){if(!ev.isTrusted)return;if(feld(ev.target))tipp=performance.now();else knopf=performance.now()},true);
  window.addEventListener('keydown',function(ev){if(ev.key==='Tab')tipp=performance.now();else if(ev.key==='Enter'||ev.key==='Escape')knopf=performance.now()},true);
  HTMLElement.prototype.focus=function(){var a=document.activeElement,s;
    if(!window.event&&a!==this&&tipp>knopf&&feld(a)&&a.offsetParent&&!a.readOnly&&!a.disabled){s=document.querySelector('#scrim');if(!s||s.contains(a))return}
    return alt.apply(this,arguments)}})();

/* ---------- Mahnung: Die Sätze nennen nur, was wirklich verrechnet wird ---------- */
function mahnSumme(g){var p=VERZUG_PCT,de=DOCLG==='de',o=t_('. Offen sind damit CHF ')+chf(g.total),dp={fr:' : ',ja:'：',zh:'：'}[DOCLG]||': ';
  if(g.gebuehr>0&&p>0)return t_('Wir verrechnen nun eine Mahngebühr von CHF ')+chf(g.gebuehr)+t_(' und den Verzugszins von ')+p+t_(' % pro Jahr')+(g.zins>0?t_(' (bis heute CHF ')+chf(g.zins)+')':'')+o;
  if(g.gebuehr>0)return (de?'Wir verrechnen nun eine Mahngebühr von CHF ':t_('Mahngebühr')+dp+'CHF ')+chf(g.gebuehr)+o;
  if(p>0&&g.zins>0)return (de?'Wir verrechnen nun den Verzugszins von '+p+' % pro Jahr (bis heute CHF '+chf(g.zins)+')':t_('Verzugszins ')+p+' %'+dp+'CHF '+chf(g.zins))+o;
  return t_('Offen sind CHF ')+chf(g.total)}
function mahnSumme3(g){var pk=brPunkt(),a;if(!(g.zus>0))return mahnSumme(g)+pk.trim();a=t_('Wie in der 2. Mahnung angekündigt, verrechnen wir nach Ablauf eines Jahres zusätzlich die auftragsberücksichtigte Zusatzgebühr')+t_(' von CHF ')+chf(g.zus);
  return g.gebuehr>0&&VERZUG_PCT>0?a+t_('. Mit Mahngebühr und Verzugszins sind damit CHF ')+chf(g.total)+t_(' offen; die Aufstellung finden Sie auf der folgenden Seite.'):a+pk+t_('Offen sind CHF ')+chf(g.total)+pk.trim()}
function mahnKlammerEn(g){var L=[g.gebuehr>0?'the reminder fee':'',g.zins>0?'default interest':'',g.zus>0?'the order-related additional fee as announced in our 2nd reminder':''].filter(Boolean),z=L.pop();return z?' (including '+(L.length?L.join(', ')+' and ':'')+z+')':''}
function mahnSummeEn(g){var p=VERZUG_PCT,z=g.zins>0?' (CHF '+chf(g.zins)+' to date)':'',o='. The amount due is therefore CHF '+chf(g.total);
  if(g.gebuehr>0)return 'We now charge a reminder fee of CHF '+chf(g.gebuehr)+(p>0?' and default interest of '+p+' % per year'+z:'')+o;
  return p>0&&g.zins>0?'We now charge default interest of '+p+' % per year'+z+o:'The amount due is CHF '+chf(g.total)}
function mahnMitEn(g,mail){var p=VERZUG_PCT,f=g.gebuehr>0?'the reminder fee'+(mail?' of CHF '+chf(g.gebuehr):''):'',z=p>0&&(mail?g.zins>0:true)?'default interest'+(mail?' of '+p+' %':''):'',x=[f,z].filter(Boolean).join(' and ');return x?'Including '+x+',':'A total of'}
function mahnMailSumme(g,faellig){var p=VERZUG_PCT,de=DOCLG==='de',ende=t_(' offen. Wir bitten Sie, den Betrag bis spätestens ')+fmtDate(faellig)+t_(' zu überweisen. Ist das nicht möglich, rufen Sie uns bitte an – gemeinsam finden wir eine Lösung.');
  if(g.gebuehr>0&&p>0)return t_('Mit der Mahngebühr von CHF ')+chf(g.gebuehr)+t_(' und dem Verzugszins von 5 % sind CHF ')+chf(g.total)+ende;
  if(de)return (g.gebuehr>0?'Mit der Mahngebühr von CHF '+chf(g.gebuehr)+' sind CHF ':p>0&&g.zins>0?'Mit dem Verzugszins von '+p+' % sind CHF ':'Es sind CHF ')+chf(g.total)+ende;
  return mahnSumme(g)+t_('. Bitte überweisen Sie den Betrag bis spätestens ')+fmtDate(faellig)+brPunkt().trim()}

/* Hinweis zur Mahnstufe: der Satz nennt den eingestellten Zins */
var rechnungHTMLV234=rechnungHTML;rechnungHTML=function(){var h=rechnungHTMLV234.apply(this,arguments),p=5;try{p=verzugPct();settings();if(landCH())p=5}catch(e){}return p===5?h:h.replace(' und Verzugszins 5 %; die 3. Mahnung',' und Verzugszins '+p+' %; die 3. Mahnung')};

