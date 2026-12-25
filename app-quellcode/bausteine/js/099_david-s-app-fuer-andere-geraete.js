/* ⟪Baustein geraete228⟫ */
/* ===== 2.28: David’s APP für andere Geräte =====
   Ein kleines Fenster mit den direkten Downloads für Android, Windows und Mac (das eigene Gerät fehlt in der Liste) und dem Link zu GitHub.
   Am Computer steht für das Handy ein QR-Code da; auf dem Handy lässt sich der Link für den Computer teilen.
   Von selbst erscheint es nur beim Admin, nicht am ersten Tag einer neuen Firma und nie über einem offenen Fenster:
   «Jetzt nicht» (oder einfach schliessen) heisst in 30 Tagen wieder, «Nicht mehr anzeigen» nie mehr auf diesem Gerät.
   Jederzeit offen: Einstellungen › App-Version › «App für andere Geräte».
   Die App ruft dafür nichts im Internet ab; erst der Klick öffnet den Browser. Die Adressen ändern sich nie:
   Die Ausgabe «aktuell» auf GitHub enthält immer die neueste Version (siehe .github/workflows). */
var GW={SEITE:'https://github.com/Seededshee/servicemappe',TAGE:30,L:[
  {id:'android',n:'Android',t:'Handy und Tablet',f:'Davids-APP.apk'},
  {id:'windows',n:'Windows',t:'Windows 10 und 11',f:'Davids-APP-Setup.exe'},
  {id:'mac',n:'Mac',t:'ab macOS 12',f:'Davids-APP-Mac.dmg'}]};
(function(){var st=document.createElement('style');st.textContent=
  '.gwl{display:grid;gap:10px;margin:14px 0}.gwk{display:flex;gap:14px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:12px 14px}'+
  '.gwk>div{flex:1;min-width:0}.gwk b{display:block;font-size:17px}.gwk span{display:block;color:var(--ink-2)}.gwk p{margin:4px 0 0;color:var(--ink-2);font-size:14px;line-height:1.4}'+
  '.gwk svg.gwqr{flex:0 0 132px;width:132px;height:132px;border-radius:8px;background:#fff}.gwk>div .btn{margin-top:10px}.gwk>.btn{flex:none}'+
  '.gwmehr{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;margin:4px 0 0}.gwmehr .linkbtn{min-height:44px;display:inline-flex;align-items:center;margin:0}'+
  '@media(max-width:480px){.gwk svg.gwqr{flex-basis:112px;width:112px;height:112px}}';
  document.head.appendChild(st)})();
function gwAdresse(f){return GW.SEITE+'/releases/download/aktuell/'+f}
/* Wo läuft die App gerade? '' = als HTML-Datei im Browser */
function gwHier(){try{if(capNativ())return 'android'}catch(e){}if(typeof window!=='undefined'&&window.__TAURI_INTERNALS__)return /Mac/i.test(navigator.userAgent)?'mac':'windows';return ''}
function gwHandy(){return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)}
function gwQr(t){if(!window.qrcode)return '';var q=qrcode(0,'M');q.addData(t);q.make();var n=q.getModuleCount(),d='';
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z';
  return '<svg class="gwqr" viewBox="-3 -3 '+(n+6)+' '+(n+6)+'" role="img" aria-label="QR-Code" shape-rendering="crispEdges"><rect x="-3" y="-3" width="'+(n+6)+'" height="'+(n+6)+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>'}
function gwKarte(x,handy){var u=gwAdresse(x.f),qr=!handy&&x.id==='android'?gwQr(u):'',fern=handy&&x.id!=='android';
  var k=fern?'<button type="button" class="btn sm" data-act="gw-teilen" data-f="'+x.f+'" data-n="'+x.n+'">Link teilen</button>'
         :'<a class="btn sm" target="_blank" rel="noopener" href="'+esc(u)+'">'+(I.download||'')+'Herunterladen</a>';
  return '<div class="gwk">'+qr+'<div><b>'+x.n+'</b><span>'+x.t+'</span>'+(qr?'<p>Mit der Kamera scannen. Der Download startet auf dem Handy.</p>'+k:'')+'</div>'+(qr?'':k)+'</div>'}
function gwDialog(selbst){var hier=gwHier(),handy=hier?hier==='android':gwHandy(),L=GW.L.filter(function(x){return x.id!==hier});
  if(selbst)gwMerken({bis:Date.now()+GW.TAGE*864e5});
  openDialog('<h2>David’s APP für andere Geräte</h2><p class="hint" style="margin:0">Gratis. Alle Geräte arbeiten mit denselben Daten.</p>'+
    '<div class="gwl">'+L.map(function(x){return gwKarte(x,handy)}).join('')+'</div>'+(handy?'<p class="hint" style="margin:0">Den Link an dich selbst senden und am Computer öffnen.</p>':'')+
    '<div class="gwmehr"><a class="linkbtn inline" target="_blank" rel="noopener" href="'+GW.SEITE+'/releases">Alle Versionen auf GitHub</a>'+
      (isAdmin()?'<button type="button" class="linkbtn inline" data-act="invite">Schon installiert? Gerät verbinden</button>':'')+'</div>'+
    '<div class="foot">'+(selbst?'<button type="button" class="btn ghost" data-act="gw-nie">Nicht mehr anzeigen</button><button type="button" class="btn" data-act="dlg-close">Jetzt nicht</button>':'<button type="button" class="btn" data-act="dlg-close">Schliessen</button>')+'</div>',{center:true})}
async function gwTeilen(f,n){var u=gwAdresse(f);
  if(navigator.share){try{await navigator.share({title:'David’s APP ('+n+')',text:'David’s APP ('+n+')\n'+u});return}catch(e){if(e&&e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(u);toast('Kopiert')}catch(e){toast(u)}}
function gwStand(){try{return JSON.parse(lsGet('servicemappe.geraete')||'{}')||{}}catch(e){return {}}}
function gwMerken(o){lsSet('servicemappe.geraete',JSON.stringify(o))}
function gwFaellig(){if(!Auth.unlocked||!isAdmin()||neueFirma())return false;var g=gwStand();return !g.nie&&!(+g.bis>Date.now())}
/* Nach dem Anmelden warten, bis nichts anderes offen ist und niemand tippt */
function gwPlanen(){var v=0;if(!gwFaellig())return;(function warten(){setTimeout(function(){if(++v>20||!gwFaellig())return;var a=document.activeElement;
  if(document.hidden||S.view!=='home'||document.getElementById('scrim')||(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))){warten();return}
  gwDialog(true)},v?15000:5000)})()}
var afterUnlockV228=afterUnlock;
afterUnlock=async function(){var r=await afterUnlockV228.apply(this,arguments);try{gwPlanen()}catch(e){console.warn(e)}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="gw-"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();
  var x=b.dataset.act;if(x==='gw-open')gwDialog(false);else if(x==='gw-nie'){gwMerken({nie:1});closeDialog()}else if(x==='gw-teilen')gwTeilen(b.dataset.f,b.dataset.n)},true);

