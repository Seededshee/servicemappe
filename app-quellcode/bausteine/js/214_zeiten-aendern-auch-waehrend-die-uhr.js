/* ⟪Baustein aendern246⟫ */
/* ===== 2.46: Zeiten ändern, auch während die Uhr läuft (David, 1.1.2027, 14:00 bis 14:11) =====
   Mitarbeitende: Jede Änderung wartet auf den Admin, die Uhr läuft weiter. Bis er entscheidet, gilt der alte Stand (zeitkorr2411, pikett246).
   Admin: Seine Änderung gilt sofort, auch während die Uhr läuft. Der Mitarbeiter sieht danach auf «Heute», was vorher war und was jetzt gilt, bis er «Gesehen» antippt.
   Geschrieben werden nur die Felder, die der Admin wirklich geändert hat: Drückt der Mitarbeiter inzwischen «Pause» oder «Stopp», bleibt das stehen.
   Am Tag: ke={ok:2, at, von, v: neu, vor: alt}; bei Extrastunden: adm={at, von, d, a, v, b, ges} (der Stand davor); gst={von, a}: so war es gestempelt. */
var zeEditDialogV246=zeEditDialog;zeEditDialog=function(iso,uid){var r=zeEditDialogV246.apply(this,arguments);if(ZED&&ZED.iso===iso&&!ZED.vor){var q=zeRec(ZED.uid,iso.slice(0,7)),d=q&&!q.deleted?zeDay(q,iso):null;ZED.vor=clone(d||{pausen:[]})}return r};
var zeDaySaveV246=zeDaySave;zeDaySave=function(){if(!ZED||!isAdmin())return zeDaySaveV246.apply(this,arguments);
  var iso=ZED.iso,uid=ZED.uid,ym=iso.slice(0,7),c=$('#zeCode').value,ende=$('#zeEnde').value,n=ZED.pausen.length,P=ZED.pausen.filter(function(p,i){return p.von&&(p.bis||(i===n-1&&!ende))}),nat=(zePersonArbeitstag(iso,uid)||zeIsSchultag(iso,uid)),o=(ZED.o&&((ZED.o==='arbeit')!==nat))?ZED.o:'';
  var neu={code:c,beginn:c?'':$('#zeBeginn').value,ende:c?'':ende,pausen:c?[]:P,bemerkung:$('#zeBem').value.trim(),o:o||undefined},r=zeEnsure(uid,ym,(rec(uid)&&rec(uid).name)||''),alt=zeDay(r,iso),v=zkDiff(ZED.vor||{pausen:[]},neu);
  ZED=null;closeDialog();function fertig(t){if(S.tab==='zeit')render();else refreshView();toast(t||'Gespeichert')}
  if(!v&&!(alt&&alt.kor))return fertig();
  var d=clone(alt||{pausen:[]}),vor={},a=zkNorm(alt||{});if(v){Object.keys(v).forEach(function(f){vor[f]=a[f]});zkAnwenden(d,v);if(v.beginn!=null)delete d.t0}
  if(alt&&alt.kor){delete d.kor;delete d.ke;zkAdminSpur(r,iso,d)}else if(v&&uid!==Auth.user.id){var k=alt&&alt.ke;if(k&&!k.ges&&k.ok===2&&k.vor)Object.keys(k.vor).forEach(function(f){vor[f]=k.vor[f];if(v[f]==null)v[f]=k.v[f]});d.ke={ok:2,at:Date.now(),von:userName(),v:v,vor:vor}}
  if(zkLeer(d)&&!d.ke)delete r.days[iso];else r.days[iso]=d;touch(r,{now:true});if(v&&uid!==Auth.user.id)audit('Arbeitszeit geändert: '+zePerson(uid)+', '+iso);fertig()};
/* ---------- Mitarbeitende: was der Admin geändert hat ---------- */
var zkMeineHTMLV246=zkMeineHTML;zkMeineHTML=function(){var h=zkMeineHTMLV246.apply(this,arguments);if(!Auth.user||isAdmin())return h;var uid=Auth.user.id,L=zkAntworten(uid).filter(function(x){return x.day.ke.ok===2&&x.day.ke.vor});if(!L.length)return h;
  /* aus der Liste der Antworten herausnehmen, sie stehen in einer eigenen Karte */
  try{var d=document.createElement('div');d.innerHTML=h;L.forEach(function(x){var b=d.querySelector('[data-act="zk-gesehen"][data-d="'+x.iso+'"]'),z=b&&b.closest('.zkrow');if(z)z.remove()});var k=d.querySelector('#zkMeine');if(k&&!k.querySelector('.zkrow'))k.remove();h=d.innerHTML}catch(e){console.warn(e)}
  return aeKarte('Der Admin hat deine Arbeitszeit geändert',L.map(function(x){var e=x.day.ke;return {d:x.iso,von:e.von,alt:zkTagHTML(zkMit(x.day,e.vor)),neu:zkTagHTML(zkNorm(x.day)),act:'zk-gesehen',at:{d:x.iso}}}))+h};
function aeKarte(t,L){return '<div class="card zkcard nofalt aek"><h2>'+t+'</h2>'+L.map(function(x){return '<div class="zkrow"><div class="zkkopf"><span class="notr">'+esc(fmtDate(x.d))+'</span>'+(x.von?' · <span class="notr">'+esc(x.von)+'</span>':'')+'</div><div class="zkdiff"><span>Vorher</span>: '+x.alt+'</div><div class="zkdiff"><span>Jetzt</span>: <b>'+x.neu+'</b></div><div class="actions"><button type="button" class="btn sm" data-act="'+x.act+'"'+Object.keys(x.at).map(function(k){return ' data-'+k+'="'+esc(x.at[k])+'"'}).join('')+'>Gesehen</button></div></div>'}).join('')+'</div>'}
function aePxTag(o){return '<span>'+zgsWort(o.a)+'</span> · <span class="notr">'+esc(o.v||'…')+'–'+esc(o.b||'…')+'</span>'}
function aePxHTML(uid){var L=pxZeiten(uid).filter(function(r){return r.adm&&!r.adm.ges});return L.length?aeKarte('Der Admin hat deine Extrastunden geändert',L.map(function(r){var a=r.adm;return {d:a.d,von:a.von,alt:aePxTag(a),neu:(r.d!==a.d?'<span class="notr">'+esc(fmtDate(r.d))+'</span> · ':'')+aePxTag({a:r.a,v:r.von,b:r.bis}),act:'pk-ges',at:{id:r.id,v:'a'}}})):''}
var kuObenV246a=kuOben;kuOben=function(){var h=kuObenV246a.apply(this,arguments);try{if(Auth.user&&!isAdmin()&&braucht('zeit'))h+=aePxHTML(Auth.user.id)}catch(e){console.warn('Änderung',e)}return h};
/* Nach dem Abgleich die passende Meldung */
var zkMeldenV246=zkMelden;zkMelden=function(){try{if(Auth.unlocked&&Auth.user&&!isAdmin()){var A=zkAntworten(Auth.user.id);if(A.length>ZK_M.ich&&A.some(function(x){return x.day.ke.ok===2&&Date.now()-x.day.ke.at<6048e5})){ZK_M.ich=A.length;toast('Der Admin hat deine Arbeitszeit geändert')}}}catch(e){}return zkMeldenV246.apply(this,arguments)};
/* ---------- Die laufende Uhr: direkt zu den Zeiten von heute ---------- */
var kuRestV246a=kuRest;kuRest=function(uid){var h=kuRestV246a.apply(this,arguments);try{var H=zeHeute(uid);if(H.st==='arbeit'||H.st==='pause')h=zl([{act:'ze-edit',d:{d:H.tag,u:uid},ic:I.pen,t:'Zeiten von heute ändern'}],'ku-m')+h}catch(e){}return h};
