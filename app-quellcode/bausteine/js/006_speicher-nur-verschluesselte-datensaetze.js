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
  d.style.cssText='position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;background:var(--bg,#fff);color:var(--ink,#111);display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto';
  d.innerHTML='<div style="max-width:520px"><h1 style="font-size:24px;margin:0 0 12px">Daten gerade nicht erreichbar</h1><p>Die App kann ihre Daten auf diesem Gerät im Moment nicht lesen. Sie sind nicht gelöscht.</p>'+
    '<p>Bitte die App ganz schliessen, auch in anderen Fenstern, und neu öffnen. Hilft das nicht: Gerät neu starten und prüfen, ob genug Speicherplatz frei ist.</p><p><b>Nichts neu einrichten und die App nicht löschen.</b></p>'+
    '<p class="notr" style="opacity:.7;font-size:13px">'+esc(String(e&&(e.name||e.message)||'')).slice(0,120)+'</p><button type="button" class="btn primary" id="dbNoch">Erneut versuchen</button></div>';
  document.body.appendChild(d);var b=document.getElementById('dbNoch');if(b)b.onclick=function(){location.reload()}}

/* ---------- Laufende Nummer: Was hat sich auf diesem Gerät seit dem letzten Abgleich geändert? ----------
   Bisher zählte die Uhrzeit der Änderung. Ging die Uhr eines anderen Geräts vor, galten eigene Änderungen als schon gesendet.
   Jetzt bekommt jede neue Fassung eine Nummer dieses Geräts (s), die immer steigt. q: woher sie kam ('' eigene, 'srv', Gerät). */
var LF={m:new Map(),max:0,
  nr:function(){return this.max=Math.max(Date.now(),this.max+1)},
  zeit:function(c){return (c.kind==='_hold'?c.rec&&c.rec.updatedAt:c.updatedAt)||0},
  merke:function(c,q){var u=this.zeit(c),l=this.m.get(c.id);if(l&&l.u===u&&q===undefined)return l;l={s:this.nr(),u:u,q:q||'',g:l?l.g:0};this.m.set(c.id,l);return l},
  laden:function(z,c){var u=this.zeit(c),l=z&&z.s&&z.u===u?{s:+z.s,u:u,q:z.q||'',g:1}:{s:Math.min(u,Date.now()),u:u,q:'',g:1};this.m.set(c.id,l);if(l.s>this.max)this.max=l.s},
  von:function(id){return this.m.get(id)||{s:0,u:0,q:''}},
  leeren:function(){this.m.clear();SPUR.m.clear()},
  /* nach dem Laden. Marken aus der Zeit der Uhrzeiten, die in der Zukunft liegen, sind falsch: dann geht einmal alles hin */
  start:function(){var self=this,j=Date.now(),alt=lsGet('servicemappe.lf')!=='1';
    Object.keys(localStorage).forEach(function(k){if(k.indexOf('servicemappe.qrSent.')!==0)return;var v=+lsGet(k)||0;if(alt&&v>j+1000)localStorage.removeItem(k);else if(v>self.max)self.max=v});if(alt)lsSet('servicemappe.lf','1')}};
/* Zuletzt gespeicherte Fassung (für den Vergleich, was sich geändert hat) */
var SPUR={m:new Map(),
  setze:function(id,s){this.m.delete(id);this.m.set(id,s);if(this.m.size>60){var self=this,n=this.m.size-60;Array.from(this.m.keys()).some(function(k){if(n<=0)return true;if(!Local.offen.has(k)){self.m.delete(k);n--}return false})}},
  text:async function(id){var s=this.m.get(id);if(s!==undefined)return s;if(!LF.von(id).g)return null;
    try{var z=await DB.get('cases',id);return z&&z.ct?await Sec.dec(Sec.key,z):null}catch(e){console.warn('Spur',e);return null}},
  alt:async function(c){var s=await this.text(c.id),a=s?JSON.parse(s):null;if(a)miZeilen(a);return a}};
/* Der Abgleich ersetzt einen Datensatz, während die App noch mit dem bisherigen arbeitet (die Kamera ist offen, ein PDF entsteht).
   Kommt danach eine Änderung am bisherigen Objekt, wird sie in den gültigen Datensatz übernommen, statt verloren zu gehen. */
var ERSETZT=new WeakMap();
function inhaltSetzen(z,q){Object.keys(z).forEach(function(k){delete z[k]});Object.assign(z,q);return z}
function touchVeraltet(r,l,opts){var b=ERSETZT.get(r),x=clone(r),u=Math.max(Date.now(),(l.updatedAt||0)+1,(r.updatedAt||0)+1);x.updatedAt=u;
  if(miArt(x)){var ba=b?JSON.parse(b):clone(l);miZeilen(ba);x._v=miSpur(ba,x,Dev.id());var en=miEntscheid(l,x);if(en.art!=='nein'){if(l.deleted)Store.cases.set(l.id,l=clone(en.c));else inhaltSetzen(l,clone(en.c))}}
  else inhaltSetzen(l,x);
  ERSETZT.set(r,JSON.stringify(x));touch(l,opts);r.updatedAt=l.updatedAt}

var Local={timers:{},q:Promise.resolve(),offen:new Map(),stoer:null,versuch:null,
  rec:async function(c,key){var l=LF.von(c.id),o=await Sec.enc(key||Sec.key,JSON.stringify(c)),z={id:c.id,iv:o.iv,ct:o.ct};if(l.s){z.s=l.s;z.u=l.u;if(l.q)z.q=l.q}return z},
  put:function(c){var self=this;if(!c||!c.id)return self.q;LF.merke(c);self.offen.set(c.id,c);
    self.q=self.q.then(function(){return self.schreiben()}).catch(function(e){console.error(e)});return self.q},
  /* alles Offene stapelweise schreiben */
  schreiben:async function(){
    while(this.offen.size&&Sec.key){var L=[],ops=[],key=Sec.key,n=0,i;
      this.offen.forEach(function(c){if(L.length<80)L.push(c)});
      try{
        for(i=0;i<L.length&&n<4e6;i++){var c=L[i];if(this.offen.get(c.id)!==c){continue}
          if(DAT_ORTE[c.kind])await datAuslagern(c);
          var alt=miArt(c)||c.deleted?(c._v&&c._v.u===c.updatedAt?undefined:await SPUR.alt(c)):undefined;
          if(this.offen.get(c.id)!==c)continue;
          /* ab hier ohne Unterbruch: Spur, Text und Stand gehören zusammen */
          if(alt!==undefined&&(miArt(c)||(alt&&miArt(alt))))c._v=miSpur(alt,c,Dev.id());
          var s=JSON.stringify(c),l=LF.merke(c),z={id:c.id,s:l.s,u:l.u};if(l.q)z.q=l.q;
          SPUR.setze(c.id,s);this.offen.delete(c.id);n+=s.length;
          var o=await Sec.enc(key,s);z.iv=o.iv;z.ct=o.ct;ops.push({c:c,l:l,op:{store:'cases',put:z}})}
        await DB.write(ops.map(function(x){return x.op}));ops.forEach(function(x){x.l.g=1});
        if(this.stoer)this.gut()}
      catch(e){var self=this;ops.concat(L.slice(0,i+1).map(function(c){return {c:c}})).forEach(function(x){if(!self.offen.has(x.c.id)&&Store.cases.get(x.c.id)===x.c||x.c.kind==='_hold')self.offen.set(x.c.id,x.c)});
        this.stoerung(e);return}}},
  /* Speichern gestört: vorgemerkt lassen, weiter versuchen, sichtbar machen */
  stoerung:function(e){var self=this,n=(this.stoer?this.stoer.n:0)+1;this.stoer={n:n,at:this.stoer?this.stoer.at:Date.now(),e:e};console.error('Speichern',e);
    if(n>1||/quota/i.test(String(e&&(e.name+e.message))))spBalken();clearTimeout(this.versuch);this.versuch=setTimeout(function(){self.nochmals()},Math.min(30000,700*Math.pow(2,Math.min(n,6))))},
  nochmals:function(){var self=this;self.q=self.q.then(function(){return self.schreiben()});return self.q},
  gut:function(){this.stoer=null;clearTimeout(this.versuch);spBalken();try{localStorage.removeItem('servicemappe.not')}catch(e){}},
  later:function(id){var self=this;clearTimeout(self.timers[id]);self.timers[id]=setTimeout(function(){delete self.timers[id];self.put(Store.cases.get(id))},200)},
  flushAll:function(){var self=this;Object.keys(self.timers).forEach(function(id){clearTimeout(self.timers[id]);delete self.timers[id];self.put(Store.cases.get(id))});return self.q},
  /* Notspeicher: Was sich vor dem Sperren nicht speichern liess, verschlüsselt in localStorage */
  notlegen:async function(){if(!this.offen.size||!Sec.key)return 0;var L=[],self=this;
    for(var c of Array.from(self.offen.values())){try{L.push(await self.rec(c))}catch(e){}}
    L.sort(function(a,b){return a.ct.length-b.ct.length});while(L.length){try{localStorage.setItem('servicemappe.not',JSON.stringify(L));return L.length}catch(e){L.pop()}}return 0},
  notholen:async function(){var n=0,L;try{L=JSON.parse(lsGet('servicemappe.not')||'null')}catch(e){L=null}if(!Array.isArray(L)||!L.length)return 0;
    for(var z of L){try{var c=JSON.parse(await Sec.dec(Sec.key,z)),a=Store.cases.get(c.id);if(!a||(a.updatedAt||0)<(c.updatedAt||0)){Store.cases.set(c.id,c);this.put(c);n++}}catch(e){console.warn('Notspeicher',e)}}
    await this.q;if(!this.offen.size)try{localStorage.removeItem('servicemappe.not')}catch(e){}return n}
};
function spBalken(){var b=document.getElementById('spBalken'),n=Local.offen.size,s=Local.stoer;
  if(!s||!n){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='spBalken';b.className='alarm';b.setAttribute('role','alert');document.body.appendChild(b)}
  var voll=/quota/i.test(String(s.e&&(s.e.name+' '+s.e.message)));
  b.innerHTML='<span class="alarm-ic" aria-hidden="true">!</span><div class="alarm-t"><b>'+(n===1?'Eine Änderung ist noch nicht gespeichert.':'<span class="notr">'+n+'</span> <span>Änderungen sind noch nicht gespeichert.</span>')+'</b><span>'+
    (voll?'Der Speicher dieses Geräts ist voll. Bitte Platz schaffen, zum Beispiel alte Videos oder Apps löschen.':'Der Speicher dieses Geräts ist gestört.')+' Die App bitte offen lassen, sie versucht es weiter.</span></div><button type="button" class="btn" data-act="sp-noch">Erneut versuchen</button>'}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="sp-noch"]');if(!b)return;ev.preventDefault();ev.stopPropagation();Local.nochmals()},true);

/* ---------- Fotos und Dateien: einzeln abgelegt ----------
   Im Datensatz steht statt des Inhalts ein Verweis «data:image/jpeg;ref,Prüfsumme.Länge». Gleiche Dateien liegen nur einmal da.
   datHolen(x) liefert den Inhalt wie bisher (auch wenn x noch kein Verweis ist), datFuellen(r) eine Kopie mit allen Inhalten. */
var DAT_ORTE={auftrag:['anlagen[].data'],vorgang:['anlagen[].data'],kdatei:['data'],pdfdatei:['data'],spese:['fotos[].data'],zettel:['datei.data','bild'],schulung:['data'],infopdf:['data'],bilbeleg:['sealed.ct']};
var DAT_AB=4000,DAT_REF=/^data:([^,;]*);ref,([\w-]{22})\.(\d+)$/;
var DAT=Object.assign(dbNeu('servicemappe-dateien',1,function(d){d.createObjectStore('d',{keyPath:'h'});d.createObjectStore('m',{keyPath:'h'})}),{da:new Map(),an:false,merk:new Map(),mn:0,fehlt:{},url:new Map()});
function datIst(s){return typeof s==='string'&&s.length<120&&DAT_REF.test(s)}
function datHash(s){var m=typeof s==='string'&&s.length<120&&DAT_REF.exec(s);return m?m[2]:''}
function datStellen(c){var L=[],P=DAT_ORTE[c&&c.kind];if(!P||!c)return L;
  P.forEach(function(p){var t=p.split('.'),q=[c];
    for(var i=0;i<t.length-1;i++){var li=t[i].slice(-2)==='[]',k=li?t[i].slice(0,-2):t[i],n=[];q.forEach(function(o){var v=o[k];if(li)(Array.isArray(v)?v:[]).forEach(function(e){if(e&&typeof e==='object')n.push(e)});else if(v&&typeof v==='object')n.push(v)});q=n}
    var e=t[t.length-1];q.forEach(function(o){if(typeof o[e]==='string'&&o[e])L.push({o:o,k:e})})});return L}
async function datStart(){DAT.da.clear();DAT.merk.clear();DAT.mn=0;DAT.fehlt={};DAT.an=false;if(DB.ohne)return;
  try{var L=await DAT.lauf(function(idb){return dbAnfrage(idb.transaction('m','readonly').objectStore('m').getAll())});L.forEach(function(x){DAT.da.set(x.h,x);if(x.s>LF.max)LF.max=x.s});DAT.an=true}catch(e){console.error('Dateien',e)}}
/* Inhalt ablegen, Verweis zurück. o: {q: woher} */
async function datAblegen(s,o){var h=b64ue(new Uint8Array(await crypto.subtle.digest('SHA-256',TE.encode(s)))).slice(0,22),i=s.indexOf(';base64,'),kopf=s.slice(0,5)==='data:'&&i>0&&i<200?s.slice(0,i+8):'',mime=kopf?/^data:([^;,]*)/.exec(kopf)[1]:'',
    ref='data:'+mime+';ref,'+h+'.'+s.length,b=null;
  if(DAT.da.has(h)&&!DAT.da.get(h).kl){if(o&&o.q==='srv'&&!DAT.da.get(h).v)await datMerken(h,{v:1});return ref}   /* kl: nur die verkleinerte Fassung da, das Original ersetzt sie */
  try{b=b64d(s.slice(kopf.length));if(kopf+b64e(b)!==s)b=null}catch(e){b=null}
  if(!b){kopf=null;b=TE.encode(s)}
  await datRoh(h,kopf,b,s.length,o&&o.q);datKurz(h,s);return ref}
async function datRoh(h,kopf,b,len,q){var iv=rnd(12),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},Sec.key,b),m={h:h,n:b.length,l:len,s:LF.nr(),t:Date.now()};if(q==='srv')m.v=1;if(q)m.q=q;
  await DAT.lauf(function(idb){return dbSchreiben(idb,['d','m'],function(tx){tx.objectStore('d').put({h:h,k:kopf,iv:iv,ct:ct});tx.objectStore('m').put(m)},true)});DAT.da.set(h,m);delete DAT.fehlt[h];KOD.planen()}
async function datAlleMerken(x){DAT.da.forEach(function(m){Object.assign(m,x)});await DAT.lauf(function(idb){return dbSchreiben(idb,['m'],function(tx){var st=tx.objectStore('m');DAT.da.forEach(function(m){st.put(m)})})})}
async function datMerken(h,x){var m=DAT.da.get(h);if(!m)return;Object.assign(m,x);await DAT.lauf(function(idb){return dbSchreiben(idb,['m'],function(tx){tx.objectStore('m').put(m)})})}
function datKurz(h,s){if(s.length>6e6)return;DAT.merk.set(h,s);DAT.mn+=s.length;while(DAT.mn>24e6&&DAT.merk.size){var k=DAT.merk.keys().next().value;DAT.mn-=DAT.merk.get(k).length;DAT.merk.delete(k)}}
/* Zeile {h, k, iv, ct} aus der Datenbank oder dem Ordner der App (zweite Kopie) */
async function datDb(h){return (await DAT.lauf(function(idb){return dbAnfrage(idb.transaction('d','readonly').objectStore('d').get(h))}))||null}
async function datZeile(h){var m=DAT.da.get(h),z=null;if(!m||m.o!==2)z=await datDb(h);if(!z&&m&&m.o)z=await KOD.holen(h);if(!z&&m&&m.o===2)z=await datDb(h);return z}
/* {k: Kopf, b: Bytes} oder null, wenn die Datei auf diesem Gerät (noch) fehlt */
async function datBytes(h){if(!h||!DAT.da.has(h)&&DAT.an){if(h)DAT.fehlt[h]=1;return null}
  var z=await datZeile(h);if(!z){DAT.fehlt[h]=1;return null}
  var b;try{b=await crypto.subtle.decrypt({name:'AES-GCM',iv:z.iv},Sec.key,z.ct)}catch(e){if(!z.ct2)throw e;b=await crypto.subtle.decrypt({name:'AES-GCM',iv:z.iv2},Sec.key,z.ct2)}
  return {k:z.k,b:new Uint8Array(b)}}
async function datHolen(s){var h=datHash(s);if(!h)return s;var x=DAT.merk.get(h);if(x!==undefined)return x;var z=await datBytes(h);if(!z)return '';
  x=z.k===null?TD.decode(z.b):z.k+b64e(z.b);datKurz(h,x);return x}
/* grosse Inhalte eines Datensatzes ablegen; geht das nicht, bleiben sie im Datensatz */
async function datAuslagern(c,o){if(!DAT.an||c.deleted)return;var L=datStellen(c);
  for(var i=0;i<L.length;i++){var x=L[i],s=x.o[x.k];if(s.length<DAT_AB||datIst(s))continue;
    try{var r=await datAblegen(s,o);if(x.o[x.k]===s)x.o[x.k]=r}catch(e){console.warn('Datei bleibt im Datensatz',e);if(/quota/i.test(String(e&&(e.name+e.message))))throw e}}}
async function datFuellen(r){if(!r)return r;var c=clone(r),L=datStellen(c);for(var i=0;i<L.length;i++)if(datIst(L[i].o[L[i].k]))L[i].o[L[i].k]=await datHolen(L[i].o[L[i].k]);return c}
function datFehlt(r){return datStellen(r).some(function(x){var h=datHash(x.o[x.k]);return h&&!DAT.da.has(h)})}
/* Bild in der Seite: '<img '+datSrc(x.data)+'>'; der Inhalt kommt gleich nach */
var DAT_LEER='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
function datSrc(s){var h=datHash(s);if(!h)return 'src="'+esc(s||'')+'"';var u=DAT.url.get(h);return u?'src="'+u+'"':'src="'+DAT_LEER+'" data-dat="'+esc(s)+'"'}
async function datBild(s){var h=datHash(s);if(!h)return s;var u=DAT.url.get(h);if(u)return u;var z=await datBytes(h);if(!z)return '';
  u=URL.createObjectURL(new Blob([z.b],{type:/^data:([^;,]*)/.exec(z.k||'data:')[1]||'image/jpeg'}));DAT.url.set(h,u);
  if(DAT.url.size>150){var k=DAT.url.keys().next().value;URL.revokeObjectURL(DAT.url.get(k));DAT.url.delete(k)}return u}
(function(){var geplant=false;function lauf(){geplant=false;document.querySelectorAll('img[data-dat]').forEach(async function(i){var s=i.getAttribute('data-dat');i.removeAttribute('data-dat');
      try{var u=await datBild(s);if(u)i.src=u;else{i.alt=uiWort('Diese Datei ist noch nicht auf diesem Gerät. Bitte abgleichen.');i.classList.add('datfehlt')}}catch(e){console.warn('Bild',e);i.alt=uiWort('Diese Datei ist noch nicht auf diesem Gerät. Bitte abgleichen.');i.classList.add('datfehlt')}})}
  if(window.MutationObserver)new MutationObserver(function(){if(geplant)return;geplant=true;Promise.resolve().then(lauf)}).observe(document.documentElement,{childList:true,subtree:true})})();
/* Fotos aus der Zeit vor 2.32 nach dem Anmelden in Ruhe umziehen */
async function datUmzug(){if(!DAT.an||!Sec.key)return 0;if(lsGet('servicemappe.datNeu')==='1')try{await datNeuFertig()}catch(e){console.warn(e)}var L=[],n=0;Store.cases.forEach(function(c){if(!c.deleted&&datStellen(c).some(function(x){return x.o[x.k].length>=DAT_AB}))L.push(c)});
  for(var i=0;i<L.length;i++){if(!Sec.key||!Auth.unlocked)return n;var c=L[i];if(Store.cases.get(c.id)!==c)continue;await Local.put(c);n++;if(i%10===9)await warteMs(30)}return n}
/* Dateien, auf die seit 60 Tagen nichts mehr verweist, freigeben */
async function datPutzen(){if(!DAT.an||!Sec.key||DAT.schlecht)return 0;var l=+lsGet('servicemappe.datPutz')||0;if(Date.now()-l<7*864e5)return 0;lsSet('servicemappe.datPutz',String(Date.now()));
  var da={},n=0,i=0;for(var c of Array.from(Store.cases.values()).concat(Hold.recs())){var m=JSON.stringify(c).match(/;ref,[\w-]{22}/g);if(m)m.forEach(function(x){da[x.slice(5)]=1});if(++i%400===0)await warteMs(0);if(!Auth.unlocked)return 0}
  for(var m2 of Array.from(DAT.da.values())){if(da[m2.h]){if(m2.f)await datMerken(m2.h,{f:0});continue}
    if(!m2.f)await datMerken(m2.h,{f:Date.now()});else if(Date.now()-m2.f>60*864e5){await DAT.lauf(function(idb){return dbSchreiben(idb,['d','m'],function(tx){tx.objectStore('d').delete(m2.h);tx.objectStore('m').delete(m2.h)})});DAT.da.delete(m2.h);if(m2.o)await KOD.weg(m2.h);n++}}return n}
/* Beitritt zu einem anderen Team: Dateien zusätzlich mit dem neuen Schlüssel ablegen, danach gilt nur noch dieser */
async function datNeuerSchluessel(neu){if(!DAT.an)return;lsSet('servicemappe.datNeu','1');for(var h of Array.from(DAT.da.keys())){var z=await datZeile(h);if(!z)continue;
    var b=await crypto.subtle.decrypt({name:'AES-GCM',iv:z.iv},Sec.key,z.ct);z.iv2=rnd(12);z.ct2=await crypto.subtle.encrypt({name:'AES-GCM',iv:z.iv2},neu,b);
    var m=DAT.da.get(h);if(!m)continue;m.o=0;await DAT.lauf(function(idb){return dbSchreiben(idb,['d','m'],function(tx){tx.objectStore('d').put(z);tx.objectStore('m').put(m)})})}}
/* nach dem Beitritt: nur noch die Fassung behalten, die der jetzige Schlüssel öffnet */
async function datNeuFertig(){if(!DAT.an||!Sec.key)return;lsSet('servicemappe.datNeu','1');
  for(var h of Array.from(DAT.da.keys())){var z=await DAT.lauf(function(idb){return dbAnfrage(idb.transaction('d','readonly').objectStore('d').get(h))});if(!z||!z.ct2)continue;var neu=false;
    try{await crypto.subtle.decrypt({name:'AES-GCM',iv:z.iv2},Sec.key,z.ct2);neu=true}catch(e){try{await crypto.subtle.decrypt({name:'AES-GCM',iv:z.iv},Sec.key,z.ct)}catch(x){continue}}
    await DAT.lauf(function(idb){return dbSchreiben(idb,['d'],function(tx){tx.objectStore('d').put({h:h,k:z.k,iv:neu?z.iv2:z.iv,ct:neu?z.ct2:z.ct})})})}
  lsSet('servicemappe.datNeu','0')}
async function datLeeren(){DAT.da.clear();DAT.merk.clear();DAT.mn=0;try{await DAT.lauf(function(idb){return dbSchreiben(idb,['d','m'],function(tx){tx.objectStore('d').clear();tx.objectStore('m').clear()})})}catch(e){console.warn(e)}}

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
