/* ⟪Baustein umstieg⟫ */
/* ===== 2.17: Umsteigen & Schnittstellen =====
   Ein Ort für den Wechsel von anderen Programmen: Kunden, Artikel, Termine, offene Rechnungen, Eröffnungsbilanz und Zahlungen
   aus Dateien übernehmen; Daten für Webshop, Kasse, Kalender und Adressbuch hinausgeben. Alles als Datei, ohne Cloud.
   Jede Übernahme zeigt zuerst eine Vorschau und lässt sich auf diesem Gerät rückgängig machen (Admin › Umsteigen › Letzte Übernahmen).
   Dazu: Hinweis, solange die Firmenangaben fehlen (Dokumente hätten sonst keinen korrekten Absender). */
KINDS.altop=1;   /* offene Rechnungen aus dem alten Programm: zählen nicht zu Umsatz und MWST, werden beim Zahlungsabgleich berücksichtigt */
var UM={d:null,msg:null,firmaOk:false,eroeff:null,alleOp:false};
var UM_UNDO_K='davidsapp.umUndo',UM_HEUTE_K='davidsapp.umHeuteWeg';
I.umstieg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5.5" width="7" height="13" rx="1.5"/><rect x="14.5" y="5.5" width="7" height="13" rx="1.5"/><path d="M8 12h8"/><path d="M13.5 9.5 16 12l-2.5 2.5"/></svg>';
(function(){try{var s=document.createElement('style');s.textContent=
  '.admtile.umtile{grid-column:1/-1;flex-direction:row;align-items:center;gap:14px;min-height:0;border:1.5px solid var(--accent);background:var(--accent-soft)}'+
  '.admtile.umtile .att b{font-size:16.5px}.admtile.umtile .ats{display:block;margin-top:3px}.admtile.umtile .umtmini{margin-left:auto;width:190px;flex:none;color:var(--accent)}'+
  '@media (max-width:620px){.admtile.umtile .umtmini{display:none}}'+
  '.umwrap{max-width:880px}.umwrap>.card{margin:0 0 16px}'+
  '.umflow{display:block;width:100%;max-width:640px;height:auto;margin:6px 0 12px;color:var(--accent)}'+
  '.umflow text{font-size:13px;font-family:inherit;fill:var(--ink)}.umflow .umk{font-weight:700}'+
  '.umdrop{border:1.5px dashed var(--line-strong);border-radius:14px;padding:16px;text-align:center;margin:8px 0 4px}'+
  '.umdrop.over{border-color:var(--accent);background:var(--accent-soft)}.umdrop p{margin:0 0 10px}.umdrop .hint{margin:10px 0 0}'+
  '.umgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;margin:6px 0 2px}'+
  '.umitem{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--surface);display:flex;flex-direction:column;gap:4px}'+
  '.umitem b{display:flex;align-items:center;gap:8px}.umitem b svg{width:20px;height:20px;color:var(--accent);flex:none}'+
  '.umitem small{color:var(--muted);font-size:12.5px;line-height:1.4}.umitem .linkbtn{align-self:flex-start;margin-top:auto}'+
  '.umtab{width:100%;border-collapse:collapse;font-size:13px}.umtab th,.umtab td{padding:5px 6px;border-bottom:1px solid var(--line);text-align:start;vertical-align:top}'+
  '.umtab th{font-weight:600;color:var(--ink-2)}.umtab td.num,.umtab th.num{text-align:right;white-space:nowrap}.umtab tr.weg td{color:var(--muted)}'+
  '.umtab .pill{white-space:nowrap}@media(max-width:640px){.umtab .umopt{display:none}.umtab{font-size:12.5px}.umtab th,.umtab td{padding:5px 4px}.umtab .pill{font-size:11.5px;padding:2px 7px}.umtab td.umnr{white-space:nowrap}}.umsum{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.umsum span{padding:4px 10px;border-radius:999px;background:var(--surface-2);font-size:13px}'+
  '.umsum span.ok{background:var(--ok-soft);color:var(--ok)}.umsum span.warn{background:var(--warn-soft);color:var(--warn)}'+
  '.ummap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:6px 12px;align-items:center;font-size:13px;margin:8px 0}'+
  '.ummap .umcol b{display:block}.ummap .umcol small{color:var(--muted)}.ummap select{width:100%}'+
  '.umexp{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}.umexp .btn{justify-content:flex-start;text-align:start;white-space:normal;min-height:48px}'+
  '.umexp .btn small{display:block;font-weight:400;color:var(--muted);font-size:12px}'+
  '.umfirma{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:0 0 16px}.umfirma span{flex:1 1 260px}'+
  '.umheute .actions{margin-top:6px}';
  document.head.appendChild(s)}catch(e){}})();

/* ---------- Hilfen ---------- */
function umZ(v){return String(v==null?'':v).replace(/\u00a0/g,' ').trim()}
function umKey(h){return String(h||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[éèê]/g,'e').replace(/[àâ]/g,'a').replace(/[^a-z0-9]/g,'')}
function umNum(v){var s=umZ(v);if(!s)return null;s=s.replace(/^(chf|eur|usd|fr\.?|sfr\.?|€|\$)\s*/i,'').replace(/\s*(chf|eur|usd|fr\.?|€|\$)$/i,'');var n=num(s);return isFinite(n)?n:null}
function umXlsDatum(n){var d=new Date(Date.UTC(1899,11,30)+Math.round(n)*86400000);return d.getUTCFullYear()+'-'+pad2(d.getUTCMonth()+1)+'-'+pad2(d.getUTCDate())}
function umIso(v,us){var s=umZ(v);if(!s)return '';if(/^\d{5}(\.\d+)?$/.test(s)&&+s>20000&&+s<80000)return umXlsDatum(+s);
  if(us){var m=/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s);if(m){var y=+m[3];if(y<100)y+=2000;return y+'-'+pad2(+m[1])+'-'+pad2(+m[2])}}
  return sbIso(s)}
function umZeit(v){var s=umZ(v);if(!s)return '';if(/^0?\.\d+$/.test(s)){var mi=Math.round(+s*1440);return pad2(Math.floor(mi/60)%24)+':'+pad2(mi%60)}
  var m=/(\d{1,2})[:.h](\d{2})(?:[:.]\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?/i.exec(s);if(!m)return '';var h=+m[1],mm=+m[2];
  if(m[3]){var pm=/^p/i.test(m[3]);if(pm&&h<12)h+=12;if(!pm&&h===12)h=0}return h<24&&mm<60?pad2(h)+':'+pad2(mm):''}
function umCsvZelle(v,sep){v=String(v==null?'':v);return (v.indexOf(sep)>=0||/["\r\n]/.test(v))?'"'+v.replace(/"/g,'""')+'"':v}
function umCsv(rows,sep,bom){return (bom?'\ufeff':'')+rows.map(function(r){return r.map(function(c){return umCsvZelle(c,sep)}).join(sep)}).join('\r\n')+'\r\n'}
function umDe(){try{return (typeof uiLang==='function'?uiLang():'de')==='de'}catch(e){return true}}
function umHeute(){return todayISO()}
function umPlus(iso,tage){var d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+tage);return isoOf(d.getTime())}
function umMsg(t,err){UM.msg=err?{err:t}:{ok:t};stay()}
function umAdminSeite(sub,dir){navTo('admin',{admSub:sub||null,admDir:dir||null})}

/* ---------- Spalten erkennen ---------- */
var UM_FELDER={
  kunden:[['kundenNr','Kunden-Nr.',/^(kundennr|kundennummer|kdnr|kundenid|kontaktnr|kontaktnummer|adressnr|adressnummer|debitornr|debitorennr|debitorennummer|customerid|customerno|customernumber|clientid|clientno|contactid|nclient)$/,/^(nr|nummer|id|numero|no)$/],
    ['anrede','Anrede',/^(anrede|salutation|title|titel|civilite|briefanrede|anredeform)$/],
    ['_name1','Name 1 (Firma oder Nachname)',/^(name1)$/],['_name2','Name 2 (Vorname)',/^(name2)$/],
    ['vorname','Vorname',/^(vorname|vornamen|firstname|givenname|prenom|nome|defaultaddressfirstname)$/],
    ['nachname','Nachname',/^(nachname|lastname|familyname|surname|nom|cognome|familienname|defaultaddresslastname)$/],
    ['_name','Name (Vor- und Nachname zusammen)',/^(name|vollername|fullname|displayname|anzeigename|kontaktname|contactname|kundenname|customername)$/,/^(kontakt|kunde)$/],
    ['firma','Firma',/^(firma|firmenname|firmaname|company|companyname|organisation|organization|organizationname|organization1name|organisationname|unternehmen|defaultaddresscompany|societe|ditta|azienda)$/],
    ['strasse','Strasse und Nr.',/^(strasse|str|street|adresse|address|address1|adresse1|strasseundnr|strassenr|strassenummer|businessstreet|homestreet|strassegeschaeftlich|strasseprivat|defaultaddressaddress1|address1street|rue|via|indirizzo|street1|addressline1|anschrift)$/],
    ['_hausnr','Hausnummer',/^(hausnummer|hausnr|housenumber|hnr)$/],
    ['plz','PLZ',/^(plz|postleitzahl|zip|zipcode|postalcode|postcode|npa|cap|businesspostalcode|homepostalcode|postleitzahlgeschaeftlich|postleitzahlprivat|defaultaddresszip|address1postalcode|codepostal)$/],
    ['ort','Ort',/^(ort|stadt|city|town|lieu|localite|localita|businesscity|homecity|ortgeschaeftlich|ortprivat|defaultaddresscity|address1city|gemeinde|wohnort|citta)$/],
    ['_plzort','PLZ und Ort zusammen',/^(plzort|plzundort|ortplz)$/],['_land','Land',/^(land|country|pays|paese|pais|countryregion|landregion|businesscountry|homecountry|businesscountryregion|countrycode|laendercode|landeskennzeichen|defaultaddresscountrycode|address1country)$/],
    ['mobil','Handy',/^(mobil|mobile|handy|natel|mobiltelefon|mobilephone|cell|cellphone|mobilnummer|telmobil|telefonmobil|mobilenumber|cellulare|portable|telephoneportable)$/],
    ['festnetz','Festnetz',/^(tel|telefon|phone|telephone|telefonnummer|phonenumber|festnetz|businessphone|homephone|telefongeschaeftlich|telefonprivat|primaryphone|defaultaddressphone|phone1value|telefono|telefon1)$/],
    ['email','E-Mail',/^(email|mail|emailadresse|emailaddress|email1value|courriel|emailadresse1|eposta)$/],
    ['sprache','Sprache',/^(sprache|language|langue|lingua|korrespondenzsprache|sprachcode)$/],
    ['_kontaktart','Kontaktart (Firma oder Person)',/^(kontaktart|kontakttyp|contacttype)$/,/^(typ|type|art)$/],
    ['_notiz','Notiz / Bemerkung',/^(notiz|notizen|bemerkung|bemerkungen|notes|note|kommentar|comment|comments|remarks|anmerkung|anmerkungen)$/]],
  artikel:[['artnr','Art.-Nr.',/^(artnr|artikelnr|artikelnummer|sku|variantsku|artikelno|itemno|itemnumber|productcode|produktcode)$/,/^(code|ref|referenz|reference|nummer|nr|art|ean|barcode|barcodes)$/],
    ['name','Bezeichnung',/^(bezeichnung|name|title|titel|produkt|produktname|artikel|artikelname|artikelbezeichnung|itemname|item|productname|product|kurzbezeichnung|designation|descrizione|libelle)$/],
    ['_variante','Variante',/^(option1value|variante|variant|variantname|variation|variations)$/],
    ['kat','Kategorie',/^(kategorie|kategorien|category|categories|productcategory|warengruppe|artikelgruppe|gruppe|produktgruppe|kollektion|collection|rubrik)$/,/^(type|typ|producttype)$/],
    ['preis','Preis (Verkauf)',/^(preis|price|variantprice|regularprice|regulaererpreis|verkaufspreis|vkpreis|vk|preischf|preisinkl|preisinklmwst|bruttopreis|listenpreis|einzelpreis|unitprice|salesprice|prezzo|prix)$/],
    ['ek','Einkaufspreis',/^(einkaufspreis|ekpreis|ek|bezugspreis|costperitem|cost|costprice|einstandspreis|purchaseprice|einkauf)$/],
    ['_handle','Shop-Kennung (Handle)',/^(handle|urlhandle)$/],
    ['_bestand','Lagerbestand (wird nicht übernommen)',/^(bestand|lager|lagerbestand|stock|qty|quantity|variantinventoryqty|inventoryquantity|inventory|menge)$/]],
  termine:[['datum','Datum',/^(datum|date|startdate|beginntam|start|startdatum|anfangsdatum|beginn|tag|day|von)$/],
    ['zeit','Zeit',/^(zeit|uhrzeit|time|starttime|beginntum|startzeit|anfangszeit|vonzeit)$/],
    ['text','Betreff',/^(betreff|subject|titel|title|text|termin|anlass|summary|event|name|bezeichnung)$/],
    ['ort','Ort',/^(ort|location|standort|adresse|place|lieu|luogo)$/],
    ['_ganztag','Ganztägig',/^(ganztaegigesereignis|ganztaegig|alldayevent|allday|ganztag)$/],
    ['_notiz','Beschreibung',/^(beschreibung|description|notiz|notizen|notes|bemerkung|details)$/]],
  offen:[['nr','Rechnungs-Nr.',/^(rechnungsnr|rechnungsnummer|rgnr|renr|belegnr|belegnummer|invoice|invoiceno|invoicenumber|invoicenr|faktura|fakturanr|fakturanummer|dokumentnr)$/,/^(nr|nummer|beleg|rechnung|dokument|no)$/],
    ['kunde','Kunde (Name)',/^(kunde|kundenname|debitor|debitorname|customer|customername|client|empfaenger|rechnungsempfaenger)$/,/^(name|kontakt|kontaktname|firma)$/],
    ['kundenNr','Kunden-Nr.',/^(kundennr|kundennummer|debitornr|debitorennr|debitorennummer|kontaktnr|customerid|customerno|kdnr)$/],
    ['datum','Rechnungsdatum',/^(datum|rechnungsdatum|belegdatum|date|invoicedate|ausgestellt|ausstellungsdatum|dokumentdatum)$/],
    ['faellig','Fällig am',/^(faellig|faelligam|faelligkeit|faelligkeitsdatum|zahlbarbis|due|duedate|zahlungsfrist|verfall|verfallsdatum)$/],
    ['offen','Offener Betrag',/^(offen|offenerbetrag|restbetrag|ausstehend|saldo|amountdue|balance|outstanding|open|offenchf|restschuld|betragoffen|offenerposten)$/],
    ['betrag','Rechnungsbetrag',/^(betrag|total|totalchf|summe|rechnungsbetrag|bruttobetrag|amount|gesamtbetrag|totalbetrag|brutto|chf|totalinkl|betraginkl)$/],
    ['ref','Zahlungsreferenz (QR)',/^(referenz|referenznummer|qrreferenz|qrref|esrreferenz|esr|zahlungsreferenz|reference|creditorreference|rfreferenz)$/],
    ['_status','Status',/^(status|zustand|state)$/]],
  eroeff:[['konto','Konto',/^(konto|kontonr|kontonummer|kto|ktonr|account|accountno|accountnumber|kontoid|sachkonto)$/,/^(nr|nummer)$/],
    ['_kname','Bezeichnung (nur zur Kontrolle)',/^(bezeichnung|kontobezeichnung|kontoname|name|text|accountname|description|konto2)$/],
    ['betrag','Betrag / Saldo',/^(betrag|saldo|eroeffnung|eroeffnungssaldo|eroeffnungsbilanz|anfangssaldo|endsaldo|balance|amount|wert|chf|saldochf|vortrag|schlusssaldo)$/],
    ['soll','Soll',/^(soll|debit|sollsaldo)$/],['haben','Haben',/^(haben|credit|habensaldo)$/]]};
var UM_ARTNAME={kunden:'Kunden und Kontakte',artikel:'Artikel und Preise',termine:'Termine',offen:'Offene Rechnungen',eroeff:'Eröffnungsbilanz',zahlungen:'Zahlungen und Kassenumsätze'};
function umAutoMap(art,H){var F=UM_FELDER[art]||[],map=H.map(function(){return ''}),keys=H.map(umKey),used={};
  /* 1. sichere Treffer in der Reihenfolge der Felder; mehrere Spalten pro Feld nur bei Adressfeldern (geschäftlich/privat);
     2. schwache Treffer (Nr., Typ, Name …) nur für Felder, die noch fehlen */
  var multi=['strasse','plz','ort','festnetz','mobil','_notiz','email'];
  [2,3].forEach(function(j){F.forEach(function(f){if(!f[j])return;if(j===3&&used[f[0]])return;keys.forEach(function(k,i){if(map[i]||!k)return;if(f[j].test(k)){if(used[f[0]]&&multi.indexOf(f[0])<0)return;map[i]=f[0];used[f[0]]=1}})})});
  /* «Name» neben Vorname/Nachname ist der Nachname */
  if(art==='kunden'){var iN=map.indexOf('_name');if(iN>=0&&map.indexOf('vorname')>=0&&map.indexOf('nachname')<0)map[iN]='nachname'}
  return map}
function umKopfIndex(aoa){var best=0,bi=0,alle=[];Object.keys(UM_FELDER).forEach(function(a){UM_FELDER[a].forEach(function(f){alle.push(f[2]);if(f[3])alle.push(f[3])})});
  for(var i=0;i<Math.min(15,aoa.length);i++){var r=aoa[i]||[],n=0,voll=r.filter(function(x){return umZ(x)}).length;if(voll<2)continue;
    r.forEach(function(c){var k=umKey(c);if(k&&alle.some(function(re){return re.test(k)}))n++});if(n>best){best=n;bi=i}}
  return bi}
function umHat(map,f){return map.indexOf(f)>=0}
function umErkennen(H,R){var K=H.map(umKey),sc={},M={};
  Object.keys(UM_FELDER).forEach(function(a){M[a]=umAutoMap(a,H)});
  var mk=M.kunden,ma=M.artikel,mt=M.termine,mo=M.offen,me=M.eroeff;
  var preis=umHat(ma,'preis');
  sc.kunden=(umHat(mk,'vorname')||umHat(mk,'nachname')||umHat(mk,'_name1')?3:0)+(umHat(mk,'firma')?1:0)+(umHat(mk,'_name')?1:0)+(umHat(mk,'email')?2:0)+(umHat(mk,'mobil')||umHat(mk,'festnetz')?1:0)+(umHat(mk,'strasse')||umHat(mk,'plz')||umHat(mk,'ort')?1:0)-(preis?3:0)-(umHat(mo,'offen')?3:0);
  sc.artikel=preis&&(umHat(ma,'name')||umHat(ma,'artnr'))?3+(umHat(ma,'name')?2:0)+(umHat(ma,'artnr')?2:0)+(umHat(ma,'kat')?1:0)+(umHat(ma,'_handle')?2:0)-(umHat(mo,'offen')?3:0):0;
  sc.offen=umHat(mo,'nr')&&(umHat(mo,'offen')||umHat(mo,'betrag'))&&(umHat(mo,'kunde')||umHat(mo,'kundenNr'))?4+(umHat(mo,'offen')?3:0)+(umHat(mo,'faellig')?1:0)+(umHat(mo,'datum')?1:0):0;
  var ik=me.indexOf('konto'),zahl=0,bek=0,Km={};try{Km=bilKMap()}catch(e){}
  if(ik>=0)R.slice(0,60).forEach(function(r){var v=umZ(r[ik]).split(/\s+/)[0];if(/^\d{3,6}$/.test(v)){zahl++;if(Km[v])bek++}});
  var nr=Math.min(60,R.length)||1;
  sc.eroeff=ik>=0&&(umHat(me,'betrag')||umHat(me,'soll')||umHat(me,'haben'))&&zahl/nr>=0.7&&!umHat(mt,'datum')?4+(bek/nr>=0.5?3:0)+(umHat(me,'_kname')?1:0):0;
  sc.termine=umHat(mt,'datum')&&umHat(mt,'text')&&!preis&&!umHat(mo,'betrag')?3+(umHat(mt,'zeit')?2:0)+(umHat(mt,'ort')?1:0)+(umHat(mt,'_ganztag')?2:0):0;
  var dt=-1,am=-1;H.forEach(function(h,i){if(dt<0&&SB_COL.dt.test(h)&&!SB_COL.ccy.test(h))dt=i;else if(am<0&&SB_COL.amt.test(h)&&!SB_COL.noamt.test(h))am=i});
  sc.zahlungen=dt>=0&&am>=0&&!sc.offen&&!sc.artikel&&!umHat(mk,'email')?4:0;
  var arten=Object.keys(sc).sort(function(a,b){return sc[b]-sc[a]}),a0=arten[0],a1=arten[1];
  var q='';var hk=K.join('|');
  if(/businessstreet|emailaddress\b|emailadresse|strassegeschaeftlich/.test(hk))q='Outlook';
  else if(/email1value|givenname|groupmembership|labels/.test(hk))q='Google Kontakte';
  else if(/acceptsemailmarketing|defaultaddress/.test(hk))q='Shopify';
  else if(/variantprice|urlhandle|\bhandle\b/.test(hk)||(/\|handle\|/.test('|'+hk+'|')))q='Shopify';
  else if(/regularprice|regulaererpreis|isfeatured|sichtbarkeitimkatalog/.test(hk))q='WooCommerce';
  else if(/(^|\|)name1(\||$)/.test(hk)&&/(^|\|)name2(\||$)/.test(hk))q='bexio';
  else if(/beginntam|startdate/.test(hk))q='Outlook-Kalender';
  return {art:sc[a0]>=3?a0:'',unsicher:!(sc[a0]>=3)||(sc[a1]>=3&&sc[a0]-sc[a1]<2),quelle:q,M:M}}

/* ---------- Datei einlesen ---------- */
async function umDatei(f){
  UM.msg=null;if(!isAdmin()){toast('Nur für den Admin');return}if(!f)return;
  if(f.size>60*1048576){umMsg('Die Datei ist zu gross (über 60 MB).',true);return}
  var nm=String(f.name||'Datei'),ext=((/\.([a-z0-9]+)$/i.exec(nm)||[])[1]||'').toLowerCase();
  try{
    if(ext==='xls'){umMsg('Ältere Excel-Dateien (.xls) bitte in Excel als .xlsx oder .csv speichern und diese Datei wählen.',true);return}
    if(ext==='json'){umMsg('Backups (.json) spielt man unter Admin › Daten & Archiv ein.',true);return}
    if(ext==='xlsx'||ext==='xlsm'){var aoa=await xlsxReadFirstSheet(await f.arrayBuffer());
      if(!aoa||!aoa.length){umMsg('Diese Excel-Datei liess sich nicht lesen. Bitte in Excel als CSV speichern und die CSV-Datei wählen.',true);return}
      return umTabelle(aoa,nm,true)}
    var u8=new Uint8Array(await f.arrayBuffer());
    if(u8[0]===0x50&&u8[1]===0x4b){var zf=await sbZipEntries(u8);
      if(zf.some(function(x){return x.name==='xl/workbook.xml'})){var aoa2=await xlsxReadFirstSheet(u8.buffer.slice(u8.byteOffset,u8.byteOffset+u8.byteLength));if(aoa2&&aoa2.length)return umTabelle(aoa2,nm,true)}
      return umZahlDatei(f)}
    var txt=sbDecode(u8),kopf=txt.replace(/^\s+/,'').slice(0,40).toUpperCase();
    if(ext==='vcf'||kopf.indexOf('BEGIN:VCARD')===0)return umVcard(txt,nm);
    if(ext==='ics'||kopf.indexOf('BEGIN:VCALENDAR')===0)return umIcs(txt,nm);
    if(kopf[0]==='<')return umZahlDatei(f);
    var c=sbCsv(txt);if(!c.rows||c.rows.length<2){umMsg('In der Datei wurden keine Zeilen gefunden.',true);return}
    return umTabelle(c.rows,nm,false)}
  catch(e){console.error(e);umMsg((e&&e.message)||'Die Datei liess sich nicht lesen.',true)}}
/* Bankdateien, Kassenexporte und E-Rechnungen: über die bestehende Schnittstelle (Zahlungsabgleich) */
async function umZahlDatei(f){ZAHL=null;try{SB.msg=null;SB.ubl=null}catch(e){}
  await sbDatei(f);
  if(SB&&SB.ubl){umAdminSeite('rechnungswesen','rw');toast('E-Rechnung eingelesen: unter Rechnungen & Zahlungen › Schnittstellen');return}
  if(ZAHL&&ZAHL.res){UM.msg=null;stay();setTimeout(function(){var el=document.getElementById('umZahl');if(el)try{el.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}},80);return}
  if(SB&&SB.msg&&SB.msg.err){var t=SB.msg.err;SB.msg=null;umMsg(t,true)}}
function umTabelle(aoa,nm,xlsx){
  var hi=umKopfIndex(aoa),H=(aoa[hi]||[]).map(function(h){return umZ(h).replace(/\s+/g,' ')}),R=aoa.slice(hi+1).filter(function(r){return r&&r.some(function(x){return umZ(x)})});
  if(!R.length){umMsg('In der Datei wurden keine Zeilen gefunden.',true);return}
  var k=umErkennen(H,R);
  if(k.art==='zahlungen'&&!k.unsicher){umAlsZahlungen(H,R,nm);return}
  UM.d={art:k.art||'',quelle:k.quelle,datei:nm,H:H,R:R,map:k.art?k.M[k.art]:[],M:k.M,opt:{},us:/startdate|starttime/.test(H.map(umKey).join('|'))};
  if(!k.art||k.unsicher){umArtWahl(k.art);return}
  umVorschau()}
function umAlsZahlungen(H,R,nm){var csv=umCsv([H].concat(R),';',false);ZAHL=null;try{SB.msg=null}catch(e){}
  sbText(csv,nm);if(ZAHL&&ZAHL.res){UM.msg=null;stay();return}if(SB&&SB.msg&&SB.msg.err){var t=SB.msg.err;SB.msg=null;umMsg(t,true)}}
function umArtWahl(vor){var d=UM.d;if(!d)return;
  openDialog('<h2>Was steht in der Datei?</h2><p class="hint"><span class="notr">«'+esc(d.datei)+'»</span> · <span>'+(d.R.length===1?'1 Zeile':d.R.length+' Zeilen')+'</span><br><span>Bitte wählen, was übernommen werden soll.</span></p>'+
    '<div class="menu">'+['kunden','artikel','termine','offen','eroeff','zahlungen'].map(function(a){return '<button data-act="um-art-ok" data-v="'+a+'"'+(a===vor?' class="sel"':'')+'>'+I[{kunden:'users',artikel:'box',termine:'cal',offen:'invoice',eroeff:'grid',zahlungen:'sync'}[a]]+'<div>'+esc(UM_ARTNAME[a])+'<span>'+esc(umArtHinweis(a))+'</span></div></button>'}).join('')+'</div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button></div>',{center:true})}
function umArtHinweis(a){return {kunden:'Name, Adresse, Telefon, E-Mail',artikel:'Art.-Nr., Bezeichnung, Preis',termine:'Datum, Zeit, Betreff',offen:'Rechnungs-Nr., Kunde, offener Betrag',eroeff:'Konto und Saldo',zahlungen:'Datum und Betrag (Bank, Kasse, Zahlungsdienst)'}[a]||''}

/* ---------- vCard und Kalender ---------- */
function umVcard(txt,nm){var L=vcardParse(txt);if(!L.length){umMsg('In der Datei wurden keine Kontakte gefunden.',true);return}
  UM.d={art:'kunden',fix:true,datei:nm,quelle:'vCard',roh:L,opt:{}};umVorschau()}
function umIcsTxt(v){return String(v||'').replace(/\\n/gi,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\').trim()}
function umIcsDt(v){v=umZ(v);var m=/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(v);if(!m)return null;
  if(!m[4])return {datum:m[1]+'-'+m[2]+'-'+m[3],zeit:'',ganz:true};
  if(m[7]){var d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)));return {datum:isoOf(d.getTime()),zeit:pad2(d.getHours())+':'+pad2(d.getMinutes()),ganz:false}}
  return {datum:m[1]+'-'+m[2]+'-'+m[3],zeit:m[4]+':'+m[5],ganz:false}}
function umIcsParse(txt){var lines=String(txt).replace(/\r\n[ \t]/g,'').replace(/\n[ \t]/g,'').split(/\r?\n/),ev=null,al=0,out=[];
  lines.forEach(function(l){var u=l.toUpperCase();
    if(u.indexOf('BEGIN:VEVENT')===0){ev={ex:[]};return}if(u.indexOf('END:VEVENT')===0){if(ev&&ev.start)out.push(ev);ev=null;return}
    if(!ev)return;if(u.indexOf('BEGIN:VALARM')===0){al=1;return}if(u.indexOf('END:VALARM')===0){al=0;return}if(al)return;
    var m=/^([A-Za-z0-9-]+)((?:;[^:]*)?):(.*)$/.exec(l);if(!m)return;var k=m[1].toUpperCase(),v=m[3];
    if(k==='SUMMARY')ev.text=umIcsTxt(v);else if(k==='LOCATION')ev.ort=umIcsTxt(v);else if(k==='DESCRIPTION')ev.notiz=umIcsTxt(v);
    else if(k==='DTSTART')ev.start=umIcsDt(v);else if(k==='RRULE')ev.rrule=v;else if(k==='STATUS')ev.status=v.toUpperCase();
    else if(k==='UID')ev.uid=v;else if(k==='RECURRENCE-ID')ev.recid=umIcsDt(v);
    else if(k==='EXDATE')v.split(',').forEach(function(x){var t=umIcsDt(x);if(t)ev.ex.push(t.datum)})});
  return out}
/* Wiederholungen (RRULE) für die Zeit bis bis ausrollen: täglich, wöchentlich (auch an mehreren Tagen), monatlich, jährlich */
function umRrule(ev,bis){var r={};String(ev.rrule||'').split(';').forEach(function(p){var kv=p.split('=');if(kv[0])r[kv[0].toUpperCase()]=kv[1]||''});
  var f=r.FREQ,iv=Math.max(1,parseInt(r.INTERVAL,10)||1),cnt=r.COUNT?parseInt(r.COUNT,10):0,until=r.UNTIL?((umIcsDt(r.UNTIL)||{}).datum||''):'';
  var st=new Date(ev.start.datum+'T12:00:00'),out=[],n=0,guard=0,ex=ev.ex||[],WD={SU:0,MO:1,TU:2,WE:3,TH:4,FR:5,SA:6};
  var bd=String(r.BYDAY||'').split(',').filter(Boolean);
  function push(d){var iso=isoOf(d.getTime());if(iso<ev.start.datum)return true;if((until&&iso>until)||iso>bis)return false;n++;if(cnt&&n>cnt)return false;if(ex.indexOf(iso)<0)out.push(iso);return true}
  if(f==='DAILY'){for(var d=new Date(st);guard++<3000;d.setDate(d.getDate()+iv)){if(!push(d))break}}
  else if(f==='WEEKLY'){var tage=bd.length?bd.map(function(x){return WD[x.slice(-2)]}).filter(function(x){return x!=null}).sort():[st.getDay()];
    var wk=new Date(st);wk.setDate(wk.getDate()-wk.getDay());
    for(;guard++<800;wk.setDate(wk.getDate()+7*iv)){var stop=false;for(var j=0;j<tage.length&&!stop;j++){var x=new Date(wk);x.setDate(wk.getDate()+tage[j]);if(!push(x))stop=true}if(stop)break}}
  else if(f==='MONTHLY'){var nth=null;if(bd.length===1){var mm=/^([+-]?\d)?([A-Z]{2})$/.exec(bd[0]);if(mm&&mm[1])nth={n:+mm[1],wd:WD[mm[2]]}}
    for(var i=0;guard++<500;i+=iv){var x2;
      if(nth){var y=st.getFullYear(),mo=st.getMonth()+i,first=new Date(y,mo,1,12);
        if(nth.n>0){x2=new Date(y,mo,1+((nth.wd-first.getDay()+7)%7)+(nth.n-1)*7,12)}else{var last=new Date(y,mo+1,0,12);x2=new Date(y,mo+1,0-((last.getDay()-nth.wd+7)%7)+(nth.n+1)*7,12)}
        if(x2.getMonth()!==((mo%12)+12)%12)continue}
      else{x2=new Date(st.getFullYear(),st.getMonth()+i,st.getDate(),12);if(x2.getDate()!==st.getDate())continue}
      if(!push(x2))break}}
  else if(f==='YEARLY'){for(var k=0;guard++<80;k+=iv){var y2=new Date(st.getFullYear()+k,st.getMonth(),st.getDate(),12);if(y2.getDate()!==st.getDate())continue;if(!push(y2))break}}
  else out.push(ev.start.datum);
  return out}
function umIcs(txt,nm){var E=umIcsParse(txt);if(!E.length){umMsg('In der Datei wurden keine Termine gefunden.',true);return}
  UM.d={art:'termine',fix:true,datei:nm,quelle:'Kalender (.ics)',ev:E,opt:{alt:false}};umVorschau()}

/* ---------- Zeilen in Datensätze verwandeln ---------- */
function umWert(r,map,f){for(var i=0;i<map.length;i++)if(map[i]===f){var v=umZ(r[i]);if(v)return v}return ''}
function umWerte(r,map,f){var o=[];for(var i=0;i<map.length;i++)if(map[i]===f){var v=umZ(r[i]);if(v)o.push(v)}return o}
function umAnrede(v){v=umZ(v).toLowerCase().replace(/\.$/,'');if(!v)return '';
  if(/^(herr|hr|mr|m|monsieur|signor|sig|sr|senor|meneer|dhr|bay|mnr|mnu|ntate)$/.test(v))return 'Herr';
  if(/^(frau|fr|mrs|ms|miss|mme|madame|signora|sig\.ra|sra|senora|mevrouw|mevr|bayan|mev|nkk|nkosk|nkosikazi|mme)$/.test(v))return 'Frau';
  if(/^(firma|company|societe|ditta|empresa)$/.test(v))return 'Firma';if(/^(familie|family|famille|famiglia|fam)$/.test(v))return 'Familie';return ''}
function umSprache(v){v=umZ(v).toLowerCase();if(!v)return '';var m=/^(de|en|fr|it|es|nl|fi|hr|tr|ru|ar|hi|ha|yo|ig|pl|tl|zh|fa|sv|nb|no|nn|is|cs|sk|sl|mk|ja|th|af|zu|st|xh)\b/.exec(v);if(m)return /^n[on]$/.test(m[1])?'nb':m[1];if(/^íslensk/.test(v))return 'is';if(/^(češ|česk|tschech|czech)/.test(v))return 'cs';if(/^(slovenčin|slovensk[ýáé]|slowak|slovak)/.test(v))return 'sk';if(/^(slovenšč|slovensk[iao]|slowen|slovenian)/.test(v))return 'sl';if(/^(македон|mazedon|macedon|makedon)/.test(v))return 'mk';if(/^日本/.test(v))return 'ja';if(/^(ไทย|ภาษาไทย)/.test(v))return 'th';
  var W={deutsch:'de',german:'de',englisch:'en',english:'en',franz:'fr',french:'fr',francais:'fr',ital:'it',italian:'it',italiano:'it',span:'es',spanish:'es',espanol:'es',niederl:'nl',dutch:'nl',schwed:'sv',swedish:'sv',svensk:'sv',norweg:'nb',norwegian:'nb',norsk:'nb',bokm:'nb',islaend:'is',icelandic:'is',tschech:'cs',czech:'cs',cestin:'cs',cesky:'cs',slowak:'sk',slovak:'sk',slovenc:'sk',slovensky:'sk',slowen:'sl',slovenian:'sl',slovensc:'sl',slovenski:'sl',mazedon:'mk',macedon:'mk',makedon:'mk',japan:'ja',japon:'ja',giappon:'ja',thai:'th',tailand:'th',afrikaans:'af',zulu:'zu',isizulu:'zu',sesotho:'st',sotho:'st',xhosa:'xh',isixhosa:'xh',suaheli:'sw',swahili:'sw',kiswahili:'sw'};
  var k=umKey(v);for(var w in W)if(k.indexOf(w)===0)return W[w];return ''}
function umFirmaWort(s){return /\b(ag|gmbh|sa|sàrl|sarl|sagl|ltd|llc|inc|kg|ohg|gbr|ug|bv|nv|spa|srl|plc|co|stiftung|verein|genossenschaft|holding)\b\.?|&/i.test(String(s||''))}
function umKundeNorm(o){
  if(o.email)o.email=String(o.email).split(/\s*(?:;|,|:::)\s*/)[0].trim();
  if(o.email&&!validEmail(o.email))o.email='';
  ['mobil','festnetz'].forEach(function(f){if(o[f])o[f]=String(o[f]).split(/\s*(?:;|,|:::|\/)\s*/)[0].trim()});
  try{if(o.festnetz&&!o.mobil&&typeof telCheck==='function'){var c=telCheck(o.festnetz);if(c&&c.ok&&c.typ==='mobil'){o.mobil=o.festnetz;o.festnetz=''}}}catch(e){}
  try{o.mobil=o.mobil?telFmt(telNat(o.mobil)):'';o.festnetz=o.festnetz?telFmt(telNat(o.festnetz)):''}catch(e){}
  ['vorname','nachname','firma','strasse','plz','ort','kundenNr','anrede','sprache','notiz'].forEach(function(f){if(o[f]==null||o[f]==='')delete o[f]});
  return o}
function umKundeAusZeile(r,map){var o={},n1=umWert(r,map,'_name1'),n2=umWert(r,map,'_name2'),art=umWert(r,map,'_kontaktart'),nm=umWert(r,map,'_name');
  ['kundenNr','vorname','nachname','firma','strasse','plz','ort','mobil','festnetz','email'].forEach(function(f){var v=umWert(r,map,f);if(v)o[f]=v});
  o.anrede=umAnrede(umWert(r,map,'anrede'));o.sprache=umSprache(umWert(r,map,'sprache'));
  if(n1){if(/firma|unternehmen|company|organi|juristisch|gesellschaft|^1$/i.test(art)||(!n2&&umFirmaWort(n1))){o.firma=o.firma||[n1,n2].filter(Boolean).join(' ');if(!o.anrede)o.anrede=''}else{o.nachname=o.nachname||n1;o.vorname=o.vorname||n2}}
  if(nm&&!o.vorname&&!o.nachname){if(umFirmaWort(nm)&&!o.firma)o.firma=nm;else{var p=nm.split(/\s+/);o.nachname=p.pop()||'';o.vorname=p.join(' ')}}
  var hn=umWert(r,map,'_hausnr');if(hn&&o.strasse&&o.strasse.indexOf(hn)<0)o.strasse+=' '+hn;
  var po=umWert(r,map,'_plzort');if(po&&!o.plz&&!o.ort){var m=/^([A-Z]{0,2}-?\d{4,5})\s+(.+)$/.exec(po);if(m){o.plz=m[1];o.ort=m[2]}else o.ort=po}
  var no=umWerte(r,map,'_notiz');if(no.length)o.notiz=no.join(' · ');var ld=landCodeVon(umWert(r,map,'_land'));if(ld&&ld!==LAND())o.land=ld;
  return umKundeNorm(o)}
function umKundenListe(d){var L=d.fix?d.roh.map(function(o){return umKundeNorm(clone(o))}):d.R.map(function(r){return umKundeAusZeile(r,d.map)});
  var seen={},out=[];L.forEach(function(o){var it={o:o,st:'neu'};
    if(!(o.vorname||o.nachname||o.firma))it.st='leer';
    else{var key=normName((o.vorname||'')+(o.nachname||'')+(o.firma||''))+'|'+String(o.email||'').toLowerCase();
      if(seen[key])it.st='doppelt';else{seen[key]=1;var m=kundeMatches(o,null);if(m.length){it.st='vorhanden';it.why=m[0].why.join(', ')}}}
    out.push(it)});return out}
function umArtikelListe(d){var lastH='',lastN='',lastK='',list=[],K=katalog(),hand={},imp={};
  K.forEach(function(it){var a=String(it.artnr||'').trim().toLowerCase();if(!a)return;if(it.q==='eigen')hand[a]=1;else imp[a]=1});
  var seen={},kw=-1;d.H.forEach(function(h,i){if(kw<0&&!d.map[i]&&/^(type|typ|producttype)$/.test(umKey(h)))kw=i});
  d.R.forEach(function(r){var h=umWert(r,d.map,'_handle'),n=umWert(r,d.map,'name'),va=umWert(r,d.map,'_variante'),kt=umWert(r,d.map,'kat'),gleich=h&&h===lastH;
    if(!kt&&kw>=0){var kv=umZ(r[kw]);if(kv&&!/^(simple|variable|grouped|external|variation)$/i.test(kv))kt=kv}
    if(!n&&gleich)n=lastN;if(!kt&&gleich)kt=lastK;if(n)lastN=n;if(kt||!gleich)lastK=kt;lastH=h||lastH;
    var nn=n;if(va&&!/^default( title)?$/i.test(va)&&nn&&nn.indexOf(va)<0)nn+=' – '+va;
    var o={artnr:umWert(r,d.map,'artnr'),name:nn,kat:kt,preis:umNum(umWert(r,d.map,'preis')),ek:umNum(umWert(r,d.map,'ek'))};
    if(o.kat)o.kat=o.kat.split(/\s*[>|,]\s*/).filter(Boolean).pop()||o.kat;
    var it={o:o,st:'neu'},a=o.artnr.toLowerCase();
    if(!o.name&&!o.artnr)it.st='leer';else if(a&&seen[a])it.st='doppelt';else if(a&&hand[a])it.st='hand';else if(a&&imp[a])it.st='update';
    if(a)seen[a]=1;if(it.st!=='leer'&&o.preis==null&&o.ek==null)it.ohnePreis=true;list.push(it)});
  return list}
function umTermineListe(d){var heute=umHeute(),bis=umPlus(heute,365),von=d.opt.alt?'0000':heute,out=[],seen={};
  recs('kaleintrag').forEach(function(k){seen[k.datum+'|'+(k.zeit||'')+'|'+String(k.text||'').split('\n')[0].trim().toLowerCase()]=1});
  function add(datum,zeit,text,ort,notiz,quelle){if(!datum||!text)return;if(datum<von||datum>bis)return;
    var key=datum+'|'+(zeit||'')+'|'+text.trim().toLowerCase(),it={o:{datum:datum,zeit:zeit||'',text:text+(notiz?'\n'+notiz.slice(0,600):''),kurz:text,ort:ort||''},st:'neu'};
    if(seen[key])it.st='vorhanden';seen[key]=1;out.push(it)}
  if(d.ev){var over={};d.ev.forEach(function(e){if(e.recid&&e.uid)over[e.uid+'|'+e.recid.datum]=1});
    d.ev.forEach(function(e){if(e.status==='CANCELLED')return;var t=umZ(e.text)||'(ohne Betreff)';
      if(e.rrule&&!e.recid)umRrule(e,bis).forEach(function(iso){if(e.uid&&over[e.uid+'|'+iso])return;add(iso,e.start.zeit,t,e.ort,e.notiz)});
      else add(e.start.datum,e.start.zeit,t,e.ort,e.notiz)})}
  else d.R.forEach(function(r){var gz=/^(true|wahr|ja|yes|1|x)$/i.test(umWert(r,d.map,'_ganztag'));
    add(umIso(umWert(r,d.map,'datum'),d.us),gz?'':umZeit(umWert(r,d.map,'zeit')),umWert(r,d.map,'text'),umWert(r,d.map,'ort'),umWert(r,d.map,'_notiz'))});
  out.sort(function(a,b){return (a.o.datum+a.o.zeit)<(b.o.datum+b.o.zeit)?-1:1});return out}
function umKundeSuchen(nr,name){var ks=recs('kunde');nr=umZ(nr).toLowerCase();if(nr){var t=ks.filter(function(k){return String(k.kundenNr||'').trim().toLowerCase()===nr})[0];if(t)return t}
  var n=normName(name);if(!n)return null;return ks.filter(function(k){return normName(kName(k))===n||normName(k.firma)===n||normName((k.vorname||'')+(k.nachname||''))===n||normName((k.nachname||'')+(k.vorname||''))===n})[0]||null}
function umOffenListe(d){var have={},app={},out=[];recs('altop').forEach(function(r){have[String(r.nr).toLowerCase()]=1});
  recs('auftrag').forEach(function(a){if(a.rechnung&&a.rechnung.nr)app[String(a.rechnung.nr).toLowerCase()]=1});
  d.R.forEach(function(r){var nr=umWert(r,d.map,'nr'),of=umNum(umWert(r,d.map,'offen')),be=umNum(umWert(r,d.map,'betrag')),st=umWert(r,d.map,'_status');
    var o={nr:nr,kunde:umWert(r,d.map,'kunde'),kundenNr:umWert(r,d.map,'kundenNr'),datum:umIso(umWert(r,d.map,'datum')),faellig:umIso(umWert(r,d.map,'faellig')),betrag:be!=null?be:of,offen:of!=null?of:be,ref:umWert(r,d.map,'ref')};
    var it={o:o,st:'neu'},k=umKundeSuchen(o.kundenNr,o.kunde);if(k){o.kundeId=k.id;it.k=k}
    if(!nr&&o.offen==null)it.st='leer';else if(!nr)it.st='ohneNr';else if((/bezahlt|paid|beglichen|ausgeglichen|erledigt|storniert|cancel/i.test(st)&&!/teil|partial|offen|open|unpaid|nicht|unbezahlt/i.test(st))||!(o.offen>e4()))it.st='null';
    else if(have[nr.toLowerCase()])it.st='vorhanden';else if(app[nr.toLowerCase()])it.st='app';
    out.push(it)});return out}
function umEroeffListe(d){var K={},out=[];try{K=bilKMap()}catch(e){}
  d.R.forEach(function(r){var kt=umWert(r,d.map,'konto').split(/\s+/)[0],b=umNum(umWert(r,d.map,'betrag')),so=umNum(umWert(r,d.map,'soll')),ha=umNum(umWert(r,d.map,'haben'));
    var v=b!=null?b:((so||0)-(ha||0)),ko=K[kt],it={o:{k:kt,v:v,name:umWert(r,d.map,'_kname')},st:'ok',ko:ko};
    if(!kt||!/^\d{3,6}$/.test(kt))it.st='leer';else if(!ko)it.st='unbekannt';else if(ko.typ!=='akt'&&ko.typ!=='pas')it.st='erfolg';else if(!v)it.st='null';
    out.push(it)});return out}

/* ---------- Vorschau ---------- */
var UM_ST={neu:['ok','neu'],vorhanden:['','schon vorhanden'],doppelt:['','doppelt in der Datei'],leer:['','ohne Namen'],hand:['','von Hand erfasst, bleibt'],update:['gold','wird aktualisiert'],
  ohneNr:['','ohne Rechnungs-Nr.'],'null':['','bezahlt oder 0'],app:['','Rechnung aus der App'],ok:['ok','passt'],unbekannt:['red','Konto unbekannt'],erfolg:['','Erfolgskonto, nicht in der Eröffnung']};
function umPill(st){var p=UM_ST[st]||['',st];return '<span class="pill '+p[0]+'">'+esc(p[1])+'</span>'}
function umZaehl(L){var z={};L.forEach(function(it){z[it.st]=(z[it.st]||0)+1});return z}
function umVorschauDaten(){var d=UM.d,a=d.art,L,z,h='',n=0,sum=[],note='';
  if(a==='kunden'){L=umKundenListe(d);z=umZaehl(L);n=z.neu||0;
    sum=[['ok',n+' neu'],z.vorhanden?['',z.vorhanden+' schon vorhanden (werden übersprungen)']:null,z.doppelt?['',z.doppelt+' doppelt in der Datei']:null,z.leer?['warn',z.leer+' ohne Namen']:null];
    h='<table class="umtab"><thead><tr><th>Name</th><th>Ort</th><th class="umopt">Telefon</th><th class="umopt">E-Mail</th><th></th></tr></thead><tbody>'+L.slice(0,12).map(function(it){var o=it.o;
      return '<tr class="'+(it.st==='neu'?'':'weg')+'"><td class="notr">'+esc(kName(o)||o.firma||'–')+(o.kundenNr?' <small>('+esc(o.kundenNr)+')</small>':'')+'</td><td class="notr">'+esc([o.plz,o.ort].filter(Boolean).join(' '))+'</td><td class="notr umopt">'+esc(o.mobil||o.festnetz||'')+'</td><td class="notr umopt">'+esc(o.email||'')+'</td><td>'+umPill(it.st)+'</td></tr>'}).join('')+'</tbody></table>'}
  else if(a==='artikel'){L=umArtikelListe(d);z=umZaehl(L);n=(z.neu||0)+(z.update||0);var op=L.filter(function(it){return it.ohnePreis&&(it.st==='neu'||it.st==='update')}).length;
    sum=[['ok',(z.neu||0)+' neu'],z.update?['',z.update+' werden aktualisiert']:null,z.hand?['',z.hand+' von Hand erfasst, bleiben unverändert']:null,z.doppelt?['',z.doppelt+' doppelt in der Datei']:null,op?['warn',op+' ohne Preis']:null];
    note='Preise gelten wie im Katalog als Endkundenpreise inkl. MWST. Ohne Verkaufspreis rechnet die App aus Einkaufspreis und Marge.';
    h='<table class="umtab"><thead><tr><th class="umopt">Art.-Nr.</th><th>Bezeichnung</th><th class="umopt">Kategorie</th><th class="num">Preis</th><th></th></tr></thead><tbody>'+L.slice(0,12).map(function(it){var o=it.o;
      return '<tr class="'+(it.st==='neu'||it.st==='update'?'':'weg')+'"><td class="notr umopt">'+esc(o.artnr)+'</td><td class="notr">'+esc(o.name)+'</td><td class="notr umopt">'+esc(o.kat)+'</td><td class="num">'+(o.preis!=null?chf(o.preis):(o.ek!=null?'EK '+chf(o.ek):'–'))+'</td><td>'+umPill(it.st)+'</td></tr>'}).join('')+'</tbody></table>'}
  else if(a==='termine'){L=umTermineListe(d);z=umZaehl(L);n=z.neu||0;
    var vg=L.length&&!d.opt.alt?'':'';sum=[['ok',n+' neu'],z.vorhanden?['',z.vorhanden+' schon im Kalender']:null];
    note=d.opt.alt?'Vergangene Termine kommen als erledigt in den Kalender.':'Übernommen werden Termine ab heute bis in einem Jahr. Wiederkehrende Termine werden einzeln eingetragen.';
    h='<label class="chkrow" style="margin:4px 0 8px"><input type="checkbox" id="umAlt"'+(d.opt.alt?' checked':'')+'><span>Auch vergangene Termine übernehmen (als erledigt)</span></label>'+
      '<table class="umtab"><thead><tr><th>Datum</th><th>Zeit</th><th>Betreff</th><th class="umopt">Ort</th><th></th></tr></thead><tbody>'+L.slice(0,12).map(function(it){var o=it.o;
      return '<tr class="'+(it.st==='neu'?'':'weg')+'"><td>'+esc(fmtDate(o.datum))+'</td><td>'+esc(o.zeit||'ganztags')+'</td><td class="notr">'+esc(o.kurz)+'</td><td class="notr umopt">'+esc(o.ort)+'</td><td>'+umPill(it.st)+'</td></tr>'}).join('')+'</tbody></table>'}
  else if(a==='offen'){L=umOffenListe(d);z=umZaehl(L);n=z.neu||0;var tot=0,ohneK=0;L.forEach(function(it){if(it.st==='neu'){tot=r2(tot+it.o.offen);if(!it.o.kundeId)ohneK++}});
    sum=[['ok',(n===1?'1 offene Rechnung, ':n+' offene Rechnungen, ')+sbCur()+' '+chf(tot)],ohneK?['warn',ohneK===1?'1 ohne passenden Kunden in der App':ohneK+' ohne passenden Kunden in der App']:null,z.vorhanden?['',z.vorhanden+' schon übernommen']:null,z['null']?['',z['null']+' bezahlt oder 0']:null,z.app?['',z.app+' gleiche Nummer wie eine Rechnung der App']:null];
    note='Diese Rechnungen zählen nicht zu Umsatz und MWST der App (sie stammen aus dem alten Programm). Zahlungen aus Bankdateien werden ihnen automatisch zugeordnet.';
    h='<table class="umtab"><thead><tr><th>Nr.</th><th>Kunde</th><th class="umopt">Datum</th><th>Fällig</th><th class="num">Offen</th><th></th></tr></thead><tbody>'+L.slice(0,12).map(function(it){var o=it.o;
      return '<tr class="'+(it.st==='neu'?'':'weg')+'"><td class="notr umnr">'+esc(o.nr)+'</td><td class="notr">'+esc(it.k?kShort(it.k):o.kunde)+'</td><td class="umopt">'+esc(fmtDate(o.datum))+'</td><td>'+esc(fmtDate(o.faellig))+'</td><td class="num">'+(o.offen!=null?chf(o.offen):'–')+'</td><td>'+umPill(it.st)+'</td></tr>'}).join('')+'</tbody></table>'}
  else if(a==='eroeff'){L=umEroeffListe(d);z=umZaehl(L);n=z.ok||0;var A=0,P=0;L.forEach(function(it){if(it.st!=='ok')return;var c=Math.abs(it.o.v);if(it.ko.typ==='akt')A=r2(A+(it.ko.m?-c:c));else P=r2(P+(it.ko.m?-c:c))});
    sum=[['ok',n+' Konten'],['', 'Aktiven '+chf(A)+' · Passiven '+chf(P)],Math.abs(A-P)>=e5()?['warn','Differenz '+chf(Math.abs(A-P))]:['ok','ausgeglichen'],z.unbekannt?['warn',z.unbekannt+' Konto unbekannt']:null,z.erfolg?['',z.erfolg+' Erfolgskonten weggelassen']:null];
    note='Die Beträge kommen positiv in das Formular «Eröffnungsbilanz» der Bilanz. Dort prüfen und speichern. Unbekannte Konten zuerst im Kontenplan anlegen.';
    h='<table class="umtab"><thead><tr><th>Konto</th><th>Bezeichnung</th><th class="num">Betrag</th><th></th></tr></thead><tbody>'+L.slice(0,14).map(function(it){var o=it.o;
      return '<tr class="'+(it.st==='ok'?'':'weg')+'"><td class="notr">'+esc(o.k)+'</td><td>'+esc(it.ko?it.ko.name:o.name)+'</td><td class="num">'+chf(Math.abs(o.v||0))+'</td><td>'+umPill(it.st)+'</td></tr>'}).join('')+'</tbody></table>'}
  return {L:L,n:n,sum:sum.filter(Boolean),tab:h,note:note,mehr:L&&L.length>(a==='eroeff'?14:12)?L.length-(a==='eroeff'?14:12):0}}
function umVorschauInnen(){var v=umVorschauDaten(),d=UM.d;UM.v=v;
  return '<div class="umsum">'+v.sum.map(function(s){return '<span class="'+s[0]+'">'+esc(s[1])+'</span>'}).join('')+'</div>'+
    '<div class="tblwrap">'+v.tab+'</div>'+(v.mehr?'<p class="hint" style="margin:6px 0 0">… und '+v.mehr+' weitere Zeilen.</p>':'')+(v.note?'<p class="hint" style="margin:8px 0 0">'+esc(v.note)+'</p>':'')}
function umKnopfText(){var d=UM.d,n=UM.v?UM.v.n:0;if(d.art==='eroeff')return 'In die Bilanz übernehmen ('+n+')';return 'Übernehmen ('+n+')'}
function umMapHTML(){var d=UM.d;if(d.fix||!d.H)return '';var F=UM_FELDER[d.art]||[],erk=d.map.filter(Boolean).length;
  return '<details class="umzuord"'+(erk<2?' open':'')+'><summary>Spalten zuordnen ('+erk+' von '+d.H.length+' erkannt)</summary><div class="ummap">'+d.H.map(function(h,i){var bsp=d.R.slice(0,3).map(function(r){return umZ(r[i])}).filter(Boolean)[0]||'';
    return '<div class="umcol"><b'+(h?' class="notr"':'')+'>'+esc(h||('Spalte '+(i+1)))+'</b><small class="notr">'+esc(bsp.slice(0,40))+'</small></div><select data-um-col="'+i+'" aria-label="Feld"><option value="">– nicht übernehmen –</option>'+F.map(function(f){return '<option value="'+f[0]+'"'+(d.map[i]===f[0]?' selected':'')+'>'+esc(f[1])+'</option>'}).join('')+'</select>'}).join('')+'</div></details>'}
function umVorschau(){var d=UM.d;if(!d||!d.art)return;
  var inner=umVorschauInnen();
  openDialog('<h2>Vorschau: '+esc(UM_ARTNAME[d.art])+'</h2><p class="hint" style="margin:0 0 4px"><span>Erkannt in «'+esc(d.datei)+'»</span>'+(d.quelle?' · <span class="notr">'+esc(d.quelle)+'</span>':'')+(d.R?' · <span>'+(d.R.length===1?'1 Zeile':d.R.length+' Zeilen')+'</span>':'')+(d.fix?'':' · <button type="button" class="linkbtn inline" data-act="um-art">Anderer Inhalt?</button>')+'</p>'+
    '<div id="umPrev">'+inner+'</div>'+umMapHTML()+
    '<p class="hint" style="margin:10px 0 0">Nichts wird verändert, bevor du übernimmst. Danach lässt sich die Übernahme unter «Letzte Übernahmen» rückgängig machen.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="um-go" id="umGo"'+(UM.v&&UM.v.n?'':' disabled')+'>'+esc(umKnopfText())+'</button></div>',{wide:true})}
function umVorschauNeu(){var p=document.getElementById('umPrev');if(!p||!UM.d)return;p.innerHTML=umVorschauInnen();var b=document.getElementById('umGo');if(b){b.textContent=umKnopfText();b.disabled=!(UM.v&&UM.v.n)}
  var s=document.querySelector('.umzuord summary');if(s&&UM.d.map)s.textContent='Spalten zuordnen ('+UM.d.map.filter(Boolean).length+' von '+UM.d.H.length+' erkannt)'}

/* ---------- Übernehmen ---------- */
function umUndoListe(){try{var v=JSON.parse(lsGet(UM_UNDO_K)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}}
function umUndoAdd(e){e.id=newId();e.at=Date.now();e.by=userName();var L=umUndoListe();L.push(e);
  while(L.length>12)L.shift();var s=JSON.stringify(L);if(s.length>2500000){L.forEach(function(x){if(x.snap&&x!==e)delete x.snap});s=JSON.stringify(L)}
  try{lsSet(UM_UNDO_K,s)}catch(err){try{delete e.snap;lsSet(UM_UNDO_K,JSON.stringify(L))}catch(e2){}}}
async function umGo(){var d=UM.d,v=UM.v||umVorschauDaten();if(!d||!isAdmin())return;var b=document.getElementById('umGo');if(b)b.disabled=true;
  try{
  if(d.art==='kunden'){var ids=[],n=0;for(var i=0;i<v.L.length;i++){var it=v.L[i];if(it.st!=='neu')continue;var o=clone(it.o);
      var k=newRec('kunde',o);if(k.mobil||k.festnetz)kTelSync(k);try{await signKunde(k)}catch(e){}touch(k,{now:true});ids.push(k.id);n++;
      if(n%200===0)await new Promise(function(r){setTimeout(r,0)})}
    umUndoAdd({typ:'kunden',datei:d.datei,n:n,ids:ids});audit('Umsteigen: '+n+' Kunden übernommen ('+d.datei+')');umFertig(n===1?'1 Kunde übernommen.':n+' Kunden übernommen.')}
  else if(d.art==='artikel'){var rows=[['Art.-Nr.','Kategorie','Bezeichnung','Preis','Bezugspreis']];
    v.L.forEach(function(it){if(it.st!=='neu'&&it.st!=='update')return;var o=it.o;rows.push([o.artnr,o.kat,o.name,o.preis!=null?String(o.preis):'',o.preis==null&&o.ek!=null?String(o.ek):''])});
    var r0=Store.cases.get('katalog'),snap=r0&&!r0.deleted&&Array.isArray(r0.items)?clone(r0.items):null;
    var res=lstApply('katalog',rows);if(!res){if(b)b.disabled=false;return}
    var r1=Store.cases.get('katalog');umUndoAdd({typ:'artikel',datei:d.datei,n:res.up+res.nw,snap:snap,leer:!snap,nach:r1?r1.updatedAt:0});
    umFertig((res.nw===1?'1 Artikel neu':res.nw+' Artikel neu')+(res.up?', '+res.up+' aktualisiert':'')+'.')}
  else if(d.art==='termine'){var ids2=[],heute=umHeute();v.L.forEach(function(it){if(it.st!=='neu')return;var o=it.o;
      var k2=newRec('kaleintrag',{datum:o.datum,zeit:o.zeit,ca:false,text:o.text,ort:o.ort,fuer:'',erledigt:o.datum<heute});ids2.push(k2.id)});
    umUndoAdd({typ:'termine',datei:d.datei,n:ids2.length,ids:ids2});audit('Umsteigen: '+ids2.length+' Termine übernommen ('+d.datei+')');umFertig(ids2.length===1?'1 Termin übernommen.':ids2.length+' Termine übernommen.')}
  else if(d.art==='offen'){var ids3=[],cur=sbCur();v.L.forEach(function(it){if(it.st!=='neu')return;var o=it.o;
      var r=newRec('altop',{nr:o.nr,kundeId:o.kundeId||'',kunde:it.k?kShort(it.k):o.kunde,kundenNr:o.kundenNr||'',datum:o.datum||'',faellig:o.faellig||'',betrag:o.betrag,offen:o.offen,ref:o.ref||'',waehrung:cur,quelle:d.datei,zahlungen:[]});ids3.push(r.id)});
    umUndoAdd({typ:'offen',datei:d.datei,n:ids3.length,ids:ids3});audit('Umsteigen: '+ids3.length+' offene Rechnungen aus dem alten Programm übernommen ('+d.datei+')');
    umFertig(ids3.length===1?'1 offene Rechnung übernommen.':ids3.length+' offene Rechnungen übernommen.')}
  else if(d.art==='eroeff'){var rows2=[];v.L.forEach(function(it){if(it.st==='ok')rows2.push({k:it.o.k,v:String(r2(Math.abs(it.o.v)))})});
    UM.eroeff={rows:rows2,datei:d.datei};closeDialog();umEroeffOeffnen()}
  }catch(e){console.error(e);toast('Die Übernahme ist fehlgeschlagen: '+((e&&e.message)||e));if(b)b.disabled=false}}
function umFertig(t){UM.d=null;UM.v=null;closeDialog();UM.msg={ok:t,zu:'Rückgängig unter «Letzte Übernahmen».'};stay()}
function umEroeffOeffnen(){var E=UM.eroeff;if(!E)return;
  if(typeof BILK!=='undefined'&&!BILK.k1){toast('Zuerst die Bilanz öffnen. Danach erscheint die Eröffnungsbilanz aus der Datei zum Prüfen.');umAdminSeite('bilanz','fin');return}
  if(!BIL.gj)BIL.gj=bilGjOf(todayISO());var rows=E.rows.slice();for(var i=0;i<2;i++)rows.push({k:'',v:''});
  if(S.tab!=='admin'||S.admSub!=='bilanz')umAdminSeite('bilanz','fin');setTimeout(function(){bilEroeffDialog({rows:rows})},120)}
/* Bilanz: Hinweis, solange eine Eröffnung aus einer Datei bereitliegt */
if(typeof bilanzHTML==='function'){var bilanzHTMLV217=bilanzHTML;bilanzHTML=function(){var h=bilanzHTMLV217.apply(this,arguments);
  try{if(UM.eroeff&&typeof BILK!=='undefined'&&BILK.k1&&h.indexOf('id="bilCard"')>=0)h='<div class="note" style="margin:0 0 12px"><b>Eröffnungsbilanz aus «'+esc(UM.eroeff.datei)+'» bereit.</b> <button type="button" class="btn sm primary" data-act="um-eroeff">Prüfen und speichern</button> <button type="button" class="btn sm ghost" data-act="um-eroeff-weg">Verwerfen</button></div>'+h}catch(e){}return h}}
if(typeof bilEroeffSpeichern==='function'){var bilEroeffSpeichernV217=bilEroeffSpeichern;bilEroeffSpeichern=function(){var ok=bilEroeffSpeichernV217.apply(this,arguments);if(ok&&UM.eroeff){audit('Umsteigen: Eröffnungsbilanz aus «'+UM.eroeff.datei+'» übernommen');UM.eroeff=null}return ok}}

/* ---------- Rückgängig ---------- */
function umBenutzt(kid){return ['auftrag','uebersicht','vorgang','vertrag','mailout'].some(function(kind){return recs(kind).some(function(x){return x.kundeId===kid})})||recs('altop').some(function(x){return x.kundeId===kid})}
async function umUndo(id){var L=umUndoListe(),e=L.filter(function(x){return x.id===id})[0];if(!e||!isAdmin())return;var weg=0,bleibt=0;
  if(e.typ==='kunden'){for(var i=0;i<(e.ids||[]).length;i++){var k=rec(e.ids[i]);if(!k)continue;if(umBenutzt(k.id)||(k.dataChangedAt||0)>e.at+60000){bleibt++;continue}await adminDel(k);weg++}}
  else if(e.typ==='termine')(e.ids||[]).forEach(function(id2){var k=rec(id2);if(!k)return;if(kalZiel(k)||(k.dataChangedAt||0)>e.at+60000){bleibt++;return}delRec(k);weg++});
  else if(e.typ==='offen')(e.ids||[]).forEach(function(id2){var r=rec(id2);if(!r)return;if((r.zahlungen||[]).length){bleibt++;return}delRec(r);weg++});
  else if(e.typ==='altzahl')(e.items||[]).forEach(function(x){var r=rec(x.id);if(!r)return;var vor=(r.zahlungen||[]).length;r.zahlungen=(r.zahlungen||[]).filter(function(z){return z.id!==x.zid});if(r.zahlungen.length!==vor){delete r.bezahltAm;touch(r,{now:true});weg++}});
  else if(e.typ==='artikel'){if(!e.snap&&!e.leer){toast('Für diese Übernahme ist keine Sicherung mehr vorhanden.');return}
    saveKatalog(e.snap?e.snap:clone(DEFAULT_KATALOG));weg=e.n||0}
  lsSet(UM_UNDO_K,JSON.stringify(L.filter(function(x){return x.id!==id})));
  audit('Umsteigen: Übernahme rückgängig gemacht ('+umUndoName(e)+', '+weg+' entfernt'+(bleibt?', '+bleibt+' behalten':'')+')');
  UM.msg={ok:umUndoName(e)+': rückgängig gemacht.',zu:bleibt?(bleibt===1?'1 Eintrag bleibt, weil er inzwischen verwendet oder geändert wurde.':bleibt+' Einträge bleiben, weil sie inzwischen verwendet oder geändert wurden.'):''};stay()}
function umUndoName(e){return {kunden:'Kunden',artikel:'Artikel',termine:'Termine',offen:'Offene Rechnungen',altzahl:'Zahlungen auf alte Rechnungen'}[e.typ]||e.typ}
function umUndoHTML(){var L=umUndoListe().slice().reverse();if(!L.length)return '';var lastArt=null;L.forEach(function(e){if(e.typ==='artikel'&&!lastArt)lastArt=e.id});
  return '<div class="card"><h2>Letzte Übernahmen <span class="cnt">'+L.length+'</span></h2><p class="hint" style="margin:0 0 8px">Auf diesem Gerät. Was inzwischen verwendet oder geändert wurde, bleibt beim Rückgängigmachen erhalten.</p>'+
    L.map(function(e){var kann=e.typ!=='artikel'||e.id===lastArt;return '<div class="erow"><span class="t"><b>'+esc(umUndoName(e))+' · '+(e.n||0)+'</b><span>'+esc(fmtStamp(e.at))+(e.datei?' · <span class="notr">«'+esc(e.datei)+'»</span>':'')+(e.by?' · <span class="notr">'+esc(e.by)+'</span>':'')+'</span></span>'+(kann?'<button type="button" class="btn sm" data-act="um-undo" data-id="'+esc(e.id)+'">Rückgängig</button>':'')+'</div>'}).join('')+'</div>'}

/* ---------- Offene Rechnungen aus dem alten Programm ---------- */
function umAltBezahlt(r){return r2((r.zahlungen||[]).reduce(function(s,z){return s+(+z.betrag||0)},0))}
function umAltOffen(r){return r2((+r.offen||0)-umAltBezahlt(r))}
function umAltopHTML(){var L=recs('altop').sort(function(a,b){return String(a.faellig||a.datum||'')<String(b.faellig||b.datum||'')?-1:1});if(!L.length)return '';
  var offen=L.filter(function(r){return umAltOffen(r)>e4()}),sum=r2(offen.reduce(function(s,r){return s+umAltOffen(r)},0)),heute=umHeute(),ueber=offen.filter(function(r){return r.faellig&&r.faellig<heute}).length;
  var zeig=UM.alleOp?L:offen;
  return '<div class="card" id="umAltop"><h2>Offene Rechnungen aus dem alten Programm <span class="cnt">'+offen.length+'</span></h2>'+
    '<p class="hint" style="margin:0 0 2px"><span>Noch offen: '+sbCur()+' '+chf(sum)+'</span>'+(ueber?' · <span>'+ueber+' überfällig</span>':'')+'</p><p class="hint" style="margin:0 0 8px">Zahlungen aus Bankdateien werden automatisch zugeordnet.</p>'+
    (zeig.length?'<div class="tblwrap"><table class="umtab"><thead><tr><th>Nr.</th><th>Kunde</th><th>Fällig</th><th class="num">Offen</th><th></th></tr></thead><tbody>'+zeig.slice(0,300).map(function(r){var o=umAltOffen(r),k=r.kundeId?rec(r.kundeId):null,ue=o>e4()&&r.faellig&&r.faellig<heute;
      return '<tr class="'+(o>e4()?'':'weg')+'"><td class="notr">'+esc(r.nr)+'</td><td class="notr">'+(k?'<button type="button" class="linkbtn inline" data-act="open-k" data-id="'+esc(k.id)+'">'+esc(kShort(k))+'</button>':esc(r.kunde||''))+'</td><td>'+esc(fmtDate(r.faellig||r.datum))+(ue?' <span class="pill red">überfällig</span>':'')+'</td><td class="num">'+chf(o)+'</td>'+
        '<td>'+(o>e4()?'<button type="button" class="btn sm" data-act="um-op-bez" data-id="'+esc(r.id)+'">Bezahlt</button>':'<span class="pill ok">bezahlt'+(r.bezahltAm?' '+esc(fmtDate(r.bezahltAm)):'')+'</span>')+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="emptyline">Alle bezahlt.</div>')+
    '<div class="actions"><button type="button" class="btn" data-act="um-op-alle">'+(UM.alleOp?'Nur offene zeigen':'Auch bezahlte zeigen')+'</button><button type="button" class="btn" data-act="um-x" data-v="altop">'+(I.download||'')+'Liste als CSV</button></div></div>'}
function umOpBezahlt(id){var r=rec(id);if(!r)return;var o=umAltOffen(r);
  openDialog('<h2>Als bezahlt markieren</h2><p><span>Rechnung</span> <b class="notr">'+esc(r.nr)+'</b> · <span class="notr">'+esc(r.kunde||'')+'</span></p><div class="grid"><label class="fld"><span class="lab">Bezahlt am</span><input type="date" id="umOpDt" value="'+esc(umHeute())+'"></label>'+
    '<label class="fld"><span class="lab">Betrag '+esc(sbCur())+'</span><input id="umOpB" inputmode="decimal" value="'+esc(String(o))+'"></label>'+gdMitSelect('umOpM')+'</div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="um-op-bez-ok" data-id="'+esc(id)+'">Speichern</button></div>',{center:true})}
function umOpBezahltOk(id){var r=rec(id);if(!r)return;var dt=(document.getElementById('umOpDt')||{}).value||umHeute(),b=umNum((document.getElementById('umOpB')||{}).value);
  if(!(b>0)){toast('Bitte einen Betrag eingeben.');return}
  r.zahlungen=(r.zahlungen||[]).concat([{id:'hand-'+newId(),dt:dt,betrag:r2(b),ref:'',quelle:gdHand((document.getElementById('umOpM')||{}).value),at:Date.now(),by:userName()}]);if(umAltOffen(r)<=e4())r.bezahltAm=dt;touch(r,{now:true});
  audit('Alte offene Rechnung '+r.nr+': Zahlung '+sbCur()+' '+chf(b)+' von Hand erfasst');closeDialog();stay();toast(umAltOffen(r)<=e4()?'Als bezahlt markiert':'Teilzahlung erfasst')}

/* Zahlungsabgleich: alte offene Rechnungen als weitere Kandidaten */
var zahlRechnungenV217=zahlRechnungen;
zahlRechnungen=function(){var out=zahlRechnungenV217.apply(this,arguments);
  try{recs('altop').forEach(function(r){var off=umAltOffen(r);if(!(off>e4())||!r.nr)return;
    out.push({id:'altop:'+r.id,altop:r.id,a:null,nr:r.nr,ref:r.ref?zahlNormRef(r.ref):'',rx:zahlNrRegex(r.nr),offen:off,bezahlt:false,zahlIds:(r.zahlungen||[]).map(function(z){return z.id})})})}catch(e){console.warn(e)}
  return out};
var zahlAnwendenV217=zahlAnwenden;
zahlAnwenden=function(res){var alt=[],rest=[];(res||[]).forEach(function(r){if(r&&r.x&&r.x.altop)alt.push(r);else rest.push(r)});
  var out=zahlAnwendenV217.call(this,rest)||{n:0,summe:0};if(!isAdmin()&&!(gdDarf()&&gdDarfKo(gdKontoFuer('ein').id)))return out;
  var n=0,summe=0,items=[];
  alt.forEach(function(r){if(r.status!=='passt')return;var a=rec(r.x.altop);if(!a)return;if((a.zahlungen||[]).some(function(z){return z.id===r.e.id}))return;
    a.zahlungen=(a.zahlungen||[]).concat([{id:r.e.id,dt:r.e.dt,betrag:r.e.betrag,ref:r.e.ref||'',quelle:r.e.typ||'Bankdatei',at:Date.now()}]);
    if(umAltOffen(a)<=e4())a.bezahltAm=r.e.dt;touch(a,{now:true});n++;summe=r2(summe+r.e.betrag);items.push({id:a.id,zid:r.e.id})});
  if(n){audit('Zahlungsabgleich: '+n+' alte offene Rechnung(en) bezahlt, '+sbCur()+' '+chf(summe));umUndoAdd({typ:'altzahl',items:items,n:n,datei:(typeof ZAHL!=='undefined'&&ZAHL&&ZAHL.datei)||''})}
  return {n:(out.n||0)+n,summe:r2((out.summe||0)+summe)}};

/* ---------- Zahlungen, die über das Center eingelesen wurden ---------- */
function umZahlBoxHTML(){var Z=typeof ZAHL!=='undefined'?ZAHL:null;if(!Z||!Z.res)return '';
  var pass=Z.res.filter(function(r){return r.status==='passt'}),sum=0;pass.forEach(function(r){sum=r2(sum+r.e.betrag)});
  return '<div class="card" id="umZahl"><h2>Zahlungen aus der Datei</h2><p class="hint" style="margin:0 0 8px">'+esc(Z.typ||'')+'</p>'+
    '<div class="umsum"><span class="ok">'+pass.length+' passend, '+sbCur()+' '+chf(sum)+'</span><span>'+(Z.res.length-pass.length)+' zur Prüfung oder ohne Bezug</span></div>'+
    '<div class="protlist">'+Z.res.slice(0,60).map(function(r){return '<div><span style="display:block">'+esc(fmtDate(r.e.dt))+' · '+esc(sbCur())+' '+chf(r.e.betrag)+(r.x?' · <span class="notr">'+esc(r.x.nr)+'</span>':'')+'</span><b style="display:block;margin-top:3px">'+esc((typeof ZAHL_STATUS!=='undefined'&&ZAHL_STATUS[r.status])||r.status)+'</b>'+zahlMahnHinweis(r)+'</div>'}).join('')+'</div>'+
    '<div class="actions">'+(pass.length?'<button class="btn primary" data-act="zahl-apply">'+I.check+'Übernehmen ('+pass.length+')</button>':'')+'<button class="btn ghost" data-act="zahl-clear">Verwerfen</button></div></div>'}

/* ---------- Hinausgeben (Exporte) ---------- */
function umDatum(){return todayISO()}
async function umExport(v){if(!isAdmin()){toast('Nur für den Admin');return}var de=umDe(),ok=false,n=0;
  if(v==='kcsv'){var ks=recs('kunde').sort(function(a,b){return kName(a).localeCompare(kName(b),'de')});n=ks.length;
    var rows=[de?['Kunden-Nr.','Anrede','Vorname','Nachname','Firma','Strasse','PLZ','Ort','Handy','Festnetz','E-Mail','Sprache','Notiz']:['Customer no.','Salutation','First name','Last name','Company','Street','Postcode','City','Mobile','Phone','Email','Language','Note']];
    ks.forEach(function(k){rows.push([k.kundenNr||'',k.anrede||'',k.vorname||'',k.nachname||'',k.firma||'',k.strasse||'',k.plz||'',k.ort||'',k.mobil||'',k.festnetz||'',k.email||'',k.sprache||'',String(k.notiz||'').replace(/\s+/g,' ')])});
    ok=await saveFile((de?'Kunden_':'Customers_')+umDatum()+'.csv',new TextEncoder().encode(umCsv(rows,';',true)),'text/csv')}
  else if(v==='vcf'){var ks2=recs('kunde');n=ks2.length;var V=function(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')};
    var out=ks2.map(function(k){var L=['BEGIN:VCARD','VERSION:3.0','N:'+V(k.nachname)+';'+V(k.vorname)+';;;','FN:'+V(kName(k)||k.firma||'Kunde')];
      if(k.firma)L.push('ORG:'+V(k.firma));if(k.mobil)L.push('TEL;TYPE=CELL:'+V(k.mobil));if(k.festnetz)L.push('TEL;TYPE=VOICE:'+V(k.festnetz));mailsVon(k).forEach(function(m){L.push('EMAIL;TYPE=INTERNET:'+V(m.a))});
      if(k.strasse||k.ort||k.plz)L.push('ADR;TYPE=WORK:;;'+V(k.strasse)+';'+V(k.ort)+';;'+V(k.plz)+';'+V(k.land?landWort(k.land):''));if(k.kundenNr)L.push('NOTE:'+V((de?'Kunden-Nr. ':'Customer no. ')+k.kundenNr));
      L.push('END:VCARD');return L.map(umFold).join('\r\n')}).join('\r\n')+'\r\n';
    ok=await saveFile((de?'Kunden_':'Customers_')+umDatum()+'.vcf',new TextEncoder().encode(out),'text/vcard')}
  else if(v==='shopify'||v==='woo'||v==='kasse'){var K=katalog().filter(function(it){return it&&it.name});n=K.length;var rr;
    if(v==='shopify'){rr=[['Title','URL handle','Description','Vendor','Type','Tags','Published on online store','Status','SKU','Price','Charge tax','Requires shipping']];var used={};
      K.forEach(function(it){var h=umSlug(it.name+(it.artnr?' '+it.artnr:''));while(used[h])h+='-2';used[h]=1;rr.push([it.name,h,'',firmaName()||'',it.kat||'','','false','draft',it.artnr||'',it.preis!=null?gFest(it.preis):'','true','true'])});
      ok=await saveFile('Shopify_Artikel_'+umDatum()+'.csv',new TextEncoder().encode(umCsv(rr,',',false)),'text/csv')}
    else if(v==='woo'){rr=[['Type','SKU','Name','Published','Visibility in catalog','Tax status','In stock?','Regular price','Categories']];
      K.forEach(function(it){rr.push(['simple',it.artnr||'',it.name,'-1','visible','taxable','1',it.preis!=null?gFest(it.preis):'',it.kat||''])});
      ok=await saveFile('WooCommerce_Artikel_'+umDatum()+'.csv',new TextEncoder().encode(umCsv(rr,',',false)),'text/csv')}
    else{var mw='';try{mw=String(settings().mwst||'')}catch(e){}rr=[de?['Bezeichnung','Art.-Nr.','Preis','Kategorie','MWST %']:['Name','SKU','Price','Category','VAT %']];
      K.forEach(function(it){rr.push([it.name,it.artnr||'',it.preis!=null?gFest(it.preis):'',it.kat||'',mw])});
      ok=await saveFile((de?'Kasse_Artikel_':'POS_items_')+umDatum()+'.csv',new TextEncoder().encode(umCsv(rr,';',true)),'text/csv')}}
  else if(v==='ics'){var t=umIcsExport();n=t.n;ok=await saveFile((de?'Termine_':'Appointments_')+umDatum()+'.ics',new TextEncoder().encode(t.txt),'text/calendar')}
  else if(v==='altop'){var A=recs('altop');n=A.length;var ra=[de?['Rechnungs-Nr.','Kunde','Kunden-Nr.','Datum','Fällig','Betrag','Offen','Bezahlt am','Referenz']:['Invoice no.','Customer','Customer no.','Date','Due','Amount','Open','Paid on','Reference']];
    A.forEach(function(r){ra.push([r.nr,r.kunde||'',r.kundenNr||'',fmtDate(r.datum),fmtDate(r.faellig),r.betrag!=null?gFest(r.betrag):'',gFest(umAltOffen(r)),fmtDate(r.bezahltAm||''),r.ref||''])});
    ok=await saveFile((de?'Offene_Rechnungen_alt_':'Open_invoices_old_')+umDatum()+'.csv',new TextEncoder().encode(umCsv(ra,';',true)),'text/csv')}
  else if(v.indexOf('vorlage-')===0){var VL=umVorlage(v.slice(8),de);ok=await saveFile(VL.name,new TextEncoder().encode(umCsv(VL.rows,';',true)),'text/csv')}
  if(ok&&v.indexOf('vorlage-')<0)audit('Umsteigen: Export '+v+' ('+n+')')}
function umFold(l){var out=[],s=l;while(s.length>74){out.push(s.slice(0,74));s=' '+s.slice(74)}out.push(s);return out.join('\r\n')}
function umSlug(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80)||'artikel'}
function umIcsT(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')}
function umIcsExport(){var von=umPlus(umHeute(),-30),bis=umPlus(umHeute(),365),st=new Date(),stamp=st.getUTCFullYear()+pad2(st.getUTCMonth()+1)+pad2(st.getUTCDate())+'T'+pad2(st.getUTCHours())+pad2(st.getUTCMinutes())+'00Z',E=[];
  function dt(d,z){return d.replace(/-/g,'')+(z?'T'+z.replace(':','')+'00':'')}
  function ev(uid,datum,zeit,dauer,sum,ort,desc){var L=['BEGIN:VEVENT','UID:'+uid+'@davidsapp','DTSTAMP:'+stamp];
    if(zeit){var a=new Date(datum+'T'+zeit+':00'),b=new Date(a.getTime()+(dauer||60)*60000);L.push('DTSTART:'+dt(datum,zeit),'DTEND:'+dt(isoOf(b.getTime()),pad2(b.getHours())+':'+pad2(b.getMinutes())))}
    else L.push('DTSTART;VALUE=DATE:'+dt(datum),'DTEND;VALUE=DATE:'+dt(umPlus(datum,1)));
    L.push('SUMMARY:'+umIcsT(sum));if(ort)L.push('LOCATION:'+umIcsT(ort));if(desc)L.push('DESCRIPTION:'+umIcsT(desc));L.push('END:VEVENT');E.push(L.map(umFold).join('\r\n'))}
  recs('einsatz').forEach(function(e){var t=e.termin;if(!t||!t.datum||t.datum<von||t.datum>bis)return;var a=auftragOf(e),k=a?kundeOf(a):null;
    var dauer=+(t.dauer||t.min||0)||60;ev(e.id,t.datum,t.zeit||'',dauer,[inS(typName(e.type)),k?kShort(k):'',a&&a.nr?a.nr:''].filter(Boolean).join(' · '),k?kAddr(k):'',k?[kTel1(k),k.email].filter(Boolean).join(' · '):'')});
  recs('kaleintrag').forEach(function(k){if(!k.datum||k.datum<von||k.datum>bis)return;var t=String(k.text||'').split('\n');ev(k.id,k.datum,k.zeit||'',60,t[0],k.ort||'',t.slice(1).join('\n'))});
  return {n:E.length,txt:['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Davids APP//Termine//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH'].join('\r\n')+'\r\n'+(E.length?E.join('\r\n')+'\r\n':'')+'END:VCALENDAR\r\n'}}
function umVorlage(a,de){var V={
  kunden:[de?['Kunden-Nr.','Anrede','Vorname','Nachname','Firma','Strasse','PLZ','Ort','Handy','Festnetz','E-Mail','Sprache','Notiz']:['Customer no.','Salutation','First name','Last name','Company','Street','Postcode','City','Mobile','Phone','Email','Language','Note'],
    ['K-1001',de?'Frau':'Ms','Anna','Muster','','Musterweg 5','8000',de?'Zürich':'Zurich','079 123 45 67','','anna.muster@example.ch','de','']],
  artikel:[de?['Art.-Nr.','Bezeichnung','Kategorie','Preis','Einkaufspreis']:['SKU','Name','Category','Price','Cost price'],['A-100',de?'Kabel 3 m':'Cable 3 m',de?'Zubehör':'Accessories','29.90','12.00']],
  termine:[de?['Datum','Zeit','Betreff','Ort','Beschreibung']:['Date','Time','Subject','Location','Description'],['18.12.2026','09:00',de?'Service bei Muster':'Service at Muster',de?'Zürich':'Zurich','']],
  offen:[de?['Rechnungs-Nr.','Kunde','Kunden-Nr.','Datum','Fällig','Offen','Referenz']:['Invoice no.','Customer','Customer no.','Date','Due date','Open','Reference'],['R-2025-117','Anna Muster','K-1001','30.11.2026','30.12.2026','450.00','']],
  eroeff:[de?['Konto','Bezeichnung','Betrag']:['Account','Name','Amount'],['1000',de?'Kasse':'Cash','500.00'],['1020',de?'Bank':'Bank','99500.00'],['2800',de?'Aktienkapital':'Share capital','100000.00']]}[a]||[[]];
  return {name:(de?'Vorlage_':'Template_')+a+'.csv',rows:V}}

/* ---------- Seite «Umsteigen & Schnittstellen» ---------- */
function umFlussSVG(){var L=['Excel · CSV','Outlook · vCard','bexio · Abacus · Sage','Shop · Kasse · Bank'],R=['PDF · E-Rechnung','Shop · Kasse (CSV)','Kalender · Adressbuch'];
  var h='<svg class="umflow" viewBox="0 0 640 196" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">';
  L.forEach(function(t,i){var y=8+i*46;h+='<rect x="6" y="'+y+'" width="172" height="34" rx="8"/><text x="92" y="'+(y+22)+'" text-anchor="middle" stroke="none">'+esc(t)+'</text><path d="M178 '+(y+17)+' C222 '+(y+17)+' 218 98 252 98"/>'});
  h+='<path d="M246 93l6 5-6 5"/><rect x="256" y="66" width="128" height="64" rx="12" stroke-width="2.2"/><text class="umk" x="320" y="95" text-anchor="middle" stroke="none">David’s APP</text><text x="320" y="114" text-anchor="middle" stroke="none" style="font-size:11px">ohne Cloud</text>';
  R.forEach(function(t,i){var y=31+i*47;h+='<path d="M384 98 C420 98 418 '+(y+17)+' 456 '+(y+17)+'"/><path d="M450 '+(y+12)+'l6 5-6 5"/><rect x="460" y="'+y+'" width="174" height="34" rx="8"/><text x="547" y="'+(y+22)+'" text-anchor="middle" stroke="none">'+esc(t)+'</text>'});
  return h+'</svg>'}
function umMiniSVG(){return '<svg class="umtmini" viewBox="0 0 190 54" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="40" height="18" rx="4"/><rect x="2" y="32" width="40" height="18" rx="4"/><path d="M42 13c18 0 18 14 32 14M42 41c18 0 18-14 32-14"/><rect x="76" y="14" width="38" height="26" rx="6" stroke-width="2"/><path d="M114 27c18 0 18-14 32-14M114 27c18 0 18 14 32 14"/><rect x="148" y="4" width="40" height="18" rx="4"/><rect x="148" y="32" width="40" height="18" rx="4"/></svg>'}
function umDropHTML(){return '<div class="umdrop" id="umDrop"><p><b>Datei hierher ziehen</b> oder</p><button type="button" class="btn primary" data-act="um-datei">'+(I.upload||'')+'Datei wählen</button>'+
  '<input type="file" id="umFile" hidden accept=".csv,.tsv,.txt,.xlsx,.xlsm,.xls,.vcf,.ics,.xml,.zip,text/csv,text/vcard,text/calendar,application/xml,application/zip">'+
  '<p class="hint">Excel (.xlsx), CSV, vCard (.vcf), Kalender (.ics), Bankdatei (camt), E-Rechnung (XML), Kassenexport (ZIP)</p></div>'}
function umMeldungHTML(){var M=UM.msg;if(!M)return '';return M.err?'<p class="hint" role="alert" style="color:var(--warn);margin:10px 0 0"><b>'+esc(M.err)+'</b></p>':'<p class="hint" role="status" style="color:var(--ok);margin:10px 0 0"><b>'+esc(M.ok)+'</b>'+(M.zu?' <span>'+esc(M.zu)+'</span>':'')+'</p>'}
function umArtenHTML(){var A=[['kunden','users','Kunden und Kontakte','Excel, CSV, Outlook, Apple/Thunderbird (vCard), bexio, Abacus, Sage, Winbiz, Shopify'],
    ['artikel','box','Artikel und Preise','Excel, CSV, Shopify, WooCommerce, SumUp, Zettle, bexio'],
    ['termine','cal','Termine','Kalenderdatei (.ics) aus Outlook, Apple, Thunderbird oder als Tabelle'],
    ['offen','invoice','Offene Rechnungen','Liste aus dem alten Programm. Zahlungen werden danach automatisch zugeordnet.'],
    ['eroeff','grid','Eröffnungsbilanz','Kontensalden (Konto und Betrag) für die Bilanz'],
    ['zahlungen','sync','Zahlungen und Kasse',ohneDSF('Bankdatei (camt.053/054), Zahlungs- oder Kassenliste (CSV), DSFinV-K (ZIP), E-Rechnung')]];
  return '<div class="card"><h2>Was lässt sich mitnehmen?</h2><p class="hint" style="margin:0 0 6px">Die App erkennt selbst, was in der Datei steht. Für eigene Listen gibt es eine Vorlage.</p><div class="umgrid">'+
    A.map(function(x){return '<div class="umitem"><b>'+(I[x[1]]||'')+esc(x[2])+'</b><small>'+esc(x[3])+'</small>'+(x[0]!=='zahlungen'?'<button type="button" class="linkbtn" data-act="um-x" data-v="vorlage-'+x[0]+'">Vorlage (CSV)</button>':'')+'</div>'}).join('')+'</div></div>'}
function umExportHTML(){var nk=recs('kunde').length,na=katalog().length;
  function b(v,t,s){return '<button type="button" class="btn" data-act="um-x" data-v="'+v+'">'+(I.download||'')+'<span>'+esc(t)+'<small>'+esc(s)+'</small></span></button>'}
  return '<div class="card"><h2>Daten hinausgeben</h2><p class="hint" style="margin:0 0 8px">Für Webshop, Kasse, Kalender und Adressbuch. Die Dateien landen im Ablageordner.</p><div class="umexp">'+
    b('kcsv','Kunden als Tabelle (CSV)',nk+' Kunden · für Excel und andere Programme')+b('vcf','Kunden als Adressbuch (vCard)','für Handy, Outlook, Apple, Thunderbird')+
    b('shopify','Artikel für Shopify (CSV)',na+' Artikel · kommen als Entwurf in den Shop')+b('woo','Artikel für WooCommerce (CSV)','kommen als Entwurf in den Shop')+
    b('kasse','Artikel für die Kasse (CSV)','Bezeichnung, Art.-Nr., Preis, Kategorie, MWST')+b('ics','Termine als Kalenderdatei (.ics)',hatSg()?'Servicegänge und Kalendereinträge, ab vor 30 Tagen':'Kalendereinträge, ab vor 30 Tagen')+
    '</div><p class="hint" style="margin:8px 0 0">E-Rechnungen (UBL) gibt es unter Rechnungen & Zahlungen › Schnittstellen.</p></div>'}
function umAutarkHTML(){return '<div class="card"><h2>Unabhängig arbeiten</h2><p class="hint" style="margin:0">Die App läuft auf Android, Windows und Mac. Die Daten bleiben verschlüsselt auf euren Geräten; abgeglichen wird direkt von Gerät zu Gerät oder über den eigenen Webspace (sync.php). Kein Abo, keine fremde Cloud, keine Werbung.</p></div>'}
function umSeiteHTML(){var h='<div class="admsub"><button type="button" class="btn admback" data-act="adm-back">'+I.back+(S.admDir?ADM_DIRS[S.admDir].t:'Admin')+'</button><div class="admcrumb"><h2>Umsteigen</h2></div></div><div class="umwrap">'+umFirmaBannerHTML();
  h+='<div class="card umhero"><h2>Von anderen Programmen umsteigen</h2><p class="hint" style="margin:0">Kunden, Artikel, Termine, offene Rechnungen und die Eröffnungsbilanz aus Excel, Outlook, bexio, Abacus, Sage, Winbiz, Shopify, WooCommerce oder der Kasse übernehmen. Als Datei, ohne Cloud und ohne Abo. Danach läuft alles hier: Aufträge, Termine, Rechnungen und Zahlungen.</p>'+
    umFlussSVG()+umDropHTML()+umMeldungHTML()+'<p class="hint" style="margin:8px 0 0">Zuerst kommt eine Vorschau. Übernommen wird erst, wenn du bestätigst; danach lässt sich alles rückgängig machen.</p></div>';
  h+=umZahlBoxHTML()+umAltopHTML()+umArtenHTML()+umExportHTML()+umUndoHTML()+umAutarkHTML();
  return h+'</div>'}

/* ---------- Admin: Kachel ganz vorne, eigene Seite ---------- */
if(typeof ADM_TOP!=='undefined'&&ADM_TOP.indexOf('umstieg')<0)ADM_TOP.unshift('umstieg');
if(typeof admTilesHTML==='function'){var admTilesHTMLV217=admTilesHTML;admTilesHTML=function(head,T){
  try{if(isAdmin()&&Array.isArray(T)&&!T.some(function(x){return x.id==='umstieg'})){var na=recs('altop').filter(function(r){return umAltOffen(r)>e4()&&r.faellig&&r.faellig<umHeute()}).length;
      T=[{id:'umstieg',t:'Umsteigen',ic:'umstieg',s:'Daten aus einem anderen Programm übernehmen',html:'',n:na||0}].concat(T)}}catch(e){}
  if(S.admSub==='umstieg'){S.admDir=neueFirma()?null:'dat';return head+umSeiteHTML()}
  var h=admTilesHTMLV217.call(this,head,T);
  if(neueFirma())try{h=h.replace(/<button type="button" class="admtile" data-act="adm-tile" data-t="umstieg">([\s\S]*?)<\/button>/,function(m,inner){return '<button type="button" class="admtile umtile" data-act="adm-tile" data-t="umstieg">'+inner+umMiniSVG()+'</button>'})}catch(e){}
  return h}}

/* ---------- Firmenangaben: Hinweis, Link, Rückfrage vor Kundendokumenten ---------- */
function firmaFehlt(){var s={};try{s=settings()}catch(e){return ''}var f=String(s.firma||'').trim();
  if(!f||/^muster ag$/i.test(f))return 'firma';
  if(/musterstrasse/i.test(String(s.adresse||''))||(String(s.kStrasse||'')==='Musterstrasse'&&String(s.kPlz||'')==='8000'))return 'adresse';
  return ''}
function umFirmaBannerHTML(){var w=firmaFehlt();if(!w)return '';var adm=isAdmin();
  return '<div class="note warn umfirma" role="alert"><span><b>'+(w==='firma'?'Firmenname fehlt.':'Firmenadresse fehlt.')+'</b> <span>Ohne Firmenname und Adresse tragen Rechnungen, Offerten und Rapporte keinen korrekten Absender.</span>'+(adm?'':' <span>Der Admin trägt die Angaben unter Admin › Firma › Firmenangaben ein.</span>')+'</span>'+
    (adm?'<button type="button" class="btn sm primary" data-act="um-firma">Firma eintragen</button>':'')+'</div>'}
if(typeof ADM_NOTIF!=='undefined'){ADM_NOTIF.push(function(){var w=isAdmin()?firmaFehlt():'';return w?[{lvl:'rot',t:w==='firma'?'Firmenname fehlt: Dokumente haben sonst keinen korrekten Absender':'Firmenadresse fehlt: Dokumente haben sonst keinen korrekten Absender',act:'um-firma',btn:'Firma eintragen'}]:[]});
  ADM_NOTIF.push(function(){if(!isAdmin())return [];var L=recs('altop').filter(function(r){return umAltOffen(r)>e4()&&r.faellig&&r.faellig<umHeute()});
    return L.length?[{lvl:'info',t:L.length+' überfällige Rechnungen aus dem alten Programm',act:'um-open',btn:'Ansehen'}]:[]})}
/* Ohne Firmenname: kein «David’s APP» als Absender auf Kundendokumenten */
firmaName=function(){try{var s=settings(),f=s&&String(s.firma||'').trim();if(f)return f}catch(e){}return ''};
var UM_KUNDENDOK={kv:1,eu:1,rechnung:1,teilrechnung:1,gutschrift:1,vz:1,gez:1,mahnung:1,servicerapport:1,infoblatt:1,zwischenbericht:1};
function umFirmaFrage(weiter){var adm=isAdmin(),w=firmaFehlt();
  openDialog('<h2>Firmenangaben fehlen</h2><p>'+(w==='firma'?'Der Firmenname ist noch nicht eingetragen.':'Die Firmenadresse ist noch die Musteradresse.')+' Das Dokument hätte keinen korrekten Absender.</p>'+
    (adm?'':'<p class="hint">Der Admin trägt die Angaben unter Admin › Firma › Firmenangaben ein.</p>')+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button>'+(adm?'<button class="btn" data-act="um-firma">Firma eintragen</button>':'')+'<button class="btn primary" id="umFirmaTrotz">Trotzdem erstellen</button></div>',{center:true});
  var b=document.getElementById('umFirmaTrotz');if(b)b.addEventListener('click',function(){UM.firmaOk=true;closeDialog();weiter()})}
if(typeof docCreate==='function'){var docCreateV217=docCreate;docCreate=function(a,typ,e,download,opt){var self=this,args=arguments;
  if(!download||(opt&&opt.silent)||!UM_KUNDENDOK[typ]||UM.firmaOk||!firmaFehlt())return docCreateV217.apply(self,args);
  return new Promise(function(res){umFirmaFrage(function(){Promise.resolve(docCreateV217.apply(self,args)).then(res,function(){res(null)})})})}}
if(typeof docMailDialog==='function'){var docMailDialogV217=docMailDialog;docMailDialog=function(){var self=this,args=arguments;
  if(UM.firmaOk||!firmaFehlt())return docMailDialogV217.apply(self,args);umFirmaFrage(function(){docMailDialogV217.apply(self,args)})}}

/* ---------- Heute: Hinweis Firma und Karte «Umsteigen» für neue Teams ---------- */
function umHeuteHTML(){if(!isAdmin()||lsGet(UM_HEUTE_K))return '';if(recs('kunde').length>=15&&recs('auftrag').length>=5)return '';
  return '<div class="card umheute"><h2>Von einem anderen Programm umsteigen?</h2><p class="hint" style="margin:0">Kunden, Artikel, Termine und offene Rechnungen aus Excel, Outlook, bexio, Shopify oder der Kasse übernehmen. Mit Vorschau und rückgängig machbar.</p>'+
    umFlussSVG()+'<div class="actions"><button type="button" class="btn primary" data-act="um-open">'+I.umstieg+'Daten übernehmen</button><button type="button" class="btn ghost" data-act="um-heute-weg">Nicht mehr zeigen</button></div></div>'}
if(typeof dashHTML==='function'){var dashHTMLV217=dashHTML;dashHTML=function(){var h=dashHTMLV217.apply(this,arguments);try{h=(isAdmin()?umFirmaBannerHTML():'')+umHeuteHTML()+h}catch(e){}return h}}
/* Erster Start: Hinweis beim Gründen eines Teams */
if(typeof oeffNeuTeamHTML==='function'){var oeffNeuTeamHTMLV217=oeffNeuTeamHTML;oeffNeuTeamHTML=function(){return oeffNeuTeamHTMLV217.apply(this,arguments)+'<p class="hint" style="margin:6px 0 0">Kommst du von einem anderen Programm? Kunden, Artikel, Termine und offene Rechnungen lassen sich danach unter Admin › Umsteigen übernehmen.</p>'}}

/* ---------- Klicks, Auswahl, Ziehen und Ablegen ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="um-"]');if(!b||b.disabled)return;var act=b.getAttribute('data-act');
  ev.preventDefault();ev.stopPropagation();
  if(act==='um-open'){closeDialog();umAdminSeite('umstieg',null)}
  else if(act==='um-firma'){closeDialog();if(isAdmin()&&typeof firmaDialog==='function'){FD=null;firmaDialog()}else umAdminSeite('firma','fin')}
  else if(act==='um-heute-weg'){lsSet(UM_HEUTE_K,'1');stay();toast('Ausgeblendet. Umsteigen bleibt im Admin ganz vorne.')}
  else if(act==='um-datei'){var fi=document.getElementById('umFile');if(fi)fi.click()}
  else if(act==='um-art'){closeDialog();umArtWahl(UM.d&&UM.d.art)}
  else if(act==='um-art-ok'){var d=UM.d;if(!d)return;closeDialog();var a=b.getAttribute('data-v');
    if(a==='zahlungen'){umAlsZahlungen(d.H,d.R,d.datei);UM.d=null;return}d.art=a;d.map=(d.M&&d.M[a])||umAutoMap(a,d.H);umVorschau()}
  else if(act==='um-go')umGo();
  else if(act==='um-undo'){var id=b.getAttribute('data-id'),e=umUndoListe().filter(function(x){return x.id===id})[0];if(!e)return;
    var r1=Store.cases.get('katalog'),geaendert=e.typ==='artikel'&&r1&&e.nach&&r1.updatedAt>e.nach+1000;
    confirmDialog('Übernahme rückgängig machen?',esc(umUndoName(e)+' · '+(e.n||0))+'<br>'+esc(fmtStamp(e.at))+(e.datei?' · <span class="notr">«'+esc(e.datei)+'»</span>':'')+'<br>'+(e.typ==='artikel'?esc(geaendert?'Der Katalog wurde seither geändert. Er wird trotzdem auf den Stand vor der Übernahme zurückgesetzt.':'Der Katalog kommt auf den Stand vor der Übernahme zurück.'):esc('Was inzwischen verwendet oder geändert wurde, bleibt erhalten.')),'Rückgängig',function(){umUndo(id)})}
  else if(act==='um-x')umExport(b.getAttribute('data-v'));
  else if(act==='um-op-bez')umOpBezahlt(b.getAttribute('data-id'));
  else if(act==='um-op-bez-ok')umOpBezahltOk(b.getAttribute('data-id'));
  else if(act==='um-op-alle'){UM.alleOp=!UM.alleOp;stay()}
  else if(act==='um-eroeff')umEroeffOeffnen();
  else if(act==='um-eroeff-weg'){UM.eroeff=null;stay()}},true);
document.addEventListener('change',function(ev){var t=ev.target;if(!t)return;
  if(t.id==='umFile'){var f=t.files&&t.files[0];t.value='';if(f)umDatei(f);return}
  if(t.id==='umAlt'&&UM.d){UM.d.opt.alt=!!t.checked;umVorschauNeu();return}
  if(t.getAttribute&&t.getAttribute('data-um-col')!=null&&UM.d&&UM.d.map){UM.d.map[+t.getAttribute('data-um-col')]=t.value;umVorschauNeu()}});
['dragenter','dragover'].forEach(function(n){document.addEventListener(n,function(ev){var z=ev.target&&ev.target.closest&&ev.target.closest('#umDrop');if(!z)return;ev.preventDefault();z.classList.add('over')})});
document.addEventListener('dragleave',function(ev){var z=ev.target&&ev.target.closest&&ev.target.closest('#umDrop');if(z&&!z.contains(ev.relatedTarget))z.classList.remove('over')});
document.addEventListener('drop',function(ev){var z=ev.target&&ev.target.closest&&ev.target.closest('#umDrop');if(!z)return;ev.preventDefault();z.classList.remove('over');var f=ev.dataTransfer&&ev.dataTransfer.files&&ev.dataTransfer.files[0];if(f)umDatei(f)});

