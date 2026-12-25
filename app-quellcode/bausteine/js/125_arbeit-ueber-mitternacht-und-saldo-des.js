/* ⟪Baustein zeit232⟫ */
/* ===== 2.32: Arbeit über Mitternacht und Saldo des Vormonats =====
   Endete eine Schicht nach Mitternacht (Pikett, Notfall), zählte der Tag 0 Stunden, und «Feierabend» liess sich nach Mitternacht nicht
   mehr stempeln. Jetzt zählt eine Schicht bis 12 Stunden auch über Mitternacht, und die von gestern lässt sich noch abschliessen.
   Der Saldo eines Monats ging im nächsten nur weiter, wenn der Admin ihn von Hand eintrug, sonst begann jeder Monat bei 0. Ab Januar
   2027 übernimmt die App ihn selbst; ein Eintrag von Hand geht vor. Ältere Monate bleiben, wie sie sind. */
var ZE_VOR_AB='2027-01',ZE_NACHT=720,ZE_VM=null;
function zeUeber(a,e){return a!=null&&e!=null&&e<a&&e+1440-a<=ZE_NACHT}
function zeNacht(day){var a=t2m(day&&day.beginn);return zeUeber(a,t2m(day&&day.ende||''))||!!(day&&!day.ende&&zeUeber(a,t2m(nowT())))}
zePausenMin=function(day){if(!day)return 0;var a=t2m(day.beginn),n=zeNacht(day),t=0;
  (day.pausen||[]).forEach(function(p){var x=t2m(p.von),y=t2m(p.bis);if(x==null||y==null)return;if(n){if(x<a)x+=1440;if(y<a)y+=1440}if(y>x)t+=y-x});return t};
zeArbeitMin=function(day){if(!day||day.code)return 0;var a=t2m(day.beginn),e=t2m(day.ende);if(a==null||e==null)return 0;if(zeUeber(a,e))e+=1440;return e<=a?0:Math.max(0,e-a-zePausenMin(day))};
zeLiveMin=function(day){if(!day||day.code)return 0;var a=t2m(day.beginn);if(a==null)return 0;var ps=day.pausen||[],l=ps[ps.length-1],e=t2m(day.ende||(l&&l.von&&!l.bis?l.von:nowT()));
  if(e==null)return 0;if(zeUeber(a,e))e+=1440;return Math.max(0,e-a-zePausenMin(day))};
/* Schicht von gestern, die noch läuft (und heute ist noch nichts erfasst): Datum, sonst '' */
function zeGestern(uid){var d=new Date();d.setDate(d.getDate()-1);var g=isoOf(d.getTime()),r=zeRec(uid,g.slice(0,7)),x=r&&!r.deleted?zeDay(r,g):null;
  if(!x||x.code||x.ende||!zeUeber(t2m(x.beginn),t2m(nowT())))return '';var h=todayISO(),q=zeRec(uid,h.slice(0,7));return zeHasEntry(q&&!q.deleted?zeDay(q,h):null)?'':g}
var zeStempelHTMLV232=zeStempelHTML;
zeStempelHTML=function(iso){var g=iso===todayISO()?zeGestern(Auth.user.id):'';if(!g)return zeStempelHTMLV232.apply(this,arguments);
  return zeStempelHTMLV232(g).replace('<h2>Heute · ','<h2>Schicht seit gestern · ').replace('<span>Heute erfasst</span>','<span>Bisher erfasst</span>').replace('Heute ist kein fester Arbeitstag. Erfasste Zeit zählt','Gestern war kein fester Arbeitstag. Erfasste Zeit zählt')};
var konto42PunchHTMLV232=konto42PunchHTML;
konto42PunchHTML=function(iso,day){var u=Auth.user&&Auth.user.id,g=u&&iso===todayISO()?zeGestern(u):'';if(!g)return konto42PunchHTMLV232.apply(this,arguments);
  var y=zeDay(zeRec(u,g.slice(0,7)),g);return '<p class="hint" style="margin:0 0 6px"><span>Schicht seit gestern</span>, <span class="notr">'+esc(y.beginn)+'</span></p>'+konto42PunchHTMLV232(g,y)};
/* Saldo des Vormonats */
function zeVorher(uid,ym){var s=zeStart(uid),d=new Date(+ym.slice(0,4),+ym.slice(5,7)-2,1),p=d.getFullYear()+'-'+pad2(d.getMonth()+1);if(!s||p<s.slice(0,7))return 0;
  if(!ZE_VM){ZE_VM={};setTimeout(function(){ZE_VM=null},0)}var k=uid+p;if(ZE_VM[k]===undefined){var m=zeMonth(uid,p);ZE_VM[k]=p<curMonat()?m.neu:m.neuBis}return ZE_VM[k]}
var zeMonthV232=zeMonth;
zeMonth=function(uid,ym){var m=zeMonthV232.apply(this,arguments),r=zeRec(uid,ym);if(ym<ZE_VOR_AB||(r&&!r.deleted&&r.saldoVormonat!=null))return m;
  m.vor=zeVorher(uid,ym);m.neu=m.vor+m.saldo;m.neuBis=m.vor+m.saldoBis;return m};
var touchV232z=touch;touch=function(r){if(r&&r.kind==='zeiterf')ZE_VM=null;return touchV232z.apply(this,arguments)};
var zeVormonatDialogV232=zeVormonatDialog;
zeVormonatDialog=function(uid,ym){var q=zeVormonatDialogV232.apply(this,arguments),i=$('#zeVor'),r=zeRec(uid,ym);if(!i||ym<ZE_VOR_AB)return q;
  if(!r||r.deleted||r.saldoVormonat==null){i.value='';i.placeholder=String(Math.round(zeMonth(uid,ym).vor))}
  i.insertAdjacentHTML('afterend','<span class="fhint">Leer lassen: Die App übernimmt den Saldo des Vormonats selbst.</span>');return q};
var zeVormonatSaveV232=zeVormonatSave;
zeVormonatSave=function(uid,ym){var i=$('#zeVor');if(ym<ZE_VOR_AB||!i||String(i.value).trim())return zeVormonatSaveV232.apply(this,arguments);
  var r=zeRec(uid,ym);if(r&&!r.deleted&&r.saldoVormonat!=null){delete r.saldoVormonat;touch(r,{now:true})}closeDialog();if(S.tab==='zeit')render();toast('Übertrag gespeichert')};

