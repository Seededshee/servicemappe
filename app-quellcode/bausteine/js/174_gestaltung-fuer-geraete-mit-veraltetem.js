/* ⟪Baustein alt243⟫ */
/* ===== 2.43: Gestaltung für Geräte mit veraltetem «Android System WebView» =====
   Ein Handy, dessen WebView nie erneuert wurde, kennt neuere Schreibweisen der Gestaltung nicht und lässt die ganze Regel weg: Fenster lagen dann unter dem
   Bildschirmrand, ausgeschaltete Bereiche blieben stehen. Für solche Geräte übersetzt altStil() die eigenen Regeln in die alte Schreibweise:
   inset (Chrome 87), :is und :where (88), :not mit mehreren (88), :has (105), dvh (108), min und max (79), @container (105), margin-inline (87).
   Auf einem aktuellen Gerät geschieht hier nichts. Prüfung: Bereich «altes_android». */
var ALT={kann:null,hat:[],an:false,lauf:0};
function altKann(){function g(p,w){try{return CSS.supports(p,w)}catch(e){return false}}function s(x){try{document.createDocumentFragment().querySelector(x);return true}catch(e){return false}}
  return {inset:g('inset','0'),is:s(':is(a)')&&s(':where(a)'),nicht:s(':not(a,b)'),has:s(':has(a)'),dvh:g('height','1dvh'),min:g('width','min(1px,2px)'),inline:g('margin-inline','1px'),ecke:g('border-start-start-radius','1px'),cont:g('container-type','inline-size')}}
/* t an z trennen, aber nicht in Klammern oder Anführungszeichen; z=' ' steht für jeden Zwischenraum */
function altTeile(t,z){var L=[],a='',k=0,q='',i,c;for(i=0;i<t.length;i++){c=t[i];if(q){a+=c;if(c==='\\')a+=t[++i]||'';else if(c===q)q='';continue}
    if(c==='"'||c==="'")q=c;else if(c==='('||c==='[')k++;else if(c===')'||c===']')k--;else if(!k&&(z===' '?/\s/.test(c):c===z)){if(a.trim())L.push(a.trim());a='';continue}a+=c}
  if(a.trim())L.push(a.trim());return L}
/* Stelle der Klammer, die zur Klammer an der Stelle i gehört */
function altZu(t,i,auf,zu){var k=0,q='',c;for(;i<t.length;i++){c=t[i];if(q){if(c==='\\')i++;else if(c===q)q='';continue}if(c==='"'||c==="'")q=c;else if(c===auf)k++;else if(c===zu&&--k===0)return i}return t.length}
function altStil(t,K,rtl){K=K||ALT.kann||(ALT.kann=altKann());
  var L=rtl?'right':'left',R=rtl?'left':'right',FRAG=document.createDocumentFragment();
  function gilt(s){try{FRAG.querySelector(s);return true}catch(e){return false}}
  /* :is(a,b) und :where(a,b) ausschreiben, :not(a,b) wird :not(a):not(b) */
  function aus(s){var M=/:(is|where|not)\(/g,m,e,T,v,n;while((m=M.exec(s))){e=altZu(s,m.index+m[0].length-1,'(',')');T=altTeile(s.slice(m.index+m[0].length,e),',');v=s.slice(0,m.index);n=s.slice(e+1);
      if(m[1]==='not'){if(K.nicht||T.length<2)continue;return aus(v+T.map(function(x){return ':not('+x+')'}).join('')+n)}
      if(K.is)continue;return [].concat.apply([],T.map(function(x){return aus(v+x+n)}))}return [s]}
  /* :has(x): Das Gerät sucht die Stellen selbst (altHat) und merkt sie am Element */
  function mitHat(s){var i,e,v,b,x,n;while(!K.has&&(i=s.indexOf(':has('))>=0){e=altZu(s,i+4,'(',')');v=s.slice(0,i);x=s.slice(i+5,e);b=v.replace(/:not\($/,'');if(!b||/[\s>+~]$/.test(b))b+='*';
      for(n=0;n<ALT.hat.length&&(ALT.hat[n].b!==b||ALT.hat[n].x!==x);n++);if(n===ALT.hat.length)ALT.hat.push({b:b,x:x});s=v+'[data-hat'+n+']'+s.slice(e+1)}return s}
  /* min(a,b): die Angabe nehmen, die auf diesem Bildschirm gilt; mit var() oder % die dehnbare */
  function px(a){var s=0,ok=true,r=a.replace(/calc/g,'').replace(/[()]/g,'').replace(/([+-]?)\s*([\d.]+)(px|vw|vh)/g,function(m,v,z,e){s+=(v==='-'?-1:1)*z*(e==='vw'?innerWidth/100:e==='vh'?innerHeight/100:1);return ''});if(r.trim())ok=false;return ok?s:null}
  function ohneMin(w){var M=/(^|[^\w-])(min|max|clamp)\(/,m,i,e,T,W,z;while((m=M.exec(w))){i=m.index+m[1].length;e=altZu(w,i+m[2].length,'(',')');T=altTeile(w.slice(i+m[2].length+1,e),',').map(ohneMin);W=T.map(px);
      if(m[2]==='clamp')z=T[1];else if(W.every(function(x){return x!==null}))z=T[W.indexOf(Math[m[2]].apply(Math,W))];else z=T.filter(function(x){return m[2]==='min'?/%|v[wh]/.test(x):/^[\d.]+px$/.test(x)})[0]||T[0];
      w=w.slice(0,i)+(/\s|^\(/.test(z)?'calc('+z+')':z)+w.slice(e+1)}return w}
  function angaben(t){return altTeile(t,';').map(function(d){var i=d.indexOf(':'),p,w,x='',v;if(i<0)return d;p=d.slice(0,i).trim();w=d.slice(i+1).trim();if(/!important$/.test(w)){x='!important';w=w.replace(/\s*!important$/,'')}
      if(!K.dvh)w=w.replace(/(\d)[dsl]v([hw])\b/g,'$1v$2');if(!K.min)w=ohneMin(w);
      function setz(n,a){return n+':'+a+x}
      if(!K.inset){if(p==='transition')w=w.replace(/inset-inline-start/g,L).replace(/inset-inline-end/g,R);
        if(p==='inset'){v=altTeile(w,' ');return setz('top',v[0])+';'+setz('right',v[1]||v[0])+';'+setz('bottom',v[2]||v[0])+';'+setz('left',v[3]||v[1]||v[0])}
        if(p==='inset-inline-start')return setz(L,w);if(p==='inset-inline-end')return setz(R,w)}
      if(!K.inline&&(p==='margin-inline'||p==='padding-inline')){v=altTeile(w,' ');return setz(p+'-start',v[0])+';'+setz(p+'-end',v[1]||v[0])}
      if(!K.ecke&&(v=/^border-(start|end)-(start|end)-radius$/.exec(p)))return setz('border-'+(v[1]==='start'?'top':'bottom')+'-'+(v[2]==='start'?L:R)+'-radius',w);
      return setz(p,w)}).join(';')}
  function regeln(t){var o='',a='',i=0,c,e,k;while(i<t.length){c=t[i];
      if(c==='"'||c==="'"){e=i+1;while(e<t.length&&t[e]!==c)e+=t[e]==='\\'?2:1;a+=t.slice(i,e+1);i=e+1}
      else if(c==='('){e=altZu(t,i,'(',')');a+=t.slice(i,e+1);i=e+1}
      else if(c===';'){o+=a+';';a='';i++}
      else if(c==='}'){a='';i++}
      else if(c==='{'){e=altZu(t,i,'{','}');k=a.trim();a='';o+=eine(k,t.slice(i+1,e));i=e+1}
      else{a+=c;i++}}return o}
  function eine(k,t){if(k[0]==='@'){if(!/^@(media|supports|container|layer)/.test(k))return k+'{'+t+'}';if(!K.cont)k=k.replace(/^@container[^(]*/,'@media ');return k+'{'+regeln(t)+'}'}
    var S=[];altTeile(k,',').forEach(function(s){aus(s).forEach(function(x){x=mitHat(x);if(gilt(x))S.push(x)})});return S.length?S.join(',')+'{'+angaben(t)+'}':''}
  return regeln(String(t).replace(/\/\*[\s\S]*?\*\//g,''))}
/* Was :has(…) sonst selbst findet: nach jeder Änderung der Seite neu nachsehen */
function altHat(){ALT.lauf=0;ALT.hat.forEach(function(h,n){var a='data-hat'+n,L,da=[];try{L=document.querySelectorAll(h.b)}catch(e){return}
    [].forEach.call(L,function(e){var ja=altTeile(h.x,',').some(function(x){var n;if(x[0]==='~'){for(n=e.nextElementSibling;n;n=n.nextElementSibling)if(n.matches(x.slice(1).trim()))return true;return false}return !!e.querySelector(x[0]==='>'?':scope'+x:x)});if(ja)da.push(e)});
    [].forEach.call(document.querySelectorAll('['+a+']'),function(e){if(da.indexOf(e)<0)e.removeAttribute(a)});da.forEach(function(e){if(!e.hasAttribute(a))e.setAttribute(a,'')})})}
function altAlle(neu){var rtl=document.documentElement.dir==='rtl';[].forEach.call(document.querySelectorAll('style'),function(e){var t=e.textContent;if(e.altNeu===t){if(!neu)return;t=e.altWar}
    if(!/inset|:is\(|:where\(|:has\(|:not\(|\d[dsl]v[hw]|\b(min|max|clamp)\(|@container|-inline:|border-(start|end)-/.test(t))return;e.altWar=t;e.altNeu=altStil(t,null,rtl);e.textContent=e.altNeu;e.altNeu=e.textContent});altSpaeter()}
function altSpaeter(){if(ALT.hat.length&&!ALT.lauf)ALT.lauf=requestAnimationFrame(altHat)}
function altEin(){if(ALT.an||typeof MutationObserver==='undefined')return;ALT.an=true;try{altAlle()}catch(e){console.warn('altStil',e)}
  new MutationObserver(function(){try{altAlle()}catch(e){}}).observe(document.head,{childList:true,subtree:true});
  new MutationObserver(function(){try{altAlle(true)}catch(e){}}).observe(document.documentElement,{attributes:true,attributeFilter:['dir']});
  function los(){new MutationObserver(altSpaeter).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','id','open','hidden','value']});altSpaeter()}
  if(document.body)los();else document.addEventListener('DOMContentLoaded',los)}
ALT.kann=altKann();if(Object.keys(ALT.kann).some(function(k){return !ALT.kann[k]}))altEin();   /* fehlt nichts, geschieht nichts */

