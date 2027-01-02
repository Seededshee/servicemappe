# Datenschutzerklärung

[English below](#privacy-policy) · gilt für David’s APP auf Android, Windows, Mac und im Browser · Stand: 1. Januar 2027

**Kurz gesagt:** Kein Konto beim Herausgeber, keine Cloud des Herausgebers, keine Werbung. Der Herausgeber führt keine Statistik. Was du eingibst, liegt verschlüsselt auf deinen eigenen Geräten. Der Herausgeber bekommt nichts und kann nichts davon sehen.

## Was die App speichert
Deine Eingaben: Kunden, Aufträge, Termine, Rechnungen, Belege, E-Mails, Zeiten und Fotos. Sie liegen verschlüsselt (AES-GCM) auf deinem Gerät. Den Schlüssel hast nur du: dein Passwort und dein Wiederherstellungscode. Auch Backup-Dateien und die Unterhaltungen im Messenger Briefanger sind verschlüsselt. Auf Android, Windows und Mac führt die App in ihrem eigenen Ordner eine zweite, ebenso verschlüsselte Kopie, falls das System die Daten bei fast vollem Speicher löscht.

Wer ohne die App eingeladen ist, nutzt Briefanger als Seite im Browser. Mit einem Passwort liegen die Unterhaltungen auch dort verschlüsselt; ohne Passwort schützt sie nur die Bildschirmsperre des Geräts.

Nutzt du Briefanger auf mehreren eigenen Geräten, tauschen sie den Verlauf verschlüsselt über deinen Webspace aus. Ein neues Gerät kommt nur mit deinem Passwort dazu.

Meldest du in Briefanger eine Nachricht oder eine Person, bekommt der Admin deiner Firma die Meldung mit deinem Namen, verschlüsselt wie jede andere Nachricht. Wer ohne die App dabei ist, meldet an die Person, die ihn eingeladen hat.

## Wann die App ins Internet geht
Von sich aus sendet die App nichts an den Herausgeber. Verbindungen entstehen nur für Funktionen, die du einschaltest oder antippst:

| Funktion | Wohin | Was übertragen wird |
|---|---|---|
| Abgleich zwischen Geräten, automatisches Backup auf den Webspace, Messenger Briefanger, Webseite und Shop | zu deinem eigenen Webspace (Datei «sync.php») | nur verschlüsselte Pakete; auch dein Webhoster kann sie nicht lesen |
| E-Mail | zu deinem E-Mail-Anbieter | deine E-Mails und die Anmeldung, über eine verschlüsselte Verbindung; schaltest du das automatische Backup per E-Mail ein, verschlüsselte Backup-Dateien an deine eigene Adresse |
| Abgleich über ein E-Mail-Postfach, falls du ihn einrichtest | zum E-Mail-Anbieter dieses Postfachs | nur verschlüsselte Pakete; der Anbieter kann sie nicht lesen und sieht, wie bei jeder E-Mail, nur Adresse, Zeit und Grösse |
| Übersetzer für eigene Texte (nur Android-App, wenn du «Übersetzen» antippst) | zu Google: ML Kit lädt einmal das Sprachpaket und übersetzt danach auf dem Gerät | dein Text bleibt auf dem Gerät. Google bekommt technische Angaben zur Diagnose und Nutzung: Gerät, Android-Version, App-Version, gewählte Sprachen, Tempo, Fehler und eine zufällige Nummer dieser Installation |
| Server-Suche beim Einrichten der E-Mail | zu deinem E-Mail-Anbieter (Adresse); zu autoconfig.thunderbird.net (Mozilla) und dns.quad9.net (Quad9) | dort nur der Teil nach dem @ |
| Tageskurse: Währungsrechner, Belege und Konten in anderer Währung, Krypto | mit eigenem Server zu deinem Webspace; er fragt beim Bundesamt für Zoll, bei der Europäischen Zentralbank, bei Coinbase oder CoinGecko nach. Ohne eigenen Server zu api.frankfurter.dev (ohne Krypto) | nur die zwei Währungen und der Tag, nie ein Betrag |
| KI für Quittungen (von Haus aus ausgeschaltet) | zu deinem eigenen Rechner oder zum Anbieter, den du einträgst, z. B. Anthropic oder OpenAI | das Bild oder der Text des Belegs; es gelten die Regeln dieses Anbieters |
| Karte, Telefon, Mail-App, Downloads | öffnet die passende App oder den Browser, z. B. Google Maps oder GitHub | was für den Aufruf nötig ist, etwa die Adresse des Kunden |

Wie bei jeder Internetverbindung sieht die Gegenstelle dabei die IP-Adresse.

## Kamera, Mikrofon, Dateien
Die Kamera nur für Fotos, QR-Codes und Videos im Messenger, das Mikrofon nur für Sprachnachrichten und Videos. Dateien liest die App nur, wenn du sie auswählst. Den Text auf fotografierten Belegen erkennt sie auf deinem Gerät; kein Bild geht dafür hinaus.

Was du aus einer anderen App teilst oder aus der Zwischenablage einfügst, liest sie erst, wenn du es dort antippst.

## Fingerabdruck und PIN
Schaltest du das schnelle Entsperren ein, prüft das Handy Fingerabdruck, Gesicht oder Bildschirmsperre selbst und meldet der App nur «ja» oder «nein». Die App bekommt den Fingerabdruck nie. Der PIN wird nicht gespeichert, nur ein daraus berechneter, verschlüsselter Schlüssel auf deinem Gerät.

## Geräte im Team
Gleichst du mit anderen Geräten ab, meldet jedes Gerät seinen Namen, die zuletzt angemeldete Person, die Version der App und den Zeitpunkt des Abgleichs, verschlüsselt wie alles andere. Der Admin deiner Firma sieht das unter Admin › Abgleich & Geräte und kann das Gerät dort sperren oder die Firma auf der Anmeldeseite ausblenden. Einen Standort meldet das Gerät nicht, und auch nicht, ob es dort noch andere Firmen gibt.

Arbeitszeiten mit Bemerkungen, Extrastunden, Pikett und Spesen aus dem Team sieht der Admin deiner Firma. Gibt es eine Teamleitung, sieht und genehmigt sie Zeiten und Extrastunden, aber keine Löhne und keine Konten.

Bankkonten und ihre Stände sieht nur der Admin. Gibt er einer Person ein Konto frei, bekommt ihr Gerät davon den Namen, die IBAN und den letzten Stand, sonst nichts aus der Buchhaltung.

## Löschen und mitnehmen
Einträge löschst du in der App; Kundendaten lassen sich als Liste oder ZIP ausgeben. Fotos und Dateien zu gelöschten Einträgen liegen noch etwa zwei Monate verschlüsselt auf dem Gerät, dann entfernt sie die App ganz. Wird die App entfernt oder das Gerät in der App zurückgesetzt, sind die Daten auf diesem Gerät weg, auch die zweite Kopie. Darum vorher ein Backup machen.

## Daten deiner Kunden
Für die Angaben über deine Kunden und Mitarbeitenden ist deine Firma verantwortlich, wie bei einer Kartei auf Papier. Der Herausgeber der App verarbeitet sie nicht.

## Kinder
Die App ist für Firmen gemacht und richtet sich nicht an Kinder.

## Herausgeber und Fragen
D.F.R.E., Schweiz. Fragen: [github.com/Seededshee/servicemappe/issues](https://github.com/Seededshee/servicemappe/issues) (öffentlich, bitte keine Kundendaten hineinschreiben). Der ganze Quellcode liegt offen im selben Repository. Ändert sich etwas an diesen Angaben, steht es hier, mit neuem Datum.

---

<a id="privacy"></a>
# Privacy policy

Applies to David’s APP on Android, Windows, Mac and in the browser · as of 1 January 2027

**In short:** no account with the publisher, no cloud run by the publisher, no advertising. The publisher keeps no statistics. What you enter is stored encrypted on your own devices. The publisher receives nothing and cannot see any of it.

## What the app stores
What you enter: customers, orders, appointments, invoices, receipts, emails, working hours and photos. It is stored encrypted (AES-GCM) on your device. Only you hold the key: your password and your recovery code. Backup files and the conversations in the messenger Briefanger are encrypted too. On Android, Windows and Mac the app keeps a second copy, encrypted in the same way, in its own folder in case the system deletes the data when the storage is almost full.

People invited without the app use Briefanger as a page in the browser. With a password, the conversations are kept encrypted there too; without one, only the device’s screen lock protects them.

If you use Briefanger on several devices of your own, they exchange the history encrypted through your web space. A new device can only be added with your password.

If you report a message or a person in Briefanger, your company’s admin receives the report with your name, encrypted like any other message. People without the app report to the person who invited them.

## When the app uses the internet
The app never sends anything to the publisher on its own. Connections are made only for functions you switch on or tap:

| Function | Where to | What is sent |
|---|---|---|
| Sync between devices, automatic backup to the web space, messenger Briefanger, website and shop | your own web space (the file “sync.php”) | encrypted packages only; your hosting provider cannot read them either |
| Email | your email provider | your emails and login, over an encrypted connection; if you switch on the automatic backup by email, encrypted backup files to your own address |
| Sync through an email mailbox, if you set it up | the email provider of that mailbox | encrypted packages only; the provider cannot read them and sees, as with any email, only address, time and size |
| Translator for your own texts (Android app only, when you tap “Translate”) | Google: ML Kit downloads the language pack once and then translates on the device | your text stays on the device. Google receives technical data for diagnostics and usage: device, Android version, app version, chosen languages, speed, errors and a random number for this installation |
| Looking up the servers when you set up email | your email provider (address); autoconfig.thunderbird.net (Mozilla) and dns.quad9.net (Quad9) | there only the part after the @ |
| Daily rates: currency converter, receipts and accounts in another currency, crypto | with your own server to your web space; it asks the Swiss customs office, the European Central Bank, Coinbase or CoinGecko. Without your own server to api.frankfurter.dev (no crypto) | only the two currencies and the day, never an amount |
| AI for receipts (switched off by default) | your own computer or the provider you enter, e.g. Anthropic or OpenAI | the picture or text of the receipt; that provider’s rules apply |
| Map, phone, mail app, downloads | opens the matching app or the browser, e.g. Google Maps or GitHub | what the call needs, such as the customer’s address |

As with any internet connection, the other side sees the IP address.

## Camera, microphone, files
The camera is used only for photos, QR codes and videos in the messenger, the microphone only for voice messages and videos. The app reads files only when you select them. It recognises the text on photographed receipts on your device; no picture is sent anywhere for this.

What you share from another app or paste from the clipboard is read only when you tap it there.

## Fingerprint and PIN
If you switch on quick unlock, the phone itself checks the fingerprint, face or screen lock and only tells the app “yes” or “no”. The app never receives the fingerprint. The PIN is not stored, only an encrypted key derived from it, on your device.

## Devices in the team
When you sync with other devices, each device reports its name, the person last signed in, the version of the app and the time of the sync, encrypted like everything else. Your company’s admin sees this under Admin › Sync & devices and can lock the device there or hide the company on its sign-in page. The device does not report a location, nor whether other companies are set up on it.

Your company’s admin sees the team’s working hours with remarks, overtime, on-call duty and expenses. If there is a team lead, they see and approve hours and overtime, but no wages and no accounts.

Only the admin sees bank accounts and their balances. If the admin releases an account to a person, that person’s device receives its name, IBAN and latest balance, and nothing else from the accounts.

## Deleting and taking data with you
You delete entries in the app; customer data can be exported as a list or ZIP file. Photos and files of deleted entries stay on the device, encrypted, for about two more months; then the app removes them completely. If the app is removed, or the device is reset in the app, the data on that device is gone, including the second copy, so make a backup first.

## Your customers’ data
Your company is responsible for the data about its customers and staff, as with a paper file. The publisher of the app does not process it.

## Children
The app is made for companies and is not aimed at children.

## Publisher and questions
D.F.R.E., Switzerland. Questions: [github.com/Seededshee/servicemappe/issues](https://github.com/Seededshee/servicemappe/issues) (public, please do not post customer data). The complete source code is open in the same repository. If anything here changes, this page will say so, with a new date.
