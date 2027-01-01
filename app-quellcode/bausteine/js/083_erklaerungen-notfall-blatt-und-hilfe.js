/* ⟪Baustein hilfe225⟫ */
/* ===== 2.25: Erklärungen – Notfall-Blatt und Hilfe für den Webspace =====
   Notfall-Blatt «Was tun, wenn …»: die wichtigsten Fälle auf einer Seite (in der App und als PDF zum Ausdrucken,
   in der Sprache des Geräts). Erreichbar über «Mehr». Nur, was die App wirklich kann, mit den Wegen in der App.
   Webspace Schritt für Schritt: allgemeine Schritte, dann Infomaniak (Web FTP), IONOS (Webspace Explorer),
   Hostpoint (FTP) und andere; dazu die häufigsten Fehlermeldungen. Erreichbar in Admin › Abgleich & Geräte. */
(function(){var st=document.createElement('style');st.textContent=
  '.nfb h3{margin:18px 0 6px;font-size:16px}.nfb h3:first-of-type{margin-top:6px}.nfb ul{margin:0;padding-left:20px}.nfb li{margin:0 0 6px;line-height:1.45}'+
  '.nfb .nfbnotiz{margin:16px 0 0;padding:10px 12px;border:1px dashed var(--line-strong);border-radius:10px;color:var(--ink-2);font-size:14px}'+
  '.host ol{margin:0 0 6px;padding-left:22px}.host li{margin:0 0 6px;line-height:1.45}.host .seg{margin:6px 0 10px}.host h3{margin:16px 0 6px;font-size:16px}'+
  '.host dl{margin:0}.host dt{font-weight:600;margin:8px 0 2px}.host dd{margin:0 0 4px;color:var(--ink-2)}';
  document.head.appendChild(st)})();

var NFB_TEILE=[
 ['Ein Gerät ist weg oder kaputt',[
  'Die Daten auf dem Gerät sind verschlüsselt. Ohne Passwort kommt niemand an sie heran.',
  'Alles ist auch auf den anderen Geräten des Teams und im Backup.',
  'Neues Gerät: App installieren, dann auf der Startseite «Aus Backup wiederherstellen» oder den QR-Code vom Admin-Gerät verwenden (Admin › Abgleich & Geräte › «QR-Code zeigen»).']],
 ['Passwort vergessen',[
  'Auf der Anmeldeseite «Passwort vergessen?» wählen und den eigenen Wiederherstellungscode (20 Zeichen) eingeben. Das gilt auch für den Admin.',
  'Mitarbeitende ohne Code: Der Admin setzt das Passwort zurück.',
  'Admin ohne Code: Anmeldeseite › «Passwort vergessen?» › «Notfall mit Generalschlüssel». Dafür braucht es den Generalschlüssel und den Wiederherstellungsschlüssel.',
  'Damit das geht, einmal vorher hinterlegen: Einstellungen › Mein Profil › «Generalschlüssel hinterlegen».']],
 ['Alle Geräte sind weg',[
  'Mit der Datei Backup_….json und deinem Wiederherstellungscode (20 Zeichen) kommt alles zurück: Startseite › «Aus Backup wiederherstellen».',
  'Teams mit eigenen Codes (Admin › Codes) brauchen statt des Codes den Wiederherstellungsschlüssel (16 Ziffern).',
  'Darum jede Woche ein Backup machen (die App erinnert daran) und eine Kopie an einem anderen Ort aufbewahren. Code und Schlüssel getrennt vom Backup aufbewahren.']],
 ['Der Server fällt aus',[
  'Die App arbeitet weiter, alles liegt auf den Geräten. Abgleichen geht auch per Datei.',
  'Neuer Webspace: sync.php herunterladen und dort hochladen (Admin › Abgleich & Geräte).']],
 ['Jemand verlässt die Firma',[
  'Admin › Mitarbeiter › Benutzer: die Person öffnen und «Konto gesperrt» ankreuzen. Nicht löschen: So bleibt nachvollziehbar, wer was gemacht hat.']],
 ['Neue Version',[
  'Neue Versionen kommen mit dem Abgleich oder von der offiziellen Seite github.com/Seededshee/servicemappe. Die App installiert nur Versionen mit gültiger Unterschrift.',
  'Nie eine App-Datei aus einer anderen Quelle wählen: Eine fremde Version sperrt das Gerät.']],
 ['David’s APP wird nicht mehr weiterentwickelt',[
  'Die App läuft weiter: kein Abo, keine fremde Cloud, nichts läuft ab.',
  'Alles lässt sich exportieren: Admin › Daten & Archiv › «Totalexport (ZIP)», mit Excel-Tabellen und allen PDFs.',
  'Der Quellcode ist frei (gemeinfrei, Unlicense). Alle dürfen ihn weiterführen.']]];
var NFB_INTRO='Die wichtigsten Fälle auf einer Seite. Am besten ausdrucken und zu den Unterlagen legen.';
var NFB_NOTIZ='Wo liegen Backup und Schlüssel? Hier nur den Ort notieren, nie die Schlüssel selbst.';

/* Übersetzen für das PDF (die Oberfläche übersetzt die Ansicht selbst) */
function hlfLg(){var l='de';try{l=uiLang()||'de'}catch(e){}return l}
function hlfT(s,l){l=l||hlfLg();if(l==='de')return s;try{var r=uiText0(s,l);if(r!=null&&r!=='')return r}catch(e){}return s}

function nfbHTML(){return '<div class="nfb"><p class="hint" style="margin:0 0 6px">'+esc(NFB_INTRO)+'</p>'+
  NFB_TEILE.map(function(t){return '<h3>'+esc(t[0])+'</h3><ul>'+t[1].map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'}).join('')+
  '<p class="nfbnotiz">'+esc(NFB_NOTIZ)+'</p></div>'}
function nfbDialog(){openDialog('<h2>Notfall: Was tun, wenn …</h2>'+nfbHTML()+
  '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button><button class="btn primary" data-act="nfb-pdf">'+I.pdf+'Als PDF speichern</button></div>',{wide:true})}
async function nfbPdf(){var l=hlfLg(),EN=l==='en';try{setDocLg(l)}catch(e){}
  try{for(var G=9.5,o,ink;;G-=.4){o=await reportDoc(l);ink=o.ink;   /* alles auf eine Seite: passt es nicht, etwas kleiner */
    o.head(hlfT('NOTFALL',l),hlfT('Was tun, wenn …',l));
    o.para(hlfT(NFB_INTRO,l),G,{color:o.grey});o.y-=3;o.unten=Math.max(58,o.unten||0);
    /* Arabisch und Persisch: Titel und Aufzählungspunkte rechts */
    var rtl=/^(ar|fa)$/.test(l),C=smPal();
    function bar(t){if(!rtl){o.bar(t);return}o.need(30+4*13.5);o.y-=6;smSpaced(o.page,o.clean(String(t)),o.R,o.y,7.4,o.helvB,C.steD,0,true);
      o.page.drawLine({start:{x:o.L,y:o.y-5},end:{x:o.R,y:o.y-5},thickness:0.4,color:C.steM});o.y-=21}
    NFB_TEILE.forEach(function(t){o.need(48);bar(hlfT(t[0],l));
      t[1].forEach(function(x){o.need(16);o.page.drawText('•',{x:rtl?o.R-o.helvB.widthOfTextAtSize('•',G):o.L,y:o.y,size:G,font:o.helvB,color:ink});
        o.para(hlfT(x,l),G,rtl?{x:o.L,w:o.R-o.L-12}:{x:o.L+12,w:o.R-o.L-12});o.y-=2})});
    /* 2.33: die Notiz des Admins und die Orte des automatischen Backups; ist nichts notiert, leere Linien zum Ausfüllen von Hand */
    var Z=[];try{Z=nfbZeilen(l)}catch(e){}var W=o.R-o.L-16,leer=nfbOrt()?0:3,hoch=34+leer*20;Z.forEach(function(z){hoch+=pdfWrap(o.helv,o.clean(z),10,W).length*13.8+3});
    o.need(hoch);o.y-=10;var top=o.y;o.para(hlfT(NFB_NOTIZ,l),9,{x:o.L+8,w:W,color:o.grey});if(Z.length)o.y-=5;Z.forEach(function(z){o.para(z,10,{x:o.L+8,w:W});o.y-=3});
    for(var i=0;i<leer;i++){o.y-=20;o.page.drawLine({start:{x:o.L+8,y:o.y},end:{x:o.R-8,y:o.y},thickness:0.5,color:o.grey})}
    o.y-=10;o.page.drawRectangle({x:o.L,y:o.y,width:o.R-o.L,height:top-o.y+14,borderColor:o.grey,borderWidth:0.6});if(o.pages.length<2||G<8.4)break}
    o.footer(hlfT('David’s APP · Notfall-Blatt',l)+' · '+fmtDate(todayISO()));
    o.doc.setTitle(hlfT('Notfall: Was tun, wenn …',l));o.doc.setAuthor(firmaName());
    var by=await o.doc.save(),fn=(anlSafe(hlfT('Notfall',l))||'Notfall')+'_'+fnD()+'.pdf';
    if(await saveFile(fn,new Blob([by],{type:'application/pdf'})))toast('PDF gespeichert: '+fn)}
  catch(e){console.error(e);toast('Das PDF liess sich nicht erstellen.')}}

/* Webspace Schritt für Schritt */
var HOST_SCHRITTE=[
 'Du brauchst einen Webspace mit PHP (am besten PHP 8) und HTTPS. Das ist bei fast allen Paketen dabei.',
 'In der App: Admin › Abgleich & Geräte › Abgleich über Server. Adresse eintragen, z. B. https://www.deine-firma.ch/app/sync.php, dann «sync.php» herunterladen.',
 'Beim Hoster einen Ordner «app» anlegen und die Datei sync.php hineinladen (siehe unten).',
 'Innert 3 Tagen in der App «Verbindung testen». Danach die anderen Geräte einmal abgleichen.'];
var HOSTER=[
 ['infomaniak','Infomaniak',['Im Infomaniak Manager das Hosting öffnen.','«Web FTP» öffnen: Damit lädst du Dateien direkt hoch, ein FTP-Programm braucht es nicht.','Ordner «app» anlegen und sync.php hineinziehen.']],
 ['ionos','IONOS',['Im IONOS Konto: Menü › Hosting.','In der Kachel «Webspace» auf «Webspace nutzen» tippen. Der Webspace Explorer öffnet sich.','Ordner «app» anlegen und sync.php hochladen.']],
 ['hostpoint','Hostpoint',['Im Control Panel (admin.hostpoint.ch) das Webhosting öffnen, unter FTP den FTP-Zugang einschalten und ein FTP-Konto anlegen.','Mit einem FTP-Programm verbinden, z. B. Cyberduck oder WinSCP.','Im Ordner der Website (steht unter «Websites», z. B. www/deine-firma.ch) den Ordner «app» anlegen und sync.php hochladen.']],
 ['andere','Anderer Hoster',['Im Kundenbereich den Dateimanager suchen (oft auch «Web-FTP» oder «Webspace Explorer» genannt).','Gibt es keinen: mit einem FTP-Programm hochladen, z. B. Cyberduck oder WinSCP.']]];
var HOST_HILFE=[
 ['Der Server ist nicht erreichbar.','Die Adresse prüfen. Sie muss mit https:// beginnen und auf sync.php enden.'],
 ['Auf dem Server fehlt das Schreibrecht.','Im Dateimanager dem Ordner «app» Schreibrechte geben.'],
 ['Die Einrichtung ist nur 3 Tage nach dem Hochladen der sync.php offen: sync.php nochmals hochladen.','sync.php in der App nochmals herunterladen und hochladen.']];
var HOST_W='infomaniak';
function hostInnenHTML(){var h=HOSTER.filter(function(x){return x[0]===HOST_W})[0]||HOSTER[0];
  return '<ol>'+HOST_SCHRITTE.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ol>'+
    '<h3>Hochladen bei …</h3><div class="seg" role="group">'+HOSTER.map(function(x){return '<button type="button" data-act="host-w" data-v="'+x[0]+'" aria-pressed="'+(x[0]===HOST_W)+'">'+(x[0]==='andere'?esc(x[1]):'<span class="notr">'+esc(x[1])+'</span>')+'</button>'}).join('')+'</div>'+
    '<ol>'+h[2].map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ol>'+
    '<h3>Wenn es nicht klappt</h3><dl>'+HOST_HILFE.map(function(x){return '<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'}).join('')+'</dl>'}
function hostDialog(){openDialog('<h2>Webspace Schritt für Schritt</h2><p class="hint" style="margin:0 0 10px">So kommt sync.php auf den eigenen Webspace. Der Server sieht nur verschlüsselte Daten.</p><div class="host" id="hostIn">'+hostInnenHTML()+'</div>'+
  '<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true})}

/* Einstiege: «Mehr» und die Karte «Abgleich über Server» */
var mehrHTMLV225h=mehrHTML;
mehrHTML=function(){var h=mehrHTMLV225h.apply(this,arguments);
  var row='<button class="mrow" data-act="nfb-open">'+(I.shield||I.key)+'<span><b>Notfall: Was tun, wenn …</b><small>'+(srvBereit()?'Gerät weg, Passwort vergessen, Server aus. Auch als PDF.':'Gerät weg, Passwort vergessen. Auch als PDF.')+'</small></span>'+I.chevR+'</button>';
  var k='data-act="anl-dlg"',i=h.indexOf(k);if(i>=0){var j=h.indexOf('</button>',i)+9;return h.slice(0,j)+row+h.slice(j)}
  return h.replace('<div class="mlist">','<div class="mlist">'+row)};
var srvKarteHTMLV225=srvKarteHTML;
srvKarteHTML=function(){var h=srvKarteHTMLV225.apply(this,arguments);if(!isAdmin())return h;
  var b='<p class="hint" style="margin:10px 0 0"><button type="button" class="linkbtn inline" data-act="host-open">Webspace Schritt für Schritt (Infomaniak, IONOS, Hostpoint …)</button></p>';
  var j=h.indexOf('<div class="card"',5),i=h.lastIndexOf('</div>',j<0?undefined:j);return i>0?h.slice(0,i)+b+h.slice(i):h+b};

document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="nfb-"],[data-act^="host-"]');if(!b||b.disabled||!Auth.unlocked)return;
  ev.preventDefault();ev.stopPropagation();var act=b.dataset.act;
  if(act==='nfb-open'){nfbDialog();return}
  if(act==='nfb-pdf'){nfbPdf();return}
  if(act==='host-open'){hostDialog();return}
  if(act==='host-w'){HOST_W=b.dataset.v;var x=document.getElementById('hostIn');if(x){x.innerHTML=hostInnenHTML();try{if(typeof uiApply==='function')uiApply(x)}catch(e){}}return}
},true);

