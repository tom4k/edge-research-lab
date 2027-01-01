-- Adds an optional funding amount to projects. Existing rows are not changed.
-- Run this before deploying the code that uses it.
BEGIN;

ALTER TABLE "projects" ADD COLUMN "funding_amount" TEXT;

COMMIT;
