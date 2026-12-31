/* ⟪Baustein treuh225⟫ */
/* ===== 2.25: Export für den Treuhänder =====
   Wunsch 21.12. («beides»): Die Buchhaltung der App soll sich ohne Abtippen an den Treuhänder geben lassen.
   - Banana Buchhaltung: Textdatei mit Spaltenüberschriften (Tabulator): Date, Doc, Description, AccountDebit,
     AccountCredit, Amount. Mehrzeilige Buchungen als Zeilen mit gleicher Doc-Nummer, je nur Soll oder Haben.
   - CSV für Abacus, bexio und andere: Strichpunkt, UTF-8 mit BOM, Datum JJJJ-MM-TT, Spalten werden beim Einlesen zugeordnet.
   - Paket (ZIP): beide Dateien, Journal und Salden als Excel, Bilanz als PDF, Merkblatt als PDF.
   Abacus hat ein eigenes Format mit 64 Feldern (AbaConnect); das bauen wir nicht nach. Die CSV lässt sich dort zuordnen. */
function thEintraege(gj){var sm=bilStornoMap(),L=bilRecs('buchung').filter(function(r){return r.gj===gj});
  L.sort(function(a,b){return a.datum<b.datum?-1:a.datum>b.datum?1:(a.createdAt||0)-(b.createdAt||0)});
  return L.map(function(r){var z=(r.z||[]).map(function(l){return {k:String(l.k||''),s:bc(l.s),h:bc(l.h)}}).filter(function(l){return l.k&&(l.s||l.h)});
    return {datum:r.datum,nr:String(r.nr||''),beleg:String(r.beleg||''),text:String(r.text||''),z:z,st:r.storno?'Storno':(sm[r.id]?'storniert':'')}})}
function thClean(t){return String(t||'').replace(/[\t\r\n]+/g,' ').replace(/\s{2,}/g,' ').trim()}
function thAmt(c){return (Math.round(c)/gT()).toFixed(gS())}
/* Zeilen: einfache Buchung = 1 Zeile Soll/Haben; mehrteilige = je Zeile nur Soll oder Haben, gleiche Beleg-Nr. */
function thZeilen(gj){var out=[];
  thEintraege(gj).forEach(function(e){var S=e.z.filter(function(l){return l.s>0}),H=e.z.filter(function(l){return l.h>0}),txt=thClean(e.text)+(e.beleg?' ('+thClean(e.beleg)+')':'');
    if(S.length===1&&H.length===1&&S[0].s===H[0].h&&!S[0].h&&!H[0].s)out.push({d:e.datum,nr:e.nr,ref:e.beleg,t:txt,soll:S[0].k,haben:H[0].k,c:S[0].s,st:e.st});
    else e.z.forEach(function(l){if(l.s)out.push({d:e.datum,nr:e.nr,ref:e.beleg,t:txt,soll:l.k,haben:'',c:l.s,st:e.st});if(l.h)out.push({d:e.datum,nr:e.nr,ref:e.beleg,t:txt,soll:'',haben:l.k,c:l.h,st:e.st})})});
  return out}
function thBanana(gj){return [['Date','Doc','Description','AccountDebit','AccountCredit','Amount']].concat(thZeilen(gj).map(function(x){return [x.d,x.nr,x.t,x.soll,x.haben,thAmt(x.c)]})).map(function(r){return r.join('\t')}).join('\r\n')+'\r\n'}
function thCsvF(v){v=String(v==null?'':v);return /[;"\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function thCsv(gj){return '\ufeff'+[['Datum','Beleg-Nr.','Referenz','Text','Soll','Haben','Betrag','Währung','Status'].map(function(x){return inS(x)})].concat(thZeilen(gj).map(function(x){return [x.d,x.nr,x.ref,x.t,x.soll,x.haben,thAmt(x.c),wCode(),inS(x.st||'')]})).map(function(r){return r.map(thCsvF).join(';')}).join('\r\n')+'\r\n'}
function thBytes(s){return new TextEncoder().encode(s)}
var TH_INTRO='Dieses Paket enthält alle Buchungen eines Geschäftsjahres aus der Buchhaltung der App. Die Kontennummern folgen dem Kontenrahmen KMU.';
var TH_TEILE=[['Was im Paket ist',['Banana_….txt: alle Buchungen für Banana Buchhaltung.','Buchungen_….csv: alle Buchungen mit Soll, Haben und Betrag, für Abacus, bexio und andere Programme.','JOU_….xlsx: das Journal mit allen Buchungen, auch Stornos.','KTO_….xlsx: Kontenplan mit Salden, Bilanz und Erfolgsrechnung.','BIL_….pdf: Bilanz und Erfolgsrechnung.','Belege: Rechnungen und Quittungen der Lieferanten, soweit sie in der App erfasst sind.']],
  ['In Banana einlesen',['In Banana: Aktionen › In Buchhaltung importieren › Buchungen. Die Bezeichnungen können je nach Version leicht abweichen.','Als Format «Textdatei mit Spaltenüberschriften» wählen und die Datei Banana_….txt angeben.','Die Konten müssen in Banana schon bestehen. Fehlende Konten zuerst anlegen.','Die MWST steht als eigene Zeile auf den MWST-Konten (z. B. 2200 und 1170), nicht über MWST-Codes.']],
  ['Für Abacus, bexio und andere',['Die CSV-Datei hat pro Zeile Datum, Beleg-Nr., Text, Soll-Konto, Haben-Konto und Betrag.','Trennzeichen ist der Strichpunkt, das Datum steht als JJJJ-MM-TT, Beträge mit Punkt.','Beim Einlesen die Spalten zuordnen. Mehrteilige Buchungen haben dieselbe Beleg-Nr.']],
  ['Gut zu wissen',['Stornos stehen als eigene Buchung im Journal. Die ursprüngliche Buchung bleibt sichtbar.','Alle Beträge in CHF. Die Belege selbst (Rechnungen, Quittungen) liegen in der App und gehören zur Buchhaltung.','Fragen zu den Zahlen beantwortet die Firma, die das Paket geschickt hat.']]];
async function thMerkblattBytes(gj){var l=hlfLg();try{setDocLg(l)}catch(e){}
  var o=await reportDoc(l),ink=o.ink,rtl=/^(ar|fa)$/.test(l),C=smPal();
  o.head(hlfT('FÜR DEN TREUHÄNDER',l),hlfT('Buchhaltung aus David’s APP übernehmen',l)+' · '+bilGjLabel(gj));
  o.para(hlfT(TH_INTRO,l),9.5,{color:o.grey});o.y-=6;
  function bar(t){if(!rtl){o.bar(t);return}o.need(30+4*13.5);o.y-=6;smSpaced(o.page,o.clean(String(t)),o.R,o.y,7.4,o.helvB,C.steD,0,true);
    o.page.drawLine({start:{x:o.L,y:o.y-5},end:{x:o.R,y:o.y-5},thickness:0.4,color:C.steM});o.y-=21}
  TH_TEILE.forEach(function(t){o.need(48);bar(hlfT(t[0],l));
    t[1].forEach(function(x){o.need(16);o.page.drawText('•',{x:rtl?o.R-o.helvB.widthOfTextAtSize('•',9.5):o.L,y:o.y,size:9.5,font:o.helvB,color:ink});
      o.para(hlfT(x,l),9.5,rtl?{x:o.L,w:o.R-o.L-12}:{x:o.L+12,w:o.R-o.L-12});o.y-=2})});
  o.footer(hlfT('David’s APP · Für den Treuhänder',l)+(firmaName()?' · '+firmaName():'')+' · '+fmtDate(todayISO()));
  o.doc.setTitle(hlfT('Für den Treuhänder',l));o.doc.setAuthor(firmaName());
  return await o.doc.save()}
async function thExport(art,gj){return buFest(function(){return thExportR(art,gj)})}
async function thExportR(art,gj){gj=gj||BIL.gj;if(!isAdmin())return;var lb=buLab(gj),d=fnD();
  try{
    if(art==='banana'){await saveFile(fnJoin('Banana',lb,d)+'.txt',new Blob([thBytes(thBanana(gj))],{type:'text/plain'}),'text/plain');audit('Buchungen '+lb+' für Banana exportiert')}
    else if(art==='csv'){await saveFile(fnJoin('Buchungen',lb,d)+'.csv',new Blob([thBytes(thCsv(gj))],{type:'text/csv'}),'text/csv');audit('Buchungen '+lb+' als CSV exportiert')}
    else if(art==='merk'){await saveFile(fnJoin('Treuhaender',lb,d)+'.pdf',new Blob([await thMerkblattBytes(gj)],{type:'application/pdf'}),'application/pdf');audit('Merkblatt für den Treuhänder erstellt')}
    else if(art==='zip'){var z=new ZipW();
      await z.add(fnJoin('Banana',lb,d)+'.txt',thBytes(thBanana(gj)));await z.add(fnJoin('Buchungen',lb,d)+'.csv',thBytes(thCsv(gj)));
      await z.add(fnJoin('JOU',lb,d)+'.xlsx',await bilJournalBytes(gj));await z.add(fnJoin('KTO',lb,d)+'.xlsx',await bilKontenBytes(gj));
      await z.add(fnJoin('BIL',lb,d)+'.pdf',await bilPdfBytes(gj));await z.add(fnJoin('Treuhaender',lb,d)+'.pdf',await thMerkblattBytes(gj));await buBelegeZip(z,gj);
      await saveFile(fnJoin('Treuhaender',lb,fnS())+'.zip',z.blob(),'application/zip');audit('Paket für den Treuhänder '+lb+' exportiert')}
    closeDialog();toast('Datei gespeichert')}
  catch(e){console.error(e);toast('Die Datei konnte nicht gespeichert werden.')}}
function thDialog(){if(!isAdmin())return;var gj=BIL.gj,n=thEintraege(gj).length;
  openDialog('<h2>Für den Treuhänder</h2><p class="hint" style="margin:0 0 6px">Alle Buchungen eines Geschäftsjahres als Datei für die Buchhaltung des Treuhänders. Das Merkblatt erklärt das Einlesen.</p><p class="hint" style="margin:0 0 12px"><b>Geschäftsjahr</b> <span class="notr">'+esc(bilGjLabel(gj))+'</span> · <b>Buchungen</b> <span class="notr">'+n+'</span></p>'+
    '<div class="actions" style="flex-direction:column;align-items:stretch;gap:8px">'+
    '<button class="btn primary" data-act="th-zip">'+I.table+'Paket mit allem (ZIP)</button>'+
    '<button class="btn" data-act="th-banana">'+I.table+'Nur für Banana (TXT)</button>'+
    '<button class="btn" data-act="th-csv">'+I.table+'Nur als CSV (Abacus, bexio und andere)</button>'+
    '<button class="btn" data-act="th-merk">'+I.pdf+'Nur das Merkblatt (PDF)</button></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>')}
var bilJournalHTMLV225=bilJournalHTML;
bilJournalHTML=function(gj){var h=bilJournalHTMLV225.apply(this,arguments),k='Journal als Excel</button>',i=h.indexOf(k);
  if(i<0||!isAdmin())return h;i+=k.length;return h.slice(0,i)+'<button type="button" class="btn" data-act="th-dlg">'+I.table+'Für den Treuhänder</button>'+h.slice(i)};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="th-"]');if(!b||b.disabled||!Auth.unlocked)return;
  var act=b.dataset.act,M={'th-banana':'banana','th-csv':'csv','th-merk':'merk','th-zip':'zip'};if(act!=='th-dlg'&&!M[act])return;ev.preventDefault();ev.stopPropagation();
  if(act==='th-dlg'){thDialog();return}thExport(M[act])},false);

