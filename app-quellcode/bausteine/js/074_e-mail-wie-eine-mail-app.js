/* ⟪Baustein mail2222⟫ */
/* ===== 2.22.2: E-Mail wie eine Mail-App (Vorbild Yandex Mail) =====
   Kopf: ☰ öffnet das Ordnermenü, daneben der Ordner, rechts Suchen und Abrufen.
   Liste nach Tagen (Heute, Gestern, Datum). Jede Zeile: farbiger Kreis mit Initialen, Absender, Zeit, Betreff,
   Vorschau, Anhänge als Kärtchen (PDF rot, Word blau, Excel grün, Bild violett). Unten rechts der runde Stift.
   Ordnermenü: Konto mit Zahl der ungelesenen, Posteingang, Ungelesen, Mit Anhängen, Kunden, Nicht zugeordnet,
   Erledigt, Gesendet, Webseite und Shop, Rundschreiben, Konto verbinden, Einstellungen.
   Ist auf diesem Gerät noch kein Konto angemeldet, kommt zuerst die Anmeldeseite (Adresse und Passwort wie in
   jedem Mail-Programm). Yandex: Hinweis zu IMAP und App-Passwort; klappt imap.yandex.com nicht, versucht die App
   imap.ya.ru (so empfiehlt es Yandex ausserhalb Russlands). */
(function(){var st=document.createElement('style');st.textContent=
  '.yx{padding-bottom:96px}'+
  '.yxkopf{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:4px;margin:-14px -8px 6px;padding:8px 4px 8px;background:var(--bg)}'+
  '.yxic{flex:none;width:46px;height:46px;border-radius:50%;border:0;background:transparent;color:var(--ink);display:grid;place-items:center;cursor:pointer}'+
  '.yxic:hover{background:var(--surface-2)}.yxic svg{width:24px;height:24px}.yxic[aria-pressed="true"]{background:var(--surface-2)}.yxic:disabled{opacity:.6}'+
  '.yxic.dreht svg{animation:yxdreh 1s linear infinite}@keyframes yxdreh{to{transform:rotate(360deg)}}'+
  '.yxtitel{flex:1;min-width:0;padding:0 4px}.yxtitel b{display:block;font-size:23px;font-weight:600;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.yxtitel small{display:block;font-size:12.5px;color:var(--ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.yxsuche{display:flex;align-items:center;gap:6px;margin:0 0 10px}.yxsuche .search{flex:1;margin:0}'+
  '.yxtag{font-size:14px;font-weight:600;color:var(--ink-3);margin:18px 6px 8px}.yxtag:first-child{margin-top:4px}'+
  '.yxgr{background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden}'+
  '.yxrow{display:grid;grid-template-columns:46px minmax(0,1fr);gap:12px;padding:12px 14px;border-bottom:1px solid var(--line);cursor:pointer;color:var(--ink);outline-offset:-2px}'+
  '.yxrow:last-child{border-bottom:0}.yxrow:hover{background:var(--surface-2)}'+
  '.yxav{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:600;font-size:16.5px;letter-spacing:.02em;flex:none;user-select:none}'+
  '.yxav.gross{width:76px;height:76px;font-size:27px}'+
  '.yxm{min-width:0}.yxl1{display:flex;align-items:center;gap:8px;min-width:0}'+
  '.yxname{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16.5px;font-weight:500}.yxrow.neu .yxname{font-weight:700}'+
  '.yxdot{flex:none;width:9px;height:9px;border-radius:50%;background:var(--accent)}'+
  '.yxzeit{flex:none;font-size:13px;color:var(--ink-3)}.yxrow.neu .yxzeit{color:var(--ink-2);font-weight:600}'+
  '.yxbetr{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink-2);margin-top:1px}.yxrow.neu .yxbetr{color:var(--ink);font-weight:600}'+
  '.yxvor{font-size:14px;color:var(--ink-3);line-height:1.38;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}'+
  '.yxtags{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.yxtags>span{font-size:12px;padding:2px 9px;border-radius:999px;background:var(--surface-2);color:var(--ink-2)}'+
  '.yxanh{display:flex;gap:8px;margin-top:8px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.yxanh::-webkit-scrollbar{display:none}.yxanh.wrap{flex-wrap:wrap;overflow:visible;margin:14px 0 4px}'+
  '.yxchip{flex:none;display:inline-flex;align-items:center;gap:8px;max-width:220px;min-height:42px;padding:5px 12px 5px 5px;border:1px solid var(--line-strong);border-radius:12px;background:var(--surface);color:var(--ink);font-size:13.5px;cursor:pointer;text-align:start}'+
  '.yxchip:hover{background:var(--surface-2)}.yxchip .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.yxtyp{flex:none;width:31px;height:31px;border-radius:7px;display:grid;place-items:center;font-size:9.5px;font-weight:800;color:#fff;letter-spacing:.02em}'+
  '.yxtyp.pdf{background:#E5484D}.yxtyp.doc{background:#2F6FDB}.yxtyp.xls{background:#2E9D5B}.yxtyp.img{background:#8E4EC6}.yxtyp.zip{background:#7A6A55}.yxtyp.aud,.yxtyp.vid{background:#D9480F}.yxtyp.x{background:#64748B}'+
  '.yxplusn{flex:none;align-self:center;font-size:13px;color:var(--ink-3);padding:0 4px}'+
  '.yxleer{display:flex;flex-direction:column;align-items:center;gap:10px;padding:46px 16px;color:var(--ink-3);text-align:center}.yxleer svg{width:46px;height:46px;opacity:.55}'+
  '.yxmehrz{justify-content:center;margin-top:14px}.yxstand{text-align:center;font-size:12.5px;color:var(--ink-3);margin:14px 0 0}'+
  '.yxnote{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:0 0 10px}.yxnote .btn{margin-left:auto}'+
  '.yxfab{position:fixed;right:18px;bottom:24px;z-index:30;width:62px;height:62px;border-radius:50%;border:0;background:var(--btn);color:var(--btn-ink);display:grid;place-items:center;box-shadow:0 8px 22px rgba(0,0,0,.28);cursor:pointer}'+
  '.yxfab svg{width:27px;height:27px}.yxfab:active{transform:scale(.96)}'+
  '#yxDr .yxscrim{position:fixed;inset:0;z-index:80;background:var(--scrim);opacity:0;transition:opacity .2s}#yxDr.auf .yxscrim{opacity:1}'+
  '#yxDr .yxdr{position:fixed;top:0;bottom:0;left:0;z-index:81;width:min(86vw,370px);overflow:auto;background:var(--surface);border-radius:0 20px 20px 0;'+
    'padding:calc(var(--sat,0px) + 20px) 10px calc(var(--sab,0px) + 20px);box-shadow:0 0 34px rgba(0,0,0,.3);transform:translateX(-104%);transition:transform .22s ease}'+
  '#yxDr.auf .yxdr{transform:none}'+
  '.yxdrkopf{display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 8px 14px;text-align:center}'+
  '.yxdrav{position:relative;display:flex;align-items:center;gap:16px;margin-bottom:6px}.yxdrav .yxav{position:relative}'+
  '.yxnb{position:absolute;top:-6px;left:48px;min-width:28px;height:28px;padding:0 7px;border-radius:14px;background:var(--accent);color:var(--btn-ink);font-style:normal;font-weight:700;font-size:13.5px;display:grid;place-items:center;border:2px solid var(--surface)}'+
  '.yxplus{width:46px;height:46px;border-radius:50%;border:0;background:var(--surface-2);color:var(--ink);display:grid;place-items:center;cursor:pointer}.yxplus svg{width:22px;height:22px}'+
  '.yxdrkopf>b{font-size:19px;font-weight:600}.yxdrkopf>span{font-size:14px;color:var(--ink-3);overflow-wrap:anywhere}'+
  '.yxkonten{display:flex;flex-direction:column;gap:2px;margin:0 0 8px}.yxkonto{min-height:40px;padding:0 14px;border:0;border-radius:10px;background:transparent;color:var(--ink-2);text-align:start;font-size:14px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.yxkonto.on{background:var(--surface-2);color:var(--ink);font-weight:600}'+
  '.yxord{width:100%;display:flex;align-items:center;gap:16px;min-height:52px;padding:0 14px;border:0;border-radius:12px;background:transparent;color:var(--ink);font-size:16.5px;text-align:start;cursor:pointer}'+
  '.yxord:hover{background:var(--surface-2)}.yxord svg{width:23px;height:23px;flex:none;color:var(--ink-2)}.yxord>span:not(.n){flex:1;min-width:0}'+
  '.yxord .n{margin-left:auto;font-size:14.5px;color:var(--ink-3);font-weight:600}'+
  '.yxord.on{background:var(--accent-soft);color:var(--accent)}.yxord.on svg{color:var(--accent)}'+
  '#yxDr hr{border:0;border-top:1px solid var(--line);margin:8px 8px}.yxdrfuss{font-size:12.5px;color:var(--ink-3);padding:10px 14px 0;margin:0}'+
  '.yxanm{max-width:560px;margin:6px auto 0}.yxanmkopf{display:flex;align-items:center;gap:14px;margin:0 0 6px}.yxanmkopf h2{margin:0}.yxanmkopf p{margin:2px 0 0;color:var(--ink-3);font-size:14px}'+
  '.yxanmic{flex:none;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent)}.yxanmic svg{width:26px;height:26px}'+
  '.yxanmtxt{margin:4px 0 12px}.yxanm .actions{margin-top:12px}.yxanmweitere{margin:16px 0 0;padding-top:12px;border-top:1px solid var(--line)}.yxanmweitere h3{font-size:14px;color:var(--ink-3);margin:0 0 8px}'+
  '.yxanmohne{margin:14px 0 0;text-align:center}.yxanmohne .linkbtn{display:inline-flex;align-items:center;gap:8px}.yxanmohne svg{width:18px;height:18px}'+
  '.yxles h2{font-weight:600;font-size:22px;line-height:1.25;margin:0 0 14px;overflow-wrap:anywhere}'+
  '.yxvon{display:flex;align-items:center;gap:12px;margin:0 0 4px}.yxvon .t{flex:1;min-width:0;display:flex;flex-direction:column}.yxvon .t b{font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.yxvon .t span{font-size:13.5px;color:var(--ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.yxvon .z{flex:none;font-size:13px;color:var(--ink-3)}'+
  '.yxan{margin:0 0 12px 58px;font-size:14px;color:var(--ink-2)}.yxan>summary{cursor:pointer;list-style:none;display:flex;gap:6px;align-items:center;min-height:32px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'+
  '.yxan>summary::-webkit-details-marker{display:none}.yxan>summary::after{content:"\\25BE";font-size:12px;color:var(--ink-3)}.yxan[open]>summary::after{content:"\\25B4"}.yxan .pekv{margin:6px 0 0}'+
  '.yxles .pebody{max-height:none;border:0;padding:6px 0 4px;background:transparent;font-size:16px;line-height:1.55;border-top:1px solid var(--line);border-radius:0;padding-top:14px}'+
  '.yxles .pezu{margin:0 0 12px}.yxles .foot svg{width:18px;height:18px}'+
  '@media(max-width:700px){.yxkopf{margin:-10px -6px 4px}.yxan{margin-left:0}.yxles h2{font-size:20px}}';
  document.head.appendChild(st)})();

function yxSvg(p){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
var YI={menu:yxSvg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  inbox:yxSvg('<path d="M3.5 13.5l2.4-8h12.2l2.4 8V19a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"/><path d="M3.5 13.5h4.8l1.3 2.4h4.8l1.3-2.4h4.8"/>'),
  ungelesen:yxSvg('<rect x="3" y="6" width="15" height="12" rx="2"/><path d="M3.6 7.4l7.4 5.4 7.4-5.4"/><circle cx="19.3" cy="5.6" r="2.7" fill="currentColor" stroke="none"/>'),
  klammer:yxSvg('<path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.4 3.4 0 0 1 4.8 4.8l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6"/>'),
  leute:yxSvg('<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2"/><path d="M15.5 5.6a3.1 3.1 0 0 1 0 6"/><path d="M17.6 14.6c1.8.6 3 2.2 3.4 4.9"/>'),
  marke:yxSvg('<path d="M3.5 12.6V5a1.5 1.5 0 0 1 1.5-1.5h7.6l8 8-9.1 9.1z"/><circle cx="8.3" cy="8.3" r="1.5"/>'),
  fertig:yxSvg('<circle cx="12" cy="12" r="8.6"/><path d="M8.2 12.3l2.6 2.6 5-5.2"/>'),
  senden:yxSvg('<path d="M4 4.5l16 7.5-16 7.5 2.6-7.5z"/><path d="M6.6 12H12"/>'),
  web:yxSvg('<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4z"/>'),
  megafon:yxSvg('<path d="M4 10v4h3l7.5 4.5v-13L7 10z"/><path d="M17.5 9.3a3.6 3.6 0 0 1 0 5.4"/>'),
  at:yxSvg('<circle cx="12" cy="12" r="3.6"/><path d="M15.6 12v1.5a2.4 2.4 0 0 0 4.8 0V12a8.4 8.4 0 1 0-3.4 6.8"/>'),
  zahnrad:yxSvg('<circle cx="12" cy="12" r="3"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4.9a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.4A7.5 7.5 0 0 0 7 6.4l-2.4-.9-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-.9a7.5 7.5 0 0 0 2.6 1.5l.4 2.4h4l.4-2.4a7.5 7.5 0 0 0 2.6-1.5l2.4.9 2-3.4z"/>'),
  stift:yxSvg('<path d="M4 20l1.2-4.7L16.4 4.1a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.7 18.8z"/><path d="M14.4 6.1l3.5 3.5"/>'),
  x:yxSvg('<path d="M6 6l12 12M18 6L6 18"/>'),
  antw:yxSvg('<path d="M9.5 6.5L4 12l5.5 5.5"/><path d="M4 12h10a6 6 0 0 1 6 6"/>'),
  alle:yxSvg('<path d="M8 6.5L2.5 12 8 17.5"/><path d="M12.5 6.5L7 12l5.5 5.5"/><path d="M7 12h8a6 6 0 0 1 6 6"/>'),
  weiter:yxSvg('<path d="M14.5 6.5L20 12l-5.5 5.5"/><path d="M20 12H10a6 6 0 0 0-6 6"/>')};
var YX={anmId:'',form:null};
var YX_FARBEN=['#5C6BC0','#26A69A','#EF6C00','#8E24AA','#43A047','#1E88E5','#D81B60','#6D4C41','#00897B','#7CB342','#F4511E','#3949AB','#AFB42B','#0097A7','#5E35B1','#C62828'];
/* 2.24.1: «Kunden», «Nicht zugeordnet» und «Erledigt» sind weg; Kunde und Auftrag findet die Suche (mail2241.js) */
var YX_ORD=[['eingang','Posteingang','inbox'],['ungelesen','Ungelesen','ungelesen'],['anhang','Mit Anhängen','klammer']];
var YX_ORD2=[['gesendet','Gesendet','senden'],['web','Webseite und Shop','web']];
function yxOrdName(o){var L=YX_ORD.concat(YX_ORD2);for(var i=0;i<L.length;i++)if(L[i][0]===o)return L[i][1];return 'Posteingang'}
function yxEinst(){return /^(einst|konten|signatur|vorlagen)$/.test(S.kmSeite||'')}
function yxInboxOrdner(o){return YX_ORD.some(function(x){return x[0]===o})}

/* ---------- Kleinteile: Initialen, Farben, Datum, Vorschau, Anhänge ---------- */
function yxHash(s){var h=0;s=String(s||'').toLowerCase();for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)}
function yxErstes(w){var a=Array.from?Array.from(w):w.split('');return a[0]||''}
function yxInit(name,adr){var n=String(name||'').replace(/<[^>]*>/g,' ').replace(/["'«»„“”()\[\]{}]/g,' ').trim(),w=n.split(/[\s.,;:_@\/|+-]+/).filter(function(x){return x&&!/^\d+$/.test(x)}),i='';
  if(w.length>=2)i=yxErstes(w[0])+yxErstes(w[1]);else if(w.length===1){var a=Array.from?Array.from(w[0]):w[0].split('');i=a.slice(0,2).join('')}
  if(!i){var l=String(adr||'').split('@')[0].replace(/[^A-Za-z0-9]/g,'');i=l.slice(0,2)}
  return (i||'?').toUpperCase()}
function yxAv(name,adr,cls){var k=String(adr||name||'?');return '<span class="yxav notr'+(cls?' '+cls:'')+'" aria-hidden="true" style="background:'+YX_FARBEN[yxHash(k)%YX_FARBEN.length]+'">'+esc(yxInit(name,adr))+'</span>'}
function yxLoc(){var l='de';try{l=uiLang()||'de'}catch(e){}var m={de:'de-CH',en:'en-GB',tl:'fil',zh:'zh-Hant-TW',nb:'nb-NO'},x=m[l]||l;
  try{if(Intl.DateTimeFormat.supportedLocalesOf([x]).length)return x}catch(e){}return null}
function yxGleicherTag(a,b){return a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate()}
function yxTagKey(t){var d=new Date(t);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()}
function yxTagText(t){var d=new Date(t),h=new Date(),g=new Date(h.getFullYear(),h.getMonth(),h.getDate()-1);
  if(yxGleicherTag(d,h))return {t:'Heute'};if(yxGleicherTag(d,g))return {t:'Gestern'};
  var loc=yxLoc(),o={weekday:'long',day:'numeric',month:'long'};if(d.getFullYear()!==h.getFullYear())o.year='numeric';
  if(loc){try{var s=new Intl.DateTimeFormat(loc,o).format(d);return {t:s.charAt(0).toUpperCase()+s.slice(1),n:1}}catch(e){}}
  return {t:fmtDate(isoOf(d.getTime())),n:1}}
/* null = gestern (übersetzbar), sonst Uhrzeit oder Datum */
function yxZeit(t){var d=new Date(t),h=new Date(),g=new Date(h.getFullYear(),h.getMonth(),h.getDate()-1);
  if(yxGleicherTag(d,h))return pad2(d.getHours())+':'+pad2(d.getMinutes());if(yxGleicherTag(d,g))return null;
  var loc=yxLoc();if(loc&&d.getFullYear()===h.getFullYear()){try{return new Intl.DateTimeFormat(loc,{day:'numeric',month:'short'}).format(d)}catch(e){}}
  return fmtDate(isoOf(d.getTime()))}
function yxZeitHTML(t){var z=yxZeit(t);return z==null?'<span class="yxzeit">Gestern</span>':'<span class="yxzeit notr">'+esc(z)+'</span>'}
function yxVorschau(t){var z=String(t||'').split(/\r?\n/),out=[];
  for(var i=0;i<z.length;i++){var x=z[i];if(/^\s*>/.test(x))continue;if(/^-{2,}\s*(Original|Ursprüngliche|Weitergeleitete|Forwarded)/i.test(x)||/^_{8,}/.test(x))break;out.push(x)}
  return out.join(' ').replace(/\s+/g,' ').trim().slice(0,240)}
function yxTyp(name,typ){var e=(String(name||'').split('.').pop()||'').toLowerCase(),t=String(typ||'').toLowerCase();
  if(e==='pdf'||t.indexOf('pdf')>=0)return ['pdf','PDF'];if(/^(doc|docx|odt|rtf|pages)$/.test(e)||t.indexOf('word')>=0)return ['doc','DOC'];
  if(/^(xls|xlsx|ods|csv|numbers)$/.test(e)||t.indexOf('sheet')>=0||t.indexOf('excel')>=0)return ['xls','XLS'];
  if(/^(jpg|jpeg|png|gif|heic|heif|webp|bmp|tif|tiff|svg)$/.test(e)||t.indexOf('image/')===0)return ['img','IMG'];
  if(/^(zip|rar|7z|gz|tar)$/.test(e))return ['zip','ZIP'];if(/^(mp3|wav|m4a|ogg|aac|flac)$/.test(e))return ['aud','AUD'];if(/^(mp4|mov|avi|mkv|webm|m4v)$/.test(e))return ['vid','VID'];
  return ['x',(e&&e.length<=4&&/^[a-z0-9]+$/.test(e)?e:'FILE').toUpperCase()]}
function yxChip(m,x,i){var t=yxTyp(x.name,x.typ);return '<button type="button" class="yxchip" data-act="pe-anh" data-id="'+esc(m.id)+'" data-i="'+i+'"><span class="yxtyp '+t[0]+' notr">'+esc(t[1])+'</span><span class="t notr">'+esc(x.name||'')+'</span></button>'}
function yxChips(m,max){var A=m.anh||[];if(!A.length)return '';max=max||3;return '<div class="yxanh">'+A.slice(0,max).map(function(x,i){return yxChip(m,x,i)}).join('')+(A.length>max?'<span class="yxplusn notr">+'+(A.length-max)+'</span>':'')+'</div>'}

/* ---------- Liste ---------- */
function yxFiltern(L,o,q){o=o||PE.ordner||'eingang';q=String(q==null?(PE.q||''):q).toLowerCase().trim();if(PE.konto)L=L.filter(function(m){return m.konto===PE.konto});
  if(PE.kf){var F=mzFilterFn(PE.kf);if(F)L=L.filter(F);else PE.kf=null}
  L=L.filter(function(m){if(o==='ungelesen')return !m.gelesen;if(o==='anhang')return (m.anh||[]).length>0;return true});
  if(q){var w=q.split(/\s+/).filter(Boolean);L=L.filter(function(m){var t=mzText(m);return w.every(function(x){return suchHat(t,x)})})}
  return L}
function yxZahl(o){var kf=PE.kf,L;PE.kf=null;try{L=yxFiltern(peAlle(),o,'')}finally{PE.kf=kf}return L.filter(function(m){return !m.gelesen}).length}
function yxGruppen(L,zeile,wann){var h='',key=null;L.forEach(function(x){var t=wann(x),k=yxTagKey(t);
    if(k!==key){if(key!==null)h+='</div>';var tt=yxTagText(t);h+='<div class="yxtag'+(tt.n?' notr':'')+'">'+esc(tt.t)+'</div><div class="yxgr">';key=k}h+=zeile(x)});
  return key===null?'':h+'</div>'}
function yxZeile(m){var k=m.kundeId?rec(m.kundeId):null,a=m.auftragId?rec(m.auftragId):null,neu=!m.gelesen,tg=[],nm=peName(m.von)||(m.von&&m.von.a)||'?',vs=yxVorschau(m.text);
  if(k)tg.push('<span class="notr">'+esc(kShort(k))+'</span>');if(a&&a.nr)tg.push('<span><span>Auftrag</span> <span class="notr">'+esc(a.nr)+'</span></span>');if(m.beantwortet)tg.push('<span>Beantwortet</span>');
  if(PE.kf&&(PE.kf.t==='a'?!m.auftragId:!m.kundeId&&!m.auftragId))tg.push('<span class="mzoffen">Nicht zugeordnet</span>');
  return '<div class="yxrow'+(neu?' neu':'')+'" role="button" tabindex="0" data-act="pe-zeige" data-id="'+esc(m.id)+'">'+yxAv(peName(m.von),m.von&&m.von.a)+
    '<div class="yxm"><div class="yxl1">'+(neu?'<span class="yxdot" aria-hidden="true"></span>':'')+'<b class="yxname notr">'+esc(nm)+'</b>'+yxZeitHTML(m.datum||m.am||0)+'</div>'+
    (m.betreff?'<div class="yxbetr notr">'+esc(m.betreff)+'</div>':'<div class="yxbetr">(ohne Betreff)</div>')+(vs?'<div class="yxvor notr">'+esc(vs)+'</div>':'')+
    (tg.length?'<div class="yxtags">'+tg.join('')+'</div>':'')+yxChips(m,3)+'</div></div>'}
function yxAusZeile(x){var to=String(x.to||'').split(',')[0].trim(),adr=(to.match(/<([^>]+)>/)||[])[1]||to,nm=to.replace(/<[^>]*>/,'').replace(/"/g,'').trim()||adr,meta=[];
  if(x.via)meta.push('<span>'+esc(x.via)+'</span>');if(x.by)meta.push('<span class="notr">'+esc(x.by)+'</span>');if(x.anr)meta.push('<span class="notr">'+esc(x.anr)+'</span>');if(x.doc)meta.push('<span class="notr">'+esc(x.doc)+'</span>');
  var act=x.mo?'data-act="mo-view" data-id="'+esc(x.id)+'"':x.aid?'data-act="open-a" data-id="'+esc(x.aid)+'"':'';
  return '<div class="yxrow"'+(act?' role="button" tabindex="0" '+act:'')+'>'+yxAv(nm,adr)+'<div class="yxm"><div class="yxl1"><b class="yxname"><span>An:</span> <span class="notr">'+esc(nm||'–')+'</span></b>'+yxZeitHTML(x.at||0)+'</div>'+
    (x.s?'<div class="yxbetr notr">'+esc(x.s)+'</div>':'<div class="yxbetr">(ohne Betreff)</div>')+(meta.length?'<div class="yxvor">'+meta.join(' · ')+'</div>':'')+'</div></div>'}
function yxLeer(ic,t){return '<div class="yxleer">'+ic+'<span>'+t+'</span></div>'}
function yxWebDa(){try{return !!(egAktiv()||recs('eingang').length)}catch(e){return false}}
function yxHinweiseHTML(){var h='';try{e2MeineKonten().forEach(function(k){var s=e2Status(k),f=PE.fehler[k.id];
    if(f)h+='<div class="note warn yxnote"><span><span class="notr">'+esc(k.adresse)+'</span>: '+ekFehlerHTML(f)+'</span></div>';
    else if(!e2Nutzbar(k)&&s!=='mailapp'&&E2_ST[s])h+='<div class="note yxnote"><span><span class="notr">'+esc(k.adresse)+'</span> · <span>'+E2_ST[s][1]+'</span></span><button type="button" class="btn sm primary" data-act="ek-dlg" data-id="'+esc(k.id)+'">Anmelden</button></div>'})}catch(e){}
  return h+e2AltHTML()}
function yxGesendetHTML(){var L=[];try{L=kmAusgang()}catch(e){}var q=String(PE.q||'').toLowerCase().trim();
  if(q)L=L.filter(function(x){return [x.s,x.to,x.by,x.anr,x.doc].join(' ').toLowerCase().indexOf(q)>=0});
  if(!L.length)return yxLeer(YI.senden,q?'Keine Treffer.':'Der Ordner ist leer.');
  return yxGruppen(L.slice(0,300),yxAusZeile,function(x){return x.at||0})}
function yxInhaltHTML(){var o=PE.ordner||'eingang',h='';
  if(o==='gesendet')return h+yxGesendetHTML();
  if(o==='web'){var w='';try{w=egListeHTML(300)||''}catch(e){}return h+(w||yxLeer(YI.web,'Der Ordner ist leer.'))}
  h+=mzKopfHTML()+yxHinweiseHTML();setTimeout(mzAutoBald,250);
  var L=yxFiltern(peAlle()),n=PE.zeigen||40,K=peKonten();
  h+=L.length?yxGruppen(L.slice(0,n),yxZeile,function(m){return m.datum||m.am||0}):yxLeer(o==='ungelesen'?YI.ungelesen:o==='anhang'?YI.klammer:YI.inbox,PE.q||PE.kf?'Keine Treffer.':'Der Ordner ist leer.')+
    (!L.length&&!PE.q&&!PE.kf&&yxAnmNoetig()?'<div class="actions yxmehrz"><button type="button" class="btn sm primary" data-act="yx-konto">'+I.plus+'Konto verbinden</button></div>':'');
  var mehrSrv=K.some(function(k){return (PE.info[k.id]||{}).mehr});
  if(L.length>n||PE.rest||(mehrSrv&&o!=='ungelesen'&&!PE.q))h+='<div class="actions yxmehrz">'+(L.length>n?'<button type="button" class="btn sm" data-act="pe-mehr">Mehr anzeigen</button>':'')+
    (PE.rest?'<button type="button" class="btn sm" data-act="pe-abrufen">Weitere abholen</button>':mehrSrv&&o!=='ungelesen'&&!PE.q?'<button type="button" class="btn sm" data-act="pe-aelter">Ältere vom Server holen</button>':'')+'</div>';
  if(PE.am)h+='<p class="yxstand"><span>Zuletzt abgerufen</span> <span class="notr">'+esc(fmtStamp(PE.am).split(', ')[1]||'')+'</span></p>';
  if(!PE.am&&!PE.laedt&&K.length)setTimeout(function(){try{peAbrufen(false)}catch(e){}},0);
  return h}

/* ---------- Kopf ---------- */
function yxKopfHTML(art){var t=art==='einst'?'Einstellungen':art==='anm'?'E-Mail':yxOrdName(PE.ordner),sub='',K=peKonten();
  if(art==='liste'&&yxInboxOrdner(PE.ordner)){var kk=PE.konto?K.filter(function(k){return k.id===PE.konto})[0]:K.length===1?K[0]:null;if(kk)sub='<small class="notr">'+esc(kk.adresse)+'</small>'}
  var h='<div class="yxkopf"><button type="button" class="yxic" data-act="yx-menu" aria-label="Ordner">'+YI.menu+'</button><div class="yxtitel"><b>'+esc(t)+'</b>'+sub+'</div>';
  if(art==='liste'){h+='<button type="button" class="yxic" data-act="yx-suche" aria-label="E-Mails durchsuchen" aria-pressed="'+!!PE.suchen+'">'+I.search+'</button>';
    if(K.length&&yxInboxOrdner(PE.ordner))h+='<button type="button" class="yxic'+(PE.laedt?' dreht':'')+'" id="yxAbr" data-act="pe-abrufen" aria-label="Abrufen"'+(PE.laedt?' disabled':'')+'>'+I.sync+'</button>'}
  h+='</div>';
  if(art==='liste'&&PE.suchen)h+='<div class="yxsuche"><label class="search"><span class="vh">E-Mails durchsuchen</span>'+I.search+'<input id="yxQ" type="search" value="'+esc(PE.q||'')+'" placeholder="E-Mails durchsuchen" autocomplete="off"></label><button type="button" class="yxic" data-act="yx-suche-zu" aria-label="Schliessen">'+YI.x+'</button></div>';
  return h}

/* ---------- Anmeldeseite: zuerst anmelden, dann die Mailansicht ---------- */
function yxAnmNoetig(){try{return !peKonten().length}catch(e){return true}}
/* Formular für ein Konto (Dialog oder Seite); setzt EK.dlg wie bisher */
function e2Form(id,inhVor,inline){var k=id?ekKonto(id):null,adm=isAdmin(),me=ekMein(),kann=e2Bruecke()||ekSrvDa();
  if(k&&!adm&&k.inh!==me&&k.inh!=='team'&&rec(k.inh)){toast('Dieses Konto verwaltet der Admin.');return null}
  var nurPw=!!(k&&!adm&&k.inh!==me);
  var inh=k?k.inh:(inhVor||me);if(!adm&&inh!==me&&!nurPw)inh=me;
  var s=k&&k.srv,v=(k&&k.vorlage)||{},ein=(k&&k.ein)||(s&&s.ein)||v.ein||{proto:'imap',host:'',port:993,sich:'ssl'},aus=(k&&k.aus)||(s&&s.aus)||v.aus||{host:'',port:465,sich:'ssl'},ben=(k&&k.benutzer)||(s&&s.benutzer)||v.benutzer||'';
  var hat=k?(e2Bruecke()?mnPassDa(k.id):!!s):false;
  var srvWahl=false;try{srvWahl=e2Bruecke()&&ekSrvDa()&&!nurPw}catch(e){}
  EK.dlg={id:k?k.id:'',inh:inh,hatGeheim:hat,erk:'',nurPw:nurPw,srvVorher:!!(s&&s.geprueft),inline:!!inline};
  var wem=inh==='team'?'<span>Gemeinsames Konto (Team)</span>':(inh===me?'<span>Mein Konto</span>':'<span>Konto von</span> <span class="notr">'+esc(ekPersonName(inh))+'</span>');
  var sel=function(idv,val,L){return '<select id="'+idv+'"'+(nurPw?' disabled':'')+'>'+L.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===val?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'};
  var ro=nurPw?' readonly':'';
  var h=(inline?'':'<h2>'+(k?'E-Mail-Konto':'E-Mail-Konto verbinden')+'</h2><p class="hint" style="margin:0 0 8px">'+wem+'</p>')+
    (!kann?'<div class="note warn" style="margin:0 0 10px">'+(srvBereit()&&!mnAlteApp()?'Auf dem Server läuft noch eine ältere sync.php. Bitte unter Admin › Abgleich & Geräte «sync.php» herunterladen und auf dem Webspace ersetzen.':mnAlteApp()?'Für die direkte Anmeldung bitte die neue Version der App installieren. Bis dahin sendet die App über die Mail-App des Geräts.':'In dieser Version (Browser) meldet sich die App nur über den eigenen Server an. Ohne Server sendet sie über die Mail-App des Geräts.')+'</div>':'')+
    '<div class="grid"><label class="fld"><span class="lab">E-Mail-Adresse</span><input id="ekAdr" type="email" inputmode="email" autocapitalize="off" autocomplete="'+(inline?'email':'off')+'" spellcheck="false" value="'+esc(k?k.adresse:'')+'" placeholder="name@firma.ch"'+(k?' readonly':'')+'></label>'+
    '<label class="fld"><span class="lab">Name</span><input id="ekName" value="'+esc(k?k.name||'':(inh==='team'?(firmaName()||''):ekPersonName(inh)))+'" placeholder="So sieht der Empfänger den Absender"'+ro+'></label>'+
    (kann?'<label class="fld wide" id="ekPassBox"><span class="lab">Passwort</span><input id="ekPass" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" placeholder="'+(hat?'unverändert lassen':'Passwort des Postfachs')+'"></label>':'')+'</div>'+
    (srvWahl?'<label class="chkrow e2srv" style="margin:8px 0 0"><input type="checkbox" id="ekSrv"'+(s&&s.geprueft?' checked':'')+'><span>Auch über den eigenen Server (freiwillig)</span></label>'+
      '<p class="hint e2srvh">Gut für Mailings auf allen Geräten: Jedes Gerät sendet und empfängt dann mit diesem Konto, auch Browser und iPhone, ohne eigene Anmeldung. Das Passwort liegt dafür verschlüsselt auf deinem Server.</p>':
     (kann&&!e2Bruecke()?'<p class="hint e2srvh">Im Browser und auf dem iPhone meldet sich die App über deinen Server an. Das Passwort liegt dort verschlüsselt.</p>':''))+
    '<div id="ekErk" class="ekerk"></div>'+
    '<details class="ekman" id="ekMan"'+(nurPw?' hidden':'')+(k&&(!ein.host||!aus.host||k.fehler||(s&&s.fehler))?' open':'')+'><summary><span class="faltt">'+(k?'Server-Einstellungen':'Server selber eintragen')+(k&&ein.host&&aus.host?'<small class="notr">'+esc(ein.host+' · '+aus.host)+'</small>':'<small>Nur nötig, wenn die App sie nicht findet</small>')+'</span></summary><div class="grid">'+
      '<label class="fld"><span class="lab">Eingang</span>'+sel('ekProto',ein.proto||'imap',[['imap','IMAP (empfohlen)'],['pop3','POP3']])+'</label>'+
      '<label class="fld"><span class="lab">Server für den Eingang</span><input id="ekEinHost" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(ein.host||'')+'" placeholder="z. B. imap.firma.ch"'+ro+'></label>'+
      '<label class="fld"><span class="lab">Verschlüsselung</span>'+sel('ekEinSich',ein.sich==='starttls'?'starttls':'ssl',[['ssl','SSL/TLS'],['starttls','STARTTLS']])+'</label>'+
      '<label class="fld"><span class="lab">Port</span><input id="ekEinPort" type="number" inputmode="numeric" min="1" max="65535" value="'+(+ein.port||993)+'"'+ro+'></label>'+
      '<label class="fld"><span class="lab">Server für den Versand (SMTP)</span><input id="ekAusHost" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(aus.host||'')+'" placeholder="z. B. smtp.firma.ch"'+ro+'></label>'+
      '<label class="fld"><span class="lab">Verschlüsselung</span>'+sel('ekAusSich',aus.sich==='starttls'?'starttls':'ssl',[['ssl','SSL/TLS'],['starttls','STARTTLS']])+'</label>'+
      '<label class="fld"><span class="lab">Port</span><input id="ekAusPort" type="number" inputmode="numeric" min="1" max="65535" value="'+(+aus.port||465)+'"'+ro+'></label>'+
      '<label class="fld"><span class="lab">Benutzername</span><input id="ekBen" autocapitalize="off" autocomplete="off" spellcheck="false" value="'+esc(ben)+'" placeholder="meist die E-Mail-Adresse"'+ro+'></label></div>'+
      '<p class="hint" style="margin:4px 0 0">Nur nötig, wenn die App den Anbieter nicht findet. Die Angaben stehen beim Anbieter, oft unter «E-Mail-Programm einrichten».</p></details>'+
    '<div id="ekRes" class="ekres"></div>';
  if(inh!=='team'&&benutzer().filter(function(u){return !u.disabled&&!u.deleted}).length>1)h+='<p class="hint" style="margin:8px 0 0">E-Mails von Kunden stehen beim Kunden und beim Auftrag, auch für das Team. Alles andere sieht nur die Person, der das Konto gehört.</p>';
  if(inline)h+='<div class="actions">'+(kann?'<button type="button" class="btn" data-act="ek-ohne" id="ekOhneBtn" hidden>Nur Adresse speichern</button><button type="button" class="btn primary" data-act="ek-pruefen">Anmelden und prüfen</button>':'<button type="button" class="btn primary" data-act="ek-ohne">Speichern</button>')+'</div>';
  else h+='<div class="foot">'+(k&&!nurPw?'<button type="button" class="btn ghost" data-act="ek-weg" data-id="'+esc(k.id)+'">Entfernen</button>':'')+'<button type="button" class="btn" data-act="dlg-close">Abbrechen</button>'+
      (kann?'<button type="button" class="btn" data-act="ek-ohne" id="ekOhneBtn" hidden>Nur Adresse speichern</button><button type="button" class="btn primary" data-act="ek-pruefen">Anmelden und prüfen</button>':'<button type="button" class="btn primary" data-act="ek-ohne">Speichern</button>')+'</div>';
  return {html:h,k:k,hat:hat}}
ekDialog=function(id,inhVor){if(!Auth.unlocked)return;if(!pMail()){lehrlingStop('E-Mail-Konten');return}
  /* Steht die Anmeldeseite offen, dort weitermachen (sonst gäbe es die Felder doppelt) */
  if(document.getElementById('yxAnm')){YX.anmId=id||'neu';YX.form=null;stay();var mn=document.querySelector('.main');if(mn)mn.scrollTop=0;return}
  var f=e2Form(id,inhVor,false);if(!f)return;openDialog(f.html,{wide:true,modal:true});
  if(f.k){ekErkHinweis(f.k.adresse,'');var p=document.getElementById('ekPass');if(p&&!f.hat)setTimeout(function(){try{p.focus()}catch(e){}},50)}
  else{var a=document.getElementById('ekAdr');if(a)setTimeout(function(){try{a.focus()}catch(e){}},50)}};
function yxAnmHTML(){var A=e2MeineKonten(),kann=e2Bruecke()||ekSrvDa(),offen=A.filter(function(k){var s=e2Status(k);return s==='passwort'||s==='offen'||s==='fehler'});
  var id=YX.anmId==='neu'?'':YX.anmId;if(id&&!A.some(function(k){return k.id===id}))id='';if(!id&&YX.anmId!=='neu'&&offen.length)id=offen[0].id;
  var f=kann?e2Form(id,ekMein(),true):null,k=f&&f.k;if(!f)EK.dlg=null;
  var h='<div class="card yxanm" id="yxAnm"><div class="yxanmkopf"><span class="yxanmic">'+I.mail+'</span><div><h2>'+(k?'Auf diesem Gerät anmelden':'E-Mail anmelden')+'</h2>'+(k?'<p class="notr">'+esc(k.adresse)+'</p>':'')+'</div></div>';
  if(!kann)h+=(e2AltHTML()||'<div class="note" style="margin:8px 0 0">Den Eingang liest die App in der Android-, Windows- und Mac-App direkt, im Browser und auf dem iPhone über den eigenen Server. Bis dahin: E-Mails in der Mail-App des Geräts lesen.</div>');
  else h+='<p class="hint yxanmtxt">Wie in jedem Mail-Programm: E-Mail-Adresse und Passwort eingeben. Die App findet die Server selbst und meldet sich direkt beim Anbieter an. Das Passwort bleibt auf diesem Gerät.</p>'+f.html+
    '<p class="hint" style="margin:10px 0 0">Danach holt die App neue E-Mails von selbst, beim Start und alle 5 Minuten.</p>';
  var andere=A.filter(function(x){return !k||x.id!==k.id});
  if(andere.length)h+='<div class="yxanmweitere"><h3>Weitere Konten</h3>'+e2KontoZeilenHTML(andere)+'</div>';
  if(kann&&k)h+='<div class="actions" style="justify-content:center"><button type="button" class="btn sm" data-act="yx-anm" data-id="neu">'+I.plus+'Anderes Konto verbinden</button></div>';
  h+='<div class="yxanmohne"><button type="button" class="linkbtn" data-act="mail-new">'+YI.stift+'<span>Ohne Anmeldung schreiben (über die Mail-App)</span></button></div></div>';
  if(k)setTimeout(function(){try{ekErkHinweis(k.adresse,'')}catch(e){}},0);
  return h}
/* Neu zeichnen (Abgleich, Abholen) ohne Eingaben zu verlieren */
var YX_FELD=['ekAdr','ekName','ekPass','ekProto','ekEinHost','ekEinSich','ekEinPort','ekAusHost','ekAusSich','ekAusPort','ekBen','ekSrv'];
function yxFormMerken(){var f=document.getElementById('yxAnm');if(!f)return;var o={v:{},fokus:'',man:false,dlg:EK.dlg?{erk:EK.dlg.erk,hand:EK.dlg.hand}:null};
  YX_FELD.forEach(function(id){var e=document.getElementById(id);if(e&&f.contains(e))o.v[id]=e.type==='checkbox'?e.checked:e.value});
  var a=document.activeElement;if(a&&f.contains(a)&&a.id)o.fokus=a.id;var m=document.getElementById('ekMan');o.man=!!(m&&m.open);
  var e=document.getElementById('ekErk');o.erk=e?e.innerHTML:'';var r=document.getElementById('ekRes');o.res=r?r.innerHTML:'';YX.form=o}
function yxFormZurueck(){var o=YX.form;YX.form=null;var f=document.getElementById('yxAnm');if(!o||!f)return;
  Object.keys(o.v).forEach(function(id){var e=document.getElementById(id);if(!e||!f.contains(e)||e.readOnly)return;if(e.type==='checkbox')e.checked=!!o.v[id];else e.value=o.v[id]});
  var m=document.getElementById('ekMan');if(m&&o.man)m.open=true;var e=document.getElementById('ekErk');if(e&&o.erk)e.innerHTML=o.erk;var r=document.getElementById('ekRes');if(r&&o.res)r.innerHTML=o.res;
  if(o.dlg&&EK.dlg){EK.dlg.erk=o.dlg.erk;EK.dlg.hand=o.dlg.hand}
  if(o.fokus){var x=document.getElementById(o.fokus);if(x)try{x.focus({preventScroll:true})}catch(_){}}}
/* Während der Prüfung die Anmeldeseite nicht neu aufbauen */
var renderHomeBodyV2222=renderHomeBody;renderHomeBody=function(){if(S.tab==='mail'&&EK.pruefen&&document.getElementById('yxAnm'))return;return renderHomeBodyV2222.apply(this,arguments)};

/* ---------- Seite «E-Mail» ---------- */
mailTabHTML=function(){var s=S.kmSeite||'post';if(s==='kontakte')return kontakteTabHTML();
  if(s==='aus'){S.kmSeite=null;PE.ordner='gesendet';s='post'}
  if(!PE.ordner)PE.ordner='eingang';
  /* 2.24.1: Die Anmeldung kommt nur beim ersten Öffnen ohne Konto; ein gewählter Ordner zeigt sich selbst (leer: «Der Ordner ist leer.») */
  var einst=yxEinst(),anm=!einst&&yxInboxOrdner(PE.ordner)&&yxAnmNoetig()&&!PE.wahl&&!peAlle().length,art=einst?'einst':anm?'anm':'liste';
  yxFormMerken();if(!anm)YX.form=null;
  var h='<div class="yx" id="yxSeite">'+yxKopfHTML(art)+(einst?'<div class="yxeinst">'+e2EinstHTML()+'</div>':anm?yxAnmHTML():'<div id="yxInhalt">'+yxInhaltHTML()+'</div>')+'</div>';
  if(art==='liste')h+='<button type="button" class="yxfab" data-act="mail-new" aria-label="Neue E-Mail">'+YI.stift+'</button>';
  setTimeout(yxNachRender,0);
  return h};
function yxNachRender(){var f=document.querySelector('.yxfab');if(f){var bn=document.querySelector('.bnav'),b=24;
    if(bn&&bn.offsetParent!==null){var r=bn.getBoundingClientRect();if(r.height)b=Math.max(16,Math.round(window.innerHeight-r.top+16))}f.style.bottom=b+'px'}
  yxFormZurueck()}
window.addEventListener('resize',function(){if(document.querySelector('.yxfab'))yxNachRender()});
/* Nach dem Abholen und bei neuen Daten: nur die Liste neu, Kopf und Suche bleiben */
peZeichnen=function(){try{var c=document.getElementById('yxInhalt');if(c)c.innerHTML=yxInhaltHTML();
    var ab=document.getElementById('yxAbr');if(ab){ab.classList.toggle('dreht',!!PE.laedt);ab.disabled=!!PE.laedt}
    if(yxDrOffen()){var d=document.querySelector('#yxDr .yxdr');if(d)d.innerHTML=yxDrInnen()}
    var pp=document.getElementById('pePost');if(pp){var x=document.createElement('div');x.innerHTML=pePostHTML();pp.replaceWith(x.firstChild)}
    if(!c&&S.tab==='mail'&&S.view==='home'&&document.getElementById('yxAnm')&&!yxAnmNoetig()&&!EK.pruefen)stay()}
  catch(e){console.warn(e)}try{e2Abzeichen()}catch(e){}};

/* ---------- Ordnermenü ---------- */
function yxDrOffen(){return !!document.getElementById('yxDr')}
function yxDrInnen(){var A=e2MeineKonten(),K=peKonten(),me=userName()||'',n=0;try{n=e2NeuZahl()}catch(e){}
  var adr=K.length===1?K[0].adresse:A.length===1?A[0].adresse:'',o=PE.ordner||'eingang',einst=yxEinst();
  var h='<div class="yxdrkopf"><div class="yxdrav">'+yxAv(me,adr||me,'gross')+(n?'<i class="yxnb notr">'+(n>99?'99+':n)+'</i>':'')+
    '<button type="button" class="yxplus" data-act="yx-konto" aria-label="Konto verbinden">'+I.plus+'</button></div><b class="notr">'+esc(me)+'</b>'+(adr?'<span class="notr">'+esc(adr)+'</span>':'')+'</div>';
  if(K.length>1)h+='<div class="yxkonten">'+[['','Alle Konten']].concat(K.map(function(k){return [k.id,k.adresse]})).map(function(x){var on=(PE.konto||'')===x[0];
      return '<button type="button" class="yxkonto'+(on?' on':'')+'" data-act="yx-kfilter" data-v="'+esc(x[0])+'">'+(x[0]?'<span class="notr">'+esc(x[1])+'</span>':'<span>'+x[1]+'</span>')+'</button>'}).join('')+'</div>';
  var ord=function(x,cnt){var on=!einst&&o===x[0];return '<button type="button" class="yxord'+(on?' on':'')+'" data-act="yx-ordner" data-v="'+x[0]+'"'+(on?' aria-current="page"':'')+'>'+YI[x[2]]+'<span>'+x[1]+'</span>'+(cnt?'<span class="n notr">'+cnt+'</span>':'')+'</button>'};
  var hat=!yxAnmNoetig();
  h+=YX_ORD.map(function(x){return ord(x,hat&&(x[0]==='eingang'||x[0]==='ungelesen'||x[0]==='ohne')?yxZahl(x[0]):0)}).join('');
  var wn=0;try{wn=egNeuZahl()}catch(e){}
  h+='<hr>'+ord(YX_ORD2[0],0)+(yxWebDa()?ord(YX_ORD2[1],wn):'')+'<button type="button" class="yxord" data-act="yx-rs">'+YI.megafon+'<span>Rundschreiben</span></button>';
  h+='<hr><button type="button" class="yxord" data-act="yx-konto">'+YI.at+'<span>Konto verbinden</span>'+I.plus+'</button>'+
    '<button type="button" class="yxord'+(einst?' on':'')+'" data-act="yx-ordner" data-v="einst"'+(einst?' aria-current="page"':'')+'>'+YI.zahnrad+'<span>Einstellungen</span></button>';
  if(PE.am)h+='<p class="yxdrfuss"><span>Zuletzt abgerufen</span> <span class="notr">'+esc(fmtStamp(PE.am).split(', ')[1]||'')+'</span></p>';
  return h}
function yxDrAuf(){if(yxDrOffen())return;var d=document.createElement('div');d.id='yxDr';d.innerHTML='<div class="yxscrim" data-act="yx-zu"></div><nav class="yxdr" aria-label="Ordner">'+yxDrInnen()+'</nav>';
  document.body.appendChild(d);try{uiApply(d)}catch(e){}requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.add('auf')})});
}
function yxDrZu(){var d=document.getElementById('yxDr');if(d)d.remove()}

/* ---------- Lesen ---------- */
peZeige=function(id){var m=rec(id);if(!m||m.kind!=='mailin')return;if(!pMail()){lehrlingStop('E-Mails lesen');return}
  if(!m.gelesen){m.gelesen=true;touch(m,{meta:true,now:true});if(m.proto==='imap'){var _k=ekKonto(m.konto);if(_k&&e2Nutzbar(_k))ekRuf('a=post-markieren',{key:true,body:{id:m.konto,uid:m.uid,gelesen:true}}).catch(function(){})}setTimeout(peZeichnen,0)}
  PE.bilder=false;var adr=function(L){return (L||[]).map(function(x){return x.n?x.n+' <'+x.a+'>':x.a}).join(', ')},viele=(m.an||[]).length+(m.cc||[]).length>1;
  var nm=peName(m.von)||(m.von&&m.von.a)||'?',an=(m.an||[]).map(function(x){return x.n||x.a}).join(', ')||m.kadr||'';
  openDialog('<div class="yxles">'+(m.betreff?'<h2 class="notr">'+esc(m.betreff)+'</h2>':'<h2>(ohne Betreff)</h2>')+
    '<div class="yxvon">'+yxAv(peName(m.von),m.von&&m.von.a)+'<div class="t"><b class="notr">'+esc(nm)+'</b><span class="notr">'+esc((m.von&&m.von.a)||'')+'</span></div><span class="z notr">'+esc(fmtStamp(m.datum||m.am))+'</span></div>'+
    '<details class="yxan"><summary><span>An:</span> <span class="notr">'+esc(an)+'</span></summary><dl class="pekv"><dt>Von</dt><dd class="notr">'+esc(adr([m.von]))+'</dd><dt>An</dt><dd class="notr">'+esc(adr(m.an)||m.kadr||'')+'</dd>'+
      ((m.cc||[]).length?'<dt>Kopie</dt><dd class="notr">'+esc(adr(m.cc))+'</dd>':'')+'<dt>Datum</dt><dd class="notr">'+esc(fmtStamp(m.datum||m.am))+'</dd></dl></details>'+
    peZuHTML(m)+'<div id="peInhalt"><div class="pebody notr">'+esc(m.text||'')+'</div></div>'+(m.gekuerzt?'<p class="hint">Die Nachricht ist sehr gross; gezeigt wird nur der Anfang.</p>':'')+
    ((m.anh||[]).length?'<div class="yxanh wrap">'+m.anh.map(function(x,i){return yxChip(m,x,i)}).join('')+'</div>':'')+(typeof buMailKnopf==='function'?buMailKnopf(m):'')+
    '<div class="foot">'+(m.html?'<button type="button" class="btn" data-act="pe-original" data-id="'+esc(m.id)+'">Originalansicht</button>':'')+
      '<button type="button" class="btn" data-act="pe-weiter" data-id="'+esc(m.id)+'">'+YI.weiter+'Weiterleiten</button>'+(viele?'<button type="button" class="btn" data-act="pe-antwort" data-id="'+esc(m.id)+'" data-alle="1">'+YI.alle+'Allen antworten</button>':'')+
      '<button type="button" class="btn primary" data-act="pe-antwort" data-id="'+esc(m.id)+'">'+YI.antw+'Antworten</button></div></div>',{wide:true})};

/* ---------- Klicks, Suche, Tastatur ---------- */
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="yx-"]');if(!b||b.disabled||!Auth.unlocked)return;var a=b.dataset.act;ev.preventDefault();ev.stopPropagation();
  if(a==='yx-menu'){yxDrAuf();return}
  if(a==='yx-zu'){yxDrZu();return}
  if(a==='yx-ordner'){var v=b.dataset.v;yxDrZu();
    if(v!=='einst')PE.wahl=true;
    if(v==='einst'){if(!yxEinst()){nvMerk();S.kmSeite='einst'}}
    else if(v!==PE.ordner||yxEinst()||PE.kf){nvMerk();PE.ordner=v;S.kmSeite=null;PE.zeigen=40;PE.kf=null}
    if(S.tab!=='mail'||S.view!=='home'){navTo('mail',{kmSeite:S.kmSeite});return}
    stay();var mn=document.querySelector('.main');if(mn)mn.scrollTop=0;return}
  if(a==='yx-kfilter'){yxDrZu();var kv=b.dataset.v||'';if(kv!==(PE.konto||'')){nvMerk();PE.konto=kv;PE.zeigen=40}if(yxEinst()||!yxInboxOrdner(PE.ordner)){S.kmSeite=null;PE.ordner='eingang'}stay();return}
  if(a==='yx-konto'){yxDrZu();ekDialog('',ekMein());return}
  if(a==='yx-rs'){yxDrZu();if(!pMail()){lehrlingStop('E-Mail schreiben');return}kmRsDialog();return}
  if(a==='yx-suche'){PE.suchen=!PE.suchen;if(!PE.suchen)PE.q='';stay();if(PE.suchen)setTimeout(function(){var q=document.getElementById('yxQ');if(q)try{q.focus()}catch(e){}},40);return}
  if(a==='yx-suche-zu'){PE.suchen=false;PE.q='';stay();return}
  if(a==='yx-anm'){YX.anmId=b.dataset.id||'neu';YX.form=null;stay();return}},true);
document.addEventListener('input',function(ev){var t=ev.target;if(!t||t.id!=='yxQ')return;PE.q=t.value;PE.zeigen=40;var c=document.getElementById('yxInhalt');if(c){c.innerHTML=yxInhaltHTML();try{uiApply(c)}catch(e){}}});
document.addEventListener('keydown',function(ev){var t=ev.target;if((ev.key==='Enter'||ev.key===' ')&&t&&t.classList&&t.classList.contains('yxrow')&&t.dataset.act){ev.preventDefault();t.click()}
  if(ev.key==='Escape'&&yxDrOffen())yxDrZu()});

/* ---------- Yandex: Hinweis und zweiter Server ---------- */
EK_TIPP.yandex='Yandex braucht zwei Schritte: 1. In Yandex Mail › Einstellungen › «Email clients» den Zugriff über IMAP und «App passwords and OAuth tokens» einschalten. 2. Auf id.yandex.com › App-Passwörter ein Passwort für «Mail» erstellen und hier eintragen, nicht das normale Yandex-Passwort.';
try{EK_ANB.forEach(function(a){if(a[1]==='Yandex'){a[0]=/^(yandex\.[a-z]+|ya\.ru|narod\.ru)$/;a[4]='yandex'}})}catch(e){}
/* Ganze Seite neu (Abgleich, Sperren …): Felder der Anmeldeseite vorher merken; ohne Anmeldeseite danach vergessen */
var renderV2222=render;render=function(){try{yxFormMerken()}catch(e){}var r=renderV2222.apply(this,arguments);try{if(!document.getElementById('yxAnm'))YX.form=null}catch(e){}return r};

