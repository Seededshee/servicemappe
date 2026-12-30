/* ⟪Baustein mail2241⟫ */
/* ===== 2.24.1: E-Mails nach Kunde und Auftrag =====
   Linke Spalte nur noch mit Ordnern, die etwas Eigenes zeigen (Posteingang, Ungelesen, Mit Anhängen, Gesendet,
   Webseite und Shop). «Kunden», «Nicht zugeordnet» und «Erledigt» sind weg; als erledigt markierte E-Mails stehen
   wieder im Posteingang.
   Suche: findet auch über den zugeordneten Kunden (Name, Firma, Kundennummer) und Auftrag (Nummer). Unter dem
   Suchfeld stehen passende Kunden und Aufträge mit der Zahl ihrer E-Mails; antippen zeigt alle, auch die noch nicht
   zugeordneten von der Adresse des Kunden bzw. mit der Auftragsnummer. «Alle zuordnen» ordnet diese zu.
   Automatisch (auch für ältere E-Mails, sobald ein Kunde, eine Adresse oder ein Auftrag dazukommt): Antwort auf eine
   E-Mail der App, Absender- oder Antwortadresse eines Kunden, Auftragsnummer im Betreff, beim bekannten Kunden auch
   im Text. Was jemand von Hand zugeordnet oder gelöst hat, bleibt so.
   Von Hand: in der E-Mail ein Suchfeld für Kunde oder Auftrag, Vorschläge (gleiche Firmen-Domain, Name, Auftrags-
   nummer im Text); nach dem Kunden gleich dessen Aufträge zum Antippen. */
(function(){var st=document.createElement('style');st.textContent=
  '.mzvor{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}'+
  '.mzchip{display:inline-flex;align-items:center;gap:6px;max-width:100%;min-height:36px;padding:5px 12px;border:1px solid var(--line-strong);border-radius:999px;background:var(--surface);color:var(--ink);font:inherit;font-size:14px;cursor:pointer;text-align:start}'+
  '.mzchip:hover{background:var(--surface-2)}.mzchip.on{background:var(--accent);border-color:var(--accent);color:var(--surface)}'+
  '.mzchip svg{width:17px;height:17px;flex:none}.mzchip>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.mzchip i{font-style:normal;font-size:12px;font-weight:600;min-width:20px;padding:1px 6px;border-radius:999px;background:var(--surface-2);color:var(--ink-2);text-align:center}'+
  '.mzfilter{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 10px;padding:6px 8px 6px 12px;border-radius:14px;background:var(--surface-2);font-size:15px}'+
  '.mzfilter>svg{width:19px;height:19px;flex:none;color:var(--ink-3)}.mzfilter b{font-weight:600}.mzfilter .btn{margin-left:auto}'+
  '.mzfilter .yxic{width:36px;height:36px}.mzfilter .yxic svg{width:19px;height:19px}'+
  '.yxtags>span.mzoffen{background:transparent;border:1px dashed var(--line-strong);color:var(--ink-3)}'+
  '.mzlab{margin:4px 0 6px;font-size:13px;color:var(--ink-3)}';
  document.head.appendChild(st)})();

var MZ={sig:'',am:0,done:{},lauf:false};
function mzLc(s){return String(s==null?'':s).trim().toLowerCase()}
function mzAdrMail(m){var L=[],a=mzLc(m&&m.von&&m.von.a),r=mzLc(m&&m.rt);if(a)L.push(a);if(r&&L.indexOf(r)<0)L.push(r);return L}
function mzNrRe(nr){return new RegExp('(^|[^0-9A-Za-z])'+String(nr).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^0-9A-Za-z])')}
function mzNrStark(nr){nr=String(nr||'');return nr.length>=6||/[^0-9]/.test(nr)}
function mzKName(k){return k?(kName(k)||kShort(k)):''}
/* Auftrag ohne Nummer (z. B. Anfrage): Art und Datum */
function mzALabel(a){if(a.nr)return '<span class="notr">'+esc(a.nr+(a.titel?' · '+a.titel:''))+'</span>';var d='';try{d=fmtDate(isoOf(a.createdAt||a.updatedAt))}catch(e){}
  return '<span><span>'+esc((typeof ART!=='undefined'&&ART[auftragArt(a)])||'Auftrag')+'</span> <span class="notr">'+esc((a.titel?a.titel+' · ':'')+d)+'</span></span>'}
/* Text, den die Suche durchsucht: Mail, Anhänge, zugeordneter Kunde und Auftrag */
function mzText(m){var k=m.kundeId?rec(m.kundeId):null,a=m.auftragId?rec(m.auftragId):null;
  return [peName(m.von),m.von&&m.von.a,m.betreff,m.text].concat((m.anh||[]).map(function(x){return x.name}),
    k?[kName(k),k.firma,k.kundenNr]:[],a?[a.nr,a.titel]:[]).join(' ').toLowerCase()}

/* ---------- Filter: alle E-Mails eines Kunden oder Auftrags ---------- */
function mzFilterFn(kf){if(!kf||!kf.id)return null;var x=rec(kf.id);if(!x||x.deleted)return null;
  if(kf.t==='k'){var em=mailsVon(x).map(function(m){return mzLc(m.a)}),A={};recs('auftrag').forEach(function(a){if(a.kundeId===x.id)A[a.id]=1});
    return function(m){if(m.kundeId===x.id||(m.auftragId&&A[m.auftragId]))return true;if(m.kundeId||m.auftragId||!em.length)return false;return mzAdrMail(m).some(function(a){return em.indexOf(a)>=0})}}
  if(kf.t==='a'){var nr=String(x.nr||''),re=nr.length>=4?mzNrRe(nr):null;
    return function(m){if(m.auftragId===x.id)return true;if(m.auftragId||!re)return false;if(m.kundeId&&x.kundeId&&m.kundeId!==x.kundeId)return false;
      var b=String(m.betreff||''),t=String(m.text||'').slice(0,20000);return (b.indexOf(nr)>=0&&re.test(b))||(t.indexOf(nr)>=0&&re.test(t))}}
  return null}
function mzZahl(kf){var F=mzFilterFn(kf);return F?peAlle().filter(F).length:0}
function mzOffen(kf,m){return kf.t==='a'?!m.auftragId:!m.kundeId&&!m.auftragId}

/* ---------- Treffer für Kunde und Auftrag ---------- */
function mzKundenTreffer(q,max){var w=mzLc(q).split(/\s+/).filter(Boolean);if(!w.length)return [];var out=[];
  recs('kunde').some(function(k){var tel='';try{tel=kTelText(k)}catch(e){}var t=[kName(k),k.firma,mailsText(k),k.kundenNr,k.ort,tel].join(' ').toLowerCase();
    if(w.every(function(x){return suchHat(t,x)}))out.push(k);return out.length>=(max||50)});
  return out}
function mzAuftragTreffer(q,max){var w=mzLc(q).split(/\s+/).filter(Boolean),z=mzLc(q).replace(/\s+/g,'');if(z.length<2)return [];var out=[];
  recs('auftrag').slice().sort(function(a,b){return (b.updatedAt||0)-(a.updatedAt||0)}).some(function(a){if(!a.nr)return false;
    var nr=String(a.nr).toLowerCase(),t=[nr,a.titel].join(' ').toLowerCase();
    if(nr.indexOf(z)>=0||w.every(function(x){return suchHat(t,x)}))out.push(a);return out.length>=(max||50)});
  return out}

/* ---------- Liste: Vorschläge unter der Suche, aktiver Filter ---------- */
function mzVorHTML(){if(!PE.suchen||PE.kf)return '';var q=String(PE.q||'').trim();if(q.length<2)return '';
  var K=mzKundenTreffer(q,12).map(function(k){return {t:'k',x:k,n:mzZahl({t:'k',id:k.id})}}).filter(function(o){return o.n>0}).sort(function(a,b){return b.n-a.n}).slice(0,4);
  var A=mzAuftragTreffer(q,4).map(function(a){return {t:'a',x:a,n:mzZahl({t:'a',id:a.id})}}).filter(function(o){return o.n>0}).slice(0,4);
  if(!K.length&&!A.length)return '';
  return '<div class="mzvor">'+K.concat(A).map(function(o){return '<button type="button" class="mzchip" data-act="mz-filter" data-t="'+o.t+'" data-id="'+esc(o.x.id)+'">'+
    (o.t==='k'?YI.leute+'<span class="notr">'+esc(mzKName(o.x))+'</span>':I.doc+'<span><span>Auftrag</span> <span class="notr">'+esc(o.x.nr||'')+'</span></span>')+'<i class="notr">'+o.n+'</i></button>'}).join('')+'</div>'}
function mzKopfHTML(){var o=PE.ordner||'eingang';if(o==='gesendet'||o==='web')return '';var kf=PE.kf;if(!kf)return mzVorHTML();
  var x=rec(kf.id),F=mzFilterFn(kf);if(!x||!F){PE.kf=null;return mzVorHTML()}
  var L=peAlle().filter(F);if(PE.konto)L=L.filter(function(m){return m.konto===PE.konto});var offen=L.filter(function(m){return mzOffen(kf,m)}).length;
  return '<div class="mzfilter">'+(kf.t==='k'?YI.leute+'<span>Kunde:</span> <b class="notr">'+esc(mzKName(x))+'</b>':I.doc+'<span>Auftrag:</span> <b class="notr">'+esc(x.nr||'')+'</b>')+
    '<button type="button" class="yxic" data-act="mz-filter-weg" aria-label="Filter entfernen">'+YI.x+'</button>'+
    (offen?'<button type="button" class="btn sm primary" data-act="mz-alle"><span>Alle zuordnen</span> <span class="notr">('+offen+')</span></button>':'')+'</div>'}
function mzAlleZuordnen(){var kf=PE.kf,F=mzFilterFn(kf);if(!F)return 0;var x=rec(kf.id),n=0;
  peAlle().filter(F).forEach(function(m){if(PE.konto&&m.konto!==PE.konto)return;if(!mzOffen(kf,m))return;
    if(kf.t==='k'){m.kundeId=x.id}else{m.auftragId=x.id;if(x.kundeId)m.kundeId=x.kundeId;peAnAuftrag(m)}
    m.zuHand=Date.now();touch(m,{meta:true,now:true});n++});
  return n}

/* ---------- Automatisch zuordnen, auch ältere E-Mails ---------- */
function mzSig(){var n=0,t=0;recs('kunde').forEach(function(k){n++;t=Math.max(t,k.updatedAt||0)});recs('auftrag').forEach(function(a){n++;t=Math.max(t,a.updatedAt||0)});
  recs('kontakt').forEach(function(c){n++;t=Math.max(t,c.updatedAt||0)});return n+'|'+t}
function mzAuto(){if(!Auth.unlocked)return 0;try{if(!pMail())return 0}catch(e){return 0}
  var sig=mzSig();if(sig!==MZ.sig){MZ.sig=sig;MZ.done={}}
  var M=recs('mailin').filter(function(m){return !m.zuHand&&!m.auftragId&&!MZ.done[m.id]});if(!M.length)return 0;
  var K={},C={},OUT={},IN={},AK={},AU=[];
  recs('kunde').forEach(function(k){mailsVon(k).forEach(function(m){var e=mzLc(m.a);(K[e]=K[e]||[]).push(k.id)})});
  recs('kontakt').forEach(function(c){mailsVon(c).forEach(function(m){var e=mzLc(m.a);(C[e]=C[e]||[]).push(c.id)})});
  recs('mailout').forEach(function(o){if(o.msgid)OUT[o.msgid]=o});
  recs('mailin').forEach(function(o){if(o.msgid&&(o.kundeId||o.auftragId))IN[o.msgid]=o});
  recs('auftrag').forEach(function(a){if(!a.nr||String(a.nr).length<4)return;AU.push(a);if(a.kundeId)(AK[a.kundeId]=AK[a.kundeId]||[]).push(a)});
  var n=0;
  M.forEach(function(m){MZ.done[m.id]=1;var vK=m.kundeId||null,vA=m.auftragId||null,vC=m.kontaktId||null;
    if(!m.kundeId){
      var ids=[m.irt].concat(m.refs||[]).filter(Boolean);
      for(var i=0;i<ids.length&&!m.kundeId&&!m.auftragId;i++){var q=OUT[ids[i]]||IN[ids[i]];if(q&&q.id!==m.id){if(q.kundeId&&rec(q.kundeId))m.kundeId=q.kundeId;if(q.auftragId&&rec(q.auftragId))m.auftragId=q.auftragId}}
      var A=mzAdrMail(m);
      for(var j=0;j<A.length&&!m.kundeId;j++){var L=K[A[j]];if(L&&L.length===1)m.kundeId=L[0]}
      if(!m.kundeId&&!m.kontaktId)for(var j2=0;j2<A.length;j2++){var L2=C[A[j2]];if(L2&&L2.length===1){m.kontaktId=L2[0];break}}}
    if(!m.auftragId){var b=String(m.betreff||''),t=String(m.text||'').slice(0,20000),hit=null,cnt=0;
      (m.kundeId?(AK[m.kundeId]||[]):/\d/.test(b)?AU:[]).forEach(function(a){var nr=String(a.nr),inB=b.indexOf(nr)>=0,inT=!!m.kundeId&&t.indexOf(nr)>=0;if(!inB&&!inT)return;
        var re=mzNrRe(nr);if((inB&&re.test(b))||(inT&&re.test(t))){cnt++;hit=a}});
      if(cnt===1&&(!m.kundeId||!hit.kundeId||hit.kundeId===m.kundeId)){m.auftragId=hit.id;if(!m.kundeId&&hit.kundeId)m.kundeId=hit.kundeId}}
    if((m.kundeId||null)!==vK||(m.auftragId||null)!==vA||(m.kontaktId||null)!==vC){if(m.auftragId&&m.auftragId!==vA)peAnAuftrag(m);touch(m,{meta:true});n++}});
  return n}
function mzNeuZeichnen(){var c=document.getElementById('yxInhalt');if(c&&S.tab==='mail'){c.innerHTML=yxInhaltHTML();try{uiApply(c)}catch(e){}}else{try{peZeichnen()}catch(e){}}}
function mzAutoBald(){if(MZ.lauf||Date.now()-MZ.am<15000&&MZ.sig===mzSig())return;MZ.lauf=true;
  try{MZ.am=Date.now();if(mzAuto())mzNeuZeichnen()}catch(e){console.warn(e)}finally{MZ.lauf=false}}
var peAbrufenV241=peAbrufen;peAbrufen=async function(){var r=await peAbrufenV241.apply(this,arguments);try{MZ.am=Date.now();if(mzAuto())mzNeuZeichnen()}catch(e){console.warn(e)}return r};
/* ungelesen zählt, egal ob früher als erledigt markiert */
peNeuZahl=function(){try{if(!pMail())return 0}catch(e){return 0}var n=0;recs('mailin').forEach(function(m){if(!m.gelesen&&peSichtbar(m))n++});return n};

/* ---------- Von Hand: Kunde oder Auftrag suchen, Vorschläge, Aufträge des Kunden ---------- */
var MZ_FREI=['gmail','googlemail','yahoo','ymail','hotmail','outlook','live','msn','icloud','me','mac','aol','gmx','web','t-online','freenet','bluewin','sunrise','hispeed','yandex','ya','mail','inbox','bk','list','rambler','proton','protonmail','pm','tutanota','tuta','zoho','seznam','centrum','email','post','azet','zoznam','wp','o2','onet','interia','abv','libero','virgilio','tiscali','orange','free','laposte','sfr','wanadoo','naver','daum','hanmail','qq','163','126','sina','rediffmail','ukr','i','bigpond','optusnet','shaw','rogers','comcast','verizon','att','btinternet','sky','virginmedia','ziggo','kpnmail','planet','telenet','skynet','gmx','vodafone','arcor','posteo','mailbox','hey','fastmail'];
function mzDomain(a){var d=String(a||'').split('@')[1]||'';d=d.toLowerCase();var t=d.split('.');if(t.length<2)return '';return MZ_FREI.indexOf(t[t.length-2])>=0||MZ_FREI.indexOf(t[0])>=0?'':d}
function mzVorschlaege(m){var out=[],seen={},add=function(t,x){if(!x||seen[x.id]||out.length>=5)return;seen[x.id]=1;out.push({t:t,x:x})};
  var d=mzDomain(m.von&&m.von.a),nm=mzLc(peName(m.von)),b=String(m.betreff||''),t=String(m.text||'').slice(0,20000);
  recs('auftrag').forEach(function(a){var nr=String(a.nr||'');if(nr.length<4||(b.indexOf(nr)<0&&t.indexOf(nr)<0))return;var re=mzNrRe(nr);if(re.test(b)||(mzNrStark(nr)&&re.test(t)))add('a',a)});
  recs('kunde').forEach(function(k){if(d&&mailsVon(k).some(function(m){return mzLc(m.a).split('@')[1]===d})){add('k',k);return}
    var vn=mzLc(k.vorname),nn=mzLc(k.nachname),fi=mzLc(k.firma);
    if(nm&&((nn.length>1&&vn.length>1&&nm.indexOf(nn)>=0&&nm.indexOf(vn)>=0)||(fi.length>2&&nm.indexOf(fi)>=0)))add('k',k)});
  return out}
function mzChip(o,akt){return '<button type="button" class="mzchip" data-act="'+(o.t==='k'?'mz-k':'mz-a')+'" data-id="'+esc(o.x.id)+'">'+
  (o.t==='k'?YI.leute+'<span class="notr">'+esc(mzKName(o.x))+'</span>':I.doc+'<span><span>Auftrag</span> <span class="notr">'+esc(o.x.nr||'')+'</span></span>')+'</button>'}
peZuWahl=function(id){var m=rec(id),box=document.getElementById('peZuWahl');if(!m||!box)return;
  var k=m.kundeId?rec(m.kundeId):null,h='<div class="pesuche">';
  if(k){var A=auftraegeOf(k,false).slice(0,12);
    if(A.length)h+='<div class="mzlab">Auftrag</div><div class="mzvor"><button type="button" class="mzchip'+(!m.auftragId?' on':'')+'" data-act="mz-an" data-id=""><span>Ohne Auftrag</span></button>'+
      A.map(function(a){return '<button type="button" class="mzchip'+(m.auftragId===a.id?' on':'')+'" data-act="mz-an" data-id="'+esc(a.id)+'">'+I.doc+mzALabel(a)+'</button>'}).join('')+'</div>'}
  else{var V=mzVorschlaege(m);if(V.length)h+='<div class="mzlab">Vorschläge</div><div class="mzvor">'+V.map(function(o){return mzChip(o)}).join('')+'</div>'}
  h+='<label class="fld" style="margin-top:6px"><span class="lab">Kunde oder Auftrag suchen</span><input id="mzQ" type="search" autocomplete="off" placeholder="Name, Firma, E-Mail, Auftrags-Nr. …"></label><div class="kmhits" id="mzH" hidden></div>'+
    '<div class="actions" style="margin-top:8px"><button type="button" class="btn sm" data-act="pe-kneu" data-id="'+esc(id)+'">Als neuen Kunden erfassen</button>'+
    (m.kundeId||m.auftragId?'<button type="button" class="btn sm ghost" data-act="pe-zu-weg" data-id="'+esc(id)+'">Zuordnung lösen</button>':'')+'</div></div>';
  box.innerHTML=h;try{uiApply(box)}catch(e){}
  if(!k){var q=document.getElementById('mzQ');if(q)setTimeout(function(){try{q.focus()}catch(e){}},30)}};
/* Nach dem Zuordnen: weitere E-Mails derselben Adresse anbieten */
function mzGleicheAdr(m){var A=mzAdrMail(m);if(!A.length||!m.kundeId)return [];
  return peAlle().filter(function(x){return x.id!==m.id&&!x.kundeId&&!x.auftragId&&mzAdrMail(x).some(function(a){return A.indexOf(a)>=0})})}
var peZuHTMLV241=peZuHTML;peZuHTML=function(m){var h=peZuHTMLV241.apply(this,arguments);try{var L=mzGleicheAdr(m);
    if(L.length){var i=h.lastIndexOf('</div><div id="peZuWahl">');if(i>=0)h=h.slice(0,i)+'<button type="button" class="btn sm" data-act="mz-adr" data-id="'+esc(m.id)+'"><span>Auch die anderen E-Mails dieser Adresse zuordnen</span> <span class="notr">('+L.length+')</span></button>'+h.slice(i)}}catch(e){}
  return h};
document.addEventListener('input',function(ev){var t=ev.target;if(!t||t.id!=='mzQ')return;var box=document.getElementById('mzH');if(!box)return;var q=String(t.value||'').trim();
  if(q.length<2){box.hidden=true;box.innerHTML='';return}
  var K=mzKundenTreffer(q,6),A=mzAuftragTreffer(q,6);box.hidden=!(K.length||A.length);
  box.innerHTML=K.map(function(k){return '<button type="button" data-act="mz-k" data-id="'+esc(k.id)+'"><b class="notr">'+esc(mzKName(k))+'</b><small class="notr">'+esc([k.kundenNr,k.email,k.ort].filter(Boolean).join(' · '))+'</small></button>'}).join('')+
    A.map(function(a){var k=a.kundeId?rec(a.kundeId):null;return '<button type="button" data-act="mz-a" data-id="'+esc(a.id)+'"><b><span>Auftrag</span> <span class="notr">'+esc(a.nr||'')+'</span></b><small class="notr">'+esc([a.titel,mzKName(k)].filter(Boolean).join(' · '))+'</small></button>'}).join('');
  try{uiApply(box)}catch(e){}});
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="mz-"]');if(!b||b.disabled||!Auth.unlocked)return;var a=b.dataset.act;ev.preventDefault();ev.stopPropagation();
  if(a==='mz-filter'){try{nvMerk()}catch(e){}PE.kf={t:b.dataset.t==='a'?'a':'k',id:b.dataset.id};PE.q='';PE.suchen=false;PE.zeigen=40;stay();var mn=document.querySelector('.main');if(mn)mn.scrollTop=0;return}
  if(a==='mz-filter-weg'){try{nvMerk()}catch(e){}PE.kf=null;PE.zeigen=40;stay();return}
  if(a==='mz-alle'){var n=mzAlleZuordnen();toast('E-Mails zugeordnet: '+n);stay();return}
  var z=document.querySelector('[data-act="pe-zu"]'),m=z?rec(z.dataset.id):null;
  if(a==='mz-adr'){var m0=rec(b.dataset.id);if(!m0||!m0.kundeId)return;var L=mzGleicheAdr(m0);L.forEach(function(x){x.kundeId=m0.kundeId;x.zuHand=Date.now();touch(x,{meta:true,now:true})});
    toast('E-Mails zugeordnet: '+L.length);b.remove();try{peZeichnen()}catch(e){}return}
  if(!m)return;
  if(a==='mz-k'){var k=rec(b.dataset.id);if(!k)return;peSetzen(m,k.id,m.auftragId&&rec(m.auftragId)&&rec(m.auftragId).kundeId===k.id?m.auftragId:null);toast('Zugeordnet');
    if(auftraegeOf(k,false).length)peZuWahl(m.id);return}
  if(a==='mz-a'){var au=rec(b.dataset.id);if(!au)return;peSetzen(m,au.kundeId||m.kundeId,au.id);toast('Zugeordnet');return}
  if(a==='mz-an'){peSetzen(m,m.kundeId,b.dataset.id||null);toast('Zugeordnet');return}},true);

/* ---------- Rundschreiben: je Paket direkt über das Konto oder mit der Mail-App (Wunsch 19.12.: «beides») ---------- */
function rsKonten(){try{return ekAlle().filter(function(k){return ekGehoertMir(k)&&e2Nutzbar(k)})}catch(e){return []}}
function rsKonto(){var K=rsKonten(),sel=document.getElementById('kmRsVon'),v=sel?String(sel.value||''):'';return K.filter(function(k){return k.id===v})[0]||K[0]||null}
var RS={fertig:{}};
var kmRsNeuV241=kmRsNeu;kmRsNeu=function(){var K=rsKonten();if(!K.length)return kmRsNeuV241.apply(this,arguments);
  var L=kmRsListe(),n=document.getElementById('kmRsN'),p=document.getElementById('kmRsPak'),f=document.getElementById('kmRsOrtF');if(f)f.style.display=KM_RS.ziel==='ort'?'':'none';
  if(n)n.textContent=L.length===1?'1 Empfänger':L.length+' Empfänger';if(!p)return;
  if(!L.length){p.innerHTML='<p class="hint">Keine Empfänger mit dieser Auswahl.</p>';return}
  var von=K.length>1?'<label class="fld" style="margin:0 0 8px"><span class="lab">Von</span><select id="kmRsVon">'+K.map(function(k){return '<option value="'+esc(k.id)+'" class="notr">'+esc(k.adresse)+'</option>'}).join('')+'</select></label>':'';
  var pak=Math.ceil(L.length/40),h='',erst=-1;for(var i=0;i<pak;i++){if(!RS.fertig[i]&&erst<0)erst=i}
  for(var j=0;j<pak;j++){var a=j*40+1,b=Math.min(L.length,(j+1)*40),dn=!!RS.fertig[j];
    h+='<div class="rspak"><span>Paket '+(j+1)+' ('+a+'–'+b+')</span><button type="button" class="btn sm'+(j===erst?' primary':'')+'" data-act="km-rs-direkt" data-i="'+j+'"'+(dn?' disabled':'')+'>'+I.mail+'Senden</button>'+
      '<button type="button" class="btn sm" data-act="km-rs-go" data-i="'+j+'"'+(dn?' disabled':'')+'>Mit Mail-App senden</button></div>'}
  p.innerHTML=von+'<p class="hint" style="margin:0 0 6px">Jedes Paket einzeln senden: direkt über das Konto oder mit der Mail-App.</p>'+h;try{uiApply(p)}catch(e){}};
(function(){var st=document.createElement('style');st.textContent='.rspak{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 6px}.rspak>span{min-width:120px;flex:1}';document.head.appendChild(st)})();
function rsErledigt(i){RS.fertig[i]=1;[].forEach.call(document.querySelectorAll('[data-act="km-rs-direkt"][data-i="'+i+'"],[data-act="km-rs-go"][data-i="'+i+'"]'),function(x){x.disabled=true;x.classList.remove('primary')});
  var nx=document.querySelector('[data-act="km-rs-direkt"][data-i="'+(i+1)+'"]');if(nx&&!nx.disabled)nx.classList.add('primary')}
var kmRsDialogV241=kmRsDialog;kmRsDialog=function(){RS.fertig={};return kmRsDialogV241.apply(this,arguments)};
var kmRsGoV241=kmRsGo;kmRsGo=function(i){var r=kmRsGoV241.apply(this,arguments);try{var s=(document.getElementById('kmRsSubj')||{}).value||'';if(s.trim()&&kmRsListe().slice(i*40,(i+1)*40).length)rsErledigt(i)}catch(e){}return r};
async function kmRsDirekt(i){var L=kmRsListe().slice(i*40,(i+1)*40);if(!L.length)return;var s=(document.getElementById('kmRsSubj')||{}).value||'',b=(document.getElementById('kmRsBody')||{}).value||'';
  if(!s.trim()){toast('Bitte einen Betreff eintragen.');return}var k=rsKonto();if(!k){kmRsGo(i);return}if(EG.senden)return;
  var btn=document.querySelector('[data-act="km-rs-direkt"][data-i="'+i+'"]');if(btn){btn.disabled=true;btn.textContent='Wird gesendet …'}EG.senden=true;
  try{var bcc=L.map(function(x){return String(x.email).trim()}).filter(Boolean);
    var r=await ekRuf('a=mail-senden',{key:true,body:{konto:k.id,an:[k.adresse],cc:[],bcc:bcc,betreff:s,text:b,anhaenge:[]},timeout:420000});
    var v={from:k.adresse,to:k.adresse,cc:'',bcc:bcc.join(','),subject:s,body:b};KM.ctx={};KM.tpl='rundschreiben';
    var m=kmLog(v,'Rundschreiben (BCC)',[]);if(m){m.konto=k.id;if(r&&r.msgid)m.msgid=String(r.msgid).slice(0,200);touch(m,{now:true})}
    audit('Rundschreiben «'+s+'»: Paket '+(i+1)+' mit '+bcc.length+' Empfängern über '+k.adresse+' gesendet');
    if(btn)btn.innerHTML=I.mail+'Senden';rsErledigt(i);toast('Gesendet.')}
  catch(x){toast(egFehlerText(x));if(btn){btn.disabled=false;btn.innerHTML=I.mail+'Senden'}}
  finally{EG.senden=false}}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="km-rs-direkt"]');if(!b||b.disabled||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();kmRsDirekt(+b.dataset.i||0)},true);

