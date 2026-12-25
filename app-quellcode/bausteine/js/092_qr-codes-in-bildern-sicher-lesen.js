/* ⟪Baustein qrlesen228⟫ */
/* ===== 2.28: QR-Codes in Bildern sicher lesen =====
   Fotos sind schief, unscharf, verrauscht oder im Schatten. jsQR findet darin nur selten einen Code; zxing-cpp (WebAssembly,
   Bibliothek zxing-wasm) liest fast alle, auch mehrere auf einem Bild, und in Millisekunden. Entpackt wird sie beim ersten Bild.
   Reihenfolge: zxing, dann der Codeleser des Geräts, zuletzt jsQR (falls WebAssembly fehlt). */
var ZX={p:null,laden:function(){if(ZX.p)return ZX.p;ZX.p=(async function(){if(typeof WebAssembly==='undefined')throw new Error('WebAssembly fehlt');
    var auf=function(id){var e=document.getElementById(id);if(!e)throw new Error(id+' fehlt');return uiInflate(b64d(e.textContent.trim()))};
    var M=new Function(new TextDecoder().decode(auf('zxingJs'))+'\n;return ZXingWASM')(),w=auf('zxingWasm');await M.prepareZXingModule({overrides:{wasmBinary:w.buffer.slice(w.byteOffset,w.byteOffset+w.byteLength)},fireImmediately:true});return M})();
  ZX.p.catch(function(e){console.warn('QR-Leser',e);ZX.p=null});return ZX.p}};
function qrFlaeche(q,max,cv){var W=q.width,H=q.height,f=Math.min(1,max/Math.max(W,H));cv.width=Math.max(1,Math.round(W*f));cv.height=Math.max(1,Math.round(H*f));var cx=cv.getContext('2d',{willReadFrequently:true});cx.imageSmoothingQuality='high';cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(q,0,0,cv.width,cv.height);return cx.getImageData(0,0,cv.width,cv.height)}
/* Alle QR-Codes eines Bildes als Texte; gut(text) sagt, ob der gesuchte dabei ist (dann wird nicht weiter gesucht) */
async function qrCodes(q,gut){var cv=document.createElement('canvas'),aus=[],da=function(t){if(t&&aus.indexOf(t)<0)aus.push(t)},fertig=function(){return gut?aus.some(gut):aus.length>0},gr=Math.max(q.width,q.height),i;
  try{var M=await ZX.laden(),S=[1600,2600,4200].filter(function(s,n){return !n||gr>[1600,2600][n-1]});
    for(i=0;i<S.length&&!fertig();i++){var r=await M.readBarcodes(qrFlaeche(q,S[i],cv),{formats:['QRCode'],tryHarder:true,maxNumberOfSymbols:12});r.forEach(function(x){if(x.isValid!==false)da(x.text)})}}
  catch(e){}
  if(!fertig())try{if('BarcodeDetector' in window){var fm=await BarcodeDetector.getSupportedFormats();if(fm.indexOf('qr_code')>=0)(await new BarcodeDetector({formats:['qr_code']}).detect(q)).forEach(function(x){da(x.rawValue)})}}catch(e){}
  if(!fertig()&&!ZX.p&&window.jsQR)for(i=0;i<3&&!fertig();i++){await new Promise(function(z){setTimeout(z,0)});var im=qrFlaeche(q,[1400,900,2200][i],cv),c=jsQR(im.data,im.width,im.height,{inversionAttempts:'attemptBoth'});if(c)da(c.data)}
  return aus}

