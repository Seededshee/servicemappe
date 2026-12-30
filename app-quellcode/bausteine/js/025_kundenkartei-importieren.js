/* ---------- Kundenkartei importieren (Admin) ----------
   Gängige Formate: CSV, Excel (.xlsx/.xls), vCard (.vcf), tab-getrennt. Spalten werden erkannt und lassen sich zuordnen.
   Neue Kunden werden mit Admin-Unterschrift angelegt. Mögliche Doppel werden gemeldet. */
var KIMP={rows:null,headers:null,map:null,file:''};
var KIMP_FELDER=[['','– nicht übernehmen –'],['anrede','Anrede'],['vorname','Vorname'],['nachname','Nachname'],['firma','Firma'],['strasse','Strasse und Nr.'],['plz','PLZ'],['ort','Ort'],['mobil','Handy'],['festnetz','Festnetz'],['email','E-Mail'],['kundenNr','Kunden-Nr.'],['sprache','Sprache (de/en)'],['_name','Name (Vor- und Nachname zusammen)'],['_notiz','Notiz / Bemerkung']];
var KIMP_HINT={anrede:['anrede','anr"ede','titel','salut'],vorname:['vorname','first','prénom','prenom'],nachname:['nachname','name','last','nom','familienname'],firma:['firma','company','unternehmen','geschäft'],strasse:['strasse','straße','street','adresse','address'],plz:['plz','postleitzahl','zip','npa','code postal'],ort:['ort','stadt','city','lieu','gemeinde'],mobil:['mobil','handy','natel','mobile','cell'],festnetz:['festnetz','telefon','tel','phone','telefonnummer'],email:['email','e-mail','mail','courriel'],kundenNr:['kundennr','kunden-nr','kundennummer','nr','id','customer'],sprache:['sprache','language','langue']};
function kImportDialog(){
  if(!isAdmin())return;
  openDialog('<h2>Kundenkartei importieren</h2><p>Datei mit Kundendaten wählen. Erkannt werden CSV, Excel (.xlsx), vCard (.vcf) und tab-getrennte Dateien. Im nächsten Schritt lassen sich die Spalten zuordnen.</p>'+
    '<div class="menu"><button data-act="kimp-file">'+I.upload+'<div>Datei wählen<span>CSV · Excel · vCard</span></div></button></div>'+
    '<input type="file" id="kImpFile" accept=".csv,.tsv,.txt,.xlsx,.xls,.vcf,text/csv,text/vcard" hidden>'+
    '<p class="hint" style="margin:10px 0 0">Erste Zeile: Überschriften wie Vorname, Nachname.'+qh('Eigene Listen: erste Zeile mit Überschriften (Vorname, Nachname, Strasse, PLZ, Ort, Handy, E-Mail …). Die Zuordnung lässt sich anpassen.')+'</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>',{wide:true});
  $('#kImpFile').onchange=function(){var f=this.files&&this.files[0];this.value='';if(f)kImportRead(f)};
}
async function kImportRead(file){
  KIMP={rows:null,headers:null,map:null,file:file.name};
  var nm=file.name.toLowerCase();
  try{
    if(/\.vcf$/.test(nm)){var rows=vcardParse(sbDecode(new Uint8Array(await file.arrayBuffer())));if(!rows.length)throw 0;KIMP.rows=rows;KIMP.headers=null;kImportVcardConfirm(rows);return}
    if(/\.xlsx?$/.test(nm)){var aoa=await xlsxReadFirstSheet(await file.arrayBuffer());if(aoa&&aoa.length){kImportTable(aoa);return}toast('Diese Excel-Datei liess sich nicht lesen. Bitte in Excel über „Speichern unter“ als CSV speichern und die CSV-Datei wählen.');return}
    var txt=sbDecode(new Uint8Array(await file.arrayBuffer()));kImportTable(csvParse(txt));
  }catch(e){toast('Die Datei liess sich nicht lesen.')}
}
/* Minimaler Excel-Leser: erste Tabelle aus einer .xlsx (ZIP mit XML). Nur zum Import von Kundenlisten. */
async function xlsxReadFirstSheet(buf){
  try{
    var files=await unzipEntries(new Uint8Array(buf));
    function txt(name){var f=files[name];return f?new TextDecoder().decode(f):''}
    var shared=[],ss=txt('xl/sharedStrings.xml');
    if(ss){ss.replace(/<si>([\s\S]*?)<\/si>/g,function(_,inner){var s2='';inner.replace(/<t[^>]*>([\s\S]*?)<\/t>/g,function(__,t){s2+=t});shared.push(xmlUnesc(s2));return ''})}
    var sheetName=Object.keys(files).filter(function(n){return /^xl\/worksheets\/sheet\d+\.xml$/.test(n)}).sort()[0];
    var xml=txt(sheetName);if(!xml)return null;var rows=[];
    xml.replace(/<row[^>]*>([\s\S]*?)<\/row>/g,function(_,rc){var cells=[];
      rc.replace(/<c([^>]*)>([\s\S]*?)<\/c>/g,function(m,attr,inner){var ref=(/r="([A-Z]+)\d+"/.exec(attr)||[])[1],col=colNum(ref),typ=(/t="([^"]+)"/.exec(attr)||[])[1],v='';
        var vm=/<v>([\s\S]*?)<\/v>/.exec(inner);if(vm)v=vm[1];var im=/<t[^>]*>([\s\S]*?)<\/t>/.exec(inner);if(typ==='inlineStr'&&im)v=im[1];
        if(typ==='s')v=shared[+v]||'';else v=xmlUnesc(v);if(col!=null)cells[col]=v;return ''});
      rows.push(cells);return ''});
    for(var i=0;i<rows.length;i++)for(var j=0;j<rows[i].length;j++)if(rows[i][j]==null)rows[i][j]='';
    return rows.filter(function(r){return r.some(function(x){return String(x).trim()})});
  }catch(e){console.error(e);return null}
}
function colNum(ref){if(!ref)return null;var n=0;for(var i=0;i<ref.length;i++)n=n*26+(ref.charCodeAt(i)-64);return n-1}
function xmlUnesc(s){return String(s).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&')}
async function unzipEntries(u8){
  var out={},dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),i=0;
  function u16(o){return dv.getUint16(o,true)}function u32(o){return dv.getUint32(o,true)}
  while(i+30<=u8.length&&u32(i)===0x04034b50){
    var flag=u16(i+6),method=u16(i+8),comp=u32(i+18),nameLen=u16(i+26),extraLen=u16(i+28);
    if(flag&0x08)break;
    var name=new TextDecoder().decode(u8.subarray(i+30,i+30+nameLen)),dataStart=i+30+nameLen+extraLen,raw=u8.subarray(dataStart,dataStart+comp);
    try{if(method===0)out[name]=raw.slice();else if(method===8)out[name]=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}catch(e){}
    i=dataStart+comp;
  }
  return out;
}
function csvParse(txt){
  txt=txt.replace(/^\ufeff/,'');var delim=((txt.split('\n')[0].match(/;/g)||[]).length>(txt.split('\n')[0].match(/,/g)||[]).length)?';':((txt.indexOf('\t')>=0&&txt.indexOf(',')<0)?'\t':',');
  var rows=[],row=[],cur='',q=false;
  for(var i=0;i<txt.length;i++){var c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
    else{if(c==='"')q=true;else if(c===delim){row.push(cur);cur=''}else if(c==='\n'){row.push(cur);rows.push(row);row=[];cur=''}else if(c==='\r'){}else cur+=c}}
  if(cur!==''||row.length){row.push(cur);rows.push(row)}
  return rows.filter(function(r){return r.some(function(x){return String(x).trim()})});
}
function kImportTable(aoa){
  if(!aoa||aoa.length<2){toast('Die Datei enthält keine Zeilen.');return}
  KIMP.headers=aoa[0].map(function(h){return String(h||'').trim()});KIMP.rows=aoa.slice(1);
  KIMP.map=KIMP.headers.map(function(h){var l=h.toLowerCase().replace(/[^a-zäöü]/g,'');for(var f in KIMP_HINT){if(KIMP_HINT[f].some(function(k){return l.indexOf(k.replace(/[^a-zäöü]/g,''))>=0}))return f}return ''});
  kImportMapDialog();
}
function kImportMapDialog(){
  var H=KIMP.headers,ex=KIMP.rows.slice(0,3);
  var h='<h2>Spalten zuordnen</h2><p>'+KIMP.rows.length+' Zeilen aus «'+esc(KIMP.file)+'». Jeder Spalte das passende Feld zuordnen. Nicht zugeordnete Spalten werden übersprungen.</p><div class="tablewrap"><table class="mini"><thead><tr><th>Spalte</th><th>Beispiel</th><th>Feld</th></tr></thead><tbody>';
  H.forEach(function(col,i){h+='<tr><td data-l="Spalte"><b>'+esc(col||('Spalte '+(i+1)))+'</b></td><td data-l="Beispiel" class="hint">'+esc(ex.map(function(r){return r[i]}).filter(function(x){return String(x||'').trim()}).slice(0,2).join(' · ')||'–')+'</td>'+
    '<td data-l="Feld"><select data-kimp="'+i+'">'+KIMP_FELDER.map(function(f){return '<option value="'+f[0]+'"'+(KIMP.map[i]===f[0]?' selected':'')+'>'+f[1]+'</option>'}).join('')+'</select></td></tr>'});
  h+='</tbody></table></div><p class="err" id="kImpErr"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="kimp-go">Kunden prüfen und importieren ('+KIMP.rows.length+')</button></div>';
  openDialog(h,{wide:true});
}
function vcardParse(txt){
  var cards=txt.split(/BEGIN:VCARD/i).slice(1),out=[];
  cards.forEach(function(c){var o={},mail=[],tel=[];
    c.split(/\r?\n/).forEach(function(line){
      var m=/^([^:;]+)(;[^:]*)?:(.*)$/.exec(line);if(!m)return;var key=m[1].toUpperCase(),par=(m[2]||'').toUpperCase(),val=m[3].trim();
      if(key==='N'){var p=val.split(';');o.nachname=p[0]||'';o.vorname=p[1]||''}
      else if(key==='FN'&&!o.nachname&&!o.vorname){o._fn=val}
      else if(key==='ORG')o.firma=val.split(';')[0];
      else if(key==='EMAIL')mail.push(val);
      else if(key==='TEL'){if(/CELL|MOBILE/.test(par))o.mobil=val;else tel.push(val)}
      else if(key==='ADR'){var a=val.split(';');o.strasse=(a[2]||'').trim();o.plz=(a[5]||'').trim();o.ort=(a[3]||'').trim()}});
    o.email=mail[0]||'';if(mail.length>1)o.mails=mxRein(mail.slice(1).map(function(a){return {a:a,w:''}}));if(!o.mobil&&tel.length)o.festnetz=tel[0];else if(tel.length)o.festnetz=tel[0];
    if(o._fn&&!o.vorname&&!o.nachname){var parts=o._fn.split(' ');o.nachname=parts.pop()||'';o.vorname=parts.join(' ')}delete o._fn;
    if(o.vorname||o.nachname||o.firma)out.push(o)});
  return out;
}
function kImportVcardConfirm(rows){
  openDialog('<h2>vCard importieren</h2><p>'+rows.length+' Kontakte aus «'+esc(KIMP.file)+'» erkannt. Name, Firma, Adresse, E-Mail und Telefon werden übernommen.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="kimp-vgo">Kunden importieren ('+rows.length+')</button></div>',{center:true});
}
function kImportCollect(){
  if(KIMP.headers){ /* Tabelle mit Zuordnung */
    var map=KIMP.map;$$('[data-kimp]').forEach(function(sel){map[+sel.dataset.kimp]=sel.value});
    return KIMP.rows.map(function(r){var o={};map.forEach(function(f,i){if(!f)return;var v=String(r[i]==null?'':r[i]).trim();if(!v)return;
      if(f==='_name'){var p=v.split(/\s+/);o.nachname=p.pop()||'';o.vorname=p.join(' ')}
      else if(f==='_notiz')o.notiz=(o.notiz?o.notiz+' ':'')+v;
      else if(f==='sprache')o.sprache=/^(en|eng)/i.test(v)?'en':/^(fr|franz)/i.test(v)?'fr':/^(it|ital)/i.test(v)?'it':/^(ru|russ|рус)/i.test(v)?'ru':/^(fi|finn|suomi)/i.test(v)?'fi':/^(hr|kroat|hrvat)/i.test(v)?'hr':/^(tr|türk|turk)/i.test(v)?'tr':/^(es|span|espa)/i.test(v)?'es':/^(nl|nieder|neder|dutch|holl)/i.test(v)?'nl':/^(ha|hausa)/i.test(v)?'ha':/^(yo|yoruba|yorùbá)/i.test(v)?'yo':/^(ig|igbo)/i.test(v)?'ig':/^(ar|arab|عرب)/i.test(v)?'ar':/^(hi|hindi|हिन)/i.test(v)?'hi':/^(pl|poln|polsk)/i.test(v)?'pl':/^(tl|fil|tagal|filip)/i.test(v)?'tl':/^(zh|chin|中文)/i.test(v)?'zh':/^(fa|pers|farsi|فارسی|dari|دری)/i.test(v)?'fa':/^(sv|schwed|swed|svensk)/i.test(v)?'sv':/^(nb|no$|nor|norw|norsk|bokm)/i.test(v)?'nb':/^(is$|isl|icel|island|íslensk)/i.test(v)?'is':/^(cs$|cz|tschech|czech|česk|češ)/i.test(v)?'cs':/^(sk$|slowak|slovak|slovenč|slovensk[ýyáé])/i.test(v)?'sk':/^(sl$|slowen|slovenian|slovenšč|slovensk[iao])/i.test(v)?'sl':/^(mk$|mazedon|macedon|makedon|македон)/i.test(v)?'mk':/^(ja$|jap|日本)/i.test(v)?'ja':/^(th$|thai|ไทย)/i.test(v)?'th':/^(af$|afr)/i.test(v)?'af':/^(zu$|zul|isizul)/i.test(v)?'zu':/^(st$|sot|sesot|süd-?sot|southern sot)/i.test(v)?'st':/^(xh|isixh)/i.test(v)?'xh':'de';
      else o[f]=v});return o}).filter(function(o){return o.vorname||o.nachname||o.firma});
  }
  return KIMP.rows; /* vCard */
}
async function kImportGo(){
  var list=kImportCollect();if(!list.length){var e=$('#kImpErr');if(e)e.textContent='Keine übernehmbaren Zeilen. Bitte mindestens Name oder Firma zuordnen.';return}
  var neu=0,dup=0,dupList=[];
  for(var i=0;i<list.length;i++){var o=list[i];
    o.mobil=o.mobil?telFmt(telNat(o.mobil)):'';o.festnetz=o.festnetz?telFmt(telNat(o.festnetz)):'';
    var m=kundeMatches(o,null);if(m.length){dup++;if(dupList.length<8)dupList.push(kName(o)||o.firma);continue}
    var k=newRec('kunde',o);if(k.mobil||k.festnetz)kTelSync(k);await signKunde(k);touch(k,{now:true});neu++;
  }
  await usersToMeta?void 0:0;audit('Kundenkartei importiert: '+neu+' neu'+(dup?', '+dup+' Doppel übersprungen':'')+' ('+KIMP.file+')');
  closeDialog();if(S.tab==='admin'||S.view==='home')render();
  toast(neu+' Kunden importiert'+(dup?', '+dup+' mögliche Doppel übersprungen':''));
  if(dup)setTimeout(function(){openDialog('<h2>Import abgeschlossen</h2><p><b>'+neu+'</b> neue Kunden übernommen.</p><p>'+dup+' Zeilen sahen wie bereits vorhandene Kunden aus und wurden übersprungen'+(dupList.length?': '+esc(dupList.join(', '))+(dup>dupList.length?' …':''):'')+'. Doppelte lassen sich bei Bedarf einzeln anlegen oder beim Kunden zusammenführen.</p><div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>',{center:true})},400);
}

/* ---------- Sicherheits-Merkblatt als PDF (nur Admin) ----------
   Fasst Anmeldung, Abgleich, Schutzmechanismen und Risiken zusammen, damit die Funktionsweise nicht vergessen geht. */
async function buildSicherheitsPdf(){
  var o=await reportDoc('de'),st=settings();
  function abs(t){o.need(26);o.text(t.toUpperCase(),inRtl()?o.R:o.L,8,false,o.grey,inRtl());o.y-=4;o.page.drawLine({start:{x:o.L,y:o.y},end:{x:o.R,y:o.y},thickness:0.6,color:PDFLib.rgb(0.055,0.373,0.412)});o.y-=14}
  function p(t){o.para(t,9.5,{lh:13.5})}
  function bullets(arr){arr.forEach(function(t){var n=pdfWrap(o.helv,o.clean(t),9.5,o.R-o.L-14).length;o.need(Math.min(n,3)*13.2+6);o.page.drawText('•',{x:inRtl()?o.R-o.helvB.widthOfTextAtSize('•',9.5):o.L,y:o.y,size:9.5,font:o.helvB,color:o.ink});o.para(t,9.5,{x:inRtl()?o.L:o.L+14,w:o.R-o.L-14,lh:13})})}
  o.head('SICHERHEIT, ABGLEICH, SPEZIALFUNKTIONEN','Internes Merkblatt für den Admin · '+fmtStamp(Date.now()));
  p('Dieses Merkblatt beschreibt, wie Anmeldung, Abgleich und die Schutzmechanismen der Anwendung «David’s APP» funktionieren. Nur für den internen Gebrauch. Bitte vertraulich behandeln und nicht zusammen mit der App weitergeben.');
  o.y-=6;
  /* Wichtiger Hinweis: fett, rot, umrandet */
  (function(){
    var txt='Admingeräte 1 und 2 müssen sich regelmässig miteinander abgleichen, ansonsten können Daten verloren gehen.',
      sz=11.5,lh=15.5,pad=10,red=PDFLib.rgb(0.8,0.05,0.05),
      lines=pdfWrap(o.helvB,o.clean(txt),sz,o.R-o.L-2*pad-2);
    o.need(lines.length*lh+2*pad+20);
    var top=o.y,y0=top-pad-sz*0.8,bot=y0-(lines.length-1)*lh-sz*0.3-pad;
    o.page.drawRectangle({x:o.L,y:bot,width:o.R-o.L,height:top-bot,borderColor:red,borderWidth:2});
    lines.forEach(function(l,i){o.page.drawText(l,{x:arX(l,o.L+pad+1,o.R-o.L-2*pad-2,o.helvB,sz),y:y0-i*lh,size:sz,font:o.helvB,color:red})});
    o.y=bot-16;
  })();
  abs('Konten und Anmeldung');
  bullets([
    'Jede Person meldet sich mit ihrem Namen und einem eigenen Passwort an. Für Verwaltungsaufgaben gibt es das separate Konto «Admin».',
    'Wer das Team gründet, wird Admin, und dieses Gerät ist Gerät 1. Weitere Geräte kommen mit einem Backup oder dem QR-Code dazu. Neue Personen legt der Admin an, oder sie nehmen sich mit dem Generalschlüssel selbst auf («Neuer Mitarbeiter»).',
    'Passwortregeln: mindestens 8 Zeichen, ein Grossbuchstabe, ein Sonderzeichen. Das Passwort wird nie gespeichert; gespeichert wird nur eine damit verschlüsselte Form des Teamschlüssels.',
    'Jedes Konto bekommt beim Einrichten einen Wiederherstellungscode. Damit setzt die Person ein vergessenes Passwort selbst zurück; ohne Code macht es der Admin. Jeder Code gilt nur einmal. Der Code des Admins öffnet auch Backups, solange das Team keine eigenen Codes hat.',
    'Nach fünf Fehlversuchen wächst die Wartezeit (30 Sekunden bis 15 Minuten), auch über einen Neustart hinweg.']);
  abs('Verschlüsselung und Abgleich');
  bullets([
    'Ein Team teilt einen zufälligen Teamschlüssel. Daraus entstehen die Schlüssel für den Speicher auf dem Gerät, den Abgleich und Exportdateien. Darum klappt der Abgleich unabhängig davon, wer welches Passwort hat.',
    'Alle Daten sind Ende zu Ende verschlüsselt (AES-GCM). Ohne ein gültiges Konto des Teams lässt sich nichts lesen.',
    'Abgeglichen wird über den eigenen Webspace (sync.php), mit einer verschlüsselten Datei oder mit QR-Codes. Datei und QR-Code brauchen kein Internet: Ein Gerät sendet, das andere empfängt, danach umgekehrt.',
    'Gesendet werden jeweils nur die Änderungen seit dem letzten bestätigten Versand an das betreffende Gerät. Pro Datensatz gewinnt die neuere Fassung.',
    'Die Abgleich-Datei und die QR-Codes sind verschlüsselt und nur für Geräte desselben Teams lesbar.']);
  abs('Schutz gegen veränderte Software (Admin-Unterschrift)');
  bullets([
    'Sicherheitsrelevante Entscheide des Admins sind digital unterschrieben: Benutzer anlegen, sperren oder löschen, Freigaben, Kundenfreigaben, Löschungen sowie MWST und Absenderangaben.',
    'Der Signierschlüssel des Admins ist mit dem Admin-Passwort verschlüsselt und steht nirgends im Klartext. Ohne das Admin-Passwort lässt sich keine gültige Unterschrift erzeugen.',
    'Jedes Gerät prüft beim Abgleich jede dieser Unterschriften. Fehlt sie oder ist sie falsch, wird der Eintrag nicht übernommen. Oben erscheint dann eine rote Warnung, und das Ereignis steht im Protokoll.',
    'So kann eine veränderte Kopie der Software keine gefälschten Admin-Entscheide in die echten Geräte bringen.']);
  abs('Kunden und Aufträge');
  bullets([
    'Jeder Benutzer kann Kunden neu anlegen. Änderungen an Kunden gelten sofort für alle Aufträge dieses Kunden.',
    'Abgeschlossene Aufträge brauchen keine Freigabe des Admins: Die Rechnung kann gleich danach erstellt und verschickt werden. Lehrlinge sehen sie nur an und können sie weder verschicken noch verbuchen.']);
  abs('Zeitsperre');
  bullets([
    'In der freien Ausgabe ist die Zeitsperre ausgeschaltet: Die App löscht nie von selbst Daten.',
    'Wer sie braucht, schaltet sie pro Gerät ein (Speicherwert servicemappe.lzWin mit 7, 14, 30 oder 60 Tagen, siehe README im Repository). Dann wird ein Gerät, das länger als diese Frist nicht mit einem Admin-Gerät abgeglichen wurde, unbrauchbar: Es löscht seine Schlüssel, die Daten sind dann nicht mehr lesbar.',
    'Mit eingeschalteter Zeitsperre warnt das Gerät ab fünf Tagen vor Ablauf täglich. Verlängert wird die Frist nur durch Abgleich mit einem Admin-Gerät.']);
  abs('Was den Schutz nicht aushebelt, und wo die Grenzen liegen');
  bullets([
    'Ein Passwortwechsel ändert nichts an Teamschlüssel, Abgleich oder Zeitsperre.',
    'Wer ein gültiges Konto des Teams hat, kann die Daten lesen. Das zu verhindern ginge nur mit einem zentralen Server.',
    'Ohne Backup und ohne weiteres Gerät sind verlorene Daten verloren. Darum regelmässig abgleichen und als Admin ab und zu ein Backup erstellen (Backup_….json).',
    'Admin-Passwort, Generalschlüssel und Wiederherstellungsschlüssel gehören nicht in fremde Hände.']);
  abs('Im Alltag wichtig');
  bullets([
    'Regelmässig abgleichen, mindestens alle zwei bis drei Wochen pro Gerät.',
    'Wiederherstellungscodes sicher aufbewahren (ausgedruckt im Büro oder im Passwort-Manager).',
    'Als Admin regelmässig ein Backup erstellen (Backup_….json) und getrennt vom Gerät aufbewahren.',
    'Gerät 1 und Gerät 2 erstellen alle 2 Monate von selbst ein Extra-Backup im Download-Ordner (Backup-Extra_….json). Diese Datei an einen anderen Ort kopieren, zum Beispiel auf einen USB-Stick.',
    'Verlorenes Gerät: Die Daten darauf sind verschlüsselt. Wer über den eigenen Webspace abgleicht, erzeugt unter Admin › Abgleich & Geräte einen neuen Zugangscode, lädt die sync.php neu hoch und gleicht die übrigen Geräte ab. Das verlorene Gerät bekommt dann nichts mehr.']);
  abs('App-Update (neue Version installieren)');
  bullets([
    'Eine neue Version wird in der App installiert: Einstellungen → App-Version → «Neue Version installieren». Am Computer (Chrome, Edge) ersetzt die App dabei ihre eigene Datei. Die Desktop-Verknüpfung bleibt gültig, und weil die Datei am gleichen Ort bleibt, bleiben auch die Daten.',
    'Auf Handy und Tablet (und in Browsern, die keine Dateien überschreiben dürfen) speichert die App die neue Version im Browser-Speicher und startet beim nächsten Öffnen daraus. Die App-Datei auf dem Gerät bleibt dabei unverändert. Wird sie später von Hand durch eine neuere ersetzt, gilt automatisch die neuere.',
    'Vor dem Installieren prüft die App die neue Datei: App-Kennung, Versionsnummer, Vollständigkeit und Prüfsumme (SHA-256). Eine beschädigte oder nachträglich veränderte Datei wird abgelehnt.',
    'Ab 1.77 ist jede Version vom Herausgeber unterschrieben. Installiert wird nur eine Version mit gültiger Unterschrift. Wählt jemand eine fremde Version (vollständig, Prüfsumme stimmt, aber nicht unterschrieben), sperrt die App das Gerät: Zugangsdaten und Daten auf dem Gerät werden gelöscht, anmelden geht nicht mehr. Vorher gehen die eigenen Änderungen, wenn möglich, an den Server. Dasselbe beim Start einer fremden gespeicherten Version. Wieder einrichten nur mit «Gerät zurücksetzen» und Backup oder QR-Code.',
    'Neue Versionen kommen mit dem Abgleich (über den Server oder per Datei). Das empfangende Gerät prüft die Unterschrift und fragt «Installieren?», auch bei Lehrlingen. Eine fremde Version wird dort verworfen und im Protokoll vermerkt.',
    'Der Update-PIN ist freiwillig: Wer einen festgelegt hat (Einstellungen → Mein Profil → «Update-PIN festlegen», dafür braucht es das eigene Passwort), gibt ihn beim Installieren von Hand ein. Der PIN steht nirgends in der App-Datei und wird hier nicht gedruckt. Nach fünf Fehlversuchen wartet die App mit jedem weiteren Versuch länger.',
    'Am Computer legt die App vor dem Update eine Kopie der bisherigen Version in den Download-Ordner, prüft danach die neue Datei und stellt bei einem Fehler die alte wieder her. Startet eine gespeicherte Version nicht, läuft wieder die der App-Datei.',
    'Direkt ersetzen können Chrome und Edge, Brave nur mit eingeschalteter «File System Access API». In allen anderen Browsern installiert die App im Browser-Speicher oder zeigt, wie die Datei von Hand ersetzt wird: gleicher Ordner, gleicher Name.',
    'Grenze: Wer am Computer die App-Datei direkt im Datei-Explorer austauschen kann, umgeht die Prüfung. Auf Handy und Tablet startet eine gespeicherte Version nur mit gültiger Unterschrift. Den Firmenschlüssel (servicemappe-release.p12, auch für die APK) nie weitergeben und nie ohne Übergang wechseln.']);
  abs('Sicherheits-Codes (von Hand eintragen)');
  p('Diese Codes sind in der App nur als Prüfwert (Hash) gespeichert, nie im Klartext – sie lassen sich hier nicht automatisch eindrucken. Trage die notierten Codes von Hand ein und bewahre dieses Blatt vertraulich und getrennt von den Geräten auf.');
  function codeline(name){o.need(30);o.text(name,inRtl()?o.R:o.L,9.5,true,null,inRtl());o.y-=12;for(var ci=1;ci<arguments.length;ci++)o.para(arguments[ci],8.8,{lh:12});o.need(16);o.page.drawText(o.clean('Code: ______________________________'),{x:o.L,y:o.y,size:9.5,font:o.helv,color:o.ink});o.y-=20}
  codeline('Generalschlüssel (20 Zeichen, Buchstaben und Ziffern)','Neue Person: Anmeldeseite › «Neuer Mitarbeiter». Sie wählt ihr Passwort selbst und bekommt keine Admin-Rechte (einmal freischalten unter Admin › Abgleich & Geräte).','Notfall des Admins: Anmeldeseite › «Passwort vergessen?» › «Notfall mit Generalschlüssel». Nötig sind beide Schlüssel, der Generalschlüssel und der Wiederherstellungsschlüssel. Voraussetzung: Sie wurden einmal unter Einstellungen › Mein Profil › «Generalschlüssel hinterlegen» gespeichert und mit allen Geräten abgeglichen. Die Daten bleiben.','Auf einem leeren Gerät richtet der Generalschlüssel keinen Admin ein. Dafür braucht es ein Backup oder den QR-Code.','Neu erzeugen: Admin › Codes, immer beide Schlüssel zusammen. Kennung und Datum mit notieren.');
  codeline('Wiederherstellungsschlüssel (16 Ziffern)','Eingabe: Startseite → «Aus Backup wiederherstellen», gesperrtes Gerät, Notfall Schritt 2, Inhaberprotokoll, Notfall der Bilanz. Neu erzeugen: Admin › Codes, zusammen mit dem Generalschlüssel. Ältere Backups öffnen nur mit dem Schlüssel, der beim Erstellen galt.');
  codeline('Löschcode (16 Ziffern)','Löscht nach einer Rückfrage alle Daten auf diesem Gerät. Ein Backup oder der Abgleich bringt sie zurück. Eingabe: auf der Anmeldeseite 20-mal schnell auf die Zeile «Version» tippen, dann den Code.');
  codeline('Schein-Löschcode (16 Zeichen)','Falls jemand dich zwingt: gleiche Eingabe wie der Löschcode oder im Feld «Generalschlüssel». Löscht alle Daten auf diesem Gerät sofort und ohne Rückfrage; die App sieht danach aus wie neu.');
  codeline('Schein-Geräteschlüssel (16 Zeichen)','Falls jemand dich zwingt, ein Gerät 1 oder 2 einzurichten: gleiche Eingabe. Die Auswahl erscheint wie echt, das Gerät bleibt aber, was es war.');
  merkblatt181(o,abs,p,bullets);
  merkblattSpezial(o,abs,p,bullets);
  o.footer('Internes Sicherheits-Merkblatt. Vertraulich. Erstellt '+fmtStamp(Date.now())+'.');
  o.doc.setTitle('Sicherheit und Abgleich – Merkblatt');o.doc.setAuthor(firmaName());
  return await o.doc.save();
}
async function sicherheitsPdf(){
  try{var bytes=await buildSicherheitsPdf();await saveFile(fnJoin('SIC',fnD())+'.pdf',new Blob([bytes],{type:'application/pdf'}));audit('Sicherheits-Merkblatt erstellt');toast('Merkblatt erstellt')}
  catch(e){console.error(e);toast('Das Merkblatt liess sich nicht erstellen.')}
}

/* ---------- Spesen (Spesenabrechnung) ----------
   Jede Person erfasst ihre Spesen; der Admin sieht alle. Monatlich zusammengefasst als PDF: Aufträge, Material, Quittungen
   und weitere Posten, je mit Datum, Betrag und optionalem Foto (Quittung). Das PDF nennt den Mitarbeiter und den Monat,
   führt die Posten als Tabelle auf und hängt die Fotos beschriftet an. Spesen werden abgeglichen wie alle Daten. */
var SP_KAT=[['auftrag','Auftrag'],['material','Material'],['quittung','Quittung'],['fahrt','Fahrt / km'],['verpflegung','Verpflegung'],['uebrige','Übrige']];
function spKatLabel(k){var x=SP_KAT.filter(function(o){return o[0]===k})[0];return x?x[1]:'Übrige'}
function curMonat(){var d=new Date();return d.getFullYear()+'-'+pad2(d.getMonth()+1)}
function monatLabel(m){var p=String(m||'').split('-');if(p.length<2)return m;var mn=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];return mn[+p[1]-1]+' '+p[0]}
function spesen(){return recs('spese')}
/* Spesen des aktuellen Benutzers (oder aller, für den Admin), gefiltert nach Monat */
function spesenVon(userId,monat){return spesen().filter(function(s){return (!userId||s.userId===userId)&&(!monat||s.monat===monat)}).sort(function(a,b){return String(a.datum).localeCompare(String(b.datum))||(a.createdAt-b.createdAt)})}
function spMonate(userId){var ms={};spesen().forEach(function(s){if(!userId||s.userId===userId)ms[s.monat]=1});var arr=Object.keys(ms).sort().reverse();if(arr.indexOf(curMonat())<0)arr.unshift(curMonat());return arr}
function spMitarbeiter(){var u={};spesen().forEach(function(s){u[s.userId]=s.userName});var list=benutzer().filter(function(b){return b.role!=='admin'}).map(function(b){return {id:b.id,name:b.name}});
  Object.keys(u).forEach(function(id){if(!list.some(function(x){return x.id===id}))list.push({id:id,name:u[id]||'?'})});return list}
var SP_VIEW={monat:null,user:null};
function spesenTabHTML(){
  var admin=isAdmin(),uid=admin?(SP_VIEW.user||(Auth.user&&Auth.user.id)):(Auth.user&&Auth.user.id);
  var monat=SP_VIEW.monat||curMonat(),list=spesenVon(uid,monat),total=r2(list.reduce(function(s,x){return s+(+x.betrag||0)},0));
  var h='<p class="hint" style="margin:0 0 12px">Spesen pro Monat erfassen. Vom Foto der Quittung liest die App Betrag, Datum und Geschäft. Am Monatsende als PDF zusammenfassen. '+(admin?'Als Admin siehst du alle Mitarbeiter.':'Du siehst deine eigenen Spesen.')+'</p>';
  h+='<div class="card"><div class="grid" style="margin:0">';
  if(admin){var ma=spMitarbeiter();h+='<label class="fld"><span class="lab">Mitarbeiter</span><select data-sp="user">'+ma.map(function(m){return '<option value="'+esc(m.id)+'"'+(m.id===uid?' selected':'')+'>'+esc(m.name)+'</option>'}).join('')+'</select></label>'}
  h+='<label class="fld"><span class="lab">Monat</span><select data-sp="monat">'+spMonate(admin?uid:uid).map(function(m){return '<option value="'+m+'"'+(m===monat?' selected':'')+'>'+esc(monatLabel(m))+'</option>'}).join('')+'</select></label></div>';
  h+='<div class="tot" style="margin:12px 0 0"><span class="big">Total '+esc(monatLabel(monat))+'</span><b class="big">CHF '+chf(total)+'</b><span>Posten</span><b>'+list.length+'</b></div></div>';
  h+='<div class="card"><h2>Posten <span class="cnt">'+list.length+'</span></h2>';
  h+=(list.length?list.map(speseRow).join(''):'<div class="emptyline">Noch keine Spesen in diesem Monat.</div>');
  var canAdd=!admin||uid===(Auth.user&&Auth.user.id);
  h+='<div class="actions">'+(canAdd?(spZu(monat)?'<span class="hint">'+SP_ZU_TEXT+'</span>':'<button class="btn primary" data-act="sp-new" data-m="'+monat+'">'+I.plus+'Spese erfassen</button>'):'<span class="hint">Eigene Spesen erfasst jeder Mitarbeiter selbst.</span>')+
    (list.length?'<button class="btn" data-act="sp-pdf" data-u="'+esc(uid)+'" data-m="'+monat+'">'+I.pdf+'Monatsabrechnung als PDF</button>':'')+'</div><p class="hint sp-erkl" data-kurz="0" style="margin:10px 0 0">Spesen – wenn vereinbart – werden im Folgemonat abgerechnet und müssen vor Ablauf des laufenden Monats eingetragen sein.</p></div>';
  return h;
}
function speseRow(s){var fotos=(s.fotos||[]).length;
  return '<div class="erow sprow"><span class="n">'+I.receipt+'</span><span class="t"><b>'+esc(fmtDate(s.datum))+' · '+esc(spKatLabel(s.kategorie))+(s.auftragNr?' · '+esc(s.auftragNr):'')+'</b><span>'+esc(s.text||'')+(fotos?' · '+fotos+(fotos===1?' Foto':' Fotos'):'')+'</span></span>'+
    '<span class="amt">CHF '+chf(s.betrag)+'</span>'+(spZu(s.monat)?'':'<button class="btn sm" data-act="sp-edit" data-id="'+s.id+'">Bearbeiten</button>')+'</div>';
}
var SPE=null;
function speseDialog(s,monat){
  if(s?spZu(s.monat):spZu(monat||curMonat())){toast(SP_ZU_TEXT);return}
  var neu=!s;s=s||{kategorie:'auftrag',datum:todayISO(),monat:monat||curMonat(),fotos:[]};
  SPE={id:s.id||null,fotos:(s.fotos||[]).slice(),monat:s.monat||monat||curMonat()};
  openDialog('<h2>'+(neu?'Spese erfassen':'Spese bearbeiten')+'</h2><div class="grid">'+
    '<label class="fld"><span class="lab">Datum</span><input id="spDatum" type="date" value="'+esc(s.datum||todayISO())+'"'+(isAdmin()?'':' min="'+spMonatRand().min+'" max="'+spMonatRand().max+'"')+'></label>'+
    '<label class="fld"><span class="lab">Kategorie</span><select id="spKat">'+SP_KAT.map(function(o){return '<option value="'+o[0]+'"'+(s.kategorie===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
    '<label class="fld"><span class="lab">Betrag CHF</span><input id="spBetrag" inputmode="decimal" value="'+esc(s.betrag==null?'':String(s.betrag).replace('.',DZ()))+'"></label>'+
    '<label class="fld"><span class="lab">Auftrag (optional)</span><input id="spAuftrag" value="'+esc(s.auftragNr||'')+'" placeholder="z. B. 00012"></label>'+
    '<label class="fld wide"><span class="lab">Beschreibung</span><input id="spText" value="'+esc(s.text||'')+'" placeholder="Wofür? z. B. Ersatzteil, Parkgebühr, Mittagessen"></label></div>'+
    '<div class="fld" style="margin-top:10px"><span class="lab">Fotos der Quittung</span><div id="spFotos" class="spfotos">'+spFotosHTML()+'</div>'+
    '<div class="actions">'+(isPC()?'':'<button class="btn" data-act="sp-foto" data-cam="1">'+I.camera+'Quittung fotografieren</button>')+'<button class="btn" data-act="sp-foto">'+(isPC()?I.upload+'Quittung wählen':'Foto wählen')+'</button></div></div>'+
    '<p class="err" id="spErr"></p><div class="foot">'+(neu?'':'<button class="btn danger" data-act="sp-del" data-id="'+s.id+'">Löschen</button>')+'<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="sp-save">Speichern</button></div>',{wide:true});
}
function spFotosHTML(){if(!SPE||!SPE.fotos.length)return '<span class="hint">Noch keine Fotos.</span>';
  return SPE.fotos.map(function(f,i){return '<div class="spfoto"><img '+datSrc(f.data)+' alt="Quittung '+(i+1)+'"><button type="button" class="chip" data-act="sp-foto-del" data-i="'+i+'" aria-label="Foto entfernen">×</button></div>'}).join('')}
function spFotoAdd(cam){
  var inp=document.createElement('input');inp.type='file';inp.accept='image/*';if(cam&&!isPC())inp.setAttribute('capture','environment');inp.multiple=!cam;inp.style.display='none';document.body.appendChild(inp);
  inp.addEventListener('change',async function(){var files=Array.from(inp.files||[]);inp.remove();if(!files.length||!SPE)return;
    for(var i=0;i<files.length;i++){try{
      var data=await new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result)};r.onerror=rej;r.readAsDataURL(files[i])});
      var im=await new Promise(function(res,rej){var m=new Image();m.onload=function(){res(m)};m.onerror=rej;m.src=data}),sc=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');
      c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      SPE.fotos.push({data:c.toDataURL('image/jpeg',0.72),at:Date.now()});if(!i)spLesen(im);
    }catch(e){toast('Foto konnte nicht gelesen werden')}}
    var box=$('#spFotos');if(box)box.innerHTML=spFotosHTML();
  });if(cam)Cam.gate(function(){inp.click()},function(){inp.remove()});else inp.click();
}
function speseSave(){
  if(!SPE)return;var err=$('#spErr'),betrag=num($('#spBetrag').value),datum=$('#spDatum').value||todayISO();
  if(!(betrag>0)){err.textContent='Bitte einen Betrag grösser als 0 eintragen.';return}
  if(!isAdmin()){if(uhrSperre())return;var spAlt=SPE.id?rec(SPE.id):null,spGes=!!(spAlt&&spZu(spAlt.monat));if(spGes||!spDarf(datum)){err.textContent=spGes?SP_ZU_TEXT:'Das Datum muss im laufenden Monat liegen.';return}}
  var monat=datum.slice(0,7),r;
  r=SPE.id?rec(SPE.id):null;if(!r){var sa=SPE.id&&SPE_ALT&&SPE_ALT.id===SPE.id?SPE_ALT:null;r=newRec('spese',{userId:sa&&sa.userId?sa.userId:Auth.user.id,userName:sa&&sa.userName?sa.userName:userName()});}
  r.datum=datum;r.monat=monat;r.kategorie=$('#spKat').value;r.betrag=betrag;r.auftragNr=$('#spAuftrag').value.trim();r.text=$('#spText').value.trim();r.fotos=SPE.fotos;
  touch(r,{now:true});SPE=null;SP_VIEW.monat=monat;closeDialog();if(S.tab==='spesen'||S.view==='home')render();toast('Spese gespeichert');
}
/* Monatsabrechnung als PDF: Kopf mit Mitarbeiter und Monat, Tabelle nach Kategorie, Fotos beschriftet angehängt */
async function spesenPdf(uid,monat){
  var list=spesenVon(uid,monat);if(!list.length){toast('Keine Spesen in diesem Monat.');return}
  var name=(rec(uid)&&rec(uid).name)||(list[0]&&list[0].userName)||'Mitarbeiter';
  var o=await reportDoc('de'),st=settings();
  o.head('SPESENABRECHNUNG',inZ('Monat',' ',monatLabel(monat)));
  o.kv([['Mitarbeiter',roh(name)],['Monat',monatLabel(monat)],['Erstellt',fmtStamp(Date.now())],['Anzahl Posten',String(list.length)]],2);
  o.y-=4;
  /* Zusammenfassung nach Kategorie */
  var byKat={};list.forEach(function(s){byKat[s.kategorie]=(byKat[s.kategorie]||0)+(+s.betrag||0)});
  o.bar('Zusammenfassung nach Kategorie');
  SP_KAT.forEach(function(k){if(byKat[k[0]]){o.need(16);o.text(k[1],o.L+4,9.5);o.text('CHF '+chf(byKat[k[0]]),o.R-4,9.5,false,null,true);o.y-=14}});
  o.need(22);o.y-=4;o.page.drawLine({start:{x:o.R-200,y:o.y+12},end:{x:o.R,y:o.y+12},thickness:0.8,color:o.ink});
  o.text('Total',o.L+4,11,true);o.text('CHF '+chf(r2(list.reduce(function(s,x){return s+(+x.betrag||0)},0))),o.R-4,11,true,null,true);o.y-=22;
  /* Einzelposten */
  o.bar('Einzelne Posten');
  var cx=[o.L,o.L+58,o.L+150,o.R-150,o.R-70];
  o.need(16);['Datum','Kategorie','Beschreibung','Auftrag','Betrag CHF'].forEach(function(t,i){t=o.clean(t);var g=inPass(o.helvB,t,7.5,[54,88,cx[3]-cx[2]-6,76,68][i]);o.page.drawText(t,{x:i<4?cx[i]:o.R-o.helvB.widthOfTextAtSize(t,g),y:o.y,size:g,font:o.helvB,color:o.ink})});o.y-=13;
  list.forEach(function(s,idx){
    var desc=pdfWrap(o.helv,o.clean(roh(s.text||'')),9,cx[3]-cx[2]-6),rows=Math.max(1,desc.length);o.need(rows*12+6);
    o.page.drawText(o.clean(fmtDate(s.datum)),{x:cx[0],y:o.y,size:9,font:o.helv,color:o.ink});
    var kl=o.clean(spKatLabel(s.kategorie));o.page.drawText(kl,{x:cx[1],y:o.y,size:inPass(o.helv,kl,9,cx[2]-cx[1]-4),font:o.helv,color:o.ink});
    desc.forEach(function(l,k){o.page.drawText(l,{x:cx[2],y:o.y-k*12,size:9,font:o.helv,color:o.ink})});
    o.page.drawText(o.clean(roh(s.auftragNr||'–')),{x:cx[3],y:o.y,size:9,font:o.helv,color:o.ink});
    var bt=o.clean('CHF '+chf(s.betrag)+((s.fotos||[]).length?' *':''));o.page.drawText(bt,{x:o.R-o.helv.widthOfTextAtSize(bt,9),y:o.y,size:9,font:o.helv,color:o.ink});
    o.y-=(rows-1)*12+6;o.rule();o.y-=14;try{Object.defineProperty(s,'_nr',{value:idx+1,enumerable:false,configurable:true,writable:true})}catch(e){s._nr=idx+1}
  });
  if(list.some(function(s){return (s.fotos||[]).length})){o.y-=2;o.para('* Zu diesem Posten sind Fotos der Quittung angehängt.',8,{color:o.grey})}
  /* Fotos der Quittungen, beschriftet */
  var fotoPosten=list.filter(function(s){return (s.fotos||[]).length});
  for(var i=0;i<fotoPosten.length;i++){var s=fotoPosten[i];
    for(var j=0;j<s.fotos.length;j++){
      o.newPage();
      o.text(inZ(roh(firmaKopf()),' · ','Spesen',' ',roh(name)),o.L,9,true);o.text(monatLabel(monat),o.R,8,false,o.grey,true);o.y-=14;
      o.page.drawLine({start:{x:o.L,y:o.y},end:{x:o.R,y:o.y},thickness:0.5,color:o.grey});o.y-=20;
      o.text(inZ('Quittung zu Posten '+s._nr,': ',fmtDate(s.datum),' · ',spKatLabel(s.kategorie),' · CHF '+chf(s.betrag)),o.L,9.5,true);o.y-=4;
      if(s.text){o.para(roh(s.text),9,{color:o.grey});}o.y-=6;
      try{var fd=await datHolen(s.fotos[j].data),img=fd.indexOf('data:image/png')===0?await o.doc.embedPng(fd):await o.doc.embedJpg(fd);
        var maxW=o.R-o.L,maxH=o.y-70,sc=Math.min(maxW/img.width,maxH/img.height,1);
        o.page.drawImage(img,{x:o.L,y:o.y-img.height*sc,width:img.width*sc,height:img.height*sc});
      }catch(e){o.para('Foto konnte nicht eingebettet werden.',9,{color:o.grey})}
    }
  }
  o.footer(inZ('Spesenabrechnung',' ',roh(name),' · ',monatLabel(monat),' · ','zur internen Verrechnung.'));
  o.doc.setTitle(inZ('Spesen',' ',roh(name),' ',monatLabel(monat)));o.doc.setAuthor(st.firma||firmaName());
  var bytes=await o.doc.save();
  await saveFile(fnJoin('SPE',fnPerson(name),monat)+'.pdf',new Blob([bytes],{type:'application/pdf'}));
  toast('Monatsabrechnung erstellt');
}

/* ---------- Vertrauliches Merkblatt für den Inhaber ----------
   Beschreibt die versteckten, sicherheitsrelevanten Mechanismen ausführlich. Nur über das verborgene Code-Feld
   (E-Mail-Bestätigung) erreichbar, nicht aus dem Admin-Menü. Nicht zusammen mit der App aufbewahren. */
/* ---------- Zeiterfassung ----------
   Pro Person und Monat ein Datensatz. Erfassung per Stempel (Kommen, Pause, Weiter, Feierabend) oder von Hand.
   Soll pro Arbeitstag und die Arbeitstage legt der Admin fest. Feiertage Kanton Zürich sind berücksichtigt (Soll 0).
   Saldo = Ist − Soll, mit Übertrag aus dem Vormonat. Codes: F Ferien, FT Feiertag, K Krankheit, U Unfall,
   KO Kompensation, W Weiterbildung, MZ Militär/Zivilschutz. Ausgabe als Monats-PDF. */
var ZE_CODES=[['','–'],['F','Ferien'],['FT','Feiertag'],['K','Krankheit'],['U','Unfall'],['KO','Kompensation Überzeit'],['W','Weiterbildung'],['MZ','Militär / Zivilschutz']];
function zeCodeLabel(c){if(c==='S')return 'Schule';var x=ZE_CODES.filter(function(o){return o[0]===c})[0];return x?x[1]:c}
/* Wiederkehrende Berufsschultage pro Lehrling (Wochentage), gelten automatisch jede Woche */
/* Schultage als datierte Zeiträume: [{from:'YYYY-MM-DD', days:[Wochentage]}]. So kann der Schultag mitten im Jahr
   wechseln, ohne die Vergangenheit zu verändern. Altes Format (reine Wochentagsliste) wird als ein Zeitraum ab Beginn übernommen. */
function zeSchulPerioden(uid){var u=rec(uid);if(!u||!Array.isArray(u.schultage))return [];
  var sp=u.schultage;
  if(sp.length&&typeof sp[0]==='number')return [{from:'2000-01-01',days:sp.slice()}];
  return sp.filter(function(x){return x&&x.from&&Array.isArray(x.days)}).sort(function(a,b){return a.from<b.from?-1:1});}
function zeSchultageDays(uid,iso){var ps=zeSchulPerioden(uid),d=[];for(var i=0;i<ps.length;i++){if(ps[i].from<=iso)d=ps[i].days}return d}
function zeSchultage(uid){return zeSchultageDays(uid,todayISO())}   /* aktuell gültige Schultage */
function zeIsSchultag(iso,uid){var d=new Date(iso+'T12:00:00');return zeSchultageDays(uid,iso).indexOf(d.getDay())>=0&&!feiertag(iso)}
/* Wiederkehrendes Wochenmuster pro Person: welche Wochentage Arbeitstage sind. Vorgabe = Firmenmuster (Di–Sa). */
function zeArbeitstage(uid){var u=rec(uid);return (u&&Array.isArray(u.arbeitstage)&&u.arbeitstage.length)?u.arbeitstage.filter(function(d){return d>=1&&d<=6}):zeTage()}
function zePersonArbeitstag(iso,uid){var d=new Date(iso+'T12:00:00');return zeArbeitstage(uid).indexOf(d.getDay())>=0&&!feiertag(iso)}
/* Art eines Tages: code | frei | arbeit | schule. Einzeltag-Übersteuerung (day.o='arbeit'|'frei') geht vor dem Muster. */
function zeDayKind(iso,day,uid){
  if(day&&day.code&&day.code!=='KO')return 'code';
  if(day&&day.o==='frei')return 'frei';
  if(day&&day.o==='arbeit')return 'arbeit';
  if(zeIsSchultag(iso,uid))return 'schule';
  if(zePersonArbeitstag(iso,uid))return 'arbeit';
  return 'frei';
}
function zeDaysAgo(n){var d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())}
/* Einträge eines Lehrlings sind 2 Wochen änderbar, danach nur noch durch den Admin */
function zeAbMonat(uid){var d=new Date(),v=new Date(d.getFullYear(),d.getMonth()-1,1),ab=v.getFullYear()+'-'+pad2(v.getMonth()+1);
  try{var u=rec(uid),c=u&&u.createdAt?new Date(u.createdAt):null;if(c&&!isNaN(c)){var cm=c.getFullYear()+'-'+pad2(c.getMonth()+1);if(cm>ab)ab=cm}}catch(e){}return ab}
function zeEditable(iso){if(isAdmin())return true;if(!isLehrling())return String(iso)>=zeAbMonat(Auth.user&&Auth.user.id)+'-01';return iso>=zeDaysAgo(14)}
function zeWocheMin(){var v=num(settings().zeitWoche==null?42:settings().zeitWoche);return Math.round((isFinite(v)&&v>0?v:42)*60)}
function zeSollMin(){var n=zeTage().length;return n?Math.round(zeWocheMin()/n):0}   /* 42 h / Arbeitstage */
function hDec(min){return (Math.round(min/60*100)/100).toString().replace('.',DZ())}
function zeTage(){var t=settings().zeitTage,base=(Array.isArray(t)&&t.length)?t:[2,3,4,5,6];var o=base.filter(function(d){return d>=2&&d<=6});return o.length?o:[2,3,4,5,6]}  /* feste Arbeitstage: nur Di–Sa */
function zeHasEntry(day){return !!(day&&(day.beginn||day.code||day.ende||(day.pausen&&day.pausen.length)||day.bemerkung))}
function zeFerienJahr(){var v=+settings().zeitFerien;return v>=0?v:25}
/* Ostersonntag (Meeus/Jones/Butcher) und Feiertage Kanton Zürich */
function osterSonntag(y){var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da)}
function zhFeiertage(y){var o=osterSonntag(y),add=function(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x},iso=function(d){return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())},m={};
  function set(d,n){m[iso(d)]=n}
  set(new Date(y,0,1),'Neujahr');set(new Date(y,0,2),'Berchtoldstag');set(add(o,-2),'Karfreitag');set(add(o,1),'Ostermontag');
  set(new Date(y,4,1),'Tag der Arbeit');set(add(o,39),'Auffahrt');set(add(o,50),'Pfingstmontag');set(new Date(y,7,1),'Bundesfeier');
  set(new Date(y,11,25),'Weihnachten');set(new Date(y,11,26),'Stephanstag');return m}
function feiertageRec(){var r=Store.cases.get('feiertage');return (r&&!r.deleted)?r:null}
function feiertageEnsure(){var r=feiertageRec();if(r)return r;r={id:'feiertage',kind:'feiertage',createdAt:Date.now(),items:[]};var y=new Date().getFullYear();
  [y,y+1].forEach(function(yy){var m=zhFeiertage(yy);Object.keys(m).forEach(function(iso){r.items.push({date:iso,name:m[iso]})})});
  r.items.sort(function(a,b){return a.date<b.date?-1:1});Store.cases.set('feiertage',r);touch(r,{now:true});return r}
var _fmap=null,_fmapKey=-1;
function feiertagMap(){var r=feiertageRec(),key=r?(r.updatedAt||r.createdAt||0):0;if(_fmap&&_fmapKey===key)return _fmap;_fmap={};if(r)(r.items||[]).forEach(function(it){if(it&&it.date)_fmap[it.date]=it.name||'Feiertag'});_fmapKey=key;return _fmap}
function feiertag(iso){return feiertagMap()[iso]||null}
function zeIsWorkday(iso){var d=new Date(iso+'T12:00:00');return zeTage().indexOf(d.getDay())>=0&&!feiertag(iso)}
function zeDaySoll(iso,day,uid){var k=uid?zeDayKind(iso,day,uid):((day&&day.code&&day.code!=='KO')?'code':(day&&day.o==='frei'?'frei':(day&&day.o==='arbeit'?'arbeit':(zeIsWorkday(iso)?'arbeit':'frei'))));
  return (k==='arbeit'||k==='schule')?(uid?zeSollMinU(uid):zeSollMin()):0}
function hm(min){min=Math.round(min||0);var s=min<0?'-':'';min=Math.abs(min);return s+Math.floor(min/60)+':'+pad2(min%60)}
function hmSign(min){return (min>0?'+':'')+hm(min)}
function t2m(t){if(!t||!/^\d{1,2}:\d{2}$/.test(t))return null;var p=t.split(':');return (+p[0])*60+(+p[1])}
function m2t(m){m=((Math.round(m))%1440+1440)%1440;return pad2(Math.floor(m/60))+':'+pad2(m%60)}
function nowT(){var d=new Date();return m2t(Math.round((d.getHours()*3600+d.getMinutes()*60+d.getSeconds())/60))}  /* auf die Minute gerundet */
/* Datensatz pro Benutzer und Monat */
function zeId(uid,ym){return 'ze-'+uid+'-'+ym}
function zeRec(uid,ym){return Store.cases.get(zeId(uid,ym))||null}
function zeEnsure(uid,ym,name){var r=zeRec(uid,ym);if(r&&!r.deleted)return r;r={id:zeId(uid,ym),kind:'zeiterf',userId:uid,userName:name||userName(),ym:ym,days:{}};Store.cases.set(r.id,r);return r}
function zeDay(r,iso){r.days=r.days||{};return r.days[iso]||null}
/* Arbeitszeit eines Tages in Minuten */
function zePausenMin(day){if(!day)return 0;var t=0;(day.pausen||[]).forEach(function(p){var a=t2m(p.von),b=t2m(p.bis);if(a!=null&&b!=null&&b>a)t+=b-a});return t}
function zeArbeitMin(day){if(!day||day.code)return 0;var a=t2m(day.beginn),e=t2m(day.ende);if(a==null||e==null||e<=a)return 0;return Math.max(0,e-a-zePausenMin(day))}
function zeState(day){if(!day)return 'neu';if(day.code)return 'code';if(!day.beginn)return 'neu';if(day.ende)return 'fertig';var ps=day.pausen||[];if(ps.length&&ps[ps.length-1].von&&!ps[ps.length-1].bis)return 'pause';return 'arbeit'}
/* Stempeln */
function zePunch(action,iso){
  if(uhrSperre())return;
  if(!zeEditable(iso)&&!isAdmin()){toast('Eingefroren. Nur der Admin kann das ändern.');return}
  var uid=Auth.user.id,ym=iso.slice(0,7),r=zeEnsure(uid,ym),day=r.days[iso]||{pausen:[]};r.days[iso]=day;day.pausen=day.pausen||[];
  if(action==='kommen'){day.beginn=nowT();delete day.ende;day.code=''}
  else if(action==='pause'){if(zeState(day)==='arbeit')day.pausen.push({von:nowT()})}
  else if(action==='weiter'){var last=day.pausen[day.pausen.length-1];if(last&&!last.bis)last.bis=nowT()}
  else if(action==='ende'){var l2=day.pausen[day.pausen.length-1];if(l2&&!l2.bis)l2.bis=nowT();day.ende=nowT()}
  touch(r,{now:true});
}
/* Monatszahlen */
function zeMonthDays(ym){var y=+ym.slice(0,4),mo=+ym.slice(5,7),n=new Date(y,mo,0).getDate(),out=[];for(var d=1;d<=n;d++)out.push(ym+'-'+pad2(d));return out}
function zeMonth(uid,ym){var r=zeRec(uid,ym),ist=0,soll=0,sollBis=0,ferien=0,krank=0,schule=0,fehlT=[],heute=todayISO();
  zeMonthDays(ym).forEach(function(iso){var day=r?zeDay(r,iso):null,k=zeDayKind(iso,day,uid),ds=zeDaySoll(iso,day,uid);soll+=ds;if(iso<=heute)sollBis+=ds;
    if(day&&(day.beginn||day.code)){if(day.code==='F')ferien++;if(day.code==='K'||day.code==='U')krank++;ist+=zeArbeitMin(day)}
    else if(k==='schule'){schule++;if(iso<=heute)ist+=ds}      /* Schultag: Soll gilt als erfüllt */
    else if(k==='arbeit'&&iso<heute)fehlT.push(iso)});          /* Arbeitstag ohne Eintrag = offen; frei/code = nichts */
  var vor=(r&&+r.saldoVormonat)||0,saldo=ist-soll,saldoBis=ist-sollBis;
  return {ist:ist,soll:soll,sollBis:sollBis,saldo:saldo,saldoBis:saldoBis,vor:vor,neu:vor+saldo,neuBis:vor+saldoBis,ferien:ferien,krank:krank,schule:schule,fehlend:fehlT};
}
/* Fehlende Tage über alle Monate des aktuellen Benutzers (für Hinweis) */
function zeFehlendHeute(){if(!Auth.user||isAdmin())return null;var iso=todayISO(),uid=Auth.user.id,r=zeRec(uid,iso.slice(0,7)),day=r?zeDay(r,iso):null;if(zeDayKind(iso,day,uid)!=='arbeit')return null;
  if(!day||(!day.beginn&&!day.code))return iso;return null}
function zeFehlendAnzahl(){if(!Auth.user||isAdmin())return 0;var m=zeMonth(Auth.user.id,curMonat());return m.fehlend.length+(zeFehlendHeute()?1:0)}
