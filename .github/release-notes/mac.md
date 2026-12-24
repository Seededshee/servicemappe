## Neu in 2.27.0
- **Schneller:** Aufträge, Kunden, Rechnungen und die Suche öffnen auch mit Tausenden Einträgen ohne Warten. Gemessen auf einem nachgestellten langsamen Handy: Die Liste mit 1200 Aufträgen öffnet in 0,2 statt 6 Sekunden, mit 6000 Aufträgen in 0,3. Lange Listen laden beim Blättern von selbst nach.
- **Backup vom ersten Tag an:** Schon das erste Backup bringt auf einem neuen Gerät alles zurück. Es braucht dafür nur die Datei Backup_….json und den Wiederherstellungscode (20 Zeichen), den die App beim Einrichten zeigt. Eigene Codes sind dafür nicht mehr nötig; wer sie hat, macht weiter wie bisher. Beim Wiederherstellen sagt die App, welchen Code sie braucht, und fragt danach, ob das neue Gerät das Hauptgerät wird.
- **Rechnung schreiben:** + › «Rechnung schreiben» › Kunde › Positionen › PDF. Ohne Auftrag und ohne Servicegang, zum Beispiel für Beratung, Kurse oder Gartenarbeit. Versand, Zahlung, Mahnung, Umsatz und Bilanz laufen wie gewohnt mit.
- **Ruhiger Start:** Neue Firmen beginnen auf «Heute» mit drei Schritten zum Abhaken.
- **In allen 32 Sprachen fertig übersetzt:** Auf dem Handy standen Feldnamen wie «Menge» und «Betrag» überall auf Deutsch, ebenso Sätze mit einem Datum oder einer Zahl mittendrin («Termin am …», «seit … Tagen überfällig») und viele Meldungen. Seltene Meldungen für Admins erscheinen auf Englisch.
- **Für alle, die die App anpassen:** Sie liegt neu in Bausteinen im Ordner app-quellcode/bausteine, mit einer kurzen Anleitung. Vor jeder Version bedient GitHub die App von selbst und rechnet nach (Rechnung, Backup, alte Daten, Einstellungen, Tempo, Sprachen); erst danach entstehen Android, Windows und Mac.
- Einfach darüber installieren, die Daten bleiben. Der Abgleich mit Geräten auf 2.26 läuft weiter, die sync.php ist unverändert.

## Neu in 2.26.0
- **Online-Termine mit Bestätigung:** Besucher der Webseite wählen im Kontaktformular einen freien Tag und eine Uhrzeit. Die App rechnet die freien Zeiten aus Öffnungszeiten, Dauer, Feiertagen, gesperrten Tagen und dem Kalender und schickt nur diese an die eigene sync.php, keine Namen. Eine Anfrage hält ihren Termin, bis sie erledigt ist; wählen zwei Besucher dieselbe Zeit, bekommt der zweite gleich die übrigen zur Auswahl. Im Eingang legt «Termin bestätigen» Kunde, Auftrag und Einsatz an und öffnet die Bestätigung als E-Mail; «Anderen Termin vorschlagen» schreibt eine E-Mail mit den nächsten drei freien Zeiten, in der Sprache des Kunden. Einrichten unter Admin › Umsteigen & Schnittstellen › Webseite, Shop und E-Mail › Online-Termine.
- **Online bezahlen und Kryptowährung:** Zahlungslink (z. B. Stripe, PayPal, SumUp oder Payrexx, mit Platzhaltern für Betrag und Rechnungsnummer) und Krypto-Adresse (Bitcoin, Ethereum, USDC, USDT, Litecoin, Solana oder andere) unter Admin › Bilanz & Firma › Firma, gleich unter der IBAN. Rechnung, Mahnung und Zahlungseinladung zeigen dann über dem QR-Zahlteil je einen QR-Code mit kurzem Text, die E-Mail zur Rechnung eine Zeile. Der QR-Zahlteil bleibt auf derselben Seite. Die App kennt keine Tageskurse: Der Krypto-Code enthält nur die Adresse.
- **Fehler behoben:** Wer Firmenangaben, Preise oder Fristen änderte, verlor dabei andere Einstellungen, etwa Land, Währung, E-Mail-Konten, Grafische Elemente, Messenger und die Verbindung zu Webseite und Shop. Jetzt bleibt alles erhalten. Wer das erlebt hat, trägt die betroffenen Einstellungen einmal neu ein.
- Alle neuen Texte in allen 32 Sprachen; das Formular auf der Webseite auf Deutsch, Englisch, Französisch und Italienisch.
- **Für Online-Termine braucht es die neue sync.php:** unter Admin › Abgleich & Geräte herunterladen und auf dem Webspace ersetzen. Alles andere läuft ohne.
- Für den Mac ist das die erste Version seit 2.24.1, mit allem aus 2.25.0 und 2.25.1 (siehe unten).

## Neu in 2.25.1
- **Afrikaans, isiZulu, Sesotho und isiXhosa jetzt überall:** der Messenger (Oberfläche und eigene Anleitung mit Bildern), die Anleitung zur App (14 Seiten, unter «Dein Land» Südafrika) und die Formulare SR und IA. Damit gibt es Oberfläche, Kundendokumente, Formulare, Messenger und Anleitungen in allen 32 Sprachen.
- **Anrede vor Namen:** In der Oberfläche steht vor einem Kundennamen die Anrede der eingestellten Sprache, z. B. «Ms Beispiel», «Beispiel 様» oder «Nkk. Beispiel» statt «Frau Beispiel». Notizen bleiben, wie sie geschrieben wurden; Dokumente gehen wie bisher in der Sprache des Kunden.
- **Messenger:** Die Zeiten für selbstlöschende Nachrichten (Aus, 1 Stunde, 24 Stunden, 7 Tage, 90 Tage) standen in allen Sprachen auf Deutsch; jetzt sind sie übersetzt. Auf Afrikaans, isiZulu, Sesotho und isiXhosa nennt die Anleitung fürs iPhone die englischen Knöpfe («Share», «Add to Home Screen»), weil iOS diese Sprachen nicht anbietet.
- **Korrekturen:** Sesotho «laden» heisst jetzt richtig «laisha» (vorher «laela», das bedeutet «befehlen»), «aus» im Formular IA richtig «e timilwe» (vorher stand «eingeschaltet»), Kontakte einheitlich «dikhontaka»; isiXhosa «Leeren» heisst «Sula» (vorher «nichts»).
- Anleitungen auf Stand 23. Dezember 2026.
- Für den Mac ist das die erste Version mit allem aus 2.25.0 (siehe unten).
- Wer den Messenger im Browser nutzt (z. B. iPhone) und die neuen Sprachen oder Zeitangaben dort will: neue sync.php herunterladen (Admin › Abgleich & Geräte) und auf dem Webspace ersetzen. Sonst ist nichts nötig.

## Neu in 2.25.0
- **Vier neue Sprachen: Afrikaans, isiZulu, Sesotho und isiXhosa.** Oberfläche, Kundendokumente (Rechnung, Mahnungen, Offerte, Rapporte, Gutschrift) sowie E-Mail- und SMS-Vorlagen in der Sprache des Kunden. Die App jetzt in 32 Sprachen; Messenger und App-Anleitung gibt es für die neuen Sprachen vorerst auf Englisch.
- **Südafrika** als Land der Firma: Dokumente auf English, Afrikaans, isiZulu, Sesotho oder isiXhosa, Währung ZAR, MWST 15 % mit 0 % zur Auswahl, Hinweis zur E-Rechnung (gesetzliche Grundlage seit April 2026, noch keine Pflicht; die App übermittelt nicht).
- **Katalog mit Dienstleistungen:** Der Produktkatalog heisst jetzt «Katalog» und nimmt auch Dienstleistungen mit Einheit auf. In der Rechnung zeigt jede Position «Dienstleistung» oder «Produkt»; getrennte Rechnung und Kostenvoranschlag teilen in «Dienstleistungen» und «Produkte».
- **Wartungsverträge mit Rechnung:** Betrag, Intervall, Start und MWST je Vertrag. Fällige Vertragsrechnungen stehen in einem eigenen Kasten und entstehen mit einem Tipp (nach langer Pause bis zu 12 Zeiträume auf einmal).
- **Paket für den Treuhänder:** alle Buchungen eines Geschäftsjahres für Banana, Abacus, bexio und andere Programme, dazu Journal und Kontenplan als Excel, Bilanz und Erfolgsrechnung als PDF.
- **Personen im Einsatz:** Wie viele Personen im Einsatz waren, steht in einem eigenen Schritt vor der Rechnung; die Arbeitszeit lässt sich pro Person verrechnen.
- **Probierfirma:** Beispielaufträge passend zur Branche mit einem Klick laden und wieder löschen.
- **Ansicht:** Allein unterwegs? «Was machst du?» zeigt nur die passenden Bereiche; Ausgeblendetes steht unter «Mehr» und lässt sich wieder einblenden. Arbeiten zum Antippen je Branche im Service-Auftrag.
- **Hilfe:** Notfall-Blatt (Gerät weg oder kaputt) und Webspace Schritt für Schritt für gängige Hoster.
- **Übersetzungen:** Rund 40 Hinweise waren in den bisherigen Sprachen noch halb deutsch oder falsch zusammengesetzt, z. B. Anfahrt «je angebrochene Stunde», Zahlungsfrist, Warnung beim Abgleich, Erklärungen zu Backup und Abgleich, «Neue Codes erzeugen». Jetzt sind es in allen Sprachen ganze, richtige Sätze; fett gedruckte Wörter bleiben fett.

## Neu in 2.24.1
- **Anleitung zur App in allen 28 Sprachen:** 14 Seiten mit Bildern, neu mit einer Seite zur E-Mail und am Schluss «Dein Land» mit dem, was die App in den Ländern der Sprache kann. In der App unter Mehr › Anleitung zur App (in der Sprache des Geräts, zum Lesen mit Suche oder als PDF), auf GitHub im Ordner anleitungen/sprachen. Der Dateiname trägt das Wort der Sprache, z. B. «Guide_EN_…» oder «取扱説明書_JA_…».
- **E-Mails nach Kunde und Auftrag:** Die Suche findet E-Mails auch über den Kunden (Name, Firma, Kundennummer) und den Auftrag (Nummer). Unter dem Suchfeld stehen passende Kunden und Aufträge; antippen zeigt alle ihre E-Mails, «Alle zuordnen» ordnet die noch freien zu. Automatisch zugeordnet wird jetzt auch rückwirkend (Antwort auf eine E-Mail der App, Adresse eines Kunden, Auftragsnummer im Betreff). In einer E-Mail: Kunde oder Auftrag suchen oder einen Vorschlag antippen, danach gleich den Auftrag wählen.
- **Aufgeräumte Ordner:** Links nur noch Posteingang, Ungelesen, Mit Anhängen, Gesendet, Webseite und Shop, dazu Rundschreiben, Konto verbinden und Einstellungen. Ein leerer Ordner zeigt «Der Ordner ist leer.».
- **Ohne verbundenes Konto** fällt beim Schreiben das Feld «Von» weg: Die Mail-App des Geräts sendet mit ihrer eigenen Adresse.
- **Rundschreiben:** Jedes Paket (40 Adressen als Blindkopie) geht wahlweise direkt über das Konto oder mit der Mail-App.
- **Japanische Namen:** Familienname zuerst nur bei japanischen Namen, bei anderen Namen der Vorname.
- **Slowenien:** Hinweis zur Kasse mit Fiskalisierung (FURS) und E-Rechnung zwischen Firmen ab 1.1.2028, in allen Sprachen.
- Letzte deutsche Reste übersetzt (Hinweis «Gerät gesperrt», Zeiterfassung «Sollzeit»).

## Neu in 2.24.0
- **Zwei neue Sprachen: 日本語 (Japanisch) und ไทย (Thai).** Oberfläche, Kundendokumente (Rechnung, Mahnungen, Offerte, Rapporte, Gutschrift) mit eigener Schrift, die Formulare SR und IA, E-Mail- und SMS-Vorlagen in der Sprache des Kunden sowie der Messenger mit eigener Anleitung. Japanisch mit «Name 様» und Datum 2026年12月19日, Thai mit «เรียน คุณ …» und dem Jahr im buddhistischen Kalender (2569). Die App jetzt in 28 Sprachen; die App-Anleitung gibt es für die neuen Sprachen auf Englisch.
- **Japan und Thailand:** Sprache des Landes für die Dokumente, Währung JPY (ohne Nachkommastellen) oder THB, MWST-Sätze zur Auswahl (Japan 10 / 8 %, Thailand 7 %), Länderhinweise zu qualifizierter Rechnung bzw. Steuerrechnung. Im Umsteigen wird «日本語» oder «ไทย» in der Spalte Sprache erkannt.
- **Tschechien:** Hinweis zur Kasse jetzt EET 2.0 ab 1.1.2027 (Gesetz 180/2026 Sb.), in allen Sprachen: Zahlungen vor Ort werden gemeldet, Überweisungen auf Rechnung nicht; die App meldet nicht.
- **Hinweise mit «?»:** Lässt sich ein Teil eines gekürzten Hinweises in der gewählten Sprache nicht einzeln übersetzen, steht der ganze Hinweis übersetzt da (vorher blieb er Deutsch).
- **Meldung nach dem Update** («bitte einmal mit dem Gerät … abgleichen») in allen Sprachen als ganzer, richtiger Satz.
- Wer den Messenger im Browser nutzt (z. B. iPhone) und die neuen Sprachen dort will: neue sync.php herunterladen (Admin › Abgleich & Geräte) und auf dem Webspace ersetzen. Sonst ist nichts nötig.

## Neu in 2.23.0
- **Vier neue Sprachen: Čeština, Slovenčina, Slovenščina und Македонски.** Oberfläche, Kundendokumente (Rechnung, Mahnungen, Offerte, Rapporte, Gutschrift), die Formulare SR und IA, E-Mail- und SMS-Vorlagen in der Sprache des Kunden sowie der Messenger mit eigener Anleitung. Die App jetzt in 26 Sprachen; die App-Anleitung gibt es für die neuen Sprachen auf Englisch.
- **Tschechien, Slowakei, Slowenien und Nordmazedonien:** Sprache des Landes für die Dokumente, Währung CZK, EUR oder MKD, MWST-Sätze zur Auswahl (neu auch Nordmazedonien 18 / 10 / 5 / 0 %). Im Umsteigen wird «Čeština», «Slovenčina», «Slovenščina» oder «Македонски» in der Spalte Sprache erkannt.
- Zahlen mit Mehrzahl (z. B. «15 zakázek», «3 zakázky») auf Tschechisch und Slowakisch je nach Zahl richtig; Datum auf Mazedonisch auch im Messenger, wo der Browser die Sprache nicht kennt.
- Messenger-Anleitung: alle 26 Sprachen nennen jetzt «26 Sprachen».
- Wer den Messenger im Browser nutzt (z. B. iPhone) und die neuen Sprachen dort will: neue sync.php herunterladen (Admin › Abgleich & Geräte) und auf dem Webspace ersetzen. Sonst ist nichts nötig.

## Neu in 2.22.2
- **Zurück-Taste:** Die Zurück-Taste des Handys (und der Pfeil im Browser) geht zur Seite, die vorher offen war, z. B. von Mehr › Dokumente zurück zu «Mehr», nicht mehr immer zu «Heute». Ein Fenster mit noch nicht gespeicherten Eingaben bleibt beim ersten «Zurück» offen, erst das zweite verwirft die Eingaben.
- **E-Mail wie eine Mail-App:** E-Mails nach Tagen mit Absender-Kreis, Zeit, Betreff, ersten Zeilen und Anhängen; ☰ öffnet die Ordner (Posteingang, Ungelesen, Mit Anhängen, Kunden, Nicht zugeordnet, Erledigt, Gesendet, Webseite und Shop), der Stift schreibt eine neue E-Mail. Die Suche findet auch Namen von Anhängen.
- **Zuerst anmelden:** Ist noch kein Konto angemeldet, zeigt «E-Mail» zuerst «E-Mail anmelden» (Adresse, Name, Passwort, «Anmelden und prüfen»), danach den Posteingang.
- **Yandex:** Hinweis mit den zwei Schritten (IMAP und «App passwords» einschalten, App-Passwort für «Mail» erstellen); klappt imap.yandex.com nicht, versucht die App imap.ya.ru.
- **Kunde nur mit Telefonnummer:** Name, Firma oder Telefonnummer genügt für einen neuen Kunden. Zahlung auf Rechnung (Rechnung, Teilrechnung, Zahlungseinladung, im Laden «Auf Rechnung») geht erst, wenn ein Name oder eine Firma eingetragen ist.

## Neu in 2.22.1
- **Kamera prüfen** testet nur noch die Live-Kamera (QR-Codes, Messenger). Fotos gehen über die Kamera-App des Geräts und brauchen keinen Test.
- **Sprachwahl:** Die Namen von Sprachen, Ländern und Währungen bringt die App jetzt für alle 22 Sprachen selbst mit, auf jedem Gerät gleich und nie mehr in der Sprache des Geräts. Bei der ersten Sprachwahl stehen auch Währungen und Hinweis gleich in der gewählten Sprache.
- **Ferientage** nur noch pro Person unter Admin › Mitarbeiter › Arbeitszeit.
- **E-Mail über den eigenen Server** nur noch freiwillig (Häkchen beim Konto): gut für Mailings auf allen Geräten, auch Browser und iPhone. Ohne Häkchen bleibt das Passwort nur auf dem Gerät.
- Die Zahl beim Briefumschlag und bei «E-Mail» zählt nur noch neue E-Mails und neue Anfragen von Webseite und Shop.

## Neu in 2.22.0
- **E-Mail ohne Server:** Die App meldet sich selbst beim Anbieter an, wie ein Mail-Programm (IMAP oder POP3 und SMTP, immer verschlüsselt, Zertifikat geprüft). Das Passwort bleibt verschlüsselt auf dem Gerät; auf jedem weiteren Gerät einmal anmelden. Beim Start und danach alle 5 Minuten holt die App neue E-Mails. Dafür diese neue App installieren, das Update mit der HTML-Datei allein reicht nicht.
- **E-Mail an einem Ort:** Der Briefumschlag oben öffnet «E-Mail» mit Eingang, Gesendet und Einstellungen, mit der Zahl neuer E-Mails. Im Schreibfenster gibt es nur noch einen Knopf zum Senden. Die Geschäftskontakte stehen unter Mehr › Kontakte.
- **Kamera prüfen:** zwei klar erklärte Tests (Fotos, Live-Kamera) mit Grund und Hilfe, wenn etwas gesperrt ist.
- **Aufgeräumt:** Admin › Firma enthält nur noch Firmenangaben; Ferientage unter Mitarbeiter › Arbeitszeit, Euro-Umrechnung unter Rechnungswesen › Preise. Alte Mail-Felder im Profil entfernt.
- **Anleitung zur App** mit der Anleitung Messenger. **Schulungsunterlagen** kann jede Person hochladen.
- Namen von Sprachen, Ländern und Währungen jetzt auch auf Hausa, Yoruba, Igbo und Isländisch.

## Neu in 2.21.2
- **Grafische Elemente unter echten Bedingungen geprüft:** 12 Einstellungen wie im Alltag (breite, quadratische, hohe, sehr kleine Logos, JPG mit weissem Rand, SVG, gescannte Unterschrift, Stempel, bis 4 Partnerlogos, sehr lange Firmennamen, ohne Bilder) mit allen Dokumentarten in 6 Sprachen: 448 PDFs, automatisch auf Überlappungen geprüft und angeschaut. Alles Gefundene ist behoben.
- **Übersicht zuoberst:** «Was auf den Dokumenten steht» zeigt den Firmennamen (Text aus Admin › Firma, mit «Ändern») und alle hochgeladenen Bilder. Jedes Bild lässt sich löschen, auch alle auf einmal.
- **Bilder wie aus dem Alltag:** Leere Ränder werden beim Hochladen abgeschnitten, bei Unterschrift und Stempel verschwindet ein heller Papierhintergrund, SVG wird scharf übernommen. Hinweis, wenn ein Bild für die gewählte Grösse zu wenig Auflösung hat.
- **Logo mit mehr Platz:** bis 30 mm hoch; Kopf und Trennlinie rücken mit, das Adressfenster bleibt frei.
- **Mehr Farben:** 16 Akzent- und 12 Zierfarben, Warnung bei einer zu hellen Farbe für Schrift. Bei Zahlenfeldern steht der erlaubte Bereich, eine falsche Zahl ist schon beim Tippen rot.
- **Behoben:** Ein langer Firmenname lief unter das Logo, in den Titel von Rapport und Service-Auftrag und beim Gruss unter den QR-Code (jetzt zwei Zeilen). Die Absenderzeile über der Adresse passt ins Couvert-Fenster. Der QR-Zahlteil bricht lange Namen und Adressen um, seine Kopfzeile lag 3 mm unter dem Seitenrand und steht jetzt über dem Zahlteil. Das Inhaberprotokoll erscheint nur noch auf der Admin-Startseite.
- Die Anleitungen (PDF) sind kleiner, mit unverändertem Inhalt.

## Neu in 2.21.1
- **Update wieder möglich:** 2.21.0 war mit 64 MB grösser, als ältere Versionen beim Update annehmen (60 MB), deshalb kam «Falsche Datei.». Die Übersetzungen der Oberfläche liegen jetzt gepackt in der App (jeder Originaltext nur einmal), die App-Datei ist dadurch 53,6 MB statt 67,2 MB. Es fällt nichts weg.
- Ab dieser Version nimmt das Update Dateien bis 250 MB an, damit weitere Sprachen Platz haben.
- Die Überschrift «Verpasste Termine» auf der Startseite ist jetzt in allen Sprachen übersetzt.

## Neu in 2.21.0
- **Drei neue Sprachen: Svenska, Norsk (Bokmål) und Íslenska.** Oberfläche, Kundendokumente (Rechnung, Mahnungen, Offerte, Rapporte), die Formulare SR und IA, E-Mail- und SMS-Vorlagen in der Sprache des Kunden sowie der Messenger mit eigener Anleitung. Die App jetzt in 22 Sprachen; die App-Anleitung gibt es für die neuen Sprachen auf Englisch.
- **Schweden, Norwegen und Island** als Land der Firma: Währung SEK, NOK oder ISK, MWST-Sätze zur Auswahl und die Pflichten des Landes (E-Rechnung über Peppol, Kasse). Im Umsteigen wird «Svenska», «Norsk» oder «Íslenska» in der Spalte Sprache erkannt.
- Datum in Isländisch, Hausa, Yorùbá und Igbo auch im Messenger richtig, auch wo der Browser diese Sprachen nicht kennt.
- Behoben: Die Antwort-Mail auf eine Offerte («Ich wähle …») hatte in einigen Sprachen die Offertnummer ohne Leerzeichen am Text.
- Wer den Messenger im Browser nutzt (z. B. iPhone) und die neuen Sprachen dort will: neue sync.php herunterladen (Admin › Abgleich & Geräte) und auf dem Webspace ersetzen. Sonst ist nichts nötig.

## Neu in 2.20.0
- **E-Mail-Konten mit Anmeldung beim Anbieter:** Ein Konto ist E-Mail-Adresse, Name und Passwort. Die App meldet sich an wie ein Mail-Programm (IMAP oder POP3 und SMTP) und sendet und empfängt danach direkt. Die Server sucht die App selbst. Jede Person hat ihr Konto (auf Wunsch ein zweites), dazu gemeinsame Konten wie info@.
- **Posteingang:** Neue E-Mails werden abgeholt, verschlüsselt gespeichert und selbst zugeordnet: dem Kunden über die Absender-Adresse, dem Auftrag bei Antworten auf Mails aus der App oder mit der Auftragsnummer im Betreff. Sie stehen im Protokoll von Kunde und Auftrag. Antworten, allen antworten, weiterleiten (mit Anhängen), als Auftrag übernehmen. Bilder aus dem Internet erst auf Wunsch.
- **Aufgeräumt:** Alle Mail-Einstellungen an einem Ort (E-Mail › Einstellungen: Konten, Signatur, Vorlagen). Profil, Firma und Benutzer enthalten keine Mail-Felder mehr. Mit geprüftem Konto im Schreibfenster nur «Abbrechen» und «Senden».
- **Empfänger suchen:** Im Feld «An» findet die Suche auch Aufträge; Adresse und Auftrag sind dann übernommen.
- **Grafische Elemente:** «Wo erscheint was?» in 4 Gruppen statt 11 Dokumenten.
- Gmail und Microsoft sind bewusst nicht eingebunden; solche Adressen gehen über die Mail-App des Geräts.
- **Wichtig:** Für Konten und Posteingang die neue sync.php herunterladen (Admin › Abgleich & Geräte) und auf dem Webspace ersetzen.

## Neu in 2.19.1
- **Grafische Elemente auf dem Handy:** Die Seite passt jetzt auf den Bildschirm. Die Vorschau steht klein oben (Seitenbild links, Dokumentart und «Muster-PDF ansehen» rechts) und verdeckt die Einstellungen nicht mehr.
- **Land der Firma:** Taiwan, Hongkong, Macau, Philippinen und Afghanistan sind jetzt wählbar (die Sprachen gab es schon).
- Gekürzte Hinweise schneiden bei Abkürzungen wie «z. B.» nicht mehr mitten im Satz ab (zum Beispiel bei den Passwortregeln).

## Neu in 2.19.0
- **Grafische Elemente** (Admin › Grafische Elemente, Kachel nach «Bilanz & Firma»): Logo mit Breite und Höhe in mm, im Kopf links oder rechts, Firmenname als Text ein oder aus; Akzent- und Zierfarbe; Unterschrift oder Stempel in Briefen beim Gruss; Fusszeile mit Zusatzzeile und bis zu 4 Partnerlogos; QR-Code mit Link (z. B. zu Bewertungen), auf Rechnungen nie neben dem QR-Zahlteil.
- **Wo erscheint was?** Jedes Element pro Dokumentart ein- und ausschalten. «Muster-PDF ansehen» zeigt das Ergebnis vor dem Speichern. Gültig wird es erst mit «Speichern», geschützt mit der Unterschrift des Admins. Ohne gespeicherte Einstellungen bleiben die Dokumente wie bisher; ein vorhandenes Logo erscheint neu auch auf Servicerapport und Installationsrapport.
- **Alle 19 Sprachen:** Die Texte aus 2.17 und 2.18 (Umsteigen, E-Mail & Kontakte, Webseite und Shop) und die neuen Seiten sind jetzt in allen Sprachen übersetzt.
- **E-Mail- und SMS-Vorlagen in der Sprache des Kunden**, in allen 19 Sprachen, mit Anrede, Wochentag und Gruss der jeweiligen Sprache. Ohne Kunde gilt die Sprache des Geräts; Antworten auf das Kontaktformular gehen in der Sprache des Formulars.
- Schnappschüsse der Dokumente speichern keine Zugangsdaten (Mailserver, Shops, Server-Schlüssel) mehr mit.

## Neu in 2.18.0
- **Webseite und Shop anbinden** über die eigene sync.php (Admin › Umsteigen & Schnittstellen › «Webseite, Shop und E-Mail verbinden»). Auf dem Server liegt nur Verschlüsseltes; lesen kann es nur die App.
- **Kontaktformular für die Webseite** mit Wunschtermin: Der Browser des Besuchers verschlüsselt, bevor er sendet. Einbau-Code für WordPress, Wix, Jimdo, Squarespace und jede andere Seite, dazu ein Link auf eine eigene Formularseite (z. B. für Instagram oder Google). Ohne Cookies, Spamschutz ohne Captcha.
- **Bestellungen aus WooCommerce und Shopify** kommen über einen Webhook mit Signatur verschlüsselt herein. Neu unter E-Mail & Kontakte › **Eingang** und auf der Startseite: als Auftrag, Bestellung oder Rückruf übernehmen, Kunde wird gefunden oder angelegt, Lager abbuchen, mit Vorlage antworten.
- **Lagerbestand an den Shop senden:** Vergleich App und Shop als Tabelle, Zuordnung über die Art.-Nr. (SKU), auch Varianten.
- **E-Mail direkt senden** über den Mailserver der Firma (SMTP) oder den Webspace, mit Anhängen und ohne Mail-Programm. Antworten gehen an die Person, die schreibt.
- Zugangsdaten zu Shop und Mailserver liegen auf dem Server nur verschlüsselt; den Schlüssel hat nur die App.
- **Wichtig:** Für die neuen Funktionen unter Admin › Abgleich & Geräte die neue «sync.php» herunterladen und auf dem Webspace die alte ersetzen. Abgleich und Messenger laufen unverändert weiter.
- Die neuen Texte gibt es vorerst auf Deutsch und Englisch; die übrigen 17 Sprachen folgen mit 2.19 (bis dahin auf Englisch).

## Neu in 2.17.0
- **Umsteigen & Schnittstellen** (Admin, ganz vorne): Kunden, Artikel, Termine, offene Rechnungen und die Eröffnungsbilanz aus Excel, CSV, Outlook, Google Kontakte, vCard, bexio, Abacus, Sage, Winbiz, Shopify, WooCommerce oder der Kasse übernehmen. Die App erkennt den Inhalt selbst, zeigt eine Vorschau, überspringt Doppeltes und lässt jede Übernahme rückgängig machen.
- Offene Rechnungen aus dem alten Programm: eigene Liste mit Fälligkeit; Zahlungen aus Bankdateien (camt) werden automatisch zugeordnet. Sie zählen nicht zu Umsatz und MWST der App.
- **Daten hinausgeben:** Kunden als CSV oder vCard, Artikel für Shopify, WooCommerce und die Kasse, Termine als Kalenderdatei (.ics), Vorlagen für eigene Listen.
- **E-Mail & Kontakte:** Briefsymbol oben für eine neue E-Mail von überall, «E-Mail an Kunden» im Auftrag, beim Kunden und bei den Terminen. Vorlagen (Termin bestätigen, Erinnerung, Verschiebung, abholbereit, Rückfrage, Dank) in der Sprache des Kunden, Anhänge (PDFs des Auftrags, Kalendereinladung, eigene Dateien), Senden über die Mail-App, mit Anhang über Teilen oder als E-Mail-Datei für Outlook, dazu SMS. Alles steht im Postausgang.
- **Absender pro Person:** Geschäfts-E-Mail, Funktion, Direktnummer und eigene Signatur; Team-Postfächer (info@, service@); Antworten auf Rechnungen an die Buchhaltung.
- Startseite: «Zu benachrichtigen» (Termine bestätigen, am Vortag erinnern). Rundschreiben als Blindkopie in Paketen zu 40 Adressen.
- **Hinweis, wenn Firmenname oder Adresse fehlen:** im Admin, auf der Startseite und vor dem Erstellen eines Kundendokuments. Dokumente ohne Firmenname tragen nicht mehr «David’s APP» als Absender.
- **Mac-Version** (Vorschau) für Apple-Chip und Intel.
- Korrigiert: Der Abgleich-Text («abgeglichen … mit „Server“») erscheint jetzt in allen Sprachen übersetzt.
- Die neuen Texte gibt es vorerst auf Deutsch und Englisch; die übrigen 17 Sprachen folgen mit 2.19 (bis dahin auf Englisch).

## Installation auf dem Mac (Vorschau)
Davids-APP-2.19.0-Mac.dmg für macOS 12 oder neuer, Apple-Chip (M1 und neuer) oder Intel.

1. DMG doppelklicken und «David’s APP» auf «Applications» (Programme) ziehen.
2. Die App öffnen. Weil sie nicht bei Apple beglaubigt ist (dafür bräuchte es ein bezahltes Apple-Entwicklerkonto), öffnet macOS sie beim ersten Mal nicht: «Fertig» klicken.
3. **Apple-Menü › Systemeinstellungen › Datenschutz & Sicherheit**, im Bereich «Sicherheit» auf **«Dennoch öffnen»** klicken und das Passwort eingeben. Der Knopf bleibt nach dem Öffnungsversuch etwa eine Stunde lang sichtbar.
4. Danach startet die App normal.

Meldet macOS, die App sei «beschädigt»: im Terminal `xattr -cr "/Applications/David’s APP.app"` eingeben und die App erneut öffnen.

Am Mac landen PDFs, Exporte und Backups im Ordner «Downloads». E-Mail-, Telefon- und SMS-Links öffnen Mail, FaceTime bzw. Nachrichten. Eine neue Version: DMG öffnen und die App in «Applications» ersetzen, die Daten bleiben. Dieselbe App wie auf Android und Windows; der Abgleich mit den anderen Geräten läuft wie gewohnt (Admin › Abgleich & Geräte).
