/* ---------- Eingaben ---------- */
document.addEventListener('input',function(ev){
  var t=ev.target,d=t.dataset;if(!Auth.unlocked)return;
  if(d.tel){telInput(t);return}
  if(d.pkq){pkS(d.pkq).q=t.value;var pel=$('#pk-'+d.pkq);if(pel){pel.innerHTML=pkListHTML(d.pkq);pel.scrollTop=0}return}
  if(t.id==='katPq'){clearTimeout(KAT_T);var kv=t.value;KAT_T=setTimeout(function(){S.kq=kv;if(kv.trim())S.kall=false;var ktb=$('#katTab');if(ktb)ktb.innerHTML=katTableHTML()},1800);return}
  if(t.id==='nfNr'){NF.nr=t.value;return}
  if(d.set!=null&&S.view==='home'&&(S.tab==='einst'||S.tab==='admin')&&!$('#scrim')){setField(t);return}
  if(d.prof){profSet(d.prof,t.value);return}
  if(t.id==='mq'){S.mq=t.value;var mr=$('#mqRes');if(mr)mr.innerHTML=kontaktListeHTML(t.value);return}
  if(t.dataset&&t.dataset.act==='ze-schul-from'&&isAdmin()){var su=t.dataset.u,ur=rec(su);if(ur){var ps=zeSchulPerioden(su),pr=ps[+t.dataset.i];if(pr&&t.value){pr.from=t.value;ur.schultage=ps.sort(function(a,c){return a.from<c.from?-1:1});touch(ur,{now:true});if(S.tab==='zeit')render()}}return}
  if(t.dataset&&t.dataset.ze){if(t.dataset.ze==='ym')ZE_VIEW.ym=t.value;else if(t.dataset.ze==='user'){ZE_VIEW.user=t.value;ZE_VIEW.ym=null}renderHomeBody();return}
  if(t.id==='zeCode'){zeToggleTimes();zeCalc();return}
  if(t.id==='zeBeginn'||t.id==='zeEnde'){zeCalc();return}
  if(t.dataset&&t.dataset.zep!=null&&ZED){ZED.pausen[+t.dataset.zep][t.dataset.zf]=t.value;zeCalc();return}
  if(t.dataset&&t.dataset.sp){if(t.dataset.sp==='monat')SP_VIEW.monat=t.value;else if(t.dataset.sp==='user'){SP_VIEW.user=t.value;SP_VIEW.monat=null}renderHomeBody();return}
    if(t.dataset&&t.dataset.steuer==='jahr'){STEUER_VIEW.jahr=+t.value;var sc2=$('#steuerCard');if(sc2)sc2.outerHTML=steuerHTML();return}
  if(d.vgk){var vgx=curVg();if(vgx){if(d.vgk==='zugewiesen'){vgZuweisen(vgx,t.value);stay()}else{vgx[d.vgk]=t.value;touch(vgx)}}return}
  if(d.vgd){var vgy=curVg();if(vgy){vgy.faellig=vgy.faellig||{};vgy.faellig[d.vgd]=t.value;if(!vgy.faellig.datum&&!vgy.faellig.zeit)vgy.faellig=null;touch(vgy)}return}
  if(d.euk){var eh=A();if(eh&&eh.kind==='uebersicht'){eh[d.euk]=t.value;touch(eh);if(d.euk==='art')stay()}return}
  if(t.id==='q'){S.q=t.value;suchZeichnen();return}
  if(d.gi!=null){var gA=S.view==='einsatz'?auftragOf(E()):A(),gx=gA&&(gA.geraete||[])[+d.gi];if(gx){gx[d.gf]=t.value;touch(gA);syncGeraete(gA)}return}
  if(t.id==='kq'){renderKres(t.value);return}
  if(t.id==='docLogoFile'){var _lf=t.files&&t.files[0];if(_lf)docLogoPicked(_lf);t.value='';return}
  if(t.id==='katq'){KP.q=t.value;renderKatRes();return}
  if(t.id==='etq'){ETP.q=t.value;renderEtRes();return}
  if(d.kat){katEdit(d.kat,d.kf,t.value);if(d.kf==='ek'||d.kf==='marge'){var kit=katalog().filter(function(y){return y.id===d.kat})[0],kpc=document.getElementById('kp-'+d.kat);if(kit&&kpc)kpc.textContent=chf(+kit.preis)}return}
  if(d.nk){NF.nk=NF.nk||{};NF.nk[d.nk]=t.value;if(/tel|nachname|vorname|firma|strasse|kundenNr/.test(d.nk)){var m=$('#nkMatch');if(m)m.innerHTML=matchHTML(kundeMatches(NF.nk),'nk','use')}return}
  if(d.kd){var k=curKunde();if(!k)return;kSet(k,d.kd,t.value);if(/tel|nachname|vorname|firma|strasse|kundenNr/.test(d.kd)){var m2=$('#kdMatch');if(m2)m2.innerHTML=matchHTML(kundeMatches(kView(k),k.id),'kd','merge')}return}
  var e=E(),a=S.view==='einsatz'?auftragOf(e):A();
  if(d.ak&&a){a[d.ak]=t.value;if(d.ak==='nr')a.nrAt=Date.now();touch(a,{meta:d.ak==='notiz'});return}
  if(t.dataset.set==='iban'){var ih=$('#ibanHint');if(ih)ih.innerHTML=ibanHint(t.value);return}
  if(d.anf&&a){a.anfrage[d.anf]=t.value;touch(a);return}
  if(d.bk!=null&&a){a.bestellung.rows[+d.bk][d.bf]=t.value;touch(a);var btt=$('#bestTot');if(btt)btt.innerHTML=bestTotHTML(a);return}
  if(d.rk&&a){var re=a.rechnung;re[d.rk]=d.rk==='rabatt'?Math.min(15,Math.max(0,num(t.value)||0)):(d.rk==='anzahlung'?num(t.value):t.value);
    if(d.rk==='bezahltAm'){if(t.value)re.bezahltAt=new Date(t.value+'T12:00:00').getTime();touch(a,{now:true,meta:true});return}
    if(d.rk!=='offenNotiz'&&d.rk!=='brief'&&!/^mahnBrief/.test(d.rk))rechnungChanged(a);else touch(a);updRechnungTotals();return}
  if(d.kvp!=null&&a){var kp=kvPos(a)[+d.kvp];if(!kp)return;kp[d.kvf]=(d.kvf==='menge'||d.kvf==='preis')?num(t.value):t.value;kp.edited=true;touch(a);updKvTotals();return}
  if(d.rp!=null&&a){var p=a.rechnung&&a.rechnung.positionen&&a.rechnung.positionen[+d.rp];if(!p){try{stay()}catch(e){}return}p[d.rf]=(d.rf==='menge'||d.rf==='preis')?num(t.value):t.value;if(d.rf==='mw'&&t.value!=='leist'&&/^(Std\.?|h)$/i.test(String(p.einheit||''))){p.einheit='Stk.';var _eh=document.querySelector('[data-rp="'+d.rp+'"][data-rf="einheit"]');if(_eh)_eh.value='Stk.'}p.edited=true;rechnungChanged(a);updRechnungTotals();return}
  if(!e)return;
  if(d.k){e.f[d.k]=t.value;if(d.k==='led')e.f.led_andere=true;touch(e);
    var db=t.parentNode&&t.parentNode.querySelector('.dashbtn');if(db)db.setAttribute('aria-pressed',String(t.value==='–'));
    if(d.suggest)showSugg(t,false);
    if(d.k==='techniker'||d.k==='monteure')lsSet('servicemappe.lastStaff',splitNames(t.value)[0]||'');
    renderRail();return}
  if(d.ni!=null&&d.fj!=null&&d.fk){if(!(e.f.netze&&e.f.netze.length))e.f.netze=[{}];var _ni=+d.ni;while(e.f.netze.length<=_ni)e.f.netze.push({});var _nf=e.f.netze[_ni];_nf.fix=_nf.fix||[];while(_nf.fix.length<=+d.fj)_nf.fix.push({});_nf.fix[+d.fj][d.fk]=t.value;touch(e);return}
  if(d.ni!=null&&d.nk){if(!(e.f.netze&&e.f.netze.length))e.f.netze=[{}];while(e.f.netze.length<=+d.ni)e.f.netze.push({});e.f.netze[+d.ni][d.nk]=t.value;touch(e);return}
  if(d.row!=null){e.rows[+d.row][d.col]=t.value;touch(e);renderRail();return}
  if(d.zus!=null){e.zusatz[+d.zus][d.zf]=t.value;touch(e);return}
  if(d.kosten){e.kosten=e.kosten||{};e.kosten[d.kosten]=t.value;touch(e);return}
  if(d.sg){e.signer=e.signer||{};e.signer[d.sg]=t.value;if(d.sg==='datum')e.signer.datumHand=1;touch(e,{meta:true});return}
  if(d.term){e.termin=e.termin||{};e.termin[d.term]=t.value;if((e.type==='SR'||e.type==='SF')&&(d.term==='datum'||d.term==='zeit')){e.f=e.f||{};e.f[d.term]=t.value}touch(e,{keepStatus:true});return}
});
document.addEventListener('change',function(ev){
  var t=ev.target;
  if(t.id==='afH'||t.id==='afM'){afCalc();return}
  if(t.dataset&&t.dataset.ddins){var _dv=t.value;if(_dv){var _dk=t.dataset.ddins,_de=E();if(_de){_de.f=_de.f||{};_de.f[_dk]=(String(_de.f[_dk]||'').trim()?String(_de.f[_dk]).replace(/\s+$/,'')+'\n':'')+_dv;touch(_de);var _dta=$('#in-'+_dk);if(_dta)_dta.value=_de.f[_dk]}}t.value='';return}
  if(t.dataset&&t.dataset.vorlage){var vi=t.value;if(vi!==''){var vtx=vorlagen(t.dataset.vorlage)[+vi],vtg=t.dataset.vt==='befund'?$('[data-kvk="befund"]'):$('#'+t.dataset.vt);
    if(vtg&&vtx){vtg.value=vtg.value.trim()?vtg.value.replace(/\s+$/,'')+(vtg.tagName==='TEXTAREA'?'\n':' ')+vtx:vtx;vtg.dispatchEvent(new Event('input',{bubbles:true}))}t.value=''}return}
  if(t.id==='dvon'||t.id==='dbis'){S[t.id]=t.value;AWZ.auf=awzOrt()+'dwin';renderHomeBody();return}
  if(t.id==='ledSel'){var e=E();var v=t.value;if(v==='__andere'){e.f.led_andere=true;e.f.led=''}else{e.f.led_andere=false;e.f.led=v}touch(e);rr()}
  if(t.dataset.rp!=null||t.dataset.rk==='rabatt'||t.dataset.rk==='anzahlung'){updRechnungTotals()}
  if(t.dataset.kvk==='versandPreis'){var av=A();if(av&&av.rechnung&&av.rechnung.positionen)syncPositionen(av,false)}
  if(t.dataset.ak==='art'){var ar0=A();if(ar0){logEvent(ar0,'Art des Auftrags: '+(ART[t.value]||t.value));touch(ar0,{meta:true})}}
  if(t.dataset.term){var et=E();if(et&&et.termin&&et.termin.datum){logEvent(auftragOf(et),'Termin '+egBez(et)+' geändert: '+terminLabel(et));touch(auftragOf(et),{meta:true})}}
  if(t.dataset.norm){var aa=A();if(aa){var nv=normNr(t.value);if(nv!==t.value){t.value=nv;aa.nr=nv;touch(aa)}if((aa.nr||'')!==(aa.nrLog||'')){logEvent(aa,aa.nr?'Auftrags-Nr. gesetzt: '+aa.nr:'Auftrags-Nr. entfernt');aa.nrLog=aa.nr||'';touch(aa,{meta:true})}if(aa.rechnung&&!aa.rechnung.firstExportAt){aa.rechnung.nr='';ensureRechnung(aa)}renderCaseBar&&0}}
});
(function(){var t=null;window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(function(){if(Auth.unlocked&&S.view==='home'&&S.tab==='docs'){var p=$('#docPane');if(p&&getComputedStyle(p).display!=='none'&&p.dataset.key!==S.docSel)docPaneRender()}},250)})})();
$('#importFile').addEventListener('change',function(){var f=this.files&&this.files[0];if(f)importFile(f)});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'){try{Local.flushAll()}catch(e){}if(Auth.unlocked){try{clearTimeout(u2mT);usersToMeta()}catch(e){}}}else tickTimers()});
document.addEventListener('click',function(e){var g=e.target&&e.target.closest&&e.target.closest('[data-gate]');if(g){gateTap()}});
window.addEventListener('pagehide',function(){Local.flushAll()});
document.addEventListener('focusin',function(e){var t=e.target;if(t&&t.dataset&&t.dataset.suggest)showSugg(t,false);else if(!(t&&t.closest&&t.closest('.combo')))hideAllSugg()});
document.addEventListener('pointerdown',function(e){if(!(e.target.closest&&e.target.closest('.combo')))hideAllSugg()});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){hideAllSugg();if($('#scanOverlay').classList.contains('open'))Scan.cancel();else if($('#scrim'))closeDialog()}
  if(e.key==='Enter'&&e.target&&e.target.id){
    if(e.target.id==='pw'||e.target.id==='pwA2')doUnlock();else if(e.target.id==='lgName'){var pf0=$('#pw');if(pf0)pf0.focus()}else if(e.target.id==='pw2')doUnlock();else if(e.target.id==='pw1'){var p2=$('#pw2');if(p2)p2.focus()}else if(e.target.id==='gateIn')gateOk();else if(e.target.id==='rk1'){var r2=$('#rk2');if(r2)r2.focus()}else if(e.target.id==='rk2')rkSave($$('[data-act="rk-save"]')[0]?$$('[data-act="rk-save"]')[0].dataset.first:0);
  }
});
/* Telefonfelder: Prüfung beim Verlassen, Löschen über Leerzeichen hinweg */
document.addEventListener('focusout',function(e){var t=e.target;if(Auth.unlocked&&t&&t.dataset&&t.dataset.tel)telStore(t,true)});
document.addEventListener('keydown',function(e){var t=e.target;if(!(t&&t.dataset&&t.dataset.tel))return;
  if(e.key==='Enter'){t.blur();return}
  if((e.key==='Backspace'||e.key==='Delete')&&t.selectionStart===t.selectionEnd){var p=t.selectionStart,v=t.value;
    if(e.key==='Backspace'&&p>1&&v[p-1]===' '){e.preventDefault();t.value=v.slice(0,p-2)+v.slice(p-1);try{t.setSelectionRange(p-2,p-2)}catch(x){}telInput(t)}
    else if(e.key==='Delete'&&v[p]===' '&&p+1<v.length){e.preventDefault();t.value=v.slice(0,p+1)+v.slice(p+2);try{t.setSelectionRange(p+1,p+1)}catch(x){}telInput(t)}}});
/* ===== v11: Gerätebezeichnung, Geräte im Auftrag, Versandvermerk, Auftragsansicht unter Dokumente ===== */
function reGeraet(a){var re=a&&a.rechnung,g=re&&String(re.geraet||'').trim();return g||geraeteText(a)}
function reWas(a,lg){lg=lg||aLang(a);var g=reGeraet(a),en=lg==='en';if(g)return g;var art=auftragArt(a);
  if(art==='installation')return en?'On-site installation':t_('Installation vor Ort');
  if(art==='bestellung')return en?'Order':t_('Bestellung');
  var vor=einsaetzeOf(a).some(function(e){return e.f&&e.f.ort_vorort===true});
  return en?(vor?'On-site service call':'Repair'):(vor?t_('Serviceauftrag vor Ort'):t_('Reparatur'))}
function geraetCheck(a,fn){if(reGeraet(a)){fn();return}
  confirmDialog('Gerätebezeichnung fehlt','Für die Rechnung ist noch keine Gerätebezeichnung eingetragen. Der Text wird dann allgemein formuliert, zum Beispiel «'+esc(inS(reWas(a)))+'». Besser zuerst unter Rechnung das Gerät eintragen.','Trotzdem fortfahren',fn)}
function geraetFeldHTML(a,re,dis){var vor=geraeteText(a),miss=!reGeraet(a);
  return '<label class="fld wide"><span class="lab">Gerätebezeichnung</span><input data-rk="geraet" value="'+esc(re.geraet||'')+'" placeholder="'+esc(vor||'z. B. Soundbar XY')+'"'+dis+'><span class="fhint"'+(miss?' style="color:var(--warn)"':'')+'>'+(miss?'Noch kein Gerät erfasst.':(re.geraet?'Steht so auf der Rechnung.':'Aus den Geräten: '+esc(vor)+'.'))+qh(miss?'Ohne Angabe steht im Betreff, im Brief und in der E-Mail allgemein «'+reWas(a)+'». Das Gerät hier eintragen oder im Auftrag unter Geräte erfassen.':(re.geraet?'Erscheint im Betreff, im Brief und in der E-Mail. Leer lassen übernimmt die Geräte des Auftrags'+(vor?': '+vor:'')+'.':'Erscheint im Betreff, im Brief und in der E-Mail. Nur eintragen, wenn es auf der Rechnung anders heissen soll.'))+'</span></label>'}   /* ab 1.29: kein Pflichtfeld mehr, kommt aus den Geräten */

/* Geräte im Auftrag: wie eine Bestellung aus dem Katalog, Seriennummer und Foto freiwillig */
function geraeteCardHTML(a){var g=a.geraete||[];
  var h='<div class="card"><h2>Geräte <span class="cnt">'+g.length+'</span></h2><p class="hint" style="margin:0 0 8px">Aus dem Katalog wählen oder frei erfassen.'+qh('Wie bei einer Bestellung. Seriennummer und Bemerkung sind freiwillig. Ein Foto der Seriennummer genügt, das Büro tippt sie später ab.')+'</p>';
  g.forEach(function(x,i){var f=(a.anlagen||[]).filter(function(u){return u.id===x.foto})[0],fi=f?a.anlagen.indexOf(f):-1;
    h+='<div class="item"><div class="item-head"><b>'+esc(x.name||'Gerät '+(i+1))+'</b><button type="button" class="btn ghost danger" data-act="g-del" data-i="'+i+'">'+I.trash+'Entfernen</button></div><div class="grid">'+
      (x.name&&!x.frei?'':'<label class="fld wide"><span class="lab">Gerät / Modell</span><input data-gi="'+i+'" data-gf="name" value="'+esc(x.name||'')+'" autocomplete="off"></label>')+
      '<label class="fld"><span class="lab">Seriennummer (optional)</span><input data-gi="'+i+'" data-gf="sn" value="'+esc(x.sn||'')+'" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Bemerkung (optional)</span><input data-gi="'+i+'" data-gf="bem" value="'+esc(x.bem||'')+'" autocomplete="off"></label></div>'+
      '<div class="actions" style="margin-top:8px"><button type="button" class="btn" data-act="g-foto" data-i="'+i+'">'+(isPC()?I.upload:I.camera)+(f?'Foto ersetzen':(isPC()?'Seriennummer-Foto wählen':'Seriennummer fotografieren'))+'</button>'+(f?'<button type="button" class="btn" data-act="anlage-open" data-i="'+fi+'">Foto ansehen</button>':'')+'</div>'+
      (f&&!x.sn?'<p class="hint" style="margin:6px 0 0">Foto vorhanden, Seriennummer im Büro noch abtippen.</p>':'')+'</div>'});
  return h+'<div class="actions"><button type="button" class="btn primary" data-act="g-kat">'+I.table+'Gerät aus Katalog</button><button type="button" class="btn" data-act="g-frei">'+I.plus+'Gerät frei erfassen</button></div></div>'}
function syncGeraete(a){var g=a.geraete||[];if(!g.length)return;var nm=g.map(function(x){return x.name}).filter(Boolean).join(', '),sn=g.map(function(x){return x.sn}).filter(Boolean).join(', ');
  einsaetzeOf(a).forEach(function(e){if(e.type==='SF'){if(e.status==='erledigt')return;e.f=e.f||{};e.f.geraet_modell=nm;if(sn)e.f.geraet_serie=sn;touch(e,{keepStatus:true});return}if(e.type!=='SR')return;e.f=e.f||{};e.f.geraet_modell=nm;if(sn)e.f.geraet_serie=sn;touch(e)})}
function gFoto(a,i){var inp=document.createElement('input');inp.type='file';inp.accept='image/*';if(!isPC())inp.setAttribute('capture','environment');inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',async function(){var f=(inp.files||[])[0];inp.remove();if(!f)return;
    try{var data=await new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result)};r.onerror=rej;r.readAsDataURL(f)});
      var im=await new Promise(function(res,rej){var m=new Image();m.onload=function(){res(m)};m.onerror=rej;m.src=data}),sc=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');
      c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);data=c.toDataURL('image/jpeg',0.72);
      var g=(a.geraete||[])[i];if(!g)return;a.anlagen=(a.anlagen||[]).filter(function(u){return u.id!==g.foto});
      var u={id:newId(),name:(a.nr?fileSafe(a.nr):'Auftrag')+'_Seriennummer_'+(i+1),type:'image/jpeg',at:Date.now(),data:data,sn:1,geraet:g.name||''};a.anlagen.push(u);g.foto=u.id;
      touch(a,{now:true});render();toast('Foto der Seriennummer gespeichert')}catch(e){toast('Foto konnte nicht gelesen werden')}});
  Cam.gate(function(){inp.click()},function(){inp.remove()})}

/* Versand vermerken: Art, Datum, Adresse. Jederzeit nachtragbar. */
var VD=null;
function versandDialog(a,fromPdf){var re=ensureRechnung(a),k=kundeOf(a),stf=reStufe(re),last=(a.mails||[]).filter(function(m){return m.kind==='rechnung'}).pop();VD={a:a.id,via:'E-Mail'};
  openDialog('<h2>'+(fromPdf?'PDF erstellt. Wie wird es versendet?':'Versand vermerken')+'</h2><p>'+(fromPdf?'Das PDF liegt in Downloads und im Auftrag unter Administrativ/Docs. ':'')+'Hier festhalten, wie die '+uiMitten(stf?STUFE_LABEL[stf]:'Rechnung')+' zum Kunden kommt. Erst damit läuft die Zahlungsfrist. Der Vermerk lässt sich auch später nachtragen.</p>'+
    '<div class="grp"><span class="lab">Versandart</span><div class="seg">'+[['E-Mail','Per E-Mail'],['Post','Per Post'],['Persönlich','Persönlich übergeben'],['Anderes','Anders']].map(function(o,i){return '<button type="button" data-act="vd-via" data-v="'+o[0]+'" aria-pressed="'+(i===0)+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
    '<div class="grid" style="margin-top:12px"><label class="fld"><span class="lab">Versanddatum</span><input id="vdAt" type="date" value="'+todayISO()+'"></label><label class="fld" id="vdToW"><span class="lab">An (E-Mail-Adresse)</span><input id="vdTo" type="email" inputmode="email" autocapitalize="off" value="'+esc((last&&last.to)||(k&&k.email)||'')+'">'+kmAdrHTML(k,(last&&last.to)||(k&&k.email),'vdTo',1)+'</label></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">'+(fromPdf?'Später':'Abbrechen')+'</button><button class="btn primary" data-act="vd-ok">'+I.check+'Versand vermerken</button></div>')}
function rechnungVersandZeile(a,d){var re=a.rechnung;if(!re||!docAktiv(d))return '';var lg=(re.versandLog||[]).filter(function(v){return (v.stufe||0)===(d.stufe||0)}).pop();
  return lg?'<span class="vers">Verschickt '+esc(fmtDate(isoOf(lg.at)))+(lg.via?' · '+esc(lg.via):'')+(lg.to?' an '+esc(lg.to):'')+'</span>':'<span class="vers off">Noch nicht verschickt</span>'}

/* Dokumente: Datumsfenster und Auftragsansicht mit Kalender und Status */
var DSTAT=[['alle','Alle'],['offen','In Arbeit'],['abgeschlossen','Rechnung offen'],['verschickt','Verschickt'],['ueberfaellig','Überfällig'],['bezahlt','Bezahlt']],DSTEPS=['Erfasst','In Arbeit','Abgeschlossen','Verrechnet','Bezahlt'];
function dStatKey(a){var re=a.rechnung;if(a.status!=='abgeschlossen')return 'offen';if(re&&reBezahlt(re))return 'bezahlt';if(re&&reUeberfaelligTage(re))return 'ueberfaellig';if(re&&reVersandt(re))return 'verschickt';return 'abgeschlossen'}
function dStep(a){var k=dStatKey(a);return k==='bezahlt'?4:(k==='verschickt'||k==='ueberfaellig'?3:(k==='abgeschlossen'?2:((einsaetzeOf(a).length||(a.bestellung&&a.bestellung.rows&&a.bestellung.rows.length))?1:0)))}
function dStepsHTML(a){var n=dStep(a);return '<div class="dsteps">'+DSTEPS.map(function(s,i){return '<span class="'+(i<n?'done':(i===n?'now':''))+'">'+s+'</span>'}).join('')+'</div>'}
function auftrAktiv(a){var days={},last=a.createdAt||0;function add(ts){if(!ts)return;days[isoOf(ts)]=1;if(ts>last)last=ts}
  add(a.createdAt);add(a.closedAt);(a.docs||[]).forEach(function(d){add(d.createdAt)});(a.mails||[]).forEach(function(m){add(m.at)});(a.anlagen||[]).forEach(function(u){add(u.at)});
  var re=a.rechnung;if(re){(re.versandLog||[]).forEach(function(v){add(v.at)});add(re.bezahltAt)}
  einsaetzeOf(a).forEach(function(e){add(e.erledigtAt);if(e.termin&&e.termin.datum)days[e.termin.datum]=1});return {days:days,last:last}}
function dSuchtext(a){var k=kundeOf(a),t=[kName(k),kAddr(k),k&&k.kundenNr,a.nr,(a.nrAlt||[]).join(' '),a.rechnung&&a.rechnung.nr,geraeteText(a),(a.geraete||[]).map(function(g){return g.sn}).join(' ')];
  (a.docs||[]).forEach(function(d){t.push(d.title)});(a.mails||[]).forEach(function(m){t.push(m.to,m.subject)});return t.join(' ').toLowerCase()}
function dDokText(a){var c={},o=[];aktiveDocs(a).forEach(function(d){var l=docLabel(d);c[l]=(c[l]||0)+1});Object.keys(c).forEach(function(l){o.push(l+(c[l]>1?' ×'+c[l]:''))});return o.join(', ')}
function dAufHTML(a){var k=kundeOf(a),st=auftragStatus(a),re=a.rechnung,ml=a.mails||[],ge=geraetePaarText(a)||geraeteText(a),rv='';
  if(re&&reVersandt(re)){var lg=(re.versandLog||[]).slice(-1)[0];rv='Verschickt'+(lg?' am '+fmtDate(isoOf(lg.at))+(lg.via?' · '+lg.via:'')+(lg.to?' an '+lg.to:''):'')+(reBezahlt(re)?' · bezahlt':'')}else if(a.status==='abgeschlossen')rv='noch nicht verschickt';
  return '<div class="card dauf"><div class="dauf-h"><b>'+esc(kShort(k))+(a.nr?' · '+esc(a.nr):'')+'</b><span class="pill '+pillCls(st)+'">'+esc(STATUS_LABEL[st])+'</span></div>'+
    '<div class="dauf-s">'+esc(ART[auftragArt(a)]||'')+(ge?' · '+esc(ge):'')+'</div>'+dStepsHTML(a)+
    '<div class="dauf-t"><span>Dokumente</span> '+(esc(dDokText(a))||'noch keine')+'</div>'+
    (ml.length?'<div class="dauf-t"><span>E-Mails</span> '+ml.length+(ml[ml.length-1].to?', zuletzt an '+esc(ml[ml.length-1].to):'')+'</div>':'')+
    (rv?'<div class="dauf-t"><span>Rechnung</span> '+esc(rv)+'</div>':'')+
    '<div class="actions"><button class="btn primary" data-act="dauf-view" data-id="'+a.id+'">Ansehen</button><button class="btn" data-act="dauf-open" data-id="'+a.id+'">Auftrag öffnen</button></div></div>'}
function dviewSwitch(){return '<div class="seg" style="margin:0 0 12px"><button type="button" data-act="dview" data-v="liste" aria-pressed="'+(S.dview!=='auftr')+'">Liste der Dokumente</button><button type="button" data-act="dview" data-v="auftr" aria-pressed="'+(S.dview==='auftr')+'">Aufträge mit Kalender und Status</button></div>'}
function dateWindowHTML(){var v=S.dvon||'',b=S.dbis||'',h=todayISO();function vor(n){var d=new Date();d.setDate(d.getDate()-(n-1));return isoOf(d.getTime())}
  var akt=!v&&!b?'alle':b!==h?'':v===h?'heute':v===vor(7)?'7':v===vor(30)?'30':'',frei=akt?'':(v?fmtDate(v):'…')+' – '+(b?fmtDate(b):'…');
  return '<details class="ddgrp awz zr" data-k="dwin" data-wert="'+esc(frei)+'"'+(AWZ.auf===awzOrt()+'dwin'?' open':'')+'><summary><span class="lab">Zeitraum</span><span class="ddsum"><span class="notr">'+esc(frei)+'</span><span class="awz-leer" hidden>auswählen …</span></span>'+I.chev+'</summary><div class="ddbody"><div class="seg" data-awz="1">'+
  [['heute','Heute'],['7','7 Tage'],['30','30 Tage'],['alle','Alle Daten']].map(function(o){return '<button type="button" data-act="dwin" data-v="'+o[0]+'" aria-pressed="'+(akt===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'+
  '<div class="grid zr-frei"><label class="fld"><span class="lab">Von</span><input id="dvon" type="date" value="'+esc(v)+'"></label><label class="fld"><span class="lab">Bis</span><input id="dbis" type="date" value="'+esc(b)+'"></label></div></div></details>'}
function docsAuftraegeHTML(){
  var now=new Date();if(!S.dcal)S.dcal={y:now.getFullYear(),m:now.getMonth(),sel:isoOf(Date.now())};
  var q=String(S.q||'').trim().toLowerCase().split(/\s+/).filter(Boolean),fs=S.dstat||'alle',mode=(q.length||S.dmode==='alle')?'alle':'tag';
  var all=recs('auftrag').map(function(a){return {a:a,ak:auftrAktiv(a)}});
  var base=all.filter(function(x){if(fs!=='alle'&&dStatKey(x.a)!==fs)return false;if(!q.length)return true;var t=dSuchtext(x.a);return q.every(function(w){return suchHat(t,w)})});
  var y=S.dcal.y,m=S.dcal.m,first=new Date(y,m,1),start=new Date(first);start.setDate(1-((first.getDay()+6)%7));var today=isoOf(Date.now()),cnt={};
  base.forEach(function(x){Object.keys(x.ak.days).forEach(function(d){cnt[d]=(cnt[d]||0)+1})});
  var mn=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  var h=dviewSwitch()+'<div class="calwrap"><div><div class="seg filters katchips" style="margin:0 0 12px">'+DSTAT.map(function(o){var n=all.filter(function(x){return o[0]==='alle'||dStatKey(x.a)===o[0]}).length;return '<button type="button" data-act="dstat" data-v="'+o[0]+'" aria-pressed="'+(fs===o[0])+'">'+o[1]+' <span class="cnt">'+n+'</span></button>'}).join('')+'</div>'+
    '<div class="calhead"><button class="iconbtn" data-act="dcal" data-d="-1" aria-label="Vormonat">'+I.back+'</button><h2>'+mn[m]+' '+y+'</h2><button class="btn" data-act="dcal" data-d="0">Heute</button><button class="iconbtn" data-act="dcal" data-d="1" aria-label="Nächster Monat" style="transform:scaleX(-1)">'+I.back+'</button></div><div class="cal">';
  ['Mo','Di','Mi','Do','Fr','Sa','So'].forEach(function(d){h+='<div class="dow">'+d+'</div>'});
  for(var i=0;i<42;i++){var d=new Date(start);d.setDate(start.getDate()+i);var iso=isoOf(d.getTime()),n=cnt[iso]||0;
    h+='<button data-act="dcalday" data-d="'+iso+'" class="'+(d.getMonth()!==m?'other ':'')+(iso===today?'today':'')+'" aria-pressed="'+(S.dcal.sel===iso&&mode==='tag')+'" aria-label="'+esc(tagLang(iso))+(n?', '+n+(n===1?' Auftrag':' Aufträge'):'')+'"><span>'+d.getDate()+'</span><span class="dots">'+(n?'<i></i>':'')+'</span></button>'}
  h+='</div><div class="seg" style="margin:10px 0 0"><button type="button" data-act="dmode" data-v="tag" aria-pressed="'+(mode==='tag')+'">Gewählter Tag</button><button type="button" data-act="dmode" data-v="alle" aria-pressed="'+(mode==='alle')+'">Alle Tage / Suche</button></div>'+
    '<p class="hint" style="margin:10px 0 18px">Ein Punkt heisst: An diesem Tag ist etwas passiert.'+qh('Ein Punkt markiert Tage, an denen zu einem Auftrag etwas passiert ist: Termin, Dokument, E-Mail, Versand, Zahlung. Die Suche oben filtert ebenfalls.')+'</p></div>';
  var list=(mode==='tag'?base.filter(function(x){return x.ak.days[S.dcal.sel]}):base).sort(function(p,q2){return q2.ak.last-p.ak.last});
  return h+'<div class="calday">'+dsec(esc(mode==='tag'?tagLang(S.dcal.sel):(q.length?'Suchergebnis':'Alle Aufträge')),list.length,list.map(function(x){return dAufHTML(x.a)}).join(''),'','Für diese Auswahl gibt es keinen Auftrag.')+'</div></div>'}
function auftragEinsehen(a){var k=kundeOf(a),st=auftragStatus(a),key=dStatKey(a),re=a.rechnung,ge=a.geraete||[],docs=aktiveDocs(a).slice().sort(function(p,q){return (q.createdAt||0)-(p.createdAt||0)}),ml=a.mails||[];
  var h='<h2>'+esc(kName(k)||kShort(k))+(a.nr?' · '+esc(a.nr):'')+'</h2><p><span class="pill '+pillCls(st)+'">'+esc(STATUS_LABEL[st])+'</span> '+esc(ART[auftragArt(a)]||'')+'</p>'+dStepsHTML(a);
  if(ge.length)h+='<div class="dh">Geräte</div>'+ge.map(function(g){var f=(a.anlagen||[]).filter(function(u){return u.id===g.foto})[0];return '<div class="dtext"><b>'+esc(g.name||'Gerät')+'</b> · '+(g.sn?'SN '+esc(g.sn):(f?'Seriennummer noch abtippen':'ohne Seriennummer'))+(f?' <button type="button" class="linkbtn inline" data-act="dauf-foto" data-id="'+a.id+'" data-u="'+f.id+'">Foto ansehen</button>':'')+'</div>'}).join('');
  h+='<div class="dh">Dokumente</div>'+(docs.length?docs.map(function(d){return '<button type="button" class="pickrow" data-act="dauf-doc" data-k="d:'+a.id+':'+d.id+'"><b>'+esc(docTitel(d)||docLabel(d))+'</b><span>'+esc(docLabel(d))+' · '+esc(fmtStamp(d.createdAt).split(',')[0])+'</span>'+(d.typ==='rechnung'?rechnungVersandZeile(a,d):'')+'</button>'}).join(''):'<p class="hint">Noch keine Dokumente.</p>');
  if(ml.length)h+='<div class="dh">E-Mails</div>'+ml.slice().reverse().map(function(m){return '<div class="dtext">'+esc(fmtStamp(m.at).split(',')[0])+' · '+esc(m.stufe?STUFE_LABEL[m.stufe]:(DOCTYP[m.kind]||'Dokument'))+(m.to?' an '+esc(m.to):'')+'</div>'}).join('');
  h+='<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button>';
  if(key==='offen')h+='<button class="btn primary" data-act="dauf-open" data-id="'+a.id+'">Auftrag öffnen</button>';
  else if(key==='abgeschlossen')h+='<button class="btn" data-act="dauf-vd" data-id="'+a.id+'">Versand vermerken</button><button class="btn primary" data-act="dauf-open" data-id="'+a.id+'" data-s="rech">Zur Rechnung</button>';
  else if(key==='bezahlt')h+='<button class="btn" data-act="dauf-open" data-id="'+a.id+'">Auftrag öffnen</button>';
  else h+='<button class="btn" data-act="dauf-open" data-id="'+a.id+'">Auftrag öffnen</button><button class="btn primary" data-act="dauf-open" data-id="'+a.id+'" data-s="rech">'+(key==='ueberfaellig'?'Mahnung vorbereiten':'Zur Rechnung')+'</button>';
  openDialog(h+'</div>',{wide:true})}
(async function(){
  await DB.open();
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){})}catch(e){}
  try{await storageHeartbeat()}catch(e){}
  try{verInit()}catch(e){}
  try{await bootCheck()}catch(e){}
  try{await fkKillCheck()}catch(e){}
  try{await WD.check(true)}catch(e){}
  await renderLock();
  try{bootOk()}catch(e){}
})();
/* Zeitsperre regelmässig prüfen und den Hinweisbalken aktualisieren */
setInterval(function(){try{zeTick()}catch(e){}},20000);
setInterval(function(){exbCheck(false)},300000);
setInterval(function(){fkKillCheck().then(function(fkw){if(fkw){try{closeDialog()}catch(e){}renderLock();return}WD.check(false).then(function(wiped){if(wiped){try{closeDialog()}catch(e){}renderLock();toast('Dieses Gerät wurde wegen fehlendem Abgleich zurückgesetzt. Bitte neu einrichten und abgleichen.')}else WD.renderWarn()})})},3600000);
/* ---------- Info-PDF (Kunden-Info zum Zeigen) ----------
   Ein oder mehrere PDFs, vom Admin hochgeladen, für alle abrufbar und abgeglichen. Der Betrachter zeigt das PDF
   bildschirmfüllend, lässt sich drehen (für Querformat auf dem Hochkant-Gerät) und zoomen (Knöpfe und Zwei-Finger). */
function infoPdfRec(){var r=Store.cases.get('infopdf');return (r&&!r.deleted)?r:null}
function infoPdfItems(){var r=infoPdfRec();return (r&&Array.isArray(r.items))?r.items:[]}
var INFO_SLOTS=[];
function infoSlotItem(sid){return infoPdfItems().filter(function(x){return x.slot===sid})[0]||null}
function infoPdfUpload(slot){
  if(!isAdmin())return;
  var inp=document.createElement('input');inp.type='file';inp.accept='application/pdf,.pdf';inp.multiple=!slot;inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',async function(){var fs=Array.prototype.slice.call(inp.files||[]);inp.remove();if(!fs.length)return;
    var r=Store.cases.get('infopdf')||{id:'infopdf',kind:'infopdf',items:[]},n=0,skip=[];r.items=r.items||[];
    for(var i=0;i<fs.length;i++){var f=fs[i];
      if(!/pdf$/i.test(f.name)&&f.type!=='application/pdf'){skip.push(f.name+' (kein PDF)');continue}
      if(f.size>8*1024*1024){skip.push(f.name+' (über 8 MB)');continue}
      try{var buf=new Uint8Array(await f.arrayBuffer());if(slot&&slot.id)r.items=r.items.filter(function(x){return x.slot!==slot.id});
        r.items.push({id:'ip'+Date.now().toString(36)+i,slot:slot?slot.id:null,name:slot?slot.name:f.name.replace(/\.pdf$/i,''),data:b64e(buf),at:Date.now()});n++;
        audit('Info-PDF hinzugefügt: '+(slot?slot.name:f.name))}catch(e){skip.push(f.name)}}
    if(n){Store.cases.set('infopdf',r);touch(r,{now:true})}
    if(S.tab==='admin')render();
    toast((n?n+(n===1?' Info-PDF':' Info-PDFs')+' hinzugefügt':'Nichts hinzugefügt')+(skip.length?'. Übersprungen: '+skip.join(', '):''));
  });
  inp.click();
}
function infoPdfDel(id){if(!isAdmin())return;var r=infoPdfRec();if(!r)return;var it=(r.items||[]).filter(function(x){return x.id===id})[0];
  confirmDialog('Info-PDF löschen?','„'+esc(it?it.name:'')+'“ wird für alle entfernt.','Löschen',function(){r.items=(r.items||[]).filter(function(x){return x.id!==id});touch(r,{now:true});if(S.tab==='admin')render();toast('Gelöscht')},true)}
/* Öffnen: 0 => Hinweis/Upload, 1 => direkt, mehrere => Auswahl */
function infoPdfOpen(){
  var items=infoPdfItems(),free=items,admin=isAdmin();
  var rows=INFO_SLOTS.map(function(sl){var it=infoSlotItem(sl.id);
    if(it)return '<button data-act="info-show" data-id="'+esc(it.id)+'">'+I.pdf+'<div>'+esc(sl.name)+'<span>'+esc(fmtDate(isoOf(it.at)))+'</span></div></button>';
    if(admin)return '<button data-act="info-slot-up" data-slot="'+esc(sl.id)+'">'+I.pdf+'<div>'+esc(sl.name)+'<span>PDF hochladen</span></div></button>';
    return '';}).filter(Boolean);
  var frows=free.map(function(it){return '<button data-act="info-show" data-id="'+esc(it.id)+'">'+I.pdf+'<div>'+esc(it.name||'Info')+'<span>'+esc(fmtDate(isoOf(it.at)))+'</span></div></button>'});
  var all=rows.concat(frows),filled=INFO_SLOTS.map(function(sl){return infoSlotItem(sl.id)}).filter(Boolean).concat(free);
  if(!all.length){if(admin)openDialog('<h2>Kunden-Info (PDF)</h2><p>Noch kein Info-PDF hinterlegt. Als Admin ein PDF hochladen; es ist danach für alle abrufbar.</p><div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button><button class="btn primary" data-act="info-upload">PDF hochladen</button></div>',{center:true});else toast('Es ist noch kein Info-PDF hinterlegt.');return}
  if(filled.length===1&&!admin){infoPdfView(filled[0]);return}
  openDialog('<h2>Kunden-Info</h2><p>Welches PDF möchtest du zeigen?</p><div class="menu">'+all.join('')+'</div><div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button>'+(admin?'<button class="btn" data-act="info-upload">Weitere PDFs</button>':'')+'</div>',{wide:true});
}
/* Vollbild-Betrachter */
var INFO_ROT=0,INFO_SCALE=1,INFO_ITEM=null,PV_BYTES=null,PV_NAME='Dokument.pdf';
/* ---------- Textsuche im PDF-Reader (nur Schulungsunterlagen): Treffer werden auf der Seite markiert ---------- */
var PV_DOC=null,PV_LIB=null,PV_VP=[],PV_TXT=[],PV_HITS=[],PV_CUR=-1,PV_Q='',PV_RUN=0,PV_ANY=false;
var PV_SEARCH_HTML='<div class="pv-search" id="pvSrch"><input type="search" id="pvQ" placeholder="Im Dokument suchen" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Im Dokument suchen"><span class="pv-cnt" id="pvCnt" aria-live="polite"></span><button class="pv-btn sm" data-pvlist aria-expanded="false" aria-label="Alle Treffer anzeigen">Liste</button><button class="pv-btn sm" data-pvsn="prev" aria-label="Vorheriger Treffer">‹</button><button class="pv-btn sm" data-pvsn="next" aria-label="Nächster Treffer">›</button></div><div class="pv-list" id="pvList" hidden></div>';
function pvResetSearch(){try{if(PV_DOC)PV_DOC.destroy()}catch(e){}PV_DOC=null;PV_LIB=null;PV_VP=[];PV_TXT=[];PV_HITS=[];PV_CUR=-1;PV_Q='';PV_RUN++;PV_ANY=false}
/* Gross-/Kleinschreibung und Akzente gleich behandeln (ü = u, é = e); Länge bleibt gleich */
function pvFold(ch){var c=ch.toLowerCase();if(c.length!==1)return ch;var d=c.normalize('NFD');return (d.length&&d.charCodeAt(0)<128)?d.charAt(0):c}
function pvFoldAll(s){var o='';for(var i=0;i<s.length;i++)o+=pvFold(s.charAt(i));return o}
function pvItemAt(starts,pos){var lo=0,hi=starts.length-1,r=0;while(lo<=hi){var m=(lo+hi)>>1;if(starts[m]<=pos){r=m;lo=m+1}else hi=m-1}return r}
function pvMul(m,t){return [m[0]*t[0]+m[2]*t[1],m[1]*t[0]+m[3]*t[1],m[0]*t[2]+m[2]*t[3],m[1]*t[2]+m[3]*t[3],m[0]*t[4]+m[2]*t[5]+m[4],m[1]*t[4]+m[3]*t[5]+m[5]]}
var PV_TXTDOC=null;
async function pvPageText(n){
  if(PV_TXTDOC!==PV_DOC){PV_TXT=[];PV_TXTDOC=PV_DOC}
  if(PV_TXT[n])return PV_TXT[n];
  var pg=await PV_DOC.getPage(n),tc=await pg.getTextContent(),items=tc.items||[],full='',starts=[];
  items.forEach(function(it){starts.push(full.length);full+=(it.str||'')+' '});
  PV_TXT[n]={items:items,starts:starts,full:full,folded:pvFoldAll(full)};
  return PV_TXT[n];
}
async function pvSearchRun(q){
  var run=++PV_RUN;q=String(q==null?'':q).trim();PV_Q=q;PV_HITS=[];PV_CUR=-1;PV_ANY=false;
  var cnt=document.getElementById('pvCnt');
  if(!q){pvSearchDraw();if(cnt)cnt.textContent='';pvListRender();return}
  if(!PV_DOC){if(cnt)cnt.textContent='Lädt …';setTimeout(function(){if(run===PV_RUN)pvSearchRun(q)},300);return}
  var needle=pvFoldAll(q.toLowerCase()),n=PV_DOC.numPages||0;
  if(cnt)cnt.textContent='Suche …';
  for(var p=1;p<=n;p++){
    var tx=await pvPageText(p);
    if(run!==PV_RUN)return;
    if(tx.items.length)PV_ANY=true;
    var pos=tx.folded.indexOf(needle);
    while(pos>=0&&PV_HITS.length<2000){
      PV_HITS.push({page:p,first:pvItemAt(tx.starts,pos),last:pvItemAt(tx.starts,pos+needle.length-1),ctx:pvContext(tx.full,pos,needle.length)});
      pos=tx.folded.indexOf(needle,pos+needle.length);
    }
  }
  if(run!==PV_RUN)return;
  if(PV_HITS.length)PV_CUR=0;
  pvSearchDraw();
  if(cnt)cnt.textContent=PV_HITS.length?'1 / '+PV_HITS.length+' · S. '+PV_HITS[0].page:(PV_ANY?'Kein Treffer':'Kein durchsuchbarer Text');
  pvListRender();
  if(PV_HITS.length)pvScrollToHit(PV_HITS[0]);
}
function pvSearchDraw(){
  var box=document.getElementById('pvPages');if(!box)return;
  box.querySelectorAll('canvas.pv-hl').forEach(function(o){o.remove()});
  var byPage={};PV_HITS.forEach(function(h,idx){(byPage[h.page]=byPage[h.page]||[]).push(idx)});
  Object.keys(byPage).forEach(function(p){
    var c=box.querySelector('canvas.pv-page[data-p="'+p+'"]'),vp=PV_VP[+p-1],tx=PV_TXT[+p];
    if(!c||!vp||!tx)return;
    var o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.className='pv-hl';
    o.style.cssText='position:absolute;left:'+c.offsetLeft+'px;top:'+c.offsetTop+'px;width:'+c.style.width+';height:'+c.style.height+';pointer-events:none';
    var g=o.getContext('2d');
    byPage[p].forEach(function(idx){
      var h=PV_HITS[idx];g.fillStyle=idx===PV_CUR?'rgba(255,140,0,.6)':'rgba(255,214,0,.45)';
      for(var k=h.first;k<=h.last;k++){var it=tx.items[k];if(!it||!it.str)continue;
        var m=pvMul(vp.transform,it.transform),fh=Math.max(4,Math.hypot(m[2],m[3]));
        g.fillRect(m[4],m[5]-fh*0.8,Math.max(2,(it.width||0)*vp.scale),fh*1.02);
      }
    });
    c.parentNode.insertBefore(o,c.nextSibling);
  });
}
function pvScrollToHit(h){
  var scr=document.getElementById('pvScroll'),box=document.getElementById('pvPages');if(!scr||!box||!h)return;
  var c=box.querySelector('canvas.pv-page[data-p="'+h.page+'"]');if(!c)return;
  var y=0,vp=PV_VP[h.page-1],tx=PV_TXT[h.page];
  if(vp&&tx&&tx.items[h.first]){var m=pvMul(vp.transform,tx.items[h.first].transform),dpr=c.width/(parseFloat(c.style.width)||c.width);y=m[5]/dpr}
  scr.scrollTop=Math.max(0,(c.offsetTop+y)*INFO_SCALE-scr.clientHeight/3);
  infoUpdatePg();
}
function pvContext(full,pos,len){
  var s0=Math.max(0,pos-40),e0=Math.min(full.length,pos+len+40);
  return {b:(s0>0?'…':'')+full.substring(s0,pos).replace(/\s+/g,' '),m:full.substring(pos,pos+len),a:full.substring(pos+len,e0).replace(/\s+/g,' ')+(e0<full.length?'…':'')};
}
function pvSearchGo(d){
  if(!PV_HITS.length)return;
  pvHitGo((PV_CUR+d+PV_HITS.length)%PV_HITS.length,true);
}
function pvHitGo(i,keepList){
  if(!PV_HITS.length)return;
  PV_CUR=Math.max(0,Math.min(PV_HITS.length-1,i));
  pvSearchDraw();
  var cnt=document.getElementById('pvCnt');if(cnt)cnt.textContent=(PV_CUR+1)+' / '+PV_HITS.length+' · S. '+PV_HITS[PV_CUR].page;
  if(keepList)pvListRender();else pvListToggle(false);
  pvScrollToHit(PV_HITS[PV_CUR]);
}
function pvListToggle(force){
  var box=document.getElementById('pvList'),btn=document.querySelector('[data-pvlist]');if(!box)return;
  var open=force==null?box.hidden:!!force;
  box.hidden=!open;
  if(btn)btn.setAttribute('aria-expanded',String(open));
  if(open)pvListRender();
}
function pvListRender(){
  var box=document.getElementById('pvList');if(!box||box.hidden)return;
  if(!PV_HITS.length){box.innerHTML='<div class="pv-hit-none">'+(PV_Q?'Keine Treffer':'Suchbegriff eingeben, dann erscheinen hier alle Treffer.')+'</div>';return}
  box.innerHTML=PV_HITS.map(function(h,i){
    return '<button type="button" class="pv-hit'+(i===PV_CUR?' cur':'')+'" data-pvhit="'+i+'" aria-current="'+(i===PV_CUR?'true':'false')+'"><b>Treffer '+(i+1)+' von '+PV_HITS.length+' · Seite '+h.page+'</b><span>'+esc(h.ctx.b)+'<mark>'+esc(h.ctx.m)+'</mark>'+esc(h.ctx.a)+'</span></button>';
  }).join('');
  var cur=box.querySelector('.pv-hit.cur');if(cur)cur.scrollIntoView({block:'nearest'});
}
function pvSearchBind(ov){
  var inp=ov.querySelector('#pvQ');if(!inp)return;var tmr=null;
  inp.addEventListener('input',function(){clearTimeout(tmr);tmr=setTimeout(function(){pvSearchRun(inp.value)},250)});
  inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();clearTimeout(tmr);if(PV_HITS.length&&PV_Q===inp.value.trim())pvSearchGo(e.shiftKey?-1:1);else pvSearchRun(inp.value)}});
}
function pvOpen(title){pvResetSearch();
  var ov=document.getElementById('pdfViewer');if(ov)ov.remove();
  ov=document.createElement('div');ov.className='pdfviewer';ov.id='pdfViewer';
  ov.innerHTML='<div class="pv-bar"><button class="pv-btn" data-pvz="out" aria-label="Verkleinern">'+I.minus+'</button><button class="pv-btn" data-pvz="in" aria-label="Vergrössern">'+I.plus+'</button><button class="pv-btn" data-pvr aria-label="Drehen">'+I.rotate+'</button><span class="pv-ttl">'+esc(title||'Dokument')+'</span><span class="pv-nav" id="pvNav" hidden><button class="pv-btn sm" data-pvpage="prev" aria-label="Seite zurück"><span class="chv up">'+I.chevR+'</span></button><span class="pv-pg" id="pvPg"></span><button class="pv-btn sm" data-pvpage="next" aria-label="Nächste Seite"><span class="chv dn">'+I.chevR+'</span></button></span><button class="pv-btn" data-pvdl aria-label="Herunterladen">'+I.download+'</button><button class="pv-btn" data-pvshare aria-label="Teilen">'+I.share+'</button><button class="pv-btn pv-close" data-pvclose aria-label="Schliessen">'+I.xmark+'</button></div>'+(INFO_ITEM&&INFO_ITEM.search?PV_SEARCH_HTML:'')+'<div class="pv-scroll snap" id="pvScroll"><div class="pv-pages" id="pvPages"><div class="pv-load">Lädt…</div></div></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-pvclose')){infoPdfClose();return}
    if(b.hasAttribute('data-pvr')){infoRotate();return}
    if(b.hasAttribute('data-pvdl')){pvDownload();return}if(b.hasAttribute('data-pvshare')){pvShare();return}
    if(b.dataset.pvz){infoZoom(b.dataset.pvz);return}
    if(b.hasAttribute('data-pvlist')){pvListToggle();return}if(b.dataset.pvhit!=null){pvHitGo(+b.dataset.pvhit,false);return}if(b.dataset.pvsn){pvSearchGo(b.dataset.pvsn==='prev'?-1:1);return}if(b.dataset.pvpage){pvPage(b.dataset.pvpage);return}});
  ov.querySelector('.pv-scroll').addEventListener('scroll',function(){clearTimeout(INFO_PGT);INFO_PGT=setTimeout(infoUpdatePg,60)},{passive:true});pvSearchBind(ov);
  renderInfoPdf();
  try{var rf=ov.requestFullscreen||ov.webkitRequestFullscreen;if(rf)rf.call(ov).catch(function(){})}catch(e){}
  try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(function(){})}catch(e){}
  infoPinch(ov);
}
async function pvShare(){if(!PV_BYTES){toast('Kein Dokument zum Teilen.');return}var name=PV_NAME||'Dokument.pdf';
  try{if(canShareFiles()){var file=new File([PV_BYTES.slice()],name,{type:'application/pdf'});try{await navigator.share({files:[file],title:name.replace(/\.pdf$/i,'')});return}catch(e){if(e&&e.name==='AbortError')return}}
    if(await saveFile(name,PV_BYTES,'application/pdf'))toast('PDF geladen: '+name);
  }catch(e){console.error(e);toast('Teilen nicht möglich.')}}
function infoPdfView(item){if(datIst(item.data)){datHolen(item.data).then(function(d){if(d)infoPdfView(Object.assign({},item,{data:d}));else toast('Diese Datei ist noch nicht auf diesem Gerät. Bitte abgleichen.')});return}INFO_ROT=0;INFO_SCALE=1;INFO_ITEM=item;PV_BYTES=b64d(item.data);PV_NAME=fnJoin('INFO',fnShort(item.name||'Info',30))+'.pdf';pvOpen(item.name||'Info')}
/* Beliebiges PDF (Bytes) im Vollbild zeigen – z. B. Vorschau vor der Unterschrift */
function pdfPreview(bytes,title,name){INFO_ROT=0;INFO_SCALE=1;INFO_ITEM=null;PV_BYTES=(bytes instanceof Uint8Array)?bytes:new Uint8Array(bytes);PV_NAME=name||((fileSafe(title||'Dokument')||'Dokument')+'.pdf');pvOpen(title||'Dokument')}
function dataUrlToBytes(u){var s=String(u||''),i=s.indexOf(',');return b64d(i>=0?s.slice(i+1):s)}
/* Formular-Vorschau erzeugen (nicht gespeichert) und zeigen */
async function previewDoc(a,typ,e,title){
  try{toast('Vorschau wird erstellt …');var d=makeDoc(a,typ,e),bytes=await docBytes(d);pdfPreview(bytes,title||docTitel(d)||'Dokument',docFilename(a,d))}
  catch(err){console.error(err);toast('Die Vorschau konnte nicht erstellt werden.')}
}
function infoPdfClose(){pvResetSearch();var ov=document.getElementById('pdfViewer');if(ov)ov.remove();INFO_ITEM=null;PV_BYTES=null;
  try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}
  try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock();}catch(e){}}
async function renderInfoPdf(){
  var box=document.getElementById('pvPages'),scr=document.getElementById('pvScroll');if(!box||!scr||!PV_BYTES)return;
  box.innerHTML='<div class="pv-load">Lädt…</div>';
  try{var lib=await PDFV.load();if(!PV_BYTES)return;var doc=await lib.getDocument({data:PV_BYTES.slice()}).promise;box.innerHTML='';
    INFO_N=doc.numPages;
    var availW=Math.max(260,scr.clientWidth-12),availH=Math.max(260,scr.clientHeight-12),dpr=Math.min(2.5,window.devicePixelRatio||1);
    for(var i=1;i<=doc.numPages;i++){var pg=await doc.getPage(i),v0=pg.getViewport({scale:1,rotation:INFO_ROT});
      var fit=Math.min(availW/v0.width,availH/v0.height);if(!(fit>0))fit=availW/v0.width;
      var vp=pg.getViewport({scale:fit*dpr,rotation:INFO_ROT}),c=document.createElement('canvas');PV_VP[i-1]=vp;
      c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);c.className='pv-page';c.dataset.p=i;c.style.width=(vp.width/dpr)+'px';c.style.height=(vp.height/dpr)+'px';c.setAttribute('aria-label','Seite '+i+' von '+doc.numPages);
      box.appendChild(c);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}
    if(INFO_ITEM&&INFO_ITEM.search){if(PV_DOC&&PV_DOC!==doc){try{PV_DOC.destroy()}catch(e){}}PV_DOC=doc;PV_LIB=lib}else{try{doc.destroy()}catch(e){}}
    applyInfoZoom();scr.scrollTop=0;infoUpdatePg();if(PV_HITS.length)pvSearchDraw();
  }catch(e){console.error(e);box.innerHTML='<div class="note warn" style="margin:20px">Das PDF lässt sich hier nicht anzeigen.</div>'}
}
var INFO_N=1,INFO_PGT=null;
function infoUpdatePg(){var scr=document.getElementById('pvScroll'),pg=document.getElementById('pvPg'),nav=document.getElementById('pvNav');if(!scr||!pg)return;
  if(INFO_N<2){if(nav)nav.hidden=true;return}if(nav)nav.hidden=false;
  var pages=scr.querySelectorAll('.pv-page'),mid=scr.scrollTop+scr.clientHeight/2,cur=1,best=1e9;
  pages.forEach(function(c){var ctr=c.offsetTop+c.offsetHeight/2,dd=Math.abs(ctr*INFO_SCALE-mid);if(dd<best){best=dd;cur=+c.dataset.p||1}});
  pg.textContent=cur+' / '+INFO_N;}
function pvPage(dir){var scr=document.getElementById('pvScroll');if(!scr)return;var pages=scr.querySelectorAll('.pv-page');if(!pages.length)return;
  var mid=scr.scrollTop+scr.clientHeight/2,cur=0,best=1e9;
  pages.forEach(function(c,i){var ctr=(c.offsetTop+c.offsetHeight/2)*INFO_SCALE,dd=Math.abs(ctr-mid);if(dd<best){best=dd;cur=i}});
  var t=Math.min(pages.length-1,Math.max(0,cur+(dir==='next'?1:-1)));
  try{scr.scrollTo({top:Math.max(0,pages[t].offsetTop*INFO_SCALE-6),behavior:'smooth'})}catch(e){scr.scrollTop=Math.max(0,pages[t].offsetTop*INFO_SCALE-6)}}
function infoSnap(){var scr=document.getElementById('pvScroll');if(scr)scr.classList.toggle('snap',INFO_SCALE===1)}
function applyInfoZoom(){var box=document.getElementById('pvPages');if(box){box.style.transform='scale('+INFO_SCALE+')';box.style.transformOrigin='top center'}infoSnap()}
function infoZoom(dir){INFO_SCALE=Math.min(5,Math.max(0.5,INFO_SCALE*(dir==='in'?1.25:0.8)));applyInfoZoom();infoUpdatePg()}
function infoRotate(){INFO_ROT=(INFO_ROT+90)%360;INFO_SCALE=1;renderInfoPdf()}
function infoPinch(ov){var scr=ov.querySelector('.pv-scroll'),d0=0,s0=1;
  scr.addEventListener('touchstart',function(e){if(e.touches.length===2){d0=infoDist(e.touches);s0=INFO_SCALE}},{passive:true});
  scr.addEventListener('touchmove',function(e){if(e.touches.length===2&&d0){e.preventDefault();var d=infoDist(e.touches);INFO_SCALE=Math.min(5,Math.max(0.5,s0*d/d0));applyInfoZoom()}},{passive:false});
  scr.addEventListener('touchend',function(e){if(e.touches.length<2)d0=0},{passive:true});
}
function infoDist(t){var dx=t[0].clientX-t[1].clientX,dy=t[0].clientY-t[1].clientY;return Math.sqrt(dx*dx+dy*dy)}
/* ---------- App-Update: neue Version installieren (die App ersetzt ihre eigene Datei) ----------
   Warum: Die Desktop-Verknüpfung zeigt auf einen festen Pfad, und die Daten gehören im Browser zum Ort der Datei.
   Wird die App-Datei an ihrem Ort ersetzt, bleiben Verknüpfung und Daten. Ablauf im Dialog:
   1. Update-Datei wählen. Geprüft werden App-Kennung, Versionsnummer, Vollständigkeit und Prüfsumme (SHA-256).
   2. Die installierte App-Datei verbinden: die Datei, welche die Verknüpfung öffnet. Name und Version müssen zur
      laufenden App passen. Der Zugriff wird gespeichert (IndexedDB „servicemappe-update“), beim nächsten Mal genügt ein Klick.
   3. Mit dem Update-PIN abschliessen. Vor dem Schreiben kommt eine Sicherungskopie in den Download-Ordner.
      Der Browser schreibt in eine Hilfsdatei und ersetzt die App-Datei erst beim Abschluss in einem Schritt.
      Danach wird die Datei zurückgelesen und mit der geprüften Version verglichen; weicht sie ab, wird die
      bisherige Version zurückgeschrieben.
   Braucht die File System Access API (Chrome, Edge; Brave nur mit Flag). Sonst: geprüfte Datei von Hand ersetzen.
   Prüfsumme jeder Version: SHA-256 über die ganze Datei als UTF-8 mit LF-Zeilenenden, wobei der Wert in der
   meta-Zeile servicemappe-pruefsumme durch 64 Nullen ersetzt ist. Beim Erstellen einer neuen Version zuletzt berechnen. */
var AU_APP='servicemappe',AU_ZERO=new Array(65).join('0'),AU_SUM_RE=/(<meta name="servicemappe-pruefsumme" content="sha256:)([0-9a-f]{64})(">)/;
var AU={mode:'manual',file:null,orig:null,handle:null,loading:false,connecting:false,origErr:'',pinOk:false,pinReset:false,pinT:null,busy:false,steps:null,bakName:'',bakDone:false,altBytes:null,altName:''};
/* ---------- Start aus dem Browser-Speicher (Update ohne Dateiwechsel) ----------
   Handy und Tablet dürfen die App-Datei nicht überschreiben. Darum legt die App die neue Version im Browser-Speicher ab (IndexedDB «servicemappe-update»,
   Schlüssel bootApp, dazu bootMeta) und merkt sie sich in localStorage («servicemappe.boot»). Der Start-Lader ganz oben in der Datei startet dann die
   neuere Version daraus. Ist die Datei später gleich neu oder neuer, räumt die App die gespeicherte Kopie von selbst weg. */
var BOOT_K='servicemappe.boot';
function bootInfo(){var b=window.SERVICEMAPPE_BOOT||{};return {from:b.from==='store'?'store':'file',fileBuild:+b.fileBuild||APP_BUILD_NR,fileVer:b.fileVer||APP_VERSION,loader:!!window.SERVICEMAPPE_BOOT}}
function bootFromStore(){return bootInfo().from==='store'}
/* Zweiter Weg für den Start-Merker, nur für den nächsten Neustart dieses Tabs: Manche Browser liefern localStorage beim Neuladen einer Datei (file://) gelegentlich leer. Der Start-Lader nimmt dann diese Kopie aus dem Sitzungsspeicher und liest sie einmal (danach ist sie weg). */
function bootHint(){try{var o=bootRec();if(o&&o.b>APP_BUILD_NR&&o.bad!==o.b)sessionStorage.setItem('servicemappe.bootHint',JSON.stringify({v:1,b:o.b,ver:o.ver,h:o.h,at:o.at,n:0,t:Date.now()}))}catch(e){}}
function bootRec(){var o=null;try{o=JSON.parse(lsGet(BOOT_K)||'null')}catch(e){o=null}return o&&o.v===1?o:null}
function bootCan(){try{if(!window.SERVICEMAPPE_BOOT||typeof indexedDB==='undefined'||!window.TextDecoder||!window.crypto||!crypto.subtle)return false;localStorage.setItem('servicemappe.chk','1');localStorage.removeItem('servicemappe.chk');return true}catch(e){return false}}
function bootOk(){var b=window.SERVICEMAPPE_BOOT;if(!b)return;b.ok=true;try{clearTimeout(b.watch)}catch(e){}
  var o=bootRec();if(o&&o.b===APP_BUILD_NR&&(o.n||o.bad)){o.n=0;delete o.bad;delete o.why;lsSet(BOOT_K,JSON.stringify(o))}}
async function bootRemove(){await UpdStore.del('bootApp');await UpdStore.del('bootMeta');try{localStorage.removeItem(BOOT_K)}catch(e){}try{sessionStorage.removeItem('servicemappe.bootHint')}catch(e){}}
/* Beim Start prüfen: Passt die gespeicherte Kopie noch zur Datei? */
/* Höchstens zweimal pro Sitzung neu starten, wenn der Start-Lader die gespeicherte Version übersprungen hat, ohne einen Fehler zu vermerken (der Browser lieferte den Merker nicht). Kein Endlosneustart: Der Zähler steht im Sitzungsspeicher, der zweite Versuch wartet etwas länger. */
function bootAgain(){try{var n=+sessionStorage.getItem('servicemappe.bootAgain')||0;if(n>=2)return;sessionStorage.setItem('servicemappe.bootAgain',String(n+1));if(sessionStorage.getItem('servicemappe.bootAgain')!==String(n+1))return;bootHint();setTimeout(function(){try{location.reload()}catch(e){}},n?1500:300)}catch(e){}}
async function bootCheck(){
  var b=bootInfo(),o=bootRec(),m=await UpdStore.get('bootMeta');
  if(b.from==='store')return;
  var nb='';try{nb=sessionStorage.getItem('servicemappe.noBoot')||''}catch(e){}                /* gesetzt, wenn der Start-Lader die gespeicherte Version in dieser Sitzung schon als nicht startbar erlebt hat */
  if(o&&o.b>APP_BUILD_NR){
    if(o.bad!==o.b){if(nb!=='1')bootAgain();return}                              /* Merker da, nicht als fehlerhaft vermerkt, und doch läuft die Datei: Start (höchstens zweimal) wiederholen */
    if(!LOCK.notice)LOCK.notice='Die im Browser gespeicherte Version '+(o.ver||o.b)+' liess sich nicht starten'+(o.why?' ('+o.why+')':'')+'. Es läuft die Version der App-Datei ('+APP_VERSION+'). Unter Einstellungen → App-Version lässt sich die gespeicherte Version entfernen oder erneut versuchen.';
    return}
  if(!o&&m&&m.b>APP_BUILD_NR){                                      /* Merker ging verloren (z. B. Browser hat localStorage geleert): wiederherstellen und einmal neu starten */
    if(nb==='1')return;                                              /* nicht nach einem Fehlstart in dieser Sitzung: sonst ginge der Fehlervermerk verloren */
    var done=0;try{done=+sessionStorage.getItem('servicemappe.bootHeal')||0}catch(e){}
    if(done<2){try{sessionStorage.setItem('servicemappe.bootHeal',String(done+1))}catch(e){}              /* höchstens zwei Versuche pro Sitzung */
      lsSet(BOOT_K,JSON.stringify({v:1,b:m.b,ver:m.ver,h:m.h,at:m.at,n:0}));
      if(bootRec()){bootHint();setTimeout(function(){try{location.reload()}catch(e){}},done?1500:300)}}
    return}
  if(o||m){if((!o||o.b<=APP_BUILD_NR)&&(!m||m.b<=APP_BUILD_NR))await bootRemove()}   /* Datei ist gleich neu oder neuer: Kopie nicht mehr nötig */
}
function bootCardHTML(){
  var b=bootInfo(),o=bootRec(),h='';
  if(b.from==='store')h+='<p class="hint" style="margin:10px 0 0">Diese Version läuft aus dem Browser-Speicher. Die App-Datei auf diesem Gerät hat Version '+esc(b.fileVer)+' und bleibt unverändert.</p>'+
    '<div class="auact" style="margin:6px 0 0"><button class="linkbtn inline" data-act="boot-remove" style="margin:0">Gespeicherte Version entfernen</button></div>';
  else if(o&&o.b>APP_BUILD_NR)h+='<div class="note warn" style="margin:10px 0 0">Im Browser ist Version '+esc(o.ver||o.b)+' gespeichert, sie liess sich aber nicht starten'+(o.why?' ('+esc(o.why)+')':'')+'. Es läuft die Version der App-Datei.<br>'+
    '<button class="linkbtn inline" data-act="boot-retry" style="margin:6px 14px 0 0">Erneut versuchen</button><button class="linkbtn inline" data-act="boot-remove" style="margin:6px 0 0">Gespeicherte Version entfernen</button></div>';
  return h}
function bootRemoveAsk(){
  confirmDialog('Gespeicherte Version entfernen?','Danach läuft beim nächsten Start wieder die Version der App-Datei. Die Daten bleiben. Das ist nur nötig, wenn die gespeicherte Version Probleme macht.','Entfernen',async function(){await bootRemove();toast('Entfernt. Beim nächsten Start läuft die Version der App-Datei.');try{refreshView()}catch(e){}})}
function bootRetry(){var o=bootRec();if(o){delete o.bad;delete o.why;o.n=0;lsSet(BOOT_K,JSON.stringify(o))}try{sessionStorage.removeItem('servicemappe.noBoot')}catch(e){}bootHint();
  var go=function(){setTimeout(function(){try{location.reload()}catch(e){}},300)};try{Promise.resolve(Local.flushAll()).then(go,go)}catch(e){go()}}
var UpdStore={db:null,
  open:function(){var self=this;if(self.db)return Promise.resolve(self.db);return new Promise(function(res){
    try{var q=indexedDB.open('servicemappe-update',1);
      q.onupgradeneeded=function(){if(!q.result.objectStoreNames.contains('kv'))q.result.createObjectStore('kv')};
      q.onsuccess=function(){self.db=q.result;res(self.db)};q.onerror=function(){res(null)};q.onblocked=function(){res(null)};
    }catch(e){res(null)}})},
  get:function(k){return this.open().then(function(d){return new Promise(function(res){if(!d){res(null);return}
    try{var q=d.transaction('kv','readonly').objectStore('kv').get(k);q.onsuccess=function(){res(q.result||null)};q.onerror=function(){res(null)}}catch(e){res(null)}})})},
  set:function(k,v){return this.open().then(function(d){return new Promise(function(res){if(!d){res(false);return}
    try{var tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=function(){res(true)};tx.onerror=tx.onabort=function(){res(false)}}catch(e){res(false)}})})},
  del:function(k){return this.open().then(function(d){return new Promise(function(res){if(!d){res(false);return}
    try{var tx=d.transaction('kv','readwrite');tx.objectStore('kv').delete(k);tx.oncomplete=function(){res(true)};tx.onerror=tx.onabort=function(){res(false)}}catch(e){res(false)}})})}
};
