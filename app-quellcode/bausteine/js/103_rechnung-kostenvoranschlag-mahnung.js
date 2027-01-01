/* ⟪Baustein doksenden229⟫ */
/* ===== 2.29: Rechnung, Kostenvoranschlag, Mahnung und jedes andere PDF direkt über das angemeldete E-Mail-Konto senden =====
   Bisher ging «Per E-Mail mit PDF senden» immer über ein anderes Programm (am Handy «Teilen», am Computer eine E-Mail-Datei),
   auch wenn in der App ein Konto angemeldet war. Jetzt: «Von» wählen, «Senden», fertig. Die E-Mail steht beim Auftrag, beim Kunden und
   unter «Gesendet»; eine Rechnung oder Mahnung gilt damit als verschickt. Ohne angemeldetes Konto bleibt alles wie bisher, nur ohne «Outlook» im Text. */
var DS={wahl:{}};
/* Konten, die auf diesem Gerät senden können: das eigene zuerst, dann die gemeinsamen */
function dsKonten(){var me='',L=[];try{me=ekMein();L=ekAlle().filter(function(k){return ekGehoertMir(k)&&e2Nutzbar(k)})}catch(e){}
  return L.filter(function(k){return k.inh===me}).concat(L.filter(function(k){return k.inh!==me}))}
/* Vorschlag: die Wahl von vorhin, sonst das Konto, dessen Adresse auch auf dem Dokument steht (Rechnungen, Service oder die eigene) */
function dsVorschlag(kind,L){var a='',w=DS.wahl[kind];try{a=String(kmAntwort(kind)||'').toLowerCase()}catch(e){}
  return (w&&L.filter(function(k){return k.id===w})[0])||L.filter(function(k){return k.adresse.toLowerCase()===a})[0]||L[0]||null}
function dsVonHTML(kind){var L=dsKonten();if(!L.length)return '';var v=dsVorschlag(kind,L);
  return '<label class="fld"><span class="lab">Von</span><select id="dsVon" data-kind="'+esc(kind)+'">'+L.map(function(k){return '<option class="notr" value="'+esc(k.id)+'"'+(k.id===v.id?' selected':'')+'>'+esc(k.adresse+(k.name?' · '+k.name:''))+'</option>'}).join('')+
    '</select><span class="fhint">Wird direkt über dieses Konto gesendet.</span></label>'}
function dsTextHTML(share){var h='<p><span>Text prüfen und bei Bedarf anpassen.</span> <span>Die E-Mail wird im Auftrag und unter „Dokumente“ vermerkt.</span></p>';if(dsKonten().length)return h;
  return h+'<p class="hint" style="margin:-6px 0 10px"><span>'+(share?'„Mit PDF senden“ öffnet die Auswahl der Apps; in der Mail-App ist das PDF angehängt und der Text eingefügt. Die Adresse des Kunden wird kopiert, im Feld „An“ einfach einfügen.':
    'Ohne angemeldetes Konto: Mit Anhang speichert die App eine E-Mail-Datei. Öffnen, sie erscheint mit Anhang als Entwurf (Outlook, Thunderbird).')+'</span>'+(pMail()?' <button type="button" class="linkbtn inline" data-act="ds-konto">Konto verbinden</button>':'')+'</p>'}
function dsFussHTML(share){var k=dsKonten().length;
  return '<div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button>'+(k?
    '<button class="btn" data-act="'+(share?'kvm-share':'kvm-outlook')+'">'+(share?I.share:I.mail)+'Mit Mail-App senden</button><button class="btn primary" data-act="ds-senden" id="kvmShare" disabled>'+I.mail+'Senden</button>':
    '<button class="btn" data-act="kvm-mailto">'+I.mail+(share?'Mail-App ohne Anhang':'Mail-App öffnen')+'</button>'+(share?'<button class="btn primary" data-act="kvm-share" id="kvmShare" disabled>'+I.share+'Mit PDF senden</button>':
      '<button class="btn primary" data-act="kvm-outlook" id="kvmShare" disabled>'+I.mail+'Mit Mail-App senden</button>'))+'</div>'}
/* Betreff der E-Mail zur Rechnung: ohne Auftrag und ohne Titel nennt er die Positionen (bisher stand dort «Reparatur», auch bei Beratung oder Gartenpflege) */
function dsBetreff(a){if(!istDirekt(a)||String(a.titel||'').trim())return ' · '+reWas(a);
  var u=[];((a.rechnung||{}).positionen||[]).forEach(function(p){var n=String(p&&p.text||'').split('\n')[0].trim();if(n&&u.indexOf(n)<0)u.push(n)});if(!u.length)return '';
  var kurz=function(x){return x.length>60?x.slice(0,60).replace(/\s+\S*$/,'')+' …':x},w=u.length>3?u.slice(0,3).join(', ')+' …':u.length>1?u.slice(0,-1).join(', ')+(aLang(a)==='en'?' and ':t_(' und '))+u[u.length-1]:u[0];
  return ' · '+(w.length>70?kurz(u[0])+(u.length>1&&u[0].length<=60?' …':''):w)}
/* Vermerken wie bisher (Auftrag, Nachfassen beim Kostenvoranschlag), dazu als gesendete E-Mail mit Kennung: So findet die Antwort des Kunden den Auftrag */
function dsLog(kv,k,to,subj,body,r){var a=rec(kv.a);if(!a)return null;var fn=kv.file?kv.file.name:'';
  var m=newRec('mailout',{at:Date.now(),from:k.adresse,to:to,cc:'',bcc:'',subject:subj,body:body,via:'Direkt',kundeId:a.kundeId||null,ktId:null,auftragId:a.id,einsatzId:null,tpl:'',anh:fn?[fn]:[],byName:userName(),byId:Auth.user?Auth.user.id:'',konto:k.id});
  if(r&&r.msgid){m.msgid=String(r.msgid).slice(0,200);touch(m,{now:true})}
  a.mails=(a.mails||[]).concat([{id:m.id,at:m.at,kind:kv.kind,stufe:kv.stufe||0,to:to,subject:subj,body:body,docId:kv.doc?kv.doc.id:null,docTitle:kv.doc?kv.doc.title:'',via:'Direkt',fu:!!kv.fu}]);
  if(kv.kind==='kv'||kv.kind==='eu'){a.kv=a.kv||{};if(kv.fu)a.kv.nachgefasstAt=m.at;else{a.kv.gesendetAt=m.at;if(kv.kind==='kv'&&a.kv.gebuehr==null)a.kv.gebuehr=kvGebStd(a)}}
  touch(a,{meta:true,now:true});return a}
async function dsSenden(b){var kv=KVM;if(!kv||EG.senden||!kvmFormOk())return;var sel=document.getElementById('dsVon'),k=sel?ekKonto(sel.value):null;
  if(!k||!ekGehoertMir(k)||!e2Nutzbar(k)){toast('Noch kein geprüftes E-Mail-Konto.');return}
  var alt=b.innerHTML,to=document.getElementById('kvmTo').value.trim(),subj=document.getElementById('kvmSubj').value,body=document.getElementById('kvmBody').value;
  b.disabled=true;b.textContent='Wird gesendet …';EG.senden=true;
  try{try{await kv.ready}catch(e){throw egFehler('pdf','Das PDF konnte nicht erstellt werden.')}
    if(!kv.file)throw egFehler('pdf','Das PDF konnte nicht erstellt werden.');
    var anh=[{name:kv.file.name,typ:'application/pdf',b64:b64e(new Uint8Array(await kv.file.arrayBuffer()))}],gr=anh[0].b64.length+body.length*2+4096;
    if(mnDirekt(k.id)){if(gr>MN.MAILMAX*1.33)throw egFehler('groesse','Die Anhänge sind zu gross (höchstens etwa '+Math.floor(MN.MAILMAX/1048576*0.74)+' MB).')}
    else{if(!EG.vb)await egStatusLaden(true);if(gr>egMaxBytes())throw egFehler('groesse','Die Anhänge sind zu gross für den Webspace (höchstens etwa '+Math.floor(egMaxBytes()/1048576*0.74)+' MB).')}
    var r=await ekRuf('a=mail-senden',{key:true,body:{konto:k.id,an:[to],cc:[],bcc:[],betreff:subj,text:body,anhaenge:anh},timeout:420000}),a=dsLog(kv,k,to,subj,body,r);
    if(KVM===kv)closeDialog();
    if(a&&kv.kind==='rechnung'&&!reBezahlt(a.rechnung))reMarkSent(a,{via:'E-Mail',to:to});else toast('Gesendet (mit 1 Anhang).');
    stay()}
  catch(x){toast(egFehlerText(x));if(b.isConnected){b.disabled=false;b.innerHTML=alt}}
  finally{EG.senden=false}}
document.addEventListener('change',function(ev){var t=ev.target;if(t&&t.id==='dsVon')DS.wahl[t.dataset.kind||'']=t.value});
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="ds-senden"],[data-act="ds-konto"]');if(!b||b.disabled||!Auth.unlocked)return;ev.preventDefault();ev.stopPropagation();
  if(b.dataset.act==='ds-senden')dsSenden(b);else{closeDialog();ekZuEinst('konten')}},true);

/* Alle anderen PDFs («Senden» auf der Seite Dokumente und nach dem Erstellen): mit angemeldetem Konto öffnet sich eine E-Mail mit dem PDF im Anhang */
sendenLabel=function(kurz){return sendenTeilen()||dsKonten().length?'Senden':(kurz?'Mail-App':'Mit Mail-App senden')};
var docSendenV229=docSenden;docSenden=async function(a,d){
  if(!pSend()||!pMail()||!dsKonten().length)return docSendenV229.apply(this,arguments);
  /* Rechnung, Mahnung, Kostenvoranschlag, Erste Übersicht, Zahlungseinladung und «Gezahlt» haben ihren eigenen Text und gelten danach als verschickt */
  if(d.typ==='rechnung'?a.rechnung&&docAktuell(a,'rechnung',reStufe(a.rechnung))===d:/^(kv|eu|vz|gez)$/.test(d.typ)&&docAktuell(a,d.typ,0)===d)return docMailDialog(a,d.typ);
  try{var titel=docTitel(d)||d.title||'Dokument',k=kundeOf(a),o={auftragId:a.id,kundeId:a.kundeId||null,to:mxAnA(k,mxArtDok(d.typ)),subject:titel+(a.nr&&String(titel).indexOf(a.nr)<0?' · '+a.nr:'')+(firmaName()?' · '+firmaName():''),body:sendenText(a,titel)},v=dsVorschlag(d.typ,dsKonten());
    if(v)o.from=v.adresse;if(kmDocs(a).some(function(x){return x.id===d.id}))o.anh=['doc:'+d.id];else o.dateien=[new File([await docBytes(d)],docFilename(a,d),{type:'application/pdf'})];
    kmCompose(o)}
  catch(e){console.error(e);toast('Das Dokument liess sich nicht senden.')}};
/* E-Mail-Datei (.eml) öffnet jedes Mail-Programm, nicht nur Outlook */
outlookMail=async function(o,basis){
  try{var eml=await emlBauen(o),nm=capName(String(basis||'E-Mail').replace(/\.(pdf|eml)$/i,'')+'.eml');
    if(await saveFile(nm,new Blob([eml],{type:'message/rfc822'}),'message/rfc822')){toast('E-Mail-Datei gespeichert: «'+nm+'». Öffnen, sie erscheint mit Anhang als Entwurf.');return true}}
  catch(e){console.error(e);toast('Die E-Mail-Datei liess sich nicht erstellen.')}
  return false};
/* Ansicht einer E-Mail beim Auftrag: wie sie hinausging */
function dsVersandHTML(m){var v=String(m.via||''),konto=m.konto||(rec(m.id)||{}).konto,k=null;
  if(m.kind==='ein')return '<span>Eingegangen</span>'+(m.von?' · <span class="notr">'+esc(m.von)+'</span>':'');
  if(v==='Direkt'||v==='Server'){try{k=konto?ekKonto(konto):null}catch(e){}var f=(k&&k.adresse)||(rec(m.id)||{}).from||'';return '<span>Gesendet</span>'+(f?' · <span class="notr">'+esc(f)+'</span>':'')}
  if(v==='share'||v==='Teilen')return '<span>Mit PDF an die Mail-App übergeben</span>';
  if(v==='outlook'||v==='E-Mail-Datei')return '<span>Als E-Mail-Datei gespeichert</span>';
  return '<span>Mail-App ohne Anhang geöffnet</span>'}
/* Gebühr des Kostenvoranschlags: Verglichen wird, was wirklich auf dem PDF steht. So gilt es nach dem Senden nicht als «Daten seither geändert»
   (dann hält die App die Standard-Gebühr fest), nach dem Wechsel auf «Ohne Gebühr» aber schon */
var docIsStaleV229=docIsStale;docIsStale=function(a,d){var kv=a&&a.kv,sn=d&&d.snap;
  if(!kv||!sn||d.typ!=='kv'||!sn.kv||sn.gebuehr==null||(kv.gesendetAt&&kv.gebuehr==null))return docIsStaleV229.apply(this,arguments);
  var mit=function(x,g){return Object.assign({},x,{gebuehr:g})};
  return docIsStaleV229.call(this,Object.assign({},a,{kv:mit(kv,kvGebuehrFuer(a))}),Object.assign({},d,{snap:Object.assign({},sn,{kv:mit(sn.kv,sn.gebuehr)})}))};
/* Servicegang am Handy: Luft zwischen Titel und erstem Feld */
(function(){try{var st=document.createElement('style');st.textContent='.sheet>h1+.card{margin-top:10px}';document.head.appendChild(st)}catch(e){}})();

