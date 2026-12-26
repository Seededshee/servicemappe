/* ⟪Baustein jath224⟫ */
/* ===== 2.24: Japanisch (ja) und Thai (th) =====
   Japanisch: Familienname zuerst, Ehrentitel 様 hinten (Firma: 御中).
   E-Mails an Kunden: Satzzeichen der Sprache (ja: 。 statt Punkt, Datum 2026年12月19日; th: kein Satzpunkt),
   kein Komma nach der Anrede. PDFs erledigen die Regeln in DOC_RX. */
/* Japanische Namen (Kana/Kanji): Familienname zuerst; europäische und andere Namen: Vorname zuerst (Wunsch 19.12.) */
function jaName(k){var nn=k.nachname||'',vn=k.vorname||'';if(k.anrede==='Familie'&&(nn||vn))return (nn||vn)+' 様ご一家';
  var jp=/[\u3040-\u30ff\u3400-\u9fff]/.test(nn+vn),n=(jp?[nn,vn]:[vn,nn]).filter(Boolean).join(' ');return n?n+' 様':''}
(function(){try{var kNL=kNameL;kNameL=function(k){if(typeof DOCLG!=='undefined'&&DOCLG==='ja'&&k){var n=jaName(k);
  if(!n)return k.firma?k.firma+' 御中':kNL.apply(this,arguments);return n+(k.firma?', '+k.firma:'')}return kNL.apply(this,arguments)}}catch(e){}})();
var JATH_JA='\u3040-\u30ff\u3400-\u9fff';
function jathMailFix(s,lg){if(typeof s!=='string'||!s)return s;
  if(lg==='ja'){
    s=s.replace(/(^|[^\d.])(\d{1,2})\.(\d{1,2})\.(\d{4})(?!\d|\.\d)/g,function(m,p,d,mo,y){return p+y+'年'+(+mo)+'月'+(+d)+'日'});
    s=s.replace(/^(.*(?:様|御中|様ご一家|お客様|ご担当者様|お世話になっております。)),[ \t]*$/gm,'$1');
    s=s.replace(new RegExp('([^\\s.])\\.[ \\t]+(?=['+JATH_JA+'「（])','g'),'$1。');
    s=s.replace(new RegExp('([^\\s.])\\.(?=['+JATH_JA+'「（])','g'),'$1。');
    s=s.replace(new RegExp('([。、])[ \\t]+(?=['+JATH_JA+'「（])','g'),'$1');
    s=s.replace(new RegExp('(['+JATH_JA+'）」])[ \\t](?=[\\u3040-\\u309f、。])','g'),'$1');
    s=s.replace(new RegExp('^(?=.*['+JATH_JA+'])(.*[^.\\sA-Za-z\\u00c0-\\u024f])\\.[ \\t]*$','gm'),'$1。');
    s=s.replace(/費用見積。案件番号：([^\s。、）]+?)をお送り/g,'費用見積（案件番号：$1）をお送り');
    s=s.replace(new RegExp('(['+JATH_JA+'])[ \\t]\\(([^()\\n]+)\\)','g'),'$1（$2）')}
  else if(lg==='th'){
    s=s.replace(/^(เรียน .+|สวัสดี),[ \t]*$/gm,'$1');
    s=s.split('\n').map(function(z){return /[\u0E00-\u0E7F]/.test(z)?z.replace(_rx("(?\x3c!(?:^|[\\s.])[\\u0E00-\\u0E7F])(?\x3c=[\\u0E00-\\u0E7F\\dA-Za-z)”%])\\.(?=[ \\t]+[\\u0E00-\\u0E7F]|[ \\t]*$)","g"),'').replace(_rx("(?\x3c!(?:^|[\\s.])[\\u0E00-\\u0E7F])(?\x3c=[\\u0E00-\\u0E7F\\d)”%])\\.(?=[\\u0E00-\\u0E7F])","g"),' '):z}).join('\n')}
  return s}
function jathWrap(f){return function(){var r=f.apply(this,arguments);try{return (typeof DOCLG!=='undefined'&&/^(ja|th)$/.test(DOCLG))?jathMailFix(r,DOCLG):r}catch(e){return r}}}
['rechnungMailText','kvMailText','kvFollowMailText','vzMailText','kvFallMailText'].forEach(function(n){try{if(typeof window[n]==='function')window[n]=jathWrap(window[n])}catch(e){}});
try{Object.keys(DOC_MAIL_X).forEach(function(k){var o=DOC_MAIL_X[k];if(o&&typeof o.text==='function')o.text=jathWrap(o.text)})}catch(e){}
try{var kmFuellenJ=kmFuellen;kmFuellen=function(txt,ctx,lg){var r=kmFuellenJ.apply(this,arguments);return (lg==='ja'||lg==='th')?jathMailFix(r,lg):r}}catch(e){}
try{var adrZJ=adresseZeilen;adresseZeilen=function(k){if(typeof DOCLG==='undefined'||DOCLG!=='ja'||!k)return adrZJ.apply(this,arguments);
  var z=[],n=jaName(k);
  if(k.firma)z.push(k.firma+(n?'':' 御中'));if(n)z.push(n);
  if(k.strasse)z.push(k.strasse);var po=[k.plz,k.ort].filter(Boolean).join(' ');if(po)z.push(po);return z}}catch(e){}
/* Lange Hinweise zeigt die App gekürzt: erster Satz sichtbar, der Rest hinter «?». Die Übersetzung holt die Teile aus dem
   ganzen Satz. Thai setzt keine Satzpunkte, und manche japanische Übersetzung fasst Sätze zusammen: dann bleibt der Hinweis
   ganz (übersetzt) stehen, statt Deutsch zu zeigen. */
function uiTeilOk(t,l){var D=UI_I18N[l];if(!D||!t)return true;var v=D.__voll,r=null;D.__voll=true;UI_STRENG=true;try{r=uiText(t,l)}catch(e){}UI_STRENG=false;if(v)D.__voll=v;else delete D.__voll;return r!=null}
try{var hkJ=hinweiseKuerzen;hinweiseKuerzen=function(root){var l='de';try{l=uiLang()||'de'}catch(e){}
  if(l!=='de'&&typeof UI_I18N!=='undefined'&&UI_I18N[l]){var L=(root||document).querySelectorAll('p.hint,span.fhint,p.lead');
    for(var i=0;i<L.length;i++){var el=L[i];if(el.dataset.kurz||el.children.length)continue;var t=el.textContent;if(t.length<130)continue;
      var p=satzTeilen(t);if(!p[1]||p[0].length<20)continue;
      if((!uiTeilOk(p[0],l)||!uiTeilOk(p[1],l))&&uiTeilOk(t,l))el.dataset.kurz='0'}}
  return hkJ.apply(this,arguments)}}catch(e){}
var SCH_FIX={lg:null};
function schemaSatzFix(){var l='de';try{l=uiLang()||'de'}catch(e){}if(SCH_FIX.lg===l)return;SCH_FIX.lg=l;
  Object.keys(SCHEMA).forEach(function(k){((SCHEMA[k]&&SCHEMA[k].sections)||[]).forEach(function(s){if(!s||s.d0==null)return;
    var ganz=l!=='de'&&typeof UI_I18N!=='undefined'&&!!UI_I18N[l]&&(!uiTeilOk(s.d1,l)||!uiTeilOk(s.t1x,l))&&uiTeilOk(s.d0,l);
    s.d=ganz?s.d0:s.d1;s.tip=ganz?s.tip0:s.tip1})})}
try{var renderJ=render;render=function(){try{schemaSatzFix()}catch(e){}return renderJ.apply(this,arguments)}}catch(e){}

