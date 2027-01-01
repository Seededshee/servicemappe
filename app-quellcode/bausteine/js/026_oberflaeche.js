/* ---------- Oberfläche ---------- */
var ZE_VIEW={ym:null,user:null};
function zeitTabHTML(){
  var admin=isAdmin(),emps=spMitarbeiter(),uid=admin?(ZE_VIEW.user||(emps[0]&&emps[0].id)||Auth.user.id):Auth.user.id,ym=ZE_VIEW.ym||curMonat();
  if(admin&&!emps.length)return '<div class="empty"><h2>Keine Mitarbeiter</h2><p class="hint">Zuerst die Mitarbeiter anlegen.'+qh('Die Zeiterfassung ist für Mitarbeiter. Lege unter Admin → Mitarbeiter → Benutzer Mitarbeiter an.')+'</p></div>';
  var name=(rec(uid)&&rec(uid).name)||(zeRec(uid,ym)&&zeRec(uid,ym).userName)||userName();
  var m=zeMonth(uid,ym),own=uid===Auth.user.id;
  var h=(own&&!admin&&ym===curMonat())?zeStempelHTML(todayISO()):'';if(!admin)h+=zeOverviewHTML(uid,ym);
  h+='<p class="hint" style="margin:0 0 12px">Arbeitszeit erfassen: stempeln oder von Hand eintragen. Soll '+hm(zeSollMinU(uid))+' ('+hDec(zeSollMinU(uid))+' h) pro Arbeitstag. Das Wochenmuster gilt automatisch; einzelne Tage lassen sich beim Tag ab- oder zuwählen.'+(admin?' Als Admin siehst und korrigierst du alle.':'')+'</p>'+(admin?'':'<p class="hint zkhin" data-kurz="0" style="margin:-6px 0 12px">Von Hand Eingetragenes gilt erst, wenn der Admin es genehmigt hat. Gestempeltes gilt sofort.</p>');
  /* Auswahl */
  h+='<div class="card"><div class="grid" style="margin:0">';
  if(admin){var ma=spMitarbeiter();h+='<label class="fld"><span class="lab">Mitarbeiter</span><select data-ze="user">'+ma.map(function(x){return '<option value="'+esc(x.id)+'"'+(x.id===uid?' selected':'')+'>'+esc(x.name)+'</option>'}).join('')+'</select></label>'}
  h+='<label class="fld"><span class="lab">Monat</span><select data-ze="ym">'+zeMonateOpt(uid,ym)+'</select></label></div>';
  var vu=rec(uid),tagN=['So','Mo','Di','Mi','Do','Fr','Sa'],canCfg=isAdmin(),dis=canCfg?'':' disabled',arb=zeArbeitstage(uid);
  if(vu&&vu.role==='lehrling'){
    h+='<div class="grp" style="margin:12px 0 0"><span class="lab">Arbeitstage (Wochenmuster)</span><div class="seg zetage">'+[1,2,3,4,5,6].map(function(d){return '<button type="button" data-act="ze-arbeitstag" data-u="'+esc(uid)+'" data-v="'+d+'" aria-pressed="'+(arb.indexOf(d)>=0)+'"'+dis+'>'+tagN[d]+'</button>'}).join('')+'</div><span class="fhint">Gilt automatisch jede Woche (Mo–Sa). Einzelne Tage lassen sich beim jeweiligen Tag ab- oder zuwählen. Woche: '+hm(arb.length*zeSollMinU(uid))+' Std.'+(canCfg?'':' Vom Admin festgelegt.')+'</span></div>';
    var sch=zeSchultage(uid);
    var perioden=zeSchulPerioden(uid);if(!perioden.length)perioden=[{from:todayISO(),days:[]}];
    h+='<div class="grp" style="margin:12px 0 0"><span class="lab">Schultage (Berufsschule)</span><span class="fhint" style="margin-bottom:6px">Schultage zählen als erfüllt, ohne Stempeln.'+qh('Soll gilt als erfüllt, kein Stempeln. Wechselt der Schultag, mit «Wechsel ab Datum» einen neuen Zeitraum anlegen; Vergangenes bleibt.')+'</span>'+
      perioden.map(function(pr,i){return '<div class="schulper"><div class="schulper-top">ab <input type="date" data-act="ze-schul-from" data-u="'+esc(uid)+'" data-i="'+i+'" value="'+esc(pr.from)+'"'+dis+'>'+((perioden.length>1&&canCfg)?'<button class="chip wegb" data-act="ze-schul-del" data-u="'+esc(uid)+'" data-i="'+i+'" aria-label="Zeitraum entfernen">'+I.trash+'</button>':'')+'</div>'+
        '<div class="seg zetage">'+[1,2,3,4,5,6].map(function(d){return '<button type="button" data-act="ze-schultag" data-u="'+esc(uid)+'" data-i="'+i+'" data-v="'+d+'" aria-pressed="'+((pr.days||[]).indexOf(d)>=0)+'"'+dis+'>'+tagN[d]+'</button>'}).join('')+'</div></div>'}).join('')+
      (canCfg?'<div class="actions" style="margin-top:4px"><button class="btn sm" data-act="ze-schul-add" data-u="'+esc(uid)+'">'+I.plus+'Wechsel ab Datum</button></div>':'')+'</div>';}
  var laufend=(ym===curMonat()),sa=laufend?m.saldoBis:m.saldo,ne=laufend?m.neuBis:m.neu;
  h+='<div class="kzgrid" style="margin-top:12px">'+
    '<div><span>Ist '+esc(monatLabel(ym))+'</span><b>'+hm(m.ist)+'</b></div>'+
    '<div><span>Soll '+(laufend?'bis heute':'Monat')+'</span><b>'+hm(laufend?m.sollBis:m.soll)+'</b></div>'+
    '<div class="'+(sa<0?'red':'')+'"><span>Saldo '+(laufend?'bis heute':'Monat')+'</span><b>'+hmSign(sa)+'</b></div>'+
    '<div><span>Übertrag Vormonat</span><b>'+hmSign(m.vor)+'</b></div>'+
    '<div class="'+(ne<0?'red':'')+'"><span>Saldo neu</span><b>'+hmSign(ne)+'</b></div>'+
    '<div><span>Ferien / Krankheit'+(m.schule?' / Schule':'')+'</span><b>'+m.ferien+' / '+m.krank+(m.schule?' / '+m.schule:'')+'</b></div></div>'+
    (laufend?'<p class="hint" style="margin:8px 0 0">Soll Monat gesamt: '+hm(m.soll)+'. Der laufende Saldo zählt nur die Tage bis heute.</p>'+zeHeuteOffenHint(uid):'');
  h+='<div class="actions"><button class="btn" data-act="ze-pdf" data-u="'+esc(uid)+'" data-m="'+ym+'">'+I.pdf+'Monats-PDF</button>'+(admin?'<button class="btn" data-act="ze-vormonat" data-u="'+esc(uid)+'" data-m="'+ym+'">Übertrag Vormonat setzen</button>':'')+'</div></div>';
  /* Tagesliste */
  h+=(admin?zeOverviewHTML(uid,ym):'')+'<details class="card zedet"'+(ZE_VIEW.open?' open':'')+'><summary><b>Tage bearbeiten</b><span class="hint">Zeiten korrigieren und Tage nachtragen</span></summary><div class="listhead"><h2 style="margin:0">Tage</h2>'+((own||admin)?'<button class="btn sm" data-act="ze-add" data-u="'+esc(uid)+'" data-m="'+ym+'">'+I.plus+'Weiteren Tag erfassen</button>':'')+'</div>';
  if(m.fehlend.length)h+='<div class="note gold" style="margin:0 0 10px"><b>Nicht erfasst:</b> '+m.fehlend.map(function(d){return esc(fmtDate(d).slice(0,5))}).join(', ')+'. Bitte nachtragen.</div>';
  h+=zeDaysListHTML(uid,ym)+'</details>';
  return h;
}
function zeTageText(uid){var n=['So','Mo','Di','Mi','Do','Fr','Sa'],days=uid?zeArbeitstage(uid):zeTage();return days.map(function(d){return n[d]}).join('–')}
function zeMonateOpt(uid,cur){var set={};recs('zeiterf').forEach(function(r){if(r.userId===uid)set[r.ym]=1});set[curMonat()]=1;set[cur]=1;var abM=isAdmin()?'':zeAbMonat(uid);
  /* Vormonat und nächste ein, zwei Monate zur Auswahl */
  var base=new Date();for(var k=-2;k<=1;k++){var d=new Date(base.getFullYear(),base.getMonth()+k,1);set[d.getFullYear()+'-'+pad2(d.getMonth()+1)]=1}
  if(abM){var mitD={};recs('zeiterf').forEach(function(r){if(r.userId===uid&&Object.keys(r.days||{}).length)mitD[r.ym]=1});Object.keys(set).forEach(function(ym){if(ym<abM&&ym!==cur&&!mitD[ym])delete set[ym]})}
  return Object.keys(set).sort().reverse().map(function(ym){return '<option value="'+ym+'"'+(ym===cur?' selected':'')+'>'+esc(monatLabel(ym))+'</option>'}).join('')}
function zeLiveMin(day){if(!day||day.code)return 0;var a=t2m(day.beginn);if(a==null)return 0;var ps=day.pausen||[],open=ps.length&&ps[ps.length-1].von&&!ps[ps.length-1].bis;
  var e=day.ende?t2m(day.ende):(open?t2m(ps[ps.length-1].von):t2m(nowT()));if(e==null)return 0;return Math.max(0,e-a-zePausenMin(day))}
function zeTick(){if(S.view!=='home'||S.tab!=='zeit'||!Auth.user)return;var iso=todayISO(),r=zeRec(Auth.user.id,iso.slice(0,7)),day=r?zeDay(r,iso):null;if(zeState(day)!=='arbeit')return;
  var live=zeLiveMin(day),soll=zeDaySoll(iso,day,Auth.user.id),a=document.getElementById('zeLive');if(a)a.textContent=hm(live);var b=document.getElementById('zeLiveSaldo');if(b){b.textContent=hmSign(live-soll);b.className='ze-livesaldo '+((live-soll)<0?'neg':'pos')}zeShiftUpd(live,soll)}
function zeStempelHTML(iso){
  var r=zeRec(Auth.user.id,iso.slice(0,7)),day=r?zeDay(r,iso):null,st=zeState(day),live=day?zeLiveMin(day):0,soll=zeDaySoll(iso,day,Auth.user.id);
  var hk=zeDayKind(iso,day,Auth.user.id),schuleHeute=!zeHasEntry(day)&&hk==='schule',freiHeute=!zeHasEntry(day)&&hk==='frei';
  var h='<div class="card ze-stamp"><h2>Heute · '+esc(fmtDate(iso))+'</h2>';
  if(schuleHeute){h+='<p>Heute ist <b>Schultag</b>. Das Soll ('+hm(soll)+') gilt als erfüllt, du musst nicht stempeln.</p><div class="actions"><button class="btn" data-act="ze-edit" data-d="'+iso+'">Trotzdem Zeit erfassen</button></div></div>';return h}
  if(freiHeute){h+='<p>Heute ist ein <b>freier Tag</b>. Kein Soll, nichts zu erfassen.</p><div class="actions"><button class="btn" data-act="ze-edit" data-d="'+iso+'">Trotzdem Zeit erfassen</button></div></div>';return h}
  if(zeArbeitstage(Auth.user.id).indexOf(new Date(iso+'T12:00:00').getDay())<0&&st!=='code')h+='<p class="hint" style="margin:0 0 8px">Heute ist kein fester Arbeitstag. Erfasste Zeit zählt als Überzeit (Soll 0).</p>';
  if(st==='code'){h+='<p>'+uiSatz('Als @ erfasst.','<b>'+esc(uiWort(zeCodeLabel(day.code)))+'</b>')+'</p>'}
  else{
    h+='<div class="ze-now"><span>Heute erfasst</span><b id="zeLive">'+hm(live)+'</b>'+((day&&day.beginn&&day.ende)?'<span class="ze-livesaldo '+((live-soll)<0?'neg':'pos')+'" id="zeLiveSaldo">'+hmSign(live-soll)+'</span>':'')+(day&&day.beginn?'<span class="hint">Soll '+hm(soll)+' · seit '+esc(day.beginn)+(day.ende?' bis '+esc(day.ende):'')+'</span>':'')+'</div>';
    h+=zeShiftHTML(live,soll)+'<div class="ze-btns">';
    if(st==='neu')h+='<button class="btn primary big" data-act="ze-punch" data-p="kommen" data-d="'+iso+'">'+I.play+'Kommen</button>';
    else if(st==='arbeit')h+='<button class="btn big" data-act="ze-punch" data-p="pause" data-d="'+iso+'">'+I.pause+'Pause</button><button class="btn primary big" data-act="ze-punch" data-p="ende" data-d="'+iso+'">'+I.stop+'Feierabend</button>';
    else if(st==='pause')h+='<button class="btn primary big" data-act="ze-punch" data-p="weiter" data-d="'+iso+'">'+I.play+'Weiter arbeiten</button><button class="btn big" data-act="ze-punch" data-p="ende" data-d="'+iso+'">'+I.stop+'Feierabend</button>';
    else h+='<span class="pill ok">Feierabend erfasst</span>';
    h+='</div>';
  }
  h+='<div class="actions"><button class="btn" data-act="ze-edit" data-d="'+iso+'">Korrigieren / Tag bearbeiten</button></div></div>';
  return h;
}
function zeDaysListHTML(uid,ym){
  var r=zeRec(uid,ym),days=zeMonthDays(ym),admin=isAdmin(),own=uid===Auth.user.id,rows='',curKw=null;
  days.forEach(function(iso){
    var d=new Date(iso+'T12:00:00'),dow=d.getDay();
    var day=r?zeDay(r,iso):null,dk=zeDayKind(iso,day,uid);if(dk!=='arbeit'&&dk!=='schule'&&!zeHasEntry(day)&&!(day&&day.o)&&dk!=='code')return;   /* Arbeits-/Schultage + Einträge + Einzel-Übersteuerungen */
    var ft=feiertag(iso),k=zeDayKind(iso,day,uid),soll=zeDaySoll(iso,day,uid),arbeit=zeArbeitMin(day),hasE=zeHasEntry(day);
    var laeuft=!!(iso===todayISO()&&day&&day.beginn&&!day.ende&&!day.code);if(laeuft)arbeit=zeLiveMin(day);
    var schule=!hasE&&k==='schule',frei=!hasE&&k==='frei',kommt=(!hasE&&k==='arbeit'&&iso>todayISO())||laeuft,saldo=(schule||frei||kommt)?0:((day&&day.code&&day.code!=='KO')?0:(arbeit-soll));
    var kw=isoWeek(d);if(curKw!==null&&kw!==curKw)rows+='<div class="ze-wsep"></div>';curKw=kw;
    var locked=!zeEditable(iso),canEdit=(admin||own)&&!locked;
    var info=schule?'<span class="pill">S Schule</span>':(frei?'<span class="pill">Frei</span>':(ft&&!(day&&day.code)?'<span class="pill">FT '+esc(ft)+'</span>'+(day&&day.beginn?' '+esc(day.beginn)+'–'+esc(day.ende||'…')+(zePausenMin(day)?' · Pause '+hm(zePausenMin(day)):''):(hasE||kommt)?'':' <span class="hint">nicht erfasst</span>'):(day&&day.code?'<span class="pill gold">'+esc(day.code)+' '+esc(zeCodeLabel(day.code))+'</span>':
      (day&&day.beginn?esc(day.beginn)+'–'+esc(day.ende||'…')+(zePausenMin(day)?' · Pause '+hm(zePausenMin(day)):''):kommt?'':'<span class="hint">nicht erfasst</span>'))));if(day&&day.kor)info+='<span class="pill zkp">Korrektur wartet</span>';
    rows+='<div class="ze-row'+(k==='arbeit'&&!hasE&&iso<todayISO()?' miss':'')+'">'+
      '<span class="ze-d"><b>'+esc(fmtDate(iso).slice(0,5))+'</b> '+['So','Mo','Di','Mi','Do','Fr','Sa'][dow]+'</span>'+
      '<span class="ze-i">'+info+(day&&day.bemerkung?' <span class="hint">· '+esc(day.bemerkung)+'</span>':'')+(locked&&own&&!admin?' <span class="hint">· eingefroren</span>':'')+'</span>'+
      '<span class="ze-a">'+(schule?hm(soll):(frei?'–':(hasE?hm(arbeit):'–')))+'</span>'+
      '<span class="ze-s '+(saldo<0?'neg':saldo>0?'pos':'')+'">'+((schule||frei||kommt)?(schule?hmSign(0):'–'):((day&&day.code&&day.code!=='KO')?'–':hmSign(saldo)))+'</span>'+
      (canEdit?'<button class="btn sm" data-act="ze-edit" data-d="'+iso+'"'+(admin&&!own?' data-u="'+esc(uid)+'"':'')+'>Bearbeiten</button>':'<span></span>')+'</div>';
  });
  return '<div class="ze-list"><div class="ze-row head"><span class="ze-d">Tag</span><span class="ze-i">Zeiten / Code</span><span class="ze-a">Ist</span><span class="ze-s">Saldo</span><span></span></div>'+rows+'</div>';
}
function isoWeek(d){var t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));var dn=(t.getUTCDay()+6)%7;t.setUTCDate(t.getUTCDate()-dn+3);var f=new Date(Date.UTC(t.getUTCFullYear(),0,4));return 1+Math.round(((t-f)/86400000-3+((f.getUTCDay()+6)%7))/7)}
function zeAddDayDialog(uid,ym){
  var today=todayISO();
  openDialog('<h2>Weiteren Tag erfassen</h2><p>Die erfasste Zeit zählt als Überzeit (Soll 0).</p>'+
    '<label class="fld"><span class="lab">Datum</span><input id="zeAddDate" type="date" value="'+esc(today)+'"></label>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="ze-add-go" data-u="'+esc(uid||'')+'">Weiter</button></div>',{center:true});
}
/* Tag bearbeiten / korrigieren */
var ZED=null;
function zeEditDialog(iso,uid){
  uid=uid||Auth.user.id;
  if(!zeEditable(iso)&&!(isAdmin())){toast(isLehrling()?'Dieser Tag ist eingefroren (älter als 2 Wochen). Änderungen nur durch den Admin.':'Eingefroren. Nur der Admin kann das ändern.');return}var ym=iso.slice(0,7),r=zeRec(uid,ym),day=(r&&zeDay(r,iso))||{pausen:[]},zkGilt=day;if(!isAdmin()&&day.kor&&day.kor.v)day=zkMit(day,day.kor.v);
  var kind0=zeDayKind(iso,day,uid);
  ZED={iso:iso,uid:uid,o:(day.o||''),pausen:(day.pausen||[]).map(function(p){return {von:p.von||'',bis:p.bis||''}})};
  var ft=feiertag(iso),natWork=(zePersonArbeitstag(iso,uid)||zeIsSchultag(iso,uid)),curWork=(day.o?day.o==='arbeit':natWork);
  openDialog('<h2>'+esc(fmtDate(iso))+' · '+['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'][new Date(iso+'T12:00:00').getDay()]+'</h2>'+
    (ft?(landCH()?'<p class="hint">Feiertag Kanton Zürich: '+esc(ft)+'. Soll 0.</p>':'<p class="hint"><span>Feiertag</span> · <span>'+esc(ft)+'</span></p>'):'')+
    '<div class="grp" style="margin:0 0 10px"><span class="lab">Dieser Tag</span><div class="seg"><button type="button" data-act="ze-o" data-v="arbeit" aria-pressed="'+curWork+'">Arbeitstag</button><button type="button" data-act="ze-o" data-v="frei" aria-pressed="'+(!curWork)+'">Frei</button></div><span class="fhint">Einzeln für diesen Tag. «Arbeitstag» rechnet das Soll '+hm(zeSollMinU(uid))+', «Frei» setzt es auf 0. Normal: '+(natWork?'Arbeitstag':'frei')+'.</span></div>'+
    '<div class="grid"><label class="fld"><span class="lab">Code</span><select id="zeCode">'+ZE_CODES.map(function(c){return '<option value="'+c[0]+'"'+((day.code||'')===c[0]?' selected':'')+'>'+(c[0]?c[0]+' · ':'')+c[1]+'</option>'}).join('')+'</select><span class="fhint">Ferien, Krankheit usw. Bei einem Code werden keine Zeiten gerechnet.</span></label></div>'+
    '<div id="zeTimes"><div class="grid"><label class="fld"><span class="lab">Beginn</span><input id="zeBeginn" type="time" value="'+esc(day.beginn||'')+'"></label><label class="fld"><span class="lab">Ende</span><input id="zeEnde" type="time" value="'+esc(day.ende||'')+'"></label></div>'+
    '<span class="lab">Pausen</span><div id="zePausen">'+zePausenEditHTML()+'</div><div class="actions"><button class="btn sm" data-act="ze-pause-add">'+I.plus+'Pause</button></div></div>'+
    '<label class="fld"><span class="lab">Bemerkung (Kunde, Auftrags-Nr., Ort)</span><input id="zeBem" value="'+esc(day.bemerkung||'')+'"></label>'+
    '<div class="tot" id="zeCalc" style="margin-top:8px"></div>'+
    '<div class="foot">'+((r&&zeDay(r,iso))?'<button class="btn danger" data-act="ze-day-del" data-d="'+iso+'" data-u="'+esc(uid)+'">'+I.trash+'Leeren</button>':'')+'<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="ze-day-save">'+(isAdmin()?'Speichern':'Korrektur beantragen')+'</button></div>'+zkDialogHinweis(uid,iso,zkGilt),{wide:true});
  zeToggleTimes();zeCalc();
}
function zePausenEditHTML(){if(!ZED)return '';return (ZED.pausen.length?ZED.pausen.map(function(p,i){return '<div class="grid zepause"><label class="fld"><span class="lab">von</span><input type="time" data-zep="'+i+'" data-zf="von" value="'+esc(p.von)+'"></label><label class="fld"><span class="lab">bis</span><input type="time" data-zep="'+i+'" data-zf="bis" value="'+esc(p.bis)+'"></label><button class="chip wegb" data-act="ze-pause-del" data-i="'+i+'" aria-label="Pause entfernen">'+I.trash+'</button></div>'}).join(''):(landCH()?'<span class="hint">Keine Pause erfasst. Ab 7 Std. sind mind. 30 Min. Pause vorgeschrieben.</span>':''))}
function zeToggleTimes(){var c=$('#zeCode'),t=$('#zeTimes');if(c&&t)t.style.display=c.value?'none':''}
function zeCalc(){var el=$('#zeCalc');if(!el)return;var c=$('#zeCode').value,beginn=$('#zeBeginn').value,ende=$('#zeEnde').value;
  var day={beginn:beginn,ende:ende,pausen:ZED.pausen,code:c,o:ZED.o||undefined};var soll=zeDaySoll(ZED.iso,day,ZED.uid),arbeit=zeArbeitMin(day),saldo=(c&&c!=='KO')||ZED.o==='frei'?0:arbeit-soll;
  el.innerHTML='<span>Pausen</span><b>'+hm(zePausenMin(day))+'</b><span>Arbeitszeit</span><b>'+hm(arbeit)+'</b><span>Sollzeit</span><b>'+hm(soll)+'</b><span class="big">Saldo</span><b class="big '+(saldo<0?'':'')+'">'+(c&&c!=='KO'?'–':hmSign(saldo))+'</b>'}
function zeDaySave(){
  if(!ZED)return;if(!zeEditable(ZED.iso)&&!isAdmin()){toast('Eingefroren. Nur der Admin kann das ändern.');return}var ym=ZED.iso.slice(0,7),r=zeEnsure(ZED.uid,ym,(rec(ZED.uid)&&rec(ZED.uid).name)||''),c=$('#zeCode').value;
  var pausen=ZED.pausen.filter(function(p){return p.von&&p.bis});
  var natWork=(zePersonArbeitstag(ZED.iso,ZED.uid)||zeIsSchultag(ZED.iso,ZED.uid)),o=(ZED.o&&((ZED.o==='arbeit')!==natWork))?ZED.o:'';
  var day={code:c,beginn:c?'':$('#zeBeginn').value,ende:c?'':$('#zeEnde').value,pausen:c?[]:pausen,bemerkung:$('#zeBem').value.trim(),o:o||undefined};
  if(o==='frei'){day.beginn='';day.ende='';day.pausen=[]}
  if(!isAdmin()){if(uhrSperre())return;var zkA=zkAntrag(r,ZED.iso,day);ZED=null;closeDialog();if(S.tab==='zeit')render();else refreshView();if(zkAntragText(zkA)!==' ')toast(zkAntragText(zkA));return}
  zkAdminSpur(r,ZED.iso,day);
  if(!c&&!o&&!day.beginn&&!day.ende&&!day.bemerkung&&!day.ke){delete r.days[ZED.iso]}else r.days[ZED.iso]=day;
  touch(r,{now:true});ZED=null;closeDialog();if(S.tab==='zeit')render();else refreshView();toast('Gespeichert')}
function zeVormonatDialog(uid,ym){
  var r=zeRec(uid,ym),cur=(r&&r.saldoVormonat)||0;
  openDialog('<h2>Übertrag Vormonat</h2><p>Saldo aus dem Vormonat in Minuten (für den Monatsübertrag). Plus für Guthaben, Minus für Minusstunden. Beispiel: +510 für +8:30, -120 für −2:00.</p>'+
    '<label class="fld"><span class="lab">Übertrag (Minuten)</span><input id="zeVor" inputmode="numeric" value="'+esc(String(cur))+'"></label>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="ze-vormonat-save" data-u="'+esc(uid)+'" data-m="'+ym+'">Speichern</button></div>',{center:true})}
function zeVormonatSave(uid,ym){var v=parseInt($('#zeVor').value,10)||0,r=zeEnsure(uid,ym,(rec(uid)&&rec(uid).name)||'');r.saldoVormonat=v;touch(r,{now:true});closeDialog();if(S.tab==='zeit')render();toast('Übertrag gespeichert')}
/* Feiertage verwalten (Admin): eigene Liste mit Klartext, gilt für alle, Soll 0, erscheint im PDF */
function feiertageDialog(){
  if(!isAdmin())return;var r=feiertageEnsure(),items=(r.items||[]).slice().sort(function(a,b){return a.date<b.date?-1:1}),jahr=new Date().getFullYear();
  openDialog('<h2>Feiertage</h2><p class="hint" style="margin:0 0 10px">Freie Tage für alle, mit Namen.'+qh('Eigene Liste mit Klartext. An diesen Tagen ist das Soll 0; die Bezeichnung erscheint im Monats-PDF. Gilt für alle Mitarbeiter und wird abgeglichen.')+'</p>'+
    '<div class="ftlist">'+(items.length?items.map(function(it){return '<div class="erow"><span class="t"><b>'+esc(fmtDate(it.date))+'</b><span>'+esc(it.name||'')+'</span></span><button class="chip wegb" data-act="ft-del" data-d="'+esc(it.date)+'" aria-label="Entfernen">'+I.trash+'</button></div>'}).join(''):'<div class="emptyline">Keine Feiertage erfasst.</div>')+'</div>'+
    '<div class="grid" style="margin-top:12px"><label class="fld"><span class="lab">Datum</span><input id="ftDate" type="date"></label><label class="fld"><span class="lab">Bezeichnung</span><input id="ftName" placeholder="z. B. Weihnachten"></label></div>'+
    '<div class="foot" style="flex-wrap:wrap;gap:8px">'+(landCH()?'<button class="btn" data-act="ft-fill" data-y="'+jahr+'">Kanton Zürich · '+jahr+' einfügen</button><button class="btn" data-act="ft-fill" data-y="'+(jahr+1)+'">'+(jahr+1)+' einfügen</button>':'')+'<button class="btn primary" data-act="ft-add">Hinzufügen</button><button class="btn" data-act="dlg-close">Schliessen</button></div>',{wide:true});
}
function feiertageAdd(){var d=$('#ftDate').value,n=$('#ftName').value.trim();if(!d){toast('Bitte ein Datum wählen');return}var r=feiertageEnsure();r.items=r.items||[];
  if(!r.items.some(function(x){return x.date===d}))r.items.push({date:d,name:n||'Feiertag'});else r.items.forEach(function(x){if(x.date===d)x.name=n||x.name});
  r.items.sort(function(a,b){return a.date<b.date?-1:1});touch(r,{now:true});feiertageDialog()}
function feiertageDel(d){var r=feiertageEnsure();r.items=(r.items||[]).filter(function(x){return x.date!==d});touch(r,{now:true});feiertageDialog()}
function feiertageFill(y){var r=feiertageEnsure(),m=zhFeiertage(y),n=0;r.items=r.items||[];Object.keys(m).forEach(function(iso){if(!r.items.some(function(x){return x.date===iso})){r.items.push({date:iso,name:m[iso]});n++}});
  r.items.sort(function(a,b){return a.date<b.date?-1:1});touch(r,{now:true});toast(n+' Feiertage eingefügt');feiertageDialog()}
/* ---------- Monats-PDF (Querformat, nach Vorlage ZE-01) ---------- */
async function buildZeitPdf(uid,ym){
  var doc=await PDFLib.PDFDocument.create(),helv=await doc.embedFont(PDFLib.StandardFonts.Helvetica),helvB=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
  var W=841.89,H=595.28,L=30,R=W-30,clean=pdfCleaner(helv),ink=PDFLib.rgb(0.1,0.1,0.1),grey=PDFLib.rgb(0.42,0.42,0.42),barc=PDFLib.rgb(0.914,0.914,0.902),rule=PDFLib.rgb(0.8,0.8,0.8),gold=PDFLib.rgb(0.055,0.373,0.412);
  var st=settings(),r=zeRec(uid,ym),name=(rec(uid)&&rec(uid).name)||(r&&r.userName)||'',m=zeMonth(uid,ym);
  var page,y;
  var cols=[['Datum',L,52],['Tag',L+52,26],['Beginn',L+78,46],['Pause von',L+124,52],['bis',L+176,42],['Pause 2 von',L+218,52],['bis',L+270,42],['Ende',L+312,52],['Pausen',L+364,40],['Arbeitszeit',L+404,52],['Soll',L+456,42],['Saldo',L+498,46],['Code',L+544,34],['Bemerkung',L+578,R-(L+578)-70],['Woche',R-70,70]];
  function head(ohne){page=doc.addPage([W,H]);y=H-34;
    var kt=clean(inZ('ZEITERFASSUNG',' ',monatLabel(ym))),fk=clean(roh(firmaKopf()));page.drawText(kt,{x:L,y:y,size:15,font:helvB,color:ink});
    var kg=13;while(kg>7&&helvB.widthOfTextAtSize(fk,kg)>R-L-helvB.widthOfTextAtSize(kt,15)-20)kg-=0.25;page.drawText(fk,{x:R-helvB.widthOfTextAtSize(fk,kg),y:y,size:kg,font:helvB,color:ink});y-=14;
    page.drawText(clean(inZ(roh(st.firmaZeile),st.firmaZeile?'  ·  ':'','Pensum',': ',inTage(zeTageText(uid)),' · ',hDec(zeArbeitstage(uid).length*zeSollMinU(uid))+' Std./Woche',' · ','Soll '+hm(zeSollMinU(uid))+' ('+hDec(zeSollMinU(uid))+' h)/Tag')),{x:L,y:y,size:8,font:helv,color:grey});y-=14;
    page.drawText(clean(inZ('Name',': ',roh(name||'________________'),'     ','Personal-Nr.',': __________     ','Abteilung / Funktion',': __________')),{x:L,y:y,size:9,font:helv,color:ink});y-=8;
    page.drawLine({start:{x:L,y:y},end:{x:R,y:y},thickness:0.6,color:gold});y-=14;if(ohne)return;
    page.drawRectangle({x:L,y:y-3,width:R-L,height:13,color:barc});
    cols.forEach(function(c){var ct=clean(PDF_UI&&c[0]==='Soll'?'Sollzeit':c[0]);inZwei(page,helvB,ct,c[1]+2,y,6.5,c[2]-4,ink)});y-=16;}
  function need(h){if(y-h<40)head()}
  head();
  var days=zeMonthDays(ym),curKw=null,kwIst=0,lastWorkIso=null,weekRows=[];
  function flushWeek(kw){if(!weekRows.length)return;var last=weekRows[weekRows.length-1];var wt=clean(inZ('KW '+kw,': ',hm(kwIst)));page.drawText(wt,{x:R-68,y:last.y,size:inPass(helvB,wt,7.5,67),font:helvB,color:ink});weekRows=[];kwIst=0}
  days.forEach(function(iso){
    var d=new Date(iso+'T12:00:00'),dow=d.getDay();var day0=r?zeDay(r,iso):null,dk0=zeDayKind(iso,day0,uid);if(dk0!=='arbeit'&&dk0!=='schule'&&!zeHasEntry(day0)&&!(day0&&day0.o)&&dk0!=='code')return;
    var kw=isoWeek(d);if(curKw!==null&&kw!==curKw){flushWeek(curKw)}curKw=kw;
    var day=r?zeDay(r,iso):null,ft=feiertag(iso),dk=zeDayKind(iso,day,uid),soll=zeDaySoll(iso,day,uid),arbeit=zeArbeitMin(day),hasE=zeHasEntry(day),schule=!hasE&&dk==='schule',frei=!hasE&&dk==='frei',code=schule?'S':(frei?'FREI':(day&&day.code||'')),
        saldo=(schule||frei)?0:((code&&code!=='KO')?0:arbeit-soll);
    need(14);
    var ps=(day&&day.pausen)||[];
    var row=[clean(fmtDate(iso).slice(0,6)),['So','Mo','Di','Mi','Do','Fr','Sa'][dow],
      code?'':(day&&day.beginn||''),(ps[0]&&ps[0].von)||'',(ps[0]&&ps[0].bis)||'',(ps[1]&&ps[1].von)||'',(ps[1]&&ps[1].bis)||'',
      code?'':(day&&day.ende||''),code?'':(zePausenMin(day)?hm(zePausenMin(day)):''),
      schule?hm(soll):(frei?'':(code&&code!=='KO'?'':(day&&(day.beginn||day.code)?hm(arbeit):''))),frei?'0:00':hm(soll),
      schule?hmSign(0):(frei?'–':(code&&code!=='KO'?'–':((day&&(day.beginn||day.code))?hmSign(saldo):''))),(frei?'':(code||(ft?'FT':''))),clean(schule?'Schule':(frei?'Frei':(ft?(day&&day.bemerkung?inZ(ft,' · ',roh(day.bemerkung)):ft):roh((day&&day.bemerkung)||''))))];
    var bz=pdfWrap(helv,clean(roh(row[13]||'')),7,cols[13][2]-4).filter(Boolean),bh=8*Math.max(0,bz.length-1);if(bh)need(14+bh);
    cols.forEach(function(c,i){if(i>=row.length)return;if(i===13){bz.forEach(function(z,n){page.drawText(z,{x:c[1]+2,y:y-8*n,size:7,font:helv,color:ink})});return}var tx=clean(String(row[i]||''));page.drawText(tx,{x:c[1]+2,y:y,size:inPass(helv,tx,7.5,c[2]-3),font:helv,color:ink})});
    page.drawLine({start:{x:L,y:y-3-bh},end:{x:R,y:y-3-bh},thickness:0.3,color:rule});
    weekRows.push({y:y});if(schule)kwIst+=soll;else if(frei){}else if(!(day&&day.code))kwIst+=arbeit;else if(code==='KO')kwIst+=arbeit;
    y-=14+bh;lastWorkIso=iso;
  });
  flushWeek(curKw);
  /* Monatszusammenfassung */
  need(60);y-=6;page.drawLine({start:{x:L,y:y},end:{x:R,y:y},thickness:0.6,color:gold});y-=16;
  var sumY=y,cw=(R-L)/6;
  function cell(i,lab,val,strong){var x=L+(i%6)*cw,yy=sumY-Math.floor(i/6)*30,lt=clean(lab);page.drawText(lt,{x:x,y:yy,size:inPass(helv,lt,7,cw-6),font:helv,color:grey});page.drawText(clean(val),{x:x,y:yy-12,size:strong?11:10,font:strong?helvB:helv,color:ink})}
  var lfM=(ym===curMonat());cell(0,'Ist Monat',hm(m.ist),true);cell(1,lfM?'Soll bis heute':'Soll Monat',hm(lfM?m.sollBis:m.soll),true);cell(2,lfM?'Saldo bis heute':'Saldo Monat',hmSign(lfM?m.saldoBis:m.saldo),true);
  cell(3,'Saldo Vormonat',hmSign(m.vor));cell(4,'Saldo neu',hmSign(lfM?m.neuBis:m.neu),true);cell(5,m.schule?inZ('Ferien / Krankh.',' / ','Schule'):'Ferien / Krankh.',m.ferien+' / '+m.krank+(m.schule?' / '+m.schule:''));
  y=sumY-54;pxPdf(uid,ym,{n:function(h){if(y-h<40)head(1)},g:function(){return y},s:function(v){y=v},p:function(){return page},L:L,R:R,f:helv,b:helvB,c:clean,ink:ink});
  var cz=clean('Codes: F Ferien · FT Feiertag · S Schule · K Krankheit · U Unfall · KO Kompensation · W Weiterbildung · MZ Militär/Zivilschutz');page.drawText(cz,{x:L,y:y,size:inPass(helv,cz,6.5,R-L),font:helv,color:grey});y-=16;
  page.drawText('________________________________',{x:L,y:y,size:9,font:helv,color:ink});page.drawText('________________________________',{x:L+300,y:y,size:9,font:helv,color:ink});y-=10;
  page.drawText(clean('Unterschrift Mitarbeiter/in, Datum'),{x:L,y:y,size:7,font:helv,color:grey});page.drawText(clean('Visum Vorgesetzte/r, Datum'),{x:L+300,y:y,size:7,font:helv,color:grey});
  /* Fusszeile */
  doc.getPages().forEach(function(p,i){p.drawText(clean(inZ('Zeiterfassung',' ZE-01 · ',roh(name),' · ',monatLabel(ym))),{x:L,y:22,size:7,font:helv,color:grey});
    var pg=clean('Seite '+(i+1)+' von '+doc.getPages().length);p.drawText(pg,{x:R-helv.widthOfTextAtSize(pg,7),y:22,size:7,font:helv,color:grey})});
  doc.setTitle(inZ('Zeiterfassung',' ',roh(name),' ',monatLabel(ym)));doc.setAuthor(st.firma||firmaName());
  return await doc.save();
}
async function zeitPdf(uid,ym){try{var by=await buildZeitPdf(uid,ym);var name=(rec(uid)&&rec(uid).name)||'Mitarbeiter';await saveFile(fnJoin('ZE',fnPerson(name),ym)+'.pdf',new Blob([by],{type:'application/pdf'}));toast('Zeiterfassung erstellt')}catch(e){console.error(e);toast('Das PDF liess sich nicht erstellen.')}}

/* ---------- Hilfen für Ereignisse ---------- */
function curKunde(){if(S.view==='kunde')return rec(S.id);if(S.view==='einsatz')return kundeOf(auftragOf(E()));return null}
/* Zahl aus Eingabefeld: Tausendertrenner (Apostroph ' ’, Leerschlag), Komma oder Punkt als Dezimalzeichen, «1.234,50» und «1,234.50».
   Bei mehreren Trennern gilt der letzte als Dezimalzeichen; ein einzelner Trenner ist immer das Dezimalzeichen. Ungültiges ergibt 0. */
function num(v){
  var s=String(v==null?'':v).replace(/[\s\u00a0\u2009\u202f'\u2018\u2019\u00b4\u02bc]/g,'').replace(/\u2212/g,'-');
  var c=s.lastIndexOf(','),d=s.lastIndexOf('.');
  if(c>=0&&d>=0)s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(c>=0)s=s.indexOf(',')===c?s.replace(',','.'):s.replace(/,/g,'');
  else if(d>=0&&s.indexOf('.')!==d)s=s.replace(/\./g,'');
  var n=parseFloat(s);return isNaN(n)?0:n}
/* Rappen-Regel: Ein Franken hat 100 Rappen. Beträge mit mehr als zwei Nachkommastellen gibt es nicht:
   zu genaue Eingaben werden beim Verlassen des Feldes auf ganze Rappen gerundet (1.005 wird 1.01). */
var MONEY_SEL='#katNeuPreis,[data-kf="ek"],[data-kf="preis"],[data-bf="preis"],[data-bp="preis"],#tlBetrag,[data-rf="preis"],[data-rk="anzahlung"],#nfFreiPreis,[data-col="preis"],[data-zf="preis"],#lstKP,#etnPreis,[data-kvf="preis"],[data-kvk="versandPreis"],#spBetrag,[data-anfi],[data-f="liste"],#vkAddP,[data-vkpay],#tgP,[data-anfe="chf"],[data-set="anfahrtProH"],[data-set="versandKosten"],[data-set^="kvGeb"],[data-set="ans0"],[data-set="ans1"]';
function rappenOk(n){var c=Math.abs(n)*gT();return Math.abs(c-Math.round(parseFloat(c.toPrecision(12))))<1e-6}
function moneyFix(el){
  var raw=String(el.value==null?'':el.value).trim();if(!raw)return false;
  var n=num(raw);if(!isFinite(n)||rappenOk(n))return false;
  var f=r2(n);el.value=gFest(f);
  try{el.dispatchEvent(new Event('input',{bubbles:true}))}catch(e){}
  toast((gS()===3?'Gerundet: CHF ':'Auf ganze Rappen gerundet: CHF ')+chf(f));return true}
document.addEventListener('change',function(ev){var el=ev.target;if(el&&el.matches&&el.matches(MONEY_SEL))moneyFix(el)},true);

/* ---------- Euro-Umrechnung bei der Bezahlung ----------
   Kurs: Euro für 1 Franken (Standard 1.20), im Admin einstellbar. Bei Kreditkarte kommt der Aufschlag dazu (Standard 1.3 %).
   Alle Beträge in ganzen Rappen bzw. Cent. */
function eurKurs(){var k=+settings().eurKurs;return k>0.05&&k<20?k:0}
function eurProz(){var p=+settings().eurKarteProz;return p>=0&&p<=20?p:1.3}
function eurFaktor(karte){return eurKurs()*(karte?1+eurProz()/100:1)}
function chfZuEur(c,karte){return r2((+c||0)*eurFaktor(karte))}
function eurZuChf(e,karte){return r2((+e||0)/eurFaktor(karte))}
function eurFmt(n){return 'EUR '+chf(n)}
function eurNum(n,d){return String(Math.round(n*Math.pow(10,d))/Math.pow(10,d))}
function eurKursTxt(){var s=eurNum(eurKurs(),4);return s.indexOf('.')<0?s+'.00':(s.split('.')[1].length<2?s+'0':s)}
function eurProzTxt(){var s=eurNum(eurProz(),2);return s.indexOf('.')<0?s+'.0':s}
function eurBoxHTML(total,offen){
  var tot=r2(total);if(!(tot>0))return '';
  var of=(offen==null)?tot:r2(offen),rows='<span>Total in Euro, bar</span><b>'+eurFmt(chfZuEur(tot,false))+'</b><span>Total in Euro, Kreditkarte <i>(+'+eurProzTxt()+' %)</i></span><b>'+eurFmt(chfZuEur(tot,true))+'</b>';
  if(of>0&&of!==tot)rows+='<span>Noch offen in Euro, bar</span><b>'+eurFmt(chfZuEur(of,false))+'</b><span>Noch offen in Euro, Kreditkarte</span><b>'+eurFmt(chfZuEur(of,true))+'</b>';
  return '<div class="eurbox"><div class="eurhd"><b>Bezahlung in Euro</b><span>1 CHF = '+eurKursTxt()+' EUR</span></div><div class="eurgrid">'+rows+'</div>'+
    '<button type="button" class="linkbtn" data-act="eur-open" data-v="'+esc(String(of>0?of:tot))+'">Euro-Rechner öffnen</button></div>'}
function eurResHTML(chfV,eurV,fromEur){
  var h='';
  if(fromEur){
    h+='<div class="eurgrid"><span>Euro bar erhalten, entspricht</span><b>CHF '+chf(eurZuChf(eurV,false))+'</b><span>Euro per Kreditkarte, entspricht <i>(Aufschlag '+eurProzTxt()+' % abgezogen)</i></span><b>CHF '+chf(eurZuChf(eurV,true))+'</b></div>'}
  else{
    h+='<div class="eurgrid"><span>Vom Kunden bar in Euro</span><b>'+eurFmt(chfZuEur(chfV,false))+'</b><span>Vom Kunden per Kreditkarte in Euro <i>(+'+eurProzTxt()+' %)</i></span><b>'+eurFmt(chfZuEur(chfV,true))+'</b></div>'}
  return h}
function eurDialog(v){
  var s=num(v)>0?r2(num(v)):'';
  openDialog('<h2>Euro-Rechner</h2><p class="hint" style="margin:0 0 10px">Umrechnung zum Kurs des Hauses: <b>1 CHF = '+eurKursTxt()+' EUR</b>. Bei Kreditkarte kommen <b>'+eurProzTxt()+' %</b> Aufschlag dazu. Der Kurs steht im Admin unter «Preise».</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Betrag in CHF</span><input id="eurChf" inputmode="decimal" autocomplete="off" placeholder="0.00" value="'+esc(s===''?'':s.toFixed(2))+'"></label>'+
    '<label class="fld"><span class="lab">Oder: erhaltene Euro</span><input id="eurEur" inputmode="decimal" autocomplete="off" placeholder="0.00"></label></div>'+
    '<div class="eurbox" id="eurRes" aria-live="polite">'+(s===''?'<span class="hint">Betrag eintragen.</span>':eurResHTML(s,0,false))+'</div>'+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{center:true});
  setTimeout(function(){var i=$('#eurChf');if(i&&!i.value)i.focus()},30)}
function eurLive(t){
  var res=$('#eurRes');if(!res)return;
  var other=$(t.id==='eurChf'?'#eurEur':'#eurChf');if(other&&t.value.trim()!=='')other.value='';
  var n=num(t.value);
  if(!(n>0)){res.innerHTML='<span class="hint">Betrag eintragen.</span>';return}
  res.innerHTML=eurResHTML(r2(n),r2(n),t.id==='eurEur')}
document.addEventListener('input',function(ev){var t=ev.target;if(t&&(t.id==='eurChf'||t.id==='eurEur'))eurLive(t)});
function eurClick(act,b){if(act==='eur-open')eurDialog(b&&b.dataset?b.dataset.v:'')}
function updRechnungTotals(){
  var a=A();if(!a||!a.rechnung)return;var re=a.rechnung,t=totals(re),st=settings();
  re.positionen.forEach(function(p,i){var c=$('#rb-'+i);if(c)c.innerHTML=rowAmtHTML(p)});
  var el=$('#rTot');if(el)el.innerHTML=totHTML(reTotAnz(a,t),{post:reAbzugHTML(a,true)});
  var ee=$('#rEur');if(ee)ee.innerHTML=eurBoxHTML(t.total,reEurRest(a,t));
}
function rr(){if(S.view!=='einsatz'||!E())return stay();renderSection(true);renderRail()}

/* ---------- Telefon halten (Auftragskacheln): erst nach 2,7 s wird angerufen ---------- */
(function(){
  var HOLD_MS=86400000,hTimer=null,hEl=null;
  function holdStop(){if(hTimer)clearTimeout(hTimer);hTimer=null;if(hEl)hEl.classList.remove('holding');hEl=null}
  document.addEventListener('pointerdown',function(ev){
    var el=ev.target.closest&&ev.target.closest('.tel-hold');if(!el)return;
    holdStop();hEl=el;el.classList.add('holding');
    hTimer=setTimeout(function(){var href=el.getAttribute('data-tel');holdStop();if(href)window.location.href=href},HOLD_MS);
  },true);
  ['pointerup','pointercancel'].forEach(function(t){document.addEventListener(t,function(){if(hEl)holdStop()},true)});
  document.addEventListener('contextmenu',function(ev){if(ev.target.closest&&ev.target.closest('.tel-hold'))ev.preventDefault()},true);
})();

