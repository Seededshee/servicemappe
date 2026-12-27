/* ⟪Baustein intern230⟫ */
/* ===== 2.30: Interne PDFs und Dateien in der Sprache der App =====
   Zeiterfassung, Spesen, Bilanz, Kundenanfrage, Auftragsinfos, Lagerliste, Etiketten, Bestellliste, Sicherheits-Merkblatt und alle Excel-, CSV- und
   Textdateien kamen bisher immer auf Deutsch, auch wenn die App in einer anderen Sprache läuft. Jetzt gehen ihre Texte durch dasselbe Wörterbuch wie
   die Oberfläche. Läuft die App auf Deutsch, ändert sich nichts.
   Was die Firma selbst eingibt (Namen, Nummern, Bemerkungen), trägt auf dem Weg ins PDF ein unsichtbares Zeichen (ROH) und bleibt stehen:
   «Frei» als Nachname ist kein freier Tag. */
var PDF_UI=null,ROH='\u2060',ROH_RX=/\u2060/g;
function inLg(){var l=null;try{l=uiL()}catch(e){}return l}
function roh(s){return s==null||s===''||!(PDF_UI||inLg())?s:ROH+String(s).replace(ROH_RX,'')}
/* Überschriften in Grossbuchstaben («SPESENABRECHNUNG») über das Wort in normaler Schreibung finden */
var IN_GR={};
function inGross(t,l){if(t.length<3||t!==t.toUpperCase()||!/[A-ZÄÖÜ]{3}/.test(t))return null;var M=IN_GR[l];
  if(!M){M=IN_GR[l]={};[UI_I18N[l],UI_I18N.en].forEach(function(D){if(D)Object.keys(D).forEach(function(k){if(k.length>90||k.indexOf('@')>=0)return;var u=k.toUpperCase(),a=M[u];if(!a||(/^[A-ZÄÖÜ]/.test(k)&&!/^[A-ZÄÖÜ]/.test(a)))M[u]=k})})}
  var RZ=/\d+(?:[.,:'’\u00a0]\d+)*/g,z=t.match(RZ)||[],q=M[t]||M[t.replace(RZ,'#')],r=null,i=0;
  if(q)r=uiText(q.replace(/#/g,function(){return z[i++]}),l);
  else if(t.indexOf(' · ')>0){var ch=false,ps=t.split(' · ').map(function(p){var x=inGross(p,l);if(x!=null){ch=true;return x}return p});return ch?ps.join(' · '):null}
  if(r==null)return null;try{return r.toLocaleUpperCase(l)}catch(e){return r.toUpperCase()}}
function inT(s,l){if(typeof s!=='string')return s;if(s.indexOf(ROH)>=0)return s.replace(ROH_RX,'');l=l||PDF_UI;if(!l)return s;
  var t=s.trim();if(!/[A-Za-zÄÖÜäöü]{2}/.test(t))return s;var r=null;try{r=uiText(t,l);if(r==null)r=inGross(t,l)}catch(e){}
  return r==null?s:s.replace(t,function(){return r})}
/* Zusammengesetzte Zeile: jedes Stück für sich übersetzen, Eingaben mit roh(…) */
function inZ(){var l=PDF_UI||inLg(),o='';for(var i=0;i<arguments.length;i++){var p=arguments[i]==null?'':String(arguments[i]);o+=l?inT(p,l):p}return l?ROH+o:o}
/* dasselbe für Dateien: ohne das unsichtbare Zeichen */
function inS(){return inZ.apply(null,arguments).replace(ROH_RX,'')}
/* Satz mit @ für die Werte, als Ganzes übersetzt */
function inV(de){var a=[].slice.call(arguments,1),l=PDF_UI||inLg(),r=l?uiLook(de,l):null,i=0;if(r==null||r.split('@').length!==de.split('@').length)r=de;
  return r.replace(/@/g,function(){var v=a[i++];return v==null?'':String(v).replace(ROH_RX,'')})}
function inTage(s){var l=PDF_UI||inLg();return l?ROH+String(s).split('–').map(function(d){return inT(d,l)}).join('–'):s}
/* Längere Wörter anderer Sprachen: Schrift kleiner, bis sie in die Spalte passen */
function inPass(f,s,g,w,min){if(!PDF_UI)return g;min=min||g*0.58;while(g>min&&f.widthOfTextAtSize(s,g)>w)g-=0.1;return g}
/* Spaltenkopf in einer schmalen Spalte: zu lange Wörter auf zwei Zeilen statt winzig */
function inZwei(p,f,t,x,y,g,w,col){function D(s,yy,z){p.drawText(s,{x:x,y:yy,size:z,font:f,color:col})}
  if(!PDF_UI||f.widthOfTextAtSize(t,g)<=w){D(t,y,g);return}
  var k=inPass(f,t,g,w,g*0.4);
  if(k<g*0.84&&t.indexOf(' ')>0){var W=t.split(' '),b=null;for(var i=1;i<W.length;i++){var a=W.slice(0,i).join(' '),c=W.slice(i).join(' '),m=Math.max(f.widthOfTextAtSize(a,1),f.widthOfTextAtSize(c,1));if(!b||m<b.m)b={a:a,c:c,m:m}}
    var z=Math.min(g*0.86,w/b.m);if(z>k*1.1){D(b.a,y+g*0.5,z);D(b.c,y-g*0.4,z);return}}
  D(t,y,k)}
var pdfWrapV229=pdfWrap;
pdfWrap=function(f,s){var L=pdfWrapV229.apply(this,arguments);AR_ZL=/^(ar|fa)$/.test(DOCLG||'')&&arIsRtlLine(s)?L:null;return L};
function inRtl(){return /^(ar|fa)$/.test(PDF_UI||'')}
var pdfCleanerV229=pdfCleaner;
pdfCleaner=function(){var c=pdfCleanerV229.apply(this,arguments);return function(s){if(typeof s==='string'&&(PDF_UI||s.indexOf(ROH)>=0))arguments[0]=inT(s);return c.apply(this,arguments)}};
(function(){var P=window.PDFLib&&PDFLib.PDFDocument&&PDFLib.PDFDocument.prototype,o=P&&P.setTitle;if(!o)return;
  P.setTitle=function(t){if(typeof t==='string')arguments[0]=(PDF_UI?inT(t):t).replace(ROH_RX,'');return o.apply(this,arguments)}})();
/* Während ein internes PDF entsteht, gilt die Sprache der App (auch für Schrift und Schreibrichtung) */
['buildZeitPdf','spesenPdf','bilPdfBytes','buildTelefonPdf','buildAuftragsinfosPdf','vgListePdf','vgEtikPdf','vgBestellPdf','buildSicherheitsPdf','grMusterBrief','grMusterBericht'].forEach(function(n){var f=window[n];if(typeof f!=='function')return;
  window[n]=async function(){var l=inLg();if(!l)return f.apply(this,arguments);var p=PDF_UI,d=DOCLG;PDF_UI=l;setDocLg(l);try{return await f.apply(this,arguments)}finally{PDF_UI=p;DOCLG=d}}});

/* Leeres Formular und Muster davon: ein Kundendokument, darum das Wörterbuch der Kundendokumente */
['saLeerPdf','grMusterForm'].forEach(function(n){var f=window[n];if(typeof f!=='function')return;window[n]=async function(){var l=inLg();if(!l)return f.apply(this,arguments);var d=DOCLG;setDocLg(l);try{return await f.apply(this,arguments)}finally{DOCLG=d}}});
/* «Frau Nora Vorlage»: nur die Anrede übersetzen */
function inAnr(s){var l=PDF_UI||inLg();if(!l||!s)return s;var r=null;try{r=uiAnrede(String(s),l)}catch(e){}return roh(r==null?s:r)}
/* Konto mit Nummer: «1000 Kasse» ist in der Buchhaltung das Bargeld, nicht die Ladenkasse */
function inKonto(nr,n){var l=PDF_UI||inLg();if(!l)return n;var r=null;try{r=uiText(nr+' '+n,l)}catch(e){}return roh(r&&r.indexOf(nr+' ')===0?r.slice(String(nr).length+1):inT(n,l))}
function inMuster(){var l=PDF_UI;return l?roh(inT('Muster:',l).replace(/\s*[:\uff1a]\s*$/,'')):'Muster'}
function inStand(s){return ({geplant:'Geplant',laufend:'Läuft',erledigt:'Erledigt',offen:'Offen'})[s||'offen']||s}

/* ---------- Excel ----------
   Übersetzt werden die Kopfzeile, der Name des Blatts und die Spalten, die feste Wörter enthalten (Status, Art …). Namen, Texte und Artikel bleiben, wie sie sind.
   Katalog und Ersatzteile: nur die Kopfzeile. Beim Wiedereinlesen erkennt die App sie in jeder Sprache (xlKopfDe). */
var XL_NUR_KOPF={'Produktkatalog':1,'Ersatzteile':1,'Einstellungen':1};
var XL_WORT={};['Art','Status','Anrede','Rechnung verschickt','Formular','Termin','Nächster Termin','Offene Servicegänge','Bestellung','Bestellstatus','Auftrag abgeschlossen mit diesem Servicegang','Preis noch offen','MWST','Einheit','Dokument','Eintrag','Hinweis','Offener Punkt','Kontobezeichnung','Position / Konto','Erstellt am','Restposten','Monat'].forEach(function(k){XL_WORT[k]=1});
/* «Gerät 1 · Gerät cb2N»: nur das Wort Gerät übersetzen, der Name bleibt */
function inGeraet(v){var l=PDF_UI||inLg();return l?String(v).replace(/( · |^)Gerät /g,function(m,a){return a+inT('Gerät',l)+' '}):v}
function xlGross(s){return s.replace(/^\p{Ll}/u,function(c){return c.toUpperCase()})}
function xlSprache(s,l){var R=s.rows||[],K=R[0]||[],nk=XL_NUR_KOPF[s.name],M={},kd=K.indexOf('Kunde');
  function u(v,kopf){var k=(kopf?'K':'')+v;if(!(k in M)){var x=inT(v,l);M[k]=kopf&&x!==v?xlGross(x):x}return M[k]}
  return Object.assign({},s,{name:u(String(s.name),true),rows:R.map(function(r,i){if(s.alles&&r.indexOf('Kunde')>=0){kd=r.indexOf('Kunde');return r.map(function(v){return typeof v==='string'?u(v,true):v})}
    return r.map(function(v,c){if(typeof v!=='string'||!v)return v;if(i>0&&c===kd)return inAnr(v.replace(ROH_RX,'')).replace(ROH_RX,'');
    if(v.indexOf(ROH)>=0)return v.replace(ROH_RX,'');if(i===0||s.alles)return u(nk&&v==='Typ'?'Art':v,true);if(nk)return K[c]==='Typ'||K[c]==='Einheit'?u(v):v;if(K[c]==='Details')return inGeraet(v);return XL_WORT[K[c]]?u(v):v})})})}
var xlsxBytesV229=xlsxBytes;
xlsxBytes=async function(sheets){var l=inLg();if(l)try{sheets=sheets.map(function(s){return xlSprache(s,l)})}catch(e){console.warn('Excel in der Sprache der App',e)}return xlsxBytesV229.call(this,sheets)};
/* Artikelliste zurück auf Deutsch, damit das Einlesen Spalten, Typ und Einheit erkennt: zuerst die Sprache der App, dann Englisch, dann alle */
var XL_LISTE=['Art.-Nr.','Kategorie','Bezeichnung','Preis','Preis CHF','Bezug CHF','Marge CHF','Plattform','ID intern','Hersteller','Modell','Typ','Einheit'],
  XL_EH=['Dienstleistung','Produkt','Std.','Pauschal','Stk.','km','m','h'];
function xlKopfSp(kopf){var H=(kopf||[]).map(function(x){return String(x==null?'':x).trim()});if(H.filter(function(h){return XL_LISTE.indexOf(h)>=0}).length>=2)return {k:kopf};
  var L=[inLg(),'en'].concat(Object.keys(UI_I18N)).filter(function(l,i,a){return l&&l!=='de'&&a.indexOf(l)===i}),best={k:kopf},bn=1;
  for(var i=0;i<L.length;i++){var m={};XL_LISTE.forEach(function(k){try{m[xlGross(inT(k==='Typ'?'Art':k,L[i])).toLowerCase()]=k}catch(e){}});var n=0,r=H.map(function(h){var d=m[h.toLowerCase()];if(d)n++;return d||h});if(n>bn){bn=n;best={k:r,l:L[i]};if(n>=Math.min(5,H.length-1))break}}
  return best}
function xlKopfDe(kopf){return xlKopfSp(kopf).k}
function xlListeDe(A){var x=xlKopfSp(A[0]),w={},S;if(!x.l)return A;XL_EH.forEach(function(k){w[inT(k,x.l).toLowerCase()]=k});S=[x.k.indexOf('Typ'),x.k.indexOf('Einheit')];
  return [x.k].concat(A.slice(1).map(function(r){r=r.slice();S.forEach(function(c){var d=c>=0&&r[c]!=null&&w[String(r[c]).trim().toLowerCase()];if(d)r[c]=d});return r}))}
(function(){var f=lstApply;lstApply=function(){var a=arguments[1];if(a&&a.length)arguments[1]=xlListeDe(a);return f.apply(this,arguments)}})();
/* Auftragsinfos: feste Wörter (Ja, Bluetooth, Garantie …) übersetzen, Namen und eigene Eingaben stehen lassen */
function inWert(k,v){if(!PDF_UI||v==null)return v;if(k==='Telefon')return roh(String(v).replace(/(^|, )(Handy|Festnetz) /g,function(m,a,w){return a+inT(w)+' '}));if(/^(Name|Adresse|E-Mail)$/.test(k))return roh(v);return roh(String(v).split(', ').map(function(x){var r=uiLook(x,PDF_UI);return r==null?x:r}).join(', '))}

/* ---------- Textdateien zu den Exporten ---------- */
function inLies(){return inLg()?'README':'LIESMICH'}
function inKopf(s){var l=inLg(),t=inS(s);try{return l?t.toLocaleUpperCase(l):t.toUpperCase()}catch(e){return t.toUpperCase()}}
function inBlock(t,L){return inKopf(t)+'\r\n'+L.filter(Boolean).map(function(x){return '- '+x}).join('\r\n')+'\r\n\r\n'}
function inZahlen(x){return inV('@ Kunden, @ Aufträge, @ PDF-Dokumente, @ Unterlagen, @ offene Rechnungen über CHF @.',x.kunden,x.auftraege,x.docs,x.anl,x.offen,chf(x.summe)).replace(/\bCHF\b/g,CUR())}
function inFehlt(F){return F&&F.length?inBlock('Nicht erstellt werden konnten:',F):''}
function inExportText(x){return inKopf('Totalexport')+' '+firmaKopf()+'\r\n'+inV('Erstellt am @. Alle offenen Posten gelten für diesen Zeitpunkt.',x.stamp)+'\r\n\r\n'+
  inBlock('Inhalt',[inV('Kunden: pro Kunde und Auftrag ein Ordner mit allen PDF-Dokumenten, Unterlagen (UN01 …) und E-Mails. Ersetzte Fassungen liegen im Ordner «Alt».'),
    inV('DATEN_@.xlsx: alle gespeicherten Daten als Tabellen.',x.tag),inV('REST_@.xlsx: offene und noch nicht verschickte Rechnungen, offene Aufträge, Bestellungen und Punkte.',x.tag),inV('Restposten: die offenen Rechnungen als PDF.')])+
  inBlock('Übersicht',[inZahlen(x)])+inFehlt(x.fails)+inS('Hinweis: Diese Datei ist nicht verschlüsselt und enthält Kundendaten.')+'\r\n\r\n'+fnLegendText()}
function inOrdnerText(x){var i=x.info,L=i.lesb,code=i.nf&&nfWomit().indexOf('code')>=0?'Wiederherstellungscode des Admins (20 Zeichen)':'Wiederherstellungsschlüssel des Inhabers (16 Ziffern)';
  return inKopf('Ordner-Backup')+' '+String(settings().firma||'DAVID’S APP').toUpperCase()+'\r\n'+inV('Erstellt am @, Gerät «@», App-Version @.',x.stamp,inGeraet(Dev.label()),APP_VERSION)+'\r\n\r\n'+
  inS('Eine vollständige Sicherung in Ordnern. Damit lässt sich alles wieder aufbauen, auch wenn alle Geräte weg sind.')+'\r\n\r\n'+
  inBlock('Inhalt',[
    '01_Wiederherstellung\\Backup_….json: '+(i.bak?(i.nf?inS('Alles in einer verschlüsselten Datei.'):inS('Alles in einer verschlüsselten Datei, aber ohne Notfall-Teil: Sie öffnet nur auf einem Gerät des Teams.')):inS('Nicht erstellt')),
    '01_Wiederherstellung\\APP_v….html: '+(i.app?inS('Die App selbst, in der Version dieses Backups.'):inS('Nicht enthalten, weil dieser Browser die App-Datei nicht herausgibt. Die zuletzt erhaltene App-Datei getrennt aufbewahren.')),
    x.lesbar?'02_Kunden_und_Auftraege: '+inS('Pro Kunde ein Ordner mit allen PDF-Dokumenten, dazu Excel-Tabellen. Lesbar, nicht verschlüsselt.'):'',
    i.bil?'03_Bilanz: '+inS('Bilanz, Journal und Kontenplan pro Geschäftsjahr. Lesbar, nicht verschlüsselt.'):'',
    '00_PRUEFSUMMEN: '+inS('Prüfsumme jeder Datei. In der App prüfen: Admin › Daten & Archiv › «Backup-Ordner prüfen» (Chrome, Edge).')])+
  inBlock('So kommt alles zurück',[
    inS('Mindestens ein Gerät des Teams ist noch da: dort Admin → Daten & Archiv → «Backup einpflegen» und die Datei Backup_….json wählen.'),
    i.nf?inS('Alle Geräte sind weg: Die App neu installieren (oder APP_v….html aus diesem Ordner öffnen), auf der Startseite «Aus Backup wiederherstellen» antippen und die Datei Backup_….json wählen. Danach wie gewohnt anmelden und für die Bilanz das Schlüsselwort eingeben.')+' '+inS('Nötig dafür:')+' '+inS(code)+'.':'',
    x.lesbar||i.bil?inS('Nur nachlesen: Die Ordner 02 und 03 enthalten die wichtigsten Daten als PDF und Excel. Sie lassen sich ohne die App öffnen.'):''])+
  inBlock('Wichtig',[x.lesbar||i.bil?inS('Die Ordner 02 und 03 sind NICHT verschlüsselt und enthalten Kundendaten. Den Ordner sicher aufbewahren (z. B. USB-Stick im Tresor).'):'',
    inS('Schlüssel, Codes und das Schlüsselwort der Bilanz getrennt vom Backup aufbewahren.'),inS('Mindestens einmal pro Woche ein Backup erstellen und eine Kopie an einem anderen Ort aufbewahren (nicht im selben Gebäude).')])+
  inBlock('Übersicht',[L?inZahlen({kunden:L.kunden,auftraege:L.auftraege,docs:L.nDocs,anl:L.nAnl,offen:L.nOffen,summe:L.sumOffen}):'',inS(x.dateien+' Dateien')+', '+ordGroesse(x.bytes)])+inFehlt(x.fails)+fnLegendText()}
function inArchivText(gj,c,m){return inKopf('Archiv Jahresabschluss')+' '+bilGjLabel(gj)+(firmaName()?' · '+firmaName():'')+'\r\n'+
  [[inS('Erstellt am'),fmtStamp(Date.now())],[inS('Zeitraum'),fmtDate(bilVon(gj))+' – '+fmtDate(bilBis(gj))],[inS('Stand'),c?inS('abgeschlossen am',' ',fmtStamp(c.at))+(c.by?' · '+c.by:''):inS('vorläufig, das Geschäftsjahr ist noch offen')]]
    .concat(c?[[inS('Prüfsumme der Zahlen (SHA-256)'),c.sha],[inS('Prüfsumme der Buchungen (SHA-256)'),c.buchSha],[inS('Anzahl Buchungen'),c.n]]:[],[[inS('Jahresergebnis'),CUR()+' '+bilFmt(m.res)],[inS('Bilanzsumme'),CUR()+' '+bilFmt(m.aktiva)]])
    .map(function(z){return z[0].replace(/\s*[:\uff1a]$/,'')+': '+z[1]}).join('\r\n')+'\r\n\r\n'+
  inBlock('Inhalt',TH_TEILE[0][1].slice(2).map(function(x){return hlfT(x,inLg()||'de')}))+
  inBlock('Aufbewahrung',[landCH()?inV('Gesetzlich mindestens 10 Jahre ab Ende des Geschäftsjahres (OR 958f), hier bis @.',fmtDate(bilAufbBis(gj,10))):inS('Die gesetzliche Frist des eigenen Landes beachten, oft 5 bis 10 Jahre.'),inV('In dieser App 20 Jahre, bis @. Bis dahin wird nichts gelöscht.',fmtDate(bilAufbBis(gj))),inS('Die eigenen Rechnungen gehören getrennt dazu (Totalexport).')])+
  inBlock('Hinweise',[inS('Dieses Archiv ist ein Hilfsmittel und nicht geprüft. Für den Jahresabschluss ist die Firma verantwortlich.'),inS('Hinweis: Diese Datei ist nicht verschlüsselt und enthält Kundendaten.').replace(/^[^:\uff1a]{2,20}[:\uff1a]\s*/,'').replace(/^\p{Ll}/u,function(c){return c.toUpperCase()})])+fnLegendText()}

