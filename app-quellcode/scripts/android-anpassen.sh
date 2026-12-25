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

echo "4c. Keine Emoji-Schrift von Google laden: Sonst hängt die App an den Google-Diensten und Android beendet sie, sobald diese sich erneuern"
python3 - "$MAN" <<'PY' || hinweis "Der Emoji-Eintrag liess sich nicht entfernen."
import re, sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'EmojiCompatInitializer' not in s:
    if 'xmlns:tools=' not in s: s = re.sub(r'<manifest\b', '<manifest xmlns:tools="http://schemas.android.com/tools"', s, count=1)
    b = '''        <provider
            android:name="androidx.startup.InitializationProvider"
            android:authorities="${applicationId}.androidx-startup"
            android:exported="false"
            tools:node="merge">
            <meta-data android:name="androidx.emoji2.text.EmojiCompatInitializer" tools:node="remove" />
        </provider>
'''
    i = s.rindex('</application>'); i = s.rfind('\n', 0, i) + 1
    s = s[:i] + b + s[i:]; open(p, 'w', encoding='utf-8').write(s)
PY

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

echo "5b. Handys mit altem Android System WebView: die grosse Seite nicht ganz in den Speicher laden"
# Ohne die Neuerung «Script vor der Seite» (WebView vor 2021) liest Capacitor die ganze Seite in den Speicher, um sein Script einzusetzen. Bei
# rund 75 MB stürzt die App dabei ab oder bleibt leer. Hier liest es nur den Anfang bis <head> und reicht den Rest unverändert weiter.
python3 - node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/JSInjector.java <<'PY' || hinweis "JSInjector nicht angepasst: Auf Handys mit altem WebView startet die App nicht."
import re, sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'SmSeite' in s: print('   ok: schon angepasst'); sys.exit(0)
i = s.index('    public InputStream getInjectedStream(InputStream responseStream) {'); t = 0; j = s.index('{', i)
for k in range(j, len(s)):
    t += {'{': 1, '}': -1}.get(s[k], 0)
    if t == 0: break
s = s[:i] + r"""    public InputStream getInjectedStream(InputStream responseStream) {
        byte[] js = ("\n<script type=\"text/javascript\">" + getScriptString() + "</script>\n").getBytes(StandardCharsets.UTF_8);
        byte[] marke = "<head>".getBytes(StandardCharsets.UTF_8);
        java.io.ByteArrayOutputStream anfang = new java.io.ByteArrayOutputStream();
        int stelle = -1;
        try {
            byte[] b = new byte[8192];
            int n;
            while (stelle < 0 && anfang.size() < 1048576 && (n = responseStream.read(b)) > 0) {
                anfang.write(b, 0, n);
                byte[] k = anfang.toByteArray();
                for (int i = 0; i + marke.length <= k.length && stelle < 0; i++) {
                    int m = 0;
                    while (m < marke.length && k[i + m] == marke[m]) m++;
                    if (m == marke.length) stelle = i + m;
                }
            }
        } catch (java.io.IOException e) {
            Logger.error("Unable to process HTML asset file. This is a fatal error", e);
        }
        byte[] k = anfang.toByteArray();
        if (stelle < 0) {
            Logger.error("Unable to inject Capacitor, Plugins won't work");
            return new SmSeite(k, responseStream);
        }
        byte[] vorne = new byte[k.length + js.length];
        System.arraycopy(k, 0, vorne, 0, stelle);
        System.arraycopy(js, 0, vorne, stelle, js.length);
        System.arraycopy(k, stelle, vorne, stelle + js.length, k.length - stelle);
        return new SmSeite(vorne, responseStream);
    }

    /** Zuerst der Anfang der Seite mit dem Script, dann der Rest aus der Datei. available() nennt die ganze Restlänge. */
    private static final class SmSeite extends InputStream {

        private final byte[] vorne;
        private final InputStream rest;
        private int p = 0;

        SmSeite(byte[] vorne, InputStream rest) {
            this.vorne = vorne;
            this.rest = rest;
        }

        @Override
        public int read() throws java.io.IOException {
            return p < vorne.length ? vorne[p++] & 255 : rest.read();
        }

        @Override
        public int read(byte[] b, int ab, int laenge) throws java.io.IOException {
            if (laenge == 0) return 0;
            if (p >= vorne.length) return rest.read(b, ab, laenge);
            int n = Math.min(laenge, vorne.length - p);
            System.arraycopy(vorne, p, b, ab, n);
            p += n;
            return n;
        }

        @Override
        public int available() throws java.io.IOException {
            return vorne.length - p + Math.max(0, rest.available());
        }

        @Override
        public void close() throws java.io.IOException {
            rest.close();
        }
    }""" + s[k + 1:]
open(p, 'w', encoding='utf-8').write(s); print('   ok: Seite wird durchgereicht')
PY

echo "6. Kontrolle"
for x in 'android:allowBackup="false"' 'android:dataExtractionRules' 'EmojiCompatInitializer' 'android.permission.CAMERA' 'android.permission.RECORD_AUDIO' 'android.permission.USE_BIOMETRIC' 'android.permission.INTERNET'; do
  grep -q "$x" "$MAN" && echo "   ok: $x" || hinweis "fehlt im Manifest: $x"; done
[ -f "$RES/mipmap-xxxhdpi/ic_launcher_foreground.png" ] && echo "   ok: App-Symbol" || hinweis "App-Symbol fehlt"
[ -z "$(find "$RES" -name 'splash.png')" ] && echo "   ok: Startbild" || hinweis "alte splash.png gefunden"
grep -q "capacitor-app'" android/capacitor.settings.gradle 2>/dev/null && echo "   ok: Zurück-Taste (Modul @capacitor/app)" || hinweis "Modul @capacitor/app fehlt: Die Zurück-Taste schliesst dann die App."
echo "Fertig."
