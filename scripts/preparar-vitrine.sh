#!/usr/bin/env bash
# Empacota a versão atual e instala na vitrine, sem depender do número da versão.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build >/dev/null
mv "$(npm pack --silent)" vitrine/pinga.tgz
cd vitrine
rm -rf node_modules/pingaui package-lock.json
npm install --silent ./pinga.tgz
