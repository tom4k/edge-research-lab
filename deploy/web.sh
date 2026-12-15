#!/bin/bash
set -euo pipefail
. "$(dirname "$(readlink -f "$0")")/env.sh"
until pg_isready -q -h 127.0.0.1; do sleep 1; done
cd "$PULSE_HOME/app"
export NODE_ENV=production
exec node node_modules/next/dist/bin/next start -H 0.0.0.0 -p "${PORT:-3000}"
