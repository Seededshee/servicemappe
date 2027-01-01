import html, re, sys, importlib, base64, os
ROOT = os.path.dirname(os.path.abspath(__file__))
IMG = ROOT + '/img/'

CHIP = {}
MISS = set()
VALS = set()
def uimap(t):
    if not CHIP: return t
    if t in CHIP: return CHIP[t]
    if t not in VALS and t.replace('’', "'") not in VALS and re.search('[A-Za-zÄÖÜäöü]', t): MISS.add(t)
    return t
def chipmap(m, cls):
    t = html.unescape(m.group(1))
    return '<span class="%s">%s</span>' % (cls, html.escape(uimap(t), quote=False))
def pathmap(m):
    t = html.unescape(m.group(1))
    return html.escape(' › '.join(uimap(x) for x in t.split(' › ')), quote=False)

def md(s):
    s = html.escape(s, quote=False).replace('&lt;br&gt;', '<br>')
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'\[\[(.+?)\]\]', lambda m: chipmap(m, 'chip'), s)
    s = re.sub(r'\[\((.+?)\)\]', lambda m: chipmap(m, 'chip2'), s)
    s = re.sub(r'\{\{(.+?)\}\}', pathmap, s)
    return s

_UI = None
def ui_dict(lg):
    # Beschriftungen der App (Knöpfe, Menüs) in der Sprache der Anleitung
    global _UI
    lg = lg.split('-')[0]
    if lg == 'de': return {}
    if _UI is None:
        import json
        f = ROOT + '/ui_anleitung.json'
        if not os.path.exists(f): f = '/home/claude/i18n/ui_all.json'
        j = json.load(open(f, encoding='utf-8'))
        _UI = j.get('d', j)
    return _UI.get(lg, {})

def img(name):
    # data-n: Name des Bildes, damit die App die Bilder einmal mitführt und in die Seiten setzt (Option A)
    return 'data:image/jpeg;base64,' + base64.b64encode(open(IMG + name, 'rb').read()).decode() + '" data-n="' + name

CSS = """
@font-face{font-family:I;src:url(file://FONTDIR/Inter-Regular.ttf);font-weight:400}
@font-face{font-family:I;src:url(file://FONTDIR/Inter-SemiBold.ttf);font-weight:600}
@font-face{font-family:I;src:url(file://FONTDIR/Inter-Bold.ttf);font-weight:700}
@page{size:595.28pt 841.89pt;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:I,'DejaVu Sans',sans-serif;color:#0c2a2f;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:595.28pt;height:841.89pt;position:relative;overflow:hidden;page-break-after:always;padding:0 43pt}
.hd{position:absolute;top:40pt;left:43pt;right:43pt;display:flex;justify-content:space-between;font-size:7pt;letter-spacing:1.6pt}
.hd b{color:#0e5f69}.hd b:before{content:'';display:inline-block;width:5pt;height:5pt;border-radius:50%;background:#d9962b;margin-right:4pt;vertical-align:0.3pt}
.hd span{color:#48686d}
.ft{position:absolute;bottom:28pt;left:43pt;right:43pt;border-top:0.6pt solid #d5e3e5;padding-top:9pt;font-size:7pt;color:#6b8a8e;display:flex;justify-content:space-between}
.ft b{color:#0e5f69;font-weight:600}
h1{font-size:23pt;font-weight:700;letter-spacing:-0.2pt;margin-top:74pt;line-height:1.15}
.lead{font-size:10.5pt;color:#385859;line-height:1.6;margin-top:6pt;max-width:500pt}
h3{font-size:11.5pt;font-weight:700;margin:0 0 7pt}
p,li{font-size:9.6pt;line-height:1.55}
ul{padding-left:12pt;margin:0}ul li{margin-bottom:3.5pt}
.chip{display:inline-block;background:#0e5f69;color:#fff;font-weight:600;font-size:8.2pt;border-radius:7pt;padding:0.5pt 6pt;line-height:1.35}
.chip2{display:inline-block;border:0.8pt solid #0e5f69;color:#0c2a2f;font-weight:600;font-size:8.2pt;border-radius:7pt;padding:0 6pt;line-height:1.35;background:#eef6f7}
ol.st{list-style:none;padding:0;margin:0}
ol.st li{position:relative;padding-left:20pt;margin-bottom:6pt;counter-increment:s}
ol.st{counter-reset:s}
ol.st li:before{content:counter(s);position:absolute;left:0;top:1pt;width:12.5pt;height:12.5pt;border-radius:50%;background:#0e5f69;color:#fff;font-weight:700;font-size:7pt;text-align:center;line-height:12.5pt}
.box{border-left:2pt solid #0e5f69;background:#e2eff0;padding:9pt 11pt 9pt 11pt;border-radius:0 4pt 4pt 0;margin-top:10pt}
.box .k{font-size:7pt;font-weight:700;letter-spacing:1.5pt;color:#0e5f69;margin-bottom:4pt}
.box p{font-size:9pt;line-height:1.5}
.box.warn{border-color:#d9962b;background:#fbefdc}.box.warn .k{color:#a76712}
.box.tip{border-color:#25684a;background:#e5f1e8}.box.tip .k{color:#25684a}
.shot{border-radius:5pt;box-shadow:0 1.2pt 0 rgba(12,42,47,.13);border:0.6pt solid #c3d6d9;display:block}
.cap{font-size:7.3pt;color:#6b8a8e;text-align:center;margin-top:5pt}
.abs{position:absolute}
table.t{border-collapse:collapse;width:100%}
table.t th{font-size:6.8pt;letter-spacing:1.3pt;font-weight:700;color:#0e5f69;text-align:left;padding:4pt 6pt 5pt;border-bottom:1pt solid #0e5f69}
table.t td{font-size:8.6pt;line-height:1.45;padding:5pt 6pt;border-bottom:0.6pt solid #cfdfe1;vertical-align:top}
.flow{display:flex;align-items:stretch;gap:0;margin-top:16pt}
.flow .f{flex:1;border:0.8pt solid #bcd5d8;background:#eef6f7;border-radius:4pt;padding:9pt 9pt}
.flow .f b{font-size:10.5pt;display:block;margin-bottom:3pt}.flow .f span{font-size:8pt;color:#48686d;line-height:1.5}
.flow .a{width:16pt;display:flex;align-items:center;justify-content:center;color:#d9962b;font-weight:700;font-size:14pt}
.toc h4{font-size:7pt;letter-spacing:1.6pt;color:#0e5f69;font-weight:700;margin:0 0 4pt}
.toc .r{display:flex;font-size:9.2pt;line-height:1.35;padding:4pt 0;border-bottom:0.6pt dashed #c9dbdd}
.toc .r b{color:#d9962b;width:20pt;flex:none}
.ck{color:#0e5f69;font-weight:700;text-align:center}.cx{color:#c0392b;font-weight:700;text-align:center}
/* Titelseite */
.cover{background:linear-gradient(160deg,#13727c 0%,#0f6670 45%,#0a4650 100%);color:#fff;padding:0}
.cover .ic{position:absolute;left:51pt;top:57pt;width:74pt;height:74pt}
.cover .lab{position:absolute;left:51pt;top:176pt;font-size:9pt;font-weight:700;letter-spacing:3pt;color:#f7c866}
.cover h1{position:absolute;left:51pt;top:186pt;margin:0;font-size:44pt;line-height:1.1;color:#fff;letter-spacing:-0.5pt}
.cover .sub{position:absolute;left:51pt;top:298pt;font-size:15pt;color:#cfe7e9}
.cover .in{position:absolute;left:51pt;top:345pt;width:345pt;font-size:10.5pt;line-height:1.6;color:#e3f1f2}
.cover .ph{position:absolute;width:142pt;border-radius:7pt;box-shadow:0 4pt 0 rgba(0,0,0,.22)}
.cover .bt{position:absolute;bottom:24pt;left:51pt;right:51pt;font-size:7.8pt;line-height:1.45;color:#bfdde0;display:flex;justify-content:space-between;align-items:flex-start;gap:16pt;border-top:0.6pt solid rgba(255,255,255,.25);padding-top:8pt}.cover .bt span:first-child{white-space:nowrap}.cover .bt span:last-child{text-align:right;max-width:290pt}
"""

RTL_CSS = '.steps,.boxes2{direction:rtl;text-align:right}'

def cjk_css(lang):
    # ja/zh: eigene Teilmenge der Noto-CJK-Schrift (siehe cjkfont.py), sonst die installierte Schrift
    lg = lang.split('-')[0]
    f = ROOT + '/fonts/CJK_%s-Regular.ttf' % lg
    if lg not in ('ja', 'zh') or not os.path.exists(f): return ''
    return ('@font-face{font-family:CJK;src:url(file://%s/fonts/CJK_%s-Regular.ttf);font-weight:400 500}'
            '@font-face{font-family:CJK;src:url(file://%s/fonts/CJK_%s-Bold.ttf);font-weight:600 900}'
            'body{font-family:I,CJK,sans-serif}') % (ROOT, lg, ROOT, lg)

def page(L, v, n, sec, body):
    return ('<div class="pg"><div class="hd"><b>%s</b><span>%s</span></div>%s'
            '<div class="ft"><span>%s</span><b>%d</b></div></div>') % (
        L[sec], L['hdr'], body, L['foot'].format(v=v, d=L['date']), n)

def box(L, kind, text, extra=''):
    cls = {'MERKE': 'box', 'TIPP': 'box tip', 'ACHTUNG': 'box warn'}[kind]
    return '<div class="%s" %s><div class="k">%s</div><p>%s</p></div>' % (cls, extra, L[kind], md(text))

def ul(items): return '<ul>' + ''.join('<li>%s</li>' % md(x) for x in items) + '</ul>'
def ol(items): return '<ol class="st">' + ''.join('<li>%s</li>' % md(x) for x in items) + '</ol>'

def two_shots(p, caps, top=159, h=316):
    return ('<div class="abs" style="left:43pt;top:%dpt;width:146pt"><img class="shot" src="%s" style="width:146pt"><div class="cap">%s</div></div>'
            '<div class="abs" style="left:211pt;top:%dpt;width:146pt"><img class="shot" src="%s" style="width:146pt"><div class="cap">%s</div></div>') % (
        top, img('p%d_0.jpg' % p), md(caps[0]), top, img('p%d_1.jpg' % p), md(caps[1]))

def title(L, k): return '<h1>%s</h1><div class="lead">%s</div>' % (md(L[k + '_t']), md(L[k + '_l']))

def build(L, v):
    global CHIP, VALS
    CHIP = dict(ui_dict(L.get('ui', L['lang'])))
    CHIP.update(L.get('ui_extra', {}))
    VALS = set(CHIP.values())
    P = []
    # 1 Titelseite
    icon = 'data:image/png;base64,' + base64.b64encode(open(IMG + 'icon.png', 'rb').read()).decode() + '" data-n="icon.png'
    P.append('<div class="pg cover"><img class="ic" src="%s"><div class="lab">DAVID’S APP</div><h1>%s</h1><div class="sub">%s</div><div class="in">%s</div>'
             '<img class="ph ph1" src="%s" style="left:250pt;top:405pt"><img class="ph ph2" src="%s" style="left:408pt;top:468pt">'
             '<div class="bt"><span>%s</span><span>%s</span></div></div>' % (
                 icon, L['c_title'], md(L['c_sub']), md(L['c_intro']), img('p1_0.jpg'), img('p1_1.jpg'),
                 L['c_ver'].format(v=v, d=L['date']), md(L['c_note'])))
    # 2
    fl = ''.join(('<div class="a">%s</div>' % L.get('arrow','›') if i else '') + '<div class="f"><b>%s</b><span>%s</span></div>' % (md(a), md(b)) for i, (a, b) in enumerate(L['p2_flow']))
    toc = ''
    cols = [L['toc'][0:1], L['toc'][1:]]
    for col in cols:
        toc += '<div style="flex:1">'
        for i, (h, items) in enumerate(col):
            toc += '<h4 style="margin-top:%dpt">%s</h4>' % (0 if i == 0 else 12, h) + ''.join('<div class="r"><b>%d</b><span>%s</span></div>' % (n, md(t)) for n, t in items)
        toc += '</div>'
    b2 = title(L, 'p2') + '<div class="flow">' + fl + '</div><p style="margin-top:10pt">' + md(L['p2_rel']) + '</p>'
    b2 += ('<div class="abs" style="left:43pt;top:252pt;width:248pt"><h3>%s</h3>%s<h3 style="margin-top:12pt">%s</h3>%s%s</div>') % (
        md(L['p2_pc']), ul(L['p2_pc_li']), md(L['p2_hy']), ul(L['p2_hy_li']), box(L, 'MERKE', L['p2_merke']))
    b2 += '<div class="abs" style="left:308pt;top:259pt;width:244pt"><img class="shot" src="%s" style="width:244pt"><div class="cap">%s</div><div class="toc" style="display:flex;gap:14pt;margin-top:16pt">%s</div></div>' % (
        img('p2_0.jpg'), md(L['p2_cap']), toc)
    P.append(page(L, v, 2, 'sec_ueb', b2))
    # 3
    b = title(L, 'p3') + two_shots(3, L['p3_cap'])
    b += '<div class="abs" id="r3" style="left:373pt;top:159pt;width:179pt">%s%s%s</div>' % (ol(L['p3_steps']), box(L, 'ACHTUNG', L['p3_achtung']), box(L, 'TIPP', L['p3_tipp']))
    # Unter den Bildern ist Platz: beide Erklärungen dort, nicht unter der rechten Spalte
    b += '<div class="abs" style="left:43pt;top:478pt;width:308pt"><h3>%s</h3><p>%s</p><h3 style="margin-top:14pt">%s</h3><p>%s</p>%s</div>' % (
        md(L['p3_h1']), md(L['p3_t1']), md(L['p3_h2']), md(L['p3_t2']), ('<h3 style="margin-top:14pt">%s</h3><p>%s</p>' % (md(L['p3_h3']), md(L['p3_t3']))) if L.get('p3_h3') else '')
    P.append(page(L, v, 3, 'sec_grund', b))
    # 4
    rows = ''.join('<tr><td>%s</td><td>%s</td></tr>' % (md(a), md(c)) for a, c in L['p4_rows'])
    b = title(L, 'p4') + two_shots(4, L['p4_cap'])
    b += '<div class="abs" style="left:373pt;top:155pt;width:179pt"><table class="t"><tr><th style="width:48%%">%s</th><th>%s</th></tr>%s</table><div style="height:10pt"></div>%s%s%s</div>' % (
        L['p4_th'][0], L['p4_th'][1], rows, ol(L['p4_steps']), box(L, 'MERKE', L['p4_merke']), box(L, 'ACHTUNG', L['p4_achtung']))
    P.append(page(L, v, 4, 'sec_grund', b))
    # 5
    b = title(L, 'p5') + two_shots(5, L['p5_cap'])
    b += '<div class="abs" id="r5" style="left:373pt;top:155pt;width:179pt"><h3>%s</h3><p style="margin-bottom:6pt">%s</p>%s%s</div>' % (
        md(L['p5_h']), md(L['p5_p']), ul(L['p5_li']), box(L, 'MERKE', L['p5_merke']))
    b += '<div class="abs" style="left:43pt;top:440pt;width:308pt"><h3>%s</h3>%s<h3 style="margin-top:14pt">%s</h3><p>%s</p>%s</div>' % (
        md(L['p5_h2']), ol(L['p5_steps']), md(L['p5_h3']), md(L['p5_p3']), box(L, 'TIPP', L['p5_tipp']))
    P.append(page(L, v, 5, 'sec_grund', b))
    # 6
    b = title(L, 'p6') + two_shots(6, L['p6_cap'], top=143)
    b += '<div class="abs" style="left:373pt;top:140pt;width:179pt"><h3>%s</h3>%s<h3 style="margin-top:10pt">%s</h3><p>%s</p><h3 style="margin-top:10pt">%s</h3><p>%s</p><h3 style="margin-top:10pt">%s</h3>%s</div>' % (
        md(L['p6_h1']), ol(L['p6_steps']), md(L['p6_h2']), md(L['p6_p2']), md(L['p6_h3']), md(L['p6_p3']), md(L['p6_h4']), ul(L['p6_li']))
    b += '<div class="abs" style="left:43pt;top:492pt;width:308pt">%s%s</div>' % (box(L, 'ACHTUNG', L['p6_achtung']), ''.join('<h3 style="margin-top:14pt">%s</h3><p>%s</p>' % (md(L['p6_h' + z]), md(L['p6_p' + z])) for z in '56' if L.get('p6_h' + z)))
    P.append(page(L, v, 6, 'sec_grund', b))
    # 7
    rows = ''.join('<tr><td>%s</td><td><b>%s</b></td></tr>' % (md(a), md(c)) for a, c in L['p7_rows'])
    b = title(L, 'p7') + two_shots(7, L['p7_cap'])
    b += '<div class="abs" style="left:373pt;top:155pt;width:179pt"><table class="t"><tr><th style="width:55%%">%s</th><th>%s</th></tr>%s</table><h3 style="margin-top:14pt">%s</h3>%s</div>' % (
        L['p7_th'][0], L['p7_th'][1], rows, md(L['p7_h']), ol(L['p7_steps']))
    b += '<div class="abs" style="left:43pt;top:508pt;width:308pt"><p>%s</p>%s</div>' % (md(L['p7_p']), box(L, 'MERKE', L['p7_merke']))
    P.append(page(L, v, 7, 'sec_arb', b))
    # 8
    b = title(L, 'p8') + '<div class="abs" style="left:43pt;top:143pt;width:509pt"><img class="shot" src="%s" style="width:509pt"><div class="cap">%s</div></div>' % (img('p8_0.jpg'), md(L['p8_cap']))
    b += '<div class="abs" style="left:43pt;top:488pt;width:245pt">%s</div>' % ul(L['p8_li'])
    b += '<div class="abs" style="left:308pt;top:488pt;width:244pt"><h3>%s</h3><p>%s</p><h3 style="margin-top:12pt">%s</h3><p>%s</p>%s</div>' % (
        md(L['p8_h1']), md(L['p8_p1']), md(L['p8_h2']), md(L['p8_p2']), box(L, 'TIPP', L['p8_tipp']))
    P.append(page(L, v, 8, 'sec_arb', b))
    # 9
    rows = ''.join('<tr><td><b>%s</b></td><td>%s</td><td>%s</td></tr>' % (md(a), md(c), md(d)) for a, c, d in L['p9_rows'])
    b = title(L, 'p9') + '<div class="abs" style="left:43pt;top:159pt;width:163pt"><img class="shot" src="%s" style="width:163pt"><div class="cap">%s</div></div>' % (img('p9_0.jpg'), md(L['p9_cap']))
    b += '<div class="abs" id="r9" style="left:224pt;top:155pt;width:328pt">%s<table class="t" style="margin-top:10pt"><tr><th style="width:30%%">%s</th><th style="width:18%%">%s</th><th>%s</th></tr>%s</table></div>' % (
        ul(L['p9_li']), L['p9_th'][0], L['p9_th'][1], L['p9_th'][2], rows)
    b += '<div class="abs" data-after="r9" style="left:43pt;top:500pt;width:270pt"><h3>%s</h3>%s</div>' % (md(L['p9_h']), ol(L['p9_steps']))
    b += '<div class="abs" data-after="r9" style="left:332pt;top:490pt;width:220pt">%s%s</div>' % (box(L, 'TIPP', L['p9_tipp']), box(L, 'MERKE', L['p9_merke']))
    P.append(page(L, v, 9, 'sec_arb', b))
    # 10
    b = title(L, 'p10') + '<div class="abs" style="left:389pt;top:159pt;width:163pt"><img class="shot" src="%s" style="width:163pt"><div class="cap">%s</div></div>' % (img('p10_0.jpg'), md(L['p10_cap']))
    b += '<div class="abs" style="left:43pt;top:159pt;width:325pt"><h3>%s</h3>%s<h3 style="margin-top:10pt">%s</h3>%s<h3 style="margin-top:10pt">%s</h3><p>%s</p><h3 style="margin-top:10pt">%s</h3><p>%s</p>%s</div>' % (
        md(L['p10_h1']), ul(L['p10_li']), md(L['p10_h2']), ol(L['p10_steps']) + ('<p>%s</p>' % md(L['p10_direkt']) if L.get('p10_direkt') else ''), md(L['p10_h3']), md(L['p10_p3']), md(L['p10_h4']), md(L['p10_p4']), box(L, 'MERKE', L['p10_merke']))
    P.append(page(L, v, 10, 'sec_arb', b))
    # 11 E-Mail
    if 'pm_t' in L:
        b = title(L, 'pm') + ('<div class="abs" style="left:43pt;top:159pt;width:146pt"><img class="shot" src="%s" style="width:146pt"><div class="cap">%s</div></div>'
             '<div class="abs" style="left:211pt;top:159pt;width:146pt"><img class="shot" src="%s" style="width:146pt"><div class="cap">%s</div></div>') % (
             img('pm_0.jpg'), md(L['pm_cap'][0]), img('pm_1.jpg'), md(L['pm_cap'][1]))
        b += '<div class="abs" id="rm" style="left:373pt;top:159pt;width:179pt">%s%s</div>' % (ol(L['pm_steps']), box(L, 'MERKE', L['pm_merke']))
        b += '<div class="abs" data-after="rm" style="left:43pt;top:532pt;width:245pt"><h3>%s</h3><p>%s</p><h3 style="margin-top:10pt">%s</h3><p>%s</p></div>' % (
            md(L['pm_h1']), md(L['pm_p1']), md(L['pm_h2']), md(L['pm_p2']))
        b += '<div class="abs" data-after="rm" style="left:307pt;top:532pt;width:245pt"><h3>%s</h3><p>%s</p>%s</div>' % (
            md(L['pm_h3']), md(L['pm_p3']), box(L, 'TIPP', L['pm_tipp']) if L.get('pm_tipp') else '')
        P.append(page(L, v, 11, 'sec_arb', b))
    # 12 Buchhaltung (2.28)
    if 'bu_t' in L:
        b = title(L, 'bu') + ('<div class="abs" style="left:43pt;top:148pt;width:146pt"><img class="shot" src="%s" style="width:146pt"><div class="cap">%s</div></div>'
             '<div class="abs" style="left:211pt;top:148pt;width:146pt"><img class="shot" src="%s" style="width:146pt"><div class="cap">%s</div></div>') % (
             img('bu_0.jpg'), md(L['bu_cap'][0]), img('bu_1.jpg'), md(L['bu_cap'][1]))
        b += '<div class="abs" id="rb" style="left:373pt;top:148pt;width:179pt">%s%s</div>' % (ol(L['bu_steps']), box(L, 'MERKE', L['bu_merke']))
        if L.get('bu_h4'): b += '<div class="abs" data-after="rb" style="left:373pt;top:380pt;width:179pt">%s</div>' % ''.join('<h3%s>%s</h3><p>%s</p>' % (' style="margin-top:9pt"' if i > 4 else '', md(L['bu_h%d' % i]), md(L['bu_p%d' % i])) for i in (4, 5, 6))   # 2.46: Kasse, Geld, Krypto
        b += '<div class="abs" style="left:43pt;top:492pt;width:308pt"><h3>%s</h3><p>%s</p><h3 style="margin-top:10pt">%s</h3><p>%s</p><h3 style="margin-top:10pt">%s</h3><p>%s</p>%s</div>' % (
            md(L['bu_h1']), md(L['bu_p1']), md(L['bu_h2']), md(L['bu_p2']), md(L['bu_h3']), md(L['bu_p3']), box(L, 'TIPP', L['bu_tipp']))
        P.append(page(L, v, 12, 'sec_arb', b))
    NR = len(P) + 1
    # 13 (früher 11)
    ck = lambda x: '<td class="ck">✔</td>' if x else '<td class="cx">✖</td>'
    rows = ''.join('<tr><td>%s</td>%s%s%s</tr>' % (md(a), ck(x), ck(y), ck(z)) for a, x, y, z in L['p11_rows'])
    th = L['p11_th']
    b = title(L, 'p11') + '<div class="abs" style="left:389pt;top:143pt;width:163pt"><img class="shot" src="%s" style="width:163pt"><div class="cap">%s</div></div>' % (img('p11_0.jpg'), md(L['p11_cap']))
    b += '<div class="abs" style="left:43pt;top:143pt;width:325pt"><table class="t"><tr><th>%s</th><th style="text-align:center;width:12%%">%s</th><th style="text-align:center;width:17%%">%s</th><th style="text-align:center;width:14%%">%s</th></tr>%s</table>' % (th[0], th[1], th[2], th[3], rows)
    b += '<h3 style="margin-top:14pt">%s</h3><p>%s</p><h3 style="margin-top:10pt">%s</h3><p>%s</p><h3 style="margin-top:10pt">%s</h3><p>%s</p>%s</div>' % (
        md(L['p11_h1']), md(L['p11_p1']), md(L['p11_h2']), md(L['p11_p2']), md(L['p11_h3']), md(L['p11_p3']) + (('</p><h3 style="margin-top:10pt">%s</h3><p>%s' % (md(L['p11_h4']), md(L['p11_p4']))) if L.get('p11_h4') else ''), box(L, 'MERKE', L['p11_merke']))
    P.append(page(L, v, NR, 'sec_adm', b))
    # 14 (früher 12)
    rows = ''.join('<tr><td style="width:118pt"><b>%s</b></td><td>%s</td></tr>' % (md(a), md(c)) for a, c in L['p12_rows'])
    b = title(L, 'p12') + '<table class="t" style="margin-top:16pt">%s</table>' % rows
    boxes = '<div class="boxes2" style="display:flex;gap:20pt;margin-top:22pt"><div class="box" style="flex:1"><div class="k">%s</div><p>%s</p></div><div class="box tip" style="flex:1"><div class="k">%s</div><p>%s</p></div></div>' % (
        L['p12_b1h'], md(L['p12_b1']), L['p12_b2h'], md(L['p12_b2']))
    if 'pl_t' not in L: b += boxes
    P.append(page(L, v, NR + 1, 'sec_adm', b))
    # 15 Land
    if 'pl_t' in L:
        rows = ''.join('<tr><td style="width:118pt"><b>%s</b></td><td>%s</td></tr>' % (md(a), md(c)) for a, c in L['pl_rows'])
        b = title(L, 'pl') + '<table class="t" style="margin-top:16pt"><tr><th style="width:118pt">%s</th><th>%s</th></tr>%s</table>' % (L['pl_th'][0], L['pl_th'][1], rows)
        b += '<div class="box warn" style="margin-top:14pt"><div class="k">%s</div><p>%s</p></div>' % (L['ACHTUNG'] if 'pl_k' not in L else L['pl_k'], md(L['pl_box']))
        if L.get('pl_steps'):
            b += '<div class="steps"><h3 style="margin-top:20pt">%s</h3><div style="columns:2;column-gap:22pt">%s</div></div>' % (md(L['pl_h']), ol(L['pl_steps']).replace('<li>', '<li style="break-inside:avoid">'))
        b += boxes
        P.append(page(L, v, NR + 2, 'sec_land' if 'sec_land' in L else 'sec_adm', b))
    return '<!DOCTYPE html><html lang="%s"><head><meta charset="utf-8"><title>%s</title><style>%s</style></head><body>%s</body></html>' % (
        L['lang'], html.escape(L['doc_title']), CSS.replace('FONTDIR', ROOT + '/fonts') + L.get('css','') + cjk_css(L['lang']) + (RTL_CSS if L['lang'] in ('ar', 'fa') else ''), ''.join(P))

if __name__ == '__main__':
    lg, v = sys.argv[1], sys.argv[2]
    L = importlib.import_module(lg).L
    open(ROOT + '/out_%s.html' % lg, 'w', encoding='utf-8').write(build(L, v))
    print('ok', lg, ('FEHLT IM UI: ' + ' | '.join(sorted(MISS))) if MISS else '')
