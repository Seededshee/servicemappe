/* ⟪Baustein branche243⟫ */
/* ===== 2.43: Keine Branche als Vorgabe, Texte je Branche, Funktionen erst nach dem Einrichten =====
   Ohne gewählte Branche verhielt sich die App wie ein Multimedia-Geschäft (Formular, Vorlagen, Arbeiten zum Antippen). Jetzt gilt: ohne Branche keine
   Texte. Jede Branche hat ihre eigenen Listen, der Servicegang zeigt nur die seiner Branche. Was von einer Einstellung abhängt, ist gesperrt, bis sie
   steht, und führt mit einem Tipp dorthin. */

/* ---------- Texte je Branche: vorlagen.br = {auto:{arbeiten:[…],befund:[…]}, multimedia:{…}} ---------- */
var TX_MM=[['tippen','Arbeiten zum Antippen'],['befund_service','Service · Befund'],['arbeiten_service','Service · Ausgeführte Arbeiten'],['befund_werkstatt','Werkstattreparatur · Befund'],['arbeiten_werkstatt','Werkstattreparatur · Ausgeführte Arbeiten'],['arbeiten_installation','Installation · Arbeiten und Bemerkungen']],
  TX_BR=[['arbeiten','Ausgeführte Arbeiten'],['befund','Befund']],TX_ALLG=[['kv','Kostenvoranschlag'],['eu','Erste Übersicht'],['notiz_verkauf','Verkauf · Notizen'],['mail','E-Mails']],TXD=null;
function txArten(br){return br==='multimedia'?TX_MM:TX_BR}
function txRep(f){return /^(geraet|multimedia|fahrzeug|velo|anlage|stueck)$/.test(f)}
/* Vorgabe: nur, was zu dieser Branche passt */
function txDef(br,typ){if(!br)return [];if(br==='multimedia')return (typ==='tippen'?SA_ARB_VORSCHLAG:VORLAGEN_DEF[typ]||[]).slice();var L=((typ==='befund'?BEF_PRESET:ARB_PRESET)[br]||[]).slice();
  return typ==='befund'&&txRep(brFam(br))?L.concat(['Kein Fehler feststellbar, Funktion geprüft.','Ersatzteile nicht erhältlich.']):L}
function txKlein(t){return arbOhnePunkt(t).toLowerCase()}
var TX_ALLE=null;
/* Zu welcher Branche gehört ein mitgelieferter Satz? */
function txWoher(){if(TX_ALLE)return TX_ALLE;TX_ALLE={};function dazu(k,L){L.forEach(function(t){var x=txKlein(t);(TX_ALLE[x]=TX_ALLE[x]||{})[k]=1})}BR242.forEach(function(b){dazu(b[0],(ARB_PRESET[b[0]]||[]).concat(BEF_PRESET[b[0]]||[]))});
  dazu('multimedia',SA_ARB_VORSCHLAG.slice());['befund','arbeiten','befund_service','arbeiten_service','befund_werkstatt','arbeiten_werkstatt','arbeiten_installation'].forEach(function(k){dazu('multimedia',VORLAGEN_DEF[k]||[])});return TX_ALLE}
/* Vor 2.43 gab es eine Liste für die ganze Firma. Selbst Geschriebenes daraus kommt zur ersten Branche, Vorschläge anderer Branchen bleiben draussen. */
function txAlt(br,typ){if(br!==brFirma()[0])return null;var r=vorlagenRec(),L=null,s=settings();
  if(typ==='tippen'||typ==='arbeiten')L=Array.isArray(s.arbListe)&&s.arbListe.length?s.arbListe.slice():null;
  if(r&&typ!=='tippen')(br==='multimedia'?[typ,typ.split('_')[0]]:[typ,typ+'_service',typ+'_werkstatt'].concat(typ==='arbeiten'?['arbeiten_installation']:[])).forEach(function(k){if(Array.isArray(r[k]))L=(L||[]).concat(r[k])});
  if(!L)return null;var W=txWoher(),da={},eigen=false,vor=false,o=L.filter(function(t){t=String(t||'').trim();var x=txKlein(t),w=W[x];if(!x||da[x]||(w&&!w[br]))return false;da[x]=1;if(w)vor=true;else eigen=true;return true});
  if(vor)return o;if(!eigen)return null;return txDef(br,typ).concat(o)}
function txListe(br,typ){if(!br)return [];var r=vorlagenRec(),x=r&&r.br&&r.br[br];if(x&&Array.isArray(x[typ]))return x[typ].slice();return txAlt(br,typ)||txDef(br,typ)}
function txSpeichern(br,typ,L){var r=vorlagenRec();if(!r){r={id:'vorlagen',kind:'vorlagen',createdAt:Date.now()};Store.cases.set('vorlagen',r)}r.br=Object.assign({},r.br||{});r.br[br]=Object.assign({},r.br[br]||{});r.br[br][typ]=L;touch(r,{now:true})}
/* Um welche Branche geht es gerade? Im Servicegang um seine, sonst um die erste */
function txKontext(){if(TXD&&TXD.br)return TXD.br;var B=brFirma(),e=null;try{e=S.view==='einsatz'?E():null}catch(x){}if(e&&e.pf&&e.pf.b&&!e.pf.nl)return e.pf.b;if(e&&!e.pf&&B.indexOf('multimedia')>=0)return 'multimedia';return B[0]||''}
function txTyp(br,typ){return br==='multimedia'?(typ==='befund'||typ==='arbeiten'?typ+'_service':typ):String(typ).split('_')[0]}
/* Allgemeine Texte: Sätze über Geräte, Reparaturen und Installationen nur, wo es sie gibt */
function txAllgDef(typ){var B=brFirma();if(!B.length)return [];var F=B.map(brFam),ger=F.some(function(f){return f==='geraet'||f==='multimedia'}),rep=F.some(txRep),ins=ger||F.indexOf('anlage')>=0;
  return (VORLAGEN_DEF[typ]||[]).filter(function(t){return (ger||!/Gerät/.test(t))&&(rep||!/Ersatzteil|Reparatur|Bauteil/.test(t))&&(ins||!/installier|Installation/.test(t))})}
vorlagen=function(typ){typ=String(typ);if(/^(befund|arbeiten|tippen)(_|$)/.test(typ)){var br=txKontext();return br?txListe(br,txTyp(br,typ)):[]}var r=vorlagenRec();return r&&Array.isArray(r[typ])?r[typ].slice():txAllgDef(typ)};
var vorlagenSaveV243=vorlagenSave;
vorlagenSave=function(typ,L){typ=String(typ);if(/^(befund|arbeiten|tippen)(_|$)/.test(typ)){var br=txKontext();if(br)txSpeichern(br,txTyp(br,typ),L);return}return vorlagenSaveV243.apply(this,arguments)};
/* Kurzer Rapport: Arbeiten zum Antippen, nur die der Branche dieses Servicegangs */
arbStart=function(br){var o=[],da={};(br||[]).forEach(function(b){(ARB_PRESET[b]||[]).forEach(function(t){var k=t.toLowerCase();if(!da[k]){da[k]=1;o.push(t)}})});return o};
arbListe=function(){var br=txKontext();return br?txListe(br,br==='multimedia'?'tippen':'arbeiten'):[]};
saVorschlaege=function(){var o=[],da={};arbListe().forEach(function(t){var v=arbOhnePunkt(arbTr(String(t||'').trim())),k=v.toLowerCase();if(!v||v.length>70||da[k])return;da[k]=1;o.push(v)});return o.slice(0,40)};
brMulti=function(){return brFirma().indexOf('multimedia')>=0};
probeBranche=function(){var b=brFirma()[0];return b&&PROBE_BR[b]?b:'andere'};

/* ---------- Seite «Branche und Texte» (Admin) und «Vorlagen verwalten» (Mitarbeitende) ---------- */
function txZeilen(br){return zl(txArten(br).map(function(x){var n=txListe(br,x[0]).length;return {act:'tx-auf',d:{br:br,t:x[0]},t:x[1],w:String(n),roh:1}}))}
function txKarten(){var B=brFirma(),sg=hatSg();return (sg?B:[]).filter(function(b){return txArten(b).length}).map(function(br){return '<div class="card" data-txbr="'+br+'"><h2>'+esc(brName(br))+'</h2>'+txZeilen(br)+'<p class="hint" data-kurz="0" style="margin:0">'+(B.length>1?'Erscheint nur in Servicegängen dieser Branche.':'Erscheint im Servicegang zum Antippen.')+'</p></div>'}).join('')+
    (B.length||!sg?'<div class="card" id="txAllg"><h2>Allgemeine Texte</h2>'+zl(TX_ALLG.filter(function(x){return x[0]==='eu'?braucht('eu'):x[0]==='mail'?braucht('mail'):x[0]==='notiz_verkauf'?braucht('laden'):true}).map(function(x){return {act:'tx-auf',d:{br:'',t:x[0]},t:x[1],w:String(vorlagen(x[0]).length),roh:1}}))+'</div>':'')}
arbKarteHTML=function(){var B=brFirma();return '<div class="card arbcard" id="arbKarte"><h2>Branche</h2>'+brZeileHTML(B,'firma')+'<p class="hint" data-kurz="0" style="margin:8px 0 0">'+(!hatSg()?(B.length?'Mehrere möglich.':'Noch keine Branche gewählt'):B.length?'Mehrere möglich. Die erste gilt für neue Servicegänge, eine andere lässt sich dort wählen.':'Noch keine gewählt. Servicegang und Texte sind so lange gesperrt.')+'</p></div>'+txKarten()};
vorlagenRubrikenDialog=function(){if(isAdmin()&&S.view==='home'){closeDialog();admSeite('fa','branche');return}openDialog('<h2>Vorlagen verwalten</h2>'+(brFirma().length||!hatSg()?'':'<p>Der Admin wählt zuerst die Branche der Firma.</p>')+'<div class="txd">'+txKarten()+'</div><div class="foot"><button class="btn primary" data-act="dlg-close">Fertig</button></div>',{modal:true})};
vorlagenDialog=function(typ){var fam=/^(befund|arbeiten|tippen)(_|$)/.test(String(typ)),br=fam?txKontext():'';txDialog(br,fam?txTyp(br,typ):String(typ))};
function txName(br,typ){var x=(br?txArten(br):TX_ALLG).filter(function(y){return y[0]===typ})[0];return x?x[1]:typ}
function txHol(){return TXD.br?txListe(TXD.br,TXD.t):vorlagen(TXD.t)}
function txSetz(L){if(TXD.br)txSpeichern(TXD.br,TXD.t,L);else vorlagenSaveV243(TXD.t,L)}
function txDialog(br,typ){var alt=TXD&&TXD.br===br&&TXD.t===typ?TXD:null,d=document.querySelector('#scrim .dialog'),y=alt&&d?d.scrollTop:0;TXD={br:br,t:typ,i:alt?alt.i:-1};var L=txHol(),darf=!isLehrling(),mx=typ==='tippen'?70:(VL_MAX[typ]||(br?90:0));
  openDialog('<h2>'+txName(br,typ)+'</h2>'+(br?'<p class="hint" style="margin:-6px 0 12px">'+esc(brName(br))+'</p>':'')+(darf?'<div class="arbneu"><input id="txNeu" placeholder="Eigener Satz" autocomplete="off" enterkeyhint="done"'+(mx?' maxlength="'+mx+'"':'')+'><button type="button" class="btn" data-act="tx-neu" aria-label="Hinzufügen">'+I.plus+'</button></div>':'')+
    (L.length?'<div class="zl">'+L.map(function(t,i){return '<div class="zlz arbz">'+(!darf?'<span class="zl-t">'+esc(t)+'</span>':TXD.i===i?'<input class="txe" id="txE" value="'+esc(arbTr(t))+'"'+(mx?' maxlength="'+mx+'"':'')+' autocomplete="off"><button type="button" class="arbx" data-act="tx-ok" data-i="'+i+'" aria-label="Speichern">'+I.check+'</button>':
        '<button type="button" class="arbt" data-act="tx-um" data-i="'+i+'">'+esc(t)+'</button><button type="button" class="arbx wegb" data-act="tx-weg" data-i="'+i+'" aria-label="Streichen">'+I.trash+'</button>')+'</div>'}).join('')+'</div>':'<div class="emptyline">Keine Vorlagen.</div>')+
    (darf?'<p class="hint" data-kurz="0" style="margin:0">Antippen zum Umschreiben. Gilt für alle Benutzer.</p>':'')+'<div class="foot">'+(darf?'<button class="btn" data-act="tx-std">Vorgabe zurückholen</button>':'')+'<button class="btn primary" data-act="tx-zu">Fertig</button></div>',{modal:true});
  d=document.querySelector('#scrim .dialog');if(d&&y)d.scrollTop=y;if(TXD.i>=0){var e=document.getElementById('txE');if(e){e.focus();e.select()}}}
function txNeu(){var i=document.getElementById('txNeu'),t=i?i.value.trim():'';if(!t){if(i)i.focus();return}var L=txHol();if(L.some(function(x){return txKlein(x)===txKlein(t)||txKlein(arbTr(x))===txKlein(t)})){toast('Steht schon in der Liste.');return}L.unshift(t);txSetz(L);txDialog(TXD.br,TXD.t);setTimeout(function(){var x=document.getElementById('txNeu');if(x)x.focus()},30)}
function txOk(i){var e=document.getElementById('txE'),t=e?e.value.trim():'',L=txHol();if(!t){toast('Bitte einen Text eingeben.');return}if(L[i]!=null&&arbTr(L[i])!==t){L[i]=t;txSetz(L)}TXD.i=-1;txDialog(TXD.br,TXD.t)}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="tx-"]');if(!b||b.disabled||!Auth.unlocked)return;var a=b.dataset.act;ev.preventDefault();ev.stopPropagation();
  if(a==='tx-auf'){TXD=null;txDialog(b.dataset.br||'',b.dataset.t);return}if(!TXD)return;if(a==='tx-zu'){TXD=null;closeDialog();if(S.view==='einsatz')renderSection(true);else stay();return}if(isLehrling())return;var L=txHol(),i=+b.dataset.i;
  if(a==='tx-neu')txNeu();else if(a==='tx-um'){TXD.i=i;txDialog(TXD.br,TXD.t)}else if(a==='tx-ok')txOk(i);else if(a==='tx-weg'){L.splice(i,1);TXD.i=-1;txSetz(L);txDialog(TXD.br,TXD.t)}
  else if(a==='tx-std'){var D=TXD.br?txDef(TXD.br,TXD.t):txAllgDef(TXD.t),E1=L.filter(function(t){return !txWoher()[txKlein(t)]&&D.map(txKlein).indexOf(txKlein(t))<0&&(TXD.br||(VORLAGEN_DEF[TXD.t]||[]).indexOf(t)<0)});txSetz(D.concat(E1));TXD.i=-1;txDialog(TXD.br,TXD.t);toast('Vorgabe wieder da. Eigene Sätze bleiben.')}},true);
document.addEventListener('keydown',function(e){if(e.key!=='Enter'||!e.target)return;if(e.target.id==='txNeu'){e.preventDefault();txNeu()}else if(e.target.id==='txE'){e.preventDefault();txOk(TXD.i)}});
var closeDialogV243t=closeDialog;closeDialog=function(){var s=document.getElementById('scrim');if(TXD&&s&&!s.querySelector('#txNeu,.txe'))TXD=null;return closeDialogV243t.apply(this,arguments)};

/* ---------- Gesperrt, bis die Einstellung dafür steht ---------- */
var EZ={branche:{t:'Branche',s:'Danach richten sich Servicegang und Texte.',ic:'wrench',w:'wählen',fehlt:function(){return !brFirma().length},auf:function(){brDialog(brFirma(),'firma')}},
  firma:{t:'Firma',s:'Name, Adresse, MWST, IBAN',ic:'home',w:'eintragen',fehlt:function(){return !!firmaFehlt()},auf:function(){FD=null;firmaDialog()}},
  preise:{t:'Preise',s:'Stundenansatz und Anfahrt',ic:'sliders',w:'festlegen',fehlt:function(){return preiseOffen(settings())},auf:function(){preiseDialog()}},
  zeit:{t:'Arbeitszeit',s:'Wochenstunden und Ferien',ic:'clock',w:'festlegen',fehlt:function(){return !!settings().einrAb&&!settings().zeitOk},auf:function(){zeitDialog()}}},EZ_Z=null,EZ_FREI=false;
function ezPreis(){return firmaArbeit().some(function(k){return k==='service'||k==='werkstatt'||k==='montage'})?['preise']:[]}
/* Welche Angaben braucht dieser Knopf? */
function ezBraucht(b){var a=b.dataset.act,k=b.dataset.k||b.dataset.type||b.dataset.v||'';
  if(a==='nf-sg'||a==='sg-jetzt'||a==='add-e'||a==='add-termin'||(a==='nf-kind'&&/^(SF|SR|WR|IA|termin)$/.test(k)))return ['branche','firma','preise'];
  if(a==='nf-rechnung'||a==='open-r'||a==='vl-rech'||(a==='nf-kind'&&k==='eu')||(a==='asec'&&/^(kv|rech)$/.test(k)))return ['firma'].concat(ezPreis());
  if((a==='nf-kind'&&/^(verkauf|bestellung)$/.test(k))||(a==='asec'&&/^(vk|bestell)$/.test(k)))return ['firma'];
  if(a==='vorlagen-open'||a==='vl-manage'||a==='vl-pick')return hatSg()?['branche']:[];if(a==='arb-add')return ['preise'];
  if(a==='adm-tile'){var t=b.dataset.t;return t==='bilanz'||t==='finanzen'?['firma']:t==='sgcfg'?['branche']:[]}
  if(a==='ze-punch'||a==='ze-edit')return ['zeit'];return []}
/* In Firmen, die schon mit der App arbeiten, wird nur der Admin gefragt. Das Team arbeitet weiter. */
function ezFehlt(K){if(!K.length||!Auth.unlocked||geraetWartetAufAbgleich())return [];if(!isAdmin()&&!settings().einrAb)return [];return K.filter(function(k){try{return EZ[k].fehlt()}catch(e){return false}})}
function ezDialog(K){var L=ezFehlt(K);
  if(!isAdmin()){openDialog('<h2>Noch gesperrt</h2><p>Der Admin legt das zuerst fest:</p>'+zl(L.map(function(k){return {ic:I[EZ[k].ic],t:EZ[k].t,s:EZ[k].s}}))+'<div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>',{center:true});return}
  openDialog('<h2>Zuerst einrichten</h2><p>Das braucht es dafür. Danach geht es hier weiter.</p>'+zl(K.map(function(k){var o=L.indexOf(k)>=0;return o?{act:'ez-auf',d:{k:k},ic:I[EZ[k].ic],t:EZ[k].t,s:EZ[k].s,w:EZ[k].w}:{ic:I.check,t:EZ[k].t,w:'erledigt',cls:'ok'}}))+
    '<div class="foot"><button class="btn" data-act="ez-zu">Abbrechen</button><button class="btn primary" data-act="ez-auf" data-k="'+L[0]+'">'+EZ[L[0]].t+' '+EZ[L[0]].w+'</button></div>',{center:true})}
/* Nach jeder gespeicherten Angabe: die nächste, zuletzt dorthin, wo man hinwollte */
function ezWeiter(){if(!EZ_Z)return false;var L=ezFehlt(EZ_Z.k);if(L.length){ezDialog(EZ_Z.k);return true}var D=EZ_Z.d;EZ_Z=null;var b=document.createElement('button');b.type='button';b.hidden=true;Object.keys(D).forEach(function(k){b.dataset[k]=D[k]});(document.getElementById('app')||document.body).appendChild(b);EZ_FREI=true;try{b.click()}finally{EZ_FREI=false;b.remove()}return true}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled||EZ_FREI||!Auth.unlocked||!Auth.user)return;var a=b.dataset.act;
  if(a==='ez-auf'){ev.preventDefault();ev.stopImmediatePropagation();EZ[b.dataset.k].auf();return}
  if(a==='ez-zu'||(EZ_Z&&/^(dlg-close|br-zu|fd-zu)$/.test(a))){EZ_Z=null;if(a==='ez-zu'){ev.preventDefault();ev.stopImmediatePropagation();closeDialog()}return}
  var K=ezBraucht(b);if(!K.length||!ezFehlt(K).length)return;ev.preventDefault();ev.stopImmediatePropagation();EZ_Z=isAdmin()?{k:K,d:Object.assign({},b.dataset)}:null;ezDialog(K)},true);
['fdSpeichern','preiseSpeichern'].forEach(function(n){var f=window[n];window[n]=function(){var r=f.apply(this,arguments);if(EZ_Z&&!document.querySelector('#scrim #fdErr,#scrim #pdErr'))ezWeiter();return r}});
/* In den Fenstern zum Erfassen steht beim Knopf, was noch fehlt */
function ezMarken(){try{[].forEach.call(document.querySelectorAll('#scrim .tile[data-act],#scrim .nfwege [data-act]'),function(b){var L=ezFehlt(ezBraucht(b));if(!L.length||b.querySelector('.gesp-t'))return;b.classList.add('gesp');var z=document.createElement('small');z.className='gesp-t';z.innerHTML=I.lock+'<span><span>zuerst:</span> '+L.map(function(k){return '<span>'+EZ[k].t+'</span>'}).join(', ')+'</span>';b.appendChild(z)})}catch(e){console.warn(e)}}
['openDialog','newDialog','ladenDialog','sgWahlDialog'].forEach(function(n){var f=window[n];if(typeof f==='function')window[n]=function(){var r=f.apply(this,arguments);ezMarken();return r}});
/* Arbeitszeit der Firma */
function zeitDialog(){var s=settings();openDialog('<h2>Arbeitszeit</h2><p>Gilt für alle. Pro Person lässt sie sich unter Admin › Mitarbeiter › Arbeitszeit anpassen.</p><div class="grid"><label class="fld"><span class="lab">Wochenstunden bei 100 %</span><input id="ztW" type="text" inputmode="decimal" autocomplete="off" value="'+esc(s.zeitOk?String(s.zeitWoche):'')+'" placeholder="z. B. 42"></label><label class="fld"><span class="lab">Ferientage pro Jahr</span><input id="ztF" type="text" inputmode="decimal" autocomplete="off" value="'+esc(s.zeitOk?String(s.zeitFerien==null?'':s.zeitFerien):'')+'" placeholder="z. B. 25"></label></div><p class="err" id="ztErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="zd-ok">Speichern</button></div>',{center:true})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="zd-ok"]');if(!b||!Auth.unlocked||!isAdmin())return;ev.preventDefault();ev.stopPropagation();var w=num($('#ztW').value),f=num($('#ztF').value),e=$('#ztErr');
  if(!(w>0&&w<=80)){e.textContent='Bitte Wochenstunden und Ferientage eintragen.';return}if(!(f>=0&&f<=80)||!String($('#ztF').value).trim()){e.textContent='Bitte Wochenstunden und Ferientage eintragen.';return}var s=settings();s.zeitWoche=w;s.zeitFerien=f;s.zeitOk=Date.now();saveSettings(s);audit('Arbeitszeit der Firma geändert');closeDialog();stay();toast('Gespeichert');ezWeiter()},true);
/* Neu gegründet: Ab jetzt gilt die Sperre auch für das Team */
var teamNeuStartV243=teamNeuStart;teamNeuStart=async function(){var r=await teamNeuStartV243.apply(this,arguments);try{var s=settingsVorMus();s.einrAb=Date.now();saveSettings(s)}catch(e){console.warn(e)}return r};
/* Liste «Noch einrichten» und die Schritte am ersten Tag */
var einrListeV243=einrListe;einrListe=function(){var L=einrListeV243.apply(this,arguments);if(!Auth.user||!Auth.unlocked||!isAdmin())return L;var o=[];if(!hatSg())L=L.filter(function(x){return x.k!=='preise'});else if(EZ.branche.fehlt())o.push({k:'branche',ic:'wrench',t:'Branche wählen',s:EZ.branche.s,fest:1});
  if(EZ.zeit.fehlt()&&braucht('zeit')&&benutzer().some(function(u){return !u.disabled&&u.role!=='admin'}))o.push({k:'zeit',ic:'clock',t:'Arbeitszeit festlegen',s:EZ.zeit.s,fest:1});return o.concat(L)};
var einrGehenV243=einrGehen;einrGehen=function(k){if(k==='branche'||k==='zeit'){EZ[k].auf();return}return einrGehenV243.apply(this,arguments)};
startSchritteHTML=function(){var nk=recs('kunde').length,B=brFirma(),K=(hatSg()?['branche','firma']:['firma']).concat(ezPreis()),offen=K.filter(function(k){return EZ[k].fehlt()}),wert={branche:function(){return B.map(function(b){return '<span>'+esc(brName(b))+'</span>'}).join(', ')},firma:function(){return '<span class="notr">'+esc(settings().firma)+'</span>'},preise:function(){return 'festgelegt'}};
  return '<div class="card stcard" id="startCard"><h2>So geht es los</h2>'+zl(K.map(function(k,i){var f=EZ[k].fehlt();return {act:'er-go',d:{k:k},ic:f?'<span class="stn">'+(i+1)+'</span>':'<span class="stn ok">'+I.check+'</span>',t:EZ[k].t,s:f?EZ[k].s:'',w:f?EZ[k].w:wert[k]()}}))+
    (offen.length?'<p class="hint" data-kurz="0" style="margin:0 0 12px">Der Rest öffnet sich, sobald das steht.</p>':'')+'<h3 class="sub3">Danach</h3>'+
    zl([{act:'new-kunde',ic:I.users,t:'Kunde erfassen',w:nk?String(nk):'',roh:1},!nk&&{act:'um-open',ic:I.umstieg||I.upload,t:'Daten übernehmen',s:'Aus Excel, Outlook, bexio und anderen'},{act:'nf-rechnung',ic:offen.length?I.lock:I.invoice,t:'Rechnung schreiben'},{act:'nf-auftrag',ic:I.clip,t:'Auftrag erfassen',s:hatSg()?'Mit Termin und Arbeitszeit':''}])+'</div>'};
(function(){var st=document.createElement('style');st.textContent='.dialog .arbneu input{flex:1;min-width:0;min-height:48px;padding:10px 14px;border:1.5px solid var(--line-strong);border-radius:14px;background:var(--field);color:var(--ink);font:inherit;font-size:16px}.txd>.card{margin:0 0 12px;padding:14px;box-shadow:none}.txd>.card>h2{font-size:16px}.txe{flex:1 1 0;min-width:0;min-height:42px;margin:4px 0 4px 6px;padding:8px 10px;border:1.5px solid var(--btn);border-radius:10px;background:var(--field);color:var(--ink);font:inherit;font-size:16px}.arbx svg{width:20px;height:20px;color:var(--accent)}'+
  '.gesp{position:relative}.gesp>:not(.gesp-t){opacity:.55}.gesp-t{display:flex!important;align-items:center;gap:6px;margin-top:4px;font-size:13px;font-weight:500;color:var(--warn)!important;opacity:1!important}.gesp-t svg{width:15px!important;height:15px!important;flex:none;color:inherit!important;margin:0!important}'+
  '.stn{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--surface-2);border:1px solid var(--line-strong);font-weight:600;font-size:14px;color:var(--ink-2)}.stn.ok{background:var(--ok);border-color:var(--ok);color:var(--btn-ink)}.stn.ok svg{width:15px;height:15px}.zl-i:has(.stn){width:26px;height:26px}.zlz.ok .zl-i{color:var(--ok)}';document.head.appendChild(st)})();
/* Katalog: «Audio · S» oder «TV/Video · V» gibt es nur bei Multimedia */
var platLineHTMLV243=platLineHTML;platLineHTML=function(){var h=platLineHTMLV243.apply(this,arguments);return brMulti()?h:h.replace(/<div class="hint ekline">Art <select data-kat="[^"]*" data-kf="av"[\s\S]*?<\/select><\/div>/,'')};

