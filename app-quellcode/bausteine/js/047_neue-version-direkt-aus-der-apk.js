/* ⟪Baustein apkupd⟫ */

/* 2.9.2: Update auch direkt aus der APK (Davids-APP-….apk). Die APK ist ein ZIP; darin liegt die signierte
   App-Datei unter assets/public/index.html. Sie wird herausgelöst und genau wie eine HTML-Datei geprüft. */
async function apkIndexHtml(f){
  var u=new Uint8Array(await f.arrayBuffer()),dv=new DataView(u.buffer,u.byteOffset,u.byteLength),n=u.length,e=-1;
  for(var i=n-22;i>=Math.max(0,n-70000);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
  if(e<0)throw new Error('zip');
  var cnt=dv.getUint16(e+10,true),p=dv.getUint32(e+16,true),td=new TextDecoder();
  for(var k=0;k<cnt;k++){
    if(dv.getUint32(p,true)!==0x02014b50)throw new Error('zip');
    var meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);
    var name=td.decode(u.subarray(p+46,p+46+nl));
    if(name==='assets/public/index.html'){
      var d0=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),raw=u.subarray(d0,d0+csz);
      if(meth===0)return raw.slice();
      if(meth!==8||typeof DecompressionStream==='undefined')throw new Error('inflate');
      var st=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(st).arrayBuffer());
    }
    p+=46+nl+xl+cl;
  }
  throw new Error('noindex');
}
var auPickFileApk=auPickFile;
auPickFile=async function(f){
  var isApk=false;
  try{if(/\.apk$/i.test(f.name||''))isApk=true;else{var h=new Uint8Array(await f.slice(0,2).arrayBuffer());isApk=h[0]===0x50&&h[1]===0x4b}}catch(e){}
  if(!isApk)return auPickFileApk.apply(this,arguments);
  var F={name:f.name,size:f.size,info:null,bytes:null,err:''};AU.file=F;try{auPaint()}catch(e){}
  try{var html=await apkIndexHtml(f);
    var nf=new File([html],String(f.name||'App.apk').replace(/\.apk$/i,'')+'.html',{type:'text/html'});
    return auPickFileApk.call(this,nf);
  }catch(e){F.err=e&&e.message==='inflate'?'Diese APK lässt sich in diesem Browser nicht entpacken. Bitte die HTML-Datei wählen.':'In dieser APK wurde keine App-Datei gefunden.';if(AU.file===F)try{auPaint()}catch(e2){}}
};

