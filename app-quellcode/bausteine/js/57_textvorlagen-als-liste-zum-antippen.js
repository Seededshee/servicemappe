/* ⟪Baustein vlchips⟫ */

/* ===== 2.9.7: Textvorlagen als Liste zum Antippen =====
   Statt einer Auswahlliste steht jeder Vorschlag als eigener Knopf da (ganzer Text sichtbar).
   Antippen fügt den Satz als eigene Zeile ins Feld ein, nochmals antippen nimmt ihn wieder heraus.
   Bei Kostenvoranschlag und Erster Übersicht wird der Satz gleich in der Sprache des Kunden eingefügt. */
(function(){var st=document.createElement('style');st.textContent=
  '.vlchips{display:flex;flex-direction:column;gap:6px;margin:6px 0 10px}'+
  '.vlchips .vlhead{font-size:13px;color:var(--ink-3);margin:2px 0 2px}'+
  '.vlchip{display:flex;gap:10px;align-items:flex-start;text-align:start;padding:10px 12px;border:1px solid var(--line-strong);border-radius:12px;background:var(--surface);color:var(--ink);font:inherit;font-size:15px;line-height:1.35;cursor:pointer;width:100%}'+
  '.vlchip::before{content:"+";flex:0 0 22px;height:22px;border-radius:50%;border:1px solid var(--line-strong);display:flex;align-items:center;justify-content:center;font-weight:700;line-height:1;color:var(--ink-3)}'+
  '.vlchip[aria-pressed="true"]{border-color:var(--btn);background:var(--surface-2)}'+
  '.vlchip[aria-pressed="true"]::before{content:"✓";background:var(--btn);border-color:var(--btn);color:var(--btn-ink)}'+
  '.vlchips .vlrow2{display:flex;gap:8px;flex-wrap:wrap;margin-top:2px}'+
  'textarea[data-kvk="befund"]{min-height:7.5em;font-size:16px;line-height:1.4}';
  document.head.appendChild(st)})();
function vlLgFuer(target){
  if(target!=='befund')return 'de';
  try{var a=(typeof kvHost==='function'&&kvHost())||A();if(!a)return 'de';
    if(/^(de|en|fr|it|ru|fi|hr|tr|es|nl|ha|yo|ig|ar|hi|pl|tl|zh|fa|sv|nb|is|cs|sk|sl|mk|ja|th|af|zu|st|xh)$/.test(a.lang||''))return a.lang;
    var l=kLang(kundeOf(a));return l||'de'}catch(e){return 'de'}}
function vlText(t,lg){if(!lg||lg==='de')return t;var d=DOC_I18N[lg];return d&&Object.prototype.hasOwnProperty.call(d,t)?d[t]:t}
function vlZiel(box){var t=box.dataset.vlt;return t==='befund'?box.parentNode.querySelector('[data-kvk="befund"]')||$('[data-kvk="befund"]'):$('#'+t)}
function vlZeilen(v){return String(v||'').split('\n').map(function(x){return x.trim()})}
function vlSync(root){(root||document).querySelectorAll('.vlchips').forEach(function(box){var ta=vlZiel(box);if(!ta)return;
  var L=vlZeilen(ta.value),lg=box.dataset.vllg,list=vorlagen(box.dataset.vltyp);
  box.querySelectorAll('.vlchip').forEach(function(b){var t=list[+b.dataset.i];b.setAttribute('aria-pressed',String(!!t&&(L.indexOf(vlText(t,lg).trim())>=0||L.indexOf(t.trim())>=0)))})})}
var vorlageSelHTMLV297=vorlageSelHTML;
vorlageSelHTML=function(typ,target){var l=vorlagen(typ);if(!l||!l.length)return vorlageSelHTMLV297.apply(this,arguments);
  var lg=vlLgFuer(target),nm=lg!=='de'?(LANGNAME[lg]||lg):'';
  setTimeout(function(){vlSync()},0);
  return '<div class="vlchips" data-vlt="'+esc(target)+'" data-vltyp="'+esc(typ)+'" data-vllg="'+lg+'"><span class="vlhead">Vorschläge antippen'+(nm?' · kommt auf <span class="notr">'+esc(nm)+'</span> ins Feld':'')+'</span>'+
    l.map(function(t,i){return '<button type="button" class="vlchip" data-act="vl-chip" data-i="'+i+'" aria-pressed="false">'+esc(t)+'</button>'}).join('')+
    '<div class="vlrow2"><button type="button" class="btn sm" data-act="vl-save" data-typ="'+esc(typ)+'" data-t="'+esc(target)+'">Als Vorlage speichern</button><button type="button" class="btn sm" data-act="vl-manage" data-typ="'+esc(typ)+'">Vorlagen verwalten</button></div></div>'};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('.vlchip');if(!b)return;ev.preventDefault();ev.stopPropagation();
  var box=b.closest('.vlchips'),ta=box&&vlZiel(box);if(!ta)return;var t=vorlagen(box.dataset.vltyp)[+b.dataset.i];if(!t)return;
  var x=vlText(t,box.dataset.vllg).trim(),L=String(ta.value||'').split('\n'),i=-1;
  L.forEach(function(z,k){if(i<0&&(z.trim()===x||z.trim()===t.trim()))i=k});
  if(i>=0){L.splice(i,1);ta.value=L.join('\n').replace(/^\n+|\n+$/g,'')}
  else ta.value=ta.value.trim()?ta.value.replace(/\s+$/,'')+(ta.tagName==='TEXTAREA'?'\n':' ')+x:x;
  ta.dispatchEvent(new Event('input',{bubbles:true}));vlSync(box.parentNode)},true);
document.addEventListener('input',function(ev){var t=ev.target;if(t&&(t.matches&&(t.matches('[data-kvk="befund"]')||t.id==='mcBody'||t.id==='vkNotiz')))vlSync()});

