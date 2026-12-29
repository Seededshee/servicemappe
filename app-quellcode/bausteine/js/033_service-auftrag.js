/* ---------- ab 1.33: Service-Auftrag (Formular SA-01) ----------
   Das Papierformular «Service-Auftrag» als einfache Variante des Servicegangs (Typ SF), statt der ausführlichen Fehlersuche:
   Vorderseite (Auftrag, Gerät, Besprochenes, Ersatzgerät, Zustand, Kosten), Rückseite (Zeit, Arbeiten mit Häkchen, Material,
   Fertiggestellt), dann die Unterschrift mit Vorschau. Kunde, Termin, Geräte, Abrechnung und Notizen kommen automatisch dazu.
   Ein Punkt «Servicegang» bündelt alle Wege, einen Servicegang zu beginnen oder vorzubereiten. */
var SA_N=16;   /* freie Zeilen «Ausgeführte Arbeiten», wie auf dem Papier */
var SA_NOTIZ_LAB='Auftrags-Notizen (stehen auf dem Formular)';
var SA_ZUSTAND=[['sa_z_neu','Neu'],['sa_z_neuwertig','neuwertig'],['sa_z_leicht','leichte Kratzer'],['sa_z_stark','starke Kratzer'],['sa_z_gebrauch','Gebrauchsspuren'],['sa_z_sturz','Sturzschaden'],['sa_z_wasser','Wasserschaden']];
var SA_WS=[['ws_duenn','Wellschlauch, dünn'],['ws_mittel','Wellschlauch, mittel'],['ws_dick','Wellschlauch, dick']];
var SA_ARB_VORSCHLAG=['Gerät installiert und eingerichtet','Software-Update durchgeführt','Netzwerk / WLAN eingerichtet','Sender gesucht und sortiert','Fernbedienung programmiert','Lautsprecher eingemessen','Kabel verlegt und angeschlossen','Wandhalterung montiert','Fehler gesucht und behoben','Kunde instruiert','Altgerät mitgenommen'];
/* Vorderseite: gilt für den ganzen Auftrag. Ein weiterer Service-Auftrag im selben Auftrag übernimmt sie vom vorigen. */
var SA_UEBERNEHMEN=['sa_bearbeiter','sa_annahme','sa_marke','geraet_typ','geraet_modell','geraet_serie','sa_garantie','sa_spezielles','zubehoer','bemerkungen','sa_notizen','techniker2',
  'sa_besp_ja','sa_besp_nein','sa_besp_text','sa_erg1_ja','sa_erg1_nein','sa_erg_marke','sa_erg_modell','sa_erg_snr','sa_erg_zub','sa_max','sa_max_x','sa_kvbez'].concat(SA_ZUSTAND.map(function(o){return o[0]}));
var SG_TYPEN=[['SF','Service-Auftrag'],['SR','Ausführlich'],['WR','Werkstatt'],['IA','Installation']];
TYPN.SF='Service-Auftrag';TYPN_EN.SF='Service order';
SCHEMA.SF={code:'SA-01',name:'Service-Auftrag',long:'Service-Auftrag',nrKey:'auftrags_nr',nrLabel:'Service-Auftrag Nr.',staffKey:'techniker',staffLabel:'Techniker',icon:'clip',
  sigText:'Hiermit bestätige ich, dass ich über die Entstehung der KV Kosten informiert wurde und ich diese akzeptiere.',
  sigLabel:'Kunde',
  rows:{item:'Material',add:'Material',empty:'Noch kein Material erfasst.',
    cols:[{k:'menge',l:'Anz.',num:1},{k:'einheit',l:'Einh.',ph:'Stk.'},{k:'bezeichnung',l:'Verwendetes Material',wide:1},{k:'artnr',l:'Art.-Nr.'}]},
  sections:[
    {id:'kunde',t:'Kunde und Termin',short:'Kunde',d:'Kundendaten gelten für alle Aufträge dieses Kunden.',special:'kunde'},
    {id:'sa_vorne',t:'Auftrag und Gerät',short:'Vorderseite',d:'Vorderseite des Formulars. Was die App schon weiss, ist ausgefüllt.',tip:'Kunde, Telefon, Termin, Geräte, Garantie und Notizen kommen aus dem Auftrag. Alles lässt sich hier ändern.',items:[
      {type:'sub',t:'Auftrag'},
      {type:'sakopf'},
      {grid:[{k:'sa_bearbeiter',l:'Bearbeiter',suggest:1,noDash:1},{k:'sa_annahme',l:'Annahme',type:'date',noDash:1}]},
      {grid:[{k:'techniker',l:'Techniker 1',suggest:1,noDash:1},{k:'techniker2',l:'Techniker 2',suggest:1,noDash:1}]},
      {grid:[{k:'sa_zeit_bis',l:'Zeit bis (Ende)',type:'time',noDash:1}]},
      {type:'sub',t:'Gerät'},
      {grid:[{k:'sa_marke',l:'Marke',noDash:1},{k:'geraet_typ',l:'Gerät / Typ',noDash:1}]},
      {grid:[{k:'geraet_modell',l:'Bezeichnung',noDash:1,wide:1}]},
      {grid:[{k:'geraet_serie',l:'Serien Nr.',noDash:1},{k:'sa_garantie',l:'Garantie bis',type:'date',noDash:1}]},
      {grid:[{k:'sa_spezielles',l:'Spezielles',noDash:1,wide:1}]},
      {grid:[{k:'zubehoer',l:'Zubehör',noDash:1,wide:1}]},
      {grid:[{k:'bemerkungen',l:'Bemerkungen',noDash:1,wide:1,hint:'Steht rot auf dem Formular, z. B. ein Türcode.'}]},
      {stack:[{k:'sa_notizen',l:'Auftrags-Notizen',type:'area',rows:3,noDash:1,hint:'Kommt aus der Kundenanfrage. Steht auf dem Formular.'}]},
      {type:'sub',t:'Mit dem Kunden besprochen'},
      {type:'sajn',k:'sa_besp',l:'Installation / Fehlersymptome mit dem Kunden besprochen / angesehen'},
      {stack:[{k:'sa_besp_text',l:'Besprochen, Vorschläge',type:'area',rows:3,noDash:1}]},
      {type:'sub',t:'Ersatzgerät und Zustand'},
      {type:'saerg'},
      {type:'multi',id:'sa_zustand',l:'Zustand der Geräte',opts:SA_ZUSTAND},
      {type:'sub',t:'Kosten'},
      {type:'sakv'}]},
    {id:'zeit',t:'Arbeiten und Material',short:'Rückseite',d:'Rückseite des Formulars: Zeit, ausgeführte Arbeiten mit Häkchen, Material.',tip:'Die Zeit vor Ort misst die Uhr. Preise setzt das Büro.',items:[
      {type:'sub',t:'Zeit'},
      {type:'timer'},{type:'km'},{type:'sazeit'},
      {type:'sub',t:'Ausgeführte Arbeiten'},
      {type:'salist'},
      {type:'sub',t:'Verwendetes Material'},
      {type:'rows'},{type:'samat'},
      {type:'sub',t:'Abschluss'},
      {type:'saende'}]},
    {id:'unterschrift',t:'Unterschrift',special:'sign'}]};
NEWKIND.SF={t:'Service-Auftrag',d:'Das gewohnte Formular: vor Ort ausfüllen, abhaken, der Kunde unterschreibt.',ic:'clip'};
NEWKIND.sg={t:'Servicegang',d:'Vor Ort beginnen oder mit Termin vorbereiten. Auch Werkstatt und Installation.',ic:'wrench'};
NEWKIND.termin.t='Servicegang planen';

/* ---------- Hilfen ---------- */
function sgFormPref(){return lsGet('servicemappe.sgForm')==='SR'?'SR':'SF'}
function saDatumLang(iso){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');if(!m)return iso||'';var d=new Date(+m[1],+m[2]-1,+m[3]);
  return ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'][d.getDay()]+', '+datumLang(iso,'de')}
function saBegonnen(e){return laeuft(e)||arbeitMin(e)>0}
function saRowLeer(r){return !!(r&&r.preset&&!(num(r.menge)>0))}
/* Material im Servicegang: die festen Zeilen stehen unter «Fest auf dem Formular»; im Kosten-Modus mit Preis, sobald eine Menge da ist */
function saRowZeigen(r){return !r||!r.preset||(!!S.sgAbr&&!saRowLeer(r))}
function saPreset(e,key){return (e.rows||[]).filter(function(r){return r.preset===key})[0]||null}
function saKlein(e){return (e.zusatz||[]).filter(function(z){return z.sa==='klein'||String(z.text||'').trim()==='Kleinmaterial'})[0]||null}
function saMarkeAuto(t){return ''}
function saVorige(e){var a=auftragOf(e);if(!a)return null;var l=einsaetzeOf(a).filter(function(x){return x.type==='SF'&&x.id!==e.id&&(x.lauf||0)<(e.lauf||0)});return l.length?l[l.length-1]:null}
/* Position im Auftrag: 1 = erster Servicegang vor Ort, 2 = jeder weitere (Ersatzgerät hin / zurück) */
function saErgNr(e){var a=auftragOf(e);if(!a)return 1;var ids=einsaetzeOf(a).filter(function(x){return x.type==='SF'||x.type==='SR'}).map(function(x){return x.id});return ids.indexOf(e.id)>0?2:1}
function saVorEintrag(e){var a=auftragOf(e);return a?(a.arbeiten||[]).filter(function(x){return x.sa&&x.eg===e.id})[0]||null:null}
function saVorMin(e){var a=auftragOf(e);if(!a)return 0;return arbEintraege(a).filter(function(x){return x.eg===e.id&&(x.art||'nachtraeglich')==='vorgaengig'}).reduce(function(s,x){return s+(+x.min||0)},0)}
function saVorTitel(e){var f=e.f||{},v=[f.sa_v1,f.sa_v2,f.sa_v3].map(function(s){return String(s||'').trim()}).filter(Boolean);return 'Vorarbeit '+egBez(e)+(v.length?': '+v.join(', '):'')}
function saVorschlaege(){var out=[],seen={};SA_ARB_VORSCHLAG.concat(vorlagen('arbeiten')||[]).forEach(function(t){t=String(t||'').trim().replace(/\.$/,'');var k=t.toLowerCase();if(t&&t.length<=70&&!seen[k]){seen[k]=1;out.push(t)}});return out.slice(0,16)}
function saNorm(t){return String(t||'').trim().replace(/\.$/,'').toLowerCase()}
function saHat(f,t){var n=saNorm(t);for(var i=1;i<=SA_N;i++)if(saNorm(f['sa_a'+i])===n)return true;return false}
function saSichtbar(f){var last=0;for(var i=1;i<=SA_N;i++)if(String(f['sa_a'+i]||'').trim())last=i;return Math.min(SA_N,Math.max(4,last+2,+f.sa_n||0))}
/* Zeilen für Formular und Auftragsinfos, ohne leere Zeilen */
function saZeilen(e){var f=e.f||{},v=[],w=[];
  [1,2,3].forEach(function(i){var t=String(f['sa_v'+i]||'').trim();if(t)v.push({t:t,x:f['sa_v'+i+'_x']===true})});
  for(var i=1;i<=SA_N;i++){var t=String(f['sa_a'+i]||'').trim();if(t)w.push({t:t,x:f['sa_a'+i+'_x']===true})}
  return {v:v,a:w,fahrt:f.sa_fahrt===true,test:f.sa_test===true,ueber:f.sa_ueber===true,visum:String(f.sa_visum!=null?f.sa_visum:(f.techniker||'')).trim()}}
function saKurz(e){var z=saZeilen(e),d=z.a.filter(function(x){return x.x}).map(function(x){return x.t});if(d.length)return d.join(', ');
  if(z.a.length)return 'Geplant: '+z.a.map(function(x){return x.t}).join(', ');var f=e.f||{};return f.geraet_modell||f.sa_notizen||''}

/* Automatisch übernehmen: nur Felder, die noch nie gesetzt wurden. Ein geleertes Feld bleibt leer. */
function sfAuto(e){
  if(!e||e.type!=='SF'||e.status==='erledigt')return false;
  var a=auftragOf(e),f=e.f||(e.f={}),ch=false,prev=saVorige(e),pf=(prev&&prev.f)||{};
  function set(key,val){if(f[key]===undefined&&val!=null&&val!==''&&val!==false){f[key]=val;ch=true}}
  SA_UEBERNEHMEN.forEach(function(key){if(pf[key]!==undefined&&pf[key]!=='')set(key,pf[key])});
  if(a){set('sa_bearbeiter',(a.anfrage&&a.anfrage.von)||a.createdByName||userName());
    set('sa_annahme',isoOf((a.anfrage&&a.anfrage.at)||a.createdAt));
    var g=(a.geraete||[]).filter(function(x){return String(x.name||'').trim()});
    if(g.length){set('geraet_modell',g.map(function(x){return String(x.name).trim()}).join(', '));var sn=g.map(function(x){return String(x.sn||'').trim()}).filter(Boolean).join(', ');if(sn)set('geraet_serie',sn)}
    set('sa_garantie',garantieBis(abrOf(a)));
    set('sa_notizen',a.anfrage?String(a.anfrage.text||'').trim():'')}
  set('sa_marke',saMarkeAuto(f.geraet_modell));
  if(f.sa_fahrt===undefined){f.sa_fahrt=!(e.zeit&&e.zeit.anf&&!(+e.zeit.anf.chf>0)&&!(e.zeit.anfahrtMin>0));ch=true}
  if(ch)touch(e,{keepStatus:true,meta:true});
  return ch;
}
/* Abgeleitete Angaben: «Ausgeführte Arbeiten» als Text (Listen, Export, Infoblatt), Titel der Vorarbeit im Aufwand */
function sfSync(e){
  if(!e||e.type!=='SF')return;var f=e.f||(e.f={}),z=saZeilen(e),done=[];
  z.v.forEach(function(x){if(x.x)done.push('Vorarbeiten: '+x.t)});
  z.a.forEach(function(x){if(x.x)done.push(x.t)});
  if(z.test)done.push('Allgemeine Funktionskontrolle und Testlauf durchgeführt');
  if(z.ueber)done.push('Funktionstüchtig übergeben');
  var s=done.join('\n');if(String(f.arbeiten||'')!==s){f.arbeiten=s;touch(e,{keepStatus:true,meta:true})}
  var a=auftragOf(e),x=saVorEintrag(e);
  if(a&&x){var tt=saVorTitel(e);if(x.t!==tt){x.t=tt;touch(a);if(a.rechnung&&a.rechnung.positionen&&syncPositionen(a,false))rechnungChanged(a)}}
}
function sfSchliesst(e){var f=e.f||{};if(f.sa_fertig_ja===true||f.sa_fertig_nein===true)e.schliesstAuftrag=f.sa_fertig_ja===true&&f.sa_folge_ja!==true}
function sgNotizSetzen(a,e,txt){txt=String(txt||'').trim();if(!txt||!a)return;a.notiz=[a.notiz,txt].filter(Boolean).join('\n');touch(a);
  if(e&&e.type==='SF'){e.f=e.f||{};e.f.sa_notizen=[String(e.f.sa_notizen||'').trim(),txt].filter(Boolean).join('\n');touch(e,{keepStatus:true})}}
function saVorSetzen(e,val){var a=auftragOf(e);if(!a)return false;var s=String(val||'').trim(),min=s?parseDauer(s):0;
  if(s&&!(min>=0&&min<=24*60)){toast('Vorarbeit bitte als hh:mm eingeben, z. B. 0:30.');return false}
  var x=saVorEintrag(e),me=Auth.user||{};
  if(!(min>0)){if(!x)return true;a.arbeiten=(a.arbeiten||[]).filter(function(y){return y!==x})}
  else if(x){x.min=Math.round(min);x.t=saVorTitel(e);x.at=Date.now()}
  else a.arbeiten=(a.arbeiten||[]).concat([{id:'arb_'+Date.now().toString(36)+'_'+Math.floor(Math.random()*1e6).toString(36),t:saVorTitel(e),art:'vorgaengig',min:Math.round(min),datum:(e.f&&e.f.datum)||todayISO(),von:null,bis:null,ansatz:null,uid:me.id||'',name:me.name||'',eg:e.id,egLauf:e.lauf,at:Date.now(),sa:1}]);
  touch(a,{now:true});if(a.rechnung&&a.rechnung.positionen&&syncPositionen(a,false))rechnungChanged(a);return true}
function saWsSetzen(e,key,val){var w=SA_WS.filter(function(x){return x[0]===key})[0];if(!w)return;var v=String(val||'').trim(),r=saPreset(e,key);
  if(r){if(r.menge===v)return;r.menge=v;r.bezeichnung=w[1];r.einheit='m'}
  else if(num(v)>0){e.rows=e.rows||[];e.rows.push({preset:key,bezeichnung:w[1],menge:v,einheit:'m',artnr:'',mw:'inkl'})}
  else return;
  touch(e)}
/* Folgetermin als neuer, vorbereiteter Service-Auftrag im selben Auftrag */
function sfFolgeNeu(e,laut){var f=e.f||{},a=auftragOf(e);if(!a||f.sa_folge_ja!==true||(f.sa_folge_eid&&rec(f.sa_folge_eid)))return null;
  var d=f.sa_folge_datum;if(!d){if(laut)toast('Bitte ein Datum für den Folgetermin wählen.');return null}
  var ne=neuerEinsatz(a,'SF',{datum:d,zeit:f.sa_folge_zeit||''},'geplant');
  var g=String(f.sa_grund||'').trim();if(g){ne.f=ne.f||{};ne.f.sa_notizen=[String(ne.f.sa_notizen||'').trim(),'Offen von '+egBez(e)+': '+g].filter(Boolean).join('\n')}
  f.sa_folge_eid=ne.id;if(e.schliesstAuftrag)e.schliesstAuftrag=false;
  touch(e,{keepStatus:true});touch(ne,{keepStatus:true});logEvent(a,'Folgetermin eingetragen: '+egBez(ne)+' am '+terminLabel(ne));touch(a,{meta:true});
  if(laut)toast('Folgetermin eingetragen: '+terminLabel(ne));return ne}
function saZeitZeilen(e){var a=auftragOf(e);if(!a)return [];
  var l=einsaetzeOf(a).filter(function(x){return (x.type==='SF'||x.type==='SR')&&(x.id===e.id||((x.lauf||0)<(e.lauf||0)&&x.status!=='geplant'))});
  return l.slice(-4).map(function(x){var f=x.f||{},vm=saVorMin(x),am=arbeitMin(x);
    return {id:x.id,datum:fmtDate(f.datum||(x.termin&&x.termin.datum)||''),vor:vm>0?fmtHM(vm):'',ort:am>0?fmtHM(am):'',tech:[f.techniker,f.techniker2].filter(function(s){return s&&String(s).trim()&&s!=='–'}).join(', ')}})}

/* ---------- Eingabe im Servicegang ---------- */
function saJnSeg(f,k){return '<div class="seg">'+[['_ja','JA'],['_nein','NEIN']].map(function(o){return '<button type="button" data-act="opt" data-mode="single" data-k="'+k+o[0]+'" data-group="'+k+'_ja,'+k+'_nein" aria-pressed="'+(f[k+o[0]]===true)+'">'+o[1]+'</button>'}).join('')+'</div>'}
function saKopfHTML(e){var a=auftragOf(e),k=kView(kundeOf(a))||{},t=e.termin||{},f=e.f||{},dat=t.datum||f.datum||'',zt=t.zeit||f.zeit||'';
  function z(l,v,b){return '<div class="sak-z'+(b?' b':'')+'"><span>'+esc(l)+'</span><b>'+(v?esc(v):'<i>–</i>')+'</b></div>'}
  return '<div class="sakopf"><label class="fld sak-nr"><span class="lab">Service-Auftrag Nr.</span><div class="fldrow"><input data-ak="nr" value="'+esc(a&&a.nr||'')+'" placeholder="noch keine Nr." autocapitalize="characters" autocomplete="off">'+
    (a&&a.nr?'':'<button type="button" class="btn" data-act="sa-nr">'+esc(naechsteNr())+' übernehmen</button>')+'</div></label>'+
    '<div class="sak-grid">'+z('Kunden-Nr.',k.kundenNr)+z('Telefon Privat',k.festnetz)+z('Mobile',k.mobil)+z('Termin',dat?saDatumLang(dat):'',1)+z('Zeit',zt?zt+' Uhr'+(f.sa_zeit_bis?' bis '+f.sa_zeit_bis+' Uhr':''):'')+'</div>'+
    '<span class="fhint">Kommt aus Kunde und Termin. Ändern unter «Kunde und Termin».</span></div>'}
function saJnHTML(e,it){return '<div class="grp sajn"><span class="lab">'+esc(it.l)+'</span>'+saJnSeg(e.f||{},it.k)+'</div>'}
function saErgHTML(e){var f=e.f||{},n=saErgNr(e);
  function row(i,l){return '<div class="saerg-r'+(n===i?' cur':'')+'"><span class="saerg-l">'+(n===i?'<i class="saerg-dot" aria-hidden="true"></i>':'<i class="saerg-dot leer" aria-hidden="true"></i>')+esc(l)+(n===i?' <small>dieser</small>':'')+'</span>'+saJnSeg(f,'sa_erg'+i)+'</div>'}
  var any=f.sa_erg1_ja===true||f.sa_erg2_ja===true||['sa_erg_marke','sa_erg_modell','sa_erg_snr','sa_erg_zub'].some(function(k){return String(f[k]||'').trim()});
  return '<div class="grp saerg"><span class="lab">Ersatzgerät</span>'+row(1,'Servicegang 1 · abgegeben')+row(2,'Servicegang 2 · zurückgenommen')+
    '<span class="fhint">'+(n===1?'Im Auftrag ist das der erste':'Im Auftrag ist das ein weiterer')+' Servicegang vor Ort. JA, wenn dabei ein Ersatzgerät abgegeben oder zurückgenommen wird.</span>'+
    (any?'<div class="grid" style="margin-top:12px">'+fieldHTML(e,{k:'sa_erg_marke',l:'Marke',noDash:1})+fieldHTML(e,{k:'sa_erg_modell',l:'Modell',noDash:1})+fieldHTML(e,{k:'sa_erg_snr',l:'SNr',noDash:1})+fieldHTML(e,{k:'sa_erg_zub',l:'Zubehör',noDash:1})+'</div>':'')+'</div>'}
function saKvHTML(e){var a=auftragOf(e),b=abrOf(a),f=e.f||{},geb=kvGebuehrFuer(a);
  function chk(attr,on,label){return '<button type="button" class="check" '+attr+' aria-pressed="'+!!on+'"><span class="box">'+I.check+'</span><span>'+label+'</span></button>'}
  return '<div class="grp sakv"><div class="checks">'+
    chk('data-act="sa-kva"',b.kva,'Kostenvoranschlag / Umtriebskosten / Bearbeitungsgebühren: CHF '+(geb>0?esc(chf(geb))+' inkl. MwSt':'…'))+
    '<div class="sakv-max">'+chk('data-act="opt" data-mode="multi" data-k="sa_max_x"',f.sa_max_x===true,'Reparieren bis max CHF')+'<input data-k="sa_max" inputmode="decimal" value="'+esc(f.sa_max||'')+'" placeholder="Betrag" aria-label="Reparieren bis max CHF" autocomplete="off"></div>'+
    chk('data-act="opt" data-mode="multi" data-k="sa_kvbez"',f.sa_kvbez===true,'Kostenvoranschlag bezahlt')+
    chk('data-act="sa-abr" data-v="garantie"',b.art==='garantie','Garantiereparatur / Nachbesserung'+(b.art==='garantie'&&b.garverl?' (verlängert)':''))+
    '<div class="sakv-max">'+chk('data-act="sa-abr" data-v="kulanz"',b.art==='kulanz','Kulanz / Austausch: Bemerkungen')+'<input data-sakul="1" value="'+esc((b.k&&b.k.grund)||'')+'" placeholder="Bemerkungen" aria-label="Kulanz, Bemerkungen" autocomplete="off"></div>'+
    '</div><span class="fhint" style="margin-top:8px">Kostenvoranschlag, Garantie und Kulanz gelten für den ganzen Auftrag, wie unter Abrechnung.</span></div>'}
function saZeitRowsHTML(e){return saZeitZeilen(e).map(function(r){return '<tr'+(r.id===e.id?' class="cur"':'')+'><td data-l="Datum">'+esc(r.datum||'–')+'</td><td data-l="Vorarbeit">'+esc(r.vor||'–')+'</td><td data-l="Zeit vor Ort">'+esc(r.ort||'–')+'</td><td data-l="Techniker">'+esc(r.tech||'–')+'</td></tr>'}).join('')}
function saZeitHTML(e){var ve=saVorEintrag(e),vm=ve?(+ve.min||0):0;
  return '<div class="grid" style="margin-top:10px"><label class="fld"><span class="lab">Vorarbeit in hh:mm</span><input data-savor="1" inputmode="numeric" value="'+(vm?fmtHM(vm):'')+'" placeholder="z. B. 0:30" autocomplete="off"></label></div>'+
    '<span class="fhint" style="margin:6px 0 14px">Zeit vor dem Einsatz, z. B. Gerät vorbereiten.'+qh('Zeit vor dem Einsatz, z. B. Gerät vorbereiten. Kommt als Vorarbeit in den Aufwand und in die Rechnung.')+'</span>'+
    '<div class="tablewrap"><table class="mini satab"><thead><tr><th>Datum</th><th>Vorarbeit</th><th>Zeit vor Ort</th><th>Techniker</th></tr></thead><tbody>'+saZeitRowsHTML(e)+
    '</tbody></table></div><span class="fhint" style="margin:6px 0 24px">So steht es oben auf der Rückseite: die Servicegänge dieses Auftrags bis heute.</span>'}
function saListHTML(e){var f=e.f||{},n=saSichtbar(f);
  function box(k){return '<button type="button" class="salbox" data-act="opt" data-mode="multi" data-k="'+k+'" aria-pressed="'+(f[k]===true)+'" aria-label="Erledigt">'+I.check+'</button>'}
  function zeile(k,ph,pre){return '<div class="sal">'+box(k+'_x')+(pre?'<span class="salpre">'+esc(pre)+'</span>':'')+'<input data-k="'+k+'" value="'+esc(f[k]||'')+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+' autocomplete="off" aria-label="'+esc(pre||'Ausgeführte Arbeit')+'"></div>'}
  function fix(k,label){return '<button type="button" class="check salfix" data-act="opt" data-mode="multi" data-k="'+k+'" aria-pressed="'+(f[k]===true)+'"><span class="box">'+I.check+'</span><span>'+esc(label)+'</span></button>'}
  var h='<div class="salist"><div class="salgrp">Vorarbeiten</div>'+zeile('sa_v1','Was vorab gemacht wurde','Vorarbeiten:')+zeile('sa_v2','')+zeile('sa_v3','')+
    fix('sa_fahrt','Fahrt zum Kunden (Servicegang, Wegpauschale)')+'<div class="salgrp">Arbeiten</div>';
  for(var i=1;i<=n;i++)h+=zeile('sa_a'+i,i===1?saBeispiel():'');
  h+=(n<SA_N?'<button type="button" class="linkadd" data-act="sa-zeile">+ Weitere Zeile</button>':'')+
    '<div class="salvors"><span class="lab">Antippen setzt die Arbeit in die nächste freie Zeile</span><div class="seg">'+saVorschlaege().map(function(t){
      return '<button type="button" class="chip" data-act="sa-vors" data-v="'+esc(t)+'" aria-pressed="'+saHat(f,t)+'">'+esc(t)+'</button>'}).join('')+'</div></div>'+
    fix('sa_test','Allgemeine Funktionskontrolle und Testlauf durchgeführt')+
    '<div class="saueber">'+fix('sa_ueber','Funktionstüchtig übergeben')+'<label class="fld"><span class="lab">Visum</span><input data-k="sa_visum" value="'+esc(f.sa_visum!=null?f.sa_visum:(f.techniker||''))+'" placeholder="Name oder Kürzel" autocomplete="off"></label></div>'+
    '<span class="fhint" style="margin-top:10px">Häkchen heisst erledigt. '+(saBegonnen(e)?'Neu geschriebene Zeilen bekommen das Häkchen automatisch.':'Vorbereitete Zeilen bleiben offen, bis sie vor Ort abgehakt werden.')+'</span></div>';
  return h}
function saMatHTML(e){
  return '<div class="samat"><span class="lab">Fest auf dem Formular</span>'+SA_WS.map(function(w){var r=saPreset(e,w[0]);
      return '<label class="samat-r"><span>'+esc(w[1])+'</span><input data-saws="'+w[0]+'" inputmode="decimal" value="'+esc(r&&num(r.menge)>0?r.menge:'')+'" autocomplete="off" aria-label="'+esc(w[1])+' in Metern"><span class="samat-u">m</span></label>'}).join('')+
    '<button type="button" class="check" data-act="sa-klein" aria-pressed="'+!!saKlein(e)+'"><span class="box">'+I.check+'</span><span>Kleinmaterial</span></button></div>'}
function saEndeHTML(e){var f=e.f||{},folge=f.sa_folge_ja===true,fe=f.sa_folge_eid?rec(f.sa_folge_eid):null;
  function seg(act,pre){return '<div class="seg">'+[['ja','JA'],['nein','NEIN']].map(function(o){return '<button type="button" data-act="'+act+'" data-v="'+o[0]+'" aria-pressed="'+(f[pre+o[0]]===true)+'">'+o[1]+'</button>'}).join('')+'</div>'}
  var h='<div class="grp"><span class="lab">Fertiggestellt?</span>'+seg('sa-fertig','sa_fertig_')+
    (f.sa_fertig_ja===true?'<span class="fhint" style="margin-top:8px">'+(e.schliesstAuftrag?'Beim Abschliessen wird auch der Auftrag abgeschlossen. Dann folgt die Rechnung.':'Der Auftrag bleibt offen, weil ein Folgetermin nötig ist.')+'</span>':'')+'</div>';
  if(f.sa_fertig_nein===true)h+='<div class="stack">'+fieldHTML(e,{k:'sa_grund',l:'Grund wieso NEIN',type:'area',rows:2,noDash:1})+'</div>';
  h+='<div class="grp"><span class="lab">Folgetermin nötig?</span>'+seg('sa-folge','sa_folge_');
  if(folge){
    if(fe)h+='<div class="note" style="margin:12px 0 0">Eingetragen: '+esc(egBez(fe))+(fe.termin&&fe.termin.datum?' am '+esc(terminLabel(fe)):'')+'.</div>';
    else h+='<div class="grid termgrid" style="margin-top:12px"><label class="fld"><span class="lab">Datum</span><input type="date" data-k="sa_folge_datum" value="'+esc(f.sa_folge_datum||'')+'"></label><label class="fld"><span class="lab">Zeit</span><input type="time" data-k="sa_folge_zeit" value="'+esc(f.sa_folge_zeit||'')+'"></label></div>'+
      '<div class="actions" style="margin-top:10px"><button type="button" class="btn" data-act="sa-folge-neu">'+I.cal+'Folgetermin eintragen</button></div><span class="fhint">Mit Datum trägt die App den Folgetermin spätestens beim Abschliessen ein.</span>';
  }
  return h+'</div>'}
var SA_ITEM={sakopf:saKopfHTML,sajn:saJnHTML,saerg:saErgHTML,sakv:saKvHTML,sazeit:saZeitHTML,salist:saListHTML,samat:saMatHTML,saende:saEndeHTML};
var itemHTMLV132=itemHTML;
itemHTML=function(e,it){if(it&&it.type&&SA_ITEM[it.type])return itemOn(it,e.f||{})?SA_ITEM[it.type](e,it):'';return itemHTMLV132.apply(this,arguments)};
/* Abschnitt erledigt? Die eigenen Elemente zählen mit */
var sectionFilledV132=sectionFilled;
sectionFilled=function(e,sec){var r=sectionFilledV132(e,sec);if(r||!e||e.type!=='SF'||!sec)return r;
  if(sec.id==='zeit'){var z=saZeilen(e);return (z.v.some(function(x){return x.x})||z.a.some(function(x){return x.x})||z.test||z.ueber||saVorMin(e)>0||!!saKlein(e)||(e.rows||[]).some(function(r){return r.preset&&!saRowLeer(r)}))?'filled':''}
  return ''};
/* Kein Strich in leeren Feldern: auf dem Papier bleiben sie leer */
var fillDashesV132=fillDashes;
fillDashes=function(e){if(e&&e.type==='SF')return 0;return fillDashesV132.apply(this,arguments)};
/* Beim Öffnen übernehmen, was die App inzwischen weiss */
var renderEinsatzV132=renderEinsatz;
renderEinsatz=function(){var e=E();if(e&&e.type==='SF'){try{sfAuto(e);sfSync(e)}catch(err){console.warn(err)}}return renderEinsatzV132.apply(this,arguments)};
var neuerEinsatzV132=neuerEinsatz;
neuerEinsatz=function(a,type){var e=neuerEinsatzV132.apply(this,arguments);if(e&&e.type==='SF'){try{sfAuto(e)}catch(err){console.warn(err)}}return e};
/* Abschliessen: Folgetermin eintragen, wenn gewünscht und noch nicht geschehen */
var abschlussOkV132=abschlussOk;
abschlussOk=function(){var e=E();if(e&&e.type==='SF'){try{sfSync(e);if(!laeuft(e))sfFolgeNeu(e,false)}catch(err){console.warn(err)}}return abschlussOkV132.apply(this,arguments)};
var abschlussDialogV132=abschlussDialog;
abschlussDialog=function(){var r=abschlussDialogV132.apply(this,arguments),e=E();
  try{var f=e&&e.type==='SF'?(e.f||{}):null,ft=$('#scrim .foot');
    if(f&&ft&&f.sa_folge_ja===true&&!(f.sa_folge_eid&&rec(f.sa_folge_eid))){var p=document.createElement('p');p.className='hint';
      p.textContent=f.sa_folge_datum?'Der Folgetermin am '+fmtDate(f.sa_folge_datum)+(f.sa_folge_zeit?', '+f.sa_folge_zeit:'')+' wird eingetragen.':'Folgetermin nötig, aber noch ohne Datum. Er wird nicht eingetragen.';ft.parentNode.insertBefore(p,ft)}}catch(err){console.warn(err)}
  return r};

/* ---------- Ein Punkt «Servicegang» ---------- */
var SG_WAHL=[['SF','clip','Service-Auftrag jetzt','Das gewohnte Formular: vor Ort ausfüllen, abhaken, der Kunde unterschreibt.'],
  ['termin','cal','Servicegang vorbereiten','Mit Termin. Das Formular vorab ausfüllen und vor Ort ergänzen.'],
  ['SR','sliders','Ausführlich mit Fehlersuche','Serviceeinsatz mit Diagnose-Schritten und Netzwerk.'],
  ['WR','wrench','Werkstattreparatur','Gerät in der Werkstatt, ohne Anfahrt.'],
  ['IA','speaker','Installation','Installation und Übergabe beim Kunden.']];
function sgWahlDialog(a){var nf=!a;
  openDialog('<h2>Servicegang</h2><p>'+(nf?'Jetzt beginnen oder mit Termin vorbereiten?':'Neuer Servicegang'+(a.nr?' für '+esc(a.nr):'')+'. Jetzt beginnen oder mit Termin vorbereiten?')+'</p><div class="tiles sgwahl">'+
    SG_WAHL.map(function(o){var attr=nf?'data-act="nf-kind" data-k="'+o[0]+'"':(o[0]==='termin'?'data-act="add-termin"':'data-act="add-e" data-type="'+o[0]+'"');
      return '<button class="tile" '+attr+'>'+I[o[1]]+'<b>'+o[2]+'</b><span>'+o[3]+'</span></button>'}).join('')+'</div>'+
    '<div class="foot">'+(nf?'<button class="btn" data-act="nf-zurueck">Zurück</button>':'<button class="btn" data-act="dlg-close">Abbrechen</button>')+'</div>');
}
function saNotizLab(){var sf=(NF&&NF.type)==='SF';['nfTextLab','tNotizLab'].forEach(function(id){var el=document.getElementById(id);if(el)el.textContent=sf?SA_NOTIZ_LAB:'Notiz (intern)'})}

/* ---------- Klicks und Eingaben ---------- */
document.addEventListener('click',function(ev){
  var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||b.disabled||!Auth.unlocked)return;
  var act=b.dataset.act;
  if(act==='nf-sg'){sgWahlDialog(null);return}
  if(act==='nf-zurueck'){newDialog(NF.kundeId);return}
  if(act==='sg-wahl'){var wa=rec(b.dataset.aid)||A();if(wa)sgWahlDialog(wa);return}
  if(act==='nf-kind'||act==='add-e'||act==='nf-type'){var fv=b.dataset.k||b.dataset.type||b.dataset.v;if(fv==='SF'||fv==='SR')lsSet('servicemappe.sgForm',fv);if(act==='nf-type')saNotizLab();return}
  if(S.view!=='einsatz')return;var e=E();if(!e||e.type!=='SF')return;var a=auftragOf(e),f=e.f||(e.f={});
  switch(act){
    case 'opt':{var k=b.dataset.k||'';if(/^sa_/.test(k)){if(k==='sa_fahrt'&&e.zeit&&e.zeit.anf){e.zeit.anf.keine=f.sa_fahrt!==true;touch(e,{keepStatus:true})}sfSync(e)}break}
    case 'sa-nr':if(a&&!a.nr){a.nr=naechsteNr();a.nrAt=Date.now();touch(a,{meta:true});rr();renderCaseBar()}break;
    case 'sa-kva':{if(!a)break;var bk=abrOf(a);if(bk.kva)abrSet(a,{kva:false});else abrSet(a,{art:'rechnung',kva:true});rr();break}
    case 'sa-abr':{if(!a)break;var bv=b.dataset.v,ba=abrOf(a);abrSet(a,{art:ba.art===bv?'rechnung':bv});rr();break}
    case 'sa-zeile':{f.sa_n=Math.min(SA_N,saSichtbar(f)+1);var nz=f.sa_n;touch(e,{keepStatus:true,meta:true});rr();setTimeout(function(){var el=document.querySelector('[data-k="sa_a'+nz+'"]');if(el)el.focus()},30);break}
    case 'sa-vors':{var t=b.dataset.v||'';if(saHat(f,t)){toast('Steht schon in der Liste.');break}
      var frei=0;for(var i=1;i<=SA_N;i++){if(!String(f['sa_a'+i]||'').trim()){frei=i;break}}
      if(!frei){toast('Alle Zeilen sind belegt.');break}
      f['sa_a'+frei]=t;f['sa_a'+frei+'_x']=saBegonnen(e);if(frei>=saSichtbar(f))f.sa_n=Math.min(SA_N,frei+1);touch(e);sfSync(e);rr();break}
    case 'sa-klein':{var kz=saKlein(e);if(kz)e.zusatz=(e.zusatz||[]).filter(function(z){return z!==kz});else{e.zusatz=e.zusatz||[];e.zusatz.push({text:'Kleinmaterial',preis:'',mw:'inkl',sa:'klein'})}touch(e);rr();break}
    case 'sa-fertig':case 'sa-folge':{var pre=act==='sa-fertig'?'sa_fertig_':'sa_folge_',v=b.dataset.v,on=f[pre+v]===true;f[pre+'ja']=false;f[pre+'nein']=false;if(!on)f[pre+v]=true;
      sfSchliesst(e);touch(e);rr();break}
    case 'sa-folge-neu':{if(sfFolgeNeu(e,true))rr();break}
    case 'schliesst':case 'schliesst-dlg':if(e.schliesstAuftrag&&f.sa_fertig_ja!==true){f.sa_fertig_ja=true;f.sa_fertig_nein=false;touch(e,{keepStatus:true})}break;
  }
});
document.addEventListener('input',function(ev){var t=ev.target,d=t&&t.dataset;if(!d||!Auth.unlocked||S.view!=='einsatz')return;var e=E();if(!e||e.type!=='SF')return;
  if(d.sakul!=null){var a=auftragOf(e);if(a){var ab=abrFix(a);ab.k=ab.k||{};ab.k.grund=t.value;touch(a)}return}
  if(d.k==='sa_max'&&String(t.value).trim()&&e.f.sa_max_x!==true){e.f.sa_max_x=true;var bm=t.parentNode&&t.parentNode.querySelector('[data-k="sa_max_x"]');if(bm)bm.setAttribute('aria-pressed','true');touch(e)}
  if(d.k&&/^sa_[av]\d+$/.test(d.k)){if(String(t.value).trim()&&e.f[d.k+'_x']===undefined&&saBegonnen(e)){e.f[d.k+'_x']=true;var bx=t.parentNode&&t.parentNode.querySelector('.salbox');if(bx)bx.setAttribute('aria-pressed','true')}sfSync(e)}
});
document.addEventListener('change',function(ev){var t=ev.target,d=t&&t.dataset;if(!d||!Auth.unlocked||S.view!=='einsatz')return;var e=E();if(!e||e.type!=='SF')return;
  if(d.savor!=null){if(saVorSetzen(e,t.value)){var ve=saVorEintrag(e);t.value=ve?fmtHM(+ve.min||0):'';var tb=document.querySelector('.satab tbody');if(tb)tb.innerHTML=saZeitRowsHTML(e)}return}
  if(d.saws){saWsSetzen(e,d.saws,t.value);return}
});

/* ---------- Formular als PDF: Vorderseite und Rückseite wie auf Papier ---------- */
function sfInput(e){
  try{sfSync(e)}catch(err){}
  var a=auftragOf(e)||{},k=kView(kundeOf(a))||{},f=e.f||{},t=e.termin||{},b=abrOf(a),sg=e.signer||{};
  var dat=t.datum||f.datum||'',zt=t.zeit||f.zeit||'';
  var name=[k.vorname,k.nachname].filter(Boolean).join(' '),firma=String(k.firma||'').trim(),anr=k.anrede&&k.anrede!=='Firma'?k.anrede:'';
  var kl=(k.anrede==='Firma'||(!name&&firma))?[firma,name]:[anr,name,firma];
  kl=kl.concat([k.strasse,[k.plz,k.ort].filter(Boolean).join(' ')]).map(function(s){return String(s||'').trim()}).filter(Boolean);
  var free=[],ws={};
  (e.rows||[]).forEach(function(r){if(r.preset){if(!saRowLeer(r))ws[r.preset]=r;return}if(!String(r.bezeichnung||r.artnr||'').trim())return;free.push(r)});
  function preis(r){return (!r.unbekannt&&String(r.preis||'').trim()&&!isNaN(num(r.preis)))?chf(num(r.preis)):''}
  var kz=saKlein(e),z=saZeilen(e),sigOk=!!(e.sig&&e.sig.kunde);
  var line=[sg.name,sg.ort].filter(function(x){return x&&String(x).trim()}).join(', ');
  if(!sigOk&&e.ohneSig)line='Ohne Unterschrift des Kunden – vermerkt am '+fmtDate(isoOf(e.ohneSig.at));
  function jn(p){return f[p+'_ja']===true?'ja':(f[p+'_nein']===true?'nein':'')}
  return {type:'SF',lang:aLang(a),form:'SA-01',nr:a.nr||'',lauf:e.lauf||1,bez:egBez(e),firma:firmaName(),
    kopf:{bearbeiter:f.sa_bearbeiter||'',annahme:fmtDate(f.sa_annahme||''),telP:k.festnetz||'',telG:'',mobil:k.mobil||'',termin:dat?saDatumLang(dat):'',
      zeit:zt?zt+' Uhr'+(f.sa_zeit_bis?' bis '+f.sa_zeit_bis+' Uhr':''):'',tech1:f.techniker&&f.techniker!=='–'?f.techniker:'',tech2:f.techniker2||persTech2(e,f.techniker)},
    kunde:{nr:k.kundenNr||'',zeilen:kl},
    geraet:{marke:f.sa_marke||'',typ:f.geraet_typ||'',bez:f.geraet_modell||'',sn:f.geraet_serie||'',garantie:fmtDate(f.sa_garantie||garantieBis(b)||''),spez:f.sa_spezielles||'',
      zub:f.zubehoer||'',bem:f.bemerkungen||'',notizen:f.sa_notizen||''},
    besp:{jn:jn('sa_besp'),text:f.sa_besp_text||''},
    erg:{sg:saErgNr(e),r1:jn('sa_erg1'),r2:jn('sa_erg2'),marke:f.sa_erg_marke||'',modell:f.sa_erg_modell||'',snr:f.sa_erg_snr||'',zub:f.sa_erg_zub||''},
    zustand:SA_ZUSTAND.map(function(o){return f[o[0]]===true}),
    kosten:{kv:!!b.kva,gebuehr:kvGebuehrFuer(a)||0,maxX:abrMaxX(a,f),max:abrMaxBetrag(a,f),kvbez:abrKvBezahlt(a,f),garantie:b.art==='garantie',garverl:b.art==='garantie'&&!!b.garverl,kulanz:b.art==='kulanz',kulanzBem:(b.k&&b.k.grund)||''},
    zeiten:saZeitZeilen(e),arb:z,
    mat:{free:free.map(function(r){return {anz:[String(r.menge||'').trim(),String(r.einheit||'').trim()].filter(Boolean).join(' '),mat:[r.bezeichnung,r.artnr?'Art.-Nr. '+r.artnr:''].filter(Boolean).join(' · '),preis:preis(r)}}),
      ws:SA_WS.map(function(w){var r=ws[w[0]];return {anz:r?String(r.menge).trim():'',preis:r?preis(r):''}}),klein:{x:!!kz,preis:kz?preis(kz):''}},
    ende:{fertig:jn('sa_fertig'),grund:f.sa_grund||'',folge:jn('sa_folge'),folgeDatum:fmtDate(f.sa_folge_datum||''),folgeZeit:f.sa_folge_zeit||''},
    sig:{png:sigOk?e.sig.kunde.png:null,datum:fmtDate(sg.datum||(sigOk?isoOf(e.sig.kunde.at):'')),line:line,ohne:!sigOk&&!!e.ohneSig},
    sigText:sigSatz(e,SCHEMA.SF),closed:!!e.schliesstAuftrag,
    meta:{title:'Service-Auftrag',form:'SA-01',nrLabel:'Service-Auftrag Nr.',nr:a.nr||'',kunde:kName(k)}};
}
async function buildServiceAuftragPdf(inp){if(inp.lang&&inp.lang!=='de')setDocLg(inp.lang);
  var P=PDFLib,doc=await P.PDFDocument.create(),hv=await doc.embedFont(P.StandardFonts.Helvetica),hb=await doc.embedFont(P.StandardFonts.HelveticaBold);
  var W=595.28,H=841.89,L=46,R=W-46,clean=pdfCleaner(hv);
  var INK=P.rgb(0.07,0.07,0.07),BLUE=P.rgb(0.05,0.2,0.55),RED=P.rgb(0.8,0.17,0.15),GREY=P.rgb(0.42,0.42,0.42),LN=P.rgb(0.18,0.18,0.18),LT=P.rgb(0.55,0.55,0.55);
  var pg=null,pages=[];
  function neu(){pg=doc.addPage([W,H]);pages.push(pg);return pg}
  function F(o){return o&&o.b?hb:hv}
  function cut(s,f,size,w){if(f.widthOfTextAtSize(s,size)<=w)return s;while(s.length>1&&f.widthOfTextAtSize(s+'...',size)>w)s=s.slice(0,-1);return s.replace(/\s+$/,'')+'...'}
  /* Text mit Grundlinie «top» Punkte unter dem oberen Rand. fit: Breite, erst kleiner, dann gekürzt */
  function T(s,x,top,o){o=o||{};s=clean(s==null?'':String(s)).replace(/\n+/g,' ');if(!s)return 0;var f=F(o),size=o.s||10;
    if(o.fit){while(size>(o.min||6.5)&&f.widthOfTextAtSize(s,size)>o.fit)size=Math.round((size-0.25)*100)/100;s=cut(s,f,size,o.fit)}
    var w=f.widthOfTextAtSize(s,size),xx=o.right?x-w:(o.mid?x-w/2:x);
    pg.drawText(s,{x:xx,y:H-top,size:size,font:f,color:o.c||INK});
    if(o.u)pg.drawLine({start:{x:xx,y:H-top-1.6},end:{x:xx+w,y:H-top-1.6},thickness:0.6,color:o.c||INK});
    return w}
  /* Mehrzeilig in fester Höhe: so gross wie möglich, höchstens n Zeilen */
  function TW(s,x,top,w,n,o){o=o||{};s=clean(s==null?'':String(s));if(!String(s).trim())return 0;var f=F(o),size=o.s||10,min=o.min||6.5,ls;
    for(;;){ls=pdfWrap(f,s,size,w).filter(function(l,i,arr){return l!==''||i<arr.length-1});if(ls.length<=n||size<=min)break;size=Math.round((size-0.25)*100)/100}
    if(ls.length>n){ls=ls.slice(0,n);ls[n-1]=cut(ls[n-1]+' ...',f,size,w)}
    var lh=o.lh||size*1.18;ls.forEach(function(l,i){if(l)pg.drawText(l,{x:x,y:H-top-i*lh,size:size,font:f,color:o.c||INK})});return ls.length}
  function hl(x1,x2,top,th,c){pg.drawLine({start:{x:x1,y:H-top},end:{x:x2,y:H-top},thickness:th||0.6,color:c||LN})}
  function vl(x,t1,t2,th,c){pg.drawLine({start:{x:x,y:H-t1},end:{x:x,y:H-t2},thickness:th||0.6,color:c||LN})}
  function kreuz(cx,cy,r){pg.drawLine({start:{x:cx-r,y:cy-r},end:{x:cx+r,y:cy+r},thickness:1.3,color:BLUE});pg.drawLine({start:{x:cx-r,y:cy+r},end:{x:cx+r,y:cy-r},thickness:1.3,color:BLUE})}
  /* Kreis bzw. Kästchen auf Höhe einer Textzeile (Grundlinie top) */
  function kreis(x,top,on){var cy=H-top+3.4;pg.drawCircle({x:x,y:cy,size:4.6,borderWidth:0.9,borderColor:LN});if(on)kreuz(x,cy,3)}
  function kast(x,top,on,sz){sz=sz||9;var y=H-top-1.2;pg.drawRectangle({x:x,y:y,width:sz,height:sz,borderWidth:0.9,borderColor:LN});if(on)kreuz(x+sz/2,y+sz/2,sz/2-1.8)}
  var K=inp.kopf||{},G=inp.geraet||{},KO=inp.kosten||{},E2=inp.erg||{},A=inp.arb||{v:[],a:[]},M=inp.mat||{free:[],ws:[],klein:{}},EN=inp.ende||{},SG=inp.sig||{};

  /* ===== Seite 1: Vorderseite ===== */
  neu();
  var tw=T('Service-Auftrag Nr. ',L,62,{b:1,s:17});
  if(inp.nr)T(inp.nr,L+tw,62,{b:1,s:17,c:BLUE});else hl(L+tw,L+tw+120,64,0.6,LT);
  var VX=L+112,CX=340,top=92,st=14;
  [['Bearbeiter',K.bearbeiter],['Annahme',K.annahme],['Telefon Privat',K.telP],['Telefon Geschäft',K.telG],['Mobile',K.mobil],['Termin',K.termin,1],['Zeit',K.zeit],['Techniker 1',K.tech1],['Techniker 2',K.tech2]].forEach(function(r,i){
    var y=top+i*st;T(r[0],L,y,{b:r[2],s:10});T(r[1],VX,y,{b:r[2],s:10,c:BLUE,fit:CX-VX-12})});
  T('Kunden Nr.',CX,top,{s:10});T((inp.kunde||{}).nr,CX+66,top,{s:10,c:BLUE,fit:R-CX-66});
  ((inp.kunde||{}).zeilen||[]).slice(0,6).forEach(function(s,i){T(s,CX,top+18+i*14.5,{b:1,s:11,c:BLUE,fit:R-CX})});
  hl(L,R,top+8*st+16,0.9);
  /* Gerät und Auftrags-Notizen */
  var gt=top+8*st+36,gy=gt;
  [['Marke',G.marke,1],['Gerät / Typ',G.typ,1],['Bezeichnung',G.bez,2],['Serien Nr.',G.sn,2],['Garantie bis',G.garantie,1],['Spezielles',G.spez,1]].forEach(function(r){
    T(r[0],L,gy,{s:10});var n=TW(r[1],VX,gy,CX-VX-14,r[2],{s:10,min:7,c:BLUE,lh:11});gy+=Math.max(15,n>1?n*11+4:15)});
  T('Auftrags-Notizen',CX,gt,{b:1,s:10,u:1});
  var nn=TW(G.notizen,CX,gt+16,R-CX,7,{s:9.5,min:7,c:BLUE,lh:11.4});
  var y=Math.max(gy+6,gt+16+nn*11.4+8);
  T('Zubehör',L,y,{s:10});var zn=TW(G.zub,VX,y,R-VX,2,{s:10,min:7,c:BLUE,lh:11.5});y+=Math.max(15,zn*11.5+4);
  T('Bemerkungen',L,y,{s:10,c:RED});var bn=TW(G.bem,VX,y,R-VX,2,{s:10,min:7,c:RED,lh:11.5});y+=Math.max(15,bn*11.5+4);
  /* Ab hier feste Abstände; werden die Angaben oben länger, rückt der Rest etwas zusammen (Unterschrift bleibt auf Seite 1) */
  var q=Math.min(1,(H-38-y)/417);function d(v){return v*q}
  y+=d(12);
  /* Besprochen */
  T('Installation / Fehlersymptome mit dem Kunden',L,y,{b:1,s:10.5,u:1});
  var bw=T('besprochen / angesehen',L,y+d(14),{b:1,s:10.5,u:1}),jx=L+bw+22,B=inp.besp||{};
  kreis(jx,y+d(14),B.jn==='ja');T('JA',jx+8,y+d(14),{s:9.5});kreis(jx+34,y+d(14),B.jn==='nein');T('NEIN',jx+42,y+d(14),{s:9.5});
  var ly=y+d(36);[0,1,2].forEach(function(i){hl(L,R,ly+i*d(21)+2.5,0.5,LT)});
  TW(B.text,L+2,ly,R-L-4,3,{s:10,min:7.5,c:BLUE,lh:d(21)});
  y=ly+2*d(21)+d(18);hl(L,R,y,0.9);
  /* Ersatzgerät */
  y+=d(18);var JX=L+190,NX=L+224,RX=L+330;
  T('Ersatzgerät:',L,y,{b:1,s:10.5,u:1});T('JA',JX,y,{b:1,s:10,mid:1});T('NEIN',NX,y,{b:1,s:10,mid:1});
  [[1,'Servicegang 1 <--',E2.r1],[2,'Servicegang 2 -->',E2.r2]].forEach(function(r,i){var yy=y+d(17+i*16);kreis(L+5,yy,E2.sg===r[0]);T(r[1],L+14,yy,{s:10});kreis(JX,yy,r[2]==='ja');kreis(NX,yy,r[2]==='nein')});
  [['Marke:',E2.marke],['Modell:',E2.modell],['SNr:',E2.snr],['Zubehör:',E2.zub]].forEach(function(r,i){var yy=y+d(i*16);T(r[0],RX,yy,{s:10,right:1});hl(RX+4,R,yy+2,0.5,LT);T(r[1],RX+8,yy,{s:9.5,c:BLUE,fit:R-RX-10})});
  /* Zustand */
  y+=d(4*16+12);T('Zustand der Geräte:',L,y,{s:10,u:1});
  var ZU=inp.zustand||[],ZL=SA_ZUSTAND.map(function(o){return o[1]}),ZP=[[0,0,0],[1,0,1],[2,1,0],[3,1,1],[4,2,0],[5,2,1],[6,2,2]];
  ZP.forEach(function(p){var x=L+138+p[1]*118,yy=y+d(p[2]*15);kreis(x,yy,!!ZU[p[0]]);T(ZL[p[0]],x+9,yy,{s:10})});
  /* Kosten */
  y+=d(3*15+12);var ko=[[KO.kv,'Kostenvoranschlag / Umtriebskosten / Bearbeitungsgebühren: CHF '+(KO.gebuehr>0?chf(KO.gebuehr).replace(/\.00$/,'.--')+' inkl. MwSt':'')],
    [KO.maxX,'Reparieren bis max CHF'],[KO.kvbez,'Kostenvoranschlag bezahlt'],[KO.garantie,'Garantiereparatur / Nachbesserung'+(KO.garverl?' (verlängert)':'')],[KO.kulanz,'Kulanz / Austausch: Bemerkungen']];
  ko.forEach(function(r,i){var yy=y+d(i*16),w=0;kreis(L+5,yy,!!r[0]);w=T(r[1],L+16,yy,{s:10,fit:R-L-16});
    if(i===0&&!(KO.gebuehr>0))hl(L+18+w,L+18+w+60,yy+2,0.5,LT);
    if(i===1){hl(L+20+w,L+20+w+110,yy+2,0.5,LT);T(KO.max,L+24+w,yy,{s:10,c:BLUE,fit:104})}
    if(i===4)T(KO.kulanzBem,L+22+w,yy,{s:9.5,c:BLUE,fit:R-L-22-w})});
  y+=d(4*16+14);hl(L,R,y,0.9);
  /* Bestätigung und Unterschrift */
  y+=d(18);T(inp.sigText,L,y,{s:10,fit:R-L,min:8});
  y+=d(24);T('Datum:',L,y,{s:10});T(SG.datum,L+70,y,{s:10,c:BLUE});
  var uy=y+d(26),ux=L+70,uw=250;T('Unterschrift:',L,uy,{s:10});hl(ux+90,ux+90+uw,uy+2,0.6,LN);
  if(SG.png){try{var img=await doc.embedPng(SG.png),sc=Math.min(uw/img.width,44/img.height),iw=img.width*sc,ih=img.height*sc;pg.drawImage(img,{x:ux+96,y:H-uy-1,width:iw,height:ih})}catch(err){console.warn(err)}}
  if(SG.line)T(SG.line,ux+92,uy+12,{s:7.5,c:GREY,fit:uw});

  /* ===== Seite 2: Rückseite ===== */
  neu();
  hl(L-8,R+8,52,1.1);
  var TX=L+8,TR=R-8,TC=[TX,TX+128,TX+256,TX+372,TR],tt=64,th=21,ZT=inp.zeiten||[];
  pg.drawRectangle({x:TX,y:H-(tt+th*5),width:TR-TX,height:th*5,borderWidth:0.8,borderColor:LN});
  for(var r0=1;r0<5;r0++)hl(TX,TR,tt+r0*th,r0===1?0.8:0.5,r0===1?LN:LT);
  TC.slice(1,4).forEach(function(x){vl(x,tt,tt+th*5,0.6)});
  ['Datum','Vorarbeit in hh:mm','Zeit vor Ort','Techniker'].forEach(function(s,i){T(s,TC[i]+6,tt+14.5,{b:1,s:9.5})});
  for(var zi=0;zi<4;zi++){var zr=ZT[zi];if(!zr)continue;var yy=tt+th*(zi+1)+14.5;T(zr.datum,TC[0]+6,yy,{s:9.5,c:BLUE});T(zr.vor,TC[1]+6,yy,{s:9.5,c:BLUE});T(zr.ort,TC[2]+6,yy,{s:9.5,c:BLUE});T(zr.tech,TC[3]+6,yy,{s:9.5,c:BLUE,fit:TC[4]-TC[3]-10})}
  /* Ausgeführte Arbeiten und Material */
  var at=tt+th*5+40,M0=L+262,M1=M0+44,M2=R-56,M3=R,LX=L+20,LR=M0-8;
  T('Ausgeführte Arbeiten:',L+26,at,{b:1,s:11});T('Anz./Einh.',M0+22,at,{b:1,s:8.5,mid:1});T('Verwendetes Material',M1+6,at,{b:1,s:9});T('Preis/Stk',M3-4,at,{b:1,s:9,right:1});
  hl(L-4,R,at+7,0.9);
  var RT=at+16,RH=22.2,NR=22;
  vl(LX,RT,RT+NR*RH,0.6);
  for(var ri=0;ri<NR;ri++){hl(LX,ri===NR-1?R:LR,RT+(ri+1)*RH,0.5,LT)}
  pg.drawRectangle({x:M0,y:H-(RT+20*RH),width:M3-M0,height:20*RH,borderWidth:0.8,borderColor:LN});
  for(var mi=1;mi<20;mi++)hl(M0,M3,RT+mi*RH,0.5,LT);
  [M1,M2].forEach(function(x){vl(x,RT,RT+20*RH,0.6)});
  function zeile(i,on,text,pre){var bt=RT+i*RH,base=bt+RH-7;kast(L+1,base,on);var x=LX+7,w=LR-x;
    if(pre){var pw=T(pre,x,base,{s:9});x+=pw+4;w-=pw+4}
    if(text){var f=hv,s=clean(text),size=9;while(size>7&&f.widthOfTextAtSize(s,size)>w)size=Math.round((size-0.25)*100)/100;
      if(f.widthOfTextAtSize(s,size)<=w)pg.drawText(s,{x:x,y:H-base,size:size,font:f,color:BLUE});else TW(s,x,bt+9,w,2,{s:7,min:6,c:BLUE,lh:8.2})}}
  var V=A.v||[],WA=A.a||[];
  zeile(0,!!(V[0]&&V[0].x),V[0]?V[0].t:'','Vorarbeiten:');zeile(1,!!(V[1]&&V[1].x),V[1]?V[1].t:'');zeile(2,!!(V[2]&&V[2].x),V[2]?V[2].t:'');
  zeile(3,!!A.fahrt,'');T('Fahrt zum Kunden (Servicegang, Wegpauschale)',LX+7,RT+3*RH+RH-7,{s:9});
  for(var wi=0;wi<16;wi++){var wz=WA[wi];zeile(4+wi,!!(wz&&wz.x),wz?wz.t:'')}
  zeile(20,!!A.test,'');T('Allgemeine Funktionskontrolle und Testlauf durchgeführt',LX+7,RT+20*RH+RH-7,{s:9});
  zeile(21,!!A.ueber,'');var vw=T('Funktionstüchtig übergeben (Visum ',LX+7,RT+21*RH+RH-7,{s:9});var vv=A.visum?T(A.visum,LX+7+vw,RT+21*RH+RH-7,{s:9,c:BLUE,fit:200}):0;T(' ):',LX+7+vw+vv+(vv?0:40),RT+21*RH+RH-7,{s:9});
  /* Material: 16 freie Zeilen, 3 × Wellschlauch, Kleinmaterial */
  var FR=M.free||[],beiblatt=FR.length>16,FZ=beiblatt?FR.slice(0,15):FR;
  function mzeile(i,anz,mat,pr,anzRight){var bt=RT+i*RH,base=bt+RH-7;
    if(anz)T(anz,anzRight?M1-4:M0+(M1-M0)/2,base,{s:8.5,c:BLUE,fit:M1-M0-6,right:!!anzRight,mid:!anzRight});
    if(mat)TW(mat,M1+5,(clean(mat).length>34?bt+9:base),M2-M1-9,2,{s:8.5,min:6.5,c:BLUE,lh:8.6});
    if(pr)T(pr,M3-4,base,{s:8.5,c:BLUE,right:1,fit:M3-M2-8})}
  FZ.forEach(function(r,i){mzeile(i,r.anz,r.mat,r.preis)});
  if(beiblatt)T('Weitere '+(FR.length-15)+' Positionen: Beiblatt Seite 3',M1+5,RT+15*RH+RH-7,{s:8,c:GREY,fit:M2-M1-9});
  SA_WS.forEach(function(w,i){var row=16+i,bt=RT+row*RH,base=bt+RH-7,mw=(M.ws||[])[i]||{};T('m',M1-5,base,{s:9,right:1});if(mw.anz)T(String(mw.anz).replace('.',DZ()),M1-14,base,{s:9,c:BLUE,right:1,fit:28});T(w[1],M1+5,base,{s:9});if(mw.preis)T(mw.preis,M3-4,base,{s:8.5,c:BLUE,right:1})});
  (function(){var bt=RT+19*RH,base=bt+RH-7,kl=M.klein||{};kast(M0+(M1-M0)/2-4.5,base,!!kl.x);T('Kleinmaterial',M1+5,base,{s:9});if(kl.preis)T(kl.preis,M3-4,base,{s:8.5,c:BLUE,right:1})})();
  /* Fertiggestellt */
  var ft=RT+NR*RH+16,fh=50,FX=L+8,DX=L+196;
  pg.drawRectangle({x:FX,y:H-(ft+fh),width:R-8-FX,height:fh,borderWidth:0.9,borderColor:LN});vl(DX,ft,ft+fh,0.9);
  T('Fertiggestellt?',FX+6,ft+17,{b:1,s:10});T('JA',DX-36,ft+17,{b:1,s:10,right:1});kast(DX-28,ft+17,EN.fertig==='ja',10);T('NEIN',DX-36,ft+36,{b:1,s:10,right:1});kast(DX-28,ft+36,EN.fertig==='nein',10);
  var gw=T('Grund wieso NEIN: ',DX+8,ft+17,{s:10});TW(EN.grund,DX+8+gw,ft+17,R-16-DX-8-gw,2,{s:9.5,min:7,c:BLUE,lh:10.5});
  var fw=T('Folgetermin nötig?',DX+8,ft+40,{s:10}),fx=DX+8+fw+14;
  kast(fx,ft+40,EN.folge==='ja');T('JA',fx+12,ft+40,{s:9.5});kast(fx+32,ft+40,EN.folge==='nein');T('NEIN',fx+44,ft+40,{s:9.5});
  if(EN.folge==='ja'&&EN.folgeDatum)T('am '+EN.folgeDatum+(EN.folgeZeit?', '+EN.folgeZeit+' Uhr':''),fx+76,ft+40,{s:9.5,c:BLUE,fit:R-16-fx-76});

  /* ===== Seite 3: Beiblatt Material (nur bei mehr als 16 Positionen) ===== */
  if(beiblatt){neu();T('Service-Auftrag Nr. '+(inp.nr||''),L,62,{b:1,s:15});T('Beiblatt Material · '+inp.bez,L,80,{s:10,c:GREY});
    var by=110;T('Anz./Einh.',L,by,{b:1,s:9});T('Verwendetes Material',L+80,by,{b:1,s:9});T('Preis/Stk',R,by,{b:1,s:9,right:1});hl(L,R,by+6,0.8);by+=22;
    FR.slice(15).forEach(function(r){if(by>H-60){neu();by=70}T(r.anz,L,by,{s:9,c:BLUE,fit:72});var n=TW(r.mat,L+80,by,R-L-80-70,3,{s:9,min:7,c:BLUE,lh:10.5});T(r.preis,R,by,{s:9,c:BLUE,right:1});by+=Math.max(1,n)*10.5+6;hl(L,R,by-9,0.4,LT);by+=6})}
  /* Fusszeile auf jeder Seite */
  pages.forEach(function(p,i){pg=p;T('Service-Auftrag '+(inp.nr||'ohne Nr.')+' · '+inp.bez+' · Formular '+(inp.form||'SA-01')+' · Seite '+(i+1)+' von '+pages.length,L,H-22,{s:7,c:GREY});T(inp.firma||firmaName(),R,H-22,{s:7,c:GREY,right:1})});
  doc.setTitle(['Service-Auftrag',inp.nr].filter(Boolean).join(' ')+' · '+inp.bez);doc.setAuthor(inp.firma||firmaName());doc.setSubject('Service-Auftrag (Formular SA-01)');doc.setLanguage('de-CH');
  return await doc.save();
}
/* Auftragsinfos (PDF): auch die eigenen Elemente des Service-Auftrags */
var SA_INFO={
  sakopf:function(e,it,P){var a=auftragOf(e);if(a&&a.nr)P.push(['Service-Auftrag Nr.',a.nr])},
  sajn:function(e,it,P){var f=e.f||{},v=f[it.k+'_ja']===true?'JA':(f[it.k+'_nein']===true?'NEIN':'');if(v)P.push(['Mit dem Kunden besprochen',v])},
  saerg:function(e,it,P){var f=e.f||{};[1,2].forEach(function(i){var v=f['sa_erg'+i+'_ja']===true?'JA':(f['sa_erg'+i+'_nein']===true?'NEIN':'');if(v)P.push(['Ersatzgerät Servicegang '+i,v])});
    [['sa_erg_marke','Ersatzgerät Marke'],['sa_erg_modell','Ersatzgerät Modell'],['sa_erg_snr','Ersatzgerät SNr'],['sa_erg_zub','Ersatzgerät Zubehör']].forEach(function(p){if(String(f[p[0]]||'').trim())P.push([p[1],String(f[p[0]]).trim()])})},
  sakv:function(e,it,P){var a=auftragOf(e),b=abrOf(a),f=e.f||{},o=[];if(b.kva)o.push('Kostenvoranschlag');if(f.sa_max_x===true||String(f.sa_max||'').trim())o.push('Reparieren bis max CHF '+String(f.sa_max||'').trim());
    if(f.sa_kvbez===true)o.push('KV bezahlt');if(b.art==='garantie')o.push('Garantie');if(b.art==='kulanz')o.push('Kulanz'+((b.k&&b.k.grund)?': '+b.k.grund:''));if(o.length)P.push(['Kosten',o.join(', ')])},
  sazeit:function(e,it,P){var vm=saVorMin(e);if(vm>0)P.push(['Vorarbeit',fmtHM(vm)+' h'])},
  salist:function(e,it,P,T){var z=saZeilen(e),l=[];z.v.forEach(function(x){l.push((x.x?'[x] ':'[ ] ')+'Vorarbeiten: '+x.t)});if(z.fahrt)l.push('[x] Fahrt zum Kunden (Servicegang, Wegpauschale)');
    z.a.forEach(function(x){l.push((x.x?'[x] ':'[ ] ')+x.t)});if(z.test)l.push('[x] Allgemeine Funktionskontrolle und Testlauf durchgeführt');if(z.ueber)l.push('[x] Funktionstüchtig übergeben'+(z.visum?' (Visum '+z.visum+')':''));
    if(l.length)T.push(['Ausgeführte Arbeiten',l.join('\n')])},
  samat:function(e,it,P,T){SA_WS.forEach(function(w){var r=saPreset(e,w[0]);if(r&&!saRowLeer(r))T.push(['Material',String(r.menge).trim()+' m '+w[1]])});if(saKlein(e))T.push(['Material','Kleinmaterial'])},
  saende:function(e,it,P){var f=e.f||{};if(f.sa_fertig_ja===true||f.sa_fertig_nein===true)P.push(['Fertiggestellt',f.sa_fertig_ja===true?'JA':'NEIN']);if(String(f.sa_grund||'').trim())P.push(['Grund wieso NEIN',String(f.sa_grund).trim()]);
    if(f.sa_folge_ja===true)P.push(['Folgetermin',(f.sa_folge_datum?fmtDate(f.sa_folge_datum)+(f.sa_folge_zeit?', '+f.sa_folge_zeit:''):'nötig')]);else if(f.sa_folge_nein===true)P.push(['Folgetermin','nicht nötig'])}};
/* ---------- ab 1.34: Neubeginn, Benutzer mit Vor- und Nachname und Kürzel, Admin als Ordner ----------
   1. Daten früherer Versionen werden nicht übernommen: Beim ersten Start fragt die App einmal und löscht sie dann (Marker «gen»).
   2. Jeder Benutzer hat Vorname, Nachname und ein Kürzel. Das Kürzel steht bei jedem Auftrag, den er erfasst; der Admin hat ein Symbol.
   3. Der Admin-Bereich ist nach Themen in Ordner gegliedert; «Abgleich & Geräte» ist neu aufgebaut. */
var DATA_GEN=2;
I.shield='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 2.8v5.4c0 4.4-2.9 8.3-7 9.8-4.1-1.5-7-5.4-7-9.8V5.8L12 3z"/><path d="M9.2 12.2l2 2 3.8-3.9"/></svg>';
/* Code-Felder: auch «Gerät festlegen», Rettungsdatei und Bilanz bekommen die Bindestriche von selbst */
CODE_FELDER.p1Code={z:false,m:16};CODE_FELDER.obCode={z:true,m:16};CODE_FELDER.bilRc={z:true,m:16};

/* ---------- Neubeginn: Daten früherer Versionen vergessen ---------- */
async function genMark(){try{await DB.write([{store:'meta',put:{k:'gen',v:DATA_GEN,at:Date.now()}}])}catch(e){}try{lsSet('servicemappe.gen',String(DATA_GEN))}catch(e){}}
async function genAltDaten(){
  var g=null;try{g=await DB.get('meta','gen')}catch(e){}
  if(g&&g.v>=DATA_GEN)return false;
  var a2=null,a1=null,n=0;
  try{a2=await DB.get('meta','auth2');if(!a2)a1=await DB.get('meta','auth')}catch(e){}
  try{n=(await DB.all('cases')).length}catch(e){}
  if(!a2&&!a1&&!n&&!lsGet('servicemappe.cases')){await genMark();return false}
  return true}
function genScreenHTML(){
  return '<h1>Neu beginnen</h1><p>Version '+esc(APP_VERSION)+' beginnt neu, mit Benutzern nach Vor- und Nachname und Kürzel. Auf diesem Gerät liegen noch Daten einer früheren Version. Sie werden nicht übernommen.</p>'+
    '<div class="note gold" style="margin:0 0 16px">Auf diesem Gerät werden gelöscht: Benutzer, Kunden, Aufträge, Unterschriften und Einstellungen der früheren Version. Das lässt sich nicht rückgängig machen.</div>'+
    '<p class="err" id="lockErr" role="alert"></p><button class="btn primary wide" data-act="gen-wipe" id="lockBtn">Alte Daten löschen und neu beginnen</button>'+
    '<p class="hint" style="margin:14px 0 0">Brauchst du alte Daten? Zuerst ein Backup machen.'+qh('Alte Daten noch nötig? Seite schliessen und zuerst mit der bisherigen Version ein Backup machen. Im Browser gespeicherte Passwörter bleiben.')+'</p>'}
async function genWipe(){var b=$('#lockBtn');if(b){b.disabled=true;b.textContent='Wird gelöscht …'}
  try{QRS.stop()}catch(e){}
  try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){console.warn(e)}
  var keep=['servicemappe.theme','servicemappe.bg','servicemappe.devId','servicemappe.devName','servicemappe.lockMin','servicemappe.sigRot','servicemappe.sigRotL','servicemappe.boot'];
  Object.keys(localStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0&&keep.indexOf(k)<0){try{localStorage.removeItem(k)}catch(e){}}});
  try{Store.cases.clear()}catch(e){}
  await genMark();LOCK.invite=null;LOCK.page=null;
  await renderLock();toast('Alte Daten gelöscht. Jetzt neu einrichten.')}
var renderLockV133=renderLock;
renderLock=async function(){
  var alt=false;try{alt=await genAltDaten()}catch(e){console.warn(e)}
  if(alt){closeDialog();$('#app').innerHTML=lockShell(genScreenHTML());return}
  return renderLockV133.apply(this,arguments)};

/* ---------- Benutzer: Vorname, Nachname, Kürzel ---------- */
function kzRein(s){return String(s||'').toUpperCase().replace(/[^A-ZÄÖÜ0-9]/g,'').slice(0,4)}
function nameTeile(n){var w=String(n||'').trim().split(/\s+/).filter(Boolean);return {vor:w.length>1?w.slice(0,-1).join(' '):(w[0]||''),nach:w.length>1?w[w.length-1]:''}}
function kzAusName(n){var w=String(n||'').trim().split(/\s+/).filter(Boolean);if(!w.length)return '';if(w.length===1)return kzRein(w[0].slice(0,2));return kzRein(w[0].charAt(0)+w[w.length-1].charAt(0))}
function userKz(u){if(!u||u.role==='admin')return '';return kzRein(u.kuerzel)||kzAusName((u.vorname||u.nachname)?((u.vorname||'')+' '+(u.nachname||'')):u.name)}
function kzBelegt(kz,id){return benutzer().some(function(x){return x.id!==id&&!x.deleted&&userKz(x)===kz})}
function kzVorschlag(vor,nach,id){var v=String(vor||'').trim(),n=String(nach||'').trim();if(!v&&!n)return '';
  var c=[kzRein(v.charAt(0)+n.charAt(0)),kzRein(v.charAt(0)+n.slice(0,2)),kzRein(v.slice(0,2)+n.charAt(0)),kzRein(v.slice(0,2)+n.slice(0,2))];
  for(var i=0;i<c.length;i++)if(c[i].length>=2&&!kzBelegt(c[i],id))return c[i];
  for(var j=2;j<10;j++){var k=kzRein(c[0]+j);if(!kzBelegt(k,id))return k}return c[0]}
function meKz(){var u=meRec();return u?userKz(u):(Auth.user&&Auth.user.role==='admin'?'':kzAusName(userName()))}
function userIstAdmin(uid,name){var u=uid?rec(uid):null;return !!((u&&u.role==='admin')||/^u-admin-/.test(uid||'')||normLogin(name)==='admin')}
function kzChipHTML(u){if(!u)return '';if(u.role==='admin')return '<i class="ucchip adm" title="Admin">'+I.shield+'</i>';var i=ucIndex(u.id),kz=userKz(u)||'?';
  return '<i class="ucchip"'+(i>=0?' style="--ucl:'+UC_PAL[i][0]+';--ucd:'+UC_PAL[i][1]+'"':'')+'>'+esc(kz)+'</i>'}
userDialog=function(u){var neu=!u;u=u||{};var t=(u.vorname||u.nachname)?{vor:u.vorname||'',nach:u.nachname||''}:nameTeile(u.name),kz=kzRein(u.kuerzel)||(neu?'':userKz(u));
  openDialog('<h2>'+(neu?'Benutzer hinzufügen':'Benutzer bearbeiten')+'</h2><p>'+(neu?'Angemeldet wird mit Vor- und Nachnamen. Das Startpasswort gibst du der Person; sie muss es beim ersten Anmelden ändern. Der Wiederherstellungscode wird danach einmal angezeigt.':'Name, Kürzel, Absender-E-Mail und Sperre. Das Passwort ändert die Person selbst.')+'</p>'+
    '<div class="grid">'+txtField('nuVor','Vorname',t.vor,'off','z. B. Anna')+txtField('nuNach','Nachname',t.nach,'off','z. B. Muster')+'</div>'+
    '<div class="fld"><label class="lab" for="nuKz">Kürzel</label><input id="nuKz" value="'+esc(kz)+'" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" data-auto="'+(kz?'0':'1')+'" placeholder="z. B. AM"><span class="fhint">Kurzzeichen der Person, steht bei ihren Aufträgen.'+qh('Steht bei jedem Auftrag, den die Person erfasst. Entsteht aus Vor- und Nachname, lässt sich ändern. Jedes Kürzel gibt es nur einmal.')+'</span></div>'+
    '<input type="hidden" id="nuName" value="'+esc(u.name||'')+'">'+
    '<div class="fld"><span class="lab">Rolle</span><div class="seg">'+[['user','Benutzer'],['lehrling','Lehrling']].map(function(o){return '<button type="button" data-act="nu-role" data-v="'+o[0]+'" aria-pressed="'+((u.role||'user')===o[0])+'">'+o[1]+'</button>'}).join('')+'</div><span class="fhint">Lehrlinge haben weniger Rechte.'+qh('Lehrling: keine Rechnungen versenden, kein E-Mail-Bereich, keine Anrufe, Löschungen oder Einstellungen. Das Konto lässt sich auch mit dem Admin-Passwort öffnen.')+'</span></div>'+
    '<div class="fld"><label class="lab" for="nuMail">Absender-E-Mail</label><input id="nuMail" type="email" inputmode="email" autocapitalize="off" value="'+esc(u.sendMail||'')+'"><span class="fhint">Die Geschäfts-E-Mail dieser Person.'+qh('Vom Geschäft für die Person bestimmte Adresse. Sie erscheint in den Kunden-E-Mails und als Antwort-Link in den PDFs.')+'</span></div>'+
    (neu?pwField('nuPw','Startpasswort','new-password')+pwRulesHTML('nuRules'):'<button class="agree" type="button" data-act="nu-sperre" aria-pressed="'+!!u.disabled+'" id="nuSperre"><span class="box">'+I.check+'</span><span>Konto gesperrt<small>Die Person kann sich auf keinem Gerät mehr anmelden (gilt nach dem Abgleich).</small></span></button>')+
    '<input type="hidden" id="nuRole" value="'+esc(u.role||'user')+'"><p class="err" id="nuErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="nu-save" data-id="'+(u.id||'')+'">'+(neu?'Anlegen':'Speichern')+'</button></div>',{center:true});
  if(neu&&!kz){var kf=$('#nuKz');if(kf)kf.value=''}};
var userSaveV133=userSave;
userSave=async function(id){var err=$('#nuErr');if(!$('#nuVor'))return userSaveV133.apply(this,arguments);
  var vor=String($('#nuVor').value||'').trim().replace(/\s+/g,' '),nach=String($('#nuNach').value||'').trim().replace(/\s+/g,' '),kz=kzRein($('#nuKz').value);
  if(!vor||!nach){err.textContent='Bitte Vor- und Nachnamen eintragen.';return}
  var name=vor+' '+nach;
  if(normLogin(vor)==='admin'||normLogin(name)==='admin'){err.textContent='„Admin“ ist reserviert.';return}
  if(benutzer().some(function(x){return x.id!==id&&normLogin(x.name)===normLogin(name)})){err.textContent='Diesen Namen gibt es schon. Bitte unterscheidbar machen, z. B. mit zweitem Vornamen.';return}
  if(!kz)kz=kzVorschlag(vor,nach,id);
  if(kz.length<2){err.textContent='Das Kürzel braucht mindestens zwei Zeichen.';return}
  if(kzBelegt(kz,id)){err.textContent='Das Kürzel «'+kz+'» hat schon jemand. Bitte ein anderes wählen.';return}
  $('#nuName').value=name;var t0=Date.now();
  await userSaveV133.apply(this,arguments);
  var r=id?rec(id):benutzer().filter(function(x){return normLogin(x.name)===normLogin(name)&&(x.createdAt||0)>=t0-5000})[0];
  if(!r||normLogin(r.name)!==normLogin(name))return;
  r.vorname=vor;r.nachname=nach;r.kuerzel=kz;touch(r,{now:true});await usersToMeta();admUserListRender()};
var profilHTMLV133=profilHTML;
profilHTML=function(adm){var h=profilHTMLV133(adm),r=meRec();
  if(adm)return h.replace('<div class="valbtn" style="cursor:default">','<div class="valbtn" style="cursor:default">'+kzChipHTML({role:'admin'}));
  var kz=r?userKz(r):'';
  return h.replace('<div class="valbtn" style="cursor:default">','<div class="valbtn" style="cursor:default">'+(r?kzChipHTML(r):'')).replace('<span class="fhint">Den Namen ändert der Admin.</span>','<span class="fhint">'+(kz?'Kürzel '+esc(kz)+'. ':'')+'Name und Kürzel ändert der Admin.</span>')};
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.id)return;
  if(t.id==='nuKz'){var p=t.selectionStart,v=kzRein(t.value);if(v!==t.value){t.value=v;try{t.setSelectionRange(p,p)}catch(e){}}t.dataset.auto=v?'0':'1';return}
  if(t.id==='nuVor'||t.id==='nuNach'){var k=$('#nuKz');if(!k||k.dataset.auto!=='1')return;var b=$('[data-act="nu-save"]');k.value=kzVorschlag(($('#nuVor')||{}).value,($('#nuNach')||{}).value,b&&b.dataset.id||null)}});

