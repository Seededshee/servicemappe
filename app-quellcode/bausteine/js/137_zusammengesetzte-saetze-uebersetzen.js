/* ⟪Baustein satz227⟫ */
/* ===== 2.27: Zusammengesetzte Sätze übersetzen =====
   Viele Sätze baut das Programm aus Textstücken und Werten: «Die Zahlung ist seit 3 Tagen überfällig.» UI_SAETZE ist die Liste dieser Sätze
   (@ = Wert, ¦ = Grenze zwischen zwei Textstücken). Sie entsteht beim Bauen aus dem Programm (saetze.js).
   Erkennt die App so einen Satz, sucht sie im Wörterbuch zuerst den ganzen Satz mit @, dann Satz für Satz, dann Stück für Stück.
   Ist etwas unbekannt, bleibt der Satz unberührt: nie halb übersetzt. */
var UI_SAETZE=⟦saetze texte/oberflaeche/_saetze.json⟧;
var UISZ=null,UISZ_BU=/[A-Za-zÄÖÜäöüß]/g;
function uiSzIdx(){if(UISZ)return UISZ;var m={};UI_SAETZE.forEach(function(g){var t=g.replace(/¦/g,'').split('@'),w='',n=0;
  t.forEach(function(x,i){n+=(x.match(UISZ_BU)||[]).length;var R=/[A-Za-zÄÖÜäöüß]{2,}/g,y;while((y=R.exec(x))){/* ein Wort direkt neben einem Wert kann auf dem Bildschirm länger sein */
    if((i>0&&y.index===0)||(i<t.length-1&&y.index+y[0].length===x.length))continue;if(y[0].length>w.length)w=y[0]}});
  if(!w)t.forEach(function(x){(x.match(/[A-Za-zÄÖÜäöüß]{2,}/g)||[]).forEach(function(y){if(y.length>w.length)w=y})});
  if(w)(m[w]=m[w]||[]).push({g:g,t:t,n:n,s:n>=7||w.length>=5||/[äöüß]/.test(w)})});return UISZ=m}
/* Passt der Text auf den Satz? Antwort: die Werte der Reihe nach */
function uiSzPass(t,T){var a=T[0],v=[],i=a.length;if(t.slice(0,i)!==a)return null;
  for(var n=1;n<T.length;n++){var x=T[n],e;if(n===T.length-1){e=x===''?t.length:t.length-x.length;if(e<i||t.slice(e)!==x)return null;v.push(t.slice(i,e));return v}
    e=t.indexOf(x,i+1);if(e<0)return null;v.push(t.slice(i,e));i=e+x.length}
  return i===t.length?v:null}
/* Ein Wert: Zahl, Datum, Betrag, Name bleiben; ein bekannter Text wird übersetzt; ein unbekannter deutscher Text ist kein Wert.
   Bei ganz kurzen Sätzen («an @», «von @») zählt ein Name nicht: «von Allmen» ist ein Familienname */
function uiSzWert(v,l,stark){var k=v.trim();if(!k||!/[^\s\d.,:;'’–\-\/%+×()#€$£…]/.test(k))return v;
  var r=uiText(k,l);if(r!=null)return v.replace(k,function(){return r});if(!stark)return /^[^\s]*[\d@._\/][^\s]*$/.test(k)||/^[A-Z]{2,4} [\d.,'’\u00a0-]+$/.test(k)?v:null;
  return k.split(/\s+/).every(function(w){return !/^[a-zäöüß]{2,}/.test(w)||/^(von|van|der|den|de|di|da|du|del|la|le|zu|ten|ter|h)$/.test(w)||/[\d@._\/:]/.test(w)})?v:null}
function uiSzLook(t,l){var D=UI_I18N[l],E=UI_I18N.en,h=Object.prototype.hasOwnProperty;if(D&&h.call(D,t))return D[t];if(E&&h.call(E,t))return E[t];return uiLook(t,l)}
/* Ein ganzer Satz mit Werten: zuerst mit @, dann mit # für die Zahlen */
function uiSzGanz(g,v,l){var k=g.replace(/¦/g,''),n=v.length,r=uiSzLook(k,l),i=0;
  if(r!=null&&n===(r.match(/@\d?/g)||[]).length)return uiPl(r.replace(/@(\d?)/g,function(m,d){return d?v[d-1]:v[i++]}),l);
  if(!n)return r;var z=[],ok=true;i=0;k=k.replace(/@/g,function(){var w=v[i++].replace(/\d+(?:[.,:'’\u00a0]\d+)*/g,function(y){z.push(y);return '#'});if(/[^\s#.,:%–\-\/]/.test(w))ok=false;return w});
  if(ok&&z.length){r=uiSzLook(k,l);if(r!=null&&(r.match(/#/g)||[]).length===z.length){i=0;return uiPl(r.replace(/#/g,function(){return z[i++]}),l)}}
  return null}
/* Ein Textstück, wie es im Programm steht: mit oder ohne Satzzeichen, gross oder klein am Anfang */
var UISZ_FREI=/\b(?:kg|km|cm|h|MB|KB|CHF|EUR|USD|PDF|QR|SMS|IBAN|BIC|SKU|SHA|XML|CSV|UBL|ZIP|zip|txt|Shopify|WooCommerce|STARTTLS|IMAP|SMTP|POP3|Outlook|TWINT|Twint|Stripe|PayPal|Banana|Verifactu|FatturaPA|Huella|Alta|Anulación|SdI|Documents|Excel|David’s APP)\b/g;
function uiSzStueck(x,l,tief){if(!/[A-Za-zÄÖÜäöüß]{2}/.test(x.replace(UISZ_FREI,'')))return x;var k=x.trim(),v=x.slice(0,x.indexOf(k)),h=x.slice(v.length+k.length),r=uiSzLook(k,l);if(r!=null)return v+r+h;
  var m=/^([\s,.;:·()„“«»"\-–—→+×⚠…%\[\]]*)([\s\S]*?)([\s,.;:·()„“«»"\-–—→+×…%!?\[\]]*)$/.exec(k),c=m[2];if(!c)return x;
  var gr=c.charAt(0).toUpperCase()+c.slice(1),kl=c.charAt(0).toLowerCase()+c.slice(1),V=[c,c+'.',c+':',c+'!',c+' …'],c2=k.slice(m[1].length).replace(/[\s,.;:!?…]+$/,'');if(c2!==c){r=uiSzLook(c2,l);if(r!=null)return v+m[1]+r+k.slice(m[1].length+c2.length)+h}if(gr!==c)V.push(gr,gr+'.',gr+':');else if(kl!==c)V.push(kl,kl+'.',kl+':');
  for(var i=0;i<V.length;i++){r=uiSzLook(V[i],l);if(r==null)continue;if(V[i].length>c.length)r=r.replace(/\s*(?:[.:!…。：！।]|\.{3})$/,'');
    if(V[i].charAt(0)!==c.charAt(0)&&!/^[A-ZÄÖÜ]{2}/.test(r))r=c.charAt(0)===kl.charAt(0)?r.charAt(0).toLowerCase()+r.slice(1):r.charAt(0).toUpperCase()+r.slice(1);return v+m[1]+r+m[3]+h}
  var wz=/^([\s\S]*[A-Za-zÄÖÜäöüß.]{2})( (?:CHF|EUR|USD|kg|MB|h))$/.exec(c);if(wz){r=uiSzStueck(wz[1],l,1);if(r!=null)return v+m[1]+r+wz[2]+m[3]+h}
  if(tief)return null;var S=uiSzSaetze(k);if(S.length<2)return null;var o=[];for(var j=0;j<S.length;j++){r=uiSzStueck(S[j],l,1);if(r==null)return null;o.push(r)}return v+o.join('')+h}
/* Wo ein Satz aufhört: nach . ! ? und Abstand, wenn gross oder mit Wert weitergeht (nicht nach «Nr.», «Max.», «z. B.») */
function uiSzSaetze(g){var R=/[.!?…]["“»)]*¦?\s+¦?/g,o=[],a=0,m;while((m=R.exec(g))){var e=m.index+m[0].length,n=g.charAt(e);if(!/[A-ZÄÖÜ«„@(]/.test(n))continue;
    if(/(?:^|[\s(¦])(?:Nr|Max|Min|max|min|ca|inkl|exkl|bzw|Art|Std|Tel|evtl|[a-zA-Z])\.$/.test(g.slice(a,m.index+1)))continue;o.push(g.slice(a,e));a=e}
  if(a<g.length)o.push(g.slice(a));return o}
/* Mitten im Satz schreibt nur Deutsch die Hauptwörter gross: «3 Files saved» → «3 files saved» */
var UISZ_NAME=/^(?:Admin|Android|Windows|Swiss|Excel|Outlook|Gmail|Microsoft|Google|Apple|Shopify|Woo|Twint|Stripe|Banana|Funkbox|Breo|Briefanger|Quick|David|Bluetooth|Internet|Documents|Downloads|English|German|French|Italian|Januar|Februar|March|April|May\b|June|July|August|Septem|Octo|Novem|Decem|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)/;
function uiSzKlein(r,l,vor){var p=vor.replace(/\s+$/,'').slice(-1),c=r.charAt(0),d=r.charAt(1);if(!p||/[.!?:。！？：…«„“"›→–—·]/.test(p)||c===c.toLowerCase()||UISZ_NAME.test(r))return r;
  if(d===d.toUpperCase()&&!(d==='-'&&/^(?:zu|xh)$/.test(l)))return r;return c.toLocaleLowerCase(l)+r.slice(1)}
function uiSzStuecke(k,w,l){var o='',p=0,A=k.split('¦');function dazu(x,roh){var m=/^(\s*)([\s\S]*)$/.exec(x);o+=roh?x:m[1]+uiSzKlein(m[2],l,o)}
  for(var a=0;a<A.length;a++){var s=A[a],n=(s.match(/@/g)||[]).length,z=w.slice(p,p+n),c=s.trim(),v=s.slice(0,s.indexOf(c)),h=s.slice(v.length+c.length);p+=n;
    var r=c?uiSzGanz(c,z,l):'';if(r!=null){dazu(v+r+h);continue}
    /* eine Klammer mit Wert ist ein Satz für sich: «(von Uster aus)» */
    s=s.replace(/\(([^()]*@[^()]*)\)/g,function(m,i,ab){var q=(s.slice(0,ab).match(/@/g)||[]).length,u=(i.match(/@/g)||[]).length,g=uiSzGanz(i,z.slice(q,q+u),l);if(g==null)return m;z.splice(q,u,'('+g+')');return '@'});
    var T=s.split('@');for(var j=0;j<T.length;j++){var x=T[j],y=x.trim();r=y?uiSzLook(y,l):x;if(y&&r!=null)r=x.replace(y,function(){return r});
        /* «am @», «(ab @»: ein kleines Wort zusammen mit seinem Wert */
        if(r==null&&j<T.length-1){var kl=/^[(„«“]*/.exec(y)[0],q=uiSzLook(y.slice(kl.length)+' @',l);if(q!=null&&q.split('@').length===2){dazu(x.slice(0,x.indexOf(y))+kl+q.replace('@',function(){return z[j]}));continue}}
        if(r==null)r=uiSzStueck(x,l);if(r==null)return null;dazu(r,r===x);if(j<T.length-1)dazu(z[j],z[j]===w[p-n+j])}}
  return o}
/* Anführungszeichen: Anfang und Ende gehören zusammen, auch wenn sie aus zwei Textstücken stammen */
function uiSzZeichen(s,l){
  /* 2.28: Japanisch und Chinesisch: ein Paar «…» oder „…“ wird 「…」, eine Klammer bleibt breit; Punkt und Komma am Satzende ebenso */
  if(/^(?:ja|zh)$/.test(l))return s.replace(/\s*[„«“「]([^„“”«»「」]{0,120})[“”»」]\s*/g,'「$1」').replace(/（\s*([^（）()]*)\)/g,'（$1）').replace(/\(([^（）()]*)）/g,'（$1）').replace(/([」）])\s*\.(?=\s|$)/g,'$1。').replace(/([」）])\s*,\s*/g,l==='ja'?'$1、':'$1，').replace(/([」）])\s*;\s*/g,'$1；').replace(/\s+(（)/g,'$1');
  return s.replace(/„([^“”„«»]{0,120})([”»])/g,function(m,a,c){return c==='»'?'«'+a+c:/^(?:pl|hr|nl|af)$/.test(l)?m:'“'+a+c})
  .replace(/(^|[^\S\n]|[(])“([^“”„«»]{1,120})“/g,'$1“$2”').replace(/«([^“”„«»]{0,120})“/g,'«$1»')}
function uiSzBau(g,v,l){var r=uiSzGanz(g,v,l);if(r!=null)return r;var S=uiSzSaetze(g),o=[],p=0;
  for(var i=0;o&&S.length>1&&i<S.length;i++){var s=S[i],n=(s.match(/@/g)||[]).length,w=v.slice(p,p+n),e=/¦?\s*¦?$/.exec(s)[0],k=s.slice(0,s.length-e.length);p+=n;
    r=uiSzGanz(k,w,l);if(r==null)r=uiSzStuecke(k,w,l);if(r==null)o=null;else o.push(r+e.replace(/¦/g,''))}
  if(!o||S.length<2){r=uiSzStuecke(g,v,l);if(r==null)return null;o=[r]}
  return uiSzZeichen(uiPunkt(o.join(''),l),l)}
function uiSatz2(t,l){if(t.length<6||t.length>700)return null;var I=uiSzIdx(),w=t.match(/[A-Za-zÄÖÜäöüß]{2,}/g)||[],K=[],da={};
  w.forEach(function(x){if(da[x])return;da[x]=1;(I[x]||[]).forEach(function(G){var v=uiSzPass(t,G.t);if(v)K.push({G:G,v:v})})});
  K.sort(function(a,b){return b.G.n-a.G.n||a.v.length-b.v.length||b.G.t.join('').length-a.G.t.join('').length});   /* 2.28: «Saldo am @:» vor «Saldo am @» */
  for(var i=0;i<K.length&&i<12;i++){var G=K[i].G,v=[],ok=true;K[i].v.forEach(function(x){if(!ok)return;var y=uiSzWert(x,l,G.s);if(y==null)ok=false;else v.push(y)});if(!ok)continue;var r=uiSzBau(G.g,v,l);if(r!=null&&r!==t)return r}
  return null}

