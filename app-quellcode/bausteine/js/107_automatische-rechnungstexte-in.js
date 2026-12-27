/* ⟪Baustein posdoc230⟫ */
/* ===== 2.30: Automatische Rechnungstexte in der Sprache des Kunden =====
   «Anfahrt Installation …», «Pauschale Elsau (von Winterthur aus)», «– Garantie/Kulanz», «Versand mit der Post (2,5 kg)» und «Testgerät behalten: …»
   blieben auf Dokumenten in anderen Sprachen deutsch. Die Wörter stehen schon in den Wörterbüchern, hier werden sie zusammengesetzt.
   Die Regeln laufen vor denen der Sprache: « · Pauschale» und «Servicegang 2» übersetzen danach die bestehenden Regeln. */
function pdW(k){var l=DOCLG,D=DOC_I18N[l]||{},U=(typeof UI_I18N!=='undefined'&&UI_I18N[l])||{};return D[k]||U[k]||(l==='en'&&typeof EN_TXT!=='undefined'&&EN_TXT[k])||k}
function pdGK(){var t=pdW('Garantie/Kulanz: keine Kosten');return t.indexOf('Garantie/Kulanz')===0?pdW('Garantie')+'/'+pdW('Kulanz'):t.split(/\s*[:\uff1a]/)[0]}
var POS_RX=[
  [/^(\S+ · )?Anfahrt (Installation|Servicegang \d+)(?= · Pauschale| \(\d+:\d\d h\))/,function(m,a,b){return (a||'')+pdW('Anfahrt')+' '+(b==='Installation'?pdW(b):b)}],
  [/ · Pauschale ([^()]+?) \(von Hauptsitz aus\)/,function(m,o){return ' · Pauschale (von Hauptsitz aus): '+o}],
  [/ · Pauschale ([^()]+?) \(von ([^()]+?) aus\)/,function(m,o,b){return ' · Pauschale '+b+' – '+o}],
  [/ · Pauschale \(von (?!Hauptsitz aus)([^()]+?) aus\)/,function(m,b){return ' · Pauschale ('+b+')'}],
  [/^Anfahrt (.*?)\s?\(Pauschale, von (.+) aus\)$/,function(m,o,b){return pdW('Anfahrt')+' · Pauschale'+(b==='Hauptsitz'?' (von Hauptsitz aus)'+(o?': '+o:''):(o?' '+b+' – '+o:' ('+b+')'))}],
  [/^Anfahrt (.+) \(Pauschale\)$/,function(m,o){return pdW('Anfahrt')+' '+o+' · Pauschale'}],
  [/^(\S+ · )Installation$/,function(m,a){return a+pdW('Installation')}],
  [/^(Installation|Reparaturaufwand)(?= · (?:vorgängig|nachträglich) · )/,function(m,a){return pdW(a)}],
  [/^(\S+ · )?Reparaturaufwand$/,function(m,a){return (a||'')+pdW('Reparaturaufwand')}],
  [/Garantie\/Kulanz: keine Kosten$/,function(m){return pdW(m)}],
  [/ – Garantie\/Kulanz$/,function(){return ' – '+pdGK()}],
  [/(^| · )Stundenansatz fehlt$/,function(m,a){return a+pdW('Stundenansatz fehlt')}],
  [/^Versand mit der Post(?= \(\d+(?:[.,]\d+)? kg\)$)/,function(m){return pdW(m)}],
  [/^Testgerät behalten: /,function(){return pdW('Testgerät')+': '}]];
Object.keys(DOC_I18N).forEach(function(l){DOC_RX[l]=POS_RX.concat(DOC_RX[l]||[])});
/* Englisch: Wörter, die als eigene Zeile vorkommen */
(function(){var E=DOC_I18N.en;if(E)[['Arbeitszeit','Working time'],['Anfahrt','Travel']].forEach(function(x){if(!E[x[0]])E[x[0]]=x[1]})})();

