/* ⟪Baustein rechseite231⟫ */
/* ===== 2.31: Rechnung zum Auftrag, das Wichtige zuerst =====
   Die Seite «Rechnung» eines Auftrags begann mit Personen, Rabatt und Versand; die Positionen kamen erst nach vier Bildschirmen (am Handy 5200 Punkte).
   Jetzt wie bei «Rechnung schreiben»: was noch fehlt, die Positionen, dann PDF und E-Mail. Alles Weitere steht unter «Weitere Angaben». Es fehlt nichts,
   und verschickte Rechnungen zeigen wie bisher zuerst Versand und Zahlung. */
function rechOrdnen(a,h){var re=a.rechnung,vs=reVersandt(re)>0||reBezahlt(re),stf=reStufe(re),d=document.createElement('div');d.innerHTML=h;
  var K=[].slice.call(d.children),nimm=function(sel){for(var i=0;i<K.length;i++)if((K[i].matches&&K[i].matches(sel))||K[i].querySelector(sel))return K.splice(i,1)[0];return null},weg=function(el,sel){if(el)[].forEach.call(el.querySelectorAll(sel),function(x){x.remove()})},aus=function(el){return el?el.outerHTML:''};
  var oben=[];while(K.length&&K[0].classList.contains('note'))oben.push(K.shift());
  var pos=nimm('[data-act="rp-add"]');if(!pos)return h;
  var versand=nimm('.paystate'),offen=nimm('.warnlist'),kopf=nimm('[data-rk="nr"]'),pers=nimm('#persCard'),rab=nimm('[data-arbrab]'),bem=nimm('[data-rk="bemerkung"]'),brief=nimm('[data-rk="brief"],[data-rk^="mahnBrief"]'),pdf=nimm('[data-act="doc-make"]'),teil=nimm('[data-act="teil-add"],[data-act="teil-pdf"]'),qrh=[],rest=[];
  K.forEach(function(x){(x.classList.contains('note')?oben:x.tagName==='P'&&x.classList.contains('hint')?qrh:rest).push(x)});
  if(versand&&!vs){weg(versand,'[data-act="r-mail"]');weg(versand,'.paystate')}
  return oben.map(aus).join('')+(vs?aus(versand):'')+aus(offen)+(stf?aus(brief):'')+aus(pos)+aus(pdf)+qrh.map(aus).join('')+(vs?'':aus(versand))+
    '<details class="dirmehr" id="dirMehr"'+(DIR.mehr?' open':'')+'><summary>Weitere Angaben<small>Rechnungsnummer, Datum, Personen, Rabatt, Bemerkung, Brieftext</small></summary>'+aus(kopf)+aus(pers)+aus(rab)+aus(bem)+(stf?'':aus(brief))+aus(teil)+'</details>'+rest.map(aus).join('')}
var rechSecHTMLV231=rechSecHTML;
rechSecHTML=function(a){var h=rechSecHTMLV231.apply(this,arguments);if(!a||istDirekt(a)||isEU(a)||!a.rechnung||keineRechnung(a))return h;try{return rechOrdnen(a,h)}catch(e){console.error(e);return h}};

