import asyncio,sys
from playwright.async_api import async_playwright
async def main(lg):
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        await pg.goto('file://'+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/out_%s.html'%lg); await pg.wait_for_timeout(500)
        await pg.evaluate("""()=>{document.querySelectorAll('[data-after]').forEach(function(e){var r=document.getElementById(e.dataset.after),pg=e.closest('.pg');var pb=pg.getBoundingClientRect().top;var need=r.getBoundingClientRect().bottom-pb+16;var cur=e.offsetTop;if(need>cur)e.style.top=need+'px'})}""")
        # Ueberlauf pruefen
        r=await pg.evaluate("""()=>[...document.querySelectorAll('.pg')].map((p,i)=>{var ft=p.querySelector('.ft');var lim=ft?ft.getBoundingClientRect().top:p.getBoundingClientRect().bottom;var bad=[...p.querySelectorAll('.abs,table,.box,h3,p,li')].filter(e=>e.getBoundingClientRect().bottom>lim-2&&!e.closest('.cover')).length;return bad?('S'+(i+1)+':'+bad):''}).filter(Boolean)""")
        print('overflow',r)
        await pg.pdf(path=__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/ANL_%s.pdf'%lg,prefer_css_page_size=True,print_background=True)
        await b.close()
asyncio.run(main(sys.argv[1]))
