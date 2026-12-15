#!/bin/bash
# The container has no cron, so this waits for 02:00 each night.
here="$(dirname "$(readlink -f "$0")")"
while true; do
  now=$(date +%s); next=$(date -d 'today 02:00' +%s)
  [ "$next" -le "$now" ] && next=$(date -d 'tomorrow 02:00' +%s)
  sleep $((next - now))
  bash "$here/backup.sh" || { echo "$(date '+%F %T') BACKUP FAILED"; bash "$here/alert.sh" "nightly backup"; }
  bash "$here/offsite.sh" || { echo "$(date '+%F %T') GOOGLE DRIVE BACKUP FAILED"; bash "$here/alert.sh" "Google Drive backup"; }
done
