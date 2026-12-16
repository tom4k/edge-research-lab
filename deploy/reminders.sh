#!/bin/bash
# Emails every Lab Member who has no profile yet. Each run sends the emails again.
set -euo pipefail
. "$(dirname "$(readlink -f "$0")")/env.sh"
node -e '
  fetch(`http://127.0.0.1:${process.env.PORT || 3000}/api/cron/profile-reminders`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` }
  }).then(async (res) => {
    console.log(new Date().toISOString(), res.status, await res.text());
    if (!res.ok) process.exitCode = 1;
  }).catch((e) => { console.error("Reminders were not sent:", e.message); process.exitCode = 1; });'
