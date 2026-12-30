/* ⟪Baustein bild2411⟫ */
/* ===== 2.41.1: Nach dem Zurückkommen aus dem Hintergrund das Bild neu zeichnen =====
   Auf Android blieb der Bildschirm manchmal grau, bis man tippte oder schob: Die App war da, nur das Bild wurde nicht neu gezeichnet.
   Jetzt stösst die App das Zeichnen selber an, sobald sie wieder sichtbar ist (zweimal kurz hintereinander, für langsame Geräte). */
function bildNeuZeichnen(){try{var e=document.documentElement;e.style.opacity='0.999';requestAnimationFrame(function(){requestAnimationFrame(function(){e.style.opacity=''})});setTimeout(function(){e.style.opacity=''},500)}catch(x){}}
document.addEventListener('visibilitychange',function(){if(!document.hidden){bildNeuZeichnen();setTimeout(bildNeuZeichnen,450)}});
window.addEventListener('pageshow',bildNeuZeichnen);window.addEventListener('focus',bildNeuZeichnen);

