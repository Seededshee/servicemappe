/* ===== ab 1.42: Servicegang mit den Geräten des Auftrags, Bereich Laden strenger, Einsatzort auf den Formularen ===== */
/* Einsatzort: Auftragsblatt und Servicerapport nennen ihn neben der Kundenadresse */
function kundeZeileEo(k,a,EN){var s=adresseZeilen(k).join(', ');try{if(!a||!a.adr)return s;var f=function(L){return Array.isArray(L)?L.filter(function(y){return y&&y.id===a.adr})[0]:null},x=f(k&&k.adressen);
  if(!x){var kk=rec(a.kundeId);x=f(kk&&kk.adressen)}var z=x?adrZeile(x):'';return z?s+' · '+(EN?'Service address: ':t_('Einsatzort: '))+z:s}catch(err){return s}}
/* Servicegang: das Gerät kommt aus den Geräten des Auftrags; bei mehreren lassen sich einzelne abwählen (e.gids) */
function sgGids(e,a){var ids=vgList(a).map(function(g){if(!g.id)g.id=newId();return g.id}),cur=e&&Array.isArray(e.gids)?e.gids.filter(function(x){return ids.indexOf(x)>=0}):[];return cur.length?cur:ids}
var geraeteCardHTMLV141=geraeteCardHTML;
geraeteCardHTML=function(a){var h=geraeteCardHTMLV141.apply(this,arguments);if(S.view!=='einsatz'||!a)return h;var e=E(),G=vgList(a),mehr=G.length>1&&e&&(e.type==='SF'||e.type==='SR');
  h=h.replace('Aus dem Katalog wählen oder frei erfassen.','Die Geräte des Auftrags. Seriennummer und Foto hier ergänzen.'+(mehr?' Gilt der Servicegang nicht für alle, die anderen abwählen.':''));
  if(mehr){var on=sgGids(e,a);h=h.replace(/(data-act="g-del" data-i="(\d+)">[\s\S]*?<\/button><\/div>)/g,function(m,x,i){var g=G[+i];return g?x+'<label class="sgchk"><input type="checkbox" data-sggi="'+esc(g.id)+'"'+(on.indexOf(g.id)>=0?' checked':'')+'>In diesem Servicegang</label>':x})}
  if(G.length)h=h.replace(/<button type="button" class="btn(?: primary)?" data-act="g-kat">[\s\S]*?<\/button>/,'');
  return h};
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.sggi==null||!Auth.unlocked)return;var e=E(),a=e?auftragOf(e):null;if(!e||!a)return;
  var ids=vgList(a).map(function(g){return g.id}),on=sgGids(e,a).slice(),id=t.dataset.sggi,i=on.indexOf(id);
  if(t.checked){if(i<0)on.push(id)}else if(i>=0)on.splice(i,1);
  if(!on.length){t.checked=true;toast('Mindestens ein Gerät gehört zum Servicegang.');return}
  if(on.length>=ids.length)delete e.gids;else e.gids=on;touch(e,{keepStatus:true});syncGeraete(a)});
var syncGeraeteV141=syncGeraete;
syncGeraete=function(a){var r=syncGeraeteV141.apply(this,arguments);try{if(!a)return r;var g=vgList(a),alleSn=g.map(function(x){return x.sn}).filter(Boolean).join(', ');
  einsaetzeOf(a).forEach(function(e){if(!Array.isArray(e.gids)||!e.gids.length||(e.type!=='SF'&&e.type!=='SR')||(e.type==='SF'&&e.status==='erledigt'))return;
    var G=g.filter(function(x){return e.gids.indexOf(x.id)>=0});if(!G.length)return;e.f=e.f||{};e.f.geraet_modell=G.map(function(x){return x.name}).filter(Boolean).join(', ');
    var sn=G.map(function(x){return x.sn}).filter(Boolean).join(', ');if(sn||!e.f.geraet_serie||e.f.geraet_serie===alleSn)e.f.geraet_serie=sn;touch(e,{keepStatus:true})})}catch(err){console.warn(err)}return r};
/* Bereich Laden: Servicegänge öffnen sich nur als Werkstattreparatur, auch bestehende */
var goV141=go;
go=function(view,o){if(view==='einsatz'&&istBereich('laden')){var e=o&&o.eid?rec(o.eid):null;if(e&&e.type!=='WR'){toast(meineBereiche().length>1?'Im Bereich Laden öffnen sich nur Werkstattreparaturen. Für diesen Servicegang oben den Bereich wechseln.':'Servicegänge vor Ort bearbeiten Service und Büro.');return}}
  return goV141.apply(this,arguments)};
/* ===== ab 1.43: Geräte im Servicegang wieder hinzufügen, Formular «Service-Auftrag» leichter finden, Hilfetexte in einer Zeile ===== */
/* Servicegang: abgewählte Geräte stehen in e.gidsAus; neu hinzugefügte gehören automatisch dazu (ersetzt e.gids aus 1.42) */
function sgAus(e,a){if(!e)return [];var ids=vgList(a).map(function(g){if(!g.id)g.id=newId();return g.id});
  if(Array.isArray(e.gids)){var inc=e.gids;e.gidsAus=ids.filter(function(x){return inc.indexOf(x)<0});delete e.gids;touch(e,{keepStatus:true})}
  return (Array.isArray(e.gidsAus)?e.gidsAus:[]).filter(function(x){return ids.indexOf(x)>=0})}
sgGids=function(e,a){var aus=sgAus(e,a);return vgList(a).map(function(g){return g.id}).filter(function(x){return aus.indexOf(x)<0})};
geraeteCardHTML=function(a){var h=geraeteCardHTMLV141.apply(this,arguments);if(S.view!=='einsatz'||!a)return h;var e=E(),G=vgList(a),mehr=G.length>1&&e&&(e.type==='SF'||e.type==='SR');
  h=h.replace('Aus dem Katalog wählen oder frei erfassen.','Die Geräte des Auftrags. Fehlt eines, unten hinzufügen.'+(mehr?' Gilt der Servicegang nicht für alle, die anderen abwählen.':''));
  if(mehr){var aus=sgAus(e,a);h=h.replace(/(data-act="g-del" data-i="(\d+)">[\s\S]*?<\/button><\/div>)/g,function(m,x,i){var g=G[+i];return g?x+'<label class="sgchk"><input type="checkbox" data-sgaus="'+esc(g.id)+'"'+(aus.indexOf(g.id)<0?' checked':'')+'>In diesem Servicegang</label>':x})}
  return h};
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.sgaus==null||!Auth.unlocked)return;var e=E(),a=e?auftragOf(e):null;if(!e||!a)return;
  var ids=vgList(a).map(function(g){return g.id}),aus=sgAus(e,a).slice(),id=t.dataset.sgaus,i=aus.indexOf(id);
  if(t.checked){if(i>=0)aus.splice(i,1)}else if(i<0)aus.push(id);
  if(aus.length>=ids.length){t.checked=true;toast('Mindestens ein Gerät gehört zum Servicegang.');return}
  if(aus.length)e.gidsAus=aus;else delete e.gidsAus;touch(e,{keepStatus:true});syncGeraete(a)});
syncGeraete=function(a){var r=syncGeraeteV141.apply(this,arguments);try{if(!a)return r;var g=vgList(a),ku=g.filter(function(x){return gHerk(x)==='kunde'}),basis=ku.length?ku:g,alleSn=basis.map(function(x){return x.sn}).filter(Boolean).join(', ');
  einsaetzeOf(a).forEach(function(e){if(Array.isArray(e.gids))sgAus(e,a);var aus=Array.isArray(e.gidsAus)?e.gidsAus:[];if(!aus.length||(e.type!=='SF'&&e.type!=='SR')||(e.type==='SF'&&e.status==='erledigt'))return;
    var G=basis.filter(function(x){return aus.indexOf(x.id)<0});if(!G.length)G=g.filter(function(x){return aus.indexOf(x.id)<0});if(!G.length)return;e.f=e.f||{};e.f.geraet_modell=G.map(function(x){return x.name}).filter(Boolean).join(', ');
    var sn=G.map(function(x){return x.sn}).filter(Boolean).join(', ');if(sn||!e.f.geraet_serie||e.f.geraet_serie===alleSn)e.f.geraet_serie=sn;touch(e,{keepStatus:true})})}catch(err){console.warn(err)}return r};
/* Formular «Service-Auftrag»: in der Auswahl klar beschrieben; ausführlicher Servicegang und Installation lassen sich darauf umstellen */
if(SG_WAHL[0]&&SG_WAHL[0][0]==='SF')SG_WAHL[0][3]='Das gewohnte Papierformular, digital: ausgeführte Arbeiten, Material und Unterschrift.';
function sfWechselOk(e){return !!e&&(e.type==='SR'||e.type==='IA')&&e.status!=='erledigt'&&!(e.sig&&Object.keys(e.sig).some(function(k){return !!e.sig[k]}))}
function sfWechseln(e){var a=auftragOf(e);if(!a||!sfWechselOk(e))return;var alt=e.type,ak=SCHEMA[alt]&&SCHEMA[alt].staffKey,nk=SCHEMA.SF.staffKey;e.f=e.f||{};
  if(ak&&nk&&ak!==nk&&e.f[ak]&&!e.f[nk])e.f[nk]=e.f[ak];
  if(alt==='IA')e.lauf=nextSgNr(a.kundeId);
  if(!e.termin)e.termin={datum:e.f.datum||todayISO(),zeit:e.f.zeit||zeitRund()};
  e.type='SF';e.vonTyp=alt;lsSet('servicemappe.sgForm','SF');logEvent(a,'Servicegang auf das Formular «Service-Auftrag» umgestellt');
  touch(e,{now:true});touch(a,{meta:true});syncGeraete(a);S.section=SCHEMA.SF.sections[0].id;render();toast('Weiter mit dem Formular «Service-Auftrag»')}
function sfWechselKarte(){if(S.view!=='einsatz'||document.getElementById('sfWechsel'))return;var e=E();if(!sfWechselOk(e))return;var secs=(SCHEMA[e.type]&&SCHEMA[e.type].sections)||[];
  if(!secs.length||(S.section&&S.section!==secs[0].id))return;var h1=document.querySelector('#app h1');if(!h1)return;
  h1.insertAdjacentHTML('afterend','<div class="card sfw" id="sfWechsel"><p><b>Einfacher mit dem Formular</b><br>Wie auf Papier: ausgeführte Arbeiten, Material, Unterschrift.</p><button type="button" class="btn" data-act="sf-wechsel">'+(I.clip||'')+'Stattdessen mit dem Formular</button></div>')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="sf-wechsel"]');if(!b||!Auth.unlocked)return;var e=E();if(!sfWechselOk(e))return;
  confirmDialog('Mit dem Formular weiterfahren?','Der Servicegang wird zum «Service-Auftrag», wie auf Papier. Was schon erfasst ist, bleibt gespeichert.','Zum Formular',function(){sfWechseln(rec(e.id))})});
/* Hilfetexte: eine kurze Zeile, mehr hinter dem «?» */
function satzTeilen(t){t=String(t||'');var re=/([.!?])\s+(?=[A-ZÄÖÜ«„(])/g,m;
  while((m=re.exec(t))){var w=(t.slice(0,m.index).match(/(\S+)$/)||['',''])[1].replace(/^[(«„"'\[]+/,'').replace(/^.*[-\u2013\/]/,'');if(w.length<=1||/[.]/.test(w)||/^(z|inkl|exkl|bzw|ca|nr|max|min|evtl|usw|etc|vgl|kap|std|resp|fr|st|tel|art|abs|ggf|zzgl|str|bsp|pos|stk)$/i.test(w))continue;return [t.slice(0,m.index+1),t.slice(m.index+1).trim()]}
  return [t,'']}
Object.keys(SCHEMA).forEach(function(k){var sc=SCHEMA[k];((sc&&sc.sections)||[]).forEach(function(s){if(!s||typeof s.d!=='string'||s.d.length<=90)return;var p=satzTeilen(s.d);if(!p[1]||p[0].length<15)return;s.d0=s.d;s.tip0=s.tip;s.t1x=p[1];s.d=p[0];s.tip=s.tip?p[1]+' '+s.tip:p[1];s.d1=s.d;s.tip1=s.tip})});
function hinweiseKuerzen(root){var L=(root||document).querySelectorAll('p.hint,span.fhint,p.lead');for(var i=0;i<L.length;i++){var el=L[i];if(el.dataset.kurz||el.children.length)continue;var t=el.textContent;if(t.length<130)continue;
  var p=satzTeilen(t);if(!p[1]||p[0].length<20)continue;el.dataset.kurz='1';el.textContent=p[0]+' ';el.insertAdjacentHTML('beforeend',qh(p[1]))}}
var renderV142=render;
render=function(){var r=renderV142.apply(this,arguments);try{sfWechselKarte();hinweiseKuerzen(document.getElementById('app'))}catch(err){console.warn(err)}return r};
var openDialogV142=openDialog;
openDialog=function(){var r=openDialogV142.apply(this,arguments);try{hinweiseKuerzen(document.getElementById('scrim'))}catch(err){console.warn(err)}return r};
/* ===== ab 1.44: Kalendereinträge (kurzer Text, später ein Auftrag daraus), Auftrag aus dem Kalender, Kürzel überall, verantwortliche Person wählen ===== */
KINDS.kaleintrag=1;
var KAL_UMW=null;
function kalTs(x){if(x.k)return new Date(x.k.datum+'T'+(x.k.zeit||'00:00')+':00').getTime()||0;if(x.e)return terminTs(x.e)||0;return 0}
function kalZiel(k){var z=k&&k.auftragId?rec(k.auftragId):null;if(z&&!z.deleted)return {art:'auftrag',r:z};var v=k&&k.vorgangId?rec(k.vorgangId):null;return v&&!v.deleted?{art:'vorgang',r:v}:null}
function kalOrt(){var v=S.kalOrt;if(v==null){v=lsGet('servicemappe.kalOrt.'+((Auth.user&&Auth.user.id)||''))||'';S.kalOrt=v}return anfBasen().indexOf(v)>=0?v:''}
function xOrt(x){try{if(x.k)return x.k.ort||'';if(x.e&&x.e.zeit&&x.e.zeit.anf&&x.e.zeit.anf.basis)return x.e.zeit.anf.basis;if(x.a)return auftragStandort(x.a)||''}catch(err){}return ''}
function kalRefresh(){try{if(S.view==='home')renderHomeBody();else render()}catch(err){render()}}
/* Kalender: Einträge als goldene Punkte, sortiert nach Zeit */
var calMapV143=calMap;
calMap=function(){var m=calMapV143.apply(this,arguments);recs('kaleintrag').forEach(function(k){if(!k.datum)return;(m[k.datum]=m[k.datum]||[]).push({cls:'kn'+(kalZiel(k)?' umg':(k.erledigt?' erl':'')),k:k})});
  var o=kalOrt();Object.keys(m).forEach(function(d){if(o)m[d]=m[d].filter(function(x){var w=xOrt(x);return !w||w===o});if(!m[d].length){delete m[d];return}m[d].sort(function(x,y){return kalTs(x)-kalTs(y)})});return m};
/* Wer hat den Eintrag gemacht und wann: «(EP 26.11.)» wie bisher im Outlook-Kalender */
function erfasstKurz(r){if(!r||!r.createdAt)return '';var kz=userIstAdmin(r.createdBy,r.createdByName)?(function(){try{var n=anzeigeName(r.createdBy,r.createdByName);return n&&n!=='Admin'?(kzAusName(n)||'Admin'):'Admin'}catch(e){return 'Admin'}})():(((r.createdBy&&rec(r.createdBy))?userKz(rec(r.createdBy)):'')||kzRein(r.createdByKz)||kzAusName(r.createdByName||'')||'');
  var d=new Date(r.createdAt);return '('+(kz?kz+' ':'')+('0'+d.getDate()).slice(-2)+'.'+('0'+(d.getMonth()+1)).slice(-2)+'.)'}
function keZeit(k){return k&&k.zeit?(k.ca?'~':'')+k.zeit:''}
function keRowHTML(k){var z=kalZiel(k),fu=k.fuer?rec(k.fuer):null,pill=z?'<span class="pill ok">'+(z.art==='auftrag'?'Auftrag '+esc(z.r.nr||''):'Pendenz')+'</span>':(k.erledigt?'<span class="pill">Erledigt</span>':'<span class="pill gold">Offen</span>');
  return '<button class="orow kerow'+(z?' umg':'')+(k.erledigt?' erl':'')+'" data-act="ke-open" data-id="'+esc(k.id)+'"><span class="who">'+ucChip(k)+(fu?'<span class="kefu">→</span>'+kzChipU(fu):'')+esc(String(k.text||'').slice(0,90))+'</span>'+
    '<span class="meta">'+(k.zeit?esc(keZeit(k))+' · ':'')+'Kalendereintrag'+(k.ort?' · '+esc(k.ort):'')+' '+esc(erfasstKurz(k))+(z?' · umgewandelt'+(k.umgewandeltAt?' am '+esc(fmtDate(isoOf(k.umgewandeltAt))):''):'')+'</span><span class="side">'+pill+'</span></button>'}
var calRowV143=calRow;
calRow=function(x){if(!x)return '';if(x.k)return keRowHTML(x.k);var ef=esc(erfasstKurz(x.e||x.a));
  return x.e?orderRow(x.a,{e:x.e,cls:x.cls==='red'?'red':'',extra:ef,pill:x.cls==='ok'?'<span class="pill ok">Erledigt</span>':(x.cls==='red'?'<span class="pill red">Verpasst</span>':null)}):orderRow(x.a,{extra:'Kundenanfrage'+(ef?' '+ef:'')})};
var calendarHTMLBasisV143=calendarHTMLBasis;
calendarHTMLBasis=function(){var h=calendarHTMLBasisV143.apply(this,arguments),d=(S.cal&&S.cal.sel)||todayISO();
  var o=kalOrt(),seg='<div class="seg kalort" role="group" aria-label="Standort">'+[['','Alle']].concat(anfBasen().map(function(b){return [b,b]})).map(function(x){return '<button type="button" data-act="kal-ort" data-v="'+esc(x[0])+'" aria-pressed="'+(o===x[0])+'">'+esc(x[1])+'</button>'}).join('')+'</div>';if(anfBasen().length<2)seg='';
  return seg+h.replace('<div class="calday">','<div class="calday"><div class="actions kalneu"><button type="button" class="btn" data-act="kal-neu" data-d="'+esc(d)+'">'+I.plus+'Eintrag</button><button type="button" class="btn" data-act="kal-auftrag" data-d="'+esc(d)+'">'+I.plus+'Auftrag</button></div>')};
/* Eintrag erfassen und bearbeiten */
function keDialog(k,iso){var neu=!k,z=k?kalZiel(k):null,d=k?k.datum:(iso||todayISO());
  openDialog('<h2>'+(neu?'Neuer Kalendereintrag':'Kalendereintrag')+'</h2><p class="hint" style="margin:0 0 10px">Kurz notieren, worum es geht.'+qh('Der Eintrag steht im Kalender und am Tag selbst auf «Heute». Später lässt sich daraus ein Auftrag machen; der Eintrag zeigt dann, in welchen.')+'</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Datum</span><input type="date" id="keDatum" value="'+esc(d)+'"></label><label class="fld"><span class="lab">Zeit (frei lassen = ganzer Tag)</span><input type="time" id="keZeit" value="'+esc(k&&k.zeit||'')+'"></label></div>'+
    '<label class="kechk"><input type="checkbox" id="keCa"'+(k&&k.ca?' checked':'')+'> Zeit nur ungefähr (~)</label>'+
    '<label class="fld wide"><span class="lab">Worum geht es?</span><textarea id="keText" rows="3" maxlength="300" placeholder="z. B. Herr Meier zurückrufen">'+esc(k&&k.text||'')+'</textarea></label>'+
    '<div class="grid"><label class="fld"><span class="lab">Standort</span><select id="keOrt">'+keOrte(k).map(function(b){var cur=k?(k.ort||''):(kalOrt()||standortOf(Auth.user&&Auth.user.id)||anfBasen()[0]);return '<option'+(cur===b?' selected':'')+'>'+esc(b)+'</option>'}).join('')+'</select></label></div>'+
    '<div class="fld wide"><span class="lab">Für wen? (Kürzel, freiwillig)</span><div class="kefuer">'+benutzer().filter(function(u){return !u.disabled&&!u.deleted}).map(function(u){var on=k&&k.fuer===u.id;return '<button type="button" class="kzbtn'+(on?' on':'')+'" data-act="ke-fuer" data-id="'+esc(u.id)+'" aria-pressed="'+!!on+'">'+kzChipU(u)+'<span>'+esc(userKz(u)||'Admin')+'</span></button>'}).join('')+'</div><input type="hidden" id="keFuer" value="'+esc(k&&k.fuer||'')+'"></div>'+
    (neu?'':'<p class="hint" style="margin:8px 0 0">'+ucChip(k)+'Erfasst'+(k.createdByName?' von <b>'+esc(anzeigeName(k.createdBy,k.createdByName)||k.createdByName)+'</b>':'')+(k.createdAt?' am '+esc(fmtStamp(k.createdAt)):'')+'</p>'+
      (z?'<div class="note" style="margin:10px 0 0">'+I.check+' '+(z.art==='auftrag'?'In Auftrag umgewandelt · <b>'+esc(z.r.nr||'')+'</b>':'In Pendenz umgewandelt')+(k.umgewandeltVon?' · '+esc(k.umgewandeltVon):'')+(k.umgewandeltAt?' · '+esc(fmtStamp(k.umgewandeltAt)):'')+' '+(z.art==='auftrag'?'<button type="button" class="linkbtn" data-act="ke-auftrag" data-id="'+esc(z.r.id)+'">Auftrag öffnen</button>':'')+'</div>':
        '<label class="kechk"><input type="checkbox" id="keErl"'+(k.erledigt?' checked':'')+'> Erledigt, ohne Auftrag</label>'))+
    '<div class="foot">'+(!neu&&pDelete()?'<button class="btn ghost danger" data-act="ke-del" data-id="'+esc(k.id)+'">Löschen</button>':'')+'<button class="btn" data-act="dlg-close">Abbrechen</button>'+
    (!neu&&!z?'<button class="btn" data-act="ke-umw" data-id="'+esc(k.id)+'">Auftrag daraus erstellen</button>':'')+'<button class="btn primary" data-act="ke-ok"'+(neu?'':' data-id="'+esc(k.id)+'"')+'>Speichern</button></div>');
  setTimeout(function(){var t=document.getElementById('keText');if(t&&neu)t.focus()},50)}
function keSpeichern(id){var d=($('#keDatum')||{}).value,z=($('#keZeit')||{}).value||'',t=String(($('#keText')||{}).value||'').trim();
  if(!d){toast('Bitte ein Datum wählen.');return null}if(!t){toast('Bitte kurz notieren, worum es geht.');return null}
  var ca=!!($('#keCa')&&$('#keCa').checked&&z),ort=($('#keOrt')||{}).value||'',fu=($('#keFuer')||{}).value||'';
  var k=id?rec(id):null;if(k){k.datum=d;k.zeit=z;k.ca=ca;k.text=t;k.ort=ort;k.fuer=fu;var e=$('#keErl');if(e)k.erledigt=!!e.checked;touch(k,{now:true})}else k=newRec('kaleintrag',{datum:d,zeit:z,ca:ca,text:t,ort:ort,fuer:fu,erledigt:false});
  S.cal=S.cal||{};var dt=new Date(d+'T12:00:00');S.cal.sel=d;S.cal.y=dt.getFullYear();S.cal.m=dt.getMonth();return k}
/* Aus dem Eintrag einen Auftrag machen: der gewohnte Weg «Neu erfassen», Text und Datum sind schon eingetragen */
function kalUmwandeln(k){if(!k||kalZiel(k))return;closeDialog();newDialog(null);NF.text=k.text||'';NF.datum=k.datum||'';NF.zeit=k.zeit||'';NF.kalDatum=k.datum||'';KAL_UMW={id:k.id,nf:NF,at:Date.now()}}
var newRecV143=newRec;
newRec=function(kind){var r=newRecV143.apply(this,arguments);try{if((kind==='auftrag'||kind==='vorgang')&&KAL_UMW&&KAL_UMW.nf===NF&&Date.now()-KAL_UMW.at<30*60000){var k=rec(KAL_UMW.id);KAL_UMW=null;
    if(k&&!kalZiel(k)){if(kind==='auftrag')k.auftragId=r.id;else k.vorgangId=r.id;k.umgewandeltAt=Date.now();k.umgewandeltVon=userName();touch(k,{now:true});r.kalEintragId=k.id;
      if(kind==='auftrag'&&k.fuer&&rec(k.fuer))r.verantw=k.fuer;
      if(kind==='auftrag')logEvent(r,'Aus dem Kalendereintrag vom '+fmtDate(k.datum)+': '+String(k.text||'').slice(0,120))}}}catch(err){console.warn(err)}return r};
var openDialogV143=openDialog;
openDialog=function(){var r=openDialogV143.apply(this,arguments);try{if(NF&&NF.kalDatum){var d=document.getElementById('nfDatum');if(d&&(!d.value||d.value===todayISO()))d.value=NF.kalDatum;var z=document.getElementById('nfZeit');if(z&&!z.value&&NF.zeit)z.value=NF.zeit}
  if(KAL_UMW&&KAL_UMW.nf===NF){var t=document.getElementById('nfText');if(t&&!t.value.trim())t.value=NF.text||''}}catch(err){console.warn(err)}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="ke-"],[data-act="kal-neu"],[data-act="kal-auftrag"],[data-act="kal-ort"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act;
  if(act==='kal-ort'){S.kalOrt=b.dataset.v||'';lsSet('servicemappe.kalOrt.'+((Auth.user&&Auth.user.id)||''),S.kalOrt);kalRefresh();return}
  if(act==='ke-fuer'){var hf=$('#keFuer');if(!hf)return;var neu=hf.value===b.dataset.id?'':b.dataset.id;hf.value=neu;$$('#scrim .kzbtn').forEach(function(x){var on=x.dataset.id===neu;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});return}
  if(act==='kal-neu'){keDialog(null,b.dataset.d);return}
  if(act==='kal-auftrag'){newDialog(null);NF.datum=b.dataset.d;NF.kalDatum=b.dataset.d;return}
  if(act==='ke-open'){var k0=rec(b.dataset.id);if(k0)keDialog(k0);return}
  if(act==='ke-ok'){var k1=keSpeichern(b.dataset.id||'');if(k1){closeDialog();kalRefresh();toast('Kalendereintrag gespeichert')}return}
  if(act==='ke-umw'){var k2=rec(b.dataset.id);if(!k2)return;var k3=keSpeichern(k2.id);if(k3)kalUmwandeln(k3);return}
  if(act==='ke-auftrag'){closeDialog();go('auftrag',{id:b.dataset.id});return}
  if(act==='ke-del'){var k4=rec(b.dataset.id);if(!k4||!pDelete())return;confirmDialog('Eintrag löschen?','«'+esc(String(k4.text||'').slice(0,60))+'» verschwindet aus dem Kalender, auf allen Geräten.','Löschen',function(){delRec(k4);kalRefresh()},true);return}});
/* «Heute»: Einträge von heute und offene von früher */
function kalHeuteHTML(){var t=todayISO(),L=recs('kaleintrag').filter(function(k){return k.datum===t||(k.datum<t&&!k.erledigt&&!kalZiel(k))}).sort(function(x,y){return kalTs({k:x})-kalTs({k:y})});
  return L.length?dsec('Kalendereinträge',L.length,L.slice(0,12).map(function(k){var h=keRowHTML(k);return k.datum<t?h.replace('<span class="pill gold">Offen</span>','<span class="pill red">Seit '+esc(fmtDate(k.datum))+'</span>'):h}).join('')):''}
var dashHTMLV143=dashHTML;
dashHTML=function(){var h=dashHTMLV143.apply(this,arguments),s='';try{s=kalHeuteHTML()}catch(err){console.warn(err)}if(!s)return h;var w=berWechselHTML();return w&&h.indexOf(w)===0?w+s+h.slice(w.length):s+h};
/* Termine verteilen: auch hier das Kürzel, wer den Auftrag erfasst hat */
var vtZeileHTMLV143=vtZeileHTML;
vtZeileHTML=function(e){var h=vtZeileHTMLV143.apply(this,arguments),a=auftragOf(e);return a?h.replace('<div class="vtt"><b>','<div class="vtt"><b>'+ucChip(a)):h};
/* Verantwortlich: von Hand per Kürzel wählen; sonst wie bisher (Techniker des nächsten Servicegangs) */
var verantwortlichV143=verantwortlich;
verantwortlich=function(a){if(a&&a.kind==='auftrag'&&a.verantw){var u=rec(a.verantw);if(u&&!u.deleted&&!u.disabled)return u.id}return verantwortlichV143.apply(this,arguments)};
function kzChipU(u){if(!u)return '';if(u.role==='admin')return '<i class="ucchip adm">'+I.shield+'</i>';var i=ucIndex(u.id);return '<i class="ucchip"'+(i>=0?' style="--ucl:'+UC_PAL[i][0]+';--ucd:'+UC_PAL[i][1]+'"':'')+'>'+esc(userKz(u)||'?')+'</i>'}
var auftragMetaHTMLV143=auftragMetaHTML;
auftragMetaHTML=function(a){var h=auftragMetaHTMLV143.apply(this,arguments);if(!a||a.kind!=='auftrag')return h;var w=verantwortlich(a),u=w?rec(w):null;
  h=h.replace(/ · Verantwortlich: <b>[^<]*<\/b>/,'');
  var btn='<button type="button" class="linkbtn vwbtn" data-act="vw-wahl">'+(u?'Verantwortlich: '+kzChipU(u)+esc(anzeigeName(u.id,u.name)||u.name||''):'Verantwortlich wählen')+(a.verantw?'':(u?' <span>(automatisch)</span>':''))+'</button>';
  var i=h.indexOf('</p>');return i>=0?h.slice(0,i)+' · '+btn+h.slice(i):h+btn};
function vwDialog(a){var cur=a.verantw||'',L=benutzer().filter(function(u){return !u.disabled&&!u.deleted}).sort(function(x,y){return (x.role==='admin')-(y.role==='admin')||String(userKz(x)).localeCompare(String(userKz(y)))});
  openDialog('<h2>Wer ist verantwortlich?</h2><p class="hint" style="margin:0 0 10px">Kürzel antippen.'+qh('Ohne Wahl gilt automatisch, wer den nächsten Servicegang hat. Die verantwortliche Person steht in den Listen und gibt der Zeile ihre Farbe.')+'</p><div class="vwpick">'+
    L.map(function(u){return '<button type="button" class="pickrow'+(cur===u.id?' on':'')+'" data-act="vw-pick" data-id="'+esc(u.id)+'" aria-pressed="'+(cur===u.id)+'">'+kzChipU(u)+'<b>'+esc(anzeigeName(u.id,u.name)||u.name||'')+'</b></button>'}).join('')+
    '<button type="button" class="pickrow'+(cur?'':' on')+'" data-act="vw-pick" data-id="" aria-pressed="'+!cur+'"><b>Automatisch</b><span>'+(hatSg()?'wer den nächsten Servicegang hat':'wer den Auftrag erfasst hat')+'</span></button></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="vw-wahl"],[data-act="vw-pick"]');if(!b||!Auth.unlocked)return;var a=A();if(!a||a.kind!=='auftrag')return;
  if(b.dataset.act==='vw-wahl'){vwDialog(a);return}
  var id=b.dataset.id||'',u=id?rec(id):null;if(id){a.verantw=id;a.verantwKz=userKz(u)||''}else{delete a.verantw;delete a.verantwKz}
  logEvent(a,'Verantwortlich: '+(u?(anzeigeName(u.id,u.name)||u.name):'automatisch'));touch(a,{now:true});closeDialog();stay();toast(u?'Verantwortlich: '+(userKz(u)||u.name):'Verantwortlich: automatisch')});
/* ===== ab 1.45: Schemas lädt nur der Admin hoch (Mitarbeiter laden sie herunter), mehrere Techniker pro Servicegang ===== */
if(!I.download)I.download='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/></svg>';
/* ---------- Schemas: hochladen, zuordnen und löschen nur der Admin; im Auftrag laden Mitarbeiter die Dateien herunter ---------- */
var kSchemaCardHTMLV144=kSchemaCardHTML;
kSchemaCardHTML=function(k){if(isAdmin())return kSchemaCardHTMLV144.apply(this,arguments);var L=kdDateien(k);
  return '<div class="card kschema" id="kSchemaCard"><h2>Schemas und Pläne <span class="cnt">'+L.length+'</span></h2><p class="hint" style="margin:0 0 8px">Zum Herunterladen.'+qh('Schemas lädt der Admin hoch und ordnet sie einer Adresse zu.')+'</p>'+
    (L.length?L.map(function(f){return '<div class="item kdrow"><div class="item-head"><b>'+esc(f.name||'Datei')+'</b><span class="hint">'+esc([adrKurz(k,f.adr),kdGroesse(f.size)].filter(Boolean).join(' · '))+'</span></div>'+(f.notiz?'<p class="hint" style="margin:4px 0 0">'+esc(f.notiz)+'</p>':'')+
      '<div class="actions"><button type="button" class="btn sm" data-act="kd-save" data-id="'+esc(f.id)+'">'+I.download+'Herunterladen</button></div></div>'}).join(''):'<div class="emptyline">Noch keine Schemas.</div>')+'</div>'};
aSchemaCardHTML=function(a){var k=kundeOf(a);if(!k||k.anon)return '';var L=kdDateien(k),adm=isAdmin();
  var L2=L.slice().sort(function(x,y){return ((x.adr||'')===(a.adr||'')?0:1)-((y.adr||'')===(a.adr||'')?0:1)});
  return '<div class="card kschema"><h2>Schemas des Kunden <span class="cnt">'+L.length+'</span></h2>'+(adm?'<input type="file" id="kdFileA" multiple hidden>':'')+
    (L2.length?L2.map(function(f){return '<div class="kdzeile"><span>'+esc(f.name||'Datei')+'<small class="hint"> · '+esc(adrKurz(k,f.adr)+' · '+kdGroesse(f.size))+'</small></span><button type="button" class="btn sm" data-act="kd-save" data-id="'+esc(f.id)+'">'+I.download+'Herunterladen</button></div>'}).join(''):'<p class="hint" style="margin:0 0 8px">Noch keine Schemas.'+(adm?'':' Der Admin lädt sie beim Kunden hoch.')+'</p>')+
    (adm?'<div class="actions"><button type="button" class="btn" data-act="kd-up">'+I.upload+'Schema hochladen</button><button type="button" class="btn ghost" data-act="open-k" data-id="'+esc(k.id)+'">Beim Kunden</button></div>':'')+'</div>'};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="kd-up"],[data-act="kd-del"]');if(!b||isAdmin())return;ev.stopImmediatePropagation();ev.preventDefault();toast('Schemas lädt nur der Admin hoch.')},true);
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.dataset&&t.dataset.kd!=null&&t.dataset.f!=null&&!isAdmin()){ev.stopImmediatePropagation();toast('Nur der Admin ändert Schemas.')}},true);
/* ---------- Mehrere Techniker: e.zugewiesen bleibt die erste Person, e.mit die weiteren (höchstens zwei) ---------- */
var SG_MAX=3;
function sgHat(e,uid){return !!(e&&uid)&&(e.zugewiesen===uid||(Array.isArray(e.mit)&&e.mit.indexOf(uid)>=0))}
function sgTechs(e){if(!e)return [];var L=[e.zugewiesen].concat(Array.isArray(e.mit)?e.mit:[]).filter(function(id,i,arr){var u=id?rec(id):null;return u&&!u.deleted&&arr.indexOf(id)===i});return L}
function sgTeamChips(e){return sgTechs(e).map(function(id){return kzChipU(rec(id))}).join('')}
function sgTeamName(id){var u=rec(id);return u?(anzeigeName(u.id,u.name)||u.name||''):''}
/* Formular: Techniker 1 und 2 aus der Einteilung, solange niemand von Hand etwas anderes geschrieben hat */
function sgTeamSync(e){if(!e)return;var n=sgTechs(e).map(sgTeamName).filter(Boolean),f=e.f=e.f||{},auto=e.tAuto=e.tAuto||{};
  function setz(key,val){if(!key)return;if(!f[key]||f[key]===auto[key]){f[key]=val;auto[key]=val}}
  if(e.type==='SF'){setz('techniker',n[0]||'');setz('techniker2',n.slice(1).join(', '))}else setz((SCHEMA[e.type]&&SCHEMA[e.type].staffKey)||'techniker',n.join(', '))}
function sgTeamSetzen(e,ids,warum){var a=auftragOf(e);ids=ids.filter(function(id,i){return id&&ids.indexOf(id)===i}).slice(0,SG_MAX);
  var alt=sgTechs(e).join(',');e.zugewiesen=ids[0]||null;e.zugewiesenName=ids[0]?sgTeamName(ids[0]):'';e.mit=ids.slice(1);if(!e.mit.length)delete e.mit;
  if(alt===ids.join(','))return;e.zugewiesenVon=userName();e.zugewiesenAt=Date.now();sgTeamSync(e);touch(e,{keepStatus:true});
  if(a){logEvent(a,egBez(e)+': Techniker '+(ids.length?ids.map(function(id){return userKz(rec(id))||sgTeamName(id)}).join(', '):'entfernt'));touch(a)}}
function sgTeamWahlHTML(e,attr){var cur=sgTechs(e),L=technikerListe();if(!L.length)return '';
  return '<div class="sgteam" '+attr+'>'+L.map(function(u){var on=cur.indexOf(u.id)>=0;return '<button type="button" class="kzbtn'+(on?' on':'')+'" data-act="sg-team" data-id="'+esc(u.id)+'" aria-pressed="'+on+'">'+kzChipU(u)+'<span>'+esc(userKz(u)||u.name||'')+'</span></button>'}).join('')+'</div>'}
function sgTeamToggle(e,id){var ids=sgTechs(e),i=ids.indexOf(id);if(i>=0)ids.splice(i,1);else{if(ids.length>=SG_MAX){toast('Höchstens '+SG_MAX+' Techniker pro Servicegang.');return false}ids.push(id)}sgTeamSetzen(e,ids);return true}
/* «Termine verteilen»: neben der Wahl der ersten Person weitere per Kürzel */
var vtZeileHTMLV144=vtZeileHTML;
vtZeileHTML=function(e){var h=vtZeileHTMLV144.apply(this,arguments);if(!e.zugewiesen)return h;var w=sgTeamWahlHTML(e,'data-eid="'+esc(e.id)+'"');
  return w?h.replace(/<\/div><\/div>$/,'</div><div class="vtmit"><span class="hint">Mit dabei:</span>'+w+'</div></div>'):h};
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.vt!=='tech')return;var row=t.closest('.vtrow'),e=row?rec(row.dataset.eid):null;if(!e)return;
  if(Array.isArray(e.mit)){e.mit=e.mit.filter(function(x){return x!==e.zugewiesen});if(!e.mit.length)delete e.mit}sgTeamSync(e);touch(e,{keepStatus:true});
  var nr=document.createElement('div'),cur=document.querySelector('.vtrow[data-eid="'+e.id+'"]');nr.innerHTML=vtZeileHTML(e);if(cur)cur.replaceWith(nr.firstChild)});
/* Im Servicegang: Team im ersten Abschnitt */
function sgTeamKarte(){if(S.view!=='einsatz'||document.getElementById('sgTeam'))return;var e=E();if(!e||e.status==='erledigt')return;var secs=(SCHEMA[e.type]&&SCHEMA[e.type].sections)||[];
  if(!secs.length||(S.section&&S.section!==secs[0].id))return;var w=sgTeamWahlHTML(e,'data-eid="'+esc(e.id)+'"');if(!w)return;var h1=document.querySelector('#app h1');if(!h1)return;
  var ref=document.getElementById('sfWechsel')||h1;ref.insertAdjacentHTML('afterend','<div class="card sgteamk" id="sgTeam"><p style="margin:0 0 6px"><b>Wer geht?</b> <span class="hint">Bis '+SG_MAX+' Personen, die erste ist verantwortlich.</span></p>'+w+'</div>')}
var renderV144=render;
render=function(){var r=renderV144.apply(this,arguments);try{sgTeamKarte()}catch(err){console.warn(err)}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="sg-team"]');if(!b||!Auth.unlocked)return;var box=b.closest('[data-eid]');
  if(box&&box.dataset.eid){var e=rec(box.dataset.eid);if(!e||!sgTeamToggle(e,b.dataset.id))return;
    var row=b.closest('.vtrow');if(row){var nr=document.createElement('div');nr.innerHTML=vtZeileHTML(e);row.replaceWith(nr.firstChild)}else if(S.view==='einsatz'){var c=document.getElementById('sgTeam');if(c)c.remove();sgTeamKarte()}return}
  var inp=document.getElementById(b.closest('.sgteam')&&b.closest('.sgteam').dataset.mitfor||'');if(!inp)return;
  var ids=inp.value?inp.value.split(','):[],i=ids.indexOf(b.dataset.id);if(i>=0)ids.splice(i,1);else{if(ids.length>=SG_MAX-1){toast('Höchstens '+SG_MAX+' Techniker pro Servicegang.');return}ids.push(b.dataset.id)}
  inp.value=ids.join(',');b.classList.toggle('on',i<0);b.setAttribute('aria-pressed',i<0)});
/* Beim Planen: «Mit dabei» unter der Wahl der Techniker-Person */
var MIT_NEXT=null;
var techEinfuegenV144=techEinfuegen;
techEinfuegen=function(id){var r=techEinfuegenV144.apply(this,arguments);try{var s=document.getElementById(id);if(s&&!document.getElementById(id+'Mit')){var L=technikerListe();if(L.length>1){var box=s.closest('label')||s.parentNode;
  box.insertAdjacentHTML('afterend','<div class="fld wide sgmitfld"><span class="lab">Mit dabei (freiwillig)</span><div class="sgteam" data-mitfor="'+id+'Mit">'+L.map(function(u){return '<button type="button" class="kzbtn" data-act="sg-team" data-id="'+esc(u.id)+'" aria-pressed="false">'+kzChipU(u)+'<span>'+esc(userKz(u)||u.name||'')+'</span></button>'}).join('')+'</div><input type="hidden" id="'+id+'Mit" value=""></div>')}}}catch(err){console.warn(err)}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="termin-ok"],[data-act="nf-create"]');if(!b||!Auth.unlocked)return;
  var m=$('#tTechMit')||$('#nfTechMit');MIT_NEXT=m&&m.value?m.value.split(',').filter(Boolean):null;setTimeout(function(){MIT_NEXT=null},0)},true);
var neuerEinsatzV144=neuerEinsatz;
neuerEinsatz=function(a){var e=neuerEinsatzV144.apply(this,arguments);try{if(e&&MIT_NEXT&&MIT_NEXT.length){var ids=(e.zugewiesen?[e.zugewiesen]:[]).concat(MIT_NEXT);MIT_NEXT=null;sgTeamSetzen(e,ids)}else if(e&&e.zugewiesen){sgTeamSync(e);touch(e,{keepStatus:true})}}catch(err){console.warn(err)}return e};
/* Kalender: Kürzel aller Techniker beim Servicegang */
calRow=function(x){if(!x)return '';if(x.k)return keRowHTML(x.k);var ef=esc(erfasstKurz(x.a)),tm=x.e?sgTeamChips(x.e):'';
  return x.e?orderRow(x.a,{e:x.e,cls:x.cls==='red'?'red':'',extra:(tm?'<span class="sgchips">'+tm+'</span> ':'')+ef,pill:x.cls==='ok'?'<span class="pill ok">Erledigt</span>':(x.cls==='red'?'<span class="pill red">Verpasst</span>':null)}):orderRow(x.a,{extra:'Kundenanfrage'+(ef?' '+ef:'')})};
/* Jeder Auftrag zeigt Kürzel und Erstelldatum, im Kalender und oben im Auftrag: «(EP 26.11.)» */
var auftragKopfHTMLV144=auftragKopfHTML;
auftragKopfHTML=function(a){var h=auftragKopfHTMLV144.apply(this,arguments),ef=erfasstKurz(a);return ef?h.replace('</b></div>','</b><small class="kzdat">'+esc(ef)+'</small></div>'):h};
/* ===== ab 1.46: «Neu erfassen» neu geordnet (Servicegang, Laden, Kalendereintrag, Erste Übersicht), offene Servicegänge nach Mitarbeiter,
   Kürzel klar getrennt: vorne farbig = verantwortlich (beim Servicegang das Team), hinten «(EP 26.11.)» = erfasst von, am ===== */
function kzChipT(u,was){if(!u)return '';var n=anzeigeName(u.id,u.name)||u.name||'';if(u.role==='admin')return '<i class="ucchip adm" title="'+esc(was+': '+n)+'" aria-label="'+esc(was+': '+n)+'">'+I.shield+'</i>';
  var i=ucIndex(u.id);return '<i class="ucchip" title="'+esc(was+': '+n)+'" aria-label="'+esc(was+': '+n)+'"'+(i>=0?' style="--ucl:'+UC_PAL[i][0]+';--ucd:'+UC_PAL[i][1]+'"':'')+'>'+esc(userKz(u)||'?')+'</i>'}
sgTeamChips=function(e){return sgTechs(e).map(function(id,i){return kzChipT(rec(id),i?'Mit dabei':'Verantwortlich')}).join('')};
/* Zeilen in allen Listen: vorne die verantwortliche Person (beim Servicegang das Team), hinten Kürzel und Erstelldatum */
var orderRowV145=orderRow;
orderRow=function(a,o){var h=orderRowV145.apply(this,arguments);try{o=o||{};var cc=ucChip(a),lead='';
  if(o.e)lead=sgTeamChips(o.e);else{var w=verantwortlich(a),u=w?rec(w):null;if(u)lead=kzChipT(u,'Verantwortlich')}
  h=h.replace('<span class="who">'+cc,'<span class="who">'+lead);var ef=erfasstKurz(a);if(ef)h=h.replace('</span><span class="side">',' <span class="kzdat" title="Erfasst von, am">'+esc(ef)+'</span></span><span class="side">')}catch(err){console.warn(err)}return h};
calRow=function(x){if(!x)return '';if(x.k)return keRowHTML(x.k);
  return x.e?orderRow(x.a,{e:x.e,cls:x.cls==='red'?'red':'',pill:x.cls==='ok'?'<span class="pill ok">Erledigt</span>':(x.cls==='red'?'<span class="pill red">Verpasst</span>':null)}):orderRow(x.a,{extra:'Kundenanfrage'})};
keRowHTML=function(k){var z=kalZiel(k),fu=k.fuer?rec(k.fuer):null,pill=z?'<span class="pill ok">'+(z.art==='auftrag'?'Auftrag '+esc(z.r.nr||''):'Pendenz')+'</span>':(k.erledigt?'<span class="pill">Erledigt</span>':'<span class="pill gold">Offen</span>');
  return '<button class="orow kerow'+(z?' umg':'')+(k.erledigt?' erl':'')+'" data-act="ke-open" data-id="'+esc(k.id)+'"><span class="who">'+(fu?kzChipT(fu,'Für'):'')+esc(String(k.text||'').slice(0,90))+'</span>'+
    '<span class="meta">'+(k.zeit?esc(keZeit(k))+' · ':'')+'Kalendereintrag'+(k.ort?' · '+esc(k.ort):'')+(z?' · umgewandelt'+(k.umgewandeltAt?' am '+esc(fmtDate(isoOf(k.umgewandeltAt))):''):'')+' <span class="kzdat" title="Erfasst von, am">'+esc(erfasstKurz(k))+'</span></span><span class="side">'+pill+'</span></button>'};
var vtZeileHTMLV145=vtZeileHTML;
vtZeileHTML=function(e){var h=vtZeileHTMLV145.apply(this,arguments),a=auftragOf(e);if(!a)return h;var ef=erfasstKurz(a);
  return h.replace('<div class="vtt"><b>'+ucChip(a),'<div class="vtt"><b>').replace(/(<div class="vtt"><b>[\s\S]*?<\/b>)/,'$1'+(ef?' <small class="kzdat" title="Erfasst von, am">'+esc(ef)+'</small>':''))};
/* ---------- «Neu erfassen»: vier klare Punkte ---------- */
newDialog=function(kundeId){var keepFoto=NF&&NF.foto;NF={kind:null,kundeId:kundeId||null,addTo:null,foto:keepFoto||null};
  var T=[['nf-sg','wrench','Servicegang','Jetzt beginnen, mit Termin planen oder die offenen ansehen.'],
    ['nf-laden','laden','Laden','Kundenanfrage, Verkauf, Bestellung oder Gerät zur Reparatur annehmen.'],
    ['nf-kal','cal','Kalendereintrag','Kurze Notiz im Kalender. Später wird daraus ein Auftrag.'],
    ['eu','invoice','Erste Übersicht','Schnelle, unverbindliche Kostenschätzung ohne Auftrag.']];
  openDialog('<h2>Neu erfassen</h2><p>Was möchtest du anlegen?</p><input type="file" id="nfFotoFile" accept="image/*" hidden><input type="file" id="nfDateiFile" accept="image/*,application/pdf,.pdf" hidden><div class="tiles nfwege">'+
    T.map(function(o){var at=o[0]==='eu'?'data-act="nf-kind" data-k="eu"':'data-act="'+o[0]+'"';return '<button class="tile" '+at+'>'+(I[o[1]]||'')+'<b>'+o[2]+'</b><span>'+o[3]+'</span></button>'}).join('')+'</div>'+nfFotoZeileHTML()+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button></div>');
  var fi=$('#nfFotoFile');if(fi)fi.onchange=function(){var f=this.files&&this.files[0];this.value='';if(f)nfFotoRead(f)}};
function ladenDialog(){openDialog('<h2>Laden</h2><p>Was ist los im Laden oder am Telefon?</p><div class="tiles nfwege">'+
  [['telefon','phone','Kundenanfrage',braucht('pend')?'Telefonanfrage, Rückruf, Support oder Reklamation.':'Anruf oder Anliegen festhalten.'],['verkauf','invoice','Verkauf','Geräte, Zahlung, Quittung. Kunde freiwillig.'],
   ['bestellung','box','Bestellung',braucht('montage')?'Ins Lager bestellen, dann abholen oder per Post. Auf Wunsch mit Montage.':'Ins Lager bestellen, dann abholen oder per Post.'],['WR','wrench','Gerät annehmen','Zur Reparatur in die Werkstatt.']].map(function(o){
    return '<button class="tile" data-act="nf-kind" data-k="'+o[0]+'">'+(I[o[1]]||'')+'<b>'+o[2]+'</b><span>'+o[3]+'</span></button>'}).join('')+'</div>'+
  (NF.foto?'<p class="hint" style="margin:10px 0 0">'+I.camera+' Das Vorlage-Foto kommt mit.</p>':'')+'<div class="foot"><button class="btn" data-act="nf-zurueck">Zurück</button></div>')}
/* Servicegang: zuerst jetzt oder später, dann die Art; offene Servicegänge als eigener Punkt */
sgWahlDialog=function(a){var nf=!a,laden=istBereich('laden');
  var jetzt=[['SF','clip','Service-Auftrag','Papierformular, digital: Arbeiten, Material, Unterschrift.'],['SR','sliders','Ausführlich mit Fehlersuche','Mit Diagnose-Schritten.'],
    ['WR','wrench','Werkstattreparatur','In der Werkstatt, ohne Anfahrt.'],['IA','speaker','Installation','Beim Kunden einrichten und übergeben.']];
  if(laden)jetzt=jetzt.filter(function(o){return o[0]==='WR'});
  function tile(o){var at=nf?'data-act="nf-kind" data-k="'+o[0]+'"':(o[0]==='termin'?'data-act="add-termin"':'data-act="add-e" data-type="'+o[0]+'"');return '<button class="tile" '+at+'>'+(I[o[1]]||'')+'<b>'+o[2]+'</b><span>'+o[3]+'</span></button>'}
  openDialog('<h2>Servicegang'+(a&&a.nr?' · '+esc(a.nr):'')+'</h2>'+
    '<h3 class="gsec">Jetzt beginnen</h3><div class="tiles sgwahl">'+jetzt.map(tile).join('')+'</div>'+
    (laden?'<p class="hint berhint">Im Bereich Laden: Gerät zur Werkstattreparatur annehmen. Einsätze vor Ort plant das Büro.</p>':
      '<h3 class="gsec">Später, mit Termin</h3><div class="tiles sgwahl">'+tile(['termin','cal','Servicegang planen','Datum, Zeit und Techniker wählen.'])+'</div>'+
      (nf?'<h3 class="gsec">Schon erfasst</h3><div class="tiles sgwahl"><button class="tile" data-act="sg-offen">'+I.users+'<b>Offene Servicegänge</b><span>Nach Mitarbeiter filtern.</span></button></div>':''))+
    '<div class="foot">'+(nf?'<button class="btn" data-act="nf-zurueck">Zurück</button>':'<button class="btn" data-act="dlg-close">Abbrechen</button>')+'</div>')};
/* Offene Servicegänge: nach Mitarbeiter filtern oder sortieren */
var SGO={f:'',sort:'datum'};
function sgOffenListe(){return recs('einsatz').filter(function(e){var a=auftragOf(e);return a&&!a.deleted&&!a.mergedInto&&e.status!=='erledigt'})}
function sgOffenDialog(){var f=SGO.f,techs=technikerListe(),kz=function(e){return sgTechs(e).map(function(id){return userKz(rec(id))||'Admin'}).join(',')||'~'};
  var L=sgOffenListe().filter(function(e){return !f||(f==='-'?!sgTechs(e).length:sgHat(e,f))});
  L.sort(function(x,y){if(SGO.sort==='ma'){var a=kz(x),b=kz(y);if(a!==b)return a<b?-1:1}return (terminTs(x)||9e15)-(terminTs(y)||9e15)});
  var chips='<div class="sgofilter"><button type="button" class="kzbtn'+(f===''?' on':'')+'" data-act="sgo-f" data-v="">Alle</button><button type="button" class="kzbtn'+(f==='-'?' on':'')+'" data-act="sgo-f" data-v="-">Ohne Techniker</button>'+
    techs.map(function(u){return '<button type="button" class="kzbtn'+(f===u.id?' on':'')+'" data-act="sgo-f" data-v="'+esc(u.id)+'" title="'+esc(u.name||'')+'">'+kzChipT(u,'Techniker')+'<span>'+esc(userKz(u)||'')+'</span></button>'}).join('')+'</div>';
  openDialog('<h2>Offene Servicegänge <span class="cnt">'+L.length+'</span></h2>'+chips+
    '<div class="seg" style="margin:10px 0"><button data-act="sgo-s" data-v="datum" aria-pressed="'+(SGO.sort!=='ma')+'">Nach Datum</button><button data-act="sgo-s" data-v="ma" aria-pressed="'+(SGO.sort==='ma')+'">Nach Mitarbeiter</button></div>'+
    '<div class="daylist">'+(L.length?einsatzRows(L.slice(0,80)):'<div class="emptyline">Keine offenen Servicegänge.</div>')+'</div>'+
    '<div class="foot"><button class="btn" data-act="nf-zurueck">Zurück</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nf-laden"],[data-act="nf-kal"],[data-act="sg-offen"],[data-act="sgo-f"],[data-act="sgo-s"]');if(!b||!Auth.unlocked)return;var act=b.dataset.act;
  if(act==='nf-laden'){ladenDialog();return}
  if(act==='nf-kal'){closeDialog();keDialog(null,todayISO());return}
  if(act==='sg-offen'){sgOffenDialog();return}
  if(act==='sgo-f'){SGO.f=b.dataset.v||'';sgOffenDialog();return}
  if(act==='sgo-s'){SGO.sort=b.dataset.v==='ma'?'ma':'datum';sgOffenDialog();return}});
/* ===== ab 1.47: Team auf einmal anlegen, Inhaberprotokoll (Anmeldungen und Änderungen im Admin-Konto, nur mit dem Schlüssel des Inhabers lesbar) ===== */
/* ---------- Team anlegen: Namen prüfen, dann alle mit Startpasswort und Wiederherstellungscode ---------- */
var TEAM_VORSCHLAG=[];
function teamVorhanden(vor,nach){var n=normLogin(vor+' '+nach);return benutzer().some(function(u){return normLogin(u.name)===n})}
function teamFehlt(){return TEAM_VORSCHLAG.filter(function(p){return !teamVorhanden(p[0],p[1])})}
function startPw(){var b=new Uint32Array(3);crypto.getRandomValues(b);var L='ABCDEFGHJKLMNPRSTUVWXYZ';return 'Start-'+String(1000+b[0]%9000)+L[b[1]%L.length]+L[b[2]%L.length]}
function teamAnlegenDialog(){var F=teamFehlt();if(!F.length){toast('Alle aus der Liste sind schon angelegt.');return}
  openDialog('<h2>Team anlegen</h2><p class="hint" style="margin:0 0 10px">Namen prüfen, dann «Anlegen».'+qh('Jede Person bekommt ein Startpasswort und einen Wiederherstellungscode. Das Kürzel entsteht aus Vor- und Nachname und lässt sich später unter Admin › Mitarbeiter › Benutzer ändern. Lehrlinge haben weniger Rechte.')+'</p><div class="teamlist">'+
    F.map(function(p){return '<div class="teamrow"><input type="checkbox" data-team="an" checked aria-label="Anlegen"><input data-team="vor" value="'+esc(p[0])+'" aria-label="Vorname"><input data-team="nach" value="'+esc(p[1])+'" aria-label="Nachname">'+
      '<select data-team="rolle" aria-label="Rolle"><option value="user"'+(p[2]==='user'?' selected':'')+'>Benutzer</option><option value="lehrling"'+(p[2]==='lehrling'?' selected':'')+'>Lehrling</option></select></div>'}).join('')+'</div>'+
    '<p class="err" id="teamErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="team-ok">Anlegen</button></div>',{wide:true})}
async function teamAnlegen(){var err=$('#teamErr'),rows=[].slice.call(document.querySelectorAll('#scrim .teamrow')),out=[];
  if(!isAdmin()||!Sec.teamRaw){if(err)err.textContent='Bitte als Admin angemeldet sein.';return}
  var b=$('#scrim [data-act="team-ok"]');if(b){b.disabled=true;b.textContent='Wird angelegt …'}
  for(var i=0;i<rows.length;i++){var r=rows[i],g=function(k){return r.querySelector('[data-team="'+k+'"]')};if(!g('an').checked)continue;
    var vor=String(g('vor').value||'').trim().replace(/\s+/g,' '),nach=String(g('nach').value||'').trim().replace(/\s+/g,' '),rolle=g('rolle').value==='lehrling'?'lehrling':'user',name=vor+' '+nach;
    if(!vor||!nach)continue;if(teamVorhanden(vor,nach)){out.push({name:name,schon:true});continue}
    try{var kz=kzVorschlag(vor,nach,null),pw=startPw(),rc=Sec.recoveryCode(),c={};Object.assign(c,await Sec.newCred(pw,Sec.teamRaw),await Sec.newRecovery(rc,Sec.teamRaw));
      var u=newRec('benutzer',{name:name,email:'',role:rolle,disabled:false,sendMail:'',mail2:'',cred:c,mustChange:true,createdOn:Dev.id(),vorname:vor,nachname:nach,kuerzel:kz});
      await signUser(u);touch(u,{now:true});audit('Benutzer angelegt: '+name+' ('+kz+(rolle==='lehrling'?', Lehrling':'')+')');out.push({name:name,kz:kz,pw:pw,rc:rc,rolle:rolle})}catch(e){console.warn(e);out.push({name:name,fehler:true})}}
  await usersToMeta();try{admUserListRender()}catch(e){}teamErgebnis(out)}
function teamText(out){return [inS('Zugänge zur App')+' · '+fmtStamp(Date.now()),inS('Jede Person meldet sich mit Vor- und Nachnamen an und ändert das Startpasswort beim ersten Anmelden.'),inS('Den Wiederherstellungscode gut aufbewahren. Diese Liste nach dem Verteilen löschen.'),'']
  .concat(out.filter(function(x){return x.pw}).map(function(x){return x.name+' ('+x.kz+(x.rolle==='lehrling'?', '+inS('Lehrling'):'')+')\r\n  '+inS('Startpasswort')+': '+x.pw+'\r\n  '+inS('Wiederherstellungscode')+': '+x.rc+'\r\n'})).join('\r\n')}
var TEAM_OUT=null;
function teamErgebnis(out){TEAM_OUT=out;var neu=out.filter(function(x){return x.pw});
  openDialog('<h2>'+neu.length+(neu.length===1?' Person':' Personen')+' angelegt</h2><p class="hint" style="margin:0 0 10px">Startpasswort und Code der Person geben.'+qh('Beim ersten Anmelden muss jede Person ihr Passwort ändern. Der Wiederherstellungscode hilft, wenn sie es vergisst. Die Liste nur zum Verteilen speichern und danach löschen.')+'</p>'+
    '<div class="teamout">'+out.map(function(x){return '<div class="teamorow"><div class="einln"><b class="notr">'+esc(x.name)+'</b><span>'+(x.pw?'<span class="notr">'+esc(x.kz)+'</span>'+(x.rolle==='lehrling'?' · <span>Lehrling</span>':''):'<span>'+(x.schon?'schon vorhanden':'nicht angelegt (Fehler)')+'</span>')+'</span></div>'+(x.pw?einlAngabe('Startpasswort',x.pw)+einlAngabe('Code',x.rc):'')+'</div>'}).join('')+'</div>'+
    '<div class="foot"><button class="btn" data-act="team-datei">Liste speichern</button><button class="btn primary" data-act="dlg-close">Fertig</button></div>',{wide:true})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="team-open"],[data-act="team-ok"],[data-act="team-datei"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act;
  if(act==='team-open'){teamAnlegenDialog();return}
  if(act==='team-ok'){teamAnlegen();return}
  if(act==='team-datei'&&TEAM_OUT){saveFile('Zugaenge_'+todayISO()+'.txt',teamText(TEAM_OUT),'text/plain').then(function(ok){if(ok)toast('Liste gespeichert. Nach dem Verteilen löschen.')})}});
/* ---------- Inhaberprotokoll: verschlüsselt für den Inhaber (ECDH P-256 + AES-GCM), lesbar nur mit seinem Wiederherstellungsschlüssel ---------- */
KINDS.inhlog=1;KINDS.inhlogkey=1;
CODE_FELDER.inhCode={z:true,m:16};
var INH={pub:null,fp:''},INH_Q='servicemappe.inhq';
function inhKeyRec(){var r=Store.cases.get('inhlogkey');return r&&!r.deleted?r:null}
async function inhPub(){var spki=null,fp='',r=inhKeyRec();
  if(r){spki=r.pub;fp=r.fp;try{localStorage.setItem('servicemappe.inhpub',JSON.stringify({pub:r.pub,fp:r.fp}))}catch(e){}}
  else{try{var x=JSON.parse(localStorage.getItem('servicemappe.inhpub')||'null');if(x){spki=x.pub;fp=x.fp}}catch(e){}}
  if(!spki)return null;if(!INH.pub||INH.fp!==fp){INH.pub=await crypto.subtle.importKey('spki',b64d(spki),{name:'ECDH',namedCurve:'P-256'},false,[]);INH.fp=fp}return INH.pub}
async function inhEnc(obj){var pub=await inhPub();if(!pub)return null;var eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
  var k=await crypto.subtle.deriveKey({name:'ECDH',public:pub},eph.privateKey,{name:'AES-GCM',length:256},false,['encrypt']),iv=crypto.getRandomValues(new Uint8Array(12));
  var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(JSON.stringify(obj)));return {e:b64e(await crypto.subtle.exportKey('raw',eph.publicKey)),iv:b64e(iv),ct:b64e(ct),fp:INH.fp}}
function inhAblegen(L){if(!L||!L.length)return;var id='inhlog-'+Dev.id()+'-'+todayISO(),r=Store.cases.get(id);
  if(!r||r.deleted){r={id:id,kind:'inhlog',createdAt:Date.now(),eintraege:[]};Store.cases.set(id,r)}r.eintraege=(r.eintraege||[]).concat(L);touch(r,{now:true})}
function inhFlush(){var q=[];try{q=JSON.parse(localStorage.getItem(INH_Q)||'[]')}catch(e){}if(q.length&&Auth.unlocked){inhAblegen(q);try{localStorage.removeItem(INH_Q)}catch(e){}}}
async function inhLog(art,text,wer){try{var dv='';try{dv=Dev.name()}catch(e){}
    var c=await inhEnc({at:Date.now(),art:art,text:String(text||'').slice(0,400),wer:wer!=null?String(wer):(Auth.user?(Auth.user.name||''):''),rolle:Auth.user?Auth.user.role:'',dev:dv});if(!c)return;
    if(Auth.unlocked&&Auth.user)inhAblegen([c]);else{var q=[];try{q=JSON.parse(localStorage.getItem(INH_Q)||'[]')}catch(e){}q.push(c);try{localStorage.setItem(INH_Q,JSON.stringify(q.slice(-300)))}catch(e){}}}catch(err){console.warn(err)}}
/* Was aufgezeichnet wird: jede Anmeldung, jeder Fehlversuch, alles, was im Admin-Konto geändert oder gelöscht wird */
var openSessionV146=openSession;
openSession=async function(){var r=await openSessionV146.apply(this,arguments);try{if(Auth.unlocked&&Auth.user){inhFlush();inhLog('Anmeldung','Angemeldet als '+(Auth.user.role==='admin'?'Admin':Auth.user.role==='lehrling'?'Lehrling':'Benutzer'))}}catch(e){}return r};
var thrFailV146=Throttle.fail;
Throttle.fail=function(name){try{inhLog('Anmeldung fehlgeschlagen','Falsches Passwort',name?String(name):'(ohne Name)')}catch(e){}return thrFailV146.apply(this,arguments)};
var auditV146=audit;
audit=function(t){var r=auditV146.apply(this,arguments);try{if(isAdmin())inhLog('Admin',t)}catch(e){}return r};
var INH_KINDS={benutzer:'Benutzer',settings:'Einstellungen',praef:'Einstellungen einer Person',katalog:'Katalog',standard:'Standardliste',feiertage:'Feiertage',vorlagen:'Vorlagen',infopdf:'Kunden-Info',schulung:'Schulungsunterlagen'},INH_LAST={};
var touchV146=touch;
touch=function(r){var x=touchV146.apply(this,arguments);try{if(r&&INH_KINDS[r.kind]&&isAdmin()){var now=Date.now();if(!INH_LAST[r.id]||now-INH_LAST[r.id]>10*60000){INH_LAST[r.id]=now;inhLog('Admin','Geändert: '+INH_KINDS[r.kind]+(r.kind==='benutzer'?' «'+(r.name||'')+'»':''))}}}catch(e){}return x};
var delRecV146=delRec;
delRec=function(r){var x=delRecV146.apply(this,arguments);try{if(r&&isAdmin()&&r.kind!=='inhlog')inhLog('Admin','Gelöscht: '+(r.kind==='auftrag'?'Auftrag '+(r.nr||''):r.kind==='kunde'?'Kunde '+(kName(r)||''):r.kind==='benutzer'?'Benutzer «'+(r.name||'')+'»':(INH_KINDS[r.kind]||r.kind)))}catch(e){}return x};
/* Einrichten und herunterladen: beides nur mit dem Wiederherstellungsschlüssel des Inhabers */
async function inhKek(code,salt){var base=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function inhEinrichten(code){var a0=inhKeyRec(),cc=String(code).replace(/[^0-9]/g,''),kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
  var spki=await crypto.subtle.exportKey('spki',kp.publicKey),pk=await crypto.subtle.exportKey('pkcs8',kp.privateKey),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},await inhKek(cc,salt),pk),fp=b64e(new Uint8Array(await crypto.subtle.digest('SHA-256',spki))).slice(0,12);
  var r={id:'inhlogkey',kind:'inhlogkey',createdAt:Date.now(),pub:b64e(spki),fp:fp,salt:b64e(salt),iv:b64e(iv),ct:b64e(ct),at:Date.now(),by:userName(),dev:(function(){try{return Dev.name()}catch(e){return ''}})()};
  if(a0&&a0.ct)r.alt=(Array.isArray(a0.alt)?a0.alt:[]).concat([{fp:a0.fp,salt:a0.salt,iv:a0.iv,ct:a0.ct}]).slice(-5);   /* ältere Einträge öffnen weiterhin mit dem alten Schlüssel */
  Store.cases.set('inhlogkey',r);touch(r,{now:true});INH.pub=null;await inhLog('Inhaberprotokoll','Eingerichtet')}
async function inhLesen(code){var r=inhKeyRec();if(!r)throw new Error('nokey');var cc=String(code).replace(/[^0-9]/g,'');
  var pk=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(r.iv)},await inhKek(cc,b64d(r.salt)),b64d(r.ct));
  var priv=await crypto.subtle.importKey('pkcs8',pk,{name:'ECDH',namedCurve:'P-256'},false,['deriveKey']),out=[],fremd=0,R=recs('inhlog');
  for(var i=0;i<R.length;i++){var L=R[i].eintraege||[];for(var j=0;j<L.length;j++){var c=L[j];if(c.fp&&c.fp!==r.fp){fremd++;continue}
    try{var ep=await crypto.subtle.importKey('raw',b64d(c.e),{name:'ECDH',namedCurve:'P-256'},false,[]),dk=await crypto.subtle.deriveKey({name:'ECDH',public:ep},priv,{name:'AES-GCM',length:256},false,['decrypt']);
      out.push(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(c.iv)},dk,b64d(c.ct)))))}catch(e){fremd++}}}
  out.sort(function(x,y){return (x.at||0)-(y.at||0)});return {L:out,fremd:fremd}}
function inhCsv(res){var z=function(s){s=String(s==null?'':s);return /[;"\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  var L=[inS('Inhaberprotokoll')+' '+firmaName()+';'+inS('Erstellt am')+' '+fmtStamp(Date.now())+';'+inS(res.L.length+' Einträge')+(res.fremd?';'+inS(res.fremd+' nicht lesbar'):''),['Zeit','Art','Person','Rolle','Gerät','Was'].map(function(x){return inS(x)}).join(';')];
  res.L.forEach(function(e){L.push([fmtStamp(e.at),inS(e.art||''),e.wer,e.rolle==='admin'?'Admin':e.rolle==='lehrling'?inS('Lehrling'):e.rolle?inS('Benutzer'):'',e.dev,inS(e.text||'')].map(z).join(';'))});return '﻿'+L.join('\r\n')}
function inhDialog(){var r=inhKeyRec();
  openDialog('<h2>Inhaberprotokoll</h2><p class="hint" style="margin:0 0 10px">'+(r?'Anmeldungen und Änderungen im Admin-Konto, als Datei.':'Zeichnet ab jetzt Anmeldungen und Änderungen im Admin-Konto auf.')+
    qh('Lesbar nur mit dem Wiederherstellungsschlüssel des Inhabers (16 Ziffern). In der App wird nichts angezeigt; es gibt nur die Datei (CSV, z. B. für Excel). Aufgezeichnet werden alle Anmeldungen und Fehlversuche, im Admin-Konto angelegte, geänderte und gelöschte Benutzer, Einstellungen und Daten.')+'</p>'+
    '<div class="fld"><label class="lab" for="inhCode">Wiederherstellungsschlüssel des Inhabers (16 Ziffern)</label><input id="inhCode" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></div><p class="err" id="inhErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="inh-go">'+(r?'Herunterladen':'Einrichten')+'</button></div>',{center:true})}
document.addEventListener('click',async function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="inh-open"],[data-act="inh-go"]');if(!b||b.disabled||!Auth.unlocked)return;
  if(b.dataset.act==='inh-open'){inhDialog();return}
  if(b.dataset.act==='inh-go')return;
  var code=($('#inhCode')||{}).value||'',err=$('#inhErr');b.disabled=true;
  try{if(!(await rescueOk(code))){if(err)err.textContent='Der Wiederherstellungsschlüssel stimmt nicht.';b.disabled=false;return}
    if(!inhKeyRec()){await inhEinrichten(code);closeDialog();toast('Inhaberprotokoll läuft ab jetzt.');try{render()}catch(e){}return}
    var res=await inhLesen(code);await inhLog('Inhaberprotokoll','Heruntergeladen');var n='INH_Protokoll_'+todayISO()+'.csv';closeDialog();if(await saveFile(n,inhCsv(res),'text/csv'))toast(n+' gespeichert')}
  catch(e){console.warn(e);if(err)err.textContent='Das Protokoll liess sich mit diesem Schlüssel nicht öffnen.';b.disabled=false}});
/* Admin, oberste Ebene: Team anlegen (solange jemand aus der Liste fehlt) und Inhaberprotokoll */
var adminHTMLV146=adminHTML;
adminHTML=function(){var h=adminHTMLV146.apply(this,arguments);if(!isAdmin()||S.admDir||S.admSub)return h;var F=teamFehlt(),r=inhAn()?(inhKeyRec()||Store.cases.get('inhlogan')):null,top='';
  if(F.length)top+='<div class="note teamnote"><b>Team anlegen:</b> '+F.length+(F.length===1?' Person':' Personen')+' aus der Liste fehlen noch. <button type="button" class="btn sm" data-act="team-open">Ansehen und anlegen</button></div>';
  return top+h};
