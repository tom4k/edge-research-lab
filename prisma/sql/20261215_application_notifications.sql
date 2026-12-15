-- Adds the addresses that are emailed about each new application. Existing rows are not changed.
-- Run this before deploying the code that uses it.
BEGIN;

ALTER TABLE "recruitment_settings" ADD COLUMN "notify_emails" TEXT NOT NULL DEFAULT '';

COMMIT;
