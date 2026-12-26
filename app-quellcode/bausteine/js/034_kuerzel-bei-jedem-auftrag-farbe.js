/* ---------- Kürzel bei jedem Auftrag: Farbe und Kürzel des Erstellers, beim Admin ein Symbol ---------- */
var UC_ADM=['#8A6A2F','#E0C27A'];
ucWer=function(a){return (a&&a.createdBy)||''};
ucStyle=function(a){var u=ucWer(a);if(!u)return '';var c=userIstAdmin(u,a.createdByName)?UC_ADM:(function(i){return i<0?null:UC_PAL[i]})(ucIndex(u));return c?' style="--ucl:'+c[0]+';--ucd:'+c[1]+'"':''};
ucChip=function(a){if(!a||!a.createdBy)return '';var n=String(a.createdByName||'').trim();
  if(userIstAdmin(a.createdBy,n))return '<i class="ucchip adm" title="Erfasst von Admin" aria-label="Erfasst von Admin">'+I.shield+'</i>';
  var u=rec(a.createdBy);if(u&&u.deleted)u=null;var kz=(u?userKz(u):'')||kzRein(a.createdByKz)||kzAusName(n)||'?',i=ucIndex(a.createdBy),nm=(u&&u.name)||n||'?';
  return '<i class="ucchip" title="Erfasst von '+esc(nm)+'" aria-label="Erfasst von '+esc(nm)+'"'+(i>=0?' style="--ucl:'+UC_PAL[i][0]+';--ucd:'+UC_PAL[i][1]+'"':'')+'>'+esc(kz)+'</i>'};

/* ---------- Admin: Ordner und Unterseiten ---------- */
var ADM_DIRS={ma:{t:'Mitarbeiter',ic:'users'},auf:{t:'Aufträge & Bestellungen',ic:'clip'},kun:{t:'Kunden',ic:'mail'},rw:{t:'Rechnungswesen',ic:'invoice'},fin:{t:'Bilanz & Firma',ic:'grid'},dat:{t:'Daten & Archiv',ic:'db'}};
var ADM_TOP=['sprache','ma','auf','kun','geraete','rw','fin','produkte','auswertung','dat','codes'];
function admTileBtn(x){return '<button type="button" class="admtile" data-act="adm-tile" data-t="'+x.id+'"><span class="ati">'+(I[x.ic]||'')+'</span><span class="att"><b>'+esc(x.t)+'</b>'+(x.s?'<span class="ats">'+esc(x.s)+'</span>':'')+'</span>'+(x.n?'<i class="nb atn">'+x.n+'</i>':'')+'</button>'}
function admDirBtn(id,L){var d=ADM_DIRS[id],n=L.reduce(function(s,x){return s+(+x.n||0)},0);
  return '<button type="button" class="admtile dir" data-act="adm-dir" data-d="'+id+'"><span class="ati">'+(I[d.ic]||'')+'</span><span class="att"><b>'+esc(d.t)+'</b><span class="ats">'+esc(L.map(function(x){return x.t}).join(' · '))+'</span></span>'+(n?'<i class="nb atn">'+n+'</i>':'')+'<span class="atdir">'+L.length+' Bereiche'+I.chevR+'</span></button>'}
admTilesHTML=function(head,T){if(typeof SU!=='undefined')SU.T=T;
  var sub=S.admSub,t=sub?T.filter(function(x){return x.id===sub})[0]:null;
  if(t){var d=t.dir?ADM_DIRS[t.dir]:null;S.admDir=t.dir||null;
    return head+'<div class="admsub"><button type="button" class="btn admback" data-act="adm-back">'+I.back+esc(d?d.t:'Admin')+'</button><div class="admcrumb">'+(d?'<span>'+esc(d.t)+'</span>':'')+'<h2>'+esc(t.t)+'</h2></div></div>'+
      (t.id==='protokoll'?admProtHTML():(t.id==='bilanz'?bilanzHTML():(t.id==='geraete'?'<div class="agwrap">'+t.html+'</div>':'<div class="setgrid">'+admBo(t.html)+'</div>')))}
  S.admSub=null;
  if(S.admDir&&ADM_DIRS[S.admDir]){var dd=ADM_DIRS[S.admDir],L=T.filter(function(x){return x.dir===S.admDir});
    return head+'<div class="admsub"><button type="button" class="btn admback" data-act="adm-back">'+I.back+'Admin</button><div class="admcrumb"><h2>'+esc(dd.t)+'</h2></div></div><div class="admtiles">'+L.map(admTileBtn).join('')+'</div>'}
  S.admDir=null;
  return head+admNotifHTML()+'<div class="admtiles">'+ADM_TOP.map(function(id){if(ADM_DIRS[id])return admDirBtn(id,T.filter(function(x){return x.dir===id}));var x=T.filter(function(y){return y.id===id})[0];return x?admTileBtn(x):''}).join('')+'</div>'};
function admNav(dir,sub,push){S.admDir=dir||null;S.admSub=sub||null;if(push)histPush('adm');render();scrollTopAll()}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled)return;var act=b.dataset.act;
  if(act==='gen-wipe'){genWipe();return}
  if(!Auth.unlocked)return;
  if(act==='adm-dir'){admNav(b.dataset.d||null,null,!!b.dataset.d);return}
  if(act==='adm-back'){if(HIST.on&&history.state&&history.state.app==='adm'){history.back();return}if(S.admSub)admNav(S.admDir,null,false);else admNav(null,null,false);return}
});

/* ---------- Abgleich & Geräte: Abgleich oben, Geräte unten ---------- */
function agRow(l,v,cls){return '<div class="agrow'+(cls?' '+cls:'')+'"><span>'+esc(l)+'</span><b>'+v+'</b></div>'}
function admGerHTML(){
  var l=SyncLog.list(),last=l.length?l[0]:null,p=Sync.pending(),prim=primaryId(),istP=isPrimary(),ist2=primaryId2()===Dev.id(),be=lastExportAt(),dps=daysSincePrimarySync();
  var h='<div class="card agcard"><h2><span class="agic">'+I.sync+'</span>Abgleich</h2>'+
    '<div class="agstat">'+agRow('Letzter Abgleich',last?'mit „'+esc(last.name)+'“ · '+esc(fmtStamp(last.last)):'noch nie',last?'':'warn')+
      (l.length?agRow('Seither geändert',p?p+(p===1?' Änderung':' Änderungen')+' noch nicht gesendet':'alles gesendet',p?'warn':'ok'):'')+
      (prim?(istP?agRow('Backup (Hauptgerät)',be?esc(fmtStamp(be))+' · '+vorTagen(daysSince(be)):'noch keins',(!be||daysSince(be)>bkFrist())?'warn':'ok'):
        agRow('Mit dem Hauptgerät',dps<9999?vorTagen(dps):'noch nie',dps>7?'warn':'ok')):'')+'</div>'+
    '<div class="actions"><button class="btn primary" data-act="sync">'+I.sync+'Jetzt abgleichen</button>'+(istP?'<button class="btn" data-act="backup-now">'+I.json+'Backup erstellen</button>':'')+'</div>'+
    '<p class="hint" style="margin:10px 0 0">'+(istP?(aubAn()?'':'Auf dem Hauptgerät mindestens 1x pro Woche ein Backup erstellen.'):(prim?'Mindestens 1x pro Woche mit dem Hauptgerät abgleichen.':'Geräte auf denselben Stand bringen: per Datei oder QR-Code.'))+'</p>'+
    (l.length?'<details class="agdet"><summary>Abgeglichene Geräte ('+l.length+')</summary>'+syncLogHTML()+'</details>':'')+
    (prim?exbInfoHTML():'')+'</div>';
  h+='<div class="card agcard"><h2><span class="agic">'+I.tablet+'</span>Geräte</h2>'+
    '<div class="agdev"><span class="agdev-ic">'+I.phone+'</span><span class="agdev-t"><b>'+esc(Dev.label())+'</b><span>Dieses Gerät · '+esc(browserName())+(istP?' · Hauptgerät (Gerät 1)':(ist2?' · Gerät 2':''))+'</span></span><button type="button" class="btn sm" data-act="dev-rename">Name / Nr.</button></div>'+
    '<div class="agdev"><span class="agdev-ic">'+I.key+'</span><span class="agdev-t"><b>Hauptgerät (Gerät 1)</b><span>'+(prim?(istP?'Dieses Gerät':'„'+esc(primaryName())+'“'):'Noch nicht festgelegt')+'</span></span></div>'+
    (function(){var p2=primaryId2(),z2=maxAdminDevices()>=2&&prim!==Dev.id()&&!ist2,k='';   /* ab 1.81: Knopf nur, solange Gerät 1 bzw. 2 nicht festgelegt ist */
      if(!prim)k+='<button class="btn" data-act="primary-set">Als Gerät 1 festlegen</button>';if(z2&&!p2)k+='<button class="btn" data-act="primary-set-2">Als Gerät 2 festlegen</button>';
      var w='';if(prim&&prim!==Dev.id())w+='<button class="btn sm" data-act="primary-set">Dieses Gerät als Gerät 1 festlegen</button>';if(z2&&p2)w+='<button class="btn sm" data-act="primary-set-2">Dieses Gerät als Gerät 2 festlegen</button>';
      return (k?'<div class="actions" style="margin-top:12px">'+k+'</div>':'')+(w?'<details class="agwechsel"><summary>Gerät 1 oder 2 wechseln</summary><p class="hint">Nur wenn das bisherige Gerät ersetzt wird.</p><div class="actions">'+w+'</div></details>':'')})()+
    '<h3 class="sub3" style="margin-top:20px">Neuer Mitarbeiter</h3>'+aufnKarteHTML()+
    '<h3 class="sub3" style="margin-top:20px">Neue Version</h3><p class="hint" style="margin:0 0 10px">Neue Versionen immer hier installieren.'+qh('Die Daten liegen in diesem Browser, getrennt nach dem Ort der Datei. Neue Versionen darum hier installieren, nicht als neue Datei öffnen.')+'</p><div class="actions"><button class="btn" data-act="app-upd">'+I.upload+'Neue Version installieren</button></div></div>';
  return h}
/* Jeder Weg, der den Speicher leert, setzt den Marker gleich wieder: was danach entsteht, gehört zu dieser Version */
var dbWriteV133=DB.write;
DB.write=function(ops){if(Array.isArray(ops)&&ops.some(function(o){return o&&o.store==='meta'&&o.clear}))ops=ops.concat([{store:'meta',put:{k:'gen',v:DATA_GEN,at:Date.now()}}]);return dbWriteV133.call(this,ops)};
/* ===================== ab 1.35 =====================
   Abrechnung (Kostenvoranschlag, KV-Gebühr bezahlt, Reparieren bis max., Garantie, Kulanz) nur noch im Auftrag:
   Menü ⋯ oben rechts bzw. Statusbalken. Pflicht vor jedem Abschluss. Laufende Formulare zeigen sie nicht mehr.
   Menü ⋯ mit «Administrativ/Docs» (Reiter), Kilometer gestrichen. */
I.folder='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
var ADM_DOCS='Administrativ/Docs';
var ABR_DANACH=null;
function abrRoh(a){return (a&&a.abr)||{}}
function abrKvEnt(a){var r=abrRoh(a);if(r.kvEnt==='ja'||r.kvEnt==='nein')return r.kvEnt;return null}
function abrKvGeb(a){try{return +kvGebuehrFuer(a)||0}catch(e){return 0}}
function abrMaxBetrag(a,f){var r=abrRoh(a),v=String(r.max==null?'':r.max).trim();if(!v&&f&&r.max==null)v=String(f.sa_max||'').trim();return v}
function abrMaxX(a,f){if(abrMaxBetrag(a,f))return true;var r=abrRoh(a);return r.max==null&&!!(f&&f.sa_max_x===true)}
function abrKvBezahlt(a,f){var r=abrRoh(a);if(r.kvBez===true||r.kvBez===false)return r.kvBez;return !!(f&&f.sa_kvbez===true)}
/* Was vor dem Abschluss fehlt (nur Serviceaufträge) */
function abrPflicht(a){var m=[];if(!a||a.kind!=='auftrag'||!istService(a))return m;
  var r=abrRoh(a),b=abrOf(a);
  if(!r.gewaehlt){m.push('Wer bezahlt: Rechnung, Garantie oder Kulanz');return m}
  if(b.art==='rechnung'){var ke=abrKvEnt(a);if(!ke)m.push('Kostenvoranschlag: ja oder nein');else if(ke==='ja'&&abrKvGeb(a)>0&&r.kvBez!==true&&r.kvBez!==false)m.push('KV-Gebühr: bezahlt oder offen')}
  else if(b.art==='garantie'){if(!String((b.g||{}).kauf||'').trim())m.push('Garantie: Kaufdatum')}
  else if(b.art==='kulanz'){if(!String((b.k||{}).grund||'').trim())m.push('Kulanz: Grund');if(!String((b.k||{}).von||'').trim())m.push('Kulanz: bewilligt von')}
  return m}
function abrPfHTML(a){var pf=abrPflicht(a);if(!pf.length)return '';
  return '<div class="note warn abrpf"><b>Vor dem Abschluss ausfüllen</b><ul>'+pf.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div>'}
function abrPfNeu(a){var el=$('#abrPf');if(el)el.innerHTML=abrPfHTML(a)}
/* Wählt jemand die Art, gilt sie als festgelegt */
var abrSetV134=abrSet;
abrSet=function(a,patch){if(patch&&('art' in patch))patch.gewaehlt=true;return abrSetV134.apply(this,arguments)};
/* Blatt «Auftrag»: Abrechnung, Status und Administrativ/Docs */
abrDetHTML=function(a){var b=abrOf(a),r=abrRoh(a),vk=a.art==='verkauf'&&!einsaetzeOf(a).length,h='<div class="abrdet">';
  function leer(k){var p=k.split('.');return !String(((b[p[0]]||{})[p[1]])||'').trim()}
  function fld(k,l,typ,ph,pf){var p=k.split('.'),v=(b[p[0]]||{})[p[1]]||'';return '<label class="fld'+(pf&&leer(k)?' pf':'')+'"><span class="lab">'+l+(pf?' <i class="pfm" title="Pflicht vor dem Abschluss">*</i>':'')+'</span><input type="'+(typ||'text')+'" data-abrf="'+k+'" value="'+esc(v)+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+' autocomplete="off"></label>'}
  function seg(lab,act,opts,cur,pf){return '<div class="grp abrseg'+(pf&&cur==null?' pf':'')+'"><span class="lab">'+lab+(pf?' <i class="pfm" title="Pflicht vor dem Abschluss">*</i>':'')+'</span><div class="seg" role="group" aria-label="'+esc(lab)+'">'+opts.map(function(o){return '<button type="button" data-act="'+act+'" data-v="'+o[0]+'" aria-pressed="'+(cur===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>'}
  if(!r.gewaehlt&&istService(a))return h+'<p class="hint" style="margin:6px 0 0">Bitte wählen, wer bezahlt. Danach erscheinen die passenden Angaben.</p></div>';
  if(b.art==='garantie'){
    h+='<p class="hint" style="margin:0 0 8px">Keine Kosten für den Kunden. Ein Kostenvoranschlag ist nicht nötig.</p>'+
      '<div class="grid">'+fld('g.kauf','Kaufdatum','date','',true)+fld('g.beleg','Kaufbeleg oder Händler','text','z. B. Rechnung 2024-118')+'</div>'+
      '<div class="stack">'+fld('g.fall','Garantiefall','text','Was ist defekt?')+'</div>'+
      '<div class="abrbc"><label class="chkrow"><input type="checkbox" data-abrc="garverl"'+(b.garverl?' checked':'')+'><span>Garantieverlängerung registriert (5 Jahre)</span></label>'+qh(GARVERL_TIP)+'</div>'+
      '<p class="hint" id="abrGb" style="margin:4px 0 0">'+esc(garantieBisText(a))+'</p>';
  }else if(b.art==='kulanz'){
    h+='<p class="hint" style="margin:0 0 8px">Freiwillig, keine Kosten für den Kunden. Ein Kostenvoranschlag ist nicht nötig.</p>'+
      '<div class="grid">'+fld('k.grund','Grund / Bemerkungen','text','z. B. Garantie knapp abgelaufen',true)+fld('k.von','Bewilligt von','text','Name',true)+'</div>';
  }else{
    h+='<p class="hint" style="margin:0 0 6px">Der Kunde bezahlt Arbeit und Material.</p>';
    if(!vk){var ke=abrKvEnt(a),g=abrKvGeb(a),svc=istService(a);
      h+=seg('Kostenvoranschlag','abr-kv',[['nein','Nein'],['ja','Ja, Kunde will einen']],ke,svc);
      if(ke==='ja'){
        h+=g>0?'<p class="hint" style="margin:2px 0 8px">KV-Gebühr CHF '+esc(chf(g))+' inkl. MWST. Bei Ausführung wird sie angerechnet.</p>'+
            seg('KV-Gebühr','abr-kvbez',[['0','Offen'],['1','Bezahlt']],r.kvBez===true?'1':(r.kvBez===false?'0':null),svc):
          '<p class="hint" style="margin:2px 0 8px">Ohne KV-Gebühr.</p>';
      }
      h+='<label class="fld"><span class="lab">Reparieren bis max. CHF <span class="hint">(freiwillig)</span></span><input data-abrm="max" inputmode="decimal" value="'+esc(r.max==null?'':r.max)+'" placeholder="z. B. 450" autocomplete="off"></label>';
    }
  }
  return h+'</div>'};
abrInnerHTML=function(a){var b=abrOf(a),r=abrRoh(a),vk=a.art==='verkauf'&&!einsaetzeOf(a).length,svc=istService(a),st=auftragStatus(a),kvWeg=kvEntfaellt(a);
  function mi(o){return '<button type="button" data-act="'+o.act+'"'+(o.v?' data-v="'+o.v+'"':'')+(o.dis?' disabled':'')+'>'+o.ic+'<div>'+o.t+'<span>'+esc(o.sub)+'</span></div>'+(o.val?'<em class="mval">'+esc(o.val)+'</em>':'')+'</button>'}
  var nd=notizenZahl(a)+aktiveDocs(a).length;
  return '<h2>Auftrag</h2><p class="abrsub">'+esc(ART[auftragArt(a)]||'Auftrag')+(a.nr?' · '+esc(a.nr):'')+' · Abrechnung und Status</p>'+
    '<div id="abrPf">'+abrPfHTML(a)+'</div>'+
    '<div class="grp" style="margin:0"><span class="lab">Wer bezahlt?'+(svc?' <i class="pfm" title="Pflicht vor dem Abschluss">*</i>':'')+'</span><div class="seg" role="group" aria-label="Wer bezahlt?">'+['rechnung','garantie','kulanz'].map(function(x){return '<button type="button" data-act="abr-art" data-v="'+x+'" aria-pressed="'+((r.gewaehlt||!svc)&&b.art===x)+'">'+ABR_ART[x]+'</button>'}).join('')+'</div></div>'+
    abrDetHTML(a)+
    '<div class="menu abrmenu">'+
      mi({act:'abr-go',v:'arbeit',ic:I.clock||I.pen,t:'Aufwand',sub:svc?'Arbeitszeit, Ansatz, Material und Kosten':'Erst mit einem Servicegang',val:svc?fmtHM(arbSumme(a).t)+' h':'',dis:!svc})+
      mi({act:'abr-go',v:'kv',ic:I.doc,t:'Kostenvoranschlag',sub:vk?'Nicht bei einem Verkauf':(kvWeg?'Nicht nötig bei '+ABR_ART[b.art]:(b.kva?'Der Kunde will die Kosten vorher kennen':'Kosten vorher schriftlich bestätigen')),val:(vk||kvWeg)?'':kvStandText(a),dis:vk||kvWeg})+
      mi({act:'abr-go',v:'rech',ic:I.invoice,t:'Rechnung',sub:'Positionen, Versand und Zahlung',val:reStandText(a)})+
      mi({act:'abr-status',ic:I.check,t:'Status',sub:STATUS_TIP[st]||'',val:STATUS_LABEL[st]})+
      (ABR_ADM?mi({act:'abr-adm',ic:I.folder,t:ADM_DOCS,sub:'Notizen, Kundenanfrage, Erste Übersicht, Dokumente, Kunde, Archiv, Löschen',val:nd?String(nd):''}):'')+
    '</div><div class="foot"><button class="btn primary" data-act="abr-fertig">Fertig</button></div>'};
/* Menü ⋯ oben rechts im Auftrag = dasselbe Blatt */
auftragMenu=function(){var a=A();if(a)abrMenu(a)};
/* Übersicht: Zeile «Abrechnung» mit Hinweis, wenn noch etwas fehlt */
abrechnungZeileHTML=function(a){var b=abrOf(a),r=abrRoh(a),pf=abrPflicht(a),txt;
  if(!r.gewaehlt&&istService(a))txt='<b>Abrechnung:</b> noch festlegen';
  else{var mx=abrMaxBetrag(a);txt='<b>Abrechnung:</b> '+esc(abrLabel(a))+(b.art==='rechnung'&&abrKvEnt(a)==='ja'?' · KV verlangt'+(r.kvBez===true?', Gebühr bezahlt':''):'')+(b.art==='rechnung'&&mx?' · bis max. CHF '+esc(mx):'')}
  return '<div class="abrz'+(pf.length?' pf':'')+'"><span>'+txt+(pf.length?'<small>Vor dem Abschluss ausfüllen</small>':'')+'</span><button type="button" class="btn sm" data-act="abr-menu">'+(pf.length?'Ausfüllen':'Ändern')+'</button></div>'};
/* Eingaben im Blatt */
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.dataset)return;var a=rec(ABR_AID);if(!a)return;
  if(t.dataset.abrm!=null){var b=abrFix(a);b[t.dataset.abrm]=String(t.value||'').trim();b.at=Date.now();touch(a)}
  if(t.dataset.abrm!=null||t.dataset.abrf!=null){var l=t.closest('.fld');if(l&&l.classList.contains('pf')&&String(t.value||'').trim())l.classList.remove('pf');abrPfNeu(a)}});
/* KV-Gebühr bereits bezahlt: Abzug in der Schlussrechnung */
var kvZeilenV134=kvZeilen;
kvZeilen=function(a){var out=kvZeilenV134.apply(this,arguments);try{var r=abrRoh(a),b=abrOf(a);
  if(b.art==='rechnung'&&abrKvEnt(a)==='ja'&&r.kvBez===true&&!kvEntfaellt(a)){var g=abrKvGeb(a);if(g>0)out.push({key:'kv:bez',text:'KV-Gebühr bereits bezahlt',menge:1,einheit:'Pauschal',preis:-g,unbekannt:false,mw:'leist'})}}catch(e){console.warn(e)}return out};
/* Pflicht vor dem Abschluss: Servicegang */
var abschlussDialogV134=abschlussDialog;
abschlussDialog=function(){var e=E(),a=e?auftragOf(e):null,pf=a?abrPflicht(a):[];
  var r=abschlussDialogV134.apply(this,arguments);
  if(pf.length){var ko=$('#abKo');if(ko){var d=document.createElement('div');d.className='note warn abrpf';d.id='abPf';
      d.innerHTML='<b>Vor dem Abschluss: Abrechnung des Auftrags ausfüllen</b><ul>'+pf.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul><div class="actions" style="margin-top:8px"><button type="button" class="btn primary" data-act="abr-pflicht">'+I.invoice+'Abrechnung ausfüllen</button></div>';
      ko.parentNode.insertBefore(d,ko)}
    var ok=document.querySelector('#scrim [data-act="abschluss-ok"]');if(ok){ok.disabled=true;ok.title='Erst die Abrechnung ausfüllen'}}
  return r};
var abschlussOkV134=abschlussOk;
abschlussOk=async function(){var e=E(),a=e?auftragOf(e):null;if(a&&abrPflicht(a).length){abschlussDialog();toast('Zuerst die Abrechnung des Auftrags ausfüllen');return}return abschlussOkV134.apply(this,arguments)};
/* Pflicht vor dem Abschluss: Auftrag (Knopf, Rechnung «verrechnet», KV abgelehnt) */
var closeAuftragDialogV134=closeAuftragDialog;
closeAuftragDialog=function(a){if(a&&abrPflicht(a).length){ABR_DANACH=function(){if(!abrPflicht(a).length)closeAuftragDialogV134(a)};closeDialog();abrMenu(a);toast('Vor dem Abschluss die Abrechnung ausfüllen');return}return closeAuftragDialogV134.apply(this,arguments)};
var closeAuftragV134=closeAuftrag;
closeAuftrag=function(a,via){if(a&&abrPflicht(a).length){
    ABR_DANACH=function(){if(!abrPflicht(a).length&&a.status!=='abgeschlossen'){closeAuftragV134(a,via);try{render()}catch(e){}toast('Auftrag abgeschlossen')}};
    setTimeout(function(){closeDialog();abrMenu(a);toast('Vor dem Abschluss die Abrechnung ausfüllen')},0);return false}
  return closeAuftragV134.apply(this,arguments)};
/* Laufende Formulare: keine Abrechnung mehr */
var itemHTMLV134=itemHTML;
itemHTML=function(e,it){if(it&&it.id==='abrechnung')return '';return itemHTMLV134.apply(this,arguments)};
if(typeof SA_ITEM==='object')SA_ITEM.sakv=function(){return ''};
(function(){
  var D={SR:'Datum, Techniker und Einsatzort.',WR:'Eingang in der Werkstatt und Techniker.'};
  ['SR','WR'].forEach(function(t){(((SCHEMA[t]||{}).sections)||[]).forEach(function(s){if(s.id==='auftrag'&&/Abrechnung/.test(s.d||''))s.d=D[t]})});
  var sf=(SCHEMA.SF||{}).sections||[];sf.forEach(function(s){if(s.items)s.items=s.items.filter(function(it){return !(it&&it.type==='sub'&&it.t==='Kosten')})});
  /* Kilometer gestrichen: die Anfahrt ist als Zeit erfasst */
  Object.keys(SCHEMA).forEach(function(t){(((SCHEMA[t]||{}).sections)||[]).forEach(function(s){if(Array.isArray(s.items))s.items=s.items.filter(function(it){return !(it&&it.type==='km')})})});
})();
kmFeldHTML=function(){return ''};
/* Auftragsinfos (PDF): Abrechnung aus dem Auftrag */
if(typeof SA_INFO==='object')SA_INFO.sakv=function(e,it,P){var a=auftragOf(e),b=abrOf(a),f=e.f||{},o=[],mx=abrMaxBetrag(a,f);
  o.push('Abrechnung: '+abrLabel(a));if(b.art==='rechnung'){if(b.kva)o.push('Kostenvoranschlag');if(abrKvBezahlt(a,f))o.push('KV bezahlt');if(abrMaxX(a,f))o.push('Reparieren bis max CHF '+mx)}
  if(b.art==='kulanz'&&b.k&&b.k.grund)o.push('Kulanz: '+b.k.grund);P.push(['Kosten',o.join(', ')])};

/* Reiter «Administrativ/Docs»: die bisherigen Punkte aus dem Menü ⋯ und alle Dokumente */
[ASEC,ASEC_VK,ASEC_BE].forEach(function(L){L.forEach(function(x){if(x[0]==='docs')x[1]=ADM_DOCS})});
function admDocsKarteHTML(a){var arch=!!a.archiviert,k=kundeOf(a);
  function mi(o){return '<button type="button"'+(o.cls?' class="'+o.cls+'"':'')+' data-act="'+o.act+'"'+(o.id?' data-id="'+esc(o.id)+'"':'')+(o.dis?' disabled':'')+'>'+o.ic+'<div>'+o.t+(o.sub?'<span>'+esc(o.sub)+'</span>':'')+'</div>'+(o.val!=null&&o.val!==''?'<em class="mval">'+esc(o.val)+'</em>':'')+'</button>'}
  var archGrund=arch?(isAdmin()?'':'Nur Admin'):(a.status!=='abgeschlossen'?'Erst nach dem Abschluss':(!pDelete()?'Nicht für Lehrlinge':(archivierbar(a)?'':(!reBezahlt(a.rechnung)?'Erst wenn bezahlt':(fgOffen(a)?'Freigabe noch offen':'Nicht möglich')))));
  var delOk=isAdmin()||canQuickDelete(a);
  return '<div class="card admdocs"><h2>Administrativ</h2><div class="menu">'+
    mi({act:'a-notizen',ic:I.pen,t:'Notizen',sub:'Intern, mit Person und Zeit',val:String(notizenZahl(a))})+
    mi({act:'a-anfrage',ic:I.phone,t:'Kundenanfrage',sub:a.anfrage?'Text, Quelle und PDF':'Noch keine erfasst',val:a.anfrage?anfQuelle(a):''})+
    mi({act:'eu-new-from',id:a.id,ic:I.doc,t:'Erste Übersicht',sub:'Unverbindliche Kostenschätzung erstellen'})+
    mi({act:'a-kunde-wechseln',ic:I.users,t:'Kunde wechseln',sub:k?'Anderen Kunden zuordnen':'Kunden zuordnen'})+
    mi({act:arch?'a-unarchiv':'a-archiv',ic:I.box,t:'Archiv',sub:archGrund||(arch?'Aus dem Archiv holen':'Archivieren, in den Profilen ausblenden'),val:arch?'archiviert':'aktiv',dis:!!archGrund})+
    mi({act:isAdmin()?'a-delete':'a-quickdel',cls:'danger',ic:I.trash,t:'Auftrag löschen',sub:isAdmin()?'Mit allen Servicegängen, auf allen Geräten':(canQuickDelete(a)?'Nur in den ersten 10 Minuten':'Nur Admin'),dis:!delOk})+
    '</div></div>'}
var docsHTMLV134=docsHTML;
docsHTML=function(a){var h=docsHTMLV134.apply(this,arguments);
  if(S.view==='auftrag'&&S.asec==='docs'&&a&&a.kind==='auftrag'&&A()&&A().id===a.id)h=admDocsKarteHTML(a)+h;return h};

/* Menü ⋯ im Servicegang: Abrechnung des Auftrags, Formular ansehen, Administrativ/Docs */
function sgMenu135(e){var a=auftragOf(e),pf=a?abrPflicht(a):[];
  function mi(act,ic,t,sub,val,extra){return '<button type="button" data-act="'+act+'"'+(extra||'')+'>'+ic+'<div>'+t+'<span>'+esc(sub)+'</span></div>'+(val?'<em class="mval">'+esc(val)+'</em>':'')+'</button>'}
  openDialog('<h2>'+egBez(e)+'</h2><div class="menu">'+
    mi('abr-menu',I.invoice,'Abrechnung des Auftrags',pf.length?'Vor dem Abschluss ausfüllen':'Wer bezahlt, Kostenvoranschlag, Status',a?(abrRoh(a).gewaehlt||!istService(a)?abrLabel(a):'offen'):'')+
    mi('e-ansehen',I.eye,'Formular ansehen','Vorschau im Vollbild','',' data-e="'+e.id+'"')+
    mi('e-admdocs',I.folder,ADM_DOCS,'Formular als PDF, Auftragsinfos, Infoblatt, Wieder bearbeiten, Löschen','')+
    '</div><div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>')}
function sgAdmDocs135(e){var _sig=!!(e.sig&&e.sig.kunde),_erl=e.status==='erledigt';
  openDialog('<h2>'+ADM_DOCS+'</h2><p class="abrsub">'+egBez(e)+'</p><div class="menu">'+
    '<button data-act="doc-make" data-typ="servicerapport" data-e="'+e.id+'">'+I.pdf+'<div>Formular als PDF<span>Wird im Auftrag unter '+ADM_DOCS+' gespeichert</span></div></button>'+
    '<button data-act="doc-make" data-typ="auftragsinfos" data-e="'+e.id+'">'+I.pdf+'<div>Auftragsinfos als PDF<span>Alle erfassten Angaben, ohne leere Felder</span></div></button>'+
    '<button data-act="doc-make" data-typ="infoblatt" data-e="'+e.id+'"'+(_sig?'':' disabled')+'>'+I.pdf+'<div>Infoblatt für den Kunden<span>'+(_sig?'Unverbindliche Zusammenfassung':'Erst nach der Unterschrift')+'</span></div></button>'+
    '<button data-act="e-reopen"'+(_erl?'':' disabled')+'>'+I.pen+'<div>Wieder bearbeiten<span>'+(_erl?'Abgeschlossenen Servicegang öffnen':'Erst wenn abgeschlossen')+'</span></div></button>'+
    '<button class="danger" data-act="e-delete">'+I.trash+'<div>Servicegang löschen<span>Auf allen Geräten</span></div></button></div>'+
    '<div class="foot"><button class="btn" data-act="e-menu">Zurück</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b)return;var act=b.dataset.act;
  if(act==='abr-kv'||act==='abr-kvbez'){var a=rec(ABR_AID);if(!a)return;
    if(act==='abr-kv'){var ja=b.dataset.v==='ja';abrSet(a,{kvEnt:ja?'ja':'nein',kva:ja})}
    else{var bz=b.dataset.v==='1';abrSet(a,{kvBez:bz,kvBezAt:Date.now()});logEvent(a,bz?'KV-Gebühr bezahlt':'KV-Gebühr offen')}
    abrNeu(a);return}
  if(act==='abr-fertig'){closeDialog();var f=ABR_DANACH;ABR_DANACH=null;if(f)f();else{try{stay()}catch(e){}}return}
  if(act==='abr-adm'){var a2=rec(ABR_AID);ABR_DANACH=null;closeDialog();if(!a2)return;if(S.view==='auftrag'&&S.id===a2.id){S.asec='docs';renderAuftrag();scrollTopAll()}else go('auftrag',{id:a2.id,asec:'docs'});return}
  if(act==='abr-pflicht'){var e=E(),a3=e?auftragOf(e):null;if(!a3)return;ABR_DANACH=function(){if(S.view==='einsatz'&&E())abschlussDialog()};closeDialog();abrMenu(a3);return}
  if(act==='e-ansehen'){var e2=b.dataset.e?rec(b.dataset.e):(S.view==='einsatz'?E():null);closeDialog();if(e2)previewDoc(auftragOf(e2),'servicerapport',e2,'Vorschau · '+SCHEMA[e2.type].long+' · '+egBez(e2));return}
  if(act==='e-admdocs'){var e3=S.view==='einsatz'?E():null;if(e3)sgAdmDocs135(e3);return}
});
/* Statusbalken: noch keine Abrechnung gewählt → «Abr. offen» */
var sbarInnerHTMLV134=sbarInnerHTML;
sbarInnerHTML=function(a,st){var h=sbarInnerHTMLV134.apply(this,arguments);
  if(a&&a.kind==='auftrag'&&istService(a)&&!abrRoh(a).gewaehlt)h=h.replace(/<span class="sb-abr[^"]*">[\s\S]*?<\/span><i/,'<span class="sb-abr offen" title="Abrechnung noch festlegen">Abr. offen</span><i');
  return h};
/* ===== ab 1.35: PDF-Ansicht («Formular ansehen», Anleitung, Unterlagen) neu =====
   Seitenbreite als Start, scharf bei jedem Zoom (Seiten werden neu gezeichnet), Pinch und Doppeltipp,
   in alle Richtungen verschiebbar, keine erzwungene Querlage. Nur sichtbare Seiten werden gezeichnet. */
var PVX=null,PV_RUNNING=false,PV_MAXPX=10e6,PV_ZMIN=0.5,PV_ZMAX=6;
function pvDpr(){return Math.min(3,window.devicePixelRatio||1)}
pvOpen=function(title){pvResetSearch();
  var ov=document.getElementById('pdfViewer');if(ov)ov.remove();
  ov=document.createElement('div');ov.className='pdfviewer pvx';ov.id='pdfViewer';ov.setAttribute('role','dialog');ov.setAttribute('aria-label',title||'Dokument');ov.tabIndex=-1;
  ov.innerHTML='<div class="pv-bar"><button class="pv-btn pv-close" data-pvclose aria-label="Schliessen">'+I.xmark+'</button><span class="pv-ttl">'+esc(title||'Dokument')+'</span><button class="pv-btn" data-pvdl aria-label="Herunterladen">'+I.download+'</button><button class="pv-btn" data-pvshare aria-label="Teilen">'+I.share+'</button></div>'+
    (INFO_ITEM&&INFO_ITEM.search?PV_SEARCH_HTML:'')+
    '<div class="pv-scroll" id="pvScroll"><div class="pv-pages" id="pvPages"><div class="pv-load">Lädt …</div></div></div>'+
    '<div class="pv-tools" role="toolbar" aria-label="Ansicht">'+
      '<button class="pv-btn" data-pvz="out" aria-label="Verkleinern">'+I.minus+'</button>'+
      '<button class="pv-btn pv-zw" data-pvfit aria-label="Seitenbreite oder vergrössern"><span id="pvZw">100 %</span></button>'+
      '<button class="pv-btn" data-pvz="in" aria-label="Vergrössern">'+I.plus+'</button>'+
      '<button class="pv-btn" data-pvr aria-label="Drehen">'+I.rotate+'</button>'+
      '<span class="pv-nav" id="pvNav" hidden><button class="pv-btn sm" data-pvpage="prev" aria-label="Seite zurück"><span class="chv up">'+I.chevR+'</span></button><span class="pv-pg" id="pvPg"></span><button class="pv-btn sm" data-pvpage="next" aria-label="Nächste Seite"><span class="chv dn">'+I.chevR+'</span></button></span>'+
    '</div>';
  document.body.appendChild(ov);
  ov.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-pvclose')){infoPdfClose();return}
    if(b.hasAttribute('data-pvr')){infoRotate();return}
    if(b.hasAttribute('data-pvdl')){pvDownload();return}if(b.hasAttribute('data-pvshare')){pvShare();return}
    if(b.hasAttribute('data-pvfit')){if(PVX)pvZoomTo(Math.abs(PVX.z-1)<0.02?2:1,null);return}
    if(b.dataset.pvz){infoZoom(b.dataset.pvz);return}
    if(b.hasAttribute('data-pvlist')){pvListToggle();return}if(b.dataset.pvhit!=null){pvHitGo(+b.dataset.pvhit,false);return}if(b.dataset.pvsn){pvSearchGo(b.dataset.pvsn==='prev'?-1:1);return}if(b.dataset.pvpage){pvPage(b.dataset.pvpage);return}});
  var scr=ov.querySelector('.pv-scroll');
  scr.addEventListener('scroll',function(){clearTimeout(INFO_PGT);INFO_PGT=setTimeout(function(){infoUpdatePg();pvQueue()},90)},{passive:true});
  pvSearchBind(ov);pvGesten(ov);INFO_SCALE=1;
  renderInfoPdf();
  try{var rf=ov.requestFullscreen||ov.webkitRequestFullscreen;if(rf){var pr=rf.call(ov);if(pr&&pr.catch)pr.catch(function(){})}}catch(e){}
  try{ov.focus({preventScroll:true})}catch(e){}
};
renderInfoPdf=async function(){
  var box=document.getElementById('pvPages'),scr=document.getElementById('pvScroll');if(!box||!scr||!PV_BYTES)return;
  var gen=((PVX&&PVX.gen)||0)+1;PVX={gen:gen,z:1,fit:1,base:[],canv:[],doc:null};PV_VP=[];
  box.innerHTML='<div class="pv-load">Lädt …</div>';
  try{var lib=await PDFV.load(),doc=await lib.getDocument({data:PV_BYTES.slice()}).promise;
    if(!PVX||PVX.gen!==gen){try{doc.destroy()}catch(e){}return}
    PVX.doc=doc;PV_DOC=doc;PV_LIB=lib;INFO_N=doc.numPages;
    for(var i=1;i<=doc.numPages;i++){var pg=await doc.getPage(i),v=pg.getViewport({scale:1,rotation:INFO_ROT});PVX.base.push({w:v.width,h:v.height})}
    if(!PVX||PVX.gen!==gen)return;
    box.innerHTML='';
    PVX.base.forEach(function(b,i){var c=document.createElement('canvas');c.className='pv-page';c.dataset.p=i+1;c.width=1;c.height=1;c._rs=0;c.setAttribute('role','img');c.setAttribute('aria-label','Seite '+(i+1)+' von '+doc.numPages);box.appendChild(c);PVX.canv.push(c)});
    pvLayout();scr.scrollTop=0;scr.scrollLeft=0;infoUpdatePg();pvQueue();
    if(PV_Q)pvSearchRun(PV_Q);
  }catch(e){console.error(e);box.innerHTML='<div class="note warn" style="margin:20px">Das PDF lässt sich hier nicht anzeigen.</div>'}
};
function pvLayout(){var scr=document.getElementById('pvScroll');if(!PVX||!scr||!PVX.base.length)return;
  var availW=Math.max(200,scr.clientWidth-16),maxW=0;PVX.base.forEach(function(b){if(b.w>maxW)maxW=b.w});
  PVX.fit=availW/maxW;var s=PVX.fit*PVX.z;
  PVX.canv.forEach(function(c,i){var b=PVX.base[i];c.style.width=Math.round(b.w*s)+'px';c.style.height=Math.round(b.h*s)+'px'});
  var zw=document.getElementById('pvZw');if(zw)zw.textContent=Math.abs(PVX.z-1)<0.02?'Breite':Math.round(PVX.z*100)+' %';
  if(PV_HITS.length)pvSearchDraw()}
function pvSichtbar(){var scr=document.getElementById('pvScroll'),r={near:[],far:[]};if(!scr||!PVX)return r;
  var top=scr.scrollTop,h=scr.clientHeight,mid=top+h/2,near=[];
  PVX.canv.forEach(function(c,i){var y0=c.offsetTop,y1=y0+c.offsetHeight;
    if(y1>=top-h&&y0<=top+2*h)near.push({i:i,d:Math.abs((y0+y1)/2-mid)});
    else if(y1<top-3*h||y0>top+4*h)r.far.push(i)});
  near.sort(function(a,b){return a.d-b.d});r.near=near.map(function(x){return x.i});return r}
async function pvQueue(){if(!PVX||!PVX.doc)return;if(PV_RUNNING){PVX.again=true;return}
  PV_RUNNING=true;
  try{do{if(!PVX)break;PVX.again=false;var v=pvSichtbar(),gen=PVX.gen;
      v.far.forEach(function(i){var c=PVX.canv[i];if(c&&c._rs){c.width=1;c.height=1;c._rs=0;PV_VP[i]=null}});
      for(var k=0;k<v.near.length;k++){if(!PVX||PVX.gen!==gen||PVX.again)break;await pvRenderPage(v.near[k],gen)}
    }while(PVX&&PVX.again)}
  catch(e){console.warn(e)}
  finally{PV_RUNNING=false}}
async function pvRenderPage(i,gen){if(!PVX)return;
  var c=PVX.canv[i],b=PVX.base[i];if(!c||!b)return;
  var sc=PVX.fit*PVX.z*pvDpr(),px=b.w*sc*b.h*sc;if(px>PV_MAXPX)sc*=Math.sqrt(PV_MAXPX/px);
  if(c._rs&&Math.abs(c._rs-sc)/sc<0.03)return;
  var pg=await PVX.doc.getPage(i+1);if(!PVX||PVX.gen!==gen)return;
  var vp=pg.getViewport({scale:sc,rotation:INFO_ROT}),off=document.createElement('canvas');
  off.width=Math.max(1,Math.floor(vp.width));off.height=Math.max(1,Math.floor(vp.height));
  var ctx=off.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,off.width,off.height);
  await pg.render({canvasContext:ctx,viewport:vp}).promise;
  if(!PVX||PVX.gen!==gen){off.width=off.height=0;return}
  c.width=off.width;c.height=off.height;c.getContext('2d').drawImage(off,0,0);c._rs=sc;PV_VP[i]=vp;off.width=off.height=0;
  if(PV_HITS.length)pvSearchDraw()}
/* Anker: welche Stelle welcher Seite liegt unter einem Punkt (für Zoom um Finger oder Mitte) */
function pvAnker(cx,cy){var best=0;for(var i=0;i<PVX.canv.length;i++){if(cy>=PVX.canv[i].offsetTop-6)best=i}
  var c=PVX.canv[best];return {i:best,rx:(cx-c.offsetLeft)/(c.offsetWidth||1),ry:(cy-c.offsetTop)/(c.offsetHeight||1)}}
function pvAusAnker(a){var c=PVX.canv[a.i];return {x:c.offsetLeft+a.rx*c.offsetWidth,y:c.offsetTop+a.ry*c.offsetHeight}}
function pvZoomTo(z,focus){if(!PVX||!PVX.canv.length)return;var scr=document.getElementById('pvScroll');if(!scr)return;
  z=Math.min(PV_ZMAX,Math.max(PV_ZMIN,z));if(Math.abs(z-PVX.z)<0.001)return;
  var r=scr.getBoundingClientRect(),fx=focus?focus.x-r.left:scr.clientWidth/2,fy=focus?focus.y-r.top:scr.clientHeight/2;
  var ank=pvAnker(scr.scrollLeft+fx,scr.scrollTop+fy);PVX.z=z;pvLayout();
  var p=pvAusAnker(ank);scr.scrollLeft=Math.max(0,p.x-fx);scr.scrollTop=Math.max(0,p.y-fy);infoUpdatePg();pvQueue()}
infoZoom=function(dir){if(PVX)pvZoomTo(PVX.z*(dir==='in'?1.25:0.8),null)};
applyInfoZoom=function(){pvLayout()};
infoSnap=function(){};
function pvAktSeite(){var scr=document.getElementById('pvScroll');if(!scr||!PVX||!PVX.canv.length)return 1;var mid=scr.scrollTop+scr.clientHeight/2,cur=1,best=1e12;
  PVX.canv.forEach(function(c,i){var d=Math.abs(c.offsetTop+c.offsetHeight/2-mid);if(d<best){best=d;cur=i+1}});return cur}
infoUpdatePg=function(){var pg=document.getElementById('pvPg'),nav=document.getElementById('pvNav');if(!pg)return;if(INFO_N<2){if(nav)nav.hidden=true;return}if(nav)nav.hidden=false;pg.textContent=pvAktSeite()+' / '+INFO_N};
pvPage=function(dir){var scr=document.getElementById('pvScroll');if(!scr||!PVX||!PVX.canv.length)return;var t=Math.min(PVX.canv.length-1,Math.max(0,pvAktSeite()-1+(dir==='next'?1:-1)));
  try{scr.scrollTo({top:Math.max(0,PVX.canv[t].offsetTop-8),behavior:'smooth'})}catch(e){scr.scrollTop=Math.max(0,PVX.canv[t].offsetTop-8)}};
infoRotate=function(){INFO_ROT=(INFO_ROT+90)%360;if(!PVX||!PVX.doc){renderInfoPdf();return}pvNeuMessen()};
async function pvNeuMessen(){var doc=PVX.doc,gen=++PVX.gen,base=[];
  for(var i=1;i<=doc.numPages;i++){var pg=await doc.getPage(i),v=pg.getViewport({scale:1,rotation:INFO_ROT});base.push({w:v.width,h:v.height})}
  if(!PVX||PVX.gen!==gen)return;PVX.base=base;PVX.canv.forEach(function(c){c.width=1;c.height=1;c._rs=0});PV_VP=[];PVX.z=1;pvLayout();
  var scr=document.getElementById('pvScroll');if(scr){scr.scrollTop=0;scr.scrollLeft=0}infoUpdatePg();pvQueue()}
pvScrollToHit=function(h){var scr=document.getElementById('pvScroll');if(!scr||!PVX||!h)return;var c=PVX.canv[h.page-1];if(!c)return;
  var x=0,y=0,vp=PV_VP[h.page-1],tx=PV_TXT[h.page];
  if(vp&&tx&&tx.items[h.first]){var m=pvMul(vp.transform,tx.items[h.first].transform),k=c.width/(c.offsetWidth||c.width);x=m[4]/k;y=m[5]/k}
  scr.scrollTop=Math.max(0,c.offsetTop+y-scr.clientHeight/3);
  if(scr.scrollWidth>scr.clientWidth+2)scr.scrollLeft=Math.max(0,c.offsetLeft+x-scr.clientWidth/4);
  infoUpdatePg();pvQueue()};
var infoPdfCloseV134=infoPdfClose;
infoPdfClose=function(){if(PVX){PVX.gen++;PVX.canv.forEach(function(c){c.width=0;c.height=0});PVX=null}infoPdfCloseV134.apply(this,arguments)};
/* Gesten: Pinch, Doppeltipp, Ctrl+Rad, Doppelklick, Ziehen mit der Maus, Tastatur */
function pvGesten(ov){var scr=ov.querySelector('.pv-scroll'),box=ov.querySelector('#pvPages'),g=null,tap=null;
  function dist(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}
  function mitte(t){return {x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2}}
  scr.addEventListener('touchstart',function(e){if(!PVX)return;
    if(e.touches.length===2){var r=scr.getBoundingClientRect(),m=mitte(e.touches);
      g={d0:Math.max(1,dist(e.touches)),z0:PVX.z,sl:scr.scrollLeft,st:scr.scrollTop,r:r,s:1,m:m};g.cx=g.sl+(m.x-r.left);g.cy=g.st+(m.y-r.top);
      box.style.transformOrigin='0 0';tap=null;e.preventDefault()}
    else if(e.touches.length===1&&!g){var t=e.touches[0],now=Date.now();
      if(tap&&now-tap.t<320&&Math.hypot(t.clientX-tap.x,t.clientY-tap.y)<32){e.preventDefault();tap=null;pvZoomTo(PVX.z<1.6?2.5:1,{x:t.clientX,y:t.clientY})}
      else tap={t:now,x:t.clientX,y:t.clientY}}},{passive:false});
  scr.addEventListener('touchmove',function(e){if(!g||e.touches.length!==2)return;e.preventDefault();
    var m=mitte(e.touches),s=Math.min(PV_ZMAX,Math.max(PV_ZMIN,g.z0*dist(e.touches)/g.d0))/g.z0;g.s=s;g.m=m;
    var tx=(m.x-g.r.left)+g.sl-s*g.cx,ty=(m.y-g.r.top)+g.st-s*g.cy;
    box.style.transform='translate('+tx.toFixed(1)+'px,'+ty.toFixed(1)+'px) scale('+s.toFixed(4)+')'},{passive:false});
  function ende(){if(!g)return;var gg=g;g=null;
    if(Math.abs(gg.s-1)<0.01||!PVX){box.style.transform='';return}
    var ank=pvAnker(gg.cx,gg.cy);PVX.z=Math.min(PV_ZMAX,Math.max(PV_ZMIN,gg.z0*gg.s));box.style.transform='';pvLayout();
    var p=pvAusAnker(ank);scr.scrollLeft=Math.max(0,p.x-(gg.m.x-gg.r.left));scr.scrollTop=Math.max(0,p.y-(gg.m.y-gg.r.top));infoUpdatePg();pvQueue()}
  scr.addEventListener('touchend',function(e){if(e.touches.length<2)ende()},{passive:true});
  scr.addEventListener('touchcancel',ende,{passive:true});
  scr.addEventListener('wheel',function(e){if(!e.ctrlKey||!PVX)return;e.preventDefault();pvZoomTo(PVX.z*Math.exp(-e.deltaY*0.01),{x:e.clientX,y:e.clientY})},{passive:false});
  scr.addEventListener('dblclick',function(e){if(PVX)pvZoomTo(PVX.z<1.6?2.5:1,{x:e.clientX,y:e.clientY})});
  scr.addEventListener('mousedown',function(e){if(e.button!==0)return;PV_DRAG={x:e.clientX,y:e.clientY,sl:scr.scrollLeft,st:scr.scrollTop,el:scr};scr.classList.add('drag');e.preventDefault()});
  ov.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();infoPdfClose()}else if((e.key==='+'||e.key==='=')&&!pvTippt(e)){infoZoom('in')}else if(e.key==='-'&&!pvTippt(e)){infoZoom('out')}})}
function pvTippt(e){var t=e.target;return !!(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))}
var PV_DRAG=null;
window.addEventListener('mousemove',function(e){if(!PV_DRAG)return;var s=PV_DRAG.el;s.scrollLeft=PV_DRAG.sl-(e.clientX-PV_DRAG.x);s.scrollTop=PV_DRAG.st-(e.clientY-PV_DRAG.y)});
window.addEventListener('mouseup',function(){if(PV_DRAG){PV_DRAG.el.classList.remove('drag');PV_DRAG=null}});
window.addEventListener('resize',function(){if(!PVX||!document.getElementById('pdfViewer'))return;clearTimeout(pvLayout.t);pvLayout.t=setTimeout(function(){var scr=document.getElementById('pvScroll');if(!scr||!PVX||!PVX.canv.length)return;
  var a=pvAnker(scr.scrollLeft,scr.scrollTop);pvLayout();var p=pvAusAnker(a);scr.scrollLeft=Math.max(0,p.x);scr.scrollTop=Math.max(0,p.y);infoUpdatePg();pvQueue()},150)});
/* ===== ab 1.35: «Frisch aufsetzen» in zwei Schritten: 1. Generalschlüssel, 2. Vor- und Nachname und Passwort =====
   Passwortregeln am Ende der Seite. Die Tab-Taste springt vom ersten direkt ins zweite Passwortfeld (das Auge zählt nicht mit). */
var pwFieldV134=pwField;
pwField=function(){return pwFieldV134.apply(this,arguments).replace('class="pw-eye" data-act="pw-eye"','class="pw-eye" tabindex="-1" data-act="pw-eye"')};
var MK=null;
masterRecoverDialog=function(){MK=null;
  openDialog('<h2>Notfall mit Generalschlüssel</h2><p class="mkstep">Schritt 1 von 2 · Generalschlüssel</p>'+
    '<p>Mit dem Generalschlüssel und dem Wiederherstellungsschlüssel des Inhabers setzt du das Admin-Passwort auf einem Gerät eures Teams neu. Das geht nur, wenn der Admin beide hinterlegt hat.</p>'+
    '<div class="fld"><label class="lab" for="mkKey">Generalschlüssel</label><input id="mkKey" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div>'+
    '<p class="err" id="mkErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="mk-weiter" id="mkOk">Weiter</button></div>',{center:true});
  setTimeout(function(){var k=$('#mkKey');if(k)k.focus()},50)};
async function mkWeiter(){
  var key=($('#mkKey')||{}).value||'',err=$('#mkErr');
  if(Throttle.wait('_master')){throttleCountdown('#mkErr','#mkOk','_master');return}
  if(await fakeResetOk(key)){Throttle.ok('_master');closeDialog();await fakeResetGo();return}
  if(!(await masterKeyOk(key))){Throttle.fail('_master');if(Throttle.wait('_master')){throttleCountdown('#mkErr','#mkOk','_master')}else if(err){err.textContent='Der Generalschlüssel stimmt nicht.'}return}
  Throttle.ok('_master');
  var gs=String(key).toUpperCase().replace(/[^A-Z0-9]/g,''),a2=await DB.get('meta','auth2'),modus='neu',adm=null;
  if(a2){adm=await metaUserByLogin(ADMIN_LOGIN);if(!adm)adm=(await metaUsers()).filter(function(x){return x.role==='admin'})[0];modus=(adm&&adm.gwrap)?'pw':'werk'}
  MK={key:gs,modus:modus,adm:adm};mkSchritt2()}
function mkSchritt2(){if(!MK)return masterRecoverDialog();var pwOnly=MK.modus==='pw',an=pwOnly&&MK.adm?(MK.adm.anz||''):'';
  openDialog('<h2>Notfall mit Generalschlüssel</h2><p class="mkstep">Schritt 2 von 2 · '+(pwOnly?'Neues Admin-Passwort':'Admin einrichten')+'</p>'+
    (MK.modus==='werk'?'<div class="note warn" style="margin:0 0 12px">Auf diesem Gerät ist keine Wiederherstellung möglich. Es wird auf Werk gestellt; die Daten kommen danach per Abgleich oder aus der Datei Backup_….json zurück.</div>':'')+
    (pwOnly?'<p>Setzt ein neues Passwort für den Admin'+(an?' ('+esc(an)+')':'')+'.</p>':
      '<div class="grid">'+txtField('mkVor','Vorname','','given-name','z. B. Anna')+txtField('mkNach','Nachname','','family-name','z. B. Muster')+'</div>')+
    pwField('mkPw','Neues Admin-Passwort','new-password')+pwField('mkPw2','Passwort wiederholen','new-password')+
    pwRulesHTML('mkRules')+
    '<p class="err" id="mkErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="mk-zurueck">Zurück</button><button class="btn primary" data-act="mk-ok2" id="mkOk">'+(pwOnly?'Passwort setzen':(MK.modus==='werk'?'Auf Werk stellen und einrichten':'Admin einrichten'))+'</button></div>',{center:true});
  setTimeout(function(){var f=$('#mkVor')||$('#mkPw');if(f)f.focus()},50)}
async function mkOk2(){if(!MK)return masterRecoverDialog();
  var pw=($('#mkPw')||{}).value||'',pw2=($('#mkPw2')||{}).value||'',err=$('#mkErr'),vor='',nach='';
  if(MK.modus!=='pw'){vor=String(($('#mkVor')||{}).value||'').trim().replace(/\s+/g,' ');nach=String(($('#mkNach')||{}).value||'').trim().replace(/\s+/g,' ');
    if(!vor||!nach){if(err)err.textContent='Bitte Vor- und Nachnamen eintragen.';return}}
  if(!pwOkRules(pw)){if(err)err.textContent='Das Passwort erfüllt die Regeln noch nicht.';return}
  if(pw!==pw2){if(err)err.textContent='Die beiden Passwörter stimmen nicht überein.';return}
  var m=MK;MK=null;closeDialog();
  if(m.modus==='pw'){var u=m.adm,raw=null,priv=null;
    try{var gk=await Sec.kek(m.key,u.gsalt,u.giter);raw=await Sec.unwrap(gk,u.gwrap);if(u.gapr)priv=JSON.parse(TD.decode(await Sec.unwrap(gk,u.gapr)))}catch(e){raw=null}
    if(!raw){lockFail('Die Entschlüsselung ist fehlgeschlagen.');return}
    lockBusy(true,'Passwort wird zurückgesetzt …');
    try{var rc=Sec.recoveryCode();
      Object.assign(u,await Sec.newCred(pw,raw,priv),await Sec.newRecovery(rc,raw,priv),await gBlob(m.key,raw,priv));
      u.mustChange=false;u.ok=true;delete u.startPw;
      await DB.write([{store:'meta',put:u}]);lsSet('servicemappe.lastLogin',u.name);
      LOCK.codes=[{name:u.anz||u.name,code:rc}];await openSession(raw,u,pw,priv);
      try{audit('Admin-Passwort mit Generalschlüssel zurückgesetzt')}catch(e){}toast('Neues Admin-Passwort gesetzt')}
    catch(e){console.error(e);lockFail('Das Zurücksetzen ist fehlgeschlagen.')}
    return}
  lockBusy(true,m.neuesTeam?'Neues Team wird gegründet …':(m.modus==='werk'?'Gerät wird zurückgesetzt …':'Admin wird eingerichtet …'));
  try{if(m.neuesTeam||m.modus==='werk')await teamLeeren(m);
    await firstLogin(ADMIN_LOGIN,pw,true,m.key);await adminNamenSetzen(vor,nach);if(m.neuesTeam)await teamNeuStart(m);
    try{audit(m.neuesTeam?(m.modus==='werk'?'Neues Team gegründet (Gerät vorher geleert)':'Neues Team gegründet'):(m.modus==='werk'?'Gerät über Generalschlüssel auf Werk gestellt und neu eingerichtet':'Admin per Generalschlüssel eingerichtet'))}catch(e){}}
  catch(e){console.error(e);lockFail(m.modus==='werk'?'Das Zurücksetzen ist fehlgeschlagen.':'Die Einrichtung ist fehlgeschlagen.')}}
masterRecoverOk=function(){if($('#mkVor')||$('#mkPw'))return mkOk2();return mkWeiter()};
async function adminNamenSetzen(vor,nach){if(!vor&&!nach)return;var id=Auth.user&&Auth.user.role==='admin'?Auth.user.id:null,r=id?rec(id):null;
  if(!r){Store.cases.forEach(function(x){if(!r&&x.kind==='benutzer'&&!x.deleted&&x.role==='admin')r=x})}
  if(!r)return;r.vorname=vor;r.nachname=nach;touch(r,{now:true});try{await usersToMeta()}catch(e){console.warn(e)}}
/* Anzeigename: der Admin erscheint mit Vor- und Nachname (Anmeldung bleibt «Admin») */
function adminRec(){var r=null;Store.cases.forEach(function(x){if(!r&&x.kind==='benutzer'&&!x.deleted&&x.role==='admin')r=x});return r}
function userAnzeige(r){return r?((r.vorname||'')+' '+(r.nachname||'')).trim():''}
function anzeigeName(uid,name){var n=String(name||'').trim();if(n&&userIstAdmin(uid,n)){var r=(uid&&rec(uid))||adminRec(),v=r&&r.role==='admin'?userAnzeige(r):'';return v||n}return n}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b)return;var act=b.dataset.act;
  if(act==='mk-weiter'){mkWeiter();return}
  if(act==='mk-ok2'){mkOk2();return}
  if(act==='mk-zurueck'){masterRecoverDialog();return}
  if(act==='adm-name'){adminNameDialog();return}
  if(act==='adm-name-ok'){var v=String(($('#anVor')||{}).value||'').trim().replace(/\s+/g,' '),n=String(($('#anNach')||{}).value||'').trim().replace(/\s+/g,' ');
    if(!v||!n){var er=$('#anErr');if(er)er.textContent='Bitte Vor- und Nachnamen eintragen.';return}
    adminNamenSetzen(v,n).then(function(){closeDialog();stay();toast('Name gespeichert')});return}});
document.addEventListener('keydown',function(ev){if(ev.key!=='Enter')return;var t=ev.target;if(!t||!t.id)return;
  if(t.id==='mkKey'){ev.preventDefault();mkWeiter()}else if(t.id==='mkPw2'||(t.id==='mkPw'&&!$('#mkPw2'))){ev.preventDefault();mkOk2()}});
/* Admin: Name ändern unter Einstellungen › Mein Profil */
function adminNameDialog(){var r=adminRec()||{};
  openDialog('<h2>Name des Admins</h2><p>Erscheint bei der Anmeldung und bei den Aufträgen. Angemeldet wird weiter als Admin.</p>'+
    '<div class="grid">'+txtField('anVor','Vorname',r.vorname||'','given-name')+txtField('anNach','Nachname',r.nachname||'','family-name')+'</div>'+
    '<p class="err" id="anErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="adm-name-ok">Speichern</button></div>',{center:true})}
var profilHTMLV134=profilHTML;
profilHTML=function(adm){var h=profilHTMLV134.apply(this,arguments);if(!adm)return h;var r=adminRec(),n=userAnzeige(r);
  return h+'<div class="fld" style="margin-top:12px"><span class="lab">Name</span><button type="button" class="valbtn" data-act="adm-name">'+(n?esc(n):'<span>noch nicht erfasst</span>')+I.chev+'</button><span class="fhint">Angemeldet wird als Admin. Der Name erscheint in der Anmeldeliste und bei den Aufträgen.</span></div>'};
/* ===== ab 1.35: Katalog-Gruppen =====
   Freie Ausgabe: ohne mitgelieferte Geräte- und Materiallisten. */
var KAT_ARCHIV={};
var KAT_MAT={};
function katNorm135(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'')}
function katNormAkt135(s){return katNorm135(String(s||'').replace(/\(.*?\)/g,'').replace(/\bSubwoofer\b/gi,''))}
function katSlug135(s){return String(s||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')}
function katJahre135(y){y=String(y||'').trim();if(!y)return '';var m=/^(\d{4})–$/.exec(y);if(m)return 'ab '+m[1];if(/^\d{4}$/.test(y))return (+y>=2000?'ab ':'')+y;return y}
KAT_V=6;
/* ===== ab 1.36: Etappe 3 des Konzepts =====
   Etappe 3: Status von Hand, «Neu erfassen» mit vier Wegen und «Aus Foto» für jeden Weg,
   Lagerbestellung mit Abholen oder Versand (Baustein «Lieferung»), Übersicht mit Karten je Baustein. */

var KAT136_UPD=[];
KAT_V=7;
/* Gespeicherter Katalog (v < 7): Preise nur bei unveränderten Einträgen nachführen, Gruppen und Reihenfolge wie im Standard */
function kat136Migr(r){
  var items=r.items.slice();
  function s(v){return v==null?'':String(v)}
  KAT136_UPD.forEach(function(u){var it=items.filter(function(x){return x.id===u.id})[0];if(!it)return;
    if(s(it.name)===s(u.alt.name)&&s(it.preis)===s(u.alt.preis)&&s(it.hinweis)===s(u.alt.hinweis))for(var k in u.neu)it[k]=u.neu[k]});
  items=items.concat(clone(ALT_ITEMS.filter(function(it){return !items.some(function(x){return x.id===it.id})})));
  /* Reihenfolge: Gruppen wie im Standard, eigene Gruppen vor Kabel und Material; Einträge wie im Standard, eigene am Ende der Gruppe */
  var ord=[],pos={};DEFAULT_KATALOG.forEach(function(it,i){if(ord.indexOf(it.kat)<0)ord.push(it.kat);pos[it.id]=i});
  var mat=ord.indexOf(KAT_MAT.HDMI);if(mat<0)mat=ord.length;
  items.forEach(function(it){if(ord.indexOf(it.kat)<0){ord.splice(mat,0,it.kat);mat++}});
  items=items.map(function(it,i){return {it:it,g:ord.indexOf(it.kat),p:pos[it.id]!=null?pos[it.id]:1e6+i}}).sort(function(x,y){return (x.g-y.g)||(x.p-y.p)}).map(function(x){return x.it});
  r.items=items;r.v=KAT_V;touch(r,{now:true});
}
var katalogV135=katalog;
katalog=function(){var r=Store.cases.get('katalog');
  if(r&&!r.deleted&&Array.isArray(r.items)&&(r.v||1)<KAT_V&&Auth.unlocked){try{kat136Migr(r)}catch(err){console.warn(err)}}
  return katalogV135.apply(this,arguments)};

/* ---------- Status von Hand ----------
   Anfrage, Offen, In Arbeit oder «Automatisch» (folgt den Servicegängen wie bisher). Abgeschlossen nur mit dem Abschluss.
   Der Status ändert sich nur von Hand oder mit der Unterschrift, nie durch Notizen, Kundenanfragen oder Dokumente. */
STATUS_LABEL.inarbeit='In Arbeit';
STATUS_TIP.inarbeit='Es wird daran gearbeitet.';
var STATUS_HAND=[['anfrage','Anfrage','Noch unklar, was zu tun ist.'],['offen','Offen','Erfasst, die Arbeit hat noch nicht begonnen.'],['inarbeit','In Arbeit','Es wird daran gearbeitet.']];
function statusHand(a){var v=a&&a.statusHand;return STATUS_HAND.some(function(x){return x[0]===v})?v:''}
var auftragStatusV135=auftragStatus;
auftragStatus=function(a){if(a&&a.status!=='abgeschlossen'){var h=statusHand(a);if(h)return h}return auftragStatusV135.apply(this,arguments)};
var pillClsV135=pillCls;
pillCls=function(st){return st==='inarbeit'?'gold':pillClsV135(st)};
var ST_AID=null;
abrStatusDialog=function(a){if(!a)return;ST_AID=a.id;var st=auftragStatus(a),closed=a.status==='abgeschlossen',h=statusHand(a),auto=auftragStatusV135(a);
  function opt(v,l,d,on){return '<button type="button" class="strow'+(on?' on':'')+'" data-act="st-set" data-v="'+v+'" aria-pressed="'+on+'"><span class="rd" aria-hidden="true"></span><span class="t"><b>'+esc(l)+'</b><span>'+esc(d)+'</span></span></button>'}
  openDialog('<h2>Status: '+esc(STATUS_LABEL[st]||'')+'</h2><p class="hint" style="margin:0 0 12px">Ändert sich nur hier oder mit der Unterschrift.'+qh('Notizen, Kundenanfragen und Dokumente ändern den Status nie. «Automatisch» folgt den Servicegängen: Geplant, Läuft oder Offen.')+'</p>'+
    (closed?'<div class="note">Abgeschlossen am '+esc(fmtStamp(a.closedAt))+'. Zum Ändern zuerst wieder öffnen.</div>':
      '<div class="stlist" role="group" aria-label="Status">'+STATUS_HAND.map(function(x){return opt(x[0],x[1],x[2],h===x[0])}).join('')+opt('auto','Automatisch','Folgt den Servicegängen, jetzt «'+(STATUS_LABEL[auto]||auto)+'».',!h)+'</div>')+
    '<div class="foot"><button class="btn" data-act="abr-menu">Zurück</button>'+(closed?'<button class="btn primary" data-act="abr-reopen">Wieder öffnen</button>':'<button class="btn primary" data-act="a-close">'+I.check+'Auftrag abschliessen</button>')+'</div>',{center:true})};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="st-set"]');if(!b||b.disabled||!Auth.unlocked)return;
  var a=rec(ST_AID)||(S.view==='einsatz'?auftragOf(E()):A());if(!a||a.status==='abgeschlossen')return;
  var v=b.dataset.v==='auto'?null:b.dataset.v,alt=statusHand(a)||null;if(v===alt)return;
  a.statusHand=v;a.statusHandAt=Date.now();a.statusHandBy=userName();
  logEvent(a,v?'Status von Hand: '+STATUS_LABEL[v]:'Status wieder automatisch ('+STATUS_LABEL[auftragStatusV135(a)]+')');touch(a);
  try{stay()}catch(err){}abrStatusDialog(a)});

/* ---------- «Neu erfassen»: vier Wege, «Aus Foto» gilt für jeden Weg ---------- */
var NF_WEGE=[['telefon','phone','Kundenanfrage oder Pendenz','Rückruf, Support oder Reklamation: per Telefon, im Laden oder per E-Mail.'],
  ['sg','wrench','Serviceauftrag','Vor Ort, Werkstatt oder Installation. Jetzt starten oder Termin planen.'],
  ['vb','box','Bestellung oder Verkauf','Lagerbestellung mit Abholen oder Versand, oder Verkauf im Laden.'],
  ['eu','invoice','Erste Übersicht','Schnelle, unverbindliche Kostenschätzung ohne Auftrag.']];
function nfFotoZeileHTML(){
  return NF.foto?'<div class="note nffoto on">'+I.camera+'<span>Foto als Vorlage angehängt. Es kommt zu dem, was du jetzt anlegst.</span><span class="nffl"><button type="button" class="linkbtn" data-act="nf-foto-view">ansehen</button> · <button type="button" class="linkbtn" data-act="nf-foto-del">entfernen</button></span></div>':
    '<div class="nffoto"><button type="button" class="btn sm" data-act="nf-foto">'+I.camera+'Aus Foto</button><button type="button" class="btn sm" data-act="nf-datei">'+I.upload+'Aus Datei</button><span class="hint">Auftragsblatt fotografieren oder als Bild oder PDF wählen und als Vorlage anhängen, bei jedem Weg.</span></div>'}
newDialog=function(kundeId){
  var keepFoto=NF&&NF.foto;
  NF={kind:null,kundeId:kundeId||null,addTo:null,foto:keepFoto||null};
  openDialog('<h2>Neu erfassen</h2><p>Was möchtest du anlegen?</p><input type="file" id="nfFotoFile" accept="image/*" hidden><input type="file" id="nfDateiFile" accept="image/*,application/pdf,.pdf" hidden><div class="tiles nfwege">'+
    NF_WEGE.map(function(o){var at=o[0]==='sg'?'data-act="nf-sg"':(o[0]==='vb'?'data-act="nf-vb"':'data-act="nf-kind" data-k="'+o[0]+'"');
      return '<button class="tile" '+at+'>'+I[o[1]]+'<b>'+o[2]+'</b><span>'+o[3]+'</span></button>'}).join('')+'</div>'+nfFotoZeileHTML()+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button></div>');
  var fi=$('#nfFotoFile');if(fi)fi.onchange=function(){var f=this.files&&this.files[0];this.value='';if(f)nfFotoRead(f)};
};
function nfVbDialog(){
  openDialog('<h2>Bestellung oder Verkauf</h2><p>Bestellt der Kunde, oder nimmt er die Ware gleich mit?</p><div class="tiles nfwege">'+
    '<button class="tile" data-act="nf-kind" data-k="bestellung">'+I.box+'<b>Bestellung</b><span>Geräte ins Lager bestellen. Danach holt der Kunde ab, oder sie gehen mit der Post an ihn. Auf Wunsch mit Montage.</span></button>'+
    '<button class="tile" data-act="nf-kind" data-k="verkauf">'+I.invoice+'<b>Verkauf im Laden</b><span>Geräte, Zahlung, Quittung. Kunde freiwillig.</span></button></div>'+
    (NF.foto?'<p class="hint" style="margin:10px 0 0">'+I.camera+' Das Vorlage-Foto kommt mit.</p>':'')+
    '<div class="foot"><button class="btn" data-act="nf-zurueck">Zurück</button></div>');
}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nf-vb"]');if(!b||!Auth.unlocked)return;nfVbDialog()});
/* Vorlage-Foto auch bei Verkauf und Erster Übersicht anhängen */
function fotoAnhaengen(a,data){if(!a||!data)return;a.anlagen=a.anlagen||[];a.anlagen.push({id:newId(),name:(a.nr?fileSafe(a.nr):'Auftrag')+'_Auftragsblatt_Vorlage',type:'image/jpeg',at:Date.now(),data:data});touch(a)}
var vkCreateV135=vkCreate;
vkCreate=function(kid){var foto=NF&&NF.foto;var a=vkCreateV135.apply(this,arguments);if(foto&&a){try{fotoAnhaengen(a,foto)}catch(err){console.warn(err)}}return a};
var euNewV135=euNew;
euNew=function(kid,art,von){var h=euNewV135.apply(this,arguments);if(!von&&h&&NF&&NF.kind==='eu'&&NF.foto){try{fotoAnhaengen(h,NF.foto);NF.foto=null}catch(err){console.warn(err)}}return h};

/* ---------- Bestellung: auf Wunsch gleich mit einem Servicegang für die Montage ---------- */
var nfDetailsV135=nfDetails;
nfDetails=function(){var r=nfDetailsV135.apply(this,arguments);
  try{if(NF.kind==='bestellung'){var ft=$('#scrim .foot');if(ft&&!$('#nfMont')){var d=document.createElement('div');d.className='nfmont';
    d.innerHTML='<h3 class="sub3">Lieferung und Montage</h3><p class="hint" style="margin:0 0 8px">Die Ware kommt zuerst ins Lager. Abholen oder Versand legst du im Auftrag fest.</p>'+
      '<label class="chkrow"><input type="checkbox" id="nfMont"><span>Mit Montage oder Installation: Servicegang planen</span></label>'+
      '<div class="grid" id="nfMontT" hidden><label class="fld"><span class="lab">Termin (optional)</span><input id="nfMontD" type="date"></label><label class="fld"><span class="lab">Zeit</span><input id="nfMontZ" type="time"></label></div>';
    ft.parentNode.insertBefore(d,ft);var cb=$('#nfMont');if(cb)cb.addEventListener('change',function(){var t=$('#nfMontT');if(t)t.hidden=!cb.checked})}}}catch(err){console.warn(err)}
  return r};
var nfCreateV135=nfCreate;
nfCreate=function(){var mont=NF.kind==='bestellung'&&$('#nfMont')&&$('#nfMont').checked,md=mont&&$('#nfMontD')?$('#nfMontD').value:'',mz=mont&&$('#nfMontZ')?$('#nfMontZ').value:'';
  var r=nfCreateV135.apply(this,arguments);
  if(mont){try{var a=A();if(a&&a.kind==='auftrag'){var e=neuerEinsatz(a,'IA',md?{datum:md,zeit:mz}:null,'geplant');logEvent(a,'Servicegang für die Montage geplant'+(md?' am '+fmtDate(md)+(mz?', '+mz:''):', noch ohne Termin'));touch(a);stay();toast('Bestellung angelegt, Montage '+(md?'am '+fmtDate(md):'ohne Termin')+' geplant')}}catch(err){console.warn(err)}}
  return r};

/* Bestellung und Verkauf behalten ihre Art, auch wenn ein Servicegang für Montage oder Lieferung dazukommt */
var auftragArtV135=auftragArt;
auftragArt=function(a){if(a&&a.kind==='auftrag'&&(a.art==='bestellung'||a.art==='verkauf'))return a.art;return auftragArtV135.apply(this,arguments)};

