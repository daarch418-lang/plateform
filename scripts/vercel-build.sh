#!/usr/bin/env bash
# Build command used by Vercel (npm run vercel-build runs automatically there).
# Database migrations run only for production deployments, over the direct (non-pooled) connection,
# so preview deployments never change the live database.
set -euo pipefail
npx prisma generate
if [ "${VERCEL_ENV:-}" = "production" ]; then
  DATABASE_URL="${DATABASE_URL_UNPOOLED:-${DIRECT_DATABASE_URL:-$DATABASE_URL}}" npx prisma migrate deploy
fi
npx next build
