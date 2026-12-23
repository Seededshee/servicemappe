# Was liegt wo, selbst bauen

```
├── anleitungen/     ← Readme.txt, Anleitung.txt und alle PDFs (Deutsch)
│   └── sprachen/    ← App-Anleitung als PDF in 32 Sprachen
├── app-quellcode/   ← die App (www/index.html) und alles zum Bauen
├── funkbox/         ← der Messenger einzeln (funkbox.php) und der Quellcode der sync.php
│   └── anleitungen/ ← Anleitung Messenger als PDF in 32 Sprachen
└── infos/           ← Video, Steuern je Land, diese Seite
    ├── bilder/      ← Logo und Schemas fürs README
    └── rechtliches/ ← Lizenzen der eingebauten fremden Bibliotheken
```

Die fertigen Apps (APK, Setup-EXE, Mac-DMG) und die App als HTML-Datei liegen unter [Releases](https://github.com/Seededshee/servicemappe/releases).

**Selbst bauen:** GitHub Actions bauen APK (`android.yml`, Capacitor), Setup-EXE (`windows.yml`, Tauri) und Mac-DMG (`mac.yml`, Tauri) bei jedem Push. Neue Version: in `app-quellcode/www/index.html` oben `servicemappe-build`, `-version` und `-stand` anpassen, pushen. Eigene Ausgabe mit eigenem Signierschlüssel:

<details><summary>Schritte anzeigen</summary>

```bash
keytool -genkeypair -alias davidsapp -keyalg RSA -keysize 4096 -validity 10950 \
        -storetype PKCS12 -keystore release.p12 -dname "CN=Meine Ausgabe"
openssl pkcs12 -in release.p12 -nocerts -nodes -out privat.pem
cd app-quellcode
node scripts/schluessel-einsetzen.mjs www/index.html privat.pem
node scripts/signieren.mjs www/index.html privat.pem
```

GitHub-Secrets für signierte Builds: `ANDROID_KEYSTORE_BASE64` (`base64 -w0 release.p12`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`. Wer den Schlüssel wechselt, muss die App auf den Geräten neu installieren.
</details>

[← zurück](../README.md)
