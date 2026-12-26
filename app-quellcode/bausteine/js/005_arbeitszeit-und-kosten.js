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
    (sc.ohne?'<p class="hint warn" style="margin:-8px 0 14px">Positionen ohne Preis: '+sc.ohne+'. Sie zählen noch nicht in die Summe.</p>':'')+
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
  if(von&&bis){var mv=t2m(von),mb=t2m(bis);if(zeUeber(mv,mb))mb+=1440;if(mv==null||mb==null||mb<=mv){if(err)err.textContent='Die Endzeit muss nach der Anfangszeit liegen.';return}min=mb-mv}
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
    out.push({key:'e:'+e.id+':m'+(r.zid||i),text:t+(r.artnr?' ('+r.artnr+')':'')+(r.serie?' · SN '+r.serie:''),menge:m,einheit:r.einheit||'Stk.',preis:num(r.preis||'')||0,unbekannt:!!r.unbekannt||!String(r.preis||'').trim(),mw:r.mw});
  });
  (e.zusatz||[]).forEach(function(r,i){if(!String(r.text||'').trim())return;
    out.push({key:'e:'+e.id+':z'+(r.zid||i),text:r.text,menge:num(r.menge||'1')||1,einheit:r.einheit||'Pauschal',preis:num(r.preis||'')||0,unbekannt:!!r.unbekannt||!String(r.preis||'').trim(),mw:r.mw})});
  if(kvFall(auftragOf(e))){out.forEach(function(x){x.preis=0;x.unbekannt=false;x.text=x.text+' – Garantie/Kulanz'})}
  return out;
}
function bestellZeilen(a){
  return ((a.bestellung&&a.bestellung.rows)||[]).map(function(r,i){
    if(!String(r.text||'').trim())return null;
    return {key:'b:'+(r.zid||i),text:r.text+(r.artnr?' ('+r.artnr+')':''),menge:num(r.menge||'1')||1,einheit:'Stk.',preis:num(r.preis||'')||0,unbekannt:!!r.unbekannt||!String(r.preis||'').trim(),mw:r.mw};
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

/* ===== 2.32: Zwei Geräte ändern denselben Datensatz =====
   Bisher galt: Die neuere Fassung ersetzt die ältere ganz. Schrieb das Büro eine Notiz, während unterwegs ein Foto dazukam,
   ging eines von beiden verloren. Jetzt weiss jeder Datensatz, was wann auf welchem Gerät geändert wurde (Feld «_v»):
     u  Zeitpunkt der Fassung, für die «_v» gilt (stimmt er nicht mit updatedAt überein, hat eine ältere App-Version geändert)
     d  bis wohin die Änderungen jedes Geräts enthalten sind   {Gerät: Zeit}
     f  letzte Änderung pro Stelle   {'notizen#n1': Zeit+Gerät, 'rechnung.bezahltAt': …}
   Kennt eine Fassung alles aus der anderen, gilt sie (wie bisher). Haben beide etwas Neues, werden sie Stelle für Stelle
   zusammengeführt: verschiedene Angaben, Notizen, Fotos und Dokumente bleiben alle. Nur wenn beide genau dieselbe Angabe geändert
   haben, gilt die spätere; die andere steht im Protokoll. Das Ergebnis hängt nicht von der Reihenfolge ab, alle Geräte kommen
   auf denselben Stand. Reine Rechenfunktionen, ohne Zugriff auf Speicher oder Bildschirm (tests/mischen.mjs prüft sie). */
var MI_OHNE={id:1,kind:1,updatedAt:1,dataChangedAt:1,createdAt:1,createdBy:1,createdByName:1,createdByKz:1,rxAt:1,rxUpd:1,rxFrom:1,deleted:1,_v:1};
/* nicht mischen: verschlüsselt oder unterschrieben als Ganzes, oder unveränderlich */
var MI_NICHT={konto:1,buchung:1,gjahr:1,bilkey:1,bilbeleg:1,protokoll:1,inhlog:1,inhlogkey:1,codes:1,aufnahme:1,appsperre:1,pdfdatei:1,grafikbild:1,fbxkarte:1,fbxgeraet:1,standard:1,_hold:1};
/* gehört immer zusammen */
var MI_GANZ={'~':1,freigabe:1,sig:1,cred:1,abr:1,termin:1,apub:1,'v.grafik':1};
var MI_MAX=120;
function miArt(c){return !!(c&&typeof c.kind==='string'&&!MI_NICHT[c.kind]&&!c.sealed)}
function miZeit(t){return Math.max(0,Math.floor(+t||0)).toString(36).padStart(8,'0')}
function miK(k){return /[%.#]/.test(k)?k.replace(/[%.#]/g,function(x){return '%'+x.charCodeAt(0).toString(16)}):k}
/* inhaltlich gleich (Reihenfolge der Felder egal, fehlend = undefined) */
function miGleich(a,b){
  if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object')return a!==a&&b!==b;
  if(Array.isArray(a)!==Array.isArray(b))return false;
  if(Array.isArray(a)){if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(!miGleich(a[i],b[i]))return false;return true}
  var k;for(k in a)if(a[k]!==undefined&&!miGleich(a[k],b[k]))return false;for(k in b)if(b[k]!==undefined&&a[k]===undefined)return false;return true}
/* Woran erkennt man einen Eintrag wieder? id · zid (Material, Kosten, Bestellung: vergibt miZeilen) · key (Rechnungszeile aus dem Auftrag) ·
   Beginn und Person einer Zeitmessung. So bleiben beide Einträge, wenn zwei Leute am selben Servicegang arbeiten. */
function miId(e){return typeof e.id==='string'&&e.id?e.id:typeof e.zid==='string'&&e.zid?e.zid:typeof e.key==='string'&&e.key?'k'+e.key:typeof e.start==='number'?'s'+e.start+(e.uid||''):''}
var MI_ZEILEN={einsatz:['rows','zusatz'],auftrag:['bestellung.rows','rechnung.positionen','kv.positionen'],uebersicht:['kv.positionen']};
/* Zeilen ohne Kennung bekommen eine. neu: Funktion für Zeilen, die gerade auf diesem Gerät dazukamen. Ohne neu (Laden, Abgleich) auf allen Geräten
   dieselbe: Hat keine Zeile der Liste eine, zählt die Stelle (so heissen auch die bisherigen Rechnungszeilen), sonst wird sie aus dem Inhalt gerechnet. */
function miZeilen(c,neu){var P=c&&!c.deleted&&MI_ZEILEN[c.kind],n=0;if(!P)return 0;
  P.forEach(function(p){var L=c,da={},F=[],alle;p.split('.').forEach(function(t){L=L&&L[t]});if(!Array.isArray(L)||!L.length)return;
    L.forEach(function(e,i){if(!e||typeof e!=='object'||e.id||e.key)return;if(typeof e.zid==='string'&&e.zid&&!da[e.zid])da[e.zid]=1;else F.push(i)});
    alle=!neu&&!Object.keys(da).length;F.forEach(function(i){var e=L[i],z;if(neu)z=neu();else if(alle)z=String(i);else{delete e.zid;z='h'+miKurz(miText(e))}while(da[z])z+='_';da[z]=1;e.zid=z;n++})});return n}
function miKurz(s){var a=5381,b=52711,i;for(i=0;i<s.length;i++){a=Math.imul(a,33)^s.charCodeAt(i);b=Math.imul(b,31)^s.charCodeAt(i)}return (a>>>0).toString(36)+(b>>>0).toString(36)}
/* u nichts · w Wert · o Objekt · l Liste mit id · g Verlauf (Einträge mit Zeit, ohne id) · 0 leere Liste · a andere Liste */
function miTyp(x,p){
  if(x===undefined)return 'u';if(x===null||typeof x!=='object')return 'w';
  if(!Array.isArray(x))return MI_GANZ[p]?'w':'o';
  if(!x.length)return '0';var ids={},id=true,at=true;
  for(var i=0;i<x.length;i++){var e=x[i];if(!e||typeof e!=='object'||Array.isArray(e))return 'a';
    var q=miId(e);if(!q||ids['$'+q])id=false;else ids['$'+q]=1;if(typeof e.at!=='number')at=false}
  return id?'l':at?'g':'a'}
function miListe(a,b){return (a==='l'||b==='l')&&(a==='l'||a==='0'||a==='u')&&(b==='l'||b==='0'||b==='u')}
function miIds(x){var m={ids:[],e:{}};(x||[]).forEach(function(e){var q=miId(e);m.ids.push(q);m.e['$'+q]=e});return m}
/* Was hat sich geändert? Liste der Stellen */
function miDiff(a,b,p,out,t){
  if(a===b)return;var x=miTyp(a,p),y=miTyp(b,p),k;
  if(x==='o'&&y==='o'&&t<7){
    for(k in b)miDiff(a[k],b[k],p?p+'.'+miK(k):miK(k),out,t+1);
    for(k in a)if(!(k in b))miDiff(a[k],undefined,p?p+'.'+miK(k):miK(k),out,t+1);return}
  if(p&&t<7&&miListe(x,y)){var A=miIds(a),B=miIds(b),sa,sb;
    B.ids.forEach(function(id){var q=p+'#'+miK(id);if(!A.e['$'+id])out.push(q);else miDiff(A.e['$'+id],B.e['$'+id],q,out,t+1)});
    A.ids.forEach(function(id){if(!B.e['$'+id])out.push(p+'#'+miK(id))});
    sa=A.ids.filter(function(id){return B.e['$'+id]});sb=B.ids.filter(function(id){return A.e['$'+id]});
    if(sa.join('\n')!==sb.join('\n'))out.push(p+'#');return}
  if(!miGleich(a,b))out.push(p)}
/* Unterschriebene Angaben (Einstellungen: MWST, Absender …; Benutzer: Rolle, Name …) bleiben mit ihrer Unterschrift beisammen */
function miSicht(c){var o={},g,k;for(k in c)if(!MI_OHNE[k]&&c[k]!==undefined)o[k]=c[k];
  if(c.kind==='settings'){var v={};g={};for(k in c.v||{})if(ADMIN_SET.indexOf(k)>=0)g[k]=c.v[k];else v[k]=c.v[k];o.v=v}
  else if(c.kind==='benutzer'){g={};['name','role','disabled','apub'].concat(c.role==='admin'?['cred']:[]).forEach(function(x){if(o[x]!==undefined)g[x]=o[x];delete o[x]})}
  if(g){['asig','acv'].forEach(function(x){if(o[x]!==undefined)g[x]=o[x];delete o[x]});o['~']=g}
  return o}
function miZurueck(c,o){var g=o['~'],k;for(k in o)if(k!=='~')c[k]=o[k];
  if(g){if(c.kind==='settings'){c.v=Object.assign({},c.v||{});for(k in g)if(k!=='asig'&&k!=='acv')c.v[k]=g[k]}else for(k in g)if(k!=='asig'&&k!=='acv')c[k]=g[k];
    if(g.asig!==undefined)c.asig=g.asig;if(g.acv!==undefined)c.acv=g.acv}
  return c}
/* bis wohin eine Fassung die Änderungen jedes Geräts enthält; «0» steht für Änderungen mit einer Version vor 2.32 */
function miVek(c){var v=c&&c._v,u=Math.floor(+(c&&c.updatedAt)||0),o;if(!v||!v.d)return {'0':u};if(v.u===c.updatedAt)return v.d;
  o=Object.assign({},v.d);o['0']=Math.max(o['0']||0,u);return o}
/* 0 gleicher Stand · 1 a enthält alles aus b · -1 b enthält alles aus a · 2 beide haben etwas Neues */
function miVgl(a,b){var m=false,w=false,k;for(k in a)if((+a[k]||0)>(+b[k]||0))m=true;for(k in b)if((+b[k]||0)>(+a[k]||0))w=true;return m&&w?2:m?1:w?-1:0}
function miVekMax(a,b){var o=Object.assign({},a),k;for(k in b)if((+b[k]||0)>(+o[k]||0))o[k]=b[k];return o}
/* Stellen, die die andere Seite noch nicht kennt */
function miNeu(f,v){var a=[],p;for(p in f||{}){var e=String(f[p]);if(!((+v[e.slice(8)]||0)>=parseInt(e.slice(0,8),36)))a.push([p,e])}return a}
function miUeber(q,p){return q===p||(p.length>q.length&&p.slice(0,q.length)===q&&(p[q.length]==='.'||p[q.length]==='#'))}
function miKnapp(f){var L=Object.keys(f);
  L.forEach(function(p){for(var i=0;i<p.length;i++)if((p[i]==='.'||p[i]==='#')&&i<p.length-1){var o=f[p.slice(0,i)];if(o&&o>=f[p]){delete f[p];return}}});
  L=Object.keys(f);if(L.length>MI_MAX)L.sort(function(a,b){return f[a]<f[b]?-1:f[a]>f[b]?1:a<b?-1:1}).slice(0,L.length-MI_MAX).forEach(function(p){delete f[p]});return f}
/* Eigene Änderung festhalten: alt = zuletzt gespeicherte Fassung (oder null), c = neue Fassung */
function miSpur(alt,c,dev){var u=c.updatedAt||0;
  if(!alt||alt.deleted&&!alt._v&&!c.deleted){var n={};n[dev]=u;return {u:u,d:n,f:{}}}
  var d=Object.assign({},miVek(alt)),f=Object.assign({},alt._v&&alt._v.f||{}),L=[],w=c._v;
  if(w&&w.d&&!c.deleted){d=miVekMax(d,w.d);for(var x in w.f||{})if(!f[x]||w.f[x]>f[x])f[x]=w.f[x]}   /* zwischen Eingabe und Speichern kam ein Abgleich */
  d[dev]=Math.max(u,+d[dev]||0);
  if(c.deleted)return {u:u,d:d};
  if(alt.deleted)return {u:u,d:d,f:{}};
  miDiff(miSicht(alt),miSicht(c),'',L,0);var e=miZeit(u)+dev;
  L.forEach(function(p){for(var q in f)if(q!==p&&miUeber(p,q))delete f[q];f[p]=e});
  return {u:u,d:d,f:miKnapp(f)}}
/* Zwei Fassungen zusammenführen, die beide etwas Neues haben. Ergebnis {c, konflikte} */
function miMisch(l,d){
  var L=miSicht(l),D=miSicht(d),vl=miVek(l),vd=miVek(d),fl=l._v&&l._v.f||{},fd=d._v&&d._v.f||{},NL=miNeu(fl,vd),ND=miNeu(fd,vl),
    altL=(+vl['0']||0)>(+vd['0']||0),altD=(+vd['0']||0)>(+vl['0']||0),KF=[];
  /* deterministisch, auch wenn beide dieselbe Zeit tragen */
  var dNeuer=(d.updatedAt||0)!==(l.updatedAt||0)?(d.updatedAt||0)>(l.updatedAt||0):miText(D)>miText(L);
  function teil(N,p){var an='',un='';N.forEach(function(x){if(miUeber(x[0],p)){if(x[1]>an)an=x[1]}else if(miUeber(p,x[0])){if(x[1]>un)un=x[1]}});return {an:an,n:an>un?an:un}}
  function node(a,b,p,t){
    if(miGleich(a,b))return a;
    var x=teil(NL,p),y=teil(ND,p),ta=miTyp(a,p),tb=miTyp(b,p),li=miListe(ta,tb),ob=ta==='o'&&tb==='o',tief=(li||ob)&&t<7;
    if(!x.n&&!y.n)return altD!==altL?(altD?b:a):(dNeuer?b:a);
    if(!y.n&&!(altD&&tief))return a;
    if(!x.n&&!(altL&&tief))return b;
    if(li&&t<7)return listen(a,b,p,t);
    if(ob&&t<7&&!(x.an&&y.an))return objekt(a,b,p,t);
    if(ta==='g'&&tb==='g')return miVereint(a,b);
    var sp=y.n!==x.n?y.n>x.n:dNeuer;
    if(a===undefined||b===undefined){var r=a===undefined?b:a;return r&&typeof r==='object'?r:(sp?b:a)}   /* gelöscht gegen geändert: behalten */
    KF.push({p:p,ja:sp?b:a,nein:sp?a:b,e:sp?x.n:y.n});return sp?b:a}
  function objekt(a,b,p,t){var o={},k;function tu(k){var r=node(a[k],b[k],p?p+'.'+miK(k):miK(k),t+1);if(r!==undefined)o[k]=r}
    for(k in a)tu(k);for(k in b)if(!(k in a))tu(k);return o}
  function listen(a,b,p,t){var A=miIds(a),B=miIds(b),o={},q=p+'#',oa='',ob='',S,R,i;
    A.ids.concat(B.ids).forEach(function(id){if(o['$'+id]!==undefined)return;var r=node(A.e['$'+id],B.e['$'+id],q+miK(id),t+1);o['$'+id]=r===undefined?null:r});
    NL.forEach(function(x){if(x[0]===q)oa=x[1]});ND.forEach(function(x){if(x[0]===q)ob=x[1]});
    var bv=oa||ob?ob>oa:dNeuer,F=bv?B:A,W=bv?A:B;
    S=F.ids.filter(function(id){return o['$'+id]});R={};S.forEach(function(id){R['$'+id]=1});
    W.ids.forEach(function(id,n){if(!o['$'+id]||R['$'+id])return;for(i=n-1;i>=0&&!R['$'+W.ids[i]];i--);S.splice(i<0?0:S.indexOf(W.ids[i])+1,0,id);R['$'+id]=1});
    return S.map(function(id){return o['$'+id]})}
  var r=objekt(L,D,'',0),c={id:l.id,kind:l.kind||d.kind,createdAt:Math.min(l.createdAt||Infinity,d.createdAt||Infinity)},f={},u=Math.floor(Math.max(l.updatedAt||0,d.updatedAt||0))+1;
  if(!isFinite(c.createdAt))delete c.createdAt;
  var er=(l.createdAt||0)<=(d.createdAt||0)?[l,d]:[d,l];['createdBy','createdByName','createdByKz'].forEach(function(k){var w=er[0].createdBy?er[0][k]:er[1][k];if(w!==undefined)c[k]=w});
  miZurueck(c,r);c.updatedAt=u;
  /* Teile von beiden: Dokumente und Unterschriften, die nur eine Seite kannten, gelten als veraltet (2 s über der Toleranz der Prüfung) */
  var wl=miGleich(r,L),wd=miGleich(r,D);c.dataChangedAt=(wl&&wd?Math.max(l.dataChangedAt||0,d.dataChangedAt||0):wl?l.dataChangedAt:wd?d.dataChangedAt:u+2000)||u;
  [fl,fd].forEach(function(q){for(var p in q)if(!f[p]||q[p]>f[p])f[p]=q[p]});
  c._v={u:u,d:miVekMax(vl,vd),f:miKnapp(f)};return {c:c,konflikte:KF}}
function miVereint(a,b){var s={},o=[];a.concat(b).forEach(function(x){var k=miText(x);if(!s[k]){s[k]=1;o.push(x)}});return o.sort(function(x,y){return (x.at||0)-(y.at||0)||(miText(x)<miText(y)?-1:1)})}
/* Text mit sortierten Feldern: für gleiche Entscheide auf allen Geräten */
function miText(x){if(x===null||typeof x!=='object')return JSON.stringify(x)||'';if(Array.isArray(x))return '['+x.map(miText).join(',')+']';
  return '{'+Object.keys(x).filter(function(k){return x[k]!==undefined}).sort().map(function(k){return JSON.stringify(k)+':'+miText(x[k])}).join(',')+'}'}
/* Entscheid für einen ankommenden Datensatz d gegen den eigenen l:
   {art:'nein'} behalten · {art:'ja',c} übernehmen · {art:'neu',c,konflikte} zusammengeführt (geht wieder hinaus) */
function miEntscheid(l,d){
  var lu=l&&l.updatedAt||0,du=d.updatedAt||0;
  if(!l)return {art:'ja',c:d};
  var kind=d.kind||l.kind;
  if(kind==='protokoll'&&!l.deleted&&!d.deleted&&Array.isArray(l.items)&&Array.isArray(d.items)){
    var s={},u=[];l.items.concat(d.items).forEach(function(x){if(!x)return;var k=x.at+'|'+x.by+'|'+x.t;if(!s[k]){s[k]=1;u.push(x)}});
    u=u.sort(function(p,q){return (p.at||0)-(q.at||0)||(miText(p)<miText(q)?-1:1)}).slice(-500);
    var wie=function(z){return z.items.length===u.length&&z.items.every(function(x,i){return x.at===u[i].at&&x.by===u[i].by&&x.t===u[i].t})};
    if(wie(l)&&lu>=du)return {art:'nein'};if(wie(d)&&du>=lu)return {art:'ja',c:d};
    if(wie(l)&&wie(d))return du>lu?{art:'ja',c:d}:{art:'nein'};
    return {art:'neu',c:Object.assign({},du>lu?d:l,{items:u,updatedAt:Math.max(lu,du)+1}),konflikte:[]}}
  if(!miArt(Object.assign({kind:kind},d.deleted?{}:d))||(l.sealed&&!l.deleted)||(d.deleted&&!d._v)||(l.deleted&&!l._v))return du>lu?{art:'ja',c:d}:{art:'nein'};   /* wie bisher: die neuere gilt */
  var vl=miVek(l),vd=miVek(d),g=miVgl(vl,vd);
  if(g===1)return {art:'nein'};
  if(g===-1)return {art:'ja',c:d};
  if(g===0){if(du===lu&&!!l.deleted===!!d.deleted&&(l.deleted||miGleich(miSicht(l),miSicht(d))))return !l.deleted&&(d.dataChangedAt||0)>(l.dataChangedAt||0)?{art:'ja',c:d}:{art:'nein'};
    var dv=du!==lu?du>lu:l.deleted!==d.deleted?!!d.deleted:miText(miSicht(d))>miText(miSicht(l));return dv?{art:'ja',c:d}:{art:'nein'}}
  if(l.deleted&&d.deleted)return du>lu||(du===lu&&miText(d)>miText(l))?{art:'ja',c:Object.assign({},d,{_v:{u:du,d:miVekMax(vl,vd)}})}:{art:'nein'};
  if(l.deleted||d.deleted){var t=l.deleted?l:d,b=l.deleted?d:l,neu=kind!=='benutzer'&&(miNeu(b._v&&b._v.f,miVek(t)).length>0||(+miVek(b)['0']||0)>(+miVek(t)['0']||0));
    /* auf einem Gerät gelöscht, auf dem anderen wirklich bearbeitet: Die Arbeit bleibt */
    if(neu){var c=Object.assign({},b,{updatedAt:Math.max(lu,du)+1});c._v={u:c.updatedAt,d:miVekMax(vl,vd),f:Object.assign({},b._v&&b._v.f||{})};return {art:'neu',c:c,konflikte:[],zurueck:true}}
    return t===d?{art:'ja',c:Object.assign({},d,{_v:{u:du,d:miVekMax(vl,vd)}})}:{art:'nein'}}
  var m=miMisch(l,d);return {art:'neu',c:m.c,konflikte:m.konflikte}}

/* ---------- Speicher (IndexedDB), nur verschlüsselte Datensätze ----------
   Ab 2.32 gebaut, damit nichts verloren geht:
   - Bricht die Verbindung zur Datenbank ab (kommt auf Handys vor), verbindet sich die App neu und wiederholt den Schritt.
   - Lässt sich etwas nicht speichern (Speicher voll, Datenbank gestört), bleibt es vorgemerkt, die App versucht es weiter und sagt es
     deutlich. Muss die App vorher schliessen, legt sie das Offene verschlüsselt in den Notspeicher und holt es beim nächsten Anmelden zurück.
   - Kann die App ihre Daten beim Start nicht lesen, tut sie nicht so, als wäre das Gerät leer, sondern zeigt eine Seite mit dem Grund.
   - Fotos und Dateien liegen einzeln und verschlüsselt in einer eigenen Datenbank. Im Datensatz steht nur ein Verweis. So bleibt die App
     auch mit Tausenden Fotos schnell, und eine kleine Änderung schreibt nicht jedes Mal alle Fotos neu.
   localStorage dient nur noch dort als Speicher, wo der Browser gar keine Datenbank anbietet. */
function warteMs(n){return new Promise(function(r){setTimeout(r,n)})}
function dbVerloren(e){var n=String(e&&e.name||''),m=String(e&&e.message||'');return /InvalidStateError|UnknownError|TransactionInactiveError|AbortError|NotFoundError/.test(n)&&!/quota/i.test(m)||/closing|connection|lost|internal error/i.test(m)}
/* Datenbank mit eigener Wiederverbindung */
function dbNeu(name,version,einrichten){return {idb:null,fehler:null,war:false,
  einmal:function(){var self=this;return new Promise(function(res){var fertig=false,t,leer=false;function f(ok){if(!fertig){fertig=true;clearTimeout(t);res(ok)}}
    try{var rq=indexedDB.open(name,version);rq.onupgradeneeded=function(){leer=!rq.result.objectStoreNames.length;einrichten(rq.result)};
      rq.onsuccess=function(){var d=rq.result;if(self.idb&&self.idb!==d){d.close();f(true);return}self.idb=d;self.fehler=null;
        /* in diesem Lauf schon offen gewesen und jetzt leer: Das System hat aufgeräumt (dbLeer, zweite Kopie) */
        if(leer&&self.war)setTimeout(dbLeer,0);self.war=true;
        d.onclose=function(){if(self.idb!==d)return;self.idb=null;setTimeout(function(){self.lauf(function(){}).catch(function(e){console.warn(e)})},300)};d.onversionchange=function(){try{d.close()}catch(e){}if(self.idb===d)self.idb=null};f(true)};
      rq.onerror=function(ev){try{ev.preventDefault()}catch(e){}self.fehler=rq.error;f(false)};   /* onblocked: weiter warten */
      t=setTimeout(function(){self.fehler=self.fehler||new Error('Datenbank antwortet nicht');f(false)},9000)
    }catch(e){self.fehler=e;f(false)}})},
  lauf:async function(fn){for(var i=0;;i++){if(!this.idb)await this.einmal();
    if(!this.idb){if(i>=3)throw this.fehler||new Error('Datenbank nicht erreichbar');await warteMs(200*(i+1));continue}
    try{return await fn(this.idb)}catch(e){if(i>=3||!dbVerloren(e))throw e;try{if(this.idb)this.idb.close()}catch(x){}this.idb=null;await warteMs(120*(i+1))}}}}}
function dbAnfrage(rq){return new Promise(function(res,rej){rq.onsuccess=function(){res(rq.result)};rq.onerror=function(){rej(rq.error)}})}
function dbSchreiben(idb,stores,fn,streng){return new Promise(function(res,rej){var tx;
  try{tx=streng?idb.transaction(stores,'readwrite',{durability:'strict'}):idb.transaction(stores,'readwrite')}catch(e){if(e&&e.name==='TypeError')tx=idb.transaction(stores,'readwrite');else{rej(e);return}}
  tx.oncomplete=function(){res()};tx.onerror=function(){rej(tx.error)};tx.onabort=function(){rej(tx.error||new Error('Abgebrochen'))};
  try{fn(tx)}catch(e){try{tx.abort()}catch(x){}rej(e)}})}
var DB=Object.assign(dbNeu('servicemappe-faelle',2,function(d){
    if(!d.objectStoreNames.contains('cases'))d.createObjectStore('cases',{keyPath:'id'});
    if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'k'})}),{ohne:false,ram:new Map(),   /* ram: Konten und Schlüssel, wie sie in der Datenbank stehen */
  bereit:false,   /* erst nach dem Öffnen (und Zurückholen) zeigt die App die Anmeldung */
  open:async function(){try{return await this.oeffnen()}finally{this.bereit=true}},
  oeffnen:async function(){
    if(typeof indexedDB==='undefined'||!indexedDB){this.ohne=true;return false}
    for(var i=0;i<4;i++){if(await this.einmal()){await this.lsHolen();lsSet('servicemappe.idb','1');var self=this;(await this.alles('meta')).forEach(function(r){self.ram.set(r.k,r)});await KOP.start();return true}await warteMs(300*(i+1))}
    /* noch nie eine Datenbank benutzt (z. B. privates Fenster): wie früher in localStorage */
    if(lsGet('servicemappe.idb')!=='1'&&(lsGet('servicemappe.store')||!lsGet('servicemappe.hb'))){this.ohne=true;return false}
    dbSeite('oeffnen',this.fehler);return false},
  /* Daten aus der Zeit ohne Datenbank übernehmen */
  lsHolen:async function(){try{var o=JSON.parse(lsGet('servicemappe.store')||'null');if(!o||!o.cases||!o.meta)return;
      if(!Object.keys(o.meta).length&&!Object.keys(o.cases).length){localStorage.removeItem('servicemappe.store');return}
      if(await this.get('meta','auth2'))return;
      await this.write(Object.keys(o.cases).map(function(k){return {store:'cases',put:o.cases[k]}}).concat(Object.keys(o.meta).map(function(k){return {store:'meta',put:o.meta[k]}})));localStorage.removeItem('servicemappe.store')}catch(e){console.warn(e)}},
  ls:function(){try{var o=JSON.parse(lsGet('servicemappe.store')||'null');return o&&o.cases&&o.meta?o:{meta:{},cases:{}}}catch(e){return {meta:{},cases:{}}}},
  all:async function(store){var a=await this.alles(store);return store==='meta'?a.filter(function(r){return r.k!=='kop'}):a},   /* 'kop': Nummer der zweiten Kopie */
  /* alles lesen: vollständig oder mit Fehler, nie nur ein Teil */
  alles:async function(store){
    if(this.ohne){var o=this.ls()[store];return Object.keys(o).map(function(k){return o[k]})}
    try{return await this.lauf(async function(idb){var out=[],von=null;
      for(;;){var st=idb.transaction(store,'readonly').objectStore(store),a=await dbAnfrage(st.getAll(von===null?null:IDBKeyRange.lowerBound(von,true),500));
        for(var i=0;i<a.length;i++)out.push(a[i]);if(a.length<500)return out;von=a[a.length-1][st.keyPath]}})}
    catch(e){dbSeite('lesen',e);throw e}},
  /* stapelweise durchgehen (hält den Speicher klein, auch wenn einzelne Zeilen gross sind) */
  jeder:async function(store,fn){if(this.ohne){await fn(await this.all(store));return}
    var von=null,n=40,a;for(;;){try{a=await this.lauf(function(idb){return dbAnfrage(idb.transaction(store,'readonly').objectStore(store).getAll(von===null?null:IDBKeyRange.lowerBound(von,true),n))})}catch(e){dbSeite('lesen',e);throw e}
      if(a.length)await fn(a);if(a.length<n)return;von=a[a.length-1][store==='meta'?'k':'id'];var g=0;a.forEach(function(r){g+=String(r.ct||'').length});n=g/a.length<30000?400:20}},
  get:async function(store,key){
    if(this.ohne)return this.ls()[store][key]||null;
    try{return (await this.lauf(function(idb){return dbAnfrage(idb.transaction(store,'readonly').objectStore(store).get(key))}))||null}catch(e){if(store==='meta')dbSeite('lesen',e);throw e}},
  /* ops: {store, put} | {store, del} | {store, clear}; alles in einer Transaktion: entweder ganz oder gar nicht */
  write:async function(ops){
    if(this.ohne){var o=this.ls();
      ops.forEach(function(op){var k=op.store==='meta'?'k':'id';if(op.clear)o[op.store]={};else if(op.del!=null)delete o[op.store][op.del];else o[op.store][op.put[k]]=op.put});
      localStorage.setItem('servicemappe.store',JSON.stringify(o));return}
    /* Gerät geleert (Zurücksetzen, neues Team): auch die Fotos und Dateien. Beim Wiederherstellen kommt im selben Schritt Neues dazu, dann bleiben sie. */
    var weg=ops.some(function(o){return o.clear&&o.store==='meta'})&&ops.every(function(o){return o.clear||(o.put&&o.put.k==='gen')}),n=0,A=ops;   /* 'gen': Vermerk, den die App nach jedem Leeren setzt */
    if(weg)await KOP.wegwerfen();
    if(KOP.stand!=='aus'){n=++KOP.n;A=ops.concat([{store:'meta',put:{k:'kop',n:n}}])}
    var r=await this.roh(A);if(weg)await datLeeren();if(n)KOP.dazu(ops,n);
    return r},
  roh:async function(ops){var self=this,r=await this.lauf(function(idb){return dbSchreiben(idb,['cases','meta'],function(tx){
      ops.forEach(function(op){var st=tx.objectStore(op.store);if(op.clear)st.clear();else if(op.del!=null)st.delete(op.del);else st.put(op.put)})},ops.length<200)});
    ops.forEach(function(o){if(o.store!=='meta')return;if(o.clear)self.ram.clear();else if(o.del!=null)self.ram.delete(o.del);else self.ram.set(o.put.k,o.put)});return r}
});
/* Seite statt einer scheinbar leeren App */
function dbSeite(was,e){console.error('Speicher',was,e);if(document.getElementById('dbSeite')||!document.body)return;
  var d=document.createElement('div');d.id='dbSeite';d.setAttribute('role','alertdialog');
  d.style.cssText='position:fixed;inset:0;z-index:2147483000;background:var(--bg,#fff);color:var(--ink,#111);display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto';
  d.innerHTML='<div style="max-width:520px"><h1 style="font-size:24px;margin:0 0 12px">Daten gerade nicht erreichbar</h1><p>Die App kann ihre Daten auf diesem Gerät im Moment nicht lesen. Sie sind nicht gelöscht.</p>'+
    '<p>Bitte die App ganz schliessen, auch in anderen Fenstern, und neu öffnen. Hilft das nicht: Gerät neu starten und prüfen, ob genug Speicherplatz frei ist.</p><p><b>Nichts neu einrichten und die App nicht löschen.</b></p>'+
    '<p class="notr" style="opacity:.7;font-size:13px">'+esc(String(e&&(e.name||e.message)||'')).slice(0,120)+'</p><button type="button" class="btn primary" id="dbNoch">Erneut versuchen</button></div>';
  document.body.appendChild(d);var b=document.getElementById('dbNoch');if(b)b.onclick=function(){location.reload()}}

