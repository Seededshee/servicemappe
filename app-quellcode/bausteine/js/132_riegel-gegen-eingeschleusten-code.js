/* ⟪Baustein schutz233⟫ */
/* ===== 2.33: Riegel gegen eingeschleusten Code =====
   E-Mails, Bestellungen aus dem Shop, Anfragen von der Webseite, Importe und Nachrichten bringen fremden Text in die App. Die App zeigt ihn als Text.
   Dieser Riegel ist die zweite Tür dahinter: Sobald die App gestartet ist, führt der Browser nur noch aus, was die App selber mitgebracht hat (und die
   Programmteile von Briefanger, an ihren Prüfsummen erkannt). Fremder Code in Attributen oder Skripten bliebe wirkungslos.
   «unsafe-eval» brauchen Texterkennung und Codeleser (WebAssembly in älteren Browsern); «blob:» braucht der PDF-Betrachter. */
var SCHUTZ_BREO="'sha256-QMUAhN1INx0gIvedY4qbWkzDxoBuZYpbjUFJtOgCv6A=' 'sha256-HgNe78QuXfBgQEX2kNdXiUv4reU3odq/Yo7nPOFw7zs=' 'sha256-Wsya+3tgKYamL3nkaVbN5xcW0BmBb0S3s/kwOci2s0U=' 'sha256-Ycw03gsjgxHBf7DgIPIyTVCXddaf+VC162abF6xVKbs=' 'sha256-R4HMVS1xw/L83VPUDsHhNdzoZzoxFZQtzPrSwfY5mJk='";
(function(){
  function zu(){try{if(document.getElementById('smRiegel')||!document.head)return;var m=document.createElement('meta');m.id='smRiegel';m.httpEquiv='Content-Security-Policy';
    m.content="script-src blob: 'unsafe-eval' 'wasm-unsafe-eval' "+SCHUTZ_BREO+"; object-src 'none'; base-uri 'none'";document.head.appendChild(m)}catch(e){console.warn('Riegel',e)}}
  if(document.readyState==='complete')setTimeout(zu,0);else window.addEventListener('load',function(){setTimeout(zu,0)});
})();

