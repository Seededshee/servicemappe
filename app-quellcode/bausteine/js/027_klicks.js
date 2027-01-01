/* ---------- Klicks ---------- */
document.addEventListener('click',function(ev){
  if(ev.target.closest('[data-stop]')){ev.stopPropagation();return}
  var b=ev.target.closest('[data-act]');if(!b||b.disabled)return;
  var act=b.dataset.act,e=E(),a=S.view==='einsatz'?auftragOf(e):A(),x,i;
  if(act.indexOf('bil-')===0){bilClick(act,b);return}
  if(act.indexOf('eur-')===0){eurClick(act,b);return}
  switch(act){
    case 'sec-pdf':sicherheitsPdf();break;
    case 'my-standort':{prefSetStandort(b.dataset.v);S.standortHide=true;stay();toast(b.dataset.v?'Standort: '+b.dataset.v:'Standort nicht festgelegt');break}
    case 'standort-later':S.standortHide=true;stay();break;
    case 'aw-set':{var aw_1=awState();aw_1[b.dataset.k]=b.dataset.v;stay();break}
    case 'aw-nav':{var aw_2=awState(),aw_d=+b.dataset.d;if(aw_2.mode==='jahr')aw_2.y+=aw_d;else{aw_2.m+=aw_d;if(aw_2.m<0){aw_2.m=11;aw_2.y--}else if(aw_2.m>11){aw_2.m=0;aw_2.y++}}stay();break}
    case 'pers-nav':{var pm_1=persState(),pm_d=+b.dataset.d;pm_1.m+=pm_d;if(pm_1.m<0){pm_1.m=11;pm_1.y--}else if(pm_1.m>11){pm_1.m=0;pm_1.y++}stay();break}
    case 'off-set':{offState()[b.dataset.k]=b.dataset.v;stay();break}
    case 'open-vg':closeDialog();go('vorgang',{id:b.dataset.id});break;
    case 'vg-zurueck':go('home',{tab:'alle',aview:'pend'});break;
    case 'vg-all':navTo('alle',{aview:'pend'});break;
    case 'vflt':vgFilt()[b.dataset.f]=b.dataset.v;renderHomeBody();break;
    case 'vp-mir':{var vm=curVg();if(vm&&Auth.user){vgZuweisen(vm,Auth.user.id);stay();toast('Dir zugewiesen')}break}
    case 'vp-nr':{var vn0=curVg();if(vn0)vgNichtErreichtDialog(vn0);break}
    case 'vp-nr-go':{var vn=curVg();if(!vn)break;var zt;
      if(b.dataset.m==='custom'){var d1=($('#vpNrD')||{}).value,t1=($('#vpNrT')||{}).value;if(!d1){toast('Bitte ein Datum wählen.');break}if(new Date(d1+'T'+(t1||'23:59')+':00').getTime()<Date.now()){toast('Bitte einen Zeitpunkt in der Zukunft wählen.');break}zt={datum:d1,zeit:t1||''}}else zt=vgNrZeit(b.dataset.m);
      vn.versuche=(vn.versuche||0)+1;vn.letzterVersuch=Date.now();vn.faellig=zt;if(vn.status==='offen')vn.status='inarbeit';
      touch(vn,{now:true});vgLog(vn,'Nicht erreicht (Versuch '+vn.versuche+'). Neuer Rückruf: '+fmtDate(zt.datum)+(zt.zeit?', '+zt.zeit+' Uhr':''));
      vgIdxReset();closeDialog();stay();toast('Rückruf neu angesetzt: '+fmtDate(zt.datum)+(zt.zeit?', '+zt.zeit:''));break}
    case 'vp-st':{var vg1=curVg();if(!vg1)break;var ns1=b.dataset.v;if(vg1.status===ns1)break;vg1.status=ns1;
      if(ns1==='abgeschlossen'){vg1.erledigtAt=Date.now();vg1.erledigtVon=userName()}else{delete vg1.erledigtAt;delete vg1.erledigtVon}
      touch(vg1,{now:true});vgLog(vg1,'Status: '+vgStatusLabel(ns1));vgIdxReset();stay();toast('Status: '+vgStatusLabel(ns1));break}
    case 'vg-note':{var vg2=curVg(),nt2=$('#vgNotiz');if(!vg2||!nt2)break;var tx2=nt2.value.trim();if(!tx2){toast('Bitte eine Notiz eintragen.');break}
      newRec('vgnotiz',{vorgangId:vg2.id,t:tx2,von:userName(),am:Date.now()});touch(vg2,{meta:true,now:true});stay();toast('Notiz gespeichert');break}
    case 'vg-link':{var vg3=curVg();if(vg3)vgLinkDialog(vg3,b.dataset.m);break}
    case 'vg-link-pick':{var vg4=curVg(),a4=rec(b.dataset.id);if(!vg4||!a4)break;
      if(b.dataset.m==='bezug'){vg4.bezugId=vg4.bezugId===a4.id?null:a4.id;vgLog(vg4,vg4.bezugId?'Betroffener Auftrag: '+(a4.nr||'ohne Nr.'):'Betroffener Auftrag entfernt')}
      else{var fl4=(vg4.folgeIds||[]).slice(),ix4=fl4.indexOf(a4.id);if(ix4>=0)fl4.splice(ix4,1);else fl4.push(a4.id);vg4.folgeIds=fl4;vgLog(vg4,(ix4>=0?'Verknüpfung gelöst: Auftrag ':'Mit Auftrag verknüpft: ')+(a4.nr||'ohne Nr.'));if(ix4<0&&vg4.status==='offen')vg4.status='inarbeit'}
      touch(vg4,{now:true});vgIdxReset();vgLinkDialog(vg4,b.dataset.m);break}
    case 'vg-link-done':closeDialog();stay();break;
    case 'vg-unbezug':{var vg5=curVg();if(vg5){vg5.bezugId=null;touch(vg5,{now:true});vgLog(vg5,'Betroffener Auftrag entfernt');vgIdxReset();stay()}break}
    case 'vg-auftrag':{var vg6=curVg();if(!vg6)break;if(!kundeOf(vg6)){toast('Bitte zuerst einen Kunden zuordnen.');break}vgAuftragDialog(vg6);break}
    case 'vg-auftrag-go':{var vg7=curVg();if(vg7){closeDialog();vgAuftragErstellen(vg7,b.dataset.v)}break}
    case 'vg-new-a':{var an8=rec(b.dataset.id);if(!an8||!an8.kundeId)break;NF={kind:'vgx',kundeId:an8.kundeId,addTo:null,foto:null,vg:true,vgTyp:'reklamation',kanal:'telefon',bezug:an8.id};nfDetails();break}
    case 'vg-typ':nfKeep();NF.vgTyp=b.dataset.v;nfDetails();break;
    case 'vg-kanal':nfKeep();NF.kanal=b.dataset.v;nfDetails();break;
    case 'vg-rkat':NF.rkat=b.dataset.v;$$('[data-act="vg-rkat"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});break;
    case 'vg-bezug':NF.bezug=b.dataset.id||null;$$('[data-act="vg-bezug"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});break;
    case 'vg-create':vgCreate();break;
    case 'vg-menu':{var vg9=curVg();if(!vg9)break;var mayDel=isAdmin()||(Auth.user&&vg9.createdBy===Auth.user.id);
      openDialog('<h2>Eintrag</h2><div class="actions">'+(mayDel?'<button class="btn danger" data-act="vg-del">'+I.trash+'Eintrag löschen</button>':'<span class="hint">Löschen können der Admin und die Person, die den Eintrag angelegt hat.</span>')+'</div><div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>');break}
    case 'vg-del':{var vg10=curVg();if(!vg10)break;closeDialog();
      confirmDialog('Eintrag löschen?','Der Eintrag mit allen Notizen wird auf allen Geräten entfernt. Verknüpfte Aufträge bleiben bestehen.','Löschen',function(){recs('vgnotiz').filter(function(n){return n.vorgangId===vg10.id}).forEach(delRec);delRec(vg10);vgIdxReset();go('home',{tab:'alle',aview:'pend'});toast('Eintrag gelöscht')},true);break}
    case 'newsletter':{var nlOn=!!b.checked,nlK=null;
      if(b.dataset.pfx==='nk'){NF.nk=NF.nk||{};nlK=NF.nk;nlK.newsletter=nlOn;nlK.newsletterAt=nlOn?Date.now():null;nlK.newsletterVon=nlOn?userName():''}
      else{nlK=curKunde();if(nlK){nlK.newsletter=nlOn;nlK.newsletterAt=nlOn?Date.now():null;nlK.newsletterVon=nlOn?userName():'';touch(nlK)}}
      var nlH=b.closest('.nlrow'),nlF=nlH&&nlH.querySelector('.fhint');if(nlF&&nlK)nlF.innerHTML=newsletterHint(nlK);break}
    case 'vp-vs':{var vv=rec(b.dataset.id);if(vv)vgVerschiebenDialog(vv);break}
    case 'vp-vs-go':{var vs=rec(b.dataset.id);if(!vs)break;var zt2;
      if(b.dataset.m==='custom'){var d2=($('#vpVsD')||{}).value,t2=($('#vpVsT')||{}).value;if(!d2){toast('Bitte ein Datum wählen.');break}if(new Date(d2+'T'+(t2||'23:59')+':00').getTime()<Date.now()){toast('Bitte einen Zeitpunkt in der Zukunft wählen.');break}zt2={datum:d2,zeit:t2||''}}else zt2=vgNrZeit(b.dataset.m);
      vs.faellig=zt2;touch(vs,{now:true});vgLog(vs,'Rückruf verschoben auf '+fmtDate(zt2.datum)+(zt2.zeit?', '+zt2.zeit+' Uhr':''));
      vgIdxReset();closeDialog();vgBarRender();stay();toast('Verschoben auf '+fmtDate(zt2.datum)+(zt2.zeit?', '+zt2.zeit+' Uhr':''));break}
    case 'vp-bar-x':{var vx=rec(b.dataset.id);if(vx){S.vgHide=S.vgHide||{};S.vgHide[vx.id]=vgErinnerTs(vx)}vgBarRender();break}
    case 'kimp':kImportDialog();break;
    case 'adm-blk':{var oo=admOffenState(),obk=b.dataset.b;oo[obk]=!oo[obk];stay();break}
    case 'kv-auftrag':{var kva=rec(b.dataset.id);if(kva){if(kva.rechnung)ensureRechnung(kva);go('auftrag',{id:kva.id,asec:kva.rechnung?'rech':'kv'})}break}
    case 'vertrag-neu':{var vkE=$('#vfKunde'),vbE=$('#vfBez'),vdE=$('#vfNaechste'),vk=vkE?vkE.value:'',vb=vbE?vbE.value.trim():'',vd=vdE?vdE.value:'';if(!vk||!rec(vk)){toast('Bitte zuerst einen Kunden wählen');break}if(!vb){toast('Bitte eine Bezeichnung eingeben');break}if(!/^\d{4}-\d{2}-\d{2}$/.test(vd)){toast('Bitte das Datum der nächsten Wartung eingeben');break}var viE=$('#vfIntervall'),vgE=$('#vfGeraet'),vnE=$('#vfNotiz'),veE=$('#vfErinnern'),vi=(+(viE?viE.value:12)||12),ve=veE?+veE.value:30;var nv=newRec('vertrag',{kundeId:vk,bezeichnung:vb,geraet:vgE?vgE.value.trim():'',intervall:vi,naechste:vd,erinnerTage:(ve>=0?ve:30),notiz:vnE?vnE.value.trim():'',aktiv:true,verlauf:[]});Store.cases.set(nv.id,nv);touch(nv,{now:true});toast('Wartungsvertrag angelegt');stay();break}
    case 'vertrag-erledigt':{var ve2=rec(b.dataset.id);if(ve2){vertragErledigt(ve2,todayISO());touch(ve2,{now:true});toast('Wartung erledigt · nächste am '+fmtDate(ve2.naechste))}stay();break}
    case 'vertrag-ende':{var vx=rec(b.dataset.id);if(vx){vx.aktiv=false;touch(vx,{now:true})}stay();break}
    case 'vertrag-wieder':{var vy=rec(b.dataset.id);if(vy){vy.aktiv=true;touch(vy,{now:true})}stay();break}
    case 'vertrag-termin':{var vtv=rec(($('#vtVertrag')||{}).value||''),vtu=rec(($('#vtMitarbeiter')||{}).value||''),vtd=($('#vtDatum')||{}).value||'',vtz=($('#vtZeit')||{}).value||'08:00';var offenT=!!($('#vtOffen')&&$('#vtOffen').checked);if(!vtv||vtv.kind!=='vertrag'){toast('Bitte einen aktiven Vertrag wählen');break}if(!vtu||vtu.kind!=='benutzer'){toast('Bitte einen Mitarbeiter wählen');break}if(!offenT&&!/^\d{4}-\d{2}-\d{2}$/.test(vtd)){toast('Bitte ein Datum für den Vorschlag wählen');break}if(!offenT&&vorschlagKonflikt(vtu.id,vtd,vtz)){toast('Konflikt: Der Mitarbeitende hat zu dieser Zeit schon einen Termin oder Vorschlag. Eintrag nicht angelegt.');break}
      var vtJa=b.dataset.ja==='1';delete b.dataset.ja;var vtSchon=vtJa?'':vertragTerminText(vtv);if(vtSchon){(function(bb){confirmDialog('Wartung schon geplant',esc('Für diesen Vertrag ist schon eine Wartung geplant.')+'<br><span>'+esc(vtSchon)+'</span><br>'+esc('Trotzdem noch eine anlegen?'),'Trotzdem erstellen',function(){bb.dataset.ja='1';bb.click()})})(b);break}       var na=newRec('auftrag',{nr:'',kundeId:vtv.kundeId,art:'reparatur',status:'offen',docs:[],anfrage:{text:'Wartung: '+(vtv.bezeichnung||'Vertrag')+(vtv.geraet?' · '+vtv.geraet:'')},vertragId:vtv.id});
      var ne=neuerEinsatz(na,'SR',offenT?null:{datum:vtd,zeit:vtz},'geplant');ne.termin=null;ne.zugewiesen=vtu.id;ne.zugewiesenVon=userName();ne.zugewiesenAt=Date.now();ne.vorschlag=offenT?null:{datum:vtd,zeit:vtz,von:userName(),am:Date.now()};ne.f=ne.f||{};ne.f[SCHEMA.SR.staffKey]=vtu.name||'';
      vtv.auftragId=na.id;vtv.terminAm=offenT?'':vtd;vtv.terminFuer=vtu.id;touch(na,{meta:true});touch(ne,{keepStatus:true});touch(vtv,{now:true});
      if(!offenT)terminEreignis(ne,'vorgeschlagen',vtd,vtz,'');toast(offenT?'Der Mitarbeiter legt den Termin selbst fest':'Vorschlag an '+(vtu.name||'Mitarbeiter')+' angelegt');stay();break}
    case 'vorschlag-annehmen':{var va=rec(b.dataset.id);if(va&&va.vorschlag&&va.vorschlag.datum)terminWaehlen(va,va.vorschlag.datum,va.vorschlag.zeit||'08:00','vorschlag');else toast('Kein Vorschlag vorhanden');break}
    case 'termin-waehlen':{var tw=rec(b.dataset.id);if(tw)terminWaehlenDialog(tw,b.dataset.mod||'selbst');break}
    case 'termin-eintragen':{var te=rec(b.dataset.id),tbD2=$('#tbDatum'),tbZ2=$('#tbZeit');if(!te)break;var dd2=tbD2?tbD2.value:'',zz2=tbZ2?tbZ2.value:'';if(!/^\d{4}-\d{2}-\d{2}$/.test(dd2)){toast('Bitte ein Datum wählen');break}if(!zz2){toast('Bitte eine Uhrzeit wählen');break}closeDialog();terminWaehlen(te,dd2,zz2,b.dataset.mod||'selbst');break}
    case 'termin-loeschen':{var tl2=rec(b.dataset.id);if(tl2)terminLoeschen(tl2);break}
    case 'loesch-vorbereiten':{loeschVorbereiten();break}
    case 'loesch-ausfuehren':{var woE=$('#loeschWort');if(!woE||woE.value.trim().toUpperCase()!=='LÖSCHEN'){toast('Bitte LÖSCHEN eingeben');break}closeDialog();loeschAusfuehren().catch(function(err){toast('Fehler beim Löschen: '+(err&&err.message||err))});break}
    case 'abg-export':{var amK=$('#abgMit'),uidK=amK?amK.value:'';if(!uidK){toast('Bitte einen Mitarbeitenden wählen');break}if(!QRS||!QRS.sendFile){toast('Abgleich nicht verfügbar');break}QRS.sendFile('mitarbeiter:'+uidK,{filter:exportFilterMitarbeiter(uidK)});break}
    case 'ausk-export':{var akk=$('#auskKunde'),akid=akk?akk.value:'',apk=auskunftPaket(akid);if(!apk){toast('Bitte einen Kunden wählen');break}
      
      saveFile(fnJoin('AUS',(apk.kunde&&apk.kunde.kundenNr)||fnShort(kShort(apk.kunde),14)||'Kunde',fnD())+'.json',JSON.stringify(apk,null,2),'application/json');
      audit('Kundenauskunft erstellt: '+kShort(apk.kunde));toast('Auskunft gespeichert');break}
    case 'zahl-file':{var zf=$('#zahlFile');if(zf)zf.click();break}
    case 'zahl-apply':{if(isAdmin()&&ZAHL&&ZAHL.res){var zr=zahlAnwenden(ZAHL.res);ZAHL.res=zahlAbgleich(ZAHL.eintraege,zahlRechnungen());toast(zr.n?zr.n+(zr.n===1?' Rechnung':' Rechnungen')+' als bezahlt markiert':'Nichts zu übernehmen');stay()}break}
    case 'zahl-clear':{ZAHL=null;stay();break}
    case 'kimp-file':$('#kImpFile').click();break;
    case 'kimp-go':kImportGo();break;
    case 'kimp-vgo':kImportGo();break;
    case 'steuer-meth':{var sm=settings();sm.steuerMethode=b.dataset.v;saveSettings(sm);var sc=$('#steuerCard');if(sc)sc.outerHTML=steuerHTML();break}
    case 'steuer-export':steuerExport();break;
    case 'steuer-jahr-export':steuerJahrExport();break;
    case 'steuer-op':steuerOffenePosten();break;
    case 'sp-new':speseDialog(null,b.dataset.m);break;
    case 'sp-edit':speseDialog(rec(b.dataset.id));break;
    case 'sp-save':speseSave();break;
    case 'sp-del':{var sd=rec(b.dataset.id);closeDialog();if(sd&&spZu(sd.monat)){toast(SP_ZU_TEXT);break}if(sd)confirmDialog('Spese löschen?','Dieser Posten wird mit seinen Fotos gelöscht.','Löschen',function(){delRec(sd);if(S.tab==='spesen')render();toast('Gelöscht')},true);break}
    case 'sp-foto':spFotoAdd(b.dataset.cam==='1');break;
    case 'sp-foto-del':{if(SPE){SPE.fotos.splice(+b.dataset.i,1);var box=$('#spFotos');if(box)box.innerHTML=spFotosHTML()}break}
    case 'sp-pdf':spesenPdf(b.dataset.u,b.dataset.m);break;
    case 'ze-punch':zePunch(b.dataset.p,b.dataset.d);if(S.tab==='zeit')render();else refreshView();break;
    case 'ze-edit':zeEditDialog(b.dataset.d,b.dataset.u);break;
    case 'ze-add':zeAddDayDialog(b.dataset.u,b.dataset.m);break;
    case 'ze-o':{if(ZED){ZED.o=b.dataset.v;$$('[data-act="ze-o"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});zeCalc()}break}
    case 'ze-add-go':{var dt=$('#zeAddDate').value;closeDialog();if(dt){if(!zeEditable(dt)&&!isAdmin()){toast(isLehrling()?'Dieser Tag ist eingefroren (älter als 2 Wochen).':'Eingefroren. Nur der Admin kann das ändern.');break}zeEditDialog(dt,b.dataset.u||undefined)}break}
    case 'ze-pause-add':if(ZED){ZED.pausen.push({von:'',bis:''});var pb=$('#zePausen');if(pb)pb.innerHTML=zePausenEditHTML();zeCalc()}break;
    case 'ze-pause-del':if(ZED){ZED.pausen.splice(+b.dataset.i,1);var pb2=$('#zePausen');if(pb2)pb2.innerHTML=zePausenEditHTML();zeCalc()}break;
    case 'ze-day-save':zeDaySave();break;
    case 'ze-day-del':{if(ZED){if(!zeEditable(ZED.iso)&&!isAdmin()){toast('Eingefroren.');break}var ym0=ZED.iso.slice(0,7),zr=zeRec(ZED.uid,ym0);var zkT=(zr&&zr.days)?zkLeeren(zr,ZED.iso):''}if(zkT==='UHR')break;closeDialog();if(S.tab==='zeit')render();if((zkT||'x')!==' ')toast(zkT||'Tag geleert');break}
    case 'ze-pdf':zeitPdf(b.dataset.u,b.dataset.m);break;
    case 'ze-vormonat':zeVormonatDialog(b.dataset.u,b.dataset.m);break;
    case 'ze-vormonat-save':zeVormonatSave(b.dataset.u,b.dataset.m);break;
    case 'ft-open':feiertageDialog();break;
    case 'ft-add':feiertageAdd();break;
    case 'ft-del':feiertageDel(b.dataset.d);break;
    case 'ft-fill':feiertageFill(+b.dataset.y);break;
    case 'ze-arbeitstag':{if(!isAdmin()){toast('Das Wochenmuster legt der Admin fest.');break}var su=b.dataset.u,ur=rec(su);if(!ur||ur.role!=='lehrling')break;
      var sv=+b.dataset.v,base=(Array.isArray(ur.arbeitstage)&&ur.arbeitstage.length)?ur.arbeitstage.slice():zeTage().slice(),ia=base.indexOf(sv);if(ia>=0)base.splice(ia,1);else base.push(sv);base.sort();ur.arbeitstage=base;
      touch(ur,{now:true});if(S.tab==='zeit')render();break}
    case 'ze-schultag':{if(!isAdmin())break;var su=b.dataset.u,ur=rec(su);if(!ur||ur.role!=='lehrling')break;var sv=+b.dataset.v,pi=+b.dataset.i,ps=zeSchulPerioden(su);if(!ps.length)ps=[{from:todayISO(),days:[]}];
      var pr=ps[pi]||ps[ps.length-1],dd=(pr.days||[]).slice(),di=dd.indexOf(sv);if(di>=0)dd.splice(di,1);else dd.push(sv);dd.sort();pr.days=dd;ur.schultage=ps;touch(ur,{now:true});if(S.tab==='zeit')render();break}
    case 'ze-schul-from':{if(!isAdmin())break;var su=b.dataset.u,ur=rec(su);if(!ur)break;var ps=zeSchulPerioden(su),pr=ps[+b.dataset.i];if(pr&&b.value){pr.from=b.value;ur.schultage=ps.sort(function(a,c){return a.from<c.from?-1:1});touch(ur,{now:true});if(S.tab==='zeit')render()}break}
    case 'ze-schul-add':{if(!isAdmin())break;var su=b.dataset.u,ur=rec(su);if(!ur)break;var ps=zeSchulPerioden(su),cur=ps.length?ps[ps.length-1].days.slice():[];ps.push({from:todayISO(),days:cur});ur.schultage=ps;touch(ur,{now:true});if(S.tab==='zeit')render();break}
    case 'ze-schul-del':{if(!isAdmin())break;var su=b.dataset.u,ur=rec(su);if(!ur)break;var ps=zeSchulPerioden(su);ps.splice(+b.dataset.i,1);ur.schultage=ps;touch(ur,{now:true});if(S.tab==='zeit')render();break}
    case 'ze-tag':{if(!isAdmin())break;var tg=+b.dataset.v,arr=zeTage().slice(),ix=arr.indexOf(tg);if(ix>=0)arr.splice(ix,1);else arr.push(tg);arr.sort();var ss=settings();ss.zeitTage=arr;saveSettings(ss);if(S.tab==='admin'||S.tab==='einst')render();break}
    case 'wd-renew':wdRenew();break;
    case 'wd-window':wdWindowDialog();break;
    case 'wd-window-set':wdWindowSet(+b.dataset.v);break;
    case 'primary-set':primaryCodeDialog(1);break;
    case 'primary-set-2':primaryCodeDialog(2);break;
    case 'p1-go':primaryCodeGo(+b.dataset.n||1);break;
    case 'st-go':primaryStartGo(+b.dataset.n||1);break;
    case 'app-upd':appUpdOpen();break;
    case 'exb-now':if(isAdmin())exbRun(false);break;
    case 'exb-again':exbAgain();break;
    case 'au-mode':AU.mode=(b.dataset.m==='browser'&&bootCan())?'browser':'manual';auPaint();break;
    case 'au-pin-save':auPinSave();break;
    case 'au-pin-reset':AU.pinReset=true;auPinPaint();break;
    case 'upin-set':upinDialog();break;
    case 'upin-save':upinSaveDlg();break;
    case 'boot-remove':bootRemoveAsk();break;
    case 'boot-retry':bootRetry();break;
    case 'au-orig':auPickOrig();break;
    case 'au-conn':auConnect(true);break;
    case 'au-go':auGo();break;
    case 'au-save':auSaveFallback();break;
    case 'au-bak-now':auBakNow();break;
    case 'au-reload':auReload();break;
    case 'vg-open':case 'vgl-st':case 'vgl-pdf':case 'vg-st':case 'vg-lager':case 'vg-liste':case 'vg-etik':vgAct(act,b);break;
    case 'anfe-basis':anfEBasis(b.dataset.v);break;
    case 'anf-adm':case 'anf-std':case 'anf-rest':anfAdmAct(act,b);break;
    case 'tg-neu':case 'tg-save':case 'tg-keep':case 'tg-back':case 'tg-undo':case 'tg-open':tgAct(act,b);break;
    case 'vk-anonym':vkCreate(vkAnonKunde().id);break;
    case 'vk-za':case 'vk-rab':case 'vk-add':case 'vk-rowdel':case 'vk-pay':case 'vk-paydel':case 'vk-beldel':case 'vk-belview':case 'vk-liefer':case 'vk-brief':vkAct(act,b);break;
    case 'ma-tag':maTag(b.dataset.u,+b.dataset.v);break;
    case 'et-best':etBest(b.dataset.id,+b.dataset.d);break;
    case 'ze-goto':ZE_VIEW.user=b.dataset.u;ZE_VIEW.ym=curMonat();switchTab('zeit');break;
    case 'anf-imp':anfImport();break;
    case 'anf-del':anfDel(+b.dataset.i);break;
    case 'anf-clear':anfClear();break;
    case 'kv-anf-pausch':kvAnfPausch();break;
    case 'upd-guide':appUpdOpen();break;
    case 'adm-tile':{var _t=b.dataset.t||null;if(_t){S.admSub=_t;histPush('adm')}else if(S.admSub&&HIST.on&&history.state&&history.state.app==='adm'){history.back();break}else S.admSub=null;render();scrollTopAll();break}
    case 'adm-prot-clear':S.admProtDate='';S.admProtQ='';render();break;
    case 'backup-now':closeDialog();exportJson();break;
    case 'sync-info':{var _w=b.dataset.w;
      if(_w==='sicherung')openDialog('<h2>Backup — wann brauche ich das?</h2><p>'+uiSatz('Ein Backup (Backup_….json) ist die *ganze* Datenbank als *eine* verschlüsselte Datei.')+'</p><ul class="howto"><li><b>Backup:</b> ab und zu exportieren und getrennt vom Gerät aufbewahren. Geht ein Gerät verloren, sind die Daten so nicht verloren.</li><li><b>Neues/leeres Gerät aufsetzen:</b> „Backup einpflegen" holt den kompletten Stand auf ein Gerät.</li><li>'+uiSatz('Für den *Alltag* genügt der Abgleich oben (nur Änderungen). Das Backup ist das zusätzliche Sicherheitsnetz.')+'</li></ul><div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>',{wide:true});
      else openDialog('<h2>Abgleich — wann brauche ich das?</h2><p>'+uiSatz('Beim Abgleich schicken sich zwei Geräte gegenseitig nur die *Änderungen* seit dem letzten Mal (neue und geänderte Aufträge, Kunden, Zeiten …).')+'</p><ul class="howto"><li>'+uiSatz('So bleiben deine Geräte auf *demselben Stand*.')+'</li><li>'+uiSatz('Am einfachsten über *„Datei senden / Datei laden"* (Quick Share) — funktioniert auch ohne Kamera.')+'</li><li>Ein Gerät sendet, das andere nimmt an, danach in die andere Richtung.</li><li>'+uiSatz('*Regelmässig* machen (alle paar Tage, mindestens alle zwei bis drei Wochen pro Gerät).')+'</li></ul><div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>',{wide:true});
      break}
    case 'gate-ok':gateOk();break;
    case 'devcount-set':{var _dn=+b.dataset.n;if(_dn===1||_dn===2){lsSet('servicemappe.maxAdminDevices',String(_dn));toast('Admin-Geräte: '+_dn)}closeDialog();break}
    case 'odev-set':{(async function(){var _on=+b.dataset.n;if((_on===1||_on===2)&&Auth.unlocked&&isAdmin()){primarySet(_on);if(_on===2)lsSet('servicemappe.maxAdminDevices','2');try{localStorage.removeItem('servicemappe.pseudoP1')}catch(e){}try{await WD.issue()}catch(e){}try{Throttle.ok()}catch(e){}toast('Gerät '+_on+' festgelegt')}closeDialog()})();break}
    case 'gate-request':gateRequest();break;
    case 'rk-save':rkSave(b.dataset.first);break;
    case 'gh-open':ghDialog();break;
    case 'gh-go':ghGo();break;
    case 'rk-change':rkDialog(false);break;
    case 'dlg-close':closeDialog();break;
    case 'info-open':infoPdfOpen();break;
    case 'info-upload':closeDialog();infoPdfUpload();break;
    case 'info-slot-up':{var _sl=INFO_SLOTS.filter(function(z){return z.id===b.dataset.slot})[0];closeDialog();infoPdfUpload(_sl||null);break}
    case 'info-show':closeDialog();var _ii=infoPdfItems().filter(function(z){return z.id===b.dataset.id})[0];if(_ii)infoPdfView(_ii);break;
    case 'info-del':infoPdfDel(b.dataset.id);break;
    case 'alarm-show':Alarm.dialog();break;
    case 'alarm-clear':if(isAdmin()){audit('Sicherheitswarnung als geprüft entfernt');Alarm.clear();closeDialog();stay()}break;
    case 'dev-rename':openDialog('<h2>Dieses Gerät</h2><p>Name und Nummer erscheinen beim Abgleich auf den anderen Geräten und im Protokoll. Vergib jedem Gerät eine eigene Nummer ab 3. Gerät 1 und 2 verlangen den Geräteschlüssel (Admin). Eine Nummer ab 3 verfällt, wenn '+DEVNUM_TAGE+' Tage kein Abgleich stattfand.</p><div class="grid"><label class="fld"><span class="lab">Geräte-Nr.</span><input id="devNumIn" type="number" min="1" inputmode="numeric" value="'+(Dev.num()||nextFreeDevNum())+'" placeholder="z. B. '+nextFreeDevNum()+'"><span class="fhint">Nächste freie Nummer: '+nextFreeDevNum()+'</span></label><label class="fld"><span class="lab">Name</span><input id="devNameIn" value="'+esc(Dev.name())+'" placeholder="z. B. Handy Anna"></label></div>'+(isAdmin()?'<p class="hint" style="margin:14px 0 0">Meldet der Abgleich „Diese Datei wurde auf diesem Gerät erstellt“, obwohl sie vom anderen Gerät kommt, haben beide dieselbe Gerätekennung. <button class="linkbtn inline" data-act="dev-newid">Neue Gerätekennung vergeben</button></p>':'')+'<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="dev-name-save">Speichern</button></div>',{center:true});break;
    case 'dev-newid':confirmDialog('Neue Gerätekennung?','Dieses Gerät bekommt eine eigene, neue Kennung. War es als Hauptgerät (Gerät 1) festgelegt, muss es danach unter Admin → Abgleich & Geräte neu festgelegt werden.','Neue Kennung',function(){Dev.renew();audit('Neue Gerätekennung vergeben: '+Dev.name());toast('Neue Gerätekennung vergeben');refreshView()});break;
    case 'dev-name-save':case 'dev-name-sync':{var dni=$('#devNameIn');if(dni&&dni.value.trim())Dev.setName(dni.value);var dnu=$('#devNumIn');
      var _fin=function(msg){closeDialog();if(act==='dev-name-sync')openSyncDialog();else{stay();toast(msg||'Gespeichert')}};
      if(!dnu){_fin();break}
      var _nn=parseInt(dnu.value,10)||0,_cur=Dev.num();
      if(_nn===_cur||(!_nn&&!_cur)){_fin();break}
      if(_nn===1||_nn===2){
        /* 1 und 2 sind gesperrt: gleicher Weg wie unter Admin → Abgleich & Geräte (Geräteschlüssel, inkl. Scheincode) */
        if(!(Auth.unlocked&&isAdmin())){closeDialog();toast('Gerät 1 und 2 können nur als Admin festgelegt werden.');break}
        closeDialog();primaryCodeDialog(_nn);break}
      if(_cur===1||_cur===2){
        confirmDialog('Gerät '+_cur+' abgeben?','Dieses Gerät ist aktuell Gerät '+_cur+(_cur===1?' (Hauptgerät)':'')+'. Mit der neuen Nummer '+(_nn||'(keine)')+' verliert es diese Rolle und bekommt eine neue Gerätekennung. Danach bitte ein anderes Gerät als Gerät 1 festlegen und abgleichen.','Rolle abgeben',function(){
          primaryClear(_cur);Dev.renew();Dev.setNum(_nn);try{audit('Gerätenummer geändert: Gerät '+_cur+' → '+(_nn||'ohne')+' (neue Gerätekennung)')}catch(e){}closeDialog();if(S.tab==='admin')render();toast('Gespeichert')});
        break}
      var _dup=usedDevNums()[_nn];
      if(_nn&&_dup){confirmDialog('Nummer schon vergeben','Gerät '+_nn+' ist bereits vergeben an „'+_dup+'“. Bitte eine andere Nummer wählen (frei: '+nextFreeDevNum()+'). Trotzdem verwenden?','Trotzdem verwenden',function(){Dev.setNum(_nn);_fin()});break}
      Dev.setNum(_nn);_fin();break}
    case 'lg-pick':{var lgn=$('#lgName');if(lgn)lgn.value=b.dataset.v;$$('[data-act="lg-pick"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});var lp=$('#pw');if(lp)lp.focus();break}
    case 'invite-scan':inviteScan();break;
    case 'invite-file':inviteFromFile();break;
    case 'invite-save-file':inviteSaveFile();break;
    case 'invite-cancel':LOCK.invite=null;renderLock();break;
    case 'lehrling-login':LOCK.lehrling=b.dataset.id;renderLock();break;
    case 'lehrling-back':LOCK.lehrling=null;renderLock();break;
    case 'invite':inviteDialog();break;
    case 'recover-go':recoverGo();break;
    case 'rc-new':recoveryNew();break;
    case 'profil':closeDialog();navTo('einst');break;
    case 'aview':S.aview=b.dataset.v;S.delMode=false;renderHomeBody();break;
    case 'open-eu':closeDialog();go('eu',{id:b.dataset.id});break;
    case 'eu-new-from':{var ef=rec(b.dataset.id);if(!ef){toast('Eintrag gelöscht');stay();break}var eh=euNew(ef.kundeId,auftragArt(ef),ef);S.stack=[];S.view='home';S.tab='alle';S.aview='eu';go('eu',{id:eh.id});toast('Erste Übersicht erstellt, Befund und Positionen übernommen');break}
    case 'eu-new-k':{var ek=euNew(b.dataset.id,'reparatur');go('eu',{id:ek.id});break}
    case 'eu-convert':euConvert(A(),b.dataset.kv==='1');break;
    case 'eu-menu':openDialog('<h2>Erste Übersicht</h2><div class="menu"><button class="danger" data-act="eu-del">'+I.trash+'<div>Erste Übersicht löschen<span>Auf allen Geräten</span></div></button></div><div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>');break;
    case 'eu-del':confirmDialog('Erste Übersicht löschen?','Sie wird mit ihren PDFs auf allen Geräten gelöscht.','Löschen',function(){delRec(A());home();toast('Gelöscht')},true);break;
    case 'h-lang':{var hl=rec(b.dataset.id);if(hl){hl.lang=b.dataset.v||null;touch(hl,{meta:true});stay()}break}
    case 'mail-lang':{var ml=kvHost()&&b.dataset.kind!=='rechnung'?kvHost():a;if(ml){if(b.dataset.v==='auto')delete ml.lang;else ml.lang=b.dataset.v;touch(ml,{meta:true});docMailDialog(ml,b.dataset.kind)}break}
    case 'kv-anfahrt':kvAnfahrtDialog();break;
    case 'kv-anfahrt-ok':kvAnfahrtOk();break;
    case 'kv-anfahrt-del':{var ah=kvHost(),ap=kvAnfahrtPos(ah);if(ap){kvPos(ah).splice(kvPos(ah).indexOf(ap),1);touch(ah)}closeDialog();stay();break}
    case 'vl-save':{var vt=b.dataset.t==='befund'?$('[data-kvk="befund"]'):$('#'+b.dataset.t),vv=vt?vt.value.trim():'';if(!vv){toast('Zuerst Text eingeben');break}var vlist=vorlagen(b.dataset.typ);if(vlist.indexOf(vv)<0){vlist.push(vv);vorlagenSave(b.dataset.typ,vlist)}toast('Als Vorlage gespeichert');break}
    case 'vorlagen-open':vorlagenRubrikenDialog();break;
     case 'eu-zurueck':go('home',{tab:'alle'});break;
     case 'vl-manage':if(VLPICK)vlpickClose(true);vorlagenDialog(b.dataset.typ);break;
    case 'vl-del':{var vd=vorlagen(b.dataset.typ);vd.splice(+b.dataset.i,1);vorlagenSave(b.dataset.typ,vd);vorlagenDialog(b.dataset.typ);break}
    case 'vl-add':{var vn=$('#vlNew').value.trim(),vmx=VL_MAX[b.dataset.typ];if(vmx&&vn.length>vmx)vn=vn.slice(0,vmx).trim();if(vn){var va=vorlagen(b.dataset.typ);if(va.indexOf(vn)<0){va.push(vn);vorlagenSave(b.dataset.typ,va)}}vorlagenDialog(b.dataset.typ);break}
    case 'vl-reset':vorlagenSave(b.dataset.typ,VORLAGEN_DEF[b.dataset.typ].slice());vorlagenDialog(b.dataset.typ);break;
    case 'fg-ok':fgEntscheid(rec(b.dataset.id),true);break;
    case 'fg-no':{var fa=rec(b.dataset.id);openDialog('<h2>Abschluss ablehnen</h2><p>Der Auftrag wird wieder geöffnet. Die Begründung sieht der Benutzer im Auftrag.</p><div class="fld"><label class="lab" for="fgGrund">Begründung</label><textarea id="fgGrund" rows="3"></textarea></div><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" id="fgGo">Ablehnen</button></div>',{center:true});
      $('#fgGo').addEventListener('click',function(){var g=$('#fgGrund').value.trim();closeDialog();fgEntscheid(fa,false,g)});break}
    case 'ka-ok':kAendOk(rec(b.dataset.id),true);break;
    case 'ka-no':kAendOk(rec(b.dataset.id),false);break;
    case 'arch-open':archivDialog();break;
    case 'arch-view':{var av=rec(b.dataset.id);closeDialog();if(av)auftragEinsehen(av);break}
    case 'arch-back':{var ab=rec(b.dataset.id);if(ab){archivieren([ab],false);archivDialog();stay()}break}
    case 'arch-del':{var ad=rec(b.dataset.id);closeDialog();if(ad)loeschenMitPasswort([ad]).then(function(){stay()});break}
    case 'arch-paid':{var ap2=recs('auftrag').filter(function(x){return !x.archiviert&&x.status==='abgeschlossen'&&reBezahlt(x.rechnung)&&!fgOffen(x)});archivieren(ap2,true);stay();toast(ap2.length+' Aufträge archiviert');break}
    case 'a-archiv':if(!pDelete()){lehrlingStop('Archivieren');break}closeDialog();archivieren([a],true);home();toast('Auftrag archiviert');break;
    case 'a-unarchiv':closeDialog();archivieren([a],false);stay();toast('Aus dem Archiv geholt');break;
    case 'u-new':userDialog(null);break;
    case 'u-edit':userDialog(rec(b.dataset.id));break;
    case 'nu-sperre':b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));break;
    case 'nu-role':{var rf=$('#nuRole');if(rf)rf.value=b.dataset.v;$$('[data-act="nu-role"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});break}
    case 'nu-save':userSave(b.dataset.id||null);break;
    case 'u-reset':userResetDialog(rec(b.dataset.id));break;
    case 'u-reset-ok':userResetOk(b.dataset.id);break;
    case 'u-ok':userOkHere(b.dataset.id);break;
    case 'u-del':{var ud=rec(b.dataset.id);if(!ud||ud.role==='admin')break;confirmDialog('Benutzer entfernen?','„'+esc(ud.name)+'“ kann sich danach auf keinem Gerät mehr anmelden (gilt nach dem Abgleich). Aufträge und Dokumente bleiben erhalten.','Entfernen',function(){adminDel(ud).then(function(){usersToMeta();audit('Benutzer entfernt: '+ud.name);admUserListRender();toast('Entfernt')})},true);break}
    case 'k-del':{var kd0=rec(b.dataset.id);if(!kd0||!isAdmin())break;var kn0=recs('auftrag').filter(function(x){return x.kundeId===kd0.id}).length;if(kn0){toast('An diesem Kunden hängen noch '+kn0+' Aufträge. Zuerst zusammenführen oder die Aufträge löschen.');break}
      var kv0=recs('vorgang').filter(function(x){return x.kundeId===kd0.id}).length;if(kv0){toast('An diesem Kunden hängen noch '+kv0+' Rückrufe, Support-Fälle oder Reklamationen. Zuerst zusammenführen oder die Einträge löschen.');break}
      confirmDialog('Kunden entfernen?','„'+esc(kName(kd0))+'“ wird auf allen Geräten entfernt.','Entfernen',function(){adminDel(kd0).then(function(){audit('Kunde entfernt: '+kShort(kd0));home();toast('Kunde entfernt')})},true);break}
    case 'mail-new':if(!pMail()){lehrlingStop('E-Mail schreiben');break}closeDialog();mailCompose({to:b.dataset.to,from:b.dataset.from,kundeId:b.dataset.k,ktId:b.dataset.kt,subject:b.dataset.subj});break;
    case 'mc-send':mcSend();break;
    case 'mc-share':mcShare();break;
    case 'mo-view':{var mo=rec(b.dataset.id);if(mo)mailOutView(mo);break}
    case 'kt-new':kontaktDialog(null);break;
    case 'kt-edit':kontaktDialog(rec(b.dataset.id));break;
    case 'kt-save':kontaktSave(b.dataset.id||null);break;
    case 'kt-del':{var kt0=rec(b.dataset.id);closeDialog();if(kt0)confirmDialog('Kontakt löschen?','„'+esc(kt0.firma||kt0.name)+'“ wird auf allen Geräten gelöscht.','Löschen',function(){delRec(kt0);stay()},true);break}
    case 'mb-url':{var mk=b.dataset.k,mr=meRec();openDialog('<h2>Webmail-Adresse</h2><p>Die Webadresse des Postfachs, z. B. https://mail.example.ch</p><div class="fld"><label class="lab" for="mbUrl">Adresse</label><input id="mbUrl" type="url" inputmode="url" autocapitalize="off" value="'+esc((mr&&mr[mk])||'')+'"></div><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" id="mbOk">Speichern</button></div>',{center:true});
      $('#mbOk').addEventListener('click',function(){var u=$('#mbUrl').value.trim();if(u&&!/^https:\/\//i.test(u)){toast('Bitte mit https:// beginnen');return}if(mr){mr[mk]=u;touch(mr,{now:true})}closeDialog();stay()});break}
    case 'back':closeDialog();back();break;
    case 'menu':navTo('mehr');break;
    case 'settings':if(isAdmin())ibanFeld();else navTo('einst');break;
    case 'set-seg':{var tmp=JSON.parse($('#scrim').dataset.tmp||'{}'),v=b.dataset.v;tmp[b.dataset.k]=v==='true'?true:(v==='false'?false:+v);$('#scrim').dataset.tmp=JSON.stringify(tmp);
      $$('[data-act="set-seg"][data-k="'+b.dataset.k+'"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});break}
    case 'set-save':settingsSave();break;
    case 'logo-pick':{var lf=$('#docLogoFile');if(lf)lf.click();break}
    case 'logo-del':{setTmpMerge({docLogo:''});var lp=$('#docLogoPrev');if(lp){lp.src='';lp.style.display='none'}toast('Logo entfernt – mit „Speichern" übernehmen.');break}
    case 'lock':lockApp();break;
    case 'new':newDialog();break;
    case 'new-for-k':newDialog(b.dataset.id);break;
    case 'tab':case 'nav':switchTab(b.dataset.t);break;
    case 'asec':closeDialog();if(S.view!=='auftrag'&&a){go('auftrag',{id:a.id,asec:b.dataset.v})}else{S.asec=b.dataset.v;renderAuftrag();scrollTopAll()}break;
    case 'todo':{var tg2=b.dataset.go;navTo(tg2,tg2==='alle'?{flt:{status:b.dataset.st||'alle',art:b.dataset.art||'alle'}}:null);break}
    case 'pk-kat':{var cx=b.dataset.ctx;pkS(cx).kat=b.dataset.v;$$('[data-act="pk-kat"][data-ctx="'+cx+'"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});var pl=$('#pk-'+cx);if(pl){pl.innerHTML=pkListHTML(cx);pl.scrollTop=0}break}
    case 'pk-add':{var pit=pkItemById(b.dataset.id);if(!pit)break;
      if(b.dataset.ctx==='nf'){nfCartAdd(pit);toast(pit.name+' hinzugefügt')}
      else if(a){var first=!(a.bestellung&&a.bestellung.rows&&a.bestellung.rows.length);bestAdd(a,pit);
        if(first)stay();else{var bi=$('#bestItems');if(bi)bi.innerHTML=bestItemsHTML(a);pkRefresh('bestell');var stb=$('.subtabs');if(stb){stb.outerHTML=subtabsHTML(a);subtabsZeigen()}}
        toast(pit.name+' zur Bestellung hinzugefügt')}
      break}
    case 'cart-plus':case 'cart-minus':{var ci=+b.dataset.i,cr=(NF.cart||[])[ci];if(!cr)break;var cm=(num(cr.menge)||1)+(act==='cart-plus'?1:-1);if(cm<=0)NF.cart.splice(ci,1);else cr.menge=String(cm);nfCartRefresh();break}
    case 'nf-frei':nfFreiAdd();break;
    case 'b-frei':{var bf=$('#bFreiText'),bt=bf?bf.value.trim():'';if(!bt){toast('Bitte eine Bezeichnung eintragen.');if(bf)bf.focus();break}
      a.bestellung=a.bestellung||{rows:[],status:'ausstehend'};if(!a.bestellung.rows.length)logEvent(a,'Bestellung erfasst');a.bestellung.rows.push({text:bt,menge:'1',artnr:'',preis:'',unbekannt:false,mw:'inkl'});touch(a);stay();toast(bt+' hinzugefügt');break}
    case 'tel-move':telVerschieben(b.dataset.pfx,b.dataset.f);break;
    case 'telalt-ok':{var tk2=b.dataset.pfx==='nk'?NF.nk:curKunde();if(tk2){delete tk2.telAlt;if(b.dataset.pfx!=='nk')touch(tk2,{meta:true})}var ta=document.getElementById(b.dataset.pfx+'TelAlt');if(ta)ta.remove();toast('Hinweis entfernt');break}
    case 'set-seg2':{if(BUERO_SET.indexOf(b.dataset.k)>=0&&!isAdmin()){toast('Nur der Admin ändert diese Angaben.');break}var s2=settings(),v5=b.dataset.v,o2={};s2[b.dataset.k]=v5==='true'?true:(v5==='false'?false:+v5);saveSettings(s2);$$('[data-act="set-seg2"][data-k="'+b.dataset.k+'"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});toast('Gespeichert');break}
    case 'kat-all':{clearTimeout(KAT_T);S.kall=true;S.kq='';var kta=$('#katPq');if(kta)kta.value='';var ktl=$('#katTab');if(ktl)ktl.innerHTML=katTableHTML();break}
    case 'katp-kat':{S.kk=b.dataset.v;$$('[data-act="katp-kat"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});var kt0=$('#katTab');if(kt0)kt0.innerHTML=katTableHTML();break}
    case 'katp-plat':{S.kplat=b.dataset.v;$$('[data-act="katp-plat"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});var kt1=$('#katTab');if(kt1)kt1.innerHTML=katTableHTML();break}
    case 'plan-morgen':planMorgen();break;
    case 'kat-open':katalogDialog({kind:b.dataset.k,i:b.dataset.i!=null?+b.dataset.i:null});break;
    case 'kat-pick':katPick(b.dataset.id);break;
    case 'lst-import':lstPick(b.dataset.k);break;
    case 'lst-export':lstExport(b.dataset.k);break;
    case 'lst-share':lstShare(b.dataset.k);break;
    case 'lst-add':if(b.dataset.k==='katalog'&&!katDarfNeu())break;lstAdd(b.dataset.k);break;
    case 'lst-std-set':stdSet(b.dataset.k);break;
    case 'std-accept':stdAccept(b.dataset.k);break;
    case 'lst-add-save':{if(!katDarfNeu())break;var _kn=(($('#lstKN')||{}).value||'').trim();if(!_kn){toast('Bitte eine Bezeichnung eintragen.');break}
      var _kp=(($('#lstKP')||{}).value||'').trim();
      var _it={id:'u'+Date.now().toString(36),kat:(($('#lstKK')||{}).value||'').trim(),name:_kn,artnr:(($('#lstKA')||{}).value||'').trim(),preis:_kp?num(_kp):null,q:'eigen'};
      var _lkn=artAssign('katalog',_it);saveKatalog(clone(katalog()).concat([_it]));if(_lkn)artRaise('katalog',_lkn);closeDialog();katalogEditor();toast(_kn+' hinzugefügt');break}
    case 'hint-q':openDialog('<h2>Info</h2><p>'+esc(b.dataset.t)+'</p><div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>',{center:true});break;
    case 'et-all':etImportDialog();break;
    case 'et-open':etPickerDialog({kind:'row',i:b.dataset.i!=null?+b.dataset.i:null});break;
    case 'et-pick':etPick(b.dataset.id);break;
    case 'et-import':etImportDialog();break;
    case 'et-export':etExport();break;
    case 'et-new':etAddDialog(ETP?ETP.target:{kind:'row',i:null},ETP?ETP.q:'');break;
    case 'et-new-admin':etAddDialog(null,'');break;
    case 'et-del':if(isAdmin()){var _et=ersatzteile().filter(function(x){return x.id===b.dataset.id})[0];if(_et)wegFrage(_et.bez||_et.artnr,function(){saveErsatzteile(ersatzteile().filter(function(x){return x.id!==_et.id}));if(document.getElementById('etres'))renderEtRes();toast('Gelöscht')})}break;
    case 'et-save':{var _bez=$('#etnBez').value.trim();if(!_bez){toast('Bitte eine Bezeichnung eintragen.');return}
      var _pr=$('#etnPreis').value.trim();_pr=/\d/.test(_pr)?String(num(_pr)):'';
      var _eit={id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),artnr:$('#etnArt').value.trim(),bez:_bez,preis:_pr,hersteller:$('#etnHer').value.trim(),modell:$('#etnMod').value.trim(),plattform:'',src:'app'};
      var _ean=artAssign('et',_eit);var _it=_eit;saveErsatzteile(ersatzteile().concat([_it]));if(_ean)artRaise('et',_ean);audit('Ersatzteil erfasst: '+_bez);
      var _tg=ET_ADD_TARGET;ET_ADD_TARGET=null;
      if(_tg&&S.view==='einsatz'){ETP={target:_tg,q:''};etPick(_it.id)}else{toast('Ersatzteil hinzugefügt');etImportDialog()}
      break}
    case 'et-file':if(isAdmin()){var _ef=$('#etFile');if(_ef)_ef.click()}break;
    case 'et-clear':if(isAdmin())confirmDialog('Ersatzteilliste leeren?','Alle importierten Ersatzteile werden entfernt.','Leeren',function(){saveErsatzteile([]);etImportDialog();toast('Liste geleert')},true);break;
    case 'kat-edit':katalogEditor();break;
    case 'kat-del':{var kid=b.dataset.id,kit=katalog().filter(function(x){return x.id===kid})[0];confirmDialog('Produkt löschen?','„'+esc(kit?kit.name:'')+'“ wird aus dem Katalog entfernt.','Löschen',function(){saveKatalog(katalog().filter(function(x){return x.id!==kid}));katalogEditor()},true);break}
    case 'kat-add':{if(!katDarfNeu())break;var nn=$('#katNeuName').value.trim();if(!nn){toast('Bitte eine Bezeichnung eintragen.');return}var it={id:'u'+Date.now().toString(36),kat:$('#katNeuKat').value.trim(),name:nn,artnr:$('#katNeuArt')?$('#katNeuArt').value.trim():'',preis:$('#katNeuPreis').value.trim()?num($('#katNeuPreis').value):null,q:'eigen'};
      var _kan=artAssign('katalog',it);saveKatalog(clone(katalog()).concat([it]));if(_kan)artRaise('katalog',_kan);katalogEditor();toast(nn+' hinzugefügt');break}
    case 'kat-reset':if(!isAdmin())break;katLokalFragen();break;
    case 'jump':{var el=document.getElementById(b.dataset.to);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});break}
    case 'flt':S.flt[b.dataset.f]=b.dataset.v;renderHomeBody();break;
    case 'cal':{var d=+b.dataset.d,c=S.cal;if(d===0){var n=new Date();c.y=n.getFullYear();c.m=n.getMonth();c.sel=isoOf(Date.now())}else{c.m+=d;if(c.m<0){c.m=11;c.y--}if(c.m>11){c.m=0;c.y++}}renderHomeBody();break}
    case 'calday':S.cal.sel=b.dataset.d;renderHomeBody();if(!window.matchMedia('(min-width:1100px)').matches)calDayDialog(b.dataset.d);break;
    case 'open-a':closeDialog();go('auftrag',{id:b.dataset.id});break;
    case 'open-rech':{closeDialog();var ar=rec(b.dataset.id);if(ar){ensureRechnung(ar);touch(ar,{meta:true});go('auftrag',{id:ar.id,asec:'rech'})}break}
    case 'theme':setTheme(b.dataset.v);prefSave();$$('[data-act="theme"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});break;
    case 'del-mode':if(!pDelete()){lehrlingStop('Archivieren');break}S.delMode=!S.delMode;S.delSel={};renderHomeBody();break;
    case 'del-sel':{S.delSel=S.delSel||{};S.delSel[b.dataset.id]=!S.delSel[b.dataset.id];var m0=$('.main'),st0=m0?m0.scrollTop:0;renderHomeBody();if(m0)m0.scrollTop=st0;break}
    case 'del-all':{S.delSel={};$$('.orow.pick').forEach(function(y){S.delSel[y.dataset.id]=true});var m1=$('.main'),st1=m1?m1.scrollTop:0;renderHomeBody();if(m1)m1.scrollTop=st1;break}
    case 'del-go':{var sel0=Object.keys(S.delSel||{}).filter(function(id){return S.delSel[id]}).map(rec).filter(Boolean);
      archivieren(sel0,true);S.delMode=false;S.delSel={};render();toast(sel0.length+(sel0.length===1?' Auftrag archiviert':' Aufträge archiviert'));break}
    case 'knr-next':{var nn0=naechsteKundenNr(),pf=b.dataset.pfx,ki=$('[data-'+pf+'="kundenNr"]');if(ki)ki.value=nn0;
      if(pf==='nk'){NF.nk=NF.nk||{};NF.nk.kundenNr=NF.nk.knrAuto=nn0}else{var kc=curKunde();if(kc){kc.knrAuto=nn0;kSet(kc,'kundenNr',nn0)}}b.remove();toast('Kunden-Nr. '+nn0+' vergeben');break}
    case 'open-e':{closeDialog();var ee=rec(b.dataset.id);if(!ee){stay();break}if(S.view!=='auftrag'){stackPush();S.view='auftrag';S.id=ee.auftragId;S.asec='termine'}
      var secs=SCHEMA[ee.type].sections;go('einsatz',{eid:ee.id,section:ee.status==='erledigt'?'unterschrift':((S.section&&S.eid===ee.id&&secs.some(function(s){return s.id===S.section}))?S.section:'kunde')});break}
    case 'open-k':closeDialog();go('kunde',{id:b.dataset.id});break;
    case 'new-kunde':NF={kind:'kunde-only'};nfKunde();break;
    case 'anrede':{var v2=b.dataset.v;if(b.dataset.pfx==='nk'){NF.nk.anrede=v2;}else{var kk=curKunde();if(kk)kSet(kk,'anrede',v2)}
      $$('[data-act="anrede"][data-pfx="'+b.dataset.pfx+'"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});break}
    case 'sprache':{var v3=b.dataset.v;if(b.dataset.pfx==='nk'){NF.nk.sprache=v3}else{var k3=curKunde();if(k3)kSet(k3,'sprache',v3)}
      $$('[data-act="sprache"][data-pfx="'+b.dataset.pfx+'"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});break}
    case 'nf-foto':{var _nff=$('#nfFotoFile');if(_nff){if(!isPC())_nff.setAttribute('capture','environment');else _nff.removeAttribute('capture');Cam.gate(function(){_nff.click()})}break}
    case 'nf-datei':{var _ndf=$('#nfDateiFile');if(_ndf){_ndf.onchange=function(){var f=this.files&&this.files[0];this.value='';if(f)nfDateiRead(f)};_ndf.click()}break}
    case 'cam-ask':Cam.ask().then(function(r){Cam.draw(r==='ok'?'granted':r==='gesperrt'?'denied':'fehlt')});break;
    case 'cam-go':{closeDialog();Cam.sess=true;var _cf=Cam.pend;Cam.pend=null;Cam.pendCancel=null;if(_cf)_cf();break}
    case 'cam-diag':Cam.diag();break;
    case 'cam-test':Cam.ask().then(function(r){Cam.diag(['Kamera-Test',r==='ok'?'ok, die Kamera lässt sich öffnen':(r==='gesperrt'?'gesperrt: ':'nicht möglich: ')+Cam.err])});break;
    case 'cam-photo':{var _ci=document.createElement('input');_ci.type='file';_ci.accept='image/*';_ci.setAttribute('capture','environment');_ci.style.display='none';document.body.appendChild(_ci);
      _ci.addEventListener('change',function(){var f=(_ci.files||[])[0];_ci.remove();Cam.diag(['Fotoapparat-Test',f?'Foto erhalten ('+Math.round(f.size/1024)+' KB, '+(f.type||'?')+')':'kein Foto erhalten'])});_ci.click();break}
    case 'cam-cancel':{closeDialog();var _cc=Cam.pendCancel;Cam.pend=null;Cam.pendCancel=null;if(_cc)_cc();break}
    case 'nf-foto-view':if(NF.foto)openDialog('<h2>Vorlage-Foto</h2><img src="'+NF.foto+'" alt="" style="max-width:100%;border-radius:8px"><div class="foot"><button class="btn primary" data-act="nf-foto-back">Zurück</button></div>');break;
    case 'nf-foto-back':newDialog(NF.kundeId);break;
    case 'nf-foto-del':NF.foto=null;newDialog(NF.kundeId);break;
    case 'nf-kind':NF.kind=b.dataset.k;nfKunde();break;
    case 'nf-pick':NF.kundeId=b.dataset.id;nfAfterPick();break;
    case 'k-use':NF.kundeId=b.dataset.id;nfAfterPick();break;
    case 'k-use-upd':{var tk=rec(b.dataset.id);if(!tk){toast('Eintrag gelöscht');break}mergeKunde(tk,NF.nk||{});NF.kundeId=tk.id;toast('Kundendaten aktualisiert');nfAfterPick();break}
    case 'nk-save':{if(!telPruefen('nk'))return;var nk=NF.nk||{};if(!kAdrPruefen(nk))return;kTelSync(nk);if(!String(nk.nachname||nk.vorname||nk.firma||nk.mobil||nk.festnetz||'').trim()){toast('Bitte Name, Firma oder Telefonnummer eintragen.');return}
      if(!String(nk.kundenNr||'').trim())nk.kundenNr=nk.knrAuto=naechsteKundenNr();
      var nkr=newRec('kunde',nk);NF.kundeId=nkr.id;toast('Neuer Kunde in der Kundendatenbank gespeichert, Kunden-Nr. '+nk.kundenNr);nfAfterPick();break}
    case 'nf-addto':NF.addTo=b.dataset.id||null;if(NF.kind==='IA'&&NF.addTo){iaStartExisting(NF.addTo);break}nfDetails();break;
    case 'nf-art':{var av=b.dataset.v,toVg=!!VG_TYP[av];
      if(NF.kind==='telefon'&&(toVg||NF.vg)){nfKeep();NF.vg=toVg;NF.art=av;if(toVg)NF.vgTyp=av;nfDetails();break}
      NF.art=av;$$('[data-act="nf-art"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});break}
    case 'nf-type':NF.type=b.dataset.v;$$('[data-act="nf-type"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});break;
    case 'nf-create':nfCreate();break;
    case 'nf-nr':$('#nfNr').value=b.dataset.v;NF.nr=b.dataset.v;break;
    case 'r-brief-neu':{var sf=reStufe(a.rechnung),bk=sf?'mahnBrief'+sf:'brief',bz=function(){a.rechnung[bk]='';touch(a);stay();toast('Brieftext zurückgesetzt')};if(String(a.rechnung[bk]||'').trim())confirmDialog('Brieftext zurücksetzen?','Dein geänderter Brieftext wird durch den Vorschlag der App ersetzt (aus Auftrag, Betrag und Sprache des Kunden).','Zurücksetzen',bz);else bz();break}
    case 'r-sent':if(!pFinanzen()){lehrlingStop('Versand vermerken');break}versandDialog(a);break;
    case 'r-mail':if(!pSend()){lehrlingStop('Dokumente senden');break}geraetCheck(a,function(){docMailDialog(a,'rechnung')});break;
    case 'r-stufe':{if(!pFinanzen()){lehrlingStop('Die Mahnstufe ändern');break}var rs2=a.rechnung,v3=+b.dataset.v;rs2.mahnstufe=v3;rs2.mahnAt=rs2.mahnAt||{};if(v3)rs2.mahnAt[v3]=Date.now();logEvent(a,v3?'Mahnstufe gesetzt: '+STUFE_LABEL[v3]:'Mahnstufe zurück auf Rechnung');touch(a,{now:true,meta:true});stay();
      toast(v3?STUFE_LABEL[v3]+' gesetzt. Jetzt das PDF erstellen und verschicken.':'Zurück auf Rechnung gesetzt.');break}
    case 'r-paid':{if(!pFinanzen()){lehrlingStop('Zahlung vermerken');break}var rs3=a.rechnung;rs3.bezahltAt=Date.now();rs3.bezahltAm=todayISO();logEvent(a,'Rechnung als bezahlt markiert');touch(a,{now:true,meta:true});stay();toast('Als bezahlt markiert');break}
    case 'teil-add':{if(!pFinanzen()){lehrlingStop('Teilrechnung');break}var tla=rec(b.dataset.id)||a;teilAddDialog(tla);break}
    case 'teil-save':{var tsa=rec(b.dataset.id)||a,tb=num($('#tlBetrag')?$('#tlBetrag').value:'')||0,tg=($('#tlGrund')&&$('#tlGrund').value.trim())||'',td=($('#tlDatum')&&$('#tlDatum').value)||todayISO();
      if(tb<=0){toast('Bitte einen Betrag grösser 0 eingeben.');return}if(!tg){toast('Bitte die Teilrechnung begründen (Pflicht).');return}
      tsa.teilrechnungen=teilrechnungen(tsa).slice();tsa.teilrechnungen.push({id:newId(),n:trNeu(tsa),bst:nrTeil('teil').h,betrag:r2(tb),grund:tg,datum:td,at:Date.now(),by:userName()});
      logEvent(tsa,'Teilrechnung '+trNum(tsa,tsa.teilrechnungen.length-1)+' erstellt: CHF '+chf(r2(tb))+' — '+tg);touch(tsa,{now:true,meta:true});closeDialog();stay();toast('Teilrechnung hinzugefügt');break}
    case 'teil-del':{var tda=rec(b.dataset.id)||a,tdi=+b.dataset.i,tdk=(teilrechnungen(tda)[tdi]||{}).id;confirmDialog('Teilrechnung löschen?','Teilrechnung '+trNum(tda,tdi)+' wird entfernt.','Löschen',function(){tda=rec(tda.id)||tda;tda.teilrechnungen=teilrechnungen(tda).filter(function(_x,i){return tdk?_x.id!==tdk:i!==tdi});touch(tda,{now:true,meta:true});stay();toast('Gelöscht')},true);break}
    case 'teil-pdf':{var tpa=rec(b.dataset.id)||a;docCreate(tpa,'teilrechnung',null,true,{teilIndex:+b.dataset.i});break}
    case 'r-storno':{if(!pFinanzen()){lehrlingStop('Rechnung stornieren');break}var as0=rec(b.dataset.id)||a;if(as0&&as0.rechnung)reStornoDialog(as0);break}
    case 'r-storno-ok':{var as1=rec(b.dataset.id)||a,grs=($('#stTxt')&&$('#stTxt').value.trim())||'';reStorno(as1,grs);closeDialog();stay();toast('Rechnung storniert – du kannst jetzt eine korrigierte erstellen.');break}
    case 'gutschrift':{var ag=rec(b.dataset.id)||a,gi=+b.dataset.i||0;docCreate(ag,'gutschrift',null,true,{stornoIndex:gi});break}
    case 'r-keine':{if(!pFinanzen()){lehrlingStop('Keine Rechnung nötig');break}var ak=rec(b.dataset.id)||a;keineRechnungDialog(ak);break}
    case 'r-keine-ok':{var ak2=rec(b.dataset.id)||a,grd=($('#krTxt')&&$('#krTxt').value.trim())||'';ak2.keineRechnung={at:Date.now(),by:userName(),grund:grd};logEvent(ak2,'Ohne Rechnung abgeschlossen'+(grd?': '+grd:''));touch(ak2,{now:true,meta:true});closeDialog();stay();toast('Als „ohne Rechnung" vermerkt');break}
    case 'r-keine-undo':{var ak3=rec(b.dataset.id)||a;if(ak3.keineRechnung){delete ak3.keineRechnung;logEvent(ak3,'„Ohne Rechnung" zurückgenommen');touch(ak3,{now:true,meta:true});stay()}break}
    case 'r-unpaid':if(!pFinanzen()){lehrlingStop('Zahlung zurücksetzen');break}if(a.rechnung.bezahltMit==='bar'&&kbHalt(a.rechnung.bezahltAm,{w:'offen',a:a.id}))break;confirmDialog('Zahlung zurücksetzen?','Die Rechnung gilt danach wieder als unbezahlt und lässt sich bearbeiten.','Zurücksetzen',function(){delete a.rechnung.bezahltAt;delete a.rechnung.bezahltAm;delete a.rechnung.bezahltMit;delete a.rechnung.krypto;a.rechnung.anzBez=true;logEvent(a,'Zahlung zurückgesetzt, Rechnung wieder offen');touch(a,{now:true,meta:true});stay()});break;
    case 'k-merge':{var src=curKunde(),tgt=rec(b.dataset.id);if(!src||!tgt||!isAdmin())return;
      confirmDialog('Kunden zusammenführen?','Alle Aufträge von „'+esc(kName(src))+'“ gehen zu „'+esc(kName(tgt))+'“. Die Angaben von hier ergänzen den bestehenden Kunden.','Zusammenführen',function(){
        recs('auftrag').concat(recs('uebersicht'),recs('vorgang')).forEach(function(x){if(x.kundeId===src.id){x.kundeId=tgt.id;touch(x,{meta:true})}});mergeKunde(tgt,src);adminDel(src);audit('Kunden zusammengeführt: '+kShort(src)+' → '+kShort(tgt));
        if(S.view==='kunde')S.id=tgt.id;render();toast('Kunden zusammengeführt')});break}
    /* Auftrag */
    case 'abr-menu':if(a)abrMenu(a);break;   /* ab 1.30: Blatt «Abrechnung und Status» */
    case 'abr-art':if(a){abrSet(a,{art:b.dataset.v});abrNeu(a)}break;
    case 'abr-go':closeDialog();if(a){if(S.view==='auftrag'&&S.id===a.id){S.asec=b.dataset.v;renderAuftrag();scrollTopAll()}else go('auftrag',{id:a.id,asec:b.dataset.v})}break;
    case 'abr-status':if(a)abrStatusDialog(a);break;
    case 'abr-reopen':closeDialog();if(a){reopenAuftrag(a);stay();toast('Auftrag wieder geöffnet')}break;
    case 'sg-abr':{var _se=rec(b.dataset.eid);if(_se)go('einsatz',{id:_se.auftragId,eid:_se.id,section:'vorbereitung',sgAbr:true});break}
    case 'vl-rech':{closeDialog();var _ra=rec(b.dataset.aid);if(_ra){if(S.view==='auftrag'&&S.id===_ra.id){S.asec='rech';renderAuftrag();scrollTopAll()}else go('auftrag',{id:_ra.id,asec:'rech'})}break}
    case 'a-menu':auftragMenu();break;
    case 'a-kunde-wechseln':NF={kind:'assign',auftragId:a.id};nfKunde();break;
    case 'a-close':closeAuftragDialog(a);break;
    case 'a-reopen':reopenAuftrag(a);stay();toast('Auftrag wieder geöffnet');break;
    case 'a-delete':closeDialog();loeschenMitPasswort([a]).then(function(ok){if(ok)home()});break;
    case 'a-quickdel':{closeDialog();if(!canQuickDelete(a))break;confirmDialog('Auftrag löschen?','Dieser gerade erstellte Auftrag wird mit seinen Servicegängen gelöscht. Nur möglich innerhalb von 10 Minuten nach dem Erstellen.','Löschen',function(){einsaetzeOf(a).forEach(delRec);delRec(a);audit('Auftrag innert 10 Min. gelöscht (falsch gestartet): '+(a.nr||a.id.slice(-5)));home();toast('Auftrag gelöscht')},true);break}
    case 'a-anfrage':anfrageDialog(a);break;
    case 'add-e':{var ty=b.dataset.type,mk=function(){var ne=neuerEinsatz(a,ty,null,'laufend');go('einsatz',{eid:ne.id,section:'kunde'})};
      if(a.status==='abgeschlossen')confirmDialog('Auftrag wieder öffnen?','Der Auftrag ist abgeschlossen. Für einen weiteren Servicegang wird er wieder geöffnet.','Öffnen und weiter',function(){reopenAuftrag(a);mk()});else mk();break}
    case 'add-termin':{var _tt=['SF','SR','WR','IA'].indexOf(b.dataset.type)>=0?b.dataset.type:(a&&a.art==='installation'?'IA':(a&&a.art==='werkstatt'?'WR':sgFormPref()));openDialog('<h2>Servicegang planen</h2><div class="grp"><span class="lab">Formular</span><div class="seg">'+SG_TYPEN.map(function(o){return '<button data-act="nf-type" data-v="'+o[0]+'" aria-pressed="'+(_tt===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
      '<div class="grid"><label class="fld"><span class="lab">Datum</span><input id="tDatum" type="date" value="'+todayISO()+'"></label><label class="fld"><span class="lab">Zeit</span><input id="tZeit" type="time" value="'+zeitRund()+'"></label></div>'+
      '<div class="fld"><span class="lab" id="tNotizLab">'+(_tt==='SF'?SA_NOTIZ_LAB:'Notiz (intern)')+'</span><textarea id="tNotiz" rows="2"></textarea></div>'+
      '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="termin-ok">Eintragen</button></div>',{center:true});NF={type:_tt};break}
    case 'termin-ok':{var td=$('#tDatum').value;if(!td){toast('Bitte ein Datum wählen.');return}if(a.status==='abgeschlossen')reopenAuftrag(a);
      var _ne=neuerEinsatz(a,NF.type||sgFormPref(),{datum:td,zeit:$('#tZeit').value},'geplant'),_nt=$('#tNotiz')?$('#tNotiz').value.trim():'';if(_nt)sgNotizSetzen(a,_ne,_nt);closeDialog();stay();toast('Termin eingetragen');break}
    case 'b-start':a.bestellung={rows:[{text:'',menge:'1'}],status:'ausstehend'};logEvent(a,'Bestellung erfasst');touch(a);stay();break;
    case 'b-add':a.bestellung.rows.push({text:'',menge:'1'});touch(a);stay();break;
    case 'b-del':a.bestellung.rows.splice(+b.dataset.i,1);touch(a);stay();break;
    case 'b-unk':x=a.bestellung.rows[+b.dataset.i];x.unbekannt=!x.unbekannt;touch(a);stay();break;
    case 'b-flag':a.bestellung[b.dataset.f]=!a.bestellung[b.dataset.f];touch(a);stay();break;
    case 'b-status':{var bv=b.dataset.v,bb=a.bestellung;bb.status=bv;bb.bestellt=bv!=='ausstehend';bb.geliefert=bv==='geliefert';bb.statusAt=Date.now();logEvent(a,'Bestellstatus: '+BESTELL_LABEL[bv]);touch(a);stay();break}
    case 'open-r':ensureRechnung(a);touch(a,{meta:true});if(S.view==='auftrag'){S.asec='rech';renderAuftrag();scrollTopAll()}else go('auftrag',{id:a.id,asec:'rech'});break;
    case 'r-sync':if(syncPositionen(a,true))rechnungChanged(a);stay();break;
    case 'rp-goto':rpGoto(+b.dataset.i);break;
    case 'rp-add':a.rechnung.positionen.push({key:null,text:'',menge:1,einheit:'Stk.',preis:0,unbekannt:false,mw:'inkl',src:'manuell',edited:true});rechnungChanged(a);stay();break;
    case 'rp-del':a.rechnung.positionen.splice(+b.dataset.i,1);rechnungChanged(a);stay();break;
    case 'rp-unk':x=a.rechnung.positionen[+b.dataset.i];x.unbekannt=!x.unbekannt;x.edited=true;rechnungChanged(a);stay();break;
    case 'r-note':a.rechnung.showChangeNote=!a.rechnung.showChangeNote;touch(a);b.setAttribute('aria-pressed',String(a.rechnung.showChangeNote));break;
    case 'r-done':confirmDialog('Als verrechnet abschliessen?','Die Rechnung gilt danach als erledigt und verschwindet aus den offenen Schlussrechnungen.','Abschliessen',function(){
      a.rechnung.status='verrechnet';a.rechnung.verrechnetAt=Date.now();if(a.status!=='abgeschlossen')closeAuftrag(a);touch(a,{now:true});render();toast('Als verrechnet abgeschlossen')});break;
    case 'r-reopen':a.rechnung.status='entwurf';touch(a);render();break;
    case 'doc-make':{closeDialog();var dmT=b.dataset.typ,dmE=b.dataset.e?rec(b.dataset.e):(S.view==='einsatz'?e:null);
      var dmGo=function(){docCreate(a,dmT,dmE,true).then(function(d){var r0=a.rechnung;if(d&&d.typ==='rechnung'&&r0&&!reBezahlt(r0)&&(d.stufe?!reStufeVerschickt(r0,d.stufe):!reVersandt(r0)))setTimeout(function(){versandDialog(a,true)},600)})};
      if(dmT==='rechnung')geraetCheck(a,dmGo);else dmGo();break}
    case 'vd-via':VD.via=b.dataset.v;$$('[data-act="vd-via"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))});{var vw=$('#vdToW');if(vw)vw.style.display=VD.via==='E-Mail'?'':'none'}break;
    case 'vd-ok':{var vdA=rec(VD&&VD.a);if(!vdA)break;var vdIso=$('#vdAt').value||todayISO(),vdTo=VD.via==='E-Mail'?$('#vdTo').value.trim():'';closeDialog();reMarkSent(vdA,{via:VD.via,to:vdTo,at:new Date(vdIso+'T12:00:00').getTime()});stay();break}
    case 'vd-mail':{var vmM=(a.mails||[]).filter(function(m){return m.id===b.dataset.id})[0];reMarkSent(a,{via:'E-Mail',to:vmM?vmM.to:'',at:vmM?vmM.at:0});stay();break}
    case 'g-kat':katalogDialog({kind:'geraet'});break;
    case 'g-frei':a.geraete=a.geraete||[];a.geraete.push({id:newId(),name:'',sn:'',bem:'',frei:1});touch(a,{now:true});stay();break;
    case 'g-del':{var gd=(a.geraete||[]).splice(+b.dataset.i,1)[0];if(gd&&gd.foto)a.anlagen=(a.anlagen||[]).filter(function(u){return u.id!==gd.foto});touch(a,{now:true});syncGeraete(a);stay();break}
    case 'g-foto':gFoto(a,+b.dataset.i);break;
    case 'dview':S.dview=b.dataset.v;renderHomeBody();break;
    case 'dstat':S.dstat=b.dataset.v;renderHomeBody();break;
    case 'dmode':S.dmode=b.dataset.v;renderHomeBody();break;
    case 'dcal':{var dc=S.dcal;if(+b.dataset.d===0){var n0=new Date();dc.y=n0.getFullYear();dc.m=n0.getMonth();dc.sel=isoOf(Date.now())}else{dc.m+=+b.dataset.d;if(dc.m<0){dc.m=11;dc.y--}if(dc.m>11){dc.m=0;dc.y++}}S.dmode='tag';renderHomeBody();break}
    case 'dcalday':S.dcal.sel=b.dataset.d;S.dmode='tag';renderHomeBody();break;
    case 'dwin':{var dwv=b.dataset.v,dn=new Date();if(dwv==='alle'){S.dvon='';S.dbis=''}else if(dwv==='heute'){S.dvon=S.dbis=todayISO()}else{dn.setDate(dn.getDate()-(+dwv-1));S.dvon=isoOf(dn.getTime());S.dbis=todayISO()}renderHomeBody();break}
    case 'dauf-view':{var dvA=rec(b.dataset.id);if(dvA)auftragEinsehen(dvA);break}
    case 'dauf-open':closeDialog();go('auftrag',{id:b.dataset.id,asec:b.dataset.s||'ueb'});break;
    case 'dauf-doc':docPopup(b.dataset.k);break;
    case 'dauf-vd':{var dvR=rec(b.dataset.id);if(dvR)versandDialog(dvR);break}
    case 'dauf-foto':{var dfA=rec(b.dataset.id),dfU=dfA&&(dfA.anlagen||[]).filter(function(u){return u.id===b.dataset.u})[0];if(dfU)openDialog('<h2>'+esc(dfU.name)+'</h2><img '+datSrc(dfU.data)+' alt="" style="max-width:100%;border-radius:8px"><div class="foot"><button class="btn" data-act="dat-save" data-id="'+esc(dfA.id)+'" data-u="'+esc(dfU.id)+'">Speichern</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>');break}
    case 'kv-mail':kvMailDialog(a);break;
    case 'dflt':S.dflt=b.dataset.v;renderHomeBody();break;
    case 'dv-sel':{var kx=b.dataset.k;if(window.matchMedia('(min-width:760px)').matches&&$('#docPane')){S.docSel=kx;$$('.drow').forEach(function(y){if(y.dataset.k===kx)y.setAttribute('aria-current','true');else y.removeAttribute('aria-current')});docPaneRender()}else docPopup(kx);break}
    case 'dv-pop':docPopup(b.dataset.k,b.dataset.back||null);break;
    case 'verlauf':verlaufDialog(rec(b.dataset.id)||a);break;
    case 'a-notizen':notizenDialog((b.dataset.aid&&rec(b.dataset.aid))||a);break;
    case 'notiz-alt':notizAltDialog((b.dataset.aid&&rec(b.dataset.aid))||a);break;
    case 'notiz-alt-save':{var _na=(b.dataset.aid&&rec(b.dataset.aid))||a,_nt=$('#noteAltTxt');if(_na&&_nt){_na.notiz=_nt.value.trim();touch(_na,{meta:true});stay();notizenDialog(_na);toast('Notiz gespeichert')}break}
    case 'ka-save':if(anfrageSave(a)){closeDialog();stay();toast('Kundenanfrage gespeichert')}break;
    case 'ka-pdf':if(anfrageSave(a)){closeDialog();stay();docCreate(a,'telefon',null,true)}break;
    case 'vlflt':{S.vlflt=b.dataset.v;S.vlfltId=b.dataset.aid||'';var _va=b.dataset.dlg&&rec(b.dataset.aid),_vb=$('#vlBox');if(_va&&_vb){_vb.innerHTML=verlaufHTML(_va,0,true,true);$$('[data-act="vlflt"]').forEach(function(y){y.setAttribute('aria-pressed',String(y===b))})}else stay();break}
    case 'note-add':noteAdd(b.dataset.aid||(a&&a.id),null,b.dataset.typ||'notiz',b.dataset.from||'');break;
    case 'note-save':noteSave(b.dataset.aid,b.dataset.id||'',b.dataset.typ||'notiz',b.dataset.from||'');break;
    case 'note-open':noteOpen(b.dataset.aid,b.dataset.id,b.dataset.from||'');break;
    case 'note-edit':var _ne=rec(b.dataset.aid);if(_ne)noteAdd(b.dataset.aid,noteOf(_ne,b.dataset.id),null,b.dataset.from||'');break;
    case 'note-del':noteDel(b.dataset.aid,b.dataset.id);break;
    case 'dv-dl':{var x1=docEntry(b.dataset.k);if(x1)docDownloadEntry(x1);break}
    case 'dv-share':{var x2=docEntry(b.dataset.k);if(x2)docShareEntry(x2);break}
    case 'dv-refresh':{var x3=docEntry(b.dataset.k);if(x3)docRefreshEntry(x3,!!b.closest('#scrim'));break}
    case 'dv-auftrag':closeDialog();S.stack=[];S.view='home';go('auftrag',{id:b.dataset.id});break;
    case 'doc-view':docPopup('d:'+a.id+':'+b.dataset.id);break;
    case 'mail-view':docPopup('m:'+a.id+':'+b.dataset.id);break;
    case 'kvm-share':kvmShare();break;
    case 'kvm-mailto':kvmMailto();break;
    case 'kv-import':kvImport(a);break;
    case 'kvp-add':a.kv=a.kv||{};kvPos(a).push({text:'',menge:1,einheit:'Stk.',preis:'',unbekannt:false,mw:'inkl',edited:true});touch(a);stay();break;
    case 'kv-arbeit':{a.kv=a.kv||{};var sa=settings();kvPos(a).push({text:'Arbeitszeit / Reparaturaufwand (geschätzt)',menge:1,einheit:'h',preis:sa.ansaetze[0]||0,unbekannt:false,mw:'leist',kind:'arbeit',edited:true});touch(a);stay();toast('Menge = geschätzte Stunden, bitte anpassen');break}
    case 'kvp-del':kvPos(a).splice(+b.dataset.i,1);touch(a);stay();break;
    case 'kvp-unk':x=kvPos(a)[+b.dataset.i];x.unbekannt=!x.unbekannt;x.edited=true;touch(a);stay();break;
    case 'kv-versand':{a.kv=a.kv||{};var kvs=b.dataset.v;a.kv.versand=a.kv.versand===kvs?null:kvs;
      if(a.kv.versand==='versand'&&(a.kv.versandPreis==null||a.kv.versandPreis==='')){var vk=+settings().versandKosten||0;a.kv.versandPreis=vk?String(vk):''}
      logEvent(a,'Versand: '+(a.kv.versand==='versand'?'Versand / Rücksendung':(a.kv.versand==='abholung'?'Abholung im Geschäft':'keine Angabe')));
      touch(a,{now:true});if(a.rechnung&&a.rechnung.positionen)syncPositionen(a,false);stay();
      if(a.kv.versand==='abholung')toast('Abholung: keine Versandkosten im KV und in der Schlussrechnung');break}
    case 'doc-dl':{var dd=(a.docs||[]).filter(function(y){return y.id===b.dataset.id})[0];if(dd)docDownload(a,dd);break}
    case 'doc-refresh':{var dr=(a.docs||[]).filter(function(y){return y.id===b.dataset.id})[0];if(dr)docCreate(a,dr.typ,dr.einsatzId?rec(dr.einsatzId):null,false);break}
    case 'doc-del':confirmDialog('Dokument entfernen?','Das PDF verschwindet aus der Liste. Im Verlauf des Auftrags bleibt es als „entfernt“ erhalten und lässt sich dort weiterhin öffnen.','Entfernen',function(){(a.docs||[]).forEach(function(y){if(y.id===b.dataset.id)y.entferntAt=Date.now()});touch(a,{meta:true});stay()});break;
    /* Servicegang */
    case 'pdev-set':{var _pn=+b.dataset.n;if(_pn===1||_pn===2){try{lsSet('servicemappe.pseudoP1','1')}catch(e){}toast('Gerät '+_pn+' festgelegt · Frist auf 30 Tage zurückgesetzt')}closeDialog();break}
    case 'go':closeDialog();S.section=b.dataset.sec;renderRail();if(wideSE()&&document.getElementById('sec-'+b.dataset.sec))scrollToSec(b.dataset.sec);else renderSection();break;
    case 'sections':sectionsDialog();break;
    case 'e-menu':{if(typeof sgMenu135==='function'){sgMenu135(e);break}var _sig=!!(e.sig&&e.sig.kunde),_erl=e.status==='erledigt';   /* ab 1.29: feste Punkte, grau mit Grund statt ausgeblendet */
      openDialog('<h2>'+egBez(e)+'</h2><div class="menu">'+
      '<button data-act="doc-make" data-typ="servicerapport" data-e="'+e.id+'">'+I.pdf+'<div>Formular als PDF<span>Wird im Auftrag unter Dokumente gespeichert</span></div></button>'+
      '<button data-act="doc-make" data-typ="auftragsinfos" data-e="'+e.id+'">'+I.pdf+'<div>Auftragsinfos als PDF<span>Alle erfassten Angaben, ohne leere Felder</span></div></button>'+
      '<button data-act="doc-make" data-typ="infoblatt" data-e="'+e.id+'"'+(_sig?'':' disabled')+'>'+I.pdf+'<div>Infoblatt für den Kunden<span>'+(_sig?'Unverbindliche Zusammenfassung':'Erst nach der Unterschrift')+'</span></div></button>'+
      '<button data-act="e-reopen"'+(_erl?'':' disabled')+'>'+I.pen+'<div>Wieder bearbeiten<span>'+(_erl?'Abgeschlossenen Servicegang öffnen':'Erst wenn abgeschlossen')+'</span></div></button>'+
      '<button class="danger" data-act="e-delete">'+I.trash+'<div>Servicegang löschen<span>Auf allen Geräten</span></div></button></div><div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>');break}
    case 'e-reopen':closeDialog();e.status='laufend';logEvent(auftragOf(e),''+egBez(e)+' wieder zur Bearbeitung geöffnet');touch(auftragOf(e),{meta:true});touch(e,{keepStatus:true});renderEinsatz();break;
    case 'e-delete':closeDialog();confirmDialog('Servicegang löschen?',''+egBez(e)+' wird auf allen Geräten gelöscht.','Löschen',function(){var aa=auftragOf(e);logEvent(aa,''+egBez(e)+' gelöscht');touch(aa,{meta:true});delRec(e);S.view='auftrag';S.id=aa.id;S.asec='termine';render()},true);break;
    case 'opt':{var k=b.dataset.k,on=e.f[k]===true;
      if(b.dataset.mode==='single')b.dataset.group.split(',').forEach(function(g){if(e.f[g])e.f[g]=false});
      e.f[k]=!on;if(b.dataset.gid&&!on)e.f['na_'+b.dataset.gid]=false;touch(e);rr();break}
    case 'na':{var gid=b.dataset.gid,nv=!e.f['na_'+gid];e.f['na_'+gid]=nv;if(nv&&b.dataset.group)b.dataset.group.split(',').forEach(function(g){e.f[g]=false});touch(e);rr();break}
    case 'dash':{var dk=b.dataset.k;e.f[dk]=e.f[dk]==='–'?'':'–';touch(e);rr();break}
    case 'addrow':e.rows=e.rows||[];e.rows.push({mw:'inkl'});touch(e);rr();break;
    case 'net-add':e.f=e.f||{};e.f.netze=(e.f.netze&&e.f.netze.length)?e.f.netze:[{}];e.f.netze.push({});touch(e);rr();break;
    case 'net-del':if(e.f&&e.f.netze){e.f.netze.splice(+b.dataset.i,1);if(!e.f.netze.length)e.f.netze=[{}];touch(e);rr()}break;
    case 'netfix-add':{e.f=e.f||{};e.f.netze=(e.f.netze&&e.f.netze.length)?e.f.netze:[{}];var _na=e.f.netze[+b.dataset.i];if(_na){_na.fix=_na.fix||[];_na.fix.push({});touch(e);rr()}break}
    case 'netfix-del':{var _nd=e.f&&e.f.netze&&e.f.netze[+b.dataset.i];if(_nd&&_nd.fix){_nd.fix.splice(+b.dataset.j,1);touch(e);rr()}break}
    case 'delrow':e.rows.splice(+b.dataset.i,1);touch(e);rr();break;
    case 'row-unk':x=e.rows[+b.dataset.i];x.unbekannt=!x.unbekannt;touch(e);rr();break;
    case 'svc-toggle':{var _se=rec(b.dataset.id),_mn=0;if(_se){if(laeuft(_se))_mn=svcStopMin(_se);else startTimer(_se)}if(S.view==='einsatz'){rr();renderCaseBar()}else{render()}break}
    case 'svc-neu':{var _na=rec(b.dataset.aid);if(_na)sgWahlDialog(_na);break}
    case 'arb-art':{var _ea=rec(b.dataset.eid);if(_ea){_ea.zeit=_ea.zeit||{};_ea.zeit.art=b.dataset.v;touch(_ea,{now:true});var _pa=auftragOf(_ea);if(_pa&&_pa.rechnung&&_pa.rechnung.positionen&&syncPositionen(_pa,false))rechnungChanged(_pa)}render();break}
    case 'arb-art-m':{var _ma=rec(b.dataset.aid);if(_ma){(_ma.arbeiten||[]).forEach(function(x){if(x.id===b.dataset.id)x.art=((x.art||'nachtraeglich')==='vorgaengig')?'nachtraeglich':'vorgaengig'});touch(_ma,{now:true});if(_ma.rechnung&&_ma.rechnung.positionen&&syncPositionen(_ma,false))rechnungChanged(_ma)}render();break}
    case 'arb-notiz-add':{var _ne=rec(b.dataset.eid),_nti=String(($('#arbN-'+b.dataset.eid)||{}).value||'').trim();if(_ne&&_nti){_ne.zeit=_ne.zeit||{};_ne.zeit.notizen=(_ne.zeit.notizen||[]).concat([{t:_nti,at:Date.now(),uid:(Auth.user||{}).id||''}]);touch(_ne,{now:true})}else if(_ne){toast('Bitte eine Notiz eintragen.');var _nf=$('#arbN-'+b.dataset.eid);if(_nf)_nf.focus();break}render();break}
    case 'pauschale-set':{var pkind=b.dataset.doc,pon=b.dataset.v==='ja';
      if(pkind==='kv'){a.kv=a.kv||{};a.kv.pauschale=pon;logEvent(a,'Bestellpauschale im Kostenvoranschlag: '+(pon?'verrechnen':'weglassen'));touch(a,{now:true});stay();break}
      a.rePauschale=pon;logEvent(a,'Bestellpauschale in der Rechnung: '+(pon?'verrechnen':'weglassen'));touch(a,{now:true});
      if(a.rechnung&&a.rechnung.positionen&&syncPositionen(a,false))rechnungChanged(a);stay();break}
    case 'aufschlag-step':{var sre=ensureRechnung(a),sp=Math.max(0,Math.min(10,Math.round(+sre.aufschlagPct||0))),sn=Math.max(0,Math.min(10,sp+(+b.dataset.d||0)));sre.aufschlagPct=sn;sre.aufschlagAn=sn>0;
      if(sn!==sp)logEvent(a,sn?'Materialaufschlag '+sn+' % gewählt':'Materialaufschlag weggelassen');touch(a,{now:true});
      if(b.dataset.ctx==='dlg'){closeDialog();closeAuftragDialog(a)}else stay();break}
    case 'a-close-ok':{closeDialog();closeAuftrag(a);stay();break}
    case 'arb-tab':S.arbTab=b.dataset.v==='nachtraeglich'?'nachtraeglich':'vorgaengig';render();break;
    case 'arb-add':arbDialog(b.dataset.aid,{art:b.dataset.art});break;
    case 'arb-save':arbSave(b.dataset.aid);break;
    case 'arb-del':confirmDialog('Eintrag löschen?','Die ausgeführte Arbeit wird entfernt.','Löschen',function(){var aa=rec(b.dataset.aid);if(aa){aa.arbeiten=(aa.arbeiten||[]).filter(function(x){return x.id!==b.dataset.id});touch(aa,{now:true});if(aa.rechnung&&aa.rechnung.positionen&&syncPositionen(aa,false))rechnungChanged(aa);render()}},true);break;
        case 't-start':startTimer(e);rr();renderCaseBar();break;
    case 't-stop':{var _mt=svcStopMin(e);rr();renderCaseBar();break}
    case 't-reset':confirmDialog('Zeiterfassung zurücksetzen?','Die gemessene Arbeitszeit dieses Servicegangs wird gelöscht.','Zurücksetzen',function(){e.zeit.segs=[];e.zeit.korr=0;touch(e);rr();renderCaseBar()},true);break;
    case 'ansatz':e.zeit=e.zeit||{};e.zeit.ansatz=+b.dataset.v;e.zeit.ansatzKey=ansatzKeyFor(+b.dataset.v);touch(e,{keepStatus:true});rr();break;
    case 'w-anfahrt':wheelAnfahrt();break;
    case 'w-km':wheelKm();break;
    case 'w-korr':case 'w-zeit':wheelZeit();break;
    case 'w-zeit-dlg':closeDialog();S.section='zeit';renderRail();if(wideSE()&&document.getElementById('sec-zeit'))scrollToSec('zeit');else renderSection();wheelZeit();break;
    case 'zus-add':e.zusatz=e.zusatz||[];e.zusatz.push({text:'',preis:'',mw:'inkl'});touch(e);rr();break;
    case 'zus-del':{var _zi=+b.dataset.i;if(e.zusatz&&e.zusatz[_zi]){e.zusatz.splice(_zi,1);touch(e);rr()}break}
    case 'zus-unk':{var _zr=e.zusatz&&e.zusatz[+b.dataset.i];if(_zr){_zr.unbekannt=!_zr.unbekannt;if(_zr.unbekannt)_zr.preis='';touch(e);rr()}break}
    case 'zus-klein':e.zusatz=e.zusatz||[];e.zusatz.push({text:'Kleinmaterial',preis:kleinPreis(),mw:'inkl'});touch(e);rr();break;
    case 'zus-versand':versandRechner();break;
    case 'vs-add':{var vkg=num($('#vsKg')?$('#vsKg').value:'')||0,vdim=$('#vsDim')?$('#vsDim').value.trim():'',vp=versandPreis(vkg);
      e.zusatz=e.zusatz||[];e.zusatz.push({text:'Versandkosten'+(vkg?' ('+String(vkg).replace('.',DZ())+' kg'+(vdim?', '+vdim:'')+')':''),preis:String(vp),mw:'inkl'});touch(e);closeDialog();rr();toast('Versandkosten CHF '+chf(vp)+' übernommen');break}
    case 'k-notiz':{var _kn=b.dataset.eid?rec(b.dataset.eid):e;if(_kn){_kn.kosten=_kn.kosten||{};var kn=String(_kn.kosten.notiz||''),kv0=b.dataset.v;if(kn.indexOf(kv0)>=0)_kn.kosten.notiz=kn.replace(kv0,'').replace(/,\s*,/g,', ').replace(/^[\s,]+|[\s,]+$/g,'');else _kn.kosten.notiz=(kn.trim()?kn.trim().replace(/[\s,]+$/,'')+', ':'')+kv0;touch(_kn,{now:true})}if(S.view==='einsatz'){rr()}else{render()}break}
    case 'k-alle':{var _ka=b.dataset.eid?rec(b.dataset.eid):e;if(_ka){_ka.kosten=_ka.kosten||{};_ka.kosten.alle=b.dataset.v==='1';touch(_ka,{now:true})}if(S.view==='einsatz'){rr()}else{render()}break}
    case 'arb-ansatz':{var _aa=rec(b.dataset.eid);if(_aa){_aa.zeit=_aa.zeit||{};_aa.zeit.ansatz=+b.dataset.v;_aa.zeit.ansatzKey=ansatzKeyFor(+b.dataset.v);touch(_aa,{now:true});var _pa=auftragOf(_aa);if(_pa&&_pa.rechnung&&_pa.rechnung.positionen&&syncPositionen(_pa,false))rechnungChanged(_pa)}render();break}
    case 'schliesst':e.schliesstAuftrag=!e.schliesstAuftrag;touch(e);b.setAttribute('aria-pressed',String(!!e.schliesstAuftrag));break;
    case 'schliesst-dlg':e.schliesstAuftrag=!e.schliesstAuftrag;touch(e);closeDialog();abschlussDialog();break;
    case 'signer-name':e.signer=e.signer||{};e.signer.name=b.dataset.v;touch(e,{meta:true});rr();break;
    case 'field-show':{FIELDSHOW[b.dataset.k]=1;renderSection(true);setTimeout(function(){var _fe=$('#in-'+b.dataset.k);if(_fe)_fe.focus()},30);break}
    case 'vl-pick':vorlagePicker(b.dataset.typ,b.dataset.t);break;
    case 'vlpick-add':{var _vt=$('#vlpTa'),_tx=VLPICK&&vorlagen(VLPICK.typ)[+b.dataset.i];if(_vt&&_tx){_vt.value=(_vt.value.trim()?_vt.value.replace(/\s+$/,'')+'\n':'')+_tx;_vt.focus();_vt.setSelectionRange(_vt.value.length,_vt.value.length)}break}
    case 'vlpick-done':vlpickClose(true);break;
    case 'sign':Sig.open('kunde');break;
    case 'sr-preview':{var spE=b.dataset.e?rec(b.dataset.e):(S.view==='einsatz'?E():null);if(spE)previewDoc(auftragOf(spE),'servicerapport',spE,'Vorschau · '+SCHEMA[spE.type].long+' · '+egBez(spE));break}
    case 'sig-skip':confirmDialog('Ohne Unterschrift fortfahren?','Der Servicegang wird ohne Unterschrift des Kunden fortgesetzt. Das wird vermerkt und auf dem Formular festgehalten. Eine Unterschrift kann jederzeit nachgetragen werden.','Ohne Unterschrift',function(){e.ohneSig={at:Date.now(),by:userName()};logEvent(auftragOf(e),'Ohne Unterschrift fortgefahren bei '+egBez(e)+' (vermerkt von '+userName()+')');touch(e,{meta:true});abschlussDialog()});break;
    case 'sig-unskip':if(e.ohneSig){delete e.ohneSig;logEvent(auftragOf(e),'Vermerk „ohne Unterschrift“ bei '+egBez(e)+' zurückgenommen');touch(e,{meta:true});rr()}break;
    case 'unsign':confirmDialog('Unterschrift entfernen?','Die Unterschrift des Kunden wird gelöscht.','Entfernen',function(){delete e.sig.kunde;e.sig.changedAt=Date.now();logEvent(auftragOf(e),'Unterschrift für '+egBez(e)+' entfernt');touch(auftragOf(e),{meta:true});touch(e,{meta:true});rr()},true);break;
    case 'abschluss':abschlussDialog();break;
    case 'abschluss-ok':abschlussOk();break;
    /* Vorschläge */
    case 'sugg-toggle':{var bx=document.getElementById('sugg-'+b.dataset.k),inp0=$('[data-k="'+b.dataset.k+'"]');
      if(bx&&!bx.hidden&&bx.dataset.all==='1')bx.hidden=true;else if(inp0)showSugg(inp0,true);
      if(bx&&bx.hidden&&inp0&&!staffPool().length)toast('Noch keine Namen gespeichert');break}
    case 'sugg-pick':pickName(b.dataset.k,b.dataset.name);break;
    case 'sugg-hide':{var hn=hiddenNames(),nl=b.dataset.name.toLowerCase();if(hn.indexOf(nl)<0)hn.push(nl);lsSet('servicemappe.hiddenNames',JSON.stringify(hn));
      var bx2=document.getElementById('sugg-'+b.dataset.k),inp2=$('[data-k="'+b.dataset.k+'"]');if(inp2)showSugg(inp2,bx2&&bx2.dataset.all==='1');break}
    /* Daten, Sicherheit, Abgleich */
    case 'export-json':adminStep('Backup erstellen','Das Backup (Backup_….json) enthält alle Daten in einer Datei, verschlüsselt.','Erstellen',function(){exportJson();audit('Datenbank exportiert')});break;
    case 'export-total':closeDialog();adminStep('Totalexport','Der Totalexport ist unverschlüsselt und enthält alle Kundendaten.','Exportieren',function(){totalExport();markExport();audit('Totalexport erstellt')});break;
    case 'export-csv':adminStep('Auftragsliste exportieren','Die Tabelle ist unverschlüsselt.','Exportieren',function(){exportCsv();audit('Auftragsliste exportiert')});break;
    case 'export-ordner':closeDialog();adminStep('Ordner-Backup','Das Ordner-Backup enthält alle Daten. Teile davon sind lesbar und unverschlüsselt.','Weiter',function(){ordnerBackupDialog()});break;
    case 'ord-go':if(isAdmin())ordnerBackupGo();break;
    case 'ord-check':if(isAdmin())ordnerPruefen();break;
    case 'share-json':if(isAdmin())shareJson();break;
    case 'import':adminStep('Backup einpflegen','Die Datei Backup_….json wird übernommen und geprüft.','Weiter',function(){$('#importFile').value='';$('#importFile').click()});break;
    case 'lockmin':lsSet('servicemappe.lockMin',b.dataset.m);$$('[data-act="lockmin"]').forEach(function(y){y.setAttribute('aria-pressed',String(y.dataset.m===b.dataset.m))});break;
    case 'pw-change':pwDialog();break;
    case 'pw-save':savePw();break;
    case 'pw-eye':{var pi=document.getElementById(b.dataset.for);if(pi){var show=pi.type==='password';pi.type=show?'text':'password'}break}
    case 'unlock':doUnlock();break;
    case 'forgot':forgotDialog();break;
    case 'master-recover':masterRecoverDialog();break;
    case 'add-device':LOCK.page='add';renderLock();break;
    case 'add-new':LOCK.page='new';renderLock();break;
    case 'add-used':LOCK.fromLogin=false;LOCK.page='update';renderLock();break;
    case 'add-used-login':LOCK.fromLogin=true;LOCK.page='update';renderLock();break;
    case 'rescue-data':RESC_SKIP=true;LOCK.page='update';renderLock();break;
    case 'add-back':LOCK.page=((LOCK.page==='new'||LOCK.page==='update')&&!LOCK.fromLogin)?'add':null;LOCK.fromLogin=false;renderLock();break;
    case 'upd-go':updGo();break;
    case 'kv-nach':{var kn=rec(b.dataset.id);if(kn)docMailDialog(kn,'kv',{followup:true});break}
    case 'schul-open':schulOpenList();break;
    case 'anl-open':anlOpen();break;
    case 'anl-dl':anlLaden();break;
    case 'anl-dlg':anlDialog();break;
    case 'schul-show':schulShow(b.dataset.id);break;
    case 'schul-up':schulUpload();break;
    case 'schul-del':schulDel(b.dataset.id);break;
    case 'bgfam':setBg(b.dataset.v);prefSave();$$('.bgsw').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.v===bgNow()))});break;
    case 'fake-unlock':{(async function(){var _fp=($('#fkPw')||{}).value,_fe=$('#fkErr');if(await masterKeyOk(_fp)){lsSet('servicemappe.killTimer',String(Date.now()+10*3600000));renderKillTimer();return}if(_fe)_fe.textContent='Benutzername oder Passwort falsch.'})();break}
    case 'rescue-backup':rescueBackupDialog();break;
    case 'rescue-backup-go':rescueBackupGo();break;
    case 'rescue-choice-ja':rescueUploadDialog();break;
    case 'rescue-choice-nein':rescueFreshDialog();break;
    case 'rescue-upload-go':rescueUploadGo();break;
    case 'rescue-fresh-go':rescueFreshGo();break;
    case 'resc-login':RESC_SKIP=true;renderLock();break;
    case 'rescue-go':{(async function(){var rc=($('#rescIn')||{}).value,re=$('#rescErr');
      if(Throttle.wait('_rescue')){throttleCountdown('#rescErr','#rescGo','_rescue');return}
      if(await rescueOk(rc)){var wd=(WD.windowDays?WD.windowDays():30);lsSet('servicemappe.lzRescue',String(Date.now()+wd*86400000));try{localStorage.removeItem('servicemappe.lzRescueUntil')}catch(e){}Throttle.ok('_rescue');RESC_SKIP=true;toast('Gerät wiederhergestellt. Bitte als Admin anmelden und abgleichen.');renderLock()}
      else{Throttle.fail('_rescue');if(Throttle.wait('_rescue')){throttleCountdown('#rescErr','#rescGo','_rescue')}else if(re){re.textContent='Wiederherstellungsschlüssel stimmt nicht.'}}})();break}
    case 'reset-code':resetCodeDialog();break;
    case 'rcode-go':resetCodeGo();break;
    case 'master-ok':masterRecoverOk();break;
    case 'wipe-ask':wipeAsk();break;
    case 'wipe':wipeAll();break;
    case 'sync':openSyncDialog();break;
    case 'hint':{var tg=b.dataset.t,tv=b.dataset.v,cur0=String(e.f[tg]||'');if(cur0.indexOf(tv)>=0)e.f[tg]=cur0.replace(tv,'').replace(/\n{2,}/g,'\n').trim();else e.f[tg]=(cur0.trim()?cur0.trim()+'\n':'')+tv;touch(e);rr();break}
    case 'kv-fee':{a.kv=a.kv||{};var kf=b.dataset.v,sentF=!!a.kv.gesendetAt,stdF=kvGebStd(a);
    if(kf==='keep'){stay();break;}
    if(kf==='0'){a.kv.gebuehr=0;delete a.kv.gebAnsatz}
    else if(kf==='A'||kf==='B'){a.kv.gebAnsatz=kf;a.kv.gebuehr=sentF?kvGebArt(auftragArt(a),kf):null}
    else{delete a.kv.gebAnsatz;a.kv.gebuehr=sentF?stdF:null}
    logEvent(a,kf==='0'?'Kostenvoranschlag ohne Gebühr':'KV-Gebühr gewählt: '+(kf==='A'||kf==='B'?'Stundenansatz '+kf:'Standard'));touch(a,{now:true});if(a.rechnung&&a.rechnung.positionen)syncPositionen(a,false);stay();break;}
    case 'kv-antw':{a.kv=a.kv||{};var kvv=b.dataset.v;a.kv.antwort=kvv;a.kv.antwortAt=kvv?Date.now():null;logEvent(a,kvv?'Antwort des Kunden zum Kostenvoranschlag: '+kvAntwLabel(kvv,auftragArt(a)):'Antwort zum Kostenvoranschlag zurückgesetzt');touch(a,{now:true});kvAntwortRechnung(a,kvv);stay();
      if(kvv==='ausfuehrung'){if(kvGebuehrFuer(a)>0)toast('KV-Gebühr wird an die Reparatur angerechnet')}
      else if(kvv&&kvGebuehrFuer(a)>0&&a.status!=='abgeschlossen')confirmDialog('KV-Gebühr verrechnen?','Der Auftrag wird abgeschlossen. Die Gebühr von CHF '+kvGebuehrFuer(a)+' erscheint in der Schlussrechnung. Rücksendekosten kannst du dort als Position ergänzen.','Abschliessen',function(){closeAuftrag(a);render()});
      break}
    case 'anlage-add':anlageAdd(a,b.dataset.cam==='1');break;
    case 'anlage-open':{var x=(a.anlagen||[])[+b.dataset.i];if(!x)break;
      if(x.type==='application/pdf'){var xn=fnUn(a,+b.dataset.i,x.name)+'.pdf';datHolen(x.data).then(function(s){if(!s)throw 0;pdfPreview(dataUrlToBytes(s),x.name,xn)}).catch(function(){toast('Das PDF lässt sich hier nicht anzeigen.')});break}
      openDialog('<h2>'+esc(x.name)+'</h2><img '+datSrc(x.data)+' alt="" style="max-width:100%;border-radius:8px"><div class="foot"><button class="btn" data-act="dat-save" data-id="'+esc(a.id)+'" data-u="'+esc(x.id)+'">Speichern</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>');break}
    case 'anlage-del':var _ak=((a.anlagen||[])[+b.dataset.i]||{}).id;confirmDialog('Unterlage entfernen?','Das Foto bzw. Dokument wird aus dem Auftrag gelöscht.','Entfernen',function(){var _al=a.anlagen||[],_ai=+b.dataset.i;if(_ak){_ai=-1;for(var _j=0;_j<_al.length;_j++)if(_al[_j]&&_al[_j].id===_ak){_ai=_j;break}}var ua=_ai>=0?_al.splice(_ai,1)[0]:null;if(ua)logEvent(a,'Unterlage entfernt: '+ua.name);touch(a,{now:true});stay()},true);break;
    case 'fotos':fotoPick(a);break;
    case 'foto-del':{var fa=a.fotos.splice(+b.dataset.i,1)[0];if(fa)logEvent(a,'Foto aus der Liste entfernt: '+fa.name);}touch(a,{meta:true});stay();break;
    case 'sync-disconnect':Peer.close(true);Sync.set('idle');toast('Verbindung getrennt');break;
  }
});
function nfAfterPick(){
  if(NF.kind==='kunde-only'){closeDialog();go('kunde',{id:NF.kundeId});return}
  if(NF.kind==='assign'){var a=rec(NF.auftragId);if(a.kundeId!==NF.kundeId)logEvent(a,'Kunde zugeordnet: '+kName(rec(NF.kundeId)));a.kundeId=NF.kundeId;touch(a);closeDialog();render();toast('Kunde zugeordnet');return}
  nfDetails();
}

