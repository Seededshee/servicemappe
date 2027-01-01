# Tageskurse über die sync.php: BAZG, EZB, Coinbase, CoinGecko (nachgestellt), Zwischenspeicher, Fehler, Zugang
import datetime, json, os, sys, urllib.error, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kursserver import Kurse
K = Kurse(); os.environ['DAVIDSAPP_TESTKURSE'] = K.url; os.environ['NO_PROXY'] = os.environ['no_proxy'] = '127.0.0.1,localhost'
from testserver import Server, TOKEN
S = Server(); D = datetime.date; fehl = 0
def soll(ok, t):
    global fehl; print(('  ✓ ' if ok else '  ✗ ') + t); fehl += not ok
def frag(von, nach, tag, token=TOKEN):
    r = urllib.request.Request(f'http://127.0.0.1:{S.port}/sync.php?a=kurs&von={von}&nach={nach}&tag={tag}', headers={'X-Token': token, 'X-Dev': 'test'})
    try: return json.load(urllib.request.urlopen(r, timeout=40))
    except urllib.error.HTTPError as e: return dict(json.load(e), status=e.code)
def nah(a, b): return a is not None and abs(a - b) < 1e-9 * max(1, abs(b))
j = json.load(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{S.port}/sync.php?a=ping', headers={'X-Token': TOKEN, 'X-Dev': 'test'}))); soll(j['sync'] == 12, 'Version 12: %s' % j)
r = frag('EUR', 'CHF', '2026-12-31'); soll(nah(r.get('kurs'), .93918) and r['quelle'] == 'BAZG' and r['tag'] == '2026-12-31', 'Euro → Franken: %s' % r)
n = len(K.rufe); frag('USD', 'CHF', '2026-12-31'); soll(len(K.rufe) == n, 'dieselbe Liste wird nicht nochmals geholt')
r = frag('JPY', 'CHF', '2026-12-31'); soll(nah(r.get('kurs'), .0053111), 'Yen: 100 Einheiten richtig umgerechnet: %s' % r.get('kurs'))
r = frag('EUR', 'CHF', '2026-12-27'); soll(r.get('quelle') == 'BAZG' and r['tag'] == '2026-12-27' and 'd=20261225' in ' '.join(K.rufe), 'Sonntag: die Liste vom Freitag gilt: %s' % r)
K.feiertage = {D(2026, 12, 24), D(2026, 12, 25)}
for f in os.listdir(os.path.join(S.ordner, [x for x in os.listdir(S.ordner) if os.path.isdir(os.path.join(S.ordner, x))][0])): pass
r = frag('GBP', 'CHF', '2026-12-26'); soll(r.get('quelle') == 'BAZG', 'Feiertage: %s' % r)
r = frag('USD', 'EUR', '2026-12-30'); soll(r.get('quelle') == 'EZB' and .9 < r['kurs'] < .96 and r['tag'] <= '2026-12-30', 'Dollar → Euro: %s' % r)
r = frag('USD', 'EUR', '2026-12-27'); soll(r.get('tag') == '2026-12-23' or r.get('tag') == '2026-12-25', 'Sonntag bei der EZB: letzter Werktag: %s' % r)
r = frag('RSD', 'EUR', '2026-12-31'); soll(r.get('quelle') == 'BAZG' and nah(r['kurs'], .0080211 / .93918), 'Dinar → Euro über das BAZG: %s' % r)
r = frag('EUR', 'PLN', '2026-12-30'); soll(r.get('quelle') == 'EZB' and 4.4 < r['kurs'] < 4.6, 'Euro → Zloty: %s' % r)
r = frag('USD', 'EUR', '2025-03-15'); soll(r.get('quelle') == 'EZB' and nah(r['kurs'], 1 / 1.0585), 'Älter als 90 Tage: %s' % r)
heute = D.today().isoformat()
r = frag('BTC', 'CHF', heute); soll(r.get('quelle') == 'Coinbase' and nah(r['kurs'], 80123.45), 'Bitcoin heute: %s' % r)
r = frag('BTC', 'CHF', '2026-12-30'); soll(r.get('quelle') == 'Coinbase' and r['tag'] == '2026-12-30', 'Bitcoin an einem früheren Tag: %s' % r)
r = frag('TRX', 'CHF', heute); soll(r.get('quelle') == 'CoinGecko' and nah(r['kurs'], .2345), 'Tron über die zweite Quelle: %s' % r)
r = frag('BTC', 'RSD', heute); soll('BAZG' in r.get('quelle', '') and 9e6 < r['kurs'] < 1.2e7, 'Bitcoin → Dinar über den Dollar: %s' % r)
K.aus = {'coinbase'}; S.leeren(); r = frag('BTC', 'CHF', heute); soll(r.get('quelle') == 'CoinGecko', 'Coinbase weg: CoinGecko: %s' % r)
K.aus = {'coinbase', 'coingecko'}; S.leeren(); r = frag('BTC', 'CHF', heute); soll(r.get('status') == 502 and r['code'] == 'kurs-netz', 'Beide weg: %s' % r)
K.aus = {'bazg', 'ezb', 'ezbalt'}; r = frag('EUR', 'CHF', '2026-12-31'); soll(r.get('status') == 502 and r['code'] == 'kurs-netz', 'Amtliche Quellen weg: %s' % r)
K.aus = set(); r = frag('XYZ', 'CHF', '2026-12-31'); soll(r.get('code') == 'kurs-keiner', 'Unbekannte Währung: %s' % r)
for q in (('EUR', 'CHF', '2027-02-31'), ('EUR', 'CHF', '../../etc'), ('eur', 'CHF', '2026-12-31'), ('EUR', 'CHF%26x', '2026-12-31'), ('EUR', 'CHF', '2099-01-01')):
    r = frag(*q); soll(r.get('status') == 400, 'Ungültige Anfrage abgelehnt: %s' % (q,))
r = frag('EUR', 'CHF', '2026-12-31', 'falsch'); soll(r.get('status') == 403, 'Ohne Zugangscode kein Kurs: %s' % r.get('code'))
S.zu(); K.zu(); print('Fehler:', fehl); sys.exit(1 if fehl else 0)
