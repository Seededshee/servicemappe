/* ---------- Standort und Art eines Auftrags (für Auswertungen) ---------- */
function auftragStandort(a,es){es=es||einsaetzeOf(a);
  if(es.some(function(e){return e.type==='WR'||(e.f&&e.f.ort_werkstatt===true)}))return anfFirmBasis();
  var c={};es.forEach(function(e){var s=e.zeit&&e.zeit.anf&&e.zeit.anf.basis;if(s)c[s]=(c[s]||0)+1});
  var k=Object.keys(c).sort(function(x,y){return c[y]-c[x]})[0];if(k)return k;
  var b=a.bestellung&&a.bestellung.anf&&a.bestellung.anf.basis;if(b)return b;
  return standortOf(a.closedBy)||standortOf(verantwortlich(a,es))||standortOf(a.createdBy)||''}
var AW_ART=[['verkauf','Verkauf'],['reparatur','Reparatur (Werkstatt)'],['service','Service vor Ort'],['installation','Installation'],['uebrige','Übrige']];
var AW_MON=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
var AW_MONL=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
function awArt(a,es){if(a.art==='verkauf')return 'verkauf';
  var t=es&&es.length?es[es.length-1].type:null;
  if(t==='WR')return 'reparatur';if(t==='IA')return 'installation';if(t)return 'service';
  var x=a.art;if(x==='werkstatt')return 'reparatur';if(x==='installation')return 'installation';if(x==='reparatur')return 'service';return 'uebrige'}
function awUmsatz(a){try{var t;
  if(a.art==='verkauf')t=vkTotals(a);else if(a.rechnung&&a.rechnung.positionen&&a.rechnung.positionen.length)t=totals(a.rechnung);else return 0;
  return r2(t.nettoTotal!=null?t.nettoTotal:(t.exkl||0))}catch(e){return 0}}
/* Wer zählt: beim Verkauf die Person, die abschliesst; sonst wer am meisten Zeit am Auftrag gearbeitet hat, danach der zugewiesene Servicegang, zuletzt die abschliessende Person */
function zaehltFuer(a,es){if(a.art==='verkauf')return a.closedBy||a.createdBy||'';
  var m={};es.forEach(function(e){segs(e).forEach(function(s){if(s.uid&&s.stop)m[s.uid]=(m[s.uid]||0)+(s.stop-s.start)})});
  var best='',bv=0;Object.keys(m).forEach(function(u){if(m[u]>bv){bv=m[u];best=u}});if(best)return best;
  var z=es.filter(function(e){return e.zugewiesen});if(z.length)return z[z.length-1].zugewiesen;
  return a.closedBy||a.createdBy||''}
function awDaten(esm){
  if(!esm){esm={};recs('einsatz').forEach(function(e){(esm[e.auftragId]||(esm[e.auftragId]=[])).push(e)})}
  var items=[];
  recs('auftrag').forEach(function(a){if(a.status!=='abgeschlossen'||!a.closedAt)return;
    var es=(esm[a.id]||[]).slice().sort(function(x,y){return (x.lauf||0)-(y.lauf||0)}),min=0;es.forEach(function(e){min+=arbeitMin(e)});
    items.push({a:a,ts:a.closedAt,art:awArt(a,es),st:a.closeStandort||auftragStandort(a,es)||'',um:awUmsatz(a),min:min,uid:zaehltFuer(a,es),closer:a.closedBy||''})});
  return {items:items,esm:esm}}
function awState(){var a=S.aw;if(!a){var d=new Date();a=S.aw={mode:'jahr',y:d.getFullYear(),m:d.getMonth(),kz:'umsatz',grp:'art'}}return a}
function awSerien(grp){
  if(grp==='standort'){var s=anfBasen().map(function(x,i){return {k:x,n:x,c:'var(--s'+(i+1)+')'}});s.push({k:'',n:'Ohne Standort',c:'var(--sg)'});return s}
  return AW_ART.map(function(x,i){return {k:x[0],n:x[1],c:i<4?'var(--s'+(i+1)+')':'var(--sg)'}})}
function awWert(it,kz){return kz==='umsatz'?it.um:(kz==='std'?it.min/60:1)}
function awBuild(items,aw,y){y=y==null?aw.y:y;var monat=aw.mode==='monat',n=monat?new Date(y,aw.m+1,0).getDate():12,ser=awSerien(aw.grp),idx={},bases=anfBasen(),cnt={um:0,n:0,min:0};
  ser.forEach(function(s,i){idx[s.k]=i;s.vals=[];for(var j=0;j<n;j++)s.vals.push(0)});
  items.forEach(function(it){var d=new Date(it.ts);if(d.getFullYear()!==y)return;if(monat&&d.getMonth()!==aw.m)return;
    var c=monat?d.getDate()-1:d.getMonth(),key=aw.grp==='standort'?(bases.indexOf(it.st)>=0?it.st:''):it.art,si=idx[key];if(si==null)si=ser.length-1;
    ser[si].vals[c]+=awWert(it,aw.kz);cnt.um+=it.um;cnt.n++;cnt.min+=it.min});
  var tot=[],cats=[];for(var i=0;i<n;i++){tot.push(0);cats.push(monat?String(i+1):AW_MON[i])}
  ser.forEach(function(s){s.vals.forEach(function(v,i){tot[i]+=v})});
  return {cats:cats,ser:ser,tot:tot,cnt:cnt,monat:monat}}
function awFmt(v,kz){return kz==='umsatz'?'CHF '+chf(v):(kz==='std'?zsMap((Math.round(v*10)/10).toLocaleString('de-CH'))+' h':String(Math.round(v)))}
function awNice(v){if(!(v>0))return 1;var p=Math.pow(10,Math.floor(Math.log10(v))),f=v/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p}
function awTick(v,kz){if(kz==='umsatz'&&v>=1000)return zsMap((Math.round(v/10)/100).toLocaleString('de-CH'))+'k';return zsMap((Math.round(v*10)/10).toLocaleString('de-CH'))}
function awTop(x,y,w,h,r){r=Math.min(r,h,w/2);return 'M'+x+','+(y+h)+'V'+(y+r)+'Q'+x+','+y+' '+(x+r)+','+y+'H'+(x+w-r)+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'V'+(y+h)+'Z'}
function awChartHTML(D,aw){
  var eng=Math.min(innerWidth,screen.width||9999)<620,W=eng?380:640,H=eng?230:250,L=eng?40:48,R=eng?4:8,T=20,B=26,pw=W-L-R,ph=H-T-B,n=D.cats.length,band=pw/n,bw=Math.min(24,band*0.62),kz=aw.kz;
  var mx=Math.max.apply(null,D.tot.concat([0])),i,c,si;
  mx=kz==='anz'?Math.max(5,Math.ceil(mx/5)*5):awNice(mx);
  var titel=(aw.kz==='umsatz'?'Umsatz netto':aw.kz==='std'?'Arbeitszeit':'Abgeschlossene Aufträge')+' · '+(aw.grp==='standort'?'Standort':'Art')+' · '+(D.monat?AW_MONL[aw.m]+' '+aw.y:String(aw.y));
  var s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(titel)+'">';
  for(i=0;i<=5;i++){var v=mx*i/5,y=T+ph-ph*i/5;
    s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'" class="'+(i?'awgrid':'awbase')+'"/><text x="'+(L-6)+'" y="'+(y+4)+'" text-anchor="end" class="awax">'+esc(awTick(v,kz))+'</text>'}
  for(c=0;c<n;c++){var x=L+band*c+(band-bw)/2,acc=0,top=-1,first=-1;
    for(si=0;si<D.ser.length;si++)if(D.ser[si].vals[c]>0){if(first<0)first=si;top=si}
    for(si=0;si<D.ser.length;si++){var val=D.ser[si].vals[c];if(val<=0)continue;
      var h=val/mx*ph,y0=T+ph-(acc+val)/mx*ph,yt=y0+(si===top?0:1),yb=y0+h-(si===first?0:1),hh=Math.max(1,yb-yt);acc+=val;
      s+=si===top?'<path d="'+awTop(x,yt,bw,hh,4)+'" style="fill:'+D.ser[si].c+'"/>':'<rect x="'+x+'" y="'+yt+'" width="'+bw+'" height="'+hh+'" style="fill:'+D.ser[si].c+'"/>'}
    if(!D.monat&&D.tot[c]>0)s+='<text x="'+(L+band*c+band/2)+'" y="'+(T+ph-D.tot[c]/mx*ph-5)+'" text-anchor="middle" class="awval">'+esc(awTick(D.tot[c],kz))+'</text>';
    if(D.cats.length<=12||c===0||(c+1)%5===0)s+='<text x="'+(L+band*c+band/2)+'" y="'+(H-8)+'" text-anchor="middle" class="awax">'+esc(D.cats[c])+'</text>';
    var tip={t:D.monat?(c+1)+'. '+AW_MONL[aw.m]+' '+aw.y:AW_MONL[c]+' '+aw.y,rows:[],tot:awFmt(D.tot[c],kz)};
    D.ser.forEach(function(sr){if(sr.vals[c]>0)tip.rows.push([sr.n,awFmt(sr.vals[c],kz),sr.c])});
    s+='<rect class="awhit" x="'+(L+band*c)+'" y="'+T+'" width="'+band+'" height="'+ph+'" tabindex="0" data-tip="'+esc(JSON.stringify(tip))+'" aria-label="'+esc(tip.t+': '+tip.tot)+'"/>'}
  s+='</svg>';
  return '<div class="awchart"><div class="awtip" hidden></div>'+s+'</div>'+
    '<div class="awleg">'+D.ser.map(function(sr){return '<span><i style="background:'+sr.c+'"></i>'+esc(sr.n)+'</span>'}).join('')+'</div>'}
function sigKv(e){var a=auftragOf(e);return !!(a&&(abrOf(a)||{}).kva)}
function sigSatz(e,sc){if(!e||e.type!=='SF')return sc.sigText;var g=e.sig&&e.sig.kunde;return (g?(g.satz||'kv')==='kv':sigKv(e))?sc.sigText:SCHEMA.SR.sigText}
function awTableHTML(D,aw,Dv){var kz=aw.kz,DS=D.ser.filter(function(x){return x.vals.some(function(v){return v>0})});if(!DS.length)DS=D.ser;var h='<details class="nl-det"><summary>Tabelle</summary><div class="tabroll"><table class="mini"><thead><tr><th>'+(D.monat?'Tag':'Monat')+'</th>'+DS.map(function(s){return '<th style="text-align:right">'+esc(s.n)+'</th>'}).join('')+'<th style="text-align:right">Total</th>'+(Dv?'<th style="text-align:right">Vorjahr</th>':'')+'</tr></thead><tbody>';
  D.cats.forEach(function(cn,c){if(!(D.tot[c]>0)&&!(Dv&&Dv.tot[c]>0))return;
    h+='<tr><td data-l="'+(D.monat?'Tag':'Monat')+'">'+esc(D.cats[c])+'</td>'+DS.map(function(s){return '<td class="num" data-l="'+esc(s.n)+'">'+(s.vals[c]>0?esc(awFmt(s.vals[c],kz)):'–')+'</td>'}).join('')+'<td class="num" data-l="Total"><b>'+esc(awFmt(D.tot[c],kz))+'</b></td>'+(Dv?'<td class="num" data-l="Vorjahr">'+(Dv.tot[c]>0?esc(awFmt(Dv.tot[c],kz)):'–')+'</td>':'')+'</tr>'});
  var gt=D.tot.reduce(function(x,y){return x+y},0);
  h+='<tr><td data-l="Total"><b>Total</b></td>'+DS.map(function(s){return '<td class="num" data-l="'+esc(s.n)+'"><b>'+esc(awFmt(s.vals.reduce(function(x,y){return x+y},0),kz))+'</b></td>'}).join('')+'<td class="num" data-l="Total"><b>'+esc(awFmt(gt,kz))+'</b></td>'+(Dv?'<td class="num" data-l="Vorjahr"><b>'+esc(awFmt(Dv.tot.reduce(function(x,y){return x+y},0),kz))+'</b></td>':'')+'</tr></tbody></table></div></details>';
  return h}
function awSeg(k,opts,cur){return '<div class="seg">'+opts.map(function(o){return '<button type="button" data-act="aw-set" data-k="'+k+'" data-v="'+o[0]+'" aria-pressed="'+(cur===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'}
function auswertungHTML(){
  var aw=awState(),dat=awDaten(),D=awBuild(dat.items,aw),Dv=aw.mode==='jahr'?awBuild(dat.items,aw,aw.y-1):null;
  var lab=aw.mode==='jahr'?String(aw.y):AW_MONL[aw.m]+' '+aw.y;
  var h='<div class="card viz-root"><h2>Auswertung</h2><p class="hint" style="margin:0 0 12px">Abgeschlossene Aufträge und Umsatz pro Standort.'+qh('Abgeschlossene Aufträge nach Abschlussdatum, Umsatz netto ohne MWST. Standort: Werkstatt = Standort der Firma, sonst Ausgangsort der Anfahrt, sonst der Standort der Person, die abschliesst.')+'</p>'+
    '<div class="awbar">'+awSeg('mode',[['monat','Monat'],['jahr','Jahr']],aw.mode)+'<div class="awnav"><button type="button" class="btn sm" data-act="aw-nav" data-d="-1" aria-label="Zurück">‹</button><b>'+esc(lab)+'</b><button type="button" class="btn sm" data-act="aw-nav" data-d="1" aria-label="Weiter">›</button></div></div>'+
    '<div class="awbar">'+awSeg('kz',[['umsatz','Umsatz'],['anz','Aufträge'],['std','Stunden']],aw.kz)+awSeg('grp',[['art','Nach Art'],['standort','Nach Standort']],aw.grp)+'</div>'+
    '<div class="kzgrid" style="margin:0 0 14px"><div><span>Umsatz netto</span><b>CHF '+chf(D.cnt.um)+'</b></div><div><span>Abgeschlossene Aufträge</span><b>'+D.cnt.n+'</b></div><div><span>Arbeitszeit</span><b>'+esc(awFmt(D.cnt.min/60,'std'))+'</b></div>'+
    (Dv?'<div><span>Umsatz Vorjahr '+(aw.y-1)+'</span><b>CHF '+chf(Dv.cnt.um)+'</b></div>':'')+'</div>'+
    (D.cnt.n?awChartHTML(D,aw)+awTableHTML(D,aw,Dv):'<div class="emptyline">In diesem Zeitraum wurden keine Aufträge abgeschlossen.</div>')+'</div>';
  return h}
(function(){
  function tip(el,ev){var box=el.closest('.awchart');if(!box)return;var t=box.querySelector('.awtip'),d;if(!t)return;
    try{d=JSON.parse(el.getAttribute('data-tip'))}catch(e){return}
    t.textContent='';var h=document.createElement('div');h.className='awt';h.textContent=d.t;t.appendChild(h);
    d.rows.forEach(function(r){var row=document.createElement('div');row.className='awr';var k=document.createElement('i');k.style.background=r[2];var v=document.createElement('b');v.textContent=r[1];var n=document.createElement('span');n.textContent=r[0];row.appendChild(k);row.appendChild(v);row.appendChild(n);t.appendChild(row)});
    var tr=document.createElement('div');tr.className='awr awtot';tr.appendChild(document.createElement('i'));var tv=document.createElement('b');tv.textContent=d.tot;var tn=document.createElement('span');tn.textContent='Total';tr.appendChild(tv);tr.appendChild(tn);t.appendChild(tr);
    t.hidden=false;var br=box.getBoundingClientRect(),x,y;
    if(ev&&ev.clientX!=null){x=ev.clientX-br.left;y=ev.clientY-br.top}else{var r2=el.getBoundingClientRect();x=r2.left-br.left+r2.width/2;y=r2.top-br.top+40}
    t.style.left=Math.max(4,Math.min(x+12,br.width-t.offsetWidth-4))+'px';t.style.top=Math.max(2,y-t.offsetHeight-10)+'px'}
  function hide(){var ts=document.querySelectorAll('.awtip:not([hidden])');for(var i=0;i<ts.length;i++)ts[i].hidden=true}
  document.addEventListener('pointermove',function(e){var h=e.target&&e.target.closest&&e.target.closest('.awhit');if(h)tip(h,e);else if(document.querySelector('.awtip:not([hidden])'))hide()});
  document.addEventListener('focusin',function(e){var h=e.target&&e.target.closest&&e.target.closest('.awhit');if(h)tip(h,null)});
  document.addEventListener('focusout',function(e){if(e.target&&e.target.classList&&e.target.classList.contains('awhit'))hide()});
})();

/* ---------- Mitarbeiter-Übersicht (pro Monat) ---------- */
function persState(){if(!S.pm){var d=new Date();S.pm={y:d.getFullYear(),m:d.getMonth()}}return S.pm}
function personenDaten(){var P=persState(),now=Date.now();
  function inM(ts){if(!ts)return false;var d=new Date(ts);return d.getFullYear()===P.y&&d.getMonth()===P.m}
  var rows={};function row(uid){uid=uid||'';return rows[uid]||(rows[uid]={uid:uid,offen:[],erf:0,abg:0,sg:{},min:0,um:0})}
  benutzer().forEach(function(u){if(!u.disabled)row(u.id)});
  var esm={};recs('einsatz').forEach(function(e){(esm[e.auftragId]||(esm[e.auftragId]=[])).push(e)});
  recs('auftrag').forEach(function(a){var es=esm[a.id]||[];
    if(!a.archiviert&&a.status!=='abgeschlossen')row(verantwortlich(a,es)).offen.push(a);
    if(inM(a.createdAt))row(a.createdBy).erf++});
  awDaten(esm).items.forEach(function(it){if(!inM(it.ts))return;row(it.closer).abg++;row(it.uid).um+=it.um});
  recs('einsatz').forEach(function(e){var any=false;
    segs(e).forEach(function(s){if(!s.uid||!inM(s.start))return;var r=row(s.uid);r.min+=Math.max(0,(s.stop||now)-s.start)/60000;r.sg[e.id]=1;any=true});
    if(!any&&e.type==='WR'&&e.zugewiesen){var ts=terminTs(e)||e.createdAt;if(inM(ts)){var r2=row(e.zugewiesen);r2.min+=arbeitMin(e);r2.sg[e.id]=1}}});
  return rows}
function personenHTML(){var P=persState(),rows=personenDaten(),list=Object.keys(rows).map(function(k){return rows[k]}).filter(function(r){return r.uid||r.offen.length||r.erf||r.abg||r.um}),
    nm=function(r){var u=r.uid?rec(r.uid):null;return r.uid?((u&&u.name)||'(gelöschtes Konto)'):'Nicht zugewiesen / ohne Person'};
  list.sort(function(x,y){if(!x.uid!==!y.uid)return x.uid?-1:1;return nm(x).localeCompare(nm(y),'de')});
  var T={offen:0,erf:0,abg:0,sg:0,min:0,um:0};
  var h='<div class="card" style="column-span:all;display:block;grid-column:1/-1"><h2>Mitarbeiter-Übersicht</h2><p class="hint" style="margin:0 0 12px">Arbeitszeit und Umsatz pro Person und Monat.'+qh('Stunden = gemessene Arbeitszeit im Monat. Umsatz netto zählt für die Person mit der meisten Zeit am Auftrag, beim Verkauf für die, die abschliesst. «Offen» = jetzt zuständig, unabhängig vom Monat.')+'</p>'+
    '<div class="awbar"><div class="awnav"><button type="button" class="btn sm" data-act="pers-nav" data-d="-1" aria-label="Voriger Monat">‹</button><b>'+AW_MONL[P.m]+' '+P.y+'</b><button type="button" class="btn sm" data-act="pers-nav" data-d="1" aria-label="Nächster Monat">›</button></div></div>'+
    '<div style="overflow-x:auto"><table class="mini"><thead><tr><th>Person</th><th>Standort</th><th style="text-align:right">Offen</th><th style="text-align:right">Erfasst</th><th style="text-align:right">Abgeschl.</th><th style="text-align:right">Servicegänge</th><th style="text-align:right">Stunden</th><th style="text-align:right">Umsatz netto</th></tr></thead><tbody>';
  list.forEach(function(r){var sg=Object.keys(r.sg).length;T.offen+=r.offen.length;T.erf+=r.erf;T.abg+=r.abg;T.sg+=sg;T.min+=r.min;T.um+=r.um;
    h+='<tr><td data-l="Person"><b>'+esc(nm(r))+'</b></td><td data-l="Standort">'+esc(standortOf(r.uid)||'–')+'</td><td class="num" data-l="Offen">'+r.offen.length+'</td><td class="num" data-l="Erfasst">'+r.erf+'</td><td class="num" data-l="Abgeschlossen">'+r.abg+'</td><td class="num" data-l="Servicegänge">'+sg+'</td><td class="num" data-l="Stunden">'+esc(zsMap((Math.round(r.min/6)/10).toLocaleString('de-CH')))+'</td><td class="num" data-l="Umsatz netto">'+chf(r.um)+'</td></tr>'});
  h+='<tr><td data-l="Person"><b>Total</b></td><td></td><td class="num" data-l="Offen"><b>'+T.offen+'</b></td><td class="num" data-l="Erfasst"><b>'+T.erf+'</b></td><td class="num" data-l="Abgeschlossen"><b>'+T.abg+'</b></td><td class="num" data-l="Servicegänge"><b>'+T.sg+'</b></td><td class="num" data-l="Stunden"><b>'+esc(zsMap((Math.round(T.min/6)/10).toLocaleString('de-CH')))+'</b></td><td class="num" data-l="Umsatz netto"><b>'+chf(T.um)+'</b></td></tr></tbody></table></div></div>';
  list.filter(function(r){return r.offen.length}).forEach(function(r){
    h+='<details class="nl-det card"><summary>Offene Aufträge: '+esc(nm(r))+' <span class="cnt">'+r.offen.length+'</span></summary>'+
      r.offen.slice().sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)}).slice(0,40).map(function(a){return orderRow(a,{})}).join('')+(r.offen.length>40?'<p class="hint">Es werden die ersten 40 angezeigt.</p>':'')+'</details>'});
  return h}

/* ---------- Offene Aufträge für den Admin ---------- */
function offState(){return S.off||(S.off={f:'alle',p:'alle'})}
function offeneAuftraege(){var esm={};recs('einsatz').forEach(function(e){(esm[e.auftragId]||(esm[e.auftragId]=[])).push(e)});
  var now=Date.now(),devs=SyncLog.list(),bo={},out=[];bestellOffen().forEach(function(a){bo[a.id]=1});
  recs('auftrag').forEach(function(a){if(a.archiviert||a.status==='abgeschlossen')return;
    var es=(esm[a.id]||[]).slice().sort(function(x,y){return (x.lauf||0)-(y.lauf||0)}),ab=abgleichInfo(a,es,devs);
    out.push({a:a,es:es,ch:ab.ch,tage:Math.floor((now-ab.ch)/86400000),wer:verantwortlich(a,es),ab:ab,best:!!bo[a.id]})});
  return out.sort(function(x,y){return x.ch-y.ch})}
var OFF_TAGE=14;
function offeneAuftraegeHTML(){var of=offState(),all=offeneAuftraege(),stuck=all.filter(function(x){return x.tage>=OFF_TAGE}),ohne=all.filter(function(x){return !x.wer}),best=all.filter(function(x){return x.best}),
    nos=all.filter(function(x){return x.ab.st==='offen'||x.ab.st==='nie'});
  var f=of.f,p=of.p,list=all.filter(function(x){if(f==='stuck'&&x.tage<OFF_TAGE)return false;if(f==='ohne'&&x.wer)return false;if(f==='best'&&!x.best)return false;if(f==='nos'&&!(x.ab.st==='offen'||x.ab.st==='nie'))return false;
    if(p==='frei'&&x.wer)return false;if(p!=='alle'&&p!=='frei'&&x.wer!==p)return false;return true});
  var persons=benutzer().filter(function(u){return !u.disabled&&all.some(function(x){return x.wer===u.id})});
  function chip(k,v,t,cur){return '<button type="button" data-act="off-set" data-k="'+k+'" data-v="'+esc(v)+'" aria-pressed="'+(cur===v)+'">'+t+'</button>'}
  var h='<div class="card"><h2>Offene Aufträge <span class="cnt">'+all.length+'</span></h2><p class="hint" style="margin:0 0 12px">Offene Aufträge, die ältesten zuerst.'+qh('Der Abgleich-Hinweis zeigt den letzten Austausch dieses Geräts mit einem anderen.')+'</p>'+
    '<div class="seg filters" style="margin-bottom:10px">'+chip('f','alle','Alle ('+all.length+')',f)+chip('f','stuck','Länger als '+OFF_TAGE+' Tage unverändert ('+stuck.length+')',f)+chip('f','ohne','Ohne Zuständigen ('+ohne.length+')',f)+(braucht('bestell')||best.length?chip('f','best','Bestellung offen ('+best.length+')',f):'')+chip('f','nos','Nicht abgeglichen ('+nos.length+')',f)+'</div>'+
    '<div class="seg filters" style="margin-bottom:10px">'+chip('p','alle','Alle Personen',p)+persons.map(function(u){return chip('p',u.id,esc(u.name||'?'),p)}).join('')+chip('p','frei','Nicht zugewiesen',p)+'</div>'+
    (nos.length?'<div class="actions" style="margin:0 0 10px"><button type="button" class="btn" data-act="sync">'+I.sync+'Jetzt abgleichen</button></div>':'')+
    '<div class="listhead"><span class="hint">'+list.length+(list.length===1?' Auftrag':' Aufträge')+'</span></div>'+
    (list.length?list.slice(0,200).map(function(x){var ex=(x.tage<1?'heute geändert':x.tage===1?'gestern geändert':'geändert vor '+x.tage+' Tagen')+' ('+esc(fmtKurz(x.ch))+') · '+abgleichKurz(x.ab);
      return orderRow(x.a,{extra:ex,cls:(x.tage>=OFF_TAGE?'red':'')+' nar'})}).join('')+(list.length>200?'<p class="hint">Es werden die ersten 200 angezeigt.</p>':''):'<div class="empty"><h2>Nichts gefunden</h2><div>Für diese Auswahl gibt es keine offenen Aufträge.</div></div>')+'</div>';
  return h}
/* ---------- Dialoge ---------- */
function openDialog(html,opts){
  closeDialog();
  var s=document.createElement('div');s.className='scrim'+(opts&&opts.center?' center':'');s.id='scrim';
  s.innerHTML='<div class="dialog'+(opts&&opts.center?' center':'')+(opts&&opts.wide?' wide':'')+'" role="dialog" aria-modal="true">'+html+'</div>';
  s.addEventListener('click',function(e){if(e.target===s&&!(opts&&opts.modal))closeDialog()});
  document.body.appendChild(s);
  if(HIST.on&&Auth.unlocked){try{if(!(history.state&&history.state.app==='dlg'))history.pushState({app:'dlg'},'')}catch(e){}}
}
function closeDialog(){var s=$('#scrim');if(s)s.remove()}
function confirmDialog(title,text,okLabel,fn,danger){
  openDialog('<h2>'+esc(title)+'</h2><p>'+text+'</p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary'+(danger?' danger-fill':'')+'" id="dlgOk">'+(/^(Löschen|Entfernen|Leeren|Alles löschen|Endgültig löschen)/.test(okLabel)?I.trash:'')+esc(okLabel)+'</button></div>',{center:true});
  $('#dlgOk').addEventListener('click',function(){closeDialog();fn()});
}
function settingsDialog(){
  var s=settings();
  function inp(k,l,type,step){return '<label class="fld"><span class="lab">'+l+'</span><input data-set="'+k+'" type="'+(type||'text')+'" value="'+esc(s[k])+'"'+(step?' step="'+step+'" inputmode="decimal"':'')+'></label>'}
  function seg(k,l,opts){return '<div class="grp"><span class="lab">'+l+'</span><div class="seg">'+opts.map(function(o){return '<button type="button" data-act="set-seg" data-k="'+k+'" data-v="'+o[0]+'" aria-pressed="'+(String(s[k])===String(o[0]))+'">'+o[1]+'</button>'}).join('')+'</div></div>'}
  openDialog('<h2>Preise und Rechnung</h2><p>Gilt für neue Berechnungen. Wird mit dem anderen Gerät abgeglichen.</p>'+
    '<div class="grid"><div class="fld" style="grid-column:1/-1"><span class="lab">Stundenansätze (CHF pro Stunde)</span><span class="fhint">A '+s.ansaetze[0]+' · B '+s.ansaetze[1]+'. Eingestellt werden sie im Admin unter Rechnungswesen → Preise.</span></div>'+
    inp('anfahrtProH','Anfahrt pro Stunde (CHF)','number','1')+inp('mwst','MWST-Satz (%)','number','0.1')+'</div>'+
    seg('rundungArbeit','Arbeitszeit verrechnen je angebrochene',[[15,'15 Min.'],[30,'30 Min.'],[60,'Stunde']])+
    seg('rundungAnfahrt','Anfahrt verrechnen je angebrochene',[[5,'5 Min.'],[15,'15 Min.'],[30,'30 Min.'],[60,'Stunde']])+
    seg('preiseInkl','Preise',[[false,'exkl. MWST'],[true,'inkl. MWST']])+
    '<div class="grid">'+inp('zahlungsfrist','Zahlungsfrist Rechnung (Tage)','number','1')+inp('mahnFrist','Zahlungsfrist Mahnung (Tage)','number','1')+inp('mahnGebuehr','Mahngebühr ab 2. Mahnung (CHF)','number','1')+inp('tageBisRechnung','Rechnung verschicken spätestens nach (Tagen)','number','1')+inp('versandKosten','Versandkosten pauschal (CHF)','number','0.05')+inp('rechnungPrefix','Präfix Rechnungs-Nr.')+inp('uid','MWST-Nr. (UID)')+'</div>'+
    '<label class="fld wide"><span class="lab">Versandkosten nach Gewicht (Stufen)</span><textarea id="setVersandTiers" rows="3" placeholder="bis 2 kg : CHF 12">'+esc(versandTiersText())+'</textarea><span class="fhint">Je Zeile „bis X kg : CHF Y". Der Versandrechner im Servicegang nimmt die passende Stufe (Standard 15 CHF). Post-Preise hier anpassen.</span></label>'+
    '<h3 style="margin:18px 0 6px;font-size:16px">Absender und QR-Zahlteil</h3><p class="hint" style="margin:0 0 10px">Adresse in Teilen erfassen und die IBAN prüfen.'+qh('Die Adresse muss strukturiert sein (Strasse, Nummer, PLZ, Ort getrennt). Ohne gültige IBAN entsteht die Rechnung ohne QR-Zahlteil.')+'</p>'+
    '<div class="grid">'+inp('firma','Firma')+inp('kStrasse','Strasse')+inp('kHausnr','Nummer')+inp('kPlz','PLZ')+inp('kOrt','Ort')+inp('telefon','Telefon')+inp('antwortMail','Antwort-E-Mail (Formulare, Rechnungen)')+inp('web','Webseite (optional)')+inp('adresse2','Zweite Adresse (Fusszeile, optional)')+'</div>'+
    inp('partnerZeile','Zusatzzeile (Akzentfarbe, im Kopf aller Dokumente, optional)')+
    '<div class="fld wide"><span class="lab">Logo für Dokumente (optional)</span><div class="logo-row">'+(settings().docLogo?'<img id="docLogoPrev" src="'+settings().docLogo+'" alt="Logo" class="logo-prev">':'<img id="docLogoPrev" alt="" class="logo-prev" style="display:none">')+'<input type="file" id="docLogoFile" accept="image/*" hidden><button type="button" class="btn" data-act="logo-pick">'+I.upload+'Logo wählen</button>'+(settings().docLogo?'<button type="button" class="btn ghost danger" data-act="logo-del">'+I.trash+'Entfernen</button>':'')+'</div><span class="fhint">Grösse, Position und weitere Elemente: Admin › Firma › Grafische Elemente.'+qh('Euer eigenes Logo als PNG oder JPG.')+'</span></div>'+
    '<label class="fld wide"><span class="lab">'+ibanLab()+'</span><input data-set="iban" id="setIban" value="'+esc(s.iban)+'"'+(landCH()?' autocapitalize="characters"':'')+' spellcheck="false"></label><p class="hint" id="ibanHint">'+ibanHint(s.iban)+'</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="set-save">Speichern</button></div>');
  $('#scrim').dataset.tmp=JSON.stringify({rundungArbeit:s.rundungArbeit,rundungAnfahrt:s.rundungAnfahrt,preiseInkl:s.preiseInkl});
}
function ibanHint(v){v=String(v||'').trim();if(!v)return 'Noch keine IBAN: Rechnungen entstehen ohne QR-Zahlteil.';
  if(!QRB.ibanValid(v))return '<span style="color:var(--warn)">Diese IBAN ist ungültig (Prüfziffer oder Länge). Nur CH- und LI-Konten.</span>';
  return '<span style="color:var(--ok)">Gültig. '+(QRB.isQrIban(v)?'QR-IBAN: Rechnungen erhalten eine QR-Referenz (27 Ziffern).':'Normale IBAN: Rechnungen erhalten eine RF-Referenz aus der Rechnungsnummer.')+'</span>'}
function setTmpMerge(obj){var tmp={};try{tmp=JSON.parse($('#scrim').dataset.tmp||'{}')}catch(e){}for(var k in obj)tmp[k]=obj[k];$('#scrim').dataset.tmp=JSON.stringify(tmp)}
function docLogoPicked(file){
  if(!file)return;if(!/^image\//.test(file.type)){toast('Bitte eine Bilddatei wählen.');return}
  var r=new FileReader();r.onload=function(){var img=new Image();img.onload=function(){
    var mx=600,sc=Math.min(1,mx/Math.max(img.width,img.height)),cw=Math.max(1,Math.round(img.width*sc)),chh=Math.max(1,Math.round(img.height*sc));
    var cv=document.createElement('canvas');cv.width=cw;cv.height=chh;cv.getContext('2d').drawImage(img,0,0,cw,chh);
    var url=cv.toDataURL('image/png');setTmpMerge({docLogo:url});
    var pv=$('#docLogoPrev');if(pv){pv.src=url;pv.style.display='block'}toast('Logo gewählt – mit „Speichern" übernehmen.');
  };img.onerror=function(){toast('Das Bild liess sich nicht laden.')};img.src=r.result};
  r.onerror=function(){toast('Die Datei liess sich nicht lesen.')};r.readAsDataURL(file);
}
function settingsSave(){
  var s=settings(),tmp=JSON.parse($('#scrim').dataset.tmp||'{}');
  $$('[data-set]').forEach(function(i){var k=i.dataset.set,v=i.value;
    if(k==='ans0'||k==='ans1'){s.ansaetze=s.ansaetze.slice();s.ansaetze[k==='ans0'?0:1]=parseFloat(v)||0;return}
    if(i.type==='number')v=num(v)||0;s[k]=v});
  for(var k in tmp)s[k]=tmp[k];
  var vtEl=$('#setVersandTiers');if(vtEl){var vtp=versandTiersParse(vtEl.value);s.versandTiers=vtp.length?vtp:VERSAND_DEF.slice()}
  var _ir=String(s.iban||'').trim(),_ic=QRB.clean(_ir);if(!_ir||QRB.ibanAny(_ic))s.iban=_ic;else if(bankFrei(_ir,landOf(s)))s.iban=_ir;else{toast('Die IBAN ist ungültig und wurde nicht gespeichert.');s.iban=settings().iban}
  saveSettings(s);closeDialog();toast('Einstellungen gespeichert');refreshView();
}

/* Plan für morgen als Text (für Admin, Team oder eigene Notiz) */
function planMorgenText(){
  var d=dashData(),t=new Date();t.setDate(t.getDate()+1);
  var tage=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
  var lines=['Termine '+tage[t.getDay()]+', '+fmtDate(isoOf(t.getTime()))+' ('+d.morgen.length+')',''];
  d.morgen.forEach(function(e){var a=auftragOf(e),k=kundeOf(a),f=e.f||{};
    var was=typName(e.type),g=isRep(e.type)?(geraetePaarText(a)||f.geraet_modell):geraeteText(a);
    lines.push((e.termin.zeit||'ohne Zeit')+'  '+kName(k));
    lines.push('   '+[kAddr(k),kTelText(k)].filter(Boolean).join(', '));
    lines.push('   '+was+(a.nr?' '+a.nr:'')+', '+egBez(e)+(g?', '+g:'')+(a.anfrage&&a.anfrage.text?'. Anliegen: '+String(a.anfrage.text).replace(/\s+/g,' ').slice(0,120):''));
    lines.push('');
  });
  return lines.join('\n').trim();
}
async function planMorgen(){
  var txt=planMorgenText();
  if(navigator.share){try{await navigator.share({title:'Termine morgen',text:txt});return}catch(e){if(e&&e.name==='AbortError')return}}
  var ok=false;try{await navigator.clipboard.writeText(txt);ok=true}catch(e){}
  openDialog('<h2>Plan für morgen</h2><p>'+(ok?'Der Text ist kopiert und kann zum Beispiel in eine Nachricht eingefügt werden.':'Text markieren und kopieren.')+'</p><textarea class="mailbox" readonly rows="12">'+esc(txt)+'</textarea><div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>');
}

/* ---------- Auftrag ---------- */
/* ---------- Auftrag: Unterseiten statt einer langen Seite ---------- */
var ASEC=[['ueb','Übersicht'],['termine','Termine'],['bestell','Bestellung'],['docs','Dokumente'],['verlauf','Verlauf']];   /* ab 1.30: Aufwand, KV und Rechnung liegen unter «Abrechnung» (Statusbalken oben) */
function asecInfo(a,s){
  if(s==='termine'){var es=einsaetzeOf(a),o=es.filter(function(e){return e.status!=='erledigt'}).length;return es.length?'<i class="tb'+(o?' on':'')+'">'+es.length+'</i>':''}
  if(s==='bestell'){var b=a.bestellung;if(!(b&&b.rows&&b.rows.length))return '';var bs=bestellStatus(b);return '<i class="td '+(bs==='geliefert'?'ok':(bs==='bestellt'?'gold':'red'))+'" title="'+BESTELL_LABEL[bs]+'"></i>'}
  if(s==='arbeit'){if(isEU(a))return '';var t=arbSumme(a).t;return t?'<i class="tb">'+fmtHM(t)+'</i>':''}
  if(s==='kv'){var kv=a.kv;if(!kv||!(kv.gebuehr!=null||(kv.positionen&&kv.positionen.length)))return '';return '<i class="td '+(kv.antwort?'ok':'gold')+'"></i>'}
  if(s==='rech'){var re=a.rechnung,closed=a.status==='abgeschlossen';if(!re)return closed?'<i class="td red"></i>':'';if(reBezahlt(re))return '<i class="td ok"></i>';if(reUeberfaelligTage(re))return '<i class="td red"></i>';return reVersandt(re)?'<i class="td gold"></i>':(closed?'<i class="td red"></i>':'')}
  if(s==='docs'){var n=aktiveDocs(a).length+(a.mails||[]).length+(a.anlagen||[]).length+(a.fotos||[]).length;return n?'<i class="tb">'+n+'</i>':''}
  return '';
}
function subtabsHTML(a){var s=S.asec||'ueb';
  function btn(x){return '<button data-act="asec" data-v="'+x[0]+'"'+(s===x[0]?' aria-current="page"':'')+'>'+(x[2]&&!uiL()?'<span class="l1">'+x[1]+'</span><span class="l2">'+x[2]+'</span>':'<span>'+x[1]+'</span>')+asecInfo(a,x[0])+'</button>'}
  if(istAbrTab(s))return '<nav class="subtabs abrtabs" aria-label="Abrechnung des Auftrags"><button class="abrback" data-act="asec" data-v="ueb">'+I.back+'<span>Auftrag</span></button><span class="abrlab">Abrechnung</span>'+abrTabsFor(a).map(btn).join('')+'</nav>';   /* ab 1.30 */
  return '<nav class="subtabs" aria-label="Bereiche des Auftrags">'+asecFor(a).filter(function(x){return x[0]!=='docs'}).map(btn).join('')+'</nav>'}
function subtabsZeigen(){var st=$('.subtabs'),c=st&&st.querySelector('[aria-current="page"]');if(c)st.scrollLeft=Math.max(0,c.offsetLeft-(st.clientWidth-c.offsetWidth)/2)}
function pillCls(st){return st==='bezahlt'||st==='abgeschlossen'?'ok':(st==='laufend'||st==='verrechnet'?'gold':'')}
function renderAuftrag(){
  var a=A(),k=kundeOf(a),st=auftragStatus(a),s=S.asec||'ueb',body;
  S.sgAbr=false;if(!(istAbrTab(s)?abrTabsFor(a):asecFor(a)).some(function(x){return x[0]===s}))s=S.asec='ueb';
  if(s==='termine')body=termineHTML(a);
  else if(s==='bestell')body=bestellungHTML(a);
  else if(s==='arbeit')body=arbeitFormHTML(a);
  else if(s==='kv')body=kvHTML(a);
  else if(s==='rech')body=rechSecHTML(a);
  else if(s==='docs')body='<div class="cols2"><div>'+docsHTML(a)+'</div><div>'+fotosHTML(a)+anlagenHTML(a)+'</div></div>';
  else if(s==='verlauf')body='<div class="card"><h2><span>Verlauf <span class="cnt">'+verlaufListe(a).length+'</span></span></h2><p class="hint" style="margin:0 0 8px">'+VERLAUF_KURZ+qh(VERLAUF_TIP)+'</p>'+verlaufFilterHTML(a,false)+verlaufHTML(a,0,false,false)+'</div>';
  else if(s==='vk')body=vkHTML(a);
  else if(s==='vorb')body=vorbHTML(a);
  else body=aufOrdnen(auftragMetaHTML(a),uebersichtHTML(a));
  var right=auftragUhrHTML(a)+'<button class="iconbtn" data-act="a-menu" aria-label="Weitere Aktionen">'+I.more+'</button>';
  $('#app').innerHTML=shellHTML({bar:auftragKopfHTML(a,st,right),sub:subtabsHTML(a),body:'<div class="page wide asec-'+s+'">'+body+'</div>'});
  subtabsZeigen();
}
/* ---------- Abrechnung in der Auftrag-Übersicht; Copyright auf den Startseiten ---------- */
function abrechnungLabels(a){
  var ab=[['abrechnung_garantie','Garantie'],['abrechnung_garverl','Garantieverlängerung'],['abrechnung_kulanz','Kulanz'],['abrechnung_kosten','Kostenpflichtig'],['abrechnung_kva','Kostenvoranschlag verlangt']],out=[];
  einsaetzeOf(a).forEach(function(e){var f=e.f||{};ab.forEach(function(o){if(f[o[0]]===true&&out.indexOf(o[1])<0)out.push(o[1])})});
  return out;
}
function abrechnungZeileHTML(a){   /* ab 1.30: eine Abrechnung pro Auftrag; «Ändern» öffnet das Blatt */
  var b=abrOf(a);
  return '<div class="abrz"><span><b>Abrechnung:</b> '+esc(abrLabel(a))+(b.kva?' · KV verlangt':'')+'</span><button type="button" class="btn sm" data-act="abr-menu">Ändern</button></div>';
}
function copyrightHTML(){return '<p class="copyright">D.F.R.E. · Gemeinfrei, kein Copyright (Unlicense)</p>'}
function uebersichtHTML(a){
  var k=kundeOf(a),st=auftragStatus(a),closed=a.status==='abgeschlossen';
  var h='<div class="cols2"><div>';
  h+='<div class="card"><h2><span>'+esc(kName(k)||'Kunde fehlt')+'</span></h2>'+(a.nr||(k&&k.kundenNr)?'<p class="hint aknr">'+[a.nr?'Auftrag: '+esc(a.nr):'',k&&k.kundenNr?'Kunde: '+esc(k.kundenNr):''].filter(Boolean).join(' · ')+'</p>':'')+
    (k?'<div class="contact">'+kontaktHTML(k)+'</div>':'<div class="note warn">Diesem Auftrag ist noch kein Kunde zugeordnet.</div>')+
    '<div class="actions">'+(k?'<button class="btn" data-act="open-k" data-id="'+k.id+'">Kunde bearbeiten</button>':'')+'<button class="btn" data-act="a-kunde-wechseln">'+(k?'Anderen Kunden zuordnen':'Kunden zuordnen')+'</button></div></div>';
  h+='<div class="card next"><h2>Nächster Schritt</h2>'+naechsteSchritte(a)+'</div>'+geraeteCardHTML(a)+uebBausteineHTML(a)+'</div><div>';
  h+='<div class="card"><h2>Auftrag <span class="pill '+pillCls(st)+'">'+STATUS_LABEL[st]+'</span></h2>'+
    '<div class="grid" style="margin:0">'+nrFeldHTML({attr:'data-ak="nr" data-norm="1"',val:a.nr,next:naechsteNr(),lab:'Auftrags-Nr.',act:'data-act="an-next"',hilfe:uiSatz('Eine kurze Zahl wird ergänzt, aus 12 wird @.',esc(normNr('12')))})+
    '<label class="fld"><span class="lab">Art des Auftrags</span><select data-ak="art">'+artWahl(a.art==='verkauf'?ART_SEL.concat([['verkauf','Verkauf']]):ART_SEL,a.art).map(function(o){return '<option value="'+o[0]+'"'+(a.art===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label></div>'+
    abrechnungZeileHTML(a)+(closed?'<p class="hint" style="margin:12px 0 0">Abgeschlossen am '+esc(fmtStamp(a.closedAt))+'. Weitere Arbeiten sind nicht vorgesehen.</p><div class="actions"><button class="btn" data-act="a-reopen">Wieder öffnen</button></div>':
      '<p class="hint" style="margin:12px 0 0">'+(sgIn(a)?'Der Status ändert sich nur von Hand oder mit der Unterschrift.':'Der Status ändert sich nur von Hand.')+'</p><div class="actions"><button class="btn" data-act="abr-status">Status ändern</button><button class="btn" data-act="a-close">'+I.check+'Auftrag abschliessen</button></div>')+'</div>';
  h+=vzCardHTML(a);   /* 1.73: Vorauszahlung */
  if(a.anfrage)h+=anfrageCardHTML(a);
  h+=(istService(a)?arbCardHTML(a):sgPlanCardHTML(a))+notizenCardHTML(a)+vgAuftragCard(a);   /* ab 1.30: Aufwand erst mit einem Servicegang */
  var k2=k?auftraegeOf(k).filter(function(x){return x.id!==a.id}):[];
  if(k2.length)h+='<div class="card"><h2>Weitere Aufträge dieses Kunden <span class="cnt">'+k2.length+'</span></h2>'+k2.slice(0,4).map(function(x){return orderRow(x,{extra:lastWork(x)})}).join('')+rzZusammenHTML(a,k2)+'</div>';
  return h+'</div></div>';
}
/* Was ist als Nächstes zu tun? Höchstens vier Hinweise mit passender Schaltfläche */
function naechsteSchritte(a){
  var es=einsaetzeOf(a),out=[],now=Date.now(),re=a.rechnung,b=a.bestellung,kv=a.kv||{},closed=a.status==='abgeschlossen',k=kundeOf(a);
  var bRows=!!(b&&b.rows&&b.rows.some(function(r){return String(r.text||'').trim()}));
  function s(text,btns,cls){out.push('<div class="step2'+(cls?' '+cls:'')+'"><p>'+text+'</p>'+(btns?'<div class="actions">'+btns+'</div>':'')+'</div>')}
  if(!k)s('Kunde zuordnen, damit Formulare und Rechnung eine Adresse haben.','<button class="btn primary" data-act="a-kunde-wechseln">'+I.search+'Kunden zuordnen</button>','red');
  es.filter(function(e){return e.status==='laufend'}).forEach(function(e){s(''+egBez(e)+' ('+typName(e.type)+') ist offen'+(laeuft(e)?', die Zeit läuft.':'.'),'<button class="btn primary" data-act="open-e" data-id="'+e.id+'">'+I.pen+'Weiterarbeiten</button>','gold')});
  es.filter(function(e){return e.status==='geplant'}).sort(function(x,y){return (terminTs(x)||0)-(terminTs(y)||0)}).forEach(function(e){var t=terminTs(e),verp=t&&isoOf(t)<todayISO();
    s(verp?'Der Termin vom '+esc(terminLabel(e))+' ist verpasst.':'Termin am '+esc(terminLabel(e))+'.',
      '<button class="btn'+(verp?'':' primary')+'" data-act="open-e" data-id="'+e.id+'">'+'Servicegang öffnen'+'</button>'+(verp?'<button class="btn" data-act="add-termin" data-type="'+e.type+'">Neuen Termin planen</button>':''),verp?'red':'')});
  if(!closed&&!es.length&&!hatSg()&&istService(a)&&!bRows)s('Ist der Auftrag fertig? Abschliessen und verrechnen.','<button class="btn primary" data-act="a-close">'+I.check+'Auftrag abschliessen</button><button class="btn" data-act="asec" data-v="rech">Zur Rechnung</button>');
  if(!closed&&!es.length&&istService(a)&&hatSg())s('Noch kein Termin und kein Servicegang.','<button class="btn primary" data-act="sg-wahl" data-aid="'+a.id+'">'+I.plus+'Servicegang beginnen oder planen</button>');
  if(!closed&&a.art==='bestellung'&&!bRows)s('Die Bestellung hat noch keine Artikel.','<button class="btn primary" data-act="asec" data-v="bestell">'+I.box+'Produkte wählen</button>','gold');
  if(!closed&&bRows){var bs=bestellStatus(b);
    if(bs==='ausstehend'&&laAlleDa(a))s('Alles ist an Lager. Du musst nichts bestellen.','<button class="btn primary" data-act="b-lager" data-v="alle">'+I.box+'Ab Lager nehmen</button><button class="btn ghost" data-act="b-status" data-v="bestellt">Trotzdem bestellen</button>','gold');
    else if(bs==='ausstehend')s('Artikel beim Lieferanten bestellen.','<button class="btn" data-act="b-status" data-v="bestellt">Als bestellt markieren</button><button class="btn ghost" data-act="asec" data-v="bestell">Bestellung ansehen</button>','gold');
    else if(bs==='bestellt')s('Die Bestellung ist unterwegs ins Lager. Bei Ankunft als eingetroffen markieren.','<button class="btn" data-act="b-status" data-v="geliefert">Eingetroffen</button>');else if(bs==='geliefert'&&a.art!=='verkauf'&&!liefErledigt(a)){var ls=liefSchritt(a);s(ls.t,ls.b,'gold')}}
  var kvOn=kv.gebuehr!=null||(kv.positionen&&kv.positionen.length);
  if(kvOn&&!kv.antwort&&!closed&&!kvEntfaellt(a))s(kv.gesendetAt?'Kostenvoranschlag verschickt am '+esc(fmtStamp(kv.gesendetAt).split(',')[0])+'. Antwort des Kunden eintragen, sobald sie da ist.':'Der Kostenvoranschlag ist noch nicht verschickt.','<button class="btn" data-act="asec" data-v="kv">Zum Kostenvoranschlag</button>','gold');
  if(!closed&&es.length&&!es.some(function(e){return e.status!=='erledigt'})&&!(bRows&&bestellStatus(b)!=='geliefert'))s('Alle Servicegänge sind erledigt. Ist der Auftrag fertig?','<button class="btn primary" data-act="a-close">'+I.check+'Auftrag abschliessen</button><button class="btn" data-act="sg-wahl" data-aid="'+a.id+'">Weiterer Servicegang</button>');
  if(!closed&&a.art==='bestellung'&&bRows&&bestellStatus(b)==='geliefert'&&liefErledigt(a)&&!es.length)s('Die Ware ist beim Kunden. Auftrag abschliessen und Rechnung verschicken.','<button class="btn primary" data-act="a-close">'+I.check+'Auftrag abschliessen</button>');
  if(closed){
    if(re&&reBezahlt(re))s('Erledigt. Rechnung bezahlt am '+esc(fmtDate(re.bezahltAm||isoOf(re.bezahltAt)))+'.','','ok');
    else if(re&&reVersandt(re)){var ue=reUeberfaelligTage(re);s(ue?'Die Zahlung ist seit '+ue+(ue===1?' Tag':' Tagen')+' überfällig.':'Rechnung verschickt, zahlbar bis '+esc(fmtDate(reFaelligISO(re)))+'.','<button class="btn'+(ue?' primary':'')+'" data-act="asec" data-v="rech">'+(ue?'Mahnung vorbereiten':'Zur Rechnung')+'</button>',ue?'red':'')}
    else s('Der Auftrag ist abgeschlossen. Jetzt die Rechnung erstellen und verschicken.','<button class="btn primary" data-act="open-r">'+I.invoice+'Zur Rechnung</button>','red');
  }
  if(!out.length)s('Im Moment ist nichts offen.','');
  return out.slice(0,4).join('');
}
function termineHTML(a){
  var es=einsaetzeOf(a);
  return '<div class="card"><h2>Termine und Servicegänge <span class="cnt">'+es.length+'</span></h2>'+
    (es.length?es.map(function(e){var s=e.status==='erledigt'?'<span class="pill ok">Erledigt</span>':(laeuft(e)?'<span class="pill gold">Zeit läuft</span>':(e.status==='geplant'?'<span class="pill '+(terminTs(e)&&terminTs(e)<Date.now()?'red':'')+'">Geplant</span>':'<span class="pill gold">Läuft</span>'));
      var f=e.f||{};
      return '<button class="erow" data-act="open-e" data-id="'+e.id+'"><span class="n">'+e.lauf+'</span><span class="t"><b>'+typName(e.type)+(e.status!=='erledigt'&&e.termin&&e.termin.datum?' · Termin '+esc(terminLabel(e)):(f.datum?' · '+esc(fmtDate(f.datum)):''))+'</b><span>'+
        esc(String((e.type==='SF'?saKurz(e):'')||f.arbeiten||f.befund||f.geraet_modell||f.fehler_kunde||'Noch keine Angaben').slice(0,90))+(e.sig&&e.sig.kunde?' · unterschrieben':'')+'</span></span>'+s+'</button>'}).join(''):'<div class="emptyline">Noch kein Servicegang. Unter «Neuer Servicegang» jetzt beginnen oder mit Termin vorbereiten.</div>')+
    '<div class="actions"><button class="btn primary" data-act="sg-wahl" data-aid="'+a.id+'">'+I.plus+'Neuer Servicegang</button></div></div>'+
    '<p class="hint">Jeder Servicegang hat ein eigenes Formular und eine Unterschrift.'+qh('Ein Servicegang ist ein Einsatz beim Kunden oder in der Werkstatt. Alle Servicegänge eines Auftrags kommen zusammen auf die Schlussrechnung.')+'</p>';
}
function bestItemsHTML(a){
  var b=a.bestellung||{rows:[]},st=settings();
  if(!b.rows.length)return '<p class="hint" style="margin:0">Noch keine Artikel. Produkte im Katalog antippen, dann erscheinen sie hier.</p>';
  return '<div class="tablewrap"><table class="mini pos p6"><thead><tr><th>Artikel</th><th>MWST</th><th>Menge</th><th>Art.-Nr.</th><th>Preis CHF</th><th></th></tr></thead><tbody>'+
    b.rows.map(function(r,i){return '<tr><td data-l="Artikel '+(i+1)+'"><input data-bk="'+i+'" data-bf="text" value="'+esc(r.text||'')+'" placeholder="Artikel"></td><td data-l="MWST" style="width:150px">'+mwSelHTML('data-bk="'+i+'" data-bf="mw"',r)+'</td><td class="num" data-l="Menge" style="width:70px"><input data-bk="'+i+'" data-bf="menge" inputmode="decimal" value="'+esc(r.menge||'')+'"></td><td data-l="Art.-Nr." style="width:110px"><input data-bk="'+i+'" data-bf="artnr" value="'+esc(r.artnr||'')+'"></td>'+
      '<td class="num" data-l="Preis CHF" style="width:110px"><input data-bk="'+i+'" data-bf="preis" inputmode="decimal" value="'+esc(r.unbekannt?'':(r.preis||''))+'" placeholder="offen"'+(r.unbekannt?' disabled':'')+'></td>'+
      '<td class="unk"><button class="chip pchip" data-act="b-unk" data-i="'+i+'" aria-pressed="'+!!r.unbekannt+'">Preis offen</button> <button class="chip wegb" data-act="b-del" data-i="'+i+'" aria-label="Artikel entfernen">'+I.trash+'</button></td></tr>'}).join('')+'</tbody></table></div>'+
    '<div class="tot" id="bestTot">'+bestTotHTML(a)+'</div><p class="hint" style="margin:8px 0 0">Preise mit MWST. Ohne Preis steht «Preis folgt».'+qh('Katalogpreise sind inkl. MWST erfasst; pro Artikel lässt sich „exkl. MWST“ wählen. Ohne Preis steht der Artikel auf der Rechnung als „Preis folgt“.')+'</p>';
}
function bestTotHTML(a){var z=bestellZeilen(a),t=totals({positionen:z,rabatt:0});t.total=t.totalRaw;t.rundung=0;return totHTML(t,{label:'Total Bestellung'})}
function bestellungHTML(a){
  var b=a.bestellung||{rows:[]},has=b.rows&&b.rows.length,bst=bestellStatus(b),bre=a.rechnung;
  var h='<div class="bsplit"><div><div class="card" id="bestCard"><h2>Bestellung '+(has?'<span class="pill '+(bst==='geliefert'?'ok':(bst==='bestellt'?'gold':'red'))+'">'+BESTELL_LABEL[bst]+'</span>':'')+'</h2>'+
    '<div id="bestItems">'+bestItemsHTML(a)+'</div>'+pauschaleHTML(a);
  if(has)h+='<div class="grp" style="margin:16px 0 0"><span class="lab">Status der Bestellung</span><div class="seg">'+['ausstehend','bestellt','geliefert'].map(function(v){return '<button type="button" data-act="b-status" data-v="'+v+'" aria-pressed="'+(bst===v)+'">'+BESTELL_LABEL[v]+'</button>'}).join('')+'</div>'+
    '<span class="fhint" style="margin-top:8px">Wo die Ware steht, von «Zu bestellen» bis «Eingetroffen».'+qh('Zu bestellen: noch nicht beim Lieferanten bestellt. Bestellt: unterwegs ins Lager. Eingetroffen: im Lager, bereit zum Abholen oder Versand.')+'</span></div>'+
    (bre&&(reVersandt(bre)||reBezahlt(bre))?'<p class="hint" style="margin:12px 0 0;color:'+(reBezahlt(bre)?'var(--ok)':'var(--warn)')+'">'+(reBezahlt(bre)?'Rechnung bezahlt am '+esc(fmtDate(bre.bezahltAm||isoOf(bre.bezahltAt)))+'. Die Bestellung kann ausgelöst werden.':'Rechnung verschickt, die Zahlung ist noch offen.')+'</p>':'');
  h+='</div><p class="hint">Kommt von selbst in KV und Rechnung.'+qh('Die Artikel erscheinen im Kostenvoranschlag („Aus Auftrag übernehmen“) und automatisch in der Schlussrechnung.')+'</p></div>';
  h+='<div><div class="card pkcard"><h2>Produkte hinzufügen</h2>'+pickerHTML('bestell')+
    '<div class="frei"><span class="lab">Artikel, der nicht im Katalog ist</span><div class="fldrow"><input id="bFreiText" placeholder="Bezeichnung, z. B. Wandhalter"><button type="button" class="btn" data-act="b-frei">'+I.plus+'Hinzufügen</button></div><span class="fhint">Den Preis danach in der Liste eintragen.</span></div></div></div></div>';
  return h;
}
function bestAdd(a,it){
  a.bestellung=a.bestellung||{rows:[],status:'ausstehend'};var br=a.bestellung.rows,p=katPreis(it),ex=br.filter(function(r){return r.katId===it.id})[0];
  if(!br.length)logEvent(a,'Bestellung erfasst');
  if(ex)ex.menge=String((num(ex.menge)||1)+1).replace('.',DZ());
  else{var nb={text:it.name,menge:'1',artnr:it.artnr||'',preis:p==null?'':String(p),unbekannt:false,katId:it.id,mw:'inkl'};
    if(br.length&&!String(br[br.length-1].text||'').trim())br[br.length-1]=nb;else br.push(nb)}
  touch(a);
}
function fotosHTML(a){var fo=a.fotos||[];
  return '<div class="card"><h2>Fotos <span class="cnt">'+fo.length+'</span> '+qh('Fotos aus der Bibliothek wählen. Die App speichert sie neu benannt im Telefon (Ordner Downloads).')+'</h2>'+
    (fo.length?fo.map(function(x,i){return '<div class="erow"><span class="n">'+(i+1)+'</span><span class="t"><b>'+esc(x.name)+'</b><span>'+esc(fmtStamp(x.at))+(x.orig?' · Original: '+esc(x.orig):'')+'</span></span><button class="chip wegb" data-act="foto-del" data-i="'+i+'" aria-label="Aus der Liste entfernen">'+I.trash+'</button></div>'}).join(''):'')+
    '<div class="actions"><button class="btn" data-act="fotos">'+I.camera+'Fotos auswählen und benennen</button></div></div>'}
function rechSecHTML(a){return (isEU(a)?'':'<div class="card"><h2>Rabatt, Pauschale und Aufschlag</h2>'+rabHTML(a)+pauschaleSchalterHTML(a,'re')+aufschlagSchalterHTML(a)+'</div>')+(a.rechnung?'':rechVorschauHTML(a))+rechSecHTMLBasis(a)}
function rechSecHTMLBasis(a){
  if(a.rechnung)return rechnungHTML(a);
  var op=offenePunkte(a),z=quellZeilen(a),t=totals({positionen:z,rabatt:0});
  return '<div class="card"><h2>Schlussrechnung</h2><p class="hint" style="margin:0 0 10px">'+(a.status==='abgeschlossen'?'Übernimmt Zeit, Material und Gebühren automatisch.'+qh('Der Auftrag ist abgeschlossen. Die Rechnung übernimmt Zeit, Anfahrt, Material, Bestellung und KV-Gebühr automatisch.'):'Lässt sich schon jetzt vorbereiten.'+qh('Verschickt wird die Rechnung normalerweise nach dem Abschluss des Auftrags. Sie übernimmt Zeit, Anfahrt, Material, Bestellung und KV-Gebühr automatisch.'))+'</p>'+
    (z.length?'<div class="tot"><span>Voraussichtlich total</span><b class="big">CHF '+chf(t.total)+'</b>'+(t.offen?'<span style="color:var(--warn)">Positionen ohne Preis</span><b style="color:var(--warn)">'+t.offen+'</b>':'')+'</div>':'<p class="hint">Noch keine Kostenpunkte erfasst.</p>')+
    (op.length?'<p style="margin:12px 0 4px;font-weight:600;color:var(--warn)">Noch offen</p><ul class="warnlist">'+op.slice(0,6).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>':'')+
    '<div class="actions"><button class="btn primary" data-act="open-r">'+I.invoice+'Rechnung anlegen</button></div></div>';
}
function renderRechnung(){S.view='auftrag';S.asec='rech';renderAuftrag()}
function canQuickDelete(a){return !!a&&a.kind==='auftrag'&&a.createdBy===(Auth.user&&Auth.user.id)&&(Date.now()-(a.createdAt||0))<=600000}
function auftragMenu(){
  /* ab 1.29: feste Punkte in fester Reihenfolge. Was gerade nicht geht, ist grau und nennt den Grund; rechts steht der aktuelle Wert. */
  var a=A(),arch=!!a.archiviert,k=kundeOf(a);
  function mi(o){return '<button'+(o.cls?' class="'+o.cls+'"':'')+' data-act="'+o.act+'"'+(o.id?' data-id="'+esc(o.id)+'"':'')+(o.dis?' disabled':'')+'>'+o.ic+'<div>'+o.t+(o.sub?'<span>'+esc(o.sub)+'</span>':'')+'</div>'+(o.val!=null&&o.val!==''?'<em class="mval">'+esc(o.val)+'</em>':'')+'</button>'}
  var archGrund=arch?(isAdmin()?'':'Nur Admin'):(a.status!=='abgeschlossen'?'Erst nach dem Abschluss':(!pDelete()?'Nicht für Lehrlinge':(archivierbar(a)?'':(!reBezahlt(a.rechnung)?'Erst wenn bezahlt':(fgOffen(a)?'Freigabe noch offen':'Nicht möglich')))));
  var delOk=isAdmin()||canQuickDelete(a);
  openDialog('<h2>Auftrag</h2><div class="menu">'+
    mi({act:'a-notizen',ic:I.pen,t:'Notizen',val:String(notizenZahl(a))})+
    mi({act:'a-anfrage',ic:I.phone,t:'Kundenanfrage',sub:a.anfrage?'Text, Quelle und PDF':'Noch keine erfasst',val:a.anfrage?anfQuelle(a):''})+
    mi({act:'eu-new-from',id:a.id,ic:I.doc,t:'Erste Übersicht',sub:'Unverbindliche Kostenschätzung erstellen'})+
    mi({act:'a-kunde-wechseln',ic:I.users,t:'Kunde wechseln',sub:k?'Anderen Kunden zuordnen':'Kunden zuordnen'})+
    mi({act:arch?'a-unarchiv':'a-archiv',ic:I.box,t:'Archiv',sub:archGrund||(arch?'Aus dem Archiv holen':'Archivieren, in den Profilen ausblenden'),val:arch?'archiviert':'aktiv',dis:!!archGrund})+
    mi({act:isAdmin()?'a-delete':'a-quickdel',cls:'danger',ic:I.trash,t:'Auftrag löschen',sub:isAdmin()?(einsaetzeOf(a).length?'Mit allen Servicegängen, auf allen Geräten':'Auf allen Geräten'):(canQuickDelete(a)?'Nur in den ersten 10 Minuten':'Nur Admin'),dis:!delOk})+
    '</div><div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>');
}
function closeAuftrag(a,viaEinsatz){
  a.status='abgeschlossen';a.closedAt=Date.now();a.closedBy=Auth.user?Auth.user.id:null;a.closedByName=userName();a.closeStandort=auftragStandort(a)||'';a.closeLog=(a.closeLog||[]).concat([{at:a.closedAt,action:'abgeschlossen',via:viaEinsatz||null,by:userName()}]);
  if(isAdmin()){a.freigabe={st:'ok',at:a.closedAt,byName:userName(),grund:''};signFg(a).then(function(){touch(a,{now:true})})}
  else a.freigabe=null;
  logEvent(a,'Abgeschlossen');touch(a,{now:true});
}
function reopenAuftrag(a){a.status='offen';a.freigabe=null;a.closeLog=(a.closeLog||[]).concat([{at:Date.now(),action:'wieder geöffnet',by:userName()}]);touch(a,{now:true})}

