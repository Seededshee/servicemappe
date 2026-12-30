/* ⟪Baustein spesen2411⟫ */
/* ===== 2.41.1: Spesen gehören in den laufenden Monat =====
   Spesen werden im Folgemonat abgerechnet. Mitarbeitende tragen sie darum nur im laufenden Monat ein und ändern sie nur dort;
   ein vergangener Monat ist abgeschlossen. Der Admin kann weiterhin berichtigen. */
function spZu(monat){return !isAdmin()&&String(monat||'')<curMonat()}
function spDarf(datum){return isAdmin()||String(datum||'').slice(0,7)===curMonat()}
var SP_ZU_TEXT='Dieser Monat ist abgeschlossen. Spesen lassen sich nicht mehr ergänzen oder ändern.';
function spMonatRand(){var d=new Date(),y=d.getFullYear(),m=d.getMonth();return {min:y+'-'+pad2(m+1)+'-01',max:y+'-'+pad2(m+1)+'-'+pad2(new Date(y,m+1,0).getDate())}}

