/* ⟪Baustein mwst⟫ */

/* ===== 2.9.5: Mehrere MWST-Sätze pro Rechnung =====
   Jede Position kann einen eigenen Satz haben (p.vs, leer = Normalsatz der Firma). Ohne abweichende Sätze rechnet alles wie bisher.
   Bei gemischten Sätzen wird je Satz einzeln gerechnet (gleiche Rundungsregeln) und zusammengezählt; t.mix enthält die Aufteilung. */
var MW_LAND={IN:[5,40,0],CH:[2.6,3.8,0],LI:[2.6,3.8,0],IT:[10,5,4,0],DE:[7,0],AT:[13,10,0],ES:[10,4,0],FR:[10,5.5,2.1,0],BE:[12,6,0],NL:[9,0],PT:[13,6,0],PL:[8,5,0],HR:[13,5,0],RO:[11,0],GR:[13,6,0],HU:[18,5,0],CZ:[12,0],SK:[19,5,0],SI:[9.5,5,0],MK:[10,5,0],FI:[14,10,0],SE:[12,6,0],DK:[0],NO:[15,12,0],IS:[11,0],IE:[13.5,9,0],LU:[14,8,3,0],TR:[10,1,0],NG:[0],LY:[0],SA:[0],AE:[0],EG:[0],OM:[0],BH:[0],QA:[0],KW:[0],IQ:[0],JO:[0],LB:[0],MA:[10,0],DZ:[9,0],TN:[13,7,0],SD:[0],MR:[0],PS:[0],SY:[0],YE:[0],PH:[0],TW:[0],IR:[0],JP:[8,0],TH:[0],ZA:[0]};
function mwNum(v){if(v==null||v==='')return null;var n=+String(v).replace(',','.');return isFinite(n)&&n>=0&&n<=50?Math.round(n*100)/100:null}
function mwSaetze(){var st=settings(),base=mwRate(),L=null;
  if(Array.isArray(st.mwstSaetze))L=st.mwstSaetze.map(mwNum).filter(function(x){return x!=null});
  else{try{var lc=LAND();L=(lc==='CH'||lc==='LI')?[]:(MW_LAND[lc]||[]).slice()}catch(e){L=[]}}
  var o=[];L.forEach(function(x){if(x!==base&&o.indexOf(x)<0)o.push(x)});return o.sort(function(a,b){return b-a})}
function mwVorschlag(){var L=[];try{L=MW_LAND[LAND()]||[]}catch(e){}return L.length?'z. B. '+L.map(function(x){return rateTxt(x)}).join('; '):'z. B. 10; 4; 0'}
function mwVs(p,base){var v=p?mwNum(p.vs):null;return v==null?base:v}
/* Position mit eigenem Satz rechnen */
var posCalcV295=posCalc;
posCalc=function(p,rate){var v=p?mwNum(p.vs):null;if(v!=null)rate=v;else if(rate!=null&&!isFinite(+rate))rate=null;return posCalcV295(p,rate)};
var totalsV295=totals;
totals=function(re,rateOv){var base=rateOv!=null&&isFinite(+rateOv)?+rateOv:mwRate(),pos=(re&&re.positionen)||[],G={},keys=[];
  pos.forEach(function(p){var r=mwVs(p,base);if(!G[r]){G[r]=[];keys.push(r)}G[r].push(p)});
  if(keys.length<=1){var only=keys.length?keys[0]:base;var t1=totalsV295(re,only);return t1}
  keys.sort(function(a,b){return b-a});
  var parts=keys.map(function(r){var re2={};for(var k in re)re2[k]=re[k];re2.positionen=G[r];return {rate:r,t:totalsV295(re2,r)}});
  var S=function(f){return r2(parts.reduce(function(s,x){return s+(+x.t[f]||0)},0))};
  var raw=S('totalRaw'),mt=S('mwstTotal'),tot=runde5ab(raw);
  return {netto:S('netto'),rabatt:S('rabatt'),exkl:S('exkl'),mwst:S('mwst'),leist:S('leist'),mwstLeist:S('mwstLeist'),mwstTotal:mt,nettoTotal:r2(raw-mt),total:tot,totalRaw:raw,rundung:r2(tot-raw),
    offen:parts.reduce(function(s,x){return s+(x.t.offen||0)},0),hasP:parts.some(function(x){return x.t.hasP}),hasL:parts.some(function(x){return x.t.hasL}),rate:base,
    rabArb:S('rabArb'),rabPct:Math.max.apply(null,parts.map(function(x){return x.t.rabPct||0})),matBasis:S('matBasis'),aufschlag:S('aufschlag'),aufschlagPct:Math.max.apply(null,parts.map(function(x){return x.t.aufschlagPct||0})),matTot:S('matTot'),
    mix:parts.map(function(x){return {rate:x.rate,mwst:x.t.mwst,mwstL:x.t.mwstLeist,mwstTotal:x.t.mwstTotal,netto:x.t.nettoTotal,hasP:x.t.hasP,hasL:x.t.hasL}})}};
/* Aufteilung je Satz (auch ohne Mischung): [{rate,excl,vat}] */
function mwGruppen(t){if(t&&t.mix)return t.mix.map(function(x){return {rate:x.rate,excl:x.netto,vat:x.mwstTotal}});return [{rate:t.rate,excl:r2(t.nettoTotal),vat:r2(t.mwstTotal)}]}
/* Texte für App und PDF */
function mwPct(r,en){return rateTxt(r,en)+' %'}
function mwNoteTail(t,en){if(!t||!t.mix)return rateTxt(t.rate,en)+(en?' %: CHF ':t_(' %: CHF '))+chf(t.mwstTotal);
  return t.mix.map(function(x){return rateTxt(x.rate,en)+(en?' %: CHF ':t_(' %: CHF '))+chf(x.mwstTotal)}).join('; ')+(en?'; total CHF ':t_('; gesamt CHF '))+chf(t.mwstTotal)}
function mwNoteTailN(ts,en,sum){var mix=[];ts.forEach(function(t){(t.mix||[{rate:t.rate,mwstTotal:t.mwstTotal}]).forEach(function(x){var f=mix.filter(function(y){return y.rate===x.rate})[0];if(f)f.mwstTotal=r2(f.mwstTotal+x.mwstTotal);else mix.push({rate:x.rate,mwstTotal:x.mwstTotal})})});
  if(mix.length<2)return rateTxt(mix.length?mix[0].rate:ts[0].rate,en)+(en?' %: CHF ':t_(' %: CHF '))+chf(sum);
  mix.sort(function(a,b){return b.rate-a.rate});return mix.map(function(x){return rateTxt(x.rate,en)+(en?' %: CHF ':t_(' %: CHF '))+chf(x.mwstTotal)}).join('; ')+(en?'; total CHF ':t_('; gesamt CHF '))+chf(sum)}
function mwTotP(t,en,tot){if(!t.mix){tot((en?'VAT ':t_('MWST '))+rateTxt(t.rate,en)+' %',chf(t.mwst));return}
  t.mix.forEach(function(x){if(x.hasP||Math.abs(x.mwst)>0.004)tot((en?'VAT ':t_('MWST '))+rateTxt(x.rate,en)+' %',chf(x.mwst))})}
function mwHtmlP(t){if(!t.mix)return '<span>MWST '+rateTxt(t.rate)+' % auf Geräte und Material</span><b>'+chf(t.mwst)+'</b>';
  return t.mix.filter(function(x){return x.hasP||Math.abs(x.mwst)>0.004}).map(function(x){return '<span>MWST '+rateTxt(x.rate)+' % auf Geräte und Material</span><b>'+chf(x.mwst)+'</b>'}).join('')}
function mwHtmlT(t){if(!t.mix)return '<span class="tnote">Im Total enthaltene MWST '+rateTxt(t.rate)+' %</span><b class="tnote">CHF '+chf(t.mwstTotal)+'</b>';
  return t.mix.map(function(x){return '<span class="tnote">Im Total enthaltene MWST '+rateTxt(x.rate)+' %</span><b class="tnote">CHF '+chf(x.mwstTotal)+'</b>'}).join('')}
/* MWST-Abrechnung: je Satz */
var reSteuerV295=reSteuer;
reSteuer=function(re){var o=reSteuerV295.apply(this,arguments);if(!o)return o;try{var t=totals(re);if(t.mix)o.mix=t.mix.map(function(x){return {rate:x.rate,netto:x.netto,mwst:x.mwstTotal}})}catch(e){}return o};
/* Auswahl in der Position */
var mwSelHTMLV295=mwSelHTML;
mwSelHTML=function(attrs,p,dis){var h=mwSelHTMLV295.apply(this,arguments),L=mwSaetze(),v=p?mwNum(p.vs):null;
  if(!L.length&&(v==null||v===mwRate()))return h;if(v!=null&&L.indexOf(v)<0&&v!==mwRate())L=L.concat([v]);
  var a2=String(attrs).replace(/"mw"/,'"vs"');if(a2===attrs)return h;
  return h+'<select class="mwsel vssel" '+a2+' aria-label="MWST-Satz"'+(dis?' disabled':'')+' style="margin-top:4px"><option value=""'+(v==null||v===mwRate()?' selected':'')+'>'+esc('Satz '+rateTxt(mwRate())+' %')+'</option>'+
    L.map(function(x){return '<option value="'+x+'"'+(v===x&&x!==mwRate()?' selected':'')+'>'+esc('Satz '+rateTxt(x)+' %')+'</option>'}).join('')+'</select>'};
/* Einstellung: weitere Sätze (Admin › Sprache & Währung) */
function mwSatzFeldHTML(){var st=settings(),ad=isAdmin(),L=mwSaetze();
  return '<label class="fld"><span class="lab">Weitere MWST-Sätze (%)</span><input data-sprw="saetze" class="notr" inputmode="decimal" value="'+esc(L.map(function(x){return rateTxt(x)}).join('; '))+'"'+(ad?'':' disabled')+' placeholder="'+esc(mwVorschlag())+'">'+
    '<span class="fhint">'+esc('Normalsatz '+rateTxt(mwRate())+' % (Admin › Firma). Mit Strichpunkt getrennt. Sind weitere Sätze eingetragen, lässt sich der Satz pro Position wählen.')+'</span></label>'}
var sprCardHTMLV295=sprCardHTML;
sprCardHTML=function(){var h=sprCardHTMLV295.apply(this,arguments),k='<label class="fld"><span class="lab">Ländervorwahl der Firma</span>',i=h.indexOf(k);if(i<0)return h;return h.slice(0,i)+mwSatzFeldHTML()+h.slice(i)};
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.sprw!=='saetze'||!isAdmin())return;
  var parts=String(t.value||'').split(/[;\s]+/).filter(Boolean),L=[],bad=[];parts.forEach(function(x){var n=mwNum(x);if(n==null)bad.push(x);else if(L.indexOf(n)<0)L.push(n)});
  if(bad.length){toast('Ungültiger MWST-Satz · '+bad.join(', '));return}
  var s=settings(),alt=JSON.stringify(s.mwstSaetze||null);s.mwstSaetze=L;saveSettings(s);settings();audit('MWST-Sätze: '+alt+' → '+JSON.stringify(L));toast('MWST-Sätze gespeichert');stay()});
/* App-Zusammenfassung: Zeilen je Satz */
var totHTMLV295=totHTML;
totHTML=function(t,o){var h=totHTMLV295.apply(this,arguments);if(!t||!t.mix)return h;
  h=h.replace(/<span>MWST [\d.,]+ % auf Geräte und Material<\/span><b>[^<]*<\/b>/,function(){return mwHtmlP(t)});
  h=h.replace(/<span class="tnote">Im Total enthaltene MWST [\d.,]+ %<\/span><b class="tnote">[^<]*<\/b>/,function(){return mwHtmlT(t)});return h};
/* MWST-Abrechnung: Umsatz und Steuer je Satz */
var steuerDatenV295=steuerDaten;
steuerDaten=function(jahr,meth){var o=steuerDatenV295.apply(this,arguments);meth=o.meth;var S={},any=false;
  recs('auftrag').forEach(function(a){var re=a.rechnung,st=reSteuer(re);if(!st)return;var dIso=reZaehlDatum(re,meth);if(!dIso)return;var d=new Date(dIso+'T12:00:00');if(d.getFullYear()!==jahr)return;
    (st.mix||[{rate:st.rate,netto:st.netto,mwst:st.mwst}]).forEach(function(x){if(st.mix)any=true;var rk=rateTxt(x.rate);S[rk]=S[rk]||{netto:0,mwst:0};S[rk].netto+=x.netto;S[rk].mwst+=x.mwst})});
  if(any){for(var k in S){S[k].netto=r2(S[k].netto);S[k].mwst=r2(S[k].mwst)}o.saetze=S}return o};

