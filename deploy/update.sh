#!/bin/bash
# Builds the given branch (default: the current one) and restarts the website. Data is not touched.
set -euo pipefail
. "$(dirname "$(readlink -f "$0")")/env.sh"
cd "$PULSE_HOME/app"
branch="${1:-$(git rev-parse --abbrev-ref HEAD)}"
git fetch -q origin "$branch"
git checkout -q -B "$branch" FETCH_HEAD
npm ci --no-audit --no-fund
NEXT_TELEMETRY_DISABLED=1 npm run build
if supervisorctl -c deploy/supervisord.conf pid >/dev/null 2>&1; then
  # Starts programs that are new in supervisord.conf.
  supervisorctl -c deploy/supervisord.conf update
  supervisorctl -c deploy/supervisord.conf restart web
fi
