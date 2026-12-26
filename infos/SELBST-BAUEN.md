# Was liegt wo, selbst bauen

```
├── anleitungen/     ← Readme.txt, Anleitung.txt und alle PDFs (Deutsch)
│   └── sprachen/    ← App-Anleitung als PDF in 32 Sprachen
├── app-quellcode/   ← die App und alles zum Bauen
│   ├── bausteine/   ← die App in Teilen: Programm, 32 Sprachen, Vorlagen; bauen.py setzt sie zusammen
│   └── tests/       ← pruefen.py bedient die App von selbst und rechnet nach
├── breo/            ← der Messenger Breo einzeln (breo.php) und der Quellcode der sync.php
│   └── anleitungen/ ← Anleitung Messenger als PDF in 32 Sprachen
└── infos/           ← Video, Steuern je Land, diese Seite
    ├── bilder/      ← Logo und Schemas fürs README
    └── rechtliches/ ← Lizenzen der eingebauten fremden Bibliotheken
```

Die fertigen Apps (APK, Setup-EXE, Mac-DMG) und die App als HTML-Datei liegen unter [Releases](https://github.com/Seededshee/servicemappe/releases), die neueste immer unter [«aktuell»](https://github.com/Seededshee/servicemappe/releases/tag/aktuell).

**Etwas ändern:** Die App liegt in Teilen unter [`app-quellcode/bausteine`](../app-quellcode/bausteine/). Dort steht, welche Datei wofür ist; `python3 app-quellcode/bausteine/bauen.py` macht daraus die fertige `app-quellcode/www/index.html`.

**Selbst bauen:** Bei jedem Push prüft GitHub zuerst die App (`pruefen.yml`: Rechnung, Buchhaltung, Backup, alte Daten, Tempo, alle Sprachen). Ist alles in Ordnung, entstehen APK (`android.yml`, Capacitor), Setup-EXE (`windows.yml`, Tauri) und Mac-DMG (`mac.yml`, Tauri). `android-probe.yml` und `windows-probe.yml` bedienen die fertige App auf einem Android-Gerät und auf Windows (von Hand unter Actions starten). Neue Version: oben in `app-quellcode/bausteine/gerippe.html` `servicemappe-build`, `-version` und `-stand` anpassen, pushen. Eigene Ausgabe mit eigenem Signierschlüssel:

<details><summary>Schritte anzeigen</summary>

```bash
keytool -genkeypair -alias davidsapp -keyalg RSA -keysize 4096 -validity 10950 \
        -storetype PKCS12 -keystore release.p12 -dname "CN=Meine Ausgabe"
openssl pkcs12 -in release.p12 -nocerts -nodes -out privat.pem
cd app-quellcode
python3 bausteine/bauen.py
node scripts/schluessel-einsetzen.mjs www/index.html privat.pem
python3 bausteine/zerlegen.py www/index.html      # der neue Schlüssel steht jetzt auch in den Bausteinen
```

Unterschrieben wird beim Bauen auf GitHub. GitHub-Secrets dafür: `ANDROID_KEYSTORE_BASE64` (`base64 -w0 release.p12`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`. Wer den Schlüssel wechselt, muss die App auf den Geräten neu installieren.
</details>

[← zurück](../README.md)
