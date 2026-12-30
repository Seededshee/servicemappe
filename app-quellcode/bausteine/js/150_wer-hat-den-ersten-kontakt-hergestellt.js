/* ⟪Baustein kontakte2411⟫ */
/* ===== 2.41.1: Wer hat den ersten Kontakt hergestellt? =====
   Jeder Kunde und jeder Kontakt trägt seit jeher, wer ihn erfasst hat. Der Admin sieht das jetzt beim Benutzer (Admin › Mitarbeiter). */
function erstKontakte(uid){var L=[];['kunde','kontakt'].forEach(function(k){recs(k).forEach(function(r){if(r.createdBy===uid)L.push(r)})});return L.sort(function(a,b){return (b.createdAt||0)-(a.createdAt||0)})}
function erstKontakteHTML(uid){var L=erstKontakte(uid);
  return '<details class="qshelp erstk" id="erstKontakte"><summary>Erfasste Kunden und Kontakte <span class="cnt">'+L.length+'</span></summary>'+
    (L.length?L.slice(0,300).map(function(r){var n=r.kind==='kunde'?(kName(r)||r.firma||''):([r.firma,r.name].filter(Boolean).join(' · '));
      return '<div class="kstrow"><div class="kst-t"><b class="notr">'+esc(n)+'</b><div class="kst-z"><span class="notr">'+esc(fmtDate(katTag(r.createdAt)))+'</span> · <span>'+(r.kind==='kunde'?'Kunde':'Kontakt')+'</span></div></div></div>'}).join(''):'<p class="hint" style="margin:8px 0 0">Noch keine</p>')+
    '<p class="hint" data-kurz="0" style="margin:8px 0 0">Wer einen Kunden oder Kontakt neu erfasst, steht hier. So ist klar, wer den ersten Kontakt hergestellt hat.</p></details>'}
var userDialogV2411=userDialog;
userDialog=function(u){var r=userDialogV2411.apply(this,arguments);try{if(u&&u.id&&isAdmin()){var f=document.querySelector('#scrim .dialog .foot');if(f)f.insertAdjacentHTML('beforebegin',erstKontakteHTML(u.id))}}catch(e){}return r};

/* ----- Techniker: Vorgeschlagen werden neben den schon verwendeten Namen alle Benutzer mit dem Bereich «Service» ----- */
var staffPoolV2411=staffPool;
staffPool=function(){var L=staffPoolV2411.apply(this,arguments),hid=hiddenNames(),da={};L.forEach(function(n){da[String(n).toLowerCase()]=1});
  try{benutzer().forEach(function(u){if(!u||u.disabled||!u.name||userBereiche(u.id).indexOf('service')<0)return;var k=u.name.toLowerCase();if(da[k]||hid.indexOf(k)>=0)return;da[k]=1;L.push(u.name)})}catch(e){}
  return L};

/* ----- Servicegang ist vor Ort: Der Schritt heisst dort «Bestandsaufnahme vor Ort». In der Werkstatt bleibt «Bestandsaufnahme». ----- */
try{(function(){var sr=(SCHEMA.SR.sections||[]).filter(function(s){return s.id==='bestand'})[0];if(!sr||sr.t!=='Bestandsaufnahme')return;
  Object.keys(SCHEMA).forEach(function(k){if(k==='SR')return;var L=SCHEMA[k].sections||[],i=L.indexOf(sr);if(i>=0)L[i]=Object.assign({},sr)});   /* dieselbe Vorlage steckt auch in der Werkstattreparatur */
  sr.t='Bestandsaufnahme vor Ort'})()}catch(e){}

