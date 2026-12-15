-- Lets a new Lab Member create their own People entry. Existing rows are not changed.
-- Run this after 20261215_lab_members.sql and before deploying the code that uses it.
BEGIN;

ALTER TABLE "admin_users" ADD COLUMN "can_create_profile" BOOLEAN NOT NULL DEFAULT false;

COMMIT;
