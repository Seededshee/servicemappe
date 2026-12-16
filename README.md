<p align="center"><img src="bilder/logo/logo-wort.png" alt="David’s APP" width="520"></p>

# David’s APP

> **100 % mit KI erstellt – mit Claude AI von Anthropic.**
> Die ganze App wurde vollständig mit Claude AI generiert. Darum lässt sie sich einfach an die eigenen Bedürfnisse und Anforderungen anpassen: Die Datei `app-quellcode/www/index.html` zusammen mit dem gewünschten Wunsch an Claude geben («füge ein Feld für … hinzu», «passe das Formular für unseren Betrieb an») – fertig ist die eigene Version.

> 📘 **Erklär-PDFs:** [Was die App alles kann](anleitungen/Davids-APP_Was-die-App-kann.pdf) (alle Funktionen und Inhaber-Funktionen, mit Bildern) · [Sicherheit, Codes und Beispiele](anleitungen/Davids-APP_Sicherheit-Codes-Beispiele.pdf) · [Praxis-Guide für Mitarbeitende](anleitungen/Davids-APP_Praxis-Guide.pdf) (erster Tag, Servicegang, Kostenvoranschlag, Verkauf, Reminder, Spesen – an einer Beispielfirma)

Kundenservice, Verkauf, Auftragserfassung und Firmenmanagement inklusive Mitarbeitende in einer App: für alle kleinen Firmen mit Kundenservice und Verkauf.
Die ganze App ist **eine einzige HTML-Datei**. Sie läuft im Browser, als Android-App und als Windows-App.

## ⬇️ Herunterladen

| Datei | Für |
|---|---|
| **[Davids-APP-2.2.apk](Davids-APP-2.2.apk)** | Android-Handy oder -Tablet (ab Android 7.0) |
| **[Davids-APP-2.2-Setup.exe](Davids-APP-2.2-Setup.exe)** | Windows 10 und 11 (64 Bit), ohne Administratorrechte |

Die Datei antippen bzw. anklicken und rechts auf **Download** («Raw») gehen. Ältere Versionen und die App als HTML-Datei liegen unter **[Releases](../../releases)**.

## 📁 Was liegt wo?

```
servicemappe/
├── README.md                    ← diese Seite
├── Davids-APP-2.2.apk           ← Android-App
├── Davids-APP-2.2-Setup.exe     ← Windows-App
├── LICENSE                      ← gemeinfrei (The Unlicense)
├── anleitungen/                 ← Readme.txt, Anleitung.txt und alle PDFs
├── app-quellcode/               ← die App selbst (www/index.html) und alles zum Bauen
├── bilder/                      ← Logo und Symbole
└── rechtliches/                 ← Lizenzen der eingebauten fremden Bibliotheken
```

## Für wen ist die App?

Für **alle kleinen und mittleren Firmen, die Kundenservice und Verkauf haben** und ihren Betrieb an einem Ort führen wollen, statt mit Papier, Excel und mehreren Programmen:

- **Service- und Reparaturbetriebe**: Elektronik, Haushaltgeräte, Unterhaltungselektronik, Velo und E-Bike, Werkstätten.
- **Installation und Montage**: Elektro, Sanitär, Heizung, Multimedia, Netzwerk, Haustechnik, Smart Home.
- **Fachgeschäfte mit Laden und Service**: Verkauf, Bestellung, Reparaturannahme und Kundendienst in einem.
- **Handwerk und Dienstleister** mit Einsätzen beim Kunden und Rechnung danach.

Was die App dabei abdeckt:

| Bereich | Was die App macht |
|---|---|
| **Kundenservice** | Kundenkartei, Anfragen, Reparaturannahme, Servicegänge mit digitalem Formular und Unterschrift, Pendenzen (Rückruf, Support, Reklamation), Garantie und Kulanz |
| **Verkauf** | Laden-Erfassung, Bestellungen, Erste Übersicht und Kostenvoranschlag, Produktkatalog, Material und Geräte pro Auftrag |
| **Auftragserfassung** | Ein Auftrag pro Anliegen, mit Status, Terminen, Kalender, Geräten, Dokumenten und Verlauf; Erfassen auch aus Foto oder Datei |
| **Firmenmanagement** | Rechnungen mit QR-Zahlteil, Mahnungen, Zahlungsabgleich (camt), MWST, Umsatz und Bilanz, Preise und Stundenansätze |
| **Mitarbeitende** | Rollen Admin, Mitarbeiter, Lehrling; Zeiterfassung, Spesen, eigene Geräte pro Person, Abgleich im Team |

Gedacht für kleine Betriebe, vom Einmannbetrieb bis zum Team, die ihre Daten selbst behalten wollen: ohne Abo, ohne Cloud-Anbieter, auf PC und Handy.

### Ideal für neue Firmen

Wer eine Firma gründet, braucht vom ersten Tag an Kundenkartei, Aufträge, Rechnungen und bald auch Mitarbeitende. David’s APP ist dafür eine **kostenlose Firmensoftware zum Start**: sofort installiert, ohne Abo, ohne Vertrag, ohne IT-Abteilung. Sie wächst mit, vom Einmannbetrieb bis zum Team.

**Stichworte:** Firmensoftware, Unternehmenssoftware, Software für neue Firmen, Startup, Firmengründung, KMU, Kleinbetrieb, Auftragsverwaltung, Auftragserfassung, Kundenservice, Kundendienst, Serviceverwaltung, Reparaturverwaltung, Verkauf, Rechnungsprogramm, QR-Rechnung, Mitarbeiterverwaltung, Zeiterfassung, CRM, ERP, Schweiz, kostenlos, Open Source, Public Domain, offline, Android, Windows.

## Ein Schweizer Modell

Die App ist bewusst nach einem Schweizer Verständnis von Datenhoheit und Diskretion gebaut:

- **Die Daten bleiben bei euch.** Alles liegt verschlüsselt auf euren eigenen Geräten (AES-GCM). Es braucht kein Konto bei einem Anbieter und keinen Server. Abgleichen könnt ihr von Gerät zu Gerät per QR-Code oder Datei, oder über einen eigenen Webspace.
- **Ihr haltet die Schlüssel.** General-, Wiederherstellungs- und Geräteschlüssel erzeugt jedes Team selbst; niemand sonst hat einen Nachschlüssel. Es gibt keine Hintertür und keine Werkscodes.
- **Für den Schweizer Alltag gemacht.** QR-Rechnung mit Schweizer QR-IBAN, Beträge in CHF, Zahlungsabgleich mit der Bankdatei (camt.053/054), MWST, Deutsch und Englisch.

## Was die App kann

- **Kunden, Aufträge, Termine und Kalender**, mit Suche über Name, Telefon, Adresse, Auftrag, Gerät oder Datum.
- **Servicegänge mit digitalen Formularen**: Service-Auftrag, Servicerapport, Werkstattrapport sowie Installation und Übergabe. Der Kunde unterschreibt mit dem Finger; das Formular wird als PDF abgelegt, auf Deutsch oder Englisch.
- **Büro**: Aufwand, Kostenvoranschlag, Rechnung mit QR-Zahlteil, Mahnungen, Zahlungsabgleich, MWST.
- **Team**: Rollen Admin, Mitarbeiter und Lehrling; Zeiterfassung, Spesen, Produktkatalog.
- **Mehrere Geräte**: Abgleich per QR-Code, per Datei oder automatisch über einen eigenen Webspace (`sync.php`, in der App herunterladen).
- **Sicherheitskonzept**: eigene Codes des Teams (General-, Wiederherstellungs-, Geräteschlüssel), ein Löschcode zum Zurücksetzen eines Geräts, Schein-Codes für den Fall einer erzwungenen Eingabe und eine optionale Geräte-Zeitsperre. Alles selbst erzeugt, nichts ab Werk.

## Herunterladen und starten

Unter **[Releases](../../releases)** liegen:

| Datei | Für |
|---|---|
| `Davids-APP-<Version>.apk` | Android: aufs Handy laden, öffnen, einmal «Installation aus dieser Quelle erlauben». |
| `Davids-APP-<Version>-Setup.exe` | Windows: installiert die App für den angemeldeten Benutzer, ohne Administratorrechte. Windows warnt beim ersten Start (nicht signiert): «Weitere Informationen» › «Trotzdem ausführen». |
| `Davids-APP_v<Build>_<Stand>.html` | PC: in Chrome oder Edge öffnen. Dieselbe App als Datei, auch für «Neue Version installieren». |

**Erster Start:**

1. App öffnen. Auf einem leeren Gerät erscheint «Gerät einrichten» › **Neues Team gründen**. Wer das tut, wird Admin.
2. Oben erscheint «Noch keine eigenen Codes» › **Jetzt erzeugen**: die Codes des Teams von Hand auf Papier notieren.
3. Firmenangaben unter **Admin › Bilanz & Firma › Firma** eintragen (Name, Adresse, MWST, IBAN für die QR-Rechnung).
4. Weitere Geräte und Mitarbeitende: **Admin › Abgleich & Geräte › Neuer Mitarbeiter einrichten**.

Die ausführliche **[Anleitung (PDF)](anleitungen/Anleitung.pdf)** steht auch in der App unter **Mehr › Anleitung zur App**.

> Es gibt keine Hintertür. Wer Admin-Passwort, Wiederherstellungscode und die Codes des Teams verliert, kommt nicht mehr an die Daten. Darum regelmässig ein Backup erstellen (Admin › Daten & Archiv).

## Selbst bauen

Das Repository baut die Apps mit GitHub Actions bei jedem Push:

- `.github/workflows/android.yml` erzeugt die APK (Capacitor). Ohne Signierschlüssel entstehen eine Test-APK und eine unsignierte Release-APK, die sich von Hand mit `apksigner` signieren lässt.
- `.github/workflows/windows.yml` erzeugt die Setup-EXE (Tauri, NSIS).

Lokal geht es auch, im Ordner `app-quellcode`: `npm install`, dann `npm run android:vorbereiten` und das Projekt in Android Studio öffnen (`npm run android:oeffnen`). Für Windows: `npx @tauri-apps/cli@^2 build`.

### Eigener Signierschlüssel

Die App nimmt Updates nur an, wenn sie mit dem Schlüssel unterschrieben sind, dessen öffentlicher Teil in `app-quellcode/www/index.html` steht. Wer eine eigene Ausgabe herausgibt (zum Beispiel als Fork), braucht deshalb einen eigenen Schlüssel:

```bash
# Schlüssel erzeugen (RSA, 4096 Bit) – gut aufbewahren, nie ins Repository
keytool -genkeypair -alias davidsapp -keyalg RSA -keysize 4096 -validity 10950 \
        -storetype PKCS12 -keystore release.p12 -dname "CN=Meine Ausgabe"
openssl pkcs12 -in release.p12 -nocerts -nodes -out privat.pem

# Öffentlichen Schlüssel in die App setzen und die Datei unterschreiben
cd app-quellcode
node scripts/schluessel-einsetzen.mjs www/index.html privat.pem
node scripts/signieren.mjs www/index.html privat.pem
```

Für signierte APKs und das Unterschreiben in GitHub Actions unter **Settings › Secrets and variables › Actions** drei Secrets anlegen:

| Secret | Inhalt |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 release.p12` |
| `ANDROID_KEYSTORE_PASSWORD` | Passwort des Schlüssels |
| `ANDROID_KEY_ALIAS` | `davidsapp` (oder der gewählte Alias) |

Wichtig: Wer den Schlüssel wechselt, muss die App auf den Geräten neu installieren; alte Installationen nehmen Updates mit einem anderen Schlüssel nicht an.

### Neue Version herausgeben

1. In `app-quellcode/www/index.html` oben `servicemappe-build` um 1 erhöhen, `servicemappe-version` und `servicemappe-stand` anpassen. (Diese internen Kennungen heissen aus der Entstehungsgeschichte noch `servicemappe-*`; sie sind für Nutzer unsichtbar.)
2. Unterschreiben: `node scripts/signieren.mjs www/index.html privat.pem` (oder die Secrets erledigen das im Build).
3. Pushen. Die Workflows legen APK, EXE und die HTML-Datei als Release ab. Die Geräte bekommen die neue Version mit dem Abgleich und fragen «Zulassen?».

## Technisches in Kürze

- **Alles in einer Datei**: `app-quellcode/www/index.html` enthält Oberfläche, Logik, Schriften und Bibliotheken. Kein Build-Schritt für die App selbst.
- **Speicher**: IndexedDB im Browser bzw. im geschützten App-Speicher; verschlüsselt mit einem zufälligen Teamschlüssel.
- **Abgleich ohne Server**: verschlüsselte Datei oder QR-Codes. Optional ein eigener Webspace mit PHP (`sync.php`); der Server sieht nur verschlüsselte Pakete.
- **Zeitsperre**: standardmässig aus; die App löscht nie von selbst Daten. Wer sie will, setzt pro Gerät den Speicherwert `servicemappe.lzWin` auf 7, 14, 30 oder 60 Tage.

## Lizenz

**Kein Copyright.** Die App ist gemeinfrei (Public Domain, [The Unlicense](LICENSE)): Jeder darf sie ohne Bedingung nutzen, kopieren, ändern, weitergeben und verkaufen, auch gewerblich und ohne Namensnennung. Ohne Gewähr.

Ausgenommen sind nur die eingebetteten fremden Bibliotheken und Schriften; sie stehen unter ihren eigenen freien Lizenzen, siehe [rechtliches/THIRD_PARTY_NOTICES.md](rechtliches/THIRD_PARTY_NOTICES.md).

Zum Einstieg: [Readme.txt](anleitungen/Readme.txt) (kurz) und [Anleitung.txt](anleitungen/Anleitung.txt) (ausführlich).
