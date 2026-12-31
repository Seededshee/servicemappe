/* ⟪Baustein mwst233⟫ */
/* ===== 2.33: MWST-Abrechnung als Datei fürs Portal der Steuerverwaltung (eCH-0217, Schweiz) =====
   Bisher zeigte die App Zahlen, die man im ePortal der ESTV von Hand abtippt. Jetzt füllt sie die ganze Abrechnung aus (Ziffern 200 bis 910),
   man prüft und ergänzt, speichert die Datei und lädt sie im Portal hoch. Eingereicht wird dort, nie von der App.

   Dabei zählt jede Rechnung genau dann, wenn das Gesetz es verlangt (Art. 40 MWSTG). Grundlage sind Ereignisse je Auftrag, siehe mwdAuftrag:
   - vereinbart: Rechnung am Tag des Versands, Teilrechnung an ihrem Datum, Anzahlung am Tag des Eingangs, die Schlussrechnung nur noch der Rest;
   - vereinnahmt: jede Zahlung am Tag des Eingangs;
   - Storno: Die alte Rechnung bleibt in ihrer Periode (die ist vielleicht schon abgerechnet), das Storno zählt an seinem Datum als Abzug.
   Anzahlungen und Teilzahlungen zählen ab MWD_TEIL einzeln. Davor kamen sie erst mit der Rechnung dazu; was schon da ist, kommt mit der Rechnung,
   so geht beim Wechsel nichts verloren und nichts zählt doppelt. Entwürfe und Beispieldaten zählen nicht. */
var MWD_TEIL='2027-01-01',MWD={},MWD_C=new Map();
KINDS.mwstabr=1;ADMIN_SET.push('mwstDatei');

/* ---------- Was zählt wann? ---------- */
/* Rechnung nach Sätzen, in Rappen: s={Satz:{n:netto,v:Steuer}}, zusammen genau das Total (mit der Rundung auf 5 Rappen) */
function mwdTeile(a,re){
  var R=re&&Array.isArray(re.positionen)&&re.positionen.length?re:(a.art==='verkauf'&&re===a.rechnung?{positionen:vkZeilen(a),rabatt:vkV(a).rabatt||0}:null);if(!R||!R.positionen||!R.positionen.length)return null;
  var nur=function(kat){var x={};for(var k in R)x[k]=R[k];x.positionen=R.positionen.filter(function(p){return posKat(p)===kat});return x.positionen.length?totals(x):null};
  var d=nur('d'),p=nur('p'),t=totals(R),split=!!(d&&p&&mahnSplit(a,R)),T=split?bc(d.total)+bc(p.total):bc(t.total),G=split?mwGruppen(d).concat(mwGruppen(p)):mwGruppen(t),s={},su=0,gr=null;
  G.forEach(function(g){var r=String(+g.rate),x=s[r]=s[r]||{n:0,v:0};x.n+=bc(g.excl);x.v+=bc(g.vat);su+=bc(g.excl)+bc(g.vat);if(gr===null||x.n>s[gr].n)gr=r});
  if(gr!==null)s[gr].n+=T-su;return {T:T,s:s}}
/* Zahlungen eines Auftrags, gleiche Quellen wie die Vorschläge der Buchhaltung (buAuftrag) */
function mwdZahlungen(a){var re=a.rechnung,v=a.art==='verkauf'?a.verkauf:null,Z=[],su=function(){return Z.reduce(function(s,z){return s+z.c},0)};
  if(v)(v.zahlungen||[]).forEach(function(z){Z.push({d:z.datum,c:bc(z.chf)})});
  else if(a.vz&&(a.vz.zahlungen||[]).length)a.vz.zahlungen.forEach(function(z){Z.push({d:z.datum,c:bc(z.chf)})});
  else if(re&&+re.anzahlung>0)Z.push({d:re.anzahlungAm||reDatumISO(re)||isoOf(a.createdAt),c:bc(re.anzahlung)});
  if(re)(re.zahlungen||[]).forEach(function(z){Z.push({d:z.dt,c:bc(z.betrag)})});
  (a.rechnungStorniert||[]).forEach(function(s){var q=s.snap;if(!q||!reBezahlt(q))return;var t=mwdTeile(a,q),c=t?t.T-su():0;if(c>0)Z.push({d:q.bezahltAm||isoOf(q.bezahltAt),c:c})});
  var T=re&&mwdTeile(a,re),tb=(re&&re.teilBezahlt)||{};
  if(T&&!Z.length&&(tb.d||tb.p)){var nur=function(kat){var x={};for(var k in re)x[k]=re[k];x.positionen=re.positionen.filter(function(p){return posKat(p)===kat});return x.positionen.length?bc(totals(x).total):0};['d','p'].forEach(function(k){if(tb[k])Z.push({d:String(tb[k]).slice(0,10),c:nur(k)})})}
  if(T&&reBezahlt(re)&&T.T-su()>0)Z.push({d:re.bezahltAm||isoOf(re.bezahltAt),c:T.T-su()});
  return Z.filter(function(z){return z.c&&/^\d{4}-\d\d-\d\d$/.test(z.d||'')})}
/* Betrag nach dem Verhältnis einer Rechnung auf die Sätze verteilen */
function mwdAnteil(c,T){var o={},rest=c,ks;if(!T||!T.T){var r=mwRate(),n=Math.round(c*100/(100+r));o[String(r)]={n:n,v:c-n};return o}
  ks=Object.keys(T.s).sort(function(x,y){return (T.s[x].n+T.s[x].v)-(T.s[y].n+T.s[y].v)});
  ks.forEach(function(k,i){var b=T.s[k].n+T.s[k].v,x=i===ks.length-1?rest:Math.round(c*b/T.T),n=b?Math.round(x*T.s[k].n/b):x;rest-=x;o[k]={n:n,v:x-n}});return o}
/* Alle Ereignisse eines Auftrags: {d:Datum, t:Art, nr, s:{Satz:{n,v}}} */
function mwdAuftrag(a,meth){
  if(a.probe||a.inGesamt)return [];var ist=meth==='vereinnahmt',re=a.rechnung,v=a.art==='verkauf',St=a.rechnungStorniert||[],TR=re?teilrechnungen(a):[];
  if(!re&&!St.length&&!(a.vz&&(a.vz.zahlungen||[]).length)&&!v)return [];
  var bez=reBezahlt(re),raus=reVersandt(re)>0,Z=mwdZahlungen(a);if(!Z.length&&!bez&&!raus&&!TR.length&&!St.length&&!(v&&a.status==='abgeschlossen'))return [];
  var V=[];   /* Fassungen der Rechnung: von (gilt ab), bis (storniert am), bz (bezahlt am) */
  St.forEach(function(s){var q=s.snap;if(!q||!(reVersandt(q)>0||reBezahlt(q)))return;var T=mwdTeile(a,q);if(T&&T.T)V.push({T:T,nr:s.nr||'',von:reZaehlDatum(q,'vereinbart')||reDatumISO(q),bis:isoOf(s.at),bz:reBezahlt(q)?q.bezahltAm||isoOf(q.bezahltAt):''})});
  var T=re?mwdTeile(a,re):null,summe=Z.reduce(function(s,z){return s+z.c},0),letzte=Z.reduce(function(m,z){return z.d>m?z.d:m},'');
  if(T&&T.T&&(raus||bez||(v&&(summe>=T.T||a.status==='abgeschlossen'))))V.push({T:T,nr:re.nr||a.nr||'',von:raus||bez?reZaehlDatum(re,'vereinbart'):letzte||reDatumISO(re)||isoOf(a.createdAt),bis:'',bz:bez?re.bezahltAm||isoOf(re.bezahltAt):(v&&summe>=T.T?letzte:'')});
  V.forEach(function(x){if(x.bis&&x.von>x.bis)x.von=x.bis});
  var tr=TR.map(function(x){return {d:x.datum||isoOf(x.at),c:bc(x.betrag)}}).filter(function(x){return x.c&&x.d}),D={},basis=T&&T.T?T:(V.length?V[V.length-1].T:null),war={},out=[];
  Z.concat(tr).forEach(function(x){if(x.d)D[x.d]=1});V.forEach(function(x){if(x.von)D[x.von]=1;if(x.bis)D[x.bis]=1;if(x.bz)D[x.bz]=1});
  Object.keys(D).sort().forEach(function(d){
    var neu=V.filter(function(x){return x.von&&x.von<=d&&!(x.bis&&x.bis<=d)}).pop(),teil=function(L){return L.reduce(function(s,x){return s+(x.d<=d&&x.d>=MWD_TEIL?x.c:0)},0)},soll,bezahlt=teil(Z),c;
    if(ist){if(neu&&neu.bz&&neu.bz<=d)soll=neu.T.s;else{c=neu?Math.min(bezahlt,neu.T.T):bezahlt;soll=c?mwdAnteil(c,neu?neu.T:basis):{}}}
    else if(neu)soll=neu.T.s;else{c=Math.max(bezahlt,teil(tr));soll=c?mwdAnteil(c,basis):{}}
    var e={},hat=false,plus=0;Object.keys(Object.assign({},war,soll)).forEach(function(k){var x=soll[k]||{n:0,v:0},w=war[k]||{n:0,v:0},n=x.n-w.n,m=x.v-w.v;if(n||m){e[k]={n:n,v:m};hat=true;plus+=n+m}});if(!hat)return;war=soll;
    var beg=V.filter(function(x){return x.von===d}).pop(),end=V.filter(function(x){return x.bis===d}).pop(),rg=ist?neu&&neu.bz===d:!!beg;
    out.push({d:d,aid:a.id,nr:(beg||neu||end||{}).nr||(re&&re.nr)||a.nr||'',t:end&&(!beg||plus<0)?'Storno':rg?(ist?'Zahlung':v?'Verkauf':'Rechnung'):!ist&&tr.some(function(x){return x.d===d})?'Teilrechnung':neu?'Zahlung':'Anzahlung',s:e})});
  return out}
function mwdEreignisse(meth){meth=meth||steuerMethode();var L=[],r=mwRate();
  recs('auftrag').forEach(function(a){var k=a.id+'|'+meth,re=a.rechnung||{},u=[a.updatedAt,a.dataChangedAt,r,a.status,re.versandt,re.bezahltAt,(re.zahlungen||[]).length,(a.rechnungStorniert||[]).length].join('|'),c=MWD_C.get(k);if(!c||c.u!==u||a.art==='verkauf'){try{c={u:u,L:mwdAuftrag(a,meth)}}catch(e){console.warn('MWST',a.nr,e);c={u:u,L:[]}}MWD_C.set(k,c)}c.L.forEach(function(e){L.push(e)})});
  return L.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:0})}

/* ---------- Seite «Steuern und MWST»: gleiche Grundlage ---------- */
/* Beispieldaten zeigen, solange es noch keine echten Rechnungen gibt */
function mwdLeer(){return !recs('auftrag').some(function(a){return !a.probe&&(a.rechnung||(a.rechnungStorniert||[]).length)})}
var steuerDatenV233=steuerDaten;
steuerDaten=function(jahr,meth){meth=meth||steuerMethode();if(mwdLeer())return steuerDatenV233.apply(this,arguments);
  var N=function(){return {total:0,netto:0,mwst:0,n:0,a:{}}},o={jahr:jahr,meth:meth,q:[N(),N(),N(),N()],monat:[],saetze:{},offen:{total:0,netto:0,mwst:0,n:0},entwurf:0},J=N(),i;for(i=0;i<12;i++)o.monat.push(N());
  mwdEreignisse(meth).forEach(function(e){if(+e.d.slice(0,4)!==jahr)return;var m=+e.d.slice(5,7)-1,n=0,v=0;Object.keys(e.s).forEach(function(k){n+=e.s[k].n;v+=e.s[k].v;var rk=rateTxt(+k);o.saetze[rk]=o.saetze[rk]||{netto:0,mwst:0};o.saetze[rk].netto+=e.s[k].n/gT();o.saetze[rk].mwst+=e.s[k].v/gT()});
    [J,o.q[quartal(m)-1],o.monat[m]].forEach(function(x){x.total+=(n+v)/gT();x.netto+=n/gT();x.mwst+=v/gT();x.a[e.aid]=1})});
  recs('auftrag').forEach(function(a){var re=a.rechnung,st;if(a.probe||a.inGesamt||!re||reBezahlt(re))return;st=reSteuer(re);if(!st)return;if(!reVersandt(re)){if(a.art!=='verkauf'&&re.nr&&nrDraussen(a)&&st.total)o.entwurf++;return}
    if(meth==='vereinbart'){o.offen.total+=st.total;o.offen.netto+=st.netto;o.offen.mwst+=st.mwst;o.offen.n++}});
  [J].concat(o.q,o.monat,[o.offen]).forEach(function(x){x.total=r2(x.total);x.netto=r2(x.netto);x.mwst=r2(x.mwst);if(x.a){x.n=Object.keys(x.a).length;delete x.a}});
  Object.keys(o.saetze).forEach(function(k){var x=o.saetze[k];x.netto=r2(x.netto);x.mwst=r2(x.mwst);if(!x.netto&&!x.mwst)delete o.saetze[k]});
  ['total','netto','mwst','n'].forEach(function(k){o[k]=J[k]});return o};
var steuerJahreV233=steuerJahre;
steuerJahre=function(){var ys={};steuerJahreV233.apply(this,arguments).forEach(function(y){ys[y]=1});['vereinbart','vereinnahmt'].forEach(function(m){mwdEreignisse(m).forEach(function(e){ys[+e.d.slice(0,4)]=1})});return Object.keys(ys).map(Number).sort(function(x,y){return y-x})};
var reZeilenAOAV233=reZeilenAOA;
reZeilenAOA=function(jahr,meth,money){if(mwdLeer())return reZeilenAOAV233.apply(this,arguments);var M=money?exMoney:function(x){return x},rows=[reZeilenAOAV233.call(this,-1,meth,money)[0]];
  mwdEreignisse(meth).forEach(function(e){if(+e.d.slice(0,4)!==jahr)return;var a=rec(e.aid),re=(a&&a.rechnung)||{},k=a&&kundeOf(a),n=0,v=0,ks=Object.keys(e.s);ks.forEach(function(x){n+=e.s[x].n;v+=e.s[x].v});
    rows.push([e.nr,(a&&a.nr)||'',kName(k),(k&&k.kundenNr)||'',exDate(reDatumISO(re)),reBezahlt(re)?exDate(re.bezahltAm||isoOf(re.bezahltAt)):'',exDate(e.d),M((n+v)/gT()),M(n/gT()),M(v/gT()),ks.length===1?+ks[0]:ks.sort(function(x,y){return y-x}).map(function(x){return rateTxt(+x)}).join(' / '),
      e.t==='Rechnung'||(e.t==='Zahlung'&&reBezahlt(re))?reStatusText(re):inS(e.t)])});return rows};

/* ---------- Zeitraum ---------- */
var MWD_TURNUS=[['q','Vierteljährlich'],['h','Halbjährlich'],['m','Monatlich'],['j','Jährlich']];
function mwdDarf(){try{return isAdmin()&&LAND()==='CH'&&CUR()==='CHF'&&!firmaOhneMw()}catch(e){return false}}
function mwdSet(){var s=settings().mwstDatei||{};return {art:s.art==='saldo'?'saldo':'eff',turnus:s.turnus||(s.art==='saldo'?'h':'q'),saldo:Array.isArray(s.saldo)&&s.saldo.length?s.saldo:[{id:'',satz:''}],null0:s.null0||''}}
function mwdMerke(fn){var st=settings(),s=mwdSet();fn(s);st.mwstDatei=s;saveSettings(st);settings()}
function mwdTage(j,m){return new Date(j,m,0).getDate()}
function mwdPer(turnus,datum){var j=+datum.slice(0,4),m=+datum.slice(5,7),n={q:3,h:6,m:1,j:12}[turnus]||3,a=Math.floor((m-1)/n)*n+1,b=a+n-1,z=function(x){return (x<10?'0':'')+x};
  return {von:j+'-'+z(a)+'-01',bis:j+'-'+z(b)+'-'+mwdTage(j,b),k:turnus==='j'?String(j):turnus==='m'?j+'-'+z(a):j+'-'+(turnus==='h'?'H':'Q')+(Math.floor((a-1)/n)+1),t:turnus==='j'?String(j):turnus==='m'?monatLabel(j+'-'+z(a)):(turnus==='h'?uiWort(a===1?'1. Halbjahr':'2. Halbjahr'):'Q'+(Math.floor((a-1)/3)+1))+' '+j,tDe:turnus==='h'?(a===1?'1. Halbjahr ':'2. Halbjahr ')+j:''}}
function mwdPerioden(turnus){var L=[],p=mwdPer(turnus,todayISO()),n={q:9,h:6,m:14,j:4}[turnus]||8;while(n--){L.push(p);p=mwdPer(turnus,buTagPlus(p.von,-1))}return L}
/* Einreichen und zahlen: rund 60 Tage nach dem Ende der Periode; die ESTV nennt den letzten Tag des zweiten Monats (31.5., 31.8., 30.11., 28./29.2.) */
function mwdFrist(p){var d=new Date(+p.bis.slice(0,4),+p.bis.slice(5,7)+2,0);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}

/* ---------- Zahlen der Abrechnung ---------- */
function mwdCh(von){return von>='2024-01-01'?{normal:8.1,red:2.6,beh:3.8,z:['303','313','343','383','323','333']}:{normal:7.7,red:2.5,beh:3.7,z:['302','312','342','382','322','332']}}
/* Vorsteuer: aus gebuchten Belegen (Konten 1170 und 1171, ohne die Umbuchung der Abrechnung) und aus noch nicht gebuchten Belegen */
function mwdVorsteuer(von,bis,meth){var o={m:0,i:0,z:0,n:0,zu:false};
  try{if(bilKeyRec()){if(!BILK.k1)o.zu=true;else buAktiv().forEach(function(r){if(r.datum<von||r.datum>bis||(r.z||[]).some(function(l){return /^220[0-3]$/.test(l.k)}))return;(r.z||[]).forEach(function(l){var c=bc(l.s)-bc(l.h);if(l.k==='1170')o.m+=c;else if(l.k==='1171')o.i+=c})})}}catch(e){console.warn(e)}
  recs('zettel').forEach(function(z){if(z.probe||!z.datum||z.datum<von||z.datum>bis||(z.cur&&z.cur!=='CHF')||(meth==='vereinnahmt'&&z.bez==='offen'))return;var c=0;(z.L||[]).forEach(function(l){if(+l.mw>0)c+=Math.round(bc(l.b)*l.mw/(100+ +l.mw))});if(c){o.z+=c;o.n++}});return o}
function mwdBasis(p,meth){var A={},o={pos:{},neg:{},n:0,ohne:0,liste:[],bruttoPos:0,bruttoNeg:0,null0:0};
  mwdEreignisse(meth).forEach(function(e){if(e.d<p.von||e.d>p.bis)return;o.liste.push(e);var x=A[e.aid]=A[e.aid]||{};Object.keys(e.s).forEach(function(k){x[k]=x[k]||{n:0,v:0};x[k].n+=e.s[k].n;x[k].v+=e.s[k].v})});
  /* innerhalb der Periode je Auftrag zusammengezählt: Was in derselben Periode verrechnet und storniert wurde, erscheint gar nicht */
  Object.keys(A).forEach(function(id){o.n++;Object.keys(A[id]).forEach(function(k){var x=A[id][k];if(+k===0){o.null0+=x.n;return}var z=x.n<0?o.neg:o.pos;z[k]=(z[k]||0)+x.n;if(x.n<0)o.bruttoNeg-=x.n+x.v;else o.bruttoPos+=x.n+x.v})});
  recs('auftrag').forEach(function(a){var re=a.rechnung;if(!a.probe&&!a.inGesamt&&re&&a.art!=='verkauf'&&!reVersandt(re)&&!reBezahlt(re)&&a.status==='abgeschlossen'&&!keineRechnung(a)&&(re.positionen||[]).length)o.ohne++});
  o.altop=0;if(meth==='vereinnahmt')recs('altop').forEach(function(r){(r.zahlungen||[]).forEach(function(z){if(z.dt>=p.von&&z.dt<=p.bis)o.altop+=bc(z.betrag)})});return o}
function mwdZ(v){var s=String(v==null?'':v).replace(/[’'\s\u00a0]/g,'');if(s===''||s==='-')return 0;if(!/^-?[\d.,]*\d[.,]?$/.test(s))return NaN;return bc(zfRein(s))}
/* Alles für einen Zeitraum: gerechnete Werte, darüber die Eingaben von Hand (MWD.hand) */
function mwdRechne(){var s=mwdSet(),p=MWD.p,meth=steuerMethode(),B=mwdBasis(p,meth),C=mwdCh(p.von),V=mwdVorsteuer(p.von,p.bis,meth),W={},H=MWD.hand,F=[],c=function(k,auto){var h=H[k];if(h!==undefined){var z=mwdZ(h);if(z!==z){F.push(k);return 0}return z}return auto||0};
  W.s=s;W.meth=meth;W.B=B;W.C=C;W.V=V;W.p=p;W.fremd=[];
  /* 200 und die Abzüge ergeben 299; der Rest nach den tieferen Sätzen gehört zum Normalsatz. So rechnet eine Zahl von Hand überall richtig weiter */
  var saldo=s.art==='saldo',nk=s.null0||'z230',np=Math.max(B.null0,0),nn=Math.max(-B.null0,0),su=function(o){return Object.keys(o).reduce(function(x,k){return x+o[k]},0)};
  W.z200=c('z200',(saldo?B.bruttoPos:su(B.pos))+np);
  ['z220','z221','z230'].forEach(function(k){W[k]=c(k,nk===k?np:0)});W.z225=c('z225');W.z280=c('z280');W.t280=String(H.t280||'').slice(0,50);W.z235=c('z235',(saldo?B.bruttoNeg:-su(B.neg))+nn);
  W.z289=W.z220+W.z221+W.z225+W.z230+W.z235+W.z280;W.z299=W.z200-W.z289;W.L=[];
  if(saldo){var u1=s.saldo[1]?c('u1'):0;W.L=s.saldo.map(function(x,i){return {k:'u'+i,id:x.id||'',satz:+x.satz||0,u:i?u1:c('u0',W.z299-u1),z:C.z[4+i]||C.z[4]}})}
  else{var tief=[[C.red,C.z[1],'Reduzierter Satz'],[C.beh,C.z[2],'Beherbergung']].map(function(x){var k=String(x[0]);return {k:'r'+k,satz:x[0],z:x[1],t:x[2],u:c('r'+k,(B.pos[k]||0)+(B.neg[k]||0))}});
    W.L=[{k:'r'+C.normal,satz:C.normal,z:C.z[0],t:'Normalsatz',u:c('r'+C.normal,W.z299-tief[0].u-tief[1].u)}].concat(tief);
    Object.keys(B.pos).concat(Object.keys(B.neg)).forEach(function(k){if([C.normal,C.red,C.beh].indexOf(+k)<0&&W.fremd.indexOf(k)<0)W.fremd.push(k)})}
  W.diff=W.z299-W.L.reduce(function(x,l){return x+l.u},0);
  W.bez=c('bez');W.bezSatz=C.normal;var num=W.bez*Math.round(W.bezSatz*100);W.L.forEach(function(l){num+=l.u*Math.round(l.satz*100);l.st=Math.round(l.u*Math.round(l.satz*100)/1e4)});W.z399=mwdRund(num);
  W.z400=saldo?0:c('z400',V.m+V.z);W.z405=saldo?0:c('z405',V.i);W.z410=saldo?0:c('z410');W.z415=c('z415');W.z420=saldo?0:c('z420');
  W.z479=W.z400+W.z405+W.z410-W.z415-W.z420;W.zahl=mwdRund(num-W.z479*1e4);W.z900=c('z900');W.z910=c('z910');W.F=F;return W}
function mwdRund(x){return (x<0?-1:1)*Math.round(Math.abs(x)/1e4)||0}   /* erst ganz am Schluss runden, wie die ESTV */

/* ---------- Datei ---------- */
function mwdUid(){var m=/CHE[^\d]*(\d{3})[^\d]*(\d{3})[^\d]*(\d{3})/i.exec(String(settings().uid||'')),d=m?m[1]+m[2]+m[3]:'';if(!d)return '';
  var g=[5,4,3,2,7,6,5,4],s=0;for(var i=0;i<8;i++)s+=g[i]*+d.charAt(i);s=11-s%11;if(s===11)s=0;return s===+d.charAt(8)?'CHE'+d:''}
function mwdXml(W,art){
  var X=function(s){return String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')},B=function(c){return ((c||0)/100).toFixed(2)},P=function(n){return (+n).toFixed(2)};
  var e=function(n,v){return '<eCH-0217:'+n+'>'+v+'</eCH-0217:'+n+'>'},w=function(n,c){return c?e(n,B(c)):''},v=(/([\d.]+)/.exec(String((typeof APP_VER==='string'&&APP_VER)||(document.querySelector('meta[name="servicemappe-version"]')||{}).content||''))||[])[1]||'1',saldo=W.s.art==='saldo';
  var h='<?xml version="1.0" encoding="UTF-8"?>\n<eCH-0217:VATDeclaration xmlns:eCH-0217="http://www.ech.ch/xmlns/eCH-0217/2" xmlns:eCH-0058="http://www.ech.ch/xmlns/eCH-0058/5" xmlns:eCH-0108="http://www.ech.ch/xmlns/eCH-0108/7">';
  h+=e('generalInformation',e('uid',mwdUid())+e('organisationName',X(firmaName()).slice(0,255))+e('generationTime',new Date().toISOString().replace(/\.\d+Z$/,'Z'))+e('reportingPeriodFrom',W.p.von)+e('reportingPeriodTill',W.p.bis)+e('typeOfSubmission',art||1)+e('formOfReporting',W.meth==='vereinnahmt'?2:1)+
    e('businessReferenceId','DA-'+W.p.k+'-'+Date.now().toString(36).toUpperCase())+e('sendingApplication','<eCH-0058:manufacturer>D.F.R.E.</eCH-0058:manufacturer><eCH-0058:product>Davids APP</eCH-0058:product><eCH-0058:productVersion>'+X(v).slice(0,10)+'</eCH-0058:productVersion>'));
  h+=e('turnoverComputation',e('totalConsideration',B(W.z200))+w('suppliesToForeignCountries',W.z220)+w('suppliesAbroad',W.z221)+w('transferNotificationProcedure',W.z225)+w('suppliesExemptFromTax',W.z230)+w('reductionOfConsideration',W.z235)+
    (W.z280?e('variousDeduction',e('amountVariousDeduction',B(W.z280))+e('descriptionVariousDeduction',X(W.t280).slice(0,50))):''));
  var L=W.L.filter(function(l){return l.u}).map(function(l){return e('suppliesPerTaxRate',(saldo?e('activityID',X(l.id)):'')+e('taxRate',P(l.satz))+e('turnover',B(l.u)))}).join(''),bz=W.bez?e('acquisitionTax',e('taxRate',P(W.bezSatz))+e('turnover',B(W.bez))):'';
  h+=saldo?e('simpleTaxRateMethod',L+bz+w('inputTaxCorrections',W.z415)):e('effectiveReportingMethod',e('grossOrNet',1)+L+bz+w('inputTaxMaterialAndServices',W.z400)+w('inputTaxInvestments',W.z405)+w('subsequentInputTaxDeduction',W.z410)+w('inputTaxCorrections',W.z415)+w('inputTaxReductions',W.z420));
  h+=e('payableTax',B(W.zahl));if(W.z900||W.z910)h+=e('otherFlowsOfFunds',w('subsidies',W.z900)+w('donations',W.z910));
  return h+'</eCH-0217:VATDeclaration>\n'}
/* Was noch fehlt, bevor eine Datei entstehen kann */
function mwdFehler(W){var o=[];if(!mwdUid())o.push(String(settings().uid||'').trim()?'Die UID stimmt nicht. Sie sieht so aus: CHE-123.456.789':'Die UID deiner Firma fehlt (CHE-…).');if(!String(firmaName()||'').trim())o.push('Der Name deiner Firma fehlt.');
  if(W.F.length)o.push('Ein Betrag ist nicht lesbar. Bitte nur Zahlen eintragen.');
  if(W.fremd.length)o.push('Auf Rechnungen steht ein MWST-Satz, den es in diesem Zeitraum nicht gibt.');
  if(W.s.art==='saldo')W.L.forEach(function(l){if(l.u&&!/^[A-Za-z0-9]{5}$/.test(l.id))o.push('Der Code deiner Tätigkeit fehlt (5 Zeichen).');if(l.u&&!(l.satz>0&&l.satz<10))o.push('Dein Saldosteuersatz fehlt.')});
  if(W.diff)o.push('<span>Die Umsätze nach Satz ergeben zusammen nicht den steuerbaren Umsatz (299). Unterschied</span>: <span class="notr">CHF '+chf(W.diff/100)+'</span>');
  if(W.z280&&!W.t280.trim())o.push('Bei «Diverses» fehlt die Beschreibung.');return o.filter(function(x,i){return o.indexOf(x)===i})}

/* ---------- Fenster ---------- */
function mwdFeld(k,c,o){o=o||{};return '<input class="mwdi" data-mwd="'+k+'" inputmode="decimal" autocomplete="off" value="'+esc(MWD.hand[k]!==undefined?MWD.hand[k]:c?chf(c/100):'')+'" placeholder="0.00"'+(o.lab?' aria-label="'+esc(o.lab)+'"':'')+'>'}
function mwdZeile(z,t,rechts,hint,cls){return '<div class="mwdz'+(cls?' '+cls:'')+'"><span class="z notr">'+z+'</span><span class="t"><span>'+t+'</span>'+(hint?'<small>'+hint+'</small>':'')+'</span><span class="b">'+rechts+'</span></div>'}
function mwdSumme(c){return '<b class="notr">'+chf(c/100)+'</b>'}
function mwdOeffnen(){if(!mwdDarf())return;var L=mwdPerioden(mwdSet().turnus);MWD={p:L[1]||L[0],hand:{},art:1,klar:0};mwdDialog()}
function mwdFruehere(){return recs('mwstabr').sort(function(a,b){return (b.at||0)-(a.at||0)})}
/* Hat sich in einem schon abgerechneten Zeitraum seither etwas geändert? */
function mwdAbweichung(){var o=[],da={};mwdFruehere().forEach(function(r){if(da[r.k]||!r.basis)return;da[r.k]=1;var B=mwdBasis({von:r.von,bis:r.bis},r.meth),j=mwdFinger(B),d=j.u-r.basis.u;if(Math.abs(d)>1||Math.abs(j.v-r.basis.v)>1)o.push({r:r,d:d})});return o}
function mwdFinger(B){var u=B.bruttoPos-B.bruttoNeg+B.null0,v=0;B.liste.forEach(function(e){Object.keys(e.s).forEach(function(k){v+=e.s[k].v})});return {u:u,v:v}}
function mwdDialog(){
  if(!$('#mwdBox')){openDialog('<div id="mwdBox"></div>',{wide:true})}var el=$('#mwdBox'),W=MWD.W=mwdRechne(),s=W.s,saldo=s.art==='saldo',p=W.p,Fe=mwdFehler(W),vor=mwdFruehere().filter(function(r){return r.k===p.k})[0],h;
  h='<h2>MWST-Abrechnung fürs Steuerportal</h2><p class="hint" style="margin:0 0 12px"><span>Die App füllt die Abrechnung aus. Prüfe die Zahlen, speichere die Datei und lade sie im Portal der Steuerverwaltung hoch.</span>'+qh('Eingereicht wird erst im Portal, nie von der App. Jede Zahl lässt sich ändern. Die App ersetzt keine Steuerberatung: Im Zweifel den Treuhänder fragen.')+'</p>';
  h+='<div class="grid" style="margin:0 0 12px"><label class="fld"><span class="lab">Zeitraum</span><select data-mwdw="per" class="notr">'+mwdPerioden(s.turnus).map(function(x){return '<option value="'+x.k+'"'+(x.k===p.k?' selected':'')+'>'+esc(x.t)+'</option>'}).join('')+'</select><span class="fhint notr">'+esc(fmtDate(p.von))+' – '+esc(fmtDate(p.bis))+'</span></label>'+
    '<label class="fld"><span class="lab">Wie oft rechnest du ab?</span><select data-mwdw="turnus">'+MWD_TURNUS.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===s.turnus?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></label>'+
    '<div class="fld wide"><span class="lab">Wie rechnest du ab?</span><div class="seg">'+[['eff','Effektiv (mit Vorsteuer)'],['saldo','Saldosteuersatz']].map(function(x){return '<button type="button" data-act="mwd-art" data-v="'+x[0]+'" aria-pressed="'+(s.art===x[0])+'">'+x[1]+'</button>'}).join('')+'</div><span class="fhint">'+(W.meth==='vereinnahmt'?'Umsatz zählt nach Zahlung (vereinnahmt).':'Umsatz zählt nach Rechnungsdatum (vereinbart).')+'</span></div>'+
    (mwdUid()?'':'<label class="fld wide"><span class="lab">UID deiner Firma</span><input data-mwdw="uid" class="notr" autocomplete="off" value="'+esc(settings().uid||'')+'" placeholder="CHE-123.456.789 MWST"></label>')+'</div>';
  if(vor)h+='<div class="note" style="margin:0 0 12px"><p style="margin:0 0 8px"><span>Für diesen Zeitraum hast du schon eine Datei gespeichert</span>: <span class="notr">'+esc(fmtStamp(vor.at))+' · CHF '+chf((vor.w||{}).zahl/100||0)+'</span></p><div class="seg">'+[[1,'Erste Abrechnung'],[2,'Korrektur']].map(function(x){return '<button type="button" data-act="mwd-sub" data-v="'+x[0]+'" aria-pressed="'+(MWD.art===x[0])+'">'+x[1]+'</button>'}).join('')+'</div><span class="fhint">Korrektur wählen, wenn die erste schon eingereicht ist.</span></div>';
  if(W.B.ohne)h+='<div class="note warn" style="margin:0 0 12px"><span>'+(W.B.ohne===1?'1 abgeschlossener Auftrag hat eine Rechnung, die noch nicht verschickt ist.':W.B.ohne+' abgeschlossene Aufträge haben eine Rechnung, die noch nicht verschickt ist.')+'</span> <span>Sie zählt erst, wenn sie verschickt oder bezahlt ist.</span></div>';
  if(W.B.altop)h+='<div class="note warn" style="margin:0 0 12px"><span>Zahlungen auf alte Rechnungen aus deinem früheren Programm sind nicht enthalten</span>: <b class="notr">CHF '+chf(W.B.altop/100)+'</b></div>';
  if(W.V.zu&&!saldo)h+='<div class="note warn" style="margin:0 0 12px"><span>Die Buchhaltung ist gesperrt. Die Vorsteuer aus gebuchten Belegen fehlt darum.</span> <button type="button" class="btn sm" data-act="mwd-bilanz">Buchhaltung öffnen</button></div>';
  if(W.fremd.length)h+='<div class="note warn" style="margin:0 0 12px"><span>Auf Rechnungen steht ein MWST-Satz, den es in diesem Zeitraum nicht gibt.</span> <b class="notr">'+esc(W.fremd.map(function(x){return rateTxt(+x)+' %'}).join(', '))+'</b></div>';
  /* Umsatz */
  h+='<div class="mwdt"><h3>Umsatz'+(saldo?' <small>mit MWST</small>':' <small>ohne MWST</small>')+'</h3>'+mwdZeile('200','Alle Einnahmen',mwdFeld('z200',W.z200,{lab:'200'}),W.B.n?(W.B.n===1?'aus 1 Auftrag':'aus '+W.B.n+' Aufträgen'):'keine Rechnungen in diesem Zeitraum','sum');
  if(W.B.null0)h+='<div class="mwdz wahl"><span class="z"></span><span class="t"><span>Davon ohne MWST (0 %). Was ist das?</span></span><span class="b"><span class="notr">'+chf(W.B.null0/100)+'</span></span><span class="w"><select data-mwdw="null0" aria-label="Davon ohne MWST (0 %). Was ist das?">'+[['z220','Export (220)'],['z221','Leistung im Ausland (221)'],['z230','Von der Steuer ausgenommen (230)']].map(function(x){return '<option value="'+x[0]+'"'+((s.null0||'z230')===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></span></div>';
  h+='<details class="mwdm"'+(W.z220||W.z221||W.z225||W.z230||W.z280||MWD.auf1?' open':'')+' data-mwdauf="1"><summary>Abzüge: Export, Ausland, ausgenommen, Diverses</summary>'+
    mwdZeile('220','Exporte',mwdFeld('z220',W.z220,{lab:'220'}),'Waren ins Ausland geliefert')+mwdZeile('221','Leistungen im Ausland',mwdFeld('z221',W.z221,{lab:'221'}))+mwdZeile('225','Meldeverfahren',mwdFeld('z225',W.z225,{lab:'225'}),'Übernahme eines Betriebs')+mwdZeile('230','Von der Steuer ausgenommen',mwdFeld('z230',W.z230,{lab:'230'}),'z. B. Wohnungsmiete, Kurse, Versicherung')+mwdZeile('280','Diverses',mwdFeld('z280',W.z280,{lab:'280'}),'<input class="mwdt280" data-mwdw="t280" maxlength="50" value="'+esc(W.t280)+'" placeholder="Beschreibung">')+'</details>';
  h+=mwdZeile('235','Stornos, Rabatte, Verluste',mwdFeld('z235',W.z235,{lab:'235'}),'nachträglich weniger bekommen')+mwdZeile('289','Abzüge zusammen',mwdSumme(W.z289))+mwdZeile('299','Steuerbarer Umsatz',mwdSumme(W.z299),'','sum');
  /* Steuer */
  h+='<h3>Steuer</h3>';
  if(saldo){h+=W.L.map(function(l,i){return '<div class="mwds"><div class="mwdsk"><label><small>Code der Tätigkeit</small><input class="notr" data-mwds="id" data-i="'+i+'" maxlength="5" autocomplete="off" value="'+esc(l.id)+'"></label><label><small>Satz %</small><input class="notr" data-mwds="satz" data-i="'+i+'" inputmode="decimal" autocomplete="off" value="'+esc(l.satz?rateTxt(l.satz):'')+'"></label></div>'+mwdZeile(l.z,'Umsatz mit MWST',mwdFeld(l.k,l.u,{lab:l.z}),'<span>Steuer</span> <span class="notr">'+chf(l.st/100)+'</span>')+'</div>'}).join('')+
      '<p class="hint" style="margin:6px 0 0"><span>Code und Satz stehen in der Bewilligung der Steuerverwaltung und im Portal.</span> '+(W.L.length<2?'<button type="button" class="linkbtn inline" data-act="mwd-satz2">Zweiter Saldosteuersatz</button>':'<button type="button" class="linkbtn inline" data-act="mwd-satz1">Zweiten Satz entfernen</button>')+'</p>'}
  else h+=W.L.map(function(l){return mwdZeile(l.z,l.t+' <span class="notr">'+rateTxt(l.satz)+' %</span>',mwdFeld(l.k,l.u,{lab:l.z}),l.u?'<span>Steuer</span> <span class="notr">'+chf(l.st/100)+'</span>':'')}).join('');
  h+=mwdZeile(W.C.z[3],'Bezugsteuer <span class="notr">'+rateTxt(W.bezSatz)+' %</span>',mwdFeld('bez',W.bez,{lab:W.C.z[3]}),'Leistungen aus dem Ausland ohne Schweizer MWST, z. B. Software')+mwdZeile('399','Geschuldete Steuer',mwdSumme(W.z399),'','sum');
  /* Vorsteuer */
  if(!saldo){var her=[];if(W.V.m||W.V.i)her.push('<span>aus der Buchhaltung</span>');if(W.V.n)her.push('<span>'+(W.V.n===1?'aus 1 Beleg':'aus '+W.V.n+' Belegen')+'</span>');
    h+='<h3>Vorsteuer <small>MWST, die du selber bezahlt hast</small></h3>'+mwdZeile('400','Material und Dienstleistungen',mwdFeld('z400',W.z400,{lab:'400'}),her.join(' · '))+mwdZeile('405','Investitionen und übriger Aufwand',mwdFeld('z405',W.z405,{lab:'405'}))+
      '<details class="mwdm"'+(W.z410||W.z415||W.z420||MWD.auf2?' open':'')+' data-mwdauf="2"><summary>Seltenes: Einlageentsteuerung, Korrekturen, Kürzungen</summary>'+mwdZeile('410','Einlageentsteuerung',mwdFeld('z410',W.z410,{lab:'410'}))+mwdZeile('415','Korrekturen (Eigenverbrauch, gemischte Nutzung)',mwdFeld('z415',W.z415,{lab:'415'}))+mwdZeile('420','Kürzungen (z. B. Subventionen)',mwdFeld('z420',W.z420,{lab:'420'}))+'</details>'+mwdZeile('479','Vorsteuer zusammen',mwdSumme(W.z479),'','sum')}
  h+='<div class="mwdend"><span>'+(W.zahl<0?'Guthaben':'Zu bezahlen')+'</span><b class="notr">CHF '+chf(Math.abs(W.zahl)/100)+'</b><small><span>Einreichen und bezahlen bis</span> <span class="notr">'+esc(fmtDate(mwdFrist(p)))+'</span></small></div>';
  h+='<details class="mwdm"'+(W.z900||W.z910||MWD.auf3?' open':'')+' data-mwdauf="3"><summary>Subventionen und Spenden</summary>'+mwdZeile('900','Subventionen',mwdFeld('z900',W.z900,{lab:'900'}))+mwdZeile('910','Spenden, Dividenden, Schadenersatz',mwdFeld('z910',W.z910,{lab:'910'}))+'</details>';
  h+='<details class="mwdm" data-mwdauf="4"'+(MWD.auf4?' open':'')+'><summary>Woher kommen die Zahlen?</summary>'+(W.B.liste.length?'<div class="mwdl">'+W.B.liste.slice(0,300).map(function(e){var a=rec(e.aid),k=a&&kundeOf(a),n=0,v=0;Object.keys(e.s).forEach(function(x){n+=e.s[x].n;v+=e.s[x].v});return '<div><span class="notr">'+esc(fmtDate(e.d))+'</span><span><b class="notr">'+esc(e.nr)+'</b> '+e.t+(k?'<small class="notr">'+esc(kShort(k))+'</small>':'')+'</span><span class="notr">'+chf((n+v)/gT())+'</span></div>'}).join('')+'</div>':'<p class="hint">Keine Rechnungen in diesem Zeitraum.</p>')+'</details></div>';
  if(Object.keys(MWD.hand).length)h+='<p class="hint" style="margin:10px 0 0"><button type="button" class="linkbtn inline" data-act="mwd-neu">Eigene Änderungen verwerfen und neu ausfüllen</button></p>';
  if(MWD.klar)h+='<div class="note ok" style="margin:14px 0 0"><p style="margin:0 0 8px"><b>Datei gespeichert.</b> <span>So kommt sie ins Portal:</span></p><ol class="mwdo"><li><span>Im Portal der Steuerverwaltung (ESTV) anmelden</span>: <span class="notr">eportal.admin.ch</span></li><li>«MWST-Abrechnung pro» öffnen und den Zeitraum wählen.</li><li>«Abrechnungsdaten importieren» antippen und die Datei wählen.</li><li>Zahlen vergleichen und einreichen. Danach bezahlen.</li></ol></div>';
  h+='<div id="mwdErr">'+(MWD.err&&Fe.length?'<div class="note warn" style="margin:12px 0 0">'+Fe.map(function(x){return '<p style="margin:0 0 4px">'+x+'</p>'}).join('')+'</div>':'')+'</div>';
  h+='<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button><button class="btn primary" data-act="mwd-datei">'+I.download+'Datei speichern</button></div>';
  el.innerHTML=h}
/* Nach einer Eingabe neu rechnen, ohne das Feld unter dem Finger wegzunehmen */
function mwdNeu(){var f=document.activeElement,k=f&&f.dataset&&(f.dataset.mwd||f.dataset.mwdw||(f.dataset.mwds&&f.dataset.mwds+f.dataset.i)),sc=$('#mwdBox')&&$('#mwdBox').closest('.dlg'),y=sc?sc.scrollTop:0;mwdDialog();if(sc)sc.scrollTop=y;
  if(k){var n=[].filter.call(document.querySelectorAll('#mwdBox input,#mwdBox select'),function(x){return (x.dataset.mwd||x.dataset.mwdw||(x.dataset.mwds&&x.dataset.mwds+x.dataset.i))===k})[0];if(n){n.focus({preventScroll:true});try{if(n.tagName==='INPUT')n.select()}catch(e){}}}}
async function mwdDatei(){var W=MWD.W=mwdRechne(),Fe=mwdFehler(W);if(Fe.length){MWD.err=1;MWD.klar=0;mwdDialog();var x=$('#mwdErr');if(x)x.scrollIntoView({block:'center'});return}MWD.err=0;
  var xml=mwdXml(W,MWD.art),name=fnJoin('MWST',W.p.k,MWD.art===2?inS('Korrektur'):'')+'.xml';if(!(await saveFile(name,new Blob([xml],{type:'application/xml'}),'application/xml')))return;
  var w={};['z200','z220','z221','z225','z230','z235','z280','z289','z299','z399','z400','z405','z410','z415','z420','z479','bez','zahl','z900','z910'].forEach(function(k){if(W[k])w[k]=W[k]});w.L=W.L.filter(function(l){return l.u}).map(function(l){return {z:l.z,satz:l.satz,u:l.u,id:l.id}});
  var r=newRec('mwstabr',{k:W.p.k,von:W.p.von,bis:W.p.bis,art:W.s.art,meth:W.meth,sub:MWD.art,at:Date.now(),by:userName(),w:w,basis:mwdFinger(W.B)});touch(r,{now:true});audit('MWST-Abrechnung '+(W.p.tDe||W.p.t)+' als Datei gespeichert (CHF '+chf(W.zahl/100)+')');
  MWD.klar=1;mwdDialog();var n=$('#mwdBox .note.ok');if(n)n.scrollIntoView({block:'center'})}

/* ---------- Bedienung ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="mwd-"]');if(!b||b.disabled||!Auth.unlocked||!mwdDarf())return;var act=b.dataset.act,v=b.dataset.v;
  if(act==='mwd-auf')mwdOeffnen();
  else if(act==='mwd-art'){mwdMerke(function(s){if(s.art===v)return;s.art=v;s.turnus=v==='saldo'?'h':'q'});MWD.p=mwdPerioden(mwdSet().turnus)[1];MWD.hand={};MWD.klar=0;mwdDialog()}
  else if(act==='mwd-sub'){MWD.art=+v;mwdNeu()}
  else if(act==='mwd-satz2'){mwdMerke(function(s){s.saldo=[s.saldo[0],{id:'',satz:''}]});mwdNeu()}
  else if(act==='mwd-satz1'){delete MWD.hand.u1;mwdMerke(function(s){s.saldo=[s.saldo[0]]});mwdNeu()}
  else if(act==='mwd-neu'){MWD.hand={};mwdNeu()}
  else if(act==='mwd-bilanz'){closeDialog();BIL.tab='uebersicht';S.stack=[];S.view='home';S.tab='admin';S.admSub='bilanz';render()}
  else if(act==='mwd-datei')mwdDatei().catch(function(e){console.error(e);toast('Die Datei konnte nicht gespeichert werden.')})});
document.addEventListener('change',function(ev){var t=ev.target,d=t&&t.dataset;if(!d||!$('#mwdBox')||!mwdDarf())return;MWD.klar=0;
  if(d.mwd){if(String(t.value).trim()==='')MWD.hand[d.mwd]='0';else MWD.hand[d.mwd]=t.value.trim();setTimeout(mwdNeu,0)}
  else if(d.mwds){mwdMerke(function(s){var x=s.saldo[+d.i]=s.saldo[+d.i]||{};x[d.mwds]=d.mwds==='satz'?(+String(t.value).replace(',','.')||''):String(t.value).trim()});setTimeout(mwdNeu,0)}
  else if(d.mwdw==='per'){MWD.p=mwdPerioden(mwdSet().turnus).filter(function(x){return x.k===t.value})[0]||MWD.p;MWD.hand={};MWD.art=1;mwdNeu()}
  else if(d.mwdw==='turnus'){mwdMerke(function(s){s.turnus=t.value});MWD.p=mwdPerioden(t.value)[1];MWD.hand={};mwdNeu()}
  else if(d.mwdw==='null0'){mwdMerke(function(s){s.null0=t.value});mwdNeu()}
  else if(d.mwdw==='t280'){MWD.hand.t280=t.value;setTimeout(mwdNeu,0)}
  else if(d.mwdw==='uid'){var st=settings();st.uid=String(t.value).trim();saveSettings(st);settings();audit('UID geändert');mwdNeu()}});
document.addEventListener('toggle',function(ev){var t=ev.target;if(t&&t.dataset&&t.dataset.mwdauf)MWD['auf'+t.dataset.mwdauf]=t.open},true);
/* Knopf auf der Seite «Steuern und MWST» */
var steuerHTMLV233=steuerHTML;
steuerHTML=function(){var h=steuerHTMLV233.apply(this,arguments);if(!h||!mwdDarf())return h;var ab=mwdAbweichung(),k='<div class="actions" style="margin-top:14px"><button class="btn primary" data-act="steuer-export">';
  h=h.replace(k,(ab.length?'<div class="note warn" style="margin:14px 0 0">'+ab.slice(0,3).map(function(x){return '<p style="margin:0 0 4px"><span>Seit der gespeicherten Abrechnung haben sich Zahlen geändert</span>: <b class="notr">'+esc(x.r.k.replace('-',' '))+' · CHF '+chf(x.d/100)+'</b></p>'}).join('')+'<span>Reiche dafür im Portal eine Korrektur ein.</span></div>':'')+
    '<div class="actions" style="margin-top:14px"><button class="btn primary" data-act="mwd-auf">'+I.doc+'MWST-Abrechnung fürs Steuerportal</button><button class="btn" data-act="steuer-export">');return h};
/* Erinnerung im Admin: nur, wer das schon einmal benutzt hat */
ADM_NOTIF.push(function(){if(!mwdDarf())return [];var L=mwdFruehere();if(!L.length)return [];var p=mwdPerioden(mwdSet().turnus)[1],f=mwdFrist(p);if(L.some(function(r){return r.k===p.k})||p.von<L[L.length-1].von)return [];
  var tage=Math.round((Date.parse(f+'T12:00:00')-Date.now())/864e5);return tage>25||tage<-60?[]:[{lvl:tage<0?'rot':'gelb',t:(tage<0?'MWST-Abrechnung überfällig: ':'MWST-Abrechnung fällig: ')+p.t+' · '+fmtDate(f),act:'mwd-auf',btn:'Ausfüllen'}]});
if(typeof SU_WORT==='object'){SU_WORT['Steuern und MWST']='MWST-Abrechnung, Steuerportal, ESTV, Quartal, Vorsteuer, Saldosteuersatz'}
(function(){var s=document.createElement('style');s.id='v233Mwd';s.textContent=
  '.mwdt h3{font-size:1.05rem;margin:18px 0 6px;color:var(--ink)}.mwdt h3 small{font-weight:400;font-size:13px;color:var(--ink-3)}'+
  '.mwdz{display:grid;grid-template-columns:34px minmax(0,1fr) minmax(110px,150px);gap:4px 10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)}.mwdz .z{font-size:12.5px;color:var(--ink-3);font-variant-numeric:tabular-nums}.mwdz .t{min-width:0}.mwdz .t small{display:block;font-size:13px;color:var(--ink-3)}'+
  '.mwdz .b{text-align:end;font-variant-numeric:tabular-nums}.mwdz input,.mwdz select,.mwdsk input{width:100%;min-height:44px;border:1px solid var(--line-2,var(--line));border-radius:14px;background:var(--surface-2);color:var(--ink);padding:0 12px;font:inherit}.mwdz .b input{text-align:end}.mwdz input:focus,.mwdz select:focus,.mwdsk input:focus{outline:2px solid var(--accent);outline-offset:0}.mwdz .w{grid-column:2/-1}.mwdz .mwdt280{min-height:40px;margin-top:4px;font-size:15px}.mwdz.sum .t>span,.mwdz.sum b{font-weight:700}'+
  '.mwdend{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:baseline;margin:16px 0 6px;padding:14px 16px;border-radius:16px;background:var(--surface-2)}.mwdend span:first-child{font-weight:650}.mwdend b{font-size:1.35rem;font-variant-numeric:tabular-nums}.mwdend small{grid-column:1/-1;color:var(--ink-2)}'+
  '.mwdm{margin:4px 0}.mwds{margin:0 0 6px}.mwdsk{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mwdsk small{display:block;color:var(--ink-3);font-size:13px;margin-bottom:3px}'+
  '.mwdl>div{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:14.5px}.mwdl small{display:block;color:var(--ink-3)}.mwdo{margin:0;padding-inline-start:22px}.mwdo li{margin:0 0 4px}.fbxh2{font-size:.68em;font-weight:500;color:var(--ink-3)}';document.head.appendChild(s)})();

