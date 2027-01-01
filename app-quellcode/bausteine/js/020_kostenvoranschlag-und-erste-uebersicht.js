/* ---------- Kostenvoranschlag (verbindlich, im Auftrag) und Erste Übersicht (unverbindlich, ohne Auftrag) ----------
   Beide nutzen denselben Editor. Der KV liegt im Auftrag (a.kv), die Erste Übersicht ist ein eigener Datensatz
   ohne Auftragsnummer (kind 'uebersicht', Feld kv). Eine Erste Übersicht lässt sich später in einen Auftrag mit KV umwandeln. */
function replyMail(){var st=settings();return String((Auth.user&&Auth.user.sendMail)||st.antwortMail||st.email||'').trim()}
function kvHost(){if(S.view==='eu')return rec(S.id);return S.view==='einsatz'?auftragOf(E()):A()}
function isEU(h){return !!h&&h.kind==='uebersicht'}
var KV_ANTW={ausfuehrung:'Ausführung',verwertung:'Verwertung',rueckgabe:'Rückgabe',verzicht:'Verzicht'};
function kvAntwLabel(q,art){if(q==='ausfuehrung')return art==='bestellung'?'Bestellen':'Ausführung';if(q==='verzicht')return art==='bestellung'?'Nicht bestellen':'Nicht ausführen';return KV_ANTW[q]||q}
/* Antwortmöglichkeiten je nach Art: [Schlüssel, Titel, Text] */
function kvOptionen(art,g,versand,lg){
  var en=lg==='en',cred=g?(en?' The quotation fee will be credited against the labour costs.':t_(' Die Gebühr für den Kostenvoranschlag wird an den Arbeitsaufwand angerechnet.')):'',bill=g?(en?' The quotation fee will be invoiced.':t_(' Die Gebühr für den Kostenvoranschlag wird in Rechnung gestellt.')):'';
  if(art==='bestellung')return en?[['ausfuehrung','Order','Please order the goods as per the quotation.'+cred],['verzicht','Do not order','I will refrain from ordering for now.'+bill]]:
    [['ausfuehrung',t_('Bestellen'),t_('Bitte bestellen Sie die Ware gemäss Kostenvoranschlag.')+cred],['verzicht',t_('Nicht bestellen'),t_('Ich verzichte vorerst auf die Bestellung.')+bill]];
  if(art==='werkstatt')return en?[['ausfuehrung','Repair','Please carry out the repair as per the quotation.'+cred],['verwertung','Disposal','Please dispose of the device properly.'+bill],
      ['rueckgabe','Return','Please return the device to me unrepaired.'+bill+(versand==='abholung'?' I will collect it at the store.':' Shipping costs may apply for the return; they do not apply if you collect it.')]]:
    [['ausfuehrung',t_('Ausführung'),t_('Bitte führen Sie die Reparatur gemäss Kostenvoranschlag aus.')+cred],['verwertung',t_('Verwertung'),t_('Bitte entsorgen Sie das Gerät fachgerecht.')+bill],
      ['rueckgabe',t_('Rückgabe'),t_('Bitte geben Sie mir das Gerät unrepariert zurück.')+bill+(versand==='abholung'?t_(' Ich hole es im Geschäft ab.'):t_(' Für die Rücksendung können Versandkosten anfallen; bei Abholung im Geschäft entfallen sie.'))]];
  return en?[['ausfuehrung','Carry out','Please carry out the work as per the quotation.'+cred],['verzicht','Do not carry out','I will refrain from the work for now.'+bill]]:
    [['ausfuehrung',t_('Ausführung'),t_('Bitte führen Sie die Arbeiten gemäss Kostenvoranschlag aus.')+cred],['verzicht',t_('Nicht ausführen'),t_('Ich verzichte vorerst auf die Arbeiten.')+bill]];
}
/* Positionen des KV; alte KVs mit nur einem Betrag werden zu einer Position */
function kvPos(h){var kv=h.kv;if(!kv)return [];
  if(!Array.isArray(kv.positionen)){kv.positionen=[];var bt=num(kv.betrag);if(bt){kv.positionen.push({text:'Reparatur gemäss Befund (geschätzt)',menge:1,einheit:'Pauschal',preis:bt,mw:'inkl',unbekannt:false,src:'alt'})}}
  return kv.positionen}
function kvVersandZeile(h){var kv=h.kv||{};if(kv.versand!=='versand')return null;var p=String(kv.versandPreis==null?'':kv.versandPreis).trim();
  return {key:'kv:versand',text:'Versand / Rücksendung',menge:1,einheit:'Pauschal',preis:p?num(p):0,unbekannt:!p,mw:'leist'}}
function kvAnfahrtPos(h){return kvPos(h).filter(function(p){return p.kind==='anfahrt'})[0]||null}
function kvAlle(h){var z=kvPos(h).filter(function(p){return String(p.text||'').trim()}).map(function(p){return {text:p.text,menge:+p.menge||0,einheit:p.einheit||'Stk.',preis:+p.preis||0,unbekannt:!!p.unbekannt,mw:p.mw,kind:p.kind||''}});
  var v=kvVersandZeile(h);if(v)z.push(v);return z.concat(pauschaleAn(h,'kv')?pauschaleZeile(h):[])}
/* Bestellpauschale ist je Rechnung und je Kostenvoranschlag wählbar; Standard: weglassen (erscheint dann weder auf Rechnung noch im PDF) */
function pauschaleAn(a,kind){
  if(kind==='kv')return !!(a.kv&&a.kv.pauschale===true);
  if(typeof a.rePauschale==='boolean')return a.rePauschale;
  /* Rechnungen, die schon mit Pauschale angelegt wurden, behalten ihren Stand */
  return !!(a.rechnung&&a.rechnung.positionen&&a.rechnung.positionen.some(function(p){return p.key==='b:pauschale'}))}
function pauschaleSchalterHTML(a,kind){var p=pauschaleZeile(a);if(!p.length)return '';var an=pauschaleAn(a,kind);
  return '<div class="grp" style="margin:14px 0 0"><span class="lab">Bestellpauschale CHF '+esc(chf(p[0].preis))+'</span><span class="fhint">'+(kind==='kv'?'Nur bei „Verrechnen“ erscheint sie im Kostenvoranschlag und im PDF.':'Nur bei „Verrechnen“ erscheint sie auf Rechnung und PDF.')+'</span><div class="seg">'+
    [['ja','Verrechnen'],['nein','Weglassen']].map(function(o){return '<button type="button" data-act="pauschale-set" data-doc="'+kind+'" data-v="'+o[0]+'" aria-pressed="'+((o[0]==='ja')===an)+'">'+o[1]+'</button>'}).join('')+'</div></div>'}
/* Zeile in der Kostenaufstellung: Bestellpauschale wird aus der Bestellung übernommen (nicht editierbar) */
function pauschaleKvRow(h){var z=pauschaleZeile(h);if(!z.length||!pauschaleAn(h,'kv'))return '';return '<tr class="pos-sub"><td colspan="5"><i>Bestellpauschale (aus der Bestellung, wird übernommen)</i></td><td class="amt">'+rowAmtHTML(z[0])+'</td><td></td></tr>'}
/* Begründung: fester Standardtext auf dem PDF der Schlussrechnung */
function aufschlagTextDE(){return 'Wegen der bereits getätigten Leistungen konnten wir die Preisanpassung erst jetzt implementieren. Wir bitten um Ihr Verständnis.'}
function aufschlagTextEN(){return 'Due to the services already carried out, we were only able to implement the price adjustment now. We thank you for your understanding.'}
function aufschlagReNote(re,EN,lg){if(EN)return aufschlagTextEN();var t=aufschlagTextDE();try{return (lg&&lg!=='de'&&uiText(t,lg))||t}catch(e){return t}}
/* Materialaufschlag wählen: Stufen 1–10 %, 0 = aus (Standard) */
function aufschlagBlockHTML(a,ctx){
  var re=a.rechnung||{},p=Math.max(0,Math.min(10,Math.round(+re.aufschlagPct||0)));
  if(kvEntfaellt(a))return '<p class="hint" style="margin:12px 0 0">Bei Garantie oder Kulanz wird kein Materialaufschlag verrechnet.</p>';
  var bas=(re.positionen?totals({positionen:re.positionen}):totals({positionen:quellZeilen(a)})).matBasis;
  if(!(bas>0)&&!(p>0))return '';
  return '<div class="grp" style="margin:14px 0 0"><span class="lab">Materialaufschlag</span>'+
    '<span class="fhint">'+esc(aufschlagTextDE())+'</span>'+
    '<div class="actions" style="margin:8px 0 0"><button class="btn" data-act="aufschlag-step" data-d="-1" data-ctx="'+ctx+'"'+(p<=0?' disabled':'')+' aria-label="weniger">−</button>'+
    '<b style="min-width:72px;text-align:center;display:inline-block">'+(p>0?p+' %':'aus')+'</b>'+
    '<button class="btn" data-act="aufschlag-step" data-d="1" data-ctx="'+ctx+'"'+(p>=10?' disabled':'')+' aria-label="mehr">+</button></div>'+
    '<span class="fhint">Basis CHF '+chf(bas)+(p>0?' · Aufschlag CHF '+chf(rund2(bas*p/100)):'')+'</span></div>'}
/* In der Rechnungsmaske (nach der Bestellpauschale) */
function aufschlagSchalterHTML(a){return aufschlagBlockHTML(a,'rech')}
/* Bestätigter KV (Ausführung): Rechnungsentwurf anlegen; am Aufschlag ändert das nichts */
function kvAntwortRechnung(a,kvv){
  if(kvv==='ausfuehrung'){ensureRechnung(a);logEvent(a,'Rechnung vorbereitet, Kostenvoranschlag bestätigt');touch(a,{now:true})}
  if(a.rechnung&&a.rechnung.positionen)syncPositionen(a,false)}
/* Auftragsabschluss: Materialaufschlag wählen (Standard aus); die Begründung steht auf der Rechnung */
function closeAuftragDialog(a){var admin=isAdmin();
  var txt=admin?'Der Auftrag erscheint danach unter den Rechnungen, die noch verschickt werden müssen. Er lässt sich jederzeit wieder öffnen.':'Der Auftrag erscheint danach unter den Rechnungen, die noch verschickt werden müssen. Er lässt sich jederzeit wieder öffnen.';
  openDialog('<h2>Auftrag abschliessen?</h2><p>'+esc(txt)+'</p>'+aufschlagBlockHTML(a,'dlg')+'<div class="foot"><button class="btn" data-act="dlg-close">Zurück</button><button class="btn primary" data-act="a-close-ok">'+I.check+'Abschliessen</button></div>',{center:true})}
function kvTotals(h){return totals({positionen:kvEntfaellt(h)?[]:kvAlle(h),rabatt:0})}
/* Zeilen aus dem KV für die Schlussrechnung: Gebühr und Anrechnung zuerst, Versand, Anfahrt (falls kein Servicegang sie erfasst) */
/* KV-Gebühr (Adminbereich): gilt nur für Kostenvoranschläge. Verrechnet nur, wenn der KV abgelehnt wird; bei Ausführung kommt sie nicht in die Rechnung. Serviceaufträge (Reparatur vor Ort, Installation) haben zwei Werte, Stundenansatz A und B, wie im Servicegang gewählt. */
var KV_ART_LBL={reparatur:'Reparatur vor Ort',werkstatt:'Werkstattreparatur',installation:'Installation',bestellung:'Bestellung',anfrage:'Anfrage ohne Einsatz'};
/* Stundenansatz des Servicegangs: B, wenn er dem Ansatz B entspricht, sonst A */
/* Ansatz des Servicegangs als A oder B: gemerkt beim Wählen; ältere Servicegänge werden über den Betrag erkannt */
function ansatzKeyFor(v){var st=settings(),a0=(st.ansaetze||[])[0],a1=(st.ansaetze||[])[1];return (v!=null&&a1!=null&&+v===+a1&&+a1!==+a0)?'B':'A'}
function kvAnsatzKey(a){var key=null;einsaetzeOf(a).forEach(function(e){if(e.zeit&&e.zeit.ansatz)key=e.zeit.ansatzKey||ansatzKeyFor(e.zeit.ansatz)});return key||'A'}
/* Standardbetrag je Auftragsart; key nur für Serviceaufträge: 'A' oder 'B' */
/* Vor jeder Änderung eines Stundenansatzes: bisherige Servicegänge ohne gemerkten Ansatz mit A/B markieren */
function markAnsatzKeys(){recs('einsatz').forEach(function(e){if(e.zeit&&e.zeit.ansatz&&!e.zeit.ansatzKey){e.zeit.ansatzKey=ansatzKeyFor(e.zeit.ansatz);touch(e,{keepStatus:true})}})}
function kvGebArt(art,key){var st=settings();if(art==='reparatur'||art==='installation')return +(key==='B'?st.kvGebAnsatzB:st.kvGebAnsatzA)||0;if(art==='werkstatt')return +st.kvGebWerkstatt||0;if(art==='bestellung')return +st.kvGebBestellung||0;return +st.kvGebAnfrage||0}
function kvGebStd(a){var kv=(a&&a.kv)||{};return kvGebArt(auftragArt(a),kv.gebAnsatz||kvAnsatzKey(a))}
/* Wirksame KV-Gebühr: am KV gewählt oder beim Versand festgehalten; sonst der Standard. Schon versandte KV ohne Festhaltung bleiben ohne Gebühr. */
function kvGebuehrFuer(a){var kv=(a&&a.kv)||{};if(kv.gebuehr===0)return 0;if(kv.gebuehr>0)return +kv.gebuehr;if(kv.gesendetAt)return 0;return kvGebStd(a)}
function kvGebCardHTML(){var s=settings(),ans=s.ansaetze||[];
  function fld(k,l,v,step){return '<label class="fld"><span class="lab">'+l+'</span><input data-set="'+k+'" type="number" step="'+step+'" inputmode="decimal" value="'+esc(v)+'"></label>'}
  var S=[['ans0','Stundenansatz A (CHF pro Stunde)',ans[0]],['ans1','Stundenansatz B (CHF pro Stunde)',ans[1]]],
      F=[['kvGebAnsatzA','Reparatur vor Ort und Installation · bei Stundenansatz A (CHF)',s.kvGebAnsatzA],['kvGebAnsatzB','Reparatur vor Ort und Installation · bei Stundenansatz B (CHF)',s.kvGebAnsatzB],['kvGebWerkstatt','Werkstattreparatur (CHF)',s.kvGebWerkstatt],['kvGebBestellung','Bestellung (CHF)',s.kvGebBestellung],['kvGebAnfrage','Anfrage ohne Einsatz (CHF)',s.kvGebAnfrage]];
  return '<div class="card kvgeb"><h2>Preise und KV-Gebühr</h2>'+
    '<h3 class="sub3">Stundenansätze für die Arbeit</h3><p class="hint" style="margin:0 0 8px">Gilt für die Arbeitszeit der Servicegänge. Unabhängig von der KV-Gebühr.</p><div class="grid">'+S.map(function(x){return fld(x[0],x[1],x[2],'1')}).join('')+'</div>'+
    '<h3 class="sub3" style="margin-top:14px">KV-Gebühr</h3><p class="hint" style="margin:0 0 8px">Gebühr für einen Kostenvoranschlag, 0 = keine.'+qh('Nur für Kostenvoranschläge, CHF inkl. MWST, 0 = keine. Die Gebühr wird verrechnet; bei Ausführung zählt sie voll an den Arbeitsaufwand, bei Ablehnung bleibt sie verrechnet.')+'</p><div class="grid">'+F.map(function(x){return fld(x[0],x[1],x[2],'5')}).join('')+'</div></div>'}
function kvZeilen(a){var kv=a.kv,out=[];if(!kv||kvEntfaellt(a))return out;
  if(kv.antwort){var g=kvGebuehrFuer(a);if(g>0){out.push({key:'kv:fee',text:'Gebühr Kostenvoranschlag',menge:1,einheit:'Pauschal',preis:g,unbekannt:false,mw:'leist'});if(kv.antwort==='ausfuehrung')out.push({key:'kv:anrech',text:'Anrechnung Gebühr Kostenvoranschlag an den Arbeitsaufwand',menge:1,einheit:'Pauschal',preis:-g,unbekannt:false,mw:'leist'})}}
  var v=kvVersandZeile(a);if(v&&kv.antwort!=='verwertung'&&kv.antwort!=='verzicht')out.push(v);
  var af=kvAnfahrtPos(a);
  if(af&&kv.antwort==='ausfuehrung'&&!einsaetzeOf(a).some(function(e){return e.zeit&&(e.zeit.anfahrtMin>0||(e.zeit.anf&&!e.zeit.anf.keine))}))out.push({key:'kv:anfahrt',text:af.text,menge:+af.menge||0,einheit:af.einheit||'h',preis:+af.preis||0,unbekannt:false,mw:'leist'});
  return out}
/* Textvorlagen für „Befund und Umfang“ (KV und Erste Übersicht) und für E-Mails; werden abgeglichen */
var VORLAGEN_DEF={
  kv:['Gerät in der Werkstatt geprüft, Fehler eingegrenzt. Nach Ihrer Bestätigung reparieren wir wie unten aufgeführt.',
    'Gerät defekt, das betroffene Bauteil muss ersetzt werden. Übrige Funktionen in Ordnung.',
    'Lieferung vollständig und unbeschädigt. Nach Ihrer Bestätigung liefern und installieren wir.',
    'Nach Ihrer Bestätigung fragen wir die Ware bei unseren Lieferanten an.',
    'Bitte bestätigen Sie den Kostenvoranschlag. Nach Eingang der Zahlung bestellen wir die Ware.',
    'Ersatzteile nicht erhältlich.',
    'Eine Reparatur ist leider nicht möglich.'],
  eu:['Diese Übersicht beruht auf Ihren Angaben und ist unverbindlich.',
    'Die genauen Kosten nennen wir nach der Prüfung des Geräts, auf Wunsch mit verbindlichem Kostenvoranschlag.',
    'Richtpreise. Verfügbarkeit und Lieferfrist klären wir bei Ihrer Bestellung.',
    'Ersatzteile nicht erhältlich.',
    'Eine Reparatur ist leider nicht möglich.'],
  mail:['Vielen Dank für Ihre Nachricht. Wir kümmern uns darum und melden uns in den nächsten Tagen bei Ihnen.',
    'Gerne bestätigen wir Ihnen den vereinbarten Termin.',
    'Anbei erhalten Sie die gewünschten Unterlagen.'],
  befund:['Gerät geprüft, Fehler eingegrenzt.','Defektes Bauteil festgestellt und ersetzt.','Kein Fehler feststellbar, Funktion geprüft.','Verschleissteil ersetzt.','Software-/Firmware-Problem behoben.','Ersatzteile nicht erhältlich.','Eine Reparatur ist leider nicht möglich.'],
  arbeiten:['Gerät gereinigt und geprüft.','Software aktualisiert.','Reparatur ausgeführt und Funktion getestet.','Einstellungen kontrolliert und optimiert.','Verbindung und Quellen geprüft.']};
/* Zeichenlimit für wählbare Vorlagen (B4): kurz halten, damit auf dem PDF Platz für einen eigenen Satz bleibt */
var VL_MAX={befund:90,arbeiten:90};
/* Versandkosten nach Gewicht (C5): Stufen „bis kg : CHF“, im Adminprofil anpassbar (Post kann Preise ändern) */
var VERSAND_DEF=[{kg:2,chf:15},{kg:10,chf:18},{kg:30,chf:26}];
function versandTiers(){var t=settings().versandTiers;return (Array.isArray(t)&&t.length)?t:VERSAND_DEF.slice()}
function versandPreis(kg){var t=versandTiers().slice().sort(function(a,b){return a.kg-b.kg});for(var i=0;i<t.length;i++){if(kg<=t[i].kg)return t[i].chf}return t.length?t[t.length-1].chf:15}
function versandTiersText(){return versandTiers().map(function(t){return 'bis '+t.kg+' kg : CHF '+t.chf}).join('\n')}
function versandTiersParse(s){var out=[];String(s||'').split('\n').forEach(function(ln){var m=ln.match(/(\d+(?:[.,]\d+)?)\s*kg\s*[:=]?\s*(?:CHF)?\s*(\d+(?:[.,]\d+)?)/i);if(m)out.push({kg:+m[1].replace(',','.'),chf:+m[2].replace(',','.')})});return out.sort(function(a,b){return a.kg-b.kg})}
function vorlagenRec(){var r=Store.cases.get('vorlagen');return r&&!r.deleted?r:null}
function vorlagen(typ){var r=vorlagenRec();if(r&&Array.isArray(r[typ]))return r[typ];var d=(VORLAGEN_DEF[typ]||[]).slice(),b=String(typ).split('_')[0];
  if(typ!==b&&r&&Array.isArray(r[b])&&VORLAGEN_DEF[b])r[b].forEach(function(t){if(VORLAGEN_DEF[b].indexOf(t)<0&&d.indexOf(t)<0)d.push(t)});return d}
function vorlagenSave(typ,list){var r=vorlagenRec();if(!r){r={id:'vorlagen',kind:'vorlagen',createdAt:Date.now()};Store.cases.set('vorlagen',r)}r[typ]=list;touch(r,{now:true})}
function versandRechner(){
  var t=versandTiers().slice().sort(function(a,b){return a.kg-b.kg});
  openDialog('<h2>Versand nach Gewicht</h2><p class="hint" style="margin:0 0 10px">Gewicht eingeben; der Preis stellt sich nach den Stufen ein. Nur kleine und mittlere Pakete (Post). '+(isAdmin()?'Stufen anpassen: Admin › Rechnungswesen › Fristen und Gebühren.':'Stufen legt der Admin fest.')+'</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Gewicht (kg)</span><input id="vsKg" type="number" step="0.1" inputmode="decimal" value="1" placeholder="z. B. 1.5"></label>'+
    '<label class="fld"><span class="lab">Abmessungen (optional)</span><input id="vsDim" placeholder="z. B. 40×30×20 cm"></label></div>'+
    '<div class="tot" style="margin:10px 0"><span>Versandkosten</span><b id="vsOut">CHF '+chf(versandPreis(1))+'</b></div>'+
    '<p class="fhint">Stufen: '+esc(t.map(function(x){return 'bis '+x.kg+' kg CHF '+x.chf}).join(' · '))+'</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="vs-add">Als Kostenpunkt übernehmen</button></div>',{wide:true});
  var inp=$('#vsKg'),out=$('#vsOut');if(inp&&out)inp.addEventListener('input',function(){var kg=num(inp.value)||0;out.textContent='CHF '+chf(versandPreis(kg))});
}
function formVorlageHTML(typ,target){typ=vlKey(typ);var lab=typ.indexOf('befund')===0?'Befund':'Arbeiten',n=vorlagen(typ).length;
  return '<div class="actions" style="margin:2px 0 8px"><button type="button" class="btn" data-act="vl-pick" data-typ="'+typ+'" data-t="'+esc(target)+'">'+I.doc+'Vorlagen '+lab+(n?' ('+n+')':'')+'</button></div>';}
var VLPICK=null;
function vorlagePicker(typ,target){
  typ=vlKey(typ);VLPICK={typ:typ,target:target,key:String(target).replace(/^in-/,'')};
  var lab=typ.indexOf('befund')===0?'Befund':'Arbeiten',e=E(),val=(e&&e.f&&e.f[VLPICK.key])||'',list=vorlagen(typ);
  var ov=document.getElementById('vlpick');if(ov)ov.remove();
  ov=document.createElement('div');ov.className='vlpick';ov.id='vlpick';
  ov.innerHTML='<div class="vlp-bar"><span class="vlp-ttl">Vorlagen '+esc(lab)+'</span><button class="vlp-x" data-act="vlpick-done" aria-label="Fertig">'+I.check+'</button></div>'+
    '<div class="vlp-list" id="vlpList">'+(list.length?list.map(function(t,i){return '<button type="button" class="vlp-item" data-act="vlpick-add" data-i="'+i+'">'+esc(t)+'</button>'}).join(''):'<div class="emptyline">Noch keine Vorlagen.</div>')+(isAdmin()?'<button type="button" class="vlp-manage" data-act="vl-manage" data-typ="'+typ+'">'+I.sliders+'Vorlagen verwalten</button>':'')+'</div>'+
    '<div class="vlp-foot"><label class="lab" for="vlpTa">'+esc(lab)+'</label><textarea id="vlpTa" rows="5" placeholder="Hier steht der Text. Oben antippen zum Einfügen.">'+esc(val)+'</textarea></div>';
  document.body.appendChild(ov);
  var ta=$('#vlpTa');if(ta){ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}
}
function vlpickClose(save){var ov=document.getElementById('vlpick'),ta=$('#vlpTa'),e=E();
  if(save&&ta&&e){e.f=e.f||{};e.f[VLPICK.key]=ta.value;touch(e)}
  if(ov)ov.remove();VLPICK=null;if(save)renderSection(true);
}
function vorlageSelHTML(typ,target){var l=vorlagen(typ);
  return '<div class="vlrow"><select data-vorlage="'+typ+'" data-vt="'+target+'" aria-label="Textvorlage einfügen"><option value="">Textvorlage einfügen …</option>'+l.map(function(t,i){return '<option value="'+i+'">'+esc(t.length>90?t.slice(0,88)+' …':t)+'</option>'}).join('')+'</select>'+
    '<button type="button" class="btn sm" data-act="vl-save" data-typ="'+typ+'" data-t="'+target+'">Als Vorlage speichern</button><button type="button" class="btn sm" data-act="vl-manage" data-typ="'+typ+'">Vorlagen verwalten</button></div>'}
function vorlagenDialog(typ){var l=vorlagen(typ),nm={kv:'Kostenvoranschlag',eu:'Erste Übersicht',mail:'E-Mails',befund:'Befund',arbeiten:'Ausgeführte Arbeiten'}[typ]||VL_NAME[typ]||typ,mx=VL_MAX[typ];
  openDialog('<h2>Textvorlagen '+esc(nm)+'</h2><p>Vorlagen gelten für alle Benutzer und werden abgeglichen. Antippen von × entfernt eine Vorlage.'+(mx?' Max. '+mx+' Zeichen, damit auf dem Formular Platz für einen eigenen Zusatz bleibt.':'')+'</p>'+
    (l.length?l.map(function(t,i){return '<div class="erow"><span class="t"><span>'+esc(t)+'</span></span><button class="chip wegb" data-act="vl-del" data-typ="'+typ+'" data-i="'+i+'" aria-label="Vorlage entfernen">'+I.trash+'</button></div>'}).join(''):'<div class="emptyline">Keine Vorlagen.</div>')+
    '<div class="fld" style="margin-top:12px"><label class="lab" for="vlNew">Neue Vorlage</label><textarea id="vlNew" rows="3"'+(mx?' maxlength="'+mx+'"':'')+'></textarea></div>'+
    '<div class="foot"><button class="btn" data-act="vorlagen-open">Alle Rubriken</button><button class="btn" data-act="vl-reset" data-typ="'+typ+'">Standardtexte zurückholen</button><button class="btn" data-act="dlg-close">Schliessen</button><button class="btn primary" data-act="vl-add" data-typ="'+typ+'">Hinzufügen</button></div>',{wide:true})}
/* Editor (KV und Erste Übersicht) */
function kalkHTML(h){return kalkHTMLBasis(h)}
function kalkHTMLBasis(h){if(kvEntfaellt(h))return kvFallHTML(h);
  var eu=isEU(h),kv=h.kv||{},st=settings(),gs=st.kvGebuehren||[120,160],ant=kv.antwort||'',pos=kvPos(h),on=!!(kv.gebuehr!=null||pos.length),art=eu?(h.art||'reparatur'):auftragArt(h),noAnf=art==='werkstatt'||(art==='bestellung'&&!(function(){try{return anfPausch(eu?rec(h.kundeId):kundeOf(h),true)}catch(x){return null}})());
  var hd='';
  if(!eu){hd='<div class="card" id="kvCard"><h2>Kostenvoranschlag '+(ant?'<span class="pill '+(ant==='ausfuehrung'?'ok':'gold')+'">'+esc(kvAntwLabel(ant,art))+'</span>':(on?'<span class="pill">Antwort offen</span>':''))+'</h2>'+
    '<p class="hint" style="margin:0 0 10px">'+(kvOhneSg(h)?'Verbindlich. Ablauf: 1 Gebühr · 2 Umfang und Kosten · 3 PDF senden · 4 Antwort eintragen.':'Verbindlich. Ablauf: 1 Gebühr · 2 Befund und Kosten · 3 PDF senden · 4 Antwort eintragen.')+qh('Eine unverbindliche Schätzung ohne Auftrag erstellst du im Menü ⋯ unter «Erste Übersicht».')+'</p>'+
    (function(){var ser=(art==='reparatur'||art==='installation'),geb=kvGebuehrFuer(h),A=kvGebArt(art,'A'),B=kvGebArt(art,'B'),key=kv.gebAnsatz||kvAnsatzKey(h),sent=!!kv.gesendetAt,sel,btn=[];
  if(geb===0)sel='0';
  else if(sent)sel=ser?(B!==A&&geb===B?'B':(geb===A?'A':'keep')):(geb===A?'std':'keep');
  else sel=ser?(key==='B'&&B!==A?'B':'A'):'std';
  if(ser){if(A>0)btn.push({v:'A',l:'CHF '+A+(A!==B?' · Ansatz A':'')});if(B>0&&B!==A)btn.push({v:'B',l:'CHF '+B+' · Ansatz B'})}else if(A>0)btn.push({v:'std',l:'CHF '+A+' (Standard)'});
  if(sel==='keep')btn.push({v:'keep',l:'CHF '+geb+' (festgehalten)'});
  var hint=sent?'Beim Versand festgehalten: '+(geb>0?'CHF '+geb:'keine Gebühr'):(ser?(einsaetzeOf(h).some(function(e){return e.zeit&&e.zeit.ansatz})?'Vorausgewählt: Stundenansatz '+key+' des Servicegangs.':kvOhneSg(h)?'Vorausgewählt: Stundenansatz A.':'Vorausgewählt: Stundenansatz A, bis ein Servicegang einen Ansatz hat.'):'Standard für '+KV_ART_LBL[art]+': '+(A>0?'CHF '+A:'keine Gebühr')+' (im Adminbereich änderbar).');
  if(!btn.length)return '<span class="lab">Gebühr für den Kostenvoranschlag</span><p class="hint" style="margin:2px 0 12px"><b>Ohne Gebühr</b>'+(isAdmin()?'<span class="notr"> · </span><span>Später ändern: Admin › Rechnungswesen › Preise.</span>':'')+'</p>';
  return '<div class="fld"><span class="lab">Gebühr für den Kostenvoranschlag</span><div class="seg">'+btn.map(function(x){return '<button type="button" data-act="kv-fee" data-v="'+x.v+'" aria-pressed="'+(sel===x.v)+'">'+x.l+'</button>'}).join('')+'<button type="button" data-act="kv-fee" data-v="0" aria-pressed="'+(sel==='0')+'">Ohne Gebühr</button></div></div><p class="fhint" style="display:block;margin:-6px 0 14px">Wird bei Ausführung angerechnet.'+qh(hint+' Wird verrechnet und bei Ausführung vollständig an den Arbeitsaufwand angerechnet. Inklusive MWST.')+'</p>'})()}
  else hd='<div class="card" id="kvCard"><h2>Kostenschätzung</h2>';
  hd+='<label class="fld"><span class="lab">'+(art==='bestellung'?'Umfang der Bestellung':kvOhneSg(h)?'Umfang':'Befund und Umfang')+'</span>'+vorlageSelHTML(eu?'eu':'kv','befund')+'<textarea data-kvk="befund" rows="3" placeholder="'+(kvOhneSg(h)?'':eu?'z. B. Laut Ihren Angaben schaltet das Gerät nicht mehr ein.':'z. B. Netzteil defekt, Austausch nötig. Übrige Funktionen in Ordnung.')+'">'+esc(kv.befund||'')+'</textarea><span class="fhint">Zwei Sätze genügen. Steht so auf dem PDF.</span></label>';
  hd+='<h3 class="sub3">Kostenaufstellung</h3><p class="hint" style="margin:0 0 8px">'+esc(MWST_ERKL)+(eu||kvOhneSg(h)?'':' „Aus Auftrag übernehmen“ holt Material der Servicegänge.')+' „Preis offen“ zählt nicht ins Total.</p>'+
    '<div class="tablewrap"><table class="mini pos p7"><thead><tr><th>Beschreibung</th><th>MWST</th><th>Menge</th><th>Einheit</th><th>Preis CHF</th><th style="text-align:right">Betrag</th><th></th></tr></thead><tbody>'+
    (pos.length?pos.map(function(p,i){return '<tr><td data-l="Position '+(i+1)+'"><input data-kvp="'+i+'" data-kvf="text" value="'+esc(posZeig(p))+'" placeholder="z. B. Ersatzteil"></td>'+
      '<td data-l="MWST" style="width:150px">'+mwSelHTML('data-kvp="'+i+'" data-kvf="mw"',p)+'</td>'+
      '<td class="num" data-l="Menge" style="width:68px"><input data-kvp="'+i+'" data-kvf="menge" inputmode="decimal" value="'+esc(String(p.menge==null?1:p.menge).replace('.',DZ()))+'"></td>'+
      '<td data-l="Einheit" style="width:78px"><input data-kvp="'+i+'" data-kvf="einheit" value="'+esc(uiWort(p.einheit||''))+'"></td><td class="num" data-l="Preis CHF" style="width:96px"><input data-kvp="'+i+'" data-kvf="preis" inputmode="decimal" value="'+(p.unbekannt?'':esc(geldFeld(p.preis)))+'" placeholder="'+(p.unbekannt?'offen':'')+'"'+(p.unbekannt?' disabled':'')+'></td>'+
      '<td class="amt" id="kvb-'+i+'" data-l="Betrag" style="width:92px">'+rowAmtHTML(p)+'</td>'+
      '<td class="unk"><button class="chip pchip" data-act="kvp-unk" data-i="'+i+'" aria-pressed="'+!!p.unbekannt+'">Preis offen</button> <button class="chip wegb" data-act="kvp-del" data-i="'+i+'" aria-label="Position entfernen">'+I.trash+'</button></td></tr>'}).join(''):
      '<tr><td colspan="7" class="hint empty1" style="padding:10px 0">Noch keine Positionen.</td></tr>')+pauschaleKvRow(h)+'</tbody></table></div>'+
    '<div class="actions">'+(eu||kvOhneSg(h)&&!braucht('bestell')?'':'<button class="btn" data-act="kv-import">'+I.sync+'Aus Auftrag übernehmen</button>')+''+(braucht('katalog')?'<button class="btn" data-act="kat-open" data-k="kv">'+I.table+'Aus Katalog</button>':'')+'<button class="btn" data-act="kv-arbeit">'+I.plus+'Arbeitszeit schätzen</button>'+
      (noAnf||kvOhneSg(h)?'':'<button class="btn" data-act="kv-anfahrt">'+I.pin+'Anfahrt</button>')+'<button class="btn" data-act="kvp-add">'+I.plus+'Position</button></div>'+
    pauschaleSchalterHTML(h,'kv')+(!eu&&!kv.versand?kvPaketHinweisHTML(h):'<div class="grp" style="margin:18px 0 0"><span class="lab">Versand</span><span class="fhint">Bei Abholung oder Übergabe vor Ort entfallen die Versandkosten, auch in der Schlussrechnung.</span><div class="seg">'+
      [['versand','Versand / Rücksendung'],['abholung','Abholung im Geschäft / vor Ort']].map(function(o){return '<button type="button" data-act="kv-versand" data-v="'+o[0]+'" aria-pressed="'+(kv.versand===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'+
      (kv.versand==='versand'?'<label class="fld" style="max-width:260px"><span class="lab">Versandkosten CHF (inkl. MWST)</span><input data-kvk="versandPreis" inputmode="decimal" value="'+esc(kv.versandPreis==null?'':String(kv.versandPreis))+'" placeholder="offen"><span class="fhint">Erscheint als Leistung und in der Schlussrechnung.</span></label>':'')+'</div>')+
    '<div class="tot" id="kvTot" style="margin-top:16px">'+kvTotHTML(h)+'</div>'+
    '<div class="actions" style="margin-top:16px"><button class="btn primary" data-act="doc-make" data-typ="'+(eu?'eu':'kv')+'"'+(on?'':' disabled')+'>'+I.pdf+(eu?'Erste Übersicht als PDF':'KV als PDF')+'</button><button class="btn" data-act="kv-mail"'+(on?'':' disabled')+'>'+I.mail+'Per E-Mail mit PDF senden</button></div>';
  if(!eu){var rm=replyMail();
    hd+='<p class="hint" style="margin:8px 0 0">'+(rm?'Die Antwort-Links im PDF öffnen eine E-Mail an <b>'+esc(rm)+'</b>.':'<span style="color:var(--warn)">Im Profil ist noch keine E-Mail-Adresse hinterlegt. Ohne sie enthält das PDF keine Antwort-Links.</span>')+' <button class="linkbtn inline" data-act="profil">Im Profil ändern</button></p>'+
      '<p class="lab" style="margin:16px 0 4px">Antwort des Kunden</p><div class="actions">'+aufDe(function(){return kvOptionen(art,1,kv.versand)}).map(function(o){return '<button class="btn'+(ant===o[0]?' primary':'')+'" data-act="kv-antw" data-v="'+o[0]+'"'+(on?'':' disabled')+'>'+esc(o[1])+'</button>'}).join('')+(ant?'<button class="btn" data-act="kv-antw" data-v="">Zurücksetzen</button>':'')+'</div>'}
  return hd+'</div>';
}
function kvTotHTML(h){var kv=h.kv||{},t=kvTotals(h),g=isEU(h)?0:kvGebuehrFuer(h);
  return totHTML(t,{label:isEU(h)?'Geschätztes Total':'Total',pre:g?'<span class="tinfo">Gebühr Kostenvoranschlag, bei Ausführung an den Arbeitsaufwand angerechnet (nicht im Total)</span><b class="tinfo">'+chf(g)+'</b>':''})}
function kvHTML(a){return kalkHTML(a)}
function updKvTotals(){var h=kvHost();if(!h||!h.kv)return;kvPos(h).forEach(function(p,i){var c=$('#kvb-'+i);if(c)c.innerHTML=rowAmtHTML(p)});var el=$('#kvTot');if(el)el.innerHTML=kvTotHTML(h)}
/* Bestellung und Material der Servicegänge in den KV übernehmen (ohne Doppel) */
function kvImport(a){a.kv=a.kv||{};var pos=kvPos(a),have={},n=0;pos.forEach(function(p){if(p.src)have[p.src]=p});
  var src=bestellZeilen(a);einsaetzeOf(a).forEach(function(e){kostenZeilen(e).forEach(function(z){if(/:(m|z)\d+$/.test(z.key))src.push(z)})});
  src.forEach(function(z){var p=have[z.key];if(p){if(!p.edited){p.text=z.text;p.menge=z.menge;p.einheit=z.einheit;p.preis=z.preis;p.unbekannt=z.unbekannt;p.mw=z.mw}}
    else{pos.push({text:z.text,menge:z.menge,einheit:z.einheit,preis:z.preis,unbekannt:z.unbekannt,mw:z.mw,src:z.key});n++}});
  touch(a);stay();toast(n?n+(n===1?' Position übernommen':' Positionen übernommen'):(src.length?'Alles schon übernommen':kvOhneSg(a)?'Nichts zu übernehmen. Zuerst eine Bestellung erfassen.':'Nichts zu übernehmen. Zuerst eine Bestellung oder Material im Servicegang erfassen.'))}
/* Anfahrt im KV: Fahrzeit wählen, Betrag nach Einstellungen (Ansatz pro Stunde, Rundung). Wird später in den Servicegang und die Rechnung übernommen. */
function anfRund(){var st=settings();return st.rundungAnfahrt>=60?'Stunde':st.rundungAnfahrt+' Minuten'}
function kvAnfahrtDialog(){var h=kvHost(),ex=kvAnfahrtPos(h),cur=ex&&ex.anfahrtMin!=null?ex.anfahrtMin:30,st=settings();
  var hs='',ms='';for(var i=0;i<=6;i++)hs+='<option value="'+i+'"'+(Math.floor(cur/60)===i?' selected':'')+'>'+i+' h</option>';for(var m=0;m<60;m+=5)ms+='<option value="'+m+'"'+(cur%60===m?' selected':'')+'>'+pad2(m)+' min</option>';
  openDialog('<h2>Anfahrt</h2><p>Fahrzeit für Hin- und Rückweg wählen. Verrechnet werden CHF '+esc(String(st.anfahrtProH))+' pro Stunde, je angebrochene '+anfRund()+'. Der Betrag ist eine Leistung inkl. MWST. Er wird beim Servicegang vorgeschlagen und gelangt so automatisch in die Schlussrechnung.</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Stunden</span><select id="afH">'+hs+'</select></label><label class="fld"><span class="lab">Minuten</span><select id="afM">'+ms+'</select></label></div>'+
    '<div class="tot" id="afRes"></div>'+kvAnfPauschHTML(h)+'<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button>'+(ex?'<button class="btn danger" data-act="kv-anfahrt-del">'+I.trash+'Entfernen</button>':'')+'<button class="btn primary" data-act="kv-anfahrt-ok">Übernehmen</button></div>',{center:true});
  afCalc()}
function afMin(){return (+($('#afH')||{}).value||0)*60+(+($('#afM')||{}).value||0)}
function afCalc(){var el=$('#afRes');if(!el)return;var st=settings(),min=afMin(),h=rundeH(min,st.rundungAnfahrt);el.innerHTML='<span>Fahrzeit</span><b>'+fmtHM(min)+' h</b><span>Verrechnet</span><b>'+String(h).replace('.',DZ())+' h × CHF '+chf(st.anfahrtProH)+'</b><span class="big">Anfahrt</span><b class="big">CHF '+chf(h*st.anfahrtProH)+'</b>'}
function kvAnfahrtOk(){var h=kvHost();if(!h)return;h.kv=h.kv||{};var st=settings(),min=afMin(),hh=rundeH(min,st.rundungAnfahrt),ex=kvAnfahrtPos(h);
  if(!min){toast('Bitte eine Fahrzeit wählen.');return}
  var p=ex||{kind:'anfahrt',edited:true};p.text='Anfahrt (Fahrzeit '+fmtHM(min)+' h)';p.menge=hh;p.einheit='h';p.preis=st.anfahrtProH;p.mw='leist';p.anfahrtMin=min;p.unbekannt=false;
  if(!ex)kvPos(h).push(p);touch(h);closeDialog();stay();toast('Anfahrt übernommen')}
/* Vorschlag für Servicegänge: Anfahrt aus dem KV, solange der Servicegang selbst keine hat */
function kvAnfahrtMin(a){var p=a&&a.kv?kvAnfahrtPos(a):null;return p&&p.anfahrtMin?p.anfahrtMin:null}
/* ---------- Erste Übersicht ---------- */
var EU_ERKL='Die Erste Übersicht ist lediglich ein Mittel, einem Kunden schnell und ohne Umwege eine erste unverbindliche Kostenschätzung zukommen zu lassen. Sie ist kein Auftrag, hat keine Auftragsnummer und ist für beide Seiten unverbindlich. Der Kunde meldet sich bei Interesse selbst per Mail oder Telefon. Daraus lässt sich später ein Auftrag mit verbindlichem Kostenvoranschlag machen.';
var EU_ART=[['reparatur','Serviceeinsatz vor Ort'],['werkstatt','Werkstattreparatur'],['installation','Installation'],['bestellung','Bestellung']];
function euNew(kundeId,art,von){var h=newRec('uebersicht',{kundeId:kundeId||null,art:art||'reparatur',kv:{befund:'',positionen:[],versand:null},docs:[],mails:[],status:'entwurf'});
  if(von&&von.kv){h.kv.befund=von.kv.befund||'';h.kv.positionen=clone(kvPos(von));h.kv.versand=von.kv.versand||null;h.kv.versandPreis=von.kv.versandPreis;touch(h)}return h}
function euStatus(h){if(h.convertedTo)return {t:'In Auftrag umgewandelt',c:'ok'};if((h.mails||[]).length)return {t:'Gesendet '+fmtStamp(h.mails[h.mails.length-1].at).split(',')[0],c:'gold'};if(aktiveDocs(h).length)return {t:'PDF erstellt',c:'gold'};return {t:'Entwurf',c:''}}
function euRow(h){var k=kundeOf(h),s=euStatus(h),t=kvTotals(h);
  return '<button class="orow" data-act="open-eu" data-id="'+h.id+'"><span class="who">'+esc(kShort(k))+'</span><span class="meta">Erste Übersicht · '+esc((artWahl(EU_ART,h.art).filter(function(x){return x[0]===h.art})[0]||[0,''])[1])+' · erstellt '+esc(fmtStamp(h.createdAt).split(',')[0])+(h.createdByName?' von '+esc(h.createdByName):'')+'</span>'+
    '<span class="meta">'+esc(String((h.kv&&h.kv.befund)||'').slice(0,90))+'</span><span class="side"><span class="pill '+s.c+'">'+esc(s.t)+'</span>'+(t.total?'<span class="pill">CHF '+chf(t.total)+'</span>':'')+'</span></button>'}
function euListHTML(){var list=recs('uebersicht').sort(function(x,y){return (y.updatedAt||0)-(x.updatedAt||0)}),offen=list.filter(function(h){return !h.convertedTo}),um=list.filter(function(h){return h.convertedTo});
  return '<p class="hint" style="margin:0 0 12px">'+esc(EU_ERKL)+'</p><div class="listhead"><span class="hint">'+offen.length+' offen</span><span class="lhbtns"><button class="btn sm" data-act="nf-kind" data-k="eu">'+I.plus+'Erste Übersicht erstellen</button></span></div>'+
    (offen.length?offen.map(euRow).join(''):'<div class="emptyline">Keine offenen Ersten Übersichten.</div>')+
    (um.length?dsec('In Auftrag umgewandelt',um.length,um.slice(0,15).map(euRow).join('')):'')}
function renderEU(){
  var h=rec(S.id),k=kundeOf(h),s=euStatus(h),a2=h.convertedTo?rec(h.convertedTo):null;
  var body='<p><button class="btn" data-act="eu-zurueck">‹ Zurück zu den Aufträgen</button></p><div class="cols2"><div><div class="card note-eu"><h2>Erste Übersicht <span class="pill '+s.c+'">'+esc(s.t)+'</span></h2><p class="hint" style="margin:0">'+esc(EU_ERKL)+'</p></div>'+
    '<div class="card"><h2><span>'+esc(kName(k)||'Kunde fehlt')+'</span></h2>'+(k?'<div class="contact">'+kontaktHTML(k)+'</div>':'<div class="note warn">Noch kein Kunde zugeordnet. Für das PDF braucht es Name und Adresse.</div>')+
      '<div class="actions"><button class="btn" data-act="a-kunde-wechseln">'+(k?'Anderen Kunden zuordnen':'Kunden zuordnen')+'</button></div></div>'+
    '<div class="card"><div class="grid" style="margin:0"><label class="fld"><span class="lab">Worum geht es?</span><select data-euk="art">'+artWahl(EU_ART,h.art).map(function(o){return '<option value="'+o[0]+'"'+(h.art===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+langSegHTML(h)+'</div></div>'+
    kalkHTML(h)+'</div><div>'+
    '<div class="card"><h2>Weiter</h2>'+(a2?'<p>Umgewandelt am '+esc(fmtStamp(h.convertedAt))+' in Auftrag '+esc(a2.nr||'ohne Nr.')+'.</p><div class="actions"><button class="btn primary" data-act="open-a" data-id="'+a2.id+'">Zum Auftrag</button></div>':
      '<p class="hint" style="margin:0 0 10px">Will der Kunde weiter, wird daraus ein Auftrag.'+qh('Will der Kunde weiterfahren, wird daraus ein Auftrag. Mit Kostenvoranschlag kommen Befund und Positionen mit.')+'</p><div class="actions"><button class="btn primary" data-act="eu-convert" data-kv="1">Auftrag mit Kostenvoranschlag erstellen</button><button class="btn" data-act="eu-convert" data-kv="0">Nur Auftrag erstellen</button></div>')+'</div>'+
    docsHTML(h)+'</div></div>';
  var right='<button class="iconbtn" data-act="eu-menu" aria-label="Weitere Aktionen">'+I.more+'</button>';
  $('#app').innerHTML=shellHTML({bar:subBar('Erste Übersicht · '+esc(kShort(k)),esc(fmtStamp(h.createdAt).split(',')[0]),right),body:'<div class="page wide">'+body+'</div>'});
}
function euConvert(h,withKv){var k=kundeOf(h);if(!k){toast('Bitte zuerst einen Kunden zuordnen.');return}
  var a=newRec('auftrag',{id:folgeFest('u',h.id),nr:'',kundeId:k.id,art:h.art||'reparatur',status:'offen',docs:[],quelleEu:h.id,lang:h.lang||null});
  var bef=String((h.kv&&h.kv.befund)||'').trim();
  if(withKv){a.kv={befund:bef,positionen:clone(kvPos(h)).map(function(p){p.edited=true;return p}),versand:(h.kv||{}).versand||null,versandPreis:(h.kv||{}).versandPreis}}
  else{a.anfrage={text:'Aus Erster Übersicht vom '+fmtDate(isoOf(h.createdAt))+(bef?': '+bef:''),at:Date.now(),von:userName(),quelle:'Erste Übersicht'};
    if(a.art==='bestellung'){var rows=kvPos(h).filter(function(p){return mwOf(p)!=='leist'&&String(p.text||'').trim()});if(rows.length)a.bestellung={rows:rows.map(function(p){return {text:p.text,menge:String(p.menge||1),artnr:'',preis:p.unbekannt?'':String(p.preis),unbekannt:!!p.unbekannt,mw:p.mw}}),status:'ausstehend'}}}
  logEvent(a,'Aus Erster Übersicht erstellt'+(withKv?', mit Kostenvoranschlag':''));touch(a,{now:true});
  h.convertedTo=a.id;h.convertedAt=Date.now();touch(h,{now:true});
  S.stack=[];S.view='home';go('auftrag',{id:a.id,asec:withKv?'kv':'ueb'});toast('Auftrag erstellt'+(withKv?'. Jetzt den Kostenvoranschlag ausarbeiten.':''))}
/* Sprache der Dokumente und E-Mails pro Auftrag bzw. Erster Übersicht (Vorgabe: Sprache des Kunden) */
function langSegHTML(h){var k=kundeOf(h),cur=/^(de|en|fr|it|ru)$/.test(h.lang||'')?h.lang:'';
  return '<div class="grp" style="margin:0"><span class="lab">Sprache der Dokumente und E-Mails</span><div class="seg">'+[['','Wie Kunde (<span class="notr">'+LANGNAME[kLang(k)]+'</span>)']].concat(dlShown(cur)).map(function(o){return '<button type="button" data-act="h-lang" data-id="'+h.id+'" data-v="'+o[0]+'" aria-pressed="'+(cur===o[0])+'">'+(o[0]?'<span class="notr">'+o[1]+'</span>':o[1])+'</button>'}).join('')+dlMore(cur,'data-act="h-lang" data-id="'+h.id+'"')+'</div></div>'}
/* ---------- E-Mail-Texte (einheitlich: Anrede, Kern, Kurzfassung, Abschluss, Signatur) ---------- */
function mailSignatur(){var st=settings(),mail=replyMail();return [st.firma,st.firmaZeile,[st.adresse,st.telefon?'T '+st.telefon:''].filter(Boolean).join(' · '),mail].filter(Boolean)}
function kvMailText(h){if(!isEU(h)&&kvEntfaellt(h))return kvFallMailText(h);
  var en=aLang(h)==='en',eu=isEU(h),k=kundeOf(h),kv=h.kv||{},st=settings(),g=eu?0:kvGebuehrFuer(h),t=kvTotals(h),z=kvAlle(h),geraet=geraeteText(h),art=eu?(h.art||'reparatur'):auftragArt(h),L=[];
  L.push(anredeZeile(k,DOCLG)+',','');
  if(eu){
    L.push(en?'Thank you for your enquiry. Please find attached an initial overview of the costs to be expected.':t_('vielen Dank für Ihre Anfrage. Im Anhang finden Sie eine erste Übersicht über die zu erwartenden Kosten.'),'');
    var kz=[];if(String(kv.befund||'').trim())kz.push('• '+String(kv.befund).replace(/\s+/g,' ').trim());
    if(z.length)kz.push(en?'• Estimated costs: CHF '+chf(t.total)+' incl. VAT':t_('• Geschätzte Kosten: CHF ')+chf(t.total)+t_(' inkl. MWST'));
    if(kz.length)L.push.apply(L,kz),L.push('');
    L.push(en?'This overview is non-binding for you as well as for us and is intended as a first orientation. Would you like a binding quotation, or do you have questions? Simply call us on '+st.telefon+' or reply to this email.':
      t_('Diese Übersicht ist für Sie wie für uns unverbindlich und dient Ihrer ersten Orientierung. Möchten Sie einen verbindlichen Kostenvoranschlag oder haben Sie Fragen? Rufen Sie uns einfach an unter ')+st.telefon+t_(' oder antworten Sie auf diese E-Mail.'),'');
    L.push(en?(kvGebArt(art)>0?'Note: For a precise quotation that is binding for us, we charge the effort as a quotation fee. If you then have the order carried out by us, this fee is credited in full against the order.':'Note: For a precise quotation that is binding for us, we are happy to prepare one for you.'):
      (kvGebArt(art)>0?t_('Hinweis: Für einen präzisierten, für uns verbindlichen Kostenvoranschlag verrechnen wir den Aufwand als Gebühr für den Kostenvoranschlag. Lassen Sie den Auftrag danach bei uns ausführen, wird diese Gebühr vollständig an den Auftrag angerechnet.'):t_('Hinweis: Für einen präzisierten, für uns verbindlichen Kostenvoranschlag stehen wir Ihnen gerne zur Verfügung.')),'');
  }else{
    var lpm=leistPhrase(leistContext(h),en);
    L.push((art==='bestellung'||art==='installation'?
      (en?'Thank you for your enquiry and for the trust you place in us.':t_('herzlichen Dank für Ihre Anfrage und das Vertrauen, das Sie uns entgegenbringen.')):
      ((en?'Thank you for your order and for the trust you place in us.':t_('herzlichen Dank für Ihren Auftrag und das Vertrauen, das Sie uns entgegenbringen.'))+(lpm.pruef?' '+lpm.pruef:'')))+
      (en?' Please find attached our quotation'+(h.nr?' for order '+h.nr:'')+'.':t_(' Im Anhang finden Sie unseren Kostenvoranschlag')+(h.nr?t_(' zu Auftrag ')+h.nr:'')+'.'),'');
    var ku=[];
    if(String(kv.befund||'').trim())ku.push('• '+(en?(art==='bestellung'||kvOhneSg(h)?'Scope':'Findings'):(art==='bestellung'||kvOhneSg(h)?t_('Umfang'):t_('Befund')))+': '+String(kv.befund).replace(/\s+/g,' ').trim());
    if(z.length)ku.push(en?'• Costs according to the quotation: CHF '+chf(t.total)+' incl. VAT (binding, valid for 30 days)'+(t.offen?', excluding '+t.offen+(t.offen===1?' item':' items')+' whose price will follow':''):t_('• Kosten gemäss Kostenvoranschlag: CHF ')+chf(t.total)+t_(' inkl. MWST (verbindlich, 30 Tage gültig)')+(t.offen?t_(', ohne ')+t.offen+(t.offen===1?t_(' Position'):t_(' Positionen'))+t_(' mit noch offenem Preis'):''));
    if(kv.versand==='versand')ku.push(en?'• Shipping: '+(String(kv.versandPreis==null?'':kv.versandPreis).trim()?'CHF '+chf(num(kv.versandPreis))+', included in the total':'costs to follow'):t_('• Versand: ')+(String(kv.versandPreis==null?'':kv.versandPreis).trim()?t_('CHF ')+chf(num(kv.versandPreis))+t_(', im Total enthalten'):t_('Kosten folgen')));
    else if(kv.versand==='abholung')ku.push(en?'• Collection at our store or handover on site: no shipping costs.':t_('• Abholung im Geschäft bzw. Übergabe vor Ort: keine Versandkosten.'));
    if(g)ku.push(en?'• Quotation fee: CHF '+chf(g)+'. If you have the work carried out by us, it is credited in full against the labour costs.':t_('• Gebühr für den Kostenvoranschlag: CHF ')+chf(g)+t_('. Lassen Sie die Arbeiten bei uns ausführen, rechnen wir sie vollständig an den Arbeitsaufwand an.'));
    if(ku.length)L.push(en?'The key points in brief:':t_('Das Wichtigste in Kürze:')),L.push.apply(L,ku),L.push('');
    L.push(en?'How would you like to proceed? Simply reply to this email with one of the keywords:':t_('Wie möchten Sie weiterfahren? Antworten Sie einfach auf diese E-Mail mit einem der Stichworte:'));
    kvOptionen(art,g,kv.versand,en?'en':'de').forEach(function(o){L.push('• '+o[1]+': '+o[2])});L.push('');
    if(replyMail())L.push(en?'On page 2 of the PDF you can also tap your choice directly; a prepared reply will open.':t_('Auf Seite 2 des PDFs können Sie Ihre Wahl auch direkt antippen; es öffnet sich eine vorbereitete Antwort.'),'');
  }
  L.push(en?'If you have any questions, we are happy to help.':t_('Bei Fragen sind wir gerne für Sie da.'),'',en?'Kind regards':t_('Freundliche Grüsse'),'');
  L.push.apply(L,mailSignatur());return L.join('\n');
}

/* ---------- Kundenänderungen: Benutzer können Kunden anlegen; Änderungen an bestehenden Kunden gelten erst nach Freigabe durch den Admin ---------- */
function kView(k){if(!k)return k;if(!k.aend||!k.aend.f||isAdmin())return k;var v={};for(var x in k)v[x]=k[x];for(var f in k.aend.f)v[f]=k.aend.f[f];if('mobil' in k.aend.f||'festnetz' in k.aend.f)kTelSync(v);return v}
function kSet(k,f,v){if(!k)return;v=v==null?'':v;
  if(String(k[f]==null?'':k[f])===String(v))return;k[f]=v;if(f==='mobil'||f==='festnetz')kTelSync(k);touch(k);kSignSoon(k);
}
var kSignT={};function kSignSoon(k){clearTimeout(kSignT[k.id]);kSignT[k.id]=setTimeout(async function(){var r=rec(k.id);if(r&&ASig.priv){await signKunde(r);touch(r,{meta:true})}},600)}
var KF_LABEL={anrede:'Anrede',vorname:'Vorname',nachname:'Nachname',firma:'Firma',strasse:'Strasse',plz:'PLZ',ort:'Ort',mobil:'Handy',festnetz:'Festnetz',email:'E-Mail',kundenNr:'Kunden-Nr.',sprache:'Sprache'};
function kAendNoteHTML(k){if(!k||!k.aend||!k.aend.f||!Object.keys(k.aend.f).length)return '<div id="kAendNote"></div>';
  return '<div id="kAendNote" class="note gold"><b>Änderung wartet auf Freigabe durch den Admin.</b> '+Object.keys(k.aend.f).map(function(f){return esc(KF_LABEL[f]||f)}).join(', ')+'. Bis dahin gelten in Dokumenten die bisherigen Angaben.</div>'}
function kAendCount(){return recs('kunde').filter(function(k){return k.aend&&k.aend.f&&Object.keys(k.aend.f).length}).length}
async function kAendOk(k,ok){if(!isAdmin()||!k||!k.aend)return;var a=k.aend,list=Object.keys(a.f||{});
  if(ok){list.forEach(function(f){k[f]=a.f[f]});kTelSync(k)}delete k.aend;await signKunde(k);touch(k);
  audit((ok?'Kundenänderung übernommen: ':'Kundenänderung verworfen: ')+kShort(k)+' ('+list.map(function(f){return KF_LABEL[f]||f}).join(', ')+', von '+(a.byName||'?')+')');
  stay();toast(ok?'Änderung übernommen':'Änderung verworfen')}
/* ---------- Freigabe von Auftragsabschlüssen ---------- */
function fgOffen(a){return false}
function fgSperre(a){return fgOffen(a)&&!isAdmin()}
async function fgEntscheid(a,ok,grund){if(!isAdmin()||!a)return;
  a.freigabe={st:ok?'ok':'abgelehnt',at:Date.now(),byName:userName(),grund:ok?'':String(grund||'').slice(0,500),von:(a.freigabe&&a.freigabe.byName)||''};await signFg(a);
  if(!ok){a.status='offen';a.closeLog=(a.closeLog||[]).concat([{at:Date.now(),action:'vom Admin zurückgewiesen'}])}
  logEvent(a,ok?'Abschluss vom Admin freigegeben':'Abschluss vom Admin abgelehnt'+(grund?': '+grund:''));touch(a,{now:true});
  audit((ok?'Auftrag freigegeben: ':'Auftrag abgelehnt: ')+(a.nr||kShort(kundeOf(a)))+(grund?' ('+grund+')':''));stay();toast(ok?'Freigegeben':'Abgelehnt, der Auftrag ist wieder offen')}
/* ---------- Archiv: komplett abgeschlossene Aufträge ausblenden ---------- */
function archivierbar(a){if(!a||a.archiviert||a.status!=='abgeschlossen')return false;if(isAdmin())return true;return reBezahlt(a.rechnung)&&!fgOffen(a)}
function aktiv(a){return !!a&&!a.archiviert}
function archivieren(list,an){list.forEach(function(a){if(an){if(!archivierbar(a))return;a.archiviert=Date.now();a.archiviertVon=userName();logEvent(a,'Archiviert')}else{delete a.archiviert;delete a.archiviertVon;logEvent(a,'Aus dem Archiv geholt')}touch(a,{now:true,meta:true})});
  audit((an?'Archiviert: ':'Aus dem Archiv geholt: ')+list.map(function(a){return a.nr||a.id.slice(-5)}).join(', '))}
function archivDialog(){if(!isAdmin())return;var list=recs('auftrag').filter(function(a){return a.archiviert}).sort(function(x,y){return y.archiviert-x.archiviert});
  openDialog('<h2>Archiv <span class="cnt">'+list.length+'</span></h2><p>Archivierte Aufträge sind in den Profilen ausgeblendet und bleiben hier erhalten ('+AUFB_JAHRE+' Jahre Aufbewahrung). „Zurückholen“ zeigt sie wieder überall an.</p>'+
    (list.length?lpListe('archiv',list,function(a){var k=kundeOf(a);return '<div class="erow"><span class="t"><b>'+esc(kShort(k))+(a.nr?' · '+esc(a.nr):'')+'</b><span>'+esc(ART[auftragArt(a)]||'')+' · archiviert '+esc(fmtStamp(a.archiviert).split(',')[0])+(a.archiviertVon?' von '+esc(a.archiviertVon):'')+' · Aufbewahren bis '+esc(fmtDate(isoOf(auftFristBis(a))))+'</span></span>'+
      '<button class="btn" data-act="arch-view" data-id="'+a.id+'">Ansehen</button><button class="btn" data-act="arch-back" data-id="'+a.id+'">Zurückholen</button><button class="chip" data-act="arch-del" data-id="'+a.id+'" aria-label="Endgültig löschen">'+I.trash+'</button></div>'}):'<div class="emptyline">Das Archiv ist leer.</div>')+
    '<div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true})}
/* ---------- Kennzahlen ---------- */
function kennzahlen(){var now=new Date(),y=now.getFullYear(),m=now.getMonth(),o={bezM:0,bezJ:0,versJ:0,offen:0,offenN:0,ueber:0,ueberN:0,auf:0,fg:0,arch:0,eu:0};
  recs('auftrag').forEach(function(a){var re=a.rechnung;if(a.archiviert)o.arch++;else if(a.status!=='abgeschlossen')o.auf++;if(fgOffen(a))o.fg++;
    if(re&&re.positionen&&re.positionen.length){var t=reGeld(a).total;
      if(reBezahlt(re)){var d=new Date(re.bezahltAt);if(d.getFullYear()===y){o.bezJ+=t;if(d.getMonth()===m)o.bezM+=t}}
      if(reVersandt(re)){var dv=new Date(re.verrechnetAt||re.versandAt||0);if(dv.getFullYear()===y)o.versJ+=t;if(!reBezahlt(re)){var ro=reOffenBetrag(a);o.offen+=ro;o.offenN++;if(reUeberfaelligTage(re)){o.ueber+=ro;o.ueberN++}}}else if(!reBezahlt(re)){var to=trOffen(a);if(to>e4()){o.offen+=to;o.offenN++}}}});
  o.eu=recs('uebersicht').filter(function(h){return !h.convertedTo}).length;return o}
/* ---------- Admin-Bereich (nur Admin-Aufgaben) ---------- */
/* ---------- Kostenvoranschläge nachfassen: gesendet, aber noch keine Kundenantwort ---------- */
var KV_NACH_TAGE=14,KV_NACH_TAGE2=30;
function kvOffen(){
  var now=Date.now();
  return recs('auftrag').filter(function(a){
    return !!(a.kv&&a.kv.gesendetAt&&!a.kv.antwort&&!a.archiviert&&a.status!=='abgeschlossen');
  }).map(function(a){
    var last=Math.max(a.kv.gesendetAt||0,a.kv.nachgefasstAt||0);
    return {a:a,last:last,tage:Math.floor((now-last)/86400000)};
  }).sort(function(x,y){return y.tage-x.tage});
}
function kvQuote(){
  var since=Date.now()-365*86400000,sent=0,won=0;
  recs('auftrag').forEach(function(a){
    if(!a.kv||!a.kv.gesendetAt||a.kv.gesendetAt<since)return;
    sent++;if(a.kv.antwort==='ausfuehrung')won++;
  });
  return {sent:sent,won:won,pct:sent?Math.round(won/sent*100):null};
}
function kvBetrag(a){try{return kvTotals(a).total}catch(e){return 0}}
function kvFollowMailText(a){
  var en=aLang(a)==='en',k=kundeOf(a),st=settings(),nr=a.nr?(en?' for order ':t_(' zu Auftrag '))+a.nr:'',L=[anredeZeile(k,DOCLG)+',',''];
  L.push(en?'A while ago we sent you our quotation'+nr+'. Do you have any questions, or would you like us to go ahead? We are happy to advise you personally. Call us on '+st.telefon+' or simply reply to this email.'
    :t_('vor einiger Zeit haben wir Ihnen unseren Kostenvoranschlag')+nr+t_(' zukommen lassen. Haben Sie dazu Fragen, oder möchten Sie den Auftrag erteilen? Gerne beraten wir Sie persönlich. Rufen Sie uns an unter ')+st.telefon+t_(' oder antworten Sie einfach auf diese E-Mail.'),'');
  L.push(en?'Kind regards':t_('Freundliche Grüsse'),'');L.push.apply(L,mailSignatur());
  return L.join('\n');
}
/* Gültigkeit des Kostenvoranschlags: 30 Tage ab Versand (so steht es auf dem KV-PDF); Nachfassen setzt nichts zurück */
function kvGueltigTage(a){return Math.floor((Date.now()-((a.kv&&a.kv.gesendetAt)||0))/86400000)}
function kvAbgelaufen(a){return kvGueltigTage(a)>=KV_NACH_TAGE2}
function kvNachfassenHTML(){
  var offen=kvOffen(),q=kvQuote(),due=offen.filter(function(x){return x.tage>=KV_NACH_TAGE}).length,due2=offen.filter(function(x){return kvAbgelaufen(x.a)}).length;
  var h='<div class="card kvnach"><h2>Kostenvoranschläge'+(offen.length?' <span class="cnt">'+offen.length+' ohne Antwort</span>':'')+'</h2>'+
    '<p class="hint" style="margin:0 0 10px">Gesendet, aber noch keine Antwort des Kunden. Ab '+KV_NACH_TAGE+' Tagen ohne Antwort lohnt sich ein Nachfassen. Der Kostenvoranschlag ist '+KV_NACH_TAGE2+' Tage gültig, danach braucht es einen neuen. Die Antwort des Kunden entscheidet über die Gebühr auf der Rechnung.</p>'+
    '<div class="kzgrid"><div><span>Nachfassen fällig</span><b>'+due+'</b></div><div><span>Nicht mehr gültig (30 Tage)</span><b>'+due2+'</b></div><div><span>Gesendet, 12 Monate</span><b>'+q.sent+'</b></div><div><span>Davon beauftragt</span><b>'+(q.pct==null?'–':q.pct+' %')+'</b></div></div>';
  if(!offen.length)return h+'<div class="emptyline" style="margin-top:12px">Keine offenen Kostenvoranschläge.</div></div>';
  return h+'<div class="kvlist" style="margin-top:12px">'+offen.slice(0,40).map(function(x){
    var a=x.a,k=kundeOf(a),isDue=x.tage>=KV_NACH_TAGE,isDue2=kvAbgelaufen(a);
    return '<div class="kvrow'+(isDue?' due':'')+'"><div class="kvt"><b>'+esc(kShort(k))+(a.nr?' · '+esc(a.nr):'')+'</b>'+
      '<span>gesendet '+esc(fmtDate(isoOf(a.kv.gesendetAt)))+(a.kv.nachgefasstAt?' · nachgefasst '+esc(fmtDate(isoOf(a.kv.nachgefasstAt))):'')+' · vor '+x.tage+' Tagen'+(isDue2?' · nicht mehr gültig':'')+' · CHF '+chf(kvBetrag(a))+'</span></div>'+
      '<div class="kvact"><button class="btn'+(isDue?' primary':'')+'" data-act="kv-nach" data-id="'+esc(a.id)+'">Nachfassen</button><button class="linkbtn" data-act="kv-auftrag" data-id="'+esc(a.id)+'">Zum Auftrag</button></div><span class="fhint" style="display:block;margin-top:4px">Der Mitarbeiter ist bei einem Abgleich informiert.</span></div>';
  }).join('')+'</div></div>';
}
