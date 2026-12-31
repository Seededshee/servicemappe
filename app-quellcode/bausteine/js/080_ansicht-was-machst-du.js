/* ⟪Baustein ansicht225⟫ */
/* ===== 2.25: Ansicht «Was machst du?» (Solo-Modus) =====
   Leitsatz: weniger zeigen, nicht weniger können. Beim ersten Start (neue Firma, Admin) fragt «Heute»: allein oder
   mit Mitarbeitenden, und was zur Arbeit gehört. Danach zeigen Menü und «Neu erfassen» nur das Passende.
   Ausgeblendete Bereiche stehen unter «Mehr» (Handy: Seite Mehr, Computer: Eintrag Mehr in der Seitenleiste).
   Ändern und alles wieder zeigen: Einstellungen › Ansicht. Gespeichert pro Person und Gerät (wie der Bereich). */
(function(){var st=document.createElement('style');st.textContent=
  '.anscard .seg{margin-top:2px}.anscard .grp{margin:0 0 18px}.anscard .actions{margin-top:4px}'+
  '.mgrp{margin:22px 4px 6px;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-3)}'+
  '.mgrp+p.hint{margin:0 4px 8px}';
  document.head.appendChild(st)})();

var ANS_ARBEIT=[['service','Service beim Kunden'],['werkstatt','Reparatur in der Werkstatt'],['montage','Montage und Installation'],['laden','Verkauf im Laden'],['bestellung','Bestellungen für Kunden']];
var ANS_BEREICHE=[['docs','Dokumente'],['mail','E-Mail'],['spesen','Spesen'],['zeit','Zeiterfassung'],['katalog','Katalog']];
var ANS_KIND={SF:'service',SR:'service',WR:'werkstatt',IA:'montage',verkauf:'laden',bestellung:'bestellung'};
var ANS_W=null;   /* Entwurf der Willkommenskarte, bis «Übernehmen» */
function ansUid(){return (Auth.user&&Auth.user.id)||''}
function ansicht(){var o=null;try{o=JSON.parse(lsGet('davidsapp.ansicht.'+ansUid())||'null')}catch(e){}
  if(!o||typeof o!=='object')return {gesetzt:false,allein:null,arbeit:[],aus:[]};
  return {gesetzt:true,allein:o.allein===true?true:(o.allein===false?false:null),arbeit:Array.isArray(o.arbeit)?o.arbeit:[],aus:Array.isArray(o.aus)?o.aus:[]}}
function ansSpeichern(o){lsSet('davidsapp.ansicht.'+ansUid(),JSON.stringify({allein:o.allein,arbeit:o.arbeit||[],aus:o.aus||[],at:Date.now()}))}
function ansAusVon(allein,arbeit){var aus=[];if(allein===true)aus.push('spesen','zeit');
  if(arbeit.length&&arbeit.indexOf('laden')<0&&arbeit.indexOf('bestellung')<0)aus.push('katalog');return aus}
function ansAus(t){var A=ansicht();return A.gesetzt&&A.aus.indexOf(t)>=0}

/* Menü: Ausgeblendetes weg, dafür «Mehr» (am Computer) */
var navListV225=navList;
navList=function(){var L=navListV225.apply(this,arguments),weg=0;
  L=L.filter(function(x){if(ansAus(x[0])){weg++;return false}return true});
  if(weg&&!L.some(function(x){return x[0]==='mehr'}))L=L.concat([['mehr','Mehr','grid']]);return L};
/* Seite «Mehr»: ausgeblendete Bereiche gesammelt unten */
var mehrHTMLV225=mehrHTML;
mehrHTML=function(){var h=mehrHTMLV225.apply(this,arguments),A=ansicht();if(!A.gesetzt||!A.aus.length)return h;var weg=[];
  A.aus.forEach(function(t){h=h.replace(new RegExp('<button class="mrow" data-act="nav" data-t="'+t+'"[^>]*>[\\s\\S]*?<\\/button>'),function(m){weg.push(m);return ''})});
  if(!weg.length)return h;
  var grp='<h3 class="mgrp">Ausgeblendet</h3><p class="hint">Wieder ins Menü: Einstellungen › Ansicht.</p>'+weg.join('');
  var i=h.lastIndexOf('</div>');return i>0?h.slice(0,i)+grp+h.slice(i):h+grp};
/* Heute: Bereich-Wahl nur im Team */
var berWechselHTMLV225=berWechselHTML;
berWechselHTML=function(){if(ansicht().allein===true)return '';return berWechselHTMLV225.apply(this,arguments)};

/* «Neu erfassen», «Laden», «Servicegang»: nur Kacheln der eigenen Arbeit (nie alle weg) */
function ansKacheln(){var A=ansicht();if(!A.gesetzt||!A.arbeit.length)return;var d=document.querySelector('#scrim .dialog');if(!d)return;
  [].forEach.call(d.querySelectorAll('.tiles'),function(g){var T=[].slice.call(g.querySelectorAll('.tile')),weg=T.filter(function(t){var w=ANS_KIND[t.getAttribute('data-k')||t.getAttribute('data-type')];return w&&A.arbeit.indexOf(w)<0});
    if(weg.length&&weg.length<T.length)weg.forEach(function(t){t.hidden=true})});
  var ar=A.arbeit,lad=d.querySelector('.nfwege [data-act="nf-laden"]');
  if(lad&&!ar.some(function(x){return x==='laden'||x==='bestellung'||x==='werkstatt'})){lad.setAttribute('data-act','nf-kind');lad.setAttribute('data-k','telefon');
    lad.innerHTML=(I.phone||'')+'<b>Kundenanfrage</b><span>'+(braucht('pend')?'Telefonanfrage, Rückruf, Support oder Reklamation.':'Anruf oder Anliegen festhalten.')+'</span>'}
  var sg=d.querySelector('.nfwege [data-act="nf-sg"]');if(sg&&!ar.some(function(x){return x==='service'||x==='werkstatt'||x==='montage'}))sg.hidden=true}
[['newDialog'],['ladenDialog'],['sgWahlDialog']].forEach(function(n){try{var f=window[n[0]];if(typeof f!=='function')return;
  window[n[0]]=function(){var r=f.apply(this,arguments);try{ansKacheln()}catch(e){console.warn(e)}return r}}catch(e){}});

/* Fragen (Willkommen und Einstellungen) */
function ansFragenHTML(W,pfx){
  return '<div class="grp"><span class="lab">Arbeitest du allein?</span><div class="seg">'+
    [['ja','Ja, allein'],['nein','Mit Mitarbeitenden']].map(function(o){return '<button type="button" data-act="ans-allein" data-p="'+pfx+'" data-v="'+o[0]+'" aria-pressed="'+(W.allein===(o[0]==='ja'))+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
    '<div class="grp"><span class="lab">Was gehört zu deiner Arbeit?</span><span class="fhint">Mehrere möglich.</span><div class="seg">'+
    ANS_ARBEIT.map(function(o){return '<button type="button" data-act="ans-arbeit" data-p="'+pfx+'" data-v="'+o[0]+'" aria-pressed="'+(W.arbeit.indexOf(o[0])>=0)+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
    (pfx==='w'&&typeof ARB_BRANCHEN!=='undefined'?'<div class="grp"><span class="lab">Woran arbeitest du?</span><span class="fhint">Passende Arbeiten zum Antippen. Später selbst ergänzen: Einstellungen › Arbeiten zum Antippen.</span><div class="seg">'+
      ARB_BRANCHEN.map(function(o){return '<button type="button" data-act="ans-br" data-p="w" data-v="'+o[0]+'" aria-pressed="'+((W.branchen||[]).indexOf(o[0])>=0)+'">'+o[1]+'</button>'}).join('')+'</div></div>':'')}
function ansNeueFirma(){return !recs('auftrag').some(function(a){return !a.probe})}
function ansWillkommenHTML(){
  if(!Auth.user||!isAdmin()||ansicht().gesetzt||lsGet('davidsapp.ansicht.spaeter.'+ansUid())||!ansNeueFirma())return '';
  var W=ANS_W||(ANS_W={allein:null,arbeit:[],branchen:[]});
  return '<div class="card anscard" id="ansWillkommen"><h2>Willkommen! Was machst du?</h2>'+
    '<p class="hint" style="margin:0 0 14px">Die App zeigt dann nur, was du brauchst. Alles andere bleibt unter «Mehr» erreichbar.</p>'+ansFragenHTML(W,'w')+
    '<div class="actions"><button type="button" class="btn primary" data-act="ans-ok">'+I.check+'Übernehmen</button><button type="button" class="btn ghost" data-act="ans-spaeter">Später</button></div></div>'}
var dashHTMLV225=dashHTML;
dashHTML=function(){var h=dashHTMLV225.apply(this,arguments);try{if(ansicht().allein===true)h=h.replace(/<div class="note vtnote">[\s\S]*?<\/div>/,'');h=ansWillkommenHTML()+h}catch(e){console.warn(e)}return h};

/* Einstellungen › Ansicht */
function ansKarteHTML(){var A=ansicht(),W=A.gesetzt?A:{allein:null,arbeit:[],aus:[]};
  return '<div class="card anscard" id="ansKarte"><h2>Ansicht</h2><p class="hint" style="margin:0 0 14px">Nur zeigen, was du brauchst. Gilt für dich auf diesem Gerät.'+qh('Ausgeblendete Bereiche stehen unter «Mehr». Es geht nichts verloren, und alles lässt sich wieder einblenden.')+'</p>'+
    ansFragenHTML(W,'e')+
    '<div class="grp"><span class="lab">Im Menü zeigen</span><div class="seg">'+ANS_BEREICHE.filter(function(o){return brauchtTab(o[0])}).map(function(o){return '<button type="button" data-act="ans-ber" data-v="'+o[0]+'" aria-pressed="'+(W.aus.indexOf(o[0])<0)+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
    (A.gesetzt?'<div class="actions"><button type="button" class="btn" data-act="ans-alles">Alles zeigen</button></div>':'')+'</div>'}
var einstHTMLV225=einstHTML;
einstHTML=function(){var h=einstHTMLV225.apply(this,arguments),c='';try{c=ansKarteHTML()}catch(e){console.warn(e)}
  var k='<div class="setgrid">',i=h.indexOf(k);return i>=0?h.slice(0,i+k.length)+c+h.slice(i+k.length):c+h};

document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="ans-"]');if(!b||b.disabled||!Auth.unlocked)return;
  ev.preventDefault();ev.stopPropagation();var act=b.dataset.act,p=b.dataset.p||(act==='ans-ok'||act==='ans-spaeter'?'w':'e'),A=ansicht();
  var W=p==='w'?(ANS_W||(ANS_W={allein:null,arbeit:[]})):(A.gesetzt?A:{allein:null,arbeit:[],aus:[]});
  if(act==='ans-br'){W.branchen=W.branchen||[];var bv=b.dataset.v,bi=W.branchen.indexOf(bv);if(bi>=0)W.branchen.splice(bi,1);else W.branchen.push(bv);stay();return}
  if(act==='ans-allein'||act==='ans-arbeit'){
    if(act==='ans-allein')W.allein=b.dataset.v==='ja';
    else{var v=b.dataset.v,i=W.arbeit.indexOf(v);if(i>=0)W.arbeit.splice(i,1);else W.arbeit.push(v)}
    if(p==='e'){W.aus=ansAusVon(W.allein,W.arbeit).concat((W.aus||[]).filter(function(t){return t==='docs'||t==='mail'}));ansSpeichern(W)}
    stay();return}
  if(act==='ans-ok'){if(W.allein==null&&!W.arbeit.length&&!(W.branchen&&W.branchen.length)){toast('Bitte zuerst etwas auswählen.');return}
    ansSpeichern({allein:W.allein,arbeit:W.arbeit,aus:ansAusVon(W.allein,W.arbeit)});
    try{if(W.branchen&&W.branchen.length&&isAdmin()&&typeof arbSpeichern==='function')arbSpeichern(W.branchen)}catch(e){console.warn(e)}
    ANS_W=null;render();toast('Ansicht gespeichert. Ändern: Einstellungen › Ansicht.');return}
  if(act==='ans-spaeter'){lsSet('davidsapp.ansicht.spaeter.'+ansUid(),String(Date.now()));ANS_W=null;render();return}
  if(act==='ans-ber'){var t=b.dataset.v,aus=(W.aus||[]).slice(),j=aus.indexOf(t);if(j>=0)aus.splice(j,1);else aus.push(t);
    ansSpeichern({allein:W.allein,arbeit:W.arbeit||[],aus:aus});render();return}
  if(act==='ans-alles'){try{localStorage.removeItem('davidsapp.ansicht.'+ansUid())}catch(e){}lsSet('davidsapp.ansicht.spaeter.'+ansUid(),String(Date.now()));render();toast('Alles wird wieder gezeigt.');return}
},true);

