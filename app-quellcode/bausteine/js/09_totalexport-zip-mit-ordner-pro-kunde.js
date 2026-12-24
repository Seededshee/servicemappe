/* ---------- Totalexport: ZIP mit Ordner pro Kunde, Excel-Dateien und Restposten ---------- */
var CRC_T=null;
function crc32(u8){if(!CRC_T){CRC_T=new Uint32Array(256);for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);CRC_T[n]=c>>>0}}
  var c2=0xFFFFFFFF;for(var i=0;i<u8.length;i++)c2=CRC_T[(c2^u8[i])&255]^(c2>>>8);return (c2^0xFFFFFFFF)>>>0}
async function zipDeflate(u8){try{if(typeof CompressionStream==='undefined')return null;
  var cs=new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'));return new Uint8Array(await new Response(cs).arrayBuffer())}catch(e){return null}}
function ZipW(){this.parts=[];this.cen=[];this.off=0;this.n=0;this.names={}}
ZipW.prototype.add=async function(path,data){
  var enc=new TextEncoder(),u8=typeof data==='string'?enc.encode(data):(data instanceof Uint8Array?data:new Uint8Array(data));
  var p=path,i=1;while(this.names[p.toLowerCase()]){var m=/^(.*?)(\.[^.\/]*)?$/.exec(path);p=m[1]+'_'+(++i)+(m[2]||'')}
  this.names[p.toLowerCase()]=1;
  var name=enc.encode(p),crc=crc32(u8),method=0,body=u8;
  if(u8.length>256){var comp=await zipDeflate(u8);if(comp&&comp.length<u8.length){method=8;body=comp}}
  var d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1)),dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate());
  var h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,method,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);
  h.setUint32(14,crc,true);h.setUint32(18,body.length,true);h.setUint32(22,u8.length,true);h.setUint16(26,name.length,true);h.setUint16(28,0,true);
  this.parts.push(h.buffer,name,body);
  var c=new DataView(new ArrayBuffer(46));
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,method,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);
  c.setUint32(16,crc,true);c.setUint32(20,body.length,true);c.setUint32(24,u8.length,true);c.setUint16(28,name.length,true);c.setUint32(42,this.off,true);
  this.cen.push(c.buffer,name);this.off+=30+name.length+body.length;this.n++;return p;
};
ZipW.prototype.blob=function(){
  var cd=0;this.cen.forEach(function(x){cd+=x.byteLength});
  var e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,this.n,true);e.setUint16(10,this.n,true);e.setUint32(12,cd,true);e.setUint32(16,this.off,true);
  return new Blob(this.parts.concat(this.cen,[e.buffer]),{type:'application/zip'});
};
/* Excel (.xlsx) ohne Bibliothek: Zeilen als Arrays, erste Zeile = Kopfzeile. Zahl = number, Betrag = {n:zahl,s:2} */
function xmlEsc(s){return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function xlCol(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
function xlSheetXml(rows){
  var nc=0;rows.forEach(function(r){if(r.length>nc)nc=r.length});
  var wid=[];for(var c=0;c<nc;c++){var w=8;for(var r=0;r<Math.min(rows.length,300);r++){var v=rows[r][c];if(v==null)continue;var s=typeof v==='object'?String(v.n):String(v);
    var ln=0;s.split('\n').forEach(function(x){if(x.length>ln)ln=x.length});if(ln>w)w=ln}wid.push(Math.min(60,w+2))}
  var x='<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>';
  if(nc){x+='<cols>';wid.forEach(function(w,i){x+='<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'});x+='</cols>'}
  x+='<sheetData>';
  rows.forEach(function(r,ri){x+='<row r="'+(ri+1)+'">';
    r.forEach(function(v,ci){if(v==null||v==='')return;var ref=xlCol(ci)+(ri+1);
      if(typeof v==='number'){if(isFinite(v))x+='<c r="'+ref+'"><v>'+v+'</v></c>'}
      else if(typeof v==='object'){if(isFinite(v.n))x+='<c r="'+ref+'" s="'+(v.s||0)+'"><v>'+v.n+'</v></c>'}
      else{var sv=String(v),stl=ri===0?1:((sv.length>70||sv.indexOf('\n')>=0)?3:0);x+='<c r="'+ref+'" t="inlineStr"'+(stl?' s="'+stl+'"':'')+'><is><t xml:space="preserve">'+xmlEsc(sv)+'</t></is></c>'}});
    x+='</row>'});
  x+='</sheetData>';
  if(rows.length>1&&nc)x+='<autoFilter ref="A1:'+xlCol(nc-1)+rows.length+'"/>';
  return x+'</worksheet>';
}
async function xlsxBytes(sheets){
  var z=new ZipW(),H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',used={};
  var names=sheets.map(function(s,i){var n=String(s.name).replace(/[\\\/?*\[\]:]/g,' ').trim().slice(0,31)||('Blatt'+(i+1)),b=n,k=2;while(used[n.toLowerCase()]){n=b.slice(0,28)+' '+(k++)}used[n.toLowerCase()]=1;return n});
  await z.add('[Content_Types].xml',H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map(function(s,i){return '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'}).join('')+'</Types>');
  await z.add('_rels/.rels',H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  await z.add('xl/workbook.xml',H+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+names.map(function(n,i){return '<sheet name="'+xmlEsc(n).replace(/"/g,'&quot;')+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>'}).join('')+'</sheets></workbook>');
  await z.add('xl/_rels/workbook.xml.rels',H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map(function(s,i){return '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>'}).join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  await z.add('xl/styles.xml',H+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8E8E6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
  for(var i=0;i<sheets.length;i++)await z.add('xl/worksheets/sheet'+(i+1)+'.xml',H+xlSheetXml(sheets[i].rows));
  return new Uint8Array(await z.blob().arrayBuffer());
}
function exMoney(n){return {n:Math.round((+n||0)*100)/100,s:2}}
function exJa(b){return b?'ja':'nein'}
function exDate(iso){return iso?fmtDate(iso):''}
function exTs(t){return t?fmtStamp(t):''}
function exKundeName(k){return k?kName(k):''}
function exAnlageExt(t){return t==='application/pdf'?'.pdf':(t==='image/png'?'.png':'.jpg')}
async function exRechnungBytes(a,k){
  var re=a.rechnung,st=settings(),tt=totals(re),stf=reStufe(re);
  var reC=clone(re);reC._abzugTotal=r2((+reC.anzahlung||0)+teilSumme(a));if(!(reC.teilSuffix&&reC.teilSuffix.d))reC.teilSuffix=reSuffixNeu(re);reC.nr=reNrMitKennung(re);
  var snap={lang:aLang(a),kunde:clone(k),auftrag:{nr:a.nr,geraete:geraetePaarText(a)},rechnung:reC,teilrechnungen:clone(teilrechnungen(a)),settings:st,mail:replyMail(),totals:tt,stufe:stf,brief:stf?mahnDaten(a,re,tt,st,stf):briefDaten(a,re,tt,st),qr:qrDaten(a,reC,tt,st,k,aLang(a))};
  if(stf)snap.mahnNr=docNummer('mahnung',re.nr,reKennung(re));
  return await buildRechnungPdf(snap);
}
function totalExport(){
  confirmDialog('Totalexport erstellen?','Die App packt <b>alle Kunden, Aufträge, Formulare (PDF), Rechnungen, E-Mails und Unterlagen</b> in eine ZIP-Datei: pro Kunde ein Ordner, die gespeicherten Daten als Excel-Datei und die Restposten (offene Rechnungen, offene Aufträge) zum heutigen Stand. Die Datei ist <b>nicht verschlüsselt</b> und enthält Kundendaten. Bitte an einem sicheren Ort ablegen. Das kann je nach Datenmenge einige Minuten dauern.','Export erstellen',function(){totalExportRun()});
}
async function totalExportRun(sink){var __exp=1;
  var now=Date.now(),stichtag=todayISO(),stamp=fmtStamp(now),st=settings(),fails=[],nDocs=0,nAnl=0;
  function prog(t){var el=$('#texP');if(el)el.textContent=t}
  function tick(){return new Promise(function(r){setTimeout(r,0)})}
  if(!sink)openDialog('<h2>Totalexport</h2><p id="texP">Daten werden gesammelt …</p><p class="hint">Bitte die App geöffnet lassen, bis die Datei gespeichert ist.</p>',{modal:true});
  try{
    await tick();
    var z=sink||new ZipW(),kunden=recs('kunde').slice().sort(function(x,y){return String(kName(x)).localeCompare(String(kName(y)),'de')}),
      auftraege=recs('auftrag').slice().sort(function(x,y){return String(x.nr||'').localeCompare(String(y.nr||''),'de')});
    /* Ordnernamen pro Kunde */
    var kFolder={},usedF={};
    function folderOf(k){
      if(!k)return 'Kunden/Ohne_Kunde';if(kFolder[k.id])return kFolder[k.id];
      var base='Kunden/'+fnJoin(String(k.nachname||k.firma||'Kunde').slice(0,20),k.kundenNr||k.id.slice(-5)),f=base,i=2;
      while(usedF[f.toLowerCase()])f=base+'_'+(i++);usedF[f.toLowerCase()]=1;kFolder[k.id]=f;return f;
    }
    var T={kunden:[['Kunden-Nr.','Anrede','Vorname','Nachname','Firma','Strasse','PLZ','Ort','Handy','Festnetz','E-Mail','Sprache Dokumente','Anzahl Aufträge','Ordner im Export']],
      auftraege:[['Auftrags-Nr.','Kunden-Nr.','Kunde','Art','Status','Erfasst am','Abgeschlossen am','Geräte','Servicegänge','Arbeitszeit total (h)','Rechnungs-Nr.','Rechnungsbetrag CHF','Rechnung verschickt','Mahnstufe','Bezahlt am','Anfrage / Notiz','Ordner im Export']],
      sg:[['Auftrags-Nr.','Kunden-Nr.','Kunde','Servicegang','Formular','Datum','Techniker / Monteure','Status','Termin','Arbeitszeit (h)','Anfahrt (h)','Gerät / Modell','Serien-Nr.','Befund','Ausgeführte Arbeiten','Bemerkungen','Offene Punkte','Auftrag abgeschlossen mit diesem Servicegang','Kosten laut Erfassung CHF','Vom Kunden unterschrieben am','Name Unterschrift']],
      mat:[['Auftrags-Nr.','Servicegang','Art.-Nr.','Menge','Bezeichnung','Bemerkung','Preis CHF']],
      ger:[['Auftrags-Nr.','Servicegang']],
      re:[['Rechnungs-Nr.','Auftrags-Nr.','Kunden-Nr.','Kunde','Rechnungsdatum','Betreff','Netto CHF','Rabatt %','Total exkl. MWST CHF','MWST CHF','Total CHF','Fällig am','Verschickt (Anzahl)','Mahnstufe','Bezahlt am','Bemerkung']],
      pos:[['Rechnungs-Nr.','Auftrags-Nr.','Pos.','Beschreibung','Menge','Einheit','Preis CHF','Betrag CHF','Preis noch offen','MWST']],
      docs:[['Auftrags-Nr.','Kunde','Dokument','Erstellt am','Status','Datei im Export']],
      mails:[['Auftrags-Nr.','Kunde','Datum','Art','Mahnstufe','An','Betreff','Text','Dokument','Versandweg']],
      log:[['Auftrags-Nr.','Zeitpunkt','Eintrag','Details']]};
    var gcols=SCHEMA.IA.rows.cols;gcols.forEach(function(c){T.ger[0].push(c.l||c.k)});
    var R={offRe:[['Rechnungs-Nr.','Rechnungsdatum','Kunde','Kunden-Nr.','Auftrags-Nr.','Betrag CHF','Fällig am','Überfällig (Tage)','Mahnstufe','Verschickt (Anzahl)','E-Mail','Telefon','PDF im Export']],
      nichtVer:[['Auftrags-Nr.','Kunde','Kunden-Nr.','Status','Abgeschlossen am','Rechnungs-Nr.','Betrag CHF','Hinweis','PDF im Export']],
      offAuf:[['Auftrags-Nr.','Kunde','Kunden-Nr.','Art','Status','Erfasst am','Nächster Termin','Offene Servicegänge','Bestellung','Notiz / Anfrage','Telefon','E-Mail']],
      offBest:[['Auftrags-Nr.','Kunde','Bestellstatus','Position','Art.-Nr.','Menge','Preis CHF']],
      offPkt:[['Auftrags-Nr.','Kunde','Offener Punkt']]};
    var sumOffen=0,nOffen=0,nUeber=0,nNichtVer=0,nOffAuf=0;
    function tel(k){return k?[k.mobil,k.festnetz,(!k.mobil&&!k.festnetz)?k.tel:''].filter(Boolean).join(' / '):''}
    kunden.forEach(function(k){T.kunden.push([k.kundenNr||'',k.anrede||'',k.vorname||'',k.nachname||'',k.firma||'',k.strasse||'',k.plz||'',k.ort||'',k.mobil||'',k.festnetz||'',k.email||'',LANGNAME[kLang(k)],auftraegeOf(k).length,folderOf(k)]);});
    for(var ai=0;ai<auftraege.length;ai++){
      var a=auftraege[ai],k=kundeOf(a),es=einsaetzeOf(a),kn=exKundeName(k),knr=k&&k.kundenNr||'',base=folderOf(k)+'/'+(fileSafe(a.nr)||fileSafe(a.fotoBase)||('ohneNr-'+isoOf(a.createdAt)+'-'+a.id.slice(-4))),re=a.rechnung,hasRe=!!(re&&re.positionen&&re.positionen.length),tt=hasRe?totals(re):null;
      prog('Auftrag '+(ai+1)+' von '+auftraege.length+(a.nr?' ('+a.nr+')':'')+' …');
      if(ai%3===0)await tick();
      var stat=auftragStatus(a),mins=0;es.forEach(function(e){mins+=arbeitMin(e)});
      T.auftraege.push([a.nr||'',knr,kn,auftragArt(a),STATUS_LABEL[stat]||stat,exTs(a.createdAt),exTs(a.closedAt),geraetePaarText(a)||geraeteText(a),es.length,Math.round(mins/60*100)/100,re&&re.nr||'',hasRe?exMoney(tt.total):'',re?(reVersandt(re)?'ja ('+reVersandt(re)+'×)':'nein'):'',re?reStufe(re):'',re&&re.bezahltAt?exDate(isoOf(re.bezahltAt)):'',[a.anfrage&&a.anfrage.text,a.notiz].filter(Boolean).join(' | '),base]);
      /* Servicegänge, Material, Geräte */
      es.forEach(function(e){var sc=SCHEMA[e.type],f=e.f||{},z0=e.zeit||{},kosten='';
        try{kosten=exMoney(summe(kostenZeilen(e)))}catch(x){}
        T.sg.push([a.nr||'',knr,kn,e.lauf,sc.long,exDate(f.datum),f[sc.staffKey]||'',e.status==='erledigt'?'erledigt':(e.status||''),terminLabel(e),Math.round(arbeitMin(e)/60*100)/100,z0.anfahrtMin!=null?Math.round(z0.anfahrtMin/60*100)/100:'',f.geraet_modell||'',f.geraet_serie||'',f.befund||'',e.type==='IA'?'':(f.arbeiten||''),f.bemerkungen||'',f.offen||'',exJa(e.schliesstAuftrag),kosten,e.sig&&e.sig.kunde?exTs(e.sig.kunde.at):'',(e.signer||{}).name||'']);
        (e.rows||[]).forEach(function(r){
          if(e.type==='IA'){var row=[a.nr||'',e.lauf];gcols.forEach(function(c){row.push(r[c.k]==null?'':String(r[c.k]))});if(row.slice(2).some(Boolean))T.ger.push(row)}
          else if(String(r.bezeichnung||r.artnr||'').trim()&&!saRowLeer(r))T.mat.push([a.nr||'',e.lauf,r.artnr||'',r.menge||'',r.bezeichnung||'',r.bemerkung||'',r.preis||''])});
      });
      /* Rechnung */
      if(hasRe){
        T.re.push([re.nr||'',a.nr||'',knr,kn,exDate(re.datum),re.betreff||'',exMoney(tt.netto),+re.rabatt||0,exMoney(tt.nettoTotal),exMoney(tt.mwstTotal),exMoney(tt.total),exDate(reFaelligISO(re,st)),reVersandt(re),reStufe(re),re.bezahltAt?exDate(isoOf(re.bezahltAt)):'',re.bemerkung||'']);
        re.positionen.forEach(function(p,i){T.pos.push([re.nr||'',a.nr||'',i+1,p.text||'',p.menge||0,p.einheit||'',p.unbekannt?'':exMoney(p.preis),p.unbekannt?'':exMoney((p.menge||0)*(p.preis||0)),exJa(p.unbekannt),MW_SHORT[mwOf(p)]])});
      }
      /* Dokumente (PDF) in den Kundenordner */
      var docs=(a.docs||[]).slice().sort(function(x,y){return (x.createdAt||0)-(y.createdAt||0)});
      for(var di=0;di<docs.length;di++){var d=docs[di],akt=docAktiv(d);
        try{var bytes=await docBytes(d);if(!bytes)continue;var fn=docFilename(a,d,!akt);
          var path=await z.add(base+(akt?'/'+fn:'/Alt/'+fn),bytes);
          nDocs++;T.docs.push([a.nr||'',kn,d.title||d.typ,exTs(d.createdAt),akt?'aktuell':(d.entferntAt?'entfernt':'ersetzt'),path]);
        }catch(err){console.error(err);fails.push((a.nr||'Auftrag')+': '+(d.title||d.typ))}
      }
      /* Servicegänge ohne gespeichertes PDF: aktuellen Stand als PDF beilegen */
      for(var ei=0;ei<es.length;ei++){var e2=es[ei];
        if((a.docs||[]).some(function(d){return d.typ==='servicerapport'&&d.einsatzId===e2.id&&docAktiv(d)}))continue;
        try{var dd=makeDoc(a,'servicerapport',e2),b2=await docBytes(dd),f2=docFilename(a,dd);
          var p2=await z.add(base+'/'+f2,b2);nDocs++;T.docs.push([a.nr||'',kn,SCHEMA[e2.type].long+' · '+egBez(e2),'(Stand '+stamp+')','nicht als PDF gespeichert, beim Export erstellt',p2]);
        }catch(err){console.error(err);fails.push((a.nr||'Auftrag')+': '+egBez(e2))}
      }
      /* Unterlagen und Bilder */
      for(var li=0;li<(a.anlagen||[]).length;li++){var an=a.anlagen[li];
        try{var pr=String(an.data||'').split(','),bin=b64ToBytes(pr[1]||'');var p3=await z.add(base+'/'+fnUn(a,li,an.name)+exAnlageExt(an.type),bin);nAnl++;T.docs.push([a.nr||'',kn,'Unterlage: '+(an.name||''),exTs(an.at),'aktuell',p3])}
        catch(err){fails.push((a.nr||'Auftrag')+': Unterlage '+(li+1))}
      }
      /* E-Mails */
      var ml=a.mails||[];
      if(ml.length){
        ml.forEach(function(m){T.mails.push([a.nr||'',kn,exTs(m.at),m.kind==='kv'?'Kostenvoranschlag':(m.stufe?STUFE_LABEL[m.stufe]:'Rechnung'),m.stufe||0,m.to||'',m.subject||'',m.body||'',m.docTitle||'',m.via||''])});
        await z.add(base+'/E-Mails.txt',ml.map(function(m){return 'Datum: '+exTs(m.at)+'\nAn: '+(m.to||'')+'\nBetreff: '+(m.subject||'')+'\n\n'+(m.body||'')}).join('\n\n--------------------------------------------------\n\n'));
      }
      (a.log||[]).forEach(function(x){T.log.push([a.nr||'',exTs(x.at),x.t||'',x.g||''])});
      /* Restposten */
      if(a.status!=='abgeschlossen'){
        nOffAuf++;var nt=nextTermin(a),offs=es.filter(function(e){return e.status!=='erledigt'}).map(function(e){return 'SG'+e.lauf+' ('+(e.status||'offen')+')'}).join(', '),bs=a.bestellung&&a.bestellung.rows&&a.bestellung.rows.length?BESTELL_LABEL[bestellStatus(a.bestellung)]:'';
        R.offAuf.push([a.nr||'',kn,knr,auftragArt(a),STATUS_LABEL[stat]||stat,exTs(a.createdAt),nt?terminLabel(nt):'',offs,bs,[a.anfrage&&a.anfrage.text,a.notiz].filter(Boolean).join(' | '),tel(k),k&&k.email||'']);
      }
      if(stat!=='bezahlt'){try{offenePunkte(a).forEach(function(t){R.offPkt.push([a.nr||'',kn,t])})}catch(x){}}
      if(a.status!=='abgeschlossen'&&a.bestellung&&a.bestellung.rows&&bestellStatus(a.bestellung)!=='geliefert'){
        a.bestellung.rows.forEach(function(r){if(String(r.text||'').trim())R.offBest.push([a.nr||'',kn,BESTELL_LABEL[bestellStatus(a.bestellung)],r.text,r.artnr||'',r.menge||'',r.preis||''])});
      }
      if(hasRe&&!reBezahlt(re)){
        var pdfName='Restposten/'+fnJoin(re.nr||'Rechnung','RE',stichtag)+'.pdf',pp='';
        try{pp=await z.add(pdfName,await exRechnungBytes(a,k))}catch(err){console.error(err);fails.push('Rechnung '+(re.nr||''))}
        if(reVersandt(re)>0){nOffen++;sumOffen+=tt.total;var ut=reUeberfaelligTage(re,st);if(ut>0)nUeber++;
          R.offRe.push([re.nr||'',exDate(re.datum),kn,knr,a.nr||'',exMoney(tt.total),exDate(reFaelligISO(re,st)),ut,reStufe(re),reVersandt(re),k&&k.email||'',tel(k),pp])}
        else{nNichtVer++;R.nichtVer.push([a.nr||'',kn,knr,STATUS_LABEL[stat]||stat,exTs(a.closedAt),re.nr||'',exMoney(tt.total),'Rechnung vorbereitet, noch nicht verschickt',pp])}
      }else if(!hasRe&&a.status==='abgeschlossen'){nNichtVer++;R.nichtVer.push([a.nr||'',kn,knr,STATUS_LABEL[stat]||stat,exTs(a.closedAt),'','','Auftrag abgeschlossen, noch keine Rechnung erstellt',''])}
    }
    prog('Excel-Dateien werden erstellt …');await tick();
    var kat=[['Kategorie','Produkt','Art.-Nr.','Bezug CHF','Preis CHF','Hinweis']];
    try{katalog().forEach(function(it){kat.push([it.kat||'',it.name||'',it.artnr||'',it.ek!=null?it.ek:'',it.preis!=null&&it.preis!==''?exMoney(it.preis):'',it.hinweis||''])})}catch(x){}
    var set=[['Einstellung','Wert']];Object.keys(st).forEach(function(kk){var v=st[kk];set.push([kk,(v&&typeof v==='object')?JSON.stringify(v):(v==null?'':String(v))])});
    var daten=await xlsxBytes([{name:'Kunden',rows:T.kunden},{name:'Aufträge',rows:T.auftraege},{name:'Servicegänge',rows:T.sg},{name:'Material Reparatur',rows:T.mat},{name:'Geräte Installation',rows:T.ger},{name:'Rechnungen',rows:T.re},{name:'Rechnungspositionen',rows:T.pos},{name:'Dokumente',rows:T.docs},{name:'E-Mails',rows:T.mails},{name:'Verlauf',rows:T.log},{name:'Produktkatalog',rows:kat},{name:'Einstellungen',rows:set}]);
    var nBest=R.offBest.length-1;
    var stand=[['Restposten','Wert'],['Stichtag',stamp],['Offene Rechnungen (verschickt, unbezahlt)',nOffen],['Davon überfällig',nUeber],['Offener Gesamtbetrag CHF',exMoney(sumOffen)],['Rechnungen noch nicht verschickt / nicht erstellt',nNichtVer],['Offene Aufträge',nOffAuf],['Offene Bestellpositionen',nBest]];
    var rest=await xlsxBytes([{name:'Stand',rows:stand},{name:'Offene Rechnungen',rows:R.offRe},{name:'Nicht verschickt',rows:R.nichtVer},{name:'Offene Aufträge',rows:R.offAuf},{name:'Offene Bestellungen',rows:R.offBest},{name:'Offene Punkte',rows:R.offPkt}]);
    await z.add('DATEN_'+stichtag+'.xlsx',daten);await z.add('REST_'+stichtag+'.xlsx',rest);
    var txt='TOTALEXPORT '+firmaKopf()+'\r\nErstellt am '+stamp+' (Stichtag für alle Restposten)\r\n\r\n'+
      'Inhalt\r\n- Kunden\\<Nachname_Kunden-Nr.>\\<Auftrags-Nr.>\\ : alle PDF-Dokumente des Auftrags (z. B. A-2026-0042_KV_2026-11-20.pdf), die Unterlagen (UN01 …) und die E-Mails als Textdatei. Ersetzte Fassungen liegen im Unterordner „Alt“ (mit Uhrzeit im Namen).\r\n'+
      '- DATEN_'+stichtag+'.xlsx : alle gespeicherten Daten als Tabellen (Kunden, Aufträge, Servicegänge, Material, Geräte, Rechnungen, Rechnungspositionen, Dokumente, E-Mails, Verlauf, Produktkatalog, Einstellungen).\r\n'+
      '- REST_'+stichtag+'.xlsx : offene Rechnungen, noch nicht verschickte Rechnungen, offene Aufträge, offene Bestellungen und offene Punkte zum Stichtag.\r\n'+
      '- Restposten\\ : die offenen Rechnungen als PDF im Stand des Exports.\r\n\r\n'+
      'Zahlen: '+kunden.length+' Kunden, '+auftraege.length+' Aufträge, '+nDocs+' PDF-Dokumente, '+nAnl+' Unterlagen, '+nOffen+' offene Rechnungen über CHF '+chf(sumOffen)+'.\r\n'+
      (fails.length?'\r\nNicht erstellt werden konnten:\r\n- '+fails.join('\r\n- ')+'\r\n':'')+
      '\r\nHinweis: Diese Datei ist nicht verschlüsselt und enthält Kundendaten.\r\n\r\n'+fnLegendText();
    await z.add('LIESMICH.txt',txt);
    if(sink)return {kunden:kunden.length,auftraege:auftraege.length,nDocs:nDocs,nAnl:nAnl,nOffen:nOffen,sumOffen:sumOffen,fails:fails};
    prog('Datei wird gespeichert …');await tick();
    var ok=await saveFile(fnJoin('Totalexport',fnS())+'.zip',z.blob(),'application/zip');
    closeDialog();
    if(fails.length)openDialog('<h2>Totalexport gespeichert</h2><p>'+nDocs+' Dokumente exportiert. Folgendes konnte nicht erstellt werden:</p><p class="hint">'+esc(fails.join(', '))+'</p><div class="foot"><button class="btn primary" data-act="dlg-close">OK</button></div>');
    else if(ok)toast('Totalexport gespeichert: '+kunden.length+' Kunden, '+auftraege.length+' Aufträge, '+nDocs+' Dokumente');
  }catch(err){console.error(err);if(sink)throw err;closeDialog();toast('Totalexport fehlgeschlagen: '+(err&&err.message||err))}
}

/* ---------- Ordner-Backup: alles Wichtige in einer Ordnerstruktur ----------
   Chrome und Edge am Computer schreiben die Ordner direkt in einen gewählten Ordner (USB-Stick, Netzlaufwerk).
   Alle anderen Browser (Tablet, Handy, Safari, Firefox) liefern dieselbe Ordnerstruktur als eine ZIP-Datei.
   Inhalt: Rettungsdatei (alles), Datensicherung, App-Datei (wenn der Browser sie liefert), Kunden und Aufträge lesbar,
   Bilanz lesbar (wenn entsperrt), Prüfsummen und eine LIESMICH mit der Anleitung zur Wiederherstellung. */
function ordFsa(){return typeof window.showDirectoryPicker==='function'}
async function ordSha(u8){var h=new Uint8Array(await crypto.subtle.digest('SHA-256',u8)),o='';for(var i=0;i<h.length;i++)o+=('0'+h[i].toString(16)).slice(-2);return o}
function ordGroesse(n){return n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB'}
function OrdSink(root,top,zip){this.root=root;this.top=top||'';this.zip=zip||null;this.names={};this.dirs={};this.files=[];this.bytes=0}
OrdSink.prototype.dirOf=async function(parts){var d=this.root,k='';for(var i=0;i<parts.length;i++){k+='/'+parts[i].toLowerCase();d=this.dirs[k]||(this.dirs[k]=await d.getDirectoryHandle(parts[i],{create:true}))}return d};
OrdSink.prototype.add=async function(path,data){
  var u8=typeof data==='string'?new TextEncoder().encode(data):(data instanceof Uint8Array?data:new Uint8Array(data));
  var p=String(path).replace(/^\/+/,''),i=1;
  while(this.names[p.toLowerCase()]){var m=/^(.*?)(\.[^.\/]*)?$/.exec(path);p=m[1]+'_'+(++i)+(m[2]||'')}
  this.names[p.toLowerCase()]=1;
  if(this.zip)await this.zip.add(this.top+'/'+p,u8);
  else{var parts=p.split('/'),nm=parts.pop(),d=await this.dirOf(parts),fh=await d.getFileHandle(nm,{create:true}),w=await fh.createWritable();await w.write(u8);await w.close()}
  this.files.push({p:p,n:u8.length,h:await ordSha(u8)});this.bytes+=u8.length;return p};
OrdSink.prototype.sub=function(prefix){var me=this;return {add:async function(p,d){var full=await me.add(prefix+'/'+p,d);return full.slice(prefix.length+1)}}};
function ordnerBackupDialog(){
  var fsa=ordFsa(),bilOk=bilEntsperrt();
  openDialog('<h2>Ordner-Backup</h2><p>'+uiSatz('Speichert alles Wichtige in einer *Ordnerstruktur*, zum Beispiel auf einem USB-Stick oder einem Netzlaufwerk. Mit diesem Ordner lässt sich nach einem Totalverlust (alle Geräte weg) alles wieder aufbauen und weiterarbeiten.')+'</p>'+
    '<div class="fld"><label class="lab" for="obCode">Wiederherstellungsschlüssel des Inhabers (16 Ziffern)</label><input id="obCode" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"><span class="fhint">Nur nötig, solange das Backup noch nicht eingerichtet ist.'+qh('Mit dem Schlüssel bekommt das Backup den Notfall-Teil, der alles enthält. Ohne ihn lässt sich nach einem Totalverlust nicht alles zurückholen.')+'</span></div>'+
    '<label class="chkrow" style="margin:10px 0 0"><input type="checkbox" id="obLesbar" checked><span>Kunden, Aufträge, Rechnungen und Formulare lesbar mitspeichern (PDF und Excel, <b>unverschlüsselt</b>)</span></label>'+
    '<label class="chkrow" style="margin:6px 0 0"><input type="checkbox" id="obBilanz"'+(bilOk?' checked':' disabled')+'><span>Bilanz lesbar mitspeichern (PDF und Excel, <b>unverschlüsselt</b>)'+(bilOk?'':' · nur möglich, wenn die Bilanz entsperrt ist. Die verschlüsselte Bilanz steckt trotzdem im Backup.')+'</span></label>'+
    '<p class="hint" style="margin:10px 0 0">'+(fsa?'Du wählst gleich den Zielordner. Darin entsteht ein neuer Ordner <b>Ordner-Backup_…</b> mit Datum und Uhrzeit.':'Dieser Browser kann keinen Ordner beschreiben. Es entsteht <b>eine ZIP-Datei</b> mit derselben Ordnerstruktur. Nach dem Entpacken ist es dasselbe.')+'</p>'+
    '<p class="err" id="obErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" id="obGo" data-act="ord-go">Backup starten</button></div>',{center:true});
}
async function ordnerBackupGo(){
  var err=$('#obErr'),code=($('#obCode')||{}).value||'',lesbar=!!($('#obLesbar')||{}).checked,bilan=!!($('#obBilanz')||{}).checked&&bilEntsperrt();
  function fail(t){if(err)err.textContent=t;var b=$('#obGo');if(b)b.disabled=false}
  var go=$('#obGo');if(go)go.disabled=true;
  var cc='';
  if(String(code).trim()){
    if(!(await rescueOk(code)))return fail('Der Wiederherstellungsschlüssel stimmt nicht.');
    cc=String(code).replace(/[^0-9]/g,'')}
  var dirH=null;
  if(ordFsa()){
    try{dirH=await window.showDirectoryPicker({mode:'readwrite',id:'servicemappe-backup'})}
    catch(e){
      if(e&&e.name==='AbortError')return fail('');
      if(e&&e.name==='SecurityError')return fail('Diesen Ordner darf der Browser nicht beschreiben (z. B. «Dokumente» oder «Desktop» selbst). Bitte einen Unterordner oder einen Ordner auf dem USB-Stick wählen.');
      dirH=null}}
  closeDialog();
  return ordnerBackupRun({dir:dirH,code:cc,lesbar:lesbar,bilanz:bilan});
}
async function ordnerBackupRun(o){
  var now=Date.now(),stamp=fmtStamp(now),dev=fnDev(),sd=fnS(now),top=fnJoin('Ordner-Backup',dev,sd),fails=[],zip=o.dir?null:new ZipW(),sink,info={ret:false,bak:false,app:false,lesb:null,bil:0};
  function prog(t){var el=$('#texP');if(el)el.textContent=t}
  function tick(){return new Promise(function(r){setTimeout(r,0)})}
  openDialog('<h2>Ordner-Backup</h2><p id="texP">Wird vorbereitet …</p><p class="hint">Bitte die App geöffnet lassen, bis alles gespeichert ist.</p>',{modal:true});
  try{
    await tick();
    var root=null;if(o.dir)root=await o.dir.getDirectoryHandle(top,{create:true});
    sink=new OrdSink(root,top,zip);
    await bilFlush();await Local.flushAll();
    var W='01_Wiederherstellung/';
    /* 1. Mit dem Schlüssel das Backup einrichten */
    if(o.code&&!nfBereit()){try{if(await rescueOk(o.code))await inhEinrichten(o.code)}catch(e){console.warn(e)}}
    /* 2. Datensicherung (Teamschlüssel) */
    prog('Backup wird erstellt …');await tick();
    try{var _kp=await kombiPayload(allLive(),o.code);await sink.add(W+fnJoin('Backup',dev,sd)+'.json',_kp);info.bak=true;info.nf=/"(notfall|nfcode)":\{/.test(_kp)}catch(e){console.error(e);fails.push('Backup')}
    /* 3. App-Datei (nur wenn der Browser sie herausgibt) */
    if(location.protocol!=='file:')try{var rs=await fetch(location.href.split('#')[0],{cache:'no-store'});
      if(rs&&rs.ok){var ab=new Uint8Array(await rs.arrayBuffer());if(ab.length>500000&&String.fromCharCode.apply(null,ab.subarray(0,15)).toLowerCase().indexOf('<!doctype')===0){await sink.add(W+fnJoin('APP','v'+APP_BUILD_NR,fnD(now))+'.html',ab);info.app=true}}}catch(e){}
    /* 4. Kunden, Aufträge, Rechnungen, Formulare, Unterlagen (lesbar) */
    if(o.lesbar){prog('Kunden und Aufträge werden gesammelt …');await tick();
      try{info.lesb=await totalExportRun(sink.sub('02_Kunden_und_Auftraege'));if(info.lesb&&info.lesb.fails&&info.lesb.fails.length)fails.push(info.lesb.fails.length+' Dokument(e) im Export')}
      catch(e){console.error(e);fails.push('Kunden und Aufträge (lesbar)')}}
    /* 5. Bilanz (lesbar), nur bei entsperrter Bilanz */
    if(o.bilanz&&bilEntsperrt()){
      try{var first=bilFirstGj(),cur=bilGjOf(todayISO()),last=cur;bilRecs('gjahr').concat(bilRecs('buchung')).forEach(function(r){if(r.gj&&r.gj>last)last=r.gj});
        for(var y=first||cur;y<=last;y++){
          if(!bilRecs('buchung').some(function(r){return r.gj===y})&&!bilRecs('gjahr').some(function(r){return r.gj===y}))continue;
          prog('Bilanz '+bilGjLabel(y)+' wird erstellt …');await tick();
          var lb=bilGjLabel(y),dd=fnD(now);
          await sink.add('03_Bilanz/'+fnJoin('BIL',lb,dd)+'.pdf',await bilPdfBytes(y));
          await sink.add('03_Bilanz/'+fnJoin('JOU',lb,dd)+'.xlsx',await bilJournalBytes(y));
          await sink.add('03_Bilanz/'+fnJoin('KTO',lb,dd)+'.xlsx',await bilKontenBytes(y));info.bil++}}
      catch(e){console.error(e);fails.push('Bilanz (lesbar)')}}
    /* 6. Anleitung und Prüfsummen */
    prog('Anleitung und Prüfsummen …');await tick();
    var st=settings(),d0=fnD(now),total=sink.files.length,bytes=sink.bytes;
    var txt='ORDNER-BACKUP '+String(st.firma||'SERVICEMAPPE').toUpperCase()+'\r\nErstellt am '+stamp+' auf «'+Dev.label()+'»'+(Auth.user?' durch '+Auth.user.name:'')+'\r\nApp-Version '+APP_VERSION+' (Build '+APP_BUILD_NR+')\r\n\r\n'+
      'WAS IST DAS?\r\nEine vollständige Sicherung in einer Ordnerstruktur. Damit lässt sich nach einem Totalverlust (alle Geräte weg) alles wieder aufbauen und weiterarbeiten.\r\n\r\n'+
      'INHALT\r\n'+
      '01_Wiederherstellung\\\r\n'+
      
      '   Backup_….json   '+(info.bak?(info.nf?'Backup: ALLES in einer Datei (Benutzer, Einstellungen, Kunden, Aufträge, Dokumente, Bilanz). Auf einem Gerät des Teams einlesen (Admin → Daten & Archiv → Backup einpflegen) oder nach einem Totalverlust auf der Startseite mit '+nfWomit()+'.':'Backup: alle Daten, verschlüsselt, aber OHNE Notfall-Teil (Backup noch nicht eingerichtet). Nur auf einem Gerät des Teams einlesbar (Admin → Daten & Archiv → Backup einpflegen).'):'NICHT ERSTELLT.')+'\r\n'+
      '   APP_v….html  '+(info.app?'Die App selbst, in der Version dieses Backups.':'nicht enthalten: Dieser Browser gibt die App-Datei nicht heraus. Bitte die zuletzt gelieferte App-Datei (APP_v'+APP_BUILD_NR+'_….html) separat aufbewahren.')+'\r\n'+
      (o.lesbar?'02_Kunden_und_Auftraege\\\r\n   Pro Kunde ein Ordner mit allen PDF-Dokumenten, dazu DATEN_….xlsx (alle Tabellen) und REST_….xlsx (offene Posten). Lesbar, unverschlüsselt.\r\n':'')+
      (info.bil?'03_Bilanz\\\r\n   Bilanz und Erfolgsrechnung (PDF), Journal und Kontenplan (Excel) pro Geschäftsjahr. Lesbar, unverschlüsselt.\r\n':(o.bilanz?'':'   (Bilanz lesbar: nicht enthalten. Die verschlüsselte Bilanz steckt im Backup.)\r\n'))+
      '00_PRUEFSUMMEN_'+d0+'.txt   Prüfsumme (SHA-256) jeder Datei. In der App unter Admin → Daten & Archiv → «Backup-Ordner prüfen» (Chrome/Edge).\r\n\r\n'+
      'SO KOMMT MAN ZURÜCK\r\n'+
      'A) Mindestens ein Gerät des Teams ist noch da: dort Admin → Daten & Archiv → «Backup einpflegen» und die Datei Backup_….json wählen.\r\n'+
      'B) Alle Geräte sind weg: 1. Die App-Datei öffnen (APP_….html aus diesem Ordner oder die zuletzt gelieferte Version) und immer im selben Browser verwenden. 2. Auf der Startseite «Aus Backup wiederherstellen» die Datei Backup_….json mit '+nfWomit()+' einpflegen. 3. Danach wie gewohnt anmelden. 4. Bilanz: das Bilanz-Schlüsselwort eingeben.\r\n'+
      'C) Nur nachlesen: Die Ordner 02 und 03 enthalten die wichtigsten Daten als PDF und Excel. Sie lassen sich ohne die App öffnen.\r\n\r\n'+
      'WICHTIG\r\n'+
      '- Die Ordner 02 und 03 sind NICHT verschlüsselt und enthalten Kundendaten. Den Ordner sicher aufbewahren (z. B. USB-Stick im Tresor).\r\n'+
      '- Auf einem neuen Gerät öffnet das Backup nur mit '+nfWomit()+', die Bilanz nur mit dem Bilanz-Schlüsselwort. Beides getrennt vom Backup aufbewahren.\r\n'+
      '- Mindestens einmal pro Woche ein Backup erstellen und eine Kopie an einem anderen Ort aufbewahren (nicht im selben Gebäude).\r\n\r\n'+
      'ZAHLEN\r\n'+(info.lesb?info.lesb.kunden+' Kunden, '+info.lesb.auftraege+' Aufträge, '+info.lesb.nDocs+' PDF-Dokumente, '+info.lesb.nAnl+' Unterlagen, '+info.lesb.nOffen+' offene Rechnungen über CHF '+chf(info.lesb.sumOffen)+'.\r\n':'')+
      (info.bil?info.bil+' Geschäftsjahr(e) der Bilanz.\r\n':'')+total+' Dateien, '+ordGroesse(bytes)+' (ohne diese Anleitung und die Prüfsummen).\r\n'+
      (fails.length?'\r\nNICHT ERSTELLT WERDEN KONNTE:\r\n- '+fails.join('\r\n- ')+'\r\n':'')+
      '\r\n'+fnLegendText();
    await sink.add('00_LIESMICH_'+d0+'.txt',txt);
    var sums=sink.files.map(function(f){return f.h+'  '+f.n+'  '+f.p}).join('\r\n');
    await sink.add('00_PRUEFSUMMEN_'+d0+'.txt','SHA-256  Bytes  Datei\r\n'+sums+'\r\n');
    var ok=true;
    if(zip){prog('ZIP-Datei wird gespeichert …');await tick();ok=await saveFile(top+'.zip',zip.blob(),'application/zip')}
    closeDialog();
    if(ok){markExport();audit('Ordner-Backup erstellt ('+total+' Dateien'+(info.ret||info.nf?', mit Notfall-Teil':', ohne Notfall-Teil')+')')}
    var warn=[];if(!info.ret&&!info.nf)warn.push('Der <b>Notfall-Teil fehlt</b> (kein Wiederherstellungsschlüssel eingegeben). Ohne ihn lässt sich nach einem Totalverlust nicht alles zurückholen.');
    if(fails.length)warn.push('Nicht erstellt werden konnte: '+esc(fails.join(', '))+'.');
    openDialog('<h2>Ordner-Backup '+(ok?'gespeichert':'nicht gespeichert')+'</h2><p>'+(zip?'Die ZIP-Datei <b>'+esc(top)+'.zip</b>':'Der Ordner <b>'+esc(top)+'</b>')+' enthält '+(total+2)+' Dateien ('+ordGroesse(bytes)+').</p>'+
      ((info.ret||info.nf)&&info.bak?'<p>Das Backup mit Notfall-Teil ist dabei. Die Anleitung zur Wiederherstellung steht in <b>00_LIESMICH_'+esc(d0)+'.txt</b>.</p>':'')+
      (warn.length?'<p class="err" style="margin:8px 0">'+warn.join('<br>')+'</p>':'')+
      '<p class="hint">Der Ordner enthält lesbare Kundendaten. Bitte sicher aufbewahren und nicht nur an einem Ort.</p><div class="foot"><button class="btn primary" data-act="dlg-close">OK</button></div>',{center:true});
  }catch(e){console.error(e);closeDialog();toast('Ordner-Backup fehlgeschlagen: '+(e&&e.message||e))}
}
/* Backup-Ordner prüfen: Prüfsummen aller Dateien nachrechnen (nur mit Ordnerzugriff, Chrome/Edge) */
async function ordnerPruefen(){
  if(!ordFsa()){toast('Dieser Browser kann Ordner nicht lesen. Bitte Chrome oder Edge am Computer verwenden.');return}
  var dir;try{dir=await window.showDirectoryPicker({mode:'read',id:'servicemappe-backup'})}catch(e){if(e&&e.name!=='AbortError')toast('Der Ordner konnte nicht geöffnet werden');return}
  openDialog('<h2>Backup-Ordner prüfen</h2><p id="texP">Prüfsummen werden gelesen …</p>',{modal:true});
  function prog(t){var el=$('#texP');if(el)el.textContent=t}
  try{
    var sumH=null,sumName='';
    for await(var ent of dir.entries()){if(ent[1].kind==='file'&&/^00_PRUEFSUMMEN_.*\.txt$/.test(ent[0])&&ent[0]>sumName){sumName=ent[0];sumH=ent[1]}}
    if(!sumH){closeDialog();openDialog('<h2>Backup-Ordner prüfen</h2><p class="err">'+uiSatz('In diesem Ordner liegt keine Datei 00_PRUEFSUMMEN_….txt. Bitte den Ordner *Ordner-Backup_…* selbst wählen, nicht den Ordner darüber.')+'</p><div class="foot"><button class="btn primary" data-act="dlg-close">OK</button></div>',{center:true});return}
    var lines=(await (await sumH.getFile()).text()).split(/\r?\n/).slice(1).filter(Boolean),bad=[],miss=[],okN=0;
    for(var i=0;i<lines.length;i++){
      var m=/^([0-9a-f]{64})\s+(\d+)\s+(.+)$/.exec(lines[i]);if(!m)continue;
      if(i%5===0){prog('Datei '+(i+1)+' von '+lines.length+' …');await new Promise(function(r){setTimeout(r,0)})}
      try{var parts=m[3].split('/'),d=dir;for(var j=0;j<parts.length-1;j++)d=await d.getDirectoryHandle(parts[j]);
        var f=await (await d.getFileHandle(parts[parts.length-1])).getFile(),u8=new Uint8Array(await f.arrayBuffer());
        if(u8.length!==+m[2]||(await ordSha(u8))!==m[1])bad.push(m[3]);else okN++}
      catch(e){miss.push(m[3])}}
    closeDialog();
    var gut=!bad.length&&!miss.length;
    openDialog('<h2>Backup-Ordner prüfen</h2><p>'+(gut?'<b>Alles in Ordnung.</b> ':'<b class="err">Der Ordner ist nicht vollständig oder wurde verändert.</b> ')+okN+' von '+lines.length+' Dateien stimmen mit den Prüfsummen überein.</p>'+
      (miss.length?'<p class="err" style="margin:6px 0">Fehlen: '+esc(miss.slice(0,8).join(', '))+(miss.length>8?' und '+(miss.length-8)+' weitere':'')+'</p>':'')+
      (bad.length?'<p class="err" style="margin:6px 0">Verändert oder beschädigt: '+esc(bad.slice(0,8).join(', '))+(bad.length>8?' und '+(bad.length-8)+' weitere':'')+'</p>':'')+
      '<div class="foot"><button class="btn primary" data-act="dlg-close">OK</button></div>',{center:true});
  }catch(e){console.error(e);closeDialog();toast('Die Prüfung ist fehlgeschlagen')}
}

function fileSafe(s){return String(s||'').trim().replace(/[^\wäöüÄÖÜéèàç.-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,60)}

/* ---------- Dateinamen: ein einheitliches, kurzes Schema ----------
   Aufbau immer ART_BEZUG_DATUM.endung, von Hand lesbar auch in unsortierten Listen:
   - Dokumente zu einem Auftrag beginnen mit der Nummer:   A-2026-0042_KV_2026-11-20.pdf   (Nr. · Art · Datum)
   - Rechnungen beginnen mit der Rechnungs-Nr.:            R-2026-0042_RE_2026-12-01.pdf
   - Alles andere beginnt mit der Art (2–4 Grossbuchstaben): Backup_G1_2026-11-22_1530.json     (Art · Gerät · Datum · Uhrzeit)
   Das Datum steht immer als JJJJ-MM-TT, so ordnet jede Dateiliste von selbst nach Datum. Keine Kundennamen, keine Leerzeichen.
   Die Legende steht im Admin unter «Daten & Archiv → Dateinamen» und in der LIESMICH.txt des Totalexports. */
function fnT(t){var d=t?new Date(t):new Date();return pad2(d.getHours())+pad2(d.getMinutes())}
function fnD(t){return isoOf(t||Date.now())}
function fnS(t){return fnD(t)+'_'+fnT(t)}
function fnJoin(){var p=[];for(var i=0;i<arguments.length;i++){var x=arguments[i];if(x==null||x==='')continue;x=fileSafe(String(x));if(x)p.push(x)}return p.join('_')}
function fnShort(s,max){return fileSafe(String(s||'').replace(/\.[A-Za-z0-9]{2,5}$/,'')).slice(0,max||24).replace(/_+$/,'')}
function fnDev(){var n=0;try{n=Dev.num()}catch(e){}return n?'G'+n:fnShort(Dev.name(),12)}
function fnPerson(name){var w=String(name||'').trim().split(/\s+/);return fnShort(w[w.length-1]||'',14)}
function fnUn(a,i,name){return fnJoin(auftragKey(a),'UN'+pad2(i+1),fnShort(name,24))}
var FN_LEGENDE=[
  ['Dokumente zu einem Auftrag','Auftrags-Nr. · Art · Datum','A-2026-0042_KV_2026-11-20.pdf',[['KV','Kostenvoranschlag'],['EU','Erste Übersicht (statt Auftrags-Nr. die Kunden-Nr.)'],['SR1','Servicerapport, Servicegang 1 (SR2, SR3 …)'],['IN1','Installation, Servicegang 1'],['WR1','Werkstattrapport, Servicegang 1'],['IB1','Infoblatt, Servicegang 1'],['ZB1','Zwischenbericht, Servicegang 1'],['AI1','Auftragsinfos, Servicegang 1'],['KA','Kundenanfrage'],['ZA','Zahlungsaufforderung (Verkauf)'],['LL','Lagerliste'],['ET','Etiketten'],['FO01','Foto (FO02, FO03 …)'],['UN01','Unterlage (UN02, UN03 …)']]],
  ['Rechnungen','Rechnungs-Nr. · Art · Datum','R-2026-0042_RE_2026-12-01.pdf',[['RE','Rechnung'],['M1','1. Mahnung (M2 = 2. Mahnung)'],['GS','Gutschrift (zur stornierten Rechnung)'],['TR','Teilrechnung (Nr. endet auf -T1, -T2 …)']]],
  ['Sicherungen, Abgleich, Updates','Art · Gerät · Datum · Uhrzeit','Backup_G1_2026-11-22_1530.json',[['Backup','Alles in einer Datei: die Daten (verschlüsselt) und der Notfall-Teil für den Wiederherstellungsschlüssel; G1 = Gerät 1'],['Backup-Extra','Extra-Backup: Gerät 1 (Datensicherung-Extra_G1_…) und Gerät 2 (Datensicherung-Extra_G2_…) erstellen es alle 2 Monate von selbst. Inhalt wie das Backup, eigener Zeitgeber, wird nie überschrieben'],['Abgleich','Abgleich-Datei; …_1von3 = Teil 1 von 3'],['Einladung','Für ein neues Gerät'],['APP','App-Datei; APP_v127_2026-11-23.html = Version 127']]],
  ['Exporte und Listen','Art · Bezug · Datum','Totalexport_2026-11-22_1530.zip',[['Totalexport','Alles in einer ZIP-Datei'],['Ordner-Backup','Ordner (oder ZIP) mit Backup, Kunden, Aufträgen und Bilanz'],['ANL','Anleitung zur App (PDF), z. B. ANL_App-1.85_2026-12-08.pdf'],['AUS','Datenauskunft zu einem Kunden'],['AUF','Auftragsliste'],['ERS','Ersatzteile'],['KAT','Produktkatalog'],['MWST','MWST-Abrechnung; Soll = nach Rechnungsdatum, Ist = nach Zahlung'],['RL','Rechnungsliste'],['OP','Offene Posten (Debitoren)'],['SPE','Spesen eines Mitarbeiters'],['ZE','Zeiterfassung eines Mitarbeiters'],['BES','Bestellliste'],['SIC','Sicherheits-Merkblatt'],['BIL','Bilanz und Erfolgsrechnung (PDF), Bezug = Geschäftsjahr'],['JOU','Journal mit allen Buchungen (Excel)'],['KTO','Kontenplan mit Salden (Excel)'],['ABS','Jahresabschluss-Archiv (ZIP mit BIL, JOU, KTO und LIESMICH)']]]
];
function fnLegendHTML(){
  return '<div class="card" id="fnLegende"><h2>Dateinamen</h2><p class="hint" style="margin:0 0 10px">Alle Dateien der App heissen nach demselben Schema: <b>Art, Bezug, Datum</b>. Das Datum steht als JJJJ-MM-TT, darum ordnet jede Dateiliste von selbst nach Datum. Kundennamen stehen nicht im Dateinamen, die Auftrags- oder Rechnungs-Nr. genügt.</p>'+
    FN_LEGENDE.map(function(g){return '<details class="qshelp"><summary>'+esc(g[0])+' <small style="opacity:.7">· '+esc(g[2])+'</small></summary><p class="hint" style="margin:6px 0">Aufbau: '+esc(g[1])+'</p><table class="mini"><tbody>'+g[3].map(function(r){return '<tr><td data-l="Kürzel"><b>'+esc(r[0])+'</b></td><td data-l="Bedeutung">'+esc(r[1])+'</td></tr>'}).join('')+'</tbody></table></details>'}).join('')+
    '<p class="hint" style="margin:10px 0 0">Im Totalexport: <b>Kunden/Nachname_Kunden-Nr./Auftrags-Nr./</b> mit allen Dokumenten des Auftrags; ersetzte Fassungen liegen im Ordner «Alt».</p></div>'}
function fnLegendText(){
  var o='Dateinamen: ART_BEZUG_DATUM, Datum als JJJJ-MM-TT.\r\n';
  FN_LEGENDE.forEach(function(g){o+='\r\n'+g[0]+' ('+g[1]+', z. B. '+g[2]+')\r\n';g[3].forEach(function(r){o+='  '+r[0]+' = '+r[1]+'\r\n'})});
  return o}
function b64ToBytes(b){var s=atob(b),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}

/* ---------- Anleitung zur App: PDF in der App abgelegt. Anzeige und Download für alle Rollen (Admin, Mitarbeiter, Lehrlinge) ---------- */
var ANL_STAND='2026-12-15',ANL_SEITEN=12;   /* freie Ausgabe */
function anlName(){var _l=anlLg();return fnJoin(_l?'ANL_'+_l.toUpperCase():'ANL','App-'+APP_VERSION,ANL_STAND)+'.pdf'}
function anlLg(){var l=uiLang();if(!l||l==='de')return '';return document.getElementById('anlPdf_'+l)?l:'en'}
function anlB64(){var _l=anlLg(),el=document.getElementById(_l?'anlPdf_'+_l:'anlPdf');return el?String(el.textContent||'').replace(/\s+/g,''):''}
function anlMB(){var n=anlB64().length;return n?(n*0.75/1048576).toFixed(1).replace('.',','):''}
function anlOpen(){var b=anlB64();if(!b){toast('Die Anleitung ist in dieser Version nicht enthalten.');return}
  closeDialog();infoPdfView({name:'Anleitung zur App',data:b,search:true});PV_NAME=anlName()}
async function anlLaden(){var b=anlB64();if(!b){toast('Die Anleitung ist in dieser Version nicht enthalten.');return}
  try{if(await saveFile(anlName(),b64d(b),'application/pdf'))toast('PDF geladen: '+anlName())}catch(e){console.error(e);toast('Die Anleitung konnte nicht gespeichert werden.')}}
function anlText(){return 'Die App kurz erklärt, mit Bildern, Schritt für Schritt. Für Mitarbeiter, Lehrlinge und Admin, mit Suche. A4, '+ANL_SEITEN+' Seiten'+(anlMB()?', '+anlMB()+' MB':'')+'. Version '+esc(APP_VERSION)+' · Stand '+esc(APP_STAND)+'.'}
function anlMenuHTML(){
  return '<div class="menu"><button data-act="anl-open">'+I.eye+'<div>Anzeigen<span>Direkt in der App lesen, mit Suche</span></div></button>'+
    '<button data-act="anl-dl">'+I.pdf+'<div>Herunterladen (PDF)<span>'+esc(anlName())+'</span></div></button></div>'}
function anlCardHTML(){
  return '<div class="card anlcard"><h2>Anleitung zur App</h2><p class="hint" style="margin:0 0 10px">'+anlText()+'</p>'+anlMenuHTML()+'</div>'}
function anlDialog(){
  openDialog('<h2>Anleitung zur App</h2><p class="hint" style="margin:0 0 12px">'+anlText()+'</p>'+anlMenuHTML()+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>',{center:true})}



/* ---------- Schweizer QR-Rechnung (Implementation Guidelines v2.3, strukturierte Adressen) ---------- */
var QRB={
  clean:function(s){return String(s||'').replace(/\s+/g,'').toUpperCase()},
  mod97:function(str){var r=0;for(var i=0;i<str.length;i++){var c=str[i],v=/[0-9]/.test(c)?c:String(c.charCodeAt(0)-55);for(var j=0;j<v.length;j++)r=(r*10+(+v[j]))%97}return r},
  ibanValid:function(iban){iban=this.clean(iban);if(!/^(CH|LI)\d{2}[0-9A-Z]{17}$/.test(iban))return false;return this.mod97(iban.slice(4)+iban.slice(0,4))===1},
  isQrIban:function(iban){iban=this.clean(iban);var iid=+iban.slice(4,9);return iid>=30000&&iid<=31999},
  fmtIban:function(iban){return this.clean(iban).replace(/(.{4})/g,'$1 ').trim()},
  /* Creditor Reference ISO 11649 (RF) */
  scor:function(base){base=String(base||'').toUpperCase().replace(/[^0-9A-Z]/g,'').slice(-21)||'0';var chk=98-this.mod97(base+'RF00');return 'RF'+(chk<10?'0':'')+chk+base},
  fmtScor:function(r){return r.replace(/(.{4})/g,'$1 ').trim()},
  /* QR-Referenz: 26 Ziffern + Prüfziffer Modulo 10 rekursiv */
  qrr:function(base){var d=String(base||'').replace(/\D/g,'');d=('0'.repeat(26)+d).slice(-26);var t=[0,9,4,6,8,2,7,1,3,5],c=0;for(var i=0;i<d.length;i++)c=t[(c+(+d[i]))%10];return d+((10-c)%10)},
  fmtQrr:function(r){return r.slice(0,2)+' '+r.slice(2).replace(/(.{5})/g,'$1 ').trim()},
  splitStreet:function(s){s=String(s||'').trim();var m=/^(.*?)[\s,]+(\d+\s?[a-zA-Z]?(?:[-\/]\d+[a-zA-Z]?)?)$/.exec(s);return m?{strasse:m[1].trim(),nr:m[2].replace(/\s/g,'')}:{strasse:s,nr:''}},
  amount:function(n){return (Math.round(n*100)/100).toFixed(2)},
  fmtAmount:function(n){var s=this.amount(n).split('.');return s[0].replace(/\B(?=(\d{3})+(?!\d))/g,' ')+'.'+s[1]},
  /* data: {iban, cr:{name,strasse,nr,plz,ort,land}, amount, ccy, db:{...}|null, refType, ref, msg} */
  payload:function(d){
    function a(x){return x?['S',x.name,x.strasse,x.nr||'',x.plz,x.ort,x.land||'CH']:['','','','','','','']}
    var L=['SPC','0200','1',this.clean(d.iban)].concat(a(d.cr)).concat(['','','','','','','']).concat([d.amount!=null?this.amount(d.amount):'',d.ccy||'CHF']).concat(a(d.db))
      .concat([d.refType,d.ref||'',(d.msg||'').slice(0,140),'EPD']);
    return L.map(function(x){return String(x==null?'':x).replace(/[\r\n]+/g,' ').trim()}).join('\n');
  }
};
/* Zahlteil unten auf eine A4-Seite zeichnen (pdf-lib) */
async function drawQrBill(page,helv,helvB,clean,d){
  var EN=d.lang==='en',mm=72/25.4,ink=PDFLib.rgb(0,0,0),W=210*mm;
  function T(s,x,ymm,size,bold){page.drawText(clean(s),{x:x*mm,y:(105-ymm)*mm-size*0.8,size:size,font:bold?helvB:helv,color:ink})}
  function dash(x1,y1,x2,y2){page.drawLine({start:{x:x1*mm,y:y1*mm},end:{x:x2*mm,y:y2*mm},thickness:0.5,color:ink,dashArray:[2,2]})}
  // Trennlinien und Hinweis
  dash(0,105,210,105);dash(62,0,62,105);
  var note=clean(EN?'Separate before paying in':t_('Vor der Einzahlung abzutrennen'));page.drawText(note,{x:W/2-helv.widthOfTextAtSize(note,6.5)/2,y:106.5*mm,size:6.5,font:helv,color:ink});
  function addr(x){return [x.name,[x.strasse,x.nr].filter(Boolean).join(' '),[x.plz,x.ort].filter(Boolean).join(' ')]}
  var crLines=[QRB.fmtIban(d.iban)].concat(addr(d.cr));
  var refTxt=d.refType==='QRR'?QRB.fmtQrr(d.ref):(d.refType==='SCOR'?QRB.fmtScor(d.ref):'');
  // Empfangsschein (links, 62 mm)
  var y=5;T(EN?'Receipt':t_('Empfangsschein'),5,y,11,true);y+=12;
  T((EN?'Account / Payable to':t_('Konto / Zahlbar an')),5,y,6,true);y+=3.2;crLines.forEach(function(l){pdfWrap(helv,clean(l),8,52*mm).slice(0,3).forEach(function(z){T(z,5,y,8);y+=3.4})});y+=2.2;
  if(refTxt){T((EN?'Reference':t_('Referenz')),5,y,6,true);y+=3.2;T(refTxt,5,y,8);y+=5.6}
  T((EN?(d.db?'Payable by':'Payable by (name/address)'):(d.db?t_('Zahlbar durch'):t_('Zahlbar durch (Name/Adresse)'))),5,y,6,true);y+=3.2;
  if(d.db){addr(d.db).forEach(function(l){pdfWrap(helv,clean(l),8,52*mm).slice(0,3).forEach(function(z){T(z,5,y,8);y+=3.4})})}else{corner(5,y,52,20);y+=20}
  T((EN?'Currency':t_('Währung')),5,68,6,true);T((EN?'Amount':t_('Betrag')),22,68,6,true);T(d.ccy||'CHF',5,71.5,8);
  if(d.amount!=null)T(QRB.fmtAmount(d.amount),22,71.5,8);else corner(27,70,30,10);
  var an=clean(EN?'Acceptance point':t_('Annahmestelle'));page.drawText(an,{x:57*mm-helvB.widthOfTextAtSize(an,6),y:(105-82)*mm-5,size:6,font:helvB,color:ink});
  // Zahlteil (rechts ab 62 mm)
  T(EN?'Payment part':t_('Zahlteil'),67,5,11,true);
  var q=qrcode(0,'M');q.addData(unescape(encodeURIComponent(QRB.payload(d))),'Byte');q.make();
  var n=q.getModuleCount(),size=46*mm,cell=size/n,x0=67*mm,y0=(105-17-46)*mm;
  page.drawRectangle({x:x0,y:y0,width:size,height:size,color:PDFLib.rgb(1,1,1)});
  for(var r=0;r<n;r++){var c=0;while(c<n){if(q.isDark(r,c)){var s=c;while(c<n&&q.isDark(r,c))c++;page.drawRectangle({x:x0+s*cell,y:y0+size-(r+1)*cell,width:(c-s)*cell+0.02,height:cell+0.02,color:ink})}else c++}}
  // Schweizerkreuz 7 × 7 mm
  var cx=x0+size/2,cy=y0+size/2,k=7*mm;
  page.drawRectangle({x:cx-k/2,y:cy-k/2,width:k,height:k,color:PDFLib.rgb(1,1,1)});
  var b=6.4*mm;page.drawRectangle({x:cx-b/2,y:cy-b/2,width:b,height:b,color:ink});
  var bw=1.17*mm,bl=3.9*mm;page.drawRectangle({x:cx-bw/2,y:cy-bl/2,width:bw,height:bl,color:PDFLib.rgb(1,1,1)});page.drawRectangle({x:cx-bl/2,y:cy-bw/2,width:bl,height:bw,color:PDFLib.rgb(1,1,1)});
  T((EN?'Currency':t_('Währung')),67,68,8,true);T((EN?'Amount':t_('Betrag')),87,68,8,true);T(d.ccy||'CHF',67,72,10);
  if(d.amount!=null)T(QRB.fmtAmount(d.amount),87,72,10);else corner(78,71,40,15);
  y=5;var X=118;
  T((EN?'Account / Payable to':t_('Konto / Zahlbar an')),X,y,8,true);y+=4;crLines.forEach(function(l){pdfWrap(helv,clean(l),10,(210-5-X)*mm).slice(0,3).forEach(function(z){T(z,X,y,10);y+=4.2})});y+=2.5;
  if(refTxt){T((EN?'Reference':t_('Referenz')),X,y,8,true);y+=4;T(refTxt,X,y,10);y+=6.7}
  if(d.msg){T(EN?'Additional information':t_('Zusätzliche Informationen'),X,y,8,true);y+=4;pdfWrap(helv,clean(d.msg),10,(210-5-X)*mm).slice(0,2).forEach(function(l){T(l,X,y,10);y+=4.2});y+=2.5}
  T((EN?(d.db?'Payable by':'Payable by (name/address)'):(d.db?t_('Zahlbar durch'):t_('Zahlbar durch (Name/Adresse)'))),X,y,8,true);y+=4;
  if(d.db){addr(d.db).forEach(function(l){pdfWrap(helv,clean(l),10,(210-5-X)*mm).slice(0,3).forEach(function(z){T(z,X,y,10);y+=4.2})})}else corner(X,y,65,25);
  function corner(xm,ym,wm,hm){var L=3*mm,x=xm*mm,yt=(105-ym)*mm,yb=(105-ym-hm)*mm,xr=(xm+wm)*mm;
    [[x,yt,x+L,yt],[x,yt,x,yt-L],[xr,yt,xr-L,yt],[xr,yt,xr,yt-L],[x,yb,x+L,yb],[x,yb,x,yb+L],[xr,yb,xr-L,yb],[xr,yb,xr,yb+L]].forEach(function(l){page.drawLine({start:{x:l[0],y:l[1]},end:{x:l[2],y:l[3]},thickness:0.75,color:ink})})}
}

