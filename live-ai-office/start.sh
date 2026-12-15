#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js belum terpasang. Pasang Node.js v20+ terlebih dahulu." >&2
  exit 1
fi
if [ ! -d "node_modules/express" ]; then
  echo "[Live AI Office] Menginstall dependensi Node.js..."
  npm install --no-audit --no-fund
fi
node scripts/launch.mjs "$@"
