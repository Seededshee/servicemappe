/* ⟪Baustein kunde2222⟫ */
/* ===== 2.22.2: Kunde auch nur mit Telefonnummer; Zahlung auf Rechnung erst mit Namen =====
   Ein Auftrag lässt sich mit Name, Firma oder nur einer Telefonnummer beginnen. Solange beim Kunden weder Name
   noch Firma steht, zeigt die App die Telefonnummer statt des Namens. Rechnung, Mahnung, Teilrechnung und
   Zahlungseinladung (Zahlung auf Rechnung) gibt es erst mit Namen; bar oder mit Karte bezahlt lässt sich weiterhin
   vermerken. Im Verkauf ist «Auf Rechnung» bis dahin gesperrt. */
function kHatName(k){return !!(k&&(String(k.nachname||'').trim()||String(k.vorname||'').trim()||String(k.firma||'').trim()))}
function kNurTel(k){if(!k||kHatName(k))return '';var t='';try{t=typeof kTel1==='function'?kTel1(k):''}catch(e){}if(!t)t=String(k.mobil||k.festnetz||k.telefon||'').trim();return t}
var kNameV2222=kName;kName=function(k){var r=kNameV2222.apply(this,arguments);if(!r){var t=kNurTel(k);if(t)return t}return r};
var kShortV2222=kShort;kShort=function(k){var t=kNurTel(k);if(t)return t;return kShortV2222.apply(this,arguments)};
try{var kNameLV2222=kNameL;kNameL=function(k){var r=kNameLV2222.apply(this,arguments);if(!r){var t=kNurTel(k);if(t)return t}return r}}catch(e){}
try{var kNameEnV2222=kNameEn;kNameEn=function(k){var r=kNameEnV2222.apply(this,arguments);if(!r){var t=kNurTel(k);if(t)return t}return r}}catch(e){}
/* Neuer Kunde im Auftrag: Hinweis, was genügt */
var nfKundeV2222=nfKunde;nfKunde=function(){var r=nfKundeV2222.apply(this,arguments);
  try{if(!NF.kundeId&&!document.getElementById('nkMin')){var h=document.querySelector('#scrim h3+p.hint');if(h)h.insertAdjacentHTML('afterend','<p class="hint" id="nkMin" style="margin:-6px 0 12px"><b>Name, Firma oder Telefonnummer genügt.</b> Zahlung auf Rechnung geht erst mit Namen.</p>')}}catch(e){}return r};

/* ---------- Zahlung auf Rechnung erst mit Namen ---------- */
var RE_NAME_TYP={rechnung:1,teilrechnung:1,vz:1};
function reOhneName(a){if(!a||a.art==='verkauf')return false;var k=null;try{k=kundeOf(a)}catch(e){}return !!(k&&!kHatName(k))}
function reNameDialog(a){var k=null;try{k=kundeOf(a)}catch(e){}
  openDialog('<h2>Zahlung auf Rechnung erst mit Namen</h2><p>Für eine Rechnung braucht es den Namen oder die Firma des Kunden. Bitte beim Kunden eintragen.</p><p class="hint">Bar oder mit Karte bezahlt? Dann unter Rechnung «Als bezahlt markieren».</p>'+
    '<div class="foot"><button type="button" class="btn" data-act="dlg-close">Schliessen</button>'+(k?'<button type="button" class="btn primary" data-act="open-k" data-id="'+esc(k.id)+'">Kunde öffnen</button>':'')+'</div>',{center:true})}
var docCreateV2222=docCreate;docCreate=function(a,typ){if(RE_NAME_TYP[typ]&&reOhneName(a)){reNameDialog(a);return Promise.resolve(null)}return docCreateV2222.apply(this,arguments)};
var docMailDialogV2222=docMailDialog;docMailDialog=function(a,kind){if(RE_NAME_TYP[kind]&&reOhneName(a)){reNameDialog(a);return Promise.resolve()}return docMailDialogV2222.apply(this,arguments)};
var rechSecHTMLV2222=rechSecHTML;rechSecHTML=function(a){var h=rechSecHTMLV2222.apply(this,arguments);if(!reOhneName(a))return h;var k=kundeOf(a);
  h=h.replace(/data-act="doc-make" data-typ="rechnung"/g,'data-act="doc-make" data-typ="rechnung" disabled').replace(/data-act="r-mail"/g,'data-act="r-mail" disabled').replace(/data-act="teil-pdf"/g,'data-act="teil-pdf" disabled');
  return '<div class="note warn" style="margin:0 0 12px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center"><span><b>Zahlung auf Rechnung erst mit Namen.</b> <span>Für PDF und E-Mail zuerst beim Kunden Name oder Firma eintragen. Bar oder mit Karte bezahlt? Dann «Als bezahlt markieren».</span></span>'+
    (k?'<button type="button" class="btn sm" data-act="open-k" data-id="'+esc(k.id)+'">Kunde öffnen</button>':'')+'</div>'+h};
/* Verkauf: «Auf Rechnung» erst mit Namen (anonym oder nur Telefon: gesperrt) */
var vkHTMLV2222=vkHTML;vkHTML=function(a){var h=vkHTMLV2222.apply(this,arguments),k=null;try{k=kundeOf(a)}catch(e){}if(k&&kHatName(k)&&!k.anon)return h;
  return h.replace(/(data-act="vk-za" data-v="rechnung"[^>]*?)(\s*disabled)?>/,'$1 disabled>').replace('Auf Rechnung: nur bei Hauslieferung.','Auf Rechnung: nur mit Namen des Kunden und Hauslieferung.')};
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="vk-za"][data-v="rechnung"]');if(!b||!Auth.unlocked)return;var a=A(),k=null;try{k=a&&kundeOf(a)}catch(e){}
  if(a&&(!k||k.anon||!kHatName(k))){ev.preventDefault();ev.stopPropagation();toast('Auf Rechnung erst, wenn beim Kunden ein Name eingetragen ist.')}},true);

