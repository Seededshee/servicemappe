// Prüft das Zusammenführen gleichzeitiger Änderungen (Baustein misch232) mit zufälligen Geräten, Änderungen und Abgleichen.
// node tests/mischen.mjs [Baustein.js] [Läufe]
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const hier=path.dirname(fileURLToPath(import.meta.url)), jsDir=path.join(hier,'..','bausteine','js');
const datei=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:path.join(jsDir,fs.readdirSync(jsDir).find(f=>{const t=fs.readFileSync(path.join(jsDir,f),'utf8');return t.includes('function miEntscheid(')}));
let code=fs.readFileSync(datei,'utf8'); const a=code.indexOf('var MI_OHNE='), b=code.indexOf('\nfunction miEntscheid('), e=code.indexOf('\n}',b); code=code.slice(a,code.indexOf('\n',code.indexOf('return {art:\'neu\',c:m.c',b))+1);
const M=new Function("var ADMIN_SET=['mwst','firma','iban'];"+code+";return {miSpur,miEntscheid,miVek,miVgl,miGleich,miSicht,miText,miMisch,miArt,miZeilen}")();
const LAEUFE=+(process.argv[3]||3000); let fehler=0, gemischt=0, konflikte=0, altAnders=0;
function zufall(seed){let x=seed*7919+13;return n=>{x=(x*1103515245+12345)%2147483648;return Math.floor(x/2147483648*n)}}
const klon=x=>JSON.parse(JSON.stringify(x));
for(let lauf=1;lauf<=LAEUFE;lauf++){
  const r=zufall(lauf), n=2+r(3), G=[]; let zeit=1766000000000, nr=0; const soll={}, geloescht={};
  // Gerät: eigene Uhr (geht bis zu 10 Minuten falsch), einzelne mit alter App-Version (kennen «_v» nicht)
  for(let i=0;i<n;i++)G.push({id:'dGeraet'+i,uhr:(r(5)===0?r(1200)-600:0)*1000,alt:lauf%4===0&&i===n-1&&n>2,c:null});
  const start={id:'a1',kind:'auftrag',createdAt:zeit,updatedAt:zeit,dataChangedAt:zeit,titel:'T0',status:'offen',docs:[],notizen:[{id:'n0',t:'erste'}],rechnung:{nr:'R1',positionen:[{t:'x',p:1}]},bestellung:{rows:[{text:'M-a',preis:'1'},{text:'M-b',preis:'2'}]},zeit:{segs:[]}};   // Material ohne Kennung, wie aus einer älteren Version
  const mitSpur=r(3)>0; if(mitSpur)start._v=M.miSpur(null,start,'dGeraet0'); G.forEach(g=>{g.c=klon(start);if(!g.alt)M.miZeilen(g.c)}); const alteWeg=new Set();
  function aendern(g){const alt=klon(g.c),c=g.c; if(c.deleted)return; const was=r(17), id='e'+(++nr), Z=c.bestellung.rows;
    if(was<=2){(c.notizen=c.notizen||[]).push({id,t:'Notiz '+id});soll[id]='notizen'}
    else if(was<=4){(c.anlagen=c.anlagen||[]).push({id,name:'Foto '+id,data:'x'+id});soll[id]='anlagen'}
    else if(was===5)c.status=['offen','laufend','erledigt'][r(3)]
    else if(was===6)c.titel='T'+id
    else if(was===7)c.rechnung=Object.assign({},c.rechnung,{bemerkung:'B'+id})
    else if(was===8)c.rechnung=Object.assign({},c.rechnung,{bezahltAt:zeit})
    else if(was===9&&(c.notizen||[]).length){const i=r(c.notizen.length);c.notizen[i]=Object.assign({},c.notizen[i],{t:'neu '+id})}
    else if(was===10&&(c.anlagen||[]).length){const i=r(c.anlagen.length);geloescht[c.anlagen[i].id]=1;c.anlagen.splice(i,1)}
    else if(was===11)c.f=Object.assign({},c.f||{},{['feld'+r(4)]:'w'+id})
    else if(was<=13){Z.push({text:'M-'+id,preis:'1'});soll['M-'+id]='rows'}
    else if(was===14&&Z.length){const i=r(Z.length);geloescht[Z[i].text]=1;Z.splice(i,1)}
    else if(was===15&&Z.length){const i=r(Z.length);Z[i]=Object.assign({},Z[i],{preis:id})}
    else if(was===16){c.zeit.segs.push({start:zeit*10+nr,stop:zeit*10+nr+5,uid:g.id});soll['Z-'+(zeit*10+nr)]='segs'}
    if(!g.alt)M.miZeilen(c,()=>'x'+id+(++nr));
    const jetzt=zeit+g.uhr;c.updatedAt=Math.max(jetzt,(c.updatedAt||0)+1);c.dataChangedAt=c.updatedAt;
    if(!g.alt)c._v=M.miSpur(alt,c,g.id)}
  const hat=(c,k,wo)=>wo==='rows'?c.bestellung.rows.some(x=>x.text===k):wo==='segs'?c.zeit.segs.some(x=>'Z-'+x.start===k):(c[wo]||[]).some(x=>x.id===k);
  function hin(von,nach){const d=klon(von.c),l=nach.c; if(!nach.alt)M.miZeilen(d); if(nach.alt){if((l.updatedAt||0)<(d.updatedAt||0)){ // alte App: die neuere ersetzt alles
        for(const k in soll)if(hat(l,k,soll[k])&&!hat(d,k,soll[k]))alteWeg.add(k); nach.c=d}return}
    const e=M.miEntscheid(l,d); if(e.art==='neu'){gemischt++;konflikte+=e.konflikte.length;const spiegel=M.miEntscheid(klon(d),klon(l));
        if(spiegel.art!=='neu'||M.miText(spiegel.c)!==M.miText(e.c)){fehler++;if(fehler<4)console.log('NICHT SPIEGELGLEICH Lauf',lauf,M.miText(e.c).slice(0,600),'\n   ',M.miText(spiegel.c||{}).slice(0,600))}}
    if(e.art!=='nein')nach.c=klon(e.c)}
  const schritte=6+r(25);
  for(let s=0;s<schritte;s++){zeit+=r(4)===0?0:r(90000); const g=G[r(n)]; if(r(3)<2)aendern(g); else{const h=G[r(n)]; if(h!==g){hin(g,h);if(r(2))hin(h,g)}}}
  for(let runde=0;runde<n+3;runde++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j)hin(G[i],G[j]);
  const T=G.filter(g=>!g.alt).map(g=>{const s=klon(g.c);delete s._v;return M.miText(s)});   // Geräte mit alter App dürfen bis zum Update abweichen
  if(new Set(T).size>1){fehler++;if(fehler<6)console.log('VERSCHIEDEN Lauf',lauf,G.map(g=>g.alt),'\n',[...new Set(T)].map(x=>x.slice(0,700)).join('\n '))}
  const c=G[0].c; for(const g of G)if(g.alt&&M.miText(M.miSicht(g.c))!==M.miText(M.miSicht(c)))altAnders++; for(const k in soll){const da=hat(c,k,soll[k]); if(!da&&!geloescht[k]&&!alteWeg.has(k)&&!G.some(g=>g.alt)){fehler++;if(fehler<6)console.log('VERLOREN Lauf',lauf,k,soll[k])}}
  // nichts doppelt
  {const t=c.bestellung.rows.map(x=>x.text);if(!G.some(g=>g.alt)&&new Set(t).size!==t.length){fehler++;console.log('MATERIAL DOPPELT Lauf',lauf,t)}}
  for(const q of ['notizen','anlagen']){const ids=(c[q]||[]).map(x=>x.id);if(new Set(ids).size!==ids.length){fehler++;console.log('DOPPELT Lauf',lauf,q,ids)}}
}
console.log('Läufe',LAEUFE,'zusammengeführt',gemischt,'gleiche Angabe auf beiden geändert',konflikte,'altes Gerät noch abweichend',altAnders,'Fehler',fehler); process.exit(fehler?1:0);
