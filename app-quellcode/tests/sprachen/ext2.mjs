import fs from 'fs'; import * as acorn from 'acorn'; import * as walk from 'acorn-walk';
const html=fs.readFileSync(process.argv[2],'utf8');
const re=/<script(?![^>]*type="text\/plain")(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/g; let m; const set=new Set();
const add=v=>{ if(!v) return; v.split(/<[^>]*>|<|>/).forEach(p=>{p=p.replace(/\s+/g,' ').trim(); if(p.length>1&&p.length<600&&/[a-zäöüß]{2}/.test(p)) set.add(p)})};
while((m=re.exec(html))){ if(m[1].length<200)continue; let ast; try{ast=acorn.parse(m[1],{ecmaVersion:2022});}catch(e){console.error('parse',e.message);continue}
 walk.full(ast,n=>{ if(n.type==='Literal'&&typeof n.value==='string') add(n.value);
  if(n.type==='TemplateLiteral') n.quasis.forEach(q=>add(q.value.cooked));});
}
// static HTML body text
html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').split(/<[^>]*>/).forEach(p=>{p=p.replace(/\s+/g,' ').trim(); if(p.length>1&&p.length<600&&/[a-zäöüß]{2}/.test(p)) set.add(p)});
fs.writeFileSync('./ui_lits2.json',JSON.stringify([...set]));
console.log(set.size);
