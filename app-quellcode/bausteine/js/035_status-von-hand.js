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
      '<div class="stlist" role="group" aria-label="Status">'+STATUS_HAND.map(function(x){return opt(x[0],x[1],x[2],h===x[0])}).join('')+opt('auto','Automatisch',hatSg()?'Folgt den Servicegängen, jetzt «'+(STATUS_LABEL[auto]||auto)+'».':STATUS_LABEL[auto]||auto,!h)+'</div>')+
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
  if(mont){try{var a=A();if(a&&a.kind==='auftrag'){var e=neuerEinsatz(a,montageForm(),md?{datum:md,zeit:mz}:null,'geplant');montageLieferung(a);logEvent(a,'Servicegang für die Montage geplant'+(md?' am '+fmtDate(md)+(mz?', '+mz:''):', noch ohne Termin'));touch(a);stay();toast('Bestellung angelegt, Montage '+(md?'am '+fmtDate(md):'ohne Termin')+' geplant')}}catch(err){console.warn(err)}}
  return r};

/* Bestellung und Verkauf behalten ihre Art, auch wenn ein Servicegang für Montage oder Lieferung dazukommt */
var auftragArtV135=auftragArt;
auftragArt=function(a){if(a&&a.kind==='auftrag'&&(a.art==='bestellung'||a.art==='verkauf'))return a.art;return auftragArtV135.apply(this,arguments)};

/* ---------- Lagerbestellung: Stand der Ware, danach Abholen im Laden oder Versand mit der Post ----------
   a.lieferung = {art:'abholen'|'versand', kg, preis (von Hand, sonst nach Gewichtsstufen), sendung, erledigtAt, erledigtBy}.
   Versandkosten kommen bei «Rechnung» als eigene Zeile auf die Rechnung, bei Garantie und Kulanz nicht. */
BESTELL_LABEL.ausstehend='Zu bestellen';BESTELL_LABEL.bestellt='Bestellt';BESTELL_LABEL.geliefert='Eingetroffen';
var LIEF_ART={abholen:'Abholen im Laden',versand:'Versand mit der Post'},LIEF_KURZ={abholen:'Abholen im Laden',versand:'Per Post'};
function liefOf(a){return (a&&a.lieferung)||{}}
function liefHat(a){return !!(a&&a.art!=='verkauf'&&(a.art==='bestellung'||(a.bestellung&&a.bestellung.rows&&a.bestellung.rows.some(function(r){return String(r.text||'').trim()}))))}
function liefErledigt(a){var l=liefOf(a);return !!(l.art&&l.erledigtAt)}
function liefKg(l){var v=num(l.kg);return v>0?v:null}
function liefPreis(a){var l=liefOf(a);if(l.art!=='versand')return null;if(l.preis!=null&&String(l.preis).trim()!=='')return num(l.preis);var kg=liefKg(l);return kg==null?null:versandPreis(kg)}
function liefStandText(a){var bs=bestellStatus(a.bestellung),l=liefOf(a);
  if(l.art&&l.erledigtAt)return l.art==='versand'?'Versendet':'Abgeholt';
  if(bs!=='geliefert')return BESTELL_LABEL[bs];
  return l.art==='versand'?'Bereit zum Versand':(l.art==='abholen'?'Bereit zur Abholung':'Im Lager, Lieferung offen')}
function liefCls(a){var l=liefOf(a),bs=bestellStatus(a.bestellung);return (l.art&&l.erledigtAt)?'ok':(bs==='geliefert'?'gold':(bs==='bestellt'?'':'red'))}
function liefZeile(a){var l=liefOf(a);if(l.art!=='versand'||abrOf(a).art!=='rechnung')return null;var p=liefPreis(a),kg=liefKg(l);
  return {key:'b:versand',grp:'',text:'Versand mit der Post'+(kg?' ('+String(kg).replace('.',DZ())+' kg)':''),det:'',menge:1,einheit:'Pauschal',preis:p==null?0:p,unbekannt:p==null,mw:'leist'}}
var quellZeilenBasisV135=quellZeilenBasis;
quellZeilenBasis=function(a){var z=quellZeilenBasisV135.apply(this,arguments);try{var lz=liefZeile(a);if(lz)z=z.concat([lz])}catch(err){console.warn(err)}return z};
var syncPositionenV135=syncPositionen;
syncPositionen=function(a,report){var r=syncPositionenV135.apply(this,arguments);
  try{var re=a&&a.rechnung;if(re&&re.positionen.some(function(p){return p.key==='b:versand'})&&!quellZeilen(a).some(function(z){return z.key==='b:versand'}))re.positionen=re.positionen.filter(function(p){return p.key!=='b:versand'})}catch(err){console.warn(err)}
  return r};
function liefCardHTML(a,kurz){if(!liefHat(a))return '';var l=liefOf(a),bs=bestellStatus(a.bestellung),abr=abrOf(a).art,p=liefPreis(a),closed=a.status==='abgeschlossen';
  var h='<div class="card liefcard" id="liefCard"><h2><span>Lieferung</span><span class="pill '+liefCls(a)+'">'+esc(liefStandText(a))+'</span></h2>';
  if(kurz){
    h+='<div class="lfsum"><span>Ware</span><b>'+esc(BESTELL_LABEL[bs])+'</b><span>Weg</span><b>'+esc(l.art?LIEF_ART[l.art]:'noch offen')+'</b>'+
      (l.art==='versand'?'<span>Versandkosten</span><b>'+(abr!=='rechnung'?'keine ('+esc(ABR_ART[abr])+')':(p==null?'Gewicht fehlt':'CHF '+chf(p)))+'</b>':'')+
      (l.erledigtAt?'<span>'+(l.art==='versand'?'Versendet':'Abgeholt')+'</span><b>'+esc(fmtStamp(l.erledigtAt).split(',')[0])+'</b>':'')+'</div>'+
      '<div class="actions"><button class="btn" data-act="asec" data-v="bestell">'+I.box+'Bestellung und Lieferung</button></div></div>';
    return h}
  h+='<p class="hint" style="margin:0 0 8px">Die Ware kommt ins Lager. Danach holt der Kunde ab, oder sie geht mit der Post an ihn.</p>'+
    '<div class="seg" role="group" aria-label="Lieferung">'+['abholen','versand'].map(function(v){return '<button type="button" data-act="lf-art" data-v="'+v+'" aria-pressed="'+(l.art===v)+'"'+(closed||l.erledigtAt?' disabled':'')+'>'+LIEF_KURZ[v]+'</button>'}).join('')+'</div>';
  if(l.art==='versand'){var kg=liefKg(l),auto=kg==null?null:versandPreis(kg);
    h+='<div class="grid lfgrid"><label class="fld"><span class="lab">Gewicht (kg)</span><input data-lf="kg" type="number" step="0.1" min="0" inputmode="decimal" value="'+esc(l.kg==null?'':String(l.kg))+'" placeholder="z. B. 2,5"></label>'+
      '<label class="fld"><span class="lab">Versandkosten CHF</span><input data-lf="preis" inputmode="decimal" value="'+esc(l.preis==null?'':String(l.preis))+'" placeholder="'+(auto==null?'nach Gewicht':esc(chf(auto)))+'"></label>'+
      '<label class="fld wide"><span class="lab">Sendungsnummer (freiwillig)</span><input data-lf="sendung" value="'+esc(l.sendung||'')+'" autocomplete="off"></label></div>'+
      '<p class="hint" id="lfInfo" style="margin:4px 0 0">'+esc(liefInfoText(a))+'</p>'}
  if(l.art){
    if(l.erledigtAt)h+='<p class="hint" style="margin:12px 0 0;color:var(--ok)">'+(l.art==='versand'?'Versendet':'Abgeholt')+' am '+esc(fmtStamp(l.erledigtAt))+(l.erledigtBy?' · '+esc(l.erledigtBy):'')+'.</p>'+(closed?'':'<div class="actions"><button class="btn ghost" data-act="lf-undo">Rückgängig</button></div>');
    else if(bs==='geliefert')h+='<div class="actions"><button class="btn primary" data-act="lf-done">'+I.check+(l.art==='versand'?'Versendet':'Vom Kunden abgeholt')+'</button></div>';
    else h+='<p class="hint" style="margin:12px 0 0">Sobald die Ware eingetroffen ist, hier als '+(l.art==='versand'?'versendet':'abgeholt')+' markieren.</p>'}
  return h+'</div>'}
function liefInfoText(a){var abr=abrOf(a).art,t=versandTiers().slice().sort(function(x,y){return x.kg-y.kg});
  if(abr!=='rechnung')return 'Bei '+ABR_ART[abr]+' kommen keine Versandkosten auf die Rechnung.';
  var p=liefPreis(a);return (p==null?'Gewicht eintragen. ':'Kommt als eigene Zeile auf die Rechnung. ')+'Stufen: '+t.map(function(x){return 'bis '+x.kg+' kg CHF '+x.chf}).join(' · ')+'.'}
var bestellungHTMLV135=bestellungHTML;
bestellungHTML=function(a){var h=bestellungHTMLV135.apply(this,arguments),c=liefCardHTML(a,false);if(!c)return h;
  var m='<p class="hint">Die Artikel erscheinen im Kostenvoranschlag';return h.indexOf(m)>=0?h.replace(m,c+m):h+c};
function liefLog(a,t){logEvent(a,t);touch(a)}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="lf-"]');if(!b||b.disabled||!Auth.unlocked)return;
  var a=A();if(!a||a.kind!=='auftrag')return;var l=a.lieferung||(a.lieferung={}),act=b.dataset.act;
  if(act==='lf-art'){var v=b.dataset.v;if(l.art===v)return;l.art=v;l.at=Date.now();l.by=userName();liefLog(a,'Lieferung: '+LIEF_ART[v])}
  else if(act==='lf-done'){if(!l.art)return;l.erledigtAt=Date.now();l.erledigtBy=userName();liefLog(a,l.art==='versand'?'Ware versendet'+(l.sendung?' (Sendung '+l.sendung+')':''):'Ware vom Kunden abgeholt')}
  else if(act==='lf-undo'){l.erledigtAt=null;l.erledigtBy='';liefLog(a,'Lieferung wieder offen')}
  else return;
  stay()});
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.lf==null)return;var a=A();if(!a||a.kind!=='auftrag')return;
  var l=a.lieferung||(a.lieferung={}),k=t.dataset.lf;l[k]=k==='sendung'?t.value:(String(t.value).trim()===''?null:String(num(t.value)));touch(a);
  var inf=$('#lfInfo');if(inf)inf.textContent=liefInfoText(a);
  if(k==='kg'){var pi=document.querySelector('[data-lf="preis"]'),kg=liefKg(l);if(pi)pi.placeholder=kg==null?'nach Gewicht':chf(versandPreis(kg))}});
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.lf==null)return;var a=A();if(!a)return;try{if(a.rechnung&&a.rechnung.status!=='bezahlt')syncPositionen(a,false)}catch(err){}});

/* ---------- Übersicht je Auftrag: nur Karten der vorhandenen Bausteine ----------
   Bestellung: Lieferung und Zahlung; Service: Aufwand und Testgeräte (wie bisher); Notizen und Pendenzen überall. */
function zahlKarte136(a){if(a.art!=='bestellung')return '';var re=a.rechnung,t=re?totals(re):totals({positionen:quellZeilen(a),rabatt:0}),st=reStandText(a);
  var cls=st==='Bezahlt'?'ok':(st==='Überfällig'?'red':(st==='Verschickt'?'gold':''));
  return '<div class="card zahlcard"><h2><span>Zahlung</span><span class="pill '+cls+'">'+esc(st)+'</span></h2><div class="lfsum"><span>'+(re?'Rechnung':'Voraussichtlich')+'</span><b>CHF '+chf(re?reTotAnz(a,t).total:t.total)+'</b>'+(t.offen?'<span>Ohne Preis</span><b style="color:var(--warn)">'+t.offen+'</b>':'')+(re?reAbzugHTML(a,false):'')+'</div>'+
    '<div class="actions"><button class="btn" data-act="asec" data-v="rech">'+I.invoice+(re?'Zur Rechnung':'Rechnung vorbereiten')+'</button></div></div>'}
function uebBausteineHTML(a){try{return (a.art!=='verkauf'?liefCardHTML(a,true):'')+zahlKarte136(a)}catch(err){console.warn(err);return ''}}
/* Nächster Schritt einer Bestellung: nach dem Eintreffen Abholen oder Versand */
function liefSchritt(a){var l=liefOf(a);
  if(!l.art)return {t:'Die Ware ist im Lager. Holt der Kunde ab, oder geht sie mit der Post?',b:'<button class="btn" data-act="asec" data-v="bestell">'+I.box+'Lieferung festlegen</button>'};
  return {t:l.art==='versand'?'Die Ware ist bereit zum Versand.':'Die Ware ist bereit zur Abholung.',b:'<button class="btn primary" data-act="lf-done">'+I.check+(l.art==='versand'?'Versendet':'Vom Kunden abgeholt')+'</button><button class="btn ghost" data-act="asec" data-v="bestell">Lieferung ansehen</button>'}}
/* Auswahl aus «Neu erfassen» heisst wie der Weg: Serviceauftrag */
var sgWahlDialogV135=sgWahlDialog;
sgWahlDialog=function(a){var r=sgWahlDialogV135.apply(this,arguments);if(!a){var h=$('#scrim h2');if(h)h.textContent='Serviceauftrag'}return r};
/* ===== ab 1.37: Etappe 4 – eine Geräteliste pro Auftrag =====
   Der Reiter «Geräte» zeigt alles in einer Liste: Kundengeräte, neu Bestelltes oder Verkauftes und Material aus den Servicegängen.
   Datenformat: nur neue, freiwillige Felder. a.geraete[i].herkunft ('kunde'|'neu'), a.geraete[i].ks (Stand eines Kundengeräts),
   a.bestellung.rows[j].st (Stand je Artikel), .sn, .lagerplatz, .gid (gleiche Sache wie a.geraete mit dieser id).
   Ältere Versionen lesen die Daten weiter; der Reiter «Bestellung» entfällt, sein Inhalt steht unter «Geräte». */
var HERK={kunde:'Kundengerät',neu:'Neu verkauft',material:'Material'};
var KS_ST=[['angenommen','Angenommen'],['inreparatur','In Reparatur'],['bereit','Bereit'],['zurueck','Zurückgegeben']];
var KS_LAB={};KS_ST.forEach(function(x){KS_LAB[x[0]]=x[1]});
var BR_MAP={ausstehend:'offen',bestellt:'bestellt',geliefert:'eingetroffen'};
var ST_RANG={offen:0,bestellt:1,eingetroffen:2,bereit:3,uebergeben:4};
function gHerk(g){return g&&(g.herkunft==='kunde'||g.herkunft==='neu')?g.herkunft:(g&&g.st?'neu':'kunde')}
function gNorm(s){return String(s||'').toLowerCase().replace(/\(.*?\)/g,'').replace(/[^a-z0-9]/g,'')}
function gbRows(a){return ((a&&a.bestellung&&a.bestellung.rows)||[])}
function rowLinked(a,r){if(!r||!r.gid)return null;return vgList(a).filter(function(g){return g.id===r.gid})[0]||null}
function rowSt(a,r){var g=rowLinked(a,r);if(g&&g.st)return g.st;return r.st||BR_MAP[bestellStatus(a.bestellung)]||'offen'}
function rowVoll(r){return !!String((r&&r.text)||'').trim()}
/* Stand der ganzen Bestellung aus den Artikeln: der langsamste bestimmt ihn */
function bestStatusSync(a){var b=a&&a.bestellung;if(!b)return;var rows=gbRows(a).filter(rowVoll);if(!rows.length)return;
  var min=4;rows.forEach(function(r){var s=rowSt(a,r);min=Math.min(min,ST_RANG[s]==null?0:ST_RANG[s])});
  var v=min>=2?'geliefert':(min>=1?'bestellt':'ausstehend');
  if(bestellStatus(b)!==v){b.status=v;b.bestellt=v!=='ausstehend';b.geliefert=v==='geliefert';b.statusAt=Date.now();logEvent(a,'Bestellstatus: '+BESTELL_LABEL[v])}}
/* Material aus den Servicegängen (nur anzeigen; den Preis setzt das Büro im Aufwand) */
function gMaterial(a){var out=[];einsaetzeOf(a).forEach(function(e){(e.rows||[]).forEach(function(r,i){var t=r.bezeichnung||r.geraet||'';if(!String(t).trim())return;try{if(saRowLeer(r))return}catch(err){}
  out.push({e:e,i:i,text:t,menge:num(r.menge||'1')||1,artnr:r.artnr||'',sn:r.serie||'',inst:e.type==='IA'})})});return out}
/* Prüfliste fürs Büro: unklare Herkunft, dasselbe Gerät in Geräten und Bestellung */
function gPruef(a){var out=[],G=vgList(a),rows=gbRows(a);
  if(a.art==='bestellung')G.forEach(function(g,i){if(!g.herkunft&&!g.st&&!g.pruefOk&&String(g.name||'').trim())out.push({typ:'herk',gi:i,t:'«'+(g.name||'Gerät')+'»: Kundengerät oder neu verkauft?'})});
  G.forEach(function(g,i){if(gHerk(g)!=='neu'||g.pruefOk)return;if(rows.some(function(r){return r.gid===g.id}))return;var ri=-1,n=0;
    rows.forEach(function(r,j){if(!rowVoll(r)||(r.gid&&rowLinked(a,r))||r.pruefOk)return;if((g.katId&&r.katId===g.katId)||(gNorm(g.name)&&gNorm(g.name)===gNorm(r.text))){n++;if(ri<0)ri=j}});
    if(ri>=0)out.push({typ:'doppelt',gi:i,ri:ri,t:'«'+(g.name||'Gerät')+'» steht in den Geräten und in der Bestellung. Dasselbe Gerät?'})});
  return out}
function gPruefAlle(){var o=[];recs('auftrag').forEach(function(a){if(a.deleted||a.archiviert||a.status==='abgeschlossen')return;var p=gPruef(a);if(p.length)o.push({a:a,p:p})});return o}
ADM_NOTIF.push(function(){var L=gPruefAlle();if(!L.length)return [];var n=L.reduce(function(s,x){return s+x.p.length},0);
  return [{lvl:'info',t:'Geräteliste prüfen: '+n+(n===1?' Eintrag':' Einträge')+' in '+L.length+(L.length===1?' Auftrag':' Aufträgen'),act:'vg-open',d:{id:L[0].a.id},btn:'Prüfen'}]});

/* ---------- Reiter «Geräte»: eine Liste ---------- */
ASEC=ASEC.filter(function(x){return x[0]!=='bestell'});
ASEC_BE=ASEC_BE.filter(function(x){return x[0]!=='bestell'});
var renderAuftragV136=renderAuftrag;
renderAuftrag=function(){if(S.asec==='bestell')S.asec='vorb';return renderAuftragV136.apply(this,arguments)};
var asecInfoV136=asecInfo;
asecInfo=function(a,s){if(s==='vorb'){var n=vgList(a).length+gbRows(a).filter(function(r){return rowVoll(r)&&!rowLinked(a,r)}).length,p=gPruef(a).length;
    if(p)return '<i class="td red" title="Prüfen"></i>';var b=a.bestellung;if(b&&gbRows(a).some(rowVoll)&&a.status!=='abgeschlossen'){var bs=bestellStatus(b);return '<i class="td '+(bs==='geliefert'?'ok':(bs==='bestellt'?'gold':'red'))+'" title="'+BESTELL_LABEL[bs]+'"></i>'}
    return n?'<i class="tb">'+n+'</i>':''}
  return asecInfoV136.apply(this,arguments)};
function gSegHTML(list,cur,act,attr){return '<div class="seg vgst">'+list.map(function(x){return '<button type="button" data-act="'+act+'" '+attr+' data-v="'+x[0]+'" aria-pressed="'+(cur===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'}
function gHerkSchalter(i,h){return '<span class="gherk"><button type="button" class="linkbtn" data-act="g-herk" data-i="'+i+'" data-v="'+(h==='kunde'?'neu':'kunde')+'">'+(h==='kunde'?'Ist neu verkauft':'Ist ein Kundengerät')+'</button></span>'}
function kundeKarteHTML(a,g,i){var f=(a.anlagen||[]).filter(function(u){return u.id===g.foto})[0],fi=f?a.anlagen.indexOf(f):-1;
  return '<div class="card gcard kunde" id="g-'+esc(g.id||i)+'"><div class="vghd"><b>'+esc(g.name||'Gerät')+'</b><span class="gtag k">Kundengerät</span><button type="button" class="chip" data-act="g-del" data-i="'+i+'" aria-label="Entfernen">×</button></div>'+
    gSegHTML(KS_ST,g.ks||'','g-ks','data-i="'+i+'"')+
    '<div class="grid vggrid">'+(g.frei||!g.name?'<label class="fld wide"><span class="lab">Gerät / Modell</span><input data-gi="'+i+'" data-gf="name" value="'+esc(g.name||'')+'" autocomplete="off"></label>':'')+
      '<label class="fld"><span class="lab">Seriennummer</span><input data-gi="'+i+'" data-gf="sn" value="'+esc(g.sn||'')+'" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Lagerplatz</span><input data-gi="'+i+'" data-gf="lagerplatz" value="'+esc(g.lagerplatz||'')+'" placeholder="z. B. Werkstatt 2"></label>'+
      '<label class="fld wide"><span class="lab">Bemerkung</span><input data-gi="'+i+'" data-gf="bem" value="'+esc(g.bem||'')+'" autocomplete="off"></label></div>'+
    '<div class="actions"><button type="button" class="btn sm" data-act="g-foto" data-i="'+i+'">'+(isPC()?I.upload:I.camera)+(f?'Foto ersetzen':'Seriennummer-Foto')+'</button>'+(f?'<button type="button" class="btn sm" data-act="anlage-open" data-i="'+fi+'">Foto ansehen</button>':'')+gHerkSchalter(i,'kunde')+'</div></div>'}
function neuGKarteHTML(a,g,i,r,j){var art=vgArt(g),lz=lagerZahl(art),st=g.st||'offen';
  return '<div class="card gcard neu st-'+st+'" id="g-'+esc(g.id||i)+'"><div class="vghd"><b>'+esc(g.name||'Gerät')+'</b><span class="gtag">Neu</span><button type="button" class="chip" data-act="g-del" data-i="'+i+'" aria-label="Entfernen">×</button></div>'+
    gSegHTML(VG_ST,st,'vg-st','data-i="'+i+'"')+
    (r?'<p class="hint glink">Aus der Bestellung: '+esc(String(r.menge||'1').replace('.',DZ()))+' × '+(r.unbekannt||!String(r.preis||'').trim()?'Preis offen':'CHF '+chf(num(r.preis)))+' <button type="button" class="linkbtn inline" data-act="g-trennen" data-i="'+j+'">trennen</button></p>':'')+
    '<div class="grid vggrid">'+(g.frei||!g.name?'<label class="fld"><span class="lab">Gerät / Modell</span><input data-vg="'+i+'" data-f="name" value="'+esc(g.name||'')+'"></label>':'')+
      '<label class="fld"><span class="lab">Artikel-Nr.</span><input data-vg="'+i+'" data-f="artnr" value="'+esc(art)+'" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Seriennummer</span><input data-vg="'+i+'" data-f="sn" value="'+esc(g.sn||'')+'" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Lagerplatz</span><input data-vg="'+i+'" data-f="lagerplatz" value="'+esc(g.lagerplatz||'')+'" placeholder="z. B. Regal B3"></label>'+
      '<label class="fld"><span class="lab">Kommt am</span><input data-vg="'+i+'" data-f="kommtAm" type="date" value="'+esc(g.kommtAm||'')+'"></label>'+
      '<label class="fld"><span class="lab">Farbe</span><input data-vg="'+i+'" data-f="farbe" value="'+esc(g.farbe||'')+'"></label>'+
      '<label class="fld"><span class="lab">Eingetroffen am</span><input data-vg="'+i+'" data-f="eingetroffenAm" type="date" value="'+esc(g.eingetroffenAm||'')+'"></label>'+
      '<label class="fld wide"><span class="lab">Standort beim Kunden / Bemerkung</span><input data-vg="'+i+'" data-f="bem" value="'+esc(g.bem||'')+'"></label></div>'+
    '<label class="vkchk"><input type="checkbox" data-vg="'+i+'" data-f="garReg"'+(g.garReg?' checked':'')+'>Garantie registriert'+(g.garRegAm?' <span class="hint">('+esc(fmtDate(g.garRegAm))+')</span>':'')+'</label>'+
    (art?'<div class="vglager">'+(lz!=null?'An Lager (Art.-Nr. '+esc(art)+'): <b>'+lz+'</b>':'Kein Lagerbestand für Art.-Nr. '+esc(art))+
      (g.abLager?' · ab Lager genommen <button type="button" class="linkbtn inline" data-act="vg-lager" data-i="'+i+'" data-v="zurueck">Zurück ins Lager</button>':(lz>0&&!vgFertig(g)&&st!=='eingetroffen'?' <button type="button" class="btn sm" data-act="vg-lager" data-i="'+i+'" data-v="ab">Ab Lager nehmen</button>':''))+
      (isAdmin()?' <label class="vglz">Bestand <input type="number" min="0" step="1" inputmode="numeric" data-vglager="'+esc(art)+'" value="'+(lz==null?'':lz)+'" placeholder="–"></label>':'')+'</div>':'')+
    '<div class="actions">'+gHerkSchalter(i,'neu')+'</div></div>'}
function rowKarteHTML(a,r,j){var st=rowSt(a,r),p=r.unbekannt?'':String(r.preis==null?'':r.preis);
  return '<div class="card gcard neu st-'+st+'"><div class="vghd"><b>'+esc(r.text||'Artikel')+'</b><span class="gtag">Neu</span><button type="button" class="chip" data-act="b-del" data-i="'+j+'" aria-label="Entfernen">×</button></div>'+
    gSegHTML(VG_ST,st,'br-st','data-i="'+j+'"')+
    '<div class="grid vggrid">'+(r.katId?'':'<label class="fld wide"><span class="lab">Artikel</span><input data-bk="'+j+'" data-bf="text" value="'+esc(r.text||'')+'"></label>')+
      '<label class="fld"><span class="lab">Menge</span><input data-bk="'+j+'" data-bf="menge" inputmode="decimal" value="'+esc(r.menge||'')+'"></label>'+
      '<label class="fld"><span class="lab">Preis CHF</span><input data-bk="'+j+'" data-bf="preis" inputmode="decimal" value="'+esc(p)+'" placeholder="offen"'+(r.unbekannt?' disabled':'')+'></label>'+
      '<label class="fld"><span class="lab">Art.-Nr.</span><input data-bk="'+j+'" data-bf="artnr" value="'+esc(r.artnr||'')+'" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Seriennummer</span><input data-bk="'+j+'" data-bf="sn" value="'+esc(r.sn||'')+'" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Lagerplatz</span><input data-bk="'+j+'" data-bf="lagerplatz" value="'+esc(r.lagerplatz||'')+'" placeholder="z. B. Regal B3"></label>'+
      '<label class="fld"><span class="lab">MWST</span>'+mwSelHTML('data-bk="'+j+'" data-bf="mw"',r)+'</label></div>'+
    '<div class="actions"><button type="button" class="chip pchip" data-act="b-unk" data-i="'+j+'" aria-pressed="'+!!r.unbekannt+'">Preis offen</button></div></div>'}
function pruefKarteHTML(a,pr){
  return '<div class="card gpruef"><h2>Bitte prüfen <span class="cnt">'+pr.length+'</span></h2><p class="hint" style="margin:0 0 8px">Beim Zusammenlegen der Listen unklar geblieben.</p>'+pr.map(function(p){
    return '<div class="gprow"><span>'+esc(p.t)+'</span><span class="actions">'+(p.typ==='herk'?'<button type="button" class="btn sm" data-act="g-herk" data-i="'+p.gi+'" data-v="kunde">Kundengerät</button><button type="button" class="btn sm" data-act="g-herk" data-i="'+p.gi+'" data-v="neu">Neu verkauft</button>':
      '<button type="button" class="btn sm primary" data-act="gp-gleich" data-gi="'+p.gi+'" data-ri="'+p.ri+'">Ja, dasselbe</button><button type="button" class="btn sm" data-act="gp-versch" data-gi="'+p.gi+'">Nein, zwei</button>')+'</span></div>'}).join('')+'</div>'}
function gSumHTML(a){var c={};function inc(k){c[k]=(c[k]||0)+1}
  vgList(a).forEach(function(g){if(gHerk(g)==='kunde'){if(g.ks)inc('k:'+g.ks)}else inc(g.st||'offen')});gbRows(a).forEach(function(r){if(rowVoll(r)&&!rowLinked(a,r))inc(rowSt(a,r))});
  var h=VG_ST.filter(function(x){return c[x[0]]}).map(function(x){return '<span class="vgpill st-'+x[0]+'">'+x[1]+' <b>'+c[x[0]]+'</b></span>'}).join('')+KS_ST.filter(function(x){return c['k:'+x[0]]}).map(function(x){return '<span class="vgpill">'+x[1]+' <b>'+c['k:'+x[0]]+'</b></span>'}).join('');
  return h?'<div class="vgsum">'+h+'</div>':''}
vorbHTML=function(a){var G=vgList(a),rows=gbRows(a),mat=gMaterial(a),pr=gPruef(a),kunde=[],neu=[],linked={};
  rows.forEach(function(r,j){var g=rowLinked(a,r);if(g)linked[g.id]={r:r,j:j}});
  G.forEach(function(g,i){(gHerk(g)==='kunde'?kunde:neu).push(i)});
  var rowsFrei=[];rows.forEach(function(r,j){if(rowVoll(r)&&!rowLinked(a,r))rowsFrei.push(j)});
  var t=vgTermin(a),n=G.length+rowsFrei.length+mat.length;
  var h='<div class="card gkopf"><h2>Geräte <span class="cnt">'+n+'</span></h2><p class="hint" style="margin:0 0 10px">'+(braucht('bestell')?'Eine Liste für Kundengeräte, Bestelltes und Material.':'Eine Liste für Kundengeräte und Material.')+qh('Kundengeräte kommen zur Reparatur oder bleiben beim Kunden. «Neu» ist, was der Kunde kauft oder bestellt, mit Stand von «Zu bestellen» bis «Übergeben». Material aus den Servicegängen steht unten, den Preis setzt das Büro im Aufwand.')+'</p>'+
    (t?'<p style="margin:0 0 10px">Nächster Termin: <b>'+esc(t.lab)+'</b> · '+esc(t.art)+'</p>':'')+gSumHTML(a)+
    '<div class="actions" style="margin-top:10px"><button type="button" class="btn primary" data-act="g-neu">'+I.box+'Neu bestellen oder verkaufen</button><button type="button" class="btn" data-act="g-kat">'+I.table+'Kundengerät aus Katalog</button><button type="button" class="btn" data-act="g-frei">'+I.plus+'Kundengerät frei</button>'+
      '<button type="button" class="btn ghost" data-act="vg-liste"'+(G.length?'':' disabled')+'>'+I.pdf+'Lagerliste</button><button type="button" class="btn ghost" data-act="vg-etik"'+(G.length?'':' disabled')+'>'+I.pdf+'Etiketten</button></div></div>';
  if(pr.length)h+=pruefKarteHTML(a,pr);
  if(kunde.length||istService(a))h+='<h3 class="gsec">Kundengeräte <span class="cnt">'+kunde.length+'</span></h3>'+(kunde.length?kunde.map(function(i){return kundeKarteHTML(a,G[i],i)}).join(''):'<p class="hint gleer">Noch kein Kundengerät. Gerät des Kunden aus dem Katalog wählen oder frei erfassen.</p>');
  h+='<h3 class="gsec">Neu: bestellt oder verkauft <span class="cnt">'+(neu.length+rowsFrei.length)+'</span></h3>';
  if(rowsFrei.length||neu.length)h+=rowsFrei.map(function(j){return rowKarteHTML(a,rows[j],j)}).join('')+neu.map(function(i){var l=linked[G[i].id];return neuGKarteHTML(a,G[i],i,l&&l.r,l&&l.j)}).join('');
  else h+='<p class="hint gleer">Nichts bestellt. «Neu bestellen oder verkaufen» wählt Produkte aus dem Katalog.</p>';
  if(rows.some(rowVoll))h+='<div class="card"><h2>Bestellung</h2>'+(a.status!=='abgeschlossen'?'<div class="grp" style="margin:0 0 12px"><span class="lab">Alle Artikel auf einmal</span><div class="seg">'+['ausstehend','bestellt','geliefert'].map(function(v){return '<button type="button" data-act="b-status" data-v="'+v+'" aria-pressed="'+(bestellStatus(a.bestellung)===v)+'">'+BESTELL_LABEL[v]+'</button>'}).join('')+'</div></div>':'')+
    '<div class="tot" id="bestTot">'+bestTotHTML(a)+'</div>'+pauschaleHTML(a)+'</div>'+liefCardHTML(a,false);
  if(mat.length)h+='<h3 class="gsec">Material aus Servicegängen <span class="cnt">'+mat.length+'</span></h3><div class="card gmat"><p class="hint" style="margin:0 0 6px">Erfasst im Servicegang. Den Preis setzt das Büro im Aufwand.</p>'+mat.map(function(m){
    return '<button type="button" class="erow" data-act="open-e" data-id="'+m.e.id+'"><span class="n">'+String(m.menge).replace('.',DZ())+'</span><span class="t"><b>'+esc(m.text)+'</b><span>'+esc(egBez(m.e))+(m.inst?' · installiert':' · verbaut')+(m.artnr?' · Art.-Nr. '+esc(m.artnr):'')+(m.sn?' · SN '+esc(m.sn):'')+'</span></span></button>'}).join('')+'</div>';
  return h};
/* Produkte für den Kunden: Auswahl aus dem Katalog im Fenster */
function gNeuDialog(){var a=A();if(!a)return;
  openDialog('<h2>Neu bestellen oder verkaufen</h2><p class="hint" style="margin:0 0 8px">Antippen fügt das Produkt hinzu, nochmals antippen erhöht die Menge. Listenpreise inkl. MWST.</p>'+pickerHTML('bestell')+
    '<div class="frei"><span class="lab">Artikel, der nicht im Katalog ist</span><div class="fldrow"><input id="bFreiText" placeholder="Bezeichnung, z. B. Wandhalter"><button type="button" class="btn" data-act="b-frei">'+I.plus+'Hinzufügen</button></div><span class="fhint">Den Preis danach in der Liste eintragen.</span></div>'+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Fertig</button></div>',{wide:true})}
function gAuftrag(){return S.view==='einsatz'?auftragOf(E()):A()}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act;
  if(act==='g-neu'){gNeuDialog();return}
  if(act==='g-frei'||(act==='kat-pick'&&KP&&KP.target&&KP.target.kind==='geraet')){var ga=gAuftrag();if(ga){var GL=vgList(ga),gl=GL[GL.length-1];if(gl&&!gl.herkunft&&!gl.st){gl.herkunft='kunde';touch(ga)}}return}
  if(act==='pk-add'||act==='b-frei'){if(S.view==='auftrag'&&S.asec==='vorb'&&b.dataset.ctx!=='nf'){setTimeout(function(){var a=A();if(a){bestStatusSync(a);stay();pkRefresh('bestell')}},0)}return}
  if(act==='b-status'){var a0=A();if(!a0||!a0.bestellung)return;var v0=BR_MAP[a0.bestellung.status]||'offen';
    gbRows(a0).forEach(function(r){r.st=v0;var g=rowLinked(a0,r);if(g&&(ST_RANG[g.st]==null||ST_RANG[g.st]<ST_RANG[v0]))vgSetSt(a0,g,v0)});touch(a0);stay();return}
  if(act==='b-del'){setTimeout(function(){var a=A();if(a){bestStatusSync(a);touch(a)}},0);return}
  if(act==='vg-st'){setTimeout(function(){var a=A();if(!a)return;gbRows(a).forEach(function(r){var g=rowLinked(a,r);if(g)r.st=g.st});bestStatusSync(a);touch(a);stay()},0);return}
  var a=gAuftrag();if(!a||a.kind!=='auftrag')return;var G=vgList(a),rows=gbRows(a);
  if(act==='br-st'){var r=rows[+b.dataset.i];if(!r)return;var v=b.dataset.v;r.st=v;if(v==='eingetroffen'&&!r.eingetroffenAm)r.eingetroffenAm=todayISO();if(v==='uebergeben'&&!r.uebergebenAm)r.uebergebenAm=todayISO();
    logEvent(a,(r.text||'Artikel')+': '+VG_LAB[v]);bestStatusSync(a);touch(a);stay();return}
  if(act==='g-ks'){var g=G[+b.dataset.i];if(!g)return;var kv=b.dataset.v;g.ks=g.ks===kv?null:kv;if(kv)logEvent(a,(g.name||'Gerät')+': '+KS_LAB[kv]);touch(a);stay();return}
  if(act==='g-herk'){var g2=G[+b.dataset.i];if(!g2)return;var hv=b.dataset.v;g2.herkunft=hv;g2.pruefOk=true;
    if(hv==='neu'&&!g2.st){g2.st=g2.stAlt||'offen';delete g2.stAlt}if(hv==='kunde'&&g2.st){g2.stAlt=g2.st;delete g2.st}
    logEvent(a,(g2.name||'Gerät')+': '+HERK[hv]);touch(a,{now:true});syncGeraete(a);stay();return}
  if(act==='gp-gleich'){var g3=G[+b.dataset.gi],r3=rows[+b.dataset.ri];if(!g3||!r3)return;r3.gid=g3.id;if(!g3.st)g3.st=r3.st||'offen';r3.st=g3.st;
    if(r3.sn&&!g3.sn)g3.sn=r3.sn;if(r3.lagerplatz&&!g3.lagerplatz)g3.lagerplatz=r3.lagerplatz;
    logEvent(a,'Geräteliste: «'+(g3.name||'Gerät')+'» aus Geräten und Bestellung zusammengelegt');bestStatusSync(a);touch(a,{now:true});stay();return}
  if(act==='gp-versch'){var g4=G[+b.dataset.gi];if(!g4)return;g4.pruefOk=true;touch(a);stay();return}
  if(act==='g-trennen'){var r5=rows[+b.dataset.i];if(!r5)return;var g5=rowLinked(a,r5);r5.st=rowSt(a,r5);delete r5.gid;if(g5)g5.pruefOk=true;logEvent(a,'Geräteliste: «'+(r5.text||'Artikel')+'» wieder getrennt');touch(a);stay();return}
});
/* Servicegang: das Gerät kommt aus den Kundengeräten des Auftrags */
var syncGeraeteV136=syncGeraete;
syncGeraete=function(a){if(!a)return;var g=a.geraete||[],k=g.filter(function(x){return gHerk(x)==='kunde'});
  if(k.length&&k.length<g.length){var alle=a.geraete;a.geraete=k;try{return syncGeraeteV136.apply(this,arguments)}finally{a.geraete=alle}}
  return syncGeraeteV136.apply(this,arguments)};
/* Übersicht: Geräte nur anzeigen und verlinken; bearbeitet wird im Reiter «Geräte». Im Servicegang bleibt die Karte zum Erfassen. */
var geraeteCardHTMLV136=geraeteCardHTML;
geraeteCardHTML=function(a){if(S.view==='einsatz'||!a)return geraeteCardHTMLV136.apply(this,arguments);
  var G=vgList(a),rows=gbRows(a),L=[];G.forEach(function(g){L.push({t:g.name||'Gerät',h:gHerk(g),s:gHerk(g)==='kunde'?(KS_LAB[g.ks]||''):VG_LAB[g.st||'offen'],sn:g.sn})});
  rows.forEach(function(r){if(rowVoll(r)&&!rowLinked(a,r))L.push({t:(num(r.menge||'1')>1?String(r.menge).replace('.',DZ())+' × ':'')+r.text,h:'neu',s:VG_LAB[rowSt(a,r)],sn:r.sn})});
  var mat=gMaterial(a).length,pr=gPruef(a).length;
  return '<div class="card gueb"><h2><span>Geräte <span class="cnt">'+L.length+'</span></span></h2>'+
    (L.length?'<div class="gulist">'+L.slice(0,6).map(function(x){return '<div class="gurow"><span class="t"><b>'+esc(x.t)+'</b><span>'+esc(HERK[x.h]+(x.sn?' · SN '+x.sn:''))+'</span></span>'+(x.s?'<span class="pill'+(x.s==='Übergeben'||x.s==='Zurückgegeben'?' ok':'')+'">'+esc(x.s)+'</span>':'')+'</div>'}).join('')+(L.length>6?'<p class="hint">… und '+(L.length-6)+' weitere</p>':'')+'</div>':'<p class="hint" style="margin:0 0 8px">Noch keine Geräte.</p>')+
    (mat?'<p class="hint" style="margin:6px 0 0">Dazu '+mat+' × Material aus Servicegängen.</p>':'')+(pr?'<p class="hint" style="margin:6px 0 0;color:var(--warn)">'+pr+(pr===1?' Eintrag':' Einträge')+' bitte prüfen.</p>':'')+
    '<div class="actions"><button type="button" class="btn" data-act="asec" data-v="vorb">'+I.box+(L.length?'Geräte öffnen':'Geräte erfassen')+'</button></div></div>'};
/* Neue Artikel beginnen bei «Zu bestellen»; bestehende behalten ihren Stand */
var G_ADD=null;
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="pk-add"],[data-act="b-frei"]');G_ADD=null;if(!b||b.disabled||!Auth.unlocked||b.dataset.ctx==='nf'||S.view!=='auftrag')return;
  var a=A();if(!a||a.kind!=='auftrag'||(a.bestellung&&a.bestellung.laden))return;gbRows(a).forEach(function(r){if(rowVoll(r)&&!r.st)r.st=rowSt(a,r)});
  var ki=-1;if(b.dataset.act==='pk-add'){var it=pkItemById(b.dataset.id);if(it)gbRows(a).forEach(function(r,j){if(r.katId===it.id)ki=j})}G_ADD={id:a.id,ki:ki}},true);
document.addEventListener('click',function(ev){if(!G_ADD)return;var x=G_ADD;G_ADD=null;var a=rec(x.id);if(!a)return;var ch=false;
  gbRows(a).forEach(function(r,j){if(rowVoll(r)&&(!r.st||j===x.ki)){if(r.st!=='offen'){r.st='offen';ch=true}var g=rowLinked(a,r);if(g&&j===x.ki&&g.st!=='offen'){}}});
  if(ch){bestStatusSync(a);touch(a);if(S.asec==='vorb')setTimeout(function(){stay()},0)}});
/* ===== ab 1.38: Etappe 5 – Pakete und Rücksendungen =====
   Jede Sendung ist ein eigener Eintrag (kind 'paket'). Auftrag, Lieferung und Reklamation zeigen nur den Stand und verlinken.
   Erfasst und entschieden wird im Bereich Pakete (Aufträge › Pakete) oder im Fenster «Paket».
   Ältere Versionen stellen Pakete zurück, statt sie zu verwerfen (unbekannte Datenart). */
KINDS.paket=1;
var PAK_ART=[['kunde','Versand an Kunde','raus','Reparatur zurück, Bestellung liefern'],['rein','Rücksendung vom Kunden','rein','Gerät zur Reparatur, Rückgabe'],
  ['hersteller','Einsendung an Hersteller','raus','Reparatur beim Hersteller, Garantie'],['lieferant','Retoure an Lieferant','raus','DOA, falsche Lieferung']];
var PAK_ST=[['vorbereitet','Vorbereitet'],['unterwegs','Unterwegs'],['angekommen','Angekommen'],['erledigt','Erledigt']];
var PAK_ALAB={},PAK_SLAB={},PAK_KURZ={kunde:'Versand an Kunde',rein:'Rücksendung',hersteller:'Einsendung Hersteller',lieferant:'Retoure Lieferant'};
PAK_ART.forEach(function(x){PAK_ALAB[x[0]]=x[1]});PAK_ST.forEach(function(x){PAK_SLAB[x[0]]=x[1]});
function pakete(){return recs('paket')}
function paketeOf(a){return a?pakete().filter(function(p){return p.auftragId===a.id}).sort(function(x,y){return (x.createdAt||0)-(y.createdAt||0)}):[]}
function pakOffen(p){return p.stand!=='erledigt'}
function pakKg(p){var v=num(p.kg);return v>0?v:null}
function pakPreis(p){if(p.preis!=null&&String(p.preis).trim()!=='')return num(p.preis);var kg=pakKg(p);return kg==null?null:versandPreis(kg)}
function pakVerr(p){return p.verrechnen==null?(p.art==='kunde'||p.art==='hersteller'):!!p.verrechnen}
function pakCls(p){return p.stand==='erledigt'?'ok':(p.stand==='unterwegs'?'gold':(p.stand==='angekommen'?'ok':''))}
function pakTitel(p){return PAK_KURZ[p.art]||'Paket'}
function pakLog(p,t){p.log=(p.log||[]).concat([{at:Date.now(),t:t,g:userName()}])}
/* Neues Paket; mit fester id, wenn es zu einer Lieferung gehört (gleiche id auf allen Geräten, keine Doppel) */
function pakNeu(d,fid){var now=Date.now(),r={id:fid||newId(),kind:'paket',createdAt:now,updatedAt:now,dataChangedAt:now,stand:'vorbereitet',datum:'',kg:null,preis:null,sendung:'',notiz:'',log:[]};
  if(Auth.user){r.createdBy=Auth.user.id;r.createdByName=Auth.user.name;try{r.createdByKz=meKz()}catch(e){}}
  for(var k in d)r[k]=d[k];pakLog(r,'Erfasst: '+PAK_ALAB[r.art]);Store.cases.set(r.id,r);Local.put(r);Peer.push(r.id);
  var a=r.auftragId&&!d.still?rec(r.auftragId):null;delete r.still;if(a){logEvent(a,'Paket erfasst: '+PAK_ALAB[r.art]);touch(a)}return r}
/* Rechnung: Versandkosten der Pakete, nur bei Rechnung und wenn dem Kunden verrechnet */
function pakZeilen(a){if(!a||abrOf(a).art!=='rechnung')return [];var out=[];paketeOf(a).forEach(function(p){if(!pakVerr(p))return;var pr=pakPreis(p),kg=pakKg(p);
  out.push({key:'p:'+p.id,grp:'',text:'Versand: '+PAK_ALAB[p.art]+(kg?' ('+String(kg).replace('.',DZ())+' kg)':''),det:'',menge:1,einheit:'Pauschal',preis:pr==null?0:pr,unbekannt:pr==null,mw:'leist'})});return out}
var quellZeilenBasisV137=quellZeilenBasis;
quellZeilenBasis=function(a){var z=quellZeilenBasisV137.apply(this,arguments);try{z=z.concat(pakZeilen(a))}catch(err){console.warn(err)}return z};
var syncPositionenV137=syncPositionen;
syncPositionen=function(a,report){var r=syncPositionenV137.apply(this,arguments);
  try{var re=a&&a.rechnung;if(re&&re.positionen.some(function(p){return /^p:/.test(p.key||'')})){var keys={};quellZeilen(a).forEach(function(z){keys[z.key]=1});re.positionen=re.positionen.filter(function(p){return !/^p:/.test(p.key||'')||keys[p.key]})}}catch(err){console.warn(err)}
  return r};
/* Lieferung «Per Post»: das Paket führt Gewicht, Kosten und Sendungsnummer */
function liefPaketId(a){return 'pk-'+a.id+'-lief'}
function liefPaket(a){var l=liefOf(a);var p=l.paketId?rec(l.paketId):null;return p&&p.kind==='paket'?p:null}
function liefPaketSicher(a){var l=a.lieferung||(a.lieferung={});var p=liefPaket(a);if(p)return p;var ex=rec(liefPaketId(a));
  p=ex&&ex.kind==='paket'?ex:pakNeu({art:'kunde',auftragId:a.id,kundeId:a.kundeId,quelle:'lieferung',kg:l.kg!=null?l.kg:null,preis:l.preis!=null?l.preis:null,sendung:l.sendung||'',geraet:gbRows(a).filter(rowVoll).map(function(r){return r.text}).join(', ')},liefPaketId(a));
  l.paketId=p.id;touch(a);return p}
var liefZeileV137=liefZeile;
liefZeile=function(a){if(liefPaket(a))return null;return liefZeileV137.apply(this,arguments)};
var liefPreisV137=liefPreis;
liefPreis=function(a){var p=liefPaket(a);if(p)return pakPreis(p);return liefPreisV137.apply(this,arguments)};
var liefCardHTMLV137=liefCardHTML;
liefCardHTML=function(a,kurz){var l=liefOf(a);if(l.art!=='versand'||kurz)return liefCardHTMLV137.apply(this,arguments);
  var p=liefPaket(a),h=liefCardHTMLV137.apply(this,arguments);
  if(!p){if(!l.erledigtAt&&a.status!=='abgeschlossen'){try{p=liefPaketSicher(a)}catch(err){console.warn(err)}}}
  if(!p)return h;
  /* Gewicht, Kosten und Sendungsnummer stehen im Paket: hier nur Stand und Link */
  h=h.replace(/<div class="grid lfgrid">[\s\S]*?<\/div><p class="hint" id="lfInfo"[^>]*>[\s\S]*?<\/p>/,'');
  var pr=pakPreis(p),abr=abrOf(a).art;
  var s='<div class="pakzeile"><span><b>Paket: '+esc(PAK_SLAB[p.stand]||'')+'</b> · '+(pakKg(p)?esc(String(pakKg(p)).replace('.',DZ()))+' kg · ':'Gewicht fehlt · ')+(abr!=='rechnung'?'keine Versandkosten ('+esc(ABR_ART[abr])+')':(pr==null?'Kosten offen':'CHF '+chf(pr)))+(p.sendung?' · Sendung '+esc(p.sendung):'')+'</span><button type="button" class="btn sm" data-act="pak-open" data-id="'+esc(p.id)+'">'+I.box+'Paket öffnen</button></div>';
  var si=h.indexOf('aria-label="Lieferung">'),se=si>=0?h.indexOf('</div>',si):-1;
  if(se>=0){se+=6;return h.slice(0,se)+s+h.slice(se)}return h.replace(/<\/div>$/,s+'</div>')};
/* Versendet / Rückgängig / Abholen: Paket mitführen */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="lf-"]');if(!b||b.disabled||!Auth.unlocked)return;
  setTimeout(function(){var a=A();if(!a||a.kind!=='auftrag')return;var l=liefOf(a),p=liefPaket(a),act=b.dataset.act;
    if(act==='lf-art'){if(l.art==='versand'&&!p&&!l.erledigtAt){liefPaketSicher(a);stay()}
      else if(l.art==='abholen'&&p){if(p.stand==='vorbereitet'){delRec(p);delete l.paketId;touch(a);logEvent(a,'Paket entfernt: Kunde holt ab');stay()}else toast('Das Paket ist schon unterwegs. Unter Pakete prüfen.')}}
    else if(act==='lf-done'&&p){p.stand='unterwegs';if(!p.datum)p.datum=todayISO();pakLog(p,'Unterwegs (Lieferung versendet)');touch(p,{now:true});stay()}
    else if(act==='lf-undo'&&p){p.stand='vorbereitet';pakLog(p,'Wieder vorbereitet');touch(p,{now:true});stay()}},0)});

/* ---------- Fenster «Paket»: erfassen und ändern ---------- */
var PAK_ID=null,PAK_NEU=false;
function pakAuftragOpts(p){var L=recs('auftrag').filter(function(a){return !a.deleted&&!a.archiviert&&(a.status!=='abgeschlossen'||a.id===p.auftragId)}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)}).slice(0,60);
  if(p.auftragId&&!L.some(function(a){return a.id===p.auftragId})){var x=rec(p.auftragId);if(x)L.unshift(x)}
  return '<option value="">Ohne Auftrag</option>'+L.map(function(a){var k=kundeOf(a);return '<option value="'+esc(a.id)+'"'+(a.id===p.auftragId?' selected':'')+'>'+esc((a.nr||'Ohne Nr.')+' · '+(k?kShort(k):'ohne Kunde')+' · '+(ART[auftragArt(a)]||''))+'</option>'}).join('')}
function pakGeraetOpts(p){var a=p.auftragId?rec(p.auftragId):null;if(!a)return '';var L=[];vgList(a).forEach(function(g){if(g.name)L.push({t:g.name,sn:g.sn||''})});gbRows(a).forEach(function(r){if(rowVoll(r)&&!rowLinked(a,r))L.push({t:r.text,sn:r.sn||''})});
  if(!L.length)return '';return '<div class="pakgl">'+L.slice(0,8).map(function(x){return '<button type="button" class="chip" data-act="pak-g" data-t="'+esc(x.t)+'" data-sn="'+esc(x.sn)+'">'+esc(x.t)+'</button>'}).join('')+'</div>'}
function pakInnerHTML(p){var a=p.auftragId?rec(p.auftragId):null,abr=a?abrOf(a).art:'rechnung',kg=pakKg(p),auto=kg==null?null:versandPreis(kg),t=versandTiers().slice().sort(function(x,y){return x.kg-y.kg}),v=rec(p.vorgangId);
  return '<h2>'+(PAK_NEU?'Neues Paket':'Paket')+'</h2>'+
    '<div class="grp" style="margin:0"><span class="lab">Art</span><div class="seg pakart">'+PAK_ART.map(function(x){return '<button type="button" data-act="pak-art" data-v="'+x[0]+'" aria-pressed="'+(p.art===x[0])+'">'+x[1]+'</button>'}).join('')+'</div><span class="fhint">'+esc((PAK_ART.filter(function(x){return x[0]===p.art})[0]||[])[3]||'')+'</span></div>'+
    '<div class="grp"><span class="lab">Stand</span><div class="seg">'+PAK_ST.map(function(x){return '<button type="button" data-act="pak-st" data-v="'+x[0]+'" aria-pressed="'+(p.stand===x[0])+'">'+x[1]+'</button>'}).join('')+'</div></div>'+
    '<label class="fld"><span class="lab">Auftrag</span><select data-pak="auftragId">'+pakAuftragOpts(p)+'</select></label>'+
    (v?'<p class="hint" style="margin:0 0 10px">Zur Reklamation: '+esc(String(v.text||'').replace(/\s+/g,' ').slice(0,80))+'</p>':'')+
    '<div class="grid"><label class="fld wide"><span class="lab">Gerät oder Inhalt</span><input data-pak="geraet" value="'+esc(p.geraet||'')+'" autocomplete="off" placeholder="z. B. Modell XY">'+pakGeraetOpts(p)+'</label>'+
      '<label class="fld"><span class="lab">Seriennummer</span><input data-pak="sn" value="'+esc(p.sn||'')+'" autocomplete="off"></label>'+
      '<label class="fld"><span class="lab">Datum</span><input data-pak="datum" type="date" value="'+esc(p.datum||'')+'"></label>'+
      '<label class="fld"><span class="lab">Gewicht (kg)</span><input data-pak="kg" type="number" step="0.1" min="0" inputmode="decimal" value="'+esc(p.kg==null?'':String(p.kg))+'"></label>'+
      '<label class="fld"><span class="lab">Versandkosten CHF</span><input data-pak="preis" inputmode="decimal" value="'+esc(p.preis==null?'':String(p.preis))+'" placeholder="'+(auto==null?'nach Gewicht':esc(chf(auto)))+'"></label>'+
      '<label class="fld wide"><span class="lab">Sendungsnummer (freiwillig)</span><input data-pak="sendung" value="'+esc(p.sendung||'')+'" autocomplete="off" placeholder="Schweizerische Post"></label></div>'+
    '<label class="chkrow"><input type="checkbox" data-pakc="verrechnen"'+(pakVerr(p)?' checked':'')+'><span>Versandkosten dem Kunden verrechnen</span></label>'+
    '<p class="hint" id="pakInfo" style="margin:2px 0 8px">'+esc(!a?'Ohne Auftrag kommen die Kosten auf keine Rechnung.':(abr!=='rechnung'?'Bei '+ABR_ART[abr]+' kommen keine Versandkosten auf die Rechnung.':'Bei Rechnung kommen die Kosten von selbst auf die Rechnung.')+' Stufen: '+t.map(function(x){return 'bis '+x.kg+' kg CHF '+x.chf}).join(' · ')+'.')+'</p>'+
    '<label class="fld"><span class="lab">Notiz</span><textarea data-pak="notiz" rows="2">'+esc(p.notiz||'')+'</textarea></label>'+
    ((p.log||[]).length?'<details class="paklog"><summary>Verlauf ('+p.log.length+')</summary>'+p.log.slice().reverse().map(function(l){return '<div><span>'+esc(fmtStamp(l.at))+'</span> '+esc(l.t)+(l.g?' · '+esc(l.g):'')+'</div>'}).join('')+'</details>':'')+
    '<div class="foot">'+(PAK_NEU?'<button class="btn" data-act="pak-weg">Verwerfen</button>':(isAdmin()?'<button class="btn danger" data-act="pak-del">Löschen</button>':''))+(a?'<button class="btn" data-act="pak-auftrag">Auftrag öffnen</button>':'')+'<button class="btn primary" data-act="pak-fertig">Fertig</button></div>'}
function pakDialog(id,neu){var p=rec(id);if(!p)return;PAK_ID=p.id;PAK_NEU=!!neu;openDialog('<div id="pakDlg">'+pakInnerHTML(p)+'</div>',{wide:true})}
function pakNeu2(o){o=o||{};var a=o.auftragId?rec(o.auftragId):null;var p=pakNeu({art:o.art||'kunde',auftragId:a?a.id:'',kundeId:a?a.kundeId:(o.kundeId||''),vorgangId:o.vorgangId||'',geraet:o.geraet||'',sn:o.sn||'',still:true});pakDialog(p.id,true);return p}
function pakNeuZeichnen(){var p=rec(PAK_ID),d=$('#pakDlg');if(p&&d)d.innerHTML=pakInnerHTML(p)}
function pakFertig(){var p=rec(PAK_ID);if(p&&PAK_NEU){var an=p.auftragId?rec(p.auftragId):null;if(an){logEvent(an,'Paket erfasst: '+PAK_ALAB[p.art]);touch(an)}}PAK_ID=null;PAK_NEU=false;closeDialog();try{if(p&&p.auftragId){var a=rec(p.auftragId);if(a&&a.rechnung&&a.rechnung.status!=='bezahlt')syncPositionen(a,false)}}catch(err){}try{stay()}catch(err){}}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="pak-"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act;
  if(act==='pak-open'){pakDialog(b.dataset.id,false);return}
  if(act==='pak-neu'){var ctx=S.view==='auftrag'?A():(S.view==='einsatz'?auftragOf(E()):null),vg=S.view==='vorgang'?rec(S.id):null;
    pakNeu2({art:b.dataset.art||(vg?'lieferant':(ctx&&ctx.art==='werkstatt'?'kunde':'kunde')),auftragId:b.dataset.aid||(ctx&&ctx.kind==='auftrag'?ctx.id:(vg&&vg.bezugId&&rec(vg.bezugId)&&rec(vg.bezugId).kind==='auftrag'?vg.bezugId:'')),vorgangId:vg?vg.id:'',kundeId:vg?vg.kundeId:''});return}
  var p=rec(PAK_ID);if(!p)return;
  if(act==='pak-art'){p.art=b.dataset.v;p.verrechnen=null;pakLog(p,'Art: '+PAK_ALAB[p.art]);touch(p);pakNeuZeichnen();return}
  if(act==='pak-st'){var v=b.dataset.v;if(p.stand===v)return;p.stand=v;if(v==='unterwegs'&&!p.datum)p.datum=todayISO();pakLog(p,'Stand: '+PAK_SLAB[v]);touch(p,{now:true});
    var a=p.auftragId?rec(p.auftragId):null;if(a){logEvent(a,pakTitel(p)+': '+PAK_SLAB[v]);touch(a)}pakNeuZeichnen();return}
  if(act==='pak-g'){p.geraet=b.dataset.t||'';if(b.dataset.sn)p.sn=b.dataset.sn;touch(p);pakNeuZeichnen();return}
  if(act==='pak-fertig'){pakFertig();return}
  if(act==='pak-weg'){var a2=p.auftragId?rec(p.auftragId):null;if(a2&&liefOf(a2).paketId===p.id){delete a2.lieferung.paketId;touch(a2)}delRec(p);PAK_ID=null;PAK_NEU=false;closeDialog();try{stay()}catch(err){}return}
  if(act==='pak-del'){if(!isAdmin())return;confirmDialog('Paket löschen?','Der Eintrag verschwindet aus Pakete und Auftrag.','Löschen',function(){var a3=p.auftragId?rec(p.auftragId):null;if(a3&&liefOf(a3).paketId===p.id){delete a3.lieferung.paketId;touch(a3)}delRec(p);PAK_ID=null;try{stay()}catch(err){}},true);return}
  if(act==='pak-auftrag'){var a4=rec(p.auftragId);PAK_ID=null;closeDialog();if(a4)go('auftrag',{id:a4.id});return}});
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.pak==null)return;var p=rec(PAK_ID);if(!p)return;var k=t.dataset.pak;
  if(k==='kg'||k==='preis')p[k]=String(t.value).trim()===''?null:String(num(t.value));else p[k]=t.value;
  if(k==='auftragId'){var a=rec(t.value);p.kundeId=a?a.kundeId:p.kundeId;touch(p);pakNeuZeichnen();return}
  touch(p);if(k==='kg'){var pi=document.querySelector('[data-pak="preis"]'),kg=pakKg(p);if(pi)pi.placeholder=kg==null?'nach Gewicht':chf(versandPreis(kg))}});
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.pakc==null)return;var p=rec(PAK_ID);if(!p)return;p.verrechnen=!!t.checked;pakLog(p,t.checked?'Wird verrechnet':'Wird nicht verrechnet');touch(p)});

/* ---------- Bereich Pakete: Aufträge › Pakete ---------- */
var PAK_F={stand:'offen',art:'alle'};
var alleTabsHTMLV137=alleTabsHTML;
alleTabsHTML=function(){var h=alleTabsHTMLV137.apply(this,arguments),n=pakete().filter(pakOffen).length;
  h=h.replace(/aria-pressed="(true|false)">Aufträge</,'aria-pressed="'+(S.aview!=='eu'&&S.aview!=='pend'&&S.aview!=='pak')+'">Aufträge<');
  return h.replace(/<\/div>$/,'<button data-act="aview" data-v="pak" aria-pressed="'+(S.aview==='pak')+'">Pakete'+(n?' ('+n+')':'')+'</button></div>')};
function pakRow(p){var a=p.auftragId?rec(p.auftragId):null,k=a?kundeOf(a):(p.kundeId?rec(p.kundeId):null);
  return '<button class="orow pakrow" data-act="pak-open" data-id="'+esc(p.id)+'"><span class="t"><b>'+esc(PAK_ALAB[p.art]||'Paket')+(k?' · '+esc(kShort(k)):'')+'</b><span>'+esc([a&&a.nr?a.nr:'',p.geraet||'',p.sn?'SN '+p.sn:'',p.sendung?'Sendung '+p.sendung:'',p.datum?fmtDate(p.datum):''].filter(Boolean).join(' · ')||'Noch ohne Angaben')+'</span></span><span class="pill '+pakCls(p)+'">'+esc(PAK_SLAB[p.stand]||'')+'</span></button>'}
function paketListHTML(){var f=PAK_F,L=pakete().filter(function(p){if(f.stand==='offen'&&!pakOffen(p))return false;if(f.stand==='erledigt'&&pakOffen(p))return false;if(f.art!=='alle'&&p.art!==f.art)return false;return true}).sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)});
  function seg(name,opts){return '<div class="seg filters" style="margin-bottom:10px">'+opts.map(function(o){return '<button data-act="pak-f" data-f="'+name+'" data-v="'+o[0]+'" aria-pressed="'+(f[name]===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'}
  return alleTabsHTML()+'<p class="hint" style="margin:0 0 12px">Jede Sendung mit der Schweizerischen Post: an Kunden, vom Kunden, an Hersteller und an Lieferanten.'+qh('Auftrag, Lieferung und Reklamation zeigen nur den Stand und verlinken hierher. Bei Rechnung kommen die Versandkosten von selbst auf die Rechnung, bei Garantie und Kulanz nicht.')+'</p>'+
    seg('stand',[['offen','Offen'],['erledigt','Erledigt'],['alle','Alle']])+seg('art',[['alle','Alle Arten']].concat(PAK_ART.map(function(x){return [x[0],PAK_KURZ[x[0]]]})))+
    '<div class="listhead"><span class="hint">'+L.length+(L.length===1?' Paket':' Pakete')+'</span><button class="btn sm" data-act="pak-neu">'+I.plus+'Neues Paket</button></div>'+
    (L.length?'<div class="paklist">'+L.map(pakRow).join('')+'</div>':'<div class="empty"><h2>Keine Pakete</h2><div>'+(f.stand==='offen'?'Es ist nichts unterwegs.':'Für diese Auswahl gibt es nichts.')+'</div></div>')}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="pak-f"]');if(!b||!Auth.unlocked)return;PAK_F[b.dataset.f]=b.dataset.v;renderHomeBody()});
var alleHTMLV137=alleHTML;
alleHTML=function(){if(S.aview==='pak')return paketListHTML();return alleHTMLV137.apply(this,arguments)};

