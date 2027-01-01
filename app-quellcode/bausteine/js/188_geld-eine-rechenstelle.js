/* ⟪Baustein geld246⟫ */
/* ===== 2.46: Geld, eine Rechenstelle =====
   Jede Zahlung aus Rechnungen und Verkäufen genau einmal: Ort (bank, kasse, karte, krypto), Tag und Betrag in der kleinsten Einheit der Währung.
   Gelesen wird mit demselben Weg wie für die Buchhaltung (buAuftrag). Darum nennen Kasse, «Geld» und Buchhaltung dieselben Zahlen. Beispieldaten zählen nie. */
KINDS.kasse=1;KINDS.geld=1;
/* Stände der Bank, Umbuchungen und der Krypto-Bestand liegen verschlüsselt bei der Buchhaltung: Nur der Admin kann sie lesen, auch wenn jemand ein Gerät des Teams in die Hand bekommt */
BIL_KINDS.geld=1;BIL_DATA.geld=1;
function gdRecs(){return bilRecs('geld')}
function gdRec(id){var r=bilRec(id);return r&&r.kind==='geld'?r:null}
function gdNeu(o){return bilNew('geld',o)}
function gdDel(r){delRec(r);BILC.map.delete(r.id);delete BILC.rev[r.id];delete BILC.pending[r.id]}
function gdTv(){var n=0,m=0;gdRecs().forEach(function(r){n++;if(r.updatedAt>m)m=r.updatedAt});return n+':'+m+(bilEntsperrt()?'':'zu')}
var GD={v:'',L:[]};
function gdVer(){return ktrVer()+'|'+CUR()+'|'+(uiLang()||'')}   /* auch die Sprache: in den Zeilen stehen übersetzte Wörter */
function gdBew(){var v=gdVer();if(GD.v===v)return GD.L;var k={},L=[],C,w=CUR();BU_ROLLEN.forEach(function(r){k[r[0]]=r[0]});gdRoh().forEach(function(x){k['bank:'+x.id]='bank:'+x.id});C={k:k,B:{},K:{},akt:[],ver:false,ab:'',set:{}};
  recs('auftrag').forEach(function(a){if(a.probe)return;try{if(buAuftragCur(a)!==w)return;buAuftrag(a,C,function(e){if(e.art!=='zahl')return;(e.z||[]).forEach(function(l){var c=bc(l.s)-bc(l.h);if(c&&/^(bank|kasse|karte|krypto)/.test(l.k))L.push({k:e.k,o:l.k,d:e.d,c:c,aid:a.id,t:e.t})})})}catch(x){console.warn('Geld',a.nr,x)}});
  GD={v:v,L:L};return L}
/* Womit bezahlt: bar, karte, twint, krypto, bank */
function gdArt(b){var a=rec(b.aid),z=b.k.split(':').slice(2).join(':'),x;if(!a)return b.o;if(a.art==='verkauf'&&a.verkauf){x=(a.verkauf.zahlungen||[]).filter(function(y){return y.id===z})[0];if(x&&x.art)return x.art}if(a.rechnung&&/^rest-/.test(z)&&a.rechnung.bezahltMit)return a.rechnung.bezahltMit;return b.o==='kasse'?'bar':b.o.split(':')[0]}
/* Betrag mit Vorzeichen: «+ 49.00», «− 12.50» */
function gdVz(c){return (c<0?'− ':'+ ')+chf(Math.abs(c)/gT())}
function gdGeld(c,cur){return (c<0?'− ':'')+(cur||CUR())+' '+chf(Math.abs(c)/gT())}
/* Eingetippter Betrag → kleinste Einheit; null, wenn nichts Brauchbares dasteht */
function gdLesen(v){v=String(v==null?'':v).trim();if(!v)return null;var n=bilNum(v);return n===n?bc(n):null}
/* Wovon ein Betrag kommt: «Verkauf V-… · Kunde», «Rechnung R-… · Kunde» */
function gdWovon(id){var a=rec(id),re,k;if(!a)return '';k=kundeOf(a);re=a.art==='verkauf'?null:a.rechnung;return (a.art==='verkauf'?uiWort('Verkauf')+' '+(a.nr||''):re&&re.nr?uiWort('Rechnung')+' '+reNrMitKennung(re):uiWort('Auftrag')+' '+(a.nr||''))+(k?' · '+kShort(k):'')}

/* ---------- Bankkonten (höchstens 10) ----------
   settings().geld.k = [{id, n (Name), iban, z (wofür), cur, lk (Konto in der Buchhaltung), al (weitere IBAN desselben Kontos)}]. Ohne Eintrag gibt es genau ein Konto: die IBAN der Firma.
   Jeder Zweck gehört zu genau einem Konto. «ein» = Kundenzahlungen: Diese IBAN steht auf den Rechnungen und ist immer settings().iban. */
var GDZ=[['ein','Kundenzahlungen','Diese IBAN steht auf deinen Rechnungen.'],['lief','Lieferanten und Belege',''],['lohn','Löhne und Spesen',''],['steuer','Steuern und Abgaben','']];
function gdRoh(){var g=settings().geld;return g&&Array.isArray(g.k)?g.k:[]}
function gdMehr(){return gdRoh().length>1}
function gdIb(x){return String(x||'').replace(/\s/g,'').toUpperCase()}
function gdKonten(){var s=settings(),L=gdRoh().map(function(x){return Object.assign({},x,{z:(x.z||[]).slice()})}),cu=CUR();if(!L.length)L=[{id:'k1',n:'',iban:'',z:[]}];
  GDZ.forEach(function(z){var da=0;L.forEach(function(k){var i=k.z.indexOf(z[0]);if(i<0)return;if(da)k.z.splice(i,1);da=1});if(!da)L[0].z.push(z[0])});
  L.forEach(function(k){if(k.z.indexOf('ein')>=0&&s.iban&&gdIb(k.iban)!==gdIb(s.iban)){k.iban=s.iban;k.cur=cu}if(!k.cur)k.cur=cu});return L}
function gdKonto(id){return gdKonten().filter(function(k){return k.id===id})[0]||null}
function gdKontoFuer(z){var L=gdKonten();return L.filter(function(k){return k.z.indexOf(z)>=0})[0]||L[0]}
function gdName(id){if(id==='karte')return uiWort(twKonto());if(id==='kasse')return uiWort('Kasse');var k=typeof id==='string'?gdKonto(id):id;return k?(k.n||uiWort('Bankkonto')):uiWort('Bankkonto')}
/* Zu welchem eigenen Konto gehört eine IBAN? IBAN und QR-IBAN desselben Schweizer Kontos haben dieselben letzten 12 Stellen */
function gdKontoZu(ib){ib=gdIb(ib);if(!ib)return null;var L=gdKonten(),ch=/^(CH|LI)/.test(ib);return L.filter(function(k){return gdIb(k.iban)===ib||(k.al||[]).indexOf(ib)>=0})[0]||(ch&&L.filter(function(k){var x=gdIb(k.iban);return /^(CH|LI)/.test(x)&&x.slice(-12)===ib.slice(-12)})[0])||null}
/* Woher das Geld einer Zahlung kam: aus einer Bankdatei ist das Konto bekannt */
function gdQuelle(z){return z&&z.ko&&buGeldKonto(z.quelle)==='bank'&&gdRoh().some(function(k){return k.id===z.ko})&&z.ko!==gdKontoFuer('ein').id?'bank:'+z.ko:buGeldKonto(z&&z.quelle)}
/* Konten in der Buchhaltung: das erste ist «Bank» (1020), die weiteren 1021 bis 1029 */
function gdLk(k){if(!k)return '';if(k.lk)return k.lk;var i=gdRoh().map(function(x){return x.id}).indexOf(k.id);return i<1?((buSet().k||{}).bank||'1020'):String(1020+i)}
function gdLkFrei(){var U={'1020':1};gdKonten().forEach(function(k){U[gdLk(k)]=1});for(var n=1021;n<1030;n++)if(!U[n])return String(n);return '1029'}
function gdLkListe(){return gdMehr()?gdKonten().map(function(k){return {nr:gdLk(k),name:uiWort('Bank')+' · '+gdName(k)}}).filter(function(x){return x.nr!=='1020'&&x.nr!==((buSet().k||{}).bank||'1020')}):[]}
/* «Wie wurde bezahlt?» einer Rechnung → Ort des Geldes */
function gdMitKonto(re){return ({bar:'kasse',karte:'karte',twint:'karte',krypto:'krypto'})[re&&re.bezahltMit]||'bank'}
/* «Wie wurde bezahlt?» vor dem Vermerken mit einem Tipp (Teilrechnung, Arbeit und Material getrennt): nach der Antwort läuft derselbe Klick weiter */
var GDM=null,GDM_B=null;
function gdMitListe(){return BZ_ART.filter(function(x){return x[0]!=='krypto'&&(x[0]!=='twint'||twGibt())})}
function gdHand(m){return 'von Hand'+(m==='bar'?' (bar)':m==='karte'?' (Karte)':m==='twint'?' ('+twWort()+')':'')}
function gdMitSelect(id){return '<label class="fld"><span class="lab">Wie wurde bezahlt?</span><select id="'+id+'">'+gdMitListe().map(function(x){return '<option value="'+x[0]+'">'+x[1]+'</option>'}).join('')+'</select></label>'}
function gdFrage(b,t){if(GDM)return false;GDM_B=Object.assign({},b.dataset);openDialog('<h2>Wie wurde bezahlt?</h2><p class="hint" style="margin:0 0 10px"><span class="notr">'+esc(t)+'</span></p>'+zl(gdMitListe().map(function(x){return {act:'gm-ok',d:{v:x[0]},ic:I[BZ_IC[x[0]]],t:x[1],s:x[2]}}))+'<div class="foot"><button type="button" class="btn" data-act="dlg-close">Abbrechen</button></div>',{center:true});return true}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="gm-ok"]');if(!b||!GDM_B||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();var d=GDM_B,e=document.createElement('button');GDM_B=null;closeDialog();Object.keys(d).forEach(function(k){e.dataset[k]=d[k]});e.hidden=true;document.body.appendChild(e);GDM=b.dataset.v;try{e.click()}finally{GDM=null;e.remove()}},true);
