/* ⟪Baustein kurse246⟫ */
/* ===== 2.46: Tageskurse für alle Währungen (David, 1.1. 01:08, 01:12 und 01:13: «Wenn der Kurs nicht geholt werden kann, muss das geschrieben sein.») =====
   kuHolen(von, nach, Tag) fragt die eigene sync.php (ab Version 12). Quellen: BAZG (Franken), Europäische Zentralbank (sonst), Coinbase und CoinGecko (Krypto).
   Ein geholter Tageskurs liegt als Datensatz «kurs» und gilt für alle Geräte; Krypto von heute wird jedes Mal neu geholt.
   Nie still ein alter Kurs: Geht es nicht, steht der Grund da, und man versucht es nochmals oder trägt ihn von Hand ein. «von Hand eingetragen» bleibt überall sichtbar. */
KINDS.kurs=1;
var KRY_C={BTC:['Bitcoin',8],ETH:['Ethereum',8],USDC:['USD Coin',6],USDT:['Tether',6],LTC:['Litecoin',8],TRX:['Tron',6],SOL:['Solana',8]},KUB={};
function kuFehler(art,t){var e=new Error(art),T={server:'Kurse für Krypto kommen über den eigenen Server. Er ist noch nicht eingerichtet.',netz:'Der Server ist nicht erreichbar.',bank:'Keine Internetverbindung.',alt:'Auf dem Server läuft noch eine ältere sync.php. Bitte die neue hochladen.',quelle:'Die Stelle, die den Kurs veröffentlicht, antwortet gerade nicht.',keiner:'Für diese Währung gibt es an diesem Tag keinen Kurs.'};e.kuArt=art;e.kuText=T[art]||t||'';return e}
function kuId(v,n,d){return 'ku-'+v+'-'+n+'-'+d}
function kuMerk(v,n,d,r){var id=kuId(v,n,d),x=rec(id);if(!x){x={id:id,kind:'kurs',createdAt:Date.now(),updatedAt:Date.now()};Store.cases.set(id,x)}Object.assign(x,{von:v,nach:n,d:d,k:r.k,q:r.q,tag:r.tag,zeit:r.zeit});touch(x,{now:true})}
async function kuHolen(v,n,d,neu){if(v===n)return {k:1,q:'',tag:d,zeit:Date.now()};var r,x,y;
  if(KRY_C[n]){if(KRY_C[v]){x=await kuHolen(v,CUR(),d,neu);y=await kuHolen(n,CUR(),d,neu);return {k:x.k/y.k,q:x.q,tag:x.tag,zeit:x.zeit}}x=await kuHolen(n,v,d,neu);return {k:1/x.k,q:x.q,tag:x.tag,zeit:x.zeit}}
  var live=KRY_C[v]&&d>=todayISO();r=live?null:rec(kuId(v,n,d));if(r&&r.k>0&&!neu)return {k:r.k,q:r.q,tag:r.tag,zeit:r.zeit};
  if(KRY_C[v]&&!srvBereit())throw kuFehler('server');if(navigator.onLine===false)throw kuFehler('bank');
  try{r=srvBereit()?await kuServer(v,n,d):await kuBanken(v,n,d)}catch(e){if(KRY_C[v]||!srvBereit())throw e;try{r=await kuBanken(v,n,d)}catch(e2){throw e}}
  if(!live)kuMerk(v,n,d,r);return r}
async function kuServer(v,n,d){var j;try{j=await egRuf('a=kurs&von='+encodeURIComponent(v)+'&nach='+encodeURIComponent(n)+'&tag='+encodeURIComponent(d),{timeout:60000})}
  catch(e){var c=e&&e.egCode||'';throw kuFehler(c==='kurs-netz'?'quelle':c==='kurs-keiner'?'keiner':c==='netz'?'netz':c==='anfrage'||c==='http400'||c==='http404'?'alt':'x',egFehlerText(e))}
  if(!(+j.kurs>0))throw kuFehler(j.kurs===undefined?'alt':'keiner');return {k:+j.kurs,q:String(j.quelle||''),tag:j.tag||d,zeit:(+j.zeit||0)*1000||Date.now()}}
/* ohne eigenen Server, nur Währungen: Kurse der Zentralbanken über frankfurter.dev, wie im Währungsrechner seit 2.9.9. Übertragen werden nur die zwei Währungen und der Tag */
async function kuBanken(v,n,d){var r,j;try{r=await fetch('https://api.frankfurter.dev/v2/rate/'+encodeURIComponent(v.toLowerCase())+'/'+encodeURIComponent(n.toLowerCase())+(d<todayISO()?'?date='+encodeURIComponent(d):''),{cache:'no-store',signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(25000):undefined})}catch(e){throw kuFehler('bank')}
  if(!r.ok)throw kuFehler(r.status===404||r.status===422||r.status===400?'keiner':'quelle');try{j=await r.json()}catch(e){throw kuFehler('quelle')}if(!(+j.rate>0))throw kuFehler('keiner');return {k:+j.rate,q:'frankfurter',tag:/^\d{4}-\d\d-\d\d$/.test(j.date||'')?j.date:d,zeit:Date.now()}}
/* Kurse zeigen mit genug Stellen: 80'123.45, 0.93918, 0.00580211 */
function kuZahl(k){k=+k||0;if(k>=1000)return chf(Math.round(k*100)/100);var s=k>=1?k.toFixed(5):k.toPrecision(6);if(/e/.test(s))s=k.toFixed(12);return zsMap(s.replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,''))}
/* Kryptomengen: nie mehr Stellen, als die Währung hat */
function kuMenge(m,c){var n=(KRY_C[c]||['',8])[1];return zsMap((+m||0).toFixed(n).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,''))}
function kuZahlLesen(v){v=String(v==null?'':v).replace(/[\s'’\u00a0\u202f]/g,'');if(!v)return 0;var k=v.lastIndexOf(','),p=v.lastIndexOf('.');if(k>=0&&p>=0)v=k>p?v.replace(/\./g,'').replace(',','.'):v.replace(/,/g,'');else if(k>=0)v=v.replace(',','.');return /^\d*\.?\d+$|^\d+\.$/.test(v)?parseFloat(v):NaN}
function kuQuelle(r){if(!r)return '';if(r.hand)return uiWort('Von Hand eingetragen');var q=String(r.q||'').split(' und ').map(function(x){return x==='EZB'?uiWort('Europäische Zentralbank'):x==='BAZG'?uiWort('Bundesamt für Zoll (BAZG)'):x==='frankfurter'?uiWort('Zentralbanken')+' (frankfurter.dev)':x}).join(' + ');return q}
function kuWann(r){return r&&r.tag?fmtDate(r.tag)+(r.zeit&&isoOf(r.zeit)===r.tag&&/Coin/.test(r.q||'')?', '+kasUhr(r.zeit):''):''}
/* ---------- Kasten mit dem Kurs: holt ihn selbst und meldet ihn über auf(r) ---------- */
function kuKasten(id,v,n,d,auf,r){KUB[id]={v:v,n:n,d:d,auf:auf,st:'',r:null,nr:0};if(r&&r.k>0){KUB[id].r=r;KUB[id].st=r.hand?'hand':'da';kuZeig(id);auf(r);return}kuLos(id)}
function kuLos(id,neu){var B=KUB[id],nr;if(!B)return;B.st='holt';nr=++B.nr;kuZeig(id);B.auf(null);kuHolen(B.v,B.n,B.d,neu).then(function(r){if(KUB[id]!==B||B.nr!==nr)return;B.r=r;B.st='da';kuZeig(id);B.auf(r)},function(e){if(KUB[id]!==B||B.nr!==nr)return;if(!e.kuArt)console.warn('Kurs',e);B.r=null;B.st='fehlt';B.text=e.kuText||'';kuZeig(id);B.auf(null)})}
function kuZeig(id){var el=document.getElementById(id),B=KUB[id],e1;if(!el||!B)return;e1='1 '+B.v;
  el.innerHTML=B.st==='holt'?'<p class="hint kuholt" role="status">Kurs wird geholt …</p>':B.st==='da'?zl([{act:'ku-hand',d:{k:id},t:'<span class="notr">'+esc(e1)+'</span>',s:'<span class="notr">'+esc([kuQuelle(B.r),kuWann(B.r)].filter(Boolean).join(', '))+'</span>',w:esc(B.n+' '+kuZahl(B.r.k)),roh:1}]):
    (B.st==='fehlt'?'<div class="note warn" role="alert"><b>Der Kurs liess sich nicht holen.</b> <span>'+esc(uiWort(B.text))+'</span></div>'+zl([{act:'ku-neu',d:{k:id},ic:I.sync,t:'Nochmals versuchen'},{act:'ku-hand',d:{k:id},ic:I.pen,t:'Kurs von Hand eintragen'}],'matz'):
    '<label class="fld"><span class="lab"><span>Kurs</span>: <span class="notr">'+esc(e1+' =')+'</span></span><span class="kasf"><b class="notr">'+esc(B.n)+'</b><input data-kuh="'+esc(id)+'" inputmode="decimal" autocomplete="off" placeholder="0.00" value="'+(B.r&&B.r.k?esc(kuZahl(B.r.k)):'')+'"></span><span class="fhint">Von Hand eingetragen</span></label>'+zl([{act:'ku-neu',d:{k:id},ic:I.sync,t:'Kurs online holen'}]))}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="ku-"]');if(!b||b.disabled||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();var act=b.dataset.act,id=b.dataset.k,B=KUB[id];
  if(act==='ku-neu')kuLos(id,true);else if(act==='ku-hand'&&B){B.st='hand';if(B.r)B.r={k:B.r.k,q:'',hand:1,tag:B.d,zeit:Date.now()};kuZeig(id);B.auf(B.r);var i=document.querySelector('[data-kuh="'+id+'"]');if(i){i.focus();i.select()}}},true);
document.addEventListener('input',function(ev){var t=ev.target,B;if(!t||!t.dataset)return;if(t.dataset.kuh){B=KUB[t.dataset.kuh];if(!B)return;var k=kuZahlLesen(t.value);B.r=k>0?{k:k,q:'',hand:1,tag:B.d,zeit:Date.now()}:null;B.auf(B.r)}});
/* ---------- Währungsrechner (gibt es seit 2.9.9 unter «Mehr»): holt den Tageskurs jetzt selbst, auch für Krypto, und sagt es, wenn das nicht geht ---------- */
var WRK={st:'',text:''};
wrEzb=async function(){var v=WR.von,n=WR.nach;WRK={st:'holt',text:''};wrNeu();try{var r=await kuHolen(v,n,todayISO(),true);if(WR.von!==v||WR.nach!==n)return;WRK={st:'',text:''};wrKursSet(v,n,r.k,fmtDate(r.tag),r.q)}catch(e){if(!e.kuArt)console.warn('Kurs',e);if(WR.von!==v||WR.nach!==n)return;WRK={st:'fehlt',text:e.kuText||''}}wrNeu()};
function wrAlt(){var k=wrKursGet(WR.von,WR.nach);return WR.von!==WR.nach&&!(k&&(k.q==='Admin'||k.d===fmtDate(todayISO())))}
var wrOeffnenV246=wrOeffnen;wrOeffnen=function(){WRK={st:'',text:''};var r=wrOeffnenV246.apply(this,arguments);if(wrAlt())wrEzb();return r};
document.addEventListener('change',function(e){var t=e.target;if(t&&(t.id==='wrVon'||t.id==='wrNach')){WRK={st:'',text:''};if(wrAlt())wrEzb()}});
function wrHinweis(kk,k){var q=kk&&kk.q,t=!(kk&&k)||k===1&&!q?'':q==='Admin'?'Kurs aus Admin › Rechnungswesen › Preise.':q==='von Hand'||!q?'<span>Von Hand eingetragen</span>'+(kk.d?' <span class="notr">('+esc(kk.d)+')</span>':''):'<span class="notr">'+esc(kuQuelle({q:q==='online'||q==='EZB'?'frankfurter':q})+', '+(kk.d||''))+'</span>';
  if(WRK.st==='holt')return 'Kurs wird geholt …';if(WRK.st==='fehlt')return '<span class="kunot"><b>Der Kurs liess sich nicht holen.</b> <span>'+esc(uiWort(WRK.text))+'</span></span>'+(t?'<br><span>Das ist der letzte Kurs:</span> '+t:'');return t||'Noch kein Kurs: von Hand eintragen oder online holen.'}
var wrOptsV246=wrOpts;wrOpts=function(an){return wrOptsV246.apply(this,arguments)+(srvBereit()?'<optgroup label="Krypto">'+Object.keys(KRY_C).map(function(c){return '<option value="'+c+'"'+(an===c?' selected':'')+'>'+c+' · '+KRY_C[c][0]+'</option>'}).join('')+'</optgroup>':'')};
var wrFmtV246=wrFmt;wrFmt=function(n,c){return KRY_C[c]&&n!=null&&isFinite(n)?c+' '+kuMenge(n,c):wrFmtV246.apply(this,arguments)};
/* ---------- Belege in anderer Währung: der Betrag steht gleich umgerechnet da ---------- */
function kuBelegHTML(D){return '<div class="note" style="margin:0 0 10px">'+uiSatz('Der Beleg lautet auf @.','<b>'+esc(D.fremd)+'</b>')+'</div><div id="bbKu" style="margin:0 0 12px"></div>'}
function kuBeleg(D){if(!D||!D.fremd||!document.getElementById('bbKu'))return;kuKasten('bbKu',D.cur,bbCur(),D.datum&&D.datum<=todayISO()?D.datum:todayISO(),function(r){if(BU.D!==D)return;D.kurs=r;if(!r)return;D.L.forEach(function(l,i){if(!(l.fb>0)||l.hand)return;l.b=bc(l.fb*r.k)/gT();var e=document.querySelector('[data-bb="b"][data-i="'+i+'"]');if(e)e.value=gFest(l.b)})},D.kurs&&D.kurs.k>0&&D.kuD===D.datum?D.kurs:null);D.kuD=D.datum}
function kuBelegText(D){return D&&D.fremd&&D.kurs&&D.kurs.k>0?' · '+D.fremd+' × '+kuZahl(D.kurs.k):''}
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.dataset&&t.dataset.bb==='b'&&BU.D&&BU.D.L[+t.dataset.i])BU.D.L[+t.dataset.i].hand=1});
document.addEventListener('change',function(ev){var t=ev.target;if(t&&t.id==='bbDat'&&BU.D&&BU.D.fremd&&t.value&&t.value!==BU.D.kuD){BU.D.datum=t.value;BU.D.kurs=null;kuBeleg(BU.D)}});
/* ---------- Konten in anderer Währung auf der Seite «Geld» ---------- */
var KUH={};
/* Kurs von heute, ohne zu warten: null, solange er noch unterwegs ist; {fehlt:1}, wenn er sich nicht holen liess (nach 10 Minuten nochmals) */
function kuHeute(v,fertig){var n=CUR(),k=v+n,x=KUH[k];if(v===n)return {k:1};if(x&&x.r&&Date.now()-x.am<6e5)return x.r;if(x&&x.holt)return x.r||null;KUH[k]={holt:1,am:Date.now(),r:x&&x.r&&x.r.k?x.r:null};
  kuHolen(v,n,todayISO()).then(function(r){KUH[k]={r:r,am:Date.now()};fertig()},function(e){KUH[k]={r:{fehlt:1,text:e.kuText||''},am:Date.now()};fertig()});return KUH[k].r}
