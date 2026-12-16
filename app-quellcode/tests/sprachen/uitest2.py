import json
GER=r"""()=>{var out={};var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null),n;
 while((n=w.nextNode())){var p=n.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)||!p.offsetParent)continue;var t=n.nodeValue.replace(/\s+/g,' ').trim();if(/[äöüß]|\b(und|der|die|das|mit|von|für|noch|nicht|ist)\b/.test(t))out[t]=1}
 return Object.keys(out)}"""
async def run(pg,S,T,V):
    await pg.evaluate("localStorage.setItem('davidsapp.uilang','en');uiRefresh()"); await pg.wait_for_timeout(1500)
    rest=set()
    for nv in ['Orders','Customers','Invoices','Admin','Today','Documents','Time tracking','Expenses']:
        try: await pg.locator('nav button, aside button').filter(has_text=nv).first.click(timeout=3000); await pg.wait_for_timeout(900); rest|=set(await pg.evaluate(GER))
        except Exception as e: print('fail',nv,str(e)[:60])
    await pg.locator('nav button, aside button').filter(has_text='Orders').first.click(); await pg.wait_for_timeout(500)
    await pg.locator('main').get_by_text('00002').first.click(timeout=3000); await pg.wait_for_timeout(900); rest|=set(await pg.evaluate(GER)); await S('v26')
    print(len(rest)); print(json.dumps(sorted(rest)[:40],ensure_ascii=False))
    await pg.evaluate("localStorage.setItem('davidsapp.uilang','de')")
