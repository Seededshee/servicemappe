/* ---------- Rechnung ---------- */
function ensureRechnung(a){
  if(!a.rechnung)a.rechnung={status:'entwurf',positionen:null,rabatt:0,bemerkung:'',datum:todayISO(),nr:''};
  var re=a.rechnung;
  if(!re.nr){var base=nrBasis(a.nr)||(new Date().getFullYear()+'-'+a.id.slice(-4).toUpperCase());re.nr=nrBau('rechnung',base)}
  if(!re.positionen){re.positionen=[];syncPositionen(a,false)}
  if(re.aufschlagPct&&kvEntfaellt(a)){re.aufschlagPct=0;re.aufschlagAn=false}
  return re;
}
function quellZeilen(a){
  var z=kvZeilen(a),az=arbeitZeilen(a);
  einsaetzeOf(a).forEach(function(e){z=z.concat(kostenZeilen(e))});
  z.forEach(function(x){if(x.key.indexOf(':arbeit')>=0){var m=az.filter(function(y){return y.key===x.key})[0];if(m){x.text=m.text;x.det=m.det;x.grp=m.grp;x.rab=m.rab}}});
  return z.concat(az.filter(function(y){return y.key.indexOf('arb:')===0}),bestellZeilen(a),anfBestZeile(a),pauschaleAn(a,'re')?pauschaleZeile(a):[]);
}
/* Bestellpauschale: eigene Zeile auf Vorschau, Rechnung und PDF; nicht Teil der Bestellsumme beim Lieferanten */
function pauschaleZeile(a){var p=a.bestellung&&a.bestellung.pauschale;if(!p||String(p.preis==null?'':p.preis).trim()==='')return [];var v=num(p.preis);if(!(v>0))return [];return [{key:'b:pauschale',grp:'',text:'Bestellpauschale',det:'',menge:1,einheit:'Pauschal',preis:v,unbekannt:false,mw:p.mw||'leist'}]}
function pauschaleHTML(a){var p=(a.bestellung&&a.bestellung.pauschale)||{},pv=(p.preis==null||p.preis==='')?'':geldFeld(p.preis),mw=p.mw||'leist';
  return '<div class="grp" style="margin:16px 0 0"><span class="lab">Bestellpauschale</span><span class="fhint">Eigene Zeile auf der Rechnung.'+qh('Leer: noch offen. 0: keine Pauschale.')+'</span><div class="fldrow" style="margin-top:6px"><input data-bp="preis" inputmode="decimal" placeholder="CHF" value="'+esc(pv)+'"><select data-bp="mw" aria-label="MWST">'+MW_OPTS.map(function(o){return '<option value="'+o[0]+'"'+(mw===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></div></div>'}
/* Rabatt auf Arbeit: Eingabe in der Berechnung, höchstens 15 % */
function rabHTML(a){var v=+a.arbeitRabatt||0;return '<div class="arb-rab" style="margin:12px 0 0"><span class="lab">Rabatt auf Arbeit</span><div class="fldrow" style="margin-top:6px"><input data-arbrab inputmode="decimal" placeholder="0" value="'+esc(v?String(v).replace('.',DZ()):'')+'"><span>%</span></div><span class="fhint">Nur auf Arbeit, höchstens 15 %.'+qh('Gilt für Servicegang und Handeintrag. Im PDF erscheint der Rabatt nur, wenn einer gegeben wird.')+'</span></div>'}
/* Rechnungsposition anklicken: springt zur Einstellung, aus der die Zeile stammt.
   Auftragsebene (Kostenvoranschlag, Bestellung) → Auftrag; Einsatzkosten → Einsatz. */
function rpGoto(i){
  var a=A(),p=a&&a.rechnung&&a.rechnung.positionen[i];if(!p||!p.key){toast('Diese Zeile ist von Hand erfasst');return}
  var k=String(p.key);
  if(k.indexOf('e:')===0){var parts=k.split(':'),eid=parts[1],sub=parts[2]||'';
    var sec=sub.charAt(0)==='m'?'material':'zeit';
    go('einsatz',{eid:eid,section:sec});return}
  if(k.indexOf('kv:')===0){go('auftrag',{id:a.id,asec:'kv'});return}
  if(k.indexOf('b:')===0){go('auftrag',{id:a.id,asec:'bestell'});return}
  toast('Zu dieser Position gibt es noch keinen direkten Sprung');
}
function syncPositionen(a,report){
  var re=a.rechnung,src=quellZeilen(a),have={},added=0,upd=0;
  re.positionen.forEach(function(p){if(p.key)have[p.key]=p});
  src.forEach(function(z){var p=have[z.key];
    var np={key:z.key,text:z.text,det:z.det||'',menge:z.menge,einheit:z.einheit,preis:z.preis,unbekannt:z.unbekannt,mw:z.mw,src:'auto',grp:z.grp||'',rab:z.rab||0};if(z.vs!=null)np.vs=z.vs;
    if(!p){
      if(isKvRow(np)){var ki=0;while(ki<re.positionen.length&&isKvRow(re.positionen[ki]))ki++;re.positionen.splice(ki,0,np)}
      else re.positionen.push(np);
      added++;
    } else {
      if((p.det||'')!==(z.det||''))p.det=z.det||'';
      if((p.rab||0)!==(z.rab||0)){p.rab=z.rab||0;upd++}
      var mwNeu=z.mw&&!(p.mw==null&&re.firstExportAt)&&p.mw!==z.mw;
      if(!p.edited&&(p.text!==z.text||p.menge!==z.menge||p.preis!==z.preis||p.unbekannt!==z.unbekannt||mwNeu||(p.grp||'')!==(z.grp||''))){p.text=z.text;p.menge=z.menge;p.preis=z.preis;p.unbekannt=z.unbekannt;p.einheit=z.einheit;p.grp=z.grp||'';if(mwNeu)p.mw=z.mw;upd++}
    }
  });
  re.positionen=re.positionen.filter(function(p){
    if(p.key&&p.key.indexOf('kv:')===0&&(!p.edited||p.key==='kv:versand')&&!src.some(function(z){return z.key===p.key}))return false;
    if(p.key==='b:pauschale'&&!src.some(function(z){return z.key===p.key}))return false;
    return true;});
  if(report)toast(added||upd?added+' neu, '+upd+' aktualisiert':'Alles schon übernommen');
  return added+upd;
}
function rechnungChanged(a){var re=a.rechnung,vs=+re.versandt>0||!!re.versandAt;if(re.firstExportAt&&!re.changedAfterExport){re.changedAfterExport=true;logEvent(a,'Rechnung nach dem ersten PDF geändert')}if(re.firstExportAt&&vs&&!re.noteNachVersand){re.noteNachVersand=1;re.showChangeNote=true}touch(a)}
function teilAddDialog(a){
  openDialog('<h2>Teilrechnung hinzufügen</h2><p>Fester Teilbetrag mit Begründung. Ergibt ein eigenes PDF mit QR-Zahlteil; die Summe wird von der Schlussrechnung abgezogen.</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Betrag (CHF)</span><input id="tlBetrag" type="number" step="0.05" inputmode="decimal" autocomplete="off" placeholder="z. B. 500.00"></label>'+
    '<label class="fld"><span class="lab">Datum</span><input id="tlDatum" type="date" value="'+esc(todayISO())+'"></label></div>'+
    '<label class="fld"><span class="lab">Begründung (Pflicht)</span><textarea id="tlGrund" rows="2" placeholder="z. B. Vorkasse Material gemäss Kostenvoranschlag"></textarea></label>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="teil-save" data-id="'+esc(a.id)+'">Hinzufügen</button></div>');
  var f=$('#tlBetrag');if(f)f.focus();
}
function keineRechnungDialog(a){
  openDialog('<h2>Keine Rechnung nötig</h2><p>Dieser Auftrag wird ohne Rechnung abgeschlossen (z. B. Garantie, Kulanz, kostenlos). Der Grund wird vermerkt; der Auftrag verschwindet aus „abzurechnen".</p>'+
    '<div class="seg" id="krGrund" style="margin:0 0 10px">'+['Garantie','Kulanz','Kostenlos','Storniert'].map(function(x){return '<button type="button" class="chip" data-krg="'+esc(x)+'">'+x+'</button>'}).join('')+'</div>'+
    '<label class="fld"><span class="lab">Grund / Bemerkung</span><input id="krTxt" autocomplete="off" placeholder="z. B. Garantiefall Hersteller"></label>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="r-keine-ok" data-id="'+esc(a.id)+'">Ohne Rechnung abschliessen</button></div>');
  var seg=$('#krGrund');if(seg)seg.addEventListener('click',function(e){var b=e.target.closest('[data-krg]');if(!b)return;var t=$('#krTxt');if(t)t.value=b.dataset.krg;Array.prototype.forEach.call(seg.children,function(c){c.setAttribute('aria-pressed',c===b?'true':'false')})});
}
function rechnungHTML(a){
  var k=kundeOf(a),re=ensureRechnung(a),st=settings(),t=totals(re),done=reBezahlt(re),op=offenePunkte(a);
  var vs=reVersandt(re),stf=reStufe(re),ue=reUeberfaelligTage(re,st),dis=done?' disabled':'';
  var h=a.status!=='abgeschlossen'&&!done&&!(vs>0)?'<div class="note">Der Auftrag ist noch offen. Die Rechnung lässt sich schon vorbereiten; verschickt wird sie normalerweise nach dem Abschluss. <button class="linkbtn inline" data-act="a-close">Auftrag jetzt abschliessen</button></div>':'';
  if(keineRechnung(a))return h+'<div class="card"><h2>Ohne Rechnung</h2><div class="note">Für diesen Auftrag ist <b>keine Rechnung nötig</b>.'+(a.keineRechnung.grund?' Grund: '+esc(a.keineRechnung.grund)+'.':'')+' Vermerkt am '+esc(fmtStamp(a.keineRechnung.at))+(a.keineRechnung.by?' von '+esc(a.keineRechnung.by):'')+'. Der Auftrag gilt als erledigt und erscheint nicht mehr unter „abzurechnen".</div><div class="actions"><button class="btn" data-act="r-keine-undo" data-id="'+esc(a.id)+'">Doch eine Rechnung erstellen</button></div></div>';
  /* Versand und Zahlung */
  h+='<div class="card"><h2>Versand und Zahlung '+rePill(re,st)+'</h2><div class="paystate">'+
    '<div><span>Verschickt</span><b>'+(vs?vs+'×'+(re.versandAt?', zuletzt '+esc(fmtStamp(re.versandAt).split(',')[0]):''):'noch nicht')+'</b></div>'+
    '<div><span>Stufe</span><b>'+STUFE_LABEL[stf]+'</b></div>'+
    '<div class="'+(ue?'red':'')+'"><span>Zahlbar bis</span><b>'+(vs?esc(fmtDate(reFaelligISO(re,st)))+(ue?' · '+ue+(ue===1?' Tag':' Tage')+' überfällig':''):'Frist läuft ab Versand')+'</b></div>'+
    (Math.abs(t.rundung||0)>e4()/4?'<div><span>Rundung</span><b>'+(t.rundung<0?'– ':'')+'CHF '+chf(Math.abs(t.rundung))+'</b></div>':'')+'<div><span>Total</span><b>CHF '+chf(t.total)+'</b></div></div>';
  if(done)h+='<div class="grid" style="margin:0"><label class="fld"><span class="lab">Bezahlt am</span><input type="date" data-rk="bezahltAm" value="'+esc(re.bezahltAm||isoOf(re.bezahltAt))+'"></label></div><p class="hint">Bezahlt. Die Rechnung ist jetzt gesperrt.'+qh('Die Rechnung ist bezahlt und für Änderungen gesperrt. Es werden keine Mahnungen mehr vorgeschlagen.')+'</p>'+
    '<div class="actions"><button class="btn" data-act="r-unpaid">Zahlung zurücksetzen</button></div>';
  else{
    h+='<p class="hint" style="margin:0 0 8px">'+(vs?'Bei jedem weiteren Versand oder Ausdruck „Erneut verschickt“ antippen. Bleibt die Zahlung aus, die Mahnstufe setzen und das PDF neu erstellen.':'„Per E-Mail mit PDF senden“ verschickt die Rechnung und vermerkt den Versand. Per Post verschickt? Dann «Versand vermerken» antippen. Erst danach läuft die Zahlungsfrist.')+'</p>'+
      '<div class="actions"><button class="btn" data-act="r-mail">'+I.mail+'Per E-Mail mit PDF senden</button><button class="btn" data-act="r-sent">'+I.check+(vs?'Erneut verschickt vermerken':'Versand vermerken')+'</button><button class="btn primary" data-act="r-paid">'+I.check+'Als bezahlt markieren</button>'+(vs?'':'<button class="btn ghost" data-act="r-keine" data-id="'+esc(a.id)+'">Keine Rechnung nötig</button>')+'</div>';
    if(vs)h+='<div class="grp" style="margin:18px 0 0"><span class="lab">Mahnstufe für den nächsten Versand</span><span class="fhint">Das PDF heisst dann „1. Mahnung“, „2. Mahnung“ oder „3. Mahnung“, mit neuer Zahlungsfrist von '+(+st.mahnFrist||10)+' Tagen und rechtlichem Hinweis. Ab der 2. Mahnung mit Mahngebühr CHF '+chf(mahnGebuehr(st))+' und Verzugszins 5 %; die 3. Mahnung mit Zusatzgebühr erst nach der 2. Mahnung und einem Jahr Verzug.</span><div class="seg">'+
      STUFE_LABEL.map(function(l,i){var dis3=i===3&&stf!==3&&!mahn3Moeglich(re);return '<button type="button" data-act="r-stufe" data-v="'+i+'" aria-pressed="'+(stf===i)+'"'+(dis3?' disabled title="Erst nach der 2. Mahnung und einem Jahr Verzug"':'')+'>'+l+'</button>'}).join('')+'</div></div>';
    if(vs&&!reBezahlt(re)&&mahnSplit(a,re))h+=teilPaidHTML(a,re);   /* 1.74 */
    if(re.versandLog&&re.versandLog.length)h+='<p class="hint" style="margin:12px 0 0"><span>Verlauf:</span> '+re.versandLog.map(function(x){return '<span class="notr">'+esc(fmtStamp(x.at).split(',')[0])+'</span> <span>'+STUFE_LABEL[x.stufe||0]+'</span>'+(x.via?' (<span>'+esc(x.via)+'</span>'+(x.to?' → <span class="notr">'+esc(x.to)+'</span>':'')+')':'')}).join('; ')+'</p>';
    (a.mails||[]).filter(function(m){return m.kind==='rechnung'&&(m.stufe||0)===stf&&!(re.versandLog||[]).some(function(x){return (x.stufe||0)===stf&&x.at>=m.at-60000})}).slice(-1).forEach(function(m){h+='<div class="note" style="margin-top:12px">E-Mail an '+esc(m.to||'den Kunden')+' vom '+esc(fmtStamp(m.at).split(',')[0])+' ist vermerkt, aber noch nicht als verschickt bestätigt. <button type="button" class="linkbtn inline" data-act="vd-mail" data-id="'+m.id+'">Als verschickt vermerken</button></div>'});
  }
  h+='</div>';
  if(op.length&&!done&&!vs)h+='<div class="card" style="border-color:var(--warn)"><h2 style="color:var(--warn)">Noch offen</h2><ul class="warnlist">'+op.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div>';
  h+='<div class="card"><div class="grid" style="margin:0"><label class="fld"><span class="lab">Rechnungs-Nr.</span><input data-rk="nr" value="'+esc(re.nr)+'"'+dis+'></label>'+geraetFeldHTML(a,re,dis)+'<label class="fld"><span class="lab">Rechnungsdatum</span><input data-rk="datum" type="date" value="'+esc(re.datum||'')+'"'+dis+'><span class="fhint">Ab diesem Datum läuft die Zahlungsfrist von '+st.zahlungsfrist+' Tagen.</span></label></div></div>';
  h+='<div class="card"><h2>Positionen <button class="btn" data-act="r-sync"'+dis+'>'+(sgIn(a)?'Aus Servicegängen übernehmen':'Aus Auftrag übernehmen')+'</button></h2>'+
    '<p class="hint" style="margin:0 0 8px">Holt alles aus dem Auftrag in die Rechnung.'+qh('Übernimmt Zeit, Anfahrt, Material, Bestellung, KV-Gebühr und Versand. «Preis offen» erscheint als «Preis folgt» und zählt nicht ins Total.')+'</p>'+
    '<div class="tablewrap"><table class="mini pos p7"><thead><tr><th>Beschreibung</th><th>MWST</th><th>Menge</th><th>Einheit</th><th>Preis CHF</th><th style="text-align:right">Betrag</th><th></th></tr></thead><tbody>'+
    posDisp(re.positionen).map(function(d){var p=d.p,i=d.i;return posHeadHTML(d.arr,d.k,7)+'<tr><td data-l="Position '+(d.k+1)+'"><input data-rp="'+i+'" data-rf="text" value="'+esc(posZeig(p))+'"'+dis+'>'+(p.det?'<small class="pdet">'+esc(p.det)+'</small>':'')+(p.key&&p.src==='auto'?'<button type="button" class="pgo" data-act="rp-goto" data-i="'+i+'" title="Zur Einstellung dieser Position" aria-label="Zur Einstellung dieser Position">↗</button>':'')+'</td><td data-l="MWST" style="width:150px">'+mwSelHTML('data-rp="'+i+'" data-rf="mw"',p,!!done)+'</td><td class="num" data-l="Menge" style="width:68px"><input data-rp="'+i+'" data-rf="menge" inputmode="decimal" value="'+esc(String(p.menge).replace('.',DZ()))+'"'+dis+'></td>'+
      '<td data-l="Einheit" style="width:78px"><input data-rp="'+i+'" data-rf="einheit" value="'+esc(uiWort(p.einheit||''))+'"'+dis+'></td><td class="num" data-l="Preis CHF" style="width:96px"><input data-rp="'+i+'" data-rf="preis" inputmode="decimal" value="'+(p.unbekannt?'':esc(geldFeld(p.preis)))+'" placeholder="'+(p.unbekannt?'offen':'')+'"'+(p.unbekannt||done?' disabled':'')+'></td>'+
      '<td id="rb-'+i+'" class="amt" data-l="Betrag" style="width:92px">'+rowAmtHTML(p)+'</td>'+
      '<td class="unk"><button class="chip katchip" data-act="rp-kat" data-i="'+i+'" title="Dienstleistung/Produkt - tippen zum Wechseln"'+dis+'>'+(posKat(p)==='d'?'Dienstleistung':'Produkt')+'</button> <button class="chip pchip" data-act="rp-unk" data-i="'+i+'" aria-pressed="'+!!p.unbekannt+'"'+dis+'>Preis offen</button> <button class="chip wegb" data-act="rp-del" data-i="'+i+'" aria-label="Position entfernen"'+dis+'>'+I.trash+'</button></td></tr>'+posSubHTML(d.arr,d.k,7)}).join('')+
    '</tbody></table></div><div class="actions"><button class="btn" data-act="kat-open" data-k="rechnung"'+dis+'>'+I.table+'Aus Katalog</button><button class="btn" data-act="rp-add"'+dis+'>'+I.plus+'Position</button></div>'+
    '<div class="grid" style="margin:14px 0 0"><label class="fld"><span class="lab">Rabatt (%)</span><input data-rk="rabatt" inputmode="decimal" value="'+esc(String(re.rabatt||'').replace('.',DZ()))+'"'+dis+'></label></div>'+
    '<div class="tot" id="rTot">'+totHTML(reTotAnz(a,t),{post:reAbzugHTML(a,true)})+'</div><div id="rEur">'+eurBoxHTML(t.total,reEurRest(a,t))+'</div><p class="hint" style="margin:8px 0 0">'+esc(MWST_ERKL)+'</p></div>';
  h+='<div class="card"><h2>Bemerkung und offene Beträge</h2><div class="fld"><span class="lab">Einleitung auf der Rechnung</span><textarea data-rk="einleitung" aria-label="Einleitung auf der Rechnung" rows="2"'+dis+'>'+esc(re.einleitung||'')+'</textarea><span class="fhint">Steht über den Positionen.</span></div><div class="fld" style="margin-top:12px"><span class="lab">Bemerkung auf der Rechnung</span>'+(dis?'':vorlageSelHTML('kv','reBem'))+'<textarea data-rk="bemerkung" id="reBem" aria-label="Bemerkung auf der Rechnung" rows="2"'+dis+'>'+esc(re.bemerkung||'')+'</textarea><span class="fhint">Steht unter den Positionen und ist für den Kunden sichtbar.</span></div>'+
    '<div class="grid" style="margin-top:4px"><label class="fld"><span class="lab">Anzahlung erhalten (CHF)</span><input data-rk="anzahlung" type="number" step="0.05" inputmode="decimal" value="'+(re.anzahlung!=null&&re.anzahlung!==''?esc(String(re.anzahlung)):'')+'"'+(dis||(re.anzVz?' disabled title="Aus der Vorauszahlung (Übersicht)"':''))+' placeholder="0.00"><span class="fhint">Schon bezahlt, z. B. Vorkasse. Wird abgezogen.'+qh('z. B. Vorkasse aus dem Kostenvoranschlag. Wird vom Total abgezogen; der QR-Zahlteil zeigt den Restbetrag.')+'</span></label><label class="fld"><span class="lab">Anzahlung am</span><input data-rk="anzahlungAm" type="date" value="'+esc(re.anzahlungAm||'')+'"'+dis+'></label></div>'+
    (+re.anzahlung>0?'<div class="tot" style="margin-top:8px">'+(Math.abs(t.rundung||0)>e4()/4?'<span>Rundung</span><b>'+(t.rundung<0?'– ':'')+'CHF '+chf(Math.abs(t.rundung))+'</b>':'')+'<span>Total</span><b>CHF '+chf(t.total)+'</b><span>Anzahlung</span><b>– CHF '+chf(+re.anzahlung)+'</b><span class="big">Restbetrag</span><b class="big">CHF '+chf(Math.max(0,r2(t.total-(+re.anzahlung))))+'</b></div>':'')+
    '<div class="fld" style="margin-top:12px"><span class="lab">Intern: noch nicht verrechnete Beträge</span><textarea data-rk="offenNotiz" rows="2" placeholder="z. B. Material, Preis folgt">'+esc(re.offenNotiz||'')+'</textarea><span class="fhint">Nur für dich. Erscheint als Erinnerung unter „Noch offen“.</span></div>';
  if(re.firstExportAt)h+='<button class="agree" data-act="r-note" aria-pressed="'+!!re.showChangeNote+'" style="margin-top:14px"'+dis+'><span class="box">'+I.check+'</span><span>Änderungsvermerk auf der Rechnung zeigen'+
    '<small>Kleingedruckt: Nach der ersten Ausstellung haben sich Änderungen ergeben, etwa durch Nachbestellungen oder Wünsche des Kunden; sie liegen im vereinbarten Rahmen. '+(re.changedAfterExport?'Seit dem ersten PDF wurde die Rechnung geändert.':'Seit dem ersten PDF gab es keine Änderung, der Vermerk ist darum standardmässig aus.')+'</small></span></button>';
  h+='</div>';
  var qok=st.iban&&QRB.ibanValid(st.iban);
  if(stf){var md=mahnDaten(a,re,t,st,stf);
    h+='<div class="card"><h2>Brief zur '+STUFE_LABEL[stf]+' <button class="btn" data-act="r-brief-neu"'+dis+'>Brieftext zurücksetzen</button>'+qh('Ersetzt den Brieftext durch den Vorschlag der App: neu zusammengestellt aus Auftrag, Datum, Betrag und Sprache des Kunden. Eigene Änderungen am Brieftext gehen dabei verloren. Nützlich, wenn sich Betrag oder Sprache geändert haben.')+'</h2>'+
      '<p class="hint" style="margin:0 0 8px">Seite 1: Mahnbrief mit Zahlungsfrist bis '+esc(fmtDate(md.faellig))+' und rechtlichem Hinweis. Seite 2: die ursprüngliche Rechnung'+(qok?' mit QR-Zahlteil.':'.')+'</p>'+
      '<div class="fld"><span class="lab">Brieftext</span><textarea data-rk="mahnBrief'+stf+'" rows="12"'+dis+'>'+esc(md.text)+'</textarea></div>'+
      '<p class="hint" style="margin-top:10px">Rechtlicher Hinweis im PDF: '+esc(md.rechtlich)+'</p></div>';
  }else{var bd=briefDaten(a,re,t,st);
    h+='<div class="card"><h2>Brief an den Kunden <button class="btn" data-act="r-brief-neu"'+dis+'>Brieftext zurücksetzen</button>'+qh('Ersetzt den Brieftext durch den Vorschlag der App: neu zusammengestellt aus Auftrag, Datum, Betrag und Sprache des Kunden. Eigene Änderungen am Brieftext gehen dabei verloren. Nützlich, wenn sich Betrag oder Sprache geändert haben.')+'</h2>'+
      '<p class="hint" style="margin:0 0 8px">Seite 1 der Rechnung: persönlicher Brief mit Anrede und Adresse aus dem Auftrag. Seite 2: Positionen'+(qok?' und QR-Zahlteil.':'.')+'</p>'+
      '<div class="fld"><span class="lab">Betreff</span><input data-rk="betreff" value="'+esc(re.betreff||'')+'" placeholder="'+esc(bd.betreff)+'"'+dis+'><span class="fhint">Leer lassen für den Vorschlag „'+esc(bd.betreff)+'“.</span></div>'+
      '<div class="fld" style="margin-top:10px"><span class="lab">Brieftext</span><textarea data-rk="brief" aria-label="Brieftext" rows="12"'+dis+'>'+esc(bd.text)+'</textarea></div>'+'</div>';
  }
  if(!qok){if(landCH())h+='<p class="hint" style="color:var(--warn);margin:-4px 0 16px">Noch keine IBAN: Rechnungen entstehen ohne QR-Zahlteil. '+(isAdmin()?'<button class="linkbtn inline" data-act="settings">Jetzt eintragen</button>':'')+'</p>';else if(!String(st.iban||'').trim())h+='<p class="hint" style="color:var(--warn);margin:-4px 0 16px">Damit der Kunde weiss, wohin er zahlen soll. '+(isAdmin()?'<button class="linkbtn inline" data-act="settings">Jetzt eintragen</button>':'')+'</p>'}
  else h+='<p class="hint" style="color:var(--ok);margin:-4px 0 16px">QR-Zahlteil aktiv: '+(QRB.isQrIban(st.iban)?'QR-Referenz':'RF-Referenz')+' aus der Rechnungsnummer, Konto '+esc(QRB.fmtIban(st.iban))+'.</p>';
  h+='<div class="actions" style="margin-bottom:12px"><button class="btn primary" data-act="doc-make" data-typ="rechnung">'+I.pdf+(stf?STUFE_LABEL[stf]:'Rechnung')+' als PDF erstellen</button>'+
    (!done?'<button class="btn" data-act="r-mail">'+I.mail+'Per E-Mail mit PDF senden</button>':'')+'</div>';
  h+='<div class="card"><h2>Teilrechnungen <span class="cnt">'+teilrechnungen(a).length+'</span></h2><p class="hint" style="margin:0 0 8px">Teilrechnungen mit festen Beträgen.'+qh('Feste Teilbeträge mit Begründung, je ein PDF mit QR-Zahlteil. Die Summe wird von der Schlussrechnung abgezogen.')+'</p>'+
    (teilrechnungen(a).length?'<div class="menu">'+teilrechnungen(a).map(function(x,i){return '<button data-act="teil-pdf" data-id="'+esc(a.id)+'" data-i="'+i+'">'+I.pdf+'<div>Teilrechnung '+trNum(a,i)+' · CHF '+chf(+x.betrag||0)+'<span>'+esc(x.grund||'ohne Begründung')+(x.datum?' · '+esc(fmtDate(x.datum)):'')+(x.bezahltAm?' · bezahlt am '+esc(fmtDate(x.bezahltAm)):'')+' · PDF erstellen</span></div>'+(done?'':(x.bezahltAm?'<span class="linkbtn" data-act="teil-unpaid" data-id="'+esc(a.id)+'" data-i="'+i+'">Zahlung zurücksetzen</span>':'<span class="linkbtn" data-act="teil-paid" data-id="'+esc(a.id)+'" data-i="'+i+'">Als bezahlt markieren</span>'))+(dis?'':'<span class="linkbtn danger" data-act="teil-del" data-id="'+esc(a.id)+'" data-i="'+i+'">Löschen</span>')+'</button>'}).join('')+'</div>':'')+
    (+re.anzahlung>0||teilrechnungen(a).length?'<p class="hint" style="margin:8px 0 0">Bereits verrechnet/erhalten: CHF '+chf(r2((+re.anzahlung||0)+teilSumme(a)))+' · Restbetrag Schlussrechnung: CHF '+chf(Math.max(0,r2(t.total-(+re.anzahlung||0)-teilSumme(a))))+'</p>':'')+
    (dis?'':'<div class="actions" style="margin-top:8px"><button class="btn" data-act="teil-add" data-id="'+esc(a.id)+'">'+I.plus+'Teilrechnung hinzufügen</button></div>')+'</div>';
  if(vs>0||done)h+='<div class="actions" style="margin-bottom:24px"><button class="btn ghost danger" data-act="r-storno" data-id="'+esc(a.id)+'">Rechnung stornieren / Gutschrift</button></div>';
  if((a.rechnungStorniert||[]).length)h+='<div class="card"><h2>Stornierte Rechnungen <span class="cnt">'+a.rechnungStorniert.length+'</span></h2><p class="hint" style="margin:0 0 8px">Für den Nachweis aufbewahrt. „Gutschrift (PDF)" erstellt eine Gutschrift für den Kunden.</p><div class="menu">'+a.rechnungStorniert.map(function(s,i){return '<button data-act="gutschrift" data-id="'+esc(a.id)+'" data-i="'+i+'">'+I.pdf+'<div>'+esc(s.nr||'Rechnung')+' · CHF '+chf(s.total||0)+'<span>storniert '+esc(fmtDate(isoOf(s.at)))+(s.warBezahlt?' · war bezahlt':'')+(s.grund?' · '+esc(s.grund):'')+' · Gutschrift (PDF)</span></div></button>'}).join('')+'</div></div>';
  return h;
}
function reStornoDialog(a){
  var re=a.rechnung,t=totals(re||{});try{var _g240=reGeld(a);if(_g240.hat)t={total:_g240.total}}catch(e){}
  openDialog('<h2>Rechnung stornieren</h2><p>Rechnung <b>'+esc(re&&re.nr||'')+'</b> über <b>CHF '+chf(t.total)+'</b> wird storniert. Sie bleibt als Nachweis gespeichert; für diesen Auftrag kannst du danach eine korrigierte Rechnung erstellen. Auf Wunsch gibt es eine Gutschrift als PDF für den Kunden.</p>'+
    '<div class="seg" id="stGrund" style="margin:0 0 10px">'+['Falsche Angaben','Falscher Betrag','Doppelt erstellt','Auf Kulanz'].map(function(x){return '<button type="button" class="chip" data-stg="'+esc(x)+'">'+x+'</button>'}).join('')+'</div>'+
    '<label class="fld"><span class="lab">Grund (wird vermerkt)</span><input id="stTxt" autocomplete="off" placeholder="z. B. falscher Betrag"></label>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn danger" data-act="r-storno-ok" data-id="'+esc(a.id)+'">Stornieren</button></div>');
  var seg=$('#stGrund');if(seg)seg.addEventListener('click',function(e){var b=e.target.closest('[data-stg]');if(!b)return;var t2=$('#stTxt');if(t2)t2.value=b.dataset.stg;Array.prototype.forEach.call(seg.children,function(c){c.setAttribute('aria-pressed',c===b?'true':'false')})});
}
function reStorno(a,grund){
  var re=a.rechnung;if(!re)return;var t=totals(re);
  a.rechnungStorniert=a.rechnungStorniert||[];
  a.rechnungStorniert.push({nr:re.nr||'',datum:re.datum||'',total:t.total,mwstTotal:t.mwstTotal,at:Date.now(),by:userName(),grund:grund||'',warBezahlt:reBezahlt(re),snap:JSON.parse(JSON.stringify(re))});
  var n=a.rechnungStorniert.length,base=(re.nr||'').replace(/-K\d+$/,'');
  delete re.versandLog;delete re.mahnAt;re.mahnstufe=0;delete re.bezahltAt;delete re.bezahltAm;delete re.bezahltMit;delete re.krypto;
  re.versandt=0;re.status='entwurf';delete re.versandAt;delete re.verrechnetAt;delete re.teilBezahlt;
  delete re.firstExportAt;delete re.lastExportAt;delete re.noteNachVersand;re.changedAfterExport=false;re.showChangeNote=false;re.datum=re.dAuto=todayISO();re.nr=base+'-K'+n;
  logEvent(a,'Rechnung '+(a.rechnungStorniert[n-1].nr||'')+' storniert'+(grund?': '+grund:'')+'. Korrigierte Nummer: '+re.nr);
  touch(a,{now:true,meta:true});
}

/* ---------- Dokumente ---------- */
/* ab 1.29: Die Telefonanfrage heisst Kundenanfrage, auch bei älteren Dokumenten (nur in der Anzeige, gespeichert bleibt der alte Titel) */
function docTitel(d){var t=(d&&d.title)||'';return d&&d.typ==='telefon'?t.replace(/^Telefonanfrage/,'Kundenanfrage'):t}
var DOCTYP={kv:'Kostenvoranschlag',eu:'Erste Übersicht',servicerapport:'Formular',infoblatt:'Infoblatt',zwischenbericht:'Zwischenbericht',gutschrift:'Gutschrift',teilrechnung:'Teilrechnung',telefon:'Kundenanfrage',rechnung:'Rechnung',auftragsinfos:'Auftragsinfos'};
function kvSig(kv){kv=kv||{};return JSON.stringify([kv.befund||'',+kv.gebuehr||0,(kv.positionen||[]).map(function(p){return [p.text||'',+p.menge||0,p.einheit||'',+p.preis||0,!!p.unbekannt,(p.mw||'')+(p.vs!=null&&p.vs!==''?'|'+p.vs:'')]}),kv.versand||'',kv.versandPreis==null?'':String(kv.versandPreis),kv.betrag||''])}
function reSig(re,stf){re=re||{};return JSON.stringify([re.nr||'',re.datum||'',re.betreff||'',+re.rabatt||0,(re.bemerkung||'')+(re.einleitung?'\u0001'+re.einleitung:''),re.brief||'',!!re.showChangeNote,(re.positionen||[]).map(function(p){return [p.text||'',+p.menge||0,p.einheit||'',+p.preis||0,!!p.unbekannt,(p.mw||'')+(p.vs!=null&&p.vs!==''?'|'+p.vs:'')]}),stf?re['mahnBrief'+stf]||'':'',re.geraet||'',+re.anzahlung||0,re.anzahlungAm||''])}
/* Fassungen: Ein neues PDF ersetzt das bisherige derselben Art, das alte bleibt als frühere Fassung erhalten */
function docSlot(d){return d.typ+'|'+(d.einsatzId||'')+'|'+(d.stufe||0)}
function docAktiv(d){return !d.ersetztAt&&!d.entferntAt}
function aktiveDocs(a){return (a.docs||[]).filter(docAktiv)}
function docFassungen(a,d){return (a.docs||[]).filter(function(x){return docSlot(x)===docSlot(d)}).sort(function(p,q){return (q.createdAt||0)-(p.createdAt||0)})}
function docIsStale(a,d){
  if(!docAktiv(d))return false;
  var k=kundeOf(a),kt=k?(k.dataChangedAt||k.updatedAt||0):0,lim=(d.srcAt||0)+1500,nt=a.nrAt||0;
  var sl=d.snap&&(d.snap.lang||(d.snap.input&&d.snap.input.lang));if(sl&&sl!==aLang(a))return true;
  if(d.typ==='kv'||d.typ==='eu')return kt>lim||nt>lim||kvSig(a.kv)!==kvSig(d.snap&&d.snap.kv);
  if(d.typ==='rechnung')return kt>lim||reSig(a.rechnung,d.stufe)!==reSig(d.snap&&d.snap.rechnung,d.stufe);
  if(d.einsatzId){var e=rec(d.einsatzId);return Math.max(e?(e.dataChangedAt||e.updatedAt||0):0,kt,nt)>lim}
  return docSourceAt(a,d)>lim;
}
function docSourceAt(a,d){
  /* Nur inhaltliche Änderungen zählen (dataChangedAt), nicht das Speichern des PDFs selbst */
  var at=a.dataChangedAt||a.updatedAt||0;
  if(d.typ==='rechnung')return at;
  var k=kundeOf(a),kt=k?(k.dataChangedAt||k.updatedAt||0):0;
  if(d.einsatzId){var e=rec(d.einsatzId);return Math.max(e?(e.dataChangedAt||e.updatedAt||0):0,kt,at)}
  return Math.max(at,kt);
}
function docsHTML(a){
  var docs=aktiveDocs(a),mails=a.mails||[],mtx=auftragNotizen(a).filter(function(n){return n.type==='mail'}),es=einsaetzeOf(a);
  var h='<div class="card doclist"><h2>Dokumente <span class="cnt">'+(docs.length+mails.length+mtx.length)+'</span></h2>';
  h+=docs.length?docs.slice().reverse().map(function(d){var stale=docIsStale(a,d);
    var nf=docFassungen(a,d).length-1;
    return '<div class="erow"><span class="n">'+I.doc+'</span><span class="t"><b>'+esc(docTitel(d))+'</b><span'+(stale?' class="stale"':'')+'>'+esc(fmtStamp(d.createdAt))+(stale?' · Daten seither geändert':'')+(nf>0?' · '+nf+(nf===1?' frühere Fassung':' frühere Fassungen'):'')+'</span></span>'+
      '<span class="dacts">'+(stale?'<button class="btn" data-act="doc-refresh" data-id="'+d.id+'">Aktualisieren</button>':'')+'<button class="btn" data-act="doc-view" data-id="'+d.id+'">Ansehen</button><button class="btn" data-act="doc-dl" data-id="'+d.id+'">Herunterladen</button><button class="btn" data-act="doc-send" data-aid="'+a.id+'" data-id="'+d.id+'">'+esc(sendenLabel(true))+'</button><button class="chip wegb" data-act="doc-del" data-id="'+d.id+'" aria-label="Löschen">'+I.trash+'</button></span></div>'}).join(''):'<div class="emptyline">Noch keine Dokumente.'+qh('Erstellte PDFs bleiben hier gespeichert und werden abgeglichen.')+'</div>';
  if(mails.length)h+=mails.slice().reverse().map(function(m){return '<div class="erow"><span class="n">'+I.mail+'</span><span class="t"><b>'+esc(m.subject||'E-Mail')+'</b><span>'+esc(fmtStamp(m.at))+(m.to?' · an '+esc(m.to):'')+'</span></span><span class="dacts"><button class="btn" data-act="mail-view" data-id="'+m.id+'">Ansehen</button></span></div>'}).join('');
  if(mtx.length)h+=mtx.slice().reverse().map(function(n){return '<div class="erow"><span class="n">'+I.mail+'</span><span class="t"><b>'+esc('Mailtext: '+zeile1(n.text,60))+'</b><span>'+esc(fmtStamp(n.at))+(n.by?' · '+esc(n.by):'')+'</span></span><span class="dacts"><button class="btn" data-act="note-open" data-id="'+n.id+'" data-aid="'+esc(a.id)+'">Ansehen</button></span></div>'}).join('');
  h+='<p class="hint" style="margin:10px 0 0">Alle Dokumente aller Aufträge findest du unter Mehr › Dokumente.</p><div class="actions">';
  es.forEach(function(e){h+='<button class="btn" data-act="doc-make" data-typ="servicerapport" data-e="'+e.id+'">'+SCHEMA[e.type].code+' '+egBez(e)+'</button>';
    if(e.sig&&e.sig.kunde)h+='<button class="btn" data-act="doc-make" data-typ="infoblatt" data-e="'+e.id+'">Infoblatt '+e.lauf+'</button>'});
  if(a.anfrage)h+='<button class="btn" data-act="doc-make" data-typ="telefon">Kundenanfrage</button>';
  h+='<button class="btn" data-act="note-add" data-aid="'+esc(a.id)+'" data-typ="mail">'+I.plus+'Mailtext ablegen</button>';
  return h+'</div></div>';
}
function pdfInputFor(e){
  var a=auftragOf(e),k=kundeOf(a)||{},sc=SCHEMA[e.type],f=e.f||{},v={},ch={},mu={},labels={},z=e.zeit||{},lg=aLang(a);
  v[sc.nrKey]=a.nr||'';v.servicegang=String(e.lauf||1);v.kunden_nr=k.kundenNr||'';v.datum=fmtDate(f.datum);v[sc.staffKey]=f[sc.staffKey]||'';
  v.kunde_name=lg==='en'?kNameEn(k):kNameL(k);v.kunde_tel=[k.mobil,k.festnetz].filter(Boolean).join(' / ')||k.tel||'';v.kunde_adresse=kAddr(k);v.kunde_email=k.email||'';
  var skip={rows:[],bars:[]};
  sc.sections.forEach(function(sec){
    var _sw=sec.pdfWhen||sec.when,secOn=!(_sw&&!_sw(f));   /* ab 1.29: pdfWhen, wenn der Abschnitt im Servicegang immer sichtbar ist */
    if(!secOn&&sec.sid)skip.bars.push(sec.sid);
    (sec.items||[]).forEach(function(it){
    var on=secOn&&!(it.when&&!it.when(f));
    if(!on){if(it.rid&&secOn)(Array.isArray(it.rid)?it.rid:[it.rid]).forEach(function(r){skip.rows.push(r)});return}
    var fl=it.grid||it.stack;
    if(fl)fl.forEach(function(x){if(x.k===sc.staffKey||x.k==='datum')return;var val=f[x.k];if(val==null||val==='')return;
      if(x.type==='area'){mu[x.k]=val;labels[x.k]=x.l}else{v[x.k]=x.type==='date'?fmtDate(val):val;labels[x.k]=x.l}});
    if(it.opts)it.opts.forEach(function(o){if(f[o[0]]===true&&!(o[2]&&!o[2](f)))ch[o[0]]=true});
    if(it.free&&f[it.free.k])v[it.free.k]=f[it.free.k];
    
  })});
  if(e.type!=='IA'){var _ab=abrOf(a);ch.abrechnung_garantie=_ab.art==='garantie';ch.abrechnung_garverl=_ab.garverl;ch.abrechnung_kulanz=_ab.art==='kulanz';ch.abrechnung_kosten=_ab.art==='rechnung';ch.abrechnung_kva=_ab.kva}if(e.type==='SR'&&(f.zweite_person===true||persFormN(e)>=2))ch.zweite_person=true;   /* ab 1.30: Abrechnung des Auftrags */
  if(e.type==='IA'){var pn=persFormN(e)||splitNames(f.personen).length||(parseInt(f.anzahl_personen,10)||0)||splitNames(f.monteure).length;if(pn)v.anzahl_personen=String(pn);
    if(String(f.offen||'').trim())mu.offen=f.offen;else if(String(f.bemerkungen||'').trim())mu.offen=lg==='en'?'See remarks.':t_('Siehe Bemerkungen.')}
  if(arbeitMin(e)>0)v.arbeitszeit_hm=fmtHM(arbeitMin(e));
  if(z.anfahrtMin!=null)v.anfahrt_hm=fmtHM(z.anfahrtMin);
  var cols=sc.rows.cols,rows=(e.rows||[]).filter(function(r){return !saRowLeer(r)&&cols.some(function(c){return String(r[c.k]||'').trim()})});
  var sg=e.signer||{},line=[sg.name,sg.ort,fmtDate(sg.datum)].filter(function(x){return x&&String(x).trim()}).join(', ');
  if(!(e.sig&&e.sig.kunde)&&e.ohneSig)line=(lg==='en'?'Without customer signature – recorded on ':t_('Ohne Unterschrift des Kunden – vermerkt am '))+fmtDate(isoOf(e.ohneSig.at))+(line?' · '+line:'');
  v.servicegang_info=(lg==='en'?'Service visit ':t_('Servicegang '))+(e.lauf||1)+(a.nr?(lg==='en'?' · Order ':t_(' · Auftrag '))+a.nr:'')+(f.datum?' · '+fmtDate(f.datum):'');
  if(e.type!=='IA'){var gpt=geraetePaarText(a);if(gpt)v.geraet_modell=gpt}
  if(lg==='en'){Object.keys(labels).forEach(function(kk){labels[kk]=trEn(labels[kk])});if(mu.offen&&!labels.offen)labels.offen='Open items / follow-up visit'}
  return {lang:lg,type:e.type,titleOverlay:e.type==='SR'?(lg==='en'?'SERVICE REPORT – ON-SITE SERVICE':t_('SERVICERAPPORT SERVICEEINSATZ')):'',values:v,checks:ch,multis:mu,labels:labels,rows:rows,skip:skip,sig:{png:e.sig&&e.sig.kunde?e.sig.kunde.png:null,line:line},closed:!!e.schliesstAuftrag,
    meta:{title:lg==='en'?(e.type==='IA'?'Installation and handover':'Service report on-site service'):t_(sc.long),form:sc.code,nrLabel:lg==='en'?'Order no.':t_(sc.nrLabel),nr:a.nr||'',kunde:lg==='en'?kNameEn(k):kNameL(k)}};
}
function infoData(e){
  var a=auftragOf(e),sc=SCHEMA[e.type],f=e.f||{},z=e.zeit||{},lg=aLang(a);
  function sel(id){var out=[];sc.sections.forEach(function(s){(s.items||[]).forEach(function(it){if(it.id===id)it.opts.forEach(function(o){if(f[o[0]])out.push(lg==='en'?trEn(o[1]):t_(o[1]))})})});return out.join(', ')}
  var cols=sc.rows.cols,rows=(e.rows||[]).filter(function(r){return !saRowLeer(r)&&cols.some(function(c){return String(r[c.k]||'').trim()})});
  return {lang:lg,type:e.type,lauf:e.lauf,formLong:lg==='en'?(e.type==='IA'?'Installation and handover':(e.type==='WR'?'Workshop report':'Service report on-site service')):t_(sc.long),datum:fmtDate(f.datum),staffLabel:lg==='en'?(e.type==='IA'?'Installer(s)':'Technician'):t_(sc.staffLabel),staff:f[sc.staffKey]||'',
    geraet:e.type==='IA'?(sel('art')||''):(geraetePaarText(a)||[f.geraet_modell].filter(Boolean).join(', ')),
    fehler:[sel('symptom'),f.symptom_frei,f.fehler_kunde].filter(Boolean).join('. '),befund:'',arbeiten:e.type==='IA'?(f.bemerkungen||f.offen||''):[String(f.befund||'').trim(),String(f.arbeiten||'').trim()].filter(Boolean).join('\n\n'),
    material:rows.map(function(r){return e.type==='IA'?[r.geraet,r.raum,r.serie?'SN '+r.serie:''].filter(Boolean).join(', '):[r.menge?r.menge+(r.einheit&&r.einheit!=='Stk.'?' '+r.einheit:' ×'):'',r.bezeichnung,r.artnr?'('+r.artnr+')':''].filter(Boolean).join(' ')}).join('\n'),
    arbeitszeit:arbeitMin(e)?fmtHM(arbeitMin(e))+' h':'–',anfahrt:z.anfahrtMin!=null?fmtHM(z.anfahrtMin)+' h':'–',ergebnis:sel('ergebnis'),
    weiter:lg==='en'?(e.schliesstAuftrag?'No further work is planned.':(f.ergebnis_folgetermin?'Follow-up visit needed.':(e.type==='IA'&&String(f.bemerkungen||f.offen||'').trim()?'See remarks.':''))):(e.schliesstAuftrag?t_('Keine weiteren Arbeiten vorgesehen.'):(f.ergebnis_folgetermin?t_('Folgetermin nötig.'):(e.type==='IA'&&String(f.bemerkungen||f.offen||'').trim()?t_('Siehe Bemerkungen.'):''))),
    sigAt:e.sig&&e.sig.kunde?fmtStamp(e.sig.kunde.at):'',sigName:(e.signer||{}).name||''};
}
function makeDoc(a,typ,e,opt){
  var k=kundeOf(a),now=Date.now(),d={id:newId(),typ:typ,createdAt:now,einsatzId:e?e.id:null};opt=opt||{};
  if(typ==='servicerapport'){d.title=SCHEMA[e.type].long+' · '+egBez(e);d.snap={input:e.type==='WR'?wrInput(e):(e.type==='SF'?sfInput(e):pdfInputFor(e))}}
  else if(typ==='infoblatt'){d.title='Infoblatt · '+egBez(e);d.snap={lang:aLang(a),kunde:clone(k),auftrag:{nr:a.nr},data:infoData(e)}}
  else if(typ==='zwischenbericht'){d.title='Zwischenbericht · '+egBez(e);d.snap={lang:aLang(a),kunde:clone(k),auftrag:{nr:a.nr},data:infoData(e),zwischen:true}}
  else if(typ==='gutschrift'){var si=opt.stornoIndex||0,s=(a.rechnungStorniert||[])[si]||{};d.title='Gutschrift · '+(s.nr||a.nr||'');d.snap={lang:aLang(a),kunde:clone(k),auftrag:{nr:a.nr},storno:s}}
  else if(typ==='teilrechnung'){var ti=opt.teilIndex||0,tr=teilrechnungen(a)[ti]||{},st2=settings(),tn=trNum(a,ti),base2=((a.rechnung&&a.rechnung.nr)||ensureRechnung(a).nr||'').replace(/-K\d+$/,'');
    var tre={nr:base2+'-'+trBst(a,ti)+tn,datum:tr.datum||todayISO(),betreff:(aLang(a)==='en'?'Partial invoice ':t_('Teilrechnung '))+tn+(a.nr?' · '+(aLang(a)==='en'?'Order ':t_('Auftrag '))+a.nr:''),positionen:[{text:(aLang(a)==='en'?'Partial invoice ':t_('Teilrechnung '))+tn+(tr.grund?' — '+tr.grund:''),menge:1,einheit:'',preis:+tr.betrag||0,mw:'inkl'}],rabatt:0,bemerkung:(aLang(a)==='en'?'Fixed partial invoice.':t_('Feste Teilrechnung.'))+(tr.grund?' '+tr.grund:'')};
    var tt2=totals(tre);d.title='Teilrechnung '+tn+' · '+tre.nr;d.stufe=0;
    d.snap={lang:aLang(a),kunde:clone(k),auftrag:{nr:a.nr,geraete:geraetePaarText(a),wort:geraeteWort(a)},rechnung:tre,settings:st2,mail:replyMail(),totals:tt2,stufe:0,brief:briefDaten(a,tre,tt2,st2),qr:qrDaten(a,tre,tt2,st2,k,aLang(a))}}
  else if(typ==='telefon'){var nt=nextTermin(a);d.title='Kundenanfrage';d.snap={kunde:clone(k),auftrag:{nr:a.nr,art:a.art,anfrage:clone(a.anfrage),notiz:a.notiz,notizen:notizenListe(a).map(function(n){return {at:n.at||0,by:n.by||'',text:n.text||''}}).concat(notizAlt(a)?[{at:0,by:'',text:notizAlt(a)}]:[])},termin:nt?terminLabel(nt):'',
    frueher:k?auftraegeOf(k).filter(function(x){return x.id!==a.id}).slice(0,3).map(function(x){return (x.nr||'Ohne Nr.')+': '+lastWork(x).replace(/&[^;]+;/g,'')}):[]}}
  else if(typ==='kv'||typ==='eu'){var eu=typ==='eu';d.title=eu?'Erste Übersicht':'Kostenvoranschlag'+(a.nr?' '+a.nr:'');kvPos(a);d.snap={mode:eu?'eu':'kv',gebuehr:eu?0:kvGebuehrFuer(a),lang:aLang(a),kunde:clone(k),auftrag:{nr:eu?'':a.nr},art:eu?(a.art||'reparatur'):auftragArt(a),kv:clone(a.kv||{}),geraet:geraeteText(a),leist:leistContext(a),settings:settings(),mail:replyMail(),signer:userName()&&!isAdmin()?userName():settings().unterzeichner,datum:todayISO(),zeilen:kvEntfaellt(a)?[]:kvAlle(a),fall:kvFall(a)}}
  else if(typ==='rechnung'){var re=ensureRechnung(a),st=settings(),tt=totals(re),stf=opt.stufe!=null?opt.stufe:reStufe(re);d.stufe=stf;
    if(stf){re.mahnAt=re.mahnAt||{};var schon=(re.versandLog||[]).some(function(x){return (x.stufe||0)===stf&&x.at>=(re.mahnAt[stf]||0)});if(!re.mahnAt[stf]||!schon)re.mahnAt[stf]=now}
    d.title=(stf?STUFE_LABEL[stf]+' · Rechnung '+reNrMitKennung(re):'Rechnung '+reNrListe(a,re).join(' + '));   /* 1.71: wie auf dem Dokument */
    var reC=clone(re);reC._abzugTotal=r2((+reC.anzahlung||0)+teilSumme(a));reC.nr=reNrMitKennung(re);   /* 1.70: Inhalt hinten */
    d.snap={lang:aLang(a),kunde:clone(k),auftrag:{nr:a.nr,geraete:geraetePaarText(a),wort:geraeteWort(a)},rechnung:reC,teilrechnungen:clone(teilrechnungen(a)),settings:st,mail:replyMail(),totals:tt,stufe:stf,brief:stf?mahnDaten(a,re,tt,st,stf):briefDaten(a,re,tt,st),qr:qrDaten(a,reC,tt,st,k,aLang(a))}}
  else if(typ==='auftragsinfos'){d.title='Auftragsinfos'+(e?' · '+egBez(e):'');d.snap={sections:collectInfo(e),nr:a.nr||'',lauf:e?e.lauf:'',datum:todayISO()}}
  d.srcAt=docSourceAt(a,d)+1;
  return d;
}
async function docBytes(d){
  if(!window.PDFLib)throw new Error('PDF-Modul fehlt');
  if(d.typ==='servicerapport'){var inp=d.snap.input;if(inp.type==='WR')return buildWerkstattPdf(inp);if(inp.type==='SF')return buildServiceAuftragPdf(inp);return buildServicePdf(window.PDFLib,b64ToBytes(TEMPLATE_B64[tplKey(inp.type,inp.lang)]),LAYOUT[inp.type],inp)}
  if(d.typ==='kv'||d.typ==='eu')return buildKvPdf(d.snap);
  if(d.typ==='infoblatt'||d.typ==='zwischenbericht')return buildInfoblattPdf(d.snap);
  if(d.typ==='auftragsinfos')return buildAuftragsinfosPdf(d.snap);
  if(d.typ==='gutschrift')return buildGutschriftPdf(d.snap);
  if(d.typ==='teilrechnung')return buildRechnungPdf(d.snap);
  if(d.typ==='telefon')return buildTelefonPdf(d.snap);
  if(d.typ==='rechnung')return buildRechnungPdf(d.snap);
}
function auftragKey(a){if(a.nr&&String(a.nr).trim())return fileSafe(a.nr);if(!a.fotoBase){a.fotoBase=fotoBase(a);touch(a,{meta:true})}return a.fotoBase}
/* Dokument-Dateiname: Nr._Art_Datum.pdf, z. B. A-2026-0042_SR1_2026-11-20.pdf; zeit=true hängt die Uhrzeit an (ersetzte Fassungen) */
function docFilename(a,d,zeit){
  var e=d.einsatzId?rec(d.einsatzId):null,s=d.snap||{},lf=e&&e.lauf?String(e.lauf):'',nr,art='';
  if(d.typ==='rechnung'){nr=(s.rechnung&&s.rechnung.nr)||(a.rechnung&&a.rechnung.nr)||auftragKey(a);art=d.stufe?'M'+d.stufe:'RE'}
  else if(d.typ==='teilrechnung'){nr=(s.rechnung&&s.rechnung.nr)||auftragKey(a);art='TR'}
  else if(d.typ==='gutschrift'){nr=(s.storno&&s.storno.nr)||auftragKey(a);art='GS'}
  else{
    if(a.kind==='uebersicht'){var k=kundeOf(a);nr=(k&&k.kundenNr)||fnShort(k&&(k.nachname||k.firma),14)||'Kunde'}else nr=auftragKey(a);
    art={kv:'KV',eu:'EU',telefon:'KA'}[d.typ]||'';
    if(d.typ==='servicerapport')art=(e&&e.type==='IA'?'IN':(e&&e.type==='WR'?'WR':(e&&e.type==='SF'?'SA':'SR')))+lf;
    else if(d.typ==='infoblatt')art='IB'+lf;else if(d.typ==='zwischenbericht')art='ZB'+lf;else if(d.typ==='auftragsinfos')art='AI'+lf;
  }
  return fnJoin(nr,art||String(d.typ||'DOK').toUpperCase().slice(0,3),fnD(d.createdAt),zeit?fnT(d.createdAt):'')+'.pdf';
}
function naechsteNr(){var y=new Date().getFullYear(),max=0;recs('auftrag').forEach(function(a){var m=new RegExp('^A-'+y+'-(\\d+)$').exec(String(a.nr||'').trim());if(m)max=Math.max(max,+m[1])});return 'A-'+y+'-'+('000'+(max+1)).slice(-4)}
function normNr(v){v=String(v||'').trim().toUpperCase();if(!v)return '';var y=new Date().getFullYear();
  if(/^\d{1,4}$/.test(v))return 'A-'+y+'-'+('000'+v).slice(-4);
  if(/^\d{4}-\d+$/.test(v))return 'A-'+v;
  if(/^A\d/.test(v))return 'A-'+v.slice(1);
  return v}
async function docCreate(a,typ,e,download,opt){
  try{
    var d=makeDoc(a,typ,e,opt);await docBytes(d);
    var jetzt=Date.now();(a.docs||[]).forEach(function(x){if(docAktiv(x)&&docSlot(x)===docSlot(d)){x.ersetztAt=jetzt;x.ersetztDurch=d.id}});a.docs=(a.docs||[]).concat([d]);
    if(typ==='rechnung'&&!d.stufe){var re=a.rechnung;re.lastExportAt=Date.now();if(!re.firstExportAt){re.firstExportAt=re.lastExportAt;re.changedAfterExport=false;re.showChangeNote=false}}
    touch(a,{meta:true,now:true});
    if(download)await docDownload(a,d);else if(!(opt&&opt.silent))toast(d.title+' gespeichert');
    refreshView();return d;
  }catch(err){console.error(err);toast('PDF konnte nicht erstellt werden')}
}
async function docDownload(a,d){try{var b=await docBytes(d);if(await saveFile(docFilename(a,d),b,'application/pdf'))toast('PDF geladen: '+docFilename(a,d))}catch(e){console.error(e);toast('PDF konnte nicht erstellt werden')}}

/* ---------- Erfassen: neuer Auftrag ---------- */
var NEWKIND={telefon:{t:'Kundenanfrage',d:'Telefon, Laden oder E-Mail: als Auftrag oder als Pendenz festhalten (Rückruf, Support, Reklamation).',ic:'phone'},
  termin:{t:'Auftrag vorerfassen',d:'Mit Termin. Erscheint auf der Startseite unter Heute, Bevorstehend oder Verpasst.',ic:'sync'},
  SR:{t:'Serviceeinsatz jetzt',d:'Beim Kunden vor Ort. Servicegang sofort beginnen.',ic:'wrench'},WR:{t:'Werkstattreparatur',d:'Gerät in der Werkstatt, ohne Anfahrt.',ic:'wrench'},IA:{t:'Installation starten',d:'Vorerfasste Installation antippen: Die Zeit läuft sofort.',ic:'speaker'},
  bestellung:{t:'Bestellung',d:'Produkte aus dem Katalog wählen, mit oder ohne späteren Servicegang.',ic:'box'},
  eu:{t:'Erste Übersicht',d:'Schnelle, unverbindliche Kostenschätzung ohne Auftrag.',ic:'invoice'},
  laden:{t:'Ladenbesuch',d:'Kunde im Laden: Reklamation, Rückruf oder Support festhalten. Kommt in die Pendenzen.',ic:'laden'}};
I.laden='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 9.5 5 4h14l1.5 5.5"/><path d="M3.5 9.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5"/><path d="M5 12v8h14v-8"/><path d="M10 20v-4.5h4V20"/></svg>';
var NF={};
function newDialog(kundeId){
  var keepFoto=NF&&NF.foto;
  NF={kind:null,kundeId:kundeId||null,addTo:null,foto:keepFoto||null};
  var banner=NF.foto?'<div class="note" style="margin:0 0 12px">'+I.camera+' Foto als Vorlage angehängt. <button type="button" class="linkbtn" data-act="nf-foto-view">ansehen</button> · <button type="button" class="linkbtn" data-act="nf-foto-del">'+I.trash+'entfernen</button></div>':'';
  var fototile=NF.foto?'':'<button class="tile" data-act="nf-foto"><span style="color:var(--accent)">'+I.camera+'</span><b>'+(isPC()?'Aus Foto / Scan starten':'Aus Foto starten')+'</b><span>Bestehendes Auftragsblatt fotografieren – als Vorlage anhängen, dann Art und Kunde wählen und ausfüllen.</span></button>';
  openDialog('<h2>Neu erfassen</h2>'+banner+'<p>Was möchtest du anlegen?</p><input type="file" id="nfFotoFile" accept="image/*" hidden><div class="tiles">'+['sg','telefon','foto','eu','verkauf','bestellung'].map(function(k){if(k==='foto')return fototile;var n=NEWKIND[k];if(k==='sg')return '<button class="tile" data-act="nf-sg">'+I[n.ic]+'<b>'+n.t+'</b><span>'+n.d+'</span></button>';
    return '<button class="tile" data-act="nf-kind" data-k="'+k+'">'+I[n.ic]+'<b>'+n.t+'</b><span>'+n.d+'</span></button>'}).join('')+'</div><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button></div>');
  var fi=$('#nfFotoFile');if(fi)fi.onchange=function(){var f=this.files&&this.files[0];this.value='';if(f)nfFotoRead(f)};
}
function nfFotoRead(file){
  if(!file||!/^image\//.test(file.type)){toast('Bitte ein Foto wählen.');return}
  var r=new FileReader();r.onload=function(){var img=new Image();img.onload=function(){
    var mx=1600,sc=Math.min(1,mx/Math.max(img.width,img.height)),cw=Math.max(1,Math.round(img.width*sc)),ch=Math.max(1,Math.round(img.height*sc));
    var cv=document.createElement('canvas');cv.width=cw;cv.height=ch;cv.getContext('2d').drawImage(img,0,0,cw,ch);
    NF.foto=cv.toDataURL('image/jpeg',0.8);newDialog(NF.kundeId);
  };img.onerror=function(){toast('Das Bild liess sich nicht laden.')};img.src=r.result};r.readAsDataURL(file);
}
function nfKunde(){
  if(NF.kundeId)return nfDetails();
  var tt=NEWKIND[NF.kind]?NEWKIND[NF.kind].t+': Kunde':(NF.kind==='assign'?'Kunde zuordnen':'Kunde erfassen');
  openDialog('<h2>'+tt+'</h2>'+(NF.kind==='verkauf'?'<div class="actions" style="margin:0 0 14px"><button type="button" class="btn primary" data-act="vk-anonym">Anonym, ohne Kunde</button></div>':'')+'<span class="lab">Bestehenden Kunden suchen</span><label class="search" style="display:block;margin:8px 0 6px"><span class="vh">Kunde suchen</span>'+I.search+'<input id="kq" type="search" placeholder="Name, Kunden-Nr., Telefon …" autocomplete="off"></label>'+
    '<p class="hint" style="margin:0 0 8px">Antippen übernimmt alle Kundendaten in den Auftrag.</p><div id="kres"></div>'+
    '<h3 style="margin:22px 0 4px;font-size:16px">Oder neuen Kunden erfassen</h3><p class="hint" style="margin:0 0 12px">Der neue Kunde wird in der Kundendatenbank (Register „Kunden“) gespeichert und erhält die Kunden-Nr. '+esc(naechsteKundenNr())+'. Ist er schon erfasst, erscheint beim Tippen ein Hinweis.</p>'+kundeFormHTML({},'nk')+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="nk-save">Neuen Kunden speichern und weiter</button></div>',{modal:true});
  NF.nk={};renderKres('');
}
function renderKres(q){
  var el=$('#kres');if(!el)return;q=q.trim().toLowerCase();
  if(!q){el.innerHTML='';return}
  var list=recs('kunde').filter(function(k){var t=[kName(k),k.firma,kTelText(k),kTelDigits(k),kAddr(k),mailsText(k),k.kundenNr].join(' ').toLowerCase();return q.split(/\s+/).every(function(w){return suchHat(t,w)||(digits(w).length>=4&&kTelDigits(k).indexOf(digits(w))>=0)})}).slice(0,8);
  el.innerHTML=list.length?list.map(function(k){return '<button class="pickrow" data-act="nf-pick" data-id="'+k.id+'"><b>'+esc(kName(k))+(k.kundenNr?' · Kunden-Nr. '+esc(k.kundenNr):'')+'</b><span>'+esc(kAddr(k))+(kTel1(k)?' · '+esc(kTelText(k)):'')+'</span></button>'}).join(''):'<div class="emptyline">Kein Kunde gefunden. Unten neu erfassen.</div>';
}
