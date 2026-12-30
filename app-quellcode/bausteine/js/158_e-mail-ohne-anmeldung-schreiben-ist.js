/* ⟪Baustein post242⟫ */
/* ===== 2.42.0: E-Mail – «Ohne Anmeldung schreiben» ist eine eigene, sichtbare Möglichkeit; die Anmeldung ist zuerst eingeklappt ===== */
function yxOhneHTML(vorn){return '<div class="card yxohne'+(vorn?' vorn':'')+'" id="yxOhne"><h2>Ohne Anmeldung schreiben</h2><div class="actions"><button type="button" class="btn'+(vorn?' primary':'')+'" data-act="mail-new">'+YI.stift+'<span>E-Mail schreiben</span></button></div><p class="hint" data-kurz="0" style="margin:10px 0 0">Ohne Konto und ohne Server: Die App schreibt Empfänger, Betreff und Text und öffnet die Mail-App dieses Geräts. Die E-Mail steht danach beim Kunden und beim Auftrag.</p></div>'}
var yxAnmHTMLV242=yxAnmHTML;
yxAnmHTML=function(){var h=yxAnmHTMLV242.apply(this,arguments);try{var d=document.createElement('div');d.innerHTML=h;var c=d.querySelector('#yxAnm');if(!c)return h;var o=c.querySelector('.yxanmohne');if(o)o.remove();
    var A=e2MeineKonten(),offen=A.some(function(k){var s=e2Status(k);return s==='passwort'||s==='fehler'}),vorn=!A.length&&!ekSrvDa(),k=c.querySelector('.yxanmkopf'),nm=k&&k.querySelector('p.notr'),tx=c.querySelector('.yxanmtxt');if(k)k.remove();
    if(tx){var hi=[].filter.call(c.children,function(x){return x.classList.contains('hint')&&x!==tx}).pop();if(hi)c.insertBefore(tx,hi);else c.appendChild(tx);tx.style.margin='10px 0 0'}
    c.classList.remove('card');var auf=YX.anmAuf!=null?YX.anmAuf:offen;
    var f='<details class="ddgrp yxfach" id="yxFach"'+(auf?' open':'')+'><summary><span class="lab">'+(nm?'Auf diesem Gerät anmelden':'E-Mail-Konto anmelden')+'</span><span class="ddsum notr">'+(nm?nm.innerHTML:'')+'</span>'+I.chev+'</summary><div class="kf-in">'+c.outerHTML+'</div></details>';
    return vorn?yxOhneHTML(true)+f:f+yxOhneHTML(false)}catch(e){console.warn(e);return h}};
document.addEventListener('toggle',function(ev){var d=ev.target;if(d&&d.id==='yxFach'&&d.isConnected)YX.anmAuf=d.open},true);

