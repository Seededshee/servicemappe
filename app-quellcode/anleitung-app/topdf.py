import asyncio,sys
from playwright.async_api import async_playwright
async def main(lg):
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        await pg.goto('file://'+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/out_%s.html'%lg); await pg.wait_for_timeout(500)
        await pg.evaluate("""()=>{document.querySelectorAll('[data-after]').forEach(function(e){var r=document.getElementById(e.dataset.after),pg=e.closest('.pg');var pb=pg.getBoundingClientRect().top;var need=r.getBoundingClientRect().bottom-pb+16;var cur=e.offsetTop;if(need>cur)e.style.top=need+'px'})}""")
        # Titelseite: Einleitung darf die Handybilder nicht berühren (erst Bilder tiefer und kleiner, zuletzt kleinere Schrift)
        r0=await pg.evaluate("""()=>{var c=document.querySelector('.cover');if(!c)return '';var t=c.querySelector('.in'),p1=c.querySelector('.ph1'),p2=c.querySelector('.ph2'),bt=c.querySelector('.bt'),sb=c.querySelector('.sub');
          var cb=c.getBoundingClientRect().top;t.style.top=Math.min(460,sb.getBoundingClientRect().bottom-cb+22)+'px';
          var fs=parseFloat(getComputedStyle(t).fontSize),w0=p1.getBoundingClientRect().width,f=1,n=0;
          function fit(){var tb=t.getBoundingClientRect().bottom-cb,top1=Math.max(540,tb+18);p1.style.width=p2.style.width=(w0*f)+'px';p1.style.top=top1+'px';p2.style.top=(top1+84*f)+'px';
            return p2.getBoundingClientRect().bottom<=bt.getBoundingClientRect().top-8}
          while(!fit()&&f>0.8){f-=0.02}
          while(!fit()&&n<8){fs-=0.5;t.style.fontSize=fs+'px';n++}
          return 'cover fs '+fs+' f '+f.toFixed(2)}""")
        print(r0)
        # Seiten mit Ueberlauf: Schrift der betroffenen Spalten schrittweise etwas kleiner (hoechstens 12 %)
        r1=await pg.evaluate("""()=>{var out=[];
          function after(pg){pg.querySelectorAll('[data-after]').forEach(function(e){var r=document.getElementById(e.dataset.after);var pb=pg.getBoundingClientRect().top;if(!e.dataset.top0)e.dataset.top0=e.offsetTop;var need=r.getBoundingClientRect().bottom-pb+16;e.style.top=Math.max(+e.dataset.top0,need)+'px'})}
          function bad(pg){var lim=pg.querySelector('.ft').getBoundingClientRect().top-2;return [...pg.querySelectorAll('.abs')].filter(e=>e.getBoundingClientRect().bottom>lim)}
          document.querySelectorAll('.pg').forEach(function(pg,i){if(pg.classList.contains('cover'))return;var B=bad(pg);if(!B.length)return;
            var T=[];B.forEach(function(e){e.querySelectorAll('p,li,h3,td,th,.chip,.chip2,.k').forEach(function(t){if(!t.dataset.fs0)t.dataset.fs0=parseFloat(getComputedStyle(t).fontSize);T.push(t)})});
            var f=1;while(bad(pg).length&&f>0.885){f-=0.02;T.forEach(function(t){t.style.fontSize=(t.dataset.fs0*f)+'px'});after(pg)}
            out.push('S'+(i+1)+':'+f.toFixed(2))});return out}""")
        if r1: print('verkleinert',r1)
        # Ueberlauf pruefen
        r=await pg.evaluate("""()=>[...document.querySelectorAll('.pg')].map((p,i)=>{var ft=p.querySelector('.ft');var lim=ft?ft.getBoundingClientRect().top:p.getBoundingClientRect().bottom;var bad=[...p.querySelectorAll('.abs,table,.box,h3,p,li')].filter(e=>e.getBoundingClientRect().bottom>lim-2&&!e.closest('.cover')).length;return bad?('S'+(i+1)+':'+bad):''}).filter(Boolean)""")
        print('overflow',r)
        D=__import__('os').path.dirname(__import__('os').path.abspath(__file__))
        await pg.pdf(path=D+'/ANL_%s.pdf'%lg,prefer_css_page_size=True,print_background=True)
        # Option A: dieselbe Seite ohne Bilder (Platzhalter in gleicher Grösse) und die Lage jedes Bildes in pt
        lage=await pg.evaluate("""()=>{var W='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
          var P=[...document.querySelectorAll('.pg')],out=[];
          P.forEach(function(pg,i){var pr=pg.getBoundingClientRect();pg.querySelectorAll('img[data-n]').forEach(function(im){var r=im.getBoundingClientRect(),cs=getComputedStyle(im);
            out.push({p:i,n:im.dataset.n,x:+(((r.left-pr.left)*0.75).toFixed(2)),y:+(((r.top-pr.top)*0.75).toFixed(2)),w:+((r.width*0.75).toFixed(2)),h:+((r.height*0.75).toFixed(2)),r:+((parseFloat(cs.borderTopLeftRadius)||0)*0.75).toFixed(2),b:+((parseFloat(cs.borderTopWidth)||0)*0.75).toFixed(2)});
            im.style.width=r.width+'px';im.style.height=r.height+'px';im.style.background=im.dataset.n==='icon.png'?'transparent':'#ffffff';im.src=W;if(im.dataset.n==='icon.png')im.style.visibility='hidden'})});
          return out}""")
        await pg.wait_for_timeout(200)
        await pg.pdf(path=D+'/ANLT_%s.pdf'%lg,prefer_css_page_size=True,print_background=True)
        # Text je Seite und Überschrift für die Suche der App (anlS_xx): [Seite, Überschrift, Absatz]
        txt=await pg.evaluate("""()=>{var out=[];document.querySelectorAll('.pg').forEach(function(pg,i){var h='';var tl=pg.querySelector('h1,h2');if(tl)h=tl.innerText;
          pg.querySelectorAll('h1,h2,h3,h4,p,li,td,.k,.box').forEach(function(e){if(/^H[1-4]$/.test(e.tagName)){h=e.innerText.replace(/\\s+/g,' ').trim();return}
            if(e.closest('.ft')||(e.classList.contains('box')&&e.querySelector('p,li,h3'))||(e.tagName==='LI'&&e.querySelector('p'))||(e.classList.contains('k')&&e.closest('p,li,td')))return;
            var t=e.innerText.replace(/\\s+/g,' ').trim();if(t.length>12)out.push([i+1,h,t])})});return out}""")
        open(D+'/ANLS_%s.json'%lg,'w').write(__import__('json').dumps(txt,separators=(',',':'),ensure_ascii=False))
        open(D+'/ANLT_%s.json'%lg,'w').write(__import__('json').dumps(lage,separators=(',',':')))
        await b.close()
asyncio.run(main(sys.argv[1]))
