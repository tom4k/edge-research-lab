#!/bin/bash
# One-time setup of the Google Drive backup. Asks for the Google client and sign-in, then uploads and tests.
set -euo pipefail
export LC_ALL=C.UTF-8
. "${PULSE_HOME:-$HOME/pulse}/app/deploy/env.sh"
here="$(dirname "$(readlink -f "$0")")"
export RCLONE_CONFIG="$PULSE_HOME/rclone.conf" RESTIC_PASSWORD_FILE="$PULSE_HOME/.backup-password"
export RESTIC_REPOSITORY="rclone:gdrive:PULSE website backups" RESTIC_CACHE_DIR="$PULSE_HOME/run/restic-cache"

read -r -p "Client ID: " id
read -r -s -p "Client secret (not shown while typing): " secret; echo
id=${id//[[:space:]]/}; secret=${secret//[[:space:]]/}
[[ "$id" == *.apps.googleusercontent.com && -n "$secret" ]] || { echo "That is not a client ID and secret. Nothing was changed."; exit 1; }
# drive.file: the server can only reach files it created itself, not the rest of the Drive.
printf '[gdrive]\ntype = drive\nclient_id = %s\nclient_secret = %s\nscope = drive.file\n' "$id" "$secret" > "$RCLONE_CONFIG"

echo; echo "Open the 127.0.0.1 link below in the browser on your computer, and sign in with the lab mailbox."
rclone config reconnect gdrive: --auto-confirm
rclone lsd gdrive: >/dev/null
echo "Google Drive is connected."

if [ ! -s "$RESTIC_PASSWORD_FILE" ]; then openssl rand -base64 30 | tr -d '/+=\n' > "$RESTIC_PASSWORD_FILE"; fi
echo; echo "Backup password:"; echo; echo "    $(cat "$RESTIC_PASSWORD_FILE")"; echo
echo "Save it in your password manager now. Without it, the backups cannot be opened if this server is lost."
until [ "${answer:-}" = saved ]; do read -r -p "Type 'saved' when you have stored it: " answer; done

restic cat config >/dev/null 2>&1 || restic init --quiet
touch "$PULSE_HOME/.offsite-ready"
bash "$PULSE_HOME/app/deploy/backup.sh"
bash "$here/offsite.sh"
bash "$here/offsite.sh" verify
echo "Done. A copy is uploaded every night after 2 AM."
