-- Lets a person be kept in the CMS without being shown on the website. Existing rows stay visible.
-- Run this after 20261215_member_profiles.sql and before deploying the code that uses it.
BEGIN;

ALTER TABLE "people" ADD COLUMN "hidden" BOOLEAN NOT NULL DEFAULT false;

COMMIT;
