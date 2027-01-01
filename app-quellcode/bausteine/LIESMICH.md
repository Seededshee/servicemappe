# Bausteine der App

Die App ist eine einzige Datei von rund 85 MB. Zum Ändern liegt sie hier in Teilen; `bauen.py` setzt sie wieder zusammen. Es braucht nur Python 3.

## Etwas ändern

1. In [`js/INHALT.md`](js/INHALT.md) steht, welche Datei wofür zuständig ist (Rechnungen, Kalender, Backup …).
2. Diese Datei ändern. **Mit KI:** genau diese Datei mit dem Wunsch an Claude geben («füge ein Feld für … hinzu») und durch die Antwort ersetzen.
3. Zusammensetzen und ausprobieren: `python3 app-quellcode/bausteine/bauen.py`, dann `app-quellcode/www/index.html` im Browser öffnen.
4. Durchprüfen: `python3 app-quellcode/tests/pruefen.py` spielt Rechnung, Buchhaltung, Backup, alle Sprachen und mehr von selbst durch (einmal `pip install playwright`, dazu Google Chrome).
5. Neue Version: oben in `gerippe.html` `servicemappe-build`, `-version` und `-stand` erhöhen und pushen. GitHub prüft zuerst und baut dann Android, Windows und Mac.

## Was liegt wo?

| Ordner | Inhalt |
|---|---|
| `gerippe.html` | Grundgerüst der Seite; Marken wie `⟦text js/…⟧` sagen, was wohin kommt |
| `js/` | das Programm in rund 165 Teilen, der Reihe nach |
| `texte/oberflaeche/` | Oberfläche: je Sprache eine Datei, deutscher Text → Übersetzung |
| `texte/dokumente/` | dasselbe für Rechnungen, Briefe und E-Mails an Kunden |
| `stil/`, `schriften/`, `formulare/`, `anleitung/` | Aussehen, Schriften für PDF, Vorlagen SR und IA, Anleitung in 33 Sprachen |
| `texterkennung/` | Netze für die Schriften, mit denen die App Belege vom Foto liest |
| `bibliotheken/` | fremde Bibliotheken ([Lizenzen](../../infos/rechtliches/THIRD_PARTY_NOTICES.md)); dazu `firmen.js` (getrennte Speicher je Firma) und `start.js` (Update ohne Dateiwechsel), die vor allem anderen laufen |

## Texte und Sprachen

Im Programm steht alles auf Deutsch. Jeder neue Text kommt in die Sprachdateien; fehlt er, erscheint Englisch, sonst Deutsch.

- Text mit Zahl: Schlüssel mit `#`, z. B. `"# Tage": "# days"`
- Satz mit Name, Datum oder Betrag mittendrin: Schlüssel mit `@`, z. B. `"Die Zahlung ist seit @ Tagen überfällig.": "The payment is @ {day|days} overdue."`
- `{day|days}` wählt Einzahl oder Mehrzahl nach der Zahl davor.

Die Prüfung nennt Texte ohne Übersetzung.

## In der fertigen Datei gearbeitet?

`python3 app-quellcode/bausteine/zerlegen.py meine-datei.html` macht aus einer fertigen App-Datei wieder Bausteine.

---

*English: the app is one 85 MB file. Edit the parts here (`js/` for the program, `texte/` for the 33 languages), then run `bauen.py` to build `app-quellcode/www/index.html` and `tests/pruefen.py` to check it.*
