/* ⟪Baustein sicherung232⟫ */
/* ===== 2.32: Backup auch mit vielen Fotos =====
   Bisher entstand die ganze Datei auf einmal im Arbeitsspeicher. Mit einigen Hundert Fotos konnte das misslingen, im schlimmsten Fall
   unbemerkt. Jetzt steht auf der ersten Zeile dasselbe wie bisher (alle Datensätze, Konten, Schloss für den Code), danach kommt
   jedes Foto und jede Datei auf einer eigenen Zeile, so verschlüsselt, wie sie auf dem Gerät liegt, und am Schluss die Anzahl.
   Geschrieben und gelesen wird stückweise. Nach dem Schreiben prüft die App die Grösse, beim Einlesen die Anzahl.
   Bis 15 MB Fotos bleibt es beim bisherigen Aufbau, damit auch ein Gerät mit einer älteren Version das Backup lesen kann. */
var BK={ab:new WeakMap(),datei:null,voll:false},BK_KLEIN=15e6;
/* Verweise auf Fotos und Dateien in diesen Datensätzen */
function bkVerweise(L){var o={};L.forEach(function(r){if(r&&!r.deleted&&DAT_ORTE[r.kind])datStellen(r).forEach(function(x){var h=datHash(x.o[x.k]);if(h)o[h]=1})});return Object.keys(o)}
async function bkRoh(h){return datZeile(h)}
/* erste Zeile + Dateien als Blob. H: welche Dateien */
async function bkBlob(o,H,nf){var teile=[],n=0,buf='',i;
  for(i=0;i<H.length;i++){var z=await bkRoh(H[i]);if(!z)continue;
    var zm=DAT.da.get(z.h)||{},zo={h:z.h,k:z.k,l:zm.l||0,iv:b64e(z.iv),ct:b64e(new Uint8Array(z.ct))};if(zm.kl)zo.kl=1;buf+=JSON.stringify(zo)+'\n';n++;
    if(buf.length>3e6){teile.push(new Blob([buf]));buf='';bkZeigen(n,H.length);await warteMs(0)}}
  if(n)o.dateien=n;teile.unshift(new Blob([JSON.stringify(o)+(n?'\n':'')]));if(n)teile.push(new Blob([buf+JSON.stringify({ende:n})+'\n']));
  var b=new Blob(teile,{type:'application/json'});b.nf=!!nf;b.fotos=n;return b}
function bkZeigen(n,von){var e=document.getElementById('texP')||document.getElementById('lockBtn');if(e&&von>20)e.innerHTML='<span>Fotos und Dateien</span>: <span class="notr">'+n+' / '+von+'</span>'}
/* Zeilen der Datenbank für den Notfall-Teil. Beim kleinen Backup (alles in einem Stück) mit den Fotos statt mit Verweisen */
async function bkZeilen(Z){if(!BK.voll||!DAT.an)return Z;
  for(var i=0;i<Z.length;i++){var c=Store.cases.get(Z[i].id);if(c&&!c.deleted&&DAT_ORTE[c.kind]&&datStellen(c).some(function(x){return datIst(x.o[x.k])}))Z[i]=await Local.rec(await datFuellen(c))}return Z}
var kombiPayloadV232=kombiPayload;
kombiPayload=async function(list,code){await Local.flushAll();if(Local.offen.size)throw new Error('speichern');
  var H=DAT.an?bkVerweise(list):[],gross=0,i;for(i=0;i<H.length;i++)gross+=(DAT.da.get(H[i])||{n:0}).n;
  if(H.length&&gross<=BK_KLEIN){var L=[];for(i=0;i<list.length;i++)L.push(DAT_ORTE[list[i].kind]&&!list[i].deleted?await datFuellen(list[i]):list[i]);
    BK.voll=true;try{var t=await kombiPayloadV232(L,code)}finally{BK.voll=false}var q=JSON.parse(t),b=new Blob([t],{type:'application/json'});b.nf=!!(q.notfall||q.nfcode);b.fotos=H.length;return b}
  var o=JSON.parse(await kombiPayloadV232(list,code));return bkBlob(o,H,o.notfall||o.nfcode)};
/* Notfall-Backup ohne Anmeldung: alle Dateien dieses Geräts, sie sind schon verschlüsselt */
async function bkNotfall(nf){var H=[];try{H=await DAT.lauf(function(idb){return dbAnfrage(idb.transaction('m','readonly').objectStore('m').getAllKeys())})}catch(e){}
  return bkBlob({app:'servicemappe',backup:1,version:1,exportedAt:new Date().toISOString(),device:{name:Dev.label()},count:0,notfall:nf},H,true)}

/* ---------- Einlesen ---------- */
/* Text der ersten Zeile (bei Backups ohne Fotos der ganze Text). Merkt sich, wo die Dateien beginnen */
async function bkText(f){BK.ab.delete(f);if((await f.slice(0,60).text()).indexOf('{"app":"servicemappe","backup":1')!==0)return f.text();
  var teile=[],ab=0,S=2097152;for(;;){var u=new Uint8Array(await f.slice(ab,ab+S).arrayBuffer());if(!u.length)break;var i=u.indexOf(10);
    if(i>=0){teile.push(u.subarray(0,i));if(ab+i+1<f.size)BK.ab.set(f,ab+i+1);break}teile.push(u);ab+=u.length}
  return new Blob(teile).text()}
/* Fotos und Dateien einlesen, zuerst und ohne etwas zu löschen. pruefe: nur annehmen, was sich mit dem Schlüssel dieses Geräts öffnen lässt */
async function bkDateienLesen(f,soll,pruefe){var ab=BK.ab.get(f),e={n:0,soll:+soll||0,ende:false,h:{}};if(ab==null)return e;
  var dec=new TextDecoder(),rest='',stapel=[],S=3145728;
  async function weg(){if(!stapel.length)return;var L=stapel;stapel=[];
    await DAT.lauf(function(idb){return dbSchreiben(idb,['d','m'],function(tx){var d=tx.objectStore('d'),m=tx.objectStore('m');L.forEach(function(x){d.put(x.d);m.put(x.m)})})});
    if(DAT.an)L.forEach(function(x){DAT.da.set(x.m.h,x.m);delete DAT.fehlt[x.m.h];DAT.merk.delete(x.m.h)})}
  async function zeile(t){if(!t)return;var x;try{x=JSON.parse(t)}catch(er){return}if(x.ende!=null){e.ende=true;return}if(!/^[\w-]{22}$/.test(x.h||'')||!x.iv||!x.ct)return;
    if(DAT.an&&DAT.da.has(x.h)&&(x.kl||!DAT.da.get(x.h).kl)){e.n++;return}   /* ein Original ersetzt die verkleinerte Fassung (autobackup233) */
    var iv=b64d(x.iv),ct=b64d(x.ct),n=ct.length-16;if(pruefe)await crypto.subtle.decrypt({name:'AES-GCM',iv:iv},Sec.key,ct);
    stapel.push({d:{h:x.h,k:x.k==null?null:String(x.k),iv:iv,ct:ct.buffer},m:Object.assign({h:x.h,n:n,l:+x.l||0,s:LF.nr(),t:Date.now()},x.kl?{kl:1}:null)});e.h[x.h]=1;e.n++;if(stapel.length>=20){await weg();bkZeigen(e.n,e.soll)}}
  while(ab<f.size){var u=await f.slice(ab,ab+S).arrayBuffer();if(!u.byteLength)break;ab+=u.byteLength;var L=(rest+dec.decode(u,{stream:true})).split('\n');rest=L.pop();for(var i=0;i<L.length;i++)await zeile(L[i])}
  await zeile(rest);await weg();return e}
function bkFehlt(e){return e&&e.soll>e.n?e.soll-e.n:0}
/* Wiederherstellen auf der Startseite: zuerst die Fotos, dann in einem Schritt die Datensätze */
var nfRestoreV232=nfRestore;
nfRestore=async function(p){var q=BK.datei,e=null;BK.datei=null;if(q&&BK.ab.has(q.f)){e=await bkDateienLesen(q.f,q.soll)}
  var r=await nfRestoreV232(p);try{localStorage.setItem('servicemappe.lf','1');['servicemappe.srvSeq','servicemappe.srvMerk','servicemappe.srvOffen','servicemappe.srvPr'].forEach(function(k){localStorage.removeItem(k)})}catch(x){}
  var f=bkFehlt(e);if(f)setTimeout(function(){openDialog('<h2>Wiederhergestellt</h2><p>'+(f===1?'In der Backup-Datei fehlt ein Foto oder eine Datei.':'In der Backup-Datei fehlen <span class="notr">'+f+'</span> Fotos oder Dateien.')+' Kunden, Aufträge und Rechnungen sind vollständig. Hat ein anderes Gerät die Fotos noch, kommen sie mit dem nächsten Abgleich.</p><div class="foot"><button class="btn primary" data-act="dlg-close">OK</button></div>',{center:true})},1200);
  return r};
/* Einpflegen auf einem Gerät des Teams */
var importFileV232=importFile;
importFile=function(f){if(!f||typeof f.slice!=='function')return importFileV232.apply(this,arguments);
  bkText(f).then(async function(t){if(!BK.ab.has(f)){importFileV232(f);return}var d=null;try{d=JSON.parse(t)}catch(e){}
    if(!d||!d.bak){importFileV232(f);return}
    openDialog('<h2>Backup einpflegen</h2><p id="texP">Fotos und Dateien werden gelesen …</p>',{modal:true});var e=null;
    try{e=await bkDateienLesen(f,d.dateien,true)}catch(x){console.warn('Fotos im Backup',x);if(/quota/i.test(String(x&&(x.name+x.message)))){closeDialog();toast('Der Speicher dieses Geräts ist voll. Es wurde nichts übernommen.');return}}
    closeDialog();if(!e||bkFehlt(e))toast('Ein Teil der Fotos fehlt in dieser Datei.');importFileV232(new File([t],f.name,{type:'application/json'}))
  }).catch(function(e){console.warn(e);importFileV232(f)})};

/* ---------- Grosse Dateien stückweise auf das Handy schreiben ---------- */
var CAP_TEIL=3145728;
function capMethode(n,m){try{return (Capacitor.PluginHeaders||[]).some(function(h){return h&&h.name===n&&(h.methods||[]).some(function(x){return x&&x.name===m})})}catch(e){return false}}
async function capStueck(name,blob,mime,saf){try{await capRufen('Ablage','teilAuf',{name:name,mime:mime||'application/octet-stream',std:!saf});
    for(var i=0;i<blob.size;i+=CAP_TEIL)await capRufen('Ablage','teilMehr',{data:await capB64(blob.slice(i,i+CAP_TEIL))});
    return await capRufen('Ablage','teilZu',{n:blob.size})}catch(e){console.warn('Stückweise schreiben',e);try{await capRufen('Ablage','teilAb',{})}catch(x){}return null}}
async function capAblegenBlob(name,blob){var pfad=CAP_ORDNER+'/'+name;
  for(var v=0;v<2;v++){try{for(var i=0;i<blob.size;i+=CAP_TEIL){var d=await capB64(blob.slice(i,i+CAP_TEIL));await capRufen('Filesystem',i?'appendFile':'writeFile',{path:pfad,data:d,directory:'DOCUMENTS',recursive:true})}
      var st=await capRufen('Filesystem','stat',{path:pfad,directory:'DOCUMENTS'});if(st&&+st.size!==blob.size)throw new Error('unvollständig');return true}
    catch(e){console.warn('Ablegen',e);try{await capRufen('Filesystem','deleteFile',{path:pfad,directory:'DOCUMENTS'})}catch(x){}pfad=CAP_ORDNER+'/'+name.replace(/(\.[^.]*)?$/,function(x){return ' '+new Date().toISOString().slice(0,19).replace(/[-:T]/g,'')+(x||'')})}}return false}
var ablSchreibenV232=ablSchreiben;
ablSchreiben=async function(name,data,mime){
  if(!(data instanceof Blob)||data.size<6e6||!ablAndroid()||!capMethode('Ablage','teilAuf'))return ablSchreibenV232.apply(this,arguments);
  if(ABL.info===null&&!ABL._st){ABL._st=1;await ablStatus()}var saf=ablSaf(),r=await capStueck(name,data,mime,saf);return r&&r.ok?{name:r.name,ordner:saf?r.ordner:ABL_STD}:null};
if(typeof cwLesen==='function'){var cwLesenV232=cwLesen;cwLesen=async function(f){
  if(!f||!(f.size>8e6)||!ablAndroid()||!capMethode('Ablage','leseAuf'))return cwLesenV232.apply(this,arguments);
  await capRufen('Ablage','leseAuf',{name:f.name,std:!!f.std||!ablSaf()});var T=[];
  for(;;){var r=await capRufen('Ablage','leseMehr',{n:CAP_TEIL}),b=atob(r.data||''),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);T.push(new Blob([u]));if(r.ende)break}
  return new File(T,f.name,{type:/\.json$/i.test(f.name)?'application/json':'application/octet-stream',lastModified:f.mtime||Date.now()})}}
/* ---------- Grosse Dateien im Ordner-Backup und in ZIP-Dateien ---------- */
var CRC_T=null;
function crcMehr(c,u){if(!CRC_T){CRC_T=new Uint32Array(256);for(var n=0;n<256;n++){var k=n;for(var j=0;j<8;j++)k=k&1?0xEDB88320^(k>>>1):k>>>1;CRC_T[n]=k>>>0}}for(var i=0;i<u.length;i++)c=CRC_T[(c^u[i])&255]^(c>>>8);return c}
/* Prüfsumme (SHA-256) stückweise, für Dateien, die nicht am Stück in den Arbeitsspeicher sollen */
var SHA_K=null,SHA_H=null;
async function shaBlob(b){if(!SHA_K){SHA_K=[];SHA_H=[];for(var p=2;SHA_K.length<64;p++){for(var q=2;q*q<=p&&p%q;q++);if(q*q>p){if(SHA_H.length<8)SHA_H.push(Math.pow(p,1/2)*4294967296|0);SHA_K.push(Math.pow(p,1/3)*4294967296|0)}}}
  var H=Int32Array.from(SHA_H),K=Int32Array.from(SHA_K),W=new Int32Array(64),S=4194304,n=b.size;
  function block(u,o){var i,a=H[0],c1=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(i=0;i<16;i++,o+=4)W[i]=u[o]<<24|u[o+1]<<16|u[o+2]<<8|u[o+3];
    for(;i<64;i++){var x=W[i-15],y=W[i-2];W[i]=W[i-16]+((x>>>7|x<<25)^(x>>>18|x<<14)^x>>>3)+W[i-7]+((y>>>17|y<<15)^(y>>>19|y<<13)^y>>>10)|0}
    for(i=0;i<64;i++){var t=h+((e>>>6|e<<26)^(e>>>11|e<<21)^(e>>>25|e<<7))+(e&f^~e&g)+K[i]+W[i]|0,r=((a>>>2|a<<30)^(a>>>13|a<<19)^(a>>>22|a<<10))+(a&c1^a&c^c1&c)|0;h=g;g=f;f=e;e=d+t|0;d=c;c=c1;c1=a;a=t+r|0}
    H[0]+=a;H[1]+=c1;H[2]+=c;H[3]+=d;H[4]+=e;H[5]+=f;H[6]+=g;H[7]+=h}
  var ab=0;for(;n-ab>=64;){var u=new Uint8Array(await b.slice(ab,ab+Math.min(S,n-ab)).arrayBuffer()),m=u.length-u.length%64;for(var o=0;o<m;o+=64)block(u,o);ab+=m;await warteMs(0)}
  var z=new Uint8Array(await b.slice(ab).arrayBuffer()),e=new Uint8Array(z.length<56?64:128),v=new DataView(e.buffer);e.set(z);e[z.length]=128;v.setUint32(e.length-8,Math.floor(n/536870912));v.setUint32(e.length-4,n*8%4294967296);for(o=0;o<e.length;o+=64)block(e,o);
  return Array.from(H).map(function(x){return (x>>>0).toString(16).padStart(8,'0')}).join('')}
var zipAddV232=ZipW.prototype.add;
ZipW.prototype.add=async function(path,data){
  if(data instanceof Blob&&data.size<=24e6)data=new Uint8Array(await data.arrayBuffer());
  if(!(data instanceof Blob)){var p=await zipAddV232.call(this,path,data),i=this.parts.length-1;if(this.parts[i]&&this.parts[i].length>65536)this.parts[i]=new Blob([this.parts[i]]);return p}   /* aus dem Arbeitsspeicher */
  /* sehr gross: unverändert hineinlegen */
  var c=0xFFFFFFFF;for(var a=0;a<data.size;a+=4194304)c=crcMehr(c,new Uint8Array(await data.slice(a,a+4194304).arrayBuffer()));c=(c^0xFFFFFFFF)>>>0;
  var name=await zipAddV232.call(this,path,new Uint8Array(0)),n=this.parts.length,h=new DataView(this.parts[n-3]),z=new DataView(this.cen[this.cen.length-2]);
  h.setUint32(14,c,true);h.setUint32(18,data.size,true);h.setUint32(22,data.size,true);z.setUint32(16,c,true);z.setUint32(20,data.size,true);z.setUint32(24,data.size,true);
  this.parts[n-1]=data;this.off+=data.size;return name};
var ordAddV232=OrdSink.prototype.add;
OrdSink.prototype.add=async function(path,data){
  if(data instanceof Blob&&data.size<=24e6)data=new Uint8Array(await data.arrayBuffer());
  if(!(data instanceof Blob))return ordAddV232.call(this,path,data);
  var p=String(path).replace(/^\/+/,''),i=1;while(this.names[p.toLowerCase()]){var m=/^(.*?)(\.[^.\/]*)?$/.exec(path);p=m[1]+'_'+(++i)+(m[2]||'')}this.names[p.toLowerCase()]=1;
  if(this.zip)await this.zip.add(this.top+'/'+p,data);
  else{var T=p.split('/'),nm=T.pop(),d=await this.dirOf(T),fh=await d.getFileHandle(nm,{create:true}),w=await fh.createWritable();await w.write(data);await w.close();if((await fh.getFile()).size!==data.size)throw new Error('unvollständig')}
  this.files.push({p:p,n:data.size,h:await shaBlob(data)});this.bytes+=data.size;return p};

