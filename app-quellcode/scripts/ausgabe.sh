#!/usr/bin/env bash
# Legt eine Ausgabe (Release) an; gibt es sie schon, werden ihre Dateien ersetzt.
#   bash scripts/ausgabe.sh mac-v2.28.0 "David’s APP 2.28.0 (Mac)" ../.github/release-notes/mac.md ausgabe/*.dmg
# GitHub lehnt das Anlegen mit «403 Resource not accessible by integration» ab, wenn die Ausgabe an einem älteren Stand
# hängen soll und seither Abläufe (.github/workflows) geändert wurden. Dann hängt sie am neusten Stand; die Dateien sind dieselben.
set -euo pipefail
TAG="$1"; TITEL="$2"; NOTIZ="$3"; shift 3
if gh release view "$TAG" >/dev/null 2>&1; then
  gh release upload "$TAG" "$@" --clobber
  gh release edit "$TAG" --notes-file "$NOTIZ"
else
  gh release create "$TAG" --latest=false "$@" --target "$GITHUB_SHA" --title "$TITEL" --notes-file "$NOTIZ" ||
    gh release create "$TAG" --latest=false "$@" --title "$TITEL" --notes-file "$NOTIZ"
fi
