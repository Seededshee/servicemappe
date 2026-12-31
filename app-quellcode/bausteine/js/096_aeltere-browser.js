/* ⟪Baustein alt230⟫ */
/* ===== 2.30: Ältere Browser (Safari vor 16.4: macOS 12, iPhone mit iOS 15) =====
   Safari kennt das Zurückschauen in Suchmustern erst seit 16.4. Steht es fest im Programm (/(?\x3c!…)/), lehnt ein älteres Safari das ganze Programm ab
   und die App bleibt leer. Darum entstehen solche Muster hier erst beim Gebrauch: _rx('(?\x3c!…)…','g'). Kennt der Browser es nicht, gilt das Muster
   ohne diese Bedingung. In Zeichenketten steht das Kleiner-Zeichen als \x3c; so findet die Prüfung jede Stelle, die das vergisst. */
function _rx(q,f){try{return new RegExp(q,f)}catch(e){var o='',i=0;
    while(i<q.length){if(q[i]==='\\'){o+=q.substr(i,2);i+=2;continue}
      if(/^\(\?\x3c[!=]/.test(q.substr(i,4))){var t=0,k=false,c;for(;i<q.length;i++){c=q[i];if(c==='\\'){i++;continue}if(k){if(c===']')k=false}else if(c==='[')k=true;else if(c==='(')t++;else if(c===')'&&--t===0){i++;break}}continue}
      o+=q[i++]}
    return new RegExp(o,f)}}
/* Entpacken kann ein altes Safari auch nicht von selbst: Abgleich, Backup und ZIP nehmen dann den eigenen Entpacker (uiInflate) */
(function(){var geht=false;try{new DecompressionStream('deflate-raw');geht=true}catch(e){}if(geht||typeof TransformStream==='undefined')return;   /* Chrome 80 bis 102 kennt es, aber nicht für ZIP */
  window.DecompressionStream=function(art){if(art!=='deflate-raw')throw new TypeError(art);var T=[],n=0,t=new TransformStream({transform:function(c){var u=c instanceof Uint8Array?c:new Uint8Array(c.buffer||c);T.push(u);n+=u.length},
      flush:function(aus){var u=new Uint8Array(n),o=0;T.forEach(function(c){u.set(c,o);o+=c.length});aus.enqueue(uiInflate(u))}});this.readable=t.readable;this.writable=t.writable};
  window.DecompressionStream.alt=1})();   /* alt: Die PDF-Vorschau (pdf.js) braucht mehr, dort bleibt es beim Hinweis «der Browser ist zu alt» */
/* Handys, deren «Android System WebView» nie erneuert wurde (Chrome 75 und älter, Android 9 und 10), kennen diese Abkürzungen für Dateien noch nicht */
(function(){var B=window.Blob&&Blob.prototype;if(!B||typeof Response==='undefined')return;
  if(!B.arrayBuffer)B.arrayBuffer=function(){return new Response(this).arrayBuffer()};
  if(!B.text)B.text=function(){return new Response(this).text()};
  if(!B.stream)B.stream=function(){return new Response(this).body}})();
/* Abstände in Zeilen und Spalten (gap bei flex) kennt Chrome erst seit 84: Aus den eigenen Regeln entstehen dort gleichwertige Aussenabstände */
window.addEventListener('load',function(){try{var f=document.createElement('div');f.style.cssText='display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';f.appendChild(document.createElement('i'));f.appendChild(document.createElement('i'));document.body.appendChild(f);
  var geht=f.scrollHeight>=1;f.remove();if(geht)return;
  function lies(R,aus){[].forEach.call(R,function(x){if(x.type===4){var i=[];lies(x.cssRules,i);if(i.length)aus.push('@media '+x.media.mediaText+'{'+i.join('')+'}');return}
    if(x.type!==1||!/flex/.test(x.style.display))return;var c=x.style.columnGap,r=x.style.rowGap,sp=/column/.test(x.style.flexDirection),um=/^wrap/.test(x.style.flexWrap);if(!/^[1-9]/.test(sp?r:c))return;
    aus.push(x.selectorText.split(',').map(function(t){return t.trim()+(um&&!sp?'>*':'>*+*')}).join(',')+(sp?'{margin-top:'+r+'}':um?'{margin-inline-end:'+c+';margin-bottom:'+(r||c)+'}':'{margin-inline-start:'+c+'}'))})}
  var A=['.side-brand span::before,.lock-brand b::before{margin-inline-end:9px!important}.sprfuss .btn.primary{margin-inline-start:10px!important}.dialog .foot.ful>.btn{margin-bottom:9px!important}.btn>svg{margin-inline-end:8px}.dsec>h2::before{margin-inline-end:10px}.berwahl>.lab{margin-inline-end:10px}'];[].forEach.call(document.styleSheets,function(b){try{lies(b.cssRules,A)}catch(e){}});var st=document.createElement('style');st.textContent=A.join('\n');document.head.insertBefore(st,document.head.firstChild)}catch(e){}});

