/* ⟪Baustein wrechner⟫ */

/* ===== 2.9.9: Währungsrechner =====
   1) Die Euro-Box (Bezahlung in Euro) gibt es nur, wenn die Firma in Franken (CHF) rechnet; sonst war der Kurs falsch.
   2) Neuer Währungsrechner (Admin und Menü «Mehr»): alle Währungen, Kurs von Hand oder von der EZB holen,
      eigener Aufschlag (z. B. Kreditkarte), eingebauter Taschenrechner. Kurse merkt sich das Gerät pro Währungspaar. */
var eurBoxHTMLV299=eurBoxHTML;
eurBoxHTML=function(){try{if(sbCur()!=='CHF'||!eurKurs())return ''}catch(e){}return eurBoxHTMLV299.apply(this,arguments)};
var WR={von:null,nach:null,ausdruck:'',aufschlag:0};
function wrLs(k,v){try{if(v===undefined)return localStorage.getItem('davidsapp.wr.'+k);localStorage.setItem('davidsapp.wr.'+k,v)}catch(e){return null}}
function wrKurse(){try{return JSON.parse(wrLs('kurse')||'{}')||{}}catch(e){return {}}}
function wrKursGet(a,b){if(a===b)return {k:1};var K=wrKurse();if(K[a+'>'+b])return K[a+'>'+b];if(K[b+'>'+a]&&K[b+'>'+a].k>0)return {k:1/K[b+'>'+a].k,d:K[b+'>'+a].d,q:K[b+'>'+a].q};
  if(!eurKurs())return null;if(a==='CHF'&&b==='EUR')return {k:eurKurs(),q:'Admin'};if(a==='EUR'&&b==='CHF')return {k:1/eurKurs(),q:'Admin'};return null}
function wrKursSet(a,b,k,d,q){var K=wrKurse();K[a+'>'+b]={k:k,d:d||'',q:q||'von Hand'};delete K[b+'>'+a];wrLs('kurse',JSON.stringify(K))}
function wrName(c){try{var x=APP_CURS.filter(function(y){return y[0]===c})[0];return sprNameIn(c,'currency',x&&x[1]||c)}catch(e){return c}}
function wrOpts(sel){return APP_CURS.map(function(c){return c[0]==='-'?'<option disabled>──────────</option>':'<option value="'+c[0]+'"'+(sel===c[0]?' selected':'')+'>'+c[0]+' · '+esc(wrName(c[0]))+'</option>'}).join('')}
/* Taschenrechner: nur Zahlen, + − × ÷, Klammern und %, ohne eval */
function wrRechne(s){s=String(s||'').replace(/\s+/g,'').replace(/[×xX*]/g,'*').replace(/[÷:\/]/g,'/').replace(/[−–]/g,'-').replace(/'/g,'').replace(/,/g,'.');
  if(!s)return null;var i=0;
  function zahl(){var m=/^\d*\.?\d+(?:e[+-]?\d+)?/i.exec(s.slice(i));if(!m)throw 0;i+=m[0].length;var v=parseFloat(m[0]);if(s[i]==='%'){i++;v=v/100}return v}
  function faktor(){if(s[i]==='-'){i++;return -faktor()}if(s[i]==='+'){i++;return faktor()}if(s[i]==='('){i++;var v=summe();if(s[i]!==')')throw 0;i++;return v}return zahl()}
  function produkt(){var v=faktor();while(s[i]==='*'||s[i]==='/'){var o=s[i++],w=faktor();v=o==='*'?v*w:v/w}return v}
  function summe(){var v=produkt();while(s[i]==='+'||s[i]==='-'){var o=s[i++],w=produkt();v=o==='+'?v+w:v-w}return v}
  try{var r=summe();if(i!==s.length||!isFinite(r))return null;return r}catch(e){return null}}
function wrFmt(n,c){if(n==null||!isFinite(n))return '–';var d=/^(JPY|KRW|ISK|HUF|CLP|VND|IDR|PYG|UGX|XAF|XOF)$/.test(c)?0:G3[c]?3:2;
  var s=n.toFixed(d),p=s.split('.');p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,"'");return c+' '+p.join('.')}
function wrKursTxt(k){if(!(k>0))return '';var s=k>=100?k.toFixed(2):k>=1?k.toFixed(4):k.toPrecision(4);return s}
function wrHTML(){var v=WR.von,n=WR.nach,kk=wrKursGet(v,n),k=kk&&kk.k,betr=wrRechne(WR.ausdruck),au=+WR.aufschlag||0;
  var res=betr!=null&&k?betr*k:null,res2=res!=null&&au?res*(1+au/100):null;
  var keys=[['7'],['8'],['9'],['÷','/'],['4'],['5'],['6'],['×','*'],['1'],['2'],['3'],['−','-'],['0'],['.'],['%'],['+'],['(','('],[')',')'],['⌫','bs'],['C','c']];
  return '<div class="wr nocur">'+
    '<div class="wrrow"><label class="fld"><span class="lab">Von</span><select id="wrVon" class="notr">'+wrOpts(v)+'</select></label>'+
    '<button type="button" class="btn wrswap" data-act="wr-swap" aria-label="Tauschen">⇄</button>'+
    '<label class="fld"><span class="lab">Nach</span><select id="wrNach" class="notr">'+wrOpts(n)+'</select></label></div>'+
    '<div class="wrkurs"><label class="fld"><span class="lab">Kurs: 1 <span class="notr">'+v+'</span> = … <span class="notr">'+n+'</span></span><input id="wrKurs" inputmode="decimal" value="'+(k?wrKursTxt(k):'')+'" placeholder="z. B. 1.05"></label>'+
    '<button type="button" class="btn sm" data-act="wr-ezb">Kurs online holen</button></div>'+
    '<p class="fhint" id="wrQ">'+(kk&&k?(kk.q==='online'||kk.q==='EZB'?'Tageskurs von frankfurter.dev (Zentralbanken) vom '+esc(kk.d||'')+'.':kk.q==='Admin'?'Kurs aus Admin › Rechnungswesen › Preise.':'Von Hand eingetragen'+(kk.d?' am '+esc(kk.d):'')+'.'):'Noch kein Kurs: von Hand eintragen oder online holen.')+'</p>'+
    '<label class="fld"><span class="lab">Betrag in <span class="notr">'+v+'</span> (rechnen geht auch: 120+35*2)</span><input id="wrAus" inputmode="decimal" value="'+esc(WR.ausdruck)+'" placeholder="0"></label>'+
    '<div class="wrres"><div><span>'+(betr!=null?esc(wrFmt(betr,v)):'')+'</span><b>'+(res!=null?esc(wrFmt(res,n)):'–')+'</b></div>'+(res2!=null?'<div><span>mit '+esc(String(au))+' % Aufschlag</span><b>'+esc(wrFmt(res2,n))+'</b></div>':'')+'</div>'+
    '<div class="wrkeys">'+keys.map(function(x){return '<button type="button" class="wrk" data-act="wr-key" data-k="'+esc(x[1]||x[0])+'">'+x[0]+'</button>'}).join('')+'</div>'+
    '<label class="fld wrau"><span class="lab">Aufschlag (%), z. B. Kreditkarte</span><input id="wrAuf" inputmode="decimal" value="'+(au||'')+'" placeholder="0"></label>'+
    '</div>'}
function wrStyle(){if(document.getElementById('wrCss'))return;var st=document.createElement('style');st.id='wrCss';st.textContent=
  '.wr .wrrow{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:end}.wr .wrswap{min-height:46px;margin-bottom:12px}'+
  '.wr .wrkurs{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end}.wr .wrkurs .btn{margin-bottom:12px}'+
  '.wr .wrkeys{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:4px 0 12px}'+
  '.wr .wrk{min-height:46px;border-radius:12px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);font-size:19px;font-weight:600}'+
  '.wr .wrres{margin:0 0 12px;border-radius:12px;background:var(--surface-2);padding:10px 14px}.wr .wrres div{display:flex;justify-content:space-between;gap:10px;align-items:baseline;padding:4px 0}'+
  '.wr .wrres b{font-size:22px}.wr .wrres span{color:var(--ink-3)}';document.head.appendChild(st)}
function wrOeffnen(betrag){wrStyle();var c='CHF';try{c=sbCur()}catch(e){}
  WR.von=wrLs('von')||c;WR.nach=wrLs('nach')||(c==='EUR'?'CHF':'EUR');if(WR.von===WR.nach)WR.nach=WR.von==='EUR'?'CHF':'EUR';
  WR.ausdruck=betrag!=null&&betrag!==''?String(betrag):'';WR.aufschlag=+wrLs('auf')||0;
  openDialog('<h2>Währungsrechner</h2><div id="wrBox">'+wrHTML()+'</div><div class="foot"><button class="btn primary" data-act="dlg-close">Schliessen</button></div>',{center:true})}
function wrNeu(fokus){var b=document.getElementById('wrBox');if(!b)return;var pos=null,el=document.activeElement;if(el&&el.id&&el.selectionStart!=null)pos=[el.id,el.selectionStart];
  b.innerHTML=wrHTML();var f=document.getElementById(fokus||(pos&&pos[0])||'');if(f&&f.focus){f.focus();try{var p=pos&&pos[0]===f.id?pos[1]:f.value.length;f.setSelectionRange(p,p)}catch(e){}}}
function wrErgebnisNur(){var b=document.getElementById('wrBox');if(!b)return;var t=document.createElement('div');t.innerHTML=wrHTML();var r=t.querySelector('.wrres'),q=b.querySelector('.wrres');if(r&&q)q.replaceWith(r)}
async function wrEzb(){var v=WR.von,n=WR.nach;
  try{var r=await fetch('https://api.frankfurter.dev/v2/rate/'+encodeURIComponent(v.toLowerCase())+'/'+encodeURIComponent(n.toLowerCase()));if(!r.ok)throw new Error(r.status);
    var j=await r.json(),k=+(j&&(j.rate!=null?j.rate:(j.rates&&j.rates[n])));if(!(k>0))throw new Error('kein Kurs');
    var dt=String(j.date||'').split('-').reverse().join('.');wrKursSet(v,n,k,dt,'online');wrNeu();toast('Kurs geholt: 1 '+v+' = '+wrKursTxt(k)+' '+n)}
  catch(e){toast('Für dieses Währungspaar gibt es online keinen Kurs (oder kein Internet). Bitte von Hand eintragen.')}}
document.addEventListener('input',function(e){var t=e.target;if(!t||!t.closest||!t.closest('#wrBox'))return;
  if(t.id==='wrAus'){WR.ausdruck=t.value;wrErgebnisNur()}
  else if(t.id==='wrAuf'){var a=parseFloat(String(t.value).replace(',','.'));WR.aufschlag=a>=0&&a<100?a:0;wrLs('auf',String(WR.aufschlag));wrErgebnisNur()}
  else if(t.id==='wrKurs'){var k=parseFloat(String(t.value).replace(/'/g,'').replace(',','.'));if(k>0){var d=new Date();wrKursSet(WR.von,WR.nach,k,isoOf(d.getTime()).split('-').reverse().join('.'),'von Hand');wrErgebnisNur();var q=document.getElementById('wrQ');if(q)q.textContent='Von Hand eingetragen.'}}});
document.addEventListener('change',function(e){var t=e.target;if(!t||!t.closest||!t.closest('#wrBox'))return;
  if(t.id==='wrVon'||t.id==='wrNach'){WR[t.id==='wrVon'?'von':'nach']=t.value;wrLs('von',WR.von);wrLs('nach',WR.nach);wrNeu(t.id)}});
document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-act^="wr-"]');if(!b)return;var a=b.dataset.act;e.preventDefault();e.stopPropagation();
  if(a==='wr-open'){wrOeffnen(b.dataset.v);return}
  if(a==='wr-swap'){var x=WR.von;WR.von=WR.nach;WR.nach=x;wrLs('von',WR.von);wrLs('nach',WR.nach);wrNeu();return}
  if(a==='wr-ezb'){wrEzb();return}
  if(a==='wr-key'){var k=b.dataset.k;if(k==='c')WR.ausdruck='';else if(k==='bs')WR.ausdruck=WR.ausdruck.slice(0,-1);else WR.ausdruck+=k;
    var i=document.getElementById('wrAus');if(i)i.value=WR.ausdruck;wrErgebnisNur()}},true);
/* Einstieg: im Menü statt «Euro-Rechner», in der Euro-Box zusätzlich, und im Admin unter Rechnung */
document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-act="eur-open"]');if(!b)return;
  if(b.closest('.eurbox'))return;e.preventDefault();e.stopPropagation();wrOeffnen('')},true);

