/* ⟪Baustein zeit2411⟫ */
/* ===== 2.41.1: Auf «Heute» läuft die Arbeitszeit sichtbar mit =====
   Die Karte «Arbeitszeit» zeigte während der Arbeit nur «Beginn 11:17 · noch offen». Ist, Soll und Saldo ändern sich seit 2.40 erst mit dem
   Feierabend (sonst stünde den ganzen Tag ein Minus da). Zusammen sah das aus, als stünde die Uhr. Jetzt steht dort «Heute erfasst 0:03»
   und läuft mit; direkt unter den drei Zahlen steht, dass der heutige Tag mit dem Feierabend zählt. */
function k42Tick(){try{var el=document.getElementById('k42Live');if(!el||!Auth.user)return;var iso=todayISO(),r=zeRec(Auth.user.id,iso.slice(0,7)),day=r?zeDay(r,iso):null;
  if(day&&day.beginn&&!day.ende&&!day.code){var t=hm(zeLiveMin(day));if(el.textContent!==t)el.textContent=t}}catch(e){}}
setInterval(k42Tick,20000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)k42Tick()});

