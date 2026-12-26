# Breo-Anleitung je Sprache als PDF: python3 doc.py de [en ...]
import json, sys, base64, asyncio, os, re
from playwright.async_api import async_playwright
B = __import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/'
SRC = B + '../../src/'
APPJS = open(SRC + 'app.js', encoding='utf-8').read()
LOGO = re.search(r"const LOGO = '(.*?)';", APPJS)[1]
IC = {m[1]: m[2] for m in re.finditer(r"(\w+): '(<[^']*>)'", APPJS[APPJS.index('const IC = {'):APPJS.index('const ico =')])}
L10 = json.load(open(SRC + 'l10n.json', encoding='utf-8'))
CSSF = ''.join(re.findall(r'@font-face\{font-family:"Exo 2".*?\}', open(SRC + 'index.html', encoding='utf-8').read()))
for c in 'lxcv': CSSF = CSSF.replace('url("?font=%s")' % c, 'url(data:font/woff2;base64,%s)' % base64.b64encode(open(SRC + 'fonts/exo2-%s.woff2' % c, 'rb').read()).decode())
EMOJI = re.compile('^[\\U0001F000-\\U0001FAFF\\u2190-\\u21FF\\u2600-\\u27BF\\uFE0F ]+')
DE = json.load(open(B + 'de.json', encoding='utf-8'))
NUMS = {'ar': '٠١٢٣٤٥٦٧٨٩'}

def img(L, n):
    from PIL import Image; import io
    im = Image.open(f'{B}img/{L}/{n}.png').convert('RGB'); im = im.resize((340, int(im.height * 340 / im.width)), Image.LANCZOS)
    bio = io.BytesIO(); im.save(bio, 'JPEG', quality=55, optimize=True); return 'data:image/jpeg;base64,' + base64.b64encode(bio.getvalue()).decode()

def build(L):
    T = dict(DE)
    if L != 'de': T.update(json.load(open(f'{B}tr/{L}.json', encoding='utf-8')))
    miss = [k for k in DE if L != 'de' and k not in json.load(open(f'{B}tr/{L}.json', encoding='utf-8'))]
    if miss: print(L, 'fehlt:', miss)
    rtl = L in ('ar', 'fa')
    t = lambda k: T[k]
    ic = lambda n: f'<svg class="i" viewBox="0 0 24 24">{IC[n]}</svg>'
    # Überschrift mit eigenem Linienbild statt Emoji («📷 Foto und 🎬 Video» -> Bild + Text)
    def ih(n, k): return f'<h3 class="ih"><span class="ib">{ic(n)}</span><span>{re.sub("[\U0001F000-\U0001FAFF\uFE0F]+ ?", "", EMOJI.sub("", t(k)))}</span></h3>'
    ph = lambda n, w=175: f'<img class="ph" style="width:{w}px" src="{img(L, n)}">'
    def step(n, h, body, col='o'): return f'<div class="st"><div class="n {col}">{n}</div><div class="sb"><h3>{t(h)}</h3>{body}</div></div>'
    P = lambda *ks: ''.join(f'<p>{t(k)}</p>' for k in ks)
    UL = lambda *ks: '<ul>' + ''.join(f'<li>{t(k)}</li>' for k in ks) + '</ul>'
    def page(cls, head, body, foot, no):
        return f'<section class="pg {cls}"><div class="top"></div>{head}{body}<div class="ft"><span>{foot}</span><span>{no}</span></div></section>'
    hd = lambda tag, title, col='o': f'<div class="hd">' + (f'<span class="tag {col}">{t(tag)}</span>' if tag else '') + f'<h1>{t(title)}</h1></div>'
    arrow = '←' if rtl else '→'
    pages = []
    # 1 Titel
    pages.append(f'''<section class="pg p1"><div class="hero"><svg width="0" height="0" style="position:absolute"><defs><linearGradient id="ng" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d9ff"/><stop offset="1" stop-color="#2f8bff"/></linearGradient></defs></svg>{LOGO}<div class="prom">{t('promise')}</div><svg class="welle" viewBox="0 0 400 44" preserveAspectRatio="none"><path d="M0 22h96c14 0 14-15 26-15s13 30 26 30 14-34 28-34 14 38 28 38 13-30 26-30 12 11 26 11h144"/></svg></div>
<p class="lead">{t('intro')}</p>
<svg viewBox="0 0 520 120" width="78%" style="display:block;margin:4px auto 0"><g fill="none" stroke="#1a1a1a" stroke-width="1.6">
<rect x="20" y="15" width="56" height="90" rx="9"/><rect x="232" y="22" width="56" height="70" rx="6" stroke-dasharray="5 4"/><rect x="444" y="15" width="56" height="90" rx="9"/>
<path d="M85 60H222"/><path d="M212 54l10 6-10 6"/><path d="M298 60H435"/><path d="M425 54l10 6-10 6"/><path d="M244 44h32M244 56h32M244 68h32" stroke-width="1.2"/>
<rect x="38" y="52" width="20" height="16" rx="2" stroke="#1684e8"/><path d="M42 52v-5a6 6 0 0 1 12 0v5" stroke="#1684e8"/><rect x="462" y="52" width="20" height="16" rx="2" stroke="#1684e8"/><path d="M466 52v-5a6 6 0 0 1 12 0v5" stroke="#1684e8"/></g>
<g font-size="10" text-anchor="middle" fill="#1a1a1a"><text x="153" y="52">{t('d_enc')}</text><text x="366" y="52">{t('d_fetch')}</text><text x="260" y="12" fill="#777">{t('d_server')}</text>
<text x="48" y="118">{t('d_phoneA')}</text><text x="260" y="108" font-weight="700" direction="ltr">breo.php</text><text x="472" y="118">{t('d_phoneB')}</text></g></svg>
<h2 class="who">{t('who')}</h2>
<div class="cards"><div class="cd o"><span class="tag o">{t('tagA2')}</span><h3>{t('adminH')}</h3><p>{t('adminP')}</p><p class="sm">{t('adminT')}</p></div>
<div class="cd g"><span class="tag g">{t('tagB4')}</span><h3>{t('userH')}</h3><p>{t('userP')}</p><p class="sm">{t('userT')}</p></div>
<div class="cd b"><span class="tag b">{t('tagC9')}</span><h3>{t('appH')}</h3><p>{t('appP')}</p></div></div>
<div class="box">{t('need')}</div><div class="ft"><span>{t('f_guide')}</span><span>1</span></div></section>''')
    # 2 Teil A
    up = f'''<svg viewBox="0 0 520 110" width="88%" style="margin:6px 0 4px"><g fill="none" stroke="#1a1a1a" stroke-width="1.6"><rect x="10" y="15" width="130" height="80" rx="6"/><rect x="40" y="42" width="70" height="26" rx="3" stroke="#1684e8"/><path d="M160 55H330"/><path d="M320 49l10 6-10 6"/><rect x="350" y="10" width="160" height="90" rx="8" stroke-dasharray="5 4"/><rect x="390" y="50" width="80" height="26" rx="3" stroke="#1684e8"/></g>
<g font-size="10" text-anchor="middle"><text x="75" y="59" direction="ltr">breo.php</text><text x="245" y="45">{t('d_upload')}</text><text x="430" y="32" fill="#777">{t('d_webspace')}</text><text x="430" y="67" direction="ltr">breo.php</text></g></svg>'''
    pages.append(page('', hd('partA', 'forAdmin'), step(1, 'a1H', P('a1P') + up + f'<div class="box">{t("a1box")}</div>') + step(2, 'a2H', P('a2P')) + f'<div class="warn">{t("a2warn")}</div>', t('f_admin'), 2))
    pages.append(page('', hd('partA', 'forAdmin'), f'<div class="row">{ph("a_setup")}{step(3, "a3H", P("a3P1", "a3P2"))}</div><div class="row">{ph("a_qr")}{step(4, "a4H", P("a4P1", "a4P2") + f"<div class=box>{t('a4box')}</div><p class=sm>{t('a4small')}</p>")}</div>', t('f_admin'), 3))
    # 4 Teil B
    num = lambda i: f'<span class="cn">{i}</span>'
    ios = f'''<div class="box"><h4>{t('iosH')}</h4><p>{num(1)} {t('ios1')}</p><p class="sm">{t('iosOld')}</p><p>{num(2)} {t('ios2')}</p><p>{num(3)} {t('ios3')}</p><p>{num(4)} {t('ios4')}</p></div>
<div class="box"><h4>{t('andH')}</h4><p>{num(1)} {t('and1')}</p><p class="sm">{t('andAlt')}</p><p>{num(2)} {t('and2')}</p></div><p class="sm">{t('why')}</p>'''
    pages.append(page('gr', hd('partB', 'forAll', 'g'), step(1, 'b1H', P('b1P'), 'g') + step(2, 'b2H', f'<div class="row in">{ph("b_ios", 180)}<div>{ios}</div></div>', 'g'), t('f_user'), 4))
    pages.append(page('gr', hd('partB', 'forAll', 'g'), f'<div class="row">{ph("b_name")}{step(3, "b3H", P("b3P1", "b3P2") + f"<div class=box>{t('b3box')}</div>", "g")}</div><div class="row">{ph("b_chat")}{step(4, "b4H", P("b4P1", "b4P2"), "g")}</div>', t('f_user'), 5))
    # 6 Alltag
    pages.append(page('gr', hd(None, 'daily1'), f'<div class="row">{ph("c_cam", 142)}<div class="sb">{ih("cam", "camH")}{P("camP")}{UL("cam1", "cam2", "cam3")}{P("camP2")}</div></div>'
        f'<div class="row">{ph("c_attach", 142)}<div class="sb">{ih("plus", "attH")}{P("attP")}{UL("att1", "att3")}{P("attP2")}</div></div>'
        f'<div class="row">{ph("c_voice", 142)}<div class="sb">{ih("mic", "voiceH")}{P("voiceP")}</div></div>', t('f_daily'), 6))
    pages.append(page('gr', hd(None, 'daily2'), f'<div class="row">{ph("d_new", 142)}<div class="sb">{ih("group", "newH")}{P("newP")}{UL("new1", "new2", "new3")}{ih("reply", "repH")}{P("repP1", "repP2")}</div></div>'
        f'<div class="row">{ph("d_safety", 142)}<div class="sb">{ih("shield", "safeH")}{P("safeP1", "safeP2")}</div></div>', t('f_daily'), 7))
    tk = ''.join(f'<tr><td class="s s{i - 1}"><b>{t("tk%d" % i)}</b></td><td>{t("tk%dd" % i)}</td></tr>' for i in range(1, 5))
    trb = ''.join(f'<tr><td><b>{t("tr%d" % i)}</b></td><td>{t("tr%dd" % i)}</td></tr>' for i in range(1, 7))
    pages.append(page('gr', hd(None, 'stay'), f'<div class="row">{ph("e_settings", 142)}<div class="sb">{ih("save", "bakH")}{P("bakP1", "bakP2")}{ih("chat", "ticksH")}<table>{tk}</table></div></div>'
        f'<h2 class="h2">{t("troubleH")}</h2><table class="wide">{trb}</table><p class="sm" style="margin-top:12px">{t("lic")}</p>', t('stay'), 8))
    # 9-10 Teil C
    sc = f'''<svg viewBox="0 0 640 230" width="100%" style="margin:6px 0 4px"><g fill="none" stroke="#1a1a1a" stroke-width="1.6"><rect x="245" y="20" width="150" height="70" rx="8" stroke-dasharray="5 4"/><rect x="270" y="45" width="100" height="30" rx="5" stroke="#1684e8"/>
<rect x="20" y="130" width="150" height="80" rx="10"/><rect x="245" y="130" width="150" height="80" rx="10"/><rect x="470" y="130" width="150" height="80" rx="10"/><path d="M95 128 L300 92"/><path d="M320 128 L320 92"/><path d="M545 128 L345 92"/></g>
<g font-size="11" text-anchor="middle"><text x="320" y="38" fill="#777">{t('d_webspace')}</text><text x="320" y="64" font-weight="700" direction="ltr">sync.php</text>
<text x="95" y="160" font-weight="700">{t('d_appAdmin')}</text><text x="95" y="178">{t('d_sync')}</text><text x="95" y="194">{t('d_plusMsg')}</text>
<text x="320" y="160" font-weight="700">{t('d_appTeam')}</text><text x="320" y="178">{t('d_sync')}</text><text x="320" y="194">{t('d_plusMsg')}</text>
<text x="545" y="160" font-weight="700">{t('d_browser')}</text><text x="545" y="178">{t('d_onlyMsg')}</text><text x="545" y="194">{t('d_invited')}</text></g>
<g font-size="9.5" fill="#777" text-anchor="middle" direction="ltr"><text x="175" y="104">?a=…</text><text x="455" y="104">?fb</text></g></svg>'''
    pages.append(page('bl', hd('partC', 'cH', 'b'), P('cP') + sc + step(1, 'c1H', P('c1P'), 'b') + step(2, 'c2H', P('c2P'), 'b') + step(3, 'c3H', P('c3P'), 'b') + f'<div class="warn">{t("cWarn")}</div>', t('f_c'), 9))
    fl = f'''<svg viewBox="0 0 640 135" width="100%" style="margin:4px 0"><g fill="none" stroke="#1a1a1a" stroke-width="1.6"><rect x="40" y="10" width="70" height="100" rx="10"/><rect x="530" y="10" width="70" height="100" rx="10"/>
<rect x="58" y="38" width="34" height="34" stroke="#1684e8"/><path d="M130 60 H 510" stroke-dasharray="6 5"/><path d="M500 52 L510 60 L500 68"/></g>
<g font-size="11" text-anchor="middle"><text x="75" y="126">{t('d_app')}</text><text x="565" y="126">{t('d_iphone')}</text><text x="320" y="50" fill="#777">{t('d_flow')}</text></g></svg>'''
    if rtl: fl = fl.replace('<g fill="none"', '<g transform="scale(-1,1) translate(-640,0)" fill="none"').replace('x="75" y="126"', 'x="565" y="126" data-a').replace('x="565" y="126">', 'x="75" y="126">', 1)
    pages.append(page('bl', hd('partC', 'c2Title', 'b'), P('c2Intro') + step(1, 'ci1H', P('ci1P'), 'b') + step(2, 'ci2H', P('ci2P'), 'b') + fl + step(3, 'ci3H', P('ci3P'), 'b') + f'<div class="box">{t("ciBox")}</div><div class="warn">{t("ciWarn")}</div>', t('f_c'), 10))
    css = open(B + 'doc.css', encoding='utf-8').read().replace('__FONTS__', CSSF)
    html = f'<!doctype html><html lang="{L}" dir="{"rtl" if rtl else "ltr"}"><head><meta charset="utf-8"><title>{t("title")}</title><style>{css}</style></head><body>{"".join(pages)}</body></html>'
    open(f'{B}out/{L}.html', 'w', encoding='utf-8').write(html)

async def pdfs(langs):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = await b.new_page()
        for L in langs:
            await pg.goto(f'file://{B}out/{L}.html'); await pg.wait_for_timeout(400)
            over = await pg.evaluate("[...document.querySelectorAll('.pg')].map((p,i)=>{const f=p.querySelector('.ft');let m=0;[...p.children].forEach(c=>{if(c!==f)m=Math.max(m,c.getBoundingClientRect().bottom-p.getBoundingClientRect().top)});return m>f.offsetTop-6?i+1:0}).filter(Boolean)")
            if over: print(L, 'ÜBERLAUF auf Seite', over)
            await pg.pdf(path=f'{B}out/{L}.pdf', format='A4', print_background=True); print('pdf', L)
        await b.close()
os.makedirs(B + 'out', exist_ok=True)
for L in sys.argv[1:]: build(L)
asyncio.run(pdfs(sys.argv[1:]))
