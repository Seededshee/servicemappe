# Startbild

Das Graffiti beim Anmelden. In der App steckt es im Baustein `start243` (`../bausteine/js`).

| Datei | Was sie macht |
|---|---|
| `mauer.py` | rechnet die Backsteinmauer, schreibt `mauer.webp` |
| `relief.py` | Licht und Fugen für die aufgesprühte Farbe, schreibt `relief.webp` (braucht vorher `mauer.py`) |
| `texte.py` | der Spruch und das verdrehte «Business» in jeder der 33 Sprachen |
| `sprachen.py` | setzt die Sprüche und schreibt die Buchstaben als Umrisse nach `graf.json` |

Einen Spruch ändern: `texte.py` anpassen, `sprachen.py` ausführen, `graf.json` in den Baustein übernehmen.

Die Schriften liegen nicht hier. `sprachen.py` erwartet sie als WOFF2 aus den npm-Paketen `@fontsource/…` unter `npm/x/<name>/files`.
Namen und Lizenzen (alle SIL Open Font License 1.1): [THIRD_PARTY_NOTICES.md](../../infos/rechtliches/THIRD_PARTY_NOTICES.md).

Braucht: Python 3, numpy, scipy, Pillow, fontTools, uharfbuzz.
