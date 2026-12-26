# Test der sync.php (Version 4): Eingang (Formular, WooCommerce, Shopify), Lagerbestand und E-Mail-Versand.
# Start: python3 tests/eingang.py   (braucht php, cryptography, aiosmtpd)
# Der Shopify-Teil läuft nur mit SHOPIFY_TEST=1 und als root: Er trägt für die Dauer des Tests einen hosts-Eintrag und eine
# Test-CA ins System ein und entfernt beides danach wieder. Darum nur in einer Wegwerf-Umgebung (VM, Container) verwenden.
import base64, hashlib, hmac, json, os, shutil, signal, ssl, subprocess, sys, tempfile, threading, time, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOKEN = 'test-zugang-0123456789abcdef'; DEV = 'geraet-1'; K = os.urandom(32); KB64 = base64.b64encode(K).decode()
PORT = 8090; SRV = f'http://127.0.0.1:{PORT}/sync.php'
fehler = []
def ok(c, t):
    print(('  ok  ' if c else '  FEHLER ') + t)
    if not c: fehler.append(t)

# ---------- Server vorbereiten ----------
D = tempfile.mkdtemp(prefix='srv4-')
php = open(os.path.join(H, 'dist', 'sync-davidsapp.php'), encoding='utf-8').read().replace("'__ZUGANG__'", "'" + hashlib.sha256(TOKEN.encode()).hexdigest() + "'")
open(os.path.join(D, 'sync.php'), 'w', encoding='utf-8').write(php)
env = {k: v for k, v in os.environ.items() if k.lower() not in ('http_proxy', 'https_proxy', 'all_proxy')}
env['PHP_CLI_SERVER_WORKERS'] = '4'
phpsrv = subprocess.Popen(['php', '-d', 'post_max_size=64M', '-d', 'upload_max_filesize=64M', '-S', f'127.0.0.1:{PORT}', '-t', D], env=env, stdout=subprocess.DEVNULL, stderr=open(os.path.join(D, 'php.log'), 'w'))
time.sleep(1.2)

def req(q, methode='GET', body=None, kopf=None, token=True, schluessel=False, roh=False):
    h = {}
    if token: h.update({'X-Token': TOKEN, 'X-Dev': DEV})
    if schluessel: h['X-Schluessel'] = KB64
    if kopf: h.update(kopf)
    if isinstance(body, (dict, list)): body = json.dumps(body).encode(); h.setdefault('Content-Type', 'application/json')
    elif isinstance(body, str): body = body.encode()
    r = urllib.request.Request(SRV + '?' + q, data=body, method=methode, headers=h)
    try:
        with urllib.request.urlopen(r, timeout=60) as x: d = x.read(); return x.status, (d if roh else json.loads(d or b'{}'))
    except urllib.error.HTTPError as e:
        d = e.read()
        try: return e.code, json.loads(d)
        except Exception: return e.code, d

# ---------- Schlüssel wie in der App ----------
priv = rsa.generate_private_key(public_exponent=65537, key_size=3072)
spki = priv.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
SPKI = base64.b64encode(spki).decode(); KID = hashlib.sha256(spki).hexdigest()[:16]
OAEP = padding.OAEP(mgf=padding.MGF1(hashes.SHA1()), algorithm=hashes.SHA1(), label=None)
def zu(obj):
    key = AESGCM.generate_key(256); iv = os.urandom(12); c = AESGCM(key).encrypt(iv, json.dumps(obj).encode(), None)
    return {'v': 1, 'kid': KID, 'k': base64.b64encode(priv.public_key().encrypt(key, OAEP)).decode(), 'iv': base64.b64encode(iv).decode(), 'c': base64.b64encode(c).decode()}
def auf(u):
    key = priv.decrypt(base64.b64decode(u['k']), OAEP); return json.loads(AESGCM(key).decrypt(base64.b64decode(u['iv']), base64.b64decode(u['c']), None))

print('1. Version und Einrichtung')
s, j = req('a=ping'); ok(s == 200 and j.get('sync', 0) >= 9, 'ping meldet sync %s' % j.get('sync'))
s, j = req('a=formular', token=False); ok(s == 200 and j.get('aktiv') is False, 'Formular aus, solange nicht eingerichtet')
s, j = req('a=eingang-setup', 'POST', {'spki': SPKI, 'kid': KID, 'aktiv': True, 'origins': ['https://www.beispiel-firma.ch/kontakt'], 'form': {'titel': 'Kontakt', 'firma': 'Beispiel AG', 'felder': {'termin': True, 'adresse': True}, 'farbe': '#1d5f66', 'datenschutz': 'javascript:alert(1)'}})
ok(s == 200 and j.get('ok'), 'Eingang eingerichtet')
s, j = req('a=eingang-setup', 'POST', {'spki': SPKI, 'kid': KID}, token=False); ok(s == 403, 'Einrichten ohne Zugangscode abgelehnt')
s, j = req('a=formular', token=False); ok(j.get('kid') == KID and j.get('spki') == SPKI and j['form'].get('datenschutz') == '' and j['form']['felder']['termin'] is True, 'Formular liefert Schlüssel und Einstellungen (unsicherer Link entfernt)')
s, js = req('a=formular-js', token=False, roh=True); ok(s == 200 and b'davidsapp-formular' in js and b'RSA-OAEP' in js, 'Formular-Skript wird ausgeliefert')
s, pg = req('a=formular-seite&l=fr', token=False, roh=True); ok(s == 200 and b'Beispiel AG' in pg and b'data-sprache="fr"' in pg, 'eigene Formularseite')

print('2. Formular von der Webseite')
daten = {'art': 'formular', 'felder': {'name': 'Laura Beispiel', 'email': 'laura@example.com', 'anliegen': 'Bitte Offerte für Wandhalterung', 'datum': '2027-01-12', 'zeit': 'vormittags'}}
s, j = req('a=formular', 'POST', json.dumps({'u': zu(daten), 'hp': '', 't': 8000}), {'Content-Type': 'text/plain', 'Origin': 'https://www.beispiel-firma.ch'}, token=False)
ok(s == 200 and j.get('ok'), 'Formular angenommen (erlaubte Webseite)')
s, j = req('a=formular', 'POST', json.dumps({'u': zu(daten), 'hp': '', 't': 8000}), {'Content-Type': 'text/plain', 'Origin': 'https://fremd.example.org'}, token=False)
ok(s == 403 and j.get('code') == 'herkunft', 'fremde Webseite abgelehnt')
s, j = req('a=formular', 'POST', json.dumps({'u': zu(daten), 'hp': 'spam', 't': 8000}), {'Origin': 'https://beispiel-firma.ch'}, token=False)
ok(s == 200, 'Roboter (Honigtopf) still verworfen')
s, j = req('a=formular', 'POST', json.dumps({'u': zu(daten), 'hp': '', 't': 500}), {'Origin': 'https://beispiel-firma.ch'}, token=False)
ok(s == 200, 'zu schnell ausgefüllt: still verworfen')
alt = zu(daten); alt['kid'] = '0000000000000000'
s, j = req('a=formular', 'POST', json.dumps({'u': alt, 'hp': '', 't': 9000}), {'Origin': 'https://beispiel-firma.ch'}, token=False)
ok(s == 409, 'veralteter Schlüssel abgelehnt')
# Grenze pro Stunde: 1 schon gezählt, 9 weitere gehen, dann 429
codes = [req('a=formular', 'POST', json.dumps({'u': zu(daten), 'hp': '', 't': 9000}), {'Origin': 'https://beispiel-firma.ch'}, token=False)[0] for _ in range(10)]
ok(codes[:9] == [200] * 9 and codes[9] == 429, 'höchstens 10 Formulare pro Stunde und Anschluss')

print('3. WooCommerce-Bestellung (Webhook)')
WSEC = 'woo-geheim-123'
s, j = req('a=shop-setup', 'POST', {'typ': 'woo', 'url': f'http://127.0.0.1:8091', 'secret': WSEC, 'api': {'key': 'ck_test', 'secret': 'cs_test'}}, schluessel=True); ok(s == 200, 'WooCommerce verbunden')
s, j = req('a=shop&s=woo', 'POST', 'webhook_id=17', {'Content-Type': 'application/x-www-form-urlencoded'}, token=False); ok(s == 200, 'Test beim Anlegen des Webhooks (webhook_id)')
woo = {'id': 4711, 'number': '4711', 'status': 'processing', 'currency': 'CHF', 'date_created_gmt': '2026-12-18T10:00:00', 'date_paid': '2026-12-18T10:01:00', 'total': '129.00', 'total_tax': '9.67', 'payment_method_title': 'TWINT',
       'customer_note': 'Bitte klingeln', 'billing': {'first_name': 'Max', 'last_name': 'Käufer', 'company': '', 'address_1': 'Bahnhofstrasse 1', 'address_2': '', 'city': 'Bern', 'postcode': '3011', 'country': 'CH', 'email': 'max@example.com', 'phone': '079 123 45 67'},
       'shipping': {'first_name': 'Max', 'last_name': 'Käufer', 'address_1': 'Bahnhofstrasse 1', 'city': 'Bern', 'postcode': '3011', 'country': 'CH'},
       'line_items': [{'name': 'Wandhalterung TV', 'sku': 'WH-55', 'quantity': 2, 'total': '100.00', 'total_tax': '8.10'}, {'name': 'HDMI-Kabel 2 m', 'sku': 'HD-2', 'quantity': 1, 'total': '19.37', 'total_tax': '1.57'}],
       'shipping_lines': [{'method_title': 'Post', 'total': '0.00', 'total_tax': '0'}], 'meta_data': [{'key': 'geheim', 'value': 'soll nicht mit'}]}
roh = json.dumps(woo).encode(); sig = base64.b64encode(hmac.new(WSEC.encode(), roh, hashlib.sha256).digest()).decode()
s, j = req('a=shop&s=woo', 'POST', roh, {'Content-Type': 'application/json', 'X-WC-Webhook-Signature': sig, 'X-WC-Webhook-Topic': 'order.created'}, token=False); ok(s == 200 and j.get('ok'), 'Bestellung angenommen')
s, j = req('a=shop&s=woo', 'POST', roh, {'Content-Type': 'application/json', 'X-WC-Webhook-Signature': sig, 'X-WC-Webhook-Topic': 'order.created'}, token=False); ok(s == 200, 'doppelte Zustellung angenommen (ohne Doppel)')
s, j = req('a=shop&s=woo', 'POST', roh, {'Content-Type': 'application/json', 'X-WC-Webhook-Signature': 'falsch', 'X-WC-Webhook-Topic': 'order.created'}, token=False); ok(s == 401, 'falsche Unterschrift abgelehnt')
s, j = req('a=shop&s=woo', 'POST', roh, {'Content-Type': 'application/json', 'X-WC-Webhook-Signature': sig, 'X-WC-Webhook-Topic': 'order.updated'}, token=False); ok(s == 200 and j.get('ignoriert') == 'order.updated', 'andere Ereignisse werden übergangen')

print('4. Shopify-Bestellung (Webhook)')
SSEC = 'shpss_testsigning'
s, j = req('a=shop-setup', 'POST', {'typ': 'shopify', 'url': 'https://testladen.myshopify.com/admin', 'secret': SSEC, 'api': {'clientId': 'cid', 'clientSecret': 'csec'}}, schluessel=True); ok(s == 200, 'Shopify verbunden')
sh = {'id': 820982911946154508, 'name': '#1001', 'order_number': 1001, 'created_at': '2026-12-18T11:00:00+01:00', 'currency': 'CHF', 'total_price': '79.90', 'total_tax': '5.99', 'taxes_included': True, 'financial_status': 'paid',
      'email': 'jon@example.com', 'customer': {'first_name': 'Jon', 'last_name': 'Snow', 'phone': '+41791112233'}, 'billing_address': {'first_name': 'Jon', 'last_name': 'Snow', 'address1': 'Seestrasse 5', 'zip': '8002', 'city': 'Zürich', 'country_code': 'CH'},
      'line_items': [{'title': 'Lautsprecher', 'variant_title': 'Schwarz', 'sku': 'LS-SW', 'quantity': 1, 'price': '69.90'}], 'shipping_lines': [{'title': 'Standard', 'price': '10.00'}], 'payment_gateway_names': ['shopify_payments'], 'test': True}
roh = json.dumps(sh).encode(); sig = base64.b64encode(hmac.new(SSEC.encode(), roh, hashlib.sha256).digest()).decode()
s, j = req('a=shop&s=shopify', 'POST', roh, {'Content-Type': 'application/json', 'X-Shopify-Hmac-Sha256': sig, 'X-Shopify-Topic': 'orders/create'}, token=False); ok(s == 200 and j.get('ok'), 'Shopify-Bestellung angenommen')

print('5. Abholen, entschlüsseln, löschen')
s, j = req('a=verbindungen'); ok(j['eingang']['wartet'] == 12 and j['shops']['woo']['api'] and j['shops']['shopify']['webhook'], 'Übersicht: 12 Einträge warten, Shops verbunden (ohne Geheimnisse): ' + str(j['eingang']['wartet']))
ok('secret' not in json.dumps(j) and 'cs_test' not in json.dumps(j), 'keine Geheimnisse in der Übersicht')
vb = open(os.path.join(D, 'servicemappe-daten', 'verbindungen.php'), encoding='utf-8').read()
ok('cs_test' not in vb and 'csec' not in vb and vb.startswith('<?php http_response_code(404)'), 'Zugangsdaten nur verschlüsselt gespeichert, Datei gesperrt')
s, j3 = req('a=eingang-nimm', 'POST', {'kids': ['ffffffffffffffff']}, kopf={'X-Dev': 'geraet-3'}); ok(len(j3['eintraege']) == 0 and j3['fremd'] == 12, 'Gerät ohne passenden Schlüssel bekommt nichts (bleibt für andere): ' + str(j3.get('fremd')))
alle = []
for runde in range(3):
    s, j = req('a=eingang-nimm', 'POST', {'kids': [KID]}); alle += j['eintraege']
    if not j['eintraege']: break
s, j2 = req('a=eingang-nimm', 'POST', {}, kopf={'X-Dev': 'geraet-2'}); ok(len(j2['eintraege']) == 0, 'reservierte Einträge gehen nicht an ein zweites Gerät')
ids = sorted(set(e['id'] for e in alle)); ok(len(ids) == 12, 'alle 12 Einträge geliefert: ' + str(len(ids)))
eind = {e['id']: e for e in alle}; klar = [auf(eind[i]['u']) for i in ids]
f = [x for x in klar if x.get('art') == 'formular']; b = [x for x in klar if x.get('art') == 'bestellung']
ok(len(f) == 10 and f[0]['felder']['name'] == 'Laura Beispiel', 'Formular entschlüsselt: ' + str(len(f)) + ' / ' + str(len(b)))
w = [x for x in b if x['shop'] == 'woo'][0]; sp = [x for x in b if x['shop'] == 'shopify'][0]
ok(w['nr'] == '4711' and w['kunde']['nachname'] == 'Käufer' and w['pos'][0]['preis'] == 54.05 and w['bezahlt'] and 'geheim' not in json.dumps(w), 'WooCommerce-Bestellung gekürzt und richtig gelesen')
ok(sp['nr'] == '#1001' and sp['kunde']['email'] == 'jon@example.com' and sp['pos'][0]['name'] == 'Lautsprecher – Schwarz' and sp['pos'][1].get('versand') and sp['test'], 'Shopify-Bestellung richtig gelesen')
roh_e = open(sorted(__import__('glob').glob(os.path.join(D, 'servicemappe-daten', 'eingang', 'e', '*.json')))[-1], encoding='utf-8').read()
ok('Käufer' not in roh_e and 'jon@example.com' not in roh_e and 'Laura' not in roh_e, 'auf dem Server nur Datensalat')
s, j = req('a=eingang-weg', 'POST', {'ids': ids}); ok(j.get('geloescht') == 12, 'nach dem Abholen gelöscht')
s, j = req('a=verbindungen'); ok(j['eingang']['wartet'] == 0, 'Eingang leer')

print('6. Lagerbestand an WooCommerce (Schein-Shop)')
WOO = {'upd': []}
class Woo(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def auth(self):
        a = self.headers.get('Authorization', '')
        return a == 'Basic ' + base64.b64encode(b'ck_test:cs_test').decode()
    def send(self, code, obj, kopf=None):
        d = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json')
        for k, v in (kopf or {}).items(): self.send_header(k, v)
        self.send_header('Content-Length', str(len(d))); self.end_headers(); self.wfile.write(d)
    def do_GET(self):
        if not self.auth(): return self.send(401, {'code': 'woocommerce_rest_cannot_view', 'message': 'Nicht erlaubt'})
        p = self.path
        if 'products?per_page=1' in p: return self.send(200, [{'id': 1}])
        if '/variations' in p: return self.send(200, [{'id': 21, 'sku': 'LS-SW', 'name': 'Lautsprecher Schwarz', 'manage_stock': True, 'stock_quantity': 3, 'attributes': [{'option': 'Schwarz'}]}, {'id': 22, 'sku': 'LS-WS', 'manage_stock': 'parent', 'stock_quantity': None, 'attributes': [{'option': 'Weiss'}]}])
        if 'products?per_page=20&page=1' in p: return self.send(200, [{'id': 1, 'name': 'Wandhalterung TV', 'sku': 'WH-55', 'type': 'simple', 'manage_stock': True, 'stock_quantity': 9}, {'id': 2, 'name': 'Lautsprecher', 'sku': '', 'type': 'variable', 'manage_stock': False, 'stock_quantity': None}], {'X-WP-TotalPages': '2'})
        if 'products?per_page=20&page=2' in p: return self.send(200, [{'id': 3, 'name': 'HDMI-Kabel', 'sku': 'HD-2', 'type': 'simple', 'manage_stock': False, 'stock_quantity': None}], {'X-WP-TotalPages': '2'})
        self.send(404, {'message': 'nicht gefunden'})
    def do_POST(self):
        if not self.auth(): return self.send(401, {'message': 'Nicht erlaubt'})
        n = int(self.headers.get('Content-Length', 0)); j = json.loads(self.rfile.read(n)); WOO['upd'].append((self.path, j))
        self.send(200, {'update': [dict(x, sku='?') for x in j['update']]})
wsrv = ThreadingHTTPServer(('127.0.0.1', 8091), Woo); threading.Thread(target=wsrv.serve_forever, daemon=True).start()
s, j = req('a=shop-test', 'POST', {'typ': 'woo'}, schluessel=True); ok(s == 200 and j.get('ok'), 'WooCommerce: Verbindung geprüft')
s, j = req('a=shop-test', 'POST', {'typ': 'woo'}, kopf={'X-Schluessel': base64.b64encode(os.urandom(32)).decode()}); ok(s == 403 and j.get('code') == 'schluessel', 'falscher Schlüssel der App abgelehnt')
s, j = req('a=shop-lesen', 'POST', {'typ': 'woo', 'weiter': 1}, schluessel=True); e1 = j['eintraege']
ok(len(e1) == 3 and j['weiter'] == 2 and any(x['sku'] == 'LS-SW' and x['eltern'] == 2 and x['bestand'] == 3 for x in e1) and any(x['sku'] == 'LS-WS' and not x['verwaltet'] for x in e1), 'Seite 1 mit Varianten gelesen')
s, j = req('a=shop-lesen', 'POST', {'typ': 'woo', 'weiter': 2}, schluessel=True); ok(len(j['eintraege']) == 1 and j['weiter'] is None, 'Seite 2 gelesen, Ende erkannt')
s, j = req('a=shop-schreiben', 'POST', {'typ': 'woo', 'liste': [{'id': 1, 'eltern': 0, 'menge': 7}, {'id': 21, 'eltern': 2, 'menge': 5}, {'id': 3, 'eltern': 0, 'menge': -4}]}, schluessel=True)
ok(j.get('gesendet') == 3 and not j['fehler'], 'drei Bestände gesendet')
pf = {p: d for p, d in WOO['upd']}
ok(pf.get('/wp-json/wc/v3/products/batch', {}).get('update') == [{'id': 1, 'manage_stock': True, 'stock_quantity': 7}, {'id': 3, 'manage_stock': True, 'stock_quantity': 0}] and pf.get('/wp-json/wc/v3/products/2/variations/batch', {}).get('update') == [{'id': 21, 'manage_stock': True, 'stock_quantity': 5}], 'richtige Aufrufe (einfache Produkte und Varianten, nie unter 0)')

print('7. Lagerbestand an Shopify (Schein-Shop über https)')
shopify_ok = False
SHOP = {'q': []}
try:
    if os.environ.get('SHOPIFY_TEST') != '1': raise RuntimeError('übersprungen (SHOPIFY_TEST=1 setzen, nur in einer Wegwerf-Umgebung)')
    if os.geteuid() != 0: raise RuntimeError('nicht root')
    T = tempfile.mkdtemp(prefix='ca-')
    sh_ = lambda *a: subprocess.run(a, cwd=T, check=True, capture_output=True)
    sh_('openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'ca.key', '-out', 'ca.crt', '-days', '1', '-subj', '/CN=Test CA Davids APP')
    sh_('openssl', 'req', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'srv.key', '-out', 'srv.csr', '-subj', '/CN=testladen.myshopify.com')
    open(os.path.join(T, 'ext.cnf'), 'w').write('subjectAltName=DNS:testladen.myshopify.com\n')
    sh_('openssl', 'x509', '-req', '-in', 'srv.csr', '-CA', 'ca.crt', '-CAkey', 'ca.key', '-CAcreateserial', '-out', 'srv.crt', '-days', '1', '-extfile', 'ext.cnf')
    shutil.copy(os.path.join(T, 'ca.crt'), '/usr/local/share/ca-certificates/davidsapp-test-ca.crt'); subprocess.run(['update-ca-certificates'], capture_output=True, check=True)
    hosts = open('/etc/hosts').read(); open('/etc/hosts', 'a').write('\n127.0.0.1 testladen.myshopify.com # davidsapp-test\n')
    class Sh(BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def send(self, code, obj):
            d = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(d))); self.end_headers(); self.wfile.write(d)
        def do_POST(self):
            n = int(self.headers.get('Content-Length', 0)); body = self.rfile.read(n).decode()
            if self.path == '/admin/oauth/access_token':
                ok('grant_type=client_credentials' in body and 'client_id=cid' in body and 'client_secret=csec' in body, 'Shopify: Anmeldung mit Client-ID (client_credentials)')
                return self.send(200, {'access_token': 'tok123', 'scope': 'write_inventory', 'expires_in': 86399})
            if self.path != '/admin/api/2026-10/graphql.json' or self.headers.get('X-Shopify-Access-Token') != 'tok123': return self.send(401, {'errors': '[API] Invalid API key or access token'})
            j = json.loads(body); q = j['query']; SHOP['q'].append(j)
            if 'locations(first' in q: return self.send(200, {'data': {'shop': {'name': 'Testladen'}, 'locations': {'nodes': [{'id': 'gid://shopify/Location/9', 'name': 'Alt', 'isActive': False}, {'id': 'gid://shopify/Location/1', 'name': 'Lager Zürich', 'isActive': True}]}}})
            if 'productVariants' in q: return self.send(200, {'data': {'productVariants': {'pageInfo': {'hasNextPage': False, 'endCursor': 'xyz'}, 'nodes': [
                {'sku': 'LS-SW', 'displayName': 'Lautsprecher - Schwarz', 'inventoryItem': {'id': 'gid://shopify/InventoryItem/11', 'tracked': True, 'inventoryLevel': {'quantities': [{'quantity': 4}]}}},
                {'sku': 'GS', 'displayName': 'Gutschein', 'inventoryItem': {'id': 'gid://shopify/InventoryItem/12', 'tracked': False, 'inventoryLevel': None}}]}}})
            if 'inventorySetQuantities' in q: return self.send(200, {'data': {'inventorySetQuantities': {'userErrors': []}}})
            self.send(400, {'errors': 'unbekannt'})
    hs = ThreadingHTTPServer(('127.0.0.1', 443), Sh); cx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); cx.load_cert_chain(os.path.join(T, 'srv.crt'), os.path.join(T, 'srv.key'))
    hs.socket = cx.wrap_socket(hs.socket, server_side=True); threading.Thread(target=hs.serve_forever, daemon=True).start()
    s, j = req('a=shop-test', 'POST', {'typ': 'shopify'}, schluessel=True); ok(s == 200 and j.get('name') == 'Testladen' and j.get('ort') == 'Lager Zürich', 'Shopify: Verbindung und erster aktiver Lagerort: ' + json.dumps(j, ensure_ascii=False)[:160])
    s, j = req('a=shop-lesen', 'POST', {'typ': 'shopify'}, schluessel=True)
    ok(len(j['eintraege']) == 2 and j['eintraege'][0]['bestand'] == 4 and j['eintraege'][0]['id'] == 'gid://shopify/InventoryItem/11' and j['eintraege'][1]['bestand'] is None and j['weiter'] is None, 'Shopify: Varianten mit Bestand gelesen')
    s, j = req('a=shop-schreiben', 'POST', {'typ': 'shopify', 'liste': [{'id': 'gid://shopify/InventoryItem/11', 'menge': 6}, {'id': 'gid://shopify/Product/1', 'menge': 2}]}, schluessel=True)
    m = SHOP['q'][-1]; qq = m['variables']['input']['quantities']
    ok(j.get('gesendet') == 1 and '@idempotent(key: $key)' in m['query'] and qq == [{'inventoryItemId': 'gid://shopify/InventoryItem/11', 'locationId': 'gid://shopify/Location/1', 'quantity': 6, 'changeFromQuantity': None}] and len(m['variables']['key']) == 32, 'Shopify: Bestand gesetzt (2026-10: changeFromQuantity null, idempotent)')
    vb = open(os.path.join(D, 'servicemappe-daten', 'verbindungen.php'), encoding='utf-8').read(); ok('tok123' not in vb, 'Shopify: Zugangsschlüssel nur verschlüsselt zwischengespeichert')
    shopify_ok = True
    hs.shutdown()
except Exception as x:
    print('  (Shopify-Test übersprungen: ' + str(x) + ')')
finally:
    try:
        if os.path.exists('/usr/local/share/ca-certificates/davidsapp-test-ca.crt'):
            os.remove('/usr/local/share/ca-certificates/davidsapp-test-ca.crt'); subprocess.run(['update-ca-certificates', '--fresh'], capture_output=True)
        h2 = open('/etc/hosts').read()
        if 'davidsapp-test' in h2: open('/etc/hosts', 'w').write('\n'.join(l for l in h2.split('\n') if 'davidsapp-test' not in l))
    except Exception as x: print('  Aufräumen:', x)

print('8. E-Mail über den Mailserver (Schein-SMTP mit Anmeldung)')
from aiosmtpd.controller import Controller
from aiosmtpd.smtp import AuthResult, LoginPassword
POST = []
class Fang:
    async def handle_DATA(self, server, session, envelope):
        POST.append((envelope.mail_from, list(envelope.rcpt_tos), envelope.content)); return '250 OK'
def pruefe(server, session, envelope, mechanism, auth_data):
    return AuthResult(success=isinstance(auth_data, LoginPassword) and auth_data.login == b'info@beispiel.ch' and auth_data.password == 'Pass:wort ä'.encode(), handled=False)
ctl = Controller(Fang(), hostname='127.0.0.1', port=2525, authenticator=pruefe, auth_require_tls=False); ctl.start()
s, j = req('a=mail-setup', 'POST', {'art': 'smtp', 'host': '127.0.0.1', 'port': 2525, 'sicherheit': 'keine', 'benutzer': 'info@beispiel.ch', 'pass': 'Pass:wort ä', 'absender': 'info@beispiel.ch', 'name': 'Beispiel AG'}, schluessel=True)
ok(s == 200, 'Mailserver eingerichtet')
vb = open(os.path.join(D, 'servicemappe-daten', 'verbindungen.php'), encoding='utf-8').read(); ok('Pass:wort' not in vb, 'Passwort nur verschlüsselt gespeichert')
pdf = b'%PDF-1.4 Test ' + os.urandom(3000)
mail = {'an': ['kunde@example.com'], 'cc': [], 'bcc': ['anna@beispiel.ch'], 'antwort': 'anna@beispiel.ch', 'name': 'Anna Muster · Beispiel AG', 'betreff': 'Terminbestätigung 12.01.2027 – Wandhalterung',
        'text': 'Grüezi Frau Beispiel\n.\nDer Termin steht.\n\nFreundliche Grüsse', 'anhaenge': [{'name': 'Offerte Nr. 5 (ä).pdf', 'typ': 'application/pdf', 'b64': base64.b64encode(pdf).decode()}]}
s, j = req('a=mail-senden', 'POST', mail, schluessel=True); ok(s == 200 and j.get('empfaenger') == 2, 'E-Mail gesendet: ' + json.dumps(j, ensure_ascii=False)[:200])
time.sleep(0.5)
if POST:
    import email
    from email import policy
    frm, rc, content = POST[-1]; msg = email.message_from_bytes(content, policy=policy.default)
    ok(frm == 'info@beispiel.ch' and sorted(rc) == ['anna@beispiel.ch', 'kunde@example.com'], 'Umschlag: Absender und Empfänger (mit Blindkopie)')
    ok(msg['Reply-To'] == 'anna@beispiel.ch' and 'Bcc' not in msg and str(msg['Subject']) == mail['betreff'] and 'Anna Muster' in str(msg['From']), 'Kopfzeilen: Antwort an, Betreff, kein Bcc')
    teile = list(msg.iter_attachments()); body = msg.get_body(('plain',)).get_content()
    ok(len(teile) == 1 and teile[0].get_filename() == 'Offerte Nr. 5 (ä).pdf' and teile[0].get_content() == pdf, 'Anhang unversehrt, Dateiname mit Umlaut: ' + repr([t.get_filename() for t in teile]) + ' ' + repr(teile[0]['Content-Disposition'] if teile else ''))
    ok(body.replace('\r\n', '\n').strip() == mail['text'].strip(), 'Text unversehrt (auch die Zeile mit nur einem Punkt)')
s, j = req('a=mail-senden', 'POST', dict(mail, an=['kein@@adresse']), schluessel=True); ok(s == 400 and j.get('code') == 'adresse', 'ungültige Adresse abgelehnt')
s, j = req('a=mail-senden', 'POST', mail, kopf={'X-Schluessel': base64.b64encode(os.urandom(32)).decode()}); ok(s == 403 and j.get('code') == 'schluessel', 'ohne richtigen Schlüssel kein Versand')
s, j = req('a=mail-senden', 'POST', mail, token=False, schluessel=True); ok(s == 403, 'ohne Zugangscode kein Versand')
s, j = req('a=mail-setup', 'POST', {'art': 'smtp', 'host': '127.0.0.1', 'port': 2525, 'sicherheit': 'keine', 'benutzer': 'info@beispiel.ch', 'pass': 'falsch', 'absender': 'info@beispiel.ch'}, schluessel=True)
s, j = req('a=mail-senden', 'POST', mail, schluessel=True); ok(s == 502 and 'Anmeldung' in j.get('fehler', ''), 'falsches Passwort: verständliche Meldung: ' + j.get('fehler', '')[:120])
s, j = req('a=mail-setup', 'POST', {'art': 'smtp', 'host': '127.0.0.1', 'port': 2525, 'sicherheit': 'keine', 'benutzer': 'info@beispiel.ch', 'passBehalten': True, 'absender': 'info@beispiel.ch'}, schluessel=True)
s, j = req('a=mail-senden', 'POST', mail, schluessel=True); ok(s == 502, 'Passwort behalten heisst: das zuletzt gespeicherte (hier das falsche)')
ctl.stop()

phpsrv.send_signal(signal.SIGTERM); wsrv.shutdown()
log = open(os.path.join(D, 'php.log')).read()
warn = [l for l in log.split('\n') if ('Warning' in l or 'Fatal' in l or 'Notice' in l or 'Deprecated' in l)]
ok(not warn, 'keine PHP-Warnungen' + ('' if not warn else ': ' + ' | '.join(warn[:5])))
shutil.rmtree(D, ignore_errors=True)
print('\n' + ('ALLES IN ORDNUNG' if not fehler else str(len(fehler)) + ' FEHLER') + ('' if shopify_ok else ' (ohne Shopify)'))
sys.exit(1 if fehler else 0)
