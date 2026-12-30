/* ⟪Baustein aufwand242⟫ */
/* ===== 2.42.0: Aufwand – «Hauptarbeitsaufgaben» und «Zusätzliche Arbeiten» =====
   Die Gruppe folgt der Quelle: Arbeitszeit aus Servicegängen, Werkstatt und Installation = Hauptarbeitsaufgaben, alles von Hand Erfasste = Zusätzliche Arbeiten.
   Früher war die Gruppe wählbar («Vorarbeit», «Nacharbeit»); ohne Wahl stand ein Servicegang unter «Vorarbeit». Das alte Feld «art» bleibt in den Daten, wird aber nicht mehr gelesen.
   Beträge ändern sich dadurch nicht. */
/* Neue feste Wörter auf Dokumenten: steht keines im Wörterbuch der Dokumente, gilt die Übersetzung der Oberfläche */
var DOC_NEU242={'Zusätzliche Arbeit':1,'Zusätzliche Arbeiten':1,'Zusätzliche Arbeiten:':1,'Zusätzlich hh:mm':1};
/* Auswahl im Servicegang: Was nicht nötig ist, steht auf «entfällt», bis jemand etwas wählt. Nur Abrechnung und Ort verlangen eine Wahl. */
function sgFrei(it){return !!(it&&it.id&&it.id!=='abrechnung'&&it.id!=='ort'&&!it.req)}
var t_V242=t_;
t_=function(s){var r=t_V242.apply(this,arguments);try{if(typeof r==='string'&&DOCLG!=='de'){if(r.indexOf('Zusätzlich')>=0){if(DOC_NEU242[r])return uiText(r,DOCLG)||r;if(r.indexOf('Zusätzliche Arbeiten: ')>=0){var wm=uiText('Zusätzliche Arbeiten:',DOCLG);if(wm)r=r.split('Zusätzliche Arbeiten:').join(wm)}var w=uiText('Zusätzliche Arbeit',DOCLG);if(w)r=r.replace(/(^|· )Zusätzliche Arbeit(?= |$)/g,'$1'+w)}else if(/^Vorarbeit \S/.test(r)){var v=t_V242.call(this,'Vorarbeit');if(v&&v!=='Vorarbeit')r=v+r.slice(9)}}}catch(e){}return r};
/* Netzwerk: Solange weder Netzwerk noch Konfiguration gewählt ist und nichts eingetragen wurde, bleiben die Felder weg */
function netzLeer(e){var f=(e&&e.f)||{},S0=(SCHEMA[e.type]||{}).sections||[],da=(f.netze||[]).some(function(r){return r&&Object.keys(r).some(function(k){return k!=='rid'&&k!=='id'&&String(r[k]||'').trim()})});if(da)return false;
  if(f.na_netztyp&&f.na_netzkonf)return true;var any=false;S0.forEach(function(s){(s.items||[]).forEach(function(it){if(it.id==='netztyp'||it.id==='netzkonf'){(it.opts||[]).forEach(function(o){if(f[o[0]]===true)any=true});if(it.free&&String(f[it.free.k]||'').trim())any=true}})});return !any}

