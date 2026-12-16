import json
from uitest2 import GER
async def run(pg,S,T,V):
    await pg.evaluate("localStorage.setItem('davidsapp.uilang','en');uiRefresh()"); await pg.wait_for_timeout(1500)
    rest=set()
    async def grab(): 
        nonlocal rest; rest|=set(await pg.evaluate(GER))
    nav=lambda t: pg.locator('nav button, aside button').filter(has_text=t).first
    for t in ['New entry','Calendar','Customers','Mail and contacts','Product catalogue']:
        try: await nav(t).click(timeout=3000); await pg.wait_for_timeout(900); await grab(); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        except Exception as e: print('fail',t,str(e)[:50])
    await nav('Admin').click(); await pg.wait_for_timeout(800)
    hs=await pg.locator('main button, main .tile, main summary').all()
    for h in hs[:40]:
        try: await h.click(timeout=1500); await pg.wait_for_timeout(500); await grab(); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        except Exception: pass
    await S('v27adm')
    await nav('Customers').click(); await pg.wait_for_timeout(600)
    try: await pg.locator('main').get_by_text('Muster').first.click(timeout=3000); await pg.wait_for_timeout(900); await grab(); await S('v27kd')
    except Exception as e: print('kd',str(e)[:60])
    rest={r for r in rest if not any(a in r for a in ['Marktgasse','Seestrasse','Musterstrasse','Dübendorf','Zürich'])}
    print(len(rest)); print(json.dumps(sorted(rest),ensure_ascii=False)[:4000])
    await pg.evaluate("localStorage.setItem('davidsapp.uilang','de')")
