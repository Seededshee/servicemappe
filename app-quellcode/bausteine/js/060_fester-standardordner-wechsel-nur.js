/* ⟪Baustein ablage2⟫ */

/* ===== 2.9.11: fester Standardordner, Wechsel nur im Admin =====
   Android-App: ohne eigene Wahl landen alle Dateien in «Interner Speicher › Download › DavidsAPP».
   Diesen Ordner zeigt jeder Dateimanager unter «Download». «Ordner öffnen» springt direkt hin.
   Ein anderer Ordner lässt sich nur im Admin (Daten & Archiv › Ablageordner) wählen. */
var ABL_STD='Interner Speicher › Download › DavidsAPP';
function ablSaf(){return !!(ABL.info&&ABL.info.name)}
ablOrt=function(){if(ablSaf())return ABL.info.pfad||ABL.info.name;return ablAndroid()?ABL_STD:'Download-Ordner'};
var ablSchreibenV2911=ablSchreiben;
ablSchreiben=async function(name,data,mime){
  if(ablAndroid()){if(ABL.info===null&&!ABL._st){ABL._st=1;await ablStatus()}
    if(ablSaf())return ablSchreibenV2911.apply(this,arguments);
    try{var r=await capRufen('Ablage','standardSchreiben',{name:name,mime:mime||'application/octet-stream',data:await ablB64(data,mime)});if(r&&r.ok)return {name:r.name,ordner:ABL_STD}}catch(e){console.warn(e)}
    return null}
  return ablSchreibenV2911.apply(this,arguments)};
if(typeof cwListe==='function'){var cwListeV2911=cwListe;cwListe=async function(re){
  if(ablAndroid()&&!ablSaf()){var a=[];try{var r=await capRufen('Ablage','standardListe',{});a=((r&&r.files)||[]).filter(function(f){return re.test(f.name)}).map(function(f){f.std=1;return f})}catch(e){}
    var b=[];try{b=await cwListeV2911.apply(this,arguments)}catch(e){}
    var seen={};return a.concat(b).filter(function(f){if(seen[f.name])return false;seen[f.name]=1;return true}).sort(function(x,y){return (y.mtime-x.mtime)||(x.name<y.name?1:-1)}).slice(0,40)}
  return cwListeV2911.apply(this,arguments)}}
if(typeof cwLesen==='function'){var cwLesenV2911=cwLesen;cwLesen=async function(f){
  if(ablAndroid()&&!ablSaf()&&f&&f.std){try{var r=await capRufen('Ablage','standardLesen',{name:f.name}),d=r&&r.data;if(d){
      var typ=/\.json$/i.test(f.name)?'application/json':/\.txt$/i.test(f.name)?'text/plain':'application/octet-stream',b=atob(d),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
      return new File([u],f.name,{type:typ,lastModified:f.mtime||Date.now()})}}catch(e){}}
  return cwLesenV2911.apply(this,arguments)}}
async function ablOeffnen(){
  if(!ablAndroid()){toast('Die Dateien liegen im '+ablOrt()+'.');return}
  try{var r=await capRufen('Ablage','oeffnen',{});if(r&&r.wie==='downloads')toast('Im Ordner «Download» den Ordner «DavidsAPP» öffnen.')}
  catch(e){toast('Kein Dateimanager gefunden. Im Dateimanager: '+ablOrt())}}
/* Schema: wo die Dateien liegen */
function ablPfadSVG(){var p=ablOrt().split(' › ');if(p.length<2)p=['Gerät'].concat(p);
  var w=360,x=8,h='<svg viewBox="0 0 '+w+' '+(p.length*34+10)+'" width="100%" style="max-width:420px;display:block;margin:6px 0 10px" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">';
  p.forEach(function(t,i){var y=6+i*34,xx=x+i*22;
    if(i)h+='<path d="M'+(xx-12)+' '+(y-12)+'v16h10"/>';
    h+='<path d="M'+xx+' '+(y+4)+'h9l3 3h14v15h-26z"'+(i===p.length-1?' stroke-width="2.4"':'')+'/><text x="'+(xx+34)+'" y="'+(y+19)+'" font-size="14" fill="currentColor" stroke="none"'+(i===p.length-1?' font-weight="700"':'')+'>'+esc(t)+'</text>'});
  return h+'</svg>'}
ablDialog=function(erst){
  if(!ablKann())return;
  if(erst||!isAdmin()){
    openDialog('<h2>Hier liegen deine Dateien</h2><p>PDF-Dokumente, Backups, Abgleich-Dateien und Listen speichert die App immer an diesem Ort:</p>'+ablPfadSVG()+
      '<p class="hint">Im Dateimanager: «'+esc(ablOrt())+'». Ändern kann der Admin unter Admin › Daten & Archiv › Ablageordner.</p>'+
      '<div class="foot">'+(ablAndroid()?'<button type="button" class="btn" data-act="abl-oeffnen">Ordner öffnen</button>':'')+'<button type="button" class="btn primary" data-act="abl-spaeter">OK</button></div>');return}
  openDialog('<h2>Anderen Ablageordner wählen</h2><p>Standard ist «'+esc(ablAndroid()?ABL_STD:'Download-Ordner')+'». Nur wählen, wenn die Dateien woanders hin sollen.</p>'+
    ablSchemaSVG()+ablSchritteHTML()+'<p class="hint">Zurück zum Standard: Admin › Daten & Archiv › Ablageordner. Gilt nur für dieses Gerät.</p>'+
    '<div class="foot"><button type="button" class="btn" data-act="abl-spaeter">Abbrechen</button><button type="button" class="btn primary" data-act="abl-waehlen">Ordner wählen</button></div>')};
ablKarteHTML=function(){
  if(!ablKann())return '';var i=ABL.info,adm=isAdmin();
  var txt=i&&i.verloren?'Die Freigabe für den gewählten Ordner ist weg. Die App speichert wieder im Standardordner.':'';
  return '<div class="card" id="ablCard"><h2>Ablageordner</h2>'+ablPfadSVG()+(txt?'<p class="hint">'+esc(txt)+'</p>':'')+
    '<p class="hint">Hier landen PDF-Dokumente, Backups, Abgleich-Dateien und Listen. '+(ablSaf()?'Eigener Ordner (nur dieses Gerät).':'Standardordner.')+'</p>'+
    '<div class="actions">'+(ablAndroid()?'<button type="button" class="btn primary" data-act="abl-oeffnen">Ordner öffnen</button>':'')+
    (adm?'<button type="button" class="btn" data-act="abl-dialog">Anderen Ordner wählen</button>'+(ablSaf()?'<button type="button" class="btn" data-act="abl-weg">Zurück zum Standard</button>':''):'<span class="hint">Ändern: Admin › Daten & Archiv.</span>')+'</div></div>'};
document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-act="abl-oeffnen"]');if(!b)return;e.preventDefault();e.stopPropagation();ablOeffnen()},true);
/* Erster Start: nur auf Android einmal zeigen, wo die Dateien liegen (kein Wählen nötig) */
ablAnbieten=function(){if(ABL._gefragt)return;ABL._gefragt=true;
  ablStatus().then(function(){if(!ablAndroid())return;
    if(!ablLs('migr2911')){ablLs('migr2911','1');
      if(ablSaf()&&!ablLs('bewusst')){ablVergessen().then(function(){setTimeout(function(){if(!document.getElementById('scrim'))ablDialog(true)},1200)});return}}
    if(ablLs('info2911'))return;ablLs('info2911','1');
    setTimeout(function(){if(!document.getElementById('scrim'))ablDialog(true)},1200)})};
/* Wer im Admin bewusst einen eigenen Ordner wählt, behält ihn */
var ablWaehlenV2911=ablWaehlen;ablWaehlen=async function(){var ok=await ablWaehlenV2911.apply(this,arguments);if(ok)ablLs('bewusst','1');return ok};
var ablVergessenV2911=ablVergessen;ablVergessen=async function(){ablLs('bewusst',null);return ablVergessenV2911.apply(this,arguments)};
/* Admin › Daten & Archiv › Ablageordner */
if(typeof admTilesHTML==='function'){var admTilesHTMLV2911=admTilesHTML;admTilesHTML=function(head,T){
  try{if(ablKann()&&Array.isArray(T)&&!T.some(function(x){return x.id==='ablage'}))T=T.concat([{id:'ablage',t:'Ablageordner',ic:'db',s:ablOrt(),dir:'dat',html:ablKarteHTML()}])}catch(e){}
  return admTilesHTMLV2911.call(this,head,T)}}

