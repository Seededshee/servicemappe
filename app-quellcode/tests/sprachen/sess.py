# python3 sess.py steps.py [m]  -- steps.py defines async def run(pg, S) ; S(name) screenshots
import asyncio, sys, os, importlib.util
W=os.environ.get('TESTDIR','.')
for _d in ('profil','downloads','bilder'): os.makedirs(os.path.join(W,_d),exist_ok=True)
from playwright.async_api import async_playwright
async def main():
    mobile=len(sys.argv)>2 and sys.argv[2]=='m'
    async with async_playwright() as p:
        vp={'width':412,'height':900} if mobile else {'width':1360,'height':860}
        ctx=await p.chromium.launch_persistent_context(os.path.join(W,'profil'),executable_path='/usr/bin/google-chrome',args=['--no-sandbox'],viewport=vp,device_scale_factor=2,accept_downloads=True,locale='de-CH',timezone_id='Europe/Zurich',has_touch=mobile,is_mobile=mobile)
        pg=ctx.pages[0] if ctx.pages else await ctx.new_page()
        pg.on('console', lambda m: print('ERR',m.text[:200]) if m.type=='error' else None)
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        async def dl(d):
            await d.save_as(os.path.join(W,'downloads')+'/'+d.suggested_filename); print('DOWNLOAD',d.suggested_filename)
        pg.on('download', lambda d: asyncio.ensure_future(dl(d)))
        await pg.goto(os.environ.get('APPURL','http://localhost:8765/app.html')); await pg.wait_for_timeout(2500)
        if await pg.locator('#sprOk').count():
            await pg.click('[data-spr="'+__import__('os').environ.get('UILANG','de')+'"]'); await pg.click('#sprOk'); await pg.wait_for_timeout(2000)
        if await pg.locator('#pw').count() and await pg.locator('#pw').is_visible():
            await (pg.select_option('#lgName',value=__import__('os').environ.get('APPUSER','Admin')) if await pg.evaluate("document.querySelector('#lgName').tagName")=='SELECT' else pg.fill('#lgName','Admin')); await pg.fill('#pw',__import__('os').environ.get('APPPW','Demo-Pass1!')); await pg.press('#pw','Enter'); await pg.wait_for_timeout(2500)
        async def S(n, full=False):
            await pg.wait_for_timeout(700); await pg.screenshot(path=os.path.join(W,'bilder',n+'.png'), full_page=full); print('SHOT',n)
        async def T(n=1500):
            t=await pg.evaluate("document.body.innerText"); print('---TEXT---\n'+t[:n])
        async def V():
            print(await pg.evaluate("({inputs:[...document.querySelectorAll('input,textarea,select')].filter(e=>e.offsetParent).map(e=>[e.id,e.type,e.placeholder,(e.labels&&e.labels[0]?e.labels[0].innerText:'').slice(0,40)]),btns:[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.innerText.trim().slice(0,30))})"))
        spec=importlib.util.spec_from_file_location('st',sys.argv[1]); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        try:
            await m.run(pg,S,T,V)
        except Exception as e:
            print('EXC',e); await pg.screenshot(path=os.path.join(W,'bilder','_fehler.png')); await T(2000)
        await pg.wait_for_timeout(1500)
        await ctx.close()
asyncio.run(main())
