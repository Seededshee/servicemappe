/* ⟪Baustein alltag240⟫ */
/* ===== 2.40: Funde aus dem Alltagstest, Runde 2 (was kein Geld ist) ===== */

/* --- Lieferung: «Wir bringen sie mit» ---
   Eine Bestellung mit Montage kannte nur «Abholen im Laden» und «Versand mit der Post». Der häufigste Weg beim Installateur fehlte:
   Die Ware kommt zum Termin mit. Ist ein Servicegang erledigt, während die Ware im Lager liegt, gilt sie als geliefert.
   Ein abgeschlossener Auftrag ohne gewählten Weg zeigt nicht mehr «Im Lager, Lieferung offen». */
LIEF_ART.mit='Wir bringen sie mit';LIEF_KURZ.mit='Wir bringen sie mit';
var liefStandTextV240=liefStandText;
liefStandText=function(a){try{var l=liefOf(a),bs=bestellStatus(a.bestellung);
    if(l.art==='mit'){if(l.erledigtAt)return 'Geliefert';return bs==='geliefert'?'Bereit zum Mitbringen':BESTELL_LABEL[bs]}
    if(!l.art&&bs==='geliefert'&&a.status==='abgeschlossen')return 'Geliefert'}catch(e){}
  return liefStandTextV240.apply(this,arguments)};
var liefClsV240=liefCls;
liefCls=function(a){try{var l=liefOf(a);if(!l.art&&a.status==='abgeschlossen'&&bestellStatus(a.bestellung)==='geliefert')return 'ok'}catch(e){}return liefClsV240.apply(this,arguments)};
var liefSchrittV240=liefSchritt;
liefSchritt=function(a){var l=liefOf(a);
  if(!l.art)return {t:'Die Ware ist im Lager. Wie kommt sie zum Kunden?',b:'<button class="btn" data-act="asec" data-v="bestell">'+I.box+'Lieferung festlegen</button>'};
  if(l.art==='mit'){var kn='<button class="btn primary" data-act="lf-done">'+I.check,kt='Geliefert';return {t:'Die Ware ist bereit. Wir bringen sie zum Termin mit.',b:kn+kt+'</button><button class="btn ghost" data-act="asec" data-v="bestell">Lieferung ansehen</button>'}}
  return liefSchrittV240.apply(this,arguments)};
var liefCardHTMLV240=liefCardHTML;
liefCardHTML=function(a,kurz){var h=liefCardHTMLV240.apply(this,arguments);if(!h)return h;
  try{var l=liefOf(a),closed=a.status==='abgeschlossen',mit=l.art==='mit';
    h=h.split('Die Ware kommt ins Lager. Danach holt der Kunde ab, oder sie geht mit der Post an ihn.').join('Die Ware kommt ins Lager. Danach holt der Kunde ab, sie geht mit der Post, oder wir bringen sie zum Termin mit.');
    if(closed&&!l.art&&bestellStatus(a.bestellung)==='geliefert')h=h.split('<b>noch offen</b>').join('<b>–</b>');   /* abgeschlossen: kein «Weg: noch offen» mehr */
    /* dritter Knopf */
    var i=h.indexOf('data-act="lf-art" data-v="versand"'),j=i<0?-1:h.indexOf('</button>',i);
    if(j>0){var kn='<button type="button" data-act="lf-art" data-v="mit" aria-pressed="'+mit+'"'+(closed||l.erledigtAt?' disabled':'')+'>',kt=LIEF_KURZ.mit;h=h.slice(0,j+9)+kn+kt+'</button>'+h.slice(j+9)}
    /* Die Erklärung steht unter der Auswahl, nicht darüber */
    var hp='<p class="hint" style="margin:0 0 8px">Die Ware kommt ins Lager. Danach holt der Kunde ab, sie geht mit der Post, oder wir bringen sie zum Termin mit.</p>',hk=h.indexOf(hp),sg='<div class="seg" role="group" aria-label="Lieferung">';
    if(hk>=0&&h.indexOf(sg)>hk){var ohne=h.slice(0,hk)+h.slice(hk+hp.length),s0=ohne.indexOf(sg),e0=ohne.indexOf('</div>',s0);if(e0>0)h=ohne.slice(0,e0+6)+hp.replace('margin:0 0 8px','margin:8px 0 0')+ohne.slice(e0+6)}
    if(mit){
      if(l.erledigtAt){var wann=esc(fmtStamp(l.erledigtAt)),wer=l.erledigtBy?esc(anzeigeName(null,l.erledigtBy)):'',beides=wer?[wann,wer].join(' · '):wann;
        h=h.replace(/(<p class="hint" style="margin:12px 0 0;color:var\(--ok\)">)[^<]*(<\/p>)/,function(m,p1,p2){return p1+uiSatz('Geliefert am @.',beides)+p2});
        h=h.split('<span>Abgeholt</span>').join('<span>Geliefert</span>')}
      h=h.split('Vom Kunden abgeholt</button>').join('Geliefert</button>');
      h=h.split('Sobald die Ware eingetroffen ist, hier als abgeholt markieren.').join('Sobald die Ware eingetroffen ist, bringen wir sie zum Termin mit.')}
  }catch(e){console.warn('lief',e)}
  return h};
/* Servicegang erledigt und die Ware lag bereit: Sie ist jetzt beim Kunden */
function liefMitErledigt(e){try{if(!e||e.kind!=='einsatz'||e.status!=='erledigt'||!e.auftragId)return false;var a=rec(e.auftragId);if(!a||a.deleted)return false;var l=a.lieferung;
    if(!l||l.art!=='mit'||l.erledigtAt||bestellStatus(a.bestellung)!=='geliefert')return false;
    l.erledigtAt=e.erledigtAt||Date.now();l.erledigtBy=userName();try{liefLog(a,'Ware geliefert')}catch(x){}try{kgAusBestellung(a)}catch(x){}return a}catch(x){return false}}
var touchV240l=touch;
touch=function(r,opts){var x=touchV240l.apply(this,arguments);try{var a=liefMitErledigt(r);if(a)touchV240l.call(this,a,{now:true,meta:true})}catch(e){}return x};

/* --- Anfahrt auf Rechnung und Kostenvoranschlag: «(von Hauptsitz aus)» nur, wenn die Firma mehr als einen Ausgangsort hat --- */
function anfMehrere(){try{return anfBasen().length>1}catch(e){return true}}
function anfKlammer(basis){return anfMehrere()?['(Pauschale, von ',basis,' aus)'].join(''):'(Pauschale)'}
var anfTextV240=anfText;
anfText=function(s){if(!anfMehrere()&&s)return s.rest?'Pauschale':['Pauschale',s.ort].join(' ');return anfTextV240.apply(this,arguments)};

/* --- Zeiterfassung: Wer noch nie gestempelt hat, hat kein Soll ---
   Seit 2.28.1 zählt das Soll ab dem ersten erfassten Tag. Der heutige Tag zählte trotzdem schon: Ein neuer Mitarbeiter (und jede Firma,
   die gar nicht stempelt) sah auf «Heute» jeden Arbeitstag «Soll 8:24 · Saldo −8:24». Jetzt beginnt das Konto mit dem ersten Stempeln.
   Der Tag bleibt ein Arbeitstag: Der Knopf «Kommen» steht weiter da. */
var zeDaySollV240=zeDaySoll;
zeDaySoll=function(iso,day,uid){try{if(uid&&!zeHasEntry(day)&&!(day&&day.o)&&!zeStart(uid))return 0}catch(e){}
  return zeDaySollV240.apply(this,arguments)};

/* --- Zeitkonto: Der laufende Tag zählt erst mit dem Feierabend ---
   «Soll bis heute» rechnete den heutigen Tag von Mitternacht an voll ein, die gearbeitete Zeit zählt aber erst nach dem Feierabend.
   Wer +2:00 im Konto hatte, sah den ganzen Tag «Saldo −6:24». Jetzt zählt der heutige Tag (Soll wie Ist) erst, wenn er abgeschlossen ist. */
var zeMonthV240=zeMonth;
zeMonth=function(uid,ym){var m=zeMonthV240.apply(this,arguments);
  try{var h=todayISO();if(m&&ym===h.slice(0,7)){var r=zeRec(uid,ym),day=r?zeDay(r,h):null,st=zeState(day);
    if(st==='neu'||st==='arbeit'||st==='pause'){var ds=zeDayKind(h,day,uid)==='schule'?0:(+zeDaySoll(h,day,uid)||0);
      if(ds>0){m.sollBis-=ds;m.saldoBis+=ds;m.neuBis+=ds}}}}catch(e){}
  return m};

/* Der Hinweis dazu steht direkt unter den Zahlen des laufenden Monats */
function zeHeuteOffenHint(uid){try{var h=todayISO(),r=zeRec(uid,h.slice(0,7)),day=r?zeDay(r,h):null,st=zeState(day);
  if((st==='neu'||st==='arbeit'||st==='pause')&&zeDayKind(h,day,uid)!=='schule'&&(+zeDaySoll(h,day,uid)||0)>0)return '<p class="hint" style="margin:4px 0 0">Der heutige Tag zählt mit dem Feierabend.</p>'}catch(e){}return ''}

/* --- Kleinmaterial mit festem Preis ---
   Der Haken «Kleinmaterial» im Rapport setzte eine Position ohne Preis: Auf der Rechnung stand «Preis folgt», bis jemand ihn von Hand
   nachtrug. Unter Einstellungen › Preise lässt sich jetzt ein fester Betrag hinterlegen. Leer bleibt alles wie bisher. */
try{DEFAULT_SETTINGS.kleinmaterial='';if(typeof BUERO_SET!=='undefined'&&BUERO_SET.indexOf('kleinmaterial')<0)BUERO_SET.push('kleinmaterial')}catch(e){}
function kleinPreis(){try{var v=num(settings().kleinmaterial);return v>0?String(v):''}catch(e){return ''}}

/* --- Bestellung mit Montage: kurzer Rapport statt des langen Installationsformulars ---
   Der Servicegang für die Montage öffnete sich mit dem Formular «Installation» (14 Abschnitte aus der Unterhaltungselektronik).
   Jetzt kommt das Formular, das die Firma sonst braucht (kurzer Rapport). Wer im Fenster «Servicegang planen» einmal «Installation»
   wählt, bekommt auf diesem Gerät weiterhin das Installationsformular. Die Ware gilt als «Wir bringen sie mit». */
function montageForm(){try{return lsGet('servicemappe.sgIA')==='1'?'IA':sgFormPref()}catch(e){return 'SF'}}
document.addEventListener('click',function(ev){try{var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nf-type"]');if(!b)return;lsSet('servicemappe.sgIA',b.getAttribute('data-v')==='IA'?'1':'0')}catch(e){}},true);
function montageLieferung(a){try{if(a&&a.kind==='auftrag'&&!(a.lieferung&&a.lieferung.art))a.lieferung=Object.assign(a.lieferung||{},{art:'mit',at:Date.now(),by:userName()})}catch(e){}}

