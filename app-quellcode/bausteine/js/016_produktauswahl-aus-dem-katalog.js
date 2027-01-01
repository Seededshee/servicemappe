/* ---------- Produktauswahl aus dem Katalog (Neu → Bestellung und Unterseite Bestellung) ---------- */
var PK={};
function pkS(ctx){return PK[ctx]||(PK[ctx]={q:'',kat:'alle'})}
function pkMenge(ctx,id){var rows=ctx==='nf'?(NF.cart||[]):((((A()||{}).bestellung)||{}).rows||[]);return rows.filter(function(r){return r.katId===id}).reduce(function(s,r){return s+(num(r.menge)||1)},0)}
function pickerHTML(ctx){
  var s=pkS(ctx),kats=[];katalog().forEach(function(it){if(kats.indexOf(it.kat)<0)kats.push(it.kat)});
  return '<div class="picker" data-ctx="'+ctx+'"><label class="search"><span class="vh">Produkt suchen</span>'+I.search+'<input type="search" data-pkq="'+ctx+'" value="'+esc(s.q)+'" placeholder="Suchen" autocomplete="off"></label>'+
    '<div class="seg filters pkkats">'+['alle'].concat(kats,['ET']).map(function(k){return '<button type="button" data-act="pk-kat" data-ctx="'+ctx+'" data-v="'+esc(k)+'" aria-pressed="'+(s.kat===k)+'">'+esc(k==='alle'?'Alle':(k==='ET'?'Ersatzteile':k))+'</button>'}).join('')+'</div>'+
    '<div class="pklist" id="pk-'+ctx+'">'+pkListHTML(ctx)+'</div></div>';
}
/* Ersatzteile in der Produktauswahl (Bestellung und Neu → Bestellung) */
function etWrap(it){var p=(it.preis===''||it.preis==null)?null:+String(it.preis).replace(',','.');return {id:'et:'+it.id,kat:'ET',name:it.bez||'Ersatzteil',preis:(p==null||isNaN(p))?null:p,einheit:'',artnr:it.artnr||'',q:[it.bez,it.artnr,it.hersteller,it.modell,it.plattform].filter(Boolean).join(' ')}}
function pkItems(s){return s.kat==='ET'?ersatzteile().map(etWrap):katalog()}
function pkItemById(id){id=String(id||'');if(id.indexOf('et:')===0){var ei=ersatzteile().filter(function(x){return x.id===id.slice(3)})[0];return ei?etWrap(ei):null}return katalog().filter(function(y){return y.id===id})[0]||null}
function pkListHTML(ctx){
  var s=pkS(ctx),q=s.q.toLowerCase().split(/\s+/).filter(Boolean),grp='',h='';
  var list=pkItems(s).filter(function(it){if(s.kat!=='alle'&&it.kat!==s.kat)return false;var t=(it.kat+' '+it.name+' '+(it.artnr||'')+' '+(it.q||'')).toLowerCase();return q.every(function(w){return suchHat(t,w)})});
  if(!list.length)return '<div class="emptyline" style="padding:12px 14px">Kein Produkt gefunden. Als freien Artikel erfassen oder den Katalog ergänzen.</div>';
  list.forEach(function(it){
    if(s.kat==='alle'&&it.kat!==grp){grp=it.kat;h+='<div class="pkgrp">'+esc(grp)+'</div>'}
    var n=pkMenge(ctx,it.id);
    h+='<button type="button" class="pkrow'+(n?' has':'')+'" data-act="pk-add" data-ctx="'+ctx+'" data-id="'+it.id+'"><span class="t"><b>'+esc(it.name)+'</b><span>'+(it.preis!=null?'CHF '+chf(+it.preis)+proEinheit(it.einheit):'Preis offen')+(it.hinweis?' · '+esc(it.hinweis):'')+'</span>'+(laStand(it.artnr)?'<span class="notr">'+esc(laStand(it.artnr))+'</span>':'')+'</span>'+
      (n?'<span class="pkn">'+String(n).replace('.',DZ())+' ×</span>':'')+'<span class="pkplus" aria-hidden="true">'+I.plus+'</span><span class="vh">hinzufügen</span></button>';
  });
  return h;
}
function pkRefresh(ctx){var el=$('#pk-'+ctx);if(!el)return;var st=el.scrollTop;el.innerHTML=pkListHTML(ctx);el.scrollTop=st}
function nfCartAdd(it){NF.cart=NF.cart||[];var p=katPreis(it),ex=NF.cart.filter(function(r){return r.katId===it.id})[0];
  if(ex)ex.menge=String((num(ex.menge)||1)+1);else NF.cart.push({katId:it.id,text:it.name,artnr:it.artnr||'',menge:'1',preis:p==null?'':String(p),liste:it.preis});
  nfCartRefresh()}
function nfCartHTML(){
  var c=NF.cart||[];if(!c.length)return '<div class="emptyline">Noch keine Artikel gewählt.</div>';
  var tot=0,offen=0;
  var h=c.map(function(r,i){var m=num(r.menge)||1,lp=r.liste!=null&&r.liste!==''?+r.liste:null;if(lp!=null)tot+=m*lp;else offen++;
    return '<div class="crow"><span class="t"><b>'+esc(r.text)+'</b><span>'+(lp!=null?'CHF '+chf(lp)+' pro Stück':'Preis offen')+'</span></span>'+
      '<span class="qty"><button type="button" class="iconbtn sm" data-act="cart-minus" data-i="'+i+'" aria-label="Eins weniger">'+I.minus+'</button><b>'+String(m).replace('.',DZ())+'</b><button type="button" class="iconbtn sm" data-act="cart-plus" data-i="'+i+'" aria-label="Eins mehr">'+I.plus+'</button></span></div>'}).join('');
  return h+'<div class="tot"><span>Total Listenpreise inkl. MWST</span><b class="big">CHF '+chf(tot)+'</b>'+(offen?'<span style="color:var(--warn)">Artikel mit offenem Preis</span><b style="color:var(--warn)">'+offen+'</b>':'')+'</div>';
}
function nfCartRefresh(){var el=$('#nfCart');if(el)el.innerHTML=nfCartHTML();var n=$('#nfCartN');if(n)n.textContent=(NF.cart||[]).length||'';pkRefresh('nf')}
function nfFreiAdd(){
  var t=$('#nfFreiText'),p=$('#nfFreiPreis');if(!t)return;var name=t.value.trim();if(!name){toast('Bitte eine Bezeichnung eintragen.');t.focus();return}
  var pv=p&&p.value.trim()?num(p.value):null,st=settings();
  NF.cart=NF.cart||[];NF.cart.push({katId:null,text:name,artnr:'',menge:'1',preis:pv==null?'':String(pv),liste:pv});
  t.value='';if(p)p.value='';nfCartRefresh();toast(name+' hinzugefügt');
}

function nfDetails(){
  if(NF.kind==='verkauf'){vkCreate(NF.kundeId);return}
  if(NF.kind==='laden'||NF.kind==='vgx'||(NF.kind==='telefon'&&NF.vg)){vgForm();return}
  var k=rec(NF.kundeId),kind=NF.kind,open=auftraegeOf(k).filter(function(a){return a.status!=='abgeschlossen'&&(kind!=='IA'||auftragArt(a)==='installation')}),old=auftraegeOf(k).slice(0,3);
  var h='<h2>'+NEWKIND[kind].t+'</h2><p><b>'+esc(kName(k))+'</b><br>'+esc(kAddr(k))+(kTel1(k)?' · '+esc(kTelText(k)):'')+'</p>';
  if(kind==='eu'){h+='<p class="hint">'+esc(EU_ERKL)+'</p><div class="grp" style="margin-top:12px"><span class="lab">Worum geht es?</span><div class="seg">'+artWahl(EU_ART).map(function(o){return '<button type="button" data-act="nf-art" data-v="'+o[0]+'" aria-pressed="'+((NF.art||artVorgabe())===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="nf-create">Erste Übersicht erstellen</button></div>';openDialog(h,{modal:true});return}
  if(old.length)h+='<div class="match" style="background:var(--surface-2);border-color:var(--line)"><b>Zuletzt bei diesem Kunden</b>'+old.map(function(a){return esc((a.nr||'Ohne Nr.')+' · '+ART[auftragArt(a)]+' · '+STATUS_LABEL[auftragStatus(a)])+'<br><span class="hint">'+lastWork(a)+'</span>'}).join('<br>')+'</div>';
  if(open.length&&kind!=='telefon')h+='<div class="match"><b>Offene Aufträge dieses Kunden</b>'+(kind==='bestellung'?'Gehört die Bestellung zu einem bestehenden Auftrag?':(kind==='IA'?'Vorerfasste Installation antippen, die Zeit läuft sofort.':'Gehört der neue Servicegang zu einem bestehenden Auftrag?'))+'<div class="actions">'+
    open.slice(0,4).map(function(a){return '<button class="btn" data-act="nf-addto" data-id="'+a.id+'" aria-pressed="'+(NF.addTo===a.id)+'">'+esc((a.nr||'Ohne Nr.')+' · '+ART[auftragArt(a)])+'</button>'}).join('')+
    '<button class="btn" data-act="nf-addto" data-id="" aria-pressed="'+(!NF.addTo)+'">Neuer Auftrag</button></div></div>';
  if(!NF.addTo){var vn=naechsteNr();h+=nrFeldHTML({attr:'id="nfNr"',val:NF.nr,next:vn,lab:'Auftrags-Nr.',act:'data-act="nf-nr" data-v="'+esc(vn)+'"',hilfe:'Kann auch später ergänzt werden.'})}
  if(kind==='telefon'){
    h+=nfQuelleRow()+'<div class="fld" style="margin-top:12px"><span class="lab">Anliegen</span><textarea id="nfText" rows="5" placeholder="Was wünscht der Kunde? Gerät, Problem, Wunschtermin …">'+esc(NF.text||'')+'</textarea></div>'+
      nfArtRows()+
      '<div class="grid"><label class="fld"><span class="lab">Aufgenommen von</span><input id="nfVon" value="'+esc(NF.von!=null?NF.von:(lsGet('servicemappe.lastStaff')||werIch()))+'"></label><span></span>'+
      '<label class="fld"><span class="lab">Termin (optional)</span><input id="nfDatum" type="date" value="'+esc(NF.datum||'')+'"></label><label class="fld"><span class="lab">Zeit</span><input id="nfZeit" type="time" value="'+esc(NF.zeit||'')+'"></label></div>';
  }else if(kind==='termin'){
    h+='<div class="grp" style="margin-top:12px"><span class="lab">Formular</span><div class="seg">'+SG_TYPEN.map(function(o){return '<button type="button" data-act="nf-type" data-v="'+o[0]+'" aria-pressed="'+((NF.type||sgFormPref())===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
      '<div class="grid"><label class="fld"><span class="lab">Datum</span><input id="nfDatum" type="date" value="'+todayISO()+'"></label><label class="fld"><span class="lab">Zeit</span><input id="nfZeit" type="time"></label></div>'+
      '<div class="fld"><span class="lab" id="nfTextLab">'+((NF.type||sgFormPref())==='SF'?SA_NOTIZ_LAB:'Notiz (intern)')+'</span><textarea id="nfText" rows="2"></textarea></div>';
  }else if(kind==='bestellung'){
    h+='<h3 class="sub3">Produkte wählen</h3>'+(function(ph){return ph+(ph.indexOf('Kein Produkt gefunden')<0?'<p class="hint" style="margin:6px 0 8px">Antippen fügt hinzu, nochmals antippen gibt eins mehr.'+qh('Antippen fügt das Produkt hinzu, nochmals antippen erhöht die Menge. Angezeigt sind Listenpreise inkl. MWST.')+'</p>':'')})(pickerHTML('nf'))+
      '<div class="frei"><span class="lab">Artikel, der nicht im Katalog ist</span><div class="fldrow"><input id="nfFreiText" placeholder="Bezeichnung"><input id="nfFreiPreis" class="preisin" inputmode="decimal" placeholder="CHF inkl. MWST"><button type="button" class="btn" data-act="nf-frei">'+I.plus+'Hinzufügen</button></div><span class="fhint">Preis leer lassen, wenn er noch offen ist.</span></div>'+
      '<h3 class="sub3">Gewählte Artikel <span id="nfCartN" class="cnt">'+((NF.cart||[]).length||'')+'</span></h3><div id="nfCart" class="cart">'+nfCartHTML()+'</div>';
  }
  h+='<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="nf-create">'+(kind==='bestellung'?'Bestellung anlegen':(kind==='IA'?'Installation starten':(kind==='SF'?'Service-Auftrag beginnen':(kind==='termin'?'Termin speichern':'Anlegen'))))+'</button></div>';
  openDialog(h,{modal:true});
}
function nfCreate(){
  var k=rec(NF.kundeId),kind=NF.kind,nr=$('#nfNr')?normNr($('#nfNr').value):'',txt=$('#nfText')?$('#nfText').value.trim():'';
  var a=NF.addTo?rec(NF.addTo):null,e=null;
  if(kind==='eu'){var hh=euNew(k.id,NF.art||'reparatur');closeDialog();S.stack=[];S.view='home';S.tab='alle';S.aview='eu';go('eu',{id:hh.id});return}
  if(kind==='telefon'&&!txt){toast('Bitte das Anliegen eintragen.');return}
  if(kind==='bestellung'&&$('#nfFreiText')&&$('#nfFreiText').value.trim())nfFreiAdd();
  if(a&&a.status==='abgeschlossen')reopenAuftrag(a);
  if(!a)a=newRec('auftrag',{...(NF.nrHand?{nrHand:1}:{}),nr:nr,kundeId:k.id,art:kind==='telefon'?(NF.art||'anfrage'):(kind==='termin'?(NF.type==='IA'?'installation':(NF.type==='WR'?'werkstatt':'reparatur')):((kind==='SR'||kind==='SF')?'reparatur':(kind==='WR'?'werkstatt':(kind==='IA'?'installation':'bestellung')))),status:'offen',docs:[]});
  if(NF.foto&&a){a.anlagen=a.anlagen||[];a.anlagen.push({id:newId(),name:(a.nr?fileSafe(a.nr):'Auftrag')+'_Auftragsblatt_Vorlage',type:'image/jpeg',at:Date.now(),data:NF.foto});touch(a);NF.foto=null}
  if(kind==='telefon'){
    var von=$('#nfVon').value.trim();if(von)lsSet('servicemappe.lastStaff',von);
    a.anfrage={text:txt,at:Date.now(),von:von,quelle:ANF_QUELLE_WERT[NF.kanal||'telefon']||'Telefon'};touch(a);
    var dt=$('#nfDatum').value;if(dt&&(a.art==='reparatur'||a.art==='installation'||a.art==='werkstatt'))e=neuerEinsatz(a,a.art==='installation'?'IA':(a.art==='werkstatt'?'WR':sgFormPref()),{datum:dt,zeit:$('#nfZeit').value},'geplant');
    closeDialog();go('auftrag',{id:a.id});toast('Kundenanfrage gespeichert');return;
  }
  if(kind==='termin'){
    var d=$('#nfDatum').value;if(!d){toast('Bitte ein Datum wählen.');return}
    e=neuerEinsatz(a,NF.type||sgFormPref(),{datum:d,zeit:$('#nfZeit').value},'geplant');if(txt)sgNotizSetzen(a,e,txt);
    closeDialog();go('auftrag',{id:a.id});toast('Termin eingetragen');return;
  }
  if(kind==='bestellung'){
    var c=NF.cart||[],neu=!(a.bestellung&&a.bestellung.rows&&a.bestellung.rows.length);a.bestellung=a.bestellung||{rows:[],status:'ausstehend'};
    c.forEach(function(r){var ex=r.katId?a.bestellung.rows.filter(function(x){return x.katId===r.katId})[0]:null;
      if(ex)ex.menge=String((num(ex.menge)||1)+(num(r.menge)||1));else a.bestellung.rows.push({text:r.text,menge:r.menge,artnr:r.artnr||'',preis:r.preis,unbekannt:false,katId:r.katId||null,mw:'inkl'})});
    if(c.length)logEvent(a,(neu?'Bestellung erfasst: ':'Bestellung ergänzt: ')+c.map(function(r){return (num(r.menge)||1)+' × '+r.text}).join(', '));
    touch(a);closeDialog();go('auftrag',{id:a.id,asec:'bestell'});
    toast(c.length?'Bestellung mit '+c.length+(c.length===1?' Artikel':' Artikeln')+' angelegt':'Bestellung angelegt. Jetzt die Produkte wählen.');return;
  }
  e=neuerEinsatz(a,kind,null,'laufend');if(kind==='IA')startTimer(e);closeDialog();S.stack=[];S.view='home';go('auftrag',{id:a.id,asec:'termine'});go('einsatz',{eid:e.id,section:'kunde'});
}
function zeitRund(){var d=new Date();return m2t(Math.ceil((d.getHours()*60+d.getMinutes())/5)*5)}
function neuerEinsatz(a,type,termin,status){
  var last=einsaetzeOf(a).filter(function(x){return x.type===type}).pop(),f={datum:termin&&termin.datum||todayISO(),zeit:termin&&termin.zeit||zeitRund()};
  if(!last&&(type==='WR'||type==='SF'))last=einsaetzeOf(a).filter(function(x){return x.type==='SR'}).pop();
  if(last){var lf=last.f||{};['geraet_modell','geraet_serie','geraet_typ','geraet_kaufdatum','plattform_analog','plattform_digital','plattform_netz','plattform_smart','kontakt','steuersystem','router','ssid','wlan_pw'].forEach(function(x){if(lf[x])f[x]=lf[x]})}
  var staff=lsGet('servicemappe.lastStaff');if(staff)f[SCHEMA[type].staffKey]=staff;
  var afKv=type!=='WR'&&!einsaetzeOf(a).some(function(x){return x.zeit&&x.zeit.anfahrtMin>0})?kvAnfahrtMin(a):null;
  var e=newRec('einsatz',{auftragId:a.id,type:type,lauf:(type==='SR'||type==='SF')?nextSgNr(a.kundeId):nextLauf(a),status:status||'laufend',termin:termin||((type==='SR'||type==='SF')?{datum:f.datum,zeit:f.zeit}:null),f:f,rows:last&&type==='IA'?clone(last.rows||[]):[],sig:{},signer:{},zeit:{segs:[],korr:0,ansatz:null,anfahrtMin:afKv,km:null},kosten:{alle:null,notiz:''},zusatz:[]});
  touch(a,{meta:true});
  return e;
}

/* ---------- Rechnungsbrief ---------- */
function anredeZeile(k,lg){var _l=lg||(k&&k.sprache);if(_l==='ru'){setDocLg(_l);var nr=k&&k.nachname||'',ar=k&&k.anrede,vr=k&&k.vorname||'',fr_=(vr+' '+nr).trim();if(ar==='Herr'&&nr)return 'Уважаемый господин '+nr;if(ar==='Frau'&&nr)return 'Уважаемая госпожа '+nr;if(ar==='Familie'&&nr)return 'Уважаемая семья '+nr;return 'Уважаемые дамы и господа'}
  if(_l==='fi'){setDocLg(_l);var nq=k&&k.nachname||'',aq=k&&k.anrede;if(aq==='Herr'&&nq)return 'Hyvä herra '+nq;if(aq==='Frau'&&nq)return 'Hyvä rouva '+nq;if(aq==='Familie'&&nq)return 'Hyvä perhe '+nq;return 'Hyvät naiset ja herrat'}
  if(_l==='hr'){setDocLg(_l);var nh=k&&k.nachname||'',ah=k&&k.anrede;if(ah==='Herr'&&nh)return 'Poštovani gospodine '+nh;if(ah==='Frau'&&nh)return 'Poštovana gospođo '+nh;if(ah==='Familie'&&nh)return 'Poštovana obitelji '+nh;return 'Poštovane dame i gospodo'}
  if(_l==='es'){setDocLg(_l);var ne=k&&k.nachname||'',ae=k&&k.anrede;if(ae==='Herr'&&ne)return 'Estimado Sr. '+ne;if(ae==='Frau'&&ne)return 'Estimada Sra. '+ne;if(ae==='Familie'&&ne)return 'Estimada familia '+ne;return 'Estimados señores'}
  if(_l==='ha'){setDocLg(_l);var nh=k&&k.nachname||'',ah=k&&k.anrede,vh=k&&k.vorname||'',fh=(vh+' '+nh).trim();if(ah==='Herr'&&nh)return 'Malam '+fh;if(ah==='Frau'&&nh)return 'Malama '+fh;if(ah==='Familie'&&nh)return 'Iyalin '+nh;return 'Ga wanda abin ya shafa'}
  if(_l==='yo'){setDocLg(_l);var ny=k&&k.nachname||'',ay=k&&k.anrede,vy=k&&k.vorname||'',fy=(vy+' '+ny).trim();if(ay==='Herr'&&ny)return 'Ọgbẹni '+fy;if(ay==='Frau'&&ny)return 'Arabinrin '+fy;if(ay==='Familie'&&ny)return 'Ẹbi '+ny;return 'Ẹ n lẹ o'}
  if(_l==='ig'){setDocLg(_l);var ni=k&&k.nachname||'',ai=k&&k.anrede,vi=k&&k.vorname||'',fi_=(vi+' '+ni).trim();if(ai==='Herr'&&ni)return 'Maazị '+fi_;if(ai==='Frau'&&ni)return 'Oriakụ '+fi_;if(ai==='Familie'&&ni)return 'Ezinụlọ '+ni;return 'Ndewo'}
  if(_l==='ar'){setDocLg(_l);var na_=k&&k.nachname||'',aa_=k&&k.anrede,va_=k&&k.vorname||'',fa_=(va_+' '+na_).trim();if(aa_==='Herr'&&na_)return 'حضرة السيد '+fa_+' المحترم';if(aa_==='Frau'&&na_)return 'حضرة السيدة '+fa_+' المحترمة';if(aa_==='Familie'&&na_)return 'عائلة '+na_+' المحترمة';return 'السادة المحترمون'}
  if(_l==='hi'){setDocLg(_l);var nhi=k&&k.nachname||'',ahi=k&&k.anrede,vhi=k&&k.vorname||'',fhi=(vhi+' '+nhi).trim();if(ahi==='Herr'&&nhi)return 'आदरणीय श्री '+fhi;if(ahi==='Frau'&&nhi)return 'आदरणीया श्रीमती '+fhi;if(ahi==='Familie'&&nhi)return 'प्रिय '+nhi+' परिवार';return 'आदरणीय महोदय/महोदया'}
  if(_l==='pl'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'';if(ap==='Herr'&&np)return 'Szanowny Panie';if(ap==='Frau'&&np)return 'Szanowna Pani';return 'Szanowni Państwo'}
  if(_l==='tl'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'';if(ap==='Herr'&&np)return 'Mahal na G. '+np;if(ap==='Frau'&&np)return 'Mahal na Gng. '+np;if(ap==='Familie'&&np)return 'Mahal na Pamilya '+np;return 'Mahal na Ginoo/Ginang'}
  if(_l==='zh'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'';if(ap==='Herr'&&np)return '親愛的 '+np+' 先生';if(ap==='Frau'&&np)return '親愛的 '+np+' 女士';if(ap==='Familie'&&np)return '親愛的 '+np+' 府上';return '敬啟者'}
  if(_l==='fa'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'';if(ap==='Herr'&&np)return 'جناب آقای '+np;if(ap==='Frau'&&np)return 'سرکار خانم '+np;if(ap==='Familie'&&np)return 'خانوادهٔ محترم '+np;return 'با سلام'}
  if(_l==='sv'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'',vp=k&&k.vorname||'',fp=(vp+' '+np).trim();if((ap==='Herr'||ap==='Frau')&&np)return 'Hej '+fp;if(ap==='Familie'&&np)return 'Hej familjen '+np;return 'Hej'}
  if(_l==='nb'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'',vp=k&&k.vorname||'',fp=(vp+' '+np).trim();if((ap==='Herr'||ap==='Frau')&&np)return 'Hei '+fp;if(ap==='Familie'&&np)return 'Hei familien '+np;return 'Hei'}
  if(_l==='is'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'',vp=k&&k.vorname||'',fp=(vp+' '+np).trim();if(ap==='Herr'&&np)return 'Ágæti '+fp;if(ap==='Frau'&&np)return 'Ágæta '+fp;if(ap==='Familie'&&np)return 'Ágæta fjölskylda';return 'Góðan dag'}
  if(_l==='cs'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'';if(ap==='Herr'&&np)return 'Vážený pane';if(ap==='Frau'&&np)return 'Vážená paní';if(ap==='Familie'&&np)return 'Vážená rodino';return 'Dobrý den'}
  if(_l==='sk'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'';if(ap==='Herr'&&np)return 'Vážený pán'+' '+np;if(ap==='Frau'&&np)return 'Vážená pani'+' '+np;if(ap==='Familie'&&np)return 'Vážená rodina'+' '+np;return 'Dobrý deň'}
  if(_l==='sl'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'';if(ap==='Herr'&&np)return 'Spoštovani gospod'+' '+np;if(ap==='Frau'&&np)return 'Spoštovana gospa'+' '+np;if(ap==='Familie'&&np)return 'Spoštovana družina'+' '+np;return 'Spoštovani'}
  if(_l==='mk'){setDocLg(_l);var ap=k&&k.anrede,np=k&&k.nachname||'';if(ap==='Herr'&&np)return 'Почитуван господине'+' '+np;if(ap==='Frau'&&np)return 'Почитувана госпоѓо'+' '+np;if(ap==='Familie'&&np)return 'Почитувано семејство'+' '+np;return 'Почитувани'}
  if(_l==='ja'){setDocLg(_l);var np=k&&k.nachname||'',vp=k&&k.vorname||'',fi=k&&k.firma||'',jp=/[\u3040-\u30ff\u3400-\u9fff]/.test(np+vp);if(k&&k.anrede==='Familie'&&(np||vp))return (np||vp)+' 様ご一家';if(np||vp)return (jp?[np,vp]:[vp,np]).filter(Boolean).join(' ')+' 様';if(fi)return fi+' 御中';return 'お客様'}
  if(_l==='th'){setDocLg(_l);var np=k&&k.nachname||'',vp=k&&k.vorname||'',fi=k&&k.firma||'';var sp_=function(x){return /^[\u0E00-\u0E7F]/.test(x)?x:' '+x};if(k&&k.anrede==='Familie'&&np)return 'เรียน ครอบครัว'+sp_(np);if(vp||np)return 'เรียน คุณ'+sp_(vp||np);if(fi)return 'เรียน '+fi;return 'เรียน ท่านลูกค้า'}
  if(_l==='af'){setDocLg(_l);var na=k&&k.nachname||'',aa=k&&k.anrede;if(aa==='Herr'&&na)return 'Geagte mnr. '+na;if(aa==='Frau'&&na)return 'Geagte mev. '+na;if(aa==='Familie'&&na)return 'Geagte familie '+na;return 'Geagte heer/dame'}
  if(_l==='zu'){setDocLg(_l);var na=k&&k.nachname||'',aa=k&&k.anrede;if(aa==='Herr'&&na)return 'Mnumzane '+na;if(aa==='Frau'&&na)return 'Nkosikazi '+na;if(aa==='Familie'&&na)return 'Mndeni wakwa'+na;return 'Mnumzane/Nkosikazi'}
  if(_l==='st'){setDocLg(_l);var na=k&&k.nachname||'',aa=k&&k.anrede;if(aa==='Herr'&&na)return 'Ntate '+na;if(aa==='Frau'&&na)return 'Mme '+na;if(aa==='Familie'&&na)return 'Lelapa la '+na;return 'Monghadi/Mofumahadi'}
  if(_l==='sw'){setDocLg(_l);var ns=k&&k.nachname||'',as=k&&k.anrede;if(as==='Herr'&&ns)return 'Mpendwa Bw. '+ns;if(as==='Frau'&&ns)return 'Mpendwa Bi. '+ns;if(as==='Familie'&&ns)return 'Wapendwa familia ya '+ns;return 'Mpendwa mteja'}
  if(_l==='xh'){setDocLg(_l);var na=k&&k.nachname||'',aa=k&&k.anrede;if(aa==='Herr'&&na)return 'Mnumzana '+na;if(aa==='Frau'&&na)return 'Nkosikazi '+na;if(aa==='Familie'&&na)return 'Ntsapho yakwa'+na;return 'Mhlekazi/Nkosikazi'}
  if(_l==='nl'){setDocLg(_l);var nn=k&&k.nachname||'',an_=k&&k.anrede;if(an_==='Herr'&&nn)return 'Geachte heer '+nn;if(an_==='Frau'&&nn)return 'Geachte mevrouw '+nn;if(an_==='Familie'&&nn)return 'Geachte familie '+nn;return 'Geachte heer, mevrouw'}
  if(_l==='tr'){setDocLg(_l);var nt=k&&k.nachname||'',at=k&&k.anrede;if(at==='Herr'&&nt)return 'Sayın Bay '+nt;if(at==='Frau'&&nt)return 'Sayın Bayan '+nt;if(at==='Familie'&&nt)return 'Sayın '+nt+' Ailesi';return 'Sayın Yetkili'}
  if(_l==='fr'||_l==='it'){setDocLg(_l);var nf=k&&k.nachname||'',an=k&&k.anrede;
  if(_l==='fr'){if(an==='Herr'&&nf)return 'Monsieur';if(an==='Frau'&&nf)return 'Madame';if(an==='Familie'&&nf)return 'Chère famille '+nf;return 'Madame, Monsieur'}
  if(an==='Herr'&&nf)return 'Egregio signor '+nf;if(an==='Frau'&&nf)return 'Gentile signora '+nf;if(an==='Familie'&&nf)return 'Gentile famiglia '+nf;return 'Gentili signore e signori'}
  if(lg?lg==='en':(k&&k.sprache==='en')){var ne=k.nachname||'';if(k.anrede==='Herr'&&ne)return 'Dear Mr '+ne;if(k.anrede==='Frau'&&ne)return 'Dear Ms '+ne;if(k.anrede==='Familie'&&ne)return 'Dear '+ne+' family';return 'Dear Sir or Madam'}
  if(!k)return 'Sehr geehrte Damen und Herren';var n=k.nachname||'';
  if(k.anrede==='Herr'&&n)return 'Sehr geehrter Herr '+n;if(k.anrede==='Frau'&&n)return 'Sehr geehrte Frau '+n;if(k.anrede==='Familie'&&n)return 'Sehr geehrte Familie '+n;
  return 'Sehr geehrte Damen und Herren'}
function faelligISO(re,st){var d=re.datum?new Date(re.datum+'T12:00:00'):new Date();d.setDate(d.getDate()+(+st.zahlungsfrist||30));return isoOf(d.getTime())}
/* Geräte mit ihrer Seriennummer, z. B. „Soundbar XY · SN 123; Lautsprecher Z · SN 456“.
   Quelle ist die Geräteliste im Auftrag. Der Katalog bleibt frei von SN. */
function geraetePaarText(a){
  var g=(a&&a.geraete||[]).filter(function(x){return String(x.name||'').trim()||String(x.sn||'').trim()});
  return g.map(function(x){var n=String(x.name||'Gerät').trim(),s=String(x.sn||'').trim();return s?n+' · SN '+s:n}).join('; ');
}
function geraeteText(a){
  var es=einsaetzeOf(a),names=(a.geraete||[]).map(function(x){return x.name}).filter(Boolean);
  es.forEach(function(e){var f=e.f||{};if(isRep(e.type)&&f.geraet_modell)names.push(f.geraet_modell);
    (e.rows||[]).forEach(function(r){if(e.type==='IA'&&r.geraet)names.push(r.geraet)});
    if(e.type==='IA'&&!(e.rows||[]).some(function(r){return r.geraet})){if(f.an_heimkino)names.push('Heimkino-System');if(f.an_streamer)names.push('Streamer');if(f.an_tv)names.push('TV')}});
  var u=[];names.forEach(function(n){n=String(n).trim();if(n&&u.indexOf(n)<0)u.push(n)});
  if(!u.length)return '';if(u.length===1)return u[0];var last=u.slice(0,3);return last.slice(0,-1).join(', ')+(aLang(a)==='en'?' and ':t_(' und '))+last[last.length-1];
}
function reMitLeistung(re){try{return ((re&&re.positionen)||[]).some(function(p){return posKat(p)==='d'&&!/^b:(versand|pauschale)$/.test(String(p&&p.key||''))})}catch(e){return false}}
function briefVorschlag(a,re,t,st){
  if(aLang(a)==='en')return briefVorschlagEn(a,re,t,st);
  var k=kundeOf(a),es=einsaetzeOf(a),last=es[es.length-1],art=auftragArt(a),geraet=reGeraet(a),datum=last&&last.f&&last.f.datum?fmtDate(last.f.datum):'';
  var p=[anredeZeile(k,DOCLG)+','];
  var dank=t_('herzlichen Dank für Ihren Auftrag und das Vertrauen, das Sie uns entgegenbringen.');
  if(art==='installation'){var bi=brSatz('i',{d:datum,n:geraet});p.push(dank+(bi?brLuecke()+bi:t_(' Es war uns eine Freude, ')+(datum?t_('am ')+datum+' ':'')+t_('Ihre neue Anlage')+(geraet?' «'+geraet+'»':'')+t_(' bei Ihnen zu installieren und einzurichten. Wir wünschen Ihnen viel Freude damit.')))}
  else if(art==='reparatur'||art==='werkstatt'){var ok=last&&last.f&&last.f.ergebnis_behoben,ctx=leistContext(a),lp=leistPhrase(ctx,false),obj=lp.obj||t_('Ihr Gerät'),where=ctx.ort==='vorort'?t_(' vor Ort'):(ctx.ort==='werkstatt'?t_(' in unserer Werkstatt'):'');
    var bs=brSatz((ctx.system?'a':'g')+(ok?'2':''),{d:datum,w:ctx.ort,n:ctx.geraet});p.push(dank+brLuecke()+(bs?bs:obj+(ok?(ctx.system?' ist wieder einsatzbereit, und wir hoffen, sie begleitet Sie noch lange.':' ist wieder einsatzbereit, und wir hoffen, es begleitet Sie noch lange.'):(datum?t_(' wurde am ')+datum+where+t_(' von uns geprüft und betreut.'):t_(' wurde')+where+t_(' von uns geprüft und betreut.')))))}
  else p.push(t_('herzlichen Dank für Ihre Bestellung und das Vertrauen, das Sie uns entgegenbringen. Wir freuen uns, Ihnen das richtige Produkt geliefert zu haben, und wünschen Ihnen beste Freude damit.'));
  p.push((art==='bestellung'?(reMitLeistung(re)?t_('Für die gelieferte Ware und die erbrachten Leistungen'):t_('Für die gelieferte Ware')):t_('Für unsere Leistungen'))+t_(' erlauben wir uns, Ihnen CHF ')+chf(t.total)+t_(' in Rechnung zu stellen. Die Einzelheiten finden Sie auf der folgenden Seite')+(st.iban&&QRB.ibanValid(st.iban)?t_(', den Zahlteil mit QR-Code am Seitenende'):'')+'.'+(t.offen?t_(' Einzelne Positionen stellen wir separat in Rechnung, sobald die Preise feststehen.'):''));
  p.push(art==='bestellung'?t_('Haben Sie Fragen zu Ihrem neuen Produkt oder möchten Sie es später ergänzen? Wir sind jederzeit gerne für Sie da.'):t_('Haben Sie Fragen zu Ihrer Anlage, wünschen Sie eine kurze Einweisung oder möchten Sie Ihr System später erweitern? Wir sind jederzeit gerne für Sie da.'));
  p.push(t_('Wir freuen uns auf ein Wiedersehen und auf Ihre nächsten Wünsche.'));
  p.push(t_('Für Ihre Zahlung bis zum ')+fmtDate(faelligISO(re,st))+t_(' danken wir Ihnen.'));
  p.push(t_('Nochmals herzlichen Dank, dass Sie sich für uns entschieden haben.'));
  return p.join('\n\n');
}
/* Mahnung: Brief, neue Frist und rechtlicher Hinweis (Verzug Art. 102 OR, Verzugszins 5 % Art. 104 OR, Betreibungskosten Art. 68 SchKG) */
function mahnVorschlag(a,re,t,st,stf,faellig){
  if(aLang(a)==='en')return mahnVorschlagEn(a,re,t,st,stf,faellig);
  var k=kundeOf(a),p=[anredeZeile(k,DOCLG)+','],rd=fmtDate(re.datum),betrag=mahnBetragText(a,re,t,aLang(a)==='en'),qr=st.iban&&QRB.ibanValid(st.iban);
  if(stf===1){
    p.push(t_('bei der Durchsicht unserer Zahlungseingänge haben wir festgestellt, dass unsere Rechnung ')+reNrMitKennung(re)+t_(' vom ')+rd+t_(' über ')+betrag+t_(' noch offen ist. Vielleicht ist sie im Alltag untergegangen.'));
    p.push(t_('Wir bitten Sie, den Betrag bis zum ')+fmtDate(faellig)+t_(' zu überweisen. Die Rechnung mit allen Positionen')+(qr?t_(' und dem QR-Zahlteil'):'')+t_(' finden Sie auf der folgenden Seite.'));
    p.push(t_('Sollte sich Ihre Zahlung mit diesem Schreiben gekreuzt haben, betrachten Sie es bitte als gegenstandslos. Bei Fragen zur Rechnung sind wir gerne für Sie da.'));
  }else{
    var m1=re.mahnAt&&re.mahnAt[1]?t_(' vom ')+fmtDate(isoOf(re.mahnAt[1])):'';
    p.push(t_('trotz unserer Zahlungserinnerung')+m1+t_(' ist die Rechnung ')+reNrMitKennung(re)+t_(' vom ')+rd+t_(' über ')+betrag+t_(' leider noch nicht beglichen.'));
    p.push(t_('Wir bitten Sie, den offenen Betrag bis spätestens ')+fmtDate(faellig)+t_(' zu überweisen. Die Rechnung mit allen Positionen')+(qr?t_(' und dem QR-Zahlteil'):'')+t_(' liegt erneut bei.'));
    p.push(t_('Haben Sie Fragen zur Rechnung oder ist eine Zahlung bis zu diesem Datum nicht möglich? Dann melden Sie sich bitte bei uns, damit wir gemeinsam eine Lösung finden.'));
    p.push(t_('Sollte sich Ihre Zahlung mit diesem Schreiben gekreuzt haben, betrachten Sie es bitte als gegenstandslos.'));
  }
  return p.join('\n\n');
}
function mahnRecht(stf,faellig){
  var s='Rechtlicher Hinweis: Mit dieser Mahnung befinden Sie sich in Zahlungsverzug (Art. 102 OR). Ab diesem Zeitpunkt können wir einen Verzugszins von 5 % pro Jahr verrechnen (Art. 104 OR).';
  if(stf>=2)s+=' Geht die Zahlung nicht bis zum '+fmtDate(faellig)+' ein, leiten wir ohne weitere Mitteilung die Betreibung ein. Die Betreibungskosten gehen zu Ihren Lasten (Art. 68 SchKG).';
  return s;
}
function mahnDaten(a,re,t,st,stf){
  var datum=re.mahnAt&&re.mahnAt[stf]?isoOf(re.mahnAt[stf]):todayISO(),d=new Date(datum+'T12:00:00');d.setDate(d.getDate()+(+st.mahnFrist||10));
  var faellig=isoOf(d.getTime()),own=re['mahnBrief'+stf];
  var lg=aLang(a);
  return {stufe:stf,datum:datum,datumLang:datumLang(datum,lg),faellig:faellig,betreff:stufeLabel(stf,lg)+' '+docNummer('mahnung',re.nr,reKennung(re))+' · '+(lg==='en'?'Invoice '+reNrMitKennung(re)+' dated ':t_('Rechnung ')+reNrMitKennung(re)+t_(' vom '))+fmtDate(re.datum),
    text:own&&own.trim()?own:mahnVorschlag(a,re,t,st,stf,faellig),rechtlich:lg==='en'?mahnRechtEn(stf,faellig):mahnRecht(stf,faellig)};
}
function briefDaten(a,re,t,st){
  var art=auftragArt(a),g=reGeraet(a),lg=aLang(a);
  var betreff=re.betreff||((lg==='en'?'Invoice ':t_('Rechnung '))+reNrMitKennung(re)+' · '+(g?(art==='installation'?(lg==='en'?'Installation':t_('Installation')):(art==='reparatur'?(lg==='en'?'Service':t_('Service','bt')):(lg==='en'?'Order':t_('Bestellung'))))+' '+g:reWas(a,lg)));
  return {datumLang:datumLang(re.datum||todayISO(),lg),faellig:faelligISO(re,st),betreff:betreff,text:re.brief&&re.brief.trim()?re.brief:briefVorschlag(a,re,t,st)};
}
function qrDaten(a,re,t,st,k,lg){lg=lg||kLang(k);
  if(!st.iban||!QRB.ibanValid(st.iban))return null;
  var cr={name:st.firma,strasse:st.kStrasse,nr:st.kHausnr,plz:st.kPlz,ort:st.kOrt,land:qrLand(st.kPlz)},db=null;
  if(k&&(k.nachname||k.firma)&&k.plz&&k.ort){var sp=QRB.splitStreet(k.strasse);db={name:(k.anrede==='Firma'||!k.nachname)?(k.firma||k.nachname):[k.vorname,k.nachname].filter(Boolean).join(' '),strasse:sp.strasse,nr:sp.nr,plz:k.plz,ort:k.ort,land:adrQrLand(k)}}
  var qr=QRB.isQrIban(st.iban),base=String(re.nr||'');
  var _dedu=re._abzugTotal!=null?re._abzugTotal:(+re.anzahlung||0),_rest=r2((t.total||0)-_dedu+(+re._mahnZuschlag||0));
  return {lang:lg,iban:QRB.clean(st.iban),cr:cr,db:db,amount:_rest>0?_rest:null,ccy:(CURX||CUR()),refType:qr?'QRR':'SCOR',ref:qr?qrrFuer(base):QRB.scor(base),
    msg:(lg==='en'?'Invoice ':t_('Rechnung '))+(re.nr||'')+(a.nr?(lg==='en'?', order ':t_(', Auftrag '))+a.nr:'')};
}

/* ---------- Servicegang-Editor ---------- */
function visibleSections(e){var f=e.f||{};if(S.sgAbr)return abrSections(e);var RANG={'Kunde und Termin':1,'Kunde':1,'Vorbereitung':2,'Serviceart':3,'Gerät':4,'Fehlerbild Kunde':5,'Bestandsaufnahme':6,'Bestandsaufnahme vor Ort':6,'Plattform und Multiroom':7,'Netzwerk':8,'Goldene Reihenfolge':9,'Material und Ersatzteile':10};return SCHEMA[e.type].sections.filter(function(s){return !(s.when&&!s.when(f))&&SG_OHNE.indexOf(s.id)<0}).map(function(s,i){return {s:s,i:i,r:RANG[s.t]||50}}).sort(function(a,b){return a.r-b.r||a.i-b.i}).map(function(x){return x.s})}
function itemOn(it,f){return !(it.when&&!it.when(f))}
function optsOn(it,f){return it.opts.filter(function(o){return !(o[2]&&!o[2](f))})}
function walkItems(items,fn){(items||[]).forEach(function(it){if(it.grid)it.grid.forEach(function(f){fn('field',f)});else if(it.stack)it.stack.forEach(function(f){fn('field',f)});else fn(it.type,it)})}
function sectionFilled(e,sec){
  var f=e.f||{};
  if(sec.special==='sign')return e.sig&&e.sig.kunde?'signed':'';
  if(sec.special==='prep')return (e.zeit&&e.zeit.ansatz)?'filled':'';
  if(sec.special==='kunde'){var k=kundeOf(auftragOf(e));return k&&(k.nachname||k.firma)?'filled':''}
  if(sec.special==='kosten')return e.kosten&&e.kosten.alle!=null?'filled':'';
  if(sec.special==='overview')return '';
  var any=false;
  walkItems(sec.items,function(t,it){
    if(t==='field'){if(String(f[it.k]||'').trim())any=true}
    else if(it.opts&&it.id!=='abrechnung'){it.opts.forEach(function(o){if(f[o[0]]===true)any=true});if(it.id&&f['na_'+it.id])any=true;if(it.free&&String(f[it.free.k]||'').trim())any=true}
    else if(t==='led'){if(f.led)any=true}
    else if(t==='timer'){if(arbeitMin(e)>0)any=true}
    else if(t==='rows'){if((e.rows||[]).some(function(r){return !saRowLeer(r)&&Object.keys(r).some(function(k){return k!=='preis'&&k!=='unbekannt'&&k!=='zid'&&k!=='mw'&&String(r[k]||'').trim()})}))any=true}
  });
  return any?'filled':'';
}
function renderEinsatz(){
  var e=E(),secs=visibleSections(e);
  if(e&&e.f&&String(e.f.befund||'').trim()){e.f.arbeiten=[String(e.f.befund).trim(),String(e.f.arbeiten||'').trim()].filter(Boolean).join('\n\n');delete e.f.befund;touch(e)}
  if(e.type==='IA'&&e.f&&String(e.f.offen||'').trim()){var bm=String(e.f.bemerkungen||'').trim();
    e.f.bemerkungen=(bm?bm+'\n':'')+'Offene Punkte / Folgetermin: '+String(e.f.offen).trim();delete e.f.offen;touch(e,{keepStatus:true})}
  if(!secs.some(function(s){return s.id===S.section}))S.section=secs[0].id;
  $('#app').innerHTML='<header class="bar casebar" id="caseBar"></header><div class="case"><nav class="rail" id="rail" aria-label="Abschnitte"></nav><div class="col"><nav class="mnav" id="mnav" aria-label="Abschnitte"></nav><div class="content" id="content"></div><div class="scrollind" id="scrollind" aria-hidden="true"><i></i></div><div class="floatnav" id="floatnav"></div></div></div>';
  renderCaseBar();renderRail();renderSection();
}
function renderCaseBar(){
  var e=E(),a=auftragOf(e),k=kundeOf(a),sc=SCHEMA[e.type];
  var ka=!!S.sgAbr;   /* ab 1.30: Kosten-Modus fürs Büro; keine zweite (gelbe) Zeitanzeige, die Uhr rechts zeigt die Zeit */
  $('#caseBar').innerHTML='<button class="back" data-act="back" aria-label="Zurück">'+I.back+'<span class="bl">'+(ka?'Aufwand':'Auftrag')+'</span></button>'+
    '<div class="title"><b>'+esc(kShort(k))+(a.nr?' · '+esc(a.nr):'')+'</b><span>'+(ka?'<i class="sg-kost">Kosten · </i>':'')+'<i class="sg-typ">'+esc(sc.name)+' · </i>'+egBez(e)+'</span></div><div class="spacer"></div>'+
    (ka?'':svcUhrBtnHTML(e))+
    '<button class="iconbtn" data-act="e-menu" aria-label="Weitere Aktionen">'+I.more+'</button>';
}
function navItems(e){
  var html='';
  visibleSections(e).forEach(function(sec){
    if(sec.special==='overview')html+='<li class="sep" aria-hidden="true"></li>';
    var st=sectionFilled(e,sec);
    html+='<li><button class="navi" data-act="go" data-sec="'+sec.id+'"'+(S.section===sec.id?' aria-current="page"':'')+' data-st="'+st+'">'+
      (sec.special==='sign'?'<span class="ico">'+I.pen+'</span>':sec.special==='overview'?'<span class="ico">'+I.table+'</span>':'<span class="dot" aria-hidden="true"></span>')+
      '<span>'+esc(sec.short||sec.t)+'</span></button></li>';
  });
  return html;
}
function renderRail(){
  var e=E();if(!e||!$('#rail'))return;
  $('#rail').innerHTML='<ol>'+navItems(e)+'</ol>';
  var m=$('#mnav');if(!m)return;
  var secs=visibleSections(e),i=secIndex(),sec=secs[i];
  m.innerHTML='<button class="mnav-btn" data-act="sections"><span class="mnav-step">'+(i+1)+' / '+secs.length+'</span><b>'+esc(sec.t)+'</b>'+I.chev+'</button>'+
    '<div class="mnav-track">'+secs.map(function(x,j){return '<button type="button" data-act="go" data-sec="'+x.id+'" data-st="'+sectionFilled(e,x)+'"'+(j===i?' aria-current="page"':'')+' aria-label="'+esc(x.t)+'"></button>'}).join('')+'</div>';
}
function sectionsDialog(){openDialog('<h2>Abschnitte</h2><ol class="sheetnav">'+navItems(E()).replace(/<li class="sep"[^>]*><\/li>/g,'')+'</ol><div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>')}
function secIndex(){var secs=visibleSections(E());for(var i=0;i<secs.length;i++)if(secs[i].id===S.section)return i;return 0}
/* Breite Fenster (ab 1024 px): alle Abschnitte des Servicegangs auf einer Seite; die Schritte springen zum Abschnitt */
var WIDE_LAST=null;
function wideSE(){return window.innerWidth>=1024}
function signSecHTML(e){return (e.type==='SR'?itemHTML(e,{grid:[{k:'techniker',l:'Techniker',suggest:1}]}):'')+signHTML(e)}
function secBodyHTML(e,sec){
  if(sec.special==='prep')return prepHTML(e,sec);
  if(sec.special==='kunde')return kundeSecHTML(e,sec);
  if(sec.special==='kosten')return kostenHTML(e,sec);
  if(sec.special==='overview')return overviewHTML(e);
  if(sec.special==='sign')return signSecHTML(e);
  return '<h1>'+esc(sec.t)+'</h1>'+(sec.d?'<p class="lead">'+esc(sec.d)+qh(sec.tip)+'</p>':'')+(sec.id==='geraet'&&isRep(e.type)?geraeteCardHTML(auftragOf(e)):'')+(sec.id==='rueckgabe'&&e.type==='WR'?sgPakHTML(e):'')+sec.items.map(function(it){return itemHTML(e,it)}).join('');
}
function servHead(e,secs){
  var a=auftragOf(e),k=a?kundeOf(a):null,n=secs.filter(function(s){return sectionFilled(e,s)}).length,pct=Math.round(n/Math.max(1,secs.length)*100),t=terminLabel(e);
  return '<div class="serv-head"><div class="serv-info"><span class="serv-nr">'+esc(a&&a.nr?a.nr:'ohne Nr.')+'</span><b>'+esc(k?kName(k):'Kunde fehlt')+'</b>'+(t?'<span>'+esc(t)+'</span>':'')+'</div><div class="serv-prog"><span class="serv-pct">'+n+' von '+secs.length+' erledigt</span><i><b style="width:'+pct+'%"></b></i></div></div>';
}
function wideSpy(){
  var el=$('#content');if(!el)return;var list=$$('.allsec',el);if(!list.length)return;
  var cut=el.getBoundingClientRect().top+150,cur=list[0];
  list.forEach(function(s){if(s.getBoundingClientRect().top<=cut)cur=s});
  list.forEach(function(s){s.classList.toggle('cur',s===cur)});
  var id=cur.id.replace('sec-','');
  if(id!==S.section){S.section=id;renderRail()}
}
function wideRender(e,secs,keep,top){
  var el=$('#content');WIDE_LAST=true;
  el.innerHTML='<div class="sheet sheet-all">'+servHead(e,secs)+secs.map(function(s){return '<section class="allsec'+(sectionFilled(e,s)?' is-done':'')+'" id="sec-'+s.id+'">'+secBodyHTML(e,s)+'</section>'}).join('')+(S.sgAbr?'<div class="pager"><span></span><button class="btn primary" data-act="back"><span>Zurück zum Aufwand</span></button></div>':'')+'</div>';
  el.scrollTop=keep?top:0;
  var fn=$('#floatnav');if(fn)fn.innerHTML='';
  var pend=false;
  el.onscroll=function(){updScrollInd();if(!pend){pend=true;requestAnimationFrame(function(){pend=false;wideSpy()})}};
  requestAnimationFrame(function(){updScrollInd();wideSpy()});
}
function scrollToSec(id){var t=document.getElementById('sec-'+id),el=$('#content');if(!t||!el)return;var y=t.getBoundingClientRect().top-el.getBoundingClientRect().top+el.scrollTop-12;if(el.scrollTo)el.scrollTo({top:y,behavior:'smooth'});else el.scrollTop=y}
window.addEventListener('resize',function(){if(S.view!=='einsatz'||!$('#content'))return;if(wideSE()!==WIDE_LAST)renderSection(true)});
function renderSection(keep){
  var e=E();if(!e)return;var secs=visibleSections(e),i=secIndex(),sec=secs[i],el=$('#content');if(!el)return;
  var top=el.scrollTop,body;WIDE_LAST=false;
  if(wideSE()){wideRender(e,secs,keep,top);return}
  if(sec.special==='prep')body=prepHTML(e,sec);
  else if(sec.special==='kunde')body=kundeSecHTML(e,sec);
  else if(sec.special==='kosten')body=kostenHTML(e,sec);
  else if(sec.special==='overview')body=overviewHTML(e);
  else if(sec.special==='sign')body=signSecHTML(e);
  else body='<h1>'+esc(sec.t)+'</h1><p class="lead">'+esc(sec.d||'')+qh(sec.tip)+'</p>'+(sec.id==='geraet'&&isRep(e.type)?geraeteCardHTML(auftragOf(e)):'')+(sec.id==='rueckgabe'&&e.type==='WR'?sgPakHTML(e):'')+sec.items.map(function(it){return itemHTML(e,it)}).join('');
  var prev=secs[i-1],next=secs[i+1];
  body+='<div class="pager">'+(prev?'<button class="btn prev" data-act="go" data-sec="'+prev.id+'">'+I.back+'<span>'+esc(prev.short||prev.t)+'</span></button>':'<span></span>')+
    (next?'<button class="btn primary" data-act="go" data-sec="'+next.id+'"><span>Weiter: '+esc(next.short||next.t)+'</span></button>':
      (S.sgAbr?'<button class="btn primary" data-act="back"><span>Zurück zum Aufwand</span></button>':(e.status==='erledigt'?'<button class="btn primary" data-act="back"><span>Zum Auftrag</span></button>':'<button class="btn primary" data-act="abschluss">'+I.check+'<span>'+(e.type==='WR'?'Reparatur abschliessen':'Servicegang abschliessen')+'</span></button>')))+'</div>';
  el.innerHTML='<div class="sheet">'+servHead(e,secs)+body+'</div>';el.scrollTop=keep?top:0;
  var fn=$('#floatnav');
  if(fn){
    var pv=prev?'<button class="fnav fprev" data-act="go" data-sec="'+prev.id+'" aria-label="Zurück: '+esc(prev.short||prev.t)+'" title="Zurück: '+esc(prev.short||prev.t)+'">'+I.back+'</button>':'<span></span>';
    var nx=next?'<button class="fnav fnext" data-act="go" data-sec="'+next.id+'" aria-label="Weiter: '+esc(next.short||next.t)+'" title="Weiter: '+esc(next.short||next.t)+'">'+I.chevR+'</button>'
      :(S.sgAbr?'<button class="fnav fnext" data-act="back" aria-label="Zurück zum Aufwand" title="Zurück zum Aufwand">'+I.check+'</button>':e.status==='erledigt'?'<button class="fnav fnext" data-act="back" aria-label="Zum Auftrag" title="Zum Auftrag">'+I.check+'</button>':'<button class="fnav fnext fdone" data-act="abschluss" aria-label="Servicegang abschliessen" title="Servicegang abschliessen">'+I.check+'</button>');
    fn.innerHTML=pv+nx;fnavBeobachten();
  }
  el.onscroll=updScrollInd;requestAnimationFrame(updScrollInd);
}
function updScrollInd(){
  var el=$('#content'),ind=$('#scrollind');if(!el||!ind)return;var thumb=ind.firstChild;if(!thumb)return;
  var sh=el.scrollHeight,ch=el.clientHeight;
  if(sh<=ch+6){ind.classList.remove('on');return}
  ind.classList.add('on');
  var hp=Math.max(10,ch/sh*100),range=100-hp,tp=sh-ch>0?el.scrollTop/(sh-ch):0;
  thumb.style.height=hp+'%';thumb.style.top=(tp*range)+'%';
}
function introTitle(sec){return '<h1>'+esc(sec.t)+'</h1><p class="lead">'+esc(sec.d||'')+qh(sec.tip)+'</p>'}   /* ab 1.29: ohne Schloss und «intern»; was nicht gedruckt wird, steht hinter dem «?» */
function dashBtn(k,v){return '<button type="button" class="dashbtn" data-act="dash" data-k="'+k+'" aria-pressed="'+(v==='–')+'" title="Auf dem Formular steht ein Strich">Trifft nicht zu</button>'}
var FIELDSHOW={};
function fieldHTML(e,f){
  var ef=e.f||{},v=ef[f.k];v=v==null?'':v;
  if(f.opt&&!String(v).trim()&&!FIELDSHOW[f.k])
    return '<div class="fld'+(f.wide?' wide':'')+'"><button type="button" class="optfield" data-act="field-show" data-k="'+f.k+'">'+I.plus+esc(f.l)+'</button></div>';
  var inp,id='in-'+f.k,ph=f.ph||'',hid=f.hint?' aria-describedby="h-'+f.k+'"':'';
  if(f.k==='personen'&&ef.monteure)ph='Wie oben: '+ef.monteure;
  if(f.suggest){
    inp='<div class="combo"><input id="'+id+'" data-k="'+f.k+'" data-suggest="1"'+(f.multi?' data-multi="1"':'')+' type="text" value="'+esc(v)+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+hid+' autocomplete="off">'+
      '<button type="button" class="combo-btn" data-act="sugg-toggle" data-k="'+f.k+'" aria-label="Bisherige Namen anzeigen">'+I.chev+'</button><div class="sugg" id="sugg-'+f.k+'" hidden></div></div>';
  }else if(f.type==='area')inp='<textarea id="'+id+'" data-k="'+f.k+'" rows="'+(f.rows||4)+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+hid+'>'+esc(v)+'</textarea>';
  else{var type=f.type==='date'?'date':(f.type==='time'?'time':'text');inp='<input id="'+id+'" data-k="'+f.k+'" type="'+type+'" value="'+esc(v)+'"'+(f.num?' inputmode="decimal"':'')+(ph?' placeholder="'+esc(ph)+'"':'')+hid+' autocomplete="off">'}
  return '<div class="fld'+(f.wide?' wide':'')+(f.big?' big':'')+'"><label class="lab" for="'+id+'">'+esc(f.lf?f.lf(e):f.l)+'</label>'+inp+(f.hint?'<span class="fhint" id="h-'+f.k+'">'+esc(f.hint)+'</span>':'')+'</div>';
}
function optBtns(e,it,mode,cls){
  var f=e.f||{},opts=optsOn(it,f),keys=it.opts.map(function(o){return o[0]}).join(',');
  return opts.map(function(o){return '<button type="button" class="'+cls+'" data-act="opt" data-mode="'+mode+'" data-k="'+o[0]+'" data-group="'+keys+'" data-gid="'+(it.id||'')+'" aria-pressed="'+(f[o[0]]===true)+'">'+esc(o[1])+'</button>'}).join('')+
    (it.id&&it.id!=='plattform'?'<button type="button" class="chip na" data-act="na" data-gid="'+it.id+'" data-group="'+keys+'" aria-pressed="'+!!f['na_'+it.id]+'">Trifft nicht zu</button>':'');
}
function freeHTML(e,fr){return '<div class="freeline">'+fieldHTML(e,{k:fr.k,l:fr.l+' (Freitext)',hint:fr.hint})+'</div>'}
function ghint(it){return it.hint?'<span class="fhint">'+esc(it.hint)+'</span>':''}
