/* ---------- Versionsschutz: Abgleich zwischen Geräten mit verschiedenen App-Versionen ----------
   Neue Versionen werden Gerät für Gerät installiert. Darum laufen im Team zeitweise verschiedene Versionen.
   Damit dabei nichts verloren geht und nichts fälschlich als Fälschung gilt, gelten diese Regeln:
   1. Die Abgleich-Hülle (Paketkopf SQS, Schlüssel aus dem Teamschlüssel, AES-GCM, komprimiertes JSON) ist eingefroren
      (PROTO_NR). Spätere Versionen dürfen sie nur erweitern (neue Felder im JSON), nie ändern. Der Selbsttest prüft das bei
      jedem Start mit eingebauten Mustern (GOLD). Ein Paket in einem neueren Format wird erkannt und nicht als „beschädigt“ gemeldet.
   2. Datensätze einer Art, die diese Version nicht kennt (KINDS), werden nicht verworfen, sondern zurückgestellt (Hold):
      verschlüsselt gespeichert, an andere Geräte weitergegeben und nach dem Update automatisch übernommen (mit voller Prüfung).
   3. Unterschriften in einem neueren Format (acv > CANON_NR) werden ebenfalls zurückgestellt, nicht als Fälschung gemeldet.
   4. Jedes Paket nennt Build, Version und die bekannten Datenarten des Absenders. Wird ein Partner aktualisiert, sendet dieses
      Gerät ihm die Arten, die er vorher nicht kannte, beim nächsten Versand nochmals (Nachsenden). Alles ist idempotent.
   Für neue Versionen: Neue Datenart in KINDS eintragen. Änderung an canonUser, canonKunde, canonSet, canonFg, canonDel,
   ADMIN_SET oder KFIELDS: CANON_NR erhöhen, die alte Prüfung behalten und neu mit acv unterschreiben. Hülle: nur erweitern.
   Ereignisse stehen im versteckten Kompatibilitätsprotokoll des Geräts (nicht im Admin sichtbar). Der Selbsttest läuft bei jedem
   Start nach der Anmeldung automatisch; nur bei einem Fehler erscheint eine Meldung im Admin (Compat.notifs). */
var PROTO_NR=2;            /* Abgleich-Hülle (eingefroren) */
var PAYLOAD_NR=2;          /* Aufbau des JSON-Inhalts */
var CANON_NR=1;            /* Format der Admin-Unterschriften */
var COMPAT_FIRST='1.24';   /* erste Version mit Versionsschutz: Geräte ohne Versionsangabe sind älter */
var LEGACY_KINDS=['kunde','auftrag','einsatz','settings','katalog','benutzer','uebersicht','vorlagen','protokoll','kontakt','mailout','spese','zeiterf','feiertage','infopdf','standard','praef','schulung','vertrag','terminereignis'];
var GOLD={raw:'AwoRGB8mLTQ7QklQV15lbHN6gYiPlp2kq7K5wMfO1dw=',p1:'U1FTMQFN14oVB84fAouEPqLh7T4X+ulInm0YI3pv7LIwTtBvJqVJJgJ7TdWCVluBnfEGikydGYiwouMDr96NZftl7KBD1XA3tjUAbQ63OaTSUUEztIVdo5S0+g1FFecpJC7ecb4+A1UiLXHLV9vw9ENKlMi0jZZZ09xfn/KKB1W322W5xxxhsfw/g9wk3foEHiiG7NpwBpDXCKgxOQLVB9jY3XxS7eCwCEVdbkfq6ybzoOwk06LVBIZyt4Nc6OrUt62k11sv6Rkh2uo4Jj6suPXyJfjhIf8asG7HvKug2O/kBcCjSHEOqqs9ye3fqFwQv7pvzFlq63sW',p2:'U1FTMgEAfXsidCI6InNlbGZ0ZXN0LXRlYW0iLCJwIjp7IngiOiJhIiwieSI6ImIifSwicyI6MSwiZGV2Ijp7ImlkIjoiZHNlbGZ0ZXN0IiwibmFtZSI6IlNlbGJzdHRlc3QifSwidSI6eyJpZCI6InUxIiwibmFtZSI6IkFkbWluIn19wzLA94Xwzk6CX7KXZBvpUAH5AHmaTG6jNif7Mhipd/PZ5H0Czxdm9oyonHmNrlYuhvuojVAFcs3xrOzo5p0l3XZUqu/A//HBxaROH+BMj1p9UhI6701S3GuZ1bH4KPQI+h3WGS3JgOayAGLqanxMhgAHxBFkTnLdW+6TQrjPjGq2PgROupzvv10DERgJcgNjAhZSgwc5w8EOwcx+xTklYVIwsxtXCxfAVzV3SeuBVmzvAXBadXh8hlk/TTvrzXCdmc4KMbqkoJKzslG7JUf7hdBMJrrahWp3PwxjDn8FJgqqa5YitAh0kcghqnRKTZFAasPCeA=='};
function canonNrOf(c){var f=c&&c.freigabe;return Math.max(parseInt(c&&c.acv,10)||1,parseInt(f&&f.cv,10)||1)}
var Hold={m:new Map(),
  reset:function(){this.m.clear()},
  size:function(){return this.m.size},
  recs:function(){var a=[];this.m.forEach(function(h){a.push(h.rec)});return a},
  list:function(){var a=[];this.m.forEach(function(h){a.push(h)});return a},
  /* Nur plausible Datensätze zurückstellen (Art als einfacher Name, ID vorhanden) */
  accept:function(d,why){
    if(!d||typeof d.id!=='string'||!d.id||d.id.length>90)return false;
    if(typeof d.kind!=='string'||!/^[a-z][a-z0-9_]{0,30}$/i.test(d.kind))return false;
    return this.put(d,why)?'hold':false},
  put:function(d,why){
    var cur=this.m.get(d.id);
    if(cur&&(cur.rec.updatedAt||0)>=(d.updatedAt||0))return false;
    var cx=(typeof MERGE_CTX!=='undefined'&&MERGE_CTX)||{};
    var h={rec:clone(d),why:why||'kind',from:String(cx.dev||'').slice(0,40),b:+cx.b||0,at:Date.now(),w:1};
    this.m.set(d.id,h);this.save(h);
    if(cx.hk)cx.hk[d.kind]=(cx.hk[d.kind]||0)+1;
    return true},
  wrap:function(h){return {id:'hold:'+h.rec.id,kind:'_hold',rec:h.rec,why:h.why,from:h.from,b:h.b,at:h.at}},
  save:function(h){Local.put(this.wrap(h))},
  load:function(w){if(!w||!w.rec||typeof w.rec.id!=='string')return;this.m.set(w.rec.id,{rec:w.rec,why:w.why||'kind',from:w.from||'',b:+w.b||0,at:+w.at||0,w:1})},
  /* Zeile in der Datenbank mit unbekannter Art (z. B. nach Rückkehr zu einer älteren Version): nur im Speicher merken */
  mem:function(r){if(!r||typeof r.id!=='string'||this.m.has(r.id))return;this.m.set(r.id,{rec:r,why:'kind',from:'',b:0,at:0,w:0})},
  drop:function(id){var h=this.m.get(id);if(!h)return;this.m.delete(id);
    if(h.w)Local.q=Local.q.then(function(){return DB.write([{store:'cases',del:'hold:'+id}])}).catch(function(e){console.error(e)})},
  dropKinds:function(kinds){var self=this,ids=[];this.m.forEach(function(h,id){if(kinds.indexOf(h.rec.kind)>=0)ids.push(id)});ids.forEach(function(id){self.drop(id)})},
  /* Ein neuerer Stand (oder ein Löschvermerk) ersetzt den zurückgestellten */
  supersede:function(c){var h=this.m.get(c.id);if(h&&(h.rec.updatedAt||0)<=(c.updatedAt||0))this.drop(c.id)},
  /* Zeilen für die Neuverschlüsselung beim Beitritt zu einem Team */
  rows:async function(key){var o=[],hs=this.list();for(var i=0;i<hs.length;i++){hs[i].w=1;o.push(await Local.rec(this.wrap(hs[i]),key))}return o},
  /* Zurückgestellte Datensätze, die diese Version jetzt versteht, regulär einpflegen (mit voller Prüfung) */
  replay:async function(){
    var self=this,ids=[];this.m.forEach(function(h,id){if(Compat.understands(h.rec))ids.push(id)});
    var n=0,bad=0;
    for(var i=0;i<ids.length;i++){
      var h=this.m.get(ids[i]);if(!h)continue;
      this.drop(ids[i]);
      var old=MERGE_CTX;MERGE_CTX={dev:h.from||'zurückgestellt',bad:0,b:h.b};
      var r=false,fail=false;try{r=await mergeIncoming(h.rec)}catch(e){fail=true;console.error(e)}
      bad+=MERGE_CTX.bad;MERGE_CTX=old;
      if(fail){this.m.set(h.rec.id,h);h.w=1;this.save(h);continue}   /* unerwarteter Fehler: bleibt zurückgestellt, nächster Versuch beim nächsten Start */
      if(r&&r!=='hold')n++;
    }
    if(n){try{await usersToMeta()}catch(e){}try{scheduleRefresh()}catch(e){}}
    return {n:n,total:ids.length,bad:bad}}
};
var Compat={
  LOG:'servicemappe.compatLog',
  kinds:function(){return Object.keys(KINDS)},
  understands:function(r){return !!(r&&(KINDS[r.kind]||SCHEMA[r.type]||r.deleted)&&canonNrOf(r)<=CANON_NR)},
  /* Verstecktes Protokoll (nur auf diesem Gerät, die letzten 150 Ereignisse) */
  log:function(k,t){try{var l=this.logList(),x=l[l.length-1],now=Date.now();t=String(t).slice(0,300);if(x&&x.t===t&&x.k===(k||'info')&&now-x.at<3600000)return;l.push({at:now,k:k||'info',t:t});lsSet(this.LOG,JSON.stringify(l.slice(-150)))}catch(e){}},
  logList:function(){try{var l=JSON.parse(lsGet(this.LOG)||'[]');return Array.isArray(l)?l:[]}catch(e){return []}},
  logClear:function(){try{localStorage.removeItem(this.LOG)}catch(e){}},
  verText:function(e){return e&&e.b?(e.ver?e.ver:'Build '+e.b):''},
  /* Was wir über das andere Gerät aus seinem Paket lernen: Version, bekannte Datenarten. Läuft vor SyncLog.add. */
  peerSeen:function(d){
    var dv=d&&d.dev;if(!dv||!dv.id||dv.id===Dev.id())return null;
    var l=SyncLog.get(),prev=l[dv.id],e=prev||{};
    var nb=Math.max(0,parseInt(dv.b,10)||0),ver=String(dv.ver||'').slice(0,12);
    var kn=Array.isArray(d.kn)?d.kn.filter(function(k){return typeof k==='string'&&k.length<40}).slice(0,200):null;
    var oldK=Array.isArray(e.kn)?e.kn:LEGACY_KINDS,oldB=+e.b||0,newK=[];
    if(kn&&prev&&prev.tx)newK=kn.filter(function(k){return oldK.indexOf(k)<0});
    var nm=String(dv.name||e.name||'Gerät').slice(0,40);
    var info={b:nb,ver:ver,legacy:!nb,newer:nb>APP_BUILD_NR,older:nb<APP_BUILD_NR,newK:newK,name:nm};
    e.name=nm;e.b=nb;e.ver=ver;
    if(kn)e.kn=kn;else delete e.kn;
    l[dv.id]=e;lsSet('servicemappe.syncLog',JSON.stringify(l));
    if(prev&&nb&&oldB&&nb!==oldB)this.log('info','Gerät „'+nm+'“: Version '+(ver||('Build '+nb))+' (vorher Build '+oldB+')');
    if(newK.length){
      var R=this.resendGet(),cur=R[dv.id]||[];newK.forEach(function(k){if(cur.indexOf(k)<0)cur.push(k)});R[dv.id]=cur;this.resendSet(R);
      this.log('info','Gerät „'+nm+'“ kennt jetzt neue Datenarten ('+newK.join(', ')+'). Beim nächsten Versand werden sie nochmals mitgesendet.');
    }
    return info},
  /* Nach dem Einlesen eines Pakets: Zusammenfassung ins versteckte Protokoll */
  afterRx:function(d,info,held,hk){
    var nm=(info&&info.name)||(d.dev&&d.dev.name)||'Gerät';
    if(held){var parts=Object.keys(hk||{}).map(function(k){return k+' ×'+hk[k]}).join(', ');
      this.log('warn','Von „'+nm+'“ (Build '+((info&&info.b)||'älter als '+COMPAT_FIRST)+'): '+held+(held===1?' Datensatz':' Datensätze')+' zurückgestellt'+(parts?' ('+parts+')':'')+'. Übernahme nach dem Update dieses Geräts.')}
    if(info&&info.newer)this.log('info','Gerät „'+nm+'“ hat eine neuere Version ('+(info.ver||('Build '+info.b))+'). Dieses Gerät sollte aktualisiert werden.')},
  /* Nachsenden: Datenarten, die ein Partner früher nicht kannte, gehen beim nächsten Versand nochmals mit */
  resendGet:function(){try{var o=JSON.parse(lsGet('servicemappe.resend')||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return {}}},
  resendSet:function(o){lsSet('servicemappe.resend',JSON.stringify(o))},
  resendKinds:function(id){var a=this.resendGet()[id];return Array.isArray(a)?a.slice():[]},
  resendDone:function(id,kinds){if(!id||!kinds||!kinds.length)return;var o=this.resendGet(),a=(o[id]||[]).filter(function(k){return kinds.indexOf(k)<0});if(a.length)o[id]=a;else delete o[id];this.resendSet(o)},
  /* Versionsmeldung: Hat dieses Gerät eine neue App-Version, soll das andere Gerät es erfahren, auch wenn es nichts Neues zu senden gibt.
     Nur so kann es nachsenden, was die alte Version nicht lesen konnte. */
  annKey:function(id){return 'servicemappe.ann.'+id},
  annNeeded:function(id){return !!(id&&SyncLog.get()[id]&&lsGet(this.annKey(id))!==String(APP_BUILD_NR))},
  annDone:function(id){if(id)lsSet(this.annKey(id),String(APP_BUILD_NR))},
  /* Hinweis unter „Senden an“ */
  targetHint:function(id){
    if(!id)return '';var e=SyncLog.get()[id];if(!e)return '';
    var nb=+e.b||0;
    if(nb>APP_BUILD_NR)return 'Dieses Gerät hat eine neuere Version ('+this.verText(e)+'). Der Abgleich funktioniert trotzdem. Bitte auch hier aktualisieren.';
    if(nb&&nb<APP_BUILD_NR)return 'Dieses Gerät hat noch Version '+this.verText(e)+'. Der Abgleich funktioniert trotzdem. Was seine Version noch nicht kennt, wird dort sicher zurückgestellt und nach dem Update automatisch übernommen.';
    if(e.b===0)return 'Dieses Gerät hat noch eine ältere Version (vor '+COMPAT_FIRST+'). Der Abgleich funktioniert trotzdem. Neue Datenarten (zum Beispiel der Lagerbestand) kommen dort erst nach dem Update an und werden dann automatisch nachgesendet.';
    return ''},
  /* Anzeige im Ergebnis-Dialog nach dem Einlesen */
  resultHTML:function(r){
    var h='',i=r.info;
    if(r.held)h+='<div class="note gold" style="margin:0 0 10px"><b>'+r.held+(r.held===1?' Datensatz stammt':' Datensätze stammen')+' aus einer neueren App-Version.</b> '+(r.held===1?'Er ist':'Sie sind')+' sicher gespeichert und '+(r.held===1?'wird':'werden')+' nach dem Update dieses Geräts automatisch übernommen. <button class="linkbtn inline" data-act="app-upd">Neue Version installieren</button></div>';
    if(i&&i.newer)h+='<div class="note gold" style="margin:0 0 10px">Das andere Gerät hat eine neuere Version ('+esc(i.ver||('Build '+i.b))+'). Bitte dieses Gerät auch aktualisieren. <button class="linkbtn inline" data-act="app-upd">Neue Version installieren</button></div>';
    else if(i&&i.older)h+='<p class="hint">Das andere Gerät hat noch '+(i.b?'Version '+esc(i.ver||('Build '+i.b)):'eine Version vor '+COMPAT_FIRST)+'. Der Abgleich funktioniert trotzdem. Neue Funktionen sind dort nach dessen Update da; fehlende Daten werden dann automatisch nachgesendet.</p>';
    return h},
  /* Selbsttest des eingefrorenen Abgleich-Formats mit eingebauten Mustern */
  selfState:function(){try{return JSON.parse(lsGet('servicemappe.compatSelf')||'null')}catch(e){return null}},
  selfTest:async function(){
    var steps=[],ok=true;
    function st(n,v,x){steps.push({n:n,ok:!!v,x:x||''});if(!v)ok=false}
    try{
      var k=await Sec.fromRaw(b64d(GOLD.raw));
      st('Schlüsselableitung',!!(k&&k.expKey));
      var g1=await QRS.parse(b64d(GOLD.p1),k.expKey);
      st('Muster SQS1',g1&&g1.d&&g1.d.v===2&&g1.d.cases.length===1&&g1.d.cases[0].id==='selftest'&&g1.d.cases[0].t==='Grüsse €'&&g1.L.hand===null);
      var g2=await QRS.parse(b64d(GOLD.p2),k.expKey);
      st('Muster SQS2 mit Teamübergabe',g2&&g2.d&&g2.d.cases[0].id==='selftest'&&g2.L.hand&&g2.L.hand.t==='selftest-team');
      var pay={v:PAYLOAD_NR,t:1,dev:{id:'x',name:'y'},cases:[{id:'a',kind:'kunde',updatedAt:5,n:'ä'}],kn:['kunde']};
      var by=await QRS.build(pay,k.expKey,null),rt=await QRS.parse(by,k.expKey);
      st('Hin und zurück',rt.d.cases[0].n==='ä'&&rt.d.kn[0]==='kunde');
      var bad=false;try{await QRS.parse(by,(await Sec.fromRaw(new Uint8Array(32).fill(7))).expKey)}catch(e){bad=!!e&&e.message==='key'}
      st('Falscher Schlüssel wird abgelehnt',bad);
      var neu=false;try{var b2=by.slice();b2[3]=0x35;await QRS.parse(b2,k.expKey)}catch(e){neu=!!e&&e.message==='neu'}
      st('Neueres Paketformat wird erkannt',neu);
    }catch(e){st('Unerwarteter Fehler',false,String((e&&e.message)||e))}
    var r={at:Date.now(),ok:ok,build:APP_BUILD_NR,steps:steps};
    try{lsSet('servicemappe.compatSelf',JSON.stringify(r))}catch(e){}
    return r},
  /* Nach jeder Anmeldung: Update erkennen, Zurückgestelltes prüfen, Selbsttest */
  boot:async function(){
    try{
      var last=+lsGet('servicemappe.lastBuild')||0;
      if(last!==APP_BUILD_NR){
        lsSet('servicemappe.lastBuild',String(APP_BUILD_NR));
        this.log('info',last?'Update erkannt: Build '+last+' → '+APP_BUILD_NR+' (Version '+APP_VERSION+')':'Version '+APP_VERSION+' (Build '+APP_BUILD_NR+') gestartet, Versionsschutz aktiv');
      }
      var r=await Hold.replay();
      if(r.total)this.log(r.bad?'warn':'info','Zurückgestellte Datensätze geprüft: '+r.n+' übernommen'+(r.bad?', '+r.bad+' zurückgewiesen':'')+'.');
      var s=await this.selfTest(),sb=+lsGet('servicemappe.compatSelfBuild')||0;
      if(!s.ok)this.log('err','Selbsttest des Abgleich-Formats fehlgeschlagen: '+s.steps.filter(function(x){return !x.ok}).map(function(x){return x.n}).join(', '));
      else if(sb!==APP_BUILD_NR){this.log('info','Selbsttest des Abgleich-Formats bestanden');lsSet('servicemappe.compatSelfBuild',String(APP_BUILD_NR))}
    }catch(e){console.error(e)}},
  /* Meldungen für den Admin */
  notifs:function(){
    var o=[],s=this.selfState();
    if(s&&s.ok===false)o.push({lvl:'rot',t:'Die App hat sich beim Start automatisch geprüft und dabei einen Fehler im Abgleich gefunden. Bitte die App-Datei neu installieren, sonst ist der Abgleich zwischen den Geräten nicht sicher.',act:'app-upd',btn:'App neu installieren'});
    if(Hold.size())o.push({lvl:'gelb',t:Hold.size()+(Hold.size()===1?' Datensatz':' Datensätze')+' aus einer neueren App-Version '+(Hold.size()===1?'ist':'sind')+' zurückgestellt und '+(Hold.size()===1?'wird':'werden')+' nach dem Update automatisch übernommen.',act:'app-upd',btn:'Neue Version installieren'});
    var now=Date.now(),self=this;
    var need=SyncLog.list().filter(function(e){return now-(e.last||0)<=60*86400000&&self.annNeeded(e.id)});
    if(need.length)o.push({lvl:'info',t:need.length===1?'Nach dem Update bitte einmal mit dem Gerät „'+need[0].name+'“ abgleichen, auch wenn es nichts Neues gibt. So erfährt es von der neuen Version und sendet nach, was fehlt.':'Nach dem Update bitte einmal mit den Geräten „'+need.map(function(e){return e.name}).join(', ')+'“ abgleichen, auch wenn es nichts Neues gibt. So erfahren sie von der neuen Version und senden nach, was fehlt.',act:'sync',btn:'Abgleichen'});
    SyncLog.list().forEach(function(e){
      if(!e.b||now-(e.last||0)>60*86400000)return;
      if(e.b>APP_BUILD_NR)o.push({lvl:'gelb',t:'Gerät „'+e.name+'“ hat eine neuere Version ('+self.verText(e)+'). Dieses Gerät bitte auch aktualisieren.',act:'app-upd',btn:'Neue Version installieren'});
      else if(e.b<APP_BUILD_NR)o.push({lvl:'info',t:'Gerät „'+e.name+'“ hat noch Version '+self.verText(e)+' (Update ausstehend). Der Abgleich funktioniert trotzdem.'})});
    return o}
};
/* Prüfung jedes Datensatzes, der von einem anderen Gerät kommt. false = ganz zurückweisen.
   Bei Kunden und Einstellungen werden nur die geschützten Felder zurückgewiesen, der Rest wird übernommen. */
var MERGE_CTX={dev:'',bad:0};
async function secCheck(c,l){
  if(canonNrOf(c)>CANON_NR)return 'hold';   /* Unterschrift-Format einer neueren Version: hier nicht prüfbar, also zurückstellen statt ablehnen */
  if(!ASig.pub)return true;
  var kind=c.kind||(l&&l.kind)||'';
  if(c.deleted){
    if(['auftrag','kunde','benutzer'].indexOf(kind)>=0&&!(l&&l.deleted)&&!(await ASig.verify(canonDel(c),c.asig))){secReject('Löschung ohne gültige Admin-Unterschrift ('+(kind==='auftrag'?'Auftrag':kind==='kunde'?'Kunde':'Benutzer')+')');return false}
    return true;
  }
  if(kind==='benutzer'){
    var need=!l||l.deleted||canonUser(l)!==canonUser(c);
    if(need&&!(await ASig.verify(canonUser(c),c.asig))){secReject('Benutzerkonto „'+(c.name||'?')+'“ ohne gültige Admin-Unterschrift');return false}
    if(c.role==='admin'&&(!c.apub||!ASig.pubJ||c.apub.x!==ASig.pubJ.x||c.apub.y!==ASig.pubJ.y)){secReject('Admin-Konto mit fremdem Schlüssel');return false}
    return true;
  }
  if(kind==='auftrag'){
    var fg=c.freigabe,lf=l&&l.freigabe;
    if(fg&&(fg.st==='ok'||fg.st==='abgelehnt')&&JSON.stringify(fg)!==JSON.stringify(lf||null)&&!(await ASig.verify(canonFg(c),fg.sig))){c.freigabe=lf||null;secReject('Freigabe eines Auftrags ohne gültige Admin-Unterschrift')}
    return true;
  }
  if(kind==='settings'&&l&&!l.deleted&&canonSet(l)!==canonSet(c)){
    if((l.asig||c.asig)&&!(await ASig.verify(canonSet(c),c.asig))){c.v=c.v||{};var lv=l.v||{};ADMIN_SET.forEach(function(k){if(lv[k]==null)delete c.v[k];else c.v[k]=lv[k]});c.asig=l.asig;secReject('Änderung an MWST oder Absender ohne Admin-Unterschrift')}
    return true;
  }
  return true;
}
function secReject(t){MERGE_CTX.bad++;Alarm.add(t,MERGE_CTX.dev)}
/* Rote Warnung: bleibt sichtbar, bis der Admin sie bestätigt */
var Alarm={
  list:function(){try{return JSON.parse(lsGet('servicemappe.alarm')||'[]')||[]}catch(e){return []}},
  add:function(t,dev){var l=this.list();l.push({at:Date.now(),t:t,dev:dev||''});lsSet('servicemappe.alarm',JSON.stringify(l.slice(-60)));try{audit('SICHERHEITSWARNUNG: '+t+(dev?' (von Gerät „'+dev+'“)':''))}catch(e){}this.render()},
  clear:function(){try{localStorage.removeItem('servicemappe.alarm')}catch(e){}this.render()},
  render:function(){
    var bar=document.getElementById('alarmBar'),l=this.list();
    if(!l.length||!Auth.unlocked){if(bar)bar.remove();return}
    var last=l[l.length-1],devs={};l.forEach(function(x){if(x.dev)devs[x.dev]=1});var dn=Object.keys(devs);
    if(!bar){bar=document.createElement('div');bar.id='alarmBar';bar.className='alarm';bar.setAttribute('role','alert');document.body.appendChild(bar)}
    bar.innerHTML='<span class="alarm-ic" aria-hidden="true">!</span><div class="alarm-t"><b>⚠ ACHTUNG: Die Version '+(dn.length?'auf '+esc(dn.map(function(d){return '„'+d+'“'}).join(', ')):'eines anderen Geräts')+' ist beschädigt oder verändert und lässt sich nicht synchronisieren!</b>'+
      '<span>'+l.length+(l.length===1?' ungültiger Eintrag wurde':' ungültige Einträge wurden')+' zurückgewiesen. Zuletzt: '+esc(last.t)+' ('+esc(fmtStamp(last.at))+'). Bitte sofort den Admin informieren und mit diesem Gerät nicht mehr abgleichen.</span></div>'+
      '<button type="button" class="btn" data-act="alarm-show">Details</button>';
  },
  dialog:function(){var l=this.list().slice().reverse();
    openDialog('<h2 class="alarm-h">⚠ Sicherheitswarnung</h2><p>'+uiSatz('Beim Abgleich kamen Daten an, die eine gültige Admin-Unterschrift bräuchten, aber keine haben. Das passiert nur, wenn die App auf dem anderen Gerät verändert wurde oder die Daten beschädigt sind. Die betroffenen Einträge wurden *nicht* übernommen; deine Daten auf diesem Gerät sind unverändert.')+'</p>'+
      '<ul class="warnlist">'+l.map(function(x){return '<li><b>'+esc(fmtStamp(x.at))+'</b> · '+esc(x.t)+(x.dev?' · Gerät „'+esc(x.dev)+'“':'')+'</li>'}).join('')+'</ul>'+
      '<p class="hint">Dieses Gerät nicht mehr abgleichen, der Admin prüft es.'+qh('Was tun: Das betroffene Gerät nicht mehr abgleichen. Der Admin prüft es, setzt es bei Bedarf zurück und richtet es per Einladung neu ein.')+'</p>'+
      '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button>'+(isAdmin()?'<button class="btn primary danger-fill" data-act="alarm-clear">Geprüft, Warnung entfernen</button>':'')+'</div>',{wide:true});
  }
};

['pointerdown','keydown','input'].forEach(function(t){document.addEventListener(t,function(){Auth.last=Date.now()},true)});
setInterval(function(){if(Auth.unlocked&&Date.now()-Auth.last>Auth.lockMin()*60000)lockApp('Automatisch gesperrt')},15000);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&Auth.unlocked&&Date.now()-Auth.last>Auth.lockMin()*60000)lockApp('Automatisch gesperrt')});


/* ---------- Unterschrift im Vollbild ---------- */
var Sig={who:null,strokes:[],curStroke:null,pid:null,r:0,W:0,H:0,px:0,py:0,pw:0,ph:0,
  open:function(who){
    var e=cur(),sc=SCHEMA[e.type],sg=e.signer||(e.signer={}),k=kundeOf(auftragOf(e));
    if(!sg.datum){sg.datum=todayISO();touch(e,{meta:true})}
    if(!sg.name&&k){sg.name=[k.vorname,k.nachname].filter(Boolean).join(' ')||k.firma||'';touch(e,{meta:true})}
    if(!sg.ort&&k&&k.ort){sg.ort=k.ort;touch(e,{meta:true})}
    this.who='kunde';this.strokes=[];this.curStroke=null;this.pid=null;
    $('#sigTitle').textContent='Unterschrift '+sc.sigLabel;
    $('#sigText').textContent=sigSatz(e,sc)+(e.schliesstAuftrag?' Mit diesem Servicegang ist der Auftrag abgeschlossen.':'');
    $('#sigCap').textContent=[sg.name,sg.ort,fmtDate(sg.datum)].filter(Boolean).join(', ')||'Name, Ort, Datum';
    $('#sigOverlay').classList.add('open');
    if(Math.min(window.innerWidth,window.innerHeight)<560){
      var de=document.documentElement,rq=de.requestFullscreen||de.webkitRequestFullscreen;
      if(rq&&!document.fullscreenElement){try{var pr=rq.call(de,{navigationUI:'hide'});if(pr&&pr.catch)pr.catch(function(){})}catch(e){}}
    }
    this.update();this.layout();
    var self=this;setTimeout(function(){self.layout()},300);
  },
  close:function(){$('#sigOverlay').classList.remove('open');this.who=null;
    if(document.fullscreenElement&&document.exitFullscreen){try{var x=document.exitFullscreen();if(x&&x.catch)x.catch(function(){})}catch(e){}}if(S.view==='einsatz'&&S.section==='unterschrift')renderSection(true)},
  update:function(){var has=this.strokes.length>0;$('#sigOk').disabled=!has;$('#sigPh').style.opacity=has?0:1},
  layout:function(){
    var ov=$('#sigOverlay');if(!ov.classList.contains('open'))return;
    var W=ov.clientWidth,H=ov.clientHeight,portrait=H>W;
    this.r=portrait?sigRot():sigRotL();this.portrait=portrait;this.W=W;this.H=H;
    var side=this.r===90||this.r===-90,Lw=side?H:W,Lh=side?W:H,L=$('#sigLayer');
    L.style.width=Lw+'px';L.style.height=Lh+'px';
    L.style.transform='translate(-50%,-50%) rotate('+this.r+'deg)';
    var compact=Math.min(Lw,Lh)<560;L.classList.toggle('compact',compact);
    var pc=getComputedStyle($('#saProbe')),ins={t:parseFloat(pc.paddingTop)||0,r:parseFloat(pc.paddingRight)||0,b:parseFloat(pc.paddingBottom)||0,l:parseFloat(pc.paddingLeft)||0},q;
    if(this.r===-90)q=[ins.l,ins.t,ins.r,ins.b];else if(this.r===90)q=[ins.r,ins.b,ins.l,ins.t];else if(this.r===180)q=[ins.b,ins.l,ins.t,ins.r];else q=[ins.t,ins.r,ins.b,ins.l];
    var by=compact?10:26,bx=compact?12:34;
    L.style.padding=(by+q[0])+'px '+(bx+q[1])+'px '+(by+q[2])+'px '+(bx+q[3])+'px';
    var pad=$('#sigPad');this.px=pad.offsetLeft;this.py=pad.offsetTop;this.pw=pad.offsetWidth;this.ph=pad.offsetHeight;
    var cv=$('#sigCanvas'),dpr=window.devicePixelRatio||1;
    cv.width=Math.round(this.pw*dpr);cv.height=Math.round(this.ph*dpr);
    this.redraw();
  },
  toPad:function(e){
    var rc=$('#sigOverlay').getBoundingClientRect(),x=e.clientX-rc.left,y=e.clientY-rc.top,u,v;
    if(this.r===90){u=y;v=this.W-x}else if(this.r===-90){u=this.H-y;v=x}else if(this.r===180){u=this.W-x;v=this.H-y}else{u=x;v=y}
    return {x:(u-this.px)/this.pw,y:(v-this.py)/this.ph,p:e.pressure&&e.pointerType==='pen'?e.pressure:0.5};
  },
  width:function(p,scale){return (1.7+p*2.1)*scale},
  drawSeg:function(ctx,a,b,scale,w,h){
    ctx.lineWidth=this.width((a.p+b.p)/2,scale);
    ctx.beginPath();ctx.moveTo(a.x*w,a.y*h);ctx.lineTo(b.x*w,b.y*h);ctx.stroke();
  },
  drawStroke:function(ctx,s,scale,w,h){
    ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#0B0B0B';ctx.fillStyle='#0B0B0B';
    if(s.length===1){ctx.beginPath();ctx.arc(s[0].x*w,s[0].y*h,this.width(s[0].p,scale)/2,0,Math.PI*2);ctx.fill();return}
    if(s.length===2){this.drawSeg(ctx,s[0],s[1],scale,w,h);return}
    ctx.lineWidth=this.width(0.5,scale);
    for(var i=1;i<s.length-1;i++){
      var p0=i===1?s[0]:{x:(s[i-1].x+s[i].x)/2,y:(s[i-1].y+s[i].y)/2};
      var p2={x:(s[i].x+s[i+1].x)/2,y:(s[i].y+s[i+1].y)/2};
      if(i===s.length-2)p2=s[i+1];
      ctx.lineWidth=this.width(s[i].p,scale);
      ctx.beginPath();ctx.moveTo(p0.x*w,p0.y*h);ctx.quadraticCurveTo(s[i].x*w,s[i].y*h,p2.x*w,p2.y*h);ctx.stroke();
    }
  },
  redraw:function(){
    var cv=$('#sigCanvas'),ctx=cv.getContext('2d'),dpr=window.devicePixelRatio||1;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
    var self=this;this.strokes.forEach(function(s){self.drawStroke(ctx,s,dpr,cv.width,cv.height)});
  },
  exportPng:function(){
    var k=Math.min(3,Math.max(1.2,1100/this.pw)),w=this.pw*k,h=this.ph*k;
    var minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;
    this.strokes.forEach(function(s){s.forEach(function(p){minX=Math.min(minX,p.x*w);maxX=Math.max(maxX,p.x*w);minY=Math.min(minY,p.y*h);maxY=Math.max(maxY,p.y*h)})});
    var m=8*k;minX=Math.max(0,minX-m);minY=Math.max(0,minY-m);maxX=Math.min(w,maxX+m);maxY=Math.min(h,maxY+m);
    var cw=Math.max(10,Math.round(maxX-minX)),ch=Math.max(10,Math.round(maxY-minY));
    var sc=Math.min(1,1000/cw),cv=document.createElement('canvas');cv.width=Math.round(cw*sc);cv.height=Math.round(ch*sc);
    var ctx=cv.getContext('2d');ctx.setTransform(sc,0,0,sc,-minX*sc,-minY*sc);
    var self=this;this.strokes.forEach(function(s){self.drawStroke(ctx,s,k,w,h)});
    return cv.toDataURL('image/png');
  }
};
(function(){
  var cv=$('#sigCanvas');
  cv.addEventListener('pointerdown',function(e){
    if(Sig.pid!==null)return;
    e.preventDefault();Sig.pid=e.pointerId;try{cv.setPointerCapture(e.pointerId)}catch(_){}
    Sig.curStroke=[Sig.toPad(e)];Sig.strokes.push(Sig.curStroke);Sig.redraw();Sig.update();
  });
  cv.addEventListener('pointermove',function(e){
    if(e.pointerId!==Sig.pid||!Sig.curStroke)return;
    e.preventDefault();
    var evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];if(!evs.length)evs=[e];
    var ctx=cv.getContext('2d'),dpr=window.devicePixelRatio||1;
    evs.forEach(function(ev){
      var p=Sig.toPad(ev),last=Sig.curStroke[Sig.curStroke.length-1];
      if(Math.abs(p.x-last.x)*Sig.pw+Math.abs(p.y-last.y)*Sig.ph<0.8)return;
      Sig.curStroke.push(p);
      ctx.setTransform(1,0,0,1,0,0);ctx.lineCap='round';ctx.strokeStyle='#0B0B0B';
      Sig.drawSeg(ctx,last,p,dpr,cv.width,cv.height);
    });
  });
  function end(e){if(e.pointerId!==Sig.pid)return;Sig.pid=null;Sig.curStroke=null;Sig.redraw()}
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  $('#sigOverlay').addEventListener('click',function(e){
    var b=e.target.closest('[data-sig]');if(!b)return;
    var a=b.dataset.sig;
    if(a==='cancel')Sig.close();
    else if(a==='clear'){Sig.strokes=[];Sig.redraw();Sig.update()}
    else if(a==='rotate'){var nx=(Sig.portrait?{'90':-90,'-90':0,'0':180,'180':90}:{'0':180,'180':90,'90':-90,'-90':0})[String(Sig.r)];lsSet(Sig.portrait?'servicemappe.sigRot':'servicemappe.sigRotL',String(nx));
      if(Sig.strokes.length){Sig.strokes=[];Sig.update();toast('Ansicht gedreht. Bitte neu unterschreiben.')}Sig.layout()}
    else if(a==='ok'&&Sig.strokes.length){
      var c=cur(),png=Sig.exportPng(),now=Date.now();
      var ko=false;try{ko=kostenOffen(c)}catch(x){}c.sig=c.sig||{};c.sig.kunde={png:png,at:now};if(ko)c.sig.kunde.kostenOffen=1;c.signer=c.signer||{};if(!c.signer.datumHand)c.signer.datum=todayISO();if(c.type==='SF')c.sig.kunde.satz=sigKv(c)?'kv':'arbeit';c.sig.changedAt=now;if(c.ohneSig)delete c.ohneSig;
      touch(c,{meta:true,now:true});Sig.close();renderRail();renderSection(true);renderCaseBar();
      toast('Unterschrift gespeichert');
    }
  });
  window.addEventListener('resize',function(){Sig.layout()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&Sig.who)Sig.close()});
})();


/* ---------- Abgleich ohne Netzwerk: QR-Codes oder verschlüsselte Datei (Quick Share) ----------
   Kein WLAN, kein Internet, kein Relay-Server nötig. Alles, was in der App gespeichert ist, wird abgeglichen:
   Kunden, Aufträge, Servicegänge, Dokumente, Unterlagen, Einstellungen, Katalog, Benutzer, Admin-Entscheide und Löschungen.
   Haben zwei Geräte denselben Datensatz geändert, führt miEntscheid beide Fassungen zusammen. Admin-Entscheide werden auf ihre Unterschrift geprüft (siehe secCheck). */
function indexList(){return Array.from(Store.cases.values()).map(function(c){return [c.id,c.updatedAt||0]})}
function validPng(s){return typeof s==='string'&&s.indexOf('data:image/png;base64,')===0}
async function mergeIncoming(d){
  if(!d||typeof d!=='object'||typeof d.id!=='string')return false;
  if(!(KINDS[d.kind]||SCHEMA[d.type]||d.deleted))return Hold.accept(d,'kind');   /* Datenart einer neueren Version: zurückstellen, nicht verwerfen */
  if(BIL_KINDS[d.kind]&&!d.deleted&&!bilSealedOk(d)&&Auth.user&&Auth.user.role!=='admin')return false;   /* Buchhaltung ohne Verschlüsselung nur auf Admin-Geräten */
  var l=Store.cases.get(d.id),c=clone(d),q=(MERGE_CTX&&MERGE_CTX.q)||'';miZeilen(c);
  /* eigene, noch nicht gespeicherte Eingabe zuerst festhalten: Sie zählt beim Zusammenführen mit */
  if(l&&(Local.timers[l.id]||Local.offen.has(l.id))){clearTimeout(Local.timers[l.id]);delete Local.timers[l.id];Local.put(l);await Local.q;l=Store.cases.get(d.id)}
  if(DAT_ORTE[c.kind]){await datAuslagern(c,{q:q});l=Store.cases.get(d.id)}
  var en=miEntscheid(l,c);if(en.art==='nein')return false;
  c=en.c;if(en.art==='neu'){q='';if(c.kind==='kunde'&&(c.mobil||c.festnetz))kTelSync(c)}   /* «tel» ist aus Handy und Festnetz abgeleitet */
  if(en.art==='ja'&&l&&!l.deleted&&l.createdBy){c.createdBy=l.createdBy;c.createdByName=l.createdByName;if(l.createdByKz)c.createdByKz=l.createdByKz;if(l.createdAt)c.createdAt=l.createdAt}
  if(!c.deleted&&(c.kind==='auftrag'||c.kind==='einsatz')){c.rxAt=Date.now();c.rxUpd=c.updatedAt;c.rxFrom=String((typeof MERGE_CTX!=='undefined'&&MERGE_CTX&&MERGE_CTX.dev)||'').slice(0,40)}
  var sc=await secCheck(c,l);
  if(sc==='hold')return Hold.accept(d,'canon');
  if(!sc)return false;
  if(c.kind==='einsatz'){c.f=c.f&&typeof c.f==='object'?c.f:{};c.rows=Array.isArray(c.rows)?c.rows:[];c.sig=c.sig&&typeof c.sig==='object'?c.sig:{};
    if(c.sig.kunde&&!validPng(c.sig.kunde.png))delete c.sig.kunde}
  /* während der Prüfung hier weitergearbeitet? Dann mit dem neuen Stand nochmals */
  if(Store.cases.get(d.id)!==l||(l&&Local.timers[l.id]))return mergeIncoming(d);
  if(l&&!l.deleted&&miArt(l)){var bis=await SPUR.text(l.id);if(Store.cases.get(d.id)!==l||Local.timers[l.id]||Local.offen.has(l.id))return mergeIncoming(d);if(bis)ERSETZT.set(l,bis)}
  Store.cases.set(c.id,c);LF.merke(c,q);Local.put(c);SPUR.setze(c.id,JSON.stringify(c));Hold.supersede(c);scheduleRefresh();if(BIL_KINDS[c.kind]&&BILK.k1)bilCacheSoon();
  if(en.konflikte&&en.konflikte.length)miNotiz(c,en.konflikte);
  if(c.kind==='benutzer')usersToMetaSoon();
  return true;
}
var refreshTimer=null;
function scheduleRefresh(){
  clearTimeout(refreshTimer);
  refreshTimer=setTimeout(function(){if(!Auth.unlocked)return;updateSyncBtns();refreshView();Alarm.render()},250);
}
/* Früher gab es eine Direktverbindung (WebRTC, Relay). Sie ist entfernt; diese Hülle bleibt für bestehende Aufrufe. */
var Peer={ready:false,push:function(){},close:function(){}};

/* QR-Code anzeigen */
function drawQR(box,text){
  if(!box)return;
  if(!window.qrcode){box.innerHTML='<p class="err">Das QR-Modul fehlt.</p>';return}
  var q=qrcode(0,'L');q.addData(text);q.make();
  var n=q.getModuleCount(),quiet=4,cells=n+quiet*2;
  var avail=Math.min(box.clientWidth||320,460),cell=Math.max(2,Math.floor(avail/cells)),px=cells*cell,dpr=window.devicePixelRatio||1;
  var cv=document.createElement('canvas');cv.width=cv.height=Math.round(px*dpr);cv.style.width=cv.style.height=px+'px';
  cv.setAttribute('role','img');cv.setAttribute('aria-label','QR-Code');
  var ctx=cv.getContext('2d');ctx.scale(dpr,dpr);ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,px,px);ctx.fillStyle='#000000';
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))ctx.fillRect((c+quiet)*cell,(r+quiet)*cell,cell,cell);
  box.innerHTML='';box.appendChild(cv);
}
/* QR-Code der Einladung: der normale Fotoapparat des Geräts wird geöffnet, der Code wird aus dem Foto gelesen (kein Live-Kamerabild). Angenommen werden nur Codes mit den erwarteten Präfixen. */
var Scan={resolve:null,pref:['SMPI2','SMPI1'],
  open:function(title,hint,pref){
    var self=this;
    if(this.resolve)this.cancel();
    this.pref=pref&&pref.length?pref:['SMPI2','SMPI1'];
    return new Promise(function(res){
      self.resolve=res;
      $('#scanTitle').textContent=title;$('#scanHint').textContent=hint;
      var pa=$('#scanPaste');if(pa)pa.value='';
      self.prev(null);
      var cb=$('#scanCam'),blocked=Cam.needsAsk();if(cb)cb.hidden=!blocked;
      self.msg(blocked?(Cam.st==='denied'?'Die Kamera ist gesperrt. „Kamera erlauben“ zeigt, was zu tun ist.':'Zuerst „Kamera erlauben“ antippen und die Frage bestätigen, dann „Fotoapparat öffnen“.'):'Fotoapparat öffnen, den QR-Code formatfüllend und scharf fotografieren.');
      $('#scanOverlay').classList.add('open');
      if(!blocked)self.start();
    });
  },
  ok:function(t){return this.pref.some(function(p){return String(t).indexOf(p)===0})},
  msg:function(t){var m=$('#scanMsg');if(m)m.textContent=t},
  /* öffnet direkt den Fotoapparat; sperrt der Browser das ohne Fingertipp, genügt der Knopf „Fotoapparat öffnen“ */
  start:function(){try{var f=$('#scanFile');if(f)f.click()}catch(e){}},
  fromFile:async function(file){var self=this;
    if(!file)return;
    this.prev(file);
    this.msg('Foto wird gelesen …');
    try{
      var bmp;
      try{bmp=await createImageBitmap(file)}catch(e){
        bmp=await new Promise(function(res,rej){var im=new Image();im.onload=function(){res(im)};im.onerror=rej;im.src=URL.createObjectURL(file)});
      }
      var txt=null;
      /* 1. Codeleser des Geräts, falls vorhanden (robuster als jsQR) */
      try{if('BarcodeDetector' in window){var fm=await BarcodeDetector.getSupportedFormats();if(fm.indexOf('qr_code')>=0){var rr=await new BarcodeDetector({formats:['qr_code']}).detect(bmp);if(rr&&rr[0]&&rr[0].rawValue)txt=rr[0].rawValue}}}catch(e){}
      /* 2. zxing (ab 2.28), 3. jsQR in mehreren Auflösungen */
      if(!txt)try{var zt=await qrCodes(bmp,function(t){return self.ok(t)});txt=zt.filter(function(t){return self.ok(t)})[0]||zt[0]||null}catch(e){}
      if(!txt&&window.jsQR){
        var W=bmp.width,H=bmp.height,sizes=[1400,900,2200,600,1800],cv=document.createElement('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true});
        for(var i=0;i<sizes.length&&!txt;i++){
          var sc=Math.min(1,sizes[i]/Math.max(W,H));cv.width=Math.round(W*sc);cv.height=Math.round(H*sc);
          ctx.drawImage(bmp,0,0,cv.width,cv.height);
          var img=ctx.getImageData(0,0,cv.width,cv.height),r=jsQR(img.data,img.width,img.height,{inversionAttempts:'attemptBoth'});
          if(r&&r.data)txt=r.data;
        }
      }
      if(!txt){this.msg('Kein Code erkannt. Den Code formatfüllend und scharf fotografieren, dann nochmals „Fotoapparat öffnen“.');return}
      if(this.ok(txt)){this.done(txt);return}
      this.msg('Das ist nicht der erwartete Code.');
    }catch(e){this.msg('Das Foto konnte nicht gelesen werden.')}
  },
  cam:function(){var self=this;Cam.ask().then(function(r){var b=$('#scanCam');
    if(r==='ok'){if(b)b.hidden=true;self.msg('Kamera ist erlaubt. Jetzt „Fotoapparat öffnen“ antippen.')}
    else if(r==='gesperrt')self.msg('Die Kamera ist gesperrt. „Kamera erlauben“ zeigt, was zu tun ist. „Fotoapparat öffnen“ versucht es trotzdem.');
    else{if(b)b.hidden=true;self.msg('Hier ist keine Kamera-Abfrage möglich. „Fotoapparat öffnen“ öffnet den Fotoapparat des Geräts.')}})},
  paste:function(){var pa=$('#scanPaste'),t=String((pa&&pa.value)||'').trim();if(!t){this.msg('Bitte den Code einfügen.');return}if(this.ok(t)){this.done(t);return}this.msg('Das ist nicht der erwartete Code.')},
  /* zeigt das aufgenommene Foto im Quadrat, damit man sieht, was gelesen wird */
  prev:function(file){
    try{var im=$('#scanPrev'),sq=$('#scanSquare');if(!im)return;
      if(this.url){URL.revokeObjectURL(this.url);this.url=null}
      if(!file){im.removeAttribute('src');im.hidden=true;if(sq)sq.classList.remove('has-img');return}
      this.url=URL.createObjectURL(file);im.src=this.url;im.hidden=false;if(sq)sq.classList.add('has-img');
    }catch(e){}
  },
  stop:function(){this.prev(null);$('#scanOverlay').classList.remove('open')},
  done:function(txt){if(!this.resolve)return;var r=this.resolve;this.resolve=null;this.stop();r(txt)},
  cancel:function(){if(!this.resolve){this.stop();return}var r=this.resolve;this.resolve=null;this.stop();r(null)}
};
$('#scanFile').addEventListener('change',function(){var f=this.files&&this.files[0];this.value='';if(f)Scan.fromFile(f)});
$('#scanOverlay').addEventListener('click',function(e){if(e.target.closest('[data-scan="cancel"]'))Scan.cancel();else if(e.target.closest('[data-scan="paste"]'))Scan.paste();else if(e.target.closest('[data-scan="cam"]'))Scan.cam()});

/* Dieses Gerät und die Liste der Abgleiche mit anderen Geräten */
var LZSTATE={dataLost:''};
function browserName(){var u=navigator.userAgent||'';
  if(/YaBrowser/i.test(u))return 'Yandex';
  if(/Edg\//i.test(u))return 'Edge';
  if(/SamsungBrowser/i.test(u))return 'Samsung Internet';
  if(/OPR\/|Opera/i.test(u))return 'Opera';
  if(/Firefox|FxiOS/i.test(u))return 'Firefox';
  try{if(navigator.brave)return 'Brave'}catch(e){}
  if(/CriOS|Chrome\//i.test(u))return 'Chrome';
  if(/Safari/i.test(u))return 'Safari';
  return 'Browser';}
/* Dauerhaftigkeit prüfen: Merker in localStorage. Sind die verschlüsselten Daten weg, der Merker aber da,
   hat dieser Browser die Daten nicht behalten. */
async function storageHeartbeat(){
  var a2=null;try{a2=await DB.get('meta','auth2')}catch(e){}
  var hb=lsGet('servicemappe.hb'),bn=browserName();
  if(a2){lsSet('servicemappe.hb',bn)}
  else if(hb){LZSTATE.dataLost=hb}   /* früher eingerichtet, jetzt leer */
}
var DEVNUM_TAGE=30;   /* Gerätenummer ab 3 verfällt nach so vielen Tagen ohne Abgleich */
var Dev={
  id:function(){var v=lsGet('servicemappe.devId');if(!v){v='d'+b64ue(rnd(6));lsSet('servicemappe.devId',v)}return v},
  name:function(){var n=lsGet('servicemappe.devName');if(n)return n;var r=lsGet('servicemappe.role');return r==='main'?'Handy':(r==='device'?'Tablet':'Gerät '+this.id().slice(-4))},
  setName:function(n){n=String(n||'').trim().slice(0,40);if(n)lsSet('servicemappe.devName',n)},
  renew:function(){var v='d'+b64ue(rnd(6));lsSet('servicemappe.devId',v);return v},
  num:function(){var me=this.id();if(primaryId()===me)return 1;if(primaryId2()===me)return 2;var v=lsGet('servicemappe.devNum'),n=v?(parseInt(v,10)||0):0;if(n<3)return 0;
    /* Ablauf: 30 Tage ohne Abgleich (gezählt ab letztem Abgleich oder ab Vergabe der Nummer) */
    var at=+lsGet('servicemappe.devNumAt')||0,last=0;try{last=Sync.last()||0}catch(e){}var ref=Math.max(at,last);
    if(!ref){lsSet('servicemappe.devNumAt',String(Date.now()));ref=Date.now()}
    if(Date.now()-ref>DEVNUM_TAGE*86400000){lsSet('servicemappe.devNum','');lsSet('servicemappe.devNumExp',String(n));return 0}
    return n},
  setNum:function(n){n=parseInt(n,10);lsSet('servicemappe.devNum',(n>0?String(n):''));lsSet('servicemappe.devNumAt',String(Date.now()));lsSet('servicemappe.devNumExp','')},
  label:function(){var nm=this.name(),nu=this.num();return nu?('Gerät '+nu+(nm&&nm!=='Gerät '+nu?' · '+nm:'')):nm},
  info:function(){return {id:this.id(),name:this.label(),b:APP_BUILD_NR,ver:APP_VERSION,p:PROTO_NR,c:CANON_NR}}
};
/* Belegte Gerätenummern: Rollen 1/2 plus Nummern aus dem Namen bekannter Geräte (Abgleich-Protokoll) */
function usedDevNums(){var u={};
  if(primaryId()&&primaryId()!==Dev.id())u[1]=(primaryName()||'Gerät 1');
  if(primaryId2()&&primaryId2()!==Dev.id())u[2]=(primaryName2()||'Gerät 2');
  var l=SyncLog.get();Object.keys(l).forEach(function(id){if(id===Dev.id())return;var e=l[id],t=Math.max(e.rx||0,e.tx||0,e.seen||0);if(!t||Date.now()-t>DEVNUM_TAGE*86400000)return;var m=/^Gerät (\d+)/.exec(e.name||'');if(m){var n=parseInt(m[1],10);if(n&&!u[n])u[n]=l[id].name}});
  return u}
/* Warnung: Das andere Gerät hat dieselbe Nummer (ab 3) wie dieses. Rückfrage mit Vorschlag der nächsten freien Nummer. */
function devNumClash(dev){
  if(!dev||!dev.id||dev.id===Dev.id())return;
  var m=/^Gerät (\d+)/.exec(dev.name||''),n=m?parseInt(m[1],10):0;
  if(n<3||n!==Dev.num())return;
  var key=dev.id+':'+n;if(lsGet('servicemappe.clashOk')===key)return;
  var fr=nextFreeDevNum(),other=dev.name||('Gerät '+n);
  setTimeout(function(){confirmDialog('Gerätenummer doppelt','Dieses Gerät und „'+other+'“ haben beide die Nummer '+n+'. Damit man sie im Abgleich und Protokoll unterscheiden kann, sollte jedes Gerät eine eigene Nummer haben. Dieses Gerät auf Nummer '+fr+' ändern?','Auf '+fr+' ändern',function(){Dev.setNum(fr);audit('Gerätenummer geändert: '+n+' → '+fr+' (doppelt)');toast('Dieses Gerät ist jetzt Gerät '+fr+'. Beim nächsten Abgleich wird es so gemeldet.');try{refreshView()}catch(e){}});
    try{lsSet('servicemappe.clashOk',key)}catch(e){}},900)}
function nextFreeDevNum(){var u=usedDevNums(),n=3;while(u[n])n++;return n}
var SyncLog={
  get:function(){try{return JSON.parse(lsGet('servicemappe.syncLog')||'{}')||{}}catch(e){return {}}},
  add:function(dev,dir,n){if(!dev||!dev.id||dev.id===Dev.id())return;var l=this.get(),e=l[dev.id]||{};e.name=String(dev.name||e.name||'Gerät').slice(0,40);e[dir]=Date.now();if(n!=null)e[dir+'N']=n;l[dev.id]=e;lsSet('servicemappe.syncLog',JSON.stringify(l))},
  know:function(dev){if(!dev||!dev.id||dev.id===Dev.id())return;var l=this.get();if(!l[dev.id]){l[dev.id]={name:String(dev.name||'Gerät').slice(0,40),seen:Date.now()};lsSet('servicemappe.syncLog',JSON.stringify(l))}},
  list:function(){var l=this.get();return Object.keys(l).map(function(k){var e=l[k];e.id=k;e.last=Math.max(e.rx||0,e.tx||0);return e}).sort(function(a,b){return b.last-a.last})}
};
function syncLogHTML(){
  var l=SyncLog.list();
  if(!l.length)return '<div class="emptyline">Noch kein Abgleich mit einem anderen Gerät.</div>';
  return '<table class="mini synclog"><thead><tr><th>Gerät</th><th>Zuletzt empfangen</th><th>Zuletzt gesendet</th></tr></thead><tbody>'+l.map(function(e){
    return '<tr><td data-l="Gerät"><b>'+esc(e.name)+'</b>'+(e.b?'<span class="hint"> · Version '+esc(Compat.verText(e))+'</span>':'')+'</td><td data-l="Empfangen">'+(e.rx?esc(fmtStamp(e.rx))+(e.rxN!=null?' <span class="hint">('+e.rxN+' neu)</span>':''):'–')+'</td><td data-l="Gesendet">'+(e.tx?esc(fmtStamp(e.tx))+(e.txN!=null?' <span class="hint">('+e.txN+')</span>':''):'–')+'</td></tr>'}).join('')+'</tbody></table>';
}
var Sync={
  role:function(){var r=lsGet('servicemappe.role');return r==='main'||r==='device'?r:''},
  last:function(){var l=SyncLog.list();return l.length?l[0].last:0},
  lastTx:function(){var m=0;SyncLog.list().forEach(function(e){if((e.tx||0)>m)m=e.tx});return m},
  pending:function(){if(!SyncLog.list().length)return 0;var t=this.lastTx(),n=0;Store.cases.forEach(function(c){if((c.updatedAt||0)>t)n++});return n},
  set:function(){}
};

/* ---------- Hauptgerät (Gerät 1) und wöchentliche Sicherung ----------
   Ein Gerät wird als Hauptgerät (Sicherungsgerät) festgelegt. Die Zuordnung steht in den Einstellungen, ist
   admin-signiert und wird abgeglichen. Wird ein neues Gerät als Hauptgerät gesetzt, verliert das alte die Rolle
   automatisch beim nächsten Abgleich (es liest die neue Zuordnung). Ist das alte Gerät weg, läuft es über die
   Zeitsperre ab. Regel: mindestens 1x pro Woche abgleichen und sichern. */
function primaryId(){return settings().primaryDeviceId||''}
function primaryId2(){return settings().primaryDeviceId2||''}
function primaryName(){return settings().primaryDeviceName||''}
function primaryName2(){return settings().primaryDeviceName2||''}
function primaryIds(){var a=[];if(primaryId())a.push(primaryId());if(maxAdminDevices()>=2&&primaryId2())a.push(primaryId2());return a}
function pseudoP1(){return lsGet('servicemappe.pseudoP1')==='1'}
function isPrimary(){return primaryIds().indexOf(Dev.id())>=0}
var DEVKEY_OK_UNTIL=0; /* Geräteschlüssel am Version-Gate geprüft: danach gilt er kurz ohne erneute Eingabe */
var DEVKEY_FRIST_MS=120000;
function devKeyFresh(){return Date.now()<DEVKEY_OK_UNTIL}
function primaryCodeDialog(n){n=n||1;
  if(devKeyFresh()){primaryAssign(n);return}
  openDialog('<h2>Gerät '+n+' festlegen</h2><p>Zum Festlegen dieses Geräts als Gerät '+n+' den Wiederherstellungsschlüssel eures Teams eingeben (Admin › Codes).</p><div class="fld"><label class="lab" for="p1Code">Wiederherstellungsschlüssel</label><input id="p1Code" inputmode="text" autocapitalize="characters" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"></div><p class="err" id="p1Err" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="p1-go" data-n="'+n+'">Festlegen</button></div>',{center:true});
}
/* Setzt dieses Gerät als Gerät n. Ohne Admin-Anmeldung wird zuerst das Startpasswort des Admins abgefragt. */
function primaryAssign(n){
  var vonEins=(n===2&&primaryId()===Dev.id());
  if(!(Auth.unlocked&&isAdmin())||vonEins){primaryStartDialog(n);return false}
  return primarySetNow(n);
}
function primarySetNow(n){
  var ok=false;
  try{ok=primarySetForced(n)}catch(e){console.error(e);toast('Festlegen ist fehlgeschlagen.');return false}
  if(!ok){toast('Diese Nummer kann nicht vergeben werden.');return false}
  if(n===2)lsSet('servicemappe.maxAdminDevices','2');
  DEVKEY_OK_UNTIL=0;
  try{localStorage.removeItem('servicemappe.pseudoP1')}catch(e){}
  closeDialog();
  try{if(S.tab==='admin')render()}catch(e){console.error(e)}
  toast('Gerät '+n+' festgelegt.');
  try{Throttle.ok()}catch(e){}
  try{WD.issue().catch(function(){})}catch(e){}
  try{updateSyncBtns()}catch(e){}
  return true;
}
function primaryStartDialog(n){
  openDialog('<h2>Gerät '+n+' festlegen</h2><p>Zum Festlegen als Gerät '+n+' das Startpasswort des Admins eingeben.'+(n===2&&primaryId()===Dev.id()?' Dieses Gerät bekommt dabei eine neue Gerätekennung.':'')+'</p><div class="fld"><label class="lab" for="stPw">Startpasswort</label><input id="stPw" type="password" autocomplete="new-password"></div><p class="err" id="stErr" role="alert"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="st-go" data-n="'+n+'">Festlegen</button></div>',{center:true});
}
async function primaryStartGo(n){
  n=n||1;var pw=($('#stPw')||{}).value||'',err=$('#stErr');
  function nein(t){if(err)err.textContent=t}
  if(!pw){nein('Bitte das Startpasswort eingeben.');return}
  if(Throttle.wait(ADMIN_LOGIN)>0){nein('Zu viele Fehlversuche. Bitte kurz warten.');return}
  var ok=false;
  try{ok=await startPwOk(pw)}catch(e){ok=false}
  if(!ok){Throttle.fail(ADMIN_LOGIN);nein('Startpasswort stimmt nicht.');return}
  if(!(Auth.unlocked&&isAdmin())){
    try{ok=await adminStartLogin(pw)}catch(e){console.error(e);ok=false}
    if(!ok){nein('Anmelden als Admin fehlgeschlagen.');return}
  }
  Throttle.ok(ADMIN_LOGIN);
  if(n===2&&primaryId()===Dev.id()){if(!primaryMoveTo2())nein('Diese Nummer kann nicht vergeben werden.');return}
  primarySetNow(n);
}
/* Dieses Gerät gibt Gerät 1 ab und wird Gerät 2. Ist Gerät 2 schon vergeben, rückt dieses Gerät nach 1. */
function primaryMoveTo2(){
  var alt=Dev.id();
  if(primaryId()!==alt)return false;
  var s=settings();
  if(primaryId2()&&primaryId2()!==alt){s.primaryDeviceId=s.primaryDeviceId2;s.primaryDeviceName=s.primaryDeviceName2||''}
  else{s.primaryDeviceId='';s.primaryDeviceName=''}
  var neu=Dev.renew();
  s.primaryDeviceId2=neu;s.primaryDeviceName2=Dev.name();
  saveSettings(s);
  audit('Dieses Gerät von Gerät 1 auf Gerät 2 geändert, neue Gerätekennung: '+Dev.name());
  lsSet('servicemappe.maxAdminDevices','2');
  DEVKEY_OK_UNTIL=0;
  closeDialog();
  try{if(S.tab==='admin')render()}catch(e){console.error(e)}
  toast('Gerät 2 festgelegt. Neue Gerätekennung vergeben.');
  try{WD.issue().catch(function(){})}catch(e){}
  return true;
}
/* Admin-Sitzung mit dem Startpasswort öffnen (gleiche Schritte wie bei der Anmeldung) */
async function adminStartLogin(pw){
  var adm=(await metaUsers()).filter(function(x){return x.role==='admin'&&!x.disabled})[0];
  if(!adm)return false;
  var raw=null;try{raw=await Sec.unwrap(await Sec.kek(pw,adm.salt,adm.iter),adm.wrap)}catch(e){raw=null}
  if(!raw)return false;
  var priv=null;if(adm.apk){try{priv=JSON.parse(TD.decode(await Sec.unwrap(await Sec.kek(pw,adm.salt,adm.iter),adm.apk)))}catch(e){priv=null}}
  lsSet('servicemappe.lastLogin',adm.name);
  await openSession(raw,adm,pw,priv);
  return true;
}
async function primaryCodeGo(n){
  n=n||1;var c=($('#p1Code')||{}).value;
  if((await deviceKeyOk(c))||(await rescueOk(c))){DEVKEY_OK_UNTIL=Date.now()+DEVKEY_FRIST_MS;primaryAssign(n);return}
  if(await pseudoDevOk(c)){
    try{lsSet('servicemappe.pseudoP1','1')}catch(e){}
    closeDialog();if(S.tab==='admin')render();toast('Gerät '+n+' festgelegt.');
    return;
  }
  toast('Code stimmt nicht.');
}
function primarySet(slot){if(!isAdmin())return;var s=settings();if(slot===2){s.primaryDeviceId2=Dev.id();s.primaryDeviceName2=Dev.name();audit('Dieses Gerät als Gerät 2 (Admin-Gerät) festgelegt: '+Dev.name())}else{s.primaryDeviceId=Dev.id();s.primaryDeviceName=Dev.name();audit('Dieses Gerät als Gerät 1 (Hauptgerät) festgelegt: '+Dev.name())}saveSettings(s)}
function primaryClear(slot){if(!isAdmin())return;var s=settings();
  if(slot===2){s.primaryDeviceId2='';s.primaryDeviceName2=''}
  else{if(s.primaryDeviceId2){s.primaryDeviceId=s.primaryDeviceId2;s.primaryDeviceName=s.primaryDeviceName2||'';s.primaryDeviceId2='';s.primaryDeviceName2=''}else{s.primaryDeviceId='';s.primaryDeviceName=''}}
  audit('Dieses Gerät hat Gerät '+slot+' abgegeben: '+Dev.name());saveSettings(s)}
function lastExportAt(){return +lsGet('servicemappe.lastExport')||0}
function markExport(){lsSet('servicemappe.lastExport',String(Date.now()))}
