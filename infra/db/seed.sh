#!/usr/bin/env bash
set -euo pipefail

: "${SEED_USER_PASSWORD_HASH:?SEED_USER_PASSWORD_HASH must be set in .env}"

seed_password_hash="${SEED_USER_PASSWORD_HASH//\$\$/\$}"

psql \
  -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" \
  -v seed_password_hash="$seed_password_hash" \
  -f /docker-entrypoint-initdb.d/seed.sql.template
