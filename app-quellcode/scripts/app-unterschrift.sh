#!/usr/bin/env bash
# Vor dem Bauen (Android und Windows): Ist www/index.html vom Herausgeber unterschrieben?
# Fehlt die Unterschrift oder passt sie nicht, wird mit dem Schlüssel aus den Secrets unterschrieben
# (derselbe Schlüssel wie für die APK: ANDROID_KEYSTORE_BASE64 und ANDROID_KEYSTORE_PASSWORD, hier als KS und KS_PASS).
set -uo pipefail
cd "$(dirname "$0")/.."
F=www/index.html
# Windows-Checkout mit CRLF? Zurück auf LF (die Datei im Repository hat nur LF, unterschrieben ist diese Fassung).
if grep -q $'\r' "$F"; then tr -d '\r' < "$F" > "$F.lf" && mv "$F.lf" "$F" && echo "Zeilenenden auf LF zurückgesetzt."; fi
node scripts/signieren.mjs "$F" && exit 0
if [ -z "${KS:-}" ] || [ -z "${KS_PASS:-}" ]; then
  echo "::warning::$F ist nicht gültig unterschrieben und es ist kein Schlüssel hinterlegt. Installierte Geräte nehmen diese Version beim Abgleich nicht an."
  exit 0
fi
T="${RUNNER_TEMP:-/tmp}/sm-sig-$$"; mkdir -p "$T"
printf '%s\n' "$KS" | tr -d ' \t\r' | awk '{ if ($0 ~ /^[A-Za-z0-9+\/=]+$/) cur = cur $0; else { if (length(cur) > length(best)) best = cur; cur = "" } }
  END { if (length(cur) > length(best)) best = cur; printf "%s", best }' > "$T/ks.b64"
base64 -d "$T/ks.b64" > "$T/s.p12" 2>/dev/null
openssl pkcs12 -in "$T/s.p12" -nocerts -nodes -passin env:KS_PASS -out "$T/s.pem" 2>/dev/null \
  || openssl pkcs12 -legacy -in "$T/s.p12" -nocerts -nodes -passin env:KS_PASS -out "$T/s.pem" 2>/dev/null
R=0
if [ -s "$T/s.pem" ]; then node scripts/signieren.mjs "$F" "$T/s.pem" || R=$?
else echo "::error::Der Signierschlüssel liess sich nicht lesen (Secrets ANDROID_KEYSTORE_BASE64 / ANDROID_KEYSTORE_PASSWORD prüfen)."; R=1; fi
rm -rf "$T"
exit $R
