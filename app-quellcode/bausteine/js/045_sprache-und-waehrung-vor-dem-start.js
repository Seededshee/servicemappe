/* ⟪Baustein etappe1⟫ */

/* ===== 2.4: Sprache und Währung vor dem Start =====
   Beim ersten Start (auch nach einem Update) wählt man auf jedem Gerät zuerst die Sprache. Die Sprache schlägt die
   Währung vor; diese gilt für die Firma und lässt sich in den Einstellungen ändern. */
/* Nur Sprachen, die fertig umgesetzt sind (Oberfläche und Kundendokumente). Neue Sprache: hier, in LAND_SPR (land.js) und im README ergänzen. */
var APP_LANGS=[
 ['de','Deutsch','Deutsch','CHF'],['en','English','Englisch','EUR'],['fr','Français','Französisch','CHF'],['it','Italiano','Italienisch','CHF'],
 ['es','Español','Spanisch','EUR'],['nl','Nederlands','Niederländisch','EUR'],['fi','Suomi','Finnisch','EUR'],['hr','Hrvatski','Kroatisch','EUR'],
 ['tr','Türkçe','Türkisch','TRY'],['ru','Русский','Russisch','RUB'],['ar','العربية','Arabisch','LYD'],['hi','हिन्दी','Hindi','INR'],
 ['ha','Hausa','Hausa','NGN'],['yo','Yorùbá','Yoruba','NGN'],['ig','Igbo','Igbo','NGN'],['pl','Polski','Polnisch','PLN'],['tl','Filipino','Filipino','PHP'],['zh','中文（繁體）','Chinesisch (traditionell)','TWD'],['fa','فارسی','Persisch','IRR'],['sv','Svenska','Schwedisch','SEK'],['nb','Norsk','Norwegisch','NOK'],['is','Íslenska','Isländisch','ISK'],['cs','Čeština','Tschechisch','CZK'],['sk','Slovenčina','Slowakisch','EUR'],['sl','Slovenščina','Slowenisch','EUR'],['mk','Македонски','Mazedonisch','MKD'],['ja','日本語','Japanisch','JPY'],['th','ไทย','Thailändisch','THB'],['af','Afrikaans','Afrikaans','ZAR'],['zu','isiZulu','isiZulu','ZAR'],['st','Sesotho','Sesotho','ZAR'],['xh','isiXhosa','isiXhosa','ZAR']];
var APP_CURS=[['CHF','Schweizer Franken'],['EUR','Euro'],['USD','US-Dollar'],['GBP','Britisches Pfund'],['SEK','Schwedische Krone'],['NOK','Norwegische Krone'],['DKK','Dänische Krone'],
 ['ISK','Isländische Krone'],['PLN','Polnischer Złoty'],['CZK','Tschechische Krone'],['HUF','Ungarischer Forint'],['RON','Rumänischer Leu'],['BAM','Bosnische Mark'],['RSD','Serbischer Dinar'],
 ['ALL','Albanischer Lek'],['TRY','Türkische Lira'],['RUB','Russischer Rubel'],['UAH','Ukrainische Hrywnja'],['IRR','Iranischer Rial'],['INR','Indische Rupie'],['CNY','Chinesischer Yuan'],
 ['JPY','Japanischer Yen'],['KRW','Südkoreanischer Won'],['VND','Vietnamesischer Dong'],['THB','Thailändischer Baht'],['AED','VAE-Dirham'],['CAD','Kanadischer Dollar'],['AUD','Australischer Dollar']];
APP_CURS=APP_CURS.concat([['-','']],[['AFN',null],['AMD',null],['AOA',null],['ARS',null],['AWG',null],['AZN',null],['BBD',null],['BDT',null],['BGN',null],['BHD',null],['BIF',null],['BMD',null],['BND',null],['BOB',null],['BRL',null],['BSD',null],['BTN',null],['BWP',null],['BYN',null],['BZD',null],['CDF',null],['CLP',null],['COP',null],['CRC',null],['CUP',null],['CVE',null],['DJF',null],['DOP',null],['DZD',null],['EGP',null],['ERN',null],['ETB',null],['FJD',null],['FKP',null],['GEL',null],['GHS',null],['GIP',null],['GMD',null],['GNF',null],['GTQ',null],['GYD',null],['HKD',null],['HNL',null],['HTG',null],['IDR',null],['ILS',null],['IQD',null],['JMD',null],['JOD',null],['KES',null],['KGS',null],['KHR',null],['KMF',null],['KPW',null],['KWD',null],['KYD',null],['KZT',null],['LAK',null],['LBP',null],['LKR',null],['LRD',null],['LSL',null],['LYD',null],['MAD',null],['MDL',null],['MGA',null],['MKD',null],['MMK',null],['MNT',null],['MOP',null],['MRU',null],['MUR',null],['MVR',null],['MWK',null],['MXN',null],['MYR',null],['MZN',null],['NAD',null],['NGN',null],['NIO',null],['NPR',null],['NZD',null],['OMR',null],['PAB',null],['PEN',null],['PGK',null],['PHP',null],['PKR',null],['PYG',null],['QAR',null],['RWF',null],['SAR',null],['SBD',null],['SCR',null],['SDG',null],['SGD',null],['SHP',null],['SLE',null],['SOS',null],['SRD',null],['SSP',null],['STN',null],['SVC',null],['SYP',null],['SZL',null],['TJS',null],['TMT',null],['TND',null],['TOP',null],['TTD',null],['TWD',null],['TZS',null],['UGX',null],['UYU',null],['UZS',null],['VED',null],['VES',null],['VUV',null],['WST',null],['XAF',null],['XCD',null],['XCG',null],['XOF',null],['XPF',null],['YER',null],['ZAR',null],['ZMW',null],['ZWG',null]]);
function langInfo(c){for(var i=0;i<APP_LANGS.length;i++)if(APP_LANGS[i][0]===c)return APP_LANGS[i];return null}
function uiLang(){var l=lsGet('davidsapp.uilang')||null;if(l&&!langInfo(l))return 'en';return l}
var CURC={v:null,at:0};
function CUR(){var n=Date.now();if(CURC.v&&n-CURC.at<1500)return CURC.v;var w=null;try{w=Store.cases.get('settings')?settings().waehrung:null}catch(e){}
  CURC.v=w||lsGet('davidsapp.waehrung')||'CHF';CURC.at=n;return CURC.v}
function curFD(c){try{return new Intl.NumberFormat('en',{style:'currency',currency:c}).resolvedOptions().maximumFractionDigits}catch(e){return 2}}
/* Betragsformat: Währungen ohne Rappen (JPY, KRW, VND, ISK …) ohne Nachkommastellen */
var chfV24=chf;
chf=function(n){var c=CURX||CUR();if(c!=='CHF'&&curFD(c)===0){n=Math.round(+n||0);return n.toLocaleString('de-CH',{minimumFractionDigits:0,maximumFractionDigits:0})}return chfV24.apply(this,arguments)};
/* Währung im Dokument: Dokumente merken sich ihre Währung; ältere sind CHF */
var CURX=null;
var makeDocV24=makeDoc;
makeDoc=function(){var d=makeDocV24.apply(this,arguments);try{if(d&&d.snap&&!d.snap.cur)d.snap.cur=CUR()}catch(e){}return d};
var docBytesV24=docBytes;
docBytes=async function(d){var p=CURX;CURX=(d&&d.snap&&d.snap.cur)||'CHF';try{return await docBytesV24.apply(this,arguments)}finally{CURX=p}};
(function(){var pc=pdfCleaner;pdfCleaner=function(font){var f=pc(font);return function(s){
  if(typeof s==='string'){var c=CURX||CUR();if(c!=='CHF')s=s.replace(/\bCHF\b/g,c)}return f(s)}}})();
/* QR-Zahlteil nur bei CHF oder EUR; IBAN aus allen Ländern erlaubt */
QRB.ibanAny=function(iban){iban=this.clean(iban);if(!/^[A-Z]{2}\d{2}[0-9A-Z]{10,30}$/.test(iban))return false;return this.mod97(iban.slice(4)+iban.slice(0,4))===1};
QRB.ibanQr=QRB.ibanValid;
QRB.ibanValid=function(iban){var c=CURX||CUR();return QRB.ibanQr.call(QRB,iban)&&(c==='CHF'||c==='EUR')};
ibanHint=function(v){v=String(v||'').trim();if(!v)return 'Noch keine IBAN: Rechnungen entstehen ohne Zahlteil.';
  if(!QRB.ibanAny(v))return bankFrei(v)?'<span style="color:var(--ok)">Keine IBAN: Dieser Text steht so auf der Rechnung, zum Beispiel Bank und Kontonummer.</span>':'<span style="color:var(--warn)">Diese IBAN ist ungültig (Prüfziffer oder Länge).</span>';
  var c=CUR();if(!QRB.ibanQr.call(QRB,v))return '<span class="nocur" style="color:var(--ok)">Gültig. Ausländisches Konto: Rechnungen zeigen die IBAN, ohne Schweizer QR-Zahlteil.</span>';
  if(c!=='CHF'&&c!=='EUR')return '<span class="nocur" style="color:var(--ok)">Gültig. Die Firmenwährung ist '+esc(c)+': der Schweizer QR-Zahlteil geht nur mit CHF oder EUR, Rechnungen zeigen darum die IBAN.</span>';
  return '<span style="color:var(--ok)">Gültig. '+(QRB.isQrIban(v)?'QR-IBAN: Rechnungen erhalten eine QR-Referenz (27 Ziffern).':'Normale IBAN: Rechnungen erhalten eine RF-Referenz aus der Rechnungsnummer.')+'</span>'};
/* Währung im Text der Oberfläche */
var UIX={busy:false};
function uiTextFix(root){var c=CUR();if(c==='CHF'||!root)return;
  try{var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n;while((n=w.nextNode())){var t=n.nodeValue;if(t&&t.indexOf('CHF')>=0&&!/QR/.test(t)&&!(n.parentNode&&n.parentNode.closest&&n.parentNode.closest('.nocur,.qhtip.nocur'))){var r=t.replace(/\bCHF\b/g,c);if(r!==t)n.nodeValue=r}}
    if(root.querySelectorAll)root.querySelectorAll('[placeholder*="CHF"],[title*="CHF"],[aria-label*="CHF"],[data-l*="CHF"]').forEach(function(e){['placeholder','title','aria-label','data-l'].forEach(function(a){var v=e.getAttribute(a);if(v&&v.indexOf('CHF')>=0)e.setAttribute(a,v.replace(/\bCHF\b/g,c))})})}catch(e){}}
try{new MutationObserver(function(ms){if(UIX.busy)return;UIX.busy=true;try{ms.forEach(function(m){if(m.type==='characterData'){uiTextFix(m.target.parentNode)}else m.addedNodes.forEach(function(x){if(x.nodeType===3)uiTextFix(x.parentNode);else if(x.nodeType===1)uiTextFix(x)})})}finally{UIX.busy=false}})
  .observe(document.documentElement,{childList:true,subtree:true,characterData:true})}catch(e){}
/* Firmenwährung beim ersten Start übernehmen (nur solange es noch keine Rechnungen gibt) */
function waehrungUebernehmen(){try{if(!(Auth.unlocked&&isAdmin()))return;var st=settings();if(st.waehrung)return;
  var w=lsGet('davidsapp.waehrung');if(!w)return;
  var hatRe=recs('auftrag').some(function(a){return a.rechnung&&a.rechnung.nr});
  if(hatRe&&w!=='CHF')return;st.waehrung=w;saveSettings(st);CURC.v=null}catch(e){}}
setInterval(waehrungUebernehmen,4000);
/* Auswahl vor dem Startbildschirm */
var SPRW={lang:null,cur:null};
function sprWahlHTML(){var l=SPRW.lang,li=langInfo(l);
  return '<h1 style="margin-bottom:4px">Sprache · Language · Langue</h1><p class="hint" style="margin:0 0 14px">Sprache dieses Geräts wählen. Choose the language for this device.</p>'+
    '<div class="sprgrid">'+APP_LANGS.map(function(x){return '<button type="button" class="sprbtn" data-spr="'+x[0]+'" aria-pressed="'+(l===x[0])+'"'+(/^(fa|ar)$/.test(x[0])?' dir="rtl"':'')+'><b class="notr">'+esc(x[1])+'</b><span class="notr">'+esc(sprNameIn(x[0],'language',x[2],l))+'</span></button>'}).join('')+'</div>'+
    '<div class="fld" style="margin-top:16px"><label class="lab" for="sprCur">Währung · Currency</label><select id="sprCur">'+APP_CURS.map(function(c){return c[0]==='-'?'<option disabled>──────────</option>':'<option value="'+c[0]+'"'+(SPRW.cur===c[0]?' selected':'')+'>'+c[0]+' · '+esc(sprNameIn(c[0],'currency',c[1]))+'</option>'}).join('')+'</select>'+
    '<span class="fhint nocur">Vorschlag zur Sprache'+(li?' ('+esc(li[1])+' → '+li[3]+')':'')+'. Gilt für alle Geräte der Firma. Später ändern: Admin › Firma › Sprache & Währung. Der Schweizer QR-Zahlteil geht nur mit CHF oder EUR.</span></div>'+
    '<button class="btn primary wide" id="sprOk" style="margin-top:14px"'+(l?'':' disabled')+'>Weiter · Continue</button>'}
function sprWahl(done){SPRW.lang=uiLang();SPRW.cur=lsGet('davidsapp.waehrung')||(SPRW.lang&&langInfo(SPRW.lang)?langInfo(SPRW.lang)[3]:'CHF');
  try{closeDialog()}catch(e){}
  function draw(){$('#app').innerHTML=lockShell(sprWahlHTML());
    $$('.sprbtn').forEach(function(b){b.addEventListener('click',function(){SPRW.lang=b.dataset.spr;var li=langInfo(SPRW.lang);if(li)SPRW.cur=li[3];draw();var ok2=$('#sprOk');if(ok2)ok2.scrollIntoView({block:'center',behavior:'smooth'})})});
    var sc=$('#sprCur');if(sc)sc.addEventListener('change',function(){SPRW.cur=sc.value});
    var ok=$('#sprOk');if(ok)ok.addEventListener('click',function(){if(!SPRW.lang)return;lsSet('davidsapp.uilang',SPRW.lang);lsSet('davidsapp.waehrung',SPRW.cur||'CHF');CURC.v=null;
      try{document.documentElement.lang=SPRW.lang;document.documentElement.dir=/^(fa|ar)$/.test(SPRW.lang)?'rtl':'ltr'}catch(e){}done()})}
  draw()}
var renderLockV24=renderLock;
renderLock=async function(){if(!uiLang()){var self=this,args=arguments;sprWahl(function(){renderLockV24.apply(self,args)});return}
  var r=await renderLockV24.apply(this,arguments);
  try{var li=langInfo(uiLang());var oldL=document.getElementById('sprLink');if(oldL)oldL.remove();if(li){var box=document.querySelector('#app .lockl:last-of-type')||document.querySelector('#app');
    var d=document.createElement('div');d.className='lockl';d.id='sprLink';d.innerHTML='<button class="linkbtn" type="button">🌐 '+esc(li[1])+' · '+esc(CUR())+'</button>';
    box.parentNode?box.parentNode.insertBefore(d,box.nextSibling):box.appendChild(d);
    d.querySelector('button').addEventListener('click',function(){sprWahl(function(){renderLock()})})}}catch(e){}
  return r};
/* Der Sprachlink gehört nur auf die Anmeldeseite */
setInterval(function(){try{var s=document.getElementById('sprLink');if(s&&typeof Auth!=='undefined'&&Auth.unlocked)s.remove()}catch(e){}},700);
/* Karte «Sprache und Währung»: in den Einstellungen und im Admin unter Bilanz & Firma */
/* Namen von Sprache und Währung in der eingestellten Sprache des Geräts (Deutsch: bisherige Liste) */
function sprNameIn(code,typ,fallback,inLang){var l=inLang||uiLang()||'de';if(l==='de'&&fallback)return fallback;
  try{var n=new Intl.DisplayNames([l],{type:typ}).of(code);if(n&&n!==code)return n.charAt(0).toLocaleUpperCase(l)+n.slice(1)}catch(e){}return fallback||code}
function sprCardHTML(){var st=settings(),cur=st.waehrung||CUR();
  return '<div class="card"><h2>Sprache und Währung</h2><div class="grid"><label class="fld"><span class="lab">Sprache dieses Geräts</span><select data-sprw="lang" class="notr" style="font-family:system-ui,sans-serif">'+APP_LANGS.map(function(x){return '<option value="'+x[0]+'"'+(uiLang()===x[0]?' selected':'')+'>'+esc(x[1])+' · '+esc(sprNameIn(x[0],'language',x[2]))+'</option>'}).join('')+'</select></label>'+
    '<label class="fld"><span class="lab">Währung der Firma</span><select data-sprw="cur" class="notr"'+(isAdmin()?'':' disabled')+'>'+APP_CURS.map(function(c){return c[0]==='-'?'<option disabled>──────────</option>':'<option value="'+c[0]+'"'+(cur===c[0]?' selected':'')+'>'+c[0]+' · '+esc(sprNameIn(c[0],'currency',c[1]))+'</option>'}).join('')+'</select></label></div>'+
    '<p class="hint nocur" style="margin:6px 0 0">Die Sprache gilt für dieses Gerät, die Währung für die ganze Firma (nur der Admin ändert sie). Bestehende Dokumente behalten ihre Währung. Der Schweizer QR-Zahlteil geht nur mit CHF oder EUR.</p></div>'}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||!t.dataset.sprw)return;
  if(t.dataset.sprw==='lang'){lsSet('davidsapp.uilang',t.value);try{document.documentElement.lang=t.value;document.documentElement.dir=/^(fa|ar)$/.test(t.value)?'rtl':'ltr'}catch(e){}toast('Sprache gespeichert');try{if(typeof uiRefresh==='function')uiRefresh()}catch(e){}return}
  if(t.dataset.sprw==='cur'){var v=t.value;if(!isAdmin())return;var hatRe=recs('auftrag').some(function(a){return a.rechnung&&a.rechnung.nr});
    function go(){var s=settings();s.waehrung=v;saveSettings(s);lsSet('davidsapp.waehrung',v);CURC.v=null;toast('Währung: '+v)}
    if(hatRe&&v!==(settings().waehrung||CUR())){if(confirm('Es gibt schon Rechnungen. Neue Dokumente erscheinen ab jetzt in '+v+', bestehende behalten ihre Währung. Wechseln?'))go();else t.value=settings().waehrung||CUR()}else go()}});
var settingsDialogV24=settingsDialog;
settingsDialog=function(){var r=settingsDialogV24.apply(this,arguments);
  try{var dl=$('#scrim .dialog'),ft=dl&&dl.querySelector('.foot');if(dl){var w=document.createElement('div');w.innerHTML=sprCardHTML();var c=w.firstChild;c.style.margin='12px 0';
    if(ft)dl.insertBefore(c,ft);else dl.appendChild(c)}}catch(x){console.error(x)}
  return r};
(function(){try{var st=document.createElement('style');st.textContent='.sprgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}.sprbtn{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);cursor:pointer;text-align:start;font:inherit}.sprbtn b{font:600 16px/1.25 system-ui,-apple-system,Segoe UI,Roboto,Noto Sans,sans-serif;color:var(--ink)}.sprbtn span{font-size:12px;color:var(--ink);opacity:.7}.sprbtn[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent) inset}#sprCur,#setSpr{font-family:system-ui,-apple-system,Segoe UI,Roboto,Noto Sans,sans-serif}';document.head.appendChild(st)}catch(e){}})();

