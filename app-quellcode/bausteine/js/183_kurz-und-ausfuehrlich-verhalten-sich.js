/* ⟪Baustein logik245⟫ */
/* ===== 2.45: Kurz und Ausführlich verhalten sich gleich (Logik-Fehler vom 1.1. 00:47) =====
   1. Stundenansatz der Firma gilt auch im ausführlichen Formular von selbst.
   2. «Wer bezahlt?» steht beim Abschliessen schon auf Rechnung und lässt sich dort ändern; nichts blockiert den Abschluss.
   3. Techniker: leeres Feld = die zugewiesene, sonst die angemeldete Person.
   4. Nach dem Abschliessen bietet auch das ausführliche Formular «Rechnung schreiben» und «Rapport senden» an.
   5. Schritt «Kunde und Termin»: Kunde als Zeile mit «Bearbeiten» statt offener Felder.
   6. Die Kostenfrage steht vor der Unterschrift; bei «Nein» steht der Satz auf dem Rapport, bevor der Kunde unterschreibt.
   7. Von Hand getippte Artikel, die es im Katalog gibt, bekommen Nummer und Preis von dort.
   8. Nachgetragene Ersatzteile gehen vom Lager ab, entfernte kommen zurück; «Aufwand» zeigt Nachgetragenes. */
function sgAnsatzSetzen(e){if(!e||e.kind!=='einsatz')return false;var z=e.zeit=e.zeit||{},L=krAnsaetze(),an;if(+z.ansatz||!L.length||!(isAdmin()||L.length===1))return false;an=krAnsatz(e);if(!an)return false;z.ansatz=an;z.ansatzKey=ansatzKeyFor(an);return true}
function sgWerSetzen(e){var sc=e&&SCHEMA[e.type],k=sc&&sc.staffKey,f,u,n;if(!k)return false;f=e.f=e.f||{};n=String(f[k]||'').trim();if(n&&n!=='–')return false;u=e.zugewiesen&&rec(e.zugewiesen);n=String(u&&u.name||e.zugewiesenName||userName()||'').trim();if(!n||/^admin(istrator)?$/i.test(n))return false;f[k]=n;return true}
/* Wirkliche Lücken der Abrechnung: Ohne Wahl gilt «Rechnung», das ist keine Lücke */
function abrLuecken(a){return !a||!abrRoh(a).gewaehlt||abrOf(a).art==='rechnung'?[]:abrPflicht(a)}
var abschlussOkL245=abschlussOk;abschlussOk=async function(){var e=E(),a=e&&auftragOf(e),still=KR.still,vor=e&&e.status,r;
  if(e&&a&&kannAbschliessen(e)){sgWerSetzen(e);sgAnsatzSetzen(e);if(!abrLuecken(a).length)krAbrechnung(a)}
  r=await abschlussOkL245.apply(this,arguments);var e2=e&&rec(e.id);if(!still&&e2&&vor!=='erledigt'&&e2.status==='erledigt'&&!document.getElementById('abrDlg'))krDanach(auftragOf(e2),e2);return r};
var sigOpenL245=Sig.open;Sig.open=function(){var e=E();if(e&&e.status!=='erledigt'){var n=sgWerSetzen(e);if(n)touch(e,{meta:true,keepStatus:true})}return sigOpenL245.apply(this,arguments)};
var abschlussDialogL245=abschlussDialog;abschlussDialog=function(){var e=E(),a=e&&auftragOf(e);if(a&&!abrLuecken(a).length)krAbrechnung(a);var r=abschlussDialogL245.apply(this,arguments),k=document.getElementById('abKo');
  if(k&&a&&istService(a)&&!document.getElementById('abPf'))k.insertAdjacentHTML('beforebegin',zl([{act:'abr-pflicht',ic:I.invoice,t:'Wer bezahlt?',w:ABR_ART[abrOf(a).art]||'Rechnung'}],'matz'));return r};
/* Kunde als Zeile; «Bearbeiten» öffnet die Felder an Ort und Stelle */
var KSE={auf:null},kundeSecHTMLV245=kundeSecHTML;kundeSecHTML=function(e,sec){var a=auftragOf(e),k=kundeOf(a);if(!k||!String(k.nachname||k.firma||'').trim())return kundeSecHTMLV245.apply(this,arguments);
  if(KSE.auf===k.id)return introTitle(sec)+terminFeldHTML(e)+kundeFormHTML(k,'kd')+'<div class="actions" style="margin:14px 0 0"><button type="button" class="btn primary" data-act="ks-zu">'+I.check+'Fertig</button></div>';
  var v=kView(k),ad=kAddr(v),tel=kTelText(v),ml=String((mailsVon(v)[0]||{}).a||''),F=[ad?'':'Adresse fehlt',tel?'':'Telefonnummer fehlt',ml?'':'E-Mail-Adresse fehlt'].filter(Boolean);
  return introTitle(sec)+terminFeldHTML(e)+zl([{act:'ks-edit',d:{id:k.id},ic:I.users,t:'<span class="notr">'+esc(kName(v))+'</span>',s:[ad,tel,ml].filter(Boolean).map(function(x){return '<span class="notr" style="display:block">'+esc(x)+'</span>'}).join('')+F.map(function(x){return '<span class="ksf">'+x+'</span>'}).join(''),w:'Bearbeiten'},{act:'a-kunde-wechseln',ic:I.search,t:'Anderen Kunden wählen'}],'kskd')};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ks-edit"],[data-act="ks-zu"]');if(!b||!Auth.unlocked||S.view!=='einsatz')return;ev.preventDefault();ev.stopPropagation();KSE.auf=b.dataset.act==='ks-edit'?b.dataset.id:null;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();renderSection(true)},true);
/* Kostenfrage vor der Unterschrift (nur ausführlich; das kurze Formular fragt «Fertig?») */
var renderSectionL245=renderSection;renderSection=function(){var r=renderSectionL245.apply(this,arguments);try{var e=E(),el=document.getElementById('content'),x;if(!e||krAn(e)||e.status==='erledigt'||!el||document.getElementById('kfSig'))return r;
    x=el.querySelector('section.signer');if(!x||(e.sig&&e.sig.kunde))return r;
    x.insertAdjacentHTML('beforebegin','<div class="grp" id="kfSig">'+kostenAlleHTML(e)+((e.kosten||{}).alle===false?'<p class="hint" style="margin:8px 0 0"><span>Auf dem Rapport steht dann:</span> <span>«'+KOSTEN_SATZ+'»</span></p>':'')+'</div>')}catch(err){console.warn(err)}return r};
/* Getippter Artikel, den es im Katalog oder in der Ersatzteilliste gibt */
function matAusListe(r){var n=matKlein(matName(r)),a=matKlein(r.artnr),L=katalog().map(function(x){return {n:x.name,a:x.artnr,p:katPreis(x),e:x.einheit}}).concat(ersatzteile().map(function(x){return {n:x.name||x.bezeichnung,a:x.artnr,p:x.preis==null||x.preis===''?null:+x.preis,e:x.einheit}})),T=L.filter(function(x){return a?matKlein(x.a)===a:n&&matKlein(x.n)===n});return T.length&&T.every(function(x){return x.p===T[0].p})?T[0]:null}
document.addEventListener('change',function(ev){var t=ev.target,b=t&&t.closest&&t.closest('.mat');if(!b||!/^(bezeichnung|artnr)$/.test(t.dataset.col||''))return;setTimeout(function(){var e=S.view==='einsatz'?E():null,i=+b.dataset.i,r=e&&(e.rows||[])[i],x;if(!r||String(r.preis==null?'':r.preis).trim()||e.status==='erledigt')return;x=matAusListe(r);if(!x||x.p==null)return;
    r.preis=String(x.p);r.unbekannt=false;if(!String(r.artnr||'').trim()&&x.a)r.artnr=x.a;touch(e);renderSection(true);if(isAdmin())toast('Preis aus dem Katalog übernommen')},60)});
/* Lager: Nachgetragenes geht einmal ab; ändern und entfernen gleicht aus */
function ntLager(x,alt,a){var art=String(x&&x.artnr||alt&&alt.artnr||'').trim(),war=+((alt||{}).lagerAb)||0,soll,d,vor,nach;if(!art||x&&x.lagerFest||alt&&alt.lagerFest||lagerZahl(art)==null)return 0;
  soll=x?Math.max(1,Math.round(num(x.menge||'1')||1)):0;d=soll-war;if(!d)return war;vor=lagerZahl(art);nach=lagerBuchen(art,-d,d>0?'nachgetragen in '+(a&&a.nr||'–'):'zurück von '+(a&&a.nr||'–'));return Math.max(0,war+(vor-nach))}
/* «Aufwand»: was auf der Rechnung nachgetragen wurde, steht auch hier */
var renderAuftragA245=renderAuftrag;renderAuftrag=function(){var r=renderAuftragA245.apply(this,arguments);try{var a=S.view==='auftrag'?A():null,L=a&&S.asec==='arbeit'?ntListe(a):[],p=L.length&&document.querySelector('#app .page');if(p&&!document.getElementById('ntKarte'))p.insertAdjacentHTML('beforeend','<div class="card" id="ntKarte"><h2>Nachgetragen <span class="cnt">'+L.length+'</span></h2>'+zl(L.map(function(x){var pr=pFinanzen()&&(isAdmin()||zeigtPreise());return {act:'nt-auf',d:{z:x.zid},t:'<span class="notr">'+esc(x.text)+'</span>',s:'<span class="notr">'+esc(x.menge+' '+(uiWort(x.einheit||'')))+(pr&&!x.unbekannt?' × '+esc(chf(num(x.preis)||0)):'')+'</span>'}}))+'</div>')}catch(e){console.warn(e)}return r};
(function(){var st=document.createElement('style');st.textContent='.ksf{display:block;color:var(--warn)}.kskd{margin:0 0 18px}#kfSig{margin:14px 0 18px}';document.head.appendChild(st)})();
