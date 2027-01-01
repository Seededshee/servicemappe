/* ⟪Baustein erinnern230⟫ */
/* ===== 2.30: Terminerinnerungen von selbst =====
   Ab Werk aus. Der Admin schaltet sie unter E-Mail › Einstellungen ein und wählt das Konto. Gesendet wird nur von dem Gerät, auf dem er das getan hat:
   So bekommt niemand dieselbe Erinnerung zweimal, auch wenn mehrere Geräte offen sind. Die App muss dort offen und entsperrt sein; einen Dienst im
   Hintergrund oder einen fremden Server gibt es nicht. Fällig ist die Erinnerung ab dem letzten Arbeitstag vor dem Termin (für Montag also ab Freitag,
   Wochenende nach Land, dazu die Feiertage der Firma), zwischen 8 und 20 Uhr. Wer unter «Heute» als erledigt vermerkt ist, bekommt keine, ebenso wenig Werkstattreparaturen.
   Jede Erinnerung steht unter «Gesendet», beim Kunden und beim Auftrag. */
var TA={laeuft:false,am:0,fehler:'',v:{},ruhe:1800000,uhr:function(){return new Date().getHours()}};
/* Wer den Termin gerade noch ändert, soll dem Kunden nicht die falsche Zeit schicken: erst eine halbe Stunde nach der letzten Änderung, in der letzten Stunde des Tages nach fünf Minuten */
function taRuhig(e){return Date.now()-(e.updatedAt||0)>=(TA.uhr()>=19?Math.min(TA.ruhe,300000):TA.ruhe)}
function taConf(){var c=kmSt().erinAuto;return c&&typeof c==='object'?c:{}}
function taSetze(o){var st=settings();st.erinAuto=Object.assign({},taConf(),o);saveSettings(st)}
function taHier(){var c=taConf();return !!c.an&&c.geraet===Dev.id()}
function taKonto(){var c=taConf();return c.konto?ekKonto(c.konto):null}
/* Wochenende des Landes (Libyen: Freitag und Samstag), Tage wie bei getDay() */
function taWochenende(){try{var L=new Intl.Locale('und-'+(kmSt().land||'CH')),w=(typeof L.getWeekInfo==='function'?L.getWeekInfo():L.weekInfo);if(w&&w.weekend&&w.weekend.length)return w.weekend.map(function(d){return d%7})}catch(e){}return [6,0]}
/* Ab wann erinnern? Der letzte Arbeitstag vor dem Termin, höchstens fünf Tage vorher */
function taAb(datum){var d=new Date(datum+'T12:00:00'),W=taWochenende(),erst='',n=0;do{d.setDate(d.getDate()-1);n++;var i=isoOf(d.getTime());if(!erst)erst=i;var fr=null;try{fr=feiertag(i)}catch(e){}if(W.indexOf(d.getDay())<0&&!fr)return i}while(n<5);return erst}
/* Eine Werkstattreparatur (WR) ist Arbeit am Gerät, der Kunde ist nicht dabei: Dort entscheidet der Mensch unter «Heute» */
function taFaellig(e,heute){var t=e&&e.termin;if(!t||!t.datum||e.type==='WR'||e.probe||e.status==='erledigt'||t.datum<=heute||taAb(t.datum)>heute)return null;
  var a=auftragOf(e);if(!a||a.probe||a.archiviert||a.status==='abgeschlossen')return null;var k=kundeOf(a),kom=kmKom(e);if(!k||k.probe||!validEmail(String(k.email||'').trim()))return null;
  return kom.ok||kom.erinnerung||(kom.termin&&Date.now()-kom.termin<36*3600000)||!taRuhig(e)?null:{e:e,a:a,k:k}}
function taListe(){var h=todayISO(),L=[];recs('einsatz').forEach(function(e){var x=taFaellig(e,h);if(x)L.push(x)});return L.sort(function(x,y){var p=x.e.termin.datum+(x.e.termin.zeit||''),q=y.e.termin.datum+(y.e.termin.zeit||'');return p<q?-1:p>q?1:0})}
/* Unterschrift der Firma, nicht der Person, die gerade angemeldet ist */
function taSignatur(k){var st=kmSt(),tel=String(st.telefon||'').trim();return [firmaName(),st.firmaZeile,st.adresse,tel?'T '+tel:'',k.adresse].filter(function(x){return String(x||'').trim()})}
async function taSenden(x,k){var lg=kmLg(x.k,x.a),ctx={kundeId:x.k.id,auftragId:x.a.id,einsatzId:x.e.id},T=kmTplText('erinnerung',lg),s=kmFuellen(T[0],ctx,lg),b=kmFuellen(T[1],ctx,lg).replace(/\s+$/,'')+'\n\n'+taSignatur(k).join('\n'),to=String(mxAnA(x.k,'service')||x.k.email).trim(),f=kmIcsTermin(x.e,x.a,x.k);
  var r=null;try{r=await ekRuf('a=mail-senden',{key:true,body:{konto:k.id,an:[to],cc:[],bcc:[],betreff:s,text:b,anhaenge:f?[{name:f.name,typ:f.mime,b64:b64e(f.bytes)}]:[]},timeout:420000})}catch(e){if(!(e&&e.egCode==='unklar'))throw e}   /* 2.33: nicht bestätigt, vielleicht angekommen: lieber keine zweite Erinnerung */
  var m=newRec('mailout',{at:Date.now(),from:k.adresse,to:to,cc:'',bcc:'',subject:s,body:b,via:'Von selbst gesendet',kundeId:x.k.id,ktId:null,auftragId:x.a.id,einsatzId:x.e.id,tpl:'erinnerung',anh:f?[f.name]:[],byName:'',byId:'',konto:k.id,auto:1});
  if(r&&r.msgid){m.msgid=String(r.msgid).slice(0,200);touch(m,{now:true})}
  var a=rec(x.a.id),e=rec(x.e.id);if(a){a.mails=(a.mails||[]).concat([{id:m.id,at:m.at,kind:'frei',to:to,subject:s,body:b,via:'Von selbst gesendet',docTitle:f?f.name:''}]);touch(a,{meta:true,now:true})}
  if(e){e.kom=Object.assign({},kmKom(e),{erinnerung:Date.now(),by:'',fuer:kmFuer(e)});touch(e,{meta:true,now:true,keepStatus:true})}}
/* Seite auffrischen, aber niemandem ins Tippen fahren */
function taZeigen(){try{var el=document.activeElement;if((S.tab==='heute'||S.tab==='mail')&&!$('#scrim')&&!(el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))stay()}catch(e){}}
async function taLauf(){if(TA.laeuft||!Auth.unlocked||!taHier()||!pMail()||(typeof EG!=='undefined'&&EG.senden)||Date.now()-TA.am<60000)return 0;var h=TA.uhr();if(h<8||h>=20)return 0;
  var L=taListe().filter(function(x){return (TA.v[x.e.id]||0)<3}),k=taKonto(),n=0,alt=TA.fehler;if(!L.length)return 0;TA.am=Date.now();
  if(!k||!ekGehoertMir(k)||!e2Nutzbar(k)){TA.fehler='Das Konto ist auf diesem Gerät nicht angemeldet.';if(alt!==TA.fehler)taZeigen();return 0}
  TA.laeuft=true;try{for(var i=0;i<L.length&&i<40&&Auth.unlocked&&taHier();i++){var x=taFaellig(rec(L[i].e.id),todayISO());if(!x)continue;
      try{await taSenden(x,k);n++;TA.fehler=''}catch(e){console.warn('Erinnerung',e);TA.v[x.e.id]=(TA.v[x.e.id]||0)+1;TA.fehler=egFehlerText(e);if(/^(netz|konto|anmeldung|login|pass)/.test(String(e&&e.egCode||'')))break}
      if(i<L.length-1)await new Promise(function(r){setTimeout(r,1200)})}}
  finally{TA.laeuft=false;TA.am=Date.now()}
  if(n){TA.zuletzt=Date.now();toast(n===1?'1 Kunde wurde an den Termin erinnert.':n+' Kunden wurden an den Termin erinnert.')}if(n||alt!==TA.fehler)taZeigen();return n}
/* im gleichen Takt wie das Abholen der E-Mails, auch wenn das Fenster im Hintergrund steht */
if(typeof afterUnlock==='function'){var afterUnlockV230=afterUnlock;afterUnlock=async function(){var r=await afterUnlockV230.apply(this,arguments);try{setTimeout(taLauf,12000);if(!TA.an){TA.an=true;setInterval(taLauf,300000)}}catch(e){}return r}}

/* ---------- E-Mail › Einstellungen ---------- */
function taLetzte(){var t=0,n=0,d=todayISO();recs('mailout').forEach(function(m){if(!m.auto)return;if(m.at>t)t=m.at;if(isoOf(m.at)===d)n++});return {at:t,heute:n}}
function taHTML(){if(!isAdmin())return '';var c=taConf(),L=dsKonten(),h='<div class="card" id="taKarte"><h2>Terminerinnerungen</h2><p class="hint" style="margin:0 0 8px"><span>Kunden mit E-Mail-Adresse bekommen am Arbeitstag vor dem Termin eine Erinnerung, in ihrer Sprache und mit Kalendereintrag.</span> <span>Werkstattreparaturen sind ausgenommen.</span></p>';
  if(!L.length&&!c.an)return h+'<div class="emptyline">Dafür braucht es ein angemeldetes E-Mail-Konto.</div></div>';
  h+='<label class="egchk"><input type="checkbox" id="taAn"'+(c.an?' checked':'')+'>Erinnerungen von selbst senden</label>';if(!c.an)return h+'</div>';
  if(taHier()){var v=taKonto(),z=taLetzte();
    h+='<label class="fld" style="margin-top:8px"><span class="lab">Von</span><select id="taVon">'+(v&&L.some(function(k){return k.id===v.id})?'':'<option value="">Bitte wählen</option>')+L.map(function(k){return '<option class="notr" value="'+esc(k.id)+'"'+(v&&k.id===v.id?' selected':'')+'>'+esc(k.adresse+(k.name?' · '+k.name:''))+'</option>'}).join('')+'</select></label>'+
      '<p class="hint" style="margin:8px 0 0"><span>Gesendet wird von diesem Gerät, sobald die App offen und entsperrt ist, zwischen 8 und 20 Uhr.</span> <span>Soll jemand keine Erinnerung bekommen, tippe unter «Heute» beim Termin auf «Erledigt».</span> <span>Den Text änderst du unten bei «Vorlagen für E-Mails».</span></p>'+
      (TA.fehler?'<div class="note warn" style="margin:10px 0 0">'+ekFehlerHTML(TA.fehler)+'</div>':'')+(z.at?'<p class="hint" style="margin:8px 0 0"><span>Zuletzt gesendet:</span> <span class="notr">'+esc(fmtStamp(z.at))+'</span></p>':'')}
  else h+='<div class="note" style="margin:10px 0 0"><span>Gesendet wird von einem anderen Gerät:</span> <span>'+esc(c.name||'')+'</span></div>'+(L.length?'<div class="actions" style="margin-top:8px"><button type="button" class="btn" data-act="ta-hier">Auf diesem Gerät senden</button></div>':'');
  return h+'</div>'}
var e2EinstHTMLV230=e2EinstHTML;e2EinstHTML=function(){var h=e2EinstHTMLV230.apply(this,arguments),t='',g='',i=-1;try{t=taHTML();g=ekSignaturHTML();i=g?h.indexOf(g):-1}catch(e){console.warn(e)}return i<0?h+t:h.slice(0,i)+t+h.slice(i)};
/* Beim Einschalten sagen, was sofort hinausgeht */
function taEin(){var L=dsKonten(),v=taKonto();if(!v||!L.some(function(k){return k.id===v.id}))v=dsVorschlag('kv',L);if(!v){toast('Dafür braucht es ein angemeldetes E-Mail-Konto.');return stay()}
  var n=taListe().length;confirmDialog('Erinnerungen von selbst senden?',n?(n===1?'1 Erinnerung ist jetzt fällig und geht gleich hinaus.':n+' Erinnerungen sind jetzt fällig und gehen gleich hinaus.'):'Zurzeit ist keine Erinnerung fällig.','Einschalten',function(){
    TA.v={};TA.fehler='';TA.am=0;taSetze({an:true,geraet:Dev.id(),name:Dev.label(),konto:v.id,seit:Date.now()});audit('Terminerinnerungen: eingeschaltet');stay();setTimeout(taLauf,1500)});
  var s=document.getElementById('taAn');if(s)s.checked=!!taConf().an}
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!isAdmin())return;
  if(t.id==='taAn'){if(t.checked)taEin();else{taSetze({an:false});audit('Terminerinnerungen: ausgeschaltet');stay()}}
  else if(t.id==='taVon'&&t.value){TA.v={};TA.fehler='';TA.am=0;taSetze({konto:t.value});stay();setTimeout(taLauf,1500)}});
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ta-hier"],[data-act="ta-einst"]');if(!b||!Auth.unlocked||!isAdmin())return;
  if(b.dataset.act==='ta-hier')taEin();else{navTo('mail',{kmSeite:'einst'});setTimeout(function(){var k=document.getElementById('taKarte');if(k&&k.scrollIntoView)k.scrollIntoView({block:'center'})},60)}});

/* ---------- «Heute»: Zu benachrichtigen ---------- */
var kmAufgabeRowV230=kmAufgabeRow;kmAufgabeRow=function(x){var h=kmAufgabeRowV230.apply(this,arguments);return x.art==='erinnerung'&&x.e.type!=='WR'&&x.k.email&&taConf().an&&!TA.fehler?h.replace('Morgen: Erinnerung senden','Morgen: Die Erinnerung geht von selbst hinaus'):h};
var kmAufgabenHTMLV230=kmAufgabenHTML;kmAufgabenHTML=function(){var h=kmAufgabenHTMLV230.apply(this,arguments);try{if(h&&isAdmin()&&!taConf().an&&dsKonten().length)h=h.replace(/<\/div>$/,'<p class="hint" style="margin:8px 0 0"><span>Erinnerungen gehen auf Wunsch auch von selbst hinaus.</span> <button type="button" class="linkbtn inline" data-act="ta-einst">Einrichten</button></p></div>');
    if(taHier()&&TA.fehler)h=(h||'')+'<div class="note warn" style="margin:0 0 14px"><b>Terminerinnerungen</b><br>'+ekFehlerHTML(TA.fehler)+'</div>'}catch(e){}return h};

