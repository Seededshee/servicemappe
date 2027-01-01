/* ⟪Baustein prozent246⟫ */
/* ===== 2.46: Teilzahlung und Vorauszahlung mit frei wählbarem Prozentsatz (David, 1.1.2027, 08:49: «Nicht nur 50%») =====
   Vorgeschlagen wird der zuletzt benutzte Satz, am Anfang 50 %. Im Laden merkt ihn sich der Verkauf (verkauf.teilPz), beim Auftrag die Vorauszahlung (pct), bei der Zahlung im Laden zahlungen[].pz. */
function pzGut(x){var n=Math.round(parseFloat(String(x==null?'':x).replace(',','.'))||0);return n>0&&n<100?n:0}
function pzStd(){return pzGut(lsGet('davidsapp.teilPz'))||50}
function pzMerken(n){if(pzGut(n))lsSet('davidsapp.teilPz',String(n))}
function vkPz(a){var v=(a&&a.verkauf)||{};return pzGut(v.teilPz)||((v.zahlungen||[]).some(function(z){return z.typ==='teil'||z.typ==='anzahlung'})?50:pzStd())}
function pzFeld(attr,n){return '<label class="fld pzf"><span class="lab">Prozentsatz</span><span class="kasf"><input '+attr+'="1" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="'+n+'"><b class="notr">%</b></span></label>'}
/* ---------- Auftrag: Vorauszahlung ---------- */
vzSetPct=function(a,p){var v=vzV(a),alt=+v.pct||0;p=+p>=100?100:pzGut(p);v.pct=p;v.at=Date.now();v.von=userName();if(p&&p<100)pzMerken(p);
  if(alt!==p)try{logEvent(a,'Vorauszahlung: '+(p?(p>=100?'ganzer Betrag':p+' %'):'keine'))}catch(e){}touch(a,{now:true});vzSyncRe(a)};
var vzCardHTMLV246=vzCardHTML;vzCardHTML=function(a){var h=vzCardHTMLV246.apply(this,arguments);if(!h||h.indexOf('data-act="vz-pct"')<0)return h;try{var p=vzPct(a),t=p>0&&p<100?p:0,d=document.createElement('div'),b;d.innerHTML=h;b=d.querySelector('[data-act="vz-pct"][data-v="50"]');if(!b)return h;
    b.dataset.v=String(t||pzStd());b.textContent=(t||pzStd())+' %';b.setAttribute('aria-pressed',String(!!t));if(t&&a.status!=='abgeschlossen')b.closest('.seg').insertAdjacentHTML('afterend',pzFeld('data-vzp',t));return d.innerHTML}catch(e){console.warn(e);return h}};
/* die Vorschläge «50 % Vorauszahlung» nennen den üblichen Satz */
function pzKnopf(h){var n=pzStd();return n===50?h:String(h).replace(/data-v="50">50 % Vorauszahlung/g,'data-v="'+n+'">'+n+' % Vorauszahlung')}
var naechsteSchritteV246=naechsteSchritte;naechsteSchritte=function(){return pzKnopf(naechsteSchritteV246.apply(this,arguments))};
var vzFrageV246=vzFrage;vzFrage=function(a){var r=vzFrageV246.apply(this,arguments),b=document.querySelector('#scrim [data-act="vz-frage"][data-v="50"]'),n=pzStd();if(b&&n!==50){b.dataset.v=String(n);b.textContent=n+' % Vorauszahlung'}return r};
/* ---------- Laden: Zahlung auf Quittung, Rechnung und Brief ---------- */
vkZahlLabel=function(z){var art=vkZaWort(z),d=z.datum?', '+fmtDate(z.datum):'';return z.typ==='anzahlung'?'Anzahlung für Lieferung à '+(pzGut(z.pz)||50)+' % erhalten ('+art+d+')':(z.typ==='teil'?'Teilzahlung bereits dankend erhalten im Shop ('+art+d+')':'Bereits bezahlt im Shop ('+art+d+')')};
function pzBrief(t,a){var n=vkPz(a);return n===50?t:String(t).replace(/50/g,String(n))}
/* in den Sprachen der Kunden steht der Satz mit 50: dieselbe Übersetzung, die Zahl wird eingesetzt */
var docTxtLV246=docTxtL;docTxtL=function(s){var m=/^(Anzahlung für Lieferung à )(\d{1,2})( % erhalten \()/.exec(String(s||''));if(!m||m[2]==='50')return docTxtLV246.apply(this,arguments);return String(docTxtLV246.call(this,m[1]+'50'+m[3]+s.slice(m[0].length))).replace('50',m[2])};
document.addEventListener('change',function(ev){var t=ev.target,d=t&&t.dataset,a,n;if(!d||!(d.vzp||d.vkpz)||!Auth.unlocked)return;a=A();n=pzGut(t.value);if(!a)return;if(!n){t.value=String(d.vzp?vzPct(a):vkPz(a));toast('Bitte eine Zahl von 1 bis 99 eintragen.');return}
  if(d.vzp)vzSetPct(a,n);else if(a.verkauf){a.verkauf.teilPz=n;pzMerken(n);touch(a,{now:true})}vkRefresh()});
(function(){var st=document.createElement('style');st.textContent='.vkrow .vkaus{grid-column:1/-1}.vkrow .vkp{grid-column:1/3;justify-self:start;font-size:17px}.vkrow .chip{grid-column:3}.pzf{max-width:220px;margin:10px 0 0}.pzf .kasf{padding:0 14px 0 0}.pzf .kasf input{padding-inline-start:14px}';document.head.appendChild(st)})();
