# Briefanger-Test: Sicherung erstellen und auf einem neuen Handy wiederherstellen (Server startet selber).
# Start: python3 tests/backup.py
# Vorher den Ordner funkbox-daten löschen (frischer Server). Braucht: pip install playwright pillow; playwright install chromium
import os
import asyncio, tempfile
from playwright.async_api import async_playwright
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testserver import Server, erste
SRV=Server(); URL=SRV.url
SAFARI=os.environ.get('BROWSER')=='webkit'      # in der Technik von iPhone und Mac prüfen
async def main():
    async with async_playwright() as p:
        br=None if SAFARI else await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        async def dev():
            if SAFARI: c=await p.webkit.launch_persistent_context(tempfile.mkdtemp(prefix='briefanger_'),accept_downloads=True); return c.pages[0]
            c=await br.new_context(accept_downloads=True); return await c.new_page()
        A=await dev(); await erste(A,SRV)
        inv=await A.evaluate('inviteUrl()'); await A.click('[data-x]')
        B=await dev(); await B.goto(inv); await B.fill('#nm','Anna'); await B.click('[data-a=join]'); await B.wait_for_selector('#msgs:not(.hide)')
        await B.fill('#txt','vor der Sicherung'); await B.click('#btnSend'); await B.wait_for_selector('.m.me .stand.s1, .m.me .stand.s2, .m.me .stand.s3', timeout=15000)
        await B.evaluate("void exportBackup()"); await B.fill('[data-v]','geheim123'); await B.click('[data-ok]')
        async with B.expect_download() as d:
            await B.click('[data-ok]')   # mit Fotos
        path=await (await d.value).path(); import shutil; shutil.copy(path,'sicherung-test.briefanger'); path='sicherung-test.briefanger'; print('Sicherung', path); await B.context.close()
        N=await dev(); await N.goto(URL); await N.set_input_files('#importPick', path); await N.fill('[data-v]','geheim123'); await N.click('[data-ok]')
        await N.wait_for_selector('#chatList .row', timeout=15000)
        await N.click('#chatList .row'); await N.wait_for_selector("text=vor der Sicherung")
        # Neues Gerät kann weiter empfangen und senden
        await A.wait_for_selector('#chatList .row', timeout=15000); await A.click('#chatList .row')
        await A.fill('#txt','nach der Wiederherstellung'); await A.click('#btnSend')
        await N.wait_for_selector("text=nach der Wiederherstellung", timeout=20000)
        print('OK: Sicherung wiederhergestellt, Empfang funktioniert')
        if br: await br.close()
asyncio.run(main())
