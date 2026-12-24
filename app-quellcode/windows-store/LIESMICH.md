# David’s APP im Microsoft Store

Alles, was es für den Store braucht: das Paket (MSIX), die Bilder und die Texte. Der Store kostet nichts, unterschreibt das Paket selbst und hält die App bei allen aktuell. *Everything needed for the Microsoft Store: package, pictures and texts.*

| Datei | Wofür |
|---|---|
| `angaben.json` | drei Werte aus dem Partner Center (Schritt 3) |
| `AppxManifest.xml`, `Bilder/` | Vorlage und Kacheln des Pakets |
| `paket.ps1` | schnürt das Paket |
| `pruefen.ps1`, `bedienen.mjs` | installieren es auf einem frischen Windows und bedienen die App darin |
| `zertifizierung.ps1` | lässt das Prüfprogramm von Microsoft darüberlaufen |
| `bilder.py` | macht die sechs Bilder für den Eintrag, in vier Sprachen, mit einer erfundenen Firma |
| `texte/` | Beschreibung, Neuigkeiten, Suchbegriffe, Bildunterschriften auf Deutsch, Englisch, Französisch und Italienisch, dazu die Hinweise für die Prüfer |

## Einmal am Anfang

1. **Konto:** [storedeveloper.microsoft.com](https://storedeveloper.microsoft.com) › «Get started for free» › «Individual developer». Anmelden mit einem persönlichen Microsoft-Konto; Ausweis und ein Selfie mit dem Handy.
2. **Name reservieren:** Partner Center › Apps und Spiele › «Neues Produkt» › «MSIX- oder PWA-App» › Name eingeben (David’s APP) › «Verfügbarkeit prüfen» › «Produktnamen reservieren». Der Name bleibt drei Monate reserviert.
3. **Produktidentität:** Im neuen Produkt die Seite «Produktidentität» öffnen und drei Werte nach `angaben.json` übernehmen: *Package/Identity/Name*, *Package/Identity/Publisher* und *PublisherDisplayName*. Steht der Name dort mit einem anderen Apostroph, auch `anzeigename` anpassen.

## Bei jeder Version

1. **Paket bauen:** GitHub › Actions › «Paket für den Microsoft Store» › «Run workflow». Nach etwa 30 Minuten liegt es unter [Releases](https://github.com/Seededshee/servicemappe/releases) als Entwurf «Paket für den Microsoft Store» (nur für dich sichtbar). Der Lauf installiert das Paket, bedient die App und prüft sie mit dem Programm von Microsoft. Daneben liegt `Store-Bilder-und-Texte.zip`: vier Ordner (Deutsch, Englisch, Französisch, Italienisch) mit je sechs Bildern und dem Text.
2. **Einreichen:** Partner Center › David’s APP › «Übermittlung starten» (beim zweiten Mal «Aktualisieren»):

| Seite | Was hinein kommt |
|---|---|
| Preise und Verfügbarkeit | alle Märkte, kostenlos |
| Eigenschaften | Kategorie «Business», Unterkategorie «CRM». Datenschutz: `https://github.com/Seededshee/servicemappe/blob/main/infos/DATENSCHUTZ.md`. Webseite: `https://github.com/Seededshee/servicemappe`. Support: `https://github.com/Seededshee/servicemappe/issues` |
| Altersfreigaben | App-Art «Produktivität, Kommunikation oder anderes». Gewalt, Glücksspiel, Käufe digitaler Güter, Standort: nein. «Können Nutzer miteinander kommunizieren?»: ja (E-Mail und Messenger im eigenen Team) |
| Pakete | die Datei `Davids-APP-…-Store.msix` |
| Store-Einträge | Texte und Bilder aus der ZIP-Datei, pro Sprache ein Ordner |
| Übermittlungsoptionen | «Notes for certification» aus `texte/en.md`; zu *runFullTrust* der Satz unten |

3. **«Zur Zertifizierung übermitteln».** Die Prüfung dauert bis zu drei Arbeitstage.

Zu **runFullTrust** fragt der Store nach dem Grund: *“This is a packaged Win32 desktop app (Tauri with Microsoft Edge WebView2). It needs runFullTrust to run as a normal desktop process, to save PDF documents and backups to folders the user chooses, and to connect to the user’s own mail server.”*

## Gut zu wissen

- Die Version aus dem Store und die aus der Setup-Datei sind zwei getrennte Apps mit eigenen Daten (eigene Kennung `io.github.seededshee.servicemappe.store`). Umziehen mit einem Backup.
- Wird die App aus dem Store entfernt, löscht Windows auch ihre Daten. Vorher ein Backup machen.
- Das Prüfprogramm von Microsoft meldet «PASS». Ein freiwilliger Punkt bleibt offen («Blocked executables»): Er zählt nur für Windows im S-Modus und findet kurze Buchstabenfolgen wie «cmd» zufällig in den gepackten Daten.
- Aus dem Store installiert, nimmt die App keine neue Version über den Abgleich oder aus einer Datei an; sie kommt dort nur aus dem Store.
- Regel 10.8.3 des Stores: Private Konten dürfen keine App einreichen, die Finanzangaben *verlangt*. Hier sind IBAN, MWST-Nummer, Zahlungslink und KI-Schlüssel freiwillig; so steht es in den Hinweisen für die Prüfer.
