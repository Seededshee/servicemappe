/* ⟪Baustein schnitt243⟫ */
/* ===== 2.43: Shop & Schnittstellen =====
   Shop, Webseite, Bank, Kasse und Kalender konnte die App schon, es steckte aber mitten auf der Seite «Umsteigen & Schnittstellen». Jetzt hat es eine
   eigene Kachel im Admin: zuoberst, was aus dem Shop gekommen ist, darunter je Verbindung eine Zeile mit ihrem Stand. Die Fenster dazu sind dieselben.
   «Umsteigen» (einmal Daten aus einem anderen Programm holen) bleibt bei Daten & Archiv. */
BEDARF.push(['shop','Shop und Webseite','Bestellungen und Anfragen aus dem Internet.']);BEDARF_GR[1][1].push('shop');
var bedarfDatenV243s=bedarfDaten;bedarfDaten=function(k){return k==='shop'?recs('eingang').length:bedarfDatenV243s.apply(this,arguments)};
/* Solange etwas verbunden ist, bleibt der Bereich da: Sonst kämen Bestellungen, die niemand sieht */
function shopDa(){return braucht('shop')||egAktiv()}
function shopOpt(){return settings().shopOpt||{}}
var SH={neu:[]};

/* ---------- Was aus dem Shop gekommen ist ---------- */
function shStand(r){if(r.status==='neu')return 'neu';var a=r.auftragId?rec(r.auftragId):null;return a&&!a.deleted&&a.status!=='abgeschlossen'?'arbeit':'fertig'}
function shListe(v){return recs('eingang').filter(function(r){return r.art==='bestellung'&&(!v||shStand(r)===v)}).sort(function(a,b){return (b.am||b.createdAt||0)-(a.am||a.createdAt||0)})}
function shMonat(){var m=todayISO().slice(0,7),S={},n=0;shListe().forEach(function(r){var d=r.d||{};if(d.test||isoOf(r.am||r.createdAt).slice(0,7)!==m)return;n++;var c=d.waehrung||wCode();S[c]=(S[c]||0)+(+d.total||0)});return {n:n,t:Object.keys(S).map(function(c){return c+' '+chf(S[c])}).join(' · ')}}
function shZahl(n){return '<b class="shz'+(n?' an':'')+'">'+n+'</b>'}
/* Beispiel, solange noch nichts gekommen ist: nur zum Anschauen, nichts davon wird gespeichert */
function shBeispiel(){var o=probeOrt(),w=uiWort('Artikel');return {id:'bsp-shop',kind:'eingang',art:'bestellung',status:'neu',am:Date.now()-25*60000,d:{shop:'woo',nr:'#1042',quelle:'shop.example.com',am:new Date(Date.now()-25*60000).toISOString(),waehrung:wCode(),total:119,bezahlt:true,zahlart:'Karte',
  kunde:{vorname:'Anna',nachname:'Muster',strasse:'Musterweg 12',plz:o[0],ort:o[1],land:LAND(),email:'anna.muster@example.com'},pos:[{name:w+' A',sku:'A-100',menge:2,preis:45,total:90},{name:w+' B',sku:'B-200',menge:1,preis:29,total:29}]}}}
function shKarteHTML(){var M=shMonat(),da=egAktiv()&&Object.keys(egShops()).length||shListe().length,k='<div class="card nofalt" id="shKarte"><h2>Aus dem Shop</h2>';
  if(!da)return k+'<p class="hint" data-kurz="0" style="margin:0 0 12px">Noch kein Shop verbunden. So sieht es aus, wenn Bestellungen kommen:</p><div class="shbsp" aria-hidden="true"><i>Beispiel</i>'+zl([{ic:I.cart,t:'Neu',w:shZahl(2),roh:1},{ic:I.clip||I.box,t:'In Arbeit',w:shZahl(1),roh:1},{ic:I.check,t:'Erledigt',w:shZahl(11),roh:1},{ic:I.cal,t:'Dieser Monat',w:esc(wCode()+' '+chf(1840)),roh:1}])+'</div>'+
    zl([{act:'sh-bsp',ic:I.cart,t:'Eine Bestellung ansehen',s:'So steht sie danach in der App'}])+'</div>';
  return k+zl([{act:'sh-liste',d:{v:'neu'},ic:I.cart,t:'Neu',w:shZahl(shListe('neu').length),roh:1},{act:'sh-liste',d:{v:'arbeit'},ic:I.clip||I.box,t:'In Arbeit',w:shZahl(shListe('arbeit').length),roh:1},{act:'sh-liste',d:{v:'fertig'},ic:I.check,t:'Erledigt',w:shZahl(shListe('fertig').length),roh:1},
      {ic:I.cal,t:'Dieser Monat',s:'<span>Bestellungen</span>: <span class="notr">'+M.n+'</span>',w:esc(M.t||'–'),roh:1},egAktiv()&&srvBereit()&&{act:'eg-abholen',ic:I.sync,t:'Jetzt abholen',s:EG.last?'Zuletzt '+esc(fmtStamp(EG.last)):'Sonst bei jedem Abgleich'}])+(EG.fehler?'<p class="hint" data-kurz="0" style="margin:0;color:var(--warn)">'+esc(EG.fehler)+'</p>':'')+'</div>'}
var SH_T={neu:'Neu',arbeit:'In Arbeit',fertig:'Erledigt'};
function shListeDialog(v){var L=shListe(v),zeig=L.slice(0,100);openDialog('<h2><span>Aus dem Shop</span>: <span>'+SH_T[v]+'</span></h2>'+(L.length?zeig.map(egRowHTML).join(''):'<p class="emptyline">Keine Bestellungen.</p>')+(L.length>zeig.length?'<p class="hint">Es werden die neuesten '+zeig.length+' angezeigt.</p>':'')+'<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true})}
function shBspDialog(){var r=shBeispiel();openDialog('<h2>Bestellung aus dem Shop</h2><p class="hint" data-kurz="0" style="margin:0 0 4px"><b>Beispiel</b></p>'+egDetailHTML(r)+'<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true})}

/* ---------- Bestellungen gleich übernehmen (wählbar) ---------- */
var egSpeichernV243=egSpeichern;egSpeichern=function(e,d){var ok=egSpeichernV243.apply(this,arguments);if(ok&&d.art==='bestellung')SH.neu.push(egFesteId(e,d));return ok};
var egAbholenV243=egAbholen;egAbholen=async function(){var r=await egAbholenV243.apply(this,arguments);try{await shAuto()}catch(e){console.warn('Shop',e)}return r};
async function shAuto(){var L=SH.neu.splice(0),n=0;if(!L.length||!shopOpt().auto||!Auth.unlocked||!pMail())return;
  for(var i=0;i<L.length;i++){var r=rec(L[i]);if(!r||r.deleted||r.status!=='neu'||(r.d||{}).test)continue;try{if(await egAlsAuftrag(r,true))n++}catch(e){console.warn('Shop',e)}}
  if(n){toast(uiSatzText('Aus dem Shop übernommen: @',n));egNeuZeichnen()}}
/* Vom Lager abbuchen, was eine Artikel-Nr. und einen Bestand hat. Zwei Geräte zugleich: lgDoppelt gibt eines zurück */
function shLager(r){var d=r.d||{},L=(d.pos||[]).filter(function(p){return p.sku&&lagerZahl(p.sku)!=null});if(!L.length||r.lagerGebucht)return 0;
  L.forEach(function(p){var vor=lagerZahl(p.sku),nach=lagerBuchen(p.sku,-Math.round(p.menge),'Webshop '+(d.nr||''));if(vor!=null&&nach!=null&&vor>nach)lgMerk(r.id,'',p.sku,vor-nach)});r.lagerGebucht=Date.now();r.lagerGebuchtVon=Dev.id();touch(r,{now:true});return L.length}

/* Bild: der Weg vom Shop in die App. Auf dem Handy untereinander, sonst nebeneinander */
function shBildHTML(){function b(ic,t,s,k){return '<div class="shb'+(k?' k':'')+'"><span class="shi" aria-hidden="true">'+ic+'</span><span><b>'+t+'</b><small>'+s+'</small></span></div>'}var p='<i class="shp" aria-hidden="true"></i>';return '<div class="shbild">'+b(I.cart,'Shop und Webseite','Bestellung, Anfrage')+p+b(I.lock2||I.lock,'Eigener Webspace','nur verschlüsselt')+p+b(I.phone,'David’s APP','hier wird es lesbar',1)+'</div>'}

/* ---------- Die Seite: je Verbindung eine Zeile, rechts ihr Stand ---------- */
function shSchalter(k,t,s){return '<label class="zlz schz"><span class="zl-i" aria-hidden="true">'+(k==='lager'?I.box:I.clip||I.box)+'</span><span class="zl-t"><span>'+t+'</span><small>'+s+'</small></span><input type="checkbox" class="sw" data-shopt="'+k+'"'+(shopOpt()[k]?' checked':'')+'></label>'}
function shAn(on,ja,nein){return '<span class="shst'+(on?' an':'')+'">'+(on?ja:nein)+'</span>'}
function schnittHTML(){var srv=srvBereit(),e=egConf(),sh=egShops(),c=tmConf(),vb=EG.vb,alt=srv&&(vb===null&&EG.vbFehler&&/sync\.php/.test(EG.vbFehler)||(vb&&(vb.sync||0)<6&&c.aktiv)),an=!!(e.aktiv&&c.aktiv),frei=0,sd=shopDa();if(an)try{frei=tmSlots().length}catch(x){}
  if(srv&&sd&&!EG.vbLaedt&&Date.now()-EG.vbAm>60000)setTimeout(function(){egStatusLaden()},0);
  function shop(typ,name){var s=sh[typ],v=vb&&vb.shops&&vb.shops[typ];return {act:'eg-shop',d:{typ:typ},ic:I.cart,t:name,troh:1,s:s?'<span class="notr">'+esc(s.url||'')+'</span>'+(v&&v.ort?' · <span class="notr">'+esc(v.ort)+'</span>':''):'Bestellungen herein, Lagerbestand hinaus',w:shAn(!!s,'verbunden','nicht verbunden')}}
  function datei(v,t,s,w,ic){return {act:'um-x',d:{v:v},ic:ic||I.download,t:t,s:s,w:w,roh:1}}
  return '<div class="shseite" id="egVbCard">'+(sd?shKarteHTML()+
    '<div class="card nofalt" id="shShop"><h2>Onlineshop</h2>'+(alt?'<div class="note warn" style="margin:0 0 12px">Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.</div>':srv&&EG.vbFehler&&!vb?'<div class="note warn" style="margin:0 0 12px">'+esc(EG.vbFehler)+'</div>':'')+
      zl([shop('woo','WooCommerce'),shop('shopify','Shopify'),shSchalter('auto','Bestellungen gleich als Auftrag übernehmen','Aus: Sie warten zuerst unter «Neu».'),shSchalter('lager','Lager gleich abbuchen','Beim Übernehmen, nach Artikel-Nr.')].concat(
        ['woo','shopify'].filter(function(t){return sh[t]&&sh[t].api}).map(function(t){return {act:'eg-lager-dlg',d:{typ:t},ic:I.box,t:'Lagerbestand senden',w:t==='woo'?'WooCommerce':'Shopify',roh:1}}),
        [datei('woo','Artikel für WooCommerce','Kommen als Entwurf in den Shop','CSV'),datei('shopify','Artikel für Shopify','Kommen als Entwurf in den Shop','CSV')]))+'</div>'+
    '<div class="card nofalt" id="shWeb"><h2>Webseite</h2>'+zl([{act:'eg-form',ic:I.web,t:'Kontaktformular',s:'Anfragen kommen verschlüsselt in den Eingang',w:shAn(!!e.aktiv,'eingeschaltet','aus')},e.aktiv&&{act:'eg-code',ic:I.table,t:'Einbau-Code',s:'Für die eigene Webseite'},
      {act:'tm-dlg',ic:I.cal,t:'Online-Termine',s:an?'<span>Freie Termine</span>: <span class="notr">'+frei+'</span>'+(TM.fehler?' · <span style="color:var(--warn)">'+esc(TM.fehler)+'</span>':''):e.aktiv?'Besucher wählen einen freien Termin':'Zuerst das Kontaktformular einschalten',w:shAn(an,'eingeschaltet','aus'),dis:!e.aktiv}])+'</div>':'')+
    '<div class="card nofalt" id="shBank"><h2>Bank, Kasse und Treuhand</h2>'+zl([{act:'sh-zu',d:{v:'zahl'},ic:I.sync,t:'Zahlungen einlesen',s:'Bankdatei, Karten- und Kassenlisten'},{act:'sh-zu',d:{v:'ubl'},ic:I.invoice,t:'E-Rechnung',s:'Ausgeben und einlesen',w:'UBL',roh:1},
      datei('kasse','Artikel für die Kasse','Bezeichnung, Nummer, Preis, MWST','CSV'),braucht('bil')&&{act:'sh-zu',d:{v:'th'},ic:I.table,t:'Für den Treuhänder',s:'Buchungen für Banana, Abacus, bexio und andere'}])+'</div>'+
    '<div class="card nofalt" id="shKal"><h2>Kalender und Adressbuch</h2>'+zl([datei('ics','Termine als Kalenderdatei','Outlook, Apple, Google','ICS',I.cal),datei('vcf','Kunden als Adressbuch','Outlook, Apple, Thunderbird','vCard',I.users),datei('kcsv','Kunden als Tabelle','Excel','CSV',I.table)])+'</div>'+
    (sd?'<div class="card nofalt" id="shWeg"><h2>So kommt es in die App</h2>'+shBildHTML()+zl([{act:'sh-zu',d:{v:'srv'},ic:I.web,t:'Eigener Webspace',s:'Dort liegt nur Verschlüsseltes. Lesen kann es nur die App.',w:shAn(srv,'verbunden','nicht eingerichtet')}])+'</div>':'')+'</div>'}
egVerbindenHTML=function(){return isAdmin()?schnittHTML():''};
function shUnter(){var L=[],sh=egShops();if(sh.woo)L.push('WooCommerce');if(sh.shopify)L.push('Shopify');if(egConf().aktiv)L.push(uiWort('Webseite'));return L.length?uiWort('Verbunden')+': '+L.join(', '):shopDa()?'Onlineshop, Webseite, Bank, Kasse, Kalender':'Bank, Kasse, Kalender, Adressbuch'}
function shName(){return shopDa()?'Shop & Schnittstellen':'Schnittstellen'}
/* Ohne eigenen Webspace kann ein Shop nichts schicken: zuerst dorthin */
function shSrvFrage(){openDialog('<h2>Zuerst der eigene Webspace</h2><p>Shop und Webseite schicken ihre Daten an eine kleine Datei (sync.php) auf dem Webspace der Firma. Dort liegt nur Verschlüsseltes. Lesen kann es nur die App.</p>'+shBildHTML()+'<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="sh-zu" data-v="srv">Webspace einrichten</button></div>',{wide:true})}
/* Eine Seite öffnen und dort das richtige Kästchen */
function shZu(v){closeDialog();if(v==='th'){BIL.tab='buchungen';admSeite('fin','bilanz');return}var Z={zahl:['rw','rechnungswesen',/^Zahlungseingänge/],ubl:['rw','rechnungswesen',/^Schnittstellen/],srv:[null,'geraete',/^Abgleich über Server/]}[v];if(!Z)return;admSeite(Z[0],Z[1]);
  setTimeout(function(){var h=[].filter.call(document.querySelectorAll('.main .card>h2'),function(x){return Z[2].test(faltTitel(x))})[0];if(!h)return;faltUm(h.parentNode,true);setTimeout(function(){h.scrollIntoView({block:'start',behavior:'smooth'})},320)},60)}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('.shseite [data-act="eg-shop"],.shseite [data-act="eg-form"]');if(!b||srvBereit()||!Auth.unlocked)return;ev.preventDefault();ev.stopImmediatePropagation();shSrvFrage()},true);
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="sh-"]');if(!b||b.disabled||!Auth.unlocked)return;var a=b.dataset.act;if(['sh-liste','sh-bsp','sh-zu'].indexOf(a)<0)return;ev.preventDefault();ev.stopPropagation();
  if(a==='sh-liste')shListeDialog(SH_T[b.dataset.v]?b.dataset.v:'neu');else if(!isAdmin())return;else if(a==='sh-bsp')shBspDialog();else shZu(b.dataset.v)},true);
document.addEventListener('change',function(ev){var t=ev.target,k=t&&t.dataset&&t.dataset.shopt;if(!k||!isAdmin())return;egSetzen(function(s){s.shopOpt=Object.assign({},s.shopOpt);s.shopOpt[k]=!!t.checked});toast('Gespeichert')});
/* Ausschalten, solange noch etwas verbunden ist: geht nicht, sonst sähe niemand die Bestellungen */
window.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.bedarf!=='shop'||t.checked||!egAktiv())return;ev.stopImmediatePropagation();t.checked=true;toast('Shop oder Webseite ist noch verbunden. Zuerst dort trennen: Admin › Shop & Schnittstellen.')},true);

/* ---------- Ausgeschaltet: nirgends mehr ---------- */
var egListeHTMLV243=egListeHTML;egListeHTML=function(){return shopDa()?egListeHTMLV243.apply(this,arguments):''};
var egNeuZahlV243=egNeuZahl;egNeuZahl=function(){return shopDa()?egNeuZahlV243.apply(this,arguments):0};
/* Ohne den Bereich E-Mail gibt es dessen Ordner nicht: dann öffnet «Alle zeigen» die Liste */
var dashHTMLV243s=dashHTML;dashHTML=function(){var h=dashHTMLV243s.apply(this,arguments);return braucht('mail')?h:h.replace(/(<button type="button" class="linkbtn" data-act=")nav" data-t="mail"(>Alle )/,'$1sh-liste" data-v="neu"$2')};

/* ---------- Umsteigen: nur noch Daten aus einem anderen Programm ---------- */
umZahlBoxHTML=umZahlBoxHTMLV218;
umExportHTML=function(){return zl([{act:'adm-tile',d:{t:'schnitt'},ic:I.cart,t:'Daten hinausgeben',s:'Für Shop, Kasse, Kalender und Adressbuch',w:shName()}],'mehraus')};
SU_WORT['Shop & Schnittstellen']='Onlineshop, Webshop, E-Commerce, WooCommerce, Shopify, Webseite, Kontaktformular, Export, API';SU_WORT['Schnittstellen']='Export, Bankdatei, Kasse, Kalender, API';SU_WORT['Umsteigen']='Import, Excel, CSV, Outlook, bexio, Shopify';
(function(){var st=document.createElement('style');st.textContent=
  '.aus-shop [data-act="vg-kanal"][data-v="shop"]:not([aria-pressed="true"]),.aus-shop [data-kaq="shop"]:not([aria-pressed="true"]){display:none!important}'+
  '.shz{display:inline-block;min-width:26px;padding:3px 8px;border-radius:999px;background:var(--surface-2);color:var(--ink-2);font-size:14px;font-weight:600;text-align:center;box-sizing:border-box}.shz.an{background:var(--accent-soft);color:var(--accent)}'+
  '.shst{color:var(--ink-3)}.shst.an{color:var(--ok);font-weight:600}.shbsp{position:relative;border:1.5px dashed var(--line-strong);border-radius:16px;padding:12px;margin:0 0 12px;background:var(--surface-2)}.shbsp>i{display:block;font-style:normal;font-size:13px;font-weight:600;color:var(--ink-3);margin:0 0 8px 2px}.shbsp .zl{margin:0}'+
  '.shbild{display:flex;flex-direction:column;align-items:stretch;margin:4px 0 14px}.shb{display:flex;align-items:center;gap:12px;padding:10px 14px;border:1px solid var(--line-strong);border-radius:12px;background:var(--surface)}.shb.k{border:2px solid var(--accent)}.shb b{display:block;font-weight:600;font-size:15px}.shb small{display:block;font-size:13.5px;color:var(--ink-3)}.shi{flex:none;width:24px;height:24px;color:var(--accent)}.shi svg{width:24px;height:24px;display:block}'+
  '.shp{position:relative;flex:none;height:26px}.shp::before{content:"";position:absolute;inset-inline-start:25px;top:3px;height:15px;border-inline-start:2px solid var(--ink-3)}.shp::after{content:"";position:absolute;inset-inline-start:21px;top:11px;width:8px;height:8px;border:solid var(--ink-3);border-width:0 2px 2px 0;transform:rotate(45deg)}'+
  '@media(min-width:1100px){.shseite>.card{break-inside:avoid;display:inline-block;width:100%;vertical-align:top}}.shb span:last-child{min-width:0;overflow-wrap:anywhere}@media(min-width:760px){.shbild{flex-direction:row}.shb{flex:1 1 0;min-width:0;flex-direction:column;align-items:flex-start;gap:6px;padding:12px}.shp{width:44px;height:auto}.shp::before{inset-inline-start:8px;top:50%;width:26px;height:0;border-inline-start:0;border-top:2px solid var(--ink-3)}.shp::after{inset-inline-start:24px;top:calc(50% - 4px);transform:rotate(-45deg)}[dir=rtl] .shp::after{transform:rotate(135deg)}}';document.head.appendChild(st)})();

