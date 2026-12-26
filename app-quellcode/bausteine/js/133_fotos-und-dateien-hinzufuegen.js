/* ⟪Baustein dateien233⟫ */
/* ===== 2.33: Fotos und Dateien hinzufügen =====
   Fotos neuer Handys sind oft grösser als 8 MB. Bisher hiess es dann «Datei zu gross», obwohl die App jedes Foto sowieso verkleinert.
   Jetzt zählt die Grösse nur noch bei PDFs (bis 25 MB). Durchsichtige Bilder bekommen einen weissen statt schwarzen Grund,
   und bei Fotos im Format HEIC (iPhone) sagt die App, was zu tun ist. */
var DA_PDF=25*1048576,DA_WARN=10*1048576;
async function daHeic(f){try{if(/\.(heic|heif)$/i.test(f.name||'')||/hei[cf]/i.test(f.type||''))return true;var u=new Uint8Array(await f.slice(4,12).arrayBuffer());return /^ftyp(hei|hev|mif|msf)/.test(String.fromCharCode.apply(null,u))}catch(e){return false}}
/* Foto verkleinert als JPG (längere Seite höchstens max Punkte) */
async function daBild(f,max,q){var u=URL.createObjectURL(f);try{var m=await new Promise(function(res,rej){var i=new Image();i.onload=function(){res(i)};i.onerror=function(){rej(new Error('bild'))};i.src=u}),W=m.naturalWidth||m.width,H=m.naturalHeight||m.height;if(!W||!H)throw new Error('bild');
    var s=Math.min(1,(max||1600)/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(W*s));c.height=Math.max(1,Math.round(H*s));var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(m,0,0,c.width,c.height);
    var d=c.toDataURL('image/jpeg',q||.72);c.width=c.height=0;if(d.length<200)throw new Error('bild');return d}finally{URL.revokeObjectURL(u)}}
/* Datei für einen Auftrag lesen: {d: Inhalt, t: Art}; geht es nicht, sagt die App warum und liefert null */
async function daLesen(f,max,q){var pdf=/pdf/i.test(f.type||'')||(!/^image\//.test(f.type||'')&&/\.pdf$/i.test(f.name||''));
  if(pdf){if(f.size>DA_PDF){toast('PDF zu gross (max. 25 MB)');return null}
    var nm=f.name||'PDF';if(f.size>DA_WARN&&!window.confirm(nm+' ist '+kdGroesse(f.size)+' gross. Der Abgleich dauert damit länger. Trotzdem hochladen?'))return null;
    try{return {d:'data:application/pdf;base64,'+b64e(new Uint8Array(await f.arrayBuffer())),t:'application/pdf'}}catch(e){toast('Datei konnte nicht gelesen werden');return null}}
  try{return {d:await daBild(f,max,q),t:'image/jpeg'}}catch(e){toast(await daHeic(f)?'Dieses Foto ist im Format HEIC, das kann die App nicht lesen. Bitte als JPG speichern oder schicken lassen.':'Datei konnte nicht gelesen werden');return null}}
vkDatei=function(f,cb){if(!f)return;daLesen(f,1600,.82).then(function(r){if(r)cb({n:f.name||(r.t==='image/jpeg'?'Quittung.jpg':'Quittung'),t:r.t,d:r.d})})};
/* Textdateien (CSV, Listen, Kontoauszüge): Zeichensatz erkennen. Bisher blieben bei wenigen Umlauten «M?ller» und «Z?rich» stehen,
   und «Unicode-Text» aus Excel war gar nicht lesbar. Ist es kein gültiges UTF-8, gilt der Windows-Zeichensatz der gewählten Sprache. */
var DA_CP={cs:'windows-1250',pl:'windows-1250',sk:'windows-1250',sl:'windows-1250',hr:'windows-1250',ru:'windows-1251',mk:'windows-1251',tr:'windows-1254',ar:'windows-1256',fa:'windows-1256',ja:'shift_jis',zh:'big5',th:'windows-874'};
sbDecode=function(u8){var n=Math.min(u8.length,4000),g=0,u=0,cs='';for(var i=0;i<n;i++)if(!u8[i]){if(i%2)u++;else g++}
  if(u8[0]===0xFF&&u8[1]===0xFE)cs='utf-16le';else if(u8[0]===0xFE&&u8[1]===0xFF)cs='utf-16be';else if(u>n*.2&&g<n*.02)cs='utf-16le';else if(g>n*.2&&u<n*.02)cs='utf-16be';
  if(cs)return new TextDecoder(cs).decode(u8).replace(/^\uFEFF/,'');
  try{return new TextDecoder('utf-8',{fatal:true}).decode(u8).replace(/^\uFEFF/,'')}catch(e){}
  var m=/^<\?xml[^>]*encoding=["']([\w-]+)["']/i.exec(String.fromCharCode.apply(null,u8.subarray(0,200)));if(m&&!/^utf-?8$/i.test(m[1]))try{return new TextDecoder(m[1]).decode(u8)}catch(e){}
  var l='';try{l=uiLang()||''}catch(e){}try{return new TextDecoder(DA_CP[l]||'windows-1252').decode(u8)}catch(e){return new TextDecoder('windows-1252').decode(u8)}};

