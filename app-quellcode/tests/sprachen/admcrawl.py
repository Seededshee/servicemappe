import json,os
L=os.environ.get('CL','it')
GER=r"""()=>{var out={};var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null),n;
 while((n=w.nextNode())){var p=n.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)||!p.offsetParent)continue;var t=n.nodeValue.replace(/\s+/g,' ').trim();if(t.length>1&&(/[äöüßÄÖÜ]/.test(t)||/\b(und|der|die|das|mit|von|für|noch|nicht|ist|ein|eine|Datei|Gerät|Auftrag|Kunde|Kunden|anlegen|erstellen|speichern|hochladen|Anzeigen|Herunterladen|Einrichten|Angemeldet|Bitte|Neue?r?|Person|Monat|Jahr)\b/.test(t)))out[t]=1}
 document.querySelectorAll('select:not(.notr) option').forEach(function(o){var t=o.textContent.trim();if(/[äöüß]|\b(und|der|die|das)\b/.test(t))out['OPT:'+t]=1});
 return Object.keys(out)}"""
OVF="""(()=>{var r=[];document.querySelectorAll('main table').forEach(function(t){var p=t.parentElement;r.push(getComputedStyle(p).overflowX+':'+p.scrollWidth+'/'+p.clientWidth)});return r.join(' ')})()"""
async def run(pg,S,T,V):
    await pg.evaluate("localStorage.setItem('davidsapp.uilang','%s');uiRefresh()"%L); await pg.wait_for_timeout(1200)
    rest={};ovf={}
    async def grab(where):
        for t in await pg.evaluate(GER):
            if any(a in t for a in ['Marktgasse','Seestrasse','Musterstrasse','Dübendorf','Zürich','Dorfstrasse','Winterthur','Herr ','Muster','Beispiel','Testmann']): continue
            rest.setdefault(t,where)
        ovf[where]=await pg.evaluate(OVF)
    async def admin():
        await pg.evaluate("document.querySelector('[data-act=\"nav\"][data-t=\"admin\"]').click()"); await pg.wait_for_timeout(600)
    await admin(); await grab('admin')
    tiles=await pg.evaluate("[...document.querySelectorAll('[data-act=\"adm-tile\"]')].map(e=>e.dataset.t)")
    dirs=await pg.evaluate("[...document.querySelectorAll('[data-act=\"adm-dir\"]')].map(e=>e.dataset.d)")
    for t in tiles:
        await admin(); await pg.evaluate("document.querySelector('[data-act=\"adm-tile\"][data-t=\"%s\"]').click()"%t); await pg.wait_for_timeout(700); await grab(t)
    for d in dirs:
        await admin(); await pg.evaluate("document.querySelector('[data-act=\"adm-dir\"][data-d=\"%s\"]').click()"%d); await pg.wait_for_timeout(600); await grab('dir:'+d)
        subs=await pg.evaluate("[...document.querySelectorAll('[data-act=\"adm-tile\"]')].map(e=>e.dataset.t)")
        for s in subs:
            await admin(); await pg.evaluate("document.querySelector('[data-act=\"adm-dir\"][data-d=\"%s\"]').click()"%d); await pg.wait_for_timeout(400)
            try:
                await pg.evaluate("document.querySelector('[data-act=\"adm-tile\"][data-t=\"%s\"]').click()"%s); await pg.wait_for_timeout(800); await grab(d+'/'+s)
            except Exception as e: print('err',s,str(e)[:60])
    for nav in ['einst','dash','kal','alle','kunden','rech','docs','mail','spesen','zeit','katalog']:
        await pg.evaluate("var b=document.querySelector('[data-act=\"nav\"][data-t=\"%s\"]');b&&b.click()"%nav); await pg.wait_for_timeout(800); await grab('nav:'+nav); await pg.keyboard.press('Escape')
    json.dump({'rest':rest,'ovf':ovf},open(os.path.join(os.environ.get('TESTDIR','.'),'crawl_%s.json'%L),'w'),ensure_ascii=False,indent=0)
    print('N',len(rest))
    for k,v in rest.items(): print(v,'|',k[:160])
    await pg.evaluate("localStorage.setItem('davidsapp.uilang','de')")
