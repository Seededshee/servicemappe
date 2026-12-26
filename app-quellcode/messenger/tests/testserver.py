# Eigener Testserver: sync.php mit bekanntem Zugangscode, Messenger eingeschaltet. Beides macht sonst David's APP.
import atexit, hashlib, os, secrets, shutil, socket, subprocess, tempfile, time, urllib.request
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOKEN = 'test-zugangscode-nur-hier-' + secrets.token_hex(8)

class Server:
    def __init__(self):
        self.ordner = tempfile.mkdtemp(prefix='briefanger_'); s = socket.socket(); s.bind(('127.0.0.1', 0)); self.port = s.getsockname()[1]; s.close()
        php = open(os.path.join(H, 'dist', 'sync-davidsapp.php'), encoding='utf-8').read(); assert php.count("'__ZUGANG__'") >= 1
        open(os.path.join(self.ordner, 'sync.php'), 'w', encoding='utf-8').write(php.replace("'__ZUGANG__'", "'" + hashlib.sha256(TOKEN.encode()).hexdigest() + "'"))
        self.p = subprocess.Popen(['php', '-S', f'127.0.0.1:{self.port}', '-t', self.ordner], env={**os.environ, 'PHP_CLI_SERVER_WORKERS': '4'}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); atexit.register(self.zu)
        self.url = f'http://localhost:{self.port}/sync.php'; self.admin = secrets.token_urlsafe(24); self.join = secrets.token_urlsafe(24)
        for i in range(50):
            try: self._post('a=setup', b'', {'X-Token': TOKEN, 'X-Admin': self.admin}); break
            except (ConnectionError, urllib.error.URLError) as e:
                if i == 49: raise
                time.sleep(.1)
        self._post('a=join', self.join.encode(), {'X-Admin': self.admin})
    def _post(self, q, body, kopf):
        r = urllib.request.Request(f'http://127.0.0.1:{self.port}/sync.php?fb&{q}', data=body, headers=kopf, method='POST'); return urllib.request.urlopen(r, timeout=20).read()
    def zu(self):
        self.p.terminate(); shutil.rmtree(self.ordner, ignore_errors=True)

async def erste(q, srv, name='David', qr=True):
    """Die erste Person kommt sonst über die App dazu. Hier legt der Test ihr Postfach an."""
    await q.goto(srv.url); await q.wait_for_selector('#nm'); await q.wait_for_function("()=>typeof makeMe==='function'")
    await q.evaluate("async ([n,j])=>{const u=SERVER();await makeMe(n,u,j,await register(u,j));await boot()}", [name, srv.join])
    if qr: await q.evaluate("()=>{showMyQr(true)}"); await q.wait_for_selector('#qrHere canvas', timeout=15000)
