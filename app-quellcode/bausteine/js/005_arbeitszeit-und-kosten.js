/* ---------- Arbeitszeit und Kosten (Berechnung) ----------
   Zwei Quellen; jede Minute zählt nur einmal:
   1) Servicegang-Uhr: die Minuten kommen aus der Uhr (inkl. Korrektur). Notizen zur Uhr zählen keine Minuten.
   2) Weitere Arbeiten von Hand: vorgängig oder nachträglich, mit Datum, Zeit von–bis oder Dauer.
   Beides fließt in Kostenvoranschlag und Rechnung. Bei Garantie oder Kulanz: 0 CHF. */
function isoDeMs(ms){var d=new Date(ms);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())}
function hhmmDeMs(ms){var d=new Date(ms);return pad2(d.getHours())+':'+pad2(d.getMinutes())}
function artLabel(art){return art==='nachtraeglich'?'nachträglich':'vorgängig'}
function egArt(e){return (e.zeit&&e.zeit.art)||'vorgaengig'}
function egDatum(e){var s=segs(e);return s.length?isoDeMs(s[0].start):((e.termin&&e.termin.datum)||todayISO())}
function egZeitraum(e){var s=segs(e);if(!s.length)return '';var l=s[s.length-1];return hhmmDeMs(s[0].start)+'–'+(l.stop?hhmmDeMs(l.stop):'läuft')}
function dtDe(iso){return String(iso||'').split('-').reverse().join('.')}
/* Notizen zur Uhr und Altdaten aus v39 (Minuten entsprechen der Uhr) zählen keine Minuten */
function arbIstNotiz(x,a){
  if(!x)return true;
  if(x.uhr)return true;
  if(x.eg&&!x.art){var e=rec(x.eg);if(e){var mm=+x.min||0;if(Math.abs(mm-Math.round(gemessenMs(e)/60000))<=1||Math.abs(mm-arbeitMin(e))<=1)return true}}
  return false;
}
function arbEintraege(a){return (a.arbeiten||[]).filter(function(x){return !arbIstNotiz(x,a)})}
function arbSumme(a){
  var v=0,n=0;
  einsaetzeOf(a).forEach(function(e){var m=arbeitMin(e)||0;if(egArt(e)==='nachtraeglich')n+=m;else v+=m});
  arbEintraege(a).forEach(function(x){var m=+x.min||0;if(x.art==='nachtraeglich')n+=m;else v+=m});
  return {v:v,n:n,t:v+n};
}
/* Arbeitszeilen für Rechnung und KV: Servicegang-Uhr und weitere Arbeiten, sortiert nach Art und Zeit */
/* Titel und Details einer Arbeitszeile: der Titel ist das, was im Feld eingegeben wurde */
/* Bezeichnung: Reparatur vor Ort = Servicegang N, Werkstattreparatur = Reparaturaufwand, Installation = Installation */
function egBez(e){if(!e)return '';if(e.type==='WR')return 'Reparaturaufwand';if(e.type==='IA')return 'Installation';return 'Servicegang '+(e.lauf||1)}
/* Servicegang-Nummer: fortlaufend pro Kunde über alle Aufträge (nur Reparatur vor Ort) */
function nextSgNr(kundeId){var m=0;recs('einsatz').forEach(function(e){if(e.type!=='SR'&&e.type!=='SF')return;var au=rec(e.auftragId);if(au&&au.kundeId===kundeId)m=Math.max(m,e.lauf||0)});return m+1}
/* Beträge immer abrunden (auf den Rappen) */
function floor2(x){return Math.floor(x*100+1e-7)/100}
function egVorOrt(e){return !!(e&&e.f&&e.f.ort_vorort===true)}
/* Titel: was eingegeben wurde; sonst „Arbeitszeit“, bei Reparatur „/ Reparaturaufwand“, bei Vor-Ort-Einsatz „Servicegang N“. Die Zeit steht nicht im Titel. */
/* Titel: was eingegeben wurde, sonst die Bezeichnung des Einsatzes */
function egTitelTxt(e){var n=((e.zeit||{}).notizen||[]).map(function(x){return String(x.t||'').trim()}).filter(Boolean);return n.length?n.join(' · '):egBez(e)}
function arbTitelM(x){return String(x.t||'').trim()||'Arbeitszeit'}
function arbAnsM(x,a){var st=settings(),eR=x.eg?rec(x.eg):null,au=a||(eR?auftragOf(eR):null),sg=0;
  if(au)einsaetzeOf(au).forEach(function(e){if(e.zeit&&e.zeit.ansatz)sg=+e.zeit.ansatz});
  return +x.ansatz||(eR&&eR.zeit&&eR.zeit.ansatz)||sg||((st.ansaetze||[])[0])||0}
/* Detailzeile: Art, Datum, Zeitraum, eigene Zeit (verrechnet, wenn gerundet), Ansatz oder Garantie */
function arbDetTxt(pre,dt,zeit,min,gratis,ans){var st=settings(),r=rundeH(min,st.rundungArbeit),p=(pre||[]).slice();p.push(dtDe(dt));if(zeit)p.push(zeit);var verr=(r*60!==min)?'verrechnet '+String(r).replace('.',',')+' h':'';p.push(fmtHM(min)+' h'+(verr?', '+verr:''));p.push(gratis?'Garantie/Kulanz: keine Kosten':(ans?'Ansatz CHF '+ans+'/h':'Stundenansatz fehlt'));return p.filter(Boolean).join(' · ')}
/* Leistungen in fester Reihenfolge: vorgängig, nachträglich, übrige (KV-Zeilen und Produkte bleiben, wo sie sind) */
function leistRank(p){return p&&p.grp==='vorgaengig'?0:(p&&p.grp==='nachtraeglich'?1:2)}
function leistSortArr(arr){var idx=[],labs=[];arr.forEach(function(p,i){if(!isKvRow(p)&&p.mw==='leist'){idx.push(i);labs.push(p)}});var s=labs.map(function(p,i){return {p:p,i:i}}).sort(function(x,y){return (leistRank(x.p)-leistRank(y.p))||(x.i-y.i)}).map(function(o){return o.p});var out=arr.slice();idx.forEach(function(k,j){out[k]=s[j]});return out}
var POS_GRP_TITEL={zusaetze:'Zusätze'};
var POS_GRP_SUMME={zusaetze:'Zwischentotal Zusätze'};
/* Anzeigereihenfolge: Positionen bleiben am Platz; Vorgängig/Nachträglich wird dort zusammengefasst, wo die erste Zeile steht */
/* Vor und Nach bilden zusammen die Gruppe „Zusätze“ (vorgängig zuerst); sie steht an der Stelle ihrer ersten Zeile */
function zGrp(p){return (p&&(p.grp==='vorgaengig'||p.grp==='nachtraeglich'))?'zusaetze':''}
function posDisplayOrder(arr){var out=[],done={};arr.forEach(function(p,i){var g=zGrp(p);if(!g){out.push(i);return}if(done[g])return;done[g]=true;var idx=[];arr.forEach(function(q,j){if(zGrp(q)===g)idx.push(j)});idx.sort(function(x,y){var rx=arr[x].grp==='nachtraeglich'?1:0,ry=arr[y].grp==='nachtraeglich'?1:0;return (rx-ry)||(x-y)});idx.forEach(function(j){out.push(j)})});return out}
function posDisp(arr){var idx=posDisplayOrder(arr),disp=idx.map(function(i){return arr[i]});return idx.map(function(i,k){return {p:arr[i],i:i,k:k,arr:disp}})}
function posHeadHTML(arr,i,cols){var g=zGrp(arr[i]);if(!g||(i>0&&zGrp(arr[i-1])===g))return '';return '<tr class="pos-grp"><td colspan="'+cols+'"><b>'+POS_GRP_TITEL[g]+'</b></td></tr>'}
function posSubHTML(arr,i,cols){var g=zGrp(arr[i]);if(!g||(i<arr.length-1&&zGrp(arr[i+1])===g))return '';var k=i;while(k>=0&&zGrp(arr[k])===g)k--;var s=0;for(var j=k+1;j<=i;j++){var r=rowAmt(arr[j]);if(r!=null)s+=r}return '<tr class="pos-sub"><td colspan="'+(cols-1)+'" style="text-align:right">'+POS_GRP_SUMME[g]+'</td><td class="amt">'+chf(s)+'</td></tr>'}
function arbeitZeilen(a){
  var st=settings(),gratis=kvFall(a)!=='',rabA=Math.min(15,Math.max(0,+a.arbeitRabatt||0)),out=[];
  einsaetzeOf(a).forEach(function(e){
    var z=e.zeit||{},am=arbeitMin(e);
    if(!(am>0))return;
    var art=egArt(e),dt=egDatum(e),hasN=(z.notizen||[]).some(function(n){return String(n.t||'').trim()!==''});
    var pre=(hasN?[egBez(e)]:[]).concat([artLabel(art)]);
    out.push({_s:[art==='nachtraeglich'?1:0,dt,egZeitraum(e)],grp:art==='vorgaengig'?'vorgaengig':'nachtraeglich',key:'e:'+e.id+':arbeit',
      text:egTitelTxt(e),det:arbDetTxt(pre,dt,egZeitraum(e),am,gratis,z.ansatz),
      menge:rundeH(am,st.rundungArbeit),einheit:'h',preis:gratis?0:(z.ansatz||0),unbekannt:!gratis&&!z.ansatz,mw:'leist',rab:rabA});
  });
  arbEintraege(a).forEach(function(x){
    var min=+x.min||0;if(!(min>0))return;
    var art=x.art||'nachtraeglich',dt=x.datum||todayISO(),ans=arbAnsM(x,a),eR=x.eg?rec(x.eg):null;
    var pre=(eR?[egBez(eR)]:[]).concat([artLabel(art)]);
    out.push({_s:[art==='nachtraeglich'?1:0,dt,x.von||''],grp:art==='vorgaengig'?'vorgaengig':'nachtraeglich',key:'arb:'+x.id,
      text:arbTitelM(x),det:arbDetTxt(pre,dt,x.von?(x.von+(x.bis?'–'+x.bis:'')):'',min,gratis,ans),
      menge:rundeH(min,st.rundungArbeit),einheit:'h',preis:gratis?0:ans,unbekannt:!gratis&&!ans,mw:'leist',rab:rabA});
  });
  out.sort(function(p,q){var s=p._s,u=q._s;return (s[0]-u[0])||String(s[1]).localeCompare(String(u[1]))||String(s[2]).localeCompare(String(u[2]))});
  return out.map(function(o){return {key:o.key,grp:o.grp||'',text:o.text,det:o.det||'',menge:o.menge,einheit:o.einheit,preis:o.preis,unbekannt:o.unbekannt,mw:o.mw,rab:o.rab||0}});
}
/* Kurze Übersicht im Auftrag (gleiche Zahlen wie in der Berechnung) */
function arbCardHTML(a){
  var s=arbSumme(a),sc=arbSummeChf(a);
  return '<div class="card"><h2>Aufwand</h2><div class="tot"><span>Vorarbeit</span><b>'+fmtHM(s.v)+' h · CHF '+chf(sc.v)+'</b><span>Nacharbeit</span><b>'+fmtHM(s.n)+' h · CHF '+chf(sc.n)+'</b><span>Gesamt</span><b>'+fmtHM(s.t)+' h · CHF '+chf(sc.t)+'</b></div>'+
    '<div class="actions" style="margin-top:8px"><button class="btn" data-act="asec" data-v="arbeit">Zum Aufwand</button></div></div>';
}
/* Anzeige im Reiter: kein Ansatz, keine Art (der Block sagt es schon); nur Rundung, wenn sie die Stunden verändert */
function arbVerr(min){var r=rundeH(min,settings().rundungArbeit);return (r*60!==min)?'verrechnet '+String(r).replace('.',',')+' h':''}
function arbRowM(a,x){
  var min=+x.min||0,dt=x.datum||todayISO(),zr=x.von?(x.von+(x.bis?'–'+x.bis:'')):'',bet=arbBetrag(a,'arb:'+x.id),eR=x.eg?rec(x.eg):null,vor=(x.art||'nachtraeglich')==='vorgaengig';
  var det=[eR?egBez(eR):'',dtDe(dt),zr,arbVerr(min)].filter(Boolean).join(' · ');
  return '<div class="arb-row"><div class="arb-t"><b>'+esc(arbTitelM(x))+'</b><small>'+esc(det)+'</small>'+(bet==null&&min>0?'<span class="arb-warn">Stundenansatz fehlt</span>':'')+'</div>'+
    '<div class="arb-m"><b>'+fmtHM(min)+' h</b>'+(bet!=null?'<small>CHF '+chf(bet)+'</small>':'')+'</div>'+
    '<div class="arb-ctl"><button class="btn sm" data-act="arb-art-m" data-aid="'+esc(a.id)+'" data-id="'+esc(x.id)+'">'+(vor?'Zu Nacharbeit verschieben':'Zu Vorarbeit verschieben')+'</button><button class="btn sm danger" data-act="arb-del" data-aid="'+esc(a.id)+'" data-id="'+esc(x.id)+'">Löschen</button></div></div>';
}
function arbBetrag(a,key){var z=arbeitZeilen(a).filter(function(x){return x.key===key})[0];return z?rowAmt(z):null}
/* Franken-Summen der Arbeitszeit: gleiche Zeilen wie in der Rechnung */
function arbSummeChf(a){var v=0,n=0,ohne=0;arbeitZeilen(a).forEach(function(x){var r=rowAmt(x);if(r==null){ohne++;return}if(x.grp==='vorgaengig')v+=r;else n+=r});return {v:v,n:n,t:v+n,ohne:ohne}}
/* Vorschau der Positionen vor der Rechnung: vorgängige Arbeit gelb zuerst, dann die übrigen Positionen */
function rechVorschauHTML(a){
  var z=quellZeilen(a);if(!z.length)return '';
  var row=function(p){return '<tr><td>'+esc(posZeig(p))+(p.det?'<small class="pdet">'+esc(p.det)+'</small>':'')+'</td><td class="num">'+esc(String(r2(+p.menge||0)).replace('.',','))+' '+esc(uiWort(p.einheit||''))+'</td><td class="num">'+(p.unbekannt?'<span style="color:var(--warn)">Preis folgt</span>':chf(+p.preis||0))+'</td><td class="amt">'+rowAmtHTML(p)+'</td></tr>'};
  var body='';posDisp(z).forEach(function(d){body+=posHeadHTML(d.arr,d.k,4)+row(d.p)+posSubHTML(d.arr,d.k,4)});
  return '<div class="card"><h2>Positionen der Rechnung</h2><p class="hint" style="margin:0 0 8px">So erscheinen die Positionen in der Schlussrechnung. Angelegt wird die Rechnung unten.</p><div class="tablewrap"><table class="mini pos p4"><thead><tr><th>Beschreibung</th><th>Menge</th><th>Preis CHF</th><th style="text-align:right">Betrag</th></tr></thead><tbody>'+body+'</tbody></table></div></div>';
}
/* Reiter „Arbeit und Kosten“. Vorarbeit und Nacharbeit sind getrennte Blöcke mit eigener Liste und Summe. Kein Stundenansatz hier (der steht im Servicegang bzw. unter Einstellungen). */
function arbeitFormHTML(a){
  if(!a||isEU(a))return '';
  var es=einsaetzeOf(a),ent=arbEintraege(a),s=arbSumme(a),sc=arbSummeChf(a),gratis=kvFall(a)!=='';
  var rowE=function(e){
    var art=egArt(e),vor=art==='vorgaengig',bet=arbBetrag(a,'e:'+e.id+':arbeit'),mins=arbeitMin(e),
        det=[dtDe(egDatum(e)),egZeitraum(e)||'',(e.status==='erledigt'?'abgeschlossen':''),(laeuft(e)?'Uhr läuft':''),(mins>0?arbVerr(mins):'')].filter(Boolean).join(' · ');
    return '<div class="arb-row"><div class="arb-t"><b>'+esc(egTitelTxt(e))+'</b><small>'+esc(egBez(e))+' · '+esc(det)+'</small>'+(mins>0&&bet==null?'<span class="arb-warn">Stundenansatz fehlt</span>':'')+'</div>'+
      '<div class="arb-m"><b>'+fmtHM(mins)+' h</b>'+(mins>0&&bet!=null?'<small>CHF '+chf(bet)+'</small>':'')+'</div>'+
      '<div class="arb-ctl"><button class="btn sm" data-act="sg-abr" data-eid="'+esc(e.id)+'">'+(e.type==='WR'?'Ansatz und Kosten':'Ansatz, Anfahrt, Kosten')+'</button><button class="btn sm" data-act="arb-art" data-eid="'+esc(e.id)+'" data-v="'+(vor?'nachtraeglich':'vorgaengig')+'">'+(vor?'Zu Nacharbeit verschieben':'Zu Vorarbeit verschieben')+'</button></div>'+
      '<div class="arb-extra">'+kostenAlleHTML(e)+
      '<div class="arb-notiz"><input id="arbN-'+esc(e.id)+'" placeholder="Was wurde gemacht? (optional)" aria-label="Was wurde gemacht?"><button class="btn" data-act="arb-notiz-add" data-eid="'+esc(e.id)+'">Speichern</button></div></div></div>';
  };
  var sect=function(art,titel,hint){
    var list=es.filter(function(e){return egArt(e)===art}),
        entL=ent.filter(function(x){return (x.art||'nachtraeglich')===art}).sort(function(x,y){return String(x.datum||'').localeCompare(String(y.datum||''))||String(x.von||'').localeCompare(String(y.von||''))});
    return '<section class="arb-blk '+(art==='vorgaengig'?'v':'n')+'" aria-label="'+titel+'"><h3>'+titel+'</h3><p class="arb-hint">'+hint+'</p>'+
      (list.length||entL.length?list.map(rowE).join('')+entL.map(function(x){return arbRowM(a,x)}).join(''):'<p class="arb-leer">Noch keine '+titel+' erfasst.</p>')+
      '<div class="arb-foot"><button class="btn sm" data-act="arb-add" data-aid="'+esc(a.id)+'" data-art="'+art+'">'+I.plus+titel+' erfassen</button></div></section>';
  };
  return '<div class="card arbform"><h2>Aufwand</h2>'+
    '<p class="arb-intro">Zeit aus den Servicegängen und von Hand. Jede Minute zählt nur einmal.'+qh('Die Zeit aus dem Servicegang erscheint hier automatisch. Mit «Verschieben» ordnest du sie der Vor- oder Nacharbeit zu. Stundenansatz, Anfahrt und Materialpreise setzt du pro Servicegang mit «Ansatz, Anfahrt, Kosten».')+'</p>'+
    (gratis?'<div class="note gold" style="margin:0 0 14px">Garantie oder Kulanz: keine Kosten für den Kunden. Die Zeit wird erfasst, berechnet wird 0 CHF.</div>':'')+
    '<div class="arb-sum" role="group" aria-label="Summen">'+
      '<div class="v"><small>Vorarbeit</small><b>'+fmtHM(s.v)+' h</b><em>CHF '+chf(sc.v)+'</em></div>'+
      '<div class="n"><small>Nacharbeit</small><b>'+fmtHM(s.n)+' h</b><em>CHF '+chf(sc.n)+'</em></div>'+
      '<div class="all"><small>Gesamt</small><b>'+fmtHM(s.t)+' h</b><em>CHF '+chf(sc.t)+'</em></div></div>'+
    (sc.ohne?'<p class="hint warn" style="margin:-8px 0 14px">'+sc.ohne+' Position(en) ohne Preis zählen noch nicht in die Summe.</p>':'')+
    sect('vorgaengig','Vorarbeit','Arbeit vorab. Steht in der Rechnung zuerst.')+
    sect('nachtraeglich','Nacharbeit','Arbeit im Nachgang. Steht in der Rechnung danach.')+
    '</div>';
}
/* Weitere Arbeit von Hand: vorgängig oder nachträglich, Datum, Zeit von–bis oder Dauer */
function arbDialog(aid,pre){
  var a=rec(aid);if(!a)return;pre=pre||{};
  var art=pre.art==='vorgaengig'?'vorgaengig':'nachtraeglich',titel=art==='vorgaengig'?'Vorarbeit':'Nacharbeit';
  var egOpts='<option value="">– kein Servicegang –</option>'+einsaetzeOf(a).map(function(e){return '<option value="'+esc(e.id)+'"'+(pre.eg===e.id?' selected':'')+'>'+egBez(e)+' · '+esc(dtDe(egDatum(e)))+'</option>'}).join('');
  openDialog('<h2>'+titel+' erfassen</h2>'+
    '<p class="hint" style="margin:0 0 10px">Von–bis eintippen oder einfach die Dauer, z. B. 1:30.'+qh('Zeit von–bis oder die Dauer direkt. Dauer: 45 (Minuten), 1:30 (Stunden:Minuten) oder 1,5 (Stunden).')+'</p>'+
    '<input type="hidden" id="arbArt" value="'+art+'">'+
    '<div class="fld"><label class="lab" for="arbTxt">Was wurde gemacht?</label><input id="arbTxt" value="'+esc(pre.t||'')+'" placeholder="z. B. Nachbearbeitung, Firmware, Rückruf"></div>'+
    '<div class="grid"><div class="fld"><label class="lab" for="arbDat">Datum</label><input id="arbDat" type="date" value="'+esc(pre.datum||todayISO())+'"></div>'+
    '<div class="fld"><label class="lab" for="arbVon">von</label><input id="arbVon" type="time" value="'+esc(pre.von||'')+'"></div>'+
    '<div class="fld"><label class="lab" for="arbBis">bis</label><input id="arbBis" type="time" value="'+esc(pre.bis||'')+'"></div></div>'+
    '<div class="fld"><label class="lab" for="arbMin">oder Dauer</label><input id="arbMin" inputmode="decimal" value="'+esc(pre.min!=null?String(pre.min):'')+'" placeholder="z. B. 45 oder 1:30"></div>'+
    '<div class="fld"><label class="lab" for="arbEg">Servicegang</label><select id="arbEg">'+egOpts+'</select></div>'+
    '<p class="err" id="arbErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="arb-save" data-aid="'+esc(a.id)+'">Eintragen</button></div>',{center:true});
}
function arbSave(aid){
  var a=rec(aid),err=$('#arbErr');if(!a)return;
  var t=String(($('#arbTxt')||{}).value||'').trim(),art=(($('#arbArt')||{}).value)||'nachtraeglich',dat=(($('#arbDat')||{}).value)||todayISO();
  var von=(($('#arbVon')||{}).value)||'',bis=(($('#arbBis')||{}).value)||'',min=parseDauer((($('#arbMin')||{}).value));
  var eg=(($('#arbEg')||{}).value)||'',ansRaw=(($('#arbAns')||{}).value)||'';
  if(!t){if(err)err.textContent='Bitte beschreiben, was gemacht wurde.';return}
  if(von&&bis){var mv=t2m(von),mb=t2m(bis);if(mv==null||mb==null||mb<=mv){if(err)err.textContent='Die Endzeit muss nach der Anfangszeit liegen.';return}min=mb-mv}
  if(!(min>0)||min>24*60){if(err)err.textContent='Bitte Zeit von–bis oder eine Dauer eintragen.';return}
  var me=Auth.user||{},eR=eg?rec(eg):null;
  a.arbeiten=(a.arbeiten||[]).concat([{id:'arb_'+Date.now().toString(36)+'_'+Math.floor(Math.random()*1e6).toString(36),t:t,art:art,min:Math.round(min),datum:dat,von:von||null,bis:bis||null,ansatz:ansRaw?+ansRaw:null,uid:me.id||'',name:me.name||'',eg:eg||null,egLauf:eR?eR.lauf:null,at:Date.now()}]);
  touch(a,{now:true});
  if(a.rechnung&&a.rechnung.positionen&&syncPositionen(a,false))rechnungChanged(a);
  closeDialog();toast('Arbeit eingetragen');render();
}
document.addEventListener('change',function(ev){var tg=ev.target;if(tg&&tg.dataset&&tg.dataset.kostenEid){var ee=rec(tg.dataset.kostenEid);if(ee){ee.kosten=ee.kosten||{};ee.kosten.notiz=tg.value;touch(ee,{now:true})}}});
document.addEventListener('change',function(ev){var tg=ev.target;if(!tg||!tg.dataset)return;
  if(tg.dataset.arbrab!=null){var a=A();if(!a)return;var v=num(tg.value)||0;if(v>15){v=15;toast('Maximal 15 % Rabatt auf Arbeit')}if(v<0)v=0;a.arbeitRabatt=v;touch(a,{now:true});if(a.rechnung&&a.rechnung.positionen&&syncPositionen(a,false))rechnungChanged(a);render();return}
  if(tg.dataset.bp){var b=A();if(!b)return;b.bestellung=b.bestellung||{rows:[],status:'ausstehend'};b.bestellung.pauschale=b.bestellung.pauschale||{};if(tg.dataset.bp==='preis')b.bestellung.pauschale.preis=tg.value;else b.bestellung.pauschale.mw=tg.value;touch(b,{now:true});if(b.rechnung&&b.rechnung.positionen&&syncPositionen(b,false))rechnungChanged(b);render()}
});
/* Anzeige-Tick: laufende Uhren aktualisieren und rot schalten, sobald 1 h erreicht ist */
function tickTimers(){$$('[data-tick]').forEach(function(el){var e=rec(el.dataset.tick||'');if(e&&laeuft(e)){el.textContent=fmtClock(zeitMs(e));var box=el.closest('[data-rotbox]');if(box)box.classList.toggle('is-rot',svcRot(e))}})}
function zeIstMin(){} /* (entfernt, nur Platzhalter für alte Aufrufe) */



/* Kosten eines Servicegangs (intern) */
function chf(n){n=+n||0;var r=Math.round(parseFloat((Math.abs(n)*100).toPrecision(12)))/100;return (n<0&&r>0?-r:r).toLocaleString('de-CH',{minimumFractionDigits:2,maximumFractionDigits:2})}
function kostenZeilen(e){
  var st=settings(),z=e.zeit||{},out=[],lab=egBez(e);
  if(e.type!=='WR'&&!(e.f&&e.f.ort_werkstatt===true)&&(z.anf?!z.anf.keine:(z.anfahrtMin!=null&&z.anfahrtMin>0))){var h=rundeH(z.anfahrtMin||0,st.rundungAnfahrt);var _pa=z.anf?{ort:z.anf.ort,chf:+z.anf.chf||0,_t:anfText(z.anf)}:anfPauschAlt(kundeOf(auftragOf(e)));out.push(_pa?{key:'e:'+e.id+':anfahrt',text:'Anfahrt '+lab+' · '+(_pa._t||'Pauschale '+_pa.ort),menge:1,einheit:'Pauschal',preis:_pa.chf,unbekannt:false,mw:'leist'}:{key:'e:'+e.id+':anfahrt',text:'Anfahrt '+lab+' ('+fmtHM(z.anfahrtMin)+' h)',menge:h,einheit:'h',preis:st.anfahrtProH,unbekannt:false,mw:'leist'})}
  var am=arbeitMin(e);
  if(am>0){var hh=rundeH(am,st.rundungArbeit);
    out.push({key:'e:'+e.id+':arbeit',text:'Arbeitszeit / Reparaturaufwand '+lab+' ('+fmtHM(am)+' h)'+(z.ansatz?'':' – Ansatz fehlt'),menge:hh,einheit:'h',preis:z.ansatz||0,unbekannt:!z.ansatz,mw:'leist'})}
  (e.rows||[]).forEach(function(r,i){
    var t=r.bezeichnung||r.geraet||'';if(!String(t).trim()||saRowLeer(r))return;
    var m=num(r.menge||'1')||1;
    out.push({key:'e:'+e.id+':m'+i,text:t+(r.artnr?' ('+r.artnr+')':'')+(r.serie?' · SN '+r.serie:''),menge:m,einheit:r.einheit||'Stk.',preis:num(r.preis||'')||0,unbekannt:!!r.unbekannt||!String(r.preis||'').trim(),mw:r.mw});
  });
  (e.zusatz||[]).forEach(function(r,i){if(!String(r.text||'').trim())return;
    out.push({key:'e:'+e.id+':z'+i,text:r.text,menge:num(r.menge||'1')||1,einheit:r.einheit||'Pauschal',preis:num(r.preis||'')||0,unbekannt:!!r.unbekannt||!String(r.preis||'').trim(),mw:r.mw})});
  if(kvFall(auftragOf(e))){out.forEach(function(x){x.preis=0;x.unbekannt=false;x.text=x.text+' – Garantie/Kulanz'})}
  return out;
}
function bestellZeilen(a){
  return ((a.bestellung&&a.bestellung.rows)||[]).map(function(r,i){
    if(!String(r.text||'').trim())return null;
    return {key:'b:'+i,text:r.text+(r.artnr?' ('+r.artnr+')':''),menge:num(r.menge||'1')||1,einheit:'Stk.',preis:num(r.preis||'')||0,unbekannt:!!r.unbekannt||!String(r.preis||'').trim(),mw:r.mw};
  }).filter(Boolean);
}
function summe(zeilen){return r2(zeilen.reduce(function(s,z){return s+(z.unbekannt?0:r2(num(z.menge)*num(z.preis)))},0))}
function offenePunkte(a){
  var out=[];
  einsaetzeOf(a).forEach(function(e){
    var lab=egBez(e);
    if(e.status!=='erledigt')out.push(lab+': noch nicht abgeschlossen.');
    if(e.kosten&&e.kosten.alle===false)out.push(lab+': nicht alle Kostenpunkte erfasst.'+(e.kosten.notiz?' · '+e.kosten.notiz:''));
    else if(!e.kosten||e.kosten.alle==null)out.push(lab+': Frage „Alle Kostenpunkte erfasst?“ noch offen.');
    if(e.zeit&&!e.zeit.ansatz&&arbeitMin(e)>0)out.push(lab+': Stundenansatz fehlt.');
    if(laeuft(e))out.push(lab+': Zeiterfassung läuft noch.');
  });
  ((a.rechnung&&a.rechnung.positionen)||[]).forEach(function(z){if(z.unbekannt)out.push('Preis unbekannt: '+z.text)});
  if(a.rechnung&&a.rechnung.offenNotiz)out.push(a.rechnung.offenNotiz);
  if(a.rechnung&&!reGeraet(a))out.push('Gerätebezeichnung fehlt: Im Text steht dann «'+inS(reWas(a))+'».');
  if(kvOhneAntwort(a)&&(a.status==='abgeschlossen'||einsaetzeOf(a).length))out.push('Kostenvoranschlag: Antwort des Kunden fehlt. Sie bestimmt die Gebühr auf der Rechnung.');
  if(a.bestellung&&a.bestellung.rows&&a.bestellung.rows.length&&!(a.bestellung.pauschale&&String(a.bestellung.pauschale.preis==null?'':a.bestellung.pauschale.preis).trim()!==''))out.push('Bestellpauschale: Betrag eintragen oder 0 setzen.');
  return out;
}
function rechnungAlterTage(a){if(!a.closedAt)return 0;return Math.floor((Date.now()-a.closedAt)/86400000)}
/* Rechnung: verschickt (Anzahl), Mahnstufe 0/1/2, bezahlt. Alte Rechnungen mit Status „verrechnet“ gelten als 1× verschickt. */
var STUFE_LABEL=['Rechnung','1. Mahnung','2. Mahnung'];
function reVersandt(re){if(!re)return 0;if(re.versandt!=null)return +re.versandt||0;return re.status==='verrechnet'?1:0}
function reBezahlt(re){return !!(re&&re.bezahltAt)}
function keineRechnung(a){return !!(a&&a.keineRechnung&&a.keineRechnung.at)}
function teilrechnungen(a){return (a&&Array.isArray(a.teilrechnungen))?a.teilrechnungen:[]}
function teilSumme(a){return r2(teilrechnungen(a).reduce(function(s,x){return s+(+x.betrag||0)},0))}
function rechnungErledigt(a){return reBezahlt(a&&a.rechnung)||reVersandt(a&&a.rechnung)>0||keineRechnung(a)}
function reStufe(re){return (re&&+re.mahnstufe)||0}
function reFaelligISO(re,st){st=st||settings();var s=reStufe(re);
  if(s&&re.mahnAt&&re.mahnAt[s]){var d=new Date(re.mahnAt[s]);d.setDate(d.getDate()+(+st.mahnFrist||10));return isoOf(d.getTime())}
  return faelligISO(re,st)}
function reUeberfaelligTage(re,st){if(!reVersandt(re)||reBezahlt(re))return 0;var f=new Date(reFaelligISO(re,st)+'T23:59:59').getTime();return Date.now()>f?Math.ceil((Date.now()-f)/86400000):0}
function reStufeVerschickt(re,s){return (re.versandLog||[]).some(function(x){return (x.stufe||0)===s&&x.at>=((re.mahnAt&&re.mahnAt[s])||0)-60000})}
function reStatusText(re){if(reBezahlt(re))return 'Bezahlt am '+fmtDate(re.bezahltAm||isoOf(re.bezahltAt));var s=reStufe(re),n=reVersandt(re);
  if(s)return STUFE_LABEL[s]+(reStufeVerschickt(re,s)?' verschickt':' vorbereitet');if(n)return n+'× verschickt';return 'Nicht verschickt'}
/* Wichtige Änderungen am Auftrag protokollieren (nur zur Information, im Verlauf sichtbar) */
function logEvent(a,t){if(!a)return;a.log=(a.log||[]).concat([{id:newId(),at:Date.now(),t:t,g:[userName(),Dev.name()].filter(Boolean).join(' · ')}])}
function reMarkSent(a,o){o=o||{};var rs=a.rechnung,now0=Date.now(),at=o.at||now0,sf1=reStufe(rs);if(isoOf(at)===isoOf(now0))at=now0;
  rs.versandt=reVersandt(rs)+1;rs.versandAt=at;rs.versandLog=(rs.versandLog||[]).concat([{at:at,stufe:sf1,via:o.via||'',to:o.to||''}]);
  rs.status='verrechnet';if(!rs.verrechnetAt)rs.verrechnetAt=at;if(sf1){rs.mahnAt=rs.mahnAt||{};if(!rs.mahnAt[sf1])rs.mahnAt[sf1]=at}
  logEvent(a,(sf1?STUFE_LABEL[sf1]:'Rechnung')+' verschickt'+(o.via?' ('+o.via+(o.to?' an '+o.to:'')+')':''));touch(a,{now:true,meta:true});
  toast((sf1?STUFE_LABEL[sf1]:'Rechnung')+' als verschickt vermerkt'+(o.via?' ('+o.via+')':'')+'. Zahlbar bis '+fmtDate(reFaelligISO(rs))+'.')}
function rePill(re,st){var cls=reBezahlt(re)?'ok':(reUeberfaelligTage(re,st)?'red':(reVersandt(re)?'gold':''));return '<span class="pill '+cls+'">'+esc(reStatusText(re))+'</span>'}

/* Übernahme der Fälle aus der Vorversion (ein Datensatz je Formular) */
function migrateOld(){
  var olds=[];Store.cases.forEach(function(r){if(!r.deleted&&!r.kind&&SCHEMA[r.type])olds.push(r)});
  if(!olds.length)return 0;
  olds.forEach(function(o){
    var f=o.f||{},sc=SCHEMA[o.type];
    var nm=String(f.kunde_name||'').trim(),parts=nm.split(/[ ,]+/).filter(Boolean);
    var kd={anrede:'',vorname:'',nachname:'',firma:'',tel:f.kunde_tel||'',email:f.kunde_email||'',kundenNr:f.kunden_nr||''};
    if(/,/.test(nm)){kd.nachname=nm.split(',')[0].trim();kd.vorname=(nm.split(',')[1]||'').trim()}
    else if(parts.length>1){kd.vorname=parts.slice(0,-1).join(' ');kd.nachname=parts[parts.length-1]}else kd.nachname=nm;
    var ad=String(f.kunde_adresse||''),m=/^(.*?),?\s*(\d{4})\s+(.+)$/.exec(ad);
    if(m){kd.strasse=m[1].trim();kd.plz=m[2];kd.ort=m[3].trim()}else kd.strasse=ad;
    var k=(nm||kd.tel)?(kundeMatches(kd)[0]||{}).k:null;
    if(!k)k=newRec('kunde',kd);
    var a=newRec('auftrag',{nr:f[sc.nrKey]||'',kundeId:k.id,art:o.type==='IA'?'installation':'reparatur',status:'offen',docs:[]});
    var ef={};for(var key in f){if(!/^kunde_|^sig_kunde_|^sig_ma_|^arbeitszeit|^anfahrt_|^reparatur_nr$|^auftrags_nr$|^kunden_nr$/.test(key))ef[key]=f[key]}
    var e=newRec('einsatz',{auftragId:a.id,type:o.type,lauf:o.type==='SR'?nextSgNr(k.id):1,status:o.sig&&o.sig.kunde?'erledigt':'laufend',f:ef,rows:o.rows||[],
      sig:o.sig&&o.sig.kunde?{kunde:o.sig.kunde}:{},signer:{name:f.sig_kunde_name||'',ort:f.sig_kunde_ort||'',datum:f.sig_kunde_datum||''},zeit:{segs:[]},erledigtAt:o.sig&&o.sig.kunde?o.sig.kunde.at:null});
    delRec(o);
  });
  return olds.length;
}

/* ---------- Verschlüsselung ---------- */
var TE=new TextEncoder(),TD=new TextDecoder();
function b64e(buf){var u=buf instanceof Uint8Array?buf:new Uint8Array(buf),s='';for(var i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
function b64d(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function b64ue(buf){return b64e(buf).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64ud(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return b64d(s)}
function rnd(n){return crypto.getRandomValues(new Uint8Array(n))}
var USER_NAME='',DEFAULT_EMAIL='',KDF_ITER=150000,KDF_ITER2=310000,SHARED_SALT='servicemappe/gemeinsam/v1',CHECK_TEXT='servicemappe-ok';
/* Freie Ausgabe: Es gibt keine Werkscodes. Alle Prüfwerte unten sind leer und passen nie.
   Eigene Codes erzeugt der Admin nach dem Gründen des Teams unter Admin › Codes. */
var START_PW={salt:'servicemappe-startpasswort/v1',iter:210000,hash:''};
/* Generalschlüssel (20 Zeichen): setzt über „Frisch aufsetzen“ das Admin-Passwort neu bzw. richtet den Admin ein. Nur der Hash steht hier – der Schlüssel selbst nie. */
var MASTER_KEY={salt:'servicemappe-generalschluessel/v1',iter:210000,hash:''};
/* Löschcode (16 Ziffern, früher Reset-Code), Eingabe hinter „Version“: Notfall des Inhabers. Löscht alle Daten auf diesem Gerät und setzt die App neu auf. Nur der Hash steht hier. */
var RESET_CODE={salt:'servicemappe-appreset/v1',iter:210000,hash:''};
var DEVICE_KEY={salt:'servicemappe-devcount/v1',iter:210000,hash:''};
/* Schein-Löschcode (früher Fake-Reset, im Admin-Merkblatt getarnt als „Übergabe-Reset“): täuscht einen frischen Reset vor, lässt die Zeitsperre aber heimlich weiterlaufen. Nur der Hash steht hier. */
var FAKE_RESET={salt:'servicemappe-fakereset/v1',iter:210000,hash:''};
var PSEUDO_DEV={salt:'servicemappe-pseudogeraet/v1',iter:210000,hash:''};
/* Wiederherstellungsschlüssel (16 Ziffern, früher Rettungscode): stellt ein durch die Zeitsperre unbrauchbar gemachtes Gerät wieder her. Nur der Hash steht hier. */
var RESCUE={salt:'servicemappe-rescue/v1',iter:210000,hash:''};
async function rescueOk(c){try{var x=String(c||'').replace(/[^0-9]/g,'');if(x.length<16)return false;return b64e(await Sec.bits(x,TE.encode(RESCUE.salt),RESCUE.iter))===RESCUE.hash}catch(e){return false}}
async function fakeResetOk(k){try{var c=String(k||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length<16)return false;return b64e(await Sec.bits(c,TE.encode(FAKE_RESET.salt),FAKE_RESET.iter))===FAKE_RESET.hash}catch(e){return false}}
async function fakeResetGo(){
  var tok=null;try{tok=WD.token()}catch(e){}
  var bis=(tok&&tok.bis)||(Date.now()+(WD.windowDays?WD.windowDays():30)*86400000);
  try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){}
  try{Store.cases.clear();Hold.reset()}catch(e){}
  Object.keys(localStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0&&['servicemappe.theme','servicemappe.devId','servicemappe.devName','servicemappe.lockMin'].indexOf(k)<0){try{localStorage.removeItem(k)}catch(e){}}});
  try{lsSet('servicemappe.fkKill',String(bis));lsSet('servicemappe.fake','1')}catch(e){}   /* versteckter Kill-Zeitpunkt = ursprüngliche Frist */
  try{Sec.key=Sec.syncKey=Sec.expKey=Sec.teamRaw=null;ASig.dropPriv();bilLockAll();Auth.unlocked=false;Auth.user=null}catch(e){}
  setTimeout(function(){location.reload()},150);
}
async function fkKillCheck(){try{var fk=+lsGet('servicemappe.fkKill');if(fk&&Date.now()>fk){
    try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}])}catch(e){}
    try{Store.cases.clear();Hold.reset()}catch(e){}
    Object.keys(localStorage).forEach(function(k){if(k.indexOf('servicemappe.')===0&&['servicemappe.theme','servicemappe.bg','servicemappe.devId','servicemappe.lockMin'].indexOf(k)<0){try{localStorage.removeItem(k)}catch(e){}}});
    try{Sec.key=Sec.syncKey=Sec.expKey=Sec.teamRaw=null;ASig.dropPriv();bilLockAll();Auth.unlocked=false;Auth.user=null}catch(e){}
    return true}}catch(e){}return false}
var Sec={key:null,syncKey:null,expKey:null,teamRaw:null,
  bits:async function(pw,salt,iter){
    var base=await crypto.subtle.importKey('raw',TE.encode(pw),'PBKDF2',false,['deriveBits']);
    return crypto.subtle.deriveBits({name:'PBKDF2',salt:salt,iterations:iter,hash:'SHA-256'},base,256);
  },
  localKey:async function(pw,salt,iter){
    return crypto.subtle.importKey('raw',await this.bits(pw,salt,iter),{name:'AES-GCM'},false,['encrypt','decrypt']);
  },
  /* Teamschlüssel (32 Byte) -> Schlüssel für Speicher, Abgleich und Exportdateien */
  fromRaw:async function(raw){
    var hk=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveKey']),z=new Uint8Array(0);
    return {
      syncKey:await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:z,info:TE.encode('abgleich')},hk,{name:'HMAC',hash:'SHA-256',length:256},false,['sign','verify']),
      expKey:await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:z,info:TE.encode('export')},hk,{name:'AES-GCM',length:256},false,['encrypt','decrypt']),
      key:await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:z,info:TE.encode('lokal-v2')},hk,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    };
  },
  /* Schlüssel nach dem Verfahren von Version 10/11 (für alte Exportdateien) */
  shared:async function(pw){return this.fromRaw(new Uint8Array(await this.bits(pw,TE.encode(SHARED_SALT),KDF_ITER)))},
  kek:async function(pw,saltB64,iter){return crypto.subtle.importKey('raw',await this.bits(pw,b64d(saltB64),iter||KDF_ITER2),{name:'AES-GCM'},false,['encrypt','decrypt'])},
  wrap:async function(key,raw){var iv=rnd(12);return {iv:b64e(iv),ct:b64e(await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,raw))}},
  unwrap:async function(key,o){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(o.iv)},key,b64d(o.ct)))},
  newCred:async function(pw,raw,priv){var salt=b64e(rnd(16)),k=await this.kek(pw,salt,KDF_ITER2),o={salt:salt,iter:KDF_ITER2,wrap:await this.wrap(k,raw),pwAt:Date.now()};if(priv)o.apk=await this.wrap(k,TE.encode(JSON.stringify(priv)));return o},
  recoveryCode:function(){var A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',b=rnd(20),s='';for(var i=0;i<20;i++){s+=A[b[i]%32];if(i%4===3&&i<19)s+='-'}return s},
  normCode:function(c){c=String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');var o='';for(var i=0;i<c.length;i++){o+=c[i];if(i%4===3&&i<c.length-1)o+='-'}return o},
  newRecovery:async function(code,raw,priv){var salt=b64e(rnd(16)),k=await this.kek(this.normCode(code),salt,100000),o={rsalt:salt,riter:100000,rwrap:await this.wrap(k,raw)};if(priv)o.apr=await this.wrap(k,TE.encode(JSON.stringify(priv)));return o},
  teamId:async function(raw){var a=Array.from(TE.encode('servicemappe-team/')).concat(Array.from(raw)),h=new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(a)));return b64ue(h).slice(0,12)},
  enc:async function(key,str){var iv=rnd(12);var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,TE.encode(str));return {iv:b64e(iv),ct:b64e(ct)}},
  dec:async function(key,o){return TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(o.iv)},key,b64d(o.ct)))},
  sign:async function(str){return b64e(await crypto.subtle.sign('HMAC',this.syncKey,TE.encode(str)))},
  verify:async function(str,tag){try{return await crypto.subtle.verify('HMAC',this.syncKey,b64d(tag),TE.encode(str))}catch(e){return false}}
};

/* ---------- Speicher (IndexedDB, Fallback localStorage), nur verschlüsselte Datensätze ---------- */
var DB={idb:null,
  open:function(){var self=this;return new Promise(function(res){
    try{var rq=indexedDB.open('servicemappe-faelle',2);
      rq.onupgradeneeded=function(){var d=rq.result;
        if(!d.objectStoreNames.contains('cases'))d.createObjectStore('cases',{keyPath:'id'});
        if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'k'});};
      rq.onsuccess=function(){self.idb=rq.result;res(true)};
      rq.onerror=function(){res(false)};rq.onblocked=function(){res(false)};
    }catch(e){res(false)}
  })},
  ls:function(){try{var o=JSON.parse(lsGet('servicemappe.store')||'null');return o&&o.cases&&o.meta?o:{meta:{},cases:{}}}catch(e){return {meta:{},cases:{}}}},
  all:function(store){var self=this;return new Promise(function(res){
    if(!self.idb){var o=self.ls()[store];res(Object.keys(o).map(function(k){return o[k]}));return}
    try{var out=[],cur=self.idb.transaction(store,'readonly').objectStore(store).openCursor();
      cur.onsuccess=function(){var c=cur.result;if(c){out.push(c.value);c.continue()}else res(out)};
      cur.onerror=function(){res(out)};
    }catch(e){res([])}
  })},
  get:function(store,key){var self=this;return new Promise(function(res){
    if(!self.idb){res(self.ls()[store][key]||null);return}
    try{var rq=self.idb.transaction(store,'readonly').objectStore(store).get(key);rq.onsuccess=function(){res(rq.result||null)};rq.onerror=function(){res(null)}}catch(e){res(null)}
  })},
  /* ops: {store, put} | {store, del} | {store, clear}; alles in einer Transaktion */
  write:function(ops){var self=this;return new Promise(function(res,rej){
    if(!self.idb){
      var o=self.ls();
      ops.forEach(function(op){var k=op.store==='meta'?'k':'id';if(op.clear)o[op.store]={};else if(op.del!=null)delete o[op.store][op.del];else o[op.store][op.put[k]]=op.put});
      try{localStorage.setItem('servicemappe.store',JSON.stringify(o));res()}catch(e){rej(e)}
      return;
    }
    try{var tx=self.idb.transaction(['cases','meta'],'readwrite');
      ops.forEach(function(op){var st=tx.objectStore(op.store);if(op.clear)st.clear();else if(op.del!=null)st.delete(op.del);else st.put(op.put)});
      tx.oncomplete=function(){res()};tx.onerror=function(){rej(tx.error)};tx.onabort=function(){rej(tx.error)};
    }catch(e){rej(e)}
  })}
};
var Local={timers:{},q:Promise.resolve(),
  rec:async function(c,key){var o=await Sec.enc(key||Sec.key,JSON.stringify(c));return {id:c.id,iv:o.iv,ct:o.ct}},
  put:function(c){
    var self=this;
    self.q=self.q.then(async function(){if(!Sec.key||!c)return;await DB.write([{store:'cases',put:await self.rec(c)}])})
      .catch(function(e){console.error(e);toast('Speichern auf diesem Gerät fehlgeschlagen')});
    return self.q;
  },
  later:function(id){var self=this;clearTimeout(self.timers[id]);self.timers[id]=setTimeout(function(){delete self.timers[id];self.put(Store.cases.get(id))},350)},
  flushAll:function(){var self=this;Object.keys(self.timers).forEach(function(id){clearTimeout(self.timers[id]);delete self.timers[id];self.put(Store.cases.get(id))});return self.q}
};

/* ---------- Anmeldung, Benutzer und Sperre ----------
   Ein Team teilt einen zufälligen Teamschlüssel (32 Byte). Jeder Benutzer meldet sich mit seinem Namen und
   eigenem Passwort an; damit ist der Teamschlüssel für ihn verschlüsselt (PBKDF2-SHA-256, 310 000 Runden, AES-GCM).
   Aus dem Teamschlüssel entstehen die Schlüssel für den Speicher auf dem Gerät, den Abgleich und Exportdateien.
   Darum klappt der Abgleich unabhängig davon, welches Passwort jemand hat.
   Admin-Entscheide (Benutzer, Löschungen, Absender und MWST) unterschreibt der Admin
   digital (ECDSA P-256). Sein Signierschlüssel ist mit dem Admin-Passwort verschlüsselt. Alle Geräte prüfen die
   Unterschrift beim Abgleich und weisen Ungültiges zurück. */
var Auth={unlocked:false,last:Date.now(),user:null,
  lockMin:function(){var v=+lsGet('servicemappe.lockMin');return [5,15,30,60].indexOf(v)>=0?v:15}};
var LOCK={invite:null,codes:null,pending:null,pwForce:null,lehrling:null};
var ADMIN_LOGIN='Admin';
function isAdmin(){return !!(Auth.user&&Auth.user.role==='admin')}
function isLehrling(){return !!(Auth.user&&Auth.user.role==='lehrling')}
function roleLabel(r){return r==='admin'?'Admin':(r==='lehrling'?'Lehrling':'Benutzer')}
/* Was ein Lehrling NICHT darf */
function pMail(){return !isLehrling()}        /* E-Mail schreiben / Mail-Bereich */
function pPhone(){return !isLehrling()}        /* Telefonieren (tel:-Links) */
function pSend(){return !isLehrling()}         /* Dokumente an Kunden senden (Rechnung, KV, Erste Übersicht) */
function pFinanzen(){return !isLehrling()}     /* Rechnungen, Mahnungen, Steuern, Preise */
function pDelete(){return !isLehrling()}       /* Löschen/Archivieren */
function pExport(){return isAdmin()}
function lehrlingStop(was){toast((was||'Diese Funktion')+' ist für Lehrlinge gesperrt.')}
function userName(){return Auth.user?Auth.user.name:''}
function normLogin(s){return String(s||'').trim().replace(/\s+/g,' ').toLowerCase()}
async function legacyCases(){
  var out=[];
  (await DB.all('cases')).forEach(function(r){if(r&&r.id&&!r.ct&&(SCHEMA[r.type]||KINDS[r.kind]))out.push(r)});
  try{JSON.parse(lsGet('servicemappe.cases')||'[]').forEach(function(r){if(r&&r.id&&SCHEMA[r.type]&&!out.some(function(x){return x.id===r.id}))out.push(r)})}catch(e){}
  return out;
}
function pwField(id,label,ac){
  return '<div class="fld"><label class="lab" for="'+id+'">'+esc(label)+'</label><div class="pw"><input type="password" id="'+id+'" autocomplete="'+ac+'" autocapitalize="off" spellcheck="false">'+
    '<button type="button" class="pw-eye" data-act="pw-eye" data-for="'+id+'" aria-label="Passwort anzeigen">'+I.eye+'</button></div></div>';
}
function txtField(id,label,v,ac,ph){return '<div class="fld"><label class="lab" for="'+id+'">'+esc(label)+'</label><input id="'+id+'" value="'+esc(v||'')+'" autocomplete="'+(ac||'off')+'" autocapitalize="words" spellcheck="false"'+(ph?' placeholder="'+esc(ph)+'"':'')+'></div>'}
function validEmail(v){return /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(v)}
/* Passwortregeln für alle Konten */
var PW_REGELN='Mindestens 8 Zeichen, davon mindestens ein Grossbuchstabe und ein Sonderzeichen (z. B. % ! ? # $ & * - _). Bitte ein Passwort wählen, das du nirgends sonst verwendest.';
function pwRules(pw){pw=String(pw||'');return [{ok:pw.length>=8,t:'Mindestens 8 Zeichen'},{ok:/[A-ZÄÖÜ]/.test(pw),t:'Mindestens ein Grossbuchstabe'},{ok:/[^A-Za-z0-9ÄÖÜäöüß\s]/.test(pw),t:'Mindestens ein Sonderzeichen, z. B. % ! ? # $ & * - _'}]}
function pwOkRules(pw){return pwRules(pw).every(function(r){return r.ok})}
function pwRulesHTML(id){return '<ul class="pwrules" id="'+(id||'pwRules')+'" aria-live="polite">'+pwRules('').map(function(r){return '<li>'+esc(r.t)+'</li>'}).join('')+'</ul>'}
function pwRulesLive(inp,id){var ul=document.getElementById(id||'pwRules');if(!ul)return;ul.innerHTML=pwRules(inp.value).map(function(r){return '<li class="'+(r.ok?'ok':'')+'">'+(r.ok?'✓ ':'')+esc(r.t)+'</li>'}).join('')}
/* Schutz gegen Durchprobieren: nach 5 Fehlversuchen wachsende Wartezeit (30 s bis max. 1000 s), pro Nutzer getrennt, auch über einen Neustart hinweg */
var Throttle={get:function(){try{return JSON.parse(lsGet('servicemappe.authFail')||'{}')||{}}catch(e){return {}}},
  _rec:function(o,name){var key=normLogin(name)||'_';o.u=o.u||{};return o.u[key]||(o.u[key]={})},
  wait:function(name){var r=this._rec(this.get(),name);return r.until&&r.until>Date.now()?Math.ceil((r.until-Date.now())/1000):0},
  fail:function(name){var o=this.get(),r=this._rec(o,name);r.n=(r.n||0)+1;if(r.n>=5)r.until=Date.now()+Math.min(1000000,30000*Math.pow(2,r.n-5));lsSet('servicemappe.authFail',JSON.stringify(o))},
  ok:function(name){var o=this.get();if(name){var key=normLogin(name)||'_';if(o.u&&o.u[key]){delete o.u[key];lsSet('servicemappe.authFail',JSON.stringify(o))}}else{try{localStorage.removeItem('servicemappe.authFail')}catch(e){}}}};
var _thTimer=null,RESC_SKIP=false,RESCUE_CC='',_ktT=null;
function throttleCountdown(errSel,btnSel,name){
  if(_thTimer){clearInterval(_thTimer);_thTimer=null}
  function tick(){var w=Throttle.wait(name),e=$(errSel),b=btnSel?$(btnSel):null;
    if(w<=0){if(_thTimer){clearInterval(_thTimer);_thTimer=null}if(e)e.textContent='';if(b){b.disabled=false}return}
    if(e)e.textContent='Zu viele Fehlversuche. Bitte noch '+w+' Sekunde'+(w===1?'':'n')+' warten.';if(b)b.disabled=true}
  tick();if(Throttle.wait(name)>0)_thTimer=setInterval(tick,1000)}
/* Benutzer auf diesem Gerät. Die Anmeldedaten liegen verschlüsselt im Bereich „meta“, das Passwort selbst nie. */
async function metaUsers(){return (await DB.all('meta')).filter(function(m){return m&&typeof m.k==='string'&&m.k.indexOf('user:')===0})}
async function metaUserByLogin(v){var n=normLogin(v);if(!n)return null;var all=(await metaUsers()).filter(function(u){return !u.disabled});
  return all.filter(function(u){return normLogin(u.name)===n})[0]||all.filter(function(u){return u.role==='admin'&&(n==='admin'||normLogin(u.email)===n)})[0]||null}
function credFields(o){var c={};['salt','iter','wrap','pwAt','rsalt','riter','rwrap','apk','apr','gsalt','giter','gwrap','gapr'].forEach(function(f){if(o&&o[f]!=null)c[f]=o[f]});return c}
async function setKeys(raw){var k=await Sec.fromRaw(raw);Sec.key=k.key;Sec.syncKey=k.syncKey;Sec.expKey=k.expKey;Sec.teamRaw=raw}
async function startPwOk(pw){try{return b64e(await Sec.bits(pw,TE.encode(START_PW.salt),START_PW.iter))===START_PW.hash}catch(e){return false}}
async function masterKeyOk(k){try{var c=String(k||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length<16)return false;return b64e(await Sec.bits(c,TE.encode(MASTER_KEY.salt),MASTER_KEY.iter))===MASTER_KEY.hash}catch(e){return false}}
async function resetCodeOk(c){try{var x=String(c||'').replace(/[^0-9]/g,'');if(x.length<8)return false;return b64e(await Sec.bits(x,TE.encode(RESET_CODE.salt),RESET_CODE.iter))===RESET_CODE.hash}catch(e){return false}}
async function deviceKeyOk(c){try{var x=String(c||'').replace(/[^0-9]/g,'');if(x.length<16)return false;return b64e(await Sec.bits(x,TE.encode(DEVICE_KEY.salt),DEVICE_KEY.iter))===DEVICE_KEY.hash}catch(e){return false}}
async function gBlob(gsCanon,raw,priv){var salt=b64e(rnd(16)),k=await Sec.kek(gsCanon,salt,100000),o={gsalt:salt,giter:100000,gwrap:await Sec.wrap(k,raw)};if(priv)o.gapr=await Sec.wrap(k,TE.encode(JSON.stringify(priv)));return o}
function maxAdminDevices(){var n=+lsGet('servicemappe.maxAdminDevices');return (n===1||n===2)?n:1}
function deviceCountDialog(){
  if(!(typeof Auth!=='undefined'&&Auth.unlocked&&isAdmin())){openDialog('<h2>Gerät festlegen</h2><p>Zum Festlegen dieses Geräts als Gerät 1 oder 2 bitte als Admin anmelden.</p><div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{center:true,modal:true});return}
  openDialog('<h2>Gerät festlegen</h2><p>Dieses Gerät festlegen:</p><div class="devpick"><button class="devnum" data-act="odev-set" data-n="1" aria-label="Als Gerät 1">1</button><button class="devnum" data-act="odev-set" data-n="2" aria-label="Als Gerät 2">2</button></div>',{center:true,modal:true});
}
function resetCodeDialog(){
  openDialog('<h2>App zurücksetzen</h2><p>'+uiSatz('Notfall des Inhabers: Mit dem Löschcode (16 Ziffern) werden *alle Daten auf diesem Gerät* gelöscht und die App neu aufgesetzt. Über den Abgleich mit einem anderen Gerät oder eine Sicherung kommen die Daten zurück.')+'</p>'+
    '<div class="fld"><label class="lab" for="rcodeIn">Löschcode</label><input id="rcodeIn" inputmode="numeric" autocomplete="off" placeholder="XXXX-XXXX-XXXX"></div>'+
    '<p class="err" id="rcodeErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary danger-fill" id="rcodeGo" data-act="rcode-go">App zurücksetzen</button></div>',{center:true});
}
async function resetCodeGo(){
  var c=($('#rcodeIn')||{}).value,err=$('#rcodeErr');
  if(Throttle.wait('_reset')){throttleCountdown('#rcodeErr','#rcodeGo','_reset');return}
  if(!(await resetCodeOk(c))){Throttle.fail('_reset');if(Throttle.wait('_reset')){throttleCountdown('#rcodeErr','#rcodeGo','_reset')}else if(err){err.textContent='Der Löschcode stimmt nicht.'}return}
  Throttle.ok('_reset');await wipeAll();
}
function masterRecoverDialog(){
  openDialog('<h2>Frisch aufsetzen</h2><p>Setzt mit dem Generalschlüssel ein neues Admin-Passwort. Ist auf diesem Gerät keine Wiederherstellung möglich, wird es auf Werk gestellt – die Daten kommen danach per Abgleich oder aus der Datei Backup_….json zurück.</p>'+
    '<div class="fld"><label class="lab" for="mkKey">Generalschlüssel</label><input id="mkKey" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div>'+
    pwField('mkPw','Neues Admin-Passwort','new-password')+pwRulesHTML('mkRules')+pwField('mkPw2','Passwort wiederholen','new-password')+
    '<p class="err" id="mkErr" role="alert"></p>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="master-ok" id="mkOk">Auf Werkseinstellung setzen</button></div>',{center:true});
}
async function masterRecoverOk(){
  var key=($('#mkKey')||{}).value,pw=($('#mkPw')||{}).value,pw2=($('#mkPw2')||{}).value,err=$('#mkErr');
  if(Throttle.wait('_master')){throttleCountdown('#mkErr','#mkOk','_master');return}
  if(await fakeResetOk(key)){Throttle.ok('_master');closeDialog();await fakeResetGo();return}
  if(!(await masterKeyOk(key))){Throttle.fail('_master');if(Throttle.wait('_master')){throttleCountdown('#mkErr','#mkOk','_master')}else if(err){err.textContent='Der Generalschlüssel stimmt nicht.'}return}
  if(!pwOkRules(pw)){if(err)err.textContent='Das Passwort erfüllt die Regeln noch nicht.';return}
  if(pw!==pw2){if(err)err.textContent='Die beiden Passwörter stimmen nicht überein.';return}
  Throttle.ok('_master');
  var gsCanon=String(key).toUpperCase().replace(/[^A-Z0-9]/g,'');
  var a2=await DB.get('meta','auth2');
  if(a2){
    var u=await metaUserByLogin(ADMIN_LOGIN);if(!u){u=(await metaUsers()).filter(function(x){return x.role==='admin'})[0]}
    if(!(u&&u.gwrap)){closeDialog();lockBusy(true,'Gerät wird zurückgesetzt …');try{await DB.write([{store:'cases',clear:true},{store:'meta',clear:true}]);await firstLogin(ADMIN_LOGIN,pw,true,gsCanon);try{audit('Gerät über Generalschlüssel auf Werk gestellt und neu eingerichtet')}catch(e){}}catch(e){console.error(e);lockFail('Das Zurücksetzen ist fehlgeschlagen.')}return}
    var raw=null,priv=null;
    try{var gk=await Sec.kek(gsCanon,u.gsalt,u.giter);raw=await Sec.unwrap(gk,u.gwrap);if(u.gapr)priv=JSON.parse(TD.decode(await Sec.unwrap(gk,u.gapr)))}catch(e){raw=null}
    if(!raw){if(err)err.textContent='Die Entschlüsselung ist fehlgeschlagen.';return}
    closeDialog();lockBusy(true,'Passwort wird zurückgesetzt …');
    try{
      var rc=Sec.recoveryCode();
      Object.assign(u,await Sec.newCred(pw,raw,priv),await Sec.newRecovery(rc,raw,priv),await gBlob(gsCanon,raw,priv));
      u.mustChange=false;u.ok=true;delete u.startPw;
      await DB.write([{store:'meta',put:u}]);lsSet('servicemappe.lastLogin',u.name);
      LOCK.codes=[{name:u.name,code:rc}];await openSession(raw,u,pw,priv);
      try{audit('Admin-Passwort mit Generalschlüssel zurückgesetzt')}catch(e){}toast('Neues Admin-Passwort gesetzt');
    }catch(e){console.error(e);lockFail('Das Zurücksetzen ist fehlgeschlagen.')}
    return;
  }
  closeDialog();lockBusy(true,'Admin wird eingerichtet …');
  try{await firstLogin(ADMIN_LOGIN,pw,true,gsCanon);try{audit('Admin per Generalschlüssel eingerichtet')}catch(e){}}
  catch(e){console.error(e);lockFail('Die Einrichtung ist fehlgeschlagen.')}
}
