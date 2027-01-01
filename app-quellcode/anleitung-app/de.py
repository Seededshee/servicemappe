L = {
'lang': 'de',
'doc_title': 'David’s APP – Anleitung zur App',
'hdr': 'DAVID’S APP · ANLEITUNG',
'foot': 'David’s APP · Anleitung zur App · Version {v} · Stand {d}',
'date': '26. Dezember 2026',
'sec_ueb': 'ÜBERBLICK',
'sec_grund': 'GRUNDLAGEN',
'sec_arb': 'ARBEITEN',
'sec_adm': 'TEAM UND DATEN',
'sec_land': 'DEIN LAND',
'MERKE': 'MERKE',
'TIPP': 'TIPP',
'ACHTUNG': 'ACHTUNG',
# Titelseite
'c_title': 'Deine Arbeit<br>an einem Ort',
'c_sub': 'Anleitung zur David’s APP',
'c_intro': 'Für Verkäufer, Händler und Dienstleister, die ihre Arbeit selbst im Griff haben wollen, ohne Sekretariat: Kunden, Termine, Aufträge, Rechnungen und E-Mails an einem Ort, auf PC und Handy. Gratis, ohne Abo, und deine Daten bleiben bei dir.',
'c_ver': 'Version {v} · Stand {d}',
'c_note': 'Alle Namen, Adressen und Beträge in dieser Anleitung sind erfunden.',
'c_shots': '',
# Seite 2
'p2_t': 'Die App auf einen Blick',
'p2_l': 'Anfrage aufnehmen, Termin planen, Arbeit festhalten, Rechnung schreiben, E-Mails beantworten: alles am gleichen Ort und in wenigen Tippern, auch ohne Internet.',
'p2_flow': [('Kunde','Wer?'),
            ('Auftrag','Worum geht es?'),
            ('Servicegang','Die Arbeit beim Kunden oder in der Werkstatt'),
            ('Rechnung','Abrechnen und bezahlt werden')],
'p2_rel': 'Ein Kunde kann viele Aufträge haben. Ein Auftrag kann mehrere Servicegänge haben, aber nur eine Rechnung.',
'p2_pc': 'Am PC',
'p2_pc_li': ['[[Neu erfassen]] oben links: Alles Neue beginnt hier.',
             'Links das Menü: Heute, Kalender, Aufträge, Kunden, E-Mail, Rechnungen und mehr.',
             'Oben die Suche: Name, Telefon, Adresse, Auftrag, Gerät oder Datum. Sie findet auch Funktionen der App und Stellen in dieser Anleitung.',
             '[(Jetzt sperren)] links unten, wenn du weggehst.'],
'p2_hy': 'Am Handy',
'p2_hy_li': ['Unten die Leiste: Heute, Kalender, Aufträge, Kunden, Mehr.',
             'Oben rechts [[+]] für «Neu erfassen», daneben der Briefumschlag für E-Mail.'],
'p2_merke': 'Kein Abo, kein Konto bei einem Anbieter, kein Speichern-Knopf: Die App speichert jede Eingabe sofort auf deinem Gerät.',
'p2_cap': 'Die Startseite «Heute» am PC',
'toc': [('GRUNDLAGEN',[(2,'Die App auf einen Blick'),
         (3,'Erster Start: die App einrichten'),
         (4,'Die Codes deiner Firma'),
         (5,'Firma, Geräte und Mitarbeitende'),
         (6,'Anmelden, sperren und die Startseite')]),
        ('ARBEITEN',[(7,'Neu erfassen und Kunden'),
         (8,'Der Auftrag'),
         (9,'Der Servicegang'),
         (10,'Aufwand und Rechnung'),
         (11,'E-Mail beim Kunden'),
         (12,'Buchhaltung')]),
        ('TEAM UND DATEN',[(13,'Team, Backup und Sicherheit'),
         (14,'Wörter kurz erklärt')]),
        ('DEIN LAND',[(15,'Was die App in deinem Land kann')])],
# Seite 3
'p3_t': 'Erster Start: die App einrichten',
'p3_l': 'Beim ersten Start ist die App leer. In wenigen Minuten ist sie für deine Firma bereit: Name, Passwort, fertig. Es gibt keine Werkscodes und kein Konto bei einem Anbieter.',
'p3_cap': ['Leeres Gerät', 'Einrichten'],
'p3_steps': ['App öffnen. Auf einem leeren Gerät erscheint «Gerät einrichten».',
             '[[Neu anfangen]] tippen. Das gilt auch, wenn du allein arbeitest.',
             'Vor- und Nachname eintragen und zweimal ein Passwort: mindestens 8 Zeichen, ein Grossbuchstabe und ein Sonderzeichen.',
             '[[Weiter]]. Die App zeigt deinen persönlichen **Wiederherstellungscode**. Aufschreiben oder ausdrucken, dann [(Ist gesichert)].',
             'Fertig: Auf «{{Heute}}» führen dich drei Schritte weiter: Firma eintragen, Kunden, erste Rechnung oder erster Auftrag. Dieses Gerät ist **Gerät 1**, dein Hauptgerät. Was noch fehlt, steht danach in der Liste «{{Noch einrichten}}».'],
'p3_achtung': 'Ohne Passwort und ohne Wiederherstellungscode kommt niemand mehr an die Daten. Es gibt keine Hintertür, auch nicht für die Entwickler der App.',
'p3_tipp': 'Zu einer **bestehenden** Firma kommst du über «Aus Backup wiederherstellen», «QR-Code vom Admin-Gerät» oder «Neuer Mitarbeiter».',
'p3_h1': 'Wozu der Wiederherstellungscode?',
'p3_t1': 'Jede Person hat ihren eigenen Code. Damit setzt du ein vergessenes Passwort neu und öffnest auf einem neuen Gerät dein Backup. Einen neuen Code erstellst du jederzeit unter {{Einstellungen › Mein Profil}}.',
'p3_h2': 'Die App speichert alles verschlüsselt',
'p3_t2': 'Die Daten liegen verschlüsselt auf deinem Gerät. Ohne Anmeldung sind sie nicht lesbar. Es braucht kein Konto bei einem Anbieter und keinen Server.',
# Seite 4
'p4_t': 'Die Codes deiner Firma',
'p4_l': 'Arbeitest du allein, genügt dein Wiederherstellungscode. Für ein Team erzeugst du einmal zwei Codes: für Notfälle, neue Mitarbeitende und Backups.',
'p4_cap': ['Hinweis oben auf der Seite', 'Codes notieren'],
'p4_th': ['CODE', 'WOFÜR'],
'p4_rows': [('**Generalschlüssel**<br>20 Zeichen','Notfall: neues Passwort setzen («Notfall mit Generalschlüssel») und Spezialfunktionen.'),
            ('**Wiederherstellungs\xadschlüssel**<br>16 Ziffern','Öffnet Backups und die Rettungsdatei. Bringt alles auf einem neuen Gerät zurück.')],
'p4_steps': ['Oben erscheint «Noch keine eigenen Codes». [(Jetzt erzeugen)] tippen.',
             'Beide Codes **von Hand auf Papier** notieren, dazu die Kennung und das Datum.',
             '[[Notiert, weiter]], dann beide Codes zur Kontrolle vom Zettel abtippen und [[Codes ändern]].'],
'p4_merke': 'Die Codes erscheinen nur dieses eine Mal. Die App speichert sie nicht im Klartext. Neue Codes gibt es später unter Admin › Codes; dazu braucht es die bisherigen.',
'p4_achtung': 'Den Zettel sicher aufbewahren, z. B. im Tresor. Nie fotografieren, nie per E-Mail oder Chat senden.',
# Seite 5
'p5_t': 'Firma, Geräte und Mitarbeitende',
'p5_l': 'Am Anfang trägst du deine Firma ein. Weitere Geräte und Mitarbeitende kommen dazu, wenn du sie brauchst.',
'p5_cap': ['Admin › Bilanz & Firma › Firma', 'Angaben bearbeiten'],
'p5_h': 'Deine Firma',
'p5_p': 'Unter **Admin › Bilanz & Firma › Firma** [(Bearbeiten)]: Firmenname, Adresse, Telefon, MWST-Satz und MWST-Nummer. Name und Adresse stehen oben auf allen Formularen, Rechnungen und Briefen. Schneller: [(Alte Rechnung einlesen)], die App übernimmt Name, Adresse und IBAN.',
'p5_li': ['**QR-Rechnung**: IBAN oder QR-IBAN der Firma eintragen (Konten in der Schweiz und in Liechtenstein). Dann trägt jede Rechnung einen Zahlteil mit QR-Code.',
          '**Online bezahlen**: Zahlungslink (z. B. Stripe oder PayPal) und Krypto-Adresse gleich unter der IBAN. Die Rechnung zeigt dafür je einen QR-Code.',
          '**Logo und Farben**: unter Admin › Grafische Elemente. Das Logo erscheint oben auf den Dokumenten.',
          '**Preise**: Stundenansätze, Anfahrt je Ort und Pauschalen unter Admin › Rechnungswesen › Preise.'],
'p5_merke': 'Neue Preise und Sätze gelten nur für Neues. Fertige Rechnungen bleiben, wie sie sind.',
'p5_h2': 'Neue Mitarbeitende',
'p5_steps': ['Auf dem Hauptgerät: Admin › Abgleich & Geräte › [(Neuer Mitarbeiter einrichten)]. Die App erstellt eine Einladung (Datei Einladung_….txt oder QR-Code).',
             'Auf dem neuen Gerät: Anmeldeseite › [(Neuer Mitarbeiter)] › Einladung laden oder fotografieren.',
             'Die Person wählt ihr Passwort selbst. Was sie sehen und bearbeiten darf, legst du unter Admin › Mitarbeiter fest.'],
'p5_h3': 'Mehrere Geräte abgleichen',
'p5_p3': 'Jedes Gerät hat alle Daten bei sich. Damit alle den gleichen Stand haben, gleichen die Geräte ab: per QR-Code von Gerät zu Gerät, per Datei oder automatisch über einen eigenen Server (Admin › Abgleich & Geräte).',
'p5_tipp': 'Gerät 1 ist das Hauptgerät. Auf ihm laufen Backups und Freigaben zusammen. Lass es im Büro. Ändern zwei Geräte gleichzeitig denselben Auftrag, bleibt beides.',
# Seite 6
'p6_t': 'Anmelden, sperren und die Startseite',
'p6_l': 'Drei Dinge brauchst du jeden Tag: anmelden, sperren und die Startseite «Heute».',
'p6_cap': ['Anmelden', 'Die Startseite «Heute»'],
'p6_h1': 'Anmelden',
'p6_steps': ['Anmeldenamen wählen (wer die App eingerichtet hat, heisst «Admin») und das Passwort eingeben.',
             '[[Anmelden]]: Du landest auf «Heute».',
             'Passwort vergessen? Mit deinem Wiederherstellungscode setzt du selbst ein neues.'],
'p6_h2': 'Sperren',
'p6_p2': '[(Jetzt sperren)] schliesst die App sofort (PC: links unten, Handy: unter «Mehr»). Ohne Bedienung sperrt sie sich nach einigen Minuten selbst. Danach genügt der Fingerabdruck (Android) oder ein kurzer PIN: «{{Einstellungen}} › {{Schnell entsperren}}».',
'p6_h3': 'Speichern und Hilfe',
'p6_p3': 'Es gibt keinen Speichern-Knopf. Die App speichert jede Eingabe sofort, auch ohne Internet. Das kleine **?** neben Texten erklärt kurz, was gemeint ist. ⋯ oben rechts öffnet weitere Funktionen.',
'p6_h4': 'Die Startseite «Heute»',
'p6_li': ['**Suche**: Kunde, Telefon, Adresse, Auftrag, Gerät oder Datum. Sie findet auch Funktionen der App und Stellen in dieser Anleitung.',
          '**Bereich**: Alle, Laden, Service oder Büro.',
          '**Läuft gerade**: begonnene Servicegänge. Antippen, um weiterzuarbeiten.',
          '**Heute, Morgen**: deine Termine. **Im Büro erledigen**: Anfragen, Bestellungen, Rechnungen.'],
'p6_achtung': 'Dein Passwort gehört nur dir. Gib es nie weiter.',
# Seite 7
'p7_t': 'Neu erfassen und Kunden',
'p7_l': 'Alles Neue beginnt mit «Neu erfassen» (am Handy [[+]]). Danach fragt die App nach dem Kunden.',
'p7_cap': ['Neu erfassen', 'Die Kundenkarte'],
'p7_th': ['WAS IST LOS?', 'WEG'],
'p7_rows': [('Arbeit beim Kunden oder in der Werkstatt, jetzt oder mit Termin','Servicegang'),
            ('Anfrage, Verkauf, Bestellung oder ein Gerät zur Reparatur annehmen','Laden'),
            ('Nur eine Rechnung schreiben, ohne Auftrag','{{Rechnung schreiben}}'),
            ('{{Kassenzettel und Rechnungen von Lieferanten}}','{{Beleg}}'),
            ('Kurz etwas notieren, später ein Auftrag','Kalendereintrag'),
            ('Der Kunde will ungefähr wissen, was es kostet','Erste Übersicht'),
            ('Es gibt schon ein Auftragsblatt (Papier oder Scan)','Aus Foto oder Aus Datei')],
'p7_h': 'Kunden suchen und anlegen',
'p7_steps': ['Zuerst suchen: Name, Telefon, Adresse oder Kunden-Nr.',
             'Gefunden? Antippen. Die Kundenkarte zeigt Kontakt, E-Mails und Aufträge.',
             'Nicht gefunden? [(Kunde erfassen)]: Name, Firma oder Telefonnummer genügt für den Anfang. [(Adresse einfügen)] füllt die Felder aus einer kopierten Nachricht aus, [(Visitenkarte)] aus einem Foto.'],
'p7_p': 'Auf der Kundenkarte: [[Neuer Auftrag für diesen Kunden]]. Die Sprache der Dokumente gilt für Formulare, Rechnungen und E-Mails dieses Kunden. {{Wartungsvertrag}}: [(Hat einen)] / [(Möchte einen)].',
'p7_merke': 'Erst suchen, dann anlegen. Änderungen an Kundendaten gelten sofort für alle Aufträge des Kunden.',
# Seite 8
'p8_t': 'Der Auftrag',
'p8_l': 'Der Auftrag ist die Klammer um alles: Kunde, Geräte, Termine, Dokumente, E-Mails und Rechnung.',
'p8_cap': 'Ein Auftrag am PC',
'p8_li': ['**Statusbalken oben**: Art · Abrechnung · Status, z. B. «Serviceeinsatz · Abr. offen · Läuft».',
          '[[Start]] beginnt den Servicegang und startet die Uhr.',
          '⋯ öffnet Abrechnung, Status und Administrativ/Docs (Notizen, Dokumente, Archiv).',
          '**Reiter**: Übersicht, Termine, Geräte, Verlauf. «Geräte» ist die eine Liste für Kundengeräte, Bestelltes und Material.',
          '**Nächster Schritt**: Die App sagt dir, was als Nächstes dran ist.'],
'p8_h1': 'Der Status',
'p8_p1': 'Offen › Geplant › Läuft › Abgeschlossen › Rechnung verschickt › Bezahlt. Der Status folgt von selbst den Servicegängen und der Rechnung.',
'p8_h2': 'Die Abrechnung',
'p8_p2': 'Einmal pro Auftrag, spätestens vor dem Abschluss: Wer bezahlt? Rechnung, Garantie, Garantieverlängerung oder Kulanz. Bei Rechnung: Kostenvoranschlag ja oder nein.',
'p8_tipp': 'Zu früh abgeschlossen? Im Statusbalken auf den Status tippen und «Wieder öffnen» wählen. Alle Daten bleiben.',
# Seite 9
'p9_t': 'Der Servicegang',
'p9_l': 'Der Servicegang ist das Formular für die Arbeit. Du gehst Abschnitt für Abschnitt durch; die App speichert laufend.',
'p9_cap': 'Abschnitt 1 von 11',
'p9_li': ['Oben der Abschnitt, z. B. «1 / 11 Kunde und Termin». Antippen zeigt alle Abschnitte.',
          'Der Balken zeigt, wie viel erledigt ist. Der Pfeil führt zum nächsten Abschnitt.',
          'Trifft ein Abschnitt nicht zu? «Entfällt» antippen. Auf dem Formular steht dann «entfällt».',
          'Lieber wie auf Papier? [(Stattdessen mit dem Formular)]. Erfasstes bleibt.'],
'p9_th': ['FORMULAR', 'WO', 'BESONDERS'],
'p9_rows': [('Service-Auftrag','beim Kunden','auf einer Seite: Arbeiten, Zeit, Material, Unterschrift. «{{Ausführlich}}» zeigt alle Abschnitte.'),
            ('Servicerapport','beim Kunden','ausführlich: Fehlerbild, Netzwerk, Ergebnis'),
            ('Werkstattrapport','in der Werkstatt','Annahme und Rückgabe; Zeit nachtragen statt Uhr'),
            ('Installation und Übergabe','beim Kunden','Anlage, Geräte, Verbindungen, Netzwerk, Haussteuerung, Übergabe')],
'p9_h': 'Unterschrift und Abschluss',
'p9_steps': ['Uhr stoppen (Abschnitt «Zeit» oder oben rechts).',
             'Abschnitt «Unterschrift»: Formular im Vollbild zeigen, der Kunde unterschreibt mit dem Finger.',
             '[[Servicegang abschliessen]]. Das Formular wird als PDF unter Administrativ/Docs abgelegt.'],
'p9_tipp': 'Kann der Kunde nicht unterschreiben? «Ohne Unterschrift fortfahren». Das wird auf dem Formular vermerkt.',
'p9_merke': 'Du musst nicht alles auf einmal ausfüllen. Unterbrechen ist kein Problem: Die Daten sind gespeichert.',
# Seite 10
'p10_t': 'Aufwand und Rechnung',
'p10_l': 'Aus der erfassten Arbeit wird mit wenigen Tippern die Rechnung, mit deinem Logo und in der Sprache des Kunden.',
'p10_cap': 'Mehr › Rechnungen',
'p10_h1': 'Aufwand und Kosten',
'p10_li': ['Im Auftrag [(Zum Aufwand)]: Vorarbeit, Nacharbeit und Gesamt, in Stunden und Geld.',
           'Stundenansatz wählen, Anfahrt mit Zeit und Ort, dann Material, Preise und weitere Kostenpunkte.'],
'p10_h2': 'Die Rechnung',
'p10_steps': ['Auftrag abgeschlossen? Abrechnung › Rechnung prüfen. Der Entwurf folgt dem Auftrag, bis das PDF erstellt ist.',
              'Per E-Mail mit PDF senden oder den Versand vermerken. Mit angemeldetem E-Mail-Konto geht sie direkt hinaus. In der Schweiz und in Liechtenstein trägt sie mit hinterlegter IBAN einen QR-Zahlteil.',
              'Zahlung da: [[Als bezahlt markieren]]. Überfällig: 1. oder 2. Mahnung wählen und neu senden.'],
'p10_direkt': 'Ohne Auftrag: [[+]] › {{Rechnung schreiben}} › Kunde › Positionen › PDF.',
'p10_h3': 'Die Seite «Rechnungen»',
'p10_p3': 'Unter Mehr › Rechnungen siehst du, welche Rechnungen noch verschickt werden müssen, wo die Zahlung aussteht und was zuletzt bezahlt wurde.',
'p10_h4': 'Zahlungen und Steuern',
'p10_p4': 'Unter Admin › Rechnungswesen liest du die Bankdatei (camt.053 oder camt.054) ein. Die App ordnet die Zahlungen über die Referenz den Rechnungen zu. Umsatz und MWST stehen unter Admin › Bilanz & Firma.',
'p10_merke': 'Auf Kundendokumenten steht immer der Name deiner Firma, nie der Name eines Mitarbeiters.',
# Seite 11: E-Mail
'pm_t': 'E-Mail beim Kunden',
'pm_l': 'Deine E-Mails kommen in die App und landen beim richtigen Kunden und Auftrag. Antworten, Termine bestätigen oder Rechnungen schicken geht mit wenigen Tippern.',
'pm_cap': ['Der Posteingang', 'Eine E-Mail mit Kunde'],
'pm_steps': ['Der Briefumschlag oben öffnet «E-Mail». Beim ersten Mal Adresse, Name und Passwort eintragen, dann [[Anmelden und prüfen]].',
             'Neue E-Mails holt die App beim Start und danach alle 5 Minuten. Die Zahl am Briefumschlag zeigt, wie viele neu sind.',
             'Neue E-Mail mit dem Stift unten rechts. Vorlagen setzen Anrede, Termin und Signatur ein, in der Sprache des Kunden.'],
'pm_merke': 'Die App für Android, Windows und Mac meldet sich direkt beim Anbieter an (IMAP oder POP3, dazu SMTP). Im Browser und auf dem iPhone geht das über einen eigenen Server. Gmail und Microsoft sind bewusst nicht eingebunden; dafür gibt es [(Mit Mail-App senden)].',
'pm_h1': 'Kunde und Auftrag',
'pm_p1': 'Die App ordnet selbst zu: dem Kunden über seine Adresse, dem Auftrag, wenn jemand auf deine E-Mail antwortet oder die Auftragsnummer im Betreff steht. Sonst in der E-Mail [(Zuordnen)] tippen. [(Als Auftrag übernehmen)] macht aus einer Anfrage gleich einen Auftrag.',
'pm_h2': 'Suchen',
'pm_p2': 'Die Suche oben rechts findet E-Mails nach Name, Firma, Kunden-Nr. oder Auftragsnummer. Darunter stehen passende Kunden und Aufträge: Antippen zeigt alle ihre E-Mails, [(Alle zuordnen)] ordnet die übrigen gleich zu.',
'pm_tipp': 'Jede E-Mail steht auch beim Kunden und im Verlauf des Auftrags, zusammen mit den gesendeten. So siehst du auf einen Blick, was besprochen ist.',
'pm_h3': 'Rechnungen und Rundschreiben',
'pm_p3': 'Rechnungen, Mahnungen und Kostenvoranschläge gehen mit PDF direkt aus dem Auftrag; eine Kopie liegt unter «Gesendet». Ein Rundschreiben erreicht viele Kunden auf einmal als Blindkopie, direkt über dein Konto oder mit der Mail-App. Werbung nur an Kunden, die zugestimmt haben. Erinnerungen an Termine sendet die App auf Wunsch von selbst: {{E-Mail}} › {{Einstellungen}}.',
# Seite 12: Buchhaltung (neu mit 2.28)
'bu_t': 'Buchhaltung',
'bu_l': 'Die App schlägt die Buchungen vor, du bestätigst sie. So entstehen Bilanz und Erfolgsrechnung nebenbei.',
'bu_cap': ['{{Vorschläge}}', '{{Beleg erfassen}}'],
'bu_steps': ['Einmal einrichten unter {{Admin › Bilanz & Firma › Bilanz}}. Ein eigenes Schlüsselwort schützt deine Bücher.',
             'Unter «{{Vorschläge}}» stehen Rechnungen, Zahlungen und Spesen bereit. Prüfen, dann [[Ausgewählte buchen]].',
             'Rechnung oder Quittung: [(Beleg fotografieren)] oder [(Datei wählen)]. Die App liest sie selbst, ohne Internet, auch Kassenzettel auf Papier. Kurz prüfen, dann buchen. Unterwegs: [(Beleg)] unter **+**, fotografieren und ablegen, später buchen.',
             'Kontoauszug der Bank (camt.053) als Datei wählen: Die App erkennt Zahlungen von Kunden und an Lieferanten.'],
'bu_merke': 'Gebucht wird nur, was du bestätigst. Ändert sich eine Rechnung später, schlägt die App die Korrektur vor.',
'bu_h1': 'Belege und Lieferanten',
'bu_p1': 'Der Beleg bleibt verschlüsselt bei der Buchung. Offene Lieferantenrechnungen stehen mit Fälligkeit in einer Liste; Skonto rechnet die App mit. Kommt eine Rechnung per E-Mail: dort [(In die Buchhaltung)] tippen.',
'bu_h2': '{{KI für Quittungen (freiwillig)}}',
'bu_p2': 'Kassenzettel und Rechnungen auf Papier liest die App ohne KI. Eine KI hilft zusätzlich bei Handschrift und schwierigen Fotos: auf deinem eigenen Rechner (Ollama) oder bei einem Anbieter mit deinem Schlüssel; dann geht das Bild an diesen Anbieter.',
'bu_h3': 'Für die Treuhand',
'bu_p3': 'Unter «{{Abschluss und Archiv}}» liegt alles bereit: Buchungen für Banana, Abacus oder bexio, Journal, Bilanz und die Belege als Dateien.',
'bu_tipp': 'Ohne MWST-Pflicht: in den Einstellungen der Vorschläge wählen, dass die App die MWST nicht trennt.',
# Seite 13
'p11_t': 'Team, Backup und Sicherheit',
'p11_l': 'Arbeitest du mit anderen zusammen, sieht jede Person nur, was zu ihrer Arbeit passt. Deine Daten sicherst du mit einem Klick.',
'p11_cap': 'Firma und Einstellungen',
'p11_th': ['WAS', 'ADMIN', 'MITARBEITER', 'LEHRLING'],
'p11_rows': [('Heute, Kalender, Kunden und Aufträge ansehen und bearbeiten',1,1,1),
             ('Neu erfassen, Servicegang ausfüllen, Unterschrift holen',1,1,1),
             ('Eigene Zeiterfassung und eigene Spesen',1,1,1),
             ('E-Mails schreiben, Rechnungen verschicken, mahnen',1,1,0),
             ('Preise und MWST festlegen, Zahlungen abgleichen, Bilanz',1,0,0),
             ('Benutzer, Firma, Backup, Archiv, Löschung, Protokoll',1,0,0)],
'p11_h1': 'Backup',
'p11_p1': 'Admin › Daten & Archiv › {{Automatisches Backup}}: {{Kreuze an, wohin das Backup gehen soll. Den Rest macht die App, sobald sie offen ist. Am sichersten sind zwei Orte.}} {{Auf diesem Gerät}}, {{Per E-Mail an mich selber}}, {{Auf meinen Webspace}} (Backup….json). Auf einem neuen Gerät bringen diese Datei und dein Wiederherstellungscode alles zurück, mit eigenen Codes der Wiederherstellungsschlüssel. Löscht das System die Daten, weil der Speicher fast voll ist, holt die App sie aus ihrer zweiten Kopie auf dem Gerät zurück. Das Backup braucht es trotzdem.',
'p11_h2': 'Neue Version',
'p11_p2': 'Einstellungen › App-Version. Es lassen sich nur Versionen installieren, die mit dem Schlüssel des Herausgebers unterschrieben sind. Danach verteilt der Abgleich die Version auf alle Geräte. [(App für andere Geräte)] zeigt dort die Downloads für Android, Windows und Mac.',
'p11_h3': 'Sicherheits-Merkblatt',
'p11_p3': 'Unter Admin › Daten & Archiv erstellt die App ein vertrauliches Merkblatt mit allen Spezialfunktionen zu Anmeldung, Abgleich und Notfall. Ausdrucken und zu den Codes legen.',
'p11_merke': 'Gehst du weg, tippe auf «Jetzt sperren». Passwort und Codes gibst du nie weiter.',
# Seite 14
'p12_t': 'Wörter kurz erklärt',
'p12_l': 'Die wichtigsten Begriffe der App, nach Thema.',
'p12_rows': [('Auftrag','Alles zu einem Anliegen eines Kunden, mit Nummer, Servicegängen, Dokumenten, E-Mails und einer Rechnung.'),
             ('Servicegang','Ein Einsatz mit Formular, Zeit und Unterschrift.'),
             ('Pendenz','Rückruf, Support oder Reklamation mit Frist.'),
             ('Aufwand','Zeit, Material und Kosten eines Auftrags.'),
             ('Erste Übersicht','Unverbindliche Kostenschätzung ohne Auftrag.'),
             ('KV','Kostenvoranschlag: der Preis vorab und schriftlich.'),
             ('Kulanz','Freiwillig gratis, ohne Garantie. Braucht einen Grund und wer sie bewilligt hat.'),
             ('Garantieverlängerung','Zusätzliche Garantie über die gesetzliche Dauer hinaus.'),
             ('Rundschreiben','Eine E-Mail an viele Kunden auf einmal, als Blindkopie.'),
             ('Briefanger','{{Sicher schreiben im Team und mit Eingeladenen}}'),
             ('{{Online-Termine}}','Besucher deiner Webseite wählen einen freien Termin; du bestätigst ihn in der App.'),
             ('Abgleich','Die Geräte tauschen ihre Änderungen aus: per QR-Code, Datei oder Server.'),
             ('Gerät 1','Das Hauptgerät, auf dem die App zuerst eingerichtet wurde.'),
             ('Wiederherstellungs\xadcode','Persönlich: für ein vergessenes Passwort und für dein Backup.'),
             ('Generalschlüssel','Code der Firma für Notfälle und Spezialfunktionen.'),
             ('Wiederherstellungs\xadschlüssel','Code der Firma für Backups und die Rettungsdatei.')],
# Seite 15: Land
'pl_t': 'Was die App in deinem Land kann',
'pl_l': 'Stell unter Admin › Sprache & Währung das Land deiner Firma ein. Danach passen Mahnungen, Rechtshinweise und MWST-Sätze. In allen Ländern: mehrere MWST-Sätze pro Rechnung, MWST-Abrechnung, E-Rechnung (UBL, Peppol), Bankdateien einlesen.',
'pl_th': ['LAND', 'IN DER APP'],
'pl_rows': [('Schweiz, Liechtenstein','QR-Rechnung mit Zahlteil. MWST 8,1 / 2,6 / 3,8 %, vereinbart oder vereinnahmt, mit MWST-Abrechnung; in der Schweiz auch als Datei für das Steuerportal. Mahnungen mit Verzugszins nach OR und Hinweis auf die Betreibung.'),
            ('Deutschland','MWST 19 / 7 %. Die E-Rechnung der App (UBL) ist zulässig: Empfang Pflicht seit 2025, Ausstellen ab 2027/2028. Kasse: TSE nötig; die App liest DSFinV-K-Exporte ein, ist aber keine Kasse.'),
            ('Österreich','MWST 20 / 13 / 10 %, E-Rechnung (UBL). Für Barverkäufe braucht es eine Registrierkasse (RKSV); die App ist keine.'),
            ('Luxemburg und übrige Länder','Dokumente auf Deutsch oder in der Sprache des Kunden, MWST-Sätze frei einstellbar, Mahnungen mit neutralem Rechtshinweis.')],
'pl_box': 'Die App rechnet und dokumentiert, meldet aber nichts an Behörden und ist keine zertifizierte Kasse. Steuerfragen mit der Treuhand klären.',
'pl_h': 'Startklar in sechs Schritten',
'pl_steps': ['App holen auf **github.com/Seededshee/servicemappe**: für Android, Windows und Mac oder als Datei für den Browser.',
             'Einrichten: Name und Passwort wählen, Wiederherstellungscode notieren.',
             'Firma eintragen: Name, Adresse, MWST-Nummer, Bankverbindung und Logo.',
             'Land, Sprache und Währung wählen unter Admin › Sprache & Währung.',
             'E-Mail-Konto verbinden: Briefumschlag oben.',
             'Ersten Kunden erfassen und loslegen.'],
'p12_b1h': 'FREIE SOFTWARE',
'p12_b1': 'Die David’s APP ist freie Software und gemeinfrei (Unlicense). Du darfst sie kostenlos nutzen, anpassen und weitergeben. Sie wird ohne Gewähr bereitgestellt.',
'p12_b2h': 'DEINE DATEN',
'p12_b2': 'Die Daten bleiben auf deinen Geräten. Die App braucht kein Konto bei einem Anbieter. Ein eigener Server für den Abgleich ist möglich, aber nicht nötig.',
}
# 2.37
L['p5_li']=L['p5_li']+['**Ohne IBAN** (im Ausland): im selben Feld Bank und Kontonummer eintragen; der Text steht so auf der Rechnung. Auch die Zeile unter dem Firmennamen schreibst du selbst.']
L['pl_l']=L['pl_l']+' Fehlt dein Land, wähle «{{Anderes Land}}» und trage Steuersatz und Währung selbst ein. Beträge schreibt die App, wie es im Land üblich ist (1,234.50 oder 1.234,50); auf 5 Rappen rundet sie nur in Schweizer Franken.'
L['p10_p4']=L['p10_p4']+' Bezahlt ein Kunde nach einer Mahnung auch Mahngebühr und Verzugszins, erkennt die App die Zahlung trotzdem.'
import re as _re
L['date']=_re.sub(r'(?<![0-9])26(?![0-9])','28',L['date'],count=1)
# 2.39
L['p5_li']=L['p5_li']+['**Umzug**: Zieht die Firma um oder wechselt Land und Währung, setzt du unter {{Admin › Bilanz & Firma › Umzug}} einen Stichtag. Aufträge von vorher rechnen und drucken weiter wie bisher.']
L['p10_steps']=list(L['p10_steps'])
L['p10_steps'][0]=L['p10_steps'][0]+' Arbeit und Material stehen auf einer Rechnung; getrennt verrechnen lässt sich unter «{{Weitere Angaben}}» einstellen.'
L['p10_steps'][2]=L['p10_steps'][2]+' Eine bezahlte Rechnung ändert sich nicht mehr: Was danach dazukommt, steht als «{{Noch nicht verrechnet}}» da und kommt mit einem Tippen auf eine zweite Rechnung.'
if L.get('p10_direkt'): L['p10_direkt']=L['p10_direkt']+' Zwei Aufträge, eine Rechnung: im Auftrag [(Auftrag hierher zusammenführen)].'
L['p5_p3']=L['p5_p3']+' Die Datei für den Server erzeugt die App selbst: [(Server-Datei erzeugen)].'
import re as _re9
L['date']=_re9.sub(r'(?<![0-9])28(?![0-9])','29',L['date'],count=1)

# 2.40 Datum
L['date']=_re9.sub(r'(?<![0-9])29(?![0-9])','30',L['date'],count=1)

# 2.40 Inhalt
L['p5_li']=L['p5_li'][:-1]+[L['p5_li'][-1]+' '+'Danach zeigt jede Zeile ihre eigene Währung; unter {{Admin › Bilanz & Firma › Umsatz & Steuern}} wählst du das Muster.']
L['p10_li']=L['p10_li'][:-1]+[L['p10_li'][-1]+' '+'Kleinmaterial bekommt unter {{Einstellungen › Preise}} einen festen Preis.']

# 2.41 Inhalt
L['p10_p4']=L['p10_p4']+' {{Admin › Kontrolle}} zeigt zuoberst, was nicht stimmt: überfällige Rechnungen, Erledigtes ohne Rechnung, Geld von der Bank ohne Rechnung. Darunter stehen die laufenden Zahlen und die Quartale, auch als PDF. Auf Rechnungen wird nur das Total abgerundet.'

# 2.41.1 Inhalt
L['p11_h4']='Regeln im Team'
L['p11_p4']='Was Mitarbeitende bei der Zeit von Hand eintragen, gilt erst, wenn der Admin es genehmigt hat; Gestempeltes gilt sofort. Spesen gehören in den laufenden Monat. Unter {{Frühere Stände}} holt der Admin die Produkteliste eines der letzten 14 Tage zurück; sinkt ein Lagerbestand unter 5 Stück, meldet die App, dass nachbestellt werden soll.'

# 2.42 Inhalt
L['p10_li']=[L['p10_li'][0].replace('Vorarbeit, Nacharbeit','{{Hauptarbeitsaufgaben}}, {{Zusätzliche Arbeiten}}')]+list(L['p10_li'][1:])
L['p7_p']=L['p7_p']+' {{Endkunden}}, {{Lieferanten}} und {{Partner}} stehen getrennt; jeder Eintrag kann mehrere E-Mail-Adressen haben.'
L['p9_li']=list(L['p9_li'])+['**{{Branche}}**: Unter {{Einstellungen}} › «{{Das braucht die Firma}}» wählst du deine Branche. Danach fragt der Servicegang nach dem Passenden, in der Garage etwa nach Kennzeichen und Kilometerstand, und bietet eigene Vorlagen für {{Befund}} und {{Arbeiten}}.']
L['p5_li']=list(L['p5_li'])+['**{{Firmen auf diesem Gerät}}**: Unter {{Einstellungen}} führst du bis zu 5 Firmen. Jede hat ihren eigenen Speicher und eigene Benutzer.']
L['bu_p3']=L['bu_p3']+' Unter {{Admin › Rechnungswesen}} › {{Ausgaben}} trägst du einmalige und wiederkehrende Ausgaben ein. {{Auswertung}} zeigt den Gewinn, {{Kontrolle}} die nächsten Wochen.'
_r=('{{Lohn und Personalangaben}}','Lohn, Personalangaben und Verträge liegen verschlüsselt beim Mitarbeiter; nur wer das Schlüsselwort der Bilanz kennt, sieht sie.')
L['p12_rows']=list(L['p12_rows'])+[_r]

# 2.43 Inhalt
import zus243 as _z
_z.wege(L)
L['p4_merke']=_z.saetze(L['p4_merke'],2)+' Neue Codes gibt es später unter {{Admin › Codes}}; dafür genügen der bisherige Generalschlüssel und dein Passwort.'
L['bu_steps']=[_z.saetze(L['bu_steps'][0],1)+' Sie öffnet mit deinem Admin-Konto; Mitarbeitende sehen nichts davon.']+list(L['bu_steps'][1:])
L['p12_rows']=[r for r in L['p12_rows'] if r[0]!='{{Lohn und Personalangaben}}']+[('{{Lohn und Personalangaben}}','Lohn, Personalangaben und Verträge liegen verschlüsselt beim Mitarbeiter; nur der Admin sieht sie.'),('{{Nummern}}','Unter {{Admin › Firma › Nummern}} bestimmst du für jede Art, was vor und hinter der Zahl steht.')]
L['p3_h3']='{{Zuerst einrichten}}'
L['p3_t3']='In einer neuen Firma ist manches gesperrt, bis Branche, Firmenangaben und Preise eingetragen sind. Antippen führt an die richtige Stelle. Unter {{Admin › Firma › Das braucht die Firma}} schaltest du aus, was du nicht brauchst; gelöscht wird nichts.'
L['p6_h5']='{{Farben und Hintergrund}}'
L['p6_p5']='Unter {{Einstellungen}} wählt jede Person {{Hell}}, {{Dunkel}}, {{Regenbogen}} oder {{Wie Gerät}}, dazu eine Farbe. Ein eigenes Bild hinter der Anmeldung gibt es, wenn der Admin es erlaubt.'

# 2.44 Inhalt
import zus244 as _y
_y.neu(L)
L['p5_steps'][0]=L['p5_steps'][0].rstrip()+' Sie gilt 2 Stunden.'
L['p5_steps'][1]=L['p5_steps'][1].rstrip()+' Anmelden mit dem Startpasswort.'
L['p5_steps'].insert(2,'Die App öffnet sich nach dem ersten Abgleich: über den Server oder mit einem anderen Gerät.')
L['p6_h6']='{{Gerät sperren}}'
L['p6_p6']='{{Admin › Abgleich & Geräte › Geräte}}<br>**Gerät sperren**: Die App geht dort zu, öffnen kann sie nur noch der Admin. Andere Firmen auf dem Gerät bleiben offen.<br>**Firma dort ausblenden**: Sie steht dort auf der Anmeldeseite nicht mehr zur Auswahl. Wer ihren Namen kennt, öffnet sie mit «Mehr › Andere Firma öffnen».<br>Es gilt, sobald das Gerät das nächste Mal abgleicht.'

# 2.45 Inhalt
import zus245 as _x
_x.neu(L,'de',['Fertig. Mit dem Plus oben rechts erfasst du Aufträge, Kunden und Rechnungen.', 'Als verschlossene Datei mit eigenem Passwort', 'Diese Datei und ihr Passwort getrennt aufbewahren. Wer beides hat, kommt an alle Daten.', 'Oder zuerst abschliessen und die Abrechnung später ausfüllen.', 'Verknüpfter Auftrag mit allem darin, eigene Abrechnung', 'Positionen wählen, eigene Texte, eigene Nummer', 'Auf dem Formular steht ein Strich', 'Den Katalog ändert nur der Admin. Dein Vorschlag geht an ihn.'])

# 2.46 Inhalt
import zus246 as _u
_u.neu(L,'de',['Zähl das Geld in der Kasse. Die App sagt dir, ob es stimmt.', 'Alle Stände auf einer Seite: Bankkonten, Kasse, Karte.', 'Trag bei jedem Konto einmal den Kontostand ein. Danach rechnet die App weiter.', 'Braucht den eigenen Server, wegen des Tageskurses', 'Jede Zahlung mit Kurs, und der Bestand am 31.12.', 'Jeder Tag wird von selbst abgelegt. Danach ändert sich nur noch, was der Admin bestätigt.', 'Zur Reparatur gehört ein Kostenvoranschlag.', 'Die Unterschrift gilt auch für die Tage, an denen der Kunde nicht vor Ort war.', 'Steht hervorgehoben bei der Unterschrift und auf dem Rapport. Leer heisst: kein Satz.', 'Einsehbar bei der Unterschrift. Sie hängen auch an jedem Rapport.', 'Oder zuerst abschliessen und die Abrechnung später ausfüllen.', 'Sprache & Währung', 'Firma', 'Alle tippen die Datei an und wählen David’s APP.', 'Wer selber etwas geändert hat, sendet auch einmal.', 'Alle Geräte gleichen sich von selbst ab, ohne eigenen Server. Es braucht nur ein E-Mail-Postfach, am besten eines nur dafür.', 'Extrastunden zählen erst, wenn der Admin sie genehmigt hat.', 'Einmal eintragen genügt. An diesen Tagen ist für alle frei.'])
