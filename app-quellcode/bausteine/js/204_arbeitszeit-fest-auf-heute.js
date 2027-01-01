/* ⟪Baustein uhr246⟫ */
/* ===== 2.46: Arbeitszeit fest auf «Heute» (David, 1.1.2027, 13:02, 13:03 und 13:14) =====
   Die Karte steht zuoberst, auch beim Admin. Morgens ist sie gross und gelb. Während der Arbeit ist sie ein schmaler grüner Balken mit Uhr, «Pause» und «Stopp»,
   der Pfeil öffnet den Rest; in der Pause ist sie grau. Danach steht wieder die ganze Übersicht da: heute, Woche, Monat.
   Dieselbe Karte steht in der Zeiterfassung. Die Knöpfe heissen «Arbeit starten», «Pause», «Weiter arbeiten», «Stopp». */
var UHK={auf:false};
/* Monatsname allein, in der Sprache der App (Januar, janvier …) */
function monWort(i){var l=uiLang()||'de',n=AW_MONL[i];return l==='de'?n:(uiMonat(n,l)||n)}
function kuStand(H){var hk=zeDayKind(H.iso,H.day,Auth.user.id),frei=!zeHasEntry(H.day)&&(hk==='frei'||hk==='schule');return {art:H.st==='arbeit'?'an':H.st==='pause'?'pause':H.st==='fertig'?'fertig':H.st==='code'?'code':frei?hk:'neu',hk:hk}}
function kuKnopf(p,ic,t,iso,cls){return '<button type="button" class="btn big'+(cls||'')+'" data-act="ze-punch" data-p="'+p+'" data-d="'+iso+'">'+ic+t+'</button>'}
function kuSaldo(m){return '<span class="notr'+(m<0?' kum':'')+'">'+hmSign(m)+'</span>'}
/* Woche und Monat: eine Zeile je Stand, antippen öffnet die Zeiterfassung */
function kuRest(uid,offen){if(S.view==='home'&&S.tab==='zeit')return '';var ym=curMonat(),m=zeMonth(uid,ym),w=zeWeekStats(uid);function z(t,s,ist,soll,sa){return {act:'ku-zeit',t:t,s:s,w:'<span><span class="notr">'+hm(ist)+'</span> <span>von</span> <span class="notr">'+hm(soll)+'</span></span>'+(sa==null?'':'<small><span>Saldo</span> '+kuSaldo(sa)+'</small>'),roh:1}}
  return zl([z('Diese Woche',null,w.ist,w.soll),z('<span class="notr">'+monWort(+ym.slice(5,7)-1)+'</span>',offen?'bis gestern':'bis heute',m.ist,m.sollBis,m.saldoBis)],'ku-m')}
function kuKarte(){var uid=Auth.user.id,X=pxLauf(uid)||pxPause(uid);if(X)return pxKarte(X);var H=zeHeute(uid),day=H.day,S0=kuStand(H),a=S0.art,soll=zeDaySoll(H.tag,day,uid),pa=zePausenMin(day),offen=false,lauf=a==='an'||a==='pause',auf=!lauf||UHK.auf,h,T=[],titel=H.gestern?'Schicht seit gestern':'Arbeitszeit heute';try{offen=!!zeHeuteOffenHint(uid)}catch(e){}
  var kopf='<div class="card kuhr nofalt ku-'+a+(lauf&&!auf?' ku-eng':'')+'" id="kUhr" data-tag="'+H.iso+'|'+H.tag+'">';
  if(lauf){h='<button type="button" class="ku-kopf" data-act="ku-auf" aria-expanded="'+auf+'"><span class="ku-s">'+(a==='an'?'läuft':'Pause')+'</span><b class="notr" id="'+(a==='an'?'k42Live':'k42Pause')+'">'+(a==='an'?hms(zeLiveSek(day)):hms(zePauseSek(day)))+'</b>'+I.chev+'</button>';
    T.push('<span><span>seit</span> <span class="notr">'+esc(day.beginn)+'</span></span>');if(a==='pause')T.push('<span><span>Arbeitszeit heute</span> <span class="notr">'+hm(Math.floor(zeLiveSek(day)/60))+'</span></span>');else if(pa)T.push('<span><span>Pause</span> <span class="notr">'+hm(pa)+'</span></span>');if(soll>0)T.push('<span><span>Sollzeit</span> <span class="notr">'+hm(soll)+'</span></span>');
    return kopf+h+(auf?'<p class="ku-i">'+T.join(' · ')+'</p>':'')+'<div class="k-punch">'+(a==='an'?kuKnopf('pause',I.pause,'Pause',H.tag):kuKnopf('weiter',I.play,'Weiter arbeiten',H.tag,' primary'))+kuKnopf('ende',I.stop,'Stopp',H.tag)+'</div>'+(auf?kuRest(uid,offen):'')+'</div>'}
  h='<div class="ku-k"><h2>'+titel+'</h2></div>';
  if(a==='fertig'){T.push('<span class="notr">'+esc(day.beginn+' – '+day.ende)+'</span>');if(pa)T.push('<span><span>Pause</span> <span class="notr">'+hm(pa)+'</span></span>');if(soll>0){T.push('<span><span>Sollzeit</span> <span class="notr">'+hm(soll)+'</span></span>');T.push(kuSaldo(zeArbeitMin(day)-soll))}return kopf+h+'<div class="ku-z notr">'+hm(zeArbeitMin(day))+'</div><p class="ku-i">'+T.join(' · ')+'</p>'+pxKnoepfe(uid,a)+kuRest(uid,offen)+'</div>'}
  if(a==='code')return kopf+h+'<p class="ku-t">'+esc(uiWort(zeCodeLabel(day.code)))+'</p>'+pxKnoepfe(uid,a)+kuRest(uid,offen)+'</div>';
  if(a==='schule')return kopf+h+'<p class="ku-t">Heute ist Schultag.</p>'+pxKnoepfe(uid,a)+kuRest(uid,offen)+'</div>';
  return kopf+h+'<p class="ku-i">'+(a==='frei'?'Heute nicht frei?':'<span>Heute noch nicht gestempelt</span>'+(soll>0?' · <span><span>Sollzeit</span> <span class="notr">'+hm(soll)+'</span></span>':''))+'</p><div class="k-punch">'+(a==='neu'?kuKnopf('kommen',I.play,'Arbeit starten',H.iso,' primary'):'<button type="button" class="btn big" data-act="px-start" data-v="extra">'+I.play+'Arbeit starten</button>')+'</div>'+pxKnoepfe(uid,a)+kuRest(uid,offen)+'</div>'}
konto42HTML=function(){return ''};
function kuOben(){if(!Auth.user||!braucht('zeit'))return '';var h=kuKarte();try{h+=zkMeineHTML()}catch(e){}return h}
/* Zuoberst auf «Heute», gleich unter dem Suchfeld; auch wenn sonst nur die ersten Schritte dastehen */
var dashHTMLV246u=dashHTML;dashHTML=function(){var h=dashHTMLV246u.apply(this,arguments);try{h=kuOben()+h}catch(e){console.warn('Uhr',e)}return h};
/* Zeiterfassung: dieselbe Karte statt einer zweiten Uhr */
zeStempelHTML=function(){return kuKarte()};
var k42TickV246=k42Tick;k42Tick=function(){try{if(!document.hidden&&Auth.user&&S.view==='home'){var K=document.getElementById('kUhr');if(K&&/^px:/.test(K.dataset.tag||''))return;var p=document.getElementById('k42Pause'),a=document.getElementById('k42Live'),H;if(K&&p&&!a){H=zeHeute(Auth.user.id);if(K.dataset.tag===H.iso+'|'+H.tag){if(H.st==='pause'){var t=hms(zePauseSek(H.day));if(p.textContent!==t)p.textContent=t}return}}}}catch(e){}return k42TickV246.apply(this,arguments)};
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ku-auf"],[data-act="ku-zeit"]');if(!b||b.disabled||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();
  if(b.dataset.act==='ku-auf'){UHK.auf=!UHK.auf;var K=document.getElementById('kUhr');if(K){var d=document.createElement('div');d.innerHTML=kuKarte();K.replaceWith(d.firstChild);try{uiApply(document.getElementById('kUhr'))}catch(e){}}return}
  if(S.tab==='zeit'&&S.view==='home')return;ZE_VIEW.user=Auth.user.id;ZE_VIEW.ym='';navTo('zeit')},true);
/* Nach «Stopp» ist die Übersicht wieder ganz da; am nächsten Morgen beginnt die Karte gross */
var zePunchV246=zePunch;zePunch=function(p){if(p==='kommen'||p==='ende')UHK.auf=false;return zePunchV246.apply(this,arguments)};
(function(){var st=document.createElement('style');st.textContent='.kuhr{--kuf:transparent;--kur:var(--line);background:linear-gradient(var(--kuf),var(--kuf)),var(--surface);border:1.5px solid var(--kur)}.ku-neu{--kuf:rgba(255,200,0,.30);--kur:#E0A800}.ku-an{--kuf:rgba(34,160,84,.20);--kur:#1F8A4C}.ku-pause{--kuf:rgba(110,122,128,.22);--kur:#7C868A}'+
  '.ku-eng{padding:10px 14px 12px}.ku-kopf{display:flex;align-items:center;gap:10px;width:100%;min-height:40px;padding:0;border:0;background:none;color:var(--ink);font:inherit;text-align:start;cursor:pointer}.ku-kopf b{font-size:30px;line-height:1.15;font-weight:600;font-variant-numeric:tabular-nums;margin-inline-start:auto}.ku-kopf>svg{width:22px;height:22px;flex:none;transition:transform .15s}.ku-kopf[aria-expanded=true]>svg{transform:rotate(180deg)}'+
  '.ku-kopf .ku-s{font-size:16px;font-weight:600;color:var(--ink)}.ku-an .ku-s::before{content:"";width:10px;height:10px;border-radius:50%;background:#1F8A4C}.ku-pause .ku-s::before{content:"";width:10px;height:10px;border-radius:2px;background:#7C868A}@media (prefers-reduced-motion:no-preference){.ku-an .ku-s::before{animation:kupuls 2s ease-in-out infinite}}'+
  '.kuhr .ku-i,.kuhr .ku-t{color:var(--ink)}.ku-fertig .ku-z{color:var(--ink)}.ku-eng .k-punch{margin:8px 0 0!important}.ku-eng .ku-i{display:none}.kuhr .kum{color:var(--warn)}.kuhr .k-punch .btn.big{min-height:48px}.ku-pause .k-punch{grid-template-columns:1.45fr 1fr!important;grid-auto-flow:row!important}.ku-m.zl{background:var(--surface)}';document.head.appendChild(st)})();
