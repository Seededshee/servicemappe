# Kleine Test-Mailserver für die E-Mail-Konten (nur für Tests, nur 127.0.0.1, ohne Verschlüsselung):
#   IMAP  (LOGIN, AUTHENTICATE PLAIN/XOAUTH2, SELECT/EXAMINE, FETCH, UID FETCH/SEARCH/STORE, LIST mit \Sent, APPEND)
#   POP3  (USER/PASS, AUTH XOAUTH2, STAT, LIST, UIDL, TOP, RETR)
#   SMTP  über aiosmtpd (PLAIN, LOGIN, XOAUTH2), gefangene Nachrichten in SMTP_FANG
# Start einzeln:  python3 tests/mailserver.py   (IMAP 1143, POP3 1110, SMTP 1587; Benutzer info@beispiel.ch / Pass:wort ä)
import base64, email.utils, re, socketserver, threading, time

BENUTZER = 'info@beispiel.ch'
PASSWORT = 'Pass:wort ä'
TOKEN_OK = set(['ms-zugriff-1', 'ms-zugriff-2'])
SMTP_FANG = []
LOG = []

def _msg(von, an, betreff, datum, body_kopf, body, mid):
    k = f'From: {von}\r\nTo: {an}\r\nSubject: {betreff}\r\nDate: {datum}\r\nMessage-ID: {mid}\r\nMIME-Version: 1.0\r\n' + body_kopf
    return (k + '\r\n' + body).encode('utf-8') if isinstance(body, str) else k.encode() + b'\r\n' + body

def testnachrichten():
    pdf = base64.encodebytes(b'%PDF-1.4\n% Test-Offerte\n' + b'0' * 300).decode().replace('\n', '\r\n')
    lat = 'Grüezi\r\n\r\nDas Gerät läuft wieder. Freundliche Grüsse\r\nHans Müller\r\n'.encode('latin-1')
    m = [
        _msg('Kundin Anna <anna@kunde.ch>', BENUTZER, 'Termin morgen', 'Wed, 16 Dec 2026 09:15:00 +0100',
             'Content-Type: text/plain; charset=us-ascii\r\n', 'Hallo\r\n\r\nPasst der Termin morgen um 10 Uhr?\r\n\r\nAnna\r\n', '<a1@kunde.ch>'),
        _msg('=?UTF-8?Q?J=C3=BCrg_B=C3=A4chler?= <juerg@beispiel.org>', BENUTZER, '=?UTF-8?B?' + base64.b64encode('Anfrage zur Reparatur – Fernseher'.encode()).decode() + '?=',
             'Thu, 17 Dec 2026 14:02:11 +0100', 'Content-Type: multipart/alternative; boundary="alt1"\r\n',
             '--alt1\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\nGuten Tag\r\n\r\nUnser Fernseher zeigt kein Bild mehr. K=C3=B6nnen Sie vorbeikommen?\r\n'
             '\r\n--alt1\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n<p>Guten Tag</p><p>Unser <b>Fernseher</b> zeigt kein Bild mehr. K=C3=B6nnen Sie vorbeikommen?</p>\r\n--alt1--\r\n', '<a2@beispiel.org>'),
        _msg('Hans Müller <hans@mueller.ch>'.encode('utf-8').decode('utf-8'), BENUTZER, '=?ISO-8859-1?Q?Offerte_f=FCr_Ger=E4t?=', 'Fri, 18 Dec 2026 08:30:00 +0100',
             'Content-Type: multipart/mixed; boundary="mix1"\r\n',
             b'--mix1\r\nContent-Type: text/plain; charset=ISO-8859-1\r\nContent-Transfer-Encoding: 8bit\r\n\r\n' + lat +
             b'\r\n--mix1\r\nContent-Type: application/pdf; name="=?UTF-8?B?' + base64.b64encode('Offerte Müller.pdf'.encode()) + b'?="\r\nContent-Transfer-Encoding: base64\r\n'
             b"Content-Disposition: attachment; filename*=UTF-8''Offerte%20M%C3%BCller.pdf\r\n\r\n" + pdf.encode() + b'\r\n--mix1--\r\n', '<a3@mueller.ch>'),
        _msg('Newsletter <news@shop.example>', BENUTZER, 'Neue Angebote', 'Fri, 18 Dec 2026 11:00:00 +0100',
             'Content-Type: text/html; charset=UTF-8\r\n', '<html><body><h1>Angebote</h1><img src="https://tracker.example/pixel.png" alt="x"><p>Nur heute!</p><script>alert(1)</script></body></html>\r\n', '<a4@shop.example>'),
    ]
    return m

class Postfach:
    def __init__(self):
        self.lock = threading.Lock(); self.uidvalidity = 777
        self.boxen = {'INBOX': [], 'Gesendet': []}; self.nextuid = {'INBOX': 1, 'Gesendet': 1}
        for i, raw in enumerate(testnachrichten()): self.add('INBOX', raw, set() if i else {'\\Seen'})
    def add(self, box, raw, flags):
        with self.lock:
            u = self.nextuid[box]; self.nextuid[box] += 1
            self.boxen[box].append({'uid': u, 'raw': raw, 'flags': set(flags), 'datum': time.strftime('%d-%b-%Y %H:%M:%S +0100')})

POST = Postfach()

def _menge(spec, maxwert):
    out = set()
    for teil in spec.split(','):
        if ':' in teil:
            a, b = teil.split(':'); a = maxwert if a == '*' else int(a); b = maxwert if b == '*' else int(b)
            out.update(range(min(a, b), max(a, b) + 1))
        else: out.add(maxwert if teil == '*' else int(teil))
    return out

def _kopffelder(raw, felder):
    kopf = raw.split(b'\r\n\r\n', 1)[0] + b'\r\n'; out = b''; aktuell = None
    for z in kopf.split(b'\r\n'):
        if not z: continue
        if z[:1] in (b' ', b'\t'):
            if aktuell: out += z + b'\r\n'
            continue
        name = z.split(b':', 1)[0].decode('latin-1').upper(); aktuell = name in felder
        if aktuell: out += z + b'\r\n'
    return out + b'\r\n'

class ImapHandler(socketserver.StreamRequestHandler):
    def zeile(self, t): self.wfile.write(t if isinstance(t, bytes) else t.encode());
    def handle(self):
        cap = 'IMAP4rev1 AUTH=PLAIN AUTH=XOAUTH2 SASL-IR SPECIAL-USE'
        self.zeile(f'* OK [CAPABILITY {cap}] Test-IMAP bereit\r\n'); auth = False; box = None; nurlesen = True
        while True:
            z = self.rfile.readline()
            if not z: return
            z = z.decode('utf-8', 'replace').rstrip('\r\n'); LOG.append('IMAP ' + (z if 'AUTH' not in z and 'LOGIN' not in z else z.split(' ')[0] + ' ' + z.split(' ')[1] + ' …'))
            if not z.strip(): continue
            tag, _, rest = z.partition(' '); cmd, _, arg = rest.partition(' '); cmd = cmd.upper()
            uid = False
            if cmd == 'UID': uid = True; cmd, _, arg = arg.partition(' '); cmd = cmd.upper()
            try:
                if cmd == 'CAPABILITY': self.zeile(f'* CAPABILITY {cap}\r\n{tag} OK fertig\r\n')
                elif cmd == 'NOOP': self.zeile(f'{tag} OK\r\n')
                elif cmd == 'LOGOUT': self.zeile(f'* BYE\r\n{tag} OK tschüss\r\n'.encode()); return
                elif cmd == 'LOGIN':
                    m = re.match(r'"((?:[^"\\]|\\.)*)"\s+"((?:[^"\\]|\\.)*)"', arg); u, p = (m.group(1), m.group(2)) if m else ('', '')
                    u = re.sub(r'\\(.)', r'\1', u); p = re.sub(r'\\(.)', r'\1', p)
                    if u == BENUTZER and p == PASSWORT: auth = True; self.zeile(f'{tag} OK angemeldet\r\n')
                    else: self.zeile(f'{tag} NO [AUTHENTICATIONFAILED] Anmeldung fehlgeschlagen\r\n')
                elif cmd == 'AUTHENTICATE':
                    mech, _, ini = arg.partition(' ')
                    if not ini: self.zeile('+ \r\n'); ini = self.rfile.readline().decode().strip()
                    d = base64.b64decode(ini + '==='[:(4 - len(ini) % 4) % 4]) if ini else b''
                    if mech.upper() == 'PLAIN':
                        teile = d.split(b'\0'); ok = len(teile) == 3 and teile[1].decode('utf-8', 'replace') == BENUTZER and teile[2].decode('utf-8', 'replace') == PASSWORT
                    else:
                        m = re.match(rb'user=([^\x01]*)\x01auth=Bearer ([^\x01]*)\x01\x01', d); ok = bool(m) and m.group(1).decode() == BENUTZER and m.group(2).decode() in TOKEN_OK
                        if not ok: self.zeile('+ ' + base64.b64encode(b'{"status":"401","schemes":"bearer","scope":"https://mail.google.com/"}').decode() + '\r\n'); self.rfile.readline()
                    if ok: auth = True; self.zeile(f'{tag} OK angemeldet\r\n')
                    else: self.zeile(f'{tag} NO [AUTHENTICATIONFAILED] Authentication failed.\r\n')
                elif not auth: self.zeile(f'{tag} BAD zuerst anmelden\r\n')
                elif cmd == 'LIST':
                    self.zeile('* LIST (\\HasNoChildren) "/" INBOX\r\n* LIST (\\HasNoChildren \\Sent) "/" "Gesendet"\r\n' + f'{tag} OK\r\n')
                elif cmd in ('SELECT', 'EXAMINE'):
                    box = arg.strip().strip('"'); L = POST.boxen.get(box)
                    if L is None: self.zeile(f'{tag} NO kein solcher Ordner\r\n'); box = None; continue
                    nurlesen = cmd == 'EXAMINE'
                    self.zeile(f'* {len(L)} EXISTS\r\n* 0 RECENT\r\n* FLAGS (\\Seen \\Answered \\Flagged \\Deleted \\Draft)\r\n* OK [UIDVALIDITY {POST.uidvalidity}] ok\r\n* OK [UIDNEXT {POST.nextuid[box]}] ok\r\n{tag} OK [{"READ-ONLY" if nurlesen else "READ-WRITE"}] fertig\r\n')
                elif cmd == 'SEARCH' and box:
                    L = POST.boxen[box]; krit = arg.upper()
                    r = [m['uid'] if uid else i + 1 for i, m in enumerate(L) if ('UNSEEN' not in krit or '\\Seen' not in m['flags'])]
                    self.zeile('* SEARCH' + ''.join(' ' + str(x) for x in r) + f'\r\n{tag} OK\r\n')
                elif cmd == 'FETCH' and box:
                    L = POST.boxen[box]; spec, _, items = arg.partition(' ')
                    if uid: wahl = [(i, m) for i, m in enumerate(L) if m['uid'] in _menge(spec, L[-1]['uid'] if L else 0)]
                    else: wahl = [(i - 1, L[i - 1]) for i in sorted(_menge(spec, len(L))) if 1 <= i <= len(L)]
                    for i, m in wahl:
                        teile = [b'UID ' + str(m['uid']).encode()]; it = items.upper()
                        if 'FLAGS' in it: teile.append(b'FLAGS (' + ' '.join(sorted(m['flags'])).encode() + b')')
                        if 'RFC822.SIZE' in it: teile.append(b'RFC822.SIZE ' + str(len(m['raw'])).encode())
                        if 'INTERNALDATE' in it: teile.append(b'INTERNALDATE "' + m['datum'].encode() + b'"')
                        hf = re.search(r'BODY\.PEEK\[HEADER\.FIELDS \(([^)]*)\)\]', it)
                        if hf:
                            d = _kopffelder(m['raw'], set(hf.group(1).split())); teile.append(b'BODY[HEADER.FIELDS (' + hf.group(1).encode() + b')] {' + str(len(d)).encode() + b'}\r\n' + d)
                        tb = re.search(r'BODY\.PEEK\[\](?:<(\d+)\.(\d+)>)?', it)
                        if tb:
                            d = m['raw']; vk = b''
                            if tb.group(1) is not None: d = d[int(tb.group(1)):int(tb.group(1)) + int(tb.group(2))]; vk = b'<' + tb.group(1).encode() + b'>'
                            teile.append(b'BODY[]' + vk + b' {' + str(len(d)).encode() + b'}\r\n' + d)
                        self.zeile(b'* ' + str(i + 1).encode() + b' FETCH (' + b' '.join(teile) + b')\r\n')
                    self.zeile(f'{tag} OK fertig\r\n')
                elif cmd == 'STORE' and box:
                    if nurlesen: self.zeile(f'{tag} NO nur lesend\r\n'); continue
                    spec, _, rest2 = arg.partition(' '); art, _, fl = rest2.partition(' '); fl = set(fl.strip('() ').split())
                    for m in POST.boxen[box]:
                        if m['uid'] in _menge(spec, POST.boxen[box][-1]['uid']):
                            if art.upper().startswith('+'): m['flags'] |= fl
                            elif art.upper().startswith('-'): m['flags'] -= fl
                    self.zeile(f'{tag} OK\r\n')
                elif cmd == 'APPEND':
                    m = re.match(r'(?:"([^"]+)"|(\S+))\s*(\([^)]*\))?\s*\{(\d+)\}$', arg.strip()); name = (m.group(1) or m.group(2)) if m else ''
                    if not m or name not in POST.boxen: self.zeile(f'{tag} NO [TRYCREATE] kein Ordner\r\n'); continue
                    self.zeile('+ bereit\r\n'); d = self.rfile.read(int(m.group(4))); self.rfile.readline()
                    POST.add(name, d, set((m.group(3) or '').strip('()').split())); self.zeile(f'{tag} OK [APPENDUID {POST.uidvalidity} {POST.nextuid[name] - 1}] abgelegt\r\n')
                else: self.zeile(f'{tag} BAD unbekannt\r\n')
            except Exception as x:
                self.zeile(f'{tag} BAD Fehler {x}\r\n')

class PopHandler(socketserver.StreamRequestHandler):
    def zeile(self, t): self.wfile.write(t if isinstance(t, bytes) else t.encode())
    def mehr(self, d):
        for z in d.split(b'\r\n')[:-1] if d.endswith(b'\r\n') else d.split(b'\r\n'):
            self.zeile((b'.' + z if z.startswith(b'.') else z) + b'\r\n')
        self.zeile(b'.\r\n')
    def handle(self):
        self.zeile('+OK Test-POP3 bereit\r\n'); u = None; auth = False
        while True:
            z = self.rfile.readline()
            if not z: return
            z = z.decode('utf-8', 'replace').rstrip('\r\n'); cmd, _, arg = z.partition(' '); cmd = cmd.upper(); LOG.append('POP3 ' + (cmd if cmd in ('PASS', 'AUTH') else z))
            L = POST.boxen['INBOX']
            if cmd == 'USER': u = arg; self.zeile('+OK\r\n')
            elif cmd == 'PASS':
                if u == BENUTZER and arg == PASSWORT: auth = True; self.zeile('+OK angemeldet\r\n')
                else: self.zeile('-ERR [AUTH] Anmeldung fehlgeschlagen\r\n')
            elif cmd == 'AUTH':
                mech, _, ini = arg.partition(' '); d = base64.b64decode(ini) if ini else b''
                m = re.match(rb'user=([^\x01]*)\x01auth=Bearer ([^\x01]*)\x01\x01', d)
                if mech.upper() == 'XOAUTH2' and m and m.group(1).decode() == BENUTZER and m.group(2).decode() in TOKEN_OK: auth = True; self.zeile('+OK angemeldet\r\n')
                else: self.zeile('-ERR Authentication failed\r\n')
            elif cmd == 'QUIT': self.zeile('+OK tschüss\r\n'.encode()); return
            elif not auth: self.zeile('-ERR zuerst anmelden\r\n')
            elif cmd == 'STAT': self.zeile(f'+OK {len(L)} {sum(len(m["raw"]) for m in L)}\r\n')
            elif cmd == 'LIST': self.zeile('+OK\r\n'); self.mehr(''.join(f'{i + 1} {len(m["raw"])}\r\n' for i, m in enumerate(L)).encode())
            elif cmd == 'UIDL': self.zeile('+OK\r\n'); self.mehr(''.join(f'{i + 1} pop-{m["uid"]}-x\r\n' for i, m in enumerate(L)).encode())
            elif cmd in ('TOP', 'RETR'):
                n = int(arg.split()[0]); m = L[n - 1] if 1 <= n <= len(L) else None
                if not m: self.zeile('-ERR keine solche Nachricht\r\n'); continue
                d = m['raw'] if cmd == 'RETR' else m['raw'].split(b'\r\n\r\n', 1)[0] + b'\r\n\r\n'
                self.zeile('+OK\r\n'); self.mehr(d if d.endswith(b'\r\n') else d + b'\r\n')
            else: self.zeile('-ERR unbekannt\r\n')

class _Srv(socketserver.ThreadingTCPServer): allow_reuse_address = True; daemon_threads = True

def smtp_start(port):
    from aiosmtpd.controller import Controller
    from aiosmtpd.smtp import AuthResult, LoginPassword
    class Fang:
        async def handle_DATA(self, server, session, envelope):
            SMTP_FANG.append({'von': envelope.mail_from, 'an': list(envelope.rcpt_tos), 'daten': envelope.content}); return '250 OK angenommen'
        async def auth_XOAUTH2(self, server, args):
            ini = args[1] if len(args) > 1 else None
            if ini is None: ini = ''
            try: d = base64.b64decode(ini)
            except Exception: d = b''
            m = re.match(rb'user=([^\x01]*)\x01auth=Bearer ([^\x01]*)\x01\x01', d)
            ok = bool(m) and m.group(1).decode() == BENUTZER and m.group(2).decode() in TOKEN_OK
            return AuthResult(success=ok, handled=False)
    def pruefe(server, session, envelope, mechanism, auth_data):
        return AuthResult(success=isinstance(auth_data, LoginPassword) and auth_data.login.decode() == BENUTZER and auth_data.password.decode() == PASSWORT, handled=False)
    ctl = Controller(Fang(), hostname='127.0.0.1', port=port, authenticator=pruefe, auth_require_tls=False); ctl.start(); return ctl

def start(imap=1143, pop=1110, smtp=1587):
    for p, h in ((imap, ImapHandler), (pop, PopHandler)):
        s = _Srv(('127.0.0.1', p), h); threading.Thread(target=s.serve_forever, daemon=True).start()
    return smtp_start(smtp)

if __name__ == '__main__':
    start(); print('Test-Mailserver: IMAP 1143, POP3 1110, SMTP 1587 – Benutzer', BENUTZER)
    while True: time.sleep(3600)
