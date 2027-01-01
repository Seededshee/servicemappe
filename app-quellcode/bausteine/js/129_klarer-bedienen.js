/* ⟪Baustein klarer233⟫ */
/* ===== 2.33: Klarer bedienen =====
   1. Vorlagen für E-Mails: Was in { } steht, ist erklärt, die Wörter gibt es als Knöpfe, darunter steht die fertige E-Mail zum Mitlesen.
      Ein falsch geschriebenes Wort meldet sich beim Speichern, statt so beim Kunden anzukommen.
   2. Notfall-Blatt: «Wo liegen Backup und Schlüssel?» ist ein richtiges Feld. Es steht auch im PDF, dazu die Orte des automatischen Backups.
   3. Kundenseite: «Wartungsvertrag» mit «Hat einen» (führt ins ausgefüllte Formular) und «Möchte einen» (Wunsch, auch für Mitarbeitende).
   4. Server-Felder: ein deutlicher Titel mit Erklärung; offen, sobald sie gebraucht werden. */

/* ---------- 1. Vorlagen für E-Mails ---------- */
var KM_WORT={anrede:'Anrede',kunde:'Name des Kunden',vorname:'Vorname',nachname:'Nachname',wochentag:'Wochentag',datum:'Datum',zeit:'Uhrzeit',bei:'Adresse des Kunden',mitarbeiter:'Name des Mitarbeiters',mitarbeiter_satz:'Satz: Wer kommt',
  auftrag:'Auftragsnummer',auftrag_klammer:'Auftragsnummer in Klammern',auftrag_leer:'Auftragsnummer mit Abstand',geraet:'Gerät',geraet_satz:'Gerät in Klammern',firma:'Name der Firma',firma_adresse:'Adresse der Firma',telefon:'Telefonnummer',absender:'Dein Name',
  anfrage:'Text der Anfrage',bestell_nr:'Bestellnummer',wunschtermin:'Gewünschter Termin',vorschlaege:'Freie Termine'};
/* Diese Wörter gibt es nur in ihrer Vorlage */
var KM_NUR={eingang:['anfrage'],bestellung:['bestell_nr'],terminvorschlag:['wunschtermin','vorschlaege']},KM_NUR_ALLE=['anfrage','bestell_nr','wunschtermin','vorschlaege'];
function kmWoerter(key,text){var L=['anrede','kunde','wochentag','datum','zeit','bei','mitarbeiter','auftrag','geraet','firma','telefon','absender'],n=KM_NUR[key]||[];
  (String(text||'').match(/\{([a-z_]+)\}/g)||[]).forEach(function(m){var w=m.slice(1,-1);if(KM_WORT[w]&&L.indexOf(w)<0&&(KM_NUR_ALLE.indexOf(w)<0||n.indexOf(w)>=0))L.push(w)});n.forEach(function(w){if(L.indexOf(w)<0)L.push(w)});return L}
/* Beispiel zum Mitlesen: ein erfundener Kunde, ein Termin in drei Tagen */
function kmBeispiel(lg){var k={anrede:'Frau',vorname:'Anna',nachname:'Muster',strasse:'Musterweg 3',plz:'8000',ort:'Zürich',sprache:lg},f=kmFeld({},lg),d=new Date(Date.now()+3*864e5),s=kmSp(lg);
  Object.assign(f,{anrede:anredeZeile(k,lg),kunde:'Anna Muster',vorname:'Anna',nachname:'Muster',datum:fmtDate(isoOf(d.getTime())),zeit:'09:00',wochentag:(KM_WT[lg]||KM_WT.en)[d.getDay()],bei:s.bei.split('{adr}').join('Musterweg 3, 8000 Zürich'),mitarbeiter:f.absender||'Peter Beispiel',
    auftrag:'A-1024',auftrag_klammer:' (A-1024)',auftrag_leer:' A-1024',geraet:'Kaffeemaschine',geraet_satz:' (Kaffeemaschine)',firma:f.firma||'Muster GmbH',telefon:f.telefon||'044 123 45 67',absender:f.absender||'Peter Beispiel',anfrage:'Meine Kaffeemaschine tropft.',bestell_nr:'1024',wunschtermin:fmtDate(isoOf(d.getTime()))+', 14:00',vorschlaege:'– '+fmtDate(isoOf(d.getTime()+864e5))+', 09:00\n– '+fmtDate(isoOf(d.getTime()+2*864e5))+', 14:00'});
  f.mitarbeiter_satz=s.ma.split('{ma}').join(f.mitarbeiter);return f}
function kmSchau(text,f){return esc(text).replace(/\{([a-z_]+)\}/g,function(m,w){return f[w]!=null&&KM_WORT[w]?'<mark>'+esc(f[w])+'</mark>':'<mark class="falsch">'+m+'</mark>'}).replace(/[ \t]+\n/g,'\n')}
/* unbekannte Wörter und offene Klammern */
function kmFalsch(text,key){var o=[],n=KM_NUR[key]||[];String(text||'').replace(/\{([^{}\n]*)\}/g,function(m,w){if(!KM_WORT[w]||(KM_NUR_ALLE.indexOf(w)>=0&&n.indexOf(w)<0))o.push(m);return ''}).replace(/[{}][^\s{}]{0,20}/g,function(m){o.push(m);return ''});return o}
/* Dieser Satz war für den Absender gedacht und ging an die Kunden */
var KM_SATZ=' Die Kalendereinladung liegt bei, wenn Sie sie angehängt haben.';
if(KM_TPL.termin)KM_TPL.termin.de[1]=KM_TPL.termin.de[1].split(KM_SATZ).join('');
var kmTplTextV233=kmTplText;kmTplText=function(){var t=kmTplTextV233.apply(this,arguments);if(t&&typeof t[1]==='string'&&t[1].indexOf(KM_SATZ.trim())>=0)t[1]=t[1].split(KM_SATZ).join('').split(KM_SATZ.trim()).join('');return t};
var kmTplEditV233=kmTplEdit;
kmTplEdit=function(key,lg){var r=kmTplEditV233.apply(this,arguments);try{var b=document.getElementById('kmTeB'),s=document.getElementById('kmTeS'),sel=document.getElementById('kmTeL');if(!b||!s)return r;lg=sel?sel.dataset.lg:lg||kmUiLg();
    var L=kmWoerter(key,s.value+b.value),f=kmBeispiel(lg),g=b.closest('.fld'),d=document.createElement('div');KM.fokus=b;d.id='kmHilfe';
    d.innerHTML='<p class="kmerk"><b>Was in { } steht, füllt die App selber aus.</b> <span>Alles andere darfst du frei ändern. Die Wörter in { } bitte nicht umschreiben, nur verschieben, löschen oder hier neu einsetzen:</span></p>'+
      '<div class="kmwort">'+L.map(function(w){return '<button type="button" data-km-wort="'+w+'" title="{'+w+'}">'+I.plus+'<span>'+KM_WORT[w]+'</span></button>'}).join('')+'</div>'+
      '<p class="err" id="kmTeErr" role="alert"></p><div class="kmvor"><b>So sieht die E-Mail aus</b><div class="notr" id="kmVorS"></div><div class="notr" id="kmVorB"></div></div>';
    g.parentNode.insertBefore(d,g.nextSibling);
    var zeig=function(){var x=document.getElementById('kmVorS'),y=document.getElementById('kmVorB');if(!x||!y)return;x.innerHTML=kmSchau(s.value,f);y.innerHTML=kmSchau(b.value,f)+'\n\n'+esc(kmSignatur().join('\n'));var e=document.getElementById('kmTeErr');if(e&&e.textContent&&!kmFalsch(s.value+'\n'+b.value,key).length)e.textContent=''};
    [s,b].forEach(function(e){e.addEventListener('focus',function(){KM.fokus=e});e.addEventListener('input',zeig)});zeig()}catch(e){console.warn('Vorlage',e)}return r};
document.addEventListener('mousedown',function(ev){if(ev.target&&ev.target.closest&&ev.target.closest('[data-km-wort]'))ev.preventDefault()},true);   /* der Cursor bleibt im Text */
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-km-wort]');if(b){ev.preventDefault();ev.stopPropagation();var e=KM.fokus&&KM.fokus.isConnected?KM.fokus:document.getElementById('kmTeB');if(!e)return;var w='{'+b.dataset.kmWort+'}',a=e.selectionStart==null?e.value.length:e.selectionStart,z=e.selectionEnd==null?a:e.selectionEnd;
    e.value=e.value.slice(0,a)+w+e.value.slice(z);try{e.focus({preventScroll:true});e.setSelectionRange(a+w.length,a+w.length)}catch(x){}e.dispatchEvent(new Event('input',{bubbles:true}));return}
  var s=ev.target&&ev.target.closest&&ev.target.closest('[data-act="km-tpl-save"]');if(!s)return;var t=(document.getElementById('kmTeS')||{}).value+'\n'+(document.getElementById('kmTeB')||{}).value,F=kmFalsch(t,s.dataset.v);if(!F.length)return;
  ev.preventDefault();ev.stopImmediatePropagation();var er=document.getElementById('kmTeErr');if(er){er.innerHTML='<span>Das kennt die App nicht:</span> <span class="notr">'+esc(F.slice(0,3).join('  '))+'</span>. <span>Bitte löschen und mit einem Knopf neu einsetzen.</span>';er.scrollIntoView({block:'center',behavior:'smooth'})}},true);
/* Erklärung in der Übersicht der Vorlagen */
var kmAdminHTMLV233=kmAdminHTML;kmAdminHTML=function(){return kmAdminHTMLV233.apply(this,arguments).replace(/Platzhalter in geschweiften Klammern füllt die App aus: [^<]*?Die Signatur kommt automatisch dazu\./,'Was in { } steht, zum Beispiel {datum}, füllt die App selber aus. Beim Bearbeiten siehst du, wie die fertige E-Mail aussieht. Name, Firma und Telefon stehen von selbst darunter.')};

/* ---------- 2. Notfall-Blatt ---------- */
function nfbOrt(){return String(settings().nfbOrt||'')}
/* Orte des automatischen Backups, wie sie auf diesem Gerät eingestellt sind */
function nfbOrte(l){var c=aubConf(),L=[],T=function(s){return l?hlfT(s,l):uiWort(s)};if(c.g)L.push(T('Auf diesem Gerät')+': '+aubOrdner());if(c.m&&aubAdresse())L.push(T('Per E-Mail an')+' '+aubAdresse());if(c.w&&srvBereit())L.push(T('Auf dem Webspace')+': '+srvConf().url.replace(/^https?:\/\//,''));return L}
/* Sieht der Text nach einem Code aus? 16 Ziffern oder 20 Zeichen in Vierergruppen */
function nfbCode(t){return /\b\d{4}([ -]?\d{4}){3}\b/.test(t)||/\b[A-Z0-9]{4}([ -][A-Z0-9]{4}){3,4}\b/.test(t)||/\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{20}\b/.test(t)}
NFB_TEILE[2][1][0]='Mit der Datei Backup….json (von einem anderen Gerät, aus deiner E-Mail oder vom eigenen Webspace) und deinem Wiederherstellungscode (20 Zeichen) kommt alles zurück: Startseite › «Aus Backup wiederherstellen».';
NFB_TEILE[2][1][2]='Darum das automatische Backup einschalten: Admin › Daten & Archiv. Den Code getrennt vom Backup aufbewahren.';
var nfbHTMLV233=nfbHTML;
nfbHTML=function(){var h=nfbHTMLV233.apply(this,arguments),i=h.indexOf('<p class="nfbnotiz">');if(i<0)return h;var t=nfbOrt(),A=nfbOrte(),adm=isAdmin();
  return h.slice(0,i)+'<div class="nfbort"><h3>Wo liegen Backup und Code?</h3>'+(A.length?'<p class="hint" style="margin:0 0 4px">Automatisches Backup:</p><ul>'+A.map(function(x){return '<li class="notr">'+esc(x)+'</li>'}).join('')+'</ul>':'')+
    (adm?'<label class="fld" style="margin:8px 0 0"><span class="lab">Deine Notiz</span><textarea id="nfbOrt" rows="3" maxlength="400" placeholder="z. B. Code im Ordner «Firma» zuhause, USB-Stick im Büro">'+esc(t)+'</textarea></label><p class="hint" style="margin:6px 0 0">Nur den Ort aufschreiben, nie den Code selber. Die Notiz steht auch im PDF.</p><p class="err" id="nfbErr" role="alert"></p>':
      t?'<p class="notr" style="white-space:pre-line">'+esc(t)+'</p>':'<p class="hint">Der Admin hat hier noch nichts notiert.</p>')+'</div></div>'};
function nfbSpeichern(){var e=document.getElementById('nfbOrt');if(!e||!isAdmin())return true;var t=e.value.trim(),er=document.getElementById('nfbErr');if(nfbCode(t)){if(er)er.textContent='Das sieht nach einem Code aus. Bitte nur den Ort aufschreiben, zum Beispiel «im Ordner Firma».';return false}
  if(er)er.textContent='';if(t!==nfbOrt()){var s=settings();s.nfbOrt=t;saveSettings(s)}return true}
document.addEventListener('change',function(ev){if(ev.target&&ev.target.id==='nfbOrt'&&nfbSpeichern())toast('Gespeichert')});
/* im PDF: die Notiz statt der leeren Linien */
NFB_NOTIZ='Wo liegen Backup und Code? Nur den Ort notieren, nie den Code selber.';
function nfbZeilen(l){return nfbOrte(l).concat(nfbOrt().split(/\n/)).map(function(x){return x.trim()}).filter(Boolean)}
var nfbPdfV233=nfbPdf;nfbPdf=async function(){if(!nfbSpeichern())return;return nfbPdfV233.apply(this,arguments)};

/* ---------- 3. Wartungsvertrag auf der Kundenseite ---------- */
KINDS.wvwunsch=1;   /* «Möchte einen Wartungsvertrag»: ein Eintrag je Kunde */
function wvWunsch(kid){var w=rec('wv-'+kid);return w&&!w.deleted?w:null}
function wvWuensche(){return recs('wvwunsch').filter(function(w){var k=rec(w.kundeId);return k&&!k.deleted}).sort(function(a,b){return (a.am||0)-(b.am||0)})}
function wvVertraege(kid){var h=todayISO();return recs('vertrag').filter(function(v){return v.kundeId===kid&&vertragStatus(v,h)!=='ende'})}
var WV_LBL={ueberfaellig:'überfällig',erinnern:'bald fällig',ohne:'ohne Termin',ok:'in Ordnung'};
function wvKarteHTML(k){var L=wvVertraege(k.id),w=wvWunsch(k.id),adm=isAdmin(),h=todayISO();
  return '<div class="card" id="kWvCard"><h2>Wartungsvertrag</h2>'+(L.length?L.map(function(v){var s=vertragStatus(v,h);return '<div class="wvz"><span class="wvt">'+(v.bezeichnung?'<b class="notr">'+esc(v.bezeichnung)+'</b>':'<b>Vertrag</b>')+'<small><span>nächste Wartung</span> <span class="notr">'+esc(v.naechste?fmtDate(v.naechste):'–')+'</span> · <span>'+WV_LBL[s]+'</span></small></span>'+(adm?'<button type="button" class="btn sm" data-act="wv-auf">Öffnen</button>':'')+'</div>'}).join('')+(adm?'<div class="actions"><button type="button" class="linkbtn inline" data-act="wv-hat" data-id="'+esc(k.id)+'">Weiteren Vertrag anlegen</button></div>':''):
    w?'<p style="margin:0 0 10px"><b>Möchte einen Wartungsvertrag.</b> <span class="hint"><span>Notiert am</span> <span class="notr">'+esc(fmtDate(isoOf(w.am||Date.now())))+(w.von?' · '+esc(w.von):'')+'</span></span></p><div class="actions">'+(adm?'<button type="button" class="btn primary" data-act="wv-hat" data-id="'+esc(k.id)+'">Vertrag anlegen</button>':'')+'<button type="button" class="btn" data-act="wv-nein" data-id="'+esc(k.id)+'">Doch nicht</button></div>':
    '<div class="actions" style="margin:0">'+(adm?'<button type="button" class="btn" data-act="wv-hat" data-id="'+esc(k.id)+'">Hat einen</button>':'')+'<button type="button" class="btn" data-act="wv-will" data-id="'+esc(k.id)+'">Möchte einen</button></div>')+'</div>'}
function wvKarte(){var k=S.view==='kunde'?rec(S.id):null,c=document.querySelector('#app .kpage .c-side');if(!k||!c||k.anon)return;var alt=document.getElementById('kWvCard');if(alt){alt.outerHTML=wvKarteHTML(k);return}var e=c.querySelector('.card');if(e)e.insertAdjacentHTML('afterend',wvKarteHTML(k));else c.insertAdjacentHTML('afterbegin',wvKarteHTML(k))}
var renderKundeV233=renderKunde;renderKunde=function(){var r=renderKundeV233.apply(this,arguments);try{wvKarte()}catch(e){console.warn(e)}return r};
/* Gerät des Kunden für die Bezeichnung: aus seinen Geräten oder dem letzten Auftrag */
function wvGeraet(k){var g='';try{var L=(kGeraete(k)||[]).map(function(x){return String(x.name||x.modell||x.g||'').trim()}).filter(Boolean);g=L[0]||''}catch(e){}if(!g)try{auftraegeOf(k,true).some(function(a){g=geraeteText(a);return !!g})}catch(e){}return String(g||'').slice(0,60)}
var WV={vor:null,am:0};
function wvFormular(kid){var k=rec(kid);if(!k||!isAdmin())return;WV.vor=kid;WV.zurueck=S.view==='kunde';WV.am=Date.now();closeDialog();navTo('admin',{admSub:'vertraege',admDir:'auf'});
  setTimeout(function(){var s=document.getElementById('vfKunde');if(!s)return;var b=document.getElementById('vfBez'),ge=document.getElementById('vfGeraet'),g=wvGeraet(k);
    if(![].some.call(s.options,function(o){return o.value===kid})){var o=document.createElement('option');o.value=kid;o.textContent=kName(k);s.appendChild(o)}s.value=kid;if(b&&!b.value)b.value=uiWort('Jahreswartung')+(g?' '+g:'');if(ge&&!ge.value)ge.value=g;
    var c=s.closest('.card');if(c)faltZeigen(s);(c||s).scrollIntoView({block:'start'});try{b.focus({preventScroll:true});b.select()}catch(e){}},120)}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="wv-"]');if(!b||b.disabled||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();var a=b.dataset.act,k=rec(b.dataset.id);
  if(a==='wv-auf'){if(isAdmin())navTo('admin',{admSub:'vertraege',admDir:'auf'});return}if(!k)return;
  if(a==='wv-hat'){if(!isAdmin()){toast('Das kann nur der Admin.');return}wvFormular(k.id)}
  else if(a==='wv-will'){var w=Store.cases.get('wv-'+k.id),n={id:'wv-'+k.id,kind:'wvwunsch',kundeId:k.id,am:Date.now(),von:userName(),createdAt:Date.now(),updatedAt:Math.max(Date.now(),((w&&w.updatedAt)||0)+1)};Store.cases.set(n.id,n);touch(n,{now:true});try{audit('Möchte einen Wartungsvertrag: '+kShort(k))}catch(e){}wvKarte();toast(isAdmin()?'Notiert. Steht oben bei den Wartungsverträgen.':'Notiert. Der Admin sieht es nach dem Abgleich.')}
  else if(a==='wv-nein'){var x=wvWunsch(k.id);if(x)delRec(x);if(S.view==='kunde')wvKarte();else stay()}},true);
/* nach «Vertrag anlegen»: Wunsch erledigt, zurück zum Kunden */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="vertrag-neu"]');if(!b)return;var kid=(document.getElementById('vfKunde')||{}).value,t=Date.now();
  setTimeout(function(){if(!kid||!recs('vertrag').some(function(v){return v.kundeId===kid&&(v.createdAt||0)>=t-50}))return;var w=wvWunsch(kid);if(w)delRec(w);if(WV.vor===kid&&WV.zurueck&&Date.now()-WV.am<36e5){WV.vor=null;go('kunde',{id:kid})}else if(w)stay()},60)},true);
/* Seite «Wartungsverträge»: Wünsche zuoberst */
var vertraegeHTMLV233=vertraegeHTML;
vertraegeHTML=function(){var h=vertraegeHTMLV233.apply(this,arguments),L=wvWuensche();if(!L.length)return h;
  return '<div class="card"><h2>Möchten einen Vertrag <span class="cnt">'+L.length+'</span></h2>'+L.map(function(w){var k=rec(w.kundeId);return '<div class="wvz"><span class="wvt"><b class="notr">'+esc(uiWort(kName(k)))+'</b><small class="notr">'+esc(fmtDate(isoOf(w.am||Date.now())))+(w.von?' · '+esc(w.von):'')+'</small></span><button type="button" class="btn sm primary" data-act="wv-hat" data-id="'+esc(k.id)+'">Vertrag anlegen</button><button type="button" class="btn sm ghost" data-act="wv-nein" data-id="'+esc(k.id)+'">Doch nicht</button></div>'}).join('')+'</div>'+h};
ADM_NOTIF.push(function(){if(!isAdmin())return [];var n=wvWuensche().length;return n?[{lvl:'gelb',t:n+(n===1?' Kunde möchte einen Wartungsvertrag':' Kunden möchten einen Wartungsvertrag'),act:'adm-tile',d:{t:'vertraege'}}]:[]});
/* Kunden löschen: nicht, solange ein Vertrag läuft (sonst bliebe der Vertrag ohne Kunden und schriebe weiter Rechnungen) */
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="k-del"]');if(!b)return;var id=b.dataset.id,n=recs('vertrag').filter(function(v){return v.kundeId===id&&v.aktiv!==false}).length;
  if(n){ev.preventDefault();ev.stopImmediatePropagation();toast('Dieser Kunde hat noch einen Wartungsvertrag. Zuerst den Vertrag beenden.');return}var w=wvWunsch(id);if(w&&isAdmin())setTimeout(function(){var k=rec(id);if(!k)delRec(w)},15000)},true);

/* ---------- Knöpfe, die manchmal nichts taten ---------- */
/* Protokoll: «Alle zeigen» ist nur antippbar, wenn gefiltert ist */
function protKnopf(){var b=$('[data-act="adm-prot-clear"]');if(b)b.disabled=!(S.admProtDate||S.admProtQ)}
var admProtHTMLV233=admProtHTML;admProtHTML=function(){return admProtHTMLV233.apply(this,arguments).replace('data-act="adm-prot-clear"','data-act="adm-prot-clear"'+(S.admProtDate||S.admProtQ?'':' disabled'))};
['input','change'].forEach(function(t){document.addEventListener(t,function(ev){var i=ev.target&&ev.target.id;if(i==='admProtDate'||i==='admProtQ')setTimeout(protKnopf,0)})});
/* Textvorlagen: leeres Feld, doppelter Text und «Standardtexte zurückholen», wenn es schon die Standardtexte sind: sagen statt schweigen */
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="vl-add"],[data-act="vl-reset"]');if(!b||b.disabled||!Auth.unlocked)return;var typ=b.dataset.typ,i=$('#vlNew'),t=i?i.value.trim():'',m='';
  if(b.dataset.act==='vl-add'){if(!t)m='Bitte einen Text eingeben.';else if(vorlagen(typ).indexOf(t)>=0)m='Steht schon in der Liste.'}
  else if(JSON.stringify(vorlagen(typ))===JSON.stringify((VORLAGEN_DEF||{})[typ]||[]))m='Das sind schon die Standardtexte.';
  if(!m)return;ev.preventDefault();ev.stopImmediatePropagation();toast(m);if(b.dataset.act==='vl-add'&&i)i.focus()},true);
/* «Telefon – Keine Nummer erfasst» sah aus wie ein Knopf: Jetzt ist es einer und führt zum Feld */
var kontaktHTMLV233=kontaktHTML;
kontaktHTML=function(k){var h=kontaktHTMLV233.apply(this,arguments);if(!k||!k.id||!h)return h;return h.replace('<span class="tlink none">'+I.call+'<span><small>Telefon</small>Keine Nummer erfasst</span></span>','<button type="button" class="tlink nrneu" data-act="k-nummer" data-id="'+esc(k.id)+'">'+I.call+'<span><small>Telefon</small>Nummer eintragen</span></button>')};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="k-nummer"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();var f=function(){return $('[data-kd="mobil"]')};if(!f()||S.view!=='kunde')go('kunde',{id:b.dataset.id});
  setTimeout(function(){var i=f();if(!i)return;faltZeigen(i);i.scrollIntoView({block:'center'});i.focus({preventScroll:true})},S.view==='kunde'?60:200)},true);
if(typeof SU_WORT==='object')SU_WORT['Briefanger']='Messenger, Chat, Nachricht, Sprachnotiz, schreiben, Breo, Funkbox';

/* ---------- 4. Server-Felder ---------- */
var srvSetupHTMLV233=srvSetupHTML;srvSetupHTML=function(){return srvSetupHTMLV233.apply(this,arguments).replace('<span><b>Abgleich über Server</b> · Zugangscode eintippen</span>','<span class="faltt">Über den eigenen Webspace abgleichen<small>Hier den Zugangscode vom Admin eingeben</small></span>')};
(function(){var st=document.createElement('style');st.textContent='.kmerk{margin:12px 0 8px;font-size:15px;line-height:1.45}.kmwort{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px}.kmwort button{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:6px 14px 6px 10px;border:1.5px solid var(--line-strong);border-radius:999px;background:var(--surface);color:var(--ink);font:inherit;font-size:14.5px;cursor:pointer}.kmwort svg{width:16px;height:16px;color:var(--accent)}[dir=rtl] .kmwort button{padding:6px 10px 6px 14px}'+
  '.kmvor{margin:10px 0 0;padding:14px 16px;border-radius:18px;background:var(--surface-2)}.kmvor>b{display:block;font-size:14px;color:var(--ink-2);margin:0 0 8px}#kmVorS{font-weight:600;margin:0 0 8px;overflow-wrap:anywhere}#kmVorB{white-space:pre-line;font-size:15px;line-height:1.5;overflow-wrap:anywhere}.kmvor mark{background:var(--accent-soft);color:var(--ink);border-radius:5px;padding:0 1px}.kmvor mark.falsch{background:var(--warn-soft);color:var(--warn)}'+
  '.tlink.nrneu{border:1.5px solid var(--accent);background:transparent;font:inherit;text-align:start;cursor:pointer}.uhrbtn{border-radius:999px;padding-inline:16px}button.uhrbtn.leer{border:1px solid var(--line-2,var(--line))}span.uhrbtn.leer{cursor:default;border:0;background:var(--surface-2)}'+
  '.nfbort{margin:18px 0 0;padding:14px 16px 16px;border-radius:18px;background:var(--surface-2)}.nfbort h3{margin:0 0 6px}.nfbort ul{margin:0 0 6px;overflow-wrap:anywhere}'+
  '.wvz{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px;padding:10px 0;border-bottom:1px solid var(--line)}.wvz:last-of-type{border-bottom:0}.wvt{flex:1 1 180px;min-width:0}.wvt b{display:block;overflow-wrap:anywhere}.wvt small{color:var(--ink-2);font-size:14px}';document.head.appendChild(st)})();
/* Spesen: Der Admin steht selber in der Auswahl. Sonst war sie leer (arbeitet er allein) oder zeigte jemand anderen als die Liste darunter */
try{var spesenTabV233=spesenTabHTML;spesenTabHTML=function(){var alt=spMitarbeiter;
  if(isAdmin())spMitarbeiter=function(){var L=alt.apply(this,arguments),me=Auth.user&&Auth.user.id,n=userName();try{n=anzeigeName(me,n)||n}catch(e){}if(me&&!L.some(function(x){return x.id===me}))L.unshift({id:me,name:n});return L};
  try{return spesenTabV233.apply(this,arguments)}finally{spMitarbeiter=alt}}}catch(e){console.warn(e)}

