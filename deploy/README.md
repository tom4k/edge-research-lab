# Running the site on the institute server

Everything lives in `~/pulse` and runs as `labuser`, without root:

| Path | Contents |
| --- | --- |
| `env/` | Node.js, PostgreSQL 17, git and supervisor (conda-forge) |
| `app/` | this repository |
| `data/postgres/`, `data/files/` | database, uploaded files |
| `backups/` | nightly backup at 02:00, last 14 kept |
| `logs/`, `.env` | logs, secrets |

- Start everything: `~/pulse/app/deploy/start.sh`
- Publish new code: `~/pulse/app/deploy/update.sh <branch>`
- Back up now: `~/pulse/app/deploy/backup.sh`
- Status: `~/pulse/env/bin/supervisorctl -c ~/pulse/app/deploy/supervisord.conf status` (with `PULSE_HOME=~/pulse` set)

## What the container needs from IT

- `/home/labuser` on a persistent volume. Without one, recreating the container deletes the site, the database and every application.
- On container start: run `sshd`, then `su - labuser -c '~/pulse/app/deploy/start.sh'`, with a restart policy such as `unless-stopped`.
- HTTPS traffic for the domain forwarded to port 3000, with `Host` and `X-Forwarded-Proto` headers kept and request bodies of at least 6 MB allowed.
- Copies of `~/pulse/backups` kept on another machine.

## Restore a backup

```bash
. ~/pulse/app/deploy/env.sh
pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" ~/pulse/backups/<date>/database.dump
tar -C "$STORAGE_DIR" -xzf ~/pulse/backups/<date>/files.tar.gz
```
