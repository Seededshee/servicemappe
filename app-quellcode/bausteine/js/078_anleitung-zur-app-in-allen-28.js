/* ⟪Baustein anl2241⟫ */
/* ===== 2.24.1: Anleitung zur App in allen 28 Sprachen =====
   Pro Sprache ein PDF ohne Bilder (anlT_xx), die Bilder nur einmal (anlBild) und ihre Lage auf den Seiten (anlLage).
   Beim Anzeigen oder Herunterladen setzt die App die Bilder mit pdf-lib ein. So bleibt die App-Datei klein.
   Dateiname mit dem Wort für «Anleitung» in der jeweiligen Sprache. */
ANL_STAND='2026-12-24';ANL_SEITEN=15;
var ANL_WORT={de:'Anleitung',en:'Guide',fr:'Guide',it:'Guida',es:'Guía',nl:'Handleiding',fi:'Käyttöohje',hr:'Upute',tr:'Kılavuz',ru:'Руководство',ar:'دليل',hi:'गाइड',ha:'Jagora',yo:'Itọsọna',ig:'Ntuziaka',pl:'Instrukcja',tl:'Gabay',zh:'使用指南',fa:'راهنما',sv:'Handbok',nb:'Brukerveiledning',is:'Leiðbeiningar',cs:'Návod',sk:'Návod',sl:'Navodila',mk:'Упатство',ja:'取扱説明書',th:'คู่มือ',af:'Handleiding',zu:'Umhlahlandlela',st:'Tataiso',xh:'Isikhokelo'};
var ANL_CACHE={},ANL_B=null,ANL_L=null;
function anlLg(){var l='';try{l=uiLang()||''}catch(e){}if(!l)l='de';return document.getElementById('anlT_'+l)?l:(document.getElementById('anlT_en')?'en':'de')}
function anlTxt(id){var el=document.getElementById(id);return el?String(el.textContent||'').replace(/\s+/g,''):''}
function anlB64(){return anlTxt('anlT_'+anlLg())}
function anlBilder(){if(!ANL_B){try{ANL_B=JSON.parse(document.getElementById('anlBild').textContent)}catch(e){ANL_B={}}}return ANL_B}
function anlLage(){if(!ANL_L){try{ANL_L=JSON.parse(document.getElementById('anlLage').textContent)}catch(e){ANL_L={}}}return ANL_L}
function anlMB(){var l=anlLg(),n=anlB64().length;if(!n)return '';
  try{var B=anlBilder(),seen={};(anlLage()[l]||[]).forEach(function(x){if(!seen[x.n]&&B[x.n]){seen[x.n]=1;n+=B[x.n].length}})}catch(e){}
  return (n*0.75/1048576).toFixed(1).replace('.',DZ())}
/* Dateiname: auch Kyrillisch, Arabisch, Thai, Japanisch … bleiben lesbar */
function anlSafe(s){s=String(s||'').trim();try{return s.replace(new RegExp('[^\\p{L}\\p{M}\\p{N}.-]+','gu'),'_').replace(/^_+|_+$/g,'').slice(0,40)}catch(e){return fileSafe(s)||'ANL'}}
function anlName(){var l=anlLg();return anlSafe(ANL_WORT[l]||'Anleitung')+(l==='de'?'':'_'+l.toUpperCase())+'_'+fnJoin('App-'+APP_VERSION,ANL_STAND)+'.pdf'}
/* Bilder einsetzen: Ecken wie in der Vorlage abgerundet (Rahmen und Schatten stehen schon im PDF) */
function anlEcke(X,Y,W,H,r){var k=0.5523*r,P=PDFLib;return [P.pushGraphicsState(),P.moveTo(X+r,Y),P.lineTo(X+W-r,Y),P.appendBezierCurve(X+W-r+k,Y,X+W,Y+r-k,X+W,Y+r),
  P.lineTo(X+W,Y+H-r),P.appendBezierCurve(X+W,Y+H-r+k,X+W-r+k,Y+H,X+W-r,Y+H),P.lineTo(X+r,Y+H),P.appendBezierCurve(X+r-k,Y+H,X,Y+H-r+k,X,Y+H-r),
  P.lineTo(X,Y+r),P.appendBezierCurve(X,Y+r-k,X+r-k,Y,X+r,Y),P.closePath(),P.clip(),P.endPath()]}
async function anlBau(){var l=anlLg();if(ANL_CACHE[l])return ANL_CACHE[l];
  var b=anlB64();if(!b)return null;
  if(!window.PDFLib)return b64d(b);
  var doc=await PDFLib.PDFDocument.load(b64d(b),{updateMetadata:false}),P=doc.getPages(),B=anlBilder(),L=anlLage()[l]||[],E={};
  for(var i=0;i<L.length;i++){var x=L[i],pg=P[x.p];if(!pg||!B[x.n])continue;
    try{if(!E[x.n]){var by=b64d(B[x.n]);E[x.n]=/\.png$/i.test(x.n)?await doc.embedPng(by):await doc.embedJpg(by)}
      var H=pg.getHeight(),bw=+x.b||0,X=x.x+bw,W=x.w-2*bw,Hh=x.h-2*bw,Y=H-(x.y+bw)-Hh,r=Math.max(0,(+x.r||0)-bw);
      if(r>0)pg.pushOperators.apply(pg,anlEcke(X,Y,W,Hh,r));
      pg.drawImage(E[x.n],{x:X,y:Y,width:W,height:Hh});
      if(r>0)pg.pushOperators(PDFLib.popGraphicsState())}catch(e){console.warn('Anleitung: Bild',x.n,e)}}
  var out=await doc.save({useObjectStreams:true});ANL_CACHE[l]=out;return out}
async function anlOpen(){if(!anlB64()){toast('Die Anleitung ist in dieser Version nicht enthalten.');return}
  try{var u=await anlBau();closeDialog();infoPdfView({name:'Anleitung zur App',data:b64e(u),search:true});PV_NAME=anlName()}
  catch(e){console.error(e);toast('Die Anleitung konnte nicht geöffnet werden.')}}
async function anlLaden(){if(!anlB64()){toast('Die Anleitung ist in dieser Version nicht enthalten.');return}
  try{var u=await anlBau();if(await saveFile(anlName(),u,'application/pdf'))toast('PDF geladen: '+anlName())}
  catch(e){console.error(e);toast('Die Anleitung konnte nicht gespeichert werden.')}}
function anlText(){return 'Die App kurz erklärt, mit Bildern, Schritt für Schritt: Kunden, Aufträge, Rechnungen, E-Mail und was die App in deinem Land kann. Mit Suche. A4, '+ANL_SEITEN+' Seiten'+(anlMB()?', '+anlMB()+' MB':'')+'. Version '+esc(APP_VERSION)+' · Stand '+esc(APP_STAND)+'.'}
function anlMenuHTML(){
  return '<div class="menu"><button data-act="anl-open">'+I.eye+'<div>Anzeigen<span>Direkt in der App lesen, mit Suche</span></div></button>'+
    '<button data-act="anl-dl">'+I.pdf+'<div>Herunterladen (PDF)<span class="notr">'+esc(anlName())+'</span></div></button></div>'}

