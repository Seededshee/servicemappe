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
| Unbounded (Schrift, im Messenger) | – | Schriftzug «Funkbox» im Messenger | SIL Open Font License 1.1 | https://github.com/googlefonts/unbounded |
| Hanken Grotesk (Schrift) | – | Schrift der App | SIL Open Font License 1.1 | https://github.com/marcologous/hanken-grotesk |
| Cardo (Schrift, Teilmenge) | – | Schrift in Rechnungen und Briefen | SIL Open Font License 1.1, © 2002–2011 David J. Perry | https://scripts.sil.org/cardo |
| Carlito (Schrift, Teilmenge) | – | Schrift der Formularvorlagen | SIL Open Font License 1.1, © 2010–2013 tyPoland Łukasz Dziedzic | https://github.com/googlefonts/carlito |
| @pdf-lib/fontkit | 1.1.1 | eigene Schriften in PDFs einbetten | MIT, © Devon Govett und pdf-lib-Autoren | https://github.com/Hopding/fontkit |
| Liberation Sans / Liberation Serif (Schrift, Teilmenge) | 2.1 | Kundendokumente in kyrillischer Schrift | SIL Open Font License 1.1, © 2012 Red Hat, Inc. | https://github.com/liberationfonts/liberation-fonts |

Für die Anleitung (`anleitungen/Anleitung.pdf`) wurde die Schrift **Inter** verwendet (SIL Open Font License 1.1, © The Inter Project Authors, https://github.com/rsms/inter).

Beim Bauen der Apps kommen dazu (ausser acorn nicht im Repository enthalten, werden von npm und Cargo geladen):

- **acorn** 8.19.2 (liest JavaScript; nur beim Zusammensetzen der App, `app-quellcode/bausteine/werkzeug`): MIT, © acorn-Autoren, https://github.com/acornjs/acorn
- **Capacitor** (Android-App): MIT, © Ionic, https://github.com/ionic-team/capacitor
- **Tauri** (Windows-App): MIT oder Apache-2.0, © The Tauri Programme within The Commons Conservancy, https://github.com/tauri-apps/tauri

«QR Code» ist eine eingetragene Marke der DENSO WAVE INCORPORATED.
