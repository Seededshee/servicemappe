<p align="center"><img src="bilder/logo/logo-wort.png" alt="David’s APP" width="520"></p>

# David’s APP

## 🌐 29 Sprachen · 29 languages

🇩🇪 Deutsch · 🇬🇧 English · 🇫🇷 Français · 🇮🇹 Italiano · 🇪🇸 Español · 🇳🇱 Nederlands · 🇸🇪 Svenska · 🇫🇮 Suomi · 🇮🇸 Íslenska · 🇵🇱 Polski · 🇨🇿 Čeština · 🇸🇰 Slovenčina · 🇭🇺 Magyar · 🇷🇴 Română · 🇭🇷 Hrvatski · 🇧🇦 Bosanski · 🇷🇸 Српски · 🇸🇮 Slovenščina · 🇦🇱 Shqip · 🇬🇷 Ελληνικά · 🇹🇷 Türkçe · 🇷🇺 Русский · 🇮🇷 فارسی · 🇮🇳 हिन्दी · 🇨🇳 中文 · 🇯🇵 日本語 · 🇰🇷 한국어 · 🇻🇳 Tiếng Việt · 🇹🇭 ไทย

Beim ersten Start wählt jedes Gerät seine **Sprache**; sie schlägt die passende **Währung** vor (z. B. Polski → PLN, 日本語 → JPY), die sich jederzeit ändern lässt. *On first start each device picks its language, which suggests the matching currency (changeable).*

| Stand | Sprachen |
|---|---|
| ✅ Oberfläche fertig | Deutsch, English, Français, Italiano, Русский, Suomi, Hrvatski, Türkçe |
| ✅ Kundendokumente und E-Mails fertig | Deutsch, English, Français, Italiano, Русский, Suomi, Hrvatski, Türkçe |
| 🔧 Übersetzung in Arbeit (Oberfläche und Dokumente) | alle übrigen 21 Sprachen |

Die Oberfläche wird Schritt für Schritt übersetzt (Englisch, Französisch, Italienisch, Russisch, Finnisch, Kroatisch und Türkisch sind fertig, als Nächstes Hindi); fehlende Texte erscheinen auf Englisch. Die Daten bleiben dabei unverändert, und die **Suche versteht alle Sprachen gleichzeitig** und ignoriert Akzente und Sonderzeichen (z. B. findet «workshop» oder «atelier» auch «Werkstatt», «cestina» auch «čeština»). *The interface is being translated step by step (English, French, Italian, Russian, Finnish, Croatian and Turkish are done, Hindi comes next). Data stays unchanged, and search understands all languages at once and ignores accents.*

**🇩🇪 Deutsch** · [🇬🇧 English](#english)

> **100 % mit KI erstellt – mit Claude AI von Anthropic.** Darum lässt sich die App einfach anpassen: `app-quellcode/www/index.html` zusammen mit dem eigenen Wunsch an Claude geben («füge ein Feld für … hinzu») – fertig ist die eigene Version.

Kundenservice, Verkauf, Auftragserfassung und Firmenmanagement inklusive Mitarbeitende in einer App, für kleine Firmen mit Kundenservice und Verkauf. Die ganze App ist **eine einzige HTML-Datei** und läuft im Browser, auf Android und auf Windows. Ohne Abo, ohne Cloud: Die Daten bleiben verschlüsselt auf den eigenen Geräten.

## ⬇️ Herunterladen

| Datei | Für |
|---|---|
| **[Davids-APP-2.9.3.apk](Davids-APP-2.9.3.apk)** | Android-Handy oder -Tablet (ab Android 7.0) |
| **[Davids-APP-2.9.3-Setup.exe](Davids-APP-2.9.3-Setup.exe)** | Windows 10 und 11 (64 Bit), ohne Administratorrechte |

Datei anklicken, dann rechts auf **Download** («Raw»). Ältere Versionen und die App als HTML-Datei: **[Releases](../../releases)**.

📘 **Erklär-PDFs:** [Was die App kann](anleitungen/Davids-APP_Was-die-App-kann.pdf) · [Sicherheit, Codes und Beispiele](anleitungen/Davids-APP_Sicherheit-Codes-Beispiele.pdf) · [Praxis-Guide für Mitarbeitende](anleitungen/Davids-APP_Praxis-Guide.pdf) · [Anleitung](anleitungen/Anleitung.pdf)

## 🌐 Sprachen und Währung

**Sprache des Geräts und Währung:** Vor dem Startbildschirm wird die Sprache gewählt. Sie schlägt die Währung der Firma vor; ändern lässt sich beides unter **Einstellungen › Sprache und Währung** oder **Admin › Sprache & Währung** (eigene Kachel, ganz oben). Den Schweizer QR-Zahlteil gibt es nur in CHF und EUR, bei anderen Währungen steht die IBAN auf der Rechnung. Bestehende Dokumente behalten ihre Währung. Die Sprache der Kundendokumente zeigt direkt Deutsch, Englisch, Französisch, Italienisch und die Gerätesprache; alle weiteren fertigen Sprachen stehen unter «Weitere …». Zur Auswahl stehen alle 156 aktiven Landeswährungen nach ISO 4217: oben die häufigen, darunter alle übrigen alphabetisch; die Namen erscheinen in der Gerätesprache.

**Sprache der Kundendokumente:** Kundendokumente und E-Mails gibt es auf **Deutsch, Englisch, Französisch und Italienisch**: Servicerapport, Installation, Werkstattrapport, Infoblatt, Erste Übersicht, Kostenvoranschlag, Rechnung mit QR-Zahlteil, Mahnungen, Zahlungseinladung und die passenden E-Mail-Texte.

So wählst du die Sprache:

1. **Pro Kunde:** im Kunden unter **Sprache der Dokumente und E-Mails** (Deutsch, English, Français, Italiano). Das gilt für alle seine Dokumente.
2. **Pro Auftrag:** im Auftrag lässt sich die Sprache abweichend setzen («Wie Kunde» oder eine feste Sprache).
3. **Beim Senden:** im Sende-Dialog kann die Sprache von E-Mail und PDF nochmals gewechselt werden.

Beim Import von Kunden (CSV) erkennt die App die Sprache an Angaben wie `fr`, `französisch`, `it`, `italiano`.
Die Bedienung der App selbst ist zurzeit Deutsch; eine Sprachwahl für die Oberfläche pro Gerät folgt.

**Texte vor dem PDF anpassen:** Bevor ein Kunden-PDF entsteht, öffnet sich eine **Textmaske** mit allen Texten des Dokuments; was in einem fremdsprachigen Dokument noch deutsch aussieht, steht zuoberst. Was nicht passt, lässt sich von Hand ändern, für dieses Dokument oder für alle Dokumente desselben Kunden. Die Maske lässt sich pro Gerät unter **Einstellungen** ausschalten.

## Für wen?

Service- und Reparaturbetriebe, Installation und Montage (Elektro, Multimedia, Netzwerk, Haustechnik), Fachgeschäfte mit Laden und Service, Handwerk – und **neue Firmen**, die vom ersten Tag an eine kostenlose Firmensoftware brauchen.

| Bereich | Was die App macht |
|---|---|
| **Kundenservice** | Kundenkartei, Anfragen, Reparaturannahme, Servicegänge mit Formular und Unterschrift, Pendenzen, Garantie und Kulanz |
| **Verkauf** | Laden-Erfassung, Bestellungen, Erste Übersicht und Kostenvoranschlag, Produktkatalog |
| **Aufträge** | Status, Termine, Kalender, Geräte, Dokumente und Verlauf pro Auftrag |
| **Firma** | Rechnungen mit QR-Zahlteil, Mahnungen, Zahlungsabgleich (camt), MWST, Umsatz und Bilanz |
| **Mitarbeitende** | Rollen Admin, Mitarbeiter, Lehrling; Zeiterfassung, Spesen, Abgleich im Team |

**Sicher nach Schweizer Art:** alles verschlüsselt (AES-GCM) auf den eigenen Geräten, eigene Codes des Teams, keine Hintertür, Abgleich von Gerät zu Gerät per QR-Code, Datei oder eigenem Webspace.

## Erster Start

1. App öffnen › **Neues Team gründen** (wer das tut, wird Admin).
2. **Codes erzeugen** und von Hand auf Papier notieren.
3. Firmenangaben unter **Admin › Bilanz & Firma › Firma** (Name, Adresse, MWST, IBAN).
4. Weitere Geräte: **Admin › Abgleich & Geräte › Neuer Mitarbeiter einrichten**.

> Es gibt keine Hintertür: Wer Admin-Passwort, Wiederherstellungscode und Codes verliert, kommt nicht mehr an die Daten. Regelmässig ein Backup erstellen (Admin › Daten & Archiv).

## 📁 Was liegt wo?

```
├── Davids-APP-2.9.3.apk / -Setup.exe   ← die Apps
├── anleitungen/     ← Readme.txt, Anleitung.txt und alle PDFs (Deutsch)
├── app-quellcode/   ← die App (www/index.html) und alles zum Bauen
├── bilder/          ← Logo
└── rechtliches/     ← Lizenzen der eingebauten fremden Bibliotheken
```

**Selbst bauen:** GitHub Actions bauen APK (`android.yml`, Capacitor) und Setup-EXE (`windows.yml`, Tauri) bei jedem Push. Neue Version: in `app-quellcode/www/index.html` oben `servicemappe-build`, `-version` und `-stand` anpassen, pushen. Eigene Ausgabe mit eigenem Signierschlüssel:

<details><summary>Schritte anzeigen</summary>

```bash
keytool -genkeypair -alias davidsapp -keyalg RSA -keysize 4096 -validity 10950 \
        -storetype PKCS12 -keystore release.p12 -dname "CN=Meine Ausgabe"
openssl pkcs12 -in release.p12 -nocerts -nodes -out privat.pem
cd app-quellcode
node scripts/schluessel-einsetzen.mjs www/index.html privat.pem
node scripts/signieren.mjs www/index.html privat.pem
```

GitHub-Secrets für signierte Builds: `ANDROID_KEYSTORE_BASE64` (`base64 -w0 release.p12`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`. Wer den Schlüssel wechselt, muss die App auf den Geräten neu installieren.
</details>

**Stichworte:** Firmensoftware, Software für neue Firmen, KMU, Auftragsverwaltung, Kundenservice, Reparaturverwaltung, Rechnungsprogramm, QR-Rechnung, Zeiterfassung, CRM, ERP, Schweiz, kostenlos, Open Source, offline, Android, Windows.

## Lizenz

**Kein Copyright.** Gemeinfrei ([The Unlicense](LICENSE)): frei nutzen, ändern, weitergeben und verkaufen, ohne Bedingung und ohne Gewähr. Ausgenommen sind die eingebetteten fremden Bibliotheken und Schriften mit ihren eigenen freien Lizenzen, siehe [rechtliches/THIRD_PARTY_NOTICES.md](rechtliches/THIRD_PARTY_NOTICES.md).

---

<a id="english"></a>

## 🇬🇧 English

> **100 % created with AI – with Claude AI by Anthropic.** That makes it easy to adapt: give `app-quellcode/www/index.html` to Claude together with your request («add a field for …») and you have your own version.

Customer service, sales, order management and business management including staff in one app, for small companies with customer service and sales. The whole app is **a single HTML file** and runs in the browser, on Android and on Windows. No subscription, no cloud: data stays encrypted on your own devices.

### Download

| File | For |
|---|---|
| **[Davids-APP-2.9.3.apk](Davids-APP-2.9.3.apk)** | Android phone or tablet (Android 7.0 or later) |
| **[Davids-APP-2.9.3-Setup.exe](Davids-APP-2.9.3-Setup.exe)** | Windows 10 and 11 (64-bit), no admin rights needed |

Click the file, then **Download** («Raw») on the right. Older versions and the app as an HTML file: **[Releases](../../releases)**. The guides and PDFs are in German.

### Languages and currency

**Device language and currency:** the language is chosen before the start screen and suggests the company currency; both can be changed under **Settings › Language and currency** or **Admin › Language & currency** (own tile at the top). The Swiss QR payment part exists only for CHF and EUR; with other currencies the invoice shows the IBAN. Existing documents keep their currency.

**Customer document language:** customer documents and emails are available in **German, English, French and Italian**: service reports, installation and workshop reports, information sheets, initial overviews, quotations, invoices with Swiss QR payment part, reminders, payment requests and the matching email texts.

How to choose the language:

1. **Per customer:** in the customer record under **Language of documents and emails** (Deutsch, English, Français, Italiano). It applies to all of that customer’s documents.
2. **Per order:** an order can use a different language («Wie Kunde» = as customer, or a fixed language).
3. **When sending:** the send dialog lets you switch the language of the email and PDF once more.

When importing customers (CSV), the app recognises the language from values such as `en`, `fr`, `it`.
The app’s own interface is currently in German; an interface language setting per device will follow.

**Edit texts before the PDF:** before a customer PDF is created, a **text mask** shows every text of the document, with anything that still looks German listed first. Anything can be changed by hand, for this document or for all documents of the same customer. The mask can be switched off per device under **Einstellungen** (settings).

### Who is it for?

Service and repair businesses, installation and fitting (electrical, multimedia, networks, building services), shops with sales and service, trades – and **new companies** that need free business software from day one.

### First start

1. Open the app › **Neues Team gründen** (create a new team; you become admin).
2. **Generate the team codes** and write them down on paper.
3. Enter company details under **Admin › Bilanz & Firma › Firma** (name, address, VAT, IBAN).
4. More devices: **Admin › Abgleich & Geräte › Neuer Mitarbeiter einrichten**.

> There is no back door: if you lose the admin password, recovery code and team codes, the data cannot be recovered. Make regular backups (Admin › Daten & Archiv).

### Licence

**No copyright.** Public domain ([The Unlicense](LICENSE)): use, change, share and sell freely, without conditions and without warranty. Embedded third-party libraries and fonts keep their own free licences, see [rechtliches/THIRD_PARTY_NOTICES.md](rechtliches/THIRD_PARTY_NOTICES.md).
