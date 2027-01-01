/* ⟪Baustein messenger⟫ */

/* ===== 2.15.0: Messenger in David's APP (seit 2.34 heisst er Briefanger, in 2.33 Breo, davor Funkbox; interne Namen und der Schlüssel-Zusatz «breo-lokal-v1» bleiben, sonst wären gespeicherte Chats nicht mehr lesbar) =====
   Der Messenger läuft in einem eigenen Fenster (iframe) über der Seite «Messenger» und bleibt im Hintergrund geladen,
   damit Nachrichten auch ankommen, wenn eine andere Seite offen ist. Server ist dieselbe sync.php wie der Abgleich
   (mit «?fb»). Verschlüsselt wird im Messenger selbst (Ende-zu-Ende); der Server sieht nur Datensalat.
   Teamkollegen sehen sich automatisch: Jede Person legt ihre öffentliche Karte (Postfach + öffentlicher Schlüssel)
   als Datensatz «fbxkarte» ab, der mit dem Abgleich der App (verschlüsselt) zu allen Geräten geht.
   Eingeladene ohne App (z. B. iPhone) nutzen die Seite der sync.php im Browser und kommen per QR-Code dazu. */
var FBX_HTML=⟦jstext ../messenger/dist/briefanger-embed.html⟧;
SRV_PHP=⟦jstext ../messenger/dist/sync-davidsapp.php⟧;   /* sync.php Version 3: Abgleich und Messenger in einer Datei */
KINDS.fbxkarte=1;KINDS.fbxgeraet=1;
I.msg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 5.5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-4.5 3.5v-3.5h-1a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/></svg>';
(function(){var i=NAVS_ALL.map(function(x){return x[0]}).indexOf('mail');NAVS_ALL.splice(i<0?NAVS_ALL.length:i+1,0,['msg','Briefanger','msg'])})();
TITEL.msg='Briefanger';
var FBX={frame:null,host:null,lang:'',user:'',unread:0,sig:'',timer:null};
function fbxConf(){var st=settings();return st.fbx&&st.fbx.join?st.fbx:null}
function fbxServer(){var c=srvConf();return c.url?c.url+(c.url.indexOf('?')>=0?'&':'?')+'fb':''}
function fbxCode(){var a=new Uint8Array(24);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(x){return ('0'+x.toString(16)).slice(-2)}).join('')}
/* Karten der Teamkollegen (nur aktive Benutzer, ohne mich) */
/* Unter diesem Namen sehen mich die anderen: der Admin mit Vor- und Nachname statt «Admin» */
function fbxName(){var n=userName();try{return anzeigeName(meId(),n)||n}catch(e){return n}}
function fbxTeam(){var ids={},v={};recs('fbxgeraet').forEach(function(r){v[r.uid]=1});try{benutzer().forEach(function(u){if(!u.deleted)ids[u.id]=u.role==='admin'?2:1})}catch(e){}
  return recs('fbxkarte').filter(function(r){return r.card&&r.uid!==meId()&&(!Object.keys(ids).length||ids[r.uid])}).map(function(r){var c=JSON.parse(JSON.stringify(r.card));c.n=r.name||c.n;c.u=r.uid;if(v[r.uid])c.v=1;if(ids[r.uid]===2)c.chef=1;if(r.alt)c.alt=r.alt;return c})}
function fbxSaveCard(card,alt){if(!card||!card.b||!Auth.user)return;var id='fbxk_'+meId(),r=Store.cases.get(id),gleich=r&&!r.deleted&&r.card&&r.card.b===card.b,a=(alt&&alt.length?alt:gleich&&r.alt)||null;
  if(gleich&&r.card.p===card.p&&r.card.w===card.w&&r.card.s===card.s&&r.name===fbxName()&&JSON.stringify(r.alt||null)===JSON.stringify(a))return;
  if(!r||r.deleted){var now=Date.now();r={id:id,kind:'fbxkarte',createdAt:now,updatedAt:now,dataChangedAt:now,createdBy:Auth.user.id,createdByName:Auth.user.name};Store.cases.set(id,r)}
  r.uid=meId();r.name=fbxName();r.card=card;if(a)r.alt=a;else delete r.alt;r.deleted=false;touch(r,{now:true})}
function fbxVisible(){return !!(Auth.unlocked&&S.view==='home'&&S.tab==='msg'&&!$('#scrim'))}
function fbxPlace(){var h=FBX.host;if(!h)return;var m=fbxVisible()&&document.querySelector('.shell-main .main');
  if(!m){h.style.visibility='hidden';h.style.pointerEvents='none';return}
  var r=m.getBoundingClientRect(),t=r.top;h.style.left=r.left+'px';h.style.top=t+'px';h.style.width=r.width+'px';h.style.height=Math.max(0,r.bottom-t)+'px';
  var was=h.style.visibility==='visible';h.style.visibility='visible';h.style.pointerEvents='auto';
  if(!was){try{FBX.frame.contentWindow.funkboxShown&&FBX.frame.contentWindow.funkboxShown()}catch(e){}}}
/* Hell oder dunkel: Briefanger folgt der Einstellung der App */
function fbxThema(){var t=document.documentElement.getAttribute('data-theme');return t==='dark'||t==='light'?t:''}
function fbxDunkel(){var t=fbxThema();return t?t==='dark':!!(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)}
function fbxFarbe(){if(!FBX.host)return;var d=fbxDunkel();if(FBX.dunkel===d&&FBX.thema===fbxThema())return;FBX.dunkel=d;FBX.thema=fbxThema();FBX.host.style.background=d?'#070b18':'#eaf1ff';try{FBX.frame.contentWindow.funkboxTheme&&FBX.frame.contentWindow.funkboxTheme()}catch(e){}}
/* Briefanger legt auf dem Gerät alles verschlüsselt ab. Der Schlüssel entsteht aus dem der App und ist nur nach dem Anmelden da */
async function fbxSchluessel(){if(!Sec.teamRaw)return null;var hk=await crypto.subtle.importKey('raw',Sec.teamRaw,'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(0),info:TE.encode('breo-lokal-v1/'+meId())},hk,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function fbxDestroy(){if(window.FBX_EMBED)window.FBX_EMBED.key=null;if(FBX.host)FBX.host.remove();FBX.host=FBX.frame=null;FBX.user='';FBX.unread=0;FBX.dunkel=null}
function fbxStart(){
  if(!Auth.unlocked||!Auth.user)return;var lang=(typeof uiLang==='function'&&uiLang())||'de';
  if(FBX.host&&FBX.user===meId()&&FBX.lang===lang)return;
  fbxDestroy();var cf=fbxConf()||{};
  window.FBX_EMBED={lang:lang,db:meId(),key:fbxSchluessel().catch(function(e){console.warn('Briefanger',e);return null}),name:fbxName(),server:fbxServer(),join:cf.join||'',admin:isAdmin()?(cf.admin||''):'',team:fbxTeam(),
    hidden:function(){return !fbxVisible()},
    theme:fbxThema,guide:{text:uiWort('Anleitung Messenger'),open:function(){fbxDocDialog()}},
    /* 2.35: mehrere Geräte einer Person */
    geraet:fbxGeraetName(),get geraete(){return fbxGeraete()},get meine(){var r=Store.cases.get('fbxk_'+meId());return r&&!r.deleted&&r.card||null},
    onGeraet:function(g){try{fbxGeraetSpeichern(g)}catch(e){console.warn('Briefanger',e)}},geraetWeg:function(d){try{fbxGeraetWeg(d)}catch(e){console.warn('Briefanger',e)}},
    beweis:fbxBeweis,pruefen:fbxPruefen,passwort:fbxPasswort,abgleichen:fbxAbgleich,abgeglichen:fbxAbgeglichen,
    onCard:function(c,alt){try{fbxSaveCard(c,alt)}catch(e){}},
    onJoin:function(j){if(!isAdmin())return;var st=settings();st.fbx=Object.assign({},st.fbx||{},{join:j,am:Date.now()});saveSettings(st)},
    onUnread:function(n){if(FBX.unread!==n){FBX.unread=n;try{fbxBadge()}catch(e){}}},
    onNotify:function(t,x){if(!fbxVisible())toast(t+': '+x)},
    saveFile:function(f){return saveFile(f.name||'Datei',f,f.type||'application/octet-stream')}};
  var h=document.createElement('div');h.id='fbxHost';h.style.cssText='position:fixed;z-index:30;visibility:hidden;pointer-events:none;left:0;top:0;width:0;height:0';
  var f=document.createElement('iframe');f.title='Briefanger';f.setAttribute('allow','camera; microphone; clipboard-write; fullscreen');
  f.style.cssText='border:0;width:100%;height:100%;display:block';f.srcdoc=FBX_HTML;h.appendChild(f);document.body.appendChild(h);
  FBX.host=h;FBX.frame=f;FBX.user=meId();FBX.lang=lang;FBX.sig=JSON.stringify(window.FBX_EMBED.team);FBX.sigG=JSON.stringify(fbxGeraete());fbxFarbe();fbxPlace()}
/* Neue Karten aus dem Abgleich an den Messenger geben */
function fbxTick(){if(!Auth.unlocked){if(BEW.key)BEW={uid:'',salt:'',key:null};if(FBX.host)fbxDestroy();return}
  if(!FBX.host||FBX.user!==meId()){fbxStart();return}
  var cf=fbxConf()||{},E=window.FBX_EMBED,lang=(typeof uiLang==='function'&&uiLang())||'de';
  if(E&&((!E.join&&cf.join)||(!E.server&&fbxServer())||FBX.lang!==lang)){fbxDestroy();fbxStart();return}
  if(E){var sv=fbxServer(),neu=(cf.join&&E.join!==cf.join)||(sv&&E.server!==sv);if(cf.join)E.join=cf.join;if(sv)E.server=sv;var nm=fbxName();if(nm&&E.name!==nm){E.name=nm;neu=true}E.admin=isAdmin()?(cf.admin||''):'';if(neu)try{FBX.frame.contentWindow.funkboxServer()}catch(e){}}
  var gl=fbxGeraete(),gs=JSON.stringify(gl);if(gs!==FBX.sigG){try{if(FBX.frame.contentWindow.funkboxGeraete){FBX.sigG=gs;FBX.frame.contentWindow.funkboxGeraete(gl)}}catch(e){}}
  var t=fbxTeam(),sg=JSON.stringify(t);if(sg!==FBX.sig){FBX.sig=sg;try{FBX.frame.contentWindow.funkboxTeam(t)}catch(e){}}}
/* ===== 2.35: Briefanger auf allen Geräten einer Person =====
   Jedes Gerät einer Person legt einen Datensatz «fbxgeraet» ab (Name, Postfach, ob es dazukommen möchte). So wissen die eigenen Geräte voneinander.
   Datensätze kann im Team jede Person schreiben. Darum trägt der Wunsch einen Nachweis, der aus dem Passwort der Person entsteht:
   Nur ein Gerät, auf dem dieses Passwort eingegeben wurde, kann ihn erzeugen oder prüfen. Die Chats selber gehen nie durch den Abgleich. */
/* So heisst dieses Gerät für die eigenen anderen Geräte: der Name aus «Abgleich & Geräte» oder die Art */
function fbxGeraetName(){var n=lsGet('servicemappe.devName');if(n)return n;var a=navigator.userAgent||'',i=/iPhone/.test(a),p=/iPad/.test(a)||(/Macintosh/.test(a)&&navigator.maxTouchPoints>1),d=/Android/.test(a);
  return uiWort(i||(d&&/Mobile/.test(a))?'Handy':p||d?'Tablet':'Computer')+' ('+(i?'iPhone':p?'iPad':d?'Android':/Windows/.test(a)?'Windows':/Mac/.test(a)?'Mac':'Linux')+')'}
function fbxGeraete(){var m=meId();return recs('fbxgeraet').filter(function(r){return r.uid===m&&r.st!=='weg'&&r.g&&r.g.dev}).map(function(r){return r.g})}
function fbxGeraetSpeichern(g){if(!g||!g.dev||!Auth.user)return;var id='fbxg_'+meId()+'_'+g.dev,r=Store.cases.get(id);if(r&&!r.deleted&&r.st!=='weg'&&JSON.stringify(r.g)===JSON.stringify(g))return;
  if(!r||r.deleted){var now=Date.now();r={id:id,kind:'fbxgeraet',createdAt:now,updatedAt:now,dataChangedAt:now,createdBy:Auth.user.id,createdByName:Auth.user.name};Store.cases.set(id,r)}
  r.uid=meId();r.g=g;r.st='da';r.deleted=false;touch(r,{now:true})}
function fbxGeraetWeg(d){var r=Store.cases.get('fbxg_'+meId()+'_'+d);if(!r||r.deleted||r.st==='weg')return;r.st='weg';r.g={dev:d};touch(r,{now:true})}
/* Der Nachweis: ein Schlüssel aus dem Passwort. Er entsteht im Hintergrund nach dem Anmelden mit Passwort und bleibt nur im Arbeitsspeicher, bis die App sperrt.
   Auf dem Gerät liegt er nie: Dort könnte ihn eine andere Person aus dem Team lesen. Nach Fingerabdruck oder PIN fragt Briefanger darum beim Verbinden nach dem Passwort */
var BEW={uid:'',salt:'',key:null};
async function bewLaden(){if(!BEW.key||BEW.uid!==meId())return null;var u=await DB.get('meta','user:'+BEW.uid);return u&&u.salt===BEW.salt?BEW.key:null}   /* neues Passwort: gilt nicht mehr */
async function bewSetzen(pw){var id=meId(),u=await DB.get('meta','user:'+id),a2=await DB.get('meta','auth2');if(!u||!u.salt||!pw)return false;
  try{await Sec.unwrap(await Sec.kek(pw,u.salt,u.iter),u.wrap)}catch(e){return false}   /* Lehrlinge entsperrt auch der Admin mit seinem Passwort: Das zählt hier nicht */
  var b=await Sec.bits(pw,TE.encode('servicemappe-briefanger/'+((a2&&a2.team)||'')+'/'+id),KDF_ITER2),k=await crypto.subtle.importKey('raw',b,{name:'HMAC',hash:'SHA-256'},false,['sign']);if(!Auth.unlocked||meId()!==id)return false;
  BEW={uid:id,salt:u.salt,key:k};return true}
async function fbxBeweis(t){var k=await bewLaden();return k?hexVon(await crypto.subtle.sign('HMAC',k,TE.encode(t))):''}
async function fbxPruefen(t,mac){var k=await bewLaden();if(!k)return null;var h=hexVon(await crypto.subtle.sign('HMAC',k,TE.encode(t))),x=0;if(!mac||mac.length!==h.length)return false;for(var i=0;i<h.length;i++)x|=h.charCodeAt(i)^mac.charCodeAt(i);return x===0}
function hexVon(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('')}
/* Passwort bestätigen: true, wenn es stimmt; false, wenn abgebrochen */
function fbxPasswort(){return new Promise(function(fertig){var zu=false,uhr=null,ende=function(w){if(zu)return;zu=true;clearInterval(uhr);closeDialog();setTimeout(fbxPlace,0);fertig(w)};
  openDialog('<h2>Dein Passwort</h2><p>Damit ist klar, dass beide Geräte dir gehören.</p><form id="bewF">'+pwField('bewPw','Passwort','current-password')+'<p class="err" id="bewErr" role="alert"></p>'+
    '<div class="foot"><button type="button" class="btn" id="bewNein">Abbrechen</button><button type="submit" class="btn primary" id="bewOk">Weiter</button></div></form>',{center:true});
  var p=$('#bewPw'),f=$('#bewF');if(p)p.focus();$('#bewNein').addEventListener('click',function(){ende(false)});uhr=setInterval(function(){if(!document.body.contains(f))ende(false)},300);
  f.addEventListener('submit',async function(ev){ev.preventDefault();var b=$('#bewOk'),er=$('#bewErr');if(!p.value||b.disabled)return;var nm=Auth.user&&Auth.user.name;if(Throttle.wait(nm)){er.textContent='Passwort falsch.';return}
    b.disabled=true;er.textContent='Wird geprüft …';var gut=false;try{gut=await bewSetzen(p.value)}catch(e){console.warn(e)}if(gut){Throttle.ok(nm);ende(true)}else{Throttle.fail(nm);er.textContent='Passwort falsch.';b.disabled=false;p.select()}})})}
/* Jetzt abgleichen, aber niemanden beim Schreiben stören */
async function fbxAbgleich(){var t0=Date.now();while(Auth.unlocked&&Date.now()-t0<120000){if(!SRV.busy&&srvRuhig()){try{return await srvAbgleich(true)}catch(e){return null}}await new Promise(function(r){setTimeout(r,1000)})}return null}
/* Neues Gerät: Zuerst einmal abgleichen, damit klar ist, ob es schon andere eigene Geräte gibt */
async function fbxAbgeglichen(){if(!srvBereit()||!srvConf().auto)return;var t0=Date.now(),an=false;while(Date.now()-t0<25000&&Auth.unlocked){if(!SRV.busy){if(an||Date.now()-(SRV.letzt||0)<120000)break;an=true;try{await srvAbgleich(true)}catch(e){}}else await new Promise(function(r){setTimeout(r,300)})}}
var openSessionV235=openSession;openSession=async function(raw,u,pw){var r=await openSessionV235.apply(this,arguments);
  if(pw)setTimeout(async function(){try{if(Auth.unlocked&&meId()===u.id&&!(await bewLaden()))await bewSetzen(pw)}catch(e){console.warn(e)}},5000);return r};
var savePwV235=savePw;savePw=async function(){var neu=($('#pwN1')||{}).value,r=await savePwV235.apply(this,arguments);try{if(neu&&Auth.unlocked&&!(await bewLaden()))await bewSetzen(neu)}catch(e){console.warn(e)}return r};
function fbxBadge(){try{var b=document.querySelectorAll('[data-act="nav"][data-t="msg"],[data-act="nav"][data-t="mehr"],[data-act="tab"][data-t="mehr"]');b.forEach(function(x){var i=x.querySelector('i.fbxnb');if(!FBX.unread){if(i)i.remove();return}if(!i){i=document.createElement('i');i.className='nb fbxnb';x.appendChild(i)}i.textContent=FBX.unread})}catch(e){}}
var renderV215=render;render=function(){var r=renderV215.apply(this,arguments);try{if(Auth.unlocked&&!FBX.host)fbxStart();fbxFarbe();fbxPlace();fbxBadge()}catch(e){}return r};
var renderHomeBodyV215=renderHomeBody;renderHomeBody=function(){
  if(S.tab==='msg'){var el=$('#homeBody');if(!el)return;var pg=el.closest('.page');if(pg)pg.classList.add('wide');
    el.innerHTML=srvBereit()?'<div class="fbxslot" style="min-height:60vh"></div>':'<div class="card"><h2><span class="notr">Briefanger</span></h2><p class="hint">Der Messenger läuft über die sync.php des Abgleichs. Zuerst richtet der Admin den Abgleich über Server ein (Admin › Abgleich & Geräte).</p><div class="actions"><button type="button" class="btn" data-act="fbxdoc-dlg">'+I.pdf+'Anleitung Messenger</button></div></div>';
    setTimeout(fbxPlace,0);return}
  return renderHomeBodyV215.apply(this,arguments)};
var mehrHTMLV215=mehrHTML;mehrHTML=function(){var h=mehrHTMLV215.apply(this,arguments);
  var row='<button class="mrow" data-act="nav" data-t="msg">'+I.msg+'<span><b class="notr">Briefanger</b><small>Sicher schreiben im Team und mit Eingeladenen</small></span>'+nbHTML(FBX.unread?{n:FBX.unread,red:false}:null)+I.chevR+'</button>';
  return h.replace('<div class="mlist">','<div class="mlist">'+row)};
var navBadgesV215=navBadges;navBadges=function(){var o=navBadgesV215.apply(this,arguments);if(FBX.unread)o.msg={n:FBX.unread,red:false};return o};
window.addEventListener('resize',function(){fbxPlace()});
document.addEventListener('click',function(){setTimeout(fbxPlace,0)},true);
setInterval(function(){try{fbxTick();fbxFarbe();fbxPlace()}catch(e){}},4000);
/* Zurück-Taste: zuerst im Messenger (offenes Fenster, offener Chat) */
var zrSchrittV215=zrSchritt;zrSchritt=function(){if(fbxVisible()){try{if(FBX.frame.contentWindow.funkboxBack())return true}catch(e){}}return zrSchrittV215.apply(this,arguments)};
/* Admin › Abgleich & Geräte: Messenger einschalten */
var srvKarteHTMLV215=srvKarteHTML;srvKarteHTML=function(){var h=srvKarteHTMLV215.apply(this,arguments);if(!isAdmin())return h;var cf=fbxConf();
  return h+'<div class="card" id="fbxCard"><h2><span class="notr">Briefanger</span> <small class="fbxh2">Messenger</small></h2><p class="hint" style="margin:0 0 8px">'+(cf?'Eingeschaltet. Alle im Team sehen sich im Messenger automatisch. Weitere Personen (z. B. mit iPhone) lädt man im Messenger per QR-Code ein; sie öffnen dann die Adresse der sync.php.':'Noch nicht eingeschaltet.')+
    qh('Der Messenger braucht die neue sync.php (Version 3): oben «sync.php» herunterladen und auf dem Webspace die alte ersetzen. Nachrichten, Fotos und Sprachnotizen sind Ende-zu-Ende-verschlüsselt; der Server sieht nur Datensalat und löscht ihn spätestens nach 140 Tagen.')+'</p>'+
    '<div class="actions"><button type="button" class="btn'+(cf?'':' primary')+'" data-act="fbx-setup"'+(srvBereit()?'':' disabled')+'>'+I.msg+'<span>'+(cf?'Neu einrichten':'Messenger einschalten')+'</span></button><button type="button" class="btn" data-act="fbxdoc-dlg">'+I.pdf+'Anleitung Messenger</button></div></div>'};
async function fbxSetup(){
  var c=srvConf(),url=fbxServer();if(!c.url||!c.token){toast('Zuerst den Abgleich über Server einrichten.');return}
  var adm=fbxCode(),join=fbxCode();
  try{
    var p=await fetch(url+'&a=ping',{cache:'no-store'}),pj=null;try{pj=await p.json()}catch(e){}
    if(!pj||!pj.app)throw new Error('alt');
    var r=await fetch(url+'&a=setup',{method:'POST',cache:'no-store',headers:{'X-Token':c.token,'X-Admin':adm}});if(!r.ok){var j=null;try{j=await r.json()}catch(e){}throw new Error(j&&j.code==='app'?'zugang':'http '+r.status)}
    r=await fetch(url+'&a=join',{method:'POST',cache:'no-store',headers:{'X-Admin':adm},body:join});if(!r.ok)throw new Error('http '+r.status);
    var st=settings();st.fbx={admin:adm,join:join,am:Date.now()};if(pj.einl)st.fbx.e2=1;saveSettings(st);audit('Briefanger eingeschaltet');
    toast('Messenger eingeschaltet. Die anderen Geräte sind nach dem nächsten Abgleich dabei.');fbxTick();render();
  }catch(e){var m=e&&e.message;console.warn('Messenger',e);toast(m==='alt'?'Auf dem Server läuft noch die alte sync.php. Bitte oben «sync.php» herunterladen und auf dem Webspace ersetzen.':m==='zugang'?'Der Server kennt diesen Zugangscode nicht. sync.php neu herunterladen und hochladen.':'Das hat nicht geklappt. Bitte die Verbindung zum Server prüfen.');render()}
}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="fbx-setup"]');if(!b||b.disabled||!Auth.unlocked||!isAdmin())return;
  if(fbxConf()){confirmDialog('Messenger neu einrichten?','Bestehende Chats bleiben. Neue Personen brauchen danach eine neue Einladung.','Neu einrichten',function(){fbxSetup()});return}
  b.disabled=true;fbxSetup()});

/* 2.15.1: Anleitung zum Messenger als PDF, nach Gerätesprache */
var FBXDOC_NAMES={de:'DE_Deutsch',en:'EN_English',fr:'FR_Francais',it:'IT_Italiano',es:'ES_Espanol',nl:'NL_Nederlands',fi:'FI_Suomi',hr:'HR_Hrvatski',tr:'TR_Turkce',ru:'RU_Russkij',ar:'AR_Arabiya',hi:'HI_Hindi',ha:'HA_Hausa',yo:'YO_Yoruba',ig:'IG_Igbo',th:'TH_Thai',ja:'JA_Nihongo',mk:'MK_Makedonski',sl:'SL_Slovenscina',sk:'SK_Slovencina',cs:'CS_Cestina',is:'IS_Islenska',nb:'NB_Norsk',sv:'SV_Svenska',fa:'FA_Farsi',zh:'ZH_Zhongwen',tl:'TL_Filipino',pl:'PL_Polski'};
function fbxDocLg(){var l=(typeof uiLang==='function'&&uiLang())||'de';return document.getElementById('fbxPdf_'+l)?l:(document.getElementById('fbxPdf_en')?'en':'de')}
function fbxDocB64(){var el=document.getElementById('fbxPdf_'+fbxDocLg());return el?String(el.textContent||'').replace(/\s+/g,''):''}
function fbxDocName(){return 'Briefanger-Anleitung_'+FBXDOC_NAMES[fbxDocLg()]+'.pdf'}
function fbxDocDialog(){var b=fbxDocB64();if(!b){toast('Die Anleitung ist in dieser Version nicht enthalten.');return}
  openDialog('<h2>Anleitung Messenger</h2><p class="hint">Einrichten, einladen, Fotos, Sprachnotizen und Sicherheit, mit Bildern. A4, 8 Seiten, '+(b.length*0.75/1048576).toFixed(1).replace('.',DZ())+' MB.</p>'+
    '<div class="menu"><button data-act="fbxdoc-open">'+I.eye+'<div>Anzeigen<span>Direkt in der App lesen, mit Suche</span></div></button><button data-act="fbxdoc-dl">'+I.pdf+'<div>Herunterladen (PDF)<span class="notr">'+esc(fbxDocName())+'</span></div></button></div>'+
    '<div class="foot"><button class="btn" data-act="dlg-close">Schliessen</button></div>',{center:true})}
document.addEventListener('click',async function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="fbxdoc-"]');if(!b||!Auth.unlocked)return;var a=b.dataset.act,d=fbxDocB64();
  if(a==='fbxdoc-dlg'){fbxDocDialog();return}
  if(!d){toast('Die Anleitung ist in dieser Version nicht enthalten.');return}
  if(a==='fbxdoc-open'){closeDialog();infoPdfView({name:'Anleitung Messenger',data:d,search:true});try{PV_NAME=fbxDocName()}catch(e){}return}
  if(a==='fbxdoc-dl'){try{if(await saveFile(fbxDocName(),b64d(d),'application/pdf'))toast('PDF geladen: '+fbxDocName())}catch(e){console.error(e);toast('Die Anleitung konnte nicht gespeichert werden.')}}
});
var mehrHTMLV2151=mehrHTML;mehrHTML=function(){var h=mehrHTMLV2151.apply(this,arguments);
  var row='<button class="mrow" data-act="fbxdoc-dlg">'+I.pdf+'<span><b>Anleitung Messenger</b><small>Kurz erklärt, mit Bildern (PDF)</small></span>'+I.chevR+'</button>';
  var k='data-act="anl-dlg"',i=h.indexOf(k);if(i<0)return h;var j=h.indexOf('</button>',i)+9;return h.slice(0,j)+row+h.slice(j)};

