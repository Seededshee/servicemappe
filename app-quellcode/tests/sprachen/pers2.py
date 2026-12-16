async def run(pg,S,T,V):
    for L in ['de','it']:
        await pg.set_viewport_size({'width':1360,'height':860}); await pg.wait_for_timeout(300)
        await pg.evaluate("localStorage.setItem('davidsapp.uilang','%s');uiRefresh()"%L); await pg.wait_for_timeout(800)
        await pg.evaluate("document.querySelector('[data-act=\"nav\"][data-t=\"admin\"]').click()"); await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('[data-act=\"adm-dir\"][data-d=\"ma\"]').click()"); await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('[data-act=\"adm-tile\"][data-t=\"personen\"]').click()"); await pg.wait_for_timeout(900)
        await pg.set_viewport_size({'width':412,'height':900}); await pg.wait_for_timeout(800)
        info=await pg.evaluate("""(()=>{var t=document.querySelector('main table');if(!t)return 'no table';var r=[];for(var e=t;e&&e!==document.body;e=e.parentElement){var cs=getComputedStyle(e);r.push(e.tagName+'.'+e.className+' ox='+cs.overflowX+' sw='+e.scrollWidth+' cw='+e.clientWidth)}return r.slice(0,3).join(' | ')})()""")
        print('INFO',L,info)
        await pg.evaluate("var t=document.querySelector('main table');t&&t.scrollIntoView()"); await S('pers_'+L)
    await pg.evaluate("localStorage.setItem('davidsapp.uilang','de')")
