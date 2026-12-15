# Sourced by the other scripts.
export PULSE_HOME="${PULSE_HOME:-$HOME/pulse}"
export PATH="$PULSE_HOME/env/bin:$PATH"
set -a; . "$PULSE_HOME/.env"; set +a
umask 077
