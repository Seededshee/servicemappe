/* ⟪Baustein zeit2281⟫ */
/* ===== 2.28.1: Zeiterfassung für alle Firmen =====
   Bisher galten fest die Arbeitstage Dienstag bis Samstag und die Feiertage des Kantons Zürich, und wer die Zeiterfassung nie
   benutzt hat, bekam trotzdem Minusstunden. Jetzt sind die Arbeitstage der Firma und jeder Person frei wählbar (Mo bis So).
   Neue Firmen beginnen mit der üblichen Woche ihres Landes (Schweiz: Montag bis Freitag), die Zürcher Feiertage gibt es nur noch
   für Firmen in der Schweiz und in Liechtenstein (das nächste Jahr kommt von selbst dazu), und das Soll zählt ab dem ersten
   erfassten Tag. Bestehende Firmen behalten Arbeitstage und Feiertage; wer schon vor dieser Version erfasst hat, behält seine Zahlen. */
var ZE_NEU_AB='2026-12-24',ZE_ST=null;
function zeTagListe(a){var o=(Array.isArray(a)?a:[]).map(Number).filter(function(d,i,L){return d>=0&&d<=6&&L.indexOf(d)===i});return o.sort(function(x,y){return (x+6)%7-(y+6)%7})}
zeTage=function(){var o=zeTagListe(settings().zeitTage);return o.length?o:[2,3,4,5,6]};
zeArbeitstage=function(uid){var u=rec(uid),o=zeTagListe(u&&u.arbeitstage);return o.length?o:zeTage()};
/* Übliche Arbeitswoche eines Landes: alle Tage ausser dem Wochenende (Angaben des Browsers) */
function landTage(l){var w=null;try{var L=new Intl.Locale('und-'+l);w=((L.getWeekInfo?L.getWeekInfo():L.weekInfo)||{}).weekend}catch(e){}
  if(!w||!w.length)w=[6,7];var o=[1,2,3,4,5,6,7].filter(function(d){return w.indexOf(d)<0}).map(function(d){return d%7});return zeTagListe(o.length?o:[1,2,3,4,5])}

/* Soll und «nicht erfasst» erst ab dem ersten erfassten Tag */
var touchV2280=touch;touch=function(r){if(r&&r.kind==='zeiterf')ZE_ST=null;return touchV2280.apply(this,arguments)};
function zeStart(uid){if(!ZE_ST){ZE_ST={};setTimeout(function(){ZE_ST=null},0)}
  if(ZE_ST[uid]===undefined){var m='';recs('zeiterf').forEach(function(r){if(r.userId!==uid||(m&&r.ym>m.slice(0,7)))return;
    Object.keys(r.days||{}).forEach(function(d){var x=r.days[d];if(x&&(x.beginn||x.code)&&(!m||d<m))m=d})});ZE_ST[uid]=m}
  return ZE_ST[uid]}
var zeDayKindV2280=zeDayKind;
zeDayKind=function(iso,day,uid){var k=zeDayKindV2280.apply(this,arguments);if(k!=='arbeit'||!uid||(day&&day.o)||zeHasEntry(day))return k;
  var s=zeStart(uid);if(s&&s<ZE_NEU_AB)return k;return iso<(s||todayISO())?'frei':k};

/* Karte auf «Heute»: Wochenstunden der Person statt fest 42 */
function zeKontoH(uid){return String(Math.round(zeWocheEffU(uid)/6)/10).replace('.',DZ())}

/* Feiertage: Zürcher Liste nur für Firmen in der Schweiz und in Liechtenstein */
function ftVonApp(it){return !!it&&zhFeiertage(+String(it.date).slice(0,4))[it.date]===it.name}
function ftUnveraendert(r){var L=(r&&r.items)||[],J={};if(!L.length||!L.every(ftVonApp))return false;L.forEach(function(x){J[String(x.date).slice(0,4)]=1});
  return Object.keys(J).every(function(y){return L.filter(function(x){return String(x.date).slice(0,4)===y}).length===Object.keys(zhFeiertage(+y)).length})}
function ftDazu(r,y,namen){var m=zhFeiertage(y),n=0;Object.keys(m).forEach(function(d){if(namen&&!namen[m[d]])return;if(!r.items.some(function(x){return x.date===d})){r.items.push({date:d,name:m[d]});n++}});
  if(n)r.items.sort(function(a,b){return a.date<b.date?-1:1});return n}
var feiertageEnsureV2280=feiertageEnsure;
feiertageEnsure=function(){var r=feiertageRec();
  if(!r){if(landCH())return feiertageEnsureV2280.apply(this,arguments);r={id:'feiertage',kind:'feiertage',createdAt:Date.now(),items:[]};Store.cases.set('feiertage',r);touch(r,{now:true});return r}
  /* Das nächste Jahr: gleiche Feiertage wie bisher, einmal pro Jahr; eigene und gelöschte Einträge bleiben, wie sie sind */
  if(landCH()&&isAdmin()){var y=new Date().getFullYear(),n=0;r.items=r.items||[];[y,y+1].forEach(function(z){if((+r.bis||0)>=z||r.items.some(function(x){return +String(x.date).slice(0,4)===z}))return;
    var N={},vor=r.items.filter(function(x){return +String(x.date).slice(0,4)===z-1&&ftVonApp(x)});if(!vor.length)return;vor.forEach(function(x){N[x.name]=1});n+=ftDazu(r,z,N);r.bis=z});if(n)touch(r,{now:true})}
  return r};

/* Neue Firma und Wechsel des Landes: Arbeitswoche und Feiertage passen sich an, solange niemand sie geändert hat */
var teamNeuStartV2280=teamNeuStart;
teamNeuStart=async function(){var r=await teamNeuStartV2280.apply(this,arguments);try{var s=settings();s.zeitTage=landTage(LAND());saveSettings(s)}catch(e){console.warn(e)}return r};
function landFolgt(alt,neu){if(alt===neu||LAND()!==neu||!isAdmin())return;var ch=function(l){return l==='CH'||l==='LI'},a=landTage(alt),b=landTage(neu),s=settings(),r;
  if(String(zeTagListe(s.zeitTage))===String(a)&&String(a)!==String(b)){s.zeitTage=b;saveSettings(s)}
  if(ch(alt)===ch(neu))return;r=feiertageRec();
  if(!ch(neu)){if(ftUnveraendert(r)){r.items=[];touch(r,{now:true})}}
  else if(!r||!(r.items||[]).length){if(!r)feiertageEnsure();else{var y=new Date().getFullYear();ftDazu(r,y);ftDazu(r,y+1);touch(r,{now:true})}}}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.sprw!=='land'||!isAdmin())return;var alt=LAND(),neu=t.value;setTimeout(function(){try{landFolgt(alt,neu)}catch(e){console.warn(e)}},0)},true);

/* Admin › Mitarbeiter › Arbeitszeit: Arbeitstage der Firma */
var maParamHTMLV2280=maParamHTML;
maParamHTML=function(){var h=maParamHTMLV2280.apply(this,arguments),k='Daraus ergibt sich das Pensum jeder Person.</span></label>',i=h.indexOf(k);if(i<0)return h;i+=k.length;
  var T=zeTage(),N=['So','Mo','Di','Mi','Do','Fr','Sa'];
  return h.slice(0,i)+'<div class="grp" style="margin:12px 0 14px"><span class="lab"><span>Arbeitstage</span> (<span>Firma</span>)</span><div class="seg zetage">'+[1,2,3,4,5,6,0].map(function(d){return '<button type="button" data-act="fz-tag" data-v="'+d+'" aria-pressed="'+(T.indexOf(d)>=0)+'">'+N[d]+'</button>'}).join('')+'</div><span class="fhint">Gilt für die ganze Firma.</span></div>'+h.slice(i)};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="fz-tag"]');if(!b||!Auth.unlocked||!isAdmin())return;ev.preventDefault();ev.stopPropagation();
  var d=+b.dataset.v,a=zeTage(),i=a.indexOf(d);if(i>=0){if(a.length<=1){toast('Mindestens ein Arbeitstag.');return}a.splice(i,1)}else a.push(d);
  var s=settings();s.zeitTage=zeTagListe(a);saveSettings(s);maRefresh()},true);

