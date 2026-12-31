
/* ⟪Baustein firma0⟫ */
/* ===== 2.42.0: Mehrere Firmen auf einem Gerät – getrennte Speicher =====
   Läuft als allererstes Programm der Datei. Offen ist immer genau eine Firma. Firma 1 behält alle bisherigen Kennungen, ein bestehendes Gerät ändert sich also nicht.
   Die Firmen 2 bis 5 bekommen vor jede Kennung im Gerätespeicher und vor jeden Namen einer Datenbank «f2:» bis «f5:». Weil das hier unten an der einzigen Stelle geschieht,
   durch die jeder Zugriff geht, kann kein Teil der App aus Versehen in die Daten einer anderen Firma schreiben.
   Allen gemeinsam: die Liste der Firmen und alles, was die Version der App selber betrifft. Mit nur einer Firma bleibt diese Schicht ganz aus. */
(function(){
  var W=window,K='davidsapp.firmen';if(W.FIRMA)return;   /* eine neuere Version ersetzt die Seite im selben Fenster: nicht zweimal */
  var LS=null,SS=null;try{LS=W.localStorage;SS=W.sessionStorage}catch(e){}
  var F=W.FIRMA={n:1,max:5,K:K,an:false,roh:LS,rohS:SS,db:null,fehler:false,
    vor:function(i){return i>1?'f'+i+':':''},
    lesen:function(){try{var o=JSON.parse(LS.getItem(K)||'null');return o&&Array.isArray(o.L)&&o.L.length?o:null}catch(e){return null}},
    schreiben:function(o){LS.setItem(K,JSON.stringify(o))}};
  var P=W.IDBFactory&&W.IDBFactory.prototype;if(P)F.db={open:P.open,deleteDatabase:P.deleteDatabase};
  if(!LS)return;var o=F.lesen();if(!o||(o.L.length<2&&o.L[0].i===1))return;
  var n=+o.akt||1;if(!o.L.some(function(x){return x.i===n}))n=o.L[0].i;
  /* 2.44: Eine ausgeblendete Firma bleibt nur offen, wenn sie in diesem Fenster mit ihrem Namen geöffnet wurde. Sonst kommt die erste sichtbare; sind alle ausgeblendet, die zuletzt geöffnete */
  if(o.L.some(function(x){return x.i===n&&x.aus})){var gast='';try{gast=SS.getItem(K+'.gast')}catch(e){}var offen=o.L.filter(function(x){return !x.aus})[0];
    if(+gast!==n&&offen){n=o.akt=offen.i;try{F.schreiben(o)}catch(e){}}}
  var vor=F.vor(n),fremd=/^f[2-5]:/,GEM={};
  [K,'servicemappe.boot','servicemappe.bootHint','servicemappe.bootAgain','servicemappe.bootHeal','servicemappe.noBoot','servicemappe.fremdStart','servicemappe.appPend','servicemappe.appNein','servicemappe.updJust'].forEach(function(k){GEM[k]=1});
  function aus(k){k=String(k);return GEM[k]===1?k:vor+k}
  function innen(r){if(r===K)return null;if(n===1)return fremd.test(r)?null:r;return r.indexOf(vor)===0?r.slice(vor.length):null}
  function schicht(S){
    function liste(){var L=[],i,r;for(i=0;i<S.length;i++){r=innen(S.key(i));if(r!==null)L.push(r)}return L}
    var M={getItem:function(k){return S.getItem(aus(k))},setItem:function(k,v){S.setItem(aus(k),v)},removeItem:function(k){S.removeItem(aus(k))},
      key:function(i){var L=liste();return i>=0&&i<L.length?L[i]:null},clear:function(){liste().forEach(function(k){S.removeItem(aus(k))})}};
    function eigen(p){return Object.prototype.hasOwnProperty.call(M,p)}
    return new Proxy({},{
      get:function(t,p){if(typeof p==='symbol')return undefined;if(p==='length')return liste().length;if(eigen(p))return M[p];var v=S.getItem(aus(p));return v===null?undefined:v},
      set:function(t,p,v){S.setItem(aus(p),v);return true},
      has:function(t,p){return typeof p==='string'&&(p==='length'||eigen(p)||S.getItem(aus(p))!==null)},
      deleteProperty:function(t,p){S.removeItem(aus(p));return true},
      ownKeys:function(){return liste()},
      defineProperty:function(t,p,d){S.setItem(aus(p),d.value);return true},
      getOwnPropertyDescriptor:function(t,p){var v=typeof p==='string'?S.getItem(aus(p)):null;return v===null?undefined:{value:v,writable:true,enumerable:true,configurable:true}}})}
  var DBG={'servicemappe-update':1};function dbn(x){x=String(x);return n>1&&DBG[x]!==1?vor+x:x}
  try{var pl=schicht(LS),ps=SS?schicht(SS):null;
    Object.defineProperty(W,'localStorage',{configurable:true,enumerable:true,get:function(){return pl}});
    if(ps)Object.defineProperty(W,'sessionStorage',{configurable:true,enumerable:true,get:function(){return ps}});
    if(P){P.open=function(name,ver){return arguments.length>1&&ver!==undefined?F.db.open.call(this,dbn(name),ver):F.db.open.call(this,dbn(name))};
      P.deleteDatabase=function(name){return F.db.deleteDatabase.call(this,dbn(name))}}
    if(W.localStorage!==pl||(ps&&W.sessionStorage!==ps)||(P&&W.indexedDB.open===F.db.open))throw new Error('Schicht greift nicht');
    F.n=n;F.an=true;
  }catch(e){   /* dieses Gerät kann die Speicher nicht trennen: nie in eine falsche Firma schreiben, sondern bei Firma 1 bleiben */
    F.fehler=true;F.n=1;F.an=false;try{delete W.localStorage;delete W.sessionStorage}catch(x){}
    try{Object.defineProperty(W,'localStorage',{configurable:true,enumerable:true,get:function(){return LS}});Object.defineProperty(W,'sessionStorage',{configurable:true,enumerable:true,get:function(){return SS}})}catch(x){}
    if(P){P.open=F.db.open;P.deleteDatabase=F.db.deleteDatabase}
    if(W.console)console.warn('Mehrere Firmen',e)}
})();
