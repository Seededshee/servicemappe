/* ⟪Baustein zeitkorr2411⟫ */
/* ===== 2.41.1: Zeit-Korrekturen brauchen die Genehmigung des Admins =====
   Gestempelt gilt sofort. Was Mitarbeitende von Hand eintragen (kleiner Kalender, Tagesliste, «Weiteren Tag erfassen», «Leeren»),
   ist ein Antrag: Am Tag steht kor={v:{nur die geänderten Felder},at,von}. Bis zum Entscheid gilt, was vorher galt.
   Der Admin genehmigt (die Felder werden übernommen) oder lehnt ab; danach steht am Tag ke={ok,at,von,v,vor}.
   Die Person sieht die Antwort nach dem nächsten Abgleich und bestätigt sie mit «Gesehen» (ke.ges=1).
   Alles liegt im Monatsdatensatz der Person und geht mit dem gewöhnlichen Abgleich mit. */
(function(){var st=document.createElement('style');st.textContent=
  '.zkcard .zkrow{padding:10px 0;border-bottom:1px solid var(--line)}.zkcard .zkrow:last-of-type{border-bottom:0}'+
  '.zkkopf{font-size:14px;color:var(--ink-2)}.zkdiff{margin:4px 0 0;font-size:15.5px;line-height:1.45}.zkalt{color:var(--ink-3);text-decoration:line-through}'+
  '.zkpm{display:inline-block;margin-inline-start:6px;padding:1px 8px;border-radius:99px;font-weight:600}.zkpm.pos{background:var(--ok-soft);color:var(--ok)}.zkpm.neg{background:var(--warn-soft);color:var(--warn)}'+
  '.zkrow .actions{margin:8px 0 0}.zkrow.ok .zkst{color:var(--ok)}.zkrow.nein .zkst{color:var(--warn)}'+
  '.zk-d.kor{outline:2px dashed var(--accent);outline-offset:-3px}.zk-sw.kor{background:transparent;outline:2px dashed var(--accent);outline-offset:-2px}.zk-leg2{display:block;margin-top:4px}'+
  '.pill.zkp{background:var(--accent-soft);color:var(--accent);margin-inline-start:6px}.zkwart{margin:12px 0 6px;padding:10px 12px;border-radius:12px;background:var(--accent-soft)}'+
  '.zkhin{margin:10px 0 0}.toast .tz{margin-inline-start:.35em}.katlokal{border-inline-start:4px solid var(--gold)}.kstrow{display:flex;align-items:center;gap:12px;padding:11px 4px;border-bottom:1px solid var(--line)}.kst-t{flex:1;min-width:0}.kst-t>b{display:block}.kst-z{font-size:13.5px;line-height:1.45;color:var(--ink-2)}'+
  '.geraetbox .gb-fehlt{flex-basis:100%;color:var(--warn);font-size:14px}';
  document.head.appendChild(st)})();
var ZK_F=['code','beginn','ende','pausen','bemerkung','o'];
/* Ein Tag in fester Form, damit sich zwei Fassungen vergleichen lassen. Bei einem Code oder «Frei» zählen keine Zeiten. */
function zkNorm(day){day=day||{};var c=day.code||'',zu=!!(c||day.o==='frei');
  return {code:c,beginn:zu?'':(day.beginn||''),ende:zu?'':(day.ende||''),
    pausen:zu?[]:(day.pausen||[]).filter(function(p){return p&&p.von&&p.bis}).map(function(p){return {von:p.von,bis:p.bis}}),
    bemerkung:day.bemerkung||'',o:day.o||''}}
function zkDiff(alt,neu){var a=zkNorm(alt),b=zkNorm(neu),v={},n=0;ZK_F.forEach(function(f){if(JSON.stringify(a[f])!==JSON.stringify(b[f])){v[f]=b[f];n++}});return n?v:null}
/* Der Tag, wie er mit der Korrektur wäre */
function zkMit(day,v){var o=zkNorm(day);Object.keys(v||{}).forEach(function(f){if(ZK_F.indexOf(f)>=0)o[f]=v[f]});if(o.code||o.o==='frei'){o.beginn='';o.ende='';o.pausen=[]}return o}
/* Korrektur in den Tag schreiben. Eine Pause, die gerade läuft, bleibt stehen. */
function zkAnwenden(day,v){Object.keys(v||{}).forEach(function(f){if(ZK_F.indexOf(f)<0)return;
    if(f==='pausen'){var offen=(day.pausen||[]).filter(function(p){return p&&p.von&&!p.bis});day.pausen=(v.pausen||[]).map(function(p){return {von:p.von,bis:p.bis}}).concat(offen)}
    else if(f==='o'){if(v.o)day.o=v.o;else delete day.o}
    else day[f]=v[f]});
  if(day.code||day.o==='frei'){day.beginn='';day.ende='';day.pausen=[]}}
function zkLeer(d){return !d||(!d.code&&!d.o&&!d.beginn&&!d.ende&&!d.bemerkung&&!(d.pausen&&d.pausen.length))}
function zkAufraeumen(r,iso){var d=r&&r.days&&r.days[iso];if(d&&zkLeer(d)&&!d.kor&&(!d.ke||d.ke.ges))delete r.days[iso]}
/* Mitarbeitende: neu = der Tag, wie er eingetragen wurde (null = leeren). Antwort 'antrag', 'zurueck' oder 'gleich'. */
function zkAntrag(r,iso,neu){r.days=r.days||{};var alt=r.days[iso]||null,v=zkDiff(alt,neu||{});
  if(!v){if(alt&&alt.kor){delete alt.kor;zkAufraeumen(r,iso);touch(r,{now:true});return 'zurueck'}return 'gleich'}
  var d=alt||(r.days[iso]={pausen:[]});d.kor={v:v,at:Date.now(),von:Auth.user.id};if(d.ke)delete d.ke;touch(r,{now:true});return 'antrag'}
function zkAntragText(a){return a==='antrag'?'Korrektur gespeichert. Sie gilt, sobald der Admin sie genehmigt hat.':(a==='zurueck'?'Korrektur zurückgezogen':' ')}   /* ' ' = nichts geändert, keine Meldung */
/* Der Admin ändert einen Tag von Hand, an dem ein Antrag hängt: Das ist der Entscheid. Eine noch nicht gesehene Antwort bleibt stehen. */
function zkAdminSpur(r,iso,day){var alt=r&&r.days&&r.days[iso];if(!alt)return;
  if(alt.kor&&alt.kor.v){var v=alt.kor.v,vor={},a=zkNorm(alt);Object.keys(v).forEach(function(f){vor[f]=a[f]});
    day.ke={ok:zkDiff(zkMit(alt,v),day)?0:1,at:Date.now(),von:userName(),v:v,vor:vor}}
  else if(alt.ke&&!alt.ke.ges)day.ke=alt.ke}
function zkLeeren(r,iso){if(!r||!r.days)return 'Tag geleert';
  if(!isAdmin()){if(uhrSperre())return 'UHR';return zkAntragText(zkAntrag(r,iso,null))}
  var leer={pausen:[]};zkAdminSpur(r,iso,leer);if(leer.ke)r.days[iso]=leer;else delete r.days[iso];touch(r,{now:true});return 'Tag geleert'}
function zkEntscheid(uid,iso,ok){if(!darfTeam(uid))return false;var r=zeRec(uid,String(iso).slice(0,7)),d=r&&r.days&&r.days[iso];if(!d||!d.kor||!d.kor.v)return false;
  var v=d.kor.v,vor={},a=zkNorm(d);Object.keys(v).forEach(function(f){vor[f]=a[f]});
  if(ok)zkAnwenden(d,v);
  d.ke={ok:ok?1:0,at:Date.now(),von:userName(),v:v,vor:vor};delete d.kor;touch(r,{now:true});return true}
function zkGesehen(uid,iso){var r=zeRec(uid,String(iso).slice(0,7)),d=r&&r.days&&r.days[iso];if(!d||!d.ke)return;
  d.ke={ok:d.ke.ok,at:d.ke.at,von:d.ke.von,ges:1};zkAufraeumen(r,iso);touch(r,{now:true})}
function zkAlle(fn){recs('zeiterf').forEach(function(r){var D=r.days||{};Object.keys(D).forEach(function(iso){if(D[iso])fn(r,iso,D[iso])})})}
function zkOffen(){var L=[];zkAlle(function(r,iso,d){if(d.kor&&d.kor.v&&(isAdmin()||!isLeit()||darfTeam(r.userId)))L.push({uid:r.userId,name:(rec(r.userId)&&rec(r.userId).name)||r.userName||'',iso:iso,day:d,at:d.kor.at||0})});
  return L.sort(function(a,b){return a.at-b.at||(a.iso<b.iso?-1:1)})}
function zkAntworten(uid){var L=[];zkAlle(function(r,iso,d){if(r.userId===uid&&d.ke&&!d.ke.ges)L.push({iso:iso,day:d})});return L.sort(function(a,b){return a.iso<b.iso?-1:1})}
function zkWartend(uid){var L=[];zkAlle(function(r,iso,d){if(r.userId===uid&&d.kor&&d.kor.v)L.push({iso:iso,day:d})});return L.sort(function(a,b){return a.iso<b.iso?-1:1})}
/* Ein Tag in Worten. Wörter stehen einzeln, damit sie in jeder Sprache stimmen; Zahlen und Namen bleiben, wie sie sind. */
function zkTagHTML(o){var t=[];
  if(o.code)t.push('<span class="notr">'+esc(o.code)+'</span> <span>'+esc(zeCodeLabel(o.code))+'</span>');
  else if(o.o==='frei')t.push('<span>Frei</span>');
  else{if(o.beginn||o.ende)t.push('<span class="notr">'+esc(o.beginn||'…')+'–'+esc(o.ende||'…')+'</span>'+(zePausenMin(o)?' · <span>Pause</span> <span class="notr">'+hm(zePausenMin(o))+'</span>':''));
    else t.push('<span>nicht erfasst</span>');
    if(o.o==='arbeit')t.push('<span>Arbeitstag</span>')}
  if(o.bemerkung)t.push('<span class="notr">«'+esc(o.bemerkung)+'»</span>');
  return t.join(' · ')}
function zkZeileHTML(x,kn){var d=x.day,v=d.kor.v,a=zkNorm(d),b=zkMit(d,v),dm=zeArbeitMin(b)-zeArbeitMin(a),zeit=!a.code&&!b.code;
  var name=x.name||(rec(x.uid)&&rec(x.uid).name)||'';
  return '<div class="zkrow" data-zk="'+esc(x.uid)+'|'+x.iso+'"><div class="zkkopf"><b class="notr">'+esc(name)+'</b> · <span class="notr">'+esc(fmtDate(x.iso))+'</span></div>'+
    '<div class="zkdiff"><span class="zkalt">'+zkTagHTML(a)+'</span> <span class="notr">→</span> <b class="zkneu">'+zkTagHTML(b)+'</b>'+
      ((zeit&&dm)?'<span class="zkpm notr '+(dm>0?'pos':'neg')+'">'+(dm>0?'+':'−')+hm(Math.abs(dm))+'</span>':'')+'</div>'+
    (kn?'<div class="actions"><button class="btn sm primary" data-act="zk-ok" data-u="'+esc(x.uid)+'" data-d="'+x.iso+'">Genehmigen</button><button class="btn sm" data-act="zk-nein" data-u="'+esc(x.uid)+'" data-d="'+x.iso+'">Ablehnen</button></div>':'')+'</div>'}
var ZK_M={t:0,adm:0,ich:0};
/* Admin: alle offenen Anträge, die Erklärung direkt darunter */
function zkAdminHTML(){if(!Auth.user||!darfTeam())return '';var L=zkOffen();ZK_M.adm=L.length;if(!L.length)return '';
  return '<div class="card zkcard" id="zkAdmin"><h2>Zeit-Korrekturen zu genehmigen <span class="cnt">'+L.length+'</span></h2>'+L.map(function(x){return zkZeileHTML(x,true)}).join('')+
    (L.length>=3?'<div class="actions" style="margin:10px 0 0"><button class="btn sm" data-act="zk-alle">Alle genehmigen</button></div>':'')+
    '<p class="hint" data-kurz="0" style="margin:10px 0 0">Genehmigt gilt die neue Zeit. Abgelehnt bleibt die alte. Die Person sieht die Antwort nach dem nächsten Abgleich.</p></div>'}
/* Mitarbeitende: Antworten auf eigene Korrekturen und was noch wartet */
function zkMeineHTML(){if(!Auth.user||isAdmin())return '';var uid=Auth.user.id,A=zkAntworten(uid),W=zkWartend(uid);ZK_M.ich=A.length;if(!A.length&&!W.length)return '';
  var h='<div class="card zkcard" id="zkMeine"><h2>Meine Zeit-Korrekturen</h2>';
  A.forEach(function(x){var k=x.day.ke;h+='<div class="zkrow '+(k.ok?'ok':'nein')+'"><div class="zkkopf"><span class="notr">'+esc(fmtDate(x.iso))+'</span> · <b class="zkst">'+(k.ok?'Genehmigt':'Abgelehnt')+'</b>'+(k.von?' · <span class="notr">'+esc(k.von)+'</span>':'')+'</div>'+
    '<div class="zkdiff"><span>Es gilt:</span> <b>'+zkTagHTML(zkNorm(x.day))+'</b></div><div class="actions"><button class="btn sm" data-act="zk-gesehen" data-d="'+x.iso+'">Gesehen</button></div></div>'});
  W.forEach(function(x){h+='<div class="zkrow wart"><div class="zkkopf"><span class="notr">'+esc(fmtDate(x.iso))+'</span> · <span class="zkst">Korrektur wartet</span></div><div class="zkdiff"><b>'+zkTagHTML(zkMit(x.day,x.day.kor.v))+'</b></div></div>'});
  return h+'</div>'}
/* Im Fenster eines Tages, direkt unter den Knöpfen */
function zkDialogHinweis(uid,iso,gilt){var hat=!!(gilt&&gilt.kor&&gilt.kor.v);
  if(isAdmin())return hat?'<div class="zkcard zkwart">'+zkZeileHTML({uid:uid,iso:iso,day:gilt},true)+'</div>':'';
  return (hat?'<p class="zkwart"><span>Diese Korrektur wartet auf die Genehmigung. Bis dahin gilt:</span> <b>'+zkTagHTML(zkNorm(gilt))+'</b></p><div class="actions"><button class="btn sm" data-act="zk-zurueck" data-d="'+iso+'">Korrektur zurückziehen</button></div>':'')+
    '<p class="hint zkhin" data-kurz="0">Von Hand Eingetragenes gilt erst, wenn der Admin es genehmigt hat. Gestempeltes gilt sofort.</p>'}
function zkNeuZeichnen(){try{if(S.view==='home')renderHomeBody();else render()}catch(e){}}
var konto42HTMLV2411=konto42HTML;
konto42HTML=function(){var h=konto42HTMLV2411.apply(this,arguments);try{if(!isAdmin())h+=zkMeineHTML()}catch(e){}return h};
/* Admin: zuoberst auf «Heute», auch wenn die Startseite sonst nur die ersten Schritte zeigt */
var dashHTMLV2411=dashHTML;
dashHTML=function(){var h=dashHTMLV2411.apply(this,arguments);try{if(isAdmin())h=uhrKarteHTML()+zkAdminHTML()+h}catch(e){}return h};
var zeitTabHTMLV2411=zeitTabHTML;
zeitTabHTML=function(){var h=zeitTabHTMLV2411.apply(this,arguments);try{h=(isAdmin()?zkAdminHTML():zkMeineHTML())+h}catch(e){}return h};
ADM_NOTIF.push(function(){return zkOffen().length?[{lvl:'gelb',t:'Zeit-Korrekturen warten auf deine Genehmigung',act:'zk-zeit',btn:'Ansehen'}]:[]});
/* Nach einem Abgleich: sagen, dass etwas Neues da ist */
function zkMelden(){try{if(!Auth.unlocked||!Auth.user)return;
  if(isAdmin()){var n=zkOffen().length;if(n>ZK_M.adm)toast('Neue Zeit-Korrektur zu genehmigen');ZK_M.adm=n}
  else{var m=zkAntworten(Auth.user.id).length;if(m>ZK_M.ich)toast('Die Antwort auf deine Zeit-Korrektur ist da');ZK_M.ich=m}
  var ae=document.activeElement;if(S.view==='home'&&(S.tab==='dash'||S.tab==='zeit')&&!document.getElementById('scrim')&&!(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)))renderHomeBody()}catch(e){}}
var mergeIncomingV2411=mergeIncoming;
mergeIncoming=async function(d){var e=await mergeIncomingV2411.apply(this,arguments);try{if(e&&d&&d.kind==='zeiterf'){clearTimeout(ZK_M.t);ZK_M.t=setTimeout(zkMelden,1200)}}catch(x){}return e};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled)return;var act=b.dataset.act;if(act.slice(0,3)!=='zk-')return;
  if(!Auth.unlocked||!Auth.user)return;
  if(act==='zk-ok'||act==='zk-nein'){if(zkEntscheid(b.dataset.u,b.dataset.d,act==='zk-ok')){if(document.getElementById('scrim')){ZED=null;closeDialog()}toast(act==='zk-ok'?'Genehmigt':'Abgelehnt');zkNeuZeichnen()}return}
  if(act==='zk-alle'){if(isAdmin()){var n=0;zkOffen().forEach(function(x){if(zkEntscheid(x.uid,x.iso,true))n++});if(n)toast('Genehmigt');zkNeuZeichnen()}return}
  if(act==='zk-gesehen'){zkGesehen(Auth.user.id,b.dataset.d);zkNeuZeichnen();return}
  if(act==='zk-zurueck'){var r=zeRec(Auth.user.id,String(b.dataset.d).slice(0,7)),d=r&&r.days&&r.days[b.dataset.d];if(d&&d.kor){delete d.kor;zkAufraeumen(r,b.dataset.d);touch(r,{now:true});toast('Korrektur zurückgezogen')}ZED=null;closeDialog();zkNeuZeichnen();return}
  if(act==='zk-zeit'){navTo('zeit');return}
  if(act==='zk-uhr-ok'){if(isAdmin()){uhrFrei();toast('Gespeichert');zkNeuZeichnen()}return}
});

/* ===== 2.41.1: Die Uhr des Geräts lässt sich nicht einfach zurückstellen =====
   Das Gerät merkt sich die späteste Zeit, die es je gesehen hat (nur auf diesem Gerät). Steht die Uhr mehr als 10 Minuten davor,
   wurde sie zurückgestellt: Mitarbeitende können dann weder stempeln noch Zeiten oder Spesen eintragen, bis die Uhr wieder stimmt.
   Frei wird das Gerät von selbst, sobald die Uhr die gemerkte Zeit wieder erreicht oder der Server dieselbe Zeit meldet;
   sonst gibt es ein Admin auf «Heute» frei. Den Admin sperrt die App nie. */
var UHR_KEY='servicemappe.uhrMax',UHR_TOL=10*60000;
function uhrMax(){return +lsGet(UHR_KEY)||0}
function uhrMerken(){try{var n=Date.now();if(n>uhrMax())lsSet(UHR_KEY,String(n))}catch(e){}}
function uhrZurueck(){var m=uhrMax();return !!(m&&Date.now()<m-UHR_TOL)}
function uhrFrei(){try{lsSet(UHR_KEY,String(Date.now()))}catch(e){}}
function uhrSperre(){if(!uhrZurueck()){uhrMerken();return false}
  if(isAdmin())return false;
  try{UHRF.am=0;uhrPruefen()}catch(e){}
  openDialog('<h2>Uhr prüfen</h2><p>Die Uhr dieses Geräts wurde zurückgestellt. Stempeln und Eintragen geht erst wieder, wenn Datum und Uhrzeit stimmen.</p><p class="hint" data-kurz="0">Stimmt die Uhr schon, gibt der Admin dieses Gerät frei.</p>'+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>',{center:true});return true}
function uhrKarteHTML(){if(!uhrZurueck())return '';
  return '<div class="card zkcard" id="uhrKarte"><h2>Uhr prüfen</h2><p style="margin:0 0 8px">Die Uhr wurde zurückgestellt. Mitarbeitende können auf diesem Gerät nicht stempeln und nichts eintragen, bis die Uhr stimmt.</p>'+
    '<p class="hint" style="margin:0 0 10px"><span>Zuletzt gesehen</span>: <b class="notr">'+esc(fmtStamp(uhrMax()))+'</b> · <span>Dieses Gerät</span>: <b class="notr">'+esc(fmtStamp(Date.now()))+'</b></p>'+
    '<div class="actions"><button class="btn sm primary" data-act="zk-uhr-ok">Die Uhr stimmt jetzt</button></div></div>'}
setInterval(function(){try{if(!document.hidden&&!uhrZurueck())uhrMerken()}catch(e){}},20000);

