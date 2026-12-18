#!/bin/sh
set -e

echo "[Entrypoint] Menjalankan migrasi dan seed awal..."
node /app/build/init.mjs

echo "[Entrypoint] Menjalankan server SvelteKit..."
exec node /app/build/index.js
