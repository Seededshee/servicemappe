/* ⟪Baustein hrfix⟫ */

/* 2.9.2: Kroatisch – Dokumentbezeichnungen mitten im Satz klein und im Akkusativ (deutsche Bausteine setzen sie gross) */
function hrSatzFix(s){if(typeof s!=='string'||DOCLG!=='hr')return s;
  var AKK={'Narudžba':'narudžbu','Procjena troškova':'procjenu troškova','Potvrda':'potvrdu','Instalacija na licu mjesta':'instalaciju na licu mjesta','Instalacija':'instalaciju','Početna procjena':'početnu procjenu'};
  s=s.replace(/(^|\s)(šaljemo|za) (Račun|Računi|Djelomični račun|Popravak u radionici|Popravak|Servisni nalog na licu mjesta|Servis na terenu|Poziv na plaćanje|Narudžba|Procjena troškova|Potvrda|Instalacija na licu mjesta|Instalacija|Početna procjena)(?=[\s.,;:]|$)/g,function(m,w,a,b){return w+a+' '+(AKK[b]||(b.charAt(0).toLowerCase()+b.slice(1)))});
  return s.replace(/(^|\s)(da) (Račun|Računi)(?=\s)/g,function(m,w,a,b){return w+a+' '+b.toLowerCase()})}
['rechnungMailText','kvMailText','kvFallMailText','kvFollowMailText','vzMailText','briefVorschlag'].forEach(function(n){try{var f=window[n];if(typeof f!=='function')return;
  window[n]=function(){var r=f.apply(this,arguments);if(r&&typeof r.then==='function')return r.then(hrSatzFix);if(Array.isArray(r))return r.map(hrSatzFix);return hrSatzFix(r)}}catch(e){}});

