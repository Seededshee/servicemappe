# David’s APP im Google Play Store

Google nimmt keine APK an, sondern ein **Android App Bundle (.aab)**. Der Ablauf «Datei für Google Play bauen» (`.github/workflows/google-play.yml`) erstellt es: GitHub › Actions › Ablauf wählen › «Run workflow». Die Datei `Davids-APP-<Version>.aab` liegt danach als Entwurf unter «Releases»; den Entwurf sieht nur der Besitzer. Er läuft nur von Hand und veröffentlicht nichts.

## Was an dieser Version anders ist

- Neue Versionen kommen aus dem Play Store. Über den Abgleich oder aus einer Datei nimmt sie darum keine an.
- Das Symbol trägt nur «Your Business now». Google erlaubt in Titel und Symbol keine Werbewörter wie «New» oder «Free».
- Alles andere ist gleich wie in der APK.

## Einmal einrichten (play.google.com/console)

1. **Konto fertig bestätigen:** Identität, Telefonnummer, Android-Gerät (echtes Handy ab Android 10, nicht gerootet, mit demselben Konto in der App «Play Console»).
2. **Paketname registrieren:** `io.github.seededshee.servicemappe` ist auf Handys schon bekannt, weil es die App als APK gibt. Konto verwalten › Identitätsbestätigung für Android-Entwickler › Paketname registrieren › Schlüssel hinzufügen, dort den SHA-256-Fingerabdruck des eigenen Schlüssels einfügen (beginnt mit `F2:3F:1E:3E`, ohne leere Zeile davor). Google prüft das in wenigen Minuten. Nur falls Google danach «APK hochladen» verlangt: die angezeigte Kennung kopieren, den Ablauf «Datei für Google Play bauen» mit `nachweis` und dieser Kennung starten und die kleine Datei `Nachweis-fuer-Google.apk` hochladen.
3. **App erstellen:** Name «David’s APP: Aufträge & Büro», Standardsprache Deutsch, App (kein Spiel), kostenlos.
4. **Signatur:** Beim ersten Release, noch vor dem Hochladen, den App-Signaturschlüssel ändern und den bisherigen hinterlegen. Nur dann lässt sich die Play-Version über eine schon installierte APK legen, ohne dass Daten verloren gehen. Dazu den öffentlichen Schlüssel aus der Play Console herunterladen (`encryption_public_key.pem`), den Ablauf «Datei für Google Play bauen» mit `schluessel` und dem Inhalt dieser Datei starten und `Schluessel-fuer-Google.zip` hochladen. Die Datei kann nur Google öffnen.
5. **App-Inhalte ausfüllen:** Angaben unten.
6. **Store-Eintrag:** Texte aus `texte/`, Bilder aus `bilder/`.
7. **Geschlossener Test:** Neue private Konten brauchen mindestens 12 Testpersonen, die 14 Tage am Stück angemeldet bleiben. Erst danach lässt sich die Freigabe für alle beantragen.

## Angaben für «App-Inhalte»

| Frage | Vorschlag |
|---|---|
| Datenschutzerklärung | https://github.com/Seededshee/servicemappe/blob/main/infos/DATENSCHUTZ.md |
| Zugriff auf die App | Kein Konto nötig. Beim ersten Start «Neu anfangen» wählen, ein eigenes Passwort setzen; «Ausprobieren» lädt Beispieldaten. |
| Werbung | Nein |
| Zielgruppe | 18 Jahre und älter |
| Einstufung des Inhalts | Dienstprogramm, Produktivität; alle Fragen mit Nein |
| Datensicherheit | Daten werden erhoben: ja, aber nur durch den Übersetzer (Google ML Kit): «App-Informationen und -Leistung: Diagnosedaten» und «Geräte- oder andere IDs». Zweck Analyse, nicht geteilt, beim Übertragen verschlüsselt, freiwillig. Alles andere bleibt verschlüsselt auf dem Gerät oder läuft über Dienste, die die Firma selber einträgt; der Herausgeber bekommt nichts. |
| Konten | Die App erstellt keine Konten beim Herausgeber. Benutzer gibt es nur in der eigenen Firma auf den eigenen Geräten; der Admin löscht sie dort, «Gerät zurücksetzen» löscht alles. |
| Nutzer schreiben miteinander | Ja: Messenger im Team, nur mit eigenem Server der Firma. Regeln vor der ersten Nachricht, «Blockieren» und «Melden» sind eingebaut. |
| Händlerstatus | Wer die App privat und gratis anbietet, ist kein Händler. Das bestätigt jeder selber. |
| Kategorie | Unternehmen (Business) |
| Berechtigungen | Kamera (QR-Codes, Fotos, Belege), Mikrofon (Sprachnachrichten im Messenger), Fingerabdruck (schnell entsperren) |
| Gesundheit, Nachrichten, Behörden | Nein |
| Finanzfunktionen | «Keine Finanzfunktionen». Die App schreibt Rechnungen und führt Buch; sie bewegt kein Geld, hält keine Kryptowährung und vermittelt nichts. (Apps mit Finanzfunktionen sind mit einem privaten Konto nicht erlaubt.) |

Die Antworten sind Vorschläge. Wer die App veröffentlicht, bestätigt sie selber gegenüber Google.
