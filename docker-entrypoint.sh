#!/bin/sh
set -e

LOCK_HASH_FILE="/app/node_modules/.pnpm-lock.hash"

# In dev with bind mounts + named volume, node_modules may become stale.
# Reinstall when missing or when pnpm-lock.yaml changes.
CURRENT_LOCK_HASH="$(sha256sum /app/pnpm-lock.yaml | awk '{print $1}')"

if [ ! -d "/app/node_modules" ] || [ ! -f "$LOCK_HASH_FILE" ] || [ "$(cat "$LOCK_HASH_FILE")" != "$CURRENT_LOCK_HASH" ]; then
  echo "[entrypoint] Installing dependencies (pnpm-lock.yaml changed or node_modules missing)..."
  pnpm install --frozen-lockfile
  mkdir -p /app/node_modules
  echo "$CURRENT_LOCK_HASH" > "$LOCK_HASH_FILE"
fi

if [ "${DRIZZLE_RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "[entrypoint] Running Drizzle generate..."
  pnpm db:generate

  echo "[entrypoint] Running Drizzle migrate..."
  pnpm db:migrate
fi

echo "[entrypoint] Starting application: $*"
exec "$@"
