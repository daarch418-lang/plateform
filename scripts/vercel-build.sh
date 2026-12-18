#!/usr/bin/env bash
# Build command used by Vercel (npm run vercel-build runs automatically there).
# Database migrations run only for production deployments, over the direct (non-pooled) connection,
# so preview deployments never change the live database.
set -euo pipefail

npx prisma generate

if [ "${VERCEL_ENV:-}" = "production" ]; then
  MIGRATE_URL="${DATABASE_URL_UNPOOLED:-${DIRECT_DATABASE_URL:-${DATABASE_URL:-}}}"
  if [ -z "$MIGRATE_URL" ]; then
    echo ""
    echo "ERROR: no database is connected to this Vercel project (DATABASE_URL is not set)."
    echo "  Vercel -> your project -> Storage -> connect a Neon Postgres database"
    echo "  (tick Production, Preview and Development), or add DATABASE_URL under"
    echo "  Settings -> Environment Variables. Then redeploy."
    echo ""
    exit 1
  fi
  DATABASE_URL="$MIGRATE_URL" npx prisma migrate deploy
fi

npx next build
