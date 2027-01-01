/* ---------- Bilanz und Erfolgsrechnung (nur Admin) ----------
   Doppelte Buchhaltung für die AG nach Schweizer Recht: Gliederung der Bilanz nach OR 959a, der Erfolgsrechnung nach OR 959b
   (Gesamtkostenverfahren). Kontenplan in Anlehnung an den Schweizer Kontenrahmen KMU, für die AG erweitert; Bezeichnungen und
   Nummern lassen sich anpassen, eigene Konten ergänzen und alte archivieren.
   Datenarten (alle in KINDS): konto = Anpassungen am Kontenplan (Standardkonten stehen im Code), buchung = unveränderlich
   (Korrektur nur durch Storno und neue Buchung), gjahr = Geschäftsjahr (Eröffnung, Abschluss, Archiv mit Prüfsumme).
   Beträge in der Berechnung immer in Rappen (ganze Zahlen). «Saldo» = Soll minus Haben ("net debit"). */
var BIL_STD=[
 /* Nr|Bezeichnung|Art (akt/pas/ert/auf)|Position|m = Minusposten|Hinweis */
 '1000|Kasse|akt|fm','1010|Postkonto|akt|fm','1020|Bank (Kontokorrent)|akt|fm','1021|Bank 2|akt|fm',
 '1045|Guthaben Kreditkarten und Zahlungsdienste (z. B. TWINT)|akt|fm',
 '1060|Wertschriften, kurzfristig gehalten (mit Börsenkurs)|akt|fm','1069|Wertberichtigung Wertschriften kurzfristig|akt|fm|m',
 '1100|Forderungen aus Lieferungen und Leistungen (Debitoren)|akt|ford_ll','1109|Delkredere (Wertberichtigung Forderungen)|akt|ford_ll|m',
 '1140|Vorschüsse und kurzfristige Darlehen|akt|ford_ue||Forderungen gegenüber Aktionären und Organen sind gesondert auszuweisen (OR 959a).',
 '1170|Vorsteuer auf Material-, Waren-, Dienstleistungs- und Energieaufwand|akt|ford_ue',
 '1171|Vorsteuer auf Investitionen und übrigem Betriebsaufwand|akt|ford_ue',
 '1176|Guthaben Verrechnungssteuer|akt|ford_ue','1180|Forderungen gegenüber Sozialversicherungen|akt|ford_ue','1190|Übrige kurzfristige Forderungen|akt|ford_ue',
 '1200|Handelswaren (Warenlager)|akt|vorraete','1210|Ersatzteile und Material|akt|vorraete','1250|Handelswaren in Konsignation|akt|vorraete',
 '1280|Nicht fakturierte Dienstleistungen (Arbeiten in Ausführung)|akt|vorraete',
 '1300|Aktive Rechnungsabgrenzung (transitorische Aktiven)|akt|ara',
 '1400|Wertschriften des Anlagevermögens|akt|fin','1409|Wertberichtigung Wertschriften Anlagevermögen|akt|fin|m','1440|Langfristige Darlehen (gewährt)|akt|fin',
 '1480|Beteiligungen|akt|bet','1489|Wertberichtigung Beteiligungen|akt|bet|m',
 '1500|Maschinen und Apparate|akt|sach','1509|Wertberichtigung Maschinen und Apparate|akt|sach|m',
 '1510|Mobiliar und Einrichtungen (Laden, Showroom, Werkstatt)|akt|sach','1519|Wertberichtigung Mobiliar und Einrichtungen|akt|sach|m',
 '1520|Büromaschinen, Informatik, Kommunikation|akt|sach','1529|Wertberichtigung Büromaschinen und Informatik|akt|sach|m',
 '1530|Fahrzeuge|akt|sach','1539|Wertberichtigung Fahrzeuge|akt|sach|m',
 '1540|Werkzeuge und Messgeräte|akt|sach','1549|Wertberichtigung Werkzeuge und Messgeräte|akt|sach|m',
 '1600|Geschäftsliegenschaften|akt|sach','1609|Wertberichtigung Geschäftsliegenschaften|akt|sach|m',
 '1700|Patente, Marken, Lizenzen, Rechte|akt|imm','1709|Wertberichtigung Patente, Marken, Lizenzen|akt|imm|m',
 '1770|Goodwill|akt|imm','1779|Wertberichtigung Goodwill|akt|imm|m',
 '1850|Nicht einbezahltes Aktienkapital|akt|ak_ne||Nur bei noch nicht voll liberiertem Aktienkapital (OR 959a).',
 '2000|Verbindlichkeiten aus Lieferungen und Leistungen (Kreditoren)|pas|verb_ll','2030|Erhaltene Anzahlungen von Kunden|pas|verb_ll',
 '2100|Bankverbindlichkeiten (kurzfristig)|pas|verb_vk','2120|Verbindlichkeiten aus Finanzierungsleasing (kurzfristig)|pas|verb_vk','2140|Übrige verzinsliche Verbindlichkeiten (kurzfristig)|pas|verb_vk',
 '2200|Umsatzsteuer (geschuldete MWST)|pas|verb_uek','2201|Abrechnungskonto MWST (ESTV)|pas|verb_uek',
 '2206|Verrechnungssteuer (geschuldet)|pas|verb_uek','2208|Direkte Steuern (geschuldet)|pas|verb_uek','2209|Quellensteuer (geschuldet)|pas|verb_uek',
 '2210|Übrige kurzfristige Verbindlichkeiten|pas|verb_uek',
 '2260|Kontokorrent Aktionäre und Nahestehende (kurzfristig)|pas|verb_uek||Verbindlichkeiten gegenüber Aktionären und Organen sind gesondert auszuweisen (OR 959a).',
 '2261|Beschlossene Ausschüttungen (Dividenden)|pas|verb_uek||Nach dem Beschluss der Generalversammlung bis zur Auszahlung.',
 '2269|Verrechnung mit der anderen Buchhaltung|pas|verb_uek||Gegenseite der übernommenen Bestände nach einem Währungswechsel.',
 '2270|Verbindlichkeiten Sozialversicherungen und Vorsorge (AHV, ALV, BVG, UVG)|pas|verb_uek',
 '2300|Passive Rechnungsabgrenzung (transitorische Passiven)|pas|pra','2330|Kurzfristige Rückstellungen|pas|pra',
 '2400|Bankverbindlichkeiten (langfristig)|pas|verb_vl','2420|Verbindlichkeiten aus Finanzierungsleasing (langfristig)|pas|verb_vl','2430|Obligationenanleihen|pas|verb_vl',
 '2450|Darlehen (langfristig)|pas|verb_vl','2451|Hypotheken|pas|verb_vl',
 '2500|Übrige langfristige Verbindlichkeiten|pas|verb_ul','2510|Darlehen von Aktionären (langfristig)|pas|verb_ul',
 '2600|Rückstellungen (langfristig)|pas|rueck','2610|Garantierückstellungen|pas|rueck','2620|Steuerrückstellungen|pas|rueck',
 '2800|Aktienkapital|pas|ak||Grundkapital der AG (OR 621 ff.).','2810|Partizipationskapital|pas|ak',
 '2900|Gesetzliche Kapitalreserve|pas|kr||Agio und weitere Einlagen (OR 671).',
 '2950|Gesetzliche Gewinnreserve|pas|gr||Zuweisungen aus dem Gewinn nach OR 671.','2955|Aufwertungsreserve|pas|gr',
 '2960|Freiwillige Gewinnreserven|pas|fr','2965|Eigene Kapitalanteile (Minusposten)|pas|eka|m',
 '2970|Gewinnvortrag / Verlustvortrag|pas|gv||Verlustvortrag als Minus-Saldo.',
 '2979|Jahresgewinn / Jahresverlust (abgeschlossene Jahre, noch nicht verwendet)|pas|gv||Das Ergebnis des laufenden Jahres wird beim Jahresabschluss hierher übernommen. Die Gewinnverwendung beschliesst die Generalversammlung.',
 '3200|Handelserlöse (Verkauf Geräte)|ert|erl','3210|Handelserlöse Zubehör und Kabel|ert|erl',
 '3400|Dienstleistungserlöse (Service, Reparatur)|ert|erl','3410|Erlöse Installation und Montage|ert|erl','3430|Erlöse Kostenvoranschläge und Abklärungen|ert|erl',
 '3600|Übrige Erlöse (z. B. Versand, Porto)|ert|erl',
 '3800|Erlösminderungen (Rabatte, Skonti, Preisnachlässe)|ert|erl|m','3805|Verluste aus Forderungen (Debitorenverluste)|ert|erl|m','3809|Veränderung Delkredere|ert|erl',
 '3900|Bestandesänderungen unfertige Erzeugnisse und nicht fakturierte Dienstleistungen|ert|best','3901|Bestandesänderungen fertige Erzeugnisse|ert|best',
 '4000|Materialaufwand (Ersatzteile, Verbrauchsmaterial)|auf|mat','4090|Bestandesänderung Material|auf|mat',
 '4200|Handelswarenaufwand (Einkauf Geräte)|auf|mat','4210|Handelswarenaufwand Zubehör|auf|mat','4290|Bestandesänderung Handelswaren|auf|mat',
 '4400|Aufwand für bezogene Dienstleistungen (Subunternehmer)|auf|mat','4700|Einkaufsnebenkosten (Fracht, Zoll)|auf|mat',
 '4900|Einkaufsrabatte und Skonti (Aufwandminderung)|auf|mat|m',
 '5000|Lohnaufwand|auf|pers','5010|Verwaltungsratshonorare|auf|pers',
 '5700|AHV, IV, EO, ALV|auf|pers','5710|Familienausgleichskasse (FAK)|auf|pers','5720|Berufliche Vorsorge (BVG)|auf|pers',
 '5730|Unfallversicherung (UVG)|auf|pers','5740|Krankentaggeldversicherung|auf|pers',
 '5800|Übriger Personalaufwand|auf|pers','5810|Aus- und Weiterbildung|auf|pers','5820|Spesenentschädigungen (effektiv)|auf|pers','5830|Spesenentschädigungen (pauschal)|auf|pers',
 '5900|Leistungen Dritter (Temporärpersonal)|auf|pers',
 '6000|Mietzins Geschäftsräume|auf|bauf','6010|Nebenkosten Geschäftsräume|auf|bauf','6040|Reinigung|auf|bauf','6090|Übriger Raumaufwand|auf|bauf',
 '6100|Unterhalt und Reparaturen|auf|bauf','6105|Leasingaufwand mobile Sachanlagen|auf|bauf','6120|Kleinanschaffungen (nicht aktiviert)|auf|bauf',
 '6200|Fahrzeugunterhalt und Reparaturen|auf|bauf','6210|Betriebsstoffe Fahrzeuge|auf|bauf','6220|Fahrzeugversicherung und -abgaben|auf|bauf',
 '6260|Fahrzeugleasing und -miete|auf|bauf','6290|Transport- und Frachtaufwand|auf|bauf',
 '6300|Sachversicherungen und Betriebshaftpflicht|auf|bauf','6360|Abgaben, Gebühren, Bewilligungen|auf|bauf',
 '6400|Energie (Strom, Gas, Wasser)|auf|bauf','6460|Entsorgung und Recycling (vRG)|auf|bauf',
 '6500|Büromaterial, Drucksachen, Fachliteratur|auf|bauf','6510|Telefon, Internet, Porti|auf|bauf','6520|Beiträge, Spenden, Trinkgelder|auf|bauf',
 '6530|Buchführungs-, Treuhand- und Rechtsberatungsaufwand|auf|bauf','6540|Verwaltungsrat und Generalversammlung (Spesen, Kosten)|auf|bauf','6545|Revisionsstelle|auf|bauf',
 '6570|Informatikaufwand (Software, Lizenzen, Cloud)|auf|bauf',
 '6600|Werbeaufwand (Inserate, Online)|auf|bauf','6610|Werbematerial und Drucksachen|auf|bauf','6620|Schaufenster, Dekoration, Showroom|auf|bauf',
 '6640|Reisespesen und Kundenbetreuung|auf|bauf','6660|Kundenanlässe und Events|auf|bauf',
 '6700|Sonstiger betrieblicher Aufwand|auf|bauf',
 '6800|Abschreibungen auf Sachanlagen|auf|abs','6820|Abschreibungen auf immateriellen Werten|auf|abs',
 '6900|Zinsaufwand|auf|fina','6940|Bank- und Postspesen, Kartengebühren|auf|fina','6942|Kursverluste|auf|fina',
 '6950|Zinsertrag|ert|fine','6952|Kursgewinne|ert|fine','6970|Übriger Finanzertrag|ert|fine',
 '7000|Ertrag Nebenbetrieb|ert|neb','7010|Aufwand Nebenbetrieb|auf|neb','7500|Ertrag betriebliche Liegenschaft|ert|neb','7510|Aufwand betriebliche Liegenschaft|auf|neb',
 '8000|Betriebsfremder Aufwand|auf|bfr','8100|Betriebsfremder Ertrag|ert|bfr',
 '8500|Ausserordentlicher, einmaliger oder periodenfremder Aufwand|auf|ao','8510|Ausserordentlicher, einmaliger oder periodenfremder Ertrag|ert|ao',
 '8900|Direkte Steuern (Gewinn- und Kapitalsteuer)|auf|steu'];
/* Gliederung der Bilanz (OR 959a) und der Erfolgsrechnung (OR 959b) */
var BIL_AKT=[['Umlaufvermögen',0,[['fm','Flüssige Mittel und kurzfristig gehaltene Aktiven mit Börsenkurs'],['ford_ll','Forderungen aus Lieferungen und Leistungen'],['ford_ue','Übrige kurzfristige Forderungen'],['vorraete','Vorräte und nicht fakturierte Dienstleistungen'],['ara','Aktive Rechnungsabgrenzungen']]],
  ['Anlagevermögen',0,[['fin','Finanzanlagen'],['bet','Beteiligungen'],['sach','Sachanlagen'],['imm','Immaterielle Werte'],['ak_ne','Nicht einbezahltes Aktienkapital']]]];
var BIL_PAS=[['Kurzfristiges Fremdkapital',0,[['verb_ll','Verbindlichkeiten aus Lieferungen und Leistungen'],['verb_vk','Kurzfristige verzinsliche Verbindlichkeiten'],['verb_uek','Übrige kurzfristige Verbindlichkeiten'],['pra','Passive Rechnungsabgrenzungen und kurzfristige Rückstellungen']]],
  ['Langfristiges Fremdkapital',0,[['verb_vl','Langfristige verzinsliche Verbindlichkeiten'],['verb_ul','Übrige langfristige Verbindlichkeiten'],['rueck','Rückstellungen und vom Gesetz vorgesehene ähnliche Positionen']]],
  ['Eigenkapital',1,[['ak','Aktienkapital'],['kr','Gesetzliche Kapitalreserve'],['gr','Gesetzliche Gewinnreserve'],['fr','Freiwillige Gewinnreserven'],['gv','Gewinnvortrag / Verlustvortrag (kumulierte Verluste)'],['eka','Eigene Kapitalanteile (Minusposten)']]]];
var BIL_ER=[['erl','Nettoerlöse aus Lieferungen und Leistungen'],['best','Bestandesänderungen an unfertigen und fertigen Erzeugnissen und nicht fakturierten Dienstleistungen'],['mat','Aufwand für Material, Waren und Drittleistungen'],['pers','Personalaufwand'],['bauf','Übriger betrieblicher Aufwand'],['abs','Abschreibungen und Wertberichtigungen auf Positionen des Anlagevermögens'],['fina','Finanzaufwand'],['fine','Finanzertrag'],['neb','Betriebliche Nebenerfolge (Nebenbetriebe, Liegenschaften)'],['bfr','Betriebsfremder Aufwand und Ertrag'],['ao','Ausserordentlicher, einmaliger oder periodenfremder Aufwand und Ertrag'],['steu','Direkte Steuern']];
/* Buchungsvorlagen (füllen nur die Konten vor, alles bleibt änderbar): id, Titel, Soll, Haben, Text, MWST (vst = Vorsteuer, ust = Umsatzsteuer) */
var BIL_TEMPL=[
 ['rg_bez','Eingangsrechnung bezahlt (Aufwand, per Bank)','6700','1020','Eingangsrechnung','vst'],
 ['wareneinkauf','Wareneinkauf auf Rechnung (Kreditor)','4200','2000','Wareneinkauf','vst'],
 ['kred_zahlung','Lieferantenrechnung bezahlt (Kreditor, per Bank)','2000','1020','Zahlung Lieferant',''],
 ['rg_stellen','Ausgangsrechnung gestellt (Debitor)','1100','3400','Rechnung Kunde','ust'],
 ['kunde_zahlt','Kundenzahlung eingegangen (Debitor, per Bank)','1020','1100','Zahlung Kunde',''],
 ['bar_verkauf','Barverkauf oder Kartenzahlung (Handelserlös)','1000','3200','Verkauf Gerät','ust'],
 ['lohn','Lohn bezahlt (per Bank)','5000','1020','Lohn',''],
 ['sozial','Sozialversicherungen bezahlt (AHV, BVG, UVG)','5700','1020','Sozialversicherungsbeiträge',''],
 ['miete','Miete bezahlt (per Bank)','6000','1020','Mietzins',''],
 ['mwst_zahlung','MWST-Zahlung an die ESTV (per Bank)','2201','1020','MWST-Zahlung ESTV',''],
 ['abschreibung','Abschreibung auf Sachanlagen','6800','1519','Abschreibung',''],
 ['aktienkapital','Aktienkapital einbezahlt (per Bank)','1020','2800','Einzahlung Aktienkapital',''],
 ['darlehen','Darlehen von Aktionär erhalten (per Bank)','1020','2510','Darlehen Aktionär',''],
 ['steuern','Steueraufwand (geschuldete Gewinn- und Kapitalsteuer)','8900','2208','Gewinn- und Kapitalsteuer',''],
 ['gewinnverw','Gewinnverwendung: Vortrag auf neue Rechnung','2979','2970','Gewinnverwendung gemäss Generalversammlung',''],
 ['dividende','Dividende beschlossen (gemäss Generalversammlung)','2979','2261','Dividende gemäss Generalversammlung','']];
var BIL={tab:'uebersicht',gj:0,detail:false,m:'',konto:'',q:'',kq:'',n:80,modus:'einfach',draft:null,korr:null,_std:null};
var BIL_WK={'2269':1,'6942':1,'6952':1};   /* nur nach einem Währungswechsel im Kontenplan */
var BIL_EITHER={'2269':1,'2201':1,'2970':1,'2979':1,'1100':1,'2000':1,'3809':1};   /* Konten, die legitim auf beiden Seiten stehen können */
function bc(x){x=+x||0;var g=gT(),r=Math.round(parseFloat((Math.abs(x)*g).toPrecision(g===1000?14:12)));return (x<0?-r:r)||0}   /* Franken → Rappen: kaufmännisch gerundet, ohne Fliesskomma-Fehler (1.005 → 1.01) */
/* Strenge Betragseingabe für die Buchhaltung: liefert Franken als Zahl, 0 bei leerem Feld und NaN, wenn die Eingabe kein klarer Betrag ist
   (z. B. «12abc», «1e3», drei Nachkommastellen). Erlaubt sind Tausendertrenner (Apostroph, Leerschlag) und das Komma als Dezimalzeichen.
   Die allgemeine Funktion num() liest «1 234.50» als 1 – für Buchungen wäre das ein stiller Fehler. */
function bilNum(v){
  var t=String(v==null?'':v).replace(/[\s\u00a0\u2009\u202f]/g,'').replace(/['\u2018\u2019\u00b4\u02bc]/g,'').replace(/\u2212/g,'-');
  if(t==='')return 0;
  if(g3Ist()){if(/^-?\d+([.,]\d{1,3})?$/.test(t))return parseFloat(t.replace(',','.'));if(/^-?\d{1,3}(\.\d{3})+,\d{1,3}$/.test(t))return parseFloat(t.replace(/\./g,'').replace(',','.'));if(/^-?\d{1,3}(,\d{3})+\.\d{1,3}$/.test(t))return parseFloat(t.replace(/,/g,''));return NaN}
  if(/^-?\d+([.,]\d{1,2})?$/.test(t))return parseFloat(t.replace(',','.'));
  if(/^-?\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t))return parseFloat(t.replace(/\./g,'').replace(',','.'));
  if(/^-?\d{1,3}(,\d{3})+\.\d{1,2}$/.test(t))return parseFloat(t.replace(/,/g,''));
  return NaN}
function bilBetragFehler(){return gS()===3?'Bitte einen gültigen Betrag eintragen.':bilBetragFehler()}
var BIL_BETRAG_FEHLER='Bitte einen gültigen Betrag eintragen, z. B. 1\'234.50 (höchstens zwei Nachkommastellen, keine Buchstaben).';
var BIL_MAXC=99999999999;   /* höchster Betrag pro Zeile in Rappen (CHF 999 Mio.), damit alle Summen exakt bleiben */
function bilFmt(c){return buIn(function(){return chf((c||0)/gT())})}
function bilTypNr(nr){var c=String(nr).charAt(0);return c==='1'?'akt':c==='2'?'pas':c==='3'?'ert':'auf'}
function bilGrNr(nr,typ){var n=parseInt(String(nr).slice(0,4),10)||0;
  if(typ==='akt')return n<1100?'fm':n<1140?'ford_ll':n<1200?'ford_ue':n<1300?'vorraete':n<1400?'ara':n<1480?'fin':n<1500?'bet':n<1700?'sach':n<1850?'imm':'ak_ne';
  if(typ==='pas')return n<2100?'verb_ll':n<2200?'verb_vk':n<2300?'verb_uek':n<2400?'pra':n<2500?'verb_vl':n<2600?'verb_ul':n<2800?'rueck':n<2900?'ak':n<2950?'kr':n<2960?'gr':n<2965?'fr':n<2970?'eka':'gv';
  return n<3900?'erl':n<4000?'best':n<5000?'mat':n<6000?'pers':n<6800?'bauf':n<6900?'abs':n<6950?'fina':n<7000?'fine':n<8000?'neb':n<8500?'bfr':n<8900?'ao':'steu'}
function bilGruppen(typ){var o=[];if(typ==='akt')BIL_AKT.forEach(function(s){s[2].forEach(function(g){o.push(g)})});else if(typ==='pas')BIL_PAS.forEach(function(s){s[2].forEach(function(g){o.push(g)})});else o=BIL_ER.slice();return o}
function bilGrOk(typ,gr){return bilGruppen(typ).some(function(g){return g[0]===gr})}
function bilGr(ko){return bilGrOk(ko.typ,ko.gr)?ko.gr:bilGrNr(ko.nr,ko.typ)}
function bilGrLabel(gr){var l='';BIL_AKT.concat(BIL_PAS).forEach(function(s){s[2].forEach(function(g){if(g[0]===gr)l=g[1]})});BIL_ER.forEach(function(g){if(g[0]===gr)l=g[1]});return l||gr}
var BIL_TYPL={akt:'Aktivkonto (Bilanz)',pas:'Passivkonto (Bilanz)',ert:'Ertragskonto (Erfolgsrechnung)',auf:'Aufwandkonto (Erfolgsrechnung)'};
/* ---- Kontenplan: Standardkonten (Code) + Anpassungen (Datensätze «konto») ---- */
function bilStdMap(){if(BIL._std)return BIL._std;var m={};BIL_STD.forEach(function(s){var p=s.split('|');m[p[0]]={nr:p[0],name:p[1],typ:p[2],gr:p[3],m:p[4]==='m',bem:p[5]||'',std:true}});return (BIL._std=m)}
function bilKMap(){var o={},std=bilStdMap();
  Object.keys(std).forEach(function(k){var x=std[k];if(BIL_WK[k]&&!buGetrennt())return;o[k]={nr:x.nr,name:x.name,typ:x.typ,gr:x.gr,m:x.m,bem:x.bem,std:true,inaktiv:false}});
  bilRecs('konto').forEach(function(r){var x=o[r.nr];
    if(x){if(r.name)x.name=r.name;if(r.bem!=null)x.bem=r.bem;x.inaktiv=!!r.inaktiv;x.rid=r.id}
    else if(r.nr&&r.typ)o[r.nr]={nr:r.nr,name:r.name||r.nr,typ:r.typ,gr:r.gr||'',m:!!r.m,bem:r.bem||'',custom:true,inaktiv:!!r.inaktiv,rid:r.id}});
  return o}
function bilKey(nr){return String(nr).padEnd(6,'0')+'|'+nr}
function bilKList(){var o=bilKMap();return Object.keys(o).sort(function(a,b){var x=bilKey(a),y=bilKey(b);return x<y?-1:x>y?1:0}).map(function(k){return o[k]})}
/* ---- Geschäftsjahr ---- */
function bilEndM(){var m=parseInt(settings().bilGjEndeM,10);return (m>=1&&m<=12)?m:12}
function bilGjOf(iso){var y=+String(iso).slice(0,4),m=+String(iso).slice(5,7),e=bilEndM();return m<=e?y:y+1}
function bilBis(gj){var e=bilEndM(),d=new Date(gj,e,0);return gj+'-'+pad2(e)+'-'+pad2(d.getDate())}
function bilVon(gj){return buVon(gj,bilVon0(gj))}
function bilVon0(gj){var e=bilEndM();return e===12?gj+'-01-01':(gj-1)+'-'+pad2(e+1)+'-01'}
function bilGjLabel(gj){var e=bilEndM();return e===12?String(gj):(gj-1)+'-'+String(gj).slice(2)}
function bilGjRec(gj){return buGjRec(gj)}
/* Aufbewahrung: gesetzlich mindestens 10 Jahre ab Ende des Geschäftsjahres (OR 958f), in dieser App 20 Jahre */
function bilAufbBis(gj,jahre){var b=bilBis(gj);return (+b.slice(0,4)+(jahre||LOESCH_JAHRE))+b.slice(4)}
function bilGjOffen(gj){var g=bilGjRec(gj);return !(g&&g.closed)}
function bilGjEnsure(gj){var g=bilGjRec(gj);if(g)return g;var now=Date.now();
  g={id:buGjId(gj),kind:'gjahr',createdAt:now,updatedAt:now,dataChangedAt:now,gj:gj,eroeff:null,closed:null,reopened:[],hist:[]};
  if(Auth.user){g.createdBy=Auth.user.id;g.createdByName=Auth.user.name;g.createdByKz=meKz()}
  buMarke(g);bilSave(g,true);return g}
function bilFirstGj(){var f=0;bilRecs('buchung').forEach(function(r){if(r.gj&&(!f||r.gj<f))f=r.gj});bilRecs('gjahr').forEach(function(r){if(r.gj&&(!f||r.gj<f))f=r.gj});return f}
function bilHatDaten(){return bilRecs('buchung').length>0||bilRecs('gjahr').length>0}
/* Erstes Geschäftsjahr mit manueller Eröffnungsbilanz = Beginn der Buchhaltung in der App. Davor wird nicht gebucht. */
function bilStartGj(){var f=0;bilRecs('gjahr').forEach(function(r){if(r.gj&&r.eroeff&&Object.keys(r.eroeff).length&&(!f||r.gj<f))f=r.gj});return f}
/* ---- Berechnung ---- */
/* Eröffnungssalden eines Geschäftsjahres: aus dem abgeschlossenen Vorjahr, sonst live aus dem Vorjahr (vorläufig), sonst manuell erfasst */
function bilEroeff(gj,depth){
  depth=depth||0;
  var prev=bilGjRec(gj-1);
  if(prev&&prev.closed&&prev.closed.schluss)return {s:buZehn(prev.closed.schluss,prev.closed.f),src:'abschluss',at:prev.closed.at};
  var first=bilFirstGj();
  if(first&&gj>first&&depth<40){var pm=bilModellFuer(gj-1,depth+1);return {s:pm.schluss,src:'vorjahr',vorlaeufig:true}}
  var cur=bilGjRec(gj);
  if(cur&&cur.eroeff)return {s:buZehn(cur.eroeff,cur.f),src:'manuell',at:cur.eroeffAt};
  return {s:{},src:'leer'}}
function bilModellFuer(gj,depth){var g=bilGjRec(gj);if(g&&g.closed&&g.closed.m)return buZehn(g.closed.m,g.closed.f);return bilModell(gj,depth)}
function bilModell(gj,depth){
  var K=bilKMap(),op=bilEroeff(gj,depth||0),open=op.s||{},mv={},nb=0;
  bilRecs('buchung').forEach(function(r){if(r.gj!==gj)return;nb++;(r.z||[]).forEach(function(z){mv[z.k]=(mv[z.k]||0)+bc(z.s)-bc(z.h)})});
  var rows={},nrs={},G={},res=0;
  Object.keys(open).forEach(function(k){nrs[k]=1});Object.keys(mv).forEach(function(k){nrs[k]=1});
  Object.keys(nrs).forEach(function(k){
    var ko=K[k]||{nr:k,name:'Konto '+k+' (nicht im Kontenplan)',typ:bilTypNr(k),gr:'',m:false};
    var isB=ko.typ==='akt'||ko.typ==='pas',o=isB?(open[k]||0):0,m=mv[k]||0;
    if(!o&&!m)return;
    var gr=bilGr(ko);rows[k]={nr:k,name:ko.name,typ:ko.typ,gr:gr,o:o,m:m,c:o+m,minus:!!ko.m};
    G[gr]=(G[gr]||0)+(ko.typ==='akt'?o+m:(ko.typ==='pas'?-(o+m):-m));
    if(!isB)res-=m});
  var A=0,P=0;
  BIL_AKT.forEach(function(s){s[2].forEach(function(g){A+=G[g[0]]||0})});
  BIL_PAS.forEach(function(s){s[2].forEach(function(g){P+=G[g[0]]||0})});
  var E={};BIL_ER.forEach(function(g){E[g[0]]=G[g[0]]||0});
  var ebitda=E.erl+E.best+E.mat+E.pers+E.bauf,ebit=ebitda+E.abs,vst=ebit+E.fina+E.fine+E.neb+E.bfr+E.ao,erg=vst+E.steu;
  var sch={};Object.keys(rows).forEach(function(k){var r=rows[k];if((r.typ==='akt'||r.typ==='pas')&&r.c)sch[k]=r.c});
  if(res){sch['2979']=(sch['2979']||0)-res;if(!sch['2979'])delete sch['2979']}
  return {gj:gj,nb:nb,op:{src:op.src,vorlaeufig:!!op.vorlaeufig,at:op.at||0},rows:rows,G:G,E:E,res:res,erg:erg,ebitda:ebitda,ebit:ebit,vst:vst,aktiva:A,passiva:P+res,diff:A-(P+res),schluss:sch}}
function bilKontoblatt(k,gj){
  var K=bilKMap()[k]||{typ:bilTypNr(k)},m=bilModellFuer(gj),row=m.rows[k],isB=K.typ==='akt'||K.typ==='pas',sal=isB&&row?row.o:0,L=[];
  bilRecs('buchung').forEach(function(r){if(r.gj!==gj)return;(r.z||[]).forEach(function(z){if(z.k===k)L.push({r:r,s:bc(z.s),h:bc(z.h)})})});
  L.sort(function(a,b){return a.r.datum<b.r.datum?-1:a.r.datum>b.r.datum?1:(a.r.createdAt||0)-(b.r.createdAt||0)});
  var run=sal;L.forEach(function(x){run+=x.s-x.h;x.saldo=run});
  return {open:sal,list:L,close:run}}
/* Anzeige-Wert eines Kontos: Aktiven positiv, Passiven positiv, Ertrag positiv, Aufwand negativ */
function bilVal(r){return r.typ==='akt'?r.c:(r.typ==='pas'?-r.c:-r.m)}
/* ---- Buchungen ---- */
function bilStornoMap(){var m={};bilRecs('buchung').forEach(function(r){if(r.storno&&r.storno.von)m[r.storno.von]=r.id});return m}
function bilNextNr(gj){var mx=0,yy=pad2(gj%100);bilRecs('buchung').forEach(function(r){if(r.gj===gj){var m=/-(\d+)$/.exec(r.nr||'');if(m)mx=Math.max(mx,+m[1])}});return buNrKopf(gj)+String(mx+1).padStart(4,'0')}
function bilZPruefen(z){
  if(!z||z.length<2)return 'Eine Buchung braucht mindestens zwei Zeilen (Soll und Haben).';
  var K=bilKMap(),s=0,h=0,hs=false,hh=false;
  for(var i=0;i<z.length;i++){var l=z[i];
    if(!l.k||!K[l.k])return 'Zeile '+(i+1)+': Bitte ein Konto wählen.';
    if(l.s!==l.s||l.h!==l.h)return 'Zeile '+(i+1)+': '+bilBetragFehler();
    var ls=bc(l.s),lh=bc(l.h);
    if(ls<0||lh<0)return 'Zeile '+(i+1)+': Beträge müssen positiv sein.';
    if(ls>BIL_MAXC||lh>BIL_MAXC)return 'Zeile '+(i+1)+': Der Betrag ist zu gross (höchstens CHF '+bilFmt(BIL_MAXC)+').';
    if(ls&&lh)return 'Zeile '+(i+1)+': Soll und Haben nicht in derselben Zeile.';
    if(!ls&&!lh)return 'Zeile '+(i+1)+': Bitte einen Betrag eintragen.';
    if(ls){s+=ls;hs=true}else{h+=lh;hh=true}}
  if(!hs||!hh)return 'Es braucht mindestens eine Soll- und eine Haben-Zeile.';
  if(s!==h)return 'Soll (CHF '+bilFmt(s)+') und Haben (CHF '+bilFmt(h)+') sind nicht gleich. Differenz CHF '+bilFmt(Math.abs(s-h))+'.';
  return ''}
function bilBuchungErzeugen(d){
  var gj=bilGjOf(d.datum);
  return bilNew('buchung',buFelder({...buFesteId(d),gj:gj,datum:d.datum,nr:bilNextNr(gj),text:String(d.text||'').slice(0,200),beleg:String(d.beleg||'').slice(0,60),
    z:d.z.map(function(l){return {k:l.k,s:bc(l.s)/gT(),h:bc(l.h)/gT()}}),mw:d.mw||null,storno:d.storno||null,korrektur:d.korrektur||null,by:Auth.user?Auth.user.name:''},d))}
function bilStornoErzeugen(orig,datum,grund){
  return bilBuchungErzeugen({datum:datum,text:'Storno '+(orig.nr||'')+': '+(orig.text||''),beleg:orig.beleg,
    z:(orig.z||[]).map(function(l){return {k:l.k,s:l.h||0,h:l.s||0}}),storno:{von:orig.id,grund:String(grund||'').slice(0,200)}})}
/* MWST aus Bruttobetrag (in Rappen) herausrechnen */
function bilMwSplit(brutto,rate){var mw=Math.round(brutto-brutto/(1+rate/100));return {netto:brutto-mw,mwst:mw}}
/* Hinweise zur Bilanz (Hilfen, keine Rechtsberatung) */
function bilHinweise(m,gj){
  var o=[],G=m.G,g=function(x){return G[x]||0},ek=g('ak')+g('kr')+g('gr')+g('fr')+g('gv')+g('eka')+m.res,basis=g('ak')+g('kr')+g('gr');
  var gr=bilGjRec(gj);
  if(m.diff)o.push({lvl:'rot',t:'Die Bilanz geht nicht auf: Aktiven und Passiven unterscheiden sich um CHF '+bilFmt(Math.abs(m.diff))+'. Meist ist die Eröffnungsbilanz unvollständig.'});
  if(gr&&gr.closed){var nb=bilRecs('buchung').filter(function(r){return r.gj===gj}).length;
    if(gr.closed.n!=null&&nb!==gr.closed.n)o.push({lvl:'rot',t:'Nach dem Abschluss wurden Buchungen hinzugefügt oder entfernt (Archiv: '+gr.closed.n+', jetzt: '+nb+'). Das Archiv stimmt nicht mehr mit den Buchungen überein.'})}
  if(m.op.src==='leer'&&m.nb>0&&!(buGetrennt()&&buUebertraege().length))o.push({lvl:'gelb',t:'Für dieses Geschäftsjahr ist keine Eröffnungsbilanz erfasst. Ohne die Anfangssalden stimmen die Bilanzkonten nicht.'});
  if(m.op.vorlaeufig)o.push({lvl:'info',t:'Die Eröffnung stammt aus dem Vorjahr, das noch nicht abgeschlossen ist. Sie kann sich noch ändern.'});
  if(!g('ak')&&(m.nb>0||Object.keys(m.rows).length))o.push({lvl:'gelb',t:'Das Aktienkapital (Konto 2800) ist noch nicht erfasst. Bei einer AG gehört es in die Eröffnungsbilanz.'});
  if(basis>0){
    if(ek<0)o.push({lvl:'rot',t:'Das Eigenkapital ist negativ (mögliche Überschuldung). Bitte umgehend Verwaltungsrat und Treuhänder oder Revisionsstelle beiziehen (OR 725 ff.).'});
    else if(ek*2<basis)o.push({lvl:'gelb',t:'Das Eigenkapital deckt weniger als die Hälfte des Aktienkapitals und der gesetzlichen Reserven (mögliche Kapitalverlust-Situation, OR 725a). Bitte mit dem Verwaltungsrat und dem Treuhänder besprechen.'})}
  var odd=[];Object.keys(m.rows).forEach(function(k){var r=m.rows[k];if(BIL_EITHER[k]||r.minus)return;
    if(r.typ==='akt'&&r.c<0)odd.push(k+' '+r.name+' (CHF '+bilFmt(r.c)+')');
    else if(r.typ==='pas'&&r.c>0)odd.push(k+' '+r.name+' (CHF '+bilFmt(-r.c)+')')});
  if(odd.length)o.push({lvl:'gelb',t:'Ungewöhnlicher Saldo auf der falschen Seite: '+odd.slice(0,4).join('; ')+(odd.length>4?' und '+(odd.length-4)+' weitere':'')+'. Bitte die Buchungen prüfen.'});
  var seen={},dup=0;bilRecs('buchung').forEach(function(r){if(r.gj!==gj)return;if(seen[r.nr])dup++;seen[r.nr]=1});
  if(dup)o.push({lvl:'info',t:'Doppelte Belegnummern: '+dup+' (z. B. bei gleichzeitigem Buchen auf zwei Geräten). Die Buchungen sind trotzdem korrekt erfasst.'});
  return o}
/* ---- Darstellung: Zeilen für Bildschirm, PDF und Excel ---- */
function bilZeilen(gj){
  var m=bilModellFuer(gj),vj=bilModellFuer(gj-1),hasVj=Object.keys(vj.rows).length>0,det=BIL.detail;
  function accs(gr){var seen={},L=[];[m,vj].forEach(function(mm){Object.keys(mm.rows).forEach(function(k){var r=mm.rows[k];if(r.gr===gr&&!seen[k]){seen[k]=1;L.push(k)}})});
    return L.sort(function(a,b){var x=bilKey(a),y=bilKey(b);return x<y?-1:x>y?1:0})}
  function accLines(gr,out){accs(gr).forEach(function(k){var r=m.rows[k],rv=vj.rows[k],ko=r||rv;out.push({k:'acc',nr:k,t:ko.name,v:r?bilVal(r):0,vj:hasVj?(rv?bilVal(rv):0):null})})}
  function sect(list){var out=[];
    list.forEach(function(s){var items=[],sv=0,svj=0;
      s[2].forEach(function(gd){var gv=m.G[gd[0]]||0,gvj=hasVj?(vj.G[gd[0]]||0):0,ac=accs(gd[0]);
        if(!gv&&!gvj&&!ac.length)return;
        sv+=gv;svj+=gvj;items.push({k:'grp',t:gd[1],v:gv,vj:hasVj?gvj:null});
        if(det)accLines(gd[0],items)});
      if(s[1]){sv+=m.res;svj+=hasVj?vj.res:0;items.push({k:'grp',t:'Jahresgewinn / Jahresverlust (laufendes Jahr)',v:m.res,vj:hasVj?vj.res:null})}
      if(items.length){out.push({k:'sec',t:s[0],v:sv,vj:hasVj?svj:null});items.forEach(function(x){out.push(x)})}});
    return out}
  var akt=sect(BIL_AKT),pas=sect(BIL_PAS);
  akt.push({k:'tot',t:'Total Aktiven',v:m.aktiva,vj:hasVj?vj.aktiva:null});
  pas.push({k:'tot',t:'Total Passiven',v:m.passiva,vj:hasVj?vj.passiva:null});
  var er=[];
  function eg(key){var gv=m.E[key]||0,gvj=hasVj?(vj.E[key]||0):0,ac=accs(key);if(!gv&&!gvj&&!ac.length)return;
    er.push({k:'grp',t:bilGrLabel(key),v:gv,vj:hasVj?gvj:null});if(det)accLines(key,er)}
  function sm(t,key,tot){er.push({k:tot?'tot':'sum',t:t,v:m[key],vj:hasVj?vj[key]:null})}
  eg('erl');eg('best');eg('mat');eg('pers');eg('bauf');sm('Betriebsergebnis vor Abschreibungen und Finanzerfolg','ebitda');
  eg('abs');sm('Betriebsergebnis (EBIT)','ebit');
  eg('fina');eg('fine');eg('neb');eg('bfr');eg('ao');sm('Jahresergebnis vor Steuern','vst');
  eg('steu');sm('Jahresgewinn / Jahresverlust','erg',true);
  return {m:m,vj:vj,hasVj:hasVj,akt:akt,pas:pas,er:er}}
function bilTab(title,lines,gj,hasVj){
  var h='<div class="tblwrap"><table class="bil"><thead><tr><th>'+esc(title)+'</th><th class="num">'+esc(bilGjLabel(gj))+'</th>'+(hasVj?'<th class="num">'+esc(bilGjLabel(gj-1))+'</th>':'')+'</tr></thead><tbody>';
  lines.forEach(function(l){
    var lab=l.k==='acc'?'<button type="button" class="linkbtn inline" data-act="bil-kb" data-k="'+esc(l.nr)+'">'+esc(l.nr)+'</button> '+esc(l.t):esc(l.t);
    h+='<tr class="'+l.k+'"><td>'+lab+'</td><td class="num">'+bilFmt(l.v)+'</td>'+(hasVj?'<td class="num">'+(l.vj==null?'':bilFmt(l.vj))+'</td>':'')+'</tr>'});
  return h+'</tbody></table></div>'}
function bilEk(m){var G=m.G,g=function(x){return G[x]||0};return g('ak')+g('kr')+g('gr')+g('fr')+g('gv')+g('eka')+m.res}
/* ---- Kopf und Reiter ---- */
function bilKopfHTML(gj){
  var cur=bilGjOf(bilJetzt()),first=bilFirstGj()||cur,last=cur,ys=[],g=bilGjRec(gj),zu=!!(g&&g.closed);
  bilRecs('gjahr').concat(bilRecs('buchung')).forEach(function(r){if(r.gj&&r.gj>last)last=r.gj});
  for(var y=(bilHatDaten()?Math.min(first,cur):cur-2);y<=last;y++)ys.push(y);
  var h=BIL.tab==='vorschlag'?'':'<div class="grid bilg" style="margin:0 0 10px"><label class="fld"><span class="lab">Geschäftsjahr</span><select data-bil="gj">'+ys.map(function(y){return '<option value="'+y+'"'+(y===gj?' selected':'')+'>'+esc(bilGjLabel(y))+'</option>'}).join('')+'</select></label>'+
    '<div class="fld"><span class="lab">Zeitraum und Stand</span><div style="min-height:54px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+fmtDate(bilVon(gj))+' – '+fmtDate(bilBis(gj))+(zu?'<span class="pill ok">abgeschlossen '+esc(fmtDate(isoOf(g.closed.at)))+'</span>':'<span class="pill gold">offen</span>')+'</div></div></div>';
  h+='<div class="seg" role="tablist" style="margin:0 0 14px">'+[['uebersicht','Übersicht'],['vorschlag','Vorschläge'],['buchungen','Buchungen'],['konten','Konten'],['abschluss','Abschluss und Archiv']].map(function(o){return '<button type="button" data-act="bil-tab" data-v="'+o[0]+'" aria-pressed="'+(BIL.tab===o[0])+'">'+o[1]+(o[0]==='vorschlag'?buAnzahlHTML():'')+'</button>'}).join('')+'</div>';
  return h}
/* ---- Übersicht ---- */
function bilUebersichtHTML(gj){
  var z=bilZeilen(gj),m=z.m,g=bilGjRec(gj),zu=!!(g&&g.closed),h='';
  if(!bilHatDaten()){
    return buUebHinweis()+buAndereHTML()+buHinweisHTML()+'<div class="note" style="margin-bottom:14px"><b>So fängst du an</b><ol class="howto" style="margin:8px 0 0"><li><b>Eröffnungsbilanz erfassen:</b> die Salden am Anfang des Geschäftsjahres (Bank, Forderungen, Lager, Anlagen, Schulden, Aktienkapital …). Sie müssen aufgehen: Aktiven = Passiven.</li><li><b>Vorschläge übernehmen:</b> Rechnungen, Zahlungen, Ausgaben und Bankauszüge bereitet die App zum Buchen vor. Alles andere erfasst du von Hand.</li><li><b>Am Jahresende abschliessen:</b> Das Jahr wird gesperrt und mit Prüfsumme archiviert. Die Salden gehen automatisch ins neue Jahr.</li></ol></div>'+
      '<div class="actions"><button class="btn primary" data-act="bil-eroeff">Eröffnungsbilanz erfassen</button><button class="btn" data-act="bil-neu">Buchung erfassen</button>'+buUebKnopf()+'</div>'}
  h+=buUebHinweis()+buAndereHTML()+buHinweisHTML()+bilHinweise(m,gj).map(function(x){return '<div class="note'+(x.lvl==='info'?'':' warn')+'" style="margin-bottom:10px">'+esc(x.t)+'</div>'}).join('');
  h+='<div class="kzgrid" style="margin:0 0 14px">'+[['Bilanzsumme',m.aktiva],['Flüssige Mittel',m.G.fm||0],['Eigenkapital',bilEk(m)],['Ergebnis '+bilGjLabel(gj),m.res]].map(function(x){return '<div><span>'+esc(x[0])+'</span><b>CHF '+bilFmt(x[1])+'</b></div>'}).join('')+'</div>';
  var ersrc=m.op.src==='abschluss'?'Eröffnung aus dem abgeschlossenen Vorjahr':(m.op.src==='vorjahr'?'Eröffnung aus dem Vorjahr (vorläufig)':(m.op.src==='manuell'?'Eröffnung manuell erfasst':'Keine Eröffnung erfasst'));
  h+='<div class="actions" style="margin:0 0 14px"><button type="button" class="btn" data-act="bil-detail" aria-pressed="'+BIL.detail+'">'+(BIL.detail?'Kontendetails ausblenden':'Kontendetails zeigen')+'</button>'+
    (zu?'':'<button type="button" class="btn" data-act="bil-neu">Buchung erfassen</button>')+
    ((!zu&&(m.op.src==='leer'||m.op.src==='manuell'))?'<button type="button" class="btn" data-act="bil-eroeff">Eröffnungsbilanz '+(m.op.src==='manuell'?'ändern':'erfassen')+'</button>':'')+buUebKnopf()+
    '<button type="button" class="btn" data-act="bil-x-pdf">'+I.pdf+'Bilanz als PDF</button><button type="button" class="btn" data-act="bil-x-kto">'+I.table+'Salden als Excel</button></div>';
  h+='<p class="hint" style="margin:0 0 8px">'+esc(ersrc)+'. Gegliedert nach OR 959a (Bilanz) und 959b (Erfolgsrechnung, Gesamtkostenverfahren). Vorjahr in der zweiten Spalte.</p>';
  h+='<div class="bilgrid"><div>'+bilTab('Aktiven',z.akt,gj,z.hasVj)+'</div><div>'+bilTab('Passiven',z.pas,gj,z.hasVj)+'</div></div>';
  h+='<div style="margin-top:18px">'+bilTab('Erfolgsrechnung',z.er,gj,z.hasVj)+'</div>';
  h+=bilRgKontrolleHTML(gj,m);
  return h}
/* Kontrolle: Umsatz laut Rechnungen der App gegenüber den gebuchten Erlösen (nur Information) */
function bilRgKontrolleHTML(gj,m){
  if(bilEndM()!==12)return '';
  var d=null;try{d=buSteuer(gj,'vereinbart')}catch(e){return ''}
  if(!d||!d.n)return '';
  var erl=m.G.erl||0,mw=0;Object.keys(m.rows).forEach(function(k){if(k==='2200')mw=-m.rows[k].m});
  return '<details class="qshelp" style="margin-top:14px"><summary>Kontrolle gegen die Rechnungen in der App</summary><p class="hint" style="margin:8px 0">Nur zur Information: Die App kennt '+d.n+' Rechnungen des Jahres '+gj+' (nach Rechnungsdatum).</p>'+
    '<table class="mini"><thead><tr><th></th><th class="num">Rechnungen der App</th><th class="num">Gebucht</th><th class="num">Differenz</th></tr></thead><tbody>'+
    '<tr><td>Umsatz netto (ohne MWST)</td><td class="num">'+chf(d.netto)+'</td><td class="num">'+bilFmt(erl)+'</td><td class="num">'+chf(d.netto-erl/gT())+'</td></tr>'+
    '<tr><td>Umsatzsteuer (Konto 2200, Habenbuchungen)</td><td class="num">'+chf(d.mwst)+'</td><td class="num">'+bilFmt(mw)+'</td><td class="num">'+chf(d.mwst-mw/gT())+'</td></tr></tbody></table>'+
    '<p class="hint" style="margin:8px 0 0">Kleine Unterschiede sind normal.'+qh('Unterschiede sind normal, wenn Erlöse nicht nach Rechnungsdatum gebucht werden oder Gutschriften, Teilrechnungen und Rabatte anders erfasst sind.')+'</p></details>'}
/* ---- Buchungen ---- */
function bilMonate(gj){var mn=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],o=[],m0=+bilVon0(gj).slice(5,7);
  for(var i=0;i<12;i++){var mm=((m0-1+i)%12)+1;o.push([pad2(mm),mn[mm-1]])}return o}
function bilJournalHTML(gj){
  var g=bilGjRec(gj),zu=!!(g&&g.closed),K=bilKMap(),used={};
  bilRecs('buchung').forEach(function(r){if(r.gj===gj)(r.z||[]).forEach(function(z){used[z.k]=1})});
  var h='<div class="actions" style="margin:0 0 12px">'+(zu?'':'<button type="button" class="btn primary" data-act="bil-neu">Buchung erfassen</button>')+'<button type="button" class="btn" data-act="bil-x-jou">'+I.table+'Journal als Excel</button></div>'+
    '<div class="grid bilg" style="margin:0 0 10px"><label class="fld"><span class="lab">Monat</span><select data-bil="m"><option value="">Alle Monate</option>'+bilMonate(gj).map(function(o){return '<option value="'+o[0]+'"'+(BIL.m===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
    '<label class="fld"><span class="lab">Konto</span><select data-bil="konto"><option value="">Alle Konten</option>'+Object.keys(used).sort(function(a,b){var x=bilKey(a),y=bilKey(b);return x<y?-1:x>y?1:0}).map(function(k){return '<option value="'+esc(k)+'"'+(BIL.konto===k?' selected':'')+'>'+esc(k+' '+((K[k]||{}).name||'')).slice(0,60)+'</option>'}).join('')+'</select></label></div>'+
    '<label class="fld" style="margin:0 0 12px"><span class="lab">Suche</span><input type="search" data-bil="q" value="'+esc(BIL.q)+'" placeholder="Text, Beleg, Konto oder Betrag" autocomplete="off"></label>'+
    '<div id="bilJList">'+bilJournalListHTML(gj)+'</div>';
  return h}
function bilJournalListHTML(gj){
  var K=bilKMap(),sm=bilStornoMap(),q=String(BIL.q||'').toLowerCase().trim(),mo=BIL.m,ko=BIL.konto;
  var L=bilRecs('buchung').filter(function(r){
    if(r.gj!==gj)return false;
    if(mo&&String(r.datum).slice(5,7)!==mo)return false;
    if(ko&&!(r.z||[]).some(function(z){return z.k===ko}))return false;
    if(q){var s=(r.nr+' '+(r.text||'')+' '+(r.beleg||'')+' '+(r.z||[]).map(function(z){return z.k+' '+((K[z.k]||{}).name||'')+' '+(z.s||z.h)}).join(' ')).toLowerCase();if(!suchHat(s,q))return false}
    return true});
  L.sort(function(a,b){return a.datum<b.datum?1:a.datum>b.datum?-1:(b.createdAt||0)-(a.createdAt||0)});
  var n=L.length,vis=L.slice(0,BIL.n);
  if(!n)return '<div class="emptyline">Keine Buchungen für diese Auswahl.</div>';
  function sh(s,n){s=String(s||'');return s.length>n?s.slice(0,n-1).replace(/\s+$/,'')+'…':s}
  function kk(l){return l.length===1?esc(l[0].k)+' <small>'+esc(sh((K[l[0].k]||{}).name,28))+'</small>':'<small>'+l.length+' Konten</small>'}
  var h='<p class="hint" style="margin:0 0 8px">'+n+(n===1?' Buchung':' Buchungen')+'</p><div class="tblwrap"><table class="mini bilj"><thead><tr><th>Datum</th><th>Beleg</th><th>Text</th><th>Soll</th><th>Haben</th><th class="num">CHF</th><th></th></tr></thead><tbody>';
  vis.forEach(function(r){
    var z=r.z||[],S=z.filter(function(l){return bc(l.s)>0}),H=z.filter(function(l){return bc(l.h)>0}),tot=0;S.forEach(function(l){tot+=bc(l.s)});
    var st=r.storno?'<span class="pill">Storno</span> ':(sm[r.id]?'<span class="pill red">storniert</span> ':'');
    h+='<tr class="'+((r.storno||sm[r.id])?'inaktiv':'')+'"><td data-l="Datum">'+esc(fmtDate(r.datum))+'</td><td data-l="Beleg">'+esc(r.nr)+'</td><td data-l="Text">'+st+esc(r.text||'')+(r.beleg?' <small class="hint">· '+esc(r.beleg)+'</small>':'')+'</td><td data-l="Soll">'+kk(S)+'</td><td data-l="Haben">'+kk(H)+'</td><td class="num" data-l="CHF">'+bilFmt(tot)+'</td><td><button type="button" class="btn" data-act="bil-buch-open" data-id="'+esc(r.id)+'">Details</button></td></tr>'});
  h+='</tbody></table></div>';
  if(n>vis.length)h+='<div class="actions" style="margin-top:10px"><button type="button" class="btn" data-act="bil-more">Weitere anzeigen ('+(n-vis.length)+')</button></div>';
  return h}
/* ---- Konten ---- */
var BIL_KL={'1':'Aktiven','2':'Passiven','3':'Ertrag aus Lieferungen und Leistungen','4':'Aufwand für Material, Waren und Drittleistungen','5':'Personalaufwand','6':'Übriger betrieblicher Aufwand, Abschreibungen, Finanzerfolg','7':'Betriebliche Nebenerfolge','8':'Betriebsfremder und ausserordentlicher Erfolg, Steuern','9':'Weitere Konten'};
function bilKontenHTML(gj){
  var zu=!bilGjOffen(gj);
  return '<div class="actions" style="margin:0 0 12px"><button type="button" class="btn primary" data-act="bil-k-neu">Konto hinzufügen</button><button type="button" class="btn" data-act="bil-x-kto">'+I.table+'Kontenplan und Salden (Excel)</button></div>'+
    '<p class="hint" style="margin:0 0 10px">Der Kontenplan der Firma.'+qh('Schweizer Kontenrahmen KMU, für die AG erweitert. Konten lassen sich umbenennen, ergänzen und archivieren, aber nicht löschen; alte Buchungen zeigen sie weiter.')+'</p>'+
    '<label class="fld" style="margin:0 0 12px"><span class="lab">Konto suchen</span><input type="search" data-bil="kq" value="'+esc(BIL.kq)+'" placeholder="Nummer oder Bezeichnung" autocomplete="off"></label><div id="bilKList">'+bilKontenListHTML(gj)+'</div>'}
function bilKontenListHTML(gj){
  var m=bilModellFuer(gj),q=String(BIL.kq||'').toLowerCase().trim(),L=bilKList().filter(function(k){return !q||suchHat((k.nr+' '+k.name+' '+(k.bem||'')).toLowerCase(),q)}),cl={},h='';
  L.forEach(function(k){var c=k.nr.charAt(0);(cl[c]=cl[c]||[]).push(k)});
  Object.keys(cl).sort().forEach(function(c){
    h+='<h3 class="sub3" style="margin:16px 0 6px">'+esc(c+' · '+(BIL_KL[c]||''))+'</h3><div class="tblwrap"><table class="mini bilk"><tbody>';
    cl[c].forEach(function(k){var r=m.rows[k.nr],v=r?bilVal(r):null;
      h+='<tr class="'+(k.inaktiv?'inaktiv':'')+'"><td class="nr" data-l="Nr."><b>'+esc(k.nr)+'</b></td><td data-l="Konto">'+esc(k.name)+(k.m?' <small class="hint">(Minusposten)</small>':'')+(k.custom?' <span class="pill gold">eigenes</span>':'')+(k.inaktiv?' <span class="pill">archiviert</span>':'')+'<br><small class="hint">'+esc(bilGrLabel(bilGr(k)))+'</small></td><td class="num" data-l="Saldo">'+(v==null?'':bilFmt(v))+'</td>'+
        '<td class="act"><button type="button" class="btn" data-act="bil-kb" data-k="'+esc(k.nr)+'">Kontoblatt</button> <button type="button" class="btn" data-act="bil-k-edit" data-k="'+esc(k.nr)+'">Bearbeiten</button></td></tr>'});
    h+='</tbody></table></div>'});
  return h||'<div class="emptyline">Kein Konto gefunden.</div>'}
/* ---- Abschluss und Archiv ---- */
function bilAbschlussHTML(gj){
  var cur=bilGjOf(bilJetzt()),first=bilFirstGj()||cur,last=cur,h='';
  bilRecs('gjahr').concat(bilRecs('buchung')).forEach(function(r){if(r.gj&&r.gj>last)last=r.gj});
  h+='<p class="hint" style="margin:0 0 10px">Der Abschluss sperrt das Jahr endgültig.'+qh('Der Abschluss sperrt das Jahr und archiviert es mit Prüfsumme. Bilanzsalden gehen ins nächste Jahr, das Ergebnis auf Konto 2979. Aufbewahrung: gesetzlich mindestens 10 Jahre (OR 958f), hier 20 Jahre, nie automatisch gelöscht.')+'</p>';
  h+='<div class="tblwrap"><table class="mini bila"><thead><tr><th>Jahr</th><th>Zeitraum</th><th>Stand</th><th class="num">Ergebnis</th><th class="num">Bilanzsumme</th><th></th></tr></thead><tbody>';
  for(var y=Math.min(first,cur);y<=last;y++){
    var g=bilGjRec(y),zu=!!(g&&g.closed),mm=bilModellFuer(y);
    h+='<tr><td data-l="Jahr"><b>'+esc(bilGjLabel(y))+'</b></td><td data-l="Zeitraum">'+esc(fmtDate(bilVon(y))+' – '+fmtDate(bilBis(y)))+'<br><small class="hint">Aufbewahren bis '+esc(fmtDate(bilAufbBis(y)))+'</small></td><td data-l="Stand">'+(zu?'<span class="pill ok">abgeschlossen</span><br><small class="hint">'+esc(fmtStamp(g.closed.at))+' · '+esc(g.closed.by||'')+'<br>Prüfsumme '+esc(String(g.closed.sha||'').slice(0,12))+' …</small>':'<span class="pill gold">offen</span>')+'</td>'+
      '<td class="num" data-l="Ergebnis">'+bilFmt(mm.res)+'</td><td class="num" data-l="Bilanzsumme">'+bilFmt(mm.aktiva)+'</td><td class="act">'+
      (zu?'<button type="button" class="btn" data-act="bil-x-abs" data-gj="'+y+'">'+I.db+'Archiv (ZIP)</button> <button type="button" class="btn" data-act="bil-pruef" data-gj="'+y+'">Prüfen</button> <button type="button" class="btn" data-act="bil-reopen" data-gj="'+y+'">Wieder öffnen</button>'
         :'<button type="button" class="btn" data-act="bil-gj-sel" data-gj="'+y+'">Anzeigen</button> <button type="button" class="btn primary" data-act="bil-abs" data-gj="'+y+'">Abschliessen</button>')+'</td></tr>'}
  h+='</tbody></table></div>';
  var g2=bilGjRec(gj);
  if(!(g2&&g2.closed)){var m=bilModell(gj),sp=bilAbsPruefung(gj,m);
    h+='<h3 class="sub3" style="margin:18px 0 6px">Vor dem Abschluss von '+esc(bilGjLabel(gj))+'</h3><ul class="auchk">'+sp.items.map(function(x){return auLi(x[0],esc(x[1]))}).join('')+'</ul>'}
  var hasD=bilHatDaten();
  h+='<h3 class="sub3" style="margin:18px 0 6px">Geschäftsjahr</h3><label class="fld"><span class="lab">Das Geschäftsjahr endet am letzten Tag von</span><select data-bil="endm"'+(hasD||BIL.w?' disabled':'')+'>'+['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'].map(function(n,i){return '<option value="'+(i+1)+'"'+(bilEndM()===i+1?' selected':'')+'>'+n+'</option>'}).join('')+'</select><span class="fhint">'+(hasD?'Nach der ersten Buchung oder Eröffnung nicht mehr änderbar.':'Normalerweise Dezember (Kalenderjahr). Vor der ersten Buchung einstellbar.')+'</span></label>';
  return h}
/* Voraussetzungen für den Abschluss. block = verhindert den Abschluss */
function bilAbsPruefung(gj,m){
  var it=[],block=false,hn=bilHinweise(m,gj),prev=bilGjRec(gj-1),first=bilFirstGj();
  if(first&&gj>first&&!(prev&&prev.closed)){it.push(['bad','Das Vorjahr ist noch nicht abgeschlossen.']);block=true}
  if(m.diff){it.push(['bad','Die Bilanz geht nicht auf (Differenz CHF '+bilFmt(Math.abs(m.diff))+').']);block=true}else it.push(['ok','Die Bilanz geht auf: Aktiven und Passiven sind gleich.']);
  if(m.op.src==='leer'&&!(buGetrennt()&&buUebertraege().length))it.push(['warn','Keine Eröffnungsbilanz erfasst.']);else it.push(['ok','Eröffnung vorhanden.']);
  if(!m.nb)it.push(['warn','In diesem Jahr gibt es noch keine Buchungen.']);else it.push(['ok',m.nb+' Buchungen erfasst.']);
  var ende=todayISO()>bilBis(gj);it.push([ende?'ok':'warn',ende?'Das Geschäftsjahr ist beendet.':'Das Geschäftsjahr läuft noch bis '+fmtDate(bilBis(gj))+'.']);
  var w=hn.filter(function(x){return x.lvl!=='info'&&x.t.indexOf('Die Bilanz geht nicht auf')!==0});
  if(w.length)it.push(['warn','Hinweise in der Übersicht prüfen: '+w.length]);
  return {items:it,block:block}}
/* ---- Gesamte Seite ---- */
function bilanzHTML(){
  if(!isAdmin())return '';
  var lk=bilLockHTML();if(lk)return lk;
  var cur=bilGjOf(bilJetzt());if(!BIL.gj)BIL.gj=cur;
  var gj=BIL.gj,h='<div class="card" id="bilCard"><h2>Bilanz und Erfolgsrechnung</h2><p class="hint" style="margin:0 0 12px">Hilfsmittel für die Buchhaltung, keine Beratung.'+qh('Doppelte Buchhaltung für die AG (OR 957 ff.), als Hilfsmittel. Den Abschluss prüfen und verantworten Verwaltungsrat, Treuhänder und Revisionsstelle. Keine Rechts- oder Steuerberatung.')+'</p>'+bilKeyBarHTML()+buWahlHTML()+bilKopfHTML(gj);
  if(BIL.tab==='vorschlag')h+=buSeiteHTML(gj);
  else if(BIL.tab==='buchungen')h+=bilJournalHTML(gj);
  else if(BIL.tab==='konten')h+=bilKontenHTML(gj);
  else if(BIL.tab==='abschluss')h+=bilAbschlussHTML(gj);
  else h+=bilUebersichtHTML(gj);
  return h+'</div>'}
/* ---- Dialoge ---- */
function bilKOpts(sel,only){
  var cl={},h='<option value="">Konto wählen …</option>';
  bilKList().forEach(function(k){if(k.inaktiv&&k.nr!==sel)return;if(only&&only.indexOf(k.typ)<0)return;var c=k.nr.charAt(0);(cl[c]=cl[c]||[]).push(k)});
  Object.keys(cl).sort().forEach(function(c){h+='<optgroup label="'+esc(c+' · '+(BIL_KL[c]||''))+'">'+cl[c].map(function(k){return '<option value="'+esc(k.nr)+'"'+(k.nr===sel?' selected':'')+'>'+esc(k.nr+'  '+k.name)+'</option>'}).join('')+'</optgroup>'});
  return h}
function bilMwSaetze(){var s=[],a=[parseFloat(settings().mwst)||8.1,8.1,2.6,3.8];a.forEach(function(x){if(s.indexOf(x)<0)s.push(x)});return s}
function bilMwOpts(sel){return '<option value="">keine</option>'+bilMwSaetze().map(function(r){return '<option value="'+r+'"'+(String(sel)===String(r)?' selected':'')+'>'+String(r).replace('.',DZ())+' %</option>'}).join('')}
function bilBuchDialog(d){
  var gj=BIL.gj||bilGjOf(todayISO()),heute=todayISO();
  d=d||{};
  var mo=d.modus||BIL.modus||'einfach',datum=d.datum||(heute>=bilVon(gj)&&heute<=bilBis(gj)?heute:bilBis(gj));
  var h='<h2>'+(d.korrVon?'Buchung korrigieren':'Buchung erfassen')+'</h2>'+
    (d.korrVon?'<p class="hint">Die alte Buchung wird storniert, die neue erfasst.'+qh('Die ursprüngliche Buchung wird storniert (Gegenbuchung), die korrigierte Buchung neu erfasst. Beides bleibt nachvollziehbar.')+'</p>':'<p class="hint">Soll und Haben haben denselben Betrag.'+qh('Soll und Haben mit gleichem Betrag. Gebuchtes bleibt; Fehler mit «Korrigieren» beheben (Storno und neue Buchung).')+'</p>')+
    '<div class="grid bilg"><label class="fld"><span class="lab">Datum</span><input type="date" id="bilDat" value="'+esc(datum)+'"></label>'+
    (d.korrVon?'<div></div>':'<label class="fld"><span class="lab">Vorlage (optional)</span><select id="bilVor"><option value="">Ohne Vorlage</option>'+BIL_TEMPL.map(function(t){return '<option value="'+t[0]+'"'+(d.vor===t[0]?' selected':'')+'>'+esc(ohneESTV(t[1]))+'</option>'}).join('')+'</select></label>')+'</div>'+
    '<label class="fld"><span class="lab">Buchungstext</span><input id="bilTxt" maxlength="200" value="'+esc(d.text||'')+'" placeholder="z. B. Rechnung Müller, Miete November" autocomplete="off"></label>';
  if(mo==='einfach'){
    h+='<div class="grid bilg" style="margin-top:14px"><label class="fld"><span class="lab">Soll-Konto (Lastschrift)</span><select id="bilS">'+bilKOpts(d.s)+'</select></label><label class="fld"><span class="lab">Haben-Konto (Gutschrift)</span><select id="bilH">'+bilKOpts(d.h)+'</select></label></div>'+
      '<div class="grid bilg"><label class="fld"><span class="lab">Betrag CHF</span><input id="bilBet" inputmode="decimal" value="'+esc(d.bet||'')+'" placeholder="0.00" autocomplete="off"></label><label class="fld"><span class="lab">MWST im Betrag enthalten</span><select id="bilMw">'+bilMwOpts(d.mw)+'</select><span class="fhint">Wird automatisch auf Vorsteuer (1170/1171) bzw. Umsatzsteuer (2200) aufgeteilt.</span></label></div>'}
  else{
    var L=d.lines&&d.lines.length?d.lines:[{k:'',s:'',h:''},{k:'',s:'',h:''}];
    h+='<div class="tblwrap" style="margin-top:14px"><table class="mini bill"><thead><tr><th>Konto</th><th class="num">Soll CHF</th><th class="num">Haben CHF</th><th></th></tr></thead><tbody>'+L.map(function(l,i){
      return '<tr><td><select data-bl="k" data-i="'+i+'" aria-label="Konto">'+bilKOpts(l.k)+'</select></td><td><input data-bl="s" data-i="'+i+'" inputmode="decimal" value="'+esc(l.s||'')+'" placeholder="Soll CHF" aria-label="Soll CHF" autocomplete="off"></td><td><input data-bl="h" data-i="'+i+'" inputmode="decimal" value="'+esc(l.h||'')+'" placeholder="Haben CHF" aria-label="Haben CHF" autocomplete="off"></td><td>'+(L.length>2?'<button type="button" class="btn wegb" data-act="bil-zeile-del" data-i="'+i+'" aria-label="Zeile entfernen">'+I.trash+'</button>':'')+'</td></tr>'}).join('')+'</tbody></table></div>'+
      '<div class="actions" style="margin-top:8px"><button type="button" class="btn" data-act="bil-zeile">Zeile hinzufügen</button></div><p class="hint" id="bilSum" style="margin:8px 0 0"></p>'}
  h+='<label class="fld" style="margin-top:14px"><span class="lab">Beleg-Nr. oder Referenz (optional)</span><input id="bilBel" maxlength="60" value="'+esc(d.beleg||'')+'" placeholder="z. B. Rechnungsnummer des Lieferanten" autocomplete="off"></label>'+
    '<p class="err" id="bilErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button>'+(d.korrVon?'':'<button class="btn" data-act="bil-modus">'+(mo==='einfach'?'Sammelbuchung':'Einfache Buchung')+'</button>')+'<button class="btn primary" data-act="bil-buch-save">Buchen</button></div>';
  BIL.draft=Object.assign({},d,{modus:mo,datum:datum});
  openDialog(h,{wide:true});bilSumLive()}
function bilDraftLesen(){
  var d=Object.assign({},BIL.draft||{}),v=function(id){var e=$('#'+id);return e?e.value:null};
  if(v('bilDat')!=null)d.datum=v('bilDat');if(v('bilTxt')!=null)d.text=v('bilTxt');if(v('bilBel')!=null)d.beleg=v('bilBel');if(v('bilVor')!=null)d.vor=v('bilVor');
  if(v('bilS')!=null)d.s=v('bilS');if(v('bilH')!=null)d.h=v('bilH');if(v('bilBet')!=null)d.bet=v('bilBet');if(v('bilMw')!=null)d.mw=v('bilMw');
  var rows={},any=false;$$('[data-bl]').forEach(function(el){any=true;var i=+el.dataset.i;rows[i]=rows[i]||{k:'',s:'',h:''};rows[i][el.dataset.bl]=el.value});
  if(any)d.lines=Object.keys(rows).sort(function(a,b){return a-b}).map(function(i){return rows[i]});
  BIL.draft=d;return d}
function bilSumLive(){var el=$('#bilSum');if(!el)return;var s=0,h=0,bad=false;
  function add(x){var v=bilNum(x.value);if(v!==v){bad=true;return 0}return bc(v)}
  $$('[data-bl="s"]').forEach(function(x){s+=add(x)});$$('[data-bl="h"]').forEach(function(x){h+=add(x)});
  el.textContent=bad?(gS()===3?'Bitte einen gültigen Betrag eintragen.':'Ungültiger Betrag. Bitte z. B. 1\'234.50 eintragen (höchstens zwei Nachkommastellen).'):'Soll CHF '+bilFmt(s)+' · Haben CHF '+bilFmt(h)+(s===h?(s?' · ausgeglichen':''):' · Differenz CHF '+bilFmt(Math.abs(s-h)));el.className='hint'+((bad||s!==h)?' warn':'')}
function bilVorlage(id){
  var t=BIL_TEMPL.filter(function(x){return x[0]===id})[0];if(!t)return;
  var K=bilKMap(),s=$('#bilS'),h=$('#bilH'),tx=$('#bilTxt'),mw=$('#bilMw');
  if(s&&K[t[2]]&&!K[t[2]].inaktiv)s.value=t[2];if(h&&K[t[3]]&&!K[t[3]].inaktiv)h.value=t[3];
  if(tx&&!tx.value.trim())tx.value=ohneESTV(t[4]);
  if(mw)mw.value=t[5]?String(bilMwSaetze()[0]):''}
function bilBuchSpeichern(){
  if(bilGesperrt())return false;
  var d=bilDraftLesen(),err=$('#bilErr');function fail(t){if(err)err.textContent=t;return false}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d.datum||''))return fail('Bitte ein Datum wählen.');
  var gj=bilGjOf(d.datum),sg=bilStartGj(),cg=bilGjOf(todayISO());
  if(gj>cg+1)return fail('Das Datum liegt mehr als ein Geschäftsjahr in der Zukunft. Bitte das Datum prüfen.');
  if(gj<cg-10)return fail('Das Datum liegt mehr als zehn Jahre zurück. Bitte das Datum prüfen.');
  if(sg&&gj<sg)return fail('Das Datum liegt vor dem Beginn der Buchhaltung (Eröffnungsbilanz '+bilGjLabel(sg)+'). Bitte das Datum prüfen.');
  if(!bilGjOffen(gj))return fail('Das Geschäftsjahr '+bilGjLabel(gj)+' ist abgeschlossen. Bitte ein Datum in einem offenen Jahr wählen oder das Jahr wieder öffnen.');
  var text=String(d.text||'').trim();if(!text)return fail('Bitte einen Buchungstext eintragen.');
  var K=bilKMap(),z=[],mw=null;
  if(d.modus==='sammel'){z=(d.lines||[]).filter(function(l){return l.k||l.s||l.h}).map(function(l){return {k:l.k,s:bilNum(l.s),h:bilNum(l.h)}})}
  else{
    var bn=bilNum(d.bet);if(bn!==bn)return fail(bilBetragFehler());
    var b=bc(bn);
    if(!d.s||!d.h)return fail('Bitte Soll- und Haben-Konto wählen.');
    if(d.s===d.h)return fail('Soll- und Haben-Konto dürfen nicht gleich sein.');
    if(b<=0)return fail('Bitte einen Betrag grösser als 0 eintragen.');
    var rate=parseFloat(d.mw)||0;
    if(rate>0){var ks=K[d.s],kh=K[d.h];
      if(kh&&kh.typ==='ert'){var sp=bilMwSplit(b,rate);z=[{k:d.s,s:b/gT(),h:0},{k:d.h,s:0,h:sp.netto/gT()},{k:'2200',s:0,h:sp.mwst/gT()}];mw={satz:rate,betrag:sp.mwst/gT(),art:'ust'}}
      else if(ks&&(ks.typ==='auf'||(ks.typ==='akt'&&(bilGr(ks)==='sach'||bilGr(ks)==='imm')))){var sp2=bilMwSplit(b,rate);z=[{k:d.s,s:sp2.netto/gT(),h:0},{k:(d.s.charAt(0)==='4'?'1170':'1171'),s:sp2.mwst/gT(),h:0},{k:d.h,s:0,h:b/gT()}];mw={satz:rate,betrag:sp2.mwst/gT(),art:'vst'}}
      else return fail('Die MWST lässt sich nur bei Aufwand und Investitionen (Vorsteuer) oder bei Erträgen (Umsatzsteuer) herausrechnen. Bitte «keine» wählen oder eine Sammelbuchung erfassen.')}
    else z=[{k:d.s,s:b/gT(),h:0},{k:d.h,s:0,h:b/gT()}]}
  var pe=bilZPruefen(z);if(pe)return fail(pe);
  for(var i=0;i<z.length;i++)if(K[z[i].k]&&K[z[i].k].inaktiv)return fail('Das Konto '+z[i].k+' ist archiviert. Bitte ein anderes Konto wählen oder es unter «Konten» wieder aktivieren.');
  var orig=d.korrVon?bilRec(d.korrVon):null;
  if(d.korrVon){
    if(!orig||bilStornoMap()[orig.id])return fail('Die ursprüngliche Buchung wurde inzwischen verändert. Bitte Details neu öffnen.');
    var sd=bilStornoDatum(orig);if(!bilGjOffen(bilGjOf(sd)))return fail('Für die Stornobuchung gibt es kein offenes Geschäftsjahr.');
    bilStornoErzeugen(orig,sd,'Korrektur');
    var nb=bilBuchungErzeugen({datum:d.datum,text:text,beleg:d.beleg,z:z,mw:mw,korrektur:{von:orig.id},quelle:orig.quelle,kred:orig.kred,kz:orig.kz,bb:orig.bb,bbi:orig.bbi});
    audit('Bilanz: Buchung '+orig.nr+' korrigiert (neu '+nb.nr+')');closeDialog();toast('Korrigiert: '+nb.nr)}
  else{var nr=bilBuchungErzeugen({datum:d.datum,text:text,beleg:d.beleg,z:z,mw:mw,quelle:d.quelle,kz:d.kz});buNachBuchung(d,nr);closeDialog();toast('Gebucht: '+nr.nr)}
  BIL.draft=null;stay();return true}
function bilStornoDatum(orig){return bilGjOffen(orig.gj)?orig.datum:todayISO()}
function bilBuchDetail(id){
  var r=bilRec(id);if(!r)return;
  var K=bilKMap(),sm=bilStornoMap(),st=sm[r.id]?bilRec(sm[r.id]):null,orig=r.storno?bilRec(r.storno.von):null,korr=r.korrektur?bilRec(r.korrektur.von):null,tot=0;
  var h='<h2>Buchung '+esc(r.nr)+'</h2><table class="mini"><tbody><tr><td>Datum</td><td>'+esc(fmtDate(r.datum))+' · Geschäftsjahr '+esc(bilGjLabel(r.gj))+'</td></tr><tr><td>Text</td><td>'+esc(r.text||'')+'</td></tr>'+
    (r.beleg?'<tr><td>Beleg / Referenz</td><td>'+esc(r.beleg)+'</td></tr>':'')+'<tr><td>Erfasst</td><td>'+esc(fmtStamp(r.createdAt))+(r.by?' · '+esc(r.by):'')+'</td></tr>'+
    (r.mw?'<tr><td>MWST</td><td>'+String(r.mw.satz).replace('.',DZ())+' % = CHF '+chf(r.mw.betrag)+(r.mw.art==='vst'?' Vorsteuer':' Umsatzsteuer')+'</td></tr>':'')+
    (orig?'<tr><td>Storno zu</td><td>'+esc(orig.nr)+(r.storno.grund?' · '+esc(r.storno.grund):'')+'</td></tr>':'')+
    (korr?'<tr><td>Korrigiert aus</td><td>'+esc(korr.nr)+'</td></tr>':'')+
    (st?'<tr><td>Storniert</td><td><b>Ja</b>, durch '+esc(st.nr)+' am '+esc(fmtDate(st.datum))+'</td></tr>':'')+'</tbody></table>'+
    '<div class="tblwrap" style="margin-top:12px"><table class="mini"><thead><tr><th>Konto</th><th class="num">Soll CHF</th><th class="num">Haben CHF</th></tr></thead><tbody>'+(r.z||[]).map(function(l){tot+=bc(l.s);return '<tr><td>'+esc(l.k+'  '+((K[l.k]||{}).name||''))+'</td><td class="num">'+(bc(l.s)?bilFmt(bc(l.s)):'')+'</td><td class="num">'+(bc(l.h)?bilFmt(bc(l.h)):'')+'</td></tr>'}).join('')+'</tbody></table></div>';
  var kann=!r.storno&&!st;
  h+=buDetailHTML(r);h+='<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button>'+(kann?'<button class="btn" data-act="bil-storno" data-id="'+esc(r.id)+'">Stornieren</button>'+(r.ueb?'':'<button class="btn primary" data-act="bil-korr" data-id="'+esc(r.id)+'">Korrigieren</button>'):'')+'</div>';
  openDialog(h,{wide:true})}
function bilStornoDialog(id){
  var r=bilRec(id);if(!r)return;
  openDialog('<h2>Buchung '+esc(r.nr)+' stornieren</h2><p>Es wird eine Gegenbuchung erstellt, die die Buchung aufhebt. Die ursprüngliche Buchung bleibt sichtbar und nachvollziehbar.</p>'+
    '<div class="grid bilg"><label class="fld"><span class="lab">Datum der Stornobuchung</span><input type="date" id="bilSDat" value="'+esc(bilStornoDatum(r))+'"></label><label class="fld"><span class="lab">Grund</span><input id="bilSGrund" maxlength="200" placeholder="z. B. falsches Konto, doppelt erfasst" autocomplete="off"></label></div>'+
    '<p class="err" id="bilErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary danger-fill" data-act="bil-storno-go" data-id="'+esc(r.id)+'">Stornieren</button></div>')}
function bilStornoGo(id){
  if(bilGesperrt())return;
  var r=bilRec(id),err=$('#bilErr'),dat=$('#bilSDat')?$('#bilSDat').value:'',gr=$('#bilSGrund')?$('#bilSGrund').value.trim():'';
  if(!r||bilStornoMap()[r.id]||r.storno)return;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dat)){if(err)err.textContent='Bitte ein Datum wählen.';return}
  if(!bilGjOffen(bilGjOf(dat))){if(err)err.textContent='Das Geschäftsjahr dieses Datums ist abgeschlossen.';return}
  var s=bilStornoErzeugen(r,dat,gr);audit('Bilanz: Buchung '+r.nr+' storniert ('+s.nr+(gr?', '+gr:'')+')');closeDialog();toast('Storniert mit '+s.nr);stay()}
function bilKorrDialog(id){
  var r=bilRec(id);if(!r)return;
  bilBuchDialog({korrVon:r.id,modus:'sammel',datum:bilGjOffen(r.gj)?r.datum:todayISO(),text:r.text,beleg:r.beleg,
    lines:(r.z||[]).map(function(l){return {k:l.k,s:bc(l.s)?String(bc(l.s)/gT()):'',h:bc(l.h)?String(bc(l.h)/gT()):''}})})}
/* ---- Konten ---- */
function bilKontoDialog(nr){
  var K=bilKMap(),k=nr?K[nr]:null,neu=!k,typ=k?k.typ:'auf',gr=k?bilGr(k):'bauf';
  var h='<h2>'+(neu?'Konto hinzufügen':'Konto '+esc(nr)+' bearbeiten')+'</h2>'+
    '<div class="grid bilg"><label class="fld"><span class="lab">Kontonummer (4–6 Ziffern)</span><input id="bilKNr" inputmode="numeric" maxlength="6" value="'+esc(nr||'')+'"'+(neu?'':' disabled')+' autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Art</span><select id="bilKArt"'+((neu)?'':' disabled')+'>'+['akt','pas','ert','auf'].map(function(t){return '<option value="'+t+'"'+(t===typ?' selected':'')+'>'+BIL_TYPL[t]+'</option>'}).join('')+'</select></label></div>'+
    '<label class="fld"><span class="lab">Bezeichnung</span><input id="bilKName" maxlength="90" value="'+esc(k?k.name:'')+'" autocomplete="off"></label>'+
    '<label class="fld" style="margin-top:14px"><span class="lab">Position in Bilanz bzw. Erfolgsrechnung</span><select id="bilKGr"'+((k&&k.std)?' disabled':'')+'>'+bilGruppen(typ).map(function(g){return '<option value="'+g[0]+'"'+(g[0]===gr?' selected':'')+'>'+esc(g[1])+'</option>'}).join('')+'</select></label>'+
    '<label class="chkrow" style="margin:12px 0"><input type="checkbox" id="bilKMin"'+((k&&k.m)?' checked':'')+((k&&k.std)?' disabled':'')+'><span>Minusposten (z. B. Wertberichtigung oder Erlösminderung)</span></label>'+
    '<label class="fld"><span class="lab">Bemerkung (optional)</span><input id="bilKBem" maxlength="200" value="'+esc(k?k.bem:'')+'" autocomplete="off"></label>'+
    '<p class="err" id="bilErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button>'+
    (k?'<button class="btn" data-act="bil-k-arch" data-k="'+esc(nr)+'">'+(k.inaktiv?'Wieder aktivieren':'Archivieren')+'</button>':'')+'<button class="btn primary" data-act="bil-k-save" data-k="'+esc(nr||'')+'">Speichern</button></div>';
  openDialog(h)}
function bilKArtWechsel(typ){var sel=$('#bilKGr');if(!sel)return;var nr=($('#bilKNr')||{}).value||'',def=nr.length>=4?bilGrNr(nr,typ):'';sel.innerHTML=bilGruppen(typ).map(function(g){return '<option value="'+g[0]+'"'+(g[0]===def?' selected':'')+'>'+esc(g[1])+'</option>'}).join('')}
function bilKontoSpeichern(d){
  var id='ko-'+d.nr,r=bilRec(id),now=Date.now(),neu=!r,alt=r?{name:r.name,bem:r.bem,gr:r.gr,m:r.m,inaktiv:!!r.inaktiv}:null;
  if(!r){r={id:id,kind:'konto',createdAt:now,updatedAt:now,dataChangedAt:now,nr:d.nr,hist:[]};if(Auth.user){r.createdBy=Auth.user.id;r.createdByName=Auth.user.name;r.createdByKz=meKz()}}
  var std=bilStdMap()[d.nr];
  r.name=d.name;r.bem=d.bem;r.inaktiv=!!d.inaktiv;
  if(!std){r.typ=d.typ;r.gr=d.gr;r.m=!!d.m;r.custom=true}
  r.hist=(r.hist||[]).concat([{at:now,by:Auth.user?Auth.user.name:'',t:neu?'angelegt':(alt&&alt.inaktiv!==r.inaktiv?(r.inaktiv?'archiviert':'aktiviert'):'geändert'),n:d.name}]).slice(-30);
  bilSave(r);return r}
function bilKontoSave(nr0){
  if(bilGesperrt())return;
  var err=$('#bilErr');function fail(t){if(err)err.textContent=t}
  var neu=!nr0,nr=neu?($('#bilKNr').value||'').trim():nr0,typ=$('#bilKArt').value,name=($('#bilKName').value||'').trim(),gr=$('#bilKGr').value,m=$('#bilKMin').checked,bem=($('#bilKBem').value||'').trim(),K=bilKMap();
  if(neu){
    if(!/^\d{4,6}$/.test(nr))return fail('Die Kontonummer braucht 4 bis 6 Ziffern.');
    if(K[nr])return fail('Die Kontonummer '+nr+' gibt es schon.');
    var c=nr.charAt(0);
    if((c==='1'&&typ!=='akt')||(c==='2'&&typ!=='pas')||(c==='3'&&typ!=='ert')||(+c>=4&&typ!=='auf'&&typ!=='ert')||c==='0'||c==='9')return fail('Die Nummer passt nicht zur Art: 1 = Aktiven, 2 = Passiven, 3 = Ertrag, 4 bis 8 = Aufwand oder Ertrag.');
    if(!bilGrOk(typ,gr))return fail('Bitte eine Position wählen.')}
  if(!name)return fail('Bitte eine Bezeichnung eintragen.');
  var k=K[nr];bilKontoSpeichern({nr:nr,name:name,typ:typ,gr:gr,m:m,bem:bem,inaktiv:k?k.inaktiv:false});
  audit('Bilanz: Konto '+nr+' «'+name+'» '+(neu?'angelegt':'geändert'));closeDialog();toast(neu?'Konto angelegt':'Konto gespeichert');stay()}
function bilKontoArchiv(nr){
  if(bilGesperrt())return;
  var K=bilKMap(),k=K[nr];if(!k)return;
  if(!k.inaktiv){var gj=BIL.gj||bilGjOf(todayISO()),row=bilModellFuer(gj).rows[nr];
    if(row&&(row.typ==='akt'||row.typ==='pas')&&row.c){toast('Das Konto hat noch einen Saldo (CHF '+bilFmt(row.c<0&&row.typ==='pas'?-row.c:row.c)+'). Archivieren geht erst bei Saldo 0.');return}}
  var r=bilKontoSpeichern({nr:nr,name:k.name,typ:k.typ,gr:k.gr,m:k.m,bem:k.bem,inaktiv:!k.inaktiv});
  audit('Bilanz: Konto '+nr+' '+(r.inaktiv?'archiviert':'wieder aktiviert'));closeDialog();toast(r.inaktiv?'Konto archiviert':'Konto aktiviert');stay()}
function bilKontoblattDialog(nr){
  var gj=BIL.gj||bilGjOf(todayISO()),K=bilKMap(),k=K[nr];if(!k)return;
  var kb=bilKontoblatt(nr,gj),isB=k.typ==='akt'||k.typ==='pas',sgn=(k.typ==='pas'||k.typ==='ert')?-1:1;
  var h='<h2>'+esc(nr+'  '+k.name)+'</h2><p class="hint" style="margin:0 0 10px">Kontoblatt '+esc(bilGjLabel(gj))+' · '+(sgn>0?'Saldo = Soll minus Haben':'Saldo = Haben minus Soll')+'</p><div class="tblwrap"><table class="mini"><thead><tr><th>Datum</th><th>Beleg</th><th>Text</th><th>Gegenkonto</th><th class="num">Soll</th><th class="num">Haben</th><th class="num">Saldo</th></tr></thead><tbody>';
  if(isB)h+='<tr><td colspan="6">Eröffnung</td><td class="num">'+bilFmt(sgn*kb.open)+'</td></tr>';
  kb.list.forEach(function(x){var gk=(x.r.z||[]).filter(function(l){return l.k!==nr}).map(function(l){return l.k}).filter(function(v,i,a){return a.indexOf(v)===i}).join(', ');
    h+='<tr><td>'+esc(fmtDate(x.r.datum))+'</td><td>'+esc(x.r.nr)+'</td><td>'+esc(x.r.text||'')+'</td><td>'+esc(gk)+'</td><td class="num">'+(x.s?bilFmt(x.s):'')+'</td><td class="num">'+(x.h?bilFmt(x.h):'')+'</td><td class="num">'+bilFmt(sgn*x.saldo)+'</td></tr>'});
  if(!kb.list.length&&!isB)h+='<tr><td colspan="7" class="hint">Keine Buchungen in diesem Jahr.</td></tr>';
  h+='<tr class="sum"><td colspan="6"><b>Saldo am '+esc(fmtDate(bilBis(gj)))+'</b></td><td class="num"><b>'+bilFmt(sgn*kb.close)+'</b></td></tr></tbody></table></div>'+zl([{act:'bil-k-edit',d:{k:nr},ic:I.pen,t:'Konto bearbeiten',s:'Name, Hinweis, archivieren'}],'matz')+'<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>';
  openDialog(h,{wide:true})}
/* ---- Eröffnungsbilanz ---- */
function bilEroeffND(ko,cents){return ko.typ==='akt'?(ko.m?-cents:cents):(ko.m?cents:-cents)}
function bilEroeffAmt(ko,nd){return ko.typ==='akt'?(ko.m?-nd:nd):(ko.m?nd:-nd)}
function bilEroeffDialog(d){
  var gj=BIL.gj,g=bilGjRec(gj),op=bilEroeff(gj),K=bilKMap();
  if(!bilGjOffen(gj)){toast('Das Geschäftsjahr ist abgeschlossen.');return}
  if(op.src!=='leer'&&op.src!=='manuell'){toast('Die Eröffnung wird aus dem Vorjahr übernommen und lässt sich nicht von Hand ändern.');return}
  if(!d){d={rows:[]};var e=buZehn((g&&g.eroeff)||{},g&&g.f);Object.keys(e).sort(function(a,b){var x=bilKey(a),y=bilKey(b);return x<y?-1:x>y?1:0}).forEach(function(k){if(K[k])d.rows.push({k:k,v:String(bilEroeffAmt(K[k],e[k])/gT())})});
    for(var i=0;i<3;i++)d.rows.push({k:'',v:''})}
  var h='<h2>Eröffnungsbilanz '+esc(bilGjLabel(gj))+'</h2><p class="hint">Salden am '+esc(fmtDate(bilVon(gj)))+'. Betrag immer positiv in der üblichen Richtung eintragen (Aktiven: was vorhanden ist, Passiven: was geschuldet bzw. Eigenkapital ist, Minusposten wie Wertberichtigungen ebenfalls positiv). Aktiven und Passiven müssen gleich gross sein.</p>'+
    '<div class="tblwrap"><table class="mini bile"><thead><tr><th>Konto</th><th class="num">Betrag CHF</th><th></th></tr></thead><tbody>'+d.rows.map(function(r,i){
      return '<tr><td><select data-be="k" data-i="'+i+'" aria-label="Konto">'+bilKOpts(r.k,['akt','pas'])+'</select></td><td><input data-be="v" data-i="'+i+'" inputmode="decimal" value="'+esc(r.v||'')+'" placeholder="Betrag CHF" aria-label="Betrag CHF" autocomplete="off"></td><td><button type="button" class="btn wegb" data-act="bil-erow-del" data-i="'+i+'" aria-label="Zeile entfernen">'+I.trash+'</button></td></tr>'}).join('')+'</tbody></table></div>'+
    '<div class="actions" style="margin-top:8px"><button type="button" class="btn" data-act="bil-erow">Zeile hinzufügen</button></div><p class="hint" id="bilESum" style="margin:8px 0 0"></p>'+
    '<p class="err" id="bilErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="bil-eroeff-save">Speichern</button></div>';
  BIL.eroeffDraft=d;openDialog(h,{wide:true});bilESumLive()}
function bilEroeffLesen(){var rows={};$$('[data-be]').forEach(function(el){var i=+el.dataset.i;rows[i]=rows[i]||{k:'',v:''};rows[i][el.dataset.be]=el.value});
  var d={rows:Object.keys(rows).sort(function(a,b){return a-b}).map(function(i){return rows[i]})};BIL.eroeffDraft=d;return d}
function bilESum(d){var K=bilKMap(),A=0,P=0,bad=false;d.rows.forEach(function(r){var ko=K[r.k];if(!ko||!r.v)return;var v=bilNum(r.v);if(v!==v){bad=true;return}var nd=bilEroeffND(ko,bc(v));if(ko.typ==='akt')A+=nd;else P+=-nd});return {A:A,P:P,bad:bad}}
function bilESumLive(){var el=$('#bilESum');if(!el)return;var s=bilESum(bilEroeffLesen());
  el.textContent=s.bad?(gS()===3?'Bitte einen gültigen Betrag eintragen.':'Ungültiger Betrag. Bitte z. B. 1\'234.50 eintragen (höchstens zwei Nachkommastellen).'):'Aktiven CHF '+bilFmt(s.A)+' · Passiven CHF '+bilFmt(s.P)+(s.A===s.P?(s.A?' · ausgeglichen':''):' · Differenz CHF '+bilFmt(Math.abs(s.A-s.P)));el.className='hint'+((s.bad||s.A!==s.P)?' warn':'')}
function bilEroeffSpeichern(){
  if(bilGesperrt())return false;
  var d=bilEroeffLesen(),err=$('#bilErr'),K=bilKMap(),e={},seen={};function fail(t){if(err)err.textContent=t;return false}
  for(var i=0;i<d.rows.length;i++){var r=d.rows[i];if(!r.k&&!String(r.v).trim())continue;
    if(!r.k)return fail('Zeile '+(i+1)+': Bitte ein Konto wählen.');
    if(seen[r.k])return fail('Das Konto '+r.k+' kommt zweimal vor.');seen[r.k]=1;
    var v=bilNum(r.v);if(v!==v)return fail('Zeile '+(i+1)+': '+bilBetragFehler());
    var c=bc(v);if(!c)continue;
    if(Math.abs(c)>BIL_MAXC)return fail('Zeile '+(i+1)+': Der Betrag ist zu gross (höchstens CHF '+bilFmt(BIL_MAXC)+').');
    e[r.k]=bilEroeffND(K[r.k],c)}
  var A=0,P=0;Object.keys(e).forEach(function(k){if(K[k].typ==='akt')A+=e[k];else P+=-e[k]});
  if(A!==P)return fail('Aktiven (CHF '+bilFmt(A)+') und Passiven (CHF '+bilFmt(P)+') sind nicht gleich. Differenz CHF '+bilFmt(Math.abs(A-P))+'.');
  var gj=BIL.gj,g=bilGjEnsure(gj);g.eroeff=e;buFein(g);g.eroeffAt=Date.now();g.eroeffBy=Auth.user?Auth.user.name:'';
  g.hist=(g.hist||[]).concat([{at:g.eroeffAt,by:g.eroeffBy,t:'Eröffnungsbilanz gespeichert',n:Object.keys(e).length,sum:A}]).slice(-30);
  bilSave(g);audit('Bilanz: Eröffnungsbilanz '+bilGjLabel(gj)+' gespeichert (Total CHF '+bilFmt(A)+')');BIL.eroeffDraft=null;closeDialog();toast('Eröffnungsbilanz gespeichert');stay();return true}
/* ---- Abschluss und Archiv ---- */
async function bilSha(s){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)),a=new Uint8Array(b),o='';for(var i=0;i<a.length;i++)o+=('0'+a[i].toString(16)).slice(-2);return o}
function bilBuchSnap(gj){return bilRecs('buchung').filter(function(r){return r.gj===gj}).sort(function(a,b){return a.id<b.id?-1:a.id>b.id?1:0}).map(function(r){return [r.id,r.nr,r.datum,r.text||'',r.beleg||'',r.z,r.storno?r.storno.von:'']})}
function bilAbschlussStart(gj){
  var m=bilModell(gj),pr=bilAbsPruefung(gj,m);BIL.gj=gj;
  if(pr.block){BIL.tab='abschluss';toast('Abschluss noch nicht möglich: '+pr.items.filter(function(x){return x[0]==='bad'}).map(function(x){return x[1]}).join(' '));stay();return}
  var frueh=todayISO()<=bilBis(gj);
  adminStep('Jahresabschluss '+bilGjLabel(gj),'Das Geschäftsjahr wird gesperrt und mit Prüfsumme archiviert (Ergebnis CHF '+bilFmt(m.res)+', Bilanzsumme CHF '+bilFmt(m.aktiva)+'). Danach sind in diesem Jahr keine Buchungen mehr möglich, ausser nach «Wieder öffnen».'+(frueh?' Achtung: Das Geschäftsjahr läuft noch bis '+fmtDate(bilBis(gj))+'. Buchungen mit einem Datum bis dahin sind nach dem Abschluss nicht mehr möglich.':''),'Abschliessen',function(){bilAbschlussGo(gj)})}
async function bilAbschlussGo(gj){
  if(bilGesperrt())return;
  try{
    var m=bilModell(gj),bu=bilBuchSnap(gj),buchSha=await bilSha(JSON.stringify(bu)),firma=settings().firma||'';
    var core={v:1,gj:gj,von:bilVon(gj),bis:bilBis(gj),firma:firma,m:m},sha=await bilSha(JSON.stringify(core)+buchSha),g=bilGjEnsure(gj);
    g.closed={at:Date.now(),by:Auth.user?Auth.user.name:'',sha:sha,buchSha:buchSha,n:bu.length,schluss:m.schluss,m:m,von:core.von,bis:core.bis,firma:firma};buFein(g.closed);
    bilSave(g);audit('Bilanz: Geschäftsjahr '+bilGjLabel(gj)+' abgeschlossen (Ergebnis CHF '+bilFmt(m.res)+', Prüfsumme '+sha.slice(0,12)+')');
    BIL.gj=gj;BIL.tab='abschluss';toast('Geschäftsjahr '+bilGjLabel(gj)+' abgeschlossen und archiviert');stay()}
  catch(e){console.error(e);toast('Der Abschluss konnte nicht erstellt werden')}}
async function bilPruefen(gj){
  var g=bilGjRec(gj);if(!g||!g.closed)return;var c=g.closed;
  try{var s1=await bilSha(JSON.stringify({v:1,gj:gj,von:c.von,bis:c.bis,firma:c.firma,m:c.m})+c.buchSha),b2=await bilSha(JSON.stringify(bilBuchSnap(gj))),ok1=s1===c.sha,ok2=b2===c.buchSha;
    openDialog('<h2>Archiv prüfen · '+esc(bilGjLabel(gj))+'</h2><ul class="auchk">'+auLi(ok1?'ok':'bad',ok1?'Die archivierten Zahlen sind unverändert (Prüfsumme stimmt).':'Die archivierten Zahlen wurden verändert (Prüfsumme stimmt nicht).')+auLi(ok2?'ok':'bad',ok2?'Die Buchungen des Jahres sind unverändert ('+c.n+' Buchungen).':'Die Buchungen des Jahres weichen vom Abschluss ab (hinzugefügt, geändert oder entfernt).')+'</ul><p class="hint">Prüfsumme (SHA-256): '+esc(c.sha)+'</p><div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>')}
  catch(e){console.error(e);toast('Die Prüfung ist fehlgeschlagen')}}
function bilReopenDialog(gj){
  var nx=bilGjRec(gj+1);if(nx&&nx.closed){toast('Zuerst das Folgejahr '+bilGjLabel(gj+1)+' wieder öffnen.');return}
  openDialog('<h2>Geschäftsjahr '+esc(bilGjLabel(gj))+' wieder öffnen</h2><p>Der Abschluss wird aufgehoben, Buchungen sind wieder möglich. Das Wieder-Öffnen wird mit Grund im Protokoll festgehalten. Nach der Korrektur das Jahr erneut abschliessen.</p><label class="fld"><span class="lab">Grund (Pflicht)</span><input id="bilRe" maxlength="200" autocomplete="off" placeholder="z. B. Korrektur auf Wunsch des Treuhänders"></label><p class="err" id="bilErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary danger-fill" data-act="bil-reopen-go" data-gj="'+gj+'">Wieder öffnen</button></div>')}
function bilReopenGo(gj){
  if(bilGesperrt())return;
  var gr=($('#bilRe')||{}).value;gr=String(gr||'').trim();if(!gr){var e=$('#bilErr');if(e)e.textContent='Bitte einen Grund eintragen.';return}
  adminStep('Geschäftsjahr wieder öffnen','Das Jahr '+bilGjLabel(gj)+' wird wieder geöffnet.','Wieder öffnen',function(){
    var g=bilGjRec(gj);if(!g||!g.closed)return;
    g.reopened=(g.reopened||[]).concat([{at:Date.now(),by:Auth.user?Auth.user.name:'',grund:gr.slice(0,200),sha:g.closed.sha}]);g.closed=null;bilSave(g);
    audit('Bilanz: Geschäftsjahr '+bilGjLabel(gj)+' wieder geöffnet ('+gr.slice(0,120)+')');BIL.gj=gj;BIL.tab='abschluss';toast('Geschäftsjahr wieder geöffnet');stay()})}
function bilEndeSetzen(m){
  if(bilGesperrt())return;
  if(bilHatDaten()){toast('Das Geschäftsjahr lässt sich nach der ersten Buchung nicht mehr ändern.');stay();return}
  var s=settings();s.bilGjEndeM=m;saveSettings(s);BIL.gj=0;audit('Bilanz: Geschäftsjahr endet am letzten Tag von Monat '+m);stay()}
/* ---- Exporte ---- */
function bilXlsMime(){return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
async function bilPdfBytes(gj){
  var old=BIL.detail;BIL.detail=true;var z;try{z=bilZeilen(gj)}finally{BIL.detail=old}
  var m=z.m,g=bilGjRec(gj),zu=!!(g&&g.closed),o=await reportDoc('de'),st=settings();
  o.head('BILANZ UND ERFOLGSRECHNUNG',inZ('Geschäftsjahr',' ',bilGjLabel(gj)));
  o.kv([['Geschäftsjahr',bilGjLabel(gj)+' ('+fmtDate(bilVon(gj))+' – '+fmtDate(bilBis(gj))+')'],['Stand',zu?inZ('abgeschlossen am',' ',fmtStamp(g.closed.at)):'vorläufig (Jahr noch offen)'],['Erstellt',fmtStamp(Date.now())],['Währung','CHF']],2);o.y-=2;
  function tabelle(title,lines){
    var est=0;lines.forEach(function(l){est+=l.k==='acc'?11:(l.k==='tot'||l.k==='sec'?16:12)});o.need(Math.min(est+50,700));o.bar(title);
    var xv=o.R-(z.hasVj?92:0),xj=o.R;
    o.text(bilGjLabel(gj),xv,8,true,null,true);if(z.hasVj)o.text(bilGjLabel(gj-1),xj,8,true,null,true);o.y-=13;
    lines.forEach(function(l){
      var sz=l.k==='acc'?8:(l.k==='tot'?10:9),bold=l.k==='sec'||l.k==='tot'||l.k==='sum',f=bold?o.helvB:o.helv,x=o.L+(l.k==='grp'?10:(l.k==='acc'?20:0));
      var lab=o.clean(l.k==='acc'?inZ(l.nr+'  ',inKonto(l.nr,l.t)):l.t),ls=pdfWrap(f,lab,sz,Math.max(80,xv-84-x));
      o.need(ls.length*(sz+2)+8);
      if(l.k==='tot'||l.k==='sum'){o.rule();o.y-=sz+1}
      ls.forEach(function(t,i){o.page.drawText(t,{x:x,y:o.y-i*(sz+2),size:sz,font:f,color:l.k==='acc'?o.grey:o.ink})});
      var a=o.clean(bilFmt(l.v));o.page.drawText(a,{x:xv-f.widthOfTextAtSize(a,sz),y:o.y,size:sz,font:f,color:l.k==='acc'?o.grey:o.ink});
      if(z.hasVj&&l.vj!=null){var b=o.clean(bilFmt(l.vj));o.page.drawText(b,{x:xj-f.widthOfTextAtSize(b,sz),y:o.y,size:sz,font:f,color:o.grey})}
      o.y-=ls.length*(sz+2)+(l.k==='sec'?4:1)});
    o.y-=8}
  tabelle('Aktiven',z.akt);tabelle('Passiven',z.pas);tabelle('Erfolgsrechnung',z.er);
  o.footer(inZ('Bilanz und Erfolgsrechnung',' '+bilGjLabel(gj)+'. ',zu?inZ('Archiviert, Prüfsumme (SHA-256)',' '+g.closed.sha+'. '):inZ('Vorläufige Zahlen.',' '),'Hilfsmittel zur Vorbereitung des Jahresabschlusses, nicht geprüft; Gliederung nach OR 959a und 959b. Keine Rechts- oder Steuerberatung.'));
  o.doc.setTitle(inZ('Bilanz und Erfolgsrechnung',' '+bilGjLabel(gj)));o.doc.setAuthor(st.firma||firmaName());
  return await o.doc.save()}
async function bilJournalBytes(gj){
  var K=bilKMap(),sm=bilStornoMap(),rows=[['Datum','Beleg-Nr.','Referenz','Text','Konto','Kontobezeichnung','Soll CHF','Haben CHF','Status','Erfasst von','Erfasst am','Storno zu']],L=bilRecs('buchung').filter(function(r){return r.gj===gj});
  L.sort(function(a,b){return a.datum<b.datum?-1:a.datum>b.datum?1:(a.createdAt||0)-(b.createdAt||0)});
  L.forEach(function(r){var stt=r.storno?'Storno':(sm[r.id]?'storniert':''),o=r.storno?bilRec(r.storno.von):null;
    (r.z||[]).forEach(function(l){rows.push([fmtDate(r.datum),r.nr||'',r.beleg||'',r.text||'',l.k,(K[l.k]||{}).name||'',bc(l.s)?exMoney(l.s):'',bc(l.h)?exMoney(l.h):'',stt,r.by||'',exTs(r.createdAt),o?o.nr:''])})});
  return await xlsxBytes([{name:inS('Journal',' '+bilGjLabel(gj)),rows:rows}])}
async function bilKontenBytes(gj){
  var old=BIL.detail;BIL.detail=true;var z;try{z=bilZeilen(gj)}finally{BIL.detail=old}
  var m=z.m,K=bilKList(),S={},H={};
  bilRecs('buchung').forEach(function(r){if(r.gj!==gj)return;(r.z||[]).forEach(function(l){S[l.k]=(S[l.k]||0)+bc(l.s);H[l.k]=(H[l.k]||0)+bc(l.h)})});
  var sal=[['Nr.','Bezeichnung','Art','Position','Status','Eröffnung CHF','Soll CHF','Haben CHF','Saldo CHF (Anzeige)']];
  K.forEach(function(k){var r=m.rows[k.nr];if(!r&&!S[k.nr]&&!H[k.nr]&&k.inaktiv)return;
    sal.push([k.nr,k.custom?roh(k.name):inKonto(k.nr,k.name),inZ(BIL_TYPL[k.typ]),inZ(bilGrLabel(bilGr(k))),k.inaktiv?'archiviert':(k.custom?'eigenes Konto':'Standard'),r?exMoney(r.o/gT()):'',S[k.nr]?exMoney(S[k.nr]/gT()):'',H[k.nr]?exMoney(H[k.nr]/gT()):'',r?exMoney(bilVal(r)/gT()):''])});
  function sheet(lines){var rr=[['Position / Konto',bilGjLabel(gj)].concat(z.hasVj?[bilGjLabel(gj-1)]:[])];lines.forEach(function(l){rr.push([l.k==='acc'?inZ(l.nr+'  ',inKonto(l.nr,l.t)):l.t,exMoney(l.v/gT())].concat(z.hasVj?[l.vj==null?'':exMoney(l.vj/gT())]:[]))});return rr}
  return await xlsxBytes([{name:'Salden',rows:sal},{name:'Aktiven',rows:sheet(z.akt)},{name:'Passiven',rows:sheet(z.pas)},{name:'Erfolgsrechnung',rows:sheet(z.er)}])}
async function bilExport(art,gj){return buFest(function(){return bilExportR(art,gj)})}
async function bilExportR(art,gj){
  gj=gj||BIL.gj;if(!isAdmin())return;
  try{
    if(art==='pdf'){await saveFile(fnJoin('BIL',buLab(gj),fnD())+'.pdf',new Blob([await bilPdfBytes(gj)],{type:'application/pdf'}),'application/pdf');audit('Bilanz '+bilGjLabel(gj)+' als PDF exportiert')}
    else if(art==='jou'){await saveFile(fnJoin('JOU',buLab(gj),fnD())+'.xlsx',new Blob([await bilJournalBytes(gj)],{type:bilXlsMime()}),bilXlsMime());audit('Journal '+bilGjLabel(gj)+' exportiert')}
    else if(art==='kto'){await saveFile(fnJoin('KTO',buLab(gj),fnD())+'.xlsx',new Blob([await bilKontenBytes(gj)],{type:bilXlsMime()}),bilXlsMime());audit('Kontenplan und Salden '+bilGjLabel(gj)+' exportiert')}
    else if(art==='abs'){
      var g=bilGjRec(gj),z=new ZipW(),lb=buLab(gj),d=fnD();
      await z.add(fnJoin('BIL',lb,d)+'.pdf',await bilPdfBytes(gj));await z.add(fnJoin('JOU',lb,d)+'.xlsx',await bilJournalBytes(gj));await z.add(fnJoin('KTO',lb,d)+'.xlsx',await bilKontenBytes(gj));await buBelegeZip(z,gj);
      var c=g&&g.closed,m=bilModellFuer(gj);
      await z.add(inLies('LIESMICH')+'.txt',inArchivText(gj,c,m));
      await saveFile(fnJoin('ABS',lb,fnS())+'.zip',z.blob(),'application/zip');audit('Archiv Jahresabschluss '+lb+' exportiert')}
    toast('Datei gespeichert')}
  catch(e){console.error(e);toast('Die Datei konnte nicht erstellt werden')}}
/* ---- Klicks, Auswahl und Eingaben ---- */
function bilListeNeu(){var el=$('#bilJList');if(el)el.innerHTML=bilJournalListHTML(BIL.gj)}
function bilClick(act,b){
  if(!isAdmin())return;
  if(/^bil-(setup-go|unlock-go|forgot|forgot-go|wort|wort-go|lock)$/.test(act)){bilKeyClick(act).catch(function(e){console.error(e);toast('Das hat nicht geklappt. Bitte erneut versuchen.')});return}
  var d=b.dataset;
  switch(act){
    case 'bil-tab':BIL.tab=d.v;BIL.n=80;stay();break;
    case 'bil-detail':BIL.detail=!BIL.detail;stay();break;
    case 'bil-gj-sel':BIL.gj=+d.gj;BIL.tab='uebersicht';stay();break;
    case 'bil-more':BIL.n+=80;bilListeNeu();break;
    case 'bil-neu':BIL.draft=null;BIL.modus='einfach';bilBuchDialog({});break;
    case 'bil-modus':{var x=bilDraftLesen();
      if(x.modus==='einfach'){x.lines=[{k:x.s||'',s:x.bet||'',h:''},{k:x.h||'',s:'',h:x.bet||''}];x.modus='sammel'}
      else{var L=x.lines||[];if(L.length===2&&L[0].s&&L[1].h&&!L[0].h&&!L[1].s&&bilNum(L[0].s)===bilNum(L[1].h)){x.s=L[0].k;x.h=L[1].k;x.bet=L[0].s}x.modus='einfach'}
      bilBuchDialog(x);break}
    case 'bil-zeile':{var y=bilDraftLesen();y.lines=(y.lines||[]).concat([{k:'',s:'',h:''}]);bilBuchDialog(y);break}
    case 'bil-zeile-del':{var w=bilDraftLesen();w.lines=(w.lines||[]).filter(function(_,i){return i!==+d.i});bilBuchDialog(w);break}
    case 'bil-buch-save':bilBuchSpeichern();break;
    case 'bil-buch-open':bilBuchDetail(d.id);break;
    case 'bil-storno':bilStornoDialog(d.id);break;
    case 'bil-storno-go':bilStornoGo(d.id);break;
    case 'bil-korr':bilKorrDialog(d.id);break;
    case 'bil-kb':bilKontoblattDialog(d.k);break;
    case 'bil-k-neu':bilKontoDialog(null);break;
    case 'bil-k-edit':bilKontoDialog(d.k);break;
    case 'bil-k-save':bilKontoSave(d.k);break;
    case 'bil-k-arch':bilKontoArchiv(d.k);break;
    case 'bil-eroeff':bilEroeffDialog(null);break;
    case 'bil-erow':{var e1=bilEroeffLesen();e1.rows.push({k:'',v:''});bilEroeffDialog(e1);break}
    case 'bil-erow-del':{var e2=bilEroeffLesen();e2.rows=e2.rows.filter(function(_,i){return i!==+d.i});if(!e2.rows.length)e2.rows.push({k:'',v:''});bilEroeffDialog(e2);break}
    case 'bil-eroeff-save':bilEroeffSpeichern();break;
    case 'bil-abs':bilAbschlussStart(+d.gj);break;
    case 'bil-reopen':bilReopenDialog(+d.gj);break;
    case 'bil-reopen-go':bilReopenGo(+d.gj);break;
    case 'bil-pruef':bilPruefen(+d.gj);break;
    case 'bil-x-pdf':bilExport('pdf');break;
    case 'bil-x-jou':bilExport('jou');break;
    case 'bil-x-kto':bilExport('kto');break;
    case 'bil-x-abs':bilExport('abs',+d.gj);break}}
document.addEventListener('change',function(ev){var t=ev.target;if(!t)return;
  if(t.id==='bilVor'){bilVorlage(t.value);return}
  if(t.id==='bilKArt'){bilKArtWechsel(t.value);return}
  var k=t.dataset&&t.dataset.bil;
  if(k==='gj'){BIL.gj=+t.value;BIL.m='';BIL.konto='';BIL.n=80;stay()}
  else if(k==='m'){BIL.m=t.value;BIL.n=80;bilListeNeu()}
  else if(k==='konto'){BIL.konto=t.value;BIL.n=80;bilListeNeu()}
  else if(k==='endm')bilEndeSetzen(+t.value);
  else if(t.dataset&&t.dataset.bl)bilSumLive();
  else if(t.dataset&&t.dataset.be)bilESumLive()});
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!t.dataset)return;var k=t.dataset.bil;
  if(k==='q'){BIL.q=t.value;BIL.n=80;bilListeNeu()}
  else if(k==='kq'){BIL.kq=t.value;var el=$('#bilKList');if(el)el.innerHTML=bilKontenListHTML(BIL.gj||bilGjOf(todayISO()))}
  else if(t.dataset.bl)bilSumLive();
  else if(t.dataset.be)bilESumLive()});
/* Meldung im Admin: Jahresabschluss des Vorjahres fehlt */
function bilNotifs(){
  if(buGetrennt()&&!BUW.fix)return [].concat.apply([],buBuecher().map(function(b){return buIm(b.c,bilNotifs)}));
  var o=[];if(!bilHatDaten())return o;
  var prev=Math.min(bilGjOf(todayISO())-1,bilGjOf(bilJetzt())),g=bilGjRec(prev),first=bilFirstGj();
  if(first&&prev>=first&&!(g&&g.closed))o.push({lvl:'info',t:'Der Jahresabschluss für das Geschäftsjahr '+buLab(prev)+' ist noch nicht erstellt.',act:'adm-tile',d:{t:'bilanz'},btn:'Zur Bilanz'});
  return o}

