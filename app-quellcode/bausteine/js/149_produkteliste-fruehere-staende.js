/* ⟪Baustein katalog2411⟫ */
/* ===== 2.41.1: Produkteliste: frühere Stände, Standardkatalog nur auf diesem Gerät, neue Einträge nur durch den Admin =====
   Frühere Stände: Vor der ersten Änderung eines Tages legt das Gerät die Liste, wie sie war, in einen von 14 Plätzen (je Gerät, reihum).
   Die Plätze sind gewöhnliche Datensätze und gehen mit dem Abgleich an alle Geräte. Älter als 14 Tage wird nicht mehr gezeigt.
   Lagerbestände liegen in einem eigenen Datensatz («lager») und bleiben beim Wiederherstellen, wie sie sind.
   Standardkatalog: gilt nur auf dem Gerät, auf dem er gewählt wurde (Merker im Gerät, kein Abgleich). Die Liste des Teams bleibt.
   Verteilt der Admin die Liste, gilt sie auf allen Geräten wieder. */
var KAT_TAGE=14,KAT_LOKAL='servicemappe.katLokal',KAT_L=null;
function katTag(ms){var d=new Date(ms||Date.now());return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())}
function katTeamRec(){var r=Store.cases.get('katalog');return r&&!r.deleted&&Array.isArray(r.items)?r:null}
function katLokalAus(){KAT_L=0;try{localStorage.removeItem(KAT_LOKAL)}catch(e){}}
function katLokalAn(){if(KAT_L===null)KAT_L=+lsGet(KAT_LOKAL)||0;if(!KAT_L)return false;var r=katTeamRec();if(r&&(+r.verteiltAt||0)>KAT_L){katLokalAus();return false}return true}
function katStandardItems(){var s=stdRec('katalog');return (s?s.items:DEFAULT_KATALOG).map(katNorm)}
var katalogV2411=katalog;
katalog=function(){if(katLokalAn())return katStandardItems();return katalogV2411.apply(this,arguments)};
function katDarfNeu(){if(!isAdmin()){toast('Neue Einträge macht der Admin. Er verteilt die Liste an alle Geräte.');return false}
  if(katLokalAn()){toast('Auf diesem Gerät gilt der Standardkatalog. Zuerst «Liste des Teams wieder verwenden».');return false}return true}
function katStaende(){var L=[],ab=Date.now()-KAT_TAGE*86400000;Store.cases.forEach(function(r){if(r&&!r.deleted&&r.kst&&r.kind==='katalog'&&Array.isArray(r.items)&&r.tag&&(r.at||0)>=ab)L.push(r)});
  return L.sort(function(a,b){return (b.at||0)-(a.at||0)})}
/* Die Liste, wie sie jetzt ist, in einen Platz legen. vorHolen: eigener Platz für den Stand direkt vor einem Wiederherstellen. */
function katStandMerken(vorHolen){var r=katTeamRec(),heute=katTag(),now=Date.now(),id;   /* noch keine Liste: Der Stand davor ist die leere Liste */
  if(vorHolen)id='kst-'+Dev.id()+'-r';
  else{if(katStaende().some(function(s){return s.tag===heute&&!s.vr}))return;id='kst-'+Dev.id()+'-'+(Math.floor(now/86400000)%KAT_TAGE)}
  var s=Store.cases.get(id);if(!s||s.deleted){s={id:id,kind:'katalog',kst:1,createdAt:now};Store.cases.set(id,s)}
  s.tag=heute;s.at=now;s.dev=Dev.id();s.devName=Dev.label();s.von=userName();s.items=r?clone(r.items):clone(DEFAULT_KATALOG);if(vorHolen)s.vr=1;else delete s.vr;touch(s,{now:true})}
var saveKatalogV2411=saveKatalog;
saveKatalog=function(items){if(katLokalAn()){toast('Auf diesem Gerät gilt der Standardkatalog. Zuerst «Liste des Teams wieder verwenden».');return}
  try{katStandMerken(false)}catch(e){console.warn(e)}
  return saveKatalogV2411.apply(this,arguments)};
function katStandInfo(s){var J={},S2={},anders=0,fehlt=0,jetzt=katalogV2411();jetzt.forEach(function(it){J[it.id]=JSON.stringify(it)});
  s.items.forEach(function(it){S2[it.id]=1;if(!J[it.id])fehlt++;else if(JSON.stringify(katNorm(it))!==J[it.id])anders++});
  return {n:s.items.length,anders:anders,fehlt:fehlt,neu:jetzt.filter(function(it){return !S2[it.id]}).length}}
function katStaendeDialog(){if(!isAdmin())return;var L=katStaende(),gesehen={},h='<h2>Frühere Stände</h2>',z='';
  L.forEach(function(s){var key=s.tag+'|'+(s.vr?1:0)+'|'+JSON.stringify(s.items);if(gesehen[key])return;gesehen[key]=1;var i=katStandInfo(s),gleich=!i.anders&&!i.fehlt&&!i.neu;
    z+='<div class="kstrow"><div class="kst-t"><b class="notr">'+esc(fmtDate(s.tag))+'</b><div class="kst-z">'+(s.vr?'Stand vor dem letzten Wiederherstellen':'Stand vor den Änderungen dieses Tages')+'</div>'+
      '<div class="kst-z"><span>Produkte</span>: <b class="notr">'+i.n+'</b>'+(gleich?' · <span>wie heute</span>':(i.anders?' · <span>anders als heute</span>: <b class="notr">'+i.anders+'</b>':'')+(i.fehlt?' · <span>heute nicht mehr da</span>: <b class="notr">'+i.fehlt+'</b>':'')+(i.neu?' · <span>seither neu</span>: <b class="notr">'+i.neu+'</b>':''))+
      (s.devName?' · <span class="notr">'+esc(s.devName)+'</span>':'')+'</div></div>'+(gleich?'':'<button class="btn sm" data-act="kst-holen" data-id="'+esc(s.id)+'">Wiederherstellen</button>')+'</div>'});
  h+=(z||'<p class="hint">Noch keine</p>')+'<p class="hint" data-kurz="0" style="margin:10px 0 0">Die App merkt sich die Produkteliste vor der ersten Änderung eines Tages, 14 Tage lang. Lagerbestände bleiben beim Wiederherstellen, wie sie sind.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>';
  openDialog(h,{wide:true})}
function katStandHolen(id){var s=Store.cases.get(id);if(!s||s.deleted||!s.kst||!isAdmin())return;
  confirmDialog('Wiederherstellen','Die Liste wird auf allen Geräten ersetzt. Lagerbestände bleiben, wie sie sind.','Wiederherstellen',function(){
    katLokalAus();katStandMerken(true);saveKatalogV2411(clone(s.items));toast('Wiederhergestellt');katalogEditor()})}
function katLokalFragen(){if(!isAdmin())return;
  confirmDialog('Standardkatalog auf diesem Gerät','Dieses Gerät zeigt danach den Standardkatalog. Die Liste des Teams bleibt, wie sie ist, und nichts wird abgeglichen.','Standardkatalog wiederherstellen',function(){
    KAT_L=Date.now();lsSet(KAT_LOKAL,String(KAT_L));toast('Gespeichert');katalogEditor()})}
function katVerteilen(){if(!isAdmin())return;var lokal=katLokalAn();
  confirmDialog('An alle Geräte verteilen',lokal?'Alle Geräte bekommen den Standardkatalog dieses Geräts. Die bisherige Liste des Teams bleibt 14 Tage unter «Frühere Stände».':'Alle Geräte verwenden wieder diese Liste','An alle Geräte verteilen',function(){
    var items=clone(katalog());katLokalAus();
    if(lokal||!katTeamRec()){try{katStandMerken(true)}catch(e){}saveKatalogV2411(items)}
    var r=katTeamRec();r.verteiltAt=Date.now();r.verteiltVon=userName();touch(r,{now:true});toast('Liste verteilt. Die anderen Geräte bekommen sie beim nächsten Abgleich.');katalogEditor()})}
/* Werkzeuge der Produkteliste (nur Admin): direkt bei «Importieren, Exportieren, Teilen» */
function katWerkzeugHTML(){return '<button data-act="kst-liste">'+I.sync+'<div>Frühere Stände<span>Die Liste von einem der letzten 14 Tage zurückholen</span></div></button>'+
  '<button data-act="kat-verteilen">'+I.share+'<div>An alle Geräte verteilen<span>Alle Geräte verwenden wieder diese Liste</span></div></button>'}
function katNurAdminHTML(){return '<div class="card" id="katNurAdmin"><h2>Neues Produkt</h2><p class="hint" style="margin:0">'+(isAdmin()?'Auf diesem Gerät gilt der Standardkatalog. Zuerst «Liste des Teams wieder verwenden».':'Neue Einträge macht der Admin. Er verteilt die Liste an alle Geräte.')+'</p></div>'}
var katalogPageHTMLV2411=katalogPageHTML;
katalogPageHTML=function(){var h=katalogPageHTMLV2411.apply(this,arguments);
  if(katLokalAn())h='<div class="card katlokal" id="katLokal"><h2>Standardkatalog auf diesem Gerät</h2><p style="margin:0 0 10px">Auf diesem Gerät gilt der Standardkatalog. Die Liste des Teams ist unverändert.</p>'+
    '<div class="actions"><button class="btn primary" data-act="kat-team">Liste des Teams wieder verwenden</button></div>'+
    '<p class="hint" data-kurz="0" style="margin:10px 0 0">Verteilt der Admin die Liste, gilt sie auch hier wieder.</p></div>'+h;
  return h};
/* Eine hochgeladene Liste gehört in die Liste des Teams: Der Standardkatalog dieses Geräts endet damit. */
var lstApplyV2411=lstApply;
lstApply=function(kind,aoa){if(kind==='katalog'&&katLokalAn())katLokalAus();return lstApplyV2411.apply(this,arguments)};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled)return;var act=b.dataset.act;
  if(act!=='kst-liste'&&act!=='kst-holen'&&act!=='kat-verteilen'&&act!=='kat-team')return;if(!Auth.unlocked||!Auth.user)return;
  if(act==='kst-liste'){katStaendeDialog();return}
  if(act==='kst-holen'){katStandHolen(b.dataset.id);return}
  if(act==='kat-verteilen'){katVerteilen();return}
  if(act==='kat-team'){katLokalAus();toast('Gespeichert');katalogEditor();return}
});

/* ----- Lager: unter 5 Stück kommt von selbst die Meldung «nachbestellen» ----- */
function lagerTief(){var r=lagerRec(),L=[];if(!r||!r.items)return L;var ET=ersatzteile(),KA=katalogV2411();
  Object.keys(r.items).forEach(function(k){var n=r.items[k];if(typeof n!=='number'||n>ET_MIN)return;var w=k.slice(2),art=k.slice(0,2)==='a:';
    function passt(x){return art?String(x.artnr||'').trim()===w:x.id===w}
    var e=ET.filter(passt)[0],it=e||KA.filter(passt)[0];if(!it)return;
    L.push({k:k,n:n,name:it.bez||it.name||it.artnr||w,et:!!e})});
  return L}
ADM_NOTIF.push(function(){var L=lagerTief();if(!L.length)return [];
  var o=[{lvl:L.some(function(x){return x.n<=0})?'rot':'gelb',t:'Lager: Bestand unter 5 Stück. Bitte nachbestellen.',act:'et-all',btn:'Ersatzteile'}];
  L.filter(function(x){return !x.et}).slice(0,3).forEach(function(x){o.push({lvl:x.n<=0?'rot':'gelb',t:'Lager: '+x.name+(x.n<=0?' ist aufgebraucht':' – noch '+x.n+' Stück'),act:'et-all',btn:'Ersatzteile'})});
  return o});
function lagerNach(){try{var t=document.querySelector('.toast');if(!t)return;var l=uiLang(),x=(l&&l!=='de')?uiText('Bitte nachbestellen.',l):null,s=document.createElement('span');   /* uiLang() ist auf Deutsch 'de'; uiText('…','de') gäbe Englisch */s.className='tz notr';s.textContent=x||'Bitte nachbestellen.';t.appendChild(s)}catch(e){}}

