/* ⟪Baustein adr245⟫ */
/* ===== 2.45: Postleitzahl und Ort schlagen sich gegenseitig vor, jede Adresse hat ein Land (David, 31.12. 23:54 bis 1.1. 00:09) =====
   Verzeichnis: Amtliches Ortschaftenverzeichnis des Bundesamts für Landestopografie swisstopo, Stand September 2026 (Schweiz und Liechtenstein); dazu Postfach- und
   Firmen-PLZ aus der bisherigen Liste (Stand 2021, im amtlichen Verzeichnis nicht enthalten) und abgeschaffte PLZ mit der heutigen.
   Vorschläge nur, wenn das Land der Adresse die Schweiz oder Liechtenstein ist. Ausland: jede Postleitzahl geht, ohne Vorschlag.
   Gespeichert wird x.land nur, wenn es vom Land der Firma abweicht (Kunden, Kontakte, weitere Adressen). */
var PLZ_STAND='09.2026',PLZ_L=null;
function plzNorm(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.\-'’`/(),]+/g,' ').replace(/\b(sankt|saint)\b/g,'st').replace(/\b(sainte|santa)\b/g,'ste').replace(/\s+/g,' ').trim()}
function plzNorm2(t){return plzNorm(String(t||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue'))}
var PLZ_ANDERS={genf:'geneve',geneva:'geneve',ginevra:'geneve',neuenburg:'neuchatel',freiburg:'fribourg',friburgo:'fribourg',sitten:'sion',siders:'sierre',pruntrut:'porrentruy',delsberg:'delemont',martinach:'martigny',murat:'murten',morat:'murten',bienne:'biel bienne',bale:'basel',basle:'basel',basilea:'basel',berne:'bern',berna:'bern',zurigo:'zurich',lucerne:'luzern',lucerna:'luzern',coire:'chur',coira:'chur',soleure:'solothurn',losanna:'lausanne',schaffhouse:'schaffhausen',winterthour:'winterthur',bellenz:'bellinzona',laufis:'lugano'};
/* Liste aller Paare: {z PLZ, o Ort, a Suchformen, f 1 = Postfach} */
function plzListe(){if(PLZ_L)return PLZ_L;var L=[];function auf(raw,f){raw.split(';').forEach(function(e){var i=e.indexOf(':'),z=e.slice(0,i);e.slice(i+1).split('|').forEach(function(o){var n=plzNorm(o),m=plzNorm2(o);L.push({z:z,o:o,a:m===n?[n]:[n,m],f:f})})})}
  auf(PLZ_RAW,0);auf(PLZ_PF,1);return PLZ_L=L}
plzIx=function(){if(PLZ_IX)return PLZ_IX;var p={},o={};plzListe().forEach(function(x){(p[x.z]=p[x.z]||[]).push(x.o);if(!x.f){var k=x.o.toLowerCase();(o[k]=o[k]||[]).push(x.z)}});return PLZ_IX={p:p,o:o}};
function plzAlt(z){var m=new RegExp('(?:^|;)'+z+':(\\d{4})').exec(PLZ_ALT);return m?m[1]:''}
/* Suche: zuerst genau, dann Anfang, dann Wortanfang; echte Orte vor Postfächern */
function plzSuchen(k,q){var L=plzListe(),n;q=String(q||'').trim();if(k==='plz'){q=q.replace(/\D/g,'');if(q.length<2)return [];return L.filter(function(x){return x.z.indexOf(q)===0}).sort(function(x,y){return x.f-y.f||(x.z<y.z?-1:x.z>y.z?1:0)})}
  n=plzNorm(q);if(n.length<2)return [];var w=PLZ_ANDERS[n]||Object.keys(PLZ_ANDERS).filter(function(a){return n.length>3&&a.indexOf(n)===0}).map(function(a){return PLZ_ANDERS[a]})[0],T=[];
  L.forEach(function(x){var r=9;x.a.forEach(function(a){var c=a===n?0:a.indexOf(n)===0?1:(' '+a).indexOf(' '+n)>=0?2:9;if(w&&c>1){c=a===w?0:a.indexOf(w)===0?1:c}if(c<r)r=c});if(r<9)T.push({x:x,r:r+(x.f?5:0)})});
  return T.sort(function(a,b){return a.r-b.r||plzNorm(a.x.o).localeCompare(plzNorm(b.x.o))||(a.x.z<b.x.z?-1:1)}).map(function(t){return t.x})}
/* ---------- Land ---------- */
function adrCH(l){return l==='CH'||l==='LI'}
function adrLand(x){return x&&x.land?String(x.land):LAND()}
function adrAusland(x){var l=x&&x.land?String(x.land):'',f=LAND();return !!l&&l!==f&&!(adrCH(l)&&adrCH(f))}
function landWort(l,lg){if(!l||l==='XX')return '';try{return dnName(l,'region',lg||uiLang()||'de')||l}catch(e){return l}}
/* Land aus einer Liste: Code (CH, DE), Autokennzeichen (D, A, F, I, FL) oder Name in einer gängigen Sprache */
var LAND_NAMEN=null;function landCodeVon(t){t=String(t||'').trim();if(!t)return '';var K={D:'DE',A:'AT',F:'FR',I:'IT',FL:'LI',L:'LU',B:'BE',E:'ES',UK:'GB',USA:'US',EN:'GB'},u=t.toUpperCase(),k;if(K[u])return K[u];if(!LAND_NAMEN){LAND_NAMEN={};var alle={CH:1,LI:1};TEL_CC.forEach(function(x){if(/^[A-Z]{2}$/.test(x[0]))alle[x[0]]=1});Object.keys(alle).forEach(function(c){LAND_NAMEN[c.toLowerCase()]=c;['de','en','fr','it','es'].forEach(function(l){k=plzNorm(landWort(c,l));if(k)LAND_NAMEN[k]=LAND_NAMEN[k]||c})})}
  return LAND_NAMEN[t.toLowerCase()]||LAND_NAMEN[plzNorm(t)]||''}
var LAND_OPT={};
function landOptHTML(val){var lg=uiLang()||'de',f=LAND(),key=lg+f,L=LAND_OPT[key];if(!L){var vorn=[f,'CH','LI','DE','AT','FR','IT'].filter(function(x,i,A){return A.indexOf(x)===i&&x!=='XX'}),alle={};TEL_CC.forEach(function(x){if(/^[A-Z]{2}$/.test(x[0]))alle[x[0]]=1});alle.LI=alle.CH=1;
    L=LAND_OPT[key]=vorn.map(function(x){return [x,landWort(x,lg)]}).concat(Object.keys(alle).filter(function(x){return vorn.indexOf(x)<0}).map(function(x){return [x,landWort(x,lg)]}).sort(function(a,b){return a[1].localeCompare(b[1],lg)}))}
  if(val&&!L.some(function(x){return x[0]===val}))L=L.concat([[val,landWort(val,lg)||val]]);return L.map(function(x){return '<option value="'+esc(x[0])+'"'+(x[0]===val?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')}
function landFeldHTML(attr,val,cls){return '<label class="fld landf'+(cls?' '+cls:'')+'"><span class="lab">Land</span><select '+attr+' class="notr">'+landOptHTML(val||LAND())+'</select></label>'}
/* Ort und PLZ in der Reihenfolge des Landes */
var PLZ_HINTEN=/^(GB|IE|US|CA|AU|NZ|IN|SG|ZA|TW|TH|ID|MY)$/;
function adrPo(x){var l=adrLand(x),p=String(x&&x.plz||'').trim(),o=String(x&&x.ort||'').trim();return (PLZ_HINTEN.test(l)?[o,p]:[p,o]).filter(Boolean).join(' ')}
kAddr=function(k){if(!k)return '';return [k.strasse,adrPo(k),adrAusland(k)?landWort(k.land):''].filter(Boolean).join(', ')};
adrZeile=function(x){return x?[x.strasse,adrPo(x),adrAusland(x)?landWort(x.land):''].filter(Boolean).join(', '):''};
ktAddr=function(c){return adrZeile(c)};
/* Dokumente: Ausland bekommt eine eigene Zeile mit dem Bestimmungsland in Grossbuchstaben (in der Sprache der Firma, die Post im Absenderland muss es lesen) */
function firmaSpr(){var l='de';try{l=String(kLang({})||settings().sprache||'de')}catch(e){}return /^(de|fr|it|en|es|nl|pl|cs|sk|sl|hr|sv|nb|fi|is|tr|af)$/.test(l)?l:'en'}
var adresseZeilenV245=adresseZeilen;adresseZeilen=function(k){var z=adresseZeilenV245.apply(this,arguments);if(!k||!k.land)return z;var po=[k.plz,k.ort].filter(Boolean).join(' '),i=po?z.lastIndexOf(po):-1;if(i>=0)z[i]=adrPo(k);if(adrAusland(k)){var w=landWort(k.land,firmaSpr());if(w)z=z.concat([w.toLocaleUpperCase(firmaSpr())])}return z};
/* QR-Rechnung: Land des Zahlungspflichtigen */
function adrQrLand(k){return k&&k.land&&k.land!=='XX'?String(k.land):qrLand(k&&k.plz)}
/* ---------- Welche Felder gehören zusammen? ---------- */
function adrTeile(t){if(!t||!t.dataset)return null;var d=t.dataset,w=t.closest('#scrim')||document,q=function(s){return w.querySelector(s)};if(d.kat!=null)return null;
  if(t.id==='uzPlz'||t.id==='uzOrt'||t.id==='uzLand')return {k:t.id.slice(2).toLowerCase(),plz:q('#uzPlz'),ort:q('#uzOrt'),land:q('#uzLand')};
  if(d.kadr!=null&&/^(plz|ort|land)$/.test(d.f||'')){var s='[data-kadr="'+d.kadr+'"]';return {k:d.f,plz:q(s+'[data-f="plz"]'),ort:q(s+'[data-f="ort"]'),land:q(s+'[data-f="land"]')}}
  if(d.set==='kPlz'||d.set==='kOrt')return {k:d.set.slice(1).toLowerCase(),plz:q('[data-set="kPlz"]'),ort:q('[data-set="kOrt"]'),land:null};
  var a=['nk','kd','kf','kt','fd'].filter(function(x){return /^(plz|ort|land)$/.test(d[x]||'')})[0];if(!a)return null;return {k:d[a],plz:q('[data-'+a+'="plz"]'),ort:q('[data-'+a+'="ort"]'),land:q('[data-'+a+'="land"]')}}
function adrTLand(T){return T.land&&T.land.value?T.land.value:LAND()}
/* ---------- Vorschläge ---------- */
function plzWeg(){[].forEach.call(document.querySelectorAll('.plzl,.plzw'),function(x){x.remove()})}
function plzOrtNach(T){var a=T.plz&&(T.plz.closest('.fld')||T.plz),b=T.ort&&(T.ort.closest('.fld')||T.ort);if(!a||!b)return a||b;return a.compareDocumentPosition(b)&4?b:a}
function plzSetzen(T,x){if(T.plz&&T.plz.value!==x.z)adrSet(T.plz,x.z);if(T.ort&&T.ort.value!==x.o)adrSet(T.ort,x.o);if(T.land&&adrCH(adrTLand(T))){var l=qrLand(x.z);if(T.land.value!==l){T.land.value=l;T.land.dispatchEvent(new Event('input',{bubbles:true}));T.land.dispatchEvent(new Event('change',{bubbles:true}))}}plzWeg()}
function plzZeigen(T,L){plzWeg();var n=plzOrtNach(T);if(!n||!L.length)return;var b=document.createElement('div'),M=L.slice(0,6);b.className='plzl wide';b._T=T;
  b.innerHTML=M.map(function(x){return '<button type="button" data-plzz="'+x.z+'" data-plzo="'+esc(x.o)+'"><b class="notr">'+x.z+'</b><span class="notr">'+esc(x.o)+'</span>'+(x.f?'<small>Postfach oder Firma</small>':'')+'</button>'}).join('')+'<p>'+(L.length>6?'<span>'+uiSatz('@ weitere Treffer: weiter tippen.',String(L.length-6))+'</span> ':'')+'<span>Amtliches Ortschaftenverzeichnis, swisstopo</span></p>';n.insertAdjacentElement('afterend',b)}
function plzHinweis(T,html){plzWeg();var n=plzOrtNach(T);if(!n)return;var b=document.createElement('div');b.className='plzw wide';b._T=T;b.innerHTML=html;n.insertAdjacentElement('afterend',b)}
/* beim Verlassen: amtliche Schreibweise, und stimmen PLZ und Ort zusammen? */
function plzPruefen(T){if(!T||!T.plz||!T.ort||!T.plz.isConnected||!adrCH(adrTLand(T)))return;var z=T.plz.value.trim(),o=T.ort.value.trim(),n=plzNorm(o),L=plzListe(),G;
  if(z.length===4){G=L.filter(function(x){return x.z===z});if(!G.length){var h=plzAlt(z);plzHinweis(T,h?uiSatz('Die PLZ @ gilt nicht mehr. Heute:',z)+plzKnopf(h,o):'<span>Diese PLZ steht nicht im amtlichen Verzeichnis. Bitte prüfen.</span>');return}
    if(!o){if(G.length===1)plzSetzen(T,G[0]);return}var g=G.filter(function(x){return x.a.indexOf(n)>=0||x.a.indexOf(plzNorm(o.replace(/\s+[A-Z]{2}$/,'')))>=0||plzNorm(x.o.replace(/\s+[A-Z]{2}$/,''))===n})[0];
    if(g){if(g.o!==o&&plzNorm(g.o)===n)adrSet(T.ort,g.o);return}plzHinweis(T,uiSatz('Zur PLZ @ gehört:',z)+G.slice(0,4).map(function(x){return '<button type="button" data-plzz="'+x.z+'" data-plzo="'+esc(x.o)+'">'+'<b class="notr">'+x.z+'</b><span class="notr">'+esc(x.o)+'</span></button>'}).join(''));return}
  if(!z&&o){G=L.filter(function(x){return !x.f&&x.a.indexOf(n)>=0});if(G.length===1)plzSetzen(T,G[0])}}
function plzKnopf(z,o){var L=plzListe().filter(function(x){return x.z===z}),n=plzNorm(o),g=L.filter(function(x){return x.a.indexOf(n)>=0});return (g.length?g:L).slice(0,4).map(function(x){return '<button type="button" data-plzz="'+x.z+'" data-plzo="'+esc(x.o)+'"><b class="notr">'+x.z+'</b><span class="notr">'+esc(x.o)+'</span></button>'}).join('')}
/* PLZ-Feld: in der Schweiz vier Ziffern, im Ausland frei */
function plzArt(T){if(!T||!T.plz)return;var ch=adrCH(adrTLand(T));T.plz.inputMode=ch?'numeric':'text';if(ch)T.plz.maxLength=4;else T.plz.removeAttribute('maxlength')}
document.addEventListener('focusin',function(ev){var T=adrTeile(ev.target);if(T)plzArt(T);else if(!(ev.target.closest&&ev.target.closest('.plzl,.plzw'))&&ev.target.matches&&ev.target.matches('input,select,textarea')){var w=document.querySelector('.plzl');if(w)w.remove()}},true);
document.addEventListener('input',function(ev){if(!ev.isTrusted)return;var t=ev.target,T=adrTeile(t);if(!T||T.k==='land')return;delete t.dataset.auto;if(!adrCH(adrTLand(T))){plzWeg();return}
  var v=t.value,L;if(T.k==='plz'){var c=v.replace(/\D/g,'').slice(0,4);if(c!==v)t.value=v=c}
  L=plzSuchen(T.k,v);var frei=T.k==='plz'?T.ort&&(!T.ort.value.trim()||T.ort.dataset.auto):T.plz&&(!T.plz.value.trim()||T.plz.dataset.auto);
  if(T.k==='plz'&&v.length===4){if(!L.length){plzWeg();setTimeout(function(){plzPruefen(T)},0);return}if(L.length===1){if(frei)setTimeout(function(){plzSetzen(T,L[0])},0);else{plzWeg();setTimeout(function(){plzPruefen(T)},0)}return}if(T.ort&&L.some(function(x){return x.o===T.ort.value})){plzWeg();return}}
  if(T.k==='ort'){var n=plzNorm(v),g=L.filter(function(x){return x.a.indexOf(n)>=0});if(T.plz&&T.plz.value&&!frei){var zs=T.plz.value,tr=L.filter(function(x){return x.z===zs});if(tr.length)L=tr.concat(L.filter(function(x){return x.z!==zs}));if(tr.length===1&&tr[0].a.indexOf(n)>=0){plzWeg();return}}
    else if(g.length===1&&L.length===1){setTimeout(function(){if(t.value===v)plzSetzen(T,g[0])},0);return}}
  plzZeigen(T,L)},true);
document.addEventListener('pointerdown',function(ev){if(ev.target.closest&&ev.target.closest('[data-plzz]'))ev.preventDefault()},true);
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-plzz]');if(!b)return;ev.preventDefault();ev.stopPropagation();var k=b.closest('.plzl,.plzw'),T=k&&k._T;if(!T)return;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();plzSetzen(T,{z:b.dataset.plzz,o:b.dataset.plzo})},true);
document.addEventListener('focusout',function(ev){var T=adrTeile(ev.target);if(!T||T.k==='land')return;setTimeout(function(){var a=document.activeElement,U=a&&adrTeile(a);if(U&&U.plz===T.plz&&U.k!=='land')return;if(!T.plz||!T.plz.isConnected||document.querySelector('.plzw'))return;var l=document.querySelector('.plzl');if(l)l.remove();plzPruefen(T)},180)},true);
/* Land gewählt: speichern (leer = Land der Firma) */
document.addEventListener('change',function(ev){var t=ev.target,T=t&&t.tagName==='SELECT'&&adrTeile(t);if(!T||T.k!=='land')return;plzWeg();plzArt(T);var d=t.dataset,v=t.value===LAND()?'':t.value;
  if(d.nk!=null){if(NF&&NF.nk)NF.nk.land=v}else if(d.kt!=null){if(typeof KTD!=='undefined'&&KTD)KTD.d.land=v}
  else if(d.kd!=null||d.kf!=null){var k=curKunde();if(k&&(k.land||'')!==v){k.land=v;if(!v)delete k.land;touch(k)}}
  else if(d.kadr!=null){var k2=S.view==='kunde'?rec(S.id):null,x=k2&&(k2.adressen||[])[+d.kadr];if(x){if(v)x.land=v;else delete x.land;touch(k2)}}});
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.tagName==='SELECT'&&t.dataset&&(t.dataset.kd==='land'||t.dataset.kf==='land'||t.dataset.nk==='land'||(t.dataset.kadr!=null&&t.dataset.f==='land')))ev.stopImmediatePropagation()},true);
/* ---------- Formulare: Feld «Land» ---------- */
var kundeFormHTMLV245=kundeFormHTML;kundeFormHTML=function(k,pfx){var h=kundeFormHTMLV245.apply(this,arguments),p=pfx||'kf',v=p==='nk'?(k||{}):(kView(k)||{});try{var d=document.createElement('div');d.innerHTML=h;var o=d.querySelector('[data-'+p+'="ort"]'),f=o&&o.closest('.fld');if(!f||d.querySelector('[data-'+p+'="land"]'))return h;f.insertAdjacentHTML('afterend',landFeldHTML('data-'+p+'="land"',v.land,'wide'));
    var z=d.querySelector('[data-'+p+'="plz"]');if(z&&!adrCH(adrLand(v)))z.removeAttribute('maxlength');return d.innerHTML}catch(e){console.warn(e);return h}};
var kfOrdnenV245=kfOrdnen;kfOrdnen=function(root,p){var r=kfOrdnenV245.apply(this,arguments);try{var l=root.querySelector('[data-'+p+'="land"]'),f=l&&l.closest('.fld'),o=root.querySelector('[data-'+p+'="ort"]'),g=o&&o.closest('.grid');if(f&&g&&!g.contains(f))g.appendChild(f);else if(f&&!g)f.remove();
    [].forEach.call(['plz','ort'],function(x,i){var e=root.querySelector('[data-'+p+'="'+x+'"]'),q=e&&e.closest('.fdg>.fld');if(q&&!/\bf[234]\b/.test(q.className))q.classList.add(i?'f4':'f2')})}catch(e){console.warn(e)}return r};
/* Kundenformular: eine Postleitzahl im Ausland ist frei */
kAdrPruefen=function(k){var em=String(k.email||'').trim(),pz=String(k.plz||'').trim();if(em&&!emailOk(em)){toast('Die E-Mail-Adresse braucht ein @ und eine Endung, z. B. name@firma.ch.');return false}
  if(pz&&adrCH(adrLand(k))&&!/^\d{4}$/.test(pz)){toast('Die PLZ hat genau 4 Ziffern.');return false}return true};
/* Kundenliste importieren: auch die Spalte «Land» und das Land auf einer vCard */
(function(){var i=KIMP_FELDER.map(function(x){return x[0]}).indexOf('ort');KIMP_FELDER.splice(i+1,0,['_land','Land'])})();
function landAus(o){if(!o||o._land==null)return o;var l=landCodeVon(o._land);delete o._land;if(l&&l!==LAND())o.land=l;return o}
var kImportMapDialogV245=kImportMapDialog;kImportMapDialog=function(){(KIMP.headers||[]).forEach(function(h,i){if(!KIMP.map[i]&&/^(land|staat|nation|country|countrycode|countryregion|pays|paese|stato|pais|landcode|laendercode)$/.test(String(h).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'').replace(/^landercode$/,'laendercode')))KIMP.map[i]='_land'});return kImportMapDialogV245.apply(this,arguments)};
var kImportCollectV245=kImportCollect;kImportCollect=function(){var L=kImportCollectV245.apply(this,arguments);(L||[]).forEach(landAus);return L};
var umKundeNormV245=umKundeNorm;umKundeNorm=function(o){return umKundeNormV245.call(this,landAus(o))};
/* Adresse einfügen, Visitenkarte: Das Land steht auf einer eigenen Zeile («Deutschland») oder vor der Postleitzahl («D-80331») */
function landImText(t){var l='',zeile='',zahl=false;String(t||'').split(/\n|,/).some(function(x){x=x.trim();var m,c;if(zahl&&/^[\p{L}][\p{L} .'’\-]{3,30}$/u.test(x)&&(c=landCodeVon(x))){l=c;zeile=x;return true}m=/(?:^|\s)([A-Z]{1,3})\s?[-–]\s?\d{4,5}(?!\d)/.exec(x);if(m&&(c=landCodeVon(m[1]))){l=c;return true}if(/\d/.test(x))zahl=true;return false});return {l:l,z:zeile}}
var adrLesenV245=adrLesen;adrLesen=function(text,opt){var q={l:'',z:''},t=text,o,i;try{if(!/BEGIN:VCARD/i.test(String(text||'')))q=landImText(text);if(q.z){t=String(text);i=t.lastIndexOf(q.z);t=t.slice(0,i).replace(/,[ \t]*$/,'')+t.slice(i+q.z.length)}}catch(e){t=text}o=adrLesenV245.call(this,t,q.l?Object.assign({},opt||{},{land:q.l}):opt);if(!o)return o;if(q.l)o._land=q.l;
  if(o._land!=null){var c=landCodeVon(o._land);delete o._land;if(c)o.land=c}return o};
var nkFuellenV245=nkFuellen;nkFuellen=function(o){var w=o&&(o.plz||o.ort)?document.querySelector('#scrim [data-nk="land"]'):null,l=w&&(o.land||LAND());if(w&&w.value!==l){w.value=l;w.dispatchEvent(new Event('change',{bubbles:true}))}return nkFuellenV245.apply(this,arguments)};
/* Zusammenführen und «Kundendaten aktualisieren»: Das Land gehört zur Adresse und geht mit. Die Kunden-Nr. des bestehenden Kunden bleibt */
var mergeKundeV245=mergeKunde;mergeKunde=function(t,s){var l=s&&(s.plz||s.ort)?String(s.land||''):null,nr=String(t&&t.kundenNr||'').trim(),entwurf=!(s&&s.id&&rec(s.id)===s),r=mergeKundeV245.apply(this,arguments);
  try{var ch=false;if(l!=null&&String(t.land||'')!==l){if(l)t.land=l;else delete t.land;ch=true}if(entwurf&&nr&&t.kundenNr!==nr){t.kundenNr=nr;ch=true}if(ch){touch(t);kSignSoon(t)}}catch(e){console.warn(e)}return r};
/* Feste Anfahrt gilt nur im Inland */
var anfPauschV245=anfPausch;anfPausch=function(k){return k&&adrAusland(k)?null:anfPauschV245.apply(this,arguments)};
/* Umzug der Firma in ein anderes Land: Bisherige Adressen ohne Land bekommen das alte, damit sie richtig bleiben */
var umzugDurchfuehrenV245=umzugDurchfuehren;umzugDurchfuehren=function(opt){var alt=LAND(),r=umzugDurchfuehrenV245.apply(this,arguments),neu=LAND();if(neu!==alt)try{recs('kunde').concat(recs('kontakt')).forEach(function(k){var ch=false;[k].concat(Array.isArray(k.adressen)?k.adressen:[]).forEach(function(x){if(!x)return;if(!x.land&&(x.plz||x.ort)){x.land=alt;ch=true}else if(x.land===neu){delete x.land;ch=true}});if(ch)touch(k,{meta:true})})}catch(e){console.warn(e)}LAND_OPT={};return r};
(function(){var st=document.createElement('style');st.textContent='.plzl,.plzw{grid-column:1/-1!important;margin:-6px 0 14px;border:1px solid var(--line-strong);border-radius:12px;overflow:hidden;background:var(--card)}.plzl button,.plzw button{display:flex;align-items:center;gap:12px;width:100%;min-height:46px;padding:8px 14px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink);font:inherit;text-align:start;cursor:pointer}.plzl button b,.plzw button b{flex:none;min-width:44px;font-weight:600;color:var(--ink)}.plzl button small{margin-inline-start:auto;color:var(--ink-3);font-size:13px}.plzl button:active,.plzw button:active{background:var(--soft)}'+
  '.plzl p{margin:0;padding:7px 14px;font-size:12.5px;line-height:1.4;color:var(--ink-3)}.plzw{border-color:var(--warn);padding:10px 0 0;color:var(--warn);font-size:14.5px}.plzw>span{display:block;padding:0 14px 10px}.plzw button{border-bottom:0;border-top:1px solid var(--line)}';document.head.appendChild(st)})();
