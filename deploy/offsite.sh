#!/bin/bash
# Uploads an encrypted copy of the newest backup and the uploaded files to Google Drive.
# Runs each night after backup.sh. Does nothing until offsite-setup.sh has been run.
#   offsite.sh            upload, then remove old copies
#   offsite.sh verify     restore the newest copy to a temporary folder and compare it
set -euo pipefail
. "${PULSE_HOME:-$HOME/pulse}/app/deploy/env.sh"
export RCLONE_CONFIG="$PULSE_HOME/rclone.conf"
export RESTIC_PASSWORD_FILE="$PULSE_HOME/.backup-password"
export RESTIC_REPOSITORY="${RESTIC_REPOSITORY:-rclone:gdrive:PULSE website backups}"
export RESTIC_CACHE_DIR="$PULSE_HOME/run/restic-cache" RESTIC_PROGRESS_FPS=0.1

if [ ! -s "$RESTIC_PASSWORD_FILE" ] || [ ! -f "$PULSE_HOME/.offsite-ready" ]; then
  echo "Google Drive backup is not set up"; exit 0
fi
stage="$PULSE_HOME/run/offsite"; mkdir -p "$stage"

if [ "${1:-}" = verify ]; then
  target=$(mktemp -d "$PULSE_HOME/run/verify.XXXXXX"); trap 'rm -rf "$target"' EXIT
  restic restore latest --target "$target" --quiet
  pg_restore -l "$target$stage/database.dump" >/dev/null
  cmp "$stage/database.dump" "$target$stage/database.dump"
  # Files added since the upload are expected; anything missing or changed is not.
  (cd "$target$STORAGE_DIR" && find . -type f -print0 | while IFS= read -r -d '' f; do cmp "$f" "$STORAGE_DIR/$f"; done)
  echo "Restore test passed: $(find "$target$STORAGE_DIR" -type f | wc -l) files and the database"
  exit 0
fi

newest=$(find "$PULSE_HOME/backups" -mindepth 1 -maxdepth 1 -type d -name '????-??-??_??????' -mmin -1500 | sort | tail -1)
[ -n "$newest" ] || { echo "No backup from the last 25 hours"; exit 1; }
cp "$newest/database.dump" "$stage/database.dump"
restic unlock --quiet
restic backup --quiet --host pulse "$stage/database.dump" "$STORAGE_DIR"
restic forget --quiet --host pulse --group-by host --keep-daily 30 --keep-monthly 6 --prune
if [ "$(date +%u)" = 7 ]; then restic check --quiet --read-data-subset=10%; fi
echo "$(date '+%F %T') uploaded $(basename "$newest") to Google Drive"
