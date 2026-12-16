# Running the site on the institute server

Everything lives in `~/pulse` and runs as `labuser`, without root:

| Path | Contents |
| --- | --- |
| `env/` | Node.js, PostgreSQL 17, git, supervisor, rclone and restic (conda-forge) |
| `app/` | this repository |
| `data/postgres/`, `data/files/` | database, uploaded files |
| `backups/` | nightly backup at 02:00, last 14 kept |
| `logs/`, `.env` | logs, secrets |

- Start everything: `~/pulse/app/deploy/start.sh`
- Publish new code: `~/pulse/app/deploy/update.sh <branch>`
- Back up now: `~/pulse/app/deploy/backup.sh`
- Email the Lab Members without a profile now: `~/pulse/app/deploy/reminders.sh`
- Status: `~/pulse/env/bin/supervisorctl -c ~/pulse/app/deploy/supervisord.conf status` (with `PULSE_HOME=~/pulse` set)

## Daily profile reminders

At 09:00 every Lab Member whose login has no People profile gets an email, until a profile is linked. It needs `CRON_SECRET` (at least 32 random characters) in `.env`, next to the mail settings. The log is `logs/reminders.log`. Vercel has no schedule, so the test site never sends these on its own.

## What the container needs from IT

- `/home/labuser` on a persistent volume. Without one, recreating the container deletes the site, the database and every application.
- On container start: run `sshd`, then `su - labuser -c '~/pulse/app/deploy/start.sh'`, with a restart policy such as `unless-stopped`.
- HTTPS traffic for the domain forwarded to port 3000, with `Host` and `X-Forwarded-Proto` headers kept and request bodies of at least 6 MB allowed.
- Copies of `~/pulse/backups` kept on another machine.

## Copies on Google Drive

Every night, after the local backup, `deploy/offsite.sh` uploads an encrypted copy of the database and the uploaded files to the folder **PULSE website backups** in the lab mailbox's Drive. It keeps 30 daily and 6 monthly copies. If a backup fails, the lab mailbox gets an email.

- Set up once: `deploy/offsite-setup.sh`, through `ssh -t -L 127.0.0.1:53682:127.0.0.1:53682`
- Test a restore: `deploy/offsite.sh verify`
- If the server is lost: on any machine with `restic`, download the folder from Drive and run `restic -r "<folder>" restore latest --target restored`. It asks for the backup password, which is kept off the server.

Do not change or delete anything inside that Drive folder by hand.

## Restore a backup

```bash
. ~/pulse/app/deploy/env.sh
pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" ~/pulse/backups/<date>/database.dump
tar -C "$STORAGE_DIR" -xzf ~/pulse/backups/<date>/files.tar.gz
```
