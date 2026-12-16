#!/bin/bash
# Emails the lab mailbox that a job failed. Usage: alert.sh "<job name>" [log file]
set -euo pipefail
. "$(dirname "$(readlink -f "$0")")/env.sh"
[ -n "${SMTP_USER:-}" ] && [ -n "${SMTP_PASSWORD:-}" ] || exit 0
cd "$PULSE_HOME/app"
export SMTP_HOST="${SMTP_HOST:-smtp.gmail.com}" SMTP_PORT="${SMTP_PORT:-587}"
JOB="$1" LOG="${2:-backup.log}" node -e '
  const { SMTP_HOST: host, SMTP_PORT: port, SMTP_USER: user, SMTP_PASSWORD: pass, JOB, LOG } = process.env;
  require("nodemailer").createTransport({ host, port: +port, secure: port === "465", requireTLS: port !== "465", auth: { user, pass } })
    .sendMail({ from: user, to: user, subject: `PULSE website: ${JOB} failed`, text: `The ${JOB} on the website server failed. Details are in ~/pulse/logs/${LOG} on the server.` })
    .catch((e) => { console.error("Alert was not sent:", e.code); process.exit(1); });'
