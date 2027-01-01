# -*- coding: utf-8 -*-
# 2.46: Seite «Buchhaltung» bekommt rechts unten Kasse, Geld (mehrere Bankkonten) und Krypto.
# Schreibt die Ergänzungen ans Ende jeder Sprachdatei (??.py). Mehrfach ausführen schadet nicht: Der Teil ab «# 2.46 Inhalt» wird ersetzt. Die Sätze stammen aus den Texten der App.
#   python3 zus246.py /pfad/ui_all.json
# Beschriftungen für woerter.py: {{Kasse}} {{Geld}} {{Krypto}}
import json, os, re, sys
HIER = os.path.dirname(os.path.abspath(__file__)); KOPF = '\n# 2.46 Inhalt\n'
SATZ = ('Zähl das Geld in der Kasse. Die App sagt dir, ob es stimmt.', 'Alle Stände auf einer Seite: Bankkonten, Kasse, Karte.', 'Trag bei jedem Konto einmal den Kontostand ein. Danach rechnet die App weiter.',
        'Braucht den eigenen Server, wegen des Tageskurses', 'Jede Zahlung mit Kurs, und der Bestand am 31.12.',
        'Jeder Tag wird von selbst abgelegt. Danach ändert sich nur noch, was der Admin bestätigt.', 'Zur Reparatur gehört ein Kostenvoranschlag.', 'Die Unterschrift gilt auch für die Tage, an denen der Kunde nicht vor Ort war.',
        'Steht hervorgehoben bei der Unterschrift und auf dem Rapport. Leer heisst: kein Satz.', 'Einsehbar bei der Unterschrift. Sie hängen auch an jedem Rapport.', 'Oder zuerst abschliessen und die Abrechnung später ausfüllen.', 'Sprache & Währung', 'Firma',
        'Alle tippen die Datei an und wählen David’s APP.', 'Wer selber etwas geändert hat, sendet auch einmal.', 'Alle Geräte gleichen sich von selbst ab, ohne eigenen Server. Es braucht nur ein E-Mail-Postfach, am besten eines nur dafür.',
        'Extrastunden zählen erst, wenn der Admin sie genehmigt hat.', 'Einmal eintragen genügt. An diesen Tagen ist für alle frei.')
def punkt(l, t): return t if t[-1:] in '.。।?' or l == 'th' else t + {'zh': '。', 'ja': '。', 'hi': '।'}.get(l, '.')
def ohne_letzten(t, l):
    'der Text ohne seinen letzten Satz; Thai trennt mit Leerzeichen'
    if l == 'th': assert 'ถ้าออกใบแจ้งหนี้' in t; return t[:t.index('ถ้าออกใบแจ้งหนี้')].rstrip()
    t = t.rstrip(); M = [m.end() for m in re.finditer(r'\s', t)] if l == 'th' else [m.end() for m in re.finditer(r'[.。।?？؟]\s*', t)][:-1]; assert M, (l, t)
    return t[:M[-1]].rstrip()
def ohne_satz(t, w, l):
    'der Text bis vor den Satz, in dem w steht (letzter Satz)'
    if w not in t: return t
    v = t[:t.index(w)]; i = v.index('หากต้องการ') if l == 'th' else [m.end() for m in re.finditer(r'[.。।]\s*', v)][-1]; return t[:i].rstrip()
def neu(L, l, S):
    z = '' if l in ('zh', 'ja') else ' '; S0 = S; S = [punkt(l, x) for x in S]; dp = '：' if l in ('zh', 'ja') else ': '
    L['bu_h4'] = '{{Kasse}}'; L['bu_p4'] = S[0] + z + S[5]; L['bu_h5'] = '{{Geld}}'; L['bu_p5'] = S[1] + z + S[2]; L['bu_h6'] = '{{Krypto}}'; L['bu_p6'] = S[3] + z + S[4]
    # 8 Auftrag: Der Kostenvoranschlag gehört zur Reparatur in der Werkstatt, vor Ort gibt es keinen
    i = L['p8_p2'].index(S[10]); L['p8_p2'] = ohne_letzten(L['p8_p2'][:i], l) + z + ('In der Werkstatt gehört ein Kostenvoranschlag dazu, vor Ort nicht.' if l == 'de' else S[6]) + z + L['p8_p2'][i:]
    # 9 Unterschrift: ein Häkchen; AGB
    if l == 'de': L['p9_tipp'] = 'Dauert es länger oder ist der Kunde nicht da? Setz das Häkchen «{{Der Kunde anerkennt weiterführende Arbeiten}}» und wähle den Grund. An den nächsten Tagen steht «Vorunterschrieben am …» statt der Unterschrift.'
    else: L['p9_tipp'] = '**{{Der Kunde anerkennt weiterführende Arbeiten}}**' + dp + '{{Dauert länger}} / {{Kunde nicht vor Ort}}' + ('。' if l in ('zh', 'ja') else '।' if l == 'hi' else '' if l == 'th' else '.') + z + S[7]
    # Land, Vorwahl und MWST stehen bei den Firmenangaben: Der Weg heisst überall «Admin › Firma»
    alt, neuw = (S0[11], S0[12]) if l != 'de' else ('Sprache & Währung', 'Firma')
    def weg(x):
        if isinstance(x, str): return x.replace('{{Admin › Sprache & Währung}}', '{{Admin}} › {{Firma}}').replace('Admin › ' + alt, 'Admin › ' + neuw)
        return type(x)(weg(y) for y in x) if isinstance(x, (list, tuple)) else x
    for k in list(L): L[k] = weg(L[k])
    # Das Land steht bei den Firmenangaben, Sprache und Währung bleiben auf ihrer eigenen Karte
    for a, b in (('{{Admin › Firma › Sprache & Währung}}', '{{Admin › Firma › Firmenangaben}}'), ('Admin › Firma › Sprache & Währung', 'Admin › Firma › Firmenangaben')): L['pl_l'] = L['pl_l'].replace(a, b)
    if L.get('pl_steps'): L['pl_steps'] = [x.replace('{{Admin › Firma › Sprache & Währung}}', '{{Admin › Firma}}').replace('Admin › Firma › Sprache & Währung', 'Admin › Firma') for x in L['pl_steps']]
    # Terminerinnerungen gibt es nicht mehr (David, 1.1.2027)
    L['pm_p3'] = ohne_satz(L['pm_p3'], '{{E-Mail}} › {{Einstellungen}}', l)
    L['p12_rows'] = [r for r in L['p12_rows'] if r[0] not in ('{{AGB}}', '{{Extrastunden und Pikett}}', '{{Feiertage}}', '{{Löhne}}')] + [('{{AGB}}', '{{Admin}} › {{Aufträge & Bestellungen}} › {{Servicegang einrichten}}' + dp + erster(S[8], l) + z + S[9])]
    abgleich(L, l, S, z, dp)
def abgleich(L, l, S, z, dp):
    'Abgleich: Der QR-Code bringt nur ein Gerät ins Team. Die Daten gehen per Datei, über ein E-Mail-Postfach oder über den Server.'
    alt = L['p5_p3']; M = [m.end() for m in re.finditer(r'[.。।]\s*', alt)]
    if l == 'th': kopf = ''; fuss = alt[alt.rindex('{{Admin'):] if '{{Admin' in alt else ''
    else: kopf = alt[:M[0]].rstrip() + z
    i = alt.rfind('[(Server-Datei erzeugen)]'); ser = ''
    if l != 'th' and i > 0: v = [m for m in M if m <= i]; ser = z + alt[v[-1]:].strip() if v else ''
    L['p5_p3'] = kopf + '**{{per Datei}}**' + dp + S[13] + z + S[14] + z + '**{{Automatisch abgleichen}}**' + dp + S[15] + (ser or z + '**{{Server}}**' + dp + '[(Server-Datei erzeugen)]')
    R = []
    for a, t in L['p12_rows']:
        if 'QR' in t: q = re.split(r'[:：]', t)[0].rstrip() if re.search(r'[:：]', t) else ''; t = (q + dp if q else '') + '{{per Datei}}, {{E-Mail}}, {{Server}}'
        R.append((a, t))
    L['p12_rows'] = R + [('{{Extrastunden und Pikett}}', S[16]), ('{{Feiertage}}', S[17]), ('{{Löhne}}', '{{Lohnblätter, Abzüge, ganzes Jahr}}')]
def erster(t, l): return t.split(' ')[0] if l == 'th' else re.match('.+?[.。।]', t).group(0)
def haupt(quelle):
    j = json.load(open(quelle, encoding='utf-8')); d = j.get('d', j); n = 0
    for f in sorted(os.listdir(HIER)):
        l = f[:-3]
        if len(f) != 5 or not f.endswith('.py') or (l != 'de' and l not in d) or l == 'sw': continue   # sw.py ist schon fertig (FERTIG)
        S = [x if l == 'de' else d[l][x] for x in SATZ]; p = HIER + '/' + f; s = open(p, encoding='utf-8').read()
        if KOPF in s: s = s[:s.index(KOPF)] + '\n'
        s = s.rstrip('\n') + '\n' + KOPF + 'import zus246 as _u\n_u.neu(L,%r,%r)\n' % (l, S); open(p, 'w', encoding='utf-8').write(s); n += 1
    print('ergänzt', n)
if __name__ == '__main__': haupt(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/i18n/ui_all.json')
