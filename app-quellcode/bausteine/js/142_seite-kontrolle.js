/* ⟪Baustein kontrolle241⟫ */
function offWort(){return uiLang()==='ja'?'Offener Betrag':'Offen'}   /* 2.42: «Offen» heisst auf Japanisch sonst «unerledigt» */
/* ===== 2.41: Seite «Kontrolle» (Admin) =====
   Zuoberst steht nur, was nicht stimmt: je Punkt der Betrag und ein Knopf direkt zur Stelle. Darunter die laufenden Zahlen und die Quartale.
   Gerechnet wird aus denselben Stellen wie überall sonst: reGeld (was heute offen ist) und mwdAuftrag (was wann verrechnet wurde und einging).
   Für die MWST zählen Anzahlungen und Teilrechnungen bis Ende 2026 erst mit der Rechnung (MWD_TEIL). Hier, in der Sicht des Betriebs,
   zählen sie immer an ihrem Tag: Geld ist eingegangen, wenn es eingegangen ist. */
KINDS.bankrest=1;KINDS.bankzeit=1;KINDS.kontrollok=1;
var KTR={jahr:null,auf:{},ver:0,gez:'',c:null,b:null,pdf:null},KTR_EV=new Map(),KTR_PASST='davidsapp.bankpasst';
(function(){try{var tV=touch;touch=function(){KTR.ver++;return tV.apply(this,arguments)}}catch(e){}})();
function ktrVer(){var s='';try{s=(SICHT_IN||'')+'|'+((SICHT&&SICHT.key)||'')}catch(e){}return KTR.ver+'|'+(typeof RE_VER==='number'?RE_VER:0)+'|'+Store.cases.size+'|'+todayISO()+'|'+s}
function ktrIsoPlus(iso,n){var d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return isoOf(d.getTime())}
function ktrTage(iso){if(!iso)return 0;return Math.round((new Date(todayISO()+'T12:00:00').getTime()-new Date(iso+'T12:00:00').getTime())/86400000)}
function ktrWer(a){try{return kShort(kundeOf(a))}catch(e){return ''}}
function ktrReNr(a){var re=a&&a.rechnung;return String((re&&re.nr)||(a&&a.nr)||'')}
function ktrTrNr(a,i){var re=a.rechnung||{};return String(re.nr||a.nr||'').replace(/-K\d+$/,'')+'-'+trBst(a,i)+trNum(a,i)}
/* Wie viele Tage ist die Zahlung überfällig? Verschickte Rechnung: wie in der Liste. Davor: die älteste offene Teilrechnung. */
function ktrUeberTage(a){try{return mitMuster(a,function(){var re=a.rechnung;if(!re||reBezahlt(re))return 0;if(reVersandt(re)>0)return reUeberfaelligTage(re);
  var st=settings(),m=0;teilrechnungen(a).forEach(function(x){if(x.bezahltAm||!(+x.betrag>0))return;var t=ktrTage(faelligISO({datum:x.datum||isoOf(x.at)},st));if(t>m)m=t});return m})}catch(e){return 0}}

/* ---------- 1. Was wann verrechnet wurde und einging ---------- */
function ktrEv(meth){var L=[],r=mwRate(),alt=MWD_TEIL;MWD_TEIL='0000-00-00';
  try{recs('auftrag').forEach(function(a){var k=a.id+'|'+meth,re=a.rechnung||{},u=[a.updatedAt,a.dataChangedAt,r,a.status,re.versandt,re.bezahltAt,(re.zahlungen||[]).length,(a.rechnungStorniert||[]).length,teilrechnungen(a).length].join('|'),c=KTR_EV.get(k);
      if(!c||c.u!==u||a.art==='verkauf'){try{c={u:u,L:mwdAuftrag(a,meth)}}catch(e){console.warn('Kontrolle',a.nr,e);c={u:u,L:[]}}KTR_EV.set(k,c)}
      c.L.forEach(function(e){L.push(e)})})}finally{MWD_TEIL=alt}
  return L}
/* Für die MWST zählen Anzahlungen und Teilrechnungen bis Ende 2026 erst mit der Rechnung (MWD_TEIL). Liegt die Abrechnung eines Jahres
   darum anders als die Sicht des Betriebs, sagt es die Seite direkt bei der MWST (und das PDF ebenso). Beide Listen kommen aus derselben
   Rechenstelle (mwdAuftrag); der einzige Unterschied ist der Stichtag. */
function ktrTeilAbw(jahr,meth){try{var J=String(jahr),A={},B={};
    mwdEreignisse(meth).forEach(function(e){if(String(e.d).slice(0,4)===J){var k=e.d.slice(0,7);A[k]=(A[k]||0)+ktrSum(e).c}});
    ktrEv(meth).forEach(function(e){if(String(e.d).slice(0,4)===J){var k=e.d.slice(0,7);B[k]=(B[k]||0)+ktrSum(e).c}});
    return Object.keys(A).concat(Object.keys(B)).some(function(k){return (A[k]||0)!==(B[k]||0)})}catch(e){console.warn('Kontrolle',e);return false}}
function ktrTeilHinweis(rand){return '<p class="hint ktrteil" style="margin:'+rand+'"><span>Für die MWST zählen Anzahlungen und Teilrechnungen bis Ende 2026 erst mit der Schlussrechnung.</span> <span>Darum passt die MWST nicht immer zum Umsatz derselben Zeit.</span></p>'}
function ktrSum(e){var n=0,v=0;Object.keys(e.s).forEach(function(k){n+=e.s[k].n;v+=e.s[k].v});return {n:n,v:v,c:n+v}}
/* Je Auftrag: Ereignisse (Rappen), eingegangen, heute offen. Was offen ist, gehört zu den jüngsten Rechnungen: Die älteren gelten als zuerst bezahlt. */
function ktrBasisRoh(){var A={};
  ktrEv('vereinbart').forEach(function(e){var s=ktrSum(e),x=A[e.aid]=A[e.aid]||{V:[],E:[],sv:0,se:0};x.V.push({d:e.d,c:s.c,n:s.n,v:s.v,t:e.t,nr:e.nr,off:0,ue:0});x.sv+=s.c});
  ktrEv('vereinnahmt').forEach(function(e){var s=ktrSum(e),x=A[e.aid]=A[e.aid]||{V:[],E:[],sv:0,se:0};x.E.push({d:e.d,c:s.c});x.se+=s.c});
  Object.keys(A).forEach(function(aid){var x=A[aid],a=rec(aid);x.a=a;x.off=Math.max(0,x.sv-x.se);x.tage=a&&x.off>0?ktrUeberTage(a):0;x.stufe=0;x.faellig='';
    var rest=x.off;for(var i=x.V.length-1;i>=0&&rest>0;i--){var v=x.V[i];if(v.c>0){v.off=Math.min(v.c,rest);rest-=v.off;if(x.tage>0)v.ue=v.off}}
    /* Wann war welche Rechnung bezahlt? Zahlungen decken die ältesten Rechnungen zuerst. */
    var soll=0,ist=0,k=0;x.V.forEach(function(v){if(!(v.c>0)||v.off>0)return;soll+=v.c;while(k<x.E.length&&ist<soll){ist+=x.E[k].c;k++}if(ist>=soll&&k>0)v.bz=x.E[k-1].d});
    if(a&&x.off>0)try{mitMuster(a,function(){var re=a.rechnung||{},st=settings();x.stufe=reStufe(re);
      if(reVersandt(re)>0)x.faellig=reFaelligISO(re,st);else teilrechnungen(a).forEach(function(tr){if(tr.bezahltAm||!(+tr.betrag>0))return;var fd=faelligISO({datum:tr.datum||isoOf(tr.at)},st);if(!x.faellig||fd<x.faellig)x.faellig=fd})})}catch(e){}});
  return A}
function ktrBasis(){var v=ktrVer();if(KTR.b&&KTR.b.v===v&&Date.now()-KTR.b.t<20000)return KTR.b.A;var A=ktrBasisRoh();KTR.b={v:v,t:Date.now(),A:A};return A}
function ktrJahrRoh(jahr){var A=ktrBasis(),i,Q=[],M=[];for(i=0;i<4;i++)Q.push({ver:0,netto:0,mwst:0,ein:0,offen:0,ueber:0,n:0,_a:{}});for(i=0;i<12;i++)M.push({ver:0,ein:0,vj:0});
  var o={jahr:jahr,q:Q,monat:M,alt:{offen:0,ueber:0,n:0},gw:0,gwN:0,tage:null,liste:[]},tg=0,tgN=0;
  Object.keys(A).forEach(function(aid){var x=A[aid],a=x.a;if(!a)return;var altOff=0,altUe=0,wer=ktrWer(a);
    x.V.forEach(function(v){var y=+v.d.slice(0,4),m=+v.d.slice(5,7)-1;
      if(y===jahr){var q=Q[quartal(m)-1];q.ver+=v.c;q.netto+=v.n;q.mwst+=v.v;q.offen+=v.off;q.ueber+=v.ue;q._a[aid]=1;M[m].ver+=v.c;
        o.liste.push({d:v.d,nr:String(v.nr||''),t:v.t,wer:wer,c:v.c/gT(),off:v.off/gT(),ue:v.ue/gT(),tage:x.tage,stufe:x.stufe,faellig:x.faellig,bz:v.bz||'',aid:aid,q:quartal(m)})}
      else if(y===jahr-1)M[m].vj+=v.c;
      if(y<jahr){altOff+=v.off;altUe+=v.ue}});
    if(altOff>0){o.alt.offen+=altOff;o.alt.ueber+=altUe;o.alt.n++}
    x.E.forEach(function(e){if(+e.d.slice(0,4)===jahr){var m=+e.d.slice(5,7)-1;Q[quartal(m)-1].ein+=e.c;M[m].ein+=e.c}});
    try{var re=a.rechnung;if(re&&reVersandt(re)>0&&a.art!=='verkauf'){var dv=reZaehlDatum(re,'vereinbart');
      if(dv&&+dv.slice(0,4)===jahr){var t=mitMuster(a,function(){return totals(re)}),g=r2((+t.totalRaw||0)-(+t.total||0));if(g>e4()){o.gw+=bc(g);o.gwN++}
        if(reBezahlt(re)){var db=re.bezahltAm||isoOf(re.bezahltAt),d=Math.round((new Date(db+'T12:00:00').getTime()-new Date(dv+'T12:00:00').getTime())/86400000);if(d>=0){tg+=d;tgN++}}}}}catch(e){}});
  var J={ver:0,netto:0,mwst:0,ein:0,offen:0,ueber:0,n:0},all={},K=['ver','netto','mwst','ein','offen','ueber'];
  Q.forEach(function(q){q.n=Object.keys(q._a).length;Object.keys(q._a).forEach(function(k){all[k]=1});delete q._a;K.forEach(function(k){J[k]+=q[k];q[k]=q[k]/gT()});q.bez=Math.max(0,r2(q.ver-q.offen))});
  K.forEach(function(k){J[k]=J[k]/gT()});J.n=Object.keys(all).length;J.bez=Math.max(0,r2(J.ver-J.offen));o.j=J;
  M.forEach(function(m){m.ver=m.ver/gT();m.ein=m.ein/gT();m.vj=m.vj/gT()});
  o.alt.offen=o.alt.offen/gT();o.alt.ueber=o.alt.ueber/gT();o.gw=o.gw/gT();o.tage=tgN?Math.round(tg/tgN):null;
  o.liste.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:(x.nr<y.nr?-1:1)});
  /* MWST wie auf der Seite «Umsatz & Steuern»: nach der Methode der Firma */
  try{var sd=steuerDaten(jahr);o.steuer={meth:sd.meth,q:sd.q.map(function(x){return x.mwst}),mwst:sd.mwst,saetze:sd.saetze||{},teil:ktrTeilAbw(jahr,sd.meth)}}catch(e){o.steuer=null}
  return o}
function ktrJahre(){var ys={},A=ktrBasis();Object.keys(A).forEach(function(k){A[k].V.forEach(function(v){ys[+v.d.slice(0,4)]=1});A[k].E.forEach(function(e){ys[+e.d.slice(0,4)]=1})});
  ys[new Date().getFullYear()]=1;return Object.keys(ys).map(Number).sort(function(x,y){return y-x})}
/* Laufende Zahlen: dieser Monat, dieses Quartal, dieses Jahr und das Vorjahr bis zum selben Tag */
function ktrZahlenRoh(){var A=ktrBasis(),h=todayISO(),y=+h.slice(0,4),m=+h.slice(5,7)-1,qa=quartal(m),vj=(y-1)+h.slice(4);
  var N=function(){return {ver:0,netto:0,ein:0}},o={monat:N(),quartal:N(),jahr:N(),vor:N(),offen:0,offenN:0,ueber:0,ueberN:0,aelt:0,y:y,q:qa,m:m};
  Object.keys(A).forEach(function(aid){var x=A[aid];if(!x.a)return;
    x.V.forEach(function(v){var vy=+v.d.slice(0,4),vm=+v.d.slice(5,7)-1;
      if(vy===y&&v.d<=h){o.jahr.ver+=v.c;o.jahr.netto+=v.n;if(quartal(vm)===qa){o.quartal.ver+=v.c;o.quartal.netto+=v.n}if(vm===m){o.monat.ver+=v.c;o.monat.netto+=v.n}}
      else if(vy===y-1&&v.d<=vj){o.vor.ver+=v.c;o.vor.netto+=v.n}});
    x.E.forEach(function(e){var ey=+e.d.slice(0,4),em=+e.d.slice(5,7)-1;
      if(ey===y&&e.d<=h){o.jahr.ein+=e.c;if(quartal(em)===qa)o.quartal.ein+=e.c;if(em===m)o.monat.ein+=e.c}else if(ey===y-1&&e.d<=vj)o.vor.ein+=e.c});
    if(x.off>0){o.offen+=x.off;o.offenN++;if(x.tage>0){o.ueber+=x.off;o.ueberN++;if(x.tage>o.aelt)o.aelt=x.tage}}});
  ['monat','quartal','jahr','vor'].forEach(function(k){['ver','netto','ein'].forEach(function(f){o[k][f]=o[k][f]/gT()})});o.offen=o.offen/gT();o.ueber=o.ueber/gT();
  try{var sd=steuerDaten(y);o.mwstQ=sd.q[qa-1].mwst;o.meth=sd.meth;o.mwstAn=mwRate()>0||Object.keys(sd.saetze||{}).length>0;o.mwstTeil=o.mwstAn&&ktrTeilAbw(y,sd.meth)}catch(e){o.mwstQ=0;o.mwstAn=false;o.mwstTeil=false}
  return o}

/* ---------- 2. Bank: was eingelesen wurde und zu keiner Rechnung passt ----------
   Bisher zeigte die App solche Zeilen nur im Moment des Einlesens. Jetzt bleiben sie stehen, bis sie zugeordnet oder abgehakt sind.
   Gemerkt wird auch, welche Tage ein Kontoauszug abdeckt: Nur für diese Tage lässt sich sagen, dass eine Zahlung fehlt. */
function ktrBrId(e){return 'br-'+String((e&&e.id)||'').replace(/[^A-Za-z0-9_.:-]/g,'_').slice(0,96)}
function ktrZeit(){var r=rec('bankzeit');return (r&&Array.isArray(r.B))?r.B:[]}
function ktrZeitMerk(von,bis){if(!von||!bis)return;var r=Store.cases.get('bankzeit'),now=Date.now(),lebt=r&&!r.deleted,B=((lebt&&r.B)||[]).map(function(x){return [x[0],x[1]]});
  B.push([von,bis]);B.sort(function(x,y){return x[0]<y[0]?-1:x[0]>y[0]?1:0});
  var M=[];B.forEach(function(x){var l=M[M.length-1];if(l&&x[0]<=ktrIsoPlus(l[1],5)){if(x[1]>l[1])l[1]=x[1]}else M.push([x[0],x[1]])});
  if(lebt&&JSON.stringify(r.B)===JSON.stringify(M))return;
  if(!lebt){r={id:'bankzeit',kind:'bankzeit',createdAt:now,updatedAt:Math.max(now,((r&&r.updatedAt)||0)+1),B:M};Store.cases.set('bankzeit',r)}else r.B=M;
  touch(r,{now:true})}
function ktrGedeckt(d){var a=ktrIsoPlus(d,-10),b=ktrIsoPlus(d,5);return ktrZeit().some(function(x){return x[0]<=a&&x[1]>=b})}
function ktrWeg(r){var t={id:r.id,kind:r.kind,deleted:true,updatedAt:Math.max(Date.now(),(r.updatedAt||0)+1)};Store.cases.set(r.id,t);Local.put(t);Peer.push(r.id)}
function ktrBankMerk(res,opt){opt=opt||{};try{if(!isAdmin()||!Array.isArray(res)||!res.length)return 0;var n=0,von='',bis='',now=Date.now(),cur=CUR(),P=[];
  res.forEach(function(r){var e=r&&r.e;if(!e||!/^\d{4}-\d\d-\d\d$/.test(e.dt||''))return;if(!von||e.dt<von)von=e.dt;if(!bis||e.dt>bis)bis=e.dt;
    if(e.cd!=='CRDT'||(e.ccy&&e.ccy!==cur)||!(+e.betrag>0)||r.status==='verbucht'||r.status==='ausgang'||r.status==='waehrung')return;
    if(r.status==='passt'){if(opt.passt)P.push({id:String(e.id),c:r2(e.betrag)});return}
    if(opt.bilanz&&(r.status==='unbekannt'||r.status==='unklar'))return;   /* solche Bewegungen führt die Bilanz selber */
    var id=ktrBrId(e),alt=Store.cases.get(id),x=r.x||null,neu={st:String(r.status||''),aid:x&&x.a?x.a.id:'',xid:x?String(x.id||''):'',nr:x?String(x.nr||''):'',soll:x?r2(+x.offen||0):0};
    if(alt&&!alt.deleted){if(alt.ok)return;if(alt.st!==neu.st||alt.aid!==neu.aid||alt.xid!==neu.xid||alt.soll!==neu.soll){alt.st=neu.st;alt.aid=neu.aid;alt.xid=neu.xid;alt.nr=neu.nr;alt.soll=neu.soll;touch(alt,{now:true})}return}
    var b={id:id,kind:'bankrest',bid:String(e.id),d:e.dt,c:r2(e.betrag),t:String(e.text||'').replace(/\s+/g,' ').trim().slice(0,120),r:String(e.ref||''),q:String(e.typ||''),
      st:neu.st,aid:neu.aid,xid:neu.xid,nr:neu.nr,soll:neu.soll,createdAt:now,updatedAt:Math.max(now,((alt&&alt.updatedAt)||0)+1)};
    Store.cases.set(id,b);touch(b,{now:true});n++});
  if(opt.passt){if(P.length)lsSet(KTR_PASST,JSON.stringify({at:now,datei:String(opt.datei||''),ids:P.map(function(p){return p.id}),c:P.reduce(function(s,p){return r2(s+p.c)},0)}));else try{localStorage.removeItem(KTR_PASST)}catch(e){}}
  if(von)ktrZeitMerk(von,bis);
  var grenze=ktrIsoPlus(todayISO(),-400);recs('bankrest').forEach(function(b){if(b.d&&b.d<grenze)ktrWeg(b)});
  return n}catch(e){console.warn('Bank merken',e);return 0}}
if(typeof zahlAnwenden==='function'){var zahlAnwendenV241=zahlAnwenden;
  zahlAnwenden=function(res){var r=zahlAnwendenV241.apply(this,arguments);try{ktrBankMerk(res,{bilanz:!(typeof ZAHL==='object'&&ZAHL&&res===ZAHL.res)})}catch(e){}return r}}
/* Stand der gemerkten Bank-Zeilen: übernommen, bestätigt, abweichend, ohne Rechnung */
function ktrBankStand(){var o={abw:[],ohne:[],best:{},passt:null},L=recs('bankrest');
  try{var p=JSON.parse(lsGet(KTR_PASST)||'null');if(p&&Array.isArray(p.ids)&&p.ids.length)o.passt=p}catch(e){}
  if(!L.length&&!o.passt)return o;
  var Z={},BK={},gebucht=null;
  recs('auftrag').forEach(function(a){var re=a.rechnung;((re&&re.zahlungen)||[]).forEach(function(z){Z[z.id]=a.id;if(z.quelle&&z.quelle!=='von Hand'&&!z.tr)BK[a.id]=1});((a.vz&&a.vz.zahlungen)||[]).forEach(function(z){if(z.bank)Z[z.bank]=a.id})});
  recs('altop').forEach(function(r){(r.zahlungen||[]).forEach(function(z){Z[z.id]=r.id})});
  if(o.passt){o.passt.ids=o.passt.ids.filter(function(id){return !Z[id]});if(!o.passt.ids.length){o.passt=null;try{localStorage.removeItem(KTR_PASST)}catch(e){}}}
  try{if(typeof bilEntsperrt==='function'&&bilEntsperrt()){var C=buKontext();gebucht=function(id){return !!(C.B['bk:'+id]||(C.set.weg||{})['bk:'+id])}}}catch(e){}
  L.forEach(function(b){if(b.ok){if(b.ok.aid)o.best[b.ok.aid]=1;return}if(Z[b.bid])return;if(gebucht&&gebucht(b.bid))return;
    var a=b.aid?rec(b.aid):null,re=a&&a.kind==='auftrag'?a.rechnung:null;if(a&&a.kind!=='auftrag')a=null;
    if(b.st==='bezahlt'&&re&&reBezahlt(re)){if(BK[a.id]){o.abw.push({b:b,a:a,art:'doppelt'});return}if(Math.abs(b.c-b.soll)<e5()){o.best[a.id]=1;return}o.abw.push({b:b,a:a,art:'abw'});return}
    if(a&&(b.st==='abweichend'||b.st==='doppelt'||b.st==='storniert'||b.st==='bezahlt')){o.abw.push({b:b,a:a,art:b.st==='doppelt'?'doppelt':b.st==='storniert'?'storno':'abw'});return}
    o.ohne.push({b:b,a:a})});
  return o}
function ktrOk(){var o={};recs('kontrollok').forEach(function(r){if(r.key)o[r.key]=r});return o}
function ktrOkSetzen(key,grund){var id='kok-'+String(key).replace(/[^A-Za-z0-9_.:-]/g,'_').slice(0,96),alt=Store.cases.get(id),now=Date.now();
  var r={id:id,kind:'kontrollok',key:String(key),at:now,by:userName(),g:String(grund||''),createdAt:now,updatedAt:Math.max(now,((alt&&alt.updatedAt)||0)+1)};Store.cases.set(id,r);touch(r,{now:true})}
/* Von Hand als bezahlt markiert, ohne dass eine Bank-Zahlung dazu steht. «alle»: auch Tage, für die kein Kontoauszug eingelesen ist. */
function ktrHandListe(S,alle){var L=[],ok=ktrOk();if(!alle&&!ktrZeit().length)return L;S=S||ktrBankStand();
  recs('auftrag').forEach(function(a){try{var re=a.rechnung;if(a.probe||a.inGesamt||a.art==='verkauf'||!re||!reBezahlt(re)||S.best[a.id]||ok['hand:'+a.id])return;
    if((re.zahlungen||[]).some(function(z){return z.quelle&&z.quelle!=='von Hand'&&!z.tr}))return;
    var d=re.bezahltAm||isoOf(re.bezahltAt);if(!d||ktrTage(d)>400)return;if(!alle&&!ktrGedeckt(d))return;
    var c=mitMuster(a,function(){return r2(reGeld(a).total-(+re.anzahlung||0)-teilSumme(a))});if(!(c>e4()))return;
    L.push({id:a.id,nr:ktrReNr(a),wer:ktrWer(a),c:c,d:d})}catch(e){}});
  return L}
/* Passt der Betrag genau zu einer offenen Rechnung (oder zu einer von Hand bezahlten)? Nur ein eindeutiger Treffer ist ein Vorschlag. */
function ktrVorschlag(b,R,H){var c=b.c,K=R.filter(function(x){return x.a&&!x.storno&&!x.bezahlt&&(Math.abs(c-x.offen)<e5()||!!zrMahnPasst(x,c))}),ids={};
  if(b.aid){var eig=K.filter(function(x){return x.a.id===b.aid});if(eig.length)return {x:eig[0]}}
  K.forEach(function(x){ids[x.a.id]=1});
  if(K.length&&Object.keys(ids).length===1)return {x:K[0]};
  if(!K.length){var h=(H||[]).filter(function(y){return Math.abs(y.c-c)<e5()});if(h.length===1)return {hand:h[0]}}
  return null}
function ktrBankZuordnen(id){var b=rec(id);if(!b||b.kind!=='bankrest'||!isAdmin())return;
  var v=ktrVorschlag(b,zahlRechnungen(),ktrHandListe(null,true));if(!v){toast('Dazu passt keine offene Rechnung mehr.');stay();return}
  if(v.hand){b.ok={at:Date.now(),by:userName(),aid:v.hand.id};touch(b,{now:true});audit('Kontrolle: Zahlung vom '+fmtDate(b.d)+' der Rechnung '+v.hand.nr+' zugeordnet');toast('Zugeordnet');stay();return}
  var r=zahlAnwendenV241([{e:{id:b.bid,dt:b.d,betrag:b.c,ref:b.r||'',text:b.t||'',typ:b.q||'Bankdatei',cd:'CRDT'},status:'passt',x:v.x}]);
  toast(r&&r.n?'Zugeordnet':'Dazu passt keine offene Rechnung mehr.');stay()}

/* ---------- 3. Was nicht stimmt ---------- */
function ktrFundeRoh(){var G=[],d=dashData(),st=settings(),S=ktrBankStand();
  function grp(k,t,hint,items){if(!items.length)return;var s=0;items.forEach(function(x){s=r2(s+(+x.c||0))});items.sort(function(x,y){return (y.c||0)-(x.c||0)});G.push({k:k,t:t,hint:hint,n:items.length,c:s,items:items,i:G.length})}
  /* 1 überfällig */
  var U=[],drin={};
  d.ueberfaellig.forEach(function(a){var re=a.rechnung,tg=reUeberfaelligTage(re),s=reStufe(re);drin[a.id]=1;
    U.push({id:a.id,act:'open-rech',titel:ktrReNr(a)+' · '+ktrWer(a),c:reGeld(a).draussen,info:['<span>'+(tg===1?'seit '+tg+' Tag überfällig':'seit '+tg+' Tagen überfällig')+'</span>'].concat(s?['<span>'+(['','1. Mahnung','2. Mahnung','3. Mahnung'][s]||'Mahnung')+'</span>']:[])})});
  d.zahlung.forEach(function(a){if(drin[a.id]||reVersandt(a.rechnung)>0)return;teilrechnungen(a).forEach(function(x,i){if(x.bezahltAm||!(+x.betrag>0))return;var tg=ktrTage(faelligISO({datum:x.datum||isoOf(x.at)},st));
    if(tg>0)U.push({id:a.id,act:'open-rech',titel:ktrTrNr(a,i)+' · '+ktrWer(a),c:r2(+x.betrag),info:['<span>'+(tg===1?'seit '+tg+' Tag überfällig':'seit '+tg+' Tagen überfällig')+'</span>','<span>Teilrechnung</span>']})})});
  grp('ueber','Überfällige Rechnungen','Die Zahlungsfrist ist abgelaufen. Mahnen oder nachfragen.',U);
  /* 2 Rechnung erstellt, Versand nicht vermerkt · 3 erledigt, noch keine Rechnung */
  var E=[],N=[],inE={};
  auftraege().forEach(function(a){var re=a.rechnung;if(a.probe||a.inGesamt||a.art==='verkauf'||!re||reBezahlt(re)||reVersandt(re)>0||keineRechnung(a))return;
    if(!(re.firstExportAt||(a.docs||[]).some(function(x){return x.typ==='rechnung'})))return;var g=reGeld(a);if(!(g.total>0))return;inE[a.id]=1;
    var dt=re.datum||isoOf(re.firstExportAt||a.updatedAt);E.push({id:a.id,act:'open-rech',titel:ktrReNr(a)+' · '+ktrWer(a),c:g.total,info:['<span><span>Rechnung vom</span> <span class="notr">'+esc(fmtDate(dt))+'</span></span>']})});
  grp('versand','Rechnung erstellt, Versand nicht vermerkt','Ohne Vermerk läuft keine Zahlungsfrist, und es gibt keine Mahnung.',E);
  d.rech.forEach(function(a){if(inE[a.id])return;var c=0,tg=rechnungAlterTage(a);try{c=reGeld(a).total||0}catch(e){}
    N.push({id:a.id,act:'open-rech',titel:String(a.nr||'')+' · '+ktrWer(a),c:c,info:['<span>'+(tg<=0?'heute abgeschlossen':tg===1?'seit '+tg+' Tag abgeschlossen':'seit '+tg+' Tagen abgeschlossen')+'</span>']})});
  grp('nichtver','Erledigt, noch keine Rechnung','Die Arbeit ist abgeschlossen. Die Rechnung fehlt noch.',N);
  /* 4 Bankdatei eingelesen, passende Zahlungen nicht übernommen */
  if(S.passt)grp('passt','Bankdatei eingelesen, Zahlungen nicht übernommen','Die Zahlungen passen zu Rechnungen, sind aber noch nicht übernommen. Bitte die Datei nochmals einlesen und «Übernehmen» antippen.',
    [{id:'',act:'ktr-zahl',titel:S.passt.datei||'Bankdatei',c:S.passt.c,info:['<span>'+(S.passt.ids.length===1?S.passt.ids.length+' Zahlung':S.passt.ids.length+' Zahlungen')+'</span>']}]);
  /* 5/6 Bank */
  var R=null,H=null,BA=[],BO=[];
  function vor(b){try{if(!R){R=zahlRechnungen();H=ktrHandListe(S,true)}var v=ktrVorschlag(b,R,H);if(!v)return '';var nr=v.hand?v.hand.nr:v.x.nr,wer=v.hand?v.hand.wer:ktrWer(v.x.a);
    return '<button type="button" class="btn sm primary" data-act="ktr-zu" data-id="'+esc(b.id)+'">Zuordnen: <span class="notr">'+esc(nr+' · '+wer)+'</span></button>'}catch(e){return ''}}
  function hak(id,key){return '<button type="button" class="btn sm" data-act="ktr-ok" data-id="'+esc(id||'')+'" data-key="'+esc(key||'')+'">Abhaken</button>'}
  S.abw.forEach(function(x){var b=x.b,a=x.a;
    BA.push({id:a.id,act:'open-rech',titel:(b.nr||ktrReNr(a))+' · '+ktrWer(a),c:b.c,
      info:['<span class="notr">'+esc(fmtDate(b.d))+'</span>'].concat(x.art==='doppelt'?['<span>Zweite Zahlung auf dieselbe Rechnung, bitte prüfen</span>']:x.art==='storno'?['<span>Zahlung auf eine stornierte Rechnung, bitte prüfen</span>']:['<span>verlangt CHF '+chf(b.soll)+'</span>','<span>überwiesen CHF '+chf(b.c)+'</span>']),
      knopf:vor(b)+hak(b.id,'')})});
  grp('bankabw','Bank: Betrag passt nicht zur Rechnung','Überwiesen wurde ein anderer Betrag als verlangt, oder es wurde zweimal bezahlt.',BA);
  S.ohne.forEach(function(x){var b=x.b;
    BO.push({id:'',act:'ktr-nix',titel:fmtDate(b.d)+(b.t?' · '+b.t:''),c:b.c,info:b.r?['<span><span>Referenz</span> <span class="notr">'+esc(b.r)+'</span></span>']:['<span>Keine Rechnung gefunden</span>'],knopf:vor(b)+hak(b.id,'')})});
  grp('bankohne','Bank: Geld ohne Rechnung','Eingegangen, aber keiner Rechnung zugeordnet.',BO);
  /* 7 von Hand bezahlt, im Kontoauszug nicht gefunden */
  var HA=ktrHandListe(S,false).map(function(x){return {id:x.id,act:'open-rech',titel:x.nr+' · '+x.wer,c:x.c,info:['<span><span>Bezahlt am</span> <span class="notr">'+esc(fmtDate(x.d))+'</span></span>'],knopf:hak('','hand:'+x.id)}});
  grp('hand','Als bezahlt markiert, im Kontoauszug nicht gefunden','Der Kontoauszug dieser Tage ist eingelesen, die Zahlung steht nicht darin. Bar oder mit Karte bezahlt? Dann abhaken.',HA);
  /* 8 Beträge als Text */
  var TX=[];try{if(typeof geldTextFelder==='function')auftraege().forEach(function(a){if(a.probe)return;var L=geldTextFelder(a);if(!L.length)return;
    TX.push({id:a.id,act:'open-rech',titel:ktrReNr(a)+' · '+ktrWer(a),c:0,info:['<span><span>Eingetragen ist</span> <span class="notr">«'+esc(String(L[0].o[L[0].f]))+'»</span></span>']})})}catch(e){}
  grp('text','Beträge, die die App nicht lesen kann','Ein Betrag steht als Text in den Daten und zählt darum nicht richtig. Bitte öffnen und den Betrag neu eintragen.',TX);
  /* Die Gruppe mit dem grössten Betrag steht zuoberst (bei gleichem Betrag in der festen Reihenfolge) */
  G.sort(function(x,y){return ((y.c||0)-(x.c||0))||(x.i-y.i)});
  var n=0,c=0;G.forEach(function(g){n+=g.n;c=r2(c+g.c)});
  return {n:n,c:c,G:G}}
function ktrFunde(){var v=ktrVer();if(KTR.c&&KTR.c.v===v&&Date.now()-KTR.c.t<20000)return KTR.c.F;var F=ktrFundeRoh();KTR.c={v:v,t:Date.now(),F:F};return F}
ktrFunde=inSicht(ktrFunde);var ktrZahlen=inSicht(ktrZahlenRoh),ktrJahr=inSicht(ktrJahrRoh);ktrJahre=inSicht(ktrJahre);
if(typeof sichtSeite==='function'){var sichtSeiteV241=sichtSeite;sichtSeite=function(){try{if(typeof S==='object'&&S&&S.admSub==='kontrolle')return true}catch(e){}return sichtSeiteV241.apply(this,arguments)}}

/* ---------- 4. Die Seite ---------- */
(function(){try{var s=document.createElement('style');s.id='v241Css';s.textContent=
  '.ktrtop{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;justify-content:space-between;margin:0 0 6px}.ktrtop h2{margin:0}'+
  '.ktrstand{font-size:13px;color:var(--ink-3);font-variant-numeric:tabular-nums}'+
  '.ktrgut{display:flex;gap:10px;align-items:center;padding:14px;border-radius:12px;background:var(--ok-soft);color:var(--ok);font-weight:600}.ktrgut svg{width:22px;height:22px;flex:none}'+
  'details.ktrg>summary{box-shadow:inset 3px 0 0 var(--warn)}details.ktrg>summary b{display:block}'+
  'details.ktrg>summary .kn{flex:none;text-align:end;font-weight:600;color:var(--warn);font-variant-numeric:tabular-nums;white-space:nowrap}'+
  '@media (max-width:520px){details.ktrg>summary{flex-wrap:wrap}details.ktrg>summary>.faltt{flex-basis:calc(100% - 60px);order:1}details.ktrg>summary>.faltp{order:2}details.ktrg>summary .kn{order:3;flex-basis:100%;text-align:start;margin-top:-4px}}'+
  '.ktrr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 12px;width:100%;padding:10px 14px;border:0;border-top:1px solid var(--line);background:transparent;color:var(--ink);font:inherit;text-align:start;cursor:pointer}'+
  '.ktrl>.ktrr:first-child{border-top:0}.ktrr[data-act="ktr-nix"]{cursor:default}'+
  '.ktrr .k1{font-weight:600;overflow-wrap:anywhere}.ktrr .k2{grid-column:1;color:var(--ink-2);font-size:13.5px}.ktrr .k2>span+span::before{content:"\\00a0· "}'+
  '.ktrr .kc{grid-column:2;grid-row:1/3;align-self:center;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}'+
  '.ktra{display:flex;flex-wrap:wrap;gap:8px;padding:0 14px 10px}'+
  '.ktrtab{width:100%;border-collapse:collapse;font-size:14.5px;font-variant-numeric:tabular-nums}.ktrtab th,.ktrtab td{padding:6px 8px 6px 0;border-bottom:1px solid var(--line);text-align:end;white-space:nowrap}'+
  '.ktrtab th{font-weight:500;color:var(--ink-2);font-size:13px}.ktrtab th:first-child,.ktrtab td:first-child{text-align:start}.ktrtab tr.sum td{font-weight:600;border-bottom:0}'+
  '.ktrtab td.w{color:var(--warn)}';document.head.appendChild(s)}catch(e){}})();
function ktrUhr(){var d=new Date();return pad2(d.getHours())+':'+pad2(d.getMinutes())+':'+pad2(d.getSeconds())}
function ktrZeileHTML(x){
  var h='<button type="button" class="ktrr" data-act="'+esc(x.act||'ktr-nix')+'" data-id="'+esc(x.id||'')+'"><span class="k1 notr">'+esc(x.titel||'')+'</span><b class="kc">'+(x.c>0?'CHF '+chf(x.c):'–')+'</b><span class="k2">'+(x.info||[]).join('')+'</span></button>';
  if(x.knopf)h+='<div class="ktra">'+x.knopf+'</div>';return h}
function ktrGruppeHTML(g){var auf=KTR.auf[g.k];if(auf==null)auf=g.items.length<=8;
  return '<details class="ktrg" data-k="'+g.k+'"'+(auf?' open':'')+'><summary><span class="faltt"><b>'+g.t+'</b><small>'+g.hint+'</small></span><span class="kn"><span class="notr">'+g.n+(g.c>0?' · ':'')+'</span>'+(g.c>0?'CHF '+chf(g.c):'')+'</span></summary><div class="ktrl">'+
    g.items.slice(0,80).map(ktrZeileHTML).join('')+(g.items.length>80?'<div class="emptyline" style="padding:8px 14px">+'+(g.items.length-80)+' weitere</div>':'')+'</div></details>'}
/* Säulen je Quartal: bezahlt, offen, überfällig. Gleiche Bauart wie die Grafik der Auswertung. */
function ktrChartHTML(D){var eng=Math.min(innerWidth,screen.width||9999)<620,W=eng?380:640,H=eng?220:240,L=eng?42:50,R=eng?4:8,T=20,B=26,pw=W-L-R,ph=H-T-B,band=pw/4,bw=Math.min(64,band*0.5),i,c;
  var ser=[{n:'Bezahlt',c:'var(--s3)',k:'bez'},{n:offWort(),c:'var(--s1)',k:'on'},{n:'Überfällig',c:'var(--s2)',k:'ueber'}],mx=0;
  D.q.forEach(function(q){q.on=Math.max(0,r2(q.offen-q.ueber));mx=Math.max(mx,q.bez+q.on+q.ueber)});mx=awNice(mx||1);
  var s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc('Quartale '+D.jahr)+'">';
  for(i=0;i<=4;i++){var v=mx*i/4,y=T+ph-ph*i/4;s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'" class="'+(i?'awgrid':'awbase')+'"/><text x="'+(L-6)+'" y="'+(y+4)+'" text-anchor="end" class="awax">'+esc(awTick(v,'umsatz'))+'</text>'}
  for(c=0;c<4;c++){var q=D.q[c],x=L+band*c+(band-bw)/2,acc=0,tot=q.bez+q.on+q.ueber,vals=ser.map(function(sr){return q[sr.k]}),top=-1,first=-1;
    vals.forEach(function(val,si){if(val>0){if(first<0)first=si;top=si}});
    vals.forEach(function(val,si){if(!(val>0))return;var h=val/mx*ph,y0=T+ph-(acc+val)/mx*ph,yt=y0+(si===top?0:1),yb=y0+h-(si===first?0:1),hh=Math.max(1,yb-yt);acc+=val;
      s+=si===top?'<path d="'+awTop(x,yt,bw,hh,4)+'" style="fill:'+ser[si].c+'"/>':'<rect x="'+x+'" y="'+yt+'" width="'+bw+'" height="'+hh+'" style="fill:'+ser[si].c+'"/>'});
    if(tot>0)s+='<text x="'+(L+band*c+band/2)+'" y="'+(T+ph-tot/mx*ph-5)+'" text-anchor="middle" class="awval">'+esc(awTick(tot,'umsatz'))+'</text>';
    s+='<text x="'+(L+band*c+band/2)+'" y="'+(H-8)+'" text-anchor="middle" class="awax notr">Q'+(c+1)+'</text>';
    var tip={t:'Q'+(c+1)+' '+D.jahr,rows:[],tot:'CHF '+chf(tot)};ser.forEach(function(sr,si){if(vals[si]>0)tip.rows.push([sr.n,'CHF '+chf(vals[si]),sr.c])});
    s+='<rect class="awhit" x="'+(L+band*c)+'" y="'+T+'" width="'+band+'" height="'+ph+'" tabindex="0" data-tip="'+esc(JSON.stringify(tip))+'" aria-label="'+esc(tip.t+': '+tip.tot)+'"/>'}
  s+='</svg>';
  return '<div class="awchart"><div class="awtip" hidden></div>'+s+'</div><div class="awleg">'+ser.map(function(sr){return '<span><i style="background:'+sr.c+'"></i>'+sr.n+'</span>'}).join('')+'</div>'}
/* Welches Jahr zeigt die Seite zuerst? Das laufende. Ist es noch leer (erste Tage im Januar), das letzte Jahr davor mit Rechnungen:
   Sonst stünde der Inhaber am 2. Januar vor einer leeren Grafik, gerade wenn er das letzte Quartal ansehen will. */
function ktrJahrStart(Y){var jetzt=new Date().getFullYear(),hat=function(y){try{var j=ktrJahr(y).j;return !!(j.n>0||j.ver||j.ein)}catch(e){return false}};
  if(hat(jetzt))return jetzt;for(var i=0;i<Y.length;i++)if(Y[i]<jetzt&&hat(Y[i]))return Y[i];return jetzt}
function ktrQuartalHTML(){var Y=ktrJahre(),jahr=KTR.jahr&&Y.indexOf(KTR.jahr)>=0?KTR.jahr:ktrJahrStart(Y),D=ktrJahr(jahr),i=Y.indexOf(jahr),j=D.j;KTR.jahr=jahr;
  function z(q,lab,cls){return '<tr'+(cls?' class="'+cls+'"':'')+'><td'+(cls?'':' class="notr"')+'>'+lab+'</td><td>'+chf(q.ver)+'</td><td>'+chf(q.ein)+'</td><td>'+chf(q.offen)+'</td><td'+(q.ueber>0?' class="w"':'')+'>'+chf(q.ueber)+'</td><td>'+q.n+'</td></tr>'}
  var h='<div class="card viz-root" style="grid-column:1/-1"><h2>Quartale</h2>'+
    '<p class="hint" style="margin:0 0 12px">Was je Quartal verrechnet wurde, was davon bezahlt ist und was noch aussteht.'+qh('Verrechnet: Rechnungen am Tag des Versands, Teilrechnungen an ihrem Datum, Anzahlungen am Tag des Eingangs. Eingegangen: jede Zahlung am Tag, an dem sie kam. Offen und überfällig: Stand heute, bei der Rechnung, zu der es gehört.')+'</p>'+
    '<div class="awbar"><div class="awnav"><button type="button" class="btn sm" data-act="ktr-jahr" data-d="1" aria-label="Zurück"'+(i<Y.length-1?'':' disabled')+'>‹</button><b class="notr">'+jahr+'</b><button type="button" class="btn sm" data-act="ktr-jahr" data-d="-1" aria-label="Weiter"'+(i>0?'':' disabled')+'>›</button></div>'+
    '<button type="button" class="btn" data-act="ktr-pdf">'+I.pdf+'Quartalsübersicht als PDF</button></div>';
  if(!(j.ver>0||j.ein>0))return h+'<div class="emptyline">In diesem Jahr ist noch nichts verrechnet.</div></div>';
  h+=ktrChartHTML(D)+'<div style="overflow-x:auto;margin-top:12px"><table class="ktrtab"><thead><tr><th>Quartal</th><th>Verrechnet</th><th>Eingegangen</th><th>'+offWort()+'</th><th>Davon überfällig</th><th>Rechnungen</th></tr></thead><tbody>'+
    D.q.map(function(q,k){return z(q,'Q'+(k+1))}).join('')+z(j,'Jahr gesamt','sum')+'</tbody></table></div>';
  var Z=[];
  if(D.alt.offen>0)Z.push('<div><span>Offen aus früheren Jahren</span><b>CHF '+chf(D.alt.offen)+'</b></div>');
  if(D.tage!=null)Z.push('<div><span>Zahlungsdauer im Schnitt</span><b>'+(D.tage===1?D.tage+' Tag':D.tage+' Tage')+'</b></div>');
  if(D.gw>0)Z.push('<div><span>Goodwill aus Rundung</span><b>CHF '+chf(D.gw)+'</b></div>');
  if(D.steuer&&(D.steuer.mwst||Object.keys(D.steuer.saetze).length))Z.push('<div><span>MWST laut Abrechnung</span><b>CHF '+chf(D.steuer.mwst)+'</b></div>');
  if(Z.length)h+='<div class="kzgrid" style="margin:14px 0 0">'+Z.join('')+'</div>';
  if(D.steuer&&D.steuer.teil&&(D.steuer.mwst||Object.keys(D.steuer.saetze).length))h+=ktrTeilHinweis('8px 0 0');
  return h+'</div>'}
function kontrolleHTML(){var h='';KTR.gez=ktrVer();
  try{var fm=faltMerk();['Laufende Zahlen','Quartale'].forEach(function(t){var k='admin.kontrolle|'+t;if(!(k in fm))fm[k]=1})}catch(e){}
  try{if(sichtNoetig())h+=sichtSchalterHTML()}catch(e){}
  var F=ktrFunde(),Z=ktrZahlen();
  h+='<div class="card" id="ktrCard" style="grid-column:1/-1"><div class="ktrtop"><h2>Was nicht stimmt'+(F.n?' <span class="cnt">'+F.n+'</span>':'')+'</h2><span class="ktrstand"><span>Stand</span> <span class="notr">'+ktrUhr()+'</span></span></div>'+
    '<p class="hint" style="margin:0 0 12px">Hier steht nur, was deine Aufmerksamkeit braucht, der grösste Betrag zuoberst. Antippen führt direkt zur Stelle.'+qh('Die Seite rechnet bei jeder Änderung neu, auch wenn jemand an einem anderen Gerät etwas einträgt. Sie sieht, was in der App steht. Das Bankkonto kennt sie, sobald ein Kontoauszug eingelesen ist.')+'</p>'+
    (F.n?F.G.map(ktrGruppeHTML).join(''):'<div class="ktrgut">'+I.check+'<span>Alles in Ordnung. Nichts braucht gerade deine Aufmerksamkeit.</span></div>')+'</div>';
  var vj=Z.vor.netto>0?Math.round((Z.jahr.netto/Z.vor.netto-1)*100):null;
  h+='<div class="card" style="grid-column:1/-1"><h2>Laufende Zahlen</h2><p class="hint" style="margin:0 0 12px">Stand heute. Umsatz netto ist ohne MWST, eingegangen ist der bezahlte Betrag mit MWST.</p>'+
    '<div class="kzgrid" style="margin:0 0 14px"><div><span>Heute offen</span><b>CHF '+chf(Z.offen)+'</b></div><div'+(Z.ueber>0?' class="red"':'')+'><span>Davon überfällig</span><b>CHF '+chf(Z.ueber)+'</b></div>'+
    (Z.mwstAn?'<div><span>MWST dieses Quartal</span><b>CHF '+chf(Z.mwstQ)+'</b></div>':'')+
    (vj!=null?'<div><span>Umsatz gegenüber Vorjahr</span><b class="notr">'+(vj>0?'+':'')+vj+' %</b></div>':'')+'</div>'+
    (Z.mwstTeil?ktrTeilHinweis('-6px 0 14px'):'')+
    '<div style="overflow-x:auto"><table class="ktrtab"><thead><tr><th></th><th>Dieser Monat</th><th>Dieses Quartal</th><th>Dieses Jahr</th><th>Vorjahr bis heute</th></tr></thead><tbody>'+
    '<tr><td>Umsatz netto</td><td>'+chf(Z.monat.netto)+'</td><td>'+chf(Z.quartal.netto)+'</td><td>'+chf(Z.jahr.netto)+'</td><td>'+chf(Z.vor.netto)+'</td></tr>'+
    '<tr><td>Verrechnet mit MWST</td><td>'+chf(Z.monat.ver)+'</td><td>'+chf(Z.quartal.ver)+'</td><td>'+chf(Z.jahr.ver)+'</td><td>'+chf(Z.vor.ver)+'</td></tr>'+
    '<tr class="sum"><td>Eingegangen</td><td>'+chf(Z.monat.ein)+'</td><td>'+chf(Z.quartal.ein)+'</td><td>'+chf(Z.jahr.ein)+'</td><td>'+chf(Z.vor.ein)+'</td></tr></tbody></table></div></div>';
  return h+ktrQuartalHTML()}
/* Kachel zuoberst im Admin und eine Zeile unter «Im Büro erledigen» */
if(typeof ADM_TOP!=='undefined'&&ADM_TOP.indexOf('kontrolle')<0)ADM_TOP.unshift('kontrolle');
if(typeof admTilesHTML==='function'){var admTilesHTMLV241=admTilesHTML;admTilesHTML=function(head,T){
  try{if(isAdmin()&&Array.isArray(T)&&!T.some(function(x){return x.id==='kontrolle'})){var auf=S.admSub==='kontrolle',F=auf?null:ktrFunde();
    T=[{id:'kontrolle',t:'Kontrolle',ic:'shield',html:auf?kontrolleHTML():'',n:F?F.n:0,s:'Was nicht stimmt, laufende Zahlen, Quartale'}].concat(T)}}catch(e){console.warn('Kontrolle',e)}
  return admTilesHTMLV241.call(this,head,T)}}
if(typeof dashHTML==='function'){var dashHTMLV241=dashHTML;dashHTML=function(){var h=dashHTMLV241.apply(this,arguments);
  try{if(isAdmin()){var F=ktrFunde(),i=h.indexOf('<div class="todos">');
    if(i>=0)h=h.slice(0,i+19)+'<button class="todo'+(F.n?' red':'')+'" data-act="ktr-auf"><b>'+F.n+'</b><span>Kontrolle<small>'+(F.n?'Was nicht stimmt':'Alles in Ordnung')+'</small></span>'+I.chevR+'</button>'+h.slice(i+19)}}catch(e){console.warn('Kontrolle',e)}
  return h}}
document.addEventListener('toggle',function(ev){var t=ev.target;if(t&&t.classList&&t.classList.contains('ktrg'))KTR.auf[t.getAttribute('data-k')]=t.open},true);
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled)return;var act=b.dataset.act;if(act.slice(0,4)!=='ktr-')return;
  if(!Auth.unlocked||!isAdmin())return;
  if(act==='ktr-auf'){navTo('admin',{admSub:'kontrolle'});return}
  if(act==='ktr-zahl'){S.admSub='rechnungswesen';S.admDir='rw';render();scrollTopAll();return}
  if(act==='ktr-jahr'){var Y=ktrJahre(),i=Y.indexOf(KTR.jahr)+(+b.dataset.d||0);if(Y[i]){KTR.jahr=Y[i];stay()}return}
  if(act==='ktr-zu'){ktrBankZuordnen(b.dataset.id);return}
  if(act==='ktr-ok'){var id=b.dataset.id,key=b.dataset.key;
    confirmDialog('Abhaken?',esc(key&&landCH()?'Zum Beispiel bar, mit Karte oder TWINT bezahlt. Der Punkt verschwindet aus der Liste.':'Der Eintrag ist geklärt und verschwindet aus der Liste.'),'Abhaken',function(){
      if(key)ktrOkSetzen(key,'');else{var r=rec(id);if(r&&r.kind==='bankrest'){r.ok={at:Date.now(),by:userName()};touch(r,{now:true})}}
      audit('Kontrolle: Punkt abgehakt');closeDialog();stay()});return}
  if(act==='ktr-pdf'){ktrPdfDialog();return}
  if(act==='ktr-pdf-ok'){ktrPdfLos();return}
});
/* Live: Solange die Seite offen ist, schaut sie alle paar Sekunden, ob sich etwas geändert hat, und baut sich dann neu auf. */
setInterval(function(){try{if(document.hidden||!Auth.unlocked||typeof S!=='object'||!S||S.view!=='home'||S.tab!=='admin'||S.admSub!=='kontrolle')return;
  if(document.getElementById('scrim'))return;var ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return;
  if(ktrVer()!==KTR.gez)stay()}catch(e){}},4000);

