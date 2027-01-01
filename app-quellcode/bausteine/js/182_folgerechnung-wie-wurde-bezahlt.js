/* ⟪Baustein folge245⟫ */
/* ===== 2.45: Folgerechnung, «Wie wurde bezahlt?» =====
   1. Folgerechnung (David, 1.1. 00:59): ein eigener Punkt für Admin und Büro. Positionen des Auftrags anhaken, eigene dazuschreiben, Einleitung und Bemerkung frei;
      eigene Nummer (R-00001-2), eigenes Datum, eigener Versand. Gespeichert wie die bisherige «Zweite Rechnung» (Auftrag mit direkt:1 und teilVon), dazu re.einleitung.
      Steht eine Position schon auf einer verschickten Rechnung, kommt sie als Kopie dazu; steht sie auf einem Entwurf, wechselt sie die Rechnung.
   2. «Als bezahlt markieren» fragt, wie bezahlt wurde (re.bezahltMit = bank, karte, twint, bar). Die Buchhaltung bucht danach auf Bank, Kasse oder Karte. */
var FRD=null;
function frListe(a){return a?recs('auftrag').filter(function(b){return b.teilVon===a.id&&!b.deleted&&b.rechnung}).sort(function(x,y){return String(x.nr||'').localeCompare(String(y.nr||''),undefined,{numeric:true})}):[]}
function frFest(a){var re=a&&a.rechnung;return !!re&&(reVersandt(re)>0||reBezahlt(re))}
function frGeht(a){return !!(a&&a.kind==='auftrag'&&a.rechnung&&Array.isArray(a.rechnung.positionen)&&a.rechnung.positionen.length&&a.art!=='verkauf'&&!a.direkt&&!a.inGesamt&&!keineRechnung(a)&&!isEU(a))}
function frPos(a){var re=a.rechnung,L=[],H={},w={};try{w=reAnderswo(a)}catch(e){}
  (re&&re.positionen||[]).forEach(function(p,i){if(!String(p.text||'').trim())return;var k=p.key||'i'+i;H[k]=1;L.push({k:k,p:p,da:1,wo:reNrMitKennung(re)||re.nr||''})});
  try{mitMuster(a,function(){quellZeilen(a).forEach(function(z){if(H[z.key])return;var b=w[z.key]&&rec(w[z.key]);L.push({k:z.key,p:clone(z),wo:b&&b.rechnung?reNrMitKennung(b.rechnung)||'':''})})})}catch(e){console.warn(e)}
  return L}
function frVorschlag(a){var re=a.rechnung;return dokWort('Folgerechnung zu Rechnung '+(reNrMitKennung(re)||re.nr||'')+' vom '+fmtDate(re.datum||todayISO())+'.',dokLg(a))}   /* steht auf der Rechnung, also in der Sprache des Kunden */
function frDialog(a){var an={};frPos(a).forEach(function(x){if(!x.wo)an[x.k]=1});FRD={a:a.id,an:an,ein:frVorschlag(a),bem:''};frZeig()}
function frStand(){if(!FRD)return;['ein','bem'].forEach(function(k){var t=document.getElementById('fr_'+k);if(t)FRD[k]=t.value})}
function frZeig(){var a=rec(FRD.a),L=frPos(a),fest=frFest(a),n=L.filter(function(x){return FRD.an[x.k]}).length;
  openDialog('<h2>Folgerechnung</h2><p class="hint" style="margin:0 0 4px">'+uiSatz('Eigene Rechnung mit eigener Nummer zum Auftrag @.',esc(a.nr||'–'))+' '+(fest?'Die bisherige Rechnung bleibt, wie sie ist.':'')+'</p>'+
    '<h3 class="sub3">Positionen aus dem Auftrag <span class="cnt" id="frAnz">'+n+' / '+L.length+'</span></h3>'+(L.length?'<div class="zl vkal frl">'+L.map(function(x){var z=x.wo?(x.da&&!fest?uiSatz('Steht auf @, wechselt dann hierher',esc(x.wo)):uiSatz('Schon verrechnet auf @',esc(x.wo))):'';
      return '<button type="button" class="zlz" data-act="fr-an" data-k="'+esc(x.k)+'" aria-pressed="'+!!FRD.an[x.k]+'"><span class="box">'+I.check+'</span><span class="zl-t"><span>'+esc(posZeig(x.p))+'</span><small class="notr">'+rkMenge(x.p)+'</small>'+(z?'<small class="frw">'+z+'</small>':'')+'</span><b class="rkb notr">'+rowAmtHTML(x.p)+'</b></button>'}).join('')+'</div>':'<p class="hint" style="margin:0">Im Auftrag gibt es noch keine Positionen.</p>')+
    '<p class="hint" style="margin:8px 0 0">Eigene Positionen trägst du gleich danach auf der Rechnung ein.</p>'+
    '<label class="fld" style="margin-top:14px"><span class="lab">Einleitung</span><textarea id="fr_ein" rows="2">'+esc(FRD.ein)+'</textarea><span class="fhint">Steht über den Positionen.</span></label>'+
    '<label class="fld" style="margin-top:12px"><span class="lab">Bemerkung</span><textarea id="fr_bem" rows="2">'+esc(FRD.bem)+'</textarea><span class="fhint">Steht unter den Positionen.</span></label>'+
    '<div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button><button type="button" class="btn primary" data-act="fr-ok">Erstellen</button></div>',{center:true})}
function frErstellen(){frStand();var a=rec(FRD.a);if(!a||!buDarf()||!frGeht(a))return;var re=a.rechnung,fest=frFest(a),L=frPos(a).filter(function(x){return FRD.an[x.k]}),f=reFolgeNr(a),ti='',id=folgeFest('r'+f.n,a.id),weg=[];
  try{ti=String(reGeraet(a)||'').trim()}catch(e){}if(rec(id))id=newId();
  var b=newRec('auftrag',{id:id,nr:f.nr,nrAt:Date.now(),kundeId:a.kundeId,art:'bestellung',status:'offen',docs:[],direkt:1,teilVon:a.id,titel:ti});try{closeAuftrag(b)}catch(e){console.warn(e)}
  if(b.status!=='abgeschlossen'){b.status='abgeschlossen';b.closedAt=Date.now()}
  var rn=ensureRechnung(b);rn.datum=todayISO();rn.direkt=1;rn.folge=1;rn.einleitung=String(FRD.ein||'').trim();rn.bemerkung=String(FRD.bem||'').trim();rn.positionen=[];re.anderswo=re.anderswo||{};
  L.forEach(function(x){var z=x.p,k=x.da?(fest?'':z.key||''):(x.wo?'':z.key),n={key:null,text:z.text,det:z.det||'',menge:z.menge,einheit:z.einheit,preis:z.preis,unbekannt:!!z.unbekannt,mw:z.mw,src:'manuell',grp:'',rab:z.rab||0};
    if(k){n.ukey=k;re.anderswo[k]=b.id}if(x.da&&!fest)weg.push(z);rn.positionen.push(n)});
  if(weg.length){re.positionen=re.positionen.filter(function(p){return weg.indexOf(p)<0});rechnungChanged(a)}
  touch(b,{now:true});logEvent(a,'Folgerechnung erstellt: '+rn.nr);touch(a,{now:true,meta:true});try{audit('Folgerechnung erstellt: '+rn.nr)}catch(e){}
  FRD=null;closeDialog();go('auftrag',{id:b.id,asec:'rech'});toast(uiSatzText('Rechnung @ angelegt.',reNrMitKennung(rn)||''))}
/* Auf der Folgerechnung: Einleitung und Bemerkung gleich sichtbar */
function frTexteHTML(b){var re=b.rechnung,dis=reBezahlt(re)?' disabled':'';return '<div class="card" id="frTexte" data-falt="0"><h2>Texte</h2><label class="fld"><span class="lab">Einleitung</span><textarea data-rk="einleitung" rows="2"'+dis+'>'+esc(re.einleitung||'')+'</textarea><span class="fhint">Steht über den Positionen.</span></label><label class="fld" style="margin-top:12px"><span class="lab">Bemerkung</span><textarea data-rk="bemerkung" data-fr="1" rows="2"'+dis+'>'+esc(re.bemerkung||'')+'</textarea><span class="fhint">Steht unter den Positionen.</span></label></div>'}
/* Seite Rechnung des Auftrags: eigener Kasten «Folgerechnung»; was neu ist, führt dorthin oder auf die bestehende Rechnung */
rzWeitereHTML=function(a){if(!frGeht(a))return '';var L=frListe(a),bu=buDarf();if(!L.length&&!bu)return '';
  return '<div class="card" id="frKarte" data-falt="0"><h2>Folgerechnung'+(L.length?' <span class="cnt">'+L.length+'</span>':'')+'</h2>'+zl(L.map(function(b){var rb=b.rechnung,t=0;try{t=mitMuster(b,function(){return totals(rb).total})}catch(e){}
    return {act:'open-a',d:{id:b.id},ic:I.invoice,t:'<span class="notr">'+esc((reNrMitKennung(rb)||'')+' · '+(settings().waehrung||bbCur())+' '+chf(t))+'</span>',s:esc(reStatusText(rb))}}).concat(bu?[{act:'fr-neu',ic:I.plus,t:'Folgerechnung erstellen',s:'Positionen wählen, eigene Texte, eigene Nummer'}]:[]))+'</div>'};
rzHinweisHTML=function(a){var L=reNeues(a);if(!L.length)return '';var bez=reBezahlt(a.rechnung);
  return '<div class="card rkoffen rzneu" data-falt="0"><h2>Noch nicht verrechnet <span class="cnt notr">'+esc((settings().waehrung||bbCur())+' '+chf(reNeuTotal(a,L)))+'</span></h2><ul class="warnlist" style="margin:0 0 12px">'+L.slice(0,8).map(function(z){return '<li>'+esc(posZeig(z))+'</li>'}).join('')+(L.length>8?'<li class="notr">…</li>':'')+'</ul>'+
    zl([buDarf()?{act:'fr-neu',ic:I.invoice,t:'Folgerechnung erstellen',s:'Die bisherige Rechnung bleibt, wie sie ist.'}:{act:'iw-neu',d:{t:'f'},ic:I.share,t:'Ans Büro weiterleiten',s:'Folgerechnungen macht das Büro.'},bez?null:{act:'rz-dazu',ic:I.plus,t:'Auf diese Rechnung nehmen',s:'Sie ändert sich und muss nochmals zum Kunden.'}])+'</div>'};
rzKindHTML=function(b){var a=b&&b.teilVon?rec(b.teilVon):null;if(!a||a.deleted)return '';var k=kundeOf(a);return zl([{act:'open-a',d:{id:a.id},ic:I.clip||I.doc,t:uiSatz('Gehört zum Auftrag @',esc(a.nr||(k?kName(k):''))),s:'Auftrag öffnen'}],'rzkind')};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="fr-"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act;if(!/^fr-(neu|an|ok|wahl)$/.test(act))return;ev.preventDefault();ev.stopPropagation();
  if(act==='fr-neu'||act==='fr-wahl'){var a=act==='fr-wahl'?rec(b.dataset.id):S.view==='auftrag'?A():null;if(a&&!frGeht(a)&&a.teilVon)a=rec(a.teilVon);if(a&&buDarf()&&frGeht(a))frDialog(a);return}
  if(!FRD)return;if(act==='fr-an'){if(FRD.an[b.dataset.k])delete FRD.an[b.dataset.k];else FRD.an[b.dataset.k]=1;b.setAttribute('aria-pressed',String(!!FRD.an[b.dataset.k]));var z=document.getElementById('frAnz');if(z)z.textContent=Object.keys(FRD.an).length+' / '+document.querySelectorAll('.frl .zlz').length}
  else if(act==='fr-ok')frErstellen()},true);
/* Aus dem Plus-Menü: zuerst den Auftrag wählen */
function frAuftraege(q){q=String(q||'').trim().toLowerCase();return auftraege().filter(frGeht).filter(function(a){if(!q)return true;var k=kundeOf(a);return [a.nr,a.rechnung.nr,k&&kName(k),k&&k.firma,k&&k.ort].join(' ').toLowerCase().indexOf(q)>=0}).sort(function(x,y){return String(y.rechnung.datum||'').localeCompare(String(x.rechnung.datum||''))||(y.updatedAt||0)-(x.updatedAt||0)})}
function frWahlHTML(q){var L=frAuftraege(q);return L.length?zl(L.slice(0,8).map(function(a){var k=kundeOf(a);return {act:'fr-wahl',d:{id:a.id},t:'<span class="notr">'+esc(reNrMitKennung(a.rechnung)||a.nr||'–')+(k?' · '+esc(kName(k)):'')+'</span>',s:'<span>'+esc(reStatusText(a.rechnung))+'</span>'}}))+(L.length>8?'<p class="hint" style="margin:8px 0 0">Mehr Treffer: Suche genauer eingeben.</p>':''):'<p class="hint" style="margin:0">'+(q?'Keine Rechnung gefunden.':'Es gibt noch keine Rechnung, auf die etwas folgen kann.')+'</p>'}
function frWahlDialog(){openDialog('<h2>Folgerechnung</h2><p class="hint" style="margin:0 0 10px">Zu welcher Rechnung?</p><label class="search"><span class="sr">Suchen</span>'+I.search+'<input id="frSuche" type="search" placeholder="Nummer oder Kunde" autocomplete="off"></label><div id="frTreffer" style="margin-top:10px">'+frWahlHTML('')+'</div><div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button></div>',{center:true})}
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.id==='frSuche'){var d=document.getElementById('frTreffer');if(d)d.innerHTML=frWahlHTML(t.value)}});
/* Direkt geschriebene Rechnung: Die neue Zeile geht offen auf */
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="rp-add"]');if(!b||!Auth.unlocked||S.view!=='auftrag')return;var a=A();if(istDirekt(a)&&a.rechnung&&a.rechnung.positionen)RPZ.auf='i'+a.rechnung.positionen.length},true);

/* ---------- Wie wurde bezahlt? (David, 1.1. 01:01) ----------
   Rechnung: re.bezahltMit = bank, karte, twint, bar; die Buchhaltung bucht danach auf Bank, Karte oder Kasse. Verkauf im Laden: dazu TWINT. TWINT gibt es nur in der Schweiz und in Liechtenstein. */
(function(){var s=function(p){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'};
  I.bank=s('<path d="M4 10l8-5.5 8 5.5"/><path d="M4 10h16M6.5 10v7M10.2 10v7M13.8 10v7M17.5 10v7M4 20h16M5 17h14"/>');I.cash=s('<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.2 9.7v.01M17.8 14.3v.01"/>');
  I.card=s('<rect x="3" y="5.5" width="18" height="13" rx="2.4"/><path d="M3 9.8h18M6.5 15h3.5"/>')})();
var BZ_ART=[['bank','Bank','Überweisung, QR-Rechnung'],['karte','Karte',''],['twint','TWINT',''],['bar','Bar','Kommt in die Kasse']],BZ_IC={bank:'bank',karte:'card',twint:'phone',bar:'cash'},BZD=null;
function bzArt(k){return BZ_ART.filter(function(x){return x[0]===k})[0]||null}
function bzWort(k){var x=bzArt(k);return x?uiWort(x[1]):''}
function bzDialog(a){BZD={a:a.id};var t=0;try{t=totals(a.rechnung).total}catch(e){}
  openDialog('<h2>Wie wurde bezahlt?</h2><p class="hint" style="margin:0 0 10px"><span class="notr">'+esc((reNrMitKennung(a.rechnung)||'')+' · '+(settings().waehrung||bbCur())+' '+chf(t))+'</span></p>'+
    '<label class="fld" style="margin:0 0 12px"><span class="lab">Bezahlt am</span><input type="date" id="bzDatum" value="'+esc(todayISO())+'" max="'+esc(todayISO())+'"></label>'+
    zl(BZ_ART.filter(function(x){return x[0]!=='twint'||landCH()}).map(function(x){return {act:'bz-ok',d:{v:x[0]},ic:I[BZ_IC[x[0]]],t:x[1],s:x[2]}}))+'<div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button></div>',{center:true})}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="r-paid"],[data-act="bz-ok"]');if(!b||b.disabled||!Auth.unlocked)return;
  if(b.dataset.act==='r-paid'){var a=S.view==='auftrag'?A():null;if(!a||!a.rechnung||!pFinanzen())return;ev.preventDefault();ev.stopPropagation();bzDialog(a);return}
  ev.preventDefault();ev.stopPropagation();var x=BZD&&rec(BZD.a),re=x&&x.rechnung,d=(document.getElementById('bzDatum')||{}).value||todayISO();if(!re||reBezahlt(re))return;if(d>todayISO())d=todayISO();
  re.bezahltAt=d===todayISO()?Date.now():new Date(d+'T12:00:00').getTime();re.bezahltAm=d;re.bezahltMit=b.dataset.v;logEvent(x,'Rechnung bezahlt: '+(bzArt(re.bezahltMit)||['',''])[1]);touch(x,{now:true,meta:true});BZD=null;closeDialog();stay();toast('Als bezahlt markiert')},true);
var reStatusTextV245=reStatusText;reStatusText=function(re){var t=reStatusTextV245.apply(this,arguments),m=reBezahlt(re)&&bzWort(re.bezahltMit);return m?t+' · '+m:t};
/* Verkauf im Laden */
function vkZaListe(){return VK_ZA.filter(function(x){return x[0]!=='twint'||landCH()})}
function vkZaWort(z){z=typeof z==='string'?{art:z}:z||{};return z.art==='bar'?'Bargeld':z.art==='twint'?'TWINT':'Karte'}
(function(){var st=document.createElement('style');st.textContent='.frl .zlz{align-items:center}.frw{color:var(--warn)}.rzkind{margin:0 0 14px}.rkkd{margin:0 0 4px}.rzneu .warnlist{padding-inline-start:20px}';document.head.appendChild(st)})();
