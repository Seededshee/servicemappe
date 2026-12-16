import json,os
L=os.environ.get('CL','it')
GRAB=r"""()=>{var out=[];var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null),n;
 while((n=w.nextNode())){var p=n.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)||!p.offsetParent||p.closest('.notr'))continue;var t=n.nodeValue.replace(/\s+/g,' ').trim();if(t.length>1&&/[A-Za-zÄÖÜäöü]{2}/.test(t))out.push(t)}
 document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(function(i){if(i.offsetParent)out.push('PH:'+i.placeholder)});
 document.querySelectorAll('select:not(.notr) option').forEach(function(o){var t=o.textContent.trim();if(t&&o.parentNode.offsetParent)out.push('OPT:'+t)});
 return out}"""
async def run(pg,S,T,V):
    res={}
    async def setl(l):
        await pg.evaluate("localStorage.setItem('davidsapp.uilang','%s');uiRefresh()"%l); await pg.wait_for_timeout(500)
    async def both(key):
        await setl('de'); await pg.wait_for_timeout(300); de=await pg.evaluate(GRAB)
        await setl(L); x=await pg.evaluate(GRAB)
        same=[t for t in set(x) if t in set(de)]
        res[key]=same
    await setl('de')
    aid=await pg.evaluate("(()=>{var A=recs('auftrag').filter(a=>a.status!=='abgeschlossen');return A[0].id})()")
    for ty in ['SF','SR','WR','IA']:
        info=await pg.evaluate("""(ty)=>{S.stack=[];S.view='home';var a=rec('%s');go('auftrag',{id:a.id,asec:'termine'});var ne=neuerEinsatz(a,ty,null,'laufend');go('einsatz',{eid:ne.id,section:'kunde'});return {eid:ne.id,secs:SCHEMA[ty].sections.map(s=>s.id)}}"""%aid,ty)
        for sid in info['secs']:
            await pg.evaluate("(a)=>{closeDialog();go('einsatz',{eid:a[0],section:a[1]})}",[info['eid'],sid]); await pg.wait_for_timeout(500)
            await both(ty+'/'+sid)
            # Mehrfachauswahl-Dialoge oeffnen
            n=await pg.evaluate("document.querySelectorAll('#content [data-act=\"ms-open\"], #content .msel, #content [data-act=\"vorl\"]').length")
        await pg.evaluate("closeDialog()")
    for asec in ['termine','vorb','kv','rech','docs','ueb','bestell','vk']:
        await pg.evaluate("(a)=>{closeDialog();S.stack=[];S.view='home';go('auftrag',{id:a,asec:'%s'})}"%asec,aid); await pg.wait_for_timeout(500)
        await both('auftrag/'+asec)
    await setl('de')
    json.dump(res,open(''+os.environ.get('TESTDIR','.')+'/ex_%s.json'%L,'w'),ensure_ascii=False,indent=0)
    allt={}
    for k,v in res.items():
        for t in v: allt.setdefault(t,k)
    print('N',len(allt))
    for t,k in sorted(allt.items(),key=lambda x:x[1]): print(k,'|',t[:150])
