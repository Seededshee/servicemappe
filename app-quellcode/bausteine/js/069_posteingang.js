/* ⟪Baustein posteingang⟫ */

/* ---------- 2.20: Posteingang ----------
   Holt neue E-Mails der geprüften Konten über die sync.php, speichert jede als Datensatz «mailin» (verschlüsselt,
   auf allen Geräten), ordnet sie selbst zu (Kunde über die Absender-Adresse, Auftrag über die Antwort auf eine Mail
   aus der App oder die Auftragsnummer im Betreff) und zeigt sie im Protokoll von Kunde und Auftrag.
   Gespeichert wird der Text; Originalansicht und Anhänge lädt die App beim Öffnen vom Anbieter.
   E-Mail-Seite: Posteingang · Gesendet · Kontakte · Einstellungen. */
(function(){var st=document.createElement('style');st.textContent=
  '.peleiste{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin:0 0 10px}.peleiste .grow{flex:1 1 auto}.peleiste small{color:var(--ink-3);font-size:13px}'+
  '.pechips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.pechips button{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface);font-size:14px;color:var(--ink-2)}'+
  '.pechips button[aria-pressed="true"]{border-color:var(--btn);background:var(--btn);color:var(--btn-ink)}.pechips .cnt{color:inherit;opacity:.85;font-size:12.5px}'+
  '.perow{display:grid;grid-template-columns:14px minmax(0,1fr) auto;gap:2px 10px;width:100%;text-align:start;padding:10px 8px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer}'+
  '.perow:hover{background:var(--surface-2)}.perow .dot{width:9px;height:9px;border-radius:50%;margin-top:6px;background:transparent}.perow.neu .dot{background:var(--btn)}'+
  '.perow .w{font-size:13px;color:var(--ink-3);white-space:nowrap}.perow b,.perow .s{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.perow .s{grid-column:2/4;font-size:14px;color:var(--ink-2)}'+
  '.perow.neu b{font-weight:700}.perow:not(.neu) b{font-weight:500}.perow .tags{grid-column:2/4;display:flex;flex-wrap:wrap;gap:4px;margin-top:2px}.perow .tags span{font-size:11.5px;padding:1px 8px;border-radius:999px;background:var(--surface-2);color:var(--ink-2)}'+
  '.pekv{display:grid;grid-template-columns:max-content 1fr;gap:3px 12px;margin:0 0 10px;font-size:14px}.pekv dt{color:var(--ink-3)}.pekv dd{margin:0;overflow-wrap:anywhere}'+
  '.pezu{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:8px 10px;border-radius:10px;background:var(--surface-2);margin:0 0 10px;font-size:14px}'+
  '.pebody{white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px;line-height:1.5;max-height:52vh;overflow:auto;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}'+
  '.peframe{width:100%;height:min(60vh,640px);border:1px solid var(--line);border-radius:10px;background:#fff}'+
  '.peanh{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}.peanh button{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--line-strong);background:var(--surface);font-size:13.5px;max-width:100%}'+
  '.peanh button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.peanh svg{width:16px;height:16px;flex:none}'+
  '.pesuche{margin:8px 0 0}.pesuche .kmhits{max-height:200px}'+
  '@media(max-width:640px){.pekv{grid-template-columns:1fr}.pekv dt{margin-top:4px}}';
  document.head.appendChild(st)})();

/* 2.28.1: Datenart eintragen. Ohne diesen Eintrag galten empfangene E-Mails nach einem Neustart als «aus einer neueren App-Version» und verschwanden
   aus dem Eingang; andere Geräte zeigten sie gar nicht. Alles bisher Gespeicherte kommt mit dieser Version von selbst zurück. */
KINDS.mailin=1;
var PE={laedt:false,am:0,filter:'neu',konto:'',fehler:{},info:{},roh:{},zeigen:40,bilder:false};
function peBin(u8){var s='';for(var i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return s}
function peU8(s){var u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;return u}
function peCs(c){c=String(c||'').trim().toLowerCase().replace(/^["']|["']$/g,'');
  var m={'utf8':'utf-8','latin1':'iso-8859-1','latin-1':'iso-8859-1','cp1252':'windows-1252','ks_c_5601-1987':'euc-kr','gb2312':'gbk','x-unknown':'utf-8','unknown-8bit':'utf-8','ansi_x3.4-1968':'us-ascii','ascii':'us-ascii','x-mac-roman':'macintosh'};return m[c]||c||'utf-8'}
/* Bytes (als Binär-Text) in Text umwandeln */
function peText(bin,cs){var u=peU8(bin);cs=peCs(cs);
  if(cs==='us-ascii'||cs==='utf-8'){try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){if(cs==='utf-8')return new TextDecoder('utf-8').decode(u);cs='windows-1252'}}
  try{return new TextDecoder(cs).decode(u)}catch(e){try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e2){return new TextDecoder('windows-1252').decode(u)}}}
function peQP(s){return s.replace(/=\r?\n/g,'').replace(/=([0-9A-Fa-f]{2})/g,function(m,h){return String.fromCharCode(parseInt(h,16))})}
function peB64(s){s=s.replace(/[^A-Za-z0-9+\/]/g,'');var r=s.length%4;if(r===1)s=s.slice(0,-1);else if(r)s+=r===2?'==':'=';try{return atob(s)}catch(e){return ''}}
/* Kopfzeilen: «=?charset?B|Q?…?=» (RFC 2047), sonst UTF-8 oder Latin-1 */
function peWort(v){v=String(v||'');
  return v.replace(/(=\?[^?\s]+\?[bBqQ]\?[^?\s]*\?=)\s+(?==\?[^?\s]+\?[bBqQ]\?)/g,'$1').replace(/=\?([^?\s]+)\?([bBqQ])\?([^?\s]*)\?=/g,function(m,cs,enc,t){
    try{var b=enc.toUpperCase()==='B'?peB64(t):peQP(t.replace(/_/g,' '));return peText(b,cs.split('*')[0])}catch(e){return m}})}
function peKopf(bin){if(/[\x80-\xff]/.test(bin))bin=peText(bin,'us-ascii');/* 8-Bit-Kopfzeilen: UTF-8, sonst Windows-1252 */
  var L={},z=bin.replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/);z.forEach(function(x){var i=x.indexOf(':');if(i<1)return;var n=x.slice(0,i).trim().toLowerCase();(L[n]=L[n]||[]).push(x.slice(i+1).trim())});return L}
function pe1(K,n){return (K[n]&&K[n][0])||''}
/* «text/plain; charset=utf-8; name*0*=…» mit RFC 2231 */
function peParam(v){v=String(v||'');var r={wert:'',p:{}},teile=[],q=false,cur='';
  for(var i=0;i<v.length;i++){var c=v[i];if(c==='"'&&v[i-1]!=='\\')q=!q;if(c===';'&&!q){teile.push(cur);cur=''}else cur+=c}teile.push(cur);
  r.wert=teile.shift().trim().toLowerCase();var fort={};
  teile.forEach(function(t){var i=t.indexOf('=');if(i<1)return;var n=t.slice(0,i).trim().toLowerCase(),w=t.slice(i+1).trim();if(w[0]==='"')w=w.slice(1,-1).replace(/\\(.)/g,'$1');
    var m=/^([^*]+)\*(\d+)?(\*)?$/.exec(n);if(m){(fort[m[1]]=fort[m[1]]||[]).push({i:+(m[2]||0),w:w,enc:!!m[3]||(!m[2]&&/\*$/.test(n))})}else r.p[n]=w});
  Object.keys(fort).forEach(function(n){var L=fort[n].sort(function(a,b){return a.i-b.i}),cs='utf-8',out='';
    L.forEach(function(x,j){var w=x.w;if(x.enc){if(j===0){var p=w.split("'");if(p.length>=3){cs=p[0]||'utf-8';w=p.slice(2).join("'")}}w=peText(w.replace(/%([0-9A-Fa-f]{2})/g,function(m,h){return String.fromCharCode(parseInt(h,16))}),cs)}out+=w});r.p[n]=out});
  return r}
function peAdressen(v){v=peWort(v);var out=[],cur='',q=false,w=0;
  for(var i=0;i<v.length;i++){var c=v[i];if(c==='"')q=!q;else if(!q&&c==='<')w++;else if(!q&&c==='>')w--;if(c===','&&!q&&w<=0){out.push(cur);cur=''}else cur+=c}out.push(cur);
  return out.map(function(s){s=s.replace(/^[^:<"]*:(?=[^@]*@)/,'').replace(/;\s*$/,'').trim();var m=/^(.*?)<([^>]+)>\s*$/.exec(s);
    if(m)return {n:m[1].trim().replace(/^"|"$/g,'').replace(/\\"/g,'"').trim(),a:m[2].trim()};var a=s.replace(/\(.*?\)/g,'').trim();return {n:'',a:a}}).filter(function(x){return /@/.test(x.a)})}
/* ganze Nachricht zerlegen */
function peParse(bin){var res={text:'',html:'',anh:[],cid:{}};
  function teil(b,tiefe){var p=b.search(/\r?\n\r?\n/),kopf=p<0?b:b.slice(0,p),body=p<0?'':b.slice(p).replace(/^\r?\n\r?\n/,'');var K=peKopf(kopf);
    var ct=peParam(pe1(K,'content-type')||'text/plain'),cd=peParam(pe1(K,'content-disposition')),te=pe1(K,'content-transfer-encoding').toLowerCase().trim(),typ=ct.wert||'text/plain';
    if(tiefe===0){res.K=K}
    if(/^multipart\//.test(typ)&&ct.p.boundary&&tiefe<12){var g='--'+ct.p.boundary,stuecke=[],i=0,s=0,re=new RegExp('(^|\\r?\\n)'+g.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(--)?[ \\t]*(?=\\r?\\n|$)','g'),m,erst=null;
      while((m=re.exec(body))){if(erst!==null)stuecke.push(body.slice(erst,m.index));erst=m.index+m[0].length;if(m[2])break;}
      stuecke=stuecke.map(function(x){return x.replace(/^\r?\n/,'')});
      if(typ==='multipart/alternative'){var t0=res.text,h0=res.html;stuecke.forEach(function(x){teil(x,tiefe+1)});return}
      stuecke.forEach(function(x){teil(x,tiefe+1)});return}
    var daten=te==='base64'?peB64(body):te==='quoted-printable'?peQP(body):body,name=cd.p.filename||ct.p.name||'',cid=pe1(K,'content-id').replace(/^<|>$/g,'');
    if(name)name=peWort(name);var anhang=cd.wert==='attachment'||(name&&!/^text\/(plain|html)$/.test(typ));
    if(typ==='message/rfc822'){res.anh.push({name:name||((peWort(pe1(peKopf(daten.split(/\r?\n\r?\n/)[0]),'subject'))||'Nachricht')+'.eml'),typ:'message/rfc822',bin:daten});return}
    if(!anhang&&typ==='text/plain'){var t=peText(daten,ct.p.charset);if((ct.p.format||'').toLowerCase()==='flowed')t=t.split(/\r?\n/).reduce(function(o,l){if(o.w)o.L[o.L.length-1]+=l;else o.L.push(l);o.w=/ $/.test(l)&&l!=='-- ';return o},{L:[],w:false}).L.join('\n');res.text=res.text?res.text+'\n\n'+t:t;return}
    if(!anhang&&typ==='text/html'){var h=peText(daten,ct.p.charset);res.html=res.html?res.html+h:h;return}
    if(/^text\/(plain|html)$/.test(typ)&&!name&&tiefe===0){res.text=peText(daten,ct.p.charset);return}
    var a={name:name||(cid?'Bild':'Anhang'),typ:typ,bin:daten,cid:cid,inline:cd.wert==='inline'||(!!cid&&!name)};if(cid)res.cid[cid]=a;if(!(a.inline&&cid&&!name))res.anh.push(a);else res.inlineBilder=(res.inlineBilder||0)+1}
  teil(bin,0);var K=res.K||{};
  res.von=peAdressen(pe1(K,'from'))[0]||{n:'',a:''};res.an=peAdressen((K.to||[]).join(', '));res.cc=peAdressen((K.cc||[]).join(', '));res.rt=(peAdressen(pe1(K,'reply-to'))[0]||{}).a||'';
  res.betreff=peWort(pe1(K,'subject')).replace(/\s+/g,' ').trim();var d=Date.parse(pe1(K,'date').replace(/\s*\(.*\)\s*$/,''));res.datum=isFinite(d)?d:0;
  res.msgid=(pe1(K,'message-id').match(/<[^>]+>/)||[''])[0];res.irt=(pe1(K,'in-reply-to').match(/<[^>]+>/)||[''])[0];res.refs=(pe1(K,'references').match(/<[^>]+>/g)||[]).slice(-12);
  if(!res.text&&res.html)res.text=peHtmlText(res.html);
  return res}
function peHtmlText(h){try{var d=new DOMParser().parseFromString(String(h),'text/html');[].forEach.call(d.querySelectorAll('script,style,head,title'),function(x){x.remove()});
    [].forEach.call(d.querySelectorAll('br'),function(x){x.replaceWith('\n')});[].forEach.call(d.querySelectorAll('p,div,tr,li,h1,h2,h3,h4,blockquote,table'),function(x){x.insertAdjacentText('afterend','\n')});
    [].forEach.call(d.querySelectorAll('a[href^="http"]'),function(x){var u=x.getAttribute('href');if(u&&x.textContent.trim()&&x.textContent.indexOf(u)<0&&u.length<200)x.insertAdjacentText('afterend',' ('+u+')')});
    return (d.body?d.body.textContent:'').replace(/\u00a0/g,' ').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim()}catch(e){return String(h).replace(/<[^>]+>/g,' ')}}

/* ---------- Konten mit Posteingang, gespeicherte Nachrichten ---------- */
function peKonten(){try{return ekAlle().filter(function(k){return ekGehoertMir(k)&&e2Nutzbar(k)})}catch(e){return []}}
/* Wem ein Konto gehört: 'team' oder die Person; neu gelesen nur bei Änderungen (die Listen fragen für jede E-Mail). weg: entfernte Konten */
var PEK={};
function peInh(id,nurDa){var st=Store.cases.get('settings')||null,vb=typeof EG!=='undefined'&&EG.vb||null;
  if(!PEK.da||PEK.s!==st||PEK.t!==(st&&st.updatedAt)||PEK.v!==vb){var d={};try{ekAlle().forEach(function(k){d[k.id]=k.inh||'team'})}catch(e){}
    PEK={da:d,weg:(st&&st.v&&st.v.mailKontenWeg)||{},s:st,t:st&&st.updatedAt,v:vb}}
  return PEK.da[id]||(nurDa?'':PEK.weg[id]||'')}
/* 2.28.1: Ein gemeinsames Konto lesen alle, ein persönliches nur die Person, auch wenn das Konto später entfernt wurde. Ohne Angabe zählt, wer die
   E-Mail abgeholt hat. Gibt es die Person im Team nicht mehr, sieht sie der Admin. (Zugeordnete E-Mails stehen zusätzlich beim Kunden.) */
function peSichtbar(m){var i=peInh(m.konto)||m.inh||m.createdBy||'team';return i==='team'||i===ekMein()||(!rec(i)&&isAdmin())}
/* Konto entfernt und neu verbunden: Dieselbe E-Mail ist zweimal da. Die neue Fassung übernimmt, was von Hand erledigt war, die alte fällt weg. */
function peDoppelte(){var L=recs('mailin').slice(),W={},n=0,s=function(m){return String(m.kadr||'').toLowerCase()+'|'+m.msgid};
  L.forEach(function(m){if(m.msgid&&peInh(m.konto,true))W[s(m)]=m});
  L.forEach(function(m){if(!m.msgid||peInh(m.konto,true))return;var x=W[s(m)];if(!x)return;var u=peUebernimm(x,m);if(u)touch(x,{meta:true});
    if(m.auftragId&&m.auftragId!==x.auftragId)peVomAuftrag(m,m.auftragId);else if(m.auftragId){var a=rec(m.auftragId);if(a&&(a.mails||[]).some(function(y){return y.id===m.id})){peVomAuftrag(m,a.id);peAnAuftrag(x)}}
    delRec(m);n++});return n}
/* Von Hand Zugeordnetes, «gelesen» und «beantwortet» aus der Fassung «alt» in die Fassung «neu» übernehmen */
function peUebernimm(neu,alt){var u=false,frisch=(neu.updatedAt||0)-(neu.am||0)<60000;
  if(alt.zuHand&&!neu.zuHand){['kundeId','auftragId','kontaktId'].forEach(function(f){neu[f]=alt[f]||null});neu.zuHand=alt.zuHand;u=true}
  if(alt.beantwortet&&!neu.beantwortet){neu.beantwortet=alt.beantwortet;u=true}
  if(alt.gelesen&&!neu.gelesen&&(frisch||neu.beantwortet)){neu.gelesen=true;u=true}
  return u}
/* Zwei Geräte holen dieselbe E-Mail selbst ab: Sonst überschriebe die später geholte Fassung, was am anderen Gerät schon erledigt ist */
var mergeIncomingV2281=mergeIncoming;mergeIncoming=async function(d){
  if(d&&d.kind==='mailin'&&!d.deleted&&typeof d.id==='string'){var l=Store.cases.get(d.id);
    if(l&&!l.deleted&&l.kind==='mailin'&&!(l._v&&d._v)&&(l.updatedAt||0)!==(d.updatedAt||0)){var li=(l.updatedAt||0)>(d.updatedAt||0),neu=clone(li?l:d);
      if(peUebernimm(neu,li?d:l)){neu.updatedAt=(neu.updatedAt||0)+1;d=neu}}}
  return mergeIncomingV2281.call(this,d)};
function peAlle(){return recs('mailin').filter(peSichtbar).sort(function(a,b){return (b.datum||b.am||0)-(a.datum||a.am||0)})}
function peNeuZahl(){if(!pMail())return 0;var n=0;recs('mailin').forEach(function(m){if(!m.gelesen&&!m.erledigt&&peSichtbar(m))n++});return n}
async function peId(k){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k));return 'mi'+egHex(b).slice(0,30)}
function peName(x){return x?(x.n||x.a||''):''}
/* Zuordnung: Antwort auf eine Mail aus der App, sonst Absender-Adresse und Auftragsnummer im Betreff */
function peZuordnen(m){var ids=[m.irt].concat(m.refs||[]).filter(Boolean);
  if(ids.length){var q=recs('mailout').filter(function(o){return o.msgid&&ids.indexOf(o.msgid)>=0})[0]||recs('mailin').filter(function(o){return o.id!==m.id&&o.msgid&&ids.indexOf(o.msgid)>=0&&(o.kundeId||o.auftragId)})[0];
    if(q){if(q.kundeId)m.kundeId=q.kundeId;if(q.auftragId&&rec(q.auftragId))m.auftragId=q.auftragId}}
  var a=String((m.von&&m.von.a)||'').toLowerCase();
  if(!m.kundeId&&a){var K=recs('kunde').filter(function(k){return String(k.email||'').toLowerCase()===a});if(K.length===1)m.kundeId=K[0].id;
    if(!K.length){var C=recs('kontakt').filter(function(c){return String(c.email||'').toLowerCase()===a});if(C.length===1)m.kontaktId=C[0].id}}
  if(!m.auftragId&&m.betreff){var A=recs('auftrag').filter(function(x){return x.nr&&String(x.nr).length>=4&&(!m.kundeId||x.kundeId===m.kundeId)&&new RegExp('(^|[^0-9A-Za-z])'+String(x.nr).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^0-9A-Za-z])').test(m.betreff)});
    if(A.length===1){m.auftragId=A[0].id;if(!m.kundeId&&A[0].kundeId)m.kundeId=A[0].kundeId}}
  if(m.auftragId)peAnAuftrag(m)}
function peAnAuftrag(m){var a=rec(m.auftragId);if(!a||(a.mails||[]).some(function(x){return x.id===m.id}))return;
  a.mails=(a.mails||[]).concat([{id:m.id,at:m.datum||m.am,kind:'ein',subject:m.betreff,to:'',von:(m.von&&m.von.a)||'',via:'Eingang'}]);touch(a,{meta:true,now:true})}
function peVomAuftrag(m,aid){var a=rec(aid);if(!a)return;var n=(a.mails||[]).filter(function(x){return x.id!==m.id});if(n.length!==(a.mails||[]).length){a.mails=n;touch(a,{meta:true,now:true})}}

/* ---------- Abholen ---------- */
async function peAbrufen(laut,aelter){if(PE.laedt||!Auth.unlocked||!pMail())return;var K=peKonten();if(!K.length){if(laut)toast('Noch kein geprüftes E-Mail-Konto.');return}
  PE.laedt=true;peZeichnen();var neu=0,budget=25;
  try{for(var i=0;i<K.length;i++){var k=K[i];if(PE.konto&&aelter&&PE.konto!==k.id)continue;
      try{var info=PE.info[k.id]||{},r=await ekRuf('a=post-liste',{key:true,body:{id:k.id,max:30,bis:aelter?(info.bis||0):0},timeout:90000});delete PE.fehler[k.id];
        PE.info[k.id]={gesamt:r.gesamt,ungelesen:r.ungelesen,bis:aelter||!info.bis||info.bis>r.bis?r.bis:info.bis,mehr:r.mehr,proto:r.proto,uidv:r.uidvalidity||''};
        for(var j=0;j<(r.liste||[]).length;j++){var it=r.liste[j],id=await peId(k.id+'|'+(r.uidvalidity||'')+'|'+it.uid),alt=Store.cases.get(id);
          if(alt){if(!alt.deleted&&r.proto==='imap'){var gl=(it.flags||[]).indexOf('\\Seen')>=0;if(!!alt.gelesen!==gl){alt.gelesen=gl;touch(alt,{meta:true})}}continue}
          var bt='';try{bt=peParse(peBin(b64d(it.kopf||''))+'\r\n\r\n').betreff}catch(e){}if(typeof aubEigeneMail==='function'&&aubEigeneMail(bt))continue;   /* 2.33: eigene Backup-E-Mails nicht anzeigen und nicht laden */
          if(budget<=0){PE.rest=true;continue}budget--;
          var h=await ekRuf('a=post-holen',{key:true,body:{id:k.id,uid:it.uid},timeout:120000}),p=peParse(peBin(b64d(h.roh||'')));
          var m=newRec('mailin',{id:id,konto:k.id,inh:k.inh||'team',kadr:k.adresse,uid:String(it.uid),uidv:String(r.uidvalidity||''),proto:r.proto,msgid:p.msgid,irt:p.irt,refs:p.refs,von:p.von,an:p.an.slice(0,30),cc:p.cc.slice(0,30),rt:p.rt,
            betreff:p.betreff.slice(0,300),datum:p.datum||Date.parse(String(it.datum||'').replace(/^(\d+)-(\w+)-(\d+)/,'$2 $1 $3'))||Date.now(),text:String(p.text||'').slice(0,60000),
            anh:p.anh.map(function(x){return {name:String(x.name).slice(0,160),typ:x.typ,gr:x.bin.length}}).slice(0,40),html:!!p.html,gekuerzt:!!h.gekuerzt,gelesen:r.proto==='imap'&&(it.flags||[]).indexOf('\\Seen')>=0,am:Date.now()});
          try{peZuordnen(m)}catch(e){console.warn(e)}touch(m,{now:true});neu++}}
      catch(x){PE.fehler[k.id]=egFehlerText(x)}}
    if(budget>0)PE.rest=false;try{peDoppelte()}catch(e){console.warn(e)}}
  finally{PE.laedt=false;PE.am=Date.now();peZeichnen()}
  if(laut)toast(neu===1?'1 neue E-Mail.':neu?neu+' neue E-Mails.':'Keine neuen E-Mails.')}
function peZeichnen(){try{var c=document.getElementById('pePost');if(c){var d=document.createElement('div');d.innerHTML=pePostHTML();c.replaceWith(d.firstChild)}
  var n=peNeuZahl(),b=document.querySelector('[data-act="pe-seite"][data-v="post"] .cnt');if(b)b.textContent=n?String(n):''}catch(e){}}

/* ---------- Liste ---------- */
function peFiltern(L){var f=PE.filter;if(PE.konto)L=L.filter(function(m){return m.konto===PE.konto});
  return L.filter(function(m){return f==='neu'?!m.gelesen&&!m.erledigt:f==='kunden'?!!(m.kundeId||m.auftragId)&&!m.erledigt:f==='ohne'?!m.kundeId&&!m.auftragId&&!m.kontaktId&&!m.erledigt:f==='erledigt'?!!m.erledigt:!m.erledigt})}
function peZeileHTML(m){var k=m.kundeId?rec(m.kundeId):null,a=m.auftragId?rec(m.auftragId):null,t=[],d=new Date(m.datum||m.am||0),heute=new Date().toDateString()===d.toDateString();
  if(k)t.push('<span class="notr">'+esc(kShort(k))+'</span>');if(a&&a.nr)t.push('<span><span>Auftrag</span> <span class="notr">'+esc(a.nr)+'</span></span>');if((m.anh||[]).length)t.push('<span>'+(m.anh.length===1?'1 Anhang':m.anh.length+' Anhänge')+'</span>');if(m.beantwortet)t.push('<span>Beantwortet</span>');
  return '<button type="button" class="perow'+(m.gelesen?'':' neu')+'" data-act="pe-zeige" data-id="'+esc(m.id)+'"><span class="dot"></span><b class="notr">'+esc(peName(m.von)||'?')+'</b><span class="w notr">'+esc(heute?pad2(d.getHours())+':'+pad2(d.getMinutes()):fmtDate(isoOf(d.getTime())))+'</span>'+
    '<span class="s notr">'+esc(m.betreff||'')+'</span>'+(m.betreff?'':'<span class="s">(ohne Betreff)</span>')+(t.length?'<span class="tags">'+t.join('')+'</span>':'')+'</button>'}
function pePostHTML(){var K=peKonten(),h='<div class="card" id="pePost"><h2>Posteingang</h2>';
  if(!srvBereit())return h+'<div class="note" style="margin:0">Den Posteingang liest die App über den eigenen Server (Webspace). Ohne Server: E-Mails in der Mail-App des Geräts lesen.</div></div>';
  if(!K.length)return h+'<div class="emptyline">Noch kein geprüftes E-Mail-Konto.</div><div class="actions"><button type="button" class="btn primary" data-act="ek-einst">'+I.plus+'E-Mail-Konto verbinden</button></div></div>';
  var L=peAlle(),F=peFiltern(L),cnt=function(f){var o=PE.filter;PE.filter=f;var n=peFiltern(L).length;PE.filter=o;return n};
  h+='<div class="peleiste"><button type="button" class="btn sm" data-act="pe-abrufen"'+(PE.laedt?' disabled':'')+'>'+I.sync+(PE.laedt?'Wird abgerufen …':'Abrufen')+'</button><span class="grow"></span>'+(PE.am?'<small><span>Zuletzt</span> <span class="notr">'+esc(fmtStamp(PE.am).split(', ')[1]||'')+'</span></small>':'')+'</div>';
  if(K.length>1)h+='<div class="pechips" role="group"><button type="button" data-act="pe-konto" data-v="" aria-pressed="'+!PE.konto+'">Alle Konten</button>'+K.map(function(k){return '<button type="button" data-act="pe-konto" data-v="'+esc(k.id)+'" aria-pressed="'+(PE.konto===k.id)+'" class="notr">'+esc(k.adresse)+'</button>'}).join('')+'</div>';
  h+='<div class="pechips" role="group">'+[['neu','Neu'],['alle','Alle'],['kunden','Kunden'],['ohne','Nicht zugeordnet'],['erledigt','Erledigt']].map(function(x){var n=x[0]==='neu'||x[0]==='ohne'?cnt(x[0]):0;
    return '<button type="button" data-act="pe-filter" data-v="'+x[0]+'" aria-pressed="'+(PE.filter===x[0])+'">'+x[1]+(n?' <span class="cnt">'+n+'</span>':'')+'</button>'}).join('')+'</div>';
  Object.keys(PE.fehler).forEach(function(id){var k=K.filter(function(x){return x.id===id})[0];if(k)h+='<div class="note warn" style="margin:0 0 10px"><span class="notr">'+esc(k.adresse)+'</span>: '+ekFehlerHTML(PE.fehler[id])+'</div>'});
  h+=F.length?F.slice(0,PE.zeigen).map(peZeileHTML).join(''):'<div class="emptyline">'+(PE.filter==='neu'?'Keine neuen E-Mails.':'Keine E-Mails.')+'</div>';
  var mehrSrv=K.some(function(k){return (PE.info[k.id]||{}).mehr});
  if(F.length>PE.zeigen||PE.rest||mehrSrv)h+='<div class="actions" style="margin-top:10px">'+(F.length>PE.zeigen?'<button type="button" class="btn sm" data-act="pe-mehr">Mehr anzeigen</button>':'')+
    (PE.rest?'<button type="button" class="btn sm" data-act="pe-abrufen">Weitere abholen</button>':mehrSrv&&PE.filter!=='neu'?'<button type="button" class="btn sm" data-act="pe-aelter">Ältere vom Server holen</button>':'')+'</div>';
  if(!PE.am&&!PE.laedt)setTimeout(function(){peAbrufen(false)},0);
  return h+'</div>'}

/* ---------- Lesen ---------- */
async function peRoh(m){if(PE.roh[m.id])return PE.roh[m.id];var h=await ekRuf('a=post-holen',{key:true,body:{id:m.konto,uid:m.uid},timeout:120000});var p=peParse(peBin(b64d(h.roh||'')));p.gekuerzt=!!h.gekuerzt;PE.roh={};PE.roh[m.id]=p;return p}
function peZuHTML(m){var k=m.kundeId?rec(m.kundeId):null,a=m.auftragId?rec(m.auftragId):null,c=m.kontaktId?rec(m.kontaktId):null,h='<div class="pezu" id="peZu">';
  if(k)h+='<span>Kunde:</span> <button type="button" class="linkbtn inline notr" data-act="open-k" data-id="'+esc(k.id)+'">'+esc(kName(k)||kShort(k))+'</button>';
  else if(c)h+='<span>Kontakt:</span> <span class="notr">'+esc(c.firma||c.name||'')+'</span>';
  else h+='<span>Noch keinem Kunden zugeordnet.</span>';
  if(a)h+=' · <span>Auftrag</span> <button type="button" class="linkbtn inline notr" data-act="open-a" data-id="'+esc(a.id)+'">'+esc(a.nr||a.titel||'')+'</button>';
  h+='<span style="flex:1"></span><button type="button" class="btn sm" data-act="pe-zu" data-id="'+esc(m.id)+'">'+(k||a?'Ändern':'Zuordnen')+'</button>';
  if(!a)h+='<button type="button" class="btn sm" data-act="pe-auftrag" data-id="'+esc(m.id)+'">Als Auftrag übernehmen</button>';
  return h+'</div><div id="peZuWahl"></div>'}
function peZeige(id){var m=rec(id);if(!m||m.kind!=='mailin')return;if(!pMail()){lehrlingStop('E-Mails lesen');return}
  if(!m.gelesen){m.gelesen=true;touch(m,{meta:true,now:true});if(m.proto==='imap'){var _k=ekKonto(m.konto);if(_k&&e2Nutzbar(_k))ekRuf('a=post-markieren',{key:true,body:{id:m.konto,uid:m.uid,gelesen:true}}).catch(function(){})}setTimeout(peZeichnen,0)}
  PE.bilder=false;var adr=function(L){return (L||[]).map(function(x){return x.n?x.n+' <'+x.a+'>':x.a}).join(', ')},viele=(m.an||[]).length+(m.cc||[]).length>1;
  openDialog('<h2 class="notr">'+esc(m.betreff||'')+'</h2>'+(m.betreff?'':'<h2>(ohne Betreff)</h2>')+
    '<dl class="pekv"><dt>Von</dt><dd class="notr">'+esc(adr([m.von]))+'</dd><dt>An</dt><dd class="notr">'+esc(adr(m.an)||m.kadr||'')+'</dd>'+((m.cc||[]).length?'<dt>Kopie</dt><dd class="notr">'+esc(adr(m.cc))+'</dd>':'')+
      '<dt>Datum</dt><dd class="notr">'+esc(fmtStamp(m.datum||m.am))+'</dd></dl>'+peZuHTML(m)+
    '<div id="peInhalt"><div class="pebody notr">'+esc(m.text||'')+'</div></div>'+(m.gekuerzt?'<p class="hint">Die Nachricht ist sehr gross; gezeigt wird nur der Anfang.</p>':'')+
    '<div class="peanh">'+(m.anh||[]).map(function(x,i){return '<button type="button" data-act="pe-anh" data-id="'+esc(m.id)+'" data-i="'+i+'">'+I.download+'<span class="notr">'+esc(x.name)+'</span></button>'}).join('')+'</div>'+
    '<div class="foot"><button type="button" class="btn" data-act="pe-erledigt" data-id="'+esc(m.id)+'">'+(m.erledigt?'Wieder offen':'Erledigt')+'</button>'+(m.html?'<button type="button" class="btn" data-act="pe-original" data-id="'+esc(m.id)+'">Originalansicht</button>':'')+
      '<button type="button" class="btn" data-act="pe-weiter" data-id="'+esc(m.id)+'">Weiterleiten</button>'+(viele?'<button type="button" class="btn" data-act="pe-antwort" data-id="'+esc(m.id)+'" data-alle="1">Allen antworten</button>':'')+
      '<button type="button" class="btn primary" data-act="pe-antwort" data-id="'+esc(m.id)+'">'+I.mail+'Antworten</button></div>',{wide:true})}
function peSicher(html,p,bilder){var d=new DOMParser().parseFromString(String(html),'text/html');
  [].forEach.call(d.querySelectorAll('script,iframe,frame,frameset,object,embed,applet,meta,link,base,form button[type=submit]'),function(x){x.remove()});
  [].forEach.call(d.querySelectorAll('*'),function(x){[].slice.call(x.attributes).forEach(function(a){if(/^on/i.test(a.name)||/^\s*javascript:/i.test(a.value))x.removeAttribute(a.name)})});
  [].forEach.call(d.querySelectorAll('[src^="cid:"],[src^="CID:"]'),function(x){var c=x.getAttribute('src').slice(4),a=p.cid[c];if(a&&/^image\//.test(a.typ))x.setAttribute('src','data:'+a.typ+';base64,'+btoa(a.bin));else x.removeAttribute('src')});
  [].forEach.call(d.querySelectorAll('a[href]'),function(x){x.setAttribute('target','_blank');x.setAttribute('rel','noopener noreferrer')});
  var fern=d.querySelectorAll('img[src^="http"],[background^="http"]').length>0||/url\(\s*['"]?https?:/i.test(d.documentElement.innerHTML);
  var styles=[].map.call(d.querySelectorAll('style'),function(x){return x.outerHTML}).join('');
  var csp="default-src 'none'; img-src data:"+(bilder?' https: http:':'')+"; style-src 'unsafe-inline'; font-src data:";
  return {fern:fern,doc:'<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><base target="_blank"><style>body{font:15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;color:#111;background:#fff;margin:12px;overflow-wrap:anywhere}img{max-width:100%;height:auto}</style>'+styles+'</head><body>'+(d.body?d.body.innerHTML:'')+'</body></html>'}}
async function peOriginal(id,bilder){var m=rec(id),box=document.getElementById('peInhalt');if(!m||!box)return;box.innerHTML='<div class="ekwart"><i></i><span>Wird vom Anbieter geladen …</span></div>';
  try{var p=await peRoh(m);if(!p.html){box.innerHTML='<div class="pebody notr">'+esc(p.text||m.text||'')+'</div>';return}
    var s=peSicher(p.html,p,bilder),f=document.createElement('iframe');f.className='peframe';f.setAttribute('sandbox','allow-popups allow-popups-to-escape-sandbox');f.setAttribute('referrerpolicy','no-referrer');f.srcdoc=s.doc;
    box.innerHTML='';box.appendChild(f);if(s.fern&&!bilder)box.insertAdjacentHTML('beforeend','<p class="hint" style="margin:6px 0 0"><span>Bilder aus dem Internet sind ausgeblendet (Schutz vor Lesebestätigungen).</span> <button type="button" class="linkbtn inline" data-act="pe-bilder" data-id="'+esc(id)+'">Bilder laden</button></p>')}
  catch(x){box.innerHTML='<div class="note warn">'+ekFehlerHTML(egFehlerText(x))+'</div><div class="pebody notr">'+esc(m.text||'')+'</div>'}}
async function peAnhang(id,i){var m=rec(id);if(!m)return;var a=(m.anh||[])[i];if(!a)return;toast('Anhang wird geladen …');
  try{var p=await peRoh(m),x=p.anh.filter(function(y){return y.name===a.name})[0]||p.anh[i];if(!x){toast('Der Anhang ist in der Nachricht nicht mehr vorhanden.');return}
    if(await saveFile(capName(x.name),peU8(x.bin),x.typ||'application/octet-stream'))toast('Gespeichert')}
  catch(x2){toast(egFehlerText(x2))}}

/* ---------- Antworten, Weiterleiten, Zuordnen ---------- */
function peZitat(m){var t=String(m.text||'').slice(0,6000).split('\n').map(function(z){return '> '+z}).join('\n');return '\n\n-------- '+fmtStamp(m.datum||m.am)+', '+peName(m.von)+' --------\n'+t}
function peAntworten(id,alle){var m=rec(id);if(!m)return;var k=m.kundeId?rec(m.kundeId):null,a=m.auftragId?rec(m.auftragId):null,lg=kmLg(k,a);
  var ich=String(m.kadr||'').toLowerCase(),an=m.rt||(m.von&&m.von.a)||'',cc=alle?(m.an||[]).concat(m.cc||[]).map(function(x){return x.a}).filter(function(x){return x&&x.toLowerCase()!==ich&&x.toLowerCase()!==an.toLowerCase()}):[];
  var b=/^(re|aw|antw|sv|vs|r|rif|odp|ynt)\s*:/i.test(m.betreff||'')?m.betreff:'Re: '+(m.betreff||'');
  var ctx={kundeId:k?k.id:null,auftragId:a?a.id:null},anr=kmFuellen(kmTplText('frei',lg)[1],ctx,lg);if(!k)anr=anr.replace(/\{anrede\}/g,kmSp(lg).hallo);
  closeDialog();kmCompose({kundeId:ctx.kundeId,auftragId:ctx.auftragId,to:an,cc:cc.join(', '),from:m.kadr,subject:b,body:kmMitSig(anr)+peZitat(m),bezug:m.msgid?{id:m.msgid,refs:m.refs||[]}:null,antwortAuf:m.id})}
async function peWeiterleiten(id){var m=rec(id);if(!m)return;var files=[];
  if((m.anh||[]).length){toast('Anhänge werden geladen …');try{var p=await peRoh(m);files=p.anh.map(function(x){return new File([peU8(x.bin)],capName(x.name),{type:x.typ||'application/octet-stream'})})}catch(x){toast(egFehlerText(x))}}
  var de=kmUiLg()==='de',adr=function(L){return (L||[]).map(function(x){return x.n?x.n+' <'+x.a+'>':x.a}).join(', ')};
  var kopf=de?'-------- Weitergeleitete Nachricht --------\nVon: '+adr([m.von])+'\nDatum: '+fmtStamp(m.datum||m.am)+'\nBetreff: '+(m.betreff||'')+'\nAn: '+adr(m.an):'-------- Forwarded message --------\nFrom: '+adr([m.von])+'\nDate: '+fmtStamp(m.datum||m.am)+'\nSubject: '+(m.betreff||'')+'\nTo: '+adr(m.an);
  closeDialog();kmCompose({kundeId:m.kundeId||null,auftragId:m.auftragId||null,to:'',from:m.kadr,subject:(/^(fwd?|wg)\s*:/i.test(m.betreff||'')?'':'Fwd: ')+(m.betreff||''),body:kmMitSig('')+'\n\n'+kopf+'\n\n'+String(m.text||''),dateien:files})}
function peBeantwortet(id){var m=rec(id);if(m&&m.kind==='mailin'){m.beantwortet=Date.now();m.gelesen=true;touch(m,{meta:true,now:true})}}
function peZuWahl(id){var m=rec(id),box=document.getElementById('peZuWahl');if(!m||!box)return;var k=m.kundeId?rec(m.kundeId):null;
  var A=k?auftraegeOf(k,true).filter(function(a){return !a.archiviert}).slice(0,30):[];
  box.innerHTML='<div class="pesuche"><label class="fld"><span class="lab">Kunde suchen</span><input id="peKq" type="search" autocomplete="off" placeholder="Name, Firma, E-Mail …"></label><div class="kmhits" id="peKh" hidden></div>'+
    (A.length?'<label class="fld" style="margin-top:6px"><span class="lab">Auftrag</span><select id="peAw"><option value="">(kein Auftrag)</option>'+A.map(function(a){return '<option value="'+esc(a.id)+'"'+(m.auftragId===a.id?' selected':'')+' class="notr">'+esc((a.nr||'')+(a.titel?' · '+a.titel:''))+'</option>'}).join('')+'</select></label>':'')+
    '<div class="actions" style="margin-top:8px"><button type="button" class="btn sm" data-act="pe-kneu" data-id="'+esc(id)+'">Als neuen Kunden erfassen</button>'+(m.kundeId||m.auftragId?'<button type="button" class="btn sm ghost" data-act="pe-zu-weg" data-id="'+esc(id)+'">Zuordnung lösen</button>':'')+'</div></div>';
  var q=document.getElementById('peKq');if(q)setTimeout(function(){q.focus()},30)}
function peSetzen(m,kid,aid){var altA=m.auftragId;m.kundeId=kid||null;m.auftragId=aid||null;m.zuHand=Date.now();if(altA&&altA!==m.auftragId)peVomAuftrag(m,altA);if(m.auftragId)peAnAuftrag(m);
  var k=kid?rec(kid):null,a=String((m.von&&m.von.a)||'');if(k&&!k.email&&validEmail(a)){k.email=a;(async function(){try{await signKunde(k)}catch(e){}touch(k,{now:true})})()}
  touch(m,{meta:true,now:true});var z=document.getElementById('peZu');if(z){var d=document.createElement('div');d.innerHTML=peZuHTML(m);z.nextElementSibling&&z.nextElementSibling.id==='peZuWahl'&&z.nextElementSibling.remove();z.replaceWith.apply(z,[].slice.call(d.childNodes))}peZeichnen()}
async function peKundeNeu(id){var m=rec(id);if(!m)return;var n=String((m.von&&m.von.n)||'').trim(),a=String((m.von&&m.von.a)||''),vn='',nn='';
  if(/,/.test(n)){var p=n.split(',');nn=p[0].trim();vn=p.slice(1).join(' ').trim()}else{var w=n.split(/\s+/).filter(Boolean);nn=w.length>1?w.pop():(w[0]||'');vn=w.join(' ')}
  if(!nn){nn=a.split('@')[0].replace(/[._-]+/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase()})}
  var k=newRec('kunde',{id:folgeFest('k',validEmail(a)?'@'+String(a).toLowerCase():m.id),vorname:vn,nachname:nn,email:validEmail(a)?a:''});try{await signKunde(k)}catch(e){}touch(k,{now:true});try{audit('Kunde aus einer E-Mail angelegt: '+kShort(k))}catch(e){}
  peSetzen(m,k.id,null);toast('Kunde erfasst')}
async function peAlsAuftrag(id){var m=rec(id);if(!m)return;if(!m.kundeId){await peKundeNeu(id);m=rec(id);if(!m||!m.kundeId)return}
  var a=newRec('auftrag',{id:folgeFest('m',m.id),nr:'',kundeId:m.kundeId,art:'anfrage',status:'offen',docs:[]});
  a.anfrage={text:[(m.betreff||''),String(m.text||'').slice(0,4000),(m.anh||[]).length?'Anhänge in der E-Mail: '+m.anh.map(function(x){return x.name}).join(', '):''].filter(Boolean).join('\n\n'),at:m.datum||Date.now(),von:userName(),quelle:'E-Mail'};
  logEvent(a,'Aus einer E-Mail übernommen');touch(a);peSetzen(m,m.kundeId,a.id);closeDialog();go('auftrag',{id:a.id});toast('Auftrag erfasst')}

/* ---------- E-Mail-Seite: Posteingang · Gesendet · Kontakte · Einstellungen ---------- */
var mailTabHTMLV220=mailTabHTML;mailTabHTML=function(){var s=S.kmSeite||'post',n=peNeuZahl(),orig='';
  var seg='<div class="kmseg" role="group">'+[['post','Posteingang'],['aus','Gesendet'],['kontakte','Kontakte'],['konten','Einstellungen']].map(function(x){var on=x[0]==='konten'?/^(konten|signatur|vorlagen)$/.test(s):s===x[0];
    return '<button type="button" data-act="pe-seite" data-v="'+x[0]+'" aria-pressed="'+on+'">'+x[1]+(x[0]==='post'?' <span class="cnt">'+(n||'')+'</span>':'')+'</button>'}).join('')+'</div>';
  var top='<div class="kmtop"><button type="button" class="btn primary" data-act="mail-new">'+I.mail+'Neue E-Mail</button><button type="button" class="btn" data-act="km-rs">'+I.users+'Rundschreiben</button></div>';
  if(/^(konten|signatur|vorlagen)$/.test(s))return seg+ekEinstHTML();
  if(s==='aus')return seg+top+kmAusgangHTML();
  if(s==='kontakte'){try{orig=mailTabHTMLV220.apply(this,arguments)}catch(e){}var i=orig.indexOf('<div class="card"><h2>Kontakte');return seg+(i>=0?orig.slice(i,orig.length-12):'')}
  var web='';try{if(egNeuZahl())web=egListeHTML(30)||''}catch(e){}var auf='';try{auf=kmAufgabenHTML(6)||''}catch(e){}
  return seg+top+pePostHTML()+web+auf};
if(typeof switchTab==='function'){var switchTabV220=switchTab;switchTab=function(t){if(t==='mail')S.kmSeite=null;return switchTabV220.apply(this,arguments)}}
if(typeof navTo==='function'){var navToV220=navTo;navTo=function(t,o){if(t==='mail'&&!(o&&'kmSeite' in o))S.kmSeite=null;return navToV220.apply(this,arguments)}}
/* Gesendet: nur gesendete (eingehende Mails am Auftrag nicht mitzählen) */
var kmAusgangV220=kmAusgang;kmAusgang=function(){return kmAusgangV220.apply(this,arguments).filter(function(x){var r=x.id?rec(x.id):null;return !(r&&r.kind==='mailin')})};
/* Protokoll beim Kunden: gesendete und eingegangene E-Mails, nach Datum */
var kundeMailsHTMLV220=kundeMailsHTML;kundeMailsHTML=function(k){var h=kundeMailsHTMLV220.apply(this,arguments);try{
    var ein=recs('mailin').filter(function(m){return m.kundeId===k.id}),i=h.indexOf('<button class="erow"'),j=h.indexOf('<div class="emptyline">Noch keine E-Mails.</div>');if(!ein.length)return h;
    var L=[];recs('mailout').forEach(function(m){if(m.kundeId===k.id)L.push({at:m.at,html:'<button class="erow" data-act="mo-view" data-id="'+esc(m.id)+'"><span class="n">'+I.mail+'</span><span class="t"><b'+(m.subject?' class="notr"':'')+'>'+esc(m.subject||'(ohne Betreff)')+'</b><span><span>Gesendet</span> · '+esc(fmtStamp(m.at))+(m.byName?' · <span class="notr">'+esc(m.byName)+'</span>':'')+'</span></span></button>'})});
    auftraegeOf(k,true).forEach(function(a){(a.mails||[]).forEach(function(m){if(m.kind==='ein'||rec(m.id))return;L.push({at:m.at,html:'<button class="erow" data-act="open-a" data-id="'+esc(a.id)+'"><span class="n">'+I.mail+'</span><span class="t"><b'+(m.subject?' class="notr"':'')+'>'+esc(m.subject||'(ohne Betreff)')+'</b><span><span>Gesendet</span> · '+esc(fmtStamp(m.at))+(a.nr?' · <span>Auftrag</span> <span class="notr">'+esc(a.nr)+'</span>':'')+'</span></span></button>'})})});
    ein.forEach(function(m){var a=m.auftragId?rec(m.auftragId):null;L.push({at:m.datum||m.am,html:'<button class="erow" data-act="pe-zeige" data-id="'+esc(m.id)+'"><span class="n">'+I.inbox+'</span><span class="t"><b class="notr">'+esc(m.betreff||'')+'</b><span><span>Eingegangen</span> · '+esc(fmtStamp(m.datum||m.am))+(a&&a.nr?' · <span>Auftrag</span> <span class="notr">'+esc(a.nr)+'</span>':'')+'</span></span></button>'})});
    L.sort(function(a,b){return (b.at||0)-(a.at||0)});var liste=L.slice(0,15).map(function(x){return x.html}).join('');
    var start=i>=0?i:j,ende=h.lastIndexOf('</div>');if(start<0||ende<start)return h;
    h=h.slice(0,start)+liste+h.slice(ende);return h.replace(/(<h2>E-Mail und SMS <span class="cnt">)\d+/,'$1'+L.length)}catch(e){console.warn(e);return h}};
/* Eingegangene Mails im Verlauf und bei den Dokumenten des Auftrags öffnen den Posteingang */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="dv-pop"],[data-act="dv-sel"]');if(!b||!Auth.unlocked)return;
  var p=String(b.dataset.k||'').split(':');if(p[0]!=='m'||p.length<3)return;var r=rec(p.slice(2).join(':'));if(!r||r.kind!=='mailin')return;ev.preventDefault();ev.stopPropagation();peZeige(r.id)},true);
/* Abzeichen, Abholen nach dem Abgleich */
if(typeof navBadges==='function'){var navBadgesV220=navBadges;navBadges=function(){var o=navBadgesV220.apply(this,arguments);try{var n=peNeuZahl();if(n)o.mail={n:((o.mail&&o.mail.n)||0)+n,red:false}}catch(e){}return o}}
if(typeof srvAbgleich==='function'){var srvAbgleichV220=srvAbgleich;srvAbgleich=async function(){var r=await srvAbgleichV220.apply(this,arguments);try{if(Date.now()-PE.am>180000)setTimeout(function(){peAbrufen(false)},1500)}catch(e){}return r}}
document.addEventListener('visibilitychange',function(){if(!document.hidden&&Auth.unlocked&&S.tab==='mail'&&Date.now()-PE.am>120000)peAbrufen(false)});

/* ---------- Klicks und Eingaben ---------- */
document.addEventListener('input',function(ev){var t=ev.target;if(!t||t.id!=='peKq')return;var q=String(t.value||'').toLowerCase().trim(),box=document.getElementById('peKh');if(!box)return;
  if(q.length<2){box.hidden=true;return}var w=q.split(/\s+/),H=recs('kunde').filter(function(k){var s=[kName(k),k.firma,k.email,k.kundenNr,k.ort].join(' ').toLowerCase();return w.every(function(x){return s.indexOf(x)>=0})}).slice(0,8);
  box.hidden=!H.length;box.innerHTML=H.map(function(k){return '<button type="button" data-act="pe-kwahl" data-k="'+esc(k.id)+'"><b class="notr">'+esc(kName(k)||kShort(k))+'</b><small class="notr">'+esc([k.email,k.ort].filter(Boolean).join(' · '))+'</small></button>'}).join('')});
document.addEventListener('change',function(ev){var t=ev.target;if(!t||t.id!=='peAw')return;var b=document.querySelector('[data-act="pe-zu"]'),m=b?rec(b.dataset.id):null;if(m)peSetzen(m,m.kundeId,t.value||null)});
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="pe-"]');if(!b||b.disabled||!Auth.unlocked)return;var a=b.dataset.act,id=b.dataset.id;
  ev.preventDefault();ev.stopPropagation();
  if(a==='pe-seite'){S.kmSeite=b.dataset.v==='post'?null:b.dataset.v;stay();return}
  if(a==='pe-abrufen'){peAbrufen(true);return}if(a==='pe-aelter'){peAbrufen(true,true);return}
  if(a==='pe-filter'){PE.filter=b.dataset.v;PE.zeigen=40;peZeichnen();return}if(a==='pe-konto'){PE.konto=b.dataset.v||'';peZeichnen();return}
  if(a==='pe-mehr'){PE.zeigen+=40;peZeichnen();return}
  if(a==='pe-zeige'){peZeige(id);return}
  if(a==='pe-original'){b.disabled=true;peOriginal(id,false);return}if(a==='pe-bilder'){peOriginal(id,true);return}
  if(a==='pe-anh'){peAnhang(id,+b.dataset.i);return}
  if(a==='pe-antwort'){peAntworten(id,!!b.dataset.alle);return}if(a==='pe-weiter'){peWeiterleiten(id);return}
  if(a==='pe-erledigt'){var m=rec(id);if(m){m.erledigt=!m.erledigt;m.gelesen=true;touch(m,{meta:true,now:true});closeDialog();toast(m.erledigt?'Erledigt':'Wieder offen');peZeichnen()}return}
  if(a==='pe-zu'){peZuWahl(id);return}
  if(a==='pe-kwahl'){var z=document.querySelector('[data-act="pe-zu"]'),m2=z?rec(z.dataset.id):null;if(m2){peSetzen(m2,b.dataset.k,null);toast('Zugeordnet')}return}
  if(a==='pe-kneu'){peKundeNeu(id);return}
  if(a==='pe-zu-weg'){var m3=rec(id);if(m3){peSetzen(m3,null,null);toast('Zuordnung gelöst')}return}
  if(a==='pe-auftrag'){b.disabled=true;peAlsAuftrag(id);return}},true);

