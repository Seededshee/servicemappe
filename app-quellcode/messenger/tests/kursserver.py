# Nachgestellte Kursquellen (BAZG, EZB, Coinbase, CoinGecko) für die Prüfungen. Die Zahlen sind erfunden, der Aufbau entspricht den echten Antworten.
import datetime, json, re, threading, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
D = datetime.date
BAZG = {'EUR': (1, .93918), 'USD': (1, .8801), 'JPY': (100, .53111), 'GBP': (1, 1.1275), 'RSD': (100, .80211), 'KWD': (1, 2.8612), 'PLN': (100, 21.91), 'AED': (100, 23.96)}
EZB = {'USD': 1.0585, 'JPY': 172.11, 'GBP': .833, 'CHF': .9209, 'PLN': 4.4463, 'SEK': 11.2275}
KRY = {'BTC': {'CHF': '80123.45', 'EUR': '87005.10', 'USD': '92100.00'}, 'ETH': {'CHF': '2501.11', 'EUR': '2716.40', 'USD': '2876.10'}, 'USDC': {'CHF': '0.8699', 'EUR': '0.9448', 'USD': '1.00'}}
class Kurse:
    def __init__(self):
        self.aus = set(); self.rufe = []; self.feiertage = set(); q = self
        class H(BaseHTTPRequestHandler):
            def log_message(self, *a): pass
            def gib(self, code, t, art='application/xml'):
                b = t.encode(); self.send_response(code); self.send_header('Content-Type', art); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
            def do_GET(self):
                u = urllib.parse.urlsplit(self.path); wo = u.path.split('/')[1]; p = urllib.parse.parse_qs(u.query); q.rufe.append(self.path)
                if wo in q.aus: return self.gib(503, 'weg', 'text/plain')
                if wo == 'bazg':
                    d = datetime.datetime.strptime(p['d'][0], '%Y%m%d').date()
                    if d.weekday() > 4 or d in q.feiertage: return self.gib(404, 'keine Kurse', 'text/plain')
                    g = []; x = d
                    while True:
                        x += datetime.timedelta(1); g.append(x)
                        if x.weekday() < 5 and x not in q.feiertage: break
                    f = lambda z: z.strftime('%d.%m.%Y')
                    return self.gib(200, '<?xml version="1.0" encoding="UTF-8"?>\n<wechselkurse xmlns="https://www.backend-rates.bazg.admin.ch/xmldaily">\n<datum>%s</datum>\n<zeit>07:00:03</zeit>\n<gueltigkeit>%s</gueltigkeit>\n%s</wechselkurse>' % (f(d), ','.join(map(f, g)), ''.join('<devise code="%s">\n<land_de>Land</land_de>\n<waehrung>%d %s</waehrung>\n<kurs>%.5f</kurs>\n</devise>\n' % (k.lower(), n, k, v) for k, (n, v) in BAZG.items())))
                if wo == 'ezb':
                    T = []; x = D.today()
                    while len(T) < 60:
                        if x.weekday() < 5 and x not in q.feiertage and x < D.today(): T.append(x)
                        x -= datetime.timedelta(1)
                    return self.gib(200, '<?xml version="1.0" encoding="UTF-8"?><gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01" xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref"><gesmes:subject>Reference rates</gesmes:subject><Cube>' + ''.join('<Cube time="%s">%s</Cube>' % (t, ''.join('<Cube currency="%s" rate="%s"/>' % (k, v + i / 1000) for k, v in EZB.items())) for i, t in enumerate(T)) + '</Cube></gesmes:Envelope>')
                if wo == 'ezbalt':
                    e = p['endPeriod'][0]; return self.gib(200, 'KEY,FREQ,CURRENCY,CURRENCY_DENOM,EXR_TYPE,EXR_SUFFIX,TIME_PERIOD,OBS_VALUE,OBS_STATUS,TITLE\n' + ''.join('EXR.D.%s.EUR.SP00.A,D,%s,EUR,SP00,A,%s,%s,A,"%s, daily"\n' % (k, k, e, v, k) for k, v in EZB.items()), 'text/csv')
                if wo == 'coinbase':
                    m = re.match(r'/coinbase/prices/([A-Z]+)-([A-Z]+)/spot', u.path); c = p.get('currency', [''])[0]
                    if m: return self.gib(200, json.dumps({'data': {'amount': KRY[m[1]][m[2]], 'base': m[1], 'currency': m[2]}}), 'application/json') if m[1] in KRY and m[2] in KRY[m[1]] else self.gib(404, '{"errors":[{"id":"not_found"}]}', 'application/json')
                    return self.gib(200, json.dumps({'data': {'currency': c, 'rates': KRY[c]}}), 'application/json') if c in KRY else self.gib(400, '{"errors":[{"id":"invalid_request"}]}', 'application/json')
                if wo == 'coingecko':
                    i = p.get('ids', [''])[0]; w = p.get('vs_currencies', [''])[0]
                    return self.gib(200, json.dumps({i: {w: .2345} if w in ('chf', 'eur', 'usd') else {}}), 'application/json') if i == 'tron' else self.gib(200, '{"%s":{"chf":80000.0,"eur":87000.0,"usd":92000.0}}' % i if w in ('chf', 'eur', 'usd') else '{"%s":{}}' % i, 'application/json')
                self.gib(404, 'nichts', 'text/plain')
        self.s = ThreadingHTTPServer(('127.0.0.1', 0), H); self.url = 'http://127.0.0.1:%d' % self.s.server_port; threading.Thread(target=self.s.serve_forever, daemon=True).start()
    def zu(self): self.s.shutdown()
