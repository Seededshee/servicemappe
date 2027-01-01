/* ---------- Testgeräte: Gerät zum Testen beim Kunden lassen ----------
   Am Auftrag: a.testgeraete=[{id,name,preis,sn,ab,bis,status:'test'|'behalten'|'zurueck',modus:'gesamt'|'separat',am,von,sepId}].
   Behalten → auf die Rechnung dieses Auftrags (Gesamtrechnung) oder eigene Rechnung (separater Verkauf, ohne Anfahrt).
   Zurückgegeben → Vermerk mit Datum und Name, wird nicht verrechnet. Testende überschritten → Admin-Meldung. */
function tgList(a){return (a&&Array.isArray(a.testgeraete))?a.testgeraete:[]}
function tgZeilen(a){return tgList(a).filter(function(g){return g.status==='behalten'&&g.modus==='gesamt'}).map(function(g){
  return {key:'tg:'+g.id,text:'Testgerät behalten: '+g.name+(g.sn?' (SN '+g.sn+')':''),menge:1,einheit:'Stk.',preis:+g.preis||0,unbekannt:!(+g.preis>0),mw:'inkl'}})}
function tgGesamtMoeglich(a){var re=a&&a.rechnung;return !(re&&(re.positionen||(re.status&&re.status!=='entwurf')))}
function tgPlus(iso,n){var d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())}
function tgKatNamen(){try{return katalog().map(function(x){return {n:String(x.name||x.bez||x.text||x.modell||'').trim(),p:x.preis}}).filter(function(x){return x.n})}catch(e){return []}}
function tgCardHTML(a){if(!a||a.kind!=='auftrag')return '';var L=tgList(a),heute=todayISO(),h='<div class="card tgcard"><h2>Testgeräte <span class="cnt">'+L.length+'</span></h2>';
  if(!L.length)h+='<p class="hint" style="margin:0 0 10px">Gerät zum Testen beim Kunden lassen.'+qh('Behält er es, kommt es auf die Rechnung. Gibt er es zurück, wird es nicht verrechnet.')+'</p>';
  L.forEach(function(g){var info,act='',pill;
    if(g.status==='test'){var ueber=g.bis&&g.bis<heute;pill='<span class="pill gold">Beim Kunden</span>';info='Seit '+fmtDate(g.ab)+(g.bis?' · Testende '+fmtDate(g.bis):'')+(ueber?' · <b class="tgrot">überschritten</b>':'');
      act=(tgGesamtMoeglich(a)?'<button type="button" class="btn sm" data-act="tg-keep" data-id="'+esc(g.id)+'" data-m="gesamt">Behält es: auf diese Rechnung</button>':'')+'<button type="button" class="btn sm" data-act="tg-keep" data-id="'+esc(g.id)+'" data-m="separat">Behält es: eigene Rechnung</button><button type="button" class="btn sm" data-act="tg-back" data-id="'+esc(g.id)+'">Zurückgegeben</button>'}
    else if(g.status==='behalten'){var sep=g.modus==='separat'?rec(g.sepId):null;pill='<span class="pill ok">Behalten</span>';info=g.modus==='gesamt'?'Auf der Rechnung dieses Auftrags':'Eigene Rechnung'+(sep&&sep.nr?' '+esc(sep.nr):'');
      act=(sep?'<button type="button" class="btn sm" data-act="tg-open" data-id="'+esc(sep.id)+'">Rechnung öffnen</button>':'')+'<button type="button" class="linkbtn inline" data-act="tg-undo" data-id="'+esc(g.id)+'">Rückgängig</button>'}
    else{pill='<span class="pill">Zurückgegeben</span>';info='Vermerk: zurückgegeben am '+fmtDate(g.am)+(g.von?' ('+esc(g.von)+')':'')+' · wird nicht verrechnet';act='<button type="button" class="linkbtn inline" data-act="tg-undo" data-id="'+esc(g.id)+'">Rückgängig</button>'}
    h+='<div class="tgrow"><div class="tgt"><b>'+esc(g.name)+'</b>'+pill+'<span class="tgp">CHF '+chf(+g.preis||0)+'</span></div><div class="tgi">'+(g.sn?'SN '+esc(g.sn)+' · ':'')+info+'</div><div class="tgact">'+act+'</div></div>'});
  return h+'<div class="actions"><button type="button" class="btn" data-act="tg-neu">'+I.plus+'Testgerät abgeben</button></div></div>'}
var uebersichtBasis=uebersichtHTML;
uebersichtHTML=function(a){return uebersichtBasis(a)+((istService(a)||tgList(a).length)?tgCardHTML(a):'')};   /* ab 1.30: Testgeräte nur, wenn vor Ort gearbeitet wird */
function tgNeuDialog(){var a=A();if(!a)return;var kn=tgKatNamen(),bis=tgPlus(todayISO(),14);
  openDialog('<h2>Testgerät abgeben</h2><datalist id="tgKat">'+kn.map(function(x){return '<option value="'+esc(x.n)+'">'}).join('')+'</datalist>'+
    '<label class="fld"><span class="lab">Gerät</span><input id="tgN" list="tgKat" autocomplete="off" placeholder="z. B. Testgerät XY"></label>'+
    '<div class="grid"><label class="fld"><span class="lab">Preis CHF</span><input id="tgP" type="number" min="0" step="0.05" inputmode="decimal"></label><label class="fld"><span class="lab">Seriennummer</span><input id="tgS" autocomplete="off"></label></div>'+
    '<label class="fld"><span class="lab">Testende</span><input id="tgB" type="date" value="'+bis+'"></label>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="tg-save">Abgeben</button></div>',{});
  var n=$('#tgN');if(n)n.addEventListener('change',function(){var x=kn.filter(function(y){return y.n===n.value})[0],pp=$('#tgP');if(x&&pp&&!pp.value&&x.p)pp.value=String(x.p).replace(/[^\d.]/g,'')})}
function tgAct(act,b){var a=act==='tg-open'?null:A();
  if(act==='tg-open'){var t=rec(b.dataset.id);if(t){closeDialog();go('auftrag',{id:t.id,asec:t.art==='verkauf'?'vk':'ueb'})}return}
  if(!a)return;a.testgeraete=a.testgeraete||[];
  if(act==='tg-neu'){tgNeuDialog();return}
  if(act==='tg-save'){var n=String(($('#tgN')||{}).value||'').trim(),p=num(($('#tgP')||{}).value||''),s=String(($('#tgS')||{}).value||'').trim(),bis=($('#tgB')||{}).value||'';
    if(!n){toast('Bitte das Gerät eintragen.');return}
    a.testgeraete.push({id:'tg'+Date.now().toString(36),name:n,preis:p>0?betragGenau(p):0,sn:s,ab:todayISO(),bis:bis,status:'test'});touch(a,{now:true});
    try{audit('Testgerät abgegeben: '+n+(s?' (SN '+s+')':'')+' · '+(a.nr||''))}catch(e){}closeDialog();toast('Testgerät erfasst. Testende '+(bis?fmtDate(bis):'offen')+'.');render();return}
  var g=a.testgeraete.filter(function(x){return x.id===b.dataset.id})[0];if(!g)return;
  if(act==='tg-keep'){var m=b.dataset.m;if(!(+g.preis>0)){toast('Bitte zuerst einen Preis erfassen.');return}
    if(m==='gesamt'){if(!tgGesamtMoeglich(a)){toast('Die Rechnung dieses Auftrags ist schon erstellt. Bitte eigene Rechnung wählen.');return}g.status='behalten';g.modus='gesamt'}
    else{var s2=newRec('auftrag',{id:folgeFest('t',a.id+'|'+g.id),kundeId:a.kundeId,art:'verkauf',status:'offen',nr:(a.nr||'T')+'-T'+(a.testgeraete.indexOf(g)+1),docs:[],bestellung:{rows:[]},verkauf:{zahlArt:[],heim:false,teil:false,rabatt:0,zahlungen:[],links:[],notiz:'Testgerät aus Auftrag '+(a.nr||'')},vonTestgeraet:a.id});
      var r={vkName:'Testgerät behalten: '+g.name+(g.sn?' (SN '+g.sn+')':''),menge:'1',liste:+g.preis||0,rab:0,aus:false,mw:'inkl'};vkRowCalc(r);s2.bestellung.rows.push(r);touch(s2,{now:true});
      g.status='behalten';g.modus='separat';g.sepId=s2.id}
    g.am=todayISO();g.von=(Auth.user&&Auth.user.name)||'';touch(a,{now:true});try{audit('Testgerät behalten ('+(g.modus==='gesamt'?'auf Rechnung des Auftrags':'eigene Rechnung')+'): '+g.name)}catch(e){}
    toast(g.modus==='gesamt'?'Auf der Rechnung dieses Auftrags.':'Eigene Rechnung angelegt.');render();return}
  if(act==='tg-back'){confirmDialog('Testgerät zurückgegeben?',g.name+' wird als zurückgegeben vermerkt und nicht verrechnet.','Zurückgegeben',function(){g.status='zurueck';g.am=todayISO();g.von=(Auth.user&&Auth.user.name)||'';touch(a,{now:true});try{audit('Testgerät zurückgegeben: '+g.name)}catch(e){}render()});return}
  if(act==='tg-undo'){if(g.modus==='separat'&&g.sepId){var s3=rec(g.sepId);if(s3&&s3.rechnung&&s3.rechnung.status&&s3.rechnung.status!=='entwurf'){toast('Die eigene Rechnung ist schon verschickt. Bitte dort stornieren.');return}if(s3){s3.deleted=true;touch(s3,{now:true})}}
    g.status='test';delete g.modus;delete g.sepId;delete g.am;delete g.von;touch(a,{now:true});try{audit('Testgerät zurück auf „beim Kunden“: '+g.name)}catch(e){}render();return}}
ADM_NOTIF.push(function(){var h=todayISO(),o=[];recs('auftrag').forEach(function(a){tgList(a).forEach(function(g){if(g.status!=='test'||!g.bis)return;var k=kundeOf(a)||{};
  if(g.bis<h)o.push({lvl:'gelb',t:'Testgerät '+g.name+' bei '+kShort(k)+': Testende '+fmtDate(g.bis)+' überschritten',act:'tg-open',d:{id:a.id},btn:'Auftrag'});
  else if(g.bis<=tgPlus(h,2))o.push({lvl:'info',t:'Testgerät '+g.name+' bei '+kShort(k)+': Testende '+fmtDate(g.bis),act:'tg-open',d:{id:a.id},btn:'Auftrag'})})});return o});
/* ---------- Anfahrt nach Ort (v110): Preisliste mit Ausgangsort, fester Preis pro Servicegang ----------
   Admin → Firma & Preise → „Anfahrt nach Ort“: pro Ausgangsort Orte mit Pauschale und „Übrige Orte“.
   Beim Anlegen eines Serviceeinsatzes oder einer Installation wird die Anfahrt aus der Liste übernommen und am Servicegang
   gespeichert (e.zeit.anf). Spätere Änderungen im Admin ändern bestehende Aufträge nicht. Mitarbeiter passen Ort,
   Ausgangsort und Preis direkt im Servicegang an. Ältere Servicegänge ohne gespeicherte Anfahrt rechnen wie bisher. */
var ANF_DEFAULT=[{rest:true,ort:'Übrige Orte',chf:80,basis:'Hauptsitz'}];
function anfBasen(){var b=settings().anfBasen;return Array.isArray(b)&&b.length?b:['Hauptsitz']}
function anfStdBasis(){return myStandort()||anfFirmBasis()}
function anfOrte(){var l=settings().anfahrtOrte;return Array.isArray(l)?l:ANF_DEFAULT.map(function(x){return Object.assign({},x)})}
function anfBas(x){return x.basis||anfBasen()[0]}
function anfVorschlag(k,basis){var b=basis||anfStdBasis(),L=anfOrte().filter(function(x){return anfBas(x)===b});if(!L.length)return null;
  var z=k?String(k.plz||'').trim():'',o=k?String(k.ort||'').trim().toLowerCase():'',hit=null;
  if(z)hit=L.filter(function(x){return !x.rest&&x.plz&&x.plz===z})[0]||null;
  if(!hit&&o)hit=L.filter(function(x){return !x.rest&&x.ort&&String(x.ort).toLowerCase()===o})[0]||null;
  if(hit)return {ort:hit.ort||hit.plz,chf:+hit.chf||0,basis:b,rest:false,best:!!hit.best};
  var r=L.filter(function(x){return x.rest})[0];return r?{ort:(k&&k.ort)||'Übrige Orte',chf:+r.chf||0,basis:b,rest:true,best:!!r.best}:null}
function anfPausch(k,best){var v=anfVorschlag(k);if(!v||(best&&!v.best))return null;return {ort:v.ort,chf:v.chf,basis:v.basis,rest:v.rest}}
/* Ältere Servicegänge: nur ausdrücklich erfasste Orte, sonst wie bisher nach Fahrzeit */
function anfPauschAlt(k){if(!Array.isArray(settings().anfahrtOrte)||!k)return null;var z=String(k.plz||'').trim(),o=String(k.ort||'').trim().toLowerCase(),L=settings().anfahrtOrte.filter(function(x){return !x.rest&&anfBas(x)===anfStdBasis()});
  var h=(z&&L.filter(function(x){return x.plz===z})[0])||(o&&L.filter(function(x){return String(x.ort||'').toLowerCase()===o})[0]);return h?{ort:h.ort||h.plz,chf:+h.chf||0}:null}
function anfText(s){return (s.rest?'Pauschale':'Pauschale '+s.ort)+' (von '+s.basis+' aus)'}
function anfSnap(e,force){if(!e||(e.type!=='SR'&&e.type!=='IA'&&e.type!=='SF'))return;e.zeit=e.zeit||{};if(e.zeit.anf&&!force)return;
  var v=anfVorschlag(kundeOf(auftragOf(e)));if(v){e.zeit.anf={ort:v.ort,chf:v.chf,basis:v.basis,rest:v.rest,manuell:false,keine:false,at:Date.now()};touch(e,{keepStatus:true})}}
var neuerEinsatzBasis=neuerEinsatz;
neuerEinsatz=function(){var e=neuerEinsatzBasis.apply(this,arguments);try{anfSnap(e)}catch(err){console.warn(err)}return e};
/* Servicegang: Anfahrt anzeigen und direkt anpassen */
function anfHintHTML(e){var z=(e&&e.zeit)||{},s=z.anf,k=kundeOf(auftragOf(e))||{},b=s?s.basis:anfStdBasis(),v=s||anfVorschlag(k,b);
  if(!v){var alt=anfPauschAlt(k);return alt?'<span class="fhint">Pauschale '+esc(alt.ort)+': CHF '+chf(alt.chf)+'. Fahrzeit angeben, dann wird sie verrechnet.</span>':'<span class="fhint">Fahrzeit, die verrechnet wird: CHF '+settings().anfahrtProH+' pro Stunde.</span>'}
  var orte=[],seen={},L=anfOrte(),rr=L.filter(function(x){return anfBas(x)===b&&x.rest})[0];L.forEach(function(x){if(anfBas(x)===b&&!x.rest&&x.ort&&!seen[x.ort]){seen[x.ort]=1;orte.push({o:x.ort,c:+x.chf||0})}});
  var cur=v.rest?'__rest':v.ort,aus=!!(s&&s.keine);
  return '<div class="anfbox'+(aus?' aus':'')+'"><div class="anfb-t"><b>Anfahrt</b><span>'+(aus?'keine':'CHF '+chf(v.chf))+'</span></div>'+
    '<div class="anfb-r"><label><span class="lab">Ort</span><select data-anfe="ort">'+orte.map(function(x){return '<option value="'+esc(x.o)+'"'+(cur===x.o?' selected':'')+'>'+esc(x.o)+' · CHF '+chf(x.c)+'</option>'}).join('')+
      (rr?'<option value="__rest"'+(cur==='__rest'?' selected':'')+'>Übrige Orte · CHF '+chf(+rr.chf||0)+'</option>':'')+'</select></label>'+
    '<div class="seg anfbas">'+anfBasen().map(function(x){return '<button type="button" data-act="anfe-basis" data-v="'+esc(x)+'" aria-pressed="'+(x===b)+'">von '+esc(x)+' aus</button>'}).join('')+'</div>'+
    '<label><span class="lab">Preis CHF</span><input data-anfe="chf" type="number" min="0" step="0.05" inputmode="decimal" value="'+esc(String(v.chf))+'"></label>'+
    '<label class="vkchk"><input type="checkbox" data-anfe="keine"'+(aus?' checked':'')+'>Keine Anfahrt</label></div>'+
    '<p class="fhint" style="margin:6px 0 0">'+(s?(s.manuell?'Preis von Hand angepasst.':'Aus der Ortsliste, beim Anlegen festgehalten.'):'Noch nicht festgehalten: Ort, Ausgangsort oder Preis wählen.')+' Admin-Änderungen gelten nur für neue Servicegänge.</p></div>'}
function anfEUpdate(fn){var e=E();if(!e)return;e.zeit=e.zeit||{};var k=kundeOf(auftragOf(e)),s=e.zeit.anf;
  if(!s){var v=anfVorschlag(k)||{ort:(k&&k.ort)||'',chf:0,basis:anfStdBasis(),rest:false};s={ort:v.ort,chf:v.chf,basis:v.basis,rest:v.rest,manuell:false,keine:false}}
  fn(s,k);s.at=Date.now();e.zeit.anf=s;touch(e,{now:true});var m=$('.main'),sc=m?m.scrollTop:0;render();var m2=$('.main');if(m2)m2.scrollTop=sc}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.isConnected||!t.dataset||!t.dataset.anfe||S.view!=='einsatz')return;var f=t.dataset.anfe;
  anfEUpdate(function(s,k){if(f==='ort'){var L=anfOrte().filter(function(x){return anfBas(x)===s.basis});
      if(t.value==='__rest'){var r=L.filter(function(x){return x.rest})[0];s.rest=true;s.ort=(k&&k.ort)||'Übrige Orte';if(r)s.chf=+r.chf||0}
      else{var h=L.filter(function(x){return !x.rest&&x.ort===t.value})[0];s.rest=false;s.ort=t.value;if(h)s.chf=+h.chf||0}s.manuell=false}
    else if(f==='chf'){s.chf=betragGenau(Math.max(0,num(t.value)||0));s.manuell=true}
    else if(f==='keine')s.keine=!!t.checked})});
function anfEBasis(b){anfEUpdate(function(s,k){var v=anfVorschlag(k,b);s.basis=b;if(v){s.ort=v.ort;s.chf=v.chf;s.rest=v.rest}s.manuell=false})}
/* Kostenvoranschlag und Bestellung: Preis aus der Liste, festgehalten */
function kvAnfPauschHTML(h){var pa=h?anfPausch(kundeOf(h)):null;
  return pa?'<div class="note gold" style="margin:12px 0 0">Anfahrt '+(pa.rest?'':'<b>'+esc(pa.ort)+'</b> ')+'(von '+esc(pa.basis)+' aus): Pauschale CHF '+chf(pa.chf)+'. <button type="button" class="btn sm" data-act="kv-anf-pausch">Pauschale übernehmen</button></div>':''}
function kvAnfPausch(){var h=kvHost();if(!h)return;var pa=anfPausch(kundeOf(h));if(!pa)return;h.kv=h.kv||{};var ex=kvAnfahrtPos(h),p=ex||{kind:'anfahrt',edited:true};
  p.text='Anfahrt '+(pa.rest?'':pa.ort+' ')+anfKlammer(pa.basis);p.menge=1;p.einheit='Pauschal';p.preis=pa.chf;p.mw='leist';p.unbekannt=false;if(!ex){p.anfahrtMin=null;kvPos(h).push(p)}
  touch(h);closeDialog();stay();toast('Anfahrt-Pauschale übernommen')}
function anfBestZeile(a){if(!a||auftragArt(a)!=='bestellung'||!(a.bestellung&&a.bestellung.rows&&a.bestellung.rows.length))return [];
  if(einsaetzeOf(a).some(function(e){return e.type!=='WR'&&e.zeit&&(e.zeit.anfahrtMin>0||(e.zeit.anf&&!e.zeit.anf.keine))}))return [];
  var s=a.bestellung.anf;if(!s){var v=anfPausch(kundeOf(a),true);if(!v)return [];s={ort:v.ort,chf:v.chf,basis:v.basis,rest:v.rest,at:Date.now()};a.bestellung.anf=s;setTimeout(function(){try{touch(a)}catch(e){}},0)}
  return s.keine?[]:[{key:'b:anfahrt',grp:'',text:'Anfahrt '+(s.rest?'':s.ort+' ')+anfKlammer(s.basis),det:'',menge:1,einheit:'Pauschal',preis:+s.chf||0,unbekannt:false,mw:'leist'}]}
/* Admin: Preisliste je Ausgangsort */
function anfOrteCardHTML(){var L=anfOrte(),bs=anfBasen(),ab=(S.anfAdm&&bs.indexOf(S.anfAdm)>=0)?S.anfAdm:anfStdBasis(),std=anfFirmBasis(),rows='',rest=null;
  L.forEach(function(x,i){if(anfBas(x)!==ab)return;if(x.rest){rest={x:x,i:i};return}
    rows+='<div class="anfrow"><span class="anfn"><span>'+esc(x.plz||'')+'</span><b>'+esc(x.ort||'')+'</b></span><label class="anfp">CHF <input type="number" step="0.05" min="0" inputmode="decimal" data-anfi="'+i+'" value="'+esc(String(x.chf))+'" aria-label="Pauschale '+esc(x.ort||x.plz)+'"></label><label class="anfb"><input type="checkbox" data-anfb="'+i+'"'+(x.best?' checked':'')+'>Bestellung</label><button type="button" class="chip wegb" data-act="anf-del" data-i="'+i+'" aria-label="Entfernen">'+I.trash+'</button></div>'});
  rows+=rest?'<div class="anfrow rest"><span class="anfn"><b>Übrige Orte</b></span><label class="anfp">CHF <input type="number" step="0.05" min="0" inputmode="decimal" data-anfi="'+rest.i+'" value="'+esc(String(rest.x.chf))+'" aria-label="Pauschale übrige Orte"></label><label class="anfb"><input type="checkbox" data-anfb="'+rest.i+'"'+(rest.x.best?' checked':'')+'>Bestellung</label><span></span></div>':
    '<div class="anfrow rest"><span class="anfn"><b>Übrige Orte</b></span><span class="hint">nach Fahrzeit</span><button type="button" class="btn sm" data-act="anf-rest">Pauschale festlegen</button><span></span></div>';
  return '<div class="card" id="anfOrteCard"><h2>Anfahrt nach Ort</h2><div class="seg anfbas">'+bs.map(function(b){return '<button type="button" data-act="anf-adm" data-v="'+esc(b)+'" aria-pressed="'+(b===ab)+'">von '+esc(b)+' aus'+(b===std?' · Standard':'')+'</button>'}).join('')+'</div>'+
    '<p class="hint" style="margin:8px 0 10px">'+(ab===std?'Standard der Firma (gilt für alle ohne eigenen Standort). ':'<button type="button" class="linkbtn inline" data-act="anf-std" data-v="'+esc(ab)+'">Als Standard festlegen</button>. ')+'Neue Preise gelten nur für neue Servicegänge; bestehende Aufträge bleiben, wie sie sind.</p>'+
    '<div class="anftab">'+rows+'</div>'+
    '<div class="fld" style="margin-top:12px"><label class="lab" for="anfImp">Orte einfügen (von '+esc(ab)+' aus)</label><textarea id="anfImp" rows="3" class="notr" placeholder="8400 Winterthur 65&#10;7000 Chur 85"></textarea><span class="fhint">Eine Zeile pro Ort: Postleitzahl, Ort, Preis.</span></div>'+
    '<div class="actions"><button class="btn primary" data-act="anf-imp">Übernehmen</button></div></div>'}
function anfAdmRefresh(){setTimeout(function(){var c=$('#anfOrteCard');if(c&&c.isConnected)c.outerHTML=anfOrteCardHTML()},0)}
function anfImport(){if(!isAdmin())return;var ta=$('#anfImp');if(!ta)return;var ab=(S.anfAdm&&anfBasen().indexOf(S.anfAdm)>=0)?S.anfAdm:anfStdBasis(),r=anfParse(ta.value);
  if(!r.list.length){toast(r.bad.length?'Nicht erkannt: '+r.bad.slice(0,3).join(' / '):'Bitte Orte eintragen.');return}
  var L=anfOrte().slice();r.list.forEach(function(n){n.basis=ab;var i=-1;L.forEach(function(x,j){if(anfBas(x)!==ab||x.rest)return;if((n.plz&&x.plz===n.plz)||(!n.plz&&String(x.ort||'').toLowerCase()===String(n.ort||'').toLowerCase()))i=j});if(i>=0){if(!n.best&&L[i].best)n.best=true;L[i]=n}else L.push(n)});
  anfSave(L);try{audit('Anfahrt (von '+ab+' aus): '+r.list.length+' Orte übernommen')}catch(e){}toast(r.list.length+(r.list.length===1?' Ort':' Orte')+' übernommen'+(r.bad.length?'. Nicht erkannt: '+r.bad.slice(0,3).join(' / '):''))}
function anfAdmAct(act,b){if(!isAdmin())return;
  if(act==='anf-adm'){S.anfAdm=b.dataset.v;anfAdmRefresh();return}
  if(act==='anf-std'){var ss=settings();ss.anfBasis=b.dataset.v;saveSettings(ss);try{audit('Anfahrt: Standard von '+b.dataset.v+' aus')}catch(e){}anfAdmRefresh();return}
  if(act==='anf-rest'){var ab=(S.anfAdm&&anfBasen().indexOf(S.anfAdm)>=0)?S.anfAdm:anfStdBasis(),L=anfOrte().slice();L.push({rest:true,ort:'Übrige Orte',chf:0,basis:ab});anfSave(L);return}}
/* ---------- Vorbereitung (v111): Komponenten pro Auftrag, Bestellprozess, Lager, Drucken ----------
   Grundlage: a.geraete (Gerätekarte). Je Komponente: artnr, sn, farbe, lagerplatz, bem (Standort/Bemerkung),
   st: offen (zu bestellen) → bestellt (kommtAm) → eingetroffen (eingetroffenAm) → bereit → uebergeben (uebernommen, uebergebenAm),
   garReg/garRegAm, abLager. Ohne st (ältere Einträge) erscheint eine Komponente nicht in Bestellliste und Meldungen. */
var VG_ST=[['offen','Zu bestellen'],['bestellt','Bestellt'],['eingetroffen','Eingetroffen'],['bereit','Bereit'],['uebergeben','Übergeben']];
var VG_LAB={};VG_ST.forEach(function(x){VG_LAB[x[0]]=x[1]});
ASEC.splice(3,0,['vorb','Geräte']);   /* ab 1.29: heisst wie die Liste; «Vorbereitung» gibt es nur noch im Servicegang */
function vgList(a){return (a&&Array.isArray(a.geraete))?a.geraete:[]}
function vgKatArt(g){if(!g||!g.katId)return '';try{var k=katalog().filter(function(x){return x.id===g.katId})[0];return k?String(k.artnr||k.artikelnr||k.nr||''):''}catch(e){return ''}}
function vgArt(g){return String(g.artnr||vgKatArt(g)||'').trim()}
function vgFertig(g){return g.st==='bereit'||g.st==='uebergeben'}
function vgOffen(a){return vgList(a).filter(function(g){return g.st&&!vgFertig(g)})}
function vgTermin(a){var e=nextTermin(a);return e&&e.termin&&e.termin.datum?{datum:e.termin.datum,zeit:e.termin.zeit||'',lab:terminLabel(e),art:egBez(e)}:null}
function vgTageBis(iso){var t=new Date(todayISO()+'T12:00:00'),d=new Date(iso+'T12:00:00');return Math.round((d-t)/86400000)}
function lagerZahl(art){var r=lagerRec(),v=art&&r&&r.items?r.items['a:'+art]:null;return typeof v==='number'?v:null}
function lagerBuchen(art,delta,grund){if(!art)return;var r=lagerRec();if(!r){r={id:'lager',kind:'lager',createdAt:Date.now(),items:{}};Store.cases.set('lager',r)}r.items=r.items||{};
  var k='a:'+art,v=typeof r.items[k]==='number'?r.items[k]:0;r.items[k]=Math.max(0,v+delta);touch(r,{now:true});try{audit('Lager '+art+': '+(delta>0?'+':'')+delta+' → '+r.items[k]+(grund?' ('+grund+')':''))}catch(e){}return r.items[k]}
/* Ersatzteile beim Abschluss des Servicegangs abbuchen (einmal je Zeile) */
function lagerAbbuchen(e){if(!e||!Array.isArray(e.rows))return;var n=0;e.rows.forEach(function(r){var art=String(r.artnr||'').trim();if(!art||r.lagerAb||lagerZahl(art)==null)return;
  var m=Math.max(1,Math.round(num(r.menge||'1')||1)),vor=lagerZahl(art),nach=lagerBuchen(art,-m,'verbaut in '+egBez(e));r.lagerAb=Dev.id();if(r.zid&&vor!=null&&nach!=null&&vor>nach)lgMerk(e.id,r.zid,art,vor-nach);n++});if(n)touch(e)}
function vorbHTML(a){var L=vgList(a),t=vgTermin(a),cnt={},admin=isAdmin();VG_ST.forEach(function(x){cnt[x[0]]=0});L.forEach(function(g){if(g.st)cnt[g.st]++});
  var h='<div class="card"><h2>Geräte <span class="cnt">'+L.length+'</span></h2>'+
    '<p style="margin:0 0 10px">'+(t?'Nächster Termin: <b>'+esc(t.lab)+'</b> · '+esc(t.art):'Kein offener Termin.')+'</p>'+
    '<div class="vgsum">'+VG_ST.map(function(x){return '<span class="vgpill st-'+x[0]+'">'+x[1]+' <b>'+cnt[x[0]]+'</b></span>'}).join('')+'</div>'+
    '<div class="actions" style="margin-top:12px"><button type="button" class="btn primary" data-act="vg-liste"'+(L.length?'':' disabled')+'>'+I.pdf+'Lagerliste drucken</button><button type="button" class="btn" data-act="vg-etik"'+(L.length?'':' disabled')+'>'+I.pdf+'Etiketten drucken</button>'+
    '<button type="button" class="btn" data-act="g-kat">'+I.table+'Aus Katalog</button><button type="button" class="btn" data-act="g-frei">'+I.plus+'Frei erfassen</button></div></div>';
  L.forEach(function(g,i){var art=vgArt(g),lz=lagerZahl(art),st=g.st||'';
    h+='<div class="card vgcard st-'+(st||'keiner')+'"><div class="vghd"><b>'+(i+1)+'. '+esc(g.name||'Gerät')+'</b><button type="button" class="chip wegb" data-act="g-del" data-i="'+i+'" aria-label="Entfernen">'+I.trash+'</button></div>'+
      '<div class="seg vgst">'+VG_ST.map(function(x){return '<button type="button" data-act="vg-st" data-i="'+i+'" data-v="'+x[0]+'" aria-pressed="'+(st===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
      '<div class="grid vggrid">'+(g.frei||!g.name?'<label class="fld"><span class="lab">Gerät / Modell</span><input data-vg="'+i+'" data-f="name" value="'+esc(g.name||'')+'"></label>':'')+
      '<label class="fld"><span class="lab">Artikel-Nr.</span><input data-vg="'+i+'" data-f="artnr" value="'+esc(art)+'" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Seriennummer</span><input data-vg="'+i+'" data-f="sn" value="'+esc(g.sn||'')+'" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Farbe</span><input data-vg="'+i+'" data-f="farbe" value="'+esc(g.farbe||'')+'"></label>'+
      '<label class="fld"><span class="lab">Kommt am</span><input data-vg="'+i+'" data-f="kommtAm" type="date" value="'+esc(g.kommtAm||'')+'"></label>'+
      '<label class="fld"><span class="lab">Eingetroffen am</span><input data-vg="'+i+'" data-f="eingetroffenAm" type="date" value="'+esc(g.eingetroffenAm||'')+'"></label>'+
      '<label class="fld"><span class="lab">Lagerplatz</span><input data-vg="'+i+'" data-f="lagerplatz" value="'+esc(g.lagerplatz||'')+'" placeholder="z. B. Regal B3"></label>'+
      '<label class="fld wide"><span class="lab">Standort beim Kunden / Bemerkung</span><input data-vg="'+i+'" data-f="bem" value="'+esc(g.bem||'')+'"></label>'+
      '<label class="fld"><span class="lab">Übernommen von</span><input data-vg="'+i+'" data-f="uebernommen" value="'+esc(g.uebernommen||'')+'" placeholder="Kürzel"></label></div>'+
      '<label class="vkchk"><input type="checkbox" data-vg="'+i+'" data-f="garReg"'+(g.garReg?' checked':'')+'>Garantie registriert'+(g.garRegAm?' <span class="hint">('+esc(fmtDate(g.garRegAm))+')</span>':'')+'</label>'+
      (art?'<div class="vglager">'+(lz!=null?'An Lager (Art.-Nr. '+esc(art)+'): <b>'+lz+'</b>':'Kein Lagerbestand für Art.-Nr. '+esc(art))+
        (g.abLager?' · ab Lager genommen <button type="button" class="linkbtn inline" data-act="vg-lager" data-i="'+i+'" data-v="zurueck">Zurück ins Lager</button>':(lz>0&&!vgFertig(g)&&st!=='eingetroffen'?' <button type="button" class="btn sm" data-act="vg-lager" data-i="'+i+'" data-v="ab">Ab Lager nehmen</button>':''))+
        (admin?' <label class="vglz">Bestand <input type="number" min="0" step="1" inputmode="numeric" data-vglager="'+esc(art)+'" value="'+(lz==null?'':lz)+'" placeholder="–"></label>':'')+'</div>':'')+'</div>'});
  if(!L.length)h+='<div class="card"><p class="emptyline">Noch keine Geräte. Aus dem Katalog oder frei erfassen.</p></div>';
  return h}
function vgRefresh(){var m=$('.main'),sc=m?m.scrollTop:0;render();var m2=$('.main');if(m2)m2.scrollTop=sc}
function vgSetSt(a,g,v){g.st=v;var who=(Auth.user&&Auth.user.name)||'';
  if(v==='eingetroffen'&&!g.eingetroffenAm)g.eingetroffenAm=todayISO();
  if(v==='uebergeben'){if(!g.uebernommen)g.uebernommen=who.split(/\s+/).map(function(w){return w.charAt(0)}).join('').toUpperCase();if(!g.uebergebenAm)g.uebergebenAm=todayISO()}
  touch(a,{now:true});try{audit('Gerät '+(g.name||'')+': '+VG_LAB[v]+' · '+(a.nr||''))}catch(e){}}
function vgAct(act,b){
  if(act==='vg-open'){var o=rec(b.dataset.id);if(o){closeDialog();go('auftrag',{id:o.id,asec:'vorb'})}return}
  if(act==='vgl-st'){var a2=rec(b.dataset.aid),g2=a2&&vgList(a2).filter(function(x){return x.id===b.dataset.gid})[0];if(g2){vgSetSt(a2,g2,b.dataset.v);var c=$('#vgBest');if(c&&c.isConnected)c.outerHTML=vgBestelllisteHTML();else render()}return}
  if(act==='vgl-pdf'){vgBestellPdf();return}
  var a=A();if(!a)return;var L=vgList(a),g=L[+b.dataset.i];
  if(act==='vg-st'&&g){vgSetSt(a,g,b.dataset.v);vgRefresh();return}
  if(act==='vg-lager'&&g){var art=vgArt(g);if(!art)return;
    if(b.dataset.v==='ab'){if(!(lagerZahl(art)>0)){toast('Kein Bestand an Lager.');return}lagerBuchen(art,-1,'genommen für '+(a.nr||kShort(kundeOf(a))));g.abLager=true;g.artnr=art;vgSetSt(a,g,'eingetroffen');toast('Ab Lager genommen.')}
    else{lagerBuchen(art,1,'zurück von '+(a.nr||kShort(kundeOf(a))));g.abLager=false;g.st='offen';g.eingetroffenAm='';touch(a,{now:true});toast('Zurück ins Lager gebucht.')}
    vgRefresh();return}
  if(act==='vg-liste'){vgListePdf(a);return}
  if(act==='vg-etik'){vgEtikPdf(a);return}}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.isConnected||!t.dataset)return;
  if(t.dataset.vglager!=null&&isAdmin()){var v=String(t.value||'').trim(),art=t.dataset.vglager,r=lagerRec();if(!r){r={id:'lager',kind:'lager',createdAt:Date.now(),items:{}};Store.cases.set('lager',r)}r.items=r.items||{};
    if(v==='')delete r.items['a:'+art];else r.items['a:'+art]=Math.max(0,Math.round(+v));lgNeu(r,'a:'+art);touch(r,{now:true});try{audit('Lagerbestand '+art+': '+(v===''?'nicht geführt':r.items['a:'+art]))}catch(e){}setTimeout(vgRefresh,0);return}
  if(t.dataset.vglk){var p=t.dataset.vglk.split('|'),a3=rec(p[0]),g3=a3&&vgList(a3).filter(function(x){return x.id===p[1]})[0];if(g3){g3.kommtAm=t.value;touch(a3,{now:true})}return}
  if(t.dataset.vg==null||S.view!=='auftrag'||S.asec!=='vorb')return;var a=A(),g=a&&vgList(a)[+t.dataset.vg];if(!g)return;var f=t.dataset.f;
  if(f==='garReg'){g.garReg=!!t.checked;g.garRegAm=t.checked?todayISO():null}else g[f]=String(t.value||'').trim();
  if(f==='kommtAm'&&g.kommtAm&&(!g.st||g.st==='offen'))g.st='bestellt';
  if(f==='eingetroffenAm'&&g.eingetroffenAm&&(!g.st||g.st==='offen'||g.st==='bestellt'))g.st='eingetroffen';
  touch(a,{now:true});if(f==='name'||f==='sn'||f==='bem'){try{syncGeraete(a)}catch(e){}}setTimeout(vgRefresh,0)});
var asecInfoBasis=asecInfo;asecInfo=function(a,s){if(s==='vorb'){var n=vgOffen(a).length;return n?'<i class="tb on">'+n+'</i>':''}return asecInfoBasis(a,s)};
/* Bestellliste über alle Aufträge (Admin) */
function vgAlle(){var out=[];recs('auftrag').forEach(function(a){if(a.deleted)return;vgList(a).forEach(function(g){if(g.st)out.push({a:a,g:g})})});return out}
function vgOffenCount(){return vgAlle().filter(function(x){return x.g.st==='offen'||(x.g.st==='bestellt'&&x.g.kommtAm&&x.g.kommtAm<todayISO())}).length}
function vgBestelllisteHTML(){var all=vgAlle(),h=todayISO();function grp(st,titel,leer){var L=all.filter(function(x){return x.g.st===st});L.sort(function(p,q){return String(p.g.kommtAm||'9').localeCompare(String(q.g.kommtAm||'9'))});
    return '<h3 class="sub3">'+titel+' <span class="cnt">'+L.length+'</span></h3>'+(L.length?L.map(function(x){var k=kundeOf(x.a)||{},t=vgTermin(x.a),art=vgArt(x.g),spaet=st==='bestellt'&&x.g.kommtAm&&x.g.kommtAm<h;
      return '<div class="vglrow'+(spaet?' spaet':'')+'"><div class="vglt"><b>'+esc(x.g.name||'Gerät')+'</b><span>'+(art?'Art.-Nr. '+esc(art)+' · ':'')+esc(kShort(k))+(x.a.nr?' · '+esc(x.a.nr):'')+(t?' · Termin '+esc(fmtDate(t.datum)):'')+'</span></div>'+
        (st==='bestellt'?'<label class="vglk">Kommt am <input type="date" data-vglk="'+esc(x.a.id)+'|'+esc(x.g.id)+'" value="'+esc(x.g.kommtAm||'')+'"></label>':'')+
        '<div class="vgla">'+(st==='offen'?'<button type="button" class="btn sm" data-act="vgl-st" data-aid="'+esc(x.a.id)+'" data-gid="'+esc(x.g.id)+'" data-v="bestellt">Bestellt</button>':'')+
        (st!=='eingetroffen'?'<button type="button" class="btn sm" data-act="vgl-st" data-aid="'+esc(x.a.id)+'" data-gid="'+esc(x.g.id)+'" data-v="eingetroffen">Eingetroffen</button>':'<button type="button" class="btn sm" data-act="vgl-st" data-aid="'+esc(x.a.id)+'" data-gid="'+esc(x.g.id)+'" data-v="bereit">Bereit</button>')+
        '<button type="button" class="linkbtn inline" data-act="vg-open" data-id="'+esc(x.a.id)+'">Auftrag</button></div></div>'}).join(''):'<p class="emptyline">'+leer+'</p>')}
  var G=[grp('offen','Zu bestellen',''),grp('bestellt','Bestellt',''),grp('eingetroffen','Eingetroffen, noch nicht bereit','')].filter(function(x){return x.indexOf('class="emptyline"')<0});
  return '<div class="card" id="vgBest"><h2>Bestellliste</h2>'+(G.length?'<div class="actions" style="margin:0 0 6px"><button type="button" class="btn" data-act="vgl-pdf">'+I.pdf+'Bestellliste drucken</button></div>'+G.join(''):'<p class="emptyline" style="margin:0">Nichts zu bestellen.</p>')+'</div>'}
ADM_NOTIF.push(function(){var o=[],h=todayISO();recs('auftrag').forEach(function(a){if(a.deleted)return;var off=vgOffen(a),L=vgList(a).filter(function(g){return g.st});if(!L.length)return;var k=kundeOf(a)||{},t=vgTermin(a);
  if(t&&off.length){var d=vgTageBis(t.datum);if(d>=0&&d<=2)o.push({lvl:d===0?'rot':'gelb',t:'Termin '+fmtDate(t.datum)+' '+kShort(k)+': '+off.length+' von '+L.length+' Geräte noch nicht bereit',act:'vg-open',d:{id:a.id},btn:'Geräte'})}
  L.forEach(function(g){if(g.st==='bestellt'&&g.kommtAm&&g.kommtAm<h)o.push({lvl:'gelb',t:(g.name||'Gerät')+' für '+kShort(k)+': sollte am '+fmtDate(g.kommtAm)+' eingetroffen sein',act:'vg-open',d:{id:a.id},btn:'Geräte'})})});
  var z=vgAlle().filter(function(x){return x.g.st==='offen'}).length;if(z)o.push({lvl:'info',t:z+(z===1?' Gerät':' Geräte')+' zu bestellen',act:'adm-tile',d:{t:'bestellliste'},btn:'Bestellliste'});return o});
/* Linked orders: nicht separat „bereit zur Rechnung“ */
var dashDataBasis=dashData;dashData=function(){var d=dashDataBasis.apply(this,arguments);if(d&&Array.isArray(d.rech))d.rech=d.rech.filter(function(a){var g=a.inGesamt&&rec(a.inGesamt);return !(g&&!g.deleted)});return d};
/* ---------- PDF aus der App: Lagerliste, Etiketten, Bestellliste ---------- */
async function vgDoc(){var d=await PDFLib.PDFDocument.create(),f={r:await d.embedFont(PDFLib.StandardFonts.Helvetica),b:await d.embedFont(PDFLib.StandardFonts.HelveticaBold),m:await d.embedFont(docBrauchtTTF()?PDFLib.StandardFonts.HelveticaBold:PDFLib.StandardFonts.CourierBold)};
  var C={ink:PDFLib.rgb(.106,.145,.2),grey:PDFLib.rgb(.36,.4,.45),line:PDFLib.rgb(.72,.75,.78),band:PDFLib.rgb(.055,.373,.412),soft:PDFLib.rgb(.93,.95,.97),gold:PDFLib.rgb(.85,.59,.17),white:PDFLib.rgb(1,1,1)},cl=pdfCleaner(f.r);
  function T(p,s,x,y,sz,font,col,maxw){s=cl(String(s==null?'':s));font=font||f.r;if(maxw)while(sz>(PDF_UI?4:5.5)&&font.widthOfTextAtSize(s,sz)>maxw)sz-=.3;p.drawText(s,{x:x,y:y,size:sz,font:font,color:col||C.ink})}
  function TR(p,s,x,y,sz,font,col){s=cl(String(s||''));font=font||f.r;p.drawText(s,{x:x-font.widthOfTextAtSize(s,sz),y:y,size:sz,font:font,color:col||C.ink})}
  function box(p,x,y,on){p.drawRectangle({x:x,y:y,width:9,height:9,borderColor:C.ink,borderWidth:.8});if(on){p.drawLine({start:{x:x+1.8,y:y+4.5},end:{x:x+3.8,y:y+2},thickness:1.1,color:C.ink});p.drawLine({start:{x:x+3.8,y:y+2},end:{x:x+7.6,y:y+7.6},thickness:1.1,color:C.ink})}}
  return {d:d,f:f,C:C,T:T,TR:TR,box:box,K:function(p,s,x,y,sz,font,col,w){inZwei(p,font,cl(s),x,y,sz,w,col)}}}
function vgKopf(o,p,W,H,titel,a){var st=settings();p.drawRectangle({x:0,y:H-52,width:W,height:52,color:o.C.band});o.T(p,titel,36,H-33,15,o.f.b,o.C.white);
  o.TR(p,roh([st.firma,st.kOrt].filter(Boolean).join(' · ')),W-36,H-24,8.5,o.f.r,o.C.white);o.TR(p,a?inZ('Auftrag',': ',roh(a.nr||'–'),'   ','Gedruckt:',' ',fmtDate(todayISO())):inZ('Gedruckt:',' ',fmtDate(todayISO())),W-36,H-38,8.5,o.f.r,o.C.white)}
function vgDatum(g){var f=PDF_UI;return g.eingetroffenAm?inZ(f?'Eingetroffen':'da',' ',fmtDate(g.eingetroffenAm).slice(0,6)):(g.kommtAm?inZ(f?'Kommt am':'kommt',' ',fmtDate(g.kommtAm).slice(0,6)):'')}
async function vgListePdf(a){try{var o=await vgDoc(),W=841.89,H=595.28,k=kundeOf(a)||{},L=vgList(a),p=o.d.addPage([W,H]),y,pg=1;vgKopf(o,p,W,H,'Lager- und Bereitstellungsliste',a);
  y=H-74;o.T(p,'KUNDE',36,y,7.5,o.f.b,o.C.grey);o.T(p,roh(kName(k)||'–'),36,y-15,12,o.f.b);o.T(p,roh([k.strasse,((k.plz||'')+' '+(k.ort||'')).trim()].filter(Boolean).join(', ')),36,y-29,9.5);o.T(p,roh([k.mobil||k.festnetz,k.email].filter(Boolean).join('  ·  ')),36,y-42,9.5);
  o.T(p,'TERMINE',390,y,7.5,o.f.b,o.C.grey);var es=einsaetzeOf(a).filter(function(e){return e.status!=='erledigt'&&e.termin&&e.termin.datum}).sort(function(p1,q){return terminTs(p1)-terminTs(q)}).slice(0,4);
  es.forEach(function(e,i){o.T(p,terminLabel(e)+' · '+egBez(e),390,y-15-i*13,9.2,i?o.f.r:o.f.b,o.C.ink,410)});if(!es.length)o.T(p,'Kein offener Termin',390,y-15,9.2,o.f.r,o.C.grey);
  y-=70;var cols=[['Nr.',24],['Gerät',150],['Art.-Nr.',70],['Seriennummer',90],['Farbe',62],['Kommt / Da',62],['Gar.',30],['Lagerplatz',66],['Bereit',34],['Übernommen',62],['Standort / Bemerkung',W-72-650]];
  function kopf(){p.drawRectangle({x:36,y:y-16,width:W-72,height:16,color:o.C.soft});var x=36;cols.forEach(function(c){o.K(p,PDF_UI&&c[0]==='Übernommen'?'Übernommen durch':c[0]==='Nr.'&&inT('Nr.').length>4?'#':c[0],x+4,y-11.5,7.4,o.f.b,o.C.grey,c[1]-6);x+=c[1]});y-=16}
  o.T(p,'Geräte',36,y,10.5,o.f.b,null,80);o.T(p,'Haken setzen, sobald erledigt.',120,y,8.5,o.f.r,o.C.grey);y-=8;kopf();
  L.forEach(function(g,i){if(y<92){o.T(p,'Fortsetzung auf der nächsten Seite',36,40,8,o.f.r,o.C.grey);p=o.d.addPage([W,H]);pg++;vgKopf(o,p,W,H,'Lager- und Bereitstellungsliste (Fortsetzung)',a);y=H-74;kopf()}
    var x=36,rh=22,vals=[String(i+1),roh(g.name||''),roh(vgArt(g)),roh(g.sn||''),roh(g.farbe||''),vgDatum(g),null,roh(g.lagerplatz||''),null,roh(g.uebernommen||''),roh(g.bem||'')];
    cols.forEach(function(c,j){var v=vals[j];if(j===6)o.box(p,x+(c[1]-9)/2,y-15,!!g.garReg);else if(j===8)o.box(p,x+(c[1]-9)/2,y-15,vgFertig(g));
      else if(v)o.T(p,v,x+4,y-14,j===1?9.4:8.8,j===1?o.f.b:(j===3?o.f.m:o.f.r),o.C.ink,c[1]-7);
      else if(j===7||j===9)p.drawLine({start:{x:x+4,y:y-16},end:{x:x+c[1]-6,y:y-16},thickness:.5,color:o.C.line});x+=c[1]});
    p.drawLine({start:{x:36,y:y-rh},end:{x:W-36,y:y-rh},thickness:.5,color:o.C.line});y-=rh});
  var cnt={};VG_ST.forEach(function(s){cnt[s[0]]=0});L.forEach(function(g){if(g.st)cnt[g.st]++});
  o.T(p,inZ.apply(null,[].concat.apply(['Total',': ',L.length+' Geräte'],VG_ST.map(function(s){return [' · ',s[1],' '+cnt[s[0]]]}))),36,y-14,8.5,o.f.r,o.C.grey,W-72);
  y-=40;p.drawRectangle({x:W-330,y:y-30,width:294,height:38,color:o.C.soft});o.T(p,'Kontrolle vor dem Termin',W-320,y-6,10,o.f.b);o.box(p,W-320,y-22,L.length>0&&L.every(vgFertig));o.T(p,inZ('Alle Geräte bereit','      ','Datum',' __________   ','Visum',' ______'),W-306,y-21,9,null,null,264);
  var by=await o.d.save();await saveFile(fnJoin(auftragKey(a),'LL',fnD())+'.pdf',by,'application/pdf');try{audit('Lagerliste gedruckt · '+(a.nr||''))}catch(e){}return by}catch(e){console.error(e);toast('Lagerliste konnte nicht erstellt werden.')}}
async function vgEtikPdf(a){try{var o=await vgDoc(),W=595.28,H=841.89,k=kundeOf(a)||{},L=vgList(a).filter(function(g){return g.st!=='uebergeben'}),n=L.length,pages=Math.ceil(n/4),sw=W/2,sh=H/2,p=null,t=vgTermin(a);
  if(!n){toast('Keine Geräte zum Drucken.');return}
  var nm=String(k.firma||k.nachname||kShort(k)||'').toUpperCase(),sub=[k.vorname,(k.plz||'')+' '+(k.ort||'')].filter(function(x){return String(x).trim()}).join(' · ');
  function schnitt(pg){p.drawLine({start:{x:sw,y:0},end:{x:sw,y:H},thickness:.6,color:o.C.grey,dashArray:[4,3]});p.drawLine({start:{x:0,y:sh},end:{x:W,y:sh},thickness:.6,color:o.C.grey,dashArray:[4,3]});o.T(p,inZ('Seite '+pg+' von '+pages,' · ','entlang der gestrichelten Linien schneiden'),22,8,6.5,o.f.r,o.C.grey)}
  L.forEach(function(g,i){if(i%4===0){if(p)schnitt(i/4);p=o.d.addPage([W,H])}
    var kk=i%4,cx=(kk%2)*sw,cy=H-(Math.floor(kk/2)+1)*sh,x0=cx+20,x1=cx+sw-20,top=cy+sh-20,y;
    p.drawRectangle({x:x0,y:top-34,width:x1-x0,height:34,color:o.C.band});o.T(p,inZ(roh(firmaKopf()),' · ','GERÄT'),x0+8,top-13,8,o.f.b,o.C.white,x1-x0-60);o.T(p,inZ('Auftrag',' ',roh(a.nr||'–')),x0+8,top-26,8,o.f.r,o.C.white);o.TR(p,(i+1)+' / '+n,x1-8,top-24,12,o.f.b,o.C.white);
    y=top-62;o.T(p,roh(nm),x0,y,24,o.f.b,o.C.ink,x1-x0-62);o.T(p,roh(sub),x0,y-15,9.5,o.f.r,o.C.grey,x1-x0-62);
    try{var q=qrcode(0,'M');q.addData('SERVICEMAPPE|'+(a.nr||a.id)+'|'+(g.name||'')+'|'+(g.sn||'')+'|'+(i+1)+'/'+n);q.make();var mc=q.getModuleCount(),cs=52/mc,qx=x1-52,qy=y-24;
      for(var r=0;r<mc;r++)for(var c=0;c<mc;c++)if(q.isDark(r,c))p.drawRectangle({x:qx+c*cs,y:qy+(mc-1-r)*cs,width:cs+.05,height:cs+.05,color:o.C.ink})}catch(e){}
    y-=40;p.drawRectangle({x:x0,y:y-4,width:4,height:22,color:o.C.gold});o.T(p,'TERMIN',x0+10,y+10,7.5,o.f.b);o.T(p,t?t.lab:'noch offen',x0+10,y-2,10,o.f.b,o.C.ink,x1-x0-14);
    y-=26;p.drawLine({start:{x:x0,y:y+10},end:{x:x1,y:y+10},thickness:.5,color:o.C.line});o.T(p,'GERÄT',x0,y-2,7.5,o.f.b,o.C.grey);o.T(p,g.name?roh(g.name):'Gerät',x0,y-20,16,o.f.b,o.C.ink,x1-x0);
    o.T(p,inZ(vgArt(g)?'Art.-Nr.':'',vgArt(g)?roh(' '+vgArt(g)+(g.farbe?'   ':'')):'',g.farbe?'Farbe':'',g.farbe?roh(': '+g.farbe):''),x0,y-34,9.5,o.f.r,o.C.ink,x1-x0);
    y-=56;o.T(p,'SERIENNUMMER',x0,y,7.5,o.f.b,o.C.grey);o.T(p,roh(g.sn||'________________'),x0,y-20,17,o.f.m,o.C.ink,x1-x0);
    y-=44;p.drawRectangle({x:x0,y:y-58,width:x1-x0,height:62,color:o.C.soft});
    var bh=(x1-x0)/2-6;o.T(p,g.eingetroffenAm?inZ('Eingetroffen',': ',fmtDate(g.eingetroffenAm)):inZ('Kommt am',': ',g.kommtAm?fmtDate(g.kommtAm):'__________'),x0+8,y-12,9,null,null,bh);
    o.T(p,inZ('Lagerplatz',': ',roh(g.lagerplatz||'__________')),x0+8,y-29,9,null,null,bh);var bx=x0+(x1-x0)/2+8;o.box(p,bx,y-15,!!g.garReg);o.T(p,'Garantie registriert',bx+14,y-13,9,null,null,bh-20);o.box(p,bx,y-32,vgFertig(g));o.T(p,'Bereitgestellt',bx+14,y-30,9,null,null,bh-20);
    o.T(p,inZ(PDF_UI?'Übernommen durch':'Übernommen von',': ',roh(g.uebernommen||'_______________')),x0+8,y-48,9);
    y-=76;o.T(p,'STANDORT BEIM KUNDEN',x0,y,7.5,o.f.b,o.C.grey);o.T(p,roh(g.bem||''),x0,y-14,10,o.f.r,o.C.ink,x1-x0);
    y-=32;o.T(p,'NOTIZEN',x0,y,7.5,o.f.b,o.C.grey);for(var j=0;j<3;j++)p.drawLine({start:{x:x0,y:y-16-j*17},end:{x:x1,y:y-16-j*17},thickness:.5,color:o.C.line})});
  schnitt(pages);var by=await o.d.save();await saveFile(fnJoin(auftragKey(a),'ET',fnD())+'.pdf',by,'application/pdf');try{audit('Etiketten gedruckt · '+(a.nr||''))}catch(e){}return by}catch(e){console.error(e);toast('Etiketten konnten nicht erstellt werden.')}}
async function vgBestellPdf(){try{var o=await vgDoc(),W=595.28,H=841.89,p=o.d.addPage([W,H]),all=vgAlle(),y=H-76;vgKopf(o,p,W,H,'Bestellliste',null);
  [['offen','Zu bestellen'],['bestellt','Bestellt'],['eingetroffen','Eingetroffen, noch nicht bereit']].forEach(function(gr){var L=all.filter(function(x){return x.g.st===gr[0]});
    if(y<120){p=o.d.addPage([W,H]);vgKopf(o,p,W,H,'Bestellliste (Fortsetzung)',null);y=H-76}
    o.T(p,inZ(gr[1],' ('+L.length+')'),36,y,11,o.f.b);y-=8;p.drawRectangle({x:36,y:y-15,width:W-72,height:15,color:o.C.soft});
    [['Art.-Nr.',36],['Gerät',120],['Kunde / Auftrag',300],[gr[0]==='bestellt'?'Kommt am':'Termin',470]].forEach(function(c){o.T(p,c[0],c[1]+4,y-11,7.4,o.f.b,o.C.grey,c[1]===36?80:c[1]===470?84:160)});y-=15;
    L.forEach(function(x){if(y<60){p=o.d.addPage([W,H]);vgKopf(o,p,W,H,'Bestellliste (Fortsetzung)',null);y=H-76}var k=kundeOf(x.a)||{},t=vgTermin(x.a);
      o.T(p,roh(vgArt(x.g)),40,y-13,8.6,o.f.m,o.C.ink,78);o.T(p,roh(x.g.name||''),124,y-13,9,o.f.b,o.C.ink,170);o.T(p,roh(kShort(k)+(x.a.nr?' · '+x.a.nr:'')),304,y-13,8.8,o.f.r,o.C.ink,160);
      o.T(p,gr[0]==='bestellt'?(x.g.kommtAm?fmtDate(x.g.kommtAm):'–'):(t?fmtDate(t.datum):'–'),474,y-13,8.8);p.drawLine({start:{x:36,y:y-19},end:{x:W-36,y:y-19},thickness:.5,color:o.C.line});y-=19});
    if(!L.length){o.T(p,'–',40,y-13,9,o.f.r,o.C.grey);y-=19}y-=20});
  var by=await o.d.save();await saveFile(fnJoin('BES',fnD())+'.pdf',by,'application/pdf');return by}catch(e){console.error(e);toast('Bestellliste konnte nicht erstellt werden.')}}

/* ---------- ab 1.30 (Etappe 2): Abrechnung pro Auftrag, Statusbalken, Abrechnung als eigene Seite, Servicegang ohne Preise ----------
   a.abr = {art:'rechnung'|'garantie'|'kulanz', garverl, kva, g:{kauf,beleg,fall}, k:{grund,von}, at, by}.
   Bis 1.29 wurde die Abrechnung in jedem Servicegang angekreuzt (e.f.abrechnung_*). Ältere Aufträge werden von dort gelesen;
   neue Angaben werden in die offenen Servicegänge gespiegelt, damit Formulare und ältere Geräte dasselbe zeigen. */
var ABR_ART={rechnung:'Rechnung',garantie:'Garantie',kulanz:'Kulanz'};
var GARVERL_TIP='Garantieverlängerung: Bieten Hersteller an, wenn das Produkt während der normalen Garantie registriert wird. Die App rechnet dann mit 5 Jahren ab Kauf.';
var SG_OHNE=['vorbereitung','kosten','uebersicht'];   /* im Servicegang ausgeblendet: Ansatz und Preise setzt das Büro (Kosten-Modus), Auftragsinfos stehen im Menü ⋯ */
var ABR_TABS=[['arbeit','Aufwand'],['kv','Kostenvoranschlag','KV'],['rech','Rechnung']];
var STATUS_TIP={laufend:'Ein Servicegang ist in Arbeit.',geplant:'Ein Termin ist geplant.',offen:'Der Auftrag ist offen. Im Moment läuft nichts.',anfrage:'Noch unklar, was zu tun ist.',abgeschlossen:'Die Arbeit ist fertig. Jetzt die Rechnung erstellen und verschicken.',verrechnet:'Die Rechnung ist verschickt, die Zahlung ist noch offen.',bezahlt:'Die Rechnung ist bezahlt. Der Auftrag ist erledigt.'};
function istService(a){if(!a)return false;if(einsaetzeOf(a).length)return true;return a.art!=='bestellung'&&a.art!=='verkauf'}
function istAbrTab(s){return s==='arbeit'||s==='kv'||s==='rech'}
function abrTabsFor(a){var vk=!!a&&a.art==='verkauf'&&!einsaetzeOf(a).length;return ABR_TABS.filter(function(x){return x[0]==='arbeit'?istService(a):(x[0]==='kv'?!vk:true)})}
function abrOf(a){
  var b=a&&a.abr;
  if(b&&ABR_ART[b.art])return {art:b.art,garverl:b.art==='garantie'&&!!b.garverl,kva:b.art==='rechnung'&&!!b.kva,g:b.g||{},k:b.k||{},set:true};
  var es=a&&a.kind==='auftrag'?einsaetzeOf(a):[];function f(k){return es.some(function(e){return !!e.f&&e.f[k]===true})}
  var art=(f('abrechnung_garantie')||f('abrechnung_garverl'))?'garantie':(f('abrechnung_kulanz')?'kulanz':'rechnung');
  return {art:art,garverl:art==='garantie'&&f('abrechnung_garverl'),kva:art==='rechnung'&&f('abrechnung_kva'),g:{},k:{},set:false};
}
function abrFix(a){if(!a.abr||!ABR_ART[a.abr.art]){var o=abrOf(a);a.abr={art:o.art,garverl:o.garverl,kva:o.kva,g:{},k:{}}}if(!a.abr.g)a.abr.g={};if(!a.abr.k)a.abr.k={};return a.abr}
function abrSpiegeln(a){var o=abrOf(a);
  einsaetzeOf(a).forEach(function(e){if(e.type==='IA'||e.status==='erledigt')return;var f=e.f||(e.f={}),ch=false,
    soll={abrechnung_garantie:o.art==='garantie',abrechnung_garverl:o.garverl,abrechnung_kulanz:o.art==='kulanz',abrechnung_kosten:o.art==='rechnung',abrechnung_kva:o.kva};
    for(var k in soll){if((f[k]===true)!==soll[k]){f[k]=soll[k];ch=true}}if(ch)touch(e,{keepStatus:true})})}
function abrSet(a,patch){var b=abrFix(a),alt=b.art;for(var k in patch)b[k]=patch[k];b.at=Date.now();b.by=userName();
  if(patch.art&&patch.art!==alt)logEvent(a,'Abrechnung: '+ABR_ART[alt]+' → '+ABR_ART[b.art]);
  touch(a);abrSpiegeln(a)}
function abrLabel(a){var b=abrOf(a);return ABR_ART[b.art]+(b.garverl?' (verlängert)':'')}
function garantieBis(b){var d=b&&b.g&&b.g.kauf;if(!d||!/^\d{4}-\d{2}-\d{2}$/.test(d))return '';var x=new Date(d+'T12:00:00');x.setMonth(x.getMonth()+(b.garverl?60:24));return x.getFullYear()+'-'+pad2(x.getMonth()+1)+'-'+pad2(x.getDate())}
function garantieBisText(a){var b=abrOf(a),bis=garantieBis(b);
  if(!bis)return 'Mit dem Kaufdatum rechnet die App das Garantieende aus: 2 Jahre ab Kauf, mit Garantieverlängerung 5 Jahre.';
  var abg=bis<todayISO();return (abg?'Garantie abgelaufen am ':'Garantie bis ')+fmtDate(bis)+(b.garverl?' (5 Jahre mit Verlängerung)':' (2 Jahre ab Kauf)')+(abg?'. Prüfen, ob Kulanz passt.':'.')}
function kvStandText(a){var kv=a.kv||{},on=kv.gebuehr!=null||(kv.positionen&&kv.positionen.length);
  if(!on)return abrOf(a).kva?'Verlangt, noch offen':'Keiner';
  if(kv.antwort)return kvAntwLabel(kv.antwort,auftragArt(a));
  return kv.gesendetAt?'Verschickt':'In Arbeit'}
function reStandText(a){var re=a.rechnung;if(!re)return 'Noch keine';if(reBezahlt(re))return 'Bezahlt';if(reUeberfaelligTage(re))return 'Überfällig';if(reVersandt(re))return 'Verschickt';return 'Entwurf'}
/* Kopf des Auftrags: links Kunde und Nr., in der Mitte der Statusbalken, rechts Uhr und ⋯ */
var ART_KURZ={reparatur:'Service',werkstatt:'Werkstatt',installation:'Installation',bestellung:'Bestellung',anfrage:'Anfrage',verkauf:'Verkauf'};   /* Handy: kurze Art im Statusbalken */
function sbarInnerHTML(a,st){var b=abrOf(a),ar=auftragArt(a),lg=ART[ar]||'Auftrag',kz=ART_KURZ[ar]||lg;
  return '<span class="sb-art"><span class="lg">'+esc(lg)+'</span>'+(kz!==lg?'<span class="kz">'+esc(kz)+'</span>':'')+'</span><i aria-hidden="true">·</i><span class="sb-abr'+(b.art!=='rechnung'?' gold':'')+'">'+esc(ABR_ART[b.art])+(b.garverl?'<span class="sb-bc"> (verlängert)</span>':'')+'</span><i aria-hidden="true">·</i><span class="sb-st '+pillCls(st)+'">'+esc(STATUS_LABEL[st])+'</span>'+I.chev}
function auftragKopfHTML(a,st,right){var k=kundeOf(a);
  return '<header class="bar casebar kopf2 akopf"><button class="back" data-act="back" aria-label="Zurück">'+I.back+'<span class="bl">Zurück</span></button>'+
    '<div class="title"><b>'+esc(kShort(k))+(a.nr?' · '+esc(a.nr):'')+'</b></div>'+
    '<button type="button" class="sbar" data-act="abr-menu" aria-label="Art, Abrechnung und Status" title="Abrechnung und Status">'+sbarInnerHTML(a,st)+'</button><div class="spacer"></div>'+(right||'')+'</header>'}
/* Blatt «Abrechnung und Status» */
var ABR_AID=null;
function abrDetHTML(a){var b=abrOf(a),vk=a.art==='verkauf'&&!einsaetzeOf(a).length,h='<div class="abrdet">';
  function fld(k,l,typ,ph){var p=k.split('.'),v=(b[p[0]]||{})[p[1]]||'';return '<label class="fld"><span class="lab">'+l+'</span><input type="'+(typ||'text')+'" data-abrf="'+k+'" value="'+esc(v)+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+' autocomplete="off"></label>'}
  if(b.art==='garantie'){
    h+='<p class="hint" style="margin:0 0 8px">Keine Kosten für den Kunden. Ein Kostenvoranschlag ist nicht nötig.</p>'+
      '<div class="grid">'+fld('g.kauf','Kaufdatum','date')+fld('g.beleg','Kaufbeleg oder Händler','text','z. B. Rechnung 2024-118')+'</div>'+
      '<div class="stack">'+fld('g.fall','Garantiefall','text','Was ist defekt?')+'</div>'+
      '<div class="abrbc"><label class="chkrow"><input type="checkbox" data-abrc="garverl"'+(b.garverl?' checked':'')+'><span>Garantieverlängerung registriert (5 Jahre)</span></label>'+qh(GARVERL_TIP)+'</div>'+
      '<p class="hint" id="abrGb" style="margin:4px 0 0">'+esc(garantieBisText(a))+'</p>';
  }else if(b.art==='kulanz'){
    h+='<p class="hint" style="margin:0 0 8px">Freiwillig, keine Kosten für den Kunden. Ein Kostenvoranschlag ist nicht nötig.</p>'+
      '<div class="grid">'+fld('k.grund','Grund','text','z. B. Garantie knapp abgelaufen')+fld('k.von','Bewilligt von','text','Name')+'</div>';
  }else{
    h+='<p class="hint" style="margin:0 0 4px">Der Kunde bezahlt Arbeit und Material.</p>'+
      (vk?'':'<label class="chkrow"><input type="checkbox" data-abrc="kva"'+(b.kva?' checked':'')+'><span>Kunde will vorher einen Kostenvoranschlag</span></label>');
  }
  return h+'</div>'}
function abrInnerHTML(a){var b=abrOf(a),vk=a.art==='verkauf'&&!einsaetzeOf(a).length,svc=istService(a),st=auftragStatus(a),kvWeg=kvEntfaellt(a);
  function mi(o){return '<button type="button" data-act="'+o.act+'"'+(o.v?' data-v="'+o.v+'"':'')+(o.dis?' disabled':'')+'>'+o.ic+'<div>'+o.t+'<span>'+esc(o.sub)+'</span></div>'+(o.val?'<em class="mval">'+esc(o.val)+'</em>':'')+'</button>'}
  return '<h2>Abrechnung und Status</h2><p class="abrsub">'+esc(ART[auftragArt(a)]||'Auftrag')+(a.nr?' · '+esc(a.nr):'')+'</p>'+
    '<div class="grp" style="margin:0"><span class="lab">Wer bezahlt?</span><div class="seg" role="group" aria-label="Wer bezahlt?">'+['rechnung','garantie','kulanz'].map(function(x){return '<button type="button" data-act="abr-art" data-v="'+x+'" aria-pressed="'+(b.art===x)+'">'+ABR_ART[x]+'</button>'}).join('')+'</div></div>'+
    abrDetHTML(a)+
    '<div class="menu abrmenu">'+
      (svc||hatSg()?mi({act:'abr-go',v:'arbeit',ic:I.clock||I.pen,t:'Aufwand',sub:svc?'Arbeitszeit, Ansatz, Material und Kosten':'Erst mit einem Servicegang',val:svc?fmtHM(arbSumme(a).t)+' h':'',dis:!svc}):'')+
      mi({act:'abr-go',v:'kv',ic:I.doc,t:'Kostenvoranschlag',sub:vk?'Nicht bei einem Verkauf':(kvWeg?'Nicht nötig bei '+ABR_ART[b.art]:(b.kva?'Der Kunde will die Kosten vorher kennen':'Kosten vorher schriftlich bestätigen')),val:(vk||kvWeg)?'':kvStandText(a),dis:vk||kvWeg})+
      mi({act:'abr-go',v:'rech',ic:I.invoice,t:'Rechnung',sub:'Positionen, Versand und Zahlung',val:reStandText(a)})+
      mi({act:'abr-status',ic:I.check,t:'Status',sub:STATUS_TIP[st]||'',val:STATUS_LABEL[st]})+
    '</div><div class="foot"><button class="btn primary" data-act="dlg-close">Fertig</button></div>'}
function abrMenu(a){if(!a)return;ABR_AID=a.id;openDialog('<div id="abrDlg">'+abrInnerHTML(a)+'</div>')}
function abrNeu(a){stay();var d=$('#abrDlg');if(d)d.innerHTML=abrInnerHTML(a)}
function abrStatusDialog(a){var st=auftragStatus(a),closed=a.status==='abgeschlossen';
  openDialog('<h2>Status: '+esc(STATUS_LABEL[st])+'</h2><p>'+esc(STATUS_TIP[st]||'')+'</p>'+(closed?'<p class="hint">Abgeschlossen am '+esc(fmtStamp(a.closedAt))+'.</p>':(sgIn(a)?'<p class="hint">Normalerweise schliesst die Unterschrift beim letzten Servicegang den Auftrag ab.</p>':''))+
    '<div class="foot"><button class="btn" data-act="abr-menu">Zurück</button>'+(closed?'<button class="btn primary" data-act="abr-reopen">Wieder öffnen</button>':'<button class="btn primary" data-act="a-close">'+I.check+'Auftrag abschliessen</button>')+'</div>',{center:true})}
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.abrf==null)return;var a=rec(ABR_AID);if(!a)return;
  var p=t.dataset.abrf.split('.'),b=abrFix(a);b[p[0]]=b[p[0]]||{};b[p[0]][p[1]]=t.value;b.at=Date.now();touch(a);
  if(p[1]==='kauf'){var g=$('#abrGb');if(g)g.textContent=garantieBisText(a)}});
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.abrc==null)return;var a=rec(ABR_AID);if(!a)return;
  var o={};o[t.dataset.abrc]=!!t.checked;abrSet(a,o);abrNeu(a)});
/* Neuer Servicegang: gesetzte Abrechnung des Auftrags übernehmen */
var neuerEinsatzV129=neuerEinsatz;
neuerEinsatz=function(a){var e=neuerEinsatzV129.apply(this,arguments);try{if(a&&a.abr)abrSpiegeln(a)}catch(err){console.warn(err)}return e};
/* Übersicht einer Bestellung ohne Servicegang: Arbeit vor Ort erst planen */
function sgPlanCardHTML(a){if(a.status==='abgeschlossen')return '';
  return '<div class="card"><h2>Arbeit vor Ort</h2><p class="hint" style="margin:0 0 10px">Arbeit vor Ort? Dann einen Servicegang planen.'+qh('Muss jemand liefern, installieren oder etwas prüfen? Dann einen Servicegang planen. Erst dann gibt es Termine, Arbeitszeit und Aufwand.')+'</p><div class="actions"><button class="btn" data-act="add-termin" data-type="IA">'+I.cal+'Servicegang planen</button></div></div>'}
/* Servicegang: Termin unter «Kunde und Termin», Kilometer unter «Zeit», Abrechnung nur anzeigen */
['SR','WR','IA'].forEach(function(t){(SCHEMA[t].sections||[]).forEach(function(s){if(s.id==='kunde'){s.t='Kunde und Termin';s.short='Kunde';s.d='Kundendaten gelten für alle Aufträge dieses Kunden.'}})});
['SR','IA'].forEach(function(t){(SCHEMA[t].sections||[]).forEach(function(s){if(s.id==='zeit'&&s.items&&!s.items.some(function(i){return i.type==='km'})){var ix=-1;s.items.forEach(function(i,n){if(i.type==='timer')ix=n});s.items.splice(ix+1,0,{type:'km'})}})});
function terminFeldHTML(e){var t=e.termin||{};
  return '<div class="grid termgrid"><label class="fld"><span class="lab">Termin Datum</span><input type="date" data-term="datum" value="'+esc(t.datum||'')+'"></label><label class="fld"><span class="lab">Termin Zeit</span><input type="time" data-term="zeit" value="'+esc(t.zeit||'')+'"></label></div>'+
    '<p class="hint" style="margin:4px 0 18px">Der Termin erscheint auf der Startseite und im Kalender.</p>'}
function kmFeldHTML(e){var z=e.zeit||{};
  return '<div class="fld"><span class="lab">Kilometer (nur intern)</span><button class="valbtn" data-act="w-km">'+(z.km==null||z.km==='na'?'<span>nicht angegeben</span>':esc(String(z.km))+' km')+I.chev+'</button><span class="fhint">Für deine eigene Abrechnung. Wird dem Kunden nicht verrechnet.</span></div>'}
function abrSgHTML(e,it){var a=auftragOf(e),b=abrOf(a);
  return '<div class="fld abrsg"><span class="lab">'+esc(it.l||'Abrechnung')+'</span><div class="abrzeile"><span><b>'+esc(abrLabel(a))+'</b>'+(b.kva?' · Kostenvoranschlag verlangt':'')+'</span><button type="button" class="btn sm" data-act="abr-menu">Ändern</button></div><span class="fhint">Gilt für den ganzen Auftrag.</span></div>'}
/* Kosten-Modus fürs Büro: Ansatz und Anfahrt, Material mit Preisen, Kostenpunkte */
function abrSections(e){var wr=e.type==='WR';
  return [{id:'vorbereitung',t:wr?'Stundenansatz':'Ansatz und Anfahrt',short:'Ansatz',d:'Nur intern, nicht auf dem Formular.',special:'prep',intern:1},
    {id:'materialpreise',t:e.type==='IA'?'Geräte und Preise':'Material und Preise',short:'Preise',d:'Preis pro Stück und MWST. Sie erscheinen nur in der Rechnung.',items:[{type:'rows'}]},
    {id:'kosten',t:'Kostenpunkte',short:'Kostenpunkte',d:'Kontrolle für die Rechnung.',special:'kosten',intern:1}]}
/* Abschluss-Dialog: nach «Ja/Nein» zu den Kostenpunkten neu zeichnen */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="k-alle"],[data-act="k-notiz"]');if(!b||!$('#abKo')||S.view!=='einsatz')return;setTimeout(function(){if($('#abKo'))abschlussDialog()},0)});
/* Schwebende Pfeile ausblenden, sobald die Schaltflächen unten im Blatt sichtbar sind */
var FNAV_IO=null;
function fnavBeobachten(){try{if(FNAV_IO){FNAV_IO.disconnect();FNAV_IO=null}var el=$('#content'),fn=$('#floatnav'),pg=el&&el.querySelector('.pager');if(!fn)return;fn.classList.remove('weg');if(!pg||!('IntersectionObserver' in window))return;
  FNAV_IO=new IntersectionObserver(function(L){fn.classList.toggle('weg',L.some(function(x){return x.isIntersecting}))},{root:el,rootMargin:'0px 0px 70px 0px'});FNAV_IO.observe(pg)}catch(err){console.warn(err)}}
