/* ⟪Baustein kontakte242⟫ */
/* ===== 2.42.0: Kontakte – mehrere E-Mail-Adressen, Endkunden / Lieferanten / Partner, aufgeräumtes Erfassen, Admin › Kunden =====
   Daten: «email» bleibt die Hauptadresse (steht auf Dokumenten), «emailW» ist ihr Stichwort, weitere Adressen stehen in mails:[{id,a,w}].
   Jede weitere Adresse hat eine id: So mischt der Abgleich die Einträge einzeln, und zwei Geräte überschreiben sich nicht. */
function mailsVon(r){if(!r)return [];var L=[],da={};function n(a,w,id){a=String(a||'').trim();if(!a||da[a.toLowerCase()])return;da[a.toLowerCase()]=1;L.push({id:id||'',a:a,w:String(w||'').trim()})}
  n(r.email,r.emailW,'');(Array.isArray(r.mails)?r.mails:[]).forEach(function(m){if(m)n(m.a,m.w,m.id)});return L}
function mailsText(r){return mailsVon(r).map(function(m){return m.a+' '+m.w}).join(' ')}
function hatMail(r,a){a=String(a||'').trim().toLowerCase();return !!a&&mailsVon(r).some(function(m){return m.a.toLowerCase()===a})}
function mxText(t){var l=uiLang();return l&&l!=='de'?(uiText(t,l)||t):t}
function mxWorte(){return ['Bestellungen','Buchhaltung','Service','Privat','Geschäft'].map(mxText)}

/* ----- Eingabe mehrerer Adressen (Kundenseite, neuer Kunde, Lieferanten und Partner) ----- */
var KTD=null;   /* offenes Fenster «Lieferant / Partner»: {id, art, d:{…}} */
function mxRec(p){return p==='nk'?(NF.nk=NF.nk||{}):p==='kt'?(KTD&&KTD.d):curKunde()}
function mxZeilenHTML(p){var r=mxRec(p),L=r&&Array.isArray(r.mails)?r.mails:[];
  return L.map(function(m){return '<div class="mxz" data-mxid="'+esc(m.id)+'"><label class="fld"><span class="lab">Weitere E-Mail-Adresse</span><input type="email" inputmode="email" autocapitalize="off" spellcheck="false" autocomplete="off" data-mx="a" data-pfx="'+p+'" value="'+esc(m.a||'')+'"></label>'+
    '<label class="fld"><span class="lab">Stichwort</span><input data-mx="w" data-pfx="'+p+'" list="mxW" autocomplete="off" value="'+esc(m.w||'')+'" placeholder="z. B. Bestellungen"></label>'+
    '<div class="actions"><button type="button" class="linkbtn" data-act="mx-haupt" data-pfx="'+p+'">Als Hauptadresse</button><button type="button" class="linkbtn mxweg" data-act="mx-weg" data-pfx="'+p+'">Entfernen</button></div></div>'}).join('')+
    '<datalist id="mxW">'+mxWorte().map(function(w){return '<option value="'+esc(w)+'">'}).join('')+'</datalist>'}
function mxHTML(p){return '<div class="mxbox wide" data-mxbox="'+p+'"><div class="mxl">'+mxZeilenHTML(p)+'</div><button type="button" class="linkbtn mxneu" data-act="mx-neu" data-pfx="'+p+'">'+I.plus+'<span>Weitere E-Mail-Adresse</span></button></div>'}
function mxZeichnen(p){[].forEach.call(document.querySelectorAll('[data-mxbox="'+p+'"] .mxl'),function(b){b.innerHTML=mxZeilenHTML(p)})}
function mxSichern(p,r,sofort){if(p==='kd'&&r&&r.id)touch(r,sofort?{now:true}:undefined)}
function mxSetzen(p,L,sofort){var r=mxRec(p);if(!r)return;r.mails=L;mxSichern(p,r,sofort)}
document.addEventListener('input',function(ev){var t=ev.target,f=t&&t.dataset&&t.dataset.mx;if(!f)return;var p=t.dataset.pfx,r=mxRec(p),z=t.closest('.mxz'),id=z&&z.dataset.mxid;if(!r||!id)return;
  mxSetzen(p,(r.mails||[]).map(function(m){if(m.id!==id)return m;var n=Object.assign({},m);n[f]=t.value;return n}));kfWerte(t)});
/* Ist die Hauptadresse leer, rückt die erste weitere nach */
document.addEventListener('change',function(ev){var t=ev.target,d=t&&t.dataset,p=d&&(d.kd==='email'?'kd':d.nk==='email'?'nk':d.kt==='email'?'kt':'');if(!p||String(t.value||'').trim())return;var r=mxRec(p),L=r?mxRein(r.mails):[];if(!L.length)return;
  r.email=L[0].a;r.emailW=L[0].w;t.value=r.email;mxSetzen(p,L.slice(1),true);if(p==='kd'&&r.id)kSignSoon(r);mxZeichnen(p);kfWerte(t)});
/* Leer gelassene Zeilen verschwinden beim Verlassen der Seite von selbst; gespeichert werden sie nie */
function mxRein(L){return (Array.isArray(L)?L:[]).filter(function(m){return m&&String(m.a||'').trim()}).map(function(m){return {id:m.id||newId(),a:String(m.a).trim(),w:String(m.w||'').trim()}})}
function mxFalsch(r){return (Array.isArray(r&&r.mails)?r.mails:[]).filter(function(m){var a=String(m&&m.a||'').trim();return a&&!emailOk(a)})[0]||null}

/* ----- Arten: Endkunden (Datensatz «kunde»), Lieferanten und Partner (Datensatz «kontakt»; die Rolle entscheidet) ----- */
var K_ART=[['kunde','Endkunden'],['lief','Lieferanten'],['part','Partner'],['alle','Alle']];
function ktArt(c){return c&&c.rolle==='Lieferant'?'lief':'part'}
function kArt(){var v=S.kArt||lsGet('servicemappe.kArt')||'kunde';return K_ART.some(function(x){return x[0]===v})&&!isLehrling()?v:'kunde'}
var KROLLEN0=KROLLEN.slice();
function kRollen(){var L=settings().kRollen;L=Array.isArray(L)?L.map(function(x){return x&&x.n}).filter(Boolean):KROLLEN0.slice();L=L.filter(function(x){return x!=='Lieferant'});return ['Lieferant'].concat(L.length?L:['Partner'])}
function ktAddr(c){return [c&&c.strasse,[c&&c.plz,c&&c.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')}
function ktTelLink(c){return c.tel?(pPhone()?'<a href="'+esc(telHref(c.tel))+'" data-stop="1" class="tl">'+esc(c.tel)+'</a>':esc(c.tel)):'Keine Telefonnummer'}
function ktZeile(c){var m=mailsVon(c)[0];
  return '<button class="krow" data-act="kt-edit" data-id="'+esc(c.id)+'"><span class="kn"><b class="notr">'+esc(c.firma||c.name||'')+'</b>'+(c.firma&&c.name?'<small class="notr">'+esc(c.name)+'</small>':'')+'</span>'+
    '<span class="ka'+(ktAddr(c)||m?' notr':'')+'">'+esc(ktAddr(c)||(m?m.a:'Adresse fehlt'))+'</span><span class="kt">'+ktTelLink(c)+'</span><span class="kc"><span class="pill">'+esc(c.rolle||'Partner')+'</span></span></button>'}
var K_NEU={kunde:'Kunde erfassen',lief:'Lieferant erfassen',part:'Partner erfassen',alle:'Neu erfassen'};
var kundenHTMLV242=kundenHTML;
kundenHTML=function(){if(isLehrling())return kundenHTMLV242.apply(this,arguments);
  var art=kArt(),K=recs('kunde').filter(function(k){return !k.anon}),C=kontakte(),n={kunde:K.length,lief:C.filter(function(c){return ktArt(c)==='lief'}).length};n.part=C.length-n.lief;n.alle=K.length+C.length;
  var kopf='<div class="seg" data-lab="Zeigen">'+K_ART.map(function(x){return '<button type="button" data-act="k-art" data-v="'+x[0]+'" aria-pressed="'+(art===x[0])+'"><span>'+x[1]+'</span><small class="notr">'+n[x[0]]+'</small></button>'}).join('')+'</div>';
  if(art==='kunde')return kopf+kundenHTMLV242.apply(this,arguments);
  var L=C.filter(function(c){return art==='alle'||ktArt(c)===art});if(art==='alle')L=L.concat(K);
  function nm(x){return x.kind==='kunde'?(x.nachname||x.firma||''):(x.firma||x.name||'')}L.sort(function(a,b){return nm(a).localeCompare(nm(b),'de')});
  var h=kopf+'<div class="listhead"><span class="hint"><span class="notr">'+L.length+'</span> <span>'+(art==='lief'?(L.length===1?'Lieferant':'Lieferanten'):art==='part'?'Partner':'Kontakte')+'</span></span><button class="btn sm" data-act="k-neu" data-v="'+art+'">'+I.plus+K_NEU[art]+'</button></div>';
  if(!L.length)return h+'<div class="empty"><h2>Noch nichts erfasst</h2><div>'+(art==='lief'?'Hier stehen die Firmen, bei denen du einkaufst.':'Hier stehen Firmen und Personen, mit denen du zusammenarbeitest.')+'</div></div>';
  return h+'<div class="klist">'+lpListe('kontakte|'+art,L,function(x){return x.kind==='kunde'?kZeile242(x):ktZeile(x)})+'</div>'};
function kZeile242(k){var n=auftraegeOf(k).length;return '<button class="krow" data-act="open-k" data-id="'+esc(k.id)+'"><span class="kn"><b>'+esc(kName(k)||'Ohne Namen')+'</b>'+(k.kundenNr?'<small>'+esc(k.kundenNr)+'</small>':'')+'</span><span class="ka">'+esc(kAddr(k)||'Adresse fehlt')+'</span><span class="kt">'+(kTelText(k)?kTelLinks(k):'Keine Telefonnummer')+'</span><span class="kc"><span class="pill">'+n+(n===1?' Auftrag':' Aufträge')+'</span></span></button>'}
/* Suche auf den Seiten Heute, Aufträge, Kunden: Lieferanten und Partner werden auch gefunden */
var searchHTMLV242=searchHTML;
searchHTML=function(q){var h=searchHTMLV242.apply(this,arguments);if(isLehrling())return h;
  try{var w=String(q||'').toLowerCase().split(/\s+/).filter(Boolean),L=w.length?kontakte().filter(function(c){var t=[c.firma,c.name,c.rolle,mailsText(c),c.tel,ktAddr(c),c.notiz].join(' ').toLowerCase();return w.every(function(x){return suchHat(t,x)})}).slice(0,12):[];
    if(L.length)h+='<section class="dsec" id="suchKt"><h2>Lieferanten und Partner <span class="cnt">'+L.length+'</span></h2><div class="klist">'+L.map(ktZeile).join('')+'</div></section>'}catch(e){console.warn(e)}
  return h};

/* ----- Fenster «Lieferant / Partner» ----- */
function kArtSegHTML(akt){return '<div class="grp" style="margin:0 0 14px"><span class="lab">Art</span><div class="seg">'+[['kunde','Endkunde'],['lief','Lieferant'],['part','Partner']].map(function(x){return '<button type="button" data-act="nk-art" data-v="'+x[0]+'" aria-pressed="'+(akt===x[0])+'">'+x[1]+'</button>'}).join('')+'</div></div>'}
kontaktDialog=function(c,vor,art){var neu=!(c&&c.id),d=Object.assign({},vor||{},c||{});d.mails=(Array.isArray(d.mails)?d.mails:[]).map(function(m){return Object.assign({},m)});
  if(neu&&!d.rolle)d.rolle=art==='part'?(kRollen()[1]||'Partner'):'Lieferant';KTD={id:neu?null:c.id,d:d,neu:neu};var a=ktArt(d),R=kRollen();if(d.rolle&&R.indexOf(d.rolle)<0)R.push(d.rolle);if(a==='part')R=R.filter(function(x){return x!=='Lieferant'});
  function inp(id,f,l,t,x){return '<label class="fld'+(x&&x.wide?' wide':'')+'"><span class="lab">'+l+'</span><input id="'+id+'" data-kt="'+f+'" type="'+(t||'text')+'" value="'+esc(d[f]||'')+'" autocomplete="off"'+(x&&x.a||'')+'></label>'}
  openDialog('<h2>'+(neu?K_NEU[a]:(a==='lief'?'Lieferant bearbeiten':'Partner bearbeiten'))+'</h2>'+(neu?kArtSegHTML(a):'')+'<div class="grid">'+inp('ktFirma','firma','Firma','text',{wide:1})+inp('ktName','name','Ansprechperson','text',{wide:1})+
    (a==='part'?'<label class="fld wide"><span class="lab">Rolle</span><select id="ktRolle" data-kt="rolle">'+R.map(function(r){return '<option value="'+esc(r)+'"'+(d.rolle===r?' selected':'')+'>'+esc(r)+'</option>'}).join('')+'</select></label>':'')+
    inp('ktMail','email','E-Mail','email',{wide:1,a:' inputmode="email" autocapitalize="off" spellcheck="false"'})+mxHTML('kt')+inp('ktTel','tel','Telefon','tel',{wide:1})+'</div>'+
    kfFach('kt-adr','Adresse','<div class="grid fdg">'+inp('ktStr','strasse','Strasse und Nr.','text',{wide:1})+inp('ktPlz','plz','PLZ')+inp('ktOrt','ort','Ort')+'</div>',false)+
    kfFach('kt-mehr','Weitere Angaben','<div class="grid">'+(a==='lief'?inp('ktUnsNr','unsereNr','Unsere Kunden-Nr. dort','text',{wide:1}):'')+'<label class="fld wide"><span class="lab">Notiz</span><textarea id="ktNotiz" data-kt="notiz" rows="3">'+esc(d.notiz||'')+'</textarea></label></div>',false)+
    '<p class="err" id="ktErr"></p><div class="foot">'+(neu?'':'<button class="btn danger" data-act="kt-del" data-id="'+esc(c.id)+'">Löschen</button>')+(!neu&&pMail()&&mailsVon(d).length?'<button class="btn" data-act="mail-new" data-to="'+esc(mailsVon(d)[0].a)+'" data-kt="'+esc(c.id)+'">'+I.mail+'E-Mail</button>':'')+
    '<button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="kt-save" data-id="'+(neu?'':esc(c.id))+'">Speichern</button></div>',{modal:true});kfWerte(document.getElementById('ktFirma'))};
document.addEventListener('input',function(ev){var t=ev.target,f=t&&t.dataset&&t.dataset.kt;if(!f||!KTD||t.tagName==='BUTTON')return;KTD.d[f]=t.value;kfWerte(t)});
document.addEventListener('change',function(ev){var t=ev.target,f=t&&t.dataset&&t.dataset.kt;if(f&&KTD&&t.tagName==='SELECT')KTD.d[f]=t.value});
kontaktSave=function(id){if(!KTD)return;var d=KTD.d,err=$('#ktErr');[].forEach.call(document.querySelectorAll('#scrim input[data-kt],#scrim select[data-kt],#scrim textarea[data-kt]'),function(el){d[el.dataset.kt]=el.value});function nein(t){if(err)err.textContent=t}
  ['firma','name','email','emailW','tel','strasse','plz','ort','unsereNr','notiz','rolle'].forEach(function(f){d[f]=String(d[f]==null?'':d[f]).trim()});d.mails=mxRein(d.mails);
  if(!d.firma&&!d.name)return nein('Bitte Firma oder Name eintragen.');if(d.email&&!validEmail(d.email))return nein('Die E-Mail-Adresse ist ungültig.');var x=mxFalsch(d);if(x)return nein('Die E-Mail-Adresse ist ungültig.');
  if(!d.email&&d.mails.length){d.email=d.mails[0].a;d.emailW=d.mails[0].w;d.mails=d.mails.slice(1)}
  var F=['firma','name','rolle','email','emailW','mails','tel','strasse','plz','ort','unsereNr','notiz'],c=id?rec(id):null;
  if(c){F.forEach(function(f){if(JSON.stringify(c[f]==null?'':c[f])!==JSON.stringify(d[f]==null?'':d[f]))c[f]=d[f]});touch(c,{now:true})}else{var o={};F.forEach(function(f){if(d[f]!==''&&!(f==='mails'&&!d.mails.length))o[f]=d[f]});c=newRec('kontakt',o)}
  KTD=null;closeDialog();stay();toast('Kontakt gespeichert');return c};

/* ----- Aufklappbare Fächer im Formular: zugeklappt steht rechts, was schon eingetragen ist ----- */
var KF_AUF={};
function kfBreit(){return innerWidth>=900}
function kfFach(id,titel,innen,auf){var o=KF_AUF[id]!=null?KF_AUF[id]:(auf||kfBreit());return '<details class="ddgrp kfach" data-kf="'+id+'"'+(o?' open':'')+'><summary><span class="lab">'+titel+'</span><span class="ddsum notr"></span>'+I.chev+'</summary><div class="kf-in">'+innen+'</div></details>'}
function kfWerte(el){var root=el&&(el.closest('#scrim .dialog')||el.closest('.card')||el.closest('.main'));if(!root)return;
  [].forEach.call(root.querySelectorAll('.kfach'),function(d){var L=[].map.call(d.querySelectorAll('input:not([type=checkbox]):not([data-mx="w"]),select,textarea'),function(i){return i.closest('[hidden]')?'':String(i.value||'').trim()}).filter(Boolean),
      s=d.querySelector(':scope>summary>.ddsum'),sp=d.querySelector('[data-act="sprache"][aria-pressed="true"]'),t='';
    if(/adr$/.test(d.dataset.kf)){var g=function(f){var i=d.querySelector('[data-nk="'+f+'"],[data-kd="'+f+'"],[data-kt="'+f+'"]');return i?String(i.value||'').trim():''};t=[g('strasse'),[g('plz'),g('ort')].filter(Boolean).join(' ')].filter(Boolean).join(', ')}
    else{if(sp)L.unshift(sp.textContent.trim());var nr=d.querySelector('[data-nk="kundenNr"]');if(nr&&!nr.value&&nr.placeholder)L.push(nr.placeholder);t=L.join(' · ')}
    if(s&&s.textContent!==t)s.textContent=t})}
/* Das Kundenformular in Fächer ordnen; gilt für «Kunde erfassen», die Kundenseite und den Schritt «Kunde» im Servicegang */
function kfOrdnen(root,p){var q=function(f){var e=root.querySelector('[data-'+p+'="'+f+'"]');return e?(e.closest('.fld')||null):null},vn=q('vorname'),grid=vn&&vn.closest('.grid');if(!grid||grid.dataset.ord)return;grid.dataset.ord='1';
  var F=p==='nk'?kForm():{},weg=function(f){return p==='nk'&&F[f]==='weg'};
  var t=document.createElement('div');t.innerHTML=kfFach(p+'-adr','Adresse','<div class="grid fdg"></div>')+kfFach(p+'-kon','Telefon und E-Mail','<div class="grid"></div>')+kfFach(p+'-mehr','Weitere Angaben','<div class="grid"></div>');
  var A=t.children[0],K=t.children[1],M=t.children[2],ein=function(d,L){var g=d.querySelector('.grid');L.forEach(function(x){if(x)g.appendChild(x)})};
  var sp=root.querySelector('[data-act="sprache"][data-pfx="'+p+'"]'),spg=sp&&sp.closest('.grp'),nl=root.querySelector('[data-act="newsletter"][data-pfx="'+p+'"]'),nlg=nl&&nl.closest('.grp'),alt=root.querySelector('.nkmehr');
  ein(A,weg('adresse')?[]:[q('strasse'),q('plz'),q('ort')]);ein(K,[weg('mobil')?null:q('mobil'),weg('festnetz')?null:q('festnetz'),weg('email')?null:q('email')]);
  if(!weg('email')){var g=K.querySelector('.grid');g.insertAdjacentHTML('beforeend',mxHTML(p))}
  if(spg&&!weg('sprache'))M.querySelector('.kf-in').insertBefore(spg,M.querySelector('.grid'));ein(M,[q('kundenNr')]);if(nlg&&!weg('newsletter'))M.querySelector('.kf-in').appendChild(nlg);
  ['strasse','plz','ort','mobil','festnetz','email'].forEach(function(f){var e=q(f);if(e&&grid.contains(e))e.remove()});if(spg&&spg.isConnected&&!M.contains(spg))spg.remove();if(nlg&&nlg.isConnected&&!M.contains(nlg))nlg.remove();
  if(weg('firma')&&q('firma'))q('firma').remove();var an=root.querySelector('[data-act="anrede"][data-pfx="'+p+'"]'),ang=an&&an.closest('.grp');if(weg('anrede')&&ang)ang.remove();
  if(alt)alt.remove();var nach=grid.nextElementSibling&&grid.nextElementSibling.id===p+'Match'?grid.nextElementSibling:grid;
  [M,K,A].forEach(function(d){if(d.querySelector('input,button,select'))nach.parentNode.insertBefore(d,nach.nextSibling)});kfWerte(grid)}
document.addEventListener('toggle',function(ev){var d=ev.target;if(d&&d.classList&&d.classList.contains('kfach')&&d.isConnected)KF_AUF[d.dataset.kf]=d.open},true);
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.closest&&t.closest('.kfach'))kfWerte(t)});
document.addEventListener('click',function(ev){var t=ev.target&&ev.target.closest&&ev.target.closest('.kfach button');if(t)setTimeout(function(){if(t.isConnected)kfWerte(t)},30)},true);
/* Eingabetaste: weiter zum nächsten Feld, ein zugeklapptes Fach geht dabei auf */
document.addEventListener('keydown',function(ev){var t=ev.target;if(ev.key!=='Enter'||!t||t.tagName!=='INPUT'||!t.closest||!(t.dataset.nk!=null||t.dataset.kt!=null||t.dataset.kd!=null))return;var R=t.closest('#scrim .dialog');if(!R)return;
  var L=[].filter.call(R.querySelectorAll('input:not([type=checkbox]):not([type=hidden]):not([type=search]),textarea'),function(x){return (x.dataset.nk!=null||x.dataset.kt!=null)}),i=L.indexOf(t),n=L[i+1];if(i<0||!n)return;ev.preventDefault();var d=n.closest('.kfach');if(d&&!d.open){d.open=true}n.focus()});

/* ----- «Kunde erfassen»: Suchen und Erfassen sind zwei Schachteln, offen ist immer nur eine ----- */
var nfKundeV242=nfKunde;
nfKunde=function(){var r=nfKundeV242.apply(this,arguments);if(NF.kundeId)return r;try{nkOrdnen()}catch(e){console.warn(e)}return r};
function nkOrdnen(){var d=document.querySelector('#scrim .dialog');if(!d||d.querySelector('#nkNeu'))return;var foot=d.querySelector('.foot'),h2=d.querySelector('h2'),q=d.querySelector('#kq'),s=q&&q.closest('label.search'),kres=d.querySelector('#kres'),ef=d.querySelector('#efBox');if(!foot||!s||!kres)return;
  var nur=NF.kind==='kunde-only',hat=recs('kunde').some(function(k){return !k.anon}),neuAuf=nur||!hat;
  /* Erklärungen oben fallen weg; was bleibt, steht unter seiner Stelle */
  var lab=s.previousElementSibling,hin=s.nextElementSibling,h3=kres.nextElementSibling,min=d.querySelector('#nkMin'),form=[],x=ef;while(x&&x!==foot){form.push(x);x=x.nextElementSibling}
  var S1=document.createElement('details'),N=document.createElement('details');S1.className=N.className='ddgrp kwahl';S1.id='nkSuche';N.id='nkNeu';
  S1.innerHTML='<summary><span class="lab">Bestehenden Kunden suchen</span>'+I.chev+'</summary><div class="kf-in"></div>';N.innerHTML='<summary><span class="lab">Neu erfassen</span>'+I.chev+'</summary><div class="kf-in"></div>';
  d.insertBefore(S1,foot);d.insertBefore(N,foot);var a=S1.lastChild,b=N.lastChild;s.style.margin='0 0 6px';a.appendChild(s);if(hin&&hin.classList.contains('hint')){hin.style.margin='0';a.appendChild(hin)}a.appendChild(kres);
  form.forEach(function(y){if(y!==min)b.appendChild(y)});if(lab&&lab.classList.contains('lab'))lab.remove();var z=h2;while(z&&z.nextElementSibling&&z.nextElementSibling!==S1){var w=z.nextElementSibling;if(w===h3||w===min||w.classList.contains('hint')||w.tagName==='H3'){w.remove();continue}z=w}
  kfOrdnen(b,'nk');
  if(min){min.style.margin='0 0 14px';var m=b.querySelector('#nkMatch'),g=b.querySelector('.grid[data-ord]');(m||g).insertAdjacentElement('afterend',min)}
  if(!hat){S1.style.display='none';N.classList.add('fest');N.querySelector('summary').style.display='none'}
  if(nur&&!isLehrling()&&!d.querySelector('[data-act="nk-art"]'))h2.insertAdjacentHTML('afterend',kArtSegHTML('kunde'));
  S1.open=!neuAuf;N.open=neuAuf;nkFuss()}
function nkFuss(){var N=document.getElementById('nkNeu'),b=document.querySelector('#scrim [data-act="nk-save"]');if(N&&b)b.style.display=N.open?'':'none'}
document.addEventListener('toggle',function(ev){var d=ev.target;if(!d||!d.classList||!d.classList.contains('kwahl')||!d.isConnected)return;var o=document.getElementById(d.id==='nkNeu'?'nkSuche':'nkNeu');
  if(d.open){if(o&&o.open)o.open=false;if(d.id==='nkNeu')nkUebernehmen();else if(d.id==='nkSuche'){var q=d.querySelector('#kq');if(q&&kfBreit())try{q.focus({preventScroll:true})}catch(e){}}}
  else if(o&&!o.open&&o.style.display!=='none'&&!d.dataset.zu){/* beide zu: erlaubt */}nkFuss()},true);
/* Was schon ins Suchfeld getippt ist, muss man nicht nochmals tippen */
function nkUebernehmen(){var q=document.getElementById('kq'),t=q?String(q.value||'').trim():'',nk=NF.nk=NF.nk||{};if(!t||nk.nachname||nk.vorname||nk.firma||nk.mobil||nk.festnetz||nk.email||/^k-?\d+$/i.test(t))return;var o={};
  if(/@/.test(t))o.email=t;else if(/^[+0-9 ()\/.-]{6,}$/.test(t)){var c=telCheck(t);o[/^(\+41 ?7|07)/.test(t.replace(/\s/g,''))?'mobil':'festnetz']=c&&c.ok&&c.fmt?c.fmt:t}
  else if(/\d/.test(t))return;else if(/\b(gmbh|ag|sa|sàrl|sarl|kg|ltd|llc|inc|srl|oy|ab|as|verein|stiftung|praxis|restaurant|hotel)\b/i.test(t))o.firma=t;else{var w=t.split(/\s+/);o.nachname=w.pop();if(w.length)o.vorname=w.join(' ')}
  nkFuellen(o);var g=document.querySelector('#nkNeu .grid');if(g)kfWerte(g)}
var renderKresV242=renderKres;
renderKres=function(q){renderKresV242.apply(this,arguments);try{var e=document.querySelector('#kres .emptyline');if(e)e.innerHTML='<span>Kein Kunde gefunden.</span> <button type="button" class="linkbtn inline" data-act="nk-auf">Neu erfassen</button>'}catch(x){}};
/* Einstellungen des Admins: Pflichtfelder prüfen, bevor gespeichert wird */
var K_FELD=[['anrede','Anrede',0],['firma','Firma',1],['adresse','Adresse',1],['mobil','Handy',1],['festnetz','Festnetz',1],['email','E-Mail',1],['sprache','Sprache der Dokumente',0],['newsletter','Newsletter',0]];
function kForm(){var f=settings().kForm,o={};K_FELD.forEach(function(x){var v=f&&f[x[0]];o[x[0]]=v==='weg'||(v==='pflicht'&&x[2])?v:'zeigen'});return o}
function nkFehlt(nk){var F=kForm(),L=[];K_FELD.forEach(function(x){if(F[x[0]]!=='pflicht')return;var ok=x[0]==='adresse'?(String(nk.strasse||'').trim()&&String(nk.plz||nk.ort||'').trim()):String(nk[x[0]]||'').trim();if(!ok)L.push(x)});return L}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="nk-save"]');if(!b||!Auth.unlocked)return;var nk=NF.nk||{};
  var f=mxFalsch(nk),L=nkFehlt(nk);if(!f&&!L.length){if(Array.isArray(nk.mails)){nk.mails=mxRein(nk.mails);if(!nk.mails.length)delete nk.mails}return}
  ev.preventDefault();ev.stopImmediatePropagation();ev.stopPropagation();
  if(f){toast('Die E-Mail-Adresse braucht ein @ und eine Endung, z. B. name@firma.ch.');nkZeig('kon');return}
  toast('Bitte noch ausfüllen: '+L.map(function(x){return mxText(x[1])}).join(', '));var x=L[0][0];nkZeig(x==='adresse'?'adr':x==='firma'?'':'kon',x==='adresse'?'strasse':x)},true);
function nkZeig(fach,feld){var d=fach&&document.querySelector('#nkNeu .kfach[data-kf="nk-'+fach+'"]');if(d)d.open=true;var i=feld&&document.querySelector('#nkNeu [data-nk="'+feld+'"]');if(i)i.focus()}
/* Kundenseite und Schritt «Kunde»: dieselben Fächer */
var renderKundeV242=renderKunde;renderKunde=function(){var r=renderKundeV242.apply(this,arguments);try{var c=document.querySelector('#app .kpage .c-form');if(c)kfOrdnen(c,'kd');kAdminKarte()}catch(e){console.warn(e)}return r};
if(typeof renderSection==='function'){var renderSectionV242=renderSection;renderSection=function(){var r=renderSectionV242.apply(this,arguments);try{if(S.view==='einsatz'){var m=document.querySelector('#content')||document.querySelector('#app .main');if(m&&m.querySelector('[data-kd="vorname"]'))kfOrdnen(m,'kd')}}catch(e){console.warn(e)}return r}}
if(typeof renderEinsatz==='function'){var renderEinsatzV242=renderEinsatz;renderEinsatz=function(){var r=renderEinsatzV242.apply(this,arguments);try{var m=document.querySelector('#content')||document.querySelector('#app .main');if(m&&m.querySelector('[data-kd="vorname"]'))kfOrdnen(m,'kd')}catch(e){console.warn(e)}return r}}
/* Ein Lieferant ist aus Versehen als Kunde erfasst: Der Admin verschiebt ihn (nur ohne Aufträge) */
function kAdminKarte(){var k=rec(S.id);if(!k||!isAdmin()||auftraegeOf(k,true).length)return;var b=document.querySelector('#app [data-act="k-del"]'),a=b&&b.closest('.actions');if(a&&!a.querySelector('[data-act="k-zu-lief"]'))a.insertAdjacentHTML('afterbegin','<button class="btn" data-act="k-zu-lief" data-id="'+esc(k.id)+'">Zu den Lieferanten verschieben</button>')}
function kZuLief(k){if(!k||!isAdmin()||auftraegeOf(k,true).length)return;confirmDialog('Zu den Lieferanten verschieben?','Name, Adresse, Telefon und E-Mail ziehen mit. Bei den Endkunden steht der Eintrag danach nicht mehr.','Verschieben',function(){
  var o={firma:k.firma||'',name:[k.vorname,k.nachname].filter(Boolean).join(' '),rolle:'Lieferant',email:k.email||'',tel:k.festnetz||k.mobil||'',strasse:k.strasse||'',plz:k.plz||'',ort:k.ort||'',notiz:[k.notiz,k.festnetz&&k.mobil?k.mobil:''].filter(Boolean).join('\n')};if(!o.firma&&o.name){o.firma=o.name;o.name=''}
  if(k.emailW)o.emailW=k.emailW;if(mxRein(k.mails).length)o.mails=mxRein(k.mails);newRec('kontakt',o);try{audit('Zu den Lieferanten verschoben: '+kShort(k))}catch(e){}adminDel(k).then(function(){S.kArt='lief';S.stack=[];navTo('kunden');toast('Verschoben')})})}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="mx-"],[data-act="k-art"],[data-act="k-neu"],[data-act="nk-art"],[data-act="nk-auf"],[data-act="k-zu-lief"],[data-act^="kx-"]');if(!b||b.disabled||!Auth.unlocked)return;var act=b.dataset.act;ev.preventDefault();ev.stopPropagation();
  if(act==='k-art'){S.kArt=b.dataset.v;lsSet('servicemappe.kArt',S.kArt);renderHomeBody();return}
  if(act==='k-neu'){if(b.dataset.v==='lief'||b.dataset.v==='part')kontaktDialog(null,null,b.dataset.v);else{NF={kind:'kunde-only'};nfKunde()}return}
  if(act==='nk-auf'){var N=document.getElementById('nkNeu');if(N)N.open=true;return}
  if(act==='k-zu-lief'){kZuLief(rec(b.dataset.id));return}
  if(act==='nk-art'){nkArtWechsel(b.dataset.v);return}
  var p=b.dataset.pfx,r=mxRec(p);if(!r)return;var L=Array.isArray(r.mails)?r.mails:[],z=b.closest('.mxz'),id=z&&z.dataset.mxid;
  if(act==='mx-neu'){mxSetzen(p,L.concat([{id:newId(),a:'',w:''}]));mxZeichnen(p);var i=document.querySelectorAll('[data-mxbox="'+p+'"] [data-mx="a"]');if(i.length)i[i.length-1].focus();return}
  if(act==='mx-weg'){mxSetzen(p,L.filter(function(m){return m.id!==id}),true);mxZeichnen(p);kfWerte(document.querySelector('[data-mxbox="'+p+'"]'));return}
  if(act==='mx-haupt'){var m=L.filter(function(x){return x.id===id})[0];if(!m||!String(m.a||'').trim())return;if(!emailOk(m.a)){toast('Die E-Mail-Adresse braucht ein @ und eine Endung, z. B. name@firma.ch.');return}
    var a=String(r.email||'').trim(),w=String(r.emailW||'');r.email=String(m.a).trim();r.emailW=String(m.w||'').trim();mxSetzen(p,L.map(function(x){return x.id===id?(a?{id:x.id,a:a,w:w}:null):x}).filter(Boolean),true);if(p==='kd'&&r.id)kSignSoon(r);
    [].forEach.call(document.querySelectorAll(p==='kt'?'#ktMail':'[data-'+p+'="email"]'),function(e){e.value=r.email;e.classList.remove('inval')});mxZeichnen(p);kfWerte(document.querySelector('[data-mxbox="'+p+'"]'));toast('Hauptadresse gesetzt');return}
  if(KD_ACT[act])KD_ACT[act](b)});
/* Art wechseln, ohne Getipptes zu verlieren */
function nkArtWechsel(v){var imKt=!!(KTD&&document.getElementById('ktFirma'));
  if(v==='kunde'){if(!imKt)return;var d=KTD.d;NF={kind:'kunde-only'};KTD=null;nfKunde();var w=String(d.name||'').trim().split(/\s+/).filter(Boolean),o={firma:d.firma||'',email:d.email||'',strasse:d.strasse||'',plz:d.plz||'',ort:d.ort||''};if(w.length){o.nachname=w.pop();o.vorname=w.join(' ')}if(d.tel)o[/^(\+417|07)/.test(String(d.tel).replace(/\s/g,''))?'mobil':'festnetz']=d.tel;
    nkFuellen(o);NF.nk.mails=d.mails||[];NF.nk.emailW=d.emailW||'';mxZeichnen('nk');var g=document.querySelector('#nkNeu .grid');if(g)kfWerte(g);return}
  var vor;if(imKt){vor=KTD.d;vor.rolle=v==='lief'?'Lieferant':(kRollen()[1]||'Partner')}else{var k=NF.nk||{};vor={firma:k.firma||'',name:[k.vorname,k.nachname].filter(Boolean).join(' '),email:k.email||'',emailW:k.emailW||'',mails:k.mails||[],tel:k.festnetz||k.mobil||'',strasse:k.strasse||'',plz:k.plz||'',ort:k.ort||''}}
  kontaktDialog(null,vor,v)}

/* ----- Schreiben: Hat der Empfänger mehrere Adressen, stehen alle zur Wahl ----- */
function kmAdrHTML(r,wert,ziel,eine){var L=mailsVon(r);if(L.length<2)return '';var da=String(wert||'').toLowerCase().split(/[,;\s]+/);
  return '<div class="seg" data-lab="Adressen" data-ziel="'+ziel+'" id="kmAdr" style="margin:8px 0">'+L.map(function(m){return '<button type="button" data-act="'+(eine?'km-adr1':'km-adr')+'" data-v="'+esc(m.a)+'" aria-pressed="'+(da.indexOf(m.a.toLowerCase())>=0)+'"><span class="notr">'+esc(m.a)+'</span><small class="notr">'+esc(m.w)+'</small></button>'}).join('')+'</div>'}
AWZ_MEHR['km-adr']=1;
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="km-adr1"]');if(!b)return;ev.preventDefault();var i=document.getElementById(b.closest('.seg').dataset.ziel);if(!i)return;i.value=b.dataset.v;[].forEach.call(b.parentNode.children,function(x){x.setAttribute('aria-pressed',String(x===b))});i.dispatchEvent(new Event('input',{bubbles:true}))});
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="km-adr"]');if(!b)return;ev.preventDefault();var seg=b.closest('.seg'),i=document.getElementById(seg.dataset.ziel);if(!i)return;var L=String(i.value||'').split(/[,;]+/).map(function(x){return x.trim()}).filter(Boolean),a=b.dataset.v,j=L.map(function(x){return x.toLowerCase()}).indexOf(a.toLowerCase());
  if(j>=0)L.splice(j,1);else L.push(a);i.value=L.join(', ');b.setAttribute('aria-pressed',String(j<0));i.dispatchEvent(new Event('input',{bubbles:true}))});
document.addEventListener('input',function(ev){var t=ev.target,s=document.getElementById('kmAdr');if(!s||!t||t.id!==s.dataset.ziel)return;var L=String(t.value||'').toLowerCase().split(/[,;\s]+/);[].forEach.call(s.querySelectorAll('button'),function(b){var on=String(L.indexOf(b.dataset.v.toLowerCase())>=0);if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)})});

/* ----- Admin › Kunden: Erfassen einrichten ----- */
function kNrMuster(){var s=String(settings().knrStart||'').trim(),m=/^(.*?)(\d+)$/.exec(s);return m?{p:m[1],n:parseInt(m[2],10),len:m[2].length}:null}
var naechsteKundenNrV242=naechsteKundenNr;
naechsteKundenNr=function(){var M=kNrMuster();if(!M)return naechsteKundenNrV242.apply(this,arguments);var n=M.n,len=M.len;recs('kunde').forEach(function(k){var m=/^(.*?)(\d+)$/.exec(String(k.kundenNr||'').trim());if(!m||m[1]!==M.p)return;var x=parseInt(m[2],10);if(x>=n&&m[2].length<=Math.max(len,m[2].length)){n=x+1;len=Math.max(len,m[2].length)}});
  var s=String(n);while(s.length<len)s='0'+s;return M.p+s};
function anreden(){var L=settings().kAnreden;L=Array.isArray(L)?L.map(function(x){return x&&x.n}).filter(Boolean):null;return L&&L.length?L:ANREDEN.slice()}
function kdListe(feld,std){var L=settings()[feld];return Array.isArray(L)&&L.length?L.map(function(x){return Object.assign({},x)}):std.map(function(n,i){return {id:'std'+i,n:n}})}
function kdSpeichern(feld,L){var s=settings();s[feld]=L;saveSettings(s)}
function kdListeHTML(feld,L,fest){return '<div class="kdl" data-kdl="'+feld+'">'+L.map(function(x){var f=fest&&fest===x.n;return '<div class="kdz" data-id="'+esc(x.id)+'"><input data-kdn="'+feld+'" value="'+esc(x.n)+'"'+(f?' disabled':'')+' aria-label="Bezeichnung">'+(f?'':'<button type="button" class="linkbtn" data-act="kx-weg" data-f="'+feld+'">Entfernen</button>')+'</div>'}).join('')+'<button type="button" class="linkbtn mxneu" data-act="kx-neu" data-f="'+feld+'">'+I.plus+'<span>Weitere</span></button></div>'}
function kundenAdminHTML(){var F=kForm(),n=naechsteKundenNr();
  return '<div class="card"><h2>Formular «Kunde erfassen»</h2><div class="kdform">'+K_FELD.map(function(x){return '<div class="grp"><span class="lab">'+x[1]+'</span><div class="seg">'+[['zeigen','zeigen'],['pflicht','Pflicht'],['weg','weglassen']].filter(function(o){return o[0]!=='pflicht'||x[2]}).map(function(o){return '<button type="button" data-act="kx-feld" data-f="'+x[0]+'" data-v="'+o[0]+'" aria-pressed="'+(F[x[0]]===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>'}).join('')+'</div>'+
    '<p class="hint" data-kurz="0" style="margin:10px 0 0">Gilt für neue Kunden. Auf der Seite des Kunden bleiben alle Felder sichtbar.</p></div>'+
  '<div class="card"><h2>Kunden-Nr.</h2><label class="fld"><span class="lab">Nächste Kunden-Nr.</span><div class="fldrow"><input id="kdNr" value="'+esc(n)+'" autocapitalize="characters" autocomplete="off"><button type="button" class="btn" data-act="kx-nr">Speichern</button></div><span class="fhint">Danach zählt die App von selbst weiter. Der Teil vor der Zahl ist frei, zum Beispiel K- oder 2027-.</span></label></div>'+
  '<div class="card"><h2>Lieferanten und Partner</h2><span class="lab">Rollen</span>'+kdListeHTML('kRollen',kdListe('kRollen',KROLLEN0),'Lieferant')+'<p class="hint" data-kurz="0" style="margin:8px 0 0">«Lieferant» steht unter «Lieferanten», alle anderen unter «Partner».</p></div>'+
  '<div class="card"><h2>Anreden</h2>'+kdListeHTML('kAnreden',kdListe('kAnreden',ANREDEN))+'<p class="hint" data-kurz="0" style="margin:8px 0 0">Eigene Anreden stehen auf Dokumenten so, wie du sie schreibst.</p></div>'+
  '<div class="card"><h2>Kunden übernehmen und aufräumen</h2><div class="actions"><button type="button" class="btn" data-act="kimp">'+I.dl+'Kundenliste importieren</button><button type="button" class="btn" data-act="kx-doppel">Doppelte suchen</button></div><p class="hint" data-kurz="0" style="margin:8px 0 0">Import aus Excel, CSV oder vCard. Doppelte findest du auch auf der Seite des Kunden; dort lassen sie sich zusammenführen.</p><div id="kdDop"></div></div>'}
function kdDoppelHTML(){var da={},P=[];recs('kunde').forEach(function(k){if(k.anon)return;kundeMatches(k,k.id).forEach(function(m){var i=[k.id,m.k.id].sort().join('|');if(da[i]||m.k.anon)return;da[i]=1;P.push({a:k,b:m.k,w:m.why})})});
  if(!P.length)return '<p class="hint" style="margin:10px 0 0">Keine doppelten Kunden gefunden.</p>';
  return '<div class="kstl" style="margin:10px 0 0">'+P.slice(0,60).map(function(x){return '<button type="button" class="kstrow kdd" data-act="open-k" data-id="'+esc(x.a.id)+'"><div class="kst-t"><b class="notr">'+esc((kName(x.a)||'')+' · '+(kName(x.b)||''))+'</b><div class="kst-z">'+x.w.map(function(w){return '<span>'+esc(w)+'</span>'}).join(', ')+'</div></div></button>'}).join('')+'</div>'}
var KD_ACT={
  'kx-feld':function(b){var s=settings(),f=Object.assign({},s.kForm||{});f[b.dataset.f]=b.dataset.v;s.kForm=f;saveSettings(s);[].forEach.call(b.parentNode.children,function(x){x.setAttribute('aria-pressed',String(x===b))})},
  'kx-nr':function(){var i=document.getElementById('kdNr'),v=i?i.value.trim():'';if(!/\d$/.test(v)){toast('Die Nummer muss mit einer Zahl enden, z. B. K-0001.');return}if(recs('kunde').some(function(k){return String(k.kundenNr||'').trim().toLowerCase()===v.toLowerCase()})){toast('Diese Nummer ist schon vergeben.');return}
    var s=settings();s.knrStart=v;saveSettings(s);i.value=naechsteKundenNr();toast(i.value===v?'Gespeichert':'Höhere Nummern sind schon vergeben. Weiter geht es mit '+i.value+'.')},
  'kx-weg':function(b){var f=b.dataset.f,id=b.closest('.kdz').dataset.id,L=kdListe(f,f==='kRollen'?KROLLEN0:ANREDEN).filter(function(x){return x.id!==id});if(!L.length)return;kdSpeichern(f,L);stay()},
  'kx-neu':function(b){var f=b.dataset.f,L=kdListe(f,f==='kRollen'?KROLLEN0:ANREDEN);L.push({id:newId(),n:''});var box=b.closest('.kdl');box.outerHTML=kdListeHTML(f,L,f==='kRollen'?'Lieferant':'');var n=document.querySelectorAll('[data-kdl="'+f+'"] input');n[n.length-1].focus()},
  'kx-doppel':function(){var d=document.getElementById('kdDop');if(d)d.innerHTML=kdDoppelHTML()}
};
document.addEventListener('change',function(ev){var t=ev.target,f=t&&t.dataset&&t.dataset.kdn;if(!f||!isAdmin())return;var id=t.closest('.kdz').dataset.id,v=t.value.trim(),std=f==='kRollen'?KROLLEN0:ANREDEN,L=kdListe(f,std),x=L.filter(function(y){return y.id===id})[0],alt=x?x.n:'';if(!v){t.value=alt;return}
  if(L.some(function(y){return y.id!==id&&y.n.toLowerCase()===v.toLowerCase()})){toast('Diese Bezeichnung gibt es schon.');t.value=alt;return}
  if(x)x.n=v;else L.push({id:id,n:v});kdSpeichern(f,L);if(f==='kRollen'&&alt&&alt!==v)recs('kontakt').forEach(function(c){if(c.rolle===alt){c.rolle=v;touch(c)}});toast('Gespeichert')});
/* Zusammenführen: weitere Adressen ziehen mit */
var mergeKundeV242=mergeKunde;
mergeKunde=function(target,src){var alt=mailsVon(target),r=mergeKundeV242.apply(this,arguments);try{var da={};da[String(target.email||'').trim().toLowerCase()]=1;var L=[];alt.concat(mailsVon(src)).forEach(function(m){var k=m.a.toLowerCase();if(da[k])return;da[k]=1;L.push({id:m.id||newId(),a:m.a,w:m.w})});if(L.length||(target.mails||[]).length)target.mails=L;touch(target)}catch(e){console.warn(e)}return r};
var admTilesHTMLV242=admTilesHTML;
admTilesHTML=function(head,T){try{if(isAdmin()&&Array.isArray(T)){if(!T.some(function(x){return x.id==='kundencfg'})){var i=T.map(function(x){return x.id}).indexOf('kundeninfo'),k={id:'kundencfg',dir:'kun',t:'Kunden erfassen',ic:'users',s:'Felder, Kunden-Nr., Rollen, Import',html:S.admSub==='kundencfg'?kundenAdminHTML():''};if(i<0)T=T.concat([k]);else T.splice(i,0,k)}}}catch(e){console.warn(e)}return admTilesHTMLV242.call(this,head,T)};

