/* ⟪Baustein ocr230⟫ */
/* ===== 2.30: Text auf Fotos lesen – ohne KI, ohne Internet =====
   Kassenzettel und Rechnungen ohne QR-Code: Das Foto wird auf dem Gerät gelesen, mit Tesseract (Apache 2.0), das in der App liegt.
   Vorher wird das Bild aufbereitet: Papier auf dem Tisch suchen, gerade ziehen, Schatten entfernen, drehen und auf eine gute Schriftgrösse bringen.
   Alles Schwere läuft in einem eigenen Arbeiter (Worker), damit die App bedienbar bleibt. Von den Wörterlisten der Sprachen (bis 88 MB)
   braucht es keine: Netz und Zeichensatz einer Schrift genügen für Zahlen, Daten und Stichwörter. */
var OCR={w:null,n:0,offen:{},hat:{}},OCR_MAX=90000;   /* nach 90 Sekunden gibt die App auf und lässt von Hand ausfüllen */
var OCR_SCHRIFT=[['lat','Lateinisch'],['cyr','Kyrillisch'],['arb','Arabisch'],['dev','Hindi (Devanagari)'],['hant','Chinesisch'],['jpan','Japanisch'],['thai','Thailändisch']];
function ocrTeil(id){var e=document.getElementById('ocr_'+id);return e?uiInflate(b64ToBytes(e.textContent.trim().replace(/^Z1:/,''))):null}
function ocrGeht(){try{return typeof Worker==='function'&&!!document.getElementById('ocr_wasm')&&
  WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}catch(e){return false}}
/* Welche Schrift? Zuerst die Sprache der App, sonst das Land der Firma */
function ocrSchrift(){var l=uiL()||'',c=(settings()||{}).land||'';
  return ({ru:'cyr',mk:'cyr',ar:'arb',fa:'arb',hi:'dev',zh:'hant',ja:'jpan',th:'thai'})[l]||({RU:'cyr',MK:'cyr',LY:'arb',PS:'arb',AF:'arb',IN:'dev',TW:'hant',HK:'hant',MO:'hant',JP:'jpan',TH:'thai'})[c]||'lat'}

/* ---------- Der Arbeiter: läuft für sich, kennt nichts von der App ---------- */
function ocrArbeiter(){
  var M=null,api=null,akt='',cur=0,letzt=null;
  function otsu(H,n){var i,s=0,sB=0,wB=0,best=0,t=127;for(i=0;i<256;i++)s+=i*H[i];for(i=0;i<256;i++){wB+=H[i];if(!wB)continue;var wF=n-wB;if(!wF)break;sB+=i*H[i];var d=sB/wB-(s-sB)/wF,v=wB*wF*d*d;if(v>best){best=v;t=i}}return t}
  function klein(g,w,h,f){var W=Math.floor(w/f),H=Math.floor(h/f),o=new Uint8Array(W*H),q=f*f;for(var y=0;y<H;y++)for(var x=0;x<W;x++){var s=0;for(var j=0;j<f;j++){var p=(y*f+j)*w+x*f;for(var i=0;i<f;i++)s+=g[p+i]}o[y*W+x]=s/q}return {g:o,w:W,h:H}}
  /* zusammenhängende Flächen: liefert für jede Kasten und Grösse */
  function teile(m,w,h,min){var L=[],seh=new Uint8Array(w*h),st=new Int32Array(w*h);for(var i=0;i<w*h;i++){if(!m[i]||seh[i])continue;var n=0,sp=0,x0=w,x1=0,y0=h,y1=0;st[sp++]=i;seh[i]=1;
      while(sp){var p=st[--sp],x=p%w,y=(p-x)/w;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        if(x>0&&m[p-1]&&!seh[p-1]){seh[p-1]=1;st[sp++]=p-1}if(x<w-1&&m[p+1]&&!seh[p+1]){seh[p+1]=1;st[sp++]=p+1}if(y>0&&m[p-w]&&!seh[p-w]){seh[p-w]=1;st[sp++]=p-w}if(y<h-1&&m[p+w]&&!seh[p+w]){seh[p+w]=1;st[sp++]=p+w}}
      if(n>=min)L.push({n:n,x0:x0,y0:y0,x1:x1,y1:y1,p:i})}return L}
  function flaeche(Q){var s=0;for(var i=0;i<Q.length;i++){var a=Q[i],b=Q[(i+1)%Q.length];s+=a[0]*b[1]-b[0]*a[1]}return Math.abs(s)/2}
  function huelle(P){P.sort(function(a,b){return a[0]-b[0]||a[1]-b[1]});function k(o,a,b){return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])}var u=[],o=[];
    P.forEach(function(p){while(u.length>1&&k(u[u.length-2],u[u.length-1],p)<=0)u.pop();u.push(p)});for(var i=P.length-1;i>=0;i--){var p=P[i];while(o.length>1&&k(o[o.length-2],o[o.length-1],p)<=0)o.pop();o.push(p)}u.pop();o.pop();return u.concat(o)}
  /* Vieleck auf vier Ecken bringen: immer die Ecke weglassen, die am wenigsten Fläche kostet */
  function vier(H){H=H.slice();while(H.length>4){var bi=0,bf=1e18;for(var i=0;i<H.length;i++){var a=H[(i+H.length-1)%H.length],b=H[i],c=H[(i+1)%H.length],f=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));if(f<bf){bf=f;bi=i}}H.splice(bi,1)}return H}
  /* Zettel auf dem Tisch suchen: vier Ecken oder null. Zwei Wege: heller als der Tisch (Schwelle), oder eine glatte Fläche mit deutlicher Kante
     (auch wenn ein Schatten darüberliegt). Es zählt, was am ehesten ein volles Viereck mit hellerem Inneren ist. */
  function papier(g,w,h){var f=Math.max(1,Math.round(Math.max(w,h)/340)),K=klein(g,w,h,f),W=K.w,H=K.h,n=W*H,i,x,y,B=new Uint8Array(n),G=new Float32Array(n);
    for(y=0;y<H;y++)for(x=0;x<W;x++){var mx=0;for(var j=-2;j<=2;j++)for(var k=-2;k<=2;k++){var q=K.g[Math.min(H-1,Math.max(0,y+j))*W+Math.min(W-1,Math.max(0,x+k))];if(q>mx)mx=q}B[y*W+x]=mx}   /* Schrift verschwindet, das Papier bleibt */
    for(y=0;y<H;y++)for(x=0;x<W;x++){var su=0,c=0;for(j=-1;j<=1;j++)for(k=-1;k<=1;k++){var yy=y+j,xx=x+k;if(yy>=0&&xx>=0&&yy<H&&xx<W){su+=B[yy*W+xx];c++}}G[y*W+x]=su/c}
    var Hi=new Float64Array(256);for(i=0;i<n;i++)Hi[B[i]]++;var t=otsu(Hi,n),best=null,mitte=0;for(i=0;i<n;i++)mitte+=G[i]/n;
    function pruefe(P,anz){var Q=vier(huelle(P));if(Q.length<4)return;var A=flaeche(Q),voll=Math.min(1,anz/A),ant=A/n;if(ant<0.1||ant>0.985||voll<0.78)return;
      var cx=0,cy=0;Q.forEach(function(p){cx+=p[0]/4;cy+=p[1]/4});var kont=0,kn=0,rand=0;
      for(var i=0;i<4;i++){var a=Q[i],b=Q[(i+1)%4],c=Q[(i+2)%4],ux=a[0]-b[0],uy=a[1]-b[1],vx=c[0]-b[0],vy=c[1]-b[1],l=Math.hypot(ux,uy),co=(ux*vx+uy*vy)/(l*Math.hypot(vx,vy)+1e-9);if(Math.abs(co)>0.42||l<Math.max(W,H)*0.12)return;
        var nx=uy/l,ny=-ux/l,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if((cx-mx)*nx+(cy-my)*ny<0){nx=-nx;ny=-ny}
        for(var z=0.15;z<0.9;z+=0.1){var px=a[0]-ux*z,py=a[1]-uy*z,ix=Math.round(px+nx*6),iy=Math.round(py+ny*6),ox=Math.round(px-nx*6),oy=Math.round(py-ny*6);if(ox<0||oy<0||ox>=W||oy>=H||ix<0||iy<0||ix>=W||iy>=H){rand++;continue}kont+=Math.max(-20,Math.min(45,G[iy*W+ix]-G[oy*W+ox]));kn++}}
      if(rand>22&&ant>0.88)return;var ko=kn?kont/kn:0;if(kn>6&&ko<7)return;var wert=voll+0.25*Math.sqrt(ant)+ko/150;if(!best||wert>best.v)best={v:wert,Q:Q}}
    function fluten(seh,p0,gut){var st=[p0],P=[],c=0,su=0;seh[p0]=1;while(st.length){var p=st.pop(),px=p%W,py=(p-px)/W,r=false;c++;su+=G[p];
        [px>0?p-1:-1,px<W-1?p+1:-1,py>0?p-W:-1,py<H-1?p+W:-1].forEach(function(z){if(z<0){r=true;return}if(!gut(p,z)){r=true;return}if(!seh[z]){seh[z]=1;st.push(z)}});if(r)P.push([px,py])}return {P:P,n:c,m:su/c}}
    [t,t+(255-t)*0.2,t-t*0.12,t+(255-t)*0.4].forEach(function(T){var seh=new Uint8Array(n);for(i=0;i<n;i++)if(!seh[i]&&B[i]>T){var o=fluten(seh,i,function(p,z){return B[z]>T});if(o.n>n*0.09)pruefe(o.P,o.n)}});
    [2.2,3.5,5.5,8].forEach(function(T){var seh=new Uint8Array(n);for(i=0;i<n;i+=3)if(!seh[i]&&G[i]>mitte*0.75){var o=fluten(seh,i,function(p,z){return Math.abs(G[p]-G[z])<=T});if(o.n>n*0.09&&o.m>mitte*0.95)pruefe(o.P,o.n)}});
    if(!best)return null;var Z=best.Q.map(function(p){return [(p[0]+0.5)*f,(p[1]+0.5)*f]}),mx0=0,my0=0;Z.forEach(function(p){mx0+=p[0]/4;my0+=p[1]/4});
    Z=Z.map(function(p){return [p[0]+(mx0-p[0])*0.014,p[1]+(my0-p[1])*0.014]});
    /* Reihenfolge: links oben, rechts oben, rechts unten, links unten */
    Z.sort(function(a,b){return Math.atan2(a[1]-my0,a[0]-mx0)-Math.atan2(b[1]-my0,b[0]-mx0)});var s=0,m=1e18;Z.forEach(function(p,i){var v=p[0]+p[1];if(v<m){m=v;s=i}});return [Z[s],Z[(s+1)%4],Z[(s+2)%4],Z[(s+3)%4]]}
  /* Abbildung Rechteck (bw × bh) → vier Ecken */
  function homo(Q,bw,bh){var x0=Q[0][0],y0=Q[0][1],x1=Q[1][0],y1=Q[1][1],x2=Q[2][0],y2=Q[2][1],x3=Q[3][0],y3=Q[3][1],dx1=x1-x2,dx2=x3-x2,sx=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,sy=y0-y1+y2-y3,de=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/de,h=(dx1*sy-sx*dy1)/de;
    return [(x1-x0+g*x1)/bw,(x3-x0+h*x3)/bh,x0,(y1-y0+g*y1)/bw,(y3-y0+h*y3)/bh,y0,g/bw,h/bh]}
  /* Ausgabe W × H; F: (x,y) der Ausgabe → Rechteck, danach mit der Abbildung C ins Bild */
  function zieh(g,w,h,C,W,H,F){var o=new Uint8Array(W*H);for(var y=0;y<H;y++)for(var x=0;x<W;x++){var u=F[0]*x+F[1]*y+F[2],v=F[3]*x+F[4]*y+F[5],d=C[6]*u+C[7]*v+1,X=(C[0]*u+C[1]*v+C[2])/d-0.5,Y=(C[3]*u+C[4]*v+C[5])/d-0.5;
      if(X<0)X=0;else if(X>w-1.001)X=w-1.001;if(Y<0)Y=0;else if(Y>h-1.001)Y=h-1.001;var a=X|0,b=Y|0,fx=X-a,fy=Y-b,p=b*w+a;o[y*W+x]=(g[p]*(1-fx)+g[p+1]*fx)*(1-fy)+(g[p+w]*(1-fx)+g[p+w+1]*fx)*fy+0.5}return o}
  /* Schatten weg: Papierhelligkeit je Kachel, dann alles darauf beziehen und den Kontrast strecken */
  function eben(g,w,h,k){var W=Math.max(2,Math.ceil(w/k)),H=Math.max(2,Math.ceil(h/k)),T=new Float32Array(W*H),x,y,i;
    for(y=0;y<H;y++)for(x=0;x<W;x++){var Hi=new Uint32Array(256),n=0,x1=Math.min(w,(x+1)*k),y1=Math.min(h,(y+1)*k);for(var b=y*k;b<y1;b+=2)for(var a=x*k;a<x1;a+=2){Hi[g[b*w+a]]++;n++}var s=0,z=255;for(;z>0&&s<n*0.14;z--)s+=Hi[z];T[y*W+x]=z+1}
    var S=T.slice();for(y=0;y<H;y++)for(x=0;x<W;x++){var N=[];for(var j=-2;j<=2;j++)for(var q=-2;q<=2;q++){var yy=y+j,xx=x+q;if(yy>=0&&xx>=0&&yy<H&&xx<W)N.push(T[yy*W+xx])}N.sort(function(a,b){return a-b});S[y*W+x]=Math.max(18,T[y*W+x]>N[N.length>>1]*0.55?T[y*W+x]:N[Math.floor(N.length*0.6)])}
    T=S.slice();for(y=0;y<H;y++)for(x=0;x<W;x++){N=[];for(j=-1;j<=1;j++)for(q=-1;q<=1;q++){yy=y+j;xx=x+q;if(yy>=0&&xx>=0&&yy<H&&xx<W)N.push(S[yy*W+xx])}N.sort(function(a,b){return a-b});T[y*W+x]=N[N.length>>1]}
    var o=new Uint8Array(w*h),Z=new Float64Array(256);
    for(y=0;y<h;y++){var fy=Math.min(H-1.001,Math.max(0,(y+0.5)/k-0.5)),r=fy|0;fy-=r;for(x=0;x<w;x++){var fx=Math.min(W-1.001,Math.max(0,(x+0.5)/k-0.5)),c=fx|0;fx-=c;var P=r*W+c,bg=(T[P]*(1-fx)+T[P+1]*fx)*(1-fy)+(T[P+W]*(1-fx)+T[P+W+1]*fx)*fy,v=g[y*w+x]*225/bg;v=v>255?255:v;o[y*w+x]=v;Z[o[y*w+x]]++}}
    var ti=0,su2=0;for(i=0;i<256;i++){su2+=Z[i];if(su2>w*h*0.012){ti=i;break}}ti=Math.min(ti,150);var LU=new Uint8Array(256);for(i=0;i<256;i++)LU[i]=Math.max(0,Math.min(255,(i-ti)*255/(212-ti)));for(i=0;i<w*h;i++)o[i]=LU[o[i]];return o}
  /* Wie gut liegen die Zeilen waagrecht? Beste Schräge in Grad und Güte */
  function schraeg(m,w,h,von,bis,st){var best={a:0,s:-1};for(var a=von;a<=bis+1e-6;a+=st){var t=Math.tan(a*Math.PI/180),R=new Float64Array(h+2*Math.ceil(Math.abs(t)*w)+4),of=t<0?Math.ceil(-t*w):0;for(var y=0;y<h;y++){var p=y*w;for(var x=0;x<w;x++)if(m[p+x])R[(y+t*x+of)|0]++}var s=0;for(var i=1;i<R.length;i++){var d=R[i]-R[i-1];s+=d*d}if(s>best.s)best={a:a,s:s}}return best}
  function drehen(m,w,h){var o=new Uint8Array(w*h);for(var y=0;y<h;y++)for(var x=0;x<w;x++)o[(w-1-x)*h+y]=m[y*w+x];return o}   /* 90° gegen den Uhrzeigersinn: w und h tauschen */
  function dunkel(g,n,t){var m=new Uint8Array(n);for(var i=0;i<n;i++)m[i]=g[i]<t?1:0;return m}

  /* Aufbereiten: Graubild → fertiges Bild für die Erkennung */
  function vorbereiten(g,w,h,anders){var info={};var Q=papier(g,w,h);info.papier=!!Q;if(!Q)Q=[[0,0],[w,0],[w,h],[0,h]];
    function L(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}var bw=Math.max(L(Q[0],Q[1]),L(Q[3],Q[2])),bh=Math.max(L(Q[0],Q[3]),L(Q[1],Q[2])),C=homo(Q,bw,bh);
    /* erster Blick bei höchstens 1100 Punkten: Drehung, Schräge, Schriftgrösse */
    var f=Math.min(1,1100/Math.max(bw,bh)),W=Math.max(8,Math.round(bw*f)),H=Math.max(8,Math.round(bh*f)),gk=g,wk=w,hk=h,ck=C,fk=Math.max(1,Math.floor(1/f));if(fk>1){var K=klein(g,w,h,fk);gk=K.g;wk=K.w;hk=K.h;ck=homo(Q.map(function(p){return [p[0]/fk,p[1]/fk]}),bw,bh)}
    var a=eben(zieh(gk,wk,hk,ck,W,H,[1/f,0,0,0,1/f,0]),W,H,24),m=dunkel(a,W*H,120),T=teile(m,W,H,6),i;
    /* grosse Flächen (Rand, Logo, Linien) stören die Schätzung */
    var rein=new Uint8Array(W*H);var hM=H*0.09;T=T.filter(function(t){var bb=t.x1-t.x0+1,hh=t.y1-t.y0+1;return hh<hM&&bb<W*0.25&&hh>3});
    T.forEach(function(t){for(var y=t.y0;y<=t.y1;y++)for(var x=t.x0;x<=t.x1;x++)if(m[y*W+x])rein[y*W+x]=1});
    var gr=info.papier?8:15,s0=schraeg(rein,W,H,-gr,gr,1),r90=drehen(rein,W,H),s9=schraeg(r90,H,W,-gr,gr,1),quer=s9.s*Math.min(1.6,Math.max(0.6,W/H))>s0.s*1.3;if(anders)quer=!quer;info.quer=quer;var s=quer?schraeg(r90,H,W,s9.a-0.75,s9.a+0.75,0.25):schraeg(rein,W,H,s0.a-0.75,s0.a+0.75,0.25);
    var win=Math.abs(s.a)<0.3?0:s.a;info.winkel=win;
    var hs=T.map(function(t){return quer?t.x1-t.x0+1:t.y1-t.y0+1}).filter(function(x){return x>4}).sort(function(p,q){return p-q}),zh=hs.length?hs[Math.floor(hs.length*0.62)]:14;info.zeichen=zh/f;info.teile=hs.filter(function(x){return x>6}).length;
    /* fertiges Bild: Grossbuchstaben etwa 34 Punkte hoch */
    var z=Math.max(0.35,Math.min(3.2,34/(zh/f))),AW=(quer?bh:bw)*z,AH=(quer?bw:bh)*z,pk=Math.sqrt(9.5e6/(AW*AH));if(pk<1){z*=pk;AW*=pk;AH*=pk}AW=Math.round(AW);AH=Math.round(AH);info.mass=z;
    var gz=g,wz=w,hz=h,cz=C,fz=Math.max(1,Math.floor(1/z+0.35));if(fz>1){K=klein(g,w,h,fz);gz=K.g;wz=K.w;hz=K.h;cz=homo(Q.map(function(p){return [p[0]/fz,p[1]/fz]}),bw,bh)}
    var c=Math.cos(win*Math.PI/180),d=Math.sin(win*Math.PI/180),mx=AW/2,my=AH/2,iz=1/z;
    /* Ausgabe → um die Mitte zurückdrehen → allenfalls Vierteldrehung → Rechteck */
    var A=[c*iz,d*iz,(mx-c*mx-d*my)*iz,-d*iz,c*iz,(my+d*mx-c*my)*iz],F=quer?[-A[3],-A[4],bw-A[5],A[0],A[1],A[2]]:A;
    var b=eben(zieh(gz,wz,hz,cz,AW,AH,F),AW,AH,32);
    return {g:b,w:AW,h:AH,info:info,kopf:function(){var o=new Uint8Array(AW*AH);for(var i=0,n=AW*AH;i<n;i++)o[i]=b[n-1-i];return o}}}

  function lesen(g,w,h,psm){var k=new TextEncoder().encode('P5\n'+w+' '+h+'\n255\n'),u=new Uint8Array(k.length+w*h);u.set(k);u.set(g.subarray(0,w*h),k.length);M.FS.writeFile('/input',u);
    api.SetPageSegMode(psm);if(api.SetImageFile(1,0)===1)throw new Error('Bild');api.SetSourceResolution(300);api.Recognize(null);var t=api.GetTSVText(0)||'',W=[],s=0,n=0;
    t.split('\n').forEach(function(z){var c=z.split('\t');if(c[0]!=='5')return;var x=c.slice(11).join('\t').trim(),k=+c[10];if(!x||k<0)return;W.push({t:x,k:k,b:+c[2],p:+c[3],l:+c[4],x:+c[6],y:+c[7],w:+c[8],h:+c[9]});var q=x.replace(/[^\p{L}\p{N}]/gu,'').length;s+=k*q;n+=q});return {W:W,k:n?s/n:0,n:n}}
  function laden(sch){if(akt===sch)return;if(api)api.End();else api=new M.TessBaseAPI();akt='';if(api.Init(null,sch,1)===-1)throw new Error('Modell');akt=sch;api.SetVariable('user_defined_dpi','300');api.SetVariable('debug_file','/dev/null')}
  /* der Streifen mit dem meisten Text, rund fünf Zeilen hoch: genügt, um die Schrift zu erkennen */
  function streifen(V){var w=V.w,h=V.h,H=Math.min(h,330),R=new Float64Array(h),y,x,su=0,best=-1,bi=0;for(y=0;y<h;y++){var c=0;for(x=0;x<w;x++)if(V.g[y*w+x]<110)c++;R[y]=c>w*0.4?0:Math.min(c,w*0.16)}for(y=0;y<h;y++){su+=R[y];if(y>=H)su-=R[y-H];if(y>=H-1&&su>best){best=su;bi=y-H+1}}return {g:V.g.slice(bi*w,(bi+H)*w),w:w,h:H}}
  self.onmessage=async function(ev){var d=ev.data;cur=d.id;try{
      if(d.wasm)M=await self.TesseractCore({wasmBinary:d.wasm,print:function(){},printErr:function(){},TesseractProgress:function(p){self.postMessage({id:cur,p:p})}});
      Object.keys(d.modelle||{}).forEach(function(k){M.FS.writeFile(k+'.traineddata',d.modelle[k])});
      var t0=Date.now(),psm=d.psm||6,V,t1,R,kopf=false;
      if(d.rgba){var n=d.w*d.h,g=new Uint8Array(n),q=d.rgba,i,j;for(i=0,j=0;i<n;i++,j+=4)g[i]=(q[j]*77+q[j+1]*151+q[j+2]*28)>>8;letzt=vorbereiten(g,d.w,d.h)}V=letzt;t1=Date.now();
      /* keine Buchstaben da (leeres Blatt, Tischplatte): nicht im Bildrauschen suchen, das dauert ewig */
      if(V.info.teile<8)return self.postMessage({id:d.id,ok:true,leer:true,W:[],E:[],k:0,n:0,w:V.w,h:V.h,schrift:d.schrift,info:V.info});
      if(d.welche){var S=streifen(V),E=d.welche.map(function(k){laden(k);var r=lesen(S.g,S.w,S.h,6);return {s:k,k:r.k,n:r.n}});return self.postMessage({id:d.id,ok:true,E:E,dauer:Date.now()-t0})}
      laden(d.schrift);R=lesen(V.g,V.w,V.h,psm);
      /* wenig verstanden: vielleicht steht das Bild auf dem Kopf */
      if(d.rgba&&(R.k<62||R.n<12)){var K=V.kopf(),R2=lesen(K,V.w,V.h,psm);if(R2.k*Math.min(1,R2.n/30)>R.k*Math.min(1,R.n/30)*1.12){R=R2;kopf=true;V.g=K}
        /* fast nichts verstanden: Liegt die Schrift quer? */
        if(R.k<45){var V3=vorbereiten(g,d.w,d.h,true),R3=lesen(V3.g,V3.w,V3.h,psm),k3=false;if(R3.k<62){K=V3.kopf();var R4=lesen(K,V3.w,V3.h,psm);if(R4.k>R3.k){R3=R4;V3.g=K;k3=true}}if(R3.k>R.k*1.2){R=R3;V=letzt=V3;kopf=k3}}}
      self.postMessage({id:d.id,ok:true,W:R.W,k:R.k,n:R.n,w:V.w,h:V.h,schrift:d.schrift,info:Object.assign({},V.info,{kopf:kopf,vor:t1-t0,ganz:Date.now()-t0}),bild:d.bild?V.g:null})}
    catch(e){self.postMessage({id:d.id,fehler:String(e&&e.message||e)})}}}

/* ---------- Aufruf aus der App ---------- */
function ocrStart(){if(OCR.w)return OCR.w;var kern=new TextDecoder().decode(ocrTeil('kern')),u=URL.createObjectURL(new Blob([kern,'\n;self.TesseractCore=TesseractCore;(',ocrArbeiter.toString(),')();'],{type:'text/javascript'})),w=OCR.w=new Worker(u);OCR.hat={};
  w.onmessage=function(ev){var d=ev.data,o=OCR.offen[d.id];if(!o)return;if(d.p!=null){if(o.p)o.p(d.p);return}delete OCR.offen[d.id];if(d.fehler)o.no(new Error(d.fehler));else o.ja(d)};
  w.onerror=function(e){Object.keys(OCR.offen).forEach(function(k){var o=OCR.offen[k];delete OCR.offen[k];o.no(new Error(e.message||'Worker'))});ocrEnde()};setTimeout(function(){URL.revokeObjectURL(u)},5000);return w}
/* Der Arbeiter braucht rund 100 MB Speicher: nach zwei Minuten Pause aufräumen. Wartende Aufrufe enden mit «ende» */
function ocrEnde(){try{if(OCR.w)OCR.w.terminate()}catch(e){}OCR.w=null;OCR.hat={};clearTimeout(OCR.t);Object.keys(OCR.offen).forEach(function(k){var o=OCR.offen[k];delete OCR.offen[k];o.no(new Error('ende'))})}
/* Auftrag an den Arbeiter; Programm und Netze gehen je einmal mit */
function ocrRuf(m,S,p,tr){clearTimeout(OCR.t);tr=tr||[];return new Promise(function(ja,no){var zeit=setTimeout(ocrEnde,OCR_MAX);try{var w=ocrStart();m.id=++OCR.n;m.modelle={};if(!OCR.hat.wasm){m.wasm=ocrTeil('wasm');tr.push(m.wasm.buffer);OCR.hat.wasm=1}S.forEach(function(s){if(OCR.hat[s])return;m.modelle[s]=ocrTeil(s);tr.push(m.modelle[s].buffer);OCR.hat[s]=1});
      OCR.offen[m.id]={ja:function(d){clearTimeout(zeit);OCR.t=setTimeout(ocrEnde,120000);ja(d)},no:function(e){clearTimeout(zeit);if(e.message!=='ende')ocrEnde();no(e)},p:p};w.postMessage(m,tr)}catch(e){clearTimeout(zeit);no(e)}})}
/* bild: neues Foto; null: das zuletzt aufbereitete nochmals lesen (andere Schrift oder andere Aufteilung) */
function ocrLesen(bild,o){o=o||{};var s=o.schrift||ocrSchrift(),m={schrift:s,psm:o.psm,bild:o.bild},tr=[];
  if(bild){var w0=bild.width,h0=bild.height,f=Math.min(1,3000/Math.max(w0,h0)),c=document.createElement('canvas'),x;c.width=Math.max(1,Math.round(w0*f));c.height=Math.max(1,Math.round(h0*f));x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(bild,0,0,c.width,c.height);
    m.rgba=x.getImageData(0,0,c.width,c.height).data;m.w=c.width;m.h=c.height;tr.push(m.rgba.buffer);c.width=c.height=1}
  return ocrRuf(m,[s],o.p,tr)}
/* Foto lesen und dabei die Schrift selbst bestimmen: zuerst die der App. Die Netze der anderen Schriften verstehen auch lateinische Buchstaben, aber ohne
   Akzente: Steht keine eigene Schrift da, liest das lateinische Netz nochmals. Versteht die App wenig, entscheidet ein Streifen des Bildes. */
var OCR_EIGEN={cyr:/\p{Script=Cyrillic}/gu,arb:/\p{Script=Arabic}/gu,dev:/\p{Script=Devanagari}/gu,hant:/\p{Script=Han}/gu,jpan:/[\p{Script=Hiragana}\p{Script=Katakana}]/gu,thai:/\p{Script=Thai}/gu};
/* Andere Schrift: Zahlen, Daten und lateinische Namen liest das lateinische Netz besser. Es zählt je Wort die Lesart, bei der sich das Netz sicherer ist */
function ocrMisch(R,A){var weg={},neu=[];A.W.forEach(function(a){if(a.k<55||!/[\p{L}\p{N}]/u.test(a.t))return;var T=[],n=0,k=0;R.W.forEach(function(w,i){var x=Math.min(a.x+a.w,w.x+w.w)-Math.max(a.x,w.x),y=Math.min(a.y+a.h,w.y+w.h)-Math.max(a.y,w.y);if(x>0&&y>0&&x*y>0.5*Math.min(a.w*a.h,w.w*w.h))T.push(i)});if(!T.length||T.some(function(i){return weg[i]}))return;
    T.forEach(function(i){var w=R.W[i];n+=w.w;k+=w.k*w.w});k/=n;var t=T.map(function(i){return R.W[i].t}).join(''),eigen=(t.match(OCR_EIGEN[R.schrift])||[]).length;if(n>a.w*1.35||n<a.w*0.6||/№/.test(t))return;var zif=/\d/.test(t)&&/\d/.test(a.t);if(a.k<k+(!eigen?-12:zif?-5:8))return;if(eigen&&!zif&&/\d/.test(t+a.t))return;
    var z=R.W[T[0]];T.forEach(function(i){weg[i]=1});neu.push({t:a.t,k:a.k,b:z.b,p:z.p,l:z.l,x:a.x,y:a.y,w:a.w,h:a.h})});
  if(neu.length)R.W=R.W.filter(function(w,i){return !weg[i]}).concat(neu);return R}
function ocrAndere(R){var s=R.schrift,t=R.W.map(function(w){return w.t}).join(''),z=function(re){return (t.match(re)||[]).length},n=z(/\p{L}/gu)*0.08,han=z(OCR_EIGEN.hant),kana=z(OCR_EIGEN.jpan);if(s==='lat')return '';
  if(s==='hant')return kana>n?'jpan':han<n?'lat':'';return z(OCR_EIGEN[s])>=n?'':s==='jpan'&&han>n*3?'hant':'lat'}
async function ocrFoto(bild,p){var s=ocrSchrift(),R=await ocrLesen(bild,{schrift:s,p:p}),R2,b;if(R.leer)return R;
  if(R.k<74||R.n<12){var A=OCR_SCHRIFT.map(function(x){return x[0]}),W=await ocrRuf({welche:A},A,null),e0=0,B=null;W.E.forEach(function(e){var v=e.k*Math.min(1,e.n/12);if(e.s===s)e0=v;if(e.s==='lat')v+=3;if(!B||v>B.v)B={s:e.s,v:v}});
    if(B&&B.s!==s&&B.v>=e0+(B.s==='lat'?2:9)){R2=await ocrLesen(null,{schrift:B.s,p:p});if(R2.k>R.k+(B.s==='lat'?-6:6))R=R2}}
  if((b=ocrAndere(R))){R2=await ocrLesen(null,{schrift:b,p:p});if(R2.k>R.k-20)R=R2}
  return R.schrift==='lat'?R:ocrMisch(R,await ocrLesen(null,{schrift:'lat',p:p}))}
/* Wörter → dieselben Zeilen wie aus einem PDF, damit derselbe Leser (buTextLesen) sie versteht. Arabische Wörter kommen von rechts nach links zusammen,
   chinesische, japanische und thailändische ohne Lücke. */
/* Das Netz gibt bei seltenen Akzenten manchmal beide Lesarten aus: «Narzeędzia», «OWOỌ» */
function ocrDoppelt(t){if(!/[^\x00-\x7f]/.test(t))return t;t=t.normalize('NFD').replace(/([aeiouszcn])(?=\1[\u0300-\u0307\u0309-\u0328])/gi,'').replace(/([aeiou])([\u0323\u0328])\1(?![\u0300-\u036f])/gi,'$1$2');if(/^(ig|yo)$/.test(uiL()))t=t.replace(/\u0328/g,'\u0323');return t.normalize('NFC')}
function ocrZeilen(R){var Z={},L=[],it=[],tief=/^(hant|jpan|thai|dev)$/.test(R.schrift)?6:20;R.W.forEach(function(w){if(w.k<tief&&!/\d/.test(w.t))return;if(R.schrift==='lat')w.t=ocrDoppelt(w.t);var k=w.b+'.'+w.p+'.'+w.l;if(!Z[k])L.push(Z[k]=[]);Z[k].push(w)});
  L.forEach(function(z){var hs=z.filter(function(w){return /[\p{L}\p{N}]/u.test(w.t)}).map(function(w){return w.h}).sort(function(a,b){return a-b}),h=hs[Math.floor(hs.length*0.5)];if(!h)return;z.sort(function(a,b){return a.x-b.x});var S=[],y=0,n=0;
    z.forEach(function(w){if(!/[\p{L}\p{N}\p{M}]/u.test(w.t)&&z.length>1&&!/^[%€$£¥₺₹฿₽–-][.:,;]?$/.test(w.t))return;y+=w.y+w.h/2;n++;var v=S[S.length-1];if(v&&w.x-v.x1<1.7*h){v.W.push(w);v.x1=Math.max(v.x1,w.x+w.w)}else S.push({W:[w],x0:w.x,x1:w.x+w.w})});if(!n)return;
    S.forEach(function(s){var ar=s.W.some(function(w){return /[\u0600-\u06ff]/.test(w.t)}),W=ar?s.W.slice().reverse():s.W,t='';W.forEach(function(w){var x=ocrZahl(w.t),eng=/[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff]$/.test(t)&&/^[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff]/.test(x)||/^\p{M}/u.test(x);t+=(t&&!eng?' ':'')+x});
      it.push({str:t,width:s.x1-s.x0,height:h,transform:[h,0,0,h,s.x0,-y/n]})})});
  return bbZeilen(it)}
/* Verwechslungen in Beträgen: O und 0, l und 1, S und 5, B und 8, Strichpunkt und Komma, Doppelpunkt und Punkt */
function ocrZahl(t){var u=t.replace(/[`´'’_~.,-]+$/,'').replace(/^[`´'’_~]+/,'');if(/^\D{0,2}\d{1,3}(?:[;.,:]\d{3})+[;.,:]\d\d$/.test(u))return u.replace(/;/g,',').replace(/:/g,'.');
  if(/^[-+(]?[\dOoQlI|SB]{1,3}(?:['’.,]?[\dOoQlI|SB]{3})*[.,][\dOoQlI|SB]{2}[)A-D]?$/.test(u)&&(u.match(/\d/g)||[]).length>=2)return u.replace(/[OoQ]/g,'0').replace(/[lI|]/g,'1').replace(/S/g,'5').replace(/B(?=.)/g,'8');return t}
/* ---------- Spesen: Quittung fotografiert → Betrag, Datum und Geschäft stehen schon da ----------
   Gefüllt werden nur leere oder unberührte Felder. Findet die App nichts, bleibt alles wie bisher. */
async function spLesen(im){var sp=SPE,b=$('#spBetrag'),d=$('#spDatum'),t=$('#spText'),f=$('#spFotos');if(!sp||!b||!d||!t||!f||!buLesbar()||num(b.value)>0)return;
  var h=document.getElementById('spLese'),d0=d.value,da=false;if(h)h.remove();h=document.createElement('p');h.id='spLese';h.className='hint';h.style.margin='6px 0 0';h.innerHTML='<span>Beleg wird gelesen …</span>';f.parentNode.insertBefore(h,f.nextSibling);
  try{var o=await buFotoText(im);if(SPE!==sp||!b.isConnected||!o)return h.remove();
    if(o.betrag>0&&!(num(b.value)>0)&&(!o.cur||o.cur===bbCur())){b.value=(o.betrag%1?o.betrag.toFixed(2):String(o.betrag)).replace('.',DZ());da=true}
    if(o.datum&&d.value===d0&&o.datum<=todayISO()&&o.datum!==d0){d.value=o.datum;da=true}if(o.name&&!t.value.trim()){t.value=o.name;da=true}
    if(da)h.innerHTML='<span>Mit der Texterkennung gelesen. Bitte jede Angabe mit dem Beleg vergleichen.</span>';else h.remove()}
  catch(e){if(!e||e.message!=='ende')console.warn('Texterkennung',e);h.remove()}}

