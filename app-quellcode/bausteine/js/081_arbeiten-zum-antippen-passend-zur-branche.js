/* ⟪Baustein arbeiten225⟫ */
/* ===== 2.25: Arbeiten zum Antippen – passend zur Branche oder selbst geschrieben =====
   Wunsch 21.12.: Die Arbeiten im Service-Auftrag (zum Antippen) brauchen mehr Auswahl, z. B. Reparatur von
   Elektrogeräten oder Autos, am besten selbst geschrieben. Bisher stand dort fest eine Multimedia-Liste.
   Neu: Die Firma wählt ihre Branche(n). Jede bringt eine Startliste mit. Die Liste lässt sich unter Einstellungen ›
   «Arbeiten zum Antippen» ergänzen, kürzen oder ganz selbst schreiben; der Service-Auftrag zeigt genau diese Liste
   (dazu wie bisher die eigenen Textvorlagen «Ausgeführte Arbeiten»). Ohne Wahl bleibt die bisherige Liste.
   Vorschläge erscheinen in der Sprache des Geräts; eingefügt wird der angezeigte Text.
   Gespeichert in den Einstellungen der Firma: branchen=[…], arbListe=[…] (null = Startliste der Branchen). */
(function(){var st=document.createElement('style');st.textContent=
  '.arbcard .seg{margin-top:2px}.arbcard .grp{margin:0 0 18px}.arbliste{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}'+
  '.arbliste .chip{display:inline-flex;align-items:center;gap:8px;min-height:38px;padding:0 6px 0 14px;font-size:15px;cursor:default}'+
  '.arbliste .chip button{border:0;background:transparent;font-size:19px;line-height:1;width:30px;height:30px;border-radius:50%;cursor:pointer;color:var(--ink-3)}'+
  '.arbliste .chip button.arbt{width:auto;height:auto;min-height:38px;border-radius:19px;font:inherit;color:inherit;text-align:start;margin-inline-start:-14px;padding:4px 4px 4px 14px}'+
  '.arbliste .chip button:hover{background:var(--surface-2);color:var(--ink)}.arbneu{display:flex;gap:8px;align-items:center}.arbneu input{flex:1;min-width:0}';
  document.head.appendChild(st)})();

var ARB_BRANCHEN=[['elektro','Elektrogeräte'],['multimedia','TV, Audio und Multimedia'],['haushalt','Haushaltgeräte'],['it','Computer und Handys'],
  ['auto','Autos und Motorräder'],['velo','Velos und E-Bikes'],['haustechnik','Haustechnik (Sanitär, Heizung, Elektro)'],['garten','Garten und Maschinen'],['andere','Etwas anderes']];
var ARB_PRESET={
  elektro:['Fehler gesucht und behoben','Gerät geöffnet und gereinigt','Netzteil ersetzt','Kabel oder Stecker ersetzt','Schalter ersetzt','Sicherung ersetzt','Lötstelle nachgelötet','Sicherheitsprüfung durchgeführt','Ersatzteil bestellt','Kunde instruiert'],
  multimedia:SA_ARB_VORSCHLAG.slice(),
  haushalt:['Fehler gesucht und behoben','Pumpe ersetzt','Heizelement ersetzt','Türdichtung ersetzt','Flusensieb und Filter gereinigt','Gerät entkalkt','Wasserzulauf geprüft','Gerät ausgerichtet und angeschlossen','Altgerät mitgenommen','Kunde instruiert'],
  it:['Fehler gesucht und behoben','Display ersetzt','Akku ersetzt','Daten gesichert und übertragen','Betriebssystem neu installiert','Software-Update durchgeführt','Virenprüfung durchgeführt','Netzwerk / WLAN eingerichtet','Drucker eingerichtet','Kunde instruiert'],
  auto:['Service nach Herstellervorgabe durchgeführt','Öl und Ölfilter gewechselt','Bremsbeläge ersetzt','Reifen gewechselt','Fehlerspeicher ausgelesen','Batterie geprüft','Licht geprüft und eingestellt','Wischerblätter ersetzt','Klimaanlage geprüft','Probefahrt durchgeführt'],
  velo:['Service durchgeführt','Schaltung eingestellt','Bremsen eingestellt','Bremsbeläge ersetzt','Kette ersetzt','Schlauch oder Reifen ersetzt','Akku geprüft','Software-Update durchgeführt','Probefahrt durchgeführt','Kunde instruiert'],
  haustechnik:['Fehler gesucht und behoben','Leitung abgedichtet','Armatur ersetzt','Heizung entlüftet','Boiler entkalkt','Brenner gewartet','Steckdose oder Schalter ersetzt','Sicherung geprüft','Abfluss gereinigt','Kunde instruiert'],
  garten:['Service durchgeführt','Messer geschliffen','Zündkerze ersetzt','Luftfilter gereinigt','Öl gewechselt','Vergaser gereinigt','Seilzug ersetzt','Akku geprüft','Probelauf durchgeführt','Kunde instruiert'],
  andere:['Fehler gesucht und behoben','Arbeit nach Auftrag ausgeführt','Material geliefert und montiert','Gereinigt und geprüft','Ersatzteil bestellt','Kunde instruiert']};
function arbLang(){var l='de';try{l=uiLang()||'de'}catch(e){}return l}
function arbTr(t){var l=arbLang();if(l==='de')return t;try{var r=uiText0(t,l);if(r)return r}catch(e){}return t}
function arbOhnePunkt(t){return String(t||'').trim().replace(/[.。]$/,'').trim()}
function arbSt(){var s=settings();return {br:(Array.isArray(s.branchen)?s.branchen:[]).filter(function(k){return !!ARB_PRESET[k]}),eigen:Array.isArray(s.arbListe)?s.arbListe.filter(function(t){return String(t||'').trim()}):null}}
function arbStart(br){var out=[],seen={};(br&&br.length?br:['multimedia']).forEach(function(b){(ARB_PRESET[b]||[]).forEach(function(t){var k=t.toLowerCase();if(!seen[k]){seen[k]=1;out.push(t)}})});return out}
function arbListe(){var a=arbSt();return a.eigen&&a.eigen.length?a.eigen.slice():arbStart(a.br)}
function arbSpeichern(br,liste){var s=settings();if(br)s.branchen=br.slice();if(liste!==undefined)s.arbListe=liste;saveSettings(s)}
/* Service-Auftrag: die Liste der Firma, dann die eigenen Textvorlagen «Ausgeführte Arbeiten» */
saVorschlaege=function(){var out=[],seen={};
  function add(t){var v=arbOhnePunkt(arbTr(String(t||'').trim()));var k=v.toLowerCase();if(!v||v.length>70||seen[k])return;seen[k]=1;out.push(v)}
  arbListe().forEach(add);
  /* die mitgelieferten Textvorlagen sind Multimedia-Sätze: bei anderer Branche weglassen, solange niemand die Vorlagen bearbeitet hat */
  var a=arbSt(),vr=null;try{vr=vorlagenRec()}catch(e){}
  var ohneDef=a.br.length&&a.br.indexOf('multimedia')<0&&!(vr&&Array.isArray(vr.arbeiten)),def=(typeof VORLAGEN_DEF!=='undefined'&&VORLAGEN_DEF.arbeiten)||[];
  (vorlagen('arbeiten')||[]).forEach(function(t){if(ohneDef&&def.indexOf(t)>=0)return;add(t)});return out.slice(0,24)};

function arbBrSegHTML(sel,act,dis){return '<div class="seg">'+ARB_BRANCHEN.map(function(o){return '<button type="button" data-act="'+act+'" data-v="'+o[0]+'" aria-pressed="'+(sel.indexOf(o[0])>=0)+'"'+(dis||'')+'>'+o[1]+'</button>'}).join('')+'</div>'}
function arbKarteHTML(){var a=arbSt(),L=arbListe(),dis=(typeof isLehrling==='function'&&isLehrling())?' disabled':'';
  return '<div class="card arbcard" id="arbKarte"><h2>Arbeiten zum Antippen</h2><p class="hint" style="margin:0 0 14px">Erscheinen im Service-Auftrag unter «Arbeiten». Gilt für die ganze Firma.'+qh('Jede Branche bringt eine Startliste mit. Ergänzen, streichen oder alles selbst schreiben: Der Service-Auftrag zeigt genau diese Liste, dazu die eigenen Textvorlagen für ausgeführte Arbeiten.')+'</p>'+
    '<div class="grp"><span class="lab">Woran arbeitet ihr?</span><span class="fhint">Mehrere möglich.</span>'+arbBrSegHTML(a.br,'arb-br',dis)+'</div>'+
    '<div class="grp" style="margin:0"><span class="lab">'+(a.eigen&&a.eigen.length?'Eigene Liste':'Startliste')+'</span>'+
    '<div class="arbliste">'+L.map(function(t,i){return '<span class="chip">'+(dis?esc(t):'<button type="button" class="arbt" data-act="arb-um" data-i="'+i+'">'+esc(t)+'</button><button type="button" data-act="arb-weg" data-i="'+i+'" aria-label="Streichen">×</button>')+'</span>'}).join('')+'</div>'+
    (dis?'':'<div class="arbneu"><input id="arbNeu" placeholder="Eigene Arbeit, z. B. Bremsflüssigkeit gewechselt" autocomplete="off" enterkeyhint="done" maxlength="70"><button type="button" class="btn" data-act="arb-neu">'+I.plus+'Hinzufügen</button></div>')+
    (a.eigen&&a.eigen.length&&!dis?'<div class="actions" style="margin-top:10px"><button type="button" class="btn ghost" data-act="arb-reset">Zurück zu den Vorschlägen</button></div>':'')+'</div></div>'}
var einstHTMLV225a=einstHTML;
einstHTML=function(){var h=einstHTMLV225a.apply(this,arguments),c='';try{c=arbKarteHTML()}catch(e){console.warn(e)}
  var k='id="ansKarte"',i=h.indexOf(k);if(i>=0){var j=h.indexOf('<div class="card',i+k.length);if(j>0)return h.slice(0,j)+c+h.slice(j)}
  k='<div class="setgrid">';i=h.indexOf(k);return i>=0?h.slice(0,i+k.length)+c+h.slice(i+k.length):c+h};
function arbNeu(){var inp=document.getElementById('arbNeu');if(!inp)return;var t=arbOhnePunkt(inp.value).slice(0,70);if(!t){inp.focus();return}
  var L=arbListe();if(L.some(function(x){return arbOhnePunkt(arbTr(x)).toLowerCase()===t.toLowerCase()})){toast('Steht schon in der Liste.');return}
  L.push(t);arbSpeichern(null,L);stay();setTimeout(function(){var x=document.getElementById('arbNeu');if(x)x.focus()},50)}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="arb-"]');if(!b||b.disabled||!Auth.unlocked)return;
  var act=b.dataset.act;if(['arb-br','arb-weg','arb-neu','arb-reset','arb-um','arb-um-ok'].indexOf(act)<0)return;ev.preventDefault();ev.stopPropagation();
  if(typeof isLehrling==='function'&&isLehrling()){toast('Nur für Mitarbeitende mit vollen Rechten.');return}
  var a=arbSt();
  if(act==='arb-br'){var v=b.dataset.v,br=a.br.slice(),i=br.indexOf(v),an=i<0,neuL;if(an)br.push(v);else br.splice(i,1);
    /* eigene Liste: Startliste der Branche dazunehmen bzw. ihre unveränderten Vorschläge wieder streichen */
    if(a.eigen&&a.eigen.length){var L=a.eigen.slice(),lc=L.map(function(x){return x.toLowerCase()});
      if(an)(ARB_PRESET[v]||[]).forEach(function(t){if(lc.indexOf(t.toLowerCase())<0){L.push(t);lc.push(t.toLowerCase())}});
      else{var bleibt={};br.forEach(function(k){(ARB_PRESET[k]||[]).forEach(function(t){bleibt[t.toLowerCase()]=1})});
        var weg={};(ARB_PRESET[v]||[]).forEach(function(t){weg[t.toLowerCase()]=1});L=L.filter(function(t){var k=t.toLowerCase();return bleibt[k]||!weg[k]})}
      neuL=L}
    arbSpeichern(br,neuL);stay();return}
  if(act==='arb-weg'){var L=arbListe();L.splice(+b.dataset.i,1);arbSpeichern(null,L.length?L:[]);stay();return}
  if(act==='arb-neu'){arbNeu();return}
  /* 2.33: Eintrag antippen = umschreiben */
  if(act==='arb-um'){var tx=arbListe()[+b.dataset.i];if(tx==null)return;openDialog('<h2>Arbeit ändern</h2><label class="fld"><span class="lab">So steht sie im Service-Auftrag</span><input id="arbUm" maxlength="70" autocomplete="off" value="'+esc(arbTr(tx))+'"></label><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="arb-um-ok" data-i="'+b.dataset.i+'">Speichern</button></div>');setTimeout(function(){var x=document.getElementById('arbUm');if(x){x.focus();x.select()}},60);return}
  if(act==='arb-um-ok'){var ne=arbOhnePunkt((document.getElementById('arbUm')||{}).value||'').slice(0,70),LL=arbListe(),ix=+b.dataset.i;if(!ne){toast('Bitte einen Text eingeben.');return}if(arbTr(LL[ix])!==ne){LL[ix]=ne;arbSpeichern(null,LL)}closeDialog();stay();return}
  if(act==='arb-reset'){arbSpeichern(null,null);stay();toast('Startliste der Branche wieder aktiv.');return}
},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&ev.target&&ev.target.id==='arbNeu'){ev.preventDefault();arbNeu()}else if(ev.key==='Enter'&&ev.target&&ev.target.id==='arbUm'){ev.preventDefault();var o=document.querySelector('[data-act="arb-um-ok"]');if(o)o.click()}},true);
/* Platzhalter der ersten Arbeitszeile: das Multimedia-Beispiel nur, wenn es in der Liste der Firma steht */
function saBeispiel(){try{return arbListe().indexOf('Gerät installiert und eingerichtet')>=0?'z. B. Gerät installiert und eingerichtet':'Ausgeführte Arbeit'}catch(e){return 'z. B. Gerät installiert und eingerichtet'}}

