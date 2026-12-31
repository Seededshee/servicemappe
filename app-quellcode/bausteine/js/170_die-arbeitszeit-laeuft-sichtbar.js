/* ⟪Baustein zeit243⟫ */
/* ===== 2.43: Die Arbeitszeit läuft sichtbar, in Sekunden =====
   Die Karte zeigte gross «Ist diesen Monat», «Soll» und «Saldo» und nur klein die Zeit von heute, in Minuten. Nach dem Stempeln stand dort eine
   Minute lang 0:00, und die Zahlen des Monats sahen aus wie ein Rest vom letzten Tag. Jetzt läuft zuoberst die Uhr von heute ab 0:00:00, der Monat
   steht klein und mit Namen darunter. Jeder Tag beginnt bei null.
   Zu «Kommen» und Pausen merkt sich die App den genauen Moment (t0, t1 in Millisekunden); massgebend für die Abrechnung bleiben Stunde und Minute. */
nowT=function(){var d=new Date();return pad2(d.getHours())+':'+pad2(d.getMinutes())};
function zeMs(hhmm,t){if(t&&isFinite(t)){var x=new Date(+t);if(pad2(x.getHours())+':'+pad2(x.getMinutes())===hhmm)return +t}   /* von Hand geändert: dann gilt die Uhrzeit */
  var m=t2m(hhmm);if(m==null)return null;var d=new Date();d.setHours(Math.floor(m/60),m%60,0,0);if(d.getTime()>Date.now()+59000)d.setDate(d.getDate()-1);return d.getTime()}
function zeLiveSek(day){if(!day||day.code||!day.beginn)return 0;if(day.ende)return zeArbeitMin(day)*60;var P=day.pausen||[],l=P[P.length-1],a=zeMs(day.beginn,day.t0),e=l&&l.von&&!l.bis?zeMs(l.von,l.t0):Date.now();if(a==null||e==null)return 0;var s=e-a;
  P.forEach(function(p){if(!p.von||!p.bis)return;var x=zeMs(p.von,p.t0),y=zeMs(p.bis,p.t1);if(x!=null&&y>x)s-=y-x});return Math.max(0,Math.floor(s/1000))}
function zePauseSek(day){var P=(day&&day.pausen)||[],l=P[P.length-1];return l&&l.von&&!l.bis?Math.max(0,Math.floor((Date.now()-zeMs(l.von,l.t0))/1000)):0}
function hms(s){s=Math.max(0,s|0);return Math.floor(s/3600)+':'+pad2(Math.floor(s/60)%60)+':'+pad2(s%60)}
/* Den genauen Moment festhalten */
var zePunchV243=zePunch;
zePunch=function(action,iso){var uid=Auth.user&&Auth.user.id,r=uid&&zeRec(uid,iso.slice(0,7)),d0=r&&zeDay(r,iso),vor=d0?JSON.stringify([d0.beginn,d0.ende,d0.pausen]):'',o=zePunchV243.apply(this,arguments);
  try{r=zeRec(uid,iso.slice(0,7));var d=r&&zeDay(r,iso),n=Date.now();if(!d||JSON.stringify([d.beginn,d.ende,d.pausen])===vor)return o;var P=d.pausen||[],l=P[P.length-1];
    if(action==='kommen')d.t0=n;else if(action==='pause'&&l&&!l.bis)l.t0=n;else if((action==='weiter'||action==='ende')&&l&&l.bis===nowT()&&!l.t1)l.t1=n}catch(e){}return o};
function zeHeute(uid){var iso=todayISO(),g=zeGestern(uid),t=g||iso,r=zeRec(uid,t.slice(0,7)),d=r&&!r.deleted?zeDay(r,t):null;return {iso:iso,tag:t,gestern:!!g,day:d,st:zeState(d)}}
konto42HTML=function(){if(!Auth.user||isAdmin()||!braucht('zeit'))return '';
  var uid=Auth.user.id,H=zeHeute(uid),day=H.day,st=H.st,ym=curMonat(),m=zeMonth(uid,ym),soll=zeDaySoll(H.tag,day,uid),pa=zePausenMin(day),offen=false,hk=zeDayKind(H.iso,day,uid),frei=!zeHasEntry(day)&&(hk==='frei'||hk==='schule');
  try{offen=!!zeHeuteOffenHint(uid)}catch(e){}
  var stand=st==='arbeit'?'<span class="ku-s an">läuft</span>':st==='pause'?'<span class="ku-s">Pause</span>':st==='fertig'?'<span class="ku-s">Feierabend</span>':'',o='';
  if(st==='code')o='<p class="ku-t">'+esc(uiWort(zeCodeLabel(day.code)))+'</p>';
  else if(frei)o='<p class="ku-t">'+(hk==='schule'?'Heute ist Schultag.':'Heute ist frei.')+'</p>';
  else{var T=[];if(day&&day.beginn)T.push('<span>'+(st==='fertig'?'<span class="notr">'+esc(day.beginn+' – '+day.ende)+'</span>':'<span>seit</span> <span class="notr">'+esc(day.beginn)+'</span>')+'</span>');else T.push('<span>Heute noch nicht gestempelt</span>');
    if(st==='pause')T.push('<span><span>Pause</span> <span class="notr" id="k42Pause">'+hms(zePauseSek(day))+'</span></span>');else if(pa)T.push('<span><span>Pause</span> <span class="notr">'+hm(pa)+'</span></span>');if(soll>0)T.push('<span><span>Soll</span> <span class="notr">'+hm(soll)+'</span></span>');
    o='<div class="ku-z notr'+(st==='arbeit'?' an':'')+'" id="k42Live">'+(st==='fertig'?hm(zeArbeitMin(day)):hms(zeLiveSek(day)))+'</div><p class="ku-i">'+T.join(' · ')+'</p>'}
  /* Wer am Wochenende oder an einem Feiertag doch arbeitet, stempelt auch dann gleich hier */
  var pk=frei&&hk==='frei'?'<div class="k-punch"><button class="btn big" data-act="ze-punch" data-p="kommen" data-d="'+H.iso+'">'+I.play+'Kommen</button></div>':konto42PunchHTML(H.iso,H.gestern?null:day),mo=AW_MONL[+ym.slice(5,7)-1];
  var h='<div class="card kuhr nofalt" id="kUhr" data-tag="'+H.iso+'|'+H.tag+'"><div class="ku-k"><h2>'+(H.gestern?'Schicht seit gestern':'Arbeitszeit heute')+'</h2>'+stand+'</div>'+o+pk.replace(/<p class="hint"[\s\S]*?<\/p>/,'')+
    zl([{act:'nav',d:{t:'zeit'},t:mo,s:offen?'bis gestern':'bis heute',w:'<span><span class="notr">'+hm(m.ist)+'</span> <span>von</span> <span class="notr">'+hm(m.sollBis)+'</span></span><small><span>Saldo</span> <span class="notr">'+hmSign(m.saldoBis)+'</span></small>'}],'ku-m')+'</div>';
  try{h+=zkMeineHTML()}catch(e){}return h};
k42Tick=function(){try{if(document.hidden||!Auth.user||S.view!=='home')return;var a=document.getElementById('k42Live'),b=document.getElementById('zeLive'),K=document.getElementById('kUhr');if(!a&&!b&&!K)return;var H=zeHeute(Auth.user.id);
    /* Ein neuer Tag: Die Karte beginnt von selbst wieder bei null, auch wenn die App über Nacht offen war */
    if(K&&K.dataset.tag!==H.iso+'|'+H.tag){refreshView();return}if(H.st!=='arbeit'&&H.st!=='pause')return;
    var t=hms(zeLiveSek(H.day));if(a&&a.textContent!==t)a.textContent=t;if(b&&b.textContent!==t)b.textContent=t;var p=document.getElementById('k42Pause');if(p)p.textContent=hms(zePauseSek(H.day))}catch(e){}};
setInterval(k42Tick,1000);
/* Zeiterfassung: dieselbe Uhr */
var zeStempelHTMLV243=zeStempelHTML;
zeStempelHTML=function(){var h=zeStempelHTMLV243.apply(this,arguments);try{var H=zeHeute(Auth.user.id);if(H.st==='arbeit'||H.st==='pause')h=h.replace(/(<b id="zeLive")>[^<]*</,'$1 class="notr">'+hms(zeLiveSek(H.day))+'<')}catch(e){}return h};
(function(){var st=document.createElement('style');st.textContent='.kuhr{margin:0 0 12px;padding:16px 16px 14px}.ku-k{display:flex;align-items:center;justify-content:space-between;gap:10px}.ku-k h2{margin:0;font-size:16px}.ku-s{flex:none;display:inline-flex;align-items:center;gap:7px;font-size:14px;color:var(--ink-2)}.ku-s.an{color:var(--ok);font-weight:600}.ku-s.an::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--ok)}'+
  '@media (prefers-reduced-motion:no-preference){.ku-s.an::before{animation:kupuls 2s ease-in-out infinite}@keyframes kupuls{50%{opacity:.25}}}.ku-z{margin:6px 0 0;font-size:46px;line-height:1.1;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.01em;color:var(--ink-3)}.ku-z.an{color:var(--ink)}.ku-i{margin:4px 0 12px;font-size:14.5px;color:var(--ink-2)}.ku-t{margin:8px 0 12px}'+
  '.kuhr .k-punch{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px;margin:0 0 12px}.kuhr .k-punch .btn.big{min-width:0;width:100%;padding:12px 10px}.kuhr .k-punch .pill{justify-self:start}.kuhr .ku-m{margin:0}.ku-m .zl-w{max-width:64%}.ku-m .zl-w small{display:block;margin-top:1px;font-size:13.5px;color:var(--ink-3)}';
  document.head.appendChild(st)})();

