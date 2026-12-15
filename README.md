<p align="center"><img src="logo/logo-wort.png" alt="Servicemappe" width="520"></p>

# Servicemappe

Aufträge, Servicegänge und Rechnungen für kleine Service-, Montage- und Installationsbetriebe.
Die ganze App ist **eine einzige HTML-Datei**. Sie läuft im Browser, als Android-App und als Windows-App.
Es braucht kein Konto bei einem Anbieter und keinen Server: Die Daten liegen verschlüsselt auf euren Geräten.

<p align="center">
  <img src="docs/bilder/pc-heute.jpg" alt="Startseite am PC" width="640"><br>
  <img src="docs/bilder/handy-heute.jpg" alt="Startseite am Handy" width="200">
  <img src="docs/bilder/handy-auftrag.jpg" alt="Ein Auftrag" width="200">
  <img src="docs/bilder/handy-servicegang.jpg" alt="Ein Servicegang" width="200">
</p>

## Was die App kann

- **Kunden, Aufträge, Termine und Kalender**, mit Suche über Name, Telefon, Adresse, Auftrag, Gerät oder Datum.
- **Servicegänge mit digitalen Formularen**: Service-Auftrag, Servicerapport, Werkstattrapport sowie Installation und Übergabe.
  Der Kunde unterschreibt mit dem Finger; das Formular wird als PDF abgelegt, auf Deutsch oder Englisch.
- **Büro**: Aufwand, Kostenvoranschlag, Rechnung mit Schweizer QR-Zahlteil, Mahnungen, Zahlungsabgleich mit der Bankdatei (camt.053/054), MWST.
- **Team**: Rollen Admin, Mitarbeiter und Lehrling; Zeiterfassung, Spesen, Produktkatalog.
- **Mehrere Geräte**: Abgleich per QR-Code, per Datei oder automatisch über einen eigenen Webspace (`sync.php`, in der App herunterladen).
- **Sicherheit**: Alle Daten sind mit AES-GCM verschlüsselt. Neue Versionen installiert die App nur mit gültiger Unterschrift des Herausgebers.

## Herunterladen und starten

Unter **[Releases](../../releases)** liegen:

| Datei | Für |
|---|---|
| `Servicemappe-<Version>.apk` | Android: aufs Handy laden, öffnen, einmal «Installation aus dieser Quelle erlauben». |
| `Servicemappe-<Version>-Setup.exe` | Windows: installiert die App für den angemeldeten Benutzer, ohne Administratorrechte. Windows warnt beim ersten Start (nicht signiert): «Weitere Informationen» › «Trotzdem ausführen». |
| `Servicemappe_v<Build>_<Stand>.html` | PC: in Chrome oder Edge öffnen. Dieselbe App als Datei, auch für «Neue Version installieren». |

**Erster Start:**

1. App öffnen. Auf einem leeren Gerät erscheint «Gerät einrichten» › **Neues Team gründen**. Wer das tut, wird Admin.
2. Oben erscheint «Noch keine eigenen Codes» › **Jetzt erzeugen**: Generalschlüssel und Wiederherstellungsschlüssel von Hand auf Papier notieren.
3. Firmenangaben unter **Admin › Bilanz & Firma › Firma** eintragen (Name, Adresse, MWST, IBAN für die QR-Rechnung).
4. Weitere Geräte und Mitarbeitende: **Admin › Abgleich & Geräte › Neuer Mitarbeiter einrichten**.

Die ausführliche **[Anleitung (PDF)](docs/Anleitung.pdf)** steht auch in der App unter **Mehr › Anleitung zur App**.

> Es gibt keine Hintertür und keine Werkscodes. Wer Admin-Passwort, Wiederherstellungscode und die Codes des Teams verliert, kommt nicht mehr an die Daten. Darum regelmässig ein Backup erstellen (Admin › Daten & Archiv).

## Selbst bauen

Das Repository baut die Apps mit GitHub Actions bei jedem Push:

- `.github/workflows/android.yml` erzeugt die APK (Capacitor). Ohne Signierschlüssel entstehen eine Test-APK und eine unsignierte Release-APK, die sich von Hand mit `apksigner` signieren lässt.
- `.github/workflows/windows.yml` erzeugt die Setup-EXE (Tauri, NSIS).

Lokal geht es auch: `npm install`, dann `npm run android:vorbereiten` und das Projekt in Android Studio öffnen (`npm run android:oeffnen`).
Für Windows: `npx @tauri-apps/cli@^2 build`.

### Eigener Signierschlüssel

Die App nimmt Updates nur an, wenn sie mit dem Schlüssel unterschrieben sind, dessen öffentlicher Teil in `www/index.html` steht.
Wer eine eigene Ausgabe herausgibt (zum Beispiel als Fork), braucht deshalb einen eigenen Schlüssel:

```bash
# Schlüssel erzeugen (RSA, 4096 Bit) – gut aufbewahren, nie ins Repository
keytool -genkeypair -alias servicemappe -keyalg RSA -keysize 4096 -validity 10950 \
        -storetype PKCS12 -keystore release.p12 -dname "CN=Meine Ausgabe"
openssl pkcs12 -in release.p12 -nocerts -nodes -out privat.pem

# Öffentlichen Schlüssel in die App setzen und die Datei unterschreiben
node scripts/schluessel-einsetzen.mjs www/index.html privat.pem
node scripts/signieren.mjs www/index.html privat.pem
```

Für signierte APKs und das Unterschreiben in GitHub Actions unter **Settings › Secrets and variables › Actions** drei Secrets anlegen:

| Secret | Inhalt |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 release.p12` |
| `ANDROID_KEYSTORE_PASSWORD` | Passwort des Schlüssels |
| `ANDROID_KEY_ALIAS` | `servicemappe` (oder der gewählte Alias) |

Wichtig: Wer den Schlüssel wechselt, muss die App auf den Geräten neu installieren; alte Installationen nehmen Updates mit einem anderen Schlüssel nicht an.

### Neue Version herausgeben

1. In `www/index.html` oben `servicemappe-build` um 1 erhöhen, `servicemappe-version` und `servicemappe-stand` anpassen.
2. Unterschreiben: `node scripts/signieren.mjs www/index.html privat.pem` (oder die Secrets erledigen das im Build).
3. Pushen. Die Workflows legen APK, EXE und die HTML-Datei als Release ab. Die Geräte bekommen die neue Version mit dem Abgleich und fragen «Zulassen?».

## Technisches in Kürze

- **Alles in einer Datei**: `www/index.html` enthält Oberfläche, Logik, Schriften und Bibliotheken. Kein Build-Schritt für die App selbst.
- **Speicher**: IndexedDB im Browser bzw. im geschützten App-Speicher; verschlüsselt mit einem zufälligen Teamschlüssel.
- **Abgleich ohne Server**: verschlüsselte Datei oder QR-Codes. Optional ein eigener Webspace mit PHP (`sync.php`); der Server sieht nur verschlüsselte Pakete.
- **Zeitsperre**: In dieser Ausgabe ausgeschaltet; die App löscht nie von selbst Daten. Wer sie will, setzt pro Gerät den Speicherwert `servicemappe.lzWin` auf 7, 14, 30 oder 60 Tage. Dann löscht ein Gerät seine Schlüssel, wenn es so lange nicht mit einem Admin-Gerät abgeglichen wurde.

## Lizenz

Freie Software unter der [MIT-Lizenz](LICENSE). Nutzen, anpassen und weitergeben ist erlaubt, auch gewerblich, ohne Gewähr.
Die eingebetteten Bibliotheken und Schriften stehen unter ihren eigenen Lizenzen, siehe [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
