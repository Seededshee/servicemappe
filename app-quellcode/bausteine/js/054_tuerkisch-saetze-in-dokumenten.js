/* ⟪Baustein trfix⟫ */

/* 2.9.3: Türkisch – deutsche Satzbausteine stehen in anderer Reihenfolge; die Regeln aus DOC_RX.tr glätten auch die Mailtexte */
function trSatzFix(s){if(typeof s!=='string'||DOCLG!=='tr'||!DOC_RX.tr)return s;
  return s.split('\n').map(function(z){var R=DOC_RX.tr;for(var i=0;i<R.length;i++){if(String(R[i][0]).charAt(1)==='^')continue;z=z.replace(R[i][0],R[i][1])}return z}).join('\n')}
['rechnungMailText','kvMailText','kvFallMailText','kvFollowMailText','vzMailText','briefVorschlag','mahnVorschlag'].forEach(function(n){try{var f=window[n];if(typeof f!=='function')return;
  window[n]=function(){var r=f.apply(this,arguments);if(r&&typeof r.then==='function')return r.then(trSatzFix);if(Array.isArray(r))return r.map(trSatzFix);return trSatzFix(r)}}catch(e){}});
/* Türkische Grossbuchstaben: i → İ (JS toUpperCase kennt das Türkische nicht) */
var TRUP=null;function trUpMap(){if(TRUP)return TRUP;TRUP={};var D=DOC_I18N.tr||{};Object.keys(D).forEach(function(k){String(D[k]).split(/[^A-Za-zÇĞİÖŞÜçğıöşü]+/).forEach(function(w){if(!/[iı]/.test(w))return;var a=w.toUpperCase(),b=w.toLocaleUpperCase('tr');if(a!==b&&!TRUP[a])TRUP[a]=b})});return TRUP}
function trUp(s){if(typeof s!=='string'||DOCLG!=='tr'||!/[A-ZÇĞÖŞÜ]{2}/.test(s))return s;var M=trUpMap();return s.replace(/[A-ZÇĞİÖŞÜ]{2,}/g,function(w){return M[w]||w})}
(function(){var pc=pdfCleaner;pdfCleaner=function(font){var f=pc(font);return function(s){var r=f(s);return typeof r==='string'?trUp(r):r}}})();

