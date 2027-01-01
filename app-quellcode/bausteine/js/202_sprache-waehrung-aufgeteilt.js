/* ⟪Baustein firma246⟫ */
/* ===== 2.46: «Sprache & Währung» aufgeteilt (David, 1.1.2027, 11:51; ja um 12:05) =====
   Dort stehen nur noch Sprache und Währung. Land und Adresse, Vorwahl und Telefon, alle MWST-Angaben und die Bankkonten stehen bei den Firmenangaben, jedes an einer einzigen Stelle
   (12:10: «MWST könnte jetzt doppelt stehen»). Der Verzugszins anderer Länder steht bei «Fristen und Gebühren». Zahlen und Datum richten sich nach dem Land; eine Einstellung dafür gibt es nicht mehr. */
sprCardHTML=function(){var cur=settings().waehrung||CUR();
  return '<div class="card"><h2>Sprache und Währung</h2><label class="fld"><span class="lab">Sprache dieses Geräts</span><select data-sprw="lang" class="notr" style="font-family:system-ui,sans-serif">'+APP_LANGS.map(function(x){return '<option value="'+x[0]+'"'+(uiLang()===x[0]?' selected':'')+'>'+esc(x[1])+' · '+esc(sprNameIn(x[0],'language',x[2]))+'</option>'}).join('')+'</select></label>'+
    '<label class="fld"><span class="lab">Währung der Firma</span><select data-sprw="cur" class="notr"'+(isAdmin()?'':' disabled')+'>'+APP_CURS.map(function(c){return c[0]==='-'?'<option disabled>──────────</option>':'<option value="'+c[0]+'"'+(cur===c[0]?' selected':'')+'>'+c[0]+' · '+esc(sprNameIn(c[0],'currency',c[1]))+'</option>'}).join('')+'</select></label>'+
    '<p class="hint nocur" style="margin:6px 0 0">Die Sprache gilt für dieses Gerät, die Währung für die ganze Firma (nur der Admin ändert sie). Bestehende Dokumente behalten ihre Währung. Der Schweizer QR-Zahlteil geht nur mit CHF oder EUR.</p></div>'};
/* Zahlen und Datum: wie im Land der Firma üblich. Bestehende Dokumente behalten ihre Schreibweise (snap). */
zahlStilFirma=function(){var n=Date.now();if(ZSC.v&&n-ZSC.at<1500)return ZSC.v;var v='d';try{v=zahlStilLand(landOf(settings()))}catch(e){return 'd'}ZSC.v=v;ZSC.at=n;return v};
zahlStilDokFirma=function(){return zahlStilFirma()};
datStilFirma=function(){try{return datStilLand(landOf(settings()))}catch(e){return 'de'}};
datStilDokFirma=function(){return datStilFirma()};
/* ---------- Die Seite «Firmenangaben»: fünf Kästen, einer offen; zugeklappt steht der Wert darunter ---------- */
function fiFeld(html,wahl){var d=document.createElement('div');d.innerHTML=html;return d.querySelector('[data-sprw="'+wahl+'"]').closest('.fld')}
function fiSeite(html){var d=document.createElement('div'),s=settings(),L=mwSaetze(),K=[];d.innerHTML=html;
  function f(k){var i=d.querySelector('[data-set="'+k+'"]');return i?i.closest('.fld'):null}
  function kurz(x,t,mehr){var h=[].map.call(x.querySelectorAll('.fhint'),function(e){var q=e.querySelector('.qh'),z=q?q.dataset.qh:e.textContent;e.remove();return z.trim()}).filter(Boolean),l=x.querySelector('.lab');if(t)l.textContent=t;if(mehr)h=[mehr];if(h.length)l.insertAdjacentHTML('beforeend',qh(h.join(' ')));return x}
  function reihe(cls,A){var r=document.createElement('div');r.className='fig '+cls;A.forEach(function(x){if(x)r.appendChild(x)});return r}
  function karte(id,t,w,A){A=A.filter(Boolean);if(!A.length)return;var c=document.createElement('div');c.className='card';c.id=id;c.innerHTML='<h2>'+t+(w?'<small class="fiw">'+w+'</small>':'')+'</h2>';A.forEach(function(x){c.appendChild(x)});K.push(c)}
  function nr(x){return '<span class="notr">'+esc(x)+'</span>'}function fehlt(t){return '<span class="kasm">'+t+'</span>'}
  var land=document.createElement('div');land.innerHTML=landSelectHTML();var lf=land.querySelector('[data-sprw="land"]').closest('.fld'),pf=LAND_PFLICHT[LAND()],alt=document.createElement('div');[].slice.call(lf.querySelectorAll('.fhint'),pf?-2:99).forEach(function(e){e.remove()});kurz(lf,'Land');
  if(pf)lf.insertAdjacentHTML('beforeend','<span class="fhint" style="display:block;margin-top:6px">'+esc(pf)+'</span>');
  alt.innerHTML=zl([{act:'fd-ein',ic:I.upload,t:'Alte Rechnung einlesen'}],'matz');alt.style.marginTop='14px';
  var ort=[s.kPlz,s.kOrt].filter(Boolean).join(' ');karte('fiAdr','Name und Adresse',s.firma||ort?nr([s.firma,ort].filter(Boolean).join(', ')):fehlt('Fehlt noch'),[f('firma'),f('firmaZeile'),reihe('fi31',[f('kStrasse'),f('kHausnr')]),reihe('fi12',[f('kPlz'),f('kOrt')]),lf,f('adresse2'),alt]);
  karte('fiTel','Telefon, E-Mail, Webseite',nr([s.telefon,s.antwortMail].filter(Boolean).join(', ')),[reihe('fi11',[kurz(fiFeld(telCCSelectHTML(),'telcc'),'Vorwahl'),f('telefon')]),f('antwortMail'),f('web')]);
  var ws=fiFeld(mwSatzFeldHTML(),'saetze'),mw=f('mwst');if(mw)kurz(mw);kurz(ws,'',"Mit Strichpunkt getrennt. Sind weitere Sätze eingetragen, lässt sich der Satz pro Position wählen.");
  karte('fiMw','MWST',mwRate()>0?nr([mwRate()].concat(L.filter(function(x){return x!==mwRate()})).map(function(x){return String(x).replace('.',DZ())+' %'}).join(', ')):nr('0 %'),[reihe('fi11',[mw,f('uid')]),mwRate()>0?ws:null,f('mwstHinweis')]);
  var ib=f('iban'),B=[];for(var x=ib;x&&x.id!=='zlSet';x=x.nextElementSibling)B.push(x);var n=gdKonten().filter(function(k){return k.iban||k.n}).length;
  karte('fiBank','Bankkonten',!String(s.iban||'').trim()?fehlt('IBAN fehlt'):nr(gdIbanKurz(s.iban)+(n>1?' +'+(n-1):'')),B);
  var on=d.querySelector('#zlSet');if(on){var h3=on.querySelector('h3');if(h3)h3.remove()}
  var z=zlConf(),zw=[z.link?'Zahlungslink':'',z.kAdr?'Krypto':''].filter(Boolean);karte('fiOnl',kryMit()||z.kAdr?'Online bezahlen und Kryptowährung':'Online bezahlen',zw.length?zw.join(', '):'freiwillig',[on]);
  /* was ein anderer Baustein hier noch einträgt, geht nicht verloren */
  var rest=[].filter.call(d.querySelectorAll('.fld'),function(e){return e.querySelector('input,select,textarea')});if(rest.length&&K[0])rest.forEach(function(e){K[0].appendChild(e)});
  return K.map(function(c){return c.outerHTML}).join('')}
var adminSettingsHTMLV246=adminSettingsHTML;adminSettingsHTML=function(){var h=adminSettingsHTMLV246.apply(this,arguments);try{return fiSeite(h)||h}catch(e){console.error('Firmenangaben',e);return h}};
/* Verzugszins: in der Schweiz und in Liechtenstein gesetzlich, sonst bei den Fristen */
var einstTeilV246=einstTeil;einstTeil=function(was){var h=einstTeilV246.apply(this,arguments);if(was!=='fristen'||landCH())return h;try{var v=document.createElement('div'),i=h.indexOf('<label class="fld"><span class="lab">Rechnung verschicken spätestens');v.innerHTML=landSelectHTML();v=v.querySelector('[data-sprw="verzug"]');if(i>0&&v)h=h.slice(0,i)+v.closest('.fld').outerHTML+h.slice(i)}catch(e){console.warn(e)}return h};
/* Steuern pro Land (12:07): Was nur ein anderes Land betrifft, steht nicht da. Den deutschen Kassenexport nennt die App nur in Deutschland, die ESTV nur in der Schweiz. */
function ohneDSF(t){return LAND()==='DE'?t:t.replace(', Kassenexport DSFinV-K (ZIP)','').replace(', DSFinV-K (ZIP)','')}
function ohneESTV(t){return landCH()?t:String(t).replace('ESTV','Steuerverwaltung')}
var bilKListV246=bilKList;bilKList=function(){var L=bilKListV246.apply(this,arguments);return landCH()?L:L.map(function(k){return / \(ESTV\)$/.test(k.name||'')?Object.assign({},k,{name:ohneESTV(k.name)}):k})};
(function(){var st=document.createElement('style');st.textContent='.fiw{display:none}.card.zu>h2>.fiw{display:block;flex:1 0 100%;order:3;font-size:14.5px;font-weight:400;line-height:1.35;color:var(--ink-2);margin-top:-10px;overflow-wrap:anywhere}.card.falt:has(>h2>.fiw)>h2{flex-wrap:wrap}.fig{display:grid;gap:0 12px;align-items:end}.fig>.fld{min-width:0}.fi31{grid-template-columns:3fr 1fr}.fi12{grid-template-columns:1fr 2fr}.fi11{grid-template-columns:1fr 1fr}';document.head.appendChild(st)})();
