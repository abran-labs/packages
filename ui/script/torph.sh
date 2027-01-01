#!/usr/bin/env bash
# Copies a version of Torph from npm into assets/torph, with its effects joined into one file:
#   bash ui/script/torph.sh 0.2.0
set -euo pipefail
out=$(cd "$(dirname "$0")/../assets/torph" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
bun add "torph@$1"
for file in node_modules/torph/dist/plugins/*/index.mjs; do echo "export * from './$file'"; done > all.js
bun build all.js --minify --format esm --external torph --outfile effects.js
notice="/*! Torph $1, https://torph.dev. MIT, $(grep -m1 Copyright node_modules/torph/LICENSE) */"
{ echo "$notice"; cat node_modules/torph/dist/index.mjs; } > "$out/torph.js"
{ echo "$notice"; cat effects.js; } > "$out/effects.js"
cp node_modules/torph/LICENSE "$out/LICENSE"
