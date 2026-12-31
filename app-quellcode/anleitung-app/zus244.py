# -*- coding: utf-8 -*-
# 2.44: neue Startseite (Willkommen, Zu einem bestehenden Team, Mehr › Neuer Mitarbeiter), Geräte aus der Ferne sperren und Firmen ausblenden.
# Schreibt die Ergänzungen ans Ende jeder Sprachdatei (??.py). Mehrfach ausführen schadet nicht: Der Teil ab «# 2.44 Inhalt» wird ersetzt. Die Sätze stammen aus den Texten der App.
#   python3 zus244.py /pfad/ui_all.json
# Beschriftungen für woerter.py: {{Willkommen}} {{Zu einem bestehenden Team}} {{Mehr › Neuer Mitarbeiter}} {{Gerät sperren}}
import json, os, re, sys
HIER = os.path.dirname(os.path.abspath(__file__)); KOPF = '\n# 2.44 Inhalt\n'
SATZ = ('Gerät sperren', 'Die App geht dort zu, öffnen kann sie nur noch der Admin. Andere Firmen auf dem Gerät bleiben offen.', 'Firma dort ausblenden',
        'Sie steht dort auf der Anmeldeseite nicht mehr zur Auswahl. Wer ihren Namen kennt, öffnet sie mit «Mehr › Andere Firma öffnen».', 'Es gilt, sobald das Gerät das nächste Mal abgleicht.')
# «Sie gilt 2 Stunden.» steht als zweiter Satz in der Meldung der App
AUS = 'Diese Einladung ist abgelaufen. Sie gilt 2 Stunden. Auf dem Admin-Gerät eine neue erzeugen. Ist sie ganz neu, stimmt auf einem der beiden Geräte die Uhr nicht.'
# Neue Mitarbeitende: Die Einladung gehört zu einer Person, angemeldet wird mit dem Startpasswort, offen ist die App nach dem ersten Abgleich
START = 'Anmelden mit dem Startpasswort.'
AUF = {'de': 'Die App öffnet sich nach dem ersten Abgleich: über den Server oder mit einem anderen Gerät.',
 'en': 'The app opens after the first sync: via the server or with another device.',
 'it': 'L’app si apre dopo la prima sincronizzazione: tramite il server o con un altro dispositivo.',
 'fr': 'L’app s’ouvre après la première synchronisation : via le serveur ou avec un autre appareil.',
 'ru': 'Приложение открывается после первой синхронизации: через сервер или с другим устройством.',
 'fi': 'Sovellus avautuu ensimmäisen synkronoinnin jälkeen: palvelimen kautta tai toisen laitteen kanssa.',
 'hr': 'Aplikacija se otvara nakon prve sinkronizacije: preko poslužitelja ili s drugim uređajem.',
 'tr': 'Uygulama ilk senkronizasyondan sonra açılır: sunucu üzerinden veya başka bir cihazla.',
 'es': 'La app se abre tras la primera sincronización: por el servidor o con otro dispositivo.',
 'nl': 'De app gaat open na de eerste synchronisatie: via de server of met een ander apparaat.',
 'ha': "Manhajar tana buɗewa bayan daidaitawa ta farko: ta sabar ko da wata na'ura.",
 'yo': 'App naa yoo ṣii lẹhin imuṣiṣẹpọ akọkọ: nipasẹ olupin tabi pẹlu ẹrọ miiran.',
 'ig': 'App ahụ na-emeghe mgbe nhazi ọnụ mbụ gasịrị: site na sava ma ọ bụ na ngwaọrụ ọzọ.',
 'ar': 'يفتح التطبيق بعد أول مزامنة: عبر الخادم أو مع جهاز آخر.',
 'hi': 'पहले सिंक के बाद ऐप खुलता है: सर्वर के ज़रिए या किसी दूसरे उपकरण के साथ।',
 'pl': 'Aplikacja otwiera się po pierwszej synchronizacji: przez serwer lub z innym urządzeniem.',
 'tl': 'Bubukas ang app pagkatapos ng unang sync: sa pamamagitan ng server o kasama ang ibang device.',
 'zh': '首次同步後 App 才會開啟：透過伺服器或與其他裝置同步。',
 'fa': 'برنامه پس از اولین همگام‌سازی باز می‌شود: از راه سرور یا با دستگاه دیگر.',
 'sv': 'Appen öppnas efter den första synkroniseringen: via servern eller med en annan enhet.',
 'nb': 'Appen åpnes etter den første synkroniseringen: via serveren eller med en annen enhet.',
 'is': 'Appið opnast eftir fyrstu samstillingu: í gegnum þjóninn eða með öðru tæki.',
 'cs': 'Aplikace se otevře po první synchronizaci: přes server nebo s jiným zařízením.',
 'sk': 'Aplikácia sa otvorí po prvej synchronizácii: cez server alebo s iným zariadením.',
 'sl': 'Aplikacija se odpre po prvi sinhronizaciji: prek strežnika ali z drugo napravo.',
 'mk': 'Апликацијата се отвора по првата синхронизација: преку серверот или со друг уред.',
 'ja': 'アプリは初回の同期のあとに開きます。サーバー経由か、別の端末と同期します。',
 'th': 'แอปจะเปิดหลังจากการซิงค์ครั้งแรก: ผ่านเซิร์ฟเวอร์หรือกับอุปกรณ์อื่น',
 'af': "Die app gaan oop ná die eerste sinkronisering: via die bediener of met 'n ander toestel.",
 'zu': 'I-app ivuleka ngemva kokuvumelanisa kokuqala: ngeseva noma ngenye idivayisi.',
 'st': 'App e buleha kamora ho lumellanya ha pele: ka seva kapa ka sesebediswa se seng.',
 'xh': 'I-app ivuleka emva kokuvumelanisa kokuqala: ngeseva okanye ngenye idivayisi.'}
def frist(l, t): return ' '.join(t.split(' ')[1:4]) if l == 'th' else re.findall(r'[^.。।]+[.。।]', t)[1].strip()
def neu(L):
    'Beschriftungen auf der neuen Startseite; im Deutschen stehen sie als gewöhnlicher Text da'
    def t(x, P):
        for a, b in P: x = x.replace('{{' + a + '}}', '{{' + b + '}}').replace('«' + a + '»', '«' + b + '»').replace('[(' + a + ')]', '[(' + b + ')]')
        return x
    L['p3_steps'] = [t(L['p3_steps'][0], [('Gerät einrichten', 'Willkommen')])] + list(L['p3_steps'][1:])
    L['p3_tipp'] = t(L['p3_tipp'], [('QR-Code vom Admin-Gerät', 'Zu einem bestehenden Team'), ('Neuer Mitarbeiter', 'Mehr › Neuer Mitarbeiter')])
    L['p5_steps'] = [t(L['p5_steps'][0], [('QR-Code zeigen', 'Einladung')]), t(L['p5_steps'][1], [('Neuer Mitarbeiter', 'Zu einem bestehenden Team')])] + list(L['p5_steps'][2:])
def haupt(quelle):
    j = json.load(open(quelle, encoding='utf-8')); d = j.get('d', j); n = 0
    for f in sorted(os.listdir(HIER)):
        l = f[:-3]
        if len(f) != 5 or not f.endswith('.py') or (l != 'de' and l not in d): continue
        S = [x if l == 'de' else d[l][x] for x in SATZ]; p = HIER + '/' + f; s = open(p, encoding='utf-8').read()
        if KOPF in s: s = s[:s.index(KOPF)] + '\n'
        z = '' if l in ('zh', 'ja') else ' '
        s = s.rstrip('\n') + '\n' + KOPF + 'import zus244 as _y\n_y.neu(L)\n' + "L['p5_steps'][0]=L['p5_steps'][0].rstrip()+%r\n" % (z + frist(l, AUS if l == 'de' else d[l][AUS])) + "L['p5_steps'][1]=L['p5_steps'][1].rstrip()+%r\nL['p5_steps'].insert(2,%r)\n" % (z + (START if l == 'de' else d[l][START]), AUF[l]) + "L['p6_h6']='{{Gerät sperren}}'\nL['p6_p6']=%r\n" % (
            '{{Admin › Abgleich & Geräte › Geräte}}<br>**%s**: %s<br>**%s**: %s<br>%s' % (S[0], S[1], S[2], S[3], S[4]))
        open(p, 'w', encoding='utf-8').write(s); n += 1
    print('ergänzt', n)
if __name__ == '__main__': haupt(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/i18n/ui_all.json')
