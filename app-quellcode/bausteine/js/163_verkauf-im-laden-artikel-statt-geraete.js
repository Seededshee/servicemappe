/* ⟪Baustein laden242⟫ */
/* ===== 2.42.0: Verkauf im Laden – «Artikel» statt «Geräte» (jede Branche), Zahlung vor der Notiz ===== */
var vkHTMLV242=vkHTML;
vkHTML=function(){var h=vkHTMLV242.apply(this,arguments);try{
    h=h.replace('<h2>Geräte','<h2>Artikel').replace('>Noch keine Geräte.<','>Noch keine Artikel.<').replace('>Rabatt pro Gerät bis ','>Rabatt pro Artikel bis ').replace('placeholder="Gerät frei erfassen"','placeholder="Artikel frei erfassen"').split('aria-label="Gerät entfernen"').join('aria-label="Artikel entfernen"');
    var d=document.createElement('div');d.innerHTML=h;var K=[].slice.call(d.querySelectorAll('.card')),f=function(t){return K.filter(function(c){var x=c.querySelector('h2');return x&&x.textContent.trim().indexOf(t)===0})[0]},n=f('Notiz'),z=f('Zahlung');
    if(n&&z&&n.compareDocumentPosition(z)&4){z.parentNode.insertBefore(n,z.nextSibling);return d.innerHTML}}catch(e){console.warn(e)}return h};


