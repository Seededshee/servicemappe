/* ⟪Baustein zahlen233⟫ */
/* ===== 2.33: Beträge eintippen =====
   Zahlenfelder von Chrome nehmen auf einem englisch eingestellten Gerät kein Komma an: Aus «12,50» wurde 1250. Jetzt gelten Komma und Punkt
   überall gleich, Tausenderzeichen stören nicht mehr, und auch Eingefügtes («CHF 1'234.50», «1.234,50 €») wird richtig gelesen.
   In Geldfeldern ist «1.234» immer tausendzweihundertvierunddreissig: Einen Preis mit drei Stellen nach dem Komma gibt es nicht. */
function zfRein(s){s=String(s==null?'':s).replace(/[\u0660-\u0669]/g,function(c){return c.charCodeAt(0)-0x660}).replace(/[\u06F0-\u06F9]/g,function(c){return c.charCodeAt(0)-0x6F0}).replace(/\u066B/g,'.').replace(/\u066C/g,'');
  var m=/[-\u2212]?\s*\d[\d\s\u00a0\u2009\u202f'\u2019.,]*/.exec(s);if(!m)return null;var t=m[0].replace(/[.,\s]+$/,'');var u=t.replace(/^[-\u2212]\s*/,'');if(/^[1-9]\d{0,2}([.,]\d{3})+$/.test(u)&&!g3Nach(u))t=t.replace(/[.,]/g,'');return num(t)}
/* «1.234» ist beim Dinar 1 Dinar 234 Fils; nur das Tausenderzeichen der eigenen Schreibweise trennt Tausender */
function g3Nach(u){return g3Ist()&&(u.match(/[.,]/g)||[]).length===1&&!(zahlStil()==='a'&&u.indexOf(',')>0)&&!(zahlStil()==='b'&&u.indexOf('.')>0)}
(function(){var EIN=false;function feld(t){return t&&t.tagName==='INPUT'&&t.type==='number'&&!t.disabled&&!t.readOnly}
  var ZEI=/^[,.\u066B\u060C\u066C'\u2019\s]$/;
  function trenn(ev,t,d){ev.preventDefault();if(/['\u2019\u066C\s]/.test(d))return;
    EIN=true;try{var v=String(t.value||'');if(v.indexOf('.')>=0){t.value=v.replace('.','')}   /* zweites Trennzeichen: Das erste war ein Tausenderzeichen */
      document.execCommand('insertText',false,'.')}catch(e){}finally{EIN=false}}
  /* Safari und die Mac-App verschlucken das Komma, bevor «beforeinput» kommt. Darum zuerst die Taste selbst; Bildschirmtastaturen von Android
     nennen die Taste nicht, dort greift «beforeinput» */
  document.addEventListener('keydown',function(ev){var t=ev.target,d=ev.key;if(EIN||!feld(t)||ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing||!d||!ZEI.test(d))return;trenn(ev,t,d)},true);
  document.addEventListener('beforeinput',function(ev){var t=ev.target,d=ev.data;if(EIN||!feld(t)||!d)return;
    if(ev.inputType==='insertCompositionText'){if(KO&&KO.t===t)KO.d=d;return}
    if(ev.inputType!=='insertText'||!ev.cancelable)return;if(ZEI.test(d)){trenn(ev,t,d);return}
    /* der ganze Betrag auf einmal: gesprochen oder mit dem Vorschlag der Tastatur eingefügt */
    if(d.length>1&&/\d/.test(d)&&/[^\d]/.test(d)){var n=zfRein(d);if(n==null)return;ev.preventDefault();EIN=true;try{document.execCommand('insertText',false,String(n))}catch(e){}finally{EIN=false}}},true);
  /* Manche Tastaturen setzen die Zahl zuerst zusammen. Das lässt sich nicht abfangen, darum am Schluss richtigstellen */
  var KO=null;
  document.addEventListener('compositionstart',function(ev){KO=feld(ev.target)?{t:ev.target,leer:!ev.target.value&&!(ev.target.validity&&ev.target.validity.badInput),d:''}:null},true);
  document.addEventListener('compositionend',function(ev){var k=KO;KO=null;if(!k||k.t!==ev.target||!k.leer||!/\d/.test(k.d)||!/[^\d]/.test(k.d))return;var n=zfRein(k.d);
    if(n!=null)setTimeout(function(){if(+k.t.value===n&&k.t.value!=='')return;k.t.value=String(n);k.t.dispatchEvent(new Event('input',{bubbles:true}))},0)},true);
  document.addEventListener('paste',function(ev){var t=ev.target;if(!feld(t))return;var s='';try{s=(ev.clipboardData||window.clipboardData).getData('text')}catch(e){}if(!/\d/.test(s))return;var n=zfRein(s);if(n==null)return;
    ev.preventDefault();t.value=String(n);t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))},true);
  /* Geldfeld verlassen: «1.234» oder «1,234» ist 1234 */
  window.addEventListener('change',function(ev){var el=ev.target;if(!el||!el.matches||!el.matches(MONEY_SEL))return;var r=String(el.value||'').trim();if(!/^[1-9]\d{0,2}[.,]\d{3}$/.test(r)||(g3Ist()&&(el.type==='number'||g3Nach(r))))return;
    el.value=r.replace(/[.,]/,'')+'.00';el.dispatchEvent(new Event('input',{bubbles:true}))},true)})();

