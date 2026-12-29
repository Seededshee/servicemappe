/* ---------- Formular-Schemas ---------- */
/* Hilfen für die Logik der Installation */
function has(f){for(var i=1;i<arguments.length;i++)if(f[arguments[i]]===true)return true;return false}
function anyAnlage(f){return has(f,'an_netzlaut','an_heimkino','an_tv','an_streamer','an_kabel','an_funk','an_surround','an_netzgeraete','an_alt')}
function bli(f){return has(f,'hs_zen')}   /* Smart-Home-Zentrale */
function integrator(f){return has(f,'hs_int')}
function steuerung(f){return has(f,'hs_zen','hs_int','hs_knx','hs_ha','hs_andere')}   /* irgendeine Hauptsteuerung */
function netzNoetig(f){if(!anyAnlage(f))return true;return has(f,'an_netzlaut','an_heimkino','an_tv','an_streamer','an_surround','an_netzgeraete','an_alt')||bli(f)||integrator(f)||has(f,'hs_ha')}
var LED_OPTS=['Leuchtet dauernd (bereit)','Pulsiert','Blinkt langsam','Blinkt schnell','Andere Farbe als sonst','Rot / Fehleranzeige','Keine LED / aus'];
var ANREDEN=['Herr','Frau','Familie','Firma'];
/* Vorschläge zum Antippen für das Feld Bemerkungen (steht auf dem Formular, geht an den Kunden) */
var BEM_SR=[['Folgetermin nötig. Wir vereinbaren den Termin mit Ihnen.'],['Ersatzteil ist bestellt. Die Reparatur folgt nach Lieferung.'],
  ['Gerät zur weiteren Prüfung in die Werkstatt mitgenommen.'],['Gerät geht zur Reparatur an den Hersteller. Wir melden uns, sobald es zurück ist.'],
  ['Bitte melden Sie sich, falls der Fehler erneut auftritt.']];
var BEM_IA=[['Folgetermin nötig. Wir vereinbaren den Termin mit Ihnen.'],['Offene Punkte erledigen wir beim nächsten Servicegang.'],
  ['Fehlendes Teil ist bestellt. Die Montage folgt nach Lieferung.'],['Einmessung nach dem Einrichten der Möbel wiederholen.'],
  ['Programmierung der Haussteuerung durch den Integrator noch ausstehend.',function(f){return integrator(f)}],
  ['Netzwerk bitte durch den Internetanbieter oder die IT-Betreuung prüfen lassen.',function(f){return netzNoetig(f)}]];
var PREP={id:'vorbereitung',t:'Vorbereitung',d:'Nur für dich, nicht auf dem Formular.',tip:'Am besten vor der Abfahrt ausfüllen: Stundenansatz, Anfahrt und Termin.',special:'prep',intern:1};
var COSTS={id:'kosten',t:'Zeit und Kosten',short:'Kosten',d:'Kontrolle vor der Unterschrift.',tip:'Nur für dich, nicht auf dem Formular. Hier prüfst du, ob für die Rechnung alles erfasst ist.',special:'kosten',intern:1};
var SEC_LEISTUNG={id:'leistung',t:'Service-Leistungen',short:'Leistungen',d:'Standard-Leistungen (Mehrfachauswahl). Charakterisiert den Auftrag. Fest vorgegeben – nicht veränderbar.',items:[
  {type:'multi',id:'leistung',dd:1,l:'Leistung',opts:[['l_installation','Installation'],['l_einmessung','Einmessung'],['l_vorfuehrung','Erklärung/Vorführung'],['l_netzcheck','Netzwerk-Check'],['l_bestand','Bestandsaufnahme'],['l_machbar','Machbarkeitsprüfung'],['l_geraetepruef','Geräteprüfung'],['l_multiroom','Multiroom'],['l_soundtest','Soundtest'],['l_geraetetausch','Gerätetausch'],['l_testprodukt','Testprodukt'],['l_temporaer','Temporärlösung'],['l_appconfig','App-Konfiguration'],['l_beratung','Beratung']]}]};
var SEC_NETZWERK={id:'netzwerk',t:'Netzwerk',short:'Netzwerk',intern:1,d:'Netzwerk und Konfiguration beim Kunden.',tip:'Nur intern: Diese Angaben stehen nicht auf dem Formular für den Kunden.',items:[
  {type:'multi',id:'netztyp',dd:1,l:'Netzwerk',opts:[['nt_heimrouter','Heimnetzrouter'],['nt_managed','Verwaltetes Netz (Controller)'],['nt_vlan','VLAN']]},
  {type:'multi',id:'netzkonf',dd:1,l:'Konfiguration',opts:[['nk_bestand','Bestehendes System (VLAN)'],['nk_gast','Gastnetz (keine F.)'],['nk_getrennt','getr. Netz (mDNS-Proxy, Firewall-Regeln)'],['nk_dhcpfrei','DHCP frei'],['nk_dhcpfix','DHCP fest / Fix IP OFF'],['nk_clientiso','Client-Isolation OFF']]},
  {type:'netrows',id:'netze'}]};
/* ab 1.29: Bei der Installation stand «Netzwerk» zweimal mit derselben Kennung. Jetzt ein Abschnitt: oben die Angaben fürs Formular
   (nur wenn die Anlage ein Netzwerk braucht), unten der interne Teil, der nicht gedruckt wird. */
var NETZ_INTERN=[{type:'sub',t:'Nur intern',tip:'Diese Angaben stehen nicht auf dem Formular für den Kunden.',intern:1}].concat(SEC_NETZWERK.items.map(function(it){var c={};for(var k in it)c[k]=it[k];c.intern=1;return c}));
var NET_FLD=[['bez','Bezeichnung / Gerät'],['ip','IP-Adresse'],['mask','Subnetzmaske'],['gw','Gateway'],['dns','DNS'],['vlan','VLAN-ID']];
var SEC_KUNDE={id:'kunde',t:'Kunde',d:'Änderungen gelten für den Kunden in allen Aufträgen.',special:'kunde'};
var SCHEMA={
  SR:{code:'SR-01',name:'Reparatur',long:'Servicerapport Reparatur',nrKey:'reparatur_nr',nrLabel:'Auftrags-Nr.',staffKey:'techniker',staffLabel:'Techniker',icon:'wrench',
    sigText:'Der Kunde bestätigt die ausgeführten Arbeiten, die Zeitangabe und den Erhalt bzw. die Mitnahme des Geräts.',
    sigLabel:'Kunde',
    rows:{item:'Position',add:'Position hinzufügen',empty:'Noch kein Material erfasst.',
      cols:[{k:'artnr',l:'Art.-Nr.'},{k:'menge',l:'Menge',num:1},{k:'bezeichnung',l:'Bezeichnung',wide:1},{k:'bemerkung',l:'Bemerkung',wide:1}]},
    sections:[SEC_KUNDE,PREP,SEC_LEISTUNG,SEC_NETZWERK,
      {id:'auftrag',t:'Einsatz',d:'Datum, Techniker, Einsatzort und Abrechnung.',items:[
        {grid:[{k:'datum',l:'Datum',type:'date',noDash:1},{k:'zeit',l:'Uhrzeit',type:'time',noDash:1}]},
        {grid:[{k:'techniker',l:'Techniker',suggest:1}]},
        {type:'single',id:'ort',l:'Ort',opts:[['ort_vorort','Vor Ort beim Kunden'],['ort_werkstatt','Werkstatt'],['ort_abholung','Abholung / Bringservice'],['ort_fern','Telefon / Fernzugriff']]},
        {type:'multi',id:'abrechnung',l:'Abrechnung',opts:[['abrechnung_garantie','Garantie'],['abrechnung_garverl','Garantieverlängerung'],['abrechnung_kulanz','Kulanz'],['abrechnung_kosten','Kostenpflichtig'],['abrechnung_kva','Kostenvoranschlag verlangt']]}]},
      {id:'plattform',t:'Gerätetyp',d:'Art des Geräts — sie bestimmt, welche Diagnoseschritte passen. Beim Gerät aus dem Katalog meist schon vorbelegt.',items:[
        {type:'single',id:'plattform',l:'Gerätetyp',opts:[['plattform_analog','Analog / klassisch'],['plattform_digital','Digital, ohne Netzwerk'],['plattform_netz','Netzwerkfähig'],['plattform_smart','Smart / App-gesteuert']]}]},
      {id:'geraet',t:'Gerät',d:'Geräte und Seriennummern werden im Auftrag unter Geräte erfasst. Hier nur Firmware und Zubehör.',items:[
        {grid:[{k:'fw_nachher',l:'Firmware nachher',noDash:1}]},
        {grid:[{k:'zubehoer',l:'Zubehör erhalten',ph:'Fernbedienung, Kabel, Netzteil …',wide:1,noDash:1,big:1}]}]},
      {id:'multiroom',t:'Multiroom-Plattform',short:'Multiroom',d:'Steuer- bzw. Multiroom-System des Kunden. Für die Planung der Integration — nicht auf dem Serviceformular.',items:[
        {type:'multi',id:'mrp',l:'System beim Kunden',opts:[['mrp_haus','Haussteuerung'],['mrp_multiroom','Multiroom-System'],['mrp_sprache','Sprachsteuerung'],['mrp_app','Hersteller-App']],free:{k:'mrp_frei',l:'Anderes / Version'}}]},
      {id:'fehlerkunde',t:'Fehlerbild Kunde',short:'Fehler Kunde',d:'Was der Kunde beobachtet — in seinen Worten.',items:[
        {stack:[{k:'fehler_kunde',l:'Fehlerbeschreibung des Kunden',type:'area',rows:4}]}]},
      {id:'bestand',t:'Bestandsaufnahme',short:'Bestandsaufnahme',d:'Eigene Beobachtung: Symptome, Auftreten, Häufigkeit, seit wann.',items:[
        {type:'multi',id:'symptom',dd:1,l:'Symptom',opts:[['symptom_kein_ton','Kein Ton'],['symptom_aussetzer','Aussetzer'],['symptom_brummen','Brummen'],['symptom_verzerrung','Verzerrung'],['symptom_nicht_ein','Schaltet nicht ein'],['symptom_app_netz','App / Netzwerk'],['symptom_fb','Fernbedienung'],['symptom_mechanik','Mechanik']],free:{k:'symptom_frei',l:'Weiteres Symptom'}},
        {type:'single',id:'auftreten',dd:1,l:'Tritt auf',opts:[['auftreten_alle_quellen','Bei allen Quellen'],['auftreten_eine_quelle','Nur bei einer Quelle']],free:{k:'auftreten_frei',l:'Anderes'}},
        {type:'single',id:'haeufigkeit',dd:1,l:'Häufigkeit',opts:[['auftreten_immer','Immer'],['auftreten_zeitweise','Zeitweise']],free:{k:'haeufigkeit_frei',l:'Anderes'}},
        {stack:[{k:'seit_wann',l:'Seit wann? Was hat sich geändert?',ph:'Update, Router, Umzug, Gewitter …'}]}]},
      {id:'arbeiten',t:'Ausgeführte Arbeiten',short:'Arbeiten',d:'Ein Feld für Befund und ausgeführte Arbeiten. Steht so auf dem Formular, das der Kunde unterschreibt.',items:[
        {stack:[{k:'arbeiten',l:'Ausgeführte Arbeiten',type:'area',rows:8}]},
        {type:'vorlage',typ:'befund',target:'in-arbeiten'},
        {type:'vorlage',typ:'arbeiten',target:'in-arbeiten'}]},
      {id:'ergebnis',t:'Ergebnis und Bemerkungen',short:'Ergebnis',d:'Ergebnis und Bemerkungen in einem Feld. Die Auswahl darunter fügt Text ein.',items:[
        {stack:[{k:'bemerkungen',l:'Ergebnis und Bemerkungen',type:'area',rows:6,ph:'Ergebnis, offene Punkte, Folgetermin, Hinweise für den Kunden'}]},
        {type:'ddins',l:'Ergebnis',target:'bemerkungen',opts:['Behoben','Provisorisch','Folgetermin nötig','In Werkstatt mitgenommen','Einsendung Hersteller','Sicherheitsprüfung (EN 50678)']},
        {type:'ddins',l:'Vorschläge',target:'bemerkungen',list:BEM_SR}]},
      {id:'material',t:'Material und Ersatzteile',short:'Material',d:'Ersatzteile und verbautes Material. Drei Positionen passen aufs Formular, weitere kommen auf ein Beiblatt.',items:[{type:'rows'}]},
      {id:'zeit',t:'Zeit',d:'Arbeitszeit messen oder von Hand nachtragen. Die Uhr läuft weiter, auch wenn das Gerät gesperrt ist.',items:[
        {type:'timer'},
        {type:'checks',id:'person',opts:[['zweite_person','Zweite Person im Einsatz']]}]},
      COSTS,
      {id:'uebersicht',t:'Übersicht',special:'overview'},
      {id:'unterschrift',t:'Unterschrift',special:'sign'}]},
  IA:{code:'IA-01',name:'Installation',long:'Installation und Übergabe',nrKey:'auftrags_nr',nrLabel:'Auftrags-Nr.',staffKey:'monteure',staffLabel:'Monteur(e)',icon:'speaker',
    sigText:'Der Kunde bestätigt die Installation, die Einweisung und die angegebene Zeit. Die Anlage wurde funktionsfähig übergeben.',
    sigLabel:'Kunde (Abnahme)',
    rows:{item:'Gerät',add:'Gerät hinzufügen',empty:'Noch keine Geräte erfasst.',
      cols:[{k:'geraet',l:'Gerät / Modell',wide:1},{k:'raum',l:'Raum'},{k:'serie',l:'Serien-Nr.'},{k:'fw',l:'Firmware'},{k:'rolle',l:'Rolle / Position'},{k:'garantie',l:'Garantie bis',ph:'MM.JJJJ'}]},
    sections:[SEC_KUNDE,PREP,SEC_LEISTUNG,
      {id:'auftrag',t:'Einsatz',d:'Datum, Monteure und Art der Arbeit.',items:[
        {grid:[{k:'datum',l:'Datum',type:'date',noDash:1},{k:'monteure',l:'Monteur(e)',suggest:1,multi:1}]},
        {type:'multi',id:'art',l:'Art',opts:[['art_neu','Neuinstallation'],['art_erweiterung','Erweiterung'],['art_umbau','Umbau / Umzug'],['art_einmessung','Einmessung / Optimierung'],['art_netzcheck','Netzwerk-Check'],['art_haussteuerung','Haussteuerung']]},
        {stack:[{k:'kontakt',l:'Kontakt vor Ort / Architekt / Integrator'}]}]},
      {id:'anlage',t:'Anlage',d:'Was ist beteiligt? Davon hängt ab, welche Schritte folgen. Nicht Zutreffendes überspringt die App.',sid:'anlage',items:[
        {type:'checks',id:'anlage',opts:[['an_netzlaut','Netzwerk-Lautsprecher (Multiroom)'],['an_heimkino','Heimkino-System / Soundbar'],['an_tv','TV / Bildschirm'],['an_streamer','Streamer / Vorverstärker'],
          ['an_kabel','Lautsprecher per Kabel'],['an_funk','Funk-Lautsprecher'],['an_surround','Surround-Lautsprecher'],['an_netzgeraete','Netzwerkgeräte'],['an_alt','Bestehende Altanlage']],free:{k:'anlage_frei',l:'Weitere Geräte oder Ausnahmen'}}]},
      {id:'haussteuerung',t:'Haussteuerung',d:'Steuersystem und angebundene Systeme.',sid:'haussteuerung',items:[
        {type:'single',id:'hs',l:'Hauptsteuerung (eine)',opts:[['hs_keine','Keine'],['hs_zen','Smart-Home-Zentrale'],['hs_int','Integrator-System'],['hs_knx','KNX / Gebäudeautomation'],
          ['hs_ha','Home Assistant'],['hs_andere','Andere']]},
        {type:'note',text:'Integrator-System: Die Geräte laufen über den Treiber des Systems; Licht und Storen steuert das System selbst. Programmierung durch den Integrator.',when:integrator},
        {type:'note',text:'Home Assistant: Geräte über die passende Integration des Herstellers einbinden.',when:function(f){return has(f,'hs_ha')}},
        {type:'multi',id:'zus',l:'Zusätzlich (kombinierbar)',opts:[['zus_stream','Streaming vom Handy'],['zus_fb','Zusätzliche Fernbedienung'],['zus_sprache','Sprachassistent']],when:function(f){return !has(f,'hs_keine')||true}},
        {type:'multi',id:'sys',l:'Angebundene Systeme (mehrere möglich)',rid:['sys_row1','sys_row2'],when:steuerung,opts:[['sys_licht','Licht'],['sys_storen','Storen / Beschattung'],['sys_klima','Heizung / Klima'],['sys_knx','KNX'],
          ['sys_tuer','Türstation'],['sys_schloss','Türschloss'],['sys_alarm','Alarm'],['sys_ha','Home Assistant']]},
        {stack:[{k:'steuer_frei',l:'Weitere Systeme / Ausnahmen'}]},
        {type:'checks',id:'blichk',l:'Smart-Home-Zentrale',rid:'zen_row',when:bli,opts:[['zen_knx','KNX-Schnittstelle verbunden',function(f){return f.sys_knx}],['zen_systeme','Systeme eingebunden'],['zen_revision','Konfiguration gesichert'],['zen_fernsupport','Fernsupport eingerichtet']]},
        {type:'checks',id:'panels',l:'Wandpanels',rid:'panel_row',when:bli,opts:[['panel_eingerichtet','Tablet-Panels eingerichtet'],['panel_benutzer','Benutzer je Panel'],['panel_mdm','MDM / Kioskmodus']]},
        {type:'checks',id:'intchk',l:'Integrator',rid:'int_row',when:integrator,opts:[['int_treiber','Treiber installiert'],['inbetrieb2_treiber','Treiberversion notiert'],['inbetrieb2_integration','An Integrator übergeben']]},
        {stack:[{k:'zen_info',l:'Steuersystem: Firmware, IP-Adresse, Anzahl Panels, Treiberversion'}],when:function(f){return !has(f,'hs_keine')}}]},
      {id:'geraete',t:'Geräte',d:'Jedes installierte Gerät mit Raum und Seriennummer. Sechs Geräte passen aufs Formular, weitere kommen auf ein Beiblatt.',items:[
        {type:'note',text:'Seriennummern vor Ort mit dem Auftrag abgleichen.'},{type:'rows'}]},
      {id:'verbindung',t:'Verbindungen',d:'Nur die Zeilen, die zur gewählten Anlage passen.',sid:'verbindung',items:[
        {type:'checks',id:'vb_allg',l:'Allgemein',rid:'vb_allg',opts:[['vb_erst_kabel','Erst alles verkabelt, dann ans Netz'],['vb_netzkabel','Nicht parallel zu Netzkabeln (Brummen)'],['vb_knick','Kabel nicht scharf geknickt']]},
        {type:'checks',id:'vb_kabel',l:'Lautsprecherkabel',rid:'vb_kabel',when:function(f){return has(f,'an_kabel','an_streamer')},opts:[['vb_kabel_typ','Kabeltyp und Querschnitt passend'],['vb_kabel_stecker','Stecker und Adapter passend zum Gerät']]},
        {type:'checks',id:'vb_funk',l:'Funk-Lautsprecher',rid:'vb_funk',when:function(f){return has(f,'an_funk')},opts:[['vb_funk_koppeln','Lautsprecher gekoppelt'],['vb_funk_rollen','Rollen gesetzt'],['vb_funk_signal','Funkstrecke stabil']]},
        {type:'checks',id:'vb_sur',l:'Surround',rid:'vb_sur',when:function(f){return has(f,'an_surround')},opts:[['vb_sur_kabel','Rückkanäle eingebunden'],['vb_sur_gruppe','Kunde weiss: gebundene Lautsprecher nicht in Multiroom-Gruppen']]},
        {type:'checks',id:'vb_tv',l:'Heimkino / TV',rid:'vb_tv',when:function(f){return has(f,'an_heimkino','an_tv')},opts:[['vb_tv_earc','HDMI eARC zum TV'],['vb_tv_quellen','Quellen an HDMI-In mit CEC',function(f){return f.an_heimkino}],['vb_tv_lan','TV-Steuerung über Netzwerk',function(f){return f.an_heimkino}]]},
        {type:'checks',id:'vb_str',l:'Streamer / Vorverstärker',rid:'vb_str',when:function(f){return has(f,'an_streamer')},opts:[['vb_str_aktiv','Aktive Lautsprecher oder Verstärker angeschlossen'],['vb_str_digital','Digitalverbindung geprüft']]},
        {type:'checks',id:'vb_alt',l:'Altanlage',rid:'vb_alt',when:function(f){return has(f,'an_alt')},opts:[['vb_alt_conv','Adapter / Konverter eingerichtet'],['vb_alt_subnetz','Eigenes Subnetz (Empfehlung)']]}]},
      {id:'montage',t:'Montage und Aufstellung',short:'Montage',d:'Wand, Stromanschluss und Hinweise zur Aufstellung.',items:[
        {type:'single',id:'wand',l:'Wand',opts:[['wand_beton','Beton'],['wand_backstein','Backstein'],['wand_gips','Gipskarton'],['wand_holz','Holz']]},
        {type:'checks',id:'wandchk',opts:[['wand_leitungssucher','Leitungssucher geprüft'],['wand_duebel','Dübel passend, Last mit Reserve']]},
        {type:'checks',id:'aufstellung',l:'Aufstellung',opts:[['aufstellung_steckdose','Netzanschluss je aktivem Lautsprecher']]},
        {type:'hints',target:'aufstellung_hinweise',l:'Vorschläge zum Antippen',list:[
          ['Belüftung nicht behindert (Herstellerangaben).'],
          ['Heimkino: Steckdosen im vorgesehenen Bereich hinter dem Wandhalter (Montageanleitung).',function(f){return f.an_heimkino}],
          ['Standfuss: Wandabstand für den vollen Drehwinkel gemäss Produktblatt.',function(f){return f.an_heimkino}],
          ['Heimkino: empfohlene Raumgrösse gemäss Produktblatt.',function(f){return f.an_heimkino}],
          ['Abstrahlung der Lautsprecher passend zur Hörsituation eingestellt.',function(f){return has(f,'an_netzlaut','an_funk')}],
          ['Nach Möbelumstellung neu einmessen.'],
          ['Wandmontage: Schrauben und Dübel passend zu Gewicht und Wandaufbau (Herstellerangaben).']]},
        {stack:[{k:'aufstellung_hinweise',l:'Hinweise zur Aufstellung',type:'area',rows:3}]}]},
      {id:'netzwerk',t:'Netzwerk',d:'Router, WLAN und verwaltetes Netz.',tip:'Der obere Teil steht auf dem Formular für den Kunden, sobald die Anlage ein Netzwerk braucht. Der Teil «Nur intern» wird nicht gedruckt.',sid:'netzwerk',pdfWhen:netzNoetig,items:[
        {type:'note',text:'Notiz: Das WLAN-Passwort an den Kunden abgeben.',when:netzNoetig},
        {grid:[{k:'router',l:'Router / Modell, Provider',wide:1},{k:'ssid',l:'WLAN-Name (SSID)'},{k:'wlan_pw',l:'WLAN-Passwort'},{k:'signal',l:'Signal am Standort (dBm)',ph:'z. B. -55'}],when:netzNoetig},
        {type:'checks',id:'netz',when:netzNoetig,opts:[['netz_lan','Hauptgerät per LAN'],['netz_gleiches_netz','Gleiches Netz wie Handy'],['netz_isolation_aus','Client-Isolation aus'],['netz_dhcp','DHCP-Reservierung'],['netz_managed','Verwaltetes Netz'],['netz_kanal_fest','5-GHz-Kanal fest']]},
        {type:'checks',id:'netz2',l:'IoT-VLAN und verwaltetes Netz',rid:'netz_managed_row',when:function(f){return netzNoetig(f)&&f.netz_managed},opts:[['netz_iot_vlan','IoT-VLAN eingerichtet'],['netz_mdns','mDNS-Proxy gesetzt'],['netz_firewall','Firewall-Regel IoT'],['netz_igmp','IGMP geprüft'],['netz_panels_vlan','Panels im IoT-VLAN',function(f){return bli(f)}]]}].concat(NETZ_INTERN)},
      {id:'inbetrieb',t:'Inbetriebnahme',d:'Software, Rollen, Pegel und Einmessung.',sid:'inbetrieb',items:[
        {type:'checks',id:'inbetrieb',opts:[['inbetrieb_update','Software aller Geräte aktualisiert'],['inbetrieb_rollen','Lautsprecher-Rollen zugewiesen',function(f){return !anyAnlage(f)||has(f,'an_kabel','an_funk','an_surround','an_heimkino','an_tv','an_netzlaut','an_streamer')}],
          ['inbetrieb_pegel','Pegel geprüft'],['inbetrieb2_fb','Fernbedienung gekoppelt und aktualisiert']]},
        {type:'checks',id:'einmess',l:'Einmessung',rid:'einmess_row',when:function(f){return !anyAnlage(f)||has(f,'an_heimkino','an_netzlaut','an_streamer','an_funk')},opts:[['inbetrieb_mikro','Einmessung: Mikrofon am Hörplatz auf Ohrhöhe',function(f){return !anyAnlage(f)||f.an_heimkino}],
          ['inbetrieb_rk_int','Raumkorrektur mit eingebautem Mikrofon',function(f){return !anyAnlage(f)||has(f,'an_netzlaut','an_funk')}],['inbetrieb_rk_ext','Raumkorrektur mit externem Mikrofon',function(f){return !anyAnlage(f)||has(f,'an_netzlaut','an_streamer','an_funk')}]]}]},
      {id:'uebergabe',t:'Übergabe an den Kunden',short:'Übergabe',d:'Was mit dem Kunden getestet und ihm erklärt wurde. Offene Punkte und Folgetermine gehören in die Bemerkungen.',items:[
        {type:'multi',id:'getestet',l:'Getestet',opts:[['test_tv','TV',function(f){return !anyAnlage(f)||has(f,'an_heimkino','an_tv','an_streamer')}],['test_stream','Streaming vom Handy',netzNoetig],['test_dienst','Streaming-Dienst',netzNoetig],['test_musik','Musik-App',netzNoetig],['test_platte','Plattenspieler',function(f){return !anyAnlage(f)||has(f,'an_streamer','an_alt')}],['test_multiroom','Multiroom',function(f){return !anyAnlage(f)||has(f,'an_netzlaut','an_netzgeraete','an_streamer')}]]},
        {type:'checks',id:'erklaert',l:'Erklärt',opts:[['erklaert_app','App und Fernbedienung'],['erklaert_surround','Surround-Bindung',function(f){return !anyAnlage(f)||has(f,'an_surround','an_heimkino','an_tv')}],['erklaert_garantie','Garantie registriert']]},
        {type:'single',id:'verpackung',l:'Verpackung',opts:[['verpackung_mit','Mitgenommen'],['verpackung_da','Beim Kunden gelassen']]}]},
      {id:'bemerkungen',t:'Bemerkungen',d:'Offene Punkte, Folgetermin und Hinweise zu diesem Servicegang. Sie stehen auf dem Formular, das der Kunde erhält.',items:[
        {type:'hints',target:'bemerkungen',l:'Vorschläge zum Antippen',list:BEM_IA},
        {stack:[{k:'bemerkungen',l:'Bemerkungen',type:'area',rows:8,ph:'Offene Punkte, Folgetermin, Hinweise für den Kunden'}]},{type:'vorlage',typ:'arbeiten',target:'in-bemerkungen'}]},
      {id:'zeit',t:'Zeit',d:'Arbeitszeit messen oder von Hand nachtragen. Die Uhr läuft weiter, auch wenn das Gerät gesperrt ist.',items:[
        {type:'timer'},
        {grid:[{k:'personen',l:'Personen im Einsatz',suggest:1,multi:1,wide:1},{k:'lieferschein',l:'Lieferschein-Nr. für Material',wide:1}]}]},
      COSTS,
      {id:'uebersicht',t:'Übersicht',special:'overview'},
      {id:'unterschrift',t:'Unterschrift',special:'sign'}]}
};
/* Hilfetexte: was gehört ins Feld und wozu dient es. Schlüssel = Feld, #id = Gruppe */
var HILFE={
  SR:{datum:'Tag des Einsatzes. Steht oben auf dem Formular.',
    techniker:'Wer den Servicegang ausführt. Aus der Liste wählen oder neu eintippen, der Name wird gemerkt.',
    '#ort':'Wo gearbeitet wird. Bei „Werkstatt“ wird keine Anfahrt verrechnet.',
    '#abrechnung':'Wer bezahlt? Garantie, Garantieverlängerung und Kulanz: keine Kosten für den Kunden. „Kostenvoranschlag verlangt“: Der Kunde will die Kosten vorher kennen, den KV im Auftrag erstellen.',
    geraet_modell:'Genaue Produktbezeichnung, z. B. Soundbar XY 500.',
    geraet_serie:'Seriennummer vom Typenschild (Unter- oder Rückseite).',
    geraet_typ:'Typ-Nummer vom Typenschild, meist vierstellig.',
    geraet_kaufdatum:'Für die Garantie. Wenn bekannt, aus dem Kaufbeleg.',
    '#plattform':'Technische Generation des Geräts. Sie bestimmt, welche Diagnoseschritte und Verbindungen passen.',
    fw_vorher:'Softwarestand bei Ankunft, meist in der App des Herstellers unter Produktinformation.',
    fw_nachher:'Nur ausfüllen, wenn du die Software aktualisiert hast.',
    '#auftreten':'Grenzt ein, ob das Gerät oder eine einzelne Quelle betroffen ist.',
    '#haeufigkeit':'Bei „Zeitweise“ möglichst genau beschreiben, z. B. nur abends oder nach dem Einschalten.',
    seit_wann:'Den Auslöser finden: Was wurde kurz vor dem Fehler verändert?',
    '#led':'Farbe und Rhythmus der Statusleuchte, so wie du sie vor Ort siehst.',
    fehler_kunde:'In den Worten des Kunden. Steht so auf dem Formular.',
    befund:'Was festgestellt wurde. Kurz und sachlich, der Kunde liest mit.',
    arbeiten:'Was du gemacht hast, z. B. Software aktualisiert, Netzteil ersetzt.',
    bemerkungen:'Offene Punkte, Folgetermin und Hinweise für den Kunden. Vorschläge oben antippen oder frei schreiben.',
    '#rows':'Ersatzteile und verbautes Material. Der Preis ist intern und erscheint nur in der Rechnung.',
    '#person':'Antippen, wenn eine zweite Person mitgearbeitet hat.',
    '#ergebnis':'Stand am Ende dieses Servicegangs. Steht auf dem Formular und im Infoblatt.'},
  IA:{datum:'Tag des Einsatzes. Steht oben auf dem Formular.',
    monteure:'Alle Monteure dieses Servicegangs. Aus der Liste wählen oder neu eintippen, mehrere Namen mit „/“ trennen.',
    '#art':'Welche Arbeit gemacht wird. Steht auf dem Formular.',
    kontakt:'Ansprechperson vor Ort, falls nicht der Kunde selbst, mit Telefonnummer.',
    anlage_frei:'Geräte, die oben fehlen, oder Abweichungen vom Standard.',
    '#hs':'Das System, das die Anlage hauptsächlich steuert. Nur eines wählen.',
    steuer_frei:'Systeme, die oben fehlen, oder Besonderheiten der Steuerung.',
    zen_info:'Technische Angaben für spätere Einsätze und den Fernsupport.',
    '#rows':'Jedes installierte Gerät mit Raum und Seriennummer. „Garantie bis“ im Format MM.JJJJ.',
    router:'Modell des Routers und Internetanbieter.',
    ssid:'Name des WLANs, mit dem die Geräte verbunden sind.',
    wlan_pw:'Passwort des WLANs, einmal pro Einsatz. Dem Kunden übergeben.',
    signal:'Signalstärke am Standort der Geräte. Gut: -40 bis -65 dBm, schwach: unter -70 dBm.',
    '#wand':'Wandaufbau am Montageort, wichtig für Dübel und Last.',
    aufstellung_hinweise:'Hinweise für den Kunden zur Aufstellung. Vorschläge oben antippen oder frei schreiben.',
    '#getestet':'Was im Beisein des Kunden geprüft wurde.',
    '#erklaert':'Was du dem Kunden gezeigt hast.',
    '#verpackung':'Wo die Verpackung geblieben ist.',
    bemerkungen:'Steht im Feld Bemerkungen auf dem Formular. Im Feld „Offene Punkte / Folgetermin“ des Formulars steht dann „Siehe Bemerkungen“.',
    personen:'Alle, die bei diesem Einsatz mitgearbeitet haben. Aus der Liste wählen oder neu eintippen. Auf dem Formular steht die Anzahl. Leer lassen, wenn nur die Monteure oben gearbeitet haben.',
    lieferschein:'Nur ausfüllen, wenn das Material über einen Lieferschein abgerechnet wird. Auf dem Formular steht dann „Material siehe Lieferschein-Nr. …“, die Teile müssen nicht einzeln aufgeführt werden.'}
};
(function(){for(var t in SCHEMA){var h=HILFE[t]||{};SCHEMA[t].sections.forEach(function(sec){(sec.items||[]).forEach(function(it){
  (it.grid||it.stack||[]).forEach(function(f){if(h[f.k]&&!f.hint)f.hint=h[f.k]});
  var key=it.id?'#'+it.id:(it.type?'#'+it.type:'');if(key&&h[key]&&!it.hint)it.hint=h[key];
})})}})();
var DEFAULT_SETTINGS={ansaetze:[120,160],kvGebuehren:[120,160],kvGebAnsatzA:0,kvGebAnsatzB:0,kvGebWerkstatt:0,kvGebBestellung:0,kvGebAnfrage:0,antwortMail:'',anfahrtProH:50,rundungArbeit:15,rundungAnfahrt:15,reTeilen:false,mwst:8.1,preiseInkl:false,steuerMethode:'vereinbart',zahlungsfrist:30,mahnFrist:10,mahnGebuehr:0,versandKosten:0,versandTiers:[{kg:2,chf:15},{kg:10,chf:18},{kg:30,chf:26}],
  rechnungPrefix:'R',kStrasse:'Musterstrasse',kHausnr:'1',kPlz:'8000',kOrt:'Zürich',email:'',web:'',unterzeichner:'Max Muster',iban:'',uid:'',firma:'Muster AG',firmaZeile:'Service · Installation · Verkauf',partnerZeile:'',docLogo:'',
  adresse:'Musterstrasse 1, 8000 Zürich',telefon:'+41 44 000 00 00',adresse2:'',tageBisRechnung:14,zeitWoche:42,zeitTage:[2,3,4,5,6],zeitFerien:25,bilGjEndeM:12,eurKurs:0,eurKarteProz:1.3};

/* ---------- Datenmodell ---------- */
var KINDS={kunde:1,auftrag:1,einsatz:1,settings:1,katalog:1,benutzer:1,uebersicht:1,vorlagen:1,protokoll:1,kontakt:1,mailout:1,spese:1,zeiterf:1,feiertage:1,infopdf:1,standard:1,praef:1,schulung:1,vertrag:1,terminereignis:1,vorgang:1,vgnotiz:1,lager:1,konto:1,buchung:1,gjahr:1,bilkey:1};
/* Buchhaltung (Bilanz): liegt auf allen Geräten, aber doppelt verschlüsselt (Bilanz-Tresor). Klartext nimmt nur ein Admin-Gerät an. */
var BIL_KINDS={konto:1,buchung:1,gjahr:1,bilkey:1};
var Store={cases:new Map()};
function rec(id){var r=Store.cases.get(id);return r&&!r.deleted?r:null}
function recs(kind){var a=[];Store.cases.forEach(function(r){if(!r.deleted&&r.kind===kind)a.push(r)});return a}
function touch(r,opts){
  if(MI_ZEILEN[r.kind])miZeilen(r,function(){return 'x'+Math.random().toString(36).slice(2,9)});
  var lebt=Store.cases.get(r.id);if(lebt&&lebt!==r)return touchVeraltet(r,lebt,opts);
  var now=Date.now();
  r.updatedAt=Math.max(now,(r.updatedAt||0)+1);
  if(!(opts&&opts.meta))r.dataChangedAt=r.updatedAt;
  if(r.kind==='einsatz'&&r.status==='geplant'&&!(opts&&opts.keepStatus)&&!(r.type==='SF'&&r.termin&&r.termin.datum>todayISO()&&!laeuft(r)))r.status='laufend';
  if(opts&&opts.now){clearTimeout(Local.timers[r.id]);delete Local.timers[r.id];Local.put(r)}else Local.later(r.id);
  Peer.push(r.id);updateSyncBtns();
}
function newRec(kind,data){
  var now=Date.now(),r={id:newId(),kind:kind,createdAt:now,updatedAt:now,dataChangedAt:now};
  if(Auth.user){r.createdBy=Auth.user.id;r.createdByName=Auth.user.name;r.createdByKz=meKz()}
  for(var k in data)r[k]=data[k];
  miZeilen(r);Store.cases.set(r.id,r);Local.put(r);Peer.push(r.id);
  return r;
}
function delRec(r){
  var t={id:r.id,kind:r.kind,deleted:true,updatedAt:Math.max(Date.now(),(r.updatedAt||0)+1)};
  Store.cases.set(r.id,t);Local.put(t);Peer.push(r.id);
}
function settings(){
  var s=Store.cases.get('settings'),o={};
  for(var k in DEFAULT_SETTINGS)o[k]=DEFAULT_SETTINGS[k];
  if(s&&!s.deleted)for(var k2 in s.v||{})o[k2]=s.v[k2];
  return o;
}
function saveSettings(v){
  var s=Store.cases.get('settings');
  if(!s||s.deleted){s={id:'settings',kind:'settings',createdAt:Date.now(),v:{}};Store.cases.set('settings',s)}
  s.v=v;touch(s,{now:true});if(isAdmin()&&ASig.priv){var ss=s;signSettings(ss).then(function(){touch(ss,{now:true})})}
}

/* Kunden */
