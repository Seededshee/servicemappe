/* ⟪Baustein geld240b⟫ */
/* ===== 2.40: Nach einem Umzug – jede Zeile in ihrer Währung, Summen nie gemischt =====
   Zieht eine Firma um und wechselt dabei die Währung, laufen alte und neue Aufträge nebeneinander. Bisher schrieb die App überall das
   Währungszeichen von heute hin und zählte Franken und Euro zusammen («3 offen, EUR 778.35»). Jetzt trägt jede Zeile ihre Währung,
   Summen stehen je Währung einzeln, und «Umsatz & Steuern» rechnet je Muster für sich. */
/* --- 9. Jede Zeile zeigt ihre eigene Währung --- */
function auftragCur(a){try{return mitMuster(a,function(){return CUR()})}catch(e){return CUR()}}
function curVon(p){try{var e=p.closest('[data-cur]');if(e)return e.getAttribute('data-cur');
  e=p.closest('[data-id],[data-aid]');if(!e)return null;var id=e.getAttribute('data-id')||e.getAttribute('data-aid'),r=id?rec(id):null;
  if(r&&r.kind==='einsatz'&&r.auftragId)r=rec(r.auftragId);if(!r||r.kind!=='auftrag')return null;
  var c=auftragCur(r);e.setAttribute('data-cur',c);return c}catch(x){return null}}
function g3Platz(root){try{if(root&&root.querySelectorAll&&g3Ist())root.querySelectorAll('[placeholder="0.00"]').forEach(function(e){e.placeholder='0.000'})}catch(e){}}
var uiTextFixV240=uiTextFix;
uiTextFix=function(root){if(!root)return;g3Platz(root);var hat=false;try{hat=musterGibt()}catch(e){}
  if(!hat)return uiTextFixV240.apply(this,arguments);
  var c0=CUR();
  try{var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n;while((n=w.nextNode())){var t=n.nodeValue;if(!t||t.indexOf('CHF')<0||/QR/.test(t))continue;
      var p=n.parentNode;if(!p||!p.closest||p.closest('.nocur,.qhtip.nocur'))continue;
      var c=curVon(p)||c0;if(c&&c!=='CHF'){var r=t.replace(/\bCHF\b/g,c);if(r!==t)n.nodeValue=r}}
    if(c0!=='CHF'&&root.querySelectorAll)root.querySelectorAll('[placeholder*="CHF"],[title*="CHF"],[aria-label*="CHF"],[data-l*="CHF"]').forEach(function(e){['placeholder','title','aria-label','data-l'].forEach(function(a){var v=e.getAttribute(a);if(v&&v.indexOf('CHF')>=0)e.setAttribute(a,v.replace(/\bCHF\b/g,c0))})})}catch(e){}};

/* Eine Zeile in einer Liste entsteht mit den Angaben ihres Auftrags: Zahlen nach der Landesart des alten Musters, sein Steuersatz */
if(typeof lpListe==='function'){var lpListeV240=lpListe;
  lpListe=function(key,list,zeile){if(typeof zeile!=='function'||!musterGibt())return lpListeV240.apply(this,arguments);
    return lpListeV240.call(this,key,list,function(x){var arg=arguments,self=this,a=x&&x.kind==='auftrag'?x:(x&&x.kind==='einsatz'&&x.auftragId?rec(x.auftragId):null);
      return a?mitMuster(a,function(){return zeile.apply(self,arg)}):zeile.apply(self,arg)})}}
var orderRowV240=orderRow;
orderRow=function(a,o){var h=orderRowV240.apply(this,arguments);try{if(h&&a&&a.id&&musterGibt())h=h.replace(/^(\s*<[a-zA-Z0-9]+)/,'$1 data-cur="'+auftragCur(a)+'"')}catch(e){}return h};

/* --- 10. Summe je Währung: «EUR 238.00 + CHF 540.35» --- */
function geldSummeHTML(L,f){var by={},ord=[];
  (L||[]).forEach(function(a){try{var c=auftragCur(a),v=+f(a)||0;if(!by[c]){by[c]={s:0,a:a};ord.push(c)}by[c].s=Math.round((by[c].s+v)*1000)/1000}catch(e){}});
  if(!ord.length)return '<span class="notr">CHF '+chf(0)+'</span>';
  var heute=CUR();ord.sort(function(x,y){return x===heute?-1:(y===heute?1:0)});
  if(ord.length===1&&ord[0]===heute)return '<span class="notr">CHF '+chf(by[heute].s)+'</span>';
  return ord.map(function(c){return '<span class="notr nocur">'+esc(c)+' '+mitMuster(by[c].a,function(){return chf(by[c].s)})+'</span>'}).join(' + ')}

/* --- 11. Zwei Muster, zwei Abrechnungen ---
   Eine «Sicht» ist ein Land mit seiner Währung. Die Seite «Umsatz & Steuern» zeigt immer genau eine Sicht; die Wahl steht zuoberst.
   In der Sicht eines früheren Musters liest die App dessen Firmenangaben (Steuersatz, Zählweise, Währung), wie bei einem offenen alten Auftrag. */
function sichtKeyS(s){try{return landOf(s)+'|'+((s&&s.waehrung)||lsGet('davidsapp.waehrung')||'CHF')}catch(e){return 'CH|CHF'}}
var SICHT={key:null},SICHT_IN=null,SICHT_HEUTE='',SICHT_C={t:0,L:null};
function sichtListe(){var n=Date.now();if(SICHT_C.L&&n-SICHT_C.t<800)return SICHT_C.L;
  var L=[{key:sichtKeyS(settingsVorMus()),m:null}],seen={};seen[L[0].key]=1;
  try{musterListe().slice().sort(function(a,b){return a.stichtag<b.stichtag?1:-1}).forEach(function(m){if(!m||!m.s)return;var k=sichtKeyS(m.s);if(!seen[k]){seen[k]=1;L.push({key:k,m:m})}})}catch(e){}
  SICHT_C={t:n,L:L};return L}
function sichtNoetig(){try{return musterGibt()&&sichtListe().length>1}catch(e){return false}}
function sichtAkt(){var L=sichtListe();if(SICHT.key)for(var i=0;i<L.length;i++)if(L[i].key===SICHT.key)return L[i];return L[0]}
function sichtKeyVon(a){try{var m=musterOf(a);return m&&m.s?sichtKeyS(m.s):SICHT_HEUTE}catch(e){return SICHT_HEUTE}}
var recsV240=recs;
recs=function(kind){var l=recsV240.apply(this,arguments);if(SICHT_IN&&kind==='auftrag'){var k=SICHT_IN;l=l.filter(function(a){return sichtKeyVon(a)===k})}return l};
function inSicht(fn,heute){return function(){if(SICHT_IN||!sichtNoetig())return fn.apply(this,arguments);
  var L=sichtListe(),x=heute?L[0]:sichtAkt(),pM=MUSX;SICHT_HEUTE=L[0].key;SICHT_IN=x.key;if(x.m)MUSX=x.m.id;
  try{return fn.apply(this,arguments)}finally{SICHT_IN=null;MUSX=pM}}}
var touchV240s=touch;touch=function(r){if(r&&(r.kind==='muster'||r.id==='settings')){SICHT_C.L=null;G3C.at=0}return touchV240s.apply(this,arguments)};
var saveSettingsV240s=saveSettings;saveSettings=function(){SICHT_C.L=null;try{return saveSettingsV240s.apply(this,arguments)}finally{G3C.at=0}};
/* Summen über alle Rechnungen: nur die Rechnungen der gewählten Sicht */
if(typeof steuerDaten==='function')steuerDaten=inSicht(steuerDaten);
if(typeof steuerJahre==='function')steuerJahre=inSicht(steuerJahre);
if(typeof steuerOffenePosten==='function')steuerOffenePosten=inSicht(steuerOffenePosten);
if(typeof reZeilenAOA==='function')reZeilenAOA=inSicht(reZeilenAOA);
if(typeof mwdEreignisse==='function')mwdEreignisse=inSicht(mwdEreignisse);
if(typeof mwdBasis==='function')mwdBasis=inSicht(mwdBasis);
if(typeof steuerExport==='function')steuerExport=inSicht(steuerExport);
if(typeof steuerJahrExport==='function')steuerJahrExport=inSicht(steuerJahrExport);
/* Die Buchhaltung läuft in der Währung von heute: Rechnungen eines früheren Musters in anderer Währung schlägt sie nicht zum Buchen vor */
/* seit 2.43 hat jede Währung ihre eigene Buchhaltung: siehe Baustein buch243 */
var steuerHTMLV240=steuerHTML;
steuerHTML=inSicht(function(){var h=steuerHTMLV240.apply(this,arguments);try{var x=sichtAkt();if(x&&x.m)h=h.split('data-act="steuer-meth"').join('data-act="steuer-meth" disabled')}catch(e){}return h});
var kennzahlenV240=kennzahlen;
kennzahlen=function(){var o=kennzahlenV240.apply(this,arguments);
  try{if(!SICHT_IN&&sichtNoetig()){var g=inSicht(kennzahlenV240).call(this);['bezM','bezJ','versJ','offen','offenN','ueber','ueberN'].forEach(function(k){if(k in g)o[k]=g[k]})}}catch(e){console.warn(e)}
  return o};
/* Solange auf «Umsatz & Steuern» ein früheres Muster gewählt ist, gelten dort seine Firmenangaben */
var musSichtV240=musSicht;
musSicht=function(){var id=musSichtV240.apply(this,arguments);if(id)return id;
  try{if(SICHT.key&&typeof S==='object'&&S&&S.view==='home'&&S.tab==='admin'&&sichtSeite()){var x=sichtAkt();return x&&x.m?x.m.id:null}}catch(e){}
  return null};
/* Die Sicht gilt auf zwei Seiten: «Umsatz & Steuern» und «Auswertung». Beide zählen über alle Aufträge zusammen. */
function sichtSeite(){try{return typeof S==='object'&&!!S&&(S.admSub==='finanzen'||S.admSub==='auswertung')}catch(e){return false}}
function sichtSchalterHTML(){var L=sichtListe(),akt=sichtAkt();
  return '<div class="card" id="sichtCard" style="grid-column:1/-1"><div class="seg nocur" role="group">'+L.map(function(x){var s=x.m?x.m.s:settingsVorMus();
      return '<button type="button" data-act="sicht" data-v="'+esc(x.key)+'" aria-pressed="'+(x.key===akt.key)+'"><span class="notr">'+esc(((s.firma||'')+' · '+(s.waehrung||lsGet('davidsapp.waehrung')||'CHF')).replace(/^ · /,''))+'</span></button>'}).join('')+'</div>'+
    '<p class="hint" style="margin:8px 0 0">Jedes Muster hat seine eigene Abrechnung. Beträge in verschiedenen Währungen zählt die App nie zusammen.</p></div>'}
var adminHTMLV240=adminHTML;
adminHTML=function(){try{if(!sichtSeite())SICHT.key=null}catch(e){}
  var h=adminHTMLV240.apply(this,arguments);
  try{if(sichtSeite()&&sichtNoetig()){var mm=(S.admSub==='finanzen'?/<div[^>]*class="card"[^>]*><h2>Umsatz und Übersicht<\/h2>/:/<div[^>]*class="card[^"]*"[^>]*(?:id="agGewinn"[^>]*>|><h2>(?:Auswertung|Aufträge im Vergleich)<\/h2>)/).exec(h),i=mm?mm.index:-1;
    if(i>=0)h=h.slice(0,i)+sichtSchalterHTML()+h.slice(i)}}catch(e){console.warn(e)}
  return h};
/* Auswertung: Nach einem Umzug mit neuer Währung zählte sie Franken und Euro in dieselbe Säule. Jetzt zählt sie die Aufträge der gewählten Sicht.
   Umsatz netto heisst überall dasselbe: Total der Rechnung minus MWST, wie in «Umsatz & Steuern» und in der Buchhaltung. Bisher nahm die Auswertung
   den Betrag vor der 5-Rappen-Rundung und lag je Rechnung bis 4 Rappen daneben; bei getrennter Rechnung zählt die Summe der zwei Teile. */
if(typeof awDaten==='function')awDaten=inSicht(awDaten);
if(typeof awUmsatz==='function'){var awUmsatzV240=awUmsatz;
  awUmsatz=function(a){try{
      if(a&&a.art==='verkauf'){var t=vkTotals(a);if(t&&t.total!=null&&t.mwstTotal!=null)return r2(t.total-t.mwstTotal)}
      else if(a&&a.rechnung&&Array.isArray(a.rechnung.positionen)&&a.rechnung.positionen.length){var s=reSummen(a);return r2(s.total-s.mwst)}
    }catch(e){}
    return awUmsatzV240.apply(this,arguments)}}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="sicht"]');if(!b)return;
  SICHT.key=b.getAttribute('data-v')||null;try{MUS_V.t=0;MUS_V.k='';CURC.v=null;ZSC.v=null;W_FD={}}catch(e){}
  try{if(typeof stay==='function')stay();else render()}catch(e){try{render()}catch(e2){}}},false);
var navToV240s=navTo;navTo=function(){SICHT.key=null;return navToV240s.apply(this,arguments)};

