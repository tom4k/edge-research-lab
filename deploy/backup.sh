#!/bin/bash
# Saves the database and uploaded files to ~/pulse/backups/<date>, and keeps the last 14.
set -euo pipefail
. "$(dirname "$(readlink -f "$0")")/env.sh"
target="$PULSE_HOME/backups/$(date +%Y-%m-%d_%H%M%S)"
mkdir -p "$target.part"
pg_dump "$DATABASE_URL" -Fc -f "$target.part/database.dump"
pg_restore -l "$target.part/database.dump" >/dev/null
tar -C "$STORAGE_DIR" -czf "$target.part/files.tar.gz" .
mv "$target.part" "$target"
ls -1d "$PULSE_HOME"/backups/????-??-??_?????? | head -n -14 | xargs -r rm -r --
echo "$(date '+%F %T') saved $target"
