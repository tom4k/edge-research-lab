-- Records who verified an applicant's documents, and when. Existing rows are not changed.
-- Run this before deploying the code that uses it.
BEGIN;

ALTER TABLE "job_applications" ADD COLUMN "verified_at" TIMESTAMP(3), ADD COLUMN "verified_by" TEXT;

COMMIT;
