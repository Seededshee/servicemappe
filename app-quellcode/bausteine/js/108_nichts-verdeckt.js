/* ⟪Baustein leiste231⟫ */
/* ===== 2.31: Nichts verdeckt =====
   Balken am oberen Rand (noch keine Codes, Abgleich fällig, Rückruf, Sicherheitswarnung) lagen über der Kopfzeile: Titel, E-Mail und das Plus
   waren nicht erreichbar. Sie behalten ihren Platz, die Seite rückt jetzt um ihre Höhe nach unten (--bl).
   In Fenstern stehen die Knöpfe immer sichtbar am unteren Rand, auch wenn der Inhalt länger ist als der Bildschirm.
   Kurze Meldungen erscheinen am Handy über der unteren Leiste, bei offenem Fenster am oberen Rand. */
(function(){var st=document.createElement('style');st.textContent=
  'body{padding-top:var(--bl,0px)}'+
  '.cdbar{z-index:35}'+   /* unter den Fenstern (40) */
  'body:has(#alarmBar) #cdBar,body:has(#lzBar) #cdBar,body:has(#vgBar) #cdBar{display:none}'+
  '@media (max-width:700px) and (max-height:520px){#cdBar{display:none}}'+   /* Tastatur offen: Platz für das Feld */
  '.dialog{scroll-padding-bottom:96px}'+
  '@media (min-height:560px){.dialog>.foot:last-child{position:sticky;bottom:-22px;z-index:3;margin:20px -26px -22px;padding:0 26px 22px;background:var(--surface)}'+
    '.dialog>.foot:last-child::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:20px;background:linear-gradient(to top,var(--surface),transparent);pointer-events:none}}'+
  '@media (max-width:700px) and (min-height:560px){.dialog>.foot:last-child{bottom:calc(-18px - var(--sab));margin:20px -18px calc(-18px - var(--sab));padding:0 18px calc(18px + var(--sab))}}'+
  '@media (max-width:700px){.toast{bottom:calc(94px + var(--sab))}}'+
  'body:has(#scrim) .toast{bottom:auto;top:calc(16px + var(--sat))}';
  document.head.appendChild(st)})();
var LEISTE={h:0,ro:null,von:['alarmBar','vgBar','lzBar','cdBar']};
function leisteMass(){try{var u=0,sat=parseFloat(getComputedStyle(document.documentElement).paddingTop)||0;
    LEISTE.von.forEach(function(id){var e=document.getElementById(id);if(!e)return;if(LEISTE.ro&&!e._lro){e._lro=1;LEISTE.ro.observe(e)}
      var s=getComputedStyle(e);if(s.position!=='fixed'||s.display==='none')return;var r=e.getBoundingClientRect();if(r.height)u=Math.max(u,r.bottom)});
    var h=Math.max(0,Math.round(u-sat));if(h!==LEISTE.h){LEISTE.h=h;document.documentElement.style.setProperty('--bl',h+'px')}}catch(e){}}
(function(){function los(){try{if(typeof ResizeObserver!=='undefined')LEISTE.ro=new ResizeObserver(leisteMass);
      new MutationObserver(leisteMass).observe(document.body,{childList:true})}catch(e){}
    window.addEventListener('resize',leisteMass);leisteMass()}
  if(document.body)los();else document.addEventListener('DOMContentLoaded',los)})();

