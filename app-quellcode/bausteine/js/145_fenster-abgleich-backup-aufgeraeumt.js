/* ⟪Baustein abgleich2411⟫ */
/* ===== 2.41.1: Fenster «Abgleich & Backup» aufgeräumt =====
   «Dieses Gerät» (Name und Nummer) steht zuoberst in einem eigenen Kästchen: Jedes Gerät braucht eine eigene Nummer, und bisher stand das
   als unscheinbare Zeile unter dem Server. Der Abgleich von Hand (per Datei) steht zuunterst in einer eigenen, zugeklappten Schachtel.
   Die Überschrift nannte noch den QR-Code, den es für den Abgleich nicht mehr gibt. */
(function(){var st=document.createElement('style');st.textContent=
  '.geraetbox{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;background:var(--accent-soft);border:1px solid var(--line);border-inline-start:4px solid var(--gold);border-radius:14px;padding:12px 14px;margin:4px 0 14px}'+
  '.geraetbox .gb-z{flex:1;min-width:150px;display:flex;flex-direction:column;gap:2px}.geraetbox .gb-l{font-size:12.5px;color:var(--ink-3)}.geraetbox .gb-z b{font-size:16px}.geraetbox .gb-h{flex-basis:100%;margin:0}'+
  '.qrshand{border:1px solid var(--line);border-radius:14px;padding:2px 12px 10px;margin:18px 0 0}.qrshand>summary{font-weight:600}'+
  /* Legende des Kalenders: Das Farbfeld bleibt bei seinem Wort (bisher stand das rote Feld am Zeilenende, «Minus» auf der nächsten Zeile) */
  '.zk-leg{display:block}.zk-leg .zk-sw{margin-inline-end:5px}';
  document.head.appendChild(st)})();
if(typeof QRS==='object'&&QRS&&typeof QRS.open==='function'){var qrsOpenV2411=QRS.open;
  QRS.open=function(){var r=qrsOpenV2411.apply(this,arguments);
    try{var g=document.getElementById('qrsGeraet'),d=document.getElementById('qrsDlg'),h=d&&d.querySelector('h2');if(g&&h&&h.nextElementSibling!==g)h.insertAdjacentElement('afterend',g)}catch(e){console.warn(e)}
    return r}}

