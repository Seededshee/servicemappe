#!/usr/bin/env bash
# Legt eine fertige Datei zusätzlich in die Ausgabe «aktuell», immer unter demselben Namen. So führen die Links in der App
# («App für andere Geräte») und in der README stets zur neuesten Version, ohne dass sie jemand anpassen muss.
#   bash scripts/aktuell.sh Davids-APP-2.28.0.apk Davids-APP.apk
#   bash scripts/aktuell.sh --mac-ergaenzen     fehlt die Mac-Datei noch, kommt die der neuesten Mac-Ausgabe hinein
set -euo pipefail
HIER="$(cd "$(dirname "$0")" && pwd)"; NOTIZ="$HIER/../../.github/release-notes/aktuell.md"
[ "${GITHUB_REF:-refs/heads/main}" = "refs/heads/main" ] || { echo "Nicht der Hauptzweig: «aktuell» bleibt, wie es ist."; exit 0; }
T="$(mktemp -d)"
if [ "$1" = "--mac-ergaenzen" ]; then
  # Einen Mac-Rechner stellt GitHub nicht immer sofort bereit. Bis die neue Mac-Version da ist, führt der Link zur letzten.
  if gh release view aktuell --json assets --jq '.assets[].name' | grep -qx 'Davids-APP-Mac.dmg'; then echo "Die Mac-Datei ist schon da."; exit 0; fi
  TAG="$(gh release list --limit 200 --json tagName --jq '[.[].tagName|select(startswith("mac-v"))][0] // ""')"
  [ -n "$TAG" ] || { echo "Es gibt noch keine Mac-Ausgabe."; exit 0; }
  mkdir "$T/laden"; gh release download "$TAG" --pattern '*.dmg' --dir "$T/laden"; set -- "$T"/laden/*.dmg; mv "$1" "$T/Davids-APP-Mac.dmg"
  # ohne --clobber: Ist die neue Mac-Version inzwischen fertig geworden, bleibt sie
  gh release upload aktuell "$T/Davids-APP-Mac.dmg" && echo "aktuell: Davids-APP-Mac.dmg aus $TAG" || echo "Die Mac-Datei ist inzwischen da."
  exit 0
fi
DATEI="$1"; NAME="$2"; cp "$DATEI" "$T/$NAME"
# Android, Windows und Mac laufen gleichzeitig: Legt gerade ein anderer Ablauf die Ausgabe an, klappt der nächste Versuch
for i in 1 2 3 4 5; do
  gh release view aktuell >/dev/null 2>&1 || gh release create aktuell --target "${GITHUB_SHA:-main}" --title "David’s APP: neueste Version · newest version" --notes-file "$NOTIZ" || true
  if gh release upload aktuell "$T/$NAME" --clobber; then gh release edit aktuell --latest --notes-file "$NOTIZ" >/dev/null || true; echo "aktuell: $NAME"; exit 0; fi
  sleep $((i * 5))
done
echo "::error::$NAME liess sich nicht in «aktuell» ablegen."; exit 1
