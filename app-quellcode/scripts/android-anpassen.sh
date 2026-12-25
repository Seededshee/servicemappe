#!/usr/bin/env bash
# Passt das von Capacitor erzeugte Android-Projekt an David’s APP an.
# Läuft nach «npx cap add android» (in GitHub Actions automatisch, lokal von Hand).
# Jeder Schritt prüft, ob die Stelle im Projekt so aussieht wie erwartet; sonst gibt es einen Hinweis statt eines Abbruchs.
set -euo pipefail
cd "$(dirname "$0")/.."
A=android/app
RES=$A/src/main/res
MAN=$A/src/main/AndroidManifest.xml
FARBE='#0E5F69'
hinweis(){ echo "  HINWEIS: $*"; }
[ -f "$MAN" ] || { echo "Fehlt: $MAN – zuerst «npx cap add android» ausführen."; exit 1; }

echo "1. Version aus www/index.html übernehmen"
BUILD=$(grep -o 'name="servicemappe-build" content="[0-9]*"' www/index.html | head -1 | grep -o '[0-9][0-9]*' || true)
VER=$(grep -o 'name="servicemappe-version" content="[^"]*"' www/index.html | head -1 | sed 's/.*content="//;s/"$//' || true)
[ -n "$BUILD" ] && [ -n "$VER" ] || { echo "Version in www/index.html nicht gefunden."; exit 1; }
G=$A/build.gradle; [ -f "$G" ] || G=$A/build.gradle.kts
sed -i -E "s/(versionCode[ =]+)[0-9]+/\1$BUILD/; s/(versionName[ =]+)\"[^\"]*\"/\1\"$VER\"/" "$G"
grep -Eq "versionCode[ =]+$BUILD" "$G" && grep -Eq "versionName[ =]+\"$VER\"" "$G" || { echo "versionCode/versionName liessen sich nicht setzen ($G)."; exit 1; }
echo "   Version $VER, versionCode $BUILD"

echo "1b. Übersetzer (Google ML Kit, auf dem Gerät)"
if ! grep -q "com.google.mlkit:translate" "$G"; then
  if grep -qE '^dependencies[[:space:]]*\{' "$G"; then
    sed -i -E '0,/^dependencies[[:space:]]*\{/s//&\n    implementation "com.google.mlkit:translate:17.0.3"/' "$G"
  fi
fi
grep -q "com.google.mlkit:translate" "$G" || { echo "ML Kit liess sich nicht eintragen ($G)."; exit 1; }
echo "   ok: ML Kit Translate"
# Für welche Prozessoren: 64 Bit (heute üblich) und 32 Bit (ältere und günstige Handys, manche Tablets und TV-Boxen); im Probelauf zusätzlich x86_64
ABIS=${ABIS:-'"arm64-v8a", "armeabi-v7a"'}
if ! grep -q "abiFilters" "$G" && grep -qE '^[[:space:]]*defaultConfig[[:space:]]*\{' "$G"; then
  sed -i -E "0,/^([[:space:]]*)defaultConfig[[:space:]]*\{/s//&\n        ndk { abiFilters $ABIS }/" "$G"
fi
grep -q 'abiFilters "arm64-v8a", "armeabi-v7a"' "$G" && echo "   ok: Handys mit 64 und 32 Bit ($ABIS)" || hinweis "abiFilters nicht gesetzt: APK bleibt gross."
# Programmteile (.so) gepackt in die APK legen: kleinerer Download, Android packt sie bei der Installation aus
if ! grep -q "useLegacyPackaging" "$G" && grep -qE '^android[[:space:]]*\{' "$G"; then
  sed -i -E '0,/^android[[:space:]]*\{/s//&\n    packaging { jniLibs { useLegacyPackaging = true } }/' "$G"
fi
grep -q "useLegacyPackaging" "$G" && echo "   ok: Programmteile komprimiert" || hinweis "useLegacyPackaging nicht gesetzt: APK bleibt grösser."

echo "2. App-Symbol"
for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do mkdir -p "$RES/mipmap-$d"; cp android-res/mipmap-$d/*.png "$RES/mipmap-$d/"; done
mkdir -p "$RES/mipmap-anydpi-v26"; cp android-res/mipmap-anydpi-v26/*.xml "$RES/mipmap-anydpi-v26/"
DEF=$(grep -rl '<color name="ic_launcher_background">' "$RES"/values*/ 2>/dev/null || true)
if [ -n "$DEF" ]; then
  for f in $DEF; do sed -i -E "s|(<color name=\"ic_launcher_background\">)[^<]*(</color>)|\1$FARBE\2|" "$f"; done
else
  printf '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">%s</color>\n</resources>\n' "$FARBE" > "$RES/values/ic_launcher_background.xml"
fi

echo "3. Startbild"
find "$RES" -name 'splash.png' -delete
for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do mkdir -p "$RES/drawable-$d"; cp android-res/drawable-$d/app_splash_logo.png "$RES/drawable-$d/"; done
mkdir -p "$RES/drawable"; cp android-res/drawable/splash.xml android-res/drawable/kurz_*.xml "$RES/drawable/"   # Startbild und Symbole der Kurzbefehle
S=$RES/values/styles.xml
if [ -f "$S" ] && grep -q 'parent="Theme.SplashScreen"' "$S" && grep -q '@drawable/splash</item>' "$S"; then
  grep -q 'windowSplashScreenBackground' "$S" || sed -i -E 's|^([[:space:]]*)(<item name="android:background">@drawable/splash</item>)|\1\2\n\1<item name="windowSplashScreenBackground">@color/ic_launcher_background</item>|' "$S"
else
  hinweis "styles.xml anders als erwartet: Android-12-Startbild bleibt Standard."
fi

echo "4. Manifest: Kamera, Mikrofon, Speichern in «Documents», keine Google-Sicherung"
recht(){ grep -q "$1" "$MAN" || sed -i "s|</manifest>|    $2\n</manifest>|" "$MAN"; }
recht 'android.permission.CAMERA"' '<uses-permission android:name="android.permission.CAMERA" />'
recht 'android.hardware.camera"' '<uses-feature android:name="android.hardware.camera" android:required="false" />'
recht 'android.permission.RECORD_AUDIO"' '<uses-permission android:name="android.permission.RECORD_AUDIO" />'   # Messenger: Sprachnotizen, Videos mit Ton
recht 'MODIFY_AUDIO_SETTINGS' '<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />'
recht 'android.hardware.microphone"' '<uses-feature android:name="android.hardware.microphone" android:required="false" />'
recht 'USE_BIOMETRIC' '<uses-permission android:name="android.permission.USE_BIOMETRIC" />'   # Schnell entsperren (Plugin «Schloss»)
recht 'USE_FINGERPRINT' '<uses-permission android:name="android.permission.USE_FINGERPRINT" android:maxSdkVersion="28" />'
recht 'WRITE_EXTERNAL_STORAGE' '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />'
recht 'READ_EXTERNAL_STORAGE' '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="29" />'
if grep -q 'android:allowBackup=' "$MAN"; then sed -i -E 's|android:allowBackup="[^"]*"|android:allowBackup="false"|' "$MAN"
else sed -i 's|<application|<application\n        android:allowBackup="false"|' "$MAN"; fi
mkdir -p "$RES/xml"; cp android-res/xml/data_extraction_rules.xml "$RES/xml/"
grep -q 'android:dataExtractionRules' "$MAN" || sed -i 's|<application|<application\n        android:dataExtractionRules="@xml/data_extraction_rules"|' "$MAN"
grep -q 'requestLegacyExternalStorage' "$MAN" || sed -i 's|<application|<application\n        android:requestLegacyExternalStorage="true"|' "$MAN"

echo "4b. Teilen: Text, Bilder, PDF und Kontakte aus anderen Apps annehmen (Plugin «Eingang»)"
if ! grep -q 'android.intent.action.SEND"' "$MAN"; then
  python3 - "$MAN" <<'PY' || hinweis "Teilen liess sich nicht eintragen."
import re, sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
m = re.search(r'<activity\b[^>]*android:name="[^"]*MainActivity"[\s\S]*?</activity>', s)
if not m: sys.exit(1)
daten = lambda L: ''.join('                <data android:mimeType="%s" />\n' % x for x in L)
neu = lambda a, L: ('            <intent-filter>\n                <action android:name="android.intent.action.%s" />\n'
                    '                <category android:name="android.intent.category.DEFAULT" />\n%s            </intent-filter>\n') % (a, daten(L))
t = m.group(0); i = t.rindex('</activity>'); i = t.rfind('\n', 0, i) + 1
t = t[:i] + neu('SEND', ['text/plain', 'text/x-vcard', 'text/vcard', 'image/*', 'application/pdf']) + neu('SEND_MULTIPLE', ['image/*', 'application/pdf']) + t[i:]
s = s[:m.start()] + t + s[m.end():]
open(p, 'w', encoding='utf-8').write(s)
PY
fi
grep -q 'android.intent.action.SEND"' "$MAN" && echo "   ok: Teilen" || hinweis "Teilen fehlt im Manifest."

echo "5. Text in 100 % und Ränder (Statusleiste, Handytasten) an die App melden"
MA=$(find "$A/src/main/java" -name MainActivity.java 2>/dev/null | head -1)
if [ -n "$MA" ] && grep -q 'extends BridgeActivity' "$MA"; then
  PKG=$(grep -m1 -E '^package [A-Za-z0-9_.]+;' "$MA" || true)
  [ -n "$PKG" ] || PKG='package io.github.seededshee.servicemappe;'
  { echo "$PKG"; grep -v -E '^package [A-Za-z0-9_.]+;' android-res/java/MainActivity.java; } > "$MA.neu" && mv "$MA.neu" "$MA"
  grep -q 'setTextZoom(100)' "$MA" && grep -q -- '--sm-sat' "$MA" && echo "   ok: $MA" || hinweis "MainActivity liess sich nicht anpassen."
else
  hinweis "MainActivity nicht gefunden oder anders als erwartet: Die Schrift folgt dann der Systemschrift, die Ränder nur env()."
fi

echo "6. Kontrolle"
for x in 'android:allowBackup="false"' 'android:dataExtractionRules' 'android.permission.CAMERA' 'android.permission.RECORD_AUDIO' 'android.permission.USE_BIOMETRIC' 'android.permission.INTERNET'; do
  grep -q "$x" "$MAN" && echo "   ok: $x" || hinweis "fehlt im Manifest: $x"; done
[ -f "$RES/mipmap-xxxhdpi/ic_launcher_foreground.png" ] && echo "   ok: App-Symbol" || hinweis "App-Symbol fehlt"
[ -z "$(find "$RES" -name 'splash.png')" ] && echo "   ok: Startbild" || hinweis "alte splash.png gefunden"
grep -q "capacitor-app'" android/capacitor.settings.gradle 2>/dev/null && echo "   ok: Zurück-Taste (Modul @capacitor/app)" || hinweis "Modul @capacitor/app fehlt: Die Zurück-Taste schliesst dann die App."
echo "Fertig."
