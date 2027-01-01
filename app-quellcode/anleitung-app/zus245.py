# -*- coding: utf-8 -*-
# 2.45: «App einrichten», Codes per E-Mail, «Neu erfassen» in Gruppen, Abrechnung später, Rechnung an Händler, Folgerechnung, «Trifft nicht zu», Material-Vorschläge; nichts mehr vom Browser.
# Schreibt die Ergänzungen ans Ende jeder Sprachdatei (??.py). Mehrfach ausführen schadet nicht: Der Teil ab «# 2.45 Inhalt» wird ersetzt. Die Sätze stammen aus den Texten der App.
#   python3 zus245.py /pfad/ui_all.json
# Beschriftungen für woerter.py: {{App einrichten}} {{Codes per E-Mail sichern}} {{Auftragsblatt als Vorlage}} {{Zu einer bestehenden Rechnung}} {{Folgerechnung}} {{Rechnung an Händler}} {{Trifft nicht zu}} {{Material und Ersatzteile}}
import json, os, re, sys
HIER = os.path.dirname(os.path.abspath(__file__)); KOPF = '\n# 2.45 Inhalt\n'
SATZ = ('Fertig. Mit dem Plus oben rechts erfasst du Aufträge, Kunden und Rechnungen.', 'Als verschlossene Datei mit eigenem Passwort', 'Diese Datei und ihr Passwort getrennt aufbewahren. Wer beides hat, kommt an alle Daten.',
        'Oder zuerst abschliessen und die Abrechnung später ausfüllen.', 'Verknüpfter Auftrag mit allem darin, eigene Abrechnung', 'Positionen wählen, eigene Texte, eigene Nummer', 'Auf dem Formular steht ein Strich', 'Den Katalog ändert nur der Admin. Dein Vorschlag geht an ihn.')
WEG = {'de': ' oder als Datei für den Browser', 'en': ' or as a file for the browser', 'it': ' o come file per il browser', 'fr': ' ou comme fichier pour le navigateur', 'ru': ' или как файл для браузера', 'tr': ' veya tarayıcı için dosya olarak',
 'hr': ' ili kao datoteku za preglednik', 'ar': ' أو كملف للمتصفح', 'hi': ' या ब्राउज़र के लिए फ़ाइल के रूप में', 'pl': ' lub jako plik do przeglądarki', 'tl': ' o bilang file para sa browser', 'zh': '，或瀏覽器用的檔案', 'fa': ' یا به‌صورت فایل برای مرورگر',
 'es': ' o como archivo para el navegador', 'nl': ' of als bestand voor de browser', 'fi': ' tai tiedostona selaimeen', 'ha': ' ko a matsayin fayil na burauza', 'yo': ' tabi bi faili fun ẹrọ aṣawakiri', 'ig': ' ma ọ bụ dịka faịlụ maka ihe nchọgharị',
 'sv': ' eller som fil för webbläsaren', 'nb': ' eller som fil til nettleseren', 'is': ' eða sem skrá fyrir vafrann', 'cs': ' nebo jako soubor pro prohlížeč', 'sk': ' alebo ako súbor pre prehliadač', 'sl': ' ali kot datoteko za brskalnik',
 'mk': ' или како датотека за прелистувач', 'ja': '、またはブラウザー用のファイル', 'th': ' หรือเป็นไฟล์สำหรับเบราว์เซอร์', 'af': ' of as lêer vir die blaaier', 'zu': ' noma njengefayela lesiphequluli', 'st': ' kapa e le faele ya sebatli', 'xh': ' okanye njengefayile yebhrawuza'}
TH = ' ในเบราว์เซอร์และบน iPhone จะผ่านเซิร์ฟเวอร์ของคุณเอง'
# Seit der Folgerechnung stimmt «aber nur eine Rechnung» nicht mehr: (bisheriger Schluss, neuer Schluss)
EINE = {'de': (', aber nur eine Rechnung.', '.'), 'en': (', but only one invoice.', '.'), 'it': (', ma una sola fattura.', '.'), 'fr': (', mais une seule facture.', '.'), 'ru': (', но только один счёт.', '.'),
 'tr': (', ama yalnızca bir faturası.', '.'), 'hr': (', ali samo jedan račun.', '.'), 'ar': ('، لكن فاتورة واحدة فقط.', '.'), 'hi': (', पर बिल केवल एक।', '।'), 'pl': (', ale tylko jedną fakturę.', '.'),
 'tl': (' pero isang invoice.', '.'), 'zh': ('，但只有一張發票。', '。'), 'fa': ('هر سفارش چند مراجعه، اما فقط یک فاکتور دارد.', 'هر سفارش هم می\u200cتواند چند مراجعه داشته باشد.'), 'es': (', pero una sola factura.', '.'),
 'nl': (', maar maar één factuur.', '.'), 'fi': (', mutta vain yksi lasku.', '.'), 'ha': (', amma takardar kuɗi ɗaya kawai.', '.'), 'yo': (', ṣugbọn iwe owo kan ṣoṣo.', '.'), 'ig': (', mana naanị otu akwụkwọ ụgwọ.', '.'),
 'sv': (', men bara en faktura.', '.'), 'nb': (', men bare én faktura.', '.'), 'is': (' en aðeins einn reikning.', '.'), 'cs': (', ale jen jednu fakturu.', '.'), 'sk': (', ale len jednu faktúru.', '.'), 'sl': (', a le en račun.', '.'),
 'mk': (', но само една фактура.', '.'), 'ja': ('1つの案件には複数の訪問サービスがあっても、請求書は1通だけです。', '1つの案件には複数の訪問サービスを登録できます。'), 'th': (' แต่มีใบแจ้งหนี้เพียงใบเดียว', ''), 'af': (', maar net een faktuur.', '.'),
 'zu': (', kodwa i-invoyisi eyodwa kuphela.', '.'), 'st': (', empa invoisi e le nngwe feela.', '.'), 'xh': (', kodwa i-invoyisi enye kuphela.', '.')}
DATUM = {'de': '1. Januar 2027', 'en': '1 January 2027', 'it': '1° gennaio 2027', 'fr': '1er janvier 2027', 'ru': '1 января 2027 г.', 'tr': '1 Ocak 2027', 'hr': '1. siječnja 2027.', 'ar': '1 يناير 2027', 'hi': '1 जनवरी 2027', 'pl': '1 stycznia 2027',
 'tl': 'Enero 1, 2027', 'zh': '2027 年 1 月 1 日', 'fa': '11 دی 1405', 'es': '1 de enero de 2027', 'nl': '1 januari 2027', 'fi': '1. tammikuuta 2027', 'ha': '1 ga Janairu 2027', 'yo': '1 Oṣu Kini 2027', 'ig': '1 Jenụwarị 2027', 'sv': '1 januari 2027',
 'nb': '1. januar 2027', 'is': '1. janúar 2027', 'cs': '1. ledna 2027', 'sk': '1. januára 2027', 'sl': '1. januarja 2027', 'mk': '1 јануари 2027', 'ja': '2027年1月1日', 'th': '1 มกราคม 2570', 'af': '1 Januarie 2027', 'zu': '1 Januwari 2027', 'st': '1 Pherekgong 2027', 'xh': '1 Janyuwari 2027'}
def punkt(l, t): return t if t[-1:] in '.。।?' or l == 'th' else t + {'zh': '。', 'ja': '。', 'hi': '।'}.get(l, '.')
def neu(L, l, S):
    z = '' if l in ('zh', 'ja') else ' '; S = [punkt(l, x) for x in S]; dp = '：' if l in ('zh', 'ja') else ': '
    # 3 Erster Start: die Startkarte; der Rest ab «Dieses Gerät ist Gerät 1» bleibt
    t = L['p3_steps'][4]; i = t.index('**'); a = t.rindex('อุปกรณ์นี้คือ', 0, i) if l == 'th' else max(m.end() for m in re.finditer(r'[.。।]\s*', t[:i]))
    L['p3_steps'] = list(L['p3_steps']); L['p3_steps'][4] = '{{Heute}} › {{App einrichten}}' + dp + '{{Branche}}, {{Firma}}, {{Preise}}' + ('。' if l in ('zh', 'ja') else '. ') + S[0] + z + t[a:]
    # 2 Überblick, Stand
    v, n = EINE[l]; assert v in L['p2_rel'], l; L['p2_rel'] = L['p2_rel'].replace(v, n); L['date'] = DATUM[l]
    # 4 Codes
    L['p4_steps'] = [x.replace('[[Notiert, weiter]]', '[[Gesichert, weiter]]') for x in L['p4_steps']]; assert any('[[Gesichert, weiter]]' in x for x in L['p4_steps']), l
    L['p4_steps'] = list(L['p4_steps']); L['p4_steps'][1] = L['p4_steps'][1].rstrip() + z + '{{Codes per E-Mail sichern}}' + dp + S[1]
    L['p4_achtung'] = L['p4_achtung'].rstrip() + z + '{{Codes per E-Mail sichern}}' + dp + S[2]
    # 7 Neu erfassen: Gruppen
    R = list(L['p7_rows']); R[1] = (R[1][0], '{{Auftrag}}'); R[-1] = (R[-1][0], '{{Auftragsblatt als Vorlage}}'); R.insert(3, ('{{Zu einer bestehenden Rechnung}}', '{{Folgerechnung}}')); R.insert(2, ('{{Kunde}}, {{Lieferant}}, {{Partner}}', '{{Kunde}}')); L['p7_rows'] = R
    # 8 Auftrag
    L['p8_p2'] = L['p8_p2'].rstrip() + z + S[3] + z + '{{Rechnung an Händler}}' + dp + S[4]
    # 9 Servicegang
    L['p9_li'] = list(L['p9_li']); t = L['p9_li'][2]; m = re.search(r'[?？؟]', t); L['p9_li'][2] = (t[:m.end()] + z if m else '該当しないセクション：') + '[(Trifft nicht zu)]' + z + S[6]; L['p9_li'].append('**{{Material und Ersatzteile}}**' + dp + S[7])
    # 10 Rechnung
    L['p10_steps'] = list(L['p10_steps']); L['p10_steps'][2] = L['p10_steps'][2].rstrip() + z + '{{Folgerechnung}}' + dp + S[5]
    # Browser: nirgends mehr
    L['pl_steps'] = list(L['pl_steps']); assert WEG[l] in L['pl_steps'][0], l; L['pl_steps'][0] = L['pl_steps'][0].replace(WEG[l], '')
    if l == 'th': assert TH in L['pm_merke']; L['pm_merke'] = L['pm_merke'].replace(TH, '')
    else: P = [x for x in re.findall(r'[^.。।]+[.。।]\s*', L['pm_merke'])]; assert len(P) >= 3, (l, len(P)); L['pm_merke'] = (P[0] + ''.join(P[2:])).strip() if '[(' in ''.join(P[2:]) else L['pm_merke']
def haupt(quelle):
    j = json.load(open(quelle, encoding='utf-8')); d = j.get('d', j); n = 0
    for f in sorted(os.listdir(HIER)):
        l = f[:-3]
        if len(f) != 5 or not f.endswith('.py') or (l != 'de' and l not in d): continue
        S = [x if l == 'de' else d[l][x] for x in SATZ]; p = HIER + '/' + f; s = open(p, encoding='utf-8').read()
        if KOPF in s: s = s[:s.index(KOPF)] + '\n'
        s = s.rstrip('\n') + '\n' + KOPF + 'import zus245 as _x\n_x.neu(L,%r,%r)\n' % (l, S); open(p, 'w', encoding='utf-8').write(s); n += 1
    print('ergänzt', n)
if __name__ == '__main__': haupt(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/i18n/ui_all.json')
