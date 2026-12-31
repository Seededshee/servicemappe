/* ⟪Baustein buch243⟫ */
/* ===== 2.43: Nach einem Währungswechsel hat jede Währung ihre eigene Buchhaltung =====
   Wechselt die Firma mit einem Umzug die Währung (Franken → Euro), standen alte und neue Buchungen bisher in derselben Bilanz, Franken und
   Euro zusammengezählt. Jetzt gibt es je Währung eine eigene Buchhaltung mit eigenen Geschäftsjahren, eigenen Nummern und eigenem Abschluss.
   - Welche gerade offen ist, wählt man zuoberst auf der Seite «Bilanz». Dort gelten dann auch Firma, Steuersatz und Schreibweise von damals.
   - Jede Buchung trägt ihre Währung (r.cur). Ältere Buchungen gehören zu der Währung, die galt, als sie erfasst wurden.
   - Vorschläge kommen nur aus Aufträgen, Spesen und offenen Posten derselben Währung: Alte Rechnungen laufen in der alten Buchhaltung aus.
   - «Bestände übernehmen» bringt Bank, Anlagen, Schulden und Kapital mit einem Kurs in die neue: in der alten hinaus, in der neuen hinein,
     am selben Tag, über das Konto 2269. Eine Kursdifferenz, die am Ende übrig bleibt, schlägt die App zum Ausbuchen vor.
   Firmen, die nie die Währung gewechselt haben, merken davon nichts: Dort läuft jede Funktion hier unverändert durch. */
var BUW={fix:null},BUZ_C={t:0,P:null};
function buCurHeute(){try{return (settingsVorMus()||{}).waehrung||lsGet('davidsapp.waehrung')||'CHF'}catch(e){return 'CHF'}}
/* Abschnitte mit gleicher Währung: [{c, von (ab diesem Tag), bis (vor diesem Tag), m (jüngstes Muster davon)}], der letzte ist heute */
function buZeiten(){var n=Date.now();if(BUZ_C.P&&n-BUZ_C.t<800)return BUZ_C.P;var P=[],vor='';
  try{musterListe().filter(function(m){return m&&m.s&&m.stichtag}).sort(function(a,b){return a.stichtag<b.stichtag?-1:1}).forEach(function(m){var c=m.s.waehrung||lsGet('davidsapp.waehrung')||'CHF',l=P[P.length-1];
    if(l&&l.c===c){l.bis=m.stichtag;l.m=m}else P.push({c:c,von:vor,bis:m.stichtag,m:m});vor=m.stichtag})}catch(e){}
  var c0=buCurHeute(),l0=P[P.length-1];if(l0&&l0.c===c0){l0.bis='';l0.m=null}else P.push({c:c0,von:vor,bis:'',m:null});
  BUZ_C={t:n,P:P};return P}
/* Eine Buchhaltung je Währung, die heutige zuerst */
function buBuecher(){var P=buZeiten(),o=[],G={};for(var i=P.length-1;i>=0;i--){var x=P[i],b=G[x.c];if(b){b.von=x.von;continue}b=G[x.c]={c:x.c,von:x.von,bis:x.bis,m:x.m};o.push(b)}return o}
function buGetrennt(){try{return musterGibt()&&buBuecher().length>1}catch(e){return false}}
function buBuch(w){return buBuecher().filter(function(b){return b.c===w})[0]||null}
/* Die Buchhaltung, um die es gerade geht: fest gewählt (Export), sonst die Währung der Seite */
function buCur(){if(BUW.fix)return BUW.fix;var c=wCode(),B=buBuecher();return B.some(function(b){return b.c===c})?c:B[0].c}
function buIm(w,fn){var p=BUW.fix,q=CURX;BUW.fix=w;CURX=w;try{return fn()}finally{BUW.fix=p;CURX=q}}
function buIn(fn){return !BUW.fix||BUW.fix===wCode()?fn():buIm(BUW.fix,fn)}
/* Dateien entstehen Schritt für Schritt: Währung bis zum Schluss festhalten, auch wenn man inzwischen die Seite wechselt */
async function buFest(fn){if(!buGetrennt())return await fn();var p=BUW.fix,q=CURX,w=buCur();BUW.fix=w;CURX=w;try{return await fn()}finally{BUW.fix=p;CURX=q}}
/* Zu welcher Buchhaltung gehört ein Eintrag? */
function buchCur(r){if(r.cur)return r.cur;var t=+r.createdAt||0,c='';
  try{musterListe().slice().sort(function(a,b){return (+a.createdAt||0)-(+b.createdAt||0)}).some(function(m){if(m&&m.s&&t&&t<(+m.createdAt||0)){c=m.s.waehrung||'';return true}return false})}catch(e){}
  return c||agCurAm(r.kind==='gjahr'?bilVon0(r.gj):r.datum)}
var bilRecsV243=bilRecs;
bilRecs=function(kind){var l=bilRecsV243.apply(this,arguments);if((kind!=='buchung'&&kind!=='gjahr')||!buGetrennt())return l;var w=buCur();return l.filter(function(r){return buchCur(r)===w})};
var bilNewV243=bilNew;
bilNew=function(kind,data){if(kind==='buchung'&&data&&!data.cur&&buGetrennt())data.cur=buCur();return bilNewV243.apply(this,arguments)};

/* ---------- Geschäftsjahre je Buchhaltung ---------- */
function buGjId(gj){if(!buGetrennt())return 'gj-'+gj;var w=buCur(),id='gj-'+gj,r=bilRec(id);return agCurAm(bilVon0(gj))===w&&(!r||buchCur(r)===w)?id:id+'-'+w}
function buGjRec(gj){if(!buGetrennt())return bilRec('gj-'+gj);return bilRecs('gjahr').filter(function(r){return r.gj===gj}).sort(function(a,b){return (b.closed?1:0)-(a.closed?1:0)||(a.id<b.id?-1:1)})[0]||null}
function buMarke(g){if(buGetrennt())g.cur=buCur();return g}
/* Das erste Jahr der neuen Buchhaltung beginnt am Stichtag */
function buVon(gj,v){try{if(!buGetrennt())return v;var b=buBuch(buCur());return b&&b.von&&b.von>v&&bilGjOf(b.von)===gj?b.von:v}catch(e){return v}}
/* «Heute» für diese Buchhaltung: Eine frühere endet mit ihrem letzten Tag oder ihrer letzten Buchung */
function bilJetzt(){var h=todayISO();if(!buGetrennt())return h;var b=buBuch(buCur());if(!b||!b.bis)return h;var d=buTagPlus(b.bis,-1);bilRecs('buchung').forEach(function(r){if(r.datum>d)d=r.datum});return d>h?h:d}
function buNrKopf(gj){var k=(typeof nrTeil==='function'?nrTeil('buchung').v:'B')+pad2(gj%100);if(!buGetrennt())return k+'-';var w=buCur();return k+(agCurAm(bilVon0(gj))===w?'':'-'+w)+'-'}
function buLab(gj){return bilGjLabel(gj)+(buGetrennt()?'-'+buCur():'')}

/* ---------- Ganze Zahlen aus der Zeit, als der Dinar mit zwei Stellen geführt wurde ---------- */
function buZehn(o,f){if(!o||typeof o!=='object'||gT()!==1000||f===1000)return o;var n=Array.isArray(o)?[]:{};Object.keys(o).forEach(function(k){var v=o[k];n[k]=typeof v==='number'&&!/^(gj|nb|at|n)$/.test(k)?v*10:(v&&typeof v==='object'?buZehn(v,0):v)});return n}
function buFein(g){if(gT()===1000)g.f=1000;return g}
function buSigGleich(alt,neu){if(alt===neu)return true;if(gT()!==1000)return false;return String(alt||'').split('|').map(function(x){return /^-?\d+$/.test(x)?String(+x*10):x}).join('|')===neu}

/* ---------- Einstellungen und Gelerntes je Buchhaltung ---------- */
function buSetId(){if(!buGetrennt())return 'bil-vorschlag';var P=buZeiten(),w=buCur();return P[0].c===w?'bil-vorschlag':'bil-vorschlag-'+w}
function buSetVon(){var id=buSetId(),r=bilRec(id);if(r)return buSetFein(r.bu||{});if(id==='bil-vorschlag')return {};var a=bilRec('bil-vorschlag'),b=(a&&a.bu)||{},o={};['k','lern','weg'].forEach(function(f){if(b[f])o[f]=b[f]});return o}
function buSetFein(b){if(gT()!==1000||b.f===1000)return b;var o=Object.assign({},b,{f:1000});if(Array.isArray(b.bank))o.bank=b.bank.map(function(x){return Object.assign({},x,{c:(+x.c||0)*10})});if(b.bs){o.bs={};Object.keys(b.bs).forEach(function(k){o.bs[k]=Object.assign({},b.bs[k],{c:(+b.bs[k].c||0)*10})})}return o}

/* ---------- Aufträge, Spesen und offene Posten dieser Buchhaltung ---------- */
var BUCH_IN=null;
function buAuftragCur(a){try{var m=musterOf(a);return (m&&m.s?m.s.waehrung:'')||(m?lsGet('davidsapp.waehrung')||'CHF':buCurHeute())}catch(e){return buCurHeute()}}
var recsV243=recs;
recs=function(kind){var l=recsV243.apply(this,arguments);if(!BUCH_IN)return l;var w=BUCH_IN;
  if(kind==='auftrag')return l.filter(function(a){return buAuftragCur(a)===w});
  if(kind==='spese')return l.filter(function(s){return (s.cur||agCurAm(s.datum))===w});
  if(kind==='altop')return l.filter(function(r){return (r.cur||agCurAm(r.datum||isoOf(r.createdAt)))===w});return l};
/* steht um «buVorschlaege»: siehe Baustein geld240b */
function buInBuch(fn){return function(){if(!buGetrennt())return fn.apply(this,arguments);var p=BUCH_IN,q=MUSX,b=buBuch(buCur());BUCH_IN=b.c;MUSX=b.m?b.m.id:null;try{return fn.apply(this,arguments)}finally{BUCH_IN=p;MUSX=q}}}
function buMitAuftrag(a,fn){return BUCH_IN?mitMuster(a,fn):fn()}
/* Umsatz laut Rechnungen in dieser Währung (Vergleich in der Bilanz) */
function buSteuer(gj,meth){if(!buGetrennt())return steuerDaten(gj,meth);var w=buCur(),p=SICHT.key,o={n:0,netto:0,mwst:0};
  sichtListe().forEach(function(x){if(String(x.key).split('|')[1]!==w)return;SICHT.key=x.key;try{var d=steuerDaten(gj,meth);if(d&&d.n){o.n+=d.n;o.netto=r2(o.netto+d.netto);o.mwst=r2(o.mwst+d.mwst)}}catch(e){}finally{SICHT.key=p}});return o}

/* ---------- Die Seite: zuoberst steht, welche Buchhaltung offen ist ---------- */
BIL.w=null;
function buSeite(){try{return typeof S==='object'&&!!S&&S.view==='home'&&S.tab==='admin'&&S.admSub==='bilanz'}catch(e){return false}}
var musSichtV243=musSicht;
musSicht=function(){var id=musSichtV243.apply(this,arguments);if(id)return id;if(BIL.w&&buSeite()){var b=buBuch(BIL.w);if(b&&b.m)return b.m.id}return null};
function buWaehle(w){var b=buBuecher();BIL.w=b.length&&b[0].c===w?null:w;BIL.gj=0;BIL.m='';BIL.konto='';BIL.q='';BIL.n=80;BIL.draft=null;BU.P=null;BU.an={};BU.msg=null;try{MUS_V.t=0;MUS_V.k='';CURC.v=null;ZSC.v=null;W_FD={};G3C.at=0}catch(e){}}
var adminHTMLV243=adminHTML;adminHTML=function(){if(BIL.w&&!(S.admSub==='bilanz')){BIL.w=null;BIL.gj=0;BU.P=null}return adminHTMLV243.apply(this,arguments)};
var navToV243=navTo;navTo=function(){if(BIL.w){BIL.w=null;BIL.gj=0;BU.P=null}return navToV243.apply(this,arguments)};
function buWahlHTML(){if(!buGetrennt())return '';var B=buBuecher(),w=buCur(),x=buBuch(w);
  return '<div class="seg nocur" data-lab="Buchhaltung">'+B.map(function(b){return '<button type="button" data-act="bw-wahl" data-v="'+esc(b.c)+'" aria-pressed="'+(b.c===w)+'"><span class="notr">'+esc(b.c)+'</span>'+(b.bis?' <small><span>bis</span> <span class="notr">'+esc(fmtDate(buTagPlus(b.bis,-1)))+'</span></small>':(b.von?' <small><span>ab</span> <span class="notr">'+esc(fmtDate(b.von))+'</span></small>':''))+'</button>'}).join('')+'</div>'+
    (x&&x.bis?'<p class="hint" style="margin:0 0 12px">Hier kommen nur noch alte Rechnungen und ihre Zahlungen dazu. Danach das Jahr abschliessen.</p>':'')}
/* Offene Vorschläge in der anderen Buchhaltung: sonst übersieht man die Zahlung einer alten Rechnung */
function buAndereHTML(){if(!buGetrennt())return '';var w=buCur(),h='';
  buBuecher().forEach(function(b){if(b.c===w)return;var n=0;try{n=buIm(b.c,function(){return buVorschlaegeRoh().filter(function(p){return !p.weg}).length})}catch(e){console.warn(e)}
    if(n)h+='<div class="note buhin nocur" style="margin-bottom:14px"><span><span>Buchhaltung</span> <b class="notr">'+esc(b.c)+'</b>: '+(n===1?'<span>1 Vorschlag zum Buchen</span>':'<span>'+n+' Vorschläge zum Buchen</span>')+'</span> <button type="button" class="btn sm" data-act="bw-wahl" data-v="'+esc(b.c)+'" data-t="vorschlag">Ansehen</button></div>'});return h}
function buVorschlaegeRoh(){var c=BU.C,p=BU.P,k=BU.Pw;try{return buVorschlaege()}finally{BU.C=c;BU.P=p;BU.Pw=k}}
function buKey(){return buGetrennt()?buCur():''}

/* ---------- Bestände übernehmen ---------- */
var BU_VERR='2269',BU_LAUFEND=/^(1100|1109|1170|1171|1176|2000|2030|2200|2201|2206|2269)$/,BUUE=null;
function buAlteBuecher(){return buBuecher().slice(1).filter(function(b){return bilRecsV243('buchung').concat(bilRecsV243('gjahr')).some(function(r){return buchCur(r)===b.c})})}
function buUebertraege(){return bilRecs('buchung').filter(function(r){return r.ueb&&!r.storno})}
/* Salden der Bilanzkonten am Ende eines Tages (Soll minus Haben) */
function buStaende(d){var gj=bilGjOf(d),K=bilKMap(),op=bilEroeff(gj).s||{},S={};Object.keys(op).forEach(function(k){S[k]=op[k]});bilRecs('buchung').forEach(function(r){if(r.gj!==gj||r.datum>d)return;(r.z||[]).forEach(function(l){S[l.k]=(S[l.k]||0)+bc(l.s)-bc(l.h)})});
  return Object.keys(S).filter(function(k){var t=(K[k]||{typ:bilTypNr(k)}).typ;return S[k]&&(t==='akt'||t==='pas')}).sort(function(a,b){return bilKey(a)<bilKey(b)?-1:1}).map(function(k){return {k:k,c:S[k],n:(K[k]||{}).name||k,typ:(K[k]||{typ:bilTypNr(k)}).typ,m:!!(K[k]||{}).m}})}
function buUebKurs(a,b){try{var k=wrKursGet(a,b);return k&&k.k>0?+k.k:0}catch(e){return 0}}
function buUebOeffnen(o){if(bilGesperrt())return;var A=buAlteBuecher(),neu=buBuecher()[0];if(!A.length)return;
  o=o||{alt:A[0].c};var alt=buBuch(o.alt)||A[0],erst=!buIm(neu.c,buUebertraege).some(function(r){return r.ueb.von===alt.c});
  if(!o.d){var h=todayISO();o.d=erst&&neu.von&&neu.von<=h?neu.von:h}
  if(o.kurs==null){var letz=buIm(neu.c,buUebertraege).filter(function(r){return r.ueb.von===alt.c}).pop(),q=letz?letz.ueb.kurs:buUebKurs(alt.c,neu.c);o.kurs=q?String(q):''}
  o.L=buIm(alt.c,function(){return buStaende(o.d)}).filter(function(x){return x.k!==BU_VERR});o.v=o.v||{};o.L.forEach(function(x){if(o.v[x.k]==null)o.v[x.k]=erst&&!BU_LAUFEND.test(x.k)?buIm(alt.c,function(){return gFest(Math.abs(x.c)/gT())}):''});
  BUUE=o;o.erst=erst;
  var F=function(c){return buIm(alt.c,function(){return chf(c/gT())})};
  openDialog('<h2>Bestände übernehmen</h2><p class="hint nocur" style="margin:0 0 12px"><b class="notr">'+esc(alt.c)+' → '+esc(neu.c)+'</b><br><span>In der alten geht der Betrag hinaus, in der neuen kommt er am selben Tag hinein.</span></p>'+
    '<div class="grid bilg nocur">'+(A.length>1?'<label class="fld"><span class="lab">Buchhaltung</span><select id="buUeAlt" class="notr">'+A.map(function(b){return '<option value="'+esc(b.c)+'"'+(b.c===alt.c?' selected':'')+'>'+esc(b.c)+'</option>'}).join('')+'</select></label>':'')+
    '<label class="fld"><span class="lab">Datum</span><input type="date" id="buUeD" value="'+esc(o.d)+'"></label><label class="fld"><span class="lab"><span>Kurs</span> <span class="notr">1 '+esc(alt.c)+' = … '+esc(neu.c)+'</span></span><input id="buUeK" inputmode="decimal" autocomplete="off" value="'+esc(o.kurs)+'" placeholder="1.0000"></label></div>'+
    (o.L.length?'<div class="buue nocur">'+o.L.map(function(x){return '<label class="buue-z"><span class="buue-t"><b><span class="notr">'+esc(x.k)+'</span> <span>'+esc(x.n)+'</span></b><small><span>Bestand</span> <span class="notr">'+esc(alt.c)+' '+F(x.typ==='akt'?(x.m?-x.c:x.c):(x.m?x.c:-x.c))+'</span></small></span><input data-ue="'+esc(x.k)+'" inputmode="decimal" autocomplete="off" aria-label="Betrag" value="'+esc(o.v[x.k]||'')+'" placeholder="0.00"></label>'}).join('')+'</div>':'<div class="emptyline">An diesem Tag gibt es keine Bestände.</div>')+
    '<p class="hint" style="margin:10px 0 0">Offene Rechnungen, Anzahlungen und MWST bleiben in der alten Buchhaltung, bis sie bezahlt sind. Die Gegenseite steht in beiden auf dem Konto <span class="notr">'+BU_VERR+'</span>.</p>'+
    '<p class="hint nocur" id="buUeS" style="margin:8px 0 0"></p><p class="err" id="bilErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="bw-ueb-ok">Übernehmen</button></div>',{wide:true});buUebLive()}
function buUebLesen(){var o=BUUE;if(!o)return null;var d=$('#buUeD'),k=$('#buUeK');if(d)o.d=d.value;if(k)o.kurs=k.value;$$('[data-ue]').forEach(function(e){o.v[e.dataset.ue]=e.value});return o}
/* Beide Buchungen als Zeilen; f = Fehlertext */
function buUebRechnen(o){var alt=o.alt,neu=buBuecher()[0].c,kurs=num(o.kurs),r={f:'',za:[],zn:[],sa:0,sn:0,n:0,kurs:kurs},T=[];if(!(kurs>0))r.f='Bitte den Kurs eintragen.';
  buIm(alt,function(){o.L.forEach(function(x){var t=String(o.v[x.k]||'').trim();if(!t)return;var v=bilNum(t);if(v!==v){r.f=bilBetragFehler();return}var c=bc(v)*(x.c<0?-1:1);if(!c)return;if(Math.abs(c)>Math.abs(x.c)&&!r.f)r.f=uiSatzText('Konto @: So viel ist nicht da.',x.k);T.push({k:x.k,c:c,f:gT()})});
    T.forEach(function(x){buZ(r.za,x.k,x.c,'h');r.sa+=x.c});buZ(r.za,BU_VERR,r.sa,'s')});
  if(kurs>0)buIm(neu,function(){T.forEach(function(x){var c=bc(x.c/x.f*kurs);buZ(r.zn,x.k,c,'s');r.sn+=c});buZ(r.zn,BU_VERR,r.sn,'h')});
  r.n=T.length;if(!r.n&&!r.f)r.f='Bitte mindestens einen Betrag eintragen.';return r}
function buUebLive(){var o=buUebLesen(),el=$('#buUeS');if(!o||!el)return;var r=buUebRechnen(o),A=0,P=0,An=0,Pn=0,K=bilKMap();r.za.forEach(function(l){if(l.k===BU_VERR)return;var t=(K[l.k]||{}).typ;if(t==='akt')A+=buIm(o.alt,function(){return bc(l.h)-bc(l.s)});else P+=buIm(o.alt,function(){return bc(l.s)-bc(l.h)})});
  var neu=buBuecher()[0].c;r.zn.forEach(function(l){if(l.k===BU_VERR)return;var t=(K[l.k]||{}).typ;if(t==='akt')An+=buIm(neu,function(){return bc(l.s)-bc(l.h)});else Pn+=buIm(neu,function(){return bc(l.h)-bc(l.s)})});
  function z(w,c){return '<span class="notr">'+esc(w)+' '+buIm(w,function(){return chf(c/gT())})+'</span>'}
  el.innerHTML='<span>Aktiven</span> '+z(o.alt,A)+' = '+z(neu,An)+' · <span>Passiven</span> '+z(o.alt,P)+' = '+z(neu,Pn)}
function buUebSperre(w,d){return buIm(w,function(){return bilGjOffen(bilGjOf(d))?'':uiSatzText('Buchhaltung @: Das Geschäftsjahr @ ist abgeschlossen.',w,bilGjLabel(bilGjOf(d)))})}
function buUebBuchen(){if(bilGesperrt())return;var o=buUebLesen(),er=$('#bilErr');if(!o)return;function halt(t){if(er)er.textContent=t}
  if(!/^\d{4}-\d\d-\d\d$/.test(o.d||''))return halt('Bitte ein Datum wählen.');if(o.d>todayISO())return halt('Das Datum liegt in der Zukunft.');
  var neu=buBuecher()[0];if(neu.von&&o.d<neu.von)return halt(uiSatzText('Die neue Buchhaltung beginnt erst am @.',fmtDate(neu.von)));
  var r=buUebRechnen(o),f=r.f||buUebSperre(o.alt,o.d)||buUebSperre(neu.c,o.d)||buIm(o.alt,function(){return bilZPruefen(r.za)})||buIm(neu.c,function(){return bilZPruefen(r.zn)});if(f)return halt(f);
  var id=newId(),u={id:id,von:o.alt,nach:neu.c,kurs:r.kurs},a=buIm(o.alt,function(){return bilBuchungErzeugen({datum:o.d,text:uiWort('Übertrag')+' '+o.alt+' → '+neu.c,beleg:'',z:r.za,ueb:u})}),b=buIm(neu.c,function(){return bilBuchungErzeugen({datum:o.d,text:uiWort('Übertrag')+' '+o.alt+' → '+neu.c,beleg:'',z:r.zn,ueb:u})});
  audit('Bilanz: Bestände übernommen ('+o.alt+' → '+neu.c+', Kurs '+r.kurs+', '+a.nr+' / '+b.nr+')');BUUE=null;closeDialog();BU.P=null;stay();toast('Bestände übernommen')}
/* Ein Übertrag gehört zu zwei Buchungen: Wer eine storniert, storniert beide */
function buUebPartner(r){if(!r||!r.ueb)return null;var sm={};bilRecsV243('buchung').forEach(function(x){if(x.storno&&x.storno.von)sm[x.storno.von]=1});return bilRecsV243('buchung').filter(function(x){return x.id!==r.id&&x.ueb&&x.ueb.id===r.ueb.id&&!x.storno&&!sm[x.id]})[0]||null}
var bilStornoGoV243=bilStornoGo;
bilStornoGo=function(id){var r=bilRec(id),p=buUebPartner(r);if(!p)return bilStornoGoV243.apply(this,arguments);
  var dat=($('#bilSDat')||{}).value||'',gr=(($('#bilSGrund')||{}).value||'').trim(),f=/^\d{4}-\d\d-\d\d$/.test(dat)?buUebSperre(buchCur(p),dat):'';if(f){var e=$('#bilErr');if(e)e.textContent=f;return}
  var da=bilRecsV243('buchung').length,x=bilStornoGoV243.apply(this,arguments);if(bilRecsV243('buchung').length>da)buIm(buchCur(p),function(){var s=bilStornoErzeugen(p,dat,gr);audit('Bilanz: Buchung '+p.nr+' storniert ('+s.nr+')')});return x};
/* Ist in der alten alles hinüber, bleibt auf 2269 der neuen nur noch die Kursdifferenz: Vorschlag zum Ausbuchen */
function buKursVorschlag(C,dazu){if(!buGetrennt()||buCur()!==buBuecher()[0].c||!buUebertraege().length)return;var h=todayISO(),rest=buAlteBuecher().some(function(b){return buIm(b.c,function(){return buSaldo(BU_VERR,bilJetzt())})!==0});if(rest)return;
  var c=buSaldo(BU_VERR,h);if(!c||C.K[BU_VERR]&&C.K[BU_VERR].inaktiv)return;var L=[];buZ(L,BU_VERR,c,'h');buZ(L,c>0?'6942':'6952',c,'s');dazu({k:'kd:'+h+':'+c,art:'kurs',d:h,t:uiWort('Kursdifferenz'),b:'',z:L,s:c+'||'+h})}
function buUebKnopf(){if(!buGetrennt()||buCur()!==buBuecher()[0].c||!buAlteBuecher().length)return '';return '<button type="button" class="btn" data-act="bw-ueb">Bestände übernehmen</button>'}
function buUebHinweis(){if(!buUebKnopf()||buUebertraege().length||buSet().uebNein)return '';var b=buAlteBuecher()[0],n=buBuecher()[0];
  return '<div class="note buhin nocur" style="margin-bottom:14px"><span class="notr">'+uiSatz('Seit @ gilt @. Die Bestände aus @ sind noch nicht übernommen.',esc(fmtDate(n.von)),esc(n.c),esc(b.c))+'</span><span style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-act="bw-ueb">Übernehmen</button><button type="button" class="btn sm ghost" data-act="bw-nein">Nicht nötig</button></span></div>'}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="bw-"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;var a=b.dataset.act;
  if(a==='bw-wahl'){buWaehle(b.dataset.v);if(b.dataset.t)BIL.tab=b.dataset.t;stay()}else if(a==='bw-ueb')buUebOeffnen();else if(a==='bw-ueb-ok')buUebBuchen();else if(a==='bw-nein'){if(!bilGesperrt()){buSetze(function(s){s.uebNein=1});stay()}}},false);
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!BUUE)return;if(t.id==='buUeD'||t.id==='buUeAlt'){var o=buUebLesen();if(t.id==='buUeAlt')o={alt:t.value};else{o={alt:o.alt,d:o.d,kurs:o.kurs}}if(!o.d||/^\d{4}-\d\d-\d\d$/.test(o.d))buUebOeffnen(o)}});
document.addEventListener('input',function(ev){var t=ev.target;if(t&&BUUE&&(t.id==='buUeK'||(t.dataset&&t.dataset.ue)))buUebLive()});
(function(){try{var st=document.createElement('style');st.textContent='.buue{border:1px solid var(--line);border-radius:14px;overflow:hidden}.buue-z{display:flex;align-items:center;gap:12px;padding:8px 14px;min-height:56px}.buue-z+.buue-z{border-top:1px solid var(--line)}.buue-t{flex:1;min-width:0}.buue-t b{display:block;font-weight:500;overflow-wrap:anywhere}.buue-t small{color:var(--ink-3);font-size:13px}.buue-z input{flex:0 0 128px;width:128px;min-height:44px;padding:8px 10px;border:1.5px solid var(--line-strong);border-radius:12px;background:var(--field);color:var(--ink);font:inherit;font-size:16px;text-align:end}';document.head.appendChild(st)}catch(e){}})();
buVorschlaege=buInBuch(buVorschlaege);

