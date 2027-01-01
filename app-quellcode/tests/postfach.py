# Kleines Postfach (IMAP) für die Prüfungen: läuft im selben Programm, nur 127.0.0.1, unverschlüsselt.
# Dazu die «Leitung», die in der installierten App der Programmteil stellt (Android-Plugin, Tauri-Befehle).
import asyncio, base64, re, time


class Postfach:
    """Ein Konto mit Ordnern. Stellt nach, was Anbieter tun: Grenze für gleichzeitige Anmeldungen, UIDPLUS oder nicht, voller Speicher, Abbrüche."""

    def __init__(self, adresse='abgleich@firma.example', passwort='Mein Test Passwort', uidplus=True, grenze=0, platz=0, vorsilbe=''):
        self.adresse, self.passwort, self.uidplus, self.grenze, self.platz, self.vorsilbe = adresse, passwort, uidplus, grenze, platz, vorsilbe
        self.ordner = {'INBOX': {'uv': 1, 'next': 1, 'm': {}}}; self.offen = 0; self.meist = 0; self.abgewiesen = 0; self.falsch = 0; self.anm = 0; self.rein = 0; self.raus = 0; self.abbruch = 0; self.srv = None; self.port = 0; self.uvn = 100

    async def start(self):
        self.srv = await asyncio.start_server(self._verb, '127.0.0.1', 0, limit=2 ** 26); self.port = self.srv.sockets[0].getsockname()[1]; return self

    def groesse(self): return sum(len(x['roh']) for o in self.ordner.values() for x in o['m'].values())

    @staticmethod
    def _menge(t, mx):
        r = set()
        for x in t.split(','):
            a, _, b = x.partition(':'); a = mx if a == '*' else int(a); b = a if not _ else (mx if b == '*' else int(b)); r.add((min(a, b), max(a, b)))
        return lambda u: any(a <= u <= b for a, b in r)

    async def _verb(self, rd, wr):
        an = False; box = None; gezaehlt = False
        def s(t): wr.write(t if isinstance(t, bytes) else (t + '\r\n').encode())
        try:
            cap = 'IMAP4rev1 AUTH=PLAIN SASL-IR SPECIAL-USE' + (' UIDPLUS' if self.uidplus else ''); s('* OK [CAPABILITY %s] bereit' % cap); await wr.drain()
            while True:
                z = await rd.readline()
                if not z: return
                z = z.decode('utf-8', 'replace').rstrip('\r\n'); tag, _, rest = z.partition(' '); cmd, _, arg = rest.partition(' '); cmd = cmd.upper(); uid = cmd == 'UID'
                if uid: cmd, _, arg = arg.partition(' '); cmd = cmd.upper()
                o = self.ordner.get(box) if box else None
                if cmd == 'CAPABILITY': s('* CAPABILITY ' + cap); s(tag + ' OK')
                elif cmd == 'NOOP': s(tag + ' OK')
                elif cmd == 'LOGOUT': s('* BYE'); s(tag + ' OK'); await wr.drain(); return
                elif cmd in ('AUTHENTICATE', 'LOGIN'):
                    if cmd == 'LOGIN': m = re.match(r'"((?:[^"\\]|\\.)*)" "((?:[^"\\]|\\.)*)"', arg); u, p = (re.sub(r'\\(.)', r'\1', x) for x in m.groups()) if m else ('', '')
                    else: u, p = (base64.b64decode(arg.split(' ')[1]).decode('utf-8', 'replace').split('\0') + ['', '', ''])[1:3]
                    if u != self.adresse or p != self.passwort: self.falsch += 1; s(tag + ' NO [AUTHENTICATIONFAILED] Invalid credentials')
                    elif self.grenze and self.offen >= self.grenze: self.abgewiesen += 1; s(tag + ' NO [LIMIT] Too many simultaneous connections')
                    else: an = gezaehlt = True; self.offen += 1; self.anm += 1; self.meist = max(self.meist, self.offen); s(tag + ' OK angemeldet')
                elif not an: s(tag + ' BAD zuerst anmelden')
                elif cmd == 'CREATE':
                    n = arg.strip().strip('"')
                    if n in self.ordner: s(tag + ' NO [ALREADYEXISTS] gibt es schon')
                    elif self.vorsilbe and not n.startswith(self.vorsilbe): s(tag + ' NO Ordner nur unter ' + self.vorsilbe)
                    else: self.uvn += 1; self.ordner[n] = {'uv': self.uvn, 'next': 1, 'm': {}}; s(tag + ' OK')
                elif cmd == 'SUBSCRIBE': s(tag + ' OK')
                elif cmd in ('SELECT', 'EXAMINE'):
                    n = arg.strip().strip('"'); q = self.ordner.get(n)
                    if not q: s(tag + ' NO [NONEXISTENT] kein solcher Ordner'); continue
                    box = n; s('* %d EXISTS' % len(q['m'])); s('* OK [UIDVALIDITY %d]' % q['uv']); s('* OK [UIDNEXT %d]' % q['next']); s(tag + ' OK [READ-WRITE]')
                elif cmd == 'APPEND':
                    m = re.match(r'"?([^"{(]+?)"?\s*(?:\([^)]*\))?\s*\{(\d+)\}$', arg); q = self.ordner.get(m.group(1).strip()) if m else None; n = int(m.group(2)) if m else 0
                    if not q: s(tag + ' NO [TRYCREATE] kein Ordner'); continue
                    if self.platz and self.groesse() + n > self.platz: s(tag + ' NO [OVERQUOTA] Quota exceeded'); continue
                    s('+ bereit'); await wr.drain(); d = await rd.readexactly(n); await rd.readline(); self.rein += n
                    u = q['next']; q['next'] += 1; q['m'][u] = {'roh': d, 'fl': set(), 'am': time.time()}; s(tag + (' OK [APPENDUID %d %d] abgelegt' % (q['uv'], u) if self.uidplus else ' OK abgelegt'))
                elif not o: s(tag + ' BAD zuerst einen Ordner')
                elif cmd == 'SEARCH':
                    M = o['m']; mx = max(M) if M else 0; a = arg.strip(); g = None
                    if a.startswith('UID '): f = self._menge(a[4:].strip(), mx); g = [u for u in M if f(u)]
                    elif a.upper().startswith('SUBJECT '): w = a[8:].strip().strip('"').encode(); g = [u for u in M if re.search(rb'(?im)^Subject:[^\r\n]*' + re.escape(w), M[u]['roh'][:1500])]
                    elif a.upper().startswith('HEADER MESSAGE-ID '): w = a[18:].strip().strip('"').encode(); g = [u for u in M if w in M[u]['roh'][:1500]]
                    elif a.upper().startswith('BEFORE '): t = time.mktime(time.strptime(a[7:].strip(), '%d-%b-%Y')); g = [u for u in M if M[u]['am'] < t]
                    if g is None: s(tag + ' BAD Suche unbekannt'); continue
                    s('* SEARCH' + ''.join(' %d' % u for u in sorted(g))); s(tag + ' OK')
                elif cmd == 'FETCH':
                    sp, _, it = arg.partition(' '); M = o['m']; f = self._menge(sp, max(M) if M else 0); L = sorted(M)
                    for i, u in enumerate(L):
                        if not f(u): continue
                        r = M[u]['roh']; h = re.search(r'HEADER\.FIELDS \(([^)]*)\)', it)
                        if h:
                            w = h.group(1).upper().split(); k = r.split(b'\r\n\r\n', 1)[0].split(b'\r\n'); x = b'\r\n'.join(z for z in k if z.split(b':')[0].decode('latin-1').upper() in w) + b'\r\n\r\n'; nm = b'BODY[HEADER.FIELDS (' + h.group(1).encode() + b')]'
                        else: x = r; nm = b'BODY[]'
                        s(b'* %d FETCH (UID %d RFC822.SIZE %d ' % (i + 1, u, len(r)) + nm + b' {%d}\r\n' % len(x) + x + b')\r\n'); self.raus += len(x); await wr.drain()
                        if self.abbruch and not h: self.abbruch -= 1; wr.close(); return
                    s(tag + ' OK')
                elif cmd == 'STORE':
                    sp, _, r = arg.partition(' '); M = o['m']; f = self._menge(sp, max(M) if M else 0)
                    for u in M:
                        if f(u) and '\\Deleted' in r: M[u]['fl'].add('del')
                    s(tag + ' OK')
                elif cmd == 'EXPUNGE':
                    M = o['m']; f = self._menge(arg, max(M) if M else 0) if uid and arg else (lambda u: True)
                    for u in [u for u in M if 'del' in M[u]['fl'] and f(u)]: del M[u]
                    s(tag + ' OK')
                else: s(tag + ' BAD unbekannt')
                await wr.drain()
        except (ConnectionError, asyncio.IncompleteReadError): pass
        finally:
            if gezaehlt: self.offen -= 1
            try: wr.close()
            except Exception: pass


class Leitung:
    """Die Leitung der installierten App, für die Seite im Test-Browser: öffnet TCP-Verbindungen zum Test-Postfach."""
    JS = r"""()=>{var b=s=>btoa(s);window.MN_TEST_BRUECKE={art:'test',oeffnen:(h,p,t,w)=>mnLeitung('auf',h,p,''),senden:(id,d)=>mnLeitung('senden',id,0,b(d)),lesen:(id,max,w)=>mnLeitung('lesen',id,w||45000,'').then(r=>({d:atob(r.d||''),zu:r.zu,zeit:r.zeit})),tls:()=>Promise.resolve(),zu:id=>mnLeitung('zu',id,0,'')};if(typeof MN==='object')MN.br=null}"""

    def __init__(self, post): self.post = post; self.v = {}; self.n = 0; self.weg = False

    async def ruf(self, was, a, n, d):
        if was == 'auf':
            if self.weg or not self.post: raise Exception('Netz nicht erreichbar')
            r, w = await asyncio.open_connection('127.0.0.1', self.post.port, limit=2 ** 26); self.n += 1; self.v[self.n] = (r, w); return {'id': self.n, 'lokal': '127.0.0.1'}
        x = self.v.get(a)
        if was == 'zu':
            if x: self.v.pop(a, None); x[1].close()
            return {}
        if not x or self.weg: raise Exception('Verbindung ist zu')
        if was == 'senden': x[1].write(base64.b64decode(d)); await x[1].drain(); return {}
        try: b = await asyncio.wait_for(x[0].read(262144), n / 1000)
        except asyncio.TimeoutError: return {'zeit': True}
        return {'d': base64.b64encode(b).decode(), 'zu': not b}

    async def an(self, seite):
        """Auf jeder Seite dieses Geräts verfügbar, auch nach dem Neuladen"""
        try: await seite.expose_function('mnLeitung', self.ruf)
        except Exception as e:
            if 'already' not in str(e) and 'registered' not in str(e): raise
        await seite.add_init_script('(' + self.JS + ')()'); await seite.evaluate(self.JS); return self
