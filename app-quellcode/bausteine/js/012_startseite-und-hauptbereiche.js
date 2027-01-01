/* ---------- Startseite und Hauptbereiche ---------- */
function homeSearchBox(t){return ['dash','alle','kunden','docs'].indexOf(t)>=0?'<label class="search topsearch"><span class="vh">Suchen</span>'+I.search+'<input id="q" type="search" placeholder="'+(t==='docs'?'Dokumente durchsuchen: Kunde, Auftrag, Titel …':t==='dash'?'Kunde, Auftrag oder Funktion suchen':'Kunde, Telefon, Adresse, Auftrag, Gerät, Datum …')+'" value="'+esc(S.q)+'" autocomplete="off"></label>':''}
function renderHome(){
  var t=S.tab;if(!TITEL[t])t=S.tab='dash';
  $('#app').innerHTML=shellHTML({bar:topBar(TITEL[t],t==='dash'?tagLang(todayISO()):''),bnav:true,body:'<div class="page pg-'+t+'">'+homeSearchBox(t)+'<div id="homeBody"></div>'+(t==='dash'?copyrightHTML():'')+'</div>'});
  renderHomeBody();
}
/* Leichter Tab-Wechsel: nur den rechten Teil neu laden, Seitenleiste bleibt stehen (kein Sprung nach oben) */
function switchTab(t){
  if(t==='admin'){S.admSub=null;S.admDir=null}
  if(S.view!=='home'){navTo(t);return}
  if(!TITEL[t])t='dash';
  if(t==='admin'&&!isAdmin())t='dash';
  if(isLehrling()&&LEHR_HIDE.indexOf(t)>=0)t='dash';
  nvMerk(t);S.tab=t;S.delMode=false;S.q='';S.stack=[];
  var sm=$('.shell-main');if(!sm){render();scrollTopAll();return}
  $$('.side-list [data-act="nav"]').forEach(function(x){if(x.dataset.t===t)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
  var bd=navBadges();
  sm.innerHTML=topBar(TITEL[t],t==='dash'?tagLang(todayISO()):'')+'<main class="main"><div class="page pg-'+t+'">'+homeSearchBox(t)+'<div id="homeBody"></div>'+(t==='dash'?copyrightHTML():'')+'</div></main>'+bottomNavHTML(bd);
  renderHomeBody();
  var mn=sm.querySelector('.main');if(mn)mn.scrollTop=0;
}
function renderHomeBody(){
  var el=$('#homeBody');if(!el)return;
  var pg=el.closest('.page');if(pg)pg.classList.toggle('wide',['docs','kal','dash','katalog','einst','admin','mail','spesen','zeit'].indexOf(S.tab)>=0);
  if(S.tab==='admin'&&!isAdmin())S.tab='dash';
  if(isLehrling()&&LEHR_HIDE.indexOf(S.tab)>=0)S.tab='dash';
  if(S.tab==='docs'){var old=$('#docPane');el.innerHTML=docsTabHTML();var np=$('#docPane');
    if(old&&np&&old.dataset.key&&old.dataset.key===S.docSel)np.replaceWith(old);else docPaneRender();return}
  if(S.q.trim()&&['dash','alle','kunden'].indexOf(S.tab)>=0)el.innerHTML=searchHTML(S.q);
  else if(S.tab==='kal')el.innerHTML=calendarHTML();
  else if(S.tab==='rech')el.innerHTML=rechnungenHTML();
  else if(S.tab==='kunden')el.innerHTML=kundenHTML();
  else if(S.tab==='alle')el.innerHTML=alleHTML();
  else if(S.tab==='mehr')el.innerHTML=mehrHTML();
  else if(S.tab==='katalog')el.innerHTML=katalogPageHTML();
  else if(S.tab==='einst')el.innerHTML=einstHTML();
  else if(S.tab==='admin'){el.innerHTML=adminHTML();admUserListRender()}
  else if(S.tab==='mail')el.innerHTML=mailTabHTML();
  else if(S.tab==='kontakte')el.innerHTML=kontakteTabHTML();
  else if(S.tab==='spesen')el.innerHTML=spesenTabHTML();
  else if(S.tab==='zeit')el.innerHTML=zeitTabHTML();
  else el.innerHTML=dashHTML();
}
function einsatzRows(list,cls){return list.map(function(e){return orderRow(auftragOf(e),{e:e,cls:cls})}).join('')}
function orderRow(a,o){
  if(!a)return '';o=o||{};
  var k=kundeOf(a),e=o.e,st=auftragStatus(a),art=e?typName(e.type):ART[auftragArt(a)];
  var when=e?terminLabel(e):'',t1=kTel1(k),tel=t1&&!o.check?'<span class="tel tel-hold" role="button" tabindex="0" data-stop="1" data-tel="'+esc(telHref(t1))+'" title="Antippen zum Anrufen">'+esc(t1)+'</span>':esc(t1);
  var pills='';
  if(o.pill)pills+=o.pill;
  else{var cls=st==='bezahlt'||st==='abgeschlossen'?'ok':(st==='laufend'||st==='verrechnet'?'gold':'');if(st==='verrechnet'&&reUeberfaelligTage(a.rechnung))cls='red';pills+='<span class="pill '+cls+'">'+STATUS_LABEL[st]+'</span>'}
  if(fgOffen(a))pills+='<span class="pill gold">Wartet auf Freigabe</span>';else if(a.freigabe&&a.freigabe.st==='abgelehnt'&&a.status!=='abgeschlossen')pills+='<span class="pill red">Freigabe abgelehnt</span>';
  if(a.archiviert)pills+='<span class="pill">Archiv</span>';
  if(vgRekl(a))pills+='<span class="pill red">Reklamation</span>';
  var b=a.bestellung,bs=b&&b.rows&&b.rows.length&&a.status!=='abgeschlossen'?bestellStatus(b):'';
  return '<button class="orow '+(o.cls||'')+(o.check?' pick':'')+ucCls(a)+'"'+ucStyle(a)+' data-act="'+(o.act||(e?'open-e':'open-a'))+'" data-id="'+esc(e?e.id:a.id)+'"'+(o.check?' aria-pressed="'+!!o.sel+'"':'')+'>'+
    '<span class="who">'+ucChip(a)+esc(kShort(k))+'</span>'+
    '<span class="meta">'+esc(kAddr(k)||'Adresse fehlt')+(tel?' · ':'')+tel+'</span>'+
    '<span class="meta">'+esc(art)+(a.nr?' · '+esc(a.nr):'')+(e?' · '+egBez(e):'')+(bs&&bs!=='geliefert'?' · '+BESTELL_LABEL[bs]:'')+(o.extra?' · '+o.extra:'')+(e?vkaZusatz(a):auftragZusatz(a))+'</span>'+
    '<span class="side">'+(when?'<span class="when">'+esc(when)+'</span>':'')+pills+'</span></button>';
}
function dashData(){
  var now=Date.now(),t0=new Date();t0.setHours(0,0,0,0);var t1=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+1).getTime(),t2=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+2).getTime();
  var es=recs('einsatz').filter(function(e){var a=auftragOf(e);return a&&!a.archiviert&&e.status!=='erledigt'});
  var tH0=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()).getTime();var verpasst=es.filter(function(e){var t=terminTs(e);return t&&t<tH0&&!laeuft(e)&&e.status==='geplant'}).sort(function(x,y){return terminTs(x)-terminTs(y)});
  var heute=es.filter(function(e){var t=terminTs(e);return t&&t>=tH0&&t<t1&&(t>=now||(e.status==='geplant'&&!laeuft(e)))}).sort(function(x,y){return terminTs(x)-terminTs(y)});
  var morgen=es.filter(function(e){var t=terminTs(e);return t&&t>=t1&&t<t2}).sort(function(x,y){return terminTs(x)-terminTs(y)});
  var bald=es.filter(function(e){var t=terminTs(e);return t&&t>=t2}).sort(function(x,y){return terminTs(x)-terminTs(y)});
  var laufend=es.filter(function(e){return e.status==='laufend'});
  var offen=auftraege().filter(function(a){if(a.status==='abgeschlossen')return false;return !einsaetzeOf(a).some(function(e){return e.status!=='erledigt'})}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
  var rech=auftraege().filter(function(a){return a.status==='abgeschlossen'&&!reVersandt(a.rechnung)&&!reBezahlt(a.rechnung)&&!keineRechnung(a)}).sort(function(x,y){return (x.closedAt||0)-(y.closedAt||0)});
  var zahlung=auftraege().filter(function(a){return a.rechnung&&!reBezahlt(a.rechnung)&&((reVersandt(a.rechnung)&&!reGleichBezahlt(a))||trOffen(a)>e4())});
  var ueberfaellig=zahlung.filter(function(a){return reUeberfaelligTage(a.rechnung)>0});
  var erledigt=recs('einsatz').filter(function(e){return e.status==='erledigt'&&auftragOf(e)}).sort(function(x,y){return (y.erledigtAt||0)-(x.erledigtAt||0)}).slice(0,6);
  return {verpasst:verpasst,heute:heute,morgen:morgen,bald:bald,laufend:laufend,offen:offen,rech:rech,zahlung:zahlung,ueberfaellig:ueberfaellig,erledigt:erledigt};
}
function dsec(title,count,inner,cls,empty,extra){
  return '<section class="dsec '+(cls||'')+'"><h2>'+title+' <span class="cnt">'+count+'</span>'+(extra||'')+'</h2>'+(count?inner:'<div class="emptyline">'+(empty||'Nichts offen.')+'</div>')+'</section>';
}
function bestellOffen(){return auftraege().filter(function(a){var b=a.bestellung;return a.status!=='abgeschlossen'&&b&&b.rows&&b.rows.some(function(r){return String(r.text||'').trim()})&&bestellStatus(b)!=='geliefert'})}
/* Admin-Startseite: Terminkonflikte der Mitarbeitenden (Vorschlag nicht eingetragen, Zeit schon belegt) */
function konfliktAdminListe(){return recs('einsatz').filter(function(e){return e.status!=='erledigt'&&!(e.termin&&e.termin.datum)&&!!(e.konflikt&&e.konflikt.datum)&&!!e.zugewiesen&&!!auftragOf(e)}).sort(function(x,y){var a=x.konflikt.datum+' '+(x.konflikt.zeit||''),b=y.konflikt.datum+' '+(y.konflikt.zeit||'');return a<b?-1:a>b?1:0})}
function konfliktAdminZeile(e){var a=auftragOf(e),mu=rec(e.zugewiesen),txt=(mu?mu.name:'Mitarbeitende')+': Vorschlag '+fmtDate(e.konflikt.datum)+' '+(e.konflikt.zeit||'')+' – Zeit hat bereits einen Termin'+(e.konflikt.mit?' ('+e.konflikt.mit+')':'')+'. Wartet, bis eine andere Zeit festgelegt wird.';return orderRow(a,{act:'open-a',extra:esc(txt),pill:'<span class="pill red">Konflikt</span>'})}
function dashHTML(){
  var d=dashData(),st=settings(),spaet=d.rech.filter(function(a){return rechnungAlterTage(a)>=st.tageBisRechnung}).length,bo=bestellOffen(),L='',R='';
  var zeHeute=zeFehlendHeute(),zeFehl=zeMonth(Auth.user.id,curMonat()).fehlend.length;
  L+=vgDueHTML()+standortFrageHTML()+vorschlaegeHTML()+meineTermineHTML()+laufBannerHTML()+konto42HTML();
  if(d.verpasst.length)L+=dsec('Verpasste Termine',d.verpasst.length,einsatzRows(d.verpasst,'red'),'red');
  var kfA=isAdmin()?konfliktAdminListe():[];if(kfA.length)L+=dsec('Terminkonflikte',kfA.length,kfA.map(konfliktAdminZeile).join(''),'red');
  if(d.laufend.length)L+=dsec('Läuft gerade',d.laufend.length,einsatzRows(d.laufend,'gold'));
  L+=dsec('Heute',d.heute.length,einsatzRows(d.heute),'','Heute stehen keine Termine mehr an.');
  var mo=d.morgen.map(function(e){var vb=e.zeit&&e.zeit.ansatz;return orderRow(auftragOf(e),{e:e,pill:'<span class="pill '+(vb?'ok':'gold')+'">'+(vb?'Ansatz gesetzt':'Ansatz offen')+'</span>'})}).join('');
  L+=dsec('Morgen',d.morgen.length,mo,'','Für morgen sind keine Termine geplant.',d.morgen.length?'<button class="btn sm" data-act="plan-morgen">'+I.share+'Plan teilen</button>':'');
  if(d.bald.length)L+=dsec('Nächste Tage',d.bald.length,einsatzRows(d.bald.slice(0,5))+(d.bald.length>5?'<button class="linkbtn" data-act="nav" data-t="kal">Alle '+d.bald.length+' Termine im Kalender</button>':''));
  function todo(lab,n,attrs,red,sub){return '<button class="todo'+(red&&n?' red':'')+'" data-act="todo" '+attrs+'><b>'+n+'</b><span>'+lab+'<small>'+sub+'</small></span>'+I.chevR+'</button>'}
  var vp=vgSort(vgOffene());
  R+=dsec('Pendenzen',vp.length,vp.slice(0,5).map(vgRow).join('')+(vp.length>5?'<button class="linkbtn" data-act="vg-all">Alle '+vp.length+' Pendenzen</button>':''),vp.some(vgSpaet)?'red':'','Keine offenen Rückrufe oder Reklamationen.',vp.length?'':'');
  R+='<section class="dsec"><h2>Im Büro erledigen</h2><div class="todos">'+
    (hatSg()?todo('Anfragen ohne Termin',d.offen.length,'data-go="alle" data-st="ohne"',false,'Termin planen oder Servicegang starten'):todo('Offene Aufträge',d.offen.length,'data-go="alle" data-st="offen"',false,'Fertige abschliessen und verrechnen'))+
    (hatSg()&&laVerkaufOffen().length?todo('Offene Verkäufe',laVerkaufOffen().length,'data-go="alle" data-st="offen" data-art="verkauf"',false,'Zahlung erfassen oder abschliessen'):'')+
    (!braucht('bestell')&&!bo.length?'':todo('Bestellungen offen',bo.length,'data-go="alle" data-st="bestoffen"',false,'Bestellen, übergeben und abschliessen'))+
    todo('Rechnungen verschicken',d.rech.length,'data-go="rech"',spaet>0,spaet?spaet+' davon seit mehr als '+st.tageBisRechnung+' Tagen fällig':'Abgeschlossene Aufträge')+
    (function(){try{var L=d.zahlung.filter(function(a){return !(reUeberfaelligTage(a.rechnung)>0)}),sm=0;L.forEach(function(a){try{sm+=reGeld(a).offen||0}catch(e){}});
      return todo('Verschickt, Zahlung offen',L.length,'data-go="rech"',false,geldSummeHTML(L,function(a){return reGeld(a).draussen}))}catch(e){return ''}})()+
    todo('Zahlungen überfällig',d.ueberfaellig.length,'data-go="rech"',true,'Mahnung prüfen')+rzHeute()+'</div></section>';
  R+=dsec('Kürzlich erledigt',d.erledigt.length,d.erledigt.slice(0,4).map(function(e){return orderRow(auftragOf(e),{e:e,pill:'<span class="pill ok">Erledigt '+esc(fmtStamp(e.erledigtAt).split(',')[0])+'</span>'})}).join(''),'','Noch nichts erledigt.');
  return '<div class="dash2"><div>'+L+'</div><div>'+R+'</div></div>';
}
function isoOf(t){if(!t)return '';var d=new Date(t);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())}
function rechnungenHTML(){
  var d=dashData(),st=settings();
  var h='<p class="lead" style="color:var(--ink-2);margin:0 0 16px">Welche Rechnungen noch verschickt werden müssen, auf welche die Zahlung noch aussteht und welche bezahlt sind. Ziel: spätestens '+st.tageBisRechnung+' Tage nach Auftragsabschluss verschicken. Antippen öffnet die Rechnung.</p>';
  var kvo=kvRechOffen();h+=dsec('Kostenvoranschlag ohne Antwort',kvo.length,lpListe('rkv',kvo,function(a){return orderRow(a,{act:'open-a',extra:'Die Antwort bestimmt die Gebühr auf der Rechnung',pill:'<span class="pill gold">KV-Antwort fehlt</span>'})}),'','Keine offenen Antworten.');
  h+=dsec('Noch nicht verschickt',d.rech.length,lpListe('rneu',d.rech,function(a){var age=rechnungAlterTage(a),t=totals(a.rechnung||{}),ex=a.rechnung&&a.rechnung.firstExportAt;
    return orderRow(a,{act:'open-rech',cls:age>=st.tageBisRechnung?'red':'',extra:age<1?'heute abgeschlossen':'abgeschlossen vor '+age+(age===1?' Tag':' Tagen'),pill:'<span class="pill '+(age>=st.tageBisRechnung?'red':'')+'">'+(ex?'PDF erstellt':'Entwurf')+'</span>'+(kvOhneAntwort(a)?'<span class="pill gold">KV-Antwort fehlt</span>':'')+(a.rechnung&&a.rechnung.positionen?'<span class="pill">CHF '+chf(reGeld(a).total)+'</span>':'')})}),'','Keine Rechnung wartet auf den Versand.');
  var off=d.zahlung.slice().sort(function(x,y){return reFaelligISO(x.rechnung,st)<reFaelligISO(y.rechnung,st)?-1:1});
  h+=dsec('Verschickt, Zahlung offen',off.length,lpListe('roff',off,function(a){var re=a.rechnung,ue=reUeberfaelligTage(re,st);
    return orderRow(a,{act:'open-rech',cls:ue?'red':'',extra:ue?'seit '+ue+(ue===1?' Tag':' Tagen')+' überfällig':'zahlbar bis '+fmtDate(reFaelligISO(re,st)),pill:rePill(re,st)+reOffenPill(a)})}),'','Keine offenen Zahlungen.');
  var bez=auftraege().filter(function(a){return reBezahlt(a.rechnung)}).sort(function(x,y){return (y.rechnung.bezahltAt||0)-(x.rechnung.bezahltAt||0)}).slice(0,10);
  h+=dsec('Zuletzt bezahlt',bez.length,bez.map(function(a){return orderRow(a,{act:'open-rech',pill:rePill(a.rechnung,st)+'<span class="pill ok">CHF '+chf(reGeld(a).total)+'</span>'})}).join(''),'','Noch keine Rechnung als bezahlt markiert.');
  return h;
}
/* Offene Erste Übersichten (noch nicht in einen Auftrag umgewandelt). Erscheinen übergreifend unter Aufträge: in der Liste unabhängig von Filtern und in der Suche */
function offeneEU(toks){
  return recs('uebersicht').filter(function(h){
    if(h.convertedTo)return false;
    if(!toks||!toks.length)return true;
    var k=kundeOf(h),art=(artWahl(EU_ART,h.art).filter(function(x){return x[0]===h.art})[0]||[0,''])[1];
    var t=[k?kName(k):'',k?kTelText(k):'',k?kAddr(k):'',k&&k.kundenNr?k.kundenNr:'',String((h.kv&&h.kv.befund)||''),art,'Erste Übersicht'].join(' ').toLowerCase();
    return toks.every(function(w){return suchHat(t,w)});
  }).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
}
/* ---------- Kostenvoranschlag: noch nicht verschickt (oben bei Aufträgen) und ohne Antwort (bei Rechnungen) ---------- */
/* ---------- Garantie und Kulanz: kein Kostenvoranschlag nötig. Wird trotzdem ein Dokument gewünscht, wird es ohne Kosten angepasst ---------- */
function kvFall(a){
  if(!a||isEU(a))return '';
  var b=abrOf(a);   /* ab 1.30: die Abrechnung gilt für den ganzen Auftrag */
  return b.art==='rechnung'?'':b.art;
}
function kvEntfaellt(a){return !!kvFall(a)}
function kvFallTitle(fall,EN){
  if(EN)return fall==='garantie'?'Quotation – warranty':'Quotation – goodwill';
  return fall==='garantie'?t_('Kostenvoranschlag – Garantiefall'):t_('Kostenvoranschlag – Kulanz');
}
function kvFallSub(fall,EN){
  if(EN)return fall==='garantie'?'Warranty case – no costs for you':'Goodwill – no costs for you';
  return fall==='garantie'?t_('Garantiefall – keine Kosten für Sie'):t_('Kulanz – keine Kosten für Sie');
}
function kvFallFeeText(snap,EN){
  var g=snap.fall==='garantie';
  if(EN)return (g?'The listed work and parts are carried out under warranty.':'The listed work and parts are carried out as a goodwill gesture.')+' No costs will be charged to you. We do not charge a fee for this quotation.';
  return (g?t_('Die aufgeführten Arbeiten und Teile erfolgen im Rahmen der Garantie.'):t_('Die aufgeführten Arbeiten und Teile erfolgen aus Kulanz.'))+t_(' Für Sie entstehen dabei keine Kosten. Eine Gebühr für diesen Kostenvoranschlag berechnen wir nicht.');
}
function kvFallCoverText(snap,EN){
  return EN?'This quotation is for your information only. It is not binding, as no costs arise for you. If you still have questions, please contact us.':t_('Dieser Kostenvoranschlag dient Ihrer Information. Er ist nicht verbindlich, weil für Sie keine Kosten entstehen. Bei Fragen melden Sie sich bitte bei uns.');
}
function kvFallMailText(h){
  var en=aLang(h)==='en',k=kundeOf(h),st=settings(),g=kvFall(h)==='garantie',L=[anredeZeile(k,DOCLG)+',',''];
  L.push(en?'Thank you for your enquiry. Please find attached our confirmation: '+(g?'the work on your device is carried out under warranty.':'the work on your device is carried out as a goodwill gesture.')+' No costs will be charged to you.'
           :t_('vielen Dank für Ihre Anfrage. Im Anhang finden Sie unsere Bestätigung: ')+(brGeraete()?(g?t_('Die Arbeiten an Ihrem Gerät erfolgen im Rahmen der Garantie.'):t_('Die Arbeiten an Ihrem Gerät erfolgen aus Kulanz.')):(g?t_('Die aufgeführten Arbeiten und Teile erfolgen im Rahmen der Garantie.'):t_('Die aufgeführten Arbeiten und Teile erfolgen aus Kulanz.')))+t_(' Für Sie entstehen dabei keine Kosten.'),'');
  L.push(en?'If you have any questions, simply call us on '+st.telefon+' or reply to this email.':t_('Bei Fragen rufen Sie uns einfach an unter ')+st.telefon+t_(' oder antworten Sie auf diese E-Mail.'),'');
  L.push(en?'Kind regards':t_('Freundliche Grüsse'),'');L.push.apply(L,mailSignatur());return L.join('\n');
}
function kvFallHTML(h){
  var g=kvFall(h)==='garantie',lab=g?'Garantiefall':'Kulanz';
  return '<div class="card" id="kvCard"><h2>Kostenvoranschlag <span class="pill gold">'+lab+'</span></h2>'+
    '<div class="note gold" style="margin:0 0 12px"><b>'+lab+': Der Kunde zahlt nichts.</b> Ein Kostenvoranschlag ist dafür nicht nötig und fällt im Ablauf weg.</div>'+
    '<p class="hint" style="margin:0 0 12px">Wenn du dem Kunden trotzdem ein Dokument geben willst, wird es automatisch angepasst: Text auf '+(g?'Garantie':'Kulanz')+', ohne Gebühr und ohne Kosten.</p>'+
    '<div class="actions" style="margin:0 0 4px"><button class="btn" data-act="doc-make" data-typ="kv">'+I.pdf+'KV als PDF</button><button class="btn" data-act="kv-mail">'+I.mail+'Per E-Mail senden</button></div></div>';
}
/* Erinnerung „Nachfassen“ in der Übersicht: gesendete Kostenvoranschläge ohne Antwort. Rot, wenn nachzufassen ist oder der KV nicht mehr gilt */
function kvNachUebersicht(){var o=kvOffen();if(!o.length)return '';
  return dsec('Nachfassen (Kostenvoranschläge ohne Antwort)',o.length,
    '<p class="hint" style="margin:0 0 8px">Der Mitarbeiter ist bei einem Abgleich informiert.</p>'+
    o.slice(0,40).map(function(x){var a=x.a,f=x.tage>=KV_NACH_TAGE,ab=kvAbgelaufen(a);
      return orderRow(a,{e:null,cls:(f||ab)?'red':'',extra:'gesendet '+fmtDate(isoOf(a.kv.gesendetAt))+' · vor '+x.tage+' Tagen'+(f?' · <b style="color:var(--warn)">Nachfassen fällig</b>':'')+(ab?' · <b style="color:var(--warn)">nicht mehr gültig</b>':'')})}).join(''))}
function offeneKV(){
  return recs('auftrag').filter(function(a){var kv=a.kv;
    return !!(kv&&!kv.gesendetAt&&!kv.antwort&&!kvEntfaellt(a)&&(kv.gebuehr!=null||(kv.positionen&&kv.positionen.length))&&!a.archiviert&&a.status!=='abgeschlossen');
  }).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
}
function kvOhneAntwort(a){if(kvEntfaellt(a))return false;var kv=a&&a.kv;return !!(kv&&!kv.antwort&&(+kv.gebuehr>0||(kv.positionen&&kv.positionen.length)))}
function kvRechOffen(){
  return recs('auftrag').filter(function(a){return !a.archiviert&&kvOhneAntwort(a)&&(a.status==='abgeschlossen'||einsaetzeOf(a).length>0)}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
}
function alleHTML(){
  var f=S.flt,del=!!S.delMode,sel=S.delSel||(S.delSel={}),bo=bestellOffen().map(function(a){return a.id});
  if(S.aview==='eu')return alleTabsHTML()+euListHTML();
  if(S.aview==='pend')return vgListHTML();
  var list=auftraege().filter(function(a){var st=auftragStatus(a);if(del&&!archivierbar(a))return false;
    if(f.status==='offen'&&(st==='abgeschlossen'||st==='verrechnet'||st==='bezahlt'))return false;
    if(f.status==='ohne'&&(!istService(a)||a.status==='abgeschlossen'||einsaetzeOf(a).some(function(e){return e.status!=='erledigt'})))return false;
    if(f.status==='anfrage'&&st!=='anfrage')return false;if(f.status==='bestoffen'&&bo.indexOf(a.id)<0)return false;
    if(f.status==='abgeschlossen'&&st!=='abgeschlossen')return false;
    if(f.status==='verrechnet'&&st!=='verrechnet')return false;
    if(f.status==='bezahlt'&&st!=='bezahlt')return false;
    if(f.art!=='alle'&&auftragArt(a)!==f.art)return false;return true}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
  function seg(name,opts){return '<div class="seg filters" style="margin-bottom:10px">'+opts.map(function(o){return '<button data-act="flt" data-f="'+name+'" data-v="'+o[0]+'" aria-pressed="'+(f[name]===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'}
  var n=Object.keys(sel).filter(function(id){return sel[id]&&rec(id)}).length;
  var h=alleTabsHTML()+seg('status',[['alle','Alle'],['offen','Offen'],['anfrage','Anfrage'],['ohne','Ohne Termin'],['bestoffen','Bestellung offen'],['abgeschlossen','Abgeschlossen'],['verrechnet','Rechnung verschickt'],['bezahlt','Bezahlt']].filter(function(o){return f.status===o[0]||!(o[0]==='ohne'&&!hatSg()||o[0]==='bestoffen'&&!braucht('bestell'))}))+
    seg('art',artWahl([['alle','Alle Arten'],['reparatur','Serviceeinsatz'],['werkstatt','Werkstatt'],['installation','Installation'],['bestellung','Bestellung'],['anfrage','Art offen']],f.art));
  h+='<div class="listhead"><span class="hint">'+list.length+(list.length===1?' Auftrag':' Aufträge')+'</span>'+(!del&&pDelete()&&list.some(archivierbar)?'<button class="btn ghost sm" data-act="del-mode">'+I.box+'Aufträge archivieren</button>':'')+'</div>';
  if(del)h+='<div class="note">Komplett abgeschlossene Aufträge zum Archivieren antippen'+(isAdmin()?'':' (abgeschlossen und bezahlt)')+'. Archivierte Aufträge sind in den Profilen ausgeblendet und bleiben beim Admin im Archiv erhalten. Nichts wird gelöscht.</div>';
  if(!del){var kvOff=offeneKV();if(kvOff.length)h+=dsec('Kostenvoranschläge (noch nicht verschickt)',kvOff.length,kvOff.map(function(a){return orderRow(a,{e:null,extra:'Kostenvoranschlag fertig, noch nicht an den Kunden gesendet',pill:'<span class="pill gold">Noch nicht verschickt</span>'})}).join(''))}
  if(!del){var vtH=vertragUebersicht();if(vtH)h+=vtH}
  if(!del){var kvNachH=kvNachUebersicht();if(kvNachH)h+=kvNachH}
  if(!del){var euOff=offeneEU();if(euOff.length)h+=dsec('Erste Übersichten (offen)',euOff.length,euOff.map(euRow).join(''))}
  h+=list.length?lpListe('alle|'+f.status+'|'+f.art+(del?'|del':''),list,function(a){var nt=nextTermin(a);return del?orderRow(a,{act:'del-sel',check:1,sel:!!sel[a.id],extra:nt?'Termin '+terminLabel(nt):''}):orderRow(a,{e:null,extra:nt?'Termin '+terminLabel(nt):''})}):'<div class="empty"><h2>Keine Aufträge</h2><div>'+(f.status!=='alle'||f.art!=='alle'?'Für diese Auswahl gibt es nichts. Oben einen anderen Filter wählen.':'Mit „Neu“ legst du einen Auftrag, eine Bestellung oder eine Kundenanfrage an.')+'</div></div>';
  if(del)h+='<div class="delbar"><span class="hint">'+(n?n+(n===1?' Auftrag':' Aufträge')+' ausgewählt':'Noch nichts ausgewählt')+'</span><button class="btn" data-act="del-mode">Abbrechen</button><button class="btn" data-act="del-all">Alle angezeigten wählen</button><button class="btn primary" data-act="del-go"'+(n?'':' disabled')+'>'+I.box+(n?n+' archivieren':'Archivieren')+'</button></div>';
  return h;
}
function alleTabsHTML(){var ne=recs('uebersicht').filter(function(h){return !h.convertedTo}).length,np=vgOffene().length;return '<div class="seg" style="margin-bottom:12px"><button data-act="aview" data-v="" aria-pressed="'+(S.aview!=='eu'&&S.aview!=='pend')+'">Aufträge</button><button data-act="aview" data-v="eu" aria-pressed="'+(S.aview==='eu')+'">Erste Übersichten'+(ne?' ('+ne+')':'')+'</button><button data-act="aview" data-v="pend" aria-pressed="'+(S.aview==='pend')+'">Pendenzen'+(np?' ('+np+')':'')+'</button></div>'}
/* ---------- Suche ---------- */
function searchHTML(q){
  var toks=q.toLowerCase().split(/\s+/).filter(Boolean),hits={},kHits=[];
  function dateKeys(t){if(!t)return '';var iso=typeof t==='number'?isoOf(t):t;var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);if(!m)return '';return [m[3]+'.'+m[2]+'.'+m[1],m[2]+'.'+m[1],m[1]+'-'+m[2],iso].join(' ')}
  function kText(k){return [kName(k),k.firma,kTelText(k),kTelDigits(k),mailsText(k),kAddr(k),k.kundenNr].join(' ').toLowerCase()}
  function aText(a){var s=[a.nr,(a.nrAlt||[]).join(' '),a.titel,a.anfrage&&a.anfrage.text,a.notiz,ART[auftragArt(a)],dateKeys(a.createdAt),dateKeys(a.closedAt)];
    ((a.bestellung&&a.bestellung.rows)||[]).forEach(function(r){s.push(r.text,r.artnr)});
    einsaetzeOf(a).forEach(function(e){var f=e.f||{};s.push(f.geraet_modell,f.geraet_serie,f.befund,f.arbeiten,f.fehler_kunde,f.techniker,f.monteure,dateKeys(f.datum),dateKeys(e.termin&&e.termin.datum),dateKeys(e.erledigtAt));
      (e.rows||[]).forEach(function(r){s.push(r.geraet,r.serie,r.bezeichnung,r.artnr)})});
    return s.filter(Boolean).join(' ').toLowerCase()}
  recs('kunde').forEach(function(k){var t=kText(k);if(toks.every(function(w){return suchHat(t,w)||(digits(w).length>=4&&kTelDigits(k).indexOf(digits(w))>=0)}))kHits.push(k)});
  auftraege().forEach(function(a){var k=kundeOf(a),t=aText(a)+' '+(k?kText(k):'');if(toks.every(function(w){return suchHat(t,w)}))hits[a.id]=a});
  var list=Object.keys(hits).map(function(id){return hits[id]}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
  var rel=[];kHits.forEach(function(k){auftraegeOf(k).forEach(function(a){if(!hits[a.id]&&rel.indexOf(a)<0)rel.push(a)})});
  var h='';
  h+=dsec('Kunden',kHits.length,kHits.slice(0,12).map(function(k){var n=auftraegeOf(k).length;
    return '<button class="orow" data-act="open-k" data-id="'+k.id+'"><span class="who">'+esc(kName(k))+'</span><span class="meta">'+esc(kAddr(k))+(kTel1(k)?' · '+kTelLinks(k):'')+'</span><span class="meta">'+n+(n===1?' Auftrag':' Aufträge')+(k.kundenNr?' · Kunden-Nr. '+esc(k.kundenNr):'')+'</span></button>'}).join(''),'','Kein Kunde gefunden.');
  h+=dsec('Aufträge',list.length,list.slice(0,40).map(function(a){var nt=nextTermin(a);return orderRow(a,{extra:nt?'Termin '+terminLabel(nt):''})}).join(''),'','Kein Auftrag gefunden.');
  var euHits=offeneEU(toks);if(euHits.length)h+=dsec('Erste Übersichten (offen)',euHits.length,euHits.slice(0,40).map(euRow).join(''));
  var vgHits=recs('vorgang').filter(function(v){var k=kundeOf(v),t=[k?kText(k):'',v.text,vgTypLabel(v.typ,v.kanal),VG_KANAL[v.kanal],v.rufnr,vgNotizen(v).map(function(n){return n.t}).join(' ')].join(' ').toLowerCase();return toks.every(function(w){return suchHat(t,w)})}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
  if(vgHits.length)h+=dsec('Pendenzen und Reklamationen',vgHits.length,vgHits.slice(0,40).map(vgRow).join(''));
  if(rel.length)h+=dsec('Weitere Aufträge derselben Kunden',rel.length,rel.slice(0,20).map(function(a){return orderRow(a,{extra:lastWork(a)})}).join(''));
  return h;
}
function lastWork(a){var es=einsaetzeOf(a).filter(function(e){return e.status==='erledigt'});var e=es[es.length-1];if(!e)return a.anfrage?'Kundenanfrage: '+esc(lwKurz(a.anfrage.text,60)):'';
  var f=e.f||{};return esc(fmtDate(f.datum)+': '+lwKurz(f.arbeiten||f.befund||f.geraet_modell||'',70))}
function lwKurz(t,n){t=String(t||'').replace(/\s*\n+\s*/g,' · ').replace(/\s+/g,' ').trim();if(t.length<=n)return t;var c=t.slice(0,n),i=c.lastIndexOf(' ');if(i>n*0.6)c=c.slice(0,i);return c.replace(/[\s·,;:–-]+$/,'')+' …'}

/* ---------- Kalender ---------- */
function calMap(){
  var map={},nowTs=Date.now();
  function add(d,cls,e,a){if(!d)return;(map[d]=map[d]||[]).push({cls:cls,e:e,a:a})}
  recs('einsatz').forEach(function(e){var a=auftragOf(e);if(!a)return;
    if(e.status==='erledigt')add(isoOf(e.erledigtAt)||(e.f&&e.f.datum),'ok',e,a);
    else if(e.termin&&e.termin.datum)add(e.termin.datum,terminTs(e)<nowTs&&e.status==='geplant'?'red':'',e,a)});
  auftraege().forEach(function(a){if(a.anfrage&&a.anfrage.at)add(isoOf(a.anfrage.at),'tel',null,a)});
  Object.keys(map).forEach(function(d){map[d].sort(function(x,y){return ((x.e&&terminTs(x.e))||0)-((y.e&&terminTs(y.e))||0)})});
  return map;
}
function calRow(x){return x.e?orderRow(x.a,{e:x.e,cls:x.cls==='red'?'red':'',pill:x.cls==='ok'?'<span class="pill ok">Erledigt</span>':(x.cls==='red'?'<span class="pill red">Verpasst</span>':null)}):orderRow(x.a,{extra:'Kundenanfrage'})}
function tagLang(iso){var d=new Date(iso+'T12:00:00');return ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'][d.getDay()]+', '+datumLang(iso,'de')}
function calDayDialog(iso){
  var items=calMap()[iso]||[];if(!items.length)return;
  openDialog('<h2>'+esc(tagLang(iso))+'</h2><p>'+items.length+(items.length===1?' Eintrag':' Einträge')+'. Antippen öffnet den Auftrag.</p><div class="daylist">'+items.map(calRow).join('')+'</div>'+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>');
}
function calendarHTML(){return vorschlaegeHTML()+calendarHTMLBasis()}
function calendarHTMLBasis(){
  var now=new Date();if(!S.cal)S.cal={y:now.getFullYear(),m:now.getMonth(),sel:isoOf(Date.now())};
  var y=S.cal.y,m=S.cal.m,first=new Date(y,m,1),start=new Date(first);start.setDate(1-((first.getDay()+6)%7));
  var map=calMap(),today=isoOf(Date.now());
  var mn=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  var h='<div class="calwrap"><div><div class="calhead"><button class="iconbtn" data-act="cal" data-d="-1" aria-label="Vormonat">'+I.back+'</button><h2>'+mn[m]+' '+y+'</h2>'+
    '<button class="btn" data-act="cal" data-d="0">Heute</button><button class="iconbtn" data-act="cal" data-d="1" aria-label="Nächster Monat" style="transform:scaleX(-1)">'+I.back+'</button></div><div class="cal">';
  ['Mo','Di','Mi','Do','Fr','Sa','So'].forEach(function(d){h+='<div class="dow">'+d+'</div>'});
  for(var i=0;i<42;i++){var d=new Date(start);d.setDate(start.getDate()+i);var iso=isoOf(d.getTime()),items=map[iso]||[];
    h+='<button data-act="calday" data-d="'+iso+'" class="'+(d.getMonth()!==m?'other ':'')+(iso===today?'today':'')+'" aria-pressed="'+(S.cal.sel===iso)+'" aria-label="'+esc(tagLang(iso))+(items.length?', '+items.length+(items.length===1?' Eintrag':' Einträge'):'')+'"><span>'+d.getDate()+'</span><span class="dots">'+
      items.slice(0,5).map(function(x){return '<i class="'+x.cls+'"></i>'}).join('')+'</span></button>'}
  h+='</div><p class="hint" style="margin:10px 0 18px">Einen Tag antippen zeigt seine Einträge.'+qh('Punkte: Blau geplant, Rot verpasst, Grün erledigt, Grau Kundenanfrage, Gold Kalendereintrag. Goldener Ring: erledigt, grüner Ring: daraus wurde ein Auftrag. Kürzel vorne: verantwortlich. Hinten (Kürzel Datum): erfasst von, am.')+'</p></div>';
  var sel=map[S.cal.sel]||[];
  h+='<div class="calday">'+dsec(esc(tagLang(S.cal.sel)),sel.length,sel.map(calRow).join(''),'','An diesem Tag ist nichts eingetragen.')+'</div></div>';
  return h;
}
/* ---------- Dokumente: alle PDFs, E-Mails und Unterlagen aller Aufträge, nach Zeit ---------- */
var PDFV={p:null,
  load:function(){if(this.p)return this.p;
    this.p=(async function(){
      async function unpack(id){var el=document.getElementById(id);if(!el)throw new Error('fehlt');if(!window.DecompressionStream||DecompressionStream.alt)throw new Error('alt');
        var s=atob(el.textContent.trim()),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
        return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()}
      var lu=URL.createObjectURL(new Blob([await unpack('pdfjsLib')],{type:'text/javascript'}));
      var wu=URL.createObjectURL(new Blob([await unpack('pdfjsWorker')],{type:'text/javascript'}));
      var lib=await import(lu);window.pdfjsWorker=await import(wu);lib.GlobalWorkerOptions.workerSrc=wu;return lib})();
    this.p.catch(function(){PDFV.p=null});return this.p}};
async function pdfRender(bytes,box){
  var tok=String(Math.random());box.dataset.tok=tok;
  try{var lib=await PDFV.load(),doc=await lib.getDocument({data:new Uint8Array(bytes)}).promise;
    if(box.dataset.tok!==tok)return;box.innerHTML='';
    var w=Math.max(260,box.clientWidth||600),dpr=Math.min(2.5,window.devicePixelRatio||1);
    for(var i=1;i<=doc.numPages;i++){var pg=await doc.getPage(i);if(box.dataset.tok!==tok)return;
      var v0=pg.getViewport({scale:1}),vp=pg.getViewport({scale:w/v0.width*dpr});
      var c=document.createElement('canvas');c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);c.className='pvpage';c.setAttribute('role','img');c.setAttribute('aria-label','Seite '+i+' von '+doc.numPages);
      box.appendChild(c);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}
    try{doc.destroy()}catch(e){}
  }catch(e){console.error(e);if(box.dataset.tok===tok)box.innerHTML='<div class="note warn">Die Vorschau lässt sich hier nicht anzeigen. Mit „Herunterladen“ öffnest du das PDF in der PDF-App.</div>'}
}
var DOC_CAT={servicerapport:'auftrag',infoblatt:'auftrag',zwischenbericht:'auftrag',gutschrift:'rechnung',teilrechnung:'rechnung',telefon:'auftrag',kv:'kv',eu:'kv',rechnung:'rechnung',auftragsinfos:'auftrag'};
var DOC_FILTER=[['alle','Alle'],['auftrag','Aufträge'],['kv','KV und Erste Übersichten'],['rechnung','Rechnungen'],['mahnung','Mahnungen'],['mail','E-Mails'],['anlage','Unterlagen']];
function docLabel(d){if(d.typ==='rechnung')return d.stufe?STUFE_LABEL[d.stufe]:'Rechnung';
  if(d.typ==='servicerapport'){var e=rec(d.einsatzId);return 'Formular '+typName(e?e.type:'SR')}return DOCTYP[d.typ]||'Dokument'}
function alleDokumente(mitFruehere){
  var out=[];
  recs('auftrag').forEach(function(a){
    (a.docs||[]).forEach(function(d){if(!mitFruehere&&!docAktiv(d))return;out.push({key:'d:'+a.id+':'+d.id,kind:'doc',a:a,x:d,at:d.createdAt||0,cat:d.typ==='rechnung'&&d.stufe?'mahnung':(DOC_CAT[d.typ]||'auftrag'),label:docLabel(d),title:docTitel(d)||docLabel(d)})});
    (a.mails||[]).forEach(function(m){out.push({key:'m:'+a.id+':'+m.id,kind:'mail',a:a,x:m,at:m.at||0,cat:'mail',label:'E-Mail',title:m.subject||'E-Mail'})});
    (a.anlagen||[]).forEach(function(u){out.push({key:'u:'+a.id+':'+u.id,kind:'anlage',a:a,x:u,at:u.at||0,cat:'anlage',label:'Unterlage',title:u.name||'Unterlage'})});
  });
  return out.sort(function(p,q){return q.at-p.at});
}
function docEntry(key){return alleDokumente(true).filter(function(x){return x.key===key})[0]||null}
function docStale(x){return x.kind==='doc'&&docIsStale(x.a,x.x)}
function docIcon(x){return x.kind==='mail'?I.mail:(x.kind==='anlage'&&x.x.type!=='application/pdf'?I.camera:I.doc)}
function tagGruppe(ts){var t0=new Date();t0.setHours(0,0,0,0);var t=t0.getTime();if(ts>=t)return 'Heute';if(isoOf(ts)===isoOf(t-43200000))return 'Gestern';return tagLang(isoOf(ts))}
function docRowHTML(x){var k=kundeOf(x.a),st=docStale(x),tm=fmtStamp(x.at).split(', ');
  return '<button class="drow" data-act="dv-sel" data-k="'+esc(x.key)+'"'+(S.docSel===x.key?' aria-current="true"':'')+'><span class="ic cat-'+x.cat+'">'+docIcon(x)+'</span>'+
    '<span class="t"><b>'+esc(x.title)+'</b><span>'+esc(x.label)+' · '+esc(kShort(k))+(x.a.nr?' · '+esc(x.a.nr):'')+'</span>'+(x.kind==='mail'&&x.x.to?'<span>an '+esc(x.x.to)+'</span>':'')+(x.kind==='doc'&&x.x.typ==='rechnung'?rechnungVersandZeile(x.a,x.x):'')+(st?'<span class="stale">Daten seither geändert</span>':'')+'</span>'+
    '<span class="when">'+esc(tm[1]||'')+'</span></button>'}
function docsTabHTML(){
  if(S.dview==='auftr')return docsAuftraegeHTML();
  var f=S.dflt||'alle',q=String(S.q||'').trim().toLowerCase().split(/\s+/).filter(Boolean),all=alleDokumente();
  var list=all.filter(function(x){if(f!=='alle'&&x.cat!==f)return false;if(S.dvon&&x.at<new Date(S.dvon+'T00:00:00').getTime())return false;if(S.dbis&&x.at>new Date(S.dbis+'T23:59:59').getTime())return false;if(!q.length)return true;
    var k=kundeOf(x.a),t=[x.title,x.label,kName(k),kAddr(k),k&&k.kundenNr,x.a.nr,fmtStamp(x.at),x.kind==='mail'?x.x.to:''].join(' ').toLowerCase();return q.every(function(w){return suchHat(t,w)})});
  var h=dviewSwitch()+dateWindowHTML()+'<div class="seg filters" style="margin-bottom:10px">'+DOC_FILTER.map(function(o){var n=o[0]==='alle'?all.length:all.filter(function(x){return x.cat===o[0]}).length;
    return '<button data-act="dflt" data-v="'+o[0]+'" aria-pressed="'+(f===o[0])+'">'+o[1]+(n?' <span class="cnt">'+n+'</span>':'')+'</button>'}).join('')+'</div>'+
    '<p class="hint" style="margin:0 0 6px">Dokumente, E-Mails und Unterlagen aus allen Aufträgen, neueste zuerst. Die Suche oben filtert.</p>';
  if(!list.length)return h+'<div class="empty"><h2>Keine Dokumente</h2><div>'+(all.length?'Für diese Auswahl gibt es nichts. Anderen Filter wählen oder die Suche leeren.':'PDFs, die du in einem Auftrag erstellst, und E-Mails an Kunden erscheinen hier, nach Datum geordnet.')+'</div></div>';
  if(!S.docSel||!list.some(function(x){return x.key===S.docSel}))S.docSel=list[0].key;
  var rows=lpListe('docs|'+f,list,function(x,i,L){var g=tagGruppe(x.at);return (i&&tagGruppe(L[i-1].at)===g?'':'<div class="dgroup">'+esc(g)+'</div>')+docRowHTML(x)});
  return h+'<div class="docsplit"><div class="doclist2">'+rows+'</div><div class="docpane" id="docPane" aria-live="polite"></div></div>';
}
function docViewHTML(x,mode,back){
  var k=kundeOf(x.a),st=docStale(x),act=[],alt=x.kind==='doc'&&!docAktiv(x.x);
  if(back)act.push('<button class="btn" data-act="verlauf" data-id="'+esc(back)+'">'+I.back+'Zurück zum Verlauf</button>');
  if(mode==='pane'&&x.kind!=='mail')act.push('<button class="btn" data-act="dv-pop" data-k="'+esc(x.key)+'">'+I.eye+'Gross anzeigen</button>');
  if(x.kind!=='mail')act.push('<button class="btn" data-act="dv-dl" data-k="'+esc(x.key)+'">'+I.pdf+'Herunterladen</button>');
  if(x.kind==='doc')act.push('<button class="btn" data-act="dv-share" data-k="'+esc(x.key)+'">'+(sendenTeilen()?I.share:I.mail)+esc(sendenLabel(false))+'</button>');
  if(st)act.push('<button class="btn" data-act="dv-refresh" data-k="'+esc(x.key)+'">'+I.sync+'Aktualisieren</button>');
  if(x.kind==='mail'){var att=x.x.docId?(x.a.docs||[]).filter(function(d){return d.id===x.x.docId})[0]:null;
    if(att)act.push('<button class="btn" data-act="dv-pop" data-k="'+esc('d:'+x.a.id+':'+att.id)+'">'+I.doc+'Anhang ansehen</button>')}
  if(!back)act.push('<button class="btn" data-act="verlauf" data-id="'+esc(x.a.id)+'">Verlauf des Auftrags</button>');
  act.push('<button class="btn" data-act="dv-auftrag" data-id="'+esc(x.a.id)+'">Zum Auftrag</button>');
  if(mode==='pop')act.push('<button class="btn primary" data-act="dlg-close">Schliessen</button>');
  var h='<div class="pvhead"><h2>'+esc(x.title)+'</h2><p>'+esc(x.label)+' · '+esc(kName(k)||kShort(k))+(x.a.nr?' · Auftrag '+esc(x.a.nr):'')+' · '+esc(fmtStamp(x.at))+'</p>'+
    (st?'<p style="color:var(--warn)">Die Daten wurden nach dem Erstellen geändert. „Aktualisieren“ erstellt das PDF neu, diese Fassung bleibt erhalten.</p>':'')+
    (alt?'<p style="color:var(--warn)">'+(x.x.entferntAt?'Entfernt am '+esc(fmtStamp(x.x.entferntAt))+'.':'Frühere Fassung, ersetzt am '+esc(fmtStamp(x.x.ersetztAt))+'.')+'</p>':'')+'</div><div class="pvact">'+act.join('')+'</div>';
  if(x.kind==='doc'){var fs=docFassungen(x.a,x.x);if(fs.length>1)h+='<div class="fassungen"><span class="lab">Fassungen</span>'+fs.map(function(d,i){var cur=d.id===x.x.id;
    return '<button class="chip" data-act="dv-pop" data-k="'+esc('d:'+x.a.id+':'+d.id)+'"'+(back?' data-back="'+esc(back)+'"':'')+' aria-pressed="'+cur+'">'+esc(fmtStamp(d.createdAt))+(i===0&&docAktiv(d)?' (aktuell)':(d.entferntAt?' (entfernt)':''))+'</button>'}).join('')+'</div>'}
  if(x.kind==='mail'){var m=x.x,att2=m.docId?(x.a.docs||[]).filter(function(d){return d.id===m.docId})[0]:null;
    h+='<div class="mailview"><dl><dt>An</dt><dd>'+esc(m.to||'nicht eingetragen')+'</dd><dt>Betreff</dt><dd>'+esc(m.subject||'')+'</dd><dt>Datum</dt><dd>'+esc(fmtStamp(m.at))+'</dd>'+
      '<dt>Versand</dt><dd>'+dsVersandHTML(m)+'</dd><dt>Anhang</dt><dd>'+esc(att2?att2.title+(docAktiv(att2)?'':' (genau die damals angehängte Fassung)'):(m.docTitle?m.docTitle+(m.docId?' (nicht mehr vorhanden)':''):'kein Anhang'))+'</dd></dl>'+
      '<div class="mailbody">'+esc(m.body||'')+'</div></div>';
  }else h+='<div class="pvbox"><p class="wait">Vorschau wird erstellt …</p></div>';
  return h;
}
async function docBytesOf(x){if(x.kind==='doc')return await docBytes(x.x);if(x.kind==='anlage'&&x.x.type==='application/pdf')return b64ToBytes(String(await datHolen(x.x.data)).split(',')[1]);return null}
async function docViewFill(x,root){
  var box=root&&root.querySelector('.pvbox');if(!box)return;
  if(x.kind==='anlage'&&x.x.type!=='application/pdf'){box.innerHTML='<img '+datSrc(x.x.data)+' alt="'+esc(x.title)+'">';return}
  try{var b=await docBytesOf(x);await pdfRender(b,box)}catch(e){console.error(e);box.innerHTML='<div class="note warn">Das PDF konnte nicht erstellt werden.</div>'}
}
function docPaneRender(){
  var pane=$('#docPane');if(!pane)return;if(getComputedStyle(pane).display==='none'){pane.dataset.key='';return}
  var x=docEntry(S.docSel);if(!x){pane.innerHTML='';pane.dataset.key='';return}
  pane.dataset.key=x.key;pane.innerHTML=docViewHTML(x,'pane');pane.scrollTop=0;docViewFill(x,pane);
}
function docPopup(key,back){var x=docEntry(key);if(!x){toast('Dokument nicht gefunden');return}
  openDialog(docViewHTML(x,'pop',back),{wide:true});docViewFill(x,$('#scrim .dialog'))}
async function docDownloadEntry(x){
  if(x.kind==='doc')return docDownload(x.a,x.x);
  if(x.kind==='anlage'){var pdf=x.x.type==='application/pdf';if(await saveFile(fnUn(x.a,(x.a.anlagen||[]).indexOf(x.x),x.x.name)+(pdf?'.pdf':'.jpg'),b64ToBytes(String(await datHolen(x.x.data)).split(',')[1]),x.x.type||'image/jpeg'))toast('Gespeichert: '+x.x.name)}
}
async function docShareEntry(x){
  try{var b=await docBytes(x.x),f=new File([b],docFilename(x.a,x.x),{type:'application/pdf'});await navigator.share({files:[f],title:x.title})}
  catch(e){if(!(e&&e.name==='AbortError'))toast('Teilen nicht möglich')}
}
async function docRefreshEntry(x,inPopup){
  var d=x.x,e=d.einsatzId?rec(d.einsatzId):null,nd=await docCreate(x.a,d.typ,e,false,{stufe:d.stufe||0,silent:true});
  if(!nd)return;var key='d:'+x.a.id+':'+nd.id;S.docSel=key;toast(nd.title+' aktualisiert');
  if(inPopup)docPopup(key);else if(S.view==='home'&&S.tab==='docs')renderHomeBody();
}


/* Verlauf eines Auftrags: alle Dokumente (auch frühere Fassungen), E-Mails, Unterlagen und Statusänderungen in zeitlicher Reihenfolge */
function verlaufListe(a){
  var L=[];function info(at,t,g,o){if(!at)return;var x={at:at,kind:'info',text:t,g:g||'',art:(o&&o.art)||'Status'};if(o&&o.eid)x.eid=o.eid;if(o&&o.re)x.re=1;L.push(x)}   /* ab 1.30: jeder Eintrag nennt seine Art; Servicegang und Rechnung lassen sich öffnen */
  info(a.createdAt,'Auftrag angelegt');
  if(a.anfrage&&a.anfrage.at)info(a.anfrage.at,'Kundenanfrage aufgenommen · '+anfQuelle(a)+(a.anfrage.von?' · '+anzeigeName(null,a.anfrage.von):''),'',{art:'Anfrage'});
  vgFuer(a).forEach(function(v){info(v.createdAt,vgTypLabel(v.typ,v.kanal)+' · '+(VG_KANAL[v.kanal]||'Telefon')+(v.text?': '+String(v.text).replace(/\s+/g,' ').slice(0,60):''),'',{art:'Kontakt'})});
  einsaetzeOf(a).forEach(function(e){var n=''+egBez(e)+(typName(e.type)===egBez(e)?'':' · '+typName(e.type)),o={art:'Servicegang',eid:e.id};
    info(e.createdAt,n+(e.termin&&e.termin.datum?' · geplant für '+terminLabel(e):' · begonnen'),'',o);
    if(e.sig&&e.sig.kunde&&e.sig.kunde.at)info(e.sig.kunde.at,egBez(e)+' · vom Kunden unterschrieben','',o);
    if(e.erledigtAt)info(e.erledigtAt,''+egBez(e)+' · Abgeschlossen'+(e.schliesstAuftrag?' · Auftrag damit beendet':''),'',o)});
  (a.closeLog||[]).forEach(function(c){info(c.at,'Auftrag '+(c.action||'abgeschlossen'))});
  var re=a.rechnung;if(re){(re.versandLog||[]).forEach(function(v){info(v.at,(v.stufe?STUFE_LABEL[v.stufe]:'Rechnung')+' · als verschickt vermerkt','',{art:'Rechnung',re:1})});
    if(!(re.versandLog||[]).length&&re.status==='verrechnet'&&re.verrechnetAt)info(re.verrechnetAt,'Rechnung als verrechnet abgeschlossen','',{art:'Rechnung',re:1})}
  (a.log||[]).forEach(function(x){info(x.at,x.t,x.g)});
  (a.docs||[]).forEach(function(d){L.push({at:d.createdAt||0,kind:'doc',art:'Dokument',key:'d:'+a.id+':'+d.id,text:docTitel(d)||docLabel(d),sub:'PDF erstellt'+(d.ersetztAt?' · frühere Fassung':'')+(d.entferntAt?' · entfernt':'')});
    if(d.entferntAt)info(d.entferntAt,'Dokument entfernt: '+(docTitel(d)||docLabel(d)),'',{art:'Dokument'})});
  (a.mails||[]).forEach(function(m){L.push({at:m.at||0,kind:'mail',art:'E-Mail',key:'m:'+a.id+':'+m.id,text:m.subject||'E-Mail',sub:m.to?'an '+m.to:''})});
  (a.anlagen||[]).forEach(function(u){L.push({at:u.at||0,kind:'anlage',art:'Unterlage',key:'u:'+a.id+':'+u.id,text:u.name,sub:'gespeichert'})});
  (a.fotos||[]).forEach(function(f){info(f.at,'Foto gespeichert · '+f.name+' · im Telefon, Ordner Downloads','',{art:'Foto'})});
  (a.notizen||[]).forEach(function(n){L.push({at:n.at||0,kind:'notiz',art:noteTypeLabel(n),nid:n.id,mt:n.type==='mail',text:noteTitle(n),sub:n.by||''})});
  return L.sort(function(p,q){return p.at-q.at});
}
function verlaufHTML(a,letzte,back,scroll){
  var L=verlaufListe(a).slice().reverse();   /* neueste zuerst; ab 1.30 ohne Auswahl: die Art steht bei jedem Eintrag */
  if(letzte&&L.length>letzte)L=L.slice(0,letzte);
  if(!L.length)return '<div class="emptyline">Noch keine Einträge.</div>';
  var day='',h=(scroll?'<div class="vscroll">':'')+'<ol class="vlauf" data-aid="'+esc(a.id)+'">';
  function tag(x){return '<span class="vart">'+esc(x.art||'Status')+'</span>'}
  L.forEach(function(x){var d=tagGruppe(x.at),tm=fmtStamp(x.at).split(', ')[1]||'';
    if(d!==day){day=d;h+='<li class="vday">'+esc(d)+'</li>'}
    var pre='<li class="vi '+x.kind+'"><span class="vt">'+esc(tm)+'</span><span class="vd" aria-hidden="true"></span>';
    if(x.kind==='info'&&(x.eid||x.re))h+=pre+'<button class="vx vlink" data-act="'+(x.eid?'open-e':'vl-rech')+'"'+(x.eid?' data-id="'+esc(x.eid)+'"':'')+' data-aid="'+esc(a.id)+'"><span>'+tag(x)+esc(x.text)+(x.g?'<small>'+esc(x.g)+'</small>':'')+'</span>'+I.chevR+'</button></li>';
    else if(x.kind==='info')h+=pre+'<span class="vx">'+tag(x)+esc(x.text)+(x.g?'<small>'+esc(x.g)+'</small>':'')+'</span></li>';
    else if(x.kind==='notiz')h+=pre+'<button class="vx" data-act="note-open" data-aid="'+esc(a.id)+'" data-id="'+esc(x.nid)+'"><span class="vic">'+I.pen+'</span><span><b>'+tag(x)+esc(x.text)+'</b>'+(x.sub?'<span>'+esc(x.sub)+'</span>':'')+'</span></button></li>';
    else h+=pre+'<button class="vx" data-act="dv-pop" data-k="'+esc(x.key)+'"'+(back?' data-back="'+esc(a.id)+'"':'')+'><span class="vic">'+(x.kind==='mail'?I.mail:I.doc)+'</span><span><b>'+tag(x)+esc(x.text)+'</b>'+(x.sub?'<span>'+esc(x.sub)+'</span>':'')+'</span></button></li>'});
  return h+'</ol>'+(scroll?'</div>':'');
}
function verlaufCard(a){var n=verlaufListe(a).length;
  return '<div class="card"><h2><span>Verlauf <span class="cnt">'+n+'</span></span>'+(n>6?'<span class="hrow"><button class="btn" data-act="verlauf" data-id="'+esc(a.id)+'">Ganzer Verlauf</button></span>':'')+'</h2>'+
    '<p class="hint" style="margin:0 0 8px">'+VERLAUF_KURZ+qh(VERLAUF_TIP)+'</p>'+verlaufHTML(a,6,false)+'</div>'}
function verlaufDialog(a){if(!a)return;var k=kundeOf(a);
  openDialog('<h2>Verlauf</h2><p>'+esc(kName(k)||kShort(k))+(a.nr?' · Auftrag '+esc(a.nr):'')+'</p>'+verlaufFilterHTML(a,true)+'<div id="vlBox">'+verlaufHTML(a,0,true,true)+'</div>'+
    '<div class="foot"><button class="btn" data-act="dv-auftrag" data-id="'+esc(a.id)+'">Zum Auftrag</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true})}
/* ---------- Notizen pro Auftrag (im Verlauf) ---------- */
function auftragNotizen(a){return Array.isArray(a.notizen)?a.notizen:[]}
function noteTitle(n){var t=(n.text||'').trim().split('\n')[0]||'';return t?(t.length>70?t.slice(0,70)+'…':t):'(leere Notiz)'}
function noteTypeLabel(n){return (n&&n.type==='mail')?'Mailtext':'Notiz'}
function noteOf(a,id){return auftragNotizen(a).filter(function(n){return n.id===id})[0]}
function noteMine(n){return n&&(isAdmin()||normLogin(n.by||'')===normLogin(userName()))}
function noteAdd(aid,ed,typ,from){var a=rec(aid);if(!a)return;var isEdit=!!ed,type=ed?(ed.type==='mail'?'mail':'notiz'):(typ==='mail'?'mail':'notiz'),mail=type==='mail',back=from==='liste';
  /* ab 1.29: keine Wahl der Art mehr. Notizen kommen aus ⋯ › Notizen, Mailtexte aus Dokumente */
  openDialog('<h2>'+(isEdit?(mail?'Mailtext bearbeiten':'Notiz bearbeiten'):(mail?'Mailtext ablegen':'Neue Notiz'))+'</h2>'+
    (mail?'<p class="hint" style="margin:0 0 10px">Text einer E-Mail an den Kunden.'+qh('Für eine E-Mail, die du verschickt hast oder verschicken willst. Mailtexte stehen unter Administrativ/Docs und im Verlauf.')+'</p>':'')+
    '<label class="fld"><span class="lab">Text</span><textarea id="noteTxt" rows="7" class="noteta" placeholder="'+(mail?'Mailtext …':'Notiz …')+'">'+esc(ed?ed.text:'')+'</textarea></label>'+
    '<div class="foot">'+(back?'<button class="btn" data-act="a-notizen" data-aid="'+esc(a.id)+'">Zurück</button>':'<button class="btn" data-act="dlg-close">Abbrechen</button>')+
    '<button class="btn primary" data-act="note-save" data-aid="'+esc(a.id)+'" data-typ="'+type+'"'+(back?' data-from="liste"':'')+(isEdit?' data-id="'+esc(ed.id)+'"':'')+'>Speichern</button></div>',{wide:true});
  var ta=$('#noteTxt');if(ta){ta.focus();if(ed)ta.setSelectionRange(ta.value.length,ta.value.length)}}
function noteSave(aid,id,typ,from){var a=rec(aid);if(!a)return;var ta=$('#noteTxt');if(!ta)return;var txt=ta.value.trim();
  if(!txt){toast('Bitte einen Text eingeben.');return}
  var type=typ==='mail'?'mail':'notiz';
  a.notizen=auftragNotizen(a);
  if(id){var n=noteOf(a,id);if(n){if(!noteMine(n)){toast('Diese Notiz darf nur die Verfasserin oder der Admin ändern.');return}n.text=txt;n.type=type;n.editAt=Date.now()}}
  else a.notizen.push({id:newId(),at:Date.now(),by:userName(),type:type,text:txt});
  touch(a,{now:true});closeDialog();stay();if(from==='liste'&&type!=='mail')notizenDialog(a);toast(type==='mail'?(id?'Mailtext geändert':'Mailtext gespeichert'):(id?'Notiz geändert':'Notiz gespeichert'))}
function noteOpen(aid,id,from){var a=rec(aid);if(!a)return;var n=noteOf(a,id);if(!n)return;var mine=noteMine(n);
  openDialog('<h2>'+esc(noteTypeLabel(n))+'</h2>'+
    '<p class="hint" style="margin:0 0 10px">Erstellt '+esc(fmtStamp(n.at))+(n.by?' von '+esc(n.by):'')+(n.editAt?' · geändert '+esc(fmtStamp(n.editAt)):'')+'</p>'+
    '<div class="notebox">'+esc(n.text||'').replace(/\n/g,'<br>')+'</div>'+
    '<div class="foot">'+(mine?'<button class="btn" data-act="note-edit" data-aid="'+esc(aid)+'" data-id="'+esc(id)+'"'+(from?' data-from="'+esc(from)+'"':'')+'>'+I.pen+'Bearbeiten</button><button class="btn danger" data-act="note-del" data-aid="'+esc(aid)+'" data-id="'+esc(id)+'">'+I.trash+'Löschen</button>':'')+(from==='liste'?'<button class="btn primary" data-act="a-notizen" data-aid="'+esc(aid)+'">Zurück</button>':'<button class="btn primary" data-act="dlg-close">Schliessen</button>')+'</div>',{wide:true})}
/* ---------- Notizen und Kundenanfrage (ab 1.29) ----------
   Notizen: eine Art, intern, mit Person und Zeit. Sie liegen unter ⋯ › Notizen; die Übersicht zeigt «Notizen (n) ›».
   Die frühere «Interne Notiz» (a.notiz) bleibt, wo sie ist, und erscheint als älteste Notiz. Daten werden nicht umgebaut.
   Mailtexte (Notizen der Art «mail») stehen unter Dokumente.
   Kundenanfrage: ein Name für Menü, Karte, PDF und Verlauf. Die Quelle (Telefon, Laden, E-Mail) ist ein Feld. */
var ANF_QUELLE_WERT={telefon:'Telefon',laden:'Ladenbesuch',email:'E-Mail'};
function anfQuelleKey(a){var q=a&&a.anfrage&&a.anfrage.quelle;return q==='Ladenbesuch'?'laden':(q==='E-Mail'?'email':'telefon')}
function anfQuelle(a){return VG_KANAL[anfQuelleKey(a)]||'Telefon'}
function notizenListe(a){return auftragNotizen(a).filter(function(n){return n.type!=='mail'}).slice().sort(function(x,y){return (y.at||0)-(x.at||0)})}
function notizAlt(a){return String((a&&a.notiz)||'').trim()}
function notizenZahl(a){return notizenListe(a).length+(notizAlt(a)?1:0)}
function zeile1(t,n){t=String(t||'').trim().split('\n')[0]||'';return t.length>n?t.slice(0,n)+'…':t}
function notizenCardHTML(a){var L=notizenListe(a),n=notizenZahl(a),alt=notizAlt(a),prev=L.length?noteTitle(L[0]):(alt?zeile1(alt,70):'');
  return '<div class="card notizcard"><button type="button" class="nzrow" data-act="a-notizen" data-aid="'+esc(a.id)+'"><span class="nzt"><b>Notizen <span class="cnt">'+n+'</span></b><span class="nzp">'+(prev?esc(prev):'Noch keine Notiz')+'</span></span><span class="nzgo" aria-hidden="true">›</span></button></div>'}
function notizenDialog(a){if(!a)return;var L=notizenListe(a),alt=notizAlt(a);
  var rows=L.map(function(n){return '<button data-act="note-open" data-aid="'+esc(a.id)+'" data-id="'+esc(n.id)+'" data-from="liste">'+I.pen+'<div>'+esc(noteTitle(n))+'<span>'+esc(fmtStamp(n.at)+(n.by?' · '+n.by:''))+'</span></div></button>'}).join('')+
    (alt?'<button data-act="notiz-alt" data-aid="'+esc(a.id)+'">'+I.pen+'<div>'+esc(zeile1(alt,70))+'<span>Frühere «Interne Notiz»</span></div></button>':'');
  openDialog('<h2>Notizen</h2><p class="hint" style="margin:0 0 6px">Intern, neueste zuerst.'+qh('Notizen sieht nur das Team. Sie stehen auch im Verlauf des Auftrags. Mailtexte legst du unter Administrativ/Docs ab.')+'</p>'+
    (rows?'<div class="menu">'+rows+'</div>':'<p class="emptyline">Noch keine Notiz.</p>')+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button><button class="btn primary" data-act="note-add" data-aid="'+esc(a.id)+'" data-typ="notiz" data-from="liste">'+I.plus+'Neue Notiz</button></div>',{wide:true})}
function notizAltDialog(a){if(!a)return;
  openDialog('<h2>Notiz</h2><p class="hint" style="margin:0 0 10px">Frühere «Interne Notiz» dieses Auftrags.</p><label class="fld"><span class="lab">Text</span><textarea id="noteAltTxt" rows="7" class="noteta">'+esc(a.notiz||'')+'</textarea></label>'+
    '<div class="foot"><button class="btn" data-act="a-notizen" data-aid="'+esc(a.id)+'">Zurück</button><button class="btn primary" data-act="notiz-alt-save" data-aid="'+esc(a.id)+'">Speichern</button></div>',{wide:true});
  var ta=$('#noteAltTxt');if(ta)ta.focus({preventScroll:true})}
function anfrageCardHTML(a){var q=a.anfrage||{},t=String(q.text||'').trim();
  return '<div class="card"><h2><span>Kundenanfrage</span><button type="button" class="btn sm" data-act="a-anfrage">'+I.pen+'Bearbeiten</button></h2>'+
    '<p class="hint" style="margin:0 0 8px">'+esc([anfQuelle(a),q.at?fmtStamp(q.at):'',q.von||''].filter(Boolean).join(' · '))+'</p>'+
    (t?'<div class="notebox">'+esc(t).replace(/\n/g,'<br>')+'</div>':'<p class="emptyline">Noch kein Text.</p>')+'</div>'}
function anfrageDialog(a){if(!a)return;var q=a.anfrage||null,cur=q?anfQuelleKey(a):'telefon';
  openDialog('<h2>Kundenanfrage</h2>'+
    '<p class="hint" style="margin:0 0 10px">'+(q?'Aufgenommen '+esc(fmtStamp(q.at))+(q.von?' von '+esc(q.von):''):'Noch keine erfasst.')+'</p>'+
    '<div class="grp"><span class="lab">Quelle</span><div class="seg" id="kaSeg">'+Object.keys(VG_KANAL).map(function(c){return '<button type="button" data-kaq="'+c+'" aria-pressed="'+(cur===c)+'">'+esc(VG_KANAL[c])+'</button>'}).join('')+'</div></div>'+
    '<label class="fld"><span class="lab">Anliegen</span><textarea id="kaTxt" rows="6" class="noteta" placeholder="Was wünscht der Kunde? Gerät, Problem, Wunschtermin …">'+esc(q?q.text||'':'')+'</textarea></label>'+
    '<div class="foot">'+(q?'<button class="btn" data-act="ka-pdf">'+I.pdf+'Als PDF</button>':'')+'<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="ka-save">Speichern</button></div>',{wide:true});
  var seg=$('#kaSeg');if(seg)seg.addEventListener('click',function(ev){var x=ev.target.closest('[data-kaq]');if(!x)return;Array.prototype.forEach.call(seg.children,function(c){c.setAttribute('aria-pressed',c===x?'true':'false')})});
  var ta=$('#kaTxt');if(ta){ta.focus({preventScroll:true});var n=ta.value.length;ta.setSelectionRange(n,n)}}
function anfrageSave(a){var ta=$('#kaTxt');if(!a||!ta)return false;var txt=ta.value.trim(),seg=$('#kaSeg'),p=seg&&seg.querySelector('[aria-pressed="true"]'),k=p?p.getAttribute('data-kaq'):'telefon';
  if(!a.anfrage&&!txt){toast('Bitte das Anliegen eintragen.');return false}
  if(!a.anfrage)a.anfrage={text:'',at:Date.now(),von:userName()||lsGet('servicemappe.lastStaff')||''};
  a.anfrage.text=txt;a.anfrage.quelle=ANF_QUELLE_WERT[k]||'Telefon';touch(a);return true}
var VERLAUF_KURZ='Alles zum Auftrag, neueste zuerst.',VERLAUF_TIP='Auch frühere Fassungen von PDFs. Antippen öffnet Notizen, Dokumente, E-Mails, Unterlagen, Servicegänge und die Rechnung. Reine Statusmeldungen dienen nur zur Information.';
function verlaufFilterHTML(a,dlg){return ''}   /* ab 1.30: keine Auswahl mehr (Wunsch aus dem Betrieb); die Art steht bei jedem Eintrag */
function noteDel(aid,id){var a=rec(aid);if(!a)return;var n=noteOf(a,id);if(!n||!noteMine(n))return;
  confirmDialog('Notiz löschen?','Diese '+noteTypeLabel(n).toLowerCase()+' wird entfernt.','Löschen',function(){a.notizen=auftragNotizen(a).filter(function(x){return x.id!==id});touch(a,{now:true});stay();toast('Gelöscht')},true)}

