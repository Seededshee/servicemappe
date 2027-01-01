/* ⟪Baustein land246⟫ */
/* ===== 2.46: Tansania, Sansibar, Uganda, Ruanda, Burundi und DR Kongo; Kenia ergänzt (David, 1.1.2027, 14:17 und 14:19) =====
   «Suaheli bitte mit rein und passende Länder aktualisieren und alle individuellen Funktionen bauen.»
   1. Jedes Land hat Währung, Vorwahl, MWST-Sätze, Landessprachen, Pflicht-Hinweis, Abzüge beim Lohn (lohn246) und «Mobile Money» als Zahlungsart.
   2. Sansibar gehört zu Tansania, hat aber eine eigene Steuerbehörde und eigene Sätze. Die App führt es als eigenes Land (Kürzel XZ, für Dateien TZ).
   3. In allen sieben Ländern braucht es zur Rechnung eine Quittung aus dem System der Steuerbehörde. Die App ist dort nicht angebunden: Man stellt sie dort aus und trägt Nummer und Code
      (oder den QR-Code) bei der Rechnung ein. Sie stehen dann auf der Rechnung; fehlt die Nummer, steht es unter «Im Büro erledigen».
   Sätze und Pflichten: Stand Januar 2027, siehe infos/LAENDER.md. */
var LAND_XZ='XZ',XZ_NAME={ar:'زنجبار',hi:'ज़ंजीबार',zh:'桑吉巴',ja:'ザンジバル',th:'แซนซิบาร์',fa:'زنگبار',ru:'Занзибар',mk:'Занзибар',de:'Sansibar',fi:'Sansibar',is:'Sansibar',es:'Zanzíbar'};
[['TZ','255'],['XZ','255'],['UG','256'],['RW','250'],['BI','257'],['CD','243']].forEach(function(x){if(!TEL_CC.some(function(y){return y[0]===x[0]}))TEL_CC.push(x)});
Object.assign(LAND_SPR,{TZ:['sw','en'],XZ:['sw','en','ar'],KE:['en','sw'],UG:['en','sw'],RW:['en','fr','sw'],BI:['fr','sw','en'],CD:['fr','sw']});
Object.assign(LAND_SATZ,{TZ:18,XZ:15,KE:16,UG:18,RW:18,BI:18,CD:16});Object.assign(MW_LAND,{TZ:[16,0],XZ:[18,0],KE:[0],UG:[0],RW:[0],BI:[10,0],CD:[8,5,0]});
Object.assign(LAND_CUR,{TZ:'TZS',XZ:'TZS',UG:'UGX',RW:'RWF',BI:'BIF',CD:'CDF'});Object.assign(ZS_LAND,{BI:'c',CD:'c'});
/* System der Steuerbehörde: [Name, MWST-Satz] */
var STQ={TZ:'EFD, VFD (TRA)',XZ:'VFMS (ZRA)',KE:'eTIMS (KRA)',UG:'EFRIS (URA)',RW:'EBM (RRA)',BI:'EBMS (OBR)',CD:'Facture normalisée (DGI)'};
Object.keys(STQ).forEach(function(l){LAND_PFLICHT[l]='MWST '+LAND_SATZ[l]+' %. Pflicht ist eine Steuerquittung über '+STQ[l]+'. Die App ist dort nicht angebunden: im System der Steuerbehörde ausstellen und die Nummer bei der Rechnung eintragen.'});
var dnNameV246=dnName;dnName=function(code,typ,l){if(code===LAND_XZ&&typ==='region')return XZ_NAME[l||uiLang()||'de']||'Zanzibar';return dnNameV246.apply(this,arguments)};
/* Die Vorwahl +255 gibt es nur einmal */
var telCCSelectHTMLV246=telCCSelectHTML;telCCSelectHTML=function(){var A=TEL_CC;TEL_CC=A.filter(function(x){return x[0]!==LAND_XZ});try{return telCCSelectHTMLV246.apply(this,arguments)}finally{TEL_CC=A}};
function landIso(l){return l===LAND_XZ?'TZ':l}
var probeOrtV246=probeOrt;probeOrt=function(){var r=probeOrtV246.apply(this,arguments),T={TZ:['11101','Dar es Salaam'],XZ:['71101','Zanzibar'],KE:['00100','Nairobi'],UG:['','Kampala'],RW:['','Kigali'],BI:['','Bujumbura'],CD:['','Kinshasa']};return r&&r[1]?r:T[LAND()]||r};
/* ---------- «Mobile Money»: zahlen mit dem Handy. In der Schweiz ist es TWINT, hier M-Pesa, Airtel Money, MTN und andere ---------- */
var LAND_MOMO={TZ:1,XZ:1,KE:1,UG:1,RW:1,BI:1,CD:1};
function twGibt(){return landCH()||!!LAND_MOMO[LAND()]}
function twWort(){return landCH()?'TWINT':'Mobile Money'}
function twKarte(a,b,c){return function(){return landCH()?a:twGibt()?b:c}}
function twFeld(L,k,f){L.forEach(function(x){if(x[0]===k)Object.defineProperty(x,1,{get:f,set:function(){},enumerable:true,configurable:true})})}
var twKonto=twKarte('Karte und TWINT','Karte und Mobile Money','Karte');
twFeld(BZ_ART,'twint',twWort);twFeld(VK_ZA,'twint',twWort);twFeld(BB_BEZ,'karte',twKarte('Mit Karte oder TWINT','Mit Karte oder Mobile Money','Mit Karte'));twFeld(BU_ROLLEN,'karte',twKonto);
/* ---------- Nummer der Steuerquittung bei der Rechnung ---------- */
var STQD=null;
function stqOn(){return STQ[LAND()]||''}
function stqHat(re){return !!(re&&re.stq&&(re.stq.nr||re.stq.url))}
/* Jede Rechnung braucht ihre eigene Quittung, auch eine Teilrechnung: t = Nummer der Teilrechnung, leer = die Rechnung selbst */
function stqZiel(a,t){return t===''||t==null?a&&a.rechnung:teilrechnungen(a)[+t]}
function stqNr(a,t){var n=String((a.rechnung||{}).nr||'');return t===''||t==null?n:n.replace(/-K\d+$/,'')+'-'+trBst(a,+t)+trNum(a,+t)}
function stqReihe(a,t){var z=stqZiel(a,t),q=(z&&z.stq)||{};return {act:'stq-auf',d:{id:a.id,t:t},ic:I.scan||I.invoice,t:'Steuerquittung',s:'<span class="notr">'+esc(t===''?stqOn():stqNr(a,t))+'</span>',w:stqHat(z)?'<span class="notr">'+esc(q.nr||'OK')+'</span>':'<span class="kasm">Nummer eintragen</span>',roh:1}}
function stqZeile(a){return zl([stqReihe(a,'')].concat(teilrechnungen(a).map(function(_t,i){return stqReihe(a,String(i))})),'matz')}
var rechSecHTMLV246=rechSecHTML;rechSecHTML=function(a){var h=rechSecHTMLV246.apply(this,arguments);if(!a||!a.rechnung||!stqOn()||!h||a.rechnung.storniert)return h;try{var d=document.createElement('div'),c;d.innerHTML=h;c=d.querySelector('.card');if(!c)return h;c.insertAdjacentHTML('afterend','<div class="card nofalt" id="stqKarte">'+stqZeile(a)+'</div>');return d.innerHTML}catch(e){console.warn('Steuerquittung',e);return h}};
function stqDialog(id,t){var a=rec(id),re=stqZiel(a,t),q=(re&&re.stq)||{},nr=re?stqNr(a,t):'';if(!re)return;STQD={id:id,t:t||'',url:q.url||''};openDialog('<h2>Steuerquittung</h2><p class="hint" style="margin:-4px 0 12px"><span class="notr">'+esc(stqOn())+(nr?' · '+esc(nr):'')+'</span></p><p>Im System der Steuerbehörde ausstellen und hier eintragen. Nummer und QR-Code stehen danach auf der Rechnung.</p>'+zl([{act:'stq-scan',ic:I.camera,t:'QR-Code der Quittung scannen',s:STQD.url?'Gelesen':''}])+
  '<label class="fld" style="margin-top:12px"><span class="lab">Nummer</span><input id="stqN" autocomplete="off" autocapitalize="characters" value="'+esc(q.nr||'')+'"></label><label class="fld"><span class="lab">Prüfcode (freiwillig)</span><input id="stqC" autocomplete="off" autocapitalize="characters" value="'+esc(q.c||'')+'"></label><p class="err" id="stqErr" role="alert"></p><div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button><button type="button" class="btn primary" data-act="stq-ok">Speichern</button></div>',{center:true})}
/* Der QR-Code enthält meist eine Adresse zum Prüfen; die Nummer steckt darin */
function stqAusQr(t){t=String(t||'').trim();var o={url:/^https?:\/\//i.test(t)?t:'',nr:''},m;if(!o.url)o.nr=t.slice(0,60);else if((m=/[?&](?:invoiceno|invoice|fdn|fiscaldocumentnumber|receipt|code|id|no|n)=([A-Za-z0-9\-\/_%]{4,60})/i.exec(t)))o.nr=decodeURIComponent(m[1]);else if((m=/\/([A-Za-z0-9\-_]{4,60})\/?(?:[?#].*)?$/.exec(t)))o.nr=m[1];return o}
async function stqScan(){var D=STQD;if(!D)return;var n=(document.getElementById('stqN')||{}).value||'',c=(document.getElementById('stqC')||{}).value||'',t=await Scan.open('QR-Code der Quittung scannen','Den QR-Code auf der Quittung fotografieren.',['']);stqDialog(D.id,D.t);var N=document.getElementById('stqN'),C=document.getElementById('stqC');if(N)N.value=n;if(C)C.value=c;if(!t)return;var o=stqAusQr(t);STQD.url=o.url;if(N&&!n)N.value=o.nr}
function stqOk(){var D=STQD,a=D&&rec(D.id),z=a&&stqZiel(a,D.t),n=String((document.getElementById('stqN')||{}).value||'').trim(),c=String((document.getElementById('stqC')||{}).value||'').trim(),e;if(!z)return;if(!n&&!z.stq){if((e=document.getElementById('stqErr')))e.textContent=uiWort('Bitte die Nummer eintragen.');return}
  if(n)z.stq={nr:n.slice(0,80),c:c.slice(0,80),url:String(D.url||'').slice(0,400),s:stqOn(),at:Date.now(),von:userName()};else delete z.stq;touch(a,{now:true});audit('Steuerquittung eingetragen: '+stqNr(a,D.t)+' '+n);STQD=null;closeDialog();stay();toast('Gespeichert')}
/* Auf der Rechnung: oben rechts der QR-Code zum Prüfen, darunter System, Nummer und Code */
var buildRechnungPdfV246=buildRechnungPdf;buildRechnungPdf=async function(snap){var bytes=await buildRechnungPdfV246.apply(this,arguments);try{if(!snap||!snap.rechnung||!window.PDFLib)return bytes;var nr=String(snap.rechnung.nr||''),q=null;if(!nr)return bytes;recs('auftrag').forEach(function(a){if(q)return;if(stqHat(a.rechnung)&&(a.rechnung.nr===nr||reNrMitKennung(a.rechnung)===nr))q=a.rechnung.stq;else teilrechnungen(a).forEach(function(t,i){if(!q&&stqHat(t)&&stqNr(a,i)===nr)q=t.stq})});if(!q)return bytes;
    var doc=await PDFLib.PDFDocument.load(bytes),pg=doc.getPages()[Math.min(snap.keinBrief?0:1,doc.getPageCount()-1)],W=pg.getWidth(),H=pg.getHeight(),fo=await doc.embedFont(PDFLib.StandardFonts.Helvetica),cl=pdfCleaner(fo),T=[q.s,q.nr,q.c].filter(Boolean).map(cl),s=q.url&&window.qrcode?17*72/25.4:0,w=Math.max.apply(null,[s].concat(T.map(function(t){return fo.widthOfTextAtSize(t,6.2)}))),x=W-57-w,y=H-12-s;
    pg.drawRectangle({x:x-3,y:y-T.length*7.4-2,width:w+6,height:s+T.length*7.4+6,color:PDFLib.rgb(1,1,1)});if(s){var k=qrcode(0,'M');k.addData(q.url);k.make();var n=k.getModuleCount(),cs=s/n,x0=x+(w-s)/2;for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(k.isDark(r,c))pg.drawRectangle({x:x0+c*cs,y:y+(n-1-r)*cs,width:cs+.05,height:cs+.05,color:PDFLib.rgb(0,0,0)})}
    T.forEach(function(t,i){pg.drawText(t,{x:x+(w-fo.widthOfTextAtSize(t,6.2))/2,y:y-7.4*(i+1),size:6.2,font:fo,color:PDFLib.rgb(.2,.2,.2)})});return await doc.save()}catch(e){console.warn('Steuerquittung',e);return bytes}};
/* Verschickte Rechnungen der letzten 60 Tage ohne Nummer */
function stqFehlt(){if(!stqOn())return [];var ab=ktrIsoPlus(todayISO(),-60);var L=[];recs('auftrag').forEach(function(a){var re=a.rechnung;if(!re||re.storniert||String(re.datum||todayISO())<ab)return;if((reVersandt(re)||reBezahlt(re))&&!stqHat(re))L.push({a:a,t:''});if((a.docs||[]).some(function(d){return d.typ==='teilrechnung'}))teilrechnungen(a).forEach(function(t,i){if(!stqHat(t))L.push({a:a,t:String(i)})})});return L}
function stqListe(){var L=stqFehlt();openDialog('<h2>Steuerquittung fehlt</h2><p class="hint notr" style="margin:-4px 0 12px">'+esc(stqOn())+'</p>'+(L.length?zl(L.map(function(x){var a=x.a,k=kundeOf(a);return {act:'stq-auf',d:{id:a.id,t:x.t},t:esc(stqNr(a,x.t)+(k?' · '+kName(k):'')),troh:1,s:'<span class="notr">'+esc(fmtDate(a.rechnung.datum||''))+'</span>'}})):'<div class="emptyline">Nichts offen.</div>')+'<div class="foot"><button type="button" class="btn" data-act="dlg-close">Schliessen</button></div>',{center:true})}
BRO.mehr.push(function(){var L=pFinanzen()?stqFehlt():[];return L.length?{act:'stq-liste',d:{},n:L.length,t:'Steuerquittung fehlt',s:null,rot:false}:null});
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="stq-"]');if(!b||b.disabled||!Auth.unlocked)return;var a=b.dataset.act;ev.preventDefault();ev.stopPropagation();if(a==='stq-auf')stqDialog(b.dataset.id,b.dataset.t);else if(a==='stq-scan')stqScan();else if(a==='stq-ok')stqOk();else if(a==='stq-liste')stqListe()},true);
