/* ⟪Baustein suche231⟫ */
/* ===== 2.31: Suche für alles =====
   Das Suchfeld fand nur Kunden und Aufträge. Jetzt findet es auch Funktionen, Einstellungen und Stellen in der Anleitung: «Mahnung», «Backup»,
   «Stundenansatz», «Logo». Ein Tipp öffnet die richtige Seite und zeigt die Stelle.
   Das Verzeichnis entsteht von selbst aus den Überschriften und Knöpfen der App (Mehr, Einstellungen, Admin), in der Sprache der Oberfläche und auf
   Deutsch. Die Anleitung liegt als Text je Sprache bei (anlS_xx, aus derselben Quelle wie das PDF). */
var SU={ix:null,k:'',anl:{},T:null};
/* Andere Wörter für dieselbe Sache (werden mit übersetzt) */
var SU_WORT={'Rechnung schreiben':'Faktura, neue Rechnung, Quittung','Rechnungen':'offene Rechnungen, bezahlt, Zahlung, TWINT','Kalender':'Termin, Agenda, Woche','Dokumente':'PDF, drucken, Drucker, Ablage',
  'Notfall: Was tun, wenn …':'Handy verloren, gestohlen, kaputt, Passwort vergessen','Neue Version installieren':'Update, aktualisieren','Anleitung zur App':'Hilfe, Frage, so geht es',
  'PIN festlegen':'Fingerabdruck, Gesicht, schnell entsperren','Rechnung und Mahnung':'Zahlungsfrist, Verzug, Betreibung','Automatisch sperren nach':'abmelden, Sperre, Pause','Farben':'dunkel, hell, Nachtmodus, Design',
  'Firma':'Adresse, Absender, Briefkopf, Bankkonto, Kontonummer','Umsatz & Steuern':'Treuhänder, Steuererklärung, Jahresabschluss, MWST-Abrechnung','Preise':'Tarif, Stundenlohn, Anfahrt, Rabatt',
  'Backup, Export & Archiv':'Sicherung, Datensicherung, neues Handy, Gerät wechseln, Daten mitnehmen','Abgleich & Geräte':'zweites Gerät, Handy und Computer verbinden, synchronisieren, Server',
  'Grafische Elemente':'Logo, Farbe, Briefpapier, Unterschrift','Erste Übersicht':'Offerte, Angebot, Schätzung','Rechnungen & Zahlungen':'Kostenvoranschlag, Offerte, Angebot, Storno, Gutschrift','Produktebearbeitung':'Artikel, Lager, Bestand, Material','Sprache & Währung':'Euro, Franken, Englisch, Land, Übersetzung','Mitarbeiter anlegen':'Angestellte, Team, neuer Benutzer, Lernende'};
(function(){var st=document.createElement('style');st.textContent='.surow{display:flex;align-items:center;gap:14px;width:100%;text-align:start;background:none;border:0;border-bottom:1px solid var(--line);padding:12px 2px;cursor:pointer;color:var(--ink);min-height:56px}.surow:last-child{border-bottom:0}.surow svg{flex:0 0 22px;width:22px;height:22px;color:var(--accent)}.surow span{flex:1;min-width:0}.surow b{display:block;font-weight:600}[dir=rtl] .surow>svg:last-child{transform:scaleX(-1)}.surow small{display:block;color:var(--ink-2);font-size:14px;margin-top:2px}'+
  '@keyframes sublitz{0%,60%{box-shadow:0 0 0 3px var(--gold,#d9a441)}100%{box-shadow:0 0 0 3px transparent}}.sublitz{animation:sublitz 2.4s ease-out;border-radius:8px}';document.head.appendChild(st)})();
var SU_SEL='h2,h3,summary,span.lab,label.lab,label.chkrow>span,.zlz .zl-t>span:first-child,.menu button>div,.actions button.btn';
/* Überschriften und Knöpfe eines Blocks, mit ihrer Nummer auf der Seite */
function suKoepfe(h){var d=document.createElement('div');d.innerHTML=h||'';return [].map.call(d.querySelectorAll(SU_SEL),function(e,i){var t='';if(e.closest('[data-id],[data-uid],.orow,.kvrow,.notr'))return {t:'',i:i};[].forEach.call(e.childNodes,function(n){if(n.nodeType===3)t+=n.nodeValue;else if(n.nodeType===1&&/^(B|SPAN)$/.test(n.tagName)&&!n.className&&!t.trim())t+=n.textContent});return {t:t.replace(/\s+/g,' ').trim(),i:i}}).filter(function(x){return x.t.length>2&&x.t.length<70&&/\p{L}{3}/u.test(x.t)})}
function suNorm(s){return String(s||'').toLowerCase()}
function suIndex(){var l=uiL()||'de',k=l+'|'+((Auth.user||{}).id||'')+'|'+isAdmin();if(SU.ix&&SU.k===k)return SU.ix;var X=[],da={};
  function w(t){return t?String(uiWort(t)||t):''}
  function dazu(t,d,pfad,go,ic,neben){if(!t)return;var key=JSON.stringify([t,go]);if(da[key])return;da[key]=1;var a=w(t),b=w(d),wo=da['w'+t]?'':SU_WORT[t]||'';if(wo)da['w'+t]=1;X.push({t:t,d:d||'',p:pfad||[],go:go,ic:ic||'',n:neben||0,w:!!wo,ht:suNorm(a+' '+t),hd:suNorm(b+' '+(d||'')+(wo?' '+w(wo)+' '+wo:''))})}
  /* «+» */
  [[NEWKIND.rechnung.t,NEWKIND.rechnung.d,'nf-rechnung','invoice',pFinanzen()],['Beleg','Kassenzettel oder Rechnung fotografieren. Die App liest ihn.','zt-start','beleg',1],['Kunde erfassen','','new-kunde','users',1],['Servicegang','Jetzt beginnen, mit Termin planen oder die offenen ansehen.','nf-sg','wrench',1],['Kalendereintrag','Kurze Notiz im Kalender. Später wird daraus ein Auftrag.','nf-kal','cal',1],['Kundenanfrage','Anruf, E-Mail oder Anliegen festhalten','telefon','phone',1],['Verkauf im Laden','Ware, Zahlung, Quittung','verkauf','laden',braucht('laden')],['Bestellung','Ware bestellen, abholen oder schicken','bestellung','box',braucht('bestell')],brGeraete()?['Gerät annehmen','Zur Reparatur in die Werkstatt','WR','wrench',braucht('werkstatt')]:['Werkstattreparatur','In der Werkstatt, ohne Anfahrt.','WR','wrench',braucht('werkstatt')],['Folgerechnung','Zu einer bestehenden Rechnung','fr-menu','invoice',buDarf()],['Erste Übersicht','Schnelle, unverbindliche Kostenschätzung ohne Auftrag.','eu','invoice',1]].forEach(function(o){if(o[4])dazu(o[0],o[1],['Neu erfassen'],/^(eu|telefon|verkauf|bestellung|WR)$/.test(o[2])?{act:'nf-kind',k:o[2],neu:1}:{act:o[2],neu:1},I[o[3]])});
  [['kal','Kalender','cal'],['alle','Aufträge','clip'],['kunden','Kunden','users']].forEach(function(o){dazu(o[1],'',[],{act:'nav',t:o[0]},I[o[2]])});
  /* Mehr */
  try{var d=document.createElement('div');d.innerHTML=mehrHTML();[].forEach.call(d.querySelectorAll('.mrow'),function(b){var t=b.querySelector('b'),s=b.querySelector('small'),v=b.querySelector('svg'),g={};[].forEach.call(b.attributes,function(a){if(a.name.indexOf('data-')===0)g[a.name.slice(5)]=a.value});var tx=t?(t.firstChild&&t.firstChild.nodeType===3?t.firstChild.nodeValue:t.textContent):'';dazu(tx.trim(),s?s.textContent:'',[],g,v?v.outerHTML:'')})}catch(e){console.warn(e)}
  /* Admin */
  if(isAdmin())try{var as=S.admSub,ad=S.admDir;S.admSub=null;S.admDir=null;SU.T=null;try{adminHTML()}finally{S.admSub=as;S.admDir=ad}
    (SU.T||[]).forEach(function(x){var D=x.dir?ADM_DIRS[x.dir]:null,p=['Admin'].concat(D?[D.t]:[]);dazu(x.t,x.s||'',p,{adm:x.id,dir:x.dir||null},I[x.ic]||I.key);if(x.id==='produkte')return;suKoepfe(typeof admBo==='function'&&x.id!=='geraete'?admBo(x.html):x.html).forEach(function(y){dazu(y.t,'',p.concat([x.t]),{adm:x.id,dir:x.dir||null,i:y.i},I[x.ic]||I.key,1)})})}catch(e){console.warn(e)}
  /* Einstellungen */
  try{suKoepfe(einstHTML()).forEach(function(x){dazu(x.t,'',['Einstellungen'],{tab:'einst',i:x.i},I.sliders,1)})}catch(e){console.warn(e)}
  SU.k=k;return SU.ix=X}
/* Treffer: jedes Wort im Titel, sonst in Titel und Beschreibung. weit: auch gleichbedeutende Wörter («Offerte» für Kostenvoranschlag) */
function suHat(h,w){return h.indexOf(w)>=0||suchFold(h).indexOf(suchFold(w))>=0}
function suTreffer(q,weit){var W=suNorm(q).split(/\s+/).filter(Boolean),z=W.join(''),hat=weit?suchHat:suHat;if(z.length<3||/^[\d.\-\/+]+$/.test(z))return [];var L=[],S1={};
  function start(h){return W.every(function(w){return (' '+h).indexOf(' '+w)>=0||(' '+suchFold(h)).indexOf(' '+suchFold(w))>=0})}
  suIndex().forEach(function(x,i){var t=W.every(function(w){return hat(x.ht,w)}),a=t||((!x.n||x.w)&&W.every(function(w){return hat(x.ht,w)||hat(x.hd,w)}));if(!a)return;
    var v=(t?(x.n?4:8):5)+(start(t?x.ht:x.hd)?1:0)+(x.ht.indexOf(W.join(' '))===0?0.5:0)-x.t.length/60;if(x.n&&x.go.adm)S1[x.go.adm]=1;L.push({x:x,v:v,i:i,t:t})});
  L.forEach(function(o){if(!o.t&&!o.x.n&&o.x.go.adm&&S1[o.x.go.adm])o.v-=3});   /* dieselbe Seite, aber das genaue Feld gefunden */
  L.sort(function(a,b){return b.v-a.v||a.i-b.i});var da={};L=L.filter(function(o){var k=o.x.t;if(da[k])return false;da[k]=1;return true}).slice(0,7).map(function(o){return o.x});return L}
/* Anleitung: Absätze je Seite; eine Stelle zählt, wenn alle Wörter in Überschrift und Absatz stehen */
function suAnl(){var l=anlLg(),el;if(SU.anl[l])return SU.anl[l];var A=[];try{el=document.getElementById('anlS_'+l);if(el)A=JSON.parse(new TextDecoder().decode(uiInflate(b64ToBytes(el.textContent.trim().replace(/^Z1:/,'')))))}catch(e){console.warn(e)}return SU.anl[l]=A}
function suAnlTreffer(q,weit){var W=suNorm(q).split(/\s+/).filter(Boolean),hat=weit?suchHat:suHat;if(W.join('').length<3)return [];var L=[];
  suAnl().forEach(function(x,i){var h=suNorm(x[1]),t=suNorm(x[2]);if(!W.every(function(w){return hat(h,w)||hat(t,w)}))return;L.push({i:i,h:x[1],t:x[2],v:(W.every(function(w){return hat(h,w)})?4:0)+(W.every(function(w){return (' '+t).indexOf(' '+w)>=0})?1:0)-t.length/900})});
  L.sort(function(a,b){return b.v-a.v||a.i-b.i});var da={};return L.filter(function(o){if(da[o.h])return false;da[o.h]=1;return true}).slice(0,3)}
function suKurz(t,q){var w=suNorm(q).split(/\s+/)[0],i=suNorm(t).indexOf(w),a=Math.max(0,i-40);if(a>0){var sp=t.indexOf(' ',a);if(sp>0&&sp<i)a=sp+1}var s=t.slice(a,a+120);return (a?'… ':'')+s+(a+120<t.length?' …':'')}
function suHTML(q,weit){var F=suTreffer(q),A=suAnlTreffer(q),h='';if(!F.length&&weit)F=suTreffer(q,true);if(!A.length&&weit)A=suAnlTreffer(q,true);SU.f=F;SU.a=A;
  if(F.length)h+='<section class="dsec sufu"><h2>In der App</h2><div class="card" style="padding:2px 16px">'+F.map(function(x,i){return '<button type="button" class="surow" data-act="su-go" data-i="'+i+'">'+(x.ic||I.search)+'<span><b>'+esc(x.t)+'</b>'+(x.p.length?'<small>'+x.p.map(function(p){return '<span>'+esc(p)+'</span>'}).join(' › ')+'</small>':x.d?'<small>'+esc(x.d)+'</small>':'')+'</span>'+I.chevR+'</button>'}).join('')+'</div></section>';
  if(A.length)h+='<section class="dsec suan"><h2>In der Anleitung</h2><div class="card" style="padding:2px 16px">'+A.map(function(x,i){return '<button type="button" class="surow" data-act="su-anl" data-i="'+i+'">'+I.doc+'<span class="notr"><b>'+esc(x.h)+'</b><small>'+esc(suKurz(x.t,q))+'</small></span>'+I.chevR+'</button>'}).join('')+'</div></section>';
  return h}
var searchHTMLV231=searchHTML;
searchHTML=function(q){var h=searchHTMLV231.apply(this,arguments);if(S.tab!=='dash')return h;
  /* «Kein Kunde gefunden» nur, wenn es sonst nichts gibt */
  var s='',d=document.createElement('div');d.innerHTML=h;var n=0;[].forEach.call(d.children,function(x){if(x.querySelector('.emptyline')&&!x.querySelector('button'))x.classList.add('suleer');else n++});
  try{s=suHTML(q,!n)}catch(e){console.warn(e)}
  if(n)[].forEach.call(d.querySelectorAll('.suleer'),function(x){x.remove()});if(!s)return d.innerHTML;if(!n)d.innerHTML='';return n?d.innerHTML+s:s};
/* Verzeichnis schon beim Antippen des Feldes anlegen, damit das Tippen flüssig bleibt */
document.addEventListener('focusin',function(ev){if(ev.target&&ev.target.id==='q'&&S.tab==='dash')setTimeout(function(){try{suIndex();suAnl()}catch(e){}},120)});

function suStelle(wo,i){if(i==null)return;setTimeout(function(){try{var L=document.querySelectorAll(wo),R=L[0],e=R&&R.querySelectorAll(SU_SEL)[i];if(!e)return;for(var p=e;p&&p!==R;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;var z=e.closest('.fld,.grp,button')||e;z.scrollIntoView({block:'center'});z.classList.add('sublitz');setTimeout(function(){z.classList.remove('sublitz')},2600)}catch(x){}},140)}
function suGehen(x){var g=x.go;S.q='';
  if(g.tab){navTo(g.tab);suStelle('#homeBody',g.i);return}
  if(g.adm){navTo('admin',{admSub:g.adm,admDir:g.dir});suStelle(g.adm==='geraete'?'#homeBody .agwrap':'#homeBody .setgrid',g.i);return}
  if(g.neu){NF={kind:null,kundeId:null,addTo:null,foto:null}}else if(g.act!=='nav')stay();
  var b=document.createElement('button');b.type='button';b.style.cssText='position:fixed;left:-99px;top:0;width:1px;height:1px';Object.keys(g).forEach(function(k){if(k!=='neu')b.setAttribute('data-'+k,g[k])});document.body.appendChild(b);b.click();b.remove()}
function suAnlDialog(a){var T=suAnl(),x=T[a.i],h=x[1],s=x[0],L=T.filter(function(y){return y[1]===h&&y[0]===s});
  openDialog('<h2 class="notr">'+esc(h)+'</h2><div class="notr">'+L.map(function(y){return '<p'+(y===x?' class="sublitz"':'')+'>'+esc(y[2])+'</p>'}).join('')+'</div><p class="hint"><span>Anleitung zur App</span>, <span>Seite</span> <span class="notr">'+s+'</span></p><div class="foot"><button type="button" class="btn" data-act="anl-open">'+I.pdf+'Ganze Anleitung</button><button type="button" class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="su-go"],[data-act="su-anl"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();
  if(b.dataset.act==='su-go'){var x=(SU.f||[])[+b.dataset.i];if(x)suGehen(x)}else{var a=(SU.a||[])[+b.dataset.i];if(a)suAnlDialog(a)}},true);

