# Funkbox – sicherer Messenger auf deinem eigenen Server

Ein Messenger wie WhatsApp, aber auf **deinem** Webspace. Nachrichten, Fotos und Videos (Originalgrösse), Sprachnotizen und Gruppen sind Ende-zu-Ende-verschlüsselt. Der Server kann nichts lesen und löscht alles, sobald es abgeholt ist – spätestens nach 140 Tagen.

**Es gibt nur eine Datei: `funkbox.php`.** Sie ist Server und App zugleich.

```
 Handy A ──verschlüsselt──▶ funkbox.php ──abholen──▶ Handy B
```

📄 **Anleitung mit Bildern (10 Seiten) in 32 Sprachen:** [🇩🇪 Deutsch](anleitungen/Funkbox-Anleitung_DE_Deutsch.pdf) · [🇬🇧 English](anleitungen/Funkbox-Anleitung_EN_English.pdf) · [🇫🇷 Français](anleitungen/Funkbox-Anleitung_FR_Francais.pdf) · [🇮🇹 Italiano](anleitungen/Funkbox-Anleitung_IT_Italiano.pdf) · [🇪🇸 Español](anleitungen/Funkbox-Anleitung_ES_Espanol.pdf) · [🇳🇱 Nederlands](anleitungen/Funkbox-Anleitung_NL_Nederlands.pdf) · [🇫🇮 Suomi](anleitungen/Funkbox-Anleitung_FI_Suomi.pdf) · [🇭🇷 Hrvatski](anleitungen/Funkbox-Anleitung_HR_Hrvatski.pdf) · [🇹🇷 Türkçe](anleitungen/Funkbox-Anleitung_TR_Turkce.pdf) · [🇷🇺 Русский](anleitungen/Funkbox-Anleitung_RU_Russkij.pdf) · [🇸🇦 العربية](anleitungen/Funkbox-Anleitung_AR_Arabiya.pdf) · [🇮🇳 हिन्दी](anleitungen/Funkbox-Anleitung_HI_Hindi.pdf) · [🇳🇬 Hausa](anleitungen/Funkbox-Anleitung_HA_Hausa.pdf) · [🇳🇬 Yorùbá](anleitungen/Funkbox-Anleitung_YO_Yoruba.pdf) · [🇳🇬 Igbo](anleitungen/Funkbox-Anleitung_IG_Igbo.pdf) · [🇵🇱 Polski](anleitungen/Funkbox-Anleitung_PL_Polski.pdf) · [🇵🇭 Filipino](anleitungen/Funkbox-Anleitung_TL_Filipino.pdf) · [🇹🇼 中文](anleitungen/Funkbox-Anleitung_ZH_Zhongwen.pdf) · [🇮🇷 فارسی](anleitungen/Funkbox-Anleitung_FA_Farsi.pdf) · [🇸🇪 Svenska](anleitungen/Funkbox-Anleitung_SV_Svenska.pdf) · [🇳🇴 Norsk](anleitungen/Funkbox-Anleitung_NB_Norsk.pdf) · [🇮🇸 Íslenska](anleitungen/Funkbox-Anleitung_IS_Islenska.pdf) · [🇨🇿 Čeština](anleitungen/Funkbox-Anleitung_CS_Cestina.pdf) · [🇸🇰 Slovenčina](anleitungen/Funkbox-Anleitung_SK_Slovencina.pdf) · [🇸🇮 Slovenščina](anleitungen/Funkbox-Anleitung_SL_Slovenscina.pdf) · [🇲🇰 Македонски](anleitungen/Funkbox-Anleitung_MK_Makedonski.pdf) · [🇯🇵 日本語](anleitungen/Funkbox-Anleitung_JA_Nihongo.pdf) · [🇹🇭 ไทย](anleitungen/Funkbox-Anleitung_TH_Thai.pdf) · [🇿🇦 Afrikaans](anleitungen/Funkbox-Anleitung_AF_Afrikaans.pdf) · [🇿🇦 isiZulu](anleitungen/Funkbox-Anleitung_ZU_isiZulu.pdf) · [🇿🇦 Sesotho](anleitungen/Funkbox-Anleitung_ST_Sesotho.pdf) · [🇿🇦 isiXhosa](anleitungen/Funkbox-Anleitung_XH_isiXhosa.pdf)  
*Teil A: Admin · Teil B: alle, die mitmachen · Teil C: Funkbox in David’s APP. In David’s APP: Messenger › «Anleitung Messenger», automatisch in der Sprache des Geräts.*

**32 Sprachen:** Deutsch, English, Français, Italiano, Español, Nederlands, Suomi, Hrvatski, Türkçe, Русский, العربية, हिन्दी, Hausa, Yorùbá, Igbo, Polski, Filipino, 中文, فارسی, Svenska, Norsk, Íslenska, Čeština, Slovenčina, Slovenščina, Македонски, 日本語, ไทย, Afrikaans, isiZulu, Sesotho, isiXhosa – automatisch nach der Sprache des Handys, umstellbar unter *Einstellungen › Sprache*.

---

## Teil A – Für den Admin (einmal, ca. 10 Minuten)

1. **`funkbox.php` auf deinen Webspace hochladen.** Nötig: PHP und eine Adresse mit `https://`.
2. **Die Adresse auf dem Handy öffnen** (z. B. `https://www.deine-seite.ch/funkbox.php`) und als App installieren (siehe Teil B, Schritt 2).
3. **Namen eingeben → «Server einrichten».** Das erscheint nur ein einziges Mal.
4. **Fertig.** Funkbox zeigt deinen QR-Code. Wer ihn scannt, ist dabei.

> Schritt 3 innert **3 Tagen** nach dem Hochladen machen. Sonst die Datei nochmals hochladen.

---

## Teil B – Für alle, die mitmachen (ca. 3 Minuten)

1. **Adresse öffnen** – oder mit der normalen Kamera den QR-Code der einladenden Person scannen.
2. **Als App installieren**
   - **iPhone:** unten rechts auf *⋯* → *Teilen* → *Zum Home-Bildschirm* → *Hinzufügen* (ältere iPhones: direkt *Teilen*). Dann Funkbox über das neue Symbol öffnen.
   - **Android:** *Als App installieren* (oder Chrome-Menü ⋮ → *App installieren*).
3. **Namen eingeben → «Einladung scannen»** und den QR-Code der einladenden Person scannen.
4. **Fertig – schreib los.**

---

## Teil C – In David’s APP (ab Version 2.15)

Funkbox ist in [David’s APP](../README.md) eingebaut und heisst dort **Messenger**. Dann braucht es **keine** eigene `funkbox.php`: Die **`sync.php`** der App (ab 2.26 Version 6) ist Abgleich, Messenger, Eingang für Webseite und Shop, Online-Termine und die E-Mail-Konten in einer Datei.

```
 App (Admin) ─┐
 App (Team)  ─┼──▶ sync.php  ◀── iPhone/Browser (eingeladen, nur Messenger)
              │    ?a=…  Abgleich der App (unverändert)
              │    ?fb   Messenger
 Webseite ────┼──▶ ?a=formular  Kontaktformular (im Browser verschlüsselt)
 Shop ────────┘    ?a=shop      Bestellungen von WooCommerce und Shopify (Webhook)
```

**Neu in Version 6 (David’s APP 2.26):** Online-Termine. Die App veröffentlicht nur die freien Zeitfenster (`?a=termine-setup`, ohne Namen); das Kontaktformular zeigt sie zur Auswahl. Eine Anfrage hält ihr Fenster unter derselben Sperre wie der Eingang (`halte.json`), bis die App sie erledigt hat; wer zu spät kommt, bekommt `409 vergeben` und die übrigen Zeiten. Der Termin gilt erst, wenn die Firma ihn in der App bestätigt.

**Neu in Version 5 (David’s APP 2.20):** E-Mail-Konten mit Anmeldung beim Anbieter (IMAP oder POP3 und SMTP): prüfen, senden, Posteingang lesen. Passwörter liegen nur verschlüsselt auf dem Server (Schlüssel der App); Nachrichten werden nur durchgereicht, nie gespeichert. Gmail und Microsoft sind bewusst nicht eingebunden. Teil dafür: `src/sync-konten.php`, Test: `python3 tests/konten.py` (mit Test-Mailserver `tests/mailserver.py`).

**Neu in Version 4 (David’s APP 2.18):** Kontaktformular für die Webseite, Bestellungen aus WooCommerce und Shopify, Lagerbestand zurück an den Shop und E-Mail-Versand über den Mailserver der Firma. Auf dem Server liegt nur Verschlüsseltes: Formulare verschlüsselt schon der Browser des Besuchers, Bestellungen die `sync.php` gleich beim Eingang, mit dem öffentlichen Schlüssel der App. Zugangsdaten zu Shop und Mailserver sind mit einem Schlüssel verschlüsselt, den nur die App hat.

1. In der App **Admin › Abgleich & Geräte › «sync.php»** herunterladen und auf dem Webspace die alte ersetzen.
2. Darunter **«Messenger einschalten»** (mit dem Zugangscode der App, ohne 3-Tage-Frist).
3. Nach dem nächsten Abgleich sehen sich **alle im Team automatisch**. Weitere Leute lädt man per QR-Code ein; sie öffnen die Adresse der `sync.php` im Browser.

`dist/sync-davidsapp.php` ist diese Datei (mit Platzhalter `__ZUGANG__`; die App setzt den Fingerabdruck des Zugangscodes ein), `dist/funkbox-embed.html` der Messenger zum Einbetten. Der Teil für Webseite, Shop und E-Mail steht in `src/sync-eingang.php`, das Formular für die Webseite in `src/formular.js`.

## Ausprobieren ohne Server

`funkbox-test.html` am Computer mit Doppelklick öffnen (am besten in Chrome). Ein eingebauter Schein-Server und eine «Testperson» antworten auf alles, was du schickst. Nur zum Anschauen – echte Nachrichten gehen damit nirgendwo hin.

## Im Alltag

- **Kamera-Symbol:** kurz tippen = Foto, gedrückt halten = Video.
- **Büroklammer:** Galerie (Fotos und Videos vom Handy), Kamera, Dokument.
- **Mikrofon gedrückt halten:** Sprachnotiz. Nach links wischen = abbrechen, nach oben = freihändig.

## Wer darf was?

| | Admin | Alle anderen |
|---|---|---|
| Schreiben, Fotos, Sprachnotizen, Gruppen | ✔ | ✔ |
| Neue Leute einladen | ✔ | ✔ (abschaltbar durch den Admin) |
| Server verwalten | ✔ | ✘ |
| Fremde Nachrichten lesen | ✘ | ✘ |

---

## Für Bastler

- **Quellcode** liegt in `src/`. Daraus baut `python3 build.py` die Dateien `funkbox.php`, `funkbox-test.html` und für David’s APP `dist/sync-davidsapp.php` und `dist/funkbox-embed.html`. Übersetzungen: `src/l10n.json`.
- **Einstellungen** (Frist 140 Tage, Speichergrenzen) stehen ganz oben in `src/relais.php`.
- **Testen am Computer:** `php -S 127.0.0.1:8080`, dann `http://localhost:8080/funkbox.php`.
  Automatischer Test mit drei Handys: `python3 tests/e2e.py` (braucht `pip install playwright pillow`).
  Test für Formular, Shop-Webhooks, Lagerbestand und E-Mail: `python3 tests/eingang.py` (braucht `pip install cryptography aiosmtpd`).
- **Verschlüsselung:** ECDH P-256, HKDF-SHA-256, AES-GCM-256. Noch ohne «Forward Secrecy» (geplant).
- **Nginx:** Den Ordner `funkbox-daten/` sperren (`location ~ /funkbox-daten/ { deny all; }`). Bei Apache macht das Funkbox selbst.
- **Geplant:** Web-Push, App-Sperre mit PIN, Double Ratchet.

## Lizenz

Gemeinfrei ([The Unlicense](LICENSE)). Ausnahme: Eingebaute Teile von Dritten behalten ihre Lizenz – qrcode-generator (Kazuhiko Arase, MIT), jsQR (Cosmo Wolfe, Apache 2.0) und die Schrift Unbounded (SIL Open Font License), siehe `src/vendor/`.
