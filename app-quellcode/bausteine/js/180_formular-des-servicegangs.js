/* ⟪Baustein form245⟫ */
/* ===== 2.45: Formular des Servicegangs (David, 1.1. 00:14–00:29) =====
   1. Material: je Artikel ein Kasten, immer nur einer offen. Suchen (Katalog, Ersatzteilliste) und Speichern (in den Katalog aufnehmen) sind getrennt.
   2. Mitarbeitende schlagen dem Admin einen Artikel für den Katalog vor; den Katalog ändert nur der Admin.
   3. Messwerte: «Noch kein Messwert» statt «entfällt», je Messwert ein Kasten.
   4. Kurzes Formular: alles in aufklappbaren Kästen mit Nummer und Haken, einer offen, «Weiter» führt zum nächsten.
   5. Abschliessen geht auch, wenn die Abrechnung noch fehlt. Dann steht es auf dem Rapport, und der Auftrag erinnert daran.
   Alle Felder sind dieselben wie vorher; ältere Versionen lesen und schreiben sie unverändert. */
KINDS.katwunsch=1;   /* Vorschlag für den Katalog: ein Eintrag je Bezeichnung */

/* ---------- Material ---------- */
var MAT={auf:null};
function matName(r){return String(r.bezeichnung||r.geraet||'').trim()}
function matPreis(r){return r.unbekannt||!String(r.preis==null?'':r.preis).trim()?null:num(r.preis)}
function matGeldSicht(){return isAdmin()||!!S.sgAbr}
function matKlein(t){return String(t||'').trim().toLowerCase().replace(/\s+/g,' ')}
/* Steht der Artikel schon im Katalog oder in der Ersatzteilliste? */
function matBekannt(r){var n=matKlein(matName(r)),a=matKlein(r.artnr);function da(L){return (L||[]).some(function(x){return (a&&matKlein(x.artnr)===a)||(n&&matKlein(x.name||x.bezeichnung)===n)})}
  if(!n)return '';try{if(da(katalog()))return 'kat'}catch(e){}try{if(da(ersatzteile()))return 'et'}catch(e){}return ''}
function matKopfHTML(r,rs){var n=matName(r),m=String(r.menge||'').trim(),eh=String(r.einheit||'').trim();
  return n?'<span class="notr">'+esc((m&&!(m==='1'&&!eh)?m+(eh?' '+eh+' ':' × '):'')+n)+'</span>':'<span class="awz-leer">'+(rs.item==='Gerät'?'Neues Gerät':'Neuer Artikel')+'</span>'}
function matWertHTML(r){if(!matGeldSicht()||!matName(r))return '';var p=matPreis(r);return p==null?(r.unbekannt?'Preis offen':''):'<span class="notr">'+esc((settings().waehrung||bbCur())+' '+chf(r2(p*(num(r.menge||'1')||1))))+'</span>'}
function matIn(i,k,v,o){return '<input data-row="'+i+'" data-col="'+k+'" value="'+esc(v==null?'':v)+'" autocomplete="off"'+(o||'')+'>'}
function matKatHTML(e,r,i){if(e.type==='IA'||!matName(r)||!braucht('katalog'))return '';var b=matBekannt(r),w=kwRec(matName(r));
  if(b)return '<p class="hint matk"><span class="matok">'+I.check+'</span><span>'+(b==='kat'?'Steht im Katalog.':'Steht in der Ersatzteilliste.')+'</span></p>';
  if(isAdmin())return zl([{act:'mat-kat',d:{i:i},ic:I.table,t:'In den Katalog aufnehmen',s:'Dann steht er beim nächsten Mal zur Auswahl.'}],'matz');
  if(w)return '<p class="hint matk"><span class="matok">'+I.check+'</span><span>Dem Admin für den Katalog vorgeschlagen. Er entscheidet.</span></p>';
  return zl([{act:'mat-kat',d:{i:i},ic:I.share,t:'Für den Katalog vorschlagen',s:'Den Katalog ändert nur der Admin. Dein Vorschlag geht an ihn.'}],'matz')}
function matZeileHTML(e,r,i,auf){var rs=SCHEMA[e.type].rows,C=rs.cols,nk=e.type==='IA'?'geraet':'bezeichnung',geld=matGeldSicht(),cur=settings().waehrung||bbCur(),hatM=C.some(function(c){return c.k==='menge'}),h='';
  function feld(l,inp,breit){return '<label class="fld'+(breit?' wide':'')+'"><span class="lab">'+l+'</span>'+inp+'</label>'}
  h+=feld(e.type==='IA'?'Gerät / Modell':'Bezeichnung',matIn(i,nk,r[nk]),true);
  if(hatM)h+='<div class="fld"><span class="lab">Menge</span><div class="matmg"><button type="button" data-act="mat-mg" data-i="'+i+'" data-d="-1" aria-label="Weniger"'+mgAus(r.menge)+'>−</button>'+matIn(i,'menge',r.menge,' inputmode="decimal" placeholder="1" aria-label="Menge"')+'<button type="button" data-act="mat-mg" data-i="'+i+'" data-d="1" aria-label="Mehr">+</button></div></div>'+
    feld('Einheit',matIn(i,'einheit',r.einheit,' list="matEh" placeholder="Stk."'));
  if(geld&&hatM)h+=feld('Einzelpreis <span class="notr">'+esc(cur)+'</span>',matIn(i,'preis',r.unbekannt?'':(r.preis==null||r.preis===''?'':geldFeld(r.preis)),' inputmode="decimal"'+(r.unbekannt?' disabled':'')))+'<div class="fld matoff"><button type="button" class="check" data-act="row-unk" data-i="'+i+'" aria-pressed="'+!!r.unbekannt+'"><span class="box">'+I.check+'</span><span>Preis noch offen</span></button></div>';
  if(S.sgAbr&&hatM)h+='<label class="fld wide"><span class="lab">MWST</span>'+mwSelHTML('data-row="'+i+'" data-col="mw"',r)+'</label>';
  var X=C.filter(function(c){return c.k!==nk&&c.k!=='menge'&&c.k!=='einheit'});X.forEach(function(c,j){h+=feld(esc(c.l),matIn(i,c.k,r[c.k]),c.k==='bemerkung'||(X.length%2===1&&j===X.length-1))});
  return '<details class="ddgrp kfach mat" data-i="'+i+'"'+(auf?' open':'')+'><summary><span class="lab">'+matKopfHTML(r,rs)+'</span><span class="ddsum">'+matWertHTML(r)+'</span>'+I.chev+'</summary><div class="ddbody"><div class="grid matg">'+h+'</div>'+
    (geld||!hatM?'':'<p class="hint mathin">Den Preis setzt das Büro.</p>')+matKatHTML(e,r,i)+zl([{act:'delrow',d:{i:i},ic:I.trash,t:'Entfernen',cls:'rot'}],'matz')+'</div></details>'}
function matHTML(e){var R=(e.rows||[]).map(function(r,i){return [r,i]}).filter(function(x){return x[0]&&saRowZeigen(x[0])}),n=R.length,ia=e.type==='IA',auf=MAT.auf&&MAT.auf.e===e.id?(MAT.auf.i==='letzte'?(n?R[n-1][1]:null):MAT.auf.i):null;
  if(MAT.auf&&MAT.auf.i==='letzte')MAT.auf={e:e.id,i:auf};
  return '<div class="matbox" id="matBox">'+(n?R.map(function(x){return matZeileHTML(e,x[0],x[1],x[1]===auf)}).join(''):'<p class="hint" style="margin:0 0 10px">'+(ia?'Noch kein Gerät.':'Noch kein Artikel.')+'</p>')+
    '<h3 class="sub3 matneu">'+(ia?'Gerät hinzufügen':'Artikel hinzufügen')+'</h3>'+
    zl([{act:'kat-open',d:{k:'row'},ic:I.search,t:'Im Katalog suchen'},ia?null:{act:'et-open',ic:I.box,t:'In der Ersatzteilliste suchen'},{act:'addrow',ic:I.pen,t:'Selber eintippen'}],'matz')+
    '<p class="hint" style="margin:0">'+(S.sgAbr?'':'Wird mit dem Auftrag gespeichert und steht nachher auf der Rechnung.')+'</p>'+
    '<datalist id="matEh">'+['Stk.','h','m','m²','kg','l','Set','Pauschal'].map(function(t){return '<option value="'+t+'">'}).join('')+'</datalist></div>'}
rowsHTML=function(e){return matHTML(e)};
/* Titelzeile nachführen, während man tippt */
function matSync(i){var e=E(),d=document.querySelector('#matBox .mat[data-i="'+i+'"]'),r=e&&(e.rows||[])[i];if(!d||!r)return;d.querySelector('summary .lab').innerHTML=matKopfHTML(r,SCHEMA[e.type].rows);d.querySelector('summary .ddsum').innerHTML=matWertHTML(r)}
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.dataset&&t.dataset.row!=null&&t.closest('#matBox'))setTimeout(function(){matSync(+t.dataset.row)},0)});
document.addEventListener('change',function(ev){var t=ev.target,e;if(!t||!t.dataset||t.dataset.row==null||!/^(bezeichnung|artnr)$/.test(t.dataset.col||'')||!t.closest('#matBox')||!(e=E()))return;   /* Name fertig: die Zeile zum Katalog erscheint oder ändert sich */
  setTimeout(function(){var d=document.querySelector('#matBox .mat[data-i="'+t.dataset.row+'"] .ddbody'),r=(e.rows||[])[+t.dataset.row];if(!d||!r)return;[].forEach.call(d.querySelectorAll('.matk,.matz:has([data-act="mat-kat"])'),function(x){x.remove()});var z=d.querySelector('.matz:has([data-act="delrow"])');if(z)z.insertAdjacentHTML('beforebegin',matKatHTML(e,r,+t.dataset.row))},0)});
/* Aus dem Katalog oder der Ersatzteilliste gewählt: Der neue Artikel ist offen, damit die Menge gleich stimmt */
var katPickV245=katPick;katPick=function(){var t=KP&&KP.target,e=t&&t.kind==='row'&&E();if(e)MAT.auf={e:e.id,i:t.i!=null?t.i:'letzte'};return katPickV245.apply(this,arguments)};
var etPickV245=etPick;etPick=function(){var t=ETP&&ETP.target,e=t&&t.kind!=='view'&&S.view==='einsatz'&&E();if(e)MAT.auf={e:e.id,i:t.i!=null?t.i:'letzte'};return etPickV245.apply(this,arguments)};
window.addEventListener('click',function(ev){var t=ev.target;if(!t||!t.closest||!Auth.unlocked||S.view!=='einsatz')return;var e=E(),s=t.closest('#matBox .mat>summary'),b;if(!e)return;
  if(s){MAT.auf=s.parentNode.open?null:{e:e.id,i:+s.parentNode.dataset.i};return}
  b=t.closest('[data-act="addrow"]');if(b&&b.closest('#matBox')){MAT.auf={e:e.id,i:'letzte'};setTimeout(function(){var q=document.querySelector('#matBox .mat[open] [data-col="bezeichnung"],#matBox .mat[open] [data-col="geraet"]');if(q)q.focus()},60);return}
  if(t.closest('[data-act="delrow"]')){MAT.auf=null;return}
  b=t.closest('[data-act="mat-mg"],[data-act="mat-kat"]');if(!b)return;ev.preventDefault();ev.stopImmediatePropagation();var i=+b.dataset.i,r=(e.rows||[])[i];if(!r)return;
  if(b.dataset.act==='mat-mg'){var n=num(r.menge||'1')||0,d=+b.dataset.d;n=Math.max(d<0&&n<=1?Math.min(n,1):0,r2(n+d))||1;r.menge=String(n).replace('.',DZ());touch(e);var q=b.parentNode.querySelector('input');if(q)q.value=r.menge;mgStand(b.parentNode);matSync(i);return}
  if(isAdmin())kwDialog({name:matName(r),artnr:r.artnr||'',preis:matPreis(r)});else kwSenden(e,r)},true);

/* ---------- Vorschläge für den Katalog ---------- */
function kwId(name){var h=2166136261,s=matKlein(name),i;for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return 'kw-'+(h>>>0).toString(36)+'-'+s.length}
function kwRec(name){var w=rec(kwId(name));return w&&w.kind==='katwunsch'?w:null}
function kwListe(){return recs('katwunsch').filter(function(w){return w.name&&!matBekannt({bezeichnung:w.name,artnr:w.artnr})}).sort(function(a,b){return (a.am||0)-(b.am||0)})}
function kwSenden(e,r){var n=matName(r),id=kwId(n),alt=Store.cases.get(id),a=auftragOf(e),w={id:id,kind:'katwunsch',name:n,artnr:String(r.artnr||'').trim(),einheit:String(r.einheit||'').trim(),auftragNr:a&&a.nr||'',am:Date.now(),von:userName(),createdAt:Date.now(),updatedAt:Math.max(Date.now(),((alt&&alt.updatedAt)||0)+1)};
  Store.cases.set(id,w);touch(w,{now:true});try{audit('Artikel für den Katalog vorgeschlagen: '+n)}catch(x){}toast('Vorschlag geht an den Admin.');renderSection(true)}
function kwDialog(o){if(!katDarfNeu())return;var K={},cur=settings().waehrung||bbCur();katalog().forEach(function(x){if(x.kat)K[x.kat]=1});var s=document.getElementById('scrim');if(s&&s.querySelector('.kwl'))s.dataset.fest='';
  openDialog('<h2>In den Katalog aufnehmen</h2>'+(o.von?'<p class="hint" style="margin:0 0 12px"><span>Vorgeschlagen von</span> <span class="notr">'+esc(o.von)+'</span></p>':'')+'<label class="fld"><span class="lab">Bezeichnung</span><input id="kwName" value="'+esc(o.name||'')+'" autocomplete="off"></label><div class="grid" style="margin-top:12px"><label class="fld"><span class="lab">Preis <span class="notr">'+esc(cur)+'</span></span><input id="kwPreis" inputmode="decimal" value="'+(o.preis==null?'':esc(String(o.preis).replace('.',DZ())))+'" autocomplete="off"></label><label class="fld"><span class="lab">Art.-Nr.</span><input id="kwArt" value="'+esc(o.artnr||'')+'" autocomplete="off"></label></div>'+
    '<label class="fld" style="margin-top:12px"><span class="lab">Kategorie (freiwillig)</span><input id="kwKat" list="kwKats" autocomplete="off"></label><datalist id="kwKats">'+Object.keys(K).map(function(k){return '<option value="'+esc(k)+'">'}).join('')+'</datalist><p class="hint" style="margin:8px 0 0">Ohne Preis steht der Artikel auf der Rechnung als «Preis folgt».</p>'+
    '<div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button><button type="button" class="btn primary" data-act="kw-ok"'+(o.id?' data-id="'+esc(o.id)+'"':'')+'>Aufnehmen</button></div>',{center:true})}
function kwListeDialog(){var L=kwListe();if(!L.length){closeDialog();toast('Keine Vorschläge mehr.');return}
  openDialog('<h2>Vorschläge für den Katalog</h2><p>Mitarbeitende haben diese Artikel eingetragen. In den Katalog kommen sie nur mit deinem Ja.</p><div class="kwl">'+L.map(function(w){return '<div class="kwz"><div><b class="notr">'+esc(w.name)+'</b><small class="notr">'+esc([w.artnr,w.von,fmtDate(isoOf(w.am||Date.now()))].filter(Boolean).join(' · '))+'</small></div><div class="kwk"><button type="button" class="btn sm" data-act="kw-weg" data-id="'+esc(w.id)+'">Ablehnen</button><button type="button" class="btn sm primary" data-act="kw-ja" data-id="'+esc(w.id)+'">Aufnehmen</button></div></div>'}).join('')+'</div><div class="foot"><button type="button" class="btn" data-act="dlg-close">Schliessen</button></div>',{center:true})}
ADM_NOTIF.push(function(){var n=isAdmin()?kwListe().length:0;return n?[{lvl:'info',t:n===1?'1 Vorschlag für den Katalog':n+' Vorschläge für den Katalog',act:'kw-auf'}]:[]});
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="kw-"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;ev.preventDefault();ev.stopPropagation();var a=b.dataset.act,w=b.dataset.id?rec(b.dataset.id):null;
  if(a==='kw-auf'){kwListeDialog();return}
  if(a==='kw-weg'){if(w)delRec(w);closeDialog();stay();kwListeDialog();return}
  if(a==='kw-ja'){if(w)kwDialog({id:w.id,name:w.name,artnr:w.artnr,preis:null,von:w.von});return}
  if(a==='kw-ok'){if(!katDarfNeu())return;var n=String(($('#kwName')||{}).value||'').trim(),p=String(($('#kwPreis')||{}).value||'').trim();if(!n){toast('Bitte eine Bezeichnung eintragen.');return}
    var it={id:'u'+Date.now().toString(36),kat:String(($('#kwKat')||{}).value||'').trim()||'Eigene Produkte',name:n,artnr:String(($('#kwArt')||{}).value||'').trim(),preis:p?num(p):null,q:'eigen'},an=artAssign('katalog',it);
    saveKatalog(clone(katalog()).concat([it]));if(an)artRaise('katalog',an);if(w)delRec(w);closeDialog();toast(n+' ist im Katalog.');
    if(S.view==='einsatz')renderSection(true);else stay();if(w&&kwListe().length)kwListeDialog()}},true);

/* ---------- Messwerte ---------- */
var MWA={auf:null};
function mwKopf(m){return String(m.n||'').trim()}
function mwWert(m){return [String(m.w||'').trim(),String(m.u||'').trim()].filter(Boolean).join(' ')}
mwZeilenHTML=function(e){var L=e.f&&Array.isArray(e.f.messwerte)?e.f.messwerte:[];return L.map(function(m){
  return '<details class="ddgrp kfach mwk" data-mwid="'+esc(m.id)+'"'+(MWA.auf===m.id?' open':'')+'><summary><span class="lab">'+(mwKopf(m)?'<span class="notr">'+esc(mwKopf(m))+'</span>':'<span class="awz-leer">Neuer Messwert</span>')+'</span><span class="ddsum notr">'+esc(mwWert(m))+'</span>'+I.chev+'</summary><div class="ddbody"><div class="grid matg"><label class="fld wide"><span class="lab">Was</span><input data-mw="n" list="mwN" value="'+esc(m.n||'')+'" autocomplete="off"></label><label class="fld"><span class="lab">Wert</span><input data-mw="w" value="'+esc(m.w||'')+'" autocomplete="off"></label><label class="fld"><span class="lab">Einheit</span><input data-mw="u" list="mwU" value="'+esc(m.u||'')+'" autocomplete="off"></label></div>'+
    zl([{act:'mw-weg',ic:I.trash,t:'Entfernen',cls:'rot'}],'matz')+'</div></details>'}).join('')};
document.addEventListener('input',function(ev){var t=ev.target,d=t&&t.dataset&&t.dataset.mw&&t.closest('.mwk'),q;if(!d)return;q=function(k){return String((d.querySelector('[data-mw="'+k+'"]')||{}).value||'')};var m={n:q('n'),w:q('w'),u:q('u')};
  d.querySelector('summary .lab').innerHTML=mwKopf(m)?'<span class="notr">'+esc(mwKopf(m))+'</span>':'<span class="awz-leer">Neuer Messwert</span>';d.querySelector('summary .ddsum').textContent=mwWert(m)});
document.addEventListener('click',function(ev){var s=ev.target&&ev.target.closest&&ev.target.closest('.mwk>summary');if(s)MWA.auf=s.parentNode.open?null:s.parentNode.dataset.mwid},true);

/* ---------- Kurzes Formular: Kästen mit Nummer und Haken ---------- */
var KRF={auf:{}};
function krfAnhang(a){return (a&&a.anlagen||[]).map(function(x,i){return {x:x,i:i}}).filter(function(o){return /^image\//.test(o.x.type||'')})}
function krfArb(f){var d=0,o=0,i;for(i=1;i<=3;i++)if(String(f['sa_v'+i]||'').trim())f['sa_v'+i+'_x']===true?d++:o++;for(i=1;i<=SA_N;i++)if(String(f['sa_a'+i]||'').trim())f['sa_a'+i+'_x']===true?d++:o++;return {d:d,o:o}}
/* Titel, Wert rechts und «erledigt» je Kasten; wird beim Zeichnen und nach jeder Eingabe gebraucht */
function krfListe(e){var a=auftragOf(e),f=e.f||{},p=sgObj(e),ob=!!(p&&p.L.length),obj=ob?objText(e):String(f.geraet_modell||'').trim(),m=arbeitMin(e),run=laeuft(e),A=krfArb(f),M=(e.rows||[]).filter(function(r){return r&&saRowZeigen(r)&&matName(r)}).length+(saKlein(e)?1:0),F=krfAnhang(a).length,s=e.sig&&e.sig.kunde,ja=f.sa_fertig_ja===true,nein=f.sa_fertig_nein===true,z=function(n){return '<span class="notr">'+n+'</span>'};
  return [{id:'obj',t:ob?p.t:'Gerät oder Objekt',kurz:ob?p.t:'Gerät',w:obj?'<span class="notr">'+esc(obj)+'</span>':'',ok:!!obj},
    {id:'zeit',t:'Zeit',w:run?'<span class="kr-lauf">läuft</span>':m?z(fmtHM(m)+' h')+(f.sa_fahrt===true?' · <span>Anfahrt</span>':''):'<span class="awz-leer">noch keine</span>',ok:m>0&&!run},
    {id:'arb',t:'Arbeiten',w:A.d||A.o?(A.d?z(A.d)+' <span>erledigt</span>':'')+(A.o?(A.d?', ':'')+z(A.o)+' <span>offen</span>':''):'<span class="awz-leer">noch keine</span>',ok:A.d>0&&!A.o},
    {id:'mat',t:'Material',w:M?z(M)+' <span>'+(M===1?'Artikel':'Artikel')+'</span>':'<span class="awz-leer">keines</span>',ok:M>0,frei:1},
    {id:'foto',t:'Fotos',w:F?z(F):'<span class="awz-leer">keine</span>',ok:F>0,frei:1},
    {id:'ende',t:'Ist die Arbeit fertig?',kurz:'Fertig?',w:ja?'<span>Ja</span>':nein?'<span>Nein</span>':'<span class="awz-leer">auswählen …</span>',ok:ja||nein},
    {id:'sig',t:'Unterschrift',w:s?z(esc(fmtStamp(s.at))):'<span class="awz-leer">fehlt noch</span>',ok:!!s}]}
function krfOffen(e){if(KRF.auf[e.id]!==undefined)return KRF.auf[e.id];if(e.status==='erledigt')return null;var L=krfListe(e),o=L.filter(function(x){return !x.ok&&!x.frei})[0];return KRF.auf[e.id]=o?o.id:null}
function krfFach(e,x,n,naechst,inhalt){var auf=krfOffen(e)===x.id;
  return '<details class="ddgrp kfach krf'+(x.ok?' ok':'')+'" data-krf="'+x.id+'"'+(auf?' open':'')+'><summary><span class="krp" aria-hidden="true"><i class="notr">'+n+'</i>'+I.check+'</span><span class="lab">'+esc(x.t)+'</span><span class="ddsum">'+x.w+'</span>'+I.chev+'</summary><div class="ddbody">'+inhalt+
    (naechst&&e.status!=='erledigt'?'<div class="krw"><button type="button" class="btn" data-act="krf-weiter" data-v="'+naechst.id+'"><span><span>Weiter</span>: <span>'+esc(naechst.kurz||naechst.t)+'</span></span></button></div>':'')+'</div></details>'}
function krfKopfHTML(e,a,k){var h=krKopfHTMLV242.call(this,e,a,k),i=h.lastIndexOf('<label class="fld" style="margin:0">');   /* Name, Termin, Knöpfe und Notizen wie bisher; Gerät oder Anlage kommt in den ersten Kasten */
  if(i>=0&&h.indexOf('data-k="geraet_modell"',i)>=0)h=h.slice(0,i)+'</div>';var f=e.f||{};if(sgObj(e)&&String(f.fehler_kunde||'').trim())h=h.replace(/<\/div>$/,'<div class="note"><span class="notr">'+esc(f.fehler_kunde)+'</span></div></div>');
  var L=krfListe(e),n=L.filter(function(x){return x.ok}).length;return h.replace(/<\/div>$/,'<div class="serv-prog krfort"><span class="serv-pct"><span class="notr">'+n+'</span> <span>von</span> <span class="notr">'+L.length+'</span> <span>erledigt</span></span><i><b style="width:'+Math.round(n/L.length*100)+'%"></b></i></div></div>')}
function krfObjHTML(e){var p=sgObj(e),f=e.f||{},alt=String(f.geraet_modell||'').trim(),g='<label class="fld" style="margin:0"><span class="lab">Gerät oder Objekt (optional)</span><input data-k="geraet_modell" value="'+esc(f.geraet_modell||'')+'" autocomplete="off"></label>';
  if(!(p&&p.L.length))return g;return itemHTML(e,{type:'objalt'})+itemHTML(e,{grid:p.L.map(function(x){return {k:x.k,l:x.l,type:x.t==='datum'?'date':undefined,noDash:1}})})+(alt?'<div style="margin:12px 0 0">'+g+'</div>':'')}
function krfZeitHTML(e){var run=laeuft(e),m=arbeitMin(e),zu=e.status==='erledigt',f=e.f||{};
  return '<div class="kruhr"><div class="clock'+(run?' run':'')+'" data-tick="'+esc(e.id)+'">'+fmtClock(zeitMs(e))+'</div>'+(zu?'':run?'<button type="button" class="btn stop" data-act="t-stop">Stopp</button>':'<button type="button" class="btn go" data-act="t-start">'+(m?'Weiter':'Start')+'</button>')+'</div>'+
    (run||zu?'':zl([{act:'w-zeit',ic:I.pen,t:m?'Zeit ändern':'Zeit nachtragen',s:m?null:'Start vergessen? Hier von Hand eintragen.'}],'matz'))+
    '<button type="button" class="check" data-act="opt" data-mode="multi" data-k="sa_fahrt" aria-pressed="'+(f.sa_fahrt===true)+'"><span class="box">'+I.check+'</span><span>Anfahrt verrechnen</span></button>'+krAnsatzHTML(e)}
function krfArbHTML(e){var h=krArbeitenHTML(e).replace(/^<section class="krb"><h2>Arbeiten<\/h2>/,'').replace(/<\/section>$/,''),i=h.indexOf('<div class="krchips">'),f=e.f||{},V;if(i>=0)h=h.slice(0,i);
  V=krFrei(f)?saVorschlaege().filter(function(t){return !saHat(f,t)}):[];
  return h+(V.length?'<details class="ddgrp krvl"'+(KR.alle?' open':'')+'><summary><span class="lab">Aus der Liste wählen</span><span class="ddsum notr">'+V.length+'</span>'+I.chev+'</summary><div class="ddbody">'+zl(V.map(function(t){return {act:'kr-vors',d:{v:t},ic:I.plus,t:esc(t)}}))+'</div></details>':'')}
function krfMatHTML(e){return matHTML(e)+'<button type="button" class="check" data-act="sa-klein" aria-pressed="'+!!saKlein(e)+'"><span class="box">'+I.check+'</span><span>Kleinmaterial</span></button>'}
function krfFotoHTML(e,a){var F=krfAnhang(a);return (F.length?'<div class="krfotos">'+F.map(function(o){return '<button type="button" data-act="anlage-open" data-i="'+o.i+'"><img src="'+esc(o.x.data)+'" alt="Foto"></button>'}).join('')+'</div>':'')+
  zl([isPC()?null:{act:'anlage-add',d:{cam:1},ic:I.camera,t:'Foto machen'},{act:'anlage-add',ic:I.upload,t:'Foto wählen'}],'matz')}
function krfEndeHTML(e,a){var h=krEndeHTML(e,a),i=h.indexOf('</section>');return h.slice(0,i).replace(/^<section class="krb"><h2>Ist die Arbeit fertig\?<\/h2><div class="seg">/,'<div class="krjaw"><div class="seg krja" data-awz="0">').replace('</button></div>','</button></div></div>')}
function krfSigHTML(e,a){var s=e.sig&&e.sig.kunde,h=krSigHTML(e,a),i=h.indexOf('</h2>')+5,j=h.lastIndexOf('<div class="actions"');
  return (kostenOffen(e)?'<div class="note" style="margin:0 0 12px">'+KOSTEN_SATZ+'</div>':'')+h.slice(i,j)+zl([{act:'sr-preview',ic:I.eye,t:'Rapport ansehen'},s&&e.status!=='erledigt'?{act:'unsign',ic:I.trash,t:'Unterschrift entfernen',cls:'rot'}:null],'matz krz2')}
krHTML=function(e){var a=auftragOf(e),k=kundeOf(a),L=krfListe(e),I2={obj:krfObjHTML,zeit:krfZeitHTML,arb:krfArbHTML,mat:krfMatHTML,foto:krfFotoHTML,ende:krfEndeHTML,sig:krfSigHTML};
  return krSegHTML(true)+krfKopfHTML(e,a,k)+'<div class="krliste2">'+L.map(function(x,i){return krfFach(e,x,i+1,L[i+1],I2[x.id](e,a))}).join('')+'</div>'+
    '<div class="krfuss">'+(e.status==='erledigt'?'<button type="button" class="btn primary" data-act="back">Zum Auftrag</button>':'<button type="button" class="btn primary" data-act="kr-ok">'+I.check+'Abschliessen</button>')+'</div>'};
/* Nach jeder Eingabe: Werte, Haken und Fortschritt nachführen, ohne neu zu zeichnen */
function krfSync(){var e=S.view==='einsatz'?E():null,W=document.querySelector('.krliste2');if(!W||!e||!krAn(e))return;var L=krfListe(e),n=0;
  L.forEach(function(x){var d=W.querySelector('[data-krf="'+x.id+'"]'),s;if(x.ok)n++;if(!d)return;d.classList.toggle('ok',x.ok);s=d.querySelector(':scope>summary>.ddsum');if(s&&s.innerHTML!==x.w)s.innerHTML=x.w});
  var b=document.querySelector('.krfort');if(b){b.querySelector('.serv-pct>.notr').textContent=n;b.querySelector('i>b').style.width=Math.round(n/L.length*100)+'%'}}
['input','change','click'].forEach(function(t){document.addEventListener(t,function(ev){if(S.view==='einsatz'&&ev.target&&ev.target.closest&&ev.target.closest('.krliste2'))setTimeout(krfSync,30)})});
/* Offenen Kasten merken; «Weiter» öffnet den nächsten und zeigt ihn von oben */
window.addEventListener('click',function(ev){var t=ev.target;if(!t||!t.closest||!Auth.unlocked||S.view!=='einsatz')return;var e=E(),s=t.closest('.krf>summary'),b;if(!e)return;
  if(s){KRF.auf[e.id]=s.parentNode.open?null:s.parentNode.dataset.krf;return}
  s=t.closest('.krvl>summary');if(s){KR.alle=!s.parentNode.open;return}
  b=t.closest('[data-act="krf-weiter"]');if(!b)return;ev.preventDefault();ev.stopImmediatePropagation();var d=document.querySelector('[data-krf="'+b.dataset.v+'"]'),alt=b.closest('.krf');if(!d)return;KRF.auf[e.id]=b.dataset.v;MAT.auf=null;
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();alt.open=false;d.open=true;krfSync();
  var c=document.getElementById('content');if(c){var y=d.getBoundingClientRect().top-c.getBoundingClientRect().top;c.scrollBy({top:y-10,behavior:'smooth'})}},true);

/* ---------- Abschliessen, auch wenn die Abrechnung noch fehlt (David, 1.1. 00:29) ---------- */
var KOSTEN_SATZ='Die Kosten wurden noch nicht im Total abgerechnet und werden nachträglich korrigiert.';
function abrSpaeterAn(a){return !!(a&&a.abrSpaeter&&a.abrSpaeter.at)}
/* Steht der Satz auf dem Rapport? Beim Unterschreiben und beim Abschliessen gemerkt, danach unveränderlich; vorher nach dem jetzigen Stand */
function kostenOffen(e){if(!e||e.kind!=='einsatz')return false;if(e.kostenSpaeter)return true;var s=e.sig&&e.sig.kunde,a;if(s&&s.kostenOffen)return true;if(e.status==='erledigt')return false;a=auftragOf(e);
  if(!a||!istService(a))return false;if(abrLuecken(a).length)return true;   /* auch Garantie ohne Kaufdatum: Wer bezahlt, ist noch nicht klar */
  return !(abrRoh(a).gewaehlt&&abrOf(a).art!=='rechnung')&&!!(e.kosten&&e.kosten.alle===false)}
function kostenMerken(e,a){if(!e||!a)return;if(kostenOffen(e)&&!e.kostenSpaeter)e.kostenSpaeter={at:Date.now(),by:userName()};if(abrLuecken(a).length&&!abrSpaeterAn(a)){a.abrSpaeter={at:Date.now(),by:userName()};logEvent(a,'Abrechnung wird später ausgefüllt');touch(a,{meta:true})}}
function abrFehltHTML(pf){return '<ul>'+pf.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'}
var abschlussDialogV245=abschlussDialog;abschlussDialog=function(){var r=abschlussDialogV245.apply(this,arguments),d=document.getElementById('abPf'),ok=document.querySelector('#scrim [data-act="abschluss-ok"]'),e=E(),a=e&&auftragOf(e);
  if(d&&a){d.outerHTML='<div id="abPf" class="abpf"><div class="note" style="margin:0 0 8px"><b>Abrechnung noch nicht ausgefüllt</b>'+abrFehltHTML(abrPflicht(a))+'</div>'+zl([{act:'abr-pflicht',ic:I.invoice,t:'Jetzt ausfüllen'}],'matz')+'<p class="hint" style="margin:0 0 14px"><span>Oder zuerst abschliessen und die Abrechnung später ausfüllen.</span> <span>Auf dem Rapport steht dann:</span> <span>«'+KOSTEN_SATZ+'»</span></p></div>';if(ok){ok.disabled=false;ok.removeAttribute('title')}}
  return r};
/* Den ganzen Auftrag abschliessen: dieselbe Wahl */
function abrSpaeterDialog(a,danach){ABR_SP={a:a.id,f:danach};openDialog('<h2>Abrechnung noch nicht ausgefüllt</h2>'+abrFehltHTML(abrPflicht(a))+zl([{act:'abs-jetzt',ic:I.invoice,t:'Jetzt ausfüllen'},{act:'abs-spaeter',ic:I.check,t:'Später ausfüllen',s:'Der Auftrag wird abgeschlossen und erinnert unter «Noch offen» daran.'}])+'<div class="foot"><button type="button" class="btn" data-act="dlg-close">Zurück</button></div>',{center:true})}
var ABR_SP=null;
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="abs-jetzt"],[data-act="abs-spaeter"]');if(!b||!Auth.unlocked||!ABR_SP)return;ev.preventDefault();ev.stopPropagation();var o=ABR_SP,a=rec(o.a);ABR_SP=null;closeDialog();if(!a)return;
  if(b.dataset.act==='abs-jetzt'){ABR_DANACH=function(){if(!abrPflicht(a).length)o.f()};abrMenu(a)}else{a.abrSpaeter={at:Date.now(),by:userName()};logEvent(a,'Abrechnung wird später ausgefüllt');touch(a,{meta:true});o.f()}},true);
var abrSetV245=abrSet;abrSet=function(a){var r=abrSetV245.apply(this,arguments);if(abrSpaeterAn(a)&&!abrPflicht(a).length)delete a.abrSpaeter;return r};
var offenePunkteV245=offenePunkte;offenePunkte=function(a){var L=offenePunkteV245.apply(this,arguments);try{if(a&&abrSpaeterAn(a)){var pf=abrPflicht(a);if(pf.length)L.unshift('Abrechnung ausfüllen: '+pf.map(function(x){return mxText(x)}).join(', '))}}catch(e){}return L};
/* Fehlt sie noch, steht oben «Abr. offen» */
var sbarInnerHTMLV245=sbarInnerHTML;sbarInnerHTML=function(a){var h=sbarInnerHTMLV245.apply(this,arguments);try{if(a&&abrSpaeterAn(a)&&abrPflicht(a).length)h=h.replace(/<span class="sb-abr[^"]*">[\s\S]*?<\/span><i/,'<span class="sb-abr offen" title="Abrechnung noch festlegen">Abr. offen</span><i')}catch(e){}return h};
/* Vor der Rechnung fragt die App nochmals nach */
var ABR_RE=null;
function kostenLuecken(a){return !a||!istService(a)||(abrRoh(a).gewaehlt&&abrOf(a).art!=='rechnung')?[]:einsaetzeOf(a).filter(function(e){return !!(e.kosten&&e.kosten.alle===false)})}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="r-mail"],[data-act="r-sent"],[data-act="doc-make"][data-typ="rechnung"],[data-act="abr-ja"],[data-act="abr-nein"],[data-act="kl-neu"],[data-act="kl-ok"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act,a,q,pf,kl;
  if(act==='kl-neu'){ev.preventDefault();ev.stopPropagation();ABR_RE=null;closeDialog();q=document.querySelector('#app .rzneu');if(q){var zu=q.closest('.card.zu,details:not([open])');if(zu&&zu.tagName==='DETAILS')zu.open=true;q.scrollIntoView({block:'center'})}return}
  if(act==='kl-ok'){a=ABR_RE&&rec(ABR_RE.a);if(a)kostenLuecken(a).forEach(function(e){e.kosten.alle=true;e.kosten.notiz='';touch(e,{now:true,meta:true,keepStatus:true})});act='abr-nein'}
  if(act==='abr-ja'||act==='abr-nein'){ev.preventDefault();ev.stopPropagation();var o=ABR_RE;ABR_RE=null;closeDialog();a=o&&rec(o.a);if(!a)return;if(act==='abr-ja'){abrMenu(a);return}ABR_RE={ok:a.id};q=document.querySelector('#app [data-act="'+o.act+'"]'+(o.typ?'[data-typ="'+o.typ+'"]':''));if(q)q.click();ABR_RE=null;return}
  a=S.view==='auftrag'?A():null;if(!a||a.kind!=='auftrag'||!a.rechnung||reVersandt(a.rechnung)||(ABR_RE&&ABR_RE.ok===a.id))return;pf=abrSpaeterAn(a)&&abrPflicht(a).length;kl=pf||act==='doc-make'?[]:kostenLuecken(a);if(!pf&&!kl.length)return;ev.preventDefault();ev.stopPropagation();ABR_RE={a:a.id,act:act,typ:b.dataset.typ||''};
  if(kl.length){openDialog('<h2>Noch nicht alle Kosten erfasst</h2><ul>'+kl.map(function(e){return '<li>'+egBez(e)+(e.kosten.notiz?': <span class="notr">'+esc(e.kosten.notiz)+'</span>':'')+'</li>'}).join('')+'</ul>'+zl([{act:'kl-neu',ic:I.plus,t:'Position nachtragen'},{act:'kl-ok',ic:I.check,t:'Jetzt ist alles erfasst',s:'Die Rechnung geht so raus.'},{act:'abr-nein',ic:I.chevR,t:'Der Rest folgt später',s:'Dafür gibt es die Folgerechnung.'}])+'<div class="foot"><button type="button" class="btn" data-act="dlg-close">Zurück</button></div>',{center:true});return}
  openDialog('<h2>Abrechnung noch nicht ausgefüllt</h2>'+abrFehltHTML(abrPflicht(a))+zl([{act:'abr-ja',ic:I.invoice,t:'Jetzt ausfüllen'},{act:'abr-nein',ic:I.chevR,t:'Ohne Ausfüllen weiter',s:'Auf der Rechnung steht, was bisher erfasst ist.'}])+'<div class="foot"><button type="button" class="btn" data-act="dlg-close">Zurück</button></div>',{center:true})},true);
/* Rapport: Der Satz steht vor der Unterschrift, auf den Formularen zum Ausfüllen bei den Bemerkungen */
var makeDocV245=makeDoc;makeDoc=function(a,typ,e){var d=makeDocV245.apply(this,arguments);try{var i=typ==='servicerapport'&&d&&d.snap&&d.snap.input;if(i&&e&&kostenOffen(e)){i.kostenOffen=1;var s=prWort(KOSTEN_SATZ,i.lang||'de');
    if(i.kr){}else if(i.besp)i.besp=Object.assign({},i.besp,{text:[i.besp.text,s].filter(Boolean).join(' ')});else{var v=i.values||i.v;if(v&&typeof v==='object')v.bemerkungen=[v.bemerkungen&&v.bemerkungen!=='–'?v.bemerkungen:'',s].filter(Boolean).join('\n')}}}catch(x){console.warn(x)}return d};
/* Beim Unterschreiben sieht der Kunde den Satz */
var sigOpenV245=Sig.open;Sig.open=function(){var r=sigOpenV245.apply(this,arguments);try{var t=document.getElementById('sigText'),e=E();if(t&&e&&kostenOffen(e))t.insertAdjacentHTML('beforeend',' <span>'+KOSTEN_SATZ+'</span>')}catch(x){}return r};

/* ---------- Ausführliches Formular: Titel zuerst, dann die Felder ---------- */
var renderSectionV245=renderSection;renderSection=function(){var r=renderSectionV245.apply(this,arguments);try{var el=document.getElementById('content');if(el)[].forEach.call(el.querySelectorAll('.sheet,.allsec'),function(S1){var h=null,vor=[],x=S1.firstElementChild;
    for(;x;x=x.nextElementSibling){if(x.tagName==='H1'){h=x;break}if(x.matches('.serv-head,.krseg,.awz'))continue;vor.push(x)}
    if(h&&/^Unterschrift$|^Zeit$/.test((h.textContent||'').trim())||h&&vor.length&&vor.every(function(y){return y.matches('.fld,.grid,.grp')})){var nach=h.nextElementSibling;vor.reverse().forEach(function(y){h.parentNode.insertBefore(y,h.nextSibling)});if(vor.length)h.classList.add('mitfeld')}})}catch(e){console.warn(e)}return r};

/* Menge: «−» ist bei 1 ausgegraut, statt nichts zu tun */
function mgAus(m){return (num(m||'1')||0)<=1?' disabled':''}
function mgStand(w){var q=w&&w.querySelector('input'),b=w&&w.querySelector('[data-d="-1"]');if(q&&b)b.disabled=(num(q.value||'1')||0)<=1}
document.addEventListener('input',function(ev){var t=ev.target,w=t&&t.closest&&t.closest('.matmg');if(w)mgStand(w)});
(function(){var st=document.createElement('style');st.textContent=
  '#sigLayer.compact .t p#sigText{-webkit-line-clamp:5}'+
  /* Kästen: links der Titel, rechts der Wert, beide auf einer Zeile */
  '.kfach.mat>summary,.kfach.mwk>summary,.kfach.krf>summary{min-height:56px;gap:12px}.kfach:is(.mat,.mwk)>summary .lab{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kfach:is(.mat,.mwk)>summary .ddsum{flex:0 0 auto;max-width:45%;font-weight:500;color:var(--ink)}'+
  '.matbox .kfach .ddbody,.mwbox .kfach .ddbody,.krf>.ddbody{max-height:none;overflow:visible;padding:4px 14px 14px}.matg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:end;margin:0 0 12px!important}.matg>.fld{margin:0;min-width:0}.matg>.wide{grid-column:1/-1}.matg input{width:100%;height:50px;box-sizing:border-box}.matmg input{height:auto!important}'+
  '.matmg{display:flex;align-items:stretch;height:50px;box-sizing:border-box;border:1px solid var(--line-strong);border-radius:14px;overflow:hidden;background:var(--field)}.matmg button{flex:0 0 44px;min-height:0;border:0;background:none;color:var(--ink);font:inherit;font-size:22px;line-height:1;cursor:pointer}.matmg button:disabled{opacity:.3;cursor:default}.matmg input{flex:1 1 0;min-width:0;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;text-align:center;padding:0 2px!important}'+
  '.matoff{align-self:end}.matoff .check{margin:0;min-height:50px;padding:0;border:0}.matz{margin:0 0 10px}.krf .matz:last-child,.mat .matz:last-child,.mwk .matz:last-child{margin-bottom:0}.zlz.rot,.zlz.rot .zl-i{color:var(--warn)}.zlz.rot>svg:last-child{visibility:hidden}.matneu{margin:18px 0 8px}.mathin{margin:0 0 12px}'+
  '.matk{display:flex;align-items:center;gap:8px;margin:0 0 12px}.matok{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:var(--ok);color:var(--surface)}.matok svg{width:13px;height:13px;stroke-width:3}'+
  '.kwl{border:1px solid var(--line);border-radius:14px;overflow:hidden}.kwz{padding:12px 14px;border-top:1px solid var(--line)}.kwz:first-child{border-top:0}.kwz b,.kwz small{display:block}.kwz small{color:var(--ink-3);margin-top:1px}.kwk{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-top:10px}.kwk .btn{justify-content:center}'+
  /* Kurzes Formular */
  '.krliste2{margin:0 0 12px}.krf{margin:0 0 10px;border-radius:16px}.krf>summary{padding:10px 14px}.krf>summary .lab{flex:0 1 auto;min-width:min-content;font-size:16.5px;font-weight:600}.krf>summary .ddsum{flex:1 1 0;min-width:0;display:block!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}.krf[open]>summary .ddsum{visibility:hidden}'+
  '.krp{position:relative;flex:none;display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;border:1.5px solid var(--line-strong);color:var(--ink-2);box-sizing:border-box}.krp i{font-style:normal;font-size:14px;font-weight:600;line-height:1}.krf>summary .krp svg{display:none;width:16px;height:16px;stroke-width:3;transform:none!important}.krf.ok .krp{border-color:var(--ok);background:var(--ok);color:var(--surface)}.krf.ok .krp i{display:none}.krf.ok>summary .krp svg{display:block}.krf[open]:not(.ok) .krp{border-color:var(--btn);background:var(--btn);color:var(--btn-ink,#fff)}'+
  '.krw{display:flex;justify-content:flex-end;margin:16px 0 0;padding:14px 0 0;border-top:1px solid var(--line)}.krw .btn{min-width:46%;justify-content:center}.krf .kruhr{justify-content:space-between;margin:0 0 14px}.krf .kruhr .btn{min-width:112px;justify-content:center;min-height:50px}.krf .check{margin:0;min-height:48px;padding:4px 0;border:0}.krf .krz{margin:0 0 8px}.krvl{margin:10px 0 0}.krvl>.ddbody{padding:0;border-top:1px solid var(--line)}.krvl .zl{margin:0;border:0;border-radius:0}.krvl .zlz>svg:last-child{display:none}.krf .grid:not(.matg){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:end}.krf .grid>.fld{margin:0;min-width:0}'+
  '.krja{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;padding:0;border:0;background:none;box-shadow:none}.krja button{min-height:52px;border:1.5px solid var(--line-strong)!important;border-radius:14px!important;background:var(--surface);color:var(--ink);font-weight:500}.krja button[aria-pressed="true"]{border-color:var(--btn)!important;background:var(--btn);color:var(--btn-ink,#fff)}'+
  '.krf .krfotos img{width:78px;height:78px}.krf .sig-preview{width:100%;min-height:104px}.krz2{margin-top:12px}.kr-lauf{color:var(--ok);font-weight:600}.krfort{margin:14px 0 0}.krkopf .krknopf{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;margin:0 0 4px}.krkopf .krknopf .btn{justify-content:center;padding-left:6px;padding-right:6px}.krkopf .note{margin:10px 0 0}'+
  'h1.mitfeld{margin-bottom:12px}.sheet>h1+.actions{margin-top:12px!important}.krseg,.awz:has(.krseg){margin:0 0 14px}.abpf{margin:0 0 6px}';document.head.appendChild(st)})();
