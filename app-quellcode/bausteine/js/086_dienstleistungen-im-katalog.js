/* ⟪Baustein dienst226⟫ */
/* ===== 2.26: Dienstleistungen im Katalog =====
   Katalogeinträge mit art:'dienst' sind Dienstleistungen: Preis pro Einheit (Stunde, Pauschal, Stück, km, Meter), inkl. MWST.
   In Offerten, Rechnungen und Bestellungen werden sie als Leistung (mw 'leist') übernommen und zählen damit zur Dienstleistung
   (Rechnungsteil «Dienstleistung» statt «Produktekauf»). Im Geräte-Wähler erscheinen sie nicht. */
var DL_EH=[['h','pro Stunde'],['Pauschal','Pauschal'],['Stk.','pro Stück'],['km','pro km'],['m','pro Meter']];
function dlIst(it){return !!(it&&it.art==='dienst')}
function dlEinheit(it){return (it&&String(it.einheit||'').trim())||'h'}
function dlEhLabel(eh){for(var i=0;i<DL_EH.length;i++)if(DL_EH[i][0]===eh)return DL_EH[i][1];return eh}
function dlKatStd(){try{var l=uiL(),r=l?uiText('Dienstleistungen',l):null;return r||'Dienstleistungen'}catch(e){return 'Dienstleistungen'}}
(function(){var st=document.createElement('style');st.textContent='.dltag{display:inline-block;font-style:normal;font-size:11px;font-weight:600;line-height:16px;padding:0 7px;border-radius:999px;background:var(--plate-a,#EEF5FC);color:var(--ink-2,#445);border:1px solid var(--line,#d6dde6);margin-right:6px;vertical-align:1px}.ekline select[data-kf="einheit"]{margin-left:6px;max-width:150px}';document.head.appendChild(st)})();
function dlZeileHTML(it){var eh=dlEinheit(it),o=DL_EH.slice();if(!o.some(function(x){return x[0]===eh}))o.push([eh,eh]);
  return '<div class="hint ekline"><i class="dltag">Dienstleistung</i><span>Einheit</span><select data-kat="'+esc(it.id)+'" data-kf="einheit" aria-label="Einheit">'+
    o.map(function(x){return '<option value="'+esc(x[0])+'"'+(x[0]===eh?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')+'</select></div>'}
function dlNeuHTML(){if(!isAdmin()||katLokalAn())return '';return '<div class="card" id="dlNeu"><h2>Neue Dienstleistung</h2><p class="hint" style="margin:0 0 10px">Preis pro Einheit, inkl. MWST. In Offerten und Rechnungen zählt sie als Dienstleistung.</p><div class="grid">'+
  '<label class="fld wide"><span class="lab">Bezeichnung</span><input id="dlNeuName" placeholder="z. B. Beratung vor Ort"></label>'+
  '<label class="fld"><span class="lab">Preis CHF inkl. MWST</span><input id="dlNeuPreis" inputmode="decimal" placeholder="leer = Preis offen"></label>'+
  '<label class="fld"><span class="lab">Einheit</span><select id="dlNeuEh">'+DL_EH.map(function(x){return '<option value="'+esc(x[0])+'">'+esc(x[1])+'</option>'}).join('')+'</select></label>'+
  '<label class="fld"><span class="lab">Art.-Nr. (optional)</span><input id="dlNeuArt" placeholder="leer = ab 5000 automatisch"></label>'+
  '<label class="fld wide"><span class="lab">Kategorie</span><input id="dlNeuKat" list="katKats" placeholder="'+esc(dlKatStd())+'"></label></div>'+
  '<div class="actions"><button class="btn primary" data-act="dl-add">'+I.plus+'Dienstleistung hinzufügen</button></div></div>'}
/* Katalogseite: Knopf «Alle Dienstleistungen», Karte «Neue Dienstleistung», Suche */
var katalogPageHTMLV226=katalogPageHTML;
katalogPageHTML=function(){var h=katalogPageHTMLV226.apply(this,arguments);
  try{h=h.replace('<button type="button" class="btn" data-act="et-all">','<button type="button" class="btn" data-act="dl-all">Alle Dienstleistungen</button><button type="button" class="btn" data-act="et-all">');
    var a='<div class="actions"><button class="btn ghost danger" data-act="kat-reset">',i=h.indexOf(a);
    if(i>=0)h=h.slice(0,i)+dlNeuHTML()+h.slice(i);else h+=dlNeuHTML();
    h=h.replace('placeholder="Produkt oder Art.-Nr. suchen"','placeholder="Produkt, Dienstleistung oder Art.-Nr. suchen"')}catch(e){console.warn(e)}
  return h};
/* Tabelle: Einheit und Kennzeichen bei Dienstleistungen; Filter «nur Dienstleistungen» */
var katTableHTMLV226=katTableHTML;
katTableHTML=function(){var nur=S.kk==='__dl',k0=katalog,kk0=S.kk,h;
  if(nur){katalog=function(){return k0().filter(dlIst)};S.kk='alle';S.kall=true}
  try{h=katTableHTMLV226.apply(this,arguments)}finally{if(nur){katalog=k0;S.kk=kk0}}
  try{katalog().forEach(function(it){if(!dlIst(it))return;var id=String(it.id).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    h=h.replace(new RegExp('(<input data-kat="'+id+'" data-kf="name" value="[^"]*">)'),function(m){return m+dlZeileHTML(it)})})}catch(e){console.warn(e)}
  if(nur&&!katalog().some(dlIst))h='<div class="emptyline">Noch keine Dienstleistungen. Rechts eine neue Dienstleistung erfassen.</div>';
  return h};
/* Auswahl «Aus dem Katalog»: Dienstleistungen gekennzeichnet; nicht bei Geräten */
function dlOhne(){try{var k=KP&&KP.target&&KP.target.kind;if(k==='geraet'||k==='kgeraet')return true;if(k==='row'){var e=E();if(e&&e.type==='IA')return true}}catch(e){}return false}
var renderKatResV226=renderKatRes;
renderKatRes=function(){var k0=katalog,r;
  if(dlOhne()){katalog=function(){return k0().filter(function(x){return !dlIst(x)})};try{return renderKatResV226.apply(this,arguments)}finally{katalog=k0}}
  r=renderKatResV226.apply(this,arguments);
  try{var el=$('#katres');if(el){var m={};katalog().forEach(function(it){if(dlIst(it))m[it.id]=it});
    el.querySelectorAll('[data-act="kat-pick"]').forEach(function(b){var it=m[b.dataset.id];if(!it)return;var sp=b.querySelector('span');if(!sp)return;
      sp.innerHTML='<i class="dltag">Dienstleistung</i>'+(it.preis!=null&&String(it.preis)!==''?'CHF '+chf(+it.preis)+' · '+esc(dlEhLabel(dlEinheit(it))):esc('Preis nachtragen'))+(it.hinweis?' · '+esc(it.hinweis):'')});
    try{uiApply(el)}catch(e){}}}catch(e){console.warn(e)}
  return r};
/* Übernehmen: als Leistung mit Einheit */
var katPickV226=katPick;
katPick=function(id){var it=katalog().filter(function(x){return x.id===id})[0];
  if(!dlIst(it)||!KP)return katPickV226.apply(this,arguments);
  var t=KP.target||{},p=katPreis(it),eh=dlEinheit(it);
  if(t.kind==='geraet'||t.kind==='kgeraet'){toast('Dienstleistungen sind keine Geräte.');return}
  if(t.kind==='kv'){var a3=kvHost();a3.kv=a3.kv||{};kvPos(a3).push({text:it.name,menge:1,einheit:eh,preis:p||0,unbekannt:p==null,mw:'leist',edited:true});touch(a3);closeDialog();stay();toast(it.name+' übernommen');return}
  if(t.kind==='rechnung'){var a2=A();a2.rechnung.positionen.push({key:null,text:it.name,menge:1,einheit:eh,preis:p||0,unbekannt:p==null,mw:'leist',src:'manuell',edited:true});rechnungChanged(a2);closeDialog();stay();return}
  if(t.kind==='bestell'){var a=A();a.bestellung=a.bestellung||{rows:[]};var br=a.bestellung.rows,nb={text:it.name,menge:'1',artnr:it.artnr||'',preis:p==null?'':String(p),unbekannt:p==null,mw:'leist',einheit:eh};
    if(br.length&&!String(br[br.length-1].text||'').trim())br[br.length-1]=nb;else br.push(nb);touch(a);closeDialog();stay();return}
  var res=katPickV226.apply(this,arguments);
  try{if(t.kind==='row'){var e=E();if(e&&e.rows){var x=t.i!=null?e.rows[t.i]:null;if(!x)for(var i=e.rows.length-1;i>=0;i--)if(e.rows[i]&&e.rows[i].bezeichnung===it.name){x=e.rows[i];break}
    if(x){x.mw='leist';x.einheit=eh;touch(e)}}}}catch(err){console.warn(err)}
  return res};
/* Bestellungen: Einheit der Zeile in die Rechnung übernehmen */
var bestellZeilenV226=bestellZeilen;
bestellZeilen=function(a){var z=bestellZeilenV226.apply(this,arguments);
  try{if(a&&!a.vertragId){var rows=(a.bestellung&&a.bestellung.rows)||[];z.forEach(function(p){var m=/^b:(.+)$/.exec(p.key||''),r=m&&rows.filter(function(x,i){return x&&String(x.zid||i)===m[1]})[0];if(r&&String(r.einheit||'').trim())p.einheit=r.einheit})}}catch(e){}
  return z};
/* Dienstleistungen sind keine Geräte */
if(typeof platLineHTML==='function'){var platLineHTMLV226=platLineHTML;platLineHTML=function(it){return dlIst(it)?'':platLineHTMLV226.apply(this,arguments)}}
var katIstGeraetV226=katIstGeraet;katIstGeraet=function(it){return dlIst(it)?false:katIstGeraetV226.apply(this,arguments)};
if(typeof istGeraetKat==='function'){var istGeraetKatV226=istGeraetKat;istGeraetKat=function(katId){try{var it=katalog().filter(function(x){return x.id===katId})[0];if(dlIst(it))return false}catch(e){}return istGeraetKatV226.apply(this,arguments)}}
/* Export und Import: Spalten «Typ» und «Einheit» */
var lstRowsOfV226=lstRowsOf;
lstRowsOf=function(kind,items){var rk=lstRowsOfV226.apply(this,arguments);if(kind!=='katalog')return rk;
  try{rk[0]=rk[0].concat(['Typ','Einheit']);(items||[]).forEach(function(it,i){if(rk[i+1])rk[i+1]=rk[i+1].concat([dlIst(it)?'Dienstleistung':'Produkt',dlIst(it)?dlEinheit(it):String(it.einheit||'')])})}catch(e){}
  return rk};
var lstApplyV226=lstApply;
lstApply=function(kind,aoa){var res=lstApplyV226.apply(this,arguments);if(kind!=='katalog'||!res)return res;
  try{var head=(aoa[0]||[]).map(function(x){return String(x||'').toLowerCase().trim()}),ct=head.indexOf('typ'),ce=head.indexOf('einheit'),ci=-1,ca=-1,cn=-1;
    if(ct<0&&ce<0)return res;
    head.forEach(function(h,i){if(ci<0&&h.indexOf('intern')>=0)ci=i;if(ca<0&&h.indexOf('art')>=0&&h.indexOf('nr')>=0)ca=i;if(cn<0&&(h.indexOf('bezeichn')>=0||h==='name'))cn=i});
    var items=clone(katalog()),ch=0;
    aoa.slice(1).forEach(function(r){function g(i){return (i>=0&&i<r.length)?String(r[i]==null?'':r[i]).trim():''}
      var typ=g(ct).toLowerCase(),eh=g(ce),id=g(ci),art=g(ca),nm=g(cn);if(!typ&&!eh)return;
      var it=null;items.some(function(x){if((id&&x.id===id)||(!id&&art&&String(x.artnr||'').toLowerCase()===art.toLowerCase())||(!id&&!art&&nm&&x.name===nm)){it=x;return true}return false});
      if(!it||it.q==='eigen')return;
      if(/dienst|service|leist/.test(typ))it.art='dienst';else if(/produkt|product|ware|artikel/.test(typ))delete it.art;
      if(eh)it.einheit=eh;ch++});
    if(ch)saveKatalog(items)}catch(e){console.warn(e)}
  return res};
/* Knöpfe */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('[data-act]'):null;if(!b)return;var act=b.dataset.act;
  if(act==='kat-all'&&S.kk==='__dl'){S.kk='alle';return}
  if(act==='dl-all'){ev.preventDefault();ev.stopPropagation();try{clearTimeout(KAT_T)}catch(e){}S.kall=true;S.kq='';S.kk='__dl';var q=$('#katPq');if(q)q.value='';
    $$('[data-act="katp-kat"]').forEach(function(y){y.setAttribute('aria-pressed','false')});var t=$('#katTab');if(t){t.innerHTML=katTableHTML();try{uiApply(t)}catch(e){}}return}
  if(act==='dl-add'){ev.preventDefault();ev.stopPropagation();if(!katDarfNeu())return;var nn=String(($('#dlNeuName')||{}).value||'').trim();if(!nn){toast('Bitte eine Bezeichnung eintragen.');return}
    var pr=String(($('#dlNeuPreis')||{}).value||'').trim(),it={id:'u'+Date.now().toString(36),art:'dienst',kat:String(($('#dlNeuKat')||{}).value||'').trim()||dlKatStd(),name:nn,
      artnr:String(($('#dlNeuArt')||{}).value||'').trim(),preis:pr?num(pr):null,einheit:($('#dlNeuEh')||{}).value||'h',q:'eigen'};
    var an=artAssign('katalog',it);saveKatalog(clone(katalog()).concat([it]));if(an)artRaise('katalog',an);S.kk='__dl';S.kall=true;S.kq='';katalogEditor();toast(nn+' hinzugefügt');return}
},true);

