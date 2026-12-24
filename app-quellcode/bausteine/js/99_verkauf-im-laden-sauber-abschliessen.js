/* ⟪Baustein verkauf2281⟫ */
/* ===== 2.28.1: Verkauf im Laden sauber abschliessen =====
   Bisher hiess der Beleg eines Verkaufs «Reparatur», ein im Laden bezahlter Kauf bekam trotzdem einen Einzahlungsschein mit
   Zahlungsfrist, galt danach als offene (später überfällige) Rechnung und als «Zu bestellen», und Änderungen nach dem ersten
   Druck kamen nicht mehr auf den Beleg. Jetzt nennt der Beleg die Artikel, bezahlt heisst überall bezahlt (Listen, MWST),
   und der Verkauf lässt sich auf der gleichen Seite abschliessen. Dasselbe gilt für jede Rechnung, die schon ganz bezahlt ist. */

/* Bezeichnung aus den Artikeln; keine Frage nach dem Gerät */
function vkWas(a,lg){var u=[],en=(lg||aLang(a))==='en';gbRows(a).forEach(function(r){var n=String(r.vkName||r.text||'').trim();if(n&&u.indexOf(n)<0)u.push(n)});
  if(!u.length)return '';if(u.length===1)return u[0];
  var s=u.length>3?u.slice(0,3).join(', ')+' …':u.slice(0,-1).join(', ')+(en?' and ':t_(' und '))+u[u.length-1];return s.length>90?u[0]+' …':s}
var reWasV2280=reWas;reWas=function(a,lg){if(a&&a.art==='verkauf'&&!reGeraet(a)){var w=vkWas(a,lg);if(w)return w}return reWasV2280.apply(this,arguments)};
var geraetCheckV2280=geraetCheck;geraetCheck=function(a,fn){if(a&&a.art==='verkauf'){fn();return}return geraetCheckV2280.apply(this,arguments)};
var offenePunkteV2280=offenePunkte;offenePunkte=function(a){var L=offenePunkteV2280.apply(this,arguments);return a&&a.art==='verkauf'?L.filter(function(x){return !/^(Gerätebezeichnung fehlt|Bestellpauschale)/.test(String(x))}):L};

/* Ganz bezahlt? 2 = ja, 1 = nichts mehr zu zahlen, weil Teilrechnungen alles abdecken, 0 = es bleibt etwas offen */
function reVoll(a,re,t){try{var T=(t&&t.total)||0,anz=+re.anzahlung||0;if(!(T>0.004)||+re._mahnZuschlag>0)return 0;if(r2(T-anz)<=0.004)return 2;
  return r2(T-anz-(re._abzugTotal!=null?re._abzugTotal-anz:teilSumme(a)))<=0.004?1:0}catch(e){return 0}}
/* «Vollständig bezahlt, vielen Dank.» aus dem übersetzten Satz «Vollständig bezahlt, vielen Dank. Offen» */
function reVollSatz(en){if(en)return 'Paid in full, thank you.';var s=t_('Vollständig bezahlt, vielen Dank. Offen'),m=/^([\s\S]*[.。।])\s*[^.。।]*$/.exec(s);return m?m[1]:s.replace(/\s+\S+$/,'')}

/* Zeile mit der Zahlungsfrist: am Datum oder am Satzanfang erkannt */
function istFrist(z,bis,en){if(z.indexOf(bis)>=0)return true;var v=String(en?'Thank you for your payment by ':t_('Für Ihre Zahlung bis zum ')).trim();return v.length>1&&z.indexOf(v)===0}
/* Brief: Verkauf wie eine Bestellung; ist alles bezahlt, ohne Zahlteil und ohne Zahlungsfrist */
var VK_BRIEF=0,auftragArtV2280=auftragArt;auftragArt=function(a){return VK_BRIEF&&a&&a.art==='verkauf'?'bestellung':auftragArtV2280.apply(this,arguments)};
var briefVorschlagV2280=briefVorschlag;
briefVorschlag=function(a,re,t,st){var voll=reVoll(a,re||{},t),s0=st;if(!voll&&!(a&&a.art==='verkauf'))return briefVorschlagV2280.apply(this,arguments);
  if(voll){s0={};for(var k in st)s0[k]=st[k];s0.iban=''}
  VK_BRIEF++;try{var txt=briefVorschlagV2280.call(this,a,re,t,s0)}finally{VK_BRIEF--}
  if(!voll)return txt;
  var L=String(txt).split('\n\n');for(var i=L.length-1;i>2;i--)if(istFrist(L[i],fmtDate(faelligISO(re,st)),aLang(a)==='en')){L.splice(i,1);break}
  if(voll===2&&L.length>2)L[2]+=' '+reVollSatz(aLang(a)==='en');return L.join('\n\n')};
/* E-Mail zur Rechnung */
var rechnungMailTextV2280=rechnungMailText;
rechnungMailText=function(a,stf){VK_BRIEF++;try{var txt=rechnungMailTextV2280.apply(this,arguments)}finally{VK_BRIEF--}
  try{var re=ensureRechnung(a),voll=stf?0:reVoll(a,re,totals(re));if(!voll)return txt;var en=aLang(a)==='en',bis=fmtDate(faelligISO(re,settings()));
    (en?['; the payment part with QR code is included in the PDF','; the payment parts with QR code are included in the PDF']:[t_(', den Zahlteil mit QR-Code finden Sie im PDF'),t_(', die Zahlteile mit QR-Code finden Sie im PDF')]).forEach(function(x){if(x)txt=txt.split(x).join('')});
    var L=txt.split('\n');for(var i=L.length-1;i>1;i--)if(istFrist(L[i],bis,en)){if(voll===2)L[i]=reVollSatz(en);else L.splice(i,L[i+1]===''?2:1);break}
    return L.join('\n')}catch(e){console.warn(e);return txt}};
/* Dokument: ganz bezahlt heisst kein Zahlteil; anonymer Kauf ist eine einzige Seite. Frühere Dokumente bleiben, wie sie sind. */
var makeDocV2280=makeDoc;
makeDoc=function(a,typ){if(typ==='rechnung'&&a&&a.art==='verkauf')try{vkSyncRe(a)}catch(e){console.warn(e)}
  var d=makeDocV2280.apply(this,arguments);
  try{var s=d&&d.snap;if(typ==='rechnung'&&s&&!d.stufe){var v=reVoll(a,s.rechnung||{},s.totals);if(v){s.voll=v;s.qr=null;if(v===2&&a.art==='verkauf'&&s.kunde&&s.kunde.anon)s.keinBrief=true}}}catch(e){console.warn(e)}
  return d};
/* Stempel «Gezahlt» mit Datum, links neben den Summen */
function reStempel(w,datum,y){if(!w.FS)return y;var sw=112,sh=36,x=w.L,b=y-sh+9,wort=w.EN?'PAID':t_('GEZAHLT'),fs=11.5,tc=2.6,ww=w.FS.b.widthOfTextAtSize(w.clean(wort),fs)+tc*(wort.length-1);
  while(ww>sw-14&&fs>6){fs-=0.5;tc*=0.85;ww=w.FS.b.widthOfTextAtSize(w.clean(wort),fs)+tc*(wort.length-1)}
  w.page.drawRectangle({x:x,y:b,width:sw,height:sh,borderColor:w.steM,borderWidth:0.6});w.page.drawRectangle({x:x+2.5,y:b+2.5,width:sw-5,height:sh-5,borderColor:w.steM,borderWidth:0.3});
  smSpaced(w.page,w.clean(wort),x+(sw-ww)/2,b+sh-15.5,fs,w.FS.b,w.steD,tc);var dt=w.clean(datum),dw=w.F.i.widthOfTextAtSize(dt,8.2);w.page.drawText(dt,{x:x+(sw-dw)/2,y:b+7.5,size:8.2,font:w.F.i,color:w.steD});return b}

/* Ware geht gleich mit: nichts zu bestellen. Mit Heimlieferung oder Servicegang wie bisher. */
function vkLadenStand(a){var b=a&&a.art==='verkauf'&&a.status!=='abgeschlossen'&&a.bestellung;if(!b)return false;var weg=!!(a.verkauf&&a.verkauf.heim)||einsaetzeOf(a).length>0;
  if(!weg&&!b.laden&&bestellStatus(b)==='ausstehend'){gbRows(a).forEach(function(r){if(r.st==='offen')delete r.st});b.laden=1;b.status='geliefert';b.bestellt=b.geliefert=true;return true}
  if(weg&&b.laden){delete b.laden;b.status='ausstehend';b.bestellt=b.geliefert=false;return true}
  return false}
var rowStV2280=rowSt;rowSt=function(a,r){return a&&a.bestellung&&a.bestellung.laden&&r&&!r.st&&!rowLinked(a,r)?'uebergeben':rowStV2280.apply(this,arguments)};

/* Rechnung folgt dem Verkauf, solange sie ein Entwurf ist: entfernte und neue Artikel, Preise */
function vkPosSync(a){var re=a.rechnung;if(!re||!re.positionen||(re.status&&re.status!=='entwurf'))return false;var vor=JSON.stringify(re.positionen),src=quellZeilen(a),K={},nb=0,np=0;
  src.forEach(function(z){K[z.key]=1;if(/^b:\d/.test(z.key))nb++});re.positionen.forEach(function(p){if(/^b:\d/.test(p.key||''))np++});
  if(nb!==np)re.positionen.forEach(function(p){if(/^b:\d/.test(p.key||''))delete p.edited});
  re.positionen=re.positionen.filter(function(p){return !p.key||K[p.key]});syncPositionen(a,false);return JSON.stringify(re.positionen)!==vor}
/* Im Laden ganz bezahlt: Rechnung gilt als bezahlt; kommt ein Artikel dazu oder fällt eine Zahlung weg, ist sie wieder offen */
function vkBezSync(a){var z=vkV(a).zahlungen,voll=z.length>0&&vkTotal(a)>0.004&&vkOffen(a)<=0.004,re=a.rechnung;
  if(voll&&!(re&&re.bezahltAt)){var neu=!re,d=z.reduce(function(m,x){return String(x.datum||'')>m?String(x.datum):m},'')||todayISO();re=ensureRechnung(a);if(neu)re.datum=d;
    re.bezahltAm=d;re.bezahltAt=new Date(d+'T12:00:00').getTime();re.vkBez=true;return true}
  if(!voll&&re&&re.vkBez){delete re.bezahltAt;delete re.bezahltAm;delete re.vkBez;return true}
  return false}
var vkSyncReV2280=vkSyncRe;
vkSyncRe=function(a){if(!a||a.art!=='verkauf')return vkSyncReV2280.apply(this,arguments);var ch=false;try{ch=vkLadenStand(a)}catch(e){console.warn(e)}
  var r=vkSyncReV2280.apply(this,arguments);try{if(vkPosSync(a))ch=true;if(vkBezSync(a))ch=true;if(ch)touch(a)}catch(e){console.warn(e)}return r};
/* Einmal je Start: frühere Verkäufe ebenso */
var VK_NACH=0,dashDataV2280=dashData;
dashData=function(){if(!VK_NACH&&Auth.unlocked){VK_NACH=1;recs('auftrag').forEach(function(a){if(a.art!=='verkauf'||a.archiviert||!a.verkauf)return;try{var c=vkLadenStand(a),b=vkBezSync(a);if(c||b)touch(a,{meta:true})}catch(e){console.warn(e)}})}
  return dashDataV2280.apply(this,arguments)};

/* Seite «Verkauf»: gleich hier abschliessen */
function vkFertig(a){return !!a&&a.art==='verkauf'&&a.status!=='abgeschlossen'&&gbRows(a).some(rowVoll)&&!!(a.rechnung&&a.rechnung.vkBez)&&!vkV(a).heim&&!einsaetzeOf(a).some(function(e){return e.status!=='erledigt'})}
var vkHTMLV2280=vkHTML;
vkHTML=function(a){var h=vkHTMLV2280.apply(this,arguments);if(a.rechnung&&a.rechnung.vkBez)h=h.replace('class="btn primary" data-act="vk-pay"','class="btn" data-act="vk-pay"');if(!vkFertig(a))return h;var i=h.indexOf('data-act="doc-make" data-typ="rechnung"'),j=i<0?-1:h.indexOf('</button>',i);
  return j<0?h:h.slice(0,j+9)+'<button type="button" class="btn" data-act="a-close">'+I.check+'Auftrag abschliessen</button>'+h.slice(j+9)};
var closeAuftragDialogV2280=closeAuftragDialog;
closeAuftragDialog=function(a){if(vkFertig(a)&&closeAuftrag(a)!==false){stay();toast('Auftrag abgeschlossen');return}return closeAuftragDialogV2280.apply(this,arguments)};
/* Übersicht: nächster Schritt eines Verkaufs */
var naechsteSchritteV2280=naechsteSchritte;
naechsteSchritte=function(a){var h=naechsteSchritteV2280.apply(this,arguments);if(!a||a.art!=='verkauf'||a.status==='abgeschlossen')return h;
  var da=gbRows(a).some(rowVoll),off=vkOffen(a),b,t;
  function zu(ic,l){return '<button class="btn primary" data-act="asec" data-v="vk">'+ic+l+'</button>'}
  if(!da){t='Noch keine Geräte.';b=zu(I.box,'Geräte erfassen')}
  else if(off>0.004||!vkBezahlt(a)){t='<span>Noch offen</span>: <b class="notr">'+esc(CUR())+' '+chf(off)+'</b>';b=zu(I.check,'Zahlung im Shop erfassen')}
  else{t='<span>Bezahlt</span>: <b class="notr">'+esc(CUR())+' '+chf(vkBezahlt(a))+'</b>';b=vkFertig(a)?'<button class="btn primary" data-act="a-close">'+I.check+'Auftrag abschliessen</button>':''}
  return '<div class="step2 gold"><p>'+t+'</p>'+(b?'<div class="actions">'+b+'</div>':'')+'</div>'+(h.indexOf('Im Moment ist nichts offen.')>=0?'':h)};

/* Satzende in Schriften mit eigenem Schlusszeichen: Bausteine enden mit «.», richtig ist «。» (Japanisch, Chinesisch), «।» (Hindi), in Thai keines */
function punktFix(s){if(typeof s!=='string'||s.indexOf('.')<0)return s;
  return s.replace(/([\u3040-\u30ff\u3400-\u9fff\uff09\u300d])\.(\s?)(?=\s|$|[\u3040-\u30ff\u3400-\u9fff])/g,'$1。').replace(/(है|हैं|[\u0900-\u097f]{4,})\.(?=\s|$)/g,'$1।').replace(/([\u0e00-\u0e7f]{4,})\.(?=\s|$)/g,'$1')}
var pdfCleanerV2280=pdfCleaner;pdfCleaner=function(){var c=pdfCleanerV2280.apply(this,arguments);return function(s){arguments[0]=punktFix(s);return c.apply(this,arguments)}};
['rechnungMailText','kvMailText','vzMailText','kvFollowMailText'].forEach(function(n){var f=window[n];if(typeof f==='function')window[n]=function(){return punktFix(f.apply(this,arguments))}});

/* Dokumente: eine bezahlte Rechnung heisst «Bezahlt am …» statt «Noch nicht verschickt» */
var rechnungVersandZeileV2280=rechnungVersandZeile;
rechnungVersandZeile=function(a,d){var re=a&&a.rechnung;return re&&reBezahlt(re)&&!d.stufe&&docAktiv(d)&&!reVersandt(re)?'<span class="vers">'+esc(reStatusText(re))+'</span>':rechnungVersandZeileV2280.apply(this,arguments)};

