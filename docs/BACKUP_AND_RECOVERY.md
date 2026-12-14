# Backup and recovery

Three things hold company data. All three must be backed up:

| What | Where | Backup |
|---|---|---|
| Database | PostgreSQL | Provider snapshots + point-in-time recovery, plus an independent nightly logical dump |
| Files (documents, uploaded videos, posters, subtitles) | Private S3-compatible bucket (`S3_BUCKET`) | Bucket versioning + replication or a nightly sync to a second bucket/account |
| Secrets | Host secret manager | Keep an offline, access-controlled copy of `APP_ENCRYPTION_KEY` (company password manager or vault) |

**Targets (recommended):** RPO ≤ 24 h (≤ 5 min with PITR), RTO ≤ 4 h. Keep daily backups 35 days, monthly 12 months.

## Database

1. **Managed snapshots:** enable automated backups and point-in-time recovery on the database service (RDS, Neon, Supabase, Render, DigitalOcean all support this). Make sure storage encryption is on.
2. **Independent dump** (protects against provider/account loss). `scripts/backup.sh` does the following; run it nightly from a scheduler (the host's cron jobs, cron on a bastion, or a scheduled GitHub Actions job with the variables stored as repository secrets):

```bash
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
pg_dump "$BACKUP_DATABASE_URL" --format=custom --no-owner --file="crownstone-$STAMP.dump"
# encrypt before it leaves the machine (age, gpg, or the bucket's KMS encryption)
age -r "$BACKUP_AGE_PUBLIC_KEY" -o "crownstone-$STAMP.dump.age" "crownstone-$STAMP.dump"
aws s3 cp "crownstone-$STAMP.dump.age" "s3://$BACKUP_BUCKET/db/" --storage-class STANDARD_IA
rm -f "crownstone-$STAMP.dump" "crownstone-$STAMP.dump.age"
```

Use a separate **read-only** database role for `BACKUP_DATABASE_URL`, and a backup bucket in a **different account**, with Object Lock (WORM) so backups cannot be deleted by a compromised app credential.

## Files

- Enable **versioning** on `S3_BUCKET` (recovers overwritten or deleted objects).
- Nightly copy to the backup bucket: `aws s3 sync s3://$S3_BUCKET s3://$BACKUP_BUCKET/files/` (or `rclone sync` for R2/B2/Spaces).
- In development without S3, files live in `./storage/`. Copy that directory along with the database.

## Restore procedure

1. Provision an empty PostgreSQL database (same major version or newer).
2. Decrypt and restore:
   ```bash
   age -d -i backup-key.txt crownstone-STAMP.dump.age > crownstone.dump
   pg_restore --no-owner --dbname "$NEW_DATABASE_URL" crownstone.dump
   ```
   The append-only triggers are part of the dump, so the log tables come back with their protection in place.
3. Restore files to the bucket (`aws s3 sync s3://$BACKUP_BUCKET/files/ s3://$S3_BUCKET`).
4. Point `DATABASE_URL` and the S3 variables at the restored resources. Keep the **same** `APP_ENCRYPTION_KEY` (otherwise MFA must be re-enrolled by everyone) and `APP_SIGNING_KEY`.
5. Run `npm run db:migrate` (applies any newer migrations), deploy, check `/api/health`.
6. In Admin → Audit and Admin → Security, run **Verify integrity**. A valid chain confirms the logs were restored intact.

**Test a restore at least every quarter** into a scratch database and record the result.

## Exporting company data

- **Business reports (CSV):** Admin → Reports — shipments, invoices, quotes, vault inventory, customers, filtered by date. Requires the `reports.export` permission, and each export is audited.
- **Complete export:** a `pg_dump` (above) plus a copy of the bucket is the complete, portable record of the company's data. It is performed by the Super Administrator on the hosting environment.
