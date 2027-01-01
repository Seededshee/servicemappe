/* ⟪Baustein alltag241⟫ */
/* ===== 2.41: Restliche Punkte aus dem Alltagstest und der Nacht vom 30.12.2026 ===== */

/* --- Teilrechnung: Zahlung von Hand vermerken ---
   Eine Teilrechnung liess sich nur über die Bankdatei als bezahlt vermerken. Wer keine Bankdatei einliest, sah den Betrag weiter als offen,
   bis auch die Schlussrechnung bezahlt war. Jetzt hat jede Teilrechnung «Als bezahlt markieren» (und «Zahlung zurücksetzen»). */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="teil-paid"],[data-act="teil-unpaid"]');if(!b)return;
  ev.preventDefault();ev.stopPropagation();
  try{if(typeof pFinanzen==='function'&&!pFinanzen()){lehrlingStop('Zahlung vermerken');return}
    var a=rec(b.dataset.id),i=+b.dataset.i,x=a&&teilrechnungen(a)[i];if(!x)return;
    /* Die Zahlung steht auch in der Liste der Zahlungen, wie bei der Bankdatei: So zählt sie in der MWST und in den Quartalszahlen am richtigen Tag. */
    var re=a.rechnung;
    if(b.dataset.act==='teil-paid'){if(x.bezahltAm)return;if(gdFrage(b,uiWort('Teilrechnung')+' '+trNum(a,i)))return;x.bezahltAm=todayISO();x.bezahltHand=1;
      if(re)re.zahlungen=(re.zahlungen||[]).filter(function(z){return z.tr!==x.id}).concat([{id:'hand-'+newId(),dt:x.bezahltAm,betrag:r2(+x.betrag||0),ref:'',quelle:gdHand(GDM),at:Date.now(),by:userName(),tr:x.id}]);
      logEvent(a,'Teilrechnung '+trNum(a,i)+' als bezahlt markiert');touch(a,{now:true,meta:true});stay();toast('Als bezahlt markiert')}
    else{var zt=((re&&re.zahlungen)||[]).filter(function(z){return z.tr===x.id&&buGeldKonto(z.quelle)==='kasse'})[0];if(zt&&kbHalt(zt.dt,{w:'troffen',a:a.id,z:x.id}))return;delete x.bezahltAm;delete x.bezahltHand;if(re&&Array.isArray(re.zahlungen))re.zahlungen=re.zahlungen.filter(function(z){return z.tr!==x.id});
      logEvent(a,'Zahlung zurückgesetzt, Teilrechnung '+trNum(a,i)+' wieder offen');touch(a,{now:true,meta:true});stay()}
  }catch(e){console.warn('teil241',e)}},true);

