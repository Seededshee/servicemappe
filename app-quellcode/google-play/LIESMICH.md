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
4. **Signatur:** Google hat beim Erstellen der App einen eigenen Signaturschlüssel angelegt, und der bleibt (Entscheid vom 2.1.2027). Die App selber hängt nicht davon ab. Folge: Die Play-Version lässt sich nicht über eine installierte APK legen; die APK muss zuerst weg, die Daten kommen aus dem Backup zurück. Ändern geht nur, bis die App im offenen Test oder in der Produktion ist: «Mit Google Play geschützt» › «Google Play Store-Schutz» › «Play App-Signatur verwalten» › «Schlüssel ändern».
5. **App-Inhalte ausfüllen:** Angaben unten.
6. **Store-Eintrag:** Texte aus `texte/`, Bilder aus `bilder/`.
7. **Geschlossener Test:** Neue private Konten brauchen mindestens 12 Testpersonen, die 14 Tage am Stück angemeldet bleiben. Sie treten über eine Google-Gruppe selber bei. Erst danach lässt sich die Freigabe für alle beantragen. Build 391 ist am 2.1.2027 zur Prüfung eingereicht.

## Angaben für «App-Inhalte»

| Frage | Vorschlag |
|---|---|
| Datenschutzerklärung | https://github.com/Seededshee/servicemappe/blob/main/infos/DATENSCHUTZ.md |
| Anmeldedaten (früher «App-Zugriff») | «Ja», Text für die Prüfer weiter unten |
| Werbung | Nein |
| Zielgruppe | 18 Jahre und älter |
| Einstufung des Inhalts | Kategorie «Alle anderen App-Typen». Inhalte teilen: ja (Messenger); blockieren ja, melden ja, moderiert nein, nur Eingeladene ja; alles andere nein. Ergebnis am 2.1.2027: ab 3 Jahren |
| Datensicherheit | Siehe unten, eigener Abschnitt |
| Konten | Die App erstellt keine Konten beim Herausgeber. Benutzer gibt es nur in der eigenen Firma auf den eigenen Geräten; der Admin löscht sie dort, «Gerät zurücksetzen» löscht alles. |
| Nutzer schreiben miteinander | Ja: Messenger im Team, nur mit eigenem Server der Firma. Regeln vor der ersten Nachricht, «Blockieren» und «Melden» sind eingebaut. |
| Händlerstatus | Wer die App privat und gratis anbietet, ist kein Händler. Das bestätigt jeder selber. |
| Kategorie | Arbeit (Business; im Store heisst sie «Büro») |
| Werbe-ID (fragt Google erst nach dem Hochladen) | Nein; in der .aab steht keine Berechtigung `AD_ID` |
| KI-Assets (Store-Eintrag, «Bewerten») | Symbol und Vorstellungsgrafik als mit KI erstellt kennzeichnen, die sechs Bilder aus der App nicht |
| Berechtigungen | Kamera (QR-Codes, Fotos, Belege), Mikrofon (Sprachnachrichten im Messenger), Fingerabdruck (schnell entsperren) |
| Gesundheit, Nachrichten, Behörden | Nein |
| Finanzfunktionen | «Keine Finanzfunktionen». Die App schreibt Rechnungen und führt Buch; sie bewegt kein Geld, hält keine Kryptowährung und vermittelt nichts. (Apps mit Finanzfunktionen sind mit einem privaten Konto nicht erlaubt.) |

Die Antworten sind Vorschläge. Wer die App veröffentlicht, bestätigt sie selber gegenüber Google.

## Datensicherheit

Google zählt als «erhoben» alles, was die App vom Gerät wegschickt, auch wenn es nur zum eigenen E-Mail-Anbieter der Firma geht und der Herausgeber nichts davon bekommt. Nicht dazu zählt, was auf dem Gerät bleibt oder durchgehend verschlüsselt ist (Abgleich, Messenger).

| Frage | Antwort |
|---|---|
| Werden Daten erhoben oder weitergegeben? | Ja |
| Beim Übertragen verschlüsselt? | Ja |
| Konto erstellen | In der App kann man kein Konto erstellen (Firma und Passwort gibt es nur auf dem Gerät) |
| Anmelden mit Konten von ausserhalb | Nein |
| Löschen der Daten beantragen | Nein (beim Herausgeber liegt nichts) |

| Art der Daten | Wofür in der App | Angabe |
|---|---|---|
| E-Mail-Adresse, E-Mails, Fotos, Dateien und Dokumente | E-Mail über den eigenen Anbieter, KI für Quittungen (von Haus aus aus) | erhoben, nicht weitergegeben, freiwillig, Zweck «App-Funktionen» |
| Diagnosedaten, Geräte- oder andere IDs | Übersetzer (Google ML Kit) | erhoben, nicht weitergegeben, freiwillig, Zweck «Analysen» |

## Text für die Prüfer («Anmeldedaten», auf Englisch, höchstens 500 Zeichen)

Ändert sich der erste Start der App, auch diesen Text nachführen. Name `Local administrator`, Nutzername `Admin`, Passwort `Review-2027!` (erfunden; die Prüfer legen damit auf ihrem eigenen Gerät eine leere Firma an).

```
There is no online account. The app creates a local, encrypted company on this device:
1. First page: choose English, tap Continue.
2. Tap "Start new". Enter any first and last name and the password above twice. Tap Next.
3. Recovery code: tap "I have saved it".
4. On "Today", open "Try it out first?" and tap "Start with sample data".
Later, sign in as Admin with the same password.
Team sync and messenger are optional and need the company's own web server.
```
