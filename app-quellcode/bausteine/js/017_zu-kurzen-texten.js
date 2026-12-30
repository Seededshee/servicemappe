/* ---------- «?» zu kurzen Texten (ab 1.29) ----------
   Sichtbar bleibt eine kurze Zeile mit der Kernaussage. Der Rest steht hinter dem «?»: am PC beim Drüberfahren, am Handy beim Antippen.
   Antippen hält den Text fest; nochmals antippen, Escape oder ein Tipp daneben schliesst ihn. */
function qh(t){return t?'<button type="button" class="qh" data-qh="'+esc(t)+'" aria-label="Mehr dazu" aria-expanded="false">?</button>':''}
(function(){var tip=null,cur=null,pin=false;
  function hide(){if(tip){tip.remove();tip=null}if(cur)cur.setAttribute('aria-expanded','false');cur=null;pin=false}
  function place(){if(!tip||!cur)return;if(!cur.isConnected){hide();return}
    var r=cur.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,vw=document.documentElement.clientWidth||window.innerWidth,vh=window.innerHeight;
    if(r.bottom<0||r.top>vh){hide();return}
    var x=Math.max(8,Math.min(vw-w-8,r.left+r.width/2-w/2)),y=r.bottom+8;if(y+h>vh-8)y=Math.max(8,r.top-h-8);
    tip.style.left=Math.round(x)+'px';tip.style.top=Math.round(y)+'px'}
  function show(b,p){if(cur===b&&tip){if(p)pin=true;return}hide();cur=b;pin=!!p;b.setAttribute('aria-expanded','true');
    tip=document.createElement('div');tip.className='qhtip'+(b.closest&&b.closest('.nocur')?' nocur':'');tip.setAttribute('role','tooltip');tip.textContent=b.getAttribute('data-qh')||'';document.body.appendChild(tip);place()}
  function qOf(ev){var t=ev.target;return t&&t.closest?t.closest('.qh'):null}
  var hov=!!(window.matchMedia&&window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  document.addEventListener('mouseover',function(ev){if(!hov)return;var b=qOf(ev);if(b)show(b,false);else if(cur&&!pin)hide()});
  document.addEventListener('focusin',function(ev){var b=qOf(ev);if(b)show(b,false);else if(cur&&!pin)hide()});
  document.addEventListener('click',function(ev){var b=qOf(ev);
    if(b){ev.preventDefault();ev.stopPropagation();if(cur===b&&pin)hide();else show(b,true);return}
    if(cur)hide()},true);
  window.addEventListener('scroll',function(){if(cur)place()},true);   /* mitwandern; verschwindet, wenn das «?» aus dem Bild ist */
  window.addEventListener('resize',function(){if(cur)place()});
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&cur)hide()});
})();
function ddGroupHTML(e,it,mode){var f=e.f||{};
  var sel=optsOn(it,f).filter(function(o){return f[o[0]]===true}).map(function(o){return o[1]});
  if(it.free&&String(f[it.free.k]||'').trim())sel.push(f[it.free.k]);
  var na=it.id&&f['na_'+it.id],summ=sel.length?sel.join(', '):(na||sgFrei(it)?'entfällt':'auswählen …');
  return '<details class="ddgrp"'+(sel.length?' open':'')+'><summary><span class="lab">'+esc(it.l)+(mode==='multi'?' <span class="hint">· mehrere</span>':'')+'</span><span class="ddsum">'+esc(summ)+'</span>'+I.chev+'</summary><div class="ddbody"><div class="seg">'+optBtns(e,it,mode,mode==='multi'?'chip':'')+'</div>'+(it.free?freeHTML(e,it.free):'')+'</div></details>';}
function itemHTML(e,it){
  var f=e.f||{};
  if(!itemOn(it,f))return '';
  if(it.id==='abrechnung')return abrSgHTML(e,it);   /* ab 1.30: gilt für den ganzen Auftrag */
  if(it.grid)return '<div class="grid">'+it.grid.map(function(x){return fieldHTML(e,x)}).join('')+'</div>';
  if(it.stack)return '<div class="stack">'+it.stack.map(function(x){return fieldHTML(e,x)}).join('')+'</div>';
  switch(it.type){
    case 'sub':return '<h3 class="sub3">'+esc(it.t)+qh(it.tip)+'</h3>';
    case 'note':return '<div class="note'+(it.warn?' warn':'')+'">'+esc(it.text)+'</div>';
    case 'single':return it.dd?ddGroupHTML(e,it,'single'):'<div class="grp"><span class="lab">'+esc(it.l)+'</span>'+ghint(it)+'<div class="seg">'+optBtns(e,it,'single','')+'</div>'+(it.free?freeHTML(e,it.free):'')+'</div>';
    case 'multi':return it.dd?ddGroupHTML(e,it,'multi'):'<div class="grp"><span class="lab">'+esc(it.l)+' <span class="hint">· mehrere</span></span>'+ghint(it)+'<div class="seg">'+optBtns(e,it,'multi','chip')+'</div>'+(it.free?freeHTML(e,it.free):'')+'</div>';
    case 'vorlage':return formVorlageHTML(it.typ,it.target);
    case 'ddins':{var dio=it.opts?it.opts.map(function(o){return Array.isArray(o)?o[0]:o}):(it.list?it.list.map(function(x){return x[0]}):[]);
      return '<div class="grp"><select class="ddins-sel" data-ddins="'+it.target+'" aria-label="'+esc(it.l)+' einfügen …"><option value="">'+esc(it.l)+' einfügen …</option>'+dio.map(function(o){return '<option value="'+esc(o)+'">'+esc(o.length>60?o.slice(0,58)+' …':o)+'</option>'}).join('')+'</select></div>';}
    case 'hints':{var lst=it.list.filter(function(x){return !(x[1]&&!x[1](f))});
      return '<div class="grp"><span class="lab">'+esc(it.l)+'</span><span class="fhint">Antippen fügt den Satz ins Feld darunter ein, nochmals antippen entfernt ihn.</span><div class="seg" style="margin-top:8px">'+lst.map(function(x,i){var used=String(f[it.target]||'').indexOf(x[0])>=0;
        return '<button type="button" class="chip" data-act="hint" data-t="'+it.target+'" data-v="'+esc(x[0])+'" aria-pressed="'+used+'" style="text-align:start;white-space:normal;min-height:44px;padding:8px 14px">'+esc(x[0])+'</button>'}).join('')+'</div></div>';}
    case 'checks':return '<div class="grp">'+(it.l?'<span class="lab">'+esc(it.l)+'</span>':'')+ghint(it)+'<div class="checks">'+optsOn(it,f).map(function(o){
        return '<button type="button" class="check" data-act="opt" data-mode="multi" data-k="'+o[0]+'" data-gid="'+(it.id||'')+'" aria-pressed="'+(f[o[0]]===true)+'"><span class="box">'+I.check+'</span>'+esc(o[1])+'</button>'}).join('')+
        (it.id?'<button type="button" class="check" data-act="na" data-gid="'+it.id+'" data-group="'+it.opts.map(function(o){return o[0]}).join(',')+'" aria-pressed="'+!!f['na_'+it.id]+'"><span class="box">'+I.check+'</span><span style="color:var(--ink-3)">Entfällt (trifft nicht zu)</span></button>':'')+'</div></div>';
    case 'steps':return ghint(it)+'<ol class="steps">'+it.opts.map(function(o,i){var on=f[o[0]]===true;
        return '<li><button type="button" class="step" data-act="opt" data-mode="multi" data-k="'+o[0]+'" data-gid="'+it.id+'" aria-pressed="'+on+'"><span class="num">'+(i+1)+'</span>'+esc(o[1])+'<span class="st">'+(on?'Erledigt':'Offen')+'</span></button></li>'}).join('')+'</ol>'+
        '<button type="button" class="chip na" data-act="na" data-gid="'+it.id+'" data-group="'+it.opts.map(function(o){return o[0]}).join(',')+'" aria-pressed="'+!!f['na_'+it.id]+'" style="margin:10px 0 24px">Entfällt (trifft nicht zu)</button>';
    case 'led':{
      var v=f.led||'',sel=f.led_andere?'__andere':(v===''?'':(v==='–'?'–':(LED_OPTS.indexOf(v)>=0?v:'__andere')));
      return '<div class="fld" style="margin-bottom:22px"><label class="lab" for="ledSel">LED: Farbe und Rhythmus</label><select id="ledSel" data-act-change="led">'+
        '<option value=""'+(sel===''?' selected':'')+'>Bitte wählen …</option><option value="–"'+(sel==='–'?' selected':'')+'>Entfällt (trifft nicht zu)</option>'+
        LED_OPTS.map(function(o){return '<option'+(sel===o?' selected':'')+'>'+esc(o)+'</option>'}).join('')+'<option value="__andere"'+(sel==='__andere'?' selected':'')+'>Andere (Freitext) …</option></select>'+
        (sel==='__andere'?'<input data-k="led" value="'+esc(v)+'" placeholder="Farbe und Rhythmus beschreiben" style="margin-top:8px;width:100%;min-height:50px;padding:10px 12px;border:0;border-bottom:1.5px solid var(--line-strong);border-radius:8px 8px 2px 2px;background:var(--field);font-size:18px">':'')+ghint(it)+'</div>';}
    case 'timer':return timerHTML(e,false);
    case 'km':return kmFeldHTML(e);
    case 'rows':return rowsHTML(e);   /* ab 1.30: der Hinweis steht im Abschnitt bzw. bei den Preisen */
    case 'netrows':return netzLeer(e)?'<p class="hint" style="margin:6px 0 18px">Bei Bedarf oben wählen, dann erscheinen die Felder.</p>':netrowsHTML(e);
  }
  return '';
}
function netrowsHTML(e){var f=e.f||{},list=(f.netze&&f.netze.length)?f.netze:[{}];
  return '<div class="netrows">'+list.map(function(n,i){return netEntryHTML(n,i,list.length)}).join('')+'<button type="button" class="linkadd" data-act="net-add">+ Netzwerk</button></div>';}
function netEntryHTML(n,i,total){n=n||{};var fix=n.fix||[];
  var fixh='<div class="fixwrap"><p class="fhint" style="margin:12px 0 6px">Feste IP-Adressen für Geräte im Netz.'+qh('Hier können feste IP-Adressplätze für Multiroomgeräte, Fernbedienungen und Handheld-Devices erfasst werden.')+'</p>'+
    fix.map(function(x,j){return '<div class="fixrow"><label class="fld"><span class="lab">Gerät</span><input data-ni="'+i+'" data-fj="'+j+'" data-fk="dev" value="'+esc(x.dev||'')+'" autocomplete="off"></label><label class="fld"><span class="lab">Fix-IP</span><input data-ni="'+i+'" data-fj="'+j+'" data-fk="ip" value="'+esc(x.ip||'')+'" autocomplete="off"></label><button type="button" class="chip fixx" data-act="netfix-del" data-i="'+i+'" data-j="'+j+'" aria-label="Entfernen">×</button></div>'}).join('')+
    '<button type="button" class="linkadd" data-act="netfix-add" data-i="'+i+'">+ Fix-IP</button></div>';
  return '<div class="netrow"><div class="netrow-h"><span class="lab">Netzwerk '+(i+1)+'</span>'+(total>1?'<button type="button" class="chip" data-act="net-del" data-i="'+i+'" aria-label="Entfernen">×</button>':'')+'</div><div class="grid">'+NET_FLD.map(function(fl){return '<label class="fld"><span class="lab">'+esc(fl[1])+'</span><input data-ni="'+i+'" data-nk="'+esc(fl[0])+'" value="'+esc(n[fl[0]]||'')+'" autocomplete="off"></label>'}).join('')+'</div>'+fixh+'</div>';}
function rowsHTML(e){
  var rs=SCHEMA[e.type].rows,rows=e.rows||[],h=(S.sgAbr?'':'<p class="hint" style="margin:4px 0 0">Preise setzt das Büro.'+qh('Im Servicegang erfasst du nur, was verbaut oder geliefert wurde. Preise und MWST trägt das Büro im Auftrag ein: Abrechnung, Aufwand, «Ansatz, Anfahrt, Kosten».')+'</p>')+'<div class="items" style="margin-top:10px">';
  if(!rows.some(saRowZeigen))h+='<div class="note">'+esc(rs.empty)+'</div>';
  rows.forEach(function(r,i){if(!saRowZeigen(r))return;
    h+='<div class="item"><div class="item-head"><b>'+esc(rs.item)+' '+(i+1)+'</b><span style="display:flex;gap:6px"><button type="button" class="btn ghost" data-act="kat-open" data-k="row" data-i="'+i+'">'+I.table+'Katalog</button>'+(e.type!=='IA'?'<button type="button" class="btn ghost" data-act="et-open" data-i="'+i+'">'+I.box+'Ersatzteil</button>':'')+'<button type="button" class="btn ghost danger" data-act="delrow" data-i="'+i+'">'+I.trash+'Entfernen</button></span></div><div class="grid">'+
      rs.cols.map(function(c){return '<label class="fld'+(c.wide?' wide':'')+'"><span class="lab">'+esc(c.l)+'</span><input data-row="'+i+'" data-col="'+c.k+'" value="'+esc(r[c.k]||'')+'"'+(c.num?' inputmode="decimal"':'')+(c.ph?' placeholder="'+esc(c.ph)+'"':'')+' autocomplete="off"></label>'}).join('')+
      (S.sgAbr?'<label class="fld"><span class="lab">Preis pro Stück CHF</span><div class="fldrow"><input data-row="'+i+'" data-col="preis" inputmode="decimal" value="'+esc(r.unbekannt?'':(r.preis||''))+'"'+(r.unbekannt?' disabled placeholder="offen"':'')+'>'+
        '<button type="button" class="chip pchip" data-act="row-unk" data-i="'+i+'" aria-pressed="'+!!r.unbekannt+'">Preis offen</button></div><span class="fhint">„Preis offen“, wenn der Preis noch nicht feststeht. Auf der Rechnung steht dann „Preis folgt“.</span></label>'+
        '<label class="fld"><span class="lab">MWST</span>'+mwSelHTML('data-row="'+i+'" data-col="mw"',r)+'</label>':'')+'</div></div>';
  });
  return h+'</div><div class="actions"><button type="button" class="btn primary" data-act="kat-open" data-k="row">'+I.table+'Aus Gerätekatalog</button>'+(e.type!=='IA'?'<button type="button" class="btn" data-act="et-open">'+I.box+'Ersatzteileliste</button>':'')+'<button type="button" class="btn" data-act="addrow">'+I.plus+esc(rs.add)+' (frei)</button></div>';
}

/* Zeiterfassung */
function timerHTML(e,big){
  var run=laeuft(e),ms=gemessenMs(e),z=e.zeit||{},n=segs(e).length,k=z.korr||0,gm=Math.round(ms/60000),am=arbeitMin(e);
  var sub;
  if(run)sub='Läuft seit '+esc(fmtStamp(segs(e).filter(function(s){return !s.stop})[0].start).split(', ')[1])+'. Die Uhr läuft weiter, auch wenn das Gerät gesperrt ist.';
  else if(n||k)sub='Gestoppt. Für Formular und Rechnung gilt '+fmtHM(am)+' h'+(k?(n?' (gemessen '+fmtHM(gm)+' h, von Hand '+(k>0?'ergänzt':'gekürzt')+')':' (von Hand nachgetragen)'):'')+'. Die Zeit lässt sich bis zum Abschluss jederzeit ändern.';
  else sub=e.type==='WR'?'Werkstatt: Arbeitszeit mit „Zeit nachtragen“ von Hand eintragen.':'Noch nicht gestartet. Start vergessen? Mit „Zeit nachtragen“ die Arbeitszeit von Hand eintragen.';
  return '<div class="timer"><span class="lab">Arbeitszeit des Servicegangs</span><div class="clock'+(run?' run':'')+'" data-tick="'+e.id+'">'+fmtClock(zeitMs(e))+'</div>'+
    '<div class="sub">'+sub+'</div>'+
    '<div class="actions">'+(run?'<button class="btn stop" data-act="t-stop">Stopp</button>':((e.type==='WR'||n)?'':'<button class="btn go" data-act="t-start">Start</button>'))+
    (!run?'<button class="btn" data-act="w-zeit">'+I.pen+(n||k?'Zeit ändern':'Zeit nachtragen')+'</button>':'')+
    ((n||k)&&!run?'<button class="btn" data-act="t-reset">Zurücksetzen</button>':'')+'</div></div>';
}
setInterval(tickTimers,1000);

/* Vorbereitung (intern) */
function prepHTML(e,sec){
  var z=e.zeit||{},st=settings(),t=e.termin||{};
  var h=introTitle(sec)+'<span class="lab">Stundenansatz für diesen Servicegang</span><span class="fhint">Gilt für die Arbeitszeit dieses Servicegangs. Beträge anpassen unter Einstellungen.</span><div class="bigchoice" style="margin-top:8px">'+st.ansaetze.map(function(v){
    return '<button data-act="ansatz" data-v="'+v+'" aria-pressed="'+(+z.ansatz===+v)+'">CHF '+v+'<small>pro Stunde</small></button>'}).join('')+'</div>';
  h+='<div class="grid">'+(e.type==='WR'?'':'<div class="fld"><span class="lab">Anfahrt (Zeit)</span><button class="valbtn" data-act="w-anfahrt">'+(z.anfahrtMin==null?'<span>nicht angegeben</span>':fmtHM(z.anfahrtMin)+' h')+I.chev+'</button>'+anfHintHTML(e)+'</div>')+
    '</div>';   /* ab 1.30: der Termin steht unter «Kunde und Termin», die Uhr unter «Zeit» */
  if(e.type!=='WR')h+='<p class="hint">Anfahrt wird je angebrochene '+(st.rundungAnfahrt>=60?'Stunde':st.rundungAnfahrt+' Minuten')+' verrechnet, Arbeitszeit je angebrochene '+(st.rundungArbeit>=60?'Stunde':st.rundungArbeit+' Minuten')+'. Anpassen unter Einstellungen.</p>';
  return h;
}
/* Kunde */
function kundeSecHTML(e,sec){
  var a=auftragOf(e),k=kundeOf(a);
  if(!k)return introTitle(sec)+terminFeldHTML(e)+'<div class="note warn">Diesem Auftrag ist noch kein Kunde zugeordnet.</div><button class="btn primary" data-act="a-kunde-wechseln">'+I.search+'Kunden suchen oder neu erfassen</button>';
  return introTitle(sec)+terminFeldHTML(e)+'<div class="actions" style="margin:0 0 6px"><button class="btn" data-act="a-kunde-wechseln">'+I.search+'Anderen Kunden suchen und zuordnen</button></div>'+
    '<p class="hint" style="margin:0 0 18px">Suche nach Name, Kunden-Nr., Telefon oder Adresse. Ein gefundener Kunde füllt alle Felder aus.</p>'+kundeFormHTML(k,'kd');
}
/* Kosten (intern) */
/* Eine Funktion, zwei Stellen: die Frage „Wurden alle Kostenpunkte erfasst?“ (Eingabeform und Abschluss) */
function kostenAlleHTML(e){
  var ko=e.kosten||{},nz=String(ko.notiz||'');
  var h='<span class="lab" style="font-size:16px;color:var(--ink)">Wurden alle Kostenpunkte erfasst?</span>'+
    '<span class="fhint">Nur «Ja», wenn nichts mehr nachkommt.'+qh('Nur „Ja“, wenn nichts mehr nachkommt. Bei „Nein“ erinnert die Rechnung unter „Noch offen“ daran.')+'</span>'+
    '<div class="seg" style="margin-top:8px">'+
    '<button data-act="k-alle" data-eid="'+esc(e.id)+'" data-v="1" aria-pressed="'+(ko.alle===true)+'">Ja, alles erfasst</button>'+
    '<button data-act="k-alle" data-eid="'+esc(e.id)+'" data-v="0" aria-pressed="'+(ko.alle===false)+'">Nein, es ist noch etwas offen</button></div>';
  if(ko.alle===false){
    h+='<div class="fld"><span class="lab">Was ist noch offen und noch nicht verrechnet?</span><div class="seg" style="margin:0 0 8px">'+
      ['KV-Gebühr','effektive Reparaturkosten','Versandkosten','alle Angaben ohne Gewähr'].map(function(x){return '<button type="button" class="chip" data-act="k-notiz" data-eid="'+esc(e.id)+'" data-v="'+esc(x)+'" aria-pressed="'+(nz.indexOf(x)>=0)+'">'+esc(x)+'</button>'}).join('')+
      '</div><textarea data-kosten-eid="'+esc(e.id)+'" rows="3" placeholder="z. B. Netzteil nachbestellt, Preis folgt">'+esc(nz)+'</textarea></div>';
  }
  return h;
}
function kostenHTML(e,sec){
  var z=e.zeit||{},st=settings(),lines=kostenZeilen(e),sum=summe(lines),ko=e.kosten||{},gm=Math.round(gemessenMs(e)/60000);
  var h=introTitle(sec);
  h+='<div class="grid"><div class="fld"><span class="lab">Gemessene Arbeitszeit</span><div class="valbtn" style="cursor:default">'+fmtHM(gm)+' h'+(laeuft(e)?'<span>läuft noch</span>':'')+'</div></div>'+
    '<div class="fld"><span class="lab">Arbeitszeit für den Abschluss</span><button class="valbtn" data-act="w-zeit">'+fmtHM(arbeitMin(e))+' h'+((z.korr||0)?'<span>von Hand '+(z.korr>0?'+':'–')+Math.abs(z.korr)+' Min.</span>':'')+I.chev+'</button><span class="fhint">Antippen, um die Zeit nachzutragen oder zu ändern, z. B. wenn der Start vergessen ging.</span></div>'+
    '<div class="fld"><span class="lab">Stundenansatz</span><button class="valbtn" data-act="go" data-sec="vorbereitung">'+(z.ansatz?'CHF '+z.ansatz:'<span>noch nicht gewählt</span>')+I.chev+'</button></div>'+
    '<div class="fld"><span class="lab">Anfahrt</span><button class="valbtn" data-act="go" data-sec="vorbereitung">'+(z.anfahrtMin==null?'–':fmtHM(z.anfahrtMin)+' h')+'</button></div></div>';
  if(laeuft(e))h+='<div class="note warn">Die Zeiterfassung läuft noch. <button class="btn stop" data-act="t-stop" style="margin-left:8px">Jetzt stoppen</button></div>';
  h+='<h3 style="margin:8px 0 4px;font-size:17px">Kostenpunkte dieses Servicegangs</h3>'+(lines.length?lines.map(function(l){
    return '<div class="costline'+(l.unbekannt?' unk':'')+'">'+esc(l.text)+'<span>'+String(Math.round(l.menge*100)/100).replace('.',DZ())+' '+esc(l.einheit)+(l.unbekannt?' · Preis offen':' × CHF '+chf(l.preis))+'</span><b>'+(l.unbekannt?'offen':chf(l.menge*l.preis))+'</b></div>'}).join(''):'<div class="emptyline">Noch keine Kostenpunkte.</div>');
  h+='<div class="tot">'+totHTML(totals({positionen:lines}),{label:'Zwischentotal'})+'</div>';
  h+='<h3 style="margin:22px 0 4px;font-size:17px">Weitere Kostenpunkte</h3><p class="hint" style="margin:0 0 8px">Fehlt noch etwas für die Rechnung? Hier ergänzen.'+qh('Erinnerung: Ist alles erfasst, was verrechnet wird? Hier einzelne Posten ergänzen, die oben noch fehlen.')+'</p><table class="mini"><tbody>'+(e.zusatz||[]).map(function(r,i){
    return '<tr><td><input data-zus="'+i+'" data-zf="text" value="'+esc(r.text||'')+'" placeholder="z. B. Kleinmaterial, Versandkosten"></td><td class="num" style="width:110px"><input data-zus="'+i+'" data-zf="preis" inputmode="decimal" value="'+esc(r.unbekannt?'':(r.preis||''))+'" placeholder="'+(r.unbekannt?'offen':'CHF')+'"'+(r.unbekannt?' disabled':'')+'></td><td style="width:150px">'+mwSelHTML('data-zus="'+i+'" data-zf="mw"',r)+'</td>'+
      '<td class="unk"><button class="chip pchip" data-act="zus-unk" data-i="'+i+'" aria-pressed="'+!!r.unbekannt+'">Preis offen</button> <button class="chip" data-act="zus-del" data-i="'+i+'" aria-label="Kostenpunkt entfernen">×</button></td></tr>'}).join('')+'</tbody></table>'+
    '<div class="actions" style="margin-top:8px"><button class="btn" data-act="zus-add">'+I.plus+'Kostenpunkt</button><button class="btn" data-act="zus-klein">'+I.plus+'Kleinmaterial</button><button class="btn" data-act="zus-versand">'+I.box+'Versand (nach Gewicht)</button></div>';
  h+='<div class="grp" style="margin-top:26px">'+kostenAlleHTML(e)+'</div>';
  h+='<p class="hint" style="margin-top:14px">Die Unterschrift gilt nur für diesen Servicegang.'+qh('Der Kunde unterschreibt nur für den Servicegang. Die Schlussrechnung bleibt bis zum Abschluss bearbeitbar.')+'</p>';
  return h;
}
/* Übersicht für den Kunden */
function collectInfo(e){var sc=SCHEMA[e.type],f=e.f||{},a=auftragOf(e),k=kundeOf(a),out=[];
  function add(title,pairs,texts){pairs=(pairs||[]).filter(function(p){return p[1]});texts=(texts||[]).filter(function(p){return p[1]});if(pairs.length||texts.length)out.push({title:title,pairs:pairs,texts:texts})}
  (sc.sections||[]).forEach(function(sec){
    if(sec.special==='overview'||sec.special==='sign'||sec.special==='prep'||sec.special==='kosten')return;
    if(sec.special==='kunde'){add('Kunde',[['Name',kName(k)],['Telefon',k?kTelText(k):''],['Adresse',k?kAddr(k):''],['E-Mail',k?(k.email||''):'']]);return}
    if(!sec.items)return;
    var pairs=[],texts=[];
    sec.items.forEach(function(it){
      var flds=it.grid||it.stack;
      if(flds){flds.forEach(function(fld){var v=f[fld.k];if(v==null)return;v=String(v).trim();if(!v||v==='–')return;if(fld.type==='date')v=fmtDate(v);if(fld.type==='area')texts.push([fld.l||fld.k,v]);else pairs.push([fld.l||fld.k,v])});return}
      if(it.type==='single'||it.type==='multi'||it.type==='checks'||it.type==='steps'){var sel=(it.opts||[]).filter(function(o){return f[o[0]]===true}).map(function(o){return o[1]});if(it.free&&String(f[it.free.k]||'').trim())sel.push(String(f[it.free.k]).trim());if(sel.length)pairs.push([it.l||sec.t,sel.join(', ')]);return}
      if(it.type==='led')return;
      if(it.type==='netrows'){(f.netze||[]).forEach(function(n,i){var pp=NET_FLD.map(function(fl){return n[fl[0]]?fl[1]+': '+n[fl[0]]:''}).filter(Boolean);var fx=(n.fix||[]).map(function(x){return [x.dev,x.ip].filter(Boolean).join(' ')}).filter(Boolean);if(fx.length)pp.push('Fix-IP: '+fx.join(', '));if(pp.length)texts.push(['Netzwerk '+(i+1),pp.join(' · ')])});return}
      if(it.type&&SA_INFO[it.type]){SA_INFO[it.type](e,it,pairs,texts);return}
      if(it.type==='rows'){(e.rows||[]).forEach(function(r){if(r.preset)return;var s=[r.menge?r.menge+' ×':'',r.bezeichnung,r.artnr?'('+r.artnr+')':'',r.geraet,r.raum,r.serie?'SN '+r.serie:''].filter(Boolean).join(' ').trim();if(s)texts.push(['Material',s])});return}
    });
    add(sec.t,pairs,texts);
  });
  var z=e.zeit||{},zp=[];if(arbeitMin(e))zp.push(['Arbeitszeit',fmtHM(arbeitMin(e))+' h']);if(z.anfahrtMin!=null)zp.push(['Anfahrt',fmtHM(z.anfahrtMin)+' h']);
  if(zp.length)out.push({title:'Zeit',pairs:zp,texts:[]});
  return out;
}
async function buildAuftragsinfosPdf(snap){var o=await reportDoc('de');
  o.head('AUFTRAGSINFOS',inZ('Auftrag',' ',roh(snap.nr||'–'),' · ',egBez(snap),' · ',fmtDate(snap.datum)));
  (snap.sections||[]).forEach(function(s){o.bar(s.title);
    if(s.pairs&&s.pairs.length)o.kv(s.pairs.map(function(p){return [p[0],inWert(p[0],p[1])]}),2);
    (s.texts||[]).forEach(function(tx){o.need(22);o.text(tx[0],o.L,7,false,o.grey);o.y-=11;o.para(roh(tx[1]),9.5)});
  });
  if(!(snap.sections||[]).length)o.para('Es wurden noch keine Angaben erfasst.',10,{color:o.grey});
  o.footer(inZ('Auftragsinfos',' · ','Interne Übersicht der erfassten Angaben.'));
  o.doc.setTitle(inZ('Auftragsinfos',' ',roh(snap.nr||'')));o.doc.setAuthor(firmaName());
  return await o.doc.save();
}
function overviewHTML(e){var a=auftragOf(e);
  var exists=(a.docs||[]).some(function(d){return d.typ==='auftragsinfos'&&d.einsatzId===e.id&&docAktiv(d)});
  return '<h1>Übersicht</h1><p class="lead">Erstellt ein flexibles PDF „Auftragsinfos" mit allen erfassten Angaben. Leere Felder werden nicht aufgeführt – nur was wirklich eingegeben wurde.</p>'+
    '<div class="ov-actions"><button type="button" class="btn primary" data-act="doc-make" data-typ="auftragsinfos" data-e="'+e.id+'">'+I.pdf+(exists?'Neu generieren':'Auftragsinfos erstellen (PDF)')+'</button></div>';
}
/* Unterschrift (nur Kunde) */
function sigRotNorm(v,d){v=parseInt(v,10);return [0,90,180,-90].indexOf(v)>=0?v:d}
function sigRot(){var r=lsGet('servicemappe.sigRot');return r==null?-90:sigRotNorm(r,-90)}
function sigRotL(){var r=lsGet('servicemappe.sigRotL');return r==null?0:sigRotNorm(r,0)}
function signHTML(e){
  var sc=SCHEMA[e.type],a=auftragOf(e),k=kundeOf(a),s=e.sig&&e.sig.kunde;
  e.signer=e.signer||{};var sg=e.signer;
  var kname=k?([k.vorname,k.nachname].filter(Boolean).join(' ')||k.firma||''):'';
  if(!sg.name&&kname){sg.name=kname;touch(e,{keepStatus:true})}
  if(!sg.datum){sg.datum=todayISO();touch(e,{keepStatus:true})}
  var h='<h1>Unterschrift</h1>';
  h+='<div class="actions" style="margin:0 0 14px"><button type="button" class="btn" data-act="sr-preview">'+I.eye+'Formular ansehen (Vollbild)</button></div>';
  if(s&&(e.dataChangedAt||0)>s.at+1500)h+='<div class="note warn" style="margin-top:12px">Die Angaben wurden nach der Unterschrift geändert (zuletzt '+esc(fmtStamp(e.dataChangedAt))+').</div>';
  h+='<section class="signer"><div class="signer-head"><h2>'+esc(sc.sigLabel)+'</h2>'+(s?'<span class="tag gold">Unterschrieben · '+esc(fmtStamp(s.at))+'</span>':'<span class="tag">Offen</span>')+'</div>'+
    '<button type="button" class="sig-preview'+(s?' has':'')+'" data-act="sign">'+(s?'<img src="'+esc(s.png)+'" alt="Unterschrift">':I.pen+'<b>Zum Unterschreiben tippen</b><span>Ansicht wird gedreht</span>')+'</button>'+
    '<div class="grid"><label class="fld wide"><span class="lab">Name (oder andere Person)</span><input data-sg="name" value="'+esc(sg.name||'')+'"></label>'+
    '<label class="fld"><span class="lab">Datum</span><input type="date" data-sg="datum" value="'+esc(sg.datum||'')+'"></label></div>'+
    (s?'<div class="actions"><button type="button" class="btn" data-act="sign">'+I.pen+'Neu unterschreiben</button><button type="button" class="btn ghost danger" data-act="unsign">'+I.trash+'Unterschrift entfernen</button></div>':'')+'</section>';
  h+='<p class="sig-skip">'+(e.ohneSig?'Ohne Unterschrift vermerkt'+(e.ohneSig.at?' ('+esc(fmtStamp(e.ohneSig.at))+')':'')+'. <button type="button" class="linkbtn" data-act="sig-unskip">rückgängig</button>':'<button type="button" class="linkbtn" data-act="sig-skip">Ohne Unterschrift fortfahren</button>')+'</p>';
  return h;
}
/* Auftragsabschluss */
function abschlussDialog(){
  var e=E(),warn=[];
  if(!(e.sig&&e.sig.kunde)&&!e.ohneSig)warn.push('Der Kunde hat noch nicht unterschrieben.');
  if(laeuft(e))warn.push('Die Zeiterfassung läuft noch und wird jetzt gestoppt.');
  var keineZeit=!laeuft(e)&&arbeitMin(e)===0;
  if(keineZeit)warn.push('Es ist keine Arbeitszeit erfasst. Falls der Start vergessen ging: „Zeit nachtragen“.');
  openDialog('<h2>Servicegang abschliessen</h2><p>'+egBez(e)+' wird als erledigt gespeichert. '+(e.schliesstAuftrag?'<b>Der Auftrag wird damit abgeschlossen</b> und erscheint unter den Rechnungen, die noch verschickt werden müssen.':'Der Auftrag bleibt offen für weitere Servicegänge.')+'</p>'+
    (warn.length?'<ul class="warnlist" style="margin-bottom:12px">'+warn.map(function(w){return '<li>'+esc(w)+'</li>'}).join('')+'</ul>':'')+
    (!(e.sig&&e.sig.kunde)&&e.ohneSig?'<p class="hint" style="margin:0 0 12px"><b>Ohne Unterschrift des Kunden</b> – wird so vermerkt und auf dem Formular festgehalten.</p>':'')+
    '<div class="abko" id="abKo">'+kostenAlleHTML(e)+'</div>'+   /* ab 1.30: der Abschnitt «Kosten» ist im Servicegang ausgeblendet */
    '<button class="agree" data-act="schliesst-dlg" aria-pressed="'+!!e.schliesstAuftrag+'" style="margin:0 0 12px"><span class="box">'+I.check+'</span><span><b>Auftrag mit diesem Servicegang abschliessen</b></span></button>'+
    '<p class="hint">Das Formular wird automatisch im Auftrag unter „Administrativ/Docs“ gespeichert.</p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Zurück</button>'+(keineZeit?'<button class="btn" data-act="w-zeit-dlg">'+I.pen+'Zeit nachtragen</button>':'')+'<button class="btn primary" data-act="abschluss-ok">'+I.check+'Abschliessen</button></div>',{center:true});
}
function dashKeys(t){dashKeys._c=dashKeys._c||{};if(!dashKeys._c[t]){var m={};SCHEMA[t].sections.forEach(function(sec){walkItems(sec.items,function(ty,it){if(ty==='field'&&it.k&&!it.noDash&&it.type!=='date'&&!it.suggest)m[it.k]=1})});dashKeys._c[t]=m}return dashKeys._c[t]}
function fillDashes(e){var f=e.f||(e.f={}),dk=dashKeys(e.type),n=0;for(var k in dk){if(!String(f[k]==null?'':f[k]).trim()){f[k]='–';n++}}return n}
async function abschlussOk(){
  var e=E(),a=auftragOf(e);closeDialog();
  if(!kannAbschliessen(e)){toast('Die Uhr läuft noch. Bitte zuerst stoppen.');return}
  fillDashes(e);
  if(!(e.sig&&e.sig.kunde)){if(!e.ohneSig)e.ohneSig={at:Date.now(),by:userName()};logEvent(a,''+egBez(e)+' ohne Unterschrift abgeschlossen (vermerkt'+(e.ohneSig.by?' von '+e.ohneSig.by:'')+')')}
  e.status='erledigt';e.erledigtAt=Date.now();try{lagerAbbuchen(e)}catch(_l){console.warn(_l)}touch(e,{now:true,keepStatus:true,meta:true});
  if(e.schliesstAuftrag)closeAuftrag(a,e.id);
  await docCreate(a,'servicerapport',e,false);
  S.view='auftrag';S.id=a.id;S.asec='ueb';S.stack=[];render();
  toast(e.schliesstAuftrag?'Auftrag abgeschlossen':'Servicegang abgeschlossen');
}

/* ---------- Drehrad ---------- */
function wheel(title,cols,note){
  return new Promise(function(resolve){
    var h='<h2>'+esc(title)+'</h2>'+(note?'<p>'+esc(note)+'</p>':'')+'<div class="wheelwrap">'+cols.map(function(c,ci){
      return '<div class="wheel" data-ci="'+ci+'"><div class="padx"></div>'+c.items.map(function(it,i){return '<div data-i="'+i+'">'+esc(it.l)+'</div>'}).join('')+'<div class="padx"></div></div>'}).join('')+'<div class="wheelband"></div></div>'+
      '<div class="foot"><button class="btn" id="wNo">Abbrechen</button><button class="btn primary" id="wOk">Übernehmen</button></div>';
    openDialog(h,{center:true,modal:true});
    var ws=$$('.wheel');
    ws.forEach(function(w,ci){
      var idx=Math.max(0,cols[ci].items.findIndex(function(it){return it.v===cols[ci].value}));
      w.scrollTop=idx*44;mark(w);
      var t=null;w.addEventListener('scroll',function(){clearTimeout(t);t=setTimeout(function(){mark(w)},60)});
    });
    function mark(w){var i=Math.round(w.scrollTop/44);$$('[data-i]',w).forEach(function(d){d.classList.toggle('sel',+d.dataset.i===i)})}
    $('#wNo').addEventListener('click',function(){closeDialog();resolve(null)});
    $('#wOk').addEventListener('click',function(){var out=ws.map(function(w,ci){var i=Math.min(cols[ci].items.length-1,Math.max(0,Math.round(w.scrollTop/44)));return cols[ci].items[i].v});closeDialog();resolve(out)});
  });
}
async function wheelAnfahrt(){
  var e=E(),z=e.zeit||(e.zeit={}),cur=z.anfahrtMin;
  var hs=[{v:'na',l:'–'}];for(var i=0;i<=6;i++)hs.push({v:i,l:i+' h'});
  var ms=[];for(var m=0;m<60;m+=5)ms.push({v:m,l:pad2(m)+' min'});
  var r=await wheel('Anfahrt',[{items:hs,value:cur==null?'na':Math.floor(cur/60)},{items:ms,value:cur==null?0:Math.round((cur%60)/5)*5}],'„–“ heisst nicht angegeben.');
  if(!r)return;z.anfahrtMin=r[0]==='na'?null:r[0]*60+r[1];touch(e);renderSection(true);renderRail();
}
async function wheelKm(){
  var e=E(),z=e.zeit||(e.zeit={}),items=[{v:'na',l:'nicht angegeben'}];
  for(var i=0;i<=300;i++)items.push({v:i,l:i+' km'});
  for(var j=320;j<=600;j+=20)items.push({v:j,l:j+' km'});
  var r=await wheel('Kilometer (nur intern)',[{items:items,value:z.km==null?'na':z.km}]);
  if(!r)return;z.km=r[0]==='na'?null:r[0];touch(e,{meta:true});renderSection(true);
}
async function wheelKorr(){
  var e=E(),z=e.zeit||(e.zeit={}),items=[];for(var i=-15;i<=15;i++)items.push({v:i,l:(i>0?'+':'')+i+' Min.'});
  var r=await wheel('Korrektur Arbeitszeit',[{items:items,value:z.korr||0}],'Gemessen: '+fmtHM(Math.round(gemessenMs(e)/60000))+' h');
  if(!r)return;z.korr=r[0];touch(e);renderSection(true);
}
/* Arbeitszeit für den Abschluss frei festlegen (z. B. wenn der Start vergessen wurde) */
async function wheelZeit(){
  var e=E(),z=e.zeit||(e.zeit={});if(laeuft(e)){toast('Bitte zuerst die Zeiterfassung stoppen.');return}
  var gm=Math.round(gemessenMs(e)/60000),am5=Math.round(arbeitMin(e)/5)*5;
  var hs=[];for(var i=0;i<=16;i++)hs.push({v:i,l:i+' h'});
  var ms=[];for(var m=0;m<60;m+=5)ms.push({v:m,l:pad2(m)+' min'});
  var r=await wheel('Arbeitszeit für den Abschluss',[{items:hs,value:Math.floor(am5/60)},{items:ms,value:am5%60}],(gm?'Gemessen: '+fmtHM(gm)+' h. ':'Nichts gemessen. ')+'Die gewählte Zeit gilt für Formular und Rechnung.');
  if(!r)return;z.korr=r[0]*60+r[1]-gm;touch(e);rr();renderCaseBar();toast('Arbeitszeit '+fmtHM(r[0]*60+r[1])+' h übernommen');
}

/* ---------- Produktkatalog (Preise CHF inkl. MWST, im Menü anpassbar) ----------
   Freie Ausgabe: ohne mitgelieferte Geräte, Ersatzteile oder Materialien. Jede Firma erfasst ihren eigenen Katalog. */
var KAT_QUELLE={};
function katItem(kat,name,preis,q,o){var x={id:'k'+(katItem.n=(katItem.n||0)+1),kat:kat,name:name,preis:preis,q:q||''};if(o)for(var k in o)x[k]=o[k];return x}
var DEFAULT_KATALOG=[];
var ALT_KAT=[],ALT_ITEMS=[],ALT_N=0;
/* Bezugspreis plus Marge: Verkaufspreis = Bezug + Marge (Mindestmarge CHF 30) */
var MIN_MARGE=30,KAT_V=5;
function katNorm(it){if(it.ek!=null&&it.ek!==''){var m=it.marge==null||it.marge===''?MIN_MARGE:+it.marge;it.preis=Math.round((+it.ek+m)*100)/100}return it}
DEFAULT_KATALOG.forEach(katNorm);
function katalog(){
  var r=Store.cases.get('katalog');
  if(!(r&&!r.deleted&&Array.isArray(r.items)))return DEFAULT_KATALOG;
  if((r.v||1)<KAT_V&&Auth.unlocked){
    var items=r.items.slice();
    items=items.concat(clone(ALT_ITEMS.filter(function(it){return !items.some(function(x){return x.id===it.id})})));
    r.items=items;r.v=KAT_V;touch(r,{now:true});
  }
  return r.items.map(katNorm);
}
function saveKatalog(items){var r=Store.cases.get('katalog');if(!r||r.deleted){r={id:'katalog',kind:'katalog',createdAt:Date.now()};Store.cases.set('katalog',r)}r.items=items.map(katNorm);r.v=KAT_V;touch(r,{now:true})}
/* Katalogpreise sind Endkundenpreise inkl. MWST; bei Rechnungen exkl. MWST wird umgerechnet */
function katPreis(it){if(it.preis==null||it.preis==='')return null;return +it.preis}
var KP=null;
function katalogDialog(target){
  KP={target:target,q:''};
  openDialog('<h2>Aus dem Katalog</h2><p class="hint" style="margin:0 0 10px">Listenpreise mit MWST.'+qh('Preise sind Listenpreise inkl. MWST und werden so übernommen (Gerät/Material inkl. MWST). Anpassen im Katalog.')+'</p>'+
    '<label class="search" style="display:block;margin-bottom:10px"><span class="vh">Suchen</span>'+I.search+'<input id="katq" type="search" placeholder="Produkt suchen, z. B. Kabel, Lautsprecher" autocomplete="off"></label><div id="katres"></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>');
  renderKatRes();
}
function renderKatRes(){
  var el=$('#katres');if(!el)return;var q=KP.q.toLowerCase().split(/\s+/).filter(Boolean),groups={},order=[];
  katalog().forEach(function(it){var t=(it.kat+' '+it.name).toLowerCase();if(q.length&&!q.every(function(w){return suchHat(t,w)}))return;if(!groups[it.kat]){groups[it.kat]=[];order.push(it.kat)}groups[it.kat].push(it)});
  el.innerHTML=order.length?order.map(function(k){return '<div style="margin:12px 0 4px;font-weight:600;color:var(--ink-2);font-size:14px">'+esc(k)+'</div>'+groups[k].map(function(it){
    return '<button class="pickrow" data-act="kat-pick" data-id="'+it.id+'"><b>'+esc(it.name)+'</b><span>'+(KP.target&&KP.target.kind==='geraet'?esc(it.kat)+(it.plattform?' · '+esc(platLabel(it.plattform)):''):it.preis!=null?'CHF '+chf(+it.preis)+proEinheit(it.einheit):'Preis nachtragen')+(it.ek!=null?' · Bezug CHF '+chf(+it.ek)+' + Marge CHF '+chf(it.marge==null?MIN_MARGE:+it.marge):'')+(it.hinweis?' · '+esc(it.hinweis):'')+'</span></button>'}).join('')}).join(''):
    '<div class="emptyline">Nichts gefunden. Neue Produkte im Katalog erfassen.</div>';
}
function katPick(id){
  var it=katalog().filter(function(x){return x.id===id})[0];if(!it||!KP)return;
  var t=KP.target,p=katPreis(it),pStr=p==null?'':String(p);
  function leer(x){return x&&!Object.keys(x).some(function(k){return k!=='menge'&&k!=='unbekannt'&&k!=='zid'&&k!=='mw'&&String(x[k]||'').trim()})}
  if(t.kind==='row'){var e=E();e.rows=e.rows||[];var r=t.i!=null?e.rows[t.i]:null;if(!r&&leer(e.rows[e.rows.length-1]))r=e.rows[e.rows.length-1];if(!r){r={};e.rows.push(r)}
    if(e.type==='IA')r.geraet=it.name;else{r.bezeichnung=it.name;if(!String(r.menge||'').trim())r.menge='1';if(it.artnr)r.artnr=it.artnr}
    r.preis=pStr;r.unbekannt=p==null;r.mw='inkl';touch(e);closeDialog();rr();toast(it.name+' übernommen')}
  else if(t.kind==='geraet'){var ga=S.view==='einsatz'?auftragOf(E()):A();ga.geraete=ga.geraete||[];var gl=ga.geraete[ga.geraete.length-1];var gn={id:newId(),name:it.name,katId:it.id,sn:'',bem:''};if(gl&&!String(gl.name||'').trim()&&!gl.sn)ga.geraete[ga.geraete.length-1]=gn;else ga.geraete.push(gn);touch(ga,{now:true});syncGeraete(ga);
    if(S.view==='einsatz'){var ee=E();if(ee){ee.f=ee.f||{};
      if(it.plattform){['plattform_analog','plattform_digital','plattform_netz','plattform_smart'].forEach(function(pk){ee.f[pk]=false});ee.f[it.plattform]=true}
      if(!String(ee.f.geraet_modell||'').trim())ee.f.geraet_modell=it.name;touch(ee)}}
    closeDialog();stay();toast(it.name+' hinzugefügt'+(it.plattform?' · Plattform '+platLabel(it.plattform):''))}
  else if(t.kind==='bestell'){var a=A();a.bestellung=a.bestellung||{rows:[]};var br=a.bestellung.rows,nb={text:it.name,menge:'1',artnr:it.artnr||'',preis:pStr,unbekannt:p==null,mw:'inkl'};
    if(br.length&&!String(br[br.length-1].text||'').trim())br[br.length-1]=nb;else br.push(nb);touch(a);closeDialog();stay()}
  else if(t.kind==='kv'){var a3=kvHost();a3.kv=a3.kv||{};kvPos(a3).push({text:it.name,menge:1,einheit:it.einheit||'Stk.',preis:p||0,unbekannt:p==null,mw:'inkl',edited:true});touch(a3);closeDialog();stay();toast(it.name+' übernommen')}
  else if(t.kind==='rechnung'){var a2=A();a2.rechnung.positionen.push({key:null,text:it.name,menge:1,einheit:it.einheit||'Stk.',preis:p||0,unbekannt:p==null,mw:'inkl',src:'manuell',edited:true});rechnungChanged(a2);closeDialog();stay()}
}
/* ---------- Ersatzteilliste (separat vom Gerätekatalog, Excel-Import, synchron) ---------- */
function ersatzteile(){var r=Store.cases.get('ersatzteile');return (r&&!r.deleted&&Array.isArray(r.items))?r.items:[]}
function saveErsatzteile(items){var r=Store.cases.get('ersatzteile');if(!r||r.deleted){r={id:'ersatzteile',kind:'katalog',createdAt:Date.now()};Store.cases.set('ersatzteile',r)}r.items=items;touch(r,{now:true})}
function etImportDialog(){
  var all=ersatzteile(),n=all.length;
  openDialog('<h2>Ersatzteilliste</h2>'+
    '<p class="hint" style="margin:0 0 10px">Excel (.xlsx) · Art.-Nr. · Bezeichnung · Preis · Hersteller · Modell · Plattform · ID intern</p><p class="hint" style="margin:0 0 10px">Gleiche Nr. oder ID wird überschrieben, Neues ergänzt, von Hand Erfasstes bleibt.</p><p class="hint" style="margin:0 0 10px">Eigene Nummern beginnen bei '+ET_MANUAL_START+'; die Excel-Liste bleibt darunter.</p>'+
    listToolsHTML('et')+
    (n?'<label class="search" style="display:block;margin:12px 0 8px"><span class="vh">Suchen</span>'+I.search+'<input id="etq" type="search" placeholder="Ersatzteil suchen: Nr., Bezeichnung, Hersteller, Modell" autocomplete="off"></label><div id="etres"></div>':'<div class="note">Noch keine Ersatzteile. Importieren oder von Hand erweitern.</div>')+
    '<div class="foot">'+(isAdmin()&&n?'<button class="btn danger" data-act="et-clear">Liste leeren</button>':'')+'<button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{wide:true});
  ETP={target:{kind:'view'},q:''};if(n)renderEtRes();
}
async function etExport(){
  var all=ersatzteile();if(!all.length){toast('Keine Ersatzteile zum Exportieren.');return}
  var aoa=[['Art.-Nr.','Bezeichnung','Preis','Hersteller','Modell','Plattform']];
  all.forEach(function(it){aoa.push([it.artnr||'',it.bez||'',(String(it.preis).trim()?exMoney(it.preis):''),it.hersteller||'',it.modell||'',it.plattform||''])});
  try{var bytes=await xlsxBytes([{name:'Ersatzteile',rows:aoa}]);
    await saveFile(fnJoin('ERS',fnD())+'.xlsx',new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    audit('Ersatzteilliste exportiert ('+all.length+')');toast('Ersatzteilliste exportiert');
  }catch(e){console.error(e);toast('Export fehlgeschlagen')}
}

/* ---------- Listen: Produktkatalog und Ersatzteilliste, je unabhängig: Importieren (aktualisiert), Exportieren, Teilen, Von Hand erweitern ---------- */
var LST_MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function listToolsHTML(kind){
  return '<p class="hint" style="margin:0 0 8px">Exportieren, in Excel ändern, wieder importieren.'+qh('Ablauf: zuerst exportieren, in Excel bearbeiten, dann importieren. Von Hand erfasste Einträge bleiben beim Import immer erhalten.')+'</p><div class="menu">'+
    (isAdmin()?'<button data-act="lst-import" data-k="'+kind+'">'+I.upload+'<div>Importieren<span>Überschreibt Einträge mit gleicher Art.-Nr. oder ID, ergänzt neue</span></div></button>':'')+
    '<button data-act="lst-export" data-k="'+kind+'">'+I.table+'<div>Exportieren<span>Als Excel (.xlsx), mit Spalte «ID intern»</span></div></button>'+
    '<button data-act="lst-share" data-k="'+kind+'">'+I.share+'<div>Teilen<span>Excel über Quick Share, Mail oder Ablage senden</span></div></button>'+
    ((isAdmin()||kind!=='katalog')?'<button data-act="lst-add" data-k="'+kind+'">'+I.plus+'<div>Von Hand erweitern<span>Einen Eintrag einzeln erfassen</span></div></button>':'')+(isAdmin()?'<button data-act="lst-std-set" data-k="'+kind+'">'+I.key+'<div>Als Standard festlegen<span>Andere Geräte übernehmen ihn erst nach deiner Genehmigung</span></div></button>'+(kind==='katalog'?katWerkzeugHTML():''):'')+'</div>';
}
function lstKey(it){var a=String(it.artnr||'').trim();return a?'a:'+a.toLowerCase():'n:'+((it.kat||'')+'|'+(it.name||it.bez||'')).toLowerCase()}
function lstPlatCode(s){var t=String(s||'').toLowerCase();if(!t.trim())return '';if(t.indexOf('analog')>=0||t.indexOf('klass')>=0)return 'plattform_analog';if(t.indexOf('digital')>=0)return 'plattform_digital';if(t.indexOf('netz')>=0)return 'plattform_netz';if(t.indexOf('smart')>=0||t.indexOf('app')>=0)return 'plattform_smart';return ''}
function lstRowsOf(kind,items){
  if(kind==='katalog'){
    var rk=[['Art.-Nr.','Kategorie','Bezeichnung','Preis CHF','Bezug CHF','Marge CHF','Plattform','ID intern']];
    items.forEach(function(it){rk.push([it.artnr||'',it.kat||'',it.name||'',it.preis!=null?String(it.preis):'',it.ek!=null?String(it.ek):'',it.ek!=null?String(it.marge==null?MIN_MARGE:it.marge):'',platLabel(it.plattform)||'',it.id])});
    return rk;
  }
  var re=[['Art.-Nr.','Bezeichnung','Preis','Hersteller','Modell','Plattform','ID intern']];
  items.forEach(function(it){re.push([it.artnr||'',it.bez||'',(String(it.preis).trim()?exMoney(it.preis):''),it.hersteller||'',it.modell||'',it.plattform||'',it.id])});
  return re;
}
function lstTable(kind){
  var isK=kind==='katalog',items=isK?katalog():ersatzteile();
  return {name:fnJoin(isK?'KAT':'ERS',fnD())+'.xlsx',sheet:isK?'Produktkatalog':'Ersatzteile',rows:lstRowsOf(kind,items),n:items.length,what:isK?'Produktkatalog':'Ersatzteilliste'};
}
async function lstExport(kind){
  var t=lstTable(kind);if(!t.n){toast('Keine Einträge zum Exportieren.');return}
  try{var bytes=await xlsxBytes([{name:t.sheet,rows:t.rows}]);await saveFile(t.name,new Blob([bytes],{type:LST_MIME}),LST_MIME);audit(t.what+' exportiert ('+t.n+')');toast(t.what+' exportiert')}
  catch(e){console.error(e);toast('Export fehlgeschlagen')}
}
async function lstShare(kind){
  var t=lstTable(kind);if(!t.n){toast('Keine Einträge zum Teilen.');return}
  try{var bytes=await xlsxBytes([{name:t.sheet,rows:t.rows}]),f=new File([bytes],t.name,{type:LST_MIME});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:t.name});audit(t.what+' geteilt ('+t.n+')');return}
    await saveFile(t.name,new Blob([bytes],{type:LST_MIME}),LST_MIME);toast('Gespeichert. Direktes Teilen ist auf diesem Gerät nicht möglich.')}
  catch(e){if(e&&e.name==='AbortError')return;console.error(e);toast('Teilen fehlgeschlagen')}
}
function lstPick(kind){var fi=document.createElement('input');fi.type='file';fi.accept='.xlsx,.xls';fi.onchange=function(){var f=this.files&&this.files[0];if(f)lstImport(kind,f)};fi.click()}
/* Kernlogik des Imports, auch für übernommene Standards: liest eine Tabelle (aoa) und wendet sie an */
function lstApply(kind,aoa){
  var head=(aoa[0]||[]).map(function(x){return String(x||'').toLowerCase()});
  function col(names){for(var j=0;j<names.length;j++)for(var i=0;i<head.length;i++)if(head[i].indexOf(names[j])>=0)return i;return -1}
  var hasHeader=head.some(function(h){return /art|bez|preis|name|kategorie|plattform|intern/.test(h)});
  var rows=hasHeader?aoa.slice(1):aoa;
  function g(r,i){return (i>=0&&i<r.length)?String(r[i]==null?'':r[i]).trim():''}
  function numS(s){return /\d/.test(String(s||''))?String(zfRein(s)):null}
  var isKat=kind==='katalog';
  var cfg=isKat?{id:col(['intern']),artnr:col(['art','nr']),kat:col(['kategorie','kat','gruppe']),name:col(['bezeichn','produkt','name','artikel']),preis:col(['preis','chf']),ek:col(['bezug','einkauf']),marge:col(['marge']),plat:col(['plattform','generation'])}
               :{id:col(['intern']),artnr:col(['art','nr']),bez:col(['bezeichn','artikel','name','benennung']),preis:col(['preis','chf']),her:col(['hersteller','marke']),mod:col(['modell','gerät','geraet']),plat:col(['plattform','generation'])};
  if(cfg.artnr<0&&(isKat?cfg.name:cfg.bez)<0){toast('Keine Spalte Art.-Nr. oder Bezeichnung gefunden. Bitte Kopfzeile prüfen.');return null}
  var list=clone(isKat?katalog():ersatzteile());
  /* Von Hand oder auf dem Gerät erfasst: wird nie überschrieben */
  function manuell(it){return isKat?it.q==='eigen':it.src==='app'}
  var byId={},byArt={};
  list.forEach(function(it,i){byId[it.id]=i;var a=String(it.artnr||'').trim().toLowerCase();if(a&&!manuell(it)&&byArt[a]==null)byArt[a]=i});
  var used={},up=0,nw=0,kept=0;
  rows.forEach(function(r){
    var iid=g(r,cfg.id),art=g(r,cfg.artnr),nm=isKat?g(r,cfg.name):g(r,cfg.bez);
    if(!iid&&!art&&!nm)return;
    var j=null;
    if(iid&&byId[iid]!=null){j=byId[iid];if(manuell(list[j])){kept++;return}}
    if(j==null&&art){var ja=byArt[art.toLowerCase()];if(ja!=null&&!used[ja])j=ja}
    if(j!=null&&!used[j]&&!manuell(list[j])){
      used[j]=true;var it=list[j];
      if(isKat){
        if(nm)it.name=nm;var kt=g(r,cfg.kat);if(kt)it.kat=kt;if(art)it.artnr=art;var pl=lstPlatCode(g(r,cfg.plat));if(pl)it.plattform=pl;
        var pr=numS(g(r,cfg.preis)),ek=numS(g(r,cfg.ek)),mg=numS(g(r,cfg.marge));
        if(ek!=null){it.ek=+ek;it.marge=mg!=null?+mg:(it.marge==null?MIN_MARGE:it.marge)}else if(pr!=null){it.ek=null;it.preis=+pr}
      }else{
        if(nm)it.bez=nm;if(art)it.artnr=art;var pr2=numS(g(r,cfg.preis));if(pr2!=null)it.preis=pr2;
        var her=g(r,cfg.her),mod=g(r,cfg.mod),pl2=g(r,cfg.plat);if(her)it.hersteller=her;if(mod)it.modell=mod;if(pl2)it.plattform=pl2;
      }
      up++;
    }else{
      var nid=(iid&&byId[iid]==null)?iid:('i'+Date.now().toString(36)+Math.random().toString(36).slice(2,7));
      if(isKat){
        var nk=g(r,cfg.kat),npr=numS(g(r,cfg.preis)),nek=numS(g(r,cfg.ek)),nmg=numS(g(r,cfg.marge)),npl=lstPlatCode(g(r,cfg.plat));
        var ni={id:nid,kat:nk||'Importiert',name:nm||art,artnr:art,plattform:npl,q:'import'};
        if(nek!=null){ni.ek=+nek;ni.marge=nmg!=null?+nmg:MIN_MARGE}else ni.preis=npr!=null?+npr:null;
        list.push(ni);
      }else{
        list.push({id:(iid&&byId[iid]==null)?iid:('e'+nid.slice(1)),artnr:art,bez:nm||art,preis:numS(g(r,cfg.preis))||'',hersteller:g(r,cfg.her),modell:g(r,cfg.mod),plattform:g(r,cfg.plat),src:'import'});
      }
      nw++;
    }
  });
  if(isKat){saveKatalog(list)}else{saveErsatzteile(list)}
  audit((isKat?'Produktkatalog':'Ersatzteilliste')+' importiert: '+up+' aktualisiert, '+nw+' neu, '+kept+' von Hand unverändert');
  return {up:up,nw:nw,kept:kept};
}
async function lstImport(kind,file){
  if(!isAdmin())return;
  try{var aoa=await xlsxReadFirstSheet(await file.arrayBuffer());
    if(!aoa||!aoa.length){toast('Diese Excel-Datei liess sich nicht lesen. Bitte als .xlsx speichern.');return}
    var res=lstApply(kind,aoa);if(!res)return;
    closeDialog();toast(res.up+' aktualisiert, '+res.nw+' neu'+(res.kept?', '+res.kept+' von Hand erfasste unverändert':''));
    if(kind==='katalog'){katalogEditor()}else if(S.tab==='admin'){render()}
  }catch(e){console.error(e);toast('Die Datei liess sich nicht lesen. Bitte in Excel als .xlsx speichern und erneut versuchen.')}
}

/* ---------- Standard: Admin legt fest, andere Geräte übernehmen ihn nur nach Genehmigung durch den Admin ---------- */
function stdId(kind){return kind==='katalog'?'std-produktkatalog':'std-ersatzteile'}
function stdRec(kind){var r=Store.cases.get(stdId(kind));return (r&&!r.deleted&&Array.isArray(r.items))?r:null}
function stdCanon(r){return JSON.stringify(['servicemappe-standard/v1',r.id,r.stdAt,r.stdBy||'',r.items])}
function stdPending(kind){var r=stdRec(kind);return !!(r&&isAdmin()&&String(r.stdAt)!==String(lsGet('servicemappe.std.'+kind)||''))}
function stdPendingHTML(){return ['katalog','et'].filter(function(k){return stdPending(k)}).map(function(k){var r=stdRec(k);return '<button data-act="std-accept" data-k="'+k+'">'+I.sync+'<div>Standard '+(k==='katalog'?'Produktkatalog':'Ersatzteilliste')+' übernehmen<span>Festgelegt am '+esc(fmtStamp(r.stdAt))+(r.stdBy?' von '+esc(r.stdBy):'')+' · nur nach deiner Genehmigung</span></div></button>'}).join('')}
async function stdSet(kind){
  if(!isAdmin()){toast('Nur der Admin kann einen Standard festlegen.');return}
  var now=Date.now(),r={id:stdId(kind),kind:'standard',stdKind:kind,stdAt:now,stdBy:userName(),items:clone(kind==='katalog'?katalog():ersatzteile()),createdAt:now};
  if(typeof ASig!=='undefined'&&ASig.priv){r.sig=await ASig.sign(stdCanon(r))}
  Store.cases.set(r.id,r);touch(r,{now:true});lsSet('servicemappe.std.'+kind,String(now));
  audit('Standard '+(kind==='katalog'?'Produktkatalog':'Ersatzteilliste')+' festgelegt ('+r.items.length+' Einträge)');
  toast('Standard festgelegt. Andere Geräte übernehmen ihn nach Genehmigung.');
  if(S.tab==='admin')render();
}
async function stdAccept(kind){
  if(!isAdmin())return;
  var r=stdRec(kind);if(!r){toast('Kein Standard vorhanden.');return}
  var ok=true;
  if(typeof ASig!=='undefined'&&ASig.pub){ok=!!(r.sig&&await ASig.verify(stdCanon(r),r.sig))}
  if(!ok){toast('Der Standard hat keine gültige Admin-Unterschrift und wird nicht übernommen.');return}
  var aoa=lstRowsOf(kind,r.items),res=lstApply(kind,aoa);if(!res)return;
  lsSet('servicemappe.std.'+kind,String(r.stdAt));
  toast('Standard übernommen: '+res.up+' aktualisiert, '+res.nw+' neu'+(res.kept?', '+res.kept+' von Hand erfasste unverändert':''));
  render();
}
function lstAdd(kind){
  if(kind==='et'){etAddDialog(null,'');return}
  openDialog('<h2>Produkt erfassen</h2><p class="hint" style="margin:0 0 10px">Wird dem Katalog hinzugefügt und lässt sich exportieren oder teilen.</p>'+
    '<div class="grid"><label class="fld wide"><span class="lab">Bezeichnung</span><input id="lstKN" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Kategorie</span><input id="lstKK" autocomplete="off" placeholder="z. B. Kabel und Kleinteile"></label>'+
    '<label class="fld"><span class="lab">Art.-Nr.</span><input id="lstKA" autocomplete="off" placeholder="leer = ab 5000 automatisch"></label>'+
    '<label class="fld"><span class="lab">Preis CHF inkl. MWST</span><input id="lstKP" inputmode="decimal" autocomplete="off" placeholder="leer = Preis offen"></label></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="lst-add-save">Hinzufügen</button></div>',{wide:true});
  var f=$('#lstKN');if(f)f.focus();
}
var ET_MANUAL_START=5000;
/* Vergebene Nummern: Die App vergibt fortlaufend ab 5000 und verwendet eine Nummer nie wieder, auch nicht nach dem Löschen.
   Der Zähler (hwArt) steht am Datensatz der Liste und wird nur nach oben gesetzt. Belegte Nummern werden übersprungen. */
function artHW(kind){var r=Store.cases.get(kind==='katalog'?'katalog':'ersatzteile');return (r&&!r.deleted&&+r.hwArt)||0}
function artRaise(kind,n){var r=Store.cases.get(kind==='katalog'?'katalog':'ersatzteile');if(r&&!r.deleted&&n>(+r.hwArt||0)){r.hwArt=n;touch(r,{now:true})}}
function artNextFree(kind,items){var used={};items.forEach(function(it){var s=String(it.artnr||'').trim();if(s)used[s]=1});var n=Math.max(artHW(kind),ET_MANUAL_START-1)+1;while(used[String(n)])n++;return n}
/* Art.-Nr. eines neuen Eintrags: eingegeben bleibt sie, leer wird die nächste freie vergeben. Gibt die vergebene Nummer zurück, damit sie nach dem Speichern gezählt wird. */
function artAssign(kind,it){var s=String(it.artnr||'').trim();if(s){it.artnr=s;return 0}var n=artNextFree(kind,kind==='katalog'?katalog():ersatzteile());it.artnr=String(n);return n}
var ET_ADD_TARGET=null;
function etAddDialog(target,prefill){ET_ADD_TARGET=target||null;
  openDialog('<h2>Ersatzteil erfassen</h2><p class="hint" style="margin:0 0 10px">Kommt in die Ersatzteilliste.'+qh('Kommt in die Ersatzteilliste für alle und lässt sich exportieren. Plattform frei wählbar.')+'</p>'+
    '<div class="grid"><label class="fld"><span class="lab">Art.-Nr.</span><input id="etnArt" autocomplete="off" placeholder="leer = ab 5000 automatisch"></label>'+
    '<label class="fld wide"><span class="lab">Bezeichnung</span><input id="etnBez" autocomplete="off" value="'+esc(prefill||'')+'"></label>'+
    '<label class="fld"><span class="lab">Preis CHF</span><input id="etnPreis" inputmode="decimal" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Hersteller</span><input id="etnHer" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Modell</span><input id="etnMod" autocomplete="off"></label>'+
    '<label class="fld"><span class="lab">Plattform</span><input id="etnPlat" autocomplete="off" placeholder="z. B. Gerätegeneration"></label></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="et-save">Hinzufügen</button></div>',{wide:true});
  var f=$('#etnBez');if(f)f.focus();
}
async function etImportRead(file){
  try{var aoa=await xlsxReadFirstSheet(await file.arrayBuffer());
    if(!aoa||!aoa.length){toast('Diese Excel-Datei liess sich nicht lesen. Bitte als .xlsx speichern.');return}
    aoa[0]=xlKopfDe(aoa[0]);var head=(aoa[0]||[]).map(function(x){return String(x||'').toLowerCase()});
    function col(names){for(var i=0;i<head.length;i++)for(var j=0;j<names.length;j++)if(head[i].indexOf(names[j])>=0)return i;return -1}
    var ci={artnr:col(['art','nr']),bez:col(['bezeichn','artikel','name','benennung']),preis:col(['preis','chf']),hersteller:col(['hersteller','marke']),modell:col(['modell','gerät','geraet']),plattform:col(['plattform','generation'])};
    var hasHeader=ci.bez>=0||ci.artnr>=0,rows=hasHeader?aoa.slice(1):aoa;
    if(!hasHeader)ci={artnr:0,bez:1,preis:2,hersteller:3,modell:4,plattform:5};
    function g(r,i){return (i>=0&&i<r.length)?String(r[i]==null?'':r[i]).trim():''}
    var items=[];rows.forEach(function(r){var bez=g(r,ci.bez),art=g(r,ci.artnr);if(!bez&&!art)return;
      var pr=g(r,ci.preis);pr=/\d/.test(pr)?String(zfRein(pr)):'';
      items.push({id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),artnr:art,bez:bez,preis:pr,hersteller:g(r,ci.hersteller),modell:g(r,ci.modell),plattform:g(r,ci.plattform)})});
    if(!items.length){toast('Keine Zeilen erkannt. Bitte Kopfzeile und Spalten prüfen.');return}
    saveErsatzteile(items);audit('Ersatzteilliste importiert: '+items.length+' Einträge');closeDialog();toast(items.length+' Ersatzteile importiert');if(S.tab==='admin')render();
  }catch(e){console.error(e);toast('Die Datei liess sich nicht lesen. Bitte in Excel als .xlsx speichern und erneut versuchen.')}
}
var ETP=null;
function etPickerDialog(target){ETP={target:target,q:''};var has=ersatzteile().length;
  openDialog('<h2>Ersatzteileliste</h2>'+(has?
    '<label class="search" style="display:block;margin-bottom:10px"><span class="vh">Suchen</span>'+I.search+'<input id="etq" type="search" placeholder="Ersatzteil suchen: Nr., Bezeichnung, Hersteller, Modell" autocomplete="off"></label><div id="etres"></div>'
    :'<div class="note">Noch keine Ersatzteilliste vorhanden. Du kannst hier ein Ersatzteil erfassen oder der Admin importiert eine Excel unter Admin → Produktebearbeitung.</div>')+
    '<div class="foot"><button class="btn" data-act="et-new">'+I.plus+'Neues Ersatzteil</button><button class="btn primary" data-act="dlg-close">Schliessen</button></div>');
  if(has)renderEtRes();
}
function renderEtRes(){var el=$('#etres');if(!el||!ETP)return;var view=!!(ETP.target&&ETP.target.kind==='view');var q=ETP.q.toLowerCase().split(/\s+/).filter(Boolean);
  var list=ersatzteile().filter(function(it){var t=(it.bez+' '+it.artnr+' '+it.hersteller+' '+it.modell+' '+it.plattform).toLowerCase();return !q.length||q.every(function(w){return suchHat(t,w)})});
  var total=list.length;list=list.slice(0,200);
  el.innerHTML=total?list.map(function(it){var meta=[it.artnr&&('Nr. '+it.artnr),it.hersteller,it.modell,it.plattform,(String(it.preis).trim()?'CHF '+chf(num(it.preis)):'Preis nachtragen')].filter(Boolean).map(esc).join(' · ');
    if(view){return '<div class="pickrow" style="cursor:default"><b>'+esc(it.bez||it.artnr)+'</b><span>'+meta+(it.src==='app'?' · von Hand':'')+'</span>'+etBestandHTML(it,true)+(isAdmin()&&it.src==='app'?'<button class="chip" data-act="et-del" data-id="'+esc(it.id)+'" aria-label="'+esc(it.bez||'Ersatzteil')+' entfernen">×</button>':'')+'</div>'}
    return '<button class="pickrow" data-act="et-pick" data-id="'+esc(it.id)+'"><b>'+esc(it.bez||it.artnr)+'</b><span>'+meta+'</span>'+etBestandHTML(it,false)+'</button>'}).join('')+(total>200?'<div class="emptyline">… '+(total-200)+' weitere. Suche eingrenzen.</div>':''):'<div class="emptyline">Nichts gefunden.</div>';}
function etPick(id){if(ETP&&ETP.target&&ETP.target.kind==='view'){toast('Nur Ansicht. Zum Übernehmen den Ersatzteil aus einem Auftrag wählen.');return}var it=ersatzteile().filter(function(x){return x.id===id})[0];if(!it||!ETP)return;var t=ETP.target,e=E();e.rows=e.rows||[];
  function leer(x){return x&&!Object.keys(x).some(function(k){return k!=='menge'&&k!=='unbekannt'&&k!=='zid'&&k!=='mw'&&String(x[k]||'').trim()})}
  var r=t.i!=null?e.rows[t.i]:null;if(!r&&e.rows.length&&leer(e.rows[e.rows.length-1]))r=e.rows[e.rows.length-1];if(!r){r={};e.rows.push(r)}
  var bez=it.bez||it.artnr;
  if(e.type==='IA')r.geraet=bez;else{r.bezeichnung=bez;if(!String(r.menge||'').trim())r.menge='1';if(it.artnr)r.artnr=it.artnr;var bm=[it.hersteller,it.modell,it.plattform].filter(function(x){return String(x||'').trim()}).join(' · ');if(bm)r.bemerkung=bm}
  var hasP=String(it.preis).trim()!=='',p=hasP?num(it.preis):null;r.preis=hasP?String(p):'';r.unbekannt=!hasP;r.mw='inkl';
  touch(e);closeDialog();rr();toast(bez+' übernommen');
}
/* Katalog bearbeiten */
function katalogEditor(){if(S.view==='home'&&S.tab==='katalog'){var m=$('.main'),st=m?m.scrollTop:0;renderHomeBody();if(m)m.scrollTop=st}else navTo('katalog')}
function katEdit(id,f,v){var items=clone(katalog());items.forEach(function(it){if(it.id===id)it[f]=(f==='preis'||f==='ek'||f==='marge')?(String(v).trim()===''?null:num(v)):v});saveKatalog(items)}

/* ---------- Menü, Export, Import ---------- */
