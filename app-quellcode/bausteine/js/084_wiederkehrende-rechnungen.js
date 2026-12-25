/* ⟪Baustein vertragre225⟫ */
/* ===== 2.25: Wiederkehrende Rechnungen aus Wartungsverträgen =====
   Wunsch 21.12. («beides»): Verträge sollen ihre Rechnungen selbst vorbereiten.
   Ein Vertrag bekommt optional einen Betrag, ein Rechnungsintervall und das Datum der nächsten Rechnung.
   Ist die Rechnung fällig, erscheint sie unter Wartungsverträge und Rechnungen. «Erstellen» legt einen
   abgeschlossenen Auftrag (Art Bestellung, ohne Lieferant) mit einer Zeile an; die Rechnung läuft danach
   wie jede andere: PDF, Versand, Zahlung, Mahnung. Verrechnet wird im Voraus für den nächsten Zeitraum. */
(function(){try{var st=document.createElement('style');st.textContent='.vrinfo{display:block;color:var(--ink-2);font-size:12.5px;margin-top:2px}.vrcard .kvrow.due{border-left:3px solid var(--gold,#c90)}';document.head.appendChild(st)}catch(e){}})();
var VR_INT=[[1,'monatlich'],[3,'alle 3 Monate'],[6,'alle 6 Monate'],[12,'jährlich']],VR_NEU=null,VR_NEU_T=0;
function vrIntText(n){var x=VR_INT.filter(function(o){return o[0]===+n})[0];return x?x[1]:'alle '+n+' Monate'}
function vrAn(v){return !!(v&&v.re&&+v.re.betrag>0&&/^\d{4}-\d{2}-\d{2}$/.test(v.re.naechste||''))}
function vrFaellig(v,heute){return !!(v&&!v.deleted&&v.aktiv!==false&&vrAn(v)&&v.re.naechste<=(heute||todayISO()))}
function vrListe(){var h=todayISO();return recs('vertrag').filter(function(v){return vrFaellig(v,h)}).sort(function(x,y){return String(x.re.naechste).localeCompare(String(y.re.naechste))})}
function vrBis(von,m,tag){var n=vertragPlus(von,m||12,tag),d=new Date(n+'T12:00:00');d.setDate(d.getDate()-1);return isoOf(d.getTime())}
function vrBetrag(v){return 'CHF '+chf(+v.re.betrag||0)+' · '+(v.re.mw==='exkl'?'exkl. MWST':'inkl. MWST')}
function vrInfo(v){if(!vrAn(v))return 'Keine Rechnung aus diesem Vertrag';
  return 'Rechnung · '+vrBetrag(v)+' · '+vrIntText(v.re.intervall||12)+' · nächste Rechnung '+fmtDate(v.re.naechste)}
/* Eine Rechnung für den nächsten offenen Zeitraum */
function vrErstellen(v){var k=rec(v&&v.kundeId);if(!k||k.deleted||!vrAn(v))return null;
  var von=v.re.naechste,bis=vrBis(von,v.re.intervall||12,v.re.tag),txt=(v.bezeichnung||'Wartungsvertrag')+' · '+fmtDate(von)+' – '+fmtDate(bis);
  var a=newRec('auftrag',{id:vrFesteId(v,von),nr:naechsteNr(),nrAt:Date.now(),kundeId:v.kundeId,art:'bestellung',status:'offen',docs:[],titel:'Wartungsvertrag: '+(v.bezeichnung||''),vertragId:v.id,vertragZeit:{von:von,bis:bis}});
  var rate=0;try{rate=+mwRate()||0}catch(e){}var pr=v.re.mw==='exkl'?r2((+v.re.betrag||0)*(1+rate/100)):r2(+v.re.betrag||0);
  a.bestellung={rows:[{text:txt,menge:'1',artnr:'',preis:String(pr),unbekannt:false,mw:'leist'}],status:'geliefert'};
  try{logEvent(a,'Rechnung aus dem Wartungsvertrag «'+(v.bezeichnung||'')+'» erstellt')}catch(e){}
  try{closeAuftrag(a)}catch(e){console.warn(e);a.status='abgeschlossen';a.closedAt=Date.now()}
  var re=ensureRechnung(a);re.datum=todayISO();re.vertrag=1;touch(a,{now:true});
  v.re.log=(v.re.log||[]).concat([{at:Date.now(),auftragId:a.id,nr:re.nr||a.nr,von:von,bis:bis,betrag:r2(+v.re.betrag||0)}]).slice(-120);
  if(!v.re.tag&&+von.slice(8)>28)v.re.tag=+von.slice(8);v.re.naechste=vertragPlus(von,v.re.intervall||12,v.re.tag);touch(v,{now:true});
  try{audit('Rechnung aus Wartungsvertrag: '+(a.nr||'')+' · '+txt)}catch(e){}
  return a}
/* Alle fälligen Zeiträume, je Vertrag höchstens 12 auf einmal (Nachholen nach langer Pause) */
function vrAlleErstellen(){if(!isAdmin())return;var n=0,h=todayISO();
  vrListe().forEach(function(v){var i=0;while(vrFaellig(v,h)&&i<12){if(!vrErstellen(v))break;n++;i++}});
  toast(n?'Rechnungen erstellt: '+n+'. Sie stehen unter Rechnungen › Noch nicht verschickt.':'Keine Rechnung fällig');render()}
/* Kasten «Fällige Vertragsrechnungen» (Wartungsverträge und Rechnungen) */
function vrPerioden(v){if(!vrFaellig(v))return 0;var n=0,d=v.re.naechste,h=todayISO();while(d<=h&&n<12){n++;d=vertragPlus(d,v.re.intervall||12,v.re.tag)}return n}
function vrFaelligHTML(){if(!isAdmin())return '';var L=vrListe();if(!L.length)return '';var N=L.reduce(function(s,v){return s+vrPerioden(v)},0);
  return '<div class="card vrcard"><h2>Fällige Vertragsrechnungen <span class="cnt">'+L.length+'</span></h2><p class="hint" style="margin:0 0 8px">Aus Wartungsverträgen mit Betrag. «Erstellen» legt die Rechnung an; danach geht sie wie jede andere Rechnung.</p>'+
    L.map(function(v){var k=rec(v.kundeId);return '<div class="kvrow due"><div class="kvt"><b>'+esc(k?kName(k):'–')+' · '+esc(v.bezeichnung||'Vertrag')+'</b><span>'+esc(vrBetrag(v))+' · ab '+esc(fmtDate(v.re.naechste))+' · '+esc(vrIntText(v.re.intervall||12))+(vrPerioden(v)>1?' · '+vrPerioden(v)+' Rechnungen offen':'')+'</span></div><div class="kvact"><button class="btn sm primary" data-act="vr-eins" data-id="'+esc(v.id)+'">Erstellen</button></div></div>'}).join('')+
    (N>1?'<div class="actions" style="margin-top:10px"><button class="btn primary" data-act="vr-alle">Alle erstellen ('+N+')</button></div>':'')+'</div>'}
/* Felder für Betrag, Intervall, Start, MWST (Neuer Vertrag und Dialog) */
function vrFelderHTML(p,v){var re=(v&&v.re)||{},iv=+re.intervall||12;
  return '<label class="fld"><span class="lab">Betrag pro Rechnung (CHF, optional)</span><input id="'+p+'Bet" type="text" inputmode="decimal" placeholder="leer = keine Rechnung" value="'+esc(re.betrag>0?chf(re.betrag):'')+'"></label>'+
    '<label class="fld"><span class="lab">MWST im Betrag</span><select id="'+p+'Mw"><option value="inkl"'+(re.mw!=='exkl'?' selected':'')+'>inkl. MWST</option><option value="exkl"'+(re.mw==='exkl'?' selected':'')+'>exkl. MWST</option></select></label>'+
    '<label class="fld"><span class="lab">Rechnung</span><select id="'+p+'Int">'+VR_INT.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===iv?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
    '<label class="fld"><span class="lab">Nächste Rechnung am</span><input id="'+p+'Ab" type="date" value="'+esc(re.naechste||todayISO())+'"></label>'}
function vrFelderLesen(p){var el=function(x){return document.getElementById(p+x)};if(!el('Bet'))return null;
  var b=num(String(el('Bet').value||'').replace(/'/g,'').replace(',','.')),ab=el('Ab')?el('Ab').value:'',iv=+(el('Int')?el('Int').value:12)||12,mw=el('Mw')&&el('Mw').value==='exkl'?'exkl':'inkl';
  return {betrag:b>0?r2(b):0,naechste:/^\d{4}-\d{2}-\d{2}$/.test(ab)?ab:todayISO(),intervall:iv,mw:mw}}
function vrDialog(id){var v=rec(id);if(!v||!isAdmin())return;var k=rec(v.kundeId),log=((v.re&&v.re.log)||[]).filter(function(x,i,L){return !L.slice(i+1).some(function(y){return y.auftragId===x.auftragId})}).slice(-6).reverse();
  openDialog('<h2>Verrechnung des Vertrags</h2><p class="hint" style="margin:0 0 10px"><b class="notr">'+esc((k?kName(k):'–')+' · '+(v.bezeichnung||'Vertrag'))+'</b><br><span>Verrechnet wird im Voraus für den nächsten Zeitraum.</span></p><div class="grid">'+vrFelderHTML('vrD',v)+'</div>'+
    (log.length?'<h3 style="margin:14px 0 6px">Bisherige Rechnungen</h3>'+log.map(function(x){return '<div class="kvrow"><div class="kvt"><b><span>Rechnung</span> <span class="notr">'+esc(x.nr||'')+'</span></b><span>'+esc(fmtDate(x.von)+' – '+fmtDate(x.bis))+' · CHF '+esc(chf(x.betrag))+'</span></div><div class="kvact"><button class="btn sm" data-act="vr-open" data-id="'+esc(x.auftragId)+'">Öffnen</button></div></div>'}).join(''):'')+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button>'+(vrAn(v)?'<button class="btn" data-act="vr-eins" data-id="'+esc(v.id)+'">Rechnung erstellen</button>':'')+'<button class="btn primary" data-act="vr-save" data-id="'+esc(v.id)+'">Speichern</button></div>')}
/* Wartungsverträge: Kasten oben, Angabe und Knopf je Vertrag, Felder im Formular «Neuer Wartungsvertrag» */
var vertraegeHTMLV225=vertraegeHTML;
vertraegeHTML=function(){var h=vertraegeHTMLV225.apply(this,arguments);
  try{recs('vertrag').forEach(function(v){var key='data-id="'+v.id+'"',i=h.indexOf(key);if(i<0)return;
      var a0=h.lastIndexOf('<div class="kvact">',i);if(a0<0)return;var s0=h.lastIndexOf('</span></div>',a0);if(s0<0)return;
      var info='<span class="vrinfo">'+esc(vrInfo(v))+'</span>',btn='<button class="btn sm" data-act="vr-edit" data-id="'+esc(v.id)+'">Verrechnung</button>';
      var ins=a0+'<div class="kvact">'.length;h=h.slice(0,ins)+btn+h.slice(ins);h=h.slice(0,s0+7)+info+h.slice(s0+7)});
    var nk='<label class="fld wide"><span class="lab">Notiz (optional)</span>',j=h.indexOf(nk);
    if(j>=0)h=h.slice(0,j)+vrFelderHTML('vfRe',null)+h.slice(j)}catch(e){console.warn(e)}
  return vrFaelligHTML()+h};
/* Rechnungen: fällige Vertragsrechnungen zuoberst */
var rechnungenHTMLV225=rechnungenHTML;
rechnungenHTML=function(){var h=rechnungenHTMLV225.apply(this,arguments),k=vrFaelligHTML();if(!k)return h;var i=h.indexOf('</p>');return i<0?k+h:h.slice(0,i+4)+k+h.slice(i+4)};
/* Rechnungstext: bei Vertragsrechnungen kein «die Ware» und kein Prüfsatz */
var leistContextV225=leistContext;
leistContext=function(a){var c=leistContextV225.apply(this,arguments);if(a&&a.vertragId)c.vertrag=true;return c};
var leistPhraseV225=leistPhrase;
leistPhrase=function(ctx,EN){if(ctx&&ctx.vertrag)return {obj:'',pruef:''};return leistPhraseV225.apply(this,arguments)};
/* Rechnungsbrief, Titel und Einheit für Vertragsrechnungen */
var briefVorschlagV225=briefVorschlag;
briefVorschlag=function(a,re,t,st){if(!(a&&a.vertragId))return briefVorschlagV225.apply(this,arguments);
  var k=kundeOf(a),z=a.vertragZeit||{},en=aLang(a)==='en',qr=st.iban&&QRB.ibanValid(st.iban),p=[anredeZeile(k,DOCLG)+','],zr=(z.von&&z.bis)?fmtDate(z.von)+' – '+fmtDate(z.bis):'';
  if(en){p.push('Thank you for your trust. Under our maintenance contract, we are invoicing the following period: '+zr+'.');
    p.push('For our services we invoice you CHF '+chf(t.total)+'. You will find the details on the following page'+(qr?', and the payment part with QR code at the bottom of the page':'')+'.');
    p.push('We will arrange the maintenance visit itself with you as usual.');
    p.push('Thank you for your payment by '+fmtDate(faelligISO(re,st))+'.');p.push('Once again, thank you for choosing us.')}
  else{p.push(t_('herzlichen Dank für Ihr Vertrauen.')+' '+t_('Gemäss unserem Wartungsvertrag stellen wir Ihnen den folgenden Zeitraum in Rechnung:')+' '+zr+'.');
    p.push(t_('Für unsere Leistungen')+t_(' erlauben wir uns, Ihnen CHF ')+chf(t.total)+t_(' in Rechnung zu stellen. Die Einzelheiten finden Sie auf der folgenden Seite')+(qr?t_(', den Zahlteil mit QR-Code am Seitenende'):'')+'.');
    p.push(t_('Die Wartung selbst vereinbaren wir wie gewohnt mit Ihnen.'));
    p.push(t_('Für Ihre Zahlung bis zum ')+fmtDate(faelligISO(re,st))+t_(' danken wir Ihnen.'));
    p.push(t_('Nochmals herzlichen Dank, dass Sie sich für uns entschieden haben.'))}
  return p.join('\n\n')};
var reWasV225=reWas;
reWas=function(a,lg){if(a&&a.vertragId){var en=(lg||aLang(a))==='en';return en?'Maintenance contract':t_('Wartungsvertrag')}return reWasV225.apply(this,arguments)};
var bestellZeilenV225=bestellZeilen;
bestellZeilen=function(a){var z=bestellZeilenV225.apply(this,arguments);if(a&&a.vertragId)z.forEach(function(x){x.einheit='Pauschal'});return z};
/* Neuer Vertrag: Verrechnung gleich mitgeben */
var newRecV225=newRec;
newRec=function(kind,data){if(kind==='vertrag'&&VR_NEU&&Date.now()-VR_NEU_T<5000){var x=VR_NEU;VR_NEU=null;if(x.betrag>0)data=Object.assign({},data,{re:x})}return newRecV225.apply(this,arguments.length>1?[kind,data]:arguments)};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="vertrag-neu"]');if(!b)return;VR_NEU=vrFelderLesen('vfRe');VR_NEU_T=Date.now()},true);
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="vr-"]');if(!b||b.disabled||!Auth.unlocked)return;
  var act=b.dataset.act;if(['vr-eins','vr-alle','vr-edit','vr-save','vr-open'].indexOf(act)<0)return;ev.preventDefault();ev.stopPropagation();
  if(act==='vr-open'){var o=rec(b.dataset.id);closeDialog();if(o&&!o.deleted)go('auftrag',{id:o.id,asec:'rech'});else toast('Diese Rechnung gibt es nicht mehr.');return}
  if(!isAdmin()){toast('Nur als Admin möglich.');return}
  if(act==='vr-alle'){vrAlleErstellen();return}
  if(act==='vr-edit'){vrDialog(b.dataset.id);return}
  var v=rec(b.dataset.id);if(!v||v.kind!=='vertrag')return;
  if(act==='vr-save'){var x=vrFelderLesen('vrD');if(!x)return;var alt=v.re||{};
    v.re=x.betrag>0?Object.assign({},alt,x,x.naechste===alt.naechste?{}:{tag:0}):Object.assign({},alt,{betrag:0});touch(v,{now:true});
    try{audit('Verrechnung des Wartungsvertrags geändert: '+(v.bezeichnung||''))}catch(e){}
    closeDialog();toast(x.betrag>0?'Gespeichert · nächste Rechnung '+fmtDate(x.naechste):'Gespeichert · Keine Rechnung aus diesem Vertrag');render();return}
  if(act==='vr-eins'){if(!vrAn(v)){toast('Bitte zuerst einen Betrag eintragen.');return}
    if(v.re.naechste>todayISO()){var f=v;confirmDialog('Rechnung schon jetzt erstellen?','Die nächste Rechnung wäre erst am '+fmtDate(v.re.naechste)+' fällig.','Erstellen',function(){var a2=vrErstellen(f);if(a2){toast('Rechnung erstellt');go('auftrag',{id:a2.id,asec:'rech'})}});return}
    var a=vrErstellen(v);closeDialog();if(a){toast('Rechnung erstellt');go('auftrag',{id:a.id,asec:'rech'})}else toast('Die Rechnung liess sich nicht erstellen. Gibt es den Kunden noch?');return}
},false);

