/* ⟪Baustein satz242⟫ */
/* ===== 2.42.0: Sätze mit eingesetzten Werten («Als Lieferant erfasst.») =====
   Im Wörterbuch steht «Als @ erfasst.». Wo der Satz erst am Bildschirm übersetzt wird, sucht diese Stufe das passende Muster: zuerst solche mit festem Anfang, und immer das mit den meisten festen Buchstaben. */
var UI_AT=null;
function uiAtListe(){if(UI_AT)return UI_AT;var M={},D=UI_I18N.en||{};Object.keys(D).forEach(function(k){if(k.indexOf('@')<0||k.indexOf('*')>=0||k.length>400||/[\w.]@[\w-]+\.\w/.test(k))return;
    var fest=k.replace(/[^A-Za-zÄÖÜäöüß]+/g,'').length;if(fest<8)return;var rx;try{rx=new RegExp('^'+k.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/@/g,'([\\s\\S]{1,160}?)').replace(/#/g,"(\\d[\\d.,'’]*)")+'$')}catch(e){return}
    var a=/^[^@#]{3}/.test(k)?k.slice(0,3):'';(M[a]=M[a]||[]).push({k:k,rx:rx,n:fest,p:k.match(/[@#]/g)})});
  Object.keys(M).forEach(function(a){M[a].sort(function(x,y){return y.n-x.n})});return UI_AT=M}
function uiAt(t,l,nurFest){if(t.length<9||t.length>700)return null;var M=uiAtListe(),L=M[t.slice(0,3)]||[],i,j,m,r;if(!nurFest)L=L.concat(M['']||[]);
  for(i=0;i<L.length;i++){m=L[i].rx.exec(t);if(!m)continue;r=uiLook(L[i].k,l);if(r==null||r===L[i].k)continue;var z=r.match(/[@#]/g)||[];if(z.length!==L[i].p.length)continue;
    var A=[],N=[];for(j=0;j<L[i].p.length;j++)(L[i].p[j]==='@'?A:N).push(m[j+1]);if(z.filter(function(c){return c==='@'}).length!==A.length)continue;
    return uiPl(r.replace(/[@#]/g,function(c){if(c==='#')return N.shift();var v=A.shift(),u=uiLook(v,l);if(u==null)try{u=uiDate(v,l)}catch(e){}return u==null?v:u}),l)}
  return null}
var uiTextV242s=uiText;uiText=function(t,l){if(!t||!l)return uiTextV242s.apply(this,arguments);var r;if(t.length>=12&&uiLook(t,l)==null){try{r=uiAt(t,l,true)}catch(e){r=null}if(r!=null)return r}
  r=uiTextV242s.apply(this,arguments);if(r==null)try{r=uiAt(t,l)}catch(e){}return r};

