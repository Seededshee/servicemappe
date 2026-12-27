/* ⟪Baustein phone⟫ */

/* ===== 2.9.2: Telefonnummern für alle Länder, Antippen zum Anrufen =====
   Ländervorwahl der Firma (Einstellung, Standard +41). Schweiz: genaue Prüfung wie bisher (Handy/Festnetz, Vorwahlen).
   Andere Länder und Nummern mit +: nur die Länge wird geprüft (8 bis 15 Ziffern international). */
var TEL_CC=[['CH','41'],['DE','49'],['AT','43'],['LI','423'],['FR','33'],['IT','39'],['ES','34'],['PT','351'],['NL','31'],['BE','32'],['LU','352'],['GB','44'],['IE','353'],
  ['SE','46'],['NO','47'],['DK','45'],['FI','358'],['IS','354'],['PL','48'],['CZ','420'],['SK','421'],['HU','36'],['RO','40'],['HR','385'],['BA','387'],['RS','381'],['SI','386'],
  ['ME','382'],['MK','389'],['AL','355'],['XK','383'],['GR','30'],['TR','90'],['RU','7'],['UA','380'],['IR','98'],['IN','91'],['CN','86'],['JP','81'],['KR','82'],['VN','84'],
  ['TH','66'],['US','1'],['AU','61'],['BR','55'],['MX','52'],['AR','54'],['ZA','27'],['AE','971'],['NG','234'],['GH','233'],['KE','254'],['LY','218'],['EG','20'],['MA','212'],['DZ','213'],['TN','216'],['SA','966'],['QA','974'],['KW','965'],['BH','973'],['OM','968'],['JO','962'],['LB','961'],['IQ','964'],['SY','963'],['YE','967'],['PS','970'],['SD','249'],['MR','222'],['TW','886'],['HK','852'],['MO','853'],['PH','63'],['AF','93']];
var TEL_KEEP0={'39':1,'378':1};/* Italien und San Marino behalten die 0 */
function TELCC(){try{var s=settings();if(s&&s.telcc)return String(s.telcc)}catch(e){}return '41'}
function telCCOf(d){var best='';TEL_CC.forEach(function(x){if(d.indexOf(x[1])===0&&x[1].length>best.length)best=x[1]});return best}
function telGroup(d){var o=[];for(var i=0;i<d.length;i+=3)o.push(d.slice(i,i+3));return o.join(' ')}
function telIntFmt(d){var cc=telCCOf(d);if(cc==='41'&&d.length===11)return '+41 '+telFmt('0'+d.slice(2)).slice(1);return cc?'+'+cc+' '+telGroup(d.slice(cc.length)):'+'+telGroup(d)}
var telNatCH=telNat,telLiveCH=telLive,telCheckCH=telCheck;
telNat=function(raw){var s=String(raw||'').trim(),d=s.replace(/\D/g,''),cc=TELCC();if(!d)return '';
  var intl=/^\+/.test(s)||/^00/.test(d);if(/^00/.test(d)&&!/^\+/.test(s))d=d.slice(2);
  if(cc==='41')return telNatCH(raw);
  if(intl)return '+'+d;   if(cc==='x')return d;   if(d[0]==='0'&&!TEL_KEEP0[cc])d=d.slice(1);
  return '+'+cc+d};
telLive=function(raw){var s=String(raw||''),d=s.replace(/\D/g,'');
  if(TELCC()==='41'&&!/^\s*\+/.test(s)&&!/^00/.test(d))return telLiveCH(raw);
  if(TELCC()==='41'&&(/^\s*\+41/.test(s)||/^0041/.test(d)))return telLiveCH(raw);
  return s.replace(/[^\d+ ]/g,'').replace(/(?!^)\+/g,'').replace(/\s{2,}/g,' ')};
telCheck=function(raw){
  if(!String(raw||'').trim())return {ok:true,leer:true};
  var cc=TELCC(),n=telNat(raw);
  if(cc==='41'&&n[0]!=='+')return telCheckCH(raw);
  var d=n.replace(/\D/g,'');
  var _mn=(cc==='x'&&n[0]!=='+')?6:8;if(d.length<_mn)return {ok:false,kurz:true,fehlt:_mn-d.length,err:'Unvollständig, es '+(_mn-d.length===1?'fehlt 1 Ziffer':'fehlen '+(_mn-d.length)+' Ziffern')+'.'};
  if(d.length>15)return {ok:false,err:'Zu lang. Internationale Nummern haben höchstens 15 Ziffern.'};
  var own=cc==='x'?n[0]!=='+':telCCOf(d)===cc,s=String(raw||'').trim(),fmt;
  if(own&&!/^\+|^00/.test(s.replace(/\s/g,'')))fmt=s.replace(/[^\d ]/g,'').replace(/\s+/g,' ').trim();else fmt=/\s/.test(s)&&/^\+/.test(s)?s.replace(/[^\d+ ]/g,'').replace(/\s+/g,' ').trim():telIntFmt(d);
  return {ok:true,typ:'any',nat:n,fmt:fmt,info:own?'Telefonnummer':'Internationale Nummer'}};
telHref=function(v){var n=telNat(v);if(n[0]==='0'&&TELCC()!=='x')n='+41'+n.slice(1);return 'tel:'+n};
var telMsgV292=telMsg;
telMsg=function(f,c,final,pfx){
  if(c.leer){if(TELCC()==='41')return f==='mobil'?'Schweizer Handynummer, z. B. 079 123 45 67, oder international mit +':'Schweizer Festnetznummer, z. B. 044 123 45 67, oder international mit +';
    return 'Telefonnummer mit Vorwahl, oder international mit + und Ländervorwahl'}
  if(c.ok&&c.typ==='any')return '<span class="tel-ok">'+I.check+esc(c.info)+'</span>';
  return telMsgV292.apply(this,arguments)};
/* Antippen ruft an (öffnet die Telefon-App mit der Nummer) */
document.addEventListener('click',function(ev){var el=ev.target&&ev.target.closest&&ev.target.closest('.tel-hold');if(!el)return;
  ev.preventDefault();ev.stopPropagation();if(typeof pPhone==='function'&&!pPhone())return;var h=el.getAttribute('data-tel');if(h)window.location.href=h},true);
function telSpan(n){return n&&(typeof pPhone!=='function'||pPhone())?'<span class="tel tel-hold" role="button" tabindex="0" data-stop="1" data-tel="'+esc(telHref(n))+'" title="Antippen zum Anrufen">'+esc(n)+'</span>':esc(n||'')}
function kTelLinks(k){if(!k)return '';var t=[k.mobil?'<span>Handy</span> '+telSpan(k.mobil):'',k.festnetz?'<span>Festnetz</span> '+telSpan(k.festnetz):''].filter(Boolean).join(', ');return t||esc(k.telAlt||'')}
function telCCSelectHTML(){var cur=TELCC(),loc=uiLang()||'de',dn=null;try{dn=typeof dnRegionObj==='function'?dnRegionObj(loc):new Intl.DisplayNames([loc==='de'?'de-CH':loc],{type:'region'})}catch(e){}
  return '<label class="fld"><span class="lab">Ländervorwahl der Firma</span><select data-sprw="telcc" class="notr"'+(isAdmin()?'':' disabled')+'>'+
    TEL_CC.map(function(x){var nm=x[0];try{if(dn)nm=dn.of(x[0])}catch(e){}return '<option value="'+x[1]+'"'+(cur===x[1]&&(x[1]!=='1'||x[0]==='US')?' selected':'')+'>+'+x[1]+' · '+esc(nm)+'</option>'}).join('')+'<option value="x"'+(cur==='x'?' selected':'')+'>'+esc(landXName(loc))+'</option></select>'+
    '<span class="fhint">Gilt für Telefonnummern ohne +. Nummern mit + und Ländervorwahl gehen immer.</span></label>'}
var sprCardHTMLV292=sprCardHTML;
sprCardHTML=function(){var h=sprCardHTMLV292.apply(this,arguments);var i=h.indexOf('</select></label></div>');if(i<0)return h;var j=i+'</select></label>'.length;return h.slice(0,j)+telCCSelectHTML()+h.slice(j)};
document.addEventListener('change',function(ev){var t=ev.target;if(!t||!t.dataset||t.dataset.sprw!=='telcc'||!isAdmin())return;var s=settings();s.telcc=t.value;saveSettings(s);toast(t.value==='x'?'Gespeichert':'Ländervorwahl: +'+t.value)});

