/* ⟪Baustein ohnemwst231⟫ */
/* ===== 2.31: Firma ohne MWST =====
   Wer keine MWST verrechnet (Satz 0 %, keine weiteren Sätze), hatte auf der Rechnung trotzdem «MWST 0 %», «(inkl. MWST)» und «Im Total enthaltene
   MWST 0 %». In der Schweiz darf eine nicht eingetragene Firma die Steuer auf Rechnungen gar nicht erwähnen (Art. 27 MWSTG). Jetzt steht nichts mehr
   davon da. In manchen Ländern braucht es stattdessen einen Satz (Deutschland: Steuerbefreiung für Kleinunternehmer, § 34a UStDV); er lässt sich
   unter «Deine Firma» eintragen und ist für einige Länder vorgeschlagen.
   Bereits erstellte Dokumente sehen aus wie bisher: Die neue Form gilt nur für Dokumente mit dem Merkmal snap.ohneMwst. */
var MW_SATZ={DE:'Steuerbefreiung für Kleinunternehmer (§ 19 UStG)',AT:'Umsatzsteuerbefreit – Kleinunternehmer gem. § 6 Abs. 1 Z 27 UStG',FR:'TVA non applicable, art. 293 B du CGI',IT:'Operazione senza applicazione dell’IVA, art. 1, commi 54-89, L. 190/2014 (regime forfettario)'};
function mwSatzVorschlag(l){return l==='BE'?(uiLang()==='nl'?'Bijzondere vrijstellingsregeling voor kleine ondernemingen':'Régime particulier de franchise des petites entreprises'):MW_SATZ[l]||''}
var OHNEMW=null,OHNEMW_SATZ='';   /* gelten nur, während ein Dokument entsteht */
ADMIN_SET.push('mwstHinweis');
function firmaOhneMw(){var s=settings();return !(+s.mwst>0)&&!(s.mwstSaetze||[]).some(function(x){return +x>0})}
function mwNull(t){return !(t&&(t.mix?t.mix.some(function(x){return +x.rate>0}):+t.rate>0))}
function mwOhneDoc(t){return (OHNEMW!=null?OHNEMW:firmaOhneMw())&&mwNull(t)}
function mwSatzDoc(){return OHNEMW!=null?OHNEMW_SATZ:String(settings().mwstHinweis||'')}
/* «(inkl. MWST)» aus fertigen Texten nehmen, in der Sprache des Dokuments */
function mwRaus(s){if(typeof s!=='string'||!s)return s;[t_(' (inkl. MWST)'),' (incl. VAT)',t_(' inkl. MWST'),' incl. VAT'].forEach(function(p){if(p&&p.length>3&&s.indexOf(p)>=0)s=s.split(p).join('')});return s}
function mwUidWort(st,en){return OHNEMW||(OHNEMW==null&&firmaOhneMw())?(/^CHE/i.test(st.uid||'')?' · UID ':en?' · Tax no. ':t_(' · Steuer-Nr. ')):en?' · VAT no. ':t_(' · MWST-Nr. ')}
var makeDocV231m=makeDoc;
makeDoc=function(){var d=makeDocV231m.apply(this,arguments);try{if(d&&d.snap&&firmaOhneMw()){d.snap.ohneMwst=1;d.snap.mwstHinweis=String(settings().mwstHinweis||'')}}catch(e){}return d};
var docBytesV231m=docBytes;
docBytes=async function(d){var a=OHNEMW,b=OHNEMW_SATZ;OHNEMW=!!(d&&d.snap&&d.snap.ohneMwst);OHNEMW_SATZ=OHNEMW?String(d.snap.mwstHinweis||''):'';try{return await docBytesV231m.apply(this,arguments)}finally{OHNEMW=a;OHNEMW_SATZ=b}};
var pdfCleanerV231m=pdfCleaner;
pdfCleaner=function(){var c=pdfCleanerV231m.apply(this,arguments);return function(s){if(OHNEMW)arguments[0]=mwRaus(s);return c.apply(this,arguments)}};
var mwTotPV231=mwTotP;mwTotP=function(t){if(mwOhneDoc(t))return;return mwTotPV231.apply(this,arguments)};
var kvMailTextV231=kvMailText;kvMailText=function(){var r=kvMailTextV231.apply(this,arguments);return firmaOhneMw()?mwRaus(r):r};
/* In der App: Zusammenfassung und Wahl je Position */
var totHTMLV231=totHTML;
totHTML=function(t){var h=totHTMLV231.apply(this,arguments);if(!t||!firmaOhneMw()||!mwNull(t))return h;
  h=h.replace(/<span class="tnote">Im Total enthaltene MWST [^<]*<\/span><b class="tnote">[^<]*<\/b>/g,'').replace(/<span>MWST [\d.,]+ % auf Geräte und Material<\/span><b>[^<]*<\/b>/g,'').replace(' <i>(inkl. MWST)</i>','');
  if(!(t.aufschlag>0.004))h=h.replace('<span>Nettopreis Geräte und Material</span>','<span>Material</span>');
  return h};
var mwSelHTMLV231=mwSelHTML;
mwSelHTML=function(attrs,p){var h=mwSelHTMLV231.apply(this,arguments);if(!firmaOhneMw())return h;var v=mwOf(p),m=v==='inkl'?'inkl':'exkl';
  return h.replace(/(<select class="mwsel"[^>]*?) aria-label="MWST"([^>]*>)[\s\S]*?<\/select>/,function(x,a,b){return a+' aria-label="Art"'+b+'<option value="'+m+'"'+(v!=='leist'?' selected':'')+'>Material</option><option value="leist"'+(v==='leist'?' selected':'')+'>Leistung</option></select>'})};
var rowAmtHTMLV231=rowAmtHTML;rowAmtHTML=function(){var h=rowAmtHTMLV231.apply(this,arguments);return firmaOhneMw()?h.replace('<small class="mwhint">netto</small>',''):h};

