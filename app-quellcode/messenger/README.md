# Briefanger – der Messenger in David’s APP

Nachrichten, Fotos, Videos, Sprachnotizen und Gruppen, Ende-zu-Ende-verschlüsselt über den eigenen Webspace. Ohne Telefonnummer, ohne Konto bei einem Anbieter. Der Server kann nichts lesen und löscht alles, sobald es abgeholt ist, spätestens nach 140 Tagen.

Bis 2.33 hiess er «Breo», davor «Funkbox». Eine eigene Fassung ohne David’s APP gibt es seit 2.34 nicht mehr; bestehende Unterhaltungen in der App bleiben.

📄 **Anleitung mit Bildern (8 Seiten) in 33 Sprachen:** [anleitungen/sprachen](../../anleitungen/sprachen/) › «Briefanger-Anleitung». In der App: Mehr › Anleitung Messenger, in der Sprache des Geräts.

## So hängt es zusammen

```
 App (Admin) ─┐
 App (Team)  ─┼──▶ sync.php  ◀── iPhone/Browser (eingeladen, nur Messenger)
              │    ?a=…  Abgleich der App
              │    ?fb   Messenger
 Webseite ────┼──▶ ?a=formular  Kontaktformular (im Browser verschlüsselt)
 Shop ────────┤    ?a=shop      Bestellungen von WooCommerce und Shopify (Webhook)
 Backup ──────┘    ?a=sich-…    verschlüsselte Stände der App, mit allen Fotos
```

1. **Admin › Abgleich & Geräte › «sync.php»** herunterladen und auf den Webspace legen (die alte ersetzen).
2. Darunter **«Messenger einschalten»**. Nach dem nächsten Abgleich sehen sich alle im Team von selbst.
3. Leute ohne die App lädt man per QR-Code ein. Sie öffnen die Adresse der `sync.php` im Browser und legen sie auf den Home-Bildschirm. Mit einem Passwort bleiben ihre Unterhaltungen dort verschlossen.

## Aufbau

| | |
|---|---|
| `src/app.js`, `index.html`, `sw.js` | der Messenger selber; `l10n.json` enthält die Texte in 31 weiteren Sprachen |
| `src/geraete.js` | mehrere Geräte derselben Person: verbinden, gleicher Stand überall, zwei Einträge zusammenlegen; `build.py` setzt es in `app.js` ein |
| `src/sync-davidsapp.php` | Abgleich und Messenger auf dem Webspace; ganz oben die Einstellungen (Frist 140 Tage, Speichergrenzen) |
| `src/sync-eingang.php`, `formular.js` | Webseite, Shop, Online-Termine und E-Mail-Versand |
| `src/sync-konten.php` | E-Mail-Konten (IMAP, POP3, SMTP) |
| `src/sync-sicherung.php` | automatisches Backup auf den Webspace |
| `build.py` | macht daraus `dist/sync-davidsapp.php` und `dist/briefanger-embed.html`; beide baut die App ein. Den Platzhalter `__ZUGANG__` ersetzt die App durch den Fingerabdruck des Zugangscodes. |
| `anleitung/` | Texte und Bilder der Anleitung; `python3 anleitung/doc.py de en …` macht die PDFs |

**Prüfen** (braucht PHP und `pip install playwright pillow`; der Server startet von selbst): `python3 tests/e2e.py` (drei Handys), `tuecken.py` (Entwürfe, zwei Fenster, Unterbrüche, lange Chats), `geraete.py` (Handy und Computer derselben Person, Angriffe, Abbrüche), `schloss.py`, `backup.py`, `angriff.py`. Mit `BROWSER=webkit` in der Technik von iPhone und Mac. `NETZ=0.2 python3 tests/geraete.py zufall` spielt zufällige Handlungen auf vier Geräten durch, während jede fünfte Anfrage unterwegs verloren geht und die App mittendrin zugeht. Für Webseite, Shop und E-Mail: `eingang.py`, `konten.py` (dazu `pip install cryptography aiosmtpd`).

## Regeln, Blockieren, Melden

Vor der ersten Nachricht bestätigt jeder zwei kurze Regeln; sie stehen danach unter Einstellungen. Wer blockiert ist, kommt nicht mehr durch, auch nicht in Gruppen, und erfährt nichts davon; das gilt auf allen eigenen Geräten. Eine Meldung geht als gewöhnliche, verschlüsselte Nachricht an die Admins der Firma, ohne die App an die Person, die eingeladen hat. Prüfung: `tests/regeln.py`.

## Sicherheit

- **Unterwegs:** ECDH P-256, HKDF-SHA-256, AES-GCM-256. Noch ohne «Forward Secrecy».
- **In der App** liegt auf dem Gerät alles verschlüsselt. Der Schlüssel entsteht aus dem der App und ist nur nach dem Anmelden da.
- **Im Browser** verschlüsselt das Passwort die Unterhaltungen (PBKDF2 mit 600 000 Runden, AES-GCM). Es ist freiwillig; ohne Passwort schützt nur die Bildschirmsperre des Geräts.
- **Mehrere Geräte einer Person** teilen sich in der App Postfach und Schlüssel. Verbunden wird nur ein Gerät, das einen Nachweis aus dem Passwort der Person mitbringt (PBKDF2 mit 310 000 Runden, HMAC-SHA-256); das bisherige Gerät meldet es. Der Server löscht ein Paket, sobald alle angemeldeten Geräte es haben, und wartet höchstens 30 Tage auf eines. Eine Datei bleibt, bis jede Person sie auf allen Geräten hat; fehlt sie nur noch auf weiteren Geräten, noch 14 Tage. Gezählt wird mit Kennzeichen, die für jede Datei anders sind.
- **Nichts bleibt liegen:** Eine Nachricht gilt erst als abgegeben, wenn sie für alle eingereiht ist. Dasselbe Paket nimmt der Server nur einmal an. Fotos, deren Laden abbrach, holt Briefanger später von selber.
- **Zwei Einträge derselben Person** legt Briefanger nur zusammen, wenn beide Schlüssel es bestätigen. Ist das alte Gerät verloren, steht im Chat, dass die Person einen neuen Schlüssel hat.
- **Nur ein Fenster** ist aktiv. Ein zweites übernimmt, das erste ruht; so geht keine Nachricht verloren.
- **Auf dem Webspace** liegt alles in den Ordnern `servicemappe-daten/` und `funkbox-daten/` (die Namen von früher bleiben, damit nichts verloren geht). Apache sperrt die Ordner von selbst. Bei Nginx bitte eintragen: `location ~ /(servicemappe|funkbox)-daten/ { deny all; }`

## Lizenz

Gemeinfrei ([The Unlicense](../../LICENSE)). Eingebaute Teile von Dritten behalten ihre Lizenz: qrcode-generator (Kazuhiko Arase, MIT) und jsQR (Cosmo Wolfe, Apache 2.0), siehe `src/vendor/`, und die Schrift Exo 2 (SIL Open Font License, `src/fonts/OFL.txt`).
