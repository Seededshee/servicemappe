/* ⟪Baustein branchen242⟫ */
/* ===== 2.42.0: Branchen, Bedarf der Firma und der Servicegang nach Branche =====
   Eine Stelle für die ganze Firma: Der Admin wählt die Branche(n) und was die Firma braucht (Einstellungen › Das braucht die Firma). Daraus folgen
   die sichtbaren Bereiche, die Schritte im Servicegang, die Felder zum Gegenstand (Gerät, Fahrzeug, Anlage …) und die Vorlagen «Befund» und «Arbeiten».
   Multimedia und Firmen ohne Angabe behalten alles, wie es war. */
var BR_IDX={};BR242.forEach(function(b){BR_IDX[b[0]]=b});
(function(){var da={};ARB_BRANCHEN.forEach(function(x){da[x[0]]=1});BR242.forEach(function(b){if(!da[b[0]])ARB_BRANCHEN.push([b[0],b[1]])})})();
function brTeile(k){var b=BR_IDX[k];return b&&b[3]?b[3].split(',').map(function(x){return x.split('/')}):[]}
var BEF_PRESET={};BR242.forEach(function(b){var T=brTeile(b[0]);BEF_PRESET[b[0]]=T.filter(function(x){return BR_Z[x[1]]}).map(function(x){return x[0]+': '+BR_Z[x[1]]});
  var A=T.filter(function(x){return BR_A[x[2]]}).map(function(x){return x[0]+': '+BR_A[x[2]]});var V={};(ARB_PRESET[b[0]]||[]).forEach(function(t){V[t.toLowerCase()]=1});ARB_PRESET[b[0]]=(ARB_PRESET[b[0]]||[]).concat(A.filter(function(t){return !V[t.replace(': ',' ').toLowerCase()]}))});
/* «Bremsbeläge: abgenutzt» besteht aus zwei Wörtern, die einzeln übersetzt sind */
var BR_W={};[BR_Z,BR_A].forEach(function(M){Object.keys(M).forEach(function(k){BR_W[M[k]]=1})});
var uiTextV242=uiText;
uiText=function(t,l){var r=uiTextV242.apply(this,arguments);if(r!=null||typeof t!=='string')return r;var i=t.indexOf(': ');if(i<2||i>40||!BR_W[t.slice(i+2)])return r;function w(x){var y=uiTextV242(x,l);return y==null&&l!=='en'?uiTextV242(x,'en'):y}   /* Teile, die eine Sprache nicht hat, stehen englisch */
  var a=w(t.slice(0,i)),b=w(t.slice(i+2));return a!=null&&b!=null?a+': '+b:r};
function brName(k){var b=BR_IDX[k];return b?b[1]:''}
function brFam(k){var b=BR_IDX[k];return b?b[2]:''}
function brFirma(){return arbSt().br.filter(function(k){return !!BR_IDX[k]})}
function brMulti(){var L=brFirma();return !L.length||L.indexOf('multimedia')>=0}

/* ----- Branche wählen: Liste mit Suche, mehrere möglich ----- */
var BRD=null;
function brZeileHTML(L,ziel){return '<button type="button" class="wzeile" data-act="br-auf" data-ziel="'+ziel+'"><span class="lab">Branche</span><span class="ddsum">'+(L.length?L.map(function(k){return '<span>'+esc(brName(k))+'</span>'}).join(', '):'<span class="awz-leer">auswählen …</span>')+'</span>'+I.chevR+'</button>'}
function brDialog(L,ziel){BRD={L:L.slice(),ziel:ziel};var S0=BR242.map(function(b){return [b[0],b[1],mxText(b[1])]}).sort(function(a,b){if(a[0]==='andere')return 1;if(b[0]==='andere')return -1;return a[2].localeCompare(b[2])});
  openDialog('<h2>Branche</h2><label class="search" style="margin:0 0 8px"><span class="vh">Branche suchen</span>'+I.search+'<input id="brQ" type="search" placeholder="Branche suchen" autocomplete="off"></label><p class="hint" data-kurz="0" style="margin:0 0 10px">'+(hatSg()?'Mehrere möglich. Die erste bestimmt, was der Servicegang fragt.':'Mehrere möglich.')+'</p>'+
    '<div class="ddgrp brl"><div class="ddbody"><div class="seg" data-awz="1">'+S0.map(function(b){return '<button type="button" data-act="br-w" data-v="'+b[0]+'" aria-pressed="'+(L.indexOf(b[0])>=0)+'">'+esc(b[1])+'</button>'}).join('')+'</div></div></div><div class="foot"><button class="btn" data-act="br-zu">Abbrechen</button><button class="btn primary" data-act="br-ok">Übernehmen</button></div>',{modal:true})}
/* Die Suche kennt auch Wörter, die nicht im Namen der Branche stehen («Garage», «Elektriker», «Pool»), in mehreren Sprachen. «Etwas anderes» bleibt immer stehen. */
var BR_SUCH={elektro:'Radio Stereo Reparatur Kleingeräte electronics repair électronique elettronica electrónica',haushalt:'Waschmaschine Geschirrspüler Kühlschrank Backofen Weisswaren Tumbler washing machine dishwasher fridge appliances électroménager lave-linge elettrodomestici lavatrice electrodomésticos',
 it:'Informatik Informatiker EDV PC Laptop Notebook Smartphone Telefon Handyreparatur Tablet Drohne IT computer phone laptop repair informatique ordinateur informatica informática',gastro:'Espresso Restaurant Küche Kaffee Café coffee machine machine à café caffè',naeh:'Overlock sewing couture cucito costura',druck:'Plotter Kopiergerät printer copier imprimante stampante impresora',
 werkzeug:'Bohrmaschine Akkuschrauber power tools outils attrezzi herramientas',kassen:'Registrierkasse POS till scales caisse cassa bilancia caja',multimedia:'Fernseher Fernsehen HiFi Stereo Lautsprecher Heimkino Radio Audio Video television speakers télévision televisione',event:'Bühne Licht Ton DJ Konzert stage light sound scène palco',
 auto:'Garage Garagist Autowerkstatt Werkstatt Autogarage KFZ PKW PW Mechaniker Töff Roller car motorcycle mechanic workshop garagiste voiture moto autofficina officina meccanico taller coche',velo:'Fahrrad Velowerkstatt Fahrradwerkstatt Zweirad Bike bicycle vélo bicicletta',carros:'Karosserie Lackierer Lackiererei Autolackierer Autospengler Spritzwerk body shop car paint carrosserie carrozzeria chapa',
 pneu:'Reifen Reifenhändler Felgen Räderwechsel tyre tire pneus gomme pneumatici neumáticos',landmaschinen:'Traktor Bagger Mähdrescher tractor excavator tracteur trattore',boote:'Schiff Bootswerft Motorboot Segelboot boat ship bateau barca barco',camper:'Wohnwagen Caravan Camper Reisemobil trailer motorhome remorque rimorchio',
 haustechnik:'Gebäudetechnik SHK Installateur Klempner Handwerker building services plumber',sanitaer:'Installateur Klempner Wasser Bad Boiler Gas Rohr plumber plomberie plombier idraulico fontanero',heizung:'Heizungsbauer Wärmepumpe Ofen Ofenbauer Hafner Kessel Brenner Boiler Cheminée Kachelofen heating stove heat pump boiler chauffage poêle riscaldamento stufa calefacción',
 klima:'Klimaanlage Klimatechnik air conditioning ventilation climatisation climatizzazione aire',kaelte:'Kühlung Kühlanlage Kühlraum refrigeration cooling froid refrigerazione refrigeración',elektriker:'Elektriker Elektroniker Strom Installateur electrician électricien elettricista electricista',solar:'Photovoltaik PV Stromspeicher photovoltaic photovoltaïque fotovoltaico',
 aufzug:'Lift Liftbauer Garagentor Tor Rolltreppe elevator gate ascenseur ascensore ascensor',alarm:'Sicherheit Sicherheitstechnik Kamera Alarmanlage Überwachung Brandmelder security camera sécurité sicurezza seguridad',smarthome:'KNX Hausautomation Automation domotique domotica',telko:'Internet WLAN Router Telefon Glasfaser Telekom network internet fibre réseau rete red',
 kamin:'Schornsteinfeger Rauchfangkehrer Kamin chimney sweep ramoneur spazzacamino',pool:'Pool Poolbau Whirlpool Sauna Wellness swimming pool piscine piscina',gipser:'Trockenbau Stuckateur Verputzer Gips Rigips plaster drywall plâtrier gessatore yesero',maler:'Malerei Anstrich Streichen Tapezierer Farbe painter peintre imbianchino pittore pintor',
 bodenleger:'Parkett Laminat Teppich Linoleum Vinyl flooring parquet sol pavimento suelo',plattenleger:'Fliesenleger Fliesen Keramik Platten Bad tiler carreleur piastrellista alicatador',maurer:'Bau Baumeister Baugeschäft Beton Hochbau Bauunternehmer mason builder construction maçon muratore albañil',dachdecker:'Dach Bedachung Flachdach Ziegel roofer couvreur tetto tejado',
 spengler:'Blech Blechner Flaschner Dachrinne Blitzschutz sheet metal gutter ferblantier lattoniere',zimmermann:'Zimmerei Holzbau Holz Dachstuhl carpenter charpentier carpentiere carpintero',fassade:'Isolation Isolierer Fassadenbau Wärmedämmung facade insulation façade facciata aislamiento',geruest:'Gerüst scaffolding échafaudage ponteggi andamio',
 trocknung:'Wasserschaden Entfeuchtung Schimmel water damage drying waterproofing assèchement asciugatura',schreiner:'Tischler Schreinerei Tischlerei Möbel Innenausbau joiner cabinet maker furniture menuisier falegname carpintero',kueche:'Küche Küchenbauer Küchenmontage kitchen cuisine cucina cocina',fenster:'Fensterbauer Haustür Türe window door fenêtre porte finestra porta ventana',
 storen:'Rollladen Jalousie Sonnenschutz Markise Lamellen Rollo blinds shutters awning stores tende persianas',glaser:'Glas Glaserei Duschwand Spiegel glass glazier vitrier vetraio cristalero',metallbau:'Schweisser Stahl Stahlbau Schmied Geländer Schlosserei welder steel metalwork serrurier fabbro soldador',schluessel:'Schloss Schlüssel Türöffnung locksmith serrure chiave serratura cerrajero',
 polsterer:'Sofa Möbel Polsterei Sattler Innendekorateur Raumausstatter upholstery tapissier tappezziere tapicero',garten:'Rasenmäher Mähroboter Motorsäge Kettensäge Gartengeräte Laubbläser lawn mower tondeuse tagliaerba cortacésped',gaertner:'Gärtner Gärtnerei Landschaftsgärtner Landschaft Rasen Hecke gardener landscaping jardinier paysagiste giardiniere jardinero',
 baumpflege:'Baum Baumfällen Forst Förster Holzer Forstbetrieb tree arborist arbre albero árbol',hauswart:'Hausmeister Facility Abwart Liegenschaft Hausverwaltung Gebäudeunterhalt caretaker janitor concierge portinaio custode conserje',reinigung:'Putzen Putzfrau Gebäudereinigung Fensterputzer Reinigungsfirma cleaning nettoyage pulizia pulizie limpieza',
 schaedling:'Kammerjäger Wespen Mäuse Ratten Insekten pest control nuisibles disinfestazione plagas',umzug:'Zügeln Zügelfirma Umzugsfirma Entsorgung Entrümpelung moving removal déménagement trasloco mudanza',uhrmacher:'Uhr Uhren Wanduhr watch clock horloger orologiaio relojero',goldschmied:'Schmuck Juwelier Ring Bijouterie jeweller jewelry bijoutier orafo gioielliere joyero',
 klavier:'Flügel Orgel Gitarre Geige Musikinstrument Musik piano guitar violin organ guitare pianoforte chitarra',schuhmacher:'Schuster Schuhe Orthopädie shoes cobbler cordonnier calzolaio zapatero',schneiderei:'Schneider Schneiderin Näherei Kleider Änderungen tailor clothes couturier sarto sastre',rahmen:'Bild Bilderrahmen Restaurator Rahmen frame encadrement cornice marco',
 transport:'Kurierdienst Lieferung Spedition Logistik Taxi Chauffeur Fahrer courier delivery livraison coursier corriere trasporto mensajero'};
function brNorm(t){return String(t||'').toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()}
function brTrifft(k,text,q){var n=brNorm(text)+' | '+brNorm(brName(k)),s=' '+brNorm(BR_SUCH[k]);return q.split(/\s+/).every(function(w){return n.indexOf(w)>=0||s.indexOf(' '+w)>=0})}
document.addEventListener('input',function(ev){var t=ev.target;if(!t||t.id!=='brQ')return;var q=brNorm(t.value);[].forEach.call(document.querySelectorAll('.brl button'),function(b){b.hidden=!!q&&b.dataset.v!=='andere'&&!brTrifft(b.dataset.v,b.textContent,q)})});

/* ----- Was die Firma braucht ----- */
var BEDARF=[['wartung','Wartungsverträge','Regelmässige Arbeiten beim Kunden. Die App erinnert daran.'],['werkstatt','Werkstatt','Annehmen, reparieren, zurückgeben.'],['laden','Verkauf im Laden','Verkaufen ohne Auftrag, mit Quittung.'],
 ['bestell','Bestellungen und Pakete','Ware für Kunden bestellen, Sendungen verfolgen.'],['katalog','Katalog und Lager','Produkte, Ersatzteile und Bestand.'],['eu','Erste Übersichten','Unverbindliche Kostenschätzung ohne Auftrag.'],['pend','Pendenzen','Rückrufe, Support und Reklamationen.'],
 ['zeit','Zeiterfassung','Arbeitszeit, Ferien und Saldo.'],['spesen','Spesen','Auslagen der Mitarbeitenden.'],['news','Newsletter','Kunden anmelden und Rundschreiben senden.'],['msg','Briefanger','Nachrichten im Team und mit Kunden.'],['bil','Buchhaltung','Buchungen, Konten und Abschluss.']];
function bedarfDaten(k){try{return k==='wartung'?recs('vertrag').length+wvWuensche().length:k==='eu'?recs('uebersicht').filter(function(h){return !h.convertedTo}).length:k==='pend'?vgOffene().length:k==='bestell'?pakete().filter(pakOffen).length:0}catch(e){return 0}}
function braucht(k){var b=settings().bedarf;if(b&&b[k]!=null)return !!b[k];return k==='wartung'?bedarfDaten('wartung')>0:true}
/* Ohne «Katalog und Lager» verschwinden in der ganzen App die Knöpfe zum Katalog */
var renderV242k=render;render=function(){try{document.body.classList.toggle('okat',!!(Auth.unlocked&&!braucht('katalog')))}catch(e){}return renderV242k.apply(this,arguments)};
/* Vorauswahl nach Branche, Art der Arbeit und Grösse */
function bedarfVorschlag(br,arbeit,allein){var F={},o={};(br||[]).forEach(function(k){F[brFam(k)]=1});arbeit=arbeit||[];function h(x){return arbeit.indexOf(x)>=0}var waren=!!(F.geraet||F.multimedia||F.fahrzeug||F.velo||F.stueck);
  o.wartung=!!(F.anlage||F.ort||F.multimedia);o.werkstatt=h('werkstatt')||(!arbeit.length&&waren);o.laden=h('laden')||(!arbeit.length&&!!(F.multimedia||F.velo||F.stueck));o.bestell=h('bestellung')||h('laden')||(!arbeit.length&&waren);
  o.katalog=o.laden||o.bestell||!!F.anlage;o.eu=true;o.pend=true;o.zeit=allein!==true;o.spesen=allein!==true;o.news=o.laden;o.msg=true;o.bil=true;
  if(!(br||[]).length&&!arbeit.length){Object.keys(o).forEach(function(k){if(k!=='wartung'&&k!=='zeit'&&k!=='spesen')o[k]=true});o.wartung=false}return o}
function bedarfKarteHTML(){var B=brFirma();
  return '<div class="card bedarf" id="bedarfKarte"><h2>Das braucht die Firma</h2>'+brZeileHTML(B,'firma')+'<p class="hint" data-kurz="0" style="margin:8px 0 14px">Danach richten sich der Servicegang und die Vorlagen.</p>'+
    '<div class="bdl">'+BEDARF.map(function(x){var an=braucht(x[0]),n=an?0:bedarfDaten(x[0]);return '<label class="bdz"><input type="checkbox" data-bedarf="'+x[0]+'"'+(an?' checked':'')+'><span class="bdt"><b>'+x[1]+'</b><small>'+x[2]+'</small>'+(n?'<small class="bdn"><span>Ausgeblendet, bleibt gespeichert:</span> <span class="notr">'+n+'</span></small>':'')+'</span></label>'}).join('')+'</div>'+
    '<p class="hint" data-kurz="0" style="margin:10px 0 0">Gilt für alle Geräte. Ausschalten blendet nur aus, gelöscht wird nichts.</p></div>'}
document.addEventListener('change',function(ev){var t=ev.target,k=t&&t.dataset&&t.dataset.bedarf;if(!k||!isAdmin())return;var s=settings(),b=Object.assign({},s.bedarf||{});BEDARF.forEach(function(x){if(b[x[0]]==null&&!srvFehltFuer(x[0]))b[x[0]]=braucht(x[0])});b[k]=t.checked;s.bedarf=b;saveSettings(s);
  var c=document.getElementById('bedarfKarte');if(c){var m=document.querySelector('.main'),y=m?m.scrollTop:0;render();m=document.querySelector('.main');if(m)m.scrollTop=y}});
var einstHTMLV242=einstHTML;
einstHTML=function(){var h=einstHTMLV242.apply(this,arguments);return h;var k='<div class="setgrid">',i=h.indexOf(k);return i>=0?h.slice(0,i+k.length)+bedarfKarteHTML()+h.slice(i+k.length):bedarfKarteHTML()+h};
/* Wirkung: Menü, Seite «Mehr», Admin, Plus, Listen, Startseite */
var BD_TAB={zeit:'zeit',spesen:'spesen',katalog:'katalog',msg:'msg'},BD_KACHEL={vertraege:'wartung',mitarbeiter:'zeit',newsletter:'news',bestellliste:'bestell',produkte:'katalog',bilanz:'bil'};
function brauchtTab(t){return !BD_TAB[t]||braucht(BD_TAB[t])}
var navListV242=navList;navList=function(){return navListV242.apply(this,arguments).filter(function(x){return brauchtTab(x[0])})};
function ohneTeile(h,sel){if(!sel)return h;var d=document.createElement('div');d.innerHTML=h;[].forEach.call(d.querySelectorAll(sel),function(x){x.remove()});return d.innerHTML}
var mehrHTMLV242=mehrHTML;mehrHTML=function(){var h=mehrHTMLV242.apply(this,arguments),L=Object.keys(BD_TAB).filter(function(t){return !brauchtTab(t)});return ohneTeile(h,L.map(function(t){return '.mrow[data-t="'+t+'"]'}).join(','))};
var admTilesHTMLV242b=admTilesHTML;admTilesHTML=function(head,T){try{if(Array.isArray(T))T=T.filter(function(x){return x.id===S.admSub||!BD_KACHEL[x.id]||braucht(BD_KACHEL[x.id])})}catch(e){}return admTilesHTMLV242b.call(this,head,T)};
var alleTabsHTMLV242=alleTabsHTML;alleTabsHTML=function(){var h=alleTabsHTMLV242.apply(this,arguments),L=[];if(!braucht('eu')&&!bedarfDaten('eu')&&S.aview!=='eu')L.push('[data-v="eu"]');if(!braucht('pend')&&!bedarfDaten('pend')&&S.aview!=='pend')L.push('[data-v="pend"]');if(!braucht('bestell')&&!bedarfDaten('bestell')&&S.aview!=='pak')L.push('[data-v="pak"]');return ohneTeile(h,L.join(','))};
if(typeof konto42HTML==='function'){var konto42HTMLV242=konto42HTML;konto42HTML=function(){return braucht('zeit')?konto42HTMLV242.apply(this,arguments):''}}
var newDialogV242=newDialog;newDialog=function(){var r=newDialogV242.apply(this,arguments);try{var d=document.querySelector('#scrim .dialog'),x;if(d){if(!braucht('eu')&&(x=d.querySelector('[data-act="nf-kind"][data-k="eu"]')))x.remove();
    if(!braucht('laden')&&!braucht('bestell')&&!braucht('werkstatt')&&(x=d.querySelector('[data-act="nf-laden"]'))){x.dataset.act='nf-kind';x.dataset.k='telefon';var b=x.querySelector('b'),s=x.querySelector('span:last-child');if(b)b.textContent='Kundenanfrage';if(s&&s!==b)s.textContent='Telefon oder E-Mail: als Auftrag oder als Pendenz festhalten.'}
    if(!sgDarf()&&(x=d.querySelector('[data-act="nf-sg"] span:last-child')))x.textContent='Mit Termin planen oder die offenen ansehen.'}}catch(e){console.warn(e)}return r};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nf-laden"]');if(b)setTimeout(function(){var d=document.querySelector('#scrim .dialog');if(!d)return;[['verkauf','laden'],['bestellung','bestell'],['WR','werkstatt']].forEach(function(p){if(braucht(p[1]))return;var x=d.querySelector('.tile[data-k="'+p[0]+'"]');if(x)x.remove()})},0)},true);
/* Wartungsverträge gehören dem Admin: Mitarbeitende schreiben eine Notiz, wenn ein Kunde einen möchte */
var wvKarteHTMLV242=wvKarteHTML;wvKarteHTML=function(){return isAdmin()&&braucht('wartung')?wvKarteHTMLV242.apply(this,arguments):'<div id="kWvCard" hidden></div>'};
var vertragUebersichtV242=vertragUebersicht;vertragUebersicht=function(){return isAdmin()&&braucht('wartung')?vertragUebersichtV242.apply(this,arguments):''};

/* ----- Willkommen: Branche statt 9 Knöpfen; daraus folgt die Vorauswahl ----- */
var ansFragenHTMLV242=ansFragenHTML;
ansFragenHTML=function(W,pfx){var h=ansFragenHTMLV242.apply(this,arguments);if(pfx!=='w')return h;var d=document.createElement('div');d.innerHTML=h;var b=d.querySelector('[data-act="ans-br"]'),g=b&&b.closest('.grp');if(!g)return h;
  var n=document.createElement('div');n.className='grp';n.innerHTML=brZeileHTML(W.branchen||[],'w')+'<p class="hint" data-kurz="0" style="margin:8px 0 0">Danach richten sich der Servicegang und die Vorlagen.</p>';g.remove();var e=d.firstElementChild;if(e)e.insertAdjacentElement('afterend',n);else d.appendChild(n);return d.innerHTML};
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ans-ok"]');if(!b||!isAdmin()||!ANS_W)return;var W={allein:ANS_W.allein,arbeit:(ANS_W.arbeit||[]).slice(),br:(ANS_W.branchen||[]).slice()};if(W.allein==null&&!W.arbeit.length&&!W.br.length)return;
  setTimeout(function(){try{var s=settings();if(s.bedarf)return;s.bedarf=bedarfVorschlag(W.br,W.arbeit,W.allein);saveSettings(s);render()}catch(e){console.warn(e)}},0)},true);

/* ----- Der Gegenstand der Arbeit: Felder je Familie ----- */
var FAM242={geraet:['Gerät',[]],multimedia:['Gerät',[]],
 fahrzeug:['Fahrzeug',[['marke','Marke'],['modell','Modell'],['kz','Kennzeichen'],['chassis','Chassisnummer'],['km','Kilometerstand','zahl'],['ez','Erste Inverkehrsetzung','datum'],['farbe','Farbe']]],
 velo:['Velo',[['marke','Marke'],['modell','Modell'],['rahmen','Rahmennummer'],['km','Kilometerstand','zahl'],['farbe','Farbe']]],
 anlage:['Anlage',[['art','Art der Anlage'],['marke','Hersteller'],['modell','Typ'],['snr','Seriennummer'],['bj','Baujahr','zahl'],['ort','Standort im Gebäude'],['wart','Letzte Wartung','datum']]],
 bau:['Raum oder Bauteil',[['teil','Raum oder Bauteil'],['flaeche','Fläche in m²','zahl'],['unter','Untergrund'],['material','Material'],['farbe','Farbton']]],
 holz:['Bauteil',[['teil','Bezeichnung'],['masse','Masse'],['material','Material'],['ober','Oberfläche'],['beschl','Beschlag']]],
 ort:['Ort der Arbeit',[['teil','Bereich'],['flaeche','Fläche oder Menge'],['zugang','Zugang'],['bes','Besonderes']]],
 stueck:['Gegenstand',[['art','Art'],['marke','Marke'],['nr','Nummer'],['material','Material'],['zust','Zustand bei Annahme']]],
 ohne:['',[]]};
var MW_BR={heizung:1,klima:1,kaelte:1,elektriker:1,haustechnik:1,auto:1,carros:0,kamin:1,trocknung:1,solar:1,pool:1,landmaschinen:1,elektro:1},NETZ_BR={it:1,telko:1,smarthome:1,alarm:1,event:1,druck:1};
function sgCfg(){var c=settings().sgCfg;return c&&typeof c==='object'?c:{}}
function famFelder(f){var c=sgCfg().felder,L=c&&c[f];return Array.isArray(L)?L:((FAM242[f]||[])[1]||[]).map(function(x){return {id:x[0],n:x[1],t:x[2]||''}})}
function famTitel(f){return (FAM242[f]||['Gegenstand'])[0]}
function sgSchrittAus(id,br){var c=sgCfg().aus;if(c&&c[id]!=null)return !!c[id];if(id==='messwerte')return !br||!MW_BR[br];if(id==='netzwerk')return br!=='multimedia'&&!NETZ_BR[br];return false}
/* Jeder Servicegang merkt sich seine Branche und die Felder: Ändert der Admin später etwas, bleiben alte Servicegänge, wie sie waren */
function sgPf(e,br){if(!e||br==='multimedia')return;var f=brFam(br);if(!f)return;e.pf={b:br,f:f,t:famTitel(f),L:famFelder(f).map(function(x){return {k:'obj_'+x.id,l:x.n,t:x.t||''}}),mw:!sgSchrittAus('messwerte',br)}}
function sgProfil(e){return e&&e.pf&&e.pf.b&&(e.type==='SR'||e.type==='WR')?e.pf:null}
/* Der Gegenstand (Fahrzeug, Anlage, Raum …) steht auch im kurzen Formular */
function sgObj(e){return e&&e.pf&&e.pf.b&&/^(SR|WR|SF)$/.test(e.type)?e.pf:null}
/* Hat die Firma mit Geräten zu tun? Sonst verschwinden Gerätelisten, solange nichts darin steht. */
function brGeraete(){var B=brFirma();return !B.length||B.some(function(k){return /^(multimedia|geraet)$/.test(brFam(k))})}
var neuerEinsatzV242=neuerEinsatz;
neuerEinsatz=function(a,type){var e=neuerEinsatzV242.apply(this,arguments);try{var B=brFirma(),nl=!B.length;if(nl)B=['andere'];if(e&&/^(SR|WR|SF)$/.test(type)&&!e.pf){var alt=einsaetzeOf(a).filter(function(x){return x.id!==e.id&&x.pf}).pop();sgPf(e,alt&&B.indexOf(alt.pf.b)>=0?alt.pf.b:B[0]);
    if(alt&&e.pf&&alt.pf.f===e.pf.f)e.pf.L.forEach(function(x){var v=(alt.f||{})[x.k];if(v)e.f[x.k]=v});if(e.pf&&nl)e.pf.nl=1;if(e.pf)touch(e)}}catch(x){console.warn(x)}return e};
function objWerte(e){var p=sgObj(e),f=(e&&e.f)||{};return p?p.L.map(function(x){return {l:x.l,t:x.t,v:String(f[x.k]==null?'':f[x.k]).trim()}}).filter(function(x){return x.v}):[]}
/* Kurz und so, wie man es sagt: «VW Golf Variant, ZH 123 456» */
var OBJ_KURZ={fahrzeug:[['marke','modell'],['kz']],velo:[['marke','modell']],anlage:[['art','marke','modell']],bau:[['teil']],holz:[['teil']],ort:[['teil']],stueck:[['art','marke']]};
function objText(e){var p=sgObj(e);if(!p)return '';var f=(e&&e.f)||{},t=(OBJ_KURZ[p.f]||[]).map(function(G){return G.map(function(k){return String(f['obj_'+k]==null?'':f['obj_'+k]).trim()}).filter(Boolean).join(' ')}).filter(Boolean).join(', ');
  return t||objWerte(e).filter(function(x){return x.t!=='datum'}).slice(0,3).map(function(x){return x.v}).join(' · ')}
/* Alles, woran in einem Auftrag gearbeitet wurde, und das Wort dafür («Fahrzeug») */
function objAuftrag(a){var da={},L=[];if(a)einsaetzeOf(a).forEach(function(e){var o=objText(e);if(o&&!da[o]){da[o]=1;L.push({t:o,w:sgObj(e).t})}});return L}
var geraetePaarTextV242=geraetePaarText;geraetePaarText=function(a){return geraetePaarTextV242.apply(this,arguments)||objAuftrag(a).map(function(x){return x.t}).join('; ')};
var geraeteTextV242=geraeteText;geraeteText=function(a){return geraeteTextV242.apply(this,arguments)||objAuftrag(a).map(function(x){return x.t}).join('; ')};
/* Auf der Rechnung steht «Fahrzeug: …» statt «Gerät: …» */
function geraeteWort(a){try{var L=objAuftrag(a);return L.length&&!geraetePaarTextV242(a)?L[0].w:''}catch(e){return ''}}
/* Schon bei diesem Kunden erfasste Fahrzeuge, Anlagen … zum Übernehmen */
function objFrueher(e){var p=sgObj(e),a=auftragOf(e),da={},L=[];if(!p||!a||!a.kundeId)return L;recs('auftrag').forEach(function(x){if(x.kundeId!==a.kundeId)return;einsaetzeOf(x).forEach(function(y){if(y.id===e.id||!y.pf||y.pf.f!==p.f)return;var t=objText(y);if(t&&!da[t]){da[t]=1;L.push({id:y.id,t:t})}})});return L.slice(0,12)}
function mwZeilenHTML(e){var L=(e.f&&Array.isArray(e.f.messwerte)?e.f.messwerte:[]);return L.map(function(m){return '<div class="mwz" data-mwid="'+esc(m.id)+'"><label class="fld"><span class="lab">Was</span><input data-mw="n" list="mwN" value="'+esc(m.n||'')+'" autocomplete="off"></label><label class="fld"><span class="lab">Wert</span><input data-mw="w" value="'+esc(m.w||'')+'" autocomplete="off"></label><label class="fld"><span class="lab">Einheit</span><input data-mw="u" list="mwU" value="'+esc(m.u||'')+'" autocomplete="off"></label><button type="button" class="linkbtn" data-act="mw-weg">'+I.trash+'Entfernen</button></div>'}).join('')}
function mwHTML(e){var T=brTeile((e.pf||{}).b).filter(function(x){return x[2]==='o'}).map(function(x){return x[0]});['Temperatur','Druck','Spannung','Feuchtigkeit'].forEach(function(x){if(T.indexOf(x)<0)T.push(x)});var n=((e.f||{}).messwerte||[]).length;
  return '<div class="mwbox" id="mwBox">'+(n?mwZeilenHTML(e):'<p class="hint" style="margin:0 0 10px">Noch kein Messwert. Wird nichts gemessen, einfach weiter.</p>')+zl([{act:'mw-neu',ic:I.plus,t:'Messwert hinzufügen'}],'matz')+'<datalist id="mwN">'+T.map(function(t){return '<option value="'+esc(mxText(t))+'">'}).join('')+'</datalist><datalist id="mwU">'+['°C','bar','V','A','Ω','MΩ','%','mm','ppm','kWh'].map(function(t){return '<option value="'+t+'">'}).join('')+'</datalist></div>'}
var itemHTMLV242=itemHTML;
itemHTML=function(e,it){if(it&&it.type==='mw')return mwHTML(e);if(it&&it.type==='objalt'){var L=objFrueher(e),p=sgObj(e),B=brFirma().filter(function(k){return k!=='multimedia'});
    return (B.length>1&&e.status!=='erledigt'?'<div class="grp"><span class="lab">Branche</span><div class="seg">'+B.map(function(k){return '<button type="button" data-act="obj-br" data-v="'+k+'" aria-pressed="'+(p&&p.b===k)+'">'+esc(brName(k))+'</button>'}).join('')+'</div></div>':'')+
      (L.length===1?'<div class="grp"><span class="lab">Schon erfasst</span><button type="button" class="wzeile" data-act="obj-alt" data-id="'+esc(L[0].id)+'"><span class="lab notr">'+esc(L[0].t)+'</span><span class="ddsum"></span>'+I.chevR+'</button></div>':L.length?'<div class="grp"><span class="lab">Schon erfasst</span><div class="seg">'+L.map(function(x){return '<button type="button" data-act="obj-alt" data-id="'+esc(x.id)+'" aria-pressed="'+(objText(e)===x.t)+'"><span class="notr">'+esc(x.t)+'</span></button>'}).join('')+'</div></div>':'')}
  var h=itemHTMLV242.apply(this,arguments);if(it&&it.type==='rows'&&e)h=sgKatalogKnoepfe(e,h);return h};
/* Material: ohne Katalog in der Firma keine Katalog-Knöpfe; «Aus Gerätekatalog» heisst nur bei Geräten so */
function sgKatalogKnoepfe(e,h){var p=sgProfil(e),k=braucht('katalog');if(k&&(!p||p.f==='geraet'))return h;var d=document.createElement('div');d.innerHTML=h;
  if(!k){[].forEach.call(d.querySelectorAll('[data-act="kat-open"],[data-act="et-open"]'),function(b){b.remove()});var n=d.querySelector('[data-act="addrow"]');if(n)n.classList.add('primary')}
  else [].forEach.call(d.querySelectorAll('[data-act="kat-open"]'),function(b){[].forEach.call(b.childNodes,function(x){if(x.nodeType===3&&x.nodeValue==='Aus Gerätekatalog')x.nodeValue='Aus Katalog'})});
  return d.innerHTML}
function sgSchritte(e,L){var p=sgProfil(e);if(!e||(e.type!=='SR'&&e.type!=='WR'))return L;var br=p?p.b:'multimedia';
  L=L.filter(function(s){return !(/^(netzwerk|plattform|multiroom|bestand|geraet|material)$/.test(s.id)&&sgSchrittAus(s.id,br))});if(!p)return L;
  var o=[],wr=e.type==='WR';L.forEach(function(s){
    if(s.id==='plattform'||s.id==='multiroom')return;
    if(s.id==='leistung'){o.push({id:'leistung',t:'Anliegen des Kunden',short:'Anliegen',d:'In den Worten des Kunden. Steht so auf dem Rapport.',items:[{stack:[{k:'fehler_kunde',l:'Anliegen des Kunden',type:'area'}]}]});return}
    if(s.id==='geraet'&&p.f==='geraet'){o.push(Object.assign({},s,{items:(s.items||[]).filter(function(it){return !(it.grid&&it.grid.some(function(x){return x.k==='fw_nachher'}))||NETZ_BR[p.b]})}));return}
    if(s.id==='geraet'){if(p.L.length)o.push({id:'objekt',t:p.t,short:p.t,items:[{type:'objalt'},{grid:p.L.map(function(x){return {k:x.k,l:x.l,type:x.t==='datum'?'date':undefined,noDash:1}})}]});return}
    if(s.id==='bestand'){o.push({id:'bestand',t:s.t,short:'Befund',d:'Was du vorfindest.',items:[{stack:[{k:'bestand_text',l:'Befund',type:'area'}]},{type:'vorlage',typ:'befund',target:'in-bestand_text'}]});
      if(p.mw)o.push({id:'messwerte',t:'Messwerte',short:'Messwerte',items:[{type:'mw'}]});return}
    if(s.id==='auftrag'&&wr){o.push(Object.assign({},s,{items:(s.items||[]).map(function(it){return it.id==='eingang'?Object.assign({},it,{l:'Annahme'}):p.f!=='geraet'&&it.grid&&it.grid.some(function(x){return x.k==='zubehoer'})?Object.assign({},it,{grid:it.grid.map(function(x){return x.k==='zubehoer'?Object.assign({},x,{ph:''}):x})}):it})}));return}   /* «Fernbedienung, Kabel …» nur bei Geräten */
    if(s.id==='rueckgabe'){o.push(Object.assign({},s,p.f==='geraet'?{}:{d:''},{items:(s.items||[]).map(function(it){return it.id==='rueckgabe'&&!sgPost(e)?Object.assign({},it,{hint:''}):it})}));return}
    if(s.id==='arbeiten'){o.push(Object.assign({},s,{d:'Was du gemacht hast.',items:(s.items||[]).filter(function(it){return !(it.type==='vorlage'&&it.typ==='befund')}).map(function(it){var g=it.stack?'stack':it.grid?'grid':'',o={};if(!g)return it;   /* das Beispiel «Software aktualisiert» passt nur zu Multimedia */
      o[g]=it[g].map(function(f){return f.k==='arbeiten'&&f.hint?Object.assign({},f,{hint:''}):f});return Object.assign({},it,o)})}));return}
    if(s.id==='ergebnis'){o.push(Object.assign({},s,{t:'Ergebnis und Bemerkungen',items:(s.items||[]).map(function(it){if(it.type!=='ddins')return it;function gut(x){return sgSatzPasst(Array.isArray(x)?x[0]:x,p.f)}
      return Object.assign({},it,Array.isArray(it.opts)?{opts:it.opts.filter(gut)}:{},Array.isArray(it.list)?{list:it.list.filter(gut)}:{})}).filter(function(it){return it.type!=='ddins'||(it.opts||it.list||[]).length})}));return}
    o.push(s)});
  /* In der Werkstatt: annehmen, dann der Gegenstand und was der Kunde sagt; erst danach Befund, Material und Arbeit */
  if(wr){var R={kunde:1,auftrag:2,objekt:3,geraet:3,leistung:4,bestand:5,messwerte:6,netzwerk:7,material:8};o=o.map(function(s,i){return {s:s,i:i,r:R[s.id]||50}}).sort(function(a,b){return a.r-b.r||a.i-b.i}).map(function(x){return x.s})}
  return o}
/* Vorschläge fürs Ergebnis: Bei einem Raum oder einem Garten geht nichts an den Hersteller */
function sgSatzPasst(t,f){t=String(t);if(/EN 50678/.test(t))return false;if(f==='geraet')return true;if(/Gerät/.test(t))return false;
  if(/^(bau|ort|ohne)$/.test(f)&&/Werkstatt|Hersteller|Ersatzteil|reparierbar|Reparatur|Fehler erneut/.test(t))return false;
  return !(f==='holz'&&/Hersteller/.test(t))}
/* Mit der Post zurück gehen Geräte, Velos und Kleines, ein Auto nicht */
function sgPost(e){var p=sgProfil(e),a=auftragOf(e);if(a&&paketeOf(a).length)return true;return braucht('bestell')&&(!p||/^(geraet|velo|stueck)$/.test(p.f))}
var sgPakHTMLV242=sgPakHTML;sgPakHTML=function(e){return sgPost(e)?sgPakHTMLV242.apply(this,arguments):''};
var sectionFilledV242=sectionFilled;sectionFilled=function(e,sec){if(sec&&sec.id==='messwerte')return ((e.f||{}).messwerte||[]).some(function(m){return String(m.n||'').trim()&&String(m.w||'').trim()})?'filled':'';return sectionFilledV242.apply(this,arguments)};
var visibleSectionsV242=visibleSections;visibleSections=function(e){var L=visibleSectionsV242.apply(this,arguments);if(S.sgAbr)return L;try{return sgSchritte(e,L)}catch(x){console.warn(x);return L}};
function sgFeld(e){touch(e);try{renderCaseBar()}catch(x){}}
document.addEventListener('input',function(ev){var t=ev.target,f=t&&t.dataset&&t.dataset.mw;if(!f)return;var e=E(),z=t.closest('.mwz');if(!e||!z)return;e.f.messwerte=(e.f.messwerte||[]).map(function(m){if(m.id!==z.dataset.mwid)return m;var n=Object.assign({},m);n[f]=t.value;return n});touch(e)});

/* ----- Vorlagen «Befund» und «Arbeiten» nach Branche, solange der Admin keine eigenen geschrieben hat ----- */
var vorlagenV242=vorlagen;
vorlagen=function(typ){var m=/^(befund|arbeiten)(_|$)/.exec(String(typ)),B=brFirma();if(brMulti())return vorlagenV242.apply(this,arguments);var r=null;try{r=vorlagenRec()}catch(e){}if(r&&Array.isArray(r[typ]))return r[typ];
  if(!m){var V=vorlagenV242.apply(this,arguments);return brGeraete()||!Array.isArray(V)?V:V.filter(function(t){return !/Gerät/.test(String(t&&t.t||t))})}
  var e=S.view==='einsatz'?E():null,p=sgObj(e),K=p?[p.b]:B,o=[],da={};K.forEach(function(k){((m[1]==='befund'?BEF_PRESET:ARB_PRESET)[k]||[]).forEach(function(t){if(!da[t]){da[t]=1;o.push(t)}})});
  return o.concat(m[1]==='befund'?['Kein Fehler feststellbar, Funktion geprüft.','Ersatzteile nicht erhältlich.']:[])};

/* ----- Wer Servicegänge ausführt: nur Personen mit dem Bereich «Service» (Techniker) und der Admin ----- */
function sgDarf(){if(isAdmin())return true;var u=Auth.user;return !u||userBereiche(u.id).indexOf('service')>=0}
var SG_NEIN='Servicegänge führen Techniker aus. Der Admin legt das beim Benutzer fest.';
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||!Auth.unlocked)return;var a=b.dataset.act;if(!/^(t-start|sg-start|sgo-start|c-timer|svc-start|sig-open|sig-tap)$/.test(a)&&!(a==='nf-kind'&&/^(SR|SF|IA|WR)$/.test(b.dataset.k||''))&&!(a==='sg-jetzt'))return;if(sgDarf())return;ev.preventDefault();ev.stopImmediatePropagation();ev.stopPropagation();toast(SG_NEIN)},true);
if(typeof startTimer==='function'){var startTimerV242=startTimer;startTimer=function(){if(!sgDarf()){toast(SG_NEIN);return}return startTimerV242.apply(this,arguments)}}

/* ----- Rapport für den Kunden: eine klare Seite mit den Feldern der Branche ----- */
function prWort(t,lg){if(!t||lg==='de')return t;var x=null;try{x=t_(t)}catch(e){}if(x&&x!==t)return x;try{x=uiText(t,lg)}catch(e){}return x||t}
/* Sätze aus den Vorlagen («Bremsbeläge: ersetzt», «Probefahrt durchgeführt») stehen auf Rapport und Rechnung in der Sprache des Kunden; selber Geschriebenes bleibt, wie es ist */
var PR_SATZ=null;function prVorlage(t){if(!PR_SATZ){PR_SATZ={};BR242.forEach(function(b){(BEF_PRESET[b[0]]||[]).concat(ARB_PRESET[b[0]]||[]).forEach(function(x){PR_SATZ[x]=1})})}return PR_SATZ[t]===1}
function prZustand(t,lg){if(!t||!lg||lg==='de')return t;var i=t.indexOf(': ');return (i>1&&BR_W[t.slice(i+2)])||prVorlage(t)?(uiText(t,lg)||t):t}
var posTxtLV242=posTxtL;posTxtL=function(t){var r=posTxtLV242.apply(this,arguments);return DOCLG&&DOCLG!=='de'&&r===t&&typeof t==='string'?t.split(', ').map(function(x){return prZustand(x,DOCLG)}).join(', '):r};
function ohneSigWort(e){var t='Ohne Unterschrift des Kunden – vermerkt am ',lg=aLang(auftragOf(e));return lg==='en'?'Without customer signature – recorded on ':(DOC_I18N[lg]||{})[t]||t}
function prInput(e){var a=auftragOf(e)||{},k=kView(kundeOf(a))||{},f=e.f||{},p=sgProfil(e),sg=e.signer||{},S1=segs(e)[0],L=segs(e).filter(function(s){return s.stop}),z=e.zeit||{},sigOk=!!(e.sig&&e.sig.kunde),line=[sg.name,sg.ort].filter(function(x){return x&&String(x).trim()}).join(', '),lg=aLang(a);
  if(!sigOk&&e.ohneSig)line=prWort('Ohne Unterschrift des Kunden – vermerkt am ',lg)+fmtDate(isoOf(e.ohneSig.at));var tech=f.techniker&&f.techniker!=='–'?f.techniker:'';
  var ab=[['abrechnung_garantie','Garantie'],['abrechnung_garverl','Garantieverlängerung'],['abrechnung_kulanz','Kulanz'],['abrechnung_kosten','Kostenpflichtig'],['abrechnung_kva','Kostenvoranschlag verlangt']].filter(function(x){return f[x[0]]===true}).map(function(x){return x[1]});
  var O=objWerte(e).map(function(x){return [x.l,x.t==='datum'?fmtDate(x.v):x.v]});if(!O.length){var g='';try{g=geraetePaarText(a)}catch(x){}if(g)O=[['Gerät',g]]}
  function zl(t){return String(t||'').split('\n').map(function(x){return x.trim()}).filter(function(x){return x&&x!=='–'})}
  var i={type:'SF',lang:lg,form:'SA-01',nr:a.nr||'',lauf:e.lauf||1,bez:egBez(e),firma:firmaName(),kurz:1,kopf:{tech1:tech,tech2:persTech2(e,tech)},kunde:{nr:k.kundenNr||'',zeilen:adresseZeilen(k)},
    arb:{v:zl(f.arbeiten).map(function(t){return {t:t,x:true}}),a:[],test:false,ueber:false},mat:{free:(e.rows||[]).filter(function(r){return String(r.bezeichnung||r.artnr||'').trim()}).map(function(r){return {anz:[String(r.menge||'').trim(),String(r.einheit||'').trim()].filter(Boolean).join(' '),mat:[r.bezeichnung,r.artnr?'Art.-Nr. '+r.artnr:'',r.bemerkung].filter(Boolean).join(' · ')}}),ws:SA_WS.map(function(){return {anz:''}}),klein:{x:false}},ende:{folgeDatum:'',folgeZeit:''},
    sig:{png:sigOk?e.sig.kunde.png:null,datum:fmtDate(sg.datum||(sigOk?isoOf(e.sig.kunde.at):'')),line:line,ohne:!sigOk&&!!e.ohneSig},meta:{title:'Arbeitsrapport',form:'',nrLabel:'Auftrags-Nr.',nr:a.nr||'',kunde:kName(k)},closed:!!e.schliesstAuftrag};
  i.kr={kunde:clone(k),datum:(e.termin&&e.termin.datum)||f.datum||(S1?isoOf(S1.start):todayISO()),von:!z.korr&&S1&&L.length?fmtStamp(S1.start).split(', ')[1]:'',bis:!z.korr&&S1&&L.length?fmtStamp(L[L.length-1].stop).split(', ')[1]:'',min:arbeitMin(e),vor:0,fahrt:(z.anfahrtMin||0)>0,geraet:O.map(function(x){return x[1]}).slice(0,3).join(' · '),bem:String(f.bemerkungen||'').trim(),offen:'',nicht:false};
  i.pr={t:p.t||'',O:O,anl:zl(f.fehler_kunde),bef:zl(f.bestand_text),mw:mwDruck(f),ab:ab};return i}
async function buildProfilPdf(inp){var d=inp.kr,P=inp.pr,lg=inp.lang||'de',o=await reportDoc(lg,{serif:true,typ:'info'}),L=o.L,R=o.R;function T(t){return prWort(t,lg)}function Z1(t){return prZustand(t,lg)}
  function abs(A){A.forEach(function(t){o.para(roh(Z1(t)),10);o.y-=2});o.y-=5}
  o.head(lg==='en'?'WORK REPORT':t_('ARBEITSRAPPORT'),T('Auftrag ')+(inp.nr||'–')+' · '+fmtDate(d.datum));var wer=[inp.kopf.tech1,inp.kopf.tech2].filter(Boolean).join(', '),kd=adresseZeilen(d.kunde).join(', ')||inp.kunde.zeilen.join(', ');
  var K=[[T('Kunde'),roh(kd)],[T('Datum'),fmtDate(d.datum)+(d.von&&d.bis?', '+d.von+' – '+d.bis:'')]];if(wer)K.push([T('Ausgeführt von'),roh(wer)]);if(P.ab.length)K.push([T('Abrechnung'),P.ab.map(T).join(', ')]);o.kv(K,2);o.y-=2;
  if(P.O.length){o.bar(T(P.t||'Gerät'));o.kv(P.O.map(function(x){return [T(x[0]),roh(x[1])]}),3);o.y-=4}
  if(P.anl.length){o.bar(T('Anliegen des Kunden'));abs(P.anl)}if(P.bef.length){o.bar(T('Befund'));abs(P.bef)}
  o.bar(T('Ausgeführte Arbeiten'));if(inp.arb.v.length)inp.arb.v.forEach(function(x){o.need(18);var y=o.y;o.page.drawCircle({x:L+4,y:y+3.4,size:1.6,color:o.ink});o.para(roh(Z1(x.t)),10,{x:L+14,w:R-L-14});o.y-=3});else o.para('–',10);o.y-=5;
  if(P.mw.length){o.bar(T('Messwerte'));o.kv(P.mw.map(function(x){return [T(x[0]),roh(x[1])]}),3);o.y-=4}
  if(inp.mat.free.length){o.bar(T('Material'));inp.mat.free.forEach(function(r){o.need(18);if(r.anz)o.text(/^[\d.,]+$/.test(r.anz)?r.anz+' ×':r.anz,L+2,10,false,o.grey);o.para(roh(r.mat),10,{x:L+70,w:R-L-70});o.y-=3});o.y-=5}
  o.bar(T('Zeit'));var Z=[[T('Arbeitszeit'),d.min?fmtHM(d.min)+' h':'–']];if(d.fahrt)Z.push([T('Anfahrt'),T('Ja')]);o.kv(Z,3);
  if(d.bem){o.bar(T('Bemerkungen'));abs(d.bem.split('\n').filter(Boolean))}
  if(inp.kostenOffen){o.need(40);o.para(T(KOSTEN_SATZ),10,{bold:true});o.y-=8}await sgTageTab(o,inp);o.need(130+sgFlussH(o,inp));o.bar(T('Unterschrift Kunde'));o.para(sgBest(inp,T('Der Kunde bestätigt die ausgeführten Arbeiten und die angegebene Zeit.')),8.6,{color:o.grey});o.y-=4;sgFlussKasten(o,inp);
  if(inp.sig.png){try{var im=await o.doc.embedPng(inp.sig.png),bh=56,bw=im.width*(bh/im.height);if(bw>220){bw=220;bh=im.height*(bw/im.width)}o.page.drawImage(im,{x:L,y:o.y-bh,width:bw,height:bh});o.y-=bh+6}catch(x){o.y-=40}}else o.y-=inp.sig.ohne?6:46;
  o.page.drawLine({start:{x:L,y:o.y},end:{x:L+230,y:o.y},thickness:0.6,color:o.grey});o.y-=12;o.para([inp.sig.line,inp.sig.png?inp.sig.datum:''].filter(Boolean).join(', '),9);
  o.footer('');o.doc.setTitle(T('Arbeitsrapport ')+(inp.nr||''));o.doc.setAuthor(firmaName());return await o.doc.save()}
var docBytesV242=docBytes;docBytes=async function(d){if(d&&d.typ==='servicerapport'&&d.snap&&d.snap.input&&d.snap.input.pr){try{setDocLg(d.snap.input.lang||'de')}catch(e){}return buildProfilPdf(d.snap.input)}return docBytesV242.apply(this,arguments)};
var makeDocV242=makeDoc;makeDoc=function(a,typ,e){var d=makeDocV242.apply(this,arguments);try{if(typ==='servicerapport'&&d&&d.snap&&sgProfil(e)){d.snap.input=prInput(e);d.title='Arbeitsrapport · '+egBez(e)}}catch(x){console.warn(x)}return d};

/* ----- Das kurze Formular (der erste Weg beim Servicegang): statt «Gerät oder Objekt» die Felder der Branche ----- */
function anrUi(t){var l=uiLang();if(!t||!l||l==='de')return t;var r=null;try{r=uiAnrede(String(t),l)}catch(e){}return r||t}
var KROBJ={};
function krObjHTML(e,p){var t=objText(e),auf=KROBJ[e.id]!=null?KROBJ[e.id]:!t&&/^(fahrzeug|velo|anlage|stueck)$/.test(p.f)&&e.status!=='erledigt';
  return '<details class="ddgrp kfach krobj" style="margin:0"'+(auf?' open':'')+'><summary><span class="lab">'+esc(p.t)+'</span><span class="ddsum notr">'+esc(t)+'</span>'+I.chev+'</summary><div class="ddbody">'+itemHTML(e,{type:'objalt'})+
    itemHTML(e,{grid:p.L.map(function(x){return {k:x.k,l:x.l,type:x.t==='datum'?'date':undefined,noDash:1}})})+'</div></details>'}
var krKopfHTMLV242=krKopfHTML;
krKopfHTML=function(e){var h=krKopfHTMLV242.apply(this,arguments),p=sgObj(e);if(!p||!p.L.length)return h;var i=h.lastIndexOf('<label class="fld" style="margin:0">'),alt=String((e.f||{}).geraet_modell||'').trim();if(i<0||h.indexOf('data-k="geraet_modell"',i)<0)return h;
  return h.slice(0,i)+(String((e.f||{}).fehler_kunde||'').trim()?'<div class="note"><span class="notr">'+esc(e.f.fehler_kunde)+'</span></div>':'')+krObjHTML(e,p)+(alt?'<div style="margin:12px 0 0">'+h.slice(i):'</div>')+(alt?'</div>':'')};
document.addEventListener('input',function(ev){var d=ev.target&&ev.target.closest&&ev.target.closest('.krobj');if(!d)return;setTimeout(function(){var e=E(),s=d.querySelector(':scope>summary>.ddsum');if(e&&s)s.textContent=objText(e)},0)});
document.addEventListener('click',function(ev){var s=ev.target&&ev.target.closest&&ev.target.closest('.krobj>summary'),e=s&&E();if(e)KROBJ[e.id]=!s.parentNode.open},true);
/* «Kurz» und «Ausführlich»: Bei Multimedia sind das zwei Ansichten desselben Blatts. In anderen Branchen wechselt der Servicegang zwischen der kurzen Seite und den Schritten der Branche;
   Arbeiten und Bemerkung gehen in beide Richtungen mit, alles andere bleibt gespeichert. */
function sgTauschOk(e){return !!sgObj(e)&&!brMulti()&&/^(SF|SR)$/.test(e.type)&&e.status!=='erledigt'&&!(e.sig&&Object.keys(e.sig).some(function(k){return !!e.sig[k]}))}
function sgZeilen(t){return String(t||'').split('\n').map(function(x){return x.trim()}).filter(function(x){return x&&x!=='–'})}
function sgTausch(e,lang){var a=auftragOf(e),f=e.f||(e.f={}),z=saZeilen(e),q=SCHEMA[e.type].staffKey,n=SCHEMA[lang?'SR':'SF'].staffKey;if(q&&n&&q!==n&&f[q]&&!f[n])f[n]=f[q];
  if(lang){f.arbeiten=z.v.concat(z.a).filter(function(x){return x.x}).map(function(x){return x.t}).join('\n');if(sgZeilen(f.sa_besp_text).length)f.bemerkungen=f.sa_besp_text;
    var off=z.v.concat(z.a).filter(function(x){return !x.x}).map(function(x){return x.t});   /* Geplantes, das noch nicht getan ist, bleibt sichtbar */
    if(off.length){f.sa_offenz=mxText('Noch offen')+': '+off.join(', ');f.bemerkungen=sgZeilen(f.bemerkungen).concat([f.sa_offenz]).join('\n')}e.type='SR'}
  else{var T=sgZeilen(f.arbeiten),da={},K=['sa_v1','sa_v2','sa_v3'],i;for(i=1;i<=SA_N;i++)K.push('sa_a'+i);K.forEach(function(k){var t=String(f[k]||'').trim();if(!t)return;if(f[k+'_x']===true&&T.indexOf(t)<0){f[k]='';f[k+'_x']=false}else da[t]=1});
    T=T.filter(function(t){return !da[t]});var frei=K.slice(3).filter(function(k){return !String(f[k]||'').trim()});frei.forEach(function(k,j){if(!T.length)return;f[k]=j===frei.length-1?T.splice(0).join(', '):T.shift();f[k+'_x']=true});
    f.sa_besp_text=sgZeilen(f.bemerkungen).filter(function(t){return t!==f.sa_offenz}).join('\n');f.sa_offenz='';f.bemerkungen='';lsSet('servicemappe.sgKurz','1');e.type='SF'}
  touch(e,{now:true});if(a)syncGeraete(a);S.section=visibleSections(e)[0].id;render()}
var krSegHTMLV242=krSegHTML;krSegHTML=function(){var e=S.view==='einsatz'?E():null;return e&&sgObj(e)&&!brMulti()&&!sgTauschOk(e)?'':krSegHTMLV242.apply(this,arguments)};
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="kr-modus"]');if(!b||!Auth.unlocked||S.view!=='einsatz')return;var e=E(),lang=b.dataset.v==='0';if(!sgTauschOk(e))return;ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();if(lang!==(e.type==='SR'))sgTausch(e,lang)},true);
var sfWechselKarteV242=sfWechselKarte;sfWechselKarte=function(){var e=S.view==='einsatz'?E():null;if(!e||e.type!=='SR'||!sgTauschOk(e))return sfWechselKarteV242.apply(this,arguments);
  var q=document.querySelector('#content .sheet')||document.getElementById('content');if(q&&!document.querySelector('#content [data-act="kr-modus"]'))q.insertAdjacentHTML('afterbegin',krSegHTML(false))};
var renderSectionV242s=renderSection;renderSection=function(){var r=renderSectionV242s.apply(this,arguments),e=E();try{if(e&&e.type==='SR'&&sgTauschOk(e))sfWechselKarte()}catch(x){}return r};
var sfInputV242=sfInput;sfInput=function(e){var i=sfInputV242.apply(this,arguments);try{var p=i&&i.kr&&sgObj(e),f=e.f||{};if(p){var O=objWerte(e);if(O.length)i.kr.geraet='';
    i.kr.obj={t:p.t,O:O.map(function(x){return [x.l,x.t==='datum'?fmtDate(x.v):x.v]}),anl:sgZeilen(f.fehler_kunde),bef:sgZeilen(f.bestand_text),mw:mwDruck(f)}}}catch(x){console.warn(x)}return i};
function mwDruck(f){return (Array.isArray(f.messwerte)?f.messwerte:[]).filter(function(m){return String(m.n||'').trim()&&String(m.w||'').trim()}).map(function(m){return [m.n,m.w+(m.u?' '+m.u:'')]})}

/* Leeres Blatt zum Ausfüllen von Hand, mit den Feldern der Branche statt der Kabel-Listen */
async function leerProfilPdf(br){var lg=inLg()||'de',f=brFam(br),F=famFelder(f),o=await reportDoc(lg,{serif:true,typ:'info'}),L=o.L,W=o.R-o.L;o.unten=48;function T(t){return prWort(t,lg)}
  function linie(x,w,y){o.page.drawLine({start:{x:x,y:y},end:{x:x+w,y:y},thickness:0.5,color:o.grey})}
  function reihe(A,n){var cw=W/n;for(var i=0;i<A.length;i+=n){o.need(27);for(var j=0;j<n&&i+j<A.length;j++){o.text(T(A[i+j]),L+j*cw,7.4,false,o.grey);linie(L+j*cw,cw-14,o.y-17)}o.y-=27}}
  function zeilen(t,n){o.bar(T(t));for(var i=0;i<n;i++){o.need(17);o.y-=11;linie(L,W,o.y);o.y-=6}o.y-=4}
  o.head(lg==='en'?'WORK REPORT':t_('ARBEITSRAPPORT'),'');reihe(['Kunde','Adresse'],2);reihe(['Auftrags-Nr.','Datum','Ausgeführt von'],3);
  if(F.length){o.bar(T(famTitel(f)));reihe(F.map(function(x){return x.n}),3)}
  zeilen('Anliegen des Kunden',2);zeilen('Befund',2);zeilen('Ausgeführte Arbeiten',F.length>6?5:6);zeilen('Material',3);o.bar(T('Zeit'));reihe(['Von','Bis','Arbeitszeit','Anfahrt'],4);zeilen('Bemerkungen',1);
  o.bar(T('Unterschrift Kunde'));sgFlussKasten(o,{lang:lg,g246:sgLeer()});reihe(['Name','Datum','Unterschrift'],3);o.footer('');o.doc.setTitle(T('Arbeitsrapport '));o.doc.setAuthor(firmaName());return await o.doc.save()}
var saLeerPdfV242=saLeerPdf;saLeerPdf=async function(){if(brMulti())return saLeerPdfV242.apply(this,arguments);var d=DOCLG;try{var b=await leerProfilPdf(brFirma()[0]||'andere');if(await saveFile('Arbeitsrapport_leer.pdf',b,'application/pdf'))toast('Gespeichert')}catch(e){console.error(e);toast('Das Formular liess sich nicht erstellen.')}finally{DOCLG=d}};

/* ----- «Neu erfassen» und «Servicegang»: nur, was zur Firma passt, in ihren Worten ----- */
function brWorte(L){return L.filter(Boolean).map(function(x){return '<span>'+esc(x)+'</span>'}).join(' · ')}
function brKacheln(){var d=document.querySelector('#scrim .dialog');if(!d)return;function k(x){return d.querySelector('.sgwahl [data-k="'+x+'"],.sgwahl [data-type="'+x+'"]')}function weg(t){if(t&&t.parentNode.querySelectorAll('.tile:not([hidden])').length>1)t.remove()}
  var l=d.querySelector('.nfwege [data-act="nf-laden"] span');if(l&&(!brGeraete()||!braucht('laden')||!braucht('bestell')||!braucht('werkstatt')))l.innerHTML=brWorte(['Kundenanfrage',braucht('laden')&&'Verkauf',braucht('bestell')&&'Bestellung',braucht('werkstatt')&&'Werkstattreparatur']);
  if(!k('SF')&&!k('SR')&&!k('WR'))return;if(!braucht('werkstatt'))weg(k('WR'));if(brMulti())return;
  var B=brFirma();if(!B.length)B=['andere'];var b0=B[0],f=brFam(b0),ob=f==='ohne'?'':famTitel(f),sf=k('SF'),sr=k('SR'),ia=k('IA');
  if(sf)sf.querySelector('span').innerHTML=brWorte([ob,'Arbeiten','Material','Unterschrift']);
  if(sr){sr.querySelector('b').textContent='Ausführlich';sr.querySelector('span').innerHTML=brWorte([ob,'Anliegen des Kunden','Befund',!sgSchrittAus('messwerte',b0)&&'Messwerte','Arbeiten'])}
  if(ia&&!B.some(function(b){return /^(it|telko|smarthome|alarm|event)$/.test(b)})&&!recs('einsatz').some(function(e){return e.type==='IA'}))weg(ia)}
['newDialog','sgWahlDialog'].forEach(function(n){var f=window[n];if(typeof f!=='function')return;window[n]=function(){var r=f.apply(this,arguments);try{brKacheln()}catch(e){console.warn(e)}return r}});
var ladenDialogV242=ladenDialog;ladenDialog=function(){var r=ladenDialogV242.apply(this,arguments);if(!brGeraete()){var w=document.querySelector('#scrim .tile[data-k="WR"] b');if(w)w.textContent='Werkstattreparatur'}return r};

/* ----- Auftrag, Kunde und Rechnung bei Firmen ohne Geräte ----- */
/* Der Reiter «Geräte» bleibt weg, solange nichts darin steht */
var asecForV242=asecFor;asecFor=function(a){var L=asecForV242.apply(this,arguments);if(!a||!istService(a)||brGeraete()||vgList(a).length||gbRows(a).some(rowVoll))return L;return L.filter(function(x){return x[0]!=='vorb'})};
/* «Dazu erfassen»: nur Knöpfe, die zur Firma passen */
function dazuPasst(b){var x=b.dataset.act;if(x==='pak-neu')return braucht('bestell');if(x==='tg-neu'||(x==='asec'&&b.dataset.v==='vorb'))return brGeraete();return x!=='vg-new-a'||braucht('pend')}
/* Kundenseite: woran man bei diesem Kunden schon gearbeitet hat, das Neuste zuoberst */
function objKunde(k){var da={},L=[];recs('auftrag').forEach(function(a){if(a.kundeId!==k.id)return;einsaetzeOf(a).forEach(function(e){var t=objText(e);if(!t)return;var d=(e.termin&&e.termin.datum)||(e.f||{}).datum||isoOf(e.createdAt),x=da[t];if(!x){x=da[t]={t:t,w:sgObj(e).t,d:'',aid:''};L.push(x)}if(d>=x.d){x.d=d;x.aid=a.id}})});return L.sort(function(x,y){return x.d<y.d?1:-1})}
var kGerCardHTMLV242=kGerCardHTML;kGerCardHTML=function(k){var L=objKunde(k),h=brGeraete()||kGeraete(k).length?kGerCardHTMLV242.apply(this,arguments):'<div id="kGerCard" hidden></div>';if(!L.length)return h;
  return h+'<div class="card" id="kObjCard"><h2><span>'+esc(L[0].w)+'</span> <span class="cnt">'+L.length+'</span></h2><div class="filist">'+L.slice(0,20).map(function(x){return '<button type="button" class="wzeile" data-act="open-a" data-id="'+esc(x.aid)+'"><span class="lab notr">'+esc(x.t)+'</span><span class="ddsum notr">'+esc(fmtDate(x.d))+'</span>'+I.chevR+'</button>'}).join('')+'</div></div>'};
/* Betreff: «Rechnung R-00001 · VW Golf Variant, ZH 123 456» */
var briefDatenV242=briefDaten;briefDaten=function(a,re){var r=briefDatenV242.apply(this,arguments);try{if(r&&a&&!(re&&re.betreff)&&briefNeutral(a)&&!String(a.titel||'').trim()){var o=objAuftrag(a).map(function(x){return x.t}).join('; ');if(o)r.betreff+=' · '+o}}catch(e){console.warn(e)}return r};
/* Ohne Gerät ist der Brief neutral. Das Wort «Reparatur» kommt darin nicht vor, und wer keine Geräte hat, muss auch keines eintragen. */
var ohneGeraetV242=ohneGeraet;ohneGeraet=function(a){return !(a&&a.rechnung&&String(a.rechnung.geraet||'').trim())&&ohneGeraetV242.apply(this,arguments)};
var offenePunkteV242=offenePunkte;offenePunkte=function(a){var L=offenePunkteV242.apply(this,arguments);if(!a||!briefNeutral(a))return L;return L.map(function(x){return String(x).indexOf('Gerätebezeichnung fehlt')?x:brGeraete()?'Noch kein Gerät erfasst.':''}).filter(Boolean)};
var geraetCheckV242=geraetCheck;geraetCheck=function(a,fn){if(a&&!brGeraete()&&briefNeutral(a)){fn();return}return geraetCheckV242.apply(this,arguments)};
var rechSecHTMLV242=rechSecHTML;rechSecHTML=function(a){var h=rechSecHTMLV242.apply(this,arguments);if(brGeraete()||!a||!a.rechnung||String(a.rechnung.geraet||'').trim()||String(h).indexOf('data-rk="geraet"')<0)return h;var d=document.createElement('div');d.innerHTML=h;var f=d.querySelector('[data-rk="geraet"]');f=f&&f.closest('.fld');if(f)f.remove();return d.innerHTML};

/* ----- Admin › Servicegang einrichten ----- */
var SG_SCHRITT=[['geraet','Gerät, Fahrzeug, Anlage …'],['bestand','Bestandsaufnahme'],['messwerte','Messwerte'],['plattform','Plattform und Multiroom'],['netzwerk','Netzwerk'],['material','Material und Ersatzteile']];
function sgCfgHTML(){var B=brFirma(),m=brMulti(),F=[];if(!B.length)return '<div class="card"><h2>Zuerst die Branche wählen</h2><p class="hint" data-kurz="0" style="margin:0 0 12px">Danach richten sich Servicegang und Texte.</p>'+brZeileHTML(B,'firma')+'</div>';B.forEach(function(k){var f=brFam(k);if(f!=='multimedia'&&f!=='geraet'&&f!=='ohne'&&F.indexOf(f)<0)F.push(f)});var br=B.filter(function(k){return k!=='multimedia'})[0]||'multimedia';
  return '<div class="card"><h2>Schritte</h2><div class="bdl">'+SG_SCHRITT.filter(function(x){return x[0]!=='plattform'||m}).map(function(x){return '<label class="bdz"><input type="checkbox" data-sgschritt="'+x[0]+'"'+(sgSchrittAus(x[0],br)?'':' checked')+'><span class="bdt"><b>'+x[1]+'</b></span></label>'}).join('')+'</div><p class="hint" data-kurz="0" style="margin:10px 0 0">Kunde, Arbeiten, Zeit und Unterschrift gehören immer dazu. Gilt für neue und offene Servicegänge.</p><p class="hint" data-kurz="0" style="margin:6px 0 0"><span>Die Vorgabe richtet sich nach der Branche.</span> <button type="button" class="linkbtn inline" data-act="adm-tile" data-t="branche">Branche ändern</button></p></div>'+
  F.map(function(f){return '<div class="card"><h2><span><span>Felder</span>: <span>'+famTitel(f)+'</span></span></h2><div class="kdl" data-ffam="'+f+'">'+famFelder(f).map(function(x){return '<div class="kdz" data-id="'+esc(x.id)+'"><input data-ffeld="'+f+'" value="'+esc(sgFeldName(x.n))+'" aria-label="Bezeichnung"><button type="button" class="linkbtn" data-act="ff-weg" data-f="'+f+'">'+I.trash+'Entfernen</button></div>'}).join('')+'<button type="button" class="linkbtn mxneu" data-act="ff-neu" data-f="'+f+'">'+I.plus+'<span>Weiteres Feld</span></button></div>'+
    '<div class="actions" style="margin:10px 0 0"><button type="button" class="btn sm" data-act="ff-std" data-f="'+f+'">Auf Vorgabe zurücksetzen</button></div><p class="hint" data-kurz="0" style="margin:8px 0 0">Gilt für neue Servicegänge. Bestehende behalten ihre Felder.</p></div>'}).join('')}
function sgFeldName(n){return mxText(n)}
function ffSpeichern(f,L){var s=settings(),c=Object.assign({},s.sgCfg||{});c.felder=Object.assign({},c.felder||{});if(L)c.felder[f]=L;else delete c.felder[f];s.sgCfg=c;saveSettings(s)}
document.addEventListener('change',function(ev){var t=ev.target,d=t&&t.dataset;if(!d||!isAdmin())return;
  if(d.sgschritt){var s=settings(),c=Object.assign({},s.sgCfg||{});c.aus=Object.assign({},c.aus||{});c.aus[d.sgschritt]=!t.checked;s.sgCfg=c;saveSettings(s);return}
  if(d.ffeld){var f=d.ffeld,id=t.closest('.kdz').dataset.id,v=t.value.trim(),L=famFelder(f).map(function(x){return Object.assign({},x)}),x=L.filter(function(y){return y.id===id})[0];if(!v){t.value=x?sgFeldName(x.n):'';return}if(x){if(sgFeldName(x.n)===v)return;x.n=v}else L.push({id:id,n:v,t:''});ffSpeichern(f,L);toast('Gespeichert')}});
var admTilesHTMLV242c=admTilesHTML;
admTilesHTML=function(head,T){try{if(isAdmin()&&Array.isArray(T)&&!T.some(function(x){return x.id==='sgcfg'})){var i=T.map(function(x){return x.id}).indexOf('offene'),k={id:'sgcfg',dir:'auf',t:'Servicegang einrichten',ic:'wrench',s:'Branche, Schritte, Felder, Vorlagen',html:S.admSub==='sgcfg'?sgCfgHTML():''};if(i<0)T=T.concat([k]);else{T=T.slice();T.splice(i+1,0,k)}}}catch(e){console.warn(e)}return admTilesHTMLV242c.call(this,head,T)};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="br-"],[data-act^="ff-"],[data-act^="mw-"],[data-act^="obj-"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act,e;
  if(act==='br-auf'){ev.preventDefault();var z=b.dataset.ziel;brDialog(z==='w'?((ANS_W&&ANS_W.branchen)||[]):brFirma(),z);return}
  if(act==='br-w'){if(!BRD)return;var v=b.dataset.v,i=BRD.L.indexOf(v);if(i>=0)BRD.L.splice(i,1);else{if(BRD.L.length>=5){toast('Höchstens fünf Branchen.');return}BRD.L.push(v)}b.setAttribute('aria-pressed',String(i<0));return}
  if(act==='br-zu'){BRD=null;closeDialog();return}
  if(act==='br-ok'){if(!BRD)return;var L=BRD.L,ziel=BRD.ziel;BRD=null;closeDialog();if(ziel==='w'){ANS_W=ANS_W||{allein:null,arbeit:[]};ANS_W.branchen=L;stay();return}if(!isAdmin())return;brUebernehmen(L);if(ezWeiter())return;var m=document.querySelector('.main'),y=m?m.scrollTop:0;render();m=document.querySelector('.main');if(m)m.scrollTop=y;toast('Gespeichert');return}
  if(act==='ff-weg'){var f=b.dataset.f,id=b.closest('.kdz').dataset.id;ffSpeichern(f,famFelder(f).filter(function(x){return x.id!==id}));stay();return}
  if(act==='ff-neu'){var box=b.closest('.kdl'),n=newId();b.insertAdjacentHTML('beforebegin','<div class="kdz" data-id="'+n+'"><input data-ffeld="'+esc(b.dataset.f)+'" value="" aria-label="Bezeichnung"></div>');box.querySelector('.kdz[data-id="'+n+'"] input').focus();return}
  if(act==='ff-std'){ffSpeichern(b.dataset.f,null);stay();toast('Gespeichert');return}
  e=S.view==='einsatz'?E():null;if(!e||e.status==='erledigt')return;
  if(act==='mw-neu'){MWA.auf=newId();e.f.messwerte=(e.f.messwerte||[]).concat([{id:MWA.auf,n:'',w:'',u:''}]);touch(e);renderSection(true);var q=document.querySelectorAll('#mwBox [data-mw="n"]');if(q.length)q[q.length-1].focus();return}
  if(act==='mw-weg'){var mid=b.closest('.mwz').dataset.mwid;e.f.messwerte=(e.f.messwerte||[]).filter(function(x){return x.id!==mid});touch(e);renderSection(true);return}
  if(act==='obj-br'){var alt=e.pf;sgPf(e,b.dataset.v);touch(e);renderEinsatz();return}
  if(act==='obj-alt'){var q2=rec(b.dataset.id);if(!q2||!q2.pf||!e.pf)return;e.pf.L.forEach(function(x){var w=(q2.f||{})[x.k];e.f[x.k]=w==null||/^obj_(km|zust)$/.test(x.k)?'':w});touch(e);renderSection(true);return}   /* Kilometerstand und Zustand sind bei jedem Besuch neu */
});

