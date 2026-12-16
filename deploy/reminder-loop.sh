#!/bin/bash
# The container has no cron, so this waits for 09:00 each morning.
here="$(dirname "$(readlink -f "$0")")"
while true; do
  now=$(date +%s); next=$(date -d 'today 09:00' +%s)
  [ "$next" -le "$now" ] && next=$(date -d 'tomorrow 09:00' +%s)
  sleep $((next - now))
  bash "$here/reminders.sh" || { echo "$(date '+%F %T') REMINDERS FAILED"; bash "$here/alert.sh" "profile reminder job" reminders.log; }
done
