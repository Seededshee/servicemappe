# Test der sync.php (Version 5): E-Mail-Konten prüfen, Posteingang lesen (IMAP und POP3), senden, Microsoft-Anmeldung.
# Start: python3 tests/konten.py   (braucht php, cryptography, aiosmtpd; Test-Mailserver aus tests/mailserver.py)
import re, base64, hashlib, json, os, subprocess, sys, tempfile, threading, time, urllib.parse, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mailserver as MS

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOKEN = 'test-zugang-0123456789abcdef'; DEV = 'geraet-1'; K = os.urandom(32); KB64 = base64.b64encode(K).decode()
PORT = 8091; SRV = f'http://127.0.0.1:{PORT}/sync.php'; MSPORT = 8099
fehler = []
def ok(c, t):
    print(('  ok  ' if c else '  FEHLER ') + t)
    if not c: fehler.append(t)

# ---------- Server vorbereiten ----------
smtpctl = MS.start(1143, 1110, 1587)
D = tempfile.mkdtemp(prefix='srv5-')
php = open(os.path.join(H, 'dist', 'sync-davidsapp.php'), encoding='utf-8').read().replace("'__ZUGANG__'", "'" + hashlib.sha256(TOKEN.encode()).hexdigest() + "'")
php = php.replace('$POST_MAX_MB = 15;', '$POST_MAX_MB = 1;')
open(os.path.join(D, 'sync.php'), 'w', encoding='utf-8').write(php)
env = {k: v for k, v in os.environ.items() if k.lower() not in ('http_proxy', 'https_proxy', 'all_proxy')}; env['PHP_CLI_SERVER_WORKERS'] = '4'
phpsrv = subprocess.Popen(['php', '-d', 'post_max_size=64M', '-S', f'127.0.0.1:{PORT}', '-t', D], env=env, stdout=subprocess.DEVNULL, stderr=open(os.path.join(D, 'php.log'), 'w'))
time.sleep(1.2)
oh = urllib.request.build_opener(urllib.request.ProxyHandler({}))

def req(q, methode='POST', body=None, token=True, schluessel=True, roh=False, url=None):
    h = {}
    if token: h.update({'X-Token': TOKEN, 'X-Dev': DEV})
    if schluessel: h['X-Schluessel'] = KB64
    if isinstance(body, (dict, list)): body = json.dumps(body).encode(); h['Content-Type'] = 'application/json'
    r = urllib.request.Request(url or (SRV + '?' + q), data=body if methode == 'POST' else None, method=methode, headers=h)
    try:
        with oh.open(r, timeout=90) as x: d = x.read(); return x.status, (d if roh else json.loads(d or b'{}'))
    except urllib.error.HTTPError as e:
        d = e.read()
        try: return e.code, (d if roh else json.loads(d))
        except Exception: return e.code, d

LOC = {'host': '127.0.0.1', 'sich': 'keine'}
IMAPK = {'adresse': MS.BENUTZER, 'name': 'Info Beispiel', 'ein': dict(LOC, proto='imap', port=1143), 'aus': dict(LOC, port=1587), 'benutzer': MS.BENUTZER}
def kopf(b64): return base64.b64decode(b64).decode('latin-1')

try:
    print('1. Version')
    s, j = req('a=ping', 'GET', schluessel=False); ok(s == 200 and j.get('sync', 0) >= 9, 'ping meldet sync %s' % j.get('sync'))
    s, j = req('a=verbindungen', 'GET', schluessel=False); ok(s == 200 and j.get('sync', 0) >= 5 and j.get('konten') == [], 'verbindungen: noch keine Konten')

    print('2. Anmelden und prüfen (IMAP + SMTP)')
    s, j = req('a=konto-pruefen', body=dict(IMAPK, **{'pass': 'falsch'}, speichern=True))
    ok(s == 200 and j['gueltig'] is False and not j['ein']['ok'] and not j['aus']['ok'] and 'Anmeldung' in j['ein']['text'], 'falsches Passwort: Eingang und Versand abgelehnt, nichts gespeichert')
    ok(j.get('gespeichert') is False and req('a=konten')[1]['konten'] == [], 'ungeprüftes neues Konto wird nicht gespeichert')
    s, j = req('a=konto-pruefen', body=dict(IMAPK, **{'pass': MS.PASSWORT}, speichern=True))
    ok(s == 200 and j['gueltig'] and j['ein']['ok'] and j['aus']['ok'] and j['ein'].get('anzahl') == 4 and j['gespeichert'], 'richtiges Passwort: Eingang (4 Nachrichten) und Versand geprüft, gespeichert')
    KID = j['id']; ok(len(MS.SMTP_FANG) == 0, 'beim Prüfen wird keine E-Mail gesendet')
    s, j = req('a=konten'); kk = j['konten'][0] if j.get('konten') else {}
    ok(kk.get('adresse') == MS.BENUTZER and kk.get('geprueft', 0) > 0 and 'geheim' not in json.dumps(j) and MS.PASSWORT not in json.dumps(j, ensure_ascii=False), 'Liste ohne Passwort und ohne Geheimnis')
    vb = open(os.path.join(D, 'servicemappe-daten', 'verbindungen.php'), encoding='utf-8').read()
    ok(MS.PASSWORT not in vb and 'Pass:wort' not in vb, 'Passwort liegt auf dem Server nur verschlüsselt')
    s, j = req('a=konto-pruefen', body=dict(IMAPK, id=KID, **{'pass': ''}, speichern=True)); ok(j.get('gueltig') and j.get('id') == KID, 'erneut prüfen ohne Passwort (gespeichertes wird verwendet)')
    s, j = req('a=konto-pruefen', body=dict(IMAPK, id=KID, **{'pass': ''}, speichern=True), schluessel=False); ok(s == 400 and j.get('code') == 'schluessel', 'ohne Schlüssel der App: abgelehnt')
    s, j = req('a=konto-pruefen', body=dict(IMAPK, **{'pass': MS.PASSWORT}), token=False); ok(s == 403, 'ohne Zugangscode: abgelehnt')

    print('3. Posteingang IMAP')
    s, j = req('a=post-liste', body={'id': KID, 'max': 3})
    ok(s == 200 and j['proto'] == 'imap' and j['gesamt'] == 4 and len(j['liste']) == 3 and j['mehr'] is True and j['bis'] == 2, 'die neusten 3 von 4, weitere vorhanden')
    L = j['liste']; ok([x['nr'] for x in L] == [4, 3, 2], 'neuste zuerst'); print('    nr', [x['nr'] for x in L], [x['uid'] for x in L])
    ok('Neue Angebote' in kopf(L[0]['kopf']) and '=?ISO-8859-1?Q?Offerte' in kopf(L[1]['kopf']) and 'Message-ID: <a3@mueller.ch>' in kopf(L[1]['kopf']), 'Kopfzeilen roh (Base64) für die App')
    ok(j['ungelesen'] == 3 and '\\Seen' not in L[0]['flags'], '3 ungelesen (eine schon gelesen)')
    s, j2 = req('a=post-liste', body={'id': KID, 'max': 3, 'bis': j['bis']}); print('    nachladen', json.dumps({k: v for k, v in j2.items() if k != 'liste'}), [x['nr'] for x in j2.get('liste', [])]); ok(len(j2['liste']) == 1 and j2['liste'][0]['nr'] == 1 and j2['mehr'] is False, 'ältere nachladen')
    uid3 = L[1]['uid']
    s, j = req('a=post-holen', body={'id': KID, 'uid': uid3}); raw = base64.b64decode(j['roh'])
    ok(s == 200 and b'Offerte%20M%C3%BCller.pdf' in raw and 'l\xe4uft'.encode('latin-1') in raw and j['gekuerzt'] is False, 'ganze Nachricht roh (Anhang, Latin-1 unverändert)')
    ok('\\Seen' not in MS.POST.boxen['INBOX'][2]['flags'], 'ohne «gelesen» bleibt sie ungelesen')
    s, j = req('a=post-holen', body={'id': KID, 'uid': uid3, 'gelesen': True}); ok('\\Seen' in MS.POST.boxen['INBOX'][2]['flags'], 'mit «gelesen»: auf dem Server als gelesen markiert')
    s, j = req('a=post-markieren', body={'id': KID, 'uid': uid3, 'gelesen': False}); ok(s == 200 and '\\Seen' not in MS.POST.boxen['INBOX'][2]['flags'], 'wieder ungelesen')
    MS.POST.add('INBOX', b'Subject: gross\r\nFrom: x@y.ch\r\nMessage-ID: <gross@y.ch>\r\n\r\n' + b'x' * 1300000, set()); g = MS.POST.boxen['INBOX'][-1]['uid']
    s, j = req('a=post-holen', body={'id': KID, 'uid': str(g)}); ok(j.get('gekuerzt') is True and len(base64.b64decode(j['roh'])) == 1048576, 'zu grosse Nachricht: gekürzt geliefert')
    MS.POST.boxen['INBOX'].pop()
    s, j = req('a=post-holen', body={'id': KID, 'uid': '9999'}); ok(s == 502 and 'nicht mehr vorhanden' in j.get('fehler', ''), 'gelöschte Nachricht: verständliche Meldung')

    print('4. Senden über das Konto, Ablage in «Gesendet»')
    n0 = len(MS.POST.boxen['Gesendet'])
    s, j = req('a=mail-senden', body={'konto': KID, 'an': ['anna@kunde.ch'], 'betreff': 'Re: Termin morgen', 'text': 'Grüezi Anna\n\nJa, das passt.\n', 'bezug': '<a1@kunde.ch>', 'referenzen': '<a1@kunde.ch>',
        'anhaenge': [{'name': 'Bestätigung.pdf', 'typ': 'application/pdf', 'b64': base64.b64encode(b'%PDF-1.4 x').decode()}]})
    ok(s == 200 and j.get('empfaenger') == 1 and j.get('gesendetOrdner') == 'Gesendet', 'gesendet, Kopie in «Gesendet» abgelegt')
    ok(re.match(r'^<[0-9a-f]{32}@[^>]+>$', j.get('msgid', '')) and j['msgid'].encode() in MS.SMTP_FANG[-1]['daten'], 'Message-ID der gesendeten Mail zurück (für die Zuordnung von Antworten)')
    m = MS.SMTP_FANG[-1] if MS.SMTP_FANG else {'daten': b'', 'von': ''}; d = m['daten'] if isinstance(m['daten'], bytes) else m['daten'].encode()
    ok(m['von'] == MS.BENUTZER and b'From: Info Beispiel <info@beispiel.ch>' in d and b'In-Reply-To: <a1@kunde.ch>' in d and b'References: <a1@kunde.ch>' in d, 'Absender = geprüftes Konto, Antwort-Bezug gesetzt')
    ok(len(MS.POST.boxen['Gesendet']) == n0 + 1 and b'Subject: Re: Termin morgen' in MS.POST.boxen['Gesendet'][-1]['raw'] and '\\Seen' in MS.POST.boxen['Gesendet'][-1]['flags'], 'Kopie in «Gesendet» als gelesen')
    s, j = req('a=mail-senden', body={'konto': 'gibtsnicht', 'an': ['a@b.ch'], 'betreff': 'x', 'text': 'x'}); ok(s == 404, 'unbekanntes Konto: abgelehnt')

    print('5. POP3')
    POPK = dict(IMAPK, ein=dict(LOC, proto='pop3', port=1110))
    s, j = req('a=konto-pruefen', body=dict(POPK, **{'pass': MS.PASSWORT}, speichern=True)); ok(j.get('gueltig') and j['ein'].get('anzahl') == 4, 'POP3 geprüft (4 Nachrichten)'); PID = j['id']
    s, j = req('a=post-liste', body={'id': PID, 'max': 2}); ok(s == 200 and j['proto'] == 'pop3' and [x['nr'] for x in j['liste']] == [4, 3] and j['mehr'] and j['ungelesen'] is None, 'POP3: neuste zuerst, ohne Gelesen-Status')
    ok('Neue Angebote' in kopf(j['liste'][0]['kopf']), 'POP3: Kopf über TOP')
    s, j2 = req('a=post-holen', body={'id': PID, 'uid': j['liste'][1]['uid']}); ok(b'Offerte%20M%C3%BCller.pdf' in base64.b64decode(j2['roh']), 'POP3: ganze Nachricht')
    s, j2 = req('a=post-markieren', body={'id': PID, 'uid': j['liste'][1]['uid'], 'gelesen': True}); ok(j2.get('lokal') is True, 'POP3: gelesen nur in der App')

    print('6. Gmail und Microsoft sind nicht eingebunden')
    s, j = req('a=ms-start', body={'client': 'c0ffee00-1111-2222-3333-444455556666'}); ok(s == 400, 'keine Microsoft-Anmeldung mehr')
    s, pg = req('', 'GET', token=False, schluessel=False, roh=True, url=f'http://127.0.0.1:{PORT}/sync.php/oauth?state=x&code=y'); ok(b'Anmeldung' not in pg and b'Microsoft' not in pg, 'keine öffentliche Rücksprung-Adresse mehr (normale Seite)')
    s, j = req('a=konto-pruefen', body=dict(IMAPK, auth='ms', **{'pass': MS.PASSWORT})); ok(j.get('konto', {}).get('auth') == 'pass', 'Anmeldung nur mit Passwort')
    s, j = req('a=konto-loeschen', body={'id': PID}); s, j = req('a=konten'); ok(len(j['konten']) == 1 and all(k['id'] != PID for k in j['konten']), 'Konto entfernt')
    print('7. Fehlerfälle')
    s, j = req('a=konto-pruefen', body=dict(IMAPK, ein=dict(LOC, proto='imap', port=1199), **{'pass': MS.PASSWORT})); ok(j.get('gueltig') is False and 'keine Verbindung' in j['ein']['text'], 'falscher Port: verständliche Meldung')
    s, j = req('a=konto-pruefen', body=dict(IMAPK, ein={'proto': 'imap', 'host': 'outlook.office365.com', 'port': 993, 'sich': 'keine'}, **{'pass': 'x'}))
    ok(j['konto']['ein']['sich'] == 'starttls', 'unverschlüsselt nur zum eigenen Rechner')
finally:
    phpsrv.terminate(); smtpctl.stop()
    log = open(os.path.join(D, 'php.log')).read()
    if 'Fatal' in log or 'Warning' in log: print(log[-3000:])
print('FEHLER:', len(fehler)); [print('  -', f) for f in fehler]
sys.exit(1 if fehler else 0)
