#!/usr/bin/env python3
"""Baut aus src/:
   breo.php               – Messenger «Breo» allein (App + Server in einer Datei)
   breo-test.html         – zum Anschauen ohne Server (Schein-Server + Testperson)
   dist/sync-davidsapp.php – sync.php für David's APP: Abgleich + Messenger (mit Platzhalter __ZUGANG__)
   dist/breo-embed.html    – der Messenger zum Einbetten in David's APP (alles in einer Seite)"""
import base64, hashlib, json, os, re
H = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(H, 'src')
rd = lambda p: open(os.path.join(S, p), encoding='utf-8').read()
b64 = lambda p: base64.b64encode(open(os.path.join(S, p), 'rb').read()).decode()
os.makedirs(os.path.join(H, 'dist'), exist_ok=True)

def nowdoc(marker, text):
    assert ('\n' + marker) not in text, marker
    return f"<<<'{marker}'\n{text}\n{marker}"

L10N = json.load(open(os.path.join(S, 'l10n.json'), encoding='utf-8'))
l10n_js = 'window.FUNKBOX_L10N=' + json.dumps(L10N, ensure_ascii=False, separators=(',', ':')) + ';'
icons = {'192': 'icons/icon-192.png', '512': 'icons/icon-512.png', 'mask': 'icons/maskable-512.png', 'apple': 'icons/apple-touch-icon.png', 'fav': 'icons/favicon.png'}
icon_php = ',\n    '.join(f"'{k}' => '{b64(v)}'" for k, v in icons.items())
fonts = {k: f'fonts/exo2-{k}.woff2' for k in 'lxcv'}   # Exo 2 (SIL Open Font License 1.1)
font_php = ',\n    '.join(f"'{k}' => '{b64(v)}'" for k, v in fonts.items())
jsqr = '/* jsQR (Cosmo Wolfe) – Apache License 2.0 – https://github.com/cozmo/jsQR */\n' + rd('vendor/jsQR.js')
app = f'''

/* ====================== Die App (aus src/ gebaut) ====================== */
function funkbox_app() {{
  $g = $_GET; $self = basename(__FILE__);
  header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-cache');
  if (isset($g['sw'])) {{ header('Content-Type: text/javascript; charset=utf-8'); echo funkbox_sw(); return; }}
  if (isset($g['js'])) {{
    header('Content-Type: text/javascript; charset=utf-8');
    if ($g['js'] === 'qr') echo funkbox_js_qr(); elseif ($g['js'] === 'jsqr') echo funkbox_js_jsqr(); elseif ($g['js'] === 'l10n') echo funkbox_js_l10n(); else echo funkbox_js_app();
    return;
  }}
  if (isset($g['manifest'])) {{
    header('Content-Type: application/manifest+json; charset=utf-8');
    $m = json_decode(funkbox_manifest(), true); $m['start_url'] = $self; $m['id'] = $self; $m['scope'] = './';
    echo json_encode($m, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); return;
  }}
  if (isset($g['font'])) {{
    $f = [
    {font_php}
    ];
    $k = isset($f[$g['font']]) ? $g['font'] : 'l';
    header('Content-Type: font/woff2'); header('Cache-Control: max-age=604800'); echo base64_decode($f[$k]); return;
  }}
  if (isset($g['icon'])) {{
    $i = [
    {icon_php}
    ];
    $k = isset($i[$g['icon']]) ? $g['icon'] : '192';
    header('Content-Type: image/png'); header('Cache-Control: max-age=86400'); echo base64_decode($i[$k]); return;
  }}
  header('Content-Type: text/html; charset=utf-8'); echo funkbox_html();
}}
function funkbox_html() {{ return {nowdoc('FBX_HTML_END', rd('index.html'))}; }}
function funkbox_sw() {{ return {nowdoc('FBX_SW_END', rd('sw.js'))}; }}
function funkbox_manifest() {{ return {nowdoc('FBX_MANIFEST_END', rd('manifest.json'))}; }}
function funkbox_js_app() {{ return {nowdoc('FBX_APP_END', rd('app.js'))}; }}
function funkbox_js_l10n() {{ return {nowdoc('FBX_L10N_END', l10n_js)}; }}
function funkbox_js_qr() {{ return {nowdoc('FBX_QR_END', rd('vendor/qrcode.js'))}; }}
function funkbox_js_jsqr() {{ return {nowdoc('FBX_JSQR_END', jsqr)}; }}
'''
php = rd('relais.php').rstrip()
assert php.endswith("fehler('anfrage', 400, 'Unbekannte Anfrage.');")
out = os.path.join(H, 'breo.php'); open(out, 'w', encoding='utf-8').write(php + app)
print('gebaut:', out, os.path.getsize(out) // 1024, 'KB')
kombi = rd('sync-davidsapp.php').rstrip()
# ab Version 4: Eingang (Formular der Webseite, Webhooks der Shops), Lagerbestand und E-Mail-Versand; ab Version 7: Backup-Ablage
assert kombi.count('/*__EINGANG__*/') == 1
eingang = rd('sync-eingang.php').rstrip() + '\n\n' + rd('sync-konten.php').rstrip() + '\n\n' + rd('sync-sicherung.php').rstrip() + '\nfunction formular_js() { return ' + nowdoc('FORM_JS_END', rd('formular.js')) + '; }'
kombi = kombi.replace('/*__EINGANG__*/', eingang)
out = os.path.join(H, 'dist', 'sync-davidsapp.php'); open(out, 'w', encoding='utf-8').write(kombi + '\n' + app)
print('gebaut:', out, os.path.getsize(out) // 1024, 'KB')

# ---- Eine HTML-Seite mit allem drin (für Test und Einbettung) ----
uri = lambda p: 'data:image/png;base64,' + b64(p)
icon_map = {'?icon=192': uri('icons/icon-192.png'), '?icon=apple': uri('icons/apple-touch-icon.png'), '?icon=fav': uri('icons/favicon.png')}
inl = lambda code: '<script>\n' + code.replace('</script', '<\\/script') + '\n</script>'
def single(extra_head_js, title):
    html = rd('index.html'); js_app = rd('app.js')
    html = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n', '', html)
    html = html.replace('<link rel="manifest" href="?manifest">\n', '')
    for k, v in icon_map.items(): html = html.replace(k, v); js_app = js_app.replace(k, v)
    for k, v in fonts.items(): html = html.replace(f'url("?font={k}")', 'url("data:font/woff2;base64,' + b64(v) + '")')
    html = html.replace('<script src="?js=l10n"></script>', inl(l10n_js))
    html = html.replace('<script src="?js=qr"></script>', inl(extra_head_js) + '\n' + inl(rd('vendor/qrcode.js')))
    html = html.replace('<script src="?js=jsqr"></script>', inl(jsqr))
    html = html.replace('<script src="?js=app"></script>', inl(js_app))
    html = html.replace('<title>Breo</title>', f'<title>{title}</title>')
    assert '?js=' not in html and '?icon=' not in html and '?font=' not in html
    # Nur genau diese Programme dürfen laufen (Prüfsummen). In Nachrichten eingeschleuster Code bleibt so wirkungslos
    summen = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(m.encode('utf-8')).digest()).decode() + "'" for m in re.findall(r'<script>([\s\S]*?)</script>', html))
    csp = f"default-src 'none'; script-src {summen}; style-src 'unsafe-inline'; img-src blob: data:; media-src blob: data:; font-src data:; connect-src https: http: blob: data:; form-action 'none'; base-uri 'none'; object-src 'none'"
    html = html.replace('<meta name="referrer" content="no-referrer">\n', f'<meta name="referrer" content="no-referrer">\n<meta http-equiv="Content-Security-Policy" content="{csp}">\n', 1); assert summen in html
    return html
out2 = os.path.join(H, 'breo-test.html'); open(out2, 'w', encoding='utf-8').write(single(rd('testmodus.js'), 'Breo (Test)'))
print('gebaut:', out2, os.path.getsize(out2) // 1024, 'KB')
emb = single("/* Einbettung in David's APP: Einstellungen kommen von der App */\ntry { window.FUNKBOX_EMBED = parent.FBX_EMBED || null; } catch (e) { window.FUNKBOX_EMBED = null; }", 'Breo')
out3 = os.path.join(H, 'dist', 'breo-embed.html'); open(out3, 'w', encoding='utf-8').write(emb)
print('gebaut:', out3, os.path.getsize(out3) // 1024, 'KB')
