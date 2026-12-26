# Breo – der Messenger, der nur euch gehört

Breo läuft auf **deinem** Webspace, ohne Telefonnummer und ohne Konto bei einem Anbieter. Früher hiess er «Funkbox». Nachrichten, Fotos und Videos (Originalgrösse), Sprachnotizen und Gruppen sind Ende-zu-Ende-verschlüsselt. Der Server kann nichts lesen und löscht alles, sobald es abgeholt ist – spätestens nach 140 Tagen.

**Es gibt nur eine Datei: `breo.php`.** Sie ist Server und App zugleich.

```
 Handy A ──verschlüsselt──▶ breo.php ───abholen──▶ Handy B
```

📄 **Anleitung mit Bildern (10 Seiten) in 32 Sprachen:** [🇩🇪 Deutsch](anleitungen/Breo-Anleitung_DE_Deutsch.pdf) · [🇬🇧 English](anleitungen/Breo-Anleitung_EN_English.pdf) · [🇫🇷 Français](anleitungen/Breo-Anleitung_FR_Francais.pdf) · [🇮🇹 Italiano](anleitungen/Breo-Anleitung_IT_Italiano.pdf) · [🇪🇸 Español](anleitungen/Breo-Anleitung_ES_Espanol.pdf) · [🇳🇱 Nederlands](anleitungen/Breo-Anleitung_NL_Nederlands.pdf) · [🇫🇮 Suomi](anleitungen/Breo-Anleitung_FI_Suomi.pdf) · [🇭🇷 Hrvatski](anleitungen/Breo-Anleitung_HR_Hrvatski.pdf) · [🇹🇷 Türkçe](anleitungen/Breo-Anleitung_TR_Turkce.pdf) · [🇷🇺 Русский](anleitungen/Breo-Anleitung_RU_Russkij.pdf) · [🇸🇦 العربية](anleitungen/Breo-Anleitung_AR_Arabiya.pdf) · [🇮🇳 हिन्दी](anleitungen/Breo-Anleitung_HI_Hindi.pdf) · [🇳🇬 Hausa](anleitungen/Breo-Anleitung_HA_Hausa.pdf) · [🇳🇬 Yorùbá](anleitungen/Breo-Anleitung_YO_Yoruba.pdf) · [🇳🇬 Igbo](anleitungen/Breo-Anleitung_IG_Igbo.pdf) · [🇵🇱 Polski](anleitungen/Breo-Anleitung_PL_Polski.pdf) · [🇵🇭 Filipino](anleitungen/Breo-Anleitung_TL_Filipino.pdf) · [🇹🇼 中文](anleitungen/Breo-Anleitung_ZH_Zhongwen.pdf) · [🇮🇷 فارسی](anleitungen/Breo-Anleitung_FA_Farsi.pdf) · [🇸🇪 Svenska](anleitungen/Breo-Anleitung_SV_Svenska.pdf) · [🇳🇴 Norsk](anleitungen/Breo-Anleitung_NB_Norsk.pdf) · [🇮🇸 Íslenska](anleitungen/Breo-Anleitung_IS_Islenska.pdf) · [🇨🇿 Čeština](anleitungen/Breo-Anleitung_CS_Cestina.pdf) · [🇸🇰 Slovenčina](anleitungen/Breo-Anleitung_SK_Slovencina.pdf) · [🇸🇮 Slovenščina](anleitungen/Breo-Anleitung_SL_Slovenscina.pdf) · [🇲🇰 Македонски](anleitungen/Breo-Anleitung_MK_Makedonski.pdf) · [🇯🇵 日本語](anleitungen/Breo-Anleitung_JA_Nihongo.pdf) · [🇹🇭 ไทย](anleitungen/Breo-Anleitung_TH_Thai.pdf) · [🇿🇦 Afrikaans](anleitungen/Breo-Anleitung_AF_Afrikaans.pdf) · [🇿🇦 isiZulu](anleitungen/Breo-Anleitung_ZU_isiZulu.pdf) · [🇿🇦 Sesotho](anleitungen/Breo-Anleitung_ST_Sesotho.pdf) · [🇿🇦 isiXhosa](anleitungen/Breo-Anleitung_XH_isiXhosa.pdf)  
*Teil A: Admin · Teil B: alle, die mitmachen · Teil C: Breo in David’s APP. In David’s APP: Breo › «Anleitung Messenger», automatisch in der Sprache des Geräts.*

**32 Sprachen:** Deutsch, English, Français, Italiano, Español, Nederlands, Suomi, Hrvatski, Türkçe, Русский, العربية, हिन्दी, Hausa, Yorùbá, Igbo, Polski, Filipino, 中文, فارسی, Svenska, Norsk, Íslenska, Čeština, Slovenčina, Slovenščina, Македонски, 日本語, ไทย, Afrikaans, isiZulu, Sesotho, isiXhosa – automatisch nach der Sprache des Handys, umstellbar unter *Einstellungen › Sprache*.

---

## Teil A – Für den Admin (einmal, ca. 10 Minuten)

1. **`breo.php` auf deinen Webspace hochladen.** Nötig: PHP und eine Adresse mit `https://`.
2. **Die Adresse auf dem Handy öffnen** (z. B. `https://www.deine-seite.ch/breo.php`) und als App installieren (siehe Teil B, Schritt 2).
3. **Namen eingeben → «Server einrichten».** Das erscheint nur ein einziges Mal.
4. **Fertig.** Breo zeigt deinen QR-Code. Wer ihn scannt, ist dabei.

> Schritt 3 innert **3 Tagen** nach dem Hochladen machen. Sonst die Datei nochmals hochladen.

---

## Teil B – Für alle, die mitmachen (ca. 3 Minuten)

1. **Adresse öffnen** – oder mit der normalen Kamera den QR-Code der einladenden Person scannen.
2. **Als App installieren**
   - **iPhone:** unten rechts auf *⋯* → *Teilen* → *Zum Home-Bildschirm* → *Hinzufügen* (ältere iPhones: direkt *Teilen*). Dann Breo über das neue Symbol öffnen.
   - **Android:** *Als App installieren* (oder Chrome-Menü ⋮ → *App installieren*).
3. **Namen eingeben → «Einladung scannen»** und den QR-Code der einladenden Person scannen.
4. **Fertig – schreib los.**

---

## Teil C – In David’s APP

Breo ist in [David’s APP](../README.md) eingebaut. Dann braucht es **keine** eigene `breo.php`: Die **`sync.php`** der App (ab 2.33 Version 7) vereint Abgleich, Messenger, Eingang für Webseite und Shop, Online-Termine, E-Mail-Konten und automatisches Backup in einer Datei.

```
 App (Admin) ─┐
 App (Team)  ─┼──▶ sync.php  ◀── iPhone/Browser (eingeladen, nur Messenger)
              │    ?a=…  Abgleich der App (unverändert)
              │    ?fb   Messenger
 Webseite ────┼──▶ ?a=formular  Kontaktformular (im Browser verschlüsselt)
 Shop ────────┤    ?a=shop      Bestellungen von WooCommerce und Shopify (Webhook)
 Backup ──────┘    ?a=sich-…    verschlüsselte Stände der App, mit allen Fotos
```

**Neu in Version 7 (David’s APP 2.33):** automatisches Backup auf den Webspace. Die App verschlüsselt alles auf dem Gerät; auf dem Server liegen nur Datensalat und Zeitpunkte, mehrere Stände, jedes Foto einmal. Teil dafür: `src/sync-sicherung.php`.

**Neu in Version 6 (David’s APP 2.26):** Online-Termine. Die App veröffentlicht nur die freien Zeitfenster (`?a=termine-setup`, ohne Namen); das Kontaktformular zeigt sie zur Auswahl. Eine Anfrage hält ihr Fenster unter derselben Sperre wie der Eingang (`halte.json`), bis die App sie erledigt hat; wer zu spät kommt, bekommt `409 vergeben` und die übrigen Zeiten. Der Termin gilt erst, wenn die Firma ihn in der App bestätigt.

**Neu in Version 5 (David’s APP 2.20):** E-Mail-Konten mit Anmeldung beim Anbieter (IMAP oder POP3 und SMTP): prüfen, senden, Posteingang lesen. Passwörter liegen nur verschlüsselt auf dem Server (Schlüssel der App); Nachrichten werden nur durchgereicht, nie gespeichert. Gmail und Microsoft sind bewusst nicht eingebunden. Teil dafür: `src/sync-konten.php`, Test: `python3 tests/konten.py` (mit Test-Mailserver `tests/mailserver.py`).

**Neu in Version 4 (David’s APP 2.18):** Kontaktformular für die Webseite, Bestellungen aus WooCommerce und Shopify, Lagerbestand zurück an den Shop und E-Mail-Versand über den Mailserver der Firma. Auf dem Server liegt nur Verschlüsseltes: Formulare verschlüsselt schon der Browser des Besuchers, Bestellungen die `sync.php` gleich beim Eingang, mit dem öffentlichen Schlüssel der App. Zugangsdaten zu Shop und Mailserver sind mit einem Schlüssel verschlüsselt, den nur die App hat.

1. In der App **Admin › Abgleich & Geräte › «sync.php»** herunterladen und auf dem Webspace die alte ersetzen.
2. Darunter **«Messenger einschalten»** (mit dem Zugangscode der App, ohne 3-Tage-Frist).
3. Nach dem nächsten Abgleich sehen sich **alle im Team automatisch**. Weitere Leute lädt man per QR-Code ein; sie öffnen die Adresse der `sync.php` im Browser.

`dist/sync-davidsapp.php` ist diese Datei (mit Platzhalter `__ZUGANG__`; die App setzt den Fingerabdruck des Zugangscodes ein), `dist/breo-embed.html` der Messenger zum Einbetten. Der Teil für Webseite, Shop und E-Mail steht in `src/sync-eingang.php`, das Formular für die Webseite in `src/formular.js`.

## Ausprobieren ohne Server

`breo-test.html` am Computer mit Doppelklick öffnen (am besten in Chrome). Ein eingebauter Schein-Server und eine «Testperson» antworten auf alles, was du schickst. Nur zum Anschauen – echte Nachrichten gehen damit nirgendwo hin.

## Im Alltag

- **Kamera-Symbol:** kurz tippen = Foto, gedrückt halten = Video.
- **Plus-Symbol:** Fotos und Videos aus der Galerie oder ein Dokument.
- **Mikrofon:** antippen und sprechen, dann **Senden** oder **Verwerfen**.
- **Unter der Nachricht** steht in Worten, wie weit sie ist: wartet, gesendet, angekommen, gelesen.

## Wer darf was?

| | Admin | Alle anderen |
|---|---|---|
| Schreiben, Fotos, Sprachnotizen, Gruppen | ✔ | ✔ |
| Neue Leute einladen | ✔ | ✔ (abschaltbar durch den Admin) |
| Server verwalten | ✔ | ✘ |
| Fremde Nachrichten lesen | ✘ | ✘ |

---

## Für Bastler

- **Quellcode** liegt in `src/`. Daraus baut `python3 build.py` die Dateien `breo.php`, `breo-test.html` und für David’s APP `dist/sync-davidsapp.php` und `dist/breo-embed.html`. Übersetzungen: `src/l10n.json`.
- **Einstellungen** (Frist 140 Tage, Speichergrenzen) stehen ganz oben in `src/relais.php`.
- **Testen am Computer:** `php -S 127.0.0.1:8080`, dann `http://localhost:8080/breo.php`.
  Automatischer Test mit drei Handys: `python3 tests/e2e.py`; Angriffe von aussen: `python3 tests/angriff.py` (braucht `pip install playwright pillow`).
  Test für Formular, Shop-Webhooks, Lagerbestand und E-Mail: `python3 tests/eingang.py` (braucht `pip install cryptography aiosmtpd`).
- **Verschlüsselung unterwegs:** ECDH P-256, HKDF-SHA-256, AES-GCM-256. Noch ohne «Forward Secrecy» (geplant).
- **Auf dem Gerät:** In David’s APP legt Breo Unterhaltungen, Fotos und den eigenen Schlüssel verschlüsselt ab (seit 2.33). Der Schlüssel dafür entsteht aus dem der App und ist nur nach dem Anmelden da. Breo allein im Browser hat kein Passwort: Dort liegt alles im Speicher des Browsers, geschützt durch die Bildschirmsperre des Geräts.
- **Nginx:** Den Ordner `funkbox-daten/` sperren (`location ~ /funkbox-daten/ { deny all; }`). Bei Apache macht das Breo selbst. Der Ordner heisst weiter so wie früher, damit bestehende Chats nach einem Wechsel bleiben.
- **Geplant:** Web-Push, App-Sperre mit PIN, Double Ratchet.

## Lizenz

Gemeinfrei ([The Unlicense](LICENSE)). Ausnahme: Eingebaute Teile von Dritten behalten ihre Lizenz – qrcode-generator (Kazuhiko Arase, MIT), jsQR (Cosmo Wolfe, Apache 2.0) (siehe `src/vendor/`) und die Schrift Exo 2 (SIL Open Font License, siehe `src/fonts/OFL.txt`).
