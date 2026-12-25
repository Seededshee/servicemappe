/* ⟪Baustein uebersetzer⟫ */

/* ===== 2.9.8: Übersetzer für eigene Texte =====
   Deutsch eingetippte Texte (Befund, Positionen, Bemerkungen) vor dem PDF in die Sprache des Kunden übersetzen.
   Android-App: Google ML Kit auf dem Gerät (Sprachpaket ca. 30 MB, einmal mit Internet laden, danach offline).
   Windows-App und Chrome/Edge am PC: eingebaute Übersetzung des Browsers (Translator API, auf dem Gerät).
   Nichts wird an einen Server der App geschickt. Ergebnis immer kurz prüfen. */
var UEB={busy:false};
function uebArt(){try{if(capNativ()&&capHat('Uebersetzer'))return 'mlkit'}catch(e){}return (typeof self!=='undefined'&&'Translator' in self)?'browser':null}
function uebName(){var a=uebArt();return a==='mlkit'?'Google ML Kit (auf dem Gerät)':a==='browser'?'Übersetzung des Browsers (auf dem Gerät)':''}
async function uebersetze(texte,von,nach){
  var a=uebArt();if(!a)throw new Error('kein Übersetzer');
  if(a==='mlkit'){var r=await capRufen('Uebersetzer','uebersetzen',{von:von,nach:nach,texte:texte});return (r&&r.texte)||[]}
  var opt={sourceLanguage:von,targetLanguage:nach},av=await Translator.availability(opt);
  if(av==='unavailable')throw new Error('Sprachpaar nicht verfügbar');
  var tr=await Translator.create(Object.assign({},opt,{monitor:function(m){m.addEventListener('downloadprogress',function(e){toast('Sprachpaket wird geladen … '+Math.round((e.loaded||0)*100)+' %')})}}));
  var out=[];for(var i=0;i<texte.length;i++){var x=texte[i];out.push(x&&x.trim()?await tr.translate(x):x)}
  try{tr.destroy&&tr.destroy()}catch(e){}return out}
function uebKeinTool(){
  openDialog('<h2>Übersetzer nicht verfügbar</h2><p>Auf diesem Gerät gibt es noch keinen eingebauten Übersetzer.</p><ul style="margin:0 0 10px 18px;padding:0;line-height:1.5"><li><b>Android:</b> App ab Version 2.9.8 installieren (APK). Übersetzt auf dem Gerät mit Google ML Kit.</li><li><b>PC:</b> Windows-App oder Chrome/Edge am Computer (aktuelle Version).</li><li>Sonst: Text in einer Übersetzer-App übersetzen und hier einfügen.</li></ul><div class="foot"><button class="btn primary" data-act="dlg-close">OK</button></div>',{center:true})}
var UEB_ERST='davidsapp.ueb.hinweis';
async function uebMitHinweis(fn){
  if(!uebArt()){uebKeinTool();return}
  if(UEB.busy)return;
  var neu=false;try{neu=!localStorage.getItem(UEB_ERST)}catch(e){}
  if(neu){try{localStorage.setItem(UEB_ERST,'1')}catch(e){}toast('Beim ersten Mal wird das Sprachpaket geladen (Internet nötig, ca. 30 MB).')}
  UEB.busy=true;document.body.classList.add('uebBusy');
  try{await fn()}catch(e){console.error(e);toast('Übersetzen fehlgeschlagen: '+String(e&&e.message||e).slice(0,120))}
  finally{UEB.busy=false;document.body.classList.remove('uebBusy')}}
/* Textmaske: Knöpfe in der Gruppe «Noch auf Deutsch» */
function uebKopfHTML(lg){if(!lg||lg==='de')return '';
  return '<div class="txmUK"><button type="button" class="btn sm primary" data-act="ueb-alle">Alle auf <span class="notr">'+esc(LANGNAME[lg]||lg)+'</span> übersetzen</button><span class="txmH" style="margin:0">'+(uebArt()?esc(uebName())+'. Danach kurz prüfen.':'Auf diesem Gerät kein Übersetzer.')+'</span></div>'}
async function uebFelder(idx){var lg=TXMD&&TXMD.lg;if(!lg||lg==='de')return;
  var tas=idx.map(function(i){return $('#txm'+i)}).filter(Boolean);if(!tas.length)return;
  await uebMitHinweis(async function(){
    tas.forEach(function(t){t.classList.add('uebLauf')});
    try{var res=await uebersetze(tas.map(function(t){return t.value}),'de',lg);
      tas.forEach(function(t,k){if(res[k]!=null&&res[k]!==''){t.value=res[k];t.dispatchEvent(new Event('input'))}});
      toast(tas.length===1?'Übersetzt · bitte prüfen':tas.length+' Texte übersetzt · bitte prüfen')}
    finally{tas.forEach(function(t){t.classList.remove('uebLauf')})}})}
/* Befund im Kostenvoranschlag: Knopf unter dem Feld, übersetzt nur Zeilen, die deutsch aussehen */
function uebBefundHTML(){var lg=vlLgFuer('befund');if(!lg||lg==='de')return '';
  return '<button type="button" class="btn sm ueb-bef" data-act="ueb-befund" data-lg="'+lg+'">Deutsche Zeilen auf <span class="notr">'+esc(LANGNAME[lg]||lg)+'</span> übersetzen</button>'}
async function uebBefund(lg){var ta=$('[data-kvk="befund"]');if(!ta||!ta.value.trim())return toast('Zuerst Text eingeben');
  var L=ta.value.split('\n'),idx=[];L.forEach(function(z,i){if(z.trim()&&txmDeutsch(z,lg))idx.push(i)});
  if(!idx.length)return toast('Keine deutschen Zeilen gefunden');
  await uebMitHinweis(async function(){var res=await uebersetze(idx.map(function(i){return L[i]}),'de',lg);
    idx.forEach(function(i,k){if(res[k])L[i]=res[k]});ta.value=L.join('\n');ta.dispatchEvent(new Event('input',{bubbles:true}));toast('Übersetzt · bitte prüfen')})}
(function(){var st=document.createElement('style');st.textContent=
  '.txmUK{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px}'+
  '.txmF textarea.uebLauf{opacity:.55}'+
  'body.uebBusy [data-act^="ueb-"]{opacity:.5;pointer-events:none}'+
  '.ueb-bef{margin:6px 0 0}';document.head.appendChild(st)})();
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="ueb-"]');if(!b)return;
  var a=b.dataset.act;ev.preventDefault();ev.stopPropagation();
  if(a==='ueb-1')uebFelder([+b.dataset.i]);
  else if(a==='ueb-alle'){var g=b.closest('.txmG'),idx=[];if(g)g.querySelectorAll('.txmF').forEach(function(f){idx.push(+f.dataset.i)});uebFelder(idx)}
  else if(a==='ueb-befund')uebBefund(b.dataset.lg)},true);
/* Knopf unter dem Befund-Feld einsetzen */
var vorlageSelHTMLV298=vorlageSelHTML;
vorlageSelHTML=function(typ,target){var h=vorlageSelHTMLV298.apply(this,arguments);
  if(target==='befund')setTimeout(function(){var ta=$('[data-kvk="befund"]');if(ta&&!ta.parentNode.querySelector('.ueb-bef')){var x=uebBefundHTML();if(x)ta.insertAdjacentHTML('afterend',x)}},0);
  return h};

