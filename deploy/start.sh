#!/bin/bash
# Starts everything, or does nothing if it is already running. Safe to run on every container start.
set -euo pipefail
. "$(dirname "$(readlink -f "$0")")/env.sh"
conf="$PULSE_HOME/app/deploy/supervisord.conf"
if supervisorctl -c "$conf" pid >/dev/null 2>&1; then echo "Already running"; exit 0; fi
mkdir -p "$PULSE_HOME"/{run,logs,backups}
# After a hard stop these files may be left behind and point at unrelated processes.
rm -f "$PULSE_HOME/run/supervisord.pid" "$PULSE_HOME/run/supervisor.sock"
if [ "${1:-}" = "--foreground" ]; then exec supervisord -n -c "$conf"; fi
supervisord -c "$conf"
