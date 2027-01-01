/* ⟪Baustein pers225⟫ */
/* ===== 2.25: Personen im Einsatz – ein allgemeiner Teil vor der Rechnung =====
   Wunsch 21.12.: Dass zwei Personen gearbeitet haben, soll man nicht mehr während des Auftrags im Servicegang
   eintragen müssen. Die Angabe gilt jetzt für den ganzen Auftrag und steht im Reiter «Rechnung» ganz oben,
   direkt vor der Rechnung. Auf Wunsch steht sie auf der Rechnung.
   – Im Servicegang entfallen «Zweite Person im Einsatz» (Ausführlich), «Personen im Einsatz» (Installation)
     und «Techniker 2» (Service-Auftrag). Ältere Angaben aus Servicegängen gelten weiter (als Vorschlag und auf
     den Formularen).
   – Anzahl 1–5, Namen freiwillig, Zeit der Servicegänge pro Person oder einmal verrechnen, auf der Rechnung
     zeigen oder nicht. Handeinträge im Aufwand zählen immer einmal.
   – Die Formulare (Ausführlich, Installation, Service-Auftrag) übernehmen die Angabe.
   Daten: a.pers={n,namen,mal,zeigen,wahl,at,by}; auf der Rechnung re.pers={n,namen} (PDF und Vergleich der Fassungen). */
(function(){var st=document.createElement('style');st.textContent=
  '.perscard .seg button{min-width:52px}.perscard .seg+.fhint{display:block;margin-top:8px}.perschips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}'+
  '.perschips .chip{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:0 14px;font-size:15px}.perschips .chip>svg{display:inline-block;width:16px;height:16px;margin:0}';
  document.head.appendChild(st)})();

var PERS_MAX=5;
function persLc(x){return String(x==null?'':x).trim().toLowerCase()}
function persListe(v){return splitNames(v).filter(function(x){return x&&x!=='–'})}
/* Aus älteren Servicegängen: grösste Zahl in einem Servicegang (nicht die Summe über alle) */
function persAbleiten(a){var n=1;
  einsaetzeOf(a).forEach(function(e){var f=e.f||{},L=[];
    [f.techniker,f.techniker2,f.monteure,f.personen].forEach(function(v){persListe(v).forEach(function(x){if(L.indexOf(persLc(x))<0)L.push(persLc(x))})});
    var t=0;try{t=sgTechs(e).length}catch(x){}var c=Math.max(1,L.length,t,f.zweite_person===true?2:1,parseInt(f.anzahl_personen,10)||0);if(c>n)n=c});
  return Math.min(PERS_MAX,n)}
function persOf(a){var p=a&&a.pers;
  if(p&&+p.n>0)return {n:Math.min(PERS_MAX,Math.max(1,Math.round(+p.n))),namen:String(p.namen||''),mal:!!p.mal,zeigen:!!p.zeigen,gesetzt:true};
  return {n:a?persAbleiten(a):1,namen:'',mal:false,zeigen:false,gesetzt:false}}
/* Für die Formulare: nur eine festgelegte Angabe zählt, sonst gilt wie bisher der Servicegang */
function persFormN(e){var a=auftragOf(e),p=a?persOf(a):null;return p&&p.gesetzt?p.n:0}
function persTech2(e,t1){var a=auftragOf(e),p=a?persOf(a):null;if(!p||!p.gesetzt||p.n<2)return '';
  var L=persListe(p.namen).filter(function(x){return persLc(x)!==persLc(t1)});return L.slice(0,p.n-1).join(', ')}
function persMal(a){var p=persOf(a);return p.gesetzt&&p.mal&&p.n>1?p.n:1}
/* Zeile auf der Rechnung (Dokumentsprache) */
function persZeileDoc(p,EN){var nm=String(p.namen||'').trim();return (EN?'People on the job:':t_('Personen im Einsatz:'))+' '+p.n+(nm?' ('+nm+')':'')}

/* Arbeitszeit der Servicegänge pro Person: Menge mal Anzahl, Hinweis in der Beschreibung */
function persDet(d,n){d=String(d||'');var t=' × '+n+' Personen',i=d.search(/ · (Ansatz CHF|Stundenansatz fehlt|Garantie\/Kulanz)/);return i>=0?d.slice(0,i)+t+d.slice(i):d+t}
var kostenZeilenV225=kostenZeilen;
kostenZeilen=function(e){var out=kostenZeilenV225.apply(this,arguments),m=persMal(auftragOf(e));
  if(m>1)out.forEach(function(x){if(x.key==='e:'+e.id+':arbeit'){x.menge=h2(x.menge*m);x.text=x.text+' × '+m+' Personen'}});return out};
var arbeitZeilenV225=arbeitZeilen;
arbeitZeilen=function(a){var out=arbeitZeilenV225.apply(this,arguments),m=persMal(a);
  if(m>1)out.forEach(function(x){if(/^e:.+:arbeit$/.test(x.key)){x.menge=h2(x.menge*m);x.det=persDet(x.det,m)}});return out};
var arbSummeV225=arbSumme;
arbSumme=function(a){var r=arbSummeV225.apply(this,arguments),m=persMal(a);if(m<2)return r;
  einsaetzeOf(a).forEach(function(e){var x=(arbeitMin(e)||0)*(m-1);if(egArt(e)==='nachtraeglich')r.n+=x;else r.v+=x});r.t=r.v+r.n;return r};
/* Dokumente: Zeile «× 2 Personen» in der Beschreibung übersetzen */
(function(){var X={en:' × $1 people',fr:' × $1 personnes',it:' × $1 persone',es:' × $1 personas',nl:' × $1 personen',fi:' × $1 henkilöä',hr:' × $1 os.',tr:' × $1 kişi',
  ru:' × $1 чел.',ar:' × عدد الأشخاص $1',hi:' × $1 व्यक्ति',ha:' × mutane $1',yo:' × ènìyàn $1',ig:' × mmadụ $1',pl:' × $1 os.',tl:' × $1 tao',zh:' × $1 人',fa:' × $1 نفر',
  sv:' × $1 personer',nb:' × $1 personer',is:' × $1 manns',cs:' × $1 os.',sk:' × $1 os.',sl:' × $1 os.',mk:' × $1 лица',ja:' × $1名',th:' × $1 คน',af:' × $1 persone',zu:' × abantu abangu-$1',st:' × batho ba $1',xh:' × abantu aba-$1',sw:' × watu $1'};
  try{Object.keys(X).forEach(function(l){DOC_RX[l]=DOC_RX[l]||[];DOC_RX[l].unshift([/ × (\d+) Personen\b/g,X[l]])})}catch(e){}})();

/* Rechnung: Angabe mitführen, damit PDF und «Fassung veraltet» stimmen */
function persToRe(a){var re=a&&a.rechnung;if(!re||!re.positionen||reBezahlt(re))return false;
  var p=persOf(a),v=p.gesetzt&&p.zeigen?{n:p.n,namen:p.namen||''}:null,alt=JSON.stringify(re.pers||null),neu=JSON.stringify(v);
  if(alt!==neu){if(v)re.pers=v;else delete re.pers}
  var ch=syncPositionen(a,false);return !!ch||alt!==neu}
var ensureRechnungV225=ensureRechnung;
ensureRechnung=function(a){var neu=!a.rechnung,re=ensureRechnungV225.apply(this,arguments);if(neu){var p=persOf(a);if(p.gesetzt&&p.zeigen)re.pers={n:p.n,namen:p.namen||''}}return re};
var reSigV225=reSig;
reSig=function(re,stf){var x=reSigV225.apply(this,arguments),p=re&&re.pers;return p&&p.n?x+'|P'+p.n+':'+(p.namen||''):x};

/* Servicegang: die Fragen nach weiteren Personen entfallen */
(function(){try{Object.keys(SCHEMA).forEach(function(t){var sc=SCHEMA[t];if(!sc||!sc.sections)return;
  sc.sections.forEach(function(sec){if(!sec.items)return;
    sec.items=sec.items.filter(function(it){return !(it.type==='checks'&&it.id==='person')});
    sec.items.forEach(function(it){if(!it.grid)return;it.grid=it.grid.filter(function(g){return g.k!=='personen'&&g.k!=='techniker2'});
      it.grid.forEach(function(g){if(g.k==='techniker'&&g.l==='Techniker 1')g.l='Techniker'})});
    sec.items=sec.items.filter(function(it){return !(it.grid&&!it.grid.length)})})})}catch(e){console.warn('pers225',e)}})();

/* Vorschläge: Mitarbeitende der App und Namen aus Servicegängen */
function persVorschlaege(p){var have=persListe(p.namen).map(persLc),out=[],seen={};
  function add(x){x=String(x||'').trim();var k=persLc(x);if(!x||seen[k]||have.indexOf(k)>=0)return;seen[k]=1;out.push(x)}
  /* Anmeldename und Anzeigename derselben Person nur einmal (z. B. «Admin» = «Test Admin») */
  var alias={};
  try{recs('benutzer').filter(function(u){return !u.disabled}).forEach(function(u){var n=u.name;try{n=anzeigeName(u.id,u.name)||u.name}catch(e){}alias[persLc(u.name)]=n;add(n)})}catch(e){}
  try{staffPool().forEach(function(x){add(alias[persLc(String(x||'').trim())]||x)})}catch(e){}
  return out.slice(0,8)}

function persCardHTML(a){
  if(!a||isEU(a)||!istService(a))return '';
  var p=persOf(a),re=a.rechnung,lock=!!(re&&reBezahlt(re)),dis=lock?' disabled':'',vor=lock?[]:persVorschlaege(p);
  var seg=function(act,opts,cur){return '<div class="seg">'+opts.map(function(o){return '<button type="button" data-act="'+act+'" data-v="'+o[0]+'" aria-pressed="'+(cur===o[0])+'"'+dis+'>'+o[1]+'</button>'}).join('')+'</div>'};
  var h='<div class="card perscard" id="persCard"><h2>Personen im Einsatz</h2>'+
    '<p class="hint" style="margin:0 0 12px">Gilt für den ganzen Auftrag. Steht auf Wunsch auf der Rechnung.'+qh('Früher wurde das in jedem Servicegang gefragt. Jetzt einmal hier, vor der Rechnung. Ältere Angaben aus den Servicegängen gelten als Vorschlag.')+'</p>'+
    '<div class="grp" style="margin:0"><span class="lab">Wie viele Personen haben gearbeitet?</span>'+seg('pers-n',[1,2,3,4,5].map(function(n){return [n,String(n)]}),p.n)+
    (!p.gesetzt&&p.n>1?'<span class="fhint">Vorschlag aus den Servicegängen. Antippen zum Festlegen.</span>':'')+'</div>'+
    '<label class="fld" style="margin:16px 0 0"><span class="lab">Namen (freiwillig)</span><input data-persnamen value="'+esc(p.namen)+'" placeholder="z. B. Anna, Ben" autocomplete="off" enterkeyhint="done"'+dis+'></label>'+
    (vor.length?'<div class="perschips">'+vor.map(function(x){return '<button type="button" class="chip" data-act="pers-name" data-v="'+esc(x)+'">'+I.plus+'<span class="notr">'+esc(x)+'</span></button>'}).join('')+'</div>':'');
  if(p.n>1)h+='<div class="grp" style="margin:16px 0 0"><span class="lab">Arbeitszeit aus den Servicegängen</span>'+seg('pers-mal',[['ja','Pro Person verrechnen'],['nein','Einmal verrechnen']],p.mal?'ja':'nein')+
    '<span class="fhint">'+(p.mal?'Die gemessene Zeit zählt für jede Person.':'Die gemessene Zeit zählt nur einmal.')+'</span></div>';
  h+='<div class="grp" style="margin:16px 0 0"><span class="lab">Auf der Rechnung</span>'+seg('pers-zeigen',[['ja','Zeigen'],['nein','Nicht zeigen']],p.zeigen?'ja':'nein')+
    (p.zeigen?'<span class="fhint">Steht unter den Positionen.</span>':'')+'</div>';
  if(lock)h+='<p class="hint" style="margin:12px 0 0">Die Rechnung ist bezahlt. Die Angabe bleibt so.</p>';
  return h+'</div>'}
var rechSecHTMLV225=rechSecHTML;
rechSecHTML=function(a){return persCardHTML(a)+rechSecHTMLV225.apply(this,arguments)};
/* Reiter «Aufwand»: Hinweis, wenn pro Person verrechnet wird */
var arbeitFormHTMLV225=arbeitFormHTML;
arbeitFormHTML=function(a){var h=arbeitFormHTMLV225.apply(this,arguments),m=persMal(a);if(!h||m<2)return h;
  var note='<div class="note gold" style="margin:0 0 14px">Zeit aus den Servicegängen pro Person verrechnet: <b>'+m+' Personen</b>. <button type="button" class="linkbtn inline" data-act="asec" data-v="rech">Ändern</button></div>';
  var i=h.indexOf('<div class="arb-sum"');return i>0?h.slice(0,i)+note+h.slice(i):h};
/* Namen im Vorschlag der Servicegänge */
var staffPoolV225=staffPool;
staffPool=function(){var L=staffPoolV225.apply(this,arguments),k=L.map(persLc),hid=hiddenNames();
  recs('auftrag').forEach(function(a){if(a.pers&&a.pers.namen)persListe(a.pers.namen).forEach(function(x){var lc=persLc(x);if(k.indexOf(lc)<0&&hid.indexOf(lc)<0){k.push(lc);L.push(x)}})});return L};

function persSpeichern(a,p,log){var alt=a.pers||{};
  a.pers={n:p.n,namen:p.namen||'',mal:!!p.mal,zeigen:!!p.zeigen,wahl:!!(p.wahl||alt.wahl),at:Date.now(),by:userName()};
  if(log)logEvent(a,log);if(persToRe(a))rechnungChanged(a);touch(a,{now:true});stay()}
function persNamenSetzen(a,txt){var p=persOf(a),L=persListe(txt),n=Math.min(PERS_MAX,Math.max(p.n,L.length)),w=!!(a.pers&&a.pers.wahl);
  var q={n:n,namen:L.join(', '),mal:p.mal,zeigen:p.zeigen,wahl:w};if(!w){q.mal=n>1;q.zeigen=n>1}
  if(p.gesetzt&&q.namen===p.namen&&q.n===p.n)return;
  persSpeichern(a,q,'Personen im Einsatz: '+n+(q.namen?' ('+q.namen+')':''))}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="pers-"]');if(!b||b.disabled||!Auth.unlocked)return;
  var a=A();if(!a||a.kind!=='auftrag')return;ev.preventDefault();ev.stopPropagation();
  var act=b.dataset.act,p=persOf(a),q={n:p.n,namen:p.namen,mal:p.mal,zeigen:p.zeigen,wahl:!!(a.pers&&a.pers.wahl)};
  if(act==='pers-n'){q.n=Math.min(PERS_MAX,Math.max(1,+b.dataset.v||1));if(!q.wahl){q.mal=q.n>1;q.zeigen=q.n>1}
    persSpeichern(a,q,'Personen im Einsatz: '+q.n);return}
  if(act==='pers-mal'){q.mal=b.dataset.v==='ja';q.wahl=true;persSpeichern(a,q,'Personen im Einsatz: Zeit '+(q.mal?'pro Person':'einmal')+' verrechnen');return}
  if(act==='pers-zeigen'){q.zeigen=b.dataset.v==='ja';q.wahl=true;persSpeichern(a,q,'Personen im Einsatz: auf der Rechnung '+(q.zeigen?'zeigen':'nicht zeigen'));return}
  if(act==='pers-name'){var inp=document.querySelector('[data-persnamen]'),cur=inp?inp.value:p.namen,L=persListe(cur),x=b.dataset.v;
    if(L.map(persLc).indexOf(persLc(x))<0)L.push(x);persNamenSetzen(a,L.join(', '));return}
},true);
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.hasAttribute||!t.hasAttribute('data-persnamen')||!Auth.unlocked)return;
  var a=A();if(!a||a.kind!=='auftrag')return;persNamenSetzen(a,t.value)},true);
document.addEventListener('keydown',function(ev){var t=ev.target;if(ev.key==='Enter'&&t&&t.hasAttribute&&t.hasAttribute('data-persnamen')){ev.preventDefault();t.blur()}},true);

