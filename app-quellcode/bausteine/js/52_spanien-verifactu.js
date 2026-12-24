/* ⟪Baustein vf⟫ */
/* ===== 2.10.0: Spanien – Verifactu (Registros de facturación) =====
   Erzeugt pro Rechnung einen Datensatz «RegistroAlta» bzw. «RegistroAnulacion» nach dem Schema der AEAT (SuministroLR, Version 1.0)
   mit Hash-Kette (Huella, SHA-256). Die Datei wird nach dem Erzeugen wieder eingelesen, der Hash nachgerechnet und die Beträge
   verglichen; nur ein stimmiger Datensatz wird gespeichert und in die Kette aufgenommen.
   Die Übermittlung an die AEAT macht die App nicht (Zertifikat und Webservice nötig). Die App ist nicht als Verifactu-Software
   zertifiziert (keine Declaración responsable). */
var VF={dlg:null};
var VF_NS1='https://www2.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/es/aeat/tike/cont/ws/SuministroInformacion.xsd';
var VF_NS0='https://www2.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/es/aeat/tike/cont/ws/SuministroLR.xsd';
function vfOn(){try{return LAND()==='ES'}catch(e){return false}}
function vfSt(){var st=settings();return st.vf&&typeof st.vf==='object'?st.vf:{}}
function vfUp(s){return String(s||'').toUpperCase().replace(/[\s.\-\/]/g,'')}
/* NIF prüfen: DNI (8 Ziffern + Buchstabe), NIE (X/Y/Z + 7 Ziffern + Buchstabe), CIF (Buchstabe + 7 Ziffern + Kontrollzeichen) */
function vfNifOk(n){n=vfUp(n).replace(/^ES/,'');var L='TRWAGMYFPDXBNJZSQVHLCKE';
  if(/^\d{8}[A-Z]$/.test(n))return L[+n.slice(0,8)%23]===n[8];
  if(/^[KLM]\d{7}[A-Z]$/.test(n))return L[+n.slice(1,8)%23]===n[8];
  if(/^[XYZ]\d{7}[A-Z]$/.test(n))return L[+(('XYZ'.indexOf(n[0]))+n.slice(1,8))%23]===n[8];
  if(/^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(n)){var s=0;for(var i=1;i<8;i++){var d=+n[i];if(i%2){d*=2;d=Math.floor(d/10)+d%10}s+=d}
    var c=(10-s%10)%10,ch='JABCDEFGHI'[c],k=n[8];
    if('PQRSNW'.indexOf(n[0])>=0)return k===ch;if('ABEH'.indexOf(n[0])>=0)return k===String(c);return k===ch||k===String(c)}
  return false}
function vfNif(){var f=vfSt(),u=vfUp(f.nif||'');if(!u){var x=vfUp(settings().uid||'').replace(/(MWST|TVA|IVA|VAT)$/,'');if(vfNifOk(x))u=x}return u.replace(/^ES/,'')}
function vfKd(k){return k&&k.vf&&typeof k.vf==='object'?k.vf:{}}
function vfLat(s,max){s=String(s==null?'':s).replace(/[\r\n\t]+/g,' ').replace(/\s+/g,' ').trim();return max&&s.length>max?s.slice(0,max):s}
function vfA(n){return (Math.round((+n||0)*100)/100).toFixed(2)}
function vfFecha(iso){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||'');return m?m[3]+'-'+m[2]+'-'+m[1]:''}
function vfTs(ms){var d=new Date(ms||Date.now()),p=function(x){return ('0'+x).slice(-2)},o=-d.getTimezoneOffset(),s=o>=0?'+':'-';o=Math.abs(o);
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds())+s+p(Math.floor(o/60))+':'+p(o%60)}
async function vfHash(s){return String(await sbSha(s)||'').toUpperCase()}
function vfStrAlta(o){return 'IDEmisorFactura='+o.nif+'&NumSerieFactura='+o.nr+'&FechaExpedicionFactura='+o.fecha+'&TipoFactura='+o.tipo+'&CuotaTotal='+o.cuota+'&ImporteTotal='+o.importe+'&Huella='+(o.prev||'')+'&FechaHoraHusoGenRegistro='+o.ts}
function vfStrAnul(o){return 'IDEmisorFacturaAnulada='+o.nif+'&NumSerieFacturaAnulada='+o.nr+'&FechaExpedicionFacturaAnulada='+o.fecha+'&Huella='+(o.prev||'')+'&FechaHoraHusoGenRegistro='+o.ts}
/* Kette: letzter Datensatz über alle Rechnungen */
function vfAlle(){var L=[];try{recs('auftrag').forEach(function(a){var re=a.rechnung;if(re&&Array.isArray(re.vf))re.vf.forEach(function(x){L.push(x)})})}catch(e){}return L.sort(function(a,b){return (a.at||0)-(b.at||0)})}
function vfLetzter(){var L=vfAlle();return L.length?L[L.length-1]:null}
function vfStand(re,nr){var L=(re&&Array.isArray(re.vf)?re.vf:[]).filter(function(x){return x.nr===nr});return L.length?L[L.length-1]:null}
/* Was fehlt noch? */
function vfFehlt(a){var out={firma:[],kunde:[]};if(!vfNifOk(vfNif()))out.firma.push('NIF der Firma');return out}
/* Datensatz bauen */
function vfDaten(a,part){var re=ensureRechnung(a),k=kundeOf(a),kd=vfKd(k),cur=sbCur(),rate=mwRate();
  var re2={};for(var key in re)re2[key]=re[key];re2.positionen=part.pos;var t=totals(re2);
  var excl=r2(t.nettoTotal),vat=r2(t.mwstTotal),incl=r2(excl+vat);
  var grp=(t.mix&&t.mix.length?t.mix:[{rate:t.rate!=null?t.rate:rate,netto:t.nettoTotal,mwstTotal:t.mwstTotal}]).map(function(g){return {rate:+g.rate||0,base:r2(g.netto),cuota:r2(g.mwstTotal)}});
  /* Rundungsdifferenz der Gruppen auf die grösste Gruppe legen, damit Basis + Steuer = Total */
  var sb=r2(grp.reduce(function(s,g){return s+g.base},0)),sc=r2(grp.reduce(function(s,g){return s+g.cuota},0));
  if(grp.length){var big=grp.slice().sort(function(x,y){return y.base-x.base})[0];big.base=r2(big.base+excl-sb);big.cuota=r2(big.cuota+vat-sc)}
  var pais=String(kd.pais||'ES').toUpperCase(),nifK=vfUp(kd.nif||'').replace(/^ES/,''),warn=[];
  var tipo=(pais==='ES'&&vfNifOk(nifK))||(pais!=='ES'&&nifK)?'F1':'F2';
  if(tipo==='F2'&&incl>400)warn.push('Ohne NIF des Kunden ist nur eine vereinfachte Rechnung (F2) bis EUR 400 möglich. Bitte NIF des Kunden eintragen.');
  if(cur!=='EUR')warn.push('Für Verifactu ist EUR üblich · Firmenwährung: '+cur);
  if(grp.some(function(g){return !(g.rate>0)}))warn.push('Position ohne MWST: als «N1» (nicht steuerbar) gemeldet. Bitte mit dem Gestor prüfen.');
  return {nif:vfNif(),nr:vfLat(part.nr,60),fecha:vfFecha(re.datum||todayISO()),tipo:tipo,cuota:vfA(vat),importe:vfA(incl),excl:excl,grp:grp,pais:pais,nifK:nifK,nombreK:k?vfLat(k.firma||kShort(k),120):'',warn:warn}}
function vfSistema(){var st=settings();var X=function(t,v){return '<sum1:'+t+'>'+sbX(v)+'</sum1:'+t+'>'};
  return '<sum1:SistemaInformatico>'+X('NombreRazon',vfLat(st.firma||firmaName(),120))+X('NIF',vfNif())+X('NombreSistemaInformatico','Davids APP')+X('IdSistemaInformatico','DA')+
    X('Version',String(typeof APP_VERSION!=='undefined'?APP_VERSION:'2').slice(0,50))+X('NumeroInstalacion','1')+X('TipoUsoPosibleSoloVerifactu','N')+X('TipoUsoPosibleMultiOT','N')+X('IndicadorMultiplesOT','N')+'</sum1:SistemaInformatico>'}
function vfEnc(prev){var X=function(t,v){return '<sum1:'+t+'>'+sbX(v)+'</sum1:'+t+'>'};
  return '<sum1:Encadenamiento>'+(prev?'<sum1:RegistroAnterior>'+X('IDEmisorFactura',prev.nif)+X('NumSerieFactura',prev.nr)+X('FechaExpedicionFactura',prev.fecha)+X('Huella',prev.huella)+'</sum1:RegistroAnterior>':X('PrimerRegistro','S'))+'</sum1:Encadenamiento>'}
function vfKopf(){var st=settings();return '<?xml version="1.0" encoding="UTF-8"?>\n<sum:RegFactuSistemaFacturacion xmlns:sum="'+VF_NS0+'" xmlns:sum1="'+VF_NS1+'">'+
  '<sum:Cabecera><sum1:ObligadoEmision><sum1:NombreRazon>'+sbX(vfLat(vfSt().nombre||st.firma||firmaName(),120))+'</sum1:NombreRazon><sum1:NIF>'+sbX(vfNif())+'</sum1:NIF></sum1:ObligadoEmision></sum:Cabecera>'}
function vfXmlAlta(d,prev,ts,huella){var st=settings(),X=function(t,v){return '<sum1:'+t+'>'+sbX(v)+'</sum1:'+t+'>'};
  var dest='';if(d.tipo==='F1')dest='<sum1:Destinatarios><sum1:IDDestinatario>'+X('NombreRazon',d.nombreK||'-')+(d.pais==='ES'?X('NIF',d.nifK):'<sum1:IDOtro>'+X('CodigoPais',d.pais)+X('IDType','02')+X('ID',d.nifK)+'</sum1:IDOtro>')+'</sum1:IDDestinatario></sum1:Destinatarios>';
  var des='<sum1:Desglose>'+d.grp.map(function(g){var z=!(g.rate>0);return '<sum1:DetalleDesglose>'+X('Impuesto','01')+X('ClaveRegimen','01')+X('CalificacionOperacion',z?'N1':'S1')+(z?'':X('TipoImpositivo',vfA(g.rate)))+X('BaseImponibleOimporteNoSujeto',vfA(g.base))+(z?'':X('CuotaRepercutida',vfA(g.cuota)))+'</sum1:DetalleDesglose>'}).join('')+'</sum1:Desglose>';
  return vfKopf()+'<sum:RegistroFactura><sum1:RegistroAlta>'+X('IDVersion','1.0')+'<sum1:IDFactura>'+X('IDEmisorFactura',d.nif)+X('NumSerieFactura',d.nr)+X('FechaExpedicionFactura',d.fecha)+'</sum1:IDFactura>'+
    X('NombreRazonEmisor',vfLat(vfSt().nombre||st.firma||firmaName(),120))+X('TipoFactura',d.tipo)+X('DescripcionOperacion',vfLat('Factura '+d.nr,500))+dest+des+X('CuotaTotal',d.cuota)+X('ImporteTotal',d.importe)+
    vfEnc(prev)+vfSistema()+X('FechaHoraHusoGenRegistro',ts)+X('TipoHuella','01')+X('Huella',huella)+'</sum1:RegistroAlta></sum:RegistroFactura></sum:RegFactuSistemaFacturacion>'}
function vfXmlAnul(d,prev,ts,huella){var X=function(t,v){return '<sum1:'+t+'>'+sbX(v)+'</sum1:'+t+'>'};
  return vfKopf()+'<sum:RegistroFactura><sum1:RegistroAnulacion>'+X('IDVersion','1.0')+'<sum1:IDFactura>'+X('IDEmisorFacturaAnulada',d.nif)+X('NumSerieFacturaAnulada',d.nr)+X('FechaExpedicionFacturaAnulada',d.fecha)+'</sum1:IDFactura>'+
    vfEnc(prev)+vfSistema()+X('FechaHoraHusoGenRegistro',ts)+X('TipoHuella','01')+X('Huella',huella)+'</sum1:RegistroAnulacion></sum:RegistroFactura></sum:RegFactuSistemaFacturacion>'}
/* wieder einlesen, Hash nachrechnen, Beträge vergleichen */
async function vfPruefe(xml,soll,anul){var f=[],doc;
  try{doc=new DOMParser().parseFromString(xml,'application/xml')}catch(e){return {ok:false,fehler:['Die Datei liess sich nicht wieder einlesen.']}}
  if(!doc||doc.getElementsByTagName('parsererror').length)return {ok:false,fehler:['Die erzeugte Datei ist kein gültiges XML.']};
  var R=doc.documentElement;if(!R||R.localName!=='RegFactuSistemaFacturacion')return {ok:false,fehler:['Die erzeugte Datei ist kein Verifactu-Datensatz.']};
  var RF=sbKids(R,'RegistroFactura')[0],G=RF?sbKids(RF,anul?'RegistroAnulacion':'RegistroAlta')[0]:null;if(!G)return {ok:false,fehler:['Datensatz fehlt.']};
  var id=sbKids(G,'IDFactura')[0],sfx=anul?'Anulada':'';
  var o={nif:sbTxt(id,['IDEmisorFactura'+sfx]),nr:sbTxt(id,['NumSerieFactura'+sfx]),fecha:sbTxt(id,['FechaExpedicionFactura'+sfx]),ts:sbTxt(G,['FechaHoraHusoGenRegistro'])};
  var enc=sbKids(G,'Encadenamiento')[0];o.prev=enc?sbTxt(enc,['RegistroAnterior','Huella']):'';
  if(enc&&!o.prev&&sbTxt(enc,['PrimerRegistro'])!=='S')f.push('Verkettung fehlt.');
  if(!vfNifOk(o.nif))f.push('NIF der Firma ist ungültig.');
  if(o.nr!==soll.nr)f.push('Rechnungsnummer stimmt nicht.');
  if(!/^\d{2}-\d{2}-\d{4}$/.test(o.fecha)||o.fecha!==soll.fecha)f.push('Rechnungsdatum stimmt nicht.');
  if(o.prev!==(soll.prev||''))f.push('Verkettung stimmt nicht mit dem letzten Datensatz überein.');
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/.test(o.ts))f.push('Zeitstempel hat das falsche Format.');
  var hu=sbTxt(G,['Huella']),calc;
  if(anul)calc=await vfHash(vfStrAnul(o));
  else{o.tipo=sbTxt(G,['TipoFactura']);o.cuota=sbTxt(G,['CuotaTotal']);o.importe=sbTxt(G,['ImporteTotal']);calc=await vfHash(vfStrAlta(o));
    if(o.tipo!==soll.tipo)f.push('Rechnungsart stimmt nicht.');
    var eq=function(a,b){return Math.abs((+a||0)-(+b||0))<0.005};
    if(!eq(o.cuota,soll.cuota)||!eq(o.importe,soll.importe))f.push('Die Beträge weichen von der Rechnung in der App ab.');
    var des=sbKids(G,'Desglose')[0],D=des?sbKids(des,'DetalleDesglose'):[],b=0,c=0;
    D.forEach(function(x){var tb=sbNum(x,['BaseImponibleOimporteNoSujeto']),tc=sbNum(x,['CuotaRepercutida']),tr=sbNum(x,['TipoImpositivo']);b+=tb;c+=tc;if(tr>0&&Math.abs(tb*tr/100-tc)>0.05)f.push('MWST zum Satz '+rateTxt(tr)+' % stimmt nicht.')});
    if(!D.length)f.push('Aufteilung nach MWST-Satz fehlt.');
    if(!eq(c,o.cuota))f.push('MWST stimmt nicht.');if(!eq(b+c,o.importe))f.push('Gesamtbetrag stimmt nicht.');
    if(o.tipo==='F1'&&!sbKids(G,'Destinatarios').length)f.push('Empfänger fehlt.')}
  if(!hu||hu!==calc)f.push('Der Hash (Huella) stimmt nicht.');
  return {ok:!f.length,fehler:f.filter(function(x,i,a){return a.indexOf(x)===i}),huella:hu}}
/* speichern: Alta oder Anulación für alle Teile der Rechnung */
async function vfSpeichern(aid,anul){if(!isAdmin()){toast('Nur für den Admin');return}
  var a=rec(aid);if(!a||!a.rechnung){toast('Rechnung nicht gefunden');return}
  var fe=vfFehlt(a);if(fe.firma.length){vfDialog(aid,fe);return}
  var parts;try{parts=sbParts(a)}catch(e){toast('Rechnung nicht lesbar');return}
  var re=a.rechnung,done=[],warn=[];
  for(var i=0;i<parts.length;i++){var p=parts[i],last=vfStand(re,p.nr);
    if(!anul&&last&&last.typ==='alta'){warn.push('Für '+p.nr+' gibt es schon einen Datensatz. Zum Ändern zuerst stornieren (Anulación).');continue}
    if(anul&&!(last&&last.typ==='alta')){warn.push('Für '+p.nr+' gibt es keinen Datensatz zum Stornieren.');continue}
    var d=vfDaten(a,p),prev=vfLetzter(),ts=vfTs(),o={nif:d.nif,nr:d.nr,fecha:d.fecha,tipo:d.tipo,cuota:d.cuota,importe:d.importe,prev:prev?prev.huella:'',ts:ts};
    if(anul&&last){o.fecha=last.fecha;d.fecha=last.fecha}
    var hu=await vfHash(anul?vfStrAnul(o):vfStrAlta(o));if(!hu){SB.msg={err:'SHA-256 ist in diesem Browser nicht verfügbar.'};stay();return}
    var xml=anul?vfXmlAnul(d,prev,ts,hu):vfXmlAlta(d,prev,ts,hu);
    var chk=await vfPruefe(xml,{nr:d.nr,fecha:d.fecha,tipo:d.tipo,cuota:d.cuota,importe:d.importe,prev:o.prev},anul);
    if(!chk.ok){SB.msg={err:'Prüfung nach dem Erzeugen fehlgeschlagen, nichts gespeichert · '+chk.fehler.join(' · ')};audit('Verifactu '+p.nr+': Prüfung fehlgeschlagen');stay();return}
    var datei='VF_'+d.nif+'_'+d.nr.replace(/[^\w.-]+/g,'_')+(anul?'_ANUL':'')+'_'+ts.slice(0,19).replace(/[-:T]/g,'')+'.xml';
    var ok=await saveFile(datei,xml,'application/xml');if(!ok){SB.msg={err:'Nicht gespeichert: '+datei};stay();return}
    var e={typ:anul?'anul':'alta',nif:d.nif,nr:d.nr,fecha:d.fecha,tipo:d.tipo,importe:d.importe,huella:hu,prev:o.prev,ts:ts,at:Date.now(),datei:datei};
    re.vf=(Array.isArray(re.vf)?re.vf:[]).concat([e]);done.push(e);if(!anul)warn=warn.concat(d.warn);
    logEvent(a,'Verifactu '+(anul?'Anulación':'Alta')+' gespeichert: '+datei+' · Huella '+hu.slice(0,16))}
  if(done.length){touch(a,{now:true,meta:true});audit('Verifactu-Datensatz gespeichert: '+done.map(function(d){return d.nr+(d.typ==='anul'?' (Anulación)':'')}).join(', '))}
  SB.msg=done.length?{ok:'Gespeichert und geprüft: '+done.map(function(d){return d.datei}).join(', ')+'.',
      warn:['Die App übermittelt nicht an die AEAT. Datei an deinen Gestor oder an eine zugelassene Übermittlungs-Software geben.'].concat(warn.filter(function(x,i,arr){return arr.indexOf(x)===i}))}
    :{err:warn.join(' ')||'Nichts gespeichert.'};
  stay()}
/* ---------- Dialog: NIF der Firma und des Kunden ---------- */
function vfDialog(aid,fe){var a=rec(aid),k=a&&kundeOf(a),kd=vfKd(k),f=vfSt(),st=settings();fe=fe||vfFehlt(a);VF.dlg=aid;
  var inp=function(id,lab,val,hint){return '<label class="fld"><span class="lab">'+esc(lab)+'</span><input id="'+id+'" class="notr" value="'+esc(val||'')+'" autocomplete="off">'+(hint?'<span class="fhint">'+esc(hint)+'</span>':'')+'</label>'};
  var h='<h2>Angaben für Verifactu</h2>'+(fe.firma.length?'<p class="hint" style="color:var(--warn)">'+esc('Noch offen · '+fe.firma.join(' · '))+'</p>':'')+
    '<h3 class="sbh">Firma</h3>'+inp('vfNif','NIF der Firma',f.nif||vfNif(),'DNI, NIE oder CIF, ohne ES.')+inp('vfNombre','Name oder Firma (wie beim Finanzamt)',f.nombre||st.firma||'','')+
    '<label style="display:flex;align-items:center;gap:8px;margin:6px 0"><input type="checkbox" id="vfQr"'+(f.qr?' checked':'')+'> QR-Code auf der Rechnung drucken</label>'+
    '<p class="hint" style="margin:2px 0 8px">'+esc('Nur einschalten, wenn die Datensätze über einen zugelassenen Dienst an die AEAT gehen. Sonst führt der QR-Code ins Leere.')+'</p>'+
    (k?'<h3 class="sbh">Kunde · '+esc(kShort(k))+'</h3>'+inp('vfKNif','NIF des Kunden',kd.nif||'','Leer lassen bei Privatpersonen (vereinfachte Rechnung bis EUR 400).')+
      '<label class="fld"><span class="lab">Land des Kunden</span><input id="vfKPais" class="notr" value="'+esc(kd.pais||'ES')+'" maxlength="2"><span class="fhint">'+esc('2 Buchstaben, z. B. ES. Ausland: Steuernummer (USt-IdNr.) eintragen.')+'</span></label>':'<p class="hint">Der Rechnung ist kein Kunde zugeordnet.</p>')+
    '<p class="hint" id="vfErr" role="alert" style="color:var(--warn)"></p><div class="foot"><button class="btn" data-act="dlg-close">Abbrechen</button><button class="btn primary" data-act="vf-save">Speichern und Datensatz erzeugen</button></div>';
  openDialog(h,{wide:true})}
function vfDialogSave(){var aid=VF.dlg,a=rec(aid);if(!a)return closeDialog();var k=kundeOf(a),g=function(id){var e=document.getElementById(id);return e?String(e.value||'').trim():''},err=[];
  var nif=vfUp(g('vfNif')).replace(/^ES/,'');if(!vfNifOk(nif))err.push('NIF der Firma ist ungültig (Prüfzeichen).');
  var kd=null;if(k){kd={nif:vfUp(g('vfKNif')),pais:(g('vfKPais')||'ES').toUpperCase()};if(!/^[A-Z]{2}$/.test(kd.pais))err.push('Land des Kunden: 2 Buchstaben, z. B. ES.');
    if(kd.pais==='ES'&&kd.nif&&!vfNifOk(kd.nif))err.push('NIF des Kunden ist ungültig (Prüfzeichen).')}
  var el=document.getElementById('vfErr');if(err.length){if(el)el.textContent=err.join(' · ');return}
  var qr=document.getElementById('vfQr');var st=settings();st.vf={nif:nif,nombre:g('vfNombre'),qr:!!(qr&&qr.checked)};saveSettings(st);settings();
  if(k&&kd){k.vf=kd;touch(k,{now:true});audit('Verifactu-Angaben gespeichert: '+kShort(k))}
  closeDialog();vfSpeichern(aid,false)}
/* ---------- QR-Code auf der Rechnung (freiwillig) ---------- */
function vfQrUrl(e){return 'https://www2.agenciatributaria.gob.es/wlpl/TIKE-CONT/ValidarQR?nif='+encodeURIComponent(e.nif)+'&numserie='+encodeURIComponent(e.nr)+'&fecha='+encodeURIComponent(e.fecha)+'&importe='+encodeURIComponent(e.importe)}
var buildRechnungPdfV2100=buildRechnungPdf;
buildRechnungPdf=async function(snap){var bytes=await buildRechnungPdfV2100.apply(this,arguments);
  try{if(!vfOn()||!vfSt().qr||!snap||!snap.rechnung||!window.PDFLib||!window.qrcode)return bytes;
    var re=snap.rechnung,e=null;recs('auftrag').forEach(function(a){if(!e&&a.rechnung&&Array.isArray(a.rechnung.vf)){var x=vfStand(a.rechnung,re.nr);if(x&&x.typ==='alta')e=x}});if(!e)return bytes;
    var doc=await PDFLib.PDFDocument.load(bytes),pi=snap.keinBrief?0:1,pg=doc.getPages()[Math.min(pi,doc.getPageCount()-1)],W=pg.getWidth(),H=pg.getHeight();
    var q=qrcode(0,'M');q.addData(vfQrUrl(e));q.make();var n=q.getModuleCount(),size=20*72/25.4,cs=size/n,x0=W-40-size,y0=H-14-size;
    pg.drawRectangle({x:x0-3,y:y0-12,width:size+6,height:size+15,color:PDFLib.rgb(1,1,1)});
    for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))pg.drawRectangle({x:x0+c*cs,y:y0+(n-1-r)*cs,width:cs+.05,height:cs+.05,color:PDFLib.rgb(0,0,0)});
    var fo=await doc.embedFont(PDFLib.StandardFonts.Helvetica),tx='QR tributario (AEAT)';pg.drawText(tx,{x:x0+size/2-fo.widthOfTextAtSize(tx,6)/2,y:y0-9,size:6,font:fo,color:PDFLib.rgb(.3,.3,.3)});
    return await doc.save()}catch(err){return bytes}};
/* ---------- Karte ergänzen ---------- */
var sbCardHTMLV2100=sbCardHTML;
sbCardHTML=function(){var h=sbCardHTMLV2100.apply(this,arguments);if(!h||!vfOn())return h;
  var n=vfAlle().length,l=vfLetzter();
  var btn='<p class="hint" style="margin:0 0 6px">'+esc('Spanien: Verifactu-Datensätze mit Hash-Kette erzeugen. Die Übermittlung an die AEAT macht die App nicht.')+
      qh('Pro Rechnung ein Datensatz «RegistroAlta» (XML nach Schema der AEAT), verkettet über den Hash (SHA-256) des vorherigen Datensatzes. Nach dem Erzeugen wird die Datei wieder eingelesen, der Hash nachgerechnet und die Beträge verglichen; nur ein stimmiger Datensatz wird gespeichert. Korrektur: Datensatz stornieren (Anulación) und neu erzeugen. Datensätze immer auf demselben Gerät erzeugen. Die App ist nicht als Verifactu-Software zertifiziert; die Übermittlung braucht ein Zertifikat und eine zugelassene Software oder deinen Gestor.')+'</p>'+
    '<div class="actions"><button class="btn primary" data-act="sb-vf">'+(I.download||'')+'Verifactu-Datensatz (XML) erzeugen</button><button class="btn ghost" data-act="sb-vf-dlg">Angaben für Verifactu</button><button class="btn ghost" data-act="sb-vf-anul">Datensatz stornieren (Anulación)</button></div>'+
    '<p class="hint" style="margin:4px 0 8px">'+esc(n?('Kette: '+n+' Datensätze · zuletzt '+l.nr+' · Huella '+String(l.huella).slice(0,12)+'…'):'Kette: noch kein Datensatz')+'</p>';
  return h.replace('<div class="actions"><button class="btn" data-act="sb-ubl">',btn+'<div class="actions"><button class="btn" data-act="sb-ubl">')};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="sb-vf"],[data-act="sb-vf-dlg"],[data-act="sb-vf-anul"],[data-act="vf-save"]');if(!b)return;var act=b.getAttribute('data-act');ev.preventDefault();
  if(act==='vf-save'){vfDialogSave();return}
  var s=document.getElementById('sbRe');if(!s||!s.value)return;
  if(act==='sb-vf')vfSpeichern(s.value,false);else if(act==='sb-vf-dlg')vfDialog(s.value);
  else confirmDialog('Datensatz stornieren?','Erzeugt einen Datensatz «RegistroAnulacion» für diese Rechnung. Danach kann ein neuer Datensatz erzeugt werden.','Stornieren',function(){vfSpeichern(s.value,true)})},true);

