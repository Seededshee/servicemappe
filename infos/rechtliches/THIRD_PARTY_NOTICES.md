# Fremde Bestandteile

Die David’s APP (Bausteine in `app-quellcode/bausteine`) enthält die folgenden Bibliotheken und Schriften anderer Autorinnen und Autoren.
Sie stehen unter ihren eigenen, freien Lizenzen. Die Lizenztexte liegen im Ordner [`LICENSES/`](LICENSES/).

| Bestandteil | Version | Zweck | Lizenz | Quelle |
|---|---|---|---|---|
| pdf-lib (mit pako und tslib) | 1.17.1 | PDF-Dokumente erzeugen | MIT; tslib: Apache-2.0, © Microsoft Corporation | https://github.com/Hopding/pdf-lib |
| pdf.js | 6.2.108 | PDF-Dateien in der App anzeigen | Apache-2.0, © Mozilla Foundation | https://github.com/mozilla/pdf.js |
| qrcode-generator | – | QR-Codes erzeugen (Abgleich, QR-Rechnung, Messenger) | MIT, © 2009 Kazuhiko Arase | https://github.com/kazuhikoarase/qrcode-generator |
| zxing-wasm | 3.1.9 | QR-Codes auf Fotos und in PDF lesen (Belege, Einladung) | MIT, © 2023 Ze-Zheng Wu | https://github.com/Sec-ant/zxing-wasm |
| zxing-cpp (darin enthalten) | – | dasselbe | Apache-2.0, © ZXing authors, Axel Waggershauser und weitere | https://github.com/zxing-cpp/zxing-cpp |
| jsQR | 1.4.0 | QR-Codes lesen (Kamera, Bilder, Messenger) | Apache-2.0, © Cosmo Wolfe | https://github.com/cozmo/jsQR |
| Tesseract OCR | 5 | Texterkennung für Belege auf Papier, als WebAssembly aus tesseract.js-core | Apache-2.0, © Google Inc., HP Inc. und weitere Tesseract-Autoren | https://github.com/tesseract-ocr/tesseract |
| tesseract.js-core | 6.1.2 | Tesseract für den Browser gebaut | Apache-2.0, © Jerome Wu und weitere | https://github.com/naptha/tesseract.js-core |
| tessdata_fast (Netze Latin, Cyrillic, Arabic, Devanagari, HanT, Japanese, Thai) | 4.1 | Schrifterkennung; geändert: ohne Wörterlisten, nur Netz und Zeichensatz | Apache-2.0, © Google Inc. | https://github.com/tesseract-ocr/tessdata_fast |
| Leptonica, zlib, libpng, libjpeg, libtiff, libwebp, giflib (in tesseract.js-core enthalten) | – | Bilder für Tesseract lesen | BSD-2-Clause, zlib, libpng, IJG, libtiff, BSD-3-Clause, MIT: [Texterkennung.txt](LICENSES/Texterkennung.txt) | http://www.leptonica.org |
| Exo 2 (Schrift, Teilmengen) | – | Schrift im Messenger Briefanger | SIL Open Font License 1.1, © The Exo 2 Project Authors | https://github.com/googlefonts/Exo-2.0 |
| Hanken Grotesk (Schrift) | – | Schrift der App | SIL Open Font License 1.1 | https://github.com/marcologous/hanken-grotesk |
| Cardo (Schrift, Teilmengen; ergänzende Buchstaben als «CardoZusatz») | – | Schrift in Rechnungen und Briefen | SIL Open Font License 1.1, © 2002–2011 David J. Perry | https://scripts.sil.org/cardo |
| Carlito (Schrift, Teilmenge) | – | Schrift der Formularvorlagen | SIL Open Font License 1.1, © 2010–2013 tyPoland Łukasz Dziedzic | https://github.com/googlefonts/carlito |
| @pdf-lib/fontkit | 1.1.1 | eigene Schriften in PDFs einbetten | MIT, © Devon Govett und pdf-lib-Autoren | https://github.com/Hopding/fontkit |
| Liberation Sans / Liberation Serif (Schrift, Teilmengen; auch in «DavidsZeichen» und «DavidsDevanagari») | 2.1 | Kundendokumente in weiteren Sprachen, Griechisch, Zeichen | SIL Open Font License 1.1, © 2012 Red Hat, Inc. | https://github.com/liberationfonts/liberation-fonts |
| DejaVu Sans / DejaVu Serif (Schrift, Teilmengen; auch in «DavidsZeichen» und «DavidsDevanagari») | 2.37 | Dokumente auf Arabisch, Persisch, Hausa, Yorùbá und Igbo, Zeichen | [DejaVu.txt](LICENSES/DejaVu.txt) (Bitstream Vera, Arev; Änderungen gemeinfrei) | https://dejavu-fonts.github.io |
| Noto Sans Devanagari (Schrift, Teilmenge, geändert als «DavidsDevanagari») | – | Dokumente auf Hindi | SIL Open Font License 1.1, © 2022 The Noto Project Authors | https://github.com/notofonts/devanagari |
| Noto Sans CJK TC, Noto Sans JP (Schrift, Teilmengen) | – | Dokumente auf Chinesisch und Japanisch | SIL Open Font License 1.1, © 2014–2021 Adobe | https://github.com/notofonts/noto-cjk |
| Sarabun (Schrift, Teilmenge) | – | Dokumente auf Thai | SIL Open Font License 1.1, © The Sarabun Project Authors | https://github.com/cadsondemak/Sarabun |
| Freckle Face (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2012 Brian J. Bonislawsky (Astigmatic) | https://fonts.google.com/specimen/Freckle+Face |
| Kaushan Script (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2011 Pablo Impallari, Igino Marini | https://fonts.google.com/specimen/Kaushan+Script |
| Shantell Sans (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2022 The Shantell Sans Project Authors | https://github.com/arrowtype/shantell-sans |
| Pacifico (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2018 The Pacifico Project Authors | https://github.com/googlefonts/Pacifico |
| Lalezar (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2015 The Lalezar Project Authors | https://github.com/BornaIz/Lalezar |
| Rakkas (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2016 Zeynep Akay | https://github.com/zeynepakay/Rakkas |
| Baloo 2 (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2019 The Baloo 2 Project Authors | https://github.com/EkType/Baloo2 |
| Tillana (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2014 Indian Type Foundry | https://fonts.google.com/specimen/Tillana |
| WDXL Lubrifont TC (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2025 The WDXL Lubrifont Project Authors | https://github.com/NightFurySL2001/WD-XL-font |
| Yuji Boku (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2021 The Yuji Project Authors | https://github.com/Kinutafontfactory/Yuji |
| Reggae One (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2020 The Reggae Project Authors | https://github.com/fontworks-fonts/Reggae |
| Yusei Magic (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2020 The Yusei Magic Project Authors | https://github.com/tanukifont/YuseiMagic |
| Kanit (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2020 The Kanit Project Authors | https://github.com/cadsondemak/kanit |
| Pattaya (Schrift, einzelne Buchstaben als Umrisse) | – | Graffiti auf dem Startbild | SIL Open Font License 1.1, © 2015 Cadson Demak, © 2010 Pablo Impallari | https://fonts.google.com/specimen/Pattaya |

Daten:

| Bestandteil | Stand | Zweck | Bedingungen | Quelle |
|---|---|---|---|---|
| Amtliches Ortschaftenverzeichnis (Postleitzahlen und Orte der Schweiz und Liechtensteins) | September 2026 | Vorschläge bei Adressen | frei nutzbar, auch gewerblich, mit Quellenangabe: **Bundesamt für Landestopografie swisstopo** | https://www.swisstopo.admin.ch/en/official-directory-of-towns-and-cities, bezogen über das npm-Paket `@jobmate/commute` 0.2.0 (MIT) |
| Tageskurse, nur über den eigenen Server (`sync.php` ab Version 12) | am Tag geholt, nicht mitgeliefert | Belege und Konten in anderer Währung, Krypto | die Quelle steht in der App bei jedem Kurs: **Bundesamt für Zoll und Grenzsicherheit BAZG**, **Europäische Zentralbank**, **Coinbase**, **CoinGecko** | https://www.bazg.admin.ch, https://www.ecb.europa.eu, https://www.coinbase.com, https://www.coingecko.com |
| Tageskurse ohne eigenen Server | am Tag geholt, nicht mitgeliefert | Währungen (ohne Krypto) | Kurse der Zentralbanken über den freien Dienst **Frankfurter** | https://frankfurter.dev |

Für die Anleitung (`anleitungen/Anleitung.pdf`) wurde die Schrift **Inter** verwendet (SIL Open Font License 1.1, © The Inter Project Authors, https://github.com/rsms/inter).

Beim Bauen der Apps kommen dazu (ausser acorn nicht im Repository enthalten, werden von npm und Cargo geladen):

- **acorn** 8.19.2 (liest JavaScript; nur beim Zusammensetzen der App, `app-quellcode/bausteine/werkzeug`): MIT, © acorn-Autoren, https://github.com/acornjs/acorn
- **Capacitor** (Android-App): MIT, © Ionic, https://github.com/ionic-team/capacitor
- **Tauri** (Windows-App): MIT oder Apache-2.0, © The Tauri Programme within The Commons Conservancy, https://github.com/tauri-apps/tauri

«QR Code» ist eine eingetragene Marke der DENSO WAVE INCORPORATED.
