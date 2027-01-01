/* ⟪Baustein server246⟫ */
/* ===== 2.46: Ohne eigenen Server steht nirgends etwas, das ihn braucht (David, 1.1.2027, 15:58) =====
   Messenger, Webshop, Kontaktformular, Online-Termine, Backup auf dem Webspace und Kryptowährungen erscheinen erst, wenn der Server eingerichtet ist.
   Was er übernimmt und was neu dazukommt, steht kurz unter Admin › Abgleich & Geräte › «Abgleich über Server». */
var SRV_NUR={msg:1,shop:1};
function srvFehltFuer(k){return !!SRV_NUR[k]&&!pfServer()}
var brauchtV246s=braucht;braucht=function(k){return srvFehltFuer(k)?false:brauchtV246s.apply(this,arguments)};
var bedarfZeileV246=bedarfZeile;bedarfZeile=function(k){return srvFehltFuer(k)?null:bedarfZeileV246.apply(this,arguments)};
var vkZaListeV246s=vkZaListe;vkZaListe=function(){return vkZaListeV246s.apply(this,arguments).filter(function(x){return x[0]!=='krypto'||kryMit()})};
function srvWasHTML(){function z(ic,t,s){return {ic:ic,t:t,s:s}}return '<h3 class="sub3" style="margin-top:0">Das übernimmt der Server</h3>'+zl([z(I.sync,'Abgleich','Jedes Gerät alle 5 Minuten, von selbst. Abgleichen von Hand fällt weg.'),z(I.mail,'E-Mails','Auf jedem Gerät, auch auf dem iPhone.')],'matz')+
  '<h3 class="sub3">Das kommt neu dazu</h3>'+zl([z(I.msg,'Messenger','Nachrichten und Fotos im Team, verschlüsselt.'),z(I.web,'Webshop und Webseite','Bestellungen, Kontaktformular und Online-Termine kommen direkt in die App.'),z(I.upload,'Backup auf dem Webspace','Zusätzlich zu den Geräten, verschlüsselt.'),z(I.coin,'Kryptowährungen','Annehmen zum Kurs des Tages.')],'matz')+'<h3 class="sub3">Einrichten</h3>'}
var srvKarteHTMLV246=srvKarteHTML;srvKarteHTML=function(){var h=srvKarteHTMLV246.apply(this,arguments),i;if(!isAdmin()||pfServer()||geraetWartetAufAbgleich())return h;i=h.indexOf('<div class="card" id="fbxCard"');if(i>0)h=h.slice(0,i);return h.replace('<h2>Abgleich über Server</h2>',function(m){return m+srvWasHTML()})};
var nfbHTMLV246=nfbHTML;nfbHTML=function(){if(pfServer())return nfbHTMLV246.apply(this,arguments);var A=NFB_TEILE;NFB_TEILE=A.filter(function(x){return x[0]!=='Der Server fällt aus'});try{return nfbHTMLV246.apply(this,arguments)}finally{NFB_TEILE=A}};
/* Abgleich: Ohne Server und ohne Postfach steht nur der Stand von Hand da */
var abgStatusHTMLV246=abgStatusHTML;abgStatusHTML=function(){var h=abgStatusHTMLV246.apply(this,arguments);if(abgAuto()||pfConf())return h;try{var d=document.createElement('div'),b;d.innerHTML=h;b=d.querySelector('.abgbox');if(b&&d.querySelectorAll('.abgbox').length>1)b.remove();return d.innerHTML}catch(e){return h}};
