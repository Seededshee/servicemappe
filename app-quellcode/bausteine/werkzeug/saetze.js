// Sucht im Programm alle Sätze, die aus Textstücken und Werten zusammengesetzt werden:
//   'Die Zahlung ist seit '+n+' Tagen überfällig.'  →  «Die Zahlung ist seit @ Tagen überfällig.»
// @ steht für einen Wert, ¦ für die Grenze zwischen zwei Textstücken. Die App erkennt solche Sätze damit auf dem Bildschirm und übersetzt sie.
// bauen.py ruft das von selbst auf, wenn Node da ist, und schreibt die Liste nach texte/oberflaeche/_saetze.json.
const fs=require('fs'),acorn=require('./acorn.js');   // acorn (MIT) liest JavaScript, siehe acorn-LICENSE.txt
const src=fs.readFileSync(process.argv[2],'utf8'),ast=acorn.parse(src,{ecmaVersion:2022,allowReturnOutsideFunction:true,locations:true});
const W='\u0001',G='\u0003';
const lit=n=>n.type==='Literal'&&typeof n.value==='string';
function hatText(n){if(lit(n)||n.type==='TemplateLiteral')return true;if(n.type==='BinaryExpression'&&n.operator==='+')return hatText(n.left)||hatText(n.right);
  if(n.type==='ConditionalExpression')return hatText(n.consequent)||hatText(n.alternate);if(n.type==='LogicalExpression')return hatText(n.right)||hatText(n.left);return false}
// Alle Möglichkeiten eines Teils («Tag» oder «Tagen»)
function alt(n,d){if(d>6)return [W];switch(n.type){
  case 'Literal':return [lit(n)?G+n.value+G:W];
  case 'TemplateLiteral':{let s='';n.quasis.forEach((q,i)=>{s+=G+q.value.cooked+G;if(n.expressions[i])s+=W});return [s]}
  case 'ConditionalExpression':return [...new Set([...alt(n.consequent,d+1),...alt(n.alternate,d+1)])].slice(0,8);
  case 'LogicalExpression':return n.operator==='&&'?alt(n.right,d+1):[...new Set([...alt(n.left,d+1),...alt(n.right,d+1)])].slice(0,6);
  case 'BinaryExpression':return n.operator==='+'&&hatText(n)?kette(n,d+1):[W];
  case 'CallExpression':if(n.callee.type==='Identifier'&&n.arguments.length===1&&/^(esc|String|trim)$/.test(n.callee.name))return alt(n.arguments[0],d+1);
    return [n.callee.type==='Identifier'&&n.callee.name==='qh'?'':W];
  case 'MemberExpression':return [n.object.type==='Identifier'&&n.object.name==='I'?'':W];   // I.check usw. sind Zeichen (SVG)
  case 'SequenceExpression':return alt(n.expressions[n.expressions.length-1],d+1);
  default:return [W]}}
const teile=n=>n.type==='BinaryExpression'&&n.operator==='+'?[...teile(n.left),...teile(n.right)]:[n];
function kette(n,d){const P=teile(n).map(x=>alt(x,d||0)),cap=d?24:400;let prod=1;P.forEach(a=>prod*=a.length);
  if(prod<=cap){let L=[''];P.forEach(a=>{const N=[];L.forEach(x=>a.forEach(y=>N.push(x+y)));L=N});return [...new Set(L)]}
  const out=new Set([P.map(a=>a[0]).join('')]);P.forEach((a,i)=>{for(let j=1;j<a.length;j++){out.add(P.map((b,k)=>k===i?a[j]:b[0]).join(''));
    for(let m=i+1;m<Math.min(P.length,i+4);m++)for(let q=1;q<P[m].length;q++)out.add(P.map((b,k)=>k===i?a[j]:k===m?P[m][q]:b[0]).join(''))}});return [...out].slice(0,cap)}
const DE=/[äöüß]|\b([Dd]er|[Dd]ie|[Dd]as|dem|den|des|und|ist|sind|nicht|[Dd]ein|[Dd]eine|mit|für|oder|wird|wurden?|werden|ein|eine|einen|einem|[Bb]itte|noch|[Kk]eine?|[Vv]on|vom|zum|zur|[Aa]m|im|auf|aus|bei|bis|seit|nach|vor|ab|um|als|an|Rechnung|Rechnungen|Auftrag|Kunden?|Datum|Seite|Betrag|Termine?|Servicegang|Position|Positionen|Menge|Preis|Tage?|Tagen|Monate?|Stunden?|offen|erledigt|bezahlt|verschickt|gespeichert|geladen|[Aa]lle|nur|auch|schon|wieder|Uhr|Angebot|Mahnung|Zahlung|Konto|Dateien?|Ordner|Sprache|Land|Firma|Mitarbeiter|Material|Artikel|Ware|Lager|Teil|entfernen|entfernt|Fehler|Nummer|Adresse|Passwort|Zeit|Arbeit|Liste|gesendet|empfangen|neue?r?|geplant|Marge|Pause|Beginn|Referenz|hinzu|Wert|Stand|Dauer|Personen?|Satz|Sperre|gesperrt|Total|inkl|exkl)\b/;
// Weitere deutsche Wörter (2.28): sonst bliebe zum Beispiel «Bilanz: Beleg gebucht (@)» unerkannt
const DE2=/\b(Ablageordner|Abrechnung|Abteilung|Adressen|Aktiven|Allen|Anfahrt|Anhang|Anleitung|Anliegen|Ansatz|Antwort|Antworten|Anzahlung|Arbeitszeit|Archiviert|Artikel|Aufgenommen|Aufschlag|Auftragsblatt|Auftragsinfos|Auftragsnummer|Ausgaben|Bankauszug|Beim|Beleg|Belege|Benutzer|Bereich|Bereiche|Bereits|Bestellpauschale|Bezahlt|Bilanz|Blatt|Buchung|Datei|Datensatz|Debitoren|Differenz|Dokumente|Eingang|Eingetragen|Eingetroffen|Einnahmen|Einsatzort|Eintrag|Ende|Erfasst|Erfolgskonten|Ergebnis|Erinnert|Erkannt|Erkannte|Erledigt|Ersatz|Ersatzteil|Ersatzteile|Ersatzteilliste|Erste|Erstellt|Fahrzeit|Falsche|Farbe|Fehlen|Feld|Ferien|Ferientage|Festnetz|Firmenvorgabe|Folgetermin|Forderungen|Formular|Freitext|Gebucht|Gedruckt|Geplant|Gesendet|Gespeichert|Gewicht|Gezahlt|Grund|Gutschrift|Haben|Handy|Infoblatt|Installiert|Jahr|Jahresabschluss|Kalendereinladung|Kalendereintrag|Kasse|Kennung|Konten|Kontoauszug|Korrigiert|Kostenvoranschlag|Krankheit|Kulanz|Kundenanfrage|Kundenauskunft|Kurs|Lagerbestand|Lehrling|Letzte|Lieferant(?:en)?|Lieferauftrag|Lieferung|Mahnstufe|Mailtext|Materialaufschlag|Mehrere|Metern|Minuten|Minuten?|Nachricht|Namen|Netzwerk|Neue|Nicht|Noch|Notfall|Notiz|Offene|Paket|Pakete|Passiven|Pauschale|Pendenzen|Pensum|Posten|Punkte|Quittung(?:en)?|Rabatt|Rappen|Rechnungen|Rechnungsliste|Reklamation|Reparaturaufwand|Restbetrag|Robusterer|Rundschreiben|Schlussrechnung|Schule|Schulungsunterlage|Seit|Senden|Sendung|Seriennummer|Sicherheits|Soll|Spalte|Spalten|Spesen|Standort|Startpasswort|Stufe|Stufen|Stundenansatz|Suche|Techniker|Teilrechnung|Telefon|Terminanfrage|Testende|Textvorlagen|Umsatz|Umsatzsteuer|Umsteigen|Unterlage|Unterschrift|Verantwortlich|Verbindung|Vereinbart|Verkauf|Verlauf|verlangt|Verrechnet|Versand|Versandkosten|Verschickt|Versionsschutz|Vertrag|Verzugszins|Visum|Vorarbeit|Vorarbeiten|Vorauszahlung|Vorjahr|Vorlage|Vorlagen|Vorschau|Vorsteuer|Wartung|Wartungsvertrag|Webshop|Weiter|Weitere|Weiterleiten|Wiederherstellungscode|Woche|Wochenstunden|Wunschtermin|Zahlungen|Zahlungseinladung|Zeile|Zeilen|Zeiterfassung|Ziffer|Ziffern|abgebrochen|abgeglichen|abgelegt|abgelehnt|abgeschlossen|abgezogen|ablehnen|aktiv|aktualisiert|aktuell|angelegt|angenommen|anmelden|antippen|antworten|anzeigen|archivieren|archiviert|aufbewahren|automatisch|bearbeitet|behalten|bereits|bezogen|dann|davon|durch|eingegangen|eingelesen|eingetragen|eingrenzen|eintragen|erfassen|erfasst|erhalten|erkannt|erstellt|exportiert|fehlen|fehlgeschlagen|fehlt|festgehalten|frei|ganze|gebucht|geholt|gerundet|gesetzt|gestartet|geteilt|getrennt|gross|hier|importiert|insgesamt|installiert|jetzt|kann|kommt|lang|nachfassen|nein|neueste|oben|ohne|passend|sich|statt|stornieren|storniert|unterbrochen|verbaut|verbunden|vergeben|vermerkt|verrechnet|verschieben|verstanden|vorbereitet|warten|wartet|weggelassen|weitere|zahlen|zuerst|zugelassen|zugeordnet|zuletzt)\b/;
const res=new Map();
function nimm(t,zeile){t=t.replace(/&(amp|lt|gt|quot|nbsp|#39);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&nbsp;':' ','&#39;':"'"})[m]).replace(/\s+/g,' ');
  if(t.indexOf(W)<0&&!/[^\s\u0003]\s*\u0003+\s*[^\s\u0003]/.test(t))return;
  if(/[{}<>¦@]|="|https?:|\\/.test(t))return;
  t.split(/ \u0003*· \u0003*|\u0003+ · \u0003*/).forEach(p=>{
    let g=p.replace(/\u0003*\u0001[\u0001\u0003]*/g,W).replace(/ ?\u0003+ ?/g,m=>/ /.test(m)?' '+G:G).replace(/^[\u0003\s]+|[\u0003\s]+$/g,'');
    if(g.indexOf(W)<0&&g.indexOf(G)<0)return;const frei=g.replace(/[\u0001\u0003]/g,m=>m===W?' ':'');
    if(g.length>600||!/[A-Za-zÄÖÜäöüß]{2}/.test(frei)||!(DE.test(frei)||DE2.test(frei)))return;
    g=g.replace(/\u0001/g,'@').replace(/\u0003/g,'¦');if(!res.has(g))res.set(g,zeile)})}
(function geh(n,p){if(!n||typeof n.type!=='string')return;
  if((n.type==='BinaryExpression'&&n.operator==='+'&&!(p&&p.type==='BinaryExpression'&&p.operator==='+')&&hatText(n))||(n.type==='TemplateLiteral'&&n.expressions.length&&!(p&&p.type==='BinaryExpression')))
    for(const s of kette(n,0)){if(s.length>60000)continue;s.replace(/\b(placeholder|title|aria-label|data-qh|data-l)="([^"]*)"/g,(m,a,v)=>{nimm(v,n.loc.start.line);return m});s.split(/<[^>]*>/).forEach(x=>nimm(x,n.loc.start.line))}
  for(const k in n){if(k==='type'||k==='loc'||k==='start'||k==='end')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>x&&typeof x.type==='string'&&geh(x,n));else if(v&&typeof v.type==='string')geh(v,n)}})(ast,null);
// Dieselbe Folge nur einmal: Steht ein Satz mit und ohne Grenze da, genügt der mit Grenze
const L=[...res.keys()],ohne=new Set(L.filter(x=>x.indexOf('¦')>=0).map(x=>x.replace(/¦/g,'')));const Z=L.filter(x=>x.indexOf('¦')>=0||!ohne.has(x)).sort((a,b)=>a<b?-1:a>b?1:0);
fs.writeFileSync(process.argv[3],JSON.stringify(process.argv[4]?Z.map(x=>[x,res.get(x)]):Z));console.log(Z.length+' zusammengesetzte Sätze, '+Math.round(fs.statSync(process.argv[3]).size/1024)+' KB');
