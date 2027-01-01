/* ⟪Baustein uilayer⟫ */

/* ===== 2.5: Übersetzung der Oberfläche =====
   Jede Sprache hat ein eigenes Wörterbuch (Deutsch → Sprache). Was fehlt, erscheint auf Englisch, sonst Deutsch.
   Übersetzt werden Texte, Platzhalter, Titel und aria-label. Zahlen werden als # verglichen, Daten über Intl. */
/* 2.21.1: Die Wörterbücher der Oberfläche liegen gepackt in der App (deflate, Schlüssel nur einmal für alle Sprachen).
   Eine Sprache wird erst beim ersten Zugriff entpackt; danach ist UI_I18N[l] ein gewöhnliches Objekt wie bisher.
   uiInflate: schlichtes Entpacken von «raw deflate» (RFC 1951), synchron, ohne Bibliothek. */
function uiInflate(src){
  var out=new Uint8Array(src.length*6+1024),op=0,bp=0,bb=0,bc=0;
  function room(n){if(op+n>out.length){var o=new Uint8Array(Math.max(out.length*2,op+n+1024));o.set(out.subarray(0,op));out=o}}
  function bits(n){while(bc<n){bb|=(src[bp++]|0)<<bc;bc+=8}var v=bb&((1<<n)-1);bb>>>=n;bc-=n;return v}
  function table(len,n){var c=new Uint16Array(16),s=new Uint16Array(n),o=new Uint16Array(16),i;
    for(i=0;i<n;i++)c[len[i]]++;c[0]=0;
    for(i=1;i<15;i++)o[i+1]=o[i]+c[i];
    for(i=0;i<n;i++)if(len[i])s[o[len[i]]++]=i;
    return {c:c,s:s}}
  function sym(t){var code=0,first=0,idx=0,l,cnt;
    for(l=1;l<16;l++){code|=bits(1);cnt=t.c[l];if(code-cnt<first)return t.s[idx+(code-first)];idx+=cnt;first+=cnt;first<<=1;code<<=1}
    throw new Error('inflate')}
  var LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],
      LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],
      DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],
      DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],
      ORD=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],FL=null,FD=null;
  function fixed(){if(FL)return;var l=new Uint8Array(288),i;for(i=0;i<144;i++)l[i]=8;for(;i<256;i++)l[i]=9;for(;i<280;i++)l[i]=7;for(;i<288;i++)l[i]=8;
    FL=table(l,288);var d=new Uint8Array(30);for(i=0;i<30;i++)d[i]=5;FD=table(d,30)}
  function codes(lt,dt){for(;;){var s=sym(lt);
    if(s<256){room(1);out[op++]=s}
    else if(s===256)return;
    else{s-=257;if(s>=29)throw new Error('inflate');var n=LB[s]+bits(LE[s]),d=sym(dt);if(d>=30)throw new Error('inflate');d=DB[d]+bits(DE[d]);
      if(d>op)throw new Error('inflate');room(n);for(var k=0;k<n;k++){out[op]=out[op-d];op++}}}}
  var last;
  do{last=bits(1);var type=bits(2);
    if(type===0){bb=0;bc=0;var n=src[bp]|(src[bp+1]<<8);bp+=4;room(n);out.set(src.subarray(bp,bp+n),op);op+=n;bp+=n}
    else if(type===1){fixed();codes(FL,FD)}
    else if(type===2){var nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,cl=new Uint8Array(19),i;
      for(i=0;i<nc;i++)cl[ORD[i]]=bits(3);
      var ct=table(cl,19),ln=new Uint8Array(nl+nd);
      for(i=0;i<nl+nd;){var s=sym(ct),r,v=0;
        if(s<16){ln[i++]=s;continue}
        if(s===16){if(!i)throw new Error('inflate');v=ln[i-1];r=3+bits(2)}else if(s===17)r=3+bits(3);else r=11+bits(7);
        while(r--&&i<nl+nd)ln[i++]=v}
      codes(table(ln.subarray(0,nl),nl),table(ln.subarray(nl),nd))}
    else throw new Error('inflate');
  }while(!last);
  return out.subarray(0,op)}
function uiUnpack(b64){var s=atob(b64),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return JSON.parse(new TextDecoder().decode(uiInflate(u)))}
var UI_I18N={};
(function(Z){var K=null;
  function keys(){return K||(K=uiUnpack(Z.k))}
  Object.keys(Z.v).forEach(function(l){
    function put(v){Object.defineProperty(UI_I18N,l,{value:v,writable:true,configurable:true,enumerable:true})}
    Object.defineProperty(UI_I18N,l,{configurable:true,enumerable:true,
      get:function(){var o={};try{var k=keys(),a=uiUnpack(Z.v[l]);for(var i=0;i<k.length;i++)if(a[i]!=null)o[k[i]]=a[i]}catch(e){try{console.error('UI_I18N '+l,e)}catch(x){}}put(o);return o},
      set:function(v){put(v)}})})})( JSON.parse(LG('ui')));
var UI_UNSICHER={"en": [], "it": ["erlauben wir uns, Ihnen CHF", "im Geschäft ab oder wir übergeben", "in Rechnung zu stellen. Die Einzelheiten finden Sie auf der folgenden Seite", "offen. Wir bitten Sie, den Betrag bis spätestens", "und ab Fälligkeit einen Verzugszins von 5 % pro Jahr (Art. 104 OR). Dauert der Verzug länger als ein Jahr, verrechnen wir ab dann zusätzlich eine auftragsberücksichtigte Zusatzgebühr für den entstehenden Aufwand. Geht die Zahlung nicht bis zum", "zu überweisen.", "zu überweisen. Die Rechnung mit allen Positionen", "zu überweisen. Ist das nicht möglich, melden Sie sich bitte bei uns, damit wir gemeinsam eine Lösung finden.", "zu überweisen. Ist das nicht möglich, rufen Sie uns bitte an – gemeinsam finden wir eine Lösung.", "zu überweisen. Sollte sich Ihre Zahlung mit dieser E-Mail gekreuzt haben, betrachten Sie sie bitte als gegenstandslos.", "zukommen lassen. Haben Sie dazu Fragen, oder möchten Sie den Auftrag erteilen? Gerne beraten wir Sie persönlich. Rufen Sie uns an unter"], "fr": ["erlauben wir uns, Ihnen CHF", "im Geschäft ab oder wir übergeben", "in Rechnung zu stellen. Die Einzelheiten finden Sie auf der folgenden Seite", "offen. Wir bitten Sie, den Betrag bis spätestens", "und ab Fälligkeit einen Verzugszins von 5 % pro Jahr (Art. 104 OR). Dauert der Verzug länger als ein Jahr, verrechnen wir ab dann zusätzlich eine auftragsberücksichtigte Zusatzgebühr für den entstehenden Aufwand. Geht die Zahlung nicht bis zum", "zu überweisen.", "zu überweisen. Die Rechnung mit allen Positionen", "zu überweisen. Ist das nicht möglich, melden Sie sich bitte bei uns, damit wir gemeinsam eine Lösung finden.", "zu überweisen. Ist das nicht möglich, rufen Sie uns bitte an – gemeinsam finden wir eine Lösung.", "zu überweisen. Sollte sich Ihre Zahlung mit dieser E-Mail gekreuzt haben, betrachten Sie sie bitte als gegenstandslos.", "zukommen lassen. Haben Sie dazu Fragen, oder möchten Sie den Auftrag erteilen? Gerne beraten wir Sie persönlich. Rufen Sie uns an unter"], "ru": [], "fi": [], "hr": [], "tr": [], "es": [], "nl": [], "ha": [], "yo": [], "ig": [], "ar": [], "hi": [], "pl": [], "tl": [], "zh": [], "fa": [], "sv": [], "nb": [], "is": [], "cs": [], "sk": [], "sl": [], "mk": [], "ja": [], "th": [], "af": [], "zu": [], "st": [], "xh": [], "sw": []};
function uiL(){var l=uiLang();return l&&l!=='de'?l:null}
function uiDict(l){return UI_I18N[l]||null}
function uiLook(t,l){var h=Object.prototype.hasOwnProperty,D=UI_I18N[l],E=UI_I18N.en;
  if(D&&h.call(D,t))return D[t];if(l!=='en')try{var Y=typeof DOC_I18N!=='undefined'&&DOC_I18N[l];if(Y&&t.length>2&&h.call(Y,t)&&typeof Y[t]==='string')return Y[t]}catch(e){}   /* 2.30: eigene Sprache aus den Dokumenten vor Englisch */
  if(l!=='en'&&E&&h.call(E,t)&&!(D&&D.__voll))return E[t];
  try{var X=typeof DOC_I18N!=='undefined'&&DOC_I18N[l];if(X&&t.length>2&&h.call(X,t)&&typeof X[t]==='string')return X[t];if(l==='en'&&typeof EN_TXT!=='undefined'&&t.length>2&&h.call(EN_TXT,t))return EN_TXT[t]}catch(e){}return null}
var UITR={};function uiTrunc(t,l){var m=/^([\s\S]{15,}?)\s?…$/.exec(t);if(!m)return null;var p=m[1].replace(/\s+$/,'');
  var ks=UITR[l]||(UITR[l]=[].concat(Object.keys(UI_I18N[l]||{}),typeof DOC_I18N!=='undefined'&&DOC_I18N[l]?Object.keys(DOC_I18N[l]):[],l==='en'&&typeof EN_TXT!=='undefined'?Object.keys(EN_TXT):[]));
  for(var i=0;i<ks.length;i++){if(ks[i].length>p.length&&ks[i].indexOf(p)===0){var r=uiLook(ks[i],l);if(r){var n=Math.max(p.length,20);return (r.length>n+2?r.slice(0,n).replace(/\s+\S*$/,''):r)+(r.length>n+2?' …':'')}}}return null}
function uiPl(s,l){if(s.indexOf('{')<0)return s;var PR;try{PR=new Intl.PluralRules(l)}catch(e){PR=null}
  return s.replace(/\{([^{}]*\|[^{}]*)\}/g,function(m,g,off){var f=g.split('|'),pre=s.slice(0,off).match(/(\d+(?:[.,]\d+)?)\D*$/),n=pre?parseFloat(pre[1].replace(',','.')):5,c=PR?PR.select(n):'other';
    var nm=false;try{nm=PR&&PR.resolvedOptions().pluralCategories.indexOf('many')<0}catch(e){}
    if(c==='two')return f.length>4?f[4]:(l==='sl'?f[1]:f[f.length-1]);   /* 2.33: Zweizahl (sl, ar): eigene 5. Form, sonst die nächstliegende */
    return f[c==='one'?0:c==='few'?1:c==='many'?2:(f.length>3?3:(f.length===3&&nm?2:1))]||f[f.length-1]})}
var UI_DT={},UI_FEHLER=[];
/* 2.29.1: Monatsnamen allein («Januar» in einer Auswahl, «Nov» in einer Tabelle, «Dez 2026»). Nur in Auswahl, Tabelle und Grafik, denn Jan, Mai und August sind auch Vornamen */
var UI_MN=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],UI_MK=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
function uiMonat(t,l){var i=UI_MN.indexOf(t),kurz=i<0;if(kurz)i=UI_MK.indexOf(t);if(i<0)return null;
  if(/^(hi|ar|ha|yo|ig|is|mk|af|zu|st|xh)$/.test(l)){var v=uiDate(UI_MN[i]+' 2026',l);return v?v.replace(/\s*2026$/,''):null}
  try{return new Intl.DateTimeFormat(l==='en'?'en-GB':l,{month:kurz?'short':'long'}).format(new Date(2026,i,15))}catch(e){return null}}
function uiDate(t,l){var mk=/^(\S{3}) (\d{4})$/.exec(t);if(mk&&mk[1]!=='Mai'&&UI_MK.indexOf(mk[1])>=0){var mz=uiMonat(mk[1],l);if(mz)return mz+' '+mk[2]}
  var WD=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'],MN=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  var m=/^(?:(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag), )?(\d{1,2})\. (Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) (\d{4})(.*)$/.exec(t);
  var loc=l==='en'?'en-GB':l;
  var CD={hi:[['रविवार','सोमवार','मंगलवार','बुधवार','गुरुवार','शुक्रवार','शनिवार'],['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर']],ar:[['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']],ha:[['Lahadi','Litinin','Talata','Laraba','Alhamis',"Juma'a",'Asabar'],['Janairu','Faburairu','Maris','Afirilu','Mayu','Yuni','Yuli','Agusta','Satumba','Oktoba','Nuwamba','Disamba']],yo:[['Ọjọ Aiku','Ọjọ Aje','Ọjọ Iṣẹgun','Ọjọru','Ọjọbọ','Ọjọ Ẹti','Ọjọ Abamẹta'],['Oṣu Kinni','Oṣu Keji','Oṣu Kẹta','Oṣu Kẹrin','Oṣu Karun','Oṣu Kẹfa','Oṣu Keje','Oṣu Kẹjọ','Oṣu Kẹsan','Oṣu Kẹwa','Oṣu Kọkanla','Oṣu Kejila']],ig:[['Sọndee','Mọnde','Tiuzdee','Wenezdee','Tọọzdee','Fraịdee','Satọdee'],['Jenụwarị','Febụwarị','Maachị','Eprel','Mee','Jun','Julaị','Ọgọọst','Septemba','Ọktoba','Novemba','Disemba']],is:[['sunnudagur','mánudagur','þriðjudagur','miðvikudagur','fimmtudagur','föstudagur','laugardagur'],['janúar','febrúar','mars','apríl','maí','júní','júlí','ágúst','september','október','nóvember','desember'],'.',', '],mk:[['недела','понеделник','вторник','среда','четврток','петок','сабота'],['јануари','февруари','март','април','мај','јуни','јули','август','септември','октомври','ноември','декември']],af:[['Sondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrydag', 'Saterdag'],['Januarie', 'Februarie', 'Maart', 'April', 'Mei', 'Junie', 'Julie', 'Augustus', 'September', 'Oktober', 'November', 'Desember']],zu:[['iSonto', 'uMsombuluko', 'uLwesibili', 'uLwesithathu', 'uLwesine', 'uLwesihlanu', 'uMgqibelo'],['Januwari', 'Februwari', 'Mashi', 'Ephreli', 'Meyi', 'Juni', 'Julayi', 'Agasti', 'Septhemba', 'Okthoba', 'Novemba', 'Disemba']],st:[['Sontaha', 'Mantaha', 'Labobedi', 'Laboraro', 'Labone', 'Labohlano', 'Moqebelo'],['Pherekgong', 'Hlakola', 'Hlakubele', 'Mmesa', 'Motsheanong', 'Phupjane', 'Phupu', 'Phato', 'Lwetse', 'Mphalane', 'Pudungwana', 'Tshitwe']],sw:[['Jumapili', 'Jumatatu', 'Jumanne', 'Jumatano', 'Alhamisi', 'Ijumaa', 'Jumamosi'],['Januari', 'Februari', 'Machi', 'Aprili', 'Mei', 'Juni', 'Julai', 'Agosti', 'Septemba', 'Oktoba', 'Novemba', 'Desemba']],xh:[['iCawe', 'uMvulo', 'uLwesibini', 'uLwesithathu', 'uLwesine', 'uLwesihlanu', 'uMgqibelo'],['Janyuwari', 'Februwari', 'Matshi', 'Epreli', 'Meyi', 'Juni', 'Julayi', 'Agasti', 'Septemba', 'Okthobha', 'Novemba', 'Disemba']]}[l];
  if(CD){if(m){var dc=new Date(+m[4],MN.indexOf(m[3]),+m[2]),rc=m[5]||'';if(rc){var rq=uiText0(rc.replace(/^,\s*/,''),l);rc=/^,\s*/.test(rc)?', '+(rq==null?rc.replace(/^,\s*/,''):rq):rc}
      return (m[1]?CD[0][dc.getDay()]+(CD[3]||', '):'')+(+m[2])+(CD[2]||'')+' '+CD[1][MN.indexOf(m[3])]+' '+m[4]+rc}
    var mc=/^(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) (\d{4})$/.exec(t);return mc?CD[1][MN.indexOf(mc[1])]+' '+mc[2]:null}
  try{if(m){var d=new Date(+m[4],MN.indexOf(m[3]),+m[2]);var o={day:'numeric',month:'long',year:'numeric'};if(m[1])o.weekday='long';var rest=m[5]||'';
      if(rest){var r2=uiText0(rest.replace(/^,\s*/,''),l);rest=rest.match(/^,\s*/)?', '+(r2==null?rest.replace(/^,\s*/,''):r2):rest}
      var fd=new Intl.DateTimeFormat(loc,o).format(d);if(/\.$/.test(fd)&&/^\./.test(rest))rest=rest.slice(1);return fd+rest}
    m=/^(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) (\d{4})$/.exec(t);
    if(m)return new Intl.DateTimeFormat(loc,{month:'long',year:'numeric'}).format(new Date(+m[2],MN.indexOf(m[1]),1))}catch(e){}
  return null}
function uiText(t,l){if(!t)return null;var c=CUR();if(c!=='CHF'&&t.indexOf(c)>=0){var t0=t.replace(new RegExp('\\b'+c+'\\b','g'),'CHF'),r0=uiText0(t0,l);if(r0!=null)return r0.replace(/\bCHF\b/g,c)}return uiText0(t,l)}
/* 2.25.1: «Frau Beispiel», «Herr Anna Muster, Firma AG»: nur ein Text aus Anrede und Name bekommt die Anrede der Oberflächensprache.
   Der Name bleibt, wie er ist; Japanisch und Chinesisch setzen die Anrede hinter den Namen. Notizen wie «Frau X ruft an: …» bleiben unberührt. */
var UI_ANR_RX=null;
function uiAnrede(t,l){if(!/^(Frau|Herr|Familie) /.test(t))return null;
  if(UI_ANR_RX===null){try{UI_ANR_RX=new RegExp("^(Frau|Herr|Familie) ((?:\\p{Lu}[\\p{L}\\p{M}'’.-]*)(?: (?:\\p{Lu}[\\p{L}\\p{M}'’.-]*|von|van|der|den|de|di|da|du|del|la|le|zu|ten|ter)){0,3})(, [^:;!?·]{1,80})?$",'u')}catch(e){UI_ANR_RX=false}}
  if(!UI_ANR_RX)return null;var m=UI_ANR_RX.exec(t);if(!m)return null;
  var M=null;try{M=l==='en'?ANREDE_EN:ANREDE_L[l]}catch(e){}if(!M||!M[m[1]])return null;
  var a=M[m[1]],nm=m[2],rest=m[3]||'';
  return (l==='ja'||l==='zh')?nm+' '+a+rest:a+' '+nm+rest}
/* Satzzeichen, wie sie in der Sprache üblich sind */
function uiZeichen(z,l){if(l==='ja'||l==='zh')return {'.':'。',':':'：','!':'！'}[z];if(l==='hi'&&z==='.')return '।';if(l==='th'&&z==='.')return '';return l==='fr'&&z!=='.'?' '+z:z}
/* 2.33: Nachschlagen mit Zahlen («#» im Wörterbuch) und derselbe Text mit oder ohne Satzzeichen am Schluss */
function uiLookN(t,l){var r=uiLook(t,l);if(r!=null||!/\d/.test(t))return r;var n=[],k=t.replace(/\d+(?:[.,:'’\u00a0]\d+)*/g,function(z){n.push(z);return '#'});r=uiLook(k,l);
  if(r==null||(r.match(/#/g)||[]).length!==n.length)return null;var i=0;return uiPl(r.replace(/#/g,function(){return n[i++]}),l)}
function uiZP(t,l){var r,m=/^([\s\S]{3,}[^\s.…:;,!?])([.:!])$/.exec(t);if(m){r=uiLookN(m[1],l);return r==null?null:/[.…:!?。！？।：]$/.test(r)?r:r+uiZeichen(m[2],l)}
  if(/[A-Za-zäöüß\d»“)]$/.test(t)&&/\s/.test(t)){r=uiLookN(t+'.',l);if(r!=null)return r.replace(/\s*[.。।]$/,'')}return null}
function uiText0(t,l){var r=uiLook(t,l);if(r!=null)return r;
  var an=uiAnrede(t,l);if(an!=null)return an;
  if(/^· ./.test(t)){var b=uiText0(t.slice(2),l);if(b!=null)return '· '+b}
  if(/. ·$/.test(t)){var be=uiText0(t.slice(0,-2),l);if(be!=null)return be+' ·'}
  /* 2.27: «Servicegang 2: Zeiterfassung läuft noch.»: Ist der Teil nach dem Doppelpunkt als Ganzes bekannt, gilt er vor allen Teilersetzungen */
  var md=/^([^:]{2,40}): (.+)$/.exec(t);if(md){var db2=uiLook(md[2],l);if(db2!=null){var da2=uiLook(md[1]+':',l)||uiLook(md[1],l);if(da2==null&&/\d/.test(md[1]))da2=uiText0(md[1],l);
    if(da2!=null){var fd2=/\uff1a$/.test(da2);return da2.replace(/[:\uff1a]$/,'').replace(/\s+$/,'')+(fd2?'\uff1a':l==='fr'?' : ':': ')+db2}}}
  if(/\d/.test(t)){var nums=t.match(/\d+(?:[.,:'’\u00a0]\d+)*/g),k=t.replace(/\d+(?:[.,:'’\u00a0]\d+)*/g,'#');r=uiLook(k,l);
    if(r!=null){var i=0;return uiPl(r.replace(/#/g,function(){return nums[i++]||''}),l)}
    var zn=uiZP(t,l);if(zn!=null)return zn;
    var ko=/^(\d{4}) (\D.{3,})$/.exec(t);if(ko){var kn=uiLook(ko[2],l);if(kn!=null)return ko[1]+' '+kn}   /* 2.28: Konto mit Nummer */
    var dd=uiDate(t,l);if(dd)return dd;
    var pq=/^(.+?) (\([\d.,:\s–-]+\))$/.exec(t);if(pq){var hq=uiText0(pq[1],l);if(hq!=null)return hq+' '+pq[2]}
    var pd=/^(\S+(?: \S+)?) (\d{1,2}\.\s?\S+ \d{4}.*)$/.exec(t);if(pd){var pa=uiLook(pd[1],l),pb=uiDate(pd[2],l);if(pa!=null&&pb)return pa+' '+pb}
    /* 2.25: «Rechnung R-BSP-1», «Auftrag BSP-2»: das Wort übersetzen, die Nummer stehen lassen */
    var pc=/^(\S+(?: \S+)?) ([A-Za-z]{1,8}\d{0,4}(?:-[A-Za-z0-9]+)+)$/.exec(t);if(pc&&/\d/.test(pc[2])){var hd=uiLook(pc[1]+' @',l);if(hd!=null&&hd.split('@').length===2)return hd.replace('@',function(){return pc[2]});   /* 2.28: «Beleg zu B26-0001», auch wenn die Nummer vorne steht */
      var hc=uiLook(pc[1],l);if(hc!=null)return hc+' '+pc[2]}}
  /* 2.33: «… eingeschaltet», «Gerät ab3x», «1. Halbjahr 2026» */
  if(!/\d/.test(t)){var zp=uiZP(t,l);if(zp!=null)return zp}
  var ea=/^(.{3,60}) (eingeschaltet|ausgeschaltet)$/.exec(t);if(ea){var e1=uiLook(ea[1],l),e2=uiLook(ea[2],l);if(e2!=null&&(e1!=null||/^(Briefanger|Breo|Funkbox)$/.test(ea[1])))return (e1==null?ea[1]:e1)+uiZeichen(':',l)+(/^(ja|zh)$/.test(l)?'':' ')+e2}
  var gk=/^([„“«]?)Gerät ([A-Za-z0-9]{4})([“”»]?)$/.exec(t);if(gk){r=uiLook('Gerät',l);if(r!=null)return gk[1]+r+' '+gk[2]+gk[3]}
  var hj=/^([12]\. Halbjahr) (\d{4})$/.exec(t);if(hj){r=uiLook(hj[1],l);if(r!=null)return r+' '+hj[2]}
  var sg=uiSent(t,l,0,1);if(sg!=null)return sg;   /* 2.33: genau der vordere oder hintere Teil eines bekannten Hinweises */
  if(t.indexOf(' · ')<0){var sz=uiSatz2(t,l);if(sz!=null)return sz}   /* 2.27: Sätze mit Werten mittendrin (satz227.js) */
  var sp=uiSent(t,l);if(sp!=null)return sp;   /* ein Teil eines bekannten Hinweises: genau, darum vor den Ersetzungen */
  /* 2.17: Namen in Anführungszeichen („Server“, «Datei.csv») bleiben stehen, übersetzt wird der Rest (Schlüssel mit @) */
  if(t.indexOf('@')<0&&/„[^“„]{1,80}“|«[^»«]{1,80}»/.test(t)){var nmq=[],kq=t.replace(/„([^“„]{1,80})“|«([^»«]{1,80})»/g,function(m0,qa,qb){nmq.push(qa!=null?qa:qb);return m0.charAt(0)==='„'?'„@“':'«@»'});
    var rq=uiText0(kq,l);if(rq!=null&&(rq.match(/@/g)||[]).length===nmq.length){var jq=0;return rq.replace(/@/g,function(){return nmq[jq++]})}}
  /* 2.33: «Ein ganzer Satz. Stufen: bis 2 kg · bis 10 kg»: zuerst den Satz abtrennen, dann die Aufzählung */
  if(t.indexOf(' · ')>0){var sb=/^([\s\S]{12,}?[a-zäöüß»“)][.!?]) ([^.!?]+? · [\s\S]+)$/.exec(t);if(sb){var sb1=uiText(sb[1],l),sb2=sb1==null?null:uiText(sb[2],l);if(sb2!=null)return sb1+' '+sb2}
    var ps=t.split(' · '),ch=false,offen=false;ps=ps.map(function(p){var x=uiText(p,l);if(x!=null){ch=true;return x}if(/[a-zäöüß]{3}/.test(p))offen=true;return p});if(ch&&!(offen&&UI_STRENG))return ps.join(' · ')}
  var mm=/^([^:]{2,40}): (.+)$/.exec(t);if(mm){var a=uiLook(mm[1]+':',l)||uiLook(mm[1],l);if(a==null&&/\d/.test(mm[1]))a=uiText0(mm[1],l);if(a!=null){var fw=/\uff1a$/.test(a);a=a.replace(fw?/\uff1a$/:/:$/,'');var b=uiText(mm[2],l);if(b==null&&UI_STRENG&&/[a-zäöüß]{3}/.test(mm[2]))return null;return a+(fw?'\uff1a':': ')+(b!=null?b:mm[2])}}
  var tr=uiTrunc(t,l);if(tr!=null)return tr;
    /* sonst Satz für Satz, wenn jeder Satz bekannt ist */
  if(t.length>=20&&/[.!?]$/.test(t)){var ts=uiSentSplit(t);if(ts.length>1){var pa=[];for(var q=0;q<ts.length;q++){var xq=uiLook(ts[q].trim(),l);if(xq==null){pa=null;break}pa.push(xq)}if(pa)return pa.join(' ')}}
  var fr=uiFrag(t,l);if(fr!=null)return fr;
  return null}
/* Ein Hinweis wird oft geteilt: der erste Satz sichtbar, der Rest in der Hilfeblase. Dann den ganzen Text suchen und
   gleich viele Sätze der Übersetzung nehmen (vorne bzw. hinten). */
var UISX={},UISTX={};
function uiSentSplit(s){return s.match(/[^.!?\u0964\u3002\uff01\uff1f]+[.!?\u0964\u3002\uff01\uff1f]+(?:["»“”)」』]*)\s*|[^.!?\u0964\u3002\uff01\uff1f]+$/g)||[s]}
function uiSentBau(M,l,h,von,bis){var c=l+(h?'#':'');if(M[c])return M[c];var m={};[UI_I18N[l],l!=='en'?UI_I18N.en:null].forEach(function(D){if(!D)return;Object.keys(D).forEach(function(k){if(k.length<25||(k.indexOf('#')>=0)!==!!h)return;
    var a=uiSentSplit(k);if(a.length<2)return;for(var i=von;i<Math.min(bis,a.length);i++){var x=a[i].trim().slice(0,30);if(x)(m[x]=m[x]||[]).push(k)}})});return M[c]=m}
function uiSentIdx(l,h){return uiSentBau(UISX,l,h,0,1)}
function uiSentTail(l,h){return uiSentBau(UISTX,l,h,1,1e9)}
/* 2.33: Hat die Übersetzung nicht gleich viele Sätze (oder zählt eine Abkürzung wie «incl.» als Satzende), wird an der Satzgrenze geteilt,
   die im Verhältnis am nächsten liegt. Vorderer und hinterer Teil nehmen dieselbe Grenze: nichts fehlt, nichts steht doppelt. */
var UI_ABK=/(?:^|[\s(„«"'’])(?:inkl|incl|exkl|excl|env|ca|cca|nr|no|br|št|č|art|bzw|resp|max|min|maks|ex|ej|es|ad|esim|bijv|bv|np|tzn|itp|itd|tj|napr|např|npr|напр|см|стр|ср|ул|гл|п|г|т|д|е|р|zob|ok|ul|godz|szt|tzv|hod|ks|bkz|sf|str|sk|sn|st|fr|hr|dr|std|tel|ggf|evtl|vgl|usw|etc|kr|kl|m|p|t|e|g|i|z|b|ff|ss|sv|bl|f|eks|vs|abs|örn|yakl|dak|mm|uu|dvs)\.$/i;
function uiSentGrenze(rs,i){var a=rs[i].replace(/\s+$/,''),n=(rs[i+1]||'').replace(/^[\s«„“”"'’(\[¡¿\-–]+/,'');if(!n||/^\s*[»”)\]」』]/.test(rs[i+1]))return false;if(/[。।！？!?]["»“”)」』]*$/.test(a))return true;if(!/\s$/.test(rs[i]))return false;
  if(/^[a-zäöüßàâçéèêëîïôûùœæáíóúñìòãõåøčćđšžřěýůťďňľĺŕłąęśźżńğışəа-яёѓѕјљњќџ]/.test(n))return false;
  if(/^\d/.test(n)&&(/\d\.$/.test(a)||UI_ABK.test(a)))return false;if(!UI_ABK.test(a))return true;
  return /(?:incl|excl|inkl|exkl|etc|usw|itd|itp|osv|fl|mm|ss|ff)\.$/i.test(a)&&!/^(?:TVA|IVA|VAT|BTW|MWST|MwSt|MVA|KDV|DPH|PDV|DDV|ALV|НДС|ДДВ|moms|VSK)/.test(n)}
function uiSentTeil(k,r,pos,vorne){var rs=uiSentSplit(r),b=0,bd=9,sum=0,an=pos/k.length;
  for(var i=0;i<rs.length-1;i++){sum+=rs[i].length;if(!uiSentGrenze(rs,i))continue;var d=Math.abs(sum/r.length-an);if(d<bd){bd=d;b=i+1}}
  return b&&bd<0.3?(vorne?rs.slice(0,b):rs.slice(b)).join('').trim():null}
function uiSent(t,l,h,genau){if(t.length<20||!/[.!?]["»“”)]*$/.test(t))return null;var ts=uiSentSplit(t),n=ts.length,idx=uiSentIdx(l,h);
  var ganz=null,teil=null;/* 2.27: Lässt sich die Übersetzung gar nicht in Sätze teilen (Thai kennt keinen Satzpunkt), erscheint sie ganz statt gar nicht */
  var c=idx[ts[0].trim().slice(0,30)]||[];for(var i=0;i<c.length;i++){var k=c[i];if(k.indexOf(t)!==0)continue;var r=uiLook(k,l);if(r==null)continue;
    var ks=uiSentSplit(k),rs=uiSentSplit(r);if(ks.length!==rs.length){teil=teil||uiSentTeil(k,r,t.length,true);if(/[.!?。।！？…)»“”"]\s*$/.test(k))ganz=ganz||r;continue}return rs.slice(0,n).join('').trim()}
  if(teil)return teil;if(ganz)return genau?null:ganz;
  /* hinten: der Rest eines geteilten Hinweises (Hilfeblase «?») */
  var tx=uiSentTail(l,h)[ts[0].trim().slice(0,30)]||[],tt=t.trim();
  for(var j=0;j<tx.length;j++){var k2=tx[j],k2t=k2.replace(/\s+$/,'');if(k2t.length<=tt.length||k2t.slice(-tt.length)!==tt)continue;var r2=uiLook(k2,l);if(r2==null)continue;
    var ks2=uiSentSplit(k2),rs2=uiSentSplit(r2);if(ks2.length!==rs2.length){teil=teil||uiSentTeil(k2,r2,k2t.length-tt.length-1,false);ganz=ganz||r2;continue}return rs2.slice(rs2.length-n).join('').trim()}
  if(teil)return teil;if(ganz&&genau)return null;if(ganz||h)return ganz;
  /* 2.27: derselbe Versuch mit Texten, in denen eine Zahl steht («#» im Wörterbuch) */
  var RZ=/\d+(?:[.,:'’\u00a0]\d+)*/g,z=t.match(RZ)||[];if(z.length&&t.indexOf('#')>=0)return null;
  var rh=uiSent(t.replace(RZ,'#'),l,1,genau);if(rh==null)return null;if((rh.match(/#/g)||[]).length!==z.length)return null;if(!z.length)return rh;
  var iz=0;return uiPl(rh.replace(/#/g,function(){return z[iz++]}),l)}
/* Teilsätze: Texte, die aus mehreren Stücken mit Namen oder Zahlen zusammengesetzt sind */
var UIFR={};
function uiFragIdx(l){if(UIFR[l])return UIFR[l];var m={};[UI_I18N[l],l!=='en'?UI_I18N.en:null].forEach(function(D){if(!D)return;Object.keys(D).forEach(function(k){if(k.length<8||k.indexOf('#')>=0||k==='__voll'||!/\s/.test(k))return;
    var w=(k.match(/[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß-]{2,}/)||[''])[0];if(!w)return;(m[w]=m[w]||[]).push(k)})});
  Object.keys(m).forEach(function(w){m[w].sort(function(a,b){return b.length-a.length})});return UIFR[l]=m}
var UI_REST0=/(^|[\s(„«])(Es|Am|Der|Die|Das)(?=$|[\s.,;:!?)»“])/,UI_REST=/(^|[\s(„«])(zu|gibt|Ihr|nichts|zählt|übernommen|notiert|markieren|sichern|gemessen|liegt|liegen|fehlt|fehlen|bereits|heute|Einträge|Eintrag|Tage|Tagen|Uhr|dieser|dieses|diesem|diesen|neue[rnsm]?|jede[rnsm]?|festgelegt|entfernt|geöffnet|zurück|verrechnet|angebrochene)(?=$|[\s.,;:!?)»“])/;
/* 2.33: streng = nur ganz übersetzte Texte gelten (für die Frage, ob sich ein Hinweis teilen lässt) */
var UI_STRENG=false;
function uiFrag(t,l){if(UI_STRENG||t.length<10||!/[äöüßÄÖÜ]|\b(und|der|die|das|mit|von|für|ist|nicht|noch|bitte|Bitte|wird|kann|oder|auf|zum|zur|den|dem|ein|eine)\b/.test(t))return null;
  var idx=uiFragIdx(l),out=t,ch=false,words=t.match(/[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß-]{2,}/g)||[],done={};
  var ks=[];words.forEach(function(w){if(done[w])return;done[w]=1;(idx[w]||[]).forEach(function(k){if(t.indexOf(k)>=0)ks.push(k)})});
  ks.sort(function(a,b){return b.length-a.length});/* längste Teile zuerst, sonst zerschneidet ein kurzes Stück einen ganzen Satz */
  ks.forEach(function(k){if(out.indexOf(k)<0)return;var r=uiLook(k,l);if(r!=null){out=out.split(k).join(r);ch=true}});
  if(ch&&(/\b(und|der|das|ist|nicht|noch|auch|wenn|weiter|wird|werden|kann|oder|zum|zur|eine|sich|bitte|Bitte|mit|nach|aus|seit|durch|vom|beim|sind|haben|keine?|einen|einem|einer|deine?|jetzt|schon|wieder|zuerst|erst|danach|dann|antippen|verschickt|erstellt|gespeichert|erfasst|bezahlt|offen)\b/.test(out)||/(^|[\s(„«])(für|über|läuft|gelöscht|gewählt|geändert|können|müssen)(?=$|[\s.,;:!?)])/.test(out)||UI_REST.test(out)||(!/^(es|nb|af|nl|en)$/.test(l)&&UI_REST0.test(out))))return null;/* nie halb übersetzt */
  return ch?uiPunkt(out,l):null}
/* 2.25: Beginnt ein übersetztes Teilstück mit einem Satzzeichen, fällt das Leerzeichen davor weg («30 , danach» → «30, danach»).
   Französisch behält das Leerzeichen vor ; : ! ? */
function uiPunktAnfang(r,l){return /^(,|\.(?!\.)|[。、，．；：！？।،؛؟])/.test(r)||(l!=='fr'&&/^[;:!?]/.test(r))}
function uiPunkt(s,l){s=s.replace(/\s+(,|\.(?!\.))(?=\s|$)/g,'$1').replace(/\s+([。、，．；：！？।،؛؟])/g,'$1');if(l!=='fr')s=s.replace(/\s+([;:!?])(?=\s|$)/g,'$1');return s}
/* 2.25: Ganze Sätze mit hervorgehobenen Wörtern (*fett*) oder einem Namen (@) als Ganzes übersetzen statt Stück für Stück.
   Die Argumente (schon HTML-sicher) ersetzen der Reihe nach die @; das Ergebnis ist von der Übersetzung ausgenommen (notr). */
function uiSatz(de){var a=[].slice.call(arguments,1),l=null,r=null;try{l=uiL()}catch(e){}
  if(l)try{r=uiLook(de,l)}catch(e){}
  var n=function(x,c){return x.split(c).length-1};
  if(r==null||n(r,'@')!==n(de,'@')||n(r,'*')!==n(de,'*'))r=de;
  var i=0;return '<span class="notr">'+esc(r).replace(/\*([^*]+)\*/g,'<b>$1</b>').replace(/@/g,function(){return a[i++]})+'</span>'}
/* dasselbe als reiner Text, z. B. für eine Fehlermeldung */
function uiSatzText(){var d=document.createElement('textarea');d.innerHTML=uiSatz.apply(null,arguments).replace(/<[^>]+>/g,'');return d.value}
function uiWort(t){try{var l=uiL();if(l&&t){var r=uiText(t,l);if(r!=null)return r}}catch(e){}return t}
/* nur, wenn der ganze Text übersetzt ist, sonst bleibt er deutsch (nie halb) */
function uiWortGanz(t){var v=UI_STRENG;UI_STRENG=true;try{return uiWort(t)}finally{UI_STRENG=v}}
/* 2.28: In der Buchhaltung ist «Kasse» das Konto für Bargeld, sonst die Ladenkasse */
function uiWortKonto(l){var r=uiLook('# Kasse',l);return r==null?uiText('Kasse',l):r.replace(/#\s*/,'').trim()}
var UIL={busy:false};
/* 2.29.2: «Von» heisst bei einem Zeitraum etwas anderes als bei einer E-Mail (Französisch «Du … au …» und «De») */
var UI_VON={en:'From',fr:'De',es:'De',it:'Da',nl:'Van',fi:'Lähettäjä',hr:'Od',tr:'Gönderen',ru:'От кого',ar:'من',hi:'प्रेषक',ha:'Daga',yo:'Lati',ig:'Site na',pl:'Od',tl:'Mula kay',zh:'寄件人',fa:'از',sv:'Från',nb:'Fra',is:'Frá',cs:'Od',sk:'Od',sl:'Od',mk:'Од',ja:'差出人',th:'จาก',af:'Van',zu:'Kusuka ku',st:'Ho tswa ho',xh:'Ukusuka ku',sw:'Kutoka'},UI_VONW={fr:'De',es:'De',fi:'Lähtövaluutta',ja:'変換元',ru:'Из',tr:'Kaynak'};
function uiVon(p,l){var e=p.closest&&p.closest('label,dl,table');if(e){if(e.querySelector('#dsVon,#kmFrom,#mcFrom,#kmRsVon')||/(^| )(pekv|srvpakete)( |$)/.test(e.className)||e.closest('.mailview'))return UI_VON[l]||uiLook('Absender',l);if(e.querySelector('#wrVon')&&UI_VONW[l])return UI_VONW[l]}return uiText('Von',l)}
function uiNode(n,l){var v=n.nodeValue;if(!v||!/[A-Za-zÄÖÜäöü]{2}/.test(v))return;var p=n.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName))return;
  if(p.closest&&p.closest('.notr,[contenteditable="true"],.ProseMirror'))return;
  if(n.__uiDe!=null&&n.__uiOut===v)return;
  var m=/^(\s*)([\s\S]*?)(\s*)$/.exec(v),core=m[2].replace(/\s+/g,' ');var r=core==='Kasse'&&p.closest('#bilCard,.bilk')?uiWortKonto(l):core==='Von'?uiVon(p,l):/^(OPTION|TD|TH|text)$/.test(p.tagName)&&(UI_MN.indexOf(core)>=0||UI_MK.indexOf(core)>=0)?uiMonat(core,l):uiText(core,l);
  if(r!=null&&r!==core){if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',core);n.__uiDe=v;var out=(m[1]&&uiPunktAnfang(r,l)?'':m[1])+r+m[3];n.__uiOut=out;n.nodeValue=out}}
/* 2.28: Arabisch und Persisch: Beträge (1'351.25), Telefonnummern (079 456 78 90), Nummern (00041-I) und Zeitangaben (0:30 h · CHF 25.00)
   setzt der Browser sonst stückweise von rechts nach links («351.25'1», «90 78 456 079»). Zwei unsichtbare Zeichen (LRI, PDI) halten sie zusammen. */
var UI_LTR_RX=/[+\-−(]?[A-Za-z0-9](?:[A-Za-z0-9À-ÖØ-öø-ÿ.'’\/\-−+%@_()# \u00a0]|[,:](?=\d))*[A-Za-z0-9%)]/g,UI_LTR_RY=/[+\-−]?[A-Za-z0-9](?:[A-Za-z0-9À-ÖØ-öø-ÿ.'’\/\-−+%@_# \u00a0]|[,:](?=\d))*[A-Za-z0-9%]/g;
function uiLtrTeil(x){if(!/\d/.test(x)||!(/\d['’]\d{3}|\d[ \u00a0][A-Za-z0-9]|\d[\/\-−][A-Za-z0-9]|[A-Za-z][\/\-−]\d|^[+\-−]\d/.test(x)))return x;
  if((x.match(/\(/g)||[]).length!==(x.match(/\)/g)||[]).length)return x.replace(UI_LTR_RY,function(y){return uiLtrTeil(y)});return '\u2066'+x+'\u2069'}
function uiLtr(v){if(!/\d/.test(v)||v.indexOf('\u2066')>=0)return v;
  if(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(v))return v.replace(UI_LTR_RX,uiLtrTeil);
  var m=/^([\s·,;:(„“«»–—]*)([\s\S]*?)([\s·,;:)„“«»–—]*)$/.exec(v);if(!m||!m[2]||/^\d+(?:[.,:]\d+)*$/.test(m[2]))return v;
  if(m[3].charAt(0)===')'&&m[2].split('(').length>m[2].split(')').length){m[2]+=')';m[3]=m[3].slice(1)}return m[1]+'\u2066'+m[2]+'\u2069'+m[3]}
function uiRtl(n){var v=n.nodeValue,p=n.parentNode;if(!v||!p||/^(SCRIPT|STYLE|TEXTAREA|TITLE)$/.test(p.tagName)||(p.closest&&p.closest('[contenteditable="true"],.ProseMirror')))return;
  var o=uiLtr(v);if(o===v)return;if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',v.trim());if(n.__uiDe!=null)n.__uiOut=o;n.nodeValue=o}
/* 2.27: data-l sind die Feldnamen der Tabellen auf dem Handy («Menge», «Preis CHF», «Position 2») */
function uiAttr(e,l){['placeholder','title','aria-label','data-l'].forEach(function(a){var v=e.getAttribute&&e.getAttribute(a);if(!v||(a==='data-l'&&e.tagName!=='TD'))return;var r=uiText(v.trim(),l);
  if(r==null&&a==='aria-label'&&/^\S.* entfernen$/.test(v))r=uiLook('Entfernen',l);
  if(r==null&&a==='placeholder'&&v.indexOf('\n')>0){var zl=v.split('\n'),z0=uiLook(zl[0].trim(),l);if(z0!=null){zl[0]=z0;r=zl.join('\n')}}   /* mehrzeilige Beispiele: die erste Zeile erklärt, der Rest sind Orte */
  if(r==null&&a==='data-l'){var m=/^(\S+) (\d+)$/.exec(v.trim()),w=m?uiLook(m[1],l):null;if(w!=null)r=w+' '+m[2]}
  if(r!=null&&r!==v)e.setAttribute(a,r)})}
function uiApply(root){var l=uiL();if(!l||!root)return;var re=/^(fa|ar)$/.test(l);
  /* Ein Fehler bei einem Text darf die übrigen nicht aufhalten (die Prüfung vor jeder Version zählt UI_FEHLER) */
  var eins=function(n){try{uiNode(n,l);if(re)uiRtl(n)}catch(e){UI_FEHLER.push(String(e&&e.message||e).slice(0,80)+' · '+String(n.nodeValue).slice(0,60))}};
  try{if(root.nodeType===3){eins(root);return}
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n;while((n=w.nextNode()))eins(n);
    if(root.nodeType===1){uiAttr(root,l);root.querySelectorAll('[placeholder],[title],[aria-label],td[data-l]').forEach(function(e){uiAttr(e,l)})}}catch(e){UI_FEHLER.push(String(e&&e.message||e).slice(0,80))}}
function uiRefresh(){try{var l=uiLang()||'de';document.documentElement.lang=l;document.documentElement.dir=/^(fa|ar)$/.test(l)?'rtl':'ltr'}catch(e){}
  try{if(typeof Auth!=='undefined'&&Auth.unlocked&&typeof stay==='function')stay();else if(typeof renderLock==='function')renderLock()}catch(e){}uiApply(document.body)}
try{new MutationObserver(function(ms){if(UIL.busy||!uiL())return;UIL.busy=true;try{ms.forEach(function(m){
    if(m.type==='characterData')uiApply(m.target);else if(m.type==='attributes')uiAttr(m.target,uiL());else m.addedNodes.forEach(function(x){uiApply(x)})})}finally{UIL.busy=false}})
  .observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label','data-l']})}catch(e){}
setTimeout(function(){uiRefresh()},50);
/* Suche in allen Sprachen: ein Suchwort passt auch, wenn der gespeicherte (deutsche) Begriff dazu passt, egal welche
   Sprache eingestellt ist (z. B. «workshop», «atelier» oder «officina» finden «Werkstatt»). Akzente, Umlaute und
   Sonderzeichen sind egal (cestina = čeština, strasse = straße), ebenso Ziffern aus anderen Schriften und Vollbreite. */
var SUCHX={idx:[],seen:{},da:{},cache:{},offen:null};
function suchFold(s){s=String(s==null?'':s);try{s=s.normalize('NFKC')}catch(e){}
  s=s.replace(/[٠-٩]/g,function(c){return String(c.charCodeAt(0)-0x660)}).replace(/[۰-۹]/g,function(c){return String(c.charCodeAt(0)-0x6F0)}).replace(/[०-९]/g,function(c){return String(c.charCodeAt(0)-0x966)}).replace(/[๐-๙]/g,function(c){return String(c.charCodeAt(0)-0xE50)});
  s=s.toLowerCase().replace(/ß/g,'ss').replace(/[ıİ]/g,'i').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/ø/g,'o').replace(/[đð]/g,'d').replace(/ł/g,'l').replace(/þ/g,'th');
  try{s=s.normalize('NFD').replace(/[̀-ͯ]/g,'')}catch(e){}return s}
function suchTeil(l){if(SUCHX.da[l])return;SUCHX.da[l]=1;var D=UI_I18N[l];if(!D)return;Object.keys(D).forEach(function(de){if(de==='__voll'||de.indexOf('#')>=0||de.indexOf('@')>=0)return;var tr=String(D[de]||'');
    if(de.split(/\s+/).length>3||tr.split(/\s+/).length>4)return;var k=tr+'\u0001'+de;if(SUCHX.seen[k])return;SUCHX.seen[k]=1;
    SUCHX.idx.push({w:suchFold(tr).split(/[\s\/·,()]+/).filter(Boolean),de:suchFold(de).replace(/[.:…]+$/,'').trim()})})}
/* 2.27: Die eingestellte Sprache und Englisch sind sofort bereit. Die übrigen Sprachen entpackt die App erst, wenn jemand sucht, und zwar
   in Ruhepausen; sind alle da, läuft die Suche im Feld einmal neu. So stockt weder die erste Suche noch der Start, und das Handy spart Speicher. */
function suchIndex(){var u=uiL();if(u)suchTeil(u);suchTeil('en');suchRest();return SUCHX.idx}
function suchRest(){if(SUCHX.offen)return;var ruhe=window.requestIdleCallback||function(f){return setTimeout(f,60)};SUCHX.offen=Object.keys(UI_I18N).filter(function(l){return !SUCHX.da[l]});
  (function step(){ruhe(function(){var l=SUCHX.offen.shift();SUCHX.cache={};if(l==null){SUCHX.seen={};var e=document.activeElement;
      if(e&&e.type==='search'&&e.value.trim().length>2)e.dispatchEvent(new Event('input',{bubbles:true}));return}
    try{suchTeil(l)}catch(e){}step()},{timeout:900})})()}
document.addEventListener('focusin',function(ev){if(ev.target&&ev.target.type==='search')suchRest()});
function suchAlt(w){w=suchFold(w);if(!w||w.length<3)return [];if(SUCHX.cache[w])return SUCHX.cache[w];var idx=suchIndex();
  var out={};idx.forEach(function(e){if(e.w.some(function(x){return x===w||(w.length>=4&&x.indexOf(w)===0)}))out[e.de]=1});
  var r=Object.keys(out).filter(function(x){return x&&x!==w}).slice(0,60);SUCHX.cache[w]=r;return r}
function suchHat(hay,w){hay=String(hay==null?'':hay);w=String(w==null?'':w);if(hay.indexOf(w)>=0)return true;
  var hf=suchFold(hay),wf=suchFold(w);if(hf.indexOf(wf)>=0)return true;
  var a=suchAlt(wf);for(var i=0;i<a.length;i++)if(hf.indexOf(a[i])>=0)return true;return false}
/* Eingabe: Ziffern aus anderen Schriften (Persisch, Arabisch, Hindi, Thai, Vollbreite) werden zu 0-9, damit Beträge,
   Telefonnummern und Daten in jeder Tastatur gleich funktionieren. */
document.addEventListener('input',function(ev){var t=ev.target;if(!t||!/^(INPUT|TEXTAREA)$/.test(t.tagName)||t.type==='password')return;var v=t.value;
  if(!/[٠-٩۰-۹०-९๐-๙０-９٫٬]/.test(v))return;
  var nv=v.replace(/[٠-٩]/g,function(c){return String(c.charCodeAt(0)-0x660)}).replace(/[۰-۹]/g,function(c){return String(c.charCodeAt(0)-0x6F0)}).replace(/[०-९]/g,function(c){return String(c.charCodeAt(0)-0x966)}).replace(/[๐-๙]/g,function(c){return String(c.charCodeAt(0)-0xE50)}).replace(/[０-９]/g,function(c){return String(c.charCodeAt(0)-0xFF10)}).replace(/٫/g,'.').replace(/٬/g,"'");
  if(nv!==v){var p=t.selectionStart;t.value=nv;try{t.setSelectionRange(p,p)}catch(e){}}},true);
/* Längere Texte anderer Sprachen: umbrechen statt überlaufen */
(function(){try{var st=document.createElement('style');st.textContent=
  'html:not([lang="de"]) body{overflow-wrap:break-word;word-break:normal}'+
  'html:not([lang="de"]) .tile b,html:not([lang="de"]) .lab,html:not([lang="de"]) h1,html:not([lang="de"]) h2,html:not([lang="de"]) h3{overflow-wrap:break-word;min-width:0}'+
  'html:not([lang="de"]) table,html:not([lang="de"]) th,html:not([lang="de"]) td{overflow-wrap:normal}'+
  /* Oberfläche von rechts nach links: Ein deutscher oder englischer Text im Feld liest sich trotzdem von links (Satzzeichen am richtigen Ende) */
  'html[dir="rtl"] textarea,html[dir="rtl"] input[type="text"],html[dir="rtl"] input:not([type]),html[dir="rtl"] .mailbody,html[dir="rtl"] .pebody{unicode-bidi:plaintext}'+
  ['input[type="tel"]','input[type="email"]','input[type="url"]','input[type="number"]','input[inputmode="decimal"]','input[inputmode="numeric"]','input[inputmode="tel"]','input[inputmode="email"]','input[inputmode="url"]'].map(function(x){return 'html[dir="rtl"] '+x}).join(',')+'{direction:ltr;text-align:right}'+
  'html[dir="rtl"] .lab,html[dir="rtl"] .hint,html[dir="rtl"] p{text-align:right}';document.head.appendChild(st)}catch(e){}})();
