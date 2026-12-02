#!/usr/bin/env bash
# Builds the add-on into dist/ (ignored by git).
# Usage: ./build.sh
set -euo pipefail

cd "$(dirname "$0")"

version=$(python3 -c 'import json; print(json.load(open("manifest.json"))["version"])')
out="dist/trashclear-all-${version}.xpi"

mkdir -p dist
rm -f "$out"

zip -qr "$out" manifest.json background.js api popup icons _locales

echo "built $out"
