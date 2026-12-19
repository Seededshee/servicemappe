# Steuern, E-Rechnung und Kasse je Land

Stand Dezember 2026. Die App rechnet und dokumentiert, meldet aber **nichts live an Behörden** und ist **keine zertifizierte Kasse**. Steuerfragen mit dem Treuhänder klären.

**Für alle Länder:** mehrere MWST-Sätze pro Rechnung (Satz pro Position, Normalsatz unter Admin › Firma, weitere unter Admin › Sprache & Währung), MWST-Abrechnung je Satz, E-Rechnung UBL 2.1 / Peppol BIS 3.0 (wird nach dem Erzeugen wieder eingelesen und nachgerechnet), Einlesen von Bankdateien (camt), Zahlungslisten (CSV), DSFinV-K und Antworten auf E-Rechnungen. Das «Land der Firma» (Admin › Sprache & Währung) steuert Rechtshinweise in Mahnungen und zeigt die Pflichten des Landes.

| Land | Stand in der App |
|---|---|
| 🇨🇭 Schweiz, 🇱🇮 Liechtenstein | Vollständig: QR-Rechnung, MWST vereinbart oder vereinnahmt, Sätze 8,1 / 2,6 / 3,8 / 0 %, Mahnungen mit OR/SchKG. |
| 🇩🇪 Deutschland | E-Rechnung der App (UBL) ist zulässig (Empfang Pflicht seit 2025, Ausstellen ab 2027/2028). Sätze 19 / 7 / 0 %. Kasse: TSE und DSFinV-K nötig, die App liest nur DSFinV-K-Exporte ein. |
| 🇦🇹 Österreich | Sätze 20 / 13 / 10 / 0 %, E-Rechnung UBL. Kasse: Registrierkasse (RKSV) nötig, die App ist keine. |
| 🇮🇹 Italien | FatturaPA (XML) mit Prüfung, je MWST-Satz, Natura, Bollo virtuale und Regime forfettario; Antworten des SdI und .p7m einlesen. Hochladen von Hand im Portal «Fatture e Corrispettivi». Kasse: RT nötig. |
| 🇪🇸 Spanien | Sprache, Dokumente und Sätze 21 / 10 / 4 / 0 % fertig. Verifactu (Pflicht ab 1.1.2027 bzw. 1.7.2027): Datensätze «RegistroAlta» und «RegistroAnulacion» als XML mit Hash-Kette (Huella, SHA-256), NIF-Prüfung, Prüfung nach dem Erzeugen, QR-Code auf der Rechnung freiwillig (Schnittstellen › Verifactu). Die App übermittelt **nicht** an die AEAT und ist nicht als Verifactu-Software zertifiziert: Übermittlung über zugelassene Software oder den Gestor. |
| 🇫🇷 Frankreich | E-Rechnung über eine zugelassene Plattform (PA) ab 1.9.2026 bzw. 1.9.2027; die UBL-Datei der App kann dort hochgeladen werden. Kasse: NF525. |
| 🇧🇪 Belgien | Sprachen Nederlands und Français fertig, Sätze 21 / 12 / 6 / 0 %. E-Rechnung B2B über Peppol seit 2026: UBL-Datei der App über einen Peppol-Zugangspunkt senden. Mahnungen mit neutralem Rechtshinweis; Hinweis: bei Privatkunden erste Mahnung kostenlos, danach 14 Tage Frist (Buch XIX WER). Kasse: GKS nur Gastronomie. |
| 🇳🇱 Niederlande | Sprache, Dokumente und Sätze 21 / 9 / 0 % fertig, E-Rechnung UBL (Peppol BIS) für Behörden; B2B-Pflicht geplant ab 1.7.2030. Keine Kassenpflicht. |
| 🇳🇬 Nigeria | Sprachen English, Hausa, Yorùbá und Igbo fertig, Sätze 7,5 / 0 % (0 % für Grundnahrungsmittel, Medizin, Bildung). E-Rechnung über das MBS der NRS: grosse Firmen seit 2025/2026, mittlere ab 1.7.2026, kleine (unter ₦1 Mrd. Umsatz) ab 1.7.2027. Die App übermittelt nicht; ihre UBL-Datei (Peppol BIS) über einen zugelassenen Dienst einreichen. Mahnungen mit neutralem Rechtshinweis. |
| 🇸🇦 🇦🇪 🇪🇬 🇴🇲 🇯🇴 🇲🇦 🇩🇿 🇹🇳 🇱🇾 Arabische Länder | Sprache Arabisch fertig (dazu English bzw. Français), Länderhinweise je Land: Saudi-Arabien 15 % mit FATOORA (ZATCA), VAE 5 % mit Peppol ab 1.1.2027 bzw. 1.7.2027, Ägypten 14 % mit E-Rechnung und E-Quittung der ETA, Oman 5 % mit Fawtara ab 1.4.2027 bzw. 1.10.2027, Jordanien 16 % mit JoFotara, Marokko 20 / 10 %, Algerien 19 / 9 %, Tunesien 19 / 13 / 7 % mit TTN; Libyen, Katar, Kuwait, Irak ohne MWST. Die App übermittelt nirgends. |
| 🇮🇳 Indien | Sprache Hindi fertig (dazu English), GST-Sätze 18 / 5 / 40 / 0 % wählbar. E-Rechnung (IRN) ab ₹5 crore Umsatz über das IRP; die App übermittelt nicht. |
| 🇵🇱 Polen | Sprache Polski fertig (dazu English), Währung PLN, Sätze 23 / 8 / 5 / 0 %. KSeF ist Pflicht (grosse Firmen seit 1.2.2026, alle übrigen seit 1.4.2026; Sanktionen erst ab 31.12.2027). Die App erzeugt kein FA(3) und übermittelt nicht: Rechnung in der kostenlosen Aplikacja Podatnika KSeF erfassen. |
| 🇵🇭 Philippinen | Sprache Filipino fertig (dazu English), Währung PHP, MWST 12 / 0 %. E-Rechnung über das EIS des BIR, Frist bis 31.12.2026 (RMC 98-2026); die App übermittelt nicht. |
| 🇹🇼 Taiwan, 🇭🇰 Hongkong, 🇲🇴 Macau | Sprache Chinesisch (traditionell) fertig (dazu English), Währungen TWD / HKD / MOP. Taiwan: 5 % mit elektronischer Rechnung (eGUI) seit 1.1.2021, die App ist nicht angebunden. Hongkong und Macau: keine MWST (Normalsatz 0 %). |
| 🇮🇷 Iran, 🇦🇫 Afghanistan | Sprache Persisch fertig (rechts nach links, Datum im persischen Kalender, dazu English), Währungen IRR / AFN. Iran: MWST 10 %; Pflichten zu elektronischen Rechnungen mit dem Treuhänder klären. GitHub ist im Iran nur eingeschränkt erreichbar: App-Datei und APK direkt weitergeben. |
| 🇸🇪 Schweden | Sprache Svenska fertig (dazu English), Währung SEK, Sätze 25 / 12 / 6 / 0 %. E-Rechnung an Behörden über Peppol Pflicht seit 2019, die UBL-Datei der App (Peppol BIS) passt dafür; zwischen Firmen freiwillig, mit Zustimmung des Empfängers (eine staatliche Untersuchung zur Pflicht läuft bis Ende November 2027). Kasse: Kassenregister mit Kontrolleinheit. |
| 🇳🇴 Norwegen | Sprache Norsk (Bokmål) fertig (dazu English), Währung NOK, Sätze 25 / 15 / 12 / 0 %. E-Rechnung zwischen Firmen über Peppol (EHF) ab 1.1.2027, wenn der Empfänger im ELMA-Register steht; Empfang ab 2030 Pflicht. Die UBL-Datei der App über einen Peppol-Zugangspunkt senden. Kasse: zertifiziertes Kassensystem. |
| 🇮🇸 Island | Sprache Íslenska fertig (dazu English), Währung ISK (ohne Nachkommastellen), Sätze 24 / 11 / 0 %. E-Rechnung an Behörden über Peppol; zwischen Firmen freiwillig mit Zustimmung des Empfängers, die UBL-Datei der App ist zulässig. Kasse: Registrierkasse nach Verordnung 50/1993. |
| 🇨🇿 Tschechien | Sprache Čeština fertig (dazu English), Währung CZK, Sätze 21 / 12 / 0 %. Kasse: EET 2.0 ab 1.1.2027 (Barverkäufe und andere Zahlungen vor Ort werden der Finanzverwaltung gemeldet); die App meldet nicht. |
| 🇸🇰 Slowakei | Sprache Slovenčina fertig (dazu English), Währung EUR, Sätze 23 / 19 / 5 / 0 %. E-Rechnung zwischen Firmen im Inland Pflicht ab 1.1.2027, über Peppol (Peppol BIS): die UBL-Datei der App über einen zertifizierten Peppol-Anbieter senden. Kasse: eKasa. |
| 🇸🇮 Slowenien | Sprache Slovenščina fertig (dazu English), Währung EUR, Sätze 22 / 9,5 / 5 / 0 %. Kasse: Fiskalisierung (FURS) für Bar- und Kartenzahlungen. E-Rechnung zwischen Firmen Pflicht ab 1.1.2028. |
| 🇲🇰 Nordmazedonien | Sprache Македонски fertig (dazu English), Währung MKD, Sätze 18 / 10 / 5 / 0 %. Kasse: Fiskalisierung. |
| 🇹🇷 Türkei | Rechnungen müssen elektronisch sein (e-Fatura / e-Arşiv), die App übermittelt nicht. Kasse: ÖKC. |
| 🇵🇹 Portugal, 🇭🇺 Ungarn, 🇷🇴 Rumänien, 🇭🇷 Kroatien | Staatliche Pflichtsysteme (zertifizierte Software, KSeF, NAV, e-Factura, Fiskalizacija) deckt die App nicht ab; die App zeigt die kostenlose offizielle Lösung an. |
| Übrige Länder | Rechnungen mit neutralen Rechtshinweisen und frei einstellbaren MWST-Sätzen. |

Unter **Land der Firma** zeigt die App für jedes Land die fertigen Landessprachen für Dokumente, z. B. Australien, Grossbritannien, Irland, Südafrika, Ghana, Kenia: English; USA: English, Español; Mexiko, Argentinien: Español; Luxemburg: Français, Deutsch; Bosnien und Herzegowina: Hrvatski. Länder, deren Sprache noch fehlt (z. B. Dänemark, Japan, Korea), erhalten Dokumente in einer der fertigen Sprachen, meist English.

[← zurück](../README.md)
