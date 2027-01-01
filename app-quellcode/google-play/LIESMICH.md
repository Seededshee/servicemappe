# David’s APP im Google Play Store

Google nimmt keine APK an, sondern ein **Android App Bundle (.aab)**. Der Ablauf «Datei für Google Play bauen» (`.github/workflows/google-play.yml`) erstellt es: GitHub › Actions › Ablauf wählen › «Run workflow». Die Datei `Davids-APP-<Version>.aab` liegt danach als Entwurf unter «Releases»; den Entwurf sieht nur der Besitzer. Er läuft nur von Hand und veröffentlicht nichts.

## Was an dieser Version anders ist

- Neue Versionen kommen aus dem Play Store. Über den Abgleich oder aus einer Datei nimmt sie darum keine an.
- Das Symbol trägt nur «Your Business now». Google erlaubt in Titel und Symbol keine Werbewörter wie «New» oder «Free».
- Alles andere ist gleich wie in der APK.

## Einmal einrichten (play.google.com/console)

1. **Konto fertig bestätigen:** Identität, Telefonnummer, Android-Gerät.
2. **App erstellen:** Name «David’s APP», Standardsprache Deutsch, App (kein Spiel), kostenlos.
3. **Signatur:** Beim ersten Hochladen «Eigenen Schlüssel verwenden» wählen und den bisherigen Signierschlüssel hinterlegen. Nur dann lässt sich die Play-Version über eine schon installierte APK legen, ohne dass Daten verloren gehen.
4. **App-Inhalte ausfüllen:** Angaben unten.
5. **Store-Eintrag:** Texte aus `texte/`, Bilder aus `bilder/`.
6. **Geschlossener Test:** Neue private Konten brauchen mindestens 12 Testpersonen, die 14 Tage am Stück angemeldet bleiben. Erst danach lässt sich die Freigabe für alle beantragen.

## Angaben für «App-Inhalte»

| Frage | Vorschlag |
|---|---|
| Datenschutzerklärung | https://github.com/Seededshee/servicemappe/blob/main/infos/DATENSCHUTZ.md |
| Zugriff auf die App | Kein Konto nötig. Beim ersten Start «Neu anfangen» wählen, ein eigenes Passwort setzen; «Ausprobieren» lädt Beispieldaten. |
| Werbung | Nein |
| Zielgruppe | 18 Jahre und älter |
| Einstufung des Inhalts | Dienstprogramm, Produktivität; alle Fragen mit Nein |
| Datensicherheit | Der Herausgeber erhebt und teilt keine Daten: Alles liegt verschlüsselt auf dem Gerät. Abgleich und E-Mail laufen nur über Dienste, die die Firma selber einträgt. |
| Kategorie | Unternehmen (Business) |
| Berechtigungen | Kamera (QR-Codes, Fotos, Belege), Mikrofon (Sprachnachrichten im Messenger), Fingerabdruck (schnell entsperren) |
| Gesundheit, Nachrichten, Behörden | Nein |
| Finanzfunktionen | Keine Bank, keine Kredite, kein Handel. Die App schreibt Rechnungen und führt Buch; sie bewegt kein Geld. |

Die Antworten sind Vorschläge. Wer die App veröffentlicht, bestätigt sie selber gegenüber Google.
