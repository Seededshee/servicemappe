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

## Neu in 2.25.1
- **Afrikaans, isiZulu, Sesotho und isiXhosa jetzt überall:** der Messenger (Oberfläche und eigene Anleitung mit Bildern), die Anleitung zur App (14 Seiten, unter «Dein Land» Südafrika) und die Formulare SR und IA. Damit gibt es Oberfläche, Kundendokumente, Formulare, Messenger und Anleitungen in allen 32 Sprachen.
- **Anrede vor Namen:** In der Oberfläche steht vor einem Kundennamen die Anrede der eingestellten Sprache, z. B. «Ms Beispiel», «Beispiel 様» oder «Nkk. Beispiel» statt «Frau Beispiel». Notizen bleiben, wie sie geschrieben wurden; Dokumente gehen wie bisher in der Sprache des Kunden.
- **Messenger:** Die Zeiten für selbstlöschende Nachrichten (Aus, 1 Stunde, 24 Stunden, 7 Tage, 90 Tage) standen in allen Sprachen auf Deutsch; jetzt sind sie übersetzt. Auf Afrikaans, isiZulu, Sesotho und isiXhosa nennt die Anleitung fürs iPhone die englischen Knöpfe («Share», «Add to Home Screen»), weil iOS diese Sprachen nicht anbietet.
- **Korrekturen:** Sesotho «laden» heisst jetzt richtig «laisha» (vorher «laela», das bedeutet «befehlen»), «aus» im Formular IA richtig «e timilwe» (vorher stand «eingeschaltet»), Kontakte einheitlich «dikhontaka»; isiXhosa «Leeren» heisst «Sula» (vorher «nichts»).
- Anleitungen auf Stand 23. Dezember 2026.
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

## Neu in 2.16.0
- **Vier neue Sprachen (jetzt 19):** Polski, Filipino, 中文（繁體） und فارسی. Jeweils Oberfläche, Kundendokumente, E-Mails, Formulare SR/IA, Textvorlagen, App-Anleitung und Anleitung Messenger.
- **Chinesisch (traditionell):** eigene Schrift in allen PDFs; Länder Taiwan, Hongkong und Macau (TWD, HKD, MOP).
- **Persisch:** Oberfläche von rechts nach links; in den Dokumenten steht das Datum im persischen Kalender. Länder Iran und Afghanistan (IRR, AFN).
- **Filipino:** Land Philippinen (PHP, MWST 12 %). **Polski:** Land Polen (PLN) mit Hinweis zu KSeF.
- Land der Firma: neue Länderhinweise für Philippinen, Taiwan, Hongkong, Macau, Iran und Afghanistan.
- Messenger in 19 Sprachen; alle Anleitungen Messenger aktualisiert.

## Neu in 2.15.1
- **Anleitung Messenger** als PDF (10 Seiten, mit Bildern) in allen 15 Sprachen, direkt in der App: Messenger › «Anleitung Messenger» (am Handy auch unter Mehr), automatisch in der Sprache des Geräts. Anzeigen mit Suche oder als PDF herunterladen.
- Die gleichen PDFs liegen auf GitHub im Ordner funkbox/anleitungen.

## Neu in 2.15.0
- **Messenger** eingebaut (Funkbox): Texte, Fotos und Videos in Originalgrösse, Sprachnotizen, Gruppen, Ende-zu-Ende-verschlüsselt, in allen 15 Sprachen.
- Läuft über dieselbe sync.php wie der Abgleich: Admin › Abgleich & Geräte › «sync.php» neu herunterladen und hochladen, dann «Messenger einschalten». Der Abgleich läuft unverändert weiter.
- Alle im Team sehen sich automatisch; weitere Leute (z. B. iPhone) per QR-Code einladen, sie nutzen den Messenger im Browser.
- Android: Mikrofon-Berechtigung für Sprachnotizen und Videos mit Ton.

## Neu in 2.14.2
- Israel aus der Länderliste gestrichen.

## Neu in 2.14.1
- Sprachauswahl zeigt nur noch die 15 fertigen Sprachen (Deutsch, English, Français, Italiano, Español, Nederlands, Suomi, Hrvatski, Türkçe, Русский, العربية, हिन्दी, Hausa, Yorùbá, Igbo). Geräte, die eine noch nicht fertige Sprache gewählt hatten, zeigen English.
- Land der Firma: Landessprachen für Dokumente jetzt für alle Länder geprüft und ergänzt, z. B. Australien, Grossbritannien, Irland, USA, Südafrika, Ghana, Kenia (English), Mexiko, Argentinien (Español), Deutschland, Österreich, Liechtenstein, Luxemburg, Frankreich, Italien, Finnland, Kroatien, Bosnien und Herzegowina, Türkei, Russland.
- App-Anleitung auf Arabisch und Hindi.

## Neu in 2.14.0
- Arabisch (العربية): Oberfläche von rechts nach links, Kundendokumente, E-Mails, Formulare SR/IA und Textvorlagen. Die PDFs setzen die arabische Schrift richtig zusammen und richten sie rechts aus. Die App-Anleitung gibt es dafür auf Englisch.
- Arabische Länder: Länderhinweise und MWST-Sätze für Saudi-Arabien, VAE, Ägypten, Oman, Jordanien, Marokko, Algerien, Tunesien, Bahrain, Libanon, Sudan, Mauretanien, Palästina, Katar, Kuwait, Irak, Syrien, Jemen und Libyen, mit Landessprachen für Dokumente und Ländervorwahlen.
- Hindi (हिन्दी) für Indien: Oberfläche, Kundendokumente, E-Mails, Formulare SR/IA und Textvorlagen, mit korrekt gesetzter Devanagari-Schrift in den PDFs. GST-Sätze 5 / 40 / 0 % als weitere Sätze. Die App-Anleitung gibt es dafür auf Englisch.
- Igbo und Yorùbá: zwei Titel im Servicerapport standen noch auf Hausa; korrigiert.

## Neu in 2.13.0
- Igbo (Nigeria): Oberfläche, Kundendokumente, E-Mails, Formulare SR/IA und Textvorlagen. Die PDFs enthalten die Igbo-Buchstaben (ị, ọ, ụ, ṅ). Die App-Anleitung gibt es dafür auf Englisch. Damit sind alle drei grossen Landessprachen Nigerias fertig.
- Datumsangaben in der Oberfläche erscheinen auch auf Igbo.

## Neu in 2.12.0
- Yorùbá (Nigeria): Oberfläche, Kundendokumente, E-Mails, Formulare SR/IA und Textvorlagen. Die PDFs enthalten die Yorùbá-Buchstaben (ẹ, ọ, ṣ). Die App-Anleitung gibt es dafür auf Englisch.
- Datumsangaben in der Oberfläche (Startseite, Monatsübersichten, Versionsstand) erscheinen jetzt auch auf Hausa und Yorùbá statt auf Deutsch.
- Hinweise aus mehreren Sätzen werden Satz für Satz übersetzt, wenn es den ganzen Text nicht gibt (z. B. «Standardordner» im Ablagedialog).

## Neu in 2.11.0
- Hausa (Nigeria): Oberfläche, Kundendokumente, E-Mails, Formulare SR/IA und Textvorlagen. Die PDFs enthalten die Hausa-Buchstaben (ɓ, ɗ, ƙ, ƴ). Die App-Anleitung gibt es dafür auf Englisch.
- Nigeria: Länderhinweis (MWST 7,5 %, E-Rechnung über das MBS der NRS mit Fristen nach Firmengrösse; die App übermittelt nicht) und Ländervorwahl +234. Libyen: Hinweis «keine MWST» und Vorwahl +218.
- Land der Firma zeigt jetzt die Landessprachen, in denen die App Kundendokumente erstellen kann.
- Niederländisch: Texte im Dialog «Ablageordner» standen um eine Zeile verschoben; korrigiert.

## Neu in 2.10.0
- Niederländisch (Nederlands): Oberfläche, Kundendokumente, E-Mails, Formulare SR/IA und Textvorlagen. Die App-Anleitung gibt es dafür auf Englisch.
- Niederlande und Belgien: Länderhinweise (Peppol-E-Rechnung, B2B-Pflicht NL ab 1.7.2030 geplant; Belgien: erste Mahnung an Privatkunden kostenlos, 14 Tage Frist).
- Spanien – Verifactu: Datensätze «RegistroAlta» und «RegistroAnulacion» (XML) mit Hash-Kette (Huella, SHA-256), NIF-Prüfung (DNI, NIE, CIF), Prüfung nach dem Erzeugen (Hash und Beträge), QR-Code auf der Rechnung freiwillig. Unter Rechnungen & Zahlungen › Schnittstellen. Die App übermittelt nicht an die AEAT und ist nicht als Verifactu-Software zertifiziert.

## Neu in 2.9.13
- Anleitung zur App jetzt auch auf Kroatisch (in der App nach Sprache des Geräts, auf GitHub unter anleitungen/sprachen).

## Neu in 2.9.12
- Anleitung zur App jetzt auch auf Russisch und Türkisch (in der App unter Einstellungen › Anleitung zur App, nach Sprache des Geräts).
- Auf GitHub: alle App-Anleitungen mit Angabe der Sprache im Ordner anleitungen/sprachen und verlinkt im README (Deutsch, English, Français, Italiano, Русский, Türkçe).

## Neu in 2.9.11
- Android: Alle Dateien (PDF, Backup, Abgleich, Listen) landen fest in «Interner Speicher › Download › DavidsAPP». Den Ordner zeigt jeder Dateimanager unter «Download»; «Ordner öffnen» springt direkt hin. Beim ersten Start zeigt die App einmal, wo die Dateien liegen.
- Einen anderen Ordner wählt nur der Admin: Admin › Daten & Archiv › Ablageordner (mit «Zurück zum Standard»). Ein früher gewählter Ordner wird einmalig auf den Standard zurückgesetzt.
- Backups und Abgleich-Dateien aus dem Standardordner und aus dem früheren Ordner «Documents › Davids APP» erscheinen beim Einlesen in der Liste.

## Neu in 2.9.10
- Android: APK etwa halb so gross. Sie enthält nur noch die Teile für 64-Bit-Handys und -Tablets (praktisch alle Geräte ab 2019); das Übersetzer-Programm liegt komprimiert in der APK.

## Neu in 2.9.9
- Rechnung «Per E-Mail mit PDF senden»: Der E-Mail-Dialog öffnete sich nach dem PDF nicht (Fehler im Hintergrund). Jetzt erscheint nach dem PDF der Dialog mit Empfänger, Betreff und Text.
- Euro-Box bei Rechnung und Verkauf nur noch, wenn die Firma in Franken rechnet (vorher falscher Kurs bei anderen Währungen).
- Neuer Währungsrechner (Menü «Mehr» und Admin › Rechnung): alle Währungen, Kurs von Hand oder online holen, Tauschen, Aufschlag (z. B. Kreditkarte) und eingebauter Taschenrechner.
- Rechnung: «Neu vorschlagen» heisst jetzt «Brieftext zurücksetzen», mit Erklärung und Rückfrage, wenn der Text geändert wurde.
- Russisch: Satz im Rechnungsbrief umgestellt («Мы проверили и обслужили …»).
- Android: kleinere APK (nur Handy-Prozessoren).

## Neu in 2.9.8
- Übersetzer für eigene Texte: In der Textmaske vor dem PDF übersetzt «Alle auf … übersetzen» (oder «Übersetzen» pro Feld) alles, was im fremdsprachigen Dokument noch deutsch ist, in die Sprache des Kunden. Im Kostenvoranschlag übersetzt ein Knopf unter «Befund und Umfang» die deutschen Zeilen.
- Android-App: Übersetzung auf dem Gerät mit Google ML Kit (gleiche Modelle wie die Offline-Übersetzung von Google Übersetzer). Das Sprachpaket (ca. 30 MB) wird beim ersten Mal geladen, danach geht es ohne Internet. Windows-App und Chrome/Edge am PC: eingebaute Übersetzung des Browsers.
- Texte gehen an keinen Server der App. Ergebnis bitte immer kurz prüfen.

## Neu in 2.9.7
- Textvorlagen (z. B. «Befund und Umfang» im Kostenvoranschlag): statt einer Auswahlliste steht jeder Vorschlag als eigener Knopf mit ganzem Text da. Antippen fügt den Satz ein, nochmals antippen nimmt ihn heraus; der gleiche Satz kommt nicht mehr doppelt ins Feld. Beim Kostenvoranschlag und der Ersten Übersicht kommt der Satz gleich in der Sprache des Kunden ins Feld. Grösseres Textfeld.
- Vorlagen gekürzt.
- Textmaske vor dem PDF übersichtlicher: Adressen, Datum, Beträge und Fusszeile ausgeblendet; oben «Noch auf Deutsch» (auch Positionen wie «Netzteil Ersatzteil»), darunter aufklappbar Sätze und kurze Texte; geänderte Texte sind markiert.
- Kundendokumente: Positionen der App (z. B. «Arbeitszeit / Reparaturaufwand (geschätzt)», KV-Gebühr, Versand) und alle Textvorlagen erscheinen jetzt übersetzt.
- Russisch: Satzstellung «Мы тщательно проверили …» korrigiert.

## Neu in 2.9.6
- Spanisch: Oberfläche, alle Kundendokumente (Rechnung, Mahnung, Rapporte, Kostenvoranschlag usw.) und E-Mails auf Spanisch; Spanien als Land mit MWST-Sätzen 21 / 10 / 4 / 0 %.
- Ablageordner: Beim ersten Start nach der Anmeldung führt die App Schritt für Schritt durch die Wahl eines eigenen Ordners (z. B. «DavidsAPP» neu anlegen). Danach landen alle PDFs, Backups, Abgleich-Dateien und Listen dort. Ändern unter Einstellungen › Ablageordner. Android-App: Ordner-Auswahl von Android, die Berechtigung bleibt gespeichert. Windows-App, Chrome und Edge: Ordner-Auswahl des Browsers.
- Betreff von Installations- und Servicerapport wird jetzt in allen Kundensprachen übersetzt.
- Protokoll: «Zahlung im Shop» zeigt Karte bzw. bar korrekt an.
- README: tatsächlich fertige Sprachen und Länder aktualisiert.

## Neu in 2.9.5
- Mehrere MWST-Sätze pro Rechnung: Pro Position lässt sich der Satz wählen (z. B. Italien 22 / 10 / 4 %, Deutschland 19 / 7 %, Spanien 21 / 10 / 4 %). Die weiteren Sätze schlägt die App je Land vor; anpassen unter Admin › Sprache & Währung. In der Schweiz erscheint die Auswahl erst, wenn dort weitere Sätze eingetragen sind.
- Rechnung, Kostenvoranschlag, PDF und Zahlungsbestätigung weisen die MWST je Satz aus; die MWST-Abrechnung zählt Umsatz und Steuer je Satz.
- E-Rechnung (UBL) und FatturaPA mit einer Steuerzeile je Satz; die Prüfung nach dem Erzeugen rechnet auch jeden Satz nach.
- Bestehende Rechnungen bleiben unverändert (gleiche Beträge wie bisher).
- README: Kurzer Stand zu Steuern, E-Rechnung und Kasse je Land.

## Neu in 2.9.4
- Italien: Rechnungen als FatturaPA (XML für das SdI) unter Admin › Rechnungen & Zahlungen › Schnittstellen. Die Datei wird nach dem Erzeugen wieder eingelesen und nachgerechnet; nur eine stimmige Datei wird gespeichert. Hochladen im kostenlosen Portal «Fatture e Corrispettivi» der Agenzia delle Entrate.
- Fehlende Angaben (Partita IVA, Regime fiscale, Codice Fiscale, Codice Destinatario oder PEC) fragt die App beim ersten Mal ab, prüft sie (Prüfziffern) und merkt sie sich beim Kunden.
- Antworten des SdI (Zustellung, Ablehnung mit Fehlercode, Antwort des Kunden) und FatturaPA von Lieferanten, auch signiert (.p7m), lassen sich einlesen.
- Hinweise beim «Land der Firma» überarbeitet: Was die App im jeweiligen Land abdeckt und wo eine andere Lösung nötig ist (z. B. Spanien Verifactu, Portugal zertifizierte Software, Polen KSeF, Ungarn Echtzeit-Meldung).
- Mahnung ohne Verzugszins: Türkischer Rechtshinweis vollständig.

## Neu in 2.9.3
- Oberfläche auf Türkisch (Türkçe) fertig.
- Kundendokumente und E-Mails auf Türkisch: Rechnungen, Mahnungen, Kostenvoranschläge, Servicerapporte, Formulare SR-01 und IA-01.
- Neue Einstellung «Land der Firma» (Admin › Sprache & Währung): Ausserhalb der Schweiz stehen in Mahnungen neutrale Rechtshinweise statt «Betreibung», der Verzugszins ist einstellbar, und die App zeigt die wichtigsten Pflichten des Landes (E-Rechnung, Kasse).
- Neu: Schnittstellen (Datei) unter Admin › Rechnungswesen. Ausgeben: Rechnung als E-Rechnung (UBL 2.1 / Peppol BIS 3.0); die Datei wird nach dem Erzeugen wieder eingelesen und nachgerechnet, nur eine stimmige Datei wird gespeichert. Einlesen: Bankdateien (camt.053/054), Zahlungs- und Kassenlisten (CSV, z. B. SumUp), Kassenexport DSFinV-K (ZIP) und Rückmeldungen zu E-Rechnungen (UBL). Zahlungen werden nur nach Bestätigung übernommen, doppelte erkannt, und eine Übernahme lässt sich rückgängig machen.
- Übersetzungen korrigiert (alle Sprachen): «Länger als … Tage unverändert», Seitenzahl und Version der Anleitung, Protokolleinträge zum Zahlungsabgleich, doppelter Punkt nach dem Datum auf Kroatisch.

## Neu in 2.9.2
- Oberfläche auf Kroatisch (Hrvatski) fertig.
- Kundendokumente und E-Mails auf Kroatisch: Rechnungen, Mahnungen, Kostenvoranschläge, Servicerapporte, Formulare SR-01 und IA-01.
- Telefonnummern lassen sich direkt antippen, um anzurufen (statt lange drücken), auch in der Kundenliste.
- Internationale Telefonnummern mit + werden angenommen; neue Einstellung «Ländervorwahl der Firma» (Admin › Sprache & Währung) für Nummern ohne +.
- Update auch direkt aus der APK: «Neue Version installieren» nimmt jetzt auch Davids-APP-….apk an; die signierte App-Datei darin wird geprüft wie die HTML-Datei.
- Formular SR-01: leere Lücke im Abschnitt E geschlossen, das Feld «Fehlerbeschreibung» reicht jetzt bis dorthin.
- Übersetzungen korrigiert: «offen» im Servicegang-Menü, Hilfeblasen («?») vollständig in der Gerätesprache, Hinweis zum QR-Zahlteil nennt wieder CHF, «geändert vor … Tagen (Datum)» und «Version» übersetzt.

## Neu in 2.9.1
- Oberfläche auf Finnisch (Suomi) fertig.
- Kundendokumente und E-Mails auf Finnisch: Rechnungen, Mahnungen, Kostenvoranschläge, Servicerapporte, Formulare SR-01 und IA-01.

## Neu in 2.9
- Kundendokumente und E-Mails auf Russisch (Русский): Rechnungen, Mahnungen, Kostenvoranschläge, Servicerapporte, Formulare SR-01 und IA-01. Für kyrillische Schrift bettet die App Liberation Sans und Liberation Serif ein.
- Sprache der Kundendokumente: direkt Deutsch, Englisch, Französisch, Italienisch und die Gerätesprache (dazu höchstens zwei Sprachen der Firmenwährung). Alle übrigen Sprachen unter «Weitere …» in einem eigenen Fenster.

## Neu in 2.8.12
- PDF-Ansicht: zusätzlich zum Knopf «Teilen» ein Knopf «Herunterladen» (speichert das PDF direkt).

## Neu in 2.8.11
- Änderung aus 2.8.10 rückgängig gemacht: Speichern und Teilen funktionieren wieder wie in 2.8.9 (PDF-Ansicht mit «Teilen», Listen mit «Teilen»).

## Neu in 2.8.10
- Speichern ist wieder ein Download: In der Android-App landen PDFs, Listen und Backups direkt im Ordner «Download › Davids APP», ohne Teilen-Dialog. Dafür einmal die neue APK installieren.
- PDF-Ansicht: Knopf «Herunterladen» statt «Teilen». Bei den Listen (Produktkatalog, Ersatzteile) entfällt «Teilen», «Exportieren» lädt herunter.
- «Senden» (E-Mail mit PDF) und «Datei senden» beim Abgleich bleiben wie bisher.

## Neu in 2.8.9
- Russische Oberfläche (Русский) fertig, mit korrekten Mehrzahlformen (1 визит, 2 визита, 5 визитов). Russische Kundendokumente folgen.
- Währungen: alle 156 aktiven Landeswährungen nach ISO 4217 (z. B. MXN, ARS, CLP, COP für Spanisch); die Namen erscheinen in der Gerätesprache.
- Anleitung zur App: Für alle weiteren Sprachen (ab Russisch) zeigt die App die englische Fassung.
- Weitere Übersetzungen in allen Sprachen: Hintergrundfarben, Finanzen, Daten & Archiv, Protokoll.

## Neu in 2.8.8
- Anleitung zur App (alle vier Sprachen): Beim Servicerapport steht statt «Prüfschritte» jetzt «Netzwerk».

## Neu in 2.8.7
- Französische Oberfläche fertig (rund 1 700 weitere Texte, u. a. im ganzen Servicegang).
- Servicegang: LED-Auswahl, LED-Farben und der Abschnitt «Prüfschritte» entfernt, auch im Formular SR-01 (Abschnitte neu E–G) und in der Installation.
- Weitere Übersetzungen: Anzahl Servicegänge, «geändert vor … Tagen», Vorschläge einfügen.

## Neu in 2.8.6
- Anleitung zur App jetzt auch auf Englisch, Italienisch und Französisch (12 Seiten, gleiches Layout, Bilder mit deutscher Oberfläche). Die App zeigt automatisch die Fassung in der Sprache des Geräts.
- Quelle der übersetzten Anleitung im Ordner app-quellcode/anleitung-app.

## Neu in 2.8.5
- Oberfläche EN/IT/FR: rund 200 fehlende Texte im Servicegang übersetzt (Serviceart, Gerätetyp, Netzwerk, Material, Vorlagen, LED-Auswahl, Abschluss), dazu Abrechnung «Garantie/Kulanz», Kostenvoranschlag, Rechnung und Vorschau-Titel.
- Gekürzte Vorlagen in Auswahllisten werden ebenfalls übersetzt.
- Neue Prüfung: jede Maske des Servicegangs wird mit der deutschen Fassung verglichen.

## Neu in 2.8.4
- Kundendokumente: Service-Auftrag (SA-01) jetzt auch auf Englisch vollständig, englisches Datum, „VAT“ statt „MWST“ bei der UID.
- Feste Materialzeilen (Wellschlauch) und „am … um …“ beim Folgetermin übersetzt (EN/FR/IT); lange Beschriftungen überlappen JA/NEIN nicht mehr.
- Kunden-Info: alter B&O-Platz „LED: Farben erklärt“ entfernt. Bereits hochgeladene PDFs bleiben sichtbar.

**David’s APP** – Kundenservice, Verkauf, Auftragserfassung und Firmenmanagement inklusive Mitarbeitende (Rollen, Zeiterfassung, Spesen) in einer App. Für alle kleinen Firmen mit Kundenservice und Verkauf: Service- und Reparaturbetriebe, Installation und Montage, Fachgeschäfte, Handwerk. Daten bleiben verschlüsselt auf den eigenen Geräten, ohne Abo und ohne Cloud.

**Neu in 2.8.3:** Sprachwahl der Kundendokumente: Sprachnamen bleiben in ihrer eigenen Schreibweise, Französisch und Italienisch pro Erster Übersicht werden richtig markiert, Kundenexport nennt die richtige Sprache.

**Neu in 2.8.2:** Sprachnamen in der Auswahl werden nicht mehr übersetzt (z. B. «Deutsch · Tedesco» statt «Tedesco · Tedesco»).

**Neu in 2.8.1:** Rund 1800 weitere Texte übersetzt (Knöpfe, Hinweise, Admin-Unterseiten), keine automatische Silbentrennung mehr, Tabellen scrollen wieder seitwärts, Sprach- und Währungsnamen in der gewählten Sprache.

**Neu in 2.8:** Oberfläche auf Italienisch (rund 4500 Texte). Unsichere Übersetzungen sind intern markiert.

**Neu in 2.7.1:** Eigene Kachel «Sprache & Währung» zuoberst im Admin.

**Neu in 2.7:** Englische Oberfläche vollständig übersetzt (rund 4500 Texte), auch zusammengesetzte Sätze und Daten.

**Neu in 2.6:** Englische Oberfläche stark erweitert (rund 2700 Texte, gut die Hälfte der App), auch zusammengesetzte Sätze.

**Neu in 2.5.3:** Die Suche findet Begriffe aus allen Sprachen, egal welche eingestellt ist, und ist unempfindlich gegen Akzente und Sonderzeichen. Ziffern aus persischen, arabischen, indischen, thailändischen und japanischen Tastaturen werden zu 0–9. Längere Texte umbrechen statt überlaufen.

**Neu in 2.5.2:** Die Suche versteht jede gewählte Sprache: «workshop» findet auch «Werkstatt». Gilt automatisch für jede weitere Sprache.

**Neu in 2.5.1:** Sprachwechsel ändert keine gespeicherten Daten: auch Auswahllisten speichern weiterhin den ursprünglichen Wert.

**Neu in 2.5:** Erste Etappe der übersetzten Oberfläche (Englisch für die Hauptbildschirme). «Sprache & Währung» auch im Admin unter Bilanz & Firma.

**Neu in 2.4.1:** Sprachwahl im dunklen Design gut lesbar, alle Schriftzeichen richtig dargestellt.

**Neu in 2.4:** Vor dem Startbildschirm wird die Sprache gewählt (29 Sprachen); sie schlägt die Währung vor. Die Währung zieht durch Oberfläche und Dokumente, IBAN aus allen Ländern. Der QR-Zahlteil bleibt für CHF und EUR. Die Übersetzungen der Oberfläche und weiterer Dokumentsprachen folgen.

**Neu in 2.3.3:** «Neu erfassen › Aus Foto» öffnet auf Handy und Tablet direkt die Kamera. Für Bilder aus der Galerie oder PDF gibt es weiterhin «Aus Datei».

**Neu in 2.3.2:** In der Textmaske vor dem PDF sind jetzt fast alle Texte bearbeitbar, auch kurze Beschriftungen. Texte, die in einem französischen, italienischen oder englischen Dokument noch deutsch aussehen, stehen zuoberst. Änderungen lassen sich für alle Dokumente desselben Kunden übernehmen.

**Neu in 2.3.1:** Der orange Hinweis «Noch keine eigenen Codes» verdeckt keine Dialoge und Eingaben mehr, verschwindet beim Erzeugen der Codes sofort, ist auf dem Handy schmal und lässt sich mit «Später» ausblenden.

**Neu in 2.3:** Kundendokumente und E-Mails auch auf Französisch und Italienisch (neben Deutsch und Englisch, Sprache pro Kunde wählbar). Vor jedem Kunden-PDF öffnet sich eine Textmaske: Alle Sätze lassen sich vor dem Erstellen von Hand anpassen.

APK aufs Android-Gerät laden und öffnen (ab Android 7.0). Update: einfach über die installierte App installieren, die Daten bleiben.

**Wichtig beim Wechsel auf 2.1:** neue Paketkennung (`io.github.seededshee.servicemappe`). Ältere Versionen zuerst mit Backup sichern, deinstallieren, 2.1 neu installieren und das Backup wiederherstellen.

Die Datei `Davids-APP_v….html` ist dieselbe Version als unterschriebene App-Datei für den PC-Browser und «Neue Version installieren».

Zum Einstieg: **Readme.txt** (kurz) und **Anleitung.txt** (ausführlich) liegen hier bei.

**Kein Copyright:** gemeinfrei (The Unlicense), frei zur Verwendung, ohne Gewähr.
