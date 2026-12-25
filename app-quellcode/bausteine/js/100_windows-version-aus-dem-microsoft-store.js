/* ⟪Baustein store228⟫ */
/* ===== 2.28: Windows-Version aus dem Microsoft Store =====
   Der Store hält die App selbst aktuell. Dort nimmt sie darum keine neue Version über den Abgleich oder aus einer Datei an (das verlangt auch der
   Store) und sagt es unter Einstellungen › App-Version. An andere Geräte gibt sie ihre Version weiter wie immer.
   Woher die App kommt, weiss nur das Programm darum herum (Befehl app_quelle in src-tauri/src/main.rs); ältere Hüllen kennen ihn nicht, dann bleibt alles wie bisher. */
var STORE={an:false};
(function(){var st=document.createElement('style');st.textContent='.aus-store [data-act="app-upd"]{display:none!important}';document.head.appendChild(st)})();
function storeAn(){STORE.an=true;document.documentElement.classList.add('aus-store');try{if(Auth.unlocked&&S.tab==='einst')stay()}catch(e){}}
var appEmpfangenV228=appEmpfangen;appEmpfangen=async function(){if(STORE.an)return false;return appEmpfangenV228.apply(this,arguments)};
var bootCardHTMLV228=bootCardHTML;bootCardHTML=function(){return STORE.an?'<p class="hint" style="margin:10px 0 0">Neue Versionen kommen von selbst aus dem Microsoft Store.</p>':bootCardHTMLV228.apply(this,arguments)};
try{if(typeof window!=='undefined'&&window.__TAURI_INTERNALS__)Promise.resolve(window.__TAURI_INTERNALS__.invoke('app_quelle')).then(function(q){if(q==='store')storeAn()}).catch(function(){})}catch(e){}

