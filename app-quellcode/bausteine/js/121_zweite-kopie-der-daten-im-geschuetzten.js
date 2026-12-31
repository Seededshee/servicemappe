/* ⟪Baustein zweitkopie232⟫ */
/* ===== 2.32: Zweite Kopie der Daten im geschützten Ordner der App =====
   Ist der Speicher des Geräts fast voll, räumt der eingebaute Browser (Android WebView, WebView2 unter Windows, auch Chrome und Edge) von
   sich aus auf und löscht dabei die ganze Datenbank einer Seite, ohne zu fragen. Darum führt die App auf Android, Windows und Mac eine
   zweite Kopie in ihrem eigenen Ordner, an den der Browser nicht herankommt. Alles darin ist so verschlüsselt wie in der Datenbank:
   - «k<Nummer>.txt»: jede Zeile eine Änderung, am Ende jedes Schubs eine laufende Nummer (dieselbe steht in der Datenbank, so sieht die
     App beim Start, ob die Kopie stimmt). Wird die Datei zu gross, entsteht eine neue mit dem ganzen Stand; die alte geht erst dann weg.
   - «dat/<Prüfsumme>»: jedes Foto und jede Datei einzeln. Nach einem Tag fällt die Fassung in der Datenbank weg, damit nichts doppelt
     Platz braucht.
   Ist die Datenbank beim Start oder mitten in der Arbeit plötzlich leer, holt die App alles zurück. Im Browser ohne eigenen Ordner
   schreibt sie aus dem Arbeitsspeicher alles neu, solange sie offen ist. */
function mitFrist(p,ms){var t;return Promise.race([p,new Promise(function(r,j){t=setTimeout(function(){j(new Error('Keine Antwort'))},ms)})]).then(function(x){clearTimeout(t);return x},function(e){clearTimeout(t);throw e})}

/* ---------- Der Ordner: Dateien schreiben, lesen, löschen (Android: Plugin Filesystem, Windows und Mac: Befehle kp_…) ---------- */
var NAT={ok:null,art:'',p:null,STUECK:1500000,
  da:function(){try{var T=window.__TAURI_INTERNALS__;return !!(T&&typeof T.invoke==='function')||(capNativ()&&capHat('Filesystem'))}catch(e){return false}},
  start:function(){var self=this;if(self.p)return self.p;return self.p=(async function(){if(!self.da())return self.ok=false;var T=window.__TAURI_INTERNALS__;
      if(T&&typeof T.invoke==='function'){self.art='tauri';self.ok=+(await mitFrist(T.invoke('kp_version'),20000))>=1}
      else{self.art='cap';try{await mitFrist(self.schreib('probe.txt',TE.encode('ok')),20000);var b=await self.lies('probe.txt',0,9);self.ok=!!b&&TD.decode(b)==='ok'}
          catch(e){self.ok=Object.keys(await self.liste('')).some(function(n){return /^k\d+\.txt$/.test(n)});if(!self.ok)throw e}}   /* ganz voll: lesen geht trotzdem */
      return self.ok})().catch(function(e){console.warn('Zweite Kopie',e);self.ok=false;return false})},
  ruf:function(m,o){if(this.art==='tauri')return window.__TAURI_INTERNALS__.invoke('kp_'+m,o);o.path=('zweitkopie/'+o.path).replace(/\/$/,'');o.directory='DATA';return capRufen('Filesystem',m,o)},
  schreib:async function(p,u8,an){for(var i=0;i===0||i<u8.length;i+=this.STUECK){var d=b64e(u8.subarray(i,i+this.STUECK)),dazu=!!an||i>0;
      if(this.art==='tauri')await this.ruf('schreib',{pfad:p,daten:d,an:dazu});else await this.ruf(dazu?'appendFile':'writeFile',{path:p,data:d,recursive:true})}},
  /* n Bytes ab Stelle ab; null, wenn es die Datei nicht gibt */
  lies:async function(p,ab,n){var d;if(this.art==='tauri')d=await this.ruf('lies',{pfad:p,ab:ab,n:n});
    else{try{d=await this.ruf('readFile',{path:p,offset:ab,length:n})}catch(e){if(await this.gross(p)<0)return null;throw e}d=d&&d.data}
    if(d==null)return null;var b=b64d(d);return b.length>n?b.slice(ab,ab+n):b},   /* ältere Android-App: liefert immer die ganze Datei */
  gross:async function(p){var i=p.lastIndexOf('/'),L=await this.liste(i<0?'':p.slice(0,i)),g=L[p.slice(i+1)];return g===undefined?-1:g},
  alles:async function(p,jedes){var g=await this.gross(p),i=0,T=[],b;if(g<0)return null;
    while(i<g){b=await this.lies(p,i,Math.min(this.STUECK,g-i));if(!b||!b.length)break;i+=b.length;if(jedes)await jedes(b);else T.push(b)}
    if(jedes)return i;var u=new Uint8Array(i),o=0;T.forEach(function(x){u.set(x,o);o+=x.length});return u},
  liste:async function(o){var L={},r;if(this.art==='tauri')return (await this.ruf('liste',{ordner:o}))||L;
    try{r=await this.ruf('readdir',{path:o})}catch(e){return L}((r&&r.files)||[]).forEach(function(f){if(f&&f.name&&f.type!=='directory')L[f.name]=+f.size||0});return L},
  weg:async function(p){try{if(this.art==='tauri')await this.ruf('weg',{pfad:p});else await this.ruf('deleteFile',{path:p})}catch(e){}},
  leeren:async function(){if(this.art==='tauri'){await this.ruf('leeren',{});return}
    var L=await this.liste('');try{await this.ruf('rmdir',{path:'dat',recursive:true})}catch(e){}for(var n in L)await this.weg(n);
    if(Object.keys(await this.liste('dat')).length)throw new Error('Ordner nicht leer')}
};

/* ---------- Die Kopie der Datensätze und Konten ----------
   stand: 'aus' (kein Ordner), 'pruefen' (Start: Änderungen sammeln), 'an' (Änderungen anhängen), 'neu' (ganzer Stand nötig) */
var KOP={stand:'pruefen',n:0,gen:0,gr:0,basis:0,q:Promise.resolve(),warte:[],MAX:6e6,plan:null,geholt:null,n0:0,
  /* gleich nach dem Öffnen der Datenbank */
  start:async function(){this.lsLeer=lsGet('davidsapp.da')!=='1';lsSet('davidsapp.da','1');var k=DB.ram.get('kop'),leer=!DB.ram.has('auth2')&&!DB.ram.has('auth'),self=this;this.n=k?+k.n||0:0;
    if(!NAT.da()){this.stand='aus';try{navigator.storage.persist().then(function(x){DB.fest=x},function(){})}catch(e){}return}
    if(leer){if(!this.lsLeer)kopSeite(true);   /* das Gerät war schon in Gebrauch: nicht kurz «noch leer» zeigen */
      if(!(await NAT.start())){this.stand='aus';kopSeite(false);return}
      if(lsGet('davidsapp.kopWeg')==='1'){try{await NAT.leeren();localStorage.removeItem('davidsapp.kopWeg')}catch(e){console.warn(e)}this.stand='neu';kopSeite(false);return}
      try{this.geholt=await this.holen()}catch(e){kopSeite(false);dbSeite('zurückholen',e);await new Promise(function(){})}kopSeite(false)}   /* kein Platz? Dann sagt die App das, statt leer zu beginnen */
    if(lsGet('davidsapp.geholt'))leerSagen(0);
    this.lsLeer=false;this.n0=this.n;this.q=this.q.then(function(){return self.pruefen()}).catch(function(e){console.warn('Zweite Kopie',e);self.stand='neu';self.neuPlanen(60000)})},
  /* Stimmt die Kopie? Nur das Ende der Datei lesen */
  pruefen:async function(){if(!(await NAT.start())){this.stand='aus';this.warte=[];return}var st=null,L=await NAT.liste('');
    try{st=JSON.parse(TD.decode(await NAT.alles('stand.json')))}catch(e){}
    var p=st&&'k'+st.g+'.txt',g=p&&L[p];
    if(st&&g>=st.gr){var e=TD.decode(await NAT.lies(p,Math.max(0,g-60),60)),m=/\["n",(\d+)\]\n$/.exec(e);
      if(m&&+m[1]===this.n0&&this.stand==='pruefen'){this.gen=st.g;this.gr=g;this.basis=st.gr;this.stand='an';for(var x in L)if(/^k\d+\.txt$/.test(x)&&x!==p)await NAT.weg(x);
        if(this.warte.length)await this.leeren();if(this.gr>Math.max(this.MAX,this.basis*2.5)||Math.abs(Date.now()-(st.t||0))>7*864e5)this.neuPlanen(20000);KOD.planen(6000);return}}   /* jede Woche neu: So verschwindet Gelöschtes auch hier, und ein Fehler in der Datei bleibt nicht */
    for(var y in L){var z=/^k(\d+)\.txt$/.exec(y);if(z&&+z[1]>this.gen)this.gen=+z[1]}
    this.stand='neu';this.warte=[];this.neuPlanen(5000)},
  zeilen:function(ops,n){var s='';ops.forEach(function(o){var c=o.store==='meta'?'m':'c';if(o.clear)s+='["0","'+c+'"]\n';else if(o.del!=null)s+=JSON.stringify(['-'+c,o.del])+'\n';else if(o.put.k!=='kop')s+=JSON.stringify([c,o.put])+'\n'});return s+'["n",'+n+']\n'},
  /* nach jedem Schreiben in die Datenbank */
  dazu:function(ops,n){var self=this;if(this.stand==='aus')return;
    if(this.stand==='neu'&&!this.sammeln){this.neuPlanen(3000);return}
    if(ops.some(function(o){return o.clear})){this.stand='neu';this.warte=[];this.neuPlanen(400);return}   /* Wiederherstellen, neues Team: ganzer Stand */
    this.warte.push(this.zeilen(ops,n));if(this.stand!=='an'||this.gleich)return;
    this.gleich=true;this.q=this.q.then(function(){self.gleich=false;return self.stand==='an'?self.leeren():null})},
  leeren:async function(){try{while(this.warte.length&&this.stand==='an'){var s='',i=0;while(i<this.warte.length&&s.length<1e6)s+=this.warte[i++];
        var u=TE.encode(s);await NAT.schreib('k'+this.gen+'.txt',u,true);this.warte.splice(0,i);this.gr+=u.length}
      if(this.gr>Math.max(this.MAX,this.basis*2.5))this.neuPlanen(20000)}
    catch(e){console.warn('Zweite Kopie',e);this.stand='neu';this.warte=[];this.neuPlanen(300000)}},
  neuPlanen:function(ms){var self=this,wann=Date.now()+ms;if(this.plan&&this.plan.wann<=wann)return;if(this.plan)clearTimeout(this.plan.t);
    this.plan={wann:wann,t:setTimeout(function(){self.plan=null;self.q=self.q.then(function(){return self.neu()})},ms)}},
  /* ganzer Stand in eine neue Datei; was währenddessen dazukommt, folgt am Schluss */
  neu:async function(){if(!DB.ram.has('auth2')&&!DB.ram.has('auth')||!(await NAT.start()))return;if(this.stand==='an')await this.leeren();
    var self=this,war=this.stand==='an',g=this.gen+1,p='k'+g+'.txt',gr=0,s='["kopie",1]\n',n0=this.n,erst=true;if(LEER.p){this.neuPlanen(8000);return}await DB.lauf(function(){});var idb0=DB.idb,l0=LEER.n;this.sammeln=true;
    async function raus(){if(!s)return;var u=TE.encode(s);s='';await NAT.schreib(p,u,!erst);erst=false;gr+=u.length}
    try{s+=JSON.stringify(['l',kopMerker()])+'\n';(await DB.alles('meta')).forEach(function(r){if(r.k!=='kop')s+=JSON.stringify(['m',r])+'\n'});
      await DB.jeder('cases',async function(zz){for(var i=0;i<zz.length;i++){s+=JSON.stringify(['c',zz[i]])+'\n';if(s.length>1e6)await raus()}await warteMs(0)});
      if(!idb0||DB.idb!==idb0||LEER.p||LEER.n!==l0)throw new Error('Datenbank währenddessen geleert');   /* sonst ersetzte ein halber Stand die gute Kopie */
      s+='["ende"]\n["n",'+n0+']\n';await raus();var alt=this.gen;await NAT.schreib('stand.json',TE.encode(JSON.stringify({g:g,gr:gr,t:Date.now()})));
      this.gen=g;this.gr=this.basis=gr;this.stand='an';this.sammeln=false;try{localStorage.removeItem('davidsapp.kopWeg')}catch(e){}
      if(alt)await NAT.weg('k'+alt+'.txt');await this.leeren();KOD.planen(4000)}
    catch(e){console.warn('Zweite Kopie',e);this.sammeln=false;await NAT.weg(p);if(war){this.stand='an';await this.leeren()}else{this.stand='neu';this.warte=[]}this.neuPlanen(LEER.n!==l0||DB.idb!==idb0?8000:600000)}},
  /* eine Datei lesen: letzter Stand jedes Datensatzes */
  lesen:async function(p){var o={c:new Map(),m:new Map(),l:null,ende:false,n:0},rest='',dec=new TextDecoder();
    await NAT.alles(p,async function(u){rest+=dec.decode(u,{stream:true});var i,a=0;while((i=rest.indexOf('\n',a))>=0){var t=rest.slice(a,i);a=i+1;try{var z=JSON.parse(t)}catch(e){continue}   /* angefangene Zeile */
        if(z[0]==='c')o.c.set(z[1].id,z[1]);else if(z[0]==='m')o.m.set(z[1].k,z[1]);else if(z[0]==='-c')o.c.delete(z[1]);else if(z[0]==='-m')o.m.delete(z[1]);else if(z[0]==='0')o[z[1]].clear();else if(z[0]==='n')o.n=z[1];else if(z[0]==='l')o.l=z[1];else if(z[0]==='ende')o.ende=true}
      rest=rest.slice(a)});return o},
  /* Die Datenbank ist leer: alles aus der Kopie zurückholen. Die Konten kommen zuletzt; bricht es vorher ab, beginnt der nächste Start von vorn */
  holen:async function(){var L=await NAT.liste(''),K=Object.keys(L).filter(function(x){return /^k\d+\.txt$/.test(x)}).sort(function(a,b){return +b.slice(1,-4)-+a.slice(1,-4)}),o=null,i;if(!K.length)return null;
    kopSeite(true);try{
      for(i=0;i<K.length;i++){var r=await this.lesen(K[i]);if((r.m.has('auth2')||r.m.has('auth'))&&(!o||r.ende)){o=r;if(r.ende)break}}
      if(!o)return null;var F=Array.from(o.c.values()),a2=[];
      for(var v=0;v<3;v++){await DB.lauf(function(){});var idb0=DB.idb;for(i=0;i<F.length;i+=300)await DB.roh(F.slice(i,i+300).map(function(x){return {store:'cases',put:x}}));if(DB.idb===idb0)break}
      var f=await KOD.zeilen();this.n=o.n;o.m.forEach(function(x){a2.push({store:'meta',put:x})});a2.push({store:'meta',put:{k:'kop',n:o.n}});await DB.roh(a2);
      /* Auch die Merker sind weg (Ordner des Browsers gelöscht)? Dann ebenfalls zurück, und die App beginnt nochmals */
      if(this.lsLeer&&o.l&&typeof o.l==='object'){for(var k in o.l)if(/^(servicemappe|davidsapp)\./.test(k))lsSet(k,String(o.l[k]));location.reload();await new Promise(function(){})}
      lsSet('davidsapp.geholt','1');return {n:F.length,f:f}}
    finally{kopSeite(false)}},
  /* Gerät zurücksetzen: zuerst die Kopie, sonst käme das Gelöschte beim nächsten Start zurück */
  wegwerfen:async function(){if(!NAT.da())return;lsSet('davidsapp.kopWeg','1');clearTimeout(this.plan&&this.plan.t);this.plan=null;this.warte=[];
    if(this.stand!=='aus')this.stand='neu';var self=this;
    try{await mitFrist(this.q.then(async function(){if(!(await NAT.start()))return;await NAT.leeren();self.gr=self.basis=0;try{localStorage.removeItem('davidsapp.kopWeg')}catch(e){}}),15000)}catch(e){console.warn('Zweite Kopie',e)}}
};
/* Kennung, Name und Stand des Geräts: kleine Merker in localStorage */
function kopMerker(){var o={},n=0;try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i),v=localStorage.getItem(k);
    if(!/^(servicemappe|davidsapp)\./.test(k)||/^(servicemappe\.(entwurf|not|store|boot|cases)|davidsapp\.(kopWeg|geholt|leerAt|da))/.test(k)||v.length>20000||(n+=v.length)>200000)continue;o[k]=v}}catch(e){}return o}
/* Die Anmeldeseite erscheint erst, wenn die Datenbank offen ist: Vorher sähe das Gerät kurz leer aus, und ein schon getipptes Passwort ginge verloren */
var renderLockV232=renderLock;
renderLock=async function(){if(!DB.bereit)return;return renderLockV232.apply(this,arguments)};
function kopSeite(an){var d=document.getElementById('kopSeite');if(!an){if(d)d.remove();return}if(d||!document.body)return;d=document.createElement('div');d.id='kopSeite';d.setAttribute('role','status');
  d.style.cssText='position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482000;background:var(--bg,#fff);color:var(--ink,#111);display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-size:18px';
  d.textContent=uiWort('Daten werden zurückgeholt …');document.body.appendChild(d)}

/* ---------- Fotos und Dateien im Ordner ----------
   Erste Zeile: Angaben, dann Zufallswert (12 Bytes) und Inhalt. m.o: 1 = Kopie im Ordner, 2 = nur noch im Ordner; m.g: Grösse der Datei */
var KOD={laeuft:false,noch:false,t:null,wieder:{},TAG:864e5,
  legen:async function(z,m){var k=TE.encode(JSON.stringify({h:m.h,k:z.k,n:m.n,l:m.l,s:m.s,t:m.t})+'\n'),ct=new Uint8Array(z.ct),u=new Uint8Array(k.length+12+ct.length);u.set(k);u.set(new Uint8Array(z.iv),k.length);u.set(ct,k.length+12);
    await NAT.schreib('dat/'+m.h,u);return u.length},
  auf:function(u,h){var i=u?u.indexOf(10):-1;if(i<0||i>2000)return null;var k;try{k=JSON.parse(TD.decode(u.subarray(0,i)))}catch(e){return null}if(k.h!==h)return null;k.i=i+1;return k},
  holen:async function(h){if(!(await NAT.start()))return null;var u=await NAT.alles('dat/'+h),k=this.auf(u,h);if(!k||u.length-k.i-12!==k.n+16)return null;return {h:h,k:k.k,iv:u.slice(k.i,k.i+12),ct:u.slice(k.i+12).buffer}},
  weg:async function(h){if(NAT.ok)await NAT.weg('dat/'+h)},
  planen:function(ms){var self=this;if(KOP.stand!=='an'||!DAT.an)return;clearTimeout(this.t);this.t=setTimeout(function(){self.lauf()},ms||1500)},
  /* Neues in den Ordner kopieren, danach Älteres aus der Datenbank nehmen */
  lauf:async function(){if(this.laeuft){this.noch=true;return}if(KOP.stand!=='an'||!DAT.an||lsGet('servicemappe.datNeu')==='1')return;this.laeuft=true;try{var L=Array.from(DAT.da.values()),i,m,z,j=Date.now(),self=this;
      for(i=0;i<L.length&&DAT.an;i++){m=L[i];if(m.o||DAT.da.get(m.h)!==m)continue;z=await datDb(m.h);if(!z||z.ct2)continue;var g=await this.legen(z,m);if(DAT.da.get(m.h)===m)await datMerken(m.h,{o:1,g:g});await warteMs(3)}
      var A=L.filter(function(m){return m.o===1&&j-m.t>self.TAG});if(!A.length||!DAT.an)return;var da=await NAT.liste('dat');A=A.filter(function(m){if(DAT.da.get(m.h)!==m)return false;if(da[m.h]===m.g)return true;
        if(!self.wieder[m.h]){self.wieder[m.h]=1;m.o=0;self.noch=true}return false});   /* Datei fehlt oder ist unvollständig: nochmals schreiben */
      for(i=0;i<A.length&&DAT.an;i+=40){var T=A.slice(i,i+40);T.forEach(function(m){m.o=2});await DAT.lauf(function(idb){return dbSchreiben(idb,['d','m'],function(tx){T.forEach(function(m){tx.objectStore('d').delete(m.h);tx.objectStore('m').put(m)})})});await warteMs(20)}}
    catch(e){console.warn('Fotos im Ordner',e)}finally{this.laeuft=false;if(this.noch){this.noch=false;this.planen(800)}}},
  /* Verzeichnis der Fotos aus dem Ordner neu aufbauen */
  zeilen:async function(){var L=await NAT.liste('dat'),N=Object.keys(L).filter(function(h){return /^[\w-]{22}$/.test(h)}),R=[],n=0,self=this;
    async function eine(h){var k=self.auf(await NAT.lies('dat/'+h,0,400),h);if(k&&L[h]===k.i+12+k.n+16)R.push({h:k.h,n:k.n,l:k.l,s:k.s,t:k.t,o:2,g:L[h]})}
    for(var i=0;i<N.length;i+=16){await Promise.all(N.slice(i,i+16).map(eine));   /* nur die erste Zeile jeder Datei */
      if(R.length<200&&i+16<N.length)continue;var T=R;R=[];n+=T.length;await DAT.lauf(function(idb){return dbSchreiben(idb,['m'],function(tx){T.forEach(function(m){tx.objectStore('m').put(m)})})})}
    return n}
};

/* ---------- Die Datenbank wurde geleert, während die App offen ist ----------
   Angemeldet: Alles steht noch im Arbeitsspeicher und wird neu geschrieben. Gesperrt: aus der zweiten Kopie. */
var LEER={p:null,n:0};
function dbLeer(){if(LEER.p)return LEER.p;
  if(lsGet('davidsapp.da')!=='1'){location.reload();return}   /* Auch die Merker sind weg: Jemand hat die Browserdaten absichtlich gelöscht, dann bleibt es dabei */
  console.error('Die Datenbank wurde von aussen geleert');LEER.p=(async function(){
    var fehlt=0,offen=!!(Sec.key&&Auth.unlocked),mm=[];DAT.war=false;
    if(!offen){var g=null;if(KOP.stand!=='aus'){await KOP.q;try{g=await KOP.holen()}catch(e){dbSeite('zurückholen',e);return}}
      if(!g){DB.ram.clear();await storageHeartbeat();await renderLock();return}   /* keine Kopie: Die Anmeldeseite sagt, was zu tun ist */
      LEER.n++;leerSagen(0);return}
    DB.ram.forEach(function(r){mm.push({store:'meta',put:r})});if(mm.length)await DB.roh(mm);
    Local.q=Local.q.then(async function(){var L=Array.from(Store.cases.values());Hold.list().forEach(function(h){if(h.w)L.push(Hold.wrap(h))});
        for(var i=0;i<L.length&&Sec.key;i+=60){var Z=await Promise.all(L.slice(i,i+60).map(function(c){return Local.rec(c)}));await DB.roh(Z.map(function(z){return {store:'cases',put:z}}))}}).catch(function(e){console.error(e)});await Local.q;
      var M=Array.from(DAT.da.values()),P=[],j;for(j=0;j<M.length;j++){var m=M[j],s=DAT.merk.get(m.h);if(m.o){m.o=2;P.push(m)}else{DAT.da.delete(m.h);if(s!==undefined)await datAblegen(s,m.q==='srv'?{q:'srv'}:null);else{DAT.fehlt[m.h]=1;fehlt++}}}
      for(j=0;j<P.length;j+=200){var T=P.slice(j,j+200);await DAT.lauf(function(idb){return dbSchreiben(idb,['m'],function(tx){T.forEach(function(m){tx.objectStore('m').put(m)})})})}
    LEER.n++;leerSagen(fehlt)})().catch(function(e){console.error(e)}).then(function(){LEER.p=null});return LEER.p}
function leerSagen(fehlt){var oft=!fehlt&&Date.now()-(+lsGet('davidsapp.leerAt')||0)<4*36e5;   /* bleibt der Speicher knapp, kommt das alle halbe Stunde: höchstens alle vier Stunden sagen */
  var t='<h2>Speicher fast voll</h2><p>Weil der Speicher dieses Geräts fast voll ist, hat das System die Daten der App gelöscht. Die App hat sie zurückgeholt.</p>'+(fehlt?'<p>Einige Fotos fehlen noch. Die App holt sie beim nächsten Abgleich, falls ein anderes Gerät oder dein Webspace sie hat.</p>':'')+
    '<p><b>Bitte Platz schaffen, zum Beispiel alte Videos oder Apps löschen, und danach ein Backup machen.</b></p><div class="foot"><button class="btn primary" data-act="dlg-close">Verstanden</button></div>';
  (function zeigen(n){if(!Auth.unlocked||document.querySelector('#scrim')){if(n<400)setTimeout(function(){zeigen(n+1)},1500);return}if(!oft){openDialog(t);lsSet('davidsapp.leerAt',String(Date.now()))}try{localStorage.removeItem('davidsapp.geholt')}catch(e){}try{audit('Das System hatte die Daten der App gelöscht (Speicher fast voll). Die App hat sie zurückgeholt.')}catch(e){}})(0)}
/* Hinweise, wo die zweite Kopie fehlt oder nicht ganz schützt: im Browser, und wenn diese Version nur als Update in einer älteren App läuft (leert
   das System die Datenbank bei geschlossener App, beginnt die ältere App, und die kennt die Kopie noch nicht) */
function kopAlt(){try{var b=bootInfo();return NAT.da()&&(KOP.stand==='aus'||(b.from==='store'&&b.fileBuild<353))?'Die installierte App ist älter als diese Version. Bitte einmal neu herunterladen und installieren: Erst dann schützt die zweite Kopie die Daten ganz.':''}catch(e){return ''}}
var admGerHTMLV232k=admGerHTML,bootCardHTMLV232=bootCardHTML;
bootCardHTML=function(){var h=bootCardHTMLV232.apply(this,arguments),t=kopAlt();return t?h+'<p class="hint kophint" style="margin:10px 0 0">'+t+'</p>':h};
admGerHTML=function(){var h=admGerHTMLV232k.apply(this,arguments),t=kopAlt()||(KOP.stand!=='aus'||DB.ohne||DB.fest?'':'Ist der Speicher fast voll, darf der Browser die Daten der App löschen. Sicherer ist die App für Windows, Mac oder Android.');
  if(!t)return h;try{var d=document.createElement('div');d.innerHTML=h;var k=d.querySelector('.agcard');if(k){var p=document.createElement('p');p.className='hint kophint';p.style.margin='10px 0 0';p.textContent=t;k.appendChild(p)}return d.innerHTML}catch(e){return h}};

