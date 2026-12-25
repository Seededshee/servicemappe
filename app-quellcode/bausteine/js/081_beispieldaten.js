/* ⟪Baustein probe225⟫ */
/* ===== 2.25: Beispieldaten («Probierfirma») =====
   Mit einem Klick: drei Beispielkunden und vier Beispielaufträge in typischen Lagen (Rechnung zu verschicken,
   Termin morgen, Rechnung überfällig, bezahlt). So lässt sich alles gefahrlos ausprobieren.
   Mit einem Klick wieder weg: Beispielaufträge (mit allen Servicegängen) und Beispielkunden. Ein Beispielkunde bleibt,
   wenn inzwischen etwas Eigenes an ihm hängt. Alles ist mit probe:1 markiert. Nummern: Aufträge BSP-1 …,
   Rechnungen R-BSP-1 …, Kunden ohne Kunden-Nr.; so bleiben die eigenen Nummernkreise unberührt.
   Laden und Löschen nur durch den Admin (Löschungen unterschreibt der Admin). In Spanien bleiben die Rechnungen
   Entwürfe (Verifactu). */
(function(){var st=document.createElement('style');st.textContent=
  '.probecard{border-color:var(--accent)}.probecard .actions{margin-top:8px}.pill.probe{background:var(--surface-2);color:var(--ink-2);border:1px dashed var(--line-strong)}';
  document.head.appendChild(st)})();

function probeListe(kind){var L=[];Store.cases.forEach(function(r){if(!r.deleted&&r.probe&&(!kind||r.kind===kind))L.push(r)});return L}
function probeAktiv(){return probeListe('auftrag').length>0||probeListe('kunde').length>0}
function probeT(s){try{var l=uiLang();if(l&&l!=='de'){var r=uiText0(s,l);if(r!=null&&r!=='')return r}}catch(e){}return s}
function probeOrt(){var st=settings();if(st.kPlz&&st.kOrt)return [st.kPlz,st.kOrt];
  var T={CH:['8001','Zürich'],LI:['9490','Vaduz'],DE:['10115','Berlin'],AT:['1010','Wien'],FR:['75001','Paris'],IT:['00184','Roma'],ES:['28001','Madrid'],NL:['1011','Amsterdam'],
    SE:['111 22','Stockholm'],NO:['0150','Oslo'],IS:['101','Reykjavík'],FI:['00100','Helsinki'],PL:['00-001','Warszawa'],CZ:['110 00','Praha'],SK:['811 01','Bratislava'],SI:['1000','Ljubljana'],
    HR:['10000','Zagreb'],MK:['1000','Skopje'],TR:['34000','İstanbul'],JP:['100-0001','東京'],TH:['10200','Bangkok'],ZA:['2001','Johannesburg']};
  var l='CH';try{l=LAND()}catch(e){}return T[l]||['','']}
function probeSprache(){var l='de';try{l=uiLang()||'de'}catch(e){}return (l==='de'||l==='en'||(typeof DOC_I18N!=='undefined'&&DOC_I18N[l]))?l:'de'}
/* Texte der Beispielaufträge, passend zur ersten gewählten Branche (Einstellungen › Arbeiten zum Antippen) */
var PROBE_BR={
  elektro:['Das Gerät schaltet sich nicht mehr ein.','Netzteil ersetzt','Netzteil (Beispiel)','SR'],
  multimedia:['Kein Ton mehr aus den Lautsprechern.','Fehler gesucht und behoben','Lautsprecherkabel (Beispiel)','IA'],
  haushalt:['Die Waschmaschine pumpt das Wasser nicht mehr ab.','Pumpe ersetzt','Laugenpumpe (Beispiel)','SR'],
  it:['Der Laptop startet nicht mehr.','Akku ersetzt','Akku (Beispiel)','WR'],
  auto:['Die Bremsen quietschen.','Bremsbeläge ersetzt','Bremsbeläge (Beispiel)','WR'],
  velo:['Die Schaltung springt.','Kette ersetzt','Kette (Beispiel)','WR'],
  haustechnik:['Der Wasserhahn in der Küche tropft.','Armatur ersetzt','Küchenarmatur (Beispiel)','SR'],
  garten:['Der Rasenmäher springt nicht an.','Zündkerze ersetzt','Zündkerze (Beispiel)','WR'],
  andere:['Der Kunde meldet eine Störung.','Fehler gesucht und behoben','Ersatzteil (Beispiel)','SR']};
var PROBE_TXT=['Kunde wünscht einen Termin.','Neue Anlage im Wohnzimmer montieren und einrichten.','Macht laute Geräusche.','Gereinigt, geschmiert, Probelauf in Ordnung.','Kleinmaterial','Wartung durchgeführt.','Verbrauchsmaterial (Beispiel)','Funktion geprüft, Kunde instruiert.'];
function probeSatz(){var l='de';try{l=uiLang()||'de'}catch(e){}return (l==='ja'||l==='zh')?'。':(l==='th'?' ':'. ')}
function probeBranche(){var b='elektro';try{var a=arbSt();if(a.br.length)b=a.br[0]}catch(e){}return PROBE_BR[b]?b:'elektro'}

async function probeLaden(){
  if(!isAdmin()){toast('Nur der Admin kann Beispieldaten laden.');return}
  if(probeAktiv()){toast('Die Beispieldaten sind schon geladen.');return}
  var st=settings(),D=86400000,now=Date.now(),ort=probeOrt(),spr=probeSprache(),wer=userName()||'Admin',ans=+((st.ansaetze||[])[0])||120,es=false;
  try{es=vfOn()}catch(e){}
  function tag(n,hh,mm){var d=new Date(now-n*D);d.setHours(hh,mm||0,0,0);return d.getTime()}
  async function kunde(o){o.probe=1;o.sprache=spr;o.plz=ort[0];o.ort=ort[1];o.kundenNr='';var k=newRec('kunde',o);kTelSync(k);try{await signKunde(k)}catch(e){}touch(k,{now:true});return k}
  function auftrag(n,k,art,titel){var a=newRec('auftrag',{nr:'BSP-'+n,kundeId:k.id,art:art,status:'offen',docs:[],probe:1,titel:titel||'',abr:{art:'rechnung',gewaehlt:true,kvEnt:'nein',at:now,by:wer}});logEvent(a,'Beispieldaten');return a}
  function gang(a,typ,t0,min,f,rows,anf){var e=neuerEinsatz(a,typ,{datum:isoOf(t0),zeit:pad2(new Date(t0).getHours())+':'+pad2(new Date(t0).getMinutes())},'laufend');
    e.probe=1;e.f=Object.assign(e.f||{},{datum:isoOf(t0)},f||{});e.f[SCHEMA[typ].staffKey]=wer;
    e.zeit=Object.assign(e.zeit||{},{segs:[{start:t0,stop:t0+min*60000}],korr:0,ansatz:ans,anfahrtMin:anf||null});
    e.rows=(rows||[]).map(function(r){return Object.assign({artnr:'',bemerkung:'',einheit:'Stk.'},r)});e.kosten={alle:true,notiz:''};
    e.ohneSig={at:t0+min*60000,by:wer};e.status='erledigt';e.erledigtAt=t0+min*60000;touch(e,{now:true,keepStatus:true});return e}
  function schliessen(a,t){try{closeAuftrag(a)}catch(e){console.warn(e)}if(a.status!=='abgeschlossen'){a.status='abgeschlossen';a.closeLog=(a.closeLog||[]).concat([{at:t,action:'abgeschlossen',by:wer}])}a.closedAt=t;touch(a,{now:true})}
  function rechnung(a,n,tDat){var re=ensureRechnung(a);re.nr=(st.rechnungPrefix||'R')+'-BSP-'+n;re.datum=isoOf(tDat);touch(a,{now:true});return re}
  function versandt(a,t){var re=a.rechnung;if(es)return;re.versandt=1;re.versandAt=t;re.versandLog=[{at:t,stufe:0,via:probeT('Post'),to:''}];re.status='verrechnet';re.verrechnetAt=t;logEvent(a,'Rechnung verschickt (Beispiel)')}
  try{
    var k1=await kunde({anrede:'Frau',vorname:'Anna',nachname:'Muster',firma:'',strasse:'Musterweg 12',email:'anna.muster@example.com'});
    var k2=await kunde({anrede:'Firma',vorname:'Beat',nachname:'Beispiel',firma:probeT('Beispiel GmbH'),strasse:'Industriestrasse 5',email:'info@example.com'});
    var k3=await kunde({anrede:'Herr',vorname:'Paul',nachname:'Probe',firma:'',strasse:'Bahnhofstrasse 3',email:'paul.probe@example.com'});
    /* 1: gestern erledigt, Rechnung noch zu verschicken */
    var B=PROBE_BR[probeBranche()],a1=auftrag(1,k1,'reparatur'),t1=tag(1,14,0);
    gang(a1,'SR',t1,90,{fehler_kunde:probeT(B[0]),arbeiten:probeT(B[1])+probeSatz()+probeT(PROBE_TXT[7]),ort_vorort:true},[{menge:'1',bezeichnung:probeT(B[2]),preis:'89.00'}],20);
    schliessen(a1,t1+5400000);rechnung(a1,1,now);
    /* 2: Installation morgen um 9 Uhr */
    var t2=B[3],a2=auftrag(2,k2,t2==='IA'?'installation':(t2==='WR'?'werkstatt':'reparatur'));a2.anfrage={text:probeT(PROBE_TXT[t2==='IA'?1:0]),at:now,von:wer,quelle:'Telefon'};
    var m=new Date(now+D);var e2=neuerEinsatz(a2,t2,{datum:isoOf(m.getTime()),zeit:'09:00'},'geplant');e2.probe=1;e2.f=e2.f||{};e2.f[SCHEMA[t2].staffKey]=wer;e2.zeit=e2.zeit||{};e2.zeit.ansatz=ans;if(Auth.user){e2.zugewiesen=Auth.user.id;e2.zugewiesenVon=wer;e2.zugewiesenAt=now}touch(e2,{now:true,keepStatus:true});touch(a2,{now:true});
    /* 3: Werkstatt, Rechnung vor 42 Tagen verschickt und überfällig */
    var a3=auftrag(3,k3,'werkstatt'),t3=tag(45,10,0);
    gang(a3,'WR',t3,60,{fehler_kunde:probeT(PROBE_TXT[2]),arbeiten:probeT(PROBE_TXT[3])},[{menge:'1',bezeichnung:probeT(PROBE_TXT[4]),preis:'12.00',einheit:'Pauschal'}],null);
    schliessen(a3,t3+3600000);rechnung(a3,3,tag(42,9,0));versandt(a3,tag(42,9,0));touch(a3,{now:true});
    /* 4: Wartung, Rechnung bezahlt */
    var a4=auftrag(4,k1,'reparatur'),t4=tag(20,8,30);
    gang(a4,'SR',t4,45,{arbeiten:probeT(PROBE_TXT[5]),ort_vorort:true},[{menge:'2',bezeichnung:probeT(PROBE_TXT[6]),preis:'15.00'}],15);
    schliessen(a4,t4+2700000);rechnung(a4,4,tag(18,9,0));versandt(a4,tag(18,9,0));
    if(!es){a4.rechnung.bezahltAt=tag(6,11,0);a4.rechnung.bezahltAm=isoOf(a4.rechnung.bezahltAt);logEvent(a4,'Rechnung als bezahlt markiert (Beispiel)')}touch(a4,{now:true});
    try{audit('Beispieldaten geladen: 3 Kunden, 4 Aufträge')}catch(e){}
    S.stack=[];S.view='home';S.tab='dash';render();toast('Beispieldaten geladen: 3 Kunden, 4 Aufträge.');
  }catch(e){console.error(e);toast('Die Beispieldaten liessen sich nicht ganz laden.')}}

async function probeLoeschen(){
  if(!isAdmin()){toast('Nur der Admin kann Beispieldaten löschen.');return}
  var nA=0,nK=0,bleibt=0;
  try{
    var A=probeListe('auftrag');for(var i=0;i<A.length;i++){einsaetzeOf(A[i]).forEach(delRec);await adminDel(A[i]);nA++}
    probeListe('einsatz').forEach(function(e){delRec(e)});
    var K=probeListe('kunde');for(var j=0;j<K.length;j++){var k=K[j],dran=false;
      Store.cases.forEach(function(r){if(!dran&&!r.deleted&&r.id!==k.id&&r.kundeId===k.id)dran=true});
      if(dran){bleibt++;continue}await adminDel(k);nK++}
    try{audit('Beispieldaten gelöscht: '+nK+' Kunden, '+nA+' Aufträge'+(bleibt?', '+bleibt+' Kunden behalten':''))}catch(e){}
    S.stack=[];S.view='home';S.tab='dash';render();
    toast(bleibt?'Beispieldaten gelöscht. Ein Kunde bleibt, weil Eigenes an ihm hängt.':'Beispieldaten gelöscht.');
  }catch(e){console.error(e);toast('Das Löschen hat nicht ganz geklappt.')}}

function probeAngebotHTML(){
  if(!Auth.user||!isAdmin()||probeAktiv()||lsGet('davidsapp.probe.nein')||recs('auftrag').length)return '';
  return '<div class="card probecard"><h2>Zuerst ausprobieren?</h2><p class="hint" style="margin:0">Mit Beispielkunden, Aufträgen und Rechnungen. Danach mit einem Klick wieder löschen.</p>'+
    '<div class="actions"><button type="button" class="btn primary" data-act="probe-laden">'+I.plus+'Mit Beispieldaten starten</button><button type="button" class="btn ghost" data-act="probe-nein">Nein, danke</button></div></div>'}
function probeBannerHTML(){if(!probeAktiv())return '';
  return '<div class="note probebanner" style="margin:0 0 16px"><b>Beispieldaten sind geladen.</b> <span>Probier alles aus: Rechnung verschicken, Mahnung, Termin.</span>'+
    (isAdmin()?' <button type="button" class="btn sm" data-act="probe-weg">'+I.trash+'Beispieldaten löschen</button>':'')+'</div>'}
var dashHTMLV225p=dashHTML;
dashHTML=function(){var h=dashHTMLV225p.apply(this,arguments);try{h=probeBannerHTML()+h+probeAngebotHTML()}catch(e){console.warn(e)}return h};
/* Aufträge und Kunden: kleines Schild «Beispiel» */
var orderRowV225=orderRow;
orderRow=function(a,o){var h=orderRowV225.apply(this,arguments);if(a&&a.probe&&h){var i=h.indexOf('<span class="pill');if(i>=0)h=h.slice(0,i)+'<span class="pill probe">Beispiel</span>'+h.slice(i)}return h};
/* Einstellungen › Ansicht: Beispieldaten für den Admin */
var ansKarteHTMLV225p=ansKarteHTML;
ansKarteHTML=function(){var h=ansKarteHTMLV225p.apply(this,arguments);if(!isAdmin())return h;
  var b='<div class="grp" style="margin:20px 0 0"><span class="lab">Beispieldaten</span><span class="fhint">'+(probeAktiv()?'Geladen. Mit einem Klick wieder weg.':'Zum Ausprobieren: Kunden, Aufträge und Rechnungen. Mit einem Klick wieder weg.')+'</span><div class="actions" style="margin-top:8px">'+
    (probeAktiv()?'<button type="button" class="btn" data-act="probe-weg">'+I.trash+'Beispieldaten löschen</button>':'<button type="button" class="btn" data-act="probe-laden">'+I.plus+'Beispieldaten laden</button>')+'</div></div>';
  var i=h.lastIndexOf('</div>');return i>0?h.slice(0,i)+b+h.slice(i):h+b};

document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="probe-"]');if(!b||b.disabled||!Auth.unlocked)return;
  ev.preventDefault();ev.stopPropagation();var act=b.dataset.act;
  if(act==='probe-laden'){b.disabled=true;probeLaden();return}
  if(act==='probe-nein'){lsSet('davidsapp.probe.nein',String(Date.now()));render();return}
  if(act==='probe-weg'){confirmDialog('Beispieldaten löschen?','Alle Beispielkunden und Beispielaufträge werden auf allen Geräten gelöscht. Deine eigenen Daten bleiben.','Löschen',function(){probeLoeschen()},true);return}
},true);

