#!/usr/bin/env bash
# Nightly encrypted database backup → off-site bucket. See docs/BACKUP_AND_RECOVERY.md.
#
# Required environment:
#   BACKUP_DATABASE_URL    read-only role connection string (sslmode=require)
#   BACKUP_AGE_PUBLIC_KEY  age recipient public key (keep the private key offline)
#   BACKUP_BUCKET          s3://bucket-name in a separate account, with Object Lock enabled
# Optional:
#   SOURCE_FILES_BUCKET    s3://app-files-bucket to mirror into $BACKUP_BUCKET/files/
#
# Needs: pg_dump (same major version as the server or newer), age, aws CLI.
set -euo pipefail
: "${BACKUP_DATABASE_URL:?}" "${BACKUP_AGE_PUBLIC_KEY:?}" "${BACKUP_BUCKET:?}"

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

pg_dump "$BACKUP_DATABASE_URL" --format=custom --no-owner --file="$WORK/crownstone-$STAMP.dump"
age -r "$BACKUP_AGE_PUBLIC_KEY" -o "$WORK/crownstone-$STAMP.dump.age" "$WORK/crownstone-$STAMP.dump"
aws s3 cp "$WORK/crownstone-$STAMP.dump.age" "$BACKUP_BUCKET/db/crownstone-$STAMP.dump.age" --only-show-errors

if [[ -n "${SOURCE_FILES_BUCKET:-}" ]]; then
  aws s3 sync "$SOURCE_FILES_BUCKET" "$BACKUP_BUCKET/files/" --only-show-errors
fi

echo "Backup complete: $BACKUP_BUCKET/db/crownstone-$STAMP.dump.age"
