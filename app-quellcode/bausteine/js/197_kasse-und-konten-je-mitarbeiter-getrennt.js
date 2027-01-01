/* ⟪Baustein rechte246⟫ */
/* ===== 2.46: Kasse und Konten je Mitarbeiter, getrennt (David, 1.1.2027, 08:41: «muss je Mitarbeiter zugeordnet oder gesperrt werden können. Konten auch! Separat!») =====
   Datensatz «recht», Kennung rg_<Person>, vom Admin unterschrieben: k (Kasse) = voll (Kasse führen), an (nur Barzahlungen annehmen), aus (gesperrt); o (Konten) = [] gesperrt, ['*'] alle oder die Kennungen.
   Ohne Eintrag wie bisher: Laden und Büro führen die Kasse, Techniker und Lehrlinge nehmen nur Bargeld an. Konten sieht nur der Admin.
   Freigegebene Konten: Die Stände liegen nur für den Admin verschlüsselt (geld246). Für die Person spiegelt sein Gerät den letzten Stand der Bank (Datensatz «kontoblick»);
   was sie einträgt, kommt als «kontoein» und wird beim Admin übernommen. So bleibt alles andere verschlossen. */
KINDS.recht=1;KINDS.kontoblick=1;KINDS.kontoein=1;
var RG_KAS=[['voll','Kasse führen'],['an','Nur Barzahlungen annehmen'],['aus','Gesperrt']];
function canonRg(r){return JSON.stringify(['recht',r.id,r.uid||'',r.k||'',(r.o||[]).slice().sort(),r.at||0])}
function rgRec(uid){var r=rec('rg_'+uid);return r&&r.kind==='recht'&&r.uid===uid?r:null}
function rgKasse(uid){var u=rec(uid||(Auth.user&&Auth.user.id)||''),r;if(!u)return isAdmin()?'voll':'aus';if(u.role==='admin')return 'voll';r=rgRec(u.id);if(r&&r.k)return r.k;return u.role!=='lehrling'&&userBereiche(u.id).some(function(x){return x==='laden'||x==='buero'})?'voll':'an'}
function rgKonten(uid){var u=rec(uid||(Auth.user&&Auth.user.id)||''),r=u&&rgRec(u.id);if(u&&u.role==='admin')return ['*'];return r&&Array.isArray(r.o)?r.o:[]}
kasDarf=function(){return isAdmin()||(!!Auth.user&&rgKasse()==='voll')};
function barDarf(){return isAdmin()||!Auth.user||rgKasse()!=='aus'}
function gdDarf(){return isAdmin()||(!!Auth.user&&gdKonten().some(function(k){return gdDarfKo(k.id)}))}
function gdDarfKo(id,uid){var o=rgKonten(uid);return (!uid&&isAdmin())||o.indexOf('*')>=0||o.indexOf(id)>=0}
/* gesperrt heisst: auch kein Bargeld bei Rechnung, Verkauf und Beleg */
var vkZaListeV246=vkZaListe;vkZaListe=function(){return vkZaListeV246.apply(this,arguments).filter(function(x){return x[0]!=='bar'||barDarf()})};
var gdMitListeV246=gdMitListe;gdMitListe=function(){return gdMitListeV246.apply(this,arguments).filter(function(x){return x[0]!=='bar'||barDarf()})};
var ztBezV246=ztBez;ztBez=function(){return ztBezV246.apply(this,arguments).filter(function(x){return x[0]!=='kasse'||barDarf()})};
function bzListe(){return BZ_ART.filter(function(x){return (x[0]!=='krypto'||kryMit())&&(x[0]!=='twint'||twGibt())&&(x[0]!=='bar'||barDarf())})}
/* Kommt ein Recht von einem anderen Gerät, muss die Unterschrift des Admins stimmen; ein älteres ersetzt nie ein neueres */
var secCheckV246=secCheck;secCheck=async function(c,l){var kind=(l&&l.kind)||(c&&c.kind)||'';if(kind!=='recht')return secCheckV246.apply(this,arguments);if(canonNrOf(c)>CANON_NR)return 'hold';if(!ASig.pub)return false;
  if(c.deleted){if(l&&l.deleted)return true;if(await ASig.verify(canonDel(c),c.asig))return true;secReject('Rechte ohne gültige Admin-Unterschrift');return false}
  if(c.kind!=='recht'||c.id!=='rg_'+c.uid||!(await ASig.verify(canonRg(c),c.asig))){secReject('Rechte ohne gültige Admin-Unterschrift');return false}
  if(l&&!l.deleted&&(+l.at||0)>(+c.at||0)){secReject('Rechte ohne gültige Admin-Unterschrift');return false}return true};
async function rgSetzen(uid,k,o){if(!isAdmin()||!ASig.priv)return null;var id='rg_'+uid,r=rec(id),d={uid:uid,k:k,o:o.slice(),at:Date.now()};if(r&&r.k===k&&JSON.stringify((r.o||[]).slice().sort())===JSON.stringify(o.slice().sort()))return r;
  d.asig=await ASig.sign(canonRg(Object.assign({id:id},d)));if(r){Object.assign(r,d);touch(r,{now:true})}else r=newRec('recht',Object.assign({id:id},d));audit('Rechte geändert: '+((rec(uid)||{}).name||''));gkAbgleichen();return r}
/* ---------- Mitarbeiter bearbeiten: zwei Zeilen, Kasse und Konten ---------- */
var RGD=null;
function rgHTML(u){var neu=!u||!u.id,k=neu?'':rgKasse(u.id),o=neu?[]:rgKonten(u.id),K=gdKonten();RGD={uid:neu?null:u.id,k:k,k0:k,o:o.slice(),o0:JSON.stringify(o)};
  return '<div class="grp" id="rgKas"><span class="lab">Kasse</span><div class="seg">'+RG_KAS.map(function(x){return '<button type="button" data-act="rg-kas" data-v="'+x[0]+'" aria-pressed="'+((k||'voll')===x[0])+'">'+x[1]+'</button>'}).join('')+'</div></div>'+
    '<div class="grp" id="rgKon"><span class="lab">Bankkonten</span><div class="seg">'+[['','Gesperrt'],['*',K.length>1?'Alle Konten':'Freigegeben']].concat(K.length>1?[['x','Nur ausgewählte']]:[]).map(function(x){return '<button type="button" data-act="rg-kon" data-v="'+x[0]+'" aria-pressed="'+((o.indexOf('*')>=0?'*':o.length?'x':'')===x[0])+'">'+x[1]+'</button>'}).join('')+'</div><div id="rgWahl">'+rgWahlHTML()+'</div></div>'}
function rgWahlHTML(){if(!RGD||!RGD.x&&(!RGD.o.length||RGD.o.indexOf('*')>=0))return '';return '<div class="zl" style="margin:8px 0 0">'+gdKonten().map(function(k){return '<label class="zlz schz"><span class="zl-t"><span'+(k.n?' class="notr"':'')+'>'+esc(gdName(k))+'</span>'+(k.iban?'<small class="notr">'+esc(gdIbanKurz(k.iban))+'</small>':'')+'</span><input type="checkbox" class="sw" data-rgko="'+esc(k.id)+'"'+(RGD.o.indexOf(k.id)>=0?' checked':'')+'></label>'}).join('')+'</div>'}
var userDialogV246=userDialog;userDialog=function(u){var r=userDialogV246.apply(this,arguments);RGD=null;try{if(isAdmin()&&!(u&&u.role==='admin')){var x=document.querySelector('#scrim [data-act="nu-role"]'),f=x&&x.closest('.fld');if(f)f.insertAdjacentHTML('afterend',rgHTML(u))}}catch(e){console.warn('Rechte',e)}return r};
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="rg-kas"],[data-act="rg-kon"]');if(!b||!RGD||!Auth.unlocked||!isAdmin())return;ev.preventDefault();ev.stopPropagation();[].forEach.call(b.closest('.seg').querySelectorAll('button'),function(y){y.setAttribute('aria-pressed',String(y===b))});
  if(b.dataset.act==='rg-kas')RGD.k=b.dataset.v;else{RGD.x=b.dataset.v==='x';RGD.o=b.dataset.v==='*'?['*']:b.dataset.v==='x'?RGD.o.filter(function(z){return z!=='*'}):[];document.getElementById('rgWahl').innerHTML=rgWahlHTML()}},true);
document.addEventListener('change',function(ev){var t=ev.target,id=t&&t.dataset&&t.dataset.rgko;if(!id||!RGD)return;RGD.o=RGD.o.filter(function(z){return z!==id&&z!=='*'});if(t.checked)RGD.o.push(id)});
var userSaveV246=userSave;userSave=async function(id){var D=RGD,da={},r;benutzer().forEach(function(u){da[u.id]=1});r=await userSaveV246.apply(this,arguments);if(!D||document.getElementById('nuVor'))return r;
  try{var u=id?rec(id):benutzer().filter(function(x){return !da[x.id]})[0];if(u&&u.role!=='admin'&&(D.k!==D.k0||JSON.stringify(D.o)!==D.o0))await rgSetzen(u.id,D.k||rgKasse(u.id),D.o)}catch(e){console.warn('Rechte',e)}RGD=null;return r};
/* ---------- Konten für Personen mit Freigabe ---------- */
var navListV246r=navList;navList=function(){var L=navListV246r.apply(this,arguments);if(isAdmin()||!gdDarf()||L.some(function(x){return x[0]==='geld'}))return L;var i=L.map(function(x){return x[0]}).indexOf('kasse');L=L.slice();L.splice(i<0?Math.max(0,L.length-1):i+1,0,['geld','Bankkonten','bank']);return L};
function gkTeilt(id){return benutzer().some(function(u){return u.role!=='admin'&&!u.disabled&&gdDarfKo(id,u.id)})}
function gkStand(id){var k=gdKonto(id),L=recs('kontoblick').concat(recs('kontoein').filter(function(r){return r.art==='stand'})).filter(function(r){return r.ko===id&&(!r.cur||!k||r.cur===k.cur)});return L.sort(function(a,b){return a.d<b.d?1:a.d>b.d?-1:(b.at||0)-(a.at||0)})[0]||null}
function gkZeile(k){var s=gkStand(k.id);return gdReihe({act:'gd-konto',d:{id:k.id},ic:I.bank,t:esc(gdName(k)),troh:!!k.n,s:s?'<span>Laut Bank</span> <span class="notr">'+esc(gdTagText(s.d))+'</span>':'',w:s?'<span class="notr">'+gdGeld(s.c,k.cur)+'</span>':'Kontostand eintragen'})}
function gkTabHTML(){var K=gdKonten().filter(function(k){return gdDarfKo(k.id)});return '<div class="card nofalt"><h2>Konten</h2>'+zl(K.map(gkZeile))+'</div><div class="card nofalt">'+(GDS.msg?'<div class="note'+(GDS.msg.warn?' warn':'')+'" id="gdMsg">'+GDS.msg.html+'</div>':'')+zl([{act:'gd-datei',ic:I.upload,t:'Kontoauszug einlesen',s:'Datei der Bank: trägt den Stand ein und ordnet Zahlungen zu'},gdOrte().length>1?{act:'gd-um',ic:I.sync,t:'Geld verschieben',s:'Zwischen eigenen Konten und der Kasse'}:null],'matz')+'</div>'}
function gkDialog(id){var k=gdKonto(id),s=gkStand(id);if(!k||!gdDarfKo(id))return;openDialog('<h2'+(k.n?' class="notr"':'')+'>'+esc(gdName(id))+'</h2><p class="hint" style="margin:0 0 12px"><span class="notr">'+esc(gdIbanKurz(k.iban))+'</span></p>'+(s?'<p class="kasg notr">'+gdGeld(s.c,k.cur)+'</p><p class="hint" data-kurz="0" style="margin:0 0 12px"><span>Laut Bank</span> <span class="notr">'+esc(gdTagText(s.d)+(s.von?' · '+s.von:''))+'</span></p>':'')+
  zl([{act:'gd-stand',d:{id:id},ic:I.pen,t:'Kontostand eintragen'},gdOrte().length>1?{act:'gd-um',d:{v:id},ic:I.sync,t:'Geld verschieben'}:null],'matz')+'<div class="foot"><button type="button" class="btn primary" data-act="dlg-close">Schliessen</button></div>',{center:true})}
var gdKontoDialogV246=gdKontoDialog;gdKontoDialog=function(id){return isAdmin()?gdKontoDialogV246.apply(this,arguments):gkDialog(id)};
var renderHomeBodyV246r=renderHomeBody;renderHomeBody=function(){if(S.tab!=='geld'||isAdmin()||!gdDarf())return renderHomeBodyV246r.apply(this,arguments);var el=$('#homeBody');if(el)el.innerHTML=gkTabHTML()};
var mehrHTMLV246r=mehrHTML;mehrHTML=function(){var h=mehrHTMLV246r.apply(this,arguments);if(isAdmin()||!gdDarf()||h.indexOf('data-t="geld"')>=0)return h;var r='<button class="mrow" data-act="nav" data-t="geld">'+I.bank+'<span><b>Konten</b></span>'+I.chevR+'</button>',i=h.indexOf('<button class="mrow"');return i<0?h:h.slice(0,i)+r+h.slice(i)};
/* Einträge der Person: bis der Admin sie übernimmt, als eigener Datensatz */
function gkEin(o){return newRec('kontoein',Object.assign({at:Date.now(),von:userName(),uid:(Auth.user||{}).id||''},o))}
var gdNeuV246=gdNeu;gdNeu=function(o){return isAdmin()?gdNeuV246.apply(this,arguments):gkEin(o)};
var gdStandNeuV246=gdStandNeu;gdStandNeu=function(id,d,c,q){if(isAdmin())return gdStandNeuV246.apply(this,arguments);if(!gdDarfKo(id))return null;return gkEin({art:'stand',ko:id,d:d,c:c,q:q,cur:(gdKonto(id)||{}).cur||CUR()})};
var gdOrteV246=gdOrte;gdOrte=function(){var L=gdOrteV246.apply(this,arguments);return isAdmin()?L:L.filter(function(x){return x==='kasse'?kasDarf():x==='karte'?gdDarfKo(gdKontoFuer('ein').id):gdDarfKo(x)})};
var gdFremdKontoV246=gdFremdKonto;gdFremdKonto=function(){return isAdmin()?gdFremdKontoV246.apply(this,arguments):undefined};
/* Gerät des Admins: Einträge übernehmen (nur von Personen mit Freigabe) und die letzten Stände spiegeln */
var GKT=0;function gkAbgleichen(){clearTimeout(GKT);GKT=setTimeout(function(){try{if(gkLauf())stay()}catch(e){console.warn('Konten',e)}},400)}
function gkLauf(){if(!isAdmin()||!Auth.unlocked)return 0;var n=0,E=recs('kontoein'),K=gdKonten(),T=K.filter(function(k){return gkTeilt(k.id)});
  if(!bilEntsperrt()){if((E.length||T.length)&&!BIL_ZU&&bilAdmin()&&!(bilKeyRec()&&!bilKeyRec().adm))bilOeffnen(null,true).then(function(x){if(x==='offen')gkAbgleichen();else BIL_ZU=true},function(){BIL_ZU=true});return 0}
  E.sort(function(a,b){return (a.at||0)-(b.at||0)}).forEach(function(r){var u=r.uid||r.createdBy||'',ok=r.art==='stand'?gdDarfKo(r.ko,u):r.art==='um'&&[r.von,r.nach].some(function(x){return gdDarfKo(x,u)}),q;
    if(ok&&r.art==='stand'&&gdKonto(r.ko)){q=gdStandNeu(r.ko,r.d,r.c,r.q||'hand');if(q&&r.von){q.von=r.von;bilSave(q)}}
    else if(ok&&r.art==='um'&&r.bk)gdAuszahlung({dt:r.d,betrag:r.c/gT(),id:r.bk,wer:r.text||'',text:'',konto:(gdKonto(r.nach)||{}).iban||''});
    else if(ok&&r.art==='um'&&r.c>0&&!gdRecs().some(function(x){return x.ein===r.id})){var o={art:'um',von:r.von,nach:r.nach,d:r.d,c:r.c,text:r.text||'',cur:r.cur||CUR(),ein:r.id};['geb','c2'].forEach(function(x){if(r[x]!=null)o[x]=r[x]});gdNeu(o)}
    delRec(r);n++});
  K.forEach(function(k){var id='kb_'+k.id,b=rec(id),S=gdStaende(k.id),s=S[S.length-1];if(T.indexOf(k)<0||!s){if(b){delRec(b);n++}return}if(b&&b.d===s.d&&b.c===s.c)return;var d={ko:k.id,d:s.d,c:s.c,cur:k.cur,at:s.at||Date.now(),von:s.von||''};if(b){Object.assign(b,d);touch(b,{now:true})}else newRec('kontoblick',Object.assign({id:id},d));n++});
  return n}
var gdStandOkV246=gdStandOk;gdStandOk=function(){var r=gdStandOkV246.apply(this,arguments);if(isAdmin())gkAbgleichen();return r};
var gdDateiStaendeV246=gdDateiStaende;gdDateiStaende=function(){var r=gdDateiStaendeV246.apply(this,arguments);if(isAdmin())gkAbgleichen();return r};
var afterUnlockV246r=afterUnlock;afterUnlock=async function(){var r=await afterUnlockV246r.apply(this,arguments);try{setTimeout(gkAbgleichen,6000)}catch(e){}return r};
var mergeIncomingV246r=mergeIncoming;mergeIncoming=async function(){var r=await mergeIncomingV246r.apply(this,arguments);try{if(isAdmin()&&recs('kontoein').length)gkAbgleichen()}catch(e){}return r};
