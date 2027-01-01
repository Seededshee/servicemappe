/* ---------- Ersteller-Farbe der Aufträge ----------
   Jeder Datensatz wird beim Anlegen mit dem angemeldeten Benutzer markiert (createdBy) und abgeglichen.
   Die Farbe ergibt sich aus der Reihenfolge der Benutzer (nach Erstelldatum): auf allen Geräten gleich.
   Je Farbe eine Variante für hell (dunkler Ton) und dunkel (heller Ton). */
var UC_PAL=[['#C62828','#FF7B7B'],['#1565C0','#7DB4FF'],['#2E7D32','#6FD486'],['#C25100','#FFAE5E'],['#6A1B9A','#C59BFF'],['#00796B','#4FD8C6'],['#AD1457','#FF85BD'],['#7A6000','#F2CF4E'],['#5D4037','#D8A980'],['#37474F','#B0C4CF']];
function ucIndex(uid){if(!uid)return -1;var us=recs('benutzer').slice().sort(function(x,y){return (x.createdAt||0)-(y.createdAt||0)||String(x.id).localeCompare(String(y.id))});
  for(var i=0;i<us.length;i++)if(us[i].id===uid)return i%UC_PAL.length;
  var h=0;for(var j=0;j<uid.length;j++)h=(h*31+uid.charCodeAt(j))>>>0;return h%UC_PAL.length}
function ucCls(a){return ucWer(a)?' uc':''}
function ucStyle(a){var u=ucWer(a),i=u?ucIndex(u):-1;return i<0?'':' style="--ucl:'+UC_PAL[i][0]+';--ucd:'+UC_PAL[i][1]+'"'}
function ucChip(a){if(!a||!a.createdBy)return '';var n=String(a.createdByName||'').trim(),ini=n.split(/\s+/).map(function(w){return w.charAt(0)}).join('').slice(0,2).toUpperCase()||'?';
  return '<i class="ucchip" title="Erfasst von '+esc(n||'?')+'">'+esc(ini)+'</i>'}

/* ---------- Installation starten: vorerfasste Installation antippen = Zeit läuft sofort ---------- */
function iaStartExisting(aid){var a=rec(aid);if(!a)return;if(a.status==='abgeschlossen')reopenAuftrag(a);
  var e=einsaetzeOf(a).filter(function(x){return x.type==='IA'&&x.status!=='erledigt'}).pop();
  if(!e)e=neuerEinsatz(a,'IA',null,'laufend');else if(e.status!=='laufend'){e.status='laufend';touch(e,{now:true})}
  var ok=startTimer(e);closeDialog();S.stack=[];S.view='home';go('auftrag',{id:a.id,asec:'termine'});go('einsatz',{eid:e.id,section:'kunde'});
  toast(ok?'Installation gestartet, die Zeit läuft.':'Installation geöffnet.')}

/* ---------- Admin: Kacheln statt langer Liste ---------- */
function admTilesHTML(head,T){
  var sub=S.admSub,t=sub?T.filter(function(x){return x.id===sub})[0]:null;
  if(t)return head+'<div class="admsub"><button type="button" class="btn admback" data-act="adm-tile" data-t="">'+I.back+'Admin</button><h2>'+esc(t.t)+'</h2></div>'+
    (t.id==='protokoll'?admProtHTML():(t.id==='bilanz'?bilanzHTML():'<div class="setgrid">'+admBo(t.html)+'</div>'));
  S.admSub=null;
  return head+admNotifHTML()+'<div class="admtiles">'+T.map(function(x){return '<button type="button" class="admtile'+(x.wide?' wide':'')+'" data-act="adm-tile" data-t="'+x.id+'"><span class="ati">'+(I[x.ic]||'')+'</span><span class="att"><b>'+esc(x.t)+'</b>'+(x.s?'<span class="ats">'+esc(x.s)+'</span>':'')+'</span>'+(x.n?'<i class="nb atn">'+x.n+'</i>':'')+'</button>'}).join('')+'</div>';
}
function admProtItems(){var pr=((Store.cases.get('protokoll')||{}).items||[]).slice().reverse(),d=S.admProtDate||'',q=String(S.admProtQ||'').toLowerCase();
  return {all:pr.length,list:pr.filter(function(x){return (!d||isoOf(x.at)===d)&&(!q||suchHat(String((x.t||'')+' '+(x.by||'')).toLowerCase(),q))})}}
function admProtListHTML(){var r=admProtItems();
  return '<p class="hint" style="margin:0 0 8px">'+r.list.length+' von '+r.all+' Einträgen</p><div class="protpage">'+(r.list.length?r.list.slice(0,800).map(function(x){return '<div><span>'+esc(fmtStamp(x.at))+'</span> <b>'+esc(x.by||'')+'</b> · '+esc(x.t)+(x.dev?' <small>(<span>'+esc(x.dev)+'</span>)</small>':'')+'</div>'}).join(''):'<div class="emptyline">Keine Einträge für diese Auswahl.</div>')+'</div>'}
function admProtHTML(){return '<div class="card"><div class="protfilter"><label class="fld"><span class="lab">Datum</span><input type="date" id="admProtDate" value="'+esc(S.admProtDate||'')+'"></label>'+
  '<label class="fld"><span class="lab">Suche</span><input type="search" id="admProtQ" value="'+esc(S.admProtQ||'')+'" placeholder="Text oder Name" autocomplete="off"></label>'+
  '<button type="button" class="btn" data-act="adm-prot-clear">Alle zeigen</button></div><div id="admProtList">'+admProtListHTML()+'</div></div>'}
['input','change'].forEach(function(evn){document.addEventListener(evn,function(ev){var t=ev.target;if(!t||(t.id!=='admProtDate'&&t.id!=='admProtQ'))return;
  if(t.id==='admProtDate')S.admProtDate=t.value;else S.admProtQ=t.value;var l=document.getElementById('admProtList');if(l)l.innerHTML=admProtListHTML()})});
/* ---------- Vorlagen nach Rubriken: Service, Werkstattreparatur, Installation, Verkauf, Allgemein ----------
   Im Servicegang richtet sich die Rubrik nach der Art: Serviceeinsatz → Service, Werkstattreparatur → Werkstattreparatur,
   Installation → Installation. Eigene Vorlagen aus den bisherigen Listen „Befund“/„Arbeiten“ werden übernommen. */
VORLAGEN_DEF.befund_service=['Gerät vor Ort geprüft, Fehler eingegrenzt.','Verbindung zur Quelle unterbrochen, Kabel oder Anschluss defekt.','Gerät verliert die Verbindung zum WLAN.','Einstellungen nach Software-Update fehlerhaft.','Fernbedienung nicht gekoppelt bzw. Batterie leer.','Kein Fehler feststellbar, Funktion mit dem Kunden geprüft.','Defekt am Gerät, Reparatur in der Werkstatt nötig.'];
VORLAGEN_DEF.arbeiten_service=['Gerät geprüft und Funktion mit dem Kunden getestet.','Software aller Geräte aktualisiert.','Netzwerk eingerichtet und Verbindung stabilisiert.','Einstellungen kontrolliert und optimiert.','Kabel und Anschlüsse geprüft bzw. ersetzt.','Fernbedienung gekoppelt und eingerichtet.','Gerät zur Reparatur in die Werkstatt mitgenommen.'];
VORLAGEN_DEF.befund_werkstatt=['Gerät in der Werkstatt geprüft, Fehler eingegrenzt.','Defektes Bauteil festgestellt, Ersatz nötig.','Netzteil defekt.','Verstärker defekt.','Lautsprecher beschädigt.','Verschleissteil abgenutzt.','Kein Fehler feststellbar, Dauertest bestanden.','Ersatzteile nicht mehr erhältlich.','Eine Reparatur ist leider nicht möglich.'];
VORLAGEN_DEF.arbeiten_werkstatt=['Defektes Bauteil ersetzt und Funktion getestet.','Gerät gereinigt, geprüft und im Dauertest betrieben.','Software bzw. Firmware aktualisiert.','Verschleissteile ersetzt.','Kontakte gereinigt, Lötstellen nachgelötet.','Gerät ohne Reparatur zurückgegeben.','Gerät auf Wunsch des Kunden entsorgt.'];
VORLAGEN_DEF.arbeiten_installation=['Geräte geliefert, montiert und angeschlossen.','Software aller Geräte aktualisiert.','Lautsprecher eingemessen und Pegel eingestellt.','Netzwerk und App eingerichtet.','Fernbedienung gekoppelt, Bedienung erklärt.','Anlage mit dem Kunden getestet und übergeben.','Verpackung mitgenommen und entsorgt.','Folgetermin für Feineinstellung vereinbart.'];
VORLAGEN_DEF.notiz_verkauf=['Beratung im Laden, Geräte vorgeführt.','Ware vom Kunden direkt mitgenommen.','Heimlieferung vereinbart.','Lieferung und Installation durch uns.','Ausstellungsstück, Zustand mit dem Kunden besprochen.','Restbetrag bei Lieferung fällig.'];
['befund_service','arbeiten_service','befund_werkstatt','arbeiten_werkstatt','arbeiten_installation'].forEach(function(k){VL_MAX[k]=90});
var VL_NAME={befund_service:'Service · Befund',arbeiten_service:'Service · Ausgeführte Arbeiten',befund_werkstatt:'Werkstattreparatur · Befund',arbeiten_werkstatt:'Werkstattreparatur · Ausgeführte Arbeiten',arbeiten_installation:'Installation · Arbeiten und Bemerkungen',notiz_verkauf:'Verkauf · Notizen'};
var VL_RUB=[['Service',[['befund_service','Befund'],['arbeiten_service','Ausgeführte Arbeiten']]],['Werkstattreparatur',[['befund_werkstatt','Befund'],['arbeiten_werkstatt','Ausgeführte Arbeiten']]],['Installation',[['arbeiten_installation','Arbeiten und Bemerkungen']]],['Verkauf',[['notiz_verkauf','Notizen']]],['Allgemein',[['kv','Kostenvoranschlag'],['eu','Erste Übersicht'],['mail','E-Mails']]]];
function vlCat(){var e=null;try{e=E()}catch(x){}return e&&e.type==='WR'?'werkstatt':(e&&e.type==='IA'?'installation':'service')}
function vlKey(typ){if(typ!=='befund'&&typ!=='arbeiten')return typ;var c=vlCat();return c==='installation'?'arbeiten_installation':typ+'_'+c}
function vorlagenRubrikenDialog(){openDialog('<h2>Vorlagen verwalten</h2><div class="vlrub">'+VL_RUB.map(function(r){return '<div class="vlrubg"><b>'+r[0]+'</b><div class="vlrubb">'+r[1].map(function(x){return '<button type="button" class="btn" data-act="vl-manage" data-typ="'+x[0]+'">'+x[1]+' <span class="cnt">'+vorlagen(x[0]).length+'</span></button>'}).join('')+'</div></div>'}).join('')+'</div><div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>',{wide:true,modal:true})}

/* ---------- Anfahrt nach Ort: feste Pauschalen für bekannte Orte (Admin → Firma & Preise) ----------
   Gilt, wenn PLZ oder Ort des Kunden in der Liste steht: im Servicegang (sobald eine Fahrzeit angegeben ist) und im KV.
   Andere Orte: wie bisher Fahrzeit × Ansatz pro Stunde. */
function anfOrte(){var l=settings().anfahrtOrte;return Array.isArray(l)?l:[]}
function anfPausch(k,best){if(!k)return null;var L=anfOrte(),z=String(k.plz||'').trim(),o=String(k.ort||'').trim().toLowerCase();if(!L.length||(!z&&!o))return null;
  var hit=z?L.filter(function(x){return x.plz&&x.plz===z})[0]:null;if(!hit&&o)hit=L.filter(function(x){return x.ort&&String(x.ort).toLowerCase()===o})[0];
  if(hit&&best&&!hit.best)hit=null;return hit?{ort:hit.ort||hit.plz,chf:+hit.chf||0}:null}
function anfParse(txt){var out=[],bad=[];String(txt||'').split(/\r?\n/).forEach(function(ln){var s=ln.trim();if(!s)return;var best=/\s(bestellung|best\.?)$/i.test(s);if(best)s=s.replace(/\s(bestellung|best\.?)$/i,'').trim();
  var m=s.match(/^(\d{4})?[\s,;:\t-]*(.*?)[\s,;:\t-]*(?:CHF|Fr\.?)?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:CHF|Fr\.?|\.-)?$/i);if(!m){bad.push(s);return}
  var plz=m[1]||'',ort=String(m[2]||'').replace(/\s*(CHF|Fr\.?)$/i,'').trim(),chf=+String(m[3]).replace(',','.'),mm=ort.match(/\b(\d{4})\b/);
  if(mm&&!plz){plz=mm[1];ort=ort.replace(mm[0],'').replace(/^[\s,;:-]+|[\s,;:-]+$/g,'')}
  if(!plz&&ort){var zs=ortPlz(ort);if(zs.length===1)plz=zs[0]}
  if(plz&&!ort){var os=plzOrte(plz);if(os.length)ort=os[0]}
  if((!plz&&!ort)||!(chf>=0)){bad.push(s);return}
  out.push({plz:plz,ort:ort,chf:r2(chf),best:best})});return {list:out,bad:bad}}
function anfSave(list){var ss=settings();ss.anfahrtOrte=list;saveSettings(ss);setTimeout(function(){var c=$('#anfOrteCard');if(c&&c.isConnected)c.outerHTML=anfOrteCardHTML()},0)}
function anfImport(){if(!isAdmin())return;var ta=$('#anfImp');if(!ta)return;var r=anfParse(ta.value);
  if(!r.list.length){toast(r.bad.length?'Nicht erkannt: '+r.bad.slice(0,3).join(' / '):'Bitte Orte eintragen.');return}
  var L=anfOrte().slice();r.list.forEach(function(n){var i=-1;L.forEach(function(x,j){if((n.plz&&x.plz===n.plz)||(!n.plz&&String(x.ort||'').toLowerCase()===String(n.ort||'').toLowerCase()))i=j});if(i>=0){if(!n.best&&L[i].best)n.best=true;L[i]=n}else L.push(n)});
  L.sort(function(a,b){return String(a.plz||'9999').localeCompare(String(b.plz||'9999'))||String(a.ort).localeCompare(String(b.ort),'de')});
  anfSave(L);try{audit('Anfahrt nach Ort: '+r.list.length+' Orte übernommen')}catch(e){}
  toast(r.list.length+(r.list.length===1?' Ort':' Orte')+' übernommen'+(r.bad.length?'. Nicht erkannt: '+r.bad.slice(0,3).join(' / '):''))}
function anfDel(i){if(!isAdmin())return;var L=anfOrte().slice();L.splice(i,1);anfSave(L)}
function anfClear(){if(!isAdmin())return;confirmDialog('Alle Orte löschen?','Die Anfahrt wird danach wieder nach Fahrzeit verrechnet.','Löschen',function(){anfSave([]);if(S.tab==='admin')render()},true)}
function anfOrteCardHTML(){var L=anfOrte();
  return '<div class="card" id="anfOrteCard"><h2>Anfahrt nach Ort <span class="cnt">'+L.length+'</span></h2>'+
    '<p class="hint" style="margin:0 0 10px">Feste Anfahrt für bekannte Orte. Gilt automatisch für Kunden mit dieser PLZ bzw. diesem Ort. Andere Orte: Fahrzeit × CHF '+esc(String(settings().anfahrtProH))+' pro Stunde.</p>'+
    (L.length?'<div class="anftab">'+L.map(function(x,i){return '<div class="anfrow"><span class="anfn"><span>'+esc(x.plz||'')+'</span><b>'+esc(x.ort||'')+'</b></span><label class="anfp">CHF <input type="number" step="0.05" min="0" inputmode="decimal" data-anfi="'+i+'" value="'+esc(String(x.chf))+'" aria-label="Pauschale '+esc(x.ort||x.plz)+'"></label><label class="anfb"><input type="checkbox" data-anfb="'+i+'"'+(x.best?' checked':'')+'>Bestellung</label><button type="button" class="chip wegb" data-act="anf-del" data-i="'+i+'" aria-label="Entfernen">'+I.trash+'</button></div>'}).join('')+'</div>':'<p class="emptyline">Noch keine Orte erfasst.</p>')+
    '<div class="fld" style="margin-top:12px"><label class="lab" for="anfImp">Orte einfügen oder ändern</label><textarea id="anfImp" rows="4" placeholder="Eine Zeile pro Ort, z. B.&#10;4410 Liestal 45&#10;Lausen 50"></textarea><span class="fhint">PLZ oder Ort genügt.'+qh('PLZ oder Ort genügt, der Rest kommt aus dem PLZ-Verzeichnis. Mit «Bestellung» am Zeilenende gilt die Pauschale auch für Bestellungen. Bestehende Orte werden überschrieben.')+'</span></div>'+
    '<div class="actions"><button class="btn primary" data-act="anf-imp">Übernehmen</button>'+(L.length?'<button class="btn danger" data-act="anf-clear">'+I.trash+'Alle löschen</button>':'')+'</div></div>'}
function anfHintHTML(e){var pa=anfPausch(kundeOf(auftragOf(e)));
  return pa?'<span class="fhint">Pauschale '+esc(pa.ort)+': CHF '+chf(pa.chf)+'. Fahrzeit angeben, dann wird sie verrechnet.</span>':'<span class="fhint">Fahrzeit, die verrechnet wird: CHF '+settings().anfahrtProH+' pro Stunde.</span>'}
function kvAnfPauschHTML(h){var pa=h?anfPausch(kundeOf(h)):null;
  return pa?'<div class="note gold" style="margin:12px 0 0">Für <b>'+esc(pa.ort)+'</b> gilt die Anfahrt-Pauschale CHF '+chf(pa.chf)+'. <button type="button" class="btn sm" data-act="kv-anf-pausch">Pauschale übernehmen</button></div>':''}
function kvAnfPausch(){var h=kvHost();if(!h)return;var pa=anfPausch(kundeOf(h));if(!pa)return;h.kv=h.kv||{};var ex=kvAnfahrtPos(h),p=ex||{kind:'anfahrt',edited:true};
  p.text='Anfahrt '+pa.ort+' (Pauschale)';p.menge=1;p.einheit='Pauschal';p.preis=pa.chf;p.mw='leist';p.unbekannt=false;if(!ex){p.anfahrtMin=null;kvPos(h).push(p)}
  touch(h);closeDialog();stay();toast('Anfahrt-Pauschale übernommen')}
/* ---------- Zeiterfassung: individuelle Parameter je Mitarbeiter (Admin → Mitarbeiter & Arbeitszeit) ----------
   Am Benutzer gespeichert wie die Arbeits- und Schultage: zeitWoche (Std. pro Woche), zeitFerien (Tage pro Jahr).
   Leer = Firmenvorgabe. Mit eigenen Wochenstunden: Soll pro Arbeitstag = Wochenstunden / Arbeitstage der Person. */
function zeHatWoche(u){return !!(u&&u.zeitWoche!=null&&String(u.zeitWoche).trim()!==''&&+String(u.zeitWoche).replace(',','.')>0)}
function zeWocheMinU(uid){var u=uid?rec(uid):null;return zeHatWoche(u)?Math.round(+String(u.zeitWoche).replace(',','.')*60):zeWocheMin()}
function zeSollMinU(uid){var u=uid?rec(uid):null;if(!zeHatWoche(u))return zeSollMin();var n=zeArbeitstage(uid).length;return n?Math.round(zeWocheMinU(uid)/n):0}
function zeFerienU(uid){var u=uid?rec(uid):null,v=(u&&u.zeitFerien!=null&&String(u.zeitFerien).trim()!=='')?+String(u.zeitFerien).replace(',','.'):NaN;return isFinite(v)&&v>=0?v:zeFerienJahr()}
function zeFerienBezogen(uid,y){var n=0;recs('zeiterf').forEach(function(r){if(r.userId===uid&&String(r.ym).slice(0,4)===String(y)){var d=r.days||{};Object.keys(d).forEach(function(k){if(d[k]&&d[k].code==='F')n++})}});return n}
function zeLiveExtra(uid){var iso=todayISO(),r=zeRec(uid,iso.slice(0,7)),day=r?zeDay(r,iso):null;return day&&day.beginn&&!day.ende&&!day.code?zeLiveMin(day):0}
/* Tagessaldo für den Kalender (gleiche Regeln wie die Tagesliste; heute mit laufender Zeit) */
function zeTagSaldo(uid,iso,day){var k=zeDayKind(iso,day,uid),hasE=zeHasEntry(day),today=todayISO();
  if(day&&day.code&&day.code!=='KO')return {t:'code',c:day.code};
  if(!hasE&&k==='schule')return {t:'code',c:'S'};
  if(!hasE&&k==='frei')return {t:'frei'};
  if(!hasE&&iso>=today)return {t:'offen'};
  if(iso===today&&day&&day.beginn&&!day.ende&&!day.code)return {t:'offen'};   /* 2.41.1: läuft noch, Minus oder Plus kommt mit dem Feierabend */
  var ist=zeArbeitMin(day);return {t:'saldo',v:ist-zeDaySoll(iso,day,uid)}}
function zeKalHTML(uid,ym){var r=zeRec(uid,ym),days=zeMonthDays(ym),off=(new Date(days[0]+'T12:00:00').getDay()+6)%7,admin=isAdmin(),own=uid===Auth.user.id,today=todayISO(),h='';
  ['Mo','Di','Mi','Do','Fr','Sa','So'].forEach(function(d){h+='<span class="zk-h">'+d+'</span>'});
  for(var i=0;i<off;i++)h+='<span></span>';
  days.forEach(function(iso){var day=r?zeDay(r,iso):null,s=zeTagSaldo(uid,iso,day),cls='zk-d',lab='';
    if(s.t==='saldo'){var v=Math.round(s.v);cls+=v<0?' neg':' pos';lab=(v<0?'−':'+')+Math.abs(v)}
    else if(s.t==='code'){cls+=' code';lab=s.c}else cls+=' '+s.t;
    if(iso===today)cls+=' heute';if(day&&day.kor)cls+=' kor';
    var ed=(admin||own)&&zeEditable(iso),tag='<b>'+(+iso.slice(8))+'</b><i>'+esc(lab)+'</i>';
    h+=ed?'<button type="button" class="'+cls+'" data-act="ze-edit" data-d="'+iso+'"'+(admin&&!own?' data-u="'+esc(uid)+'"':'')+'>'+tag+'</button>':'<span class="'+cls+'">'+tag+'</span>'});
  return '<div class="zkal">'+h+'</div><p class="hint zk-leg"><span class="zk-sw pos"></span>Plus <span class="zk-sw neg"></span>Minus · Minuten pro Tag · Tag antippen zum Bearbeiten<span class="zk-leg2"><span class="zk-sw kor"></span><span>Korrektur wartet</span></span></p>'}
function zeLineHTML(lbl,ist,soll){var p=soll>0?Math.min(100,Math.round(ist/soll*100)):0,d=ist-soll;
  return '<div class="zline"><div class="zline-t"><span>'+esc(lbl)+'</span><b>'+hm(ist)+' von '+hm(soll)+' h</b></div><div class="zebar"><i style="width:'+p+'%"></i></div><span class="zline-s'+(d>=0?' pos':'')+'">'+(d>0?'+'+hm(d)+' über Soll':(d===0?'Soll erreicht':'noch '+hm(-d)))+' · '+(soll>0?Math.round(ist/soll*100):0)+' %</span></div>'}
function zeWeekStats(uid){var t=new Date(todayISO()+'T12:00:00'),mo=new Date(t),ist=0,soll=0,today=todayISO();mo.setDate(t.getDate()-((t.getDay()+6)%7));
  for(var i=0;i<7;i++){var d=new Date(mo);d.setDate(mo.getDate()+i);var iso=d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()),r=zeRec(uid,iso.slice(0,7)),day=r?zeDay(r,iso):null,ds=zeDaySoll(iso,day,uid);soll+=ds;
    if(day&&(day.beginn||day.code))ist+=iso===today?zeLiveMin(day):zeArbeitMin(day);else if(zeDayKind(iso,day,uid)==='schule'&&iso<=today)ist+=ds}
  return {ist:ist,soll:soll,kw:isoWeek(t)}}
function zeOverviewHTML(uid,ym){var cur=ym===curMonat(),m=zeMonth(uid,ym),h='<div class="card zeov"><h2><span>Übersicht</span> <span>'+esc(monatLabel(ym))+'</span></h2>';
  if(cur){var iso=todayISO(),r=zeRec(uid,iso.slice(0,7)),day=r?zeDay(r,iso):null,st=zeDaySoll(iso,day,uid);
    if(st>0&&!(day&&day.code))h+='<div id="zeOvHeute">'+zeLineHTML('Heute',day?zeLiveMin(day):0,st)+'</div>';
    var w=zeWeekStats(uid);h+=zeLineHTML('Woche '+w.kw,w.ist,w.soll)}
  var lx=cur?zeLiveExtra(uid):0;h+=zeLineHTML(lx?'Monat inkl. heute':'Monat',m.ist+lx,m.soll);
  var y=ym.slice(0,4),fb=zeFerienBezogen(uid,y),fa=zeFerienU(uid);
  h+=zePensumHTML(uid)+'<p class="hint" style="margin:4px 0 12px">Ferien '+y+': '+fb+' von '+fa+' Tagen bezogen, '+Math.max(0,fa-fb)+' übrig.</p>';
  if(m.fehlend.length)h+='<div class="note gold" style="margin:0 0 10px"><b>Nicht erfasst:</b> '+m.fehlend.map(function(d){return esc(fmtDate(d).slice(0,5))}).join(', ')+'</div>';
  return h+zeKalHTML(uid,ym)+'</div>'}
/* Fortschritt der Tagesschicht direkt bei der Stempeluhr */
function zeShiftTxt(live,soll){return Math.round(live/soll*100)+' % der Tagesschicht'+(live<soll?' · noch '+hm(soll-live):' · erreicht')}
function zeShiftHTML(live,soll){if(!(soll>0))return '';return '<div class="zeshift"><div class="zebar"><i id="zeShiftFill" style="width:'+Math.min(100,Math.round(live/soll*100))+'%"></i></div><span id="zeShiftTxt">'+zeShiftTxt(live,soll)+'</span></div>'}
function zeShiftUpd(live,soll){if(!(soll>0))return;var f=document.getElementById('zeShiftFill'),t=document.getElementById('zeShiftTxt'),o=document.getElementById('zeOvHeute');
  if(f)f.style.width=Math.min(100,Math.round(live/soll*100))+'%';if(t)t.textContent=zeShiftTxt(live,soll);if(o)o.innerHTML=zeLineHTML('Heute',live,soll)}
document.addEventListener('toggle',function(ev){var d=ev.target;if(d&&d.classList&&d.classList.contains('zedet'))ZE_VIEW.open=d.open},true);
/* Admin: Mitarbeiter wählen und individuelle Werte einstellen */
function maParamHTML(){var ma=spMitarbeiter();if(!ma.length)return '<div class="card"><p class="hint" style="margin:0">Noch keine Mitarbeiter. Unter „Benutzer“ anlegen.</p></div>';
  var sel=(S.maSel&&ma.some(function(x){return x.id===S.maSel}))?S.maSel:ma[0].id,u=rec(sel)||{},tagN=['So','Mo','Di','Mi','Do','Fr','Sa'],arb=zeArbeitstage(sel),y=String(new Date().getFullYear()),fb=zeFerienBezogen(sel,y),fa=zeFerienU(sel),sm=zeSollMinU(sel);
  return '<div class="card" id="maCard"><label class="fld"><span class="lab">Mitarbeiter</span><select id="maSel">'+ma.map(function(x){return '<option value="'+esc(x.id)+'"'+(x.id===sel?' selected':'')+'>'+esc(x.name)+'</option>'}).join('')+'</select></label>'+
    '<div class="grid"><label class="fld"><span class="lab">Wochenstunden</span><input id="maWoche" data-u="'+esc(sel)+'" type="number" step="0.5" min="0" inputmode="decimal" value="'+esc(u.zeitWoche!=null?u.zeitWoche:'')+'" placeholder="'+esc(String(settings().zeitWoche||42))+' (Firma)"></label>'+
    '<label class="fld"><span class="lab">Ferientage pro Jahr</span><input id="maFerien" data-u="'+esc(sel)+'" type="number" step="0.5" min="0" inputmode="decimal" value="'+esc(u.zeitFerien!=null?u.zeitFerien:'')+'" placeholder="'+esc(String(zeFerienJahr()))+' (Standard)"></label></div>'+
    '<div class="grp" style="margin:6px 0 0"><span class="lab">Arbeitstage</span><div class="seg zetage">'+[1,2,3,4,5,6,0].map(function(d){return '<button type="button" data-act="ma-tag" data-u="'+esc(sel)+'" data-v="'+d+'" aria-pressed="'+(arb.indexOf(d)>=0)+'">'+tagN[d]+'</button>'}).join('')+'</div></div>'+
    '<label class="fld" style="margin-top:10px"><span class="lab">Betriebliches Wochenpensum = 100 % (Std.)</span><input data-set="zeitWoche" type="number" step="0.5" min="1" inputmode="decimal" value="'+esc(String(settings().zeitWoche==null?42:settings().zeitWoche))+'"><span class="fhint">Gilt für die ganze Firma. Daraus ergibt sich das Pensum jeder Person.</span></label>'+zePensumHTML(sel)+'<div class="kzgrid" style="margin-top:14px"><div><span>Soll pro Arbeitstag</span><b>'+hm(sm)+'</b></div><div><span>Soll pro Woche</span><b>'+hm(sm*arb.length)+'</b></div><div><span>Ferien '+y+' bezogen</span><b>'+fb+' / '+fa+'</b></div><div><span>Ferien übrig</span><b>'+Math.max(0,fa-fb)+'</b></div></div>'+
    '<p class="hint" style="margin:10px 0 0">Leer = grauer Wert. Schultage von Lernenden: in der Zeiterfassung.</p></div>'}
function maRefresh(){setTimeout(function(){var c=$('#maCard');if(c&&c.isConnected)c.outerHTML=maParamHTML()},0)}
function maTag(uid,d){if(!isAdmin())return;var u=rec(uid);if(!u)return;var a=zeArbeitstage(uid).slice(),i=a.indexOf(d);if(i>=0){if(a.length<=1){toast('Mindestens ein Arbeitstag.');return}a.splice(i,1)}else a.push(d);a.sort();u.arbeitstage=a;touch(u,{now:true});maRefresh()}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.isConnected)return;
  if(t.id==='maSel'){S.maSel=t.value;maRefresh();return}
  if((t.id==='maWoche'||t.id==='maFerien')&&isAdmin()){var u=rec(t.dataset.u);if(!u)return;var v=String(t.value||'').trim().replace(',','.'),f=t.id==='maWoche'?'zeitWoche':'zeitFerien';
    if(v!==''&&!(+v>=0)){toast('Bitte eine Zahl eingeben.');return}u[f]=v===''?null:+v;touch(u,{now:true});
    try{audit((f==='zeitWoche'?'Wochenstunden ':'Ferientage ')+u.name+': '+(v===''?'Firmenvorgabe':v))}catch(e){}maRefresh();return}
  if(t.dataset&&t.dataset.anfi!=null&&isAdmin()){var L=anfOrte().slice(),i=+t.dataset.anfi,n=+String(t.value).replace(',','.');if(L[i]&&n>=0){L[i]=Object.assign({},L[i],{chf:r2(n)});anfSave(L)}return}
  if(t.dataset&&t.dataset.anfb!=null&&isAdmin()){var L2=anfOrte().slice(),j=+t.dataset.anfb;if(L2[j]){L2[j]=Object.assign({},L2[j],{best:!!t.checked});anfSave(L2)}return}
});
/* Anfahrt-Pauschale auch für Bestellungen, wenn der Ort dafür angehakt ist (nicht doppelt zu einem Servicegang mit Anfahrt) */
function anfBestZeile(a){if(!a||auftragArt(a)!=='bestellung'||!(a.bestellung&&a.bestellung.rows&&a.bestellung.rows.length))return [];
  if(einsaetzeOf(a).some(function(e){return e.type!=='WR'&&e.zeit&&e.zeit.anfahrtMin>0}))return [];
  var pa=anfPausch(kundeOf(a),true);return pa?[{key:'b:anfahrt',grp:'',text:'Anfahrt '+pa.ort+' (Pauschale)',det:'',menge:1,einheit:'Pauschal',preis:pa.chf,unbekannt:false,mw:'leist'}]:[]}
/* ---------- Benachrichtigungen (Admin, ganz oben) ----------
   Sammelt alles, was der Admin erledigen sollte. Neue Funktionen hängen ihre Meldungen mit ADM_NOTIF.push(fn) an;
   fn liefert [{lvl:'rot'|'gelb'|'info', t:'Text', act:'…', d:{…data-Attribute…}, btn:'Knopftext'}]. */
var ADM_NOTIF=[];
ADM_NOTIF.push(function(){return isAdmin()?Compat.notifs():[]});
ADM_NOTIF.push(function(){return isAdmin()?bilNotifs():[]});
function admNotifs(){var out=[];ADM_NOTIF.forEach(function(fn){try{out=out.concat(fn()||[])}catch(e){console.warn('Benachrichtigung',e)}});var o={rot:0,gelb:1,info:2};return out.sort(function(a,b){return o[a.lvl]-o[b.lvl]})}
function admNotifItem(n){var d=n.d||{},at=Object.keys(d).map(function(k){return ' data-'+k+'="'+esc(String(d[k]))+'"'}).join('');
  return '<div class="anitem '+n.lvl+'"><span class="andot" aria-hidden="true"></span><span class="ant">'+esc(n.t)+'</span>'+(n.act?'<button type="button" class="btn sm" data-act="'+n.act+'"'+at+'>'+esc(n.btn||'Öffnen')+'</button>':'')+'</div>'}
function admNotifHTML(){var L=admNotifs(),top=L.slice(0,5),rest=L.slice(5);
  return '<div class="card admnotif"><h2>Benachrichtigungen <span class="cnt">'+L.length+'</span></h2>'+(L.length?'<div class="anl">'+top.map(admNotifItem).join('')+
    (rest.length?'<details class="anmore"><summary>'+rest.length+' weitere anzeigen</summary>'+rest.map(admNotifItem).join('')+'</details>':'')+'</div>':'<p class="hint" style="margin:0">Alles erledigt, keine offenen Meldungen.</p>')+'</div>'}
ADM_NOTIF.push(function(){var low=ersatzteile().filter(function(it){var b=lagerGet(it);return b!=null&&b<=ET_MIN});
  if(low.length>3)return [{lvl:low.some(function(it){return lagerGet(it)<=0})?'rot':'gelb',t:'Lager: '+low.length+' Ersatzteile mit tiefem Bestand',act:'et-all',btn:'Ersatzteile'}];
  return low.map(function(it){var b=lagerGet(it);return {lvl:b<=0?'rot':'gelb',t:'Lager: '+(it.bez||it.artnr)+(b<=0?' ist aufgebraucht':' – noch '+b+' Stück'),act:'et-all',btn:'Ersatzteile'}})});
ADM_NOTIF.push(function(){var d=dashData(),o=[];
  if(d.ueberfaellig&&d.ueberfaellig.length)o.push({lvl:'rot',t:d.ueberfaellig.length+(d.ueberfaellig.length===1?' Rechnung ist':' Rechnungen sind')+' überfällig',act:'adm-tile',d:{t:'rechnungswesen'}});
  if(d.rech&&d.rech.length)o.push({lvl:'gelb',t:d.rech.length+(d.rech.length===1?' Auftrag ist':' Aufträge sind')+' bereit zur Rechnung',act:'adm-tile',d:{t:'rechnungswesen'}});return o});
ADM_NOTIF.push(function(){var off=kvOffen(),n=off.filter(function(x){return x.tage>=KV_NACH_TAGE&&!kvAbgelaufen(x.a)}).length,ab=off.filter(function(x){return kvAbgelaufen(x.a)}).length,o=[];
  if(n)o.push({lvl:'gelb',t:n+(n===1?' Kostenvoranschlag':' Kostenvoranschläge')+' nachfassen',act:'adm-tile',d:{t:'rechnungswesen'}});
  if(ab)o.push({lvl:'info',t:ab+(ab===1?' Kostenvoranschlag ist':' Kostenvoranschläge sind')+' abgelaufen',act:'adm-tile',d:{t:'rechnungswesen'}});return o});
ADM_NOTIF.push(function(){var h=todayISO(),u=0,e=0;recs('vertrag').forEach(function(v){var s=vertragStatus(v,h);if(s==='ueberfaellig')u++;else if(s==='erinnern')e++});var o=[];
  if(u)o.push({lvl:'rot',t:u+(u===1?' Wartungsvertrag ist':' Wartungsverträge sind')+' überfällig',act:'adm-tile',d:{t:'vertraege'}});
  if(e)o.push({lvl:'gelb',t:e+(e===1?' Wartungsvertrag ist':' Wartungsverträge sind')+' bald fällig',act:'adm-tile',d:{t:'vertraege'}});return o});
ADM_NOTIF.push(function(){var n=kAendCount();return n?[{lvl:'gelb',t:n+(n===1?' Kundenänderung':' Kundenänderungen')+' prüfen',act:'nav',d:{t:'kunden'},btn:'Kunden'}]:[]});
ADM_NOTIF.push(function(){var ym=curMonat();return spMitarbeiter().map(function(p){var f=zeMonth(p.id,ym).fehlend.length;return f?{lvl:'gelb',t:p.name+': '+f+(f===1?' Arbeitstag':' Arbeitstage')+' nicht erfasst',act:'ze-goto',d:{u:p.id},btn:'Zeiterfassung'}:null}).filter(Boolean)});

/* ---------- Lagerbestand der Ersatzteile ----------
   Eigener Datensatz „lager“ (wird abgeglichen), Schlüssel = Art.-Nr. bzw. ID: ein neuer Excel-Import überschreibt den Bestand nicht.
   Ab ET_MIN Stück oder weniger erscheint eine Benachrichtigung im Admin. */
var ET_MIN=4;
function lagerRec(){var r=Store.cases.get('lager');return r&&!r.deleted?r:null}
function lagerKey(it){return it.artnr?'a:'+String(it.artnr).trim():'i:'+it.id}
function lagerGet(it){var r=lagerRec(),v=r&&r.items?r.items[lagerKey(it)]:null;return typeof v==='number'?v:null}
function lagerSet(it,n){if(!isAdmin())return;var r=lagerRec();if(!r){r={id:'lager',kind:'lager',createdAt:Date.now(),items:{}};Store.cases.set('lager',r)}r.items=r.items||{};
  var k=lagerKey(it);if(n==null)delete r.items[k];else r.items[k]=Math.max(0,Math.round(n));lgNeu(r,k);touch(r,{now:true});
  try{audit('Lagerbestand '+(it.bez||it.artnr)+': '+(n==null?'nicht geführt':r.items[k]))}catch(e){}
  if(n!=null&&r.items[k]<=ET_MIN){toast((it.bez||it.artnr)+': nur noch '+r.items[k]+' an Lager');lagerNach()}}
function etById(id){return ersatzteile().filter(function(x){return x.id===id})[0]||null}
function etBestandHTML(it,view){var b=lagerGet(it),low=b!=null&&b<=ET_MIN;
  if(view&&isAdmin())return '<span class="etbest'+(low?' low':'')+'"><span>Bestand</span><button type="button" class="chip" data-act="et-best" data-id="'+esc(it.id)+'" data-d="-1" aria-label="Bestand minus 1"'+(b==null||b<=0?' disabled':'')+'>−</button><input type="number" min="0" step="1" inputmode="numeric" data-etb="'+esc(it.id)+'" value="'+(b==null?'':b)+'" placeholder="–" aria-label="Bestand"><button type="button" class="chip" data-act="et-best" data-id="'+esc(it.id)+'" data-d="1" aria-label="Bestand plus 1">+</button></span>';
  return b==null?'':'<span class="etbest'+(low?' low':'')+'"><span>Bestand</span><b>'+b+'</b></span>'}
function etBest(id,d){var it=etById(id);if(!it)return;var b=lagerGet(it);lagerSet(it,(b==null?0:b)+d);renderEtRes()}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.isConnected||!t.dataset||t.dataset.etb==null)return;var it=etById(t.dataset.etb);if(!it)return;
  var v=String(t.value||'').trim();lagerSet(it,v===''?null:+v);setTimeout(renderEtRes,0)});

/* ---------- Pensum: Anteil am betrieblichen Wochenpensum (100 % = Firmenvorgabe, z. B. 42 h) ---------- */
function zeWocheEffU(uid){return zeSollMinU(uid)*zeArbeitstage(uid).length}
function zePensum(uid){var f=zeWocheMin();return f>0?Math.round(zeWocheEffU(uid)/f*100):0}
function zePensumHTML(uid){return '<div class="zpensum"><span>Pensum</span><b>'+zePensum(uid)+' %</b><span>'+hm(zeWocheEffU(uid))+' von '+hm(zeWocheMin())+' h pro Woche</span></div>'}
document.addEventListener('change',function(ev){var t=ev.target;if(t&&t.isConnected&&t.dataset&&t.dataset.set==='zeitWoche'&&t.closest('#maCard'))setTimeout(maRefresh,30)});
/* ---------- Admin-Benachrichtigung: Backup (Zeitpunkt merkt sich die App bereits beim Export) ---------- */
ADM_NOTIF.push(function(){if(!isAdmin())return [];var t=lastExportAt(),d=daysSince(t);if(d<bkFrist())return [];
  return [{lvl:d>=14?'rot':'gelb',t:t?'Letztes Backup vor '+d+' Tagen':'Auf diesem Gerät wurde noch kein Backup erstellt',act:'backup-now',btn:'Backup erstellen'}]});
/* ---------- Verkauf (Laden) ----------
   Ablauf: Neu erfassen → Verkauf → Kunde wählen oder „Anonym“ → Reiter „Verkauf“: Geräte (Katalog oder frei, ohne Ersatzteile),
   Rabatt pro Gerät (z. B. Ausstellerstück) und am Schluss in Prozent (Maxima im Admin), Zahlung (Karte, Bargeld, Auf Rechnung,
   Teilzahlung 50 %), Quittungsfoto, Heimlieferung, Lieferauftrag und Einbinden weiterer Aufträge des Kunden (Gesamtrechnung).
   Keine Anfahrt im Verkauf. Geräte = a.bestellung.rows (fliessen über bestellZeilen in die Rechnung).
   Zahlungen = a.verkauf.zahlungen; sie gehen als Anzahlung in die Rechnung (re.anzahlung, re.zahlZeilen) → Restbetrag und QR stimmen. */
ART.verkauf='Verkauf';
NEWKIND.verkauf={t:'Verkauf',d:'Im Laden: Geräte, Zahlung, Quittung. Kunde freiwillig.',ic:'invoice'};
var ASEC_VK=[['ueb','Übersicht'],['vk','Verkauf'],['docs','Dokumente'],['verlauf','Verlauf']];
var ASEC_BE=[['ueb','Übersicht'],['bestell','Bestellung'],['vorb','Geräte'],['docs','Dokumente'],['verlauf','Verlauf']];   /* ab 1.30: Bestellung ohne Servicegang: keine Termine, kein Aufwand */
function asecFor(a){if(a&&!istService(a))return a.art==='verkauf'?ASEC_VK:ASEC_BE;return ASEC}
var VK_ZA=[['karte','Karte'],['twint','TWINT'],['bar','Bargeld'],['rechnung','Auf Rechnung']];
function vkMax(){var v=+settings().vkRabattMax;return v>=0&&v<=100?v:15}
function vkMaxPos(){var v=+settings().vkRabattMaxPos;return v>=0&&v<=100?v:30}
function vkR05(x){return Math.round((+x||0)*20)/20}
function vkV(a){a.verkauf=a.verkauf||{};var v=a.verkauf;v.zahlArt=v.zahlArt||[];v.zahlungen=v.zahlungen||[];v.links=v.links||[];return v}
function vkNr(){var d=new Date();return nrBau('verkauf',String(d.getFullYear()).slice(2)+pad2(d.getMonth()+1)+pad2(d.getDate())+'-'+pad2(d.getHours())+pad2(d.getMinutes()))}
function vkAnonKunde(){var k=recs('kunde').filter(function(x){return x.anon&&!x.deleted})[0];return k||newRec('kunde',{anrede:'',vorname:'',nachname:'Laufkunde (anonym)',firma:'',anon:true})}
function vkCreate(kid){var a=newRec('auftrag',{kundeId:kid,art:'verkauf',status:'offen',nr:vkNr(),docs:[],bestellung:{rows:[]},verkauf:{zahlArt:[],heim:false,teil:false,rabatt:0,zahlungen:[],links:[],notiz:''}});
  try{audit('Verkauf angelegt: '+a.nr)}catch(e){}closeDialog();NF={};S.stack=[];S.view='home';go('auftrag',{id:a.id,asec:'vk'});return a}
function vkRowNorm(r){if(r.vkName==null){r.vkName=String(r.text||'');r.liste=num(r.preis||'0')||0;r.rab=0;r.aus=false}return r}
function vkRowCalc(r){vkRowNorm(r);var rab=Math.max(0,Math.min(vkMaxPos(),+r.rab||0));r.rab=rab;r.preis=String((regelAlt()?vkR05:betragGenau)(r.liste*(1-rab/100)));r.mw=r.mw||'inkl';r.unbekannt=!(r.liste>0);
  r.text=r.vkName+(r.aus?' · Ausstellungsstück':'')+(rab>0?' · Rabatt '+rab+' % (statt CHF '+chf(r.liste)+')':'');return r}
function vkZeilen(a){return quellZeilen(a)}
function vkTotals(a){return totals({positionen:vkZeilen(a),rabatt:vkV(a).rabatt||0})}
function vkTotal(a){return vkTotals(a).total}
function vkBezahlt(a){return r2(vkV(a).zahlungen.reduce(function(s,z){return s+(+z.chf||0)},0))}
function vkOffen(a){return Math.max(0,r2(vkTotal(a)-vkBezahlt(a)))}
function vkZahlLabel(z){var art=vkZaWort(z),d=z.datum?', '+fmtDate(z.datum):'';
  return z.typ==='anzahlung'?'Anzahlung für Lieferung à 50 % erhalten ('+art+d+')':(z.typ==='teil'?'Teilzahlung bereits dankend erhalten im Shop ('+art+d+')':'Bereits bezahlt im Shop ('+art+d+')')}
/* Rechnung (Entwurf) mit Verkauf abgleichen: Rabatt am Schluss, Zahlungen als Anzahlung mit eigenen Zeilen */
function vkSyncRe(a){if(!a||a.art!=='verkauf')return;var v=vkV(a);if(!a.rechnung)a.rechnung={status:'entwurf',positionen:null,rabatt:0,bemerkung:'',datum:todayISO(),nr:''};var re=a.rechnung;
  if(re.status&&re.status!=='entwurf')return;
  var zz=v.zahlungen.map(function(z){return {t:vkZahlLabel(z),chf:+z.chf||0}}),bez=vkBezahlt(a),last=v.zahlungen.length?v.zahlungen[v.zahlungen.length-1].datum:'';
  var neu=JSON.stringify([+v.rabatt||0,bez,last,zz]),alt=JSON.stringify([+re.rabatt||0,+re.anzahlung||0,re.anzahlungAm||'',re.zahlZeilen||[]]);
  if(neu!==alt){re.rabatt=+v.rabatt||0;re.anzahlung=bez;re.anzahlungAm=last||null;re.zahlZeilen=zz;touch(a)}}
/* Gesamtrechnung: eingebundene Aufträge des Kunden erscheinen in der Verkaufsrechnung und nicht mehr separat */
var VK_IN=0,quellZeilenBasis=quellZeilen;
quellZeilen=function(a){
  if(a&&a.inGesamt&&!VK_IN){var g=rec(a.inGesamt);if(g&&!g.deleted&&g.art==='verkauf')return []}
  var z=quellZeilenBasis(a).concat(tgZeilen(a));
  if(a&&a.art==='verkauf'&&a.verkauf&&Array.isArray(a.verkauf.links)&&a.verkauf.links.length&&VK_IN<1){VK_IN++;
    try{a.verkauf.links.forEach(function(id){var b=rec(id);if(!b||b.deleted)return;var nr=b.nr||ART[auftragArt(b)]||'Auftrag';
      z=z.concat(quellZeilenBasis(b).concat(tgZeilen(b)).map(function(x){var y=Object.assign({},x);y.key='L'+id+':'+x.key;y.text=nr+' · '+x.text;return y}))})}finally{VK_IN--}}
  return z};
function vkLinkable(a){var k=kundeOf(a);if(!k||k.anon)return [];return auftraegeOf(k).filter(function(b){return b.id!==a.id&&b.art!=='verkauf'&&!(b.inGesamt&&b.inGesamt!==a.id)&&!(b.rechnung&&b.rechnung.status&&b.rechnung.status!=='entwurf')})}
function vkLink(aid,bid,on){var a=rec(aid),b=rec(bid);if(!a||!b)return;var v=vkV(a);if(on){if(v.links.indexOf(bid)<0)v.links.push(bid);b.inGesamt=aid}else{v.links=v.links.filter(function(x){return x!==bid});delete b.inGesamt}
  touch(b,{now:true});vkSyncRe(a);touch(a,{now:true});render()}
function vkLieferung(a){var k=kundeOf(a);if(!k||k.anon){toast('Für eine Lieferung zuerst einen Kunden mit Adresse zuordnen (Reiter Übersicht).');return}
  var b=newRec('auftrag',{id:folgeFest('l',a.id),kundeId:a.kundeId,art:'installation',status:'offen',nr:(a.nr||'V')+'-L',docs:[],inGesamt:a.id,vonVerkauf:a.id});
  vkV(a).links.push(b.id);touch(a,{now:true});try{audit('Lieferauftrag '+b.nr+' zu Verkauf '+a.nr)}catch(e){}toast('Lieferauftrag '+b.nr+' angelegt und eingebunden');render()}
/* Quittung: Foto oder Datei; Bilder werden verkleinert */
function vkDatei(file,cb){if(!file)return;if(file.size>8*1024*1024){toast('Datei zu gross (max. 8 MB).');return}
  if(!/^image\//.test(file.type||'')){var fr=new FileReader();fr.onload=function(){cb({n:file.name||'Quittung',t:file.type||'application/pdf',d:fr.result})};fr.readAsDataURL(file);return}
  var url=URL.createObjectURL(file),img=new Image();img.onload=function(){var m=1600,s=Math.min(1,m/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);cb({n:file.name||'Quittung.jpg',t:'image/jpeg',d:c.toDataURL('image/jpeg',0.82)})};
  img.onerror=function(){URL.revokeObjectURL(url);toast('Bild nicht lesbar.')};img.src=url}
function vkBelegAdd(zid,files){var a=A();if(!a||!files||!files.length)return;var z=vkV(a).zahlungen.filter(function(x){return x.id===zid})[0];if(!z)return;
  Array.prototype.forEach.call(files,function(f){vkDatei(f,function(b){z.belege=z.belege||[];z.belege.push(b);touch(a,{now:true});if(S.asec==='vk')render();toast('Quittung gespeichert')})})}
function vkBelegZiel(a){var zs=vkV(a).zahlungen;for(var i=zs.length-1;i>=0;i--)if(zs[i].art==='karte')return zs[i].id;return zs.length?zs[zs.length-1].id:null}
/* Oberfläche */
function vkHTML(a){var v=vkV(a),k=kundeOf(a)||{},anon=!!k.anon,rows=(a.bestellung&&a.bestellung.rows)||[],t=vkTotals(a),t0=totals({positionen:vkZeilen(a),rabatt:0}),bez=vkBezahlt(a),off=Math.max(0,r2(t.total-bez)),mx=vkMax(),mp=vkMaxPos();
  rows.forEach(vkRowNorm);vkSyncRe(a);
  var st=t.total>0&&off<=0?'<span class="pill ok">Bezahlt</span>':(bez>0?'<span class="pill gold">Teilweise bezahlt</span>':'<span class="pill">Offen</span>');
  var h='<div class="cols2"><div>';
  h+='<div class="card"><h2>Kunde '+st+(v.heim?' <span class="pill">Heimlieferung</span>':'')+'</h2><p style="margin:0">'+(anon?'Anonym (Laufkunde). Für Heimlieferung oder Rechnung im Reiter Übersicht einen Kunden zuordnen.':esc(kName(k))+(kAddr(k)?' · '+esc(kAddr(k)):''))+'</p></div>';
  h+='<div class="card"><h2>Geräte <span class="cnt">'+rows.length+'</span></h2>'+(rows.length?'<div class="vkrows">'+rows.map(function(r,i){return '<div class="vkrow">'+
      '<label class="vkn"><span class="lab">Gerät</span><input data-vkr="'+i+'" data-f="vkName" value="'+esc(r.vkName)+'"></label>'+
      '<label><span class="lab">Menge</span><input data-vkr="'+i+'" data-f="menge" type="number" min="1" step="1" inputmode="numeric" value="'+esc(String(r.menge||1))+'"></label>'+
      '<label><span class="lab">Preis CHF</span><input data-vkr="'+i+'" data-f="liste" type="number" min="0" step="0.05" inputmode="decimal" value="'+esc(String(r.liste||''))+'"></label>'+
      '<label><span class="lab">Rabatt %</span><input data-vkr="'+i+'" data-f="rab" type="number" min="0" max="'+mp+'" step="1" inputmode="numeric" value="'+esc(String(r.rab||0))+'"></label>'+
      '<label class="vkaus"><input type="checkbox" data-vkr="'+i+'" data-f="aus"'+(r.aus?' checked':'')+'>Ausstellerstück</label>'+
      '<b class="vkp">CHF '+chf((+r.preis||0)*(parseFloat(String(r.menge||1))||1))+'</b><button type="button" class="chip wegb" data-act="vk-rowdel" data-i="'+i+'" aria-label="Gerät entfernen">'+I.trash+'</button></div>'}).join('')+'</div>':'<p class="emptyline">Noch keine Geräte.</p>')+
    '<p class="fhint" style="margin:6px 0 10px">Rabatt pro Gerät bis '+mp+' %.</p>'+
    '<div class="vkadd"><input id="vkAddN" placeholder="Gerät frei erfassen"><input id="vkAddP" type="number" min="0" step="0.05" inputmode="decimal" placeholder="Preis CHF"><button type="button" class="btn" data-act="vk-add">'+I.plus+'Hinzufügen</button></div></div>';
  h+='<div class="card pkcard"><h2>Aus dem Katalog</h2>'+pickerHTML('bestell')+'</div>';
  h+='<div class="card"><h2>Notiz</h2>'+vorlageSelHTML('notiz_verkauf','vkNotiz')+'<textarea id="vkNotiz" rows="3">'+esc(v.notiz||'')+'</textarea></div>';
  h+='</div><div>';
  h+='<div class="card"><h2>Zahlung</h2><div class="seg vkza">'+vkZaListe().map(function(z){var dis=z[0]==='rechnung'&&!v.heim;return '<button type="button" data-act="vk-za" data-v="'+z[0]+'" aria-pressed="'+(v.zahlArt.indexOf(z[0])>=0)+'"'+(dis?' disabled':'')+'>'+z[1]+'</button>'}).join('')+'</div>'+
    '<p class="fhint" style="margin:6px 0 10px">Auf Rechnung: nur bei Hauslieferung.</p>'+
    '<label class="vkchk"><input type="checkbox" data-vkset="heim"'+(v.heim?' checked':'')+(anon?' disabled':'')+'>Heimlieferung</label>'+
    '<label class="vkchk"><input type="checkbox" data-vkset="teil"'+(v.teil?' checked':'')+'>Teilzahlung '+vkPz(a)+' %</label>'+(v.teil?pzFeld('data-vkpz',vkPz(a)):'')+
    '<div class="actions" style="margin:10px 0 12px"><button type="button" class="btn primary" data-act="vk-pay">'+I.check+'Zahlung im Shop erfassen</button></div>'+
    (v.zahlungen.length?'<div class="vkpays">'+v.zahlungen.map(function(z){return '<div class="vkpay"><div class="vkpay-t"><b>'+esc(vkZahlLabel(z))+'</b>'+(z.art==='krypto'?vkKryText(z):'<label>CHF <input data-vkpay="'+esc(z.id)+'" type="number" min="0" step="0.05" inputmode="decimal" value="'+esc(String(z.chf))+'"></label>')+'<button type="button" class="chip wegb" data-act="vk-paydel" data-id="'+esc(z.id)+'" aria-label="Zahlung entfernen">'+I.trash+'</button></div>'+
      (z.art==='karte'?'<div class="vkbel">'+(z.belege||[]).map(function(b,j){return /^image\//.test(b.t)?'<span class="vkthumb"><img src="'+b.d+'" alt="Quittung" data-act="vk-belview" data-id="'+esc(z.id)+'" data-i="'+j+'"><button type="button" class="chip wegb" data-act="vk-beldel" data-id="'+esc(z.id)+'" data-i="'+j+'" aria-label="Quittung entfernen">'+I.trash+'</button></span>':'<span class="vkthumb pdf"><a href="'+b.d+'" download="'+esc(b.n)+'">'+I.pdf+esc(b.n)+'</a><button type="button" class="chip wegb" data-act="vk-beldel" data-id="'+esc(z.id)+'" data-i="'+j+'" aria-label="Quittung entfernen">'+I.trash+'</button></span>'}).join('')+
        '<label class="vkdrop" data-vkz="'+esc(z.id)+'">'+I.camera+'<span>Quittung: Foto oder Datei wählen, hineinziehen oder mit Ctrl+V einfügen</span><input type="file" accept="image/*,application/pdf" data-vkbeleg="'+esc(z.id)+'" multiple hidden></label></div>':'')+'</div>'}).join('')+'</div>':'')+
    '<div class="vksum"><div><span>Zwischentotal</span><b>CHF '+chf(t0.total)+'</b></div>'+
    '<div class="vkrab"><span class="lab">Rabatt am Schluss</span><span class="seg">'+[0,5,10,15,20,25,30].filter(function(p){return p<=mx}).map(function(p){return '<button type="button" data-act="vk-rab" data-v="'+p+'" aria-pressed="'+((+v.rabatt||0)===p)+'">'+p+' %</button>'}).join('')+'</span></div>'+
    ((+v.rabatt||0)>0?'<div><span>Rabatt '+v.rabatt+' %</span><b>– CHF '+chf(r2(t0.total-t.total))+'</b></div>':'')+
    '<div class="vktot"><span>Total</span><b>CHF '+chf(t.total)+'</b></div><div><span>Bezahlt</span><b>CHF '+chf(bez)+'</b></div><div class="'+(off>0?'vkoff':'')+'"><span>'+(/^(ja|zh)$/.test(uiLang())?'Offener Betrag':'Noch offen')+'</span><b>CHF '+chf(off)+'</b></div></div>'+
    eurBoxHTML(t.total,off)+'<div class="actions" style="margin-top:12px"><button type="button" class="btn primary" data-act="doc-make" data-typ="rechnung">'+I.pdf+'Rechnung / Quittung drucken</button>'+(v.heim?'<button type="button" class="btn" data-act="vk-brief">'+I.mail+'Zahlungsbrief (Anzahlung '+vkPz(a)+' %)</button>':'')+'</div></div>';
  var lk=vkLinkable(a);
  h+='<div class="card"><h2>Lieferung und Gesamtrechnung</h2><p class="hint" style="margin:0 0 10px">Eingebundene Aufträge stehen auf dieser Rechnung.'+qh('Eingebundene Aufträge desselben Kunden erscheinen auf dieser Rechnung, nicht separat. Im Verkauf selbst gibt es keine Anfahrt.')+'</p>'+
    '<div class="actions" style="margin:0 0 10px"><button type="button" class="btn" data-act="vk-liefer">'+I.plus+'Lieferauftrag erstellen</button></div>'+
    (lk.length?lk.map(function(b){var on=v.links.indexOf(b.id)>=0;VK_IN++;var tt;try{tt=totals({positionen:quellZeilenBasis(b)}).total}finally{VK_IN--}return '<label class="vkchk"><input type="checkbox" data-vklink="'+esc(b.id)+'"'+(on?' checked':'')+'>'+esc((b.nr||'ohne Nr.')+' · '+(ART[auftragArt(b)]||'Auftrag'))+' · CHF '+chf(tt)+'</label>'}).join(''):'<p class="emptyline">'+(anon?'Anonym: keine weiteren Aufträge.':'Keine weiteren offenen Aufträge dieses Kunden.')+'</p>')+'</div>';
  return h+'</div></div>'}
function vkRefresh(){var m=$('.main'),sc=m?m.scrollTop:0;render();var m2=$('.main');if(m2)m2.scrollTop=sc}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.isConnected||S.view!=='auftrag'||S.asec!=='vk')return;var a=A();if(!a||a.art!=='verkauf')return;var v=vkV(a);
  if(t.dataset.vkr!=null){var r=a.bestellung.rows[+t.dataset.vkr];if(!r)return;vkRowNorm(r);var f=t.dataset.f;
    if(f==='aus')r.aus=!!t.checked;else if(f==='vkName')r.vkName=t.value.trim()||r.vkName;else if(f==='menge')r.menge=String(Math.max(1,parseInt(t.value,10)||1));
    else if(f==='liste')r.liste=Math.max(0,num(t.value)||0);
    else if(f==='rab'){var rb=Math.max(0,parseFloat(t.value)||0);if(rb>vkMaxPos()){toast('Rabatt pro Gerät höchstens '+vkMaxPos()+' %.');rb=vkMaxPos()}r.rab=rb}
    vkRowCalc(r);touch(a);vkSyncRe(a);setTimeout(vkRefresh,0);return}
  if(t.dataset.vkset){v[t.dataset.vkset]=!!t.checked;if(t.dataset.vkset==='heim'&&!t.checked)v.zahlArt=v.zahlArt.filter(function(x){return x!=='rechnung'});touch(a);setTimeout(vkRefresh,0);return}
  if(t.dataset.vkpay){var z=v.zahlungen.filter(function(x){return x.id===t.dataset.vkpay})[0];if(z&&z.art==='bar'&&kbHalt(z.datum,{w:'vkalt',a:a.id,z:z.id,c:betragGenau(Math.max(0,num(t.value)||0))})){t.value=z.chf;return}if(z){z.chf=betragGenau(Math.max(0,num(t.value)||0));touch(a);vkSyncRe(a);setTimeout(vkRefresh,0)}return}
  if(t.dataset.vkbeleg){vkBelegAdd(t.dataset.vkbeleg,t.files);return}
  if(t.dataset.vklink){vkLink(a.id,t.dataset.vklink,!!t.checked);return}
  if(t.id==='vkNotiz'||(t.dataset.vorlage&&t.dataset.vt==='vkNotiz')){setTimeout(function(){var n=$('#vkNotiz');if(n){v.notiz=n.value;touch(a)}},0)}});
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.id==='vkNotiz'&&S.asec==='vk'){var a=A();if(a&&a.art==='verkauf'){vkV(a).notiz=t.value;touch(a)}}});
document.addEventListener('dragover',function(ev){var d=ev.target&&ev.target.closest&&ev.target.closest('.vkdrop');if(d){ev.preventDefault();d.classList.add('over')}});
document.addEventListener('dragleave',function(ev){var d=ev.target&&ev.target.closest&&ev.target.closest('.vkdrop');if(d)d.classList.remove('over')});
document.addEventListener('drop',function(ev){var d=ev.target&&ev.target.closest&&ev.target.closest('.vkdrop');if(!d)return;ev.preventDefault();d.classList.remove('over');vkBelegAdd(d.dataset.vkz,ev.dataTransfer&&ev.dataTransfer.files)});
document.addEventListener('paste',function(ev){if(S.view!=='auftrag'||S.asec!=='vk')return;var a=A();if(!a||a.art!=='verkauf')return;var items=(ev.clipboardData&&ev.clipboardData.items)||[],fs=[];
  Array.prototype.forEach.call(items,function(it){if(it.kind==='file'){var f=it.getAsFile();if(f&&/^image\//.test(f.type))fs.push(f)}});if(!fs.length)return;
  var zid=vkBelegZiel(a);if(!zid){toast('Zuerst eine Zahlung erfassen, dann die Quittung einfügen.');return}ev.preventDefault();vkBelegAdd(zid,fs)});
function vkAct(act,b){var a=A();if(!a||a.art!=='verkauf')return;var v=vkV(a),rows=a.bestellung.rows;
  if(act==='vk-za'){var x=b.dataset.v,i=v.zahlArt.indexOf(x);if(x==='rechnung'&&!v.heim){toast('Auf Rechnung nur bei Hauslieferung.');return}if(i>=0)v.zahlArt.splice(i,1);else v.zahlArt.push(x);touch(a);vkRefresh();return}
  if(act==='vk-rab'){var p=Math.min(vkMax(),Math.max(0,+b.dataset.v||0));v.rabatt=p;touch(a);vkSyncRe(a);vkRefresh();return}
  if(act==='vk-add'){var n=($('#vkAddN')||{}).value||'',pr=num(($('#vkAddP')||{}).value||'');n=n.trim();if(!n){toast('Bitte das Gerät eintragen.');return}
    var r={vkName:n,menge:'1',liste:pr>0?pr:0,rab:0,aus:false,mw:'inkl'};vkRowCalc(r);rows.push(r);touch(a);vkSyncRe(a);vkRefresh();return}
  if(act==='vk-rowdel'){rows.splice(+b.dataset.i,1);touch(a);vkSyncRe(a);vkRefresh();return}
  if(act==='vk-pay'){var art=['karte','krypto','twint','bar'].filter(function(x){return v.zahlArt.indexOf(x)>=0})[0]||null;if(!art){toast(v.zahlArt.indexOf('rechnung')>=0?'Auf Rechnung: keine Zahlung im Shop. Rechnung drucken.':'Zuerst wählen, womit bezahlt wird.');return}
    var tot=vkTotal(a),bez=vkBezahlt(a),betrag=v.teil?Math.max(0,(regelAlt()?vkR05:betragGenau)(vzRund(tot*(v.teilPz=vkPz(a))/100)-bez)):Math.max(0,r2(tot-bez));if(!(betrag>0)){toast('Es ist nichts mehr offen.');return}
    if(art==='krypto'){kryVerkauf(a,betrag,v.teil?(v.heim?'anzahlung':'teil'):'voll');return}
    v.zahlungen.push({id:'z'+Date.now().toString(36),art:art,chf:betrag,datum:todayISO(),typ:v.teil?(v.heim?'anzahlung':'teil'):'voll',pz:v.teil?vkPz(a):0,belege:[]});touch(a,{now:true});vkSyncRe(a);
    try{audit('Zahlung im Shop: CHF '+chf(betrag)+' ('+vkZaWort(art)+') · '+a.nr)}catch(e){}toast('Zahlung CHF '+chf(betrag)+' erfasst'+(art==='karte'?'. Quittung jetzt fotografieren oder einfügen.':''));vkRefresh();return}
  if(act==='vk-paydel'){var zb=v.zahlungen.filter(function(z){return z.id===b.dataset.id})[0];if(zb&&zb.art==='bar'&&kbHalt(zb.datum,{w:'vkweg',a:a.id,z:zb.id}))return;confirmDialog('Zahlung entfernen?','Die Zahlung und ihre Quittungen werden gelöscht.','Entfernen',function(){v.zahlungen=v.zahlungen.filter(function(z){return z.id!==b.dataset.id});touch(a,{now:true});vkSyncRe(a);vkRefresh()},true);return}
  if(act==='vk-beldel'){var z=v.zahlungen.filter(function(x){return x.id===b.dataset.id})[0];if(z&&z.belege){z.belege.splice(+b.dataset.i,1);touch(a,{now:true});vkRefresh()}return}
  if(act==='vk-belview'){var z2=v.zahlungen.filter(function(x){return x.id===b.dataset.id})[0],bb=z2&&z2.belege&&z2.belege[+b.dataset.i];if(bb)openDialog('<h2>Quittung</h2><img src="'+bb.d+'" alt="Quittung" style="max-width:100%;border-radius:10px"><div class="foot"><a class="btn" href="'+bb.d+'" download="'+esc(bb.n)+'">Herunterladen</a><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true});return}
  if(act==='vk-liefer'){vkLieferung(a);return}
  if(act==='vk-brief'){vkBrief(a);return}}
/* Zahlungsbrief: Anzahlung 50 % vor der Lieferung */
async function vkBriefPdf(a){var st=settings(),k=kundeOf(a)||{},w=await letterDoc(aLang(a),st,replyMail(),'zahlung'),L=w.L,tot=vkTotal(a),bez=vkBezahlt(a),anz=Math.max(0,(regelAlt()?vkR05:betragGenau)(vzRund(tot*vkPz(a)/100)-bez));
  var lg=aLang(a),EN=lg==='en',T=vkbT(lg),bezT=EN?'Already paid':t_('Bereits bezahlt'),an=T?anredeZeile(k,lg):(k.anon?'Guten Tag':(k.anrede==='Frau'?'Sehr geehrte Frau '+(k.nachname||''):(k.anrede==='Herr'?'Sehr geehrter Herr '+(k.nachname||''):'Guten Tag '+[k.vorname,k.nachname].filter(Boolean).join(' '))));   w.addPage(false);w.address(k);w.text(st.kOrt+', '+(T?datumLang(todayISO(),lg):standText(todayISO())),L,10);w.gap(26);   w.para(T?T[0]:'Zahlungsaufforderung: Anzahlung für Ihre Lieferung',11,{font:'b',lh:15});w.gap(10);   w.para(an+',',10,{lh:14});w.gap(6);   w.para(T?T[1]:'vielen Dank für Ihren Einkauf bei uns. Gerne liefern wir Ihnen Ihre neuen Geräte nach Hause.',10,{lh:14});w.gap(6);   w.para(pzBrief(T?T[2]:'Bitte überweisen Sie uns vorab eine Anzahlung von 50 % des Kaufpreises, also CHF @@. Eine Auslieferung ist erst möglich, wenn mindestens 50 % angezahlt sind. Sobald die Anzahlung eingegangen ist, vereinbaren wir gerne den Liefertermin mit Ihnen.',a).replace('@@',chf(anz)),10,{lh:14});w.gap(6);   if(w.FS){w.gap(2);w.amount(T?T[3]:'Kaufpreis','CHF '+chf(tot));if(bez>0)w.amount(T?bezT:'Bereits bezahlt','– CHF '+chf(bez));w.amount(T?T[4]:'Anzahlung','CHF '+chf(anz),true);w.gap(8)}   else{w.para((T?T[3]:'Kaufpreis')+': CHF '+chf(tot)+(bez>0?' · '+(T?bezT:'bereits bezahlt')+': CHF '+chf(bez):'')+' · '+(T?T[4]:'Anzahlung')+': CHF '+chf(anz),10,{font:'b',lh:14});w.gap(6)}   var vkBank=T?(ibanIst(st.iban)?(EN?' IBAN ':t_(' IBAN '))+QRB.fmtIban(st.iban)+(EN?', reference ':t_(', Vermerk '))+(a.nr||'')+'.':(bankText(st)?' '+bankText(st)+(EN?', reference ':t_(', Vermerk '))+(a.nr||'')+'.':'')):(ibanIst(st.iban)?' Zahlung an: '+st.firma+', IBAN '+QRB.fmtIban(st.iban)+', Vermerk '+(a.nr||'')+'.':(bankText(st)?' Zahlung an: '+st.firma+', '+bankText(st)+', Vermerk '+(a.nr||'')+'.':''));   w.para((T?(EN?'We will invoice the remaining amount and any additional expenses with the final invoice.':t_('Den Restbetrag und allfällige weitere Aufwände stellen wir Ihnen mit der Schlussrechnung in Rechnung.')):'Den Restbetrag und allfällige weitere Aufwände stellen wir Ihnen mit der Schlussrechnung nach der Lieferung in Rechnung.')+vkBank,10,{lh:14,keepNext:smSchlussH(w)});   w.gap(14);w.text(T?(EN?'Kind regards':t_('Freundliche Grüsse')):'Freundliche Grüsse',L,10);w.gap(w.sign?26:34);if(w.sign)w.sign();else w.text(st.firma,L,10,'b');
  return await w.doc.save()}
async function vkBrief(a){try{var bytes=await vkBriefPdf(a);await saveFile(fnJoin(auftragKey(a),'ZA',fnD())+'.pdf',bytes,'application/pdf');try{audit('Zahlungsbrief erstellt · '+a.nr)}catch(e){}}catch(e){console.error(e);toast('Zahlungsbrief konnte nicht erstellt werden.')}}
/* Admin: Rabatt-Maxima */
function vkSetCardHTML(){var s=settings();return '<div class="card"><h2>Verkauf</h2><div class="grid"><label class="fld"><span class="lab">Rabatt am Schluss max. %</span><input data-set="vkRabattMax" type="number" min="0" max="100" step="1" inputmode="numeric" value="'+esc(String(s.vkRabattMax==null?15:s.vkRabattMax))+'"></label>'+
  '<label class="fld"><span class="lab">Rabatt pro Gerät max. %</span><input data-set="vkRabattMaxPos" type="number" min="0" max="100" step="1" inputmode="numeric" value="'+esc(String(s.vkRabattMaxPos==null?30:s.vkRabattMaxPos))+'"></label></div><p class="hint" style="margin:6px 0 0">Gilt für alle Verkäufe. Rabatte sind immer in Prozent.</p></div>'}
