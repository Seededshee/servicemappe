/* ⟪Baustein kasse246⟫ */
/* ===== 2.46: Kasse (David, 1.1. 01:01: «übergreifend für Laden, Rechnungen, Bar, Karte alles verknüpft? Auch mit externer Kasse?») =====
   Es gibt nur eine Kasse (David, 12:01). Was bar bezahlt wird, steht von selbst da: Verkäufe im Laden, Rechnungen, Belege «Bar aus der Kasse». Von Hand kommen nur Einlagen und Entnahmen dazu.
   Datensatz «kasse»: art einlage, entnahme, ausgabe (betrag, q = woher oder wohin, text) oder start, tag (gezählt: soll, ist, diff in der kleinsten Einheit,
   keys = was der Abschluss schon enthält). Der Bestand ist immer: zuletzt gezählt + alles, was seither dazukam + was nachträglich geändert wurde.
   Ein Abschluss hängt nicht an der Uhrzeit, sondern daran, welche Bewegungen er kennt. So geht nichts verloren, auch wenn zwei Geräte arbeiten. */
TITEL.kasse='Kasse';
(function(){var i=NAVS_ALL.map(function(x){return x[0]}).indexOf('belege');NAVS_ALL.splice(i<0?NAVS_ALL.length:i,0,['kasse','Kasse','cash'])})();
BEDARF.push(['kasse','Kasse','Bargeld einlegen, entnehmen und am Abend zählen.']);BEDARF_GR[2][1].splice(2,0,'kasse');BD_TAB.kasse='kasse';
var KAS={tag:'',v:'',B:null,D:null},KAS_ART={einlage:[1,'Geld eingelegt'],entnahme:[-1,'Geld entnommen'],ausgabe:[-1,'Bar bezahlt']},KAS_Q={bank:'Bank',privat:'Privat',anders:'Anderes'};
function kasHat(){return recs('kasse').length>0}
function kasDarf(){return isAdmin()||(!!Auth.user&&!isLehrling()&&userBereiche(Auth.user.id).some(function(x){return x==='laden'||x==='buero'}))}
var brauchtV246=braucht;braucht=function(k){if(k==='kasse'){var b=settings().bedarf;if(!b||b.kasse==null)return brauchtV246('laden')||kasHat()}return brauchtV246.apply(this,arguments)};
var navListV246=navList;navList=function(){var L=navListV246.apply(this,arguments);return kasDarf()?L:L.filter(function(x){return x[0]!=='kasse'})};
/* ---------- Bewegungen ---------- */
function kasZeit(id,ab){var n=parseInt(String(id||'').replace(/^(vz|z)/,''),36);return n>1.5e12&&n<4e12?n:(ab||0)}
function kasBew(){var v=gdVer();if(KAS.v===v&&KAS.B)return KAS.B;var cur=CUR(),L=[];
  gdBew().forEach(function(b){if(b.o==='kasse')L.push({k:b.k,d:b.d,c:b.c,z:kasZeit(b.k.split(':')[2]),t:gdWovon(b.aid)||b.t,aid:b.aid,art:'auf'})});
  recs('altop').forEach(function(r){(r.zahlungen||[]).forEach(function(z){var c=bc(z.betrag);if(c&&z.dt&&buGeldKonto(z.quelle)==='kasse')L.push({k:'ao:'+r.id+':'+z.id,d:z.dt,c:c,z:0,t:uiWort('Zahlung')+' '+(r.nr||''),art:'alt'})})});
  recs('zettel').forEach(function(z){var c=bc(z.betrag);if(z.bez==='kasse'&&c&&z.datum&&(!z.cur||z.cur===cur))L.push({k:'ze:'+z.id,d:ozTag(z.kd||z.datum,z.createdAt),c:-c,z:z.createdAt||0,t:z.name||uiWort('Beleg'),s:'Beleg',id:z.id,art:'beleg'})});
  recs('kasse').forEach(function(r){var A=KAS_ART[r.art],c=bc(r.betrag);if(!A||!c||(r.cur&&r.cur!==cur))return;L.push({k:r.vonZettel?'ze:'+r.vonZettel:'ka:'+r.id,d:r.datum,c:A[0]*c,z:r.at||r.createdAt||0,t:r.text||'',s:A[1],q:r.q||'',id:r.id,art:'hand',von:r.von||''})});
  KAS.v=v;KAS.B=L;return L}
function kasGezaehlt(){return recs('kasse').filter(function(r){return r.art==='tag'||r.art==='start'}).sort(function(a,b){return (a.at||0)-(b.at||0)})}
/* Stand: {c, start, letzte, offen, nach} oder {neu:true}, solange die Kasse nicht eröffnet ist (auch nach einem Wechsel der Währung) */
function kasStand(){var R=kasGezaehlt(),i=R.length-1;while(i>=0&&R[i].art!=='start')i--;if(i<0||(R[i].cur&&R[i].cur!==CUR()))return {neu:true};
  var start=R[i],A=R.slice(i),letzte=A[A.length-1],zu={},da={},offen=[],nach=[];A.forEach(function(r){var K=r.keys||{};Object.keys(K).forEach(function(k){zu[k]=K[k]})});
  kasBew().forEach(function(b){if(b.d<start.datum)return;da[b.k]=1;if(zu[b.k]==null)offen.push(b);else if(zu[b.k]!==b.c)nach.push(Object.assign({},b,{c:b.c-zu[b.k]}))});
  Object.keys(zu).forEach(function(k){if(!da[k]&&zu[k])nach.push({k:k,c:-zu[k],d:'',weg:1,t:kasWegText(k)})});
  var c=letzte.ist;offen.concat(nach).forEach(function(b){c+=b.c});return {c:c,start:start,letzte:letzte,A:A,offen:offen,nach:nach}}
function kasWegText(k){var p=k.split(':'),a=p[0]==='za'?rec(p[1]):null;return a?gdWovon(a.id):uiWort('Entfernt')}
/* Was ein neuer Abschluss enthält: alles Offene und die Nachträge (geändert: neuer Betrag, entfernt: 0) */
function kasKeys(s){var K={};s.offen.forEach(function(b){K[b.k]=b.c});s.nach.forEach(function(b){var x=b.weg?null:kasBew().filter(function(y){return y.k===b.k})[0];K[b.k]=x?x.c:0});return K}
function kasNeu(o){return newRec('kasse',Object.assign({datum:kasHeute(),at:Date.now(),von:userName(),cur:CUR()},o))}
/* Länder mit Vorschriften für Kassen (Land der Firma unter Sprache & Währung nennt sie): kurz sagen, was diese Seite ist */
function kasLandHTML(){return /Kasse:/.test((typeof LAND_PFLICHT!=='undefined'&&LAND_PFLICHT[LAND()])||'')?'<p class="hint" data-kurz="0" style="margin:12px 0 0">Diese Seite führt ein Kassenbuch. Eine Kasse, wie sie dein Land vorschreibt, ersetzt sie nicht.</p>':''}
/* ---------- Seite ---------- */
function kasWann(r){return fmtDate(r.datum)+', '+kasUhr(r.at)}
function kasTagWort(d){var h=kasHeute();return d===h?uiWort('Heute'):d===ktrIsoPlus(h,-1)?uiWort('Gestern'):fmtDate(d)}
function kasZeile(b){var s=b.q?uiWort(b.s)+' · '+uiWort(KAS_Q[b.q]||''):b.s?uiWort(b.s):'',t=b.t||(b.q?uiWort(b.s):'');if(b.t&&b.q)s=uiWort(b.s)+' · '+uiWort(KAS_Q[b.q]);else if(!b.t&&b.q)s=uiWort(KAS_Q[b.q]);if(b.z)s=(s?s+' · ':'')+kasUhr(b.z);
  return {act:b.aid?'open-a':b.art==='beleg'?'zt-auf':b.art==='hand'?'kas-auf':'',d:{id:b.aid||b.id||''},t:esc(t),troh:1,s:s?'<span class="notr">'+esc(s)+'</span>':'',w:'<span class="'+(b.c<0?'kasm':'kasp')+'">'+gdVz(b.c)+'</span>',roh:1}}
function kasTabHTML(){var s=kasStand(),cur=CUR(),h='';
  if(s.neu){var alt=kasHat();return '<div class="card nofalt" id="kasStart">'+(alt?'<h2>Kasse in der neuen Währung eröffnen</h2>':'')+'<p class="hint" data-kurz="0" style="margin:0 0 12px">Zähl das Geld, das jetzt in der Kasse liegt. Danach führt die App den Bestand von selbst: Verkäufe, bar bezahlte Rechnungen und Belege kommen dazu.</p>'+
    '<label class="fld"><span class="lab">In der Kasse</span><span class="kasf"><b class="notr">'+esc(cur)+'</b><input id="kasStartC" inputmode="decimal" autocomplete="off" placeholder="0.00"></span></label><div class="actions" data-akt="0"><button type="button" class="btn primary" data-act="kas-start">Kasse eröffnen</button></div>'+kasLandHTML()+'</div>'}
  /* David, 1.1.2027, 11:00: nichts doppelt. Oben das Bargeld, darunter eine einzige Liste der Tage; heute steht zuoberst. */
  return kbBittenHTML()+'<div class="card nofalt kask"><h2>In der Kasse</h2><p class="kasg notr" id="kasC">'+gdGeld(s.c)+'</p><p class="hint" data-kurz="0" style="margin:0 0 12px"><span>'+(s.letzte.art==='start'?'Eröffnet':'Zuletzt gezählt')+'</span>: <span class="notr">'+esc(kasWann(s.letzte)+(s.letzte.von?', '+s.letzte.von:''))+'</span></p>'+
    (s.nach.length?'<div class="note" style="margin:0 0 12px"><b>Nach dem letzten Zählen geändert</b>'+zl(s.nach.slice(0,6).map(function(b){return {t:esc(b.t),troh:1,s:b.weg?'Zahlung entfernt':'Betrag geändert',w:gdVz(b.c),roh:1}}),'kasn')+'</div>':'')+
    '<div class="actions" data-akt="0" style="margin:0 0 10px"><button type="button" class="btn primary" data-act="kas-tag">'+I.check+'Kasse zählen</button></div>'+
    zl([{act:'kas-hin',d:{v:'einlage'},ic:I.plus,t:'Geld einlegen',s:'Wechselgeld von der Bank oder privat'},{act:'kas-hin',d:{v:'entnahme'},ic:I.minus,t:'Geld entnehmen',s:'Auf die Bank oder privat'},{act:'kas-hin',d:{v:'ausgabe'},ic:I.beleg,t:'Etwas bar bezahlt',s:'Mit Beleg oder ohne'}],'matz')+kasLandHTML()+'</div>'+
    '<div class="card nofalt" id="kbKarte"><h2>Alle Tage</h2><p class="hint" data-kurz="0" style="margin:0 0 12px">Jeder Tag wird von selbst abgelegt. Danach ändert sich nur noch, was der Admin bestätigt.</p>'+kbListeHTML(s)+'</div>'}
/* Karte, TWINT und Krypto am selben Tag: zum Vergleichen mit dem Abschluss des Kartengeräts */
function kasOhne(t){var S={};gdBew().forEach(function(b){if(b.d!==t||!/^(karte|krypto)/.test(b.o))return;var k=gdArt(b);(S[k]=S[k]||[]).push(b)});return S}
function kasArtWort(k){return k==='twint'?twWort():k==='krypto'?'Krypto':'Karte'}
function kasAbZeile(e){var d=e.c||0,r=e.id&&rec(e.id);return {act:r?'kas-ab':'',d:{id:e.id||''},t:e.start?'Kasse eröffnet':d?(d<0?'Es fehlen':'Zu viel'):'Gezählt',s:e.z?'<span class="notr">'+esc(kasUhr(e.z)+(e.von?' · '+e.von:''))+'</span>':'',w:e.start?'':d?'<span class="kasm">'+gdVz(d)+'</span>':'<span>Stimmt</span>',roh:1}}
var renderHomeBodyV246=renderHomeBody;renderHomeBody=function(){if(S.tab!=='kasse')return renderHomeBodyV246.apply(this,arguments);var el=$('#homeBody');if(!el)return;if(!kasDarf()||!braucht('kasse')){el.innerHTML='<div class="empty"><h2>Kasse</h2><div>Kein Zugriff</div></div>';return}el.innerHTML=kasTabHTML()};
var mehrHTMLV246=mehrHTML;mehrHTML=function(){var h=mehrHTMLV246.apply(this,arguments);if(!kasDarf()||!braucht('kasse')||h.indexOf('data-t="kasse"')>=0)return h;
  var r='<button class="mrow" data-act="nav" data-t="kasse">'+I.cash+'<span><b>Kasse</b><small>Bargeld</small></span>'+I.chevR+'</button>',i=h.indexOf('<button class="mrow" data-act="nav" data-t="belege">');if(i<0)i=h.indexOf('<button class="mrow"');return i<0?h:h.slice(0,i)+r+h.slice(i)};
/* ---------- Geld einlegen, entnehmen, bar bezahlt ---------- */
function kasDialog(art,id,tag){var r=id?rec(id):null,A=KAS_ART[art];KAS.D={art:art,id:id||null,q:r?r.q:(art==='ausgabe'?'':'bank'),ko:r&&r.ko||''};
  openDialog('<h2>'+(art==='einlage'?'Geld einlegen':art==='entnahme'?'Geld entnehmen':'Etwas bar bezahlt')+'</h2>'+
    (art==='ausgabe'&&!r?zl([{act:'kas-beleg',ic:I.beleg,t:'Beleg fotografieren oder wählen',s:'Die App liest den Betrag und legt den Beleg ab.'}])+'<p class="sub3" style="margin:16px 0 8px">Oder ohne Beleg eintragen</p>':'')+
    '<label class="fld"><span class="lab">Betrag</span><span class="kasf"><b class="notr">'+esc(CUR())+'</b><input id="kasBetrag" inputmode="decimal" autocomplete="off" placeholder="0.00" value="'+(r?esc(chf(r.betrag)):'')+'"></span></label>'+
    (art==='ausgabe'?'':'<div class="grp"><span class="lab">'+(art==='einlage'?'Woher kommt das Geld?':'Wohin geht das Geld?')+'</span><div class="seg" role="group" id="kasQ">'+kasQHTML()+'</div></div><div id="kasKoB">'+kasKoHTML()+'</div>')+
    '<label class="fld"><span class="lab">'+(art==='ausgabe'?'Wofür':'Bemerkung (freiwillig)')+'</span><input id="kasText" autocomplete="off" value="'+esc(r?r.text||'':'')+'"'+(art==='ausgabe'?' placeholder="z. B. Porto, Blumen"':'')+'></label>'+
    '<label class="fld"><span class="lab">Datum</span><input type="date" id="kasDatum" value="'+esc(r?r.datum:tag||kasHeute())+'" max="'+todayISO()+'"></label><p class="err" id="kasErr" role="alert"></p>'+
    '<div class="foot">'+(r?'<button type="button" class="btn ghost" data-act="kas-weg" data-id="'+esc(r.id)+'">'+I.trash+'Löschen</button>':'<button type="button" class="btn" data-act="dlg-close">Abbrechen</button>')+'<button type="button" class="btn primary" data-act="kas-ok">Speichern</button></div>',{center:true});if(!r){var e=document.getElementById('kasBetrag');if(e&&isPC())e.focus()}}
function kasWahl(act,L,an){return L.map(function(x){return '<button type="button" data-act="'+act+'" data-v="'+x[0]+'" aria-pressed="'+(an===x[0])+'">'+x[1]+'</button>'}).join('')}
function kasQHTML(){return kasWahl('kas-q',Object.keys(KAS_Q).map(function(k){return [k,KAS_Q[k]]}),KAS.D.q)}
function kasKoHTML(){if(!gdMehr()||KAS.D.q!=='bank')return '';var an=KAS.D.ko||gdKontoFuer('ein').id;return '<label class="fld"><span class="lab">Bankkonto</span><select id="kasKo">'+gdKonten().filter(function(k){return k.cur===CUR()}).map(function(k){return '<option value="'+esc(k.id)+'"'+(k.id===an?' selected':'')+'>'+esc(gdName(k))+'</option>'}).join('')+'</select></label>'}
function kasFehler(t){var e=document.getElementById('kasErr');if(e)e.textContent=uiWort(t);return false}
function kasSpeichern(){var D=KAS.D,c=gdLesen((document.getElementById('kasBetrag')||{}).value),t=String((document.getElementById('kasText')||{}).value||'').trim(),d=(document.getElementById('kasDatum')||{}).value||kasHeute(),s=kasStand();
  if(!(c>0))return kasFehler('Bitte den Betrag eintragen.');if(D.art==='ausgabe'&&!t)return kasFehler('Bitte kurz eintragen, wofür.');if(d>todayISO())d=todayISO();if(!s.neu&&d<s.start.datum)return kasFehler('Die Kasse gibt es erst seit der Eröffnung. Bitte einen späteren Tag wählen.');
  var o={art:D.art,betrag:c/gT(),datum:d,text:t},r=D.id?rec(D.id):null;if(D.q)o.q=D.q;var ko=(document.getElementById('kasKo')||{}).value;if(D.q==='bank'&&ko)o.ko=ko;
  if(r?kbHalt(kbZu(r.datum)?r.datum:d,{w:'kalt',id:r.id,f:o}):!D.id&&kbHalt(d,{w:'kneu',id:newId(),f:o}))return;
  if(r){Object.assign(r,o);touch(r,{now:true})}else kasNeu(o);
  audit(KAS_ART[D.art][1]+': '+CUR()+' '+chf(c/gT()));KAS.D=null;closeDialog();stay();toast('Gespeichert')}
/* ---------- Zählen ---------- */
function kasTagDialog(){var s=kasStand();if(s.neu)return;KAS.D={tag:1,soll:s.c};
  openDialog('<h2>Kasse zählen</h2><p class="hint" data-kurz="0" style="margin:0 0 12px">Zähl das Geld in der Kasse. Die App sagt dir, ob es stimmt.</p>'+
    '<label class="fld"><span class="lab">Gezählt</span><span class="kasf"><b class="notr">'+esc(CUR())+'</b><input id="kasIst" inputmode="decimal" autocomplete="off" placeholder="0.00"></span></label>'+
    '<div id="kasDiff"></div><label class="fld"><span class="lab">Bemerkung (freiwillig)</span><input id="kasNotiz" autocomplete="off"></label><p class="err" id="kasErr" role="alert"></p>'+
    '<div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button><button type="button" class="btn primary" data-act="kas-tag-ok">Speichern</button></div>',{center:true});kasDiffZeig()}
function kasDiffZeig(){var e=document.getElementById('kasDiff'),c=gdLesen((document.getElementById('kasIst')||{}).value),D=KAS.D;if(!e||!D)return;var d=c==null?null:c-D.soll;
  e.innerHTML=zl([{t:'Sollte da sein',w:gdGeld(D.soll),roh:1},c==null?null:{t:d===0?'Stimmt':d<0?'Es fehlen':'Zu viel',w:d===0?I.check:gdGeld(Math.abs(d)),roh:1,cls:d===0?'kasok':'kasnok'}],'kassum')}
function kasTagOk(){/* das Blatt des Tages entsteht gleich mit (tage246.js) */var s=kasStand(),c=gdLesen((document.getElementById('kasIst')||{}).value),n=String((document.getElementById('kasNotiz')||{}).value||'').trim();if(c==null||c<0)return kasFehler('Bitte das gezählte Geld eintragen.');
  var r={art:'tag',soll:s.c,ist:c,diff:c-s.c,keys:kasKeys(s),n:s.offen.length};if(n)r.notiz=n;r=kasNeu(r);audit('Kasse gezählt: '+CUR()+' '+chf(c/gT())+(r.diff?', Differenz '+(r.diff<0?'−':'+')+chf(Math.abs(r.diff)/gT()):', stimmt'));KAS.D=null;kbAblegen(kasHeute(),false);closeDialog();stay();toast('Gespeichert')}
function kasStart(){var c=gdLesen((document.getElementById('kasStartC')||{}).value);if(c==null||c<0){toast('Bitte das gezählte Geld eintragen.');return}
  var K={},h=kasHeute();kasBew().forEach(function(b){if(b.d>=h)K[b.k]=b.c});kasNeu({art:'start',ist:c,soll:c,diff:0,keys:K});audit('Kasse eröffnet: '+CUR()+' '+chf(c/gT()));stay();toast('Kasse eröffnet')}
/* Ein Abschluss im Einzelnen; zurücknehmen kann ihn nur der Admin, und nur den letzten */
function kasAbDialog(r){if(!r)return;var s=kasStand(),letzter=!s.neu&&s.letzte.id===r.id,start=r.art==='start',B=Object.keys(r.keys||{}).length;
  openDialog('<h2>'+(start?'Kasse eröffnet':'Gezählt')+'</h2><p class="hint" style="margin:0 0 12px"><span class="notr">'+esc(kasWann(r)+(r.von?' · '+r.von:''))+'</span></p>'+
    zl([start?null:{t:'Sollte da sein',w:gdGeld(r.soll),roh:1},{t:'Gezählt',w:gdGeld(r.ist),roh:1},start?null:{t:r.diff?(r.diff<0?'Es fehlen':'Zu viel'):'Stimmt',w:r.diff?gdGeld(Math.abs(r.diff)):I.check,roh:1},start?null:{t:'Bewegungen seit dem letzten Zählen',w:String(B),roh:1},r.notiz?{t:'Bemerkung',w:esc(r.notiz),roh:1}:null])+
    (letzter&&isAdmin()&&(!start||s.A.length===1)?zl([{act:'kas-ab-weg',d:{id:r.id},ic:I.trash,t:'Zurücknehmen'}],'matz'):'')+
    '<div class="foot"><button type="button" class="btn primary" data-act="dlg-close">Schliessen</button></div>',{center:true})}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="kas-"]');if(!b||b.disabled||!Auth.unlocked)return;if(!kasDarf())return;ev.preventDefault();ev.stopPropagation();var act=b.dataset.act,r;
  if(act==='kas-start')kasStart();else if(act==='kas-hin')kasDialog(b.dataset.v,null,b.dataset.d);else if(act==='kas-q'){KAS.D.q=b.dataset.v;var q=document.getElementById('kasQ'),kb=document.getElementById('kasKoB');if(q)q.innerHTML=kasQHTML();if(kb)kb.innerHTML=kasKoHTML()}
  else if(act==='kas-ok')kasSpeichern();else if(act==='kas-tag')kasTagDialog();else if(act==='kas-tag-ok')kasTagOk();
  else if(act==='kas-auf'){r=rec(b.dataset.id);if(!r)return;if(r.buch){toast('Dieser Beleg ist in der Buchhaltung gebucht. Ändern geht dort.');return}kasDialog(r.art,r.id)}
  else if(act==='kas-weg'){r=rec(b.dataset.id);closeDialog();if(r&&kbHalt(r.datum,{w:'kweg',id:r.id}))return;if(r)confirmDialog('Eintrag löschen?','Der Betrag zählt danach nicht mehr mit.','Löschen',function(){delRec(r);audit('Eintrag gelöscht: Kasse, '+CUR()+' '+chf(r.betrag));stay();toast('Gelöscht')},true)}
  else if(act==='kas-ab')kasAbDialog(rec(b.dataset.id));
  else if(act==='kas-ab-weg'){r=rec(b.dataset.id);closeDialog();if(r)confirmDialog('Bist du sicher?','Die Bewegungen bleiben, nur das Zählen wird entfernt.','Zurücknehmen',function(){delRec(r);audit('Kasse: Abschluss zurückgenommen');stay()},true)}
  else if(act==='kas-beleg'){closeDialog();KAS.beleg=1;ztWahl()}},true);
document.addEventListener('input',function(ev){if(KAS.D&&ev.target&&ev.target.id==='kasIst')kasDiffZeig()});
(function(){var st=document.createElement('style');st.textContent='.gdz{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 14px}.gdb{font-weight:600;color:var(--ink)}.gdb:not(.notr):not(:has(.notr)){font-weight:400;color:var(--ink-2)}.gdb .notr,.gdb.notr{white-space:nowrap}.gdb small{text-align:end;font-weight:400}.kasg{font-size:36px;line-height:1.15;font-weight:600;letter-spacing:-.01em;margin:2px 0 4px;color:var(--ink)}.kasf{display:flex;align-items:center;gap:10px;border:1px solid var(--line-strong);border-radius:12px;background:var(--field);padding:0 0 0 14px}.kasf b{font-weight:600;color:var(--ink-3);flex:none}.kasf input{border:0!important;background:none!important;box-shadow:none!important;font-size:20px;flex:1 1 0;min-width:0;text-align:end}.kasf:focus-within{border-color:var(--brand)}'+
  '.kast{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px}.kast h2{margin:0!important;text-align:center;flex:1}.kast .btn.sm{min-width:44px;padding:0 10px}.kasm{color:var(--warn)}.kasp{color:var(--ink)}.zl-w small{display:block;font-size:12.5px;color:var(--ink-3)}.zl-w small.kasm{color:var(--warn)}.kassum{margin-top:10px}.kasg+.zl,.emptyline+.zl{margin-top:12px}.kassum .zl-w{font-weight:600}.kasok .zl-w{color:var(--ok)}.kasnok{color:var(--warn)}.kasnok .zl-w{color:var(--warn)}'+
  '.zl-w svg{width:20px;height:20px;vertical-align:-4px}.note .kasn{margin-top:8px}';document.head.appendChild(st)})();
/* ---------- Beleg aus der Kasse ---------- */
function ztWahl(){KAS.beleg=Date.now();zettelNeu(!isPC())}
var zettelOeffnenV246=zettelOeffnen;zettelOeffnen=function(D,id){if(!id&&KAS.beleg&&Date.now()-KAS.beleg<6e5&&D)D.bez='kasse';KAS.beleg=0;return zettelOeffnenV246.apply(this,arguments)};
/* Gebuchte Belege verschwinden aus der Ablage. Für die Kasse bleibt ein Eintrag mit derselben Kennung, damit der Bestand gleich bleibt */
/* (aus buBelegOk, sobald gebucht ist; der Zahlweg im Buchungsfenster gilt) */
function kasGebucht(D,r,c){if(!D||D.bez!=='kasse'||!c||!r||!kasAn())return;var z=D.zettel?rec(D.zettel):null,o={art:c>0?'ausgabe':'einlage',datum:z&&z.kd||D.datum,betrag:Math.abs(c)/gT(),text:D.name||'',buch:r.id};if(c<0)o.q='anders';if(z){o.vonZettel=z.id;o.at=z.createdAt||Date.now();o.von=z.createdByName||userName()}kasNeu(o)}
function kasAn(){return braucht('kasse')&&!kasStand().neu}
/* Wird die Buchung später storniert oder korrigiert, zieht der Eintrag in der Kasse nach (nur beim Admin mit offener Buchhaltung) */
function kasBuchNach(){if(!isAdmin()||typeof bilEntsperrt!=='function'||!bilEntsperrt())return 0;var L=recs('kasse').filter(function(r){return r.buch&&r.buch!==1}),n=0,akt,kk;if(!L.length)return 0;akt=buAktiv();kk=buKonten(bilKMap()).kasse;
  L.forEach(function(r){if(!bilRec(r.buch))return;var b=akt.filter(function(x){return x.id===r.buch||buStamm(x)===r.buch})[0],c=b?(b.z||[]).reduce(function(s,l){return s+(l.k===kk?bc(l.h)-bc(l.s):0)},0):0;
    if(c<=0){delRec(r);n++}else if(c!==bc(r.betrag)||b.datum!==r.datum){r.betrag=c/gT();r.datum=b.datum;touch(r,{now:true});n++}});return n}
var KASN=0;function kasBald(){clearTimeout(KASN);KASN=setTimeout(function(){try{if(kasBuchNach())stay()}catch(e){console.warn('Kasse',e)}},0)}
var bilStornoErzeugenV246=bilStornoErzeugen;bilStornoErzeugen=function(){var r=bilStornoErzeugenV246.apply(this,arguments);kasBald();return r};
/* ---------- Buchhaltung: Vorschläge für alles, was von Hand in die Kasse kam oder herausging, und für die Unterschiede beim Zählen ---------- */
BU_ROLLEN.push(['kdiff','Kassendifferenz','6700']);
function kasVorschlag(C,dazu){if(!kasHat())return;var W=BU.bkw||{};recs('kasse').forEach(function(r){if(r.buch||(r.cur&&r.cur!==(BUCH_IN||CUR())))return;var L=[],k='ka:'+r.id,c,ein,g,e;
    if(r.art==='tag'){c=r.diff||0;if(!c)return;buZ(L,C.k.kdiff,-c,'s');buZ(L,C.k.kasse,c,'s');dazu({k:k,art:'kasse',d:r.datum,t:uiWort('Kassendifferenz')+(r.notiz?' · '+r.notiz:''),b:'',z:L,s:c+'||'+r.datum});return}
    if(!KAS_ART[r.art])return;c=bc(r.betrag);if(!c)return;ein=KAS_ART[r.art][0]>0;g=r.q==='bank'?(r.ko&&C.k['bank:'+r.ko])||C.k.bank:r.q==='privat'?C.k.priv:W[k]?W[k].k:r.art==='ausgabe'?buWortKonto(r.text,C.K):'';
    buZ(L,C.k.kasse,c,ein?'s':'h');if(g)buZ(L,g,c,ein?'h':'s');e={k:k,art:'kasse',d:r.datum,t:uiWort(KAS_ART[r.art][1])+(r.text?' · '+r.text:r.q?' · '+uiWort(KAS_Q[r.q]):''),b:'',z:L,s:c+'|'+r.art+(r.q||'')+'|'+r.datum};if(!g)e.fehlt=true;dazu(e)})}
/* ---------- Jede Bewegung mit dem Bestand danach ---------- */
function kasBuch(von,bis){var s=kasStand(),K,E=[],c,o={start:0,L:[],ein:0,aus:0,ende:0};if(s.neu)return o;K=s.start.keys||{};c=s.start.ist;
  kasBew().forEach(function(b){if(b.d<s.start.datum)return;var v=K[b.k],x=v==null?b.c:b.c-v;if(x)E.push({d:b.d,z:b.z||0,c:x,t:b.t||'',s:b.s||'',q:b.q||'',aid:b.aid||'',id:b.id||'',art:b.art||''})});
  s.A.forEach(function(r){E.push(r.art==='start'?{d:r.datum,z:r.at,o:-1,c:0,ab:1,start:1,id:r.id,von:r.von||'',t:uiWort('Kasse eröffnet')}:{d:r.datum,z:r.at,c:r.diff||0,ab:1,id:r.id,von:r.von||'',t:r.diff?uiWort('Gezählt, Unterschied'):uiWort('Gezählt, stimmt')})});
  E.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:(a.o||a.z||0)-(b.o||b.z||0)});o.start=c;
  E.forEach(function(e){if(e.d<von){c+=e.c;o.start=c;return}if(e.d>bis)return;c+=e.c;e.stand=c;if(!e.ab||e.c){if(e.c>0)o.ein+=e.c;else o.aus-=e.c}o.L.push(e)});o.ende=c;return o}
function kasText(e){return [e.t||(e.s?uiWort(e.s):''),e.t&&e.s&&e.s!=='Beleg'&&!e.ab?uiWort(e.s):'',e.q?uiWort(KAS_Q[e.q]||''):''].filter(Boolean).join(' · ')}
/* Dateiname in der Sprache der Firma; bei Schriften, die in Dateinamen wegfallen (Kyrillisch, Japanisch …), auf Englisch */
function kasDatei(w,en,x){var n=fileSafe(inS(w));return fnJoin(/[A-Za-z]{3}/.test(n)?n:en,x)}
function kasUhr(t){var d=new Date(t||0);return pad2(d.getHours())+':'+pad2(d.getMinutes())}
async function buildKassenbuch(m,o){var doc=await PDFLib.PDFDocument.create(),helv=await doc.embedFont(PDFLib.StandardFonts.Helvetica),fett=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold),clean=pdfCleaner(helv),rgb=PDFLib.rgb,W=595.28,H=841.89,L=42,R=W-42,page,y,n=0,ink=rgb(.1,.1,.1),grau=rgb(.42,.42,.42),lin=rgb(.84,.84,.84),akz=rgb(.055,.373,.412);
  function tx(){return clean(inZ.apply(null,arguments))}function kurz(s,f,g,w){s=String(s);if(f.widthOfTextAtSize(s,g)<=w)return s;while(s.length>1&&f.widthOfTextAtSize(s+'...',g)>w)s=s.slice(0,-1);return s+'...'}
  function l(s,x,g,f,c,w){f=f||helv;if(w)s=kurz(s,f,g,w);page.drawText(s,{x:x,y:y,size:g,font:f,color:c||ink})}function r(s,x,g,f,c){f=f||helv;page.drawText(s,{x:x-f.widthOfTextAtSize(s,g),y:y,size:g,font:f,color:c||ink})}
  function geld(c){return clean((c<0?'-':'')+chf(Math.abs(c)/gT()))}function strich(d,c){page.drawLine({start:{x:L,y:y},end:{x:R,y:y},thickness:d,color:c})}
  var X={d:L,t:L+92,e:R-150,a:R-76,b:R};
  function kopf(){page=doc.addPage([W,H]);n++;y=H-52;l(tx('KASSENBUCH',' ',m.length>7?roh(fmtDate(m)):monatLabel(m)),L,16,fett,ink,300);r(kurz(clean(roh(firmaKopf())),fett,12,200),R,12,fett);y-=15;l(o.ab?tx('Abgelegt am',' ',roh(o.ab),'  ·  ','Beträge in',' ',roh(CUR())):tx('Stand',' ',roh(fmtDate(todayISO())),'  ·  ','Beträge in',' ',roh(CUR())),L,8.5,helv,grau);y-=9;strich(.8,akz);y-=16;
    l(tx('Datum'),X.d,8,helv,grau);l(tx('Text'),X.t,8,helv,grau);r(tx('Eingenommen'),X.e,8,helv,grau);r(tx('Ausgegeben'),X.a,8,helv,grau);r(tx('Saldo'),X.b,8,helv,grau);y-=6;strich(.5,lin);y-=14}
  function zeile(d,t,e,a,b,f){if(y<70)kopf();l(d,X.d,9,f);l(t,X.t,9,f,ink,X.e-X.t-64);if(e)r(e,X.e,9,f);if(a)r(a,X.a,9,f);r(b,X.b,9,f);y-=5;strich(.3,lin);y-=12}
  kopf();zeile(clean(fmtDate(m.length>7?m:m+'-01')),tx('Bestand am Anfang'),'','',geld(o.start),fett);
  o.L.forEach(function(e){zeile(clean(fmtDate(e.d)+(e.z?' '+kasUhr(e.z):'')),clean(roh(kasText(e))),e.c>0?geld(e.c):'',e.c<0?geld(-e.c):'',geld(e.stand),e.ab?fett:helv)});
  if(y<110)kopf();y-=2;strich(.8,akz);y-=14;l(tx('Total'),X.t,9.5,fett);r(geld(o.ein),X.e,9.5,fett);r(geld(o.aus),X.a,9.5,fett);r(geld(o.ende),X.b,9.5,fett);
  Object.keys(o.X||{}).forEach(function(k){var A=o.X[k],s=0;y-=26;if(y<110)kopf();l(tx(kasArtWort(k)),X.d,10,fett);y-=6;strich(.5,lin);y-=13;A.forEach(function(e){s+=e.c;if(y<70)kopf();l(clean(roh(e.t)),X.t,9,helv,ink,X.b-X.t-80);r(geld(e.c),X.b,9);y-=5;strich(.3,lin);y-=12});if(A.length>1){l(tx('Total'),X.t,9.5,fett);r(geld(s),X.b,9.5,fett)}else y+=12});
  doc.getPages().forEach(function(p,i,A){var s=clean((i+1)+' / '+A.length);p.drawText(s,{x:R-helv.widthOfTextAtSize(s,7.5),y:30,size:7.5,font:helv,color:grau})});return doc.save()}
