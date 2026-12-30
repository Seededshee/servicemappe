/* ⟪Baustein ort242⟫ */
/* ===== 2.42.0: Die feste Leiste zeigt, wo man ist (Admin › Kunden › …); darunter steht nur das «?» neben dem Zurück-Knopf ===== */
var ADM_HILFE={ma:'Benutzer und Rechte, Arbeitszeit und Unterlagen der Mitarbeitenden.',auf:'Offene Aufträge, Bestellungen, Wartungsverträge und was der Servicegang fragt.',kun:'Formular, Kunden-Nr., Rollen, Info-PDFs und Newsletter.',rw:'Rechnungen, Zahlungen, Mahnungen und Preise.',
  fin:'Bilanz, Umsatz, Steuern, Angaben der Firma, E-Mail und Umzug.',dat:'Backup, Export, Archiv, Aufbewahrung und Protokoll.'};
function admHilfe(){return ADM_HILFE[S.admDir]||'Admin-Entscheide sind digital unterschrieben und werden auf jedem Gerät geprüft.'}
var ORT242='';
var admTilesHTMLV242d=admTilesHTML;
admTilesHTML=function(head,T){var h=admTilesHTMLV242d.apply(this,arguments);try{var t=S.admSub&&Array.isArray(T)?T.filter(function(x){return x.id===S.admSub})[0]:null;if(!t&&S.admSub&&typeof SU!=='undefined'&&SU.T)t=SU.T.filter(function(x){return x.id===S.admSub})[0];ORT242=t?t.t:(S.admDir&&ADM_DIRS[S.admDir]?ADM_DIRS[S.admDir].t:'Admin')}catch(e){ORT242='Admin'}
  return '<span class="admq'+(S.admSub||S.admDir?'':' oben')+'">'+qh(admHilfe())+'</span>'+h};
function ortSetzen(){var b=document.querySelector('#app .topbar .title b');if(!b)return;var t=S.tab==='admin'?(ORT242||'Admin'):(TITEL[S.tab]||'');if(t&&b.dataset.ort!==t){b.dataset.ort=t;b.textContent=t}}
var renderHomeBodyV242=renderHomeBody;renderHomeBody=function(){var r=renderHomeBodyV242.apply(this,arguments);try{if(S.view==='home'&&S.tab==='admin')ortSetzen()}catch(e){}return r};

