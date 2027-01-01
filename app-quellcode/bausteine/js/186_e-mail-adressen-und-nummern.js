/* ⟪Baustein mail245⟫ */
/* ===== 2.45: E-Mail-Adressen und Nummern =====
   1. «Haupt-E-Mail» und weitere Adressen je in einem Kasten mit «Für» (Rechnungen, Bestellungen, Service …); nie ein zweites leeres Feld (David, 1.1. 00:10).
      Beim Senden steht die passende Adresse schon da, mit dem Grund darunter. Gespeichert wie bisher: email, emailW, mails:[{id,a,w}]; w ist das Stichwort auf Deutsch.
   2. Nummern stehen fest (Kunde, Auftrag): «übernehmen» setzt sie, geändert wird nur über «Bearbeiten» (David, 1.1. 00:12).
   3. Unter Telefonfeldern steht nur noch etwas, wenn die Nummer nicht stimmt. */
var MX_FUER=['Rechnungen','Bestellungen','Service','Privat','Geschäft'],MX_GLEICH={buchhaltung:'Rechnungen',rechnung:'Rechnungen',invoices:'Rechnungen',bestellung:'Bestellungen',einkauf:'Bestellungen'};
mxWorte=function(){return MX_FUER.map(mxText)};
function mxKanon(w){w=String(w||'').trim();if(!w)return '';var l=w.toLowerCase();return MX_FUER.filter(function(x){return x.toLowerCase()===l||String(mxText(x)).toLowerCase()===l})[0]||MX_GLEICH[l]||(l===String(mxText('Buchhaltung')).toLowerCase()?'Rechnungen':w)}
function mxWort(w){var k=mxKanon(w);return MX_FUER.indexOf(k)>=0?mxText(k):k}
/* Welche Adresse passt? art: rechnung, bestellung, service, sonst Haupt-E-Mail */
var MX_ART={rechnung:'Rechnungen',bestellung:'Bestellungen',service:'Service'};
function mxAn(r,art){var L=mailsVon(r),w=MX_ART[art],m=w&&L.filter(function(x){return mxKanon(x.w)===w})[0];return m||L[0]||null}
function mxAnA(r,art){var m=mxAn(r,art);return m?m.a:''}
function mxArtDok(t){t=String(t||'');return /^(rechnung|mahnung|gutschrift|quittung|vz|gez|teil)/.test(t)?'rechnung':/^(bestell|liefer)/.test(t)?'bestellung':/rapport|^(service|werkstatt|termin|erinner|abhol|sg|infoblatt|telefon)/.test(t)?'service':''}
function mxGrund(r,wert){var a=String(wert||'').trim().toLowerCase(),L=mailsVon(r),m=L.length>1&&L.filter(function(x){return x.a.toLowerCase()===a})[0],w=m&&mxWort(m.w);return w?uiSatz('Für «@» eingetragen.',w):m&&m===L[0]?'Haupt-E-Mail':''}
var MXG=null;
function mxGrundHTML(r,wert,ziel){MXG={r:r,ziel:ziel};return '<span class="fhint mxg" id="mxGrund">'+mxGrund(r,wert)+'</span>'}
document.addEventListener('input',function(ev){var t=ev.target,g=MXG&&t&&t.id===MXG.ziel&&document.getElementById('mxGrund');if(g)g.innerHTML=mxGrund(MXG.r,t.value)});
/* Schreibfenster: passende Adresse vorwählen, ausser sie wurde ausdrücklich gewählt oder es ist eine Antwort */
var kmComposeV245=kmCompose;kmCompose=function(o){o=Object.assign({},o||{});var a=o.auftragId?rec(o.auftragId):null,k=o.kundeId?rec(o.kundeId):a?kundeOf(a):null,r=k||(o.ktId?rec(o.ktId):null),art='',d;
  if(r&&!o.bezug&&!o.antwortAuf&&mailsVon(r).length>1){art=mxArtDok(o.tpl);if(!art&&a&&o.anh&&(d=(a.docs||[]).filter(function(x){return o.anh.indexOf('doc:'+x.id)>=0})[0]))art=mxArtDok(d.typ);if(art&&(o.to==null||String(o.to).trim().toLowerCase()===String(r.email||'').trim().toLowerCase()))o.to=mxAnA(r,art)}
  var x=kmComposeV245.call(this,o),t=document.getElementById('kmTo');if(t&&r&&mailsVon(r).length>1){var h=t.parentNode.querySelector('.fhint');(h||t).insertAdjacentHTML(h?'beforebegin':'afterend',mxGrundHTML(r,t.value,'kmTo'))}return x};
/* ---------- Eingabe ---------- */
function mxFuerHTML(p,m){var k=mxKanon(m.w),eig=k&&MX_FUER.indexOf(k)<0||m.eig;if(eig)return '<label class="fld"><span class="lab">Für</span><input data-mx="w" data-pfx="'+p+'" autocomplete="off" value="'+esc(m.w||'')+'" placeholder="Eigenes Stichwort"></label>';
  return '<label class="fld"><span class="lab">Für</span><select data-mx="w" data-pfx="'+p+'"><option value="">Alles</option>'+MX_FUER.map(function(x){return '<option value="'+x+'"'+(k===x?' selected':'')+'>'+x+'</option>'}).join('')+'<option value="*">Eigenes Stichwort …</option></select></label>'}
mxZeilenHTML=function(p){var r=mxRec(p),L=r&&Array.isArray(r.mails)?r.mails:[];
  return L.map(function(m){return '<div class="mxz" data-mxid="'+esc(m.id)+'"><div class="mxk"><span class="lab">E-Mail-Adresse</span><button type="button" class="mxweg" data-act="mx-weg" data-pfx="'+p+'" aria-label="Entfernen" title="Entfernen">'+I.trash+'</button></div><div class="fld mxf"><input type="email" inputmode="email" autocapitalize="off" spellcheck="false" autocomplete="off" data-mx="a" data-pfx="'+p+'" value="'+esc(m.a||'')+'" aria-label="E-Mail-Adresse"></div>'+
    mxFuerHTML(p,m)+(String(m.a||'').trim()?'<button type="button" class="linkbtn" data-act="mx-haupt" data-pfx="'+p+'">Zur Haupt-E-Mail machen</button>':'')+'</div>'}).join('')};
function mxLeer(p){var r=mxRec(p);return !!(r&&Array.isArray(r.mails)&&r.mails.some(function(m){return !String(m&&m.a||'').trim()}))}
mxHTML=function(p){var r=mxRec(p),hat=String(r&&r.email||'').trim();return '<div class="mxbox wide" data-mxbox="'+p+'"><div class="mxl">'+mxZeilenHTML(p)+'</div><button type="button" class="linkbtn mxneu" data-act="mx-neu" data-pfx="'+p+'"'+(mxLeer(p)||!hat?' hidden':'')+'>'+I.plus+'<span>Weitere E-Mail-Adresse</span></button></div>'};
/* Überschrift des ersten Feldes und der Knopf folgen dem Stand */
function mxTitel(p){var r=mxRec(p),mehr=!!(r&&mxRein(r.mails).length),e=document.querySelector(p==='kt'?'#ktMail':'#scrim [data-'+p+'="email"],#app [data-'+p+'="email"]'),f=e&&e.closest('.fld'),l=f&&f.querySelector('.lab'),h=f&&f.querySelector('.mxh');
  if(l){l.textContent=mxText(mehr?'Haupt-E-Mail':'E-Mail');l.classList.add('notr');if(mehr&&!h)f.insertAdjacentHTML('beforeend','<span class="fhint mxh">Gilt für alles ohne eigene Adresse.</span>');else if(!mehr&&h)h.remove()}
  [].forEach.call(document.querySelectorAll('[data-mxbox="'+p+'"] .mxneu'),function(b){b.hidden=mxLeer(p)||!String(e?e.value:r&&r.email||'').trim()})}
var mxZeichnenV245=mxZeichnen;mxZeichnen=function(p){var r=mxZeichnenV245.apply(this,arguments);mxTitel(p);return r};
document.addEventListener('input',function(ev){var t=ev.target,d=t&&t.dataset;if(!d)return;var p=d.mx?d.pfx:d.kd==='email'?'kd':d.nk==='email'?'nk':d.kt==='email'?'kt':'';if(!p)return;setTimeout(function(){mxTitel(p);if(d.mx==='a'){var z=t.closest('.mxz'),b=z&&z.querySelector('[data-act="mx-haupt"]'),voll=!!t.value.trim();if(z&&voll&&!b)z.insertAdjacentHTML('beforeend','<button type="button" class="linkbtn" data-act="mx-haupt" data-pfx="'+p+'">Zur Haupt-E-Mail machen</button>');else if(b&&!voll)b.remove()}},0)});
/* «Für»: eigenes Stichwort */
document.addEventListener('change',function(ev){var t=ev.target;if(!t||t.tagName!=='SELECT'||!t.dataset||t.dataset.mx!=='w')return;var p=t.dataset.pfx,r=mxRec(p),z=t.closest('.mxz'),id=z&&z.dataset.mxid;if(!r||!id)return;var eig=t.value==='*';
  mxSetzen(p,(r.mails||[]).map(function(m){if(m.id!==id)return m;var n=Object.assign({},m,{w:eig?'':t.value});if(eig)n.eig=1;else delete n.eig;return n}),!eig);if(eig){mxZeichnen(p);var i=document.querySelector('[data-mxid="'+id+'"] input[data-mx="w"]');if(i)i.focus()}});
window.addEventListener('input',function(ev){var t=ev.target;if(t&&t.tagName==='SELECT'&&t.dataset&&t.dataset.mx==='w')ev.stopPropagation()},true);
/* Nach dem Zeichnen einer Seite oder eines Fensters */
['openDialog','render'].forEach(function(n){var f=window[n];window[n]=function(){var r=f.apply(this,arguments);try{['nk','kd','kt'].forEach(function(p){if(document.querySelector('[data-mxbox="'+p+'"]'))mxTitel(p)})}catch(e){}return r}});
/* ---------- Nummern ---------- */
/* Die Nummer ist eine Zeile: fest mit «Bearbeiten»; fehlt sie noch, übernehmen oder selber eintippen */
function nrZeilen(o,z){if(z)return zl([{act:'nrf-edit',t:'<b class="notr">'+esc(z)+'</b>',w:'Bearbeiten'}]);var A=null,m,re=/data-([\w-]+)="([^"]*)"/g;
  if(o.act&&o.next){A={act:'',d:{},ic:I.check,t:uiSatz('@ übernehmen',esc(o.next))};while((m=re.exec(o.act)))if(m[1]==='act')A.act=m[2];else A.d[m[1]]=m[2]}
  return zl([A,{act:'nrf-edit',ic:I.pen,t:'Selber eintippen'}])}
function nrFeldHTML(o){var v=String(o.val||'').trim(),z=v||(o.neu?o.next:'');return '<div class="fld nrf'+(o.cls?' '+o.cls:'')+'"><span class="lab">'+o.lab+'</span><div class="nrz">'+nrZeilen(o,z)+'</div>'+
    '<div class="nre"><div class="fldrow"><input '+o.attr+' value="'+esc(v)+'" placeholder="'+esc(o.next||'')+'" autocomplete="off" autocapitalize="characters" aria-label="'+o.lab+'"><button type="button" class="btn" data-act="nrf-ok">Fertig</button></div>'+(o.hilfe?'<span class="fhint">'+o.hilfe+'</span>':'')+'</div></div>'}
function nrFest(f){var i=f&&f.querySelector('.nre input'),b=f&&f.querySelector('.nrz');if(!i||!b)return;f.classList.remove('auf');var v=String(i.value||'').trim()||(f.dataset.neu||'');if(v)b.innerHTML=nrZeilen({},v)}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nrf-edit"],[data-act="nrf-ok"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();var f=b.closest('.nrf'),i=f.querySelector('.nre input');if(b.dataset.act==='nrf-edit'){f.classList.add('auf');if(i){i.focus();try{i.select()}catch(e){}}}else{if(i)i.blur();setTimeout(function(){if(f.isConnected)nrFest(f)},30)}},true);
document.addEventListener('keydown',function(ev){var t=ev.target;if(ev.key==='Enter'&&t&&t.closest&&t.closest('.nre')){ev.preventDefault();ev.stopPropagation();t.blur();var f=t.closest('.nrf');setTimeout(function(){if(f.isConnected)nrFest(f)},30)}},true);
/* «übernehmen» setzt die Nummer, ohne Eingabefeld und Tastatur */
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('.nrf [data-act="knr-next"],.nrf [data-act="nf-nr"],.nrf [data-act="an-next"]');if(!b||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();var f=b.closest('.nrf'),i=f.querySelector('.nre input'),v;
  if(b.dataset.act==='an-next'){var a=S.view==='auftrag'?A():null;if(!a||a.nr)return;a.nr=naechsteNr();a.nrAt=Date.now();touch(a,{meta:true});stay();toast(uiSatzText('Nummer @ übernommen',a.nr));return}
  if(b.dataset.act==='nf-nr'){v=b.dataset.v;NF.nr=v}else{var p=b.dataset.pfx;v=naechsteKundenNr();if(p==='nk'){NF.nk=NF.nk||{};NF.nk.kundenNr=NF.nk.knrAuto=v}else{var k=curKunde();if(k){k.knrAuto=v;kSet(k,'kundenNr',v)}}}
  if(i)i.value=v;nrFest(f);toast(uiSatzText('Nummer @ übernommen',v))},true);
/* ---------- Sprache der Dokumente ----------
   Neue Kunden bekommen die Sprache, die bei den Kunden üblich ist; ohne Kunden die der App. Bisher war es immer Deutsch, auch in einer Firma, die nur französisch arbeitet. */
function spracheNeu(){var Z={},n=0,l,T;recs('kunde').forEach(function(k){if(k.anon||k.probe)return;l=kLang(k);Z[l]=(Z[l]||0)+1;n++});T=Object.keys(Z).sort(function(x,y){return Z[y]-Z[x]})[0];return n>2&&Z[T]>n/2?T:kLang({sprache:uiLang()})}
/* Auch aus Import, E-Mail, Webseite und Shop: Wer keine eigene Sprache mitbringt, bekommt die übliche */
var SPN={t:0,l:'de',u:''},newRecM245=newRec;newRec=function(kind,data){if(kind==='kunde'&&!(data&&data.sprache)){var n=Date.now(),u=uiLang();if(n-SPN.t>1500||n<SPN.t||u!==SPN.u){try{SPN.l=spracheNeu()}catch(e){SPN.l='de'}SPN.t=n;SPN.u=u}if(SPN.l!=='de')data=Object.assign({},data,{sprache:SPN.l})}return newRecM245.call(this,kind,data)};
function dokLg(a){var l=a&&a.lang;return l&&kLang({sprache:l})===l?l:kLang(a&&kundeOf(a))}
/* Ein Satz, der auf ein Dokument kommt, in dessen Sprache (nicht in der Sprache der App) */
function dokWort(t,lg){if(!t||!lg||lg==='de')return t;var r=null;try{r=uiText(t,lg)}catch(e){}return r||t}
var kundeFormHTMLM245=kundeFormHTML;kundeFormHTML=function(k,p){var l;if(p==='nk'&&k&&k.sprache==null&&(l=spracheNeu())!=='de')k=Object.assign({},k,{sprache:l});return kundeFormHTMLM245.call(this,k,p)};
var nfKundeM245=nfKunde;nfKunde=function(){var r=nfKundeM245.apply(this,arguments),l;if(NF&&!NF.kundeId&&NF.nk&&NF.nk.sprache==null&&(l=spracheNeu())!=='de')NF.nk.sprache=l;return r};
/* ---------- Telefon: nur melden, was nicht stimmt ---------- */
var telMsgV245=telMsg;telMsg=function(f,c,final,pfx){if(!c||c.leer||(c.ok&&(c.typ===f||c.typ==='any'))||(c.kurz&&!final))return '';return telMsgV245.apply(this,arguments)};
(function(){var st=document.createElement('style');st.textContent='.mxz{border:1px solid var(--line-strong);border-radius:14px;padding:10px 14px 12px;margin:0 0 10px;background:var(--card);display:block}.mxz input,.mxz select{width:100%}.mxk{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 2px}.mxk .lab{margin:0}.mxk .mxweg{flex:none;display:flex;align-items:center;justify-content:center;width:44px;height:40px;margin:-4px -10px 0 0;border:0;background:none;color:var(--warn);cursor:pointer}.mxk .mxweg svg{width:20px;height:20px}.mxz .fld{margin:10px 0 0}.mxz .mxf{margin:0}.mxz>.linkbtn{margin:8px 0 0}.mxg:empty{display:none}.telmsg:empty{display:none}.mxneu[hidden]{display:none!important}'+
  '.grid>.nrf,.grid>.nrf+.fld{grid-column:1/-1}.nrz .zl{margin:0}.nrz b{font-size:17px;font-weight:600}.nre{display:none}.nrf.auf .nrz{display:none}.nrf.auf .nre{display:block}';document.head.appendChild(st)})();
