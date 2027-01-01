/* ⟪Baustein einfuegen246⟫ */
/* ===== 2.46: «Adresse einfügen» und «Visitenkarte» sind ein Kasten (David, 1.1.2027, 08:25: «kann das nicht zusammen?») =====
   Kopierter Text oder ein Foto: Beides füllt dieselben Felder aus. Der Kasten sieht aus wie «Art» und «Anrede» darunter und ist zu, bis man ihn braucht.
   Er steht jetzt auch bei neuen Lieferanten und Partnern. Ist alles ausgefüllt, geht er zu, und darunter steht «Ausgefüllt. Bitte kurz prüfen.» */
efBoxHTML=function(){var bild=buLesbar(),karte='<span>Visitenkarte</span>: <span>Die App liest Name und Adresse</span>';
  return '<details class="ddgrp efdd" id="efBox"><summary><span class="lab">Adresse einfügen</span><span class="ddsum"><span>'+(bild?'Text oder Foto':'Kopierter Text')+'</span></span>'+I.chev+'</summary><div class="ddbody">'+
    zl([{act:'ef-text',ic:I.paste,t:'Kopierter Text',s:'<span class="notr">WhatsApp</span>, <span>E-Mail</span>'},bild&&!isPC()?{act:'ef-foto',ic:I.camera,t:'Foto machen',s:karte}:null,bild?{act:'ef-bild',ic:I.upload,t:'Bild wählen',s:isPC()?karte:''}:null],'matz')+
    '<textarea id="efTa" rows="3" hidden aria-label="Adresse einfügen" placeholder="Hier einfügen: Adresse, Nachricht oder Signatur"></textarea></div></details><p class="hint" id="efMsg" role="status" hidden></p>'};
efMelden=function(t,ok){var m=document.getElementById('efMsg'),b=document.getElementById('efBox');if(!m)return;m.innerHTML=t;m.className='hint'+(ok?' efok':'');m.hidden=!t;if(ok&&b)b.open=false};
/* ohne=1: ein vorhandenes Bild wählen (Foto einer Karte, Bildschirmfoto eines Kontakts), sonst am Handy gleich die Kamera */
efFoto=async function(ohne){var f=await bildWahl(!ohne&&!isPC()),b=document.getElementById('efBox');if(!f||!b)return;efMelden('Wird geladen …');b.insertAdjacentHTML('afterend','<div class="bblauf" id="efLauf" style="margin:0 0 12px"><i></i></div>');
  try{var t=await textAusBild(f,function(x){var e=document.getElementById('efLauf');if(e)e.firstChild.style.width=Math.max(3,Math.round(x))+'%'});if(document.getElementById('efBox'))efVerarbeiten(t,true)}catch(e){console.warn('Visitenkarte',e);efMelden('Das Bild konnte nicht gelesen werden.')}
  var l=document.getElementById('efLauf');if(l)l.remove()};
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ef-bild"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();efFoto(true)},true);
/* Lieferant oder Partner: eigene Felder, der Name ist dort die Ansprechperson */
function ktFuellen(o){var tel=String(o.mobil||o.festnetz||''),W,w=o.plz||o.ort?document.querySelector('#scrim [data-kt="land"]'):null,l=w&&(o.land||LAND());try{var c=telCheck(tel);if(c&&c.ok&&c.fmt)tel=c.fmt}catch(e){}
  if(w&&l&&w.value!==l){w.value=l;w.dispatchEvent(new Event('change',{bubbles:true}))}
  W={firma:o.firma,name:[o.vorname,o.nachname].filter(Boolean).join(' '),email:o.email,tel:tel,strasse:o.strasse,plz:o.plz,ort:o.ort};
  Object.keys(W).forEach(function(f){var i=W[f]?document.querySelector('#scrim [data-kt="'+f+'"]'):null;if(!i)return;i.value=String(W[f]);i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})}
function efKontakt(){return !!document.querySelector('#scrim #ktFirma')}
var nkFuellenV246=nkFuellen;nkFuellen=function(o){return efKontakt()?ktFuellen(o):nkFuellenV246.apply(this,arguments)};
var efVerarbeitenV246=efVerarbeiten;efVerarbeiten=function(t,ohne){return efVerarbeitenV246.call(this,t,ohne||efKontakt())};
var kontaktDialogV246=kontaktDialog;kontaktDialog=function(c){var r=kontaktDialogV246.apply(this,arguments);try{var f=document.getElementById('ktFirma'),g=f&&f.closest('.grid');if(g&&!(c&&c.id)&&!document.getElementById('efBox'))g.insertAdjacentHTML('beforebegin',efBoxHTML())}catch(e){console.warn(e)}return r};
(function(){var st=document.createElement('style');st.textContent='.efdd{margin:0 0 10px}.efdd>summary{min-height:48px;padding:10px 14px}.efdd>summary .lab{font-size:15px;font-weight:500;color:var(--ink)}.efdd>summary .ddsum{font-size:15px}.efdd .ddbody{max-height:none;overflow:visible;padding-bottom:14px}.efdd textarea{width:100%;box-sizing:border-box;margin-top:10px;padding:12px 14px;border:1.5px solid var(--line-strong);border-radius:14px;background:var(--field);color:var(--ink);font:inherit;font-size:16px;line-height:1.45}#efMsg{margin:-2px 0 14px}';document.head.appendChild(st)})();
