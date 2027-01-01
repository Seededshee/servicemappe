/* ⟪Baustein nummern243⟫ */
/* ===== 2.43: Eigene Seite «Nummern» (Admin › Firma › Nummern) =====
   Bisher liess sich nur das «R» der Rechnung ändern. Jetzt steht jede Art von Nummer auf einer Seite, mit Beispiel: was davor steht, ab welcher Zahl
   gezählt wird und was dahinter steht. Der Kern ist immer die fünfstellige Auftragsnummer, darum gehören K-00043, R-00043 und M-R-00043 sichtbar zusammen.
   Gespeichert in den Einstellungen der Firma: nrT={art:{v:'davor',h:'dahinter'}}; für die Rechnung weiterhin auch rechnungPrefix, damit ältere Geräte
   dieselbe Nummer bilden. Frühere Zeichen vor und hinter der Auftragsnummer merkt sich nrT.alt: So bleibt die Zahl darin auch später erkennbar. */
var NR_ART=[['auftrag','Auftrag','',''],['eu','Erste Übersicht','Ü',''],['kv','Kostenvoranschlag','K',''],['rechnung','Rechnung','R',''],['teil','Teilrechnung',null,'T'],['vz','Zahlungseinladung','Z',''],['gez','Gezahlt','GEZ',''],['gutschrift','Gutschrift','G',''],['mahnung','Mahnung','M',''],['verkauf','Verkauf im Laden','V',''],['kunde','Kunde',null,null],['buchung','Buchung','B',null]],
  NR_BD={eu:'eu',verkauf:'laden',buchung:'bil'},NR_GR=[['Aufträge',['auftrag','eu','kv']],['Rechnungen',['rechnung','teil','vz','gez','gutschrift','mahnung','verkauf']],['Kunden und Buchhaltung',['kunde','buchung']]],NR_MAXL=6;
function nrDef(art){return NR_ART.filter(function(x){return x[0]===art})[0]||['','','','']}
function nrT(){var t=null;try{t=settings().nrT}catch(e){}return t&&typeof t==='object'?t:{}}
/* Was steht bei dieser Art davor und dahinter? */
function nrTeil(art){var D=nrDef(art),o=nrT()[art]||{},v=o.v!=null?o.v:D[2],h=o.h!=null?o.h:D[3];if(art==='rechnung'&&o.v==null)v=settings().rechnungPrefix||'R';return {v:String(v==null?'':v),h:String(h==null?'':h)}}
function nrRein(s,nurB){return String(s||'').toUpperCase().replace(nurB?/[^A-Z]/g:/[^\p{L}\d._]/gu,'').slice(0,nurB?3:NR_MAXL)}
function nrBau(art,kern,kenn){var t=nrTeil(art);return (t.v?t.v+'-':'')+kern+(t.h?'-'+t.h:'')+(kenn?'-'+kenn:'')}
/* Auftragsnummern: Kern erkennen, auch mit früheren Zeichen davor und dahinter */
var NR_RX={k:'',rx:null,v:null,h:null};
function nrRx(){var T=nrT(),t=nrTeil('auftrag'),A=Array.isArray(T.alt)?T.alt:[],k=JSON.stringify([t,A]);if(NR_RX.k===k)return NR_RX;function q(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
  function L(f,st){var da={},o=[];st.concat([t[f]],A.map(function(x){return x&&x[f]})).forEach(function(s){s=String(s||'');if(s&&!da[s]){da[s]=1;o.push(q(s))}});return o.sort(function(a,b){return b.length-a.length}).join('|')}
  var V=L('v',['A']),H=L('h',[]);NR_RX={k:k,rx:new RegExp('^(?:(?:'+V+')-)?(\\d{5})'+(H?'(?:-(?:'+H+'))?':'')+'$'),v:new RegExp('^(?:'+V+')-(?=\\d{5}(?!\\d))'),h:H?new RegExp('(\\d{5}(?:-\\d{1,2})?)-(?:'+H+')$'):null};return NR_RX}
function nrRumpf(nr){var s=String(nr||'').trim(),R=nrRx();s=s.replace(R.v,'');return R.h?s.replace(R.h,'$1'):s}
nrPad=function(n){return nrBau('auftrag',('00000'+Math.max(0,n|0)).slice(-5))};
nrZiffern=function(a){var m=nrRx().rx.exec(String(a&&a.nr||'').trim().toUpperCase());return m?m[1]:''};
nrUsed=function(){var used={},max=0;recs('auftrag').forEach(function(a){var z=nrZiffern(a);if(z){var n=+z;used[n]=1;if(n>max)max=n}});return {used:used,max:max}};
nrBasis=function(nr){return nrRumpf(nr).replace(/^[A-Za-z]+[-\s]*/,'')};
var normNrV243=normNr;normNr=function(v){var s=String(v||'').trim().toUpperCase();return s&&nrRx().rx.test(s)&&!/^\d{1,5}$/.test(s)?s:normNrV243.apply(this,arguments)};
docNummer=function(typ,nr,kenn){nr=nrRumpf(nr);if(!nr)return '';if(!typ)return nr+(kenn?'-'+kenn:'');return nrBau(typ,nr,kenn)};
/* Ist das Dokument schon erstellt, gilt die Nummer, die darauf steht */
function docNrVon(a,typ,feld,sonst){try{for(var D=(a&&a.docs)||[],i=D.length-1;i>=0;i--)if(D[i].typ===typ&&D[i].snap&&D[i].snap[feld])return D[i].snap[feld]}catch(e){}return sonst}
/* Teilrechnung: Der Buchstabe steht bei der Teilrechnung, damit sie ihn behält */
function trBst(a,i){var x=teilrechnungen(a)[i];return String(x&&x.bst||'T')}

/* ---------- Buchstabe für den Inhalt und die Teile einer getrennten Rechnung ---------- */
function nrInhaltAn(){return !!(nrT().inhalt&&nrT().inhalt.an)}
function nrBuchst(k){var D={i:'I',s:'S',v:'V',d:'D',p:'P'},o=nrT().inhalt||{};return o[k]||D[k]}
function nrKennW(k){return k?({I:nrBuchst('i'),S:nrBuchst('s'),V:nrBuchst('v')})[k]||k:''}

/* ---------- Seite ---------- */
function nrBeispiel(art){var a=nrZiffern({nr:naechsteNr()})||'00001';
  if(art==='auftrag')return naechsteNr();if(art==='kunde')return naechsteKundenNr();if(art==='verkauf')return vkNr();if(art==='mahnung')return docNummer('mahnung',nrBau('rechnung',a));
  if(art==='teil')return nrBau('rechnung',a)+'-'+nrTeil('teil').h+'1';if(art==='buchung'){try{return buNrBeispiel()}catch(e){return nrTeil('buchung').v+String(new Date().getFullYear()).slice(2)+'-0001'}}
  var k=nrInhaltAn()&&/^(eu|kv|rechnung|gutschrift|vz|gez)$/.test(art)?nrBuchst('i'):'';return nrBau(art,a,k)}
function nummernHTML(){var an=nrInhaltAn(),ge=reTeilenEin(),a=nrZiffern({nr:naechsteNr()})||'00001',re=nrBau('rechnung',a);
  return '<div class="card" id="nrKarte"><h2>Nächste Nr.</h2>'+NR_GR.map(function(g){var K=g[1].filter(function(k){return !NR_BD[k]||braucht(NR_BD[k])});return '<h3 class="sub3">'+(g[0]==='Kunden und Buchhaltung'&&K.length<2?'Kunden':g[0])+'</h3>'+zl(K.map(function(k){return {act:'nr-art',d:{k:k},t:nrDef(k)[1],w:esc(nrBeispiel(k)),roh:1}}))}).join('')+
      '<p class="hint" data-kurz="0" style="margin:0">Antippen und ändern, was davor und dahinter steht. Gezeigt ist die nächste Nummer. Was schon eine Nummer hat, behält sie.</p></div>'+
    (!hatSg()&&!an?'':'<div class="card" id="nrInhalt"><h2>Buchstabe für den Inhalt</h2>'+zl(['<label class="zlz schz"><span class="zl-t"><span>Buchstabe anhängen</span><small>'+('<span>Beispiel</span>: <span class="notr">'+esc(re+'-'+nrBuchst('i'))+'</span>')+'</small></span><input type="checkbox" class="sw" data-nrinh="1"'+(an?' checked':'')+'></label>'].concat(an?[['i',braucht('montage')?'Arbeit und Installation':'Arbeit']].concat(brMulti()?[['s','Audio'],['v','TV/Video']]:[]).map(function(x){return {act:'nr-bst',d:{k:x[0]},t:x[1],w:esc(nrBuchst(x[0])),roh:1}}):[]))+
      '<p class="hint" data-kurz="0" style="margin:0">Steht hinter der Nummer von Kostenvoranschlag, Rechnung und Gutschrift. Gemischtes bekommt keinen.</p></div>')+
    (ge?'<div class="card" id="nrGeteilt"><h2>Getrennte Rechnungen</h2>'+zl([['d','Arbeit'],['p','Material']].map(function(x){return {act:'nr-bst',d:{k:x[0]},t:x[1],w:esc(re+'-'+nrBuchst(x[0])),roh:1}}))+'</div>':'')+
    '<div class="card" id="nrSelbst"><h2>Das hängt die App selbst an</h2>'+zl([{t:'Zweite Rechnung zum selben Auftrag',w:esc(nrBau('rechnung',a+'-2')),roh:1},{t:'Neue Rechnung nach einer Stornierung',w:esc(re+'-K1'),roh:1}])+'</div>'}
var NRD=null;
function nrArtDialog(art){var D=nrDef(art),t=nrTeil(art),h='<h2>'+D[1]+'</h2>';NRD={art:art};
  function f(id,l,v,hint,mx){return '<div class="fld"><label class="lab" for="'+id+'">'+l+'</label><input id="'+id+'" value="'+esc(v)+'" maxlength="'+(mx||NR_MAXL)+'" autocapitalize="characters" autocomplete="off" spellcheck="false">'+(hint?'<span class="fhint">'+hint+'</span>':'')+'</div>'}
  if(art==='kunde')h+=f('nrK','Nächste Kunden-Nr.',naechsteKundenNr(),'Danach zählt die App von selbst weiter. Der Teil vor der Zahl ist frei, zum Beispiel K- oder 2027-.',24);
  else{h+='<div class="grid">'+(D[2]!=null?f('nrV','Davor',t.v,''):'')+(D[3]!=null?f('nrH',art==='teil'?'Buchstabe dahinter':'Dahinter',t.h,'',art==='teil'?3:NR_MAXL):'')+'</div>';
    if(art==='auftrag')h+='<div class="fld" style="margin-top:12px"><label class="lab" for="nrS">Startnummer (ab wann fortlaufend)</label><input id="nrS" type="number" step="1" min="1" max="'+NR_MAX+'" inputmode="numeric" value="'+esc(settings().nrStart)+'"><span class="fhint">Gibt es schon höhere Nummern, zählt die App dort weiter. Nach 99999 beginnt sie von vorne.</span></div>'}
  h+='<p class="nrbsp"><span>Beispiel</span>: <b class="notr" id="nrBsp"></b></p><p class="err" id="nrErr" role="alert"></p><div class="foot">'+(art==='kunde'?'':'<button class="btn" data-act="nr-std">Vorgabe</button>')+'<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="nr-ok">Speichern</button></div>';
  openDialog(h,{center:true});nrLive()}
function nrBstDialog(k){NRD={bst:k};var N={i:'Arbeit und Installation',s:'Audio',v:'TV/Video',d:'Arbeit',p:'Material'};
  openDialog('<h2>'+N[k]+'</h2><div class="fld"><label class="lab" for="nrB">Buchstabe</label><input id="nrB" value="'+esc(nrBuchst(k))+'" maxlength="3" autocapitalize="characters" autocomplete="off" spellcheck="false"></div><p class="nrbsp"><span>Beispiel</span>: <b class="notr" id="nrBsp"></b></p><p class="err" id="nrErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="nr-ok">Speichern</button></div>',{center:true});nrLive()}
function nrEing(){var v=$('#nrV'),h=$('#nrH');return {v:v?nrRein(v.value):null,h:h?nrRein(h.value,NRD.art==='teil'):null}}
/* Beispiel, während man schreibt */
function nrLive(){var b=$('#nrBsp');if(!b||!NRD)return;if(NRD.bst){b.textContent=nrBau('rechnung',nrZiffern({nr:naechsteNr()})||'00001')+'-'+(nrRein($('#nrB').value,true)||'…');return}
  if(NRD.art==='kunde'){b.textContent=String($('#nrK').value||'').trim();return}var E=nrEing(),T=nrT(),alt=T[NRD.art],p=settings().rechnungPrefix;b.textContent=nrProbe(NRD.art,E,function(){return nrBeispiel(NRD.art)})}
function nrProbe(art,E,fn){var s=settings,T=Object.assign({},nrT());T[art]={v:E.v==null?undefined:E.v,h:E.h==null?undefined:E.h};settings=function(){var o=s.apply(this,arguments);o.nrT=T;return o};NR_RX.k='';try{return fn()}finally{settings=s;NR_RX.k=''}}
function nrSpeichern(){var e=$('#nrErr'),s=settings(),T=Object.assign({},nrT());if(!NRD||!isAdmin())return;
  if(NRD.bst){var c=nrRein($('#nrB').value,true),o=Object.assign({},T.inhalt||{});if(!c){e.textContent='Bitte einen Buchstaben eintragen.';return}var A={i:'sv',s:'iv',v:'is',d:'p',p:'d'}[NRD.bst].split('');if(A.some(function(k){return nrBuchst(k)===c})){e.textContent='Dieser Buchstabe ist schon vergeben.';return}o[NRD.bst]=c;T.inhalt=o;s.nrT=T;saveSettings(s);nrFertig();return}
  if(NRD.art==='kunde'){var v=String($('#nrK').value||'').trim();if(!/\d$/.test(v)){e.textContent='Die Nummer muss mit einer Zahl enden, z. B. K-0001.';return}
    if(v!==naechsteKundenNr()&&recs('kunde').some(function(k){return String(k.kundenNr||'').trim().toLowerCase()===v.toLowerCase()})){e.textContent='Diese Nummer ist schon vergeben.';return}
    s.knrStart=v;saveSettings(s);var n=naechsteKundenNr();nrFertig(n===v?'':'Höhere Nummern sind schon vergeben. Weiter geht es mit '+n+'.');return}
  var E=nrEing(),art=NRD.art,alt=nrTeil(art);
  if(art==='teil'&&(!E.h||E.h==='K')){e.textContent=E.h?'K steht schon für die neue Rechnung nach einer Stornierung.':'Bitte einen Buchstaben eintragen.';return}
  if(art==='auftrag'&&/^\d{1,2}$/.test(E.h)){e.textContent='Ein bis zwei Ziffern dahinter stehen schon für die zweite Rechnung. Bitte einen Buchstaben oder vier Ziffern nehmen.';return}
  /* Rechnung, Gutschrift und Einladung dürfen nicht gleich heissen */
  var G=['rechnung','vz','gez','gutschrift','mahnung','kv','eu'];if(G.indexOf(art)>=0){var X=G.filter(function(k){var t=nrTeil(k);return k!==art&&t.v===E.v&&t.h===E.h})[0];if(X){e.textContent='Gleich wie bei einer anderen Art. Bitte etwas anderes nehmen.';return}}
  T[art]={};if(E.v!=null)T[art].v=E.v;if(E.h!=null)T[art].h=E.h;
  if(art==='auftrag'){var L=(Array.isArray(T.alt)?T.alt:[]).filter(function(x){return x.v!==alt.v||x.h!==alt.h});if(alt.v||alt.h)L.push(alt);T.alt=L.slice(-12);var z=parseInt($('#nrS').value,10);if(isFinite(z)&&z>=1&&z<=NR_MAX)s.nrStart=z}
  if(art==='rechnung')s.rechnungPrefix=E.v;s.nrT=T;saveSettings(s);nrFertig()}
function nrFertig(t){NRD=null;closeDialog();stay();toast(t||'Gespeichert')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nr-art"],[data-act="nr-bst"],[data-act="nr-ok"],[data-act="nr-std"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;ev.preventDefault();ev.stopPropagation();var a=b.dataset.act;
  if(a==='nr-art'){nrArtDialog(b.dataset.k);return}if(a==='nr-bst'){nrBstDialog(b.dataset.k);return}if(a==='nr-ok'){nrSpeichern();return}
  var D=nrDef(NRD.art),v=$('#nrV'),h=$('#nrH');if(v)v.value=D[2];if(h)h.value=D[3];nrLive()},true);
document.addEventListener('input',function(ev){if(ev.target&&/^nr[VHKB]$/.test(ev.target.id))nrLive()});
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target&&/^nr[VHKBS]$/.test(e.target.id)){e.preventDefault();nrSpeichern()}});
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||!t.dataset.nrinh||!isAdmin())return;var s=settings(),T=Object.assign({},nrT());T.inhalt=Object.assign({},T.inhalt||{},{an:t.checked});s.nrT=T;saveSettings(s);stay()});
(function(){var st=document.createElement('style');st.textContent='.nrbsp{margin:14px 0 0;padding:12px 14px;border-radius:12px;background:var(--surface-2)}.nrbsp b{font-size:18px;overflow-wrap:anywhere}#nrKarte .sub3{margin:16px 0 8px}#nrKarte h2+.sub3{margin-top:4px}#nrV,#nrH,#nrB,#nrK{text-transform:uppercase}';document.head.appendChild(st)})();
/* Bekommt ein Auftrag nach dem Abgleich eine neue Nummer, zieht der Entwurf seiner Rechnung mit, auch wenn hinter der Zahl noch etwas steht */
var nrNeuV243=nrNeu;nrNeu=function(a){var z=nrZiffern(a),r=nrNeuV243.apply(this,arguments),n=nrZiffern(a),re=a.rechnung;
  if(z&&n&&z!==n&&re&&re.nr&&!nrDraussen(a)){var x=new RegExp('(^|[^0-9])'+z+'(?![0-9])');if(x.test(re.nr)){re.nr=String(re.nr).replace(x,function(m,v){return v+n});touch(a,{meta:true})}}return r};

